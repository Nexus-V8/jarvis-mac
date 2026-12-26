#import "Jarvis.h"
#import "VoixIA.h"
@interface Bouche () <AVSpeechSynthesizerDelegate>
@property(nonatomic,strong) AVSpeechSynthesizer *synthese;
@property(nonatomic,strong) id phrase;   // la dernière de la réponse
@property(nonatomic,copy) void (^fin)(void);
// Voix IA : calcul sur une file à part, une phrase après l’autre, puis lecture à la suite.
@property(nonatomic,strong) dispatch_queue_t atelier;
@property(nonatomic) VoixIA *ia;                 // utilisée seulement dans l’atelier
@property(nonatomic,strong) AVAudioEngine *sortie;
@property(nonatomic,strong) AVAudioPlayerNode *lecteur;
@property(nonatomic,strong) NSCache *courtes;
@property(atomic) NSUInteger tour;
@property(nonatomic) NSTimeInterval attendu;
@property(nonatomic) BOOL panneIA;
@property(nonatomic,strong) NSMutableString *dit;
@property(nonatomic) NSUInteger baisse;
@end
@implementation Bouche
+(NSString *)dossierVoix{
    return [[NSFileManager.defaultManager URLsForDirectory:NSApplicationSupportDirectory inDomains:NSUserDomainMask].firstObject URLByAppendingPathComponent:@"JARVIS/Voix"].path;
}
+(BOOL)packVoix{return [NSFileManager.defaultManager fileExistsAtPath:[[self dossierVoix] stringByAppendingPathComponent:@"complet"]];}
+(int)locuteur{   // -1 : voix de macOS
    NSString *v=[Reglages lire:@"voix"];
    return [v hasPrefix:@"ia:"]&&[self packVoix]?MAX(0,MIN(9,[v substringFromIndex:3].intValue)):-1;
}
-(instancetype)init{
    if((self=[super init])){
        self.atelier=dispatch_queue_create("jarvis.voix",DISPATCH_QUEUE_SERIAL);
        self.courtes=[NSCache new];self.courtes.countLimit=40;
        if([Bouche packVoix]&&![Reglages oui:@"voixIAvue"]){[Reglages regler:@"voixIAvue" valeur:@YES];[Reglages regler:@"voix" valeur:@"ia:0"];}   // demandé par l’utilisateur : voix de femme
    }
    return self;
}
+(NSArray *)francaises{
    NSMutableArray *l=[NSMutableArray new];
    for(AVSpeechSynthesisVoice *v in AVSpeechSynthesisVoice.speechVoices)if([v.language hasPrefix:@"fr"])[l addObject:v];
    [l sortUsingComparator:^NSComparisonResult(AVSpeechSynthesisVoice *a,AVSpeechSynthesisVoice *b){
        if(a.quality!=b.quality)return a.quality>b.quality?NSOrderedAscending:NSOrderedDescending;
        BOOL fa=[a.language isEqual:@"fr-FR"],fb=[b.language isEqual:@"fr-FR"];
        if(fa!=fb)return fa?NSOrderedAscending:NSOrderedDescending;
        return [a.name localizedCompare:b.name];
    }];
    return l;
}
+(AVSpeechSynthesisVoice *)choisie{
    NSString *ident=[Reglages lire:@"voix"];
    AVSpeechSynthesisVoice *v=ident.length?[AVSpeechSynthesisVoice voiceWithIdentifier:ident]:nil;
    if(v)return v;
    NSArray *l=[self francaises];AVSpeechSynthesisVoice *tete=l.firstObject;
    for(AVSpeechSynthesisVoice *x in l)if([x.name hasPrefix:@"Thomas"]&&x.quality==tete.quality)return x;
    return tete;
}
+(NSInteger)qualite{return [self locuteur]>=0?4:[self choisie].quality;}
-(BOOL)parle{return self.phrase!=nil;}
-(NSString *)enCours{return self.dit?:@"";}
-(BOOL)suivie{return !self.panneIA&&[Bouche locuteur]>=0;}
+(NSArray *)voix{
    NSMutableArray *l=[NSMutableArray new];
    if([self packVoix])for(int i=0;i<10;i++)
        [l addObject:@{@"id":[NSString stringWithFormat:@"ia:%d",i],@"nom":[NSString stringWithFormat:@"Voix IA · %@ %d",i<5?@"femme":@"homme",i%5+1],@"langue":@"fr-FR",@"qualite":@4}];
    for(AVSpeechSynthesisVoice *v in [self francaises])
        [l addObject:@{@"id":v.identifier,@"nom":v.name,@"langue":v.language,@"qualite":@(v.quality)}];
    return l;
}
-(void)dire:(NSString *)texte fin:(void (^)(void))fin{[self dire:texte sauter:0 fin:fin];}
-(void)dire:(NSString *)texte sauter:(NSUInteger)n fin:(void (^)(void))fin{
    [self taire];
    NSArray *l=texte.length&&self.decouper?self.decouper(texte,[Bouche locuteur]>=0&&!self.panneIA):nil;
    if(!l&&texte.length)l=@[@{@"texte":texte}];
    l=l.count>n?[l subarrayWithRange:NSMakeRange(n,l.count-n)]:nil;
    if(!l.count){if(fin)dispatch_async(dispatch_get_main_queue(),fin);return;}
    [self ajouter:l fin:fin];
}
/* Ajoute des phrases à la suite de celles en cours, sans coupure. */
-(void)ajouter:(NSArray *)phrases fin:(void (^)(void))fin{
    if(!phrases.count)return;
    BOOL neuf=!self.phrase;
    if(neuf)self.dit=[NSMutableString new];
    for(NSDictionary *p in phrases){[self.dit appendString:Texte(p[@"texte"])];[self.dit appendString:@" "];}
    if(neuf&&self.debut)self.debut();
    int qui=self.panneIA?-1:[Bouche locuteur];
    if(qui>=0){
        self.fin=fin;NSUInteger t=self.tour;
        for(NSDictionary *p in phrases){
            NSObject *jeton=[NSObject new];self.phrase=jeton;
            [self calculer:Texte(p[@"texte"]) qui:qui vitesse:[self vitesse:p] fin:^(AVAudioPCMBuffer *b){
                if(t!=self.tour)return;
                if(b&&[self jouer:b jeton:jeton pause:p==phrases.lastObject?0.05:[p[@"pause"] doubleValue]])return;
                self.panneIA=YES;   // la voix IA ne marche pas : celle de macOS prend le relais jusqu’au prochain lancement
                if(self.phrase==jeton)self.phrase=nil;
                [self ajouter:@[p] fin:self.fin];
            }];
        }
        return;
    }
    if(!self.synthese){self.synthese=[AVSpeechSynthesizer new];self.synthese.delegate=self;}
    AVSpeechSynthesisVoice *v=[Bouche choisie];
    float base=(float)(0.40+0.20*[Reglages nombre:@"debit"]);
    self.fin=fin;
    for(NSDictionary *p in phrases){
        AVSpeechUtterance *u=[AVSpeechUtterance speechUtteranceWithString:Texte(p[@"texte"])];
        u.voice=v;
        u.rate=base*(p[@"vitesse"]?[p[@"vitesse"] floatValue]:1);
        u.pitchMultiplier=p[@"ton"]?[p[@"ton"] floatValue]:1;
        u.preUtteranceDelay=self.phrase?0.12:0;   // une respiration entre deux phrases
        self.phrase=u;
        [self.synthese speakUtterance:u];
    }
}
-(float)vitesse:(NSDictionary *)p{return (float)(0.8+0.5*[Reglages nombre:@"debit"])*(p[@"vitesse"]?[p[@"vitesse"] floatValue]:1);}
-(void)calculer:(NSString *)texte qui:(int)qui vitesse:(float)vitesse fin:(void (^)(AVAudioPCMBuffer *))fin{
    NSString *cle=texte.length<45?[NSString stringWithFormat:@"%d|%.2f|%@",qui,vitesse,texte]:nil;
    NSUInteger t=self.tour;
    // Toujours par l’atelier, même pour une phrase déjà prête : l’ordre des phrases est ainsi gardé.
    dispatch_async(self.atelier,^{
        AVAudioPCMBuffer *b=cle?[self.courtes objectForKey:cle]:nil;
        if(!b&&(!fin||t==self.tour)){
            if(!self.ia)self.ia=voixia_ouvrir([Bouche dossierVoix].fileSystemRepresentation);
            int n=0,f=0;float *x=self.ia?voixia_dire(self.ia,texte.UTF8String,qui,vitesse,&n,&f):NULL;
            if(x&&n>0){
                b=[[AVAudioPCMBuffer alloc] initWithPCMFormat:[[AVAudioFormat alloc] initStandardFormatWithSampleRate:f channels:1] frameCapacity:(AVAudioFrameCount)n];
                b.frameLength=(AVAudioFrameCount)n;memcpy(b.floatChannelData[0],x,sizeof(float)*(size_t)n);
                if(cle)[self.courtes setObject:b forKey:cle];
            }
            free(x);
        }
        if(fin)dispatch_async(dispatch_get_main_queue(),^{fin(b);});
    });
}
-(BOOL)jouer:(AVAudioPCMBuffer *)b jeton:(id)jeton pause:(NSTimeInterval)pause{
    if(!self.sortie){
        self.sortie=[AVAudioEngine new];self.lecteur=[AVAudioPlayerNode new];
        [self.sortie attachNode:self.lecteur];
        [self.sortie connect:self.lecteur to:self.sortie.mainMixerNode format:b.format];
        __weak Bouche *moi=self;
        [self.sortie.mainMixerNode installTapOnBus:0 bufferSize:1024 format:nil block:^(AVAudioPCMBuffer *x,AVAudioTime *quand){
            void (^f)(AVAudioPCMBuffer *,NSTimeInterval)=moi.joue;
            if(f&&quand.hostTimeValid)f(x,[AVAudioTime secondsForHostTime:quand.hostTime]);
        }];
    }
    if(!self.sortie.running){
        if(![self.sortie startAndReturnError:NULL]){[self.sortie.mainMixerNode removeTapOnBus:0];self.sortie=nil;self.lecteur=nil;return NO;}
        self.lecteur.volume=1;
    }
    [self.lecteur scheduleBuffer:b completionCallbackType:AVAudioPlayerNodeCompletionDataPlayedBack completionHandler:^(AVAudioPlayerNodeCompletionCallbackType c){[self terminer:jeton];}];
    AVAudioFrameCount n=(AVAudioFrameCount)(pause*b.format.sampleRate);
    if(n){
        AVAudioPCMBuffer *vide=[[AVAudioPCMBuffer alloc] initWithPCMFormat:b.format frameCapacity:n];
        vide.frameLength=n;memset(vide.floatChannelData[0],0,sizeof(float)*n);
        [self.lecteur scheduleBuffer:vide completionHandler:nil];
    }
    [self.lecteur play];
    // Casque débranché au milieu d’une phrase : macOS peut ne jamais annoncer la fin.
    self.attendu=MAX(self.attendu,NSProcessInfo.processInfo.systemUptime)+b.frameLength/b.format.sampleRate+pause;
    NSTimeInterval d=self.attendu-NSProcessInfo.processInfo.systemUptime+2;
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,(int64_t)(d*NSEC_PER_SEC)),dispatch_get_main_queue(),^{[self terminer:jeton];});
    return YES;
}
-(void)preparer:(NSArray *)courtes{
    int qui=[Bouche locuteur];if(qui<0)return;
    for(NSString *c in courtes)for(NSDictionary *p in self.decouper?self.decouper(c,YES):@[])[self calculer:Texte(p[@"texte"]) qui:qui vitesse:[self vitesse:p] fin:nil];
}
/* Un doute : je parle moins fort une seconde. Si c’était bien l’utilisateur, je me tais ; sinon je reprends ma voix. */
-(void)baisser{
    if(!self.lecteur||!self.phrase)return;
    self.lecteur.volume=0.35;NSUInteger n=++self.baisse;
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,1300*NSEC_PER_MSEC),dispatch_get_main_queue(),^{if(n==self.baisse)self.lecteur.volume=1;});
}
-(void)taire{
    self.fin=nil;self.phrase=nil;self.tour++;self.attendu=0;
    if(self.lecteur){[self.lecteur stop];[self.sortie stop];}
    if(self.synthese.speaking)[self.synthese stopSpeakingAtBoundary:AVSpeechBoundaryImmediate];
}
-(void)terminer:(id)u{
    dispatch_async(dispatch_get_main_queue(),^{
        if(u!=self.phrase)return;
        void (^f)(void)=self.fin;self.fin=nil;self.phrase=nil;
        if(f)f();
    });
}
-(void)speechSynthesizer:(AVSpeechSynthesizer *)s didFinishSpeechUtterance:(AVSpeechUtterance *)u{[self terminer:u];}
-(void)speechSynthesizer:(AVSpeechSynthesizer *)s didCancelSpeechUtterance:(AVSpeechUtterance *)u{[self terminer:u];}
@end

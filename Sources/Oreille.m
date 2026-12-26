#import "Jarvis.h"
#import "Detecteur.h"
#import "Echo.h"
/* Le micro reste ouvert, mais la reconnaissance vocale ne travaille que lorsqu’une voix est présente.
   Les deux dernières secondes sont gardées en mémoire pour ne pas perdre le début de « Jarvis ». */
@interface Oreille ()
@property(nonatomic,strong) AVAudioEngine *moteur;
@property(nonatomic,strong) SFSpeechRecognizer *lecteur;
@property(nonatomic,strong) SFSpeechAudioBufferRecognitionRequest *requete;
@property(nonatomic,strong) SFSpeechRecognitionTask *tache;
@property(nonatomic,strong) NSMutableArray<AVAudioPCMBuffer *> *avant;
@property(nonatomic,strong) NSTimer *veilleur;
@property(nonatomic) NSUInteger ticket,capture;
@property(nonatomic) NSTimeInterval derniereVoix,debutSession,dernierSon,pasAvant,debutMoteur;
@property(nonatomic) int echecs;
@property(nonatomic) BOOL voulue;
@property(nonatomic) Echo *echo;
@property(atomic) BOOL filtre;          // la transcription en cours reçoit le son nettoyé
@property(nonatomic) float maVoix,recu;  // force habituelle de la voix de l’utilisateur, et du son entendu à l’instant
@end
static NSTimeInterval maintenant(void){return NSProcessInfo.processInfo.systemUptime;}
static AVAudioPCMBuffer *copie(AVAudioPCMBuffer *b){
    AVAudioPCMBuffer *c=[[AVAudioPCMBuffer alloc] initWithPCMFormat:b.format frameCapacity:b.frameLength];
    if(!c||!b.floatChannelData||!c.floatChannelData||b.format.isInterleaved)return nil;
    c.frameLength=b.frameLength;
    for(AVAudioChannelCount i=0;i<b.format.channelCount;i++)memcpy(c.floatChannelData[i],b.floatChannelData[i],b.frameLength*sizeof(float));
    return c;
}
static float niveauDe(AVAudioPCMBuffer *b){
    double s=0;const float *x=b.floatChannelData[0];for(AVAudioFrameCount i=0;i<b.frameLength;i++)s+=x[i]*x[i];
    return b.frameLength?(float)sqrt(s/b.frameLength):0;
}
@implementation Oreille
-(BOOL)ouverte{return self.moteur!=nil;}
-(instancetype)init{
    if((self=[super init])){
        self.avant=[NSMutableArray new];self.echo=echo_ouvrir();
        NSNotificationCenter *c=NSNotificationCenter.defaultCenter;
        // Casque branché, micro changé : on repart avec le nouveau micro.
        [c addObserver:self selector:@selector(relancer:) name:AVAudioEngineConfigurationChangeNotification object:nil];
        [NSWorkspace.sharedWorkspace.notificationCenter addObserver:self selector:@selector(relancer:) name:NSWorkspaceDidWakeNotification object:nil];
        self.veilleur=[NSTimer scheduledTimerWithTimeInterval:1 target:self selector:@selector(surveiller) userInfo:nil repeats:YES];
    }
    return self;
}
-(void)relancer:(NSNotification *)n{
    if([n.object isKindOfClass:AVAudioEngine.class]&&n.object!=self.moteur)return;   // le haut-parleur de JARVIS n’est pas le micro
    dispatch_async(dispatch_get_main_queue(),^{
        if(!self.voulue)return;
        [self couper];
        NSUInteger t=self.capture;
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW,800*NSEC_PER_MSEC),dispatch_get_main_queue(),^{
            if(self.voulue&&!self.moteur&&t==self.capture)[self ouvrir];
        });
    });
}
-(void)surveiller{
    if(!self.voulue)return;
    NSTimeInterval t=maintenant();
    // Le micro s’est tu sans prévenir, ou n’a pas pu s’ouvrir : on réessaie.
    if((self.moteur&&t-self.dernierSon>6)||(!self.moteur&&self.debutMoteur>0&&t-self.debutMoteur>15)){[self couper];[self ouvrir];return;}
    if(self.requete&&!self.attentive&&!self.enParole){
        if(t-self.derniereVoix>2.5)[self fermerSession];
        else if(t-self.debutSession>50){[self fermerSession];[self ouvrirSession];}
    }
}
-(void)demarrer{
    if(self.voulue)return;
    self.voulue=YES;
    [SFSpeechRecognizer requestAuthorization:^(SFSpeechRecognizerAuthorizationStatus s){
        dispatch_async(dispatch_get_main_queue(),^{
            if(!self.voulue)return;
            if(s!=SFSpeechRecognizerAuthorizationStatusAuthorized){[self refuser:@"Autorise JARVIS dans Réglages Système → Confidentialité et sécurité → Reconnaissance vocale."];return;}
            [AVCaptureDevice requestAccessForMediaType:AVMediaTypeAudio completionHandler:^(BOOL ok){
                dispatch_async(dispatch_get_main_queue(),^{
                    if(!self.voulue)return;
                    if(!ok){[self refuser:@"Autorise JARVIS dans Réglages Système → Confidentialité et sécurité → Microphone."];return;}
                    [self ouvrir];
                });
            }];
        });
    }];
}
-(void)refuser:(NSString *)texte{self.voulue=NO;if(self.probleme)self.probleme(texte);}
-(void)arreter{self.voulue=NO;self.debutMoteur=0;[self couper];}
-(void)couper{
    self.capture++;
    [self fermerSession];
    if(self.moteur){[self.moteur stop];[self.moteur.inputNode removeTapOnBus:0];self.moteur=nil;}
    [self.avant removeAllObjects];self.pasAvant=0;
}
-(void)ouvrir{
    if(self.moteur)return;
    self.debutMoteur=maintenant();
    if(!self.lecteur){
        self.lecteur=[[SFSpeechRecognizer alloc] initWithLocale:[NSLocale localeWithLocaleIdentifier:@"fr-FR"]];
        self.lecteur.queue=NSOperationQueue.mainQueue;
    }
    if(!self.lecteur.supportsOnDeviceRecognition){
        self.lecteur=nil;
        if(self.probleme)self.probleme(@"Le français n’est pas encore installé pour la dictée. Réglages Système → Clavier → Dictée : active-la, choisis Français, puis attends quelques minutes.");
        return;
    }
    AVAudioEngine *m=[AVAudioEngine new];
    AVAudioInputNode *entree=m.inputNode;
    AVAudioFormat *f=[entree outputFormatForBus:0];
    if(!f.channelCount||f.sampleRate<8000){if(self.probleme)self.probleme(@"Aucun micro détecté. Vérifie Réglages Système → Son → Entrée.");return;}
    double sm=[Reglages nombre:@"sensMicro"],sc=[Reglages nombre:@"sensClaque"];
    NSMutableData *memoire=[NSMutableData dataWithLength:sizeof(Detecteur)];
    detecteur_init(memoire.mutableBytes,(float)(0.010-0.0085*sm),(float)(0.40-0.32*sc));
    NSUInteger capture=self.capture;
    __weak Oreille *moi=self;
    [entree installTapOnBus:0 bufferSize:2048 format:f block:^(AVAudioPCMBuffer *b,AVAudioTime *quand){
        if(!b.floatChannelData||!b.frameLength)return;
        Mesure mes=detecteur_lire(memoire.mutableBytes,b.floatChannelData[0],b.frameLength,b.stride,b.format.sampleRate);
        Oreille *ici=moi;BOOL net=ici.filtre&&ici.echo&&quand.hostTimeValid;Presence p={0,false};
        AVAudioPCMBuffer *c=net?[ici nettoyer:b a:[AVAudioTime secondsForHostTime:quand.hostTime] presence:&p]:copie(b);
        dispatch_async(dispatch_get_main_queue(),^{Oreille *o=moi;if(o&&o.capture==capture){if(net)[o reste:c mesure:mes presence:p];else [o son:c mesure:mes];}});
    }];
    [m prepare];
    NSError *e=nil;
    if(![m startAndReturnError:&e]){[entree removeTapOnBus:0];if(self.probleme)self.probleme([@"Le micro ne démarre pas. " stringByAppendingString:e.localizedDescription?:@""]);return;}
    self.moteur=m;self.dernierSon=maintenant();self.echecs=0;
    if(self.probleme)self.probleme(nil);
    if(self.attentive)[self ouvrirSession];
}
-(void)joue:(AVAudioPCMBuffer *)b a:(NSTimeInterval)t{
    if(self.echo&&b.floatChannelData&&b.frameLength)echo_reference(self.echo,b.floatChannelData[0],b.frameLength,b.stride,b.format.sampleRate,t);
}
/* Le son du micro, moins la voix de JARVIS. */
-(AVAudioPCMBuffer *)nettoyer:(AVAudioPCMBuffer *)b a:(NSTimeInterval)t presence:(Presence *)p{
    AVAudioFrameCount max=(AVAudioFrameCount)(b.frameLength*ECHO_FREQUENCE/b.format.sampleRate)+12000;
    AVAudioPCMBuffer *c=[[AVAudioPCMBuffer alloc] initWithPCMFormat:[[AVAudioFormat alloc] initStandardFormatWithSampleRate:ECHO_FREQUENCE channels:1] frameCapacity:max];
    if(!c)return nil;
    c.frameLength=(AVAudioFrameCount)echo_micro(self.echo,b.floatChannelData[0],b.frameLength,b.stride,b.format.sampleRate,t,c.floatChannelData[0],max,p);
    return c;
}
-(void)reste:(AVAudioPCMBuffer *)b mesure:(Mesure)m presence:(Presence)p{
    NSTimeInterval t=maintenant();self.dernierSon=t;
    if(!self.filtre||(self.sourde&&!self.enParole))return;
    if(self.niveau&&!self.enParole)self.niveau(m.niveau);
    // Une fois JARVIS interrompu, on revient à la mesure habituelle.
    if(self.enParole?p.proche:m.voix){self.recu=MAX(self.recu*0.85f,p.niveau);self.derniereVoix=t;if(self.voix)self.voix();}
    if(!self.requete)[self ouvrirSession];
    if(self.requete&&b.frameLength)[self.requete appendAudioPCMBuffer:b];
}
/* Une télé au fond de la pièce est bien moins forte que l’utilisateur quand il fait une demande. */
-(BOOL)fort{return maintenant()-self.derniereVoix<1.8&&self.recu>0&&self.recu>self.maVoix*0.4;}
-(void)son:(AVAudioPCMBuffer *)b mesure:(Mesure)m{
    NSTimeInterval t=maintenant();
    self.dernierSon=t;
    if(self.sourde){[self.avant removeAllObjects];self.pasAvant=0;return;}
    if(self.niveau)self.niveau(m.niveau);
    if(m.doubleClaque&&!self.attentive&&self.claquement)self.claquement();
    if(!b)return;
    if(m.voix&&self.attentive){float n=niveauDe(b);self.maVoix=self.maVoix>0?self.maVoix*0.95f+n*0.05f:n;}
    if(m.voix){self.derniereVoix=t;if(self.attentive&&self.voix)self.voix();}
    if(!self.requete&&(m.voix||self.attentive))[self ouvrirSession];
    if(self.requete){[self.requete appendAudioPCMBuffer:b];return;}
    [self.avant addObject:b];self.pasAvant+=b.frameLength/b.format.sampleRate;
    while(self.pasAvant>2&&self.avant.count>1){
        AVAudioPCMBuffer *v=self.avant.firstObject;
        self.pasAvant-=v.frameLength/v.format.sampleRate;[self.avant removeObjectAtIndex:0];
    }
}
-(void)ouvrirSession{
    if(self.requete||!self.moteur||(self.sourde&&!self.enParole)||!self.lecteur)return;
    if(self.echecs>0&&maintenant()-self.debutSession<MIN(20,self.echecs*1.0))return;   // pas de boucle folle en cas d’erreur
    SFSpeechAudioBufferRecognitionRequest *r=[SFSpeechAudioBufferRecognitionRequest new];
    r.requiresOnDeviceRecognition=YES;r.shouldReportPartialResults=YES;
    r.taskHint=SFSpeechRecognitionTaskHintDictation;
    r.contextualStrings=@[@"Jarvis",@"Claude",@"sauf Claude",@"mBlock",@"mBot",@"CyberPi",@"Ollama",@"Blender",@"iCloud",@"TextEdit",@"Safari",@"YouTube",@"notifications",@"stop",@"attends",@"arrête",@"WhatsApp",@"mes dernières notifications",@"toutes les applications"];
    self.requete=r;self.debutSession=self.derniereVoix=maintenant();
    for(AVAudioPCMBuffer *b in self.avant)[r appendAudioPCMBuffer:b];
    [self.avant removeAllObjects];self.pasAvant=0;
    NSUInteger n=++self.ticket;
    __weak Oreille *moi=self;
    self.tache=[self.lecteur recognitionTaskWithRequest:r resultHandler:^(SFSpeechRecognitionResult *res,NSError *e){
        dispatch_async(dispatch_get_main_queue(),^{
            Oreille *o=moi;if(!o||n!=o.ticket)return;
            BOOL fini=e!=nil||res.isFinal;
            NSString *s=res.bestTranscription.formattedString?:@"";
            if(s.length)o.echecs=0;
            if(fini){
                [o fermerSession];
                // 1110 : rien entendu. 216 et 301 : session refermée. Le reste est une vraie panne.
                if(e&&e.code!=1110&&e.code!=216&&e.code!=301){
                    if(++o.echecs>=4&&o.probleme)o.probleme([NSString stringWithFormat:@"La reconnaissance vocale ne répond pas (%@ %ld). Vérifie que la Dictée est activée en français dans Réglages Système → Clavier.",e.domain,(long)e.code]);
                }
            }
            if(o.entendu&&(s.length||fini))o.entendu(s,fini);
        });
    }];
}
-(void)fermerSession{
    self.ticket++;
    [self.requete endAudio];[self.tache cancel];
    self.requete=nil;self.tache=nil;if(!self.enParole)self.filtre=NO;
}
-(void)nouvelle{
    [self fermerSession];
    if(self.attentive)[self ouvrirSession];
}
-(void)setEnParole:(BOOL)p{
    if(p==_enParole)return;
    _enParole=p;self.recu=0;
    if(!p&&!self.filtre)return;
    [self fermerSession];[self.avant removeAllObjects];self.pasAvant=0;
    if(p){self.filtre=YES;[self ouvrirSession];}
}
-(void)garder{_enParole=NO;_sourde=NO;_attentive=YES;self.derniereVoix=maintenant();}
-(void)setAttentive:(BOOL)a{_attentive=a;if(a)[self ouvrirSession];else self.derniereVoix=maintenant();}
-(void)setSourde:(BOOL)s{if(s==_sourde)return;_sourde=s;[self.avant removeAllObjects];self.pasAvant=0;if(s)[self fermerSession];}
@end

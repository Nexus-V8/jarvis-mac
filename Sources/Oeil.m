#import "Jarvis.h"
#import <ScreenCaptureKit/ScreenCaptureKit.h>
#import <Vision/Vision.h>
/* L’œil : une image des fenêtres, lue sur le Mac par Vision puis aussitôt oubliée. */
@interface Oeil ()
@property(nonatomic,strong) NSData *empreinte;
@property(nonatomic,strong) NSArray *lignes;
@property(nonatomic) BOOL occupe;
@end
enum{COTE=160};   // assez fin pour remarquer une seule ligne de texte nouvelle
static NSData *miniature(CGImageRef img){
    NSMutableData *d=[NSMutableData dataWithLength:COTE*COTE];
    CGColorSpaceRef g=CGColorSpaceCreateDeviceGray();
    CGContextRef c=CGBitmapContextCreate(d.mutableBytes,COTE,COTE,8,COTE,g,kCGImageAlphaNone);
    CGColorSpaceRelease(g);
    if(!c)return nil;
    CGContextDrawImage(c,CGRectMake(0,0,COTE,COTE),img);CGContextRelease(c);return d;
}
static BOOL semblables(NSData *a,NSData *b){
    if(!a||!b||a.length!=b.length)return NO;
    const unsigned char *x=a.bytes,*y=b.bytes;long somme=0;int fort=0;
    for(NSUInteger i=0;i<a.length;i++){int e=abs(x[i]-y[i]);somme+=e;if(e>6)fort++;}
    return somme<(long)a.length/20&&fort<4;
}
@implementation Oeil
+(BOOL)autorise{return CGPreflightScreenCaptureAccess();}
+(void)demander{CGRequestScreenCaptureAccess();}
+(NSUInteger)gestes{
    return CGEventSourceCounterForEventType(kCGEventSourceStateCombinedSessionState,kCGEventLeftMouseDown)+CGEventSourceCounterForEventType(kCGEventSourceStateCombinedSessionState,kCGEventKeyDown);
}
/* Lit le texte d’une fenêtre, même si elle n’est pas devant. garder : mémoire du dernier regard, pour la fenêtre principale. */
-(void)lire:(SCWindow *)f garder:(BOOL)garder fin:(void (^)(NSArray *lignes))fin{
    CGRect cadre=f.frame;CGFloat z=garder?MIN(2,2600/cadre.size.width):MIN(1.5,1800/cadre.size.width);
    SCStreamConfiguration *conf=[SCStreamConfiguration new];
    conf.width=(size_t)(cadre.size.width*z);conf.height=(size_t)(cadre.size.height*z);conf.showsCursor=NO;
    SCContentFilter *quoi=[[SCContentFilter alloc] initWithDesktopIndependentWindow:f];
    [SCScreenshotManager captureImageWithFilter:quoi configuration:conf completionHandler:^(CGImageRef img,NSError *err){
        if(!img){fin(nil);return;}
        CGImageRetain(img);
        dispatch_async(dispatch_get_global_queue(QOS_CLASS_UTILITY,0),^{
            NSData *m=garder?miniature(img):nil;NSArray *l=nil;
            if(garder)@synchronized(self){if(semblables(m,self.empreinte))l=self.lignes;}   // rien n’a bougé : inutile de relire
            if(!l){
                VNRecognizeTextRequest *q=[VNRecognizeTextRequest new];
                q.recognitionLevel=VNRequestTextRecognitionLevelAccurate;q.recognitionLanguages=@[@"fr-FR",@"en-US"];q.usesLanguageCorrection=YES;
                VNImageRequestHandler *h=[[VNImageRequestHandler alloc] initWithCGImage:img options:@{}];
                NSMutableArray *t=[NSMutableArray new];
                if([h performRequests:@[q] error:NULL])for(VNRecognizedTextObservation *o in q.results){
                    NSString *s=((VNRecognizedText *)[o topCandidates:1].firstObject).string;
                    if(!s.length)continue;
                    CGRect b=o.boundingBox;   // origine en bas à gauche, de 0 à 1
                    [t addObject:@{@"texte":s,@"rx":@(b.origin.x+b.size.width/2),@"ry":@(1-b.origin.y-b.size.height/2)}];
                }
                l=t;
                if(garder)@synchronized(self){self.empreinte=m;self.lignes=l;}
            }
            CGImageRelease(img);fin(l);
        });
    }];
}
static BOOL utile(SCWindow *w){return w.windowLayer==0&&w.frame.size.width>240&&w.frame.size.height>160;}
/* Ordre réel des fenêtres, de la plus proche à la plus lointaine. */
static NSArray *parProfondeur(NSArray *l){
    NSArray *infos=CFBridgingRelease(CGWindowListCopyWindowInfo(kCGWindowListOptionOnScreenOnly|kCGWindowListExcludeDesktopElements,kCGNullWindowID));
    NSMutableArray *r=[NSMutableArray new];
    for(NSDictionary *d in infos)for(SCWindow *w in l)if(w.windowID==[d[@"kCGWindowNumber"] unsignedIntValue]&&utile(w))[r addObject:w];
    return r;
}
/* filtre : regard automatique, limité à la fenêtre active, avec le titre refusable AVANT la capture.
   permis : demande de l’utilisateur, toutes les fenêtres visibles ; celles qui sont privées sont sautées.
   Réponse : {app, titre, texte, places, autres} */
-(void)voir:(BOOL (^)(NSString *titre))filtre reponse:(Reponse)r{[self voir:filtre permis:nil reponse:r];}
-(void)voirTout:(BOOL (^)(NSString *,NSString *))permis reponse:(Reponse)r{[self voir:nil permis:permis reponse:r];}
-(void)voir:(BOOL (^)(NSString *titre))filtre permis:(BOOL (^)(NSString *,NSString *))permis reponse:(Reponse)r{
    if(self.occupe){   // un regard automatique est en cours : une demande de l’utilisateur attend son tour
        if(filtre)r(nil,@"");
        else dispatch_after(dispatch_time(DISPATCH_TIME_NOW,300*NSEC_PER_MSEC),dispatch_get_main_queue(),^{[self voir:nil permis:permis reponse:r];});
        return;
    }
    if(![Oeil autorise]){r(nil,@"Il me faut l’autorisation de voir l’écran. Ouvre Réglages, puis Regard.");return;}
    NSRunningApplication *a=devant();
    if(interdite(a)&&filtre){r(nil,@"Fenêtre privée.");return;}
    if(protege(a)){r(nil,@"Cette page de réglages protège ton Mac. Là, c’est à toi de décider.");return;}
    pid_t pid=a.processIdentifier;self.occupe=YES;
    void (^rendre)(id,NSString *)=^(id v,NSString *e){dispatch_async(dispatch_get_main_queue(),^{self.occupe=NO;r(v,e);});};
    [SCShareableContent getShareableContentExcludingDesktopWindows:YES onScreenWindowsOnly:YES completionHandler:^(SCShareableContent *c,NSError *e){
        dispatch_async(dispatch_get_main_queue(),^{
            NSArray *toutes=parProfondeur(c.windows);SCWindow *f=nil;
            for(SCWindow *w in toutes)if(w.owningApplication.processID==pid&&!interdite(a)){f=w;break;}
            // Rien d’utilisable devant : on prend la fenêtre visible suivante, sans demander à l’utilisateur de cliquer.
            if(!f&&!filtre)for(SCWindow *w in toutes){
                NSRunningApplication *x=[NSRunningApplication runningApplicationWithProcessIdentifier:w.owningApplication.processID];
                if(x&&!interdite(x)&&(!permis||permis(x.localizedName?:@"",w.title?:@""))){f=w;break;}
            }
            if(!f){rendre(nil,@"Je ne vois aucune fenêtre ouverte à l’écran.");return;}
            NSString *titre=f.title?:@"";
            if(filtre&&!filtre(titre)){rendre(nil,@"Fenêtre privée.");return;}
            NSMutableArray *suite=[NSMutableArray new];
            if(permis)for(SCWindow *w in toutes){
                NSRunningApplication *x=[NSRunningApplication runningApplicationWithProcessIdentifier:w.owningApplication.processID];
                if(w!=f&&suite.count<6&&x&&!interdite(x)&&permis(x.localizedName?:@"",w.title?:@""))[suite addObject:w];
            }
            CGRect cadre=f.frame;pid_t lui=f.owningApplication.processID;NSString *nom=[NSRunningApplication runningApplicationWithProcessIdentifier:lui].localizedName?:@"";
            [self lire:f garder:YES fin:^(NSArray *l){
                if(!l){rendre(nil,@"macOS a refusé de montrer la fenêtre.");return;}
                NSMutableArray *texte=[NSMutableArray new],*places=[NSMutableArray new];
                for(NSDictionary *x in l){   // position relative : la fenêtre a pu être déplacée depuis la dernière lecture
                    [texte addObject:x[@"texte"]];
                    [places addObject:@{@"nom":x[@"texte"],@"x":@(cadre.origin.x+[x[@"rx"] doubleValue]*cadre.size.width),@"y":@(cadre.origin.y+[x[@"ry"] doubleValue]*cadre.size.height)}];
                }
                [self autres:suite rang:0 lues:[NSMutableArray new] fin:^(NSArray *autres){
                    rendre(@{@"app":nom,@"titre":titre,@"texte":texte,@"places":places,@"pid":@(lui),@"autres":autres},nil);
                }];
            }];
        });
    }];
}
-(void)autres:(NSArray *)l rang:(NSUInteger)i lues:(NSMutableArray *)lues fin:(void (^)(NSArray *))fin{
    if(i>=l.count){fin(lues);return;}
    SCWindow *w=l[i];
    [self lire:w garder:NO fin:^(NSArray *t){
        NSMutableArray *mots=[NSMutableArray new];for(NSDictionary *x in t)[mots addObject:x[@"texte"]];
        [lues addObject:@{@"app":w.owningApplication.applicationName?:@"",@"titre":w.title?:@"",@"texte":mots}];
        [self autres:l rang:i+1 lues:lues fin:fin];
    }];
}
-(void)oublier{@synchronized(self){self.empreinte=nil;self.lignes=nil;}}
@end

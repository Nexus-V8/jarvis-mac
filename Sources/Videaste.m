#import "Jarvis.h"
#import "Film.h"
#import <ScreenCaptureKit/ScreenCaptureKit.h>
#import <CoreMedia/CoreMedia.h>
#import <CoreVideo/CoreVideo.h>
#import <CoreImage/CoreImage.h>
#import <ImageIO/ImageIO.h>
#import <UniformTypeIdentifiers/UniformTypeIdentifiers.h>
/* Le vidéaste regarde une vidéo : celle qui joue dans une fenêtre (YouTube, TikTok, QuickTime…) ou un fichier du Mac.
   Il garde au plus 24 images et le texte de ce qui est dit. Rien n’est écrit sur le disque, tout est oublié après l’analyse. */
enum{HERTZ=16000,LARGEUR=1000,GARDEES=24,LIMITE=600,PALIER=50};
@interface Videaste () <SCStreamOutput,SCStreamDelegate>
@property(nonatomic,strong) NSDictionary *choix;            // ce qui sera regardé : fichier ou fenêtre
@property(nonatomic,copy) Reponse fin;
@property(nonatomic) dispatch_queue_t file;
// Pendant la lecture, sur la file seulement :
@property(nonatomic,strong) SCStream *flux;
@property(nonatomic,strong) NSMutableData *rapides,*lentes,*sons,*audio;   // miniatures 5 fois et 1 fois par seconde, force du son, son 16 kHz
@property(nonatomic,strong) NSMutableArray *photos;         // une image nette par seconde
@property(nonatomic,strong) NSData *miniature,*photo;       // la dernière reçue
@property(nonatomic,strong) dispatch_source_t horloge;
@property(nonatomic) double cumul;@property(nonatomic) NSUInteger compte,tics,calmes;
@property(nonatomic) BOOL arret,partie,prevenu;
@property(nonatomic,strong) CIContext *dessin;
@property(nonatomic,strong) NSArray *langues;               // une seule fois la langue reconnue
@property(nonatomic) NSUInteger seance;
@property(nonatomic,copy) NSString *page;                   // titre de la page au début de la lecture
@end
static NSMutableDictionary *gardees;                        // identifiant → images, le temps de l’analyse
static BOOL estVideo(NSURL *u){
    if(!u.isFileURL)return NO;
    UTType *t=[UTType typeWithFilenameExtension:u.pathExtension.lowercaseString?:@""];
    return t&&[t conformsToType:UTTypeMovie]&&[NSFileManager.defaultManager isReadableFileAtPath:u.path];
}
/* Le fichier ouvert dans la fenêtre de devant (QuickTime, VLC, IINA…), si l’application le dit. */
static NSURL *document(NSRunningApplication *a){
    if(!a||!AXIsProcessTrusted())return nil;
    id app=CFBridgingRelease(AXUIElementCreateApplication(a.processIdentifier));CFTypeRef f=NULL,d=NULL;NSURL *u=nil;
    AXUIElementSetMessagingTimeout((__bridge AXUIElementRef)app,1);
    if(AXUIElementCopyAttributeValue((__bridge AXUIElementRef)app,CFSTR("AXFocusedWindow"),&f)==kAXErrorSuccess&&f){
        if(AXUIElementCopyAttributeValue((AXUIElementRef)f,CFSTR("AXDocument"),&d)==kAXErrorSuccess&&d)u=[NSURL URLWithString:Texte((__bridge id)d)];
    }
    if(f)CFRelease(f);
    if(d)CFRelease(d);
    return u;
}
static BOOL lecteur(NSRunningApplication *a){return navigateur(a)||[@[@"com.apple.QuickTimePlayerX",@"org.videolan.vlc",@"com.colliderli.iina",@"com.apple.TV",@"com.apple.Photos",@"com.apple.Preview"] containsObject:a.bundleIdentifier?:@""];}
/* « (3) Ma vidéo - YouTube » : le petit compteur change tout le temps, le reste dit si c’est toujours la même page. */
static NSString *titreNet(NSString *t){
    NSRange r=[t rangeOfString:@"^\\s*\\(\\d+\\+?\\)\\s*" options:NSRegularExpressionSearch];
    return r.location==NSNotFound?t:[t stringByReplacingCharactersInRange:r withString:@""];
}
static NSString *instant(NSUInteger s){return [NSString stringWithFormat:@"%lu:%02lu",(unsigned long)(s/60),(unsigned long)(s%60)];}
static NSString *enJson(NSDictionary *d){NSData *j=[NSJSONSerialization dataWithJSONObject:d options:0 error:NULL];return j?[[NSString alloc] initWithData:j encoding:NSUTF8StringEncoding]:@"{}";}
@implementation Videaste
+(NSArray *)actions{return @[@"videoSource",@"videoLire",@"videoStop",@"videoOublier"];}
+(NSArray *)images:(NSString *)i{@synchronized(self){return gardees[i];}}
-(instancetype)init{if((self=[super init])){self.file=dispatch_queue_create("jarvis.video",DISPATCH_QUEUE_SERIAL);self.dessin=[CIContext context];@synchronized(Videaste.class){if(!gardees)gardees=[NSMutableDictionary new];}}return self;}
-(void)agir:(NSString *)k valeur:(NSString *)a second:(NSString *)b reponse:(Reponse)r{
    if([k isEqual:@"videoOublier"]){@synchronized(Videaste.class){[gardees removeAllObjects];}r(@"",nil);return;}
    if([k isEqual:@"videoStop"]){if(!self.fin){r(nil,@"Je ne regarde aucune vidéo.");return;}dispatch_async(self.file,^{self.arret=YES;});r(@"J’arrête de regarder. Je travaille avec ce que j’ai vu.",nil);return;}
    if(self.fin){r(nil,@"Je regarde déjà une vidéo. Dis « stop la vidéo » si tu veux que je m’arrête là.");return;}
    if([k isEqual:@"videoSource"]){[self source:plier(a) reponse:r];return;}
    NSDictionary *c=self.choix;self.choix=nil;
    if(!c){r(nil,@"Je ne sais plus quelle vidéo regarder.");return;}
    self.fin=r;self.seance++;
    if(c[@"fichier"])[self lire:c];else [self filmer:c];
}
#pragma mark Quelle vidéo ?
-(void)prendre:(NSURL *)u reponse:(Reponse)r{
    AVURLAsset *v=[AVURLAsset URLAssetWithURL:u options:nil];double d=CMTimeGetSeconds(v.duration);
    if(!(d>0.5)||![v tracksWithMediaType:AVMediaTypeVideo].count){r(nil,[NSString stringWithFormat:@"Je n’arrive pas à lire « %@ ».",u.lastPathComponent]);return;}
    NSString *t=u.lastPathComponent.stringByDeletingPathExtension;
    self.choix=@{@"fichier":v,@"titre":t,@"duree":@(d)};r(enJson(@{@"genre":@"fichier",@"titre":t,@"duree":@(round(d))}),nil);
}
-(void)source:(NSString *)mots reponse:(Reponse)r{
    NSRunningApplication *a=devant();
    BOOL range=NO;for(NSString *x in @[@"telecharge",@"bureau",@"derniere",@"fichier",@"dossier",@"envoye",@"iphone"])range|=[mots containsString:x];
    if(!range){
        NSURL *u=document(a);if(estVideo(u)){[self prendre:u reponse:r];return;}
        if([a.bundleIdentifier isEqual:@"com.apple.finder"]){
            lancer(@"/usr/bin/osascript",@[@"-e",@"tell application \"Finder\" to POSIX path of (item 1 of (get selection) as alias)"],^(int c,NSString *s){
                NSString *p=[s stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet];
                if(c==0&&p.length&&estVideo([NSURL fileURLWithPath:p]))[self prendre:[NSURL fileURLWithPath:p] reponse:r];else [self fenetre:r];
            });return;
        }
        [self fenetre:r];return;
    }
    [self recente:mots reponse:r];
}
/* La vidéo la plus récente du Bureau, des Téléchargements ou des Vidéos. */
-(void)recente:(NSString *)mots reponse:(Reponse)r{
    NSFileManager *fm=NSFileManager.defaultManager;NSURL *mieux=nil;NSDate *quand=nil;
    for(NSNumber *n in [mots containsString:@"bureau"]?@[@(NSDesktopDirectory)]:[mots containsString:@"telecharge"]?@[@(NSDownloadsDirectory)]:@[@(NSDownloadsDirectory),@(NSDesktopDirectory),@(NSMoviesDirectory)]){
        NSURL *d=[fm URLsForDirectory:(NSSearchPathDirectory)n.unsignedIntegerValue inDomains:NSUserDomainMask].firstObject;
        for(NSURL *u in [fm contentsOfDirectoryAtURL:d includingPropertiesForKeys:@[NSURLAddedToDirectoryDateKey] options:NSDirectoryEnumerationSkipsHiddenFiles error:NULL]){
            NSDate *t=nil;[u getResourceValue:&t forKey:NSURLAddedToDirectoryDateKey error:NULL];
            if(estVideo(u)&&t&&(!quand||[t compare:quand]==NSOrderedDescending)){mieux=u;quand=t;}
        }
    }
    if(!mots.length&&quand&&quand.timeIntervalSinceNow<-86400)mieux=nil;   // sans précision de sa part, jamais une vieille vidéo au hasard
    if(mieux)[self prendre:mieux reponse:r];
    else r(nil,@"Je ne trouve pas de vidéo. Ouvre-la dans ton navigateur ou dans QuickTime, et redis-moi « analyse cette vidéo ».");
}
/* La fenêtre où il regarde sa vidéo : celle de devant, sinon le premier lecteur ou navigateur visible. */
-(void)fenetre:(Reponse)r{
    if(![Oeil autorise]){r(nil,@"Il me faut l’autorisation de voir l’écran. Ouvre Réglages, puis Regard.");return;}
    pid_t moi=devant().processIdentifier;
    [SCShareableContent getShareableContentExcludingDesktopWindows:YES onScreenWindowsOnly:YES completionHandler:^(SCShareableContent *c,NSError *e){
        dispatch_async(dispatch_get_main_queue(),^{
            NSArray *infos=CFBridgingRelease(CGWindowListCopyWindowInfo(kCGWindowListOptionOnScreenOnly|kCGWindowListExcludeDesktopElements,kCGNullWindowID));
            SCWindow *f=nil;BOOL privee=NO;
            for(int tour=0;tour<2&&!f&&!privee;tour++)for(NSDictionary *d in infos){
                for(SCWindow *w in c.windows)if(w.windowID==[d[@"kCGWindowNumber"] unsignedIntValue]&&w.windowLayer==0&&w.frame.size.width>240&&w.frame.size.height>160){
                    NSRunningApplication *x=[NSRunningApplication runningApplicationWithProcessIdentifier:w.owningApplication.processID];
                    if(!x||!lecteur(x)||interdite(x)||(!tour&&x.processIdentifier!=moi))continue;
                    if(self.permis&&!self.permis(x.localizedName?:@"",w.title?:@"")){if(!tour)privee=YES;continue;}
                    f=w;break;
                }
                if(f||privee)break;
            }
            if(privee){r(nil,@"Cette fenêtre a l’air privée, alors je ne la regarde pas. Mets la vidéo dans une autre fenêtre.");return;}
            if(!f){[self recente:@"" reponse:r];return;}
            NSString *t=titreNet(f.title?:@"");
            self.choix=@{@"fenetre":f,@"titre":t};r(enJson(@{@"genre":@"ecran",@"titre":t,@"app":f.owningApplication.applicationName?:@"",@"duree":@0}),nil);
        });
    }];
}
#pragma mark Filmer la fenêtre pendant qu’elle joue
-(void)filmer:(NSDictionary *)c{
    SCWindow *f=c[@"fenetre"];CGSize t=f.frame.size;CGFloat z=MIN(2,LARGEUR/MAX(t.width,t.height));
    SCStreamConfiguration *conf=[SCStreamConfiguration new];
    conf.width=(size_t)(t.width*z)&~(size_t)1;conf.height=(size_t)(t.height*z)&~(size_t)1;conf.minimumFrameInterval=CMTimeMake(1,FILM_RYTHME);
    conf.pixelFormat=kCVPixelFormatType_32BGRA;conf.showsCursor=NO;conf.queueDepth=5;
    conf.capturesAudio=YES;conf.sampleRate=HERTZ;conf.channelCount=1;conf.excludesCurrentProcessAudio=YES;
    self.rapides=[NSMutableData new];self.lentes=[NSMutableData new];self.sons=[NSMutableData new];self.audio=[NSMutableData new];self.photos=[NSMutableArray new];
    self.miniature=nil;self.photo=nil;self.cumul=0;self.compte=0;self.tics=0;self.calmes=0;self.arret=self.partie=self.prevenu=NO;self.page=nil;
    SCStream *s=[[SCStream alloc] initWithFilter:[[SCContentFilter alloc] initWithDesktopIndependentWindow:f] configuration:conf delegate:self];
    NSError *e=nil;
    if(![s addStreamOutput:self type:SCStreamOutputTypeScreen sampleHandlerQueue:self.file error:&e]){[self rendre:nil erreur:@"macOS a refusé de montrer cette vidéo."];return;}
    BOOL son=[s addStreamOutput:self type:SCStreamOutputTypeAudio sampleHandlerQueue:self.file error:NULL];(void)son;   // sans le son, les images suffisent
    self.flux=s;NSUInteger n=self.seance;
    [s startCaptureWithCompletionHandler:^(NSError *x){
        if(x){dispatch_async(dispatch_get_main_queue(),^{if(n==self.seance){self.flux=nil;[self rendre:nil erreur:@"macOS a refusé de montrer cette vidéo. Vérifie l’autorisation d’écran dans Réglages, puis Regard."];}});return;}
        dispatch_async(self.file,^{
            dispatch_source_t h=dispatch_source_create(DISPATCH_SOURCE_TYPE_TIMER,0,0,self.file);
            dispatch_source_set_timer(h,dispatch_time(DISPATCH_TIME_NOW,300*NSEC_PER_MSEC),NSEC_PER_SEC/FILM_RYTHME,10*NSEC_PER_MSEC);
            dispatch_source_set_event_handler(h,^{[self tic:c];});self.horloge=h;dispatch_resume(h);
        });
    }];
}
-(void)stream:(SCStream *)s didOutputSampleBuffer:(CMSampleBufferRef)b ofType:(SCStreamOutputType)type{
    if(s!=self.flux||!CMSampleBufferIsValid(b))return;
    if(type==SCStreamOutputTypeAudio){
        AudioBufferList l;CMBlockBufferRef bloc=NULL;
        if(CMSampleBufferGetAudioBufferListWithRetainedBlockBuffer(b,NULL,&l,sizeof l,NULL,NULL,kCMSampleBufferFlag_AudioBufferList_Assure16ByteAlignment,&bloc)!=noErr)return;
        if(l.mNumberBuffers==1&&l.mBuffers[0].mData&&l.mBuffers[0].mNumberChannels==1){
            const float *x=l.mBuffers[0].mData;NSUInteger n=l.mBuffers[0].mDataByteSize/sizeof(float);
            for(NSUInteger i=0;i<n;i++)self.cumul+=x[i]*x[i];
            self.compte+=n;if(self.partie)[self.audio appendBytes:x length:n*sizeof(float)];
        }
        if(bloc)CFRelease(bloc);
        return;
    }
    CVPixelBufferRef p=CMSampleBufferGetImageBuffer(b);if(!p)return;   // rien de neuf à l’écran : macOS n’envoie pas d’image
    if(CVPixelBufferLockBaseAddress(p,kCVPixelBufferLock_ReadOnly)!=kCVReturnSuccess)return;
    NSMutableData *m=[NSMutableData dataWithLength:FILM_TAILLE];const unsigned char *o=CVPixelBufferGetBaseAddress(p);
    if(o)film_miniature(o,(int)CVPixelBufferGetWidth(p),(int)CVPixelBufferGetHeight(p),(long)CVPixelBufferGetBytesPerRow(p),m.mutableBytes);
    CVPixelBufferUnlockBaseAddress(p,kCVPixelBufferLock_ReadOnly);
    if(!o)return;
    // Une image nette par seconde suffit : inutile de compresser les autres.
    if(!self.photo||self.tics%FILM_RYTHME==0){
        CGColorSpaceRef g=CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
        NSData *j=[self.dessin JPEGRepresentationOfImage:[CIImage imageWithCVPixelBuffer:p] colorSpace:g options:@{(__bridge id)kCGImageDestinationLossyCompressionQuality:@0.62}];
        CGColorSpaceRelease(g);if(j)self.photo=j;
    }
    self.miniature=m;
}
-(void)stream:(SCStream *)s didStopWithError:(NSError *)e{dispatch_async(self.file,^{if(s==self.flux)self.arret=YES;});}   // fenêtre fermée : on garde ce qui a été vu
-(void)tic:(NSDictionary *)c{
    if(!self.horloge)return;
    float son=self.compte?(float)sqrt(self.cumul/self.compte):0;self.cumul=0;self.compte=0;
    if(self.arret&&!self.miniature){[self finir:c etat:FILM_CONTINUE];return;}
    if(!self.miniature){if(++self.calmes>40*FILM_RYTHME)[self finir:c etat:FILM_CONTINUE];return;}   // fenêtre réduite dans le Dock : macOS n’envoie rien
    if(!self.partie){   // la vidéo n’a pas encore démarré : on attend que ça bouge ou que ça parle
        const unsigned char *g=self.rapides.bytes,*m=self.miniature.bytes;long d=0;
        if(self.rapides.length)for(int i=0;i<FILM_TAILLE;i++)d+=abs(g[i]-m[i]);
        else [self.rapides setData:self.miniature];
        self.calmes++;
        if(d>FILM_TAILLE/2||son>.003f){self.partie=YES;[self.rapides setLength:0];}
        else{
            if(self.calmes==3*FILM_RYTHME&&!self.prevenu){self.prevenu=YES;[self dire:@"Lance la vidéo" detail:@"Je la regarde dès qu’elle démarre."];}
            if(self.arret||self.calmes>40*FILM_RYTHME){[self finir:c etat:FILM_CONTINUE];}
            return;
        }
        [self dire:@"Je regarde la vidéo" detail:@"Laisse-la jouer. Dis « stop la vidéo » pour t’arrêter là."];
    }
    [self.rapides appendData:self.miniature];[self.sons appendBytes:&son length:sizeof son];self.tics++;
    if((self.tics-1)%FILM_RYTHME==0){[self.lentes appendData:self.miniature];[self.photos addObject:self.photo?:NSData.data];}
    if(self.arret){[self finir:c etat:FILM_CONTINUE];return;}
    if(self.tics%FILM_RYTHME)return;
    EtatFilm e=film_etat(self.rapides.bytes,self.sons.bytes,(int)self.tics);
    if(e!=FILM_CONTINUE||self.tics>=LIMITE*FILM_RYTHME){[self finir:c etat:e];return;}
    if(self.tics%(3*FILM_RYTHME)==0)[self memePage:c];
}
/* La lecture automatique est passée à la vidéo suivante, ou il a changé d’onglet : on s’arrête là. */
-(void)memePage:(NSDictionary *)c{
    SCWindow *f=c[@"fenetre"];
    NSArray *l=CFBridgingRelease(CGWindowListCopyWindowInfo(kCGWindowListOptionIncludingWindow,f.windowID));
    NSString *t=titreNet(Texte([l.firstObject objectForKey:@"kCGWindowName"]));
    if(!self.page)self.page=t;
    else if(t.length&&self.page.length&&![t isEqual:self.page])self.arret=YES;
}
-(void)dire:(NSString *)t detail:(NSString *)d{dispatch_async(dispatch_get_main_queue(),^{if(self.progres)self.progres(t,d);});}
/* Sur la file : la capture s’arrête, puis tout part à l’analyse. */
-(void)finir:(NSDictionary *)c etat:(EtatFilm)e{
    dispatch_source_cancel(self.horloge);self.horloge=nil;
    SCStream *s=self.flux;self.flux=nil;[s stopCaptureWithCompletionHandler:^(NSError *x){}];
    NSUInteger n=self.photos.count,trop=e==FILM_BOUCLE?6:e==FILM_FINI?9:0;n=n>trop+3?n-trop:n;   // le début rejoué, ou l’écran figé de la fin, n’apprend rien
    NSData *lentes=[self.lentes subdataWithRange:NSMakeRange(0,n*FILM_TAILLE)];NSArray *photos=[self.photos subarrayWithRange:NSMakeRange(0,n)];
    NSData *audio=[self.audio subdataWithRange:NSMakeRange(0,MIN(self.audio.length,n*HERTZ*sizeof(float)))];
    BOOL partie=self.partie;self.rapides=self.lentes=self.sons=self.audio=nil;self.photos=nil;self.photo=nil;self.miniature=nil;
    dispatch_async(dispatch_get_main_queue(),^{
        if(!partie||(e==FILM_FINI&&n<=8)){[self rendre:nil erreur:@"La vidéo ne bouge pas. Lance-la, puis redis-moi « analyse cette vidéo »."];return;}
        if(n<4){[self rendre:nil erreur:@"Je n’ai pas eu le temps de voir la vidéo."];return;}
        if(film_noir(lentes.bytes,(int)n)){[self rendre:nil erreur:@"Cette vidéo est protégée : je ne vois qu’un écran noir. Ça arrive avec Netflix ou Disney Plus."];return;}
        [self trier:lentes photos:photos temps:1 titre:c[@"titre"] duree:n fin:e==FILM_CONTINUE?@"coupee":@"entiere" audio:audio];
    });
}
#pragma mark Lire un fichier
-(void)lire:(NSDictionary *)c{
    AVURLAsset *v=c[@"fichier"];double d=[c[@"duree"] doubleValue];NSUInteger n=(NSUInteger)MAX(4,MIN(240,ceil(d)));
    [self dire:@"Je regarde la vidéo" detail:c[@"titre"]];
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^{
        AVAssetImageGenerator *g=[AVAssetImageGenerator assetImageGeneratorWithAsset:v];
        g.appliesPreferredTrackTransform=YES;g.maximumSize=CGSizeMake(LARGEUR,LARGEUR);
        g.requestedTimeToleranceBefore=g.requestedTimeToleranceAfter=CMTimeMakeWithSeconds(MIN(.5,d/(double)n/2),600);
        NSMutableData *lentes=[NSMutableData new];NSMutableArray *photos=[NSMutableArray new];
        for(NSUInteger i=0;i<n;i++)@autoreleasepool{
            CGImageRef im=[g copyCGImageAtTime:CMTimeMakeWithSeconds(d*(double)i/(double)n,600) actualTime:NULL error:NULL];
            if(!im){if(lentes.length){[lentes appendData:[lentes subdataWithRange:NSMakeRange(lentes.length-FILM_TAILLE,FILM_TAILLE)]];[photos addObject:photos.lastObject];}continue;}
            NSMutableData *m=[NSMutableData dataWithLength:FILM_TAILLE];CGColorSpaceRef gris=CGColorSpaceCreateDeviceGray();
            CGContextRef x=CGBitmapContextCreate(m.mutableBytes,FILM_COTE,FILM_COTE,8,FILM_COTE,gris,kCGImageAlphaNone);CGColorSpaceRelease(gris);
            if(x){CGContextDrawImage(x,CGRectMake(0,0,FILM_COTE,FILM_COTE),im);CGContextRelease(x);}
            NSData *j=[[[NSBitmapImageRep alloc] initWithCGImage:im] representationUsingType:NSBitmapImageFileTypeJPEG properties:@{NSImageCompressionFactor:@0.62}];CGImageRelease(im);
            [lentes appendData:m];[photos addObject:j?:NSData.data];
        }
        NSData *audio=[self sonDe:v];
        dispatch_async(dispatch_get_main_queue(),^{
            if(photos.count<1){[self rendre:nil erreur:@"Je n’arrive pas à lire les images de cette vidéo."];return;}
            [self trier:lentes photos:photos temps:d/(double)n titre:c[@"titre"] duree:(NSUInteger)round(d) fin:@"entiere" audio:audio];
        });
    });
}
-(NSData *)sonDe:(AVAsset *)v{
    AVAssetTrack *p=[v tracksWithMediaType:AVMediaTypeAudio].firstObject;AVAssetReader *l=p?[AVAssetReader assetReaderWithAsset:v error:NULL]:nil;if(!l)return NSData.data;
    AVAssetReaderTrackOutput *s=[AVAssetReaderTrackOutput assetReaderTrackOutputWithTrack:p outputSettings:@{AVFormatIDKey:@(kAudioFormatLinearPCM),AVSampleRateKey:@(HERTZ),AVNumberOfChannelsKey:@1,AVLinearPCMBitDepthKey:@32,AVLinearPCMIsFloatKey:@YES,AVLinearPCMIsNonInterleaved:@NO,AVLinearPCMIsBigEndianKey:@NO}];
    if(![l canAddOutput:s])return NSData.data;
    [l addOutput:s];if(![l startReading])return NSData.data;
    NSMutableData *a=[NSMutableData new];CMSampleBufferRef b;
    while(a.length<(NSUInteger)LIMITE*2*HERTZ*sizeof(float)&&(b=[s copyNextSampleBuffer])){
        CMBlockBufferRef o=CMSampleBufferGetDataBuffer(b);size_t n=o?CMBlockBufferGetDataLength(o):0;
        if(n){NSUInteger avant=a.length;[a increaseLengthBy:n];if(CMBlockBufferCopyDataBytes(o,0,n,(char *)a.mutableBytes+avant)!=kCMBlockBufferNoErr)a.length=avant;}
        CFRelease(b);
    }
    [l cancelReading];return a;
}
#pragma mark Trier les images, écouter ce qui est dit
-(void)trier:(NSData *)lentes photos:(NSArray *)photos temps:(double)pas titre:(NSString *)titre duree:(NSUInteger)duree fin:(NSString *)etat audio:(NSData *)audio{
    int choix[GARDEES],n=film_choisir(lentes.bytes,(int)photos.count,GARDEES,choix);
    NSMutableArray *images=[NSMutableArray new],*instants=[NSMutableArray new];
    for(int i=0;i<n;i++)if([photos[choix[i]] length]){[images addObject:photos[choix[i]]];[instants addObject:instant((NSUInteger)round(choix[i]*pas))];}
    if(!images.count){[self rendre:nil erreur:@"Je n’ai rien vu de net dans cette vidéo."];return;}
    NSString *cle=NSUUID.UUID.UUIDString;@synchronized(Videaste.class){[gardees removeAllObjects];gardees[cle]=images;}
    [self dire:@"J’écoute ce qui est dit" detail:@"Encore un instant."];
    self.langues=nil;
    [self ecouter:audio rang:0 texte:[NSMutableString new] fin:^(NSString *t){
        [self rendre:enJson(@{@"id":cle,@"titre":titre?:@"",@"duree":@(duree),@"etat":etat,@"instants":instants,@"texte":t}) erreur:nil];
    }];
}
-(void)rendre:(NSString *)v erreur:(NSString *)e{Reponse r=self.fin;self.fin=nil;if(r)r(v,e);}
/* Cinquante secondes à la fois, sur le Mac. Au premier passage où ça parle, le français et l’anglais sont essayés : le mieux compris gagne. */
-(void)ecouter:(NSData *)a rang:(NSUInteger)i texte:(NSMutableString *)t fin:(void (^)(NSString *))fin{
    NSUInteger taille=(NSUInteger)PALIER*HERTZ*sizeof(float),debut=i*taille;
    if(debut+HERTZ*sizeof(float)>a.length||t.length>14000){fin(t);return;}
    NSData *b=[a subdataWithRange:NSMakeRange(debut,MIN(taille,a.length-debut))];
    const float *x=b.bytes;double s=0;NSUInteger n=b.length/sizeof(float);for(NSUInteger k=0;k<n;k+=4)s+=x[k]*x[k];
    void (^suite)(void)=^{[self ecouter:a rang:i+1 texte:t fin:fin];};
    if(sqrt(s/(double)(n/4+1))<.0015){suite();return;}
    void (^garder)(NSString *)=^(NSString *y){if(y.length)[t appendFormat:@"[%@] %@\n",instant(i*PALIER),y];suite();};
    if(self.langues){[self transcrire:b langue:self.langues.firstObject essai:0 fin:^(NSString *y,double note){garder(y);}];return;}
    [self transcrire:b langue:@"fr-FR" essai:0 fin:^(NSString *fr,double nf){
        [self transcrire:b langue:@"en-US" essai:0 fin:^(NSString *en,double ne){
            if(fr.length+en.length>40)self.langues=@[ne>nf*1.15?@"en-US":@"fr-FR"];
            garder(ne>nf*1.15?en:fr);
        }];
    }];
}
-(void)transcrire:(NSData *)b langue:(NSString *)langue essai:(int)essai fin:(void (^)(NSString *,double))fin{
    SFSpeechRecognizer *l=[[SFSpeechRecognizer alloc] initWithLocale:[NSLocale localeWithLocaleIdentifier:langue]];
    if(!l.supportsOnDeviceRecognition||SFSpeechRecognizer.authorizationStatus!=SFSpeechRecognizerAuthorizationStatusAuthorized){fin(@"",0);return;}   // jamais envoyé à Apple
    l.queue=NSOperationQueue.mainQueue;
    SFSpeechAudioBufferRecognitionRequest *q=[SFSpeechAudioBufferRecognitionRequest new];
    q.requiresOnDeviceRecognition=YES;q.shouldReportPartialResults=NO;q.addsPunctuation=YES;q.taskHint=SFSpeechRecognitionTaskHintDictation;
    AVAudioFormat *f=[[AVAudioFormat alloc] initStandardFormatWithSampleRate:HERTZ channels:1];const float *x=b.bytes;NSUInteger n=b.length/sizeof(float);
    for(NSUInteger k=0;k<n;k+=HERTZ){
        AVAudioFrameCount m=(AVAudioFrameCount)MIN((NSUInteger)HERTZ,n-k);AVAudioPCMBuffer *p=[[AVAudioPCMBuffer alloc] initWithPCMFormat:f frameCapacity:m];
        p.frameLength=m;memcpy(p.floatChannelData[0],x+k,m*sizeof(float));[q appendAudioPCMBuffer:p];
    }
    [q endAudio];
    __block BOOL rendu=NO;__block SFSpeechRecognitionTask *tache=nil;
    void (^une)(NSString *,double)=^(NSString *y,double note){if(rendu)return;rendu=YES;(void)l;fin(y,note);};
    tache=[l recognitionTaskWithRequest:q resultHandler:^(SFSpeechRecognitionResult *res,NSError *e){
        if(!e&&!res.isFinal)return;
        NSString *y=res.bestTranscription.formattedString?:@"";double c=0;for(SFTranscriptionSegment *g in res.bestTranscription.segments)c+=MAX(.05,g.confidence);
        BOOL reprendre=e&&!y.length&&e.code!=1110&&essai<1;   // L’utilisateur parlait à JARVIS au même moment : on réessaie une fois
        dispatch_async(dispatch_get_main_queue(),^{
            if(!reprendre){une(y,c);return;}
            if(rendu)return;
            rendu=YES;dispatch_after(dispatch_time(DISPATCH_TIME_NOW,3*NSEC_PER_SEC),dispatch_get_main_queue(),^{[self transcrire:b langue:langue essai:essai+1 fin:fin];});
        });
    }];
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,75*NSEC_PER_SEC),dispatch_get_main_queue(),^{if(!rendu){[tache cancel];une(@"",0);}});
}
@end

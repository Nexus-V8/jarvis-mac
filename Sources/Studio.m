/* Le studio des Vidéastes : le vrai Blender de l’utilisateur, sans fenêtre, enfermé dans une bulle (Cerveau/studio.sb).
   1. Le script écrit par une petite IA construit la scène, dans la bulle la plus fermée. 2. JARVIS la prend en photo, calcule les images du film et
   les assemble avec son propre programme (Cerveau/studio.py), dans une bulle qui a droit en plus à la carte graphique : aucun script d'IA n'y tourne.
   Dans les deux : pas d'Internet, pas d'accès à tes fichiers, un seul dossier où écrire, aucun autre programme. En plus : un temps limité, une
   mémoire limitée, une sortie limitée, un seul Blender à la fois. Ce que Blender rend est une donnée : seuls des fichiers ordinaires, posés
   directement dans le dossier du projet, sont relus, jamais à travers un lien. Rien n'est supprimé ici. */
#import "Jarvis.h"
#import <ImageIO/ImageIO.h>
#include <fcntl.h>
#include <signal.h>
#include <sys/stat.h>
#include <libproc.h>
#include <unistd.h>

static NSString *blenderEssai=nil,*sourcesEssai=nil;
static dispatch_queue_t file(void){static dispatch_queue_t q;static dispatch_once_t o;dispatch_once(&o,^{q=dispatch_queue_create("jarvis.studio",DISPATCH_QUEUE_SERIAL);});return q;}
static void rendre(Reponse r,id v,NSString *e){dispatch_async(dispatch_get_main_queue(),^{r(v,e);});}
static void rendreJson(Reponse r,NSDictionary *j){NSData *d=[NSJSONSerialization dataWithJSONObject:j options:0 error:NULL];rendre(r,d?[[NSString alloc] initWithData:d encoding:NSUTF8StringEncoding]:nil,d?nil:@"Réponse illisible.");}
static NSString *ressource(NSString *n){return [sourcesEssai?:[NSBundle.mainBundle.resourceURL.path stringByAppendingPathComponent:@"Cerveau"] stringByAppendingPathComponent:n];}
static double nombre(id d,NSString *k,double bas,double haut){id x=[d isKindOfClass:NSDictionary.class]?d[k]:nil;double v=[x isKindOfClass:NSNumber.class]?[x doubleValue]:bas;return v!=v?bas:MAX(bas,MIN(haut,v));}

/* Blender, posé par l’utilisateur dans ses applications : le vrai dossier, avec un chemin que le profil peut contenir. */
static NSString *blender(void){
    NSArray *l=blenderEssai?@[blenderEssai]:@[@"/Applications/Blender.app",[NSHomeDirectory() stringByAppendingPathComponent:@"Applications/Blender.app"]];
    for(NSString *p in l){
        char b[PATH_MAX];if(!realpath(p.fileSystemRepresentation,b))continue;NSString *v=@(b);
        if([NSFileManager.defaultManager isExecutableFileAtPath:[v stringByAppendingPathComponent:@"Contents/MacOS/Blender"]]&&[v rangeOfString:@"[\"\\\\\\x00-\\x1f]" options:NSRegularExpressionSearch].location==NSNotFound)return v;
    }
    return nil;
}
/* Un fichier ordinaire du dossier, jamais un lien : la bulle laisse un script créer un lien vers un fichier qu'il ne peut pas lire. */
static int ouvrirSur(NSString *d,NSString *n,off_t max,off_t *taille){
    int f=open([d stringByAppendingPathComponent:n].fileSystemRepresentation,O_RDONLY|O_NOFOLLOW|O_NONBLOCK|O_CLOEXEC);struct stat s;if(f<0)return -1;
    if(fstat(f,&s)||!S_ISREG(s.st_mode)||s.st_nlink!=1||s.st_size<=0||s.st_size>max){close(f);return -1;}
    if(taille)*taille=s.st_size;return f;
}
/* Une photo rendue par Blender, relue puis réécrite par macOS : ce qui part vers une IA est une vraie image, de taille raisonnable. */
static NSData *photo(NSString *d,NSString *n){
    off_t t=0;int f=ouvrirSur(d,n,12<<20,&t);if(f<0)return nil;
    NSFileHandle *h=[[NSFileHandle alloc] initWithFileDescriptor:f closeOnDealloc:YES];NSData *x=[h readDataUpToLength:(NSUInteger)t error:NULL];if(!x.length)return nil;
    CGImageSourceRef s=CGImageSourceCreateWithData((__bridge CFDataRef)x,NULL);if(!s)return nil;
    CGImageRef i=CGImageSourceCreateThumbnailAtIndex(s,0,(__bridge CFDictionaryRef)@{(id)kCGImageSourceCreateThumbnailFromImageAlways:@YES,(id)kCGImageSourceThumbnailMaxPixelSize:@1400});CFRelease(s);if(!i)return nil;
    NSMutableData *o=[NSMutableData new];CGImageDestinationRef c=CGImageDestinationCreateWithData((__bridge CFMutableDataRef)o,CFSTR("public.jpeg"),1,NULL);
    if(c){CGImageDestinationAddImage(c,i,(__bridge CFDictionaryRef)@{(id)kCGImageDestinationLossyCompressionQuality:@.85});if(!CGImageDestinationFinalize(c))o.length=0;CFRelease(c);}
    CGImageRelease(i);return o.length?o:nil;
}
static NSString *album(NSString *d,NSUInteger n){
    NSMutableArray *l=[NSMutableArray new];for(NSUInteger i=1;i<=MIN(n,4u);i++){NSData *x=photo(d,[NSString stringWithFormat:@"photo-%lu.jpg",(unsigned long)i]);if(!x)return @"";[l addObject:x];}
    return l.count?[Photographe garder:l]:@"";
}

/* Le dossier « Modèles 3D », à côté des ateliers : l'utilisateur y pose ses fichiers. JARVIS recopie ceux qu'un script demande par leur nom, dans le
   dossier du projet ; le script ne voit jamais ce dossier. Un lien n'est pas suivi : la bulle interdit de lire ce qu'il montre. */
static NSString *dossierModeles(void){return [[Atelier racine].stringByDeletingLastPathComponent stringByAppendingPathComponent:@"Modèles 3D"];}
static BOOL estModele(NSString *p,BOOL images){
    NSString *x=p.pathExtension.lowercaseString;
    return [@[@"blend",@"glb",@"gltf",@"fbx",@"obj",@"stl",@"ply",@"usdz",@"usd",@"usdc"] containsObject:x]||(images&&[@[@"jpg",@"jpeg",@"png",@"tif"] containsObject:x]);
}
static NSArray *listeModeles(void){
    NSString *d=dossierModeles();NSFileManager *f=NSFileManager.defaultManager;NSMutableArray *l=[NSMutableArray new];
    for(NSString *n in [[f contentsOfDirectoryAtPath:d error:NULL] sortedArrayUsingSelector:@selector(localizedStandardCompare:)]){
        NSString *p=[d stringByAppendingPathComponent:n];struct stat s;
        if([n hasPrefix:@"."]||n.length>120||lstat(p.fileSystemRepresentation,&s)||l.count>=60)continue;
        if(S_ISREG(s.st_mode)&&s.st_size>0&&s.st_size<=(off_t)2<<30&&estModele(n,YES))[l addObject:n];
        else if(S_ISDIR(s.st_mode)){   // un dossier téléchargé : la scène et ses images à côté
            off_t t=0;NSUInteger k=0;BOOL la=NO;
            for(NSString *x in [f enumeratorAtPath:p]){struct stat u;if(++k>400||t>(off_t)2<<30)break;if(!lstat([p stringByAppendingPathComponent:x].fileSystemRepresentation,&u)&&S_ISREG(u.st_mode)){t+=u.st_size;if(estModele(x,NO))la=YES;}}
            if(la&&k<=400&&t<=(off_t)2<<30)[l addObject:n];
        }
    }
    return l;
}
/* Le même choix que realiste.py : le nom exact, puis sans la fin du nom, puis un nom qui le contient. */
static NSString *trouverModele(NSArray *l,NSString *voulu){
    NSString *v=voulu.lowercaseString.precomposedStringWithCanonicalMapping;if(!v.length)return nil;
    for(int tour=0;tour<3;tour++)for(NSString *n in l){NSString *m=n.lowercaseString.precomposedStringWithCanonicalMapping;if(tour==0?[m isEqual:v]:tour==1?[m.stringByDeletingPathExtension isEqual:v]:[m containsString:v])return n;}
    return nil;
}
static void poserModeles(NSString *d,id voulus){
    if(![voulus isKindOfClass:NSArray.class]||![voulus count])return;
    NSFileManager *f=NSFileManager.defaultManager;NSString *la=[d stringByAppendingPathComponent:@"modeles"];struct stat s;
    [f createDirectoryAtPath:la withIntermediateDirectories:NO attributes:nil error:NULL];
    if(lstat(la.fileSystemRepresentation,&s)||!S_ISDIR(s.st_mode))return;   // un script a pu laisser un lien à cette place
    NSArray *l=listeModeles();NSUInteger k=0;
    for(id v in voulus){NSString *n=k++<8?trouverModele(l,Texte(v)):nil;if(n)[f copyItemAtPath:[dossierModeles() stringByAppendingPathComponent:n] toPath:[la stringByAppendingPathComponent:n] error:NULL];}
}

@implementation Studio
+(BOOL)pret{return blender()!=nil;}
+(NSArray *)actions{return @[@"studioPret",@"studioModeles",@"studioDossier",@"studioPhotos",@"studioFilmer",@"studioMonter",@"studioLivrer"];}
+(void)blender:(NSString *)app sources:(NSString *)dossier{blenderEssai=app;sourcesEssai=dossier;}
/* Là où macOS range les dessins préparés pour Blender. */
static NSString *cache(void){
    char c[PATH_MAX],b[PATH_MAX];if(!confstr(_CS_DARWIN_USER_CACHE_DIR,c,sizeof c)||!realpath(c,b))return nil;
    return [@(b) stringByAppendingPathComponent:@"org.blenderfoundation.blender"];
}
+(NSString *)profil:(NSString *)modele projet:(NSString *)d blender:(NSString *)b{
    if(!modele.length||!d.length||!b.length||[[d stringByAppendingString:b] rangeOfString:@"[\"\\\\\\x00-\\x1f]" options:NSRegularExpressionSearch].location!=NSNotFound)return nil;
    NSMutableOrderedSet *anc=[NSMutableOrderedSet orderedSetWithObject:@"/"];
    NSString *k=cache()?:d;BOOL images=[modele containsString:@"@@CACHE@@"];
    for(NSString *x in images?@[d,b,[k stringByAppendingPathComponent:@"x"]]:@[d,b]){NSString *c=@"";NSArray *l=x.pathComponents;for(NSUInteger i=1;i+1<l.count;i++){c=[c stringByAppendingFormat:@"/%@",l[i]];[anc addObject:c];}}
    NSMutableString *lit=[NSMutableString new];for(NSString *c in anc)[lit appendFormat:@"(literal \"%@\") ",c];
    NSString *s=[modele stringByReplacingOccurrencesOfString:@"@@ANCETRES@@" withString:lit];
    s=[s stringByReplacingOccurrencesOfString:@"@@PROJET@@" withString:d];
    s=[s stringByReplacingOccurrencesOfString:@"@@CACHE@@" withString:k];
    return [s stringByReplacingOccurrencesOfString:@"@@BLENDER@@" withString:b];
}
/* Lance Blender une fois. fin reçoit ce que studio.py a répondu, ou ce qui s'est écrit avant la panne. Toujours appelé sur la file du studio. */
+(NSDictionary *)lancer:(NSArray *)mots bulle:(NSString *)bulle dossier:(NSString *)d delai:(double)delai{
    NSString *b=blender();if(!b)return @{@"panne":@"Blender n’est pas installé."};
    NSString *code=[NSString stringWithContentsOfFile:ressource(@"studio.py") encoding:NSUTF8StringEncoding error:NULL],
        *profil=[self profil:[NSString stringWithContentsOfFile:ressource(bulle) encoding:NSUTF8StringEncoding error:NULL] projet:d blender:b];
    if(!code.length||!profil)return @{@"panne":@"La bulle du studio n’est pas prête. Je ne lance rien."};
    NSTask *t=[NSTask new];NSPipe *sortie=[NSPipe pipe];t.executableURL=[NSURL fileURLWithPath:@"/usr/bin/sandbox-exec"];
    // Trois cœurs restent libres et la priorité est basse : le Mac de l’utilisateur doit rester vif pendant un film.
    NSString *coeurs=[NSString stringWithFormat:@"%ld",(long)MAX(2,NSProcessInfo.processInfo.activeProcessorCount-3)];
    t.arguments=[@[@"-p",profil,[b stringByAppendingPathComponent:@"Contents/MacOS/Blender"],@"-b",@"-noaudio",@"--factory-startup",@"--offline-mode",@"--disable-autoexec",@"-t",coeurs,@"--python-exit-code",@"7",@"--python-expr",code,@"--",d] arrayByAddingObjectsFromArray:mots];
    // Ni le dossier de départ ni la « maison » de Blender ne sont ceux du projet : un script ne peut pas y laisser un module que l'étape suivante chargerait.
    t.currentDirectoryURL=[NSURL fileURLWithPath:@"/"];t.qualityOfService=NSQualityOfServiceUtility;
    t.environment=@{@"PATH":@"/usr/bin:/bin",@"HOME":@"/var/empty",@"TMPDIR":[d stringByAppendingString:@"/"],@"LANG":@"fr_FR.UTF-8"};
    t.standardOutput=sortie;t.standardError=sortie;t.standardInput=NSFileHandle.fileHandleWithNullDevice;
    dispatch_semaphore_t fini=dispatch_semaphore_create(0);t.terminationHandler=^(NSTask *x){dispatch_semaphore_signal(fini);};
    NSDate *debut=NSDate.date;if(![t launchAndReturnError:NULL])return @{@"panne":@"Je n’arrive pas à lancer Blender."};
    __block BOOL bavard=NO;NSMutableData *tout=[NSMutableData new];dispatch_group_t g=dispatch_group_create();
    dispatch_group_async(g,dispatch_get_global_queue(QOS_CLASS_UTILITY,0),^{
        NSFileHandle *h=sortie.fileHandleForReading;
        @try{for(;;){NSData *x=[h availableData];if(!x.length)break;NSUInteger n;@synchronized(tout){[tout appendData:x];n=tout.length;}if(n>(3<<20)){bavard=YES;kill(t.processIdentifier,SIGKILL);break;}}}@catch(NSException *e){}
    });
    BOOL coupe=NO,lourd=NO;uint64_t max=MIN(NSProcessInfo.processInfo.physicalMemory*45/100,12ull<<30);
    while(dispatch_semaphore_wait(fini,dispatch_time(DISPATCH_TIME_NOW,NSEC_PER_SEC/2))!=0){
        struct rusage_info_v4 u;if(!proc_pid_rusage(t.processIdentifier,RUSAGE_INFO_V4,(rusage_info_t *)&u)&&u.ri_phys_footprint>max)lourd=YES;
        if(-debut.timeIntervalSinceNow>delai)coupe=YES;
        if(coupe||lourd){kill(t.processIdentifier,SIGKILL);dispatch_semaphore_wait(fini,dispatch_time(DISPATCH_TIME_NOW,5*NSEC_PER_SEC));break;}
    }
    dispatch_group_wait(g,dispatch_time(DISPATCH_TIME_NOW,2*NSEC_PER_SEC));
    @try{[sortie.fileHandleForReading closeAndReturnError:NULL];}@catch(NSException *e){}
    NSData *copie;@synchronized(tout){copie=[tout copy];}
    NSString *s=[[NSString alloc] initWithData:copie encoding:NSUTF8StringEncoding]?:[[NSString alloc] initWithData:copie encoding:NSISOLatin1StringEncoding]?:@"";
    int statut=t.isRunning?-1:t.terminationStatus;NSRange m=[s rangeOfString:@"\n@@STUDIO@@" options:NSBackwardsSearch];id j=nil;
    if(!coupe&&!lourd&&!bavard&&statut==0&&m.location!=NSNotFound){
        NSString *l=[[s substringFromIndex:NSMaxRange(m)] componentsSeparatedByString:@"\n"].firstObject;
        j=[NSJSONSerialization JSONObjectWithData:[l dataUsingEncoding:NSUTF8StringEncoding]?:NSData.data options:0 error:NULL];
    }
    if([j isKindOfClass:NSDictionary.class])return @{@"j":j,@"ms":@((int)(-debut.timeIntervalSinceNow*1000))};
    if(s.length>24000)s=[[s substringToIndex:6000] stringByAppendingFormat:@"\n[…]\n%@",[s substringFromIndex:s.length-17000]];
    return @{@"code":@(statut),@"sortie":s,@"delai":@(coupe),@"lourd":@(lourd),@"tronque":@(bavard),@"ms":@((int)(-debut.timeIntervalSinceNow*1000))};
}
/* Sans la réponse de studio.py : la panne est rendue telle quelle, le cerveau la lit et la renvoie à l'auteur. */
static BOOL rate(NSDictionary *x,Reponse r){
    if(x[@"panne"]){rendre(r,nil,x[@"panne"]);return YES;}
    if(!x[@"j"]){rendreJson(r,x);return YES;}
    return NO;
}
+(void)agir:(NSString *)k valeur:(NSString *)a second:(NSString *)b reponse:(Reponse)r{
    if([k isEqual:@"studioPret"]){rendreJson(r,@{@"pret":@(blender()!=nil)});return;}
    if([k isEqual:@"studioModeles"]){dispatch_async(file(),^{rendreJson(r,@{@"modeles":listeModeles()});});return;}
    if([k isEqual:@"studioDossier"]){   // le bouton de la fenêtre : le dossier s'ouvre dans le Finder, prêt à recevoir des fichiers
        NSString *m=dossierModeles();
        if([NSFileManager.defaultManager createDirectoryAtPath:m withIntermediateDirectories:YES attributes:nil error:NULL]&&[NSWorkspace.sharedWorkspace openURL:[NSURL fileURLWithPath:m isDirectory:YES]])r(@"Pose tes modèles 3D dans ce dossier.",nil);else r(nil,@"Je n’ai pas pu ouvrir le dossier.");
        return;
    }
    NSString *d=[Atelier dossier:a];id c=[NSJSONSerialization JSONObjectWithData:[b dataUsingEncoding:NSUTF8StringEncoding]?:NSData.data options:0 error:NULL];
    if(!d||![[self actions] containsObject:k]){r(nil,@"Ce studio n’existe pas.");return;}
    if([k isEqual:@"studioLivrer"]){[self livrer:d titre:[c isKindOfClass:NSDictionary.class]?Texte(c[@"titre"]):@"" reponse:r];return;}
    dispatch_async(file(),^{
        if([k isEqual:@"studioPhotos"]){
            for(NSString *n in @[@"figurines.py",@"realiste.py"]){NSData *f=[NSData dataWithContentsOfFile:ressource(n)];if(!f||![f writeToFile:[d stringByAppendingPathComponent:n] atomically:YES]){rendre(r,nil,@"Il me manque la boîte à outils du studio.");return;}}
            poserModeles(d,[c isKindOfClass:NSDictionary.class]?c[@"modeles"]:nil);
            NSDictionary *x=[self lancer:@[@"construire"] bulle:@"studio.sb" dossier:d delai:nombre(c,@"delai",20,240)];if(rate(x,r))return;
            if([x[@"j"][@"soucis"] isKindOfClass:NSArray.class]&&[x[@"j"][@"soucis"] count]){rendreJson(r,x[@"j"]);return;}
            int f2=ouvrirSur(d,@"scene.blend",(off_t)1<<30,NULL);if(f2<0){rendre(r,nil,@"La scène n’a pas été enregistrée.");return;}close(f2);
            x=[self lancer:@[@"photos",@"rapide"] bulle:@"studio-images.sb" dossier:d delai:nombre(c,@"delai",20,240)];
            // La carte graphique refuse ? Le processeur sait aussi le faire, plus lentement.
            if(!x[@"j"]&&!x[@"panne"]&&![x[@"delai"] boolValue]&&![x[@"lourd"] boolValue])x=[self lancer:@[@"photos",@"sur"] bulle:@"studio.sb" dossier:d delai:nombre(c,@"delai",20,240)];
            if(rate(x,r))return;
            NSMutableDictionary *j=[x[@"j"] mutableCopy];NSArray *v=[j[@"vues"] isKindOfClass:NSArray.class]?j[@"vues"]:@[];
            j[@"id"]=album(d,v.count);rendreJson(r,j);return;
        }
        int de=nombre(c,@"de",0,1e6),fin=nombre(c,@"a",0,1e6),pas=nombre(c,@"pas",1,12);
        if([k isEqual:@"studioFilmer"]){
            double s=nombre(c,@"secondes",5,90);
            BOOL rapide=![Texte(c[@"moteur"]) isEqual:@"sur"];
            NSDictionary *x=[self lancer:@[@"filmer",rapide?@"rapide":@"sur",@(de).stringValue,@(fin).stringValue,@(pas).stringValue,@((int)nombre(c,@"largeur",320,1920)).stringValue,@((int)nombre(c,@"hauteur",180,1920)).stringValue,@((int)nombre(c,@"echantillons",4,64)).stringValue,@((int)s).stringValue] bulle:rapide?@"studio-images.sb":@"studio.sb" dossier:d delai:s+90];
            if(!rate(x,r))rendreJson(r,x[@"j"]);return;
        }
        NSDictionary *x=[self lancer:@[@"monter",@(de).stringValue,@(fin).stringValue,@(pas).stringValue,@((int)nombre(c,@"ips",1,60)).stringValue] bulle:@"studio.sb" dossier:d delai:180];if(rate(x,r))return;
        NSMutableDictionary *j=[x[@"j"] mutableCopy];NSArray *v=[j[@"vues"] isKindOfClass:NSArray.class]?j[@"vues"]:@[];j[@"id"]=album(d,v.count);rendreJson(r,j);
    });
}
/* Le film et la scène vont dans le dossier de l'équipe, à côté du script. Aucun fichier n'est remplacé. */
+(void)livrer:(NSString *)d titre:(NSString *)titre reponse:(Reponse)r{
    if([titre rangeOfString:@"\\A[\\p{L}\\d][\\p{L}\\d _-]{0,70}\\z" options:NSRegularExpressionSearch].location==NSNotFound){r(nil,@"Le nom de ce film ne convient pas.");return;}
    dispatch_async(file(),^{
        NSString *equipe=d.stringByDeletingLastPathComponent.stringByDeletingLastPathComponent;NSMutableDictionary *faits=[NSMutableDictionary new];
        for(NSArray *x in @[@[@"film.mp4",@"mp4",@"film"],@[@"scene.blend",@"blend",@"scene"]]){
            off_t t=0;int f=ouvrirSur(d,x[0],(off_t)2<<30,&t);if(f<0)continue;
            unsigned char tete[12]={0};ssize_t n=pread(f,tete,12,0);
            BOOL bon=[x[1] isEqual:@"mp4"]?n==12&&!memcmp(tete+4,"ftyp",4):n==12&&(!memcmp(tete,"BLENDER",7)||!memcmp(tete,"\x28\xb5\x2f\xfd",4));   // un vrai film, une vraie scène
            int o=-1;NSString *nom=nil;
            for(int i=1;bon&&i<500&&o<0;i++){nom=i==1?[NSString stringWithFormat:@"%@.%@",titre,x[1]]:[NSString stringWithFormat:@"%@ %d.%@",titre,i,x[1]];o=open([equipe stringByAppendingPathComponent:nom].fileSystemRepresentation,O_WRONLY|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC,0644);if(o<0&&errno!=EEXIST)break;}
            BOOL ok=o>=0;char *bloc=ok?malloc(1<<20):NULL;ssize_t l;
            while(ok&&(l=read(f,bloc,1<<20))>0)if(write(o,bloc,(size_t)l)!=l)ok=NO;
            free(bloc);if(o>=0&&close(o))ok=NO;close(f);
            if(ok)faits[x[2]]=nom;else if(o>=0)unlink([equipe stringByAppendingPathComponent:nom].fileSystemRepresentation);   // seulement la copie ratée que je viens de créer
        }
        if(faits.count)rendreJson(r,faits);else rendre(r,nil,@"Je n’ai pas pu ranger le film.");
    });
}
@end

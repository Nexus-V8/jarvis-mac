#import "Jarvis.h"
#import <sys/xattr.h>
#import <unistd.h>

/* Installe un logiciel de A à Z, en arrière-plan : télécharger, vérifier, ranger dans Applications, ouvrir.
   Rien n’est lancé par un shell. La marque « venu d’Internet » est posée exprès : macOS contrôle donc
   le logiciel à la première ouverture, comme s’il avait été téléchargé avec Safari. */
@interface Installeur () <NSURLSessionDownloadDelegate>
@property(nonatomic,strong) NSURLSession *session;
@property(nonatomic,strong) NSURLSessionDownloadTask *descente;
@property(nonatomic,strong) NSDictionary *plan;
@property(nonatomic,copy) NSString *nom,*chantier,*etape,*dernierePhrase;   // dernierePhrase : le vrai résultat de la dernière installation
@property(nonatomic,strong) NSDate *derniereDate;
@property(nonatomic,strong) id activite;
@property(nonatomic) NSUInteger ticket;
@property(nonatomic) NSInteger essais,pourcent;
@property(strong) NSTask *outil;
@property(atomic) BOOL stop;
@end
@implementation Installeur
-(instancetype)init{
    if((self=[super init])){
        NSURLSessionConfiguration *c=NSURLSessionConfiguration.ephemeralSessionConfiguration;
        c.timeoutIntervalForRequest=60;c.timeoutIntervalForResource=7200;
        self.session=[NSURLSession sessionWithConfiguration:c delegate:self delegateQueue:NSOperationQueue.mainQueue];
    }
    return self;
}
-(BOOL)occupe{return self.nom!=nil;}
-(NSTimeInterval)depuis{return self.derniereDate?-[self.derniereDate timeIntervalSinceNow]:-1;}
-(NSString *)etat{return [EtatReel etatInstallation:self.nom etape:self.etape pourcent:self.pourcent derniere:self.dernierePhrase ilYa:[self depuis]];}
-(NSDictionary *)etatDetaille{
    return @{@"installation":[EtatReel installation:self.nom etape:self.etape pourcent:self.pourcent],@"derniere":[EtatReel derniere:self.dernierePhrase ilYa:[self depuis]]};
}
#pragma mark Catalogues
/* Deux adresses fixes seulement : la fiche d’un logiciel, et la recherche de l’App Store. */
-(void)lire:(NSString *)k valeur:(NSString *)a reponse:(Reponse)r{
    NSURL *u=nil;
    if([k isEqual:@"fiche"]){
        if([a rangeOfString:@"^[a-z0-9][a-z0-9@.+_-]{0,90}$" options:NSRegularExpressionSearch].location!=NSNotFound){
            NSString *s=[a stringByAddingPercentEncodingWithAllowedCharacters:NSCharacterSet.alphanumericCharacterSet];
            u=[NSURL URLWithString:[NSString stringWithFormat:@"https://formulae.brew.sh/api/cask/%@.json",s]];
        }
    }else{
        NSURLComponents *c=[NSURLComponents componentsWithString:@"https://itunes.apple.com/search"];
        c.queryItems=@[[NSURLQueryItem queryItemWithName:@"term" value:a],[NSURLQueryItem queryItemWithName:@"country" value:@"fr"],[NSURLQueryItem queryItemWithName:@"entity" value:@"macSoftware"],[NSURLQueryItem queryItemWithName:@"limit" value:@"8"]];
        u=c.URL;
    }
    if(!u){r(nil,@"Je n’ai pas compris le nom du logiciel.");return;}
    [[NSURLSession.sharedSession dataTaskWithURL:u completionHandler:^(NSData *d,NSURLResponse *rep,NSError *e){
        NSInteger code=[rep isKindOfClass:NSHTTPURLResponse.class]?((NSHTTPURLResponse *)rep).statusCode:0;
        NSString *s=code==200&&d.length<4000000?[[NSString alloc] initWithData:d encoding:NSUTF8StringEncoding]:nil;
        dispatch_async(dispatch_get_main_queue(),^{
            if(e)r(nil,@"Je n’arrive pas à joindre Internet. Vérifie ta connexion, puis redis-le-moi.");
            else r(s.length?s:@"{}",nil);
        });
    }] resume];
}
+(NSDictionary *)present:(NSString *)nom{
    NSURL *u=[Mains application:nom];
    NSString *p=u.path.lastPathComponent.stringByDeletingPathExtension?:@"";
    // Nom exact seulement, sauf mBlock dont l’application porte parfois un numéro.
    BOOL oui=u&&([plier(p) isEqual:plier(nom)]||([plier(nom) isEqual:@"mblock"]&&[plier(p) hasPrefix:@"mblock"]));
    NSString *v=oui?Texte([NSBundle bundleWithURL:u].infoDictionary[@"CFBundleShortVersionString"]):@"";
#if defined(__arm64__)
    BOOL arm=YES;
#else
    BOOL arm=NO;
#endif
    return @{@"nom":oui?p:@"",@"version":oui?(v.length?v:@"0"):@"",@"arm":@(arm),@"os":@(NSProcessInfo.processInfo.operatingSystemVersion.majorVersion)};
}
#pragma mark Téléchargement
-(void)poser:(NSString *)nom plan:(NSString *)json reponse:(Reponse)r{
    if(self.occupe){r(nil,[NSString stringWithFormat:@"J’installe déjà %@. Redemande-moi juste après.",self.nom]);return;}
    NSDictionary *p=[NSJSONSerialization JSONObjectWithData:[json dataUsingEncoding:NSUTF8StringEncoding] options:0 error:NULL];
    NSURL *u=[p isKindOfClass:NSDictionary.class]?[NSURL URLWithString:Texte(p[@"url"])]:nil;
    if(!u||![u.scheme isEqual:@"https"]||!u.host.length){r(nil,@"L’adresse de téléchargement n’est pas sûre. Je n’installe rien.");return;}
    NSString *d=[NSTemporaryDirectory() stringByAppendingPathComponent:[@"jarvis-" stringByAppendingString:NSUUID.UUID.UUIDString]];
    if(![NSFileManager.defaultManager createDirectoryAtPath:d withIntermediateDirectories:YES attributes:@{NSFilePosixPermissions:@0700} error:NULL]){r(nil,@"Je n’ai pas pu préparer l’installation.");return;}
    self.plan=p;self.nom=nom;self.chantier=d;self.etape=@"telecharge";self.essais=0;self.pourcent=0;self.stop=NO;self.ticket++;
    self.activite=[NSProcessInfo.processInfo beginActivityWithOptions:NSActivityUserInitiated reason:@"Installation d’un logiciel"];
    self.descente=[self.session downloadTaskWithURL:u];[self.descente resume];
    if(self.progres)self.progres(@"0 %");
    r([NSString stringWithFormat:@"J’installe %@. Tu n’as rien à faire, je te préviens quand c’est prêt.",nom],nil);
}
-(void)terminer:(NSString *)phrase garder:(BOOL)garder{
    if(!self.nom)return;
    // Le vrai résultat reste dit : réussie, refusée, ou arrêtée par l’utilisateur (phrase vide).
    self.dernierePhrase=phrase.length?phrase:[NSString stringWithFormat:@"J’ai arrêté l’installation de %@.",self.nom];self.derniereDate=NSDate.date;
    if(!garder&&self.chantier.length)[NSFileManager.defaultManager removeItemAtPath:self.chantier error:NULL];
    if(self.activite)[NSProcessInfo.processInfo endActivity:self.activite];
    self.activite=nil;self.nom=nil;self.plan=nil;self.descente=nil;self.chantier=nil;self.etape=nil;self.ticket++;
    if(self.progres)self.progres(nil);
    if(phrase.length&&self.fini)self.fini(phrase);
}
-(void)annuler:(Reponse)r{
    if(!self.occupe){r(@"Rien ne s’installe en ce moment.",nil);return;}
    self.stop=YES;
    if([self.etape isEqual:@"telecharge"]){[self.descente cancel];[self terminer:@"" garder:NO];r(@"J’arrête l’installation.",nil);return;}
    [self.outil terminate];r(@"J’arrête dès que c’est possible.",nil);
}
-(void)URLSession:(NSURLSession *)s downloadTask:(NSURLSessionDownloadTask *)t didWriteData:(int64_t)n totalBytesWritten:(int64_t)fait totalBytesExpectedToWrite:(int64_t)total{
    if(t!=self.descente)return;
    if(fait==n&&total>0){   // premier morceau : assez de place pour le fichier et le logiciel déplié ?
        unsigned long long libre=[[NSFileManager.defaultManager attributesOfFileSystemForPath:NSHomeDirectory() error:NULL][NSFileSystemFreeSize] unsignedLongLongValue];
        if(libre&&libre<(unsigned long long)total*4){
            [t cancel];[self terminer:[NSString stringWithFormat:@"Il n’y a pas assez de place sur ton Mac pour installer %@. Il en faudrait environ %lld gigas.",self.nom,(long long)MAX(1,total*4/1000000000)] garder:NO];return;
        }
    }
    NSInteger p=total>0?(NSInteger)(fait*100/total):-1;
    if(p>=0&&p!=self.pourcent){self.pourcent=p;if(self.progres)self.progres([NSString stringWithFormat:@"%ld %%",(long)p]);}
}
-(void)URLSession:(NSURLSession *)s downloadTask:(NSURLSessionDownloadTask *)t didFinishDownloadingToURL:(NSURL *)u{
    if(t!=self.descente)return;
    NSInteger code=[t.response isKindOfClass:NSHTTPURLResponse.class]?((NSHTTPURLResponse *)t.response).statusCode:0;
    NSString *f=[self.chantier stringByAppendingPathComponent:@"telechargement"];
    if((code!=200&&code!=206)||![t.response.URL.scheme isEqual:@"https"]||![NSFileManager.defaultManager moveItemAtPath:u.path toPath:f error:NULL]){
        [self terminer:[NSString stringWithFormat:@"Le site de %@ a refusé le téléchargement. Rien n’a été installé.",self.nom] garder:NO];return;
    }
    self.etape=@"installe";
    if(self.progres)self.progres(@"…");
    NSDictionary *p=self.plan;NSString *nom=self.nom,*d=self.chantier;NSUInteger n=self.ticket;
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^{
        NSString *erreur=nil,*ouvre=nil;BOOL connu=NO;
        [self ranger:p fichier:f dans:d ouvre:&ouvre connu:&connu erreur:&erreur];
        dispatch_async(dispatch_get_main_queue(),^{
            if(n!=self.ticket)return;
            if(self.stop){[self terminer:@"J’ai arrêté l’installation." garder:NO];return;}
            if(!ouvre){[self terminer:[NSString stringWithFormat:@"%@ n’est pas installé. %@",nom,erreur?:@""] garder:NO];return;}
            if([p[@"mblock"] boolValue]&&connu){   // Chrome vient d’être installé pour mBlock
                [self terminer:@"C’est prêt. J’ouvre mBlock avec le Bluetooth. Si macOS te pose une question, clique sur Ouvrir." garder:NO];
                [Mains mblock:@"" reponse:^(id v,NSString *e){if(e&&self.fini)self.fini(e);}];return;
            }
            BOOL pkg=[ouvre hasSuffix:@"pkg"];
            NSString *dit=pkg?[NSString stringWithFormat:@"%@ est prêt. L’installateur d’Apple s’ouvre : clique sur Continuer. Il veut ton mot de passe, et ça, c’est toujours toi.",nom]
                :connu?[NSString stringWithFormat:@"%@ est installé. Je l’ouvre. Si macOS te pose une question, clique sur Ouvrir.",nom]
                :[NSString stringWithFormat:@"%@ est installé, mais Apple n’a pas vérifié ce logiciel. Je t’ouvre la bonne page : si tu lui fais confiance, clique sur Ouvrir quand même.",nom];
            [self terminer:dit garder:pkg];
            [NSWorkspace.sharedWorkspace openURL:[NSURL fileURLWithPath:ouvre]];
            // Le bouton n’apparaît qu’après un premier essai. La décision reste celle de l’utilisateur.
            if(!connu)dispatch_after(dispatch_time(DISPATCH_TIME_NOW,4*NSEC_PER_SEC),dispatch_get_main_queue(),^{[NSWorkspace.sharedWorkspace openURL:[NSURL URLWithString:@"x-apple.systempreferences:com.apple.settings.PrivacySecurity.extension?Security"]];});
        });
    });
}
-(void)URLSession:(NSURLSession *)s task:(NSURLSessionTask *)t didCompleteWithError:(NSError *)e{
    if(!e||t!=self.descente||self.stop)return;
    NSData *reprise=e.userInfo[NSURLSessionDownloadTaskResumeData];
    if(reprise&&self.essais<3){   // connexion coupée : on reprend là où on en était
        self.essais++;NSUInteger n=self.ticket;
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW,(int64_t)(5*self.essais*NSEC_PER_SEC)),dispatch_get_main_queue(),^{
            if(n!=self.ticket||self.stop)return;
            self.descente=[self.session downloadTaskWithResumeData:reprise];[self.descente resume];
        });
        return;
    }
    [self terminer:[NSString stringWithFormat:@"Le téléchargement de %@ a échoué. Vérifie ta connexion, puis redis-le-moi.",self.nom] garder:NO];
}
#pragma mark Vérifier et ranger (hors du fil principal)
-(int)courir:(NSString *)outil args:(NSArray *)args sortie:(NSString **)sortie{
    if(self.stop)return -1;
    NSTask *t=[NSTask new];NSPipe *p=[NSPipe pipe];
    t.executableURL=[NSURL fileURLWithPath:outil];t.arguments=args;
    t.standardInput=NSFileHandle.fileHandleWithNullDevice;t.standardError=NSFileHandle.fileHandleWithNullDevice;t.standardOutput=p;
    if(![t launchAndReturnError:NULL])return -1;
    self.outil=t;
    NSData *d=[p.fileHandleForReading readDataToEndOfFile];[t waitUntilExit];self.outil=nil;
    if(sortie)*sortie=[[NSString alloc] initWithData:d encoding:NSUTF8StringEncoding]?:@"";
    return t.terminationStatus;
}
/* Le fichier annoncé par le catalogue, sinon le seul qui porte la bonne extension. */
-(NSString *)trouver:(NSString *)voulu ext:(NSArray *)ext dans:(NSString *)d{
    NSFileManager *fm=NSFileManager.defaultManager;
    if(voulu.length){NSString *p=[d stringByAppendingPathComponent:voulu];if([fm fileExistsAtPath:p])return p;}
    for(NSString *x in [fm contentsOfDirectoryAtPath:d error:NULL]){
        if([x hasPrefix:@"."])continue;
        NSString *p=[d stringByAppendingPathComponent:x];
        if([ext containsObject:x.pathExtension.lowercaseString])return p;
        NSDictionary *a=[fm attributesOfItemAtPath:p error:NULL];   // un lien vers /Applications n’est pas suivi
        if([a[NSFileType] isEqual:NSFileTypeDirectory]&&!x.pathExtension.length)
            for(NSString *y in [fm contentsOfDirectoryAtPath:p error:NULL])if(![y hasPrefix:@"."]&&[ext containsObject:y.pathExtension.lowercaseString])return [p stringByAppendingPathComponent:y];
    }
    return nil;
}
-(BOOL)marquer:(NSString *)p{
    NSString *q=[NSString stringWithFormat:@"0181;%08lx;JARVIS;",(unsigned long)NSDate.date.timeIntervalSince1970];
    [self courir:@"/usr/bin/xattr" args:@[@"-r",@"-w",@"com.apple.quarantine",q,p] sortie:NULL];
    return getxattr(p.fileSystemRepresentation,"com.apple.quarantine",NULL,0,0,0)>0;
}
-(void)ranger:(NSDictionary *)p fichier:(NSString *)f dans:(NSString *)d ouvre:(NSString **)ouvre connu:(BOOL *)connu erreur:(NSString **)erreur{
    NSFileManager *fm=NSFileManager.defaultManager;
    NSString *empreinte=Texte(p[@"sha256"]),*s=nil,*app=Texte(p[@"app"]),*pkg=Texte(p[@"pkg"]),*cible=Texte(p[@"cible"]).lastPathComponent;
    if(empreinte.length&&([self courir:@"/usr/bin/shasum" args:@[@"-a",@"256",f] sortie:&s]!=0||![s.lowercaseString hasPrefix:empreinte])){*erreur=@"Le fichier reçu n’est pas celui attendu, je l’ai jeté.";return;}
    NSFileHandle *h=[NSFileHandle fileHandleForReadingAtPath:f];NSData *tete=[h readDataOfLength:6];[h closeFile];
    if(tete.length<6){*erreur=@"Le fichier reçu est vide.";return;}
    const unsigned char *o=tete.bytes;
    NSString *source=[d stringByAppendingPathComponent:@"contenu"];BOOL monte=NO;
    [fm createDirectoryAtPath:source withIntermediateDirectories:YES attributes:nil error:NULL];
    if(!memcmp(o,"PK\3\4",4)){
        if([self courir:@"/usr/bin/ditto" args:@[@"-x",@"-k",f,source] sortie:NULL]!=0){*erreur=@"L’archive est abîmée.";return;}
    }else if(!memcmp(o,"xar!",4)){
        [fm moveItemAtPath:f toPath:[source stringByAppendingPathComponent:@"installation.pkg"] error:NULL];
    }else if((o[0]==0x1f&&o[1]==0x8b)||!memcmp(o,"BZh",3)||!memcmp(o,"\xfd" "7zXZ",5)){
        // Une image disque compressée peut commencer pareil : on essaie d’abord de l’ouvrir comme image.
        monte=[self courir:@"/usr/bin/hdiutil" args:@[@"attach",@"-nobrowse",@"-readonly",@"-noautoopen",@"-mountpoint",source,f] sortie:NULL]==0;
        if(!monte&&[self courir:@"/usr/bin/tar" args:@[@"-xf",f,@"-C",source] sortie:NULL]!=0){*erreur=@"L’archive est abîmée.";return;}
    }else{
        monte=[self courir:@"/usr/bin/hdiutil" args:@[@"attach",@"-nobrowse",@"-readonly",@"-noautoopen",@"-mountpoint",source,f] sortie:NULL]==0;
        if(!monte){*erreur=@"Je n’ai pas réussi à ouvrir le fichier téléchargé.";return;}
    }
    [self copier:p source:source dans:d app:app pkg:pkg cible:cible ouvre:ouvre connu:connu erreur:erreur];
    if(monte){
        BOOL avant=self.stop;self.stop=NO;   // l’image disque est toujours refermée, même après un arrêt
        if([self courir:@"/usr/bin/hdiutil" args:@[@"detach",source] sortie:NULL]!=0)[self courir:@"/usr/bin/hdiutil" args:@[@"detach",source,@"-force"] sortie:NULL];
        self.stop=avant||self.stop;
    }
}
-(void)copier:(NSDictionary *)p source:(NSString *)source dans:(NSString *)d app:(NSString *)app pkg:(NSString *)pkg cible:(NSString *)cible ouvre:(NSString **)ouvre connu:(BOOL *)connu erreur:(NSString **)erreur{
    NSFileManager *fm=NSFileManager.defaultManager;
    NSString *de=pkg.length?nil:[self trouver:app ext:@[@"app"] dans:source];
    if(!de){
        NSString *k=[self trouver:pkg ext:@[@"pkg",@"mpkg"] dans:source],*c=[d stringByAppendingPathComponent:@"Installation.pkg"];
        if(!k){*erreur=@"Je n’ai pas trouvé le logiciel dans le fichier téléchargé.";return;}
        if([self courir:@"/usr/sbin/pkgutil" args:@[@"--check-signature",k] sortie:NULL]!=0){*erreur=@"Son installateur n’est pas signé, alors je ne l’ouvre pas.";return;}
        if([self courir:@"/usr/bin/ditto" args:@[k,c] sortie:NULL]!=0||![self marquer:c]){*erreur=@"Je n’ai pas pu préparer son installateur.";return;}
        *connu=YES;*ouvre=c;return;
    }
    if(![cible hasSuffix:@".app"]||[cible hasPrefix:@"."])cible=de.lastPathComponent;
    NSString *racine=@"/Applications";
    if(![fm isWritableFileAtPath:racine]){racine=[NSHomeDirectory() stringByAppendingPathComponent:@"Applications"];[fm createDirectoryAtPath:racine withIntermediateDirectories:YES attributes:nil error:NULL];}
    NSString *fin=[racine stringByAppendingPathComponent:cible],*attente=[racine stringByAppendingPathComponent:[NSString stringWithFormat:@".jarvis-%@.app",NSUUID.UUID.UUIDString]];
    BOOL la=[fm fileExistsAtPath:fin];
    if(la&&![p[@"maj"] boolValue]){*erreur=@"Une application porte déjà ce nom, je n’y touche pas.";return;}
    if(la)for(NSRunningApplication *x in NSWorkspace.sharedWorkspace.runningApplications)
        if([x.bundleURL.path isEqual:fin]){*erreur=@"L’ancienne version est ouverte. Ferme-la, puis redis-le-moi.";return;}
    if([self courir:@"/usr/bin/ditto" args:@[de,attente] sortie:NULL]!=0||![self marquer:attente]){[fm removeItemAtPath:attente error:NULL];*erreur=@"La copie dans Applications n’a pas marché.";return;}
    *connu=[self courir:@"/usr/bin/codesign" args:@[@"--verify",attente] sortie:NULL]==0&&[self courir:@"/usr/sbin/spctl" args:@[@"--assess",@"--type",@"execute",attente] sortie:NULL]==0;
    NSURL *corbeille=nil;
    if(self.stop||(la&&![fm trashItemAtURL:[NSURL fileURLWithPath:fin] resultingItemURL:&corbeille error:NULL])){[fm removeItemAtPath:attente error:NULL];*erreur=@"macOS ne m’a pas laissé remplacer l’ancienne version. Mets-la à la corbeille, puis redis-le-moi.";return;}
    if(![fm moveItemAtPath:attente toPath:fin error:NULL]){
        [fm removeItemAtPath:attente error:NULL];
        if(corbeille)[fm moveItemAtURL:corbeille toURL:[NSURL fileURLWithPath:fin] error:NULL];   // on remet l’ancienne
        *erreur=@"macOS a refusé de la ranger dans Applications.";return;
    }
    *ouvre=fin;
}
@end

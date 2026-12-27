#import "Jarvis.h"
#import <Carbon/Carbon.h>
#import <sys/stat.h>
#import <fcntl.h>
#import <errno.h>
#import <unistd.h>

static BOOL correspond(NSString *s,NSString *motif){
    if(!s.length)return NO;
    NSRange r=[s rangeOfString:motif options:NSRegularExpressionSearch|NSCaseInsensitiveSearch];
    return r.location==0&&r.length==s.length;
}
NSString *plier(NSString *s){
    s=[s stringByFoldingWithOptions:NSDiacriticInsensitiveSearch|NSCaseInsensitiveSearch|NSWidthInsensitiveSearch locale:[NSLocale localeWithLocaleIdentifier:@"fr"]];
    return [[s componentsSeparatedByCharactersInSet:NSCharacterSet.alphanumericCharacterSet.invertedSet] componentsJoinedByString:@""];
}
/* Lance un outil système connu, sans passer par un shell. */
NSTask *lancer(NSString *outil,NSArray *args,void (^fin)(int code,NSString *sortie)){
    NSTask *t=[NSTask new];NSPipe *p=[NSPipe pipe];
    t.executableURL=[NSURL fileURLWithPath:outil];t.arguments=args;
    t.standardInput=NSFileHandle.fileHandleWithNullDevice;t.standardError=NSFileHandle.fileHandleWithNullDevice;t.standardOutput=p;
    NSError *e=nil;
    if(![t launchAndReturnError:&e]){dispatch_async(dispatch_get_main_queue(),^{fin(-1,@"");});return nil;}
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_UTILITY,0),^{
        NSData *d=[p.fileHandleForReading readDataToEndOfFile];[t waitUntilExit];
        NSString *s=[[NSString alloc] initWithData:d encoding:NSUTF8StringEncoding]?:@"";int code=t.terminationStatus;
        dispatch_async(dispatch_get_main_queue(),^{fin(code,s);});
    });
    return t;
}
/* Uniquement des scripts écrits ici, jamais un texte venu d’un modèle. */
static NSString *script(NSString *source,NSString **erreur){
    NSDictionary *e=nil;
    NSAppleEventDescriptor *d=[[[NSAppleScript alloc] initWithSource:source] executeAndReturnError:&e];
    if(!d){
        NSInteger n=[e[NSAppleScriptErrorNumber] integerValue];
        *erreur=n==-1743?@"Autorise JARVIS à contrôler System Events dans Réglages Système → Confidentialité et sécurité → Automatisation.":@"macOS a refusé cette action.";
        return nil;
    }
    return d.stringValue?:@"";
}
static BOOL accessible(Reponse r){
    if(AXIsProcessTrusted())return YES;
    AXIsProcessTrustedWithOptions((__bridge CFDictionaryRef)@{(__bridge NSString *)kAXTrustedCheckOptionPrompt:@YES});
    r(nil,[NSString stringWithFormat:@"Il me faut ton autorisation : %@. Active JARVIS puis redis-le-moi.",[Systeme phraseAccessibilite]]);return NO;
}
/* Position de la touche qui produit ce caractère : AZERTY et QWERTY ne placent pas A, Z, W et Q au même endroit. */
static int codeTouche(unichar c){
    TISInputSourceRef src=TISCopyCurrentKeyboardLayoutInputSource();
    if(!src)return -1;
    CFDataRef d=(CFDataRef)TISGetInputSourceProperty(src,kTISPropertyUnicodeKeyLayoutData);
    int trouve=-1;
    if(d)for(int k=0;k<51&&trouve<0;k++){
        UInt32 mort=0;UniChar s[4];UniCharCount n=0;
        if(UCKeyTranslate((const UCKeyboardLayout *)CFDataGetBytePtr(d),(UInt16)k,kUCKeyActionDisplay,0,LMGetKbdType(),kUCKeyTranslateNoDeadKeysMask,&mort,4,&n,s)==noErr&&n==1&&s[0]==c)trouve=k;
    }
    CFRelease(src);return trouve;
}
static BOOL frapper(int code,CGEventFlags f){
    if(code<0)return NO;
    CGEventRef a=CGEventCreateKeyboardEvent(NULL,(CGKeyCode)code,true),b=CGEventCreateKeyboardEvent(NULL,(CGKeyCode)code,false);
    if(!a||!b){if(a)CFRelease(a);if(b)CFRelease(b);return NO;}
    CGEventSetFlags(a,f);CGEventSetFlags(b,f);
    CGEventPost(kCGHIDEventTap,a);CGEventPost(kCGHIDEventTap,b);CFRelease(a);CFRelease(b);return YES;
}
/* Touches spéciales du clavier : luminosité et musique. */
static void toucheMedia(int code){
    for(int bas=1;bas>=0;bas--){
        NSEvent *e=[NSEvent otherEventWithType:NSEventTypeSystemDefined location:NSZeroPoint modifierFlags:bas?0xa00:0xb00 timestamp:0 windowNumber:0 context:nil subtype:8 data1:(code<<16)|((bas?0xa:0xb)<<8) data2:-1];
        if(e.CGEvent)CGEventPost(kCGHIDEventTap,e.CGEvent);
    }
}
static BOOL touche(NSString *nom){
    NSDictionary *lettres=@{@"copier":@"c",@"coller":@"v",@"couper":@"x",@"annuler":@"z",@"toutSelectionner":@"a",@"enregistrer":@"s",@"nouveau":@"n",@"onglet":@"t",@"fermer":@"w",@"imprimer":@"p"};
    if(lettres[nom])return frapper(codeTouche([lettres[nom] characterAtIndex:0]),kCGEventFlagMaskCommand);
    if([nom isEqual:@"retablir"])return frapper(codeTouche('z'),kCGEventFlagMaskCommand|kCGEventFlagMaskShift);
    if([nom isEqual:@"fermerTout"])return frapper(codeTouche('w'),kCGEventFlagMaskCommand|kCGEventFlagMaskAlternate);
    if([nom isEqual:@"pleinEcran"])return frapper(codeTouche('f'),kCGEventFlagMaskCommand|kCGEventFlagMaskControl);
    if([nom isEqual:@"verrouiller"])return frapper(codeTouche('q'),kCGEventFlagMaskCommand|kCGEventFlagMaskControl);
    if([nom isEqual:@"capture"])return frapper(20,kCGEventFlagMaskCommand|kCGEventFlagMaskShift);   // ⇧⌘3
    if([nom isEqual:@"missionControl"])return frapper(126,kCGEventFlagMaskControl|kCGEventFlagMaskSecondaryFn|kCGEventFlagMaskNumericPad);
    NSDictionary *codes=@{@"entree":@36,@"echap":@53,@"tab":@48,@"espace":@49,@"effacer":@51,@"defilerBas":@121,@"defilerHaut":@116};
    return codes[nom]?frapper([codes[nom] intValue],0):NO;
}
static id attribut(AXUIElementRef e,CFStringRef nom){
    CFTypeRef v=NULL;
    if(AXUIElementCopyAttributeValue(e,nom,&v)!=kAXErrorSuccess||!v)return nil;
    return CFBridgingRelease(v);
}
static BOOL champSecret(void){
    if(IsSecureEventInputEnabled())return YES;
    id global=CFBridgingRelease(AXUIElementCreateSystemWide());
    id cible=attribut((__bridge AXUIElementRef)global,kAXFocusedUIElementAttribute);
    return cible&&[attribut((__bridge AXUIElementRef)cible,kAXSubroleAttribute) isEqual:(__bridge NSString *)kAXSecureTextFieldSubrole];
}
NSRunningApplication *devant(void){return NSWorkspace.sharedWorkspace.frontmostApplication;}
/* Jamais de frappe ni de clic dans un terminal, un coffre de mots de passe ou les réglages de sécurité. */
/* Réglages Système : les pages ordinaires sont permises, jamais celles qui protègent le Mac. */
static id attribut(AXUIElementRef e,CFStringRef nom);
BOOL protege(NSRunningApplication *a){
    if(![a.bundleIdentifier isEqual:@"com.apple.systempreferences"])return NO;
    id app=CFBridgingRelease(AXUIElementCreateApplication(a.processIdentifier));
    AXUIElementSetMessagingTimeout((__bridge AXUIElementRef)app,1);
    id f=attribut((__bridge AXUIElementRef)app,CFSTR("AXFocusedWindow"));
    NSString *t=f?plier(Texte(attribut((__bridge AXUIElementRef)f,kAXTitleAttribute))):@"";
    for(NSString *x in @[@"confidentialite",@"privacy",@"securi",@"touchid",@"motdepasse",@"motsdepasse",@"password",@"utilisateurs",@"users",@"compteapple",@"appleaccount",@"identifiant",@"partage",@"sharing",@"vpn",@"reseau",@"network",@"coupefeu",@"firewall",@"filevault",@"ouverture",@"loginitems",@"profil",@"tempsdecran",@"screentime",@"famille",@"wallet"])
        if([t containsString:x])return YES;
    return NO;
}
BOOL interdite(NSRunningApplication *a){
    NSString *b=a.bundleIdentifier.lowercaseString?:@"";
    if(!b.length||[b isEqual:NSBundle.mainBundle.bundleIdentifier.lowercaseString])return YES;
    for(NSString *x in @[@"terminal",@"iterm",@"warp",@"ghostty",@"kitty",@"alacritty",@"keychain",@"passwords",@"1password",@"bitwarden",@"dashlane",@"lastpass",@"securityagent",@"scripteditor",@"loginwindow"])
        if([b containsString:x])return YES;
    return protege(a);
}
static BOOL ecrire(NSString *s,pid_t pid){
    for(NSUInteger i=0;i<s.length;){
        NSRange r=[s rangeOfComposedCharacterSequenceAtIndex:i];
        if(r.length>20||devant().processIdentifier!=pid)return NO;
        UniChar c[20];[s getCharacters:c range:r];
        CGEventRef a=CGEventCreateKeyboardEvent(NULL,0,true),b=CGEventCreateKeyboardEvent(NULL,0,false);
        if(!a||!b){if(a)CFRelease(a);if(b)CFRelease(b);return NO;}
        CGEventSetFlags(a,0);CGEventSetFlags(b,0);
        CGEventKeyboardSetUnicodeString(a,r.length,c);CGEventKeyboardSetUnicodeString(b,r.length,c);
        CGEventPostToPid(pid,a);CGEventPostToPid(pid,b);CFRelease(a);CFRelease(b);
        i=NSMaxRange(r);usleep(1500);
    }
    return YES;
}
/* Cherche un élément cliquable portant ce nom, d’abord le nom exact puis un nom qui commence pareil. */
static id chercher(id racine,NSString *nom){
    NSMutableArray *file=[NSMutableArray arrayWithObject:racine];id proche=nil;
    NSDate *limite=[NSDate dateWithTimeIntervalSinceNow:3];
    for(NSUInteger i=0;i<file.count&&i<5000&&limite.timeIntervalSinceNow>0;i++){
        AXUIElementRef e=(__bridge AXUIElementRef)file[i];
        CFArrayRef actions=NULL;AXUIElementCopyActionNames(e,&actions);
        NSArray *l=CFBridgingRelease(actions);
        if([l containsObject:(__bridge NSString *)kAXPressAction]){
            for(id cle in @[(__bridge id)kAXTitleAttribute,(__bridge id)kAXDescriptionAttribute,(__bridge id)kAXValueAttribute,(__bridge id)kAXHelpAttribute]){
                NSString *t=plier(Texte(attribut(e,(__bridge CFStringRef)cle)));
                if([t isEqual:nom])return file[i];
                if(!proche&&nom.length>=3&&[t hasPrefix:nom])proche=file[i];
            }
        }
        id enfants=attribut(e,kAXChildrenAttribute);
        if([enfants isKindOfClass:NSArray.class])[file addObjectsFromArray:enfants];
    }
    return proche;
}
static NSString *dossier(void){return [NSHomeDirectory() stringByAppendingPathComponent:@"JARVIS"];}
static NSString *const FICHIER=@"[\\p{L}\\d][\\p{L}\\d _-]{0,75}\\.(txt|md|py|js|json|csv|html|css|ino)";

@interface Mains ()
@property(nonatomic,strong) NSTask *travail;
@property(nonatomic,strong) NSArray *cibles;      // éléments montrés au cerveau, du dernier regard
@property(nonatomic) pid_t cible;
@property(nonatomic) BOOL arriere;   // la fenêtre regardée n’était pas devant : il faut l’y mettre avant d’agir
@property(nonatomic) NSUInteger saisie;
@property(nonatomic,strong) NSMutableArray<NSTimer *> *minuteurs;
@end
@implementation Mains
-(instancetype)init{if((self=[super init])){self.minuteurs=[NSMutableArray new];self.installeur=[Installeur new];self.intendant=[Intendant new];self.messagerie=[Messagerie new];self.videaste=[Videaste new];self.imprimante=[Imprimante new];self.sante=[Sante new];}return self;}
-(void)arreter{self.saisie++;self.cibles=nil;if(self.travail.running)[self.travail terminate];}
+(NSDictionary *)machine{
#if defined(__arm64__)
    NSString *cpu=@"Apple Silicon";
#else
    NSString *cpu=@"Intel";
#endif
    CGRect e=CGDisplayBounds(CGMainDisplayID());
    return @{@"ram":@(NSProcessInfo.processInfo.physicalMemory/1073741824ULL),@"cpu":cpu,@"os":NSProcessInfo.processInfo.operatingSystemVersionString,
             @"ax":@(AXIsProcessTrusted()),@"nomAx":[Systeme nomAccessibilite],@"ollama":@([self application:@"Ollama"]!=nil),
             @"micro":@([AVCaptureDevice authorizationStatusForMediaType:AVMediaTypeAudio]==AVAuthorizationStatusAuthorized),
             @"dictee":@([SFSpeechRecognizer authorizationStatus]==SFSpeechRecognizerAuthorizationStatusAuthorized),
             @"ecran":[NSString stringWithFormat:@"%.0f × %.0f",e.size.width,e.size.height]};
}
+(NSURL *)application:(NSString *)nom{
    NSString *cherche=plier(nom);
    if(!cherche.length||[nom containsString:@"/"])return nil;
    NSDictionary *connues=@{@"apercu":@"com.apple.Preview",@"calculatrice":@"com.apple.calculator",@"calculette":@"com.apple.calculator",@"reglagessysteme":@"com.apple.systempreferences",
        @"raccourcis":@"com.apple.shortcuts",@"musique":@"com.apple.Music",@"calendrier":@"com.apple.iCal",@"photos":@"com.apple.Photos",@"finder":@"com.apple.finder",@"plans":@"com.apple.Maps",
        @"rappels":@"com.apple.reminders",@"mail":@"com.apple.mail",@"messages":@"com.apple.MobileSMS",@"maison":@"com.apple.Home",@"contacts":@"com.apple.AddressBook",@"horloge":@"com.apple.clock",
        @"meteo":@"com.apple.weather",@"dictaphone":@"com.apple.VoiceMemos",@"appstore":@"com.apple.AppStore",@"livres":@"com.apple.iBooksX",@"chrome":@"com.google.Chrome",@"vscode":@"com.microsoft.VSCode",@"terminal":@"com.apple.Terminal",@"moniteurdactivite":@"com.apple.ActivityMonitor"};
    if(connues[cherche]){NSURL *u=[NSWorkspace.sharedWorkspace URLForApplicationWithBundleIdentifier:connues[cherche]];if(u)return u;}
    NSFileManager *fm=NSFileManager.defaultManager;NSURL *proche=nil;
    for(NSString *d in @[@"/Applications",[NSHomeDirectory() stringByAppendingPathComponent:@"Applications"],@"/System/Applications",@"/Applications/Utilities",@"/System/Applications/Utilities"]){
        NSMutableArray *l=[NSMutableArray new];
        for(NSString *x in [fm contentsOfDirectoryAtPath:d error:NULL]){
            NSString *p=[d stringByAppendingPathComponent:x];
            if([x.pathExtension isEqual:@"app"])[l addObject:p];
            else if([d isEqual:@"/Applications"]&&![x hasPrefix:@"."])   // Blender, Adobe… sont parfois dans un sous-dossier
                for(NSString *y in [fm contentsOfDirectoryAtPath:p error:NULL])if([y.pathExtension isEqual:@"app"])[l addObject:[p stringByAppendingPathComponent:y]];
        }
        for(NSString *p in l){
            NSString *n=plier(p.lastPathComponent.stringByDeletingPathExtension),*affiche=plier([[fm displayNameAtPath:p] stringByReplacingOccurrencesOfString:@".app" withString:@""]);
            if([n isEqual:cherche]||[affiche isEqual:cherche])return [NSURL fileURLWithPath:p];
            if(!proche&&cherche.length>=4&&([n hasPrefix:cherche]||[affiche hasPrefix:cherche]))proche=[NSURL fileURLWithPath:p];
        }
    }
    return proche;
}
/* Le Bluetooth direct de mBlock n’existe que dans Chrome et Edge. Ouvert ainsi, il a sa propre fenêtre, comme une application. */
+(void)mblock:(NSString *)navigateur reponse:(Reponse)r{
    NSURL *u=[Mains application:[navigateur isEqual:@"Microsoft Edge"]?navigateur:@"Google Chrome"];
    if(!u){r(nil,@"Je ne trouve pas Google Chrome, et mBlock en a besoin pour le Bluetooth.");return;}
    lancer(@"/usr/bin/open",@[@"-n",@"-a",u.path,@"--args",@"--app=https://ide.mblock.cc/"],^(int c,NSString *s){if(c==0)r(@"",nil);else r(nil,@"Je n’ai pas réussi à ouvrir mBlock dans Chrome.");});
}
+(void)raccourcis:(Reponse)r{
    lancer(@"/usr/bin/shortcuts",@[@"list"],^(int c,NSString *s){
        NSMutableArray *l=[NSMutableArray new];
        for(NSString *x in [s componentsSeparatedByCharactersInSet:NSCharacterSet.newlineCharacterSet])if(x.length&&x.length<=120&&l.count<300)[l addObject:x];
        r(l,nil);
    });
}
-(void)fichier:(NSString *)k nom:(NSString *)a contenu:(NSString *)b reponse:(Reponse)r{
    NSString *chemin=dossier();const char *p=chemin.fileSystemRepresentation;
    if(mkdir(p,0700)<0&&errno!=EEXIST){r(nil,@"Impossible de créer le dossier JARVIS.");return;}
    int d=open(p,O_DIRECTORY|O_NOFOLLOW|O_RDONLY);struct stat ds;
    if(d<0||fstat(d,&ds)!=0||ds.st_uid!=getuid()||(ds.st_mode&0022)){
        if(d>=0)close(d);
        r(nil,@"Le dossier JARVIS doit être un dossier personnel, sans lien ni écriture partagée.");return;
    }
    if([k isEqual:@"liste"]){
        close(d);NSMutableArray *l=[NSMutableArray new];
        for(NSString *x in [[NSFileManager.defaultManager contentsOfDirectoryAtPath:chemin error:NULL] sortedArrayUsingSelector:@selector(localizedStandardCompare:)])if(correspond(x,FICHIER))[l addObject:x];
        NSUInteger n=l.count;
        if(!n){r(@"Le dossier JARVIS est vide.",nil);return;}
        NSString *debut=[[l subarrayWithRange:NSMakeRange(0,MIN(n,8))] componentsJoinedByString:@", "];
        r([NSString stringWithFormat:@"Tu as %lu fichier%@ : %@%@.",(unsigned long)n,n>1?@"s":@"",debut,n>8?@", et d’autres":@""],nil);return;
    }
    BOOL projet=[k isEqual:@"projet"];
    if(!correspond(a,projet?@"[\\p{L}\\d][\\p{L}\\d _-]{0,75}\\.mblock":FICHIER)){close(d);r(nil,@"Ce nom de fichier ne convient pas.");return;}
    const char *nom=a.fileSystemRepresentation;
    if(projet||[k isEqual:@"creer"]){
        NSData *o=projet?[[NSData alloc] initWithBase64EncodedString:b options:0]:[b dataUsingEncoding:NSUTF8StringEncoding];
        if(!o.length){close(d);r(nil,@"Le contenu est vide.");return;}
        int f=openat(d,nom,O_WRONLY|O_CREAT|O_EXCL|O_NOFOLLOW,0600);close(d);
        if(f<0){r(nil,@"Un fichier porte déjà ce nom. Je n’ai rien remplacé.");return;}
        const unsigned char *c=o.bytes;size_t reste=o.length;
        while(reste){ssize_t n=write(f,c,reste);if(n<0&&errno==EINTR)continue;if(n<=0)break;c+=n;reste-=(size_t)n;}
        if(close(f)||reste)r(nil,@"L’écriture n’est pas complète. Vérifie l’espace disponible.");
        else if(projet){
            NSURL *app=[Mains application:@"mBlock"],*u=[NSURL fileURLWithPath:[chemin stringByAppendingPathComponent:a]];
            if(!app){[NSWorkspace.sharedWorkspace activateFileViewerSelectingURLs:@[u]];[Mains mblock:@"" reponse:^(id v,NSString *e){r(nil,@"Tes blocs sont prêts. Dans mBlock, clique sur Fichier, puis Ouvrir depuis ton ordinateur, et prends le fichier que je t’ai montré dans le dossier JARVIS.");}];return;}
            [NSWorkspace.sharedWorkspace openURLs:@[u] withApplicationAtURL:app configuration:[NSWorkspaceOpenConfiguration configuration] completionHandler:^(NSRunningApplication *x,NSError *e){
                dispatch_async(dispatch_get_main_queue(),^{if(e)r(nil,@"Le projet est prêt dans le dossier JARVIS, mais mBlock ne l’a pas ouvert. Double-clique dessus.");else r(@"",nil);});
            }];
        }
        else r([a stringByAppendingString:@" est enregistré dans le dossier JARVIS."],nil);
        return;
    }
    struct stat st;BOOL ok=fstatat(d,nom,&st,AT_SYMLINK_NOFOLLOW)==0&&S_ISREG(st.st_mode)&&st.st_nlink==1&&st.st_uid==getuid();
    close(d);
    if(!ok){r(nil,[NSString stringWithFormat:@"Je ne trouve pas %@ dans le dossier JARVIS.",a]);return;}
    NSURL *u=[NSURL fileURLWithPath:[chemin stringByAppendingPathComponent:a]];
    if([k isEqual:@"corbeille"]){
        NSError *e=nil;
        if([NSFileManager.defaultManager trashItemAtURL:u resultingItemURL:NULL error:&e])r(@"C’est dans la corbeille.",nil);else r(nil,@"La corbeille a refusé ce fichier.");
        return;
    }
    NSURL *app=[Mains application:b]?:[Mains application:@"TextEdit"];   // ouvrirFichier
    [NSWorkspace.sharedWorkspace openURLs:@[u] withApplicationAtURL:app configuration:[NSWorkspaceOpenConfiguration configuration] completionHandler:^(NSRunningApplication *x,NSError *e){
        dispatch_async(dispatch_get_main_queue(),^{if(e)r(nil,@"Le fichier est créé, mais je n’ai pas pu l’ouvrir.");else r(@"",nil);});
    }];
}
/* L’utilisateur choisit lui-même le document dans une fenêtre. */
-(void)document:(BOOL)jeter reponse:(Reponse)r{
    [NSApp activateIgnoringOtherApps:YES];
    NSOpenPanel *p=[NSOpenPanel openPanel];
    p.message=jeter?@"Choisis le document à mettre à la corbeille":@"Choisis le document à ouvrir";
    p.prompt=jeter?@"Mettre à la corbeille":@"Ouvrir";
    p.allowsMultipleSelection=NO;p.canChooseDirectories=NO;p.canChooseFiles=YES;p.resolvesAliases=NO;
    if([p runModal]!=NSModalResponseOK||!p.URL.isFileURL){r(@"Tu n’as rien choisi, je n’ai touché à rien.",nil);return;}
    NSString *c=p.URL.URLByStandardizingPath.path,*moi=[NSHomeDirectory() stringByAppendingString:@"/"];
    NSArray *types=@[@"pdf",@"txt",@"md",@"rtf",@"csv",@"json",@"pages",@"numbers",@"key",@"docx",@"xlsx",@"pptx",@"png",@"jpg",@"jpeg",@"heic",@"webp",@"mov",@"mp4",@"mp3",@"stl",@"3mf",@"blend",@"mblock",@"py"];
    struct stat st;
    if(![c hasPrefix:moi]||[c hasPrefix:[moi stringByAppendingString:@"Library/"]]||[c containsString:@"/."]||![types containsObject:c.pathExtension.lowercaseString]||
       lstat(c.fileSystemRepresentation,&st)!=0||!S_ISREG(st.st_mode)||st.st_uid!=getuid()){r(nil,@"Choisis plutôt un document personnel de ton dossier.");return;}
    if(jeter){
        if([NSFileManager.defaultManager trashItemAtURL:p.URL resultingItemURL:NULL error:NULL])r(@"C’est dans la corbeille.",nil);else r(nil,@"La corbeille a refusé ce document.");
    }else if([NSWorkspace.sharedWorkspace openURL:p.URL])r(@"J’ouvre.",nil);else r(nil,@"Je n’ai pas pu l’ouvrir.");
}
-(void)cliquer:(NSString *)nom reponse:(Reponse)r{
    if(!accessible(r))return;
    NSRunningApplication *a=devant();
    if(interdite(a)){r(nil,@"Je ne clique pas dans cette application, par sécurité.");return;}
    id app=CFBridgingRelease(AXUIElementCreateApplication(a.processIdentifier));
    AXUIElementRef e=(__bridge AXUIElementRef)app;
    AXUIElementSetMessagingTimeout(e,1);
    AXUIElementSetAttributeValue(e,CFSTR("AXManualAccessibility"),kCFBooleanTrue);   // applications web comme mBlock ou VS Code
    NSString *n=plier(nom);
    id fenetre=attribut(e,kAXFocusedWindowAttribute),cible=fenetre?chercher(fenetre,n):nil;
    if(!cible){id menu=attribut(e,kAXMenuBarAttribute);if(menu)cible=chercher(menu,n);}
    if(!cible){r(nil,[NSString stringWithFormat:@"Je ne vois pas « %@ » dans %@.",nom,a.localizedName?:@"cette fenêtre"]);return;}
    AXError x=AXUIElementPerformAction((__bridge AXUIElementRef)cible,kAXPressAction);
    // Un bouton qui ouvre une fenêtre modale répond parfois trop tard : le clic est parti quand même.
    if(x==kAXErrorSuccess||x==kAXErrorCannotComplete)r(@"C’est cliqué.",nil);else r(nil,@"Le clic a été refusé.");
}
-(NSArray *)elements:(NSDictionary *)vue{
    NSMutableArray *cibles=[NSMutableArray new],*l=[NSMutableArray new];NSMutableSet *vus=[NSMutableSet new];
    self.cible=(pid_t)[vue[@"pid"] intValue];self.arriere=devant().processIdentifier!=self.cible;
    if(AXIsProcessTrusted()){
        id app=CFBridgingRelease(AXUIElementCreateApplication(self.cible));AXUIElementRef e=(__bridge AXUIElementRef)app;
        AXUIElementSetMessagingTimeout(e,0.5);AXUIElementSetAttributeValue(e,CFSTR("AXManualAccessibility"),kCFBooleanTrue);
        id f=attribut(e,kAXFocusedWindowAttribute);
        NSMutableArray *file=f?[NSMutableArray arrayWithObject:f]:[NSMutableArray new];
        NSDate *limite=[NSDate dateWithTimeIntervalSinceNow:1.5];
        for(NSUInteger i=0;i<file.count&&i<3000&&l.count<90&&limite.timeIntervalSinceNow>0;i++){
            AXUIElementRef x=(__bridge AXUIElementRef)file[i];
            NSString *role=Texte(attribut(x,kAXRoleAttribute));
            BOOL champ=[role isEqual:@"AXTextField"]||[role isEqual:@"AXTextArea"]||[role isEqual:@"AXComboBox"];
            CFArrayRef ac=NULL;AXUIElementCopyActionNames(x,&ac);NSArray *actions=CFBridgingRelease(ac);
            if(champ||[actions containsObject:(__bridge NSString *)kAXPressAction]){
                NSString *n=@"";
                for(id cle in @[(__bridge id)kAXTitleAttribute,(__bridge id)kAXDescriptionAttribute,(__bridge id)kAXPlaceholderValueAttribute,(__bridge id)kAXHelpAttribute]){
                    n=Texte(attribut(x,(__bridge CFStringRef)cle));if(n.length)break;
                }
                BOOL secret=[attribut(x,kAXSubroleAttribute) isEqual:(__bridge NSString *)kAXSecureTextFieldSubrole];
                if(!secret&&(n.length||champ)){
                    if(n.length>80)n=[n substringToIndex:80];
                    [vus addObject:plier(n)];[l addObject:@{@"id":@(cibles.count),@"nom":champ?[@"[champ de texte] " stringByAppendingString:n]:n}];
                    [cibles addObject:@{@"ax":file[i],@"champ":@(champ)}];
                }
            }
            id enfants=attribut(x,kAXChildrenAttribute);
            if([enfants isKindOfClass:NSArray.class])[file addObjectsFromArray:enfants];
        }
    }
    for(NSDictionary *t in vue[@"places"]){   // textes lus à l’image, utiles quand l’application ne décrit pas ses boutons
        NSString *n=t[@"nom"];
        if(l.count>=140)break;
        if(n.length>60||[vus containsObject:plier(n)])continue;
        [l addObject:@{@"id":@(cibles.count),@"nom":n}];[cibles addObject:t];
    }
    self.cibles=cibles;return l;
}
-(void)element:(NSInteger)i reponse:(Reponse)r{
    if(!accessible(r))return;
    if(CGEventSourceKeyState(kCGEventSourceStateCombinedSessionState,53)){r(nil,@"Tu as appuyé sur Échap, je m’arrête.");return;}
    if(self.arriere){
        self.arriere=NO;
        [[NSRunningApplication runningApplicationWithProcessIdentifier:self.cible] activateWithOptions:NSApplicationActivateIgnoringOtherApps];
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW,600*NSEC_PER_MSEC),dispatch_get_main_queue(),^{[self element:i reponse:r];});return;
    }
    if(i<0||i>=(NSInteger)self.cibles.count||devant().processIdentifier!=self.cible||interdite(devant())){r(nil,@"La fenêtre a changé, je m’arrête.");return;}
    NSDictionary *c=self.cibles[(NSUInteger)i];
    if(c[@"ax"]){
        AXUIElementRef x=(__bridge AXUIElementRef)c[@"ax"];
        AXError e=[c[@"champ"] boolValue]?AXUIElementSetAttributeValue(x,kAXFocusedAttribute,kCFBooleanTrue):AXUIElementPerformAction(x,kAXPressAction);
        if(e==kAXErrorSuccess||e==kAXErrorCannotComplete)r(@"",nil);else r(nil,@"Ce bouton ne répond pas.");
        return;
    }
    CGPoint p=CGPointMake([c[@"x"] doubleValue],[c[@"y"] doubleValue]);
    AXUIElementRef tout=AXUIElementCreateSystemWide(),la=NULL;pid_t qui=0;
    AXUIElementCopyElementAtPosition(tout,(float)p.x,(float)p.y,&la);
    if(la){AXUIElementGetPid(la,&qui);CFRelease(la);}
    CFRelease(tout);
    if(qui!=self.cible){r(nil,@"Quelque chose cache le bouton, je m’arrête.");return;}
    CGEventRef a=CGEventCreateMouseEvent(NULL,kCGEventLeftMouseDown,p,kCGMouseButtonLeft),b=CGEventCreateMouseEvent(NULL,kCGEventLeftMouseUp,p,kCGMouseButtonLeft);
    if(a&&b){CGEventPost(kCGHIDEventTap,a);usleep(40000);CGEventPost(kCGHIDEventTap,b);r(@"",nil);}else r(nil,@"Clic impossible.");
    if(a)CFRelease(a);
    if(b)CFRelease(b);
}
/* Tape le programme dans l’éditeur Python de mBlock, ligne par ligne, sans presse-papiers. */
-(void)saisir:(NSString *)code reponse:(Reponse)r{
    if(!accessible(r))return;
    NSURL *app=[Mains application:@"mBlock"];
    if(app)[NSWorkspace.sharedWorkspace openApplicationAtURL:app configuration:[NSWorkspaceOpenConfiguration configuration] completionHandler:nil];
    else [NSWorkspace.sharedWorkspace openURL:[NSURL URLWithString:@"https://python.mblock.cc/"]];
    if(self.montrer)self.montrer(@"Ouvre l’éditeur Python et clique dans la page. J’écris dès que tu y es.");
    NSArray *lignes=[code componentsSeparatedByString:@"\n"];
    NSUInteger n=++self.saisie;__block int essais=0,pret=0;
    [NSTimer scheduledTimerWithTimeInterval:0.5 repeats:YES block:^(NSTimer *t){
        if(n!=self.saisie){[t invalidate];r(nil,@"J’arrête d’écrire.");return;}
        if(++essais>180){[t invalidate];r(nil,@"Je n’ai pas vu l’éditeur Python. Le code est gardé dans le dossier JARVIS.");return;}
        NSRunningApplication *a=devant();
        if(interdite(a)){pret=0;return;}
        id x=CFBridgingRelease(AXUIElementCreateApplication(a.processIdentifier));AXUIElementRef e=(__bridge AXUIElementRef)x;
        AXUIElementSetMessagingTimeout(e,0.4);AXUIElementSetAttributeValue(e,CFSTR("AXManualAccessibility"),kCFBooleanTrue);
        id f=attribut(e,kAXFocusedWindowAttribute),c=attribut(e,kAXFocusedUIElementAttribute);
        NSString *ou=plier([(a.localizedName?:@"") stringByAppendingString:f?Texte(attribut((__bridge AXUIElementRef)f,kAXTitleAttribute)):@""]);
        BOOL zone=c&&[@[@"AXTextArea",@"AXTextField"] containsObject:Texte(attribut((__bridge AXUIElementRef)c,kAXRoleAttribute))];
        if(!([ou containsString:@"mblock"]&&zone&&!champSecret())){pret=0;return;}
        if(++pret<3)return;   // une seconde et demie de stabilité avant d’écrire
        [t invalidate];
        if(self.montrer)self.montrer(@"J’écris ton code…");
        [self ligne:0 de:lignes dans:a.processIdentifier ticket:n reponse:r];
    }];
}
-(void)ligne:(NSUInteger)i de:(NSArray *)l dans:(pid_t)pid ticket:(NSUInteger)n reponse:(Reponse)r{
    if(i>=l.count){r(@"",nil);return;}
    if(n!=self.saisie||CGEventSourceKeyState(kCGEventSourceStateCombinedSessionState,53)||devant().processIdentifier!=pid){r(nil,@"J’ai arrêté d’écrire. La fin du code est dans le dossier JARVIS.");return;}
    if(i){
        frapper(53,0);usleep(8000);frapper(36,0);usleep(25000);                                 // ferme les suggestions, puis va à la ligne
        frapper(123,kCGEventFlagMaskCommand|kCGEventFlagMaskShift|kCGEventFlagMaskSecondaryFn|kCGEventFlagMaskNumericPad);usleep(15000);   // l’espace ajouté par l’éditeur sera remplacé
    }
    if([l[i] length]&&!ecrire(l[i],pid)){r(nil,@"J’ai été interrompu. La fin du code est dans le dossier JARVIS.");return;}
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,45*NSEC_PER_MSEC),dispatch_get_main_queue(),^{[self ligne:i+1 de:l dans:pid ticket:n reponse:r];});
}
-(void)minuteur:(NSInteger)s reponse:(Reponse)r{
    __weak Mains *moi=self;
    NSTimer *t=[NSTimer timerWithTimeInterval:s repeats:NO block:^(NSTimer *x){
        [moi.minuteurs removeObject:x];if(moi.minuteurFini)moi.minuteurFini(@"Ton minuteur est terminé.");
    }];
    [NSRunLoop.mainRunLoop addTimer:t forMode:NSRunLoopCommonModes];[self.minuteurs addObject:t];
    NSInteger h=s/3600,m=s%3600/60,x=s%60;NSMutableArray *l=[NSMutableArray new];
    if(h)[l addObject:[NSString stringWithFormat:@"%ld heure%@",(long)h,h>1?@"s":@""]];
    if(m)[l addObject:[NSString stringWithFormat:@"%ld minute%@",(long)m,m>1?@"s":@""]];
    if(x)[l addObject:[NSString stringWithFormat:@"%ld seconde%@",(long)x,x>1?@"s":@""]];
    r([NSString stringWithFormat:@"Minuteur lancé : %@.",[l componentsJoinedByString:@" "]],nil);
}
/* Une application ouverte, par le nom que l’utilisateur voit : exact d’abord, sinon le début ou un mot du nom. */
static NSRunningApplication *ouverte(NSString *nom){
    NSString *n=plier(nom);NSRunningApplication *proche=nil;
    if(!n.length)return nil;
    for(NSRunningApplication *x in NSWorkspace.sharedWorkspace.runningApplications){
        if(x.activationPolicy!=NSApplicationActivationPolicyRegular)continue;
        NSString *a=plier(x.localizedName?:@""),*f=plier(x.bundleURL.path.lastPathComponent.stringByDeletingPathExtension?:@"");
        if([a isEqual:n]||[f isEqual:n])return x;
        if(!proche&&n.length>=4&&([a containsString:n]||[f containsString:n]))proche=x;
    }
    return proche;
}
BOOL navigateur(NSRunningApplication *a){
    return [@[@"com.apple.Safari",@"com.google.Chrome",@"com.microsoft.edgemac",@"org.mozilla.firefox",@"com.brave.Browser",@"company.thebrowser.Browser",@"com.operasoftware.Opera"] containsObject:a.bundleIdentifier?:@""];
}
+(NSString *)ouvertes{
    NSMutableArray *l=[NSMutableArray new];
    for(NSRunningApplication *x in NSWorkspace.sharedWorkspace.runningApplications)
        if(x.activationPolicy==NSApplicationActivationPolicyRegular&&x.localizedName.length)[l addObject:x.localizedName];
    return [l componentsJoinedByString:@", "];
}
/* Le bouton rouge de chaque fenêtre, sans la mettre devant. Recommence tant qu’il en reste, car un onglet peut en cacher un autre. */
static NSArray *fenetres(NSRunningApplication *a){
    id app=CFBridgingRelease(AXUIElementCreateApplication(a.processIdentifier));
    AXUIElementSetMessagingTimeout((__bridge AXUIElementRef)app,1);
    id l=attribut((__bridge AXUIElementRef)app,CFSTR("AXWindows"));NSMutableArray *b=[NSMutableArray new];
    if([l isKindOfClass:NSArray.class])for(id f in l){id x=attribut((__bridge AXUIElementRef)f,CFSTR("AXCloseButton"));if(x)[b addObject:x];}
    return b;
}
-(void)vider:(NSRunningApplication *)a tour:(int)n depart:(NSUInteger)depart reste:(NSUInteger)avant bloque:(int)bloque reponse:(Reponse)r{
    NSArray *l=fenetres(a);NSString *nom=a.localizedName?:@"l’application";
    if(!l.count){r(depart?[NSString stringWithFormat:@"%@ n’a plus rien d’ouvert.",nom]:[NSString stringWithFormat:@"%@ n’a aucune fenêtre ouverte.",nom],nil);return;}
    bloque=n&&l.count>=avant?bloque+1:0;
    if(n>=40||bloque>=4){r([NSString stringWithFormat:@"J’ai fermé ce que je pouvais. %@ te pose sûrement une question avant de fermer, réponds-lui.",nom],nil);return;}
    for(id b in l)AXUIElementPerformAction((__bridge AXUIElementRef)b,kAXPressAction);
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,450*NSEC_PER_MSEC),dispatch_get_main_queue(),^{[self vider:a tour:n+1 depart:n?depart:l.count reste:l.count bloque:bloque reponse:r];});
}
/* Onglets de navigateur dont le site, sinon le titre, contient ce mot. */
static NSString *const ONGLETS=@"function run(a){const p=s=>String(s||'').normalize('NFD').replace(/[^\\x20-\\x7e]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');const mot=p(a[0]);if(mot.length<2)return '0';"
 "const l=[];for(const nom of ['Google Chrome','Safari','Microsoft Edge','Brave Browser']){try{const A=Application(nom);if(!A.running())continue;"
 "for(const w of A.windows())for(const t of w.tabs()){const u=String(t.url()||'');l.push({t:t,h:p((u.split('/')[2]||'')),n:p(nom==='Safari'?t.name():t.title())})}}catch(e){}}"
 "let c=l.filter(x=>x.h.includes(mot));if(!c.length)c=l.filter(x=>x.n.includes(mot));let n=0;for(const x of c.reverse()){try{x.t.close();n++}catch(e){}}return String(n)}";
-(void)fermerFenetres:(NSString *)nom onglet:(BOOL)onglet reponse:(Reponse)r{
    if(!accessible(r))return;
    NSRunningApplication *a=nom.length?ouverte(nom):devant();
    // Une application ouverte passe d’abord : Terminal, Finder, Blender… Seuls les noms qui sont aussi des sites sont cherchés dans le navigateur.
    BOOL site=[@[@"claude",@"chatgpt",@"youtube",@"gmail",@"google",@"netflix",@"whatsapp",@"canva",@"github",@"icloud",@"googledrive",@"mblock",@"discord",@"spotify",@"twitch",@"amazon",@"leboncoin",@"tiktok",@"instagram",@"facebook",@"primevideo",@"disney+",@"disneyplus",@"wikipedia",@"eduscol",@"geogebra",@"service-public"] containsObject:plier(nom)];
    if(a&&!(onglet&&site)){[self vider:a tour:0 depart:0 reste:0 bloque:0 reponse:r];return;}
    lancer(@"/usr/bin/osascript",@[@"-l",@"JavaScript",@"-e",ONGLETS,nom],^(int c,NSString *s){
        NSInteger n=c==0?s.integerValue:0;
        if(n>0)r(n==1?[NSString stringWithFormat:@"J’ai fermé l’onglet %@.",nom]:[NSString stringWithFormat:@"J’ai fermé %ld onglets %@.",(long)n,nom],nil);
        else if(a)[self vider:a tour:0 depart:0 reste:0 bloque:0 reponse:r];
        else r(nil,[NSString stringWithFormat:@"Je ne vois ni application ni onglet qui s’appelle %@. J’ai devant moi : %@.",nom,[Mains ouvertes]]);
    });
}
/* Ferme proprement chaque application visible : un travail non enregistré fait toujours poser la question. */
-(void)toutFermer:(NSString *)sauf reponse:(Reponse)r{
    NSMutableSet *garder=[NSMutableSet new];NSString *web=@"";
    NSArray *sites=@[@"claude",@"chatgpt",@"youtube",@"gmail",@"google",@"netflix",@"whatsapp",@"canva",@"github",@"icloud",@"googledrive",@"mblock",@"twitch",@"amazon",@"leboncoin",@"tiktok",@"instagram",@"facebook",@"primevideo",@"disney+",@"disneyplus",@"wikipedia",@"eduscol",@"geogebra",@"service-public"];
    for(NSString *x in [sauf componentsSeparatedByString:@","]){
        NSString *n=[x stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceCharacterSet];
        if(!n.length)continue;
        NSRunningApplication *la=ouverte(n);
        if(la){[garder addObject:@(la.processIdentifier)];continue;}
        NSMutableArray *noms=[NSMutableArray new];NSUInteger nav=0;
        for(NSRunningApplication *y in NSWorkspace.sharedWorkspace.runningApplications){
            if(y.activationPolicy!=NSApplicationActivationPolicyRegular||[y.bundleIdentifier isEqual:@"com.apple.finder"])continue;
            [noms addObject:y.localizedName?:@"?"];
            if([sites containsObject:plier(n)]&&navigateur(y)){[garder addObject:@(y.processIdentifier)];nav++;}   // c’est un site : on garde le navigateur
        }
        if(nav){web=[NSString stringWithFormat:@" J’ai gardé ton navigateur, au cas où %@ serait dedans.",n];continue;}
        if([Mains application:n])continue;   // installée mais pas ouverte : rien à garder
        r(nil,noms.count?[NSString stringWithFormat:@"Je ne vois pas %@, alors je n’ai rien fermé. J’ai devant moi : %@. Laquelle je garde ?",n,[noms componentsJoinedByString:@", "]]:@"Tout est déjà fermé.");return;
    }
    NSMutableArray *l=[NSMutableArray new];
    for(NSRunningApplication *x in NSWorkspace.sharedWorkspace.runningApplications){
        if(x.activationPolicy!=NSApplicationActivationPolicyRegular||[x.bundleIdentifier isEqual:@"com.apple.finder"]||[x.bundleIdentifier isEqual:NSBundle.mainBundle.bundleIdentifier]||[garder containsObject:@(x.processIdentifier)])continue;
        [l addObject:x];
    }
    if(!l.count){r(@"Il n’y a rien d’autre à fermer.",nil);return;}
    for(NSRunningApplication *x in l)[x terminate];
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,4*NSEC_PER_SEC),dispatch_get_main_queue(),^{
        NSMutableArray *reste=[NSMutableArray new];
        for(NSRunningApplication *x in l)if(!x.terminated)[reste addObject:x.localizedName?:@"une application"];
        NSUInteger n=l.count-reste.count;
        NSString *fait=n==0?@"":[NSString stringWithFormat:@"J’ai fermé %lu application%@.",(unsigned long)n,n>1?@"s":@""];
        if(!reste.count)r([fait stringByAppendingString:web],nil);
        else r([[NSString stringWithFormat:@"%@ %@ %@ encore ouvert, sûrement pour te demander d’enregistrer.",fait,[reste componentsJoinedByString:@", "],reste.count>1?@"sont":@"est"] stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceCharacterSet],nil);
    });
}
/* Notifications : macOS ne les donne pas aux applications, alors JARVIS lit le Centre de notifications affiché.
   Tout reste sur le Mac. Rend nil si le centre n’est pas à l’écran. */
static NSString *texteNotification(id e){
    NSString *d=Texte(attribut((__bridge AXUIElementRef)e,kAXDescriptionAttribute));
    if(d.length>2)return d;
    NSMutableArray *file=[NSMutableArray arrayWithObject:e],*l=[NSMutableArray new];
    for(NSUInteger i=0;i<file.count&&i<60;i++){
        AXUIElementRef x=(__bridge AXUIElementRef)file[i];
        if([attribut(x,kAXRoleAttribute) isEqual:@"AXStaticText"]){NSString *v=Texte(attribut(x,kAXValueAttribute));if(v.length&&![l containsObject:v])[l addObject:v];}
        id c=attribut(x,kAXChildrenAttribute);if([c isKindOfClass:NSArray.class])[file addObjectsFromArray:c];
    }
    return [l componentsJoinedByString:@", "];
}
static NSArray *lireNotifications(void){
    NSRunningApplication *a=[NSRunningApplication runningApplicationsWithBundleIdentifier:@"com.apple.notificationcenterui"].firstObject;
    if(!a)return nil;
    id app=CFBridgingRelease(AXUIElementCreateApplication(a.processIdentifier));
    AXUIElementSetMessagingTimeout((__bridge AXUIElementRef)app,1);
    id f=attribut((__bridge AXUIElementRef)app,CFSTR("AXWindows"));
    if(![f isKindOfClass:NSArray.class]||![f count])return nil;
    NSMutableArray *file=[NSMutableArray arrayWithArray:f],*l=[NSMutableArray new];
    NSDate *limite=[NSDate dateWithTimeIntervalSinceNow:3];
    for(NSUInteger i=0;i<file.count&&i<2500&&l.count<12&&limite.timeIntervalSinceNow>0;i++){
        AXUIElementRef x=(__bridge AXUIElementRef)file[i];
        if([Texte(attribut(x,kAXSubroleAttribute)) hasPrefix:@"AXNotificationCenter"]){
            NSString *s=texteNotification(file[i]);
            if(s.length&&![l containsObject:s])[l addObject:s.length>220?[[s substringToIndex:220] stringByAppendingString:@"…"]:s];
            continue;
        }
        id c=attribut(x,kAXChildrenAttribute);if([c isKindOfClass:NSArray.class])[file addObjectsFromArray:c];
    }
    return l;
}
/* Même geste que cliquer sur l’heure en haut à droite : ouvre ou referme le centre. */
static void basculerCentre(void){
    NSRunningApplication *a=[NSRunningApplication runningApplicationsWithBundleIdentifier:@"com.apple.controlcenter"].firstObject;
    if(a){
        id app=CFBridgingRelease(AXUIElementCreateApplication(a.processIdentifier));
        AXUIElementSetMessagingTimeout((__bridge AXUIElementRef)app,1);
        for(NSString *cle in @[@"AXExtrasMenuBar",@"AXMenuBar"]){
            id barre=attribut((__bridge AXUIElementRef)app,(__bridge CFStringRef)cle),l=barre?attribut((__bridge AXUIElementRef)barre,kAXChildrenAttribute):nil;
            if(![l isKindOfClass:NSArray.class])continue;
            for(id x in l)if([Texte(attribut((__bridge AXUIElementRef)x,CFSTR("AXIdentifier"))) hasSuffix:@"clock"]){
                AXError e=AXUIElementPerformAction((__bridge AXUIElementRef)x,kAXPressAction);
                if(e==kAXErrorSuccess||e==kAXErrorCannotComplete)return;
            }
        }
    }
    frapper(codeTouche('n'),kCGEventFlagMaskSecondaryFn);   // 🌐 N
}
-(void)notifications:(Reponse)r{
    if(!accessible(r))return;
    NSArray *avant=lireNotifications();
    basculerCentre();
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,1500*NSEC_PER_MSEC),dispatch_get_main_queue(),^{
        NSArray *l=lireNotifications();
        BOOL ouvert=l!=nil;
        if(avant.count>l.count)l=avant;      // le centre était déjà ouvert, ou une bannière était affichée
        if(ouvert)basculerCentre();
        if(!l){r(nil,@"Je n’ai pas réussi à ouvrir le Centre de notifications.");return;}
        if(!l.count){r(@"Je ne vois aucune notification.",nil);return;}
        NSUInteger n=MIN((NSUInteger)5,l.count);
        NSMutableString *s=[NSMutableString stringWithString:l.count==1?@"Tu as une notification. ":l.count>n?[NSString stringWithFormat:@"Voici les %lu dernières. ",(unsigned long)n]:[NSString stringWithFormat:@"Tu as %lu notifications. ",(unsigned long)l.count]];
        for(NSUInteger i=0;i<n;i++){NSString *x=l[i];[s appendFormat:@"%@%@ ",x,[x hasSuffix:@"."]||[x hasSuffix:@"!"]||[x hasSuffix:@"?"]||[x hasSuffix:@"…"]?@"":@"."];}
        r([s stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceCharacterSet],nil);
    });
}
/* Ce qui vient d’être fait au clavier, en clair. Seulement l’envoi de la touche : JARVIS ne voit pas ce que l’application en a fait. */
-(NSString *)ditTouche:(NSString *)a{
    NSDictionary *l=@{@"copier":@"J’ai copié la sélection.",@"coller":@"J’ai collé.",@"couper":@"J’ai coupé la sélection.",@"annuler":@"J’ai annulé la dernière action.",@"retablir":@"J’ai rétabli.",@"toutSelectionner":@"J’ai tout sélectionné.",@"enregistrer":@"J’ai demandé l’enregistrement.",@"nouveau":@"J’ai demandé un nouveau document.",@"onglet":@"J’ai demandé un nouvel onglet.",@"fermer":@"J’ai demandé la fermeture.",@"fermerTout":@"J’ai demandé la fermeture des fenêtres.",@"imprimer":@"J’ai demandé l’impression.",@"entree":@"J’ai appuyé sur Entrée.",@"echap":@"J’ai appuyé sur Échap.",@"tab":@"J’ai appuyé sur Tab.",@"espace":@"J’ai appuyé sur Espace.",@"effacer":@"J’ai appuyé sur Effacer.",@"pleinEcran":@"J’ai demandé le plein écran.",@"missionControl":@"J’affiche tes fenêtres.",@"defilerBas":@"Je descends.",@"defilerHaut":@"Je remonte."};
    return l[a]?:@"J’ai appuyé sur la touche.";
}
-(void)agir:(NSDictionary *)d reponse:(Reponse)r{
    NSString *k=Texte(d[@"k"]),*a=Texte(d[@"a"]),*b=Texte(d[@"b"]),*e=nil;
    // Une page entière part vers le photographe : la limite d’une phrase ne lui convient pas.
    if(a.length>([@[@"pagePhoto",@"pageImages"] containsObject:k]?2000000:1500)||b.length>([@[@"projet",@"creation",@"atelierEcrire"] containsObject:k]?800000:30000)){r(nil,@"C’est trop long.");return;}
    if([k isEqual:@"ouvrir"]){
        NSURL *u=[Mains application:a];
        if(!u){r(nil,[NSString stringWithFormat:@"Je ne trouve pas l’application %@.",a]);return;}
        [NSWorkspace.sharedWorkspace openApplicationAtURL:u configuration:[NSWorkspaceOpenConfiguration configuration] completionHandler:^(NSRunningApplication *x,NSError *err){
            dispatch_async(dispatch_get_main_queue(),^{if(x)r([@"J’ouvre " stringByAppendingFormat:@"%@.",x.localizedName?:a],nil);else r(nil,@"macOS a refusé de l’ouvrir.");});
        }];return;
    }
    if([k isEqual:@"quitter"]){
        NSURL *u=[Mains application:a];NSRunningApplication *la=ouverte(a);
        for(NSRunningApplication *x in NSWorkspace.sharedWorkspace.runningApplications){
            if(x.activationPolicy!=NSApplicationActivationPolicyRegular)continue;
            if(la?x.processIdentifier==la.processIdentifier:(u&&[x.bundleURL.path isEqual:u.path])){
                if([x terminate])r([NSString stringWithFormat:@"Je ferme %@.",x.localizedName],nil);else r(nil,@"Cette application ne veut pas se fermer.");
                return;
            }
        }
        r(nil,[a stringByAppendingString:@" n’est pas ouvert."]);return;
    }
    if([[Intendant actions] containsObject:k]){[self.intendant agir:k valeur:a second:b reponse:r];return;}
    if([[Atelier actions] containsObject:k]){[Atelier agir:k valeur:a second:b reponse:r];return;}
    if([[Studio actions] containsObject:k]){[Studio agir:k valeur:a second:b reponse:r];return;}
    if([[Ajouts actions] containsObject:k]){[Ajouts agir:k valeur:a second:b reponse:r];return;}
    if([[Photographe actions] containsObject:k]){[Photographe agir:k valeur:a second:b reponse:r];return;}
    if([[Lecteur actions] containsObject:k]){[Lecteur agir:k valeur:a second:b reponse:r];return;}
    if([[Navigateur actions] containsObject:k]){[Navigateur agir:k valeur:a second:b reponse:r];return;}
    if([[Messagerie actions] containsObject:k]){[self.messagerie agir:k valeur:a second:b reponse:r];return;}
    if([[Sante actions] containsObject:k]){[self.sante agir:k valeur:a second:b reponse:r];return;}
    if([[Imprimante actions] containsObject:k]){[self.imprimante agir:k valeur:a second:b reponse:r];return;}
    if([[Videaste actions] containsObject:k]){[self.videaste agir:k valeur:a second:b reponse:r];return;}
    if([k isEqual:@"fermerFenetres"]){[self fermerFenetres:a onglet:b.length>0 reponse:r];return;}
    if([@[@"petitCerveau",@"petitEtat",@"petitModele"] containsObject:k]){self.petit(k,r);return;}
    if([k isEqual:@"equipeMontrer"]){self.equipe(k,a);r([a isEqual:@"ajouts"]?@"J’ouvre la page « Connecteurs et skills ». C’est là que tu les ajoutes.":@"J’ouvre la page de ton équipe.",nil);return;}
    if([k isEqual:@"equipePause"]){self.equipe(k,a);r(a.length?@"L’équipe se remet au travail.":@"L’équipe est en pause.",nil);return;}
    if([k isEqual:@"quitterTout"]){[self toutFermer:a reponse:r];return;}
    if([k isEqual:@"notifications"]){[self notifications:r];return;}
    if([k isEqual:@"site"]||[k isEqual:@"chercher"]){
        NSDictionary *sites=@{@"iCloud":@"https://www.icloud.com/",@"Claude":@"https://claude.ai/",@"ChatGPT":@"https://chatgpt.com/",@"Google Drive":@"https://drive.google.com/",@"GitHub":@"https://github.com/",
            @"Ollama":@"https://ollama.com/download/mac",@"YouTube":@"https://www.youtube.com/",@"Gmail":@"https://mail.google.com/",@"Google":@"https://www.google.com/",@"Canva":@"https://www.canva.com/",
            @"mBlock":@"https://ide.mblock.cc/",@"Netflix":@"https://www.netflix.com/",@"WhatsApp":@"https://web.whatsapp.com/",
            @"Disney+":@"https://www.disneyplus.com/",@"Prime Video":@"https://www.primevideo.com/",@"Twitch":@"https://www.twitch.tv/",@"Amazon":@"https://www.amazon.fr/",@"Leboncoin":@"https://www.leboncoin.fr/",
            @"Wikipédia":@"https://fr.wikipedia.org/",@"TikTok":@"https://www.tiktok.com/",@"Instagram":@"https://www.instagram.com/",@"Facebook":@"https://www.facebook.com/",
            @"Éduscol":@"https://eduscol.education.gouv.fr/",@"GeoGebra":@"https://www.geogebra.org/",@"Service-public":@"https://www.service-public.gouv.fr/"};
        NSURL *u=sites[a]?[NSURL URLWithString:sites[a]]:nil;
        if([k isEqual:@"chercher"]){
            BOOL yt=[b isEqual:@"YouTube"];
            NSURLComponents *c=[NSURLComponents componentsWithString:yt?@"https://www.youtube.com/results":[b isEqual:@"Google"]?@"https://www.google.com/search":@"https://duckduckgo.com/"];
            c.queryItems=@[[NSURLQueryItem queryItemWithName:yt?@"search_query":@"q" value:a]];u=c.URL;
        }
        if(u&&[NSWorkspace.sharedWorkspace openURL:u])r([k isEqual:@"site"]?[NSString stringWithFormat:@"J’ouvre %@.",a]:[NSString stringWithFormat:@"J’ai lancé la recherche « %@ » sur %@.",a,b.length?b:@"DuckDuckGo"],nil);else r(nil,@"Le navigateur ne répond pas.");
        return;
    }
    if([k isEqual:@"infos"]){NSDictionary *m=[Mains machine];r([NSString stringWithFormat:@"%@, %@ gigas de mémoire, macOS %@.",m[@"cpu"],m[@"ram"],m[@"os"]],nil);return;}
    if([k isEqual:@"batterie"]){
        lancer(@"/usr/bin/pmset",@[@"-g",@"batt"],^(int c,NSString *s){
            NSRange p=[s rangeOfString:@"[0-9]{1,3}%" options:NSRegularExpressionSearch];
            if(p.location==NSNotFound){r(@"Ce Mac n’a pas de batterie.",nil);return;}
            NSString *n=[[s substringWithRange:p] stringByReplacingOccurrencesOfString:@"%" withString:@""];
            r([NSString stringWithFormat:@"Il reste %@ pour cent de batterie%@.",n,[s containsString:@"AC Power"]?@", et le Mac est branché":@""],nil);
        });return;
    }
    if([k isEqual:@"volume"]){
        NSString *s=nil,*dit=@"";
        if([a isEqual:@"muet"]){s=@"set volume with output muted";dit=@"Son coupé.";}
        else if([a isEqual:@"son"]){s=@"set volume without output muted";dit=@"Son remis.";}
        else{
            NSInteger n=a.integerValue;
            if([a hasPrefix:@"+"]||[a hasPrefix:@"-"])n+=script(@"output volume of (get volume settings)",&e).integerValue;
            n=MAX(0,MIN(100,n));
            s=[NSString stringWithFormat:@"set volume output volume %ld without output muted",(long)n];dit=[NSString stringWithFormat:@"Volume à %ld.",(long)n];
        }
        if(script(s,&e))r(dit,nil);else r(nil,e);
        return;
    }
    if([k isEqual:@"theme"]){
        if(script([NSString stringWithFormat:@"tell application \"System Events\" to tell appearance preferences to set dark mode to %@",[a isEqual:@"sombre"]?@"true":@"false"],&e))r([NSString stringWithFormat:@"Ton Mac est en mode %@.",a],nil);else r(nil,e);
        return;
    }
    if([k isEqual:@"eteindre"]||[k isEqual:@"redemarrer"]){
        if(script([k isEqual:@"eteindre"]?@"tell application \"System Events\" to shut down":@"tell application \"System Events\" to restart",&e))r([k isEqual:@"eteindre"]?@"J’éteins le Mac.":@"Je redémarre le Mac.",nil);else r(nil,e);
        return;
    }
    if([k isEqual:@"veille"]){lancer(@"/usr/bin/pmset",@[@"sleepnow"],^(int c,NSString *s){if(c==0)r(@"",nil);else r(nil,@"La mise en veille a été refusée.");});return;}
    if([k isEqual:@"ecran"]){if(!accessible(r))return;for(int i=0;i<3;i++)toucheMedia([a isEqual:@"+"]?2:3);r([a isEqual:@"+"]?@"J’ai monté la luminosité.":@"J’ai baissé la luminosité.",nil);return;}
    if([k isEqual:@"media"]){if(!accessible(r))return;toucheMedia([a isEqual:@"suivant"]?17:[a isEqual:@"précédent"]?18:16);r([a isEqual:@"suivant"]?@"Morceau suivant.":[a isEqual:@"précédent"]?@"Morceau précédent.":@"J’ai appuyé sur lecture pause.",nil);return;}
    if([k isEqual:@"verrouiller"]||[k isEqual:@"capture"]){if(!accessible(r))return;if(touche(k))r([k isEqual:@"capture"]?@"Capture enregistrée.":@"",nil);else r(nil,@"Je n’ai pas pu.");return;}
    if([k isEqual:@"touche"]||[k isEqual:@"taper"]){
        if(!accessible(r))return;
        NSRunningApplication *x=devant();
        if(interdite(x)){r(nil,@"Je n’écris pas dans cette application, par sécurité.");return;}
        if(champSecret()){r(nil,@"C’est un champ de mot de passe. Je te laisse l’écrire.");return;}
        BOOL ok=[k isEqual:@"touche"]?touche(a):ecrire(a,x.processIdentifier);
        if(ok)r([k isEqual:@"touche"]?[self ditTouche:a]:@"C’est écrit.",nil);else r(nil,@"Je n’ai pas pu terminer. Vérifie la fenêtre active.");
        return;
    }
    if([k isEqual:@"bouton"]){[self cliquer:a reponse:r];return;}
    if([k isEqual:@"attendre"]){dispatch_after(dispatch_time(DISPATCH_TIME_NOW,(int64_t)(MIN(5000,MAX(0,a.integerValue))*NSEC_PER_MSEC)),dispatch_get_main_queue(),^{r(@"",nil);});return;}
    if([k isEqual:@"element"]){[self element:a.integerValue reponse:r];return;}
    if([k isEqual:@"saisirCode"]){[self saisir:b reponse:r];return;}
    if([k isEqual:@"dossier"]){
        NSDictionary *l=@{@"JARVIS":@"JARVIS",@"Téléchargements":@"Downloads",@"Documents":@"Documents",@"Bureau":@"Desktop",@"Images":@"Pictures"};
        if(!l[a]){r(nil,@"Je ne connais pas ce dossier.");return;}
        if([a isEqual:@"JARVIS"])mkdir(dossier().fileSystemRepresentation,0700);
        if([NSWorkspace.sharedWorkspace openURL:[NSURL fileURLWithPath:[NSHomeDirectory() stringByAppendingPathComponent:l[a]] isDirectory:YES]])r([NSString stringWithFormat:@"J’ouvre le dossier %@.",a],nil);else r(nil,@"Le Finder n’a pas pu l’ouvrir.");
        return;
    }
    if([@[@"creer",@"liste",@"corbeille",@"ouvrirFichier"] containsObject:k]||[k isEqual:@"projet"]){[self fichier:k nom:a contenu:b reponse:r];return;}
    if([k isEqual:@"choisirOuvrir"]||[k isEqual:@"choisirCorbeille"]){[self document:[k isEqual:@"choisirCorbeille"] reponse:r];return;}
    if([k isEqual:@"minuteur"]&&a.integerValue>0&&a.integerValue<=86400){[self minuteur:a.integerValue reponse:r];return;}
    if([k isEqual:@"minuteurStop"]){NSUInteger n=self.minuteurs.count;for(NSTimer *t in self.minuteurs)[t invalidate];[self.minuteurs removeAllObjects];r(n?@"Minuteur arrêté.":@"Il n’y a pas de minuteur en cours.",nil);return;}
    if([k isEqual:@"maison"]){[self.maison dire:a reponse:r];return;}
    if([k isEqual:@"pause"]){r(@"Je n’écoute plus. Clique sur mon icône en haut de l’écran pour me réveiller.",nil);if(self.pause)self.pause();return;}
    if([k isEqual:@"raccourci"]){
        if(self.travail.running){r(nil,@"J’ai déjà une tâche en cours.");return;}
        if([a hasPrefix:@"-"]){r(nil,@"Ce nom de raccourci ne convient pas.");return;}
        self.travail=lancer(@"/usr/bin/shortcuts",@[@"run",a],^(int c,NSString *s){
            if(c==0)r([NSString stringWithFormat:@"Le raccourci %@ a tourné jusqu’au bout.",a],nil);else r(nil,[NSString stringWithFormat:@"Le raccourci %@ n’a pas fonctionné. Vérifie son nom dans Raccourcis.",a]);
        });return;
    }
    // Installation : le cerveau enchaîne « present », « fiche » ou « boutique », puis « poser » (action « installer »).
    if([k isEqual:@"present"]){
        NSData *j=[NSJSONSerialization dataWithJSONObject:[Installeur present:a] options:0 error:NULL];
        r(j?[[NSString alloc] initWithData:j encoding:NSUTF8StringEncoding]:@"",nil);return;
    }
    if([k isEqual:@"fiche"]||[k isEqual:@"boutique"]){[self.installeur lire:k valeur:a reponse:r];return;}
    if([k isEqual:@"poser"]){[self.installeur poser:a plan:b reponse:r];return;}
    if([k isEqual:@"mblock"]){[Mains mblock:a reponse:r];return;}
    if([k isEqual:@"installerStop"]){[self.installeur annuler:r];return;}
    if([k isEqual:@"installerEtat"]){r([self.installeur etat],nil);return;}
    // « Tu faisais quoi ? » : ce qui tourne vraiment sur ce Mac, jamais de mémoire.
    if([k isEqual:@"etatReel"]){
        NSDictionary *i=[self.installeur etatDetaille];
        NSData *j=[NSJSONSerialization dataWithJSONObject:[EtatReel faits:i[@"installation"] derniere:i[@"derniere"] telephone:[self.messagerie attenteTelephone] minuteurs:self.minuteurs.count] options:0 error:NULL];
        r(j?[[NSString alloc] initWithData:j encoding:NSUTF8StringEncoding]:@"{}",nil);return;
    }
    if([k isEqual:@"page"]||[k isEqual:@"magasin"]){
        NSURL *u=[k isEqual:@"page"]?[NSURL URLWithString:b]:correspond(a,@"[0-9]{5,12}")?[NSURL URLWithString:[@"macappstore://apps.apple.com/app/id" stringByAppendingString:a]]:nil;
        if([k isEqual:@"page"]&&![u.scheme isEqual:@"https"])u=nil;
        if(u&&[NSWorkspace.sharedWorkspace openURL:u])r(@"",nil);else r(nil,@"Je n’ai pas pu ouvrir la page.");
        return;
    }
    r(nil,@"Je ne sais pas faire ça.");
}
@end

#import "Jarvis.h"
#import <Carbon/Carbon.h>
#import <ServiceManagement/ServiceManagement.h>
#import <signal.h>
/* Chef d’orchestre. JARVIS vit dans la barre des menus : fermer la fenêtre des réglages ne l’arrête pas. */
/* Le haut de la fenêtre : la page va jusqu'en haut, et on déplace quand même la fenêtre en l'attrapant là. */
@interface Poignee : NSView @end
@implementation Poignee
-(void)mouseDown:(NSEvent *)e{if(e.clickCount==2)[self.window performZoom:nil];else [self.window performWindowDragWithEvent:e];}
@end
@interface App : NSObject <NSApplicationDelegate,NSWindowDelegate,WKScriptMessageHandlerWithReply,WKNavigationDelegate>
@property(nonatomic,strong) NSStatusItem *icone;
@property(nonatomic,strong) NSMutableDictionary *agents;   // un cerveau par agent : ils travaillent en même temps, sans couper la conversation
@property(nonatomic,strong) JSValue *equipe;
@property(nonatomic,strong) id eveil;            // tient le Mac éveillé pendant que l’équipe travaille
@property(nonatomic,copy) NSString *pageVoulue;
@property(nonatomic,strong) NSWindow *fenetre;
@property(nonatomic,strong) WKWebView *page;
@property(nonatomic,strong) NSURL *depart;
@property(nonatomic,strong) Oreille *oreille;
@property(nonatomic,strong) Bouche *bouche;
@property(nonatomic,strong) Bulle *bulle;
@property(nonatomic,strong) Esprit *esprit;
@property(nonatomic,strong) Maison *maison;
@property(nonatomic,strong) Mains *mains;
@property(nonatomic,strong) Oeil *oeil;
@property(nonatomic,strong) JSValue *regard;
@property(nonatomic,strong) NSArray *boutons;
@property(nonatomic) BOOL proposition,connecte;
@property(nonatomic,copy) void (^apresMeuble)(void);
@property(nonatomic) NSUInteger dites;   // phrases déjà prononcées pendant que Claude écrit la suite
@property(nonatomic) NSUInteger gestes;
@property(nonatomic,strong) JSContext *js;
@property(nonatomic,strong) JSValue *moteur,*tour;
@property(nonatomic,strong) NSMutableArray *journal;
@property(nonatomic,copy) NSString *souci,*derniereDemande;
@property(nonatomic,strong) id activite;
@property(nonatomic) BOOL verrouille,insiste,agit,meuble;   // agit : il ouvre, clique ou écrit, et « stop » doit marcher
@property(nonatomic) double derniereVoix;
@property(nonatomic) NSUInteger tache;
@property(nonatomic,strong) NSMutableArray *finis;   // travaux finis qui attendent d’être montrés, un par un
@property(nonatomic) BOOL montre,repart;
@property(nonatomic) double garde;               // un code dicté reste affiché plus longtemps
@property(nonatomic) EventHotKeyRef raccourci;
-(void)appeler;
@end
static App *moi;
static OSStatus clavier(EventHandlerCallRef h,EventRef e,void *x){dispatch_async(dispatch_get_main_queue(),^{[moi appeler];});return noErr;}
#define OUI_NON @[@[@"Oui",@"oui"],@[@"Non",@"non"]]
#define AIDE_OU_FAIS @[@[@"Aide-moi",@"aide-moi"],@[@"Fais-le",@"fais-le à ma place"],@[@"Non",@"non"]]
static double ms(void){return NSProcessInfo.processInfo.systemUptime*1000;}

@implementation App
#pragma mark Démarrage
-(void)applicationDidFinishLaunching:(NSNotification *)n{
    moi=self;self.journal=[NSMutableArray new];
    [self menus];
    self.bouche=[Bouche new];self.bulle=[Bulle new];self.esprit=[Esprit new];self.agents=[NSMutableDictionary new];self.maison=[Maison new];self.mains=[Mains new];self.oreille=[Oreille new];self.oeil=[Oeil new];
    self.mains.maison=self.maison;
    self.activite=[NSProcessInfo.processInfo beginActivityWithOptions:NSActivityUserInitiatedAllowingIdleSystemSleep reason:@"Écoute du mot Jarvis"];
    if(![self chargerCerveau]){
        NSAlert *a=[NSAlert new];a.messageText=@"JARVIS ne peut pas démarrer.";a.informativeText=@"Ses fichiers sont incomplets. Relance Installer.command.";[a runModal];[NSApp terminate:nil];return;
    }
    __weak App *w=self;
    self.bouche.decouper=^NSArray *(NSString *s,BOOL ia){return [[w.js[@"Cerveau"] invokeMethod:@"oral" withArguments:@[s,@(ia)]] toArray];};
    [self preparerVoix];
    self.esprit.flux=^(NSString *t){[w flux:t];};
    [self verifierCompte];
    [Esprit relais:^(BOOL ok){[w rafraichir];}];
    self.mains.messagerie.duTelephone=^(NSString *s){[w telephone:s];};
    self.mains.messagerie.relie=^(NSString *s){[w rafraichir];[w annoncer:s essais:40];};
    self.mains.messagerie.change=^{[w rafraichir];};
    [NSTimer scheduledTimerWithTimeInterval:4 target:self.mains.messagerie selector:@selector(ecouterTelephone) userInfo:nil repeats:YES];
    self.mains.petit=^(NSString *k,Reponse r){[w petit:k reponse:r];};
    self.oreille.entendu=^(NSString *s,BOOL fini){
        [w montrerDirect:s];
        if(w.oreille.enParole){[w pendant:s fini:fini];return;}
        [w effets:[w.tour invokeMethod:@"entendre" withArguments:@[s,@(fini),@(ms())]]];
    };
    // Pendant qu’il parle, le micro reste ouvert : sa propre voix en est retirée, et l’utilisateur peut le couper.
    self.bouche.joue=^(AVAudioPCMBuffer *b,NSTimeInterval t){[w.oreille joue:b a:t];};
    self.bouche.debut=^{w.oreille.enParole=NO;if([w peutCouper])w.oreille.enParole=YES;};
    self.oreille.niveau=^(float x){[w.bulle niveau:x];};
    self.oreille.voix=^{w.derniereVoix=ms();};
    self.oreille.claquement=^{[w claquement];};
    self.oreille.probleme=^(NSString *s){w.souci=s;[w rafraichir];if(s)[w.bulle titre:@"JARVIS a besoin de toi" texte:s boutons:nil],[w.bulle fermerDans:12];};
    self.bulle.choix=^(NSString *mot){[w effets:[w.tour invokeMethod:@"bouton" withArguments:@[mot]]];};
    self.mains.minuteurFini=^(NSString *s){[[NSSound soundNamed:@"Glass"] play];[w annoncer:s];};
    self.mains.installeur.progres=^(NSString *s){w.icone.length=s?NSVariableStatusItemLength:NSSquareStatusItemLength;w.icone.button.imagePosition=s?NSImageLeft:NSImageOnly;w.icone.button.title=s?[@" " stringByAppendingString:s]:@"";};
    self.mains.installeur.fini=^(NSString *s){[[NSSound soundNamed:@"Glass"] play];[w annoncer:s essais:40];};
    self.mains.equipe=^(NSString *k,NSString *a){
        if([k isEqual:@"equipeMontrer"]){if([a isEqual:@"ajouts"])[w ouvrirPage:@"ajouts"];else [w ouvrirEquipe];}
        else{[Reglages regler:@"equipe" valeur:@(a.length>0)];[w appliquer];}
    };
    self.mains.pause=^{[Reglages regler:@"ecoute" valeur:@NO];};
    self.mains.montrer=^(NSString *t){[w.bulle titre:@"Je m’en occupe  ·  ⌥ Espace pour arrêter" texte:t boutons:nil];};
    [NSTimer scheduledTimerWithTimeInterval:8 target:self selector:@selector(regarder) userInfo:nil repeats:YES];
    [NSTimer scheduledTimerWithTimeInterval:60 target:self selector:@selector(veiller) userInfo:nil repeats:YES];
    [NSTimer scheduledTimerWithTimeInterval:0.1 target:self selector:@selector(tic) userInfo:nil repeats:YES];
    NSDistributedNotificationCenter *d=NSDistributedNotificationCenter.defaultCenter;
    [d addObserver:self selector:@selector(ferme) name:@"com.apple.screenIsLocked" object:nil suspensionBehavior:NSNotificationSuspensionBehaviorDeliverImmediately];
    [d addObserver:self selector:@selector(ouvre) name:@"com.apple.screenIsUnlocked" object:nil suspensionBehavior:NSNotificationSuspensionBehaviorDeliverImmediately];
    EventTypeSpec type={kEventClassKeyboard,kEventHotKeyPressed};
    InstallApplicationEventHandler(&clavier,1,&type,NULL,NULL);
    // Anthropic ne permet pas à une application partagée de proposer la connexion par abonnement Claude : elle reste seulement là où elle servait déjà.
    if([[Reglages lire:@"cerveau"] isEqual:@"compte"])[Reglages regler:@"compteClaude" valeur:@YES];
    BOOL premiere=[Reglages oui:@"premiere"];
    if(premiere){
        [Reglages regler:@"premiere" valeur:@NO];
        [SMAppService.mainAppService registerAndReturnError:NULL];   // présent dès l’ouverture de session, désactivable dans Réglages
        [self ouvrirReglages];
    }
    [self appliquer];
    NSString *retour=[NSUserDefaults.standardUserDefaults stringForKey:@"pageAuRetour"];
    if(retour){[NSUserDefaults.standardUserDefaults removeObjectForKey:@"pageAuRetour"];[self ouvrirPage:retour];}
    [self faireConnaissance];
    if(!premiere&&[Reglages oui:@"ecoute"]){[self.bulle titre:@"JARVIS" texte:@"Je suis là. Dis « Jarvis » quand tu veux." boutons:nil];[self.bulle fermerDans:3.5];}
}
-(BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)a{return NO;}
-(BOOL)applicationShouldHandleReopen:(NSApplication *)a hasVisibleWindows:(BOOL)v{[self ouvrirReglages];return NO;}
-(void)applicationWillTerminate:(NSNotification *)n{[self.oreille arreter];[self.bouche taire];[self.esprit arreter];for(Esprit *e in self.agents.allValues)[e arreter];}
-(void)menus{
    NSMenu *barre=[NSMenu new],*un=[NSMenu new],*ed=[[NSMenu alloc] initWithTitle:@"Édition"];
    [barre addItemWithTitle:@"JARVIS" action:NULL keyEquivalent:@""].submenu=un;
    [un addItemWithTitle:@"Fermer la fenêtre" action:@selector(performClose:) keyEquivalent:@"w"];
    [un addItemWithTitle:@"Quitter JARVIS" action:@selector(terminate:) keyEquivalent:@"q"];
    [barre addItemWithTitle:@"Édition" action:NULL keyEquivalent:@""].submenu=ed;
    [ed addItemWithTitle:@"Couper" action:@selector(cut:) keyEquivalent:@"x"];[ed addItemWithTitle:@"Copier" action:@selector(copy:) keyEquivalent:@"c"];
    [ed addItemWithTitle:@"Coller" action:@selector(paste:) keyEquivalent:@"v"];[ed addItemWithTitle:@"Tout sélectionner" action:@selector(selectAll:) keyEquivalent:@"a"];
    NSApp.mainMenu=barre;
    self.icone=[NSStatusBar.systemStatusBar statusItemWithLength:NSSquareStatusItemLength];
}
-(void)rafraichir{
    BOOL ecoute=[Reglages oui:@"ecoute"];
    NSString *etat=self.souci?@"Problème de micro, ouvre Réglages":ecoute?@"J’écoute. Dis « Jarvis »":@"En pause";
    if([self regarde]&&!self.souci)etat=[etat stringByAppendingString:@" · je regarde ton écran"];
    NSImage *i=[NSImage imageWithSystemSymbolName:self.souci?@"exclamationmark.triangle":ecoute?@"waveform.circle.fill":@"waveform.slash" accessibilityDescription:@"JARVIS"];
    i.template=YES;self.icone.button.image=i;self.icone.button.toolTip=etat;
    NSMenu *m=[NSMenu new];
    [m addItemWithTitle:etat action:NULL keyEquivalent:@""].enabled=NO;
    [m addItem:NSMenuItem.separatorItem];
    [m addItemWithTitle:[Reglages oui:@"clavier"]?@"Parler maintenant (⌥ Espace)":@"Parler maintenant" action:@selector(appeler) keyEquivalent:@""].target=self;
    [m addItemWithTitle:ecoute?@"Ne plus écouter":@"Recommencer à écouter" action:@selector(basculer) keyEquivalent:@""].target=self;
    [m addItemWithTitle:[Reglages oui:@"regard"]?@"Ne plus regarder mon écran":@"Regarder mon écran pour m’aider" action:@selector(basculerRegard) keyEquivalent:@""].target=self;
    [m addItemWithTitle:@"Mon équipe…" action:@selector(ouvrirEquipe) keyEquivalent:@""].target=self;
    [m addItemWithTitle:@"Réglages…" action:@selector(ouvrirReglages) keyEquivalent:@","].target=self;
    [m addItem:NSMenuItem.separatorItem];
    [m addItemWithTitle:@"Quitter JARVIS" action:@selector(terminate:) keyEquivalent:@"q"].target=NSApp;
    self.icone.menu=m;
    [self pousser:@"etat" valeur:[self etat]];
}
-(void)appliquer{
    [self.tour invokeMethod:@"regler" withArguments:@[@{@"couper":[Reglages lire:@"couper"],@"patience":@([Reglages nombre:@"patience"]*1000),@"variantes":[Reglages lire:@"variantes"]}]];
    [self.regard invokeMethod:@"regler" withArguments:@[@{@"rythme":[Reglages lire:@"rythme"]}]];
    if(![Reglages oui:@"regard"])[self.oeil oublier];
    if([Reglages oui:@"ecoute"]){if(!self.souci||!self.oreille.ouverte){self.souci=nil;[self.oreille demarrer];}}
    else{self.souci=nil;[self.oreille arreter];}
    if([Reglages oui:@"clavier"]&&!self.raccourci){
        EventHotKeyID ident={'JRVS',1};EventHotKeyRef ref=NULL;
        if(RegisterEventHotKey(kVK_Space,optionKey,ident,GetApplicationEventTarget(),0,&ref)==noErr)self.raccourci=ref;
    }else if(![Reglages oui:@"clavier"]&&self.raccourci){UnregisterEventHotKey(self.raccourci);self.raccourci=NULL;}
    [self rafraichir];
}
-(void)basculer{[self interrompre];[Reglages regler:@"ecoute" valeur:@(![Reglages oui:@"ecoute"])];[self appliquer];}
-(void)ferme{self.verrouille=YES;if(![Reglages oui:@"verrouille"]){[self interrompre];[self.oreille arreter];}}
-(void)ouvre{self.verrouille=NO;if([Reglages oui:@"ecoute"])[self.oreille demarrer];}

#pragma mark Cerveau
-(BOOL)chargerCerveau{
    self.js=[JSContext new];
    self.js.exceptionHandler=^(JSContext *c,JSValue *e){c.exception=e;NSLog(@"JARVIS cerveau : %@",e);};
    // Le bureau choisi (Création, Maths et direction, Technologie et direction) et ses groupes : relus par Cerveau/bureaux.js, avant tout le reste.
    NSString *dossier=[NSHomeDirectory() stringByAppendingPathComponent:@"Library/Application Support/JARVIS"],*bureau=[dossier stringByAppendingPathComponent:@"bureau.json"];
    self.js[@"BUREAU"]=[NSString stringWithContentsOfFile:bureau encoding:NSUTF8StringEncoding error:NULL]?:@"";
    for(NSString *f in @[@"lien",@"prenom",@"ecoute",@"mblock",@"regard",@"installer",@"etatreel",@"memoire",@"courrier",@"veille",@"messagerie",@"imprimante",@"sante",@"studio",@"atelier",@"recherche",@"promenade",@"bureaux",@"chef",@"outils",@"sites",@"ajouts",@"soutien",@"equipe",@"cerveau"]){
        NSURL *u=[NSBundle.mainBundle.resourceURL URLByAppendingPathComponent:[NSString stringWithFormat:@"Cerveau/%@.js",f]];
        NSString *s=[NSString stringWithContentsOfURL:u encoding:NSUTF8StringEncoding error:NULL];
        if(!s)return NO;
        [self.js evaluateScript:s withSourceURL:u];
    }
    NSString *noms=[NSString stringWithContentsOfURL:[NSBundle.mainBundle.resourceURL URLByAppendingPathComponent:@"Cerveau/logiciels.txt"] encoding:NSUTF8StringEncoding error:NULL];
    if(!noms)return NO;
    [self.js[@"Installation"] invokeMethod:@"charger" withArguments:@[noms]];
    __weak App *w=self;
    self.js[@"hoteReglages"]=^NSDictionary *{
        return @{@"prenom":[Reglages lire:@"prenom"],@"appareils":[Reglages lire:@"appareils"],@"ia":@([Esprit pret]),@"petit":@([Esprit petitPret]),@"ha":@([Maison prete]),@"cerveau":[Reglages lire:@"cerveau"],@"web":@([Esprit internet])};
    };
    // Son prénom, dit à voix haute et lu par du code. Vide : il préfère ne pas le dire, et on ne redemandera pas.
    self.js[@"hotePrenom"]=^(NSString *s){
        if(s.length)[Reglages regler:@"prenom" valeur:s];else [Reglages regler:@"prenomPasse" valeur:@YES];
        dispatch_async(dispatch_get_main_queue(),^{[w chauffer];[w rafraichir];});
    };
    self.js[@"hoteMontrer"]=^(NSString *s){[w.bulle titre:@"Je m’en occupe  ·  ⌥ Espace pour arrêter" texte:s boutons:nil];};
    self.js[@"hoteMeubler"]=^{dispatch_async(dispatch_get_main_queue(),^{[w meubler];});};
    self.js[@"hoteAgir"]=^(NSDictionary *d,JSValue *ok,JSValue *ko){
        dispatch_async(dispatch_get_main_queue(),^{[w sceller:YES];[w.mains agir:d reponse:^(id v,NSString *e){if(e)[ko callWithArguments:@[e]];else [ok callWithArguments:@[v?:@""]];}];});
    };
    // La mémoire : un fichier lisible par ce compte seulement, à côté de la voix. L’installation n’y touche pas.
    NSString *memoire=[NSHomeDirectory() stringByAppendingPathComponent:@"Library/Application Support/JARVIS/memoire.json"];
    self.js[@"hoteMemoire"]=^NSString *{return [NSString stringWithContentsOfFile:memoire encoding:NSUTF8StringEncoding error:NULL]?:@"";};
    self.js[@"hoteGarder"]=^(NSString *s){
        [NSFileManager.defaultManager createDirectoryAtPath:memoire.stringByDeletingLastPathComponent withIntermediateDirectories:YES attributes:nil error:NULL];
        if([s writeToFile:memoire atomically:YES encoding:NSUTF8StringEncoding error:NULL])[NSFileManager.defaultManager setAttributes:@{NSFilePosixPermissions:@0600} ofItemAtPath:memoire error:NULL];
    };
    NSString *carnet=[NSHomeDirectory() stringByAppendingPathComponent:@"Library/Application Support/JARVIS/equipe.json"];
    // Chaque bureau a son carnet : changer de bureau ne mélange rien, et revenir retrouve tout.
    NSString *modele=[self.js[@"Bureaux"][@"actuel"][@"modele"] toString];
    if([modele rangeOfString:@"^[a-z]{2,20}$" options:NSRegularExpressionSearch].location==0&&![modele isEqual:@"creation"])carnet=[dossier stringByAppendingPathComponent:[NSString stringWithFormat:@"equipe-%@.json",modele]];
    self.js[@"hoteBureau"]=^(NSString *s,NSString *humeur){
        [NSFileManager.defaultManager createDirectoryAtPath:dossier withIntermediateDirectories:YES attributes:nil error:NULL];
        if([s writeToFile:bureau atomically:YES encoding:NSUTF8StringEncoding error:NULL])[NSFileManager.defaultManager setAttributes:@{NSFilePosixPermissions:@0600} ofItemAtPath:bureau error:NULL];
        // Un bureau léger : pas de temps libre qui fait travailler le Mac, et l’aide aux codes (elle ne sert que si « Regarder mon écran » est allumé).
        if([humeur isEqual:@"leger"]){[Reglages regler:@"tempsLibre" valeur:@NO];[Reglages regler:@"aideCode" valeur:@YES];}
        else if([humeur isEqual:@"vivant"])[Reglages regler:@"tempsLibre" valeur:@YES];
        dispatch_async(dispatch_get_main_queue(),^{[w rafraichir];});
    };
    self.js[@"hoteRelancer"]=^{dispatch_async(dispatch_get_main_queue(),^{[w repartir:@"equipe"];});};
    self.js[@"hoteCarnet"]=^NSString *{return [NSString stringWithContentsOfFile:carnet encoding:NSUTF8StringEncoding error:NULL]?:@"";};
    self.js[@"hoteCarnetGarder"]=^(NSString *s){
        [NSFileManager.defaultManager createDirectoryAtPath:carnet.stringByDeletingLastPathComponent withIntermediateDirectories:YES attributes:nil error:NULL];
        if([s writeToFile:carnet atomically:YES encoding:NSUTF8StringEncoding error:NULL])[NSFileManager.defaultManager setAttributes:@{NSFilePosixPermissions:@0600} ofItemAtPath:carnet error:NULL];
    };
    self.js[@"hoteOuvertes"]=^NSString *{return [Mains ouvertes];};
    BOOL (^permis)(NSString *,NSString *)=^BOOL(NSString *app,NSString *titre){   // messageries, banques, mots de passe : jamais lus au passage
        for(NSString *x in [[Reglages lire:@"ignorees"] componentsSeparatedByString:@","]){NSString *n=plier(x);if(n.length&&[plier(app) containsString:n])return NO;}
        return ![[w.regard invokeMethod:@"prive" withArguments:@[@{@"titre":titre}]] toBool];
    };
    self.mains.videaste.permis=permis;
    self.mains.videaste.progres=^(NSString *t,NSString *d){if([[w.tour[@"etat"] toString] isEqual:@"veille"]){[w.bulle titre:t texte:d boutons:nil];[w.bulle fermerDans:6];}};
    self.js[@"hoteVoir"]=^(BOOL tout,JSValue *ok,JSValue *ko){
        BOOL (^regle)(NSString *,NSString *)=nil;
        if(tout)regle=permis;
        dispatch_async(dispatch_get_main_queue(),^{[w.oeil voirTout:regle reponse:^(id v,NSString *e){
            if(e){[ko callWithArguments:@[e]];return;}
            [ok callWithArguments:@[@{@"app":v[@"app"],@"titre":v[@"titre"],@"texte":v[@"texte"],@"elements":[w.mains elements:v],@"autres":v[@"autres"]?:@[]}]];
        }];});
    };
    self.js[@"hotePenser"]=^(NSDictionary *d,JSValue *ok,JSValue *ko){
        dispatch_async(dispatch_get_main_queue(),^{[w.esprit penser:d reponse:^(id v,NSString *e){if(e)[ko callWithArguments:@[e]];else [ok callWithArguments:@[v]];}];});
    };
    // L’équipe : mêmes mains que JARVIS, mais sans toucher à la conversation en cours.
    self.js[@"hoteReflechir"]=^(NSDictionary *d,JSValue *ok,JSValue *ko){
        dispatch_async(dispatch_get_main_queue(),^{
            NSString *qui=Texte(d[@"agent"]);Esprit *e=w.agents[qui];
            if(!e){e=[Esprit new];w.agents[qui]=e;}
            [e penser:d reponse:^(id v,NSString *x){if(x)[ko callWithArguments:@[x]];else [ok callWithArguments:@[v]];}];
        });
    };
    self.js[@"hoteTravailler"]=^(NSDictionary *d,JSValue *ok,JSValue *ko){
        dispatch_async(dispatch_get_main_queue(),^{
            [w.mains agir:d reponse:^(id v,NSString *e){if(e)[ko callWithArguments:@[e]];else [ok callWithArguments:@[v?:@""]];}];});
    };
    self.js[@"hoteEquipe"]=^NSDictionary *{
        return @{@"prenom":[Reglages lire:@"prenom"],@"region":[Reglages lire:@"region"],@"ia":@([Esprit pret]),@"web":@([[Reglages lire:@"cerveau"] isEqual:@"compte"]),@"equipe":[Reglages lire:@"equipe"],@"nuit":[Reglages lire:@"equipeNuit"],@"budget":[Reglages lire:@"equipeBudget"],
            @"facteur":@([Reglages oui:@"veilleMails"]||[Reglages oui:@"veilleMessages"]),@"mails":[Reglages lire:@"veilleMails"],@"messages":[Reglages lire:@"veilleMessages"],@"rangeur":[Reglages lire:@"veilleFichiers"],@"gardien":[Reglages lire:@"veilleProblemes"],
            @"agenda":[Reglages lire:@"agentAgenda"],@"codeur":[Reglages lire:@"agentCodeur"],@"createur":[Reglages lire:@"agentCreateur"],@"chercheur":[Reglages lire:@"agentChercheur"],
            @"chineur":[Reglages lire:@"agentChineur"],@"quoi":[Reglages lire:@"chineurQuoi"],@"prix":[Reglages lire:@"chineurPrix"],@"telephone":[Reglages lire:@"telephone"],@"mailsSeul":[Reglages lire:@"mailsSeul"],@"matin":[Reglages lire:@"matin"],@"soir":[Reglages lire:@"soir"],
            @"imprimante":[Reglages lire:@"imprimante"],@"chatgpt":@([Esprit relaisPret]&&![[Reglages lire:@"cerveau"] isEqual:@"chatgpt"]),@"principal":[Reglages lire:@"cerveau"],@"petit":[Reglages lire:@"petit"],@"local":@([Esprit petitPret]),@"libre":[Reglages lire:@"tempsLibre"],@"libreWeb":[Reglages lire:@"tempsWeb"],@"montrer":[Reglages lire:@"montrerFini"],@"blender":@([Studio pret]),@"niveaux":[Esprit niveaux]};
    };
    self.js[@"hoteDelai"]=^(double ms,JSValue *f){dispatch_after(dispatch_time(DISPATCH_TIME_NOW,(int64_t)(ms*NSEC_PER_MSEC)),dispatch_get_main_queue(),^{[f callWithArguments:@[@"trop long"]];});};
    self.js[@"hoteDire"]=^(NSString *s){dispatch_async(dispatch_get_main_queue(),^{
        [w.moteur invokeMethod:@"noter" withArguments:@[s]];   // pour pouvoir en reparler ensuite
        [w annoncer:s essais:40];
    });};
    self.js[@"hotePresenter"]=^(NSDictionary *d){dispatch_async(dispatch_get_main_queue(),^{
        [w.moteur invokeMethod:@"noter" withArguments:@[Texte(d[@"sans"])]];
        if(!w.finis)w.finis=[NSMutableArray new];
        [w.finis addObject:d];if(!w.montre){w.montre=YES;[w montrerFini:40];}
    });};
    self.js[@"hoteChange"]=^{dispatch_async(dispatch_get_main_queue(),^{if(w.page&&w.equipe)[w pousser:@"equipe" valeur:[w.equipe invokeMethod:@"etat" withArguments:@[]].toDictionary];});};
    [self.js evaluateScript:@"const promesse=f=>d=>new Promise((ok,ko)=>f(d,ok,m=>ko(new Error(m))));"
      "var hote={fond:promesse((d,o,k)=>hoteReflechir({...d,equipe:true,agent:'memoire'},o,k)),meubler:()=>hoteMeubler(),reglages:()=>hoteReglages(),prenom:s=>hotePrenom(s),montrer:s=>hoteMontrer(s),ouvertes:()=>hoteOuvertes(),memoire:()=>hoteMemoire(),garder:s=>hoteGarder(s),voir:tout=>new Promise((ok,ko)=>hoteVoir(!!tout,ok,m=>ko(new Error(m)))),agir:promesse((d,o,k)=>hoteAgir(d,o,k)),penser:promesse((d,o,k)=>hotePenser(d,o,k))};var moteur=Cerveau.creerMoteur(hote);"
      "var tour=Ecoute.creerEcoute({pret:s=>Cerveau.pret(s)});var regard=Regard.creerRegard();"
      "var equipe=Equipe.creerEquipe({reglages:()=>hoteEquipe(),agir:promesse((d,o,k)=>hoteTravailler(d,o,k)),penser:promesse((d,o,k)=>hoteReflechir(d,o,k)),dire:s=>hoteDire(s),presenter:d=>hotePresenter(d),garder:s=>hoteCarnetGarder(s),memoire:()=>hoteCarnet(),moi:()=>moteur.moi(),change:()=>hoteChange(),delai:(n,f)=>hoteDelai(n,()=>f(new Error('trop long'))),installer:n=>moteur.installe(n),bureauGarder:(s,h)=>hoteBureau(s,h),relancer:()=>hoteRelancer()});"
      "var codeVu=(v,fin)=>{equipe.code(v,Date.now()).then(s=>fin(s||''),()=>fin(''))};"
      "hote.equipe=equipe;"
      // L’iPhone a son propre fil de réflexion : écrire de loin ne coupe jamais la conversation à voix haute. La mémoire est la même.
      "hote.partage={n:0};var hoteTel={telephone:true,partage:hote.partage,reglages:hote.reglages,montrer(){},ouvertes:hote.ouvertes,memoire:hote.memoire,garder:hote.garder,agir:promesse((d,o,k)=>hoteTravailler(d,o,k)),penser:promesse((d,o,k)=>hoteReflechir({...d,agent:'telephone'},o,k)),equipe,fond:hote.fond};"
      "var moteurTel=Cerveau.creerMoteur(hoteTel),fileTel=Promise.resolve();"
      "var telephoner=(texte,fin)=>{fileTel=fileTel.then(()=>moteurTel.demande(texte,{insiste:true})).then(r=>fin(r),e=>fin({dire:e.message}))};"
      "var ordreEquipe=(op,a,b,ok,ko)=>{Promise.resolve().then(()=>equipe[op](a,b)).then(v=>ok(v||''),e=>ko(e.message))};"
      "var demander=(texte,verrouille,fin,insiste)=>{moteur.demande(texte,{verrouille,insiste}).then(r=>fin(r))};"];
    self.moteur=self.js[@"moteur"];self.tour=self.js[@"tour"];self.regard=self.js[@"regard"];self.equipe=self.js[@"equipe"];
    return self.moteur.isObject&&self.tour.isObject&&self.regard.isObject&&!self.js.exception;
}
-(void)tic{[self effets:[self.tour invokeMethod:@"tic" withArguments:@[@(ms()),@(self.derniereVoix)]]];}
-(void)effets:(JSValue *)v{
    for(NSDictionary *e in v.isArray?v.toArray:@[]){
        NSString *t=e[@"type"];
        if([t isEqual:@"reveil"]){[[NSSound soundNamed:@"Pop"] play];self.oreille.attentive=YES;[self.bulle titre:@"Je t’écoute" texte:@"" boutons:nil];}
        else if([t isEqual:@"accueil"])[self accueillir];
        else if([t isEqual:@"baisse"])[self.bouche baisser];
        else if([t isEqual:@"coupe"])[self coupe:e[@"avant"]];
        else if([t isEqual:@"suiteParole"])[self.oreille garder];
        else if([t isEqual:@"nouvelle"]){self.oreille.enParole=NO;self.oreille.sourde=NO;self.oreille.attentive=YES;[self.oreille nouvelle];}
        else if([t isEqual:@"texte"]){
            if(self.boutons&&![e[@"texte"] length])continue;   // la question reste affichée tant que l’utilisateur n’a pas répondu
            [self.bulle titre:@"Je t’écoute" texte:e[@"texte"] boutons:self.boutons];
        }
        else if([t isEqual:@"demande"]){self.insiste=[e[@"insiste"] boolValue];[self demander:e[@"texte"]];}
        else if([t isEqual:@"reprise"]){   // il n’avait pas fini : on jette la réflexion en cours, rien n’a encore été fait
            self.tache++;self.apresMeuble=nil;[self.moteur invokeMethod:@"annuler" withArguments:@[]];[self.esprit arreter];
            self.oreille.attentive=YES;
        }
        else if([t isEqual:@"couper"])[self interrompre];
        else if([t isEqual:@"repos"]){   // la conversation se ferme : une question restée sans réponse ne vaut plus rien
            [self.moteur invokeMethod:@"annuler" withArguments:@[]];[self repos:0.3];
        }
    }
}
-(void)repos:(NSTimeInterval)delai{
    if(self.proposition)[self.regard invokeMethod:@"refuse" withArguments:@[@(ms())]];   // sans réponse, on n’insiste pas
    self.agit=NO;self.proposition=NO;self.boutons=nil;self.oreille.enParole=NO;self.oreille.attentive=NO;self.oreille.sourde=NO;[self.oreille nouvelle];[self.bulle fermerDans:delai];
    if(![Reglages oui:@"ecoute"])[self appliquer];
}
-(BOOL)peutCouper{return [Reglages oui:@"ecoute"]&&![[Reglages lire:@"couper"] isEqual:@"non"]&&self.oreille.ouverte&&!self.verrouille;}
/* L’utilisateur dit quelque chose pendant que JARVIS parle. */
-(void)pendant:(NSString *)s fini:(BOOL)fini{
    NSDictionary *o=@{@"dit":self.bouche.enCours,@"voix":@(self.oreille.fort),@"aveugle":@(!self.bouche.suivie),@"recolle":@(self.dites==0),@"travail":@(self.agit&&!self.bouche.parle)};
    [self effets:[self.tour invokeMethod:@"pendant" withArguments:@[s,@(fini),@(ms()),o]]];
}
/* Il a coupé JARVIS : la voix s’arrête net, le travail en cours aussi, et ses premiers mots sont gardés. */
-(void)coupe:(NSString *)avant{
    self.tache++;self.agit=NO;self.apresMeuble=nil;
    if([avant isEqual:@"reflexion"]){
        if(self.dites)[self.moteur invokeMethod:@"coupe" withArguments:@[self.derniereDemande?:@"",self.bouche.enCours]];
        [self.moteur invokeMethod:@"annuler" withArguments:@[]];[self.esprit arreter];[self.mains arreter];
    }else [self.moteur invokeMethod:@"aToi" withArguments:@[]];   // il répond avant la fin de la question
    self.dites=0;
    if(self.proposition){[self.regard invokeMethod:@"refuse" withArguments:@[@(ms())]];self.proposition=NO;}
    [self.bouche taire];[self.oreille garder];
}
-(void)interrompre{
    self.apresMeuble=nil;
    self.tache++;[self.moteur invokeMethod:@"annuler" withArguments:@[]];
    [self.esprit arreter];[self.mains arreter];[self.bouche taire];[self.tour invokeMethod:@"arreter" withArguments:@[]];[self repos:0.2];
}
-(void)appeler{
    if(self.verrouille&&![Reglages oui:@"verrouille"])return;
    // En pause, le raccourci ouvre le micro juste le temps d’une demande.
    [self.oreille demarrer];
    [self effets:[self.tour invokeMethod:@"appeler" withArguments:@[@(ms())]]];
}
-(void)claquement{
    NSString *m=[Reglages lire:@"claque"];
    if(![[self.tour[@"etat"] toString] isEqual:@"veille"])return;
    if([m isEqual:@"ecouter"])[self appeler];
    else if([m isEqual:@"commande"]&&[[Reglages lire:@"claquePhrase"] length]){
        for(NSString *f in @[@"appeler",@"accueilli"])[self.tour invokeMethod:f withArguments:@[@(ms())]];
        [self effets:[self.tour invokeMethod:@"bouton" withArguments:@[[Reglages lire:@"claquePhrase"]]]];
    }
}
-(void)accueillir{
    NSString *mode=[Reglages lire:@"accueil"],*phrase=[Reglages lire:@"phrase"];
    if(!phrase.length||[phrase isEqual:@"Je t’écoute."])phrase=[[self.js[@"Cerveau"] invokeMethod:@"accueil" withArguments:@[]] toString];   // jamais tout à fait pareil
    [self.bulle titre:@"Je t’écoute" texte:@"" boutons:nil];
    NSUInteger n=++self.tache;
    void (^suite)(void)=^{if(n==self.tache)[self effets:[self.tour invokeMethod:@"accueilli" withArguments:@[@(ms())]]];};
    if([mode isEqual:@"voix"]&&phrase.length){
        self.oreille.sourde=YES;
        [self.bouche dire:phrase fin:^{dispatch_after(dispatch_time(DISPATCH_TIME_NOW,150*NSEC_PER_MSEC),dispatch_get_main_queue(),suite);}];
    }else{if([mode isEqual:@"son"])[[NSSound soundNamed:@"Tink"] play];suite();}
}
/* À partir d’ici, la demande est lancée : JARVIS n’écoute plus jusqu’à sa réponse. Le travail en arrière-plan ne compte pas. */
-(void)sceller{[self sceller:NO];}
-(void)sceller:(BOOL)action{
    if(![[self.tour[@"etat"] toString] isEqual:@"reflexion"])return;
    [self.tour invokeMethod:@"sceller" withArguments:@[@(action)]];self.oreille.attentive=NO;self.oreille.sourde=YES;
    if(action&&[self peutCouper]){self.agit=YES;self.oreille.enParole=YES;}   // le micro reste ouvert, seulement pour « stop » et « Jarvis »
}
-(void)demander:(NSString *)texte{
    NSUInteger n=++self.tache;self.dites=0;self.agit=NO;self.proposition=NO;self.boutons=nil;self.derniereDemande=texte;
    // Tant que je n’ai rien dit ni rien fait, je l’écoute encore : s’il reprend, c’est qu’il n’avait pas fini.
    if(self.verrouille||![Reglages oui:@"ecoute"])[self sceller];
    else{self.oreille.sourde=NO;self.oreille.attentive=YES;[self.oreille nouvelle];}
    [self.bulle titre:@"Je réfléchis…" texte:texte boutons:nil];
    void (^fin)(JSValue *)=^(JSValue *v){NSDictionary *r=v.toDictionary?:@{};dispatch_async(dispatch_get_main_queue(),^{
        if(n!=self.tache)return;
        // Ne pas se couper la parole : la réponse attend la fin du petit mot.
        if(self.bouche.parle)self.apresMeuble=^{if(n==moi.tache)[moi repondre:r];};else [self repondre:r];
    });};
    // Si la réflexion dure, un petit mot comme le ferait quelqu’un, plutôt qu’un silence.
    self.meuble=NO;
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,2500*NSEC_PER_MSEC),dispatch_get_main_queue(),^{if(n==self.tache&&!self.meuble)[self meubler];});
    [self.js[@"demander"] callWithArguments:@[texte,@(self.verrouille),fin,@(self.insiste)]];
}
/* La phrase d’attente dit ce qu’elle fait vraiment : elle réfléchit, ou elle regarde sur Internet. */
-(void)meubler{
    if(self.dites||self.bouche.parle||![Reglages oui:@"parler"]||![[self.tour[@"etat"] toString] isEqual:@"reflexion"])return;
    self.meuble=YES;[self sceller];
    [self.bouche dire:[[self.js[@"Cerveau"] invokeMethod:@"patience" withArguments:@[[self.moteur invokeMethod:@"quoi" withArguments:@[]]]] toString] fin:^{[moi enchainer];}];
}
-(void)enchainer{
    void (^f)(void)=self.apresMeuble;self.apresMeuble=nil;
    if(f){f();return;}
    if([[self.tour[@"etat"] toString] isEqual:@"reflexion"]&&!self.agit)self.oreille.enParole=NO;   // il se remet à réfléchir
}
/* Claude écrit encore : on dit déjà les phrases terminées. */
-(void)flux:(NSString *)brut{
    if(![[self.tour[@"etat"] toString] isEqual:@"reflexion"])return;
    NSArray *l=[[self.js[@"Cerveau"] invokeMethod:@"flux" withArguments:@[brut,@([Bouche qualite]==4)]] toArray];
    if(l.count<=self.dites)return;
    NSArray *neuves=[l subarrayWithRange:NSMakeRange(self.dites,l.count-self.dites)];
    self.dites=l.count;[self sceller];
    [self.bulle titre:@"JARVIS" texte:[[l valueForKey:@"texte"] componentsJoinedByString:@" "] boutons:nil];
    if([Reglages oui:@"parler"])[self.bouche ajouter:neuves fin:^{[moi enchainer];}];
}
-(void)repondre:(NSDictionary *)r{
    if([r[@"continuer"] boolValue]){[self effets:[self.tour invokeMethod:@"continuer" withArguments:@[@(ms())]]];return;}
    [self sceller];if(self.agit){self.agit=NO;self.oreille.enParole=NO;}
    NSUInteger deja=[r[@"erreur"] boolValue]?0:self.dites;self.dites=0;
    NSString *s=Texte(r[@"dire"]);
    NSArray *choix=[r[@"confirmer"] boolValue]?OUI_NON:[r[@"choix"] isEqual:@"aide"]?@[@[@"Fais-le",@"fais-le à ma place"],@[@"Non",@"non"]]:nil;
    if([r[@"refus"] boolValue])[self.regard invokeMethod:@"refuse" withArguments:@[@(ms())]];
    BOOL suite=[r[@"suite"] boolValue]||[Reglages oui:@"suite"];
    if(![Reglages oui:@"ecoute"])suite=choix!=nil;
    if([r[@"partir"] boolValue])suite=NO;   // il s’en va : la bulle se ferme
    [self noter:self.derniereDemande?:@"" reponse:s erreur:[r[@"erreur"] boolValue]];
    [self.tour invokeMethod:@"repondre" withArguments:@[]];[self.tour invokeMethod:@"regler" withArguments:@[@{@"oral":@([r[@"oral"] boolValue])}]];   // un oral blanc laisse plus de temps
    self.boutons=choix;
    [self.bulle titre:[r[@"confirmer"] boolValue]?@"Je confirme ?":@"JARVIS" texte:s boutons:nil];
    NSUInteger n=self.tache;
    void (^apres)(void)=^{
        if(n!=self.tache)return;
        if(suite){[self.moteur invokeMethod:@"aToi" withArguments:@[]];[self.bulle titre:choix?@"À toi de choisir":@"Je t’écoute" texte:s boutons:choix];[self effets:[self.tour invokeMethod:@"parole" withArguments:@[@(ms()),@YES,@(choix!=nil)]]];}
        else{[self.tour invokeMethod:@"parole" withArguments:@[@(ms()),@NO]];[self repos:MIN(6,1.2+s.length*0.02)];}
    };
    BOOL parle=[Reglages oui:@"parler"]&&s.length;
    if(parle)[self.bouche dire:s sauter:deja fin:^{dispatch_after(dispatch_time(DISPATCH_TIME_NOW,200*NSEC_PER_MSEC),dispatch_get_main_queue(),apres);}];
    else dispatch_after(dispatch_time(DISPATCH_TIME_NOW,(int64_t)((s.length?1.5:0.2)*NSEC_PER_SEC)),dispatch_get_main_queue(),apres);
}
/* Le regard : toutes les huit secondes, seulement si l’utilisateur est actif, et seulement la fenêtre de devant. */
/* Toutes les minutes, écran verrouillé ou non : le patron fait le tour de son équipe. */
-(void)veiller{
    BOOL absent=self.verrouille||CGEventSourceSecondsSinceLastEventType(kCGEventSourceStateCombinedSessionState,kCGAnyInputEventType)>600;
    lancer(@"/usr/bin/pmset",@[@"-g",@"batt"],^(int c,NSString *s){
        [Esprit lireNiveauGPT:1800 fin:nil];   // le compteur de ChatGPT, deux fois par heure
        [self.equipe invokeMethod:@"tour" withArguments:@[@(round(NSDate.date.timeIntervalSince1970*1000)),@{@"absent":@(absent),@"secteur":@([s containsString:@"AC Power"])}]];
        // L’écran peut s’éteindre, mais le Mac branché ne s’endort pas tant que l’équipe est de service.
        BOOL veut=[[self.equipe invokeMethod:@"eveil" withArguments:@[]] toBool];
        if(veut&&!self.eveil)self.eveil=[NSProcessInfo.processInfo beginActivityWithOptions:NSActivityUserInitiated reason:@"L’équipe de JARVIS travaille"];
        else if(!veut&&self.eveil){[NSProcessInfo.processInfo endActivity:self.eveil];self.eveil=nil;}
    });
}
-(void)ouvrirPage:(NSString *)nom{self.pageVoulue=nom;[self ouvrirReglages];[self pousser:@"page" valeur:nom];}
-(void)ouvrirEquipe{[self ouvrirPage:@"equipe"];}
-(BOOL)regarde{return [Reglages oui:@"regard"]&&[Oeil autorise];}
-(void)regarder{
    BOOL suivre=[Esprit pret],code=[Reglages oui:@"aideCode"]&&[Reglages oui:@"equipe"];
    if(![self regarde]||self.verrouille||!(suivre||code)||![[self.tour[@"etat"] toString] isEqual:@"veille"])return;
    if(CGEventSourceSecondsSinceLastEventType(kCGEventSourceStateCombinedSessionState,kCGAnyInputEventType)>60)return;
    NSRunningApplication *a=devant();
    if(interdite(a)||[a.bundleIdentifier isEqual:@"com.apple.systempreferences"])return;
    for(NSString *x in [[Reglages lire:@"ignorees"] componentsSeparatedByString:@","]){
        NSString *n=[x stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceCharacterSet];
        if(n.length&&[a.localizedName rangeOfString:n options:NSCaseInsensitiveSearch|NSDiacriticInsensitiveSearch].location!=NSNotFound)return;
    }
    NSUInteger total=[Oeil gestes],faits=self.gestes&&total>=self.gestes?total-self.gestes:0;self.gestes=total;
    __weak App *w=self;
    BOOL (^prive)(NSString *)=^BOOL(NSString *titre){return [[w.regard invokeMethod:@"prive" withArguments:@[@{@"titre":titre}]] toBool];};
    // Une page de connexion reste privée : elle est lue ici, sur ce Mac, seulement pour savoir si elle attend un code. Elle ne part vers aucun cerveau et n’est pas gardée.
    [self.oeil voir:^BOOL(NSString *titre){return !prive(titre)||(code&&[[w.js[@"Soutien"] invokeMethod:@"permise" withArguments:@[titre]] toBool]);} reponse:^(id v,NSString *e){
        if(!v||![w regarde])return;
        NSString *titre=Texte(v[@"titre"]);
        if(code&&[[w.js[@"Soutien"] invokeMethod:@"permise" withArguments:@[titre]] toBool])[w.js[@"codeVu"] callWithArguments:@[@{@"app":v[@"app"],@"titre":titre,@"texte":v[@"texte"]},^(JSValue *s){NSString *x=[s toString];if(x.length)dispatch_async(dispatch_get_main_queue(),^{[w direCode:x];});}]];
        if(!suivre||prive(titre))return;
        JSValue *p=[w.regard invokeMethod:@"observer" withArguments:@[@{@"app":v[@"app"],@"titre":v[@"titre"],@"texte":v[@"texte"],@"gestes":@(faits)},@(ms())]];
        if(p.isObject&&!p.isNull)[w proposer:p.toDictionary];
    }];
}
/* Dit et affiché, jamais noté : ni dans la conversation, ni dans le journal. */
-(void)direCode:(NSString *)s{self.garde=25;[self annoncer:s essais:20];}
/* Les groupes ont changé : JARVIS se rouvre sur la même page, quand personne ne parle et que l’équipe a fini. */
-(void)repartir:(NSString *)page{
    if(self.repart)return;self.repart=YES;[self attendreCalme:page];
}
-(void)attendreCalme:(NSString *)page{
    BOOL calme=[[self.tour[@"etat"] toString] isEqual:@"veille"]&&!self.bouche.parle&&!self.montre&&[[self.equipe invokeMethod:@"calme" withArguments:@[]] toBool];
    if(!calme){dispatch_after(dispatch_time(DISPATCH_TIME_NOW,1500*NSEC_PER_MSEC),dispatch_get_main_queue(),^{[self attendreCalme:page];});return;}
    [NSUserDefaults.standardUserDefaults setObject:page forKey:@"pageAuRetour"];
    [self relancer:^{self.repart=NO;[NSUserDefaults.standardUserDefaults removeObjectForKey:@"pageAuRetour"];[self annoncer:@"Quitte JARVIS puis rouvre-le, pour voir ton nouveau bureau."];}];
}
-(void)relancer:(void (^)(void))echec{
    NSWorkspaceOpenConfiguration *c=[NSWorkspaceOpenConfiguration configuration];c.createsNewApplicationInstance=YES;
    [NSWorkspace.sharedWorkspace openApplicationAtURL:NSBundle.mainBundle.bundleURL configuration:c completionHandler:^(NSRunningApplication *x,NSError *e){
        dispatch_async(dispatch_get_main_queue(),^{if(x)[NSApp terminate:nil];else echec();});
    }];
}
-(void)proposer:(NSDictionary *)p{
    if(![[self.tour invokeMethod:@"proposer" withArguments:@[]] toBool])return;
    NSUInteger n=++self.tache;
    NSString *s=[[self.moteur invokeMethod:@"proposer" withArguments:@[Texte(p[@"raison"]),Texte(p[@"sujet"])]] toString];
    self.proposition=YES;self.boutons=AIDE_OU_FAIS;self.oreille.sourde=YES;
    [self.bulle titre:@"Besoin d’un coup de main ?" texte:s boutons:nil];
    void (^suite)(void)=^{
        if(n!=self.tache)return;
        [self.moteur invokeMethod:@"aToi" withArguments:@[]];[self.bulle titre:@"Besoin d’un coup de main ?" texte:s boutons:self.boutons];
        if([Reglages oui:@"ecoute"])[self effets:[self.tour invokeMethod:@"accueilli" withArguments:@[@(ms())]]];
        else{[self.tour invokeMethod:@"accueilli" withArguments:@[@(ms())]];}   // en pause, seuls les boutons répondent
    };
    if([Reglages oui:@"parler"])[self.bouche dire:s fin:^{dispatch_after(dispatch_time(DISPATCH_TIME_NOW,200*NSEC_PER_MSEC),dispatch_get_main_queue(),suite);}];
    else suite();
}
/* Premier démarrage : dès que le micro est ouvert, JARVIS demande son prénom, une seule fois. La fenêtre pose la même question par écrit. */
-(void)faireConnaissance{
    if([[Reglages lire:@"prenom"] length]||[Reglages oui:@"prenomPasse"])return;
    if(!self.oreille.ouverte||self.verrouille||self.bouche.parle||![[self.tour invokeMethod:@"proposer" withArguments:@[]] toBool]){
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW,2*NSEC_PER_SEC),dispatch_get_main_queue(),^{[self faireConnaissance];});return;
    }
    NSUInteger n=++self.tache;NSString *s=[[self.moteur invokeMethod:@"connaitre" withArguments:@[]] toString];
    self.oreille.sourde=YES;[self.bulle titre:@"Faisons connaissance" texte:s boutons:nil];
    void (^suite)(void)=^{if(n!=self.tache)return;[self.moteur invokeMethod:@"aToi" withArguments:@[]];[self effets:[self.tour invokeMethod:@"accueilli" withArguments:@[@(ms())]]];};
    if([Reglages oui:@"parler"])[self.bouche dire:s fin:^{dispatch_after(dispatch_time(DISPATCH_TIME_NOW,200*NSEC_PER_MSEC),dispatch_get_main_queue(),suite);}];
    else suite();
}
-(void)basculerRegard{[Reglages regler:@"regard" valeur:@(![Reglages oui:@"regard"])];[self appliquer];}
/* Parole spontanée : fin d’un minuteur. N’interrompt pas une demande en cours. */
/* Une nouvelle importante attend la fin de la conversation en cours, une minute au plus. */
-(void)annoncer:(NSString *)s essais:(int)n{
    if(n<=0||[[self.tour[@"etat"] toString] isEqual:@"veille"]){[self annoncer:s];return;}
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,1500*NSEC_PER_MSEC),dispatch_get_main_queue(),^{[self annoncer:s essais:n-1];});
}
-(void)annoncer:(NSString *)s{
    [self.bulle titre:@"JARVIS" texte:s boutons:nil];
    if(![[self.tour[@"etat"] toString] isEqual:@"veille"])return;
    self.oreille.sourde=YES;
    void (^f)(void)=^{if([[self.tour[@"etat"] toString] isEqual:@"veille"]){self.oreille.enParole=NO;self.oreille.sourde=NO;[self.bulle fermerDans:self.garde>0?self.garde:3];self.garde=0;}};
    if([Reglages oui:@"parler"])[self.bouche dire:s fin:f];else f();
}

/* Un film, un jeu ou une présentation en plein écran : on n’ouvre rien par-dessus. Seulement la taille des fenêtres, jamais ce qu’elles montrent. */
static BOOL pleinEcran(void){
    pid_t pid=devant().processIdentifier;NSArray *l=CFBridgingRelease(CGWindowListCopyWindowInfo(kCGWindowListOptionOnScreenOnly|kCGWindowListExcludeDesktopElements,kCGNullWindowID));
    for(NSDictionary *f in l){
        CGRect r;if([f[(id)kCGWindowOwnerPID] intValue]!=pid||[f[(id)kCGWindowLayer] intValue]!=0||!CGRectMakeWithDictionaryRepresentation((CFDictionaryRef)f[(id)kCGWindowBounds],&r))continue;
        for(NSScreen *e in NSScreen.screens)if(r.size.width>=e.frame.size.width&&r.size.height>=e.frame.size.height-e.safeAreaInsets.top)return YES;
    }
    return NO;
}
/* Un travail demandé est fini : JARVIS le dit, glisse à droite, s’étire, et ouvre le résultat. Chacun son tour.
   Il attend la fin de la conversation en cours. Si on lui parle pendant ce temps, il n’ouvre rien : « montre-moi » est toujours là. */
-(void)montrerFini:(int)essais{
    NSDictionary *d=self.finis.firstObject;if(!d){self.montre=NO;return;}
    BOOL (^calme)(void)=^BOOL{return [[self.tour[@"etat"] toString] isEqual:@"veille"];};
    if(essais>0&&(!calme()||self.bouche.parle)){dispatch_after(dispatch_time(DISPATCH_TIME_NOW,1500*NSEC_PER_MSEC),dispatch_get_main_queue(),^{[self montrerFini:essais-1];});return;}
    [self.finis removeObjectAtIndex:0];
    void (^suivant)(double)=^(double s){dispatch_after(dispatch_time(DISPATCH_TIME_NOW,(int64_t)(s*NSEC_PER_SEC)),dispatch_get_main_queue(),^{[self montrerFini:40];});};
    if(!calme()||self.verrouille||pleinEcran()){[self annoncer:Texte(d[@"sans"])];suivant(4);return;}
    NSUInteger n=self.tache;NSString *s=Texte(d[@"texte"]);__block BOOL fait=NO;
    [self.bulle titre:@"C’est prêt" texte:s boutons:nil];self.oreille.sourde=YES;
    void (^apres)(void)=^{
        if(fait)return;fait=YES;
        if(n!=self.tache||!calme()){suivant(2);return;}   // il a repris la parole
        self.oreille.enParole=NO;self.oreille.sourde=NO;
        [self.bulle montrer:@"Je te l’ouvre" texte:Texte(d[@"titre"]) ouvre:^{
            if(n!=self.tache||!calme()||self.verrouille)return;
            [self.js[@"ordreEquipe"] callWithArguments:@[@"ouvrir",Texte(d[@"id"]),@"",^(JSValue *v){},^(JSValue *e){NSString *x=[e toString];dispatch_async(dispatch_get_main_queue(),^{[self annoncer:x essais:10];});}]];
            [self.bulle fermerDans:3.5];
        }];
        suivant(7);
    };
    if([Reglages oui:@"parler"]){[self.bouche dire:s fin:apres];[self guetter:apres silences:0 essais:90];}   // une voix coupée n’annonce jamais sa fin
    else dispatch_after(dispatch_time(DISPATCH_TIME_NOW,(int64_t)(2.5*NSEC_PER_SEC)),dispatch_get_main_queue(),apres);
}
/* Trois secondes sans voix, ou une minute et demie en tout : on passe à la suite, pour que le prochain travail fini soit montré lui aussi. */
-(void)guetter:(void (^)(void))suite silences:(int)k essais:(int)n{
    if(k>=3||n<=0){suite();return;}
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,NSEC_PER_SEC),dispatch_get_main_queue(),^{[self guetter:suite silences:self.bouche.parle?0:k+1 essais:n-1];});
}

-(void)preparerVoix{[self.bouche preparer:[[self.js[@"Cerveau"] invokeMethod:@"accueils" withArguments:@[]] toArray]];}
/* Un message de l’iPhone : même cerveau, même mémoire, réponse par écrit. */
-(void)telephone:(NSString *)texte{
    void (^fin)(JSValue *)=^(JSValue *v){
        NSDictionary *d=v.toDictionary?:@{};
        dispatch_async(dispatch_get_main_queue(),^{
            NSString *s=Texte(d[@"dire"]);if(!s.length)s=@"Je n’ai rien à ajouter.";
            if([d[@"confirmer"] boolValue])s=[s stringByAppendingString:@"\nRéponds oui ou non."];
            [self noter:[@"iPhone : " stringByAppendingString:texte] reponse:s erreur:[d[@"erreur"] boolValue]];
            [self.mains.messagerie repondreTelephone:s reponse:^(id x,NSString *e){if(e)NSLog(@"JARVIS iPhone : %@",e);}];
        });
    };
    [self.js[@"telephoner"] callWithArguments:@[texte.length>2000?[texte substringToIndex:2000]:texte,fin]];
}
-(void)noter:(NSString *)demande reponse:(NSString *)s erreur:(BOOL)e{
    NSDateFormatter *f=[NSDateFormatter new];f.dateFormat=@"HH:mm";
    [self.journal insertObject:@{@"heure":[f stringFromDate:NSDate.date],@"demande":demande,@"reponse":s,@"erreur":@(e)} atIndex:0];
    if(self.journal.count>50)[self.journal removeLastObject];
    [self pousser:@"journal" valeur:self.journal];
}
#pragma mark Compte Claude
-(void)petit:(NSString *)k reponse:(Reponse)r{
    if([k isEqual:@"petitCerveau"]){
        if([Esprit petitPret]){r(@"Le petit cerveau est déjà prêt.",nil);return;}
        [Reglages regler:@"petit" valeur:@YES];[self rafraichir];
        r(@"J’installe le petit cerveau en arrière-plan, compte environ quatre gigas. Je te dis quand c’est prêt.",nil);return;
    }
    BOOL la=[Mains application:@"Ollama"]!=nil;
    if([k isEqual:@"petitEtat"]){
        NSDictionary *d=@{@"ollama":@(la),@"occupe":@(self.mains.installeur.occupe),@"modele":@([[Reglages lire:@"modelePetit"] length]>0),@"descente":@(self.esprit.descend)};
        r([[NSString alloc] initWithData:[NSJSONSerialization dataWithJSONObject:d options:0 error:NULL] encoding:NSUTF8StringEncoding],nil);return;
    }
    [self.esprit telechargerPetit:^(id v,NSString *e){   // petitModele
        // Ollama vient d’être installé et dort encore : on l’ouvre sans l’afficher, l’équipe réessaie deux minutes plus tard.
        if(e&&la){NSWorkspaceOpenConfiguration *c=[NSWorkspaceOpenConfiguration configuration];c.activates=NO;c.hides=YES;[NSWorkspace.sharedWorkspace openApplicationAtURL:[Mains application:@"Ollama"] configuration:c completionHandler:nil];}
        [self rafraichir];r(v,e);
    }];
}
-(void)verifierCompte{[Esprit compte:^(BOOL ok){self.connecte=ok;[self chauffer];[self rafraichir];}];}
-(void)chauffer{[self.esprit preparer:[[self.js[@"Cerveau"] invokeMethod:@"consigne" withArguments:@[@{@"prenom":[Reglages lire:@"prenom"],@"web":@([[Reglages lire:@"cerveau"] isEqual:@"compte"])}]] toString]];}   // mêmes réglages que hoteReglages : sinon le cerveau préparé ne sert pas
/* Ouvre une commande dans Terminal : l’installation et la connexion se passent chez Anthropic, sous les yeux de l’utilisateur. */
-(BOOL)terminal:(NSString *)commande nom:(NSString *)nom{
    NSURL *d=[[NSFileManager.defaultManager URLsForDirectory:NSApplicationSupportDirectory inDomains:NSUserDomainMask].firstObject URLByAppendingPathComponent:@"JARVIS"];
    [NSFileManager.defaultManager createDirectoryAtURL:d withIntermediateDirectories:YES attributes:nil error:NULL];
    NSURL *f=[d URLByAppendingPathComponent:[nom stringByAppendingPathExtension:@"command"]];
    NSString *s=[NSString stringWithFormat:@"#!/bin/zsh -f\nclear\n%@\nprint\nprint 'Tu peux fermer cette fenêtre et revenir dans les réglages de JARVIS.'\n",commande];
    if(![s writeToURL:f atomically:YES encoding:NSUTF8StringEncoding error:NULL])return NO;
    [NSFileManager.defaultManager setAttributes:@{NSFilePosixPermissions:@0700} ofItemAtPath:f.path error:NULL];
    return [NSWorkspace.sharedWorkspace openURL:f];
}

#pragma mark Fenêtre des réglages
-(void)ouvrirReglages{
    if(!self.fenetre){
        WKWebViewConfiguration *c=[WKWebViewConfiguration new];c.websiteDataStore=WKWebsiteDataStore.nonPersistentDataStore;
        [c.userContentController addScriptMessageHandlerWithReply:self contentWorld:WKContentWorld.pageWorld name:@"mac"];
        self.page=[[WKWebView alloc] initWithFrame:NSMakeRect(0,0,920,680) configuration:c];
        self.page.navigationDelegate=self;
        self.depart=[NSBundle.mainBundle.resourceURL URLByAppendingPathComponent:@"Interface/index.html"];
        NSSize ecran=NSScreen.mainScreen.visibleFrame.size;   // le bureau a besoin de place
        self.fenetre=[[NSWindow alloc] initWithContentRect:NSMakeRect(0,0,MAX(920,MIN(1320,ecran.width-60)),MAX(680,MIN(920,ecran.height-60))) styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskClosable|NSWindowStyleMaskResizable|NSWindowStyleMaskMiniaturizable|NSWindowStyleMaskFullSizeContentView backing:NSBackingStoreBuffered defer:NO];
        self.fenetre.title=@"JARVIS";self.fenetre.titlebarAppearsTransparent=YES;self.fenetre.titleVisibility=NSWindowTitleHidden;
        self.fenetre.minSize=NSMakeSize(720,520);self.fenetre.releasedWhenClosed=NO;self.fenetre.delegate=self;
        // Comme les applications d'Apple : le fond laisse deviner ce qu'il y a derrière, en clair ou en sombre selon le Mac.
        NSRect r=self.fenetre.contentView.bounds;NSVisualEffectView *fond=[[NSVisualEffectView alloc] initWithFrame:r];
        fond.material=NSVisualEffectMaterialUnderWindowBackground;fond.blendingMode=NSVisualEffectBlendingModeBehindWindow;fond.state=NSVisualEffectStateFollowsWindowActiveState;
        @try{[self.page setValue:@NO forKey:@"drawsBackground"];}@catch(NSException *e){}   // sinon la page garde un fond plein, et tout marche pareil
        self.page.frame=r;self.page.autoresizingMask=NSViewWidthSizable|NSViewHeightSizable;[fond addSubview:self.page];
        Poignee *haut=[[Poignee alloc] initWithFrame:NSMakeRect(0,NSHeight(r)-36,NSWidth(r),36)];haut.autoresizingMask=NSViewWidthSizable|NSViewMinYMargin;[fond addSubview:haut];
        self.fenetre.contentView=fond;self.fenetre.initialFirstResponder=self.page;[self troisPoints];
        [self.fenetre center];
        [self.page loadFileURL:self.depart allowingReadAccessToURL:self.depart.URLByDeletingLastPathComponent];
    }
    [NSApp activateIgnoringOtherApps:YES];[self.fenetre makeKeyAndOrderFront:nil];
}
/* Une barre d'outils vide, comme chez Apple : macOS pose alors les trois points de couleur bien dans la barre en verre, et plus sur son coin.
   En plein écran elle ferait une bande en haut de la page, alors on l'enlève. */
-(void)troisPoints{
    NSToolbar *b=[[NSToolbar alloc] initWithIdentifier:@"haut"];b.displayMode=NSToolbarDisplayModeIconOnly;
    self.fenetre.toolbar=b;self.fenetre.toolbarStyle=NSWindowToolbarStyleUnified;self.fenetre.titlebarSeparatorStyle=NSTitlebarSeparatorStyleNone;
}
-(void)windowWillEnterFullScreen:(NSNotification *)n{self.fenetre.toolbar=nil;}
-(void)windowDidExitFullScreen:(NSNotification *)n{[self troisPoints];}
-(void)windowWillClose:(NSNotification *)n{
    // La page est libérée ; l’écoute, elle, continue.
    [self.page.configuration.userContentController removeAllScriptMessageHandlers];
    dispatch_async(dispatch_get_main_queue(),^{self.page=nil;self.fenetre=nil;});
}
-(BOOL)estDepart:(NSURL *)u{return u.isFileURL&&[u.URLByStandardizingPath.path isEqual:self.depart.URLByStandardizingPath.path];}
-(void)webView:(WKWebView *)v decidePolicyForNavigationAction:(WKNavigationAction *)a decisionHandler:(void (^)(WKNavigationActionPolicy))f{
    f(a.targetFrame.isMainFrame&&[self estDepart:a.request.URL]?WKNavigationActionPolicyAllow:WKNavigationActionPolicyCancel);
}
-(NSDictionary *)etat{
    SMAppServiceStatus s=SMAppService.mainAppService.status;
    return @{@"reglages":[Reglages tout],@"machine":[Mains machine],@"souci":self.souci?:@"",@"ouverte":@(self.oreille.ouverte),@"ecran":@([Oeil autorise]),
             @"demarrage":@(s==SMAppServiceStatusEnabled),@"demarrageAttente":@(s==SMAppServiceStatusRequiresApproval),
             @"cleClaude":@([Coffre lire:@"claude"].length>0),@"cleMaison":@([Coffre lire:@"maison"].length>0),
             @"cleGemini":@([Coffre lire:@"gemini"].length>0),@"claudeCode":@([Esprit claudeCode].length>0),@"compte":@(self.connecte),@"qualiteVoix":@([Bouche qualite]),@"codex":@([Esprit codex].length>0),@"relaisPret":@([Esprit relaisPret]),@"petitPret":@([Esprit petitPret]),@"iphoneTexte":[self.mains.messagerie texteReglages]};
}
-(void)pousser:(NSString *)quoi valeur:(id)v{
    if(!self.page)return;
    NSData *d=[NSJSONSerialization dataWithJSONObject:@{@"quoi":quoi,@"valeur":v} options:0 error:NULL];
    if(!d)return;
    NSString *j=[[NSString alloc] initWithData:d encoding:NSUTF8StringEncoding];
    [self.page evaluateJavaScript:[NSString stringWithFormat:@"window.recevoir&&window.recevoir(%@)",j] completionHandler:nil];
}
-(void)montrerDirect:(NSString *)s{if(self.page&&s.length)[self pousser:@"entendu" valeur:s];}
/* La clé est saisie dans une fenêtre native : la page des réglages ne la voit jamais. */
-(void)saisir:(NSString *)nom reponse:(void (^)(id,NSString *))r{
    BOOL claude=[nom isEqual:@"claude"],gemini=[nom isEqual:@"gemini"];
    if(!claude&&!gemini&&![nom isEqual:@"maison"]){r(nil,@"Clé inconnue.");return;}
    NSAlert *a=[NSAlert new];
    a.messageText=claude?@"Colle ta clé Claude":gemini?@"Colle ta clé Gemini":@"Colle ta clé Home Assistant";
    a.informativeText=claude?@"Elle se crée sur platform.claude.com. Les demandes envoyées à Claude sont facturées sur ce compte. La clé est gardée dans le Trousseau de ton Mac.":gemini?@"Elle se crée gratuitement sur aistudio.google.com. En version gratuite, Google peut utiliser et relire tes demandes pour améliorer ses produits. La clé est gardée dans le Trousseau de ton Mac.":
        @"Dans Home Assistant : ton profil, onglet Sécurité, Jetons d’accès longue durée. La clé est gardée dans le Trousseau de ton Mac.";
    NSSecureTextField *c=[[NSSecureTextField alloc] initWithFrame:NSMakeRect(0,0,320,24)];a.accessoryView=c;
    [a addButtonWithTitle:@"Enregistrer"];[a addButtonWithTitle:@"Annuler"];
    [a.window setInitialFirstResponder:c];
    if([a runModal]!=NSAlertFirstButtonReturn){r(@NO,nil);return;}
    NSString *v=[c.stringValue stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet];
    if(v.length<20||v.length>2000||[v rangeOfCharacterFromSet:NSCharacterSet.whitespaceAndNewlineCharacterSet].location!=NSNotFound){r(nil,@"Cette clé ne semble pas complète.");return;}
    if([Coffre garder:v nom:nom]){[self rafraichir];r(@YES,nil);}else r(nil,@"Le Trousseau a refusé la clé.");
}
-(void)userContentController:(WKUserContentController *)u didReceiveScriptMessage:(WKScriptMessage *)m replyHandler:(void (^)(id,NSString *))r{
    if(!m.frameInfo.isMainFrame||![self estDepart:m.frameInfo.request.URL]||![m.body isKindOfClass:NSDictionary.class]){r(nil,@"Source refusée.");return;}
    NSDictionary *d=m.body;NSString *op=Texte(d[@"op"]);
    if([op isEqual:@"etat"]){__weak App *w=self;[Esprit lireNiveauGPT:300 fin:^{[w.js[@"hoteChange"] callWithArguments:@[]];}];NSMutableDictionary *e=[[self etat] mutableCopy];e[@"voix"]=[Bouche voix];e[@"journal"]=self.journal;e[@"equipe"]=[self.equipe invokeMethod:@"etat" withArguments:@[]].toDictionary?:@{};e[@"page"]=self.pageVoulue?:@"";self.pageVoulue=nil;r(e,nil);return;}
    if([op isEqual:@"regler"]){
        NSString *k=Texte(d[@"cle"]);BOOL inconnu=![[Reglages lire:@"prenom"] length];
        if(([k isEqual:@"cerveau"]&&[d[@"valeur"] isEqual:@"compte"]&&![Reglages oui:@"compteClaude"])||[@[@"premiere",@"compteClaude",@"voixIAvue",@"modelePetit",@"iphoneChat"] containsObject:k]||![Reglages regler:k valeur:d[@"valeur"]]){r(nil,[k isEqual:@"adresseMaison"]?@"Adresse refusée. Exemple : http://homeassistant.local:8123":[k isEqual:@"prenom"]?@"Écris seulement ton prénom, en lettres.":@"Valeur refusée.");return;}
        if([k isEqual:@"regard"]&&[d[@"valeur"] boolValue]&&![Oeil autorise])[Oeil demander];
        if([k hasPrefix:@"sens"]&&[Reglages oui:@"ecoute"])[self.oreille arreter];   // le micro repart avec la nouvelle sensibilité
        if([@[@"voix",@"debit"] containsObject:k])[self preparerVoix];
        if([@[@"cerveau",@"force",@"prenom"] containsObject:k])[self chauffer];
        [self appliquer];r(@YES,nil);
        if(inconnu&&[k isEqual:@"prenom"]&&[d[@"valeur"] length]){[self interrompre];[self annoncer:[[self.moteur invokeMethod:@"bienvenue" withArguments:@[d[@"valeur"]]] toString] essais:10];}   // écrit dans la fenêtre : la question à voix haute s’arrête
        return;
    }
    if([op isEqual:@"equipeVue"]){r(@([[self.equipe invokeMethod:@"regarde" withArguments:@[@(round(NSDate.date.timeIntervalSince1970*1000))]] toBool]),nil);return;}   // le bureau est sous ses yeux
    if([@[@"equipe",@"equipeOrdre",@"equipeValider",@"equipeOuvrir",@"equipeMission",@"equipeChantier",@"equipeArreter",@"equipeGroupe",@"equipeImages",@"equipeCanva",@"equipeAjouts",@"equipeConnecter",@"equipeRelier",@"equipeSkillFichier",@"equipeSkillLire",@"equipeModeles",@"equipeComptes",@"equipeCompte",@"equipePublier",@"equipeBureau",@"equipeMieux"] containsObject:op]){
        if([op isEqual:@"equipe"]){__weak App *w=self;[Esprit lireNiveauGPT:300 fin:^{[w.js[@"hoteChange"] callWithArguments:@[]];}];r([self.equipe invokeMethod:@"etat" withArguments:@[]].toDictionary?:@{},nil);return;}
        NSString *f=@{@"equipeOrdre":@"ordre",@"equipeValider":@"valider",@"equipeOuvrir":@"ouvrir",@"equipeMission":@"mission",@"equipeChantier":@"chantier",@"equipeArreter":@"arreterProjet",@"equipeGroupe":@"groupe",@"equipeImages":@"images",@"equipeCanva":@"canva",@"equipeAjouts":@"ajouter",@"equipeConnecter":@"connecter",@"equipeRelier":@"relier",@"equipeSkillFichier":@"skillFichier",@"equipeSkillLire":@"skillLire",@"equipeModeles":@"modeles3D",@"equipeComptes":@"comptes",@"equipeCompte":@"compte",@"equipePublier":@"publier",@"equipeBureau":@"bureau",@"equipeMieux":@"mieux"}[op];
        id second=[@[@"equipeGroupe",@"equipePublier"] containsObject:op]?(id)Texte(d[@"valeur"]):(id)@([d[@"oui"] boolValue]);   // les réglages d’une équipe arrivent en JSON, relus par Cerveau/outils.js
        void (^ok)(JSValue *)=^(JSValue *v){NSString *s=v.toString;dispatch_async(dispatch_get_main_queue(),^{r(s,nil);});};
        void (^ko)(JSValue *)=^(JSValue *v){NSString *s=v.toString;dispatch_async(dispatch_get_main_queue(),^{r(nil,s);});};
        [self.js[@"ordreEquipe"] callWithArguments:@[f,Texte(d[@"id"]),second,ok,ko]];return;
    }
    if([op isEqual:@"demarrage"]){
        NSError *e=nil;BOOL ok=[d[@"valeur"] boolValue]?[SMAppService.mainAppService registerAndReturnError:&e]:[SMAppService.mainAppService unregisterAndReturnError:&e];
        [self rafraichir];if(ok)r(@YES,nil);else r(nil,@"macOS a refusé. Vérifie Réglages Système → Général → Ouverture.");return;
    }
    if([op isEqual:@"relancer"]){
        [self relancer:^{r(nil,@"Quitte JARVIS puis rouvre-le.");}];return;
    }
    if([op isEqual:@"equipeAppliquer"]){   // les nouveaux groupes arrivent dès que l’équipe a fini ce qu’elle fait
        BOOL calme=[[self.equipe invokeMethod:@"calme" withArguments:@[]] toBool];[self repartir:@"equipe"];
        r(calme?@"Je redémarre, deux secondes.":@"L’équipe finit son travail, puis je redémarre.",nil);return;
    }
    if([op isEqual:@"parler"]){[self appeler];r(@YES,nil);return;}
    if([op isEqual:@"reessayer"]){[self.oreille arreter];self.souci=nil;[self appliquer];r(@YES,nil);return;}
    if([op isEqual:@"essayer"]){
        self.oreille.sourde=YES;
        [self.bouche dire:[NSString stringWithFormat:@"Bonjour%@, je suis Jarvis. Alors, qu’est-ce que tu penses de cette voix ? Moi, je la trouve plutôt pas mal.",[[Reglages lire:@"prenom"] length]?[@" " stringByAppendingString:[Reglages lire:@"prenom"]]:@""] fin:^{if([[self.tour[@"etat"] toString] isEqual:@"veille"]){self.oreille.enParole=NO;self.oreille.sourde=NO;}}];
        r(@YES,nil);return;
    }
    if([op isEqual:@"compte"]){[Esprit compte:^(BOOL ok){self.connecte=ok;[self chauffer];[self rafraichir];r(@(ok),nil);}];return;}
    if([@[@"installerClaude",@"connecterClaude"] containsObject:op]&&![Reglages oui:@"compteClaude"]){r(nil,@"Dans cette version, Claude marche avec une clé. Choisis « Clé Claude ».");return;}
    if([op isEqual:@"installerClaude"]){
        if([self terminal:@"print 'Installation de Claude Code, le programme officiel d’Anthropic (environ 300 Mo)…'\ncurl -fsSL https://claude.ai/install.sh | bash && \"$HOME/.local/bin/claude\" auth login --claudeai" nom:@"Installer Claude Code"])r(@YES,nil);else r(nil,@"Je n’ai pas pu ouvrir le Terminal.");
        return;
    }
    if([op isEqual:@"connecterClaude"]){
        NSString *c=[Esprit claudeCode];
        if(c.length&&[self terminal:[NSString stringWithFormat:@"\"%@\" auth login --claudeai",c] nom:@"Connecter Claude"])r(@YES,nil);else r(nil,@"Installe d’abord Claude Code.");
        return;
    }
    if([op isEqual:@"installerGPT"]){
        if([self terminal:@"print 'Installation de Codex, le programme officiel d’OpenAI…'\ncurl -fsSL https://chatgpt.com/codex/install.sh | sh && \"$HOME/.local/bin/codex\" login" nom:@"Installer ChatGPT"])r(@YES,nil);else r(nil,@"Je n’ai pas pu ouvrir le Terminal.");
        return;
    }
    if([op isEqual:@"connecterGPT"]){
        NSString *c=[Esprit codex];
        if(c.length&&[self terminal:[NSString stringWithFormat:@"\"%@\" login",c] nom:@"Connecter ChatGPT"])r(@YES,nil);else r(nil,@"Installe d’abord le programme de ChatGPT.");
        return;
    }
    if([op isEqual:@"relais"]){[Esprit relais:^(BOOL ok){[self rafraichir];r(@(ok),nil);}];return;}
    if([op isEqual:@"equipeAffaire"]){
        void (^ok)(JSValue *)=^(JSValue *v){NSString *s=v.toString;dispatch_async(dispatch_get_main_queue(),^{r(s,nil);});};
        void (^ko)(JSValue *)=^(JSValue *v){NSString *s=v.toString;dispatch_async(dispatch_get_main_queue(),^{r(nil,s);});};
        [self.js[@"ordreEquipe"] callWithArguments:@[@"affaire",Texte(d[@"id"]),@NO,ok,ko]];return;
    }
    if([op isEqual:@"iphone"]||[op isEqual:@"iphoneStop"]){[self.mains agir:@{@"k":op,@"a":@"",@"b":@""} reponse:^(id v,NSString *e){[self rafraichir];if(v)[self annoncer:v];r(v,e);}];return;}
    if([op isEqual:@"imprimante"]){   // le bouton de la page Maison
        [self.mains agir:@{@"k":@"imprimanteChercher",@"a":@"",@"b":@""} reponse:^(id v,NSString *e){[self rafraichir];r(v,e);}];return;
    }
    if([op isEqual:@"santePreparer"]){
        [self.mains agir:@{@"k":op,@"a":@"",@"b":@""} reponse:^(id v,NSString *e){[self rafraichir];r(v,e);}];return;
    }
    if([op isEqual:@"leboncoin"]){[self.mains agir:@{@"k":@"leboncoin",@"a":@"",@"b":@""} reponse:r];return;}
    if([op isEqual:@"cle"]){[self saisir:Texte(d[@"nom"]) reponse:r];return;}
    if([op isEqual:@"oublier"]){NSString *n=Texte(d[@"nom"]);if([@[@"claude",@"maison",@"gemini"] containsObject:n])[Coffre oublier:n];[self rafraichir];r(@YES,nil);return;}
    if([op isEqual:@"maison"]){[self.maison dire:@"Quelle heure est-il ?" reponse:r];return;}
    if([op isEqual:@"modeles"]){[self.esprit modeles:r];return;}
    if([op isEqual:@"telecharger"]){[self.esprit telecharger:Texte(d[@"modele"]) reponse:^(id v,NSString *e){[self rafraichir];r(v,e);}];return;}
    if([op isEqual:@"raccourcis"]){[Mains raccourcis:r];return;}
    if([op isEqual:@"viderJournal"]){[self.journal removeAllObjects];[self.moteur invokeMethod:@"oublier" withArguments:@[]];r(@YES,nil);return;}
    if([op isEqual:@"ouvrir"]){
        NSDictionary *l=@{@"micro":@"x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone",@"dictee":@"x-apple.systempreferences:com.apple.preference.security?Privacy_SpeechRecognition",
            @"disque":@"x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles",@"ecran":@"x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture",@"accessibilite":@"x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility",@"clavier":@"x-apple.systempreferences:com.apple.Keyboard-Settings.extension",
            @"voix":@"x-apple.systempreferences:com.apple.preference.universalaccess?SpokenContent",@"ouverture":@"x-apple.systempreferences:com.apple.LoginItems-Settings.extension",
            @"ollama":@"https://ollama.com/download/mac",@"cleGemini":@"https://aistudio.google.com/apikey",@"cleClaude":@"https://platform.claude.com/",@"raccourcis":@"shortcuts://",@"homeassistant":@"https://www.home-assistant.io/installation/"};
        NSString *s=l[Texte(d[@"quoi"])];
        if([d[@"quoi"] isEqual:@"accessibilite"]&&!AXIsProcessTrusted())AXIsProcessTrustedWithOptions((__bridge CFDictionaryRef)@{(__bridge NSString *)kAXTrustedCheckOptionPrompt:@YES});
        if(s&&[NSWorkspace.sharedWorkspace openURL:[NSURL URLWithString:s]])r(@YES,nil);else r(nil,@"Ouverture impossible.");return;
    }
    r(nil,@"Fonction inconnue.");
}
@end
int main(int argc,const char *argv[]){
    @autoreleasepool{
        signal(SIGPIPE,SIG_IGN);
        NSApplication *a=NSApplication.sharedApplication;
        [a setActivationPolicy:NSApplicationActivationPolicyAccessory];
        __attribute__((objc_precise_lifetime)) App *d=[App new];a.delegate=d;
        [a run];(void)d;
    }
    return 0;
}

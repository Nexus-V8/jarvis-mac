#import "Jarvis.h"
#import "Boites.h"
#import <Contacts/Contacts.h>
#import <unistd.h>
/* iMessage, SMS et WhatsApp. La lecture se fait dans les fichiers que ces applications gardent sur le Mac, sans rien y changer.
   L’envoi passe par l’application elle-même, comme si l’utilisateur écrivait, et seulement après son oui. */
static NSString *const ECRIRE=@"on run argv\n set t to item 1 of argv\n set g to item 2 of argv\n set h to item 3 of argv\n tell application \"Messages\"\n  if g is not \"\" then\n   try\n    send t to chat id g\n    return \"ok\"\n   on error m number n\n    if h is \"\" or n is not -1728 then error m number n\n   end try\n  end if\n  set s to 1st account whose service type = iMessage\n  send t to participant h of s\n end tell\n return \"ok\"\nend run";
static NSString *const WHATSAPP=@"net.whatsapp.WhatsApp";
@interface Messagerie ()
@property(nonatomic,strong) dispatch_queue_t file;
@property(nonatomic,strong) CNContactStore *carnet;
@property(nonatomic,strong) NSArray *contacts;       // utilisé seulement dans la file
@property(nonatomic) NSTimeInterval lusA;
@property(nonatomic) BOOL envoi,lance,occupe;
@property(nonatomic,copy) NSString *code;            // jumelage en cours
@property(nonatomic) double codeApres;
@property(nonatomic,strong) NSDate *vuA;             // dernière modification déjà lue
@property(nonatomic,copy) NSString *dernierTexte;@property(nonatomic) NSTimeInterval dernierA;
@property(nonatomic,strong) NSMutableArray *envoyes; // instants des dernières réponses
@end
@implementation Messagerie
-(instancetype)init{if((self=[super init])){self.file=dispatch_queue_create("jarvis.messages",DISPATCH_QUEUE_SERIAL);self.carnet=[CNContactStore new];}return self;}
+(NSArray *)actions{return @[@"lireMessages",@"filMessages",@"repertoire",@"envoyerMessage",@"accesMessages",@"iphone",@"iphoneStop",@"telephoneRepondre"];}
static NSString *fichier(BOOL wa){return [NSHomeDirectory() stringByAppendingPathComponent:wa?@"Library/Group Containers/group.net.whatsapp.WhatsApp.shared/ChatStorage.sqlite":@"Library/Messages/chat.db"];}
static id lire(BOOL wa,NSString *quoi,NSString *texte,double n,EtatBoite *etat){
    EtatBoite e=BOITE_INCONNUE;
    NSString *q=[(wa?@"wa.":@"im.") stringByAppendingString:quoi],*f=fichier(wa);
    if([quoi isEqual:@"numero"])f=[f.stringByDeletingLastPathComponent stringByAppendingPathComponent:@"ContactsV2.sqlite"];
    char *r=boite_lire(f.fileSystemRepresentation,q.UTF8String,texte.UTF8String,n,&e);
    if(etat)*etat=e;
    if(!r)return nil;
    NSData *d=[NSData dataWithBytesNoCopy:r length:strlen(r) freeWhenDone:YES];
    return [NSJSONSerialization JSONObjectWithData:d options:0 error:NULL];
}
static NSDictionary *boite(BOOL wa,NSString *quoi,NSString *texte,double n){
    EtatBoite e;id l=lire(wa,quoi,texte,n,&e);
    return @{@"etat":@[@"ok",@"absent",@"acces",@"inconnu"][e],@"l":[l isKindOfClass:NSArray.class]?l:@[]};
}
/* Les noms viennent de l’application Contacts. Sans autorisation, on garde les numéros. */
-(NSArray *)carnetAdresses{
    if(self.contacts&&NSProcessInfo.processInfo.systemUptime-self.lusA<600)return self.contacts;
    if([CNContactStore authorizationStatusForEntityType:CNEntityTypeContacts]==CNAuthorizationStatusNotDetermined){
        dispatch_semaphore_t s=dispatch_semaphore_create(0);
        [self.carnet requestAccessForEntityType:CNEntityTypeContacts completionHandler:^(BOOL ok,NSError *e){dispatch_semaphore_signal(s);}];
        dispatch_semaphore_wait(s,dispatch_time(DISPATCH_TIME_NOW,60*NSEC_PER_SEC));
    }
    NSMutableArray *l=[NSMutableArray new];
    CNContactFetchRequest *q=[[CNContactFetchRequest alloc] initWithKeysToFetch:@[CNContactGivenNameKey,CNContactFamilyNameKey,CNContactNicknameKey,CNContactOrganizationNameKey,CNContactPhoneNumbersKey,CNContactEmailAddressesKey]];
    [self.carnet enumerateContactsWithFetchRequest:q error:NULL usingBlock:^(CNContact *c,BOOL *fin){
        NSString *n=[[NSString stringWithFormat:@"%@ %@",c.givenName,c.familyName] stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceCharacterSet];
        if(!n.length)n=c.nickname.length?c.nickname:c.organizationName;
        NSMutableArray *a=[NSMutableArray new];
        for(CNLabeledValue *v in c.phoneNumbers)[a addObject:((CNPhoneNumber *)v.value).stringValue];
        for(CNLabeledValue *v in c.emailAddresses)[a addObject:Texte(v.value)];
        if(n.length&&a.count)[l addObject:@{@"nom":n,@"adresses":a}];
        if(l.count>=4000)*fin=YES;
    }];
    self.contacts=l;self.lusA=NSProcessInfo.processInfo.systemUptime;return l;
}
static NSString *cle(NSString *h){
    if([h containsString:@"@"])return h.lowercaseString;
    NSString *n=[[h componentsSeparatedByCharactersInSet:NSCharacterSet.decimalDigitCharacterSet.invertedSet] componentsJoinedByString:@""];
    return n.length>9?[n substringFromIndex:n.length-9]:n;
}
-(NSDictionary *)noms:(NSArray *)lignes{
    NSMutableDictionary *par=[NSMutableDictionary new],*r=[NSMutableDictionary new];
    for(NSDictionary *c in [self carnetAdresses])for(NSString *a in c[@"adresses"])if(!par[cle(a)])par[cle(a)]=c[@"nom"];
    for(NSDictionary *x in lignes){
        NSString *seul=[Texte(x[@"chat"]) componentsSeparatedByString:@";"].lastObject?:@"";
        for(NSString *h in [[Texte(x[@"de"]) componentsSeparatedByString:@","] arrayByAddingObject:seul])if(h.length&&par[cle(h)])r[h]=par[cle(h)];
    }
    return r;
}
static NSString *enJson(id x){NSData *d=[NSJSONSerialization dataWithJSONObject:x options:0 error:NULL];return d?[[NSString alloc] initWithData:d encoding:NSUTF8StringEncoding]:@"{}";}
static void rendre(Reponse r,id v,NSString *e){dispatch_async(dispatch_get_main_queue(),^{r(v,e);});}
static NSString *serre(NSString *s){
    NSMutableArray *l=[NSMutableArray new];
    for(NSString *x in [s.precomposedStringWithCanonicalMapping componentsSeparatedByCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet])if(x.length)[l addObject:x];
    return [l componentsJoinedByString:@" "];
}
/* Le message est-il vraiment dans la conversation ? On relit le fichier jusqu’à le voir. 1 parti, -1 refusé, 0 pas vu. */
static int partiVraiment(BOOL wa,NSString *chat,NSString *texte,double avant,NSTimeInterval duree){
    NSString *t=serre(texte);BOOL vu=NO;
    for(NSDate *fin=[NSDate dateWithTimeIntervalSinceNow:duree];fin.timeIntervalSinceNow>0;usleep(700000)){
        NSArray *l=lire(wa,@"envoyes",chat,avant,NULL);
        for(NSDictionary *x in [l isKindOfClass:NSArray.class]?l:@[]){
            if(![serre(Texte(x[@"texte"])) isEqual:t])continue;
            if([x[@"erreur"] intValue])return -1;
            if([x[@"parti"] boolValue])return 1;
            vu=YES;
        }
    }
    return vu?1:0;
}
static NSString *const DOUTE=@"Je n’arrive pas à vérifier que c’est parti. Regarde la conversation avant de le renvoyer.";
#pragma mark Messages d’Apple
-(void)parMessages:(NSString *)guid adresse:(NSString *)adresse texte:(NSString *)t reponse:(Reponse)r{
    NSDictionary *d=lire(NO,@"dernier",@"",0,NULL);double avant=[d isKindOfClass:NSDictionary.class]?[d[@"ligne"] doubleValue]:-1;
    if(avant<0){rendre(r,nil,@"Je n’ai pas accès à tes messages, alors je n’envoie rien.");return;}
    __block int code=-1;dispatch_semaphore_t s=dispatch_semaphore_create(0);
    dispatch_async(dispatch_get_main_queue(),^{
        NSTask *k=lancer(@"/usr/bin/osascript",@[@"-e",ECRIRE,t,guid,adresse],^(int c,NSString *x){code=c;dispatch_semaphore_signal(s);});
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW,90*NSEC_PER_SEC),dispatch_get_main_queue(),^{if(k.running)[k terminate];});
    });
    dispatch_semaphore_wait(s,dispatch_time(DISPATCH_TIME_NOW,95*NSEC_PER_SEC));
    if(code){
        rendre(r,nil,partiVraiment(NO,@"",t,avant,2)==1?DOUTE:adresse.length?@"Messages a refusé l’envoi. Vérifie que JARVIS a le droit d’utiliser Messages : Réglages Système, Confidentialité et sécurité, Automatisation.":@"macOS ne me laisse pas écrire dans ce groupe. Il faut l’envoyer toi-même.");return;
    }
    int p=partiVraiment(NO,@"",t,avant,12);
    if(p>0)rendre(r,@"C’est envoyé.",nil);else rendre(r,nil,p<0?@"Le message n’est pas parti. Cette personne n’a peut-être pas iMessage.":DOUTE);
}
#pragma mark L’iPhone de l’utilisateur
/* Il s’écrit à lui-même dans Messages : la conversation arrive aussi sur ce Mac. Toutes les réponses de JARVIS commencent
   par ce signe, pour ne jamais prendre sa propre réponse pour un ordre. */
static NSString *const SIGNE=@"✦ ";
static NSString *adressePropre(NSString *s){
    for(NSString *p in @[@"e:",@"p:",@"tel:",@"mailto:"])if([s.lowercaseString hasPrefix:p])s=[s substringFromIndex:p.length];
    return cle(s);
}
-(void)relierTelephone:(Reponse)r{
    dispatch_async(self.file,^{
        EtatBoite e;NSDictionary *d=lire(NO,@"dernier",@"",0,&e);
        if(e==BOITE_ACCES){
            dispatch_async(dispatch_get_main_queue(),^{[self agir:@"accesMessages" valeur:@"" second:@"" reponse:^(id v,NSString *x){}];r(nil,@"D’abord, macOS veut ton accord. J’ai ouvert la bonne page : active la ligne JARVIS dans Accès complet au disque, puis redis-le-moi.");});return;
        }
        if(![d isKindOfClass:NSDictionary.class]){rendre(r,nil,@"Ouvre d’abord l’application Messages sur ce Mac, et connecte-la avec le même compte Apple que ton iPhone.");return;}
        // Un code encore valable est repris tel quel (même après un redémarrage de JARVIS) : s'il l'a déjà envoyé, il compte encore.
        NSDictionary *res=[Appairage demander:[self stock] ligne:[d[@"ligne"] doubleValue] maintenant:NSDate.date hasard:arc4random_uniform(9000)];
        NSDictionary *s=res[@"stock"];[self garder:s];
        self.code=s[@"code"];self.codeApres=[s[@"apres"] doubleValue];self.vuA=nil;
        [self changement];
        rendre(r,[Appairage phrase:res fuseau:nil],nil);
    });
}
#pragma mark Le code, d’un lancement à l’autre
static NSString *const CLE_CODE=@"iphoneAppairage";
-(NSDictionary *)stock{return [Appairage nettoyer:[NSUserDefaults.standardUserDefaults dictionaryForKey:CLE_CODE]];}
-(void)garder:(NSDictionary *)s{if(s.count)[NSUserDefaults.standardUserDefaults setObject:s forKey:CLE_CODE];else [NSUserDefaults.standardUserDefaults removeObjectForKey:CLE_CODE];}
-(void)changement{if(self.change)dispatch_async(dispatch_get_main_queue(),self.change);}
-(NSString *)attenteTelephone{return [Appairage attente:[self stock] maintenant:NSDate.date fuseau:nil];}
-(NSString *)texteReglages{return [Appairage texte:[self stock] maintenant:NSDate.date fuseau:nil];}
/* Toutes les quelques secondes : reprendre un code resté valable après un redémarrage, et prévenir UNE fois quand il n'est plus bon. */
-(void)surveillerCode{
    NSDictionary *s=[self stock];NSDate *t=NSDate.date;BOOL annonce=NO;
    NSDictionary *n=[Appairage expirer:s maintenant:t annonce:&annonce];
    if(![n isEqualToDictionary:s]){[self garder:n];self.code=nil;[self changement];}
    else if(!self.code&&[[Appairage etat:s maintenant:t] isEqual:@"attente"]){
        self.code=s[@"code"];self.codeApres=[s[@"apres"] doubleValue];self.vuA=nil;[self changement];
    }
    if(annonce&&self.relie)self.relie(@"Le code pour relier ton iPhone n’est plus bon. Redis « connecte mon iPhone » pour en avoir un nouveau.");
}
-(void)chercherCode{
    NSString *c=self.code;if(!c)return;
    if([[Appairage etat:[self stock] maintenant:NSDate.date] isEqual:@"expire"]){self.code=nil;return;}   // [surveillerCode] préviendra
    NSArray *l=lire(NO,@"code",c,self.codeApres,NULL);
    if(![l isKindOfClass:NSArray.class]||!l.count)return;
    NSMutableSet *moi=[NSMutableSet new];
    for(NSString *q in @[@"comptes",@"appelants"]){NSArray *a=lire(NO,q,@"",0,NULL);for(id x in [a isKindOfClass:NSArray.class]?a:@[])if(Texte(x).length)[moi addObject:adressePropre(x)];}
    NSString *chat=nil,*autre=nil;
    for(NSDictionary *x in l){
        NSString *g=Texte(x[@"chat"]),*h=[g componentsSeparatedByString:@";"].lastObject?:@"";BOOL envoye=NO,recu=NO;
        for(NSDictionary *y in l)if([y[@"chat"] isEqual:g]){if([y[@"moi"] boolValue])envoye=YES;else if([y[@"service"] isEqual:@"iMessage"])recu=YES;}
        // Envoyé par lui, et vers une de ses adresses, ou revenu tout seul dans la même conversation : c’est bien lui.
        if(envoye&&(recu||[moi containsObject:cle(h)]))chat=g;else if(envoye)autre=g;
    }
    if(!chat&&!autre)return;
    self.code=nil;[self garder:[Appairage termine:[self stock] resultat:@""]];[self changement];
    double derniere=[[l.lastObject objectForKey:@"ligne"] doubleValue];
    dispatch_async(dispatch_get_main_queue(),^{
        NSString *g=chat;
        if(!g){
            // On ne reconnaît pas ce numéro comme le sien : lui seul peut le dire.
            NSAlert *a=[NSAlert new];a.messageText=[NSString stringWithFormat:@"Le code est arrivé dans la conversation avec %@.",[autre componentsSeparatedByString:@";"].lastObject];
            a.informativeText=@"C’est bien ton propre numéro ou ton propre mail ? Si c’est quelqu’un d’autre, réponds Non : cette personne pourrait sinon donner des ordres à JARVIS.";
            [a addButtonWithTitle:@"Non"];[a addButtonWithTitle:@"Oui, c’est moi"];[NSApp activateIgnoringOtherApps:YES];
            if([a runModal]!=NSAlertFirstButtonReturn+1){[self garder:[Appairage termine:[self stock] resultat:@"refuse"]];[self changement];if(self.relie)self.relie(@"Je n’ai rien relié. Envoie le code à ton propre numéro, et redis : connecte mon iPhone.");return;}
            g=autre;
        }
        [Reglages regler:@"iphoneChat" valeur:g];[Reglages regler:@"iphone" valeur:@YES];
        [NSUserDefaults.standardUserDefaults setDouble:derniere forKey:@"iphoneLigne"];
        [self repondreTelephone:@"C’est bon, on est reliés. Écris-moi ici quand tu veux : une question, « continue mon jeu », ou « résumé »." reponse:^(id v,NSString *e){
            if(self.relie)self.relie(e?[@"Ton iPhone est relié, mais je n’arrive pas à te répondre dessus. " stringByAppendingString:e]:@"C’est bon, ton iPhone est relié. Tu peux m’écrire de n’importe où.");
        }];
    });
}
-(void)ecouterTelephone{
    [self surveillerCode];
    BOOL suivi=[Reglages oui:@"iphone"]&&[[Reglages lire:@"iphoneChat"] length];
    if((!suivi&&!self.code)||self.occupe)return;
    // Rien de neuf dans le fichier : on ne l’ouvre même pas.
    NSDate *d=nil;for(NSString *x in @[@"",@"-wal"]){NSDate *m=[NSFileManager.defaultManager attributesOfItemAtPath:[fichier(NO) stringByAppendingString:x] error:NULL][NSFileModificationDate];if(m&&(!d||[m compare:d]==NSOrderedDescending))d=m;}
    if(d&&self.vuA&&[d isEqualToDate:self.vuA]&&!self.code)return;
    self.vuA=d;self.occupe=YES;NSString *chat=[Reglages lire:@"iphoneChat"];double apres=[NSUserDefaults.standardUserDefaults doubleForKey:@"iphoneLigne"];
    dispatch_async(self.file,^{
        if(self.code)[self chercherCode];
        NSArray *l=suivi?lire(NO,@"telephone",chat,apres,NULL):nil;
        dispatch_async(dispatch_get_main_queue(),^{
            self.occupe=NO;
            for(NSDictionary *x in [l isKindOfClass:NSArray.class]?l:@[]){
                NSString *t=[Texte(x[@"texte"]) stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet];
                [NSUserDefaults.standardUserDefaults setDouble:[x[@"ligne"] doubleValue] forKey:@"iphoneLigne"];
                double quand=[x[@"date"] doubleValue]/1000,age=NSDate.date.timeIntervalSince1970-quand;
                if(!t.length||[t hasPrefix:[SIGNE stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceCharacterSet]]||age>7200)continue;
                // Chaque message à soi-même est écrit deux fois, envoyé puis reçu : une seule compte.
                if([t isEqual:self.dernierTexte]&&fabs(quand-self.dernierA)<20)continue;
                self.dernierTexte=t;self.dernierA=quand;
                if(self.duTelephone)self.duTelephone(t);
            }
        });
    });
}
-(void)repondreTelephone:(NSString *)texte reponse:(Reponse)r{
    NSString *g=[Reglages lire:@"iphoneChat"];
    if(!g.length||![Reglages oui:@"iphone"]||!texte.length){r(nil,@"Ton iPhone n’est pas relié.");return;}
    NSTimeInterval t=NSProcessInfo.processInfo.systemUptime;if(!self.envoyes)self.envoyes=[NSMutableArray new];
    while(self.envoyes.count&&t-[self.envoyes[0] doubleValue]>3600)[self.envoyes removeObjectAtIndex:0];
    if(self.envoyes.count>=60){r(nil,@"J’ai déjà envoyé beaucoup de réponses, je fais une pause.");return;}   // garde-fou contre une boucle
    [self.envoyes addObject:@(t)];
    NSString *s=[SIGNE stringByAppendingString:texte.length>3000?[[texte substringToIndex:2997] stringByAppendingString:@"…"]:texte];
    NSTask *k=lancer(@"/usr/bin/osascript",@[@"-e",ECRIRE,s,g,[g componentsSeparatedByString:@";"].lastObject?:@""],^(int c,NSString *x){if(c==0)r(@"",nil);else r(nil,@"Messages a refusé l’envoi. Autorise JARVIS à utiliser Messages : Réglages Système, Confidentialité et sécurité, Automatisation.");});
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,60*NSEC_PER_SEC),dispatch_get_main_queue(),^{if(k.running)[k terminate];});
}
#pragma mark WhatsApp
static BOOL verrouille(void){NSDictionary *d=CFBridgingRelease(CGSessionCopyCurrentDictionary());return [d[@"CGSSessionScreenIsLocked"] boolValue];}
static id valeurAX(AXUIElementRef e,CFStringRef nom){CFTypeRef v=NULL;return AXUIElementCopyAttributeValue(e,nom,&v)==kAXErrorSuccess&&v?CFBridgingRelease(v):nil;}
/* Le champ où WhatsApp a écrit exactement ce texte, et rien d’autre. */
static BOOL champPret(pid_t pid,NSString *texte){
    id app=CFBridgingRelease(AXUIElementCreateApplication(pid));AXUIElementSetMessagingTimeout((__bridge AXUIElementRef)app,1);
    id f=valeurAX((__bridge AXUIElementRef)app,kAXFocusedUIElementAttribute);
    return f&&[serre(Texte(valeurAX((__bridge AXUIElementRef)f,kAXValueAttribute))) isEqual:texte];
}
-(void)parWhatsApp:(NSString *)jid texte:(NSString *)t reponse:(Reponse)r{
    NSString *j=jid;
    if([j hasSuffix:@"@lid"]){NSArray *l=lire(YES,@"numero",j,0,NULL);j=[l isKindOfClass:NSArray.class]&&l.count?Texte(l[0][@"numero"]):@"";}
    if([j hasSuffix:@"@g.us"]){rendre(r,nil,@"Dans un groupe WhatsApp, je sais lire mais pas encore écrire.");return;}
    NSString *num=[j componentsSeparatedByString:@"@"].firstObject;
    if([num rangeOfString:@"^[0-9]{6,16}$" options:NSRegularExpressionSearch].location==NSNotFound){rendre(r,nil,@"WhatsApp ne me donne pas le numéro de cette personne. Il faut l’envoyer toi-même.");return;}
    if(verrouille()){rendre(r,nil,@"Ton Mac est verrouillé, et WhatsApp a besoin de l’écran pour envoyer. Par iMessage, ça marche.");return;}
    if(!AXIsProcessTrusted()){rendre(r,nil,[NSString stringWithFormat:@"Pour envoyer sur WhatsApp, il me faut l’autorisation « %@ », dans Réglages Système, Confidentialité et sécurité.",[Systeme nomAccessibilite]]);return;}
    NSDictionary *d=lire(YES,@"dernier",@"",0,NULL);
    if(![d isKindOfClass:NSDictionary.class]){rendre(r,nil,@"Je n’ai pas accès à WhatsApp, alors je n’envoie rien.");return;}
    double avant=[d[@"ligne"] doubleValue];
    __block NSURL *app=nil,*lien=nil;__block NSRunningApplication *devantAvant=nil;
    NSURLComponents *c=[NSURLComponents componentsWithString:@"whatsapp://send"];
    c.queryItems=@[[NSURLQueryItem queryItemWithName:@"phone" value:num],[NSURLQueryItem queryItemWithName:@"text" value:t]];
    c.percentEncodedQuery=[c.percentEncodedQuery stringByReplacingOccurrencesOfString:@"+" withString:@"%2B"];lien=c.URL;
    dispatch_sync(dispatch_get_main_queue(),^{
        app=[NSWorkspace.sharedWorkspace URLForApplicationWithBundleIdentifier:WHATSAPP];devantAvant=devant();
        NSWorkspaceOpenConfiguration *o=[NSWorkspaceOpenConfiguration configuration];o.activates=YES;
        if(app)[NSWorkspace.sharedWorkspace openURLs:@[lien] withApplicationAtURL:app configuration:o completionHandler:nil];
    });
    if(!app){rendre(r,nil,@"Je ne trouve pas l’application WhatsApp.");return;}
    /* On n’appuie sur Entrée que si WhatsApp est devant et que son champ contient ce message, mot pour mot. */
    NSString *attendu=serre(t);int suite=0;pid_t pid=0;
    for(int i=0;i<60&&suite<2;i++){
        usleep(250000);__block NSRunningApplication *a=nil;dispatch_sync(dispatch_get_main_queue(),^{a=devant();});
        pid=a.processIdentifier;
        suite=[a.bundleIdentifier isEqual:WHATSAPP]&&champPret(pid,attendu)?suite+1:0;
    }
    if(suite<2){rendre(r,nil,@"J’ai ouvert la conversation dans WhatsApp, mais je préfère ne pas l’envoyer sans être sûr. Vérifie le message et appuie sur Entrée.");return;}
    CGEventRef bas=CGEventCreateKeyboardEvent(NULL,36,true),haut=CGEventCreateKeyboardEvent(NULL,36,false);
    if(bas&&haut){CGEventSetFlags(bas,0);CGEventSetFlags(haut,0);CGEventPostToPid(pid,bas);usleep(30000);CGEventPostToPid(pid,haut);}
    if(bas)CFRelease(bas);
    if(haut)CFRelease(haut);
    int p=partiVraiment(YES,jid,t,avant,10);
    dispatch_async(dispatch_get_main_queue(),^{if(devantAvant&&![devantAvant.bundleIdentifier isEqual:WHATSAPP])[devantAvant activateWithOptions:0];});
    if(p>0)rendre(r,@"C’est envoyé sur WhatsApp.",nil);else rendre(r,nil,DOUTE);
}
/* cible : « im: », « wa: » ou « tel: » puis la conversation. Elle doit exister sur ce Mac : le cerveau ne peut pas en inventer une. */
-(void)envoyer:(NSString *)cible texte:(NSString *)t reponse:(Reponse)r{
    NSRange p=[cible rangeOfString:@":"];NSString *ou=p.location==NSNotFound?@"":[cible substringToIndex:p.location],*qui=p.location==NSNotFound?@"":[cible substringFromIndex:NSMaxRange(p)];
    if([ou isEqual:@"tel"]){
        BOOL connu=NO;for(NSDictionary *c in [self carnetAdresses])if([c[@"adresses"] containsObject:qui])connu=YES;
        if(!connu){rendre(r,nil,@"Ce contact n’existe plus.");return;}
        NSString *h=[qui containsString:@"@"]?qui:[[qui componentsSeparatedByCharactersInSet:[NSCharacterSet characterSetWithCharactersInString:@"+0123456789"].invertedSet] componentsJoinedByString:@""];
        [self parMessages:@"" adresse:h texte:t reponse:r];return;
    }
    BOOL wa=[ou isEqual:@"wa"];NSDictionary *la=nil;
    NSArray *l=wa||[ou isEqual:@"im"]?lire(wa,@"chats",@"",0,NULL):nil;
    for(NSDictionary *x in [l isKindOfClass:NSArray.class]?l:@[])if([x[@"chat"] isEqual:qui])la=x;
    if(!la){rendre(r,nil,@"Je ne retrouve plus cette conversation.");return;}
    if(wa)[self parWhatsApp:qui texte:t reponse:r];
    else [self parMessages:qui adresse:[la[@"groupe"] boolValue]?@"":[qui componentsSeparatedByString:@";"].lastObject?:@"" texte:t reponse:r];
}
-(void)agir:(NSString *)k valeur:(NSString *)a second:(NSString *)b reponse:(Reponse)r{
    if([k isEqual:@"accesMessages"]){[NSWorkspace.sharedWorkspace openURL:[NSURL URLWithString:@"x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles"]];r(@"",nil);return;}
    if([k isEqual:@"iphone"]){[self relierTelephone:r];return;}
    if([k isEqual:@"iphoneStop"]){self.code=nil;[self garder:@{}];[self changement];[Reglages regler:@"iphoneChat" valeur:@""];r(@"Ton iPhone n’est plus relié.",nil);return;}
    if([k isEqual:@"telephoneRepondre"]){[self repondreTelephone:a reponse:r];return;}
    if([k isEqual:@"envoyerMessage"]){
        if(!b.length||b.length>1500||self.envoi){r(nil,self.envoi?@"Un message est déjà en train de partir.":@"Ce message ne peut pas partir.");return;}
        self.envoi=YES;
        dispatch_async(self.file,^{[self envoyer:a texte:b reponse:^(id v,NSString *e){self.envoi=NO;r(v,e);}];});return;
    }
    /* WhatsApp ne reçoit ses messages que s’il est ouvert : une fois, caché. Si l’utilisateur le ferme, on le laisse fermé. */
    NSTimeInterval attente=0;
    if([k isEqual:@"lireMessages"]&&[NSWorkspace.sharedWorkspace URLForApplicationWithBundleIdentifier:WHATSAPP]&&![NSRunningApplication runningApplicationsWithBundleIdentifier:WHATSAPP].count&&(!self.lance||![a isEqual:@"auto"])){
        self.lance=YES;lancer(@"/usr/bin/open",@[@"-g",@"-j",@"-b",WHATSAPP],^(int c,NSString *s){});attente=5;
    }
    dispatch_async(self.file,^{
        if(attente)[NSThread sleepForTimeInterval:attente];
        NSMutableDictionary *o=[NSMutableDictionary new];NSString *quoi=[k isEqual:@"repertoire"]?@"chats":@"nonlus";
        if([k isEqual:@"filMessages"]){
            BOOL wa=[a hasPrefix:@"wa:"];
            if(a.length>3)o[wa?@"wa":@"im"]=boite(wa,@"fil",[a substringFromIndex:3],MAX(1,MIN(30,b.doubleValue)));
        }else{
            double semaine=NSDate.date.timeIntervalSince1970-7*86400;
            o[@"im"]=boite(NO,quoi,@"",semaine);o[@"wa"]=boite(YES,quoi,@"",semaine);
        }
        o[@"telephone"]=[Reglages lire:@"iphoneChat"];
        o[@"noms"]=[self noms:o[@"im"][@"l"]?:@[]];
        if([k isEqual:@"repertoire"])o[@"contacts"]=[self carnetAdresses];
        rendre(r,enJson(o),nil);
    });
}
@end

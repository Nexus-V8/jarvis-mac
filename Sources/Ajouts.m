/* Ce que l'utilisateur ajoute à ses petites IA (Cerveau/ajouts.js) : lire un skill choisi sur le Mac, et parler à un connecteur.
   Un skill est seulement lu : un texte, dans un fichier, un dossier ou un .zip. Aucun programme livré avec n'est lancé ni copié.
   Les connecteurs : JARVIS leur parle lui-même, en MCP (modelcontextprotocol.io), sur Internet ou sur ce Mac.
   Il sait demander la liste des outils, et appeler un outil. Rien d'autre. Qui a le droit d'appeler quoi est décidé dans Cerveau/ajouts.js.
   Une adresse https d'un vrai site public (la même règle que le Lecteur), ou http://localhost pour un programme de ce Mac. Aucune redirection n'est suivie :
   la clé, gardée dans le Trousseau avec le nom de son site, ne part que vers ce site. Pas de cookie, pas de cache. 2 Mo et 40 secondes au plus.
   La version 2026-07-28 du protocole d'abord (une demande, une réponse) ; sinon l'ancienne, qui commence par se présenter. */
#import "Jarvis.h"

static NSString *const NEUF=@"2026-07-28",*const ANCIEN=@"2025-11-25";
static dispatch_queue_t file(void){static dispatch_queue_t q;static dispatch_once_t o;dispatch_once(&o,^{q=dispatch_queue_create("jarvis.connecteur",DISPATCH_QUEUE_CONCURRENT);});return q;}
static NSDictionary *dico(id x){return [x isKindOfClass:NSDictionary.class]?x:@{};}
static BOOL ici(NSURL *u){return [u.scheme.lowercaseString isEqual:@"http"]&&[@[@"localhost",@"127.0.0.1"] containsObject:u.host.lowercaseString?:@""];}
static NSString *site(NSURL *u){return u.port?[NSString stringWithFormat:@"%@:%@",u.host.lowercaseString,u.port]:u.host.lowercaseString?:@"";}
static NSString *compte(NSString *id){return [id rangeOfString:@"\\A[a-z0-9]{4,24}\\z" options:NSRegularExpressionSearch].location==NSNotFound?nil:[@"connecteur-" stringByAppendingString:id];}
static NSURL *adresse(NSString *s){
    if(!s.length||s.length>300)return nil;
    NSURL *u=[NSURL URLWithString:s];
    if(!u.host.length||u.user||u.password||u.fragment)return nil;
    return ici(u)?u:[Lecteur sitePublic:u]?u:nil;
}
/* Une valeur d'en-tête : des lettres simples telles quelles, le reste en base64, comme le demande le protocole. */
static NSString *entete(NSString *v){
    BOOL simple=[v rangeOfString:@"\\A[\\x21-\\x7e](?:[\\x20-\\x7e]*[\\x21-\\x7e])?\\z" options:NSRegularExpressionSearch].location!=NSNotFound&&!([v hasPrefix:@"=?base64?"]&&[v hasSuffix:@"?="]);
    return simple?v:[NSString stringWithFormat:@"=?base64?%@?=",[[v dataUsingEncoding:NSUTF8StringEncoding] base64EncodedStringWithOptions:0]];
}

/* Une demande, une réponse : du JSON, ou un flux dont on garde seulement la réponse à notre question. */
@interface Demande : NSObject <NSURLSessionDataDelegate>
@property(nonatomic,strong) NSMutableData *donnees;
@property(nonatomic,strong) NSHTTPURLResponse *tete;
@property(nonatomic,strong) NSDictionary *reponse;
@property(nonatomic,copy) NSString *souci,*numero;
@property(nonatomic) BOOL flux;
@property(nonatomic,strong) dispatch_semaphore_t fini;
@end
@implementation Demande
-(void)URLSession:(NSURLSession *)s dataTask:(NSURLSessionDataTask *)t didReceiveResponse:(NSURLResponse *)r completionHandler:(void (^)(NSURLSessionResponseDisposition))f{
    self.tete=[r isKindOfClass:NSHTTPURLResponse.class]?(NSHTTPURLResponse *)r:nil;self.flux=[r.MIMEType.lowercaseString isEqual:@"text/event-stream"];
    f(NSURLSessionResponseAllow);
}
-(BOOL)garder:(NSData *)d{
    id j=d.length?[NSJSONSerialization JSONObjectWithData:d options:0 error:NULL]:nil;
    for(id x in [j isKindOfClass:NSArray.class]?j:j?@[j]:@[]){
        NSDictionary *m=dico(x);if(!m[@"result"]&&!m[@"error"])continue;   // une nouvelle du service, pas notre réponse
        if([[m[@"id"] description] isEqual:self.numero]||(m[@"error"]&&(!m[@"id"]||m[@"id"]==NSNull.null))){self.reponse=m;return YES;}
    }
    return NO;
}
-(void)URLSession:(NSURLSession *)s dataTask:(NSURLSessionDataTask *)t didReceiveData:(NSData *)d{
    if(self.reponse||self.souci)return;
    [self.donnees appendData:d];
    if(self.donnees.length>2000000){self.souci=@"Sa réponse est trop longue.";[t cancel];return;}
    if(!self.flux)return;
    for(;;){   // chaque message du flux finit par une ligne vide
        NSData *tout=self.donnees;NSRange a=[tout rangeOfData:[@"\n\n" dataUsingEncoding:NSUTF8StringEncoding] options:0 range:NSMakeRange(0,tout.length)],b=[tout rangeOfData:[@"\r\n\r\n" dataUsingEncoding:NSUTF8StringEncoding] options:0 range:NSMakeRange(0,tout.length)];
        NSRange f=a.location==NSNotFound?b:b.location==NSNotFound?a:a.location<b.location?a:b;if(f.location==NSNotFound)return;
        NSData *un=[tout subdataWithRange:NSMakeRange(0,f.location)];[self.donnees replaceBytesInRange:NSMakeRange(0,NSMaxRange(f)) withBytes:NULL length:0];
        if([self lireMessage:un]){[t cancel];return;}
    }
}
-(BOOL)lireMessage:(NSData *)un{
    NSString *x=[[NSString alloc] initWithData:un encoding:NSUTF8StringEncoding];NSMutableArray *l=[NSMutableArray new];
    for(NSString *y in [x componentsSeparatedByCharactersInSet:NSCharacterSet.newlineCharacterSet])if([y hasPrefix:@"data:"])[l addObject:[y substringFromIndex:[y hasPrefix:@"data: "]?6:5]];
    return l.count&&[self garder:[[l componentsJoinedByString:@"\n"] dataUsingEncoding:NSUTF8StringEncoding]];
}
-(void)URLSession:(NSURLSession *)s task:(NSURLSessionTask *)t didCompleteWithError:(NSError *)e{
    if(!self.reponse&&!self.souci){
        if(e)self.souci=e.code==NSURLErrorTimedOut?@"Il met trop de temps à répondre.":ici(t.originalRequest.URL)?@"Rien ne répond à cette adresse sur ce Mac. Lance d’abord le programme.":@"Je n’arrive pas à le joindre. Vérifie l’adresse et Internet.";
        else if(self.flux)[self lireMessage:self.donnees];else [self garder:self.donnees];
    }
    dispatch_semaphore_signal(self.fini);
}
-(void)URLSession:(NSURLSession *)s task:(NSURLSessionTask *)t willPerformHTTPRedirection:(NSHTTPURLResponse *)r newRequest:(NSURLRequest *)q completionHandler:(void (^)(NSURLRequest *))f{self.souci=@"Cette adresse m’envoie ailleurs. Donne-moi l’adresse finale.";f(nil);}
-(void)URLSession:(NSURLSession *)s didReceiveChallenge:(NSURLAuthenticationChallenge *)c completionHandler:(void (^)(NSURLSessionAuthChallengeDisposition,NSURLCredential *))f{
    BOOL confiance=[c.protectionSpace.authenticationMethod isEqual:NSURLAuthenticationMethodServerTrust];
    f(confiance?NSURLSessionAuthChallengePerformDefaultHandling:NSURLSessionAuthChallengeCancelAuthenticationChallenge,nil);   // jamais de mot de passe
}
@end

/* Envoie un message et attend la réponse. Toujours appelé hors du fil principal. */
static Demande *poster(NSURL *u,NSString *cle,NSDictionary *tetes,NSDictionary *message,NSTimeInterval delai){
    Demande *d=[Demande new];d.donnees=[NSMutableData new];d.fini=dispatch_semaphore_create(0);d.numero=[message[@"id"] description];
    NSURLSessionConfiguration *c=NSURLSessionConfiguration.ephemeralSessionConfiguration;c.HTTPShouldSetCookies=NO;c.HTTPCookieStorage=nil;c.URLCache=nil;c.URLCredentialStorage=nil;c.timeoutIntervalForRequest=delai;c.timeoutIntervalForResource=delai;
    NSURLSession *s=[NSURLSession sessionWithConfiguration:c delegate:d delegateQueue:nil];
    NSMutableURLRequest *q=[NSMutableURLRequest requestWithURL:u cachePolicy:NSURLRequestReloadIgnoringLocalCacheData timeoutInterval:delai];
    q.HTTPMethod=@"POST";q.HTTPShouldHandleCookies=NO;q.HTTPBody=[NSJSONSerialization dataWithJSONObject:message options:0 error:NULL];
    [q setValue:@"application/json" forHTTPHeaderField:@"Content-Type"];[q setValue:@"application/json, text/event-stream" forHTTPHeaderField:@"Accept"];[q setValue:@"JARVIS" forHTTPHeaderField:@"User-Agent"];
    for(NSString *k in tetes)[q setValue:tetes[k] forHTTPHeaderField:k];
    if(cle.length)[q setValue:[@"Bearer " stringByAppendingString:cle] forHTTPHeaderField:@"Authorization"];
    [[s dataTaskWithRequest:q] resume];
    if(dispatch_semaphore_wait(d.fini,dispatch_time(DISPATCH_TIME_NOW,(int64_t)((delai+3)*NSEC_PER_SEC))))d.souci=@"Il met trop de temps à répondre.";
    [s invalidateAndCancel];return d;
}
static NSDictionary *moi(void){return @{@"name":@"JARVIS",@"version":[NSBundle.mainBundle objectForInfoDictionaryKey:@"CFBundleShortVersionString"]?:@"1"};}
static NSString *phrase(Demande *d,BOOL avecCle){
    NSInteger c=d.tete.statusCode;
    if(d.souci)return d.souci;
    if(c==401||c==403)return avecCle?@"Il refuse ta clé. Vérifie-la, puis recommence.":[d.tete valueForHTTPHeaderField:@"WWW-Authenticate"].length&&[[d.tete valueForHTTPHeaderField:@"WWW-Authenticate"] containsString:@"resource_metadata"]?@"Ce service demande de se connecter avec un compte. JARVIS ne sait pas encore le faire. S’il propose une clé, coche « Il demande une clé ».":@"Ce service demande une clé.";
    if(c==404)return @"Il n’y a pas de connecteur à cette adresse.";
    if(c==429)return @"Il reçoit trop de demandes. Réessaie plus tard.";
    if(c>=500)return @"Ce service est en panne pour le moment.";
    NSString *m=Texte(dico(d.reponse[@"error"])[@"message"]);
    return m.length?[NSString stringWithFormat:@"Il répond : %@",m.length>200?[m substringToIndex:200]:m]:@"Ce n’est pas un connecteur MCP que je comprends.";
}
/* Une question au service. ancien : 1 s'il parle l'ancienne version, 0 la nouvelle, -1 si on ne sait pas encore ; la valeur trouvée y est écrite. */
static NSDictionary *demander(NSURL *u,NSString *cle,NSString *methode,NSDictionary *params,NSDictionary *plus,int *ancien,NSString **souci){
    if(*ancien!=1){
        NSMutableDictionary *p=[params mutableCopy],*t=[NSMutableDictionary dictionaryWithDictionary:@{@"MCP-Protocol-Version":NEUF,@"Mcp-Method":methode}];
        p[@"_meta"]=@{@"io.modelcontextprotocol/protocolVersion":NEUF,@"io.modelcontextprotocol/clientInfo":moi(),@"io.modelcontextprotocol/clientCapabilities":@{}};
        if(params[@"name"])t[@"Mcp-Name"]=entete(params[@"name"]);
        for(NSString *k in plus)t[[@"Mcp-Param-" stringByAppendingString:k]]=entete(plus[k]);
        Demande *d=poster(u,cle,t,@{@"jsonrpc":@"2.0",@"id":@1,@"method":methode,@"params":p},40);
        if([d.reponse[@"result"] isKindOfClass:NSDictionary.class]){*ancien=0;return d.reponse[@"result"];}
        NSInteger c=d.tete.statusCode,e=[dico(d.reponse[@"error"])[@"code"] isKindOfClass:NSNumber.class]?[dico(d.reponse[@"error"])[@"code"] integerValue]:0;
        // Un vrai refus n'est pas une vieille version : on ne recommence pas, et un outil n'est jamais appelé deux fois.
        if(d.souci||*ancien==0||c==401||c==403||c==429||c>=500||e==-32020){*souci=phrase(d,cle.length>0);return nil;}
    }
    Demande *d=poster(u,cle,@{},@{@"jsonrpc":@"2.0",@"id":@1,@"method":@"initialize",@"params":@{@"protocolVersion":ANCIEN,@"capabilities":@{},@"clientInfo":moi()}},20);
    NSDictionary *i=dico(d.reponse[@"result"]);if(!i.count){*souci=phrase(d,cle.length>0);return nil;}
    NSMutableDictionary *t=[NSMutableDictionary dictionaryWithDictionary:@{@"MCP-Protocol-Version":Texte(i[@"protocolVersion"]).length?i[@"protocolVersion"]:ANCIEN}];
    NSString *session=[d.tete valueForHTTPHeaderField:@"Mcp-Session-Id"];if(session.length&&session.length<500)t[@"Mcp-Session-Id"]=session;
    poster(u,cle,t,@{@"jsonrpc":@"2.0",@"method":@"notifications/initialized"},10);
    d=poster(u,cle,t,@{@"jsonrpc":@"2.0",@"id":@2,@"method":methode,@"params":params},40);
    if(![d.reponse[@"result"] isKindOfClass:NSDictionary.class]){*souci=phrase(d,cle.length>0);return nil;}
    *ancien=1;return d.reponse[@"result"];
}

/* ---------- les skills ---------- */
static const NSUInteger SKILL_MAX=400000;
static NSDictionary *texteDe(NSURL *u,NSString **souci){
    NSNumber *fichier=nil,*lien=nil,*taille=nil;[u getResourceValue:&fichier forKey:NSURLIsRegularFileKey error:NULL];[u getResourceValue:&lien forKey:NSURLIsSymbolicLinkKey error:NULL];[u getResourceValue:&taille forKey:NSURLFileSizeKey error:NULL];
    if(lien.boolValue||!fichier.boolValue){*souci=@"Je ne trouve pas de fichier SKILL.md dedans.";return nil;}   // un lien dans un dossier téléchargé pourrait montrer un fichier privé
    if(taille.unsignedIntegerValue>SKILL_MAX){*souci=@"Ce fichier est trop long pour un skill.";return nil;}
    NSString *s=[NSString stringWithContentsOfURL:u encoding:NSUTF8StringEncoding error:NULL];
    if(!s){*souci=@"Ce fichier n’est pas un texte que je sais lire.";return nil;}
    return @{@"fichier":u.lastPathComponent,@"contenu":s};
}
/* Lire un .zip sans rien écrire sur le disque : la liste, puis le seul fichier SKILL.md. */
static NSData *zip(NSArray *options,NSUInteger max){
    NSTask *t=[NSTask new];t.executableURL=[NSURL fileURLWithPath:@"/usr/bin/unzip"];t.arguments=options;t.standardInput=NSFileHandle.fileHandleWithNullDevice;t.standardError=NSFileHandle.fileHandleWithNullDevice;
    NSPipe *p=[NSPipe pipe];t.standardOutput=p;if(![t launchAndReturnError:NULL])return nil;
    NSMutableData *d=[NSMutableData new];
    for(;;){NSData *x=[p.fileHandleForReading readDataUpToLength:65536 error:NULL];if(!x.length)break;[d appendData:x];if(d.length>max){[t terminate];return nil;}}
    [t waitUntilExit];return d;
}
@implementation Ajouts
+(NSDictionary *)skillDans:(NSURL *)u erreur:(NSString **)e{
    NSString *souci=nil;u=u.URLByResolvingSymlinksInPath;NSNumber *dossier=nil;[u getResourceValue:&dossier forKey:NSURLIsDirectoryKey error:NULL];
    NSString *ext=u.pathExtension.lowercaseString;NSDictionary *r=nil;
    if(dossier.boolValue){
        NSFileManager *f=NSFileManager.defaultManager;NSMutableArray *ici=[NSMutableArray new],*dessous=[NSMutableArray new];
        for(NSURL *x in [f contentsOfDirectoryAtURL:u includingPropertiesForKeys:nil options:NSDirectoryEnumerationSkipsHiddenFiles error:NULL]){
            if([x.lastPathComponent.lowercaseString isEqual:@"skill.md"]){[ici addObject:x];continue;}
            NSNumber *d=nil,*l=nil;[x getResourceValue:&d forKey:NSURLIsDirectoryKey error:NULL];[x getResourceValue:&l forKey:NSURLIsSymbolicLinkKey error:NULL];
            if(d.boolValue&&!l.boolValue&&dessous.count<50)for(NSURL *y in [f contentsOfDirectoryAtURL:x includingPropertiesForKeys:nil options:NSDirectoryEnumerationSkipsHiddenFiles error:NULL])if([y.lastPathComponent.lowercaseString isEqual:@"skill.md"])[dessous addObject:y];
        }
        if(ici.count)r=texteDe(ici[0],&souci);
        else if(dessous.count==1)r=texteDe(dessous[0],&souci);
        else souci=dessous.count?@"Il y a plusieurs skills dans ce dossier. Choisis-en un seul.":@"Je ne trouve pas de fichier SKILL.md dans ce dossier.";
        if(r)r=@{@"fichier":[([ici count]?u:[dessous[0] URLByDeletingLastPathComponent]).lastPathComponent stringByAppendingString:@".md"],@"contenu":r[@"contenu"]};
    }else if([@[@"zip",@"skill"] containsObject:ext]){
        NSString *noms=[[NSString alloc] initWithData:zip(@[@"-Z1",u.path],2000000)?:NSData.data encoding:NSUTF8StringEncoding],*choisi=nil;int n=0;
        for(NSString *x in [noms componentsSeparatedByString:@"\n"])if([x rangeOfString:@"\\A(?:[\\w][\\w .()-]*/){0,2}SKILL\\.md\\z" options:NSRegularExpressionSearch|NSCaseInsensitiveSearch].location!=NSNotFound){n++;if(!choisi||x.length<choisi.length)choisi=x;}
        NSUInteger etages=[choisi componentsSeparatedByString:@"/"].count;
        if(!choisi)souci=@"Je ne trouve pas de fichier SKILL.md dans ce zip.";
        else if(n>1&&etages>2)souci=@"Il y a plusieurs skills dans ce zip. Choisis-en un seul.";
        else{NSString *s=[[NSString alloc] initWithData:zip(@[@"-p",u.path,choisi],SKILL_MAX)?:NSData.data encoding:NSUTF8StringEncoding];if(s.length)r=@{@"fichier":[u.URLByDeletingPathExtension.lastPathComponent stringByAppendingString:@".md"],@"contenu":s};else souci=@"Ce fichier n’est pas un texte que je sais lire.";}
    }else if([@[@"md",@"markdown",@"txt"] containsObject:ext])r=texteDe(u,&souci);
    else souci=@"Choisis un fichier .md, .txt ou .zip, ou un dossier avec un SKILL.md dedans.";
    if(!r&&e)*e=souci?:@"Je n’arrive pas à lire ce fichier.";
    return r;
}
+(void)choisirSkill:(Reponse)r{
    NSOpenPanel *p=[NSOpenPanel openPanel];p.canChooseFiles=YES;p.canChooseDirectories=YES;p.allowsMultipleSelection=NO;p.message=@"Choisis un skill : un fichier SKILL.md, un texte, un .zip, ou un dossier avec un SKILL.md dedans.";p.prompt=@"Choisir";
    [NSApp activateIgnoringOtherApps:YES];
    if([p runModal]!=NSModalResponseOK||!p.URL){r(@"",nil);return;}
    NSString *souci=nil;NSDictionary *s=[self skillDans:p.URL erreur:&souci];if(!s){r(nil,souci);return;}
    r([[NSString alloc] initWithData:[NSJSONSerialization dataWithJSONObject:s options:0 error:NULL] encoding:NSUTF8StringEncoding],nil);
}

/* ---------- les connecteurs ---------- */
+(NSArray *)actions{return @[@"skillFichier",@"connecteurCle",@"connecteurListe",@"connecteurAppel",@"connecteurOublier"];}
/* La clé se tape dans une vraie fenêtre de macOS, jamais dans la page des réglages. */
+(void)demanderCle:(NSString *)id adresse:(NSString *)a nom:(NSString *)nom reponse:(Reponse)r{
    NSURL *u=[NSURL URLWithString:a];if(!compte(id)||!u.host.length){r(nil,@"Clé inconnue.");return;}
    NSAlert *f=[NSAlert new];f.messageText=[NSString stringWithFormat:@"Colle la clé de « %@ »",nom];
    f.informativeText=[NSString stringWithFormat:@"Elle se crée sur le site de ce service. Elle est gardée dans le Trousseau de ton Mac, et n’est envoyée qu’à %@.",site(u)];
    NSSecureTextField *c=[[NSSecureTextField alloc] initWithFrame:NSMakeRect(0,0,320,24)];f.accessoryView=c;[f addButtonWithTitle:@"Enregistrer"];[f addButtonWithTitle:@"Annuler"];[f.window setInitialFirstResponder:c];
    [NSApp activateIgnoringOtherApps:YES];
    if([f runModal]!=NSAlertFirstButtonReturn){r(nil,@"Pas de clé, donc je n’ajoute rien.");return;}
    if([self garderCle:[c.stringValue stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet] pour:id adresse:a])r(@"",nil);else r(nil,@"Cette clé ne semble pas complète.");
}
+(NSString *)verifier:(NSString *)a{   // peut attendre le réseau : jamais sur le fil principal
    return adresse(a)?nil:[Lecteur adresseAcceptee:a]?@"Je ne trouve pas ce site sur Internet. Vérifie l’adresse et ta connexion.":@"Cette adresse ne convient pas : il me faut https:// et un vrai site, ou http://localhost.";
}
/* La clé reste attachée à son site : même si l'adresse change dans un fichier, elle ne part pas ailleurs. */
+(BOOL)garderCle:(NSString *)cle pour:(NSString *)id adresse:(NSString *)a{
    NSURL *u=[NSURL URLWithString:a];NSString *c=compte(id);
    return c&&u.host.length&&cle.length>=6&&cle.length<=2000&&[cle rangeOfString:@"[^\\x21-\\x7e]" options:NSRegularExpressionSearch].location==NSNotFound&&[Coffre garder:[NSString stringWithFormat:@"%@\n%@",site(u),cle] nom:c];
}
+(void)oublierCle:(NSString *)id{NSString *c=compte(id);if(c)[Coffre oublier:c];}
static NSString *lireCle(NSString *id,NSURL *u){
    NSString *c=compte(id);NSArray *l=c?[[Coffre lire:c] componentsSeparatedByString:@"\n"]:nil;
    return l.count==2&&[l[0] isEqual:site(u)]?l[1]:@"";
}
+(void)agir:(NSString *)k valeur:(NSString *)a second:(NSString *)b reponse:(Reponse)r{
    if([k isEqual:@"skillFichier"]){[self choisirSkill:r];return;}
    if([k isEqual:@"connecteurOublier"]){[self oublierCle:a];r(@"",nil);return;}
    NSDictionary *o=dico([NSJSONSerialization JSONObjectWithData:[b dataUsingEncoding:NSUTF8StringEncoding]?:NSData.data options:0 error:NULL]);
    if([k isEqual:@"connecteurCle"]){[self demanderCle:Texte(o[@"id"]) adresse:a nom:Texte(o[@"nom"]) reponse:r];return;}
    dispatch_async(file(),^{
        void (^rendre)(NSDictionary *,NSString *)=^(NSDictionary *v,NSString *e){
            NSData *j=v?[NSJSONSerialization dataWithJSONObject:v options:0 error:NULL]:nil;NSString *s=j?[[NSString alloc] initWithData:j encoding:NSUTF8StringEncoding]:nil;
            dispatch_async(dispatch_get_main_queue(),^{r(s,s?nil:e?:@"Réponse illisible.");});
        };
        NSURL *u=adresse(a);if(!u){rendre(nil,[self verifier:a]?:@"Cette adresse ne convient pas.");return;}
        NSString *cle=[o[@"cle"] boolValue]?lireCle(Texte(o[@"id"]),u):@"",*souci=nil;
        if([o[@"cle"] boolValue]&&!cle.length){rendre(nil,@"Il me manque la clé de ce connecteur.");return;}
        if([k isEqual:@"connecteurListe"]){
            NSMutableArray *l=[NSMutableArray new];NSString *suite=nil;int ancien=-1;
            for(int page=0;page<4;page++){
                NSDictionary *x=demander(u,cle,@"tools/list",suite?@{@"cursor":suite}:@{},@{},&ancien,&souci);
                if(!x){if(page)break;rendre(nil,souci);return;}
                if([x[@"tools"] isKindOfClass:NSArray.class])[l addObjectsFromArray:x[@"tools"]];
                suite=Texte(x[@"nextCursor"]);if(!suite.length||l.count>=100)break;
            }
            rendre(@{@"outils":l,@"ancien":@((BOOL)(ancien==1))},nil);return;
        }
        NSString *nom=Texte(o[@"nom"]);NSMutableDictionary *plus=[NSMutableDictionary new];
        for(NSString *x in dico(o[@"entetes"]))if([x rangeOfString:@"\\A[A-Za-z0-9-]{1,40}\\z" options:NSRegularExpressionSearch].location!=NSNotFound&&Texte(dico(o[@"entetes"])[x]).length)plus[x]=dico(o[@"entetes"])[x];
        if(![k isEqual:@"connecteurAppel"]||!nom.length||nom.length>128){rendre(nil,@"Cet outil n’existe pas.");return;}
        int ancien=[o[@"ancien"] boolValue]?1:0;
        NSDictionary *x=demander(u,cle,@"tools/call",@{@"name":nom,@"arguments":dico(o[@"arguments"])},plus,&ancien,&souci);
        rendre(x,souci);
    });
}
@end

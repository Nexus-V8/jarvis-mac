#import "Jarvis.h"
/* Requêtes HTTP sans cookie, sans cache, sans redirection : une clé ne peut pas partir ailleurs. */
@interface Fil : NSObject <NSURLSessionTaskDelegate>
@property(nonatomic,strong) NSURLSession *session;
@end
@implementation Fil
-(instancetype)initLocal:(BOOL)local{
    if((self=[super init])){
        NSURLSessionConfiguration *c=NSURLSessionConfiguration.ephemeralSessionConfiguration;
        if(local)c.connectionProxyDictionary=@{@"HTTPEnable":@NO,@"HTTPSEnable":@NO,@"SOCKSEnable":@NO};
        c.HTTPShouldSetCookies=NO;c.URLCredentialStorage=nil;c.URLCache=nil;c.timeoutIntervalForResource=7200;
        self.session=[NSURLSession sessionWithConfiguration:c delegate:self delegateQueue:NSOperationQueue.mainQueue];
    }
    return self;
}
-(void)URLSession:(NSURLSession *)s task:(NSURLSessionTask *)t willPerformHTTPRedirection:(NSHTTPURLResponse *)r newRequest:(NSURLRequest *)q completionHandler:(void (^)(NSURLRequest *))f{f(nil);}
-(NSURLSessionDataTask *)envoyer:(NSURL *)url entetes:(NSDictionary *)h corps:(NSDictionary *)corps delai:(NSTimeInterval)delai fin:(void (^)(NSInteger code,NSDictionary *json,NSError *e))fin{
    NSMutableURLRequest *r=[NSMutableURLRequest requestWithURL:url];r.timeoutInterval=delai;
    for(NSString *k in h)[r setValue:h[k] forHTTPHeaderField:k];
    if(corps){
        r.HTTPMethod=@"POST";[r setValue:@"application/json" forHTTPHeaderField:@"Content-Type"];
        r.HTTPBody=[NSJSONSerialization dataWithJSONObject:corps options:0 error:NULL];
    }
    NSURLSessionDataTask *t=[self.session dataTaskWithRequest:r completionHandler:^(NSData *d,NSURLResponse *rep,NSError *e){
        NSInteger code=[rep isKindOfClass:NSHTTPURLResponse.class]?((NSHTTPURLResponse *)rep).statusCode:0;
        id j=d.length&&d.length<4000000?[NSJSONSerialization JSONObjectWithData:d options:0 error:NULL]:nil;
        fin(code,[j isKindOfClass:NSDictionary.class]?j:nil,e);
    }];
    [t resume];return t;
}
@end

/* Un Claude Code déjà démarré, qui attend une seule question puis se referme.
   Une question par processus : aucune discussion ne s’accumule et rien n’est gardé sur le disque. */
@interface Veilleuse : NSObject
@property(nonatomic,strong) NSTask *tache;
@property(nonatomic,strong) NSFileHandle *entree;
@property(nonatomic,strong) NSArray *arguments;
@property(nonatomic,strong) NSMutableString *texte;
@property(nonatomic,copy) void (^avance)(NSString *texte);
@property(nonatomic,copy) void (^fin)(NSDictionary *resultat);
@end
@implementation Veilleuse
-(instancetype)initAvec:(NSArray *)a{
    if((self=[super init])){
        self.arguments=a;self.texte=[NSMutableString new];
        NSPipe *in=[NSPipe pipe],*out=[NSPipe pipe];
        NSTask *t=[Esprit tache:a];t.standardInput=in;t.standardOutput=out;
        if(![t launchAndReturnError:NULL])return nil;
        self.tache=t;self.entree=in.fileHandleForWriting;
        NSFileHandle *h=out.fileHandleForReading;__weak Veilleuse *moi=self;
        dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^{
            NSMutableData *tampon=[NSMutableData new];NSData *saut=[NSData dataWithBytes:"\n" length:1];
            for(;;){
                NSData *d=[h availableData];if(!d.length)break;
                [tampon appendData:d];
                for(;;){
                    NSRange r=[tampon rangeOfData:saut options:0 range:NSMakeRange(0,tampon.length)];
                    if(r.location==NSNotFound)break;
                    NSData *ligne=[tampon subdataWithRange:NSMakeRange(0,r.location)];
                    [tampon replaceBytesInRange:NSMakeRange(0,NSMaxRange(r)) withBytes:NULL length:0];
                    id j=ligne.length?[NSJSONSerialization JSONObjectWithData:ligne options:0 error:NULL]:nil;
                    if([j isKindOfClass:NSDictionary.class])dispatch_async(dispatch_get_main_queue(),^{[moi recevoir:j];});
                }
            }
            dispatch_async(dispatch_get_main_queue(),^{[moi finir:nil];});
        });
    }
    return self;
}
-(void)recevoir:(NSDictionary *)j{
    if([j[@"type"] isEqual:@"rate_limit_event"]){[Esprit niveauClaude:j[@"rate_limit_info"]];return;}
    if([j[@"type"] isEqual:@"result"]){[self finir:j];return;}
    if(![j[@"type"] isEqual:@"stream_event"]||![j[@"event"] isKindOfClass:NSDictionary.class])return;
    NSDictionary *e=j[@"event"],*d=[e[@"delta"] isKindOfClass:NSDictionary.class]?e[@"delta"]:nil;
    if([e[@"type"] isEqual:@"message_start"])[self.texte setString:@""];
    if([e[@"type"] isEqual:@"content_block_delta"]&&[d[@"type"] isEqual:@"text_delta"]){[self.texte appendString:Texte(d[@"text"])];if(self.avance)self.avance(self.texte);}
}
-(void)finir:(NSDictionary *)j{
    void (^f)(NSDictionary *)=self.fin;self.fin=nil;self.avance=nil;
    [self.entree closeAndReturnError:NULL];
    if(f)f(j);
}
-(void)demander:(NSString *)q images:(NSArray *)images{
    NSDictionary *m=@{@"type":@"user",@"message":@{@"role":@"user",@"content":[Esprit contenu:q images:images]}};
    NSMutableData *d=[[NSJSONSerialization dataWithJSONObject:m options:0 error:NULL] mutableCopy];[d appendBytes:"\n" length:1];
    NSFileHandle *e=self.entree;
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^{[e writeData:d error:NULL];});
}
-(void)fermer{self.fin=nil;self.avance=nil;[self.entree closeAndReturnError:NULL];if(self.tache.running)[self.tache terminate];}
@end

@interface Esprit ()
@property(nonatomic,strong) Fil *local,*net;
@property(nonatomic,strong) NSURLSessionDataTask *enCours,*descente;
@property(nonatomic,strong) Veilleuse *active,*prete,*gestes;   // en cours, prête pour parler, prête pour le geste suivant
@property(nonatomic) NSUInteger ticket;
@property(nonatomic,strong) NSTask *codexEnCours;
@end
static BOOL relaisConnecte;            // ChatGPT
static NSMutableDictionary *niveaux;static NSTimeInterval gptVu;static BOOL gptLit;   // les vrais compteurs, donnés par Claude et ChatGPT
static NSTimeInterval claudeRepos;     // jusqu’à quand Claude est à sa limite
static BOOL deconnecte;   // dernier état connu du compte Claude
static NSArray *aTelecharger(void){return @[@"qwen3.5:4b",@"qwen3:1.7b",@"qwen3:4b",@"qwen3:8b"];}
static NSURL *ollama(NSString *f){return [NSURL URLWithString:[@"http://127.0.0.1:11434/api/" stringByAppendingString:f]];}
@implementation Esprit
/* Elle dit la vérité sur son cerveau : le nom est écrit ici, par celui qui répond vraiment. */
static NSString *nommer(NSString *sys,NSString *nom){return [sys stringByReplacingOccurrencesOfString:@"{{cerveau}}" withString:nom];}
-(instancetype)init{if((self=[super init])){self.local=[[Fil alloc] initLocal:YES];self.net=[[Fil alloc] initLocal:NO];}return self;}
+(BOOL)pret{
    NSString *c=[Reglages lire:@"cerveau"];
    if([c isEqual:@"compte"])return [self claudeCode].length>0&&!deconnecte;
    if([c isEqual:@"chatgpt"])return [self relaisPret];
    if([c isEqual:@"gemini"])return [Coffre lire:@"gemini"].length>0;
    if([c isEqual:@"claude"])return [Coffre lire:@"claude"].length>0;
    return [c isEqual:@"ollama"]&&[[Reglages lire:@"modele"] length]>0;
}
/* ---- Claude Code : le programme officiel d’Anthropic, avec la connexion que l’utilisateur y a faite lui-même.
   JARVIS ne voit ni mot de passe ni jeton : il envoie du texte et lit la réponse. */
+(NSString *)claudeCode{
    for(NSString *p in @[[NSHomeDirectory() stringByAppendingPathComponent:@".local/bin/claude"],@"/opt/homebrew/bin/claude",@"/usr/local/bin/claude"])
        if([NSFileManager.defaultManager isExecutableFileAtPath:p])return p;
    return @"";
}
/* La question, précédée de ses images (une vidéo à analyser). Même forme pour Claude Code et pour l’API de Claude. */
+(NSArray *)contenu:(NSString *)q images:(NSArray *)images{
    NSMutableArray *l=[NSMutableArray new];
    for(NSData *d in images)[l addObject:@{@"type":@"image",@"source":@{@"type":@"base64",@"media_type":@"image/jpeg",@"data":[d base64EncodedStringWithOptions:0]}}];
    [l addObject:@{@"type":@"text",@"text":q}];return l;
}
static NSArray *imagesDe(NSDictionary *d){NSString *i=Texte(d[@"images"]);return i.length?[Videaste images:i]?:[Photographe images:i]?:@[]:@[];}
+(NSTask *)tache:(NSArray *)args{
    // Dossier vide : Claude Code ne voit aucun fichier de l’utilisateur.
    NSURL *d=[[NSFileManager.defaultManager URLsForDirectory:NSApplicationSupportDirectory inDomains:NSUserDomainMask].firstObject URLByAppendingPathComponent:@"JARVIS/Cerveau"];
    [NSFileManager.defaultManager createDirectoryAtURL:d withIntermediateDirectories:YES attributes:nil error:NULL];
    NSTask *t=[NSTask new];
    t.executableURL=[NSURL fileURLWithPath:[self claudeCode]];t.arguments=args;t.currentDirectoryURL=d;
    // Environnement minimal, sans clé d’API : c’est l’abonnement qui sert, pas une facture à l’usage.
    t.environment=@{@"HOME":NSHomeDirectory(),@"USER":NSUserName(),@"LOGNAME":NSUserName(),@"TMPDIR":NSTemporaryDirectory(),@"LANG":@"fr_FR.UTF-8",@"PATH":@"/usr/bin:/bin:/usr/sbin:/sbin:/opt/homebrew/bin:/usr/local/bin"};
    t.standardError=NSFileHandle.fileHandleWithNullDevice;
    return t;
}
+(void)compte:(void (^)(BOOL))fin{
    if(![self claudeCode].length){fin(NO);return;}
    NSTask *t=[self tache:@[@"auth",@"status"]];NSPipe *out=[NSPipe pipe];
    t.standardInput=NSFileHandle.fileHandleWithNullDevice;t.standardOutput=out;
    if(![t launchAndReturnError:NULL]){fin(NO);return;}
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_UTILITY,0),^{
        NSData *s=[out.fileHandleForReading readDataToEndOfFile];[t waitUntilExit];
        dispatch_async(dispatch_get_main_queue(),^{
            id j=s.length?[NSJSONSerialization JSONObjectWithData:s options:0 error:NULL]:nil;
            BOOL ok=[j isKindOfClass:NSDictionary.class]&&[j[@"loggedIn"] isEqual:@YES];
            deconnecte=!ok;fin(ok);
        });
    });
}
/* Les compteurs. Claude joint son niveau à chaque réponse ; celui de ChatGPT se lit dans son programme, sans poser de question à une IA. */
static NSDictionary *fenetre(id part,id retour,double echelle){
    if(![part isKindOfClass:NSNumber.class])return nil;
    return @{@"part":@(MAX(0,MIN(1,[part doubleValue]/echelle))),@"retour":@([retour isKindOfClass:NSNumber.class]?[retour doubleValue]*1000:0)};
}
+(NSDictionary *)niveaux{return [niveaux copy]?:@{};}
+(void)niveauClaude:(id)i{
    if(![i isKindOfClass:NSDictionary.class])return;
    NSDictionary *u=[i[@"unifiedWindows"] isKindOfClass:NSDictionary.class]?i[@"unifiedWindows"]:nil;NSMutableDictionary *o=[NSMutableDictionary new];
    for(NSArray *p in @[@[@"five_hour",@"cinq"],@[@"seven_day",@"semaine"]]){
        NSDictionary *w=[u[p[0]] isKindOfClass:NSDictionary.class]?u[p[0]]:nil,*f=fenetre(w[@"utilization"],w[@"resetsAt"],1);
        if(f)o[p[1]]=f;
    }
    if(o.count){if(!niveaux)niveaux=[NSMutableDictionary new];niveaux[@"claude"]=o;}
}
+(void)niveauGPT:(id)l{
    if(![l isKindOfClass:NSDictionary.class])return;
    NSMutableDictionary *o=[NSMutableDictionary new];
    for(NSString *k in @[@"primary",@"secondary"]){
        NSDictionary *w=[l[k] isKindOfClass:NSDictionary.class]?l[k]:nil;double min=[w[@"windowDurationMins"] isKindOfClass:NSNumber.class]?[w[@"windowDurationMins"] doubleValue]:0;
        NSDictionary *f=fenetre(w[@"usedPercent"],w[@"resetsAt"],100);
        if(f&&min>0)o[min<=1440?@"cinq":@"semaine"]=f;
    }
    if(o.count){if(!niveaux)niveaux=[NSMutableDictionary new];niveaux[@"chatgpt"]=o;}
}
/* Pas plus souvent que « age » secondes. Le programme de ChatGPT est ouvert, interrogé sur son compteur, puis refermé. */
+(void)lireNiveauGPT:(NSTimeInterval)age fin:(void (^)(void))fin{
    NSTimeInterval t=NSProcessInfo.processInfo.systemUptime;
    if(gptLit||![self relaisPret]||(gptVu&&t-gptVu<age))return;
    gptLit=YES;gptVu=t;
    NSTask *p=[self tacheCodex:@[@"app-server"]];NSPipe *in=[NSPipe pipe],*out=[NSPipe pipe];p.standardInput=in;p.standardOutput=out;p.standardError=NSFileHandle.fileHandleWithNullDevice;
    if(![p launchAndReturnError:NULL]){gptLit=NO;return;}
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,20*NSEC_PER_SEC),dispatch_get_global_queue(QOS_CLASS_UTILITY,0),^{if(p.running)[p terminate];});
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_UTILITY,0),^{
        NSString *q=@"{\"id\":1,\"method\":\"initialize\",\"params\":{\"clientInfo\":{\"name\":\"jarvis\",\"title\":\"JARVIS\",\"version\":\"1\"}}}\n{\"method\":\"initialized\"}\n{\"id\":2,\"method\":\"account/rateLimits/read\"}\n";
        [in.fileHandleForWriting writeData:[q dataUsingEncoding:NSUTF8StringEncoding] error:NULL];
        NSMutableData *b=[NSMutableData new];NSData *saut=[NSData dataWithBytes:"\n" length:1];id lu=nil;
        while(!lu&&b.length<4000000){
            NSData *d=out.fileHandleForReading.availableData;if(!d.length)break;
            [b appendData:d];
            for(NSRange r;!lu&&(r=[b rangeOfData:saut options:0 range:NSMakeRange(0,b.length)]).location!=NSNotFound;){
                id j=r.location?[NSJSONSerialization JSONObjectWithData:[b subdataWithRange:NSMakeRange(0,r.location)] options:0 error:NULL]:nil;
                [b replaceBytesInRange:NSMakeRange(0,NSMaxRange(r)) withBytes:NULL length:0];
                if([j isKindOfClass:NSDictionary.class]&&[j[@"id"] isEqual:@2])lu=j;
            }
        }
        [in.fileHandleForWriting closeAndReturnError:NULL];if(p.running)[p terminate];
        dispatch_async(dispatch_get_main_queue(),^{
            gptLit=NO;id r=[lu isKindOfClass:NSDictionary.class]?lu[@"result"]:nil;
            if([r isKindOfClass:NSDictionary.class]){[self niveauGPT:r[@"rateLimits"]];if(fin)fin();}
        });
    });
}
/* Un agent de l’équipe : un modèle léger, et pour le Chercheur seulement, l’outil de recherche web. Aucun accès aux fichiers.
   « maximum » : une mission que l’utilisateur a donnée lui-même au Codeur. Le meilleur modèle, un effort élevé, et Sonnet si le meilleur n’est pas disponible. */
-(NSArray *)agent:(NSString *)sys code:(BOOL)code web:(BOOL)web maximum:(BOOL)maximum modele:(NSString *)voulu{
    NSString *outils=web?@"WebSearch":@"",*modele=[@[@"opus",@"sonnet",@"haiku"] containsObject:voulu]?voulu:maximum?@"opus":code?@"sonnet":@"haiku";
    NSArray *a=@[@"-p",@"--input-format",@"stream-json",@"--output-format",@"stream-json",@"--verbose",@"--no-session-persistence",@"--safe-mode",
        @"--tools",outils,@"--strict-mcp-config",@"--disable-slash-commands",@"--permission-prompts",@"none",@"--model",modele,@"--system-prompt",sys];
    if(web)a=[a arrayByAddingObjectsFromArray:@[@"--allowedTools",@"WebSearch"]];
    if([modele isEqual:@"opus"])return [a arrayByAddingObjectsFromArray:@[@"--fallback-model",@"sonnet",@"--effort",maximum?@"high":@"medium"]];
    return [modele isEqual:@"sonnet"]?[a arrayByAddingObjectsFromArray:@[@"--effort",@"medium"]]:a;
}
/* « profond » : une vraie question. Opus y répond si l’utilisateur l’a choisi et que la puissance est sur Maximum. « web » : la recherche, et aucun autre outil. */
-(NSArray *)arguments:(NSString *)sys code:(BOOL)code fort:(BOOL)dur profond:(BOOL)profond web:(BOOL)web{
    BOOL fort=[[Reglages lire:@"force"] isEqual:@"fort"];
    BOOL pense=profond&&!dur&&!code&&!web&&fort&&[[Reglages lire:@"questions"] isEqual:@"opus"];
    NSString *modele=dur||code||pense?(fort?@"opus":@"sonnet"):(fort||web?@"sonnet":@"haiku");
    NSArray *a=@[@"-p",@"--input-format",@"stream-json",@"--output-format",@"stream-json",@"--verbose",@"--include-partial-messages",@"--no-session-persistence",@"--safe-mode",
        @"--tools",web?@"WebSearch":@"",@"--strict-mcp-config",@"--disable-slash-commands",@"--permission-prompts",@"none",@"--model",modele,@"--system-prompt",nommer(sys,@"Claude")];
    if(web)a=[a arrayByAddingObjectsFromArray:@[@"--allowedTools",@"WebSearch"]];
    if(pense)a=[a arrayByAddingObjectsFromArray:@[@"--fallback-model",@"sonnet"]];
    return [modele isEqual:@"haiku"]?a:[a arrayByAddingObjectsFromArray:@[@"--effort",code?@"medium":@"low"]];
}
-(void)preparer:(NSString *)consigne{
    if(![[Reglages lire:@"cerveau"] isEqual:@"compte"]||![Esprit pret]||!consigne.length){[self.prete fermer];self.prete=nil;return;}
    NSArray *a=[self arguments:consigne code:NO fort:NO profond:NO web:NO];
    if(self.prete.tache.running&&[self.prete.arguments isEqual:a])return;
    [self.prete fermer];self.prete=[[Veilleuse alloc] initAvec:a];
}
-(void)compte:(NSString *)sys demande:(NSString *)q donnees:(NSDictionary *)d reponse:(Reponse)r{
    if(![Esprit claudeCode].length){r(nil,@"Claude Code n’est pas installé. Ouvre Réglages, puis Cerveau.");return;}
    BOOL equipe=[d[@"equipe"] boolValue],web=[d[@"web"] boolValue],code=[d[@"code"] boolValue],dur=[d[@"fort"] boolValue]&&!equipe,parle=!code&&!dur&&!equipe;
    NSArray *a=equipe?[self agent:sys code:code web:[d[@"web"] boolValue] maximum:[d[@"maximum"] boolValue] modele:Texte(d[@"modele"])]:[self arguments:sys code:code fort:dur profond:[d[@"profond"] boolValue] web:web];
    Veilleuse *v=nil;
    if(self.prete.tache.running&&[self.prete.arguments isEqual:a]){v=self.prete;self.prete=nil;}
    else if(self.gestes.tache.running&&[self.gestes.arguments isEqual:a]){v=self.gestes;self.gestes=nil;}
    if(!v)v=[[Veilleuse alloc] initAvec:a];
    if(!v){r(nil,@"Claude Code ne démarre pas. Réinstalle-le dans Réglages, puis Cerveau.");return;}
    NSUInteger n=self.ticket;self.active=v;
    __weak Esprit *moi=self;
    if(parle)v.avance=^(NSString *t){Esprit *e=moi;if(e&&n==e.ticket&&e.flux)e.flux(t);};
    v.fin=^(NSDictionary *j){
        Esprit *e=moi;if(!e||n!=e.ticket){r(nil,@"Interrompu.");return;}
        e.active=nil;
        if(!j){r(nil,@"Claude n’a pas répondu. Vérifie ta connexion Internet, et que Claude Code est à jour.");return;}
        NSString *dit=Texte(j[@"result"]);
        if([j[@"is_error"] isEqual:@YES]){
            NSString *m=dit.lowercaseString;
            if([m containsString:@"limit"])r(nil,@"Tu as atteint la limite de ton abonnement Claude pour l’instant. Elle se recharge toute seule. En attendant, choisis Gemini ou Ollama dans Réglages.");
            else if([m containsString:@"login"]||[m containsString:@"auth"]||[m containsString:@"signed in"]){deconnecte=YES;r(nil,@"Ton compte Claude n’est pas connecté. Ouvre Réglages, puis Cerveau.");}
            else r(nil,@"Claude a eu un problème. Réessaie dans un instant.");
            return;
        }
        deconnecte=NO;
        if(parle&&!web)[e preparer:sys];   // la recherche sert une fois : seul le cerveau de la conversation reste prêt
        else if(dur){   // un autre geste suit souvent : on garde le suivant prêt quelques instants
            [e.gestes fermer];Veilleuse *g=[[Veilleuse alloc] initAvec:a];e.gestes=g;
            dispatch_after(dispatch_time(DISPATCH_TIME_NOW,45*NSEC_PER_SEC),dispatch_get_main_queue(),^{if(moi.gestes==g){[g fermer];moi.gestes=nil;}});
        }
        if(dit.length)r(dit,nil);else r(nil,@"Claude n’a pas répondu à cette demande.");
    };
    [v demander:q images:imagesDe(d)];
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,(int64_t)(equipe?600:240)*NSEC_PER_SEC),dispatch_get_main_queue(),^{if(moi.active==v&&v.tache.running)[v.tache terminate];});
}
/* ---- ChatGPT : Codex, le programme officiel d’OpenAI, avec la connexion que l’utilisateur y a faite lui-même.
   Tous ses outils sont coupés : il reçoit du texte et rend du texte, il ne peut lire aucun fichier ni rien lancer.
   Pas d’Internet non plus : sa recherche exige « code_mode_host », qui exécute du code sur le Mac. Une page piégée pourrait s’en servir. */
+(NSString *)codex{
    for(NSString *p in @[[NSHomeDirectory() stringByAppendingPathComponent:@".local/bin/codex"],@"/opt/homebrew/bin/codex",@"/usr/local/bin/codex",@"/Applications/Codex.app/Contents/Resources/codex",@"/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex"])
        if([NSFileManager.defaultManager isExecutableFileAtPath:p])return p;
    return @"";
}
/* La recherche sur Internet : seulement avec le compte Claude, et tant qu’il n’est pas à sa limite. */
+(BOOL)internet{return [[Reglages lire:@"cerveau"] isEqual:@"compte"]&&NSProcessInfo.processInfo.systemUptime>=claudeRepos;}
/* ChatGPT : le relais de Claude, ou le cerveau choisi par la personne. */
static BOOL gptPrincipal(void){return [[Reglages lire:@"cerveau"] isEqual:@"chatgpt"];}
+(BOOL)relaisPret{return ([Reglages oui:@"relais"]||gptPrincipal())&&relaisConnecte&&[self codex].length>0;}
+(NSTask *)tacheCodex:(NSArray *)args{
    NSTask *t=[self tache:args];t.executableURL=[NSURL fileURLWithPath:[self codex]];return t;
}
+(void)relais:(void (^)(BOOL))fin{
    if(![self codex].length){relaisConnecte=NO;fin(NO);return;}
    NSTask *t=[self tacheCodex:@[@"login",@"status"]];
    t.standardInput=NSFileHandle.fileHandleWithNullDevice;t.standardOutput=NSFileHandle.fileHandleWithNullDevice;
    t.terminationHandler=^(NSTask *x){int c=x.terminationStatus;dispatch_async(dispatch_get_main_queue(),^{relaisConnecte=c==0;fin(c==0);});};
    if(![t launchAndReturnError:NULL]){relaisConnecte=NO;fin(NO);}
}
/* OpenAI refuse maxItems dans certains schémas : les plafonds sont déjà vérifiés en JavaScript. */
static id sansPlafond(id x){
    if([x isKindOfClass:NSDictionary.class]){NSMutableDictionary *d=[NSMutableDictionary new];for(NSString *k in x)if(![k isEqual:@"maxItems"])d[k]=sansPlafond(x[k]);return d;}
    if([x isKindOfClass:NSArray.class]){NSMutableArray *l=[NSMutableArray new];for(id y in x)[l addObject:sansPlafond(y)];return l;}
    return x;
}
-(void)chatgpt:(NSString *)sys demande:(NSString *)q donnees:(NSDictionary *)d reponse:(Reponse)r{
    if(![Esprit relaisPret]){r(nil,@"ChatGPT n’est pas encore relié. Ouvre Réglages, puis Cerveau.");return;}
    NSString *dos=[NSTemporaryDirectory() stringByAppendingPathComponent:[@"jarvis-relais-" stringByAppendingString:NSUUID.UUID.UUIDString]];
    NSFileManager *fm=NSFileManager.defaultManager;
    [fm createDirectoryAtPath:dos withIntermediateDirectories:YES attributes:@{NSFilePosixPermissions:@0700} error:NULL];
    NSString *consigne=[dos stringByAppendingPathComponent:@"consigne.txt"],*forme=[dos stringByAppendingPathComponent:@"forme.json"];
    [nommer(sys,gptPrincipal()?@"ChatGPT, d’OpenAI":@"ChatGPT, d’OpenAI, parce que Claude est à sa limite") writeToFile:consigne atomically:YES encoding:NSUTF8StringEncoding error:NULL];
    // Les images passent par un dossier privé, effacé juste après.
    NSMutableArray *vues=[NSMutableArray new];
    for(NSData *x in imagesDe(d)){NSString *f=[dos stringByAppendingPathComponent:[NSString stringWithFormat:@"image%02lu.jpg",(unsigned long)vues.count/2+1]];if([x writeToFile:f atomically:YES])[vues addObjectsFromArray:@[@"-i",f]];}
    NSMutableArray *a=[@[@"exec",@"--ephemeral",@"--skip-git-repo-check",@"--ignore-user-config",@"--ignore-rules",@"--sandbox",@"read-only",@"--no-subagents",@"--no-read-memories",@"--web-search",@"disabled",@"--color",@"never",
        @"--effort",[d[@"maximum"] boolValue]?@"high":[d[@"code"] boolValue]||[d[@"fort"] boolValue]||[d[@"profond"] boolValue]?@"medium":@"low",@"-c",@"skills.include_instructions=false",@"-c",[NSString stringWithFormat:@"model_instructions_file=\"%@\"",consigne]] mutableCopy];
    for(NSString *f in @[@"shell_tool",@"unified_exec",@"code_mode_host",@"apps",@"plugins",@"remote_plugin",@"browser_use",@"browser_use_external",@"in_app_browser",@"computer_use",@"image_generation",@"multi_agent",@"hooks",@"goals",@"view_image",@"sleep_tool",@"tool_suggest",@"skill_mcp_dependency_install",@"external_agent_memory_import",@"daemon_auto_start",@"daemon_updates",@"in_app_updates",@"shell_snapshot"])[a addObjectsFromArray:@[@"--disable",f]];
    if(vues.count)[a insertObjects:vues atIndexes:[NSIndexSet indexSetWithIndexesInRange:NSMakeRange(1,vues.count)]];   // avant une autre option, jamais juste avant le « - » de la fin
    if([d[@"schema"] isKindOfClass:NSDictionary.class]){
        NSData *j=[NSJSONSerialization dataWithJSONObject:sansPlafond(d[@"schema"]) options:0 error:NULL];
        if([j writeToFile:forme atomically:YES])[a addObjectsFromArray:@[@"--output-schema",forme]];
    }
    [a addObject:@"-"];
    NSTask *t=[Esprit tacheCodex:a];NSPipe *in=[NSPipe pipe],*out=[NSPipe pipe],*err=[NSPipe pipe];
    t.standardInput=in;t.standardOutput=out;t.standardError=err;
    NSUInteger n=self.ticket;__weak Esprit *moi=self;
    if(![t launchAndReturnError:NULL]){[fm removeItemAtPath:dos error:NULL];r(nil,@"Le programme de ChatGPT ne démarre pas. Réinstalle-le dans Réglages, puis Cerveau.");return;}
    self.codexEnCours=t;
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^{
        [in.fileHandleForWriting writeData:[q dataUsingEncoding:NSUTF8StringEncoding] error:NULL];[in.fileHandleForWriting closeAndReturnError:NULL];
        // Les deux sorties sont lues en même temps : si l’une se remplit, l’autre ne reste pas bloquée.
        __block NSData *e=nil;dispatch_group_t g=dispatch_group_create();
        dispatch_group_async(g,dispatch_get_global_queue(QOS_CLASS_UTILITY,0),^{e=[err.fileHandleForReading readDataToEndOfFile];});
        NSData *o=[out.fileHandleForReading readDataToEndOfFile];dispatch_group_wait(g,DISPATCH_TIME_FOREVER);[t waitUntilExit];
        NSString *dit=[[[NSString alloc] initWithData:o encoding:NSUTF8StringEncoding]?:@"" stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet];
        NSString *mal=([[NSString alloc] initWithData:e encoding:NSUTF8StringEncoding]?:@"").lowercaseString;int c=t.terminationStatus;
        [fm removeItemAtPath:dos error:NULL];
        dispatch_async(dispatch_get_main_queue(),^{
            if(moi.codexEnCours==t)moi.codexEnCours=nil;
            if(!moi||n!=moi.ticket){r(nil,@"Interrompu.");return;}
            if(c==0&&dit.length){r(dit,nil);return;}
            if([mal containsString:@"usage limit"]||[mal containsString:@"rate limit"])r(nil,gptPrincipal()?@"ChatGPT a atteint la limite de ton abonnement. On reprend plus tard.":@"ChatGPT a atteint sa limite aussi. On reprend plus tard.");
            else if([mal containsString:@"401"]||[mal containsString:@"log in"]||[mal containsString:@"not logged"]){relaisConnecte=NO;r(nil,@"Ton compte ChatGPT n’est plus connecté. Ouvre Réglages, puis Cerveau.");}
            else if([mal containsString:@"unexpected argument"]||[mal containsString:@"unknown feature"])r(nil,@"Le programme de ChatGPT a changé. Il faut mettre JARVIS à jour.");
            else r(nil,@"ChatGPT a eu un problème. Réessaie dans un instant.");
        });
    });
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,(int64_t)([d[@"equipe"] boolValue]?600:180)*NSEC_PER_SEC),dispatch_get_main_queue(),^{if(t.running)[t terminate];});
}
/* ---- Gemini : clé gratuite de Google. Le modèle fort sert à coder, le léger à discuter ; il prend aussi le relais quand le quota du jour est fini. */
-(void)gemini:(NSString *)sys demande:(NSString *)q donnees:(NSDictionary *)d leger:(BOOL)leger reponse:(Reponse)r{
    NSString *cle=[Coffre lire:@"gemini"];
    if(!cle.length){r(nil,@"Il me manque ta clé Gemini. Ouvre Réglages, puis Cerveau.");return;}
    NSMutableDictionary *g=[@{@"maxOutputTokens":[d[@"code"] boolValue]?@16000:@4000} mutableCopy];
    if([d[@"schema"] isKindOfClass:NSDictionary.class])g[@"responseMimeType"]=@"application/json";
    NSMutableArray *morceaux=[NSMutableArray new];
    for(NSData *x in imagesDe(d))[morceaux addObject:@{@"inlineData":@{@"mimeType":@"image/jpeg",@"data":[x base64EncodedStringWithOptions:0]}}];
    [morceaux addObject:@{@"text":q}];
    NSDictionary *c=@{@"systemInstruction":@{@"parts":@[@{@"text":nommer(sys,@"Gemini, de Google")}]},@"contents":@[@{@"role":@"user",@"parts":morceaux}],@"generationConfig":g};
    NSURL *u=[NSURL URLWithString:[NSString stringWithFormat:@"https://generativelanguage.googleapis.com/v1beta/models/%@:generateContent",leger?@"gemini-3.5-flash-lite":@"gemini-3.8-flash"]];
    NSUInteger n=self.ticket;
    self.enCours=[self.net envoyer:u entetes:@{@"x-goog-api-key":cle} corps:c delai:120 fin:^(NSInteger code,NSDictionary *j,NSError *e){
        if(n!=self.ticket){r(nil,@"Interrompu.");return;}
        if(e){r(nil,@"Je n’arrive pas à joindre Gemini. Vérifie ta connexion Internet.");return;}
        if(code==429&&!leger){[self gemini:sys demande:q donnees:d leger:YES reponse:r];return;}
        if(code!=200){r(nil,code==429?@"Le quota gratuit de Gemini est fini pour l’instant. Il revient demain.":code==400||code==401||code==403?@"Google refuse ta clé Gemini. Vérifie-la dans Réglages.":code==404?@"Ce modèle Gemini n’existe plus. Il faut mettre JARVIS à jour.":@"Gemini a eu un problème. Réessaie dans un instant.");return;}
        NSDictionary *k=[j[@"candidates"] isKindOfClass:NSArray.class]?[j[@"candidates"] firstObject]:nil;
        NSMutableString *s=[NSMutableString new];
        for(NSDictionary *x in k[@"content"][@"parts"])if(![x[@"thought"] boolValue])[s appendString:Texte(x[@"text"])];
        if([k[@"finishReason"] isEqual:@"MAX_TOKENS"])r(nil,@"La réponse est trop longue. Demande plus court.");
        else if(s.length)r(s,nil);else r(nil,@"Gemini n’a pas répondu à cette demande.");
    }];
}
-(void)arreter{self.ticket++;[self.active fermer];self.active=nil;if(self.codexEnCours.running)[self.codexEnCours terminate];self.codexEnCours=nil;[self.enCours cancel];self.enCours=nil;}
-(void)penser:(NSDictionary *)d reponse:(Reponse)r{
    NSString *sys=Texte(d[@"systeme"]),*q=Texte(d[@"demande"]);
    if(!sys.length||!q.length||sys.length>20000||q.length>([d[@"equipe"] boolValue]&&[d[@"code"] boolValue]?120000:32000)){r(nil,@"Demande trop longue pour moi.");return;}
    [self arreter];
    NSString *qui=[Reglages lire:@"cerveau"],*force=Texte(d[@"cerveau"]);
    if([force isEqual:@"local"]){if([Esprit petitPret])[self ollama:sys demande:q donnees:d essai:0 reponse:r];else r(nil,@"Le petit cerveau n’est pas prêt.");return;}
    if([force isEqual:@"chatgpt"]){[self chatgpt:sys demande:q donnees:d reponse:r];return;}
    if([qui isEqual:@"compte"]){
        // Claude est à sa limite : ChatGPT répond à sa place. L’équipe, elle, compte ses tâches et choisit toute seule.
        BOOL web=[d[@"web"] boolValue],relayer=![d[@"equipe"] boolValue]&&!web&&[Esprit relaisPret];
        void (^sansWeb)(void)=^{r(nil,@"Claude est à sa limite, et ChatGPT n’a pas Internet ici. Repose-moi la question quand Claude sera revenu.");};
        if(web&&![d[@"equipe"] boolValue]&&![Esprit internet]){sansWeb();return;}
        if(relayer&&NSProcessInfo.processInfo.systemUptime<claudeRepos){[self chatgpt:sys demande:q donnees:d reponse:r];return;}
        [self compte:sys demande:q donnees:d reponse:^(id v,NSString *e){
            if(e&&[e containsString:@"limite de ton abonnement Claude"]){
                claudeRepos=NSProcessInfo.processInfo.systemUptime+1800;
                if(web&&![d[@"equipe"] boolValue]){sansWeb();return;}
                if(relayer){[self chatgpt:sys demande:q donnees:d reponse:r];return;}
            }
            r(v,e);
        }];
    }
    else if([qui isEqual:@"chatgpt"])[self chatgpt:sys demande:q donnees:d reponse:r];
    else if([qui isEqual:@"gemini"])[self gemini:sys demande:q donnees:d leger:![d[@"code"] boolValue]&&![d[@"fort"] boolValue] reponse:r];
    else if([qui isEqual:@"claude"])[self claude:sys demande:q donnees:d reponse:r];
    else [self ollama:sys demande:q donnees:d essai:0 reponse:r];
}
-(void)claude:(NSString *)sys demande:(NSString *)q donnees:(NSDictionary *)d reponse:(Reponse)r{
    NSString *cle=[Coffre lire:@"claude"];
    if(!cle.length){r(nil,@"Il me manque ta clé Claude. Ouvre Réglages, puis Cerveau.");return;}
    NSMutableDictionary *c=[@{@"model":[Reglages lire:@"modeleClaude"],@"max_tokens":[d[@"code"] boolValue]?@16000:@4000,@"system":nommer(sys,@"Claude"),
                      @"messages":@[@{@"role":@"user",@"content":[Esprit contenu:q images:imagesDe(d)]}]} mutableCopy];
    if([d[@"schema"] isKindOfClass:NSDictionary.class]){
        // L’API n’accepte pas maxItems dans un schéma : le plafond est vérifié dans cerveau.js.
        NSMutableDictionary *s=CFBridgingRelease(CFPropertyListCreateDeepCopy(NULL,(__bridge CFDictionaryRef)d[@"schema"],kCFPropertyListMutableContainers));
        [s[@"properties"][@"actions"] removeObjectForKey:@"maxItems"];
        if(s)c[@"output_config"]=@{@"format":@{@"type":@"json_schema",@"schema":s}};
    }
    NSUInteger n=self.ticket;
    self.enCours=[self.net envoyer:[NSURL URLWithString:@"https://api.anthropic.com/v1/messages"] entetes:@{@"x-api-key":cle,@"anthropic-version":@"2023-06-01"} corps:c delai:180 fin:^(NSInteger code,NSDictionary *j,NSError *e){
        if(n!=self.ticket){r(nil,@"Interrompu.");return;}
        if(e){r(nil,@"Je n’arrive pas à joindre Claude. Vérifie ta connexion Internet.");return;}
        if(code!=200){
            NSDictionary *err=[j[@"error"] isKindOfClass:NSDictionary.class]?j[@"error"]:nil;
            r(nil,code==401?@"Ta clé Claude est refusée. Vérifie-la dans Réglages.":code==429?@"Trop de demandes à Claude. Réessaie dans un instant.":
              [@"Claude a répondu une erreur. " stringByAppendingString:Texte(err[@"message"])]);return;
        }
        NSMutableString *s=[NSMutableString new];
        if([j[@"content"] isKindOfClass:NSArray.class])for(id b in j[@"content"])if([b isKindOfClass:NSDictionary.class]&&[b[@"type"] isEqual:@"text"])[s appendString:Texte(b[@"text"])];
        if([j[@"stop_reason"] isEqual:@"max_tokens"]){r(nil,@"La réponse est trop longue. Demande quelque chose de plus court.");return;}
        if(s.length)r(s,nil);else r(nil,@"Claude n’a pas répondu à cette demande.");
    }];
}
-(void)ollama:(NSString *)sys demande:(NSString *)q donnees:(NSDictionary *)d essai:(int)essai reponse:(Reponse)r{
    if(Texte(d[@"images"]).length){r(nil,@"Pour regarder des images, il me faut Claude, ChatGPT ou Gemini. Le modèle du Mac ne voit pas les images.");return;}
    BOOL petit=[d[@"cerveau"] isEqual:@"local"];NSString *m=[Reglages lire:petit?@"modelePetit":@"modele"];
    if(!m.length){r(nil,@"Aucun modèle n’est choisi. Ouvre Réglages, puis Cerveau.");return;}
    NSMutableDictionary *c=[@{@"model":m,@"stream":@NO,@"keep_alive":@"15m",
        @"messages":@[@{@"role":@"system",@"content":nommer(sys,@"un petit modèle installé sur ce Mac, avec Ollama")},@{@"role":@"user",@"content":q}],
        @"options":@{@"num_ctx":@8192,@"num_predict":[d[@"code"] boolValue]?@3000:petit?@1800:@700,@"temperature":[d[@"vivant"] boolValue]?@0.9:@0.2}} mutableCopy];   // leur temps libre : plus de fantaisie. Le travail reste sage.
    if([m hasPrefix:@"qwen3"])c[@"think"]=@NO;
    if([d[@"schema"] isKindOfClass:NSDictionary.class])c[@"format"]=d[@"schema"];
    NSUInteger n=self.ticket;
    self.enCours=[self.local envoyer:ollama(@"chat") entetes:@{} corps:c delai:420 fin:^(NSInteger code,NSDictionary *j,NSError *e){
        if(n!=self.ticket){r(nil,@"Interrompu.");return;}
        if(e.code==NSURLErrorCannotConnectToHost&&essai<4){
            // Ollama dort : on le réveille sans l’afficher, puis on réessaie.
            NSURL *app=[Mains application:@"Ollama"];
            if(!app){r(nil,@"Ollama n’est pas installé. Ouvre Réglages, puis Cerveau.");return;}
            if(!essai){
                NSWorkspaceOpenConfiguration *conf=[NSWorkspaceOpenConfiguration configuration];conf.activates=NO;conf.hides=YES;
                [NSWorkspace.sharedWorkspace openApplicationAtURL:app configuration:conf completionHandler:nil];
            }
            dispatch_after(dispatch_time(DISPATCH_TIME_NOW,3*NSEC_PER_SEC),dispatch_get_main_queue(),^{
                if(n==self.ticket)[self ollama:sys demande:q donnees:d essai:essai+1 reponse:r];else r(nil,@"Interrompu.");
            });return;
        }
        if(e){r(nil,@"Ollama ne répond pas.");return;}
        if(code!=200){r(nil,code==404?@"Le modèle choisi n’est plus installé dans Ollama.":@"Ollama a répondu une erreur.");return;}
        NSDictionary *msg=[j[@"message"] isKindOfClass:NSDictionary.class]?j[@"message"]:nil;
        if([j[@"done_reason"] isEqual:@"length"]){r(nil,@"C’est trop long pour le modèle local. Demande plus court.");return;}
        NSString *s=Texte(msg[@"content"]);
        if(s.length)r(s,nil);else r(nil,@"Le modèle local n’a rien répondu.");
    }];
}
-(void)modeles:(Reponse)r{
    [self.local envoyer:ollama(@"tags") entetes:@{} corps:nil delai:4 fin:^(NSInteger code,NSDictionary *j,NSError *e){
        if(e||code!=200){r(nil,@"Ollama ne répond pas.");return;}
        NSMutableArray *l=[NSMutableArray new];
        if([j[@"models"] isKindOfClass:NSArray.class])for(id x in j[@"models"])if([x isKindOfClass:NSDictionary.class]&&Texte(x[@"name"]).length)[l addObject:x[@"name"]];
        r(l,nil);
    }];
}
+(BOOL)petitPret{return [Reglages oui:@"petit"]&&[[Reglages lire:@"modelePetit"] length]>0;}
-(BOOL)descend{return self.descente!=nil;}
-(void)telechargerPetit:(Reponse)r{[self tirer:@"qwen3.5:4b" cle:@"modelePetit" reponse:r];}
-(void)telecharger:(NSString *)m reponse:(Reponse)r{[self tirer:m cle:@"modele" reponse:r];}
-(void)tirer:(NSString *)m cle:(NSString *)cle reponse:(Reponse)r{
    if(![aTelecharger() containsObject:m]){r(nil,@"Modèle non proposé.");return;}
    if(self.descente){r(nil,@"Un téléchargement est déjà en cours.");return;}
    self.descente=[self.local envoyer:ollama(@"pull") entetes:@{} corps:@{@"model":m,@"stream":@NO} delai:7200 fin:^(NSInteger code,NSDictionary *j,NSError *e){
        self.descente=nil;
        if(!e&&code==200&&[j[@"status"] isEqual:@"success"]){[Reglages regler:cle valeur:m];r(@"Modèle prêt.",nil);}
        else r(nil,e?@"Téléchargement interrompu. Ollama est-il ouvert ?":@"Ollama n’a pas confirmé le téléchargement.");
    }];
}
@end

@interface Maison ()
@property(nonatomic,strong) Fil *fil;
@end
@implementation Maison
+(BOOL)locale:(NSString *)h{
    if([h isEqual:@"localhost"]||[h hasSuffix:@".local"]||[h rangeOfString:@"."].location==NSNotFound)return YES;
    NSArray *p=[h componentsSeparatedByString:@"."];
    if(p.count!=4)return NO;
    for(NSString *x in p)if(!x.length||x.length>3||[x rangeOfCharacterFromSet:[[NSCharacterSet characterSetWithCharactersInString:@"0123456789"] invertedSet]].location!=NSNotFound||x.intValue>255)return NO;
    int a=[p[0] intValue],b=[p[1] intValue];
    return a==10||a==127||(a==192&&b==168)||(a==172&&b>=16&&b<=31);
}
+(NSURL *)adresse:(NSString *)t{
    NSURLComponents *u=[NSURLComponents componentsWithString:[t stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceCharacterSet]];
    if(!u.host.length||u.user||u.password||u.query||u.fragment)return nil;
    NSString *s=u.scheme.lowercaseString;
    // En http, la clé circule en clair : accepté seulement à l’intérieur de la maison.
    if(![s isEqual:@"https"]&&!([s isEqual:@"http"]&&[self locale:u.host.lowercaseString]))return nil;
    u.path=@"";return u.URL;
}
+(BOOL)prete{return [self adresse:[Reglages lire:@"adresseMaison"]]!=nil&&[Coffre lire:@"maison"].length>0;}
-(void)dire:(NSString *)phrase reponse:(Reponse)r{
    NSURL *u=[Maison adresse:[Reglages lire:@"adresseMaison"]];NSString *cle=[Coffre lire:@"maison"];
    if(!u||!cle.length){r(nil,@"Ta domotique n’est pas encore reliée. Ouvre Réglages, puis Maison.");return;}
    if(!self.fil)self.fil=[[Fil alloc] initLocal:NO];
    [self.fil envoyer:[u URLByAppendingPathComponent:@"api/conversation/process"] entetes:@{@"Authorization":[@"Bearer " stringByAppendingString:cle]} corps:@{@"text":phrase,@"language":@"fr"} delai:20 fin:^(NSInteger code,NSDictionary *j,NSError *e){
        if(e){r(nil,@"Je n’arrive pas à joindre Home Assistant.");return;}
        if(code==401){r(nil,@"Home Assistant refuse ta clé. Refais-la dans Réglages.");return;}
        NSDictionary *rep=[j[@"response"] isKindOfClass:NSDictionary.class]?j[@"response"]:nil;
        if(code!=200||!rep){r(nil,@"Home Assistant a répondu une erreur.");return;}
        id v=rep;for(NSString *k in @[@"speech",@"plain",@"speech"])v=[v isKindOfClass:NSDictionary.class]?v[k]:nil;
        NSString *s=Texte(v);
        if([rep[@"response_type"] isEqual:@"error"])r(nil,s.length?s:@"Home Assistant n’a pas compris.");
        else r(s.length?s:[NSString stringWithFormat:@"J’ai transmis « %@ » à la maison, elle n’a rien répondu de plus.",phrase],nil);
    }];
}
@end

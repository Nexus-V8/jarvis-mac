#import "Jarvis.h"
#import "Reseau.h"
#import <arpa/inet.h>
/* L’imprimante 3D : une question sur le réseau de la maison, une réponse, et on raccroche. Aucun compte, aucun nuage.
   JARVIS ne lui envoie que des questions, jamais un ordre. */
enum{PORTE=9999};
@interface Imprimante ()
@property(nonatomic,strong) NSURLSession *session;
@end
static BOOL adresseIP(NSString *s,unsigned *ip){struct in_addr a;if(!s.length||inet_pton(AF_INET,s.UTF8String,&a)!=1)return NO;*ip=ntohl(a.s_addr);return YES;}
static NSString *enTexte(unsigned ip){return [NSString stringWithFormat:@"%u.%u.%u.%u",ip>>24,ip>>16&255,ip>>8&255,ip&255];}
@implementation Imprimante
+(NSArray *)actions{return @[@"imprimanteLire",@"imprimanteChercher"];}
/* Une adresse de la maison, ou un nom en .local. Rien d’extérieur. */
+(BOOL)adresse:(NSString *)s{
    unsigned ip;if(adresseIP(s,&ip))return reseau_prive(ip);
    return [s rangeOfString:@"^[A-Za-z0-9][A-Za-z0-9-]{0,60}\\.local$" options:NSRegularExpressionSearch].location!=NSNotFound;
}
-(instancetype)init{
    if((self=[super init])){
        NSURLSessionConfiguration *c=NSURLSessionConfiguration.ephemeralSessionConfiguration;c.timeoutIntervalForRequest=6;c.connectionProxyDictionary=@{};
        self.session=[NSURLSession sessionWithConfiguration:c delegate:nil delegateQueue:NSOperationQueue.mainQueue];
    }
    return self;
}
-(void)agir:(NSString *)k valeur:(NSString *)a second:(NSString *)b reponse:(Reponse)r{
    if([k isEqual:@"imprimanteChercher"]){[self chercher:r];return;}
    if(![Imprimante adresse:a]){r(nil,@"Je ne connais pas encore ton imprimante. Dis « trouve mon imprimante ».");return;}
    [self lire:a reponse:^(NSDictionary *d,NSString *e){
        if(!d){r(nil,e);return;}
        NSData *j=[NSJSONSerialization dataWithJSONObject:d options:0 error:NULL];
        r(j?[[NSString alloc] initWithData:j encoding:NSUTF8StringEncoding]:@"{}",nil);
    }];
}
-(void)lire:(NSString *)hote reponse:(void (^)(NSDictionary *,NSString *))fin{
    NSURL *u=[NSURL URLWithString:[NSString stringWithFormat:@"ws://%@:%d/",hote,PORTE]];
    if(!u){fin(nil,@"L’adresse de l’imprimante ne convient pas.");return;}
    NSURLSessionWebSocketTask *t=[self.session webSocketTaskWithURL:u protocols:@[@"wsslicer"]];t.maximumMessageSize=4<<20;
    NSMutableDictionary *tout=[NSMutableDictionary new];__block BOOL rendu=NO;
    void (^rendre)(void)=^{
        if(rendu)return;rendu=YES;[t cancelWithCloseCode:NSURLSessionWebSocketCloseCodeNormalClosure reason:nil];
        if(tout[@"state"]||tout[@"printProgress"])fin(tout,nil);else fin(nil,@"L’imprimante ne répond pas. Est-elle allumée, et sur le même Wi-Fi que le Mac ?");
    };
    __block __weak void (^encore)(void);
    void (^ecouter)(void)=^{
        void (^suite)(void)=encore;if(rendu||!suite)return;
        [t receiveMessageWithCompletionHandler:^(NSURLSessionWebSocketMessage *m,NSError *e){
            if(rendu)return;
            if(e){rendre();return;}
            NSData *d=m.type==NSURLSessionWebSocketMessageTypeString?[m.string dataUsingEncoding:NSUTF8StringEncoding]:m.data;
            id j=d.length?[NSJSONSerialization JSONObjectWithData:d options:0 error:NULL]:nil;
            // Elle envoie tout au premier message, puis seulement ce qui change. Les gros morceaux (images, liste des fichiers) ne servent à rien ici.
            if([j isKindOfClass:NSDictionary.class])for(NSString *k in @[@"state",@"printFileName",@"printProgress",@"dProgress",@"printLeftTime",@"printJobTime",@"err",@"materialStatus",@"nozzleTemp",@"bedTemp0",@"model",@"hostname"]){id v=j[k];if([v isKindOfClass:NSString.class]||[v isKindOfClass:NSNumber.class]||([k isEqual:@"err"]&&[v isKindOfClass:NSDictionary.class]))tout[k]=v;}
            if(tout[@"state"]&&(tout[@"printProgress"]||tout[@"dProgress"])&&tout[@"printFileName"]&&tout[@"printLeftTime"]){rendre();return;}
            suite();
        }];
    };
    encore=ecouter;
    [t resume];
    [t sendMessage:[[NSURLSessionWebSocketMessage alloc] initWithString:@"{\"method\":\"get\",\"params\":{\"ReqPrinterPara\":1}}"] completionHandler:^(NSError *e){}];
    ecouter();
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,6*NSEC_PER_SEC),dispatch_get_main_queue(),^{(void)ecouter;rendre();});   // garde aussi l’écoute en vie jusque-là
}
/* Cherche dans le réseau de la maison qui parle comme une Creality. Seulement quand l’utilisateur le demande. */
-(void)chercher:(Reponse)r{
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^{
        NSMutableArray *l=[NSMutableArray new];unsigned t[8];
        int n=reseau_maison(PORTE,900,t,8);for(int k=0;k<n;k++)[l addObject:enTexte(t[k])];
        dispatch_async(dispatch_get_main_queue(),^{[self essayer:l rang:0 reponse:r];});
    });
}
-(void)essayer:(NSArray *)l rang:(NSUInteger)i reponse:(Reponse)r{
    if(i>=l.count){r(nil,@"Je ne trouve pas d’imprimante Creality sur ton Wi-Fi. Allume-la, vérifie qu’elle est sur le même Wi-Fi que le Mac, et si macOS demande l’accès au réseau local, accepte.");return;}
    [self lire:l[i] reponse:^(NSDictionary *d,NSString *e){
        if(!d){[self essayer:l rang:i+1 reponse:r];return;}
        [Reglages regler:@"imprimante" valeur:l[i]];
        NSString *m=Texte(d[@"model"]);r([NSString stringWithFormat:@"J’ai trouvé ton imprimante%@. Je te préviens à la fin de chaque impression.",m.length&&m.length<30?[@" " stringByAppendingString:m]:@""],nil);
    }];
}
@end

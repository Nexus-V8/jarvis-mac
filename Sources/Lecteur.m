/* Le Lecteur : ouvre UNE page web pour le Chercheur et rend son HTML. Rien d'autre.
   Il ne lit que des pages https de vrais sites publics : jamais une adresse numérique, jamais ce Mac ni ton réseau chez toi.
   Pas de cookie, pas de mot de passe, pas de cache, pas de « Referer » : la page ne sait rien de toi. Une seule requête GET.
   Au plus trois redirections, et chacune est vérifiée comme la première. 1 Mo au plus, 10 secondes au plus. */
#import "Jarvis.h"
#include <netdb.h>
#include <arpa/inet.h>
#include <netinet/in.h>

static BOOL essai=NO;   // vrai seulement dans Tests/lecteur-harness.m : accepte localhost et un certificat de test

static BOOL v4Public(const struct in_addr *a){
    uint32_t x=ntohl(a->s_addr);uint8_t b0=x>>24,b1=(x>>16)&255,b2=(x>>8)&255;
    if(b0==0||b0==10||b0==127||b0>=224)return NO;
    if(b0==100&&b1>=64&&b1<=127)return NO;
    if(b0==169&&b1==254)return NO;
    if(b0==172&&b1>=16&&b1<=31)return NO;
    if(b0==192&&b1==168)return NO;
    if(b0==192&&b1==0&&(b2==0||b2==2))return NO;
    if(b0==198&&(b1==18||b1==19))return NO;
    if(b0==198&&b1==51&&b2==100)return NO;
    if(b0==203&&b1==0&&b2==113)return NO;
    return YES;
}
static BOOL v6Public(const struct in6_addr *a){
    const uint8_t *p=a->s6_addr;uint8_t zero[16]={0},un[16]={0};un[15]=1;
    if(!memcmp(p,zero,16)||!memcmp(p,un,16))return NO;
    BOOL mappee=YES;for(int i=0;i<10;i++)if(p[i])mappee=NO;
    struct in_addr v;
    if(mappee&&p[10]==0xff&&p[11]==0xff){memcpy(&v,p+12,4);return v4Public(&v);}                       // ::ffff:a.b.c.d
    if(p[0]==0&&p[1]==0x64&&p[2]==0xff&&p[3]==0x9b){BOOL z=YES;for(int i=4;i<12;i++)if(p[i])z=NO;if(z){memcpy(&v,p+12,4);return v4Public(&v);}}   // 64:ff9b::/96
    if(p[0]==0x20&&p[1]==0x02){memcpy(&v,p+2,4);return v4Public(&v);}                                   // 6to4
    if(p[0]==0x20&&p[1]==0x01&&!p[2]&&!p[3])return NO;                                                  // Teredo
    if((p[0]&0xfe)==0xfc)return NO;                                                                      // fc00::/7
    if(p[0]==0xfe&&(p[1]&0xc0)==0x80)return NO;                                                          // fe80::/10
    if(p[0]==0xff)return NO;                                                                             // multicast
    if(p[0]==0x20&&p[1]==0x01&&p[2]==0x0d&&p[3]==0xb8)return NO;                                         // documentation
    return YES;
}
static BOOL motif(NSString *s,NSString *re){return [s rangeOfString:re options:NSRegularExpressionSearch].location!=NSNotFound;}
/* Un nom de site public : des mots séparés par des points, jamais une adresse numérique, jamais un nom du réseau de la maison. */
static BOOL nomPublic(NSString *h){
    NSString *m=h.lowercaseString;if(!m.length||m.length>253)return NO;
    if(!motif(m,@"\\A(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})\\z"))return NO;
    return !motif(m,@"\\.(?:local|localhost|internal|lan|home|corp|intranet|private|test|invalid|example)\\z");
}
static BOOL nomResolu(NSString *h){
    if(essai)return YES;
    struct addrinfo ind={0},*res=NULL;ind.ai_socktype=SOCK_STREAM;ind.ai_family=AF_UNSPEC;
    if(getaddrinfo(h.UTF8String,"443",&ind,&res)!=0||!res)return NO;
    BOOL ok=YES;
    for(struct addrinfo *p=res;p&&ok;p=p->ai_next){
        if(p->ai_family==AF_INET)ok=v4Public(&((struct sockaddr_in *)(void *)p->ai_addr)->sin_addr);
        else if(p->ai_family==AF_INET6)ok=v6Public(&((struct sockaddr_in6 *)(void *)p->ai_addr)->sin6_addr);
        else ok=NO;
    }
    freeaddrinfo(res);return ok;
}
static NSURL *adresseSure(NSString *s){
    if(!s.length||s.length>300||motif(s,@"[\\s\"'<>\\\\\\p{Cc}]"))return nil;
    NSURL *u=[NSURL URLWithString:s];
    if(!u||![u.scheme.lowercaseString isEqual:@"https"]||u.user||u.password||!u.host.length)return nil;
    if(essai)return u;
    if(u.port&&u.port.intValue!=443)return nil;
    return nomPublic(u.host)?u:nil;
}

@interface Lecture : NSObject <NSURLSessionDataDelegate>
@property(nonatomic,strong) NSURLSession *session;
@property(nonatomic,strong) NSMutableData *donnees;
@property(nonatomic,copy) NSString *type,*codage;
@property(nonatomic) NSInteger code;
@property(nonatomic,strong) NSURL *finale;
@property(nonatomic) int sauts;
@property(nonatomic) BOOL tronque,termine;
@property(nonatomic,copy) Reponse fin;
@end
static NSMutableSet *enCours;
@implementation Lecture
-(void)finir:(id)v erreur:(NSString *)e{
    @synchronized(self){if(self.termine)return;self.termine=YES;}
    [self.session invalidateAndCancel];
    Reponse f=self.fin;
    dispatch_async(dispatch_get_main_queue(),^{[enCours removeObject:self];f(e?nil:v,e);});
}
-(NSString *)texte{
    NSData *d=self.donnees;NSStringEncoding enc=NSUTF8StringEncoding;
    if(self.codage.length){CFStringEncoding c=CFStringConvertIANACharSetNameToEncoding((__bridge CFStringRef)self.codage);if(c!=kCFStringEncodingInvalidId)enc=CFStringConvertEncodingToNSStringEncoding(c);}
    NSString *s=[[NSString alloc] initWithData:d encoding:enc];
    for(int i=0;!s&&i<3&&d.length>1;i++){d=[d subdataWithRange:NSMakeRange(0,d.length-1)];s=[[NSString alloc] initWithData:d encoding:enc];}   // coupé au milieu d'une lettre
    return s?:[[NSString alloc] initWithData:self.donnees encoding:NSISOLatin1StringEncoding]?:@"";
}
-(void)URLSession:(NSURLSession *)s dataTask:(NSURLSessionDataTask *)t didReceiveResponse:(NSURLResponse *)r completionHandler:(void (^)(NSURLSessionResponseDisposition))f{
    NSHTTPURLResponse *h=[r isKindOfClass:NSHTTPURLResponse.class]?(NSHTTPURLResponse *)r:nil;
    self.code=h.statusCode;self.type=r.MIMEType.lowercaseString;self.codage=r.textEncodingName;self.finale=r.URL;
    if(self.code!=200){f(NSURLSessionResponseCancel);[self finir:nil erreur:[NSString stringWithFormat:@"La page répond « %ld ».",(long)self.code]];return;}
    if(![@[@"text/html",@"application/xhtml+xml",@"text/plain"] containsObject:self.type?:@""]){f(NSURLSessionResponseCancel);[self finir:nil erreur:[NSString stringWithFormat:@"Ce n’est pas une page que je peux lire (%@).",self.type.length?self.type:@"type inconnu"]];return;}
    f(NSURLSessionResponseAllow);
}
-(void)URLSession:(NSURLSession *)s dataTask:(NSURLSessionDataTask *)t didReceiveData:(NSData *)d{
    if(self.termine)return;
    [self.donnees appendData:d];
    if(self.donnees.length>1000000){self.donnees.length=1000000;self.tronque=YES;[t cancel];
        [self finir:@{@"url":self.finale.absoluteString?:@"",@"code":@(self.code),@"type":self.type?:@"",@"html":[self texte],@"tronque":@YES} erreur:nil];}
}
-(void)URLSession:(NSURLSession *)s task:(NSURLSessionTask *)t didCompleteWithError:(NSError *)e{
    if(self.termine)return;
    if(e){[self finir:nil erreur:e.code==NSURLErrorTimedOut?@"La page met trop de temps à répondre.":@"Je n’ai pas pu ouvrir cette page."];return;}
    [self finir:@{@"url":self.finale.absoluteString?:@"",@"code":@(self.code),@"type":self.type?:@"",@"html":[self texte],@"tronque":@NO} erreur:nil];
}
-(void)URLSession:(NSURLSession *)s task:(NSURLSessionTask *)t willPerformHTTPRedirection:(NSHTTPURLResponse *)r newRequest:(NSURLRequest *)q completionHandler:(void (^)(NSURLRequest *))f{
    NSURL *u=adresseSure(q.URL.absoluteString);
    if(++self.sauts>3||!u||!nomResolu(u.host)){f(nil);[self finir:nil erreur:@"Cette page m’envoie ailleurs, je refuse d’y aller."];return;}
    self.finale=u;
    NSMutableURLRequest *n=[NSMutableURLRequest requestWithURL:u];n.HTTPMethod=@"GET";n.timeoutInterval=q.timeoutInterval;n.HTTPShouldHandleCookies=NO;
    for(NSString *k in q.allHTTPHeaderFields)if(![k.lowercaseString isEqual:@"cookie"]&&![k.lowercaseString isEqual:@"authorization"]&&![k.lowercaseString isEqual:@"referer"])[n setValue:q.allHTTPHeaderFields[k] forHTTPHeaderField:k];
    f(n);
}
-(void)URLSession:(NSURLSession *)s didReceiveChallenge:(NSURLAuthenticationChallenge *)c completionHandler:(void (^)(NSURLSessionAuthChallengeDisposition,NSURLCredential *))f{
    if(essai&&[c.protectionSpace.authenticationMethod isEqual:NSURLAuthenticationMethodServerTrust]&&c.protectionSpace.serverTrust){f(NSURLSessionAuthChallengeUseCredential,[NSURLCredential credentialForTrust:c.protectionSpace.serverTrust]);return;}
    if([c.protectionSpace.authenticationMethod isEqual:NSURLAuthenticationMethodServerTrust]){f(NSURLSessionAuthChallengePerformDefaultHandling,nil);return;}
    f(NSURLSessionAuthChallengeCancelAuthenticationChallenge,nil);   // jamais de mot de passe
}
@end

@implementation Lecteur
+(NSArray *)actions{return @[@"pageLire"];}
+(BOOL)sitePublic:(NSURL *)u{NSURL *v=adresseSure(u.absoluteString);return v&&nomResolu(v.host);}
+(void)modeEssai:(BOOL)oui{essai=oui;}
+(BOOL)adresseAcceptee:(NSString *)u{return adresseSure(u)!=nil;}   // la première couche seule, sans réseau : pour les essais
+(BOOL)ipPublique:(NSString *)ip{
    struct in_addr a4;struct in6_addr a6;
    if(inet_pton(AF_INET,ip.UTF8String,&a4)==1)return v4Public(&a4);
    if(inet_pton(AF_INET6,ip.UTF8String,&a6)==1)return v6Public(&a6);
    return NO;
}
+(void)agir:(NSString *)k valeur:(NSString *)a second:(NSString *)b reponse:(Reponse)r{
    NSURL *u=adresseSure(a);
    if(![k isEqual:@"pageLire"]||!u){r(nil,@"Je ne lis que les pages https de sites publics.");return;}
    NSTimeInterval delai=10;
    NSDictionary *o=b.length?[NSJSONSerialization JSONObjectWithData:[b dataUsingEncoding:NSUTF8StringEncoding] options:0 error:NULL]:nil;
    if([o isKindOfClass:NSDictionary.class]&&[o[@"delai"] isKindOfClass:NSNumber.class])delai=MAX(2,MIN(20,[o[@"delai"] doubleValue]));
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^{
        if(!nomResolu(u.host)){dispatch_async(dispatch_get_main_queue(),^{r(nil,@"Je ne lis que les pages https de sites publics.");});return;}
        dispatch_async(dispatch_get_main_queue(),^{
            Lecture *l=[Lecture new];l.donnees=[NSMutableData new];l.fin=r;l.finale=u;
            if(!enCours)enCours=[NSMutableSet new];[enCours addObject:l];
            NSURLSessionConfiguration *c=NSURLSessionConfiguration.ephemeralSessionConfiguration;
            c.HTTPShouldSetCookies=NO;c.HTTPCookieAcceptPolicy=NSHTTPCookieAcceptPolicyNever;c.URLCredentialStorage=nil;c.URLCache=nil;c.requestCachePolicy=NSURLRequestReloadIgnoringLocalCacheData;
            c.timeoutIntervalForRequest=delai;c.timeoutIntervalForResource=delai+5;
            NSOperationQueue *q=[NSOperationQueue new];q.maxConcurrentOperationCount=1;
            l.session=[NSURLSession sessionWithConfiguration:c delegate:l delegateQueue:q];
            NSMutableURLRequest *req=[NSMutableURLRequest requestWithURL:u];req.HTTPMethod=@"GET";req.HTTPShouldHandleCookies=NO;
            [req setValue:@"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15" forHTTPHeaderField:@"User-Agent"];
            [req setValue:@"text/html,application/xhtml+xml,text/plain;q=0.8" forHTTPHeaderField:@"Accept"];
            [req setValue:@"fr,en;q=0.8" forHTTPHeaderField:@"Accept-Language"];
            [[l.session dataTaskWithRequest:req] resume];
        });
    });
}
@end

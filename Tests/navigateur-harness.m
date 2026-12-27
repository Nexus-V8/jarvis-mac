/* Petit outil pour Tests/navigateur.test.cjs : le vrai Sources/Navigateur.m, sans l'application, et sans rien garder.
   navigateur-harness adresse <url> <site>          : OUI ou NON
   navigateur-harness lire <url> <site> [secondes]  : ce que JARVIS lit dans la page
   navigateur-harness comptes                       : pose de faux cookies, dit qui est connecté, oublie TikTok, et redit */
#import "../Sources/Navigateur.m"
static void attendre(BOOL *fini,double s){NSDate *l=[NSDate dateWithTimeIntervalSinceNow:s];while(!*fini&&l.timeIntervalSinceNow>0)[NSRunLoop.mainRunLoop runMode:NSDefaultRunLoopMode beforeDate:[NSDate dateWithTimeIntervalSinceNow:.05]];}
static NSString *faire(NSString *k,NSString *a,NSString *b){
    static BOOL fini;static NSString *s;fini=NO;s=nil;
    [Navigateur agir:k valeur:a second:b reponse:^(id v,NSString *e){s=e?[@"ERREUR " stringByAppendingString:e]:v;fini=YES;}];attendre(&fini,45);return s?:@"ERREUR pas de réponse";
}
static void cookie(NSString *nom,NSString *domaine,double duree){
    static BOOL fini;fini=NO;NSHTTPCookie *c=[NSHTTPCookie cookieWithProperties:@{NSHTTPCookieName:nom,NSHTTPCookieValue:@"essai",NSHTTPCookieDomain:domaine,NSHTTPCookiePath:@"/",NSHTTPCookieExpires:[NSDate dateWithTimeIntervalSinceNow:duree]}];
    [rangement().httpCookieStore setCookie:c completionHandler:^{fini=YES;}];attendre(&fini,5);
}
int main(int argc,char **argv){
    @autoreleasepool{
        if(argc<2)return 2;[NSApplication sharedApplication];[NSApp setActivationPolicy:NSApplicationActivationPolicyProhibited];[Navigateur modeEssai:YES];NSString *k=@(argv[1]);
        if([k isEqual:@"adresse"]&&argc>3){puts([Navigateur adresseAcceptee:@(argv[2]) site:@(argv[3])]?"OUI":"NON");return 0;}
        if([k isEqual:@"lire"]&&argc>3){puts(faire(@"siteLire",@(argv[2]),json(@{@"site":@(argv[3]),@"attente":@(argc>4?atof(argv[4]):8)})).UTF8String);return 0;}
        if([k isEqual:@"comptes"]){
            cookie(@"sessionid",@".tiktok.com",900);cookie(@"autre",@".tiktok.com",900);cookie(@"sessionid",@".instagram.com",900);cookie(@"c_user",@".facebook.com.pirate.fr",900);
            NSString *avant=faire(@"siteComptes",@"",@""),*oubli=faire(@"siteOublier",@"tiktok.com",@"");printf("%s\n%s\n%s\n",avant.UTF8String,oubli.UTF8String,faire(@"siteComptes",@"",@"").UTF8String);
            static BOOL fini;static NSUInteger n;[rangement().httpCookieStore getAllCookies:^(NSArray<NSHTTPCookie *> *l){n=l.count;fini=YES;}];attendre(&fini,5);printf("%lu\n",(unsigned long)n);return 0;
        }
        return 2;
    }
}

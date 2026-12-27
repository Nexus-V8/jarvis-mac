/* Le navigateur des petites IA : une fenêtre à elles, avec ses propres comptes. Il est séparé de Chrome et de Safari : il ne voit ni tes onglets, ni tes comptes, et eux ne voient pas les siens.
   Il fait deux choses, jamais les deux à la fois :
   - LIRE : une page s'ouvre dans une fenêtre cachée, JARVIS prend le texte affiché et les liens, et referme. Il ne clique sur rien, ne remplit rien, ne publie rien.
   - MONTRER : la fenêtre s'ouvre devant toi. C'est toi qui te connectes, qui réponds à « es-tu un humain ? », qui choisis pour les cookies, et qui publies. JARVIS ne lit pas ce que tu y tapes.
   Une lecture reste sur le site demandé : une page qui envoie ailleurs est arrêtée. */
#import "Jarvis.h"
#import <WebKit/WebKit.h>

static BOOL essai=NO;   // vrai seulement dans Tests/navigateur-harness.m : accepte http://localhost, et ne garde rien
static NSString *const RANGEMENT=@"6E6D7F0A-52C4-4B7B-9E0F-1A7C3B9D2E54";   // le rangement des comptes des petites IA, à part de tout le reste
static WKWebsiteDataStore *rangement(void){
    static WKWebsiteDataStore *s;static dispatch_once_t u;
    dispatch_once(&u,^{s=essai?WKWebsiteDataStore.nonPersistentDataStore:[WKWebsiteDataStore dataStoreForIdentifier:[[NSUUID alloc] initWithUUIDString:RANGEMENT]];});return s;
}
static NSString *json(id o){NSData *d=[NSJSONSerialization dataWithJSONObject:o options:0 error:NULL];return d?[[NSString alloc] initWithData:d encoding:NSUTF8StringEncoding]:@"{}";}
/* « www.tiktok.com » et « m.tiktok.com » sont le même site ; « tiktok.com.pirate.fr » n'en est pas un. */
static BOOL dansLeSite(NSString *hote,NSString *site){
    NSString *h=hote.lowercaseString,*s=site.lowercaseString;
    return h.length&&s.length>=4&&[s containsString:@"."]&&([h isEqual:s]||[h hasSuffix:[@"." stringByAppendingString:s]]);
}
static BOOL locale(NSURL *u){return essai&&[u.scheme isEqual:@"http"]&&([u.host isEqual:@"localhost"]||[u.host isEqual:@"127.0.0.1"]);}
static NSURL *bonne(NSString *a){NSURL *u=a.length&&a.length<=1200?[NSURL URLWithString:a]:nil;return u&&(locale(u)||([u.scheme.lowercaseString isEqual:@"https"]&&u.host.length&&!u.user&&!u.password&&(!u.port||u.port.intValue==443)))?u:nil;}
static WKWebViewConfiguration *reglages(void){
    WKWebViewConfiguration *c=[WKWebViewConfiguration new];c.websiteDataStore=rangement();
    c.mediaTypesRequiringUserActionForPlayback=WKAudiovisualMediaTypeAll;c.preferences.inactiveSchedulingPolicy=WKInactiveSchedulingPolicyNone;return c;
}

#pragma mark Lire
static NSString *const LIRE=@"(()=>{const v=new Set(),l=[];for(const a of document.querySelectorAll('a[href]')){const u=a.href;if(!/^https?:/.test(u)||v.has(u))continue;const t=(a.innerText||a.getAttribute('aria-label')||'').replace(/\\s+/g,' ').trim();if(t.length<8)continue;v.add(u);l.push({t:t.slice(0,200),u:u.slice(0,900)});if(l.length>=150)break}"
    "return {url:location.href.slice(0,900),titre:document.title.slice(0,200),texte:(document.body?document.body.innerText:'').slice(0,30000),liens:l}})()";
@interface Visite : NSObject <WKNavigationDelegate,WKUIDelegate>
@property(nonatomic,strong) WKWebView *vue;
@property(nonatomic,strong) NSWindow *fenetre;
@property(nonatomic,strong) NSURL *adresse;
@property(nonatomic,copy) NSString *site,*souci;
@property(nonatomic,strong) NSDictionary *lu;
@property(nonatomic) NSInteger code;
@property(nonatomic) double attente;
@property(nonatomic) int calme;
@property(nonatomic) BOOL descendu,fini;
@property(nonatomic,strong) NSDate *depuis;
@property(nonatomic,copy) Reponse fin;
@end
static NSMutableArray<Visite *> *encours,*file;
@implementation Visite
+(void)ajouter:(Visite *)v{if(!file){file=[NSMutableArray new];encours=[NSMutableArray new];}[file addObject:v];[self suivante];}
+(void)suivante{while(encours.count<3&&file.count){Visite *v=file.firstObject;[file removeObjectAtIndex:0];[encours addObject:v];[v partir];}}
-(void)partir{
    NSRect r=NSMakeRect(0,0,1200,1600);
    self.vue=[[WKWebView alloc] initWithFrame:r configuration:reglages()];self.vue.navigationDelegate=self;self.vue.UIDelegate=self;
    self.fenetre=[[NSWindow alloc] initWithContentRect:r styleMask:NSWindowStyleMaskBorderless backing:NSBackingStoreBuffered defer:NO];   // jamais montrée
    self.fenetre.releasedWhenClosed=NO;self.fenetre.contentView=self.vue;self.depuis=NSDate.date;
    [self.vue loadRequest:[NSURLRequest requestWithURL:self.adresse cachePolicy:NSURLRequestUseProtocolCachePolicy timeoutInterval:15]];
    [self regarder];
}
/* La page est lue quand son texte ne bouge plus. On descend une fois, pour les sites qui affichent la suite en bas. */
-(void)regarder{
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,(int64_t)(.6*NSEC_PER_SEC)),dispatch_get_main_queue(),^{
        if(self.fini)return;
        double t=-self.depuis.timeIntervalSinceNow;if(self.souci){[self finir];return;}
        static WKContentWorld *monde;if(!monde)monde=[WKContentWorld worldWithName:@"jarvis"];   // un monde à part : la page ne peut pas changer ce qui est lu
        __block BOOL repondu=NO;
        [self.vue evaluateJavaScript:LIRE inFrame:nil inContentWorld:monde completionHandler:^(id x,NSError *e){
            if(self.fini||repondu)return;repondu=YES;
            NSUInteger avant=Texte(self.lu[@"texte"]).length,la=0;
            if([x isKindOfClass:NSDictionary.class]&&![Texte(x[@"url"]) hasPrefix:@"about:"]){la=Texte(x[@"texte"]).length;self.lu=x;}
            self.calme=la>=120&&la<=avant+avant/50&&avant<=la+la/50?self.calme+1:0;
            if(t>=self.attente){[self finir];return;}
            if(self.calme>=3&&t>=MIN(3,self.attente)){
                if(self.descendu){[self finir];return;}
                self.descendu=YES;self.calme=0;[self.vue evaluateJavaScript:@"scrollTo(0,document.documentElement.scrollHeight*.6);1" inFrame:nil inContentWorld:monde completionHandler:nil];
            }
            [self regarder];
        }];
        // Une page bloquée ne répond pas : on n'attend pas pour toujours.
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW,(int64_t)(MAX(4,self.attente-t+2)*NSEC_PER_SEC)),dispatch_get_main_queue(),^{if(!repondu&&!self.fini){repondu=YES;[self finir];}});
    });
}
-(void)finir{
    if(self.fini)return;self.fini=YES;
    [self.vue stopLoading];self.vue.navigationDelegate=nil;self.vue.UIDelegate=nil;self.fenetre.contentView=nil;[self.fenetre close];self.vue=nil;self.fenetre=nil;
    [encours removeObject:self];Reponse f=self.fin;self.fin=nil;
    if(self.souci)f(nil,self.souci);
    else if(!Texte(self.lu[@"texte"]).length)f(nil,@"La page est restée vide.");
    else{NSMutableDictionary *d=[self.lu mutableCopy];d[@"code"]=@(self.code);f(json(d),nil);}
    [Visite suivante];
}
-(void)webView:(WKWebView *)v decidePolicyForNavigationAction:(WKNavigationAction *)a decisionHandler:(void (^)(WKNavigationActionPolicy))f{
    NSURL *u=a.request.URL;if(a.shouldPerformDownload){f(WKNavigationActionPolicyCancel);return;}
    if(a.targetFrame&&!a.targetFrame.isMainFrame){NSString *s=u.scheme.lowercaseString;f([@[@"https",@"about",@"data",@"blob"] containsObject:s]||locale(u)?WKNavigationActionPolicyAllow:WKNavigationActionPolicyCancel);return;}
    BOOL ok=a.targetFrame&&bonne(u.absoluteString)&&dansLeSite(u.host,self.site);
    if(!ok&&!Texte(self.lu[@"texte"]).length)self.souci=@"Ce site m’envoie ailleurs.";
    f(ok?WKNavigationActionPolicyAllow:WKNavigationActionPolicyCancel);
}
-(void)webView:(WKWebView *)v decidePolicyForNavigationResponse:(WKNavigationResponse *)r decisionHandler:(void (^)(WKNavigationResponsePolicy))f{
    if(r.isForMainFrame&&[r.response isKindOfClass:NSHTTPURLResponse.class])self.code=((NSHTTPURLResponse *)r.response).statusCode;
    f(r.canShowMIMEType?WKNavigationResponsePolicyAllow:WKNavigationResponsePolicyCancel);
}
-(void)webView:(WKWebView *)v didFailProvisionalNavigation:(WKNavigation *)n withError:(NSError *)e{if(e.code!=NSURLErrorCancelled&&e.code!=102&&!self.lu)self.souci=@"Cette page ne s’ouvre pas.";}
-(void)webViewWebContentProcessDidTerminate:(WKWebView *)v{if(!self.lu)self.souci=@"Cette page s’est arrêtée.";[self finir];}
-(WKWebView *)webView:(WKWebView *)v createWebViewWithConfiguration:(WKWebViewConfiguration *)c forNavigationAction:(WKNavigationAction *)a windowFeatures:(WKWindowFeatures *)f{return nil;}
-(void)webView:(WKWebView *)v requestMediaCapturePermissionForOrigin:(WKSecurityOrigin *)o initiatedByFrame:(WKFrameInfo *)i type:(WKMediaCaptureType)t decisionHandler:(void (^)(WKPermissionDecision))f{f(WKPermissionDecisionDeny);}
@end

#pragma mark Montrer
@interface Devant : NSObject <WKNavigationDelegate,WKUIDelegate,NSWindowDelegate>
@property(nonatomic,strong) NSWindow *fenetre;
@property(nonatomic,strong) WKWebView *vue;
@property(nonatomic,strong) NSTextField *ou;
@property(nonatomic,strong) NSButton *avant,*apres;
@end
static NSMutableArray<Devant *> *ouvertes;   // la grande fenêtre, et celles qu'un site ouvre pour se connecter
@implementation Devant
-(NSButton *)bouton:(NSString *)dessin dit:(NSString *)dit fait:(SEL)f{
    NSButton *b=[NSButton buttonWithImage:[NSImage imageWithSystemSymbolName:dessin accessibilityDescription:dit]?:[NSImage new] target:self action:f];b.bordered=NO;b.toolTip=dit;[b.widthAnchor constraintEqualToConstant:30].active=YES;return b;
}
-(instancetype)initAvec:(WKWebViewConfiguration *)c taille:(NSSize)t{
    self=[super init];
    self.vue=[[WKWebView alloc] initWithFrame:NSMakeRect(0,0,t.width,t.height) configuration:c];self.vue.navigationDelegate=self;self.vue.UIDelegate=self;self.vue.allowsBackForwardNavigationGestures=YES;
    self.avant=[self bouton:@"chevron.left" dit:@"Page d’avant" fait:@selector(reculer)];self.apres=[self bouton:@"chevron.right" dit:@"Page d’après" fait:@selector(avancer)];
    self.ou=[NSTextField labelWithString:@""];self.ou.font=[NSFont systemFontOfSize:13 weight:NSFontWeightMedium];self.ou.lineBreakMode=NSLineBreakByTruncatingMiddle;
    NSTextField *note=[NSTextField labelWithString:@"Le navigateur de tes IA, à part du tien. Connecte-toi toi-même : JARVIS ne lit pas ce que tu tapes."];note.font=[NSFont systemFontOfSize:11];note.textColor=NSColor.secondaryLabelColor;note.lineBreakMode=NSLineBreakByTruncatingTail;
    [note setContentCompressionResistancePriority:1 forOrientation:NSLayoutConstraintOrientationHorizontal];
    NSStackView *textes=[NSStackView stackViewWithViews:@[self.ou,note]];textes.orientation=NSUserInterfaceLayoutOrientationVertical;textes.alignment=NSLayoutAttributeLeading;textes.spacing=1;
    NSButton *sortir=[NSButton buttonWithTitle:@"Ouvrir dans mon navigateur" target:self action:@selector(sortir)];
    NSStackView *barre=[NSStackView stackViewWithViews:@[self.avant,self.apres,[self bouton:@"arrow.clockwise" dit:@"Recharger" fait:@selector(recharger)],textes,sortir]];
    barre.edgeInsets=NSEdgeInsetsMake(8,12,8,12);barre.spacing=8;[textes setContentHuggingPriority:1 forOrientation:NSLayoutConstraintOrientationHorizontal];
    NSStackView *tout=[NSStackView stackViewWithViews:@[barre,self.vue]];tout.orientation=NSUserInterfaceLayoutOrientationVertical;tout.spacing=0;
    [barre.widthAnchor constraintEqualToAnchor:tout.widthAnchor].active=YES;[self.vue.widthAnchor constraintEqualToAnchor:tout.widthAnchor].active=YES;
    self.fenetre=[[NSWindow alloc] initWithContentRect:NSMakeRect(0,0,t.width,t.height) styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskClosable|NSWindowStyleMaskResizable|NSWindowStyleMaskMiniaturizable backing:NSBackingStoreBuffered defer:NO];
    self.fenetre.title=@"Le navigateur de tes IA";self.fenetre.releasedWhenClosed=NO;self.fenetre.delegate=self;self.fenetre.contentView=tout;self.fenetre.minSize=NSMakeSize(520,420);[self.fenetre center];
    return self;
}
-(void)reculer{[self.vue goBack];}
-(void)avancer{[self.vue goForward];}
-(void)recharger{[self.vue reload];}
-(void)sortir{NSURL *u=bonne(self.vue.URL.absoluteString);if(u)[NSWorkspace.sharedWorkspace openURL:u];}
-(void)dire{self.ou.stringValue=self.vue.URL.host?:@"";self.avant.enabled=self.vue.canGoBack;self.apres.enabled=self.vue.canGoForward;}
-(void)montrer{[NSApp activateIgnoringOtherApps:YES];[self.fenetre makeKeyAndOrderFront:nil];}
-(void)windowWillClose:(NSNotification *)n{
    [self.vue stopLoading];self.vue.navigationDelegate=nil;self.vue.UIDelegate=nil;
    dispatch_async(dispatch_get_main_queue(),^{[ouvertes removeObject:self];});
}
-(void)webView:(WKWebView *)v didCommitNavigation:(WKNavigation *)n{[self dire];}
-(void)webView:(WKWebView *)v didFinishNavigation:(WKNavigation *)n{[self dire];}
-(void)webView:(WKWebView *)v decidePolicyForNavigationAction:(WKNavigationAction *)a decisionHandler:(void (^)(WKNavigationActionPolicy))f{
    NSString *s=a.request.URL.scheme.lowercaseString;f(!a.shouldPerformDownload&&([@[@"https",@"about",@"blob",@"data"] containsObject:s]||locale(a.request.URL))?WKNavigationActionPolicyAllow:WKNavigationActionPolicyCancel);
}
-(void)webView:(WKWebView *)v decidePolicyForNavigationResponse:(WKNavigationResponse *)r decisionHandler:(void (^)(WKNavigationResponsePolicy))f{f(r.canShowMIMEType?WKNavigationResponsePolicyAllow:WKNavigationResponsePolicyCancel);}
/* « Continuer avec… » ouvre une petite fenêtre : elle doit partager la même configuration, sinon la connexion se perd. */
-(WKWebView *)webView:(WKWebView *)v createWebViewWithConfiguration:(WKWebViewConfiguration *)c forNavigationAction:(WKNavigationAction *)a windowFeatures:(WKWindowFeatures *)f{
    if(ouvertes.count>=4)return nil;
    Devant *d=[[Devant alloc] initAvec:c taille:NSMakeSize(MAX(520,MIN(f.width.doubleValue?:900,1100)),MAX(480,MIN(f.height.doubleValue?:700,800)))];[ouvertes addObject:d];[d montrer];return d.vue;
}
-(void)webViewDidClose:(WKWebView *)v{[self.fenetre close];}
/* Choisir la vidéo ou les images à publier : c'est l'utilisateur qui choisit, dans la fenêtre de macOS. */
-(void)webView:(WKWebView *)v runOpenPanelWithParameters:(WKOpenPanelParameters *)p initiatedByFrame:(WKFrameInfo *)i completionHandler:(void (^)(NSArray<NSURL *> *))f{
    NSOpenPanel *o=[NSOpenPanel openPanel];o.allowsMultipleSelection=p.allowsMultipleSelection;o.canChooseDirectories=NO;
    [o beginSheetModalForWindow:self.fenetre completionHandler:^(NSModalResponse r){f(r==NSModalResponseOK?o.URLs:nil);}];
}
-(void)webView:(WKWebView *)v runJavaScriptAlertPanelWithMessage:(NSString *)m initiatedByFrame:(WKFrameInfo *)i completionHandler:(void (^)(void))f{
    NSAlert *a=[NSAlert new];a.messageText=v.URL.host?:@"";a.informativeText=m.length>500?[m substringToIndex:500]:m;[a beginSheetModalForWindow:self.fenetre completionHandler:^(NSModalResponse r){f();}];
}
-(void)webView:(WKWebView *)v runJavaScriptConfirmPanelWithMessage:(NSString *)m initiatedByFrame:(WKFrameInfo *)i completionHandler:(void (^)(BOOL))f{
    NSAlert *a=[NSAlert new];a.messageText=v.URL.host?:@"";a.informativeText=m.length>500?[m substringToIndex:500]:m;[a addButtonWithTitle:@"OK"];[a addButtonWithTitle:@"Annuler"];
    [a beginSheetModalForWindow:self.fenetre completionHandler:^(NSModalResponse r){f(r==NSAlertFirstButtonReturn);}];
}
-(void)webView:(WKWebView *)v requestMediaCapturePermissionForOrigin:(WKSecurityOrigin *)o initiatedByFrame:(WKFrameInfo *)i type:(WKMediaCaptureType)t decisionHandler:(void (^)(WKPermissionDecision))f{f(WKPermissionDecisionDeny);}
@end

#pragma mark Les ordres
@implementation Navigateur
+(NSArray *)actions{return @[@"siteLire",@"siteOuvrir",@"siteComptes",@"siteOublier"];}
+(void)modeEssai:(BOOL)oui{essai=oui;}
+(BOOL)adresseAcceptee:(NSString *)a site:(NSString *)s{NSURL *u=bonne(a);return u&&dansLeSite(u.host,s);}
/* Le nom du cookie qui dit « connecté ». Son contenu n'est jamais lu. */
+(NSDictionary *)temoins{return @{@"tiktok.com":@"sessionid",@"instagram.com":@"sessionid",@"facebook.com":@"c_user",@"google.com":@"SID"};}
+(void)agir:(NSString *)k valeur:(NSString *)a second:(NSString *)b reponse:(Reponse)r{
    if([k isEqual:@"siteComptes"]){
        [rangement().httpCookieStore getAllCookies:^(NSArray<NSHTTPCookie *> *l){
            NSMutableDictionary *d=[NSMutableDictionary new];NSDictionary *t=[self temoins];
            for(NSHTTPCookie *c in l)for(NSString *s in t)if([c.name isEqual:t[s]]&&c.value.length&&dansLeSite([c.domain hasPrefix:@"."]?[c.domain substringFromIndex:1]:c.domain,s)&&(!c.expiresDate||c.expiresDate.timeIntervalSinceNow>0))d[s]=@YES;
            r(json(d),nil);
        }];return;
    }
    if([k isEqual:@"siteOublier"]){
        NSSet *tout=WKWebsiteDataStore.allWebsiteDataTypes;NSString *site=a.lowercaseString;if(site.length<4){r(nil,@"Je ne sais pas quel site oublier.");return;}
        for(Devant *d in ouvertes.copy)[d.fenetre close];
        [rangement() fetchDataRecordsOfTypes:tout completionHandler:^(NSArray<WKWebsiteDataRecord *> *l){
            NSMutableArray *x=[NSMutableArray new];for(WKWebsiteDataRecord *e in l)if(dansLeSite(e.displayName,site))[x addObject:e];
            [rangement() removeDataOfTypes:tout forDataRecords:x completionHandler:^{
                // Un cookie peut rester seul, sans fiche : on repasse derrière.
                [rangement().httpCookieStore getAllCookies:^(NSArray<NSHTTPCookie *> *c){
                    dispatch_group_t g=dispatch_group_create();for(NSHTTPCookie *y in c)if(dansLeSite([y.domain hasPrefix:@"."]?[y.domain substringFromIndex:1]:y.domain,site)){dispatch_group_enter(g);[rangement().httpCookieStore deleteCookie:y completionHandler:^{dispatch_group_leave(g);}];}
                    dispatch_group_notify(g,dispatch_get_main_queue(),^{r(@"",nil);});
                }];
            }];
        }];return;
    }
    NSURL *u=bonne(a);if(!u){r(nil,@"Cette adresse ne convient pas.");return;}
    NSDictionary *o=[NSJSONSerialization JSONObjectWithData:[b dataUsingEncoding:NSUTF8StringEncoding]?:NSData.data options:0 error:NULL];if(![o isKindOfClass:NSDictionary.class])o=@{};
    NSString *site=Texte(o[@"site"]);BOOL lire=[k isEqual:@"siteLire"];if(lire&&!dansLeSite(u.host,site)){r(nil,@"Cette adresse n’est pas sur ce site.");return;}
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^{
        BOOL ok=locale(u)||[Lecteur sitePublic:u];   // attend le réseau
        dispatch_async(dispatch_get_main_queue(),^{
            if(!ok){r(nil,@"Je ne trouve pas ce site. Vérifie l’adresse, et Internet.");return;}
            if(lire){
                Visite *v=[Visite new];v.adresse=u;v.site=site;double t=[o[@"attente"] respondsToSelector:@selector(doubleValue)]?[o[@"attente"] doubleValue]:0;v.attente=t>=2&&t<=30?t:16;v.fin=r;[Visite ajouter:v];return;
            }
            if(!ouvertes)ouvertes=[NSMutableArray new];
            Devant *d=ouvertes.firstObject;if(!d){d=[[Devant alloc] initAvec:reglages() taille:NSMakeSize(1080,780)];[ouvertes addObject:d];}
            [d.vue loadRequest:[NSURLRequest requestWithURL:u]];[d montrer];r(@"",nil);
        });
    });
}
@end

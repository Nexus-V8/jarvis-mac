/* Les yeux de l'équipe : ouvre UNE création (une page faite par une petite IA) dans une fenêtre cachée, la prend en photo, et la referme.
   La page est enfermée : pas d'Internet, pas de cookie, pas de micro, pas de caméra, pas de son, aucun accès à tes fichiers.
   Ce n'est jamais ton écran : seulement ce que la petite IA vient de faire. Les photos restent en mémoire, jamais sur le disque.
   Pour une publication, elle prend aussi chaque image (data-visuel) toute seule, à sa vraie taille, en PNG : c'est Sources/Intendant.m qui les range. */
#import "Jarvis.h"
#import <WebKit/WebKit.h>
#import <QuartzCore/QuartzCore.h>

/* Une adresse qui n'existe nulle part (« .invalid » est réservé pour ça) : la page garde ses scores et ses erreurs sont lisibles. */
static NSString *const MAISON=@"http://creation.invalid/";
static NSString *const INTERDIT=@"[{\"trigger\":{\"url-filter\":\"^http\"},\"action\":{\"type\":\"block\"}},{\"trigger\":{\"url-filter\":\"^ws\"},\"action\":{\"type\":\"block\"}},{\"trigger\":{\"url-filter\":\"^ftp\"},\"action\":{\"type\":\"block\"}},{\"trigger\":{\"url-filter\":\"^file\"},\"action\":{\"type\":\"block\"}}]";
/* Avant la page : on note ses erreurs, et on lui dit qu'elle est visible (sinon un jeu se met en pause dans une fenêtre cachée). */
static NSString *const AVANT=@"(()=>{const h=window.webkit.messageHandlers.souci,p=x=>{try{const s=String(x&&x.message||x).slice(0,300);if(!/^ResizeObserver loop/.test(s))h.postMessage(s)}catch(e){}};"
    "addEventListener('error',e=>{if(e.message)p(e.message+(e.lineno?' (ligne '+e.lineno+')':''))});addEventListener('unhandledrejection',e=>{if(!/^(NotAllowed|Abort)Error$/.test(e.reason&&e.reason.name))p(e.reason)});"
    "const c=console.error.bind(console);console.error=(...a)=>{p('console : '+a.map(String).join(' '));c(...a)};"
    "Object.defineProperty(document,'hidden',{get:()=>false});Object.defineProperty(document,'visibilityState',{get:()=>'visible'});"
    // macOS ralentit les minuteries d'une fenêtre cachée : JARVIS bat la mesure lui-même, 60 fois par seconde, le temps des photos.
    "let n=0;const d=new WeakMap(),l=new Map(),vrai=window.setTimeout.bind(window),met=x=>{l.set(++n,x);return n},ote=i=>{l.delete(i)};"
    "window.setTimeout=(f,d,...a)=>typeof f==='function'?met({f,a,t:performance.now()+Math.max(0,+d||0)}):vrai(f,d);"
    "window.setInterval=(f,d,...a)=>met({f,a,t:performance.now()+Math.max(4,+d||0),tous:Math.max(4,+d||0)});"
    "window.requestAnimationFrame=f=>met({f,t:0,image:1});window.clearTimeout=window.clearInterval=window.cancelAnimationFrame=ote;"
    "Object.defineProperty(window,'__tic',{value:()=>{const m=performance.now();for(const [i,x] of [...l]){if(!l.has(i)||x.t>m)continue;if(x.tous)x.t=m+x.tous;else l.delete(i);try{x.f(...(x.image?[m]:x.a))}catch(e){reportError(e)}}"
    // Les apparitions en douceur (CSS) dorment aussi dans une fenêtre cachée : sans ça, un titre qui apparaît serait invisible sur la photo.
    "try{for(const a of document.getAnimations()){if(a.playState!=='running')continue;if(!d.has(a))d.set(a,m-(a.currentTime||0));const t=m-d.get(a),z=a.effect?a.effect.getComputedTiming().endTime:Infinity;if(t>=z)a.finish();else a.currentTime=t}}catch(e){}}});"
    "delete window.RTCPeerConnection;delete window.webkitRTCPeerConnection;"
    "})()";
static NSString *const BOUTON=@"(()=>{const v=[...document.querySelectorAll('button,[role=button],input[type=button],input[type=submit]')].filter(b=>{const r=b.getBoundingClientRect();return !b.disabled&&r.width>8&&r.height>8&&getComputedStyle(b).visibility!=='hidden'});"
    "const b=v.find(b=>/jouer|commencer|d[ée]marrer|start|play|lancer|go\\b|c.est parti/i.test(b.textContent||b.value||''))||v[0];if(!b)return '';scrollTo(0,0);b.click();return (b.textContent||b.value||b.getAttribute('aria-label')||'un bouton').replace(/\\s+/g,' ').trim().slice(0,40)||'un bouton'})()";

/* Les images d'une publication : les mêmes tailles que dans Cerveau/outils.js. La liste vit dans un monde à part, que les scripts de la page ne voient pas. */
static NSString *const VISUELS=@"(()=>{const t={portrait:[1080,1350],carre:[1080,1080],vertical:[1080,1920],paysage:[1920,1080]};globalThis.v=[...document.querySelectorAll('[data-visuel]')].filter(e=>Object.hasOwn(t,e.getAttribute('data-format')||'')&&!e.parentElement.closest('[data-visuel]')).slice(0,6);globalThis.r=[];"
    "return v.map(e=>({nom:(e.getAttribute('data-visuel')||'').replace(/\\s+/g,' ').trim().slice(0,40)||'image',largeur:t[e.getAttribute('data-format')][0],hauteur:t[e.getAttribute('data-format')][1]}))})()";
/* Une seule image à l'écran. Ses parents restent là, sans boîte : leurs styles comptent encore, mais ni leurs marges ni leurs voisins. */
static NSString *const SEULE=@"(()=>{for(const [e,s] of r)s===null?e.removeAttribute('style'):e.setAttribute('style',s);r.length=0;const met=(e,o)=>{r.push([e,e.getAttribute('style')]);for(const k in o)e.style.setProperty(k,o[k],'important')};const e=v[%lu];"
    "for(let p=e;p&&p!==document.documentElement;p=p.parentElement){for(const x of p.parentElement.children)if(x!==p&&x.tagName!=='STYLE'&&x.tagName!=='HEAD')met(x,{display:'none'});if(p!==e&&p!==document.body)met(p,{display:'contents'})}"
    "met(document.documentElement,{margin:'0',padding:'0',overflow:'hidden'});met(document.body,{margin:'0',padding:'0',display:'block',transform:'none',filter:'none',zoom:'1'});met(e,{position:'fixed',left:'0',top:'0',margin:'0',zoom:'1',transform:'none',display:getComputedStyle(e).display==='none'?'block':getComputedStyle(e).display});scrollTo(0,0);return 1})()";

@interface Photographe () <WKNavigationDelegate,WKUIDelegate,WKScriptMessageHandler>
@property(nonatomic,strong) WKWebView *vue;
@property(nonatomic,strong) NSWindow *fenetre;
@property(nonatomic,strong) NSMutableArray *photos,*legendes,*soucis;
@property(nonatomic,strong) NSArray *tailles;   // les images d’une publication, ou rien pour de simples photos
@property(nonatomic) BOOL chargee,fini,bat,publication;
@property(nonatomic,strong) NSTimer *mesure;
@property(nonatomic) CFTimeInterval depuis;
@property(nonatomic,copy) Reponse fin;
@end
/* WKUserContentController garde fort celui qui l'écoute : ce relais évite une fuite. */
@interface RelaisPhoto : NSObject <WKScriptMessageHandler>
@property(nonatomic,weak) id<WKScriptMessageHandler> vers;
@end
@implementation RelaisPhoto
-(void)userContentController:(WKUserContentController *)c didReceiveScriptMessage:(WKScriptMessage *)m{[self.vers userContentController:c didReceiveScriptMessage:m];}
@end

static void plusTard(double s,void (^f)(void)){dispatch_after(dispatch_time(DISPATCH_TIME_NOW,(int64_t)(s*NSEC_PER_SEC)),dispatch_get_main_queue(),f);}
static NSMutableDictionary<NSString *,NSArray *> *albums;   // identifiant → photos en JPEG
static NSMutableArray *attente;                              // une page à la fois
static Photographe *encours;
static WKContentRuleList *regles;

@implementation Photographe
+(NSArray *)actions{return @[@"pagePhoto",@"pageImages",@"photoOublier"];}
+(NSString *)garder:(NSArray *)photos{
    NSString *c=[@"photo-" stringByAppendingString:NSUUID.UUID.UUIDString];
    @synchronized(self){if(!albums)albums=[NSMutableDictionary new];if(albums.count>=12)[albums removeAllObjects];albums[c]=[photos copy];}
    return c;
}
+(NSArray *)images:(NSString *)i{@synchronized(self){return i.length?albums[i]:nil;}}
+(void)agir:(NSString *)k valeur:(NSString *)a second:(NSString *)b reponse:(Reponse)r{
    if([k isEqual:@"photoOublier"]){@synchronized(self){if(a.length)[albums removeObjectForKey:a];}r(@"",nil);return;}
    if(!a.length||a.length>2000000){r(nil,@"Il n’y a rien à regarder.");return;}
    if(!attente)attente=[NSMutableArray new];
    [attente addObject:@[[a copy],[r copy],@([k isEqual:@"pageImages"])]];[self suivante];
}
+(void)suivante{
    if(encours||!attente.count)return;
    NSArray *x=attente.firstObject;[attente removeObjectAtIndex:0];
    Photographe *p=[Photographe new];encours=p;p.publication=[x[2] boolValue];Reponse r=x[1];
    p.fin=^(id v,NSString *e){encours=nil;r(v,e);dispatch_async(dispatch_get_main_queue(),^{[Photographe suivante];});};
    if(regles){[p ouvrir:x[0]];return;}
    [WKContentRuleListStore.defaultStore compileContentRuleListForIdentifier:@"jarvis-bulle" encodedContentRuleList:INTERDIT completionHandler:^(WKContentRuleList *l,NSError *e){
        if(!l){p.fin(nil,@"Je ne peux pas fermer la bulle, alors je n’ouvre pas la page.");return;}
        regles=l;[p ouvrir:x[0]];
    }];
}
-(void)ouvrir:(NSString *)html{
    self.photos=[NSMutableArray new];self.legendes=[NSMutableArray new];self.soucis=[NSMutableArray new];
    WKWebViewConfiguration *c=[WKWebViewConfiguration new];c.websiteDataStore=WKWebsiteDataStore.nonPersistentDataStore;
    c.mediaTypesRequiringUserActionForPlayback=WKAudiovisualMediaTypeAll;c.preferences.javaScriptCanOpenWindowsAutomatically=NO;c.preferences.inactiveSchedulingPolicy=WKInactiveSchedulingPolicyNone;
    RelaisPhoto *relais=[RelaisPhoto new];relais.vers=self;
    [c.userContentController addScriptMessageHandler:relais name:@"souci"];[c.userContentController addContentRuleList:regles];
    [c.userContentController addUserScript:[[WKUserScript alloc] initWithSource:AVANT injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:YES]];
    NSRect cadre=NSMakeRect(0,0,1180,760);
    self.vue=[[WKWebView alloc] initWithFrame:cadre configuration:c];self.vue.navigationDelegate=self;self.vue.UIDelegate=self;
    // Une fenêtre jamais montrée : elle donne une vraie taille à la page, sans rien afficher à l’utilisateur.
    self.fenetre=[[NSWindow alloc] initWithContentRect:cadre styleMask:NSWindowStyleMaskBorderless backing:NSBackingStoreBuffered defer:YES];
    self.fenetre.releasedWhenClosed=NO;self.fenetre.contentView=self.vue;
    [self.vue loadHTMLString:html baseURL:[NSURL URLWithString:MAISON]];
    __weak Photographe *moi=self;
    self.mesure=[NSTimer timerWithTimeInterval:1/60. repeats:YES block:^(NSTimer *t){
        Photographe *p=moi;if(!p||p.fini)return;
        if(p.bat){if(CACurrentMediaTime()-p.depuis>8)[p finir:YES];return;}   // huit secondes sans répondre : une boucle sans fin
        p.bat=YES;p.depuis=CACurrentMediaTime();   // un battement à la fois : une page bloquée n'en empile pas
        [p.vue evaluateJavaScript:@"window.__tic&&__tic();1" completionHandler:^(id r,NSError *e){moi.bat=NO;}];
    }];
    [NSRunLoop.mainRunLoop addTimer:self.mesure forMode:NSRunLoopCommonModes];
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,16*NSEC_PER_SEC),dispatch_get_main_queue(),^{Photographe *p=moi;if(p&&!p.fini)[p finir:YES];});
}
-(void)finir:(BOOL)bloque{
    if(self.fini)return;self.fini=YES;[self.mesure invalidate];self.mesure=nil;
    [self.vue stopLoading];self.vue.navigationDelegate=nil;self.vue.UIDelegate=nil;[self.vue.configuration.userContentController removeAllUserScripts];[self.vue.configuration.userContentController removeScriptMessageHandlerForName:@"souci"];
    self.fenetre.contentView=nil;[self.fenetre close];self.vue=nil;self.fenetre=nil;
    NSString *cle=@"";
    if(self.photos.count)cle=[Photographe garder:self.photos];
    NSData *j=[NSJSONSerialization dataWithJSONObject:@{@"id":cle,@"vues":self.legendes,@"erreurs":self.soucis,@"bloque":@(bloque),@"images":self.tailles?[self.tailles subarrayWithRange:NSMakeRange(0,MIN(self.tailles.count,self.photos.count))]:@[]} options:0 error:NULL];
    self.fin([[NSString alloc] initWithData:j encoding:NSUTF8StringEncoding],nil);
}
static NSBitmapImageRep *peindre(CGImageRef g,size_t l,size_t h){
    NSBitmapImageRep *b=[[NSBitmapImageRep alloc] initWithBitmapDataPlanes:NULL pixelsWide:(NSInteger)l pixelsHigh:(NSInteger)h bitsPerSample:8 samplesPerPixel:4 hasAlpha:YES isPlanar:NO colorSpaceName:NSDeviceRGBColorSpace bytesPerRow:0 bitsPerPixel:0];
    CGContextRef t=[NSGraphicsContext graphicsContextWithBitmapImageRep:b].CGContext;
    CGContextSetRGBFillColor(t,1,1,1,1);CGContextFillRect(t,CGRectMake(0,0,l,h));CGContextSetInterpolationQuality(t,kCGInterpolationHigh);CGContextDrawImage(t,CGRectMake(0,0,l,h),g);
    return b;
}
/* La fenêtre cachée prend la taille exacte de chaque image, l'une après l'autre. */
-(void)visuel:(NSUInteger)n{
    if(n>=self.tailles.count){[self finir:NO];return;}
    CGFloat l=[self.tailles[n][@"largeur"] doubleValue],h=[self.tailles[n][@"hauteur"] doubleValue];
    [self.fenetre setContentSize:NSMakeSize(l,h)];self.vue.frame=NSMakeRect(0,0,l,h);
    [self js:[NSString stringWithFormat:SEULE,(unsigned long)n] puis:^(id ok){
        if(!ok){[self finir:YES];return;}
        plusTard(.35,^{
            if(self.fini)return;
            WKSnapshotConfiguration *c=[WKSnapshotConfiguration new];c.rect=NSMakeRect(0,0,l,h);
            [self.vue takeSnapshotWithConfiguration:c completionHandler:^(NSImage *i,NSError *e){
                if(self.fini)return;
                CGImageRef g=i?[i CGImageForProposedRect:NULL context:nil hints:nil]:NULL;NSData *d=g?[peindre(g,(size_t)l,(size_t)h) representationUsingType:NSBitmapImageFileTypePNG properties:@{}]:nil;
                if(!d.length){[self finir:YES];return;}
                [self.photos addObject:d];[self.legendes addObject:self.tailles[n][@"nom"]];[self visuel:n+1];
            }];
        });
    }];
}
-(void)photo:(NSString *)legende puis:(void (^)(void))f{
    if(self.fini)return;
    WKSnapshotConfiguration *c=[WKSnapshotConfiguration new];c.rect=self.vue.bounds;c.snapshotWidth=@1000;
    [self.vue takeSnapshotWithConfiguration:c completionHandler:^(NSImage *i,NSError *e){
        if(self.fini)return;
        CGImageRef g=i?[i CGImageForProposedRect:NULL context:nil hints:nil]:NULL;
        if(g){
            NSData *d=[peindre(g,1000,MAX(1,(size_t)llround(1000.0*CGImageGetHeight(g)/CGImageGetWidth(g)))) representationUsingType:NSBitmapImageFileTypeJPEG properties:@{NSImageCompressionFactor:@0.72}];
            if(d&&![d isEqual:self.photos.lastObject]){[self.photos addObject:d];[self.legendes addObject:legende];}   // rien n'a bougé : une photo suffit
        }
        f();
    }];
}
/* Au début, deux secondes après, plus bas si la page est longue, puis après un clic sur son bouton principal. Quatre photos au plus. */
-(void)webView:(WKWebView *)v didFinishNavigation:(WKNavigation *)n{
    if(self.chargee)return;self.chargee=YES;
    if(self.publication){
        plusTard(.9,^{[self js:VISUELS puis:^(id l){
            self.tailles=[l isKindOfClass:NSArray.class]?l:@[];[self visuel:0];
        }];});return;
    }
    plusTard(.7,^{[self photo:@"au début" puis:^{plusTard(1.8,^{[self photo:@"deux secondes plus tard" puis:^{
        [self js:@"Math.max(document.documentElement.scrollHeight,document.body?document.body.scrollHeight:0)" puis:^(id h){
            void (^clic)(void)=^{[self js:BOUTON puis:^(id t){
                NSString *nom=Texte(t);if(!nom.length){[self finir:NO];return;}
                plusTard(1.2,^{[self photo:[NSString stringWithFormat:@"après un clic sur « %@ »",nom] puis:^{[self finir:NO];}];});
            }];};
            if([h isKindOfClass:NSNumber.class]&&[h doubleValue]>self.vue.bounds.size.height*1.25)[self js:@"scrollTo(0,innerHeight*.9);1" puis:^(id x){plusTard(.4,^{[self photo:@"plus bas dans la page" puis:clic];});}];
            else clic();
        }];
    }];});}];});
}
-(void)js:(NSString *)s puis:(void (^)(id))f{
    static WKContentWorld *monde;if(!monde)monde=[WKContentWorld worldWithName:@"jarvis"];   // gardé : sinon WebKit l’oublie entre deux appels, avec la liste des images
    if(self.fini)return;
    [self.vue evaluateJavaScript:s inFrame:nil inContentWorld:monde completionHandler:^(id r,NSError *e){if(!self.fini)f(r);}];
}
-(void)userContentController:(WKUserContentController *)c didReceiveScriptMessage:(WKScriptMessage *)m{
    NSString *s=Texte(m.body);if(s.length&&s.length<=400&&self.soucis.count<8&&![self.soucis containsObject:s])[self.soucis addObject:s];
}
/* La page ne va nulle part : ni lien, ni formulaire, ni téléchargement, ni nouvelle fenêtre. */
-(void)webView:(WKWebView *)v decidePolicyForNavigationAction:(WKNavigationAction *)a decisionHandler:(void (^)(WKNavigationActionPolicy))f{
    NSURL *u=a.request.URL;BOOL debut=!self.chargee&&a.targetFrame.isMainFrame&&[u.absoluteString isEqual:MAISON]&&a.navigationType==WKNavigationTypeOther&&!a.shouldPerformDownload;
    f(debut?WKNavigationActionPolicyAllow:WKNavigationActionPolicyCancel);
}
-(void)webView:(WKWebView *)v decidePolicyForNavigationResponse:(WKNavigationResponse *)r decisionHandler:(void (^)(WKNavigationResponsePolicy))f{f(r.canShowMIMEType?WKNavigationResponsePolicyAllow:WKNavigationResponsePolicyCancel);}
-(void)webView:(WKWebView *)v didFailProvisionalNavigation:(WKNavigation *)n withError:(NSError *)e{if(!self.chargee)[self finir:YES];}
-(void)webViewWebContentProcessDidTerminate:(WKWebView *)v{[self finir:YES];}
-(WKWebView *)webView:(WKWebView *)v createWebViewWithConfiguration:(WKWebViewConfiguration *)c forNavigationAction:(WKNavigationAction *)a windowFeatures:(WKWindowFeatures *)f{return nil;}
-(void)webView:(WKWebView *)v requestMediaCapturePermissionForOrigin:(WKSecurityOrigin *)o initiatedByFrame:(WKFrameInfo *)i type:(WKMediaCaptureType)t decisionHandler:(void (^)(WKPermissionDecision))f{f(WKPermissionDecisionDeny);}
@end

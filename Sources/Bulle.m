#import "Jarvis.h"
/* La bulle : une goutte de verre sous la barre des menus. Petite pilule quand JARVIS écoute, elle s’étire quand il parle.
   macOS 26 et plus : le vrai verre liquide d’Apple. Avant : un verre dépoli avec un liseré de lumière. */
@interface Bulle ()
@property(nonatomic,strong) NSPanel *panneau;
@property(nonatomic,strong) NSView *verre,*corps,*orbe,*ondes;
@property(nonatomic,strong) NSTextField *haut,*bas;
@property(nonatomic,strong) NSMutableArray *touches;
@property(nonatomic,strong) NSArray *mots;
@property(nonatomic,strong) CALayer *bille,*halo,*couleurs;
@property(nonatomic,strong) CAGradientLayer *liseret;
@property(nonatomic,strong) NSMutableArray<CALayer *> *barres;
@property(nonatomic,copy) NSString *humeur;
@property(nonatomic) CGFloat doux;
@property(nonatomic) BOOL vrai;      // vrai verre liquide
@property(nonatomic) NSUInteger ticket;
@property(nonatomic,strong) NSTimer *horloge;
@property(nonatomic) NSTimeInterval dernier,depuis;
@property(nonatomic) int acte;       // 0 posée, 1 la goutte tombe, 2 elle se referme, 3 elle remonte ; pour montrer : 4 elle redevient ronde, 5 elle glisse à droite, 6 elle s’étire en hauteur, 7 en largeur
@property(nonatomic,copy) void (^ouvre)(void);
@property(nonatomic) BOOL aDroite;
@property(nonatomic) CGFloat visible,contenu,texteH,titreL,texteL,finL,finH;
@property(nonatomic) BOOL grand;
@end
static const CGFloat LARGE=440,PILULE=52,TEXTE=60,BAS=70;   // BAS : sa hauteur quand elle montre un travail, sous les notifications du Mac
static NSColor *teinte(CGFloat r,CGFloat v,CGFloat b,CGFloat a){return [NSColor colorWithSRGBRed:r green:v blue:b alpha:a];}
static BOOL calme(void){return NSWorkspace.sharedWorkspace.accessibilityDisplayShouldReduceMotion;}
/* Un ressort physique : on peut changer sa cible en plein mouvement, il s’y rend sans à-coup. */
typedef struct{CGFloat x,v,but;} Ressort;
static void avancer(Ressort *r,CGFloat raideur,CGFloat frein,CGFloat dt){r->v+=(raideur*(r->but-r->x)-frein*r->v)*dt;r->x+=r->v*dt;}
static BOOL pose(Ressort r){return fabs(r.but-r.x)<.3&&fabs(r.v)<4;}
@implementation Bulle{Ressort large_,haut_,chute_,cote_;}   // largeur, hauteur, distance sous la barre des menus, distance au milieu de l’écran
-(NSTextField *)etiquette:(NSFont *)f couleur:(NSColor *)c{
    NSTextField *t=[NSTextField wrappingLabelWithString:@""];
    t.font=f;t.textColor=c;t.selectable=NO;return t;
}
-(NSView *)faireVerre:(NSRect)r{
    Class k=NSClassFromString(@"NSGlassEffectView");   // cherché par son nom : le projet compile aussi avec d’anciens outils
    if(k){
        NSView *v=[[k alloc] initWithFrame:r];
        @try{[v setValue:@(PILULE/2) forKey:@"cornerRadius"];[v setValue:teinte(.04,.06,.12,.28) forKey:@"tintColor"];self.vrai=YES;return v;}
        @catch(NSException *e){self.vrai=NO;}
    }
    NSVisualEffectView *v=[[NSVisualEffectView alloc] initWithFrame:r];
    v.material=NSVisualEffectMaterialHUDWindow;v.state=NSVisualEffectStateActive;v.blendingMode=NSVisualEffectBlendingModeBehindWindow;
    v.wantsLayer=YES;v.layer.masksToBounds=YES;v.layer.cornerRadius=PILULE/2;v.layer.cornerCurve=kCACornerCurveContinuous;
    v.layer.borderWidth=.8;v.layer.borderColor=teinte(1,1,1,.28).CGColor;
    self.liseret=[CAGradientLayer layer];   // reflet en haut du verre
    self.liseret.colors=@[(__bridge id)teinte(1,1,1,.22).CGColor,(__bridge id)teinte(1,1,1,.03).CGColor,(__bridge id)teinte(1,1,1,0).CGColor];
    self.liseret.locations=@[@0,@.45,@1];self.liseret.startPoint=CGPointMake(.5,1);self.liseret.endPoint=CGPointMake(.5,0);
    [v.layer addSublayer:self.liseret];
    return v;
}
/* La bille : des couleurs qui tournent sous une petite lentille. */
-(void)faireBille{
    self.orbe=[[NSView alloc] initWithFrame:NSMakeRect(8,0,PILULE-8,PILULE)];self.orbe.wantsLayer=YES;
    self.orbe.layer.masksToBounds=NO;
    CGPoint c=CGPointMake((PILULE-8)/2,PILULE/2);
    CAGradientLayer *h=[CAGradientLayer layer];h.type=kCAGradientLayerRadial;h.bounds=CGRectMake(0,0,48,48);h.position=c;
    h.startPoint=CGPointMake(.5,.5);h.endPoint=CGPointMake(1,1);h.opacity=.55;
    h.colors=@[(__bridge id)teinte(.45,.75,1,.9).CGColor,(__bridge id)teinte(.6,.45,1,.35).CGColor,(__bridge id)teinte(.6,.45,1,0).CGColor];
    self.halo=h;
    self.bille=[CALayer layer];self.bille.bounds=CGRectMake(0,0,28,28);self.bille.position=c;self.bille.cornerRadius=14;self.bille.masksToBounds=YES;
    CAGradientLayer *g=[CAGradientLayer layer];g.type=kCAGradientLayerConic;g.bounds=CGRectMake(0,0,44,44);g.position=CGPointMake(14,14);
    g.startPoint=CGPointMake(.5,.5);g.endPoint=CGPointMake(.5,0);
    NSMutableArray *l=[NSMutableArray new];
    for(NSColor *x in @[teinte(.36,.95,.86,1),teinte(.25,.58,1,1),teinte(.55,.36,1,1),teinte(1,.42,.72,1),teinte(1,.72,.45,1),teinte(.36,.95,.86,1)])[l addObject:(__bridge id)x.CGColor];
    g.colors=l;self.couleurs=g;
    CAGradientLayer *coeur=[CAGradientLayer layer],*reflet=[CAGradientLayer layer];
    coeur.type=reflet.type=kCAGradientLayerRadial;coeur.frame=reflet.frame=CGRectMake(0,0,28,28);
    coeur.startPoint=CGPointMake(.5,.42);coeur.endPoint=CGPointMake(1.02,.94);
    coeur.colors=@[(__bridge id)teinte(1,1,1,.62).CGColor,(__bridge id)teinte(1,1,1,.12).CGColor,(__bridge id)teinte(0,0,.2,.18).CGColor];
    reflet.startPoint=CGPointMake(.36,.78);reflet.endPoint=CGPointMake(.62,1.04);
    reflet.colors=@[(__bridge id)teinte(1,1,1,.95).CGColor,(__bridge id)teinte(1,1,1,0).CGColor];
    for(CALayer *x in @[g,coeur,reflet])[self.bille addSublayer:x];
    [self.orbe.layer addSublayer:h];[self.orbe.layer addSublayer:self.bille];
    [self.corps addSubview:self.orbe];
}
-(void)faireOndes{
    self.ondes=[[NSView alloc] initWithFrame:NSMakeRect(0,0,34,PILULE)];self.ondes.wantsLayer=YES;
    self.barres=[NSMutableArray new];
    for(int i=0;i<5;i++){
        CALayer *b=[CALayer layer];b.bounds=CGRectMake(0,0,3,5);b.cornerRadius=1.5;b.position=CGPointMake(4+i*6.5,PILULE/2);
        b.backgroundColor=teinte(1,1,1,.85).CGColor;[self.ondes.layer addSublayer:b];[self.barres addObject:b];
    }
    [self.corps addSubview:self.ondes];
}
-(void)construire{
    NSRect r=NSMakeRect(0,0,LARGE,PILULE);
    NSPanel *p=[[NSPanel alloc] initWithContentRect:r styleMask:NSWindowStyleMaskBorderless|NSWindowStyleMaskNonactivatingPanel backing:NSBackingStoreBuffered defer:NO];
    p.level=NSStatusWindowLevel;p.opaque=NO;p.backgroundColor=NSColor.clearColor;p.hidesOnDeactivate=NO;p.releasedWhenClosed=NO;
    p.becomesKeyOnlyIfNeeded=YES;p.alphaValue=0;
    p.collectionBehavior=NSWindowCollectionBehaviorCanJoinAllSpaces|NSWindowCollectionBehaviorFullScreenAuxiliary|NSWindowCollectionBehaviorStationary;
    p.appearance=[NSAppearance appearanceNamed:NSAppearanceNameDarkAqua];
    NSView *fond=[[NSView alloc] initWithFrame:r];fond.wantsLayer=YES;p.contentView=fond;
    self.verre=[self faireVerre:r];self.corps=[[NSView alloc] initWithFrame:r];self.corps.wantsLayer=YES;
    for(NSView *v in @[self.verre,self.corps]){v.autoresizingMask=NSViewWidthSizable|NSViewHeightSizable;[fond addSubview:v];}
    p.hasShadow=!self.vrai;   // le vrai verre porte déjà son ombre
    [self faireBille];[self faireOndes];
    self.haut=[self etiquette:[NSFont systemFontOfSize:15 weight:NSFontWeightSemibold] couleur:NSColor.whiteColor];
    self.bas=[self etiquette:[NSFont systemFontOfSize:15 weight:NSFontWeightMedium] couleur:NSColor.whiteColor];
    self.haut.maximumNumberOfLines=1;self.bas.maximumNumberOfLines=7;self.bas.cell.truncatesLastVisibleLine=YES;
    self.touches=[NSMutableArray new];
    for(NSView *v in @[self.haut,self.bas])[self.corps addSubview:v];
    self.panneau=p;
}
/* ecoute : la voix fait vivre la bille. pense : les couleurs filent. parle : la bille respire. */
-(void)vivre:(NSString *)h{
    if([h isEqual:self.humeur])return;
    self.humeur=h;self.doux=0;
    NSNumber *ici=[self.couleurs.presentationLayer valueForKeyPath:@"transform.rotation.z"]?:@0;
    [self.couleurs removeAnimationForKey:@"tourne"];[self.halo removeAnimationForKey:@"souffle"];[self.bille removeAnimationForKey:@"souffle"];
    if(calme())return;
    CABasicAnimation *t=[CABasicAnimation animationWithKeyPath:@"transform.rotation.z"];
    t.fromValue=ici;t.toValue=@(ici.doubleValue-2*M_PI);t.duration=[h isEqual:@"pense"]?1.3:[h isEqual:@"parle"]?4:7;t.repeatCount=HUGE_VALF;
    [self.couleurs addAnimation:t forKey:@"tourne"];
    if([h isEqual:@"ecoute"])return;
    for(CALayer *x in @[self.halo,self.bille]){
        CABasicAnimation *s=[CABasicAnimation animationWithKeyPath:@"transform.scale"];
        s.fromValue=@(x==self.halo?.85:.94);s.toValue=@(x==self.halo?1.25:1.08);s.duration=[h isEqual:@"pense"]?.55:.8;
        s.autoreverses=YES;s.repeatCount=HUGE_VALF;s.timingFunction=[CAMediaTimingFunction functionWithName:kCAMediaTimingFunctionEaseInEaseOut];
        [x addAnimation:s forKey:@"souffle"];
    }
}
-(void)choisir:(NSButton *)b{if(self.choix&&b.tag<(NSInteger)self.mots.count)self.choix(self.mots[b.tag]);}
-(NSButton *)pastille:(NSString *)titre premier:(BOOL)premier{
    NSButton *n=[NSButton buttonWithTitle:titre target:self action:@selector(choisir:)];
    n.bordered=NO;n.wantsLayer=YES;n.layer.cornerRadius=16;n.layer.cornerCurve=kCACornerCurveContinuous;
    n.layer.backgroundColor=(premier?teinte(1,1,1,.92):teinte(1,1,1,.18)).CGColor;
    n.attributedTitle=[[NSAttributedString alloc] initWithString:titre attributes:@{NSFontAttributeName:[NSFont systemFontOfSize:14 weight:NSFontWeightSemibold],NSForegroundColorAttributeName:premier?teinte(.05,.07,.14,1):NSColor.whiteColor}];
    return n;
}
/* Dessine la goutte telle qu’elle est à cet instant. */
-(void)dessiner{
    // En tombant ou en remontant, elle s’allonge ; en se posant, elle s’aplatit, comme de l’eau.
    CGFloat etire=self.acte==1||self.acte==3?MAX(-7,MIN(12,fabs(chute_.v)*.035)):0;
    CGFloat file=self.acte==5?MIN(34,fabs(cote_.v)*.022):0;   // en glissant, elle s’allonge dans le sens de la course
    CGFloat W=MAX(6,large_.x-etire*.6+file),H=MAX(6,haut_.x+etire-file*.35),rayon=MIN(MIN(W,H)/2,28);
    NSScreen *ecran=NSScreen.mainScreen?:NSScreen.screens.firstObject;NSRect zone=ecran.visibleFrame;
    [CATransaction begin];[CATransaction setDisableActions:YES];
    [self.panneau setFrame:NSMakeRect(NSMidX(zone)-W/2+cote_.x,NSMaxY(zone)-chute_.x-H,W,H) display:YES];
    if(self.vrai)[self.verre setValue:@(rayon) forKey:@"cornerRadius"];
    else{self.verre.layer.cornerRadius=rayon;self.liseret.frame=CGRectMake(0,0,W,H);}
    self.panneau.alphaValue=self.visible;
    W=self.corps.bounds.size.width;H=self.corps.bounds.size.height;
    // La bille est au centre de la goutte, puis glisse à gauche quand elle s’étire.
    CGFloat cy=H<60?H/2:H-30,cx=MIN(30,W/2),e=MIN(1,MIN(W,H)/PILULE);
    self.orbe.frame=NSMakeRect(cx-(PILULE-8)/2,cy-PILULE/2,PILULE-8,PILULE);
    // Le petit format se fait autour du centre de la bille : macOS, lui, part du coin.
    CGPoint a=self.orbe.layer.anchorPoint;self.orbe.layer.sublayerTransform=CATransform3DScale(CATransform3DMakeTranslation((.5-a.x)*(PILULE-8)*(1-e),(.5-a.y)*PILULE*(1-e),0),e,e,1);
    CGFloat y=self.grand?H-14-15:H-PILULE/2-9,l=self.texteL;
    self.haut.frame=NSMakeRect(TEXTE,y,self.titreL,self.grand?15:19);
    self.bas.frame=NSMakeRect(TEXTE,y-self.texteH-3,l,self.texteH);
    self.ondes.frame=NSMakeRect(W-34-14,cy-PILULE/2,34,PILULE);
    for(NSView *v in @[self.haut,self.bas,self.ondes])v.alphaValue=self.contenu;
    for(NSButton *b in self.touches)b.alphaValue=self.contenu;
    [CATransaction commit];
}
-(void)battre{
    NSTimeInterval t=NSProcessInfo.processInfo.systemUptime;CGFloat dt=MIN(.05,t-self.dernier);self.dernier=t;
    NSTimeInterval age=t-self.depuis;
    if(self.acte==1&&age>.34){   // la goutte est tombée : elle s’ouvre et devient la pilule
        self.acte=0;large_.but=self.finL;haut_.but=self.finH;chute_.but=8;
    }else if(self.acte==2&&age>.2){   // redevenue ronde : elle remonte dans l’encoche
        self.acte=3;self.depuis=t;large_.but=haut_.but=12;chute_.but=-14;
    }else if(self.acte==4&&age>.2){   // ronde : elle file à droite, un peu plus bas
        self.acte=5;self.depuis=t;cote_.but=[self droite];chute_.but=BAS;
    }else if(self.acte==5&&(age>1.2||(age>.3&&fabs(cote_.but-cote_.x)<6))){   // arrivée : elle s’étire vers le haut, comme au réveil
        self.acte=6;self.depuis=t;large_.but=34;haut_.but=220;
    }else if(self.acte==6&&age>.5){   // puis en largeur
        self.acte=7;self.depuis=t;large_.but=330;haut_.but=34;
    }else if(self.acte==7&&age>.42){   // et elle s’ouvre : le travail apparaît à ce moment-là
        self.acte=0;large_.but=self.finL;haut_.but=self.finH;[self ouvrir];
    }
    BOOL naissance=self.acte==1;
    for(int i=0;i<4;i++){
        avancer(&cote_,150,21,dt/4);
        avancer(&chute_,naissance?330:260,naissance?19:26,dt/4);
        avancer(&large_,280,naissance?22:23,dt/4);avancer(&haut_,280,naissance?22:25,dt/4);
    }
    CGFloat vu=self.acte==3?0:1,mots=self.acte==0&&large_.x>self.finL*.9?1:0;
    self.visible+=(vu-self.visible)*MIN(1,dt*(self.acte==3?16:22));
    self.contenu+=(mots-self.contenu)*MIN(1,dt*(mots?14:30));
    if(self.acte==3&&(self.visible<.03||age>.5)){[self arreter];[self.panneau orderOut:nil];self.humeur=nil;[self recentrer];return;}
    if(self.acte==0&&pose(cote_)&&pose(large_)&&pose(haut_)&&pose(chute_)&&self.contenu>.99&&self.visible>.99){
        [self arreter];[self figer];return;
    }
    [self dessiner];
}
-(void)arreter{[self.horloge invalidate];self.horloge=nil;}
-(void)figer{
    self.acte=0;cote_.x=cote_.but=self.aDroite?[self droite]:0;cote_.v=0;large_.x=large_.but=self.finL;haut_.x=haut_.but=self.finH;chute_.x=chute_.but=self.aDroite?BAS:8;large_.v=haut_.v=chute_.v=0;
    self.visible=self.contenu=1;[self dessiner];[self.panneau invalidateShadow];
}
-(void)animer{
    if(self.horloge)return;
    self.dernier=NSProcessInfo.processInfo.systemUptime;
    self.horloge=[NSTimer timerWithTimeInterval:1/60.0 target:self selector:@selector(battre) userInfo:nil repeats:YES];
    [NSRunLoop.mainRunLoop addTimer:self.horloge forMode:NSRunLoopCommonModes];
}
/* Le milieu de la goutte ouverte, quand elle est rangée à droite de l’écran. */
-(CGFloat)droite{NSRect z=(NSScreen.mainScreen?:NSScreen.screens.firstObject).visibleFrame;return MAX(0,NSWidth(z)/2-MAX(self.finL,330)/2-24);}
-(void)ouvrir{void (^f)(void)=self.ouvre;self.ouvre=nil;if(f)f();}
-(void)recentrer{self.aDroite=NO;cote_=(Ressort){0,0,0};}
-(void)titre:(NSString *)titre texte:(NSString *)texte boutons:(NSArray *)boutons{
    self.ouvre=nil;self.aDroite=NO;   // une nouvelle parole passe devant : rien ne s’ouvre dans son dos
    [self remplir:titre texte:texte boutons:boutons];
    BOOL neuve=!self.panneau.visible;
    if(calme()){[self arreter];[self figer];[self.panneau orderFrontRegardless];return;}
    if(neuve){   // une petite goutte sort de l’encoche, tombe, rebondit, puis s’ouvre
        self.acte=1;self.depuis=NSProcessInfo.processInfo.systemUptime;self.visible=self.contenu=0;[self recentrer];
        large_=haut_=(Ressort){12,0,PILULE};chute_=(Ressort){-14,0,16};
    }else if(self.acte!=1){self.acte=0;large_.but=self.finL;haut_.but=self.finH;chute_.but=8;cote_.but=0;}
    [self dessiner];[self.panneau orderFrontRegardless];[self animer];
}
-(void)montrer:(NSString *)titre texte:(NSString *)texte ouvre:(void (^)(void))ouvre{
    if(!self.panneau.visible||calme()){   // sans animation : elle est à droite, et le travail s’ouvre
        [self titre:titre texte:texte boutons:nil];self.aDroite=YES;[self arreter];[self figer];if(ouvre)ouvre();return;
    }
    [self remplir:titre texte:texte boutons:nil];
    self.ouvre=ouvre;self.aDroite=YES;self.contenu=0;self.acte=4;self.depuis=NSProcessInfo.processInfo.systemUptime;
    large_.but=haut_.but=PILULE;[self animer];
}
/* Les mots de la bulle, et la place qu’il leur faut. */
-(void)remplir:(NSString *)titre texte:(NSString *)texte boutons:(NSArray *)boutons{
    BOOL c=boutons.count>0;
    if(!self.panneau)[self construire];
    self.ticket++;titre=titre?:@"";texte=texte?:@"";
    BOOL ecoute=[titre hasPrefix:@"Je t’écoute"],pense=[titre hasPrefix:@"Je réfléchis"]||[titre hasPrefix:@"Je m’en occupe"];
    // Quand il y a du texte, le titre devient une petite ligne discrète au-dessus.
    BOOL grand=texte.length>0||c;self.grand=grand;
    self.haut.font=[NSFont systemFontOfSize:grand?12:15 weight:NSFontWeightSemibold];
    self.haut.textColor=teinte(1,1,1,grand?.68:1);
    self.haut.stringValue=titre;self.bas.stringValue=texte;self.bas.hidden=!texte.length;self.ondes.hidden=!ecoute;
    CGFloat droite=ecoute?52:26,l=LARGE-TEXTE-droite;
    CGFloat nt=ceil([self.haut.cell cellSizeForBounds:NSMakeRect(0,0,10000,20)].width)+4,h=0,nb=0;
    if(texte.length){
        NSSize s=[self.bas.cell cellSizeForBounds:NSMakeRect(0,0,l,10000)];
        h=MIN(140,ceil(s.height));nb=ceil(s.width)+4;
    }
    for(NSButton *x in self.touches)[x removeFromSuperview];
    [self.touches removeAllObjects];
    NSMutableArray *mots=[NSMutableArray new];CGFloat gauche=TEXTE;
    for(NSArray *x in boutons){
        NSButton *n=[self pastille:x[0] premier:!mots.count];
        n.tag=(NSInteger)mots.count;[mots addObject:x[1]];
        CGFloat w=MAX(84,n.attributedTitle.size.width+34);
        n.frame=NSMakeRect(gauche,14,w,32);gauche+=w+8;
        [self.corps addSubview:n];[self.touches addObject:n];
    }
    self.mots=mots;
    // La goutte prend juste la place qu’il lui faut.
    self.titreL=MIN(nt,l);self.texteL=l;self.texteH=h;
    self.finL=MIN(LARGE,TEXTE+droite+MAX(MAX(MIN(nt,l),MIN(nb,l)),c?gauche-TEXTE:0));
    self.finH=grand?MAX(PILULE+8,14+15+(h?h+3:0)+(c?44:0)+14):PILULE;
    [self vivre:ecoute?@"ecoute":pense?@"pense":@"parle"];
}
-(void)niveau:(float)n{
    if(!self.panneau.visible||![self.humeur isEqual:@"ecoute"])return;
    // Monte vite, redescend doucement : la bille suit la voix sans trembler.
    CGFloat v=MIN(1,n*14);self.doux=v>self.doux?v*.7+self.doux*.3:self.doux*.82;
    if(calme())return;
    static const CGFloat forme[5]={.45,.8,1,.7,.5};
    [CATransaction begin];[CATransaction setAnimationDuration:.12];
    self.halo.transform=CATransform3DMakeScale(.9+self.doux*.7,.9+self.doux*.7,1);
    self.bille.transform=CATransform3DMakeScale(1+self.doux*.16,1+self.doux*.16,1);
    for(int i=0;i<5;i++)((CALayer *)self.barres[i]).bounds=CGRectMake(0,0,3,5+20*self.doux*forme[i]*(.75+arc4random_uniform(50)/100.0));
    [CATransaction commit];
}
/* Le chemin inverse : les mots s’effacent, elle redevient une goutte et remonte dans l’encoche. */
-(void)fermerDans:(NSTimeInterval)delai{
    NSUInteger t=++self.ticket;
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,(int64_t)(delai*NSEC_PER_SEC)),dispatch_get_main_queue(),^{
        if(t!=self.ticket||!self.panneau.visible)return;
        self.ouvre=nil;
        if(calme()){[self arreter];[self.panneau orderOut:nil];self.humeur=nil;[self recentrer];return;}
        self.acte=2;self.depuis=NSProcessInfo.processInfo.systemUptime;
        large_.but=haut_.but=PILULE;chute_.but=self.aDroite?BAS:10;[self animer];
    });
}
@end

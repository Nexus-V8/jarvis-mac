/* Petit outil pour Tests/montrer.test.cjs : il fait vivre la vraie Sources/Bulle.m, sans l'application et sans rien montrer à l'écran.
   bulle-harness montre | coupe | ferme | calme [dossier pour des images]   → une ligne par image : temps x y largeur hauteur visible ouvertures, puis le centre de la bille */
#import "Jarvis.h"
#import <objc/runtime.h>
static BOOL la=NO,immobile=NO;static int ouvertures=0;
static void montre(id s,SEL c){la=YES;}
static void cache(id s,SEL c,id x){la=NO;}
static BOOL visible(id s,SEL c){return la;}
static BOOL reduit(id s,SEL c){return immobile;}
static void remplacer(Class k,SEL s,IMP f){Method m=class_getInstanceMethod(k,s);if(!class_addMethod(k,s,f,method_getTypeEncoding(m)))method_setImplementation(class_getInstanceMethod(k,s),f);}
static void attendre(double s){NSDate *d=[NSDate dateWithTimeIntervalSinceNow:s];while(d.timeIntervalSinceNow>0)[NSRunLoop.mainRunLoop runUntilDate:[NSDate dateWithTimeIntervalSinceNow:.005]];}
/* On coupe à un moment précis de l'animation, pas après un temps : le résultat ne dépend pas de la vitesse du Mac. */
static void jusqua(Bulle *b,int acte){for(int i=0;i<2000&&[[b valueForKey:@"acte"] intValue]!=acte;i++)attendre(.005);}
int main(int argc,char **argv){
    @autoreleasepool{
        if(argc<2){fputs("usage : bulle-harness montre|coupe|ferme|calme [dossier]\n",stderr);return 2;}
        [NSApplication sharedApplication];if(!NSScreen.screens.count){puts("PAS D'ECRAN");return 0;}
        remplacer(NSPanel.class,@selector(orderFrontRegardless),(IMP)montre);remplacer(NSPanel.class,@selector(orderOut:),(IMP)cache);remplacer(NSPanel.class,@selector(isVisible),(IMP)visible);
        NSString *quoi=@(argv[1]);immobile=[quoi isEqual:@"calme"];remplacer(object_getClass(NSWorkspace.sharedWorkspace),@selector(accessibilityDisplayShouldReduceMotion),(IMP)reduit);
        NSRect z=(NSScreen.mainScreen?:NSScreen.screens.firstObject).visibleFrame;printf("ECRAN %.0f %.0f %.0f %.0f\n",NSMinX(z),NSMinY(z),NSWidth(z),NSHeight(z));
        Bulle *b=[Bulle new];NSString *images=argc>2?@(argv[2]):nil;__block int n=0;double t0=NSProcessInfo.processInfo.systemUptime;
        [NSRunLoop.mainRunLoop addTimer:[NSTimer timerWithTimeInterval:1/60.0 repeats:YES block:^(NSTimer *t){
            NSPanel *p=[b valueForKey:@"panneau"];if(!p)return;NSRect r=p.frame;CALayer *bille=[b valueForKey:@"bille"];CGPoint c=[bille convertPoint:CGPointMake(14,14) toLayer:((NSView *)[b valueForKey:@"corps"]).layer];
            printf("%.3f %.1f %.1f %.1f %.1f %d %d %.1f %.1f\n",NSProcessInfo.processInfo.systemUptime-t0,NSMinX(r),NSMinY(r),NSWidth(r),NSHeight(r),la,ouvertures,c.x,c.y);
            if(images&&la){NSView *v=[b valueForKey:@"corps"];NSBitmapImageRep *i=[v bitmapImageRepForCachingDisplayInRect:v.bounds];[v cacheDisplayInRect:v.bounds toBitmapImageRep:i];[[i representationUsingType:NSBitmapImageFileTypePNG properties:@{}] writeToFile:[images stringByAppendingFormat:@"/%04d.png",n] atomically:YES];}
            n++;
        }] forMode:NSRunLoopCommonModes];
        [b titre:@"C’est prêt" texte:@"Roxane a terminé : Jeu de la fusée. Un petit jeu où tu évites les étoiles. Regarde, je te l’ouvre." boutons:nil];
        attendre(1.4);puts("MONTRER");
        [b montrer:@"Je te l’ouvre" texte:@"Jeu de la fusée" ouvre:^{ouvertures++;puts("OUVRE");}];
        if([quoi isEqual:@"coupe"]){jusqua(b,6);puts("COUPE");[b titre:@"Je t’écoute" texte:@"" boutons:nil];}
        if([quoi isEqual:@"ferme"]){jusqua(b,5);puts("COUPE");[b fermerDans:0];}
        attendre(3);
        if(![quoi isEqual:@"ferme"]){puts("FERMER");[b fermerDans:0];attendre(1.2);}
        puts("ENCORE");[b titre:@"JARVIS" texte:@"Autre chose." boutons:nil];attendre(1.2);puts("FIN");
    }
    return 0;
}

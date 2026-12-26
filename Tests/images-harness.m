/* Petit outil pour Tests/images.test.cjs : il passe par la vraie porte de l'application, [Mains agir:], sans l'application.
   images-harness <page.html> <dossier>  : enregistre les images de la page, puis essaie les gestes voisins. Rien ne s'ouvre à l'écran :
   ce que le Mac aurait ouvert est seulement noté. Le dossier personnel est un faux dossier, donné par le test. */
#import "Jarvis.h"
#import <objc/runtime.h>
static NSMutableArray *ouvert;
static BOOL ouvrir(id s,SEL c,NSURL *u){[ouvert addObject:u.absoluteString];return YES;}
static void montrer(id s,SEL c,NSArray *l){for(NSURL *u in l)[ouvert addObject:[@"Finder " stringByAppendingString:u.lastPathComponent]];}
static NSArray *faire(Mains *m,NSString *k,NSString *a,NSString *b){
    __block NSArray *r=nil;[m agir:@{@"k":k,@"a":a,@"b":b} reponse:^(id v,NSString *e){r=@[v?:@"",e?:@""];}];
    NSDate *fin=[NSDate dateWithTimeIntervalSinceNow:25];while(!r&&fin.timeIntervalSinceNow>0)CFRunLoopRunInMode(kCFRunLoopDefaultMode,.02,YES);
    return r?:@[@"",@"pas de réponse"];
}
int main(int argc,char **argv){
    @autoreleasepool{
        if(argc<3||![NSHomeDirectory() containsString:@"jarvis-images-test"]){fputs("usage : images-harness page.html dossier (avec un faux dossier personnel)\n",stderr);return 2;}
        [NSApplication sharedApplication];[NSApp setActivationPolicy:NSApplicationActivationPolicyProhibited];ouvert=[NSMutableArray new];
        Class w=object_getClass(NSWorkspace.sharedWorkspace);
        class_replaceMethod(w,@selector(openURL:),(IMP)ouvrir,"B@:@");class_replaceMethod(w,@selector(activateFileViewerSelectingURLs:),(IMP)montrer,"v@:@");
        Mains *m=[Mains alloc];[m setValue:[Intendant alloc] forKey:@"intendant"];   // sans init : ni messages, ni agenda, ni minuteur
        NSString *page=[NSString stringWithContentsOfFile:@(argv[1]) encoding:NSUTF8StringEncoding error:NULL],*dos=@(argv[2]);NSMutableDictionary *d=[NSMutableDictionary new];
        NSArray *p=faire(m,@"pagePhoto",page,@"");d[@"photo"]=p;
        NSArray *i=faire(m,@"pageImages",page,@"");d[@"images"]=i;
        NSDictionary *j=[i[0] length]?[NSJSONSerialization JSONObjectWithData:[i[0] dataUsingEncoding:NSUTF8StringEncoding] options:0 error:NULL]:nil;NSString *al=Texte(j[@"id"]);
        NSMutableArray *f=[NSMutableArray new],*points=[NSMutableArray new];
        for(int tour=0;tour<2;tour++)for(NSUInteger n=0;n<[j[@"images"] count];n++)[f addObject:faire(m,@"creationImage",[NSString stringWithFormat:@"Essai %@.png",j[@"images"][n][@"nom"]],[NSString stringWithFormat:@"%@ %lu",al,(unsigned long)n])];
        d[@"fichiers"]=f;
        for(NSArray *x in f){
            NSBitmapImageRep *b=[NSBitmapImageRep imageRepWithData:[NSData dataWithContentsOfFile:[dos stringByAppendingPathComponent:x[0]]]?:NSData.data];NSInteger l=b.pixelsWide,h=b.pixelsHigh;NSMutableArray *c=[NSMutableArray new];
            for(NSValue *v in @[[NSValue valueWithPoint:NSMakePoint(8,8)],[NSValue valueWithPoint:NSMakePoint(l-9,8)],[NSValue valueWithPoint:NSMakePoint(8,h-9)],[NSValue valueWithPoint:NSMakePoint(l-9,h-9)],[NSValue valueWithPoint:NSMakePoint(l/2,h/2)]]){
                NSUInteger px[5]={0};if(l>20)[b getPixel:px atX:(NSInteger)v.pointValue.x y:(NSInteger)v.pointValue.y];[c addObject:[NSString stringWithFormat:@"%c%c%c",px[0]>140?'R':'-',px[1]>140?'V':'-',px[2]>140?'B':'-']];
            }
            [points addObject:@{@"l":@(l),@"h":@(h),@"coins":c}];
        }
        d[@"points"]=points;
        d[@"refus"]=@[faire(m,@"creationImage",@"../dehors.png",[al stringByAppendingString:@" 0"]),faire(m,@"creationImage",@"page.html",[al stringByAppendingString:@" 0"]),faire(m,@"creationImage",@"a.png",[al stringByAppendingString:@" 99"]),faire(m,@"creationImage",@"a.png",@"photo-inconnu 0"),faire(m,@"creationImage",@"a.png",@"")];
        d[@"texte"]=faire(m,@"creation",@"triche.png",@"pas une image");
        d[@"montrer"]=faire(m,@"montrerCreation",[NSString stringWithFormat:@"%@\n../dehors.png\nabsente.png",f.count?f[0][0]:@"x.png"],@"");d[@"rien"]=faire(m,@"montrerCreation",@"absente.png",@"");
        d[@"canva"]=faire(m,@"canvaOuvrir",@"https://pirate.example/",@"https://pirate.example/");d[@"ouvert"]=ouvert;
        d[@"long"]=faire(m,@"ouvrir",[@"" stringByPaddingToLength:1501 withString:@"a" startingAtIndex:0],@"");
        d[@"enorme"]=faire(m,@"pagePhoto",[@"" stringByPaddingToLength:2000001 withString:@"a" startingAtIndex:0],@"");
        faire(m,@"photoOublier",al,@"");d[@"oubliee"]=@([Photographe images:al]==nil);
        d[@"visible"]=@([[NSApp windows] indexOfObjectPassingTest:^BOOL(NSWindow *x,NSUInteger k,BOOL *s){return x.visible;}]!=NSNotFound);
        puts([[NSString alloc] initWithData:[NSJSONSerialization dataWithJSONObject:d options:0 error:NULL] encoding:NSUTF8StringEncoding].UTF8String);
    }
    return 0;
}

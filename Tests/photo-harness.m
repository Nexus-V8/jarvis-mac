/* Petit outil pour Tests/yeux.test.cjs : il appelle le vrai Sources/Photographe.m, sans l'application.
   photo-harness <dossier> <page.html>…  : ouvre chaque page dans la bulle, écrit la réponse et les photos dans le dossier. */
#import "Jarvis.h"
int main(int argc,char **argv){
    @autoreleasepool{
        if(argc<3){fputs("usage : photo-harness dossier page.html…\n",stderr);return 2;}
        [NSApplication sharedApplication];[NSApp setActivationPolicy:NSApplicationActivationPolicyProhibited];
        NSString *dos=@(argv[1]);__block int reste=argc-2;
        for(int i=2;i<argc;i++){
            NSString *f=@(argv[i]),*nom=f.lastPathComponent.stringByDeletingPathExtension,*html=[NSString stringWithContentsOfFile:f encoding:NSUTF8StringEncoding error:NULL];
            [Photographe agir:@"pagePhoto" valeur:html second:@"" reponse:^(id v,NSString *e){
                NSDictionary *j=v?[NSJSONSerialization JSONObjectWithData:[v dataUsingEncoding:NSUTF8StringEncoding] options:0 error:NULL]:@{@"erreur":e?:@"?"};
                NSArray *l=[Photographe images:Texte(j[@"id"])];int n=0;
                for(NSData *d in l)[d writeToFile:[dos stringByAppendingFormat:@"/%@-%d.jpg",nom,++n] atomically:YES];
                [Photographe agir:@"photoOublier" valeur:Texte(j[@"id"]) second:@"" reponse:^(id x,NSString *y){}];
                NSMutableDictionary *r=[j mutableCopy];r[@"photos"]=@(n);r[@"oubliee"]=@([Photographe images:Texte(j[@"id"])]==nil);r[@"visible"]=@([NSApp windows].count>0&&[[NSApp windows] indexOfObjectPassingTest:^BOOL(NSWindow *w,NSUInteger k,BOOL *s){return w.visible;}]!=NSNotFound);
                [[NSJSONSerialization dataWithJSONObject:r options:0 error:NULL] writeToFile:[dos stringByAppendingFormat:@"/%@.json",nom] atomically:YES];reste--;
            }];
        }
        NSDate *limite=[NSDate dateWithTimeIntervalSinceNow:55];
        while(reste>0&&[limite timeIntervalSinceNow]>0)CFRunLoopRunInMode(kCFRunLoopDefaultMode,0.05,YES);
        return reste?3:0;
    }
}

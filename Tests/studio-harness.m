/* Petit outil pour Tests/studio.test.cjs : il appelle les vrais Sources/Studio.m et Sources/Atelier.m, sans l'application.
   studio-harness <racine des ateliers> <dossier Cerveau> <Blender.app ou -> <action> <projet> <json>
   Il écrit la réponse ; s'il y a des photos, il les enregistre dans <racine>/vue-N.jpg pour qu'on puisse les regarder. */
#import "Jarvis.h"
int main(int argc,char **argv){
    @autoreleasepool{
        if(argc<7){fputs("usage : studio-harness racine cerveau blender action projet json\n",stderr);return 2;}
        [Atelier racine:@(argv[1]) modele:@"/dev/null"];[Studio blender:strcmp(argv[3],"-")?@(argv[3]):nil sources:@(argv[2])];
        NSString *k=@(argv[4]);__block BOOL fini=NO;__block int code=1;
        Reponse r=^(id v,NSString *e){
            if(e)printf("ERREUR %s\n",e.UTF8String);else{printf("%s\n",[v description].UTF8String);code=0;}
            NSDictionary *j=e?nil:[NSJSONSerialization JSONObjectWithData:[[v description] dataUsingEncoding:NSUTF8StringEncoding] options:0 error:NULL];int n=0;
            if([j isKindOfClass:NSDictionary.class])for(NSData *x in [Photographe images:Texte(j[@"id"])])[x writeToFile:[@(argv[1]) stringByAppendingFormat:@"/vue-%d.jpg",++n] atomically:YES];
            fini=YES;
        };
        if([[Atelier actions] containsObject:k])[Atelier agir:k valeur:@(argv[5]) second:@(argv[6]) reponse:r];else [Studio agir:k valeur:@(argv[5]) second:@(argv[6]) reponse:r];
        while(!fini)CFRunLoopRunInMode(kCFRunLoopDefaultMode,0.05,YES);
        return code;
    }
}

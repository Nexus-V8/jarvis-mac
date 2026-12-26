/* Petit outil pour Tests/atelier.test.cjs : il appelle le vrai Sources/Atelier.m, sans l'application.
   atelier-harness <dossier des ateliers> <modèle de bulle> <action> <projet> <fichier JSON>
   action « profil » : affiche le profil de la bulle pour {projet, python, outils} (ou NIL si un chemin est refusé). */
#import "Jarvis.h"
int main(int argc,char **argv){
    @autoreleasepool{
        if(argc<6){fputs("usage : atelier-harness dossier modele action projet fichier-json\n",stderr);return 2;}
        [Atelier racine:@(argv[1]) modele:@(argv[2])];
        NSString *json=[NSString stringWithContentsOfFile:@(argv[5]) encoding:NSUTF8StringEncoding error:NULL]?:@"";
        if(!strcmp(argv[3],"profil")){
            NSDictionary *c=[NSJSONSerialization JSONObjectWithData:[json dataUsingEncoding:NSUTF8StringEncoding] options:0 error:NULL];
            NSString *m=[NSString stringWithContentsOfFile:@(argv[2]) encoding:NSUTF8StringEncoding error:NULL];
            NSString *p=[c isKindOfClass:NSDictionary.class]?[Atelier profil:m projet:Texte(c[@"projet"]) python:Texte(c[@"python"]) outils:Texte(c[@"outils"])]:nil;
            printf("%s\n",p?p.UTF8String:"NIL");return 0;
        }
        __block BOOL fini=NO;__block int code=1;
        [Atelier agir:@(argv[3]) valeur:@(argv[4]) second:json reponse:^(id v,NSString *e){
            if(e){printf("ERREUR %s\n",e.UTF8String);code=1;}else{printf("%s\n",[[v description] UTF8String]);code=0;}
            fini=YES;
        }];
        while(!fini)CFRunLoopRunInMode(kCFRunLoopDefaultMode,0.05,YES);
        return code;
    }
}

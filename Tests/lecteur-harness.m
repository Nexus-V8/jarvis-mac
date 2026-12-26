/* Petit outil pour Tests/recherche.test.cjs : il appelle le vrai Sources/Lecteur.m, sans l'application.
   lecteur-harness essai <url> [delai]   : lit une page (localhost et certificat de test acceptés)
   lecteur-harness vrai  <url> [delai]   : lit une page avec les vraies règles (aucun site de test n'est joint : seuls les refus sont essayés)
   lecteur-harness ip <adresse>          : OUI si l'adresse est publique, NON sinon
   lecteur-harness adresse <url>         : OUI si la forme de l'adresse est acceptée (sans aucun réseau), NON sinon */
#import "Jarvis.h"
int main(int argc,char **argv){
    @autoreleasepool{
        if(argc<3){fputs("usage : lecteur-harness essai|vrai|ip valeur [delai]\n",stderr);return 2;}
        if(!strcmp(argv[1],"adresse")){[Lecteur modeEssai:NO];printf("%s\n",[Lecteur adresseAcceptee:@(argv[2])]?"OUI":"NON");return 0;}
        if(!strcmp(argv[1],"ip")){printf("%s\n",[Lecteur ipPublique:@(argv[2])]?"OUI":"NON");return 0;}
        [Lecteur modeEssai:!strcmp(argv[1],"essai")];
        NSString *b=argc>3?[NSString stringWithFormat:@"{\"delai\":%s}",argv[3]]:@"";
        __block BOOL fini=NO;__block int code=1;
        [Lecteur agir:@"pageLire" valeur:@(argv[2]) second:b reponse:^(id v,NSString *e){
            if(e){printf("ERREUR %s\n",e.UTF8String);code=1;}
            else{NSData *d=[NSJSONSerialization dataWithJSONObject:v options:0 error:NULL];printf("%s\n",[[NSString alloc] initWithData:d encoding:NSUTF8StringEncoding].UTF8String);code=0;}
            fini=YES;
        }];
        NSDate *limite=[NSDate dateWithTimeIntervalSinceNow:40];
        while(!fini&&[limite timeIntervalSinceNow]>0)CFRunLoopRunInMode(kCFRunLoopDefaultMode,0.05,YES);
        if(!fini){puts("ERREUR pas de réponse");return 3;}
        return code;
    }
}

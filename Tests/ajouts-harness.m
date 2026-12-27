/* Petit outil pour Tests/ajouts.test.cjs : il appelle le vrai Sources/Ajouts.m, sans l'application et sans le Trousseau.
   ajouts-harness skill <chemin>                       : lit un skill, rend {fichier, contenu}
   ajouts-harness adresse <url>                        : OUI si l'adresse convient, sinon la raison
   ajouts-harness liste|appel <url> <json> [clé] [url] : parle à un connecteur ; la clé d'essai est rangée pour cette deuxième adresse */
#import "Jarvis.h"
@implementation Coffre   // un faux Trousseau, seulement en mémoire
static NSMutableDictionary *cles;
+(NSString *)lire:(NSString *)nom{return cles[nom]?:@"";}
+(BOOL)garder:(NSString *)v nom:(NSString *)nom{if(!cles)cles=[NSMutableDictionary new];cles[nom]=v;return YES;}
+(void)oublier:(NSString *)nom{[cles removeObjectForKey:nom];}
@end
int main(int argc,char **argv){
    @autoreleasepool{
        if(argc<3){fputs("usage : ajouts-harness skill|adresse|liste|appel valeur [json] [clé]\n",stderr);return 2;}
        NSString *k=@(argv[1]),*a=@(argv[2]),*b=argc>3?@(argv[3]):@"{}";
        if([k isEqual:@"skill"]){
            NSString *e=nil;NSDictionary *s=[Ajouts skillDans:[NSURL fileURLWithPath:a] erreur:&e];
            if(!s){printf("ERREUR %s\n",e.UTF8String);return 1;}
            printf("%s\n",[[NSString alloc] initWithData:[NSJSONSerialization dataWithJSONObject:s options:0 error:NULL] encoding:NSUTF8StringEncoding].UTF8String);return 0;
        }
        if([k isEqual:@"adresse"]){NSString *e=[Ajouts verifier:a];printf("%s\n",e?e.UTF8String:"OUI");return 0;}
        if(argc>5&&![Ajouts garderCle:@(argv[4]) pour:@"essai1" adresse:@(argv[5])]){puts("ERREUR clé refusée");return 1;}
        __block BOOL fini=NO;__block int code=1;
        [Ajouts agir:[k isEqual:@"liste"]?@"connecteurListe":@"connecteurAppel" valeur:a second:b reponse:^(id v,NSString *e){
            printf("%s%s\n",e?"ERREUR ":"",[e?:v UTF8String]);code=e?1:0;fini=YES;
        }];
        NSDate *limite=[NSDate dateWithTimeIntervalSinceNow:130];
        while(!fini&&[limite timeIntervalSinceNow]>0)CFRunLoopRunInMode(kCFRunLoopDefaultMode,0.05,YES);
        if(!fini){puts("ERREUR pas de réponse");return 3;}
        return code;
    }
}

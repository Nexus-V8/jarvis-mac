/* Petit outil pour Tests/parole.test.cjs : le vrai Sources/Esprit.m, avec de faux réglages et de faux programmes Claude et ChatGPT
   (des scripts dans un dossier jetable, voir CFFIXED_USER_HOME). Aucune IA n'est appelée, rien ne sort du Mac.
   esprit-harness <réglages json> <demande json> : écrit {valeur, erreur, flux, niveaux} en JSON.
   Avec {"compteur":true}, il lit seulement le compteur de ChatGPT, sans rien demander à une IA. */
#import "Jarvis.h"
static NSDictionary *mis;
@implementation Reglages
+(NSDictionary *)tout{return mis;}
+(id)lire:(NSString *)c{return mis[c]?:@"";}
+(BOOL)oui:(NSString *)c{return [mis[c] boolValue];}
+(double)nombre:(NSString *)c{return [mis[c] doubleValue];}
+(BOOL)regler:(NSString *)c valeur:(id)v{return NO;}
@end
@implementation Coffre
+(NSString *)lire:(NSString *)n{return @"";}
+(BOOL)garder:(NSString *)v nom:(NSString *)n{return NO;}
+(void)oublier:(NSString *)n{}
@end
#pragma clang diagnostic ignored "-Wincomplete-implementation"
#pragma clang diagnostic ignored "-Wobjc-property-implementation"
@implementation Mains
+(NSURL *)application:(NSString *)n{return nil;}
@end
@implementation Videaste
+(NSArray *)images:(NSString *)i{return nil;}
@end
@implementation Photographe
+(NSArray *)images:(NSString *)i{return [i isEqual:@"photo-essai"]?@[[@"PHOTO-UNE" dataUsingEncoding:NSUTF8StringEncoding],[@"PHOTO-DEUX" dataUsingEncoding:NSUTF8StringEncoding]]:nil;}
@end
int main(int argc,char **argv){
    @autoreleasepool{
        if(argc<3)return 2;
        id (^j)(char *)=^id(char *s){return [NSJSONSerialization JSONObjectWithData:[@(s) dataUsingEncoding:NSUTF8StringEncoding] options:0 error:NULL];};
        mis=j(argv[1]);NSDictionary *d=j(argv[2]);
        Esprit *e=[Esprit new];__block NSUInteger flux=0;e.flux=^(NSString *t){flux++;};
        [Esprit relais:^(BOOL ok){
            if([d[@"compteur"] boolValue]){
                void (^dire)(void)=^{puts([[NSString alloc] initWithData:[NSJSONSerialization dataWithJSONObject:@{@"niveaux":[Esprit niveaux]} options:0 error:NULL] encoding:NSUTF8StringEncoding].UTF8String);fflush(stdout);exit(0);};
                [Esprit lireNiveauGPT:300 fin:dire];[Esprit lireNiveauGPT:300 fin:dire];   // la deuxième demande ne relance rien
                dispatch_after(dispatch_time(DISPATCH_TIME_NOW,3*NSEC_PER_SEC),dispatch_get_main_queue(),dire);return;
            }
            [e penser:d reponse:^(id v,NSString *x){
                NSData *o=[NSJSONSerialization dataWithJSONObject:@{@"valeur":v?:@"",@"erreur":x?:@"",@"flux":@(flux),@"niveaux":[Esprit niveaux]} options:0 error:NULL];
                puts([[NSString alloc] initWithData:o encoding:NSUTF8StringEncoding].UTF8String);fflush(stdout);
                dispatch_after(dispatch_time(DISPATCH_TIME_NOW,400*NSEC_PER_MSEC),dispatch_get_main_queue(),^{exit(0);});   // le temps que le cerveau suivant se prépare
            }];
        }];
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW,15*NSEC_PER_SEC),dispatch_get_main_queue(),^{exit(3);});
        dispatch_main();
    }
}

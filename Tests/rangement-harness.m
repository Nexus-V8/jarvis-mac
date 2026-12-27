/* Petit outil pour Tests/rangement.test.cjs : le vrai rangement de Sources/Intendant.m, dans un dossier jetable.
   rangement-harness ranger|seul|remettre. Il refuse de tourner si le dossier personnel est le vrai. */
#import "../Sources/Intendant.m"
@implementation Mains @end
@implementation Photographe @end
@implementation Reglages @end
NSTask *lancer(NSString *a,NSArray *b,void (^c)(int,NSString *)){return nil;}
NSString *plier(NSString *s){return s;}
int main(int argc,char **argv){
    @autoreleasepool{
        if(argc<2||![NSHomeDirectory() containsString:@"rangement-essai-"]){fputs("dossier d’essai obligatoire\n",stderr);return 2;}
        NSString *q=@(argv[1]);NSUInteger n=[q isEqual:@"remettre"]?remettre():ranger(@"Téléchargements",[q isEqual:@"seul"]?86400:60,[q isEqual:@"seul"]);
        printf("%lu\n",(unsigned long)n);return 0;
    }
}

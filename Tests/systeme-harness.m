/* Petit outil pour Tests/reglages-textes.test.cjs : il appelle le vrai Sources/Systeme.m avec une version de macOS donnée.
   systeme-harness <majeure> <mineure> <correctif> : écrit {nom, phrase} en JSON. Rien n'est ouvert, rien n'est modifié. */
#import "Jarvis.h"
int main(int argc,char **argv){
    @autoreleasepool{
        if(argc<4){fputs("usage : systeme-harness majeure mineure correctif\n",stderr);return 2;}
        NSOperatingSystemVersion v={atol(argv[1]),atol(argv[2]),atol(argv[3])};
        NSDictionary *d=@{@"nom":[Systeme nomAccessibilite:v],@"phrase":[Systeme phraseAccessibilite:v]};
        NSData *j=[NSJSONSerialization dataWithJSONObject:d options:NSJSONWritingSortedKeys error:NULL];
        puts([[NSString alloc] initWithData:j encoding:NSUTF8StringEncoding].UTF8String);
        return 0;
    }
}

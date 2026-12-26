/* Petit outil pour Tests/etatreel.test.cjs : il appelle le vrai Sources/EtatReel.m et Sources/Appairage.m, sans l'application.
   etatreel-harness '<json>' avec {fn, ...}. Il écrit le résultat en JSON. Rien n'est lu, rien n'est installé. */
#import "Jarvis.h"
static NSString *json(id o){NSData *d=[NSJSONSerialization dataWithJSONObject:o options:NSJSONWritingSortedKeys|NSJSONWritingFragmentsAllowed error:NULL];return d?[[NSString alloc] initWithData:d encoding:NSUTF8StringEncoding]:@"null";}
int main(int argc,char **argv){
    @autoreleasepool{
        if(argc<2){fputs("usage : etatreel-harness '<json>'\n",stderr);return 2;}
        NSDictionary *c=[NSJSONSerialization JSONObjectWithData:[@(argv[1]) dataUsingEncoding:NSUTF8StringEncoding] options:0 error:NULL];
        if(![c isKindOfClass:NSDictionary.class]){fputs("json illisible\n",stderr);return 2;}
        NSString *fn=c[@"fn"];
        if([fn isEqual:@"ilYa"])puts(json([EtatReel ilYa:[c[@"s"] doubleValue]]).UTF8String);
        else if([fn isEqual:@"installation"])puts(json([EtatReel installation:c[@"nom"] etape:c[@"etape"] pourcent:[c[@"p"] integerValue]]).UTF8String);
        else if([fn isEqual:@"derniere"])puts(json([EtatReel derniere:c[@"phrase"] ilYa:[c[@"s"] doubleValue]]).UTF8String);
        else if([fn isEqual:@"etat"])puts(json([EtatReel etatInstallation:c[@"nom"] etape:c[@"etape"] pourcent:[c[@"p"] integerValue] derniere:c[@"phrase"] ilYa:[c[@"s"] doubleValue]]).UTF8String);
        else if([fn isEqual:@"faits"])puts(json([EtatReel faits:c[@"installation"] derniere:c[@"derniere"] telephone:c[@"telephone"] minuteurs:[c[@"minuteurs"] unsignedIntegerValue]]).UTF8String);
        else if([fn isEqual:@"attente"]){
            NSTimeZone *z=c[@"tz"]?[NSTimeZone timeZoneWithName:c[@"tz"]]:nil;
            puts(json([Appairage attente:c[@"stock"] maintenant:[NSDate dateWithTimeIntervalSince1970:[c[@"now"] doubleValue]] fuseau:z]).UTF8String);
        }else{fputs("fonction inconnue\n",stderr);return 2;}
        return 0;
    }
}

/* Petit outil pour Tests/appairage.test.cjs : il appelle le vrai Sources/Appairage.m, sans l'application et sans toucher à Messages.
   appairage-harness '<json>' avec {fn, stock, ligne, now (secondes), hasard, tz, res}. Il écrit le résultat en JSON. */
#import "Jarvis.h"
static NSString *json(id o){NSData *d=[NSJSONSerialization dataWithJSONObject:o options:NSJSONWritingSortedKeys|NSJSONWritingFragmentsAllowed error:NULL];return d?[[NSString alloc] initWithData:d encoding:NSUTF8StringEncoding]:@"null";}
int main(int argc,char **argv){
    @autoreleasepool{
        if(argc<2){fputs("usage : appairage-harness '<json>'\n",stderr);return 2;}
        NSDictionary *c=[NSJSONSerialization JSONObjectWithData:[@(argv[1]) dataUsingEncoding:NSUTF8StringEncoding] options:0 error:NULL];
        if(![c isKindOfClass:NSDictionary.class]){fputs("json illisible\n",stderr);return 2;}
        NSString *fn=c[@"fn"];NSDictionary *stock=c[@"stock"];
        NSDate *t=[NSDate dateWithTimeIntervalSince1970:[c[@"now"] doubleValue]];
        NSTimeZone *z=c[@"tz"]?[NSTimeZone timeZoneWithName:c[@"tz"]]:nil;
        if([fn isEqual:@"demander"])puts(json([Appairage demander:stock ligne:[c[@"ligne"] doubleValue] maintenant:t hasard:(unsigned)[c[@"hasard"] unsignedIntValue]]).UTF8String);
        else if([fn isEqual:@"expirer"]){BOOL a=NO;NSDictionary *n=[Appairage expirer:stock maintenant:t annonce:&a];puts(json(@{@"stock":n,@"annonce":@(a)}).UTF8String);}
        else if([fn isEqual:@"termine"])puts(json([Appairage termine:stock resultat:c[@"resultat"]]).UTF8String);
        else if([fn isEqual:@"etat"])puts(json([Appairage etat:stock maintenant:t]).UTF8String);
        else if([fn isEqual:@"nettoyer"])puts(json([Appairage nettoyer:stock]).UTF8String);
        else if([fn isEqual:@"texte"])puts(json([Appairage texte:stock maintenant:t fuseau:z]).UTF8String);
        else if([fn isEqual:@"phrase"])puts(json([Appairage phrase:c[@"res"] fuseau:z]).UTF8String);
        else if([fn isEqual:@"dire"])puts(json([Appairage dire:c[@"code"]]).UTF8String);
        else{fputs("fonction inconnue\n",stderr);return 2;}
        return 0;
    }
}

/* Le code qui relie l'iPhone : quatre chiffres, valables dix minutes, qui survivent à un redémarrage de JARVIS.
   Ce fichier ne lit aucun message et n'écrit rien sur le disque : il décide seulement, à partir d'un petit dossier (le « stock »)
   et de l'heure qu'on lui donne. Messagerie.m garde le stock dans les préférences et fait le reste.
   Le stock : {code, apres (le numéro de ligne de Messages avant le code), fin (heure d'expiration), resultat (expire|refuse), annonce}. */
#import "Jarvis.h"

static const NSTimeInterval DUREE=600;

/* Un stock relu sur le disque n'est jamais cru sur parole : un code sans heure ni repère ne vaut rien. */
static NSDictionary *propre(NSDictionary *s){
    if(![s isKindOfClass:NSDictionary.class])return @{};
    NSMutableDictionary *o=[NSMutableDictionary new];
    id c=s[@"code"];
    if([c isKindOfClass:NSString.class]&&[c rangeOfString:@"\\A[0-9]{4}\\z" options:NSRegularExpressionSearch].location!=NSNotFound)o[@"code"]=c;
    for(NSString *k in @[@"apres",@"fin"]){id v=s[k];if([v isKindOfClass:NSNumber.class]&&isfinite([v doubleValue])&&[v doubleValue]>=0)o[k]=v;}
    id r=s[@"resultat"];if([r isKindOfClass:NSString.class]&&[@[@"expire",@"refuse"] containsObject:r])o[@"resultat"]=r;
    if([s[@"annonce"] isKindOfClass:NSNumber.class])o[@"annonce"]=@([s[@"annonce"] boolValue]);
    if(o[@"code"]&&!(o[@"fin"]&&o[@"apres"]))[o removeObjectForKey:@"code"];
    return o;
}
static NSString *heure(NSNumber *epoch,NSTimeZone *z){
    NSDateFormatter *f=[NSDateFormatter new];f.locale=[NSLocale localeWithLocaleIdentifier:@"en_US_POSIX"];f.timeZone=z?:NSTimeZone.localTimeZone;f.dateFormat=@"H 'h' mm";
    return [f stringFromDate:[NSDate dateWithTimeIntervalSince1970:epoch.doubleValue]];
}
@implementation Appairage
+(NSDictionary *)nettoyer:(NSDictionary *)s{return propre(s);}
/* attente : un code valable. expire : un code dont l'heure est passée. Rien : pas de code. */
+(NSString *)etat:(NSDictionary *)s maintenant:(NSDate *)t{
    s=propre(s);if(!s[@"code"])return @"";
    return [s[@"fin"] doubleValue]>t.timeIntervalSince1970?@"attente":@"expire";
}
/* L’utilisateur redemande. Un code encore valable est repris tel quel, avec son repère d'origine : s'il l'a déjà envoyé, il compte encore. */
+(NSDictionary *)demander:(NSDictionary *)s ligne:(double)l maintenant:(NSDate *)t hasard:(unsigned)h{
    s=propre(s);
    if([[self etat:s maintenant:t] isEqual:@"attente"])return @{@"stock":s,@"repris":@YES,@"reste":@([s[@"fin"] doubleValue]-t.timeIntervalSince1970)};
    NSDictionary *n=@{@"code":[NSString stringWithFormat:@"%u",1000+h%9000],@"apres":@(l),@"fin":@(t.timeIntervalSince1970+DUREE)};
    return @{@"stock":n,@"repris":@NO,@"reste":@(DUREE)};
}
/* Le code est périmé : il disparaît, le résultat « expiré » reste écrit, et l’utilisateur doit en être prévenu UNE seule fois. */
+(NSDictionary *)expirer:(NSDictionary *)s maintenant:(NSDate *)t annonce:(BOOL *)annonce{
    s=propre(s);if(annonce)*annonce=NO;
    if(![[self etat:s maintenant:t] isEqual:@"expire"])return s;
    if(annonce)*annonce=YES;
    return @{@"fin":s[@"fin"],@"resultat":@"expire",@"annonce":@YES};
}
/* Fini : relié (resultat vide, plus rien à afficher) ou refusé par l’utilisateur. */
+(NSDictionary *)termine:(NSDictionary *)s resultat:(NSString *)r{
    s=propre(s);NSMutableDictionary *n=[NSMutableDictionary new];
    if([r isEqual:@"refuse"]||[r isEqual:@"expire"]){n[@"resultat"]=r;if(s[@"fin"])n[@"fin"]=s[@"fin"];}
    return n;
}
+(NSString *)dire:(NSString *)code{
    NSMutableArray *l=[NSMutableArray new];for(NSUInteger i=0;i<code.length;i++)[l addObject:[code substringWithRange:NSMakeRange(i,1)]];
    return [l componentsJoinedByString:@", "];
}
/* La phrase dite à voix haute quand l’utilisateur demande à relier son iPhone. */
+(NSString *)phrase:(NSDictionary *)res fuseau:(NSTimeZone *)z{
    NSDictionary *s=propre(res[@"stock"]);NSString *c=s[@"code"];if(!c)return @"";
    if([res[@"repris"] boolValue]){
        long min=MAX(1,(long)ceil([res[@"reste"] doubleValue]/60));
        return [NSString stringWithFormat:@"Ton code est toujours %@. Envoie juste ces quatre chiffres à ton propre numéro, avant %@. Il reste %ld minute%@.",[self dire:c],heure(s[@"fin"],z),min,min>1?@"s":@""];
    }
    return [NSString stringWithFormat:@"Prends ton iPhone, ouvre Messages, et écris à ton propre numéro. Envoie juste ces quatre chiffres : %@. Il est valable jusqu'à %@, soit dix minutes.",[self dire:c],heure(s[@"fin"],z)];
}
/* Ce que les réglages écrivent sous « Relier mon iPhone ». Vide : rien de spécial, l'écran garde son texte habituel. */
+(NSString *)texte:(NSDictionary *)s maintenant:(NSDate *)t fuseau:(NSTimeZone *)z{
    s=propre(s);NSString *e=[self etat:s maintenant:t];
    if([e isEqual:@"attente"]){
        NSString *chiffres=[[self dire:s[@"code"]] stringByReplacingOccurrencesOfString:@", " withString:@" "];
        return [NSString stringWithFormat:@"Code en attente : %@. Envoie ces quatre chiffres à ton propre numéro, avant %@.",chiffres,heure(s[@"fin"],z)];
    }
    if([e isEqual:@"expire"]||[s[@"resultat"] isEqual:@"expire"])return [NSString stringWithFormat:@"Le code a expiré à %@. Clique sur « Relier mon iPhone » pour en avoir un nouveau.",s[@"fin"]?heure(s[@"fin"],z):@"l'heure prévue"];
    if([s[@"resultat"] isEqual:@"refuse"])return @"Rien n'a été relié : tu as répondu Non. Clique sur « Relier mon iPhone », puis envoie le code à ton propre numéro.";
    return @"";
}
/* Ce que JARVIS dit qu'il attend, quand l’utilisateur demande « tu faisais quoi ? ». Rien si aucun code n'est valable. */
+(NSString *)attente:(NSDictionary *)s maintenant:(NSDate *)t fuseau:(NSTimeZone *)z{
    s=propre(s);if(![[self etat:s maintenant:t] isEqual:@"attente"])return @"";
    return [NSString stringWithFormat:@"J’attends le code qui relie ton iPhone, jusqu’à %@.",heure(s[@"fin"],z)];
}
@end

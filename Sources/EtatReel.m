/* Dire le VRAI état de ce que fait JARVIS : jamais de mémoire, jamais deviné.
   Ce fichier ne touche à rien : il met en phrases ce que l'installeur, le code de l'iPhone et les minuteurs lui donnent.
   Mains.m rassemble ces faits, Cerveau/etatreel.js en fait la réponse parlée à « tu faisais quoi ? ». */
#import "Jarvis.h"

@implementation EtatReel
/* « à l'instant », « il y a 3 minutes », « il y a 2 heures », « il y a 3 jours ». */
+(NSString *)ilYa:(NSTimeInterval)s{
    if(s<90)return @"à l’instant";
    long m=lround(s/60);
    if(m<60)return [NSString stringWithFormat:@"il y a %ld minute%@",m,m>1?@"s":@""];
    long h=lround(s/3600);
    if(h<48)return [NSString stringWithFormat:@"il y a %ld heure%@",h,h>1?@"s":@""];
    return [NSString stringWithFormat:@"il y a %ld jours",lround(s/86400)];
}
/* Ce qui s'installe MAINTENANT, ou rien. */
+(NSString *)installation:(NSString *)nom etape:(NSString *)etape pourcent:(NSInteger)p{
    if(!nom.length)return @"";
    if([etape isEqual:@"telecharge"])return p>0?[NSString stringWithFormat:@"Je télécharge %@, j’en suis à %ld pour cent.",nom,(long)p]:[NSString stringWithFormat:@"Je télécharge %@.",nom];
    return [NSString stringWithFormat:@"%@ est téléchargé, je finis de l’installer.",nom];
}
/* La dernière installation terminée, dite avec son résultat réel (réussie, refusée, arrêtée), pendant six heures. */
+(NSString *)derniere:(NSString *)phrase ilYa:(NSTimeInterval)s{
    if(!phrase.length||s<0||s>6*3600)return @"";
    return [NSString stringWithFormat:@"Dernière installation, %@ : %@",[self ilYa:s],phrase];
}
/* La réponse à « où en est l'installation ? » : ce qui se passe, ou « rien », mais jamais un oubli de ce qui vient de finir. */
+(NSString *)etatInstallation:(NSString *)nom etape:(NSString *)etape pourcent:(NSInteger)p derniere:(NSString *)phrase ilYa:(NSTimeInterval)s{
    NSString *v=[self installation:nom etape:etape pourcent:p];if(v.length)return v;
    NSString *d=[self derniere:phrase ilYa:s];
    return d.length?[@"Rien ne s’installe en ce moment. " stringByAppendingString:d]:@"Rien ne s’installe en ce moment.";
}
/* Les faits donnés à JARVIS : seulement ce qui existe vraiment. */
+(NSDictionary *)faits:(NSString *)installation derniere:(NSString *)derniere telephone:(NSString *)telephone minuteurs:(NSUInteger)minuteurs{
    NSMutableDictionary *d=[NSMutableDictionary new];
    if(installation.length)d[@"installation"]=installation;
    if(derniere.length)d[@"derniere"]=derniere;
    if(telephone.length)d[@"telephone"]=telephone;
    if(minuteurs)d[@"minuteurs"]=@(minuteurs);
    return d;
}
@end

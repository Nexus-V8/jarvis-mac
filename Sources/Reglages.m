#import "Jarvis.h"
#import <Security/Security.h>
@implementation Reglages
+(NSDictionary *)base{
    return @{@"prenom":@"",@"prenomPasse":@NO,@"region":@"",@"ecoute":@YES,@"variantes":@"",@"accueil":@"voix",@"phrase":@"",@"patience":@1.8,@"couper":@"parler",
             @"claque":@"ecouter",@"claquePhrase":@"Allume la lumière",@"sensMicro":@0.5,@"sensClaque":@0.5,
             @"voix":@"",@"debit":@0.5,@"parler":@YES,@"suite":@YES,@"verrouille":@YES,@"clavier":@YES,
             @"cerveau":@"ollama",@"compteClaude":@NO,@"force":@"fort",@"questions":@"opus",@"modele":@"",@"modeleClaude":@"claude-haiku-5-5",@"adresseMaison":@"",@"appareils":@[],@"premiere":@YES,@"voixIAvue":@NO,
             @"equipe":@YES,@"equipeNuit":@YES,@"equipeBudget":@"normal",@"agentAgenda":@YES,@"agentCodeur":@YES,@"agentCreateur":@YES,@"agentChercheur":@YES,@"veilleMails":@YES,@"veilleMessages":@YES,@"mailsSeul":@NO,@"matin":@YES,@"agentChineur":@YES,@"chineurQuoi":@"consoles, manettes, jeux vidéo, petite électronique",@"chineurPrix":@200,@"telephone":@YES,@"imprimante":@"",@"iphone":@YES,@"iphoneChat":@"",@"relais":@YES,@"petit":@NO,@"tempsLibre":@YES,@"tempsWeb":@YES,@"montrerFini":@YES,@"soir":@YES,@"aideCode":@NO,@"modelePetit":@"",@"veilleFichiers":@YES,@"veilleProblemes":@YES,@"regard":@NO,@"rythme":@"normal",@"ignorees":@"Messages, Mail, WhatsApp, Signal, Telegram, FaceTime"};
}
+(NSDictionary *)tout{
    NSMutableDictionary *d=[[self base] mutableCopy];
    NSDictionary *mis=[NSUserDefaults.standardUserDefaults dictionaryForKey:@"reglages"];
    for(NSString *k in d.allKeys)if([self valide:mis[k] cle:k])d[k]=mis[k];
    return d;
}
+(id)lire:(NSString *)cle{return [self tout][cle];}
+(BOOL)oui:(NSString *)cle{return [[self lire:cle] boolValue];}
+(double)nombre:(NSString *)cle{return [[self lire:cle] doubleValue];}
+(BOOL)valide:(id)v cle:(NSString *)cle{
    id modele=[self base][cle];
    if(!v||!modele)return NO;
    if([modele isKindOfClass:NSString.class]){
        if(![v isKindOfClass:NSString.class]||[v length]>300)return NO;
        NSDictionary *choix=@{@"couper":@[@"parler",@"mot",@"non"],@"accueil":@[@"voix",@"son",@"rien"],@"claque":@[@"ecouter",@"commande",@"rien"],@"equipeBudget":@[@"doux",@"normal",@"fort"],@"rythme":@[@"rare",@"normal",@"souvent"],@"force":@[@"fort",@"econome"],@"questions":@[@"sonnet",@"opus"],@"cerveau":@[@"compte",@"chatgpt",@"gemini",@"ollama",@"claude",@"aucun"],
                              @"modeleClaude":@[@"claude-haiku-5-5",@"claude-sonnet-5-6",@"claude-opus-5-6"]};
        if(choix[cle])return [choix[cle] containsObject:v];
        if([cle isEqual:@"imprimante"])return ![v length]||[Imprimante adresse:v];
        if([cle isEqual:@"region"])return ![v length]||[Intendant regions][v]!=nil;
        if([cle isEqual:@"prenom"])   // la même règle que Cerveau/prenom.js : ce texte part dans les consignes, donc un prénom et rien d’autre
            return ![v length]||([v length]<=30&&[v rangeOfString:@"^\\p{L}[\\p{L}'’]*(?:[ -]\\p{L}[\\p{L}'’]*){0,2}$" options:NSRegularExpressionSearch].location==0);
        if([cle isEqual:@"adresseMaison"])return ![v length]||[Maison adresse:v]!=nil;
        return YES;
    }
    if([modele isKindOfClass:NSNumber.class]){
        if(![v isKindOfClass:NSNumber.class])return NO;
        double n=[v doubleValue];
        return [cle isEqual:@"patience"]?(n>=0.6&&n<=4):[cle isEqual:@"chineurPrix"]?(n>=10&&n<=5000):(n>=0&&n<=1);
    }
    if(![v isKindOfClass:NSArray.class]||[v count]>60)return NO;
    for(id x in v){
        if(![x isKindOfClass:NSDictionary.class])return NO;
        NSUInteger p=Texte(x[@"phrase"]).length,r=Texte(x[@"raccourci"]).length;
        if(!p||p>120||!r||r>120||![x[@"confirmer"] isKindOfClass:NSNumber.class])return NO;
    }
    return YES;
}
+(BOOL)regler:(NSString *)cle valeur:(id)valeur{
    if(![self valide:valeur cle:cle])return NO;
    NSMutableDictionary *d=[[self tout] mutableCopy];d[cle]=valeur;
    [NSUserDefaults.standardUserDefaults setObject:d forKey:@"reglages"];return YES;
}
@end

@implementation Coffre
+(NSMutableDictionary *)fiche:(NSString *)nom{
    return [@{(__bridge id)kSecClass:(__bridge id)kSecClassGenericPassword,(__bridge id)kSecAttrService:NSBundle.mainBundle.bundleIdentifier?:@"local.jarvis.assistant",(__bridge id)kSecAttrAccount:nom} mutableCopy];
}
+(NSString *)lire:(NSString *)nom{
    NSMutableDictionary *q=[self fiche:nom];
    q[(__bridge id)kSecReturnData]=@YES;
    CFTypeRef r=NULL;
    if(SecItemCopyMatching((__bridge CFDictionaryRef)q,&r)!=errSecSuccess||!r)return @"";
    NSData *d=CFBridgingRelease(r);
    return [[NSString alloc] initWithData:d encoding:NSUTF8StringEncoding]?:@"";
}
+(BOOL)garder:(NSString *)valeur nom:(NSString *)nom{
    [self oublier:nom];
    NSMutableDictionary *q=[self fiche:nom];
    q[(__bridge id)kSecValueData]=[valeur dataUsingEncoding:NSUTF8StringEncoding];
    return SecItemAdd((__bridge CFDictionaryRef)q,NULL)==errSecSuccess;
}
+(void)oublier:(NSString *)nom{SecItemDelete((__bridge CFDictionaryRef)[self fiche:nom]);}
@end

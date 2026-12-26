/* Les noms que macOS donne à ses réglages, selon sa version. Ce fichier ne touche à rien : il ne fait que choisir le bon mot.
   Le réglage qui laisse JARVIS écrire, cliquer et contrôler le Mac (AXIsProcessTrusted) s'appelait « Accessibilité ».
   Depuis macOS 27 il s'appelle « Ignorer les protections du système et des apps » : relevé dans les ressources de macOS 27.3.1
   (Réglages Système, clé ACCESSIBILITY). Son adresse interne, Privacy_Accessibility, n'a pas changé.
   ATTENTION : macOS 27 a AUSSI un autre panneau nommé « Accessibilité » (Privacy_AccessibilityApps), pour les aides d'accessibilité.
   Ce n'est pas celui de JARVIS, et il ne faut jamais l'ouvrir à sa place. */
#import "Jarvis.h"

@implementation Systeme
+(NSString *)nomAccessibilite:(NSOperatingSystemVersion)v{return v.majorVersion>=27?@"Ignorer les protections du système et des apps":@"Accessibilité";}
+(NSString *)nomAccessibilite{return [self nomAccessibilite:NSProcessInfo.processInfo.operatingSystemVersion];}
+(NSString *)phraseAccessibilite:(NSOperatingSystemVersion)v{return [NSString stringWithFormat:@"Réglages Système, Confidentialité et sécurité, « %@ »",[self nomAccessibilite:v]];}
+(NSString *)phraseAccessibilite{return [self phraseAccessibilite:NSProcessInfo.processInfo.operatingSystemVersion];}
@end

#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
#import <ApplicationServices/ApplicationServices.h>
#import <AVFoundation/AVFoundation.h>
#import <Speech/Speech.h>
#import <JavaScriptCore/JavaScriptCore.h>
#import <QuartzCore/QuartzCore.h>

typedef void (^Reponse)(id valeur, NSString *erreur);
static inline NSString *Texte(id x){ return [x isKindOfClass:NSString.class] ? x : @""; }

/* Outils partagés par l’œil et les mains. */
NSRunningApplication *devant(void);
BOOL interdite(NSRunningApplication *a);
BOOL navigateur(NSRunningApplication *a);
BOOL protege(NSRunningApplication *a);    /* page sensible de Réglages Système */
NSTask *lancer(NSString *outil,NSArray *args,void (^fin)(int code,NSString *sortie));   /* outil système, sans shell */
NSString *plier(NSString *s);            /* minuscules, sans accent ni ponctuation */

/* Réglages : un dictionnaire simple dans les préférences de l’application, jamais de clé secrète. */
@interface Reglages : NSObject
+(NSDictionary *)tout;
+(id)lire:(NSString *)cle;
+(BOOL)oui:(NSString *)cle;
+(double)nombre:(NSString *)cle;
+(BOOL)regler:(NSString *)cle valeur:(id)valeur;   /* refuse une clé ou une valeur inattendue */
@end

/* Les noms que macOS donne à ses réglages, selon sa version. Ne touche à rien. */
@interface Systeme : NSObject
+(NSString *)nomAccessibilite:(NSOperatingSystemVersion)v;   /* le réglage « contrôler le Mac » : « Accessibilité » avant macOS 27, « Ignorer les protections du système et des apps » depuis */
+(NSString *)nomAccessibilite;
+(NSString *)phraseAccessibilite:(NSOperatingSystemVersion)v;   /* « Réglages Système, Confidentialité et sécurité, « … » » */
+(NSString *)phraseAccessibilite;
@end

/* Clés secrètes dans le Trousseau d’accès de macOS. */
@interface Coffre : NSObject
+(NSString *)lire:(NSString *)nom;
+(BOOL)garder:(NSString *)valeur nom:(NSString *)nom;
+(void)oublier:(NSString *)nom;
@end

/* L’oreille : micro permanent, tout reste sur le Mac. */
@interface Oreille : NSObject
@property(nonatomic,copy) void (^entendu)(NSString *texte,BOOL fini);
@property(nonatomic,copy) void (^claquement)(void);
@property(nonatomic,copy) void (^niveau)(float niveau);
@property(nonatomic,copy) void (^voix)(void);              /* une voix est là, même sans mot reconnu */
@property(nonatomic,copy) void (^probleme)(NSString *texte);   /* nil quand tout va bien */
@property(nonatomic) BOOL attentive;   /* pendant une demande : la reconnaissance ne se coupe pas au silence */
@property(nonatomic) BOOL sourde;      /* pendant que JARVIS réfléchit ou agit */
@property(nonatomic) BOOL enParole;    /* JARVIS parle : le micro reste ouvert, sa voix en est retirée */
@property(nonatomic,readonly) BOOL fort;   /* la voix entendue est assez proche pour être celle de l’utilisateur */
@property(nonatomic,readonly) BOOL ouverte;
-(void)demarrer;
-(void)arreter;
-(void)nouvelle;                       /* repart d’une transcription vide */
-(void)garder;                         /* L’utilisateur a coupé JARVIS : la transcription en cours continue */
-(void)joue:(AVAudioPCMBuffer *)b a:(NSTimeInterval)t;   /* ce qui sort du haut-parleur, à retirer du micro */
@end

/* La bouche : voix de macOS. */
@interface Bouche : NSObject
@property(nonatomic,copy) NSArray *(^decouper)(NSString *texte,BOOL ia);   /* phrases, pauses et ton */
@property(nonatomic,readonly) BOOL parle;
@property(nonatomic,readonly) NSString *enCours;            /* ce qui est en train d’être dit */
@property(nonatomic,copy) void (^debut)(void);
@property(nonatomic,copy) void (^joue)(AVAudioPCMBuffer *b,NSTimeInterval t);   /* le son, tel qu’il part vers le haut-parleur */
@property(nonatomic,readonly) BOOL suivie;                  /* cette voix passe par « joue » */
-(void)dire:(NSString *)texte fin:(void (^)(void))fin;
-(void)dire:(NSString *)texte sauter:(NSUInteger)n fin:(void (^)(void))fin;   /* n phrases déjà dites */
-(void)ajouter:(NSArray *)phrases fin:(void (^)(void))fin;
-(void)taire;
-(void)baisser;                        /* un instant, le temps de savoir si l’utilisateur parle */
+(NSArray *)voix;
+(NSInteger)qualite;                   /* 1 de base, 2 améliorée, 3 premium, 4 voix IA */
+(BOOL)packVoix;                       /* la voix IA est installée */
-(void)preparer:(NSArray *)courtes;    /* charge la voix IA et calcule d’avance ces petites phrases */
@end

/* La petite bulle en haut de l’écran. */
@interface Bulle : NSObject
@property(nonatomic,copy) void (^choix)(NSString *mot);
-(void)titre:(NSString *)titre texte:(NSString *)texte boutons:(NSArray *)boutons;   /* [[titre, mot], …] ou nil */
-(void)niveau:(float)niveau;
-(void)fermerDans:(NSTimeInterval)delai;
/* Un travail est fini : elle glisse à droite, s’étire comme au réveil, s’ouvre, et c’est là que ouvre() est appelé, une seule fois. Une autre parole entre-temps l’annule. */
-(void)montrer:(NSString *)titre texte:(NSString *)texte ouvre:(void (^)(void))ouvre;
@end

/* L’esprit : le compte Claude de l’utilisateur via Claude Code, Gemini, Ollama, ou une clé Claude. */
@interface Esprit : NSObject
@property(nonatomic,copy) void (^flux)(NSString *debut);   /* réponse parlée en cours d’écriture */
-(void)preparer:(NSString *)consigne;                      /* garde Claude prêt pour la prochaine question */
-(void)penser:(NSDictionary *)d reponse:(Reponse)r;
-(void)modeles:(Reponse)r;
-(void)telecharger:(NSString *)modele reponse:(Reponse)r;
-(void)telechargerPetit:(Reponse)r;
@property(nonatomic,readonly) BOOL descend;                /* un modèle est en train d’arriver */
+(BOOL)petitPret;
/* ChatGPT, par le programme officiel Codex et l’abonnement de l’utilisateur : prend le relais quand Claude a atteint sa limite. */
+(NSString *)codex;
+(BOOL)internet;
+(NSDictionary *)niveaux;
+(void)niveauClaude:(id)i;
+(void)niveauGPT:(id)l;
+(void)lireNiveauGPT:(NSTimeInterval)age fin:(void (^)(void))fin;                          /* la conversation peut chercher sur Internet, là, maintenant */
+(BOOL)relaisPret;
+(void)relais:(void (^)(BOOL connecte))fin;
-(void)arreter;
+(BOOL)pret;
+(NSArray *)contenu:(NSString *)question images:(NSArray *)jpeg;
+(NSTask *)tache:(NSArray *)arguments;   /* Claude Code, prêt à être lancé dans un dossier vide */
+(NSString *)claudeCode;                /* chemin du programme officiel, vide s’il est absent */
+(void)compte:(void (^)(BOOL connecte))fin;
@end

/* La maison : Home Assistant. */
@interface Maison : NSObject
-(void)dire:(NSString *)phrase reponse:(Reponse)r;
+(BOOL)prete;
+(NSURL *)adresse:(NSString *)texte;   /* nil si l’adresse n’est pas acceptable */
@end

/* L’œil : lit la fenêtre active, sur le Mac. */
@interface Oeil : NSObject
+(BOOL)autorise;
+(void)demander;
+(NSUInteger)gestes;                   /* nombre total de clics et de touches, jamais lesquelles */
-(void)voir:(BOOL (^)(NSString *titre))filtre reponse:(Reponse)r;
-(void)voirTout:(BOOL (^)(NSString *app,NSString *titre))permis reponse:(Reponse)r;   /* la fenêtre de devant, plus toutes les autres visibles */
-(void)oublier;
@end

/* L’installeur : un logiciel, de A à Z, pendant que JARVIS reste disponible. */
/* Dire le vrai état de ce que fait JARVIS, en phrases. Ne touche à rien. */
@interface EtatReel : NSObject
+(NSString *)ilYa:(NSTimeInterval)secondes;
+(NSString *)installation:(NSString *)nom etape:(NSString *)etape pourcent:(NSInteger)p;
+(NSString *)derniere:(NSString *)phrase ilYa:(NSTimeInterval)secondes;
+(NSString *)etatInstallation:(NSString *)nom etape:(NSString *)etape pourcent:(NSInteger)p derniere:(NSString *)phrase ilYa:(NSTimeInterval)secondes;
+(NSDictionary *)faits:(NSString *)installation derniere:(NSString *)derniere telephone:(NSString *)telephone minuteurs:(NSUInteger)minuteurs;
@end

@interface Installeur : NSObject
@property(nonatomic,copy) void (^progres)(NSString *court);   /* nil quand c’est terminé */
@property(nonatomic,copy) void (^fini)(NSString *phrase);
@property(nonatomic,readonly) BOOL occupe;
-(void)lire:(NSString *)k valeur:(NSString *)a reponse:(Reponse)r;
-(void)poser:(NSString *)nom plan:(NSString *)json reponse:(Reponse)r;
-(void)annuler:(Reponse)r;
-(NSString *)etat;
-(NSDictionary *)etatDetaille;                                      /* {installation, derniere} : seulement ce qui existe */
+(NSDictionary *)present:(NSString *)nom;
@end

/* L’intendant : mails, rangement, santé du Mac. */
@interface Intendant : NSObject
+(NSArray *)actions;
+(NSURL *)recherche:(NSString *)quoi prix:(int)prix;                  /* la page de recherche Leboncoin, dans la région des réglages */
+(NSDictionary *)regions;                                              /* le nom d’une région → son numéro sur Leboncoin */
-(void)agir:(NSString *)k valeur:(NSString *)a second:(NSString *)b reponse:(Reponse)r;
@end

/* iMessage, SMS et WhatsApp : lire, et envoyer après un oui. */
/* Le code qui relie l'iPhone : quatre chiffres, dix minutes, même après un redémarrage. Il décide, il ne lit ni n'écrit rien. */
@interface Appairage : NSObject
+(NSDictionary *)nettoyer:(NSDictionary *)stock;
+(NSString *)etat:(NSDictionary *)stock maintenant:(NSDate *)t;                       /* attente, expire, ou rien */
+(NSDictionary *)demander:(NSDictionary *)stock ligne:(double)l maintenant:(NSDate *)t hasard:(unsigned)h;   /* {stock, repris, reste} */
+(NSDictionary *)expirer:(NSDictionary *)stock maintenant:(NSDate *)t annonce:(BOOL *)annonce;
+(NSDictionary *)termine:(NSDictionary *)stock resultat:(NSString *)r;
+(NSString *)dire:(NSString *)code;
+(NSString *)phrase:(NSDictionary *)res fuseau:(NSTimeZone *)z;
+(NSString *)texte:(NSDictionary *)stock maintenant:(NSDate *)t fuseau:(NSTimeZone *)z;
+(NSString *)attente:(NSDictionary *)stock maintenant:(NSDate *)t fuseau:(NSTimeZone *)z;   /* « J'attends ton code… », seulement si un code est valable */
@end

@interface Messagerie : NSObject
@property(nonatomic,copy) void (^duTelephone)(NSString *texte);        /* L’utilisateur écrit depuis son iPhone */
@property(nonatomic,copy) void (^relie)(NSString *phrase);             /* le jumelage a réussi, ou pas */
@property(nonatomic,copy) void (^change)(void);                         /* le code, ou son résultat, a changé : les réglages doivent le réécrire */
-(NSString *)attenteTelephone;                                          /* « J'attends ton code… » ou rien */
-(NSString *)texteReglages;                                              /* ce que les réglages écrivent sous « Relier mon iPhone » */
-(void)ecouterTelephone;                                               /* à appeler toutes les quelques secondes */
-(void)repondreTelephone:(NSString *)texte reponse:(Reponse)r;
+(NSArray *)actions;
-(void)agir:(NSString *)k valeur:(NSString *)a second:(NSString *)b reponse:(Reponse)r;
@end

/* Santé et sommeil : le fichier déposé par l’iPhone. Reste sur ce Mac. */
@interface Sante : NSObject
+(NSArray *)actions;
-(void)agir:(NSString *)k valeur:(NSString *)a second:(NSString *)b reponse:(Reponse)r;
@end

/* L’imprimante 3D : où en est-elle ? Seulement des questions, sur le réseau de la maison. */
@interface Imprimante : NSObject
+(NSArray *)actions;
+(BOOL)adresse:(NSString *)texte;                                      /* une adresse de la maison, rien d’autre */
-(void)agir:(NSString *)k valeur:(NSString *)a second:(NSString *)b reponse:(Reponse)r;
@end

/* Le vidéaste : regarde une vidéo ouverte à l’écran ou un fichier, sans rien enregistrer sur le disque. */
@interface Videaste : NSObject
@property(nonatomic,copy) BOOL (^permis)(NSString *app,NSString *titre);     /* fenêtres privées refusées */
@property(nonatomic,copy) void (^progres)(NSString *titre,NSString *detail);
+(NSArray *)actions;
+(NSArray *)images:(NSString *)identifiant;                            /* les images gardées, en JPEG */
-(void)agir:(NSString *)k valeur:(NSString *)a second:(NSString *)b reponse:(Reponse)r;
@end

/* Les yeux de l’équipe : une création ouverte dans une fenêtre cachée et fermée à Internet, prise en photo. Jamais ton écran. */
@interface Photographe : NSObject
+(NSArray *)actions;
+(NSString *)garder:(NSArray *)photos;                                 /* des photos JPEG venues du studio : rend leur identifiant */
+(NSArray *)images:(NSString *)identifiant;                            /* les photos gardées en mémoire, en JPEG (en PNG pour les images d’une publication) */
+(void)agir:(NSString *)k valeur:(NSString *)a second:(NSString *)b reponse:(Reponse)r;
@end

/* Le studio des Vidéastes : le vrai Blender, sans fenêtre, dans une bulle fermée. Photos de la scène, images du film, montage. */
@interface Studio : NSObject
+(BOOL)pret;                                                           /* Blender est-il sur ce Mac ? */
+(NSArray *)actions;
+(void)agir:(NSString *)k valeur:(NSString *)a second:(NSString *)b reponse:(Reponse)r;
+(NSString *)profil:(NSString *)modele projet:(NSString *)d blender:(NSString *)b;   /* le modèle Cerveau/studio.sb, rempli */
+(void)blender:(NSString *)app sources:(NSString *)dossier;   /* pour les essais seulement */
@end

/* L’atelier du Codeur : une bulle fermée (sans Internet, sans accès à tes fichiers, un seul dossier où écrire) où ses programmes sont essayés. */
@interface Atelier : NSObject
+(NSArray *)actions;
+(void)agir:(NSString *)k valeur:(NSString *)a second:(NSString *)b reponse:(Reponse)r;
+(NSString *)profil:(NSString *)modele projet:(NSString *)p python:(NSString *)py outils:(NSString *)o;   /* le modèle Cerveau/bulle.sb, rempli */
+(NSString *)racine;                       /* le dossier de tous les ateliers */
+(NSString *)dossier:(NSString *)projet;   /* le vrai dossier d’un projet déjà créé, ou rien si le nom ne convient pas */
+(void)racine:(NSString *)chemin modele:(NSString *)modele;   /* pour les essais seulement : un autre dossier, un autre modèle */
@end

/* Ce que l'utilisateur ajoute : un skill, seulement lu ; un connecteur (un service MCP), dont JARVIS demande et appelle les outils. La clé vit dans le Trousseau. */
@interface Ajouts : NSObject
+(NSDictionary *)skillDans:(NSURL *)u erreur:(NSString **)e;                            /* {fichier, contenu} */
+(NSArray *)actions;
+(void)agir:(NSString *)k valeur:(NSString *)a second:(NSString *)b reponse:(Reponse)r;
+(NSString *)verifier:(NSString *)adresse;                                              /* nil si l'adresse convient, sinon pourquoi ; attend le réseau */
+(BOOL)garderCle:(NSString *)cle pour:(NSString *)id adresse:(NSString *)adresse;
+(void)oublierCle:(NSString *)id;
@end

/* Le lecteur du Chercheur : ouvre une page https d'un site public et rend son HTML. Ni ton réseau chez toi, ni ce Mac, ni cookie. */
@interface Lecteur : NSObject
+(NSArray *)actions;
+(void)agir:(NSString *)k valeur:(NSString *)a second:(NSString *)b reponse:(Reponse)r;
+(BOOL)sitePublic:(NSURL *)u;   /* https et un vrai site public, nom et adresse réseau compris : attend le réseau */
+(void)modeEssai:(BOOL)oui;   /* pour les essais seulement : accepte localhost et un certificat de test */
+(BOOL)adresseAcceptee:(NSString *)u;   /* la forme de l'adresse seulement, sans réseau : pour les essais */
+(BOOL)ipPublique:(NSString *)ip;   /* faux pour ce Mac, ton réseau chez toi et les adresses réservées */
@end

/* Le navigateur des petites IA : ses comptes à lui, à part de Chrome et de Safari. Il lit une page sans rien toucher, ou s'ouvre devant toi pour que tu te connectes. */
@interface Navigateur : NSObject
+(NSArray *)actions;
+(void)agir:(NSString *)k valeur:(NSString *)a second:(NSString *)b reponse:(Reponse)r;
+(BOOL)adresseAcceptee:(NSString *)adresse site:(NSString *)site;   /* https, et bien sur ce site */
+(void)modeEssai:(BOOL)oui;   /* pour les essais seulement : accepte ce Mac, et ne garde rien */
@end

/* Les mains : tout ce qui agit sur le Mac. */
@interface Mains : NSObject
@property(nonatomic,copy) void (^minuteurFini)(NSString *texte);
@property(nonatomic,copy) void (^pause)(void);
@property(nonatomic,copy) void (^petit)(NSString *k,Reponse r);        /* le petit cerveau sur le Mac */
@property(nonatomic,copy) void (^equipe)(NSString *k,NSString *a);   /* montrer l’équipe, la mettre en pause */
@property(nonatomic,strong) Maison *maison;
@property(nonatomic,strong) Installeur *installeur;
@property(nonatomic,strong) Intendant *intendant;
@property(nonatomic,strong) Messagerie *messagerie;
@property(nonatomic,strong) Videaste *videaste;
@property(nonatomic,strong) Imprimante *imprimante;
@property(nonatomic,strong) Sante *sante;
-(void)agir:(NSDictionary *)d reponse:(Reponse)r;
-(NSArray *)elements:(NSDictionary *)vue;   /* ce qui est cliquable, numéroté */
@property(nonatomic,copy) void (^montrer)(NSString *texte);
-(void)arreter;
+(void)raccourcis:(Reponse)r;
+(NSString *)ouvertes;                  /* noms des applications ouvertes */
+(void)mblock:(NSString *)navigateur reponse:(Reponse)r;   /* mBlock en ligne, avec le Bluetooth */
+(NSDictionary *)machine;
+(NSURL *)application:(NSString *)nom;
@end

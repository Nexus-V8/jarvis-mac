/* L’atelier du Codeur : une bulle fermée où ses programmes sont essayés avant d’être livrés.
   Le programme tourne sous sandbox-exec (le bac à sable de macOS), avec le profil Cerveau/bulle.sb : pas d’Internet, pas d’accès à tes
   fichiers, un seul dossier où écrire, un seul programme qui peut démarrer (Python des outils Apple). En plus : un temps limité,
   une sortie limitée, des plafonds de fichier et de processeur. Rien n’est lancé ailleurs, et rien n’est supprimé ici.
   Les noms de projet et de fichier sont vérifiés ici : un texte venu d’un modèle ne devient jamais un chemin ni une ligne du profil. */
#import "Jarvis.h"
#include <stdlib.h>
#include <limits.h>
#include <fcntl.h>
#include <signal.h>

static NSString *racineEssai=nil,*modeleEssai=nil;
static NSString *racine(void){return racineEssai?:[NSHomeDirectory() stringByAppendingPathComponent:@"JARVIS/Équipe/Ateliers"];}
static BOOL motif(NSString *s,NSString *re){return s.length&&[s rangeOfString:re options:NSRegularExpressionSearch].location!=NSNotFound;}
static BOOL projetSur(NSString *n){return motif(n,@"\\A[a-z0-9][a-z0-9-]{0,50}\\z");}
static BOOL fichierSur(NSString *n){return motif(n,@"\\A[A-Za-z0-9][A-Za-z0-9_-]{0,40}\\.(py|txt|json|md|js|csv)\\z");}
/* Un chemin que le profil peut contenir sans risque : absolu, sans guillemet, sans antislash, sans caractère de contrôle. */
static BOOL cheminSur(NSString *p){return motif(p,@"\\A/[^\"\\\\\\x00-\\x1f]+\\z");}
static NSString *vrai(NSString *p){char b[PATH_MAX];if(!p.length||!realpath(p.fileSystemRepresentation,b))return nil;return [NSString stringWithUTF8String:b];}
/* Le dossier réel d’un projet, ou nil. Il doit se trouver vraiment dans la racine des ateliers (aucun lien ne peut en sortir). */
static NSString *dossierProjet(NSString *nom,BOOL creer){
    if(!projetSur(nom))return nil;
    NSFileManager *fm=NSFileManager.defaultManager;NSString *r=racine(),*d=[r stringByAppendingPathComponent:nom];
    if(creer)[fm createDirectoryAtPath:d withIntermediateDirectories:YES attributes:@{NSFilePosixPermissions:@0700} error:NULL];
    NSString *rr=vrai(r),*dd=vrai(d);
    return rr&&dd&&[dd hasPrefix:[rr stringByAppendingString:@"/"]]?dd:nil;
}
static dispatch_queue_t file(void){static dispatch_queue_t q;static dispatch_once_t o;dispatch_once(&o,^{q=dispatch_queue_create("jarvis.atelier",DISPATCH_QUEUE_SERIAL);});return q;}
static void rendre(Reponse r,id v,NSString *e){dispatch_async(dispatch_get_main_queue(),^{r(v,e);});}

/* Ce qui tourne dans la bulle : jamais un texte venu d’un modèle, seulement ces deux petits programmes écrits ici. */
static NSString *amorceLancer(int cpu){
    return [NSString stringWithFormat:@"import os,resource,runpy,sys\nf=sys.argv[1]\nfor r,v in ((resource.RLIMIT_FSIZE,20<<20),(resource.RLIMIT_CPU,%d),(resource.RLIMIT_NOFILE,256),(resource.RLIMIT_CORE,0)):\n    resource.setrlimit(r,(v,v))\nsys.argv=[f]\nsys.path.insert(0,os.path.dirname(os.path.abspath(f)))\nrunpy.run_path(f,run_name='__main__')\n",cpu];
}
static NSString *const AMORCE_COMPILER=@"import sys\nf=sys.argv[1]\ncompile(open(f,'rb').read(),f,'exec')\nprint('syntaxe ok')\n";

@implementation Atelier
+(NSArray *)actions{return @[@"atelierEcrire",@"atelierEssayer"];}
+(NSString *)racine{return racine();}
+(NSString *)dossier:(NSString *)projet{return dossierProjet(projet,NO);}
+(void)racine:(NSString *)chemin modele:(NSString *)modele{racineEssai=chemin;modeleEssai=modele;}

/* Le profil de la bulle : le modèle de Cerveau/bulle.sb, rempli avec des chemins vérifiés. */
+(NSString *)profil:(NSString *)modele projet:(NSString *)p python:(NSString *)py outils:(NSString *)o{
    if(!modele.length||!cheminSur(p)||!cheminSur(py)||!cheminSur(o))return nil;
    NSMutableOrderedSet *anc=[NSMutableOrderedSet orderedSetWithObject:@"/"];
    for(NSString *x in @[p,py,o]){
        NSString *c=@"";NSArray *l=x.pathComponents;
        for(NSUInteger i=1;i+1<l.count;i++){c=[c stringByAppendingFormat:@"/%@",l[i]];[anc addObject:c];}
    }
    NSMutableString *lit=[NSMutableString new];for(NSString *c in anc)[lit appendFormat:@"(literal \"%@\") ",c];
    NSString *s=[modele stringByReplacingOccurrencesOfString:@"@@ANCETRES@@" withString:lit];
    s=[s stringByReplacingOccurrencesOfString:@"@@PROJET@@" withString:p];
    s=[s stringByReplacingOccurrencesOfString:@"@@PYTHON@@" withString:py];
    return [s stringByReplacingOccurrencesOfString:@"@@OUTILS@@" withString:o];
}
/* Les outils Apple du Mac : c’est là que vit Python. */
static NSString *outils(void){
    NSTask *t=[NSTask new];NSPipe *p=[NSPipe pipe];t.executableURL=[NSURL fileURLWithPath:@"/usr/bin/xcode-select"];t.arguments=@[@"-p"];
    t.standardOutput=p;t.standardError=NSFileHandle.fileHandleWithNullDevice;t.standardInput=NSFileHandle.fileHandleWithNullDevice;
    if(![t launchAndReturnError:NULL])return nil;
    NSData *d=[p.fileHandleForReading readDataToEndOfFile];[t waitUntilExit];
    NSString *s=[[[NSString alloc] initWithData:d encoding:NSUTF8StringEncoding] stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet];
    return t.terminationStatus==0?vrai(s):nil;
}
+(NSString *)modele{
    NSString *p=modeleEssai?:[NSBundle.mainBundle.resourceURL.path stringByAppendingPathComponent:@"Cerveau/bulle.sb"];
    return [NSString stringWithContentsOfFile:p encoding:NSUTF8StringEncoding error:NULL];
}

+(void)ecrire:(NSString *)nom json:(NSString *)json reponse:(Reponse)r{
    NSString *d=dossierProjet(nom,YES);
    id l=[NSJSONSerialization JSONObjectWithData:[json dataUsingEncoding:NSUTF8StringEncoding]?:NSData.data options:0 error:NULL];
    if(!d||![l isKindOfClass:NSArray.class]||![l count]||[l count]>12){r(nil,@"Cet atelier ne convient pas.");return;}
    NSMutableDictionary *neufs=[NSMutableDictionary new];NSUInteger total=0;
    for(id x in l){
        NSString *n=[x isKindOfClass:NSDictionary.class]?Texte(x[@"nom"]):@"",*c=[x isKindOfClass:NSDictionary.class]?Texte(x[@"contenu"]):@"";
        if(!fichierSur(n)||neufs[n]||c.length>200000){r(nil,@"Le nom d’un fichier de l’atelier ne convient pas.");return;}
        total+=c.length;neufs[n]=c;
    }
    if(total>400000){r(nil,@"C’est trop long pour l’atelier.");return;}
    for(NSString *n in neufs){
        // Les anciens fichiers restent : rien n’est supprimé. Un fichier du même nom est remplacé.
        if(![[neufs[n] dataUsingEncoding:NSUTF8StringEncoding] writeToFile:[d stringByAppendingPathComponent:n] atomically:YES]){r(nil,@"Je n’ai pas pu écrire dans l’atelier.");return;}
    }
    r(@"ok",nil);
}

+(void)essayer:(NSString *)nom json:(NSString *)json reponse:(Reponse)r{
    NSString *d=dossierProjet(nom,NO);
    id c=[NSJSONSerialization JSONObjectWithData:[json dataUsingEncoding:NSUTF8StringEncoding]?:NSData.data options:0 error:NULL];
    if(!d||![c isKindOfClass:NSDictionary.class]){r(nil,@"Cet atelier n’existe pas.");return;}
    NSString *mode=Texte(c[@"mode"]),*f=Texte(c[@"fichier"]),*entree=Texte(c[@"entree"]);
    double delai=[c[@"delai"] doubleValue];delai=delai>0?MAX(1,MIN(20,delai)):8;
    BOOL regulier=NO;if(fichierSur(f)){NSDictionary *a=[NSFileManager.defaultManager attributesOfItemAtPath:[d stringByAppendingPathComponent:f] error:NULL];regulier=[a.fileType isEqual:NSFileTypeRegular];}
    if(![@[@"lancer",@"compiler"] containsObject:mode]||!regulier||entree.length>4000){r(nil,@"Cet essai ne convient pas.");return;}
    dispatch_async(file(),^{
        NSString *o=outils(),*py=o?[o stringByAppendingPathComponent:@"usr/bin/python3"]:nil;
        if(!py||![NSFileManager.defaultManager isExecutableFileAtPath:py]){rendre(r,nil,@"Il me manque Python, dans les outils Apple. Relance l’installateur.");return;}
        NSString *profil=[self profil:[self modele] projet:d python:py outils:o];
        if(!profil){rendre(r,nil,@"La bulle de l’atelier n’est pas prête. Je ne lance rien.");return;}
        NSString *amorce=[mode isEqual:@"lancer"]?amorceLancer((int)delai+2):AMORCE_COMPILER;
        NSTask *t=[NSTask new];NSPipe *sortie=[NSPipe pipe],*entreeP=[NSPipe pipe];
        t.executableURL=[NSURL fileURLWithPath:@"/usr/bin/sandbox-exec"];
        t.arguments=@[@"-p",profil,py,@"-I",@"-B",@"-X",@"utf8",@"-c",amorce,f];
        t.currentDirectoryURL=[NSURL fileURLWithPath:d];
        t.environment=@{@"PATH":@"/usr/bin:/bin",@"HOME":d,@"TMPDIR":[d stringByAppendingString:@"/"],@"LANG":@"fr_FR.UTF-8"};
        t.standardOutput=sortie;t.standardError=sortie;t.standardInput=entreeP;
        dispatch_semaphore_t fini=dispatch_semaphore_create(0);t.terminationHandler=^(NSTask *x){dispatch_semaphore_signal(fini);};
        NSDate *debut=NSDate.date;
        if(![t launchAndReturnError:NULL]){rendre(r,nil,@"Je n’arrive pas à lancer la bulle de l’atelier.");return;}
        fcntl(entreeP.fileHandleForWriting.fileDescriptor,F_SETNOSIGPIPE,1);
        @try{if(entree.length)[entreeP.fileHandleForWriting writeData:[entree dataUsingEncoding:NSUTF8StringEncoding] error:NULL];[entreeP.fileHandleForWriting closeAndReturnError:NULL];}@catch(NSException *e){}
        __block BOOL coupe=NO,tronque=NO;NSMutableData *tout=[NSMutableData new];
        dispatch_group_t g=dispatch_group_create();
        dispatch_group_async(g,dispatch_get_global_queue(QOS_CLASS_UTILITY,0),^{
            NSFileHandle *h=sortie.fileHandleForReading;
            @try{for(;;){NSData *x=[h availableData];if(!x.length)break;NSUInteger n;@synchronized(tout){[tout appendData:x];n=tout.length;}if(n>60000){tronque=YES;kill(t.processIdentifier,SIGKILL);break;}}}@catch(NSException *e){}
        });
        if(dispatch_semaphore_wait(fini,dispatch_time(DISPATCH_TIME_NOW,(int64_t)(delai*NSEC_PER_SEC)))!=0){
            coupe=YES;[t terminate];
            if(dispatch_semaphore_wait(fini,dispatch_time(DISPATCH_TIME_NOW,NSEC_PER_SEC))!=0){kill(t.processIdentifier,SIGKILL);dispatch_semaphore_wait(fini,dispatch_time(DISPATCH_TIME_NOW,2*NSEC_PER_SEC));}
        }
        dispatch_group_wait(g,dispatch_time(DISPATCH_TIME_NOW,2*NSEC_PER_SEC));
        @try{[sortie.fileHandleForReading closeAndReturnError:NULL];}@catch(NSException *e){}
        NSData *copie;@synchronized(tout){copie=[tout copy];}
        NSString *s=[[NSString alloc] initWithData:copie encoding:NSUTF8StringEncoding]?:[[NSString alloc] initWithData:copie encoding:NSISOLatin1StringEncoding]?:@"";
        BOOL signal=t.terminationReason==NSTaskTerminationReasonUncaughtSignal;
        NSDictionary *j=@{@"code":@(t.terminationStatus),@"signal":@(signal),@"sortie":s,@"delai":@(coupe),@"tronque":@(tronque),@"ms":@((int)(-[debut timeIntervalSinceNow]*1000))};
        NSData *o2=[NSJSONSerialization dataWithJSONObject:j options:0 error:NULL];
        rendre(r,[[NSString alloc] initWithData:o2 encoding:NSUTF8StringEncoding],nil);
    });
}
+(void)agir:(NSString *)k valeur:(NSString *)a second:(NSString *)b reponse:(Reponse)r{
    if([k isEqual:@"atelierEcrire"])[self ecrire:a json:b reponse:r];
    else if([k isEqual:@"atelierEssayer"])[self essayer:a json:b reponse:r];
    else r(nil,@"Je ne connais pas cette action de l’atelier.");
}
@end

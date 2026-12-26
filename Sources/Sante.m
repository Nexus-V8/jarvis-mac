#import "Jarvis.h"
#import <unistd.h>
/* Santé : lit le petit fichier que l’iPhone dépose dans iCloud Drive, et prépare le raccourci qui le remplit.
   Le contenu va seulement à sante.js, dans cette application. */
@implementation Sante
+(NSArray *)actions{return @[@"santeLire",@"santePreparer"];}
-(void)agir:(NSString *)k valeur:(NSString *)a second:(NSString *)b reponse:(Reponse)r{
    if([k isEqual:@"santePreparer"]){[self preparer:r];return;}
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^{
        NSString *base=[NSHomeDirectory() stringByAppendingPathComponent:@"Library/Mobile Documents"],*t=nil;NSURL *u=nil;NSDate *quand=nil;BOOL refus=NO;
        for(NSString *d in @[@"iCloud~is~workflow~my~workflows/Documents",@"com~apple~CloudDocs/Shortcuts",@"com~apple~CloudDocs/Raccourcis",@"com~apple~CloudDocs"]){
            NSError *e=nil;NSURL *ici=[NSURL fileURLWithPath:[base stringByAppendingPathComponent:d] isDirectory:YES];
            NSArray *l=[NSFileManager.defaultManager contentsOfDirectoryAtURL:ici includingPropertiesForKeys:@[NSURLContentModificationDateKey] options:0 error:&e];
            if(e.code==NSFileReadNoPermissionError)refus=YES;
            for(NSURL *f in l){
                NSString *n=f.lastPathComponent;if(![n hasPrefix:@"jarvis-sante"]&&![n hasPrefix:@".jarvis-sante"])continue;
                NSDate *m=nil;[f getResourceValue:&m forKey:NSURLContentModificationDateKey error:NULL];
                if(!quand||[m compare:quand]==NSOrderedDescending){quand=m?:NSDate.distantPast;u=f;}
            }
        }
        // Pas encore descendu d’iCloud : on le demande, et on patiente un peu.
        if([u.lastPathComponent hasPrefix:@"."]){
            [NSFileManager.defaultManager startDownloadingUbiquitousItemAtURL:u error:NULL];
            NSString *n=[u.lastPathComponent substringFromIndex:1];if([n hasSuffix:@".icloud"])n=[n substringToIndex:n.length-7];
            u=[u.URLByDeletingLastPathComponent URLByAppendingPathComponent:n];
            for(int i=0;i<20&&![NSFileManager.defaultManager fileExistsAtPath:u.path];i++)usleep(400000);
        }
        if(u){NSData *d=[NSData dataWithContentsOfURL:u options:0 error:NULL];if(d.length&&d.length<4<<20)t=[[NSString alloc] initWithData:d encoding:NSUTF8StringEncoding];}
        dispatch_async(dispatch_get_main_queue(),^{
            if(t)r(t,nil);
            else if(refus)r(nil,@"macOS m’empêche de lire ton iCloud Drive. Dans Réglages Système, Confidentialité, donne-moi l’accès complet au disque.");
            else r(nil,@"Je n’ai pas encore tes données de santé. Dis « connecte ma santé », et je te guide.");
        });
    });
}
/* Apple exige qu’un raccourci soit signé : l’outil d’Apple le fait sur ce Mac. Il ne contient aucune donnée de santé. */
-(void)preparer:(Reponse)r{
    NSString *f=[NSBundle.mainBundle pathForResource:@"raccourci" ofType:@"plist" inDirectory:@"Sante"],*d=[NSTemporaryDirectory() stringByAppendingPathComponent:@"jarvis-sante"];
    NSString *avant=[d stringByAppendingPathComponent:@"brut.shortcut"],*apres=[d stringByAppendingPathComponent:@"Ma santé.shortcut"];NSFileManager *m=NSFileManager.defaultManager;
    [m removeItemAtPath:d error:NULL];[m createDirectoryAtPath:d withIntermediateDirectories:YES attributes:nil error:NULL];
    NSData *x=f?[NSData dataWithContentsOfFile:f]:nil;id p=x?[NSPropertyListSerialization propertyListWithData:x options:0 format:NULL error:NULL]:nil;
    NSData *y=p?[NSPropertyListSerialization dataWithPropertyList:p format:NSPropertyListBinaryFormat_v1_0 options:0 error:NULL]:nil;
    if(![y writeToFile:avant atomically:YES]){r(nil,@"Le raccourci manque. Réinstalle l’application.");return;}
    lancer(@"/usr/bin/shortcuts",@[@"sign",@"--mode",@"anyone",@"--input",avant,@"--output",apres],^(int c,NSString *s){
        if(c!=0||![m fileExistsAtPath:apres]){r(nil,@"Apple n’a pas voulu signer le raccourci. Vérifie qu’Internet marche et que tu es connecté à iCloud, puis réessaie.");return;}
        [NSWorkspace.sharedWorkspace openURL:[NSURL fileURLWithPath:apres]];
        r(@"L’app Raccourcis s’ouvre. Clique sur Ajouter le raccourci. Il arrive ensuite tout seul sur ton iPhone, sous le nom « Ma santé ». Lance-le là-bas une première fois, et accepte l’accès à Santé.",nil);
    });
}
@end

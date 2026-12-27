#import "Jarvis.h"
#import <EventKit/EventKit.h>
/* Mails (application Mail d’Apple), rangement des fichiers et santé du Mac.
   Aucune suppression, aucun envoi : lire, poser un drapeau de couleur, déplacer un fichier et savoir revenir en arrière. */
static NSString *const LIRE=@"function run(a){const M=Application('Mail');const c=M.accounts.length;if(!c)return JSON.stringify({comptes:0});"
 "const q=M.inbox.messages.whose({readStatus:false});const ids=q.id(),dates=q.dateReceived();"
 "const o=ids.map((x,i)=>[x,+dates[i],i]).sort((x,y)=>y[1]-x[1]).slice(0,+a[0]);const l=[];"
 "for(const [id,d,i] of o){try{const m=q[i];l.push({id:id,date:d,de:m.sender(),sujet:m.subject(),drapeau:m.flagIndex(),texte:String(m.content()||'').slice(0,700)})}catch(e){}}"
 "return JSON.stringify({comptes:c,total:ids.length,mails:l})}";
/* Les mails des dernières minutes, lus ou non : pour y trouver un code de vérification attendu à l’écran. Rien n’est gardé ni envoyé ailleurs. */
static NSString *const RECENTS=@"function run(a){const M=Application('Mail');const c=M.accounts.length;if(!c)return JSON.stringify({comptes:0,mails:[]});try{M.checkForNewMail()}catch(e){}"
 "const q=M.inbox.messages.whose({dateReceived:{_greaterThan:new Date(Date.now()-Math.min(15,+a[0]||10)*6e4)}});const ids=q.id(),dates=q.dateReceived();"
 "const o=ids.map((x,i)=>[x,+dates[i],i]).sort((x,y)=>y[1]-x[1]).slice(0,8),l=[];"
 "for(const [id,d,i] of o){try{const m=q[i];l.push({id:id,date:d,de:m.sender(),sujet:m.subject(),texte:String(m.content()||'').slice(0,1500)})}catch(e){}}"
 "return JSON.stringify({comptes:c,mails:l})}";
static NSString *const DRAPEAU=@"function run(a){const m=Application('Mail').inbox.messages.whose({id:+a[0]})[0];if(m.flagIndex()<0)m.flagIndex=+a[1];return 'ok'}";
/* Les alertes que Leboncoin envoie à l’utilisateur. L’adresse de l’expéditeur est vérifiée : une imitation est ignorée. */
static NSString *const ANNONCES=@"function run(a){const M=Application('Mail');const c=M.accounts.length;if(!c)return JSON.stringify({comptes:0});"
 "const q=M.inbox.messages.whose({_and:[{dateReceived:{_greaterThan:new Date(Date.now()-3*864e5)}},{sender:{_contains:'leboncoin'}}]});const ids=q.id(),de=q.sender(),l=[];"
 "for(let i=0;i<ids.length&&l.length<12;i++){if(!/@(?:[a-z0-9-]+\\.)*leboncoin\\.(?:fr|info)>?\\s*$/i.test(de[i]))continue;try{const m=q[i];l.push({id:ids[i],sujet:m.subject(),texte:String(m.content()||'').slice(0,3000)})}catch(e){}}"
 "return JSON.stringify({comptes:c,annonces:l})}";
@interface Intendant ()
@property(nonatomic) BOOL lance;
@property(nonatomic,strong) EKEventStore *calendrier;
@property(nonatomic,strong) NSURL *avant;   // fond d’écran précédent, pour revenir en arrière
@end
@implementation Intendant
static NSString *json(NSDictionary *d){NSData *j=[NSJSONSerialization dataWithJSONObject:d options:0 error:NULL];return j?[[NSString alloc] initWithData:j encoding:NSUTF8StringEncoding]:@"{}";}
static void mail(NSString *code,NSArray *args,Reponse r){
    NSTask *t=lancer(@"/usr/bin/osascript",[@[@"-l",@"JavaScript",@"-e",code] arrayByAddingObjectsFromArray:args],^(int c,NSString *s){
        if(c==0)r([s stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet],nil);
        else r(nil,@"Je n’ai pas pu lire tes mails. Autorise JARVIS à utiliser Mail : Réglages Système, Confidentialité et sécurité, Automatisation.");
    });
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW,90*NSEC_PER_SEC),dispatch_get_main_queue(),^{if(t.running)[t terminate];});
}
static NSString *carnet(void){
    NSString *d=[NSHomeDirectory() stringByAppendingPathComponent:@"Library/Application Support/JARVIS"];
    [NSFileManager.defaultManager createDirectoryAtPath:d withIntermediateDirectories:YES attributes:nil error:NULL];
    return [d stringByAppendingPathComponent:@"rangement.plist"];
}
/* Déplace les fichiers simples du dossier dans des sous-dossiers par type. Dossiers, applications, alias et téléchargements en cours ne bougent pas. */
/* Les fichiers que l’utilisateur a fait remettre à leur place : le rangement automatique n’y touche plus. */
static NSString *laisses(void){return [carnet().stringByDeletingLastPathComponent stringByAppendingPathComponent:@"rangement-laisses.plist"];}
/* seul : rangement automatique. Il s’ajoute à ceux des dernières vingt-quatre heures, pour qu’« annule le rangement » les défasse tous. */
static NSUInteger ranger(NSString *nom,NSTimeInterval age,BOOL seul){
    NSFileManager *fm=NSFileManager.defaultManager;
    NSString *racine=[NSHomeDirectory() stringByAppendingPathComponent:[nom isEqual:@"Bureau"]?@"Desktop":@"Downloads"];
    NSDictionary *types=@{@"Images":@"jpg jpeg png gif heic webp tiff bmp svg psd",@"Vidéos":@"mp4 mov mkv avi webm m4v",@"Musique":@"mp3 wav m4a aac flac ogg aiff",
        @"Documents":@"pdf doc docx odt rtf txt md pages xls xlsx csv numbers ppt pptx key epub",@"Archives":@"zip rar 7z tar gz tgz bz2 xz",@"Installateurs":@"dmg pkg iso",
        @"3D":@"stl 3mf obj step stp gcode blend fbx glb gltf",@"Code":@"py js json html css ino mblock sb3 c h cpp"};
    NSMutableDictionary *ou=[NSMutableDictionary new];
    for(NSString *k in types)for(NSString *x in [types[k] componentsSeparatedByString:@" "])ou[x]=k;
    NSMutableArray *faits=[NSMutableArray new];double t=NSDate.date.timeIntervalSince1970;
    NSArray *non=seul?[NSArray arrayWithContentsOfFile:laisses()]?:@[]:@[];
    for(NSString *x in [fm contentsOfDirectoryAtPath:racine error:NULL]){
        NSString *dossier=ou[x.pathExtension.lowercaseString],*de=[racine stringByAppendingPathComponent:x];
        if(!dossier||[x hasPrefix:@"."]||[non containsObject:de])continue;
        NSDictionary *a=[fm attributesOfItemAtPath:de error:NULL];
        if(![a[NSFileType] isEqual:NSFileTypeRegular]||-[a[NSFileModificationDate] timeIntervalSinceNow]<age||-[a[NSFileCreationDate] timeIntervalSinceNow]<age)continue;
        NSString *d=[racine stringByAppendingPathComponent:dossier],*vers=[d stringByAppendingPathComponent:x];
        if(![fm createDirectoryAtPath:d withIntermediateDirectories:YES attributes:nil error:NULL])continue;
        for(int i=2;[fm fileExistsAtPath:vers]&&i<200;i++)vers=[d stringByAppendingPathComponent:[NSString stringWithFormat:@"%@ %d.%@",x.stringByDeletingPathExtension,i,x.pathExtension]];
        if([fm moveItemAtPath:de toPath:vers error:NULL])[faits addObject:seul?@[de,vers,@(t)]:@[de,vers]];   // moveItem ne remplace jamais un fichier
    }
    NSUInteger n=faits.count;
    if(n&&seul)for(NSArray *x in [NSArray arrayWithContentsOfFile:carnet()])if([x isKindOfClass:NSArray.class]&&x.count==3&&t-[x[2] doubleValue]<86400&&faits.count<1000)[faits addObject:x];
    if(n)[faits writeToFile:carnet() atomically:YES];
    return n;
}
static NSUInteger remettre(void){
    NSFileManager *fm=NSFileManager.defaultManager;NSUInteger n=0;NSMutableArray *l=[NSMutableArray arrayWithArray:[NSArray arrayWithContentsOfFile:laisses()]?:@[]];
    for(NSArray *x in [NSArray arrayWithContentsOfFile:carnet()])if([x count]>=2&&![fm fileExistsAtPath:x[0]]&&[fm moveItemAtPath:x[1] toPath:x[0] error:NULL]){n++;[l removeObject:x[0]];[l addObject:x[0]];}
    if(l.count>500)[l removeObjectsInRange:NSMakeRange(0,l.count-500)];if(n)[l writeToFile:laisses() atomically:YES];
    [fm removeItemAtPath:carnet() error:NULL];return n;
}
#pragma mark Équipe
/* L’envoi : appelé seulement quand l’utilisateur a dit oui à ce texte. L’adresse vient du mail d’origine, jamais du cerveau. */
static NSString *const ENVOI=@"function run(a){const M=Application('Mail');const m=M.inbox.messages.whose({id:+a[0]})[0];const de=m.replyTo()||m.sender();const x=/<([^<>\\s]+@[^<>\\s]+)>/.exec(de);const adr=x?x[1]:de.trim();"
 "if(!/^[^\\s@,;]+@[^\\s@,;]+$/.test(adr))throw new Error('adresse');const s=m.subject();"
 "const o=M.OutgoingMessage({subject:/^re ?:/i.test(s)?s:'Re: '+s,content:a[1]+'\\n',visible:false});M.outgoingMessages.push(o);o.toRecipients.push(M.Recipient({address:adr}));"
 "if(!o.send())throw new Error('envoi');return 'ok'}";
static NSString *atelier(void){
    NSString *d=[NSHomeDirectory() stringByAppendingPathComponent:@"JARVIS/Équipe"];
    [NSFileManager.defaultManager createDirectoryAtPath:d withIntermediateDirectories:YES attributes:nil error:NULL];return d;
}
static BOOL nomSur(NSString *n){return [n rangeOfString:@"^[\\p{L}\\d][\\p{L}\\d _-]{0,75}\\.(html|py|txt|mblock|mp4|blend)$" options:NSRegularExpressionSearch].location!=NSNotFound;}
/* Jamais par-dessus un fichier existant : « Affiche 2.png ». */
static NSString *libre(NSString *n){
    NSString *f=n;for(int i=2;[NSFileManager.defaultManager fileExistsAtPath:[atelier() stringByAppendingPathComponent:f]]&&i<500;i++)f=[NSString stringWithFormat:@"%@ %d.%@",n.stringByDeletingPathExtension,i,n.pathExtension];
    return f;
}
static BOOL imageSure(NSString *n){return [n rangeOfString:@"^[\\p{L}\\d][\\p{L}\\d _-]{0,75}\\.png$" options:NSRegularExpressionSearch].location!=NSNotFound;}
/* Une image de publication, prise par le photographe (Sources/Photographe.m) et rangée à côté de la page. */
-(void)image:(NSString *)n album:(NSString *)b reponse:(Reponse)r{
    NSArray *p=[b componentsSeparatedByString:@" "],*l=p.count==2?[Photographe images:p[0]]:nil;NSInteger i=[p.lastObject integerValue];
    NSData *o=i>=0&&i<(NSInteger)l.count?l[(NSUInteger)i]:nil;
    if(!imageSure(n)||o.length<8||memcmp(o.bytes,"\x89PNG",4)){r(nil,@"Cette image n’existe plus.");return;}
    NSString *f=libre(n);if([o writeToFile:[atelier() stringByAppendingPathComponent:f] atomically:YES])r(f,nil);else r(nil,@"Je n’ai pas pu enregistrer l’image.");
}
-(void)creation:(NSString *)n contenu:(NSString *)c reponse:(Reponse)r{
    if(!nomSur(n)||[@[@"mp4",@"blend"] containsObject:n.pathExtension]||!c.length||c.length>400000){r(nil,@"Le nom de cette création ne convient pas.");return;}
    NSString *ext=n.pathExtension,*f=libre(n);
    NSData *o=[ext isEqual:@"mblock"]?[[NSData alloc] initWithBase64EncodedString:c options:0]:[c dataUsingEncoding:NSUTF8StringEncoding];   // un projet mBlock est une archive
    if(o.length&&[o writeToFile:[atelier() stringByAppendingPathComponent:f] atomically:YES])r(f,nil);else r(nil,@"Je n’ai pas pu enregistrer la création.");
}
/* Une page s’ouvre dans le navigateur, le reste comme du texte : un programme n’est jamais lancé d’ici. */
-(void)ouvrir:(NSString *)n reponse:(Reponse)r{
    NSString *p=[atelier() stringByAppendingPathComponent:n];
    if(!nomSur(n)||![NSFileManager.defaultManager fileExistsAtPath:p]){r(nil,@"Ce fichier n’existe plus.");return;}
    if([n hasSuffix:@".mblock"]&&![Mains application:@"mBlock"]){   // mBlock en ligne ne sait pas ouvrir un fichier tout seul
        [NSWorkspace.sharedWorkspace activateFileViewerSelectingURLs:@[[NSURL fileURLWithPath:p]]];
        [Mains mblock:@"" reponse:^(id v,NSString *e){r(nil,@"Tes blocs sont prêts. Dans mBlock, clique sur Fichier, puis Ouvrir depuis ton ordinateur, et prends le fichier que je t’ai montré.");}];return;
    }
    NSURL *u=[NSURL fileURLWithPath:p],*app=[n hasSuffix:@".mblock"]?[Mains application:@"mBlock"]:[n hasSuffix:@".html"]?([Mains application:@"Google Chrome"]?:[Mains application:@"Safari"]):[n hasSuffix:@".mp4"]?[Mains application:@"QuickTime Player"]:[n hasSuffix:@".blend"]?[Mains application:@"Blender"]:[Mains application:@"TextEdit"];
    if(!app){r(nil,@"Je n’ai pas trouvé de quoi l’ouvrir.");return;}
    [NSWorkspace.sharedWorkspace openURLs:@[u] withApplicationAtURL:app configuration:[NSWorkspaceOpenConfiguration configuration] completionHandler:^(NSRunningApplication *x,NSError *e){dispatch_async(dispatch_get_main_queue(),^{if(x)r(@"",nil);else r(nil,@"Je n’ai pas pu ouvrir la création.");});}];
}
-(void)calendrier:(void (^)(EKEventStore *s))oui reponse:(Reponse)r{
    if(!self.calendrier)self.calendrier=[EKEventStore new];
    EKEventStore *s=self.calendrier;EKAuthorizationStatus a=[EKEventStore authorizationStatusForEntityType:EKEntityTypeEvent];
    NSString *non=@"Autorise JARVIS à lire ton calendrier : Réglages Système, Confidentialité et sécurité, Calendriers.";
    if(a==EKAuthorizationStatusFullAccess){oui(s);return;}
    if(a!=EKAuthorizationStatusNotDetermined){r(nil,non);return;}
    [s requestFullAccessToEventsWithCompletion:^(BOOL ok,NSError *e){dispatch_async(dispatch_get_main_queue(),^{if(ok)oui(s);else r(nil,non);});}];
}
-(void)agenda:(double)heures reponse:(Reponse)r{
    [self calendrier:^(EKEventStore *s){
        NSDate *debut=[NSCalendar.currentCalendar startOfDayForDate:NSDate.date];
        NSArray *l=[s eventsMatchingPredicate:[s predicateForEventsWithStartDate:debut endDate:[NSDate dateWithTimeIntervalSinceNow:heures*3600] calendars:nil]];
        NSMutableArray *o=[NSMutableArray new];
        for(EKEvent *e in l){
            if(o.count>=60)break;
            [o addObject:@{@"id":e.eventIdentifier?:@"",@"titre":e.title?:@"",@"lieu":e.location?:@"",@"debut":@(round(e.startDate.timeIntervalSince1970*1000)),@"fin":@(round(e.endDate.timeIntervalSince1970*1000)),@"jour":@(e.allDay)}];
        }
        r(json(@{@"evenements":o}),nil);
    } reponse:r];
}
-(void)evenement:(NSString *)titre quand:(NSString *)b reponse:(Reponse)r{
    NSArray *x=[b componentsSeparatedByString:@"|"];NSDateFormatter *f=[NSDateFormatter new];
    f.locale=[NSLocale localeWithLocaleIdentifier:@"en_US_POSIX"];f.dateFormat=@"yyyy-MM-dd'T'HH:mm";
    NSDate *d=[f dateFromString:x.firstObject];NSInteger min=x.count>1?[x[1] integerValue]:60;
    if(!d||!titre.length){r(nil,@"Je n’ai pas compris la date.");return;}
    [self calendrier:^(EKEventStore *s){
        EKEvent *e=[EKEvent eventWithEventStore:s];e.title=titre;e.startDate=d;e.endDate=[d dateByAddingTimeInterval:60*MAX(5,MIN(1440,min?:60))];e.calendar=s.defaultCalendarForNewEvents;
        if(e.calendar&&[s saveEvent:e span:EKSpanThisEvent commit:YES error:NULL])r([titre stringByAppendingString:@", c’est dans ton agenda."],nil);else r(nil,@"Je n’ai pas pu l’ajouter à ton agenda.");
    } reponse:r];
}
/* Un rappel dans la liste « JARVIS » : iCloud l’envoie à l’iPhone, qui sonne comme pour n’importe quel rappel. */
-(void)telephone:(NSString *)texte reponse:(Reponse)r{
    if(!self.calendrier)self.calendrier=[EKEventStore new];
    EKEventStore *s=self.calendrier;NSString *non=@"Pour te prévenir sur ton iPhone, autorise JARVIS dans Réglages Système, Confidentialité et sécurité, Rappels.";
    void (^poser)(void)=^{
        EKCalendar *liste=nil;NSError *e=nil;
        for(EKCalendar *c in [s calendarsForEntityType:EKEntityTypeReminder])if([c.title isEqual:@"JARVIS"]&&c.allowsContentModifications)liste=c;
        if(!liste){
            liste=[EKCalendar calendarForEntityType:EKEntityTypeReminder eventStore:s];liste.title=@"JARVIS";liste.source=s.defaultCalendarForNewReminders.source;
            if(!liste.source||![s saveCalendar:liste commit:YES error:&e])liste=s.defaultCalendarForNewReminders;
        }
        if(!liste){r(nil,@"L’application Rappels n’est pas prête. Ouvre-la une fois.");return;}
        // Deux minutes d’avance : le temps qu’iCloud porte le rappel jusqu’au téléphone.
        NSDate *quand=[NSDate dateWithTimeIntervalSince1970:ceil((NSDate.date.timeIntervalSince1970+120)/60)*60];
        EKReminder *x=[EKReminder reminderWithEventStore:s];x.title=texte;x.calendar=liste;
        x.dueDateComponents=[NSCalendar.currentCalendar components:NSCalendarUnitYear|NSCalendarUnitMonth|NSCalendarUnitDay|NSCalendarUnitHour|NSCalendarUnitMinute fromDate:quand];
        [x addAlarm:[EKAlarm alarmWithAbsoluteDate:quand]];
        if([s saveReminder:x commit:YES error:&e])r(@"",nil);else r(nil,@"Je n’ai pas pu prévenir ton iPhone.");
    };
    EKAuthorizationStatus a=[EKEventStore authorizationStatusForEntityType:EKEntityTypeReminder];
    if(a==EKAuthorizationStatusFullAccess){poser();return;}
    if(a!=EKAuthorizationStatusNotDetermined){r(nil,non);return;}
    [s requestFullAccessToRemindersWithCompletion:^(BOOL ok,NSError *e){dispatch_async(dispatch_get_main_queue(),^{if(ok)poser();else r(nil,non);});}];
}
#pragma mark Fond d’écran
static BOOL image(NSString *p){return [@[@"jpg",@"jpeg",@"png",@"heic",@"webp",@"tiff"] containsObject:p.pathExtension.lowercaseString];}
-(BOOL)poser:(NSURL *)u{
    NSURL *vieux=[NSWorkspace.sharedWorkspace desktopImageURLForScreen:NSScreen.mainScreen];BOOL ok=NO;
    for(NSScreen *e in NSScreen.screens)if([NSWorkspace.sharedWorkspace setDesktopImageURL:u forScreen:e options:@{} error:NULL])ok=YES;
    if(ok&&vieux)self.avant=vieux;
    return ok;
}
/* Une image de l’utilisateur dont le nom contient ces mots, sinon une image fournie avec macOS. */
static NSURL *surLeMac(NSString *mots){
    NSFileManager *fm=NSFileManager.defaultManager;NSString *n=plier(mots.stringByDeletingPathExtension),*m=NSHomeDirectory();
    if(n.length<3)return nil;
    for(NSString *d in @[@"/System/Library/Desktop Pictures",@"/System/Library/Desktop Pictures/Solid Colors",[m stringByAppendingPathComponent:@"Downloads"],[m stringByAppendingPathComponent:@"Downloads/Images"],[m stringByAppendingPathComponent:@"Desktop"],[m stringByAppendingPathComponent:@"Pictures"]])
        for(NSString *x in [fm contentsOfDirectoryAtPath:d error:NULL])
            if(image(x)&&([plier(x.stringByDeletingPathExtension) isEqual:n]||(n.length>4&&[plier(x) containsString:n])))return [NSURL fileURLWithPath:[d stringByAppendingPathComponent:x]];
    return nil;
}
static NSURL *auHasard(NSURL *actuel){
    NSString *d=@"/System/Library/Desktop Pictures";NSMutableArray *l=[NSMutableArray new];
    for(NSString *x in [NSFileManager.defaultManager contentsOfDirectoryAtPath:d error:NULL]){
        NSString *p=[d stringByAppendingPathComponent:x];if(image(x)&&![p isEqual:actuel.path])[l addObject:p];
    }
    return l.count?[NSURL fileURLWithPath:l[arc4random_uniform((uint32_t)l.count)]]:nil;
}
/* Une belle photo libre : Wikimedia Commons, seulement parmi celles que sa communauté a classées « images de qualité ». */
-(void)photo:(NSString *)mots fin:(void (^)(NSURL *))fin{
    NSURLComponents *c=[NSURLComponents componentsWithString:@"https://commons.wikimedia.org/w/api.php"];NSMutableArray *q=[NSMutableArray new];
    NSDictionary *p=@{@"action":@"query",@"format":@"json",@"generator":@"search",@"gsrnamespace":@"6",@"gsrlimit":@"30",@"gsrsearch":[mots stringByAppendingString:@" incategory:Quality_images"],@"prop":@"imageinfo",@"iiprop":@"url|size|mime",@"iiurlwidth":@"3840"};
    for(NSString *k in p)[q addObject:[NSURLQueryItem queryItemWithName:k value:p[k]]];
    c.queryItems=q;
    NSURLSession *web=NSURLSession.sharedSession;
    void (^rendre)(NSURL *)=^(NSURL *u){dispatch_async(dispatch_get_main_queue(),^{fin(u);});};
    NSMutableURLRequest *(^page)(NSURL *)=^(NSURL *u){NSMutableURLRequest *r=[NSMutableURLRequest requestWithURL:u];[r setValue:@"JARVIS/2.8 (assistant personnel macOS)" forHTTPHeaderField:@"User-Agent"];r.timeoutInterval=40;return r;};
    [[web dataTaskWithRequest:page(c.URL) completionHandler:^(NSData *d,NSURLResponse *r,NSError *e){
        NSDictionary *j=d?[NSJSONSerialization JSONObjectWithData:d options:0 error:NULL]:nil;NSMutableArray *l=[NSMutableArray new];
        NSDictionary *pages=[j isKindOfClass:NSDictionary.class]&&[j[@"query"] isKindOfClass:NSDictionary.class]?j[@"query"][@"pages"]:nil;
        if([pages isKindOfClass:NSDictionary.class])for(NSString *k in pages){
            NSArray *infos=pages[k][@"imageinfo"];NSDictionary *i=[infos isKindOfClass:NSArray.class]?infos.firstObject:nil;
            double w=[i[@"width"] doubleValue],h=[i[@"height"] doubleValue];
            NSURL *u=[NSURL URLWithString:Texte(i[@"thumburl"])];
            if(w>=2400&&h>0&&w/h>=1.3&&w/h<=2.4&&[i[@"mime"] isEqual:@"image/jpeg"]&&[u.scheme isEqual:@"https"]&&[u.host isEqual:@"upload.wikimedia.org"])[l addObject:u];
        }
        if(!l.count){rendre(nil);return;}
        [[web dataTaskWithRequest:page(l[arc4random_uniform((uint32_t)l.count)]) completionHandler:^(NSData *im,NSURLResponse *r2,NSError *e2){
            NSInteger code=[r2 isKindOfClass:NSHTTPURLResponse.class]?((NSHTTPURLResponse *)r2).statusCode:0;
            if(code!=200||im.length<20000||im.length>40000000||![[NSImage alloc] initWithData:im]){rendre(nil);return;}
            NSString *dos=[NSHomeDirectory() stringByAppendingPathComponent:@"Library/Application Support/JARVIS/Fonds"];
            [NSFileManager.defaultManager createDirectoryAtPath:dos withIntermediateDirectories:YES attributes:nil error:NULL];
            NSString *f=[dos stringByAppendingPathComponent:[NSUUID.UUID.UUIDString stringByAppendingPathExtension:@"jpg"]];
            rendre([im writeToFile:f atomically:YES]?[NSURL fileURLWithPath:f]:nil);
        }] resume];
    }] resume];
}
-(void)fond:(NSString *)a mots:(NSString *)b reponse:(Reponse)r{
    if([a isEqual:@"precedent"]){
        if(self.avant&&[self poser:self.avant])r(@"J’ai remis l’ancien fond d’écran.",nil);else r(nil,@"Je n’ai pas gardé l’ancien fond d’écran.");
        return;
    }
    if(!a.length){
        NSURL *u=auHasard([NSWorkspace.sharedWorkspace desktopImageURLForScreen:NSScreen.mainScreen]);
        if(u){if([self poser:u])r(@"J’ai changé ton fond d’écran. S’il ne te plaît pas, dis-moi ce que tu aimes.",nil);else r(nil,@"macOS a refusé de changer le fond d’écran.");return;}
    }
    NSURL *u=surLeMac(a)?:surLeMac(b);
    if(u&&[self poser:u]){r(@"J’ai changé ton fond d’écran.",nil);return;}
    [self photo:b.length?b:a.length?a:@"landscape mountain" fin:^(NSURL *p){
        if(p&&[self poser:p])r(@"J’ai mis un nouveau fond d’écran. Si tu veux l’ancien, dis : remets l’ancien fond d’écran.",nil);
        else r(nil,[NSString stringWithFormat:@"Je n’ai pas trouvé de belle image pour %@. Essaie avec un autre mot.",a.length?a:@"ça"]);
    }];
}
+(NSArray *)actions{return @[@"lireMails",@"mailsRecents",@"drapeau",@"ranger",@"rangerStop",@"etatMac",@"fond",@"creation",@"ouvrirCreation",@"agenda",@"evenement",@"envoyerMail",@"annonces",@"ouvrirMail",@"telephone",@"leboncoin",@"leboncoinAdresse",@"leboncoinOuvrir",@"lireCreation",@"creationImage",@"montrerCreation",@"canvaOuvrir"];}
/* La vraie page de recherche de Leboncoin, dans la région choisie dans les réglages (sinon toute la France), les plus récentes d'abord. Toujours leboncoin.fr, quoi que l’utilisateur demande. */
+(NSDictionary *)regions{   // Leboncoin garde les anciennes régions, dans cet ordre
    NSArray *l=@[@"Alsace",@"Aquitaine",@"Auvergne",@"Basse-Normandie",@"Bourgogne",@"Bretagne",@"Centre",@"Champagne-Ardenne",@"Corse",@"Franche-Comté",@"Haute-Normandie",@"Île-de-France",@"Languedoc-Roussillon",@"Limousin",@"Lorraine",@"Midi-Pyrénées",@"Nord-Pas-de-Calais",@"Pays de la Loire",@"Picardie",@"Poitou-Charentes",@"Provence-Alpes-Côte d’Azur",@"Rhône-Alpes",@"Guadeloupe",@"Martinique",@"Guyane",@"La Réunion"];
    NSMutableDictionary *d=[NSMutableDictionary new];
    [l enumerateObjectsUsingBlock:^(NSString *n,NSUInteger i,BOOL *stop){d[n]=@(i+1);}];return d;
}
+(NSURL *)recherche:(NSString *)quoi prix:(int)prix{
    NSURLComponents *c=[NSURLComponents componentsWithString:@"https://www.leboncoin.fr/recherche"];
    NSNumber *ou=[self regions][[Reglages lire:@"region"]];
    NSMutableArray *l=[@[[NSURLQueryItem queryItemWithName:@"text" value:quoi.length>60?[quoi substringToIndex:60]:quoi],[NSURLQueryItem queryItemWithName:@"price" value:[NSString stringWithFormat:@"min-%d",MAX(1,prix)]],[NSURLQueryItem queryItemWithName:@"sort" value:@"time"],[NSURLQueryItem queryItemWithName:@"order" value:@"desc"]] mutableCopy];
    if(ou)[l addObject:[NSURLQueryItem queryItemWithName:@"locations" value:[NSString stringWithFormat:@"r_%@",ou]]];
    c.queryItems=l;
    return c.URL;
}
-(void)agir:(NSString *)k valeur:(NSString *)a second:(NSString *)b reponse:(Reponse)r{
    if([k isEqual:@"telephone"]){if(a.length)[self telephone:a.length>240?[a substringToIndex:240]:a reponse:r];else r(nil,@"Rien à envoyer.");return;}
    if([k isEqual:@"leboncoin"]){
        if([NSWorkspace.sharedWorkspace openURL:[Intendant recherche:@"console" prix:(int)[Reglages nombre:@"chineurPrix"]]])
            r([NSString stringWithFormat:@"J’ai ouvert Leboncoin%@, %d euros au maximum. Connecte-toi, change la recherche si tu veux, et clique sur Sauvegarder la recherche. Ensuite, dans Mes recherches, clique sur l’enveloppe. Après ça, je surveille toute seule.",[[Reglages lire:@"region"] length]?@", dans ta région":@"",(int)[Reglages nombre:@"chineurPrix"]],nil);
        else r(nil,@"Le navigateur ne répond pas.");
        return;
    }
    if([k isEqual:@"leboncoinAdresse"]){r([Intendant recherche:a prix:b.intValue].absoluteString,nil);return;}   // les Chineurs la lisent dans leur navigateur
    if([k isEqual:@"leboncoinOuvrir"]){
        if([NSWorkspace.sharedWorkspace openURL:[Intendant recherche:a prix:b.intValue]])r(@"J’ouvre la recherche.",nil);else r(nil,@"Le navigateur ne répond pas.");
        return;
    }
    if([k isEqual:@"ouvrirMail"]){
        if(!a.longLongValue){r(nil,@"Je ne retrouve plus ce mail.");return;}
        lancer(@"/usr/bin/osascript",@[@"-e",[NSString stringWithFormat:@"tell application \"Mail\"\nopen (first message of inbox whose id is %lld)\nactivate\nend tell",a.longLongValue]],^(int c,NSString *s){if(c==0)r(@"",nil);else r(nil,@"Je ne retrouve plus ce mail.");});return;
    }
    if([k isEqual:@"lireMails"]||[k isEqual:@"annonces"]||[k isEqual:@"mailsRecents"]){
        BOOL ouvert=[NSRunningApplication runningApplicationsWithBundleIdentifier:@"com.apple.mail"].count>0;
        if(!ouvert&&([a isEqual:@"auto"]||[k isEqual:@"mailsRecents"])){   // Mail est ouvert une seule fois, caché ; si l’utilisateur le ferme, on le laisse fermé
            if(!self.lance){self.lance=YES;lancer(@"/usr/bin/open",@[@"-g",@"-j",@"-b",@"com.apple.mail"],^(int c,NSString *s){});}
            r(@"{\"attente\":true}",nil);return;
        }
        mail([k isEqual:@"annonces"]?ANNONCES:[k isEqual:@"mailsRecents"]?RECENTS:LIRE,@[[k isEqual:@"mailsRecents"]?@"10":@"15"],r);return;
    }
    if([k isEqual:@"creation"]){[self creation:a contenu:b reponse:r];return;}
    if([k isEqual:@"lireCreation"]){
        NSString *p=[atelier() stringByAppendingPathComponent:a];
        NSString *s=nomSur(a)?[NSString stringWithContentsOfFile:p encoding:NSUTF8StringEncoding error:NULL]:nil;
        if(s.length)r(s,nil);else r(nil,@"Ce fichier n’existe plus.");
        return;
    }
    if([k isEqual:@"creationImage"]){[self image:a album:b reponse:r];return;}
    if([k isEqual:@"montrerCreation"]){   // montrées dans le Finder, prêtes à glisser ailleurs
        NSMutableArray *l=[NSMutableArray new];
        for(NSString *n in [a componentsSeparatedByString:@"\n"]){NSString *p=[atelier() stringByAppendingPathComponent:n];if(imageSure(n)&&[NSFileManager.defaultManager fileExistsAtPath:p])[l addObject:[NSURL fileURLWithPath:p]];}
        if(!l.count){r(nil,@"Ces images n’existent plus.");return;}
        [NSWorkspace.sharedWorkspace activateFileViewerSelectingURLs:l];r(@"",nil);return;
    }
    if([k isEqual:@"canvaOuvrir"]){   // toujours cette adresse. JARVIS n’a pas accès au compte Canva : l’utilisateur se connecte lui-même
        if([NSWorkspace.sharedWorkspace openURL:[NSURL URLWithString:@"https://www.canva.com/"]])r(@"",nil);else r(nil,@"Le navigateur ne répond pas.");return;
    }
    if([k isEqual:@"ouvrirCreation"]){[self ouvrir:a reponse:r];return;}
    if([k isEqual:@"agenda"]){[self agenda:MAX(1,MIN(240,a.doubleValue)) reponse:r];return;}
    if([k isEqual:@"evenement"]){[self evenement:a quand:b reponse:r];return;}
    if([k isEqual:@"envoyerMail"]){
        if(!a.longLongValue||!b.length||b.length>2000){r(nil,@"Cette réponse ne peut pas partir.");return;}
        mail(ENVOI,@[[NSString stringWithFormat:@"%lld",a.longLongValue],b],^(id v,NSString *e){if(e)r(nil,@"La réponse n’est pas partie. Ouvre Mail pour vérifier.");else r(@"",nil);});return;
    }
    if([k isEqual:@"fond"]){[self fond:a mots:b reponse:r];return;}
    if([k isEqual:@"drapeau"]){mail(DRAPEAU,@[[NSString stringWithFormat:@"%lld",a.longLongValue],[NSString stringWithFormat:@"%d",MAX(0,MIN(6,b.intValue))]],r);return;}
    if([k isEqual:@"ranger"]||[k isEqual:@"rangerStop"]){
        BOOL seul=[a isEqual:@"auto"],stop=[k isEqual:@"rangerStop"];
        dispatch_async(dispatch_get_global_queue(QOS_CLASS_UTILITY,0),^{
            NSUInteger n=stop?remettre():ranger(seul?@"Téléchargements":a,seul?86400:60,seul);   // tout seul : jamais un fichier du jour
            dispatch_async(dispatch_get_main_queue(),^{
                if(seul)r(json(@{@"n":@(n)}),nil);
                else if(stop)r(n?[NSString stringWithFormat:@"J’ai remis %lu fichier%@ à sa place.",(unsigned long)n,n>1?@"s":@""]:@"Il n’y a pas de rangement à annuler.",nil);
                else r(n?[NSString stringWithFormat:@"J’ai rangé %lu fichier%@, par type. Tu peux dire : annule le rangement.",(unsigned long)n,n>1?@"s":@""]:@"Il n’y avait rien à ranger.",nil);
            });
        });return;
    }
    lancer(@"/usr/bin/pmset",@[@"-g",@"batt"],^(int c,NSString *s){   // etatMac
        NSRange p=[s rangeOfString:@"[0-9]{1,3}%" options:NSRegularExpressionSearch];
        NSNumber *o=nil;[[NSURL fileURLWithPath:NSHomeDirectory()] getResourceValue:&o forKey:NSURLVolumeAvailableCapacityForImportantUsageKey error:NULL];
        r(json(@{@"libre":o?@(o.doubleValue/1e9):@(-1),@"batterie":p.location==NSNotFound?@(-1):@([s substringWithRange:p].intValue),@"secteur":@([s containsString:@"AC Power"])}),nil);
    });
}
@end

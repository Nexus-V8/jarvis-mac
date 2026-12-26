/* Correction 4 : sur macOS 27, « Accessibilité » s'appelle « Ignorer les protections du système et des apps ».
   Les textes et les boutons de JARVIS doivent dire le bon nom, et ouvrir le bon panneau.
   Un essai compare même le nom de JARVIS à celui que macOS donne à son propre réglage (lu dans les ressources du système : lecture seule,
   rien n'est ouvert ni modifié). Ce qu'aucun essai ne peut faire ici : cliquer sur le bouton et voir quel panneau s'ouvre. */
const test=require('node:test'),assert=require('node:assert/strict'),cp=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const RACINE=path.join(__dirname,'..');
const lire=f=>fs.readFileSync(path.join(RACINE,f),'utf8');
const NOM='Ignorer les protections du système et des apps';
const surMac=process.platform==='darwin'&&fs.existsSync('/usr/bin/xcrun');
const EXT='/System/Library/ExtensionKit/Extensions/SecurityPrivacyExtension.appex/Contents';

/* ---------- le nom, selon la version de macOS ---------- */
let dossier=null,bin=null;
function construire(){
  if(bin)return bin;
  dossier=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'jarvis-systeme-test-'));
  const out=path.join(dossier,'harnais'),FW=['Cocoa','WebKit','AVFoundation','Speech','JavaScriptCore','QuartzCore','ApplicationServices'].flatMap(x=>['-framework',x]);
  const c=cp.spawnSync('/usr/bin/xcrun',['--sdk','macosx','clang','-fobjc-arc','-fblocks','-O1','-Wno-deprecated-declarations','-mmacosx-version-min=14.0','-I',path.join(RACINE,'Sources'),path.join(RACINE,'Sources','Systeme.m'),path.join(RACINE,'Tests','systeme-harness.m'),...FW,'-o',out],{encoding:'utf8'});
  assert.equal(c.status,0,'compilation de Sources/Systeme.m :\n'+c.stderr);return bin=out;
}
const V=(a,b=0,c=0)=>{const r=cp.spawnSync(construire(),[String(a),String(b),String(c)],{encoding:'utf8',timeout:20000});assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout)};
test.after(()=>{if(dossier)fs.rmSync(dossier,{recursive:true,force:true})});
const mc={skip:!surMac&&'macOS seulement'};

test('Le nom du réglage suit la version de macOS : l’ancien jusqu’à 26, le nouveau dès 27',mc,()=>{
  for(const [a,b,c] of [[13,0,0],[14,0,0],[15,6,1],[26,0,0],[26,4,1],[26,99,99]])assert.equal(V(a,b,c).nom,'Accessibilité',a+'.'+b+'.'+c);
  for(const [a,b,c] of [[27,0,0],[27,2,0],[27,3,0],[27,3,1],[28,0,0],[30,1,2]])assert.equal(V(a,b,c).nom,NOM,a+'.'+b+'.'+c);
  assert.equal(V(27,3,1).phrase,`Réglages Système, Confidentialité et sécurité, « ${NOM} »`);assert.equal(V(26,0,0).phrase,'Réglages Système, Confidentialité et sécurité, « Accessibilité »');
});

/* ---------- le nom de JARVIS est bien celui que macOS affiche ---------- */
const major=surMac?+cp.spawnSync('/usr/bin/sw_vers',['-productVersion'],{encoding:'utf8'}).stdout.split('.')[0]:0;
const pretMac=surMac&&major>=27&&fs.existsSync(EXT+'/Resources/Localizable.loctable');
test('Le nom utilisé par JARVIS est exactement celui que ce macOS donne à son réglage, et l’autre panneau « Accessibilité » n’est pas confondu',{skip:!pretMac&&'macOS 27 ou plus seulement (lecture des ressources de Réglages Système)'},()=>{
  const j=JSON.parse(cp.spawnSync('/usr/bin/plutil',['-convert','json','-o','-',EXT+'/Resources/Localizable.loctable'],{encoding:'utf8',maxBuffer:64e6}).stdout);
  assert.equal(j.fr.ACCESSIBILITY,NOM,'le titre du panneau, en français, dans Réglages Système');
  assert.equal(j.fr.ACCESSIBILITY_APPS,'Accessibilité','un AUTRE panneau porte le mot « Accessibilité » : ce n’est pas celui de JARVIS');assert.notEqual(j.fr.ACCESSIBILITY,j.fr.ACCESSIBILITY_APPS);
  assert.match(j.fr.ACCESSIBILITY_PANE_HEADER,/prendre le contrôle total de votre Mac/,'c’est bien le panneau qui laisse une app contrôler le Mac');
  const b=fs.readFileSync(EXT+'/MacOS/SecurityPrivacyExtension');
  assert.ok(b.includes(Buffer.from('Privacy_Accessibility\0')),'l’adresse interne que JARVIS ouvre existe toujours');assert.ok(b.includes(Buffer.from('Privacy_AccessibilityApps\0')),'et l’autre panneau a la sienne, différente');
  assert.match(lire('Sources/Systeme.m'),new RegExp('@"'+NOM+'"'),'le nom est écrit dans Systeme.m');
});

/* ---------- les boutons ---------- */
test('Le bouton ouvre le bon panneau, jamais le panneau « Accessibilité » des aides d’accessibilité',()=>{
  const m=lire('Sources/main.m');
  assert.match(m,/@"accessibilite":@"x-apple\.systempreferences:com\.apple\.preference\.security\?Privacy_Accessibility"/);
  assert.doesNotMatch(m+lire('Sources/Mains.m')+lire('Sources/Messagerie.m'),/Privacy_AccessibilityApps/,'l’autre panneau n’est jamais ouvert');
  assert.match(m,/if\(\[d\[@"quoi"\] isEqual:@"accessibilite"\]&&!AXIsProcessTrusted\(\)\)AXIsProcessTrustedWithOptions\(/,'macOS affiche aussi sa propre demande, comme avant');
});

/* ---------- les textes ---------- */
test('Aucun texte de JARVIS ne donne l’ancien nom comme s’il était encore le bon',()=>{
  const sources=fs.readdirSync(path.join(RACINE,'Sources')).filter(f=>f.endsWith('.m')&&f!=='Systeme.m');
  const IDENTIFIANTS=/AXManualAccessibility|accessibilityDescription|accessibilityDisplay|nomAccessibilite|phraseAccessibilite|Privacy_Accessibility|kAXTrusted/;
  const mauvais=[];
  for(const f of sources)lire('Sources/'+f).split('\n').forEach((l,i)=>{if(/accessibilit/i.test(l)&&!IDENTIFIANTS.test(l.replace(/«[^»]*»/g,'')))mauvais.push('Sources/'+f+':'+(i+1)+' '+l.trim().slice(0,100))});
  assert.deepEqual(mauvais,[],'« Accessibilité » en dur dans un texte');
  for(const f of ['Mains.m','Messagerie.m'])assert.doesNotMatch(lire('Sources/'+f),/Confidentialité et sécurité, Accessibilité|autorisation Accessibilité/);
  for(const f of fs.readdirSync(path.join(RACINE,'Cerveau')).filter(x=>x.endsWith('.js')))assert.doesNotMatch(lire('Cerveau/'+f),/Accessibilit/,'Cerveau/'+f);
  const ui=lire('Interface/reglages.js').split('\n').filter(l=>/Accessibilit/.test(l));
  assert.ok(ui.length>=1);for(const l of ui)assert.match(l,/m\.nomAx/,'le texte vient du Mac (nomAx), l’ancien nom n’est qu’un repli : '+l.slice(0,80));
  assert.doesNotMatch(lire('Interface/index.html'),/Accessibilit/);
});
test('LISEZ-MOI : le nouveau nom partout, l’ancien seulement quand il est expliqué',()=>{
  const l=lire('LISEZ-MOI.md').split('\n').filter(x=>/Accessibilit/.test(x));
  assert.ok(l.length>=3,'les trois endroits sont bien là');
  for(const x of l)assert.ok(x.includes(NOM),'ligne sans le nouveau nom : '+x.slice(0,100));
  assert.ok(l.some(x=>/avant macOS 27/.test(x)),'l’ancien nom est expliqué');assert.ok(l.some(x=>/aussi un autre panneau nommé « Accessibilité »/.test(x)),'le panneau qui porte le même mot est signalé');
});
test('Les réglages affichent le nom donné par le Mac, avec l’ancien nom en repli et en explication',()=>{
  const j=lire('Interface/reglages.js');
  assert.match(j,/\[m\.nomAx\|\|'Accessibilité','Pour écrire, cliquer, gérer la musique et la luminosité'\+\(m\.nomAx&&m\.nomAx!=='Accessibilité'\?' \(s’appelait « Accessibilité » avant macOS 27\)':''\),m\.ax,'accessibilite'\]/);
  assert.match(j,new RegExp("machine:\\{cpu:'Apple Silicon',ram:16,os:'\\(aperçu\\)',ax:false,nomAx:'"+NOM+"'"),'l’aperçu montre le nouveau nom');
  assert.match(lire('Sources/Mains.m'),/@"ax":@\(AXIsProcessTrusted\(\)\),@"nomAx":\[Systeme nomAccessibilite\]/,'le Mac envoie son nom à l’écran des réglages');
  assert.match(lire('Sources/Mains.m'),/\[Systeme phraseAccessibilite\]\]\);return NO;/,'le message « il me faut ton autorisation » donne le bon chemin');
  assert.match(lire('Sources/Messagerie.m'),/\[Systeme nomAccessibilite\]\]\);return;/);assert.match(lire('Installer.command'),/Appairage EtatReel Systeme Reglages\)/,'le nouveau fichier est compilé par l’installateur');
  const apercu=lire('Apercu-Reglages.html');assert.ok(apercu.includes("nomAx:'"+NOM+"'"),'l’aperçu à ouvrir dans un navigateur est à jour (node Outils/assembler.cjs)');
});

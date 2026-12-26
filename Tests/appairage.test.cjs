/* Correction 2 : le code qui relie l'iPhone reste le même dix minutes, même si JARVIS redémarre ; Camille est prévenu quand il n'est plus bon ;
   et le résultat reste écrit dans les réglages.
   Les essais compilent le vrai Sources/Appairage.m et lui donnent une fausse horloge : aucun message n'est lu, rien n'est écrit sur le disque.
   Ce que ces essais ne peuvent PAS voir : la lecture réelle de Messages sur ce Mac (voir les essais en vrai avec Camille). */
const test=require('node:test'),assert=require('node:assert/strict'),cp=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const RACINE=path.join(__dirname,'..');
const surMac=process.platform==='darwin'&&fs.existsSync('/usr/bin/xcrun');
const mc={skip:!surMac&&'macOS seulement'};
let dossier=null,bin=null;
function construire(){
  if(bin)return bin;
  dossier=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'jarvis-appairage-test-'));
  const out=path.join(dossier,'harnais'),FW=['Cocoa','WebKit','AVFoundation','Speech','JavaScriptCore','QuartzCore','ApplicationServices'].flatMap(f=>['-framework',f]);
  const c=cp.spawnSync('/usr/bin/xcrun',['--sdk','macosx','clang','-fobjc-arc','-fblocks','-O1','-Wno-deprecated-declarations','-mmacosx-version-min=14.0','-I',path.join(RACINE,'Sources'),path.join(RACINE,'Sources','Appairage.m'),path.join(RACINE,'Tests','appairage-harness.m'),...FW,'-o',out],{encoding:'utf8'});
  assert.equal(c.status,0,'compilation de Sources/Appairage.m :\n'+c.stderr);
  return bin=out;
}
const A=c=>{const r=cp.spawnSync(construire(),[JSON.stringify(c)],{encoding:'utf8',timeout:20000});assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout)};
test.after(()=>{if(dossier)fs.rmSync(dossier,{recursive:true,force:true})});
const T=1_800_000_000;   // une heure de départ, en secondes

test('Un code neuf : quatre chiffres, valable dix minutes, avec son repère dans Messages',mc,()=>{
  const r=A({fn:'demander',stock:{},ligne:500,now:T,hasard:4321});
  assert.deepEqual(r,{repris:false,reste:600,stock:{apres:500,code:'5321',fin:T+600}});
  for(const h of [0,1,8999,9000,9001,123456789,4294967295]){const c=A({fn:'demander',stock:{},ligne:1,now:T,hasard:h}).stock.code;assert.match(c,/^[1-9]\d{3}$/,'hasard '+h+' → '+c)}
  assert.equal(A({fn:'demander',stock:{},ligne:1,now:T,hasard:0}).stock.code,'1000');assert.equal(A({fn:'demander',stock:{},ligne:1,now:T,hasard:8999}).stock.code,'9999');
});

test('Il redemande dans les dix minutes : le MÊME code, avec son repère d’origine, même après un redémarrage',mc,()=>{
  const premier=A({fn:'demander',stock:{},ligne:500,now:T,hasard:4321}).stock;
  // JARVIS redémarre : le stock est relu tel quel sur le disque (ici, il passe par du JSON).
  const relu=JSON.parse(JSON.stringify(premier));
  for(const [apres,ligneDepuis] of [[1,900],[240,901],[599,1200]]){
    const r=A({fn:'demander',stock:relu,ligne:ligneDepuis,now:T+apres,hasard:9});
    assert.equal(r.repris,true,apres+' s');assert.deepEqual(r.stock,premier,'le code, son repère (500, pas '+ligneDepuis+') et son heure ne changent pas');assert.equal(r.reste,600-apres);
  }
  const fin=A({fn:'demander',stock:relu,ligne:1300,now:T+600,hasard:9});
  assert.equal(fin.repris,false,'à la dixième minute pile, il est périmé');assert.equal(fin.stock.code,'1009');assert.equal(fin.stock.fin,T+1200);assert.equal(fin.stock.apres,1300,'un nouveau code a son propre repère');
  assert.equal(A({fn:'demander',stock:relu,ligne:1,now:T+86400*30,hasard:5}).repris,false,'un mois plus tard');
});

test('Le code se périme à la seconde près, et JARVIS ne se fie jamais à l’horloge de démarrage du Mac',mc,()=>{
  const s={code:'5321',apres:500,fin:T+600};
  for(const [dt,etat] of [[0,'attente'],[1,'attente'],[599,'attente'],[600,'expire'],[601,'expire'],[3600,'expire']])assert.equal(A({fn:'etat',stock:s,now:T+dt}),etat,dt+' s');
  assert.equal(A({fn:'etat',stock:{},now:T}),'');assert.equal(A({fn:'etat',stock:{resultat:'expire',fin:T},now:T+5}),'','sans code, rien n’attend');
});

test('Quand il n’est plus bon, Camille en est prévenu UNE seule fois, et le résultat reste écrit',mc,()=>{
  const s={code:'5321',apres:500,fin:T+600};
  let r=A({fn:'expirer',stock:s,now:T+300});assert.deepEqual(r,{annonce:false,stock:s},'avant l’heure : rien ne change, rien n’est dit');
  r=A({fn:'expirer',stock:s,now:T+600});assert.equal(r.annonce,true);assert.deepEqual(r.stock,{fin:T+600,resultat:'expire',annonce:true},'plus de code, mais le résultat « expiré » reste');
  const suite=A({fn:'expirer',stock:r.stock,now:T+605});assert.equal(suite.annonce,false,'pas de deuxième annonce');assert.deepEqual(suite.stock,r.stock);
  assert.equal(A({fn:'expirer',stock:r.stock,now:T+86400}).annonce,false);
  // JARVIS était éteint pendant l'expiration, et se rallume bien plus tard : il prévient au premier regard.
  const tard=A({fn:'expirer',stock:s,now:T+7200});assert.equal(tard.annonce,true);assert.equal(tard.stock.resultat,'expire');
  assert.equal(A({fn:'expirer',stock:{},now:T}).annonce,false);assert.equal(A({fn:'expirer',stock:null,now:T}).annonce,false);
});

test('Les réglages écrivent le résultat : code en attente, expiré, refusé, ou rien',mc,()=>{
  const heure=(t,tz)=>new Intl.DateTimeFormat('fr-FR',{hour:'numeric',minute:'2-digit',hourCycle:'h23',timeZone:tz}).format(new Date(t*1000)).replace(':',' h ').replace(/^(\d+) h (\d\d)$/,'$1 h $2');
  const fin=T+600;
  for(const tz of ['Europe/Paris','Asia/Dubai','America/New_York','UTC']){
    const h=heure(fin,tz);
    assert.equal(A({fn:'texte',stock:{code:'5321',apres:1,fin},now:T+100,tz}),`Code en attente : 5 3 2 1. Envoie ces quatre chiffres à ton propre numéro, avant ${h}.`,tz);
    assert.equal(A({fn:'texte',stock:{resultat:'expire',fin},now:T+9000,tz}),`Le code a expiré à ${h}. Clique sur « Relier mon iPhone » pour en avoir un nouveau.`,tz);
    assert.equal(A({fn:'texte',stock:{code:'5321',apres:1,fin},now:T+9000,tz}),`Le code a expiré à ${h}. Clique sur « Relier mon iPhone » pour en avoir un nouveau.`,'un code périmé pas encore traité est déjà dit périmé : '+tz);
  }
  // L'après-midi se dit sur 24 heures : « 15 h », jamais « 3 h ».
  for(const [dec,tz] of [[6*3600,'Europe/Paris'],[6*3600,'UTC'],[10*3600+1800,'Asia/Dubai']]){
    const h=heure(T+dec+600,tz);assert.match(h,/^(?:1[3-9]|2[0-3]) h \d\d$/,'l’exemple est bien un horaire d’après-midi : '+h);
    assert.equal(A({fn:'texte',stock:{code:'5321',apres:1,fin:T+dec+600},now:T+dec,tz}),`Code en attente : 5 3 2 1. Envoie ces quatre chiffres à ton propre numéro, avant ${h}.`,h);
  }
  assert.equal(A({fn:'texte',stock:{resultat:'refuse'},now:T,tz:'UTC'}),'Rien n\'a été relié : tu as répondu Non. Clique sur « Relier mon iPhone », puis envoie le code à ton propre numéro.');
  assert.equal(A({fn:'texte',stock:{},now:T,tz:'UTC'}),'','rien de spécial : l’écran garde son texte habituel');
  assert.equal(A({fn:'texte',stock:{resultat:'expire'},now:T,tz:'UTC'}),'Le code a expiré à l\'heure prévue. Clique sur « Relier mon iPhone » pour en avoir un nouveau.');
  assert.equal(A({fn:'texte',stock:{code:'0042',apres:1,fin:T+60},now:T,tz:'UTC'}).slice(0,26),'Code en attente : 0 0 4 2.','le zéro de tête est dit');
});

test('Relié, refusé, ou nouvelle demande : le stock suit',mc,()=>{
  const s={code:'5321',apres:500,fin:T+600};
  assert.deepEqual(A({fn:'termine',stock:s,resultat:''}),{},'relié : plus rien à garder, plus rien à afficher');
  assert.deepEqual(A({fn:'termine',stock:s,resultat:'refuse'}),{resultat:'refuse',fin:T+600},'refusé : le résultat reste écrit');
  assert.deepEqual(A({fn:'termine',stock:s,resultat:'n’importe quoi'}),{},'un résultat inconnu n’est pas gardé');
  const apresRefus=A({fn:'demander',stock:{resultat:'refuse',fin:T+600},ligne:700,now:T+60,hasard:77});
  assert.equal(apresRefus.repris,false);assert.deepEqual(apresRefus.stock,{apres:700,code:'1077',fin:T+660},'un nouveau code efface l’ancien résultat');
  const apresExpire=A({fn:'demander',stock:{resultat:'expire',fin:T,annonce:true},ligne:9,now:T+9000,hasard:1});assert.ok(!('resultat' in apresExpire.stock)&&!('annonce' in apresExpire.stock));
});

test('Un stock abîmé ou falsifié ne vaut rien : jamais de code sans heure, jamais de résultat inventé',mc,()=>{
  const n=s=>A({fn:'nettoyer',stock:s});
  assert.deepEqual(n({code:'5321',apres:500,fin:T+600}),{code:'5321',apres:500,fin:T+600});
  const table=[[null,{}],[[],{}],['texte',{}],[42,{}],[{code:'12'},{}],[{code:'12345'},{}],[{code:'abcd'},{}],[{code:'５３２１',apres:1,fin:T},{apres:1,fin:T}],[{code:'5321'},{}],[{code:'5321',apres:1},{apres:1}],[{code:'5321',fin:T},{fin:T}],[{code:'5321',apres:'1',fin:T},{fin:T}],[{code:5321,apres:1,fin:T},{apres:1,fin:T}],[{code:'5321',apres:-1,fin:T},{fin:T}],[{code:'5321',apres:1,fin:-5},{apres:1}]];
  for(const [entree,attendu] of table)assert.deepEqual(n(entree),attendu,JSON.stringify(entree));
  assert.equal('code' in n({code:'5321'}),false);assert.equal('code' in n({code:'5321',apres:1}),false);assert.equal('code' in n({code:'12345',apres:1,fin:1}),false);assert.equal('code' in n({code:'abcd',apres:1,fin:1}),false);
  assert.deepEqual(n({resultat:'bidon'}),{});assert.deepEqual(n({resultat:'expire',x:1,y:[1]}),{resultat:'expire'},'seuls les champs connus passent');
  assert.equal(A({fn:'etat',stock:{code:'5321'},now:T}),'','un code sans heure ni repère n’est pas un code');
  assert.equal(A({fn:'demander',stock:{code:'5321'},ligne:3,now:T,hasard:0}).repris,false);
});

test('Ce que JARVIS dit : le code chiffre par chiffre, l’heure limite, et le temps qui reste',mc,()=>{
  assert.equal(A({fn:'dire',code:'5321'}),'5, 3, 2, 1');assert.equal(A({fn:'dire',code:'0042'}),'0, 0, 4, 2');
  const heure=tz=>new Intl.DateTimeFormat('fr-FR',{hour:'numeric',minute:'2-digit',hourCycle:'h23',timeZone:tz}).format(new Date((T+600)*1000)).replace(':',' h ');
  const neuf=A({fn:'demander',stock:{},ligne:1,now:T,hasard:4321});
  assert.equal(A({fn:'phrase',res:neuf,tz:'UTC'}),`Prends ton iPhone, ouvre Messages, et écris à ton propre numéro. Envoie juste ces quatre chiffres : 5, 3, 2, 1. Il est valable jusqu'à ${heure('UTC')}, soit dix minutes.`);
  const repris=dt=>A({fn:'phrase',res:A({fn:'demander',stock:neuf.stock,ligne:9,now:T+dt,hasard:0}),tz:'UTC'});
  assert.equal(repris(180),`Ton code est toujours 5, 3, 2, 1. Envoie juste ces quatre chiffres à ton propre numéro, avant ${heure('UTC')}. Il reste 7 minutes.`);
  assert.match(repris(1),/Il reste 10 minutes\.$/);assert.match(repris(539),/Il reste 2 minutes\.$/);assert.match(repris(540),/Il reste 1 minute\.$/,'une minute, au singulier');assert.match(repris(599),/Il reste 1 minute\.$/);
  assert.equal(A({fn:'phrase',res:{stock:{}},tz:'UTC'}),'');
});

/* ---------- le branchement dans Messagerie.m, lu dans le source (la lecture de Messages elle-même ne se teste pas ici) ---------- */
const lire=f=>fs.readFileSync(path.join(RACINE,f),'utf8');
test('Branchement : le code vit dans les préférences, l’heure réelle compte, et chaque fin est écrite',()=>{
  const m=lire('Sources/Messagerie.m');
  assert.doesNotMatch(m,/systemUptime[^;]*codeFin|codeFin/,'plus d’horloge de démarrage pour le code : elle ne compte pas le sommeil du Mac et ne survit pas à un redémarrage');
  const relier=m.slice(m.indexOf('-(void)relierTelephone:'),m.indexOf('-(void)chercherCode'));
  assert.match(relier,/\[Appairage demander:\[self stock\][^\n]*maintenant:NSDate\.date/);assert.match(relier,/\[self garder:s\]/);assert.match(relier,/\[Appairage phrase:res/);assert.doesNotMatch(relier,/arc4random_uniform\(9000\)\]\];?\s*self\.codeApres=\[d\[/,'le code n’est plus tiré au hasard à chaque demande');
  assert.match(m,/-\(void\)ecouterTelephone\{\n    \[self surveillerCode\];/,'la surveillance passe avant toute sortie anticipée : un code repris après un redémarrage est cherché');
  const sur=m.slice(m.indexOf('-(void)surveillerCode{'),m.indexOf('-(void)chercherCode'));
  assert.match(sur,/\[Appairage expirer:s maintenant:t annonce:&annonce\]/);assert.match(sur,/if\(annonce&&self\.relie\)self\.relie\(@"Le code pour relier ton iPhone n’est plus bon\./);assert.match(sur,/\[Appairage etat:s maintenant:t\] isEqual:@"attente"/);
  const chercher=m.slice(m.indexOf('-(void)chercherCode'),m.indexOf('-(void)ecouterTelephone'));
  assert.match(chercher,/\[Appairage etat:\[self stock\] maintenant:NSDate\.date\] isEqual:@"expire"/,'même entre deux surveillances, un code périmé n’est plus accepté');
  assert.match(chercher,/termine:\[self stock\] resultat:@""\]/,'relié : le stock est vidé');assert.match(chercher,/termine:\[self stock\] resultat:@"refuse"\]/,'refusé : le résultat est gardé');
  assert.match(m,/if\(\[k isEqual:@"iphoneStop"\]\)\{self\.code=nil;\[self garder:@\{\}\]/,'« débrancher » vide aussi le stock');
  assert.match(m,/dictionaryForKey:CLE_CODE\]\];\}/);assert.match(m,/removeObjectForKey:CLE_CODE/);
});
test('Branchement : les réglages réécrivent le texte à chaque changement du code',()=>{
  assert.match(lire('Sources/main.m'),/messagerie\.change=\^\{\[w rafraichir\];\};/);assert.match(lire('Sources/main.m'),/@"iphoneTexte":\[self\.mains\.messagerie texteReglages\]/);
  assert.match(lire('Interface/reglages.js'),/\$\('iphoneEtat'\)\.textContent=etat\.iphoneTexte\|\|\(/,'le texte d’état est affiché, et sinon l’ancien texte');
  assert.match(lire('Installer.command'),/Atelier Lecteur [^)]*Appairage[^)]*Reglages\)/,'le nouveau fichier est compilé par l’installateur');
});

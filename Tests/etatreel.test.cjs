/* Correction 3 : quand une voix coupe JARVIS, il doit pouvoir répondre à « tu faisais quoi ? » et « où en est l'installation ? »
   avec le VRAI état : ce qui tourne sur le Mac, l'équipe, ce qui a été coupé. Jamais de mémoire de l'IA, jamais « rien » quand il ne sait pas.
   Tout est faux ici : faux Mac, fausse équipe, aucune installation lancée, aucun téléchargement. */
const test=require('node:test'),assert=require('node:assert/strict'),cp=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const Et=require('../Cerveau/etatreel.js'),C=require('../Cerveau/cerveau.js');
const RACINE=path.join(__dirname,'..'),MIN=60e3,H=60*MIN;
const f=s=>C.plier(C.net(s));   // la phrase telle que direct() la voit
const rep=(dire,actions=[])=>JSON.stringify({actions,dire});

/* ---------- la réponse, composée à partir de faits ---------- */
test('Rien ne tourne : il le dit, mais seulement quand ce Mac a vraiment répondu',()=>{
  assert.equal(Et.composer({mac:{},maintenant:1e12}),'Rien ne tourne en ce moment.');
  const r=Et.composer({mac:null,maintenant:1e12});assert.equal(r,'Je n’arrive pas à lire ce qui tourne sur ce Mac pour l’instant.');assert.doesNotMatch(r,/Rien ne tourne/,'il ne prétend jamais qu’il ne se passe rien s’il ne sait pas');
  assert.match(Et.composer({mac:null,equipe:['Le Codeur s’en occupe : « un jeu ».'],maintenant:1e12}),/^Je n’arrive pas à lire[^.]*\. Côté équipe : Le Codeur s’en occupe/,'ce qu’il sait de l’équipe est dit quand même');
  assert.equal(Et.composer(),'Je n’arrive pas à lire ce qui tourne sur ce Mac pour l’instant.','sans information du Mac, il ne devine pas');assert.equal(Et.composer({mac:undefined}),Et.composer());
});
test('Ce qui tourne vraiment : l’installation, le code de l’iPhone, les minuteurs, l’équipe',()=>{
  const mac={installation:'Je télécharge Blender, j’en suis à 42 pour cent.',telephone:'J’attends le code qui relie ton iPhone, jusqu’à 14 h 32.',minuteurs:1};
  assert.equal(Et.composer({mac,equipe:['Le Codeur s’en occupe : « fais un jeu de voiture ».','Le Chercheur attend son tour : « cherche le mBot2 ».'],maintenant:1e12}),
    'En ce moment : Je télécharge Blender, j’en suis à 42 pour cent. J’attends le code qui relie ton iPhone, jusqu’à 14 h 32. Un minuteur tourne. Le Codeur s’en occupe : « fais un jeu de voiture ». Le Chercheur attend son tour : « cherche le mBot2 ».');
  assert.match(Et.composer({mac:{minuteurs:3},maintenant:1e12}),/^En ce moment : 3 minuteurs tournent\.$/);
  assert.equal(Et.composer({mac:{minuteurs:0,installation:''},equipe:[],maintenant:1e12}),'Rien ne tourne en ce moment.','des faits vides ne sont pas des faits');
  const dix=Array.from({length:12},(_,i)=>'Le Codeur s’en occupe : « tâche '+i+' ».');assert.equal((Et.composer({mac:{},equipe:dix,maintenant:1e12}).match(/tâche/g)||[]).length,5,'cinq au plus : on parle, on ne lit pas un journal');
});
test('Quand on a été coupé : ce qui était demandé, ce qui était dit, et ce qui tourne quand même',()=>{
  const t=1e12,coupure={q:'installe Blender',dit:'Je télécharge Blender, ça va prendre un moment',t:t-3*MIN};
  const r=Et.composer({mac:{installation:'Je télécharge Blender, j’en suis à 42 pour cent.'},coupure,dernier:{q:'installe Blender',r:'x',t:t-3*MIN},maintenant:t});
  assert.equal(r,'On m’a coupée il y a 3 minutes, pendant que je te répondais à « installe Blender ». J’étais en train de dire : « Je télécharge Blender, ça va prendre un moment ». En ce moment : Je télécharge Blender, j’en suis à 42 pour cent.');
  assert.doesNotMatch(r,/Ta dernière demande/,'ce qui a été coupé remplace la dernière demande, pas les deux');
  assert.match(Et.composer({mac:{},coupure:{q:'bonjour',dit:'',t:t-10e3},maintenant:t}),/^On m’a coupée à l’instant, pendant que je te répondais à « bonjour »\. Rien ne tourne/);
  assert.match(Et.composer({mac:{},coupure:{q:'',dit:'',t:t-60e3},maintenant:t}),/^On m’a coupée à l’instant, pendant que je te répondais\. /);
  assert.doesNotMatch(Et.composer({mac:{},coupure:{q:'vieux',dit:'',t:t-3*H},maintenant:t}),/coupée/,'plus de deux heures : ce n’est plus l’actualité');
  assert.doesNotMatch(Et.composer({mac:{},coupure:{q:'futur',dit:'',t:t+5*MIN},maintenant:t}),/coupée/,'une heure dans le futur ne vaut rien');
});
test('Sans coupure : la dernière demande, et le résultat réel de la dernière installation',()=>{
  const t=1e12;
  assert.equal(Et.composer({mac:{derniere:'Dernière installation, il y a 4 minutes : Blender est installé. Je l’ouvre.'},dernier:{q:'installe Blender',r:'ok',t:t-4*MIN},maintenant:t}),
    'Rien ne tourne en ce moment. Dernière installation, il y a 4 minutes : Blender est installé. Je l’ouvre. Ta dernière demande : « installe Blender », il y a 4 minutes.');
  assert.doesNotMatch(Et.composer({mac:{installation:'Je télécharge Blender.',derniere:'Dernière installation, il y a 4 minutes : X est installé.'},maintenant:t}),/Dernière installation/,'il n’annonce pas une vieille installation quand une autre est en cours');
  assert.doesNotMatch(Et.composer({mac:{},dernier:null,maintenant:t}),/Ta dernière demande/);assert.match(Et.composer({mac:{},dernier:{q:'salut',r:'yo'},maintenant:t}),/Ta dernière demande : « salut »\.$/,'sans date, pas de « il y a »');
});
test('Ce qui vient de l’extérieur est nettoyé et borné : retours à la ligne, caractères invisibles, longueur',()=>{
  const t=1e12,sale='ligne un\nligne deux\u202e\u0000'+'x'.repeat(500);
  const r=Et.composer({mac:{installation:sale,telephone:'a\nb'},equipe:[sale],coupure:{q:sale,dit:sale,t:t-MIN},maintenant:t});
  assert.doesNotMatch(r,/[\n\u202e\u0000]/);assert.ok(r.length<=900,'longueur : '+r.length);assert.match(r,/^On m’a coupée/);
  const long=Et.composer({mac:{installation:sale,telephone:sale,minuteurs:2,derniere:sale},equipe:Array(5).fill(sale),coupure:{q:sale,dit:sale,t:t-MIN},maintenant:t});
  assert.equal(long.length,900,'même avec tout au maximum, la réponse parlée est bornée à 900 lettres');
});
test('Le temps qui passe se dit simplement',()=>{
  for(const [ms,dit] of [[0,'à l’instant'],[89e3,'à l’instant'],[90e3,'il y a 2 minutes'],[60*MIN-1,'il y a 1 heure'],[3*MIN,'il y a 3 minutes'],[59*MIN,'il y a 59 minutes'],[H,'il y a 1 heure'],[5*H,'il y a 5 heures'],[47*H,'il y a 47 heures'],[3*24*H,'il y a 3 jours'],[-5000,'à l’instant']])assert.equal(Et.ilYa(ms),dit,String(ms));
});

/* ---------- les phrases reconnues ---------- */
test('« Tu faisais quoi ? » et ses cousines vont à l’état réel, jamais à l’IA',()=>{
  for(const s of ['tu faisais quoi ?','Tu faisais quoi','et tu faisais quoi ?','tu fais quoi ?','t’étais en train de faire quoi ?','tu es en train de faire quoi','tu faisais quoi avant','tu faisais quoi tout à l’heure','tu faisais quoi là','qu’est-ce que tu faisais ?','qu’est-ce que tu fais en ce moment','qu’est-ce que tu es en train de faire','tu en étais où ?','t’en étais où','où tu en étais','où t’en étais','tu travailles sur quoi','tu bosses sur quoi ?','euh tu faisais quoi'])assert.equal(C.direct(s)?.k,'etatReel',s);
  for(const s of ['tu faisais quoi hier soir','tu fais quoi demain','qu’est-ce que tu fais pour mon anniversaire','tu travailles sur quoi pour mon projet de robot','tu en es où dans ta vie','fais quoi','fais-moi quoi','raconte ce que tu faisais','je faisais quoi','il faisait quoi','tu aimes quoi'])assert.notEqual(C.direct(s)?.k,'etatReel',s);
});
test('« Où en est l’installation ? » : toutes les façons de le dire, avec ou sans le nom du logiciel',()=>{
  for(const s of ['où en est l’installation ?','où en est l’installation de Blender ?','où en est le téléchargement','où en est l’installation de mBlock','et où en est l’installation ?','ça en est où l’installation','l’installation en est où','l’installation avance ?','l’installation de Blender avance bien','le téléchargement avance toujours','l’installation est finie ?','l’installation est terminée','c’est fini l’installation ?','c’est fini l’installation de Blender','c’est installé','ça y est, c’est installé','ça y est c’est fini','où ça en est l’installation','où en est donc l’installation','ça avance l’installation'])assert.equal(C.direct(s)?.k,'installerEtat',s);
  for(const s of ['où en est l’impression','où en est mon jeu de voiture','où en est la recherche','c’est fini','installe Blender','arrête l’installation','l’installation de Python, c’est quoi','comment installer Blender'])assert.notEqual(C.direct(s)?.k,'installerEtat',s);
  assert.equal(C.direct('arrête l’installation')?.k,'installerStop');assert.equal(C.direct('où en est l’impression')?.k,'impression');
});
test('L’IA, si elle reçoit la question quand même, a l’ordre de ne jamais répondre de mémoire',()=>{
  const s=C.consigne({});assert.match(s,/etatReel \(dit ce que tu es VRAIMENT en train de faire/);assert.match(s,/jamais de mémoire/);assert.match(s,/installerEtat \(où en est l'installation, avec son vrai état\)/);
  assert.ok(C.schema.properties.actions.items.properties.k.enum.includes('etatReel'),'elle peut demander l’état réel');assert.equal(C.verifier({k:'etatReel',a:'',b:''},true).k,'etatReel');assert.equal(C.verifier({k:'installerEtat'},true).k,'installerEtat');
});

/* ---------- JARVIS, avec un faux Mac : après une coupure ---------- */
function mac(o={}){
  const pense=[],faits=[],disque={s:''};
  const h={reglages:()=>({prenom:'Camille',ia:true,ha:false,appareils:[]}),montrer(){},voir:async()=>({app:'Notes',titre:'',texte:['A'],elements:[]}),
    agir:async x=>{faits.push(x);if(o.agir){const r=o.agir(x);if(r!==undefined)return r}if(x.k==='etatReel')return JSON.stringify(o.etat||{});if(x.k==='installerEtat')return o.installation||'Rien ne s’installe en ce moment.';return 'ok'},
    penser:async d=>{pense.push(d);return rep('Réponse de mémoire de l’IA.')},memoire:()=>disque.s,garder:s=>{disque.s=s},equipe:o.equipe,telephone:o.telephone};
  return {m:C.creerMoteur(h),pense,faits,disque};
}
test('Une voix coupe JARVIS en pleine installation : « tu faisais quoi ? » donne le vrai état, sans appeler l’IA',async()=>{
  const b=mac({etat:{installation:'Je télécharge Blender, j’en suis à 42 pour cent.'},equipe:{enCours:()=>['Le Codeur s’en occupe : « fais un jeu de voiture ».']}});
  await b.m.demande('installe Blender');b.pense.length=0;b.faits.length=0;
  b.m.coupe('installe Blender','Je télécharge Blender, ça va prendre un moment');   // une voix (la télé, quelqu’un d’autre) la coupe
  const r=await b.m.demande('tu faisais quoi ?');
  assert.equal(b.pense.length,0,'aucun appel à l’IA');assert.deepEqual(b.faits.filter(x=>x.k!=='montrer').map(x=>x.k),['etatReel']);
  assert.match(r.dire,/^On m.a coupée à l.instant, pendant que je te répondais à « installe Blender »\. J.étais en train de dire : « Je télécharge Blender, ça va prendre un moment »\. En ce moment : Je télécharge Blender, j.en suis à 42 pour cent\. Le Codeur s.en occupe : « fais un jeu de voiture »\.$/);
  assert.doesNotMatch(r.dire,/mémoire de l.IA/);assert.equal(r.erreur,undefined);
});
test('La coupure est écrite sans accuser Camille : JARVIS ne sait pas quelle voix l’a coupée',async()=>{
  const b=mac();b.m.coupe('raconte une histoire','Il était une fois');
  const mem=JSON.parse(b.disque.s);const h=mem.historique.at(-1);assert.equal(h.q,'raconte une histoire');assert.match(h.r,/Il était une fois \(une voix m.a coupée\)$/);assert.doesNotMatch(b.disque.s,/Camille m.a coupé/);
  await b.m.demande('et ensuite ?');assert.doesNotMatch(b.pense.at(-1).demande,/Camille m.a coupé/);assert.match(b.pense.at(-1).demande,/une voix m.a coupée/);
});
test('« Où en est l’installation ? » juste après une coupure : le vrai état du Mac, mot pour mot, sans l’IA',async()=>{
  const b=mac({installation:'Je télécharge Blender, j’en suis à 42 pour cent.'});b.m.coupe('installe Blender','Je télécharge');
  for(const q of ['où en est l’installation ?','où en est l’installation de Blender','l’installation avance ?']){b.pense.length=0;const r=await b.m.demande(q);assert.equal(r.dire,'Je télécharge Blender, j’en suis à 42 pour cent.',q);assert.equal(b.pense.length,0,q)}
  assert.ok(b.faits.every(x=>x.k!=='installerStop'),'une coupure n’arrête jamais une installation');
  const fini=mac({installation:'Rien ne s’installe en ce moment. Dernière installation, il y a 3 minutes : Blender est installé. Je l’ouvre.'});assert.match((await fini.m.demande('c’est fini l’installation ?')).dire,/Blender est installé/,'ce qui vient de finir n’est pas oublié');
});
test('Si ce Mac ne répond pas, JARVIS ne prétend pas que rien ne tourne',async()=>{
  const b=mac({agir:x=>{if(x.k==='etatReel')throw Error('panne')}});const r=await b.m.demande('tu faisais quoi ?');
  assert.match(r.dire,/Je n’arrive pas à lire ce qui tourne sur ce Mac/);assert.doesNotMatch(r.dire,/Rien ne tourne/);assert.equal(b.pense.length,0);
  const c=mac({agir:x=>x.k==='etatReel'?'pas du json':undefined});assert.match((await c.m.demande('tu fais quoi ?')).dire,/Je n’arrive pas à lire/);
});
test('Sans coupure : la dernière demande, sans accuser personne ; et sans équipe, aucune panne',async()=>{
  const b=mac({equipe:undefined});await b.m.demande('quelle heure est-il');const r=await b.m.demande('tu faisais quoi ?');
  assert.match(r.dire,/^Rien ne tourne en ce moment\. Ta dernière demande : « quelle heure est-il », à l’instant\.$/);assert.doesNotMatch(r.dire,/coupée/);
  const e=mac({equipe:{enCours(){throw Error('panne d’équipe')}}});assert.match((await e.m.demande('tu faisais quoi ?')).dire,/^Rien ne tourne en ce moment\./,'une panne de l’équipe ne casse pas la réponse');
});
test('« Tu faisais quoi ? » posé deux fois : la dernière demande reste la vraie, jamais la question elle-même',async()=>{
  const b=mac();await b.m.demande('quelle heure est-il');await b.m.demande('tu faisais quoi ?');
  const r=await b.m.demande('et tu faisais quoi ?');assert.match(r.dire,/Ta dernière demande : « quelle heure est-il »/);assert.doesNotMatch(r.dire,/« tu faisais quoi/);
});
test('La coupure ne vaut que pour la session et seulement deux heures : le reste est de l’histoire ancienne',async()=>{
  const vrai=Date.now;try{
    const b=mac();let t=1.8e12;Date.now=()=>t;b.m.coupe('installe Blender','Je télécharge');t+=5*MIN;assert.match((await b.m.demande('tu faisais quoi ?')).dire,/coupée il y a 5 minutes/);
    t+=3*H;const r=await b.m.demande('tu faisais quoi ?');assert.doesNotMatch(r.dire,/coupée/);assert.match(r.dire,/Ta dernière demande/);
  }finally{Date.now=vrai}
});
test('Depuis l’iPhone aussi : l’état réel est disponible de loin',async()=>{
  const b=mac({telephone:true,etat:{installation:'Je télécharge Blender.'}});assert.match((await b.m.demande('tu fais quoi ?')).dire,/En ce moment : Je télécharge Blender\./);assert.equal(b.pense.length,0);
});
test('Les préférences de style n’ont aucun effet sur la vérité : « parle moins » ne coupe pas l’état réel',async()=>{
  const b=mac({etat:{installation:'Je télécharge Blender.'}});await b.m.demande('parle moins');assert.match((await b.m.demande('tu faisais quoi ?')).dire,/Je télécharge Blender\./);
});

/* ---------- l'équipe : ce qu'elle fait vraiment ---------- */
test('L’équipe dit ce qu’elle fait vraiment, et seulement ça',async()=>{
  const E=require('../Cerveau/equipe.js');
  const reg={prenom:'Camille',ia:true,web:true,equipe:true,nuit:true,budget:'fort',matin:false,chineur:false,facteur:false,agenda:false,messages:false,rangeur:false,gardien:false};
  let lacher;const faits=[];
  const h={reglages:()=>reg,dire(){},garder(){},memoire:()=>'',moi:()=>'',change(){},agir:async x=>{faits.push(x);return x.k==='creation'?x.a:''},penser:()=>new Promise(r=>{lacher=()=>r(JSON.stringify({titre:'Jeu de voiture',genre:'texte',contenu:'Un jeu de voiture complet. '.repeat(3),resume:'Un jeu.',tests:'',entree:''}))})};
  const q=E.creerEquipe(h);q.tour(1.8e12);assert.deepEqual(q.enCours(),[],'rien ne se passe : il ne l’invente pas');
  q.mission('fais un jeu de voiture','codeur');q.mission('cherche la vitesse du mBot2','chercheur');q.mission('fais un jeu de cartes','codeur');q.mission('fais une horloge','codeur');q.mission('écris une histoire de pirates','codeur');
  await new Promise(r=>setTimeout(r,20));
  const l=q.enCours();assert.equal(l.length,5,'quatre au travail en même temps, un cinquième attend');assert.match(l[0],/^Le (?:Codeur|Chercheur) s’en occupe : « /);assert.ok(l.some(x=>/^Le Codeur s’en occupe : « fais un jeu de voiture »\.$/.test(x)));assert.ok(l.some(x=>/^Le Codeur attend son tour : « écris une histoire de pirates ».$/.test(x)),'une mission pas commencée « attend son tour »');
  assert.ok(l.every(x=>!/\n/.test(x)&&x.length<200));
  lacher();await new Promise(r=>setTimeout(r,30));
  // Le travail de fond du Facteur (lire les mails) tourne en silence : il ne s'annonce pas comme « un travail ».
  const f=E.creerEquipe({...h,reglages:()=>({...reg,facteur:true,mails:true,ia:true}),agir:async x=>{faits.push(x);return x.k==='lireMails'?new Promise(()=>{}):''}});f.tour(1.8e12);await new Promise(r=>setTimeout(r,10));f.tour(1.8e12+3*MIN);await new Promise(r=>setTimeout(r,30));
  assert.ok(faits.some(x=>x.k==='lireMails'),'le Facteur est vraiment en train de lire les mails (la preuve que le test simule bien un travail de fond)');assert.deepEqual(f.enCours(),[],'son travail de fond reste discret');
});

/* ---------- le Mac : les phrases de l'état réel (le vrai fichier, compilé) ---------- */
const surMac=process.platform==='darwin'&&fs.existsSync('/usr/bin/xcrun');const mc={skip:!surMac&&'macOS seulement'};
let dossier=null,bin=null;
function construire(){
  if(bin)return bin;
  dossier=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'jarvis-etatreel-test-'));
  const out=path.join(dossier,'harnais'),FW=['Cocoa','WebKit','AVFoundation','Speech','JavaScriptCore','QuartzCore','ApplicationServices'].flatMap(x=>['-framework',x]);
  const c=cp.spawnSync('/usr/bin/xcrun',['--sdk','macosx','clang','-fobjc-arc','-fblocks','-O1','-Wno-deprecated-declarations','-mmacosx-version-min=14.0','-I',path.join(RACINE,'Sources'),path.join(RACINE,'Sources','EtatReel.m'),path.join(RACINE,'Sources','Appairage.m'),path.join(RACINE,'Tests','etatreel-harness.m'),...FW,'-o',out],{encoding:'utf8'});
  assert.equal(c.status,0,'compilation de Sources/EtatReel.m :\n'+c.stderr);return bin=out;
}
const M=c=>{const r=cp.spawnSync(construire(),[JSON.stringify(c)],{encoding:'utf8',timeout:20000});assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout)};
test.after(()=>{if(dossier)fs.rmSync(dossier,{recursive:true,force:true})});
test('Mac : les installations en cours, finies, refusées ou arrêtées se disent avec leur vrai résultat',mc,()=>{
  assert.equal(M({fn:'installation',nom:'Blender',etape:'telecharge',p:42}),'Je télécharge Blender, j’en suis à 42 pour cent.');
  assert.equal(M({fn:'installation',nom:'Blender',etape:'telecharge',p:0}),'Je télécharge Blender.');assert.equal(M({fn:'installation',nom:'Blender',etape:'telecharge',p:-1}),'Je télécharge Blender.');
  assert.equal(M({fn:'installation',nom:'Blender',etape:'installe',p:100}),'Blender est téléchargé, je finis de l’installer.');
  assert.equal(M({fn:'installation',nom:'',etape:'telecharge',p:5}),'');assert.equal(M({fn:'installation',etape:'telecharge',p:5}),'','rien ne s’installe : rien n’est dit');
  const ph='Blender est installé. Je l’ouvre.';
  assert.equal(M({fn:'etat',nom:'',etape:'',p:0,phrase:ph,s:180}),'Rien ne s’installe en ce moment. Dernière installation, il y a 3 minutes : Blender est installé. Je l’ouvre.');
  assert.equal(M({fn:'etat',nom:'',etape:'',p:0,phrase:'',s:180}),'Rien ne s’installe en ce moment.');assert.equal(M({fn:'etat',nom:'',etape:'',p:0,s:-1}),'Rien ne s’installe en ce moment.','aucune installation jamais faite');
  assert.equal(M({fn:'etat',nom:'Blender',etape:'telecharge',p:42,phrase:ph,s:10}),'Je télécharge Blender, j’en suis à 42 pour cent.','celle en cours passe avant la dernière');
  assert.equal(M({fn:'derniere',phrase:'Le site de Blender a refusé le téléchargement. Rien n’a été installé.',s:7200}),'Dernière installation, il y a 2 heures : Le site de Blender a refusé le téléchargement. Rien n’a été installé.','un échec est dit comme un échec');
  assert.equal(M({fn:'derniere',phrase:'J’ai arrêté l’installation de Blender.',s:60}),'Dernière installation, à l’instant : J’ai arrêté l’installation de Blender.');
  assert.equal(M({fn:'derniere',phrase:ph,s:6*3600}),'Dernière installation, il y a 6 heures : '+ph,'six heures pile : encore dite');assert.equal(M({fn:'derniere',phrase:ph,s:6*3600+1}),'','au-delà : oubliée');assert.equal(M({fn:'derniere',phrase:ph,s:-5}),'','une date dans le futur ne vaut rien');
});
test('Mac : le temps, les faits donnés à JARVIS, et le code de l’iPhone qu’il attend',mc,()=>{
  for(const [s,d] of [[0,'à l’instant'],[89,'à l’instant'],[90,'il y a 2 minutes'],[3599,'il y a 1 heure'],[3600,'il y a 1 heure'],[7200,'il y a 2 heures'],[47*3600,'il y a 47 heures'],[3*86400,'il y a 3 jours']])assert.equal(M({fn:'ilYa',s}),d,String(s));
  assert.deepEqual(M({fn:'faits',installation:'Je télécharge Blender.',derniere:'x',telephone:'J’attends…',minuteurs:2}),{installation:'Je télécharge Blender.',derniere:'x',telephone:'J’attends…',minuteurs:2});
  assert.deepEqual(M({fn:'faits',installation:'',minuteurs:0}),{},'seulement ce qui existe');assert.deepEqual(M({fn:'faits',minuteurs:1}),{minuteurs:1});
  const T=1_800_000_000;
  assert.match(M({fn:'attente',stock:{code:'5321',apres:1,fin:T+600},now:T+100,tz:'UTC'}),/^J’attends le code qui relie ton iPhone, jusqu’à \d+ h \d\d\.$/);
  for(const stock of [{},{code:'5321',apres:1,fin:T+600},{resultat:'expire',fin:T}])assert.equal(M({fn:'attente',stock,now:stock.code?T+600:T+5,tz:'UTC'}),'','pas de code valable : rien n’est attendu');
});

/* ---------- le branchement, lu dans le source (l'installation réelle n'est pas lancée ici) ---------- */
const lire=x=>fs.readFileSync(path.join(RACINE,x),'utf8');
test('Branchement : l’installeur garde son vrai résultat, et Mains donne l’état réel',()=>{
  const i=lire('Sources/Installeur.m');
  assert.match(i,/-\(NSString \*\)etat\{return \[EtatReel etatInstallation:self\.nom etape:self\.etape pourcent:self\.pourcent derniere:self\.dernierePhrase ilYa:\[self depuis\]\];\}/);
  const t=i.slice(i.indexOf('-(void)terminer:'),i.indexOf('-(void)annuler:'));
  assert.match(t,/if\(!self\.nom\)return;\n\s*\/\/[^\n]*\n\s*self\.dernierePhrase=phrase\.length\?phrase:\[NSString stringWithFormat:@"J’ai arrêté l’installation de %@\.",self\.nom\];self\.derniereDate=NSDate\.date;/,'le résultat est noté AVANT d’effacer le nom, et une annulation est dite « arrêtée »');
  assert.ok(t.indexOf('self.dernierePhrase=')<t.indexOf('self.nom=nil'));
  const m=lire('Sources/Mains.m');
  assert.match(m,/if\(\[k isEqual:@"etatReel"\]\)\{\n\s*NSDictionary \*i=\[self\.installeur etatDetaille\];/);assert.match(m,/\[EtatReel faits:i\[@"installation"\] derniere:i\[@"derniere"\] telephone:\[self\.messagerie attenteTelephone\] minuteurs:self\.minuteurs\.count\]/);
  assert.match(lire('Sources/Messagerie.m'),/-\(NSString \*\)attenteTelephone\{return \[Appairage attente:\[self stock\] maintenant:NSDate\.date fuseau:nil\];\}/);
  assert.match(lire('Sources/main.m'),/@"installer",@"etatreel",/,'le fichier est chargé dans le moteur de l’application, avant le cerveau');assert.match(lire('Installer.command'),/Appairage EtatReel[^)]*Reglages\)/,'le fichier est compilé par l’installateur');assert.match(lire('Installer.command'),/memoire,etatreel,chef,outils,sites,ajouts,equipe\}\.js/);
});
test('Branchement : le cerveau note la coupure sans accuser Camille et rend l’état réel',()=>{
  const c=lire('Cerveau/cerveau.js');
  assert.doesNotMatch(c,/Camille m’a coupé/);assert.match(c,/coupe\(q,dit\)\{coupure=\{q:propre\(q\),dit:propre\(dit\),t:Date\.now\(\)\};retenir\(/);
  assert.match(c,/if\(etatreel\(\)\.etatReel\(f\)\)return \{k:'etatReel'/);assert.match(c,/if\(etatreel\(\)\.installation\(f\)\)return \{k:'installerEtat'/);
  assert.match(c,/'installer','installerEtat','etatReel','installerStop',/,'disponible de loin, depuis l’iPhone');
});

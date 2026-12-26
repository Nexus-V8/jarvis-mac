/* Les réglages de chaque équipe : ensemble ou séparément, connecteurs, savoir-faire, consigne ; et la nouvelle équipe Réseaux sociaux.
   Aucune IA n'est appelée : un faux cerveau répond, et on regarde ce que chaque petite IA a vraiment reçu. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const E=require('../Cerveau/equipe.js'),O=require('../Cerveau/outils.js'),K=require('../Cerveau/chef.js'),C=require('../Cerveau/cerveau.js');
const T0=new Date(2026,11,26,8,0).getTime(),MIN=60e3,attendre=(ms=2)=>new Promise(r=>setTimeout(r,ms)),lire=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const POST='<!doctype html><html><body><section data-visuel="affiche" data-format="carre"><h1>Mon robot</h1></section><div data-texte="Instagram">Regarde mon robot !</div></body></html>';
const oeuvre=(titre,contenu,genre='texte',plus={})=>JSON.stringify({titre,genre,contenu,resume:'Voilà.',tests:'',entree:'',besoin:'',aQui:'',mot:'Voilà.',...plus});
const type=d=>{const p=d.schema?.properties||{};return p.etapes&&p.nom?'plan':p.choix?.enum?.includes('seule')?'choix':p.idees?'conseil':p.pages?'cherche':p.points?'compare':p.verdict?'teste':p.contenu?'oeuvre':'autre'};
function banc(o={}){
  const pense=[],faits=[],dits=[],fichiers={},disque=o.disque||{s:''},reg={prenom:'Camille',ia:true,web:true,equipe:true,nuit:true,budget:'fort',matin:false,local:true,...o.r};let k=0;
  const h={reglages:()=>reg,dire:s=>dits.push(s),garder:s=>{disque.s=s},memoire:()=>disque.s,moi:()=>o.moi||'',change(){},
    agir:async x=>{faits.push(x);if(x.k==='creation'){fichiers[x.a]=x.b;return x.a}if(x.k==='lireCreation')return fichiers[x.a]||'';if(x.k==='creationImage')return x.a;if(x.k==='studioPret')return JSON.stringify({pret:true});
      if(x.k==='pagePhoto')return JSON.stringify({id:'photo-'+(++k),vues:['au début'],erreurs:[],bloque:false});if(x.k==='pageImages')return JSON.stringify({id:'photo-'+(++k),images:[{nom:'affiche'}],erreurs:[],bloque:false});return ''},
    penser:async d=>{pense.push(d);const t=type(d),r=await o.penser?.(d,t,pense.filter(y=>type(y)===t).length);if(r!==undefined)return r;
      return t==='choix'?JSON.stringify({mot:'Je préfère demander.',choix:'ensemble'}):t==='conseil'?JSON.stringify({idees:['Idée de '+d.agent+' : un grand titre rouge','Une fin surprenante'],mot:'Mets du rouge.'}):t==='teste'?JSON.stringify({verdict:'bon',problemes:[],mot:'Super.',tests:''}):t==='oeuvre'?/^reseau/.test(d.agent)?oeuvre('Mes posts',POST,'page'):oeuvre('Travail','Un travail complet et utile. '.repeat(4)):'{}'}};
  const q=E.creerEquipe(h);q.tour(T0);
  return {q,pense,faits,dits,disque,reg,de:t=>pense.filter(d=>type(d)===t),async jusque(f){for(let i=0;i<700&&!f();i++)await attendre(3);assert.ok(f(),'jamais arrivé : '+f)}};
}
const fini=(b,n=1)=>b.jusque(()=>b.q.etat().creations.length===n&&b.q.etat().ensemble===0);
const regl=(b,id)=>b.q.etat().groupes.find(g=>g.id===id).reglages;

test('Les Cinéastes sont devenus les Réseaux sociaux, et les films sont chez les Vidéastes',()=>{
  assert.equal(K.GROUPES.length,10);assert.ok(!K.GROUPES.some(g=>/cin[eé]/i.test(g.id+g.agent+g.nom)));assert.equal(K.GROUPES.find(g=>g.id==='reseaux').membres.length,3);
  for(const [dit,qui] of [['fais-moi un film avec Blender','videaste'],['prépare un post Instagram pour mon robot','reseau'],['un TikTok pour présenter JARVIS','videaste'],['code un jeu de snake','codeur'],['écris une histoire','createur']])assert.equal(E.pourQui(dit),qui,dit);
  for(const [dit,m] of [['les réseaux sociaux','reseau'],['cinéaste','videaste'],['le codeur après les chercheurs','codeur apres chercheur'],['le pape',''],['','']])assert.equal(K.metierDit(dit),m,dit);
  assert.match(O.PUBLIER,/Tu ne publies jamais rien/);assert.match(O.PUBLIER,/https:\/\/github\.com\/Nexus-V8\/jarvis-mac/);
});
test('La mémoire d’avant est reprise : mêmes personnages, mêmes prénoms, et les films passent aux Vidéastes',()=>{
  const vieux={creations:[{id:'f',t:T0,agent:'cineaste',titre:'Film',resume:'',fichier:'Film.py'},{id:'v',t:T0,agent:'videaste',titre:'Vidéo du robot',resume:'',fichier:'V.txt'}],missions:[{id:'m',t:T0,agent:'cineaste',quoi:'x',etat:'fini'}],vie:{prenoms:{cineaste:'Marguerite',cineaste2:'Hector',codeur:'Nour'},couples:[{a:'cineaste2',b:'codeur',t:T0}],espace:{objets:[],sols:{cinema:200},jour:'',n:0}}};
  const b=banc({disque:{s:JSON.stringify(vieux)}}),e=b.q.etat(),g=e.groupes.find(x=>x.id==='reseaux');
  assert.deepEqual(g.membres.slice(0,2).map(x=>x.prenom||x.nom),['Marguerite','Hector']);assert.equal(e.creations.find(c=>c.id==='f').agent,'videaste');
  b.q.groupe('reseaux','{"travail":"separe"}');const m=JSON.parse(b.disque.s);assert.doesNotMatch(b.disque.s,/cineaste|"cinema"/);assert.equal(m.vie.espace.sols.reseaux,200);assert.deepEqual([m.vie.couples[0].a,m.vie.couples[0].b],['reseau2','codeur']);
  // Une seconde lecture ne déménage rien : la fiche d'une vidéo regardée reste une fiche, un vrai film reste un film.
  const c=banc({disque:{s:b.disque.s}});assert.equal(c.q.etat().creations.length,2);assert.equal(regl(c,'reseaux').travail,'separe');assert.equal(JSON.parse(b.disque.s).creations.find(x=>x.id==='v').regard,true);
});
test('Réseaux sociaux, ensemble : les deux autres donnent leur avis, puis une seule écrit avec leurs idées',async()=>{
  const b=banc();assert.equal(regl(b,'reseaux').travail,'ensemble');b.q.mission('des posts pour mon robot','reseau');await fini(b);
  const avis=b.de('conseil'),fait=b.de('oeuvre')[0];assert.equal(avis.length,2);assert.equal(new Set([...avis.map(d=>d.agent),fait.agent]).size,3,'les trois y participent');
  assert.match(fait.demande,/LES IDÉES DE TES COLLÈGUES[\s\S]*un grand titre rouge/);assert.equal(b.de('choix').length,0,'ce n’est pas à elle de choisir');for(const d of avis){assert.equal(d.code,false);assert.ok(!d.web);assert.equal(d.modele,'haiku','un avis reste petit')}
  assert.ok(b.q.etat().paroles.some(p=>p.texte==='Mets du rouge.'),'on les voit se parler');assert.match(b.q.etat().creations[0].resume,/Rien n’est publié/);
});
test('Séparément : personne ne demande rien à personne',async()=>{
  const b=banc();b.q.facon('réseaux sociaux','separe');b.q.mission('des posts pour mon robot','reseau');await fini(b);assert.equal(b.de('conseil').length,0);assert.equal(b.de('choix').length,0);assert.doesNotMatch(b.de('oeuvre')[0].demande,/LES IDÉES DE TES/);
});
test('À leur choix : c’est elle qui décide, avec Ollama ; rien n’est tiré au sort',async()=>{
  const seule=banc({penser:(d,t)=>t==='choix'?JSON.stringify({mot:'C’est petit.',choix:'seule'}):undefined});seule.q.mission('écris un poème','createur');await fini(seule);assert.equal(seule.de('choix')[0].cerveau,'local','gratuit');assert.equal(seule.de('conseil').length,0);
  const trois=banc();trois.q.mission('écris un roman en dix chapitres','createur');await fini(trois);assert.equal(trois.de('choix').length,1);assert.equal(trois.de('conseil').length,2);
  for(const rep of ['illisible','{"choix":"peut-être"}']){const b=banc({penser:(d,t)=>t==='choix'?rep:undefined});b.q.mission('écris un poème','createur');await fini(b);assert.equal(b.de('conseil').length,0,'illisible : elle travaille seule')}
  const sans=banc({r:{local:false}});sans.q.mission('écris un poème','createur');await fini(sans);assert.equal(sans.de('choix').length,0,'sans Ollama, seule');assert.equal(sans.de('conseil').length,0);
  assert.doesNotMatch(lire('Cerveau/outils.js')+lire('Cerveau/equipe.js').match(/async function sEntourer[\s\S]*?const connaissance/)[0],/random|hasard/i);
});
test('Une panne des collègues ne bloque jamais le travail',async()=>{
  for(const casse of [()=>{throw Error('réseau coupé')},()=>'n’importe quoi',()=>'{"idees":[],"mot":""}']){const b=banc({penser:(d,t)=>t==='conseil'?casse():undefined});b.q.mission('des posts pour mon robot','reseau');await fini(b);assert.doesNotMatch(b.de('oeuvre')[0].demande,/LES IDÉES DE TES/)}
});
test('Testeurs : séparés au départ, ensemble si Camille le veut',async()=>{
  const b=banc();b.q.facon('createurs','separe');assert.equal(regl(b,'testeurs').travail,'separe');b.q.mission('écris un poème','createur');await fini(b);assert.equal(b.de('conseil').length,0);
  const c=banc();c.q.facon('createurs','separe');assert.match(c.q.facon('testeurs','ensemble'),/Testeurs : ils travaillent ensemble/);c.q.mission('écris un poème','createur');await fini(c);assert.equal(c.de('conseil').length,2);assert.ok(c.de('conseil').every(d=>/^testeur/.test(d.agent)));
});
test('Chaque équipe a ses connecteurs et ses savoir-faire ; ce qui est coupé disparaît vraiment de la consigne',async()=>{
  for(const g of K.GROUPES){const d=O.decrire({},g.id);assert.ok(d.outils.length,g.nom+' a au moins un connecteur');for(const x of [...d.outils,...d.savoirs])assert.ok(x.nom&&x.dit&&x.oui,g.id)}
  assert.ok(O.decrire({},'videastes').outils.some(x=>x.id==='blender'));assert.ok(O.decrire({},'reseaux').outils.some(x=>x.id==='canva'));
  const b=banc();b.q.facon('toutes','separe');b.q.mission('écris un poème','createur');await fini(b);assert.match(b.de('oeuvre')[0].systeme,/Une histoire : dès le début/);
  b.q.groupe('createurs','{"savoir":["recit",false]}');b.q.groupe('createurs','{"consigne":"Toujours avec un chat."}');b.q.mission('écris une autre histoire de mer','createur');await fini(b,2);
  const d=b.de('oeuvre')[1];assert.doesNotMatch(d.systeme,/Une histoire : dès le début/);assert.match(d.systeme,/CONSIGNE PERMANENTE DE Camille[^«]*« Toujours avec un chat\. »/);
});
test('Blender coupé : les Vidéastes ne reçoivent plus la consigne Blender, et un script Blender est refusé',async()=>{
  const b=banc({penser:(d,t,n)=>t==='oeuvre'?n===1?oeuvre('Film','import bpy\nbpy.ops.wm.read_factory_settings()\n'.repeat(3),'python'):oeuvre('Plan du film','<!doctype html><html><body><h1>Plan</h1><table><tr><td>Plan 1 : la fusée monte.</td></tr></table></body></html>','page'):undefined});
  b.q.facon('toutes','separe');b.q.groupe('videastes','{"outil":["blender",false]}');b.q.mission('un film de fusée','videaste');await fini(b);
  assert.match(b.de('oeuvre')[0].systeme,/jamais de script Blender/);assert.match(b.de('oeuvre')[1].demande,/a coupé Blender/);assert.ok(!b.faits.some(x=>/^studio(?!Pret)/.test(x.k)),'Blender n’est jamais lancé');assert.match(b.q.etat().creations[0].fichier,/\.html$/);
  const oui=banc();oui.q.facon('toutes','separe');oui.q.mission('un film de fusée','videaste');await oui.jusque(()=>oui.de('oeuvre').length>0);assert.match(oui.de('oeuvre')[0].systeme,/bpy/);
});
test('Les yeux coupés : la page n’est pas photographiée, et personne ne prétend l’avoir regardée',async()=>{
  const b=banc();b.q.facon('toutes','separe');b.q.groupe('reseaux','{"outil":["yeux",false]}');b.q.mission('des posts pour mon robot','reseau');await fini(b);
  assert.equal(b.faits.filter(x=>x.k==='pagePhoto').length,0);assert.doesNotMatch(b.q.etat().creations[0].resume,/regardée/);
});
test('Une publication sans image ni texte à copier est rendue à son autrice avant les testeurs',async()=>{
  const b=banc({penser:(d,t,n)=>t==='oeuvre'?n===1?oeuvre('Posts','<!doctype html><html><body><p>Voici une idée de publication pour toi, à faire toi-même.</p></body></html>','page'):oeuvre('Posts',POST,'page'):undefined});
  b.q.mission('des posts pour mon robot','reseau');await fini(b);assert.equal(b.de('oeuvre').length,2);assert.match(b.de('oeuvre')[1].demande,/ni image \(data-visuel\) ni texte à copier/);assert.equal(b.de('teste').length,1);
  assert.equal(O.manque(POST),'');assert.match(O.manque(POST.replace('"carre"','"rond"')),/data-format/);assert.match(O.manque(POST.repeat(7)),/6 au plus/);
  const deux=O.habiller(O.habiller(POST));assert.equal(deux,O.habiller(POST),'refait à l’identique');
});
test('Les réglages sont gardés, et une mémoire abîmée ou trafiquée est ignorée',()=>{
  const b=banc();b.q.groupe('codeurs','{"travail":"ensemble"}');b.q.groupe('codeurs','{"outil":["yeux",false]}');
  const c=banc({disque:{s:b.disque.s}});assert.equal(regl(c,'codeurs').travail,'ensemble');assert.equal(regl(c,'codeurs').outils.find(x=>x.id==='yeux').oui,false);
  assert.deepEqual(O.lire({codeurs:{travail:'constructor',sansOutils:['python','x'],consigne:7},gardiens:{travail:'ensemble',consigne:'x'},__proto__:{a:1},inconnu:{travail:'ensemble'}}),{});for(const x of [null,[],'x',{codeurs:[]},{codeurs:null}])assert.deepEqual(O.lire(x),{});
  for(const [id,p] of [['codeurs','{"travail":"toString"}'],['codeurs','{"outil":["python",false]}'],['codeurs','{"outil":["yeux","non"]}'],['gardiens','{"travail":"ensemble"}'],['pirates','{"travail":"ensemble"}'],['codeurs','{}'],['codeurs','pas du json'],['createurs','{"consigne":"mon mot de passe est chat123"}']]){const avant=b.disque.s;assert.throws(()=>b.q.groupe(id,p),undefined,id+p);assert.equal(b.disque.s,avant)}
  const d=banc({disque:{s:JSON.stringify({groupes:{codeurs:{travail:'pirate',sansOutils:['python'],consigne:'mon mot de passe est chat123'},testeurs:{travail:'ensemble'}}})}});assert.equal(regl(d,'codeurs').travail,'choisir');assert.equal(regl(d,'codeurs').consigne,'');assert.ok(regl(d,'codeurs').outils.every(x=>x.oui));assert.equal(regl(d,'testeurs').travail,'ensemble');
  b.q.groupe('createurs',JSON.stringify({consigne:'a'.repeat(900)}));assert.ok(regl(b,'createurs').consigne.length<=O.CONSIGNE_MAX);
});
test('À la voix : une façon de travailler, seulement pour une équipe qui existe',async()=>{
  for(const [dit,g,m] of [['mets les testeurs ensemble','testeurs','ensemble'],['laisse les codeurs choisir','codeurs','choisir'],['fais travailler les réseaux sociaux séparément','reseaux','separe'],['les créateurs travaillent ensemble','createurs','ensemble'],['tout le monde ensemble','toutes','ensemble']])assert.deepEqual(O.facon(dit),{groupe:g,mode:m},dit);
  for(const dit of ['mets la musique ensemble','laisse-les choisir','on va au cinéma ensemble','mets le son à 20','ils travaillent ensemble'])assert.equal(O.facon(dit),null,dit);
  const vus=[],faits=[],m=C.creerMoteur({voir:async()=>({}),reglages:()=>({ia:true,ha:true,prenom:'Camille',appareils:[],equipe:true}),montrer(){},agir:async x=>{faits.push(x);return ''},penser:async x=>{vus.push(x);return '{"dire":"ok","actions":[]}'},equipe:{facon:(a,b)=>a+'>'+b,mission:(a,b)=>'mission '+b+' : '+a,etat:()=>({})}});
  assert.equal((await m.demande('mets les testeurs ensemble')).dire,'testeurs>ensemble');assert.equal((await m.demande('demande aux réseaux sociaux de préparer un post pour mon robot')).dire,'mission reseau : préparer un post pour mon robot');
  assert.equal((await m.demande('demande au vidéaste de faire un film de fusée')).dire,'mission videaste : faire un film de fusée');assert.equal(vus.length,0,'sans aucune IA');assert.equal(faits.length,0);
});
test('Ce que le grand cerveau propose est vérifié : une équipe ou une façon inconnue est refusée',async()=>{
  for(const [a,b,bon] of [['testeurs','ensemble',true],['toutes','choisir',true],['pirates','ensemble',false],['testeurs','constructor',false]]){
    const vus=[],m=C.creerMoteur({voir:async()=>({}),reglages:()=>({ia:true,ha:true,prenom:'Camille',appareils:[],equipe:true}),montrer(){},agir:async()=>'',penser:async()=>JSON.stringify({dire:'',actions:[{k:'equipeFacon',a,b}]}),equipe:{facon:(x,y)=>{vus.push([x,y]);return 'Fait.'},etat:()=>({})}});
    const r=await m.demande('occupe-toi de l’organisation du bureau');assert.equal(vus.length,bon?1:0,a+b+' '+JSON.stringify(r))}
});
test('Aucun texte ne dit que JARVIS est relié à Canva ou qu’il publie',()=>{
  const c=O.OUTILS.reseaux.find(x=>x[0]==='canva');assert.match(c[2],/n’entre pas dans ton compte/);assert.match(lire('Sources/Intendant.m'),/URLWithString:@"https:\/\/www\.canva\.com\/"\]/);assert.equal(lire('Sources/Intendant.m').split('canva.com').length,2);
  for(const f of ['Interface/reglages.js','Interface/bureau.js','Interface/index.html'])assert.doesNotMatch(lire(f),/cin[ée]aste/i,f);
});

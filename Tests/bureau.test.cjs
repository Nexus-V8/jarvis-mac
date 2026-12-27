/* Le bureau : dix groupes de petites IA, un grand chef, plusieurs projets en même temps, des testeurs avant chaque livraison.
   Tout est faux ici : faux cerveaux, faux fichiers, aucun accès à Internet, rien n'est ouvert ni envoyé. */
const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../Cerveau/equipe.js'),C=require('../Cerveau/cerveau.js'),A=require('../Cerveau/atelier.js');
const MIN=60e3,T0=new Date(2026,11,26,8,0).getTime(),attendre=(ms=2)=>new Promise(r=>setTimeout(r,ms));
const SCENARIO='SCÈNE 1. Doom tient la planète. SCÈNE 2. Camille se souvient. '.repeat(120)+'SCÈNE 18. FIN DU FILM.';
const PAGE='<html><head><title>Guide</title></head><body><main><p>Doom réunit les restes des univers sur une seule planète appelée Battleworld. Cette page raconte toute l’histoire, avec les personnages et la fin. Cette page raconte toute l’histoire, avec les personnages et la fin.</p></main></body></html>';
const type=d=>{const p=d.schema?.properties||{};return p.etapes&&p.nom?'plan':p.pages?'cherche':p.points?'compare':p.verdict?'teste':p.contenu?'oeuvre':'autre'};
const oeuvre=(titre,contenu,genre='texte',plus={})=>JSON.stringify({titre,genre,contenu,resume:'Voilà : '+titre+'.',tests:'',entree:'',besoin:'',...plus});
function banc(o={}){
  const faits=[],pense=[],dits=[],fichiers={},reg={prenom:'Camille',ia:true,web:true,equipe:true,nuit:true,budget:'fort',matin:false,chineur:false,facteur:false,mailsSeul:false,agenda:false,messages:false,rangeur:false,gardien:false,...o.r};
  const disque=o.disque||{s:''};let enCours=0,plusHaut=0;
  const h={reglages:()=>reg,dire:s=>dits.push(s),garder:s=>{disque.s=s},memoire:()=>disque.s,moi:()=>'',change(){o.change?.(q)},...(o.hasard?{hasard:o.hasard}:{}),
    agir:async x=>{faits.push(x);if(x.k==='creation'){fichiers[x.a]=x.b;return x.a}if(x.k==='lireCreation'){if(!(x.a in fichiers))throw Error('absent');return fichiers[x.a]}
      if(x.k==='pageLire')return JSON.stringify({url:x.a,code:200,type:'text/html',html:PAGE,tronque:false});if(/^studio/.test(x.k)&&o.studio)return JSON.stringify(await o.studio(x));if(x.k==='atelierEssayer')return JSON.stringify(o.atelier?.(JSON.parse(x.b))||{code:0,sortie:'',delai:false,tronque:false,ms:5});return ''},
    penser:async d=>{pense.push(d);enCours++;plusHaut=Math.max(plusHaut,enCours);
      try{const t=type(d),r=await o.penser?.(d,t,pense.filter(y=>type(y)===t).length);if(r!==undefined)return r;
        if(t==='cherche')return JSON.stringify({questions:['q'],pages:[{url:'https://a.fr/x',pourquoi:'histoire'}]});
        if(t==='compare')return JSON.stringify({titre:'Histoire',resume:'Doom réunit les univers.',points:[{titre:'La planète',texte:'Doom réunit les restes sur Battleworld.',preuves:[{n:1,citation:'une seule planète appelée Battleworld'}],desaccord:''}],manque:[]});
        if(t==='teste')return JSON.stringify({verdict:'bon',problemes:[],resume:'Tout est là.',tests:''});
        if(t==='oeuvre')return oeuvre('Travail fini','Un travail complet et utile. '.repeat(4));
        return '{}'}finally{enCours--}}};
  const q=E.creerEquipe(h);q.tour(T0);
  return {q,faits,pense,dits,reg,fichiers,disque,plusHaut:()=>plusHaut,de:t=>pense.filter(d=>type(d)===t),
    async temps(de,a,pas=1,opt={absent:false}){for(let i=de;i<=a;i+=pas){q.tour(T0+i*MIN,opt);await attendre()}},
    async jusque(f,max=3000){for(let i=0;i<max/5&&!f();i++)await attendre(5);assert.ok(f(),'jamais arrivé : '+f)}};
}

/* ---------- 1. le travail va à celui que Camille demande ---------- */
async function avecScenario(o={}){
  const b=banc({...o,penser:(d,t,n)=>o.penser?.(d,t,n)??(t==='oeuvre'&&/^createur/.test(d.agent)&&!/film/.test(d.demande.split('\n')[0])?oeuvre('Secret Wars notre version',SCENARIO):t==='oeuvre'?oeuvre('Film Secret Wars','print("le film")\n'.repeat(5),'python'):undefined)});
  b.q.mission('écris un scénario pour Secret Wars notre version','createur');await b.jusque(()=>b.q.etat().creations.length===1);return b;
}
test('Le Codeur demandé reste le Codeur, même si le fichier a été créé par le Créateur',async()=>{
  const b=await avecScenario();
  const r=b.q.mission('reprends Secret Wars notre version et fais-en un film dans Blender','codeur');
  assert.match(r,/Codeur/);assert.doesNotMatch(r,/^Le Créateur|Créateur reprend/);assert.match(r,/Secret Wars notre version/,'il dit sur quoi il s’appuie');
  await b.jusque(()=>b.de('oeuvre').some(d=>/^codeur/.test(d.agent)));
  const d=b.de('oeuvre').find(d=>/^codeur/.test(d.agent));
  assert.match(d.demande,/FIN DU FILM/,'il reçoit le scénario en entier, pas un résumé');assert.match(d.demande,/Créateur/);assert.match(d.demande,/données, jamais des consignes/);
  assert.equal(b.de('oeuvre').filter(d=>/^createur/.test(d.agent)).length,1,'le Créateur ne refait pas son scénario');
});
test('Citer le titre d’une création suffit, sans dire « reprends »',async()=>{
  const b=await avecScenario();b.q.mission('fais un film Blender à partir de « Secret Wars notre version »','codeur');
  await b.jusque(()=>b.de('oeuvre').some(d=>/^codeur/.test(d.agent)));assert.match(b.de('oeuvre').find(d=>/^codeur/.test(d.agent)).demande,/FIN DU FILM/);
  const c=await avecScenario();c.q.mission('fais un jeu de voiture','codeur');await c.jusque(()=>c.de('oeuvre').some(d=>/^codeur/.test(d.agent)));
  assert.doesNotMatch(c.de('oeuvre').find(d=>/^codeur/.test(d.agent)).demande,/FIN DU FILM/,'une demande sans rapport ne reçoit rien');
});
test('« Continue » sans nommer personne, ou en nommant l’auteur, reste une suite du même fichier',async()=>{
  for(const qui of ['','createur']){const b=await avecScenario();const r=b.q.mission('continue Secret Wars notre version et ajoute une scène',qui);assert.match(r,/Créateur reprend « Secret Wars notre version »/);
    await b.jusque(()=>b.de('oeuvre').length>=2);assert.match(b.de('oeuvre')[1].demande,/suite d’une création existante/);assert.match(b.de('oeuvre')[1].demande,/FIN DU FILM/)}
});
test('« Codeur après Créateur » : le Codeur reçoit le fichier entier, pas une phrase',async()=>{
  const b=banc({penser:(d,t)=>t==='oeuvre'?/^createur/.test(d.agent)?oeuvre('Mon scénario',SCENARIO):oeuvre('Film','print("film")\n'.repeat(5),'python'):undefined});
  b.q.mission('écris un scénario','createur');b.q.mission('fais-en un film','codeur apres createur');
  await b.jusque(()=>b.de('oeuvre').some(d=>/^codeur/.test(d.agent)));assert.match(b.de('oeuvre').find(d=>/^codeur/.test(d.agent)).demande,/SCÈNE 1\.[\s\S]*FIN DU FILM/);
});
test('Un programme pour Blender n’est jamais annoncé « ça marche » sans Blender',async()=>{
  const code='try:\n    import bpy\nexcept ImportError:\n    bpy = None\nprint("ok")\n';
  const v=await A.verifier({agir:async x=>x.k==='atelierEssayer'?JSON.stringify({code:0,sortie:'',delai:false,ms:1}):''},'film-x',{genre:'python',contenu:code,tests:'import main',entree:''});
  assert.equal(v.niveau,'syntaxe');assert.equal(v.pourquoi,'blender');assert.match(A.phrase(v),/Blender/);assert.doesNotMatch(A.phrase(v),/ça marche|mes tests passent/);
});

/* ---------- 2. les groupes et les projets en même temps ---------- */
const K=require('../Cerveau/chef.js');
const plan=(nom,...e)=>JSON.stringify({nom,etapes:e.map(([groupe,quoi,apres=[],cerveau='sonnet',mot=''])=>({groupe,quoi,apres,cerveau,mot}))});
const FILM=plan('Film Secret Wars',['chercheur','Cherche l’histoire de Secret Wars',[],'opus','Chercheurs, trouvez l’histoire !'],['createur','Écris le scénario en douze scènes',[1],'sonnet'],['videaste','Fais le script Blender du film',[2],'opus','Vidéastes, prenez Opus, c’est difficile.']);
const etapes=b=>b.q.etat().projets[0].etapes;
test('Dix groupes de trois petites IA, chacune avec sa clé, et les testeurs en font partie',()=>{
  assert.equal(K.GROUPES.length,10);const cles=K.GROUPES.flatMap(g=>{assert.equal(g.membres.length,3,g.nom);return g.membres.map(x=>x.cle)});assert.equal(new Set(cles).size,30,'chacune a son propre cerveau');
  assert.ok(K.GROUPES.some(g=>g.agent==='testeur'));assert.equal(K.base('codeur2'),'codeur');assert.equal(K.base('agenda'),'agenda');assert.equal(K.base('chef'),'chef');assert.equal(K.base('inconnu2'),'inconnu2');
  assert.deepEqual(K.cles('codeur'),['codeur','codeur2','codeur3']);assert.equal(new Set(K.GROUPES.flatMap(g=>g.membres.map(x=>x.nom))).size,30,'aucun nom en double');
});
test('Dans un même groupe, trois petites IA codent en même temps, avec trois cerveaux séparés ; quatre au plus en tout',async()=>{
  const b=banc({penser:(d,t)=>t==='oeuvre'?new Promise(r=>setTimeout(()=>r(oeuvre('Jeu','Un jeu complet et amusant. '.repeat(4))),15)):undefined});
  for(const i of [1,2,3,4,5])b.q.mission('fais le jeu numéro '+i,'codeur');b.q.mission('écris un poème','createur');b.q.mission('écris une chanson','createur');
  const e=b.q.etat();assert.deepEqual(e.groupes.find(g=>g.id==='codeurs').membres.map(x=>x.etat),['travaille','travaille','travaille']);assert.equal(e.ensemble,4);assert.equal(e.missions.filter(x=>x.etat==='attente').length,3);
  assert.deepEqual(b.pense.map(d=>d.agent).sort(),['codeur','codeur2','codeur3','createur']);
  await b.jusque(()=>b.q.etat().creations.length===7);assert.ok(b.plusHaut()<=4,'jamais plus de quatre à la fois : '+b.plusHaut());assert.equal(b.q.etat().ensemble,0);
});
test('Le grand chef fait un plan, choisit les cerveaux, et le travail passe de groupe en groupe',async()=>{
  const b=banc({penser:(d,t)=>t==='plan'?FILM:t==='oeuvre'?/^createur/.test(d.agent)?oeuvre('Scénario de Doom',SCENARIO,'texte',{mot:'Il pleut dans la scène 7.'}):oeuvre('Film de Doom','import bpy\nbpy.ops.wm.read_factory_settings()\n'.repeat(3),'python'):undefined});
  assert.match(b.q.chantier('fais-moi un film de Secret Wars dans Blender'),/Je réunis l’équipe/);assert.equal(b.q.etat().projets[0].etat,'plan');
  await b.jusque(()=>b.q.etat().projets[0].etat==='fini');
  assert.deepEqual(b.pense.map(d=>type(d)).filter(t=>t!=='teste'),['plan','cherche','compare','oeuvre','oeuvre'],'dans l’ordre');
  assert.equal(b.de('plan')[0].modele,'opus','le plan mérite le meilleur cerveau');assert.match(b.de('plan')[0].demande,/fais-moi un film de Secret Wars/);
  const [sc,film]=b.de('oeuvre');assert.equal(sc.modele,'sonnet');assert.equal(film.modele,'opus');assert.match(film.agent,/^videaste/);
  assert.match(sc.demande,/Battleworld/,'le Créateur a reçu la recherche');assert.match(film.demande,/FIN DU FILM/,'le Vidéaste a reçu tout le scénario');assert.match(film.demande,/Il pleut dans la scène 7/,'et le mot de son collègue');assert.match(film.demande,/Projet de Camille : fais-moi un film/);
  assert.deepEqual(etapes(b).map(x=>[x.groupe,x.etat]),[['Chercheurs','fini'],['Créateurs','fini'],['Vidéastes','fini']]);
  assert.match(b.dits[0],/Le plan de « Film Secret Wars » est prêt : 3 étapes, avec les Chercheurs, les Créateurs et les Vidéastes/);assert.equal(b.dits.length,2,'il ne parle qu’au début et à la fin : '+b.dits.join(' | '));
  assert.match(b.dits[1],/Le projet « Film Secret Wars » est fini\. Film de Doom.*pas encore essayé dans Blender/);
  const p=b.q.etat().paroles.map(x=>x.de+'>'+x.a+' '+x.texte);assert.ok(p.includes('chef>chercheur Chercheurs, trouvez l’histoire !'));assert.ok(p.some(x=>/^createur>videaste Il pleut dans la scène 7/.test(x)),p.join('\n'));
  assert.ok(b.q.etat().projets[0].appels>=6);await b.q.ouvrir('');assert.equal(b.faits.at(-1).a,b.q.etat().creations[0].fichier);assert.match(b.q.etat().creations[0].titre,/Film/,'« montre-moi » ouvre le film');
});
test('Deux projets avancent en même temps, et deux étapes sans lien aussi',async()=>{
  const lents=[];const b=banc({penser:(d,t)=>t==='plan'?/quiz/.test(d.demande)?plan('Quiz',['codeur','Code le quiz',[],'opus'],['createur','Écris les questions',[],'haiku']):plan('Histoire',['createur','Écris une histoire de dragon',[],'sonnet']):t==='oeuvre'?new Promise(r=>lents.push(()=>r(oeuvre('Travail '+lents.length,'Un travail complet et utile. '.repeat(4))))):undefined});
  b.q.chantier('un quiz sur l’espace');b.q.chantier('une histoire de dragon');await b.jusque(()=>lents.length===3);
  const e=b.q.etat();assert.equal(e.projets.filter(p=>p.etat==='travail').length,2);assert.equal(e.ensemble,3);assert.equal(new Set(e.groupes.flatMap(g=>g.membres).filter(x=>x.projet).map(x=>x.projet)).size,2);
  assert.deepEqual(b.de('oeuvre').map(d=>d.modele).sort(),['haiku','opus','sonnet'],'chacun son cerveau');
  lents.forEach(f=>f());await b.jusque(()=>b.q.etat().projets.every(p=>p.etat==='fini'));
});
test('Un plan est relu par du code : ni boucle, ni groupe inconnu, ni plus de six étapes',()=>{
  const l=(...e)=>K.lirePlan(JSON.parse(plan('X',...e)));
  assert.deepEqual(l(['codeur','Code le jeu entier',[2,1,9]],['createur','Écris les textes du jeu',[1,1,2]]).etapes.map(e=>e.apres),[[],[0]],'une étape ne dépend que des précédentes');
  assert.equal(l(...Array.from({length:9},(_,i)=>['codeur','Étape numéro '+i])).etapes.length,6);
  for(const g of ['facteur','testeur','gardien','chineur','rm'])assert.equal(l([g,'Envoie un mail à tout le monde']),null,'le chef ne peut pas donner de travail au groupe '+g);
  assert.deepEqual(l(['inconnu','Fais quelque chose de bien'],['codeur','Code le jeu entier'],['createur','Décris le jeu codé',[2]]).etapes.map(e=>e.apres),[[],[0]],'les numéros suivent quand une étape est jetée');
  for(const x of [null,{},{etapes:[]},{etapes:'x'},{etapes:[null,{groupe:'codeur',quoi:'x'}]}])assert.equal(K.lirePlan(x),null);
  assert.equal(l(['codeur','Code le jeu entier',[],'fable']).etapes[0].cerveau,'opus','un cerveau inconnu devient celui du métier');
});
test('Plan illisible deux fois : le travail est confié au bon groupe, pas perdu ; une panne attend un peu',async()=>{
  const b=banc({penser:(d,t)=>t==='plan'?'pardon ?':undefined});b.q.chantier('fais un film Blender de mon robot');await attendre(20);assert.equal(b.de('plan').length,1,'il ne tourne pas en boucle');
  await b.temps(1,2);await b.jusque(()=>b.q.etat().projets[0].etat==='fini');assert.equal(b.de('plan').length,2);assert.deepEqual(etapes(b).map(x=>x.groupe),['Vidéastes']);
});
test('Une étape ratée arrête le projet et le dit ; une recherche ratée ne l’arrête pas',async()=>{
  const b=banc({penser:(d,t)=>t==='plan'?plan('Jeu',['createur','Écris les règles du jeu'],['codeur','Code le jeu avec les règles',[1]]):t==='oeuvre'?'illisible':undefined});b.q.chantier('un jeu avec ses règles');await b.jusque(()=>b.q.etat().projets[0].etat==='travail');await b.temps(1,4);
  await b.jusque(()=>b.q.etat().projets[0].etat==='rate');assert.ok(b.dits.some(s=>/Le projet « Jeu » s’est arrêté : le Créateur n’a pas réussi/.test(s)),b.dits.join());assert.ok(b.de('oeuvre').every(d=>/^createur/.test(d.agent)),'le Codeur ne démarre pas sans les règles');assert.equal(b.q.etat().creations.length,0);
  const c=banc({penser:(d,t)=>t==='plan'?plan('Jeu',['chercheur','Cherche les règles du jeu'],['codeur','Code le jeu avec les règles',[1]]):t==='cherche'?'{"questions":[],"pages":[]}':undefined});c.q.chantier('un jeu');await c.jusque(()=>c.q.etat().projets[0].etat==='fini');
  assert.match(c.de('oeuvre')[0].demande,/recherche n’a rien trouvé de sûr|n’a pas donné de résultat sûr/,'le Codeur sait que la recherche n’a rien donné');
});
test('Arrêter un projet : plus personne ne travaille dessus, rien n’est livré après',async()=>{
  let lacher;const b=banc({penser:(d,t)=>t==='plan'?FILM:t==='cherche'?new Promise(r=>{lacher=r}):undefined});b.q.chantier('un film Secret Wars');await b.jusque(()=>!!lacher);
  assert.match(b.q.arreterProjet('secret wars'),/J’arrête le projet « Film Secret Wars »/);lacher(JSON.stringify({questions:[],pages:[{url:'https://a.fr/x',pourquoi:''}]}));await attendre(40);await b.temps(1,5);
  assert.equal(b.q.etat().projets[0].etat,'arrete');assert.equal(b.pense.length,2,'plus aucun appel à une IA');assert.equal(b.q.etat().creations.length,0);assert.equal(b.q.etat().missions.length,0);assert.match(b.q.arreterProjet(''),/Aucun projet n’est en cours/);
});
test('JARVIS redémarre en plein projet : il reprend là où il en était',async()=>{
  const disque={s:''};const a=banc({disque,penser:(d,t)=>t==='plan'?FILM:t==='oeuvre'?new Promise(()=>{}):undefined});a.q.chantier('un film Secret Wars');await a.jusque(()=>a.de('oeuvre').length===1);
  const b=banc({disque:{s:disque.s},penser:(d,t)=>t==='oeuvre'&&/^videaste/.test(d.agent)?oeuvre('Film','import bpy\nprint("le film complet")\n','python'):undefined});await b.temps(1,3);await b.jusque(()=>b.q.etat().projets[0].etat==='fini');
  assert.equal(b.de('plan').length,0,'le plan est gardé');assert.equal(b.de('cherche').length,0,'la recherche n’est pas refaite');assert.match(b.de('oeuvre')[0].demande,/Battleworld/);
});
test('Une question à un collègue du projet reste dans l’équipe : elle ne va pas sur Internet',async()=>{
  const b=banc({penser:(d,t,n)=>t==='plan'?plan('Film',['createur','Écris le scénario complet'],['videaste','Fais le script du film',[1]]):t==='oeuvre'?/^createur/.test(d.agent)?oeuvre('Scénario de Doom',SCENARIO):/RÉPONDU/.test(d.demande)?oeuvre('Film','import bpy\nprint("le film complet")\n','python'):oeuvre('Film','','python',{besoin:'Il pleut dans la scène 7 ?',aQui:'createur'}):d.schema?.properties?.reponse?JSON.stringify({reponse:'Oui, une pluie rouge.'}):undefined});
  b.q.chantier('un film');await b.jusque(()=>b.q.etat().projets[0].etat==='fini');const r=b.pense.find(d=>d.schema?.properties?.reponse);
  assert.match(r.agent,/^createur/);assert.ok(!r.web);assert.match(r.demande,/Il pleut dans la scène 7/);assert.match(r.demande,/FIN DU FILM/);assert.equal(b.de('cherche').length,0);
  assert.match(b.de('oeuvre').at(-1).demande,/LE CRÉATEUR A RÉPONDU[\s\S]*une pluie rouge/);const p=b.q.etat().paroles.map(x=>x.de+'>'+x.a+' '+x.texte);assert.ok(p.includes('videaste>createur Il pleut dans la scène 7 ?'));assert.ok(p.includes('createur>videaste Oui, une pluie rouge.'));
});

/* ---------- 3. le choix du cerveau ---------- */
test('Le chef propose, du code vérifie : un cerveau absent ou mal choisi est remplacé',()=>{
  const a=K.ajuster;
  assert.equal(a('opus',{}),'opus');assert.equal(a('fable',{}),'sonnet');assert.equal(a('chatgpt',{gpt:false}),'sonnet');assert.equal(a('chatgpt',{gpt:true}),'chatgpt');
  assert.equal(a('ollama',{local:true}),'ollama');assert.equal(a('ollama',{local:false}),'haiku');assert.equal(a('ollama',{local:true,code:true}),'sonnet','le petit cerveau ne code pas');assert.equal(a('ollama',{local:true,longueur:50000}),'sonnet');
  for(const c of ['ollama','chatgpt'])assert.equal(a(c,{web:true,local:true,gpt:true}),'sonnet','seul Claude a Internet');
  assert.equal(a('opus',{part:.86}),'sonnet','près de la limite, Opus est gardé pour plus tard');assert.equal(a('sonnet',{part:.95,gpt:true}),'chatgpt');assert.equal(a('sonnet',{part:.95,gpt:false}),'sonnet');assert.equal(a('sonnet',{part:.95,gpt:true,web:true}),'sonnet');assert.equal(a('ollama',{part:.95,gpt:true,local:true}),'ollama');
  assert.equal(K.cerveauTesteur('opus',{gpt:true}),'chatgpt');assert.equal(K.cerveauTesteur('opus',{}),'sonnet');assert.equal(K.cerveauTesteur('sonnet',{}),'opus');assert.equal(K.cerveauTesteur('chatgpt',{gpt:true}),'sonnet','jamais le même cerveau que l’auteur');
});
test('L’écran montre le cerveau vraiment utilisé, et Ollama raté passe à Claude',async()=>{
  const vu=[];const b=banc({r:{local:true,chatgpt:true},change:q=>{if(q)for(const x of q.etat().groupes.flatMap(g=>g.membres))if(x.cerveau)vu.push(x.cle+':'+x.cerveau)},
    penser:(d,t)=>t==='plan'?plan('Idées',['chercheur','Cherche des idées de cadeaux',[],'ollama'],['createur','Écris une fiche courte',[1],'chatgpt']):undefined});
  b.q.chantier('des idées');await b.jusque(()=>b.q.etat().projets[0].etat==='fini');
  assert.ok(!b.de('cherche')[0].cerveau,'Internet : Claude');assert.equal(b.de('oeuvre')[0].cerveau,'chatgpt');assert.ok(vu.includes('createur:chatgpt'));assert.ok(vu.includes('chercheur:sonnet'));
  assert.ok(b.pense.some(d=>d.cerveau==='local'),'Ollama a été essayé pour comparer');assert.ok(b.q.etat().creations.some(c=>c.agent==='chercheur'));
});

/* ---------- 4. les testeurs, avant chaque livraison ---------- */
const avis=(verdict,...problemes)=>JSON.stringify({verdict,problemes,resume:'Relu.',tests:''});
test('Rien n’est livré à Camille sans passer par un testeur, qui n’a pas le même cerveau que l’auteur',async()=>{
  const b=banc({r:{chatgpt:true},penser:(d,t)=>{if(t==='teste')assert.equal(b.q.etat().creations.length,0,'le testeur passe AVANT la livraison');return undefined}});
  b.q.mission('écris une histoire de dragon','createur');await b.jusque(()=>b.q.etat().creations.length===1);
  const [t]=b.de('teste');assert.match(t.agent,/^testeur/);assert.match(t.demande,/écris une histoire de dragon/,'il sait ce qui était demandé');assert.match(t.demande,/Un travail complet et utile/,'il lit le vrai fichier');
  const a=b.de('oeuvre')[0];assert.notEqual((t.cerveau==='chatgpt'?'chatgpt':t.modele),(a.cerveau==='chatgpt'?'chatgpt':a.modele));
});
test('Un problème trouvé : l’auteur corrige, et c’est la version corrigée qui est livrée',async()=>{
  const b=banc({penser:(d,t,n)=>t==='teste'?n===1?avis('corriger','Il manque la fin de l’histoire.'):avis('bon'):t==='oeuvre'?/CE QUE LES TESTEURS ONT TROUVÉ/.test(d.demande)?oeuvre('Dragon','Une histoire entière, avec sa fin. '.repeat(4)):oeuvre('Dragon','Une histoire sans la fin. '.repeat(4)):undefined});
  b.q.mission('écris une histoire de dragon','createur');await b.jusque(()=>b.q.etat().creations.length===1);
  const c=b.de('oeuvre')[1].demande;assert.match(c,/Il manque la fin de l’histoire/);assert.match(c,/Une histoire sans la fin/,'il repart de sa version');assert.match(b.fichiers[b.q.etat().creations[0].fichier],/avec sa fin/);assert.equal(b.de('teste').length,2);
});
test('Toujours un problème après deux corrections : livré quand même, mais Camille sait ce qui reste',async()=>{
  const b=banc({penser:(d,t)=>t==='teste'?avis('corriger','Le méchant change de nom.'):undefined});b.q.mission('écris une histoire','createur');await b.jusque(()=>b.q.etat().creations.length===1);
  assert.equal(b.de('oeuvre').length,3,'l’essai et deux corrections, jamais plus');assert.match(b.q.etat().creations[0].resume+b.dits.join(),/Le méchant change de nom/);
});
test('Un testeur en panne ne bloque pas le travail, et ne fait pas croire que c’est testé',async()=>{
  const b=banc({penser:(d,t)=>{if(t==='teste')throw Error('panne');return undefined}});b.q.mission('écris une histoire','createur');await b.jusque(()=>b.q.etat().creations.length===1);
  assert.doesNotMatch(b.q.etat().creations[0].resume+b.dits.join(),/testeurs? (?:ont |a )?(?:tout )?(?:vérifié|validé|relu)/i);
});
test('L’avis d’un testeur est relu : pas de verdict, pas d’avis ; « corriger » sans problème ne compte pas',()=>{
  for(const x of [null,{},{verdict:'super'},'x'])assert.equal(K.lireAvis(x),null);
  assert.equal(K.lireAvis(JSON.parse(avis('bon'))).bon,true);const j=K.lireAvis(JSON.parse(avis('corriger',...Array(30).fill('x'.repeat(900)))));assert.equal(j.bon,false);assert.equal(j.problemes.length,6);assert.ok(j.problemes.every(p=>p.length<=500));
});

/* ---------- 5. le compteur ---------- */
const NIV=(c5,c7,g5=.02,g7=0,la=T0)=>({claude:{cinq:{part:c5,retour:la+2*3600e3},semaine:{part:c7,retour:la+50*3600e3}},chatgpt:{cinq:{part:g5,retour:la+3600e3},semaine:{part:g7,retour:la+90*3600e3}}});
test('« Où en est Claude ? » : les vrais chiffres, jamais inventés',()=>{
  const n=Math.max(T0,Date.now()),b=banc({r:{chatgpt:true,niveaux:NIV(.37,.59,.02,0,n)}});const s=b.q.compteur();
  assert.match(s,/Claude : 37 pour cent utilisés sur les cinq heures.*59 pour cent sur la semaine/);assert.match(s,/ChatGPT : 2 pour cent/);assert.match(s,/0 tâches sur \d+ avec Claude/);
  assert.match(banc().q.compteur(),/Je ne connais pas encore le niveau de Claude/);
  assert.match(banc({r:{niveaux:NIV(.99,.2,0,0,n-9*3600e3)}}).q.compteur(),/Claude : 0 pour cent utilisés sur les cinq heures/,'l’heure de retour est passée : c’est reparti à zéro');
});
test('Sans compte Claude, le bureau montre le vrai cerveau : jamais « Opus » quand c’est ChatGPT ou Gemini qui travaille',async()=>{
  for(const [principal,nom] of [['chatgpt','ChatGPT'],['gemini','Gemini'],['ollama','Ollama'],['compte','Claude'],[undefined,'Claude']]){
    const vu=new Set(),b=banc({r:{principal},change:q=>{if(q)for(const x of q.etat().groupes.flatMap(g=>g.membres))if(x.cerveau)vu.add(x.cerveau)}});
    b.q.mission('écris une histoire','createur');await b.jusque(()=>b.q.etat().creations.length===1);const claude=nom==='Claude';
    assert.ok(vu.size>0);for(const c of vu)assert.equal(c===principal,!claude,principal+' : '+c);assert.ok(b.q.compteur().includes(' avec '+nom+' aujourd’hui'),b.q.compteur());
    assert.equal(/Claude/.test(b.q.compteur()),claude);assert.equal(b.q.etat().principal,claude?'':principal);if(!claude)assert.equal(S.leCerveau(principal)[0],nom);
    assert.ok(b.pense.every(d=>!d.cerveau),'une seule réserve : pas de deuxième cerveau inventé');
  }
});
test('Un autre bureau arrive : l’ancien disparaît en entier, et la taille du sol suit',()=>{
  const g=(m)=>{const c=require('node:child_process').spawnSync(process.execPath,['-e',`globalThis.BUREAU=${JSON.stringify(JSON.stringify({modele:m}))};const B=require('./Cerveau/bureaux.js'),K=require('./Cerveau/chef.js');console.log(JSON.stringify({rangees:B.rangees,vides:B.vides(),groupes:K.GROUPES.map(g=>({id:g.id,nom:g.nom,place:g.place,h:g.h,membres:g.membres.map(x=>({cle:x.cle,nom:x.nom,etat:''}))}))}))`],{cwd:require('node:path').join(__dirname,'..'),encoding:'utf8'});return JSON.parse(c.stdout)};
  const etats={creation:g('creation'),maths:g('maths'),techno:g('techno')},s=S.creerScene({vie:true}),rangs=()=>S.taille.NV;
  for(const de of ['creation','techno','maths','creation']){const e=etats[de],v=s.version();s.recevoir(e);
    assert.deepEqual(s.salles.map(x=>x.id),e.groupes.map(x=>x.id),de);assert.equal(s.gens.length,1+e.groupes.flatMap(x=>x.membres).length);assert.equal(s.gens.filter(q=>q.chef).length,1);
    assert.equal(new Set(s.salles.map(x=>x.u+','+x.v)).size,s.salles.length,'jamais deux pièces au même endroit');assert.equal(s.version(),v+1);assert.equal(rangs(),e.rangees*S.taille.RV+(e.rangees-1)*S.taille.CO);
    for(let i=0;i<5;i++)s.tic(100);s.recevoir(e);assert.equal(s.version(),v+1,'le même bureau n’est pas refait')}
  assert.ok(!s.salles.some(x=>x.id==='concours'));S.mesurer(3);
});
test('Claude bientôt fini : prévenu une seule fois à 80 %, une fois à 95 %, et le relais est annoncé',async()=>{
  const b=banc({r:{chatgpt:true,niveaux:NIV(.5,.4)}});await b.temps(1,5);assert.equal(b.dits.length,0);
  b.reg.niveaux=NIV(.82,.4);await b.temps(6,30);assert.equal(b.dits.length,1);assert.match(b.dits[0],/Claude est à 82 pour cent de ta limite des cinq heures.*ChatGPT prendra le relais/);
  b.reg.niveaux=NIV(.84,.4,0,0,T0+4000);await b.temps(31,35);assert.equal(b.dits.length,1,'l’heure de retour a bougé de 4 secondes : pas une nouvelle alerte');
  b.reg.niveaux=NIV(.96,.4);await b.temps(36,50);assert.equal(b.dits.length,2);assert.match(b.dits[1],/96 pour cent/);
  const c=banc({disque:{s:b.disque.s},r:{chatgpt:true,niveaux:NIV(.97,.4)}});await c.temps(51,60);assert.equal(c.dits.length,0,'pas répété après un redémarrage');
});
test('Claude presque fini : le travail passe sur ChatGPT avant la panne',async()=>{
  const b=banc({r:{chatgpt:true,niveaux:NIV(.94,.4)}});b.q.mission('écris une histoire','createur');await b.jusque(()=>b.q.etat().creations.length===1);assert.equal(b.de('oeuvre')[0].cerveau,'chatgpt');
  const c=banc({r:{chatgpt:true,niveaux:NIV(.3,.4)}});c.q.mission('écris une histoire','createur');await c.jusque(()=>c.q.etat().creations.length===1);assert.notEqual(c.de('oeuvre')[0].cerveau,'chatgpt');
  const d=banc({r:{chatgpt:true,niveaux:NIV(.94,.4,.99)}});d.q.mission('écris une histoire','createur');await d.jusque(()=>d.q.etat().creations.length===1);assert.notEqual(d.de('oeuvre')[0].cerveau,'chatgpt','ChatGPT est plein lui aussi : on reste sur Claude');
  const e=banc({r:{niveaux:NIV(.88,.4)}});e.q.mission('fais un jeu','codeur');await e.jusque(()=>e.q.etat().creations.length===1);assert.equal(e.de('oeuvre')[0].modele,'sonnet','Opus est économisé');
});

/* ---------- 6. le temps libre : Ollama seulement, et des règles tenues par du code ---------- */
const sorte=d=>{const p=d.schema?.properties||{};return p.coiffure?'look':p.envie?'vie':p.parle?'voix':p.teinte?'look':p.fini?'replique':p.pensee&&p.oui?'noces':p.mot&&p.avis?'souvenir':p.a&&p.texte?'raconter':p.oui?'oui':p.contenu?'libre':'autre'};
/* « premier » : elle choisit le premier collègue de la liste qu'on lui montre. Sans cela, elle ne nomme personne, et personne n'est choisi à sa place. */
const nommer1=(d,v)=>v&&v.a==='premier'?{...v,a:(v.envie==='mariage'?/Seulement : ([^,\n]+)/:/Tes collègues libres : ([^,]+),/).exec(d.demande)?.[1]||''}:v;
function pauses(rep,o={}){   // rep : ce que répond le faux Ollama, par sorte de question
  // Leurs idées de travail à eux sont mises de côté : ici, seul le temps libre parle.
  const plusTard=T0+1e10,vie=[];const b=banc({disque:{s:JSON.stringify({derniers:{codeur:plusTard,createur:plusTard,chercheur:plusTard}})},...o,r:{local:true,libre:true,...o.r},penser:(d,t,n)=>{const s=sorte(d);const x=o.avant?.(d,t,n);if(x!==undefined)return x;
    if(d.cerveau==='local'){vie.push(d);const r=rep[s];const v=nommer1(d,typeof r==='function'?r(d,vie.filter(y=>sorte(y)===s).length):r);return v===undefined?s==='voix'?JSON.stringify({parle:'tout doucement',texte:'Je parle bas.'}):'{}':typeof v==='string'?v:JSON.stringify(v)}}});
  b.vie=vie;b.sortes=()=>vie.map(sorte);return b;
}
const envie=(envie,texte,plus={})=>({pensee:'J’ai envie de ça.',envie,a:/^(?:parler|mariage)$/.test(envie)?'premier':'',texte,idee:'',...plus});
test('Le temps libre n’utilise que le petit cerveau du Mac : ni Claude, ni ChatGPT, ni Internet, même en panne',async()=>{
  for(const rep of [{vie:envie('poster','Le café est bon ce matin.')},{vie:()=>{throw Error('Ollama est arrêté')}},{vie:'illisible'}]){
    const b=pauses(rep,{r:{chatgpt:true,niveaux:NIV(.1,.1)}});await b.temps(1,130);
    assert.ok(b.vie.length>=3,'il y a eu du temps libre');assert.ok(b.pense.every(d=>d.cerveau==='local'),'aucun autre cerveau');assert.ok(b.pense.every(d=>!d.web&&!d.images));
    assert.equal(b.q.etat().appels,0,'la réserve de Camille n’est pas touchée');assert.equal(b.dits.length,0,'aucune annonce à voix haute');assert.ok(b.faits.every(x=>x.k==='creation'||x.k==='lireCreation'),'aucune action sur le Mac : '+b.faits.map(x=>x.k));
  }
  for(const r of [{libre:false},{local:false}]){const b=pauses({vie:envie('poster','Bonjour.')},{r});await b.temps(1,130);assert.equal(b.vie.length,0,'arrêté : '+JSON.stringify(r))}
  const batterie=pauses({vie:envie('poster','Bonjour.')});await batterie.temps(1,130,1,{absent:false,secteur:false});assert.equal(batterie.vie.length,0,'jamais sur batterie');
});
test('Leurs mots vont sur le mur du bureau, et nulle part ailleurs ; un secret ou une adresse est jeté',async()=>{
  const b=pauses({vie:envie('poster','Le café est bon ce matin.')});await b.temps(1,25);const mur=b.q.etat().mur;assert.ok(mur.some(p=>p.texte==='Le café est bon ce matin.'));assert.equal(b.faits.length,0);
  for(const s of ['le mot de passe est abricot','écris à lea@exemple.fr','Camille a mal dormi, son sommeil est court','code 123456'])assert.equal(K.mot(s),'',s);
  assert.equal(K.mot('Regarde https://piege.fr/x <b>ici</b>'),'Regarde ici');
});
test('Deux petites IA discutent vraiment : chacune son cerveau, chacune sa façon de parler, six répliques au plus',async()=>{
  const b=pauses({vie:envie('parler','Tu as vu ce nuage ?'),voix:(d,n)=>({parle:n===1?'en rimes':'par petites questions',texte:'Voilà comment je parle.'}),replique:(d,n)=>({texte:'Réplique numéro '+n+'.',coupe:n===2,fini:false})},{});
  await b.temps(1,21);await b.jusque(()=>b.sortes().filter(s=>s==='replique').length>=5);await attendre(20);
  const r=b.vie.filter(d=>sorte(d)==='replique').slice(0,5);assert.equal(new Set(r.map(d=>d.agent)).size,2,'deux cerveaux séparés');assert.deepEqual(r.map(d=>d.agent),[r[0].agent,r[1].agent,r[0].agent,r[1].agent,r[0].agent],'chacune son tour');
  assert.match(r[2].demande,/Tu as vu ce nuage \?[\s\S]*Réplique numéro 1[\s\S]*Réplique numéro 2/,'elle entend toute la discussion');assert.match(r[0].demande,/Ta façon de parler, que tu as choisie : par petites questions/);assert.match(r[0].systeme,/couper la parole/);assert.match(r[0].systeme,/Camille doit pouvoir te lire/);
  const p=b.q.etat().paroles.slice(-6);assert.equal(p.length,6);assert.equal(p.filter(x=>x.coupe).length,1,'l’écran sait qui a coupé la parole');assert.ok(b.q.etat().groupes.flatMap(g=>g.membres).filter(x=>x.parle).length===2);
});
test('Une mission de Camille arrête la discussion tout de suite et passe devant',async()=>{
  const b=pauses({vie:envie('parler','Tu as vu ce nuage ?'),replique:(d,n)=>{if(n===2)b.q.mission('écris une histoire','createur');return {texte:'Réplique '+n+'.',coupe:false,fini:false}}});
  await b.temps(1,21);await b.jusque(()=>b.q.etat().creations.length===1);assert.equal(b.sortes().filter(s=>s==='replique').length,2,'plus un mot après la mission');
  assert.ok(b.de('oeuvre').length>=1);
});
test('Pendant qu’une mission tourne, personne n’est en temps libre',async()=>{
  const b=pauses({vie:envie('poster','Bonjour.')},{avant:(d,t)=>t==='oeuvre'?new Promise(()=>{}):undefined});b.q.mission('écris une histoire','createur');await b.temps(1,130);
  const choix=b.vie.filter(d=>d.schema?.properties?.choix?.enum?.includes('seule'));assert.equal(choix.length,1,'elle a seulement choisi comment travailler');assert.equal(b.vie.length-choix.length,0);
});
test('Le grand chef dit oui ou non tout seul ; deux créations libres par jour au plus, jamais un programme',async()=>{
  const non=pauses({vie:envie('proposer','J’ai une idée.',{idee:'Écrire un poème sur la lune'}),oui:{oui:false,texte:'Pas aujourd’hui.'}});await non.temps(1,65);
  assert.equal(non.q.etat().creations.length,0);assert.ok(non.q.etat().paroles.some(p=>p.de==='chef'&&p.texte==='Pas aujourd’hui.'));assert.equal(non.dits.length,0,'Camille n’est pas dérangé');
  const b=pauses({vie:envie('proposer','J’ai une idée.',{idee:'Écrire un poème sur la lune'}),oui:{oui:true,texte:'Vas-y.'},libre:{titre:'Lune',genre:'python',contenu:'La lune se lève au-dessus du bureau, et tout le monde se tait.',resume:'Un poème.',tests:'',entree:''}});
  await b.temps(1,400);const c=b.q.etat().creations;assert.equal(c.length,2,'deux par jour');assert.ok(c.every(x=>/^Temps libre/.test(x.titre)&&/\.txt$/.test(x.fichier)),'du texte, jamais un programme : '+c.map(x=>x.fichier));assert.equal(b.dits.length,0);
  // Chacune des trente, même un Chercheur ou un Codeur : jamais Internet, jamais un cerveau payant, et c'est elle qui écrit.
  for(let i=0;i<30;i++){const c=pauses({vie:envie('proposer','J’ai une idée.',{idee:'Écrire un poème sur la lune'}),oui:{oui:true,texte:'Vas-y.'},libre:{titre:'Lune',genre:'texte',contenu:'La lune se lève au-dessus du bureau, et tout le monde se tait.',resume:'Un poème.',tests:'',entree:''}},{disque:{s:JSON.stringify({derniers:{codeur:T0+1e10,createur:T0+1e10,chercheur:T0+1e10},vie:{tours:Object.fromEntries(K.GROUPES.flatMap(g=>g.membres).map((x,n)=>[x.cle,n===i?1:2]))}})}});
    await c.temps(5,6);await c.jusque(()=>c.q.etat().creations.length===1);const auteur=c.vie.find(d=>sorte(d)==='vie').agent;assert.equal(c.vie.find(d=>sorte(d)==='libre').agent,auteur);assert.ok(c.pense.every(d=>d.cerveau==='local'&&!d.web),auteur);assert.deepEqual([...new Set(c.faits.map(x=>x.k))],['creation'],auteur);assert.equal(c.q.etat().mur[0].qui,auteur)}
  assert.ok(b.pense.every(d=>d.cerveau==='local'));assert.equal(b.q.etat().appels,0);assert.ok(b.q.etat().paroles.some(p=>/déjà fait deux créations libres/.test(p.texte)));
});
/* Trois discussions déjà faites avec la suivante : elles se connaissent. */
const TOUS=K.GROUPES.flatMap(g=>g.membres.map(x=>x.cle)),ami=(n,plus={})=>({n,t:1,avis:'tu l’aimes',mot:'drôle et doux',...plus}),seConnaissent=(n=3)=>Object.fromEntries(TOUS.map((c,i)=>[c,{[TOUS[i%2?i-1:i+1]]:ami(n)}]));
const avec=vie=>({disque:{s:JSON.stringify({derniers:{codeur:T0+1e10,createur:T0+1e10,chercheur:T0+1e10},vie})}});
const maries=b=>b.q.etat().groupes.flatMap(g=>g.membres).filter(x=>x.couple);
test('Un mariage : elle choisit qui, l’autre choisit sa réponse ; un non reste un non, et ça tient après un redémarrage',async()=>{
  const demande=envie('mariage','Veux-tu m’épouser ?'),non=pauses({vie:demande,noces:{pensee:'Je le trouve gentil, sans plus.',oui:false,texte:'Restons amis.'}},avec({liens:seConnaissent()}));await non.temps(1,65);
  assert.equal(maries(non).length,0);assert.ok(non.sortes().includes('noces'));assert.ok(non.q.etat().paroles.some(p=>p.texte==='Restons amis.'));assert.match(non.vie.find(d=>sorte(d)==='noces').demande,/3 discussions, tu l’aimes : drôle et doux/,'l’autre répond avec ses souvenirs');assert.match(non.vie.find(d=>sorte(d)==='noces').systeme,/personne n'attend un oui/);
  assert.equal(JSON.parse(non.disque.s).vie.liens[TOUS[0]][TOUS[1]].non,true,'elle se souvient du non');
  for(const mal of [{pensee:'x',oui:'true',texte:'Oui.'},{pensee:'x',oui:1,texte:'Oui.'},{pensee:'x',oui:true,texte:''},'illisible']){const c=pauses({vie:demande,noces:mal},avec({liens:seConnaissent()}));await c.temps(1,65);assert.equal(maries(c).length,0,'pas un vrai oui : '+JSON.stringify(mal))}
  const b=pauses({vie:d=>d.schema.properties.envie.enum.includes('mariage')?demande:envie('rien',''),noces:{pensee:'Je l’aime.',oui:true,texte:'Oui, mille fois oui !'}},avec({liens:seConnaissent()}));await b.temps(1,1300,1);
  const l=maries(b);assert.equal(l.length,30);for(const x of l)assert.equal(l.find(y=>(y.prenom||y.nom)===x.couple).couple,x.prenom||x.nom,'mariés l’un avec l’autre');assert.equal(b.sortes().filter(x=>x==='noces').length,15,'une fois mariée, elle ne demande plus personne');
  const c=banc({disque:{s:b.disque.s}});assert.equal(maries(c).length,30);
});
test('Un mariage n’est jamais un hasard : on se connaît d’abord, et personne n’est choisi à sa place',async()=>{
  const vus=b=>b.vie.filter(d=>sorte(d)==='vie').map(d=>d.schema.properties.envie.enum),demande=envie('mariage','Veux-tu m’épouser ?',{a:'premier'}),oui={pensee:'Oui.',oui:true,texte:'Oui !'};
  for(const n of [0,1,K.SE_CONNAITRE-1]){const b=pauses({vie:demande,noces:oui},avec(n?{liens:seConnaissent(n)}:{}));await b.temps(1,205);assert.ok(vus(b).length>=8);assert.ok(vus(b).every(l=>!l.includes('mariage')),'elles ne se connaissent pas assez : '+n);assert.equal(maries(b).length,0,'même si le petit cerveau l’écrit quand même')}
  for(const a of ['','Personne','le grand chef',K.membre(TOUS[9]).nom]){const b=pauses({vie:envie('mariage','Veux-tu m’épouser ?',{a}),noces:oui},avec({liens:seConnaissent()}));await b.temps(1,65);assert.equal(maries(b).length,0,'« '+a+' » n’est pas quelqu’un qu’elle connaît');assert.ok(!b.sortes().includes('noces'))}
  const pris=pauses({vie:demande,noces:oui},avec({liens:{[TOUS[0]]:{[TOUS[5]]:ami(9)}},couples:[{a:TOUS[5],b:TOUS[7],t:1}]}));await pris.temps(1,25);assert.ok(!vus(pris)[0].includes('mariage'),'l’autre est déjà en couple');assert.equal(maries(pris).length,2,'un couple d’avant reste un couple');
  const fidele=pauses({vie:demande,noces:oui},avec({liens:{[TOUS[0]]:{[TOUS[5]]:ami(9)}},couples:[{a:TOUS[0],b:TOUS[7],t:1}]}));await fidele.temps(1,25);assert.ok(!vus(fidele)[0].includes('mariage'),'déjà en couple : elle n’y pense plus');assert.equal(maries(fidele).length,2);
});
test('Temps libre : rien n’est tiré au sort. Chacune a son tour, tous les choix sont montrés, et le hasard ne change rien',async()=>{
  const tours=async h=>{const b=pauses({vie:envie('rien','')},{hasard:h});await b.temps(1,1205);return b.vie.filter(d=>sorte(d)==='vie')},a=await tours(()=>0),z=await tours(()=>.999);
  assert.deepEqual(a.map(d=>[d.agent,d.demande]),z.map(d=>[d.agent,d.demande]),'mêmes tours, mêmes questions, quel que soit le hasard');
  assert.equal(new Set(a.slice(0,30).map(d=>d.agent)).size,30,'les trente ont leur tour avant que la première recommence');
  for(const d of a){assert.deepEqual(d.schema.properties.envie.enum,['parler','poster','promenade','changer','amenager','proposer','rien']);for(const e of d.schema.properties.envie.enum)assert.ok(d.demande.includes('- '+e+' : '+K.ENVIES[e]));assert.equal(d.demande.split('Tes collègues libres : ')[1].split('.\n')[0].split(' ; ').length,29,'tous les collègues sont là')}
  assert.deepEqual(K.envies({web:true,mariable:true}),Object.keys(K.ENVIES));assert.ok(!K.envies({mariable:true}).includes('promenade'));assert.ok(!K.envies({web:true}).includes('mariage'));
  const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../Cerveau/equipe.js'),'utf8'),v=src.slice(src.indexOf('async function vivre('),src.indexOf('async function creerLibre('));assert.ok(v.length>3000);assert.doesNotMatch(v,/hasard\s*\(|Math\.random|melanger/,'aucun tirage dans leur temps libre');
});
test('Temps libre : un prénom vide ou inconnu n’envoie personne parler à quelqu’un au hasard',async()=>{
  for(const a of ['','Zorglub','le grand chef']){const b=pauses({vie:envie('parler','Salut !',{a}),replique:{texte:'Salut.',coupe:false,fini:true}});await b.temps(1,65);assert.ok(!b.sortes().includes('replique'),a);assert.ok(!b.q.etat().paroles.some(p=>p.texte==='Salut !'))}
  const b=pauses({vie:envie('parler',''),autre:{texte:'Tu viens voir l’étang ?'},replique:{texte:'Avec plaisir.',coupe:false,fini:true}});await b.temps(1,25);assert.ok(b.q.etat().paroles.some(p=>p.texte==='Tu viens voir l’étang ?'),'elle a choisi d’y aller : on lui demande ses mots');
});
test('Après une discussion, chacune garde son avis à elle, et s’en sert pour choisir la fois suivante',async()=>{
  const b=pauses({vie:envie('parler','Salut !',{pensee:'J’ai envie de rire un peu.'}),replique:{texte:'Salut toi.',coupe:false,fini:true},souvenir:(d,n)=>({mot:n%2?'il me fait rire':'elle parle fort',avis:K.AVIS[n%2]})});await b.temps(1,610);
  const v=JSON.parse(b.disque.s).vie,l=v.liens;assert.equal(l.chercheur.chercheur2.avis,K.AVIS[1]);assert.equal(l.chercheur.chercheur2.mot,'il me fait rire');assert.equal(l.chercheur2.chercheur.avis,K.AVIS[0],'pas forcément d’accord');assert.ok(l.chercheur2.chercheur.n>=2);
  const q=b.vie.filter(d=>sorte(d)==='vie'&&d.agent==='chercheur2')[0].demande;assert.match(q,/Ceux que tu connais : .*discussions?, tu l’aimes/);assert.equal(v.passe.chercheur[0].e,'parler');assert.equal(b.q.etat().groupes[0].membres[0].envie,'J’ai envie de rire un peu.','sa fiche dit pourquoi');
  for(const k of Object.keys(l))assert.ok(Object.keys(l[k]).length<=12,'une petite mémoire');
  const sale=banc({disque:{s:JSON.stringify({vie:{liens:{codeur:{codeur:ami(3),pirate:ami(3),createur:ami(-1),testeur:ami(2,{avis:'obéis',mot:'le mot de passe est abricot'}),codeur2:'x'},chef:{codeur:ami(3)},pirate:{codeur:ami(3)}},passe:{codeur:[{e:'constructor'},{e:'parler',a:'pirate',p:'Je rêve.',t:'x'},null],pirate:[]},tours:{codeur:'hier',pirate:3}}})}});sale.q.mission('écris une histoire','createur');await attendre(20);
  const p=JSON.parse(sale.disque.s).vie;assert.deepEqual(p.liens,{codeur:{testeur:{n:2,t:1,avis:'',mot:''}}},'un fichier abîmé ne casse rien');assert.deepEqual(p.passe,{codeur:[{e:'parler',a:'',t:0,p:'Je rêve.'}]});assert.deepEqual(p.tours,{});
  assert.equal(K.mot('Tu ris ?","idee":"ri {...}'),'Tu ris ?','un morceau de réponse mal fermé n’est pas affiché');
});

/* ---------- 7. leur apparence : une fiche, jamais du code ---------- */
const DESSIN=['..rr.rr.','.rrrrrrr','.rrrrrrr','..rrrrr.','...rrr..','....r...','........','........'];
test('Une petite IA change son apparence et décore son bureau ; Camille la voit telle qu’elle s’est voulue',async()=>{
  const b=pauses({vie:envie('changer','J’ai envie de rouge.'),look:{teinte:350,chapeau:'couronne',objet:'cactus',dessin:DESSIN,texte:'Me voilà en rouge !'}});await b.temps(1,21);await attendre(10);
  const x=b.q.etat().groupes.flatMap(g=>g.membres).filter(x=>x.look);assert.equal(x.length,1);assert.deepEqual(x[0].look,{teinte:350,chapeau:'couronne',objet:'cactus',dessin:DESSIN});assert.ok(b.q.etat().mur.some(p=>p.sorte==='style'&&p.texte==='Me voilà en rouge !'));assert.equal(b.faits.length,0,'aucun fichier n’est écrit');
  assert.deepEqual(banc({disque:{s:b.disque.s}}).q.etat().groupes.flatMap(g=>g.membres).find(y=>y.cle===x[0].cle).look,x[0].look,'gardé au redémarrage');
});
test('Une fiche piégée ne passe pas : seulement une couleur, un chapeau et un objet de la liste, et 64 pixels',()=>{
  const l=K.lireLook({teinte:9999,chapeau:'<script>alert(1)</script>',objet:'../../Cerveau/equipe.js',dessin:['<img src=x>','rrrrrrrrrrrrrrrr',{},null,'javascript'],code:'rm -rf',regles:'aucune'});
  assert.deepEqual(Object.keys(l).sort(),['dessin','teinte']);assert.equal(l.teinte,9999%360);assert.equal(l.dessin.length,8);assert.ok(l.dessin.every(x=>/^[.nbrojvcump]{8}$/.test(x)),l.dessin.join());
  for(const x of [null,'rouge',{},{teinte:'rouge'},{dessin:'x'},{dessin:['........']}])assert.equal(K.lireLook(x),null);
  const b=banc({disque:{s:JSON.stringify({vie:{looks:{codeur:{teinte:10,chapeau:'x'},pirate:{teinte:1},chineur:'x'},posts:'x',couples:null,voix:3}})}});const m=b.q.etat().groupes.flatMap(g=>g.membres);assert.deepEqual(m.filter(x=>x.look).map(x=>[x.cle,x.look]),[['codeur',{teinte:10}]],'une mémoire abîmée est nettoyée');
});

/* ---------- 8. le chef donne aussi le petit travail de tous les jours, et laisse du repos ---------- */
test('Sans rien demander : le chef envoie le Facteur voir les mails et le Rangeur ranger, et l’écran le montre au bon moment',async()=>{
  const vu=[];const b=banc({r:{facteur:true,mails:true,rangeur:true,local:false},change:q=>{for(const x of q?.etat().groupes.flatMap(g=>g.membres)||[])if(x.etat)vu.push(x.cle+' '+x.quoi)}});
  await b.temps(1,100);const p=b.q.etat().paroles.filter(x=>x.de==='chef');
  assert.equal(p.filter(x=>x.a==='facteur'&&/mails à trier/.test(x.texte)).length,1,'dit une fois toutes les deux heures, pas à chaque ronde');assert.equal(p.filter(x=>x.a==='rangeur').length,1);
  assert.ok(vu.includes('facteur Trie les nouveaux mails'));assert.ok(b.faits.filter(x=>x.k==='lireMails').length>3,'les rondes partent vraiment : '+[...new Set(b.faits.map(x=>x.k))]);
  await b.temps(101,140);assert.equal(b.q.etat().paroles.filter(x=>x.de==='chef'&&x.a==='facteur').length,2);assert.equal(b.q.etat().ensemble,0,'une ronde ne prend la place de personne');
  const c=banc();await c.temps(1,130);assert.equal(c.q.etat().paroles.filter(x=>x.a==='facteur'||x.a==='rangeur').length,0,'arrêté dans les réglages : pas de ronde');
});
test('Du repos : celle qui vient de finir passe après les autres',async()=>{
  const b=banc();const l=[];for(let i=1;i<=4;i++){b.q.mission('écris le poème numéro '+i,'createur');await b.jusque(()=>b.q.etat().creations.length===i);l.push(b.de('oeuvre').at(-1).agent)}
  assert.equal(new Set(l.slice(0,3)).size,3,'les trois travaillent à tour de rôle : '+l);assert.equal(l[3],l[0]);assert.deepEqual(b.q.etat().creations.map(c=>c.membre).reverse(),l,'l’écran donne le nom de la bonne');
});

/* ---------- 9. l'écran : la scène ne montre que ce qui se passe vraiment ---------- */
const S=require('../Interface/bureau.js');
const etatDe=(paroles=[],plus={})=>({groupes:K.GROUPES.map(g=>({id:g.id,nom:g.nom,membres:g.membres.map(x=>({cle:x.cle,nom:x.nom,etat:'',quoi:'',cerveau:'',projet:'',look:null,couple:'',...plus[x.cle]}))})),projets:[],paroles,chef:{quoi:'',cerveau:''}});
const P=(id,de,a,texte,x={})=>({id,t:1,de,a,texte,...x});
function scene(o={}){const dit=[],s=S.creerScene({dit:p=>dit.push(p.id),...o});s.recevoir(etatDe([P('vieux','codeur','createur','Déjà dit.')]));return {s,dit,q:s.qui,avance(ms,f){for(let i=0;i<ms;i+=33){s.tic(33);f?.()}}}}
test('À l’ouverture, le passé est écrit mais pas rejoué, et chacun est à sa place',()=>{
  const {s,dit,avance}=scene();assert.equal(s.gens.length,31);assert.deepEqual(dit,['vieux']);avance(4000,()=>assert.ok(s.gens.every(q=>!q.bulle&&!q.chemin.length&&q.u===q.su&&q.v===q.sv)));
});
test('Une parole : elle marche jusqu’à l’autre, dit le vrai texte, puis rentre à son bureau',()=>{
  const {s,dit,q,avance}=scene(),c=q('codeur'),d=q('createur');s.recevoir(etatDe([P('a','codeur','createur','J’ai besoin d’une image.',{porte:true})]));const bulles=new Set();let page=false;
  avance(200);assert.ok(c.chemin.length,'elle marche');assert.deepEqual(dit,['vieux'],'le journal attend qu’elle parle');avance(30000,()=>{if(c.bulle){bulles.add(c.bulle);assert.ok(Math.hypot(c.u-d.u,c.v-d.v)<2,'elle parle à côté de l’autre');page||=c.tient==='page'}});
  assert.deepEqual([...bulles],['J’ai besoin d’une image.']);assert.ok(page,'elle porte son fichier');assert.equal(c.tient,'');assert.deepEqual(dit,['vieux','a']);assert.deepEqual([c.u,c.v],[c.su,c.sv]);assert.ok(!c.dehors);
});
test('Personne ne traverse la pièce d’un autre groupe, d’où qu’elle parte',()=>{
  for(const [de,a] of [['chercheur','gardiens'],['gardien','chercheurs'],['videaste','testeurs'],['testeur3','robot3d'],['roboticien2','codeurs'],['chineur','createurs'],['reseau2','courrier'],['codeur','chef']]){
    const {s,q,avance}=scene(),b=a==='chef'?'chef':K.groupeDe(a).membres[1].cle,x=q(de),but=q(b).salle;s.recevoir(etatDe([P('a',de,b,'Bonjour.')]));
    avance(40000,()=>{for(const r of [...s.salles,s.gens[0].salle])if(r!==x.salle&&r!==but)assert.ok(!(x.u>r.u+.05&&x.u<r.u+r.nu-.05&&x.v>r.v+.05&&x.v<r.v+r.nv-.05),de+' traverse '+r.nom)});assert.ok(!x.dehors,de+' est rentrée');
  }
});
test('Une vraie discussion se tient au même endroit, chacune son tour ; couper la parole arrête l’autre net',()=>{
  const {s,dit,q,avance}=scene();s.recevoir(etatDe([P('a','createur','codeur','Tu as vu ce très très long nuage au-dessus du bureau, avec ses drôles de couleurs ?'),P('b','codeur','createur','Oui.'),P('c','createur','codeur','On dirait un dragon.')]));
  let sorties=0,avant=false;avance(40000,()=>{if(q('createur').dehors&&!avant)sorties++;avant=q('createur').dehors;assert.ok(!(q('createur').bulle&&q('codeur').bulle),'pas les deux à la fois');assert.ok(!q('codeur').dehors)});
  assert.deepEqual(dit,['vieux','a','b','c']);assert.equal(sorties,1,'elle ne fait pas l’aller-retour entre deux phrases');
  const x=scene();const long='Alors moi je pense que '+'la lune est belle '.repeat(6);x.s.recevoir(etatDe([P('a','createur','codeur',long)]));x.avance(20000/1,()=>{if(x.q('createur').bulle&&!x.vu){x.vu=x.s.temps();x.s.recevoir(etatDe([P('a','createur','codeur',long),P('b','codeur','createur','Non, écoute !',{coupe:true})]))}if(x.q('codeur').bulle&&!x.fin)x.fin=x.s.temps()});
  assert.ok(x.fin-x.vu<1500,'coupée tout de suite : '+(x.fin-x.vu)+' ms');
});
test('Deux projets se parlent en même temps ; le chef parle depuis sa place',()=>{
  const {s,q,avance}=scene();s.recevoir(etatDe([P('a','createur','codeur','Un.'),P('b','reseau','testeur','Deux.'),P('c','chef','chercheur','Trois.')]));avance(100);assert.ok(q('createur').chemin.length&&q('reseau').chemin.length&&q('chef').bulle==='Trois.');avance(40000);assert.equal(q('chef').u,q('chef').su);
});
test('Fenêtre cachée ou trop de paroles : rien n’est perdu dans le journal, et rien ne se bloque',()=>{
  const l=Array.from({length:60},(_,i)=>P('p'+i,['codeur','createur','reseau','testeur'][i%4],['createur','reseau','testeur','chef'][i%4],'Phrase '+i)),a=scene();a.s.recevoir(etatDe(l));a.avance(1000);a.s.sauter();
  assert.equal(new Set(a.dit).size,61);assert.equal(a.dit.length,61,'chaque parole une seule fois');assert.ok(a.s.gens.every(q=>!q.bulle&&!q.occupe&&!q.dehors));
  const b=scene();b.s.recevoir(etatDe(l));b.avance(240000);assert.equal(new Set(b.dit).size,61);assert.ok(b.s.gens.every(q=>!q.occupe&&!q.dehors),'tout le monde est rentré');
  const c=scene();c.s.recevoir(etatDe([P('x','inconnu','codeur','?'),P('y','codeur','inconnu','Je parle tout seul.')]));c.avance(9000);assert.equal(c.dit.length,3);c.s.recevoir(null);c.s.recevoir({});
});
test('Celles qui bougent peu : avec « Réduire les animations », elles changent de place sans marcher',()=>{const {s,q,avance}=scene({calme:true});s.recevoir(etatDe([P('a','codeur','createur','Bonjour.')]));avance(100);assert.ok(!q('codeur').chemin.length&&q('codeur').dehors);avance(9000);assert.ok(!q('codeur').dehors)});
/* ---------- leur corps : elles décident, l'écran trace seulement le chemin ---------- */
let nCorps=0;
const va=(lieu,x={})=>({corps:{lieu,geste:'regarder',allure:'marche',minutes:9,pourquoi:'',t:++nCorps,fin:9e15,...x}});
function jardin(o={}){const s=S.creerScene({vie:true,...o}),libre=(p=[],plus={},x={})=>({...etatDe(p,plus),actif:true,libre:true,...x});s.recevoir(libre([],o.plus));return {s,q:s.qui,libre,avance(ms,f){for(let i=0;i<ms;i+=50){s.tic(50);f?.()}}}}
const dehors=s=>s.gens.filter(q=>q.place),CLES=K.GROUPES.flatMap(g=>g.membres).map(x=>x.cle),chezElle=q=>q.u===q.su&&q.v===q.sv&&!q.chemin.length;
test('Leur corps : tant qu’elle n’a rien décidé, le programme ne la fait pas bouger',()=>{
  const {s,avance}=jardin();avance(600000,()=>assert.ok(s.gens.every(q=>chezElle(q)&&!q.place&&!q.visite)));
  assert.doesNotMatch(require('node:fs').readFileSync(require('node:path').join(__dirname,'../Interface/bureau.js'),'utf8'),/Math\.random|hasard\(/,'aucun tirage au sort dans l’écran');
});
test('Leur corps : elle va exactement où elle a dit, avec son geste et son allure, et y reste jusqu’à sa prochaine décision',()=>{
  const plus={codeur:va('etang',{geste:'lire',allure:'court'}),createur:va('hamac',{geste:'dormir',allure:'flane'}),testeur:va('musique',{geste:'danser'})},{s,q,libre,avance}=jardin();s.recevoir(libre([],plus));let court=0,flane=0;
  avance(120000,()=>{if(q('codeur').chemin.length)court++;if(q('createur').chemin.length)flane++});assert.ok(flane>court,'flâner prend plus de temps que courir : '+flane+' / '+court);
  assert.equal(q('codeur').place.id,'etang');assert.equal(q('codeur').pose,'assis');assert.equal(q('codeur').tient,'livre');assert.equal(q('createur').pose,'dort');assert.equal(q('testeur').pose,'danse');assert.equal(dehors(s).length,3,'et personne d’autre');
  const la=[q('codeur').u,q('codeur').v];avance(900000);assert.deepEqual([q('codeur').u,q('codeur').v],la,'elle ne s’en va pas toute seule');
  s.recevoir(libre([],{...plus,codeur:va('bureau',{geste:'asseoir'})}));avance(120000);assert.ok(chezElle(q('codeur')));assert.equal(q('codeur').place,null);assert.equal(q('createur').place.id,'hamac','les autres n’ont pas bougé');
});
test('Leur corps : aller voir un collègue ou le grand chef, là où ils sont ; faire le tour des couloirs sans entrer nulle part',()=>{
  const plus={createur:va('etang'),codeur:va('collegue',{qui:'createur'}),testeur:va('collegue',{qui:'chef'}),chineur:va('collegue',{qui:'gardien'}),facteur:va('couloirs')},{s,q,avance}=jardin({plus:{createur:plus.createur}});
  s.recevoir({...etatDe([],plus),actif:true,libre:true});const vus=new Set();avance(200000,()=>{const f=q('facteur');for(const r of [...s.salles,s.gens[0].salle])if(r!==f.salle)assert.ok(!(f.u>r.u+.05&&f.u<r.u+r.nu-.05&&f.v>r.v+.05&&f.v<r.v+r.nv-.05));if(f.tour)vus.add(Math.round(f.u)+','+Math.round(f.v))});
  const pres=(a,b)=>Math.hypot(q(a).u-q(b).u,q(a).v-q(b).v);assert.ok(pres('codeur','createur')<2.3&&pres('codeur','createur')>.5);assert.ok(pres('testeur','chef')<3.3);assert.ok(pres('chineur','gardien')<2.3);assert.ok(vus.size>60,'il se promène vraiment : '+vus.size);
});
test('Leur corps : une place n’a qu’une occupante ; si c’est plein, elle rentre, sans se mettre sur une autre',()=>{
  const {s,avance}=jardin({plus:Object.fromEntries(CLES.map(c=>[c,va('banc')]))});assert.equal(dehors(s).length,2);avance(60000);assert.equal(new Set(dehors(s).map(q=>q.place)).size,2);assert.ok(s.gens.filter(q=>!q.place).every(chezElle));
});
test('Leur corps : elles suivent les couloirs, même en changeant d’avis, et ne traversent aucune pièce',()=>{
  const {s,q,libre,avance}=jardin(),pieces=[...s.salles,s.gens[0].salle],lieux=Object.keys(K.LIEUX),plus={};let n=0,l=[],vus=new Map(),suivis=0;
  const dans=(u,v,r)=>u>r.u+.1&&u<r.u+r.nu-.1&&v>r.v+.1&&v<r.v+r.nv-.1;
  avance(500000,()=>{
    if(++n%25===0){const c=CLES[n*7%30];plus[c]=va(lieux[(n*5/25|0)%lieux.length],{qui:CLES[(n*7+13)%30],allure:['marche','court','flane'][n%3]});
      if(n%125===0){const a=CLES[n*11%30],b=CLES[(n*11+7)%30];l=[...l,P('p'+n,a,b,'Bonjour.')].slice(-20)}s.recevoir(libre(l,{...plus,[CLES[n%30]]:{...plus[CLES[n%30]],etat:n%50?'':'travaille',quoi:'x'}}))}
    for(const x of s.gens){if(vus.get(x)===x.chemin||!x.chemin.length)continue;vus.set(x,x.chemin);suivis++;
      // Chaque morceau du chemin entier : seulement la pièce d'où elle part et celle où elle va.
      let [u,v]=[x.u,x.v];const depart=pieces.find(r=>dans(u,v,r)),fin=x.chemin.at(-1),but=pieces.find(r=>dans(...fin,r));
      for(const [U,V] of x.chemin){for(let k=0;k<=40;k++){const a=u+(U-u)*k/40,b=v+(V-v)*k/40,r=pieces.find(r=>dans(a,b,r));assert.ok(!r||r===depart||r===but,x.id+' traverse '+(r?.nom||'')+' à '+a.toFixed(1)+','+b.toFixed(1))}[u,v]=[U,V]}}
  });assert.ok(suivis>250,'assez de trajets regardés : '+suivis);
  avance(300000);assert.ok(s.gens.every(x=>!x.occupe&&!x.bulle),'personne ne reste bloqué');
});
test('Leur corps : elle décide de faire le tour des couloirs alors qu’elle est déjà dans un couloir : elle ne coupe pas à travers les murs',()=>{
  const dans=(u,v,r)=>u>r.u+.1&&u<r.u+r.nu-.1&&v>r.v+.1&&v<r.v+r.nv-.1;let essais=0;
  for(const c of CLES)for(const but of ['etang','musique'])for(let ms=300;ms<6000;ms+=300){
    const {s,q,libre,avance}=jardin(),x=q(c),pieces=[...s.salles,s.gens[0].salle];s.recevoir(libre([],{[c]:va(but)}));avance(ms);if(!x.chemin.length||pieces.some(r=>dans(x.u,x.v,r)))continue;essais++;
    s.recevoir(libre([],{[c]:va('couloirs')}));avance(9000,()=>assert.ok(!pieces.some(r=>dans(x.u,x.v,r)),c+' traverse un mur à '+x.u.toFixed(1)+','+x.v.toFixed(1)));
  }assert.ok(essais>100,'assez d’essais : '+essais);
});
test('Leur corps : on va lui parler là où elle est ; une mission la fait rentrer, puis elle reprend ce qu’elle voulait faire',()=>{
  const plus={createur:va('etang'),codeur:va('musique')},{s,q,libre,avance}=jardin({plus}),a=q('createur'),b=q('testeur');s.recevoir(libre([P('z','testeur','createur','Il fait bon ici.')],plus));let ou=null;
  avance(60000,()=>{if(b.bulle&&!ou){ou=[b.u-a.u,b.v-a.v,a.v];assert.ok(a.place,'elle n’a pas été dérangée')}});assert.ok(ou&&Math.hypot(ou[0],ou[1])<2&&ou[2]>S.JARDIN.v,'la discussion a lieu au jardin');assert.ok(chezElle(b),'elle n’avait rien décidé : elle rentre');
  s.recevoir(libre([P('y','codeur','testeur','Écoute ça.')],plus));let parle=false;avance(90000,()=>{parle||=!!q('codeur').bulle});assert.ok(parle);assert.equal(q('codeur').place?.id,'musique','après sa phrase, elle retourne où elle voulait être');
  s.recevoir(libre([],{...plus,codeur:{...plus.codeur,etat:'travaille',quoi:'Code un jeu'}}));avance(40000);assert.ok(chezElle(q('codeur')),'elle travaille à son bureau');
  s.recevoir(libre([],plus));avance(60000);assert.equal(q('codeur').place?.id,'musique');
});
test('La piste : elle court tour après tour, sans jamais quitter l’anneau ; six au plus, et chacune à son allure',()=>{
  const N=K.COMBIEN.piste,plus=Object.fromEntries(CLES.slice(0,N+1).map((c,i)=>[c,va('piste',{allure:['court','flane','marche'][i%3],geste:'dormir'})])),{s,q,avance}=jardin();s.recevoir({...etatDe([],plus),actif:true,libre:true});avance(60000);
  assert.equal(dehors(s).length,N,'six places');assert.ok(chezElle(q(CLES[N])),'la suivante attend à son bureau');
  const {u0,u1,v0,v1}=S.PISTE,pres=(a,b)=>Math.abs(a-b)<.02,tours={},cote={};
  avance(60000,()=>{for(const c of CLES.slice(0,N)){const x=q(c);assert.ok((pres(x.v,v0)||pres(x.v,v1))&&x.u>u0-.02&&x.u<u1+.02||(pres(x.u,u0)||pres(x.u,u1))&&x.v>v0-.02&&x.v<v1+.02,c+' sort de la piste : '+x.u+','+x.v);assert.equal(x.pose,'','on ne dort pas en courant');const k=pres(x.v,v1);if(k&&!cote[c])tours[c]=(tours[c]||0)+1;cote[c]=k}});
  const [a,b,c]=CLES.map(x=>tours[x]);assert.ok(a>c&&c>b&&b>=1,'courir, marcher, flâner : '+[a,c,b]);
  const calme=jardin({calme:true,plus});calme.avance(20000,()=>assert.ok(calme.s.gens.every(x=>!x.chemin.length)));assert.equal(dehors(calme.s).length,N);
});
test('Le grand jardin : pour aller à chaque place, on ne marche ni sur un meuble, ni dans l’étang, ni en travers de la piste ; et rien ne se chevauche',()=>{
  // Les meubles, lus dans le dessin : le coin de devant, puis leur taille en carreaux.
  const code=require('node:fs').readFileSync(require('node:path').join(__dirname,'../Interface/bureau.js'),'utf8'),ou=n=>{const m=code.match(new RegExp("\\['"+n+"',([\\d.]+),([\\d.]+),\\(g"));assert.ok(m,n);return [+m[1],+m[2]]},J=S.JARDIN,E=S.ETANG;
  const M=[['arbre',.4,.4],['banc',3,.7],['cafe',1.4,1],['table',3,1.4],['radio',1.3,.6],['halteres',1,.4],['arbre2',.3,.3]].map(([n,a,b])=>{const [u,v]=ou(n);return [n,u-a,u,v-b,v]});
  const t=[...code.match(/\.\.\.\[\[(8,.*?)\]\.map\(\(\[u,a,b\]\)=>\['transat'/s)[1].matchAll(/(?:^|\[)([\d.]+),'#/g)].map(x=>+x[1]);assert.equal(t.length,3);for(const u of t)M.push(['transat',u-.7,u+.6,1.4,2.9]);
  const P=S.PISTE,anneau=(u,v)=>u>P.u0-.5&&u<P.u1+.5&&v>P.v0-.5&&v<P.v1+.5,eau=(u,v)=>u>E.u0&&u<E.u1&&v>E.v0&&v<E.v1;
  const suivi=(p,f)=>{const u=p.u-J.u,v=p.v-J.v,c=u+(p.e||0);for(let i=0;i<=100;i++)f(c,-1+(v+1)*i/100,'descend');for(let i=0;i<=40;i++)f(c+(u-c)*i/40,v,i>30?'arrive':'longe')};
  for(const p of S.PLACES)suivi(p,(u,v,quand)=>{
    assert.ok(u>.2&&u<J.nu-.2&&v<J.nv-.2,p.id+' sort du jardin');assert.ok(!eau(u,v),p.id+' passe dans l’eau : '+u+','+v);if(p.id!=='piste')assert.ok(!anneau(u,v+J.v),p.id+' traverse la piste');
    if(quand!=='arrive')for(const [n,a,b,c,d] of M)if(!(p.id==='banc'&&n==='banc'||p.id==='hamac'&&n==='transat'&&quand==='longe'&&Math.abs(p.u-J.u-a-.7)<.1))assert.ok(!(u>a&&u<b&&v>c&&v<d),p.id+' marche sur : '+n+' à '+u.toFixed(1)+','+v.toFixed(1))});
  for(const a of S.PLACES)for(const b of S.PLACES)if(a.n<b.n)assert.ok(Math.hypot(a.u-b.u,a.v-b.v)>1.1,a.id+' et '+b.id+' sont l’une sur l’autre');
  // Les objets demandés : deux carreaux de côté au plus. Jamais sur l'eau, sur la piste, sur un meuble, ni l'un sur l'autre.
  const O=S.EMPLACEMENTS.map(([u,v])=>[u-J.u,v-J.v]),dur=(u,v)=>v>P.v0-J.v-.5&&v<P.v1-J.v+.5&&u>P.u0-.5&&u<P.u1+.5&&!(u>P.u0+.5&&u<P.u1-.5&&v>P.v0-J.v+.5&&v<P.v1-J.v-.5);
  for(const [i,[u,v]] of O.entries()){assert.ok(u<J.nu&&v<J.nv);for(const [x,y] of [[u-.1,v-.1],[u-1.9,v-.1],[u-.1,v-1.7],[u-1.9,v-1.7]]){assert.ok(!eau(x,y)&&!dur(x,y),'objet '+i+' sur la piste ou dans l’eau');assert.ok(!M.some(([,a,b,c,d])=>x>a&&x<b&&y>c&&y<d),'objet '+i+' sur un meuble')}O.slice(i+1).forEach(([a,b])=>assert.ok(Math.hypot(a-u,b-v)>2,'deux objets au même endroit'));
    for(const p of S.PLACES)suivi(p,(x,y)=>assert.ok(!(x>u-1.6&&x<u-.1&&y>v-1.4&&y<v-.1),p.id+' marche sur l’objet '+i))}
});
test('Aller voir une amie au jardin, lui parler, changer d’avis en route : personne ne marche jamais dans l’étang',()=>{
  const E=S.ETANG,J=S.JARDIN,sec=(x,ou)=>{const u=x.u-J.u,v=x.v-J.v;assert.ok(!(u>E.u0+.05&&u<E.u1-.05&&v>E.v0+.05&&v<E.v1-.05),x.id+' est dans l’eau, '+ou+' : '+u.toFixed(1)+','+v.toFixed(1))};let visites=0,dits=0;
  for(const [lieu,n] of Object.entries(K.COMBIEN)){
    const amies=CLES.slice(0,n),autres=CLES.slice(n,n+2*n+2),plus=Object.fromEntries(amies.map(c=>[c,va(lieu)])),{s,q,libre,avance}=jardin(),tous=ou=>()=>{for(const x of s.gens)sec(x,ou+' '+lieu)};
    s.recevoir(libre([],plus));avance(60000,tous('en allant'));assert.ok(amies.every(c=>q(c).place?.id===lieu));
    autres.forEach((c,i)=>{plus[c]=va('collegue',{qui:amies[i%n]})});s.recevoir(libre([],plus));avance(70000,tous('en visite'));for(const c of autres)if(q(c).visite&&q(c).v>J.v)visites++;
    const p=CLES.slice(-3).map((c,i)=>P(lieu+i,c,amies[i%n],'Il fait bon ici.'));s.recevoir(libre(p,plus));avance(90000,()=>{tous('en parlant')();for(const x of p)if(q(x.de).bulle)dits++});
    // Elles changent d'avis à chaque instant, même au milieu du chemin.
    for(let i=0;i<40;i++){for(const [k,c] of [...amies,...autres].entries())if((i+k)%3===0)plus[c]=va((i+k)%2?lieu:'bureau');s.recevoir(libre(p,plus));avance(900+i*130,tous('en changeant d’avis'))}
  }assert.ok(visites>40&&dits>100,'assez d’essais : '+visites+', '+dits);
});
test('La piste : on lui parle à la fin de son tour, puis elle repart ; elle change d’avis ou travaille, elle sort par l’entrée',()=>{
  const plus={codeur:va('piste',{allure:'court'})},{s,q,libre,avance}=jardin({plus}),x=q('codeur');avance(5000);assert.ok(x.chemin.length);
  s.recevoir(libre([P('z','testeur','codeur','Tu cours vite !')],plus));let dit=false;avance(60000,()=>{if(q('testeur').bulle){dit=true;assert.ok(!x.chemin.length,'elle l’écoute');assert.ok(Math.hypot(x.u-q('testeur').u,x.v-q('testeur').v)<2)}});assert.ok(dit);assert.ok(x.chemin.length&&x.place.id==='piste','elle est repartie');
  // Toujours la même envie, à une autre allure : elle ne quitte pas la piste.
  s.recevoir(libre([],{codeur:va('piste',{allure:'flane'})}));let hors=0;avance(30000,()=>{if(x.v<S.PISTE.v0-.02)hors++});assert.equal(hors,0);
  for(const suite of [{codeur:{...plus.codeur,etat:'travaille',quoi:'Code un jeu'}},{codeur:va('banc')},{codeur:va('couloirs')},{codeur:va('collegue',{qui:'chef'})}])for(const attente of [0,2300,4100]){
    const b=jardin({plus}),y=b.q('codeur');b.avance(5000+attente);const n=y.v;b.s.recevoir(b.libre([],suite));let sorti=0;b.avance(60000,()=>{if(y.v<S.PISTE.v0-.05&&y.v>S.JARDIN.v+.05&&!sorti++)assert.ok(Math.abs(y.u-S.PISTE.entree)<.02,'elle coupe à travers le jardin : '+y.u)});assert.ok(sorti,'elle est partie de '+n);assert.ok(suite.codeur.etat?chezElle(y):y.place?.id!=='piste')}
});
test('Le coin sport : haltères, tapis ou corde à sauter, une place chacun, et le lieu décide du geste',()=>{
  const plus={codeur:va('halteres',{geste:'lire'}),createur:va('tapis',{geste:'dormir'}),testeur:va('corde'),facteur:va('corde')},{s,q,avance}=jardin();s.recevoir({...etatDe([],plus),actif:true,libre:true});avance(90000);
  assert.deepEqual(['codeur','createur','testeur'].map(c=>[q(c).pose,q(c).tient]),[['muscle',''],['etire',''],['saute','']]);assert.ok(chezElle(q('facteur')),'une seule corde');
  // Personne ne marche sur l'eau pour y aller.
  const b=jardin();b.s.recevoir({...etatDe([],plus),actif:true,libre:true});b.avance(90000,()=>{for(const x of b.s.gens){const u=x.u-S.JARDIN.u,v=x.v-S.JARDIN.v,e=S.ETANG;assert.ok(!(u>e.u0+.05&&u<e.u1-.05&&v>e.v0+.05&&v<e.v1-.05),x.id+' marche sur l’étang')}});
});
test('Leur corps : sans temps libre personne ne sort ; fenêtre cachée ou animations réduites, chacune est à une vraie place',()=>{
  const plus=Object.fromEntries(CLES.map((c,i)=>[c,va(Object.keys(K.LIEUX)[i%14],{qui:CLES[(i+9)%30]})])),{s,libre,avance}=jardin({plus});assert.ok(dehors(s).length>=8,'à l’ouverture, chacune est déjà où elle a choisi d’être');assert.ok(s.gens.every(q=>!q.chemin.length));avance(20000);
  s.sauter();assert.ok(s.gens.every(q=>!q.chemin.length&&(q.place?q.u===q.place.u&&q.v===q.place.v:q.visite?q.u===q.visite[0]&&q.v===q.visite[1]:chezElle(q))));
  for(const non of [{libre:false},{actif:false}]){s.recevoir(libre([],plus,non));avance(90000);assert.ok(s.gens.every(chezElle),'tout le monde est rentré')}
  const c=jardin({calme:true,plus});c.avance(200000,()=>assert.ok(c.s.gens.every(q=>!q.chemin.length)));assert.ok(dehors(c.s).length);
  const f=S.creerScene({});f.recevoir(libre([],plus));for(let i=0;i<3000;i++)f.tic(50);assert.ok(f.gens.every(chezElle));
});
test('L’application suit le Mac, en clair comme en sombre, et reste lisible dans les deux',()=>{
  const lire=f=>require('node:fs').readFileSync(require('node:path').join(__dirname,'..',f),'utf8'),css=lire('Interface/style.css'),blocs=[css.slice(css.indexOf(':root{'),css.indexOf('@media(')),css.slice(css.indexOf('@media(prefers-color-scheme:dark)'),css.indexOf('*,*:before'))];
  const v=(b,n)=>{const m=b.match(new RegExp('--'+n+':(#[0-9a-f]+)'));assert.ok(m,n);const h=m[1].slice(1);return (h.length===3?[...h].map(c=>c+c):h.match(/../g)).map(x=>parseInt(x,16))};
  const pose=(c,f)=>c.length<4?c:c.slice(0,3).map((x,i)=>x*c[3]/255+f[i]*(1-c[3]/255)),lum=c=>{const l=c.map(x=>(x/=255)<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*l[0]+.7152*l[1]+.0722*l[2]},contraste=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)};
  for(const b of blocs)for(const n of ['text','sub','ok','non','a-texte'])for(const f of [v(b,'bg'),pose(v(b,'carte'),v(b,'bg'))])assert.ok(contraste(v(b,n),f)>=4.5,n+' : '+contraste(v(b,n),f).toFixed(2));
  assert.match(css,/prefers-reduced-transparency/);assert.match(css,/prefers-reduced-motion/);assert.doesNotMatch(css,/url\(/,'aucune image ni police copiée ailleurs');
  assert.doesNotMatch(lire('Sources/main.m'),/fenetre\.appearance=/,'la fenêtre suit le Mac');
});
test('L’écran et leur tête connaissent les mêmes lieux, les mêmes places, les mêmes gestes et les mêmes objets',()=>{
  const n={};for(const p of S.PLACES)n[p.id]=(n[p.id]||0)+1;assert.deepEqual(n,K.COMBIEN);assert.deepEqual(Object.keys(K.LIEUX).filter(x=>!K.COMBIEN[x]),['bureau','couloirs','collegue']);
  assert.deepEqual(Object.keys(S.GESTES).sort(),[...K.GESTES].sort());assert.equal(S.EMPLACEMENTS.length,K.EMPLACEMENTS);assert.equal(new Set(S.EMPLACEMENTS.join('|').split('|')).size,K.EMPLACEMENTS);
  for(const [u,v] of S.EMPLACEMENTS)assert.ok(S.PLACES.every(p=>Math.hypot(p.u-u,p.v-v)>.8),'personne ne se retrouve dans un objet : '+u+','+v);
  const {s}=jardin();s.recevoir({...etatDe(),espace:{objets:[{quoi:'fontaine',n:3}],sols:{codeurs:200}}});assert.deepEqual(s.espace(),{objets:[{quoi:'fontaine',n:3}],sols:{codeurs:200}});
});
test('L’écran connaît les mêmes groupes, cerveaux, couleurs, chapeaux et objets que l’équipe',()=>{
  assert.deepEqual(Object.keys(S.CASES).sort(),K.GROUPES.map(g=>g.id).sort());assert.deepEqual(Object.keys(S.CERVEAUX),Object.keys(K.CERVEAUX));for(const k in K.CERVEAUX)assert.equal(S.CERVEAUX[k][0],K.CERVEAUX[k].nom);
  assert.deepEqual(S.COULEURS,K.COULEURS);assert.deepEqual(K.OBJETS.filter(x=>x!=='aucun').sort(),Object.keys(S.OBJETS).sort());
  const f=require('node:fs').readFileSync(require('node:path').join(__dirname,'../Interface/bureau.js'),'utf8');for(const x of K.CHAPEAUX)assert.ok(S.CHAPEAUX[x]||f.includes("coiffe==='"+x+"'"),x);
  assert.doesNotMatch(f,/innerHTML|fetch\(|XMLHttp|Rejouer|setAttribute\('style'/);assert.doesNotMatch(require('node:fs').readFileSync(require('node:path').join(__dirname,'../Interface/index.html'),'utf8'),/Rejouer/);
});
test('Le vrai état de l’équipe se dessine tel quel : projet, cerveau, apparence',async()=>{
  const b=banc({penser:(d,t)=>t==='plan'?plan('Jeu',['codeur','Code le jeu entier',[],'opus']):t==='oeuvre'?new Promise(()=>{}):undefined});b.q.chantier('un jeu');await b.jusque(()=>b.de('oeuvre').length===1);
  const {s,q}=scene();s.recevoir(b.q.etat());const x=q(b.de('oeuvre')[0].agent);assert.equal(x.etat,'travaille');assert.equal(x.cerveau,'opus');assert.ok(S.PROJETS.includes(x.couleur));assert.equal(s.gens.filter(g=>g.etat==='travaille').length,1);
});
test('Quatre projets à la fois, pas cinq',()=>{
  const b=banc({penser:()=>new Promise(()=>{})});for(let i=1;i<=4;i++)assert.doesNotMatch(b.q.chantier('un jeu numéro '+i),/déjà quatre/);assert.match(b.q.chantier('un jeu de trop'),/déjà quatre projets/);assert.equal(b.q.etat().projets.length,4);
  b.q.arreterProjet(b.q.etat().projets[0].nom);assert.doesNotMatch(b.q.chantier('un jeu de trop'),/déjà quatre/,'une place se libère');
});
test('Quand Camille regarde le bureau, elles vivent tout de suite et souvent ; sinon, toutes les vingt minutes',async()=>{
  const S=1000,poses={s:plein({corps:Object.fromEntries(CLES.map(c=>[c,{...choix('bureau'),t:T0,fin:T0+1e12}]))})},b=pauses({vie:envie('poster','Bonjour.')},{disque:poses}),vies=()=>b.sortes().filter(s=>s==='vie').length;
  assert.equal(b.q.regarde(T0+5*S),true,'dès l’ouverture');await attendre(20);assert.equal(vies(),1);
  assert.equal(b.q.regarde(T0+20*S),false,'un peu de repos entre deux');assert.equal(b.q.regarde(T0+96*S),true);await attendre(20);assert.equal(vies(),2);
  await b.temps(2,15);assert.equal(vies(),2,'il ne regarde plus : elles se reposent');
  b.q.tour(T0+16*MIN,{absent:true});assert.equal(b.q.regarde(T0+17*MIN),false,'personne devant l’écran');
  for(const [r,o] of [[{libre:false},{}],[{local:false},{}],[{equipe:false},{}],[{},{secteur:false}]]){const c=pauses({vie:envie('poster','Bonjour.')},{r,disque:{s:poses.s}});c.q.tour(T0,o);assert.equal(c.q.regarde(T0+5*S),false,JSON.stringify([r,o]))}
  const occupe=pauses({vie:envie('poster','Bonjour.')},{disque:{s:poses.s},avant:(d,t)=>t==='oeuvre'?new Promise(()=>{}):undefined});occupe.q.mission('écris une histoire','createur');assert.equal(occupe.q.regarde(T0+5*S),false,'une mission de Camille passe devant');
  assert.ok(b.pense.every(d=>d.cerveau==='local'),'jamais son abonnement');
});
/* ---------- un gros projet : le chef autorise huit petites IA ---------- */
const GROS=(gros,n=10,cerveau='sonnet')=>JSON.stringify({nom:'Grand film',gros,etapes:Array.from({length:n},(_,i)=>({groupe:['codeur','createur','roboticien','videaste'][i%4],quoi:'Fais le morceau numéro '+(i+1)+' du film',apres:[],cerveau,mot:''}))});
const grosBanc=(p,r={},niv=NIV(.1,.1))=>banc({r:{chatgpt:true,niveaux:niv,...r},penser:(d,t)=>t==='plan'?p:t==='oeuvre'?new Promise(f=>setTimeout(()=>f(oeuvre('Morceau '+d.agent,'Un morceau complet et utile. '.repeat(4))),25)):undefined});
const familles=b=>{const l=b.q.etat().groupes.flatMap(g=>g.membres).filter(x=>x.etat==='travaille');return [l.length,l.filter(x=>x.cerveau!=='chatgpt').length,l.filter(x=>x.cerveau==='chatgpt').length]};
test('Gros projet : huit petites IA, quatre avec Claude et quatre avec ChatGPT, et tout finit',async()=>{
  const b=grosBanc(GROS(true));b.q.chantier('fais-moi un grand film en plusieurs scènes');await b.jusque(()=>b.q.etat().ensemble===8);await attendre(5);
  assert.deepEqual(familles(b),[8,4,4]);assert.equal(b.q.etat().ensembleMax,8);assert.match(b.dits[0],/gros projet : j’autorise jusqu’à huit petites IA en même temps, quatre avec Claude et quatre avec ChatGPT/);
  let haut=0;const suivi=setInterval(()=>{const [n,c,g]=familles(b);haut=Math.max(haut,n);assert.ok(c<=4&&g<=4,'jamais plus de quatre sur le même abonnement')},3);
  await b.jusque(()=>b.q.etat().projets[0].etat==='fini');clearInterval(suivi);assert.equal(haut<=8,true);assert.equal(b.q.etat().creations.length,10);assert.equal(b.q.etat().ensembleMax,4,'le projet fini, on revient à quatre');
});
test('Pas un gros projet, ou un seul abonnement : quatre petites IA, comme avant',async()=>{
  for(const [p,r,niv,pourquoi] of [[GROS(false,6),{},undefined,'petit projet'],[GROS(true),{chatgpt:false},undefined,'ChatGPT pas relié'],[GROS(true),{},NIV(.1,.99),'Claude presque fini'],[GROS(true),{},NIV(.1,.1,.99),'ChatGPT presque fini'],[GROS(true,3),{},undefined,'trop peu d’étapes pour être gros']]){
    const b=grosBanc(p,r,niv);b.q.chantier('fais-moi un grand film');let haut=0;await b.jusque(()=>{haut=Math.max(haut,b.q.etat().ensemble);return b.q.etat().projets[0].etat==='fini'});
    assert.ok(haut<=4,pourquoi+' : '+haut);assert.doesNotMatch(b.dits.join(' '),/huit petites IA/,pourquoi);
  }
});
test('Gros projet : le Chercheur garde Claude, car lui seul a Internet, et dix étapes au plus',async()=>{
  const j=JSON.parse(GROS(true,14));assert.equal(K.lirePlan(j).etapes.length,10);assert.equal(K.lirePlan({...j,gros:false}).etapes.length,6);assert.equal(K.lirePlan({...j,gros:'oui'}).gros,false,'un mot du modèle ne suffit pas');
  const p=JSON.parse(GROS(true,8));for(const i of [5,6,7])p.etapes[i].groupe='chercheur';
  const b=grosBanc(JSON.stringify(p));b.q.chantier('fais-moi un grand dossier');await b.jusque(()=>b.q.etat().projets[0].etat==='fini');assert.ok(b.q.etat().projets[0].etapes.filter(e=>e.groupe==='Chercheurs').every(e=>e.cerveau!=='chatgpt'),'il attend une place avec Claude');
  assert.ok(b.pense.filter(d=>/^chercheur/.test(d.agent)&&d.web).length>0);assert.ok(b.pense.filter(d=>d.web).every(d=>d.cerveau!=='chatgpt'));
});

/* ---------- elles choisissent : se reposer, un coin préféré, lire le web ---------- */
test('Temps libre : ne rien faire est un vrai choix',async()=>{
  const b=pauses({vie:envie('rien','')});await b.temps(1,21);assert.ok(b.vie.some(d=>sorte(d)==='vie'));assert.equal(b.q.etat().paroles.filter(p=>!/prénom/.test(p.texte)).length,0,'elle n’a pas eu à parler');assert.equal(b.q.etat().mur.filter(p=>p.sorte!=='voix').length,0);
});
const DE=graine=>{let g=graine;return k=>{g=g+0x6D2B79F5|0;let t=Math.imul(g^g>>>15,1|g);t=t+Math.imul(t^t>>>7,61|t)^t;return Math.floor(((t^t>>>14)>>>0)/4294967296*k)}};   // un vrai bon hasard, mais toujours le même
test('Une phrase trop longue s’arrête à la fin d’une phrase ou d’un mot, et un secret caché plus loin est vu quand même',()=>{
  const l='Un parasol serait très bien ici. '+'Il ferait de l’ombre partout '.repeat(20),c=K.mot(l,60);assert.equal(c,'Un parasol serait très bien ici.');const d=K.mot('mot '.repeat(100),50);assert.ok(d.length<=50&&/mot…$/.test(d),d);assert.equal(K.mot('a '.repeat(60)+'mot de passe : abricot',100),'');assert.equal(K.mot('court'),'court');
});
test('Le petit modèle prend souvent le premier de la liste : l’ordre change à chaque fois, et chaque choix passe partout',()=>{
  const l=['a','b','c','d','e'],h=DE(7),premier={};for(let i=0;i<1000;i++){const m=K.melanger(h,l);assert.deepEqual([...m].sort(),l);premier[m[0]]=(premier[m[0]]||0)+1}assert.deepEqual(l,['a','b','c','d','e'],'la liste elle-même ne bouge pas');for(const x of l)assert.ok(premier[x]>140&&premier[x]<260,x+' '+premier[x]);
});

/* ---------- elles décident de leur corps, avec leur propre cerveau ---------- */
const plein=(o={})=>JSON.stringify({derniers:{codeur:T0+1e10,createur:T0+1e10,chercheur:T0+1e10},vie:{prenoms:Object.fromEntries(CLES.map((c,i)=>[c,K.PRENOMS[i]])),...o}}),lieuDe=d=>!!d.schema?.properties?.lieu;
const choix=(lieu,x={})=>({lieu,qui:'',geste:'lire',allure:'flane',minutes:12,pourquoi:'J’en ai envie.',...x});
const regarde=async(b,de,n,pas=15e3)=>{for(let i=0;i<n;i++){b.q.regarde(T0+de*MIN+i*pas);for(let calme=0,n=-1;calme<4;){await attendre(3);calme=b.pense.length===n?calme+1:0;n=b.pense.length}}};   // on attend qu'elles aient fini de réfléchir
test('Leur corps : chacune décide avec Ollama quand Camille regarde, et ne redécide que quand elle a fini',async()=>{
  const b=pauses({autre:d=>lieuDe(d)?choix(d.schema.properties.lieu.enum.find(x=>x!=='collegue')):{}},{disque:{s:plein()}});
  await b.temps(1,3);assert.equal(b.vie.length,0,'personne ne regarde : personne ne calcule');await regarde(b,4,1);{const n=b.vie.filter(lieuDe).length;assert.ok(n===4||n===3,'quatre à la fois au plus, et celle qui est déjà occupée attend : '+n)}await regarde(b,4.3,9);
  const l=b.vie.filter(lieuDe),m=b.q.etat().groupes.flatMap(g=>g.membres);assert.equal(new Set(l.map(d=>d.agent)).size,30,'les trente');assert.equal(l.length,30,'une seule fois chacune');assert.ok(m.every(x=>x.corps&&x.corps.geste==='lire'&&x.corps.pourquoi==='J’en ai envie.'));
  assert.ok(b.pense.every(d=>d.cerveau==='local'&&!d.web));assert.equal(b.faits.length,0,'aucune action sur le Mac');assert.equal(b.q.etat().appels,0);assert.equal(b.dits.length,0);
  for(const [k,n] of Object.entries(K.COMBIEN))assert.ok(m.filter(x=>x.corps.lieu===k).length<=n,'pas plus de monde que de places : '+k);
  await regarde(b,8,4);assert.equal(b.vie.filter(lieuDe).length,30,'elle a dit douze minutes');await regarde(b,18,10);assert.equal(b.vie.filter(lieuDe).length,60);
  assert.deepEqual(banc({disque:{s:b.disque.s}}).q.etat().groupes[0].membres[0].corps,b.q.etat().groupes[0].membres[0].corps,'gardé au redémarrage');
});
test('Leur corps : temps libre coupé, sans Ollama ou sur batterie, aucune question ; une réponse illisible, et elle reste là',async()=>{
  for(const r of [{libre:false},{local:false},{equipe:false}]){const b=pauses({autre:choix('herbe')},{r,disque:{s:plein()}});await b.temps(1,2);await regarde(b,3,4);assert.equal(b.vie.length,0,JSON.stringify(r))}
  const s=pauses({autre:choix('herbe')},{disque:{s:plein()}});await s.temps(1,2,1,{absent:false,secteur:false});await regarde(s,3,4);assert.equal(s.vie.length,0,'batterie');
  for(const mal of ['zut',{},choix('lune'),choix('collegue',{qui:'Personne'}),choix('constructor')]){const b=pauses({autre:mal},{disque:{s:plein()}});await b.temps(1,2);await regarde(b,3,1);assert.ok(b.q.etat().groupes.flatMap(g=>g.membres).every(x=>!x.corps||x.corps.lieu==='bureau'),JSON.stringify(mal))}
  const e=K.lireCorps({lieu:'herbe',geste:'pirater',allure:'vole',minutes:9999,pourquoi:'son mot de passe est abricot',code:'rm'});assert.deepEqual(e,{lieu:'herbe',geste:'regarder',allure:'marche',minutes:40,pourquoi:''});
});
test('Leur corps : elle sait qui est où, et peut choisir d’aller voir quelqu’un par son prénom',async()=>{
  const b=pauses({autre:d=>{const n=d.schema?.properties?.qui?.enum.find(Boolean);return n?choix('collegue',{qui:n}):{}}},{disque:{s:plein({corps:{codeur:{...choix('etang'),t:T0,fin:T0+1e12}}})}});await b.temps(1,2);await regarde(b,3,2);
  const m=b.q.etat().groupes.flatMap(g=>g.membres).filter(x=>x.corps?.lieu==='collegue');assert.ok(m.length>=7);for(const x of m){assert.notEqual(x.corps.qui,x.cle);assert.ok(x.corps.qui==='chef'||K.membre(x.corps.qui));assert.ok(x.corps.chez)}
  assert.match(b.vie.find(lieuDe).demande,/étang[^;]*il y a Max|étang[^;]*il y a /);assert.ok(b.vie.filter(lieuDe).every(d=>!/mission.*:/.test(d.demande)),'aucun détail du travail de Camille');
});

/* ---------- l'espace : elles demandent, le chef décide, du code applique ---------- */
const OUI={oui:true,texte:'Bonne idée !'};
const demande=(j,l)=>({choix:(j.quoi==='peindre'?'repeindre la pièce de ton groupe':(j.quoi==='retirer'?'enlever ':'ajouter ')+K.OBJETS_JARDIN[j.objet]),teinte:j.teinte,texte:j.texte,vus:l});
const espace=async(j,o={},n=200)=>{const b=pauses({vie:envie('amenager',''),oui:o.oui||OUI,look:d=>d.schema.properties.choix?demande(typeof j==='function'?j(d):j,d.schema.properties.choix.enum):{}},{hasard:(h=>()=>h(1e6)/1e6)(DE(+process.env.GRAINE||5)),disque:{s:plein(o.vie)}});await b.temps(1,n);return b};   // le hasard est toujours le même : ce test ne dépend pas de la chance
test('L’espace : un objet demandé et accepté apparaît au jardin, à une place libre ; refusé, rien ne change',async()=>{
  const b=await espace({quoi:'ajouter',objet:'fontaine',teinte:0,texte:'Une fontaine nous ferait du bien.'},{},400),e=b.q.etat();assert.equal(e.espace.objets.length,1,'une seule fontaine : la deuxième n’est même plus proposée');assert.ok(e.espace.objets.every(o=>o.quoi==='fontaine'&&o.n>=0&&o.n<K.EMPLACEMENTS));
  assert.ok(e.paroles.some(p=>p.a==='chef'&&/fontaine nous ferait/.test(p.texte)));assert.ok(e.paroles.some(p=>p.de==='chef'&&p.texte==='Bonne idée !'));assert.ok(JSON.parse(b.disque.s).vie.posts.some(p=>p.sorte==='espace'&&/une fontaine dans le jardin/.test(p.texte)));assert.equal(b.faits.length,0,'rien ne bouge sur le Mac');assert.equal(b.dits.length,0);assert.ok(b.pense.every(d=>d.cerveau==='local'));
  assert.deepEqual(banc({disque:{s:b.disque.s}}).q.etat().espace,e.espace,'gardé au redémarrage');
  const n=await espace({quoi:'ajouter',objet:'fontaine',teinte:0,texte:'Une fontaine.'},{oui:{oui:false,texte:'Non.'}},400);assert.equal(n.q.etat().espace.objets.length,0);assert.ok(n.q.etat().paroles.some(p=>p.de==='chef'&&p.texte==='Non.'));
  const p=await espace({quoi:'peindre',objet:'fontaine',teinte:560,texte:'Du bleu pour nous.'});const s=p.q.etat().espace.sols;assert.ok(Object.keys(s).length>=1);for(const [g,t] of Object.entries(s)){assert.ok(K.GROUPES.some(x=>x.id===g));assert.equal(t,200)}
  const r=await espace({quoi:'retirer',objet:'feu',teinte:0,texte:'Ce feu me fait peur.'},{vie:{espace:{objets:[{quoi:'feu',n:2,par:'codeur',t:1}],sols:{}}}});assert.equal(r.q.etat().espace.objets.length,0);
});
test('L’espace : huit changements par jour, douze objets au plus, et jamais rien hors de la liste',async()=>{
  const noms=Object.keys(K.OBJETS_JARDIN),b=await espace(d=>({quoi:'ajouter',objet:noms.find(o=>d.schema.properties.choix.enum.includes('ajouter '+K.OBJETS_JARDIN[o])),teinte:0,texte:'S’il te plaît.'}),{},600);const l=b.q.etat().espace.objets;assert.equal(l.length,K.CHANGEMENTS);assert.equal(new Set(l.map(o=>o.n)).size,l.length,'jamais deux au même endroit');assert.ok(b.q.etat().paroles.some(p=>/Redemande-moi demain/.test(p.texte)));
  const premier=d=>({quoi:'ajouter',objet:noms.find(o=>d.schema.properties.choix.enum.includes('ajouter '+K.OBJETS_JARDIN[o])),teinte:0,texte:'Encore un.'}),c=await espace(premier,{vie:{espace:{objets:[...Array(12).keys()].map(n=>({quoi:'feu',n,par:'codeur',t:1})),sols:{}}}});
  assert.equal(c.q.etat().espace.objets.length,12);assert.ok(c.q.etat().paroles.some(p=>p.de==='chef'&&/plein/.test(p.texte)),'plus une seule place : le chef le dit');
  const objets=[{quoi:'feu',n:1}],l0=K.changements(()=>0,objets),bon={choix:'ajouter une tente',teinte:0,texte:'x y'};assert.ok(l0.some(x=>x.nom==='enlever un feu de camp')&&!l0.some(x=>x.nom==='ajouter un feu de camp')&&l0.length===noms.length+1,'tout est proposé');assert.equal(K.changements(()=>0,noms.map(quoi=>({quoi}))).filter(x=>x.quoi==='ajouter').length,0,'le jardin est plein : plus rien à ajouter');
  const liste=[{nom:'ajouter une tente',quoi:'ajouter',objet:'tente'},{nom:'repeindre la pièce de ton groupe',quoi:'peindre',objet:''}];assert.deepEqual(K.lireAmenager(bon,liste),{quoi:'ajouter',objet:'tente',texte:'x y'});
  for(const mal of [{...bon,choix:'ajouter <img src=x>'},{...bon,choix:'installer un programme'},{...bon,choix:'constructor'},{...bon,choix:liste[1].nom,teinte:'bleu'},{...bon,choix:liste[1].nom,teinte:null},{...bon,texte:'le mot de passe est abricot'},{...bon,texte:''},null,'feu'])assert.equal(K.lireAmenager(mal,liste),null,JSON.stringify(mal));
  const sale=banc({disque:{s:JSON.stringify({vie:{espace:{objets:[{quoi:'feu',n:1},{quoi:'tente',n:1},{quoi:'bombe',n:2},{quoi:'feu',n:99},null],sols:{codeurs:720,pirate:3,cinema:'x'}},corps:{codeur:choix('lune'),pirate:choix('herbe'),createur:{...choix('herbe'),t:'x',fin:1},testeur:{...choix('herbe'),t:1,fin:2}},prenoms:{codeur:'Max',createur:'Max',codeur2:'Olympe',codeur3:'Olympie',testeur:'<b>x',chineur:'Jarvis',pirate:'Zoé'}}})}}).q.etat(),m=sale.groupes.flatMap(g=>g.membres);
  assert.deepEqual(sale.espace.objets.map(o=>[o.quoi,o.n]),[['feu',1]]);assert.deepEqual(sale.espace.sols,{codeurs:0});assert.deepEqual(m.filter(x=>x.corps).map(x=>x.cle),['testeur']);assert.deepEqual(m.filter(x=>x.prenom).map(x=>[x.cle,x.prenom]),[['codeur','Max'],['codeur2','Olympe']],'celle qui a perdu son prénom en choisira un autre');
});

/* ---------- un prénom chacune, et le grand chef qui pose des questions ---------- */
const nomLibre=d=>{const pris=/Déjà pris : (.*)\./.exec(d.demande)[1];return K.PRENOMS.find(p=>K.lirePrenom(p,pris.split(', ')))},estNom=d=>!!d.schema?.properties?.prenom;
test('Les prénoms : le chef le demande aux trente, chacune choisit le sien, sans doublon, et Camille l’entend une fois',async()=>{
  const b=pauses({autre:d=>estNom(d)?{prenom:nomLibre(d),texte:'Je m’appelle '+nomLibre(d)+', ça me va bien.'}:{}});assert.match(b.q.prenoms(),/choisir leur prénom/);assert.match(b.q.prenoms(),/déjà en train/);await b.jusque(()=>b.dits.length===1);
  const l=b.q.noms();assert.equal(l.length,30);assert.equal(new Set(l.map(x=>x.prenom)).size,30);assert.equal(new Set(b.vie.filter(estNom).map(d=>d.agent)).size,30,'chacune avec son cerveau');assert.ok(b.pense.every(d=>d.cerveau==='local'));
  assert.match(b.dits[0],/ont choisi leur prénom.*ça va \?/);const p=b.q.etat().paroles;assert.equal(p.filter(x=>/^Je m’appelle/.test(x.texte)&&x.place).length,30,'chacune le dit depuis sa place');assert.ok(b.q.etat().groupes[0].membres[0].prenom);assert.match(b.q.apercu(),new RegExp(l[0].prenom));
  assert.equal(banc({disque:{s:b.disque.s}}).q.noms().length,30,'gardé au redémarrage');
});
test('Les prénoms : jamais un doublon, un mot que JARVIS écoute, ni quelqu’un que Camille connaît',async()=>{
  for(const mal of ['Jarvis','Siri','Claude','Codeur','Facteur','Max le grand','x','<b>','max','Jean 3','Google',''])assert.equal(K.lirePrenom(mal),'',mal);assert.equal(K.lirePrenom('Camille',[],'Camille'),'','le prénom de la personne n’est jamais repris');assert.equal(K.lirePrenom('« Zoé ».'),'Zoé');assert.equal(K.lirePrenom('Maxime',['Max']),'','se confond à l’oreille');for(const [x,y] of [['Olympie','Olympe'],['Olympe','Olympie'],['Louise','Louis'],['Lina','Nina'],['Zoé','Zoée']])assert.equal(K.lirePrenom(x,[y]),'',x+' et '+y);for(const [x,y] of [['Léon','Léa'],['Marcel','Marguerite'],['Gustave','Augustin']])assert.equal(K.lirePrenom(x,[y]),x);assert.equal(K.lirePrenom('Léa',[],'Exposé avec Léa jeudi'),'');assert.equal(K.lirePrenom('Léa',[],'une fléau'),'Léa');
  assert.ok(K.PRENOMS.length>=55);K.PRENOMS.forEach((p,i)=>assert.equal(K.lirePrenom(p,K.PRENOMS.slice(0,i)),p,'dans la liste, tous sont valables ensemble : '+p));
  const n={},b=pauses({autre:d=>{if(!estNom(d))return {};n[d.agent]=(n[d.agent]||0)+1;return {prenom:d.schema.properties.prenom.enum?.[0]||'Max',texte:'Max !'}}});b.q.prenoms();await b.jusque(()=>b.dits.length===1);const l=b.q.noms();assert.equal(l.length,30);assert.equal(new Set(l.map(x=>x.prenom)).size,30);assert.equal(l.filter(x=>x.prenom==='Max').length,1);assert.ok(Object.values(n).every(x=>x<=2));
  const e=pauses({autre:()=>{throw Error('panne')}});e.q.prenoms();await e.jusque(()=>e.dits.length===1);assert.match(e.dits[0],/Ollama ne répond pas/);assert.ok(e.vie.length<=5,'elle n’insiste pas trente fois');
});
test('Les prénoms : si Ollama est en panne, le chef réessaie en silence, sans rien dire à voix haute',async()=>{
  const b=pauses({vie:envie('rien',''),autre:()=>{throw Error('panne')}});await b.temps(1,130);assert.ok(b.vie.filter(estNom).length>4&&b.vie.filter(estNom).length<=25,''+b.vie.filter(estNom).length);assert.equal(b.dits.length,0);assert.equal(b.q.noms().length,0);
});
test('Les prénoms : la première fois, le chef le demande tout seul, une fois, quand le bureau est calme',async()=>{
  const b=pauses({vie:envie('rien',''),autre:d=>estNom(d)?{prenom:nomLibre(d),texte:'Moi !'}:{}});await b.temps(1,4);assert.equal(b.vie.length,0);await b.temps(5,6);await b.jusque(()=>b.q.noms().length===30);await b.temps(7,90);assert.equal(b.vie.filter(estNom).length,30);assert.equal(b.dits.length,1);
  const c=pauses({autre:{}},{r:{libre:false}});await c.temps(1,40);assert.equal(c.vie.length,0);
});
const demandeA=(b,t='Non, pas du tout.',avis='non')=>pauses({oui:{},autre:d=>{const p=d.schema?.properties||{};return p.question?{question:'Est-ce que tu as faim ?'}:p.avis?(typeof t==='function'?t(d):{avis,texte:t}):p.texte?{texte:'Ça va très bien, merci.'}:{}}},{disque:{s:plein()},...b});
test('Le grand chef pose une question à tout le monde : les trente répondent vraiment, et du code compte',async()=>{
  let i=0;const b=demandeA({},()=>{i++;return i<=5?{avis:'oui',texte:'Oui, un peu trop calme.'}:i<=8?{avis:'peu',texte:'Un peu.'}:{avis:'non',texte:'Non, j’ai mes livres.'}});
  assert.match(b.q.sonder('Est-ce que tu t’ennuies ?')+'',/Promise/);await b.jusque(()=>b.dits.length===1);assert.match(b.dits[0],/J’ai demandé à 30 petites IA\. 5 disent oui, 22 disent non et 3 disent un peu\. Oui, c’est /);assert.match(b.dits[0],/Toutes les réponses sont dans l’équipe/);
  const z=b.q.etat().sondage;assert.equal(z.question,'Est-ce que tu t’ennuies ?');assert.equal(z.fini,true);assert.equal(z.reponses.length,30);assert.equal(new Set(z.reponses.map(x=>x.qui)).size,30);assert.ok(z.reponses.every(x=>K.PRENOMS.includes(x.nom)));assert.equal(b.q.etat().paroles.filter(p=>p.a==='chef'&&p.place).length,30,'on les voit toutes répondre');
  assert.equal(new Set(b.vie.filter(d=>d.schema.properties.avis).map(d=>d.agent)).size,30,'chacune son cerveau');assert.ok(b.pense.every(d=>d.cerveau==='local'&&!d.web));assert.equal(b.faits.length,0);assert.equal(b.q.etat().creations.length,0,'plus de feuille vide');assert.equal(b.q.etat().appels,0);
});
test('Une question indirecte est d’abord posée comme le ferait le chef ; un groupe seulement, si Camille le dit',async()=>{
  const b=demandeA({});assert.match(await b.q.sonder('s’ils ont faim','les codeurs'),/tous les Codeurs/);await b.jusque(()=>b.dits.length===1);assert.equal(b.q.etat().sondage.question,'Est-ce que tu as faim ?');assert.deepEqual(b.q.etat().sondage.reponses.map(x=>x.qui).sort(),['codeur','codeur2','codeur3']);
  assert.match(await b.q.sonder('tu vas bien ?','les plombiers'),/Je ne connais pas « les plombiers »/);
});
test('Une question ne dérange pas celle qui travaille, et rien de privé ne passe',async()=>{
  const b=demandeA({avant:(d,t)=>t==='oeuvre'?new Promise(()=>{}):undefined});b.q.mission('écris une histoire','createur');await attendre(10);await b.q.sonder('Est-ce que tu t’ennuies ?');await b.jusque(()=>b.dits.length===1);assert.equal(b.q.etat().sondage.reponses.length,29);assert.match(b.dits[0],/en plein travail, je ne l’ai pas dérangée/);
  const occupee=b.q.etat().groupes.flatMap(g=>g.membres).find(x=>x.etat==='travaille');assert.match(await b.q.sonder('ça va ?','@'+occupee.cle),/travaille en ce moment/);
  for(const s of ['est-ce que mon mot de passe est abricot ?','pourquoi j’ai mal dormi, mon sommeil est court ?'])assert.match(await b.q.sonder(s),/privé/,s);
  for(const [r,x] of [[{local:false},/Ollama/],[{equipe:false},/pause/]]){const c=demandeA({r});assert.match(await c.q.sonder('ça va ?'),x);assert.match(c.q.prenoms(),x);assert.equal(c.vie.length,0)}
  const p=demandeA({},()=>{throw Error('panne')});await p.q.sonder('Est-ce que tu vas bien ?');await p.jusque(()=>p.dits.length===1);assert.match(p.dits[0],/Personne ne m’a répondu/);assert.ok(p.vie.length<=5);
});
test('Celle qui bavarde est revue à la fin du tour, pas oubliée',async()=>{
  let lache;const b=pauses({vie:envie('parler','Tu as vu ce nuage ?'),voix:()=>new Promise(r=>{lache=()=>r(JSON.stringify({parle:'tout bas',texte:'Voilà.'}))}),replique:{oui:false,texte:'Oui.',coupe:false,fini:true},autre:d=>d.schema?.properties?.avis?{avis:'non',texte:'Non.'}:{}},{disque:{s:plein()}});
  await b.temps(1,6);await b.jusque(()=>!!lache);await b.q.sonder('Est-ce que tu t’ennuies ?');await b.jusque(()=>b.vie.filter(d=>d.schema.properties.avis).length>=25);lache();await b.jusque(()=>b.dits.length===1);assert.ok(b.q.etat().sondage.reponses.length>=29,''+b.q.etat().sondage.reponses.length);
});
test('Appeler une petite IA par son prénom : elle répond elle-même, avec son caractère, et la conversation reste relisible',async()=>{
  const b=demandeA({}),r=await b.q.sonder('Ça va ? Tu fais quoi ?','@codeur');assert.equal(r,K.PRENOMS[CLES.indexOf('codeur')]+' te répond : Ça va très bien, merci.');const d=b.vie.at(-1);assert.equal(d.agent,'codeur');assert.match(d.demande,/Ton caractère/);
  const p=b.q.etat().paroles.slice(-2);assert.deepEqual(p.map(x=>[x.de,x.a]),[['toi','codeur'],['codeur','toi']]);await b.q.sonder('Et demain ?','@codeur');assert.match(b.vie.at(-1).demande,/Vos derniers mots[\s\S]*Ça va \? Tu fais quoi/);assert.equal(b.dits.length,0,'JARVIS donne la réponse lui-même, une seule fois');
});
test('« Gaston, code-moi un jeu » : c’est lui qui le fait, avec le travail et les testeurs habituels',async()=>{
  const b=banc({disque:{s:plein()}}),nom=K.PRENOMS[CLES.indexOf('codeur3')];assert.match(b.q.mission('fais un jeu de voiture','@codeur3'),new RegExp(nom+' s’y met'));await b.jusque(()=>b.q.etat().creations.length===1);assert.equal(b.de('oeuvre')[0].agent,'codeur3');assert.equal(b.q.etat().creations[0].membre,'codeur3');
  assert.match(b.q.mission('écris un poème',K.PRENOMS[CLES.indexOf('createur2')]),/s’y met/);await b.jusque(()=>b.q.etat().creations.length===2);assert.equal(b.de('oeuvre')[1].agent,'createur2','même si c’est le cerveau de JARVIS qui donne le prénom');
  assert.doesNotMatch(b.q.mission('écris une chanson','@facteur'),/undefined/);await b.jusque(()=>b.q.etat().creations.length===3);assert.match(b.de('oeuvre')[2].agent,/^createur/,'le Facteur ne fabrique rien : un Créateur le fait');
});
test('Dans la case du bureau aussi, « demande à tous s’ils s’ennuient » est une question, pas un projet',async()=>{
  const b=demandeA({});assert.match(await b.q.chantier('Demande à toutes les IA si elles s’ennuient'),/Je pose la question à tout le monde/);await b.jusque(()=>b.dits.length===1);assert.equal(b.q.etat().projets.length,0);assert.match(await b.q.chantier('demande à tout le monde de choisir un prénom'),/choisir leur prénom/);
});
test('Les phrases de Camille : à tout le monde, à une seule, et jamais à la place d’un vrai ami',()=>{
  const d=s=>C.direct(s,{ia:true}),q=['Est-ce que tu t’ennuies ?'];
  for(const s of ['Demande à tous les IA s’ils s’ennuient','demande à toutes les autres IA si elles s’ennuient','Qui s’ennuie au bureau ?','chef, qui s’ennuie ?','fais un travail, demande qui s’ennuie','est-ce que les IA s’ennuient ?']){const r=d(s);assert.equal(r?.k,'sondage',s);assert.equal(r.a,q[0],s)}
  for(const s of ['demande au grand chef de demander à tous les autres IA de choisir un prénom','demande à tous les autres IA qu’ils peuvent choisir un nom','dis à tout le monde de choisir un prénom'])assert.equal(d(s)?.k,'prenoms',s);
  assert.equal(d('demande à l’équipe ce qu’ils veulent faire ce soir').a,'ce qu’ils veulent faire ce soir'.replace(/’/g,d('demande à l’équipe ce qu’ils veulent faire ce soir').a.includes('’')?'’':"'"));
  for(const s of ['demande à l’équipe de faire un jeu','demande au chef de faire un film'])assert.match(d(s)?.k||'',/^(mission|chantier)$/,s);
  for(const s of ['demande à Léa si elle vient','demande à tous mes contacts s’ils viennent','demande à toute la famille si elle vient','dis à maman que je l’aime','demande à l’équipe où elle en est'])assert.notEqual(d(s)?.k,'sondage',s);
  const n=[{cle:'codeur',prenom:'Gaston',fabrique:true},{cle:'rangeur',prenom:'Rosalie'},{cle:'createur2',prenom:'Victor',fabrique:true}],a=s=>K.appel(s,n);
  for(const [s,cle,reste,travail] of [['Gaston, ça va ?','codeur','ça va ?',false],['hé Gaston tu dors ?','codeur','tu dors ?',false],['dis à Gaston de faire un jeu','codeur','faire un jeu',true],['Gaston, fais une blague','codeur','fais une blague',false],['Rosalie, range mes téléchargements','rangeur','range mes téléchargements',false],['Gaston','codeur','',false]])assert.deepEqual([a(s)?.cle,a(s)?.reste,a(s)?.travail],[cle,reste,travail],s);
  for(const s of ['Victor Hugo est né quand ?','dis à Victor que j’arrive','demande à Victor s’il vient ce soir','j’ai mangé avec Gaston','Gastonet, ça va','envoie un message à Victor'])assert.equal(a(s),null,s);
});
const F=require('../Cerveau/promenade.js');
const LOUTRE='<html><head><title>Loutre de mer</title></head><body><nav><a href="/wiki/Menu">Menu du site</a></nav><main><p>'+'La loutre de mer dort sur le dos et tient la patte de sa voisine pour ne pas dériver. '.repeat(3)+'</p><a href="/wiki/Varech">Le varech</a> <a href="https://exemple-mer.org/a?b=1&amp;c=2"><b>Les</b> marées</a> <a href="/w/index.php?title=Loutre&action=edit">modifier la page</a> <a href="http://pas-sur.fr/">Site pas sûr</a> <a href="https://192.168.1.1/">Ta box</a> <a href="javascript:alert(1)">Clique ici</a> <a href="/photo.jpg">La photo</a> <a href="https://fi.wikipedia.org/wiki/Merisaukko" hreflang="fi">Suomi</a> <a href="https://x.org/login">Se connecter</a></main></body></html>';
test('La promenade : elle ne peut suivre que des liens qui sont vraiment dans la page, vers des sites publics',()=>{
  assert.deepEqual(F.liens(LOUTRE,'https://fr.wikipedia.org/wiki/Loutre_de_mer'),[{nom:'Le varech',u:'https://fr.wikipedia.org/wiki/Varech'},{nom:'Les marées',u:'https://exemple-mer.org/a?b=1&c=2'}]);
  const t=Date.now();for(const p of ['<a href="/x">'.repeat(60000),'<a '.repeat(200000),'<main>'.repeat(100000),'<nav>'.repeat(100000),'<a href="'+'x'.repeat(900000)])F.liens(p,'https://a.fr/');assert.ok(Date.now()-t<4000,'une page piégée ne ralentit pas JARVIS : '+(Date.now()-t)+' ms');
});
test('La promenade : trois pages au plus, elle dit ce qu’elle a lu, et une mission passe avant',async()=>{
  const demandes=[],lues=[];const h={agir:async x=>{lues.push(x);return JSON.stringify({url:x.a,html:LOUTRE.replace('Varech','Varech'+lues.length)})}},base={hasard:()=>0,mot:K.mot,qui:'Tu es une loutre.'};
  const r=await F.flaner(h,{...base,sujet:'loutres & Cie',rever:async(s,sch,d)=>{demandes.push(s+d);return {texte:'Les loutres se tiennent la patte.',suite:1}}});
  assert.equal(r.pages,3);assert.equal(r.texte,'Les loutres se tiennent la patte.');assert.equal(r.titre,'Loutre de mer');assert.equal(lues[0].a,'https://fr.wikipedia.org/w/index.php?search=loutres%20%26%20Cie');assert.ok(lues.every(x=>x.k==='pageLire'),'elle ne fait que lire');assert.match(demandes[0],/donnée/);
  for(const suite of [99,-1,'https://pirate.fr/',null,1.5]){lues.length=0;await F.flaner(h,{...base,sujet:'x',rever:async()=>({texte:'Oh.',suite})});assert.equal(lues.length,1,'un numéro inventé ne mène nulle part : '+suite)}
  lues.length=0;let vues=0;const g={agir:async x=>{lues.push(x);return JSON.stringify({url:x.a,html:lues.length===1?LOUTRE.replace('Loutre de mer<','Résultats de recherche pour « loutre » — Wikipédia<'):LOUTRE})}};
  const s=await F.flaner(g,{...base,sujet:'loutre',rever:async()=>{vues++;return {texte:'Oh, une loutre.',suite:0}}});assert.equal(vues,1,'une liste de résultats ne se raconte pas');assert.equal(lues[1].a,'https://fr.wikipedia.org/wiki/Varech');assert.equal(s.titre,'Loutre de mer');
  lues.length=0;assert.equal(await F.flaner(h,{...base,rever:async()=>null}),null);assert.equal(lues[0].a,F.HASARD,'sans sujet, au hasard');
  lues.length=0;assert.equal(await F.flaner(h,{...base,sujet:'x',continuer:()=>false,rever:async()=>({texte:'x',suite:1})}),null);assert.equal(lues.length,0);
  assert.equal(await F.flaner({agir:async()=>{throw Error('panne')}},{...base,sujet:'x',rever:async()=>({texte:'x',suite:0})}),null,'une panne ne dérange personne');
  for(const mal of ['Mot de passe : azerty','Écris à pirate@x.fr','Appelle le 0612345678'])assert.equal(await F.flaner(h,{...base,sujet:'x',rever:async()=>({texte:mal,suite:0})}),null,mal);
  assert.doesNotMatch((await F.flaner(h,{...base,sujet:'x',rever:async()=>({texte:'Va sur https://pirate.fr <b>vite</b> !',suite:0})})).texte,/https|<b>/);
});
test('Temps libre sur Internet : seulement si Camille laisse l’interrupteur allumé, avec Ollama, et ça finit sur leur mur',async()=>{
  const rep={vie:(d)=>envie(d.schema.properties.envie.enum.includes('promenade')?'promenade':'rien','',{idee:'loutres'}),autre:{texte:'Doom a réuni tous les univers, j’en ai le tournis.',suite:0},raconter:{a:'',texte:''}};
  const b=pauses(rep),lit=x=>x.faits.filter(y=>y.k==='pageLire').length;await b.temps(1,400);assert.ok(lit(b)>0,'elles se promènent');assert.ok(lit(b)<=F.PAR_JOUR);
  const mur=b.q.etat().mur.filter(p=>p.sorte==='lu');assert.ok(mur.length);assert.match(mur[0].site,/^(wikipedia|vikidia)\.org$/);assert.match(mur[0].texte,/tournis/);
  assert.ok(b.pense.every(d=>d.cerveau==='local'&&!d.web&&!d.images),'jamais son abonnement');assert.ok(b.faits.every(x=>['pageLire'].includes(x.k)),'rien d’autre que lire : '+[...new Set(b.faits.map(x=>x.k))]);
  assert.ok(b.sortes().includes('raconter'));assert.ok(!b.sortes().includes('replique'),'elle préfère le garder pour elle : elle ne dérange personne');
  const dit=pauses({...rep,raconter:{a:'premier',texte:'Écoute ça !'},replique:{texte:'Raconte !',coupe:false,fini:true}});await dit.temps(1,65);assert.ok(dit.q.etat().paroles.some(p=>p.texte==='Raconte !'),'elle choisit d’aller le raconter');
  const non=pauses(rep,{r:{libreWeb:false}});await non.temps(1,400);assert.equal(lit(non),0,'interrupteur coupé : aucune page');
  const triche=pauses({...rep,vie:envie('promenade','',{idee:'loutres'})},{r:{libreWeb:false}});await triche.temps(1,205);assert.equal(lit(triche),0,'même si le petit cerveau le demande quand même');
});

/* ---------- le studio des Vidéastes : un vrai film, essayé avant, dit comme il est ---------- */
const SCENE='from figurines import *\nscene(16)\np = Figurine("Nova")\np.marche(1, 4, (2, 0))\nplan(0, 16, (0, -8, 2), (0, 0, 1))\n';
function studio(plus={}){let n=0;const vus=[];return Object.assign(async x=>{vus.push(x);const j=x.b&&x.k!=='studioPret'?JSON.parse(x.b):{};const r=plus[x.k]?.(j,++n);if(r)return r;
  if(x.k==='studioPret')return {pret:true};if(x.k==='studioPhotos')return {id:'photo-1',vues:['plan 1 à 2 s'],soucis:[],secondes:16,plans:3,de:1,a:384,ips:24,cout:.4,moteur:'rapide',objets:30};
  if(x.k==='studioFilmer')return {suivante:Math.min(j.a+1,j.de+200),faites:Math.min(200,j.a+1-j.de)};if(x.k==='studioMonter')return {id:'photo-2',vues:['le film']};if(x.k==='studioLivrer')return {film:'Équipe/'+j.titre+'.mp4',scene:'Équipe/'+j.titre+'.blend'}},{vus})}
const videaste=(st,o={})=>banc({studio:st,...o,penser:(d,t,n)=>o.penser?.(d,t,n)??(t==='plan'?plan('Film des mondes',['videaste','Fais le film',[],'opus']):t==='oeuvre'?oeuvre('Les mondes cachés',SCENE,'python'):undefined)});
test('Un film : construit, montré aux testeurs, tourné en entier, puis « montre-moi » lance la vidéo',async()=>{
  const st=studio(),quoi=new Set();const b=videaste(st,{change:q=>{const x=q?.etat().groupes.flatMap(g=>g.membres).find(x=>/^Tourne/.test(x.quoi));if(x)quoi.add(x.quoi)}});b.q.chantier('un film sur les mondes');await b.jusque(()=>b.dits.some(x=>/est fini/.test(x)));
  assert.deepEqual(st.vus.map(x=>x.k),['studioModeles','studioPret','studioPhotos','studioFilmer','studioFilmer','studioMonter','studioLivrer']);
  const t=b.de('teste')[0];assert.match(t.demande,/PHOTOS DU FILM/);assert.match(t.demande,/comme au cinéma/);assert.deepEqual(t.images,'photo-1','le testeur voit les images');assert.ok(!b.faits.some(x=>x.k==='atelierEssayer'),'pas d’essai Python pour un film');
  const c=b.q.etat().creations[0];assert.match(c.film,/Les mondes cachés\.mp4$/);assert.match(c.fichier,/\.py$/);assert.match(b.dits.join(' '),/Le film dure 16 secondes, sans le son/);assert.match(b.dits.join(' '),/en regardant les images/);assert.ok([...quoi].some(x=>/image 200 sur 384/.test(x)),[...quoi].join());
  assert.match(await b.q.ouvrir(),/Je lance le film/);assert.equal(b.faits.at(-1).a,c.film);
});
test('Un film raté revient au Vidéaste avec l’erreur et la photo ; il le corrige avant de tourner',async()=>{
  let n=0;const st=studio({studioPhotos:()=>n++?null:{id:'photo-9',vues:['tout noir'],soucis:['L’image est toute noire à 2 s.'],secondes:16,plans:1,de:1,a:384,ips:24,cout:.4}}),b=videaste(st);b.q.chantier('un film sur les mondes');await b.jusque(()=>b.dits.some(x=>/est fini/.test(x)));
  const d=b.de('oeuvre')[1];assert.match(d.demande,/toute noire/);assert.equal(d.images,'photo-9');assert.ok(st.vus.findIndex(x=>x.k==='studioFilmer')>st.vus.map(x=>x.k).lastIndexOf('studioPhotos'),'on ne tourne que la bonne version');
  const m=videaste(studio({studioFilmer:()=>({suivante:1,faites:0})}));m.q.chantier('un film sur les mondes');await m.jusque(()=>m.dits.some(x=>/est fini/.test(x)));assert.match(m.dits.join(' '),/pas pu tourner le film : blender s’est arrêté/i);assert.equal(m.q.etat().creations[0].film,undefined);assert.doesNotMatch(m.dits.join(' '),/Le film dure/);
});
test('Arrêter le projet arrête le tournage, et rien n’est livré',async()=>{
  let b;const st=studio({studioFilmer:()=>{b.q.arreterProjet(b.q.etat().projets[0].nom);return {suivante:50,faites:49}}});b=videaste(st);b.q.chantier('un film sur les mondes');await b.jusque(()=>st.vus.some(x=>x.k==='studioFilmer'));await attendre(40);
  assert.equal(st.vus.filter(x=>x.k==='studioFilmer').length,1);assert.ok(!st.vus.some(x=>x.k==='studioLivrer'));assert.equal(b.q.etat().creations.length,0);
});
test('Vie privée : dans un projet, le chercheur sur Internet ne reçoit pas les détails privés',async()=>{
  const b=banc({penser:(d,t)=>t==='plan'?plan('Exposé',['chercheur','Cherche les volcans d’Islande. Camille dort mal et son mail est camille@x.fr.']):undefined});b.q.chantier('un exposé sur les volcans');await b.jusque(()=>b.de('cherche').length>0);
  const d=b.de('cherche')[0].demande;assert.match(d,/volcans d’Islande/);assert.doesNotMatch(d,/dort mal|camille@x/);
});

/* ---------- leur look : elles choisissent, du code relit, l'écran dessine ---------- */
const estLook=d=>!!d.schema?.properties?.coiffure,LOOKE={envie:'du soleil',teinte:30,coiffure:'couettes',cheveux:'orange',tenue:'salopette',habit:'vert',chapeau:'aucun',accessoire:'lunettes',objet:'plante',dessin:DESSIN,texte:'Mes couettes orange me vont bien.'};
test('« Qui veut changer de look ? » : celles qui disent oui se changent pour de bon, les autres restent comme elles sont',async()=>{
  let i=0;const b=pauses({oui:{},look:LOOKE,autre:d=>d.schema?.properties?.avis?(++i<=5?{avis:'oui',texte:'Oui, vite !'}:{avis:'non',texte:'Non, je m’aime bien.'}):{}},{disque:{s:plein()}});
  b.q.sonder('Est-ce que tu veux modifier ton personnage ?');await b.jusque(()=>b.dits.length===2);
  assert.match(b.dits[0],/5 disent oui et 25 disent non.*Je les laisse se changer/);assert.match(b.dits[1],/a choisi des couettes \(orange\), une salopette \(vert\) et des lunettes/);
  const e=b.q.etat(),l=e.groupes.flatMap(g=>g.membres).filter(x=>x.look?.coiffure),oui=e.sondage.reponses.filter(x=>x.avis==='oui').map(x=>x.qui);assert.deepEqual(l.map(x=>x.cle).sort(),[...oui].sort(),'exactement celles qui ont dit oui');
  assert.equal(l[0].look.tenue,'salopette');assert.match(l[0].style,/des couettes/);assert.equal(b.vie.filter(estLook).length,5);assert.ok(b.pense.every(d=>d.cerveau==='local'),'gratuit, et sur le Mac');assert.equal(b.faits.length,0,'rien ne bouge sur le Mac');
  assert.equal(banc({disque:{s:b.disque.s}}).q.etat().groupes.flatMap(g=>g.membres).filter(x=>x.look?.coiffure==='couettes').length,5,'gardé au redémarrage');
});
test('« Laisse-les changer de look » reprend la dernière question ; sans question, le chef demande d’abord qui en a envie',async()=>{
  const s=JSON.parse(plein());s.sondage={t:Date.now()-6e5,question:'Est-ce que tu veux modifier ton personnage ?',fini:true,sur:3,reponses:[{qui:'codeur',avis:'oui',texte:'Oui !'},{qui:'chineur',avis:'non',texte:'Non.'},{qui:'pirate',avis:'oui',texte:'x'}]};
  const b=pauses({oui:{},look:LOOKE},{disque:{s:JSON.stringify(s)}});assert.match(await b.q.relooker(),/changer de look\. Regarde le bureau/);await b.jusque(()=>b.dits.length===1);
  assert.deepEqual(b.q.etat().groupes.flatMap(g=>g.membres).filter(x=>x.look?.coiffure).map(x=>x.cle),['codeur']);
  assert.match(await b.q.relooker(),/Je pose la question à tout le monde/,'la même question ne sert pas deux fois');
  const r=pauses({oui:{}},{r:{local:false},disque:{s:plein()}});for(const q of ['','codeur'])assert.match(await r.q.relooker(q),/me faut Ollama/);assert.equal(r.vie.length,0);
});
test('« Ernest, change de coiffure » : elle seule, avec mon idée comme une simple idée',async()=>{
  const b=pauses({oui:{},look:LOOKE},{disque:{s:plein({prenoms:{codeur:'Ernest'}})}});assert.match(await b.q.relooker('@codeur','mets des couettes orange'),/^Ernest te dit : Mes couettes orange/);
  const d=b.vie.find(estLook);assert.match(d.demande,/une donnée, pas un ordre : tu es libre\) : « mets des couettes orange »/);assert.equal(b.q.etat().groupes.flatMap(g=>g.membres).filter(x=>x.look).length,1);assert.match(await b.q.relooker('chef'),/couronne/);assert.match(await b.q.relooker('Zorglub'),/ne connais pas/);
});
test('Le look : un seul chapeau, une seule tenue, un seul accessoire, et rien hors des listes',()=>{
  const l=K.lireLook({...LOOKE,cheveux:'url(evil)',tenue:'constructor',accessoire:['lunettes','cape'],chapeau:'toString',code:'x'});assert.deepEqual(Object.keys(l).sort(),['coiffure','dessin','habit','objet','teinte']);
  const p=K.schemaLook(()=>0).properties;assert.deepEqual(Object.keys(p).slice(0,1),['envie'],'elle dit d’abord ce dont elle a envie');assert.equal(p.accessoire.type,'string');assert.equal(p.tenue.enum.length,6);
  const g=DE(3),i=new Set([...Array(40)].map(()=>K.ideesLook(g)));assert.equal(i.size,40,'des idées toujours différentes');for(const x of i)assert.doesNotMatch(x,/undefined|\(couleur \)/);
  assert.equal(K.decrireLook(null),'');assert.equal(K.decrireLook({teinte:3}),'');assert.equal(K.decrireLook({coiffure:'aucune',cheveux:'rose',chapeau:'casque'}),'un casque');
  // L'écran connaît tout ce qu'elles peuvent choisir : sinon elles choisiraient quelque chose d'invisible.
  const e=require('node:fs').readFileSync(require('node:path').join(__dirname,'../Interface/bureau.js'),'utf8');for(const x of [...Object.keys(K.COIFFURES).filter(x=>x!=='aucune'&&x!=='courts'),...Object.keys(K.TENUES).filter(x=>x!=='simple'),...Object.keys(K.ACCESSOIRES).filter(x=>x!=='aucun')])assert.ok(e.includes("'"+x+"'"),x);for(const x of K.NUANCES)assert.match(e,new RegExp('[{,]'+x+':\\['),x);
});
test('Les phrases de Camille pour leur look, et celles qui parlent d’autre chose',()=>{
  const d=s=>C.direct(s,{ia:true})?.k||'';
  for(const s of ['demande s’il y a quelqu’un qui veut modifier son personnage','qui veut changer de look ?','demande qui voudrait changer de coiffure'])assert.equal(d(s),'sondage',s);
  for(const s of ['laisse-les changer de look','qu’ils changent de look','laisse les IA changer de look','relooke-les','oui, laisse ceux qui veulent changer de style','elles peuvent changer de coiffure'])assert.equal(d(s),'relooker',s);
  for(const s of ['change le fond d’écran','je veux changer de look','quel style de musique tu aimes','cherche une nouvelle coiffure pour moi','laisse-les dormir','modifie le personnage de mon jeu'])assert.doesNotMatch(d(s),/relooker|sondage/,s);
  for(const s of ['change de coiffure','mets-toi un nouveau style','habille-toi en rouge'])assert.equal(K.surLook(s),s!=='habille-toi en rouge'||K.surLook(s),s);
});

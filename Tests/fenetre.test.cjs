/* La fenêtre dans les trois bureaux : ce qu'elle promet est vrai, et l'écran sait dessiner cinq rangées de pièces. Rien n'est contacté. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const RACINE=path.join(__dirname,'..'),lire=f=>fs.readFileSync(path.join(RACINE,f),'utf8'),JS=lire('Interface/reglages.js'),HTML=lire('Interface/index.html');
/* Les mêmes fichiers, relus pour un autre bureau. */
function avec(modele,f){
  const mien=k=>k.startsWith(path.join(RACINE,'Cerveau'))||k.startsWith(path.join(RACINE,'Interface')),vider=()=>{for(const k of Object.keys(require.cache))if(mien(k))delete require.cache[k]};
  vider();globalThis.BUREAU=JSON.stringify({modele});try{return f(n=>require('../'+n+'.js'))}finally{delete globalThis.BUREAU;vider()}
}
const LISTE=nom=>{const i=JS.indexOf('const '+nom+'=['),j=JS.indexOf('];',i);assert.ok(i>0&&j>i,nom);return Function('return '+JS.slice(i+7+nom.length,j+1))()};

test('Chaque phrase de la page « Apprendre » est vraiment comprise, dans le bureau où elle est montrée',()=>{
  const P=LISTE('PHRASES'),ATTENDU={'cherche les dates du brevet':'chercher','fais-moi passer un oral blanc':'oral','mon point du soir':'soir','c’est quoi mon code ?':'codeMail','ajoute un groupe Cuisine qui fait les menus':'bureau','ajoute une petite IA Relecteur dans le groupe Codeurs':'bureau'};let vues=0;
  for(const modele of ['creation','maths','techno'])avec(modele,r=>{
    const C=r('Cerveau/cerveau'),K=r('Cerveau/chef'),Ec=r('Cerveau/ecoute');
    for(const [s,groupe,dit] of P){assert.ok(dit.length>10,s);if(groupe&&!K.GROUPES.some(g=>g.id===groupe))continue;vues++;
      if(s==='arrête'){const e=Ec.creerEcoute();e.entendre('Jarvis, des menus pour la semaine',false,0);assert.equal(e.tic(3000)[0].type,'demande');e.sceller();e.repondre();assert.equal(e.pendant('arrête',false,4000,{dit:'Lundi, une soupe de légumes et du pain',voix:true})[0]?.type,'coupe','il se tait');assert.equal(e.tic(7000)[0]?.type,'repos');continue}
      assert.ok(ATTENDU[s],'à ajouter ici : '+s);assert.equal(C.direct(s,{ia:true,equipe:true})?.k,ATTENDU[s],modele+' : '+s)}
  });assert.ok(vues>=19,'phrases regardées : '+vues);
});
test('Chez la prof de maths, rien ne parle de robot, d’imprimante 3D ni de film ; chez le prof de technologie, le robot est là',()=>{
  const A=LISTE('A_DIRE'),HORS=/robot|mblock|blender|leboncoin|bonnes affaires|voiture|imprimante/i;
  for(const modele of ['creation','maths','techno'])avec(modele,r=>{
    const C=r('Cerveau/cerveau'),K=r('Cerveau/chef'),ids=K.GROUPES.map(g=>g.id),vues=A.map(x=>[x].flat()).filter(([,g])=>!g||ids.includes(g)).map(([s])=>s),t=C.consigne({prenom:'Camille',ia:true,web:true,appareils:[]}),b=/mission a=[^=]*b=([^:]+) :/.exec(t)[1].split('/');
    for(const [,g] of A.filter(Array.isArray))assert.ok(['creation','maths','techno'].some(m=>JSON.stringify(r('Cerveau/bureaux').MODELES[m].groupes.map(x=>x.id)).includes('"'+g+'"')),g+' n’existe nulle part');
    if(modele==='maths')assert.deepEqual(vues.filter(s=>HORS.test(s)),[]);if(modele==='techno')assert.ok(vues.some(s=>/robot/.test(s)));
    for(const x of b)assert.ok(K.metierDit(x)||K.groupeDe(x),modele+' : '+x);for(const g of K.GROUPES.filter(g=>g.fabrique))assert.ok(b.includes(g.agent),modele+' : '+g.nom+' est proposé au cerveau');
    assert.equal(/avec videaste|avec reseau/.test(t),modele==='creation');assert.equal(/programme de robot avec roboticien/.test(t),modele!=='maths');
    assert.ok(t.length<19000&&lire('Sources/Esprit.m').includes('sys.length>20000'),'la consigne tient : '+t.length);
  });
  assert.match(JS,/blocImprimante'\)\.hidden=!etat\.reglages\.imprimante&&!ids\.includes\('robot3d'\)/);
});
test('Dans l’application, le bureau d’exemple n’est jamais dessiné : la fenêtre attend le vrai',()=>{
  const M=lire('Sources/main.m'),H=lire('Interface/index.html');assert.ok(M.includes('@"principal":[Reglages lire:@"cerveau"]'));assert.ok(M.includes('@"chatgpt":@([Esprit relaisPret]&&![[Reglages lire:@"cerveau"] isEqual:@"chatgpt"])'),'ChatGPT n’est pas compté deux fois');
  const cartes=[...H.matchAll(/data-cerveau="(\w+)"( hidden)?/g)].map(x=>x[1]+(x[2]?' caché':''));assert.deepEqual(cartes,['compte caché','chatgpt','gemini','ollama','claude','aucun']);
  assert.deepEqual([...lire('Sources/Reglages.m').match(/@"cerveau":@\[([^\]]*)\]/)[1].matchAll(/@"(\w+)"/g)].map(x=>x[1]).sort(),cartes.map(x=>x.split(' ')[0]).sort());
  assert.match(JS,/let etat=natif\?\{\.\.\.exemple,equipe:null\}:exemple/);assert.match(JS,/const q=etat\.equipe;if\(!q\|\|!q\.agents\)return;/);
});
test('Les idées proposées dans le Bureau partent au groupe qui les propose',()=>{
  for(const modele of ['creation','maths','techno'])avec(modele,r=>{const E=r('Cerveau/equipe'),K=r('Cerveau/chef');let n=0;for(const g of K.GROUPES)for(const s of g.exemples||[]){n++;assert.ok(s.length<120,s);const qui=E.pourQui(s);assert.ok(K.groupeDe(qui)||K.membre(qui),s+' → '+qui)}if(modele!=='creation')assert.ok(n>=10,modele+' : '+n+' idées')});
});
test('La fenêtre : chaque page a son bouton, et chaque onglet sa page',()=>{
  const pages=[...HTML.matchAll(/id="p-([a-z]+)"/g)].map(m=>m[1]),liens=[...HTML.matchAll(/data-page="([a-z]+)"/g)].map(m=>m[1]);for(const l of liens)assert.ok(pages.includes(l),l);assert.ok(liens.includes('apprendre')&&liens.includes('ajouts'));
const de=k=>[...new Set([...HTML.matchAll(new RegExp('data-'+k+'="([a-z]+)"','g'))].map(m=>m[1]))].sort();assert.deepEqual(de('onglet'),de('panneau'));assert.ok(de('panneau').includes('groupes'));
});
test('L’aperçu : les trois bureaux se fabriquent, avec leurs vrais groupes',()=>{
  const os=require('node:os'),d=fs.mkdtempSync(path.join(os.tmpdir(),'apercu-'));try{for(const [m,n,mot] of [['maths',15,'Cours de maths'],['techno',16,'Robot et 3D']]){const f=path.join(d,m+'.html'),r=cp.spawnSync(process.execPath,[path.join(RACINE,'Outils/assembler.cjs'),m,f],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);const h=fs.readFileSync(f,'utf8');assert.ok(h.includes(mot),m);assert.ok(!h.toLowerCase().includes(os.userInfo().username.toLowerCase()),'rien de personnel')}}finally{fs.rmSync(d,{recursive:true,force:true})}
});

/* ---------- l'écran ---------- */
const P=(id,de,a,texte)=>({id,t:1,de,a,texte});
function scene(r,plus={}){
  const S=r('Interface/bureau'),K=r('Cerveau/chef'),B=r('Cerveau/bureaux');
  const e=(paroles=[])=>({groupes:K.GROUPES.map(g=>({id:g.id,nom:g.nom,place:g.place,h:g.h,membres:g.membres.map(x=>({cle:x.cle,nom:x.nom,etat:'',quoi:'',cerveau:'',projet:'',look:null,couple:'',...plus[x.cle]}))})),projets:[],paroles,chef:{quoi:'',cerveau:''},rangees:B.rangees,vides:B.vides()});
  const s=S.creerScene({dit(){}});s.recevoir(e([P('vieux','codeur','createur','Déjà dit.')]));return {S,K,B,s,e,avance(ms,f){for(let i=0;i<ms;i+=33){s.tic(33);f?.()}}};
}
test('Cinq rangées : chaque pièce à sa place, personne dehors, et aucune pièce n’en touche une autre',()=>{
  for(const [m,n] of [['maths',15],['techno',16]])avec(m,r=>{
    const {S,K,s}=scene(r);assert.equal(s.salles.length,n);assert.equal(s.gens.length,1+K.GROUPES.reduce((t,g)=>t+g.membres.length,0));const l=[...s.salles,s.gens[0].salle];assert.equal(new Set(l).size,n+1);
    for(const a of l)for(const b of l)if(a!==b)assert.ok(a.u+a.nu<=b.u+.01||b.u+b.nu<=a.u+.01||a.v+a.nv<=b.v+.01||b.v+b.nv<=a.v+.01,a.nom+' et '+b.nom);
    for(const x of s.gens)assert.ok(l.some(z=>x.u>=z.u&&x.u<=z.u+z.nu&&x.v>=z.v&&x.v<=z.v+z.nv),x.id+' est dans sa pièce');
    assert.ok(S.JARDIN.v>=Math.max(...l.map(z=>z.v+z.nv)),'le jardin reste derrière les pièces');
  });
});
test('Dans un grand bureau aussi, on va se voir par les couloirs, sans traverser une pièce',()=>{
  avec('maths',r=>{
    const {K,s,e,avance}=scene(r),pieces=[...s.salles,s.gens[0].salle],dans=(u,v,z)=>u>z.u+.1&&u<z.u+z.nu-.1&&v>z.v+.1&&v<z.v+z.nv-.1,cles=K.GROUPES.flatMap(g=>g.membres.map(x=>x.cle));let vus=new Map(),suivis=0,l=[],n=0;
    avance(1500000,()=>{
      if(++n%90===0){const a=cles[n*7%cles.length],b=n%7===0?'chef':cles[(n*11+5)%cles.length];if(a!==b){l=[...l,P('p'+n,a,b,'Bonjour.')].slice(-20);s.recevoir(e(l))}}
      for(const x of s.gens){if(vus.get(x)===x.chemin||!x.chemin.length)continue;vus.set(x,x.chemin);suivis++;let [u,v]=[x.u,x.v];const depart=pieces.find(z=>dans(u,v,z)),but=pieces.find(z=>dans(...x.chemin.at(-1),z));
        for(const [U,V] of x.chemin){for(let k=0;k<=40;k++){const a=u+(U-u)*k/40,b=v+(V-v)*k/40,z=pieces.find(z=>dans(a,b,z));assert.ok(!z||z===depart||z===but,x.id+' traverse '+z?.nom)}[u,v]=[U,V]}}
    });assert.ok(suivis>80,'trajets : '+suivis);avance(200000);assert.ok(s.gens.every(x=>!x.bulle&&!x.dehors),'tout le monde est rentré');
  });
});
test('Un groupe créé à la main, avec quatre petites IA, a sa pièce comme les autres',()=>{
  const B0=avec('maths',r=>{const B=r('Cerveau/bureaux');return JSON.stringify(B.changer(B.lire({modele:'maths'}),{ajouter:{nom:'Cuisine',role:'Fait les menus',membres:['Ada','Basile','Chloé','Driss']}}).etat)});
  const mien=k=>k.startsWith(path.join(RACINE,'Cerveau'))||k.startsWith(path.join(RACINE,'Interface'));for(const k of Object.keys(require.cache))if(mien(k))delete require.cache[k];globalThis.BUREAU=B0;
  try{const {s}=scene(n=>require('../'+n+'.js')),c=s.salles.find(x=>x.nom==='Cuisine');assert.ok(c);const g=s.gens.filter(x=>x.salle===c);assert.equal(g.length,4);for(const a of g)for(const b of g)if(a!==b)assert.ok(Math.hypot(a.u-b.u,a.v-b.v)>1.2,'chacune son bureau')}finally{delete globalThis.BUREAU;for(const k of Object.keys(require.cache))if(mien(k))delete require.cache[k]}
});

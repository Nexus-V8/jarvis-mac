/* Les trois bureaux et ce qu'on y change. Rien n'est contacté. */
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const RACINE=path.join(__dirname,'..'),B=require('../Cerveau/bureaux.js'),C=require('../Cerveau/cerveau.js');
/* Un autre bureau : les mêmes fichiers, relus avec un autre réglage. */
function avec(bureau,f){
  const garde={...require.cache},cles=Object.keys(require.cache).filter(k=>k.startsWith(path.join(RACINE,'Cerveau')));for(const k of cles)delete require.cache[k];
  const avant=globalThis.BUREAU;globalThis.BUREAU=typeof bureau==='string'?bureau:JSON.stringify(bureau);
  try{return f(n=>require('../Cerveau/'+n+'.js'))}finally{if(avant===undefined)delete globalThis.BUREAU;else globalThis.BUREAU=avant;for(const k of Object.keys(require.cache))if(k.startsWith(path.join(RACINE,'Cerveau')))delete require.cache[k];Object.assign(require.cache,garde)}
}
const plie=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase();

test('Trois bureaux tout prêts, complets et sans doublon',()=>{
  assert.deepEqual(Object.keys(B.MODELES),['creation','maths','techno']);assert.equal(B.MODELES.creation.groupes.length,10);
  for(const [id,m] of Object.entries(B.MODELES)){
    const g=B.composer(B.lire({modele:id})),cles=g.flatMap(x=>x.membres.map(y=>y.cle));
    assert.ok(g.length<=B.GROUPES_MAX,id);assert.equal(new Set(cles).size,cles.length,id+' : deux petites IA ont la même clé');assert.equal(new Set(g.map(x=>x.id)).size,g.length);assert.equal(new Set(g.map(x=>x.agent)).size,g.length,id+' : deux groupes ont le même métier');assert.equal(new Set(g.map(x=>plie(x.nom))).size,g.length);
    for(const x of g){assert.ok(x.membres.length>=1&&x.membres.length<=B.MEMBRES_MAX,x.nom);assert.ok(x.nom&&x.un&&x.role&&Number.isFinite(x.h)&&Array.isArray(x.place),x.nom);for(const y of x.membres)assert.ok(y.nom&&y.role&&y.caractere,y.cle)}
    for(const s of B.SOCLE)assert.ok(g.some(x=>x.id===s),id+' sans '+s);assert.equal(new Set(g.map(x=>x.place.join())).size,g.length,id+' : deux groupes au même endroit');
    for(const x of g)assert.ok(!(x.place[1]===1&&[1,2].includes(x.place[0])),x.nom+' est chez le grand chef');
  }
});
test('Tout ce qui a été demandé a son groupe, chez l’un et chez l’autre',()=>{
  const DEMANDES={concours:['prépare une note de synthèse sur la laïcité','un planning de révision'],direction:['prépare l’ordre du jour du COPIL','explique-moi le contrat d’objectifs','un projet d’établissement','le rôle du chef d’établissement adjoint','les leviers dans un EPLE'],climat:['un élève se fait harceler, que faire','prépare une séance d’EVARS','la démarche pHARe','les alliances éducatives'],pedagogie:['un projet pédagogique','un projet éducatif','une fiche sur le lycée professionnel'],createur:['écris un mail aux parents','un courrier à la collectivité territoriale'],argent:['fais notre budget du mois','où placer mon argent','comment préparer ma retraite'],jardin:['menus de la semaine et liste de courses','que planter en janvier au potager','un jardin pour être autosuffisant'],coach:['apprends-moi à parler à une IA','écris un skill pour mes corrigés','comment utiliser les connecteurs'],codeur:['fais-moi un jeu de maths comme ADI et Rayman','une calculatrice de moyennes']};
  for(const [modele,plus] of [['maths',{maths:['un cours sur les fractions pour les cinquièmes','dix exercices pour mes quatrièmes']}],['techno',{techno:['un cours sur les objets techniques','un exercice pour ma classe de cinquième'],roboticien:['un objet à imprimer en 3D pour la cinquième','un projet mBot pour la classe','peut-on imprimer en 3D une boîte à craies']}]])
    avec({modele},r=>{const E=r('equipe'),K=r('chef');for(const [qui,l] of Object.entries({...DEMANDES,...plus}))for(const s of l){assert.equal(E.pourQui(s),qui,modele+' : '+s);assert.ok(K.groupeDe(qui),qui)}assert.equal(E.pourQui('cherche les dates du brevet'),'chercheur');assert.ok(K.GROUPES.some(g=>g.id==='bienetre'&&g.local),'le bien-être reste sur le Mac')});
});
test('Un fichier abîmé ou trafiqué ne casse jamais le bureau',()=>{
  for(const s of ['','{','null','[]','"x"',{modele:'zut'},{modele:'__proto__'},{modele:'creation',changes:{chercheurs:{retire:true},zut:{nom:'x'}},ajoutes:[{id:'chercheurs',nom:'Pirates'},{id:'persoa',nom:'<b>'},5,null]}]){
    const g=B.composer(B.lire(s));assert.equal(g.length,10,JSON.stringify(s));assert.ok(g.some(x=>x.id==='chercheurs'&&x.nom==='Chercheurs'))}
  const trop=B.lire({modele:'maths',ajoutes:[...'abcdefghijklm'].map(c=>({id:'perso'+c,nom:'Groupe '+c,role:'x',membres:[1,2,3,4,5,6].map(n=>({nom:'IA '+n,role:'y'}))}))}),g=B.composer(trop);assert.ok(g.length<=B.GROUPES_MAX);assert.ok(g.every(x=>x.membres.length<=B.MEMBRES_MAX));
  avec('{"modele":"maths","changes":',r=>assert.equal(r('chef').GROUPES.length,10));
});
test('Ajouter un groupe, une petite IA, renommer, retirer, remettre',()=>{
  const f=(e,p)=>B.changer(e,p),noms=e=>B.composer(e).map(g=>g.nom),membres=(e,n)=>B.composer(e).find(g=>g.nom===n).membres.map(x=>x.nom);let e=B.lire({modele:'maths'});
  let r=f(e,{ajouter:{nom:'la cuisine',role:'Fait les menus',membres:[{nom:'Chef cuisinière',role:'trouve des recettes'},'Acheteur']}});e=r.etat;assert.match(r.dit,/« Cuisine » est créé/);assert.equal(r.relance,true);assert.deepEqual(membres(e,'Cuisine'),['Chef cuisinière','Acheteur']);
  e=f(e,{ajouter:{nom:'Voyages',role:'Prépare les vacances'}}).etat;assert.equal(membres(e,'Voyages').length,2,'sans précision, deux petites IA');assert.throws(()=>f(e,{ajouter:{nom:'VOYAGES'}}),/déjà un groupe/);assert.throws(()=>f(e,{ajouter:{nom:'!!'}}),/nom court/);
  e=f(e,{membre:['cuisine',{nom:'Relecteur',role:'vérifie les allergies'}]}).etat;assert.equal(membres(e,'Cuisine').length,3);assert.throws(()=>f(e,{membre:['cuisine','relecteur']}),/déjà/);assert.throws(()=>f(e,{membre:['Courrier et agenda','Zoé']}),/déjà son poste/);
  e=f(e,{membre:['cuisine','Serveur']}).etat;assert.throws(()=>f(e,{membre:['cuisine','Plongeur']}),/complet : 4/);e=f(e,{sansMembre:['cuisine','Serveur']}).etat;assert.equal(membres(e,'Cuisine').length,3);
  e=f(e,{renommer:['Cuisine','Table familiale']}).etat;assert.ok(noms(e).includes('Table familiale'));e=f(e,{role:['Table familiale','Prépare les repas de fête']}).etat;assert.equal(B.composer(e).find(g=>g.nom==='Table familiale').role,'Prépare les repas de fête');assert.throws(()=>f(e,{role:['Concours','autre chose']}),/consigne/);
  e=f(e,{membre:['Concours',{nom:'Chronométreuse',role:'compte le temps'}]}).etat;assert.equal(membres(e,'Concours').length,4);
  r=f(e,{retirer:'Maison et jardin'});assert.match(r.dit,/remettre quand tu veux/);assert.match(r.dit,/créations restent/);e=r.etat;assert.ok(!noms(e).includes('Maison et jardin'));assert.deepEqual(B.decrire(e).retires.map(x=>x.id),['jardin']);e=f(e,{remettre:'maison et jardin'}).etat;assert.ok(noms(e).includes('Maison et jardin'));
  for(const s of ['Chercheurs','Communication','Testeurs'])assert.throws(()=>f(e,{retirer:s}),/ont besoin de lui/);
  assert.deepEqual(B.lire(JSON.parse(JSON.stringify(e))),e,'ce qui est gardé se relit pareil');e=f(e,{remise:true}).etat;assert.equal(noms(e).length,15);assert.throws(()=>f(e,{zut:1}),/pas compris/);
});
test('Le bureau plein refuse gentiment, et un secret n’y entre pas',()=>{
  let e=B.lire({modele:'maths'});for(let i=0;i<3;i++)e=B.changer(e,{ajouter:{nom:'Groupe '+'abc'[i],role:'aide'}}).etat;assert.equal(B.composer(e).length,18);assert.throws(()=>B.changer(e,{ajouter:{nom:'De trop'}}),/plein : 18 groupes/);
  assert.throws(()=>B.changer(B.lire(''),{ajouter:{nom:'Banque',role:'mot de passe : Soleil2026'}}),/secret/);assert.throws(()=>B.changer(B.lire(''),{ajouter:{nom:'Clé',role:'utilise sk-abcdefghijklmnop1234'}}),/secret/);
});
test('Changer de bureau : ce qui a été ajouté dans l’ancien attend son retour',()=>{
  let e=B.changer(B.lire({modele:'maths'}),{ajouter:{nom:'Cuisine'}}).etat;e=B.changer(e,{modele:'creation'}).etat;assert.equal(B.composer(e).length,10);assert.ok(!B.composer(e).some(g=>g.nom==='Cuisine'));
  e=B.changer(e,{modele:'maths'}).etat;assert.ok(B.composer(e).some(g=>g.nom==='Cuisine'));assert.equal(B.changer(e,{modele:'maths'}).relance,false);assert.throws(()=>B.changer(e,{modele:'toString'}),/connais pas ce bureau/);
});
test('Les pièces : jamais deux au même endroit, assez de rangées, et les places libres sont vraiment libres',()=>{
  avec({modele:'maths'},r=>{const x=r('bureaux');assert.equal(x.rangees,5);assert.equal(x.GROUPES.length+x.vides().length+2,x.rangees*4);for(const [u,v] of x.vides())assert.ok(!x.GROUPES.some(g=>g.place[0]===u&&g.place[1]===v))});
  assert.equal(B.rangees,3);assert.deepEqual(B.vides(),[]);assert.equal(B.cellules(12),4);assert.equal(B.cellules(18),5);
});
test('À voix haute : ajouter, retirer, renommer, changer de bureau',()=>{
  const d=s=>{const x=C.direct(s,{ia:true,equipe:true});return x&&x.k==='bureau'?B.ordre(x.a,x.b||''):x&&x.k};
  assert.deepEqual(d('ajoute un groupe Cuisine qui fait les menus'),{ajouter:{nom:'Cuisine',role:'Fait les menus'}});assert.equal(d('crée un groupe pour le jardin').ajouter.nom.toLowerCase(),'jardin');
  assert.deepEqual(d('enlève le groupe chineurs'),{retirer:'chineurs'});assert.deepEqual(d('remets le groupe chineurs'),{remettre:'chineurs'});assert.deepEqual(d('renomme le groupe chineurs en Brocante'),{renommer:['chineurs','Brocante']});
  assert.deepEqual(d('ajoute une petite IA Relecteur dans le groupe Codeurs').membre.slice(0,1),['Codeurs']);assert.equal(d('ajoute une petite IA Relecteur dans le groupe Codeurs').membre[1].nom,'Relecteur');assert.equal(d('mets le bureau maths et direction').modele,'maths');assert.equal(d('passe au bureau création').modele,'creation');
  for(const s of ['ajoute un rendez-vous demain à 10 h','ajoute une équipe de foot dans ma liste','supprime le fichier notes.txt','renomme le fichier','ouvre le bureau'])assert.equal(typeof d(s)==='object'&&d(s)!==null,false,s);
});
test('Les consignes des groupes : rien d’officiel inventé, pas de nom d’élève, pas de conseil d’argent sur mesure',()=>{
  const l=B.MODELES.maths.groupes.concat(B.MODELES.techno.groupes),de=id=>l.find(g=>g.id===id);
  for(const id of ['concours','direction','climat','pedagogie','maths','techno','createurs','argent']){assert.match(de(id).metier,/N’affirme jamais de mémoire un texte officiel/,id);assert.match(de(id).metier,/Aucun nom d’élève/,id);assert.match(de(id).metier,/sigle que tu ne connais pas ne se devine pas/,id)}
  assert.match(de('argent').metier,/Tu n’es pas conseiller financier.*sans jamais dire lequel choisir/);assert.match(de('concours').metier,/13 janvier 2027/);
});

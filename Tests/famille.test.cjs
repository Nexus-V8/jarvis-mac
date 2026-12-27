/* Le bureau « Maths et direction », en entier : l'équipe et le cerveau, avec un faux Mac, une fausse horloge et de fausses IA. */
globalThis.BUREAU='{"modele":"maths"}';
const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../Cerveau/equipe.js'),C=require('../Cerveau/cerveau.js'),K=require('../Cerveau/chef.js'),{creerEcoute}=require('../Cerveau/ecoute.js');
const MIN=60e3,H=60*MIN,T0=new Date(2027,0,5,8,0).getTime(),attendre=(n=3)=>new Promise(r=>setTimeout(r,n));   // un mardi
const PAGE='Le ministère publie ce matin les nouvelles dates du brevet. Les épreuves écrites auront lieu à la fin du mois de juin, et les convocations partiront en avril. '.repeat(4);
const html=(texte,titre='Le brevet')=>'<html><head><title>'+titre+'</title></head><body><main><p>'+texte+'</p></main></body></html>';
const RAPPORT=(plus={})=>JSON.stringify({titre:'Dates du brevet',resume:'Les écrits ont lieu fin juin.',points:[{titre:'Dates',texte:'Fin juin.',preuves:[{n:1,citation:'Les épreuves écrites auront lieu à la fin du mois de juin'}],desaccord:''}],manque:[],...plus});
const OEUVRE=JSON.stringify({titre:'Fiche laïcité',genre:'page',contenu:'<html><head></head><body>'+'x'.repeat(60)+'</body></html>',resume:'Une fiche claire.'});
function monde(o={}){
  const faits=[],pense=[],dits=[],carnet={s:o.carnet||''},cerveau={s:''},bureau=[];let relance=0;const reg={prenom:'Camille',ia:true,web:true,equipe:true,nuit:true,budget:'normal',matin:false,facteur:true,messages:false,agenda:true,rangeur:true,gardien:false,local:true,libre:false,soir:true,createur:true,codeur:true,chercheur:true,...o.r};
  const agir=async x=>{faits.push(x);const r=o.agir?.(x);if(r!==undefined)return r;switch(x.k){case 'agenda':return JSON.stringify({evenements:o.agenda||[]});case 'lireMails':return '{"comptes":1,"total":0,"mails":[]}';case 'ranger':return '{"n":0}';case 'creation':return x.a;case 'mailsRecents':return JSON.stringify({comptes:1,mails:o.recents||[]});
    case 'siteLire':return JSON.stringify({url:x.a,titre:'Résultats',code:200,texte:'Résultats. '.repeat(200),liens:[1,2,3,4].map(n=>({t:'Le brevet, page numéro '+n,u:'https://site'+n+'.fr/brevet'}))});case 'pageLire':return JSON.stringify({url:x.a,code:200,type:'text/html',html:html(PAGE),tronque:false});default:return ''}};
  const penser=async d=>{pense.push(d);const r=await o.penser?.(d);if(r!==undefined)return typeof r==='string'?r:JSON.stringify(r);
    if(d.schema?.properties?.pages)return JSON.stringify({questions:['?'],pages:[{url:'https://site1.fr/brevet',pourquoi:'x'}]});if(d.agent==='chercheur')return RAPPORT();return d.agent?OEUVRE:'{"actions":[],"dire":"Ok."}'};
  const h={reglages:()=>reg,dire:s=>dits.push(s),garder:s=>{carnet.s=s},memoire:()=>carnet.s,moi:()=>o.moi||'',agir,penser,change(){},bureauGarder:(j,humeur)=>bureau.push([JSON.parse(j),humeur]),relancer:()=>{relance++}};
  const q=E.creerEquipe(h),mem={reglages:()=>({prenom:'Camille',ia:true,appareils:[],equipe:true,...o.r}),montrer(){},voir:async()=>({}),memoire:()=>cerveau.s,garder:s=>{cerveau.s=s},agir,penser,equipe:q};
  return {q,m:C.creerMoteur(mem),tel:C.creerMoteur({...mem,telephone:true}),faits,pense,dits,carnet,cerveau,bureau,reg,relances:()=>relance,ks:()=>faits.map(x=>x.k),async temps(de,a,opt={},pas=1,depart=T0){for(let i=de;i<=a;i+=pas){q.tour(depart+i*MIN,opt);await attendre(1)}}};
}
const fige=(t,h)=>{const v=Date.now;Date.now=()=>h;t.after(()=>{Date.now=v})};

test('Le bureau de prof et de direction : quinze groupes, et le grand chef les connaît tous',()=>{
  const e=monde().q.etat();assert.equal(e.groupes.length,15);assert.equal(e.rangees,5);assert.equal(e.bureau.modele,'maths');assert.equal(e.bureau.attend,false);
  for(const g of e.groupes)assert.ok(Array.isArray(g.place)&&Number.isFinite(g.h)&&g.membres.length>=2,g.nom);
  const texte=C.consigne({prenom:'Camille',ia:true,appareils:[]});assert.match(texte,/quinze groupes/);for(const n of ['Concours','Climat scolaire','Cours de maths','Coach IA'])assert.ok(texte.includes(n),n);assert.doesNotMatch(texte,/dix groupes|Vidéastes/);
});
test('Une mission va au bon groupe, avec sa consigne et les moments déjà pris',async t=>{
  fige(t,T0);const b=monde({agenda:[{titre:'Conseil de classe de Léo Martin',debut:T0+26*H,fin:T0+28*H,jour:false}]});b.q.tour(T0);assert.match(b.q.mission('un planning de révision jusqu’au concours'),/Je mets|s’y met/);await attendre(20);
  const d=b.pense.find(x=>x.agent==='concours'&&/personnels de direction/.test(x.systeme));assert.ok(d,'le groupe Concours travaille');assert.match(d.systeme,/13 janvier 2027/);assert.match(d.demande,/mercredi/i,'les moments occupés arrivent avec la demande');assert.doesNotMatch(d.demande,/Léo Martin/,'le titre du rendez-vous reste ici');
});
test('Sans qu’on demande : les fichiers et les mails souvent, les nouvelles une fois par jour, et aucune création surprise',async()=>{
  const b=monde();await b.temps(0,60);const n=k=>b.ks().filter(x=>x===k).length;
  assert.ok(n('ranger')>=10&&n('ranger')<=13,'fichiers : '+n('ranger'));assert.ok(n('lireMails')>=10&&n('lireMails')<=13,'mails : '+n('lireMails'));
  assert.ok(!b.pense.some(x=>['codeur','createur','concours'].includes(x.agent)),'rien n’est fabriqué sans demande');
  await b.temps(61,8*60,{},7);const l=b.q.etat().creations.filter(c=>c.nouvelles);assert.equal(l.length,1,'une seule fois par jour');const q=b.pense.find(x=>x.schema?.properties?.pages);assert.match(q.demande,/Éducation nationale|education\.gouv/i);assert.doesNotMatch(q.demande,/Camille/);
});
test('Son point du soir : une seule fois, entre 18 h 30 et 21 h 30, et seulement si c’est allumé',async()=>{
  const b=monde();const soir=T0+10*H;await b.temps(0,29,{},1,soir);assert.ok(!b.dits.some(x=>/point du soir/.test(x)));await b.temps(30,80,{},1,soir);assert.equal(b.dits.filter(x=>/point du soir/.test(x)).length,1);
  const c=monde({r:{soir:false}});await c.temps(30,60,{},3,soir);assert.ok(!c.dits.some(x=>/point du soir/.test(x)));const d=monde();await d.temps(30,60,{absent:true},3,soir);assert.ok(!d.dits.some(x=>/point du soir/.test(x)),'personne n’est là');await d.temps(61,75,{},1,soir);assert.equal(d.dits.filter(x=>/point du soir/.test(x)).length,1,'il attend qu’elle revienne');const t=monde();await t.temps(30,205,{absent:true},5,soir);await t.temps(215,240,{},5,soir);assert.ok(!t.dits.some(x=>/point du soir/.test(x)),'trop tard : il la laisse dormir');
  assert.match((await monde().m.demande('mon point du soir')).dire,/Ton point du soir/);
});

/* ---------- « cherche ça » ---------- */
test('« Cherche ça » : rien ne s’ouvre, le Chercheur regarde chez lui, et la réponse revient à voix haute',async()=>{
  const b=monde();b.q.tour(T0);const r=await b.m.demande('cherche les dates du brevet');assert.match(r.dire,/navigateur à lui.*Continue/);await attendre(40);
  assert.ok(!b.ks().some(k=>['chercher','site','ouvrir','ouvrirCreation','montrerCreation','lien'].includes(k)),b.ks().join());assert.match(b.dits.join(' '),/J’ai trouvé\. Les écrits ont lieu fin juin\. Dis « montre-moi »/);
  assert.equal(b.pense.filter(x=>x.schema?.properties?.pages).length,1,'un seul tour : elle attend');
  for(const s of ['ouvre YouTube','cherche un tuto GeoGebra sur YouTube','va sur Éduscol','ouvre service public']){const c=monde();await c.m.demande(s);assert.ok(c.ks().some(k=>['site','chercher'].includes(k)),s+' : là, c’est à l’écran')}
  const c=monde({r:{equipe:false}});await c.m.demande('cherche les dates du brevet');assert.ok(c.ks().includes('chercher'),'l’équipe est en pause : comme avant');
});
test('Avec ses moteurs à elle, et sans la recherche de Claude',async()=>{
  const b=monde({r:{web:false}});b.q.tour(T0);assert.equal(b.q.peutChercher(),true,'DuckDuckGo est déjà allumé dans ce bureau');await b.m.demande('cherche les dates du brevet');await attendre(40);
  const l=b.faits.filter(x=>x.k==='siteLire');assert.ok(l.length>=1);assert.match(l[0].a,/duckduckgo\.com.*dates.*brevet/i);assert.ok(!b.pense.some(x=>x.web),'Claude ne cherche pas');assert.match(b.dits.join(' '),/J’ai trouvé/);
});

/* ---------- la confidence et le code ---------- */
test('Une confidence reste sur le Mac : seul Ollama l’entend, et rien n’est gardé',async()=>{
  const S='je suis stressée par mon collège en ce moment',b=monde({penser:d=>d.agent==='bienetre'?{texte:'Je comprends. Respire deux minutes avec moi.'}:undefined});b.q.tour(T0);const r=await b.m.demande(S);assert.match(r.dire,/Respire deux minutes/);
  assert.equal(b.pense.length,1);assert.equal(b.pense[0].cerveau,'local','le petit cerveau du Mac, pas un autre');assert.doesNotMatch(b.carnet.s+b.cerveau.s,/stress|collège|Respire/);assert.match(b.cerveau.s,/question personnelle, non gardée/);assert.doesNotMatch(JSON.stringify(b.q.etat()),/par mon collège|Respire deux/);
  const c=monde({r:{local:false}});c.q.tour(T0);assert.match((await c.m.demande(S)).dire,/tout reste sur ton Mac/);assert.equal(c.pense.length,0,'sans Ollama, rien ne part ailleurs');
  const d=monde();assert.match((await d.tel.demande(S)).dire,/devant ton Mac/);assert.equal(d.pense.length,0);assert.doesNotMatch(d.cerveau.s,/stress/);assert.match(d.cerveau.s,/non gardée/);
  const u=monde();assert.match((await u.m.demande('j’ai envie de mourir')).dire,/31 14/);assert.equal(u.pense.length,0);assert.doesNotMatch(u.cerveau.s,/mourir/);
});
test('Un site attend un code : JARVIS le dit, et ne le garde nulle part',async t=>{
  const h=T0+3*H;fige(t,h);const P={app:'Safari',titre:'Se connecter à Pronote',texte:['Entrez le code envoyé à votre adresse e-mail']},b=monde({recents:[{id:1,de:'Pronote <a@pronote.fr>',sujet:'Ton code',texte:'Code : 482913',date:h-MIN}]});b.q.tour(h);
  assert.match(await b.q.code(P,h),/482913/);assert.equal(await b.q.code(P,h+20e3),'','une seule fois');assert.equal(await b.q.code({...P,titre:'Crédit Agricole'},h+40e3),'');assert.equal(b.pense.length,0,'aucun cerveau ne voit le code');assert.doesNotMatch(b.carnet.s+JSON.stringify(b.q.etat()),/482913/);
  const r=await b.m.demande('c’est quoi mon code ?');assert.match(r.dire,/482913/);assert.doesNotMatch(b.cerveau.s,/482913/);assert.ok(!b.ks().some(k=>['taper','coller','bouton','envoyerMail'].includes(k)),'il ne l’écrit pas à sa place');
  const v=monde();assert.match((await v.m.demande('donne-moi le code que j’ai reçu par mail')).dire,/Je ne vois pas de code/);
});
test('Une page sans code ne fait rien lire du tout, et les mails sont relus au plus toutes les neuf secondes',async t=>{
  const h=T0;fige(t,h);const b=monde();await b.q.code({titre:'Le Monde',texte:['Les nouvelles du jour']},h);assert.equal(b.faits.length,0);const P={titre:'Connexion',texte:['Entrez le code envoyé par e-mail']};for(let i=0;i<60;i++)await b.q.code(P,h+i*1000);assert.ok(b.ks().filter(k=>k==='mailsRecents').length<=7);
});

/* ---------- l'oral blanc ---------- */
test('L’oral blanc : une question, un retour, une autre question, puis le bilan',async()=>{
  let n=0;const b=monde({penser:d=>d.schema?.properties?.question?{retour:n?'Bon exemple. Ajoute une date.':'',question:'Question numéro '+(++n)+' ?'}:d.schema?.required?.join()==='texte'?{texte:'Deux points forts, et un exercice pour demain.'}:undefined});
  let r=await b.m.demande('fais-moi passer un oral blanc sur le climat scolaire');assert.match(r.dire,/On commence.*Question numéro 1/);assert.equal(r.suite,true);assert.equal(r.oral,true,'le micro laisse plus de temps');assert.match(b.pense[0].demande,/Thème demandé : le climat scolaire/);
  r=await b.m.demande('ouvre ma réponse avec les valeurs de la République, puis je supprime les tensions');assert.match(r.dire,/Bon exemple.*Question numéro 2/);assert.equal(b.faits.length,0,'une réponse au jury n’est jamais un ordre');assert.match(b.pense[1].demande,/supprime les tensions/);
  r=await b.m.demande('fin de l’oral');assert.match(r.dire,/Deux points forts/);assert.ok(!r.oral&&!r.suite);const avant=b.pense.length;await b.m.demande('quelle heure est-il');assert.equal(b.pense.length,avant,'la vie normale reprend');
});
test('L’oral s’arrête tout seul après vingt minutes sans un mot, et une panne ne le casse pas',async t=>{
  let h=T0,panne=false;const v=Date.now;Date.now=()=>h;t.after(()=>{Date.now=v});const b=monde({penser:()=>{if(panne)throw Error('Internet est coupé.');return {retour:'Bien.',question:'Et ensuite ?'}}});
  await b.m.demande('lance un oral blanc');panne=true;assert.match((await b.m.demande('ma réponse')).dire,/Internet est coupé/);panne=false;assert.match((await b.m.demande('ma réponse, encore')).dire,/Et ensuite/);h+=21*MIN;assert.match((await b.m.demande('quelle heure est-il')).dire,/^Il est/);
});
test('Pendant l’oral, le micro laisse réfléchir ; après, tout redevient normal',()=>{
  const e=creerEcoute();e.regler({oral:true});e.appeler(0);e.accueilli(0);assert.deepEqual(e.tic(30000),[],'trente secondes pour réfléchir');e.entendre('Je dirais que la laïcité est un principe',false,31000);assert.deepEqual(e.tic(34000),[],'trois secondes de silence ne coupent pas');assert.equal(e.tic(36600)[0].type,'demande');
  const f=creerEcoute();f.regler({oral:true});f.regler({oral:false});f.appeler(0);f.accueilli(0);assert.equal(f.tic(10100)[0].type,'repos');
});

/* ---------- le modifier à la voix ---------- */
test('« Ajoute un groupe » : gardé, puis JARVIS redémarre ; retirer demande un oui',async()=>{
  const b=monde();b.q.tour(T0);const r=await b.m.demande('ajoute un groupe Cuisine qui fait les menus');assert.match(r.dire,/« Cuisine » est créé.*redémarre/);assert.equal(b.bureau.length,1);assert.equal(b.bureau[0][0].ajoutes[0].nom,'Cuisine');assert.equal(b.relances(),1);assert.equal(b.q.etat().bureau.attend,true);
  const c=monde();let x=await c.m.demande('retire le groupe Maison et jardin');assert.equal(x.confirmer,true);assert.equal(c.bureau.length,0);x=await c.m.demande('oui');assert.match(x.dire,/est retiré/);assert.equal(c.bureau.length,1);
  const d=monde();x=await d.m.demande('mets le bureau création');assert.equal(x.confirmer,true);await d.m.demande('oui');assert.equal(d.bureau[0][1],'vivant');assert.match((await monde().m.demande('ajoute un groupe Banque qui garde mon mot de passe : Soleil2026')).dire,/mot de passe|secret/i);
  const f=monde();assert.throws(()=>f.q.bureau({ajouter:{nom:'Famille',role:'écrit à lea@exemple.fr'}}),/adresse mail/);assert.equal(f.bureau.length,0);
});
test('Dans la fenêtre : plusieurs changements, puis un seul redémarrage',()=>{
  const b=monde();assert.match(b.q.bureau('{"ajouter":{"nom":"Voyages"}}'),/Clique sur « Appliquer »/);b.q.bureau('{"renommer":["Voyages","Vacances"]}');assert.equal(b.relances(),0);assert.ok(b.q.etat().bureau.neufs.some(g=>g.nom==='Vacances'&&g.perso));assert.equal(b.q.etat().groupes.length,15,'les nouveaux arrivent au redémarrage');assert.throws(()=>b.q.bureau('zut'),/pas compris/);assert.equal(b.q.calme(),true);
});
test('« Mieux dire » réécrit la demande sans la lancer',async()=>{
  const b=monde({penser:d=>d.schema?.properties?.astuce?{texte:'Fais huit exercices pour des cinquièmes.',astuce:'Dis pour quelle classe.'}:undefined});b.q.tour(T0);const x=JSON.parse(await b.q.mieux('des exos'));assert.equal(x.astuce,'Dis pour quelle classe.');assert.equal(b.q.etat().missions.length,0);assert.equal(b.faits.filter(x=>x.k==='creation').length,0);await assert.rejects(b.q.mieux('a'),/Écris d’abord/);
  assert.notEqual(b.pense[0].cerveau,'local','une leçon mérite le bon cerveau');const c=monde({penser:d=>{if(d.cerveau!=='local')throw Error('La limite de l’abonnement est atteinte.');return {texte:'Prépare huit exercices.',astuce:'Dis la classe.'}}});c.q.tour(T0);assert.match(await c.q.mieux('des exos'),/huit exercices/,'sinon, celui du Mac');
});
test('Rien ne part tout seul : ni mail, ni message, ni publication',async()=>{const b=monde();await b.temps(0,12*60,{},10);assert.ok(!b.ks().some(k=>/envoyer|publier|corbeille|supprim/i.test(k)),[...new Set(b.ks())].join())});

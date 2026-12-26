/* L’imprimante K1C, jouée par une fausse imprimante : mêmes champs et mêmes bizarreries que la vraie
   (nombres en texte, 100 % annoncé avant la fin, état « finie » gardé moins d’une minute). Rien n’est testé sur la vraie machine. */
const test=require('node:test'),assert=require('node:assert/strict');
const I=require('../Cerveau/imprimante.js'),E=require('../Cerveau/equipe.js'),C=require('../Cerveau/cerveau.js');
const F='/usr/data/printer_data/gcodes/boitier_nexus_PLA_1h20m.gcode',MIN=60e3,T0=new Date(2026,11,26,8,0).getTime();
const d=(state,p,reste,o={})=>({state,printProgress:p,printLeftTime:reste,printFileName:F,nozzleTemp:'219.870000',bedTemp0:'59.900000',err:{errcode:0,key:0},materialStatus:0,...o});
const attendre=()=>new Promise(r=>setTimeout(r,2));
test('Ce que l’imprimante dit, en français',()=>{
  const r=(...a)=>I.raconter(I.lire(d(...a)));
  assert.equal(r(1,45,4800),'Ton impression « boitier nexus » en est à 45 pour cent. Il reste environ 1 heure 20.');
  assert.match(r(1,'100',86),/100 pour cent.*1 minute/);assert.match(r(2,100,0),/est finie.*60 degrés/);assert.match(r(5,30,600,{materialStatus:1}),/plus de filament/);
  assert.match(r(4,12,0),/arrêtée à 12/);assert.match(r(0,0,0,{printFileName:''}),/ne fait rien/);assert.match(r(1,20,60,{err:{errcode:2567}}),/erreur, numéro 2567/);assert.match(r(1,20,60,{err:7}),/numéro 7/);
  assert.equal(I.lire({}),null);assert.equal(I.lire(null),null);assert.ok(I.raconter(null));assert.equal(I.lire(d(1,'','')).pct,0);
  assert.equal(I.nom('Support manette PS5_PETG_45m.gcode'),'Support manette PS5');assert.equal(I.nom('/a/'),'ta pièce');
  assert.equal(I.duree(3600),'1 heure');assert.equal(I.duree(7500),'2 heures 5');assert.equal(I.duree(20),'moins d’une minute');assert.equal(I.duree(60),'1 minute');
});
function banc(o={}){
  const dits=[],faits=[];let etat=d(0,0,0,{printFileName:''});
  const h={reglages:()=>({ia:false,equipe:true,budget:'normal',matin:false,imprimante:'192.168.1.50',facteur:false,agenda:false,rangeur:false,gardien:false,chineur:false,...o.r}),dire:s=>dits.push(s),garder(){},memoire:()=>'',
    agir:async x=>{faits.push(x);if(x.k==='imprimanteLire'){if(!etat)throw Error('L’imprimante ne répond pas.');return JSON.stringify(etat)}return ''},penser:async()=>{throw Error('aucune IA ici')}};
  const q=E.creerEquipe(h);let t=0;
  return {q,dits,faits,async pendant(min,e,opt={}){etat=e;for(let i=0;i<min;i++){q.tour(T0+(t++)*MIN,opt);await attendre()}},carnet:()=>q.etat().agents.find(a=>a.id==='gardien').journal.map(x=>x.texte)};
}
test('Une impression entière : une seule annonce, à la vraie fin',async()=>{
  const b=banc();await b.pendant(6,d(0,0,0,{printFileName:''}));assert.deepEqual(b.dits,[]);
  await b.pendant(5,d(1,0,5000));for(const p of [10,40,80,99])await b.pendant(5,d(1,p,5000-p*50));await b.pendant(2,d(1,100,86));assert.deepEqual(b.dits,[]);
  await b.pendant(1,d(2,100,0));await b.pendant(20,d(0,100,0));assert.equal(b.dits.length,1);assert.match(b.dits[0],/« boitier nexus » est finie/);
});
test('Fin manquée entre deux regards, arrêt, pause, panne de filament, erreur',async()=>{
  let b=banc();await b.pendant(5,d(1,99,70));await b.pendant(5,d(0,0,0,{printFileName:''}));assert.equal(b.dits.length,1);assert.match(b.dits[0],/est finie/);
  b=banc();await b.pendant(5,d(1,40,3000));await b.pendant(1,d(7,40,3000));assert.equal(b.dits.length,0);await b.pendant(5,d(4,40,0));assert.equal(b.dits.length,1);assert.match(b.dits[0],/arrêtée à 40.*ratée/);
  b=banc();await b.pendant(5,d(1,40,3000));await b.pendant(6,d(5,40,3000,{materialStatus:1}));assert.equal(b.dits.length,1);assert.match(b.dits[0],/plus de filament/);await b.pendant(5,d(1,50,2000));await b.pendant(5,d(2,100,0));assert.equal(b.dits.length,2);
  b=banc();await b.pendant(5,d(1,40,3000));await b.pendant(6,d(1,41,3000,{err:{errcode:2114}}));assert.equal(b.dits.length,1);assert.match(b.dits[0],/erreur, numéro 2114/);
});
test('Éteinte : silence. Disparue en pleine impression : une alerte',async()=>{
  let b=banc();await b.pendant(30,null);assert.deepEqual(b.dits,[]);assert.deepEqual(b.carnet(),[]);
  b=banc();await b.pendant(5,d(1,40,3000));await b.pendant(20,null);assert.equal(b.dits.length,1);assert.match(b.dits[0],/ne vois plus l’imprimante/);
});
test('Pas là : l’iPhone est prévenu. Aucune IA, et peu de questions au repos',async()=>{
  const b=banc();await b.pendant(5,d(1,90,300),{absent:true});await b.pendant(3,d(2,100,0),{absent:true});assert.equal(b.faits.filter(x=>x.k==='telephone').length,1);assert.deepEqual(b.dits,[]);
  const c=banc();await c.pendant(60,d(0,0,0,{printFileName:''}));assert.ok(c.faits.filter(x=>x.k==='imprimanteLire').length<=16);
  const n=banc({r:{imprimante:''}});await n.pendant(10,d(1,1,1));assert.equal(n.faits.length,0);assert.match(await n.q.impression(),/trouve mon imprimante/);
});
test('Ses questions, à la voix et depuis l’iPhone',async()=>{
  const k=s=>C.direct(s,{ia:true})?.k;
  for(const s of ['où en est l’impression','où en est mon impression 3D ?','il reste combien de temps à l’impression','l’impression est finie ?','est-ce que l’impression est terminée','comment avance mon imprimante','combien de temps il reste pour l’impression','mon impression en est où'])assert.equal(k(s),'impression',s);
  for(const s of ['trouve mon imprimante','connecte-toi à mon imprimante 3D','relie l’imprimante'])assert.equal(k(s),'imprimanteChercher',s);
  for(const s of ['imprime ça','imprime le document','cherche une imprimante 3D pas chère'])assert.ok(!['impression','imprimanteChercher'].includes(k(s)),s);
  const b=banc();await b.pendant(5,d(1,45,4800));let vu=0;
  const m=o=>C.creerMoteur({reglages:()=>({prenom:'Camille',ia:true}),montrer(){},agir:async()=>'',penser:async()=>{vu++;return '{"actions":[],"dire":"Je ne sais pas."}'},equipe:b.q,...o});
  assert.match((await m().demande('il reste combien de temps ?')).dire,/1 heure 20/);assert.match((await m({telephone:true}).demande('où en est l’impression')).dire,/45 pour cent/);assert.equal(vu,0);
  const r=banc();await r.pendant(5,d(0,0,0,{printFileName:''}));const x=C.creerMoteur({reglages:()=>({prenom:'Camille',ia:true}),montrer(){},agir:async()=>'',penser:async()=>{vu++;return '{"actions":[],"dire":"De quoi ?"}'},equipe:r.q});await x.demande('il reste combien de temps ?');assert.equal(vu,1);
});

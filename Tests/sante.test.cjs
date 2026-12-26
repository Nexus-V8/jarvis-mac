/* Santé : le fichier que l’iPhone écrirait, en français ou en anglais, et la règle d’or : rien ne sort du Mac. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const S=require('../Cerveau/sante.js'),C=require('../Cerveau/cerveau.js');
const ICI=new Date(2026,11,26,9,0).getTime(),z=n=>String(n).padStart(2,'0'),M=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
const fr=t=>{const d=new Date(t);return d.getDate()+' '+M[d.getMonth()]+' '+d.getFullYear()+' à '+z(d.getHours())+':'+z(d.getMinutes())};
const en=t=>{const d=new Date(t),h=d.getHours();return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()]+' '+d.getDate()+', '+d.getFullYear()+' at '+(h%12||12)+':'+z(d.getMinutes())+'\u202f'+(h<12?'AM':'PM')};
function fichier(ici=ICI,o={}){
  const D=o.date||fr,j=new Date(ici),som=[],MIN=60e3,noms=o.noms||{l:'Sommeil lent',p:'Sommeil profond',r:'Sommeil paradoxal',e:'Réveillé',b:'Au lit'};
  for(let n=6;n>=(o.manque?1:0);n--){let t=new Date(j.getFullYear(),j.getMonth(),j.getDate()-n,0,30).getTime();som.push([noms.b,t-20*MIN,t+470*MIN]);   // l’iPhone dit « au lit », la montre donne les phases
    for(const [p,m] of [['l',90],['p',60],['r',30],['e',10],['l',n?120:180],['r',60],['l',60]]){som.push([noms[p],t,t+m*MIN]);t+=m*MIN}}
  if(o.sieste)som.push([noms.l,j.setHours(8,0),j.setHours(8,40)]);
  const c=[];for(let i=0;i<200;i++)c.push([i===199?'64':String(55+i%60)+(i%2?' count/min':''),ici-(199-i)*6*MIN-5*MIN]);
  const bloc=(k,l,...n)=>'@'+k+'\n'+n.map((x,i)=>'@'+x+'\n'+l.map(y=>typeof y[i]==='number'?D(y[i]):y[i]).join('\n')).join('\n');
  return ['JARVIS SANTE 1',D(ici-30*MIN),bloc('sommeil',som,'value','start','end'),bloc('coeur',c,'value','start'),bloc('repos',[['58',ici-86400e3],['57,4',ici-3600e3]],'value','start'),
    bloc('pas',[['1 200','iPhone de Camille'],['900','iPhone de Camille'],['1500','Apple Watch de Camille'],['1300','Apple Watch de Camille']],'value','source'),'@fin'].join('\n');
}
test('Les dates de l’iPhone, dans sa langue',()=>{
  const t=new Date(2026,11,25,23,41).getTime();
  for(const s of ['25 déc. 2026 à 23:41','25 décembre 2026 à 23:41:08','Dec 25, 2026 at 11:41 PM','Dec 25, 2026 at 11:41\u202fPM','25/12/2026 23:41','2026-12-25 23:41'])assert.equal(S.date(s),t,s);
  assert.equal(S.date('2026-12-25T23:41:00+04:00'),Date.UTC(2026,11,25,19,41));assert.equal(S.date('1 août 2026 à 00:05'),new Date(2026,7,1,0,5).getTime());assert.equal(S.date('Aug 1, 2026 at 12:05 AM'),new Date(2026,7,1,0,5).getTime());
  for(const s of ['','bla','32 déc. 2026 à 10:00','12:30'])assert.equal(S.date(s),0,s);
});
test('La nuit : durée sans compter deux fois, phases, réveils, moyenne',()=>{
  for(const o of [{},{date:en,noms:{l:'Core',p:'Deep',r:'REM',e:'Awake',b:'In Bed'}},{sieste:true}]){
    const v=S.lire(fichier(ICI,o)),n=S.nuits(v.sommeil);assert.equal(n.length,7);assert.equal(Math.round(n[6].dormi/60e3),480);assert.equal(Math.round(n[0].dormi/60e3),420);
    const s=S.raconter('combien j’ai dormi',v,ICI);assert.match(s,/^Cette nuit, tu as dormi 8 heures, de 0 heure 30 à 8 heures 40\./);assert.match(s,/1 heure de sommeil profond et 1 heure 30 de sommeil paradoxal/);assert.match(s,/réveillé une fois/);assert.match(s,/1 heure de plus que ta moyenne/);
  }
  assert.match(S.raconter('ma nuit',S.lire(fichier(ICI,{manque:true})),ICI),/pas encore la nuit dernière.*Ma santé/);
});
test('Le cœur et les pas',()=>{
  const v=S.lire(fichier());assert.match(S.raconter('mon cœur',v,ICI),/64 battements par minute, il y a 5 minutes.*entre 55 et 114.*Au repos : 57\./);
  assert.equal(S.raconter('mes pas',v,ICI),'Aujourd’hui, 2800 pas, comptés il y a 30 minutes.');   // la montre et le téléphone ne s’additionnent pas
  assert.match(S.raconter('mes pas',v,ICI+86400e3),/pas encore les pas/);assert.match(S.raconter('ma santé',v,ICI),/dormi 8 heures.*battements.*pas/);
});
test('Un fichier vide, abîmé ou étranger ne fait rien dire de faux',()=>{
  const v=S.lire('JARVIS SANTE 1\n26 déc. 2026 à 08:00\n@sommeil\n@value\n\n@start\n\n@end\n\n@coeur\n@value\n\n@start\n\n@fin');assert.match(S.raconter('ma nuit',v,ICI),/aucune nuit/);assert.match(S.raconter('mon pouls',v,ICI),/pas de mesure/);
  assert.throws(()=>S.lire('bonjour'));assert.deepEqual(S.lire(fichier().replace(/@end\n.*\n/,'@end\n')).sommeil,[]);   // une ligne perdue : tout le bloc est écarté
});
test('Reconnaître une question sur sa santé, sans voler les autres phrases',()=>{
  for(const [s,k] of [['combien j’ai dormi','sommeil'],['j’ai bien dormi ?','sommeil'],['ma nuit','sommeil'],['analyse mon sommeil','sommeil'],['pourquoi je suis fatigué','sommeil'],['combien d’heures j’ai dormi cette nuit','sommeil'],['c’est quoi mon rythme cardiaque','coeur'],['mon cœur','coeur'],['combien de pas aujourd’hui','pas'],['donne-moi ma santé','tout'],['connecte ma santé','relier'],['relie mon Apple Watch','relier']])assert.equal(S.sujet(s),k,s);
  for(const s of ['j’ai mal dormi','je suis fatigué','envoie à Théo que j’ai mal dormi','dis à maman que je dors','combien d’heures faut-il dormir','ouvre l’app Santé','code une appli de sommeil','combien coûte une Apple Watch','mets mon Mac en veille','mes pas de danse','ferme ma fenêtre'])assert.equal(S.sujet(s),'',s);
});
test('Rien ne part vers un cerveau en ligne, rien n’entre dans la mémoire',async()=>{
  const mem=[],vus=[];const m=(o={},r={})=>C.creerMoteur({reglages:()=>({prenom:'Camille',ia:true,petit:true,...r}),montrer(){},garder:s=>mem.push(s),memoire:()=>'',agir:async x=>x.k==='santeLire'?fichier(Date.now()):'',penser:async d=>{vus.push(d);if(o.panne)throw Error('Le petit cerveau n’est pas prêt.');return 'Tu as bien récupéré.'},...o});
  assert.match((await m().demande('combien j’ai dormi')).dire,/dormi/);assert.equal(vus.length,0);
  assert.equal((await m().demande('pourquoi je suis fatigué ?')).dire,'Tu as bien récupéré.');assert.equal(vus.length,1);assert.equal(vus[0].cerveau,'local');
  assert.match((await m({panne:true}).demande('analyse mon sommeil et mon cœur')).dire,/dormi/);assert.ok(vus.every(d=>d.cerveau==='local'));const n=vus.length;
  assert.match((await m({},{petit:false}).demande('analyse mon sommeil')).dire,/petit cerveau/);assert.equal(vus.length,n);
  assert.match((await m({agir:async()=>{throw Error('Je n’ai pas encore tes données de santé.')}}).demande('combien j’ai dormi')).dire,/pas encore/);assert.equal(vus.length,n);
  await m({telephone:true}).demande('combien j’ai dormi');assert.equal(vus.length,n);
  m().coupe('combien j’ai dormi','Cette nuit, tu as dormi 8 heures');
  assert.ok(mem.length);for(const s of mem)assert.ok(!/dormi|battements|fatigu|récupéré|sommeil/.test(s),s);
  assert.throws(()=>C.verifier({k:'sante',a:'x'},true));
});
test('Le raccourci de l’iPhone : quatre lectures, un fichier, aucune écriture dans Santé',()=>{
  const p=fs.readFileSync(path.join(__dirname,'../Sante/raccourci.plist'),'utf8'),ids=[...p.matchAll(/<string>is\.workflow\.actions\.([a-z.]+)<\/string>/g)].map(x=>x[1]);
  assert.equal(ids.filter(x=>x==='filter.health.quantity').length,4);assert.equal(ids.at(-1),'documentpicker.save');assert.ok(!ids.some(x=>/log|url|message|share|script/.test(x)));
  const u=[...p.matchAll(/<key>UUID<\/key>\s*<string>([^<]+)/g)].map(x=>x[1]);for(const [,x] of p.matchAll(/<key>OutputUUID<\/key>\s*<string>([^<]+)/g))assert.ok(u.includes(x));assert.equal(new Set(u).size,u.length);
  const t=p.match(/<string>(JARVIS SANTE 1[\s\S]*?)<\/string>/)[1];for(const [,i] of p.matchAll(/<key>\{(\d+), 1\}<\/key>/g))assert.equal(t[+i],'\ufffc');assert.equal((t.match(/\ufffc/g)||[]).length,10);
});

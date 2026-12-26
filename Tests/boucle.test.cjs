/* 25 décembre : « va sur Google, puis va sur Netflix » a rouvert Google et Netflix dix fois de suite, jusqu’à ce que Camille ferme le navigateur.
   Ici, un cerveau têtu refait toujours la même chose : c’est à JARVIS de s’arrêter. CERVEAU=… permet de rejouer une ancienne version. */
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const C=require(process.env.CERVEAU?path.resolve(process.env.CERVEAU):'../Cerveau/cerveau.js'),E=require('../Cerveau/ecoute.js');
const G=(geste,texte='',numero=0)=>({geste,numero,texte});
function banc(gestes,depart){
  const b={faits:[],pensees:0};let page='Bureau',tour=0;
  b.h={reglages:()=>({prenom:'Camille',ia:true}),montrer(){},
    agir:async x=>{b.faits.push(x);if(x.k==='site')page=x.a;if(x.k==='chercher')page='Google '+x.a;if(x.k==='element')page=x.b;return ''},
    voir:async()=>({app:'Google Chrome',titre:page,texte:['Page '+page+' '+(++tour)],elements:[{id:0,nom:'Netflix'},{id:1,nom:'Accueil'}]}),
    penser:async x=>{b.pensees++;if(!JSON.stringify(x.schema||'').includes('geste'))return JSON.stringify(depart||{actions:[{k:'faire',a:'x',b:''}],dire:''});return JSON.stringify(typeof gestes==='function'?gestes(x,b):gestes[(b.pensees-2)%gestes.length])}};
  b.m=C.creerMoteur(b.h);b.pages=()=>b.faits.filter(x=>['site','chercher','ouvrir','element'].includes(x.k));return b;
}
const PHRASE='bon il faudrait aller voir Google et finir sur Netflix';   // assez tordue pour passer par le cerveau
test('La phrase de Camille : deux pages, une fois chacune, sans déranger le cerveau',async()=>{
  for(const s of ['va sur Google, puis va sur Netflix','Tu peux aller sur Google puis aller sur Netflix ?','je voudrais que tu ailles sur Google, puis sur Netflix','va sur Google et après va sur Netflix','ouvre Google puis Netflix','ouvre Google et Netflix','va sur Google, va sur Netflix','lance Google ensuite Netflix','va sur le site de Google et après ça sur Netflix']){
    const b=banc([]);await b.m.demande(s);assert.deepEqual(b.faits.map(x=>x.k+' '+x.a),['site Google','site Netflix'],s);assert.equal(b.pensees,0,s);assert.ok(C.pret(s),s)}
});
test('Chercher depuis Google ou YouTube est un seul geste',()=>{
  const d=s=>C.etapes(s,{ia:true});
  assert.deepEqual(d('va sur Google et tape Netflix'),[{k:'chercher',a:'Netflix',b:'Google'}]);
  assert.deepEqual(d('ouvre YouTube et cherche un tuto mBot2'),[{k:'chercher',a:'un tuto mBot2',b:'YouTube'}]);
  assert.deepEqual(d('ouvre Blender et Netflix'),[null]);   // Blender n’est pas un site : le cerveau s’en occupe
  assert.deepEqual(d('va sur Disney plus').map(x=>x.k+' '+x.a),['site Disney+']);
  assert.equal(C.verifier({k:'ouvrir',a:'netflix',b:''},true).k,'site');assert.equal(C.verifier({k:'ouvrir',a:'Claude',b:''},true).k,'ouvrir');
});
test('Un cerveau têtu ne rouvre pas Google et Netflix en boucle',async()=>{
  for(const [nom,l] of Object.entries({
    recherches:[G('chercher','Google'),G('chercher','Netflix')],sites:[G('site','Google'),G('site','Netflix')],applications:[G('ouvrir','Google'),G('ouvrir','Netflix')],
    'recherche puis clic':[G('chercher','Netflix'),G('cliquer','',0)],'recherche, clic, accueil':[G('chercher','Netflix'),G('cliquer','',0),G('cliquer','',1)],
    'avec des attentes':[G('site','Google'),G('attendre'),G('site','Netflix'),G('attendre')],'clics seulement':[G('cliquer','',0),G('cliquer','',1)]})){
    const b=banc(l),r=await b.m.demande(PHRASE);
    assert.ok(b.pages().length<=8,nom+' : '+b.pages().length+' pages');assert.match(r.dire,/je tourne en rond/,nom);
    const n={};for(const x of b.faits.filter(x=>x.k==='site'||x.k==='chercher'))n[x.k+x.a]=(n[x.k+x.a]||0)+1;assert.ok(Object.values(n).every(x=>x===1),nom+' '+JSON.stringify(n));
  }
});
test('Prévenu une fois, le cerveau peut finir normalement',async()=>{
  const b=banc(x=>/DÉJÀ FAIT/.test(x.demande)?G('fini','Netflix est ouvert.'):/ouvert Google ; ouvert Netflix/.test(x.demande)?G('site','Google'):/ouvert Google/.test(x.demande)?G('site','Netflix'):G('site','Google'));
  const r=await b.m.demande(PHRASE);assert.equal(r.dire,'Netflix est ouvert.');assert.deepEqual(b.pages().map(x=>x.a),['Google','Netflix']);
});
test('Un vrai va-et-vient entre deux applications reste permis',async()=>{
  const l=[G('ouvrir','Notes'),G('touche','toutSelectionner'),G('ouvrir','TextEdit'),G('ecrire','un'),G('ouvrir','Notes'),G('touche','defilerBas'),G('ouvrir','TextEdit'),G('ecrire','deux'),G('fini','Copié.')];
  const b=banc(x=>l.shift());assert.equal((await b.m.demande(PHRASE)).dire,'Copié.');assert.equal(b.faits.filter(x=>x.k==='ouvrir').length,4);
});
test('La même phrase répétée en rafale est bloquée, quelle que soit la cause',async()=>{
  const b=banc([]);for(let i=0;i<10;i++)await b.m.demande('va sur Google, puis va sur Netflix');assert.equal(b.faits.length,4);
  await b.m.demande('va sur YouTube');assert.equal(b.faits.length,5);
});
test('Pendant qu’il agit : « stop » l’arrête, un film non',()=>{
  const f=()=>{const e=E.creerEcoute();e.appeler(0);e.accueilli(1);e.entendre('occupe-toi de la fenêtre',false,2);e.tic(9e3);assert.equal(e.etat,'reflexion');e.sceller(true);return e};
  const o={dit:'',voix:true,travail:true};
  for(const s of ['stop','arrête','Jarvis arrête','non stop','attends'])assert.equal(f().pendant(s,false,9500,o)[0]?.type,'coupe',s);
  for(const s of ['je vous ai compris mon cher ami','bienvenue sur la nouvelle saison','tu dois partir maintenant'])assert.deepEqual(f().pendant(s,false,9500,o),[],s);
  const e=f();e.pendant('stop',false,9500,o);assert.equal(e.tic(20000)[0].type,'repos');
});

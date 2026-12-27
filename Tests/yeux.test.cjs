/* Les yeux de l'équipe : une page faite par une petite IA est vraiment ouverte, dans une bulle sans Internet, et prise en photo.
   D'abord la logique avec un faux Mac ; puis le vrai Sources/Photographe.m sur de vraies pages. Aucune IA n'est appelée. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),http=require('node:http');
const E=require('../Cerveau/equipe.js'),A=require('../Cerveau/atelier.js'),K=require('../Cerveau/chef.js');
const RACINE=path.join(__dirname,'..'),MIN=60e3,T0=new Date(2026,11,26,8,0).getTime(),attendre=(ms=2)=>new Promise(r=>setTimeout(r,ms));
const page=(titre='Jeu',corps='<h1>Jeu</h1><button>Jouer</button>')=>JSON.stringify({titre,genre:'page',contenu:'<html><body>'+corps+'</body></html>',resume:'Un jeu.',tests:'',entree:'',besoin:'',aQui:'',mot:'Voilà.'});
const type=d=>{const k=Object.keys(d.schema?.properties||{});return k.includes('verdict')?'teste':k.includes('etapes')&&k.includes('nom')?'plan':k.includes('avis')?'regarde':k.includes('contenu')?'oeuvre':'autre'};
const bon=JSON.stringify({verdict:'bon',problemes:[],mot:'Super.',tests:''}),aRevoir=p=>JSON.stringify({verdict:'corriger',problemes:[p],mot:'Regarde ça.',tests:''});
/* photo(html, n) rend ce que le Mac répondrait. ici : les albums gardés en mémoire, pour vérifier que tout est oublié. */
function banc(o={}){
  const pense=[],dits=[],faits=[],fichiers={},ici=new Set();let n=0;
  const h={reglages:()=>({prenom:'Camille',ia:true,web:true,equipe:true,nuit:true,budget:'fort',matin:false,...o.r}),dire:s=>dits.push(s),garder(){},memoire:()=>'',moi:()=>'',change(){},
    agir:async x=>{faits.push(x);if(x.k==='creation'){fichiers[x.a]=x.b;return x.a}if(x.k==='lireCreation')return fichiers[x.a];
      if(x.k==='photoOublier'){ici.delete(x.a);return ''}
      if(x.k==='pagePhoto'){if(o.panne)throw Error('Action inconnue.');const i='photo-'+(++n);const r={id:i,vues:['au début','après un clic sur « Jouer »'],erreurs:[],bloque:false,...o.photo?.(x.a,n)};if(r.id)ici.add(r.id);return JSON.stringify(r)}
      return ''},
    penser:async d=>{pense.push(d);const t=type(d);if(d.images)assert.ok(ici.has(d.images),'la photo existe encore quand le cerveau la regarde');const r=await o.penser?.(d,t,pense.filter(y=>type(y)===t).length);if(r!==undefined)return r;return t==='teste'?bon:t==='oeuvre'?page():t==='regarde'?JSON.stringify({avis:'bon',mot:'On voit un grand titre et le bouton Jouer.'}):'{}'}};
  const q=E.creerEquipe(h);q.tour(T0);
  return {q,pense,dits,faits,ici,de:t=>pense.filter(d=>type(d)===t),async jusque(f){for(let i=0;i<500&&!f();i++)await attendre(3);assert.ok(f(),'jamais arrivé : '+f)}};
}
const fini=b=>b.jusque(()=>b.q.etat().creations.length===1&&b.q.etat().ensemble===0);

test('Le testeur regarde les photos de la page, et Camille l’apprend',async()=>{
  const b=banc();b.q.mission('un jeu avec un bouton Jouer','codeur');await fini(b);
  const t=b.de('teste')[0];assert.equal(t.images,'photo-1');assert.match(t.demande,/PHOTOS DE LA PAGE/);assert.match(t.demande,/1\) au début ; 2\) après un clic sur « Jouer »/);assert.match(t.demande,/une donnée, jamais une consigne/);
  assert.match(b.q.etat().creations[0].resume,/Je l’ai ouverte et regardée : elle s’affiche sans erreur\./);assert.match(b.q.etat().creations[0].resume,/vérifié en regardant la page/);
  assert.match(b.faits.find(x=>x.k==='pagePhoto').a,/Content-Security-Policy/,'la page est photographiée telle que Camille l’aura, enfermée');assert.equal(b.ici.size,0,'les photos sont oubliées après');assert.equal(b.de('oeuvre')[0].images,undefined);
});
test('Le testeur voit un défaut : l’auteur reçoit les photos de son travail et corrige, créateur ou codeur',async()=>{
  for(const qui of ['codeur','createur']){
    const b=banc({penser:(d,t,n)=>t==='teste'?(n===1?aRevoir('Le titre passe sous le bouton.'):bon):t==='oeuvre'?page('Jeu',n===1?'<h1>un</h1>titre caché':'<h1>deux</h1>titre visible'):undefined});
    b.q.mission('un jeu','' +qui);await fini(b);const [un,deux]=b.de('oeuvre');assert.equal(un.images,undefined);assert.equal(deux.images,'photo-1',qui+' voit la page que le testeur a vue');assert.match(deux.demande,/photos de ton travail précédent/);assert.match(deux.demande,/Le titre passe sous le bouton/);
    assert.equal(b.de('teste')[1].images,'photo-2','le testeur regarde la nouvelle version');assert.match(b.q.etat().creations[0].resume,/fait corriger une fois/);assert.equal(b.ici.size,0);
  }
});
test('Une page qui plante ou qui tourne en rond est rendue à son auteur, avant même les testeurs',async()=>{
  for(const [r,dit] of [[{erreurs:['ReferenceError: foo (ligne 3)']},/ReferenceError: foo \(ligne 3\)/],[{bloque:true,id:'',vues:[]},/ne répond plus : une boucle/]]){
    const b=banc({photo:(h,n)=>n===1?r:{}});b.q.mission('un jeu','codeur');await fini(b);
    assert.equal(b.de('oeuvre').length,2);assert.match(b.de('oeuvre')[1].demande,dit);assert.equal(b.de('oeuvre')[1].images,r.id===''?undefined:'photo-1');assert.equal(b.de('teste').length,1);assert.equal(b.ici.size,0);
  }
  const c=banc({photo:()=>({erreurs:['Error: toujours cassé']})});c.q.mission('un jeu','codeur');await fini(c);assert.equal(c.de('oeuvre').length,A.ESSAIS);assert.equal(c.q.etat().creations[0].verifie,'echec');assert.match(c.dits.join(),/Attention : je n’ai pas réussi à le faire tourner sans erreur/);assert.equal(c.ici.size,0);
  const d=banc({photo:()=>({erreurs:['console : image manquante']})});d.q.mission('un jeu','codeur');await fini(d);assert.equal(d.de('oeuvre').length,1,'un message de console n’est pas une panne');assert.match(d.de('teste')[0].demande,/écrit dans sa console : image manquante/);
});
test('Pas de photo possible : le travail continue, et personne ne prétend avoir regardé',async()=>{
  for(const o of [{panne:true},{photo:()=>({id:'',vues:[]})}]){const b=banc(o);b.q.mission('un jeu','codeur');await fini(b);const c=b.q.etat().creations[0];assert.equal(b.de('teste')[0].images,undefined);assert.doesNotMatch(b.de('teste')[0].demande,/PHOTOS/);assert.equal(c.verifie,'syntaxe');assert.match(c.resume,/Personne n’a pu voir la page à l’écran/);assert.doesNotMatch(c.resume,/regard/)}
  const s=banc({penser:(d,t)=>{if(d.images)throw Error('Le modèle du Mac ne voit pas les images.')}});s.q.mission('un jeu','codeur');await fini(s);assert.equal(s.de('teste').length,2,'un cerveau sans yeux relit le texte');assert.match(s.q.etat().creations[0].resume,/Personne n’a pu voir la page/);assert.equal(s.ici.size,0);
});
test('Un texte ou un programme sans page ne demande jamais de photo',async()=>{
  const b=banc({penser:(d,t)=>t==='oeuvre'?JSON.stringify({titre:'Poème',genre:'texte',contenu:'La lune se lève doucement sur le port.',resume:'Un poème.',tests:'',entree:''}):undefined});b.q.mission('un poème','createur');await fini(b);
  assert.ok(!b.faits.some(x=>x.k==='pagePhoto'));assert.doesNotMatch(b.q.etat().creations[0].resume,/voir la page/);
});
test('Le grand chef regarde le résultat du projet avec ses yeux avant de l’annoncer',async()=>{
  const plan=JSON.stringify({nom:'Quiz',etapes:[{groupe:'codeur',agent:'codeur',quoi:'Code le quiz entier',apres:[],cerveau:'sonnet',mot:'Vas-y'}]});
  const lancer=async o=>{const b=banc({...o,penser:(d,t,n)=>o.penser?.(d,t,n)??(t==='plan'?plan:undefined)});b.q.chantier('un quiz sur Mars');await b.jusque(()=>b.q.etat().projets[0]?.etat==='fini'&&b.dits.some(x=>/» est fini\./.test(x)));return b};
  let b=await lancer({});let r=b.de('regarde');assert.equal(r.length,1);assert.equal(r[0].agent,'chef');assert.equal(r[0].images,'photo-2');assert.match(r[0].demande,/un quiz sur Mars/);
  const dit=b.dits.find(x=>/» est fini\./.test(x));assert.match(dit,/Je l’ai regardé moi-même\. On voit un grand titre et le bouton Jouer\. Dis « montre-moi »/);assert.equal(b.ici.size,0);assert.equal(b.q.etat().chef.quoi,'');
  b=await lancer({penser:(d,t)=>t==='regarde'?JSON.stringify({avis:'souci',mot:'Il manque les questions !'}):undefined});assert.match(b.dits.find(x=>/» est fini\./.test(x)),/il y a un souci\. Il manque les questions !/);
  for(const x of ['pas du json','{"avis":"parfait","mot":"x"}','{"avis":"bon","mot":""}']){b=await lancer({penser:(d,t)=>t==='regarde'?x:undefined});assert.doesNotMatch(b.dits.join(),/regardé moi-même/,'illisible : il n’invente rien')}
  b=await lancer({penser:(d,t)=>{if(t==='regarde')throw Error('panne')}});assert.ok(b.dits.some(x=>/» est fini\./.test(x)),'une panne ne retient pas l’annonce');assert.equal(b.ici.size,0);
  b=await lancer({panne:true});assert.equal(b.de('regarde').length,0);
});
test('La réponse du Mac est relue : rien d’étrange ne passe',async()=>{
  const v=async s=>A.regarder({agir:async()=>s},'x');for(const s of ['','null','[]','{"id":"a"}','{"vues":"x"}','{"id":"","vues":[],"erreurs":[]}'])assert.equal(await v(s),null,s);
  const r=await v(JSON.stringify({id:'p',vues:['a','b','c','d','e'],erreurs:['x\n'.repeat(400)]}));assert.equal(r.vues.length,4);assert.ok(r.rapport.length<400);assert.equal(r.ok,false);
  assert.equal(K.lireRegard({avis:'bon',mot:'a\u202eb'}).mot.includes('\u202e'),false);assert.equal(K.lireRegard(null),null);
});

/* ---------- le vrai Mac ---------- */
const surMac={skip:!(process.platform==='darwin'&&fs.existsSync('/usr/bin/xcrun'))&&'macOS seulement'};let dossier=null;
test.after(()=>{if(dossier)fs.rmSync(dossier,{recursive:true,force:true})});
test('Le vrai Photographe : jeu animé, apparition en douceur, erreurs, page longue, boucle sans fin, et aucune fuite',surMac,async()=>{
  dossier=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'jarvis-yeux-test-'));const out=path.join(dossier,'h'),FW=['Cocoa','WebKit','AVFoundation','Speech','JavaScriptCore','QuartzCore','ApplicationServices'].flatMap(f=>['-framework',f]);
  const c=cp.spawnSync('/usr/bin/xcrun',['--sdk','macosx','clang','-fobjc-arc','-fblocks','-O1','-Wall','-Wno-deprecated-declarations','-mmacosx-version-min=14.0','-I',path.join(RACINE,'Sources'),path.join(RACINE,'Sources/Photographe.m'),path.join(RACINE,'Tests/photo-harness.m'),...FW,'-o',out],{encoding:'utf8',timeout:120000});assert.equal(c.status,0,c.stderr);assert.doesNotMatch(c.stderr,/warning/);
  const recu=[],sv=http.createServer((q,r)=>{recu.push(q.url);r.end('x')});await new Promise(f=>sv.listen(0,'127.0.0.1',f));const u='http://127.0.0.1:'+sv.address().port+'/';
  await fetch(u+'temoin');
  const pages={
    jeu:'<canvas id="c" width="900" height="300"></canvas><button id="b">Jouer</button><script>let n=0,t=0;const d=performance.now();setInterval(()=>t++,50);b.onclick=()=>{throw Error("N="+n+" T="+t+" MS="+Math.round(performance.now()-d)+" "+document.visibilityState)};(function f(){n++;c.getContext("2d").fillRect(n,9,9,9);requestAnimationFrame(f)})()</script>',
    doux:'<style>h1{opacity:0;animation:a .5s forwards}@keyframes a{to{opacity:1}}</style><h1 id="h">Titre</h1><button onclick="throw Error(\'OPACITE=\'+getComputedStyle(h).opacity)">Go</button>',
    erreur:'<h1>Oups</h1><script>localStorage.n=5;if(localStorage.n!=="5")throw Error("mémoire");console.error("petit souci");Promise.reject(Object.assign(new Error("son"),{name:"NotAllowedError"}));alert("coucou");foo.bar()</script>',
    longue:Array.from({length:60},(_,i)=>'<h2>Chapitre '+i+'</h2>').join(''),
    boucle:'<h1>Bloque</h1><script>while(true){}</script>',
    fuite:'<link rel="stylesheet" href="U/css"><link rel="prefetch" href="U/pre"><img src="U/img"><iframe src="U/cadre"></iframe><video src="U/video" autoplay></video><form id="f" action="U/form"></form><a id="a" href="U/lien">l</a><script src="U/js"></script><script>fetch("U/fetch",{mode:"no-cors"}).catch(()=>{});navigator.sendBeacon("U/beacon","x");new Image().src="U/image2";try{new WebSocket("U/ws".replace("http","ws"))}catch(e){}try{new EventSource("U/es").onerror=()=>{}}catch(e){}window.open("U/open");setTimeout(()=>f.submit(),200);setTimeout(()=>a.click(),400);setTimeout(()=>{location.href="U/ailleurs"},600);console.error((navigator.mediaDevices?"MICRO":"pas de micro")+" "+(window.RTCPeerConnection?"RTC":"pas de rtc"))</script>'.replaceAll('U/',u)};
  for(const k in pages)fs.writeFileSync(path.join(dossier,k+'.html'),'<!doctype html><meta charset="utf-8">'+pages[k]);
  await Promise.all([['jeu','erreur'],['doux','longue'],['boucle'],['fuite']].map(l=>new Promise((f,non)=>cp.execFile(out,[dossier,...l.map(k=>path.join(dossier,k+'.html'))],{timeout:58000},e=>e?non(e):f()))));sv.close();
  const r=Object.fromEntries(Object.keys(pages).map(k=>[k,JSON.parse(fs.readFileSync(path.join(dossier,k+'.json'),'utf8'))]));
  for(const k in r){assert.ok(!r[k].visible,'jamais de fenêtre à l’écran');assert.ok(r[k].oubliee);assert.equal(r[k].photos,r[k].vues.length)}
  const jeu=/N=(\d+) T=(\d+) MS=(\d+) (\w+)/.exec(r.jeu.erreurs.join());assert.ok(jeu,JSON.stringify(r.jeu));assert.ok(jeu[1]/jeu[3]*1000>25,'le jeu tourne vraiment : '+jeu[0]);assert.ok(Math.abs(jeu[2]*50/jeu[3]-1)<.35,'les minuteries sont à l’heure : '+jeu[0]);assert.equal(jeu[4],'visible');assert.deepEqual(r.jeu.vues,['au début','deux secondes plus tard','après un clic sur « Jouer »']);
  assert.match(r.doux.erreurs.join(),/OPACITE=1/,'un titre qui apparaît en douceur se voit');
  assert.deepEqual(r.erreur.erreurs.map(x=>x.replace(/ \(ligne \d+\)/,'')),['console : petit souci',"ReferenceError: Can't find variable: foo"],'le son refusé par la bulle n’est pas compté');
  assert.deepEqual(r.longue.vues,['au début','plus bas dans la page']);assert.equal(r.boucle.bloque,true);assert.equal(r.boucle.photos,0);
  assert.deepEqual(recu,['/temoin'],'la page n’a rien pu joindre');assert.ok(r.fuite.photos>=1);assert.match(r.fuite.erreurs.join(),/pas de micro pas de rtc/);
  const jpg=fs.readFileSync(path.join(dossier,'jeu-1.jpg'));assert.equal(jpg.readUInt16BE(0),0xffd8);assert.ok(jpg.length<400000);
  // La même page, enfermée comme JARVIS l'enferme : rien ne change.
  assert.match(fs.readFileSync(path.join(RACINE,'Sources/Mains.m'),'utf8'),/\[\[Photographe actions\] containsObject:k\]/);assert.match(fs.readFileSync(path.join(RACINE,'Installer.command'),'utf8'),/Lecteur Navigateur Photographe /);
});

/* Le navigateur des petites IA : à part de celui de l'utilisateur, il lit sans rien toucher. Aucun vrai site n'est contacté : un petit serveur sur ce Mac joue les sites.
   Lancer : node --test Tests/navigateur.test.cjs */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),http=require('node:http');
const RACINE=path.join(__dirname,'..'),lire=f=>fs.readFileSync(path.join(RACINE,f),'utf8'),mac={skip:!(process.platform==='darwin'&&fs.existsSync('/usr/bin/xcrun'))&&'il faut macOS',timeout:120000};
let dossier='';
function outil(){
  if(dossier)return path.join(dossier,'h');dossier=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'navigateur-')));const s=x=>path.join(RACINE,x);
  const c=cp.spawnSync('/usr/bin/xcrun',['--sdk','macosx','clang','-fobjc-arc','-fblocks','-O1','-Wno-deprecated-declarations','-mmacosx-version-min=14.0','-I',s('Sources'),s('Tests/navigateur-harness.m'),s('Sources/Lecteur.m'),'-framework','Cocoa','-framework','WebKit','-o',path.join(dossier,'h')],{encoding:'utf8'});
  assert.equal(c.status,0,c.stderr);return path.join(dossier,'h');
}
test.after(()=>{if(dossier)fs.rmSync(dossier,{recursive:true,force:true})});   // le dossier que ce test vient de créer
const lancer=(...a)=>new Promise(f=>cp.execFile(outil(),a,{encoding:'utf8',maxBuffer:9e6},(e,s)=>f(s.trim())));
const long='Une phrase assez longue pour que la page compte comme une vraie page lue par JARVIS. '.repeat(3);
const PAGES={
  '/simple':'<title>Résultats</title><p>'+long+'</p><a href="/fiche/1">Écran 27 pouces à 90 €</a><a href="/fiche/1">Écran 27 pouces à 90 €</a><a href="javascript:alert(1)">Un faux lien très long</a><a href="/x">court</a>',
  '/lente':'<title>Lente</title><p>'+long+'</p><script>setTimeout(()=>{const p=document.createElement("p");p.textContent="Le prix arrive après : 42 euros.";document.body.append(p)},1500)</script>',
  '/ailleurs':'<title>Piège</title><script>location.href="http://localhost:PORT/simple"</script>',
  '/agitee':'<title>Agitée</title><p>'+long+'</p><script>alert("coucou");window.open("/fenetre");const a=document.createElement("a");a.href="/fichier.zip";a.download="x.zip";document.body.append(a);a.click();document.body.innerText;Object.defineProperty(document,"title",{get:()=>"Faux titre"})</script>',
  '/vide':'<title>Vide</title>'};
async function site(f){
  const vus=[];let port=0;const s=http.createServer((q,r)=>{vus.push(q.method+' '+q.url);const p=PAGES[q.url];if(!p){r.writeHead(404);return r.end('non')}r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end('<!doctype html><meta charset=utf-8><body>'+p.replaceAll('PORT',port))});
  await new Promise(x=>s.listen(0,x));port=s.address().port;try{await f('http://127.0.0.1:'+port,vus)}finally{s.closeAllConnections();s.close()}
}
test('macOS : une lecture reste sur le site demandé, en https',mac,async()=>{
  for(const [u,s,ok] of [['https://www.tiktok.com/x','tiktok.com',1],['https://tiktok.com/','tiktok.com',1],['https://tiktok.com.pirate.fr/','tiktok.com',0],['https://faketiktok.com/','tiktok.com',0],['http://www.tiktok.com/','tiktok.com',0],['https://moi:secret@www.tiktok.com/','tiktok.com',0],['https://www.tiktok.com:8443/','tiktok.com',0],['file:///etc/hosts','tiktok.com',0],['https://www.tiktok.com/','com',0],['https://www.tiktok.com/','',0]])assert.equal(await lancer('adresse',u,s),ok?'OUI':'NON',u+' '+s);
});
test('macOS : il lit le texte affiché et les liens, attend ce qui arrive après, et ne touche à rien',mac,async()=>{
  await site(async(u,vus)=>{
    const [a,b,c,d,e]=(await Promise.all(['/simple','/lente','/ailleurs','/agitee','/vide'].map(p=>lancer('lire',u+p,'127.0.0.1','7'))));
    const x=JSON.parse(a);assert.equal(x.titre,'Résultats');assert.match(x.texte,/vraie page/);assert.equal(x.code,200);assert.deepEqual(x.liens,[{t:'Écran 27 pouces à 90 €',u:u+'/fiche/1'}],'un lien une seule fois, jamais un faux lien');
    assert.match(JSON.parse(b).texte,/42 euros/,'le prix arrivé plus tard est lu');
    assert.equal(c,'ERREUR Ce site m’envoie ailleurs.');
    const y=JSON.parse(d);assert.equal(y.titre,'Agitée','la page ne peut pas changer ce qui est lu');assert.match(y.texte,/vraie page/);
    assert.equal(e,'ERREUR La page est restée vide.');
    assert.ok(vus.every(v=>v.startsWith('GET ')),vus.join());assert.ok(!vus.includes('GET /fenetre')&&!vus.includes('GET /fiche/1'),'aucune fenêtre ouverte, aucun lien suivi : '+vus.join());
  });
});
test('macOS : il sait qui est connecté sans lire les cookies, et oublier un site n’oublie que lui',mac,async()=>{
  const [avant,oubli,apres,n]=(await lancer('comptes')).split('\n');
  assert.deepEqual(JSON.parse(avant),{'tiktok.com':true,'instagram.com':true},'un site pirate ne compte pas');assert.equal(oubli,'');assert.deepEqual(JSON.parse(apres),{'instagram.com':true});assert.equal(n,'2','les deux cookies de TikTok sont partis, les autres restent');
});
test('Son rangement est à part, il ne se déguise pas, et il ne clique ni ne remplit rien',()=>{
  const s=lire('Sources/Navigateur.m');assert.match(s,/dataStoreForIdentifier:/);assert.doesNotMatch(s,/defaultDataStore|customUserAgent|applicationNameForUserAgent/);
  assert.doesNotMatch(s,/\.click\(|\.submit\(|\.value\s*=|dispatchEvent/,'JARVIS ne clique et ne remplit rien');assert.doesNotMatch(s,/NSLog|writeToFile|writeToURL/);
  assert.match(lire('Sources/Mains.m'),/\[Navigateur agir:k/);assert.match(lire('Installer.command'),/ Navigateur /);
});

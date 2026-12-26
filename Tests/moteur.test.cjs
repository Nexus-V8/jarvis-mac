/* Le même moteur que l'application. Dans JARVIS, le cerveau tourne dans JavaScriptCore tout seul : pas de page web, pas de Node. Des outils comme
   « URL », « setTimeout » ou « console » n'y existent pas. Le 26 décembre 2026, le Chercheur se servait de « URL » : tous les tests passaient, et dans
   la vraie application il refusait toutes les pages. Ici les fichiers sont chargés dans l'ordre de Sources/main.m, sans aucun de ces outils :
   une fois dans un moteur vide de Node (partout), une fois dans le vrai JavaScriptCore de macOS. */
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process');
const RACINE=path.join(__dirname,'..'),L=require('../Cerveau/lien.js');
const JSC='/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc';
const fichiers=()=>/for\(NSString \*f in @\[((?:@"[a-z]+",?)+)\]\)/.exec(fs.readFileSync(path.join(RACINE,'Sources/main.m'),'utf8'))[1].match(/[a-z]+/g);
const code=()=>fichiers().map(f=>fs.readFileSync(path.join(RACINE,'Cerveau',f+'.js'),'utf8')).join('\n;\n');
/* Ce que le moteur de l'application n'a pas. Le petit outil « jsc » en ajoute quelques-uns : on les retire. */
const NU="for(const n of ['URL','URLSearchParams','setTimeout','clearTimeout','setInterval','console','structuredClone','queueMicrotask','TextEncoder','TextDecoder','atob','btoa','fetch','crypto','performance','require','module','process','Buffer','document','window'])delete globalThis[n];\n";
const SCENE=`
var sortie='',faits=[],dits=[];
var PAGE='<html><head><title>Lune</title></head><body><main><p>La Lune est à environ 384 400 kilomètres de la Terre en moyenne, selon les mesures au laser.</p><p>'+'Une page simple qui explique la Lune aux débutants avec des mots faciles. '.repeat(6)+'</p></main></body></html>';
var hote={reglages:()=>({prenom:'Camille',ia:true,web:true,equipe:true,budget:'normal'}),dire:s=>dits.push(s),garder(){},memoire:()=>'',moi:()=>'',
  agir:async x=>{faits.push(x);if(x.k==='pageLire')return JSON.stringify({url:x.a,code:200,type:'text/html',html:PAGE,tronque:false});return x.k==='creation'?x.a:''},
  penser:async d=>{const p=d.schema.properties;return JSON.stringify(p.pages?{questions:['q'],pages:[{url:'https://science.nasa.gov/moon/facts/',pourquoi:'x'},{url:'https://fr.wikipedia.org/wiki/Lune#Distance',pourquoi:'x'},{url:'https://127.0.0.1/x',pourquoi:'x'}]}
    :{titre:'La Lune',resume:'Elle est loin.',points:[{titre:'Distance',texte:'384 400 km.',preuves:[1,2].map(n=>({n,citation:'La Lune est à environ 384 400 kilomètres de la Terre'})),desaccord:''}],manque:[]})}};
var equipe=Equipe.creerEquipe(hote);equipe.tour(1798000000000);equipe.mission('cherche la distance de la Lune','chercheur');
var fin=()=>JSON.stringify({pages:faits.filter(x=>x.k==='pageLire').map(x=>x.a),creation:faits.filter(x=>x.k==='creation').map(x=>x.a),dits,
  arnaque:Courrier.signaux({de:'Léa <lea@x.fr>',sujet:'a',texte:'Clique https://paypal.com@10.0.0.1/a ou http://0x7f.1/ ou https://bit.ly/x'})});
`;
const verifier=(r,ou)=>{
  assert.deepEqual(r.pages,['https://science.nasa.gov/moon/facts/','https://fr.wikipedia.org/wiki/Lune'],ou+' : le Chercheur ouvre les bonnes pages');
  assert.deepEqual(r.creation,['La Lune.html'],ou+' : son compte rendu est livré');assert.match(r.dits.join(),/1 point est confirmé par plusieurs sites/);
  assert.deepEqual(r.arnaque,{forts:['un lien a une adresse trompeuse','un lien mène vers une adresse en chiffres'],faibles:['un lien raccourci cache sa destination'],identifiants:false,pression:false},ou+' : les liens piégés des mails sont vus');
};

test('Dans un moteur sans aucun outil de navigateur ni de Node, le Chercheur lit ses pages et le Facteur voit les liens piégés',async()=>{
  const c=vm.createContext({});vm.runInContext(NU+code()+SCENE,c);assert.equal(vm.runInContext('typeof URL+typeof setTimeout+typeof require',c),'undefinedundefinedundefined');
  for(let i=0;i<40;i++)await new Promise(r=>setImmediate(r));
  verifier(JSON.parse(vm.runInContext('fin()',c)),'moteur vide');
});
test('La même chose dans le vrai JavaScriptCore de macOS',{skip:!fs.existsSync(JSC)&&'macOS seulement'},()=>{
  const d=fs.mkdtempSync(path.join(os.tmpdir(),'jarvis-moteur-')),f=path.join(d,'tout.js');
  try{fs.writeFileSync(f,NU+code()+SCENE+'drainMicrotasks();print("@@"+typeof URL+typeof setTimeout+"@@"+fin());');
    const r=cp.spawnSync(JSC,[f],{encoding:'utf8',timeout:20000}),m=/@@(\w+)@@(.*)/.exec(r.stdout||'');
    assert.ok(m,'jsc : '+r.stdout+r.stderr);assert.equal(m[1],'undefinedundefined');verifier(JSON.parse(m[2]),'JavaScriptCore')}finally{fs.rmSync(d,{recursive:true,force:true})}
});
test('Aucun fichier du cerveau ne se sert d’un outil que l’application n’a pas',()=>{
  const l=fichiers();assert.equal(l[0],'lien');assert.deepEqual([...l].sort(),fs.readdirSync(path.join(RACINE,'Cerveau')).filter(f=>f.endsWith('.js')).map(f=>f.slice(0,-3)).sort(),'chaque fichier du cerveau est chargé par l’application');
  const installe=fs.readFileSync(path.join(RACINE,'Installer.command'),'utf8');for(const f of l)assert.match(installe,new RegExp('Cerveau/\\{[^}]*\\b'+f+'\\b[^}]*\\}\\.js'),f+'.js est vérifié à l’installation');
  for(const f of l){const s=fs.readFileSync(path.join(RACINE,'Cerveau',f+'.js'),'utf8');assert.doesNotMatch(s,/\bnew (?:URL|URLSearchParams|TextEncoder|TextDecoder|AbortController|Blob)\b|\b(?:setTimeout|setInterval|clearTimeout|structuredClone|queueMicrotask|atob|btoa)\s*\(/,f+'.js')}
});
test('Découper une adresse donne la même chose qu’un vrai navigateur',()=>{
  for(const u of ['https://fr.wikipedia.org/wiki/Robot#Histoire','https://A.fr/x?y=1','https://a.fr','https://a.fr?x=1','https://a.fr:443/z','http://a.fr:80/z','https://a.fr:8443/z','https://u:p@a.fr/z','https://a.fr/caf%C3%A9','https://a.fr/café?q=été','https://a.fr/a(b)_c,d;e','https://a.fr/x?u=https://b.fr/y@z','https://www.bbc.co.uk/news/','https://b.fr\\@a.fr/x','https://%61.fr/x','https://a.fr@b.fr@c.fr/','https://ａ.fr/','https://a.fr/x?','https:\\\\a.fr\\b']){
    const v=new URL(u),x=L.lire(u);assert.ok(x,u);
    assert.deepEqual([x.protocole+':',x.hote,x.port,x.chemin,x.recherche,!!x.identite],[v.protocol,v.hostname,v.port,v.pathname,v.search,!!(v.username||v.password)],u);
  }
  assert.equal(L.lire('https://a.fr/100%').chemin,'/100%25','un « % » tout seul est rendu lisible');
  for(const u of ['','a.fr','//a.fr/x','https://','https:///','https://a b.fr/','https://%zz.fr/','mailto:a@b.fr',null,undefined,{}])assert.equal(L.lire(u),null,String(u));
  for(const h of ['10.0.0.1','2130706433','0x7f.1','127.1','[::1]','10.0.0.1.'])assert.ok(L.chiffree(h),h);
  for(const h of ['a.fr','1and1.fr','4.fr','0x.org','x1'])assert.ok(!L.chiffree(h),h);
});

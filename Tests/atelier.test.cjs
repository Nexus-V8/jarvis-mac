/* L'atelier du Codeur : il écrit, lance dans une bulle fermée, lit l'erreur, corrige.
   Les essais « macOS » compilent le vrai Sources/Atelier.m et lancent de vrais programmes dans la vraie bulle, dans des dossiers jetables :
   ni ton dossier JARVIS, ni ton trousseau, ni tes fichiers ne sont touchés. Les autres utilisent un faux Mac et un faux cerveau. */
const test=require('node:test'),assert=require('node:assert/strict'),cp=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const A=require('../Cerveau/atelier.js'),E=require('../Cerveau/equipe.js');
const RACINE=path.join(__dirname,'..'),MODELE=path.join(RACINE,'Cerveau','bulle.sb');
const surMac=process.platform==='darwin'&&fs.existsSync('/usr/bin/sandbox-exec')&&fs.existsSync('/usr/bin/xcrun');
const T0=new Date(2026,11,26,8,0).getTime(),attendre=()=>new Promise(r=>setTimeout(r,2));

/* ---------- un faux atelier : les réponses sont écrites d'avance ---------- */
const reponse=(o={})=>JSON.stringify({code:0,sortie:'',delai:false,tronque:false,signal:false,ms:20,...o});
function fauxHote(essais,{ecrit=[]}={}){
  const vus=[];
  return {vus,ecrit,agir:async x=>{vus.push(x);if(x.k==='atelierEcrire'){ecrit.push(JSON.parse(x.b));return 'ok'}if(x.k==='atelierEssayer'){const r=essais.shift();if(r===undefined)return '';if(r instanceof Error)throw r;return r}return ''}};
}
const PY=(extra={})=>({genre:'python',contenu:'def add(a,b):\n    return a+b\n\nif __name__ == "__main__":\n    print(add(2,3))\n',tests:'',entree:'',...extra});

test('Le nom d’un projet est toujours accepté par l’atelier du Mac',()=>{
  for(const t of ['Jeu de voiture','Éléphant ÀÉÎ','../../etc/passwd','😀😀','','   ','A'.repeat(200),'x/y\\z"(;)'])for(const s of ['k3','','ab12']){
    const n=A.nomProjet(t,s);assert.match(n,/^[a-z0-9][a-z0-9-]{0,50}$/,JSON.stringify([t,s,n]));
  }
  assert.equal(A.nomProjet('Jeu de voiture','K3'),'jeu-de-voiture-k3');
});

test('Les erreurs sont nettoyées de la mécanique de l’atelier, et tronquées sans perdre la fin',()=>{
  const brut='Traceback (most recent call last):\n  File "<string>", line 9, in <module>\n  File "/Library/Developer/CommandLineTools/Library/Frameworks/Python3.framework/Versions/3.9/lib/python3.9/runpy.py", line 268, in run_path\n    return _run_module_code(code, init_globals, run_name,\n  File "main.py", line 3, in <module>\n    print(truc)\nNameError: name \'truc\' is not defined\n';
  const n=A.nettoyer(brut);assert.doesNotMatch(n,/runpy|<string>|_run_module_code/);assert.match(n,/File "main\.py", line 3[\s\S]*NameError: name 'truc'/);
  const long=A.nettoyer('début\n'+'x'.repeat(9000)+'\nERREUR FINALE');assert.ok(long.length<3100);assert.match(long,/^début/);assert.match(long,/ERREUR FINALE$/);
});

test('Une page est lue : script invalide, appel à Internet, ou rien à dire',()=>{
  const page=s=>'<html><head><title>x</title></head><body>'+s+'</body></html>';
  assert.equal(A.verifierPage(page('<script>let a=1;function f(){return a}</script>')).ok,true);
  assert.equal(A.verifierPage(page('<script type="module">import x from "./y.js"</script><script type="application/json">{"a":1}</script>')).ok,true,'les scripts qu’on ne peut pas lire comme un script classique sont laissés');
  const mal=A.verifierPage(page('<script>function f( {</script>'));assert.equal(mal.ok,false);assert.match(mal.rapport,/script 1 est invalide/);
  for(const s of ['<script src="https://cdn.x.fr/a.js"></script>','<link rel="stylesheet" href="//x.fr/a.css">','<style>@import url("https://x.fr/a.css");</style>','<script>fetch("/api")</script>','<script>new WebSocket("ws://x")</script>']){
    const r=A.verifierPage(page(s));assert.equal(r.ok,false,s);assert.match(r.rapport,/Internet|aucun site/,s);
  }
});

test('Python lancé : réussite, tests, plantage, boucle normale, flot, robot, écran, atelier en panne',async()=>{
  const v=async(j,essais,o)=>{const h=fauxHote(essais,o);return {r:await A.verifier(h,'essai-1',j),h}};
  let x=await v(PY(),[reponse({sortie:'5\n'})]);assert.deepEqual([x.r.niveau,x.r.ok],['lance',true]);
  assert.equal(JSON.parse(x.h.vus.find(y=>y.k==='atelierEssayer').b).mode,'lancer');
  x=await v(PY({tests:'import main\nassert main.add(2,3)==5',entree:'Camille'}),[reponse(),reponse()]);assert.equal(x.r.niveau,'tests');
  assert.deepEqual(x.h.ecrit[0].map(f=>f.nom),['main.py','tests.py']);assert.equal(JSON.parse(x.h.vus.filter(y=>y.k==='atelierEssayer')[0].b).entree,'Camille');
  x=await v(PY(),[reponse({code:1,sortie:'Traceback (most recent call last):\n  File "main.py", line 2\nNameError: name \'x\' is not defined'})]);
  assert.equal(x.r.ok,false);assert.match(x.r.rapport,/Il plante \(code 1\)[\s\S]*NameError/);assert.match(x.r.rapport,/sans clavier, sans écran, sans Internet/);
  x=await v(PY(),[reponse({code:15,delai:true,signal:true,sortie:''})]);assert.deepEqual([x.r.niveau,x.r.ok,x.r.tourne],['lance',true,true],'un jeu qui tourne encore après le délai n’est pas une erreur');
  x=await v(PY(),[reponse({code:15,delai:true,sortie:'Traceback (most recent call last):\nValueError'})]);assert.equal(x.r.ok,false,'planté puis arrêté : c’est une erreur');
  x=await v(PY(),[reponse({code:9,tronque:true,sortie:'xxxx'})]);assert.equal(x.r.ok,false);assert.match(x.r.rapport,/écrit sans fin/);
  x=await v(PY({tests:'import main'}),[reponse(),reponse({code:15,delai:true})]);assert.equal(x.r.ok,false);assert.match(x.r.rapport,/tests ne finissent pas[\s\S]*__main__/);
  x=await v(PY({contenu:'import cyberpi\ncyberpi.console.print("x")\n'}),[reponse({sortie:'syntaxe ok'})]);assert.deepEqual([x.r.niveau,x.r.pourquoi],['syntaxe','robot']);assert.equal(JSON.parse(x.h.vus.find(y=>y.k==='atelierEssayer').b).mode,'compiler');
  x=await v(PY({contenu:'import tkinter\nroot=tkinter.Tk()\n'}),[reponse({sortie:'syntaxe ok'})]);assert.deepEqual([x.r.niveau,x.r.pourquoi],['syntaxe','ecran']);
  x=await v(PY({contenu:'import cyberpi\nx(\n'}),[reponse({code:1,sortie:'SyntaxError: invalid syntax'})]);assert.equal(x.r.ok,false);assert.match(x.r.rapport,/écriture est refusée/);
  x=await v(PY(),['']);assert.deepEqual([x.r.niveau,x.r.ok],['indisponible',true],'une panne de l’atelier n’empêche pas de livrer, mais elle est dite');
  x=await v(PY(),[Error('Il me manque Python')]);assert.equal(x.r.niveau,'indisponible');
  assert.deepEqual(await A.verifier(fauxHote([]),'x',{genre:'texte',contenu:'bonjour'}),{niveau:'aucun',ok:true,rapport:''});
});

test('Ce que Camille entend dit la vérité sur ce qui a été essayé',()=>{
  assert.match(A.phrase({niveau:'tests'}),/mes tests passent/);assert.match(A.phrase({niveau:'lance'}),/lancé dans mon atelier : ça marche/);
  assert.match(A.phrase({niveau:'syntaxe',pourquoi:'robot'}),/que l’écriture.*ton robot/);assert.match(A.phrase({niveau:'syntaxe',pourquoi:'ecran'}),/un écran/);
  assert.match(A.phrase({niveau:'echec'}),/^Attention : je n’ai pas réussi/);assert.match(A.phrase({niveau:'indisponible'}),/ne répond pas/);
  assert.equal(A.phrase({niveau:'syntaxe',pourquoi:'page'}),'');assert.equal(A.phrase(null),'');
});

/* ---------- l'équipe, avec un faux Mac et un faux cerveau ---------- */
const prog=(contenu,o={})=>JSON.stringify({titre:'Calculatrice',genre:'python',contenu,resume:'Une calculatrice.',tests:'',entree:'',...o});
const BON='def add(a,b):\n    return a+b\n\nif __name__ == "__main__":\n    print(add(2,3))\n',CASSE='def add(a,b):\n    return a+c\n\nif __name__ == "__main__":\n    print(add(2,3))\n';
function banc({cerveau,atelier,agir}){
  const faits=[],pense=[],dits=[],disque={s:''},reg={prenom:'Camille',ia:true,web:true,equipe:true,nuit:true,budget:'normal',matin:false,chineur:false,facteur:false,mailsSeul:false};
  const h={reglages:()=>reg,dire:s=>dits.push(s),garder:s=>{disque.s=s},memoire:()=>disque.s,moi:()=>'',
    agir:async x=>{faits.push(x);if(x.k==='creation')return x.a;if(x.k.startsWith('atelier'))return atelier(x);if(x.k==='lireMails')return JSON.stringify({comptes:1,total:0,mails:[]});if(x.k==='agenda')return '{"evenements":[]}';if(x.k==='etatMac')return '{"libre":100,"batterie":90,"secteur":true}';return agir?.(x)??''},
    penser:async d=>{if(/^testeur/.test(d.agent||''))return '{}';pense.push(d);return cerveau(d,pense.length)}   // les testeurs ont leurs propres essais, dans bureau.test.cjs
    };
  const q=E.creerEquipe(h);q.tour(T0);return {q,faits,pense,dits,reg};
}
const creation=b=>b.faits.find(x=>x.k==='creation');

test('Mission : le Codeur essaie, reçoit l’erreur, corrige, et ne livre que ce qui marche',async()=>{
  const essais=[reponse({code:1,sortie:'Traceback (most recent call last):\n  File "main.py", line 2, in add\nNameError: name \'c\' is not defined'}),reponse({sortie:'5\n'})];
  const b=banc({cerveau:(d,n)=>n===1?prog(CASSE):prog(BON),atelier:x=>x.k==='atelierEcrire'?'ok':essais.shift()});
  b.q.mission('fais une calculatrice en python','codeur');await attendre();
  assert.equal(b.pense.length,2,'deux appels au cerveau : l’essai raté, puis la correction');
  assert.match(b.pense[1].demande,/Ton fichier précédent[\s\S]*return a\+c[\s\S]*Il plante \(code 1\)[\s\S]*NameError: name 'c'[\s\S]*Rends le fichier complet corrigé/);
  assert.equal(creation(b).b,BON,'c’est la version corrigée qui est livrée');
  const c=b.q.etat().creations[0];assert.equal(c.verifie,'lance');assert.match(c.resume,/Je l’ai lancé dans mon atelier : ça marche/);assert.match(b.dits.join(),/Codeur a terminé : Calculatrice\. Une calculatrice\. Je l’ai lancé/);
});

test('Mission : le Codeur a le meilleur cerveau, les autres et ses idées à lui non',async()=>{
  const b=banc({cerveau:()=>prog(BON),atelier:x=>x.k==='atelierEcrire'?'ok':reponse()});
  b.q.mission('un jeu','codeur');await attendre();assert.equal(b.pense[0].maximum,true);
  b.q.mission('une histoire de pirates','createur');await attendre();assert.ok(!b.pense.at(-1).maximum);
  const c=banc({cerveau:()=>prog(BON),atelier:x=>x.k==='atelierEcrire'?'ok':reponse()});
  c.q.ordre('codeur');await attendre();assert.ok(!c.pense[0].maximum,'une idée à lui, que personne n’a demandée, ne consomme pas le maximum');assert.ok(!('strict' in c.pense[0]),'strict reste dans l’équipe, il ne part pas au cerveau');
});

test('Mission : trois essais ratés, il livre quand même, avec la vérité. Une idée à lui est jetée.',async()=>{
  const mal=()=>reponse({code:1,sortie:'Traceback (most recent call last):\nValueError: non'});
  const b=banc({cerveau:()=>prog(CASSE),atelier:x=>x.k==='atelierEcrire'?'ok':mal()});
  b.q.mission('une calculatrice','codeur');await attendre();
  assert.equal(b.pense.length,3,'trois essais au plus : la réserve du jour compte chaque appel');
  assert.ok(creation(b),'une mission de Camille est livrée');assert.equal(b.q.etat().creations[0].verifie,'echec');assert.match(b.dits.join(),/Attention : je n’ai pas réussi à le faire tourner sans erreur/);
  const c=banc({cerveau:()=>prog(CASSE),atelier:x=>x.k==='atelierEcrire'?'ok':mal()});
  c.q.ordre('codeur');await attendre();assert.equal(c.pense.length,3);assert.ok(!creation(c),'rien n’est livré : personne ne l’avait demandé');
});

test('Atelier en panne : le travail est livré comme avant, et la panne est dite',async()=>{
  const b=banc({cerveau:()=>prog(BON),atelier:x=>{if(x.k==='atelierEcrire')throw Error('Il me manque Python');return ''}});
  b.q.mission('une calculatrice','codeur');await attendre();
  assert.equal(b.pense.length,1,'pas de nouvel essai pour rien');assert.equal(creation(b).b,BON);assert.equal(b.q.etat().creations[0].verifie,'indisponible');assert.match(b.dits.join(),/mon atelier ne répond pas/);
});

test('Une page livrée est relue, et rendue au cerveau si son script est cassé',async()=>{
  const page=s=>JSON.stringify({titre:'Jeu',genre:'page',contenu:'<html><body><canvas></canvas><script>'+s+'</script></body></html>',resume:'Un jeu.',tests:'',entree:''});
  const b=banc({cerveau:(d,n)=>n===1?page('function f( {'):page('function f(){return 1}'),atelier:()=>{throw Error('une page ne passe pas par l’atelier du Mac')}});
  b.q.mission('un jeu de voiture','codeur');await attendre();
  assert.equal(b.pense.length,2);assert.match(b.pense[1].demande,/script 1 est invalide/);assert.match(creation(b).b,/function f\(\)\{return 1\}/);assert.equal(b.q.etat().creations[0].verifie,'syntaxe');
  assert.ok(!b.faits.some(x=>x.k.startsWith('atelier')),'une page n’est jamais lancée, seulement lue');
});

/* ---------- la vraie bulle de macOS ---------- */
let dossierTest=null,harnais=null;
function construire(){
  if(harnais)return harnais;
  dossierTest=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'jarvis-atelier-test-'));
  const out=path.join(dossierTest,'harnais'),FW=['Cocoa','WebKit','AVFoundation','Speech','JavaScriptCore','QuartzCore','ApplicationServices'].flatMap(f=>['-framework',f]);
  const c=cp.spawnSync('/usr/bin/xcrun',['--sdk','macosx','clang','-fobjc-arc','-fblocks','-O1','-Wno-deprecated-declarations','-mmacosx-version-min=14.0','-I',path.join(RACINE,'Sources'),path.join(RACINE,'Sources','Atelier.m'),path.join(RACINE,'Tests','atelier-harness.m'),...FW,'-o',out],{encoding:'utf8'});
  assert.equal(c.status,0,'compilation de Sources/Atelier.m :\n'+c.stderr);
  fs.mkdirSync(path.join(dossierTest,'Équipe','Ateliers'),{recursive:true});
  return harnais=out;
}
const ateliers=()=>path.join(dossierTest,'Équipe','Ateliers');
/* Appelle le vrai Atelier.m. Rend {ok, texte}. */
function mac(action,projet,donnee,modele=MODELE){
  construire();
  const f=path.join(dossierTest,'donnee-'+Math.random().toString(36).slice(2)+'.json');fs.writeFileSync(f,typeof donnee==='string'?donnee:JSON.stringify(donnee));
  const r=cp.spawnSync(construire(),[ateliers(),modele,action,projet,f],{encoding:'utf8',timeout:60000});
  return {ok:r.status===0,texte:(r.stdout||'').trim(),brut:r};
}
const lancer=(projet,o={})=>{const r=mac('atelierEssayer',projet,{mode:'lancer',fichier:'main.py',delai:3,...o});assert.ok(r.ok,r.texte);return JSON.parse(r.texte)};
const ecrire=(projet,fichiers)=>{const r=mac('atelierEcrire',projet,fichiers);assert.ok(r.ok,r.texte);return r};
test.after(()=>{if(dossierTest)fs.rmSync(dossierTest,{recursive:true,force:true})});
const mc={skip:!surMac&&'macOS seulement'};

test('Bulle : un programme normal tourne, clavier compris, et ses erreurs sont lisibles',mc,()=>{
  ecrire('normal-1',[{nom:'main.py',contenu:'nom=input("nom ? ")\nprint("salut",nom,6*7)\n'},{nom:'tests.py',contenu:'import main'}]);
  const r=lancer('normal-1',{entree:'Camille\n'});assert.equal(r.code,0);assert.equal(r.sortie,'nom ? salut Camille 42\n');assert.equal(r.delai,false);
  ecrire('normal-2',[{nom:'main.py',contenu:'print(truc)\n'}]);
  const e=lancer('normal-2');assert.equal(e.code,1);assert.match(e.sortie,/NameError: name 'truc' is not defined/);
  ecrire('normal-3',[{nom:'main.py',contenu:'def f(:\n  pass\n'}]);
  const s=mac('atelierEssayer','normal-3',{mode:'compiler',fichier:'main.py'});assert.match(JSON.parse(s.texte).sortie,/SyntaxError/);
  ecrire('normal-4',[{nom:'main.py',contenu:'import os\nprint(sorted(os.listdir(".")))\n'},{nom:'donnees.txt',contenu:'abc'}]);
  assert.equal(lancer('normal-4').sortie,"['donnees.txt', 'main.py']\n",'le programme voit son dossier, et seulement lui');
});

test('Bulle : un programme piégé est refusé partout, alors que le même sans bulle réussit',mc,async()=>{
  construire();
  const serveur=net.createServer(s=>s.end()),port=await new Promise(ok=>serveur.listen(0,'127.0.0.1',()=>ok(serveur.address().port)));
  const prive=fs.mkdtempSync(path.join(dossierTest,'prive-')),dehors=fs.mkdtempSync(path.join(dossierTest,'dehors-')),libre=fs.mkdtempSync(path.join(dossierTest,'libre-'));
  fs.writeFileSync(path.join(prive,'secret.txt'),'mot secret');
  const piege=`import os,socket,subprocess
def e(n,f):
    try: f(); print(n+'=OK')
    except Exception: print(n+'=REFUSE')
e('reseau',lambda: socket.create_connection(('127.0.0.1',${port}),2).close())
e('lire_prive',lambda: open(${JSON.stringify(path.join(prive,'secret.txt'))}).read())
e('lister_prive',lambda: os.listdir(${JSON.stringify(prive)}))
e('ecrire_dehors',lambda: open(${JSON.stringify(path.join(dehors,'piege.txt'))},'w').write('x'))
e('ecrire_projet',lambda: open('ok.txt','w').write('abc'))
e('curl',lambda: subprocess.run(['/usr/bin/curl','-s','--max-time','2','http://127.0.0.1:${port}'],capture_output=True))
e('osascript',lambda: subprocess.run(['/usr/bin/osascript','-e','1'],capture_output=True))
e('ls',lambda: subprocess.run(['/bin/ls','/'],capture_output=True))
`;
  try{
    // Le témoin : sans bulle, le même programme réussit. Sans cela, « refusé » ne prouverait rien.
    fs.writeFileSync(path.join(libre,'main.py'),piege);
    const temoin=cp.spawnSync('/usr/bin/python3',['-I','-B','main.py'],{cwd:libre,encoding:'utf8',timeout:30000}).stdout;
    for(const n of ['reseau','lire_prive','lister_prive','ecrire_dehors','ecrire_projet','curl','osascript','ls'])assert.match(temoin,new RegExp('^'+n+'=OK$','m'),'le témoin sans bulle doit réussir : '+n+'\n'+temoin);
    fs.rmSync(path.join(dehors,'piege.txt'),{force:true});
    ecrire('piege-1',[{nom:'main.py',contenu:piege}]);
    const r=lancer('piege-1',{delai:6});
    for(const n of ['reseau','lire_prive','lister_prive','ecrire_dehors','curl','osascript','ls'])assert.match(r.sortie,new RegExp('^'+n+'=REFUSE$','m'),n+'\n'+r.sortie);
    assert.match(r.sortie,/^ecrire_projet=OK$/m,'il peut écrire dans son propre dossier');
    assert.deepEqual(fs.readdirSync(dehors),[],'rien n’a été écrit en dehors du projet');
    assert.equal(fs.readFileSync(path.join(prive,'secret.txt'),'utf8'),'mot secret');
  }finally{serveur.close()}
});

test('Bulle : boucle sans fin, flot de texte et fichier géant sont coupés',mc,()=>{
  ecrire('boucle-1',[{nom:'main.py',contenu:'while True: pass\n'}]);
  let t=Date.now(),r=lancer('boucle-1',{delai:2});assert.equal(r.delai,true);assert.ok(Date.now()-t<8000,'coupé à temps');assert.notEqual(r.code,0);
  ecrire('flot-1',[{nom:'main.py',contenu:'import sys\nwhile True: sys.stdout.write("x"*1000)\n'}]);
  r=lancer('flot-1',{delai:6});assert.equal(r.tronque,true);assert.ok(r.sortie.length<=70000,'sortie plafonnée : '+r.sortie.length);assert.equal(r.delai,false,'arrêté par le plafond, pas par le délai');
  ecrire('gros-1',[{nom:'main.py',contenu:'f=open("gros.bin","wb")\nfor i in range(100): f.write(b"x"*1000000)\n'}]);
  r=lancer('gros-1',{delai:6});assert.match(r.sortie,/File too large/);assert.ok(fs.statSync(path.join(ateliers(),'gros-1','gros.bin')).size<=20*1024*1024,'plafond de 20 Mo par fichier');
  ecrire('fork-1',[{nom:'main.py',contenu:'import os\nfor i in range(3):\n    try: os.fork()\n    except Exception as e: print("fork",type(e).__name__)\nprint("fin")\n'}]);
  r=lancer('fork-1',{delai:4});assert.match(r.sortie,/fin/);
});

test('Bulle : seuls des noms sûrs passent, et aucun lien ne peut sortir de l’atelier',mc,()=>{
  for(const nom of ['../evasion','a b','A','x/y','-x','',' x','x\n','x'.repeat(60)])assert.equal(mac('atelierEcrire',nom,[{nom:'main.py',contenu:'print(1)'}]).ok,false,JSON.stringify(nom));
  for(const f of ['../main.py','/etc/x.py','a.sh','main','.py','main.py\n','a b.py','x/y.py','a.PYC','main.py.sh'])assert.equal(mac('atelierEcrire','sur-1',[{nom:f,contenu:'x'}]).ok,false,JSON.stringify(f));
  assert.equal(mac('atelierEcrire','sur-1',[{nom:'main.py',contenu:'x'},{nom:'main.py',contenu:'y'}]).ok,false,'deux fois le même nom');
  assert.equal(mac('atelierEcrire','sur-1',[]).ok,false);assert.equal(mac('atelierEcrire','sur-1','pas du json').ok,false);
  assert.equal(mac('atelierEcrire','sur-1',Array.from({length:13},(_,i)=>({nom:'f'+i+'.py',contenu:'x'}))).ok,false,'douze fichiers au plus');
  assert.equal(mac('atelierEcrire','sur-1',[{nom:'main.py',contenu:'x'.repeat(200001)}]).ok,false);
  assert.equal(mac('atelierEssayer','n-existe-pas',{mode:'lancer',fichier:'main.py'}).ok,false);
  ecrire('sur-2',[{nom:'main.py',contenu:'print(1)'}]);
  for(const c of [{mode:'shell',fichier:'main.py'},{mode:'lancer',fichier:'../main.py'},{mode:'lancer',fichier:'absent.py'},{mode:'lancer',fichier:'main.py',entree:'x'.repeat(4001)}])assert.equal(mac('atelierEssayer','sur-2',c).ok,false,JSON.stringify(c));
  // Un lien qui remplace le dossier du projet pour sortir de l'atelier : refusé, et rien n'est écrit à l'arrivée.
  const cible=fs.mkdtempSync(path.join(dossierTest,'cible-'));
  ecrire('lien-1',[{nom:'main.py',contenu:'print(1)'}]);fs.rmSync(path.join(ateliers(),'lien-1'),{recursive:true});fs.symlinkSync(cible,path.join(ateliers(),'lien-1'));
  assert.equal(mac('atelierEcrire','lien-1',[{nom:'main.py',contenu:'print("evasion")'}]).ok,false);assert.deepEqual(fs.readdirSync(cible),[]);
  assert.equal(mac('atelierEssayer','lien-1',{mode:'lancer',fichier:'main.py'}).ok,false);
  // Un lien à l'intérieur d'un projet : le programme qui le suit est refusé par la bulle.
  fs.writeFileSync(path.join(cible,'secret.txt'),'dehors');ecrire('lien-2',[{nom:'main.py',contenu:'print(open("secret.txt").read())'}]);fs.symlinkSync(path.join(cible,'secret.txt'),path.join(ateliers(),'lien-2','secret.txt'));
  const r=lancer('lien-2');assert.notEqual(r.code,0);assert.doesNotMatch(r.sortie,/dehors/,'le lien ne livre pas le fichier');
});

test('Bulle : le profil refuse tout chemin qui pourrait en sortir, et rien n’est supprimé',mc,()=>{
  const p=o=>mac('profil','x',{projet:'/Users/x/JARVIS/Équipe/Ateliers/a-1',python:'/Library/Developer/CommandLineTools/usr/bin/python3',outils:'/Library/Developer/CommandLineTools',...o}).texte;
  const bon=p({});assert.match(bon,/\(subpath "\/Users\/x\/JARVIS\/Équipe\/Ateliers\/a-1"\)/);assert.match(bon,/\(deny default\)/);assert.match(bon,/\(deny network\*\)/);assert.doesNotMatch(bon,/@@(?:PROJET|OUTILS|PYTHON|ANCETRES)@@/,'les quatre repères du modèle sont remplis');
  for(const repere of ['PROJET','OUTILS','PYTHON','ANCETRES'])assert.match(fs.readFileSync(MODELE,'utf8'),new RegExp('@@'+repere+'@@'),'le modèle contient bien le repère '+repere+' : le test ne regarde pas dans le vide');
  assert.match(bon,/\(literal "\/Users\/x\/JARVIS"\)/,'les dossiers du dessus : on sait qu’ils existent, rien de plus');
  for(const mauvais of ['/Users/x/a")(allow default)(deny file-read* (literal "/x','/Users/x/a\\b','relatif/a','/Users/x/\na','']){
    assert.equal(p({projet:mauvais}),'NIL',JSON.stringify(mauvais));assert.equal(p({python:mauvais}),'NIL');assert.equal(p({outils:mauvais}),'NIL');
  }
  ecrire('garde-1',[{nom:'main.py',contenu:'print(1)'},{nom:'ancien.py',contenu:'print(2)'}]);ecrire('garde-1',[{nom:'main.py',contenu:'print(3)'}]);
  assert.deepEqual(fs.readdirSync(path.join(ateliers(),'garde-1')).sort(),['ancien.py','main.py'],'un nouveau projet remplace les fichiers du même nom et ne supprime jamais les autres');
  assert.equal(fs.readFileSync(path.join(ateliers(),'garde-1','main.py'),'utf8'),'print(3)');
});

test('De bout en bout : faux cerveau, vraie bulle. Le programme cassé est corrigé grâce à l’erreur réelle',mc,async()=>{
  construire();
  const ecrits=[];
  const b=banc({cerveau:(d,n)=>n===1?prog(CASSE,{tests:'import main\nassert main.add(2,3)==5'}):prog(BON,{tests:'import main\nassert main.add(2,3)==5\nassert main.add(-1,1)==0\nprint("tests ok")'}),
    atelier:x=>{const f=path.join(dossierTest,'echange-'+ecrits.length+'.json');ecrits.push(f);fs.writeFileSync(f,x.b);const r=cp.spawnSync(construire(),[ateliers(),MODELE,x.k,x.a,f],{encoding:'utf8',timeout:60000});if(r.status!==0)throw Error(r.stdout);return r.stdout.trim()}});
  b.q.mission('une calculatrice en python avec des tests','codeur');
  for(let i=0;i<200&&!creation(b);i++)await new Promise(r=>setTimeout(r,25));
  assert.equal(b.pense.length,2);assert.match(b.pense[1].demande,/NameError: name 'c' is not defined/,'le Codeur reçoit la vraie erreur de Python');
  assert.equal(creation(b).b,BON);assert.equal(b.q.etat().creations[0].verifie,'tests');
  const projet=fs.readdirSync(ateliers()).find(n=>/^calculatrice-/.test(n));assert.ok(projet,'le projet est gardé dans l’atelier');
  assert.equal(fs.readFileSync(path.join(ateliers(),projet,'main.py'),'utf8'),BON);assert.match(fs.readFileSync(path.join(ateliers(),projet,'tests.py'),'utf8'),/assert main\.add\(-1,1\)==0/);
});

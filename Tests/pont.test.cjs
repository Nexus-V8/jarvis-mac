/* Charge les deux scripts comme le fait l’application, avec le vrai code de liaison de main.m. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const lire=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
test('Liaison application, oreille et cerveau',async()=>{
  const faits=[],c=vm.createContext({hoteReglages:()=>({ia:false,ha:false,appareils:[]}),hoteMontrer(){},hoteEquipe:()=>({}),hoteTravailler(){},hoteDire(){},hoteCarnet:()=>'',hoteCarnetGarder(){},hoteChange(){},hoteMemoire:()=>'',hoteGarder(){},hoteReflechir(){},hoteDelai(){},hoteAgir:(d,ok)=>{faits.push(d);setImmediate(()=>ok('Fait.'))},hotePenser(){}});
  // La liste des scripts vient de main.m : un oubli là-bas casserait ce test. Et l’installeur les copie tous.
  const m=lire('Sources/main.m'),l=[...m.match(/in @\[(@"lien",@"prenom"[^\]]*)\]/)[1].matchAll(/@"([a-z]+)"/g)].map(x=>x[1]);
  assert.deepEqual([...l].sort(),fs.readdirSync(path.join(__dirname,'../Cerveau')).filter(f=>f.endsWith('.js')).map(f=>f.slice(0,-3)).sort());for(const f of l)assert.match(lire('Installer.command').match(/Cerveau\/\{([^}]*)\}/)[1],new RegExp('\\b'+f+'\\b'));
  for(const f of l)vm.runInContext(lire('Cerveau/'+f+'.js'),c);
  const bloc=m.slice(m.indexOf('evaluateScript:@"const promesse'),m.indexOf('self.moteur=self.js[@"moteur"]'));
  vm.runInContext([...bloc.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map(x=>x[1]).join(''),c);
  c.tour.entendre('Jarvis ouvre Safari',false,0);const [e]=c.tour.tic(2000);
  const r=await new Promise(f=>c.demander(e.texte,false,f));
  assert.equal(faits[0].k,'ouvrir');assert.equal(faits[0].a,'Safari');assert.equal(r.dire,'Fait.');
});
test('Chaque action du cerveau existe côté Mac',()=>{
  const m=lire('Sources/Mains.m')+lire('Sources/Intendant.m')+lire('Sources/Messagerie.m')+lire('Sources/Videaste.m')+lire('Sources/Imprimante.m')+lire('Sources/Sante.m'),C=lire('Cerveau/cerveau.js');
  const ks=[...C.slice(C.indexOf('const K={'),C.indexOf('const HORS_MODELE')).matchAll(/(\w+):\[/g)].map(x=>x[1]).filter(k=>!['matin','affaires','affaire','chiner','heure','date','installer','partir','mission','chantier','arreterProjet','compteur','sondage','bureau','confier','soir','codeMail','oral','prenoms','prenom','relooker','equipeFacon','equipeBilan','equipeOuvrir','reponseMail','agenda','ecouter','retenir','oublierNote','oublierTout','mails','messages','message','ranger','rangerStop','coder','aider','faire','video','videoRefaire','impression','robot','sante','web'].includes(k));
  for(const k of [...ks,'projet','saisirCode','element','attendre','ouvrirFichier','present','fiche','boutique','poser','page','magasin','mblock','lireMessages','filMessages','repertoire','envoyerMessage','accesMessages','annonces','mailsRecents','ouvrirMail','telephone','petitEtat','petitModele','videoSource','videoLire','videoOublier','imprimanteLire','santeLire'])assert.ok(m.includes('@"'+k+'"'),k);
  for(const t of require('../Cerveau/cerveau.js').TOUCHES)assert.ok(m.includes('@"'+t+'"'),t);
  for(const s of require('../Cerveau/cerveau.js').SITES)assert.ok(m.includes('@"'+s+'":@"https'),s);
});
test('Identifiants uniques et réglages connus du Mac',()=>{
  const h=lire('Interface/index.html'),j=lire('Interface/reglages.js')+lire('Interface/bureau.js'),r=lire('Sources/Reglages.m'),ids=[...h.matchAll(/\sid="([^"]+)"/g)].map(x=>x[1]);
  assert.equal(ids.length,new Set(ids).size);
  for(const x of j.matchAll(/\$\('([^']+)'\)/g))assert.ok(ids.includes(x[1]),x[1]);
  for(const x of h.matchAll(/data-cle="([^"]+)"/g))assert.ok(r.includes('@"'+x[1]+'"'),x[1]);
  const m=lire('Sources/main.m');for(const x of j.matchAll(/appeler\('(\w+)'/g))assert.ok(m.includes('isEqual:@"'+x[1]+'"')||m.includes('@"'+x[1]+'":@"'),x[1]);
  assert.ok(m.includes('invokeMethod:@"oral"'));for(const f of ['oral','accueil','patience','flux','pret','consigne'])assert.equal(typeof require('../Cerveau/cerveau.js')[f],'function');
  for(const x of h.matchAll(/data-ouvrir="([^"]+)"/g))assert.ok(m.includes('@"'+x[1]+'":@"'),x[1]);
});
test('Chaque geste de l’arrière-plan existe côté Mac',()=>{const m=lire('Sources/Intendant.m'),v=lire('Cerveau/veille.js');for(const x of v.matchAll(/k:'(\w+)'/g))assert.ok(m.includes('@"'+x[1]+'"'),x[1]);assert.doesNotMatch(m,/trash|\.delete\(/i);assert.equal(m.split('.send(').length,2);assert.equal(m.split('mail(ENVOI').length,2);const e=lire('Cerveau/equipe.js');assert.equal(e.split('envoyerMail').length,3);assert.doesNotMatch(v+lire('Cerveau/cerveau.js'),/envoyerMail/)});
test('Le script de lecture des mails tourne, du plus récent au plus ancien',()=>{const m=lire('Sources/Intendant.m'),i=m.indexOf('LIRE=@'),code=[...m.slice(i,m.indexOf(';\n',i)).matchAll(/"((?:[^"\\]|\\.)*)"/g)].map(x=>x[1]).join('');
  const l=[1,2,3].map(id=>({id,d:id*1000})),q=l.map(x=>({sender:()=>'a@b.c',subject:()=>'s'+x.id,flagIndex:()=>-1,content:()=>'é'.repeat(900)}));q.id=()=>l.map(x=>x.id);q.dateReceived=()=>l.map(x=>new Date(x.d));
  const lancer=M=>JSON.parse(vm.runInNewContext(code+';run(["2"])',{Application:()=>M}));const r=lancer({accounts:[1],inbox:{messages:{whose:()=>q}}});assert.deepEqual(r.mails.map(x=>x.id),[3,2]);assert.equal(r.mails[0].sujet,'s3');assert.equal(r.total,3);assert.equal(r.mails[0].texte.length,700);assert.deepEqual(lancer({accounts:[]}),{comptes:0})});
test('Fermer des onglets : d’abord par site, sinon par titre, dans tous les navigateurs ouverts',()=>{const m=lire('Sources/Mains.m'),i=m.indexOf('ONGLETS=@'),code=[...m.slice(i,m.indexOf('}";',i)+2).matchAll(/"((?:[^"\\]|\\.)*)"/g)].map(x=>JSON.parse('"'+x[1]+'"')).join('');
  const go=mot=>{const f=[],o=(url,t)=>({url:()=>url,title:()=>t,name:()=>t,close(){f.push(t)}}),A={'Google Chrome':{running:()=>true,windows:()=>[{tabs:()=>[o('https://www.youtube.com/a','Vidéo'),o('https://mail.google.com/','Boîte'),o('https://x.fr','Recette YouTube')]}]},Safari:{running:()=>false,windows(){throw 1}}};const n=vm.runInNewContext(code+';run([mot])',{mot,Application:n=>{if(!A[n])throw 1;return A[n]}});return [n,...f]};
  assert.deepEqual(go('YouTube'),['1','Vidéo']);assert.deepEqual(go('recette'),['1','Recette YouTube']);assert.deepEqual(go('zz'),['0']);assert.deepEqual(go('é'),['0'])});
test('Le script d’envoi : adresse du mail d’origine, texte exact, un seul envoi',()=>{const m=lire('Sources/Intendant.m'),i=m.indexOf('ENVOI=@'),code=[...m.slice(i,m.indexOf('}";',i)+2).matchAll(/"((?:[^"\\]|\\.)*)"/g)].map(x=>JSON.parse('"'+x[1]+'"')).join('');
  const go=(de,sujet)=>{const a=[],p=[];let n=0;const M={inbox:{messages:{whose:q=>{assert.equal(q.id,7);return [{replyTo:()=>'',sender:()=>de,subject:()=>sujet}]}}},OutgoingMessage:x=>({...x,toRecipients:{push:r=>a.push(r.address)},send(){n++;return true}}),Recipient:x=>x,outgoingMessages:{push:o=>p.push(o)}};vm.runInNewContext(code+';run(["7","Bonjour"])',{Application:()=>M});return [a,p[0].subject,p[0].content,n]};
  assert.deepEqual(JSON.parse(JSON.stringify(go('Léa <lea@x.fr>','Jeudi'))),[['lea@x.fr'],'Re: Jeudi','Bonjour\n',1]);assert.equal(go('lea@x.fr','RE: Jeudi')[1],'RE: Jeudi');assert.throws(()=>go('a@b.c, d@e.f','x'))});
test('Envoi d’un message : un seul endroit l’exécute dans le cerveau, un seul dans l’équipe, toujours après un oui',()=>{
  const c=lire('Cerveau/cerveau.js'),e=lire('Cerveau/equipe.js'),g=lire('Cerveau/messagerie.js');assert.equal(c.split('envoyerMessage').length,2);assert.equal(e.split('envoyerMessage').length,2);assert.doesNotMatch(g,/envoyerMessage/);
  assert.match(c,/if\(\(oui1\|\|envoie\)&&!non1&&f\.split\(' '\)\.length<=6\)\{const s=await hote\.agir\(\{k:'envoyerMessage'/);assert.match(e,/if\(oui\)await hote\.agir\(x\.cible\?\{k:'envoyerMessage'/);
  const m=lire('Sources/Messagerie.m');assert.doesNotMatch(m,/OPEN_READWRITE|UPDATE |DELETE |INSERT /);assert.match(lire('Sources/Boites.c'),/SQLITE_OPEN_READONLY/);assert.doesNotMatch(lire('Sources/Boites.c'),/READWRITE|UPDATE |DELETE |INSERT /)});
test('Installateur : chaque fichier compilé existe et est vérifié',()=>{
  const i=lire('Installer.command');for(const f of ['Echo.c','Echo.h','Boites.c','Boites.h','Messagerie.m','Speex/LICENSE-speexdsp.txt',...['mdf','preprocess','filterbank','fftwrap','smallft','resample'].map(x=>'Speex/'+x+'.c')])assert.ok(fs.existsSync(path.join(__dirname,'../Sources',f)),f);
  for(const f of fs.readdirSync(path.join(__dirname,'../Sources')).filter(x=>x.endsWith('.m')))assert.ok(new RegExp('sources=\\([^)]*\\b'+f.slice(0,-2)+'\\b').test(i),f);
  for(const f of fs.readdirSync(path.join(__dirname,'../Cerveau')).filter(x=>x.endsWith('.js'))){assert.ok(i.includes(f.slice(0,-3)),f);assert.ok(lire('Sources/main.m').includes('@"'+f.slice(0,-3)+'"'),f)}
  assert.match(i,/-lsqlite3/);assert.match(i,/-framework Contacts/)});
test('Alertes Leboncoin : seulement le vrai expéditeur, seulement lues',()=>{const m=lire('Sources/Intendant.m'),i=m.indexOf('ANNONCES=@'),code=[...m.slice(i,m.indexOf('}";',i)+2).matchAll(/"((?:[^"\\]|\\.)*)"/g)].map(x=>JSON.parse('"'+x[1]+'"')).join('');
  const de=['leboncoin <no-reply@leboncoin.fr>','no.reply@mail.leboncoin.fr','leboncoin <aide@leboncoin-paiement.com>','leboncoin.fr <x@arnaque.ru>','<a@leboncoin.fr.evil.com>'],q=de.map((x,i)=>({subject:()=>'s'+i,content:()=>'PS4 80 €'}));q.id=()=>de.map((_,i)=>i+1);q.sender=()=>de;
  const r=JSON.parse(vm.runInNewContext(code+';run([])',{Application:()=>({accounts:[1],inbox:{messages:{whose:()=>q}}})}));assert.deepEqual(r.annonces.map(x=>x.id),[1,2]);assert.doesNotMatch(code,/delete|\.send\(|readStatus/)});
test('Relais ChatGPT : aucun outil, aucune recherche, rien gardé',()=>{const e=lire('Sources/Esprit.m');for(const x of ['--ephemeral','--ignore-user-config','read-only','shell_tool','unified_exec','code_mode_host','apps','plugins','computer_use','--no-subagents'])assert.ok(e.includes('@"'+x+'"'),x);assert.match(e,/@"--web-search",@"disabled"/);assert.match(e,/@"code_mode_host"/);assert.doesNotMatch(e,/dangerously|danger-full/)});

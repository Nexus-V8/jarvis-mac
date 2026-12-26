/* Les images d'une publication, de bout en bout : la page que l'équipe prépare, puis le vrai Mac (Mains, Photographe, Intendant) qui l'enregistre en PNG.
   Aucune IA n'est appelée, rien ne s'ouvre à l'écran, et tout se passe dans un faux dossier personnel. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),util=require('node:util');
const E=require('../Cerveau/equipe.js'),O=require('../Cerveau/outils.js'),RACINE=path.join(__dirname,'..'),lire=f=>fs.readFileSync(path.join(RACINE,f),'utf8');
const T0=new Date(2026,11,26,8,0).getTime(),attendre=(ms=2)=>new Promise(r=>setTimeout(r,ms)),lancer=util.promisify(cp.execFile);
const surMac={skip:!(process.platform==='darwin'&&fs.existsSync('/usr/bin/xcrun'))&&'macOS seulement'};let dossier=null;
test.after(()=>{if(dossier)fs.rmSync(dossier,{recursive:true,force:true})});
/* Quatre coins de couleur et un centre bleu : si l'image est décalée, coupée ou rétrécie, un coin change. Le tout dans des boîtes faites pour gêner. */
const coin=(s,c)=>'<i style="position:absolute;'+s+';width:40px;height:40px;background:'+c+'"></i>';
const visuel=(nom,format,plus='')=>'<section data-visuel="'+nom+'" data-format="'+format+'" style="background:#00f;'+plus+'">'+coin('left:0;top:0','#f00')+coin('right:0;top:0','#0f0')+coin('left:0;bottom:0','#ff0')+coin('right:0;bottom:0','#fff')+'<h2>Titre</h2></section>';
const PAGE='<!doctype html><html><head><meta charset="utf-8"><style>body{padding:60px;background:#123}main{display:flex;gap:30px;transform:scale(.9);padding:44px}h2{margin:200px}.cache{opacity:1}/*'+' texte pour dépasser 1500 lettres'.repeat(60)+'*/</style></head><body><h1>Publications</h1><main><div>'+visuel('portrait','portrait','margin:80px')+visuel('carré','carre','transform:rotate(4deg)')+'</div></main>'+visuel('histoire','vertical')+visuel('large','paysage','display:flex')+'<div data-texte="Instagram">Bonjour</div></body></html>';
async function publier(agir){
  const faits=[],h={reglages:()=>({prenom:'Camille',ia:true,web:true,equipe:true,nuit:true,budget:'fort',matin:false}),dire(){},garder(){},memoire:()=>'',moi:()=>'',change(){},
    agir:async x=>{faits.push(x);return agir(x)},
    penser:async d=>{const k=Object.keys(d.schema?.properties||{});return k.includes('verdict')?JSON.stringify({verdict:'bon',problemes:[],mot:'Super.',tests:''}):k.includes('contenu')?JSON.stringify({titre:'Mon robot',genre:'page',contenu:PAGE,resume:'Quatre images.',tests:'',entree:'',besoin:'',aQui:'',mot:'Voilà.'}):'{}'}};
  const q=E.creerEquipe(h);q.tour(T0);q.mission('des posts pour mon robot','reseau');for(let i=0;i<600&&!q.etat().creations.length;i++)await attendre(3);return {q,faits,c:q.etat().creations[0]};
}
const faux=x=>x.k==='pagePhoto'?JSON.stringify({id:'photo-1',vues:['au début'],erreurs:[],bloque:false}):x.k==='pageImages'?JSON.stringify({id:'photo-2',images:[{nom:'portrait'},{nom:'../x'}],erreurs:[],bloque:false}):x.k==='creation'||x.k==='creationImage'?x.a:'';
test('Une publication donne ses images en PNG, et rien n’est publié',async()=>{
  const {q,faits,c}=await publier(faux);assert.ok(c,'la publication est livrée');assert.equal(c.images.length,2);assert.match(c.resume,/2 images sont prêtes en PNG\. Rien n’est publié : c’est toi qui postes\./);
  for(const f of c.images)assert.match(f,/^[\p{L}\d][\p{L}\d _-]*\.png$/u);assert.equal(faits.filter(x=>x.k==='photoOublier'&&x.a==='photo-2').length,1,'les images sont oubliées de la mémoire');
  for(const x of faits)assert.ok(!['envoyerMessage','envoyerMail','message','messages','ouvrirMail','canvaOuvrir','montrerCreation','web','page','magasin'].includes(x.k),x.k);
  faits.length=0;await q.images(c.id);assert.deepEqual(faits.map(x=>[x.k,x.a]),[['montrerCreation',c.images.join('\n')]]);
  faits.length=0;await q.canva(c.id);assert.deepEqual(faits.map(x=>[x.k,x.a]),[['montrerCreation',c.images.join('\n')],['canvaOuvrir','']]);
  q.groupe('reseaux',JSON.stringify({outil:['canva',false]}));faits.length=0;await assert.rejects(q.canva(c.id),/coupé/);assert.equal(faits.length,0,'bouton coupé : rien ne s’ouvre');
});
test('Le vrai Mac : chaque image à sa taille exacte, une grosse page passe, et les mauvais noms sont refusés',surMac,async()=>{
  const {faits}=await publier(faux),page=faits.find(x=>x.k==='pageImages').a;assert.ok(page.length>1500,'une page plus longue qu’une phrase');assert.equal(page.split('id="jarvis-post"').length,3);
  dossier=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'jarvis-images-test-'));const maison=path.join(dossier,'maison'),equipe=path.join(maison,'JARVIS/Équipe'),out=path.join(dossier,'h');fs.mkdirSync(maison);fs.writeFileSync(path.join(dossier,'p.html'),page);
  // Toute l'application, sauf son démarrage, compilée comme l'installeur le fait.
  const i=lire('Installer.command'),noms=i.match(/^sources=\((.*)\)/m)[1].split(' ').filter(x=>x!=='main'),FW=[...new Set(i.match(/-framework \w+/g))].flatMap(x=>x.split(' ')),sdk=['--sdk','macosx','clang','-mmacosx-version-min=14.0','-O0','-w'];
  const l=[...noms.map(n=>['Sources/'+n+'.m','-fobjc-arc','-fblocks']),...['Detecteur','VoixIA','Boites','Film','Reseau'].map(n=>['Sources/'+n+'.c']),['Sources/Echo.c','-ISources/Speex'],...['mdf','preprocess','filterbank','fftwrap','smallft','resample'].map(n=>['Sources/Speex/'+n+'.c','-DHAVE_CONFIG_H','-ISources/Speex']),['Tests/images-harness.m','-fobjc-arc','-fblocks','-ISources']];
  const objets=l.map((x,n)=>path.join(dossier,n+'.o')),file=l.map((x,n)=>n);await Promise.all([1,2,3,4].map(async()=>{for(let n;(n=file.shift())!==undefined;)await lancer('/usr/bin/xcrun',[...sdk,...l[n].slice(1),'-c',l[n][0],'-o',objets[n]],{cwd:RACINE,timeout:60000})}));
  await lancer('/usr/bin/xcrun',[...sdk,...objets,'-lsqlite3',...FW,'-o',out],{timeout:60000});
  const {stdout}=await lancer(out,[path.join(dossier,'p.html'),equipe],{timeout:58000,env:{...process.env,HOME:maison,CFFIXED_USER_HOME:maison}}),r=JSON.parse(stdout);
  assert.equal(r.photo[1],'','les yeux s’ouvrent aussi sur une grosse page : '+r.photo[1]);assert.ok(JSON.parse(r.photo[0]).vues.length>=1);
  const im=JSON.parse(r.images[0]);assert.deepEqual(im.images.map(x=>[x.nom,x.largeur,x.hauteur]),[['portrait',1080,1350],['carré',1080,1080],['histoire',1080,1920],['large',1920,1080]]);
  assert.deepEqual(r.points.slice(0,4).map(x=>[x.l,x.h]),[[1080,1350],[1080,1080],[1080,1920],[1920,1080]]);
  for(const x of r.points)assert.deepEqual(x.coins,['R--','-V-','RV-','RVB','--B'],JSON.stringify(r.points));
  assert.deepEqual(r.fichiers.map(x=>x[0].normalize('NFC')),['portrait','carré','histoire','large'].map(x=>'Essai '+x+'.png').concat(['portrait','carré','histoire','large'].map(x=>'Essai '+x+' 2.png')),'jamais par-dessus une image déjà là');
  for(const x of r.refus){assert.equal(x[0],'');assert.equal(x[1],'Cette image n’existe plus.')}assert.notEqual(r.texte[1],'','un texte ne se déguise pas en image');
  assert.equal(fs.readdirSync(equipe).length,8);assert.equal(fs.existsSync(path.join(maison,'JARVIS/dehors.png')),false);
  assert.deepEqual(r.ouvert.map(x=>x.normalize('NFC')),['Finder Essai portrait.png','https://www.canva.com/'],'une seule adresse, toujours la même');assert.equal(r.rien[1],'Ces images n’existent plus.');
  assert.equal(r.long[1],'C’est trop long.');assert.equal(r.enorme[1],'C’est trop long.');assert.equal(r.oubliee,1);assert.ok(!r.visible,'jamais de fenêtre à l’écran');
});

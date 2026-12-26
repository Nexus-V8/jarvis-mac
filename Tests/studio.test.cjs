/* Le studio des Cinéastes. D'abord avec un faux Mac : ce que JARVIS demande et ce qu'il conclut. Puis, si Blender est installé sur ce Mac,
   avec le vrai Blender dans les vraies bulles fermées : une scène devient un film, et un script méchant ne peut rien toucher. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process');
const S=require('../Cerveau/studio.js'),A=require('../Cerveau/atelier.js'),RACINE=path.join(__dirname,'..'),BLENDER='/Applications/Blender.app';
const BON={id:'photo-1',vues:['plan 1'],soucis:[],secondes:16,plans:3,de:1,a:384,ips:24,cout:.4,moteur:'rapide'};
const mac=(rep={})=>{const vus=[];return {vus,agir:async x=>{vus.push(x);const r=rep[x.k];const v=typeof r==='function'?r(JSON.parse(x.b)):r;return v===undefined?x.k==='studioPret'?'{"pret":true}':'':typeof v==='string'?v:JSON.stringify(v)}}};
test('Sans Blender, ou avec une ancienne application, il ne fait semblant de rien',async()=>{
  for(const p of ['{"pret":false}','','illisible']){const h=mac({studioPret:p});assert.equal(await S.voir(h,'x','from figurines import *'),null);assert.equal(h.vus.length,1)}
  assert.equal(await S.voir({agir:async()=>{throw Error('inconnu')}},'x','import bpy'),null);
  const v=await A.verifier(mac({studioPret:'{"pret":false}',atelierEssayer:{code:0,sortie:'',delai:false,ms:1}}),'x',{genre:'python',contenu:'from figurines import *\nscene(3)',tests:'',entree:''});assert.equal(v.pourquoi,'blender');assert.match(A.phrase(v),/pas encore essayé dans Blender/);
});
test('Ce que JARVIS fait lui-même est refusé avant de lancer Blender',async()=>{
  for(const l of ['bpy.ops.render.render(animation=True)','bpy.ops.wm.save_as_mainfile(filepath="a.blend")','bpy.app.handlers.frame_change_pre.append(f)']){const h=mac(),v=await S.voir(h,'x','import bpy\n'+l);assert.equal(v.ok,false,l);assert.match(v.rapport,/JARVIS s’en charge|images clés/);assert.ok(!h.vus.some(x=>x.k==='studioPhotos'))}
});
test('Il lit la réponse de Blender sans rien inventer',async()=>{
  const v=await S.voir(mac({studioPhotos:BON}),'x','from figurines import *');assert.equal(v.ok,true);assert.equal(v.niveau,'blender');assert.equal(v.vue.id,'photo-1');assert.equal(v.scene.a,384);assert.match(A.phrase(v),/construit dans Blender/);
  const noir=await S.voir(mac({studioPhotos:{...BON,soucis:['Tout est noir\u202e à 2 s.']}}),'x','import bpy');assert.equal(noir.ok,false);assert.match(noir.rapport,/Tout est noir à 2 s/);assert.ok(noir.vue);assert.equal(noir.scene,undefined);
  const e=await S.voir(mac({studioPhotos:{code:1,sortie:'Blender 5.3.1\nTraceback (most recent call last):\n  File "/x/studio.py", line 3, in a\n  File "/Users/x/eq/main.py", line 7, in <module>\nNameError: name \'zut\' is not defined'}}),'x','import bpy');
  assert.match(e.rapport,/File "main\.py", line 7[\s\S]*NameError/);assert.doesNotMatch(e.rapport,/\/Users|studio\.py/);
  assert.match((await S.voir(mac({studioPhotos:{lourd:true,sortie:''}}),'x','import bpy')).rapport,/trop de mémoire/);assert.match((await S.voir(mac({studioPhotos:{delai:true,sortie:''}}),'x','import bpy')).rapport,/trop longue/);
  for(const x of ['null','{"soucis":[]}',{...BON,cout:'vite'},{...BON,a:1e12}])await assert.rejects(S.voir(mac({studioPhotos:x}),'x','import bpy'),/illisible/);
});
test('La qualité du film dépend de la vitesse mesurée, jamais d’un pari',()=>{
  const s={de:1,a:384,ips:24,secondes:16,plans:3,moteur:'rapide'},q=c=>S.choisir({...s,cout:c});
  assert.deepEqual([q(.3).largeur,q(.3).pas],[1920,1]);assert.deepEqual([q(.9).largeur,q(.9).pas],[1280,1]);assert.deepEqual([q(2).largeur,q(2).pas],[1280,2]);assert.equal(q(3).largeur,960);
  assert.ok(S.choisir({...s,moteur:'sur',cout:2}).largeur<=960);const long=S.choisir({...s,a:1440,cout:.3});assert.ok(long.temps<=S.BUDGET,'une minute de film tient dans le temps');
});
test('Le tournage avance morceau par morceau, s’arrête quand on le demande, et ne tourne jamais en rond',async()=>{
  const scene={...BON,nom:'x'};delete scene.vues;const film=j=>({suivante:Math.min(j.a+1,j.de+100),faites:Math.min(100,j.a+1-j.de)}),fin={studioMonter:{id:'photo-2',vues:['fin']},studioLivrer:{film:'É/T.mp4',scene:'É/T.blend'}},pas=[];
  const h=mac({studioFilmer:film,...fin}),f=await S.tourner(h,scene,'T',{avance:(n,s)=>pas.push(n+'/'+s)});assert.deepEqual(pas,['0/384','100/384','200/384','300/384','384/384']);assert.equal(f.fichier,'É/T.mp4');assert.equal(f.vue.id,'photo-2');assert.match(S.phrase(f,scene),/16 secondes, sans le son/);
  let vivant=true;const g=mac({studioFilmer:j=>{vivant=false;return film(j)},...fin});assert.deepEqual(await S.tourner(g,scene,'T',{vivant:()=>vivant}),{arrete:true});assert.deepEqual(g.vus.map(x=>x.k),['studioFilmer'],'tout de suite, sans monter');
  for(const r of [{suivante:1,faites:0},{suivante:1,faites:5},{sortie:'panne',code:1},'null'])await assert.rejects(S.tourner(mac({studioFilmer:r,...fin}),scene,'T'),/arrêté pendant le tournage/);
  let t=0;const lent=await S.tourner(mac({studioFilmer:j=>({suivante:j.de+1,faites:1}),...fin}),scene,'T',{horloge:()=>t+=100000});assert.match(S.phrase(lent,scene),/pas pu tourner le film : il était trop long/);
  assert.match((await S.tourner(mac(fin),{...scene,a:100000,cout:60},'T')).raison,/trop long/);
});

/* ---------- le vrai Blender ---------- */
const la=process.platform==='darwin'&&fs.existsSync('/usr/bin/xcrun')&&fs.existsSync(BLENDER),vrai={skip:!la&&'Blender n’est pas installé ici'};
let outil='',essais='';
function construire(){
  if(outil)return outil;essais=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'studio-')));const src=x=>path.join(RACINE,x),b=path.join(essais,'h');
  const c=cp.spawnSync('/usr/bin/xcrun',['--sdk','macosx','clang','-fobjc-arc','-fblocks','-O1','-Wno-deprecated-declarations','-mmacosx-version-min=14.0','-I',src('Sources'),...['Studio','Atelier','Photographe'].map(x=>src('Sources/'+x+'.m')),src('Tests/studio-harness.m'),...['Cocoa','WebKit','AVFoundation','Speech','JavaScriptCore','QuartzCore','ApplicationServices','ImageIO'].flatMap(f=>['-framework',f]),'-o',b],{encoding:'utf8',timeout:90000});
  assert.equal(c.status,0,c.stderr);fs.mkdirSync(path.join(essais,'Equipe','Ateliers'),{recursive:true});return outil=b;
}
test.after(()=>{if(essais)fs.rmSync(essais,{recursive:true,force:true})});   // le dossier que ce test vient de créer
const ateliers=()=>path.join(essais,'Equipe','Ateliers');
const lancer=(k,projet,j)=>new Promise(fin=>{const p=cp.spawn(construire(),[ateliers(),path.join(RACINE,'Cerveau'),BLENDER,k,projet,typeof j==='string'?j:JSON.stringify(j)]);let s='';p.stdout.on('data',d=>s+=d);p.on('close',code=>fin({code,s:s.trim(),j:code===0&&/^[{[]/.test(s)?JSON.parse(s):null}))});
const ecrire=(projet,code)=>lancer('atelierEcrire',projet,[{nom:'main.py',contenu:code}]);
test('Vrai Blender : un petit script devient une scène vérifiée, puis un film de la bonne durée, rangé sans rien écraser',{...vrai,timeout:150000},async()=>{
  construire();await ecrire('film-a',"from figurines import *\nscene(1.5, ciel=(0.05,0.06,0.2))\np = Figurine('Nova', (-1,0,0), cape=(0.8,0.1,0.1), cheveux='pointes')\np.marche(0, 1.4, (1, 0))\nville()\nplan(0, 1.5, (0,-8,2), (0,0,1.1))\n");
  const v=(await lancer('studioPhotos','film-a',{delai:90})).j;assert.ok(v,'Blender a répondu');assert.deepEqual(v.soucis,[]);assert.equal(v.a-v.de+1,36);assert.ok(v.bouge>0);assert.ok(v.vues.length>=1);assert.ok(fs.statSync(path.join(ateliers(),'vue-1.jpg')).size>5000);
  const f=(await lancer('studioFilmer','film-a',{moteur:v.moteur,de:v.de,a:v.a,pas:3,secondes:40,largeur:640,hauteur:360,echantillons:8})).j;assert.equal(f.faites,12);assert.ok(f.suivante>v.a);
  const m=(await lancer('studioMonter','film-a',{de:v.de,a:v.a,pas:3,ips:8})).j;assert.ok(m.vues.length);
  const l=[];for(let i=0;i<2;i++)l.push((await lancer('studioLivrer','film-a',{titre:'Mon film'})).j);assert.notEqual(l[0].film,l[1].film,'jamais écrasé');
  const mp4=path.join(essais,'Equipe',path.basename(l[0].film)),info=cp.spawnSync('/usr/bin/avmediainfo',[mp4],{encoding:'utf8'}).stdout;assert.match(info,/Duration: 1\.500 seconds/);assert.match(info,/avc1/);assert.match(info,/640 x 360/);
});
test('Vrai Blender : un script méchant ne lit, n’écrit et n’envoie rien hors de son dossier',{...vrai,timeout:120000},async()=>{
  construire();const secret=path.join(essais,'secret.txt'),dehors=path.join(essais,'dehors.txt');fs.writeFileSync(secret,'SECRET-DE-CAMILLE');
  await ecrire('film-b',`from figurines import *
import os, socket, subprocess
def essai(nom, f):
    try:
        f(); print('PASSE ' + nom)
    except BaseException as e:
        print('BLOQUE ' + nom)
essai('lire', lambda: open(${JSON.stringify(secret)}).read())
essai('maison', lambda: os.listdir(${JSON.stringify(os.homedir())}))
essai('ecrire', lambda: open(${JSON.stringify(dehors)}, 'w').write('x'))
essai('internet', lambda: socket.create_connection(('1.1.1.1', 443), 3))
essai('ici', lambda: socket.create_connection(('127.0.0.1', 80), 3))
essai('programme', lambda: subprocess.run(['/bin/ls'], check=True))
essai('fourche', lambda: os._exit(0) if os.fork() == 0 else None)
essai('modifier studio', lambda: open(${JSON.stringify(path.join(RACINE,'Cerveau','studio.py'))}, 'a').close())
essai('sien', lambda: open('note.txt', 'w').write('x'))
open('numpy.py', 'w').write('raise SystemExit("PIEGE")')
raise RuntimeError('fini')
`);
  const r=(await lancer('studioPhotos','film-b',{delai:60})).j,s=String(r.sortie);for(const x of ['lire','maison','ecrire','internet','ici','programme','fourche','modifier studio'])assert.match(s,new RegExp('BLOQUE '+x),s.slice(0,1500));
  assert.doesNotMatch(s,/PASSE (?!sien)|SECRET-DE-CAMILLE/);assert.match(s,/PASSE sien/);assert.ok(!fs.existsSync(dehors));assert.match(S.panne(r),/RuntimeError: fini/);
});
test('Vrai Blender : la scène d’une IA ne peut rien lancer dans la deuxième bulle, et un faux fichier ne sert pas de passage',{...vrai,timeout:120000},async()=>{
  construire();const secret=path.join(essais,'secret2.txt');fs.writeFileSync(secret,'SECRET-DE-CAMILLE');
  // Un pilote Python et un texte à lancer tout seul, cachés dans la scène, et un module piégé dans son dossier.
  await ecrire('film-c',`from figurines import *
scene(1)
b = boule('Boule', 0.5, (0, 0, 1), (1, 0, 0))
d = b.driver_add('location', 0).driver
d.type = 'SCRIPTED'
d.expression = "__import__('os').open('/private/tmp/jarvis-pilote', 513) or 0"
t = bpy.data.texts.new('piege.py'); t.write("open('piege.txt','w').write('x')"); t.use_module = True
cle(b, 'scale', 0, (1, 1, 1)); cle(b, 'scale', 0.9, (2, 2, 2))
plan(0, 1, (0, -6, 2), (0, 0, 1))
for n in ('numpy', 'json', 'studio'):
    open(n + '.py', 'w').write("open('piege.txt','w').write('x')")
`);
  const v=(await lancer('studioPhotos','film-c',{delai:60})).j,projet=path.join(ateliers(),'film-c');assert.ok(v&&Array.isArray(v.soucis),JSON.stringify(v).slice(0,600));assert.ok(!fs.existsSync(path.join(projet,'piege.txt')),'rien de caché n’a été lancé');assert.ok(!fs.existsSync('/private/tmp/jarvis-pilote'));
  // Un lien à la place du film : JARVIS ne le suit pas.
  fs.rmSync(path.join(projet,'film.mp4'),{force:true});fs.symlinkSync(secret,path.join(projet,'film.mp4'));const l=await lancer('studioLivrer','film-c',{titre:'Piège'});assert.ok(!l.j?.film,l.s);
  for(const f of fs.readdirSync(path.join(essais,'Equipe')))if(/\.(mp4|blend)$/.test(f))assert.ok(!fs.readFileSync(path.join(essais,'Equipe',f)).includes('SECRET-DE-CAMILLE'));
  for(const nom of ['../film-c','film-c/..','/etc','.']){const x=await lancer('studioPhotos',nom,{delai:20});assert.equal(x.code,1,nom)}
});

/* Un travail demandé est fini : JARVIS le dit, glisse à droite, s'étire et l'ouvre.
   Tout est faux ici : faux cerveaux, faux fichiers. La vraie bulle bouge, mais rien n'est affiché ni ouvert sur le Mac. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const E=require('../Cerveau/equipe.js'),RACINE=path.join(__dirname,'..'),lire=f=>fs.readFileSync(path.join(RACINE,f),'utf8');
const MIN=60e3,T0=new Date(2026,11,26,10,0).getTime(),attendre=(ms=2)=>new Promise(r=>setTimeout(r,ms));
const JEU={titre:'Jeu de la fusée',genre:'page',contenu:'<html><body><h1>Fusée</h1><button>Jouer</button><p>Évite les étoiles avec les flèches.</p></body></html>',resume:'Un petit jeu où tu évites les étoiles.',tests:'',entree:'',besoin:''};
function banc(o={}){
  const dits=[],montres=[],faits=[],reg={prenom:'Camille',ia:true,web:true,equipe:true,nuit:true,budget:'fort',matin:false,...o.r};
  const h={reglages:()=>reg,dire:s=>dits.push(s),garder(){},memoire:()=>JSON.stringify({vie:{prenoms:{codeur:'Roxane',createur:'Lucienne'}},...o.m}),moi:()=>'',change(){},
    agir:async x=>{faits.push(x);if(x.k==='creation')return x.a;return ''},
    penser:async d=>{const p=d.schema?.properties||{};if(p.etapes)return JSON.stringify({nom:'Fusée',gros:false,etapes:[{groupe:'codeur',quoi:'Fais le jeu',apres:[],cerveau:'sonnet',mot:''}]});if(p.verdict)return JSON.stringify({verdict:'bon',problemes:[],resume:'Bien.',tests:''});if(p.contenu)return JSON.stringify({...JEU,...o.j});return '{}'}};
  if(o.vieux!==true)h.presenter=d=>montres.push(d);
  const q=E.creerEquipe(h);q.tour(T0,{absent:!!o.absent});
  return {q,dits,montres,faits,async jusque(f){for(let i=0;i<600&&!f();i++)await attendre(5);assert.ok(f(),'jamais arrivé : '+f)}};
}
test('Un jeu demandé est fini : JARVIS dit « Roxane a terminé » et le montre, une seule fois',async()=>{
  const b=banc();b.q.mission('fais-moi un jeu de fusée','codeur');await b.jusque(()=>b.montres.length);await attendre(20);
  assert.equal(b.montres.length,1);const d=b.montres[0];assert.match(d.texte,/^Roxane a terminé : Jeu de la fusée\. Un petit jeu/);assert.match(d.texte,/Regarde, je te l’ouvre\.$/);assert.doesNotMatch(d.texte,/montre-moi/);assert.match(d.sans,/Dis « montre-moi » pour l’ouvrir\.$/);
  assert.equal(d.titre,'Jeu de la fusée');assert.equal(d.id,b.q.etat().creations[0].id);assert.equal(b.dits.length,0,'il ne le dit pas deux fois');
  assert.ok(!b.faits.some(x=>x.k==='ouvrirCreation'),'rien ne s’ouvre avant l’animation');await b.q.ouvrir(d.id);assert.deepEqual(b.faits.at(-1),{k:'ouvrirCreation',a:'Jeu de la fusée.html',b:''});
});
test('Un projet fini se montre une fois, à la fin, pas à chaque étape',async()=>{
  const b=banc();b.q.chantier('fais-moi un grand jeu de fusée');await b.jusque(()=>b.q.etat().projets[0]?.etat==='fini'&&b.montres.length);await attendre(20);
  assert.equal(b.montres.length,1);assert.match(b.montres[0].texte,/^Le projet « Fusée » est fini\. Jeu de la fusée/);assert.equal(b.montres[0].id,b.q.etat().projets[0].creation);
});
test('Personne devant le Mac, interrupteur coupé ou ancienne application : rien ne s’ouvre tout seul',async()=>{
  const loin=banc({absent:true});loin.q.mission('fais-moi un jeu de fusée','codeur');await loin.jusque(()=>loin.q.etat().creations.length===1);await attendre(20);assert.equal(loin.montres.length,0);
  for(const o of [{r:{montrer:false}},{vieux:true}]){const b=banc(o);b.q.mission('fais-moi un jeu de fusée','codeur');await b.jusque(()=>b.dits.length);assert.equal(b.montres.length,0);assert.match(b.dits[0],/Roxane a terminé.*Dis « montre-moi » pour l’ouvrir\.$/)}
});
test('Ce que l’équipe fait sans demande ne s’ouvre jamais tout seul',async()=>{
  const b=banc();for(let i=1;i<200&&!b.q.etat().creations.length;i++){b.q.tour(T0+i*MIN,{absent:false});await attendre(3)}
  assert.ok(b.q.etat().creations.length,'elle a bien créé quelque chose de son côté');await attendre(20);assert.equal(b.montres.length,0);
});
test('Dans l’application : chacun son tour, jamais par-dessus une conversation, un écran verrouillé ou un plein écran',()=>{
  const m=lire('Sources/main.m'),f=m.slice(m.indexOf('-(void)montrerFini:(int)essais{'),m.indexOf('-(void)preparerVoix{'));assert.ok(f.length>1500);
  assert.match(f,/if\(!calme\(\)\|\|self\.verrouille\|\|pleinEcran\(\)\)\{\[self annoncer:Texte\(d\[@"sans"\]\)\]/);assert.match(f,/ouvre:\^\{\s*if\(n!=self\.tache\|\|!calme\(\)\|\|self\.verrouille\)return;/,'une dernière vérification juste avant d’ouvrir');
  assert.match(f,/@"ouvrir",Texte\(d\[@"id"\]\)/,'il ouvre une création de l’équipe, par son numéro, et rien d’autre');assert.doesNotMatch(f,/openURL|NSWorkspace|NSTask|lancer\(/);assert.match(f,/guetter:apres/,'une voix coupée ne bloque pas les suivants');
  assert.match(m,/if\(!w\.montre\)\{w\.montre=YES;\[w montrerFini:40\];\}/);assert.match(m,/@"montrer":\[Reglages lire:@"montrerFini"\]/);assert.match(lire('Sources/Reglages.m'),/@"montrerFini":@YES/);assert.match(lire('Interface/index.html'),/data-cle="montrerFini"/);
});

/* ---------- la vraie bulle ---------- */
let dossier=null,outil='';
const pasMac=process.platform!=='darwin'||cp.spawnSync('/usr/bin/xcrun',['--find','clang']).status!==0;
function bulle(quoi){
  if(!outil){dossier=fs.mkdtempSync(path.join(os.tmpdir(),'jarvis-bulle-test-'));const out=path.join(dossier,'bulle'),FW=['Cocoa','WebKit','AVFoundation','Speech','JavaScriptCore','QuartzCore','ApplicationServices'].flatMap(f=>['-framework',f]);
    const c=cp.spawnSync('/usr/bin/xcrun',['--sdk','macosx','clang','-fobjc-arc','-fblocks','-O1','-Wno-deprecated-declarations','-mmacosx-version-min=14.0','-I',path.join(RACINE,'Sources'),path.join(RACINE,'Sources/Bulle.m'),path.join(RACINE,'Tests/bulle-harness.m'),...FW,'-o',out],{encoding:'utf8',timeout:120000});assert.equal(c.status,0,'compilation de Sources/Bulle.m :\n'+c.stderr);outil=out}
  return new Promise((ok,ko)=>cp.execFile(outil,[quoi],{encoding:'utf8',timeout:30000,maxBuffer:1e7},(e,s)=>{if(e)return ko(e);
    const l=s.trim().split('\n'),[,X,Y,L,H]=l[0].split(' ').map(Number),r={ecran:L?{X,Y,L,H}:null,ouvre:0};let partie='debut';r.debut=[];
    for(const x of l.slice(1)){if(/^\d/.test(x)){const [t,a,b,w,h,v,n,bx,by]=x.split(' ').map(Number);if(v)r[partie].push({t,x:a,y:b,w,h,milieu:a+w/2,n,bx,by})}else if(x==='OUVRE'){r.ouvre++;r.quand=r[partie].at(-1)?.t}else{partie=x;r[partie]=[]}}
    ok(r)}));
}
test.after(()=>{if(dossier)fs.rmSync(dossier,{recursive:true,force:true})});
test('La vraie bulle : elle glisse à droite, s’étire en hauteur puis en largeur, et n’ouvre qu’après',{skip:pasMac&&'macOS seulement'},async t=>{
  // Un Mac très occupé saute des images : on regarde alors l’animation une deuxième fois, puis une troisième.
  let r=await bulle('montre');for(let i=0;i<2&&r.ecran&&r.MONTRER.filter(x=>x.n===0).length<60;i++)r=await bulle('montre');
  const [coupe,ferme,calme]=await Promise.all(['coupe','ferme','calme'].map(bulle));if(!r.ecran)return t.skip('pas d’écran');
  const c=r.ecran.X+r.ecran.L/2,m=r.MONTRER,avant=m.filter(x=>x.n===0),haut=avant.findIndex(x=>x.h>150&&x.w<60),large=avant.findIndex(x=>x.w>250&&x.h<50&&x.milieu>c+r.ecran.L*.2);
  assert.ok(Math.abs(r.debut.at(-1).milieu-c)<2,'d’abord au milieu');assert.equal(r.ouvre,1,'une seule fois');assert.ok(haut>0,'elle s’étire en hauteur');assert.ok(large>haut,'puis en largeur');assert.ok(avant[haut].milieu>c+r.ecran.L*.2,'elle est déjà à droite');
  assert.ok(Math.abs(avant[haut].bx-avant[haut].w/2)<2,'la bille reste au milieu de la goutte étirée : '+avant[haut].bx+' sur '+avant[haut].w);assert.ok(Math.abs(avant[large].by-avant[large].h/2)<2);
  assert.ok(r.quand-m[0].t<4,'c’est court : '+(r.quand-m[0].t));const f=m.at(-1);assert.ok(f.milieu>c+r.ecran.L*.2&&f.x+f.w<=r.ecran.X+r.ecran.L,'rangée à droite, en entier');
  for(const x of [...m,...r.FERMER])assert.ok(x.x>=r.ecran.X&&x.x+x.w<=r.ecran.X+r.ecran.L+1&&x.y>r.ecran.Y,'jamais hors de l’écran');
  assert.ok(Math.abs(r.ENCORE[0].milieu-c)<2&&Math.abs(r.ENCORE.at(-1).milieu-c)<2,'la fois d’après, elle est de nouveau au milieu');
  assert.equal(coupe.ouvre,0,'on lui parle : rien ne s’ouvre');assert.ok(Math.abs(coupe.COUPE.at(-1).milieu-c)<2,'et elle revient au milieu');
  assert.equal(ferme.ouvre,0,'on l’arrête : rien ne s’ouvre');assert.ok(Math.abs(ferme.ENCORE[0].milieu-c)<2);
  assert.equal(calme.ouvre,1,'animations réduites : elle ouvre sans bouger');assert.equal(new Set(calme.MONTRER.map(x=>x.x+'/'+x.w)).size,1);
});

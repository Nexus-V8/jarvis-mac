/* Le rangement des téléchargements, avec le vrai code et de vrais fichiers, dans un dossier jetable : jamais dans les tiens. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process');
const RACINE=path.join(__dirname,'..'),mac={skip:!(process.platform==='darwin'&&fs.existsSync('/usr/bin/xcrun'))&&'il faut macOS',timeout:120000};
test('Ranger tout seul, annuler, et ne plus toucher à ce qu’on a remis',mac,()=>{
  const d=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'rangement-essai-'))),outil=path.join(d,'h'),T=path.join(d,'Downloads');
  try{
    const c=cp.spawnSync('/usr/bin/xcrun',['--sdk','macosx','clang','-fobjc-arc','-fblocks','-O1','-Wno-everything','-mmacosx-version-min=14.0','-I',path.join(RACINE,'Sources'),path.join(RACINE,'Tests/rangement-harness.m'),'-framework','Cocoa','-framework','EventKit','-o',outil],{encoding:'utf8'});assert.equal(c.status,0,c.stderr);
    assert.equal(cp.spawnSync(outil,['seul'],{encoding:'utf8',env:{...process.env,CFFIXED_USER_HOME:os.tmpdir()}}).status,2,'jamais dans un vrai dossier');
    const f=q=>{const r=cp.spawnSync(outil,[q],{encoding:'utf8',env:{...process.env,CFFIXED_USER_HOME:d}});assert.equal(r.status,0,r.stderr);return +r.stdout},la=x=>fs.existsSync(path.join(T,x)),pose=(x,jours=2,s=x)=>{fs.writeFileSync(path.join(T,x),s);cp.spawnSync('/usr/bin/touch',['-t','202401010000',path.join(T,x)]);if(!jours)fs.utimesSync(path.join(T,x),new Date(),new Date())};
    fs.mkdirSync(T);pose('cours.pdf');pose('photo.png');pose('neuf.pdf',0);pose('secret.zut');
    assert.equal(f('seul'),2);assert.ok(la('Documents/cours.pdf')&&la('Images/photo.png'));assert.ok(la('neuf.pdf'),'un fichier du jour reste');assert.ok(la('secret.zut'),'un type inconnu reste');
    pose('suite.pdf');assert.equal(f('seul'),1);assert.equal(f('remettre'),3,'tout ce qui a été rangé tout seul aujourd’hui revient');assert.ok(la('cours.pdf')&&la('photo.png')&&la('suite.pdf'));
    assert.equal(f('seul'),0,'il ne recommence pas cinq minutes après');assert.ok(la('cours.pdf'));pose('autre.pdf');assert.equal(f('seul'),1,'mais il range les suivants');
    assert.equal(f('ranger'),3,'« range mes téléchargements » : là, c’est demandé, donc tout y passe');assert.equal(f('remettre'),3);
    pose('double.pdf',2,'un');f('seul');pose('double.pdf',2,'deux');f('seul');assert.equal(fs.readFileSync(path.join(T,'Documents/double.pdf'),'utf8'),'un','rien n’est écrasé');assert.equal(fs.readFileSync(path.join(T,'Documents/double 2.pdf'),'utf8'),'deux');
  }finally{fs.rmSync(d,{recursive:true,force:true})}   // le dossier que ce test vient de créer
});

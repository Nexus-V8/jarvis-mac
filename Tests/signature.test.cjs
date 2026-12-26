/* La signature locale stable : macOS garde les autorisations de JARVIS d'une installation à l'autre.
   Les essais sur macOS signent de vraies petites apps, mais dans un trousseau temporaire : ton vrai trousseau n'est jamais touché. */
const test=require('node:test'),assert=require('node:assert/strict'),cp=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const RACINE=path.join(__dirname,'..'),SIG=path.join(RACINE,'Outils','signature.zsh'),INSTALLEUR=fs.readFileSync(path.join(RACINE,'Installer.command'),'utf8');
const sh=(script,env={})=>cp.spawnSync('zsh',['-f','-c',script],{encoding:'utf8',env:{...process.env,SIG,...env}});
const zsh=!sh('exit 0').error;
const sec=(...a)=>cp.spawnSync('/usr/bin/security',a,{encoding:'utf8'});
const surMac=process.platform==='darwin'&&zsh;

/* Une petite app qui a la forme de JARVIS : même identifiant, programme différent à chaque fois. */
function construire(dossier,nom,numero){
  const app=path.join(dossier,nom+'.app');fs.mkdirSync(path.join(app,'Contents','MacOS'),{recursive:true});
  fs.writeFileSync(path.join(dossier,nom+'.c'),`int main(void){return ${numero};}`);
  const c=cp.spawnSync('/usr/bin/clang',['-o',path.join(app,'Contents','MacOS','JARVIS'),path.join(dossier,nom+'.c')],{encoding:'utf8'});
  assert.equal(c.status,0,'compilation de la fausse app : '+c.stderr);
  fs.writeFileSync(path.join(app,'Contents','Info.plist'),'<?xml version="1.0"?><plist version="1.0"><dict><key>CFBundleIdentifier</key><string>local.jarvis.assistant</string><key>CFBundleExecutable</key><string>JARVIS</string><key>CFBundlePackageType</key><string>APPL</string></dict></plist>');
  return app;
}
/* Un trousseau jetable, déverrouillé, qui n'est pas dans la liste du vrai trousseau. */
function essai(corps){
  const D=fs.mkdtempSync(path.join(os.tmpdir(),'jarvis-signature-test-')),KC=path.join(D,'essai.keychain-db'),mdp='essai-'+Math.random();
  try{
    for(const a of[['create-keychain','-p',mdp,KC],['set-keychain-settings',KC],['unlock-keychain','-p',mdp,KC]])assert.equal(sec(...a).status,0,'trousseau de test : '+a[0]);
    return corps(D,KC);
  }finally{sec('delete-keychain',KC);fs.rmSync(D,{recursive:true,force:true})}
}
const lignes=s=>Object.fromEntries(s.split('\n').filter(l=>/^[A-Z]+ /.test(l)).map(l=>[l.split(' ')[0],l.slice(l.indexOf(' ')+1)]));

test('Les autorisations ne valent que pour la même signature stable',{skip:!zsh&&'zsh absent'},()=>{
  const r=(a,b)=>sh('. "$SIG"; signature_pareille "$A" "$B" && print oui || print non',{A:a,B:b}).stdout.trim();
  const stable='identifier "local.jarvis.assistant" and certificate leaf = H"8aa0b2ed099636da22a504ed08f25af34366d549"';
  assert.equal(r(stable,stable),'oui');
  assert.equal(r(stable,stable.replace('8aa0','ffff')),'non','un autre certificat : autre app pour macOS');
  assert.equal(r('cdhash H"e40f10"','cdhash H"e40f10"'),'non','une signature anonyme change à chaque compilation : on ne s\'y fie jamais');
  assert.equal(r('',stable),'non','ancienne app sans signature');
  assert.equal(r('',''),'non');
});

test('L\'installateur signe avec le certificat et ne remet les autorisations à zéro que si la signature change',{skip:!zsh&&'zsh absent'},()=>{
  assert.ok(sh('/bin/zsh -n "$SIG"').status===0&&cp.spawnSync('zsh',['-n',path.join(RACINE,'Installer.command')]).status===0,'les deux scripts sont du zsh valide');
  assert.ok(!/--sign -(\s|$)/.test(INSTALLEUR),'plus de signature anonyme directe dans l\'installateur');
  assert.match(INSTALLEUR,/signature_signer "\$app"/);
  assert.match(INSTALLEUR,/Outils\/signature\.zsh/,'le fichier fait partie de ceux que l\'installateur exige');
  assert.equal((INSTALLEUR.match(/tccutil reset ScreenCapture/g)||[]).length,1);
  assert.match(INSTALLEUR,/if signature_pareille[^\n]*\n[^\n]*autorisations sont gardées[\s\S]*?\n  else\n[\s\S]*?tccutil reset ScreenCapture/,'la remise à zéro est dans la branche « signature différente »');
  assert.ok(INSTALLEUR.indexOf('ancienne=$(signature_exigence')<INSTALLEUR.indexOf('/bin/mv "$cible"'),'la carte d\'identité de l\'ancienne app est lue avant de la jeter');
});

test('Deux installations donnent la même carte d\'identité, et le certificat n\'est créé qu\'une fois',{skip:!surMac&&'macOS seulement'},()=>essai((D,KC)=>{
  const A=construire(D,'A',11),B=construire(D,'B',22);
  const r=sh(`. "$SIG"
signature_signer "${A}" >/dev/null; ma=$SIGNATURE_MODE
signature_signer "${B}" >/dev/null; mb=$SIGNATURE_MODE
print -r -- "MODES $ma $mb"
print -r -- "DRA $(signature_exigence "${A}")"
print -r -- "DRB $(signature_exigence "${B}")"
signature_pareille "$(signature_exigence "${A}")" "$(signature_exigence "${B}")" && print PAREILLE oui || print PAREILLE non
print -r -- "NOMBRE $(/usr/bin/security find-identity -p codesigning "$SIGNATURE_TROUSSEAU" | /usr/bin/grep -c "\\"$SIGNATURE_NOM\\"")"`,{SIGNATURE_TROUSSEAU:KC});
  const l=lignes(r.stdout);assert.equal(l.MODES,'stable stable',r.stdout+r.stderr);
  assert.equal(l.DRA,l.DRB);assert.match(l.DRA,/identifier "local\.jarvis\.assistant" and certificate leaf = H"/);assert.doesNotMatch(l.DRA,/cdhash/);
  assert.equal(l.PAREILLE,'oui');assert.equal(l.NOMBRE,'1','le deuxième passage réutilise le certificat');
  // Ce que fait macOS pour tes autorisations : l'exigence de la première app, appliquée à la seconde.
  const v=cp.spawnSync('/usr/bin/codesign',['--verify','-R='+l.DRA,B],{encoding:'utf8'});assert.equal(v.status,0,v.stderr);
  assert.equal(cp.spawnSync('/usr/bin/codesign',['--verify','--strict',B]).status,0);
}));

test('Avant : la signature anonyme change à chaque compilation, donc macOS oubliait tout',{skip:!surMac&&'macOS seulement'},()=>essai(D=>{
  const A=construire(D,'A',11),B=construire(D,'B',22);
  for(const a of[A,B])assert.equal(cp.spawnSync('/usr/bin/codesign',['--force','--sign','-','--timestamp=none',a]).status,0);
  const r=sh(`. "$SIG"; a=$(signature_exigence "${A}"); b=$(signature_exigence "${B}"); print -r -- "A $a"; print -r -- "B $b"; signature_pareille "$a" "$b" && print PAREILLE oui || print PAREILLE non`);
  const l=lignes(r.stdout);assert.match(l.A,/cdhash/);assert.notEqual(l.A,l.B);assert.equal(l.PAREILLE,'non');
}));

test('Si la signature stable est impossible, JARVIS est signé quand même, et il le dit',{skip:!surMac&&'macOS seulement'},()=>essai(D=>{
  const A=construire(D,'A',11);
  const r=sh(`. "$SIG"; signature_signer "${A}"; print -r -- "MODE $SIGNATURE_MODE"`,{SIGNATURE_TROUSSEAU:path.join(D,'rien','inexistant.keychain-db')});
  assert.equal(lignes(r.stdout).MODE,'anonyme',r.stdout+r.stderr);assert.match(r.stdout,/La signature stable n’a pas marché/);assert.match(r.stdout,/oubliera ses autorisations/);
  assert.equal(cp.spawnSync('/usr/bin/codesign',['--verify','--strict',A]).status,0,'l\'app reste valide et lançable');
}));

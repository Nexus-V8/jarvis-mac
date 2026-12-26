const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const M=require('../Cerveau/mblock.js');
const EVITE=`quand bouton A
  led vert
  toujours
    si distance < 15
      arreter
      reculer 40 pendant 0.5
      pivoter_droite 90
    sinon
      avancer 50
    attendre 0.05
quand bouton B
  arreter
  led_eteindre`;
const TOUT=`quand demarrage
  mettre tours = 0   # compteur
  chrono_zero
  volume 40
  effacer_ecran
  afficher "Prêt à partir !"
  repeter 4
    avancer_cm 20
    pivoter_gauche 90
    ajouter 1 a tours
  repeter_jusqua non(distance > 10) ou bouton_b et chrono >= 5
    tourner_gauche 30 + abs(ecart_ligne) / 2
    si ligne(L1) et ligne(R1)
      led #00ff00 pendant 0.2
  attendre_que joystick_haut
  bip 440 pendant hasard(1, 3)
  afficher tours * 2`;
function coherent(j){
  const b=j.targets[1].blocks;
  for(const [i,x] of Object.entries(b)){
    if(x.next){assert.ok(b[x.next],'next');assert.equal(b[x.next].parent,i)}
    if(x.parent)assert.ok(b[x.parent]);else assert.ok(x.topLevel);
    for(const v of Object.values(x.inputs))for(const r of v.slice(1))if(typeof r==='string'){assert.ok(b[r]);assert.equal(b[r].parent,i)}
  }
}
test('Un robot qui évite les murs donne des blocs reliés',()=>{const p=M.projet(EVITE);coherent(p.json);assert.equal(p.nombre,14);const o=Object.values(p.json.targets[1].blocks).map(x=>x.opcode);assert.ok(o.includes('control_if_else')&&o.includes('cyberpi_mbuild_ultrasonic2.mbuild_ultrasonic2_get_distance'))});
test('Tout le langage se traduit',()=>coherent(M.projet(TOUT).json));
test('Un bloc inventé est refusé avec son numéro de ligne',()=>{for(const [s,re] of [['quand bouton A\n  voler 10',/Ligne 2/],['avancer 3',/quand/],['quand bouton A\n  si distance\n    arreter',/condition/],['quand bouton A\n  avancer vitesse',/connu/],['quand bouton A\n  toujours\n    avancer 5\n  arreter',/suivre/],['quand bouton A\n  toujours',/vide/],['quand bouton A\n  avancer 5\n    arreter',/décalage/],['quand bouton A\n  arreter\nquand bouton A\n  arreter',/identiques/],['',/vide/]])assert.throws(()=>M.projet(s),re,s)});
test('Le fichier est une vraie archive lisible par les outils standards',()=>{
  const f=path.join(os.tmpdir(),'jarvis-test-'+process.pid+'.mblock');fs.writeFileSync(f,Buffer.from(M.projet(TOUT).base64,'base64'));
  execFileSync('unzip',['-tq',f]);const j=JSON.parse(execFileSync('unzip',['-p',f,'project.json']));coherent(j);assert.match(JSON.stringify(j),/Prêt à partir/);fs.unlinkSync(f);
});
module.exports={EVITE,TOUT};
test('JARVIS écrit les programmes du robot, elle ne le conduit pas',()=>{
  const fs=require('node:fs'),path=require('node:path'),C=require('../Cerveau/cerveau.js'),lire=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
  for(const s of ['robot, avance de 30 centimètres','robot, danse','robot, promène-toi','tourne à droite','fais avancer le robot','prépare mon robot'])assert.equal(C.direct(s,{}),null,s);
  for(const f of ['Cerveau/cerveau.js','Sources/main.m','Sources/Mains.m','Sources/Jarvis.h','Sources/Reglages.m','Interface/index.html','Interface/reglages.js','Installer.command'])assert.doesNotMatch(lire(f),/robotLigne|robotChercher|robotPreparer|robotCode|\[Robot |Robot\.m|robot\.(?:js|py)/,f);
  assert.match(lire('Cerveau/cerveau.js'),/Tu ne conduis pas son robot/);
  assert.equal(C.direct('Programme un robot qui avance',{ia:true}).k,'coder');   // ça, ça reste
});

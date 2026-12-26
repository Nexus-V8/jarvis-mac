/* Transforme un petit programme écrit en français simple en vrai projet mBlock 5 (.mblock), avec ses blocs.
   Le modèle d’IA écrit ce langage, ce fichier vérifie chaque ligne : un bloc inconnu est refusé, jamais deviné.
   Seuls des blocs observés dans de vrais projets mBlock 5.4 pour CyberPi et mBot2 sont produits. */
(function(root){
'use strict';
const plier=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const COULEURS={rouge:'#ff0000',vert:'#00ff00',bleu:'#0000ff',jaune:'#ffff00',orange:'#ff8000',violet:'#8000ff',rose:'#ff66cc',cyan:'#00ffff',blanc:'#ffffff'};
const JOY={haut:'up',bas:'down',gauche:'left',droite:'right',milieu:'middle'};
const MOUV={avancer:'forward',reculer:'backward',tourner_gauche:'turn_left',tourner_droite:'turn_right'};
const LANGAGE=`Une instruction par ligne. Deux espaces de plus pour ce qui est à l'intérieur de toujours, repeter, si, sinon.
quand bouton A   (débuts possibles : quand demarrage, quand bouton A, quand bouton B, quand joystick haut/bas/gauche/droite/milieu)
avancer 50   reculer 50   tourner_gauche 30   tourner_droite 30   (vitesse en tours par minute de 1 à 200, le robot continue)
avancer 50 pendant 1   (pareil pour les trois autres, en secondes, puis il s'arrête)
avancer_cm 20   reculer_cm 20   pivoter_gauche 90   pivoter_droite 90   (angle en degrés)
arreter
attendre 0.5   attendre_que CONDITION
toujours   repeter 4   repeter_jusqua CONDITION   si CONDITION   sinon
afficher "texte"   afficher VALEUR   effacer_ecran
led rouge   led #00ff00   led bleu pendant 1   led_eteindre
bip 440 pendant 0.3   volume 50
mettre x = VALEUR   ajouter 1 a x
chrono_zero
VALEUR : nombre, variable, distance (cm devant le robot), ecart_ligne (-100 à 100), chrono, luminosite, bruit, hasard(1, 10), abs(x), + - * / et parenthèses
CONDITION : distance < 15, x = 3, > < >= <= !=, bouton_a, bouton_b, joystick_haut (bas, gauche, droite, milieu), ligne(L1) (aussi L2 R1 R2), hors_de_portee, avec et / ou / non(...)`;
function erreur(n,m){const e=Error('Ligne '+n+' : '+m);e.ligne=n;throw e}

/* ---- analyse des expressions ---- */
function jetons(s,n){
  const l=[],re=/\s*(?:(\d+(?:\.\d+)?)|([a-z_][a-z0-9_]*)|(<=|>=|!=|==|[-+*\/()<>=,]))/gy;let p=0;const f=plier(s).trim();
  while(p<f.length){re.lastIndex=p;const m=re.exec(f);if(!m)erreur(n,'je ne comprends pas « '+f.slice(p,p+20)+' »');l.push(m[1]!==undefined?{n:m[1]}:m[2]?{id:m[2]}:{o:m[3]});p=re.lastIndex}
  return l;
}
const VAL={distance:1,ecart_ligne:1,chrono:1,luminosite:1,bruit:1};
function lire(s,n,vars){
  const t=jetons(s,n);let i=0;
  const vu=o=>t[i]&&(t[i].o===o||t[i].id===o),pris=o=>vu(o)?(i++,true):false,faut=o=>{if(!pris(o))erreur(n,'il manque « '+o+' »')};
  const num=x=>{if(x.c)erreur(n,'il faut un nombre ici, pas une condition');return x},cond=x=>{if(!x.c)erreur(n,'il faut une condition ici');return x};
  function atome(){
    const j=t[i++];if(!j)erreur(n,'la ligne est incomplète');
    if(j.n!==undefined)return {k:'n',v:String(+j.n)};
    if(j.o==='-'){const a=num(atome());return a.k==='n'?{k:'n',v:String(-a.v)}:{k:'op',o:'*',a:{k:'n',v:'-1'},b:a}}
    if(j.o==='('){const a=ou();faut(')');return a}
    if(j.id==='non'){const par=pris('(');const a=cond(par?ou():comparaison());if(par)faut(')');return {c:1,k:'non',a}}
    if(j.id==='abs'){faut('(');const a=num(ou());faut(')');return {k:'abs',a}}
    if(j.id==='hasard'){faut('(');const a=num(somme());faut(',');const b=num(somme());faut(')');return {k:'hasard',a,b}}
    if(j.id==='ligne'||j.id==='fond'){faut('(');const q=t[i++]?.id;if(!/^[lr][12]$/.test(q||''))erreur(n,'le capteur de ligne est L1, L2, R1 ou R2');faut(')');return {c:1,k:j.id,q:q.toUpperCase()}}
    if(j.id==='bouton_a'||j.id==='bouton_b')return {c:1,k:'bouton',v:j.id.slice(-1)};
    if(j.id==='hors_de_portee')return {c:1,k:'loin'};
    const m=/^joystick_(\w+)$/.exec(j.id||'');if(m&&JOY[m[1]])return {c:1,k:'joy',v:JOY[m[1]]};
    if(VAL[j.id])return {k:j.id};
    if(j.id&&vars.has(j.id))return {k:'var',v:j.id};
    erreur(n,'« '+(j.id||j.o)+' » n’est pas connu');
  }
  const suite=(f,ops,faire)=>()=>{let a=f();while(t[i]&&ops.includes(t[i].o||t[i].id)){const o=t[i].o||t[i].id;i++;a=faire(o,a,f())}return a};
  const produit=suite(atome,['*','/'],(o,a,b)=>({k:'op',o,a:num(a),b:num(b)}));
  const somme=suite(produit,['+','-'],(o,a,b)=>({k:'op',o,a:num(a),b:num(b)}));
  function comparaison(){
    const a=somme(),j=t[i]?.o;if(!['<','>','=','==','<=','>=','!='].includes(j))return a;
    i++;const b=num(somme());num(a);
    const c=(o)=>({c:1,k:'cmp',o,a,b});
    return j==='<='?{c:1,k:'non',a:c('>')}:j==='>='?{c:1,k:'non',a:c('<')}:j==='!='?{c:1,k:'non',a:c('=')}:c(j==='=='?'=':j);
  }
  const et=suite(comparaison,['et'],(o,a,b)=>({c:1,k:'et',a:cond(a),b:cond(b)}));
  const ou=suite(et,['ou'],(o,a,b)=>({c:1,k:'ou',a:cond(a),b:cond(b)}));
  const r=ou();if(i<t.length)erreur(n,'je ne comprends pas la fin de la ligne');return r;
}

/* ---- analyse des lignes ---- */
function analyser(source){
  const brut=String(source).replace(/```[^\n]*|\r/g,'').split('\n').map((s,i)=>({n:i+1,s:s.replace(/\t/g,'  ').replace(/\s+(?:\/\/|#(?![0-9a-f]{6}\b)).*$/i,'').trimEnd()})).filter(x=>x.s.trim()&&!/^\s*(?:#|\/\/)/.test(x.s));
  if(!brut.length)throw Error('Le programme est vide.');
  if(brut.length>250)throw Error('Le programme est trop long.');
  const vars=new Set();
  for(const {s} of brut){const m=/^\s*mettre\s+([a-z_]\w*)\s*=/.exec(plier(s));if(m){if(VAL[m[1]]||/^(?:et|ou|non|abs|hasard|ligne|fond|bouton_|joystick_)/.test(m[1]))throw Error('Le nom de variable « '+m[1]+' » est réservé.');vars.add(m[1])}}
  const scripts=[];let pile=[];
  for(const {n,s} of brut){
    const col=s.length-s.trimStart().length,l=s.trim().replace(/\s*:$/,''),f=plier(l),val=x=>{const e=lire(x,n,vars);if(e.c)erreur(n,'il faut un nombre');return e},cnd=x=>{const e=lire(x,n,vars);if(!e.c)erreur(n,'il faut une condition');return e};
    let m,b;
    if((m=/^quand (.+)$/.exec(f))){
      let q=m[1],h=null,x;
      if(/^(?:demarrage|cyberpi demarre|demarre)$/.test(q))h={k:'demarrage'};
      else if((x=/^bouton (a|b)$/.exec(q)))h={k:'bouton',v:x[1]};
      else if((x=/^joystick (\w+)$/.exec(q))&&JOY[x[1]])h={k:'joy',v:JOY[x[1]]};
      if(!h)erreur(n,'ce début n’existe pas');
      const sc={...h,blocs:[]};scripts.push(sc);pile=[{col,liste:sc.blocs,titre:true}];continue;
    }
    if(!pile.length)erreur(n,'le programme doit commencer par « quand … »');
    while(pile.length>1&&col<=pile.at(-1).col)pile.pop();
    const ici=pile.at(-1);
    if(ici.enfant===undefined)ici.enfant=col;else if(ici.enfant!==col&&!ici.titre)erreur(n,'décalage incorrect');
    if(ici.titre&&ici.enfant!==col)erreur(n,'décalage incorrect');
    if((m=/^(avancer|reculer|tourner_gauche|tourner_droite) (.+?)(?: pendant (.+?)(?: ?s(?:econdes?)?)?)?$/.exec(f)))b={k:'rouler',d:MOUV[m[1]],v:val(m[2]),t:m[3]?val(m[3]):null};
    else if((m=/^(avancer|reculer)_cm (.+)$/.exec(f)))b={k:'cm',d:MOUV[m[1]],v:val(m[2])};
    else if((m=/^pivoter_(gauche|droite) (.+)$/.exec(f)))b={k:'pivoter',d:m[1],v:val(m[2])};
    else if(f==='arreter')b={k:'arreter'};
    else if((m=/^attendre_que (.+)$/.exec(f)))b={k:'attendreque',c:cnd(m[1])};
    else if((m=/^attendre (.+?)(?: ?s(?:econdes?)?)?$/.exec(f)))b={k:'attendre',v:val(m[1])};
    else if(f==='toujours')b={k:'toujours',blocs:[]};
    else if((m=/^repeter_jusqua (.+)$/.exec(f)))b={k:'jusqua',c:cnd(m[1]),blocs:[]};
    else if((m=/^repeter (.+?)(?: fois)?$/.exec(f)))b={k:'repeter',v:val(m[1]),blocs:[]};
    else if((m=/^si (.+?)(?: alors)?$/.exec(f)))b={k:'si',c:cnd(m[1]),blocs:[]};
    else if(f==='sinon'){const p=ici.liste.at(-1);if(p?.k!=='si'||p.sinon)erreur(n,'« sinon » doit suivre un « si »');p.sinon=[];pile.push({col,liste:p.sinon});continue}
    else if((m=/^afficher\s+["«“]\s?(.*?)\s?["»”]$/.exec(l)))b={k:'afficher',txt:m[1].slice(0,80)};
    else if((m=/^afficher (.+)$/.exec(f)))b={k:'afficher',v:val(m[1])};
    else if(f==='effacer_ecran')b={k:'effacer'};
    else if(f==='led_eteindre')b={k:'ledoff'};
    else if((m=/^led (#[0-9a-f]{6}|\w+)(?: pendant (.+?)(?: ?s(?:econdes?)?)?)?$/.exec(f))){const c=m[1][0]==='#'?m[1]:COULEURS[m[1]];if(!c)erreur(n,'je ne connais pas cette couleur');b={k:'led',c,t:m[2]?val(m[2]):null}}
    else if((m=/^bip (.+?) pendant (.+?)(?: ?s(?:econdes?)?)?$/.exec(f)))b={k:'bip',v:val(m[1]),t:val(m[2])};
    else if((m=/^volume (.+)$/.exec(f)))b={k:'volume',v:val(m[1])};
    else if((m=/^mettre ([a-z_]\w*) = (.+)$/.exec(f)))b={k:'mettre',x:m[1],v:val(m[2])};
    else if((m=/^ajouter (.+) a ([a-z_]\w*)$/.exec(f))){if(!vars.has(m[2]))erreur(n,'« '+m[2]+' » n’a pas encore de valeur, utilise mettre');b={k:'ajouter',x:m[2],v:val(m[1])}}
    else if(f==='chrono_zero')b={k:'chrono0'};
    else erreur(n,'« '+l.slice(0,40)+' » n’existe pas');
    if(ici.liste.at(-1)?.k==='toujours')erreur(n,'rien ne peut suivre « toujours » au même niveau');
    ici.liste.push(b);if(b.blocs)pile.push({col,liste:b.blocs});
  }
  const vide=l=>l.some(b=>b.blocs&&(!b.blocs.length||vide(b.blocs))||b.sinon&&(!b.sinon.length||vide(b.sinon)));
  if(!scripts.length)throw Error('Il manque un début « quand … ».');
  for(const s of scripts)if(!s.blocs.length||vide(s.blocs))throw Error('Une partie du programme est vide.');
  // mBlock réagit mal à deux débuts identiques qui pilotent les mêmes moteurs.
  const debuts=scripts.map(s=>s.k+(s.v||''));if(new Set(debuts).size!==debuts.length)throw Error('Deux débuts « quand » sont identiques.');
  return {scripts,vars:[...vars]};
}

/* ---- fabrication des blocs, format Scratch 3 de mBlock ---- */
function fabriquer(p){
  const blocs={},vars={};let no=0;const id=()=>'jarvis'+String(++no).padStart(4,'0');
  p.vars.forEach((v,i)=>{vars[v]='jarvisvar'+i});
  const pose=(opcode,parent,inputs={},fields={},plus={})=>{const i=id();blocs[i]={opcode,next:null,parent,inputs,fields,shadow:false,topLevel:false,...plus};return i};
  const menu=(op,arg,val,i)=>{const m=pose(op+'_'+arg+'_menu',i,{},{[op+'_'+arg+'_menu_option']:[val,null]},{shadow:true});blocs[i].inputs[arg]=[1,m]};
  // Une valeur dans une case : nombre direct, variable, ou bloc rond posé par-dessus.
  function valeur(i,nom,e,type=4){
    if(e.k==='n')blocs[i].inputs[nom]=[1,[type,e.v]];
    else if(e.k==='var')blocs[i].inputs[nom]=[3,[12,e.v,vars[e.v]],[type,'']];
    else blocs[i].inputs[nom]=[3,rond(e,i),[type,'']];
  }
  const US='cyberpi_mbuild_ultrasonic2.mbuild_ultrasonic2_',QC='mbuild_quad_color_sensor.mbuild_quad_color_sensor_',CP='cyberpi.cyberpi_',MB='mbot2.mbot2_';
  function rond(e,pere){
    let i;
    switch(e.k){
      case 'distance':i=pose(US+'get_distance',pere);menu(US+'get_distance','index','1',i);return i;
      case 'loin':i=pose(US+'out_of_range',pere);menu(US+'out_of_range','index','1',i);return i;
      case 'ecart_ligne':i=pose(QC+'get_off_track',pere);menu(QC+'get_off_track','index','1',i);return i;
      case 'ligne':case 'fond':{const o=QC+'is_line_and_background';i=pose(o,pere);menu(o,'index','1',i);menu(o,'inputMenu_2',e.q,i);menu(o,'inputMenu_3',e.k==='ligne'?'line':'ground',i);return i}
      case 'chrono':return pose(CP+'timer_get',pere);
      case 'luminosite':return pose(CP+'brightness',pere);
      case 'bruit':return pose(CP+'loudness',pere);
      case 'bouton':return pose(CP+'button_press',pere,{},{fieldMenu_1:[e.v,null]});
      case 'joy':return pose(CP+'direction_key_press',pere,{},{fieldMenu_1:[e.v,null]});
      case 'op':i=pose({'+':'operator_add','-':'operator_subtract','*':'operator_multiply','/':'operator_divide'}[e.o],pere);valeur(i,'NUM1',e.a);valeur(i,'NUM2',e.b);return i;
      case 'abs':i=pose('operator_mathop',pere,{},{OPERATOR:['abs',null]});valeur(i,'NUM',e.a);return i;
      case 'hasard':i=pose('operator_random',pere);valeur(i,'FROM',e.a);valeur(i,'TO',e.b);return i;
      case 'cmp':{const t=e.o==='='?10:4;i=pose({'<':'operator_lt','>':'operator_gt','=':'operator_equals'}[e.o],pere);valeur(i,'OPERAND1',e.a,t);valeur(i,'OPERAND2',e.b,t);return i}
      case 'et':case 'ou':i=pose(e.k==='et'?'operator_and':'operator_or',pere);blocs[i].inputs.OPERAND1=[2,rond(e.a,i)];blocs[i].inputs.OPERAND2=[2,rond(e.b,i)];return i;
      case 'non':i=pose('operator_not',pere);blocs[i].inputs.OPERAND=[2,rond(e.a,i)];return i;
    }
    throw Error('Valeur inconnue.');
  }
  function chaine(liste,pere){
    let premier=null,avant=pere;
    for(const b of liste){const i=un(b,avant);if(premier===null)premier=i;else blocs[avant].next=i;avant=i}
    return premier;
  }
  function un(b,pere){
    let i,o;
    const dedans=()=>{blocs[i].inputs.SUBSTACK=[2,chaine(b.blocs,i)]};
    switch(b.k){
      case 'rouler':i=pose(MB+(b.t?'move_direction_with_time':'move_direction_with_rpm'),pere,{},{DIRECTION:[b.d,null]});valeur(i,'POWER',b.v);if(b.t)valeur(i,'TIME',b.t);return i;
      case 'cm':i=pose(MB+'move_straight_with_cm_and_inch',pere,{},{DIRECTION:[b.d,null],fieldMenu_3:['cm',null]});valeur(i,'POWER',b.v);return i;
      // Dans mBlock, la valeur « cw » de ce bloc correspond à « gauche ».
      case 'pivoter':i=pose(MB+'cw_and_ccw_with_angle',pere,{},{fieldMenu_1:[b.d==='gauche'?'cw':'ccw',null]});valeur(i,'ANGLE',b.v);return i;
      case 'arreter':return pose(MB+'encoder_motor_stop',pere,{},{fieldMenu_1:['ALL',null]});
      case 'attendre':i=pose('control_wait',pere);valeur(i,'DURATION',b.v);return i;
      case 'attendreque':i=pose('control_wait_until',pere);blocs[i].inputs.CONDITION=[2,rond(b.c,i)];return i;
      case 'toujours':i=pose('control_forever',pere);dedans();return i;
      case 'repeter':i=pose('control_repeat',pere);valeur(i,'TIMES',b.v);dedans();return i;
      case 'jusqua':i=pose('control_repeat_until',pere);blocs[i].inputs.CONDITION=[2,rond(b.c,i)];dedans();return i;
      case 'si':i=pose(b.sinon?'control_if_else':'control_if',pere);blocs[i].inputs.CONDITION=[2,rond(b.c,i)];dedans();if(b.sinon)blocs[i].inputs.SUBSTACK2=[2,chaine(b.sinon,i)];return i;
      case 'afficher':i=pose(CP+'display_println',pere);if(b.v)valeur(i,'string_2',b.v,10);else blocs[i].inputs.string_2=[1,[10,b.txt]];return i;
      case 'effacer':return pose(CP+'display_clear',pere);
      case 'led':o=CP+(b.t?'led_show_single_with_color_and_time_2':'led_show_single_with_color_2');i=pose(o,pere);menu(o,'fieldMenu_1','"all"',i);blocs[i].inputs.color_1=[1,[9,b.c]];if(b.t)valeur(i,'number_3',b.t);return i;
      case 'ledoff':o=CP+'led_off_2';i=pose(o,pere);menu(o,'fieldMenu_1','"all"',i);return i;
      case 'bip':i=pose(CP+'play_buzzer_tone_with_time',pere);valeur(i,'number_1',b.v);valeur(i,'number_2',b.t);return i;
      case 'volume':i=pose(CP+'set_volume',pere);valeur(i,'number_1',b.v);return i;
      case 'mettre':i=pose('data_setvariableto',pere,{},{VARIABLE:[b.x,vars[b.x]]});valeur(i,'VALUE',b.v,10);return i;
      case 'ajouter':i=pose('data_changevariableby',pere,{},{VARIABLE:[b.x,vars[b.x]]});valeur(i,'VALUE',b.v);return i;
      case 'chrono0':return pose(CP+'timer_reset',pere);
    }
    throw Error('Bloc inconnu.');
  }
  p.scripts.forEach((s,n)=>{
    const h=s.k==='demarrage'?pose(CP+'when_launch',null):s.k==='bouton'?pose(CP+'when_button_press',null,{},{fieldMenu_2:[s.v,null]}):pose(CP+'when_direction_key_press',null,{},{fieldMenu_2:[s.v,null]});
    Object.assign(blocs[h],{topLevel:true,x:60+n*440,y:60});blocs[h].next=chaine(s.blocs,h);
  });
  return {blocs,vars,nombre:Object.values(blocs).filter(b=>!b.shadow).length};
}
const FOND='<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><rect width="480" height="360" fill="#fff"/></svg>',FOND_ID='1737f3fa2c2a7ef62b382455f3097ee9';
const PION='<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"><rect width="2" height="2" fill="none"/></svg>',PION_ID='fe2bba70585fa5a1a1cee59175779d4f';
function projet(source){
  const f=fabriquer(analyser(source)),ext=['mbot2','cyberpi_mbuild_ultrasonic2','mbuild_quad_color_sensor'];
  const costume=(i,name,x,y)=>[{assetId:i,name,bitmapResolution:1,md5ext:i+'.svg',dataFormat:'svg',rotationCenterX:x,rotationCenterY:y}];
  const commun={lists:{},broadcasts:{},comments:{},currentCostume:0,sounds:[],volume:100};
  const json={targets:[
    {isStage:true,name:'Stage',variables:Object.fromEntries(Object.entries(f.vars).map(([n,i])=>[i,[n,'0']])),...commun,blocks:{},costumes:costume(FOND_ID,'fond',240,180),layerOrder:0,tempo:60,videoTransparency:50,videoState:'off',textToSpeechLanguage:null},
    {isStage:false,name:'cyberpi',variables:{},...commun,blocks:f.blocs,costumes:costume(PION_ID,'cyberpi',1,1),layerOrder:1,visible:false,x:0,y:0,size:100,direction:90,draggable:false,rotationStyle:'all around',deviceId:'cyberpi',loadedExtIds:ext,editorMode:'block',codes:null,codeTypes:['python'],online:false}
  ],monitors:[],extensions:['cyberpi-cyberpi','mbot2-mbot2','cyberpi','mbuild'],meta:{semver:'3.0.0',vm:'1.2.8',agent:'JARVIS'}};
  const e=(i,name,deviceId,isEditing)=>({id:i,name,deviceId,codeTypes:['python'],editorMode:'block',online:false,isEditing});
  const etat={spritesState:{jarvisscene:e('jarvisscene','Stage',null,false),jarviscyberpi:e('jarviscyberpi','cyberpi','cyberpi',true)},
    extensions:{cyberpi:{isScratch:false,version:'1.1.28'},mbot2:{isScratch:false,version:'0.0.10'},cyberpi_mbuild_ultrasonic2:{isScratch:false,version:'0.0.2'}}};
  const fichiers={'project.json':JSON.stringify(json),'mscratch.json':JSON.stringify(etat),mblock5:JSON.stringify({version:'5.4.3',createdAt:Date.now()}),[FOND_ID+'.svg']:FOND,[PION_ID+'.svg']:PION};
  return {json,nombre:f.nombre,base64:base64(zip(fichiers))};
}
/* Archive ZIP sans compression, puis base64 : rien d’autre n’est disponible dans le moteur de l’application. */
const octets=s=>Array.from(unescape(encodeURIComponent(s)),c=>c.charCodeAt(0));
const TABLE=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function zip(f){
  const sortie=[],index=[],n2=x=>[x&255,x>>>8&255],n4=x=>[...n2(x&65535),...n2(x>>>16)],pousser=(l,o)=>{for(const x of o)l.push(x)};let nb=0;
  for(const [nom,txt] of Object.entries(f)){
    const d=octets(txt),n=octets(nom);let c=0xffffffff;for(const x of d)c=TABLE[(c^x)&255]^(c>>>8);c=(c^0xffffffff)>>>0;
    const tete=[...n2(20),...n2(0x800),...n2(0),...n2(0),...n2(0x5821),...n4(c),...n4(d.length),...n4(d.length),...n2(n.length),...n2(0)],ou=sortie.length;
    pousser(sortie,[80,75,3,4,...tete,...n]);pousser(sortie,d);
    pousser(index,[80,75,1,2,...n2(20),...tete,...n2(0),...n2(0),...n2(0),...n4(0),...n4(ou),...n]);nb++;
  }
  const debut=sortie.length;pousser(sortie,index);
  pousser(sortie,[80,75,5,6,0,0,0,0,...n2(nb),...n2(nb),...n4(index.length),...n4(debut),0,0]);return sortie;
}
function base64(o){
  const A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',r=[];
  for(let i=0;i<o.length;i+=3){const x=o[i]<<16|(o[i+1]||0)<<8|(o[i+2]||0);r.push(A[x>>18],A[x>>12&63],i+1<o.length?A[x>>6&63]:'=',i+2<o.length?A[x&63]:'=')}
  return r.join('');
}
const api={projet,analyser,LANGAGE};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Blocs=api;
})(globalThis);

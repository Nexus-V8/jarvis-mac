/* L’imprimante 3D (Creality K1C et sa famille) : ce qu’elle raconte sur le réseau de la maison, traduit en français, et ce qui mérite d’être annoncé.
   Aucun réseau ici : uniquement des décisions, donc testable. Les nombres arrivent parfois en texte, et l’erreur en objet ou en simple numéro. */
(function(root){
'use strict';
const nb=x=>{const v=typeof x==='string'&&x.trim()?Number(x):x;return typeof v==='number'&&Number.isFinite(v)?v:null};
const propre=s=>String(s??'').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim();
/* « /usr/data/printer_data/gcodes/boitier_nexus_PLA_1h20m.gcode » → « boitier nexus » */
const nom=f=>propre(String(f||'').split('/').pop().replace(/\.(?:gcode|3mf|gco|bgcode)$/i,'').replace(/[_ -]+(?:PLA|PETG|ABS|ASA|TPU|PC|PA|K1C?|0\.\d+mm?|\d+h(?:\d+m)?(?:in)?|\d+m(?:in)?)(?=[_ -]|$)/gi,'').replace(/[_]+/g,' ')).slice(0,60)||'ta pièce';
function duree(s){
  s=Math.max(0,Math.round(s/60));if(s<1)return 'moins d’une minute';
  const h=Math.floor(s/60),m=s%60;return (h?h+' heure'+(h>1?'s':''):'')+(h&&m?' ':'')+(m?m+(h?'':' minute'+(m>1?'s':'')):'');
}
/* d : tout ce que l’imprimante a envoyé, à plat. */
function lire(d){
  if(!d||typeof d!=='object')return null;
  const e=nb(d.state),fichier=propre(d.printFileName),err=nb(d.err&&typeof d.err==='object'?d.err.errcode:d.err)||0,brut=nb(d.printProgress)??nb(d.dProgress);
  if(e===null&&brut===null&&!fichier)return null;
  const reste=nb(d.printLeftTime),pct=brut===null?null:Math.max(0,Math.min(100,Math.round(brut)));
  let etat='repos';
  // Elle arrondit à 100 % une minute avant la fin : tant qu’il reste du temps, ce n’est pas fini.
  if(fichier){
    if(e===2||(pct>=100&&!((e===1||e===5)&&reste>0)))etat='finie';
    else etat=e===5?'pause':e===4?'arretee':e===1?'imprime':[0,3,7,9].includes(e)&&pct>0&&pct<100?'prepare':'repos';
  }
  return {etat,pct:pct??0,reste:reste??0,piece:nom(fichier),erreur:err,filament:nb(d.materialStatus)===1&&etat==='pause',buse:Math.round(nb(d.nozzleTemp)??0),plateau:Math.round(nb(d.bedTemp0)??0)};
}
const ACTIF=['imprime','pause','prepare'];
/* « Où en est l’impression ? » */
function raconter(v){
  if(!v)return 'L’imprimante m’a répondu, mais je ne comprends pas ce qu’elle dit.';
  const q='« '+v.piece+' »',e=v.erreur?' Elle signale aussi une erreur, numéro '+v.erreur+' : regarde son écran.':'';
  if(v.etat==='imprime')return 'Ton impression '+q+' en est à '+v.pct+' pour cent. '+(v.reste>0?'Il reste environ '+duree(v.reste)+'.':'Elle ne sait pas encore combien de temps il reste.')+e;
  if(v.etat==='pause')return 'Ton impression '+q+' est en pause à '+v.pct+' pour cent'+(v.filament?', il n’y a plus de filament':'')+'.'+e;
  if(v.etat==='finie')return 'Ton impression '+q+' est finie.'+(v.plateau>45?' Attends un peu, le plateau est encore à '+v.plateau+' degrés.':'')+e;
  if(v.etat==='arretee')return 'Ton impression '+q+' a été arrêtée à '+v.pct+' pour cent.'+e;
  if(v.etat==='prepare')return 'L’imprimante prépare '+q+'.'+e;
  return 'L’imprimante ne fait rien en ce moment.'+e;
}
/* Entre deux regards, une minute peut passer : l’état « finie » a pu être manqué. a : avant, b : maintenant. Rend une phrase, ou rien. */
function nouvelle(a,b){
  if(!b)return '';
  const q='« '+((a&&ACTIF.includes(a.etat)?a.piece:b.piece))+' »';
  if(b.erreur&&b.erreur!==(a?.erreur||0)&&(ACTIF.includes(b.etat)||(a&&ACTIF.includes(a.etat))))return 'Attention, l’imprimante signale une erreur, numéro '+b.erreur+', pendant '+q+'. Va voir.';
  if(!a||!ACTIF.includes(a.etat))return '';
  if(b.etat==='pause'&&a.etat!=='pause')return b.filament?'L’imprimante n’a plus de filament. '+q+' est en pause à '+b.pct+' pour cent.':'L’impression '+q+' est en pause à '+b.pct+' pour cent.';
  if(ACTIF.includes(b.etat))return '';
  const presque=a.pct>=97||(a.reste>0&&a.reste<150);
  if(b.etat==='finie'||(b.etat==='repos'&&presque))return 'L’impression '+q+' est finie !'+(b.plateau>45?' Laisse refroidir le plateau, il est à '+b.plateau+' degrés.':'');
  return 'L’impression '+q+' s’est arrêtée à '+Math.max(a.pct,b.pct>=100?0:b.pct)+' pour cent. Va voir si elle est ratée.';
}
const api={lire,raconter,nouvelle,duree,nom,actif:v=>!!v&&ACTIF.includes(v.etat)};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Imprimante=api;
})(globalThis);

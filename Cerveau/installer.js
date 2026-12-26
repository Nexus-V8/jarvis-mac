/* Installer un logiciel : retrouver son nom, choisir le bon téléchargement pour ce Mac.
   La liste des noms vient du catalogue public Homebrew Cask (licence BSD-2-Clause). L’adresse, la version
   et l’empreinte sont relues en direct au moment d’installer : jamais une adresse inventée par un modèle. */
(function(root){
'use strict';
const plier=s=>String(s).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/\+/g,'plus').replace(/[^\p{L}\p{N}]/gu,'');
const mots=s=>String(s).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().split(/[^\p{L}\p{N}+]+/u).filter(Boolean);
// Absents du catalogue : adresses officielles relevées sur le site de l’éditeur.
const OFFICIELS=[{nom:'mBlock',alias:['mblock','mblock5','mbloc','mbloque','mblocs','mblocks','embloc','emblock','aimebloc','aimeblock','hemblock','bloc','block','blocs','blocage'],
  version:'5.6.0',arm:'https://dls.makeblock.com/mblock5/arm64/V5.6.0.dmg',intel:'https://dls.makeblock.com/mblock5/darwin/V5.6.0.dmg'}];
// Noms courants à l’oral.
const ALIAS={chrome:'google-chrome',google:'google-chrome',word:'microsoft-word',excel:'microsoft-excel',powerpoint:'microsoft-powerpoint',outlook:'microsoft-outlook',teams:'microsoft-teams',office:'microsoft-office',edge:'microsoft-edge',
  vscode:'visual-studio-code',visualstudio:'visual-studio-code',arduino:'arduino-ide',creality:'creality-print',epicgames:'epic-games',epic:'epic-games',bambu:'bambu-studio',ollama:'ollama-app',docker:'docker-desktop',brave:'brave-browser',
  discorde:'discord',spoti:'spotify',vlcmediaplayer:'vlc',obsstudio:'obs',telegramme:'telegram',mincraft:'minecraft',libreofficewriter:'libreoffice'};
let liste=null,texte='';
const charger=t=>{texte=String(t||'');liste=null};
function catalogue(){
  if(!liste)liste=texte.split('\n').filter(Boolean).map(l=>{const i=l.indexOf('|'),jeton=l.slice(0,i),noms=l.slice(i+1).split(';').filter(Boolean);return {jeton,nom:noms[0]||jeton,cles:[...new Set([plier(jeton),...noms.map(plier)])].filter(Boolean),mots:[mots(jeton),...noms.map(mots)]}});
  return liste;
}
function distance(a,b,max){
  if(Math.abs(a.length-b.length)>max)return max+1;
  let p=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){const l=[i];let petit=i;for(let j=1;j<=b.length;j++){l[j]=Math.min(p[j]+1,l[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));petit=Math.min(petit,l[j])}if(petit>max)return max+1;p=l}
  return p[b.length];
}
/* sur : le nom dit est exactement celui du logiciel. Sinon JARVIS demande avant. */
function trouver(nom){
  const n=plier(nom);if(!n)return {sur:false,choix:null};
  const o=OFFICIELS.find(x=>x.alias.includes(n));if(o)return {sur:true,choix:{nom:o.nom,officiel:o}};
  const c=catalogue(),rang=(a,b)=>/@/.test(a.jeton)-/@/.test(b.jeton)||a.jeton.length-b.jeton.length||(a.jeton<b.jeton?-1:1);
  if(Object.hasOwn(ALIAS,n)){const x=c.find(x=>x.jeton===ALIAS[n]);if(x)return {sur:true,choix:x}}
  const exact=c.filter(x=>x.cles.includes(n)).sort((a,b)=>(plier(b.jeton)===n)-(plier(a.jeton)===n)||rang(a,b));
  if(exact.length)return {sur:true,choix:exact[0]};
  if(n.length<4)return {sur:false,choix:null};
  const m=mots(nom),tous=c.filter(x=>!/@/.test(x.jeton)&&x.mots.some(l=>m.every(y=>l.includes(y)))).sort(rang);
  if(tous.length)return {sur:false,choix:tous[0]};
  const max=n.length>=8?2:1;let mieux=null,d=max+1;
  if(n.length>=5)for(const x of c){if(/@/.test(x.jeton))continue;for(const k of x.cles){const e=distance(n,k,max);if(e<d||(e===d&&e<=max&&rang(x,mieux)<0)){d=e;mieux=x}}}
  return {sur:false,choix:d<=max?mieux:null};
}
const MACOS={14:'sonoma',15:'sequoia',26:'tahoe',27:'golden_gate'};
const comparer=(a,b)=>{const p=s=>String(s).split(/[^\d]+/).filter(Boolean).map(Number),x=p(a),y=p(b);for(let i=0;i<Math.max(x.length,y.length);i++){const e=(x[i]||0)-(y[i]||0);if(e)return Math.sign(e)}return 0};
const https=u=>/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(?::443)?\/[^\s"'<>\\]*$/i.test(u);
const court=s=>typeof s==='string'&&s.length<200&&!s.startsWith('/')&&!s.split('/').includes('..')&&!/[\u0000-\u001f]/.test(s);
/* Lit la fiche du catalogue pour CE Mac. Rend {url, sha256, version, app|pkg} ou {raison, page}. */
function plan(json,mac){
  const base=json&&typeof json==='object'?json:{},v=base.variations||{},nom=MACOS[mac.os]||(mac.os>27?'golden_gate':'sonoma');
  const special=mac.arm?v['arm64_'+nom]:(v[nom]||v.golden_gate||v.tahoe);
  const f={...base,...(special||{})},page=https(String(base.homepage||''))?base.homepage:'';
  const non=raison=>({raison,page});
  if(f.disabled)return non('Son éditeur ne le propose plus.');
  const arch=f.depends_on?.arch;if(Array.isArray(arch)&&arch.length&&!arch.some(x=>String(x.type||x).startsWith(mac.arm?'arm':'intel')||(!mac.arm&&/x86/.test(String(x.type||x)))))return non('Il n’existe pas pour ce modèle de Mac.');
  const min=f.depends_on?.macos?.['>='];if(Array.isArray(min)&&min[0]&&comparer(mac.os,String(min[0]).split('.')[0])<0)return non('Il lui faut un macOS plus récent.');
  if(!https(String(f.url||''))||(f.url_specs&&(f.url_specs.using||f.url_specs.data)))return non('');
  const a=Array.isArray(f.artifacts)?f.artifacts:[],app=a.find(x=>x&&x.app)?.app,pkg=a.find(x=>x&&x.pkg)?.pkg;
  if(a.some(x=>x&&(x.installer||x.suite))||(f.container&&f.container.nested))return non('');
  const r={url:f.url,sha256:/^[0-9a-f]{64}$/.test(f.sha256)?f.sha256:'',version:String(f.version||'').split(',')[0].slice(0,40)};
  if(Array.isArray(app)&&court(app[0])&&/\.app$/.test(app[0])){
    const cible=String((app[1]&&app[1].target)||app[0]).split('/').pop();
    return court(cible)&&/\.app$/.test(cible)?{...r,app:app[0],cible}:non('');
  }
  if(Array.isArray(pkg)&&court(pkg[0])&&/\.m?pkg$/.test(pkg[0]))return {...r,pkg:pkg[0]};
  return non('');
}
const officiel=(o,mac)=>({url:mac.arm?o.arm:o.intel,sha256:'',version:o.version,app:'',cible:o.nom+'.app'});
/* Résultats de l’App Store : seulement une vraie correspondance de nom, et gratuit ou payant à dire. */
function boutique(json,nom){
  const n=plier(nom),l=Array.isArray(json?.results)?json.results:[];
  const x=l.find(x=>plier(x.trackName)===n)||l.find(x=>n.length>=4&&mots(x.trackName).slice(0,mots(nom).length).join()===mots(nom).join());
  return x&&/^\d{5,12}$/.test(String(x.trackId))?{id:String(x.trackId),nom:String(x.trackName).slice(0,60),prix:Number(x.price)||0}:null;
}
const api={charger,trouver,plan,officiel,boutique,comparer,plier};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Installation=api;
})(globalThis);

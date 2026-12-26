/* Santé et sommeil. Tout reste sur ce Mac : les calculs sont faits ici, et seul le petit cerveau local peut commenter.
   Rien ne va jamais vers Claude, ChatGPT ou Gemini, ni dans la mémoire des conversations.
   Le fichier vient de l’iPhone (raccourci « Ma santé »). Ce n’est pas un avis médical, et JARVIS n’en donne pas. */
(function(root){
'use strict';
const plier=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').replace(/’/g,"'").replace(/[\s\u00a0\u202f]+/g,' ').trim();
const H=3600e3,MOIS={jan:0,fev:1,feb:1,mar:2,avr:3,apr:3,mai:4,may:4,juin:5,jun:5,juil:6,jul:6,aou:7,aug:7,sep:8,oct:9,nov:10,dec:11};
/* « 25 déc. 2026 à 06:12 », « Dec 25, 2026 at 6:12 AM », « 25/12/2026 06:12 », « 2026-12-25T06:12:00+04:00 » : l’iPhone écrit dans sa langue. */
function date(s){
  const f=plier(s);let m;
  if(m=f.match(/^(\d{4})-(\d\d)-(\d\d)(?:t| )(\d\d):(\d\d)(?::(\d\d))?(?:\.\d+)?(z| ?[+-]\d\d:?\d\d)?$/)){if(m[7]){const t=Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]||'00'}${m[7]==='z'?'Z':m[7].trim().replace(/(\d\d)(\d\d)$/,(x,a,b)=>a+':'+b)}`);return isNaN(t)?0:t}return new Date(+m[1],m[2]-1,+m[3],+m[4],+m[5]).getTime()}
  const h=f.match(/(\d{1,2})[:h](\d\d)(?::\d\d)?(?: ?([ap])\.?m)?/);if(!h)return 0;
  let heure=+h[1];if(h[3]==='p'&&heure<12)heure+=12;if(h[3]==='a'&&heure===12)heure=0;
  const r=f.replace(h[0],' ');let j,mo,a;
  if(m=r.match(/(\d{1,2})(?:er)? ([a-z]{3,9})\.? (\d{4})/)){j=+m[1];mo=m[2];a=+m[3]}
  else if(m=r.match(/([a-z]{3,9})\.? (\d{1,2}),? (\d{4})/)){j=+m[2];mo=m[1];a=+m[3]}
  else if(m=r.match(/(\d{1,2})[\/.](\d{1,2})[\/.](\d{2,4})/)){j=+m[1];mo=+m[2]-1;a=+m[3];if(a<100)a+=2000}
  else return 0;
  if(typeof mo==='string')mo=MOIS[Object.keys(MOIS).find(x=>mo.startsWith(x))];
  return mo===undefined||mo>11||j<1||j>31||heure>23?0:new Date(a,mo,j,heure,+h[2]).getTime();
}
const phase=s=>{const f=plier(s);return /reveil|eveil|awake/.test(f)?'eveil':/au lit|in bed/.test(f)?'lit':/paradoxal|\brem\b/.test(f)?'paradoxal':/profond|deep/.test(f)?'profond':/lent|leger|core/.test(f)?'lent':'dort'};
const nombre=s=>parseFloat(String(s).replace(/[\s\u00a0\u202f](?=\d{3}(?!\d))/g,'').replace(',','.'));
function lire(texte){
  const l=String(texte||'').replace(/^\ufeff/,'').replace(/\r\n?/g,'\n').split('\n');
  if(!/^JARVIS SANTE 1/.test(l[0]||''))throw Error('Ce fichier de santé ne vient pas du bon raccourci.');
  const t={},ordre=['sommeil','coeur','repos','pas'];let ou='',quoi='';
  for(const x of l.slice(2)){
    const m=x.match(/^@([a-z]+)$/);
    if(m){if(ordre.includes(m[1])){ou=m[1];t[ou]={};quoi=''}else{quoi=m[1];if(t[ou])t[ou][quoi]=[]}continue}
    if(quoi&&x.trim())t[ou]?.[quoi]?.push(x.trim());
  }
  // Une liste plus courte que l’autre voudrait dire que les lignes ne se correspondent plus : on préfère ne rien dire de faux.
  const lignes=(k,...c)=>{const x=t[k]||{},n=(x[c[0]]||[]).length;return c.every(y=>(x[y]||[]).length===n)?x[c[0]]?.map((_,i)=>c.map(y=>x[y][i]))||[]:[]};
  const pas={};for(const [v,s] of lignes('pas','value','source')){const n=nombre(v);if(n>0)pas[s]=(pas[s]||0)+n}
  const pouls=k=>lignes(k,'value','start').map(([v,d])=>({t:date(d),v:nombre(v)})).filter(x=>x.t&&x.v>20&&x.v<260).sort((a,b)=>a.t-b.t);
  return {date:date(l[1]),sommeil:lignes('sommeil','value','start','end').map(([v,d,f])=>({p:phase(v),d:date(d),f:date(f)})).filter(x=>x.d&&x.f>x.d&&x.f-x.d<24*H).sort((a,b)=>a.d-b.d),
    coeur:pouls('coeur'),repos:pouls('repos'),pas:Math.round(Math.max(0,...Object.values(pas)))};   // la montre et l’iPhone comptent les mêmes pas : on ne les additionne pas
}
const union=l=>{let n=0,fin=0;for(const x of [...l].sort((a,b)=>a.d-b.d)){const d=Math.max(x.d,fin);if(x.f>d)n+=x.f-d;fin=Math.max(fin,x.f)}return n};
/* Les nuits, de la plus ancienne à la plus récente. Une nuit : le plus long sommeil qui finit ce jour-là. */
function nuits(s){
  const blocs=[];for(const x of s.filter(x=>!['eveil','lit'].includes(x.p))){const b=blocs.at(-1);if(b&&x.d-b.f<=2*H){b.l.push(x);b.f=Math.max(b.f,x.f)}else blocs.push({l:[x],d:x.d,f:x.f})}
  const jours={};
  for(const b of blocs){b.dormi=union(b.l);b.reveils=s.filter(x=>x.p==='eveil'&&x.d>=b.d&&x.f<=b.f&&x.f-x.d>=5*60e3).length;b.phases={};for(const p of ['profond','paradoxal','lent']){const y=union(b.l.filter(x=>x.p===p));if(y)b.phases[p]=y}
    const j=new Date(b.f);const k=[j.getFullYear(),j.getMonth(),j.getDate()].join('-');if(!jours[k]||b.dormi>jours[k].dormi)jours[k]=b}
  return Object.values(jours).filter(b=>b.dormi>=2*H).sort((a,b)=>a.f-b.f);
}
const duree=ms=>{const m=Math.round(ms/60e3),h=Math.floor(m/60),r=m%60;return h?h+' heure'+(h>1?'s':'')+(r?' '+r:''):r+' minute'+(r>1?'s':'')};
const heure=t=>{const d=new Date(t);return d.getHours()+' heure'+(d.getHours()>1?'s':'')+(d.getMinutes()?' '+d.getMinutes():'')};
const jour=(t,ici)=>new Date(t).toDateString()===new Date(ici).toDateString();
const age=(t,ici)=>{const m=(ici-t)/60e3;return m<90?'il y a '+Math.max(1,Math.round(m))+' minutes':m<36*60?'il y a '+Math.round(m/60)+' heures':'il y a '+Math.round(m/1440)+' jours'};
const moyenne=l=>l.reduce((a,b)=>a+b,0)/l.length;
const RELANCE='Ouvre le raccourci « Ma santé » sur ton iPhone, et redemande-moi.';
function sommeil(v,ici,court){
  const n=nuits(v.sommeil),b=n.at(-1);
  if(!b)return 'Je n’ai aucune nuit pour l’instant. Il faut dormir avec ta montre, et avoir activé le suivi du sommeil.';
  const cette=jour(b.f,ici);let s=(cette?'Cette nuit, tu as':'Je n’ai pas encore la nuit dernière. La plus récente, '+age(b.f,ici)+' : tu as')+' dormi '+duree(b.dormi)+', de '+heure(b.d)+' à '+heure(b.f)+'.';
  if(court)return s;
  const p=b.phases;if(p.profond||p.paradoxal)s+=' Dont '+[p.profond&&duree(p.profond)+' de sommeil profond',p.paradoxal&&duree(p.paradoxal)+' de sommeil paradoxal'].filter(Boolean).join(' et ')+'.';
  if(b.reveils)s+=' Tu t’es réveillé '+(b.reveils===1?'une fois':b.reveils+' fois')+'.';
  const autres=n.slice(0,-1).map(x=>x.dormi);
  if(autres.length>=3){const e=b.dormi-moyenne(autres);s+=Math.abs(e)<15*60e3?' C’est comme d’habitude.':' C’est '+duree(Math.abs(e))+' de '+(e>0?'plus':'moins')+' que ta moyenne de la semaine.'}
  return cette?s:s+' '+RELANCE;
}
function coeur(v,ici){
  const l=v.coeur.filter(x=>ici-x.t<24*H),d=l.at(-1),r=v.repos.at(-1);if(!d&&!r)return 'Je n’ai pas de mesure du cœur. '+RELANCE;
  let s='';if(d)s='Ta dernière mesure : '+Math.round(d.v)+' battements par minute, '+age(d.t,ici)+'.'+(l.length>5?' Sur un jour, entre '+Math.round(Math.min(...l.map(x=>x.v)))+' et '+Math.round(Math.max(...l.map(x=>x.v)))+'.':'');
  if(r)s+=(s?' ':'')+'Au repos : '+Math.round(r.v)+'.';return s;
}
const pas=(v,ici)=>!jour(v.date,ici)?'Je n’ai pas encore les pas d’aujourd’hui. '+RELANCE:v.pas?'Aujourd’hui, '+v.pas+' pas, comptés '+age(v.date,ici)+'.':'Je n’ai pas de pas pour aujourd’hui. '+RELANCE;
/* De quoi parle-t-il ? Large exprès : une question sur SA santé ne doit jamais partir vers un cerveau en ligne. */
function sujet(q){
  const f=plier(q).replace(/[?!.,«»"]/g,' ').replace(/\s+/g,' ').trim();
  if(/^(?:connecte|relie|branche|configure|prepare|installe|ajoute|synchronise)(?:[- ]toi)?(?:[- ]moi)? (?:a |avec )?(?:l'app(?:lication)? |le raccourci )?(?:ma |mon |mes |la )?(?:sante|apple watch|montre|sommeil|donnees de sante)(?: apple)?$/.test(f))return 'relier';
  if(/^raconte(?:-| )moi ma nuit$/.test(f))return '';   // « raconte-moi ma nuit » : le résumé du réveil, comme avant
  if(/^(?:mets?|met|regle|lance|ouvre|cree|code|programme|dessine|cherche)\b/.test(f))return '';
  // Un message à dicter, une note, ou une simple confidence (« j’ai mal dormi ») : ce n’est pas une question sur ses chiffres.
  if(/\b(?:envoie|ecris|reponds|message|mail|rappelle|retiens|note)\b|\b(?:dis|dit)(?! moi|-moi)\b/.test(f))return '';
  if(!/\?\s*$/.test(String(q))&&!/\b(?:combien|est-ce|comment|quel(?:le|s|les)?|montre-moi|donne|dis[- ]moi|analyse|resume|pourquoi|regarde|raconte|compare|parle-moi|c'est quoi|ai-je|t'en penses|tu en penses)\b|^(?:et )?(?:ma|mon|mes)\b/.test(f))return '';
  if(/\bma (?:derniere )?nuit\b|\bmon sommeil\b|\bmes nuits\b|\bj'ai (?:bien |mal |assez |beaucoup |peu |trop |combien (?:d'heures )?)?dormi\b|\bcombien (?:d'heures |de temps )?(?:est-ce que )?(?:j'ai|ai-je) dormi\b|\bje (?:dors|me reveille|m'endors)\b|\bmes phases\b|\bmon score de sommeil\b|\bmes reveils\b/.test(f))return 'sommeil';
  if(/\bmon (?:coeur|pouls|rythme cardiaque|cardio)\b|\bma (?:frequence|tension)(?: cardiaque)?\b|\bmes battements\b/.test(f))return 'coeur';
  if(/\bmes pas\b|\b(?:combien de pas|nombre de pas)\b|\bj'ai (?:beaucoup |assez |combien )?marche\b/.test(f)&&!/\bmes pas de\b/.test(f))return 'pas';
  if(/\bma sante\b|\bmes donnees de sante\b|\b(?:mon|ma) (?:apple watch|montre) (?:dit|a mesure|donne)\b|\bma forme\b/.test(f))return 'tout';
  return /\bpourquoi\b.*\bje (?:suis|me sens)\b.*\b(?:fatigue|creve|epuise)/.test(f)?'sommeil':'';
}
const discute=q=>/\b(?:pourquoi|conseils?|analyse|qu'est-ce que tu en penses|t'en penses quoi|ameliore|mieux dormir|normal|grave|c'est bien|explique|comment (?:mieux|faire)|fatigue|inquiet|que faire)/.test(plier(q));
function raconter(q,v,ici){
  const s=sujet(q);if(s==='coeur')return coeur(v,ici);if(s==='pas')return pas(v,ici);if(s==='tout')return [sommeil(v,ici,true),coeur(v,ici),v.pas&&jour(v.date,ici)?pas(v,ici):''].filter(Boolean).join(' ');
  return sommeil(v,ici);
}
const LOCAL=`Tu es l'assistant personnel de {{prenom}}. Tu parles de son sommeil et de sa forme avec les chiffres fournis, déjà calculés.
Réponds en français simple, trois phrases au plus, à voix haute : pas de liste, pas de symbole. N'invente aucun chiffre.
Tu n'es pas médecin : aucun diagnostic, aucun médicament, aucun régime. Une astuce simple et sûre au plus.
Si quelque chose l'inquiète ou dure, dis-lui d'en parler à un adulte de confiance ou à un médecin.`;
const api={lire,nuits,raconter,sujet,discute,date,LOCAL};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Sante=api;
})(typeof globalThis!=='undefined'?globalThis:this);

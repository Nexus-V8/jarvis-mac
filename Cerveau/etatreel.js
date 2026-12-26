/* « Tu faisais quoi ? » « Où en est l'installation ? » : la réponse vient de ce qui tourne VRAIMENT, jamais de la mémoire de l'IA.
   Ce fichier compose la phrase à partir de faits qu'on lui donne (ce Mac, l'équipe, ce qui a été coupé, le dernier échange).
   Il ne lit rien et ne lance rien. Tourne dans l'application et dans Node pour les tests. */
(function(root){
'use strict';
const MIN=60e3,H=60*MIN;
const propre=(s,n=200)=>String(s??'').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
const fin=s=>/[.!?…»]$/.test(s)?s:s+'.';
/* « à l'instant », « il y a 3 minutes », « il y a 2 heures ». */
function ilYa(ms){
  const s=Math.max(0,ms)/1000;
  if(s<90)return 'à l’instant';
  const m=Math.round(s/60);if(m<60)return 'il y a '+m+' minute'+(m>1?'s':'');
  const h=Math.round(s/3600);if(h<48)return 'il y a '+h+' heure'+(h>1?'s':'');
  return 'il y a '+Math.round(s/86400)+' jours';
}
/* mac : {installation, derniere, telephone, minuteurs}, ou null si ce Mac n'a pas répondu.
   equipe : une phrase par agent qui travaille. coupure : {q, dit, t}, ce qui a été interrompu. dernier : {q, r, t}, le dernier échange. */
function composer({mac=null,equipe=[],coupure=null,dernier=null,maintenant=Date.now()}={}){
  const l=[],coupe=!!coupure&&maintenant-coupure.t<2*H&&maintenant>=coupure.t;   // une coupure trop vieille ne compte plus
  if(coupe){
    const q=propre(coupure.q,110),d=propre(coupure.dit,150);
    l.push('On m’a coupée '+ilYa(maintenant-coupure.t)+', pendant que je te répondais'+(q?' à « '+q+' »':'')+(d?'. J’étais en train de dire : « '+d+' »':'')+'.');
  }
  const vrai=[];
  if(mac){
    if(mac.installation)vrai.push(fin(propre(mac.installation,200)));
    if(mac.telephone)vrai.push(fin(propre(mac.telephone,200)));
    if(+mac.minuteurs>0)vrai.push(+mac.minuteurs>1?mac.minuteurs+' minuteurs tournent.':'Un minuteur tourne.');
  }
  for(const e of Array.isArray(equipe)?equipe.slice(0,5):[])if(propre(e))vrai.push(fin(propre(e,200)));
  if(!mac)l.push('Je n’arrive pas à lire ce qui tourne sur ce Mac pour l’instant.'+(vrai.length?' Côté équipe : '+vrai.join(' '):''));
  else if(vrai.length)l.push('En ce moment : '+vrai.join(' '));
  else l.push('Rien ne tourne en ce moment.');
  if(mac&&mac.derniere&&!mac.installation)l.push(fin(propre(mac.derniere,260)));
  if(!coupe&&dernier&&dernier.q)l.push('Ta dernière demande : « '+propre(dernier.q,110)+' »'+(dernier.t?', '+ilYa(maintenant-dernier.t):'')+'.');
  return l.join(' ').slice(0,900);
}
/* Les façons de demander, reconnues sur la phrase pliée (sans accents ni majuscules). */
const QUESTIONS=[
  /^(?:et )?(?:(?:tu |t')(?:faisais|fais|etais en train de faire|es en train de faire)|faisais) quoi(?: (?:avant|la|alors|tout a l'heure|encore|en ce moment|maintenant|donc))*$/,
  /^(?:et )?qu'est-ce que (?:tu |t')?(?:faisais|fais|etais en train de faire|es en train de faire)(?: (?:avant|la|alors|tout a l'heure|encore|en ce moment|maintenant|donc))*$/,
  /^(?:et )?(?:tu |t')en (?:etais|es) (?:ou|rendue?)(?: (?:avant|la|alors|donc))*$|^(?:et )?ou (?:tu |t')?en (?:etais|es)(?:-tu)?(?: rendue?)?(?: (?:avant|la|alors|donc))*$/,
  /^(?:et )?(?:tu )?(?:travailles?|bosses?) sur quoi(?: (?:la|alors|en ce moment|maintenant))*$/
];
const INSTALLATION=[
  /^(?:et )?(?:ou en est|ca en est ou|elle en est ou|il en est ou|ou ca en est|ou elle en est|ou il en est|ca avance)(?: (?:donc|alors|enfin))? (?:l'|le |la |mon |ma |notre |cette |cet )?(?:installation|telechargement|install)(?: (?:de|du|d'|des|pour) .+)?$/,
  /^(?:et )?(?:l'|le |la |mon |ma )?(?:installation|telechargement)(?: (?:de|du|d'|des|pour) .+)? (?:en est ou|avance(?: bien| toujours| encore)?|est (?:finie?|terminee?|prete)|est-elle (?:finie?|terminee?)|se passe bien|c'est fini|ca avance)$/,
  /^(?:ca y est|c'est bon),? (?:c'est |elle est |il est )?(?:installe|installee|fini|finie|termine|terminee|pret|prete)$/,
  /^(?:et )?(?:ca y est )?c'est (?:fini|termine|installe|pret)(?: encore)? (?:l'|le |la )?(?:installation|telechargement)(?: (?:de|du|d'|des|pour) .+)?$/
];
const est=(f,l)=>l.some(r=>r.test(f));
const api={composer,ilYa,QUESTIONS,INSTALLATION,etatReel:f=>est(f,QUESTIONS),installation:f=>est(f,INSTALLATION)};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.EtatReel=api;
})(globalThis);

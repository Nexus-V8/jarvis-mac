/* La mémoire de JARVIS : ce qu'il sait de l'utilisateur, et comment l'utilisateur veut qu'il lui parle.
   - Les notes restent des PHRASES (c'est le format du fichier). Le mot-clé, la date et le rang « préférence » sont rangés à côté.
   - Une info plus récente sur le même sujet REMPLACE l'ancienne : « son robot s'appelle Bolt » efface « Pixel ».
   - Toutes les notes ne partent pas à chaque demande : celles qui parlent du sujet, les plus récentes, et les préférences.
   - Un retour de l'utilisateur (« arrête les blagues ») devient une préférence, reconnue par du CODE, jamais par le modèle.
   - Sa santé n'entre jamais dans une note, et un secret non plus.
   Ce fichier ne lit ni n'écrit rien : il range des phrases. Tourne dans l'application et dans Node pour les tests. */
(function(root){
'use strict';
const plier=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[’‘`´]/g,"'").replace(/\s+/g,' ').trim();
const propre=s=>String(s??'').normalize('NFC').replace(/[’`]/g,"'").replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim();
const CAP=150,MAX=200,PREFS_MAX=20;

/* Sa santé et son sommeil : jamais en mémoire (ni en note, ni envoyés à un cerveau en ligne à chaque demande). */
const SANTE=/\b(?:sommeil|dormi\w*|insomnies?|(?:dort|dors|dormir)(?: \w+){0,2} (?:mal|peu|trop|tard|pas)|medicaments?|traitements?|maladies?|malade|diabet\w*|asthm\w*|allergi\w*|depress\w*|anxiet\w*|angoisses?|douleurs?|migraines?|fievre|tension(?: \w+){0,2} (?:arterielle|haute|basse|elevee)|c(?:oe|œ)ur|cardiaque|pouls|bpm|ordonnances?|medecins?|docteurs?|hopital|operation|chirurgie|vaccin\w*|handicap\w*|symptomes?|sante|cholesterol|epilepsie|tdah|autis\w*|dyslexi\w*)\b|\bmal (?:a|au|aux|de|dans)\b/;
const prive=texte=>SANTE.test(plier(texte));

const MOTS_VIDES=new Set('avec dans pour sans cette tout tous toute toutes plus tres comme mais alors donc parce quand comment pourquoi quel quelle quels quelles faire fais peux veux dire dis encore aussi cela cest ici elle elles nous vous leur leurs mon mes ton tes ses notre votre sont etre avoir suis fait quoi chose choses faut doit'.split(' '));
const motsDe=s=>[...new Set(plier(s).split(/[^\p{L}\d]+/u).filter(x=>x.length>=4&&!MOTS_VIDES.has(x)))];
/* « robot.nom », « ecole »… : un mot-clé court et propre, ou rien. */
/* « Oublie Léa » : les mots qui comptent. Quatre lettres ou plus, ou trois lettres si ce n'est pas un petit mot de liaison (un prénom comme Léa). */
const COURTS=new Set('les des une que qui son mon ton sur pas pour dans est ses mes tes aux par ces cet ils eux nos vos mais car'.split(' '));
const motsOubli=a=>plier(a).split(/[^\p{L}\d]+/u).filter(x=>x.length>=4||(x.length===3&&!COURTS.has(x)));
const cleDe=k=>plier(k).replace(/[^a-z0-9.]+/g,'-').replace(/^[-.]+|[-.]+$/g,'').slice(0,40);

function creerNotes(){
  let notes=[],meta={};
  const est=n=>meta[plier(n)]||{};
  const pref=n=>est(n).c==='pref';
  const oubliable=()=>{const i=notes.findIndex(n=>!pref(n));return i>=0?i:0};
  return {
    importer(ns,ms){
      notes=(Array.isArray(ns)?ns:[]).filter(x=>typeof x==='string'&&x.trim()).map(x=>propre(x).slice(0,MAX)).filter((x,i,l)=>l.findIndex(y=>plier(y)===plier(x))===i).slice(-CAP);
      meta={};
      if(ms&&typeof ms==='object')for(const n of notes){const f=ms[plier(n)];if(f&&typeof f==='object')meta[plier(n)]={k:cleDe(f.k),c:f.c==='pref'?'pref':'',d:Number.isFinite(+f.d)?+f.d:0}}
    },
    exporter:()=>({notes:[...notes],meta:{...meta}}),
    liste:()=>[...notes],
    faits:()=>notes.filter(n=>!pref(n)),
    vide:()=>!notes.length,
    vider(){notes=[];meta={}},
    /* Ajoute une note. Même mot-clé : la nouvelle remplace l'ancienne. Même phrase : rien de plus. */
    ajouter(texte,{cle='',cat='',date=Date.now()}={}){
      const s=propre(texte).slice(0,MAX),n=plier(s),k=cleDe(cle);
      if(!s)return false;
      if(k){notes=notes.filter(x=>est(x).k!==k);}
      else if(notes.some(x=>plier(x)===n))return false;
      notes=notes.filter(x=>plier(x)!==n);
      notes.push(s);if(k||cat==='pref')meta[n]={k,c:cat==='pref'?'pref':'',d:date};   // une fiche seulement quand il y a un mot-clé ou une préférence
      while(notes.filter(pref).length>PREFS_MAX){const i=notes.findIndex(pref);delete meta[plier(notes[i])];notes.splice(i,1)}
      while(notes.length>CAP){const i=oubliable();delete meta[plier(notes[i])];notes.splice(i,1)}
      for(const x of Object.keys(meta))if(!notes.some(y=>plier(y)===x))delete meta[x];
      return true;
    },
    /* « Oublie ça » : toutes les notes qui contiennent tous les mots longs de la demande. Rend le nombre oublié. */
    oublier(a){
      const m=motsOubli(a),avant=notes.length;
      notes=notes.filter(x=>!m.length||!m.every(y=>plier(x).includes(y)));
      for(const x of Object.keys(meta))if(!notes.some(y=>plier(y)===x))delete meta[x];
      return avant-notes.length;
    },
    /* Ce qui part avec la demande : les préférences d'abord, puis assez de notes pour rester sous « max » caractères.
       Quand tout tient, tout part (comme avant). Sinon : les notes qui parlent du sujet, puis les plus récentes. */
    choisir(question='',{max=3000}={}){
      const prefs=notes.filter(pref),autres=notes.filter(n=>!pref(n));
      const place=Math.max(400,max-prefs.join('\n- ').length);
      if(autres.join('\n- ').length<=place)return {prefs,faits:autres};
      const mots=motsDe(question);
      const note=autres.map((n,i)=>{const f=plier(n);return {n,i,score:mots.reduce((a,m)=>a+(f.includes(m)?10:0),0)+i/autres.length}});   // les notes du sujet d'abord, puis les plus récentes
      const pris=new Set();let total=0;
      for(const x of [...note].sort((a,b)=>b.score-a.score)){if(total+x.n.length+3>place)continue;pris.add(x.i);total+=x.n.length+3}
      return {prefs,faits:autres.filter((_,i)=>pris.has(i))};
    },
    /* Le bloc de texte donné au modèle. */
    texte(question='',opts){
      const {prefs,faits}=this.choisir(question,opts);
      return (prefs.length?'Comment {{prenom}} veut que tu lui parles (à respecter toujours, même si ça change ton habitude) :\n- '+prefs.join('\n- ')+'\n\n':'')
        +(faits.length?'Ce que tu sais de {{prenom}} :\n- '+faits.join('\n- ')+'\n\n':'');
    },
    /* Pour l'équipe : ses notes (jamais ses préférences de voix), en une ligne. */
    resume:()=>notes.filter(n=>!pref(n)).join(' ; ')
  };
}

/* Les retours de l'utilisateur sur sa façon de parler. Reconnus par du code, sur toute la phrase : « arrête les blagues » est une préférence,
   « raconte-moi une blague » est une demande. Rend {texte, cle, dire} ou rien. */
const PREFERENCES=[
  {cle:'blagues',re:/^(?:arrete|stop|cesse) (?:de |d'|les |tes )?(?:faire |raconter |dire )?(?:(?:des |tes |les )?(?:blagues?|vannes?|plaisanteries?)|rigoler)$|^(?:plus|pas|sans) de (?:blagues?|vannes?)$|^(?:sois|reste) (?:plus )?serieu(?:x|se)$/,texte:'Pas de blagues : reste sérieuse.',dire:'J’arrête les blagues.'},
  {cle:'blagues',re:/^(?:fais|dis|raconte)(?:[- ]moi)? plus de (?:blagues?|vannes?)$|^(?:sois|reste) (?:plus )?(?:drole|marrante|rigolote)$|^(?:continue|remets?) (?:les|tes) (?:blagues?|vannes?)$/,texte:'Tu peux faire des blagues légères quand ça s’y prête.',dire:'Les blagues reviennent, je me lâche un peu.'},
  {cle:'longueur',re:/^(?:parle|reponds?|explique) moins$|^(?:sois|reste) (?:plus )?(?:courte?|breve|concise)$|^(?:tu )?(?:parles|bavardes|en fais) trop$|^(?:t'es|tu es) trop (?:bavard\w*|long\w*)$|^moins de blabla$|^(?:reponds?|parle) (?:plus )?(?:court|brievement)$/,texte:'Réponds très court : une phrase quand c’est possible.',dire:'Je ferai plus court.'},
  {cle:'longueur',re:/^(?:reponds?|parle|explique)(?:[- ]moi)? toujours (?:plus )?en detail$|^(?:donne|fais)(?:[- ]moi)? toujours plus de details$|^(?:sois|reste) toujours (?:plus )?(?:detaillee?|precise)$/,texte:'Donne plus de détails dans tes réponses.',dire:'Je donnerai plus de détails à partir de maintenant.'},
  {cle:'forme',re:/^(?:vouvoie|vouvoyez)(?:[- ]moi)?$/,texte:'Vouvoiement : dis « vous ».',dire:'Je vous vouvoie, à partir de maintenant.'},
  {cle:'forme',re:/^(?:tutoie|tutoyez)(?:[- ]moi)?$|^(?:ne me vouvoie pas|arrete de me vouvoyer)$/,texte:'Tutoiement : dis « tu ».',dire:'On se tutoie, alors.'}
];
function retour(phrase){
  const f=plier(phrase).replace(/[?!.,;:«»"]/g,' ').replace(/\s+/g,' ').trim();
  if(!f||f.length>80)return null;
  const p=PREFERENCES.find(x=>x.re.test(f));
  return p?{texte:p.texte,cle:p.cle,dire:p.dire}:null;
}
const confirmation=texte=>{const t=propre(texte);return PREFERENCES.find(x=>propre(x.texte)===t)?.dire||'Je l’ai noté.'};

const api={creerNotes,prive,retour,confirmation,cleDe,motsDe,motsOubli,plier,propre,CAP,MAX,PREFS_MAX,PREFERENCES};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Memoire=api;
})(globalThis);

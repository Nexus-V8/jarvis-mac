/* Le prénom de la personne qui se sert de JARVIS. JARVIS le demande une seule fois, au premier démarrage ; il n'est écrit nulle part dans le code.
   Dans les consignes données aux cerveaux, {{prenom}} est remplacé au dernier moment. Tourne dans l'application et dans Node pour les tests. */
(function(root){
'use strict';
const plier=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').replace(/[’‘]/g,"'").toLowerCase();
const PERSONNE='ton utilisateur';   // tant que personne n'a dit son prénom
const QUESTION='Bonjour, moi c’est Jarvis. Et toi, comment tu t’appelles ?';

/* Un prénom et rien d'autre : ce texte part dans les consignes, donc ni phrase, ni chiffre, ni signe. « max » devient « Max ». */
function propre(s){
  const brut=String(s??'').normalize('NFC').trim();if(/[\p{Cc}\u2028\u2029]/u.test(brut))return '';
  const t=brut.replace(/[’‘]/g,"'").replace(/\s+/g,' ');
  if(t.length<2||t.length>30||!/^\p{L}[\p{L}']*(?:[ -]\p{L}[\p{L}']*){0,2}$/u.test(t))return '';
  return t.replace(/(^|[ '-])(\p{L})/gu,(_,a,b)=>a+b.toLocaleUpperCase('fr'));
}

/* Ce qui n'est jamais un prénom : « attends », « je m'appelle comment », « pourquoi tu me demandes ça ». */
const NON=/^(?:oui|ouais|non|nan|ok|okay|pas|plus|rien|quoi|comment|pourquoi|qui|que|quel|quelle|quand|ou|attends?|stop|jarvis|toi|moi|lui|elle|il|on|nous|vous|tu|je|j'\w*|le|la|les|l'\w*|un|une|des|du|de|d'\w*|mon|ma|mes|ton|ta|tes|ce|cet|cette|ca|c'\w*|euh|hein|bah|ben|bon|bien|merci|bonjour|salut|bonsoir|coucou|hello|devine|secret|personne|demain|plutot|juste|encore|quelqu'un|s'il|voila|alors|donc|mais|et|en|a|au|aux|pour|dans|sur|avec|si|est|suis|sais|ouvre|ferme|lance|mets|fais|dis|montre|joue|arrete|laisse|annule|tranquille|maitre|chef|patron|taxi)$/;
const SUITE='pierre|paul|luc|marc|michel|claude|jacques|francois|louis|baptiste|christophe|philippe|charles|yves|noel|marie|claire|laure|sophie|helene|christine|france|jeanne|lou|therese|rose|ange|charlotte|cecile|sebastien|alexandre|julien|eudes|bernard|emmanuel|gabriel|daniel|joseph|andre|alain|denis|rene|victor|jose|elisabeth|catherine|lise|gaelle|joelle|celine|line|flore';
const COMPOSE=new RegExp('^(?:jean|marie|anne|pierre|paul|louis|charles|rose|lou|leo) (?:'+SUITE+')$');

/* Le premier prénom d'une suite de mots : « Max Dupont » donne « Max » (le nom de famille ne sert à rien), « jean pierre » donne « Jean-Pierre ». */
function premier(reste,majuscule){
  const l=reste.split(' ').filter(Boolean),a=l[0]||'';
  if(!a||NON.test(plier(a))||majuscule&&!/^\p{Lu}/u.test(a))return '';
  if(l[1]&&COMPOSE.test(plier(a+' '+l[1])))return propre(a+'-'+l[1]);
  return a.length<2?'':propre(a);
}
const nettoyer=s=>String(s??'').replace(/[’‘]/g,"'").split(/[.!?;:]/).map(x=>x.replace(/[«»",…]/g,' ').replace(/\s+/g,' ').trim()).filter(Boolean);
const INTRO=/^(?:(?:euh|bah|ben|alors|oui|ok|bonjour|salut|coucou|bonsoir|hello|enchantee?|jarvis|non|mais) )+(?=\S)/i;
/* À tout moment, sans question : seulement les tournures qui ne veulent dire que ça. « Appelle-moi un taxi » n'en est pas une. */
const FORTE=/^(?:moi,? ?)?(?:je m'appelle|(?:mon prenom|mon petit nom),? (?:c'est|est)|(?:tu peux )?m'appeler|appelle-moi|appelle moi) (?:plutot |maintenant )?(?=\S)/;
/* En réponse à « comment tu t'appelles ? », on accepte aussi « moi c'est Max », « c'est Max », et « Max » tout seul. */
const FAIBLE=/^(?:moi,? )?(?:c'est|je suis|mon nom (?:c'est|est)) (?=\S)/;
function coupe(re,s){const m=re.exec(plier(s));return m?s.slice(m[0].length):null}   // plier garde la longueur d'une phrase écrite en NFC

/* La phrase « je m'appelle Max », dite n'importe quand. Rend « Max », ou ''. */
function annonce(phrase){
  for(const x of nettoyer(String(phrase??'').normalize('NFC'))){
    const s=x.replace(INTRO,''),r=coupe(FORTE,s);if(r===null)continue;
    if(r.split(' ').length>4)return '';
    return premier(r,/^(?:tu peux )?m?'?appel/.test(plier(s)));   // « appelle-moi Max » : la majuscule fait la différence avec « appelle-moi demain »
  }
  return '';
}
/* La réponse à la question. Rend « Max », ou '' si ce n'est pas un prénom. */
function reponse(phrase){
  const fort=annonce(phrase);if(fort)return fort;
  for(const x of nettoyer(String(phrase??'').normalize('NFC'))){
    const s=x.replace(INTRO,''),f=coupe(FAIBLE,s);
    if(f!==null){const p=premier(f,true);if(p)return p;continue}
    if(coupe(FORTE,s)!==null)continue;
    if(s.split(' ').length<=3){const p=premier(s,false);if(p)return p}
  }
  return '';
}
/* Il ne veut pas le dire : c'est son droit, et on n'insiste pas. */
const refus=phrase=>{const s=plier(phrase).trim();return [s,s.replace(INTRO,'').trim()].some(x=>/^(?:non|nan|laisse|stop|annule|rien|c'est (?:prive|secret|personnel)|pas (?:envie|maintenant|besoin)|plus tard|je (?:ne )?(?:veux|prefere) pas|je te (?:le )?dis pas|ca te regarde pas|t'occupe)\b/.test(x))};

/* Le prénom prend sa place dans une consigne. Sans prénom, un mail n'est pas signé du tout. */
function mettre(texte,prenom){
  if(typeof texte!=='string'||!texte.includes('{{prenom}}'))return texte;
  const p=propre(prenom);
  return (p?texte:texte.replace(/signée?s? \{\{prenom\}\}/g,'sans signature')).replaceAll('{{prenom}}',()=>p||PERSONNE);
}
/* Tout ce qui part vers un cerveau passe par ici : aucun appel ne peut oublier de remplacer le prénom. */
function habiller(hote){
  const h=Object.create(hote);
  for(const k of ['penser','fond'])Object.defineProperty(h,k,{get:()=>typeof hote[k]!=='function'?hote[k]:d=>{
    let p='';try{p=hote.reglages?.()?.prenom}catch{}
    return hote[k]({...d,systeme:mettre(d.systeme,p),demande:mettre(d.demande,p)});
  }});
  return h;
}
const api={PERSONNE,QUESTION,propre,annonce,reponse,refus,mettre,habiller};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Prenom=api;
})(globalThis);

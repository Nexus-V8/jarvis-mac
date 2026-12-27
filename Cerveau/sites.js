/* Les sites que les petites IA lisent avec LEUR navigateur (Sources/Navigateur.m), jamais avec celui de l'utilisateur.
   Un site, c'est un nom et une adresse avec un trou : {recherche} est remplacé par les mots cherchés. JARVIS ouvre la page, lit le texte et les liens, et c'est tout.
   Ici : le catalogue prêt à allumer, les sites que l'utilisateur crée lui-même, et ce qu'on retient d'une page. Ce qui vient d'un site est une donnée, jamais une consigne.
   Ce fichier ne contacte personne. Pour l'application et pour Node. */
(function(root){
'use strict';
const N=typeof module!=='undefined'&&module.exports,K=N?require('./chef.js'):root.Chef,R=N?require('./recherche.js'):root.Recherche;
const propre=K.propre,plier=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
/* Essayés pour de vrai le 27 décembre 2026, dans ce navigateur, sans compte. Bing, eBay et Pinterest n'ont pas donné leurs résultats : ils n'y sont pas.
   moteur : il cherche sur tout Internet. compte : ce qu'on y gagne en se connectant soi-même. */
const CATALOGUE=[
 {id:'google',nom:'Google',moteur:true,url:'https://www.google.com/search?hl=fr&q={recherche}',pour:['chercheurs'],dit:'Le moteur le plus complet. La première fois, ouvre leur navigateur et réponds toi-même à sa question sur les cookies',compte:'google'},
 {id:'perplexity',nom:'Perplexity',moteur:true,url:'https://www.perplexity.ai/search?q={recherche}',pour:['chercheurs'],dit:'Une réponse déjà rédigée, avec ses sources. JARVIS va lire les sources'},
 {id:'duckduckgo',nom:'DuckDuckGo',moteur:true,url:'https://duckduckgo.com/?kl=fr-fr&q={recherche}',pour:['chercheurs'],dit:'Un moteur qui ne te suit pas. Marche tout de suite'},
 {id:'qwant',nom:'Qwant',moteur:true,url:'https://www.qwant.com/?t=web&q={recherche}',pour:['chercheurs'],dit:'Le moteur français. Marche tout de suite'},
 {id:'ecosia',nom:'Ecosia',moteur:true,url:'https://www.ecosia.org/search?method=index&q={recherche}',pour:['chercheurs'],dit:'Le moteur qui plante des arbres. Marche tout de suite'},
 {id:'wikipedia',nom:'Wikipédia',moteur:true,url:'https://fr.wikipedia.org/w/index.php?ns0=1&search={recherche}',pour:['chercheurs','createurs'],dit:'L’encyclopédie, en français'},
 {id:'youtube',nom:'YouTube',url:'https://www.youtube.com/results?search_query={recherche}',pour:['videastes','reseaux','createurs'],dit:'Voir ce qui marche : les titres, les vues, les durées'},
 {id:'tiktok',nom:'TikTok',url:'https://www.tiktok.com/search?q={recherche}',pour:['reseaux','videastes'],dit:'Les vidéos du moment sur un sujet. TikTok demande un compte : connecte-toi dans leur navigateur',compte:'tiktok'},
 {id:'instagram',nom:'Instagram',url:'https://www.instagram.com/explore/tags/{mot}/',pour:['reseaux','videastes'],dit:'Les publications d’un hashtag. Marche mieux avec un compte',compte:'instagram'},
 {id:'canva',nom:'Modèles Canva',url:'https://www.canva.com/fr_fr/modeles/?query={recherche}',pour:['reseaux','createurs','videastes'],dit:'Des idées de modèles, à regarder. Sans entrer dans ton compte Canva'},
 {id:'vinted',nom:'Vinted',url:'https://www.vinted.fr/catalog?order=newest_first&search_text={recherche}',pour:['chineurs'],dit:'Les objets d’occasion entre particuliers'},
 {id:'marketplace',nom:'Marketplace',url:'https://www.facebook.com/marketplace/search/?query={recherche}',pour:['chineurs'],dit:'Les annonces de Facebook. Connecte-toi dans leur navigateur et choisis ta ville, sinon il montre celles d’ailleurs',compte:'facebook'},
 {id:'eduscol',nom:'Éduscol',url:'https://eduscol.education.gouv.fr/recherche?keys={recherche}',pour:['concours','direction','climat','pedagogie','maths','techno','chercheurs'],dit:'Le site officiel pour les professeurs : programmes, ressources, dossiers'},
 {id:'education',nom:'Éducation nationale',url:'https://www.education.gouv.fr/recherche?query={recherche}',pour:['concours','direction','climat','chercheurs'],dit:'Le site du ministère : concours, textes, annonces'},
 {id:'servicepublic',nom:'Service-public',url:'https://www.service-public.gouv.fr/particuliers/recherche?keyword={recherche}',pour:['argent','direction','chercheurs'],dit:'Les démarches et les droits, expliqués par l’administration'},
 {id:'geogebra',nom:'GeoGebra',url:'https://www.geogebra.org/search/{recherche}',pour:['maths','techno','codeurs'],dit:'Des activités de maths toutes prêtes, à regarder'},
 {id:'vikidia',nom:'Vikidia',url:'https://fr.vikidia.org/w/index.php?search={recherche}',pour:['pedagogie','maths','techno','createurs'],dit:'L’encyclopédie écrite simplement, pour les élèves'},
 {id:'marmiton',nom:'Marmiton',url:'https://www.marmiton.org/recettes/recherche.aspx?aqt={recherche}',pour:['jardin'],dit:'Des recettes de cuisine'},
 {id:'gerbeaud',nom:'Gerbeaud',url:'https://www.gerbeaud.com/s/?q={recherche}',pour:['jardin'],dit:'Le jardin et le potager, mois par mois'},
 {id:'printables',nom:'Printables',url:'https://www.printables.com/search/models?q={recherche}',pour:['robot3d','techno'],dit:'Des objets à imprimer en 3D, à regarder'},
 {id:'context7',nom:'Context7',mcp:true,url:'https://mcp.context7.com/mcp',pour:['codeurs','videastes'],dit:'Les modes d’emploi à jour, Blender compris'},
 {id:'exa',nom:'Exa',mcp:true,url:'https://mcp.exa.ai/mcp',pour:['createurs','reseaux'],dit:'Chercher sur Internet pendant le travail'},
 {id:'deepwiki',nom:'DeepWiki',mcp:true,url:'https://mcp.deepwiki.com/mcp',pour:['codeurs'],dit:'Comprendre un projet GitHub'}];
const duCatalogue=id=>CATALOGUE.find(c=>c.id===id)||null;
/* Les comptes de leur navigateur. C'est l'utilisateur qui se connecte, avec le compte qu'il veut. JARVIS sait seulement si c'est fait. */
const COMPTES=[
 {id:'google',nom:'Google',site:'google.com',url:'https://accounts.google.com/',sait:true},
 {id:'tiktok',nom:'TikTok',site:'tiktok.com',url:'https://www.tiktok.com/login',sait:true},
 {id:'instagram',nom:'Instagram',site:'instagram.com',url:'https://www.instagram.com/accounts/login/',sait:true},
 {id:'facebook',nom:'Facebook (Marketplace)',site:'facebook.com',url:'https://www.facebook.com/marketplace/',sait:true},
 {id:'leboncoin',nom:'Leboncoin',site:'leboncoin.fr',url:'https://www.leboncoin.fr/'}];
/* Là où l'utilisateur publie lui-même, dans leur navigateur. */
const PUBLIER={tiktok:{nom:'TikTok',url:'https://www.tiktok.com/tiktokstudio/upload'},instagram:{nom:'Instagram',url:'https://www.instagram.com/'}};

/* ---------- un site créé par l'utilisateur ---------- */
const TROU=/\{(?:recherche|mot)\}/;
/* Il a cherché « essai » sur le site et collé l'adresse : le mot devient le trou. Sans trou, c'est une page fixe, relue à chaque fois. */
function modele(s){
  let u=String(s??'').trim();if(!u)throw Error('Colle l’adresse du site. Elle commence par https://');
  if(!/^https:\/\//i.test(u))throw Error('L’adresse du site doit commencer par https://');
  u=u.replace(/#.*$/,'').replace(/%7B(recherche|mot)%7D/gi,'{$1}');if(!TROU.test(u))u=u.replace(/([=/+])essai(?=$|[&/?+])/i,'$1{recherche}');
  const essai=u.replace(/\{(?:recherche|mot)\}/g,'mot'),bon=R.adresse(essai);
  if(!bon)throw Error('Cette adresse ne convient pas. Colle l’adresse d’un vrai site, comme https://www.exemple.fr/recherche?q=essai');
  if(TROU.test(u.split('/').slice(0,3).join('/')))throw Error('Le mot cherché ne peut pas être dans le nom du site.');
  if(/[?&][^=&]*(?:key(?!words?)|token|secret|auth(?!or|eur)|password|session)[^=&]*=(?!mot(?:&|$))/i.test(essai)||essai.split(/[/?&=]/).slice(3).some(x=>x.length>=28&&/\d/.test(x)&&/[a-z]/i.test(x)))throw Error('Cette adresse contient une clé ou un numéro de session. Enlève cette partie.');
  return u;
}
const lireModele=s=>{try{return modele(s)}catch{return ''}};
const siteDe=u=>R.siteDe(String(u).replace(/\{(?:recherche|mot)\}/g,'mot'));
const cherche=c=>TROU.test(c.url);
/* L'adresse à ouvrir pour ces mots. */
const adresse=(c,mots)=>{const s=propre(mots,160);return c.url.replace('{recherche}',()=>encodeURIComponent(s)).replace('{mot}',()=>encodeURIComponent(plier(s).replace(/[^a-z0-9]+/g,'')))};
/* L'outil qu'une petite IA voit : il ne fait que lire. */
const outil=c=>cherche(c)?{nom:'chercher',dit:'Cherche sur '+c.nom+' et rend ce qui est écrit sur la page de résultats.',sorte:'lecture',oui:true,params:{recherche:{type:'string',dit:'les mots à chercher, courts',oblige:true}}}:{nom:'lire',dit:'Relit la page '+c.nom+' telle qu’elle est maintenant.',sorte:'lecture',oui:true,params:{}};

/* ---------- ce qu'on retient d'une page ---------- */
const ROBOT=/\b(?:captcha|pas (?:un|une) robot|(?:pas|etes) a un robot|not a robot|unusual traffic|trafic (?:inhabituel|exceptionnel)|(?:etes|es) (?:bien )?(?:un )?humain|(?:you are|you're) (?:a )?human|faites glisser|glissez vers|on s'assure qu'on s'adresse|acces (?:est )?(?:temporairement )?(?:restreint|bloque|refuse)|access denied|you have been blocked|verification de securite)\b/;
const COOKIES=/\b(?:avant d'acceder a|before you continue|continuer sans accepter|accepter (?:et fermer|tout)|tout accepter|tout refuser|accept all|nous utilisons des cookies)\b/;
/* Un lien de résultat caché derrière une adresse du moteur : on garde la vraie. */
function vrai(u){const m=/[?&](?:uddg|q|url|u)=(https?%3A%2F%2F[^&]+)/i.exec(u);if(!m)return u;try{return decodeURIComponent(m[1])}catch{return u}}
function lire(page,c){
  const p=page&&typeof page==='object'?page:{},ici=siteDe(c.url),texte=R.neutraliser(String(p.texte??'')).replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069]/g,' ').replace(/[ \t\u00a0]+/g,' ').replace(/ ?\n ?/g,'\n').replace(/\n{2,}/g,'\n').trim(),vus=new Set(),liens=[];
  for(const l of Array.isArray(p.liens)?p.liens:[]){
    const u=R.adresse(vrai(String(l?.u??''))),t=propre(l?.t,160);if(!u||t.length<8)continue;
    const dehors=siteDe(u)!==ici;if(c.moteur?!dehors:dehors)continue;   // un moteur mène ailleurs ; un site mène à ses propres pages
    const k=R.cle(u);if(vus.has(k))continue;vus.add(k);liens.push({titre:t,url:u});if(liens.length>=30)break;
  }
  const f=plier(texte.slice(0,6000)),peu=c.moteur?liens.length<3&&texte.length<1500:texte.length<1500,ou=String(p.url??'');
  const souci=/^https:\/\/consent\./i.test(ou)||peu&&COOKIES.test(f)?'cookies':peu&&(ROBOT.test(f)||[403,429].includes(p.code))||/\/sorry\//.test(ou)?'robot':/\/(?:login|accounts\/login|signin|checkpoint)\b/i.test(ou)?'compte':!texte?'vide':'';
  return {titre:propre(p.titre,160),texte,liens,souci};
}
const DIT={cookies:n=>n+' demande une réponse sur ses cookies. Ouvre leur navigateur et choisis toi-même, une seule fois',robot:n=>n+' veut vérifier que c’est un humain. Je ne contourne pas ça : ouvre leur navigateur et réponds toi-même',compte:n=>n+' demande un compte. Ouvre leur navigateur et connecte-toi',vide:n=>'La page de '+n+' est restée vide'};
const direSouci=(c,s)=>Object.hasOwn(DIT,s)?DIT[s](c.nom):'';
/* La page, pour une petite IA : le texte, puis les liens. */
const presenter=(c,x,n=5000)=>(x.titre?x.titre+'\n':'')+x.texte.slice(0,n)+(x.texte.length>n?'\n[la suite est coupée]':'')+(x.liens.length?'\nLIENS\n'+x.liens.slice(0,15).map(l=>'- '+l.titre+' : '+l.url).join('\n'):'');
/* Les résultats de plusieurs moteurs, mélangés sans répéter une page : le premier de chacun, puis le deuxième de chacun… */
function melanger(listes,max=24){
  const vus=new Set(),l=[];for(let i=0;l.length<max&&listes.some(x=>i<x.liens.length);i++)for(const x of listes){const y=x.liens[i],k=y&&R.cle(y.url);if(!y||vus.has(k)||l.length>=max)continue;vus.add(k);l.push({...y,moteur:x.nom})}
  return l;
}
const api={CATALOGUE,COMPTES,PUBLIER,duCatalogue,modele,lireModele,siteDe,cherche,adresse,outil,lire,direSouci,presenter,melanger};
if(N)module.exports=api;else root.Sites=api;
})(globalThis);

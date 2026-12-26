/* Découper une adresse web. Le moteur de l'application (JavaScriptCore, sans page web) n'a PAS l'outil « URL » des navigateurs :
   s'en servir marchait dans Node, donc dans les tests, et refusait toutes les pages dans la vraie application. Ce fichier le remplace.
   Il ne juge pas : chacun décide ensuite ce qu'il accepte. Tourne dans l'application et dans Node pour les tests. */
(function(root){
'use strict';
/* « https://moi:mdp@Site.fr:8443/a b?c=1#d » → {protocole:'https',identite:'moi:mdp',hote:'site.fr',port:'8443',chemin:'/a%20b',recherche:'?c=1',href}
   hote est écrit comme le navigateur le comprendra : les %xx sont décodés, les chiffres et lettres déguisés redeviennent simples. */
function lire(u){
  const m=/^\s*([a-z][a-z0-9+.-]*):[\\/]{2,}([^\\/?#]*)([^?#]*)(\?[^#]*)?/i.exec(String(u??'').replace(/[\t\r\n]/g,''));if(!m)return null;
  const a=m[2],i=a.lastIndexOf('@'),identite=i<0?'':a.slice(0,i),reste=a.slice(i+1);
  const h=/^(\[[^\]]*\]|[^:]*)(?::(\d*))?$/.exec(reste);if(!h||!h[1])return null;
  let hote=h[1];
  try{hote=decodeURIComponent(hote)}catch{return null}
  hote=hote.normalize('NFKC').replace(/\u3002/g,'.').toLowerCase();if(!hote||/[\s/\\?#@%<>^|]/.test(hote))return null;
  const protocole=m[1].toLowerCase(),usuel={https:'443',http:'80'}[protocole],port=h[2]&&h[2]!==usuel?h[2]:'';
  const coder=s=>encodeURI(s).replace(/%25([0-9a-f]{2})/gi,'%$1');
  let chemin,recherche;try{chemin=coder(m[3].replace(/\\/g,'/').trim()||'/');recherche=coder((m[4]||'').trim())}catch{return null}
  if(recherche==='?')recherche='';
  return {protocole,identite,hote,port,chemin,recherche,href:protocole+'://'+(identite?identite+'@':'')+hote+(port?':'+port:'')+chemin+recherche};
}
/* Une adresse en chiffres (10.0.0.1, 2130706433, 0x7f.1, [::1]) au lieu d'un nom de site : c'est la fin du nom qui décide, comme dans un navigateur. */
const chiffree=hote=>hote.startsWith('[')||/^(?:\d+|0x[0-9a-f]*)$/i.test(hote.replace(/\.$/,'').split('.').pop());
/* Un lien écrit dans une page (« /wiki/Lune », « ../a.html », « //site.fr/x ») devient une adresse entière. Rend '' si ce n'est pas une page web. */
function joindre(base,lien){
  const b=lire(base),s=String(lien??'').replace(/[\t\r\n]/g,'').trim().split('#')[0].replace(/\\/g,'/');if(!b||!s)return '';
  const site=b.protocole+'://'+b.hote+(b.port?':'+b.port:'');let u;
  if(/^[a-z][a-z0-9+.-]*:/i.test(s)){if(!/^https?:\/\//i.test(s))return '';u=s}
  else if(s.startsWith('//'))u=b.protocole+':'+s;
  else if(s.startsWith('/'))u=site+s;
  else if(s.startsWith('?'))u=site+b.chemin+s;
  else u=site+b.chemin.replace(/[^/]*$/,'')+s;
  const x=lire(u);if(!x)return '';
  const l=[],morceaux=x.chemin.split('/').slice(1);morceaux.forEach((m,i)=>{const fin=i===morceaux.length-1;if(m==='..'){l.pop();if(fin)l.push('')}else if(m==='.'){if(fin)l.push('')}else l.push(m)});
  return x.protocole+'://'+(x.identite?x.identite+'@':'')+x.hote+(x.port?':'+x.port:'')+'/'+l.join('/')+x.recherche;
}
const api={lire,chiffree,joindre};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Lien=api;
})(globalThis);

/* L'atelier, côté cerveau : le Codeur écrit, JARVIS lance le programme dans une bulle fermée (Sources/Atelier.m, Cerveau/bulle.sb),
   puis lui renvoie l'erreur pour qu'il corrige, comme le font Claude Code et Codex. Ce fichier décide quoi essayer et comment lire le résultat.
   Il ne lance rien lui-même : tout passe par hote.agir({k:'atelierEcrire'|'atelierEssayer'}). Tourne dans l'application et dans Node pour les tests. */
(function(root){
'use strict';
const ESSAIS=3,DELAI=8,DELAI_TESTS=12;
/* Ce que le Codeur doit savoir avant d'écrire : son fichier sera essayé. */
const CONSIGNE=`Avant d'être livré, ton fichier est ESSAYÉ dans un atelier fermé : Python 3.9 du Mac, sans écran (donc ni tkinter, ni turtle, ni pygame : pour quelque chose de visuel, fais une page), sans Internet, sans clavier. Tu reçois l'erreur et tu corriges.
genre python : le programme se termine tout seul, et son lancement est protégé par if __name__ == '__main__': . S'il lit le clavier, mets dans "entree" le texte à taper. Dans "tests", mets un petit programme Python (import main, puis des assert) qui vérifie ce que le tien fait vraiment. Le robot (cyberpi, mbot2) ne peut pas tourner sur le Mac : seule l'écriture est vérifiée.
genre page : aucun script externe, ni fetch ; ses scripts sont vérifiés. Pour les autres genres, "tests" et "entree" valent "".`;
const S=()=>root.Studio||require('./studio.js');
const slug=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,30).replace(/-+$/,'')||'projet';
/* Le nom du dossier de l'atelier : lettres minuscules, chiffres et tirets, comme l'exige Sources/Atelier.m. */
const nomProjet=(titre,suffixe)=>(slug(titre)+'-'+String(suffixe||'').toLowerCase().replace(/[^a-z0-9]/g,'')).replace(/-+$/,'').slice(0,50);
const ROBOT=/^[ \t]*(?:import|from)[ \t]+(?:cyberpi|mbot2|mbuild|event|gamepad)\b/m;
const ECRAN=/^[ \t]*(?:import|from)[ \t]+(?:tkinter|turtle|pygame|pyglet|kivy|wx|PyQt\d?|PySide\d?)\b/m;
const BLENDER=/^[ \t]*(?:import|from)[ \t]+bpy\b/m,FIGURINES=/^[ \t]*(?:import|from)[ \t]+(?:figurines|realiste)\b/m;
/* Le bruit de la mécanique de l'atelier n'intéresse pas le Codeur : on garde seulement ce qui vient de son programme. */
function nettoyer(s,max=3000){
  const l=String(s??'').replace(/\r/g,'').split('\n'),o=[];
  for(let i=0;i<l.length;i++){
    if(/^\s*File "(?:<string>|<frozen runpy>|[^"]*\/runpy\.py)"/.test(l[i])){if(/^ {4}\S/.test(l[i+1]||''))i++;continue}
    o.push(l[i]);
  }
  const t=o.join('\n').trim();
  return t.length>max?t.slice(0,Math.floor(max/3))+'\n[…]\n'+t.slice(-Math.floor(max*.62)):t;
}
async function essayer(hote,nom,c){
  const r=JSON.parse(await hote.agir({k:'atelierEssayer',a:nom,b:JSON.stringify(c)}));
  if(!r||typeof r.code!=='number')throw Error('réponse illisible');
  return {code:r.code,sortie:nettoyer(r.sortie),coupe:!!r.delai,tronque:!!r.tronque,ms:r.ms|0};
}
const rapport=(quoi,r)=>"Je l'ai essayé dans l'atelier (sans clavier, sans écran, sans Internet). "+quoi+(r.sortie?' :\n'+r.sortie:'.')+'\n';
const sans={niveau:'aucun',ok:true,rapport:''};
async function verifierPython(hote,nom,j){
  const code=String(j.contenu),tests=String(j.tests||'').trim(),entree=String(j.entree||'').slice(0,2000);
  if(BLENDER.test(code)||FIGURINES.test(code)){const v=await S().voir(hote,nom,code);if(v)return v}   // le vrai Blender, s'il est là
  const fichiers=[{nom:'main.py',contenu:code}];if(tests)fichiers.push({nom:'tests.py',contenu:tests.slice(0,60000)});
  await hote.agir({k:'atelierEcrire',a:nom,b:JSON.stringify(fichiers)});
  if(ROBOT.test(code)||ECRAN.test(code)||BLENDER.test(code)||FIGURINES.test(code)){
    const r=await essayer(hote,nom,{mode:'compiler',fichier:'main.py'});
    return r.code===0?{niveau:'syntaxe',ok:true,rapport:'',pourquoi:ROBOT.test(code)?'robot':BLENDER.test(code)||FIGURINES.test(code)?'blender':'ecran'}:{niveau:'echec',ok:false,rapport:rapport("L'écriture est refusée",r)};
  }
  const r=await essayer(hote,nom,{mode:'lancer',fichier:'main.py',entree,delai:DELAI});
  if(r.tronque)return {niveau:'echec',ok:false,rapport:rapport('Il écrit sans fin et je l\'ai arrêté',r)};
  const traceback=/Traceback \(most recent call last\)/.test(r.sortie);
  if(r.coupe?traceback:r.code!==0)return {niveau:'echec',ok:false,rapport:rapport(r.coupe?"Il a planté, puis je l'ai arrêté":'Il plante (code '+r.code+')',r)};
  if(!tests)return {niveau:'lance',ok:true,rapport:'',tourne:r.coupe};
  const t=await essayer(hote,nom,{mode:'lancer',fichier:'tests.py',delai:DELAI_TESTS});
  if(t.code!==0||t.coupe)return {niveau:'echec',ok:false,rapport:rapport(t.coupe?"Tes tests ne finissent pas (protège la boucle du programme avec if __name__ == '__main__':)":'Tes tests échouent',t)};
  return {niveau:'tests',ok:true,rapport:'',tourne:r.coupe};
}
/* Une page n'est pas lancée : seulement lue. Ses scripts doivent être du JavaScript valide, et elle ne doit appeler aucun site. */
function scripts(html){
  const l=[],re=/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;let m;
  while((m=re.exec(html))){if(/\bsrc\s*=/i.test(m[1])||/\btype\s*=\s*["']?(?:module|application\/json|application\/ld\+json|text\/template|importmap)/i.test(m[1]))continue;l.push(m[2])}
  return l;
}
function verifierPage(html){
  const h=String(html),pb=[];
  scripts(h).forEach((s,i)=>{try{new Function(s)}catch(e){pb.push('Le script '+(i+1)+' est invalide : '+String(e&&e.message||e).slice(0,160))}});
  if(/<script\b[^>]*\bsrc\s*=\s*["']?(?:https?:)?\/\//i.test(h)||/<link\b[^>]*\bhref\s*=\s*["']?(?:https?:)?\/\//i.test(h)||/@import\s+(?:url\()?["']?(?:https?:)?\/\//i.test(h))pb.push("La page appelle un fichier sur Internet, et elle n'a le droit de joindre aucun site : mets tout dans le fichier");
  if(/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource)\s*\(/.test(h)||/\bnew\s+(?:XMLHttpRequest|WebSocket|EventSource)\b/.test(h))pb.push("La page utilise Internet (fetch, XMLHttpRequest ou WebSocket), et elle n'a le droit de joindre aucun site");
  return pb.length?{niveau:'echec',ok:false,rapport:"Je l'ai relu dans l'atelier (les scripts sont vérifiés, la page n'est pas ouverte). Il y a un problème :\n- "+pb.join('\n- ')+'\n'}:{niveau:'syntaxe',ok:true,rapport:'',pourquoi:'page'};
}
/* Le résultat de la vérification. Une panne de l'atelier n'empêche jamais de livrer, mais elle est dite. */
async function verifier(hote,nom,j){
  try{
    if(j.genre==='python')return await verifierPython(hote,nom,j);
    if(j.genre==='page')return verifierPage(j.contenu);
    return sans;
  }catch(e){return {niveau:'indisponible',ok:true,rapport:'',raison:String(e&&e.message||e).slice(0,120)}}
}
/* Les yeux : JARVIS ouvre la page dans une fenêtre cachée, sans Internet, et la prend en photo. null : impossible de la voir.
   Une page qui plante ou qui tourne en rond est rendue à son auteur, comme un programme. Ce qu'elle écrit dans sa console est seulement transmis. */
async function regarder(hote,html){
  try{
    const j=JSON.parse(await hote.agir({k:'pagePhoto',a:html,b:''}));if(!j||typeof j!=='object'||!Array.isArray(j.vues))return null;
    const l=(Array.isArray(j.erreurs)?j.erreurs:[]).map(x=>nettoyer(String(x)).replace(/\s+/g,' ').trim().slice(0,220)).filter(Boolean),pb=l.filter(x=>!x.startsWith('console : ')).slice(0,5);
    if(j.bloque)pb.unshift('La page ne répond plus : une boucle ne s’arrête jamais, ou elle est beaucoup trop lourde');
    if(!pb.length&&!j.vues.length)return null;
    return {id:String(j.id||''),vues:j.vues.map(x=>String(x).slice(0,80)).slice(0,4),console:l.filter(x=>x.startsWith('console : ')).map(x=>x.slice(10)).slice(0,3),ok:!pb.length,rapport:pb.length?"J'ai vraiment ouvert ta page, sans Internet. Elle a un problème :\n- "+pb.join('\n- ')+'\n':''};
  }catch(e){return null}
}
const oublier=(hote,v)=>{if(v&&v.id)Promise.resolve(hote.agir({k:'photoOublier',a:v.id,b:''})).catch(()=>{})};
/* Ce que l'utilisateur entend, honnêtement : ce qui a été essayé, et ce qui ne l'a pas été. */
function phrase(v){
  if(!v)return '';
  if(v.niveau==='tests')return 'Je l’ai essayé dans mon atelier : ça marche, et mes tests passent.';
  if(v.niveau==='vu')return 'Je l’ai ouverte et regardée : elle s’affiche sans erreur.';
  if(v.niveau==='blender')return 'Je l’ai construit dans Blender et j’ai regardé les images.';
  if(v.niveau==='lance')return 'Je l’ai lancé dans mon atelier : ça marche.';
  if(v.niveau==='syntaxe'&&(v.pourquoi==='robot'||v.pourquoi==='ecran'))return 'Je n’ai pu vérifier que l’écriture : pour l’essayer vraiment, il faut '+(v.pourquoi==='robot'?'ton robot.':'un écran.');
  if(v.niveau==='syntaxe'&&v.pourquoi==='blender')return 'Je n’ai pu vérifier que l’écriture : je ne l’ai pas encore essayé dans Blender.';
  if(v.niveau==='echec')return 'Attention : je n’ai pas réussi à le faire tourner sans erreur dans mon atelier.';
  if(v.niveau==='indisponible')return 'Je n’ai pas pu l’essayer : mon atelier ne répond pas.';
  return '';
}
const api={CONSIGNE,ESSAIS,nomProjet,regarder,oublier,verifier,verifierPage,verifierPython,phrase,nettoyer,scripts,ROBOT,ECRAN,BLENDER,FIGURINES};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Atelier=api;
})(globalThis);

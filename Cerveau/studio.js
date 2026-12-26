/* Le studio des Vidéastes, côté cerveau. Une petite IA écrit la scène ; JARVIS la construit pour de vrai dans Blender (Sources/Studio.m, bulle fermée),
   lui montre les photos pour qu'elle corrige, puis tourne le film. Ce fichier décide quoi demander et comment lire la réponse.
   Il ne lance rien lui-même : tout passe par hote.agir({k:'studio…'}). Tourne dans l'application et dans Node pour les tests. */
(function(root){
'use strict';
const BUDGET=420,MAX=1200,MORCEAU=45;   // secondes : ce qu'on vise pour tourner un film, ce qu'on ne dépasse jamais, et la durée d'un morceau
/* Ce qu'un Vidéaste doit savoir avant d'écrire. */
const CONSIGNE=`Ton métier : faire de vrais petits films en 3D avec Blender 5, dans le style « figurines ». Rends un script de genre python. JARVIS le lance dans Blender, prend des photos de ton film et te les montre pour que tu corriges ; puis il calcule toutes les images et rend un film .mp4.
Ton script construit SEULEMENT la scène et son animation. Il n'enregistre rien, ne rend aucune image, n'ouvre aucun fichier, n'installe rien : JARVIS s'en charge. Mets "" dans "tests" et "entree".
Commence par « from figurines import * » : c'est ta boîte à outils (bpy, math et random y sont déjà). Les temps sont en SECONDES, z est le haut, une couleur s'écrit (rouge, vert, bleu) de 0 à 1. Une figurine mesure 1,8 et regarde vers -Y : place la caméra en y négatif.
scene(duree, ciel=(r,v,b), sol=(r,v,b) ou None, soleil=3, clarte=0.7) : toujours en premier. La nuit : ciel sombre, soleil=0.8, clarte=0.5, et des lumiere().
p = Figurine('Nom', (x,y,z), haut=couleur, bas=couleur, peau=couleur, cheveux='courts'|'longs'|'pointes'|None, couleur_cheveux=, cape=couleur ou None, chapeau='casque'|'capuche'|'couronne'|None, couleur_chapeau=, objet='epee'|'baton'|'bouclier'|None, couleur_objet=, regard=0, taille=1, yeux=couleur, yeux_brillants=0). regard : 0 = face à la caméra, 90 = vers +X, -90 = vers -X, 180 = de dos.
Ses gestes : p.marche(t1,t2,(x,y),course=False) ; p.tourne(t1,t2,regard) ; p.saute(t1,t2,(x,y),hauteur=1.2) ; p.vole(t1,t2,(x,y,z)) ; p.leve(t1,t2,cote='droit'|'gauche'|'deux') ; p.tend(t1,t2,cote) ; p.salue(t1,t2) ; p.frappe(t) ; p.parle(t1,t2) ; p.regarde(t,cote=0,haut=0) ; p.tombe(t). p.racine est l'objet entier, p.tete, p.corps, p.bras, p.jambes ses morceaux. Deux gestes du même membre ne se chevauchent pas.
Décors : ville(n=10,y=12) ; immeuble((x,y,0),largeur,profondeur,hauteur,couleur,allumees=.5) ; arbre((x,y,0),hauteur) ; rocher(place,taille) ; montagne(place,rayon,hauteur) ; etoiles() ; planete(place,rayon,couleur,anneaux=couleur ou None) ; lumiere(place,couleur,force=300).
Formes : boite(nom,(l,p,h),place,couleur,parent=None,arrondi=.03,pivot='centre'|'haut'|'bas',lumiere=0,metal=0) ; cylindre(nom,rayon,hauteur,place,couleur,parent,rayon2=None) ; boule(nom,rayon,place,couleur,parent,aplatie=1) ; anneau(nom,rayon,epaisseur,place,couleur,parent). Un vaisseau, une voiture, un robot : assemble des formes avec parent=.
Effets : portail(place,rayon,couleur,t1,t2=None) ; rayon(t1,t2,de,vers,couleur) ; eclair(t,haut,bas) ; explosion(t,place,taille=1.5) ; pluie(t1,t2) ; visible(objet,t1,t2=None) : n'existe que pendant ce temps.
cle(objet,'location'|'rotation_euler'|'scale',t,valeur,doux=True) : anime n'importe quel objet.
Caméras : titre(t1,t2,'TEXTE') : un carton plein écran, 14 lettres par ligne au plus. plan(t1,t2,depuis,vers,depuis2=None,vers2=None,focale=35,secoue=0) : un plan du film. Les plans et les titres se suivent sans trou, de 0 jusqu'à la durée.
Cadrages qui marchent : large, caméra à 8 ou 9 de distance, z=2, vise z=1.1 ; moyen, à 5, z=1.6 ; gros plan sur un visage, à 3, z=1.5, focale=50, vise le personnage à z=1.4. Vérifie que rien ne passe entre la caméra et le personnage, et qu'il est encore là où tu vises à ce moment.
Comme au cinéma : un titre court, un plan large qui montre le lieu, puis on se rapproche, on alterne les visages, un moment fort, une vraie fin. Un plan dure 1,5 à 4 secondes. Dans chaque plan, quelque chose bouge. Un film dure 15 à 40 secondes, 60 au plus, sauf si {{prenom}} demande une autre durée. S'il est long, choisis les scènes les plus importantes du scénario et dis-le dans "resume". Il n'y a pas de son : ne promets ni voix ni musique ; une phrase importante peut être un titre.
Tu peux ajouter tes propres fonctions, et bpy pour ce qui manque. Héros et décors inventés par toi, jamais la copie d'un personnage protégé.`;
/* Ce que JARVIS fait lui-même ne doit pas être dans le script : ça durerait des minutes, ou ça casserait la suite. */
const INTERDITS=[[/\brender\.(?:render|opengl)\s*\(/,'Il lance lui-même le calcul des images : enlève bpy.ops.render.render, JARVIS s’en charge'],[/\b(?:save_as_mainfile|save_mainfile|open_mainfile)\s*\(/,'Il enregistre ou ouvre un fichier .blend : enlève-le, JARVIS s’en charge'],[/\bapp\.(?:handlers|timers)\b/,'Il utilise bpy.app.handlers ou bpy.app.timers : anime avec des images clés, sinon rien ne bougera dans le film']];
const ligne=(s,n)=>String(s??'').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
const nombre=(x,bas,haut)=>typeof x==='number'&&x>=bas&&x<=haut?x:null;
/* Le bruit de Blender n'intéresse pas l'auteur : on garde l'erreur de son script, à partir de la ligne qui est à lui. */
function panne(r){
  if(r.lourd)return 'Ta scène est trop lourde : elle prend trop de mémoire. Mets moins d’objets, et des formes plus simples';
  if(r.delai)return 'Ta scène est trop longue à construire ou à calculer. Mets moins d’objets, et vérifie qu’aucune boucle ne tourne sans fin';
  if(r.tronque)return 'Il écrit sans fin, et je l’ai arrêté';
  const l=String(r.sortie??'').replace(/\r/g,'').split('\n').filter(x=>!/DeprecationWarning|^\s*$|^Blender \d|^Info:|^Saved:|^Time:|\brender\s+\|/.test(x));
  let i=l.findIndex(x=>/File ".*\/main\.py"/.test(x));if(i<0)i=Math.max(0,l.findIndex(x=>/^Traceback|Error\b/.test(x)));
  return 'Blender refuse ton script :\n'+l.slice(i).join('\n').replace(/"[^"\n]*\/(main|figurines)\.py"/g,'"$1.py"').slice(0,2500);
}
/* La scène est construite et photographiée. Rend une vérification, comme l'atelier du Codeur ; null si Blender n'est pas là. */
async function voir(hote,nom,code){
  let p=null;try{p=JSON.parse(await hote.agir({k:'studioPret',a:'',b:''}))}catch{}if(!p||!p.pret)return null;
  const rate=s=>({niveau:'echec',ok:false,rapport:'J’ai vraiment lancé ton script dans Blender. '+s+'.\n'});
  const non=INTERDITS.filter(([re])=>re.test(code)).map(x=>x[1]);if(non.length)return rate(non.join('. '));
  await hote.agir({k:'atelierEcrire',a:nom,b:JSON.stringify([{nom:'main.py',contenu:code}])});
  const r=JSON.parse(await hote.agir({k:'studioPhotos',a:nom,b:JSON.stringify({delai:150})}));
  if(!r||typeof r!=='object')throw Error('réponse illisible');
  if(!Array.isArray(r.soucis))return rate(panne(r));
  const soucis=r.soucis.map(x=>ligne(x,220)).filter(Boolean).slice(0,6),vues=(Array.isArray(r.vues)?r.vues:[]).map(x=>ligne(x,200)).slice(0,4);
  const vue=r.id&&vues.length?{id:String(r.id),vues,console:[],film:true}:null;
  const scene={de:nombre(r.de,0,1e6),a:nombre(r.a,0,1e6),ips:nombre(r.ips,1,120),secondes:nombre(r.secondes,0,1e4),plans:nombre(r.plans,1,1e4),cout:nombre(r.cout,0,600),moteur:r.moteur==='sur'?'sur':'rapide'};
  if(soucis.length)return {...rate('Il y a un problème :\n- '+soucis.join('\n- ')),vue};
  if(!vue||Object.values(scene).some(x=>x===null))throw Error('réponse illisible');
  return {niveau:'blender',ok:true,rapport:'',vue,scene:{...scene,nom}};
}
/* La plus belle image qui tient dans le temps. « cout » est le vrai temps mesuré pour une image d'essai : en 1280 × 720 avec la carte graphique,
   en 640 × 360 avec le processeur, bien plus lent. Le style figurine supporte très bien douze images par seconde, comme un film image par image.
   Une ligne : largeur, hauteur, finesse, images par seconde, et combien de fois le temps de l'image d'essai. */
const QUALITES={rapide:[[1920,1080,32,24,2],[1280,720,32,24,1],[1280,720,32,12,1],[960,540,24,12,.6]],sur:[[960,540,20,12,2.4],[640,360,16,12,1],[640,360,16,8,1]]};
function choisir(s,budget=BUDGET){
  let q=null;
  for(const [largeur,hauteur,echantillons,vise,fois] of QUALITES[s.moteur]){
    const pas=Math.max(1,Math.round(s.ips/vise)),images=Math.floor((s.a-s.de)/pas)+1,temps=images*Math.max(.05,s.cout)*fois;
    q={largeur,hauteur,echantillons,pas,images,temps};if(temps<=budget)break;
  }
  return q;
}
/* Tourner le film, morceau par morceau : on peut l'arrêter entre deux. Rend {fichier, scene, vue, images} ou une raison. */
async function tourner(hote,scene,titre,{vivant=()=>true,avance=()=>{},horloge=()=>Date.now()}={}){
  const q=choisir(scene),debut=horloge();if(q.temps>MAX*1.5)return {raison:'il serait beaucoup trop long à calculer'};
  const agir=async(k,b)=>{const r=JSON.parse(await hote.agir({k,a:scene.nom,b:JSON.stringify(b)}));if(!r||typeof r!=='object'||r.sortie!==undefined)throw Error('Blender s’est arrêté pendant le tournage');return r};
  let de=scene.de,faites=0;avance(0,q.images);
  while(de<=scene.a){
    const r=await agir('studioFilmer',{moteur:scene.moteur,de,a:scene.a,pas:q.pas,largeur:q.largeur,hauteur:q.hauteur,echantillons:q.echantillons,secondes:MORCEAU});
    if(!vivant())return {arrete:true};
    if(!(r.faites>0)||!(r.suivante>de))throw Error('Blender s’est arrêté pendant le tournage');
    de=r.suivante;faites+=r.faites;avance(Math.min(faites,q.images),q.images);
    if(de<=scene.a&&horloge()-debut>MAX*1000)return {raison:'il était trop long à calculer, je l’ai arrêté'};
  }
  const m=await agir('studioMonter',{de:scene.de,a:scene.a,pas:q.pas,ips:Math.max(1,Math.round(scene.ips/q.pas))});if(!vivant())return {arrete:true};
  const f=await agir('studioLivrer',{titre});if(!f.film)throw Error('Je n’ai pas pu ranger le film');
  const vues=(Array.isArray(m.vues)?m.vues:[]).map(x=>ligne(x,200)).slice(0,4);
  return {fichier:String(f.film),blend:String(f.scene||''),images:q.images,vue:m.id&&vues.length?{id:String(m.id),vues,console:[],film:true}:null};
}
const duree=s=>s<60?Math.round(s)+' secondes':Math.floor(s/60)+' minute'+(s>=120?'s':'')+(Math.round(s%60)?' '+Math.round(s%60):'');
/* Ce que l'utilisateur entend sur le film : rien que ce qui est vrai. */
const phrase=(f,s)=>f&&f.fichier?'Le film dure '+duree(s.secondes)+', sans le son.':'Je n’ai pas pu tourner le film'+(f&&f.raison?' : '+f.raison:'')+'. Tu as le script de la scène.';
const api={CONSIGNE,voir,choisir,tourner,phrase,panne,duree,BUDGET,MAX};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Studio=api;
})(globalThis);

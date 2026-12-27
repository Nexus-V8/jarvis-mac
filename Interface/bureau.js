'use strict';
/* Le bureau en pixels. Le travail et les paroles ne sont jamais joués : ils montrent ce que l'équipe fait vraiment (etat.equipe).
   Leur corps est à elles : où aller, comment, pour y faire quoi et combien de temps, chacune le décide avec son propre cerveau (etat.equipe, « corps »).
   Ici, on trace seulement le chemin, pour ne pas traverser les murs. Rien n'est tiré au sort. Cligner des yeux, respirer, tourner la tête : c'est le dessin.
   1. La scène : qui est où, qui parle à qui. Elle se teste sans écran.  2. Le dessin.  3. Le bureau : les deux ensemble. */
(function(root){
/* Le monde est fait de carreaux : u vers la droite et le bas, v vers la gauche et le bas. */
const A=10,RU=7,RV=6,CO=2,NU=4*RU+3*CO,BORD=1.3,JV=13,HAUT=46;
let RANGS=3,NV=3*RV+2*CO,FOND=NV+CO+JV,LARGE=(NU+FOND+BORD*2)*A+6;   // trois rangées de pièces ; cinq au plus, dans un grand bureau (voir mesurer)
const CASES={chercheurs:[0,0,205],createurs:[1,0,320],reseaux:[2,0,28],codeurs:[3,0,150],videastes:[0,1,275],testeurs:[3,1,55],robot3d:[0,2,8],courrier:[1,2,188],chineurs:[2,2,95],gardiens:[3,2,240]};
const CHEF={id:'chef',nom:'Le grand chef',u:RU+CO,v:RV+CO,nu:RU*2+CO,nv:RV,h:172};
/* Le jardin, devant le bureau : 34 carreaux sur 13. En haut, le calme (banc, transats, étang, café, radio) ; en bas, la piste, le sport, le ping-pong et le pré.
   e : de quel côté on arrive, pour ne marcher ni sur le banc, ni dans l'étang, ni sur la table. */
const JARDIN={id:'jardin',nom:'Le jardin',u:0,v:NV+CO,nu:NU,nv:JV};
const PLACES=[['banc',3,1.7,1,'assis',-1.3],['banc',4.4,1.7,1,'assis',1.3],['hamac',8,2.3,1,'dort',1],['hamac',10.6,2.3,1,'dort',1],['hamac',13.2,2.3,1,'dort',-1],['etang',17,1.2,1,''],['etang',18.5,1.2,1,''],['etang',20,1.2,1,''],['etang',21.5,1.2,1,''],['cafe',23.3,1.7,1,''],['cafe',26.5,1.1,1,''],['pingpong',27.1,6.6,0,'joue'],['pingpong',31.5,6.6,2,'joue',-.4],['musique',31.7,4,1,'danse'],['musique',33.2,3.7,1,'danse',-1.7],['musique',31.9,2.2,1,'danse'],['herbe',6.7,4.2,1,''],['herbe',24.8,4.5,1,'',-1.4],['herbe',29.4,3.7,1,''],['herbe',19,6.6,1,'',4.4],['herbe',9.3,4.4,1,''],['herbe',27.4,9.3,1,'',-1.2],['herbe',30.2,9,1,'',1.3],['herbe',33.1,8.7,1,'',-1.6],['piste',5.7,6.5,0,''],['piste',8.2,6.5,0,'',-2.5],['piste',3.2,6.5,0,'',2.5],['piste',10.7,6.5,0,'',-5],['piste',7,6.5,0,'',-1.3],['piste',4.4,6.5,0,'',1.3],['halteres',17,8.5,1,'muscle',-2.6],['tapis',20.4,8.5,1,'etire',3],['corde',24.6,8.5,1,'saute',-1.2]].map(([id,u,v,dir,pose,e=0],n)=>({id,n,u:JARDIN.u+u,v:JARDIN.v+v,dir,pose,e}));
/* La piste : un anneau de terre rouge dans l'herbe. entree : par où on y monte, entre le banc et les transats. */
const PISTE={u0:JARDIN.u+1.5,u1:JARDIN.u+12.5,v0:JARDIN.v+6.5,v1:JARDIN.v+11.5,entree:JARDIN.u+5.7};
/* L'étang : l'eau, sans deux coins, et un bord de pierre tout autour. */
const ETANG={u0:16,u1:22,v0:2,v1:5},dansEau=(u,v)=>u>JARDIN.u+ETANG.u0-.2&&u<JARDIN.u+ETANG.u1+.2&&v>JARDIN.v+ETANG.v0&&v<JARDIN.v+ETANG.v1+.2;
/* Là où le grand chef fait poser ce qu'elles demandent : dans le pré, au milieu de la piste et derrière elle, sur le chemin de personne. */
const EMPLACEMENTS=[[16.6,12.5],[4.6,10.4],[22.2,12.6],[9.4,10.5],[27.8,12.5],[7,9.5],[33.4,12.6],[2.4,5.6],[19.4,12.5],[11.6,9.5],[25,12.5],[30.6,12.5]].map(([u,v])=>[JARDIN.u+u,JARDIN.v+v]);
/* Combien de rangées de pièces : le cerveau le dit (etat.rangees). Le jardin et tout ce qu'il contient descendent d'autant. */
function mesurer(n){
  const r=Math.max(3,Math.min(5,Math.round(n)||3)),d=(r-RANGS)*(RV+CO);if(!d)return false;
  RANGS=r;NV+=d;FOND+=d;LARGE+=d*A;JARDIN.v+=d;PISTE.v0+=d;PISTE.v1+=d;for(const p of PLACES)p.v+=d;for(const e of EMPLACEMENTS)e[1]+=d;return true;
}
const TOUR=.42,SPORT=['muscle','etire','saute'],ALLURES={marche:1,court:1.9,flane:.55},GESTES={dormir:['dort',''],lire:['assis','livre'],asseoir:['assis',''],danser:['danse',''],boire:['','tasse'],regarder:['','']};
const CERVEAUX={opus:['Opus 5.6','#ff9e6d','le plus difficile'],sonnet:['Sonnet 5.6','#c9a6ff','le travail courant'],haiku:['Haiku 5.5','#8fe388','le simple et rapide'],ollama:['Ollama','#f1f5f8','reste sur ton Mac'],chatgpt:['ChatGPT','#63d8c5','un autre regard, et le relais']};
/* Le cerveau choisi par la personne, quand ce n'est pas un compte Claude. Le grand chef ne le propose pas : il n'y a que lui. */
const AUTRES={gemini:['Gemini','#8fb8ff','ton cerveau']},leCerveau=c=>CERVEAUX[c]||AUTRES[c];
const PROJETS=['#ffd873','#8fb8ff','#ff9ed2','#9be28f'];
const COULEURS={'.':'',n:'#1b2430',b:'#ffffff',r:'#ff6b6b',o:'#ffa94d',j:'#ffd873',v:'#6fd08c',c:'#6dedda',u:'#6ea8ff',m:'#c9a6ff',p:'#ff9ed2'};
const court=(s,n)=>{s=String(s||'');return s.length>n?s.slice(0,n-1).replace(/\s+\S*$/,'')+'…':s};

/* ---------- 1. la scène ---------- */
/* vie : celles qui n'ont pas de mission vont où elles ont décidé d'aller. */
function creerScene({calme=false,dit=()=>{},vie=false}={}){
  let repos=false,saute=false,espace={objets:[],sols:{}};const gens=[],salles=[],vus=new Set(),file=[];let temps=0,couleurs=new Map(),pret=false,libres=[],plan='',version=0;
  const chef={id:'chef',chef:true,k:3,nom:CHEF.nom,h:CHEF.h,salle:CHEF,su:CHEF.u+8,sv:CHEF.v+4};poser(chef);gens.push(chef);
  const qui=id=>gens.find(x=>x.id===id);
  function poser(q){Object.assign(q,{u:q.su,v:q.sv,dir:1,chemin:[],ici:q.salle,dehors:false,chez:'',bulle:'',fin:0,occupe:null,libreA:0,tient:'',pas:0,etat:'',quoi:'',cerveau:'',couleur:'',look:null,couple:'',place:null,visite:null,tour:0,pose:'',allee:null,quitte:false,nomme:'',voeu:null,cleV:'',fait:true,arrivee:false,vite:1})}
  function installer(groupes){
    for(const g of groupes){
      const c=Array.isArray(g.place)?[...g.place,Number.isFinite(g.h)?g.h:200]:CASES[g.id];if(!c||salles.some(s=>s.id===g.id))continue;
      const s={id:g.id,nom:g.nom,u:c[0]*(RU+CO),v:c[1]*(RV+CO),nu:RU,nv:RV,h:c[2]};salles.push(s);
      const quatre=g.membres.length>3;g.membres.slice(0,4).forEach((x,k)=>{const q={id:x.cle,k,nom:x.nom,h0:c[2],h:c[2],salle:s,su:s.u+(quatre?.95+k*1.75:1.35+k*2.2),sv:s.v+4};poser(q);gens.push(q)});
    }
  }
  /* L'état réel de l'équipe, tel que le cerveau l'envoie. */
  function recevoir(e){
    if(!e||!Array.isArray(e.groupes))return;
    // D'autres groupes, d'autres petites IA ou d'autres places : on vide tout et on refait le bureau. Jamais deux bureaux l'un sur l'autre.
    const neuf=JSON.stringify([e.rangees||0,e.groupes.map(g=>[g.id,g.nom,g.place||0,g.membres.map(x=>x.cle)])]);
    if(neuf!==plan){plan=neuf;version++;salles.length=0;file.length=0;gens.length=0;pret=false;if(e.rangees)mesurer(e.rangees);tracer();poser(chef);gens.push(chef);installer(e.groupes)}
    if(Array.isArray(e.vides))libres=e.vides;
    couleurs=new Map((e.projets||[]).filter(p=>p.etat==='plan'||p.etat==='travail').slice().reverse().map((p,i)=>[p.id,PROJETS[i%PROJETS.length]]));
    for(const x of e.groupes.flatMap(g=>g.membres)){const q=qui(x.cle);if(q)Object.assign(q,{etat:x.etat,quoi:x.quoi,cerveau:x.cerveau,couleur:x.etat==='travaille'?couleurs.get(x.projet)||'#8fb8ff':x.etat==='libre'?'#f1f5f8':'',look:x.look||null,couple:x.couple||'',nomme:x.prenom||'',h:x.look&&Number.isFinite(x.look.teinte)?x.look.teinte:q.h0})}
    repos=vie&&e.libre!==false&&e.actif!==false;
    if(e.espace)espace={objets:e.espace.objets||[],sols:e.espace.sols||{}};
    // Elle vient de décider quelque chose : elle y va.
    for(const x of e.groupes.flatMap(g=>g.membres)){const q=qui(x.cle),c=x.corps||null,k=c?[c.t,c.lieu,c.qui||'',c.geste].join():'';if(q&&q.cleV!==k){q.cleV=k;q.voeu=c;q.fait=!c}}
    chef.quoi=e.chef?.quoi||'';chef.cerveau=e.chef?.cerveau||'';chef.etat=chef.quoi?'travaille':'';
    // Ce qui a été dit avant l'ouverture n'est pas rejoué.
    for(const p of e.paroles||[])if(!vus.has(p.id)){vus.add(p.id);if(pret&&qui(p.de))file.push(p);else dit(p)}
    // Quand l'utilisateur arrive, chacune est déjà là où elle a choisi d'être.
    if(!pret&&repos)poserToutes();
    pret=true;while(file.length>14)dit(file.shift());
  }
  /* Le chemin sort par le devant de la pièce, suit les couloirs, et ne traverse jamais une autre pièce. Il part de l'endroit exact où elle est :
     elle peut donc changer d'avis en route. e : le côté par où on s'assoit ou se relève.
     allee : la ligne droite par où elle est entrée au jardin. Elle ressort par là, et ses visites passent par là : jamais à travers l'étang. */
  const LIGNES=[],tracer=()=>{LIGNES.length=0;for(let r=0;r<RANGS;r++)LIGNES.push(r*(RV+CO)+RV+.9)};tracer();
  const COULOIRS=[-.9,RU+1,RU*3+CO*2+1,NU+.7],devant=s=>s===JARDIN?NV+.9:s.v+RV+.9,pres=(a,b)=>Math.abs(a-b)<.02;
  const autour=q=>[...salles,CHEF,JARDIN].find(x=>q.u>x.u-.02&&q.u<x.u+x.nu+.02&&q.v>x.v-.02&&q.v<x.v+x.nv+.02);
  function sortie(q,la=autour(q)){
    const l=[];let u=q.u,f=LIGNES.find(x=>pres(x,q.v));
    if(la){if(la===JARDIN&&q.quitte){u=PISTE.entree;l.push([u,q.v])}else if(la===JARDIN){f=devant(la);u=q.chemin.find(p=>pres(p[1],f))?.[0]??q.allee??u;if(!pres(u,q.u))l.push([u,q.v])}f=devant(la);l.push([u,f])}
    else if(f===undefined){if(COULOIRS.some(x=>pres(x,u)))return {u,f:q.v,l,couloir:true};f=LIGNES.find(x=>x>=q.v)??LIGNES.at(-1);l.push([u,f])}
    return {u,f,l,couloir:false};
  }
  function route(q,U,V,s,e){
    const la=autour(q),fin=e?[[U+e,devant(s)],[U+e,V],[U,V]]:[[U,devant(s)],[U,V]],f2=devant(s);
    if(la&&la===s&&s!==JARDIN)return [[U,V]];
    const {u,f,l,couloir}=sortie(q,la);if(couloir)return [[u,f2],...fin];
    if(f===f2)return [...l,...fin];
    const cu=COULOIRS.reduce((m,x)=>Math.abs(u-x)+Math.abs(U-x)<Math.abs(u-m)+Math.abs(U-m)?x:m);return [...l,[cu,f],[cu,f2],...fin];
  }
  const aller=(q,U,V,s,e=0)=>{if(calme||saute){q.u=U;q.v=V;q.chemin=[]}else q.chemin=route(q,U,V,s,e);q.ici=s;q.allee=s===JARDIN?U+e:null;q.quitte=false};
  const enPiste=q=>q.place?.id==='piste',coureuse=q=>enPiste(q)&&q.arrivee;
  const debout=q=>{if(coureuse(q)&&q.chemin.length)q.quitte=true;q.place=null;q.visite=null;q.tour=0;q.pose='';q.tient='';q.arrivee=false};
  const rentrer=q=>{q.chez='';q.dehors=false;debout(q);aller(q,q.su,q.sv,q.salle)};
  /* Après une discussion ou une mission, elle reprend ce qu'elle avait décidé. */
  const reprendre=q=>{q.chez='';q.dehors=false;if(repos&&q.voeu&&!q.chef&&q.etat!=='travaille')q.fait=false;else rentrer(q)};
  /* À côté de qui ? Là où ce collègue se trouve vraiment, sans se mettre sur quelqu'un d'autre. */
  function pres_de(q,a){
    const dehors=a.place&&(!a.chemin.length||coureuse(a)),u=!dehors?a.su:coureuse(a)?a.place.u:a.u,v=!dehors?a.sv:coureuse(a)?a.place.v:a.v,s=dehors?JARDIN:a.salle,l=a.chef?[[2.9,0],[-2.5,.6],[4.1,.5],[-3.7,.2]]:[[1.1,.75],[-1.1,.85],[2.2,1.2],[0,1.5],[.75,-.7],[-.75,-.7]];
    const [x,y]=l.find(([x,y])=>!(dehors&&[u+x,a.allee??u].some(k=>dansEau(k,v+y)))&&!gens.some(g=>g!==q&&g.visite&&Math.hypot(g.visite[0]-u-x,g.visite[1]-v-y)<.8))||l[0];return [Math.max(.3,Math.min(NU-.4,u+x)),Math.min(dehors?FOND-.4:s.v+s.nv-.1,v+y),s];
  }
  /* Elle a décidé. Le programme trace le chemin, c'est tout. */
  function suivre(q){
    const c=q.voeu,meme=q.place&&q.place.id===c.lieu&&(!q.chemin.length||coureuse(q))?q.place:null;q.fait=true;q.vite=ALLURES[c.allure]||1;
    if(meme){const court=coureuse(q);debout(q);q.place=meme;q.arrivee=court;q.quitte=false;if(court)q.vite*=TOUR;return}
    if(c.lieu==='couloirs'&&!calme&&!saute){debout(q);const {u,f,l,couloir}=sortie(q);q.quitte=false;q.tour=1;q.ici=null;q.chemin=couloir?[[u,LIGNES[0]],[COULOIRS[0],LIGNES[0]]]:[...l,[COULOIRS[0],f]];return}
    const a=c.lieu==='collegue'&&qui(c.qui),p=PLACES.find(p=>p.id===c.lieu&&!gens.some(x=>x!==q&&x.place===p));
    if(a&&a!==q){const [u,v,s]=pres_de(q,a);debout(q);q.visite=[u,v];return void aller(q,u,v,s,s===JARDIN?(a.allee??u)-u:0)}
    if(!p)return void rentrer(q);
    debout(q);q.place=p;aller(q,p.u,p.v,JARDIN,p.e);
  }
  /* Elle est arrivée : le geste qu'elle a choisi. */
  function installee(q){
    q.arrivee=true;// Au sport, le lieu dit déjà ce qu'on y fait : courir, soulever, s'étirer, sauter.
    if(enPiste(q)||SPORT.includes(q.place?.pose)){q.pose=q.place.pose;q.tient='';q.dir=q.place.dir;return}
    const g=GESTES[q.voeu?.geste]||GESTES.regarder;q.pose=g[0]||(q.place?.pose&&q.place.pose!=='danse'?q.place.pose:'');q.tient=g[1]||(q.place?.id==='cafe'?'tasse':'');q.dir=q.place?q.place.dir:1;
  }
  const poserToutes=()=>{saute=true;for(const q of gens)if(q.voeu&&!q.chef&&q.etat!=='travaille'){suivre(q);installee(q)}saute=false};
  function vivre(q){
    if(q.chef||q.occupe)return;
    if(q.etat==='travaille'||!repos){if(q.place||q.visite||q.tour||q.pose){rentrer(q);q.fait=!q.voeu}return}   // une mission l'attend, elle reprendra après
    if(q.dehors)return;
    if(!q.fait&&q.voeu)return void(file.some(p=>p.de===q.id||p.a===q.id)||suivre(q));
    if(q.chemin.length)return;
    if(q.tour){q.chemin=[[COULOIRS[0],LIGNES[0]],[COULOIRS[3],LIGNES[0]],[COULOIRS[3],LIGNES.at(-1)],[COULOIRS[0],LIGNES.at(-1)]];return}
    if(q.voeu&&!q.arrivee)installee(q);
    // Sur la piste, elle court, tour après tour. Si quelqu'un vient lui parler, elle finit son tour et l'attend.
    if(coureuse(q)&&!calme&&!file.some(p=>p.de===q.id||p.a===q.id)){const {u0,u1,v0,v1}=PISTE;q.vite=(ALLURES[q.voeu?.allure]||1)*TOUR;q.chemin=[[u1,v0],[u1,v1],[u0,v1],[u0,v0],[q.place.u,q.place.v]]}
  }
  const ensemble=(a,b)=>a.chez===b.id||b.chez===a.id;
  const duree=t=>Math.max(2400,Math.min(12000,t.length*72))*(file.length>4?.6:1);
  function parler(p,de,a){
    p.phase='dit';de.bulle=court(p.texte,150);de.fin=temps+duree(de.bulle);if(p.porte)de.tient='page';dit(p);
  }
  function finir(p){const de=qui(p.de),a=qui(p.a);de.bulle='';de.tient='';for(const q of [de,a])if(q&&q.occupe===p){q.occupe=null;q.libreA=temps+2600;q.arrivee=false}}
  function commencer(){
    const pris=new Set();
    for(const p of [...file]){
      const de=qui(p.de),a=!p.place&&qui(p.a)||de,retire=()=>file.splice(file.indexOf(p),1);
      // Couper la parole : l'autre s'arrête net, au milieu de sa phrase.
      const o=de.occupe;if(p.coupe&&!pris.has(p.de)&&o&&o===a.occupe&&o.phase==='dit'&&o.de===p.a&&temps>a.fin-duree(a.bulle)+900)finir(o);
      if(pris.has(p.de)||pris.has(a.id)||de.occupe||a.occupe){pris.add(p.de);pris.add(a.id);continue}
      pris.add(p.de);pris.add(a.id);
      const pres=de===a||de.chef||ensemble(de,a);
      if(!pres&&(a.dehors&&!a.place||a.tour)){rentrer(a);a.fait=!a.voeu;continue}   // elle marche : elle revient à son bureau pour parler
      if(!pres&&a.chemin.length)continue;                  // elle est au jardin ? On va l'y retrouver
      if(!pres&&(de.place||de.visite||de.tour||de.pose))debout(de);
      retire();de.occupe=a.occupe=p;
      if(pres){if(de.chef&&de.dehors)rentrer(de);parler(p,de,a);continue}
      p.phase='marche';de.dehors=true;de.chez=a.id;if(p.porte)de.tient='page';if(a.place||a.visite){const u=Math.min(NU-.4,a.u+1.1);aller(de,u,Math.min(FOND-.4,a.v+.75),a.ici,a.ici===JARDIN?(a.allee??u)-u:0)}else aller(de,a.su+(a.chef?1.9:1.1),a.sv+.75,a.salle);
    }
  }
  function tic(dt){
    temps+=dt;
    for(const q of gens){
      let r=dt*.0068*q.vite;
      while(r>0&&q.chemin.length){const [U,V]=q.chemin[0],du=U-q.u,dv=V-q.v,D=Math.hypot(du,dv);if(D>.01)q.dir=Math.abs(du)>Math.abs(dv)?(du>0?0:2):(dv>0?1:3);if(D<=r){q.u=U;q.v=V;r-=D;q.chemin.shift()}else{q.u+=du/D*r;q.v+=dv/D*r;q.pas+=r;r=0}}
      const p=q.occupe;
      if(p&&p.de===q.id){if(p.phase==='marche'&&!q.chemin.length)parler(p,q,qui(p.a));else if(p.phase==='dit'&&temps>q.fin)finir(p)}
    }
    commencer();
    for(const q of gens){
      if(repos||q.place||q.visite||q.tour||q.pose)vivre(q);
      if(q.dehors&&!q.place&&!q.occupe&&!q.chemin.length&&temps>q.libreA&&!file.some(p=>p.de===q.id||p.a===q.id))reprendre(q);
      if(!q.chemin.length)q.dir=(q.place||q.pose)&&!q.occupe&&!q.bulle?q.pose==='danse'?[1,0,1,3][(temps/900+q.su|0)%4]:q.place?q.place.dir:1:repos&&!q.etat&&!q.chef&&!q.occupe&&!q.dehors&&!q.bulle?[1,1,1,0,1,1,3,1][(temps/6000+q.su*7+q.sv|0)%8]:q.dehors||q.bulle||q.occupe?1:q.etat==='travaille'&&!q.chef?3:1;
    }
  }
  /* La fenêtre était cachée : on ne rejoue pas le passé, tout le monde est à sa place. */
  function sauter(){while(file.length)dit(file.shift());for(const q of gens){if(q.occupe&&q.occupe.phase==='marche'&&q.occupe.de===q.id)dit(q.occupe);q.occupe=null;q.bulle='';debout(q);q.allee=null;q.dehors=false;q.chez='';q.chemin=[];q.quitte=false;q.u=q.su;q.v=q.sv;q.ici=q.salle}if(repos)poserToutes()}
  return {gens,salles,qui,recevoir,tic,sauter,temps:()=>temps,espace:()=>espace,version:()=>version,vides:()=>libres,anime:()=>file.length>0||gens.some(q=>q.occupe||q.bulle||q.etat),repos:()=>repos};
}

/* ---------- 2. le dessin : tout est petit, puis agrandi sans lisser ---------- */
const T=(h,s,l)=>'hsl('+h+','+s+'%,'+l+'%)';
/* Une boîte en biais : trois faces, colonne par colonne. (x,y) = le coin de devant, en bas. a = largeur vers u, b = largeur vers v. */
function boite(g,x,y,a,b,h,dessus,gauche,droite){
  g.fillStyle=gauche;for(let i=0;i<a;i++)g.fillRect(x-a+i,y-((a-1-i)>>1)-h,1,h);
  g.fillStyle=droite;for(let j=0;j<b;j++)g.fillRect(x+j,y-(j>>1)-h,1,h);
  g.fillStyle=dessus;const yl=y-((a-1)>>1)-h,pic=yl-((b-1)>>1);
  for(let m=0;m<a+b;m++){const bas=m<a?y-((a-1-m)>>1)-h:y-((m-a)>>1)-h,ht=m<b?yl-(m>>1):pic+((m-b)>>1);g.fillRect(x-a+m,Math.min(ht,bas-1),1,Math.max(1,bas-ht))}
}
/* Un petit dessin à plat : une lettre par pixel. */
function pixels(g,x,y,lignes){lignes.forEach((l,r)=>[...l].forEach((p,i)=>{if(COULEURS[p]){g.fillStyle=COULEURS[p];g.fillRect(x+i,y+r,1,1)}}))}
const OBJETS={plante:['.v.v.','vvvvv','.vvv.','.ooo.','.ooo.'],lampe:['.jjj.','jjjjj','..n..','..n..','.nnn.'],tasse:['..b..','.b...','bbbb.','bbbbb','bbbb.'],livres:['uuuu.','.rrrr','jjjj.','.vvvv'],peluche:['o...o','ooooo','onono','ooooo','.ooo.'],drapeau:['nrrr.','nrrrr','nrrr.','n....','n....'],cactus:['..v..','v.v.v','vvvvv','..v..','.ooo.'],trophee:['jjjjj','jjjjj','.jjj.','..j..','.jjj.']};
const CHAPEAUX={noeud:['pp...pp','pppjppp','pp...pp'],fleur:['..p.p..','.ppjpp.','..p.p..','...v...'],antenne:['...c...','...n...','...n...']};
const COEUR=['p.p','ppp','.p.'];
const NUANCES={noir:[215,16,25],gris:[210,10,62],blanc:[210,25,93],brun:[24,45,35],blond:[44,82,66],roux:[18,78,52],rouge:[0,78,60],orange:[28,90,62],jaune:[47,92,66],vert:[135,45,54],turquoise:[172,55,58],bleu:[215,75,64],violet:[265,62,68],rose:[330,78,75]};
const tons=n=>{const c=Object.hasOwn(NUANCES,n||'')?NUANCES[n]:null;return c&&[T(...c),T(c[0],c[1],c[2]*.8|0),T(c[0],c[1],c[2]*.64|0)]};
function creerDessin(toile,scene){
  const c=toile.getContext('2d'),petit=document.createElement('canvas'),d=petit.getContext('2d'),images=new Map();
  let L=0,F=2,P=1,LW=0,LH=0,ox=0,oy=0,sol=null,bulles=[],peint='{}';const teinte=s=>scene.espace().sols[s.id]??s.h;
  const X=(u,v)=>ox+Math.round((u-v)*A),Y=(u,v)=>oy+Math.round((u+v)*A/2),toutes=()=>[...scene.salles,CHEF];
  function image2(cle,w,h,f){let i=images.get(cle);if(!i){if(images.size>1500)images.clear();i=document.createElement('canvas');i.width=w;i.height=h;f(i.getContext('2d'));images.set(cle,i)}return i}
  /* Un petit personnage carré. dir : 0 vers u, 1 vers v, 2 et 3 de dos. */
  function perso(q,marche){
    const t=scene.temps(),pas=marche?(q.pas*2.6|0)%2+1:0,cligne=(t+q.su*911+q.sv*370)%4300<140,l=q.look||{},coiffe=l.chapeau||'',leve2=!marche&&!q.occupe&&q.pose==='muscle'?1+((t/750+q.su|0)%2):0,bas=!marche&&(q.pose==='assis'||q.pose==='dort'||q.pose==='etire'&&!q.occupe&&(t/1300+q.su|0)%2===0)&&q.dir===1,yeux=cligne||bas&&q.pose==='dort'&&!q.occupe,cle=[q.h,q.k,q.dir,pas,yeux,q.tient,q.etat==='travaille',coiffe,bas,l.coiffure,l.cheveux,l.tenue,l.habit,l.accessoire,leve2].join();
    return image2(cle,44,48,g=>{
      const x=22,y=40,face=q.dir,vers=face===0||face===2,h=q.h,c1=tons(l.habit)||[T(h,58,60),T(h,56,47),T(h,55,38)],c2=[T(h,62,86),T(h,52,76),T(h,46,65)],n=[T(h,28,34),T(h,30,26),T(h,30,21)],or=['#ffe58f','#ffcf4d','#d99f22'],noir=['#46525f','#2b3641','#1f2831'];
      g.fillStyle='rgba(5,8,14,.34)';for(let i=-3;i<=3;i++)g.fillRect(x-9+Math.abs(i),y-3+i,18-Math.abs(i)*2,1);
      if(bas){boite(g,x-4,y+1,3,7,3,...n);boite(g,x+1,y+3,3,7,3,...n)}else{boite(g,x-3,y-1-(pas===1?2:0),4,4,3,...n);boite(g,x+3,y-1-(pas===2?2:0),4,4,3,...n)}
      // Son look : une tenue, un accessoire, une coiffure. gauche et droite peignent une colonne sur l'une des deux faces qu'on voit.
      const bx=x+(vers?1:0),by=y-3,ba=vers?6:8,bb=vers?8:6,gauche=(X0,Y0,a,i,z,n,k)=>{g.fillStyle=k;g.fillRect(X0-a+i,Y0-((a-1-i)>>1)-z-n,1,n)},droite=(X0,Y0,j,z,n,k)=>{g.fillStyle=k;g.fillRect(X0+j,Y0-(j>>1)-z-n,1,n)};
      const bande=(z,n,k)=>{for(let i=0;i<ba;i++)gauche(bx,by,ba,i,z,n,k);for(let i=0;i<bb;i++)droite(bx,by,i,z,n,k)},devant=(i,z,n,k)=>{if(face===1)gauche(bx,by,8,i,z,n,k);if(face===0)droite(bx,by,i,z,n,k)};
      const tissu=tons(['rouge','orange','rose'].includes(l.habit)?'turquoise':'rouge'),dos=()=>{
        if(l.accessoire==='cape')boite(g,...[[x-6,y-3,2,10],[x+6,y-3,10,2],[bx+1,by+1,2,10],[bx-1,by+1,10,2]][face],8,...tissu);
        if(l.accessoire==='sac-a-dos')boite(g,...[[x-7,y-4,4,7],[x+7,y-4,7,4],[bx+2,by,3,6],[bx-2,by,6,3]][face],6,...tissu)};
      if(face<2)dos();
      if(l.tenue==='robe')boite(g,bx+1,by+2,ba+3,bb+3,4,...c1);
      boite(g,bx,by,ba,bb,7,...(l.tenue==='salopette'?tons(l.habit==='blanc'?'bleu':'blanc'):c1));
      if(l.tenue==='rayures'){const k=l.habit==='blanc'?'#6ea8ff':'#fff';bande(1,1,k);bande(3,1,k);bande(5,1,k)}
      if(l.tenue==='salopette'){boite(g,bx,by,ba,bb,3,...c1);for(const i of [1,2,5,6])devant(i,3,4,c1[1]);for(const i of [3,4])devant(i,3,1,c1[1])}
      if(l.tenue==='costume'){const f=l.habit==='blanc'||l.habit==='gris'?'#2b3641':'#fff';for(const i of [2,3,4,5])devant(i,3+(i===2||i===5?2:0),4-(i===2||i===5?2:0),f);devant(3,2,4,tissu[0]);devant(4,2,4,tissu[1])}
      if(l.tenue==='pull'){bande(0,1,c1[0]);bande(3,2,c1[0]);bande(3,1,'#fff')}
      if(l.accessoire==='sac-a-dos')for(const i of [1,6])devant(i,1,5,tissu[1]);
      if(l.accessoire==='etoile'){devant(5,3,1,'#ffd873');devant(4,2,3,'#ffd873');devant(3,3,1,'#ffd873')}
      if(l.accessoire==='noeud-papillon'){for(const [i,z,n] of [[1,3,3],[2,4,1],[3,4,1],[4,4,1],[5,3,3]])devant(i,z,n,tissu[0])}
      if(l.accessoire==='echarpe'){boite(g,x,y-6,9,9,3,...tissu);devant(1,0,5,tissu[1]);devant(2,1,4,tissu[0])}
      if(face>1)dos();
      boite(g,x,y-9,10,10,9,...c2);
      const visage=cote=>{for(let i=1;i<9;i++){const px=cote?x+i:x-10+i,py=cote?y-9-(i>>1):y-9-((9-i)>>1),oeil=i===2||i===3||i===6||i===7;g.fillStyle='#15222e';g.fillRect(px,py-7,1,5);if(oeil){g.fillStyle=yeux?'#5fb7aa':'#9ffbea';g.fillRect(px,py-(yeux?4:6),1,yeux?1:3)}}};
      if(face===1)visage(false);if(face===0)visage(true);
      if(face>1){g.fillStyle=T(h,45,54);for(let i=3;i<7;i++)g.fillRect(face===3?x-10+i:x+i,(face===3?y-9-((9-i)>>1):y-9-(i>>1))-5,1,2)}
      if(l.accessoire==='lunettes'&&face<2)for(let i=1;i<9;i++){const px=face?x-10+i:x+i,py=face?y-9-((9-i)>>1):y-9-(i>>1);g.fillStyle='#ffcf4d';if([1,4,5,8].includes(i))g.fillRect(px,py-7,1,5);else{g.fillRect(px,py-7,1,1);g.fillRect(px,py-3,1,1)}}
      const poil=l.coiffure&&l.coiffure!=='aucune'?tons(l.cheveux)||tons('brun'):null,dur=q.chef||['couronne','casquette','bonnet','haut-de-forme','casque'].includes(coiffe);let leve=0;
      if(poil){
        const crete=l.coiffure==='crete',long=l.coiffure==='longs'?11:l.coiffure==='boucles'?6:3,tete=(cote,i,n)=>(cote?gauche(x,y-9,10,i,9-n,n,poil[1]):droite(x,y-9,i,9-n,n,poil[2]));
        if(!crete)for(let i=0;i<10;i++){   // la frange devant, plus long derrière
          if(face===0){tete(true,i,i<6?long:2);tete(false,i,1)}
          if(face===1){tete(false,i,i>3?long:2);tete(true,i,1)}
          if(face===2){tete(false,i,Math.max(5,long));tete(true,i,i>3?long:2)}
          if(face===3){tete(true,i,Math.max(5,long));tete(false,i,i<6?long:2)}
        }
        if(l.coiffure==='couettes')for(const a of [-9,10]){boite(g,x+a,y-13,3,3,2,...tissu);boite(g,x+a,y-8,4,4,6,...poil)}
        if(!dur){
          if(!crete)boite(g,x,y-17,10,10,l.coiffure==='boucles'?4:3,...poil);leve=crete?0:3;
          if(l.coiffure==='pointes')for(const [a,b] of [[0,-10],[-5,-5],[5,-5],[0,0]])boite(g,x+a,y-19+b*.9|0,4,4,4,...poil);
          if(l.coiffure==='boucles')for(const [a,b] of [[0,-9],[-6,-5],[6,-5],[0,-1],[-9,4],[9,4]])boite(g,x+a,y-18+b,5,5,4,...poil);
          if(l.coiffure==='chignon'){boite(g,x,y-23,5,5,5,...poil);leve=6}
          if(crete){boite(g,...(vers?[x+3,y-18,10,3]:[x-3,y-18,3,10]),5,...poil);leve=4}
        }
      }
      const haut=y-23,couronne=()=>{boite(g,x,y-17,10,10,3,...or);g.fillStyle=or[1];for(const [a,b] of [[-10,-4],[-1,0],[8,-4],[-1,-9]]){g.fillRect(x+a,y-22+b,3,3);g.fillRect(x+a+1,y-24+b,1,2)}};
      if(q.chef||coiffe==='couronne')couronne();
      else if(coiffe==='casquette'){boite(g,x,y-17,10,10,3,...c1);boite(g,x-5,y-14,6,4,2,...c1)}
      else if(coiffe==='bonnet'){boite(g,x,y-16,10,10,4,...c1);boite(g,x,y-23,4,4,3,'#fff','#e9eef3','#cfd9e2')}
      else if(coiffe==='haut-de-forme'){boite(g,x,y-17,12,12,1,...noir);boite(g,x,y-20,7,7,8,...noir)}
      else if(coiffe==='casque'){boite(g,x,y-15,11,11,5,'#ffd873','#f0b93e','#c98f22')}
      else if(CHAPEAUX[coiffe])pixels(g,x-3,haut-leve-CHAPEAUX[coiffe].length+1,CHAPEAUX[coiffe]);
      else if(coiffe==='aucun'||poil){}
      else if(q.k===0){g.fillStyle=T(h,40,45);g.fillRect(x,haut-5,1,6);g.fillStyle=q.etat==='travaille'?'#6dedda':T(h,80,70);g.fillRect(x-1,haut-7,3,3)}
      else if(q.k===1){boite(g,x-8,y-14,3,3,5,...n);boite(g,x+9,y-14,3,3,5,...n)}
      else boite(g,x,y-17,10,10,3,...c1);
      // Les haltères : à la poitrine, puis au-dessus de la tête.
      if(leve2){const z=leve2===1?y-7:y-31;g.fillStyle='#c3cdd7';for(let i=-13;i<=11;i++)g.fillRect(x-1+i,z+(i>>1),1,2);boite(g,x-11,z-1,3,6,7,'#53606e','#2b3641','#1f2831');boite(g,x+13,z+10,3,6,7,'#53606e','#2b3641','#1f2831')}
      if(q.tient==='tasse'){const m=face===0||face===3?1:-1;boite(g,x+m*8+2,y-3,3,3,4,'#6b4a35','#ffffff','#cfd9e2')}
      if(q.tient==='livre'){boite(g,x-6,y-1,2,7,5,'#fff','#ff9ed2','#d9739f')}
      if(q.tient==='page'){const m=face===0||face===3?1:-1;boite(g,x+m*9+2,y-2,2,6,8,'#fff','#e9eef3','#cfd9e2');g.fillStyle='#7f93a5';for(let i=0;i<3;i++)g.fillRect(x+m*9+3,y-8+i*2,4,1)}
    });
  }
  const bureau=(ecran,grand,objet)=>image2('bureau'+ecran+grand+objet,80,64,g=>{
    const x=40,y=50,bois=['#d9a877','#b07c50','#8f6240'];boite(g,x+(grand?6:0),y+(grand?3:0),grand?30:17,9,7,...bois);
    const poste=(a,b)=>{boite(g,a,b-7,3,2,2,'#46525f','#3a4550','#2d3640');boite(g,a+4,b-7,11,2,9,'#53606e','#1c252f','#2d3640');g.fillStyle=ecran||'#2b3845';for(let i=1;i<10;i++)g.fillRect(a-7+i,b-7-((10-i)>>1)-8,1,7)};
    if(grand){poste(x-10,y-9);poste(x+3,y-3)}else poste(x-3,y-5);
    if(OBJETS[objet])pixels(g,x+2,y-8-OBJETS[objet].length,OBJETS[objet]);else if(!grand&&!objet){g.fillStyle='#f3f6f9';g.fillRect(x+3,y-12,3,2)}
  });
  /* Son dessin à lui, planté devant sa place. */
  const fanion=lignes=>image2('fanion'+lignes.join(''),12,24,g=>{g.fillStyle='#8a97a5';g.fillRect(0,0,1,23);g.fillStyle='#0f1820';g.fillRect(1,0,10,10);pixels(g,2,1,lignes)});
  const plante=()=>image2('plante',30,40,g=>{const v=['#6fd08c','#3f9c61','#2f7a4b'];boite(g,15,34,6,6,5,'#e0916a','#c06f4a','#9c5638');boite(g,16,29,9,9,6,...v);boite(g,14,24,6,6,6,...v)});
  const mur=(h,vif)=>image2('mur'+h+vif,20,40,g=>boite(g,A,34,A,2,14,T(h,45,vif?72:60),T(h,42,vif?46:36),T(h,40,28)));
  const armoire=()=>image2('armoire',40,60,g=>{boite(g,20,50,10,9,24,'#5b6878','#36414d','#28313b');g.fillStyle='#1a222b';for(let r=0;r<4;r++)for(let i=2;i<9;i++)g.fillRect(10+i,50-((9-i)>>1)-21+r*5,1,3)});
  /* Le jardin : l'herbe et l'étang sont dans le sol, le reste est debout. */
  const bois=['#d9a877','#b07c50','#8f6240'],DEBOUT=[
    ['arbre',1.1,2.2,(g,x,y)=>{boite(g,x,y,4,4,12,...bois);for(const [a,b,c,s] of [[5,10,16,0],[4,17,12,6],[2,23,7,10]])boite(g,x+a,y-b,c,c,8,T(118,38,56-s/2),T(125,38,38-s/3),T(130,40,30))}],
    ['banc',4.9,1.35,(g,x,y)=>{boite(g,x,y,30,7,5,...bois);boite(g,x+6,y-3,30,2,12,...bois)}],
    ...[[8,'#ff9ed2','#d9739f'],[10.6,'#8fb8ff','#5d86cf'],[13.2,'#ffd873','#d9a93c']].map(([u,a,b])=>['transat'+u,u+.6,2.9,(g,x,y)=>{boite(g,x+13,y-7,13,3,14,a,b,b);boite(g,x,y,13,15,4,a,b,b)},-1.5]),
    ['cafe',25.2,1.3,(g,x,y)=>{boite(g,x,y,14,10,20,'#ff8a7a','#c9463f','#97312d');g.fillStyle='#1a222b';g.fillRect(x-11,y-13,7,7);g.fillStyle='#6dedda';g.fillRect(x-10,y-16,2,1);g.fillStyle='#fff';g.fillRect(x-9,y-9,3,3)}],
    ['table',30.4,7.2,(g,x,y)=>{boite(g,x,y,30,14,7,'#4f9ed6','#2f6d9c','#255678');g.fillStyle='#e9f3fa';for(let j=0;j<14;j++)g.fillRect(x-15+j,y-7-(j>>1)-9,1,3);for(let i=0;i<30;i+=1)g.fillRect(x-30+i+7,y-((29-i)>>1)-7-4,1,1)}],
    ['radio',33.7,1.6,(g,x,y)=>{boite(g,x,y,13,6,11,'#53606e','#2f3a46','#232c36');g.fillStyle='#ffcf4d';g.fillRect(x-10,y-8,3,3);g.fillRect(x-5,y-6,3,3);g.fillStyle='#6dedda';g.fillRect(x-10,y-12,8,1)}],
    ['halteres',18.4,8.2,(g,x,y)=>{boite(g,x,y,10,4,3,...bois);for(const i of [0,4,8]){boite(g,x-i,y-3-(i>>1),2,5,4,'#53606e','#2b3641','#1f2831')}}],
    ['arbre2',28.6,.9,(g,x,y)=>{boite(g,x,y,3,3,8,...bois);boite(g,x+4,y-7,11,11,8,T(100,40,54),T(105,40,37),T(112,42,29));boite(g,x+2,y-13,7,7,6,T(100,42,60),T(105,40,41),T(112,42,32))}]];
  /* Ce qu'elles ont demandé, et que le grand chef a accepté. (x,y) : le coin de devant. */
  const vert=(h,l)=>[T(h,40,l),T(h+6,42,l-16),T(h+12,44,l-24)],OBJETS_JARDIN={
    fontaine:(g,x,y,t)=>{boite(g,x+9,y,18,18,5,'#aebac6','#7f8d9b','#667380');boite(g,x+6,y-3,12,12,3,'#5fb4e6','#3d86b8','#357aaa');boite(g,x+2,y-6,4,4,10,'#c3cdd7','#8a97a5','#6d7985');g.fillStyle='#bfe6ff';for(let i=0;i<6;i++){const k=(t/500+i/6)%1,a=i%2?1:-1;g.fillRect(x+a*(1+k*7)|0,y-20-(Math.sin(k*3.1)*6|0)+(k*8|0),2,2)}},
    lampadaire:(g,x,y)=>{g.fillStyle='rgba(255,224,130,.14)';for(let i=0;i<9;i++)g.fillRect(x-14+i,y-3-i/2|0,28-i*2,i+3);boite(g,x+2,y,5,5,3,'#53606e','#36414d','#28313b');boite(g,x+1,y-3,2,2,24,'#6b7887','#46525f','#36414d');boite(g,x+3,y-27,6,6,6,'#fff3c4','#ffe08a','#ffcf4d')},
    parasol:(g,x,y)=>{boite(g,x,y,2,2,20,'#d9a877','#b07c50','#8f6240');for(const [a,b,h] of [[22,20,3],[14,23,3],[6,26,2]])boite(g,x+a/2,y-b+a/4|0,a,a,h,'#ff8a7a','#ff6b6b','#c9463f')},
    potager:(g,x,y)=>{boite(g,x+9,y,18,16,3,'#7a5536','#5e4029','#4a3220');for(let i=0;i<3;i++)for(let k=0;k<3;k++){const a=x-5+i*5-k*4,b=y-5-(i+k)*2-1;boite(g,a+2,b,3,3,3,...vert(105,52));g.fillStyle=['#ff6b6b','#ffa94d','#ffd873'][k];g.fillRect(a,b-4,2,2)}},
    feu:(g,x,y,t)=>{boite(g,x+6,y,4,12,3,'#8f6240','#6d4a30','#573a25');boite(g,x+4,y-2,12,4,3,'#a87449','#7d5636','#63442b');for(let i=0;i<5;i++){const h=5+((t/110+i*7|0)*13%7);g.fillStyle=['#ff6b6b','#ffa94d','#ffd873','#ffa94d','#ff6b6b'][i];g.fillRect(x-5+i*2,y-5-h,3,h)}},
    tente:(g,x,y)=>{for(let i=0;i<14;i++)boite(g,x+14-i,y-i,Math.max(2,26-i*2),18,1,'#ffb35c','#ffa94d','#d9822b');g.fillStyle='#3b2a1c';for(let i=0;i<8;i++)g.fillRect(x+15-i,y-4-i*.5|0,1,8-i)},
    statue:(g,x,y)=>{boite(g,x+6,y,12,12,6,'#c3cdd7','#8a97a5','#6d7985');boite(g,x+3,y-9,6,6,9,'#dbe3ea','#a7b3bf','#8a97a5');boite(g,x+4,y-18,8,8,7,'#e9eef3','#b8c3cd','#98a5b1');g.fillStyle='#ffcf4d';g.fillRect(x-3,y-31,7,2)},
    fleurs:(g,x,y)=>{boite(g,x+9,y,18,14,2,...vert(112,44));['#ff9ed2','#ffd873','#ffffff','#ff6b6b','#c9a6ff','#ffa94d','#8fb8ff','#ff9ed2','#ffd873'].forEach((c,i)=>{const a=x-6+(i%3)*5-(i/3|0)*4,b=y-5-(i%3)*2-(i/3|0)*2;g.fillStyle='#3f9c61';g.fillRect(a+1,b-3,1,4);g.fillStyle=c;g.fillRect(a,b-6,3,3)})},
    sapin:(g,x,y)=>{boite(g,x+1,y,4,4,6,'#d9a877','#b07c50','#8f6240');for(const [a,b] of [[18,5],[14,12],[10,19],[5,26]])boite(g,x+a/2-1|0,y-b+a/4|0,a,a,6,...vert(140,46))},
    trampoline:(g,x,y)=>{for(const [a,b] of [[11,0],[-9,-5],[0,-10]])boite(g,x+a,y+b/2,2,2,6,'#53606e','#36414d','#28313b');boite(g,x+11,y-5,22,20,3,'#2b3641','#6ea8ff','#4a7fd1')},
    bibliotheque:(g,x,y)=>{boite(g,x+3,y,20,7,24,'#d9a877','#7d5636','#8f6240');for(let k=0;k<3;k++)for(let i=0;i<16;i++){g.fillStyle=['#ff6b6b','#6ea8ff','#ffd873','#6fd08c','#c9a6ff'][(i*3+k*2)%5];g.fillRect(x-15+i,y-9-k*7-((16-i)>>1),1,5)}},
    cabane:(g,x,y)=>{boite(g,x+11,y,22,20,15,'#b07c50','#c98f5e','#9c6b43');for(let i=0;i<9;i++)boite(g,x+13-i,y-15-i,Math.max(3,26-i*3),22,1,'#ff8a7a','#c9463f','#97312d');g.fillStyle='#3b2a1c';for(let i=0;i<6;i++)g.fillRect(x-3+i,y-4-((6-i)>>1),1,9);}
  };
  const VIVANTS=['fontaine','feu'];
  const POISSONS=['#ffa94d','#ff8a7a','#ffd873'],NOTE=['.nn','.n.','nn.'],DORT=['ccc','.c.','ccc'];
  function jardin(ajoute,t){
    const B=(u,v)=>[X(JARDIN.u+u,JARDIN.v+v),Y(JARDIN.u+u,JARDIN.v+v)];
    for(const [id,u,v,f,z=-.55] of DEBOUT){const [x,y]=B(u,v);ajoute(JARDIN.u+JARDIN.v+u+v+z,()=>d.drawImage(image2('jardin'+id,80,80,g=>f(g,50,72)),x-50,y-72))}
    for(const o of scene.espace().objets){const p=EMPLACEMENTS[o.n],f=OBJETS_JARDIN[o.quoi];if(!p||!f)continue;const x=X(p[0],p[1]),y=Y(p[0],p[1]),k=VIVANTS.includes(o.quoi)?t/120|0:0;ajoute(p[0]+p[1]+.4,()=>d.drawImage(image2('objet'+o.quoi+k%50,80,80,g=>f(g,40,66,k%50*120)),x-40,y-66))}
    POISSONS.forEach((c,i)=>{const a=t/(2600+i*700)+i*2,[x,y]=B(18.9+Math.cos(a)*2,3.5+Math.sin(a)*.9);d.fillStyle=c;d.fillRect(x,y,4,2);d.fillRect(x+(Math.sin(a)>0?4:-1),y-1,1,3)});
    const j=scene.gens.filter(q=>q.place&&q.place.id==='pingpong'&&!q.chemin.length&&!q.occupe);
    if(j.length===2){const k=t%1500/750,s=k<1?k:2-k,[x,y]=B(27.7+s*3.2,6.6);ajoute(JARDIN.v+46,()=>{d.fillStyle='#fff';d.fillRect(x,y-12-Math.round(Math.abs(Math.sin(k*Math.PI*2))*7),2,2)})}
    for(const q of scene.gens){
      if(q.chemin.length||q.occupe)continue;const x=X(q.u,q.v),y=Y(q.u,q.v);
      if(q.pose==='dort')ajoute(q.u+q.v+3,()=>{const k=t/1400%2;pixels(d,x+7+Math.round(k*3),y-26-Math.round(k*7),DORT)});
      // La corde passe sous les pieds pendant le saut, puis au-dessus de la tête.
      if(q.pose==='saute')ajoute(q.u+q.v+.2,()=>{const r=-Math.cos((t/460+q.su)%1*Math.PI*2)*20;d.fillStyle='#ffd873';let avant=y-13;for(let i=-13;i<=13;i++){const z=Math.round(y-13+r*Math.sqrt(1-i*i/169));d.fillRect(x+i,Math.min(z,avant),1,Math.max(1,Math.abs(z-avant)));avant=z}});
      if(q.pose==='danse')ajoute(q.u+q.v+3,()=>{const k=(t/1100+q.su)%2;pixels(d,x+9,y-24-Math.round(k*7),NOTE.map(l=>l.replace(/n/g,'j')))});
    }
  }
  function carreau(g,u,v,coul){g.fillStyle=coul;const x=X(u,v),y=Y(u,v);for(let i=0;i<A;i++){const k=i>>1;g.fillRect(x-A+i,y+A/2-k-1,1,k*2+2);g.fillRect(x+A-1-i,y+A/2-k-1,1,k*2+2)}}
  function faireSol(){
    sol=document.createElement('canvas');sol.width=LW;sol.height=LH;const g=sol.getContext('2d');
    boite(g,X(NU+BORD,FOND+BORD),Y(NU+BORD,FOND+BORD)+8,Math.round((NU+BORD*2)*A),Math.round((FOND+BORD*2)*A),8,'#3b4252','#262c38','#1d222c');
    for(let u=-1;u<NU+1;u++)for(let v=-1;v<NV+2;v++)carreau(g,u,v,(u+v)%2?'#434b5c':'#3e4656');
    for(let u=-1;u<NU+1;u++)for(let v=0;v<JV+1;v++){const {u0,u1,v0,v1}=ETANG,coin=v===v1-1&&u===u1-1||v===v0&&u===u0,eau=u>=u0&&u<u1&&v>=v0&&v<v1&&!coin,bord=!eau&&u>=u0-1&&u<=u1&&v>=v0&&v<=v1;carreau(g,u,JARDIN.v+v,eau?(u+v)%2?'#3d86b8':'#357aaa':bord?'#8a97a5':T(112,30,(u*7+v*3)%5<2?33:30))}
    // La piste, avec sa ligne blanche, et le tapis du coin sport.
    for(let u=1;u<13;u++)for(let v=6;v<12;v++)if(v===6||v===11||u===1||u===12)carreau(g,JARDIN.u+u,JARDIN.v+v,(u+v)%2?'#b5583f':'#ad523a');
    const trait=(u,v,U,V)=>{const n=Math.round(Math.max(Math.abs(U-u),Math.abs(V-v))*A);g.fillStyle='rgba(255,255,255,.62)';for(let i=0;i<=n;i++)g.fillRect(X(JARDIN.u+u+(U-u)*i/n,JARDIN.v+v+(V-v)*i/n),Y(JARDIN.u+u+(U-u)*i/n,JARDIN.v+v+(V-v)*i/n),1,1)};
    for(const [u,v,U,V] of [[1,6,13,6],[13,6,13,12],[13,12,1,12],[1,12,1,6],[2,7,12,7],[12,7,12,11],[12,11,2,11],[2,11,2,7],[5.2,6,5.2,7]])trait(u,v,U,V);
    boite(g,X(JARDIN.u+21.2,JARDIN.v+9.1),Y(JARDIN.u+21.2,JARDIN.v+9.1),17,11,1,'#6ea8ff','#4a7fd1','#3d6cb5');
    for(let i=0;i<130;i++){const u=i*37%340/10,v=.3+i*53%125/10;if(u>14.8&&u<23.2&&v>1.8&&v<6.2||u<13.2&&v>5.8&&v<12.2&&!(u>2.2&&u<11.6&&v>7.2&&v<10.6))continue;const x=X(u,JARDIN.v+v),y=Y(u,JARDIN.v+v);g.fillStyle=i%5?T(112,34,44):['#ffd873','#ff9ed2','#ffffff'][i%3];g.fillRect(x,y,1,2);g.fillRect(x+2,y+1,1,1)}
    for(const s of toutes())for(let u=0;u<s.nu;u++)for(let v=0;v<s.nv;v++)carreau(g,s.u+u,s.v+v,T(teinte(s),30,(u+v)%2?39:35));
    for(const [a,b] of scene.vides())for(let u=0;u<RU;u++)for(let v=0;v<RV;v++)carreau(g,a*(RU+CO)+u,b*(RV+CO)+v,(u+v)%2?'#7a6a58':'#726250');   // une place libre pour un futur groupe : du parquet et des plantes
  }
  function placer(large){   // petite fenêtre : on réduit, pour voir tout le jardin sans rien couper
    P=Math.min(3,root.devicePixelRatio||1);L=Math.max(560,large);const brut=L*P/LARGE;F=brut>=3?Math.floor(brut):Math.max(.5,Math.floor(brut*8)/8);LW=Math.ceil(L*P/F);LH=HAUT+Math.ceil((NU+FOND+BORD*2)*A/2)+14;
    toile.width=Math.round(LW*F);toile.height=Math.round(LH*F);toile.style.width=L+'px';toile.style.height=LH*F/P+'px';petit.width=LW;petit.height=LH;ox=Math.round(LW/2-(NU-FOND)*A/2);oy=HAUT+Math.round(BORD*A/2);faireSol();
  }
  const police=(gras,t)=>gras+' '+t+'px ui-monospace,Menlo,monospace';
  function cadre(x,y,w,h,fond,bord){const u=3;c.fillStyle=bord;c.fillRect(x+u,y-u,w-2*u,h+2*u);c.fillRect(x-u,y+u,w+2*u,h-2*u);c.fillRect(x,y,w,h);c.fillStyle=fond;c.fillRect(x+u,y,w-2*u,h);c.fillRect(x,y+u,w,h-2*u)}
  function enseigne(s,Z){
    c.save();c.transform(1,.5,0,1,X(s.u,s.v)*Z,Y(s.u,s.v)*Z);let t=14;c.font=police(700,t);const w=s.nu*A*Z-10;while(c.measureText(s.nom).width>w&&t>6){t-=.5;c.font=police(700,t)}
    let nom=s.nom;while(c.measureText(nom).width>w+5&&/ /.test(nom))nom=nom.replace(/(?: (?:de|du|des|et|la|le|à))? [^ ]*$/,'');   // un nom trop long pour le mur : ses premiers mots
    c.fillStyle='#fff';c.fillText(nom,6,-6.2*Z);c.restore();
  }
  function bulle(q,Z){
    const nom=q.nomme||q.nom;c.font=police(600,12.5);const l=[nom];let m='';for(const w of q.bulle.split(' ')){const s=m?m+' '+w:w;if(c.measureText(s).width>200&&m){l.push(m);m=w}else m=s}l.push(m);
    const w=Math.max(...l.map(s=>c.measureText(s).width))+22,h=l.length*17+14,px=X(q.u,q.v)*Z,tete=(Y(q.u,q.v)-(q.chef?36:32))*Z;let x=Math.max(8,Math.min(L-w-8,px-w/2)),y=tete-h-10;
    const touche=o=>x<o[0]+o[2]+8&&x+w+8>o[0]&&y<o[1]+o[3]+8&&y+h+8>o[1];
    for(const o of bulles)if(touche(o))y=o[1]-h-12;if(y<6)y=6;for(const o of bulles)if(touche(o))x=o[0]+o[2]+12+w<L?o[0]+o[2]+12:o[0]-w-12;
    bulles.push([x,y,w,h]);cadre(x,y,w,h,'#fff','#1a2430');const t=Math.max(x+10,Math.min(x+w-16,px-3));c.fillStyle='#1a2430';c.fillRect(t-3,y+h,12,4);c.fillRect(t,y+h+4,6,4);c.fillStyle='#fff';c.fillRect(t,y+h-1,6,4);
    c.fillStyle='#12202b';c.textBaseline='middle';l.forEach((s,i)=>{c.fillStyle=i?'#12202b':T(q.h,70,34);c.fillText(s,x+11,y+16+i*17)});c.textBaseline='alphabetic';
  }
  function dessiner(choisi){
    if(!sol)return;const p=JSON.stringify(scene.espace().sols);if(p!==peint){peint=p;faireSol()}const t=scene.temps(),gens=scene.gens,o=[],ajoute=(p,f)=>o.push([p,f]);
    d.clearRect(0,0,LW,LH);d.drawImage(sol,0,0);
    for(const s of toutes()){
      const vif=s===CHEF||s.id===choisi||gens.some(q=>q.salle===s&&q.etat==='travaille');
      for(let u=0;u<s.nu;u++)ajoute(s.u+u+s.v-.1,()=>d.drawImage(mur(teinte(s),vif),X(s.u+u+1,s.v)-A,Y(s.u+u+1,s.v)-34));
      ajoute(s.u+s.v+s.nv,()=>d.drawImage(plante(),X(s.u+.5,s.v+s.nv-.5)-15,Y(s.u+.5,s.v+s.nv-.5)-32));
    }
    for(const [a,b] of scene.vides())for(const [u,v] of [[.5,.5],[RU-.5,.5],[.5,RV-.5],[RU-.5,RV-.5]]){const x=a*(RU+CO)+u,y=b*(RV+CO)+v;ajoute(x+y,()=>d.drawImage(plante(),X(x,y)-15,Y(x,y)-32))}
    for(const q of gens){
      const act=q.chef||q.etat&&!q.dehors,u=q.su+(q.chef?.9:.7),v=q.sv-1.55,objet=q.look?.objet||'';
      ajoute(u+v-.3,()=>{const x=X(u,v),y=Y(u,v);d.drawImage(bureau(q.chef?'#6dedda':act?q.couleur:'',!!q.chef,objet),x-40,y-47);if(act&&q.etat==='travaille'&&!q.chef){d.fillStyle='rgba(10,20,30,.62)';for(let i=0;i<3;i++){const n=2+((t/240+i*3+q.su)|0)%5;for(let k=0;k<n;k++)d.fillRect(x-8+k,y-17-((8-k)>>1)+i*2,1,1)}}});
      if(q.look?.dessin)ajoute(q.su+q.sv+1.2,()=>d.drawImage(fanion(q.look.dessin),X(q.su-.35,q.sv+1.5)-4,Y(q.su-.35,q.sv+1.5)-20));
      const x=X(q.u,q.v),y=Y(q.u,q.v),m=q.chemin.length>0,b=m?0:q.etat==='travaille'&&!q.dehors?(t/190+q.su|0)%2:q.pose==='danse'?(t/260+q.su|0)%2*2:q.pose==='saute'&&!q.occupe?Math.round(Math.sin((t/460+q.su)%1*Math.PI)*6):q.pose==='muscle'||q.pose==='etire'?0:q.pose==='dort'?(t/1500+q.su|0)%2:(t/800+q.su*3|0)%2;
      ajoute(q.u+q.v+.1,()=>{d.drawImage(perso(q,m),x-22,y-37-b);if(q.couple&&!q.bulle)pixels(d,x+9,y-31-((t/420|0)%2),COEUR)});
    }
    jardin(ajoute,t);
    for(const u of [12.6,14.2])ajoute(CHEF.u+u+CHEF.v+2.4,()=>{const x=X(CHEF.u+u,CHEF.v+2.4),y=Y(CHEF.u+u,CHEF.v+2.4);d.drawImage(armoire(),x-20,y-46);for(let r=0;r<4;r++){d.fillStyle=(t/300+r*3+u*7|0)%4?'#6dedda':'#ffcf4d';d.fillRect(x-6+((t/500+r|0)%3)*2,y-23+r*5,1,1)}});
    o.sort((a,b)=>a[0]-b[0]).forEach(x=>x[1]());
    c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=F<1;c.clearRect(0,0,toile.width,toile.height);c.drawImage(petit,0,0,LW*F,LH*F);
    const Z=F/P;c.setTransform(P,0,0,P,0,0);c.textAlign='left';c.textBaseline='alphabetic';for(const s of toutes())enseigne(s,Z);
    for(const q of gens)if(q.etat&&leCerveau(q.cerveau)&&!q.bulle){const [nom,coul]=leCerveau(q.cerveau);c.font=police(700,11);const w=c.measureText(nom).width+12,x=X(q.u,q.v)*Z-w/2,y=(Y(q.u,q.v)-(q.chef?38:33))*Z-13;c.fillStyle='#0f1820';c.fillRect(x-2,y-2,w+4,20);c.fillStyle=coul;c.fillRect(x,y,w,16);c.fillStyle='#101820';c.fillText(nom,x+6,y+12)}
    // Leur prénom, sous leurs pieds : pour savoir qui appeler.
    c.font=police(700,Math.max(9,Math.min(12,Z*6)));c.textAlign='center';c.lineWidth=3;c.lineJoin='round';c.strokeStyle='rgba(10,16,24,.85)';
    for(const q of gens)if(q.nomme){const x=X(q.u,q.v)*Z,y=(Y(q.u,q.v)+(q.pose==='dort'||q.pose==='assis'?9:6))*Z+6;c.strokeText(q.nomme,x,y);c.fillStyle=T(q.h,80,84);c.fillText(q.nomme,x,y)}
    c.textAlign='left';
    bulles=[];for(const q of gens)if(q.bulle)bulle(q,Z);
  }
  const salleA=(px,py)=>{const Z=F/P,x=(px/Z-ox)/A,y=(py/Z-oy)/(A/2),u=(x+y)/2,v=(y-x)/2;return toutes().find(s=>u>=s.u&&u<=s.u+s.nu&&v>=s.v-.6&&v<=s.v+s.nv)?.id||''};
  /* Son portrait, de face, pour sa carte. */
  function portrait(id,o){const q=scene.gens.find(x=>x.id===id),g=o.getContext('2d');g.clearRect(0,0,44,48);if(q)g.drawImage(perso({...q,dir:0,pose:'',tient:'',occupe:false},false),0,0);return !!q}
  return {placer,dessiner,salleA,portrait,largeur:()=>L};
}

/* ---------- 3. le bureau ---------- */
function creerBureau(toile,{calme=false,choisir=()=>{},dit=()=>{},visible=()=>true}={}){
  const scene=creerScene({calme,dit,vie:true}),dessin=creerDessin(toile,scene);let choisi='',avant=0,dernier=0,dessine=0;
  const large=()=>toile.parentElement.clientWidth;
  toile.addEventListener('click',e=>{const r=toile.getBoundingClientRect(),s=dessin.salleA(e.clientX-r.left,e.clientY-r.top);if(s)choisir(s)});
  function image(t){
    requestAnimationFrame(image);
    if(!visible()){avant=0;return}
    // Trente images par seconde quand on travaille ou qu'on parle, seize pour la vie du jardin, huit quand tout est calme : le Mac se repose aussi.
    if(t-dernier<(scene.anime()?32:scene.repos()?60:120))return;dernier=t;
    if(large()&&(dessin.largeur()!==Math.max(560,large())||dessine!==scene.version())){dessine=scene.version();dessin.placer(large())}   // un autre bureau : le sol et sa taille changent aussi
    if(!avant||t-avant>1500)scene.sauter();else scene.tic(Math.min(140,t-avant));avant=t;dessin.dessiner(choisi);
  }
  requestAnimationFrame(image);
  return {recevoir:e=>scene.recevoir(e),choisir:s=>{choisi=s},portrait:dessin.portrait,scene};
}
const api={creerScene,creerBureau,pixels,CASES,CERVEAUX,leCerveau,PROJETS,COULEURS,OBJETS,CHAPEAUX,PLACES,JARDIN,PISTE,ETANG,EMPLACEMENTS,GESTES,mesurer,get taille(){return {RU,RV,CO,NU,NV,FOND}}};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Bureau=api;
})(globalThis);

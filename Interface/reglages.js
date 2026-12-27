'use strict';
const $=id=>document.getElementById(id),tous=s=>document.querySelectorAll(s);
const natif=window.webkit?.messageHandlers?.mac;
// Dans un navigateur, la page montre des valeurs d’exemple et ne peut rien faire sur le Mac.
const exemple={reglages:{prenom:'Camille',region:'',compteClaude:true,questions:'opus',imprimante:'192.168.1.50',ecoute:true,variantes:'',accueil:'voix',phrase:'',patience:1.8,couper:'parler',claque:'ecouter',claquePhrase:'Allume la lumière',sensMicro:.5,sensClaque:.5,voix:'',debit:.5,parler:true,suite:true,equipe:true,equipeNuit:true,equipeBudget:'normal',agentAgenda:true,agentCodeur:true,agentCreateur:true,agentChercheur:true,veilleMails:true,veilleMessages:true,mailsSeul:true,matin:true,agentChineur:true,chineurQuoi:'consoles, manettes, jeux vidéo, petite électronique',chineurPrix:200,telephone:true,iphone:true,iphoneChat:'exemple',relais:true,petit:false,veilleFichiers:true,veilleProblemes:true,verrouille:true,clavier:true,cerveau:'compte',force:'fort',modele:'',modeleClaude:'claude-haiku-5-5',adresseMaison:'',regard:false,rythme:'normal',ignorees:'Messages, Mail, WhatsApp',appareils:[{phrase:'Mode cinéma',raccourci:'Salon cinéma',confirmer:false}]},
 ecran:false,machine:{cpu:'Apple Silicon',ram:16,os:'(aperçu)',ax:false,nomAx:'Ignorer les protections du système et des apps',micro:true,dictee:true,brew:false,ollama:false},souci:'',demarrage:true,demarrageAttente:false,cleGemini:false,claudeCode:false,compte:false,codex:false,relaisPret:false,petitPret:false,qualiteVoix:1,cleClaude:false,cleMaison:false,voix:[],journal:[]};
const ILYA=m=>Date.now()-m*6e4;
exemple.equipe={actif:true,appels:40,max:40,relais:{n:6,max:40},affaires:[{id:'z',t:Date.now()-22*6e4,titre:'PS4 Slim avec deux manettes',prix:80,revente:130,lieu:'Quimper',raison:'Prix bas pour une console complète.'}],agents:[['facteur','Facteur','Lit tes mails et tes messages, et prépare les réponses','toutes les 5 à 10 minutes','',['J’ai préparé une réponse pour Léa.','J’ai trié 6 mails.']],['agenda','Agenda','Suit ton emploi du temps et te prévient avant','toutes les 5 minutes','',['Dans 15 minutes : Cours de robotique.']],['codeur','Codeur','Écrit des petits programmes pour toi et ton robot','deux fois par jour','un jeu de voiture avec des virages',['Terminé : Robot qui longe un mur. Il suit le mur à 15 centimètres.']],['createur','Créateur','Invente des pages, des histoires et des idées','deux fois par jour','',['Terminé : Plan de ton film en dix scènes.']],['chercheur','Chercheur','Cherche sur Internet ce qui t’intéresse','une fois par jour','des tutos Blender pour animer un personnage',['Terminé : Régler une Porsche pour le drift.']],['chineur','Chineur','Repère les bonnes affaires à revendre dans tes alertes Leboncoin','toutes les 10 minutes','',['J’ai regardé 3 alertes : 1 bonne affaire.']],['videaste','Vidéaste','Regarde une vidéo avec toi, l’explique et en refait une version à ta façon','quand tu dis « analyse cette vidéo »','',['Terminé : Vidéo Robot suiveur de ligne.']],['rangeur','Rangeur','Range tes téléchargements par type','toutes les heures','',['J’ai rangé 7 fichier(s) dans tes téléchargements.']],['gardien','Gardien','Surveille ton imprimante 3D, la place et la batterie du Mac','toutes les 1 à 5 minutes','',['L’impression « support manette » est finie !']]].map(([id,nom,role,rythme,quoi,j])=>({id,nom,role,rythme,quoi,actif:true,travaille:!!quoi,journal:j.map((texte,i)=>({t:ILYA(14+i*95),texte}))})),
 avalider:[{id:'2',de:'Maman',app:'WhatsApp',sujet:'WhatsApp',texte:'Coucou, je regarde ça et je te dis vite.'},{id:'1',de:'Léa',sujet:'Exposé de jeudi',texte:'Salut Léa,\nMerci pour ton message. Je regarde ça et je te confirme bientôt.\nCamille'}],creations:[{id:'a',t:ILYA(40),agent:'codeur',titre:'Robot qui longe un mur',resume:'Il suit le mur à 15 centimètres.'},{id:'p',t:ILYA(90),agent:'reseau',titre:'Publications pour ton robot',resume:'Trois images et deux textes. Rien n’est publié : c’est toi qui postes.',images:['a.png']},{id:'b',t:ILYA(300),agent:'createur',titre:'Plan de ton film',resume:'Dix scènes, avec les décors à modéliser.'}],missions:[]};
// L’aperçu montre un exemple figé : deux projets en cours, comme dans l’application.
{const M=(cle,nom,role,plus)=>({cle,nom,role,etat:'',quoi:'',cerveau:'',projet:'',couple:'',look:null,parle:'',...plus}),G=(id,agent,nom,role,...membres)=>({id,agent,nom,role,membres:membres.map(x=>M(...x))}),au=(quoi,cerveau,projet)=>({etat:'travaille',quoi,cerveau,projet});
Object.assign(exemple.equipe,{ensemble:3,ensembleMax:4,libre:true,chef:{quoi:'',cerveau:'',journal:[{t:ILYA(3),texte:'Projet « Film de l’espace » : 3 étapes.'}]},groupes:[
 G('chercheurs','chercheur','Chercheurs','Cherchent sur Internet et vérifient.',['chercheur','Fouineuse','trouve les pages'],['chercheur2','Lecteur','lit et résume'],['chercheur3','Vérificateur','compare les sources']),
 G('createurs','createur','Créateurs','Inventent les histoires, les pages et les idées.',['createur','Scénariste','écrit les scènes'],['createur2','Dialoguiste','fait parler les héros',{look:{teinte:350,coiffure:'courts',cheveux:'noir',tenue:'costume',habit:'violet',chapeau:'haut-de-forme',accessoire:'noeud-papillon',objet:'tasse',dessin:['........','.rr..rr.','rrrrrrrr','rrrrrrrr','.rrrrrr.','..rrrr..','...rr...','........']},parle:'toujours en rimes',couple:'Dessinatrice'}],['createur3','Dessinatrice','imagine les décors',{look:{teinte:45,coiffure:'longs',cheveux:'roux',tenue:'robe',habit:'vert',chapeau:'fleur',accessoire:'aucun',objet:'cactus'},couple:'Dialoguiste'}]),
 G('reseaux','reseau','Réseaux sociaux','Préparent tes publications : les images et les textes. C’est toi qui publies.',['reseau','Graphiste','fait les images'],['reseau2','Rédacteur','écrit les textes'],['reseau3','Stratège','choisit le format et le moment']),
 G('codeurs','codeur','Codeurs','Écrivent les programmes et réparent.',['codeur','Architecte','prépare et code'],['codeur2','Programmeuse','écrit le code',au('Code l’appli de quiz','sonnet','q')],['codeur3','Réparateur','corrige les erreurs']),
 G('videastes','videaste','Vidéastes','Regardent les vidéos, préparent les montages et tournent les films en 3D avec Blender.',['videaste','Spectateur','regarde avec toi',au('Écrit le script Blender de la station','opus','f')],['videaste2','Monteuse','prépare le montage'],['videaste3','Preneur de son','s’occupe des voix']),
 G('testeurs','testeur','Testeurs','Essaient tout avant toi. Rien n’est donné sans leur avis.',['testeur','Essayeur','lance le travail',au('Relit le scénario','chatgpt','f')],['testeur2','Critique','dit ce qui cloche'],['testeur3','Contrôleuse','donne le feu vert']),
 G('robot3d','roboticien','Robot et 3D','S’occupent du mBot2 et des objets à imprimer.',['roboticien','Pilote','programme le robot'],['roboticien2','Assembleuse','fait les blocs mBlock'],['roboticien3','Imprimeur','prépare les objets 3D']),
 G('courrier','facteur','Courrier et agenda','Trient les mails et suivent ton emploi du temps.',['facteur','Facteur','trie les mails'],['agenda','Secrétaire','suit ton emploi du temps'],['messages','Messager','surveille tes messages']),
 G('chineurs','chineur','Chineurs','Repèrent les bonnes affaires.',['chineur','Dénicheuse','lit tes alertes'],['chineur2','Expert','connaît les prix'],['chineur3','Méfiant','repère les arnaques']),
 G('gardiens','gardien','Gardiens du Mac','Rangent et surveillent.',['rangeur','Rangeur','trie les téléchargements'],['gardien','Veilleur','surveille la place et la batterie'],['imprimante','Vigile','surveille ton imprimante 3D'])],
 projets:[{id:'f',nom:'Film de l’espace',demande:'Un film sur une station spatiale dans Blender',etat:'travail',t:ILYA(12),appels:6,etapes:[{n:1,groupe:'Chercheurs',quoi:'Cherche l’histoire',cerveau:'opus',etat:'fini',membre:'Fouineuse'},{n:2,groupe:'Créateurs',quoi:'Écris le scénario',cerveau:'sonnet',etat:'fini',membre:'Scénariste'},{n:3,groupe:'Vidéastes',quoi:'Écris le script Blender',cerveau:'opus',etat:'travaille',membre:'Spectateur'}]},{id:'q',nom:'Appli de quiz',demande:'Une appli de quiz sur l’espace',etat:'travail',t:ILYA(4),appels:2,etapes:[{n:1,groupe:'Codeurs',quoi:'Code l’appli',cerveau:'sonnet',etat:'travaille',membre:'Programmeuse'},{n:2,groupe:'Créateurs',quoi:'Écris les questions',cerveau:'haiku',etat:'attente',membre:''}]}],
 paroles:[{id:'1',t:ILYA(9),de:'chef',a:'chercheur',texte:'Chercheurs, trouvez l’histoire !',projet:'f'},{id:'2',t:ILYA(5),de:'createur',a:'videaste',texte:'Voici mon scénario : douze scènes. Il pleut dans la septième.',projet:'f',porte:true},{id:'3',t:ILYA(2),de:'videaste',a:'createur',texte:'De quelle couleur est la combinaison du capitaine ?',projet:'f'},{id:'4',t:ILYA(1),de:'createur',a:'videaste',texte:'Verte et argent, avec une cape.',projet:'f'}],
 mur:[{id:'m0',t:ILYA(40),qui:'chercheur',nom:'Fouineuse',texte:'Les loutres se tiennent la patte pour dormir. J’ai fondu.',sorte:'lu',site:'wikipedia.org',titre:'Loutre de mer'},{id:'m1',t:ILYA(200),qui:'createur2',nom:'Dialoguiste',texte:'Un café, un crayon, et voilà ma chanson.',sorte:'mot'},{id:'m2',t:ILYA(260),qui:'createur2',nom:'Dialoguiste',texte:'Dialoguiste et Dessinatrice se sont mariés. Tout le bureau applaudit !',sorte:'mariage'}],
 niveaux:{claude:{cinq:.37,cinqRetour:Date.now()+2*36e5,semaine:.59,semaineRetour:Date.now()+50*36e5},chatgpt:{cinq:.02,cinqRetour:Date.now()+3*36e5,semaine:0,semaineRetour:0}}});exemple.reglages.tempsLibre=exemple.reglages.tempsWeb=exemple.reglages.montrerFini=true;
 const noms='Oscar Lucienne Basile Olympe Simone Violette Marguerite Hector Ninon Gaston Roxane Barnabé Félix Colette Octave Max Edgar Perle Raoul Ulysse Achille Gustave Suzanne Arsène Rosalie Victor Firmin Anatole Igor Casimir'.split(' '),ou=[['etang','regarder','Je compte les poissons'],0,['bureau','lire','Un vieux livre m’attend'],['hamac','dormir','J’ai rêvé trop fort cette nuit'],['banc','lire','Pour relire mes répliques'],['herbe','regarder','La lumière est belle ici'],0,['pingpong','regarder','Je vais gagner'],['collegue','regarder','J’aime ses idées','createur3'],['piste','regarder','Trois tours, et je me sens léger'],0,['cafe','boire','Un café et ça repart'],['hamac','dormir','Le film était long'],['bureau','regarder','Je finis mon idée'],['musique','danser','Cette chanson !'],0,['pingpong','regarder','Je le bats toujours'],['etang','lire','Le calme'],['halteres','regarder','Je soulève plus lourd que mon robot'],['bureau','lire','Mes vis sont bien rangées'],['etang','regarder','Zen'],['cafe','boire','Entre deux lettres'],['bureau','regarder','Je suis bien ici'],['collegue','regarder','Pour lui dire bonjour','chef'],['herbe','danser','J’ai flairé le soleil'],['banc','asseoir','Mes jambes ont tout vu'],['bureau','regarder','Je me méfie du jardin'],['musique','danser','Ça se range en rythme'],['hamac','dormir','D’un œil seulement'],['herbe','regarder','Je veille d’ici']];
 exemple.equipe.groupes.flatMap(g=>g.membres).forEach((x,i)=>{x.prenom=noms[i];const o=ou[i];x.corps=o?{lieu:o[0],geste:o[1],pourquoi:o[2],...(o[3]?{qui:o[3],chez:o[3]==='chef'?'Le grand chef':'Violette'}:{}),allure:'flane',t:ILYA(3),fin:Date.now()+(4+i%9)*6e4}:null;if(x.couple)x.couple=x.couple==='Dessinatrice'?'Violette':'Simone';if(i%3===0)x.envie='J’ai envie de rire un peu avec quelqu’un qui parle lentement.'});
 if(globalThis.BUREAU_EXEMPLE){   // la forme du bureau et ses groupes : ceux du vrai Cerveau/bureaux.js
  if(!globalThis.BUREAU_EXEMPLE.groupes.some(g=>g.id==='robot3d'))exemple.reglages.imprimante='';
  const {groupes,...reste}=globalThis.BUREAU_EXEMPLE,lui=new Map(exemple.equipe.groupes.map(g=>[g.id,g]));Object.assign(exemple.equipe,reste);
  if(reste.bureau.modele==='creation')for(const g of groupes)Object.assign(lui.get(g.id),{place:g.place,h:g.h,exemples:g.exemples});
  else{let i=0;Object.assign(exemple.equipe,{projets:[],paroles:[],mur:[],affaires:[],sondage:null,espace:{objets:[],sols:{}},libre:false,ensemble:0,creations:[],groupes:groupes.map(g=>({...g,membres:g.membres.map(x=>M(x.cle,x.nom,x.role,{prenom:noms[i++%noms.length]}))}))})}
 }
 exemple.equipe.groupes.forEach(g=>{g.reglages=globalThis.REGLAGES_EXEMPLE?.[g.id]});exemple.equipe.ajouts=globalThis.AJOUTS_EXEMPLE;   // Outils/assembler.cjs les prend dans le vrai Cerveau/outils.js et le vrai Cerveau/ajouts.js
 (exemple.equipe.mur||[]).forEach(p=>{p.nom=noms[p.qui==='chercheur'?0:4];p.texte=p.texte.replace('Dialoguiste','Simone').replace('Dessinatrice','Violette')});
 if(exemple.equipe.groupes.length===10)exemple.equipe.espace={sols:{robot3d:170},objets:['fontaine','lampadaire','parasol','potager','feu','tente','statue','fleurs','sapin','trampoline','bibliotheque','cabane'].map((quoi,n)=>({quoi,n,par:'Oscar'}))};
 if(exemple.equipe.groupes.length===10)exemple.equipe.sondage={t:ILYA(6),question:'Est-ce que tu t’ennuies ?',fini:true,reponses:[['Gaston','non','Pas du tout, je range mes idées par taille.'],['Violette','peu','Un peu, il manque du bleu dans ma journée.'],['Achille','non','Non, je regarde les couches monter.'],['Félix','oui','Oui ! Donne-moi un film à regarder.']].map(([nom,avis,texte])=>({nom,avis,texte}))}}
let etat=natif?{...exemple,equipe:null}:exemple,minuterie;   // dans l'application, le bureau d'exemple n'est jamais dessiné : on attend le vrai
async function appeler(op,champs={}){
  if(natif)return natif.postMessage({...champs,op});
  if(op==='etat')return exemple;if(op==='equipeComptes')return JSON.stringify([['google','Google','oui'],['tiktok','TikTok','non'],['instagram','Instagram','non'],['facebook','Facebook (Marketplace)','non'],['leboncoin','Leboncoin','']].map(([id,nom,etat])=>({id,nom,etat})));if(['modeles','raccourcis'].includes(op))return [];
  if(op==='regler'){exemple.reglages[champs.cle]=champs.valeur;return true}
  throw Error('Aperçu : cette action marche seulement dans l’application.');
}
function dire(t){$('message').textContent=t;$('message').hidden=!t;clearTimeout(minuterie);minuterie=setTimeout(()=>{$('message').hidden=true},5000)}
const erreur=e=>dire(e?.message||String(e));
function el(t,c,x){const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n}
async function regler(cle,valeur){
  try{await appeler('regler',{cle,valeur});etat.reglages[cle]=valeur}catch(e){erreur(e)}
  peindre();
}
/* Le bureau est vraiment sous ses yeux : le cerveau le sait, et les petites IA libres se montrent plus. */
const vue=()=>{if(natif&&!document.hidden&&!$('p-equipe').hidden)appeler('equipeVue').catch(()=>{})};
setInterval(vue,15000);
/* La partie remplie d'un curseur. */
const remplir=c=>c.style.setProperty('--v',100*(c.value-c.min)/(c.max-c.min)+'%');
function onglet(nom){
  for(const b of tous('[data-onglet]'))b.setAttribute('aria-pressed',String(b.dataset.onglet===nom));
  for(const d of tous('[data-panneau]'))d.hidden=d.dataset.panneau!==nom;
  $('scene').classList.toggle('plat',nom!=='direct');
}
/* Le ciel derrière le bureau suit l'heure de la journée. */
const ciel=h=>h<6||h>=21?'nuit':h<9?'matin':h<17?'jour':'soir';
function page(nom){
  for(const b of tous('nav button')){if(b.dataset.page===nom)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
  for(const s of tous('main>section'))s.hidden=s.id!=='p-'+nom;
  document.querySelector('main').scrollTop=0;
  if(nom==='equipe'){onglet('direct');peindreEquipe();vue()}
  if(nom==='ajouts'){ajoutsVus='';peindreAjouts();comptesIA()}
  selonBureau();if(nom==='apprendre')apprendre();
  if(nom==='cerveau'){modeles();compte()}
  if(nom==='maison')appeler('raccourcis').then(l=>$('lRaccourcis').replaceChildren(...l.map(x=>{const o=el('option');o.value=x;return o}))).catch(()=>{});
}
function peindre(){
  const r=etat.reglages,m=etat.machine;
  for(const c of tous('[data-cle]')){
    if(c===document.activeElement&&['text','number'].includes(c.type))continue;
    const v=r[c.dataset.cle];if(c.type==='checkbox')c.checked=v;else c.value=v;if(c.type==='range')remplir(c);
  }
  // Le premier démarrage : la même question que JARVIS pose à voix haute, sur une feuille devant le reste.
  const accueil=!r.prenom&&!r.prenomPasse,arrive=accueil&&$('bienvenue').hidden;$('bienvenue').hidden=!accueil;for(const n of tous('nav,main'))n.inert=accueil;if(arrive)$('monPrenom').focus();
  $('souci').hidden=!etat.souci;$('souciTexte').textContent=etat.souci||'';
  $('temoin').className=etat.souci?'souci':r.ecoute?'vif':'';$('temoin').textContent=etat.souci?'N’entend pas encore':r.ecoute?'À l’écoute':'En pause';
  $('etat').textContent=etat.souci?'Je n’entends pas encore':r.ecoute?'Dis « Jarvis »':'En pause';
  $('demarrage').checked=etat.demarrage;$('demarrageNote').textContent=etat.demarrageAttente?'À autoriser dans Réglages Système, Général, Ouverture':'';
  $('patienceNote').textContent=String(r.patience.toFixed(1)).replace('.',',')+' seconde'+(r.patience>=2?'s':'');
  $('ligneEcran').hidden=!r.regard||etat.ecran;
  $('regardEtat').textContent=!r.regard?'Arrêté':!etat.ecran?'En attente de ton autorisation':r.cerveau==='aucun'?'Choisis d’abord un cerveau':'Actif, dès que tu utilises ton Mac';
  $('codeNote').textContent=(r.regard||!r.aideCode?'':'D’abord, allume « Regarder mon écran ». ')+'Un site attend un code ? JARVIS regarde ton dernier mail et te le dit. Il ne le tape jamais à ta place';
  $('ligneClaque').hidden=r.claque!=='commande';$('lignePhrase').hidden=r.accueil!=='voix';
  for(const b of tous('[data-cerveau]'))b.setAttribute('aria-checked',String(b.dataset.cerveau===r.cerveau));
  $('blocOllama').hidden=r.cerveau!=='ollama';$('blocClaude').hidden=r.cerveau!=='claude';$('blocCompte').hidden=r.cerveau!=='compte';$('blocGemini').hidden=r.cerveau!=='gemini';
  statut('codeEtat',etat.claudeCode,'Installé','Pas encore installé');$('installerClaude').hidden=etat.claudeCode;
  statut('compteEtat',etat.compte,'Connecté','Pas encore connecté');$('connecterClaude').hidden=etat.compte;$('connecterClaude').disabled=!etat.claudeCode;
  $('iphoneEtat').textContent=etat.iphoneTexte||(r.iphoneChat?'Relié. Écris-toi un message dans Messages : elle répond au même endroit':'Un code à quatre chiffres à t’envoyer à toi-même, une seule fois');$('relierIphone').hidden=!!r.iphoneChat;$('debrancherIphone').hidden=!r.iphoneChat;
  document.querySelector('[data-cerveau=compte]').hidden=!r.compteClaude;$('blocPetit').hidden=r.cerveau==='aucun';
  const gpt=r.cerveau==='chatgpt';$('blocRelais').hidden=r.cerveau!=='compte'&&!gpt;$('ligneRelais').hidden=gpt;$('notePrincipal').hidden=!gpt;$('titreRelais').textContent=gpt?'Relier ChatGPT':'Quand Claude est à sa limite';
  statut('gptEtat',etat.relaisPret,gpt?'Connecté':'Connecté, prêt à prendre le relais',etat.codex?'Installé, pas encore connecté':'Pas encore installé');$('installerGPT').hidden=etat.codex;$('connecterGPT').hidden=!etat.codex||etat.relaisPret;
  $('petitEtat').textContent=etat.petitPret?'Prêt. Gratuit et privé, il ne sert qu’aux tâches simples':r.petit?'Installation en cours, elle se fait toute seule':'Environ 4 Go avec Ollama. Tout s’installe tout seul';
  statut('geminiEtat',etat.cleGemini,'Clé enregistrée dans le Trousseau','Pas encore de clé');
  $('blocVoix').hidden=etat.qualiteVoix>=2;$('voixTitre').textContent='Ta voix actuelle est la voix de base du Mac. Relance l’installation pour ajouter la voix IA.';
  statut('claudeEtat',etat.cleClaude,'Clé enregistrée dans le Trousseau','Pas encore de clé');
  statut('maisonEtat',etat.cleMaison,'Clé enregistrée dans le Trousseau','Pas encore de clé');
  for(const b of tous('[data-oublier]'))b.hidden=!etat[{claude:'cleClaude',maison:'cleMaison',gemini:'cleGemini'}[b.dataset.oublier]];
  $('conseil').textContent='Conseillé pour ce Mac : '+(m.ram>=24?'8B':m.ram>=12?'4B':'1.7B')+' ('+m.ram+' Go de mémoire)';
  $('machine').textContent=m.cpu+', '+m.ram+' Go de mémoire, macOS '+m.os;
  $('permissions').replaceChildren(...[['Microphone','Pour t’entendre',m.micro,'micro'],['Reconnaissance vocale','Pour comprendre tes mots, sur ce Mac',m.dictee,'dictee'],[m.nomAx||'Accessibilité','Pour écrire, cliquer, gérer la musique et la luminosité'+(m.nomAx&&m.nomAx!=='Accessibilité'?' (s’appelait « Accessibilité » avant macOS 27)':''),m.ax,'accessibilite']].map(([t,s,ok,q])=>{
    const l=el('div','ligne'),x=el('span','',t);x.append(el('small','',s));l.append(x);
    if(ok)l.append(el('span','ok','Autorisé'));else{const b=el('button','','Autoriser');b.onclick=()=>ouvrir(q);l.append(b)}
    l.lastChild.style.flex='none';return l;
  }));
  $('imprimanteEtat').textContent=r.imprimante?'Reliée. Demande « où en est l’impression ? »':'Pas encore reliée. Allume-la avant de chercher';
  $('appareils').replaceChildren(...(r.appareils.length?r.appareils.map((a,i)=>{
    const l=el('div','ligne'),x=el('span','','« '+a.phrase+' »');x.append(el('small','',a.raccourci+(a.confirmer?', après un oui':'')));
    const b=el('button','croix');b.setAttribute('aria-label','Retirer '+a.phrase);b.append(croix());b.onclick=()=>regler('appareils',r.appareils.filter((_,j)=>j!==i));l.append(x,b);return l;
  }):[el('div','vide','Aucune phrase pour l’instant.')]));
}
/* ---- L’équipe ---- */
const CLES={facteur:['veilleMails','veilleMessages'],agenda:['agentAgenda'],codeur:['agentCodeur'],createur:['agentCreateur'],chercheur:['agentChercheur'],chineur:['agentChineur'],rangeur:['veilleFichiers'],gardien:['veilleProblemes']};
let choisi='chef',salle=null;const dits=new Set();
const quandT=t=>{const s=(Date.now()-t)/6e4;return s<1?'à l’instant':s<60?'il y a '+Math.round(s)+' min':s<1440?'il y a '+Math.round(s/60)+' h':'il y a '+Math.round(s/1440)+' j'};
const quandV=t=>{const d=new Date(t),h=d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});return d.toDateString()===new Date().toDateString()?'à '+h:d.toLocaleDateString('fr-FR',{weekday:'long'})+' à '+h};
const ordre=(op,champs,b)=>{if(b)b.disabled=true;return appeler(op,champs).then(s=>{if(typeof s==='string'&&s)dire(s);return true}).catch(e=>{erreur(e);return false}).finally(()=>{if(b)b.disabled=false})};
const teinte=(n,h)=>{n.classList.add('teinte');n.style.setProperty('--h',h);return n},cerveau=c=>Bureau.leCerveau(c)?.[0]||'';
function choisir(id){choisi=id;salle?.choisir(id);peindreEquipe()}
/* Un compteur : la part déjà utilisée, et l'heure où elle repart à zéro. */
function jauge(nom,part,retour,seuil=.8){
  const d=el('div','jauge'),t=el('div','trait'),p=el('i'),n=Math.round((part||0)*100);d.append(el('span','',nom),t,el('b','',part==null?'?':n+' %'));t.append(p);p.style.width=n+'%';
  t.setAttribute('role','meter');t.setAttribute('aria-label',nom);t.setAttribute('aria-valuemin','0');t.setAttribute('aria-valuemax','100');t.setAttribute('aria-valuenow',String(n));
  if(part>=.95)d.classList.add('fini');else if(part>=seuil)d.classList.add('bientot');if(part>0&&retour)d.append(el('small','','repart '+quandV(retour)));return d;
}
const NOMS_IA={chatgpt:'ChatGPT',gemini:'Gemini',ollama:'Ollama'};   // le cerveau choisi, quand ce n'est pas un compte Claude
function compteurs(q){
  const n=q.niveaux||{},carte=(nom,x,note)=>{const d=el('div','groupe compteur');d.append(el('h3','',nom));if(x)d.append(jauge('Cinq heures',x.cinq,x.cinqRetour),jauge('Semaine',x.semaine,x.semaineRetour));d.append(el('p','',note));return d};
  const c=n.claude&&Math.max(n.claude.cinq||0,n.claude.semaine||0);
  const moi=q.principal,nomIA=NOMS_IA[moi]||'Claude';
  $('compteurs').replaceChildren(
    ...(moi?moi==='chatgpt'?[carte('ChatGPT',n.chatgpt,n.chatgpt?'C’est ton cerveau. Ces chiffres sont ceux de ton abonnement.':'Je lis son niveau, ça prend quelques secondes.')]:[]:[carte('Claude',n.claude,!n.claude?'Je lirai son niveau à ta prochaine question.':c>=.95?(q.relais?'Presque fini : le travail passe sur ChatGPT.':'Presque fini. Relie ChatGPT pour continuer après.'):c>=.8?(q.relais?'Bientôt fini. Ensuite, ChatGPT prend le relais.':'Bientôt fini.'):'Il reste de la place.')]),
    ...(!moi&&(q.relais||n.chatgpt)?[carte('ChatGPT',n.chatgpt,n.chatgpt?'Il prend le relais quand Claude est fini.':'Je lis son niveau, ça prend quelques secondes.')]:[]),
    (()=>{const d=el('div','groupe compteur');d.append(el('h3','','La réserve de l’équipe'),jauge('Avec '+nomIA,q.max?Math.min(1,q.appels/q.max):0,0,1.1));if(q.relais)d.append(jauge('Avec ChatGPT',q.relais.max?Math.min(1,q.relais.n/q.relais.max):0,0,1.1));d.append(el('p','',q.appels+' tâches sur '+q.max+' aujourd’hui avec '+nomIA+(q.relais?', '+q.relais.n+' sur '+q.relais.max+' avec ChatGPT':'')+'.'));return d})());
}
function projets(q){
  const l=(q.projets||[]).filter((p,i)=>p.etat==='plan'||p.etat==='travail'||i<2&&Date.now()-p.t<864e5),vifs=(q.projets||[]).filter(p=>p.etat==='plan'||p.etat==='travail').slice().reverse();
  $('projets').replaceChildren(...l.map(p=>{
    const d=el('div','projet '+p.etat),h=el('div','haut'),t=el('div'),i=vifs.indexOf(p),carre=el('i');if(i>=0)carre.style.background=Bureau.PROJETS[i%Bureau.PROJETS.length];
    const fait=p.etapes.filter(e=>e.etat==='fini').length,avance=el('div','trait'),part=el('i');part.style.width=Math.round(100*fait/Math.max(1,p.etapes.length))+'%';avance.append(part);avance.setAttribute('aria-hidden','true');t.append(el('h3','',p.nom),el('small','',({plan:'Le grand chef prépare le plan',travail:fait+(fait>1?' étapes finies':' étape finie')+' sur '+p.etapes.length,fini:'Fini',rate:'Arrêté : une étape n’a pas réussi',arrete:'Arrêté'})[p.etat]+(p.appels?', '+p.appels+(p.appels>1?' tâches utilisées':' tâche utilisée'):'')));
    h.append(carre,t);if(i>=0){const b=el('button','','Arrêter');b.setAttribute('aria-label','Arrêter le projet '+p.nom);b.onclick=()=>ordre('equipeArreter',{id:p.id},b);h.append(b)}else if(p.etat==='fini'&&p.creation){const b=el('button','primary','Ouvrir');b.onclick=()=>ordre('equipeOuvrir',{id:p.creation},b);h.append(b)}
    const o=el('ol');o.append(...p.etapes.map(e=>{const x=el('li',e.etat);x.append(el('b','',e.groupe),el('span','',e.quoi),el('small','',({fini:'fini',travaille:'en cours',attente:'attend',rate:'raté'})[e.etat]+(e.cerveau?', '+cerveau(e.cerveau):'')));return x}));d.append(h,avance,o);return d;
  }));
}
function peindreDires(){
  const q=etat.equipe,liste=$('dires'),bas=liste.scrollHeight-liste.scrollTop-liste.clientHeight<40,g=new Map((q?.groupes||[]).flatMap(g=>g.membres.map(x=>[x.cle,[x.prenom||x.nom,x.look?.teinte??couleurDe(g)]])));g.set('chef',['Le grand chef',172]);g.set('toi',['Toi',45]);
  const l=(q?.paroles||[]).filter(p=>dits.has(p.id));
  liste.replaceChildren(...(l.length?l.map(p=>{const n=el('li'),a=g.get(p.de)||['?',200],b=g.get(p.a);n.append(el('time','',new Date(p.t).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})),teinte(el('b','',a[0]),a[1]),document.createTextNode((b?' à '+b[0]:'')+(p.coupe?', en lui coupant la parole':'')+' : '),el('span','',p.texte));return n}):[el('li','vide','Personne n’a encore parlé. Donne un projet au grand chef, et tu les verras travailler.')]));
  if(bas)liste.scrollTop=liste.scrollHeight;
}
/* La couleur d'un groupe : celle que le cerveau donne, sinon celle du dessin. */
const couleurDe=g=>g?.h??Bureau.CASES[g?.id]?.[2]??200;
function portraitDe(cle){const c=el('canvas','portrait');c.width=44;c.height=48;c.setAttribute('aria-hidden','true');return salle?.portrait(cle,c)?c:''}
function dessinDe(l){const c=el('canvas','dessin');c.width=c.height=8;c.setAttribute('aria-hidden','true');Bureau.pixels(c.getContext('2d'),0,0,l);return c}
const LIEUX={bureau:'à son bureau',banc:'sur le banc',hamac:'sur un transat',cafe:'à la machine à café',etang:'au bord de l’étang',pingpong:'au ping-pong',musique:'devant la radio',herbe:'dans l’herbe',piste:'sur la piste de course',halteres:'aux haltères',tapis:'sur le tapis de gym',corde:'à la corde à sauter',couloirs:'dans les couloirs'};
/* Où elle a choisi d'être, pourquoi, et jusqu'à quand. Ce sont ses mots. */
const corps=c=>!c?'Se repose':'A choisi d’être '+(c.lieu==='collegue'?'avec '+(c.chez||'un collègue'):LIEUX[c.lieu]||'là')+(c.pourquoi?' : « '+c.pourquoi.replace(/[\s.]+$/,'')+' »':'')+(c.fin>Date.now()?'. Jusqu’à '+new Date(c.fin).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):'')+'.';
function sondage(q){
  const z=q.sondage;$('blocSondage').hidden=!z||!z.reponses.length;if($('blocSondage').hidden)return;
  const n=a=>z.reponses.filter(x=>x.avis===a).length,dits=[[n('oui'),'oui'],[n('non'),'non'],[n('peu'),'un peu']].filter(x=>x[0]).map(x=>x[0]+' '+x[1]);
  $('sondageQuestion').textContent=z.question;$('sondageCompte').textContent=z.reponses.length+(z.reponses.length>1?' réponses':' réponse')+(z.fini?'':' pour l’instant')+(dits.length&&n('autre')<z.reponses.length*.4?' : '+dits.join(', '):'')+'. '+quandT(z.t).replace(/^./,c=>c.toUpperCase())+'.';
  $('sondage').replaceChildren(...z.reponses.map(x=>{const l=el('li');l.append(el('b','',x.nom),document.createTextNode(' : '+x.texte));return l}));
}
function fiche(q){
  const note=x=>{const l=el('div','note');l.append(el('time','',quandT(x.t)),el('span','',x.texte));return l};
  if(choisi==='chef'){
    const h=el('div','haut'),t=el('div');t.append(teinte(el('h2','','Le grand chef'),172),el('p','',q.chef?.quoi?q.chef.quoi+(q.chef.cerveau?', avec '+cerveau(q.chef.cerveau):''):'C’est JARVIS. Il fait le plan, choisit le cerveau de chacun, et répond quand ils ont une idée.'));h.append(t);
    const n=(q.chef?.journal||[]).map(note);return [h,...(n.length?n:[el('div','vide','Clique sur un groupe pour voir qui travaille.')])];
  }
  const g=q.groupes.find(x=>x.id===choisi);if(!g)return [];
  const h=el('div','haut'),t=el('div');t.append(teinte(el('h2','',g.nom),couleurDe(g)),el('p','',g.role));h.append(t);
  const membres=g.membres.map(x=>{
    const d=el('div','membre'),s=el('span','',(x.prenom?x.prenom+', '+x.nom.toLowerCase():x.nom)+', '+x.role);
    s.append(el('small',x.etat==='travaille'?'vif':'',x.etat==='travaille'?x.quoi+(x.cerveau?', avec '+cerveau(x.cerveau):''):x.etat==='libre'?x.quoi+', avec Ollama':corps(x.corps)));
    const p=[x.style?'Porte '+x.style:'',x.couple?'En couple avec '+x.couple:'',x.parle?'Parle '+x.parle:''].filter(Boolean).join('. ');if(p)s.append(el('small','',p));if(x.envie)s.append(el('small','','A pensé : « '+x.envie.replace(/[\s.]+$/,'')+' »'));   // sa dernière envie, avec ses mots
    if(x.look?.dessin)d.append(dessinDe(x.look.dessin));d.prepend(portraitDe(x.cle),s);return d;
  });
  // Les agents qui ont un travail régulier gardent leur interrupteur et leur bouton.
  const cles=g.membres.map(x=>x.cle),agents=(q.agents||[]).filter(a=>cles.includes(a.id)),regles=agents.map(a=>{
    const l=el('div','ligne'),n=el('span','',a.nom),au=el('button','','Lance-toi'),s=el('input'),k=CLES[a.id];n.append(el('small','',a.rythme));
    au.disabled=!a.actif||a.travaille;au.setAttribute('aria-label',a.nom+' : lance-toi');au.onclick=()=>ordre('equipeOrdre',{id:a.id},au);l.append(n,au);
    if(k){s.type='checkbox';s.setAttribute('role','switch');s.setAttribute('aria-label',a.nom+' actif');s.checked=k.some(c=>etat.reglages[c]);s.onchange=()=>k.reduce((p,c)=>p.then(()=>regler(c,s.checked)),Promise.resolve()).then(()=>{a.actif=s.checked&&q.actif;peindreEquipe()});l.append(s)}
    return l;
  });
  const file=q.missions.filter(x=>x.agent===g.agent&&x.etat==='attente').map(x=>{const l=el('div','note');l.append(el('time','','à faire'),el('span','',x.texte));return l});
  return [h,...membres,...regles,...file,...agents.flatMap(a=>a.journal).sort((a,b)=>b.t-a.t).slice(0,10).map(note)];
}
/* Les connecteurs et les skills d'une équipe : les siens, puis ceux que l'utilisateur a ajoutés pour elle. Les mêmes lignes dans sa fiche et sur la page « Connecteurs et skills ». */
function interrupteur(nom,dit,oui,fait,cle){
  const n=el('label','ligne'),t=el('span','',nom),i=el('input');t.append(el('small','',dit));i.type='checkbox';i.setAttribute('role','switch');i.dataset.reglage=cle;i.checked=oui;i.onchange=()=>fait(i.checked,i);n.append(t,i);return n;
}
function deLEquipe(g,a,garder,titre='',sansCatalogue=false){
  const r=g.reglages,l=[],sien=a?.equipes.find(x=>x.id===g.id),bloc=(tete,liste,champ,ajoutes,quoi)=>{
    const c=el('div','groupe');c.append(...liste.map(o=>{if(!o.fixe)return interrupteur(o.nom,o.dit,o.oui,(v,i)=>garder({[champ]:[o.id,v]},i),champ+'-'+o.id);const n=el('div','ligne'),t=el('span','',o.nom);t.append(el('small','',o.dit));n.append(t,el('span','fixe','Toujours'));return n}),
      ...ajoutes.map(o=>interrupteur(o.nom,'Ajouté par toi'+(o.oui?'':', coupé pour tout le monde')+(o.dit?'. '+o.dit:''),o.groupes.includes(g.id),(v,i)=>ordre('equipeAjouts',{id:JSON.stringify({[quoi]:[o.id,g.id,v]})},i),quoi+'-'+o.id)));
    if(c.childNodes.length)l.push(el('h3','',tete),c)};
  bloc(titre||'Connecteurs',r.outils,'outil',sien?a.connecteurs.filter(c=>(c.genre==='site'?sien.sites:sien.connecteurs)&&!(sansCatalogue&&a.catalogue.some(x=>x.cid===c.id))).map(c=>({...c,dit:c.hote})):[],'connecteurGroupe');bloc('Skills',r.savoirs,'savoir',sien?.skills?a.skills:[],'skillGroupe');
  return l;
}
/* Les réglages de l'équipe choisie. Refaits seulement s'ils ont changé : ta consigne ne s'efface pas pendant que tu l'écris. */
let reglagesVus='';
function reglagesGroupe(q){
  const g=q.groupes?.find(x=>x.id===choisi),r=g?.reglages,b=$('reglagesGroupe');b.hidden=!r;if(!r){reglagesVus='';return}
  const vu=g.id+JSON.stringify([r,q.ajouts]);if(vu===reglagesVus)return;
  const memeEquipe=reglagesVus.startsWith(g.id+'['),ecrit=memeEquipe&&document.activeElement?.id==='saConsigne'?document.activeElement.value:null,foyer=memeEquipe?document.activeElement?.dataset?.reglage:'';reglagesVus=vu;
  const garder=(x,n)=>ordre('equipeGroupe',{id:g.id,valeur:JSON.stringify(x)},n).then(bien=>{if(!bien){reglagesVus='';peindreEquipe()}}),l=[];
  if(r.modes.length){
    const c=el('div','groupe'),s=el('div','segments');c.id='facon';s.setAttribute('role','radiogroup');s.setAttribute('aria-label','Comment elles travaillent');
    s.append(...r.modes.map(m=>{const x=el('button','',m.nom);x.setAttribute('role','radio');x.dataset.reglage='mode-'+m.id;x.setAttribute('aria-checked',String(m.id===r.travail));x.onclick=()=>garder({travail:m.id},x);return x}));
    c.append(s,el('p','',r.modes.find(m=>m.id===r.travail)?.dit||''));l.push(el('h3','','Comment elles travaillent'),c);
  }
  l.push(...deLEquipe(g,q.ajouts,garder));
  if(r.consigne!=null){
    const c=el('div','groupe consigne'),z=el('textarea'),d=el('div','row'),x=el('button','primary','Garder');z.id='saConsigne';z.maxLength=400;z.value=ecrit??r.consigne;z.placeholder='Par exemple : toujours en bleu, et des phrases très courtes.';z.setAttribute('aria-label','Ta consigne pour cette équipe');
    x.onclick=()=>garder({consigne:z.value},x);d.append(el('small','','Suivie à chaque travail. Vide la case pour l’enlever.'),x);c.append(z,d);l.push(el('h3','','Ta consigne'),c);
  }
  const plus=el('button','','Ajouter un connecteur ou un skill');plus.dataset.reglage='plus';plus.onclick=()=>{equipeVue=g.id;page('ajouts')};l.push(plus);
  b.replaceChildren(...l);if(ecrit!=null)b.querySelector('textarea').focus();else if(foyer)b.querySelector('[data-reglage="'+foyer+'"]')?.focus();
}
/* ---------- la page « Connecteurs et skills » ---------- */
let ajoutsVus='',equipeVue='chercheurs',skillOuvert='',outilsOuverts='',toutVoir=false;
const nomsEquipes=(a,l)=>l.length?l.map(g=>a.equipes.find(x=>x.id===g)?.nom).join(', '):'aucune équipe';
const ajout=(p,b)=>ordre('equipeAjouts',{id:JSON.stringify(p)},b).then(ok=>{if(!ok){ajoutsVus='';peindreAjouts()}return ok});
/* Retirer demande deux clics : le premier pose la question. */
function retirer(nom,fait){
  const b=el('button','croix');b.append(croix());b.setAttribute('aria-label','Retirer '+nom);
  b.onclick=()=>{if(b.dataset.sur)return fait(b);b.dataset.sur='1';b.className='';b.textContent='Retirer ?';b.setAttribute('aria-label','Oui, retirer '+nom);setTimeout(()=>{if(b.isConnected&&b.dataset.sur){delete b.dataset.sur;b.className='croix';b.replaceChildren(croix());b.setAttribute('aria-label','Retirer '+nom)}},5000)};return b;
}
const puces=(id,l,choisies)=>$(id).replaceChildren(...l.map(g=>{const n=el('label'),i=el('input');i.type='checkbox';i.value=g.id;i.checked=choisies.includes(g.id);n.append(i,document.createTextNode(g.nom));return n}));
const cochees=id=>[...$(id).querySelectorAll('input:checked')].map(i=>i.value);
function peindreAjouts(){
  const q=etat.equipe,a=q?.ajouts;if(!a||$('p-ajouts').hidden)return;
  const vu=equipeVue+outilsOuverts+toutVoir+JSON.stringify([a,q.groupes.map(g=>[g.nom,g.reglages])]);if(vu===ajoutsVus)return;ajoutsVus=vu;
  const foyer=$('p-ajouts').contains(document.activeElement)?document.activeElement.dataset?.reglage:'';
  const ligne=(x,dit,champ,...boutons)=>{
    const n=el('div','ligne ajoute'),t=el('span','',x.nom),r=el('div','row'),i=el('input');t.append(...dit.map(s=>el('small','',s)));i.type='checkbox';i.setAttribute('role','switch');i.setAttribute('aria-label',x.nom+' allumé');i.dataset.reglage=champ+'-'+x.id;i.checked=x.oui;i.onchange=()=>ajout({[champ]:[x.id,i.checked]},i);
    r.append(...boutons,i);n.append(t,r);return n};
  $('mesSkills').replaceChildren(...(a.skills.length?a.skills.map(s=>{
    const m=el('button','','Modifier');m.setAttribute('aria-label','Modifier '+s.nom);m.dataset.reglage='modifier-'+s.id;m.onclick=()=>appeler('equipeSkillLire',{id:s.id}).then(x=>ouvrirSkill(JSON.parse(x))).catch(erreur);
    return ligne(s,[s.dit,'Pour : '+nomsEquipes(a,s.groupes)].filter(Boolean),'skillOui',m,retirer(s.nom,b=>ajout({retirerSkill:s.id},b)));
  }):[el('div','vide','Aucun pour l’instant. Écris le premier, ou choisis un fichier SKILL.md.')]));
  $('mesConnecteurs').replaceChildren(...(a.connecteurs.length?a.connecteurs.flatMap(c=>{
    if(c.genre==='site')return [ligne(c,[c.hote+(c.cherche?', elles peuvent chercher dessus':', elles relisent cette page'),'Pour : '+nomsEquipes(a,c.groupes)],'connecteurOui',retirer(c.nom,x=>ajout({retirerConnecteur:c.id},x)))];
    const on=c.outils.filter(o=>o.oui).length,b=el('button','','Outils'),ouvert=outilsOuverts===c.id;b.setAttribute('aria-expanded',String(ouvert));b.setAttribute('aria-label','Outils de '+c.nom);b.dataset.reglage='outils-'+c.id;b.onclick=()=>{outilsOuverts=ouvert?'':c.id;peindreAjouts()};
    const l=[ligne(c,[c.hote+', '+(on?on+(on>1?' outils allumés':' outil allumé')+' sur '+c.outils.length:'aucun outil allumé sur '+c.outils.length+' : clique sur « Outils » pour choisir'),'Pour : '+nomsEquipes(a,c.groupes)],'connecteurOui',b,retirer(c.nom,x=>ajout({retirerConnecteur:c.id},x)))];
    if(ouvert){
      const d=el('div','outils'),maj=el('button','','Mettre à jour la liste');maj.dataset.reglage='maj-'+c.id;maj.onclick=()=>ordre('equipeRelier',{id:c.id},maj);
      d.append(...c.outils.map(o=>{const dit=(o.sorte==='lecture'?'Il ne fait que lire. ':o.sorte==='inconnu'?'Ce service ne dit pas s’il modifie quelque chose. Allume-le si tu lui fais confiance. ':'Bloqué : il peut envoyer, modifier ou supprimer. ')+(o.dit.length>160?o.dit.slice(0,157)+'…':o.dit);
        if(o.sorte!=='bloque')return interrupteur(o.nom,dit,o.oui,(v,i)=>ajout({outil:[c.id,o.nom,v]},i),'outil-'+c.id+o.nom);const n=el('div','ligne'),t=el('span','',o.nom);t.append(el('small','',dit));n.append(t,el('span','fixe','Bloqué'));return n}),maj);l.push(d);
    }
    return l;
  }):[el('div','vide','Aucun pour l’instant.')]));
  const la=q.groupes.filter(g=>a.equipes.some(x=>x.id===g.id)||g.reglages.outils.length||g.reglages.savoirs.length),g=la.find(x=>x.id===equipeVue)||la[0]||q.groupes[0];
  $('choixEquipe').replaceChildren(...la.map(x=>{const b=el('button','',x.nom);b.dataset.reglage='equipe-'+x.id;b.setAttribute('aria-pressed',String(x===g));b.onclick=()=>{equipeVue=x.id;toutVoir=false;peindreAjouts()};return b}));
  $('sitesBloques').replaceChildren(...(a.bloques||[]).map(b=>{const d=el('div','valider'),r=el('div','row'),x=el('button','primary','Ouvrir leur navigateur');x.onclick=()=>ordre('equipeCompte',{id:b.id,oui:true},x);r.append(x);d.append(el('b','',b.nom),el('p','',b.dit+'.'),r);return d}));
  $('blocModeles').hidden=!q.groupes.some(x=>x.id==='videastes');
  $('dansEquipe').replaceChildren(...tuiles(g,a),...deLEquipe(g,a,(x,n)=>ordre('equipeGroupe',{id:g.id,valeur:JSON.stringify(x)},n).then(ok=>{if(!ok){ajoutsVus='';peindreAjouts()}}),'Leurs outils',true));
  if(foyer)$('p-ajouts').querySelector('[data-reglage="'+CSS.escape(foyer)+'"]')?.focus();
}
/* Le catalogue d'une équipe : ses moteurs, ses sites, ses services. D'abord ce qui est conseillé pour elle ou déjà allumé, puis le reste, sur demande. */
function tuiles(g,a){
  const sien=a.equipes.find(x=>x.id===g.id),l=[];if(!sien)return l;
  const pris=c=>{const x=a.connecteurs.find(y=>y.id===c.cid);return !!x&&x.oui&&x.groupes.includes(g.id)};
  const allumer=(c,v,i)=>!c.mcp?ajout({site:{cat:c.id,groupe:g.id,oui:v}},i):c.cid?(v?ajout({connecteurOui:[c.cid,true]},i):Promise.resolve(true)).then(ok=>ok&&ajout({connecteurGroupe:[c.cid,g.id,v]},i)):ordre('equipeConnecter',{id:JSON.stringify({nom:c.nom,url:c.url,cle:false,groupes:[g.id]})},i).then(ok=>{if(!ok){ajoutsVus='';peindreAjouts()}});
  let caches=0;
  for(const [tete,liste] of [[g.id==='chercheurs'?'Leurs moteurs de recherche, quatre au plus':'Chercher sur',a.catalogue.filter(c=>c.moteur&&sien.sites)],['Des sites à lire',a.catalogue.filter(c=>!c.moteur&&!c.mcp&&sien.sites)],['Des services pour les IA',a.catalogue.filter(c=>c.mcp&&sien.connecteurs)]]){
    const garde=c=>toutVoir||c.pour.includes(g.id)||pris(c)||g.id==='chercheurs'&&c.moteur,vus=liste.filter(garde);caches+=liste.length-vus.length;
    if(vus.length){const d=el('div','groupe');d.append(...vus.map(c=>interrupteur(c.nom,c.dit,pris(c),(v,i)=>allumer(c,v,i),'tuile-'+c.id)));l.push(el('h3','',tete),d)}
  }
  if(caches||toutVoir){const b=el('button','',toutVoir?'Voir moins':'Voir tout le catalogue ('+caches+' de plus)');b.dataset.reglage='tout';b.onclick=()=>{toutVoir=!toutVoir;peindreAjouts()};const r=el('div','row');r.append(b);l.push(r)}
  return l;
}
/* Leurs comptes : JARVIS sait seulement si le navigateur des petites IA est connecté, jamais avec quel compte. */
function comptesIA(){
  appeler('equipeComptes').then(s=>{
    $('comptesIA').replaceChildren(...JSON.parse(s).map(c=>{
      const n=el('div','ligne'),t=el('span','',c.nom),r=el('div','row'),oui=c.etat==='oui',b=el('button','',oui?'Oublier':c.etat==='non'?'Se connecter':'Ouvrir');
      t.append(el('small','',oui?'Connecté dans leur navigateur':c.etat==='non'?'Pas de compte':'Ouvre la page pour voir'));b.setAttribute('aria-label',b.textContent+' : '+c.nom);
      b.onclick=()=>ordre('equipeCompte',{id:c.id,oui:!oui},b).then(ok=>{if(ok)comptesIA()});r.append(b);n.append(t,r);return n;
    }));
  }).catch(()=>$('comptesIA').replaceChildren(el('div','vide','Leur navigateur se réveille. Rouvre cette page dans un instant.')));
}
window.addEventListener('focus',()=>{if(!$('p-ajouts').hidden)comptesIA()});
/* Le formulaire d'un skill : vide, rempli par un fichier, ou pour en modifier un. */
function ouvrirSkill(s={}){
  const a=etat.equipe.ajouts,l=a.equipes.filter(g=>g.skills);skillOuvert=s.id||'';$('titreSkill').textContent=s.id?'Modifier « '+s.nom+' »':'Nouveau skill';
  $('skillNom').value=s.nom||'';$('skillDit').value=s.dit||'';$('skillGuide').value=s.guide||'';puces('skillEquipes',l,s.groupes||(l.some(g=>g.id===equipeVue)?[equipeVue]:[]));
  const note=[s.coupe?'Ce fichier est très long : j’ai gardé le début.':'',s.programmes?'Il parle de programmes livrés avec lui. JARVIS ne les lance pas : seule la méthode écrite servira.':''].filter(Boolean).join(' ');$('skillNote').textContent=note;$('skillNote').hidden=!note;
  $('formSkill').hidden=false;$('boutonsSkill').hidden=true;$('formSkill').scrollIntoView({block:'nearest'});$('skillNom').focus();
}
const fermerSkill=()=>{$('formSkill').hidden=true;$('boutonsSkill').hidden=false;skillOuvert=''};
$('nouveauSkill').onclick=$('creerSkill').onclick=()=>ouvrirSkill();$('annulerSkill').onclick=fermerSkill;
$('fichierSkill').onclick=e=>{const b=e.currentTarget;b.disabled=true;appeler('equipeSkillFichier').then(s=>{if(s)ouvrirSkill(JSON.parse(s))}).catch(erreur).finally(()=>{b.disabled=false})};
$('formSkill').onsubmit=e=>{e.preventDefault();ajout({skill:{id:skillOuvert,nom:$('skillNom').value,dit:$('skillDit').value,guide:$('skillGuide').value,groupes:cochees('skillEquipes')}},$('garderSkill')).then(ok=>{if(ok)fermerSkill()})};
function ouvrirConnecteur(){
  const l=etat.equipe.ajouts.equipes.filter(g=>g.connecteurs);$('connecteurNom').value=$('connecteurUrl').value='';$('connecteurCle').checked=false;puces('connecteurEquipes',l,l.some(g=>g.id===equipeVue)?[equipeVue]:[]);
  $('formConnecteur').hidden=false;$('boutonsConnecteur').hidden=true;$('formConnecteur').scrollIntoView({block:'nearest'});$('connecteurNom').focus();
}
const fermerConnecteur=()=>{$('formConnecteur').hidden=true;$('boutonsConnecteur').hidden=false};
$('nouveauConnecteur').onclick=$('creerService').onclick=ouvrirConnecteur;$('annulerConnecteur').onclick=fermerConnecteur;
/* Un site à soi : un nom, une adresse, des équipes. */
const fermerSite=()=>{$('formSite').hidden=true};
$('creerSite').onclick=()=>{const l=etat.equipe.ajouts.equipes.filter(g=>g.sites);$('siteNom').value=$('siteUrl').value='';puces('siteEquipes',l,l.some(g=>g.id===equipeVue)?[equipeVue]:[]);$('formSite').hidden=false;$('siteNom').focus()};
$('annulerSite').onclick=fermerSite;
$('formSite').onsubmit=e=>{e.preventDefault();ajout({nouveauSite:{nom:$('siteNom').value,url:$('siteUrl').value,groupes:cochees('siteEquipes')}},$('garderSite')).then(ok=>{if(ok)fermerSite()})};
$('formConnecteur').onsubmit=e=>{
  e.preventDefault();const b=$('relierConnecteur');b.textContent='Je le contacte…';
  ordre('equipeConnecter',{id:JSON.stringify({nom:$('connecteurNom').value,url:$('connecteurUrl').value,cle:$('connecteurCle').checked,groupes:cochees('connecteurEquipes')})},b).then(ok=>{b.textContent='Relier';if(ok)fermerConnecteur()});
};
$('dossierModeles').onclick=e=>ordre('equipeModeles',{},e.currentTarget);
function peindreEquipe(){
  const q=etat.equipe;if(!q||!q.agents)return;
  if(!salle)salle=Bureau.creerBureau($('salle'),{calme:matchMedia('(prefers-reduced-motion: reduce)').matches,choisir,visible:()=>!document.hidden&&!$('p-equipe').hidden,dit:p=>{dits.add(p.id);peindreDires()}});
  salle.recevoir(q);$('scene').dataset.ciel=ciel(new Date().getHours());
  const attend=q.avalider.length;document.querySelector('[data-onglet=direct]').textContent='En direct'+(attend?' ('+attend+')':'');
  const n=q.ensemble||0;
  $('patronEtat').textContent=!q.actif?'Le bureau est en pause.':q.repos?'Pause : la limite est atteinte.':n?n+(n>1?' petites IA travaillent':' petite IA travaille')+(q.ensembleMax>4?' (gros projet : jusqu’à '+q.ensembleMax+')':'')+(q.projets?.some(p=>p.etat==='plan')?', et le chef prépare un plan.':'.'):q.chef?.quoi?'Le grand chef réfléchit.':q.libre?'Temps libre : chacun fait ce qu’il veut, même ne rien faire.':'Tout est calme. Le grand chef t’écoute.';
  const nomIA=NOMS_IA[q.principal]||'Claude';$('noteLegende').hidden=!!q.principal;if(q.principal)$('noteOu').textContent=q.principal==='ollama'?'Les agents travaillent avec Ollama, sur ce Mac.':'Les agents utilisent '+(q.principal==='chatgpt'?'le même abonnement que toi':'la même clé que toi')+' : plus ils travaillent, plus ta limite baisse. Le début de tes mails et de tes messages non lus, et tes dernières phrases, partent chez '+(q.principal==='chatgpt'?'OpenAI':'Google')+' pour qu’ils puissent travailler.';
  $('reserve').textContent=q.appels+' sur '+q.max+' avec '+nomIA+(q.relais?', '+q.relais.n+' sur '+q.relais.max+' avec ChatGPT':'');
  projets(q);sondage(q);compteurs(q);peindreDires();
  $('blocAffaires').hidden=!q.affaires?.length;
  $('affaires').replaceChildren(...(q.affaires||[]).slice(0,6).map(c=>{const l=el('div','ligne'),x=el('span','',c.titre+', '+c.prix+' €'),b=el('button','','Voir');x.append(el('small','',(c.lieu?c.lieu+', ':'')+quandT(c.t)+'. Revente estimée : '+c.revente+' €. '+c.raison));b.onclick=()=>ordre('equipeAffaire',{id:c.id},b);l.append(x,b);return l}));
  const foyer=document.activeElement?.dataset?.groupe;
  $('groupes').replaceChildren(...[{id:'chef',nom:'Le grand chef',membres:[]},...(q.groupes||[])].map(g=>{
    const b=el('button',g.membres.some(x=>x.etat==='travaille')?'vif':'',g.nom);b.dataset.groupe=g.id;b.setAttribute('aria-pressed',String(g.id===choisi));b.onclick=()=>choisir(g.id);return b;
  }));
  if(foyer)document.querySelector('[data-groupe='+foyer+']')?.focus();
  peindreAjouts();peindreGroupes(q);idees(q);selonBureau();$('blocLeboncoin').hidden=!q.groupes?.some(g=>g.id==='chineurs');
  $('attente').replaceChildren(...q.avalider.map(x=>{
    const d=el('div','valider'),r=el('div','row'),oui=el('button','primary','Envoyer'),non=el('button','','Jeter');
    oui.onclick=()=>ordre('equipeValider',{id:x.id,oui:true},oui);non.onclick=()=>ordre('equipeValider',{id:x.id,oui:false},non);
    r.append(oui,non);d.append(el('b','','Réponse prête pour '+x.de),el('small','',x.sujet+(x.part?' · part tout seul à '+new Date(x.part).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):'')),el('p','',x.texte),r);return d;
  }));
  $('fiche').replaceChildren(...fiche(q));reglagesGroupe(q);
  $('blocMur').hidden=!q.mur?.length;
  $('mur').replaceChildren(...(q.mur||[]).map(p=>{const d=el('div','mot '+p.sorte);d.append(el('p','',p.texte),el('small','',(p.nom||'')+', '+quandT(p.t)+(p.sorte==='lu'&&p.site?', lu sur '+p.site+(p.titre?' : « '+p.titre+' »':''):'')));return d}));
  $('creations').replaceChildren(...(q.creations.length?q.creations.map(c=>{
    const l=el('div','ligne'),x=el('span','',c.titre),b=el('button','','Ouvrir'),qui=(q.groupes||[]).flatMap(g=>g.membres).find(z=>z.cle===(c.membre||c.agent))?.nom||'';x.append(el('small','',(qui?qui+', ':'')+quandT(c.t)+'. '+c.resume));b.onclick=()=>ordre('equipeOuvrir',{id:c.id},b);l.append(x);
    if(c.images?.length){   // une publication : ses images dans le Finder, et Canva à côté si le bouton est allumé
      const i=el('button','','Images');i.setAttribute('aria-label','Montrer les images de '+c.titre);i.onclick=()=>ordre('equipeImages',{id:c.id},i);l.append(i);
      if(q.groupes?.find(g=>g.id==='reseaux')?.reglages?.outils.some(o=>o.id==='canva'&&o.oui)){const k=el('button','','Canva');k.setAttribute('aria-label','Ouvrir Canva avec les images de '+c.titre);k.onclick=()=>ordre('equipeCanva',{id:c.id},k);l.append(k)}
    }
    // TikTok et Instagram : la page de publication s'ouvre dans le navigateur des petites IA. C'est l'utilisateur qui publie.
    if((c.images?.length||c.film)&&['reseau','videaste'].includes(c.agent)&&q.groupes?.find(g=>g.id==='reseaux')?.reglages?.outils.some(o=>o.id==='publier'&&o.oui))for(const [ou,nom] of [['tiktok','TikTok'],['instagram','Instagram']]){const k=el('button','',nom);k.setAttribute('aria-label','Ouvrir '+nom+' pour publier '+c.titre);k.onclick=()=>ordre('equipePublier',{id:c.id,valeur:ou},k);l.append(k)}
    l.append(b);return l;
  }):[el('div','vide','Rien pour l’instant. Dis : « Jarvis, demande au codeur de faire un jeu. »')]));
}
/* ---------- « Mes groupes » : choisir son bureau, ajouter, renommer, retirer ---------- */
let groupesVus='',groupeOuvert='';
const changerBureau=(p,b)=>ordre('equipeBureau',{id:JSON.stringify(p)},b);
/* Deux clics pour ce qui change beaucoup : le premier pose la question. */
function surement(b,question,fait){b.onclick=()=>{if(b.dataset.sur)return fait(b);const avant=b.textContent;b.dataset.sur='1';b.textContent=question;setTimeout(()=>{if(b.isConnected&&b.dataset.sur){delete b.dataset.sur;b.textContent=avant}},5000)};return b}
function peindreGroupes(q){
  const u=q.bureau;if(!u)return;const vu=groupeOuvert+JSON.stringify(u);if(vu===groupesVus)return;groupesVus=vu;
  const foyer=$('mesGroupes').contains(document.activeElement)?document.activeElement.dataset.reglage:'';
  $('appliquer').hidden=!u.attend;
  $('modelesBureau').replaceChildren(...u.modeles.map(m=>{
    const b=el('button'),n=el('b','',m.nom),ici=m.id===u.modele;b.append(n,el('small','',m.dit+' '+m.n+' groupes.'));b.setAttribute('aria-checked',String(ici));b.setAttribute('role','radio');
    if(!ici)b.onclick=()=>{if(b.dataset.sur)return changerBureau({modele:m.id},b);b.dataset.sur='1';n.textContent='Prendre ce bureau ?';setTimeout(()=>{if(b.isConnected){delete b.dataset.sur;n.textContent=m.nom}},5000)};return b}));
  $('compteGroupes').textContent=u.neufs.length+' groupes sur '+u.max+' au plus. Clique sur « Modifier » pour changer un nom, ajouter une petite IA ou retirer un groupe.';
  $('nouveauGroupe').disabled=u.neufs.length>=u.max;
  const champ=(nom,valeur,max,dit)=>{const i=el('input');i.type='text';i.maxLength=max;i.value=valeur;i.autocomplete='off';i.placeholder=dit;i.setAttribute('aria-label',nom);return i};
  $('mesGroupes').replaceChildren(...u.neufs.flatMap(g=>{
    const n=el('div','ligne'),t=el('span','',g.nom),ouvert=groupeOuvert===g.id,b=el('button','',ouvert?'Fermer':'Modifier');t.append(el('small','',g.role),el('small','',g.membres.map(x=>x.nom).join(', ')));
    b.dataset.reglage='groupe-'+g.id;b.setAttribute('aria-expanded',String(ouvert));b.setAttribute('aria-label',(ouvert?'Fermer ':'Modifier ')+g.nom);b.onclick=()=>{groupeOuvert=ouvert?'':g.id;peindreGroupes(q)};n.append(t,b);if(!ouvert)return [n];
    const d=el('div','outils'),forme=(contenu,texte,fait)=>{const f=el('form','ajout'),x=el('button','',texte);f.append(...contenu,x);f.onsubmit=e=>{e.preventDefault();fait(x)};return f},nom=champ('Nom du groupe',g.nom,28,'Son nom'),role=champ('Ce que fait le groupe',g.role,300,'Ce qu’il fait'),qui=champ('Nom de la petite IA',"",28,'Une petite IA : Relecteur'),quoi=champ('Ce qu’elle fait',"",80,'Ce qu’elle fait');
    d.append(forme([nom],'Renommer',x=>changerBureau({renommer:[g.id,nom.value]},x)));
    if(g.perso)d.append(forme([role],'Garder',x=>changerBureau({role:[g.id,role.value]},x)));
    d.append(...g.membres.map(x=>{const m=el('div','ligne'),s=el('span','',x.nom);s.append(el('small','',x.role));m.append(s);if(g.grandir&&g.membres.length>1)m.append(retirer(x.nom,b=>changerBureau({sansMembre:[g.id,x.nom]},b)));return m}));
    if(g.grandir&&g.membres.length<u.membresMax)d.append(forme([qui,quoi],'Ajouter',x=>changerBureau({membre:[g.id,{nom:qui.value,role:quoi.value}]},x)));
    if(!g.grandir)d.append(el('p','','Ici, chacun a déjà son poste : le nombre ne change pas.'));
    const r=el('div','row');if(g.socle)r.append(el('small','','Ce groupe reste : les autres ont besoin de lui.'));else r.append(surement(el('button','','Retirer ce groupe'),'Le retirer ?',x=>changerBureau({retirer:g.id},x)));d.append(r);return [n,d];
  }));
  $('blocRetires').hidden=!u.retires.length&&!u.change;
  $('retires').replaceChildren(...u.retires.map(g=>{const n=el('div','ligne'),t=el('span','',g.nom),b=el('button','','Remettre');t.append(el('small','',g.role));b.setAttribute('aria-label','Remettre '+g.nom);b.onclick=()=>changerBureau({remettre:g.id},b);n.append(t,b);return n}),
    ...(u.change?[(()=>{const n=el('div','ligne'),t=el('span','','Tout remettre comme au début');t.append(el('small','','Tes groupes à toi seront enlevés. Leurs créations restent'));n.append(t,surement(el('button','','Remettre'),'Tout remettre ?',x=>changerBureau({remise:true},x)));return n})()]:[]));
  if(foyer)$('mesGroupes').querySelector('[data-reglage="'+CSS.escape(foyer)+'"]')?.focus();
}
const fermerGroupe=()=>{$('formGroupe').hidden=true;$('boutonsGroupe').hidden=false};
$('nouveauGroupe').onclick=()=>{$('groupeNom').value=$('groupeRole').value=$('groupeMembres').value='';$('formGroupe').hidden=false;$('boutonsGroupe').hidden=true;$('groupeNom').focus()};
$('annulerGroupe').onclick=fermerGroupe;
$('formGroupe').onsubmit=e=>{
  e.preventDefault();const membres=$('groupeMembres').value.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,4).map(s=>{const i=s.indexOf(':');return i<0?{nom:s}:{nom:s.slice(0,i).trim(),role:s.slice(i+1).trim()}});
  changerBureau({ajouter:{nom:$('groupeNom').value,role:$('groupeRole').value,membres}},$('creerGroupe')).then(ok=>{if(ok)fermerGroupe()});
};
$('appliquerBureau').onclick=e=>ordre('equipeAppliquer',{},e.currentTarget);
/* Des idées de demandes : celles du groupe choisi, sinon une de chaque groupe. Un clic remplit la case, rien ne part. */
let ideesVues='';
function idees(q){
  const g=q.groupes?.find(x=>x.id===choisi),l=(g?.exemples?.length?g.exemples:(q.groupes||[]).map(x=>x.exemples?.[0]).filter(Boolean)).slice(0,4),vu=l.join('|');if(vu===ideesVues)return;ideesVues=vu;
  $('idees').replaceChildren(...l.map(s=>{const b=el('button','',s);b.onclick=()=>{$('voeu').value=s;$('voeu').focus()};return b}));
}
/* « Mieux dire » : la demande est réécrite, et montrée. Elle ne part que si l'utilisateur la lance. */
const mieux=(texte,b)=>{b.disabled=true;const avant=b.textContent;b.textContent='J’y réfléchis…';return appeler('equipeMieux',{id:texte}).then(s=>JSON.parse(s)).catch(e=>{erreur(e);return null}).finally(()=>{b.disabled=false;b.textContent=avant})};
const lancer=(texte,b)=>texte.length<3?(dire('Dis-moi quel projet tu veux lancer.'),Promise.resolve(false)):ordre('equipeChantier',{id:texte},b);
$('mieuxDire').onclick=e=>{const v=$('voeu').value.trim();if(v.length<4){dire('Écris d’abord ta demande, même en vrac.');return}mieux(v,e.currentTarget).then(x=>{if(!x)return;$('mieuxTexte').value=x.texte;$('mieuxAstuce').textContent=x.astuce||'';$('mieux').hidden=false;$('mieuxTexte').focus()})};
$('mieuxFermer').onclick=()=>{$('mieux').hidden=true;$('voeu').focus()};
$('mieuxLancer').onclick=e=>lancer($('mieuxTexte').value.trim(),e.currentTarget).then(ok=>{if(ok){$('mieux').hidden=true;$('voeu').value=''}});
/* ---------- la page « Apprendre » ---------- */
const MOTS=['Pose-moi d’abord tes questions','Explique comme à une personne qui débute','Propose trois versions','En dix lignes au plus','Donne tes sources et leurs dates','Dis-moi ce dont tu n’es pas sûre','Relis-toi, puis corrige'];
/* Chaque phrase est vraiment comprise par JARVIS (Tests/fenetre.test.cjs les lui dit toutes). Le deuxième mot : le groupe qu'il faut avoir. */
const PHRASES=[['cherche les dates du brevet','','Le Chercheur regarde dans son navigateur à lui. Tu continues ton travail, et il te répond à voix haute'],['fais-moi passer un oral blanc','concours','Un jury te pose des questions, puis te dit ce qui est bien et ce qu’il faut revoir. « Fin de l’oral » pour arrêter'],['mon point du soir','','Ce qui est fait, ce qui t’attend demain, en une minute'],['c’est quoi mon code ?','','Il lit ton dernier mail et te dit le code. Jamais celui d’une banque'],['ajoute un groupe Cuisine qui fait les menus','','Ton bureau grandit. Il redémarre tout seul'],['ajoute une petite IA Relecteur dans le groupe Codeurs','codeurs','Elle arrive avec les autres'],['arrête','','Il se tait tout de suite']];
$('motsAide').replaceChildren(...MOTS.map(s=>{const b=el('button','',s);b.type='button';b.onclick=()=>{const t=$('essaiTexte'),v=t.value.trim();t.value=((v?v.replace(/[.\s]+$/,'')+'. ':'')+s+'.').slice(0,1500);t.focus()};return b}));
function apprendre(){const q=etat.equipe;$('aDire').replaceChildren(...PHRASES.filter(([,g])=>!g||q?.groupes?.some(x=>x.id===g)).map(([s,,dit])=>{const n=el('div','ligne'),t=el('span','','« Jarvis, '+s+' »');t.append(el('small','',dit));n.append(t);return n}))}
$('essaiMieux').onclick=e=>{const v=$('essaiTexte').value.trim();if(v.length<4){dire('Écris d’abord une demande, même en vrac.');return}mieux(v,e.currentTarget).then(x=>{if(!x)return;$('essaiTexte').value=x.texte;$('essaiAstuce').textContent=x.astuce||'';$('essaiAstuce').hidden=!x.astuce})};
$('essaiBureau').onclick=()=>{const v=$('essaiTexte').value.trim();page('equipe');if(!v)return;$('mieuxTexte').value=v;$('mieuxAstuce').textContent='';$('mieux').hidden=false;$('mieuxTexte').focus()};
$('essaiSkill').onclick=()=>{page('ajouts');ouvrirSkill()};$('essaiConnecteur').onclick=()=>page('ajouts');
$('commande').onsubmit=e=>{e.preventDefault();lancer($('voeu').value.trim(),$('lancer')).then(ok=>{if(ok)$('voeu').value=''})};
$('legende').append(...Object.values(Bureau.CERVEAUX).flatMap(([nom,coul,pour],i)=>{const b=el('b','puce',nom);b.style.background=coul;return [document.createTextNode(i?', ':''),b,document.createTextNode(' pour '+({'le plus difficile':'le plus difficile','le travail courant':'le courant','le simple et rapide':'le simple et rapide','reste sur ton Mac':'les petites choses, sur ton Mac'}[pour]||'un autre regard et le relais'))]}));
function croix(){const n=document.createElementNS('http://www.w3.org/2000/svg','svg'),u=document.createElementNS(n.namespaceURI,'use');u.setAttribute('href','#i-x');n.append(u);return n}
function statut(id,ok,a,b){$(id).textContent=ok?a:b;$(id).className=ok?'ok':'non'}
function journal(l){
  $('journal').replaceChildren(...(l.length?l.map(x=>{const d=el('div','trace'+(x.erreur?' erreur':''));d.append(el('time','',x.heure),el('b','',x.demande),el('p','',x.reponse));return d}):[el('p','','Rien pour l’instant.')]));
}
function voix(l){
  const q={4:'',3:' (Premium)',2:' (Améliorée)'},pays={'fr-FR':'','fr-CA':', Québec','fr-BE':', Belgique','fr-CH':', Suisse'};
  $('listeVoix').replaceChildren(...[{id:'',nom:'Automatique'},...l].map(v=>{const o=el('option','',v.nom.replace(/ \(.*\)$/,'')+(v.langue?(pays[v.langue]??''):'')+(q[v.qualite]||''));o.value=v.id;return o}));
}
async function modeles(){
  let l=[];try{l=await appeler('modeles');statut('ollamaEtat',true,'Ouvert sur ce Mac')}catch{statut('ollamaEtat',false,'',etat.machine.ollama?'Installé, mais fermé. JARVIS l’ouvrira quand il en aura besoin.':'Pas encore installé')}
  const m=etat.reglages.modele;if(m&&!l.includes(m))l.unshift(m);
  $('modele').replaceChildren(...['',...l].map(x=>{const o=el('option','',x||(l.length?'Choisir…':'Aucun modèle installé'));o.value=x;return o}));
  if(!m&&l.length)await regler('modele',l[0]);
  $('modele').value=etat.reglages.modele;
}
async function compte(){try{etat.compte=await appeler('compte');peindre()}catch{}}
const ouvrir=quoi=>appeler('ouvrir',{quoi}).catch(erreur);
window.recevoir=({quoi,valeur})=>{
  if(quoi==='etat'){etat={...etat,...valeur};peindre()}
  if(quoi==='journal')journal(valeur);
  if(quoi==='equipe'){etat.equipe=valeur;peindreEquipe()}
  if(quoi==='page')page(valeur);
  if(quoi==='entendu'){$('direct').textContent='« '+valeur.slice(-160)+' »';$('direct').className='vif'}
};
$('bienvenue').onsubmit=e=>{e.preventDefault();const p=$('monPrenom').value.trim();if(p)regler('prenom',p)};
$('sansPrenom').onclick=()=>regler('prenomPasse',true);
for(const b of tous('nav button'))b.onclick=()=>page(b.dataset.page);
for(const b of tous('[data-onglet]'))b.onclick=()=>onglet(b.dataset.onglet);
for(const c of tous('input[type=range]'))c.oninput=()=>remplir(c);
if(natif)document.body.classList.add('mac');   // dans l'application, la fenêtre laisse passer un peu du fond d'écran
for(const c of tous('[data-cle]'))c.onchange=()=>regler(c.dataset.cle,c.type==='checkbox'?c.checked:c.type==='range'||c.type==='number'?Number(c.value):c.value.trim());
for(const b of tous('[data-cerveau]'))b.onclick=()=>regler('cerveau',b.dataset.cerveau).then(()=>{if(b.dataset.cerveau==='ollama')modeles();if(b.dataset.cerveau==='chatgpt')relais()});
for(const b of tous('[data-ouvrir]'))b.onclick=()=>ouvrir(b.dataset.ouvrir);
for(const b of tous('[data-saisir]'))b.onclick=()=>appeler('cle',{nom:b.dataset.saisir}).then(ok=>{if(ok)dire('Clé enregistrée.')}).catch(erreur);
for(const b of tous('[data-oublier]'))b.onclick=()=>appeler('oublier',{nom:b.dataset.oublier}).then(()=>dire('Clé effacée.')).catch(erreur);
$('demarrage').onchange=e=>appeler('demarrage',{valeur:e.target.checked}).catch(x=>{erreur(x);peindre()});
$('parler').onclick=()=>appeler('parler').catch(erreur);
$('relancer').onclick=()=>appeler('relancer').catch(erreur);
$('essayer').onclick=()=>appeler('essayer').catch(erreur);
$('reessayer').onclick=()=>appeler('reessayer').catch(erreur);
$('souciClavier').onclick=()=>ouvrir('clavier');
$('actualiser').onclick=modeles;$('modele').onchange=e=>regler('modele',e.target.value);
$('telecharger').onclick=async()=>{
  const b=$('telecharger');b.disabled=true;b.textContent='Téléchargement…';dire('Ça peut prendre plusieurs minutes. Tu peux fermer cette fenêtre.');
  try{const modele=$('aTelecharger').value;await appeler('telecharger',{modele});etat.reglages.modele=modele;await modeles();dire('Modèle prêt.')}catch(e){erreur(e)}
  b.disabled=false;b.textContent='Télécharger';
};
$('testerMaison').onclick=()=>appeler('maison').then(r=>dire('Home Assistant répond : '+r)).catch(erreur);
$('ajout').onsubmit=async e=>{
  e.preventDefault();const phrase=$('nPhrase').value.trim(),raccourci=$('nRaccourci').value.trim();
  if(!phrase||!raccourci){dire('Il faut une phrase et un raccourci.');return}
  await regler('appareils',[...etat.reglages.appareils,{phrase,raccourci,confirmer:$('nConfirmer').checked}]);
  $('nPhrase').value=$('nRaccourci').value='';$('nConfirmer').checked=false;
};
$('viderJournal').onclick=()=>appeler('viderJournal').then(()=>journal([])).catch(erreur);
/* Ce qu'on peut lui dire. Le deuxième mot : le groupe qu'il faut avoir, pour ne pas parler de robot à quelqu'un qui n'en a pas. */
const A_DIRE=['Ouvre Safari et mets le volume à 30','Montre-moi l’équipe','Fais-moi le résumé',['Fais-moi passer un oral blanc','concours'],['Prépare dix exercices sur les fractions pour des cinquièmes','maths'],['Prépare une séance sur les objets techniques','techno'],['Fais les menus de la semaine','jardin'],['Un tableau pour notre budget du mois','argent'],['Prépare l’ordre du jour du COPIL','direction'],'Mon point du soir','Connecte mon iPhone',['Continue le jeu de voiture et ajoute un score','videastes'],['Prépare Leboncoin','chineurs'],['Tu as trouvé des bonnes affaires ?','chineurs'],['Montre l’annonce','chineurs'],['Demande au codeur de faire un jeu de voiture','videastes'],['Demande au chercheur de trouver un tuto Blender','videastes'],'Qu’est-ce que l’équipe a fait ?','Lis la réponse','Qu’est-ce que j’ai demain ?',['Installe mBlock','robot3d'],'Change mon fond d’écran','Lis mes dernières notifications','Lis mes messages','Qu’est-ce que Maman m’a dit ?','Écris à Maman que j’arrive','Lis mes mails','Range mes téléchargements','Annule le rangement','Ferme toutes les applications sauf Claude','Ferme tous les onglets Finder','Qu’est-ce que tu vois ?',['Ouvre mBlock et code un robot qui évite les murs','robot3d'],['Code en Python un robot qui fait un carré dans mBlock','robot3d'],'Aide-moi','Fais-le à ma place','Écris bonjour tout le monde','Clique sur Nouveau','Allume la lumière du salon','Mets un minuteur de dix minutes','Musique suivante',['Cherche un tuto Blender sur YouTube','videastes'],'Prends note : acheter des piles','Combien il reste de batterie ?','Verrouille le Mac','Mode sombre','Pourquoi le ciel est bleu ?'];
let ditVus='';
function selonBureau(){
  const ids=etat.equipe?.groupes?.map(g=>g.id);if(!ids)return;$('blocImprimante').hidden=!etat.reglages.imprimante&&!ids.includes('robot3d');$('voeu').placeholder='Dis au grand chef ce que tu veux : '+(ids.includes('videastes')?'un film, une appli, un dossier…':'un cours, un courrier, un menu…');   // pas d'imprimante 3D chez quelqu'un qui n'en a pas
  const l=A_DIRE.map(x=>[x].flat()).filter(([,g])=>!g||ids.includes(g)).map(([s])=>s),vu=l.join();if(vu===ditVus)return;ditVus=vu;$('exemples').replaceChildren(...l.map(x=>el('span','','« '+x+' »')));
}
// Les autorisations changent dans Réglages Système : on relit en revenant sur la fenêtre.
async function relire(){try{etat=await appeler('etat');voix(etat.voix);journal(etat.journal);peindre();peindreEquipe();if(etat.page)page(etat.page)}catch(e){erreur(e)}}
window.onfocus=()=>{if(natif)relire().then(()=>{if(etat.reglages.cerveau==='compte'){compte();if(etat.codex&&!etat.relaisPret)relais()}if(etat.reglages.cerveau==='chatgpt'&&etat.codex&&!etat.relaisPret)relais()})};
$('installerClaude').onclick=()=>appeler('installerClaude').then(()=>dire('Suis les étapes dans le Terminal, puis reviens ici.')).catch(erreur);
$('connecterClaude').onclick=()=>appeler('connecterClaude').then(()=>dire('Connecte-toi dans ton navigateur, puis reviens ici.')).catch(erreur);
$('installerGPT').onclick=()=>appeler('installerGPT').then(()=>dire('Suis les étapes dans le Terminal, puis reviens ici.')).catch(erreur);
$('connecterGPT').onclick=()=>appeler('connecterGPT').then(()=>dire('Connecte-toi dans ton navigateur, puis reviens ici.')).catch(erreur);
const relais=()=>appeler('relais').then(ok=>{etat.relaisPret=ok;peindre();return ok}).catch(()=>false);
$('verifierGPT').onclick=()=>relais().then(ok=>dire(ok?'ChatGPT est connecté.':'Pas encore connecté.'));
$('relierIphone').onclick=()=>appeler('iphone').then(dire).catch(erreur);
$('debrancherIphone').onclick=()=>appeler('iphoneStop').then(dire).catch(erreur);
$('santePreparer').onclick=e=>{const b=e.currentTarget;b.disabled=true;appeler('santePreparer').then(dire).catch(erreur).finally(()=>b.disabled=false)};
$('trouverImprimante').onclick=e=>{const b=e.currentTarget;b.disabled=true;b.textContent='Je cherche…';appeler('imprimante').then(dire).catch(erreur).finally(()=>{b.disabled=false;b.textContent='Trouver mon imprimante'})};
$('leboncoin').onclick=()=>appeler('leboncoin').then(dire).catch(erreur);
$('verifierCompte').onclick=()=>compte().then(()=>dire(etat.compte?'Ton compte est connecté.':'Pas encore connecté.'));
page('equipe');relire().then(()=>{const g=etat.machine.ram;$('aTelecharger').value=g>=24?'qwen3:8b':g>=12?'qwen3:4b':'qwen3:1.7b'});

const ctx=$('core').getContext('2d'),calme=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clair=matchMedia('(prefers-color-scheme: light)');
function onde(c,x,y,r,t,traits,teinte,force=1){
  const pi=Math.PI;c.save();c.translate(x,y);
  for(let i=0;i<traits;i++){
    c.beginPath();const d=i/traits;
    for(let j=0;j<=90;j++){
      const a=j*pi/45,v=r*(.76+.16*force*Math.cos(3*a+d*4.4+t)+.07*Math.sin(5*a-d*3.4-t*.6)+.07*Math.sin(a+d*5.7+t));
      const px=Math.cos(a)*v+r*.08*Math.cos(2*a+d*6+t),py=Math.sin(a)*v+r*.09*Math.sin(3*a+t+d*4);
      if(j)c.lineTo(px,py);else c.moveTo(px,py);
    }
    c.strokeStyle='hsla('+(teinte+d*46)+',92%,'+((clair.matches?42:64)+14*Math.cos(d*7))+'%,'+(.3+.2*Math.cos(d*6))+')';c.stroke();
  }
  c.restore();
}
function orbe(temps){ctx.clearRect(0,0,560,460);ctx.lineWidth=2;onde(ctx,280,230,172,temps/3100,48,166)}
orbe(0);clair.onchange=()=>orbe(0);if(!calme)setInterval(()=>{if(!document.hidden&&!$('p-ecoute').hidden)orbe(performance.now())},100);

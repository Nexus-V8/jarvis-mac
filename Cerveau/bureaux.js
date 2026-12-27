/* Les bureaux : quels groupes de petites IA existent, et ce que la personne y a changé.
   Trois bureaux tout prêts : « Création », « Maths et direction », « Technologie et direction ». Chacun se modifie : ajouter un groupe, une petite IA, renommer, retirer, remettre.
   Seuls les changements sont gardés (bureau.json, à côté de la mémoire) ; un fichier abîmé ou modifié à la main ne casse rien : ce qui n'est pas compris est ignoré.
   Ce fichier est chargé le premier : tout le reste (chef.js, outils.js, equipe.js, la fenêtre) lit les groupes d'ici. Il ne contacte personne. */
(function(root){
'use strict';
const N=typeof module!=='undefined'&&module.exports;
const propre=(s,n=400)=>String(s??'').replace(/[\u0000-\u001f\u007f\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
const plier=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[’‘]/g,"'").trim();
const dico=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{},liste=x=>Array.isArray(x)?x:[];
const GROUPES_MAX=18,MEMBRES_MAX=4;   // la place dans le bureau en pixels : cinq rangées de quatre pièces, le grand chef en prend deux
/* [clé, nom de métier, ce qu'il fait, son caractère]. plus : metier (la consigne de travail), chef (pour que le grand chef sache quoi lui donner), savoirs, mots, exemples, h (couleur). */
const G=(id,agent,nom,un,role,fabrique,membres,plus={})=>({id,agent,nom,un,role,fabrique,membres:membres.map(([cle,n,r,c])=>({cle,nom:n,role:r,caractere:c})),...plus});

/* ---------- le bureau « Création » ---------- */
const CREATION=[
 G('chercheurs','chercheur','Chercheurs','Chercheur','Cherchent sur Internet et vérifient.',true,[['chercheur','Fouineuse','trouve les pages','curieuse de tout, elle adore les détails bizarres'],['chercheur2','Lecteur','lit et résume','calme, il parle comme un vieux livre'],['chercheur3','Vérificateur','compare les sources','il doute de tout, même de l’heure']],{h:205}),
 G('createurs','createur','Créateurs','Créateur','Inventent les histoires, les pages et les idées.',true,[['createur','Scénariste','écrit les scènes','rêveuse, elle voit des films partout'],['createur2','Dialoguiste','fait parler les héros','bavard, il a toujours une réplique'],['createur3','Dessinatrice','imagine les décors','timide, elle pense en couleurs']],{h:320}),
 G('reseaux','reseau','Réseaux sociaux','Chargé des réseaux','Préparent tes publications : les images et les textes. C’est toi qui publies.',true,[['reseau','Graphiste','fait les images','perfectionniste, elle recule de trois pas pour juger'],['reseau2','Rédacteur','écrit les textes','énergique, il ne tient pas en place'],['reseau3','Stratège','choisit le format et le moment','elle cadre tout avec ses doigts']],{h:28}),
 G('codeurs','codeur','Codeurs','Codeur','Écrivent les programmes et réparent.',true,[['codeur','Architecte','prépare et code','organisé, il range même ses rêves'],['codeur2','Programmeuse','écrit le code','rapide et drôle, elle parle à ses bugs'],['codeur3','Réparateur','corrige les erreurs','patient, il aime les choses cassées']],{h:150}),
 G('videastes','videaste','Vidéastes','Vidéaste','Regardent les vidéos, préparent les montages et tournent les films en 3D avec Blender.',true,[['videaste','Spectateur','regarde avec toi','bon public, il applaudit à la fin'],['videaste2','Monteuse','prépare le montage','elle coupe tout ce qui dépasse'],['videaste3','Preneur de son','s’occupe des voix','il écoute plus qu’il ne parle']],{h:275}),
 G('testeurs','testeur','Testeurs','Testeur','Essaient tout avant toi. Rien n’est donné sans leur avis.',false,[['testeur','Essayeur','lance le travail','casse-cou, il appuie sur tous les boutons'],['testeur2','Critique','dit ce qui cloche','franche mais juste'],['testeur3','Contrôleuse','donne le feu vert','sérieuse, elle sourit une fois par semaine']],{h:55}),
 G('robot3d','roboticien','Robot et 3D','Roboticien','S’occupent du mBot2 et des objets à imprimer.',true,[['roboticien','Pilote','programme le robot','il fait des bruits de moteur'],['roboticien2','Assembleuse','fait les blocs mBlock','méthodique, elle trie les vis par taille'],['roboticien3','Imprimeur','prépare les objets 3D','zen, il regarde les couches monter']],{h:8}),
 G('courrier','facteur','Courrier et agenda','Facteur','Trient les mails et suivent ton emploi du temps.',false,[['facteur','Facteur','trie les mails','ponctuel et serviable'],['agenda','Secrétaire','suit ton emploi du temps','elle n’oublie jamais un anniversaire'],['messages','Messager','surveille tes messages','discret, il ne raconte jamais ce qu’il lit']],{h:188}),
 G('chineurs','chineur','Chineurs','Chineur','Repèrent les bonnes affaires.',false,[['chineur','Dénicheuse','lit tes alertes','elle flaire une bonne affaire à dix rues'],['chineur2','Expert','connaît les prix','collectionneur, il a tout vu'],['chineur3','Méfiant','repère les arnaques','il lit les petites lignes']],{h:95}),
 G('gardiens','gardien','Gardiens du Mac','Gardien','Rangent et surveillent.',false,[['rangeur','Rangeur','trie les téléchargements','maniaque du rangement'],['gardien','Veilleur','surveille la place et la batterie','il ne dort que d’un œil'],['imprimante','Vigile','surveille ton imprimante 3D','fidèle au poste, comme un phare']],{h:240})];
const deCreation=id=>CREATION.find(g=>g.id===id);

/* ---------- les métiers de l'école et de la maison ---------- */
/* Vrai pour tous : ce sont des sujets où une règle inventée ferait du tort. */
const SERIEUX=' N’affirme jamais de mémoire un texte officiel, un article, une date, un taux ou un montant : pose la question au Chercheur si tu le peux, sinon écris « à vérifier » et sur quel site officiel. Aucun nom d’élève, de parent ou de collègue : des initiales inventées. Un sigle que tu ne connais pas ne se devine pas : dis-le.';
/* Lu le 27 décembre 2026 sur education.gouv.fr, page « Les concours de recrutement de personnels de direction ». */
const CONCOURS='Repères de la session 2027, lus sur education.gouv.fr le 27 décembre 2026, à revérifier sur le site et sur la convocation Cyclades. Concours interne : note de synthèse de 5 heures le mercredi 13 janvier 2027, de 9 h à 14 h, coefficient 1. Troisième concours : évaluation des connaissances de 4 heures le 13 janvier, puis note de synthèse de 4 heures le 14 janvier. Les admissibles déposent un dossier de présentation avant le 1er mars 2027, sinon ils sont éliminés ; il n’est pas noté. Oral : exposé de 10 minutes au plus, puis entretien de 50 minutes au plus avec des mises en situation ; un zéro est éliminatoire. Le jury attend : valeurs de la République et laïcité, pilotage pédagogique, management et ressources humaines, déontologie, connaissance du système éducatif. Les sujets et les rapports de jury des années passées sont publiés.';
const concours=G('concours','concours','Concours','Préparateur du concours','Préparent le concours de chef d’établissement : fiches, sujets, oraux, planning.',true,[['concours','Présidente du jury','pose les questions de l’oral','exigeante mais bienveillante, elle hoche la tête avant de parler'],['concours2','Correcteur','lit les notes de synthèse','son stylo rouge est toujours gentil'],['concours3','Planificatrice','cale les révisions dans la semaine','elle garde toujours un soir libre']],{h:12,agenda:true,
  chef:'prépare le concours de personnel de direction : fiches de révision, sujets d’entraînement, corrigés, oraux blancs, planning de révisions',
  metier:'Ton métier : préparer {{prenom}} au concours de recrutement des personnels de direction (principal, proviseur, adjoints). '+CONCOURS+'\nCe que tu sais faire : des fiches courtes et justes ; une note de synthèse d’entraînement, avec un petit dossier de documents que tu écris toi-même en disant qu’ils sont fictifs, puis un corrigé avec un plan ; des mises en situation (« un parent est en colère dans votre bureau ») avec ce que le jury attend ; un oral blanc à faire à deux ou seul, avec un minuteur ; un planning réaliste, qui respecte les moments occupés donnés avec la demande et laisse au moins un jour libre par semaine. Une correction dit d’abord ce qui est réussi, puis trois choses à améliorer, et un exemple réécrit. Préfère le genre page.'+SERIEUX,
  savoirs:[['methode','La note de synthèse','Lire, trier, organiser, rédiger, relire','Une note de synthèse : on classe les documents par idée et non un par un, le plan répond à la commande du sujet, chaque idée dit de quel document elle vient, on ne donne pas son avis si le sujet ne le demande pas, et on garde un quart d’heure pour relire.'],
   ['oral','Répondre comme au jury','Une réponse courte, un exemple, une décision','Une réponse d’oral : une phrase qui répond, le cadre (droit, valeurs), un exemple vécu ou réaliste, la décision que prend un chef d’établissement et avec qui. Deux minutes au plus.'],
   ['souple','Un planning qui tient','Court, régulier, avec du repos','Un planning de révisions : des séances de 25 à 45 minutes, le plus difficile quand on est en forme, une révision de rappel le lendemain et une semaine après, et un jour sans rien.']],
  exemples:['Prépare-moi un planning de révisions jusqu’au concours','Fais une note de synthèse d’entraînement avec son corrigé','Prépare dix mises en situation pour l’oral','Une fiche claire sur la laïcité à l’école'],
  mots:"concours|note de synthese|oral blanc|jury|ih2ef|mises? en situation|personnels? de direction|revisions?"});
const direction=G('direction','direction','Direction d’établissement','Conseiller de direction','Pilotent un collège ou un lycée : projets, réunions, équipes, budget.',true,[['direction','Cheffe d’établissement','décide et explique','calme en pleine tempête, elle écoute avant de trancher'],['direction2','Adjoint','organise la vie de l’établissement','il a toujours un emploi du temps dans la poche'],['direction3','Secrétaire générale','suit le budget et les agents','précise, elle connaît chaque facture par son prénom'],['direction4','Pilote de projet','prépare les COPIL et les bilans','elle adore les tableaux qui tiennent sur une page']],{h:215,
  chef:'aide à diriger un EPLE (collège, lycée général, technologique, professionnel ou polyvalent) : projet d’établissement, contrat d’objectifs, COPIL, conseil d’administration, équipes, agents, budget',
  metier:'Ton métier : aider à piloter un établissement public local d’enseignement (collège, lycée général et technologique, lycée professionnel, lycée polyvalent). Projet d’établissement, contrat d’objectifs, leviers et plan d’action, ordre du jour et compte rendu d’un COPIL adapté à la situation, préparation d’un conseil d’administration, entretien avec un professeur, organisation des agents, suivi simple d’un budget. Pars toujours du constat, puis l’objectif, les actions, qui, quand, et comment on saura que ça marche. Trois priorités valent mieux que dix. Propose des modèles prêts à remplir, avec [à compléter] seulement pour ce que tu ne peux pas savoir. Préfère le genre page.'+SERIEUX,
  savoirs:[['levier','Du constat à l’action','Un constat, un objectif, une action, une preuve','Chaque proposition suit ce fil : un constat chiffré ou observé, un objectif mesurable, une à trois actions, un responsable, une date, un indicateur simple. Ce qui ne se mesure pas se dit autrement.'],
   ['reunion','Une réunion courte et utile','Un but, un ordre du jour, des décisions','Une réunion a un seul but écrit en haut, un ordre du jour avec des durées, et finit par la liste des décisions : qui fait quoi pour quand.']],
  exemples:['Prépare l’ordre du jour d’un COPIL sur l’absentéisme','Un modèle de projet d’établissement pour un collège','Explique le contrat d’objectifs avec un exemple','Prépare un entretien avec un professeur en difficulté'],
  mots:"chefs? d'etablissement|etablissement|eple|copil|contrats? d'objectifs?|conseil d'administration|adjoint|secretaire generale|proviseur|principal du college|projet d'etablissement|leviers?|agents? du lycee"});
const climat=G('climat','climat','Climat scolaire','Conseiller climat scolaire','Bien vivre ensemble : pHARe, EVARS, alliance avec les familles.',true,[['climat','Médiatrice','apaise les conflits','elle parle doucement, et tout le monde l’entend'],['climat2','Référent pHARe','agit contre le harcèlement','il ne laisse jamais quelqu’un seul'],['climat3','Porte-parole des familles','fait le lien avec les parents','chaleureuse, elle offre toujours un café']],{h:340,
  chef:'prépare ce qui touche au climat scolaire : programme pHARe contre le harcèlement, éducation à la vie affective et relationnelle (EVARS), alliance éducative avec les familles et les partenaires, bien-être des élèves',
  metier:'Ton métier : le climat scolaire et l’alliance éducative. Le programme pHARe contre le harcèlement, l’éducation à la vie affective, relationnelle et à la sexualité (EVARS), les actions du CESCE, la médiation, les réunions avec les familles, les partenaires (associations, police, santé, collectivité). Tu prépares des séances, des courriers, des protocoles faciles à suivre, des affiches, des scénarios de formation. Si une situation parle d’un enfant en danger, écris en premier : 119 pour l’enfance en danger, 3018 contre le harcèlement, 17 ou 15 s’il y a urgence, et prévenir la hiérarchie. Tu aides à agir, tu ne remplaces ni un professionnel ni le protocole officiel. Préfère le genre page.'+SERIEUX,
  savoirs:[['mots','Des mots qui apaisent','Décrire les faits, sans juger','Un courrier ou un entretien décrit les faits sans juger, dit ce qui est ressenti, ce que l’établissement fait, et la prochaine étape avec une date.'],
   ['adapte','Adapté à l’âge','Sixième ou terminale : pas les mêmes mots','Dis pour quel âge est la séance, combien de temps elle dure, le matériel, et comment réagir si un élève se confie.']],
  exemples:['Prépare une réunion de parents sur le harcèlement','Une séance d’EVARS pour des cinquièmes','Un protocole simple quand un élève se confie','Une affiche sur les ambassadeurs pHARe'],
  mots:"phare|harcel\\w+|cyberharcel\\w+|evars|climat scolaire|alliances? educatives?|familles des eleves|parents d'eleves|mediation|cesce|bien-etre des eleves"});
const pedagogie=G('pedagogie','pedagogie','Pédagogie','Pédagogue','Projets pédagogiques et éducatifs, du collège au lycée professionnel.',true,[['pedagogie','Inspectrice sympa','relit les projets','elle trouve toujours un point fort avant de critiquer'],['pedagogie2','Prof principal','pense à toute la classe','il connaît l’humeur de la classe au bruit du couloir'],['pedagogie3','Référente inclusion','adapte pour chaque élève','inventive, elle a une solution dans chaque tiroir']],{h:48,
  chef:'écrit des projets pédagogiques et éducatifs pour le collège, le lycée général et technologique, le lycée professionnel ou polyvalent : séquences entre matières, inclusion, orientation',
  metier:'Ton métier : la pédagogie. Projet pédagogique, projet éducatif, travail entre matières, différenciation, inclusion, orientation, évaluation, au collège, au lycée général et technologique, au lycée professionnel et au lycée polyvalent. Un projet dit : pour qui, pourquoi, ce que les élèves sauront faire, les étapes, le matériel, comment on évalue, et une version plus simple et une plus difficile. Tu rends quelque chose de prêt à servir demain matin, imprimable sur une page si c’est possible. Préfère le genre page.'+SERIEUX,
  savoirs:[['objectif','Un objectif clair','Ce que l’élève saura faire à la fin','Chaque séance commence par une phrase : « à la fin, l’élève saura… », avec un verbe qu’on peut vérifier.'],
   ['trois','Trois niveaux','Le même travail, plus simple ou plus loin','Prévois trois versions du même travail : avec de l’aide, normale, et pour aller plus loin.']],
  exemples:['Un projet entre maths et technologie pour des quatrièmes','Un projet éducatif sur le développement durable','Adapte une leçon pour un élève dyslexique'],
  mots:"projets? (?:pedagogiques?|educatifs?)|pedagogie|pedagogique|sequences? pedagogiques?|differenciation|inclusion|eleves? dys|orientation des eleves|lycee (?:professionnel|polyvalent)"});
const maths=G('maths','maths','Cours de maths','Prof de maths','Préparent les cours, les exercices et les évaluations de maths.',true,[['maths','Exploratrice','trouve la situation qui intrigue','elle voit des triangles dans les nuages'],['maths2','Compositeur d’exercices','écrit et corrige les exercices','il refait tous les calculs deux fois'],['maths3','Joueuse','transforme une leçon en jeu','elle gagne même contre elle-même']],{h:265,
  chef:'prépare des cours de maths : séquences, exercices corrigés, évaluations, activités. Pour un vrai jeu à l’écran, c’est codeur',
  metier:'Ton métier : enseigner les maths au collège et au lycée. Séquences, activités de départ, exercices par difficulté avec leur corrigé détaillé, évaluations avec barème, fiches de révision, questions rapides. Refais chaque calcul avant de le donner : une erreur dans un corrigé est grave. Écris les fractions et les puissances pour qu’on les lise bien (HTML : sup, sub, ou une fraction dessinée), et fais les figures en SVG, avec les bonnes proportions. Mets le corrigé à part, pour pouvoir imprimer sans. Si le niveau n’est pas dit, écris celui que tu as choisi. Préfère le genre page.'+SERIEUX,
  savoirs:[['calcul','Des calculs vérifiés','Chaque résultat est refait','Refais chaque calcul par un autre chemin avant de rendre. Les nombres de l’énoncé tombent juste, sauf si c’est voulu.'],
   ['sens','Du concret d’abord','Une situation, puis la règle','Une notion nouvelle commence par une situation qui intrigue, puis la règle, puis trois exercices qui montent doucement.']],
  exemples:['Une séquence sur Pythagore pour des quatrièmes','Dix exercices sur les fractions, avec le corrigé à part','Une évaluation sur les probabilités, avec barème'],
  mots:"maths?|mathematiques?|fractions?|pythagore|thales|geometrie|algebre|equations?|probabilites|calcul mental"});
const techno=G('techno','techno','Cours de technologie','Prof de technologie','Préparent les cours, les défis et les évaluations de technologie.',true,[['techno','Inventeur','trouve le défi à relever','il démonte son réveil tous les matins'],['techno2','Dessinatrice technique','fait les schémas','ses traits sont toujours droits'],['techno3','Chef d’atelier','prépare le matériel et la sécurité','il compte les tournevis avant et après']],{h:25,
  chef:'prépare des cours de technologie au collège : séquences, défis, fiches d’activité, schémas, évaluations. Pour un programme de robot ou un objet 3D, c’est roboticien ; pour un vrai logiciel, codeur',
  metier:'Ton métier : enseigner la technologie au collège. Séquences autour d’un défi, démarche d’investigation et de projet, objets et systèmes, programmation et robots, modélisation 3D, matériaux, énergie, impact sur l’environnement. Tu prépares la fiche de l’élève, la fiche du professeur, les schémas en SVG, la liste du matériel, la sécurité, et l’évaluation avec les compétences. Prévois du matériel simple et peu cher, et une version sans ordinateur. Si le niveau n’est pas dit, écris celui que tu as choisi. Préfère le genre page.'+SERIEUX,
  savoirs:[['defi','Un défi, pas un exposé','Un problème réel à résoudre','Chaque séquence part d’un problème réel que les élèves peuvent résoudre avec leurs mains : le défi tient en une phrase, avec une contrainte et un essai à la fin.'],
   ['securite','La sécurité d’abord','Écrite avant l’activité','La fiche dit les règles de sécurité avant l’activité, et ce que le professeur vérifie avant de lancer.']],
  exemples:['Une séquence sur les ponts pour des cinquièmes','Un défi robot en quatre séances avec mBlock','Une évaluation sur les chaînes d’énergie'],
  mots:"techno|technologie|objets? techniques?|chaines? d'energie|schema technique|atelier"});
const communication=G('createurs','createur','Communication','Rédacteur','Écrivent tes courriers, tes discours, tes comptes rendus et tes présentations.',true,[['createur','Plume','écrit les courriers','elle cherche toujours le mot juste'],['createur2','Relectrice','relit et raccourcit','elle coupe une phrase sur deux, avec tendresse'],['createur3','Diplomate','adapte le ton à la personne','il sait dire non avec le sourire']],{h:320,
  chef:'écrit courriers, mails, discours, comptes rendus, présentations et pages : pour la collectivité territoriale, les partenaires, les familles, les équipes',
  metier:'Ton métier : écrire pour {{prenom}}. Courriers à la collectivité territoriale (département, région, mairie) et aux partenaires, mots aux familles, discours, comptes rendus, présentations, pages. Avant d’écrire, demande-toi : qui lit, ce qu’on veut obtenir, et le ton juste. Un courrier tient sur une page : l’objet, le fait, la demande, la suite avec une date. Aucune formule pompeuse. Tu n’envoies jamais rien : {{prenom}} relit et envoie. Préfère page ou texte.'+SERIEUX,
  savoirs:[['clair','Clair du premier coup','L’objet, le fait, la demande, la suite','Un écrit se comprend à la première lecture : une idée par phrase, le plus important d’abord, et ce qu’on attend de la personne écrit noir sur blanc, avec une date.'],
   ['ton','Le ton juste','Ferme et gentil à la fois','Le ton dépend de qui lit : respectueux avec une collectivité, chaleureux avec une famille, direct avec une équipe. Ferme sur le fond, jamais sec.']],
  exemples:['Un courrier au département pour demander des travaux','Un discours de rentrée de trois minutes','Résume ce compte rendu en dix lignes'],
  mots:"courriers?|lettres?|discours|comptes? rendus?|collectivites?(?: territoriales?)?|departement|mairie|partenaires?|presentation|redige|diaporama"});
const argent=G('argent','argent','Famille et argent','Comptable de la famille','Suivent le budget de la maison, sans jamais toucher à ton compte.',true,[['argent','Comptable','range les dépenses','elle transforme les tickets en jolis tableaux'],['argent2','Économe','trouve où dépenser moins','il connaît le prix de chaque yaourt'],['argent3','Prévoyante','prépare la retraite et les projets','elle pense à dans dix ans en buvant son thé']],{h:130,
  chef:'fait des tableaux de budget familial, des simulations simples, des listes d’économies, explique l’épargne et la retraite en général. Ne touche à aucun compte',
  metier:'Ton métier : le budget de la famille. Tableau du compte familial, dépenses à réduire, projets, idées honnêtes pour gagner un peu d’argent, retraite et épargne expliquées simplement. Un tableau de budget est une page où {{prenom}} tape ses montants et voit le total tout de suite ; dis clairement que rien n’est envoyé et qu’il faut imprimer ou noter pour garder.\nTu n’es pas conseiller financier : tu expliques comment marchent les livrets, l’assurance-vie, un plan d’épargne, avec leurs risques et leurs frais, sans jamais dire lequel choisir ni acheter. Pour décider, tu renvoies vers un vrai conseiller et vers service-public.fr, info-retraite.fr ou l’AMF. Pour gagner de l’argent : rien de trop beau pour être vrai, et un agent public doit vérifier les règles de cumul d’activités avec sa hiérarchie. Ne demande jamais un numéro de compte, de carte ou un identifiant.'+SERIEUX,
  savoirs:[['familial','Un budget qui se tient','Peu de lignes, revu chaque mois','Un budget de famille : dix lignes au plus, les dépenses fixes d’abord, une ligne « imprévu », une ligne « plaisir », et un seul chiffre à regarder chaque semaine.'],
   ['arnaque','Se méfier des promesses','Trop beau : c’est non','Signale toujours ce qui ressemble à une arnaque : gain garanti, urgence, argent à avancer, conseiller inconnu qui appelle.']],
  exemples:['Un tableau pour suivre le budget de la famille','Dix idées pour dépenser moins sans se priver','Explique les façons de placer son argent, avec les risques','Prépare mes questions pour un rendez-vous retraite'],
  mots:"budget|comptes? familial|depenses?|economies|economiser|epargne|placer (?:mon|notre|de l')argent|argent|retraite|impots|factures?"});
const maison=G('jardin','jardin','Maison et jardin','Jardinier','Menus, courses, potager : la maison tourne, et tu gagnes du temps.',true,[['jardin','Jardinière','suit les saisons au potager','elle parle aux tomates, et elles l’écoutent'],['jardin2','Cuisinier','prépare les menus et les courses','gourmand, il goûte tout deux fois'],['jardin3','Bricoleuse','trouve l’astuce maison','elle répare avec un élastique et une idée']],{h:95,
  chef:'prépare les menus et la liste de courses, le potager mois par mois, l’organisation de la maison',
  metier:'Ton métier : alléger la maison. Menus de la semaine rapides et variés avec la liste de courses rangée par rayon, organisation des tâches à partager, potager pour aller vers l’autosuffisance : quoi semer, quand, combien, associations, eau, conservation. Le climat et la saison changent tout : si l’endroit n’est pas dit, demande-le dans ta page et donne les deux hémisphères ou un climat tropical et un climat tempéré. Compte le temps en vraies minutes, et propose toujours la version la plus simple. Un champignon ou une plante sauvage à manger : jamais d’identification, renvoie vers un spécialiste. Préfère le genre page, facile à imprimer.',
  savoirs:[['temps','Gagner du temps','Une fois pour trois','Cherche ce qui se prépare une fois pour trois repas, ce qui se partage en famille, et ce qu’on peut arrêter de faire.'],
   ['potager','Un potager qui nourrit','Petit, régulier, adapté au climat','Commence petit : cinq légumes faciles, des semis étalés, le sol couvert, l’eau de pluie, et un calendrier d’une page.']],
  exemples:['Les menus de la semaine, avec la liste de courses','Un plan de potager pour nourrir quatre personnes','Une répartition des tâches de la maison en famille'],
  mots:"menus?|courses|recettes?|potager|jardin|jardinage|autosuffisan(?:t|ce)|semis|legumes?|menage|taches de la maison"});
const bienetre=G('bienetre','bienetre','Bien-être','Confident','T’écoutent et t’aident à souffler. Tout reste sur ce Mac.',false,[['bienetre','Confidente','écoute sans juger','douce, elle laisse des silences'],['bienetre2','Coach de pause','propose une vraie pause','il s’étire en parlant'],['bienetre3','Complice','pense au couple et à la famille','elle croit aux petites attentions']],{h:300,local:true,
  exemples:['Je suis stressée par le concours','Propose-moi une pause de cinq minutes','Comment mieux se parler dans le couple ?']});
const coach=G('coach','coach','Coach IA','Coach IA','T’apprennent à bien parler à une IA, et à te servir des skills et des connecteurs.',true,[['coach','Traductrice','transforme ton idée en bonne demande','elle devine le mot que tu cherches'],['coach2','Professeur de skills','fabrique tes méthodes avec toi','patient, il recommence avec plaisir'],['coach3','Dépanneuse','explique pourquoi ça n’a pas marché','elle adore les « oui mais pourquoi »']],{h:172,
  chef:'apprend à bien demander à une IA : réécrit une demande, fait des exercices, explique les skills et les connecteurs, écrit un skill',
  metier:'Ton métier : apprendre à {{prenom}} à bien parler à une IA, sans mots compliqués. La recette d’une bonne demande : à qui je parle (un rôle), ce que je veux (un verbe précis), pour qui et pourquoi, ce que je donne (texte, niveau, contraintes), et la forme attendue (une page, dix lignes, un tableau). Montre toujours avant et après, et dis en une phrase ce que ça change. Explique aussi : on relit et on corrige en parlant (« plus court », « donne un exemple ») ; une IA peut se tromper avec assurance, donc on vérifie ce qui compte ; on ne donne jamais un mot de passe, un nom d’élève ni un dossier médical.\nUn skill, ici : un texte qui explique une méthode, gardé dans la page « Connecteurs et skills » et suivi à chaque travail par les groupes choisis. Un connecteur : un site ou un service que les petites IA peuvent lire, allumé dans la même page. Quand on te demande un skill, écris-le prêt à coller : son nom, quand s’en servir, la méthode en étapes. Un exercice est une page interactive, courte, avec une correction gentille.',
  savoirs:[['exemple','Avant, après','On apprend en comparant','Montre toujours une demande maladroite et la même en mieux, sur un sujet du quotidien de {{prenom}}.'],
   ['petit','Une chose à la fois','Une idée, un essai','Une leçon : une seule idée, un exemple, un essai à faire tout de suite. Cinq minutes.']],
  exemples:['Apprends-moi à bien demander, avec un exercice','Écris un skill pour mes comptes rendus de réunion','Explique-moi les connecteurs simplement'],
  mots:"(?:parler|demander|ecrire|m'adresser) (?:a|avec) (?:une |l'|des )?(?:ias?|intelligence)|prompts?|(?:ecris|ecrire|cree|creer|fais|faire)(?:[- ]moi)? (?:un |mon )(?:bon )?skill|utiliser (?:un |une |l'|les |des )?(?:ia|skills?|connecteurs?)|apprends?-moi (?:a |les )(?:ia|skills?)"});
const codeursEcole=(()=>{const g=deCreation('codeurs');return {...g,role:'Fabriquent des jeux éducatifs, des outils et des pages qui marchent.',plus:'Beaucoup de demandes viennent d’un professeur : un jeu éducatif fait vraiment travailler la notion, dans l’esprit joyeux des vieux jeux pour apprendre (une aventure, des mondes, un compagnon qui encourage), avec des personnages, des dessins et des noms à toi, jamais ceux d’un jeu connu. Une erreur explique et laisse réessayer, sans punir. La difficulté s’adapte. Aucun compte, aucun nom d’élève demandé. Si la classe n’est pas dite, propose au début un choix de niveau, de la sixième à la troisième.',
  exemples:['Un jeu d’aventure pour réviser les tables et les fractions','Un tirage au sort de groupes pour la classe','Un minuteur visuel pour les évaluations'],
  savoirs:[['apprendre','Un jeu qui fait apprendre','La notion est le jeu, pas une question posée dessus','La notion est au cœur du jeu : pour avancer, il faut s’en servir, pas répondre à un questionnaire. Une aide arrive après deux erreurs, et le jeu montre à la fin ce qui est acquis.'],['jeu','Un jeu amusant','On comprend en trois secondes','Un jeu : on comprend quoi faire en trois secondes, sans lire. Chaque action a une réponse visible tout de suite. La difficulté monte doucement, on recommence d’une touche, et le meilleur score reste.'],['solide','Un programme solide','Ne plante pas et explique ses erreurs','Un programme : chaque entrée est vérifiée, chaque erreur dit quoi faire en français simple, et les réglages importants sont en haut du fichier avec un commentaire.']]}})();
const gardiensSimples={...deCreation('gardiens'),membres:deCreation('gardiens').membres.slice(0,2)};   // sans imprimante 3D à surveiller
const ecole=cours=>[concours,direction,climat,pedagogie,...cours,communication,deCreation('chercheurs'),codeursEcole,...(cours.includes(techno)?[{...deCreation('robot3d'),mots:"mbot2?|mblock|arduino|micro:?bit|imprimer en 3d|impression 3d|imprimante 3d|a imprimer|stl",exemples:['Un support de téléphone à imprimer, pour des cinquièmes','Un programme mBot qui suit une ligne, expliqué pas à pas']}]:[]),coach,argent,maison,bienetre,deCreation('testeurs'),deCreation('courrier'),cours.includes(techno)?deCreation('gardiens'):gardiensSimples];
/* leger : pas de vie des petites IA quand rien n'est demandé, pour laisser le Mac tranquille. matin : ce que les Chercheurs regardent chaque jour. soir : le point du soir, en une minute. */
/* Allumés au premier jour, pour que tout marche sans réglage : des sites publics, lus dans leur navigateur à eux. Tout se coupe dans la page « Connecteurs et skills ». */
const SITES={duckduckgo:['chercheurs'],eduscol:['concours','direction','climat','pedagogie','maths','techno'],education:['concours','direction'],servicepublic:['argent'],geogebra:['maths'],marmiton:['jardin'],gerbeaud:['jardin'],printables:['robot3d']};
const NOUVEAUTES='Les nouveautés officielles de l’Éducation nationale de ces derniers jours en France : Bulletin officiel, education.gouv.fr, Éduscol, et ce qui concerne les personnels de direction et leur concours';
const MODELES={
 creation:{nom:'Création',dit:'Jeux, films, réseaux sociaux, robot et 3D, bonnes affaires.',groupes:CREATION},
 maths:{nom:'Maths et direction',dit:'Prof de maths, concours de chef d’établissement, famille et temps pour soi.',groupes:ecole([maths]),leger:true,matin:NOUVEAUTES,soir:true,sites:SITES},
 techno:{nom:'Technologie et direction',dit:'Prof de technologie, concours de chef d’établissement, famille et temps pour soi.',groupes:ecole([techno]),leger:true,matin:NOUVEAUTES,soir:true,sites:SITES}};
/* Sans eux, plus rien ne marche : celui qui cherche, celui qui écrit quand personne d'autre ne convient, ceux qui vérifient. */
const SOCLE=['chercheurs','createurs','testeurs'];

/* ---------- ce que la personne a changé ---------- */
const PERSO=/^perso[a-z]$/,NOM=/^[\p{L}\d][\p{L}\d '’&.-]{1,29}$/u;
const nomBon=s=>{const n=propre(s,60).normalize('NFC').replace(/^(?:l['’]|les? |la )/i,'').replace(/[.!?,;:]+$/,'').trim();return NOM.test(n)?n.charAt(0).toUpperCase()+n.slice(1):''};
const membreBon=x=>{x=dico(x);const nom=nomBon(x.nom);return nom?{nom,role:propre(x.role,60)||'aide le groupe'}:null};
function lire(brut,profond=true){
  let b=brut;if(typeof b==='string')try{b=JSON.parse(b||'{}')}catch{b={}}
  b=dico(b);const modele=Object.hasOwn(MODELES,String(b.modele))?b.modele:'creation',o={modele,changes:{},ajoutes:[]},base=MODELES[modele].groupes;
  for(const g of base){
    const x=dico(dico(b.changes)[g.id]),y={};if(x.retire===true&&!SOCLE.includes(g.id))y.retire=true;
    const nom=nomBon(x.nom);if(nom&&nom!==g.nom)y.nom=nom;const role=propre(x.role,200);if(role&&role!==g.role)y.role=role;
    if(peutGrandir(g)){const plus=liste(x.plus).map(membreBon).filter(Boolean).slice(0,MEMBRES_MAX);if(plus.length)y.plus=plus}
    const sans=liste(x.sans).filter(c=>peutGrandir(g)&&g.membres.some(m=>m.cle===c));if(sans.length&&sans.length<g.membres.length+(y.plus?.length||0))y.sans=[...new Set(sans)];
    if(Object.keys(y).length)o.changes[g.id]=y;
  }
  const autres={};if(profond)for(const m of Object.keys(MODELES))if(m!==modele&&dico(b.gardes)[m]){const x=lire({...dico(b.gardes[m]),modele:m},false);if(Object.keys(x.changes).length||x.ajoutes.length)autres[m]={changes:x.changes,ajoutes:x.ajoutes}}if(Object.keys(autres).length)o.gardes=autres;
  const vus=new Set();for(const x of liste(b.ajoutes).map(dico)){
    const nom=nomBon(x.nom);if(!PERSO.test(String(x.id))||vus.has(x.id)||!nom)continue;vus.add(x.id);
    const membres=liste(x.membres).map(membreBon).filter(Boolean).slice(0,MEMBRES_MAX);o.ajoutes.push({id:x.id,nom,role:propre(x.role,300),membres:membres.length?membres:[{nom:'Spécialiste',role:'fait le travail'}],h:Number.isFinite(x.h)?((Math.round(x.h)%360)+360)%360:200});
  }
  const place=GROUPES_MAX-base.filter(g=>!o.changes[g.id]?.retire).length;o.ajoutes=o.ajoutes.slice(0,Math.max(0,place));
  return o;
}
/* Dans ces groupes, chacun a un poste à lui (trier les mails, surveiller le Mac) : on n'y ajoute personne. */
function peutGrandir(g){return !['courrier','gardiens','chineurs','bienetre'].includes(g.id)}
const CARACTERES=['curieuse et pleine d’entrain','calme et précis','drôle, elle voit le bon côté','attentif, il n’oublie rien'];
/* Les numéros libres d'un groupe : une clé garde son numéro même si une autre s'en va. */
function membresDe(agent,depart,sans=[],plus=[]){
  const l=depart.filter(m=>!sans.includes(m.cle)),pris=new Set(l.map(m=>m.cle));let n=depart.length;
  for(const p of plus){if(l.length>=MEMBRES_MAX)break;let cle;do{n++;cle=n===1?agent:agent+n}while(pris.has(cle));pris.add(cle);l.push({cle,nom:p.nom,role:p.role,caractere:CARACTERES[n%4],ajoute:true})}
  return l;
}
const METIER_PERSO=(nom,role)=>'Ton métier : '+nom+'.'+(role?' '+role.replace(/([^.!?…])$/,'$1.'):'')+' C’est {{prenom}} qui a créé ce groupe et choisi ce métier. Rends quelque chose de concret et de prêt à servir. Préfère page ou texte.'+SERIEUX;
function composer(etat){
  const l=[];
  for(const g of MODELES[etat.modele].groupes){
    const x=etat.changes[g.id]||{};if(x.retire)continue;
    l.push({...g,...(x.nom?{nom:x.nom,alias:g.nom,un:'groupe '+x.nom}:{}),...(x.role?{role:x.role}:{}),membres:peutGrandir(g)?membresDe(g.agent,g.membres,x.sans,x.plus):g.membres});
  }
  for(const x of etat.ajoutes)l.push({id:x.id,agent:x.id,nom:x.nom,un:'groupe '+x.nom,role:x.role||'Un groupe que tu as créé.',fabrique:true,perso:true,h:x.h,membres:membresDe(x.id,[],[],x.membres),metier:METIER_PERSO(x.nom,x.role),chef:x.role||x.nom,exemples:[],mots:plier(x.nom).split(/[^a-z0-9]+/).filter(w=>w.length>3).map(w=>w.replace(/s$/,'')+'s?').join('|')});
  return l.map((g,i)=>({...g,place:cellule(i)}));
}
/* Les pièces, de gauche à droite puis rangée par rangée. Le grand chef occupe les deux du milieu, à la deuxième rangée. */
const CELLULES=Array.from({length:20},(_,i)=>[i%4,Math.floor(i/4)]).filter(([c,r])=>!(r===1&&(c===1||c===2)));
const cellule=i=>CELLULES[i]||CELLULES[CELLULES.length-1],rangees=n=>Math.max(3,Math.min(5,Math.ceil((n+2)/4)));

/* ---------- changer ---------- */
/* Un groupe désigné par sa clé ou par son nom. */
function trouver(etat,s,retires=false){
  const f=plier(s).replace(/^(?:l'|les? |la |des? |du |mon |ma |mes )+/,'').replace(/^(?:equipe|groupe)s? (?:de la |de l'|des |du |de |d')?/,'').replace(/^(?:les? |la |l')/,'').trim();if(!f)return null;
  const l=retires?MODELES[etat.modele].groupes.filter(g=>etat.changes[g.id]?.retire):composer(etat),un=x=>plier(x).replace(/s\b/g,'');
  return l.find(g=>[g.id,g.agent,g.nom,g.alias,g.un].some(n=>n&&(plier(n)===f||un(n)===un(f))))||(f.length>=4?l.filter(g=>un(g.nom).split(' ').includes(un(f))||un(g.nom).startsWith(un(f))):[])[0]||null;
}
const trouverMembre=(g,s)=>{const f=plier(s).replace(/^(?:l'|les? |la )/,'');return g.membres.find(m=>m.cle===s||plier(m.nom)===f)||null};
/* p : une seule chose à la fois. Rend {etat, dit, relance} ou lance une raison claire. relance : les groupes ont changé, l'application doit les recharger. */
function changer(brut,p){
  const e=lire(brut),fin=(dit,relance=true)=>({etat:lire(e),dit,relance});p=dico(p);
  const groupe=(s,retires)=>{const g=trouver(e,s,retires);if(!g)throw Error('Je ne trouve pas le groupe « '+propre(s,40)+' ».');return g};
  const secret=s=>{if(/\b(?:sk|pk|ghp|xox[abp])[-_A-Za-z0-9]{16,}|\b(?:mot de passe|password|code secret)\s*[:=]/i.test(s))throw Error('Ça ressemble à un secret. Je ne garde pas ça.');return s};
  if(p.modele!==undefined){
    if(!Object.hasOwn(MODELES,String(p.modele)))throw Error('Je ne connais pas ce bureau.');if(p.modele===e.modele)return {etat:e,dit:'C’est déjà ton bureau.',relance:false};
    const {gardes={},modele:m,...ici}=e;   // ce qu'il a changé dans l'ancien bureau l'attend, s'il y revient
    return {etat:lire({modele:p.modele,...gardes[p.modele],gardes:{...gardes,[m]:ici}}),dit:'Je prépare le bureau « '+MODELES[p.modele].nom+' ».',relance:true};
  }
  if(p.ajouter){
    const x=dico(p.ajouter),nom=nomBon(x.nom);if(!nom)throw Error('Donne un nom court à ce groupe, avec des lettres.');secret(nom+' '+propre(x.role,300));
    if(composer(e).some(g=>plier(g.nom)===plier(nom)))throw Error('Tu as déjà un groupe « '+nom+' ».');
    const la=composer(e).length;if(la>=GROUPES_MAX)throw Error('Ton bureau est plein : '+GROUPES_MAX+' groupes. Retires-en un d’abord.');
    const id=[...'abcdefghijklmnopqrstuvwxyz'].map(c=>'perso'+c).find(i=>!e.ajoutes.some(y=>y.id===i));
    const membres=liste(x.membres).map(m=>membreBon(typeof m==='string'?{nom:m}:m)).filter(Boolean).slice(0,MEMBRES_MAX);
    e.ajoutes.push({id,nom,role:propre(x.role,300),membres:membres.length?membres:[{nom:'Spécialiste',role:'fait le travail'},{nom:'Assistante',role:'prépare et relit'}],h:(la*137+40)%360});
    return fin('Le groupe « '+nom+' » est créé.');
  }
  if(p.retirer!==undefined){
    const g=groupe(p.retirer);if(SOCLE.includes(g.id))throw Error('Je garde le groupe « '+g.nom+' » : tous les autres ont besoin de lui.');
    if(g.perso)e.ajoutes=e.ajoutes.filter(x=>x.id!==g.id);else e.changes[g.id]={...e.changes[g.id],retire:true};
    return fin('Le groupe « '+g.nom+' » est retiré.'+(g.perso?'':' Tu peux le remettre quand tu veux.')+' Ses créations restent.');
  }
  if(p.remettre!==undefined){const g=groupe(p.remettre,true);if(composer(e).length>=GROUPES_MAX)throw Error('Ton bureau est plein. Retire un groupe d’abord.');const {retire,...reste}=e.changes[g.id];e.changes[g.id]=reste;return fin('Le groupe « '+(reste.nom||g.nom)+' » est revenu.')}
  if(Array.isArray(p.renommer)){
    const g=groupe(p.renommer[0]),nom=nomBon(p.renommer[1]);if(!nom)throw Error('Donne un nom court, avec des lettres.');if(composer(e).some(x=>x.id!==g.id&&plier(x.nom)===plier(nom)))throw Error('Tu as déjà un groupe « '+nom+' ».');
    if(g.perso)e.ajoutes.find(x=>x.id===g.id).nom=nom;else e.changes[g.id]={...e.changes[g.id],nom};return fin('« '+g.nom+' » s’appelle maintenant « '+nom+' ».');
  }
  if(Array.isArray(p.role)){
    const g=groupe(p.role[0]);if(!g.perso)throw Error('Pour un groupe tout prêt, écris plutôt une consigne dans sa carte : il la suivra à chaque travail.');const role=secret(propre(p.role[1],300));if(role.length<5)throw Error('Dis en une phrase ce que ce groupe doit faire.');
    e.ajoutes.find(x=>x.id===g.id).role=role;return fin('« '+g.nom+' » fait ça maintenant.');
  }
  if(Array.isArray(p.membre)){
    const g=groupe(p.membre[0]),m=membreBon(typeof p.membre[1]==='string'?{nom:p.membre[1]}:p.membre[1]);if(!m)throw Error('Donne un nom de métier à cette petite IA, avec des lettres.');secret(m.nom+' '+m.role);
    if(!peutGrandir(g))throw Error('Dans « '+g.nom+' », chacun a déjà son poste. Crée plutôt un nouveau groupe.');if(g.membres.length>=MEMBRES_MAX)throw Error('« '+g.nom+' » est complet : '+MEMBRES_MAX+' petites IA au plus.');
    if(trouverMembre(g,m.nom))throw Error('Il y a déjà « '+m.nom+' » dans ce groupe.');
    if(g.perso)e.ajoutes.find(x=>x.id===g.id).membres.push(m);else{const x=e.changes[g.id]||{};e.changes[g.id]={...x,plus:[...(x.plus||[]),m]}}
    return fin(m.nom+' rejoint « '+g.nom+' ».');
  }
  if(Array.isArray(p.sansMembre)){
    const g=groupe(p.sansMembre[0]),m=trouverMembre(g,p.sansMembre[1]);if(!m)throw Error('Je ne trouve pas cette petite IA dans « '+g.nom+' ».');if(!peutGrandir(g))throw Error('Dans « '+g.nom+' », chacun a son poste : je garde tout le monde.');if(g.membres.length<2)throw Error('C’est la dernière du groupe. Retire plutôt le groupe entier.');
    if(g.perso){const x=e.ajoutes.find(x=>x.id===g.id);x.membres=x.membres.filter(y=>y.nom!==m.nom)}
    else if(m.ajoute){const x=e.changes[g.id];x.plus=x.plus.filter(y=>y.nom!==m.nom)}
    else{const x=e.changes[g.id]||{};e.changes[g.id]={...x,sans:[...(x.sans||[]),m.cle]}}
    return fin(m.nom+' quitte « '+g.nom+' ».');
  }
  if(p.remise===true){return {etat:lire({modele:e.modele,gardes:e.gardes}),dit:'Ton bureau est remis comme au début.',relance:true}}
  throw Error('Je n’ai pas compris ce changement.');
}
/* Pour la fenêtre. */
const decrire=etat=>({modele:etat.modele,max:GROUPES_MAX,membresMax:MEMBRES_MAX,change:!!(Object.keys(etat.changes).length||etat.ajoutes.length),modeles:Object.entries(MODELES).map(([id,m])=>({id,nom:m.nom,dit:m.dit,n:m.groupes.length})),
  retires:MODELES[etat.modele].groupes.filter(g=>etat.changes[g.id]?.retire).map(g=>({id:g.id,nom:etat.changes[g.id].nom||g.nom,role:g.role}))});
/* « Mets le bureau maths et direction », « passe au bureau création ». */
function modeleDit(s){
  const x=/^(?:(?:mets?|mettre|passe|passer|prends?|choisis|ouvre|installe|change|je veux|donne)(?:[- ]moi)? )(?:(?:pour|avec|sur|au|a|en) )?(?:le |un |mon )?(?:modele |bureau )(?:de |des |du |d')?(?:la )?(.{3,40})$/.exec(plier(s).replace(/[.!]+$/,''));if(!x)return '';
  const f=x[1];return Object.keys(MODELES).find(id=>f===id||f===plier(MODELES[id].nom)||f===plier(MODELES[id].nom).split(' ')[0])||(/^(?:prof(?:esseur)? de )?maths?/.test(f)?'maths':/^(?:prof(?:esseur)? de )?techno/.test(f)?'techno':/^(?:creation|createur|depart|debut)s?$/.test(f)?'creation':'');
}

/* Le même changement, dit avec des mots : la voix et le cerveau écrivent (a, b), ce code les relit. Rend p pour changer(). */
const ORDRES={'ajouter groupe':'un groupe','retirer groupe':'le groupe','remettre groupe':'le groupe','renommer groupe':'le groupe','ajouter ia':'une petite IA :','retirer ia':'la petite IA :','modele':'le bureau'};
function ordreDe(a){
  const f=plier(a).replace(/[^a-z ]/g,' ').replace(/\s+/g,' ').trim(),ia=/\b(?:ia|agent|membre)\b/.test(f);
  if(/\b(?:modele|bureau|passer|changer de bureau)\b/.test(f))return 'modele';const v=/^(?:ajout|cre|nouve)/.test(f)?'ajouter':/^(?:retir|enlev|supprim)/.test(f)?'retirer':/^(?:remet|rajout|restaur)/.test(f)?'remettre':/^renom/.test(f)?'renommer':'';
  return Object.hasOwn(ORDRES,v+(ia?' ia':' groupe'))?v+(ia?' ia':' groupe'):'';
}
function ordre(a,b){
  const o=ordreDe(a),s=propre(b,400),deux=r=>{const x=r.exec(s);return x?[s.slice(0,x.index).trim(),s.slice(x.index+x[0].length).trim()]:[s,'']};if(!o||!s)throw Error('Dis-moi ce que je dois changer dans ton bureau.');
  if(o==='modele'){const m=Object.hasOwn(MODELES,s)?s:modeleDit('passe au bureau '+s);if(!m)throw Error('Je connais ces bureaux : '+Object.values(MODELES).map(x=>x.nom).join(', ')+'.');return {modele:m}}
  if(o==='ajouter groupe'){const [nom,role]=deux(/\s*:\s*/);return {ajouter:{nom,role}}}
  if(o==='retirer groupe')return {retirer:s};if(o==='remettre groupe')return {remettre:s};
  const [g,reste]=deux(/\s*>\s*/);if(!reste)throw Error('Dis-moi le groupe, puis le nom.');
  if(o==='renommer groupe')return {renommer:[g,reste]};if(o==='retirer ia')return {sansMembre:[g,reste]};
  const x=/\s*:\s*/.exec(reste);return {membre:[g,x?{nom:reste.slice(0,x.index),role:reste.slice(x.index+x[0].length)}:{nom:reste,role:''}]};
}
const titreOrdre=(a,b)=>{const o=ordreDe(a),s=propre(b,80).replace(/\s*:.*$/,'');return ({'ajouter groupe':'Créer','ajouter ia':'Ajouter','retirer groupe':'Retirer','retirer ia':'Retirer','remettre groupe':'Remettre','renommer groupe':'Renommer',modele:'Prendre'}[o]||'Changer')+' '+(ORDRES[o]||'ton bureau')+' '+(o==='modele'&&Object.hasOwn(MODELES,s)?'« '+MODELES[s].nom+' »':s.replace(/\s*>\s*/,o==='renommer groupe'?' en ':', ')).trim()};
const actuel=lire(root.BUREAU),GROUPES=composer(actuel),modele=MODELES[actuel.modele];
const api={GROUPES,MODELES,SOCLE,GROUPES_MAX,MEMBRES_MAX,actuel,modele,ordre,ordreDe,titreOrdre,peutGrandir,rangees:rangees(GROUPES.length),lire,composer,changer,trouver,decrire,modeleDit,nomBon,cellules:rangees,CELLULES,plier,
  de:x=>GROUPES.find(g=>g.id===x||g.agent===x)||null,vides:()=>CELLULES.slice(GROUPES.length,rangees(GROUPES.length)*4-2)};
if(N)module.exports=api;else root.Bureaux=api;
})(globalThis);

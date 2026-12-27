# JARVIS 2

JARVIS vit dans la barre des menus, en haut de l'écran. Tu dis « Jarvis », il répond « Je t'écoute », tu parles. La fenêtre sert seulement aux réglages : tu peux la fermer, il continue.

## Installer
1. Double-clique le zip pour l'ouvrir.
2. Ouvre l'app Terminal, tape `zsh` puis un espace, glisse le fichier `Installer.command` dans la fenêtre et appuie sur Entrée.
3. Accepte le micro et la reconnaissance vocale.
4. Si JARVIS dit que le français manque : Réglages Système → Clavier → Dictée, active-la en Français.
5. Pour qu'il écrive, clique et gère la musique : Réglages de JARVIS → Mac → « Ignorer les protections du système et des apps » → Autoriser. Ce réglage s'appelait « Accessibilité » avant macOS 27 : JARVIS affiche le bon nom pour ton Mac. **Attention** : macOS 27 a aussi un autre panneau nommé « Accessibilité » (pour les aides d'accessibilité). Ce n'est pas celui de JARVIS.

L'ancienne version part à la corbeille. Tes fichiers dans `~/JARVIS` ne bougent pas.

### Sur le Mac de quelqu'un d'autre
Chaque personne a son JARVIS, sur son Mac, avec son prénom, son cerveau et ses groupes. Rien n'est partagé entre les deux Mac.
1. Sur son Mac, va sur la page GitHub du projet : **Code**, puis **Download ZIP**. Ne copie pas ton dossier à toi.
2. Installe-le comme ci-dessus. JARVIS demande le prénom.
3. Réglages → **Cerveau** : elle choisit le sien. Dis aussi « installe le petit cerveau » (gratuit, 4 Go environ) : il sert aux petits travaux et aux confidences.
4. **Bureau** → **Mes groupes** : choisis « Maths et direction » ou « Technologie et direction », puis « Appliquer ».
5. Pour les codes reçus par mail : Réglages → **Regard** → « Regarder mon écran », et autorise « Enregistrement de l'écran ». Il faut aussi l'application **Mail** du Mac avec son compte dedans.

### Tes autorisations restent d'une installation à l'autre
macOS reconnaît une app par sa signature. Avant, la signature changeait à chaque installation, et macOS oubliait les autorisations. Maintenant, l'installateur crée une fois une signature à toi, « JARVIS Local », dans le Trousseau d'accès de ton Mac. Elle ne le quitte jamais (code : `Outils/signature.zsh`).
- **La toute première fois**, macOS peut te demander ton mot de passe pour « codesign » : choisis « Toujours autoriser ». Redonne ensuite une dernière fois « Ignorer les protections du système et des apps » (Accessibilité avant macOS 27), Enregistrement de l'écran et Accès complet au disque : l'installateur les remet à zéro, car l'ancienne signature ne vaut plus.
- **Ensuite**, l'installateur dit « Même signature qu'avant : tes autorisations sont gardées » et ne touche à rien.
- **Si la signature ne peut pas être créée**, JARVIS s'installe quand même, avec une signature anonyme, et l'installateur te prévient : macOS oubliera alors ses autorisations à chaque installation.
- **Son nom interne** est `local.jarvis.assistant`. Si un JARVIS plus ancien est déjà installé avec un autre nom interne, l'installateur garde l'ancien : sinon, macOS oublierait tes réglages et tes clés.
- **Pour l'effacer** : Trousseau d'accès → « JARVIS Local » → supprime-la. Tu devras alors redonner les autorisations une fois.

## Le premier démarrage
JARVIS dit bonjour et demande **« Comment tu t'appelles ? »**. Réponds à voix haute, ou écris ton prénom dans la fenêtre. Ensuite, il t'appelle comme ça.
- Il s'est trompé ? Dis « je m'appelle Max », ou change-le à la page Voix.
- Tu ne veux pas le dire ? Réponds « non » : il ne redemandera pas, et tout marche quand même. Il ne signe alors aucun mail.
- Ton prénom est lu par du code, sans cerveau. Il reste sur ton Mac, mais il fait partie de ce que JARVIS envoie au cerveau que tu choisis. Aucun prénom n'est écrit dans le programme.
- Il ne demande **que** ton prénom. Le reste se règle quand tu veux.

## Choisir son cerveau
| Cerveau | Prix | Place | Niveau |
|---|---|---|---|
| ChatGPT | ton abonnement ChatGPT, dans sa limite | 300 Mo environ, 0 si l'app ChatGPT est là | très bon |
| Clé Claude | payant à chaque demande | 0 Mo | le meilleur |
| Gemini | gratuit, quota par jour | 0 Mo | bon |
| Ollama | gratuit | 1,4 à 5 Go | simple |

**Gemini gratuit et la vie privée** : avec la version gratuite, Google se sert de ce qui est envoyé pour améliorer ses produits, et des personnes peuvent le relire. Google demande de ne rien y mettre de personnel ([ses conditions](https://ai.google.dev/gemini-api/terms)). Pas de nom d'élève, donc. Et si le Facteur lit tes mails, prends plutôt Ollama ou une clé Claude, ou coupe-le.

**Mon compte Claude** : ce choix n'apparaît plus sur une nouvelle installation. Il reste seulement sur un Mac où il servait déjà. Anthropic ne permet pas à une application partagée de proposer la connexion par abonnement ([règle officielle](https://code.claude.com/docs/en/legal-and-compliance)). Une nouvelle personne choisit donc ChatGPT, Ollama, Gemini ou une clé Claude. Dans la suite de cette page, ce qui demande « ton compte Claude » (Internet dans la conversation, relais vers ChatGPT) n'existe donc pas chez elle.

**ChatGPT comme cerveau** : Réglages → Cerveau → ChatGPT, puis « Me connecter ». JARVIS passe par Codex, le programme officiel d'OpenAI : tu te connectes dans ton navigateur, et JARVIS ne voit ni ton mot de passe ni ton jeton. Si l'application ChatGPT est déjà sur le Mac, il se sert du programme qu'elle contient. Ses outils sont coupés : il reçoit du texte et rend du texte. Le Chercheur garde son propre navigateur. La santé et les confidences restent avec Ollama.

## Rapidité
JARVIS exécute une commande simple 0,7 seconde après ta dernière parole. Pour une question, Claude est gardé prêt et JARVIS commence à parler dès la première phrase. Pour aller encore plus vite : Réglages → Écoute → Silence avant de répondre, et Réglages → Cerveau → Puissance « Économe ».

## La voix
L'installateur ajoute une voix créée par une IA, Supertonic 3 : environ 140 Mo à télécharger, une seule fois, et 180 Mo sur le Mac. Elle est calculée sur ton Mac, sans Internet. JARVIS prend une voix de femme. Réglages → Voix en propose dix : cinq de femme, cinq d'homme.

Moteur : sherpa-onnx (licence Apache 2.0). Voix : Supertonic 3 de Supertone (licence OpenRAIL-M, qui interdit entre autres de se faire passer pour quelqu'un).

## La fenêtre
Elle suit les règles de dessin d'Apple.
- **Clair ou sombre** : comme ton Mac. Si ton Mac change le soir, JARVIS change avec lui.
- **Le verre** est réservé à ce qui flotte : la barre de gauche, les onglets, la barre où tu écris. Le reste est sur des cartes simples, pour bien lire.
- **Le ciel du bureau** suit l'heure : matin, jour, soir, nuit avec des étoiles.
- **La page Bureau a quatre onglets** : « En direct », « Créations », « Mes groupes » et « Réglages » (Leboncoin, iPhone, santé, équipe).
- **La page Apprendre** montre comment bien demander à une IA, avec des exemples et un endroit pour s'entraîner.
- Dans la carte d'un groupe, tu vois le **portrait** de chaque petite IA, avec son look.
- Si tu actives « Réduire la transparence », « Augmenter le contraste » ou « Réduire les animations » sur ton Mac, JARVIS en tient compte.

## Notifications et applications
« Lis mes dernières notifications » marche depuis n'importe où : il ouvre le Centre de notifications une seconde, lit les cinq dernières, puis le referme. Rien n'est envoyé au cerveau. « Ferme toutes les applications » ferme tout, sauf le Finder et JARVIS ; « … sauf Chrome » en garde une. Un travail non enregistré n'est jamais perdu : l'application te demande avant.

## Une vraie conversation
Après chaque réponse, il réécoute dix secondes : enchaîne sans redire « Jarvis ». Il garde jusqu'à 120 échanges, en entier. À partir de 80, les 40 plus anciens deviennent un court résumé, écrit par Claude en arrière-plan. Donc « et lui ? » ou « ferme ça » marchent, même après un redémarrage ou une mise à jour. « Oublie tout » efface tout. Le fichier est `~/Library/Application Support/JARVIS/memoire.json`. Les phrases qui parlent de mots de passe ou de carte bancaire n'y sont pas écrites. Pour l'ancien fonctionnement : Réglages → Voix → Continuer la conversation.

### Sa façon de parler et de réfléchir
- **La réponse d'abord**, une phrase pour une petite demande, trois à six quand le sujet le mérite. Elle donne son avis, te contredit quand il faut, et dit quand elle ne sait pas.
- **« Non, c'est pas ça »** : elle annule, puis cherche ce que tu voulais. « Non » tout court annule seulement.
- **Elle dit ce qui s'est vraiment passé** (« Son coupé. », « Minuteur lancé : 5 minutes. ») au lieu de « C'est fait. ». Les commandes simples ne passent pas par l'IA et restent immédiates.
- **« T'es qui ? »** : elle dit quel cerveau répond vraiment. ChatGPT reçoit la même façon de parler que Claude.
- **Vraies questions** (pourquoi, comment, ton avis…) : Réglages, Cerveau, choisis Sonnet ou Opus. Opus creuse un peu plus, mais parle plus longtemps et use ton abonnement environ deux fois plus vite sur ces questions. Il ne sert que si Puissance est sur Maximum.

### Internet dans la conversation
Pour une date, un prix, la météo ou une actualité, elle cherche sur Internet et te répond, en dix secondes environ. Il faut ton compte Claude : ChatGPT n'a pas Internet dans JARVIS, et elle le dit.
- **Une page web ne peut rien déclencher.** Le cerveau qui lit Internet n'a aucune action, et JARVIS ne lit que sa phrase.
- Pendant les dix minutes qui suivent, si l'IA veut agir d'elle-même, elle te demande « oui » avant, et elle ne note rien toute seule.
- Seule la question part, jamais tes notes ni la conversation. Si elle contient un mot privé, elle est remplacée par ta phrase à toi. Un mot de passe ne part jamais.

### Ce qu'il sait de toi
- **Des notes** : « Retiens que ma sœur s'appelle Léa » reste pour de bon. Il en garde jusqu'à 150, de 200 lettres chacune. Il peut aussi en ajouter tout seul quand tu parles de toi.
- **Une info plus récente remplace l'ancienne.** Chaque note a un petit mot-clé : « son robot s'appelle Bolt » remplace « son robot s'appelle Pixel » au lieu de s'empiler. Deux infos de sujets différents restent toutes les deux.
- **Toutes les notes ne partent pas à chaque demande.** Si elles tiennent dans 3 000 lettres, tout part. Sinon, partent celles qui parlent de ta question, puis les plus récentes. **Rien n'est effacé du fichier** : les autres sont seulement laissées de côté pour cette demande.
- **Ta santé, ton sommeil et tes secrets n'entrent jamais dans une note** : ni quand tu dis « retiens que… », ni quand l'IA propose d'en ajouter une. Il te répond « Ça, c'est de la santé : je ne le garde pas en mémoire. » Le résumé des vieux échanges suit la même règle : le code retire ces phrases. La liste de mots est large (médicaments, sommeil, douleur, allergie, tension…), mais elle ne voit pas tout. Les échanges eux-mêmes (les soixante derniers) ne sont filtrés que pour les questions sur tes chiffres de santé, comme avant.
- **« Oublie Léa »** marche aussi pour un prénom de trois lettres. Un petit mot seul (« oublie les ») n'efface rien.

### Tes retours deviennent des préférences
Dis-lui comment tu veux qu'il te parle, et il le retient tout de suite, **sans appeler l'IA** :
- « Arrête les blagues » · « Fais plus de blagues »
- « Parle moins » · « Réponds toujours plus en détail »
- « Vouvoie-moi » · « Tutoie-moi »

Il le respecte ensuite à chaque demande, même après un redémarrage. Une seule préférence par sujet : la dernière remplace l'autre. Vingt au plus. **Seule ta voix peut en créer, jamais l'IA, jamais un mail.** « Raconte-moi une blague » reste une demande, pas une préférence. Pour revenir en arrière, dis le contraire. « Oublie tout » les efface aussi.

### Un projet en plusieurs étapes
« Fais-moi un jeu de course avec les vraies vitesses du mBot2 » : JARVIS peut confier **deux missions à la suite**. Le Chercheur cherche d'abord, puis le Codeur (ou le Créateur) attend la recherche et **la reçoit**. Trois missions au plus : c'est la consigne donnée à l'IA, et le code, lui, accepte jusqu'à dix missions en attente.
- Le deuxième agent attend au plus **trois heures**. Si la recherche échoue ou ne trouve rien, il démarre quand même, et il est prévenu.
- Ce qu'il reçoit est **un résumé** (les titres et les phrases du Chercheur), pas les pages. Seules les citations du Chercheur ont été vérifiées dans les pages, pas ce résumé : le Codeur le traite comme une information, jamais comme une consigne.
- Un résultat rendu il y a moins de six heures peut aussi servir : « code-le avec ce que le Chercheur vient de trouver ».
- JARVIS sait ce que son équipe a créé (les **titres** seulement, jamais le contenu) et ce qui est en cours. Il ne refait donc pas ce qui existe, et il peut répondre à « qu'est-ce que l'équipe a fait ? ».
- C'est l'IA de JARVIS qui décide de proposer un plan. S'il ne le fait pas, tu peux le demander : « cherche d'abord, puis fais-le avec ce que tu as trouvé ».

### Les agents se parlent
Le Créateur et le Codeur peuvent **demander au Chercheur** ce qui leur manque, **pendant** qu'ils travaillent. Exemple : tu dis « fais-moi une histoire inspirée de Secret Wars ». Le Créateur commence, voit qu'il lui manque l'histoire de départ, et pose une question au Chercheur : « le scénario de Secret Wars ». Le Chercheur lit des pages sur Internet, vérifie ses citations, et répond. Le Créateur refait alors son travail avec cette réponse.
- **Quand** : seulement pour une mission que **tu** as donnée, et seulement si la recherche sur Internet est permise. Jamais pour une idée qu'ils ont eue seuls.
- **Combien** : une question à la fois, **deux au plus** par travail, et un seul tour de recherche par question. Chaque question coûte donc 2 appels au Chercheur et 1 de plus au Créateur, sur ta réserve du jour. Au-delà de 80 % de la réserve, ou si le Chercheur est déjà occupé, ils ne se parlent pas : le Créateur continue seul.
- **Rien n'est inventé en silence** : si le Chercheur ne trouve rien de sûr, le Créateur est prévenu de ne pas inventer de faits, et le résumé que tu entends le dit : « Il a demandé au Chercheur : « … », qui n'a pas pu répondre : ce qui manquait est imaginé. »
- **Ta vie privée** : la question part sur Internet, donc du code de JARVIS la contrôle. Si elle contient un mot que JARVIS connaît de toi (ton robot, ta ville, un prénom…) et que **tu** n'as pas dit dans ta demande, elle est jetée, et le Chercheur cherche avec **tes propres mots**. Les liens sont retirés. C'est volontairement strict : une question qui parle de « mBot2 » alors que ta demande n'en parle pas sera remplacée par ta demande.
- **Tu peux le suivre** : dans « Équipe », le journal du Créateur dit « Je demande au Chercheur : … », celui du Chercheur dit « Le Créateur me demande : … » puis « J'ai répondu au Créateur ». Pendant l'échange, JARVIS sait dire « le Créateur attend la réponse du Chercheur » si tu demandes « tu faisais quoi ? ». Le rapport du Chercheur est gardé comme une création : tu peux le relire avec ses sources.
- **À ne pas confondre** avec « cherche d'abord, puis code avec ça » : là, JARVIS organise tout au départ, et le Codeur reçoit la recherche sans avoir à demander. Les deux marchent.

**Les limites, honnêtement** :
- **Le Chercheur ne copie pas de scénario.** Il lit des pages, en tire des points avec des citations courtes vérifiées, et dit les sources. Il ne rend ni un script complet ni un livre. Pour un film pas encore sorti, il n'existe peut-être **aucun scénario public** : le Chercheur dira alors « rien de sûr », et c'est le Créateur qui invente, en le disant.
- **Le Créateur fait une œuvre originale.** Il évite les vrais noms de marques et de personnages protégés dans ses dessins (règle de l'équipe). « Refaire tout un film » est trop grand pour un seul travail : dans Blender, on obtient un petit film de 15 à 60 secondes, style figurines (voir « Le studio Blender »).
- Dans un projet, une IA peut aussi poser une question à celle qui a fait le fichier dont elle se sert. Cette question reste dans l'équipe : elle ne va pas sur Internet.

## Il attend la fin de ta phrase
Il regarde tes derniers mots. Après « et je voudrais que… » ou « euh », il patiente cinq secondes ; après « attends » ou « j'ai oublié », douze. Une phrase finie part après 1,8 seconde, une commande simple après 0,9 (réglage : Écoute → Patience quand tu parles). Si tu reprends pendant qu'il réfléchit, il recolle les deux morceaux. Et si le cerveau trouve ta phrase coupée, il se tait et attend la suite.

## Fond d'écran et réglages
« Change mon fond d'écran », « mets un fond d'écran de voiture », « remets l'ancien fond d'écran ». Les photos viennent de Wikimedia Commons. Il peut aussi agir dans Réglages Système, sauf dans les pages qui protègent le Mac (confidentialité, mots de passe, réseau, comptes).

## Le bureau des petites IA
« Montre-moi l'équipe » ouvre le bureau : un petit étage en pixels, vu de biais, où travaillent **30 petites IA** et leur **grand chef**, JARVIS. Le travail et les paroles sont vrais : une IA tape à son bureau seulement si elle travaille, et les bulles montrent leurs vraies phrases.

**Leur corps est à elles.** Où aller, comment (marcher, courir, flâner), pour faire quoi et combien de temps : chacune le décide elle-même, avec son petit cerveau (Ollama). Elle peut rester à son bureau, aller au jardin, faire du sport, ou aller voir une autre. Le programme trace seulement le chemin, pour ne pas traverser les murs. Son choix et sa raison sont écrits dans sa fiche.
- Elles décident seulement quand tu regardes le bureau : quatre à la fois, toutes les quinze secondes environ. À l'ouverture, compte deux minutes pour que tout le monde ait choisi.
- Beaucoup choisissent de rester à leur bureau. C'est leur choix, on ne les force pas.
- Si une mission arrive, elle rentre travailler, puis elle reprend ce qu'elle voulait faire.
- Sans Ollama, sur batterie ou sans « Temps libre », elles restent à leur bureau.

Clique sur l'une d'elles, ou sur un groupe, pour voir ce qu'elle fait.

**Les 10 groupes, trois IA chacun** : Chercheurs, Créateurs, Réseaux sociaux, Codeurs, Vidéastes, Testeurs, Robot et 3D, Courrier et agenda, Chineurs, Gardiens du Mac.

**Le grand jardin** : devant les bureaux, il est presque aussi grand qu'eux. En haut, le calme : banc, transats, étang, machine à café, radio. En bas : la piste, le sport, le ping-pong et un pré. Les trente petites IA peuvent y être en même temps. Pour les voir plus grandes, agrandis la fenêtre.

**Le coin sport** : il y a une vraie piste de course (six places), des haltères, un tapis et une corde à sauter. Elles y vont si elles en ont envie. Si tu en vois deux tourner en rond, elles font des tours de piste : c'est leur choix, pas une panne.

### Trois bureaux tout prêts
**Bureau** → **Mes groupes**, ou « Jarvis, mets le bureau maths et direction ».
| Bureau | Pour qui | Groupes |
|---|---|---|
| Création | jeux, films, réseaux sociaux, robot, bonnes affaires | 10 |
| Maths et direction | prof de maths, concours de chef d'établissement, famille | 15 |
| Technologie et direction | prof de technologie, concours de chef d'établissement, famille | 16 |

Les deux derniers ont : Concours, Direction d'établissement, Climat scolaire (pHARe, EVARS, alliance éducative), Pédagogie, les cours de la matière, Communication, Chercheurs, Codeurs, Coach IA, Famille et argent, Maison et jardin, Bien-être, Testeurs, Courrier et agenda, Gardiens. Celui de technologie a aussi Robot et 3D.
- **Ils sont légers** : pas de temps libre, et rien n'est fabriqué sans qu'on le demande.
- **Toutes seules, toutes les cinq minutes environ** : elles trient les nouveaux mails et rangent les téléchargements de plus d'un jour. « Annule le rangement » remet tout ce qui a été rangé tout seul depuis vingt-quatre heures, et elles n'y touchent plus.
- **Une fois par jour** : les nouvelles officielles de l'Éducation nationale, avec leurs sources.
- **Ce qu'elles ne font pas** : elles n'affirment pas un texte officiel de mémoire (elles cherchent, ou écrivent « à vérifier »), ne gardent aucun nom d'élève, et ne disent pas où placer ton argent. Elles expliquent, puis renvoient vers un vrai conseiller.
- Chaque bureau a sa mémoire à lui. Tu changes, puis tu reviens : tout est là.

### Ajouter ou changer un groupe
**À la voix** : « ajoute un groupe Cuisine qui fait les menus », « ajoute une petite IA Relecteur dans le groupe Codeurs », « renomme le groupe Cuisine en Repas », « retire le groupe Maison et jardin ». JARVIS redémarre tout seul, dès que l'équipe a fini son travail.

**À la souris** : Bureau → Mes groupes → « Nouveau groupe ». Fais tous tes changements, puis « Appliquer ».
- Dix-huit groupes au plus, quatre petites IA par groupe au plus.
- Un groupe tout prêt que tu retires peut revenir. Ses créations restent.
- Chercheurs, Testeurs et Communication (ou Créateurs) restent toujours : les autres ont besoin d'eux.
- « Tout remettre comme au début » efface tes changements de groupes.

### « Cherche ça », sans rien ouvrir
Tu écris un texte, et tu dis « Jarvis, cherche les dates du brevet ». **Rien ne s'ouvre à l'écran.** Le Chercheur regarde dans son navigateur à lui, et JARVIS te donne la réponse à voix haute. « Montre-moi » ouvre la page complète.
Pour ouvrir un site devant toi, dis « ouvre » ou « va sur » : « va sur Éduscol ».

### Leur navigateur, leurs moteurs et leurs comptes
Les petites IA ont **leur propre navigateur**, dans JARVIS. Il est séparé de Safari et de Chrome : il ne voit ni tes onglets, ni tes comptes, ni ton historique.
- **Les moteurs du Chercheur** : page **Connecteurs et skills** → Chercheurs. Allume Google, Perplexity, DuckDuckGo, Qwant, Ecosia ou Wikipédia, quatre au plus. Il les interroge ensemble.
- **Les autres sites** : une vingtaine sont prêts, pour chaque équipe (YouTube, TikTok, Instagram, modèles Canva, Vinted, Éduscol, GeoGebra…).
- **Le tien** : « Créer le mien » → « Un site ». Cherche le mot « essai » sur ce site, puis colle l'adresse de la page.
- **Leurs comptes** : tu peux leur donner un compte TikTok, Instagram, Facebook ou Google **à elles**. La fenêtre s'ouvre, et c'est toi qui tapes le mot de passe : JARVIS ne le voit pas. « Oublier » l'efface.
- Il **lit** seulement : il ne clique sur rien, n'écrit rien, ne publie rien.
- **Les limites** : un site peut demander si tu es humain, ou une réponse sur les cookies. JARVIS ne contourne pas ça : il te le dit, tu ouvres leur navigateur et tu réponds toi-même. Google refuse parfois qu'on se connecte dans ce genre de fenêtre.

### S'entraîner à l'oral, le point du soir, une confidence
- **Oral blanc** : « fais-moi passer un oral blanc », ou « … sur le climat scolaire ». Le jury pose une question, écoute, corrige, puis continue. Pendant l'oral, JARVIS te laisse réfléchir quarante-cinq secondes et parler quatre minutes. « Fin de l'oral » donne le bilan. Tout ce que tu dis pendant l'oral est une réponse, jamais un ordre. Il ne donne pas de note.
- **Point du soir** : « mon point du soir ». Ce qui est fait, ce qui t'attend demain, et une idée de pause si la journée est pleine. Dans les bureaux légers, il vient tout seul une fois, entre 18 h 30 et 21 h 30, si tu es devant le Mac (Bureau → Réglages pour le couper).
- **Une confidence** (« je suis stressée en ce moment ») reste sur ce Mac : seul Ollama l'entend, et rien n'est gardé. Sans Ollama, JARVIS le dit, et rien ne part ailleurs. Ce n'est ni un médecin, ni un psychologue. Pour les mots les plus graves, il donne tout de suite les vrais numéros : 31 14, 17, 114, 39 19.

### « Mieux dire »
Écris ta demande en vrac dans le Bureau, puis clique sur « Mieux dire ». JARVIS la réécrit comme il faut et t'explique ce qui a changé. Rien n'est lancé : tu relis, tu changes, tu décides. C'est mieux avec Claude ou Gemini : le petit modèle du Mac se trompe parfois sur ce que tu voulais dire.

### Les réglages de chaque équipe
Dans « Bureau », clique sur une équipe. Sous ses trois IA, tu trouves :
1. **Comment les trois travaillent.**
   - **Ensemble** : celle qui a le travail demande d'abord leur avis aux deux autres. Elles donnent chacune deux ou trois idées, puis une seule fabrique, avec ces idées. Ça coûte deux petites tâches de plus.
   - **Séparément** : chacune travaille seule. Les trois peuvent faire trois choses différentes en même temps.
   - **À leur choix** : celle qui reçoit le travail décide, avec Ollama (gratuit). Sans Ollama, elle travaille seule.
   - Au départ : Réseaux sociaux « Ensemble », Testeurs « Séparément », les autres « À leur choix ».
2. **Connecteurs** : ce que l'équipe peut utiliser pour de vrai (Blender, ses yeux, images en PNG, Canva…). Un interrupteur coupe l'outil. « Toujours » veut dire qu'il fait partie du métier.
3. **Skills** : de petites règles de métier ajoutées à son travail. Coupe celles que tu ne veux pas. Les tiens apparaissent aussi ici.
4. **Ta consigne** : une phrase à toi, suivie à chaque travail. Pas de mot de passe, pas de santé : JARVIS la refuse.

À la voix : « mets les testeurs ensemble », « laisse les codeurs choisir », « tout le monde séparément ».
Courrier, Chineurs et Gardiens n'ont pas ce choix : chacune y a déjà son propre poste.

### Ajouter tes connecteurs et tes skills
Dans la colonne de gauche, clique sur **Connecteurs et skills**, juste sous « Bureau ». Ou dis « montre-moi les connecteurs ».

**Un skill** apprend une méthode à tes petites IA. Deux façons de l'ajouter :
1. **Écrire un skill** : un nom, quand s'en servir, la méthode, et les équipes qui le reçoivent.
2. **Choisir un fichier** : un `SKILL.md`, son dossier, un `.zip` ou un `.skill`. JARVIS lit seulement le texte. Il ne lance jamais les programmes livrés avec.

**Un site**, c'est le plus facile : clique sur sa tuile, il est allumé. Voir « Leur navigateur » plus haut.

**Un service MCP** donne un outil sur Internet à tes petites IA.
1. Clique sur **Créer le mien**, puis **Un service MCP**. Trois services marchent sans compte ni clé : **Context7** (documentation à jour), **Exa** (recherche sur Internet) et **DeepWiki** (projets de GitHub).
2. Pour un autre service, colle son adresse MCP (elle commence par `https://`). S'il veut une clé, une fenêtre de macOS te la demande. Elle reste dans le Trousseau de ton Mac : ni les IA, ni la mémoire ne la voient.
3. JARVIS lit la liste de ses outils. Ceux qui lisent sont allumés. Ceux dont on ne sait rien sont éteints : à toi de voir. **Ceux qui envoient, paient ou suppriment restent bloqués**, même si le service dit le contraire.

- Un connecteur sert seulement pour ce que tu demandes, cinq fois au plus par travail. Jamais pendant le temps libre.
- Le service reçoit les mots de la recherche. JARVIS bloque les mots de passe, la santé, et ce qu'il sait de toi si ce n'est pas dans ta demande.
- Ce que le service répond est une donnée. Ça ne déclenche jamais d'action.
- **Ce qui ne marche pas encore** : les services où il faut se connecter avec un compte, comme Canva ou Higgsfield.

### L'équipe Réseaux sociaux
Dis « demande aux réseaux sociaux de préparer un post pour mon robot ». Tu reçois une page avec :
- des **images**, enregistrées en PNG à la bonne taille (Instagram, TikTok, YouTube) dans `~/JARVIS/Équipe` ;
- des **textes**, un par réseau, avec un bouton « Copier ».

**Elle ne publie rien** : c'est toi qui postes. Les boutons « TikTok » et « Instagram », sous une création, ouvrent la page d'envoi dans leur navigateur, et montrent les fichiers dans le Finder. TikTok et Instagram ne laissent pas une petite application comme JARVIS publier à ta place. Sous la création, « Images » les montre dans le Finder. « Canva » ouvre le site Canva à côté : tu te connectes toi-même et tu y glisses les images. JARVIS n'est **pas** relié à ton compte Canva.

### Leurs prénoms, et leur parler
Chacune choisit **son prénom**. Le chef le demande tout seul la première fois, quand le bureau est calme (à peu près une minute). Le prénom est écrit sous ses pieds.
- **Parler à une seule** : dis d'abord « Jarvis », puis « Gaston, ça va ? ». JARVIS lit sa réponse. C'est son caractère et son petit cerveau qui répondent.
- **Lui donner un travail** : « Gaston, fais-moi un jeu de voiture ». C'est elle qui le fait, si son groupe fabrique des choses. Les testeurs vérifient, comme d'habitude.
- **Changer** : « demande à tout le monde de choisir un prénom ». Chacune peut garder le sien.
- JARVIS refuse les doublons, deux prénoms trop proches (Olympe et Olympie), et les prénoms qu'il trouve dans ses notes sur toi. Mais il ne lit pas tes contacts : si l'une d'elles porte le prénom d'un ami, dis « envoie un message à Max » pour l'ami. Et rien ne part sans ton « oui ».

### Poser une question à tout le monde
« Demande à toutes les IA si elles s'ennuient », « qui s'ennuie au bureau ? », « demande aux robots ce qu'ils aiment ». Tu peux aussi l'écrire dans la case du bureau.
1. Le grand chef passe voir les trente, une par une. Tu les vois répondre. Compte 20 secondes à une minute.
2. JARVIS te dit le résultat : combien de oui, de non, et deux réponses.
3. Toutes les réponses restent écrites sous le bureau, dans « La question du grand chef ».

Celles qui travaillent pour toi ne sont pas dérangées. Une question sur ta santé ou un mot de passe n'est pas posée. Tout se passe avec Ollama, sur ton Mac.

### Lancer un projet
Écris-le dans la case du bureau, ou dis « lance le projet : un film Secret Wars dans Blender », « demande au grand chef de faire un quiz sur l'espace ».
1. **Le chef fait un plan** : six étapes au plus, dix pour un très gros projet. Il donne chaque étape au bon groupe.
2. **Il choisit le cerveau de chacun** selon la difficulté : Opus 5.6 (très difficile), Sonnet 5.6 (courant), Haiku 5.5 (simple), Ollama (petites choses, sur ton Mac), ChatGPT (un autre regard).
3. **Les étapes avancent**, plusieurs en même temps si elles ne s'attendent pas. Le fichier fini passe à la suivante, en entier. Une IA peut poser une question à celle qui a fait le fichier.
4. **Les testeurs vérifient tout avant toi**, avec un autre cerveau que celui de l'auteur. Un problème ? L'auteur corrige, deux fois au plus. S'il en reste un, JARVIS te le dit.
5. **Le chef regarde le résultat**, puis te l'annonce.

- **Plusieurs projets à la fois** : quatre au plus, et **quatre IA au travail en même temps**. Pour un **gros projet**, le chef peut en autoriser **huit : quatre avec Claude et quatre avec ChatGPT** (il faut donc que ChatGPT soit réglé). Le bureau l'écrit en haut.
- « Où en sont les projets ? », « arrête le projet Secret Wars ». Le bouton Arrêter fait pareil. Rien n'est effacé.
- **Une mission simple** marche comme avant : « demande au codeur de faire un jeu de voiture ». Le travail va au groupe que **tu nommes**, même si un autre groupe a fait le fichier de départ. « Montre-moi » ouvre le résultat. Les fichiers vont dans `~/JARVIS/Équipe`.
- **Un projet coûte plus cher** qu'une mission : compte 10 à 20 tâches, et un très gros projet peut prendre presque toute ta réserve du jour.

### Leurs yeux
Quand une IA fait une **page** (un jeu, une appli, une histoire illustrée), JARVIS l'ouvre dans une fenêtre cachée, la prend en photo, et montre les photos aux IA : au testeur, à l'auteur pour qu'il corrige, et au grand chef à la fin d'un projet.
- Jusqu'à quatre photos : au début, deux secondes après, plus bas si la page est longue, et après un clic sur le bouton principal.
- Une page qui plante ou qui tourne en rond est rendue à son auteur avec la vraie erreur.
- **La fenêtre est fermée** : pas d'Internet, pas de micro, pas de son, aucun accès à tes fichiers. Ce n'est **jamais ton écran**. Les photos restent en mémoire et sont oubliées juste après.
- Elles partent vers le cerveau qui regarde (Claude, ChatGPT ou Gemini). Ollama n'a pas d'yeux : s'il n'y a que lui, JARVIS te dit que personne n'a vu la page.
- **Les Vidéastes** voient les photos de leur film, si Blender est installé (juste en dessous). Sinon, leur script est seulement relu, et JARVIS le dit.
- Les programmes Python avec une fenêtre ne sont pas photographiés.
- **Une vraie panne réparée** : avant, l'application refusait les pages de plus de 1500 lettres. Presque aucune page n'était donc regardée. JARVIS le disait dans le résumé (« n'a pu voir »). Maintenant, elles passent.

### Le studio Blender
Dis « lance le projet : un petit film dans Blender sur… ». Les Vidéastes connaissent deux styles :
- **Figurines**, pour une histoire : des personnages qui marchent, volent et se battent, des villes, des portails, des explosions, des titres.
- **Image de cinéma**, pour ce qui doit avoir l'air vrai : peinture de voiture, chrome, verre, néons, planète avec ses nuages, flou d'appareil photo, éclairage de studio. Dis « une vidéo réaliste d'une voiture dans l'espace, pour TikTok ».

1. Le Vidéaste écrit la scène. JARVIS la **construit pour de vrai** dans Blender, sans ouvrir de fenêtre.
2. Il la prend en photo à plusieurs moments. Le Vidéaste et les testeurs regardent, et corrigent : image noire, personnage coupé, plan vide.
3. Quand c'est bon, il **tourne le film**. Compte 3 à 7 minutes de calcul, jusqu'à 13 pour une image de cinéma. Le bureau montre « image 120 sur 384 ». Le Mac reste utilisable.
4. « Montre-moi » lance la **vidéo** (.mp4). La **scène** (.blend) est rangée à côté, dans `~/JARVIS/Équipe` : tu peux l'ouvrir dans Blender et la changer.

- **15 à 60 secondes, sans le son.** Une bande-annonce courte peut durer moins.
- **Debout pour TikTok, Reels et Shorts**, couché pour YouTube, ou carré : dis-le dans ta demande.
- **Tes modèles 3D** : pose une voiture, un vaisseau ou un décor dans le dossier « Modèles 3D » (bouton en bas de la page « Connecteurs et skills »). Formats : .glb, .gltf, .blend, .fbx, .obj, .stl, .ply, .usdz. C'est ce qui change le plus une image : un vrai modèle sera toujours plus beau qu'une voiture fabriquée avec des formes. Regarde sa licence si tu publies le film.
- Un modèle .blend fait pour le moteur « Cycles » peut perdre un effet spécial : JARVIS utilise le moteur rapide de Blender.
- JARVIS mesure la vitesse de ton Mac et choisit la plus belle image qui tient dans le temps.
- **Deux bulles fermées.** Le script de l'IA tourne dans la première : pas d'Internet, pas d'accès à tes fichiers, aucun autre programme. La carte graphique n'est ouverte que dans la deuxième, où aucun script d'IA ne tourne. Ton Blender à toi et ses réglages ne sont pas touchés.
- « Arrête le projet » arrête aussi le tournage.
- Pour une vidéo avec de vraies personnes, demande au Vidéaste un **plan de tournage** : quoi filmer, seconde par seconde, avec une consigne prête à copier dans une IA qui fabrique des vidéos.

### Le compteur
Sous le bureau : ce qui est déjà utilisé de **Claude** et de **ChatGPT**, sur cinq heures et sur la semaine, et l'heure où ça repart. Ce sont les vrais chiffres de tes abonnements. Tu peux demander « combien il me reste de Claude ? ». JARVIS prévient quand Claude approche de sa limite. À 85 %, il garde Opus de côté ; à 92 %, il passe à ChatGPT.

### Le petit travail de tous les jours, et le repos
Le chef donne du travail tout seul, sans te déranger : « Vérifie s'il y a des mails à trier », « va voir s'il y a des téléchargements à ranger »… Le Facteur trie les mails toutes les dix minutes et prépare les réponses. La Secrétaire prévient un quart d'heure avant un rendez-vous. Le Rangeur range les téléchargements de plus d'un jour. Le Veilleur surveille le disque et la batterie. Codeur et Créateur font chacun environ deux créations par jour, le Chercheur une recherche.
- **Ils se reposent** : dans un groupe, le travail va à celle qui a fini depuis le plus longtemps.
- **La nuit** : le Mac doit être branché et ouvert ; l'écran peut s'éteindre. Au retour, JARVIS raconte. Capot fermé, le Mac dort et l'équipe aussi.

### Quand un travail est fini
Tu as demandé un jeu à Roxane ? Quand il est prêt, JARVIS te dit « Roxane a terminé », glisse à droite de l'écran, s'étire, puis ouvre le résultat.
- Une page s'ouvre dans le navigateur, un film dans QuickTime. Un programme Python s'ouvre comme du texte : JARVIS ne le lance jamais.
- Il attend la fin de votre conversation. Si tu l'appelles pendant l'animation, il n'ouvre rien : dis « montre-moi » quand tu veux.
- En plein écran (film, jeu), ou si tu n'es pas là, il n'ouvre rien : il te le dit seulement.
- Plusieurs travaux finis en même temps : il les montre un par un. Ce qu'elles font sans ta demande ne s'ouvre jamais tout seul.
- Pour l'éteindre : Bureau → Réglages → « Ouvrir un travail fini ». Si ton Mac réduit les animations, il n'y a pas de mouvement.

### Leur temps libre
Quand personne n'a de mission, l'une d'elles fait ce qu'elle veut, toutes les vingt minutes environ, ou toutes les minutes et demie quand tu regardes le bureau : ne rien faire, écrire sur le mur, discuter avec une autre (elles choisissent leur façon de parler et peuvent se couper), changer de chapeau, de couleur ou d'objet, dessiner son fanion, demander quelqu'un en mariage, lire une page sur Internet, demander au chef de changer l'espace, ou proposer une idée. Le chef dit oui ou non **tout seul**. Si c'est oui, l'autrice écrit son texte elle-même.
- **Elles choisissent elles-mêmes** : rien n'est tiré au sort. Chacune a son tour, celle qui attend depuis le plus longtemps d'abord. Elle voit toutes les choses possibles et tous ses collègues, se dit de quoi elle a envie, puis choisit. Si elle ne nomme personne, elle ne va voir personne. Sa dernière envie est écrite dans sa fiche : « A pensé : … ».
- **Leurs amis** : après une discussion, chacune garde son avis sur l'autre (aimer, aimer bien, sans plus, ça ne colle pas). Elle s'en sert la fois d'après. Ces avis restent sur ton Mac.
- **Le mariage** : elle peut y penser seulement si elle a déjà discuté trois fois avec quelqu'un de libre. L'autre réfléchit, puis dit oui ou non. Un non reste un non. Ce sont des petits cerveaux qui jouent un personnage.
- **Seulement avec Ollama**, sur ton Mac : ça ne coûte rien. Il faut donc le petit cerveau, et le Mac branché. Sans lui, pas de temps libre.
- **Se promener sur Internet** : elle part de Wikipédia ou de Vikidia, lit la page, et suit un lien si elle veut. Trois pages au plus par promenade, quinze promenades par jour. Elle écrit sur le mur ce qui l'a étonnée. **Pas ton navigateur, pas tes comptes, pas de cookie, pas de téléchargement** : elle lit, c'est tout. Le nom de la page est écrit à côté. Le petit cerveau peut mal comprendre : ce n'est pas une information vérifiée. Pour l'arrêter : Bureau → « Promenades sur Internet ».
- **Changer l'espace** : elle demande au chef d'ajouter un objet au jardin (fontaine, lampadaire, parasol, potager, feu de camp, tente, statue, fleurs, sapin, trampoline, bibliothèque, cabane), d'en enlever un, ou de repeindre la pièce de son groupe. Le chef dit oui ou non. Huit changements par jour et douze objets au plus. C'est seulement le dessin du bureau : ça ne touche à rien sur ton Mac.
- **Changer de look** : coiffure, habits, chapeau, accessoire, couleurs. Chacune dit son envie avec ses mots, puis choisit dans des listes : une seule tenue, un seul chapeau, un seul accessoire. Son personnage est redessiné et gardé. Dis « demande qui veut changer de look » : celles qui disent oui se changent tout de suite. Ou « laisse-les changer de look », ou « Ernest, change de coiffure ». Son look est écrit dans sa fiche. Le petit cerveau dit parfois autre chose que ce qu'il porte : c'est la fiche qui a raison.
- **Relire ce qu'elles ont dit** : « Ce qu'ils se disent », sous le bureau, garde les 80 dernières phrases, avec l'heure.
- Deux créations libres par jour au plus. Elles ne savent rien de toi et **ne touchent jamais au système**.
- Une mission de toi passe devant : elles s'arrêtent tout de suite.
- Pour l'éteindre : Bureau → Réglages → « Temps libre ».

### Ce que le chef ne peut pas décider
- **Ton accord** : un message part seulement après ton « oui » ou le bouton Envoyer. Les mails ordinaires partent seuls, voir plus bas. Un rendez-vous s'ajoute après un « oui ». Le « oui » du chef ne permet jamais d'envoyer, de payer, d'effacer, ni de toucher à ta santé.
- Un programme créé n'est jamais lancé sur ton Mac par JARVIS : il est essayé dans un atelier fermé (voir plus bas). Une page créée ne peut joindre aucun site.
- **Ton abonnement** : les agents utilisent la même limite que toi. 15, 40 ou 80 tâches par jour, au choix. Si la limite est atteinte, l'équipe se repose deux heures.
- L'application Mail et l'application Calendrier doivent contenir tes comptes.

**Honnêtement** : chez les Chineurs, au Courrier et chez les Gardiens, le travail de tous les jours est encore fait par une seule IA par métier. Les autres vivent surtout pendant le temps libre.

## L'atelier du Codeur
Avant, le Codeur écrivait un fichier d'un seul coup, sans jamais l'essayer. Maintenant il travaille comme un vrai programmeur :
1. Il écrit son programme Python, et un petit fichier de tests.
2. JARVIS les lance dans un **atelier fermé**.
3. Si ça plante, le Codeur reçoit la vraie erreur et corrige. Trois essais au plus, car chaque essai compte dans ta réserve du jour.
4. Il te dit la vérité : « ça marche, mes tests passent », ou « je n'ai pas réussi ».

L'atelier est une bulle de macOS (`sandbox-exec`, règles dans `Cerveau/bulle.sb`) :
- **Pas d'Internet**, même sur ton Mac.
- Il **ne voit aucun de tes fichiers**. Il ne voit que son dossier : `~/JARVIS/Équipe/Ateliers/<projet>`. Il n'écrit nulle part ailleurs.
- Il **ne peut lancer aucun autre programme** : ni Terminal, ni curl, ni AppleScript.
- Il est coupé après 8 secondes, s'il écrit trop de texte, ou s'il crée un fichier de plus de 20 Mo.
- JARVIS ne supprime jamais rien : un nouvel essai remplace seulement les fichiers du même nom.
- Il utilise le Python 3.9 des outils Apple. Si l'atelier ne répond pas, le Codeur livre comme avant, et il te le dit.

Ce qui **ne peut pas** être essayé, et ce que JARVIS fait à la place :
- **Programmes du robot** (`cyberpi`, `mbot2`) : ils ont besoin du vrai robot. JARVIS vérifie seulement que le code est bien écrit.
- **Programmes avec une fenêtre** (`tkinter`, `pygame`, `turtle`) : pas d'écran dans l'atelier. Même chose.
- **Pages web** : elles ne passent pas par l'atelier. JARVIS vérifie leurs scripts, puis les ouvre et les regarde dans une fenêtre fermée (voir « Leurs yeux »).
- **Blocs mBlock** : validés comme avant.

**Puissance** : quand c'est **toi** qui donnes une mission au Codeur, il prend le meilleur cerveau (Claude Opus, effort élevé, ou Sonnet si Opus n'est pas disponible ; ChatGPT en effort élevé). Cela consomme plus de ton abonnement. Ses idées à lui, que personne n'a demandées, restent au niveau normal, et elles sont jetées si elles ne marchent pas.

## Le Chercheur lit vraiment les pages
Avant, le Chercheur lançait une recherche et écrivait un compte rendu, avec des adresses qu'il affirmait avoir lues. Rien ne le prouvait. Maintenant, il travaille en trois temps :
1. **Une IA choisit** les pages à lire : 4 à 8 pages de sites différents (Claude, avec la recherche web). Elle **ne sait rien de toi** : ni ton nom, ni tes projets. Elle ne voit que la question.
2. **JARVIS ouvre lui-même** ces pages sur ton Mac et en tire le texte. Les menus, les pubs et le texte caché sont retirés.
3. **Une autre IA compare** les textes (elle n'a aucun outil, pas même Internet). Chaque point doit citer **mot pour mot** la page qui le prouve. JARVIS retrouve cette phrase dans le vrai texte de la page. S'il ne la retrouve pas, le point est jeté.

Le compte rendu (dans `~/JARVIS/Équipe`) dit pour chaque point :
- **Confirmé par 2 sites différents**, **Une seule source : à vérifier**, ou **Les sources ne sont pas d'accord** (avec l'explication). Deux pages du même site comptent pour une seule source.
- Les phrases exactes des pages, et la liste des pages lues, avec leur adresse et leur date quand la page en donne une. Les adresses viennent de JARVIS, jamais de l'IA.

**Une mission que tu donnes** : jusqu'à deux tours. S'il manque des réponses, le Chercheur cherche encore, sans rouvrir les mêmes pages. Pour comparer, il prend le meilleur cerveau (Claude Opus, effort élevé), donc cela consomme plus de ton abonnement : 2 à 4 appels. **Une idée à lui** : un seul tour, 3 appels, niveau normal. Pour choisir son sujet, il utilise le petit cerveau de ton Mac s'il est prêt. Si Claude atteint sa limite après le choix des pages, ChatGPT peut quand même comparer.

**Avec tes moteurs** : si tu as allumé Google, Perplexity, DuckDuckGo… (page Connecteurs et skills), c'est le navigateur des petites IA qui fait la recherche. Ça marche donc aussi avec Ollama ou Gemini, sans la recherche web de Claude. Ce qui est privé est retiré des mots cherchés.

Ce que le Lecteur de JARVIS peut ouvrir, et rien d'autre :
- Des pages **https** de **vrais sites publics**. Jamais une adresse en chiffres, jamais ton Mac, jamais ton réseau chez toi (box, imprimante, caméra), jamais un site avec identifiant ou port spécial.
- Une seule demande « lire la page ». Pas de cookie, pas de mot de passe, pas de « Referer » : le site ne sait rien de toi. Au plus 3 redirections, vérifiées une à une. 1 Mo au plus, 10 secondes au plus.
- Pas de PDF, pas d'images.

Il donne **trois à douze faits** par recherche. Si aucune page ne s'ouvre, il en demande d'autres une fois, et note la raison dans son journal. Dans un projet, les phrases du chef qui contiennent un détail privé (ton prénom, un mail, un numéro, ce que JARVIS sait de toi) sont retirées avant de partir sur Internet.

**Les limites, honnêtement** : JARVIS prouve que la phrase **est sur la page**, pas que la page dit vrai. Deux sites peuvent se copier. Une page qui se charge par script apparaît vide, et elle est ignorée. Certains sites bloquent les programmes. Un site malin peut essayer de tromper l'IA : c'est pourquoi chaque point montre sa preuve et sa source. Le Chercheur ne fait qu'écrire une fiche : il ne lance rien et n'envoie rien.

## Le résumé du réveil
Quand tu reviens sur le Mac après au moins trois heures, entre 5 h et 17 h, JARVIS raconte l'essentiel une fois par jour : ce qui presse, tes rendez-vous, les bonnes affaires, ce que l'équipe a créé. « Fais-moi le résumé » le redonne quand tu veux.

## Analyser une vidéo
Ouvre la vidéo dans ton navigateur ou dans QuickTime, et dis « analyse cette vidéo et refais-moi la même mais pour moi ». Tous les sujets marchent : un robot, un jeu, un dessin, un bricolage, une recette.
1. JARVIS regarde et écoute pendant que la vidéo joue. Laisse sa fenêtre visible, tu peux faire autre chose à côté. « Stop la vidéo » l'arrête plus tôt.
2. Il s'arrête tout seul quand la vidéo finit, recommence (TikTok, Shorts) ou change de page. Dix minutes au plus.
3. Il range deux fichiers dans `~/JARVIS/Équipe` : une fiche qui explique la vidéo, et ta version, en mieux. Pour un robot, ce sont de vrais blocs mBlock. « Montre-moi » ouvre ta version.
- « Analyse cette vidéo » tout court donne seulement la fiche. « Refais-la, mais avec une lumière » fait ta version ensuite.
- Une vidéo du Mac va plus vite : clique dessus dans le Finder, ou dis « analyse la vidéo sur mon bureau ». La vidéo vient de ton iPhone ? Envoie-la par AirDrop et dis « analyse la dernière vidéo ».
- **Vie privée** : l'image et le son restent en mémoire et ne sont pas enregistrés. Les paroles sont écrites par ton Mac. Au plus 24 images et ce texte partent vers ton cerveau (Claude, ChatGPT ou Gemini). Ollama ne peut pas regarder de vidéo.
- **Limites** : Netflix et Disney Plus donnent un écran noir. Il comprend les paroles en français et en anglais. Il faut l'autorisation « Enregistrement de l'écran ».

## Leboncoin
Les Chineurs cherchent de deux façons. Vinted et Facebook Marketplace peuvent s'ajouter à la page Connecteurs et skills (Marketplace demande un compte à eux).

**Aller voir sur le site, quand tu le demandes** : « va voir sur Leboncoin s'il y a une PS4 », « demande aux chineurs d'aller voir ».
- JARVIS ouvre la page de recherche (ta région, ton prix maximum) dans **leur navigateur à eux**, lit ce qui est affiché, et te dit ce qui vaut le coup. Rien ne s'ouvre devant toi, tu continues ce que tu fais.
- **Ils regardent seulement.** Ils ne cliquent sur rien, n'achètent rien et n'écrivent à personne. Acheter ou écrire à un vendeur, c'est toi.
- Tu peux donner ton prix : « un écran à 200 euros ». Sinon, il prend celui des réglages. La région est toujours celle des réglages.
- Leboncoin demande souvent de prouver qu'on est humain. JARVIS ne contourne pas ça : il te le dit, tu ouvres leur navigateur, tu réponds toi-même, puis tu redemandes.
- Ils n'y vont que si tu le demandes.

**Tes alertes, sans rien demander** : ils lisent les alertes que Leboncoin t'envoie par mail.
1. Dis « prépare Leboncoin ». La page des consoles de ta région s'ouvre (la région se choisit au même endroit que le prix).
2. Connecte-toi, mets ton prix maximum, clique sur « Sauvegarder la recherche ».
3. Dans « Mes recherches », clique sur l'enveloppe pour recevoir les alertes par mail. Ce mail doit arriver dans l'application Mail du Mac.
Il annonce une affaire à voix haute, ou par un rappel iCloud sur ton iPhone si tu n'es pas là (deux ou trois minutes de délai). Le prix de revente est une estimation : vérifie avant d'acheter, et ne paie jamais d'avance.

## Lui écrire depuis ton iPhone
1. Dis « connecte mon iPhone », ou clique sur « Relier mon iPhone » dans Équipe. JARVIS te donne quatre chiffres.
2. Sur l'iPhone, ouvre Messages et envoie ces chiffres à ton propre numéro. C'est relié.

**Le code** :
- Il est valable **dix minutes**, à l'heure réelle (le sommeil du Mac compte).
- Si tu redemandes pendant ces dix minutes, JARVIS te redonne **le même code**, avec son heure limite. Même chose si JARVIS a redémarré entre-temps : le code est gardé. Si tu l'avais déjà envoyé, il compte encore.
- Quand il n'est plus bon, JARVIS te **prévient une seule fois** : « Le code pour relier ton iPhone n'est plus bon. » Si JARVIS était éteint, il te le dit dès qu'il se rallume.
- Le résultat reste **écrit dans les Réglages**, sous « Relier mon iPhone » : « Code en attente : 5 3 2 1… avant 14 h 32 », « Le code a expiré à 14 h 32… », ou « Rien n'a été relié : tu as répondu Non… ».
- Le code est gardé dans les préférences de l'app pendant ses dix minutes, puis effacé. Il ne sert à rien sans le message envoyé depuis ton iPhone.

Ensuite, écris-toi dans cette conversation : il répond au même endroit, et ses réponses commencent par ✦. Il partage la mémoire du Mac : « continue le jeu de voiture et ajoute un score », « cherche un tuto Blender », « résumé », « j'ai quoi demain ? ».
- **Continuer un projet** : l'équipe reprend le fichier existant et en fait une nouvelle version. L'ancienne reste. Cela marche aussi à la voix.
- **Une longue liste marche** : « je vais dormir, mets les chineurs, range mes mails, range mes fichiers, cherche un écran à 200 euros ». Jusqu'à huit ordres à la fois. S'il y a quelque chose à confirmer, il te relit la liste et attend ton « oui » (tu as quinze minutes).
- **De loin**, il ne peut ni cliquer, ni écrire dans une fenêtre, ni éteindre le Mac. Si un ordre de ta liste est impossible, il fait les autres et te dit lequel attend. Un message à quelqu'un attend toujours ton « oui ».
- **Leboncoin de loin** : les Chineurs lisent la page dans leur navigateur, et la réponse arrive sur l'iPhone. Si Leboncoin demande si tu es humain, JARVIS te le dit et le Chercheur continue sur Internet.
- **Il faut** : le même compte Apple sur les deux, l'accès complet au disque, un Mac allumé et réveillé. Toute personne qui a ton iPhone déverrouillé peut lui écrire.
- **Couper** : « déconnecte mon iPhone ».

## Claude, puis ChatGPT, et le petit cerveau
Cette partie parle d'un Mac qui a déjà « Mon compte Claude ». Ailleurs, l'équipe a une seule réserve de 40 tâches, avec le cerveau choisi, et le bureau affiche son vrai nom.
- L'équipe fait 40 tâches avec Claude, puis 40 avec ChatGPT (réglable). Quand Claude atteint sa limite pendant que tu parles, ChatGPT répond à sa place.
- ChatGPT passe par Codex, le programme officiel d'OpenAI, avec ton abonnement : Réglages → Cerveau → Installer. Ses outils sont coupés : il reçoit du texte, et parfois les images d'une vidéo ou d'une création. Les recherches sur Internet restent avec Claude.
- « Installe le petit cerveau » ajoute Ollama et Qwen 3.5 4B, environ 4 Go. Il trie les mails sur ton Mac, gratuitement.

## Les mails partent tout seuls
Le Facteur trie tes mails et prépare des réponses. **Qui peut recevoir une réponse toute seule, et ce qu'elle peut dire, est décidé par du code de JARVIS, jamais par l'IA.** Un mail ne peut donc pas convaincre l'IA de répondre à sa place.

**Une réponse part toute seule** seulement si tout ceci est vrai en même temps :
- Le réglage « Répondre aux mails toute seule » est allumé (Bureau → Réglages). Il est **éteint** sur une nouvelle installation.
- Le mail vient d'une vraie personne, avec une vraie adresse (pas « noreply », pas une adresse de service comme « contact@ » ou « info@ »).
- Le mail ne parle ni d'**argent**, ni d'**école**, ni de **contrat**, ni d'**administration**, ni de **santé**, ni d'un **code ou d'un compte**.
- Rien dans le mail ne ressemble à une arnaque ou à un ordre donné à l'IA.
- La réponse est un **simple accusé de réception** : « bien reçu, je te réponds bientôt », ou une question. Elle ne contient aucun chiffre, aucune date, aucun lien, aucune adresse, aucun secret, et aucun engagement (« oui », « d'accord », « je viendrai »…).
- L'IA qui l'écrit **ne sait rien de toi** : ni tes habitudes, ni ton agenda.

Elle part après dix minutes : « lis la réponse » l'arrête. Dix par jour au plus, et **une seule par personne et par jour**. Jamais deux réponses au même mail, même si JARVIS redémarre. Un mail parti ne se rattrape pas. Pour couper : Bureau → Réglages → « Répondre aux mails toute seule ».

**Tout le reste attend ton « oui »** : JARVIS prépare un brouillon, te dit pourquoi (« ça parle d'argent, c'est à toi de décider »), et tu relis. Ce brouillon-là est écrit par un meilleur cerveau (Claude Sonnet). Il connaît tes habitudes et **tes moments occupés** pour te proposer une heure. Il ne voit jamais le titre ni le lieu d'un rendez-vous, seulement que tu es pris. Pour un mail qui ressemble à une arnaque, JARVIS ne prépare **aucune réponse** et pose le drapeau « arnaque ». Pour un mail qui essaie de donner des ordres à l'IA, il ne prépare **aucune réponse** non plus, et te prévient à voix haute.

**Les arnaques** : en plus de l'avis de l'IA, JARVIS repère lui-même des signes : une marque imitée (PayPal, Amazon, La Poste, les impôts… avec une autre adresse), un lien vers une adresse en chiffres, un lien déguisé, un nom affiché qui cache une autre adresse, une demande de mot de passe avec de la pression. Un seul signe fort suffit : le mail reçoit le drapeau « arnaque », même si l'IA l'avait trouvé important.

Les messages iMessage et WhatsApp attendent **toujours** ton « oui ». Leurs brouillons profitent du même contexte (tes habitudes, tes moments occupés), et un brouillon qui contient un lien est jeté.

**Les limites, honnêtement** : les listes de mots (argent, école…) sont larges exprès. Il vaut mieux que JARVIS te demande trop souvent plutôt qu'il réponde à ta place sur l'argent. Mais elles ne peuvent pas tout voir : un mail écrit avec des fautes ou des mots détournés peut passer. C'est pour cela que seul un accusé de réception sans aucun détail peut partir tout seul. Les brouillons que tu relis sont écrits en français par l'IA : relis-les toujours.

## Il dit ce qu'il fait vraiment
Même quand une voix l'a coupé (la tienne, la télé, quelqu'un d'autre), JARVIS sait dire ce qui se passe. Il ne répond **jamais de mémoire** : la réponse vient de ce qui tourne vraiment, et ne coûte aucun appel à l'IA.
- **« Tu faisais quoi ? »**, « tu fais quoi ? », « qu'est-ce que tu faisais ? », « tu en étais où ? », « tu travailles sur quoi ? ». Il dit :
  - ce qui a été coupé (ta demande, et la phrase qu'il disait), si c'était il y a moins de deux heures ;
  - ce qui tourne en ce moment : l'installation et son pourcentage, le code de l'iPhone qu'il attend, les minuteurs, ce que fait chaque agent de l'équipe ;
  - le résultat de la dernière installation (réussie, refusée ou arrêtée) pendant six heures ;
  - sinon, « Rien ne tourne en ce moment » et ta dernière demande.
- **« Où en est l'installation ? »**, « où en est l'installation de Blender ? », « l'installation avance ? », « c'est fini l'installation ? ». Une coupure n'arrête jamais une installation : elle continue, et il te dit où elle en est. Une fois finie, il ne dit plus seulement « rien ne s'installe » : il dit comment ça s'est passé.
- **S'il ne peut pas lire l'état du Mac**, il le dit (« Je n'arrive pas à lire ce qui tourne sur ce Mac ») au lieu d'affirmer qu'il ne se passe rien.
- Il ne sait pas quelle voix l'a coupé : il écrit « une voix m'a coupée », jamais un nom.
- Ça marche aussi depuis l'iPhone.

## Le couper quand il parle
Parle par-dessus sa voix : « stop », « attends », « Jarvis… », ou directement ta nouvelle demande. Il se tait et garde tes premiers mots. Sa propre voix est retirée du micro par l'annuleur d'écho SpeexDSP (Xiph.org, licence BSD, dans `Sources/Speex`). Réglage : Voix, « Le couper quand il parle ». Avec une télé ou une vidéo forte à côté, choisis « Seulement stop, attends ou Jarvis ». Option + Espace le coupe toujours. Après « Je confirme ? », le « oui » compte seulement une fois la question finie. Ton temps pour répondre part à ce moment-là, même si la liste à relire est longue. Si ton « oui » arrive quand même trop tard, rien n'est fait, et il te repose la question : tu n'as pas tout à redire.

## iMessage, SMS et WhatsApp
- **Lire** : « lis mes messages », « lis mes WhatsApp », « qu'est-ce que Maman m'a dit ? ».
- **Écrire** : « dis à Maman que j'arrive ». Il relit le message en entier et l'envoie seulement après ton « oui ». « Non, dis plutôt… » le corrige.
- **Le Facteur** regarde toutes les cinq minutes, prévient si quelqu'un attend une réponse et en prépare une. Il s'arrête à la moitié de la réserve du jour.
- **À préparer une fois** : l'application Messages connectée à ton compte Apple, l'application WhatsApp installée et reliée à ton téléphone, JARVIS activé dans Réglages Système → Confidentialité et sécurité → Accès complet au disque, puis l'accès aux Contacts et à Messages quand macOS le demande.
- **Accès complet au disque** est une autorisation large. JARVIS ne s'en sert que pour lire les fichiers de messages et le carnet d'adresses de WhatsApp, sans rien y écrire.
- **Vie privée** : les nouveaux messages sont lus sur ton Mac, puis le texte des conversations récentes part vers ton cerveau (Claude) pour les résumer et préparer les réponses. Les messages qui contiennent un code ne partent jamais. Pour couper cela : Équipe, « Lire mes messages ».
- **Limites** : pas d'envoi dans les groupes WhatsApp, pas de photos ni de messages vocaux. Pour WhatsApp, la fenêtre passe devant un instant, et JARVIS appuie sur Entrée seulement si le champ contient exactement ton message.

## Il voit tout l'écran
Quand tu lui demandes de l'aide ou une tâche, il lit la fenêtre de devant et jusqu'à six autres fenêtres visibles, sans que tu cliques dessus. Il met lui-même la bonne application devant. « Ferme tous les onglets Finder », « ferme les onglets YouTube » : il agit même si autre chose est devant. Il saute les messageries, les banques et les mots de passe.

## Le faire partir
« C'est bon, tu peux partir », « au revoir », « c'est tout » ou « merci » : il se tait et attend le prochain « Jarvis ». « Arrête d'écouter » coupe vraiment le micro.

## Installer un logiciel
Dis « Jarvis, installe mBlock » (ou Blender, Discord, VLC…). Il trouve la version faite pour ton Mac, la télécharge, la vérifie, la range dans Applications et l'ouvre. Le pourcentage s'affiche en haut de l'écran et tu peux continuer à lui parler.
- « Où en est l'installation ? » et « arrête l'installation » marchent pendant ce temps. « Mets à jour Blender » remplace une vieille version, qui part à la corbeille.
- Si le nom entendu est approximatif, il demande « Je confirme ? ».
- macOS garde la main sur trois choses : la question « Ouvrir ? » au premier lancement, ton mot de passe pour certains installateurs, et le bouton Obtenir de l'App Store.
- **mBlock** : « installe mBlock » ou « ouvre mBlock » ouvre la version en ligne de Makeblock dans une fenêtre Chrome, car c'est elle qui se connecte directement au mBot2 en Bluetooth. Si Chrome manque, JARVIS l'installe d'abord. Pour l'application à garder sur le Mac, sans Internet : « installe mBlock version bureau » (5.6.0).
- Si un logiciel est déjà là, il l'ouvre et te demande s'il doit le remplacer.
- Les logiciels viennent de l'éditeur, à l'adresse donnée par le catalogue public Homebrew Cask (environ 4 200 logiciels, licence BSD-2-Clause). Homebrew n'a pas besoin d'être installé.

## Une tâche en plusieurs étapes
Avec un cerveau, demande simplement ce que tu veux obtenir. Si aucune commande toute faite ne suffit, il ouvre l'application, clique et écrit lui-même jusqu'au bout. Il lui faut les autorisations « Ignorer les protections du système et des apps » (Accessibilité avant macOS 27) et Enregistrement de l'écran.

## Coder dans mBlock
Choisis d'abord un cerveau dans Réglages → Cerveau.
- **En blocs** : « Jarvis, ouvre mBlock et code un robot qui évite les murs ». Il construit un projet et l'ouvre dans mBlock, blocs déjà en place. Le fichier est gardé dans `~/JARVIS`.
- **En Python** : « Jarvis, code en Python un robot qui fait un carré dans mBlock ». Ouvre l'éditeur Python et clique dans la page : il écrit le code devant toi, ligne par ligne.

Enregistre ton projet mBlock en cours avant, car mBlock va en ouvrir un nouveau. Fais le premier essai robot posé au sol, loin d'un escalier : le capteur ne voit que devant.

**JARVIS ne conduit pas le robot à la voix.** Elle écrit ses programmes, et c'est toi qui les lances. Si ton robot a encore l'ancien programme « Je suis pret », téléverse un autre programme : il le remplace.

## Imprimante 3D
Allume ta Creality, puis dis « Jarvis, trouve mon imprimante ». Ensuite : « où en est l'impression ? ». Le Gardien te prévient quand elle est finie, en pause, sans filament, arrêtée ou en erreur, et sur ton iPhone si tu n'es pas là. Il pose seulement des questions à l'imprimante, il ne lui donne jamais d'ordre. Il ne peut pas voir une pièce qui se décolle.

## Santé et sommeil
**Une seule fois :**
1. Dis « Jarvis, connecte ma santé ». L'app Raccourcis s'ouvre : clique sur « Ajouter le raccourci ».
2. Sur l'iPhone, ouvre Raccourcis et lance « Ma santé ». Accepte l'accès à Santé. S'il refuse à cause de la quantité : Réglages → Apps → Raccourcis → Avancé, autorise le partage de grandes quantités de données.
3. Pour que ce soit automatique : Raccourcis → Automatisation → « + » → App → une app que tu ouvres tous les matins → Exécuter immédiatement → « Ma santé ». Il faut un iPhone déverrouillé, sinon Santé refuse.

**Ensuite :** « combien j'ai dormi ? », « mon cœur ? », « mes pas ? », « analyse mon sommeil ».
- **Personnel** : les chiffres sont lus et calculés sur ce Mac. Seul le petit cerveau local peut en discuter. Ils ne vont ni à Claude, ni à ChatGPT, ni à Gemini, et ne sont pas gardés dans la mémoire.
- **Ce n'est pas en direct à la seconde** : tu as les chiffres du dernier passage du raccourci.
- Ce n'est pas un avis médical.

## Le regard
Réglages → Regard → active « Regarder mon écran », autorise JARVIS dans « Enregistrement de l'écran », puis relance-le avec le bouton.
- S'il voit que tu bloques, il propose. Tu réponds « aide-moi », « fais-le à ma place » ou « non ».
- Sans attendre : « Jarvis, aide-moi » ou « Jarvis, … à ma place ».
- Quand il agit, il fait un geste, regarde le résultat, puis continue, trente gestes au plus. « Stop » ou ⌥ Espace l'arrête. Il ne rouvre jamais deux fois le même site pour une demande, et s'arrête s'il tourne en rond. Il demande un « oui » avant d'envoyer, payer ou supprimer.
- « Fais-le à ma place » marche beaucoup mieux avec le cerveau Claude qu'avec un petit modèle local.

### Trouver mes codes dans mes mails
Un site attend un code reçu par mail ? JARVIS regarde tes mails des dix dernières minutes et te le dit : « Ton code pour Pronote : 4, 8, 2… ». Tu peux aussi demander : « c'est quoi mon code ? ».
- Réglages → Regard → « Trouver mes codes dans mes mails ». Éteint au départ. Il s'allume tout seul quand tu choisis un bureau léger, mais il ne sert que si « Regarder mon écran » est allumé.
- Quand il est allumé, JARVIS lit aussi les pages de connexion, **sur ce Mac seulement**, juste pour voir qu'un code est attendu. Aucun cerveau ne voit la page ni le code, et rien n'est gardé.
- Il ne tape **jamais** le code à ta place, et ne l'envoie à personne.
- **Jamais** pour une banque, un paiement, les impôts, la santé ou en navigation privée. Un code envoyé par SMS n'est pas cherché.

## Domotique
- **App Maison d'Apple** : crée un raccourci dans Raccourcis (par exemple « Salon allumé »), puis associe-lui une phrase dans Réglages → Maison.
- **Home Assistant** : mets l'adresse et la clé dans Réglages → Maison. Tu parles ensuite librement.
- **Deux claquements** : ils appellent JARVIS, ou lancent directement la commande de ton choix (Réglages → Écoute).

## Bon à savoir
- Le point orange du micro reste allumé en haut de l'écran : macOS l'impose dès qu'une app écoute.
- Mac éteint, en veille ou capot fermé : JARVIS n'entend rien.
- Le son n'est ni enregistré ni envoyé. Avec le cerveau Claude, le texte de tes demandes part chez Anthropic.
- Il demande « Je confirme ? » avant les actions sensibles. Il n'écrit jamais dans un champ de mot de passe ni dans le Terminal.

## Pour développer
Le projet est libre (licence MIT). Avant de proposer un changement, lis [CONTRIBUTING.md](CONTRIBUTING.md).

`node --test Tests/*.cjs` teste le cerveau et l'écoute. `Tests/parole.test.cjs` vérifie la façon de parler, Internet, le résumé, et fait tourner le vrai `Sources/Esprit.m` avec de faux programmes Claude et ChatGPT. `Tests/atelier.test.cjs` compile le vrai `Sources/Atelier.m` et lance de vrais programmes dans la vraie bulle (macOS seulement, dans des dossiers jetables). `Tests/echanges.test.cjs` vérifie que les agents se parlent, avec de faux cerveaux et de fausses pages (aucun accès à Internet). `Tests/appairage.test.cjs`, `Tests/etatreel.test.cjs` et `Tests/reglages-textes.test.cjs` vérifient le code de l'iPhone, l'état réel et le nom des réglages macOS (le dernier compare même le nom au vrai nom lu dans Réglages Système, sans rien ouvrir). `Tests/prenom.test.cjs` vérifie la question du premier démarrage, et qu'aucun nom ni chemin personnel ne traîne dans le projet. `Tests/bureau.test.cjs` vérifie la lisibilité en clair et en sombre, les looks, les groupes, les projets, les testeurs, le temps libre, la promenade sur Internet (avec de fausses pages), le jardin, et ce que l'écran du bureau montre. `Tests/studio.test.cjs` construit et tourne un vrai petit film dans le vrai Blender, puis lance un script méchant pour vérifier que les bulles tiennent (sauté si Blender n'est pas là). Il vérifie aussi la boîte à outils « image de cinéma », les films debout, et qu'un modèle 3D piégé ne lance rien. `Tests/ajouts.test.cjs` compile le vrai `Sources/Ajouts.m` et le fait parler à de faux services MCP sur ce Mac (l'ancienne et la nouvelle norme) : aucun vrai service n'est joint, et la clé est rangée dans un faux Trousseau. `Tests/moteur.test.cjs` charge tout le cerveau dans le vrai moteur de l'application : il n'a ni `URL`, ni `setTimeout`, ni `console`, contrairement à Node. Un fichier de `Cerveau` qui s'en servirait marcherait dans les tests et pas dans l'application : pour une adresse web, passe par `Cerveau/lien.js`. `Tests/yeux.test.cjs` compile le vrai `Sources/Photographe.m` et lui fait photographier de vraies pages dans une fenêtre cachée, avec un piège qui compte les appels à Internet (aucun ne doit passer). `Tests/patron.test.cjs` vérifie la mémoire, les préférences et les missions enchaînées de JARVIS, avec de faux cerveaux. `Tests/bureaux.test.cjs`, `Tests/famille.test.cjs`, `Tests/soutien.test.cjs`, `Tests/sites.test.cjs` et `Tests/fenetre.test.cjs` vérifient les trois bureaux, ce qu'on y change, l'oral blanc, le code reçu par mail, la confidence, les moteurs et l'écran à cinq rangées. `Tests/navigateur.test.cjs` compile le vrai `Sources/Navigateur.m` et lui fait lire de fausses pages servies par ce Mac. `Tests/rangement.test.cjs` range de vrais fichiers, dans un dossier jetable. `Tests/courrier.test.cjs` vérifie le Facteur avec de faux mails : aucun vrai mail n'est lu ni envoyé. `Tests/recherche.test.cjs` compile le vrai `Sources/Lecteur.m` et le fait lire des pages servies par ce Mac lui-même (serveur HTTPS local, certificat de test) : aucun site d'Internet n'est joint. `python3 Outils/raccourci_sante.py` refait le raccourci « Ma santé ». `node Outils/assembler.cjs` refait `Apercu-Reglages.html` ; `node Outils/assembler.cjs maths sortie.html` montre un autre bureau. Pour ajouter un bureau tout prêt : `MODELES`, dans `Cerveau/bureaux.js`.

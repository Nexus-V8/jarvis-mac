# JARVIS

Un assistant vocal pour Mac, en français. Tu dis « Jarvis », tu parles, il agit. Et dans sa fenêtre, trente petites IA vivent dans un bureau en pixels et travaillent pour toi.

![Le bureau des petites IA, en clair](Images/bureau-clair.png)

*[English below](#in-english)*

## Ce qu'il sait faire
- **Écouter et répondre** à voix haute, sans bouton. Tu peux le couper en parlant.
- **Agir sur le Mac** : ouvrir des applications, écrire, ranger, chercher, gérer la musique.
- **Travailler en équipe** : un grand chef fait un plan, des petites IA cherchent, écrivent, codent, testent.
- **Changer de bureau** : création, prof de maths ou prof de technologie qui prépare le concours de chef d'établissement. Ajoute tes groupes à la voix ou à la souris.
- **Chercher sans te déranger** : les petites IA ont leur propre navigateur et leurs propres moteurs. Rien ne s'ouvre devant toi.
- **Apprendre** : ajoute tes skills et tes connecteurs (MCP), équipe par équipe.
- **Tourner de petits films** en 3D avec Blender, si tu l'as.
- **Aider à la maison** : programmes pour le robot mBot2, imprimante Creality K1, raccourcis d'Apple, Home Assistant.
- **Rester prudent** : il relit et attend ton « oui » avant d'envoyer un message. Il ne supprime rien et ne paie rien.

Tout est expliqué dans [LISEZ-MOI.md](LISEZ-MOI.md).

## Ce qu'il te faut
- Un Mac avec macOS 14 ou plus récent. Il est essayé sur Apple Silicon. Sur un Mac Intel, personne ne l'a encore essayé.
- Les outils gratuits d'Apple. L'installateur te les propose s'ils manquent.
- Un cerveau, au choix : **ChatGPT** (avec ton abonnement), **Ollama** (gratuit, tout reste sur ton Mac), **Gemini** (gratuit, avec une limite par jour) ou une **clé Claude** (payante à l'usage). Sans cerveau, les commandes simples marchent quand même.

## Installer
1. Clique sur **Code**, puis **Download ZIP**, et ouvre le zip.
2. Ouvre l'app Terminal. Tape `zsh` puis un espace, glisse `Installer.command` dans la fenêtre, et appuie sur Entrée.
3. Accepte le micro et la reconnaissance vocale.
4. JARVIS demande ton prénom. C'est tout ce qu'il demande.

L'installateur compile le code sur ton Mac et télécharge la voix (environ 140 Mo). Lis-le avant si tu veux : c'est un simple fichier texte.

## Ta vie privée
- Tes données restent dans ton dossier `Library/Application Support/JARVIS`. Il n'y a ni compte JARVIS, ni serveur, ni statistiques.
- Avec un cerveau en ligne (ChatGPT, Gemini, Claude), ce que tu demandes lui est envoyé, avec ton prénom et ce qu'il faut pour répondre. Avec Ollama, rien ne sort pour réfléchir.
- La santé et le sommeil ne sont lus que par Ollama, sur ton Mac.
- JARVIS demande des autorisations fortes (micro, contrôle du Mac, écran si tu veux). Donne seulement celles dont tu as besoin.

## Aider
Le code est libre : prends-le, change-le, partage-le. Lis [CONTRIBUTING.md](CONTRIBUTING.md), surtout les règles à ne jamais affaiblir.

## In English
JARVIS is a French-speaking voice assistant for macOS 14+. It lives in the menu bar, runs commands on your Mac, and has a pixel-art office where thirty small AIs plan, write, code and test. Three ready-made offices (creation, maths teacher, technology teacher) can be changed by voice, and the AIs browse with their own browser, never yours. It speaks and understands **French only** for now: a translation would be a great first contribution.

Choose your own model: ChatGPT (your own subscription, through Codex), Ollama (local and free), Gemini, or a Claude API key. No account, no server, no analytics. To install, download the ZIP and run `zsh Installer.command`: it compiles the app on your Mac and downloads the voice model (about 140 MB). Messages are always read back and need a spoken "yes" before they are sent. See [CONTRIBUTING.md](CONTRIBUTING.md) for the safety rules every change must keep.

## Licence
[MIT](LICENSE). Les éléments venus d'ailleurs sont dans [LICENCES-TIERCES.md](LICENCES-TIERCES.md).

Projet personnel, sans lien avec Marvel, Apple, Anthropic, Google, OpenAI, Makeblock ou Creality. Leurs noms leur appartiennent.

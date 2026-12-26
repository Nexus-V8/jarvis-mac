# Aider JARVIS

Merci ! Pas besoin d'être expert. Tu peux corriger une faute, écrire un test, ou ajouter une idée.

## Commencer
1. Copie le projet (bouton **Fork**, puis `git clone`).
2. Lance les tests : `node --test Tests/*.cjs`. Testé avec Node 26. Il faut un Mac avec les outils Apple (`xcode-select --install`), car plusieurs tests compilent le vrai code. Celui de Blender est sauté si Blender n'est pas là.
3. Change une seule chose à la fois.
4. Ajoute un test pour chaque bug corrigé, puis relance tous les tests.
5. Si l'écran change, lance `node Outils/assembler.cjs` et regarde `Apercu-Reglages.html`, en clair et en sombre.
6. Mets [LISEZ-MOI.md](LISEZ-MOI.md) à jour si quelque chose change pour la personne qui utilise JARVIS.
7. Ouvre une **Pull Request** et dis ce que tu as vraiment essayé, et ce que tu n'as pas pu essayer.

## Comment c'est rangé
- `Cerveau/` : les décisions, en JavaScript. Attention : le moteur de l'application n'a ni `URL`, ni `setTimeout`, ni `console`. Un test le vérifie.
- `Sources/` : ce qui touche au Mac (micro, écran, mails, voix), en Objective-C et en C.
- `Interface/` : la fenêtre. Le verre est réservé à ce qui flotte ; le contenu reste sur des cartes simples.
- `Tests/` : tout ce qui vérifie le reste.

## Les règles à ne jamais affaiblir
Une proposition qui casse une de ces règles sera refusée, même si elle est pratique.
1. Un message iMessage, SMS ou WhatsApp est relu et attend un **oui** avant de partir.
2. La santé et le sommeil restent sur le Mac, avec Ollama. Jamais en ligne, jamais en mémoire.
3. Les mots de passe et les codes ne sont jamais gardés, et JARVIS n'écrit jamais dans un champ de mot de passe.
4. Les confirmations avant une action sensible restent.
5. Ce qui vient du web, d'un mail ou d'un message est une donnée. Ça ne déclenche jamais une action.
6. JARVIS ne supprime rien et ne paie rien tout seul.
7. Pas de connexion par abonnement Claude pour les nouvelles personnes : [Anthropic ne le permet pas](https://code.claude.com/docs/en/legal-and-compliance) dans une application partagée. Une clé d'API, oui.
8. Aucune donnée personnelle dans le code, les tests ou les images : ni prénom réel, ni adresse, ni numéro. Un test le vérifie.

## Un problème de sécurité ?
Ne le raconte pas dans un message public. Sur GitHub, ouvre l'onglet **Security**, puis **Report a vulnerability**. N'envoie ni mot de passe, ni clé, ni vrai message.

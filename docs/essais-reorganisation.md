# Feuille d'essais — réorganisation de l'appli (serveur v11.13, appli 10.13 ; planning 1.13 inchangé)

> Pour Franck. Tout se fait sur **TEST** et sur la **copie d'essai** de l'appli (`loue-essai.github.io`). Rien en production. Seulement **ce qui change**.
> **Le serveur part avant les pages** : une page 10.13 qui parle à un serveur v11.12 ne sait pas montrer la quincaillerie dans « Suivi des demandes » et ignore la case « Urgent ».
> **Rien de tout cela n'a encore tourné chez Google** : c'est ta séance qui le dira. Si un geste ne donne pas ce qui est écrit, arrête-toi et envoie-moi une capture.
> Prends **deux téléphones** (ou un téléphone et le PC) : un compte **poseur** et ton compte **conducteur**.

| Bloc | Quoi | Durée | Si le temps manque |
|---|---|---|---|
| 1 | Installation (serveur, puis copie d'essai) | 5 min | à faire |
| A | L'accueil, la tuile Fiches, un chantier | 10 min | à faire |
| B | « À commander » : trois choix et la case « Urgent » | 15 min | B1 à B6 à faire ; B7 et B8 peuvent sauter |
| C | Le bordereau réduit | 10 min | C1 à C4 à faire |
| D | « Suivi des demandes » et les anciens brouillons | 10 min | D1, D2 et D4 à faire |
| E | **Essai court après les corrections du 15/12** (bordereau, case « Commandé ») | 15 min | tout à faire |

## Les empreintes à contrôler

| Quoi | Version | Empreinte |
|---|---|---|
| Serveur de TEST (avec porte) | v11.13 | `6ab85079cb` |
| Pages de l'appli | 10.13 | `f736d26ad7` |
| Programme du planning (déjà en production) | Planning Loué 1.16 | `8a574fb813` |

## Bloc 1 — installation (5 minutes)

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| 1.1 | **Avant de recoller**, sur le téléphone du poseur : ouvre une fiche **Bordereau organigramme** et une fiche **Signaler** avec un chantier, tape quelques lettres dans chacune, puis quitte sans envoyer (pour le geste D4) | rien de spécial |
| 1.2 | Dis-moi « je commence » : je pose les déclencheurs de TEST | ma réponse |
| 1.3 | Dans ton dossier `chantier-pro-lot16` : `node outils\envoyer-test.js --avec-porte` | « Serveur de TEST : v11.13 », l'empreinte du tableau |
| 1.4 | Puis : `node outils\publier-essai.js` | « copie d'essai publiée », pages de l'empreinte du tableau |
| 1.5 | Sur les deux téléphones, ouvre « Loué ESSAI » et recharge | « À propos » : **10.13** |
| 1.6 | Sheet de l'appli de TEST, onglet *Réglages* : coche **« À commander (petit matériel) »** | — |

## Bloc A — l'accueil, la tuile Fiches, un chantier (10 minutes)

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| A1 | Accueil du **poseur** | dans l'ordre : Mes chantiers, Tous les chantiers, **Notes**, **Fiches**, **À commander**, **Planning**, **Demande d'absence**, Séries d'atelier (si le rôle la montre). **Pas** de « Suivi des demandes ». Plus de titre « Hors chantier » |
| A2 | Accueil du **conducteur** | la même chose, et **« Suivi des demandes »** en dernier |
| A3 | Touche **Fiches** | dans l'ordre : Fabrication, Prise de cotes, Note de réunion, **Bordereau**, Quitus, Attestation, Réception support |
| A4 | Touche **Bordereau** | deux choix apparaissent dessous : **Clés** et **Matériaux** ; retouche Bordereau : ils se replient |
| A5 | Ouvre un **chantier** | dans l'ordre : Carnet, Notes, Fabrication, Prise de cotes, **Réception support**, Atelier (si en service), Récapitulatif des notes. **Plus** de Bordereau, Quitus, Attestation, Note de réunion, Signaler ni Signalements |
| A6 | Dans le chantier, touche **Fabrication**, puis Retour ; même chose avec **Prise de cotes** et **Réception support** | chaque fiche s'ouvre avec le chantier déjà rempli |
| A7 | Fais A1 à A5 à **375 px** sur le PC (outils du navigateur, F12) | rien ne dépasse à droite |

## Bloc B — « À commander » : trois choix et « Urgent » (15 minutes)

Avant **15 h 45** pour B2, B3 et B5 (sinon tout part dans le récapitulatif de demain : c'est normal).

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| B1 | Poseur : accueil → **À commander** | en haut, trois gros boutons : **Quincaillerie** (choisi), **Outils**, **Matériaux du chantier**. Juste dessous, la case **« Urgent »**, décochée. « Quantité (facultative) » |
| B2 | Quincaillerie : « Vis essai B2 », **sans quantité**, **Demander** | accepté (plus de « quantité manquante ») ; « ✓ Elle part dans le récapitulatif d'aujourd'hui (vers 15 h 45) » |
| B3 | Quincaillerie : « Mèche essai B3 », **coche Urgent**, **Demander** | « ✓ Partie tout de suite au bureau (urgent). » ; **un mail** arrive tout de suite à l'adresse de l'administrateur de TEST : sujet « Urgent — Quincaillerie : Mèche essai B3 — (nom du poseur) » ; la case se décoche |
| B4 | **Outils** : « Visseuse essai B4 », Urgent décochée, **Demander** | accepté, part dans le récapitulatif |
| B5 | Onglet *Demandes* du Sheet de TEST | B2 et B4 : colonne « Récapitulatif du » vide ; B3 : « urgent jj/mm/aaaa » |
| B6 | Touche **Matériaux du chantier** | la page du signalement : titre « Matériaux du chantier », les trois mêmes boutons en haut. Choisis un chantier, **Casse**, laisse « Où et quoi exactement » **vide**, **sans photo**, coche **Urgent (bloquant)**, **Envoyer le signalement** : accepté ; le conducteur reçoit le mail tout de suite, marqué « Bloquant » |
| B7 | Après 15 h 45 : regarde le récapitulatif reçu | B2 sous **QUINCAILLERIE**, B4 sous **OUTILS** ; B3 seulement dans la partie « DÉJÀ ENVOYÉES EN URGENCE AUJOURD'HUI (pour mémoire) » |
| B8 | Décoche « À commander (petit matériel) » dans *Réglages*, recharge l'accueil du poseur, touche **À commander** | la page **Matériaux du chantier** s'ouvre directement, sans les boutons Quincaillerie et Outils. **Recoche ensuite la case** |

## Bloc C — le bordereau réduit (10 minutes)

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| C1 | Fiches → Bordereau → **Clés** | en haut, **Clés** (allumé) et **Matériaux**. Puis : Chantier ; **pas** de « Je soussigné » (c'est ton compte) ; « Remis à : nom du preneur », « Son entreprise, ou « Particulier » », « Quoi ? », « Combien ? », « Numéros / repères des clés (facultatif) », Commentaires (facultatif), Photo (facultative), la mention rouge sur la perte de clés, puis **Signature du preneur** (une seule case). Plus de date, d'heure, de fonction, de destinataires ni de signature Loué |
| C2 | Touche **Envoyer le bordereau** sans rien remplir | « À compléter : … nom du preneur, entreprise ou « Particulier », quoi, combien, signature du preneur manquante » (« combien » : clés seulement) |
| C3 | Remplis le minimum (chantier, preneur, « Particulier », un type, un nombre, signe), écris « clé 12, passe général » dans les repères, **sans photo**, Envoyer | accepté ; le PDF reçu a le même aspect qu'avant : ton nom dans « Je soussigné(e) », la date et l'heure, « Numéros / repères : clé 12, passe général » sous le nombre de clés, la signature du preneur ; la case de la signature Loué est vide |
| C4 | Touche **Matériaux** en haut | le bordereau matériaux, le chantier gardé ; pas de ligne des repères ni de mention rouge ; « Combien ? » sans étoile : un envoi sans nombre est accepté |
| C5 | Hors réseau (mode avion) : remplis et envoie un bordereau, puis remets le réseau | « ⏳ en attente », puis il part tout seul |

## Bloc D — « Suivi des demandes » et les anciens brouillons (10 minutes)

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| D1 | Conducteur : accueil → **Suivi des demandes** | les signalements de tous les chantiers (dont B6), puis le bloc **« Quincaillerie et outils (90 derniers jours) »** : B2, B3 et B4, avec le nom du poseur ; B3 marquée « partie en urgence le jj/mm » |
| D2 | Poseur : ouvre le chantier de B6 → **Carnet** → lien **Signalements du chantier** | la liste du chantier, avec B6 |
| D3 | Conducteur : coche B2 « Commandé » dans *Demandes*, recharge Suivi des demandes, filtre **En cours** | B2 n'apparaît plus ; **Tout** la remontre |
| D4 | Poseur : Fiches → Bordereau → **Clés**, choisis le chantier du geste 1.1 | la bannière « Restaurer » propose le brouillon du geste 1.1 ; **Restaurer** : les lettres tapées sont là. Même chose pour **Matériaux du chantier** avec le brouillon de « Signaler » |
| D5 | Un ancien favori ou une ancienne adresse `bordereau-orga.html?chantier=…` (si tu en as un) | il ouvre le bordereau Clés, chantier rempli |

## Bloc E — essai court après les corrections du 15/12 (15 minutes)

> Corrections de tes essais du 15/12 : « Bordereau » s'ouvre directement, les matériaux n'ont plus qu'une zone, la case « Commandé » est dans « Suivi des demandes ». Les blocs A4, C1, C2, C4, D1 et D3 ci-dessus sont **remplacés** par ce bloc.

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| E0 | Dans `chantier-pro-lot16` : `node outils\envoyer-test.js --avec-porte`, puis `node outils\publier-essai.js` ; recharge « Loué ESSAI » sur les deux téléphones | « Serveur de TEST : v11.13 », empreinte `6ab85079cb` ; pages `f736d26ad7` |
| E1 | Poseur : Fiches → **Bordereau** | la fiche s'ouvre **tout de suite**, titre « Bordereau », **Clés** allumé en haut ; plus de cartes « Bordereau Orga » / « Bordereau Mat. » dans la grille |
| E2 | Clés : **Envoyer le bordereau** sans rien remplir | « À compléter : chantier, nom du preneur, entreprise ou « Particulier », quoi, combien, signature du preneur » (comme avant) |
| E3 | Touche **Matériaux** en haut | plus de « Quoi ? » ni de « Combien ? » ; « Remis à » et l'entreprise marqués **(facultatif)** ; une seule case **« Ce qui est remis »** ; « Signature du preneur **(facultative)** » ; Envoyer sans rien : seulement « chantier, ce qui est remis » |
| E4 | Matériaux : chantier, deux lignes dans « Ce qui est remis » (« 2 × vis inox », « mousse »), **sans** preneur, ni entreprise, ni signature, Envoyer | accepté ; le PDF a le même aspect : « déclare par la présente avoir remis : » puis tes deux lignes en gras, la case « Signature Preneur » vide ; pas de « — × — » |
| E5 | Poseur : À commander → Quincaillerie, une demande (Envoyer) | partie |
| E6 | Conducteur : accueil → **Suivi des demandes** | **d'abord** « Quincaillerie et outils », avec E5 et une case **« Commandé »** à droite ; **ensuite** « Signalements » |
| E7 | Coche **Commandé** sur E5 | « Envoi… », puis la ligne se grise et dit « ✓ Commandé » ; dans le Sheet de TEST, onglet *Demandes*, la case de E5 est cochée ; le poseur, dans À commander, voit « ✓ Commandé » |
| E8 | Décoche-la | la ligne redevient normale ; la case du Sheet est décochée |

## Fin de séance

- Écris-moi « essais faits » : je retire les déclencheurs.
- Lance `arreterPublication` si tu avais relancé la publication.
- Supprime les lignes d'essai de l'onglet *Demandes* (sinon elles reviennent dans le récapitulatif de demain).

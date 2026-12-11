# Feuille d'essais — Planning Loué 1.11, serveur v11.12, appli 10.12

> Pour Franck. Tout se fait sur **TEST**. Rien en production. Seulement **ce qui change** depuis la 1.10.
> **Rien de tout cela n'a encore tourné chez Google** : c'est ta séance qui le dira. Si un geste ne donne pas ce qui est écrit, arrête-toi et envoie-moi une capture.

| Bloc | Quoi | Durée | Si le temps manque |
|---|---|---|---|
| 1 | Installation (**la publication d'abord**) | 15 min | à faire |
| M | Les titres de tâche dans les semaines | 10 min | M1 à M3 à faire |
| N | La grille : colonne Type, tri, fenêtre de fabrication, série faite | 15 min | à faire |
| O | Une nouvelle série tapée dans la grille | 10 min | à faire |
| Q | « Faite le » juste avant les cases de commande (SÉRIES) | 10 min | à faire |
| P | COMMANDES : la vue allégée | 5 min | peut sauter |
| R | Les gestes de l'appli à refaire (la copie d'essai était restée en 10.8) | 15 min | R1 à R6 à faire **avant la production du serveur et de l'appli** ; R7 à R9 peuvent sauter |
| D | Groupe B : « À commander » et le point du vendredi | 40 min | peut sauter ; **à faire avant de cocher l'interrupteur en production** |

## Les empreintes à contrôler

| Quoi | Version | Empreinte |
|---|---|---|
| Serveur de TEST (avec porte) | v11.12 | `f8aa0353e6` |
| Serveur de production (sans porte) | v11.12 | `1d87ca792b` |
| Pages de l'appli | 10.12 | `9c38524b3e` |
| `A-COLLER-PLANNING/1-Programme-du-planning.gs` | Planning Loué 1.11 | `94d59b8590` |
| `A-COLLER-PLANNING/2-Programme-de-publication.gs` | Planning Loué 1.11 | `29cf9d617d` |

## Bloc 1 — installation (15 minutes)

**Nouveau : colle le programme de publication AVANT celui du planning.** La grille de PRÉVISION ATELIER gagne deux colonnes ; l'ancien programme de publication la redessinerait à l'ancienne toutes les 10 minutes.

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| 1.1 | Dis-moi « je commence » : je pose les déclencheurs de TEST | ma réponse |
| 1.2 | Dans `chantier-pro-lot16` : `node outils\envoyer-test.js --avec-porte` | l'empreinte du serveur de TEST ci-dessus |
| 1.2 bis | **La copie d'essai de l'appli** : elle ne suit pas l'envoi du serveur. Demande-moi de la publier (ou lance `node outils\publier-essai.js`), puis ouvre l'appli « Loué ESSAI » | « ✅ Publiée et vérifiée » ; dans l'appli, « À propos » dit **10.12** et l'empreinte des pages ci-dessus |
| 1.3 | **Projet de publication de TEST** : colle `2-Programme-de-publication.gs`, Ctrl+S, puis lance **`installerPublication`** (il remet les deux minuteries si tu avais lancé `arreterPublication`, puis fait la vérification) | « Version signée… Planning Loué 1.11 » |
| 1.4 | **Planning de TEST** : colle `1-Programme-du-planning.gs`, Ctrl+S, F5 | « À propos » : Planning Loué 1.11 |
| 1.5 | Appli « Loué ESSAI », page **Séries d'atelier**, bouton **Numéroter les séries tapées dans le planning** | « Aucune série n'attend son numéro dans le planning. » (ce geste fait aussi signer sa version au serveur, sans attendre 10 minutes) |
| 1.6 | Menu **Vérifier l'atelier** | voir les blocs M, N et Q : la grille est refaite avec la colonne « Type », des titres seuls sont peut-être listés, « Faite le » est déplacée |

Rien à installer côté serveur cette fois : tu n'as pas besoin de me dire « envoi fait ».

## Bloc M — les titres de tâche dans les semaines (10 minutes)

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| M1 | Au geste 1.6, s'il reste des « Huisseries » seuls : la fenêtre **Titres de tâche seuls** les liste (semaine, gars, jour). Réponds **Oui** | ils sont retirés. Les « Huisseries » seuls du 24/12 (S52) doivent partir. Un mot que tu as tapé seul exprès : réponds **Non**, rien n'est touché |
| M2 | PRÉVISION ATELIER : place deux séries **Huisseries** le même jour pour le même gars (tape son initiale sur les deux lignes) | dans la semaine, la case du gars : **un seul** « Huisseries », les deux séries dessous |
| M3 | Place une série **Plinthes** (ou Divers, Tablettes…) | dans la semaine : « **Préparation** », la série dessous |
| M4 | Place une série **Gaines techniques**, une **Vantaux GT** | « Gaines techniques », « Vantaux GT » |
| M5 | RÉGLAGES ATELIER, colonne **J** « Titre écrit dans la semaine » : change le titre d'un type, place une série de ce type | le nouveau titre est écrit (les cases déjà écrites ne sont pas refaites) |
| M6 | Efface l'initiale d'une série dans PRÉVISION ATELIER | dans la semaine, la série part ; son titre part aussi s'il ne reste rien dessous |

## Bloc N — la grille de PRÉVISION ATELIER (15 minutes)

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| N1 | Regarde la grille | 13 colonnes à gauche : Cdt, Chantier, **Type**, Désignation ✎, Délai ✎, Qté, N°, Gars, Heures ✎, Jours, Reste (j), **Faite ✎**, Alerte. « Désignation » ne montre plus que la précision (bâtiment, étage, zone) |
| N2 | L'ordre des lignes | regroupées **par type**, puis par délai dans chaque type ; « sans délai » en bas de son type |
| N3 | RÉGLAGES ATELIER, colonne **F** « Ordre dans la prévision » : écris `1` en face de Gaines techniques | les gaines passent en tête de la grille, tout de suite. Efface le `1` : retour à l'ordre de la liste |
| N4 | Change le délai d'une série | elle se range à sa place **dans son type** |
| N5 | Une série avec un délai et des jours à placer (B0008 : délai S02, 12 jours) | la semaine du délai en **jaune vif** ; les jours nécessaires **avant** cette semaine en **orange pâle** (S52, S53, S01), sans les fériés, les vendredis fermés ni les jours passés |
| N6 | Place 3 jours de cette série | la fenêtre orange se réduit de 3 jours (elle se compte depuis la fin) |
| N7 | Une série dont le délai est la semaine prochaine, avec plus de jours à placer qu'il n'en reste | alerte « ⚠ **en retard sur le délai** » |
| N8 | Colonne **Faite ✎** : tape `x` sur une série | sa ligne se **grise** (gris moyen), « Faite ✎ » montre la date du jour ; dans SÉRIES : « Faite le » rempli, état « faite ». Elle reste là 15 jours |
| N9 | Sur une autre série, tape une date d'il y a 20 jours (`21/11`) dans « Faite ✎ » | elle quitte la grille (plus de 15 jours). Dans SÉRIES elle est « faite » |
| N10 | Efface « Faite ✎ » sur la série du geste N8 | la série est rouverte, sa ligne redevient normale |
| N11 | Tape une date future dans « Faite ✎ » | refusé (« n'est pas encore passé ») |

## Bloc O — une nouvelle série tapée dans la grille (10 minutes)

La dernière ligne de la grille commence par « ➕ » : c'est un brouillon. Rien n'est créé tant que tu n'as pas tapé `ok`.

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| O1 | Ligne « ➕ » : tape le **chantier** (quelques lettres suffisent s'il n'y en a qu'un qui correspond), le **type**, une désignation, un délai (`3`), des heures (`12`) | ce que tu tapes reste écrit, même si la grille se redessine |
| O2 | Dans la colonne **N°** de cette ligne, tape `ok` | message « Série ajoutée : … Son numéro arrive tout seul, en 10 à 20 minutes ». Une ligne grise « ⏳… » apparaît au-dessus ; la ligne « ➕ » est vide de nouveau. Dans SÉRIES : une ligne de plus, « ⏳… » à la place du numéro |
| O3 | Appli, page **Séries d'atelier**, bouton **Numéroter les séries tapées dans le planning** | « 1 série numérotée : B00xx ». Dans SÉRIES et dans la grille : le vrai numéro, état « à planifier » |
| O4 | Refais O1 et O2 avec une autre série, **sans** toucher au bouton ; attends 10 à 20 minutes | elle reçoit son numéro toute seule (déclencheurs de TEST posés) : 10 minutes pour le serveur, puis le passage de la publication pour la grille |
| O5 | Place la série numérotée (une initiale dans un jour) | comme n'importe quelle série |
| O6 | Tape `ok` sans chantier, puis avec un type inventé | refusé, avec la raison ; rien n'est créé |
| O7 | Crée une série, puis **efface son « ⏳ »** dans la colonne N° avant qu'elle ait son numéro | « Série annulée (elle n'aura pas de numéro) » ; dans SÉRIES sa ligne est « annulée » |
| O8 | Essaie de taper une initiale ou un délai sur une ligne « ⏳ » | refusé : « Cette série attend son numéro » |

## Bloc Q — « Faite le » juste avant les cases de commande (10 minutes)

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| Q1 | Résultat du geste 1.6 (« Vérifier l'atelier ») | « ✅ Onglet SÉRIES : « Faite le » est maintenant juste avant les cases de commande (9e colonne). L'onglet d'avant est gardé dans la copie cachée « SÉRIES copie … » ». S'il dit que le serveur n'a pas signé : refais le geste 1.5, puis relance le menu |
| Q2 | Onglet SÉRIES | « Faite le » en colonne **I**, juste avant « Portes commandées » ; les dates des séries déjà faites y sont. L'ancienne colonne « Matériaux » est tout à droite de « Validée par », cachée |
| Q3 | Les autres colonnes | rien d'autre n'a bougé : « Portes commandées », « Vitrage commandé », PDF, « Demandée par », « Validée par », Remarque |
| Q4 | Tape une date dans « Faite le » d'une série | la série passe « faite », se grise dans PRÉVISION ATELIER |
| Q5 | Onglets **SÉRIES FAITES**, **À COMMANDER**, **COMMANDES** | pas de `#REF!`, pas de `#VALUE!` ; les séries faites sont listées avec leur date |
| Q6 | Appli : envoie une fiche de fabrication d'essai | sa ligne arrive dans SÉRIES, chaque valeur dans la bonne colonne |
| Q7 | Appli, un chantier → **Atelier** | une série faite y est « prête à charger », avec sa date |
| Q8 | Menu **Afficher les onglets cachés** | la copie « SÉRIES copie … » existe : c'est l'onglet d'avant. Tu la supprimeras dans une semaine |
| Q9 | *(peut sauter)* Le retour arrière : éditeur du planning de TEST, fonction **`remettreFaiteLeEnColonne15`** → ▶ ; puis menu **Vérifier l'atelier** | « Faite le » revient en colonne O ; « Vérifier l'atelier » dit qu'elle y reste (« tu l'y as remise »). Efface la case **C4** de RÉGLAGES ATELIER, relance le menu : elle repasse en colonne I |

Si Q2 ou Q3 n'est pas bon : **ne touche à rien** dans SÉRIES et dis-le-moi (la copie cachée contient tout).

## Bloc P — COMMANDES, la vue allégée (5 minutes) — peut sauter

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| P1 | Onglet COMMANDES | « N° devis », « Besoin », « Alerte » et « Bon » ne sont plus à l'écran (cachées, pas supprimées). « Reçu » est juste après « État », large, en vert |
| P2 | Une commande dont la livraison prévue est passée | sa ligne en rouge, son état en rouge gras |
| P3 | Coche **Reçu** | la ligne se grise, comme avant |

## Bloc R — les gestes de l'appli à refaire (15 minutes)

Pendant les essais de la 1.9 et de la 1.10, la copie d'essai de l'appli était restée en **10.8**. Ce qui se regardait **dans l'appli** n'a donc pas pu être vu ; ce qui se regardait dans le planning, dans les Sheets ou dans les mails reste bon.

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| R1 | *(ancien 26)* Compte de **poseur** : ouvre la fiche de fabrication | pas de case « Temps prévu » (elle y est avec ton compte) ; sous le bouton d'envoi : « Le numéro de série est donné à l'envoi. La fiche part au conducteur du chantier, qui la vérifie. » |
| R2 | *(ancien 27)* Toujours en poseur : envoie la fiche | « Série B00xx : fiche enregistrée. » ; tuile **Séries d'atelier** → « Mes fiches de fabrication » : la fiche avec son numéro et « Voir le PDF » |
| R3 | Ton compte, page **Séries d'atelier** | « Nouvelle série (fiche faite hors de l'appli) » avec la case **Précision** ; la liste « Dernières séries » ; le bouton « Numéroter les séries tapées dans le planning » |
| R4 | *(ancien L1)* Dans PRÉVISION ATELIER, change le délai de la série de R2 ; recharge la page Séries | la carte montre la semaine du planning, et « (demandée : semaine N) » |
| R5 | *(ancien L2)* Efface ce délai dans le planning ; recharge la page | « sans délai (demandée : semaine N) » |
| R6 | *(ancien S1)* Retape un délai dans le planning, puis, page Séries, **annule cette série** avec un motif | dans SÉRIES, la ligne passe « annulée » et sa semaine souhaitée est toujours celle que tu as tapée |
| R7 | *(anciens L3 et L4)* Onglet *Réglages* de l'appli : décoche « À commander (petit matériel) » ; accueil avec un compte de poseur ; puis recoche et recharge | décochée : pas de tuile « À commander » ; cochée : la tuile apparaît (c'est aussi le geste D0) |
| R8 | *(ancien L5)* Décoche ; téléphone hors réseau, ouvre « À commander » par son adresse, envoie une demande, remets le réseau | « pas encore en service : ce que tu envoies attend dans le téléphone » ; rien dans l'onglet *Demandes* ; recoche : la demande part |
| R9 | Si tu as un compte au rôle **Atelier** : ouvre la fiche de fabrication | la case « Temps prévu » est là |

## Bloc D — groupe B (40 minutes) — peut sauter, à faire avant de cocher l'interrupteur en production

« À commander » (le petit matériel) et le point du vendredi. Compte de **poseur** d'essai, appli « Loué ESSAI », « À propos » = **10.12** et **v11.12**.

| N° | Tu fais | Tu dois voir |
|---|---|---|
| D0 | Sheet « ChantierPro TEST », onglet *Réglages* : **coche** la ligne « À commander (petit matériel) ». Recharge l'appli | la tuile « À commander » apparaît sur l'accueil. Décochée : elle disparaît au chargement suivant |
| D1 | Onglet *Articles* : écris quatre articles sous le titre (`Vis 4×40`, `Embout de vissage`, `Cartouches silicone blanc`, `Éclisse alu`) | — |
| D2 | Téléphone : accueil → **À commander** | « À commander » est déjà choisi |
| D3 | Tape `vi` dans « Quoi ? », puis `ecl` | « Vis 4×40 » et « Embout de vissage » sont proposés ; puis « Éclisse alu » (sans accent tapé) |
| D4 | Touche « Vis 4×40 », écris `2 boîtes`, **Demander** | « ⏳ Demande notée », puis « ✓ Elle part dans le récapitulatif d'aujourd'hui (vers 15 h 45) » ; un gros bouton vert **Vis 4×40 — 2 boîtes** en haut |
| D5 | Touche ce bouton, change en `3 boîtes`, **Demander** ; fais trois autres demandes | les boutons s'ajoutent, **5 au plus** |
| D6 | **Outil en panne** : « Visseuse à choc », **Demander** | le second champ s'appelle « Précision (facultative) » |
| D7 | **Avec des gants, le clavier ouvert** | le champ remonte-t-il ? Vois-tu les propositions et **Demander** au-dessus du clavier ? Dis-moi ce qui gêne |
| D8 | **Mode avion** : rouvre « À commander », touche un bouton, **Demander** ; remets le réseau | « ⏳ En attente… » ; puis elle part seule ; dans l'onglet *Demandes*, **une seule** ligne pour elle |
| D9 | Commence une demande, **ferme l'appli sans toucher Demander**, rouvre | « Brouillon retrouvé » → **Restaurer** |
| D10 | **Décoche** l'interrupteur (D0), fais une demande au téléphone sans recharger l'appli, puis recoche | la page dit que « À commander » « n'est pas encore en service » ; la demande reste dans le téléphone, rien n'arrive dans l'onglet *Demandes* ; elle part seule une fois la case recochée |
| D11 | *(peut sauter)* Un second compte sur le même téléphone | il n'a **pas** les boutons du premier |
| D12 | Dans un chantier, **Signaler** | la phrase « Vis, consommables, outil en panne ? Utilise À commander » est en bas |
| D13 | Au PC, onglet *Demandes* : coche « Commandé » sur une ligne ; rouvre « À commander » au téléphone | « ✓ Commandé ». Décoche |
| D14 | Éditeur Apps Script **de la copie TEST** : fonction **`essaiPointDuVendredi`** → ▶ | le journal commence par `✅ Essai du point du vendredi (TEST) : mail envoyé à … seulement` |
| D15 | Lis le mail « [ESSAI] Point du vendredi … » dans Outlook **et** sur ton téléphone | les trois parties sont là et se lisent |

Si la tuile n'apparaît pas après D0, ou si le Sheet « ChantierPro TEST » n'a pas d'onglet *Demandes* : dis-le-moi, je lance l'installation.

## En fin de séance

Dis-moi « essais faits » : je retire les déclencheurs de TEST. Lance `arreterPublication` dans le projet de publication de TEST si tu ne veux pas qu'il tourne la nuit.

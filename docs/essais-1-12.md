# Feuille d'essais — Planning Loué 1.12 (serveur v11.12 et appli 10.12 inchangés)

> Pour Franck. Tout se fait sur **TEST**. Rien en production. Seulement **ce qui change** depuis la 1.11.
> **Seul le planning change** : pas d'envoi du serveur, pas de publication de la copie d'essai de l'appli (elle reste en 10.12).
> **Rien de tout cela n'a encore tourné chez Google** : c'est ta séance qui le dira. Si un geste ne donne pas ce qui est écrit, arrête-toi et envoie-moi une capture.

| Bloc | Quoi | Durée | Si le temps manque |
|---|---|---|---|
| 1 | Installation (**la publication d'abord**) | 10 min | à faire |
| T | Les séries absentes de la grille (diagnostic) et le délai relu | 10 min | T1 et T3 à faire |
| U | Plus de semaines à l'écran, la ligne « ➕ » | 10 min | à faire |
| V | Placer une série avant son numéro | 15 min | à faire |
| W | Une série faite encore placée | 5 min | peut sauter |
| D | Groupe B : « À commander » et le point du vendredi (feuille 1.11) | 40 min | peut sauter ; **à faire avant de cocher l'interrupteur en production** |

## Les empreintes à contrôler

| Quoi | Version | Empreinte |
|---|---|---|
| `A-COLLER-PLANNING/2-Programme-de-publication.gs` (**à coller en premier**) | Planning Loué 1.12 | `83af31bee4` |
| `A-COLLER-PLANNING/1-Programme-du-planning.gs` | Planning Loué 1.12 | `889eecbb9d` |
| Serveur de TEST (avec porte), inchangé | v11.12 | `f8aa0353e6` |
| Pages de l'appli, inchangées | 10.12 | `9c38524b3e` |

## Bloc 1 — installation (10 minutes)

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| 1.1 | Dis-moi « je commence » : je pose les déclencheurs de TEST | ma réponse |
| 1.2 | **Projet de publication de TEST** : colle `2-Programme-de-publication.gs`, Ctrl+S, puis lance **`installerPublication`** (tu avais lancé `arreterPublication` : il remet les minuteries) | « Version signée… Planning Loué 1.12 » |
| 1.3 | **Planning de TEST** : colle `1-Programme-du-planning.gs`, Ctrl+S, F5 | « À propos » : Planning Loué 1.12 |
| 1.4 | Menu **Vérifier l'atelier** | la grille de PRÉVISION ATELIER est refaite **sans la colonne Alerte** (12 colonnes à gauche) ; il n'y a plus de colonne vide tout à droite |

Si tu colles le planning **avant** la publication, ce n'est pas grave : la publication 1.11 attend (« grille d'une autre version ») jusqu'à ce que tu la recolles.

## Bloc T — les séries absentes de la grille, le délai (10 minutes)

Pour B0011 à B0014, **je n'ai pas trouvé la cause** : sur mon faux Google, une série arrivée dans SÉRIES apparaît toujours. J'ai corrigé une faiblesse certaine : avant, si un passage de la publication n'arrivait pas à redessiner la grille, il ne réessayait plus jamais pour cette liste de séries, sans rien dire. Maintenant il contrôle la grille **après** l'avoir dessinée, réessaie 3 fois et note la panne.

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| T1 | **Avant** le geste 1.4 si possible : projet de publication, lance **`verifierPublication`** | une ligne « Grille de la prévision d'atelier » : « à jour avec SÉRIES », ou « PAS à jour : 4 série(s) absente(s) (B0011, …) ». **Copie-moi cette ligne telle quelle**, avec la « dernière panne » si elle est écrite |
| T2 | Après le geste 1.4 | B0011 à B0014 sont dans la grille. S'il en manque, le haut du message de « Vérifier l'atelier » dit pourquoi : copie-le-moi |
| T3 | SÉRIES, ligne de B0002 (« 2027-s51 ») : relance **Vérifier l'atelier** | la case devient « 2027-S51 » et le message dit « vérifie l'année ». Tape **51** dans la case « Délai ✎ » de B0002 dans la grille : SÉRIES dit « 2026-S51 », la grille « S51 » |
| T4 | SÉRIES : tape **s52** dans la semaine souhaitée d'une autre série, puis ouvre PRÉVISION ATELIER | SÉRIES dit « 2026-S52 » ; la grille « S52 » |
| T5 | Crée une série depuis l'appli (page **Nouvelle série**), puis attends le passage de la publication (10 minutes au plus) **sans toucher au Sheet** | elle est dans la grille |

## Bloc U — plus de semaines à l'écran, la ligne « ➕ » (10 minutes)

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| U1 | Regarde la grille | plus de colonne Alerte ; Qté, Heures, Jours, Reste et Faite en petits caractères, plus étroites. Environ **13 jours de plus** à l'écran |
| U2 | Une série en alerte (« sans délai », par exemple) | sa case **N° est orange** ; la souris dessus montre la note « ⚠ sans délai ». Le témoin en haut à droite garde le résumé |
| U3 | Ligne « ➕ », case **Chantier** | une petite flèche : la liste des chantiers. Tape 3 lettres : la liste se réduit. Même chose pour la case **Type** |
| U4 | Ligne « ➕ » : tape un chantier qui n'est pas dans la liste, par exemple **SAV essai** ; un type ; **ok** dans N° | la série est créée (« ⏳ ») ; un petit message dit « n'est pas dans la liste des chantiers : gardé tel quel, sans numéro de chantier ». Pas de refus (un petit triangle rouge dans la case est normal : c'est Google qui signale un choix hors liste) |

## Bloc V — placer une série avant son numéro (15 minutes)

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| V1 | Ligne « ➕ » : un chantier, un type **Plinthes**, une désignation, **ok** | une ligne « ⏳a3f9 » (4 caractères au hasard) |
| V2 | Sur cette ligne, tape une initiale dans un jour d'une **semaine déjà créée** (S51 ou S52) | l'initiale passe noire en couleur du gars ; la charge du gars augmente ; la colonne Gars la montre. **L'onglet de la semaine ne montre rien** : c'est voulu (voir ma question) |
| V3 | Tape une initiale dans une **semaine pas encore créée** | même chose |
| V4 | Appli, page **Séries d'atelier**, bouton **Numéroter les séries tapées dans le planning** ; attends son « ✅ » (environ 2 minutes) | — |
| V5 | Clique dans une case vide de la grille et tape puis efface une lettre (ou menu **Vérifier l'atelier**) | la ligne porte son numéro (B00xx) ; ses initiales sont toujours là. Dans l'onglet de la semaine créée : « Préparation », la série dessous. Le jour de la semaine pas créée reste gardé (il sera écrit à « Créer la semaine suivante ») |
| V6 | Une autre série « ➕ » avec deux jours placés, puis efface son « ⏳ » dans N° | « Série annulée … Ses jours déjà placés (2) sont retirés. » La ligne quitte la grille |

## Bloc W — une série faite encore placée (5 minutes)

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| W1 | Une série placée **demain et après-demain** : tape **x** dans sa case « Faite ✎ » | elle se grise |
| W2 | Menu **Vérifier l'atelier** | une fenêtre « Séries faites ou annulées encore placées » : « • B00xx (faite) : 2 case(s) — … ». **Oui** : les deux jours sont retirés de la semaine. (Non : rien ne bouge) |

## Fin de séance

- Dis-moi « essais faits » : je retire les déclencheurs de TEST.
- Lance `arreterPublication` dans le projet de publication de TEST.

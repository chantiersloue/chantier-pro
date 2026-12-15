# Feuille d'essais — Planning Loué 1.19 (serveur v11.13 et appli 10.13 inchangés)

> Pour Franck. Seulement **ce qui change** depuis la 1.18. **Seul le planning change** : pas d'envoi du serveur, pas de publication de la copie d'essai de l'appli.
> **Rien de tout cela n'a encore tourné chez Google** : c'est ta séance qui le dira. Si un geste ne donne pas ce qui est écrit, arrête-toi et envoie-moi une capture.
> Tu peux faire ces essais sur TEST, ou directement sur ton vrai planning (seul le planning change, retour arrière simple : les fichiers 1.18). Les noms de chantiers et de gars ci-dessous sont des exemples.

| Bloc | Quoi | Durée | Si le temps manque |
|---|---|---|---|
| 1 | Installation (**la publication d'abord**) | 5 min | à faire |
| M | La mesure, **avant** de recoller (sur la 1.18) | 5 min | peut sauter |
| V | La saisie rapide à gauche | 10 min | V1 à V4 à faire |
| K | Le calendrier des absences | 20 min | K1 à K7 à faire |

## Les empreintes à contrôler

| Quoi | Version | Empreinte |
|---|---|---|
| `A-COLLER-PLANNING/2-Programme-de-publication.gs` (**à coller en premier**) | Planning Loué 1.19 | `0ba33e3be6` |
| `A-COLLER-PLANNING/1-Programme-du-planning.gs` | Planning Loué 1.19 | `bca0780668` |

## Bloc M — la mesure d'avant (5 minutes, peut sauter)

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| M1 | **Avant de recoller**, sur la 1.18 : dans PRÉVISION ATELIER, tape des heures sur une série, puis tout de suite une quantité sur une autre | note le temps à l'œil (environ 10 s) |
| M2 | Après le bloc 1 et le bloc V : Extensions → Apps Script → **Exécutions** (l'horloge à gauche) ; ouvre les dernières lignes « onEdit » | des lignes « prévision atelier, frappe (gauche) : … ms en tout, verrou … ms, ecriture … ms, calcul … ms ». **Copie-m'en 3 ou 4** : c'est la mesure réelle chez Google |

## Bloc 1 — installation (5 minutes)

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| 1.1 | **Termine ou vide la ligne « ➕ »** de PRÉVISION ATELIER | — |
| 1.2 | **Projet de publication** : colle `2-Programme-de-publication.gs`, Ctrl+S | l'empreinte en haut du fichier |
| 1.3 | **Planning** (Extensions → Apps Script) : colle `1-Programme-du-planning.gs`, Ctrl+S, puis **F5** sur le Sheet | « À propos » : Planning Loué 1.19 ; le menu a deux lignes de plus : « Calendrier des absences (créer ou compléter) » et « Calendrier : ajouter l'année suivante » |
| 1.4 | Menu **Vérifier l'atelier** | pas d'erreur |

## Bloc V — la saisie rapide à gauche (10 minutes)

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| V1 | PRÉVISION ATELIER : sur une série, tape des **heures** ; **tout de suite** (sans attendre), une **quantité** sur une autre série, puis un **délai** sur une troisième | chaque saisie passe **en gris** dès la frappe ; au bout de 8 à 10 s, **les trois** sont écrites (noir) et la grille est refaite **une fois** ; rien n'est perdu |
| V2 | Tape seulement une **quantité** (un nombre) | elle passe en noir en 1 à 2 s : pas de recalcul de la grille |
| V3 | Tape un **conducteur** (Cdt ✎) sur une série | pareil : rapide, sans recalcul |
| V4 | Ligne « ➕ » : tape vite le chantier, le type, la désignation, les heures, la Qté | rien n'est effacé, chaque case reste telle que tu l'as tapée ; puis « ok » dans N° : la série est créée avec tout |
| V5 | *(peut sauter)* Efface une quantité tapée | la grille est refaite, la quantité de la fiche revient |

## Bloc K — le calendrier des absences (20 minutes)

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| K1 | Menu **Calendrier des absences (créer ou compléter)** | l'onglet **CALENDRIER 2026-2027** s'ouvre : une ligne par gars (pose et atelier), une colonne par jour ouvré de fin août à fin août, la semaine (S36…) en ligne 2, la date (« lu 31/08 ») en ligne 3 ; fériés gris |
| K2 | Sur la ligne d'un gars de l'atelier, un jour de la **semaine prochaine** (semaine déjà créée), case **vide** dans la semaine : tape **f** | la case devient « **F** » sur fond coloré ; quelques secondes après, un message en bas à droite ; dans l'onglet de la semaine, sa case porte « **Formation** » |
| K3 | PRÉVISION ATELIER : tape l'initiale de ce gars ce jour-là sur une série | refusé : « … **est en formation ce jour-là** » ; la charge du haut compte ce jour en moins |
| K4 | Calendrier : un jour où la case de la semaine est **déjà remplie** (un chantier) : tape **c** | « C » ; message « … contient déjà … » ; **la case de la semaine n'est pas touchée** |
| K5 | Tape **E** un lundi d'une semaine **pas encore créée**, puis tire la **poignée** jusqu'au jeudi | 4 cases « E » ; la prévision refuse ce gars ces jours-là |
| K6 | Menu **Créer la semaine suivante** jusqu'à cette semaine | la case du gars porte « **École** » (à la place du chantier recopié) ; le message de fin le dit |
| K7 | Calendrier : **efface** le « F » de K2 | dans la semaine, « Formation » est retiré (la case redevient vide) |
| K8 | *(peut sauter)* Tape **½F** un jour vide | dans la semaine : « ½ Formation » en haut de la case |
| K9 | *(peut sauter)* Tape **zz** | message « Pas un code … » ; rien ne compte |
| K10 | *(peut sauter)* Tape **f** sur 5 jours d'affilée très vite | toutes prises ; la charge n'est refaite qu'une fois (un seul message « la charge … est refaite ») |
| K11 | *(peut sauter)* Menu **Calendrier : ajouter l'année suivante** | l'onglet **CALENDRIER 2027-2028** est créé **vide** (rien recopié) ; supprime-le ensuite si c'est un essai |

## Fin de séance

- Sur TEST : dis-moi « essais faits », je retire les déclencheurs ; lance `arreterPublication` dans le projet de publication de TEST.
- Envoie-moi les lignes de mesure du geste M2.

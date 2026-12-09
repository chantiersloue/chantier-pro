# Lot 19 — Placer une série depuis la charge (plan)

Demande de Franck du 09/12/2026 (idée n° 14) : depuis les séries « à planifier », choisir une série, un gars de l'atelier
et un jour de début ; le programme remplit les cases de ce gars dans le planning de l'atelier, sur le nombre de jours de
la prévision. **Les cases du planning restent la seule vérité** : on corrige ensuite à la main, et la charge se recalcule
d'après les cases. Jamais deux plannings qui se contredisent.

## 1. Ce que fait la commande

Menu « Planning Loué » → **« Placer une série… »** (dans le Sheet du planning, sur PC).

1. La série : celle de la ligne où se trouve le curseur dans l'onglet SÉRIES ; sinon le programme demande son numéro.
   Refusée si elle est « faite », « annulée » ou « à valider », ou si elle n'a pas de jours prévus (pas d'heures :
   le programme dit pourquoi — on peut alors donner un nombre de jours à la main).
2. Le gars : son nom, ou son début (« pa » → Paul M.) ; refusé s'il n'est pas à l'atelier ou si le début désigne
   deux gars.
3. Le jour de début : « 24/11 », « mardi », ou vide = le prochain jour ouvré.
4. Le programme **calcule sans rien écrire**, puis montre le résultat : « B0012 LES TILLEULS — Paul M. : mar. 24/11,
   mer. 25/11, jeu. 26/11 (3 jours). Écrire ? ». Rien n'est écrit avant le « Oui ».
5. Il écrit les cases, puis lance le recalcul habituel (états des séries, prévision de charge) — le même que
   celui d'une frappe à la main.

## 2. Les règles de placement

- **Combien de jours** : le « Reste » de la série = jours prévus (heures ÷ heures par jour, arrondi à la demi-journée
  supérieure — c'est le calcul qui existe déjà) − jours déjà placés dans les cases. Une demi-journée de reste occupe
  une case entière (une case ne sait pas dire « une demi-série »).
- **Ce qui est écrit dans une case** : exactement ce que donnerait la frappe « tâche + numéro » (la même fonction que
  la saisie rapide) : « Huisseries » puis « B0012 LES TILLEULS ». La tâche est celle du **type** de la série quand ce
  type est une tâche de la liste ; sinon la case ne porte que le numéro et le chantier.
- **Jours sautés** : samedi, dimanche, et toute case qui porte une absence entière (congés, absent, école, formation,
  férié… : la liste des absences qui existe déjà). Les fériés sont ceux écrits dans les cases : pas de calendrier à part.
- **Demi-absence** (« ½ Congés ») : la série est ajoutée dans la case ; elle compte pour la demi-journée qui reste.
- **Case déjà occupée par un autre travail** — les deux solutions, au choix à chaque placement (la question n'est
  posée que si le cas se présente) :
  - **A. « Sauter »** (proposé par défaut) : la série va au jour libre suivant ; les cases occupées ne sont pas touchées.
  - **B. « Ajouter »** : la série est ajoutée comme un bloc de plus dans la case ; la journée est alors partagée à parts
    égales (règle actuelle de la charge), donc la série s'étale sur plus de jours.
  Dans les deux cas, une case qui contient déjà cette série n'est pas réécrite : elle compte comme placée.
- **Semaine suivante** : si l'onglet de la semaine suivante existe, le placement continue dedans (même gars). S'il
  n'existe pas, ou si le gars n'y est pas : le programme s'arrête là et le dit (« il reste 2 jours à placer : crée la
  semaine suivante puis relance »). Il ne crée jamais une semaine lui-même.
- **Garde-fous** : 30 cases et 8 semaines au plus par commande ; chaque case est **relue juste avant d'être écrite**
  (si elle a changé depuis le calcul, elle est laissée et signalée) ; une semaine dont l'onglet n'est pas lisible arrête
  le placement ; la commande n'écrit que dans les cases du gars choisi.

## 3. Le « Reste » dans SÉRIES

Une colonne de plus à droite de « Jours placés » : **« Reste à placer (j) »** = jours prévus − jours placés, jamais sous
zéro ; vide quand la série n'a pas de jours prévus. Elle est recalculée avec les deux autres, d'après les cases. La zone
de charge de chaque semaine ne change pas.

## 4. Choix techniques comparés

| Question | Retenu | Écarté, et pourquoi |
|---|---|---|
| Où lancer | Un **menu** avec trois questions | Trois colonnes + une case à cocher dans SÉRIES : pas de message ni de confirmation possible pendant une frappe, 30 secondes au plus, et des colonnes de plus à ne pas toucher |
| Où est la vérité | Les **cases** seulement ; rien n'est mémorisé à part | Un tableau des placements : deux plannings qui se contrediraient dès la première correction à la main |
| Fériés | Ceux **écrits dans les cases** | Un calendrier des fériés dans le code : une seconde vérité, et des cas particuliers (pont, fermeture) |
| Demi-journée | Une case entière | Une part « ½ » devant une série : la charge ne lit les parts que pour les absences ; il faudrait changer la règle de charge |
| Semaine manquante | S'arrêter et le dire | La créer : la création d'une semaine recopie la précédente, c'est une décision de Franck |

## 5. Fichiers

- `planning/Placer.gs` (nouveau) : règles `ps…_` (aucun service de Google : calcul du placement) et `psg…_` (lecture
  des onglets, écriture des cases) ; dans le programme du planning seulement.
- `planning/Planning.gs` : l'entrée de menu et la commande.
- `planning/Series.gs`, `planning/Prevision.gs` : la colonne « Reste à placer (j) » (titre, installation, calcul).
- `tests/lot19-placer.test.js` (nouveau) ; `tests/lot17-prevision.test.js` (la colonne).
- `docs/guide-planning.md`, `docs/essais-atelier.md`, `CHANGELOG.md`, `DECISIONS.md`.

## 6. Tests prévus

Règles : jours prévus, reste, saut des absences et du week-end, demi-absence, case occupée (A et B), série déjà dans
la case, passage à la semaine suivante, semaine absente, gars absent de la semaine suivante, plafond de 30 cases,
texte écrit identique à la frappe. Dans le faux Sheet : rien n'est écrit sans « Oui » ; une case changée entre le
calcul et l'écriture est laissée ; le recalcul met à jour « Jours placés » et « Reste » ; relancée, la commande ne
place que le reste.

## 7. Risques et limites

- Les menus n'existent pas dans l'appli Google Sheets du téléphone : la commande est pour le PC.
- Les fenêtres de question (`ui.prompt`) ne se vérifient que chez Google : à essayer sur TEST.
- Une série sans heures prévues n'a pas de jours : la commande demande alors le nombre de jours.
- Annuler : effacer les cases à la main (ou Ctrl+Z) ; la charge suit.

## 8. Ce que Franck aura à faire

Recoller le programme du planning, relancer « Installer les séries d'atelier » (ajoute la colonne), puis essayer sur
TEST : une série de 3 jours sur un gars avec un congé au milieu, puis une série qui déborde sur la semaine suivante.

## 9. Après la critique (agent séparé, 09/12/2026) — ce qui a changé

- **Ce qui est écrit dans la case** : la ligne courte de la série seulement, celle de la frappe « b12 » (« B0012 Huiss. 901 » :
  le type y est déjà, en abrégé). Une ligne de tâche au-dessus aurait été comptée comme un second travail par la charge.
  Et la charge est corrigée : le titre tapé à la main au-dessus d'une série (« hui b12 ») n'est plus compté comme un autre travail.
- **Où se voit le reste** : dès la première case, la série devient « planifiée » et quitte la liste « à planifier ». Son reste
  se voit dans la colonne « Reste à placer » de SÉRIES **et** sur une ligne « Placées en partie » de la zone de charge de chaque semaine.
- **Fériés** : rien ne les écrivait dans les cases. La commande calcule les fériés français (fixes et de Pâques) et les saute.
- **Jamais dans le passé** ; un début aujourd'hui est signalé (la série passera « en cours »). Le jour se tape « 24/11 » (plus de nom de jour).
- **Le compte** suit exactement celui de la charge (même fonction) ; une case qui contient déjà la série n'est ni réécrite ni recomptée ;
  le reste est recalculé juste avant ; si le registre bouge pendant ce calcul, la commande s'arrête.
- **Solution B** : le message dit que les autres séries de la case comptent alors pour moins ; pas plus de 3 blocs dans une case.
- **Avant d'écrire** : la ligne est revérifiée (c'est toujours ce gars, à l'atelier), puis la case. Un nom écrit deux fois arrête la commande.
- **Après l'écriture** : présentation de la case, hauteur de ligne, couleurs, états des séries, charge, commandes — comme après une frappe.
- **Moins de questions** : le curseur sur une ligne de SÉRIES donne la série ; sur la case d'un gars de l'atelier, il donne le gars et le jour.
  Quand des cases sont occupées, une seule fenêtre montre les deux résultats (Oui = sauter, Non = ajouter).
- **Série sans jours prévus** : la commande demande le nombre de jours, pour cette fois seulement.
- **Livraison** : les DEUX programmes du planning sont à recoller (la charge est dans les deux).
- Verrou : Google ne garde pas le verrou des commandes pendant qu'une fenêtre est ouverte. Il est donc repris après le « Oui », et la série,
  chaque ligne et chaque case sont relues juste avant l'écriture.

## 10. Après la relecture indépendante du code (09/12/2026, un tour)

- **Dans la case** : la tâche puis la série (« Huisseries » / « B0012 Huiss. 901 »), comme demandé, quand le type de la série est une tâche de la liste.
- **Solution B (ajouter)** : la série est écrite au-dessus de ce qui était dans la case, pour qu'un texte déjà là (« Rangement ») ne devienne pas
  son titre (il aurait disparu de la charge, et la série aurait compté une journée entière).
- Le reste est recalculé par la commande (jours prévus − jours placés) ; la colonne « Reste à placer » n'est écrite que si elle porte son titre.
- Une case passée sous le curseur : la commande demande le jour au lieu de refuser.

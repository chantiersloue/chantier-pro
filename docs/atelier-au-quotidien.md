# L'atelier au quotidien (une page)

Pour le conducteur de travaux, au PC, dans le Sheet « Planning Loué » (planning 1.11). Le détail de chaque geste est dans `docs/guide-planning.md`.

## Créer une série

- **Depuis l'appli** : une fiche de fabrication envoyée reçoit son numéro tout de suite (**B0012**). Le conducteur du chantier en reçoit la copie par mail, avec le PDF.
- **Depuis le bureau, sans fiche** : onglet RÉGLAGES ATELIER → lien **Nouvelle série** (chantier, type, semaine souhaitée) → **Copier le numéro**.
- **Depuis PRÉVISION ATELIER** (en réunion) : sur la ligne **« ➕ »** tout en bas, tape le chantier et le type (et la désignation, le délai, les heures), puis **ok** dans la colonne N°. Un chantier hors liste (SAV) est accepté. Le numéro arrive tout seul en 10 à 20 minutes ; plus vite : appli, page **Séries**, bouton **Numéroter les séries tapées dans le planning**. **Tu peux la placer sans attendre** : tape les initiales sur sa ligne « ⏳ » ; l'onglet de la semaine la montre tout de suite (« ⏳a3f9 LE CHANTIER — désignation »), et le numéro la remplace quand il arrive.
- Une erreur ? Appli, page **Séries** → **Annuler**, avec un motif. Ne tape jamais un numéro toi-même dans l'onglet SÉRIES.

## La placer

- Onglet **PRÉVISION ATELIER** : sur la ligne de la série, tape **l'initiale du gars** dans la case du jour (« b » ; deux gars : « b+t »). Tire la poignée pour plusieurs jours. Efface la case pour retirer.
- L'initiale est prise **quand elle a sa couleur**. Sinon, retape-la.
- Plusieurs jours d'un coup : curseur sur la ligne de la série → menu **Placer une série…**
- Tu peux toujours écrire dans la semaine comme avant (« hui b12 ») : PRÉVISION ATELIER suit tout seul.
- Semaine pas encore créée : le placement est gardé, et écrit dans la semaine le jour où tu la crées.
- **Deux gars avec la même première lettre** : leurs initiales sont dans l'onglet SALARIÉS (« Ba », « Be »). Tape « ba », ou « ba+be » pour les deux. Tu peux changer une initiale ou une couleur dans SALARIÉS, puis menu **Vérifier l'atelier**.
- **Un coup de bourre** : menu **Renfort à l'atelier…** — le nom du poseur ou de l'intérimaire, puis les semaines (« 3 », ou « 3 à 5 »). Il est à l'atelier ces semaines-là seulement ; « 0 » pour arrêter. Jusqu'à 8 gars à l'atelier.

## Lire la charge

- En haut de PRÉVISION ATELIER, par gars et par semaine : **jours pris / jours disponibles** (absences, fériés et vendredis sans fabrication retirés). « 4/4 » : le gars est plein (« 5/5 » si le vendredi est fabriqué : réglage de RÉGLAGES ATELIER).
- **Reste à placer** : les jours des séries dont le délai tombe cette semaine-là ou avant, et qui ne sont pas encore placés. S'il dépasse ce qui reste de disponible, il faut décaler ou renforcer.
- Fond **jaune vif** : la semaine du délai. Fond **orange pâle** : les jours qu'il faut à la série, juste avant cette semaine (la fenêtre de fabrication). Initiale rouge : placée après son délai. Deux séries le même jour pour un gars : c'est permis, rien ne le signale.
- Initiale **grise** : reçue, pas encore écrite (quelques secondes). Noire : écrite dans la semaine. Tu peux taper plusieurs cases à la suite.
- Case **N° en orange** : la série a une alerte ; passe la souris dessus pour la lire : « ⚠ après délai », « ⚠ en retard sur le délai » (plus assez de jours avant la semaine du délai), « ⚠ matériel » (placée avant l'arrivée de sa commande), « ⚠ sans heures », « ⚠ sans délai » (pas de semaine souhaitée : en bas de son type).
- Série notée faite alors qu'elle est encore écrite dans des jours à venir : « Vérifier l'atelier » te propose de retirer ces jours (Oui / Non).
- Les lignes sont rangées **par type**, puis par délai. Colonne **Type** : le type de la série. Colonne **Désignation ✎** : la précision (bâtiment, étage, zone) — c'est elle qui distingue les séries d'un même chantier ; elle se tape ici.
- **« Délai ✎ » et « Heures ✎ »** se tapent ici : le délai (« 50 » ; effacé : la série descend en bas, « ⚠ sans délai ») et les heures prévues (planning 1.16 : ta valeur l'emporte sur la fiche et sur le calcul, sans rien effacer ; efface-la et les heures de la fiche, ou le calcul, reviennent. Elle est écrite dans SÉRIES, colonne AF « Heures (tapées dans le planning) »).
- **« Qté ✎ »** (planning 1.15) : un nombre seul (« 28 »), aussi sur la ligne « ➕ ». Il remplace à l'écran la quantité de la fiche de fab sans l'effacer ; efface-le et celle de la fiche revient. Il ne calcule pas d'heures (pas d'épaisseur) : tape les heures dans « Heures ✎ ». Il est écrit dans SÉRIES, colonne AE « Quantité (tapée dans le planning) ».
- Une série créée depuis l'appli apparaît toute seule, en 10 minutes au plus.
- En haut à droite : **« Rien à signaler. »** ou le nombre d'écarts. Un écart se corrige à la main, puis menu **Vérifier l'atelier**.

## Suivre les commandes

- **Une série de gaines techniques est finie** *(planning 1.32)* : note-la faite comme d'habitude. Ouvre ensuite **À COMMANDER** : tout en haut, la liste « SUITES À DONNER » te demande quoi faire des vantaux. Coche une case : **Créer la série** (on fabrique les vantaux), **Créer la commande** (on les achète) ou **Rien**.
- **Commander une série** : onglet **À COMMANDER**, coche **« Commandée »** sur sa ligne. La ligne est créée dans COMMANDES ; il te reste le fournisseur et le n° de commande. Rien à commander : coche **« Rien à commander »**. Une série **faite** reste dans la liste, en **vert**, tant que sa commande n’est pas partie ; **bleu** : placée, pas encore faite ; **noir** : pas placée ; **violet** : une saisie libre de la ligne « ➕ » (Portes ou Vitrage ; sur elle, « Rien à commander » annule la commande).
- Onglet **COMMANDES**, une ligne par commande (les autres familles se tapent comme avant : partie, tape **a** dans « Commandée le »). ARC reçu : **a**, puis la semaine de livraison. Reçue : coche **Reçu** et tape le **N° BL** (case orange pâle tant qu'il manque) ; avec un reliquat, écris-le : elle reste en haut, en orange.
- Une commande **en retard** a sa ligne en rouge. Les autres alertes (ARC manquant, livraison après le besoin, à envoyer) sont dans le point du lundi.
- En haut de COMMANDES : les commandes passées pas encore reçues, la plus ancienne en premier ; puis celles à commander ; puis les reçues ; les annulées en bas (rangées chaque nuit, à « Vérifier l'atelier », ou menu **Ranger les commandes**). Dans SÉRIES, les séries faites descendent sous les autres aux mêmes moments. **CDE REÇUES** : l'historique.
- Aucun programme n'envoie quoi que ce soit à un fournisseur.

## Finir une série

- Tape **x** dans la colonne **« Faite ✎ »** de PRÉVISION ATELIER (ou la date dans « Faite le » de SÉRIES). La série reste 15 jours dans la prévision, grisée. Dans SÉRIES, écris l'opérateur et le temps réalisé ; sept jours après, la ligne passe dans SÉRIES FAITES.
- **Le temps réalisé est le total de la série, tous gars confondus**, en heures (deux gars pendant 6 h : écris 12). C'est lui que lit le menu **Comparer prévu / réalisé…** pour corriger les temps par épaisseur ; ce menu ne regarde jamais l'opérateur.

## Imprimer l'affiche

- **Ctrl + Alt + Maj + 1** (pavé numérique), ou menu **Affiche A3 : vérifier, préparer, imprimer**. A3, paysage, **Imprimer**. À refaire après chaque changement de la semaine.

## Le lundi

1. Lis le **point atelier** (le mail du lundi, ou menu **Point atelier : aperçu**) : séries à planifier, en retard, commandes en alerte.
2. Ouvre PRÉVISION ATELIER : la semaine en cours est en bleu foncé. Regarde le témoin des écarts et le **reste à placer** des quatre semaines qui viennent.
3. Onglet COMMANDES : traite les lignes rouges (en retard).
4. Note **faites** (« x » dans « Faite ✎ ») les séries finies la semaine d'avant.

## Le vendredi

1. Menu **Créer la semaine suivante** si elle n'existe pas (les placements gardés s'y écrivent ; le message dit combien).
2. Menu **Vérifier l'atelier**, puis **Vérifier la semaine** de la semaine suivante.
3. Coche **Publier pour les gars** sur la semaine suivante.
4. Imprime l'affiche de la semaine suivante.

## Si quelque chose ne va pas

Menu **Vérifier l'atelier** : il redessine PRÉVISION ATELIER, remet les états des séries et liste ce qui est à regarder. Rien n'est jamais effacé tout seul.

# PRÉVISION ATELIER — maquette et plan (à lire en premier)

Demande de Franck du 09/12/2026 (bloc B des essais, point 6). Planning Loué **1.6**. État au 10/12/2026 : **construit**, testé contre le faux Google (42 tests), relu par un agent indépendant (1 point bloquant et 6 importants trouvés, tous corrigés : chapitre 10) ; **pas encore essayé chez Google**.
Tous les noms de ce document et de l'image sont inventés.

## 1. En deux phrases

Les zones à droite des onglets de semaine disparaissent ; tout l'atelier se pilote dans **un seul onglet, PRÉVISION ATELIER** :
une ligne par série à faire, une colonne par jour ouvré des 16 prochaines semaines, la charge de chaque gars en haut.
Ce que tu places dans cet onglet s'écrit dans la semaine, ce que tu changes dans la semaine se relit ici : **les deux vues disent toujours la même chose**.

## 2. La maquette

C'est la vraie grille que dessine le programme, avec des séries inventées :

![Maquette de l'onglet PRÉVISION ATELIER](prevision-atelier-maquette.png)

Ce qu'on y lit :

- **Ligne 1** : le mode d'emploi, et à droite le **témoin des écarts** (« Rien à signaler. », ou « ⚠ 2 écart(s) : … » en rouge).
- **Lignes 2 à 4** : les semaines (« S51 · 14/12 »), les dates, les jours. **La semaine en cours est en bleu foncé.** Un jour férié est grisé.
- **La charge, en haut, figée à l'écran** : une ligne par gars de l'atelier, avec son initiale et **sa couleur**. Pour chaque semaine : **jours pris / jours disponibles** (absences, congés et jours fériés retirés). Puis le total de l'atelier, puis le **reste à placer** des séries dont le délai tombe dans la semaine ou avant.
- **Une ligne par série à faire** (à planifier, planifiée, en cours), triée par délai puis par numéro. Une série faite ou annulée quitte la liste.
- **Colonnes de gauche** (écrites par le programme, rien à y taper) : conducteur du chantier (son prénom), chantier, désignation (le type), délai (la semaine souhaitée), quantité, n° de série, gars déjà placés, heures prévues, jours prévus, reste à placer en jours, alerte.
- **Colonnes de droite** : un jour ouvré par colonne, 16 semaines. **La semaine du délai de chaque série a un fond jaune clair.**
- **Dans une case de jour** : l'initiale du gars qui fait la série ce jour-là, sur sa couleur. Deux gars : « +B+T ». « T½ » : ce jour-là, Thomas partage sa journée avec un autre travail.
- **Signalé, dans la colonne Alerte** : « ⚠ après délai » (un jour placé après la semaine du délai : son initiale est en rouge gras), « ⚠ matériel » (la série est placée avant l'arrivée de sa commande, d'après COMMANDES), « ⚠ sans heures » (pas d'heures prévues : la charge compte une journée par case), « ⚠ non versé » (voir les écarts).
- **Initiales** : la plus courte écriture qui distingue les gars (Bastien « B », Thomas « T » ; avec Thomas et Tom : « TH » et « TO »). Tu peux taper le début du prénom : le programme réécrit l'initiale.

## 3. Les gestes

| Tu veux… | Tu fais… | Ce qui se passe |
|---|---|---|
| Placer une série un jour | dans PRÉVISION ATELIER, tape l'initiale du gars dans la case du jour (ou copie-colle, ou tire la poignée sur plusieurs jours) | semaine déjà créée : la case du gars reçoit « Huisseries / B0012 Huiss. 901 » ; semaine pas encore créée : le placement est gardé |
| Retirer une série d'un jour | efface la case | la série est retirée de la case du gars ; les autres travaux de la case restent |
| Changer de gars | tape l'autre initiale | retirée chez l'un, ajoutée chez l'autre |
| Deux gars le même jour | tape « b+t » | écrite chez les deux |
| Placer une série d'un coup | curseur sur la ligne de la série (sur un jour : c'est le premier jour), menu **Placer une série…** | comme avant (autant de jours que le reste à placer, fériés et absences sautés), et la commande **continue dans les semaines pas encore créées** |
| Placer sur des jours choisis | sélectionne plusieurs cases de jours d'une série, menu **Placer une série…** | le programme demande le gars et remplit ces jours-là |
| Affiner dans la semaine | tape, déplace ou efface dans l'onglet de la semaine, comme avant (« hui b12 ») | PRÉVISION ATELIER se met à jour tout seul |
| Créer la semaine suivante | menu habituel | les placements gardés pour cette semaine sont écrits dans les cases des gars ; le message dit combien |
| Contrôler | menu **Vérifier l'atelier** | redessine l'onglet en entier, verse ce qui doit l'être, et liste les écarts |
| Reprendre ton Excel | colle une liste « n° de série, gars, jour » dans un onglet REPRISE, menu **Reprendre une liste de placements…** | chaque jour est placé (ou gardé) ; ce qui n'est pas pris est dit ; relancée, la commande n'écrit rien deux fois |

**Une initiale est prise quand elle a sa couleur.** Après ta frappe, la case se remet au propre en une à trois secondes : majuscule, couleur du gars. Une initiale restée sans couleur n'a pas été prise (tu as tapé pendant que le programme travaillait) : retape-la. Le témoin en haut le dit (« ⏳ 1 case(s) en attente ») ; au bout d'une minute, ta frappe suivante remet la grille à ce que disent les semaines.

**Ne déplace pas une case en la glissant ou par couper-coller** : Google ne prévient le programme que pour la case d'arrivée. Efface la case de départ, tape l'initiale dans la case d'arrivée.

**Ce qui est refusé, avec un message en bas de l'écran** (la case reprend ce qu'elle montrait) : un jour passé (il se corrige dans l'onglet de sa semaine), un jour férié, un jour où le gars est absent toute la journée, une initiale inconnue, une case qui contient déjà 3 travaux, la semaine en cours si son onglet n'existe pas.

## 4. La règle quand les deux vues ne sont pas d'accord

**Une seule vérité par semaine, jamais deux copies.**

- Semaine **déjà créée** : c'est **l'onglet de la semaine qui fait foi**. PRÉVISION ATELIER en est le reflet. Une saisie dans PRÉVISION ATELIER est exécutée tout de suite dans la case du gars, puis la grille est redessinée d'après les semaines. La dernière saisie gagne donc, où qu'elle soit faite, mais elle n'est rangée qu'à un seul endroit.
- Semaine **pas encore créée** : les placements sont gardés dans un onglet technique, **PLACEMENTS À VENIR** (une ligne = une série, un jour, un gars), caché avec les autres onglets techniques. Ils comptent dans l'état de la série (« planifiée »), dans ses jours placés et dans la charge. Le jour où la semaine est créée, ils sont écrits dans ses cases et retirés de cet onglet.
- **Comment la série est écrite dans une case** : case vide → la tâche puis la série ; case qui ne contient que le titre de la tâche → la série dessous ; case déjà occupée → la série **au-dessus** de ce qui y est (journée partagée). Au retrait : les lignes de la série partent, et son titre s'il ne sert plus ; tout le reste est gardé.
- **Les écarts** (témoin en haut de l'onglet, et liste complète dans « Vérifier l'atelier ») : un placement gardé qui n'a pas pu être écrit dans sa semaine (le gars n'y est pas, la case est pleine) ; un placement gardé pour un gars qui n'est plus à l'atelier ; un gars absent ce jour-là ; une ligne illisible de PLACEMENTS À VENIR ; une série **annulée ou faite encore écrite** dans une case à venir ; un placement gardé pour un **jour déjà passé** (sa semaine a été créée après coup : il n'est jamais écrit dans le passé) ; **un seul des deux programmes recollé**. Un écart n'est **jamais compté** et **jamais effacé tout seul** : tu corriges, le calcul suivant le reprend.

Solutions écartées : garder deux copies et comparer (il faudrait trancher à la main à chaque écart, et un écart oublié fausse la charge) ; « dernière saisie gagnante » avec une date par case (fragile dès qu'on colle ou qu'on tire une poignée).

## 5. Ce qui change dans le Sheet

- **Onglets de semaine** : les colonnes J et suivantes (SÉRIES À PLANIFIER, Séries de la semaine, Cde portes / Cde vitrage, Charge de l'atelier) sont **retirées** par « Vérifier l'atelier » et ne sont plus jamais écrites. Une zone n'est retirée que si elle porte encore son titre ; **ses colonnes (de J à AD) sont alors vidées sur toute la hauteur** : si tu as écrit des notes à droite du planning dans ces colonnes, déplace-les avant. Le décalage au défilement disparaît avec les zones.
- **Nouvel onglet PRÉVISION ATELIER** (visible, en tête) et **nouvel onglet technique PLACEMENTS À VENIR** (caché). Créés par « Vérifier l'atelier » ou « Installer les séries d'atelier », jamais par une simple frappe.
- **Onglet LISTES** : une colonne de plus, tout à droite (colonne P), « Conducteur », recopiée chaque nuit depuis l'appli avec la liste des chantiers. Elle ne sert qu'à la colonne « Cdt ».
- **Onglet SÉRIES** : mêmes colonnes. « Planifiée », « jours placés » et « reste » comptent maintenant aussi les placements des semaines pas encore créées.
- **La charge compte autrement** (voir la question 1) : une case ne compte jamais plus que sa part de journée.
- **Le point du lundi** : la rubrique « fiches à valider » devient « anciennes fiches à valider » (l'étape n'existe plus).
- **Le menu** : une commande de plus, « Reprendre une liste de placements… ».

## 6. Les choix techniques (comparés)

| Choix | Solution retenue | Solution écartée | Pourquoi |
|---|---|---|---|
| Où garder les placements des semaines pas créées | un onglet technique (liste série / jour / gars) | les cases de PRÉVISION ATELIER elles-mêmes | l'onglet de travail peut être trié, collé, abîmé : il doit pouvoir être redessiné entièrement sans rien perdre |
| Saisie | initiale du gars dans la case, plus le menu « Placer » | une fenêtre à chaque placement | une frappe par jour, copier-coller et poignée de recopie marchent ; aucune fenêtre ne peut s'ouvrir sur une simple frappe (règle de Google) |
| Mise à jour | la grille est recalculée après chaque changement de l'atelier ; **seuls les morceaux qui changent sont écrits** | des formules ; ou tout réécrire à chaque frappe | des formules sur 80 colonnes ralentiraient tout le Sheet et ne savent pas écrire dans une semaine ; tout réécrire effacerait ce que tu tapes pendant ce temps |
| Deux saisies en même temps | verrou du document ; l'onglet est relu après le verrou, et une saisie est refusée si les lignes ont bougé entre-temps | faire confiance à la position de la case | sans cela, une série arrivée entre-temps décalerait les lignes et la saisie irait sur la mauvaise série |
| Absences des semaines pas créées | lues dans le journal ABSENCES (les demandes acceptées de l'appli) | 5 jours par gars sans regarder | une absence acceptée dans trois semaines doit déjà réduire le disponible |
| Signal « avant le matériel » | sur la ligne de la série (le signal ⚠ déjà calculé par COMMANDES) | case par case | COMMANDES ne donne qu'une semaine estimée ; un signal par série suffit pour décider |
| Les deux programmes | un fichier commun (`PrevisionAtelier.gs`) qui lit et dessine ; un fichier du seul programme du planning (`PrevisionSaisie.gs`) qui écrit dans les semaines | tout dans un fichier | le programme de publication (la nuit) redessine la grille et compte les placements à venir, mais **n'écrit jamais dans une semaine** |

## 7. Garde-fous

- **Les deux programmes doivent être recollés ensemble en 1.6.** Le programme de publication signe son passage (case F1 de PLACEMENTS À VENIR) ; il la signe aussi quand tu lances `verifierPublication`, juste après l'avoir recollé. S'il est resté à l'ancienne version (son calcul de nuit ne compterait pas les placements à venir), **le témoin de la grille le dit dès le lendemain**, et « Vérifier l'atelier » aussi.
- **Une colonne ajoutée ou retirée dans l'onglet** décalerait tous les jours : la saisie est refusée, l'onglet est redessiné, et un message le dit.
- **Jamais dans le passé** depuis PRÉVISION ATELIER ; un placement gardé ne fait jamais passer une série « en cours ».
- **Le lundi matin**, la fenêtre de 16 semaines avance : la grille est redessinée à l'ouverture du Sheet et par le passage de nuit. Une frappe faite sur une grille pas encore avancée est refusée, la grille se met à jour, tu retapes.
- **Limites** : 400 cases par collage, 60 cases écrites par saisie dans des semaines créées, 300 séries, 16 semaines affichées (un placement repris plus loin est gardé et compté ; il apparaît quand sa semaine entre dans l'onglet).
- **Retour arrière** : recoller les programmes 1.5. L'onglet PRÉVISION ATELIER ne bouge plus ; les placements déjà écrits dans les semaines y restent ; ceux de PLACEMENTS À VENIR ne sont plus comptés (ils ne sont pas perdus). Les zones à droite des semaines sont reposées par « Vérifier l'atelier » de la 1.5.

## 8. Ce que tu devras faire

1. Recoller **les deux** programmes (1.6) : planning de TEST, et projet de publication de TEST. Les empreintes sont dans le compte rendu.
2. Menu **Vérifier l'atelier** : crée PRÉVISION ATELIER et PLACEMENTS À VENIR, retire les zones à droite des semaines.
3. Dans le projet de publication : lance **`verifierPublication`** (il signe sa version dans le planning).
4. Faire les gestes du bloc « E » de `docs/essais-atelier.md`.

## 9. Questions (aucune ne bloque ; le choix déjà fait est entre parenthèses)

1. **La charge** : avant, une série de 3 jours écrite dans une seule case chargeait le gars de 3 jours cette semaine-là. Maintenant, une case compte au plus pour sa journée : 1 jour pris, et les 2 autres dans « reste à placer ». C'est la suite de ta décision « une série placée en partie reste à planifier pour son reste ». D'accord ? (oui)
2. **16 semaines** : le haut de ta fourchette. Moins de colonnes = onglet plus léger. (16)
3. **Colonne « Cdt »** : le prénom du conducteur du chantier, recopié de l'appli. Une seule lettre, comme dans ton Excel ? (prénom)
4. **La charge figée en haut** prend une ligne par gars. La préfères-tu en bas ? (en haut)
5. **Une couleur par gars** : fixée par son rang dans l'atelier de la dernière semaine. Veux-tu choisir les couleurs dans LISTES ? (non)
6. **« +B+T »** : le « + » devant évite que Sheets propose autre chose en cours de frappe. Si la saisie semi-automatique de Sheets gêne quand même, il faudra la décocher (menu Outils → Saisie semi-automatique). À voir pendant tes essais.
7. **Fériés travaillés** : aujourd'hui seul le lundi de Pentecôte se règle. Y a-t-il d'autres jours fériés où l'atelier travaille ?

**Réponses de Franck (10/12/2026)** : 1 oui (une case compte au plus une journée) ; 2 à 5 : OK (16 semaines, le prénom, la charge en haut, une couleur fixe par gars) ; 7 : aucun autre férié travaillé que le lundi de Pentecôte (déjà réglable). Corrections demandées, faites dans le **planning 1.7** : la colonne « Désignation » montre le type **et la précision** de la fiche (bâtiment, étage, zone) ; une série sans semaine souhaitée reste en bas de la liste, avec l'alerte « ⚠ sans délai » ; **pas de fabrication le vendredi**, réglable (RÉGLAGES ATELIER, « Fabrication à l'atelier le vendredi : oui ou non », posé à « non »).

## 10. Ce que la relecture indépendante a trouvé (10/12/2026, un tour)

Corrigé, avec un test pour chaque point :

1. **(bloquant) Une case restée « en attente » n'était jamais rattrapée** (case glissée, frappe refusée parce que le programme était occupé) : les deux vues pouvaient différer sans que rien le dise. Maintenant le témoin compte les cases en attente, et au bout d'une minute la grille est remise à ce que disent les semaines.
2. **Une colonne insérée dans l'onglet** faisait écrire la série le mauvais jour : la date en tête de chaque colonne tapée est maintenant contrôlée.
3. **Un placement gardé pouvait être écrit dans un jour passé** (semaine créée après coup) et faire passer la série « en cours » : il ne l'est plus, il est signalé.
4. **Une frappe dans une semaine recalculait sans verrou** pendant qu'une saisie était traitée dans la grille : le calcul attend son tour (15 secondes au plus ; sinon il ne touche pas à la grille, qui est redessinée à la saisie suivante).
5. **Retour de congés** (aucune semaine créée depuis la semaine dernière) : la grille n'avait plus de gars. Ils viennent maintenant du dernier onglet de semaine.
6. **Un seul des deux programmes recollé** : le témoin de la grille le dit.

Plus petit, corrigé aussi : les initiales bien centrées sur toutes les lignes ; « Vérifier l'atelier » remet les cases des jours en texte ; le refus d'une initiale dit lesquelles existent ; avec plus de 300 séries, ce sont les plus urgentes qui sont montrées.

**Connu, pas corrigé** (rare ; dit ici pour que tu ne sois pas surpris) :

- une série tapée **dans une semaine** un jour férié est montrée dans la grille mais ne compte pas dans la charge (depuis la grille, c'est refusé) ;
- une case qui ne contenait que le titre « Huisseries » : si tu y ajoutes puis retires une série depuis la grille, le titre part avec ;
- un gars retiré de l'atelier dont il reste un placement gardé est montré par ses trois premières lettres ;
- à la création d'une semaine, un placement gardé est écrit même si une absence acceptée vient d'arriver ce jour-là (le passage de nuit inscrit l'absence dans la case, la série reste dessous).

**À mesurer pendant tes essais** (seul Google peut le dire) : le temps entre ta frappe et la couleur (le relecteur estime 4 à 10 secondes dans le pire cas : dis-moi ce que tu vois, je sais où gagner du temps) ; ce que fait Google quand tu glisses une case ou que tu fais Ctrl+Z dans la grille.

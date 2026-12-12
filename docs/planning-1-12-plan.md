# Planning 1.12 — plan du point 7 : placer une série avant qu'elle ait son numéro

Plan écrit le 11/12/2026, à faire critiquer par un agent séparé avant toute construction (méthode `boucle-controle`).
Les autres points de la 1.12 (séries absentes de la grille, délai mal lu, colonne « Alerte » retirée, listes de choix,
chantier hors liste, série faite encore placée) sont de petites corrections : ils sont décrits dans `DECISIONS.md`.

## La demande de Franck (mot pour mot)

> O5 / O8 — PLACER UNE SÉRIE AVANT SON NUMÉRO : en réunion, je dois pouvoir affecter tout de suite une série que je
> viens de taper, sans attendre son numéro. Les jours placés sur une ligne « ⏳ » sont gardés ; dans les semaines, la
> case porte le titre et « ⏳ chantier — désignation » ; quand le numéro arrive, il remplace le « ⏳ » partout, sans
> rien perdre. Plan d'abord, critiqué.

## Ce qui existe (planning 1.11)

- Une série tapée sur la ligne « ➕ » de PRÉVISION ATELIER devient, au « ok », UNE ligne de SÉRIES : la case « N° » porte
  une étiquette « ⏳a3f9 » (4 caractères tirés de l'identifiant), la « Réf. » vaut `PLN-<identifiant>`, l'état est vide.
- Seul le serveur de l'appli donne les numéros (`serNumeroterPlanning_`, passage des 10 minutes ou bouton de la page
  Séries) : il remplace l'étiquette par « B00xx » dans SÉRIES et met l'état « à planifier ». **Cela ne change pas.**
- Dans la grille, les lignes « ⏳ » sont dessinées en bas, juste au-dessus de la ligne « ➕ », toutes grises : on ne
  peut rien y taper, sauf effacer le « ⏳ » de « N° » pour annuler la série.
- Une série numérotée est reconnue dans une case de semaine par son numéro en tête de ligne (`srLireNumero_`,
  `srSerieDe_`), et dans PLACEMENTS À VENIR (les semaines pas encore créées) par sa colonne « numéro ».

## Deux solutions comparées

**A. L'étiquette sert de numéro provisoire (retenue).** La case de semaine reçoit « Titre » puis
« ⏳a3f9 LES LILAS — Bât. A ». L'étiquette est une clé : le programme sait à quelle ligne de SÉRIES elle renvoie.
Quand le numéro arrive, la référence `PLN-…` de la ligne permet de retrouver l'étiquette (elle en est tirée) : le
programme sait donc pour toujours que « ⏳a3f9 » = « B0015 ».

**B. Sans clé : « ⏳ LES LILAS — Bât. A », retrouvé par le texte.** Plus joli, mais deux séries du même chantier, un
texte coupé ou corrigé à la main, et le lien est perdu : une série placée se retrouverait sans ses jours. Écartée :
« sans rien perdre » ne serait pas tenu.

**C. Donner le numéro tout de suite depuis le planning.** Écartée en 1.11 (deux programmes qui numérotent = risque de
doublon) ; rien de nouveau.

## Le dessin retenu (solution A)

### 1. Une seule règle de reconnaissance

- Nouvelle règle `srLireAttente_(texte)` : une étiquette en tête de ligne, `⏳` suivi de 4 caractères `0-9a-f`, puis
  une fin de mot. `srLireNumero_` ne change pas (46 appels, tous pour de vrais numéros).
- Le registre lu (`srgRegistre_`) reçoit, dans `parNumero`, en plus des numéros :
  - pour une ligne **qui attend** (réf. `PLN-`, numéro « ⏳… », pas annulée) : `parNumero['⏳a3f9']` = une série
    provisoire `{ numero: '⏳a3f9', chantier, type, precision, attente: true }` ;
  - pour une ligne `PLN-` **déjà numérotée** : `parNumero['⏳a3f9']` = **la même fiche que** `parNumero['B0015']`
    (un simple renvoi). L'étiquette est recalculée depuis la référence, comme à la création.
  - Une ligne qui attend l'emporte sur un renvoi (cas d'une étiquette déjà portée autrefois).
- `srSerieDe_(ligne, registre)` — la seule porte par où une case de semaine est lue — reconnaît un numéro **ou** une
  étiquette. Tout ce qui s'appuie dessus suit sans autre changement : placements (`srPlacements_`), contenu d'une case
  (`pvCase_`), charge (`pvCharge_`), ajout et retrait d'une série dans une case (`paAjouter_`, `paRetirer_`), nettoyage
  des titres restés seuls.
- Conséquence voulue : **tant que le texte « ⏳a3f9 … » n'est pas encore réécrit, il compte déjà pour B0015.** Rien
  n'est perdu si la réécriture tarde ou échoue.

### 2. Taper une initiale sur une ligne « ⏳ »

- Dans la saisie de la grille (`PrevisionSaisie.gs`), une case de jour d'une ligne « ⏳ » est traitée comme celle
  d'une série numérotée, avec l'étiquette pour clé (photo, accusé de réception, file d'attente, écriture).
- Dans la case de semaine : le titre du type (`srTitre_`), puis « ⏳a3f9 » + le chantier (14 caractères au plus) +
  « — » + la désignation (20 caractères au plus). Une semaine pas encore créée : la ligne de PLACEMENTS À VENIR porte
  l'étiquette dans sa colonne « numéro ».
- Si le numéro est arrivé entre la frappe et l'écriture, le renvoi fait écrire directement « B0015 … ».
- Le délai et les heures d'une ligne « ⏳ » restent non modifiables tant qu'elle n'a pas son numéro (ils se tapent
  sur la ligne « ➕ », avant le « ok »). Le menu « Placer une série » ne propose que les séries numérotées.
- Les lignes « ⏳ » restent en bas de la grille, au-dessus de la ligne « ➕ » (on place là où on vient de taper).
  Leurs cases de jours sont blanches, avec la couleur du gars ; leurs jours et leur reste à placer sont calculés
  d'après les heures tapées. Elles comptent dans la charge des gars.

### 3. Quand le numéro arrive

- **Tout de suite, sans rien écrire** : le renvoi de l'étiquette vers le numéro fait compter les jours placés pour
  B0015 (état « planifiée », « Prévu », charge, grille), dans les deux programmes.
- **Le texte est réécrit par le programme du planning seulement** (le programme de publication n'écrit jamais dans une
  case de semaine), au premier calcul qu'il fait avec le verrou du document (une frappe, l'ouverture du Sheet,
  « Vérifier l'atelier ») :
  - dans les semaines déjà lues par le calcul, chaque ligne « ⏳a3f9 … » dont l'étiquette renvoie à une série
    numérotée devient le texte court habituel (« B0015 Plinthes 901 ») ; la lecture se fait en mémoire, l'écriture
    seulement sur les cases concernées (une série placée : quelques cases) ;
  - dans PLACEMENTS À VENIR, la colonne « numéro » est réécrite avec le numéro (la réécriture de cet onglet existe déjà
    à chaque calcul du programme du planning ; il suffit que la relecture traduise l'étiquette).
- Entre le passage du serveur et le premier calcul du programme du planning, une semaine publiée (PDF, affiche)
  montre encore « ⏳a3f9 LES LILAS — Bât. A » : c'est lisible par les gars, et corrigé à la frappe suivante.

### 4. Annuler une série qui attend et qui est déjà placée

- Annulée depuis la grille (son « ⏳ » effacé dans « N° ») : ses lignes sont retirées des cases de semaine d'aujourd'hui
  et à venir (et son titre s'il reste seul), ses lignes de PLACEMENTS À VENIR aussi. C'est le geste de Franck, sur une
  série créée quelques minutes plus tôt.
- Passée « annulée » à la main dans SÉRIES : l'étiquette ne renvoie plus à rien ; « Vérifier l'atelier » signale les
  lignes « ⏳… » orphelines (rien n'est retiré tout seul).

### 5. Jamais deux séries pour une étiquette

- À la création, l'étiquette tirée ne doit être celle d'AUCUNE ligne `PLN-` du registre (en attente ou déjà numérotée),
  et plus seulement celle des lignes en attente. 65 536 étiquettes possibles, quelques centaines de lignes au plus.
- Les lignes de SÉRIES ne sont jamais supprimées : le renvoi reste vrai pour toujours.

## Ce qui ne change pas

- Le serveur (v11.12) et l'appli (10.12) : aucune ligne. Seul le serveur numérote ; jamais deux fois le même numéro.
- Aucune ligne de SÉRIES ni de COMMANDES n'est supprimée ni déplacée.
- Le programme de publication n'écrit toujours pas dans les cases de semaine.

## Risques repérés

1. **Un texte « ⏳a3f9 » tapé à la main dans une case** : il n'est une série que si l'étiquette est dans le registre ;
   sinon c'est un texte libre, comme aujourd'hui.
2. **La case technique « ⏳ N case(s) en attente »** et l'accusé de réception gris de la grille utilisent le même
   sablier, mais dans la grille, pas dans les semaines : `srLireAttente_` exige les 4 caractères collés.
3. **Le calcul des états** (`srCalculer_`) ne regarde que les lignes numérotées : une ligne qui attend garde son état
   vide ; au numéro, le serveur écrit « à planifier » et le calcul suivant la passe « planifiée ».
4. **La file d'attente des saisies** garde « telle série, tel jour » : la clé peut être une étiquette ; au moment
   d'écrire, elle est traduite par le registre du moment.
5. **Temps** : la réécriture ne lit rien de plus (les semaines sont déjà lues) ; elle écrit quelques cases, une seule
   fois par série.

## Tests prévus (faux Google)

- Initiale tapée sur une ligne « ⏳ » : case de semaine (titre + ligne « ⏳ »), semaine pas créée (PLACEMENTS À VENIR),
  charge du gars, jours placés et reste de la ligne, deux séries du même type le même jour (un seul titre).
- Numéro arrivé : avant toute frappe, le programme de publication compte déjà les jours pour B00xx (état
  « planifiée ») sans rien écrire dans les semaines ; à la frappe suivante, les cases et PLACEMENTS À VENIR portent
  « B00xx … » ; rien n'est en double, rien n'est perdu.
- Numéro arrivé entre la frappe et l'écriture (file d'attente).
- Annulation d'une série qui attend et qui est placée : cases et mémoire nettoyées, titre seul retiré.
- Étiquette déjà portée par une ancienne ligne numérotée : jamais retirée au sort.
- Une ligne « ⏳zzzz » tapée à la main, inconnue : reste un texte libre ; signalée par « Vérifier l'atelier ».
- Les 115 tests de la prévision et les tests du serveur continuent de passer.

## Après la critique indépendante (11/12/2026) : le dessin CONSTRUIT

La critique a trouvé trois points bloquants dans la solution A, tous dus au texte provisoire « ⏳a3f9 … » écrit dans une case de
semaine : la mémoire qui ne le reconnaît pas (jours perdus), le retrait d'une initiale qui ne retire rien, et surtout le risque que
ce texte soit pris pour une AUTRE série (« ⏳a3f9 LES LILAS — B2 » lu comme la série B2).

**Dessin construit : rien de provisoire n'est jamais écrit dans une case de semaine.**

1. L'étiquette « ⏳a3f9 » est un numéro provisoire, toujours tiré de la référence de la ligne (`PLN-a3f9…`) : `srEtiquettes_`,
   `srLireAttente_`, `srEtiquetteDeRef_`. Le registre la connaît : fiche à part tant que la série attend, renvoi vers la fiche de
   la série dès qu'elle a son numéro (la ligne numérotée l'emporte sur une copie).
2. Une initiale tapée sur une ligne « ⏳ » va TOUJOURS dans PLACEMENTS À VENIR, sous l'étiquette, même si la semaine existe.
3. Ces jours comptent tout de suite : la grille montre l'initiale et sa couleur, la colonne « Gars » aussi, et la charge du gars
   les compte (pour une semaine créée, la ligne est ajoutée en mémoire à ce qui a été lu, jamais dans le Sheet).
4. Quand le numéro arrive : au passage de la publication, la ligne porte son numéro et garde ses jours ; au premier calcul du
   programme du planning (une frappe, l'ouverture de l'onglet, « Vérifier l'atelier »), les jours des semaines créées sont écrits
   dans leur case (« Préparation / B0200 … ») et quittent la mémoire. Les jours des semaines pas encore créées restent gardés.
5. Annuler (effacer le « ⏳ » dans N°) : la série est reconnue à l'étiquette effacée (donnée par Google), sinon à son chantier, son
   type et sa désignation ; jamais à sa place. Ses jours gardés sont retirés et le message dit combien.
6. Deux lignes de SÉRIES avec la même référence : une seule étiquette, la ligne numérotée gagne.

**Écart avec la demande de Franck** : il demandait « dans les semaines, la case porte le titre et ⏳ chantier — désignation ».
Avant le numéro, l'onglet de semaine ne montre donc rien ; la grille et la charge, si. Question posée à Franck.

**Programmes recollés séparément** : un programme de publication resté en 1.11 attend (la grille n'a plus ses 13 colonnes) et ne
touche pas aux jours gardés ; une ligne qu'il aurait marquée « illisible » est relue normalement par la 1.12.

# Plan — Planning Loué 1.11, serveur v11.12, appli 10.12

Demandes de Franck du 11/12/2026 (retours du bloc F des essais). Branche `lot-21`, partie de `lot-20`.
Rien sur TEST ni en production sans Franck. Tout est d'abord essayé sur le faux Google des tests.

## La commande (mot pour mot, résumée par point)

1. **Tri par type dans PRÉVISION ATELIER** : regrouper par TYPE, puis trier par délai dans chaque type. Une colonne « Type »
   avant « Désignation ». La liste des types est celle de RÉGLAGES ATELIER, « paramétrable, avec un ordre d'affichage réglable ».
   « Désignation » précise le reste (bâtiment, étage…).
2. **Saisir une NOUVELLE série directement dans PRÉVISION ATELIER** (chantier, type, désignation, délai, heures), « et qu'elle
   reçoive son numéro de série automatiquement », « sans jamais deux fois le même numéro ». Ne plus modifier le chantier d'une
   série existante ne gêne pas.
3. **« Faite le »** : la colonne juste avant J dans SÉRIES (à la place de l'ancienne « Matériaux »), « si c'est possible sans
   casser le serveur » ; la série faite reste 15 jours dans PRÉVISION ATELIER, ligne grisée, puis la quitte ; pouvoir la noter
   faite depuis PRÉVISION ATELIER « si c'est simple ».
4. **COMMANDES** : retirer de la vue « N° devis », « Besoin », « Alerte », « Bon » (les cacher si un calcul ou les skills en
   ont besoin) ; la livraison prévue = « Commandée le » + délai habituel du fournisseur ; un retard se voit dans « État » ;
   « Reçu » juste après « État », case large, colonne colorée.

## Ce qui existe (constaté dans le code)

- **Les numéros** sont donnés par le SERVEUR de l'appli seul (`apps-script/Series.gs`, `serInscrire_`), sous SON verrou, dans
  SON journal (« Séries (journal) », dans le Sheet de l'appli). Une référence déjà connue ne reçoit jamais un second numéro.
  Le serveur recopie ensuite la ligne dans l'onglet SÉRIES du planning (`serRegistreEcrire_`, ligne retrouvée par sa « Réf. »).
- Le planning et le serveur sont **deux programmes Google différents** : ils ne partagent aucun verrou.
- Les 18 premières colonnes de SÉRIES ont les mêmes numéros dans le planning (`SR_C`) et dans le serveur (`SER_C`). Le serveur
  refuse d'écrire si cinq titres repères ne sont pas à leur place (dont « Faite le » en colonne 15). Il lit « Faite le »
  (page Atelier de l'appli).
- PRÉVISION ATELIER est redessinée en entier par le programme ; 11 colonnes à gauche, puis 5 colonnes par semaine. Le tri
  actuel : délai, puis numéro. Une série dont « Faite le » est rempli quitte la grille tout de suite.
- COMMANDES : la livraison est DÉJÀ estimée depuis « Commandée le » + le délai habituel (« 2027-S03 ? »). « N° devis » et
  « Bon » sont remplis par les skills (boîte de dépôt) ; « Besoin » et « Alerte » servent au calcul et au point du lundi.
  « Reçu » est la colonne 14, « Alerte » la 13, « État » la 12.

## Point 2 — la nouvelle série tapée dans le planning (le point risqué)

### Solutions comparées

| | Solution | Pour | Contre |
|---|---|---|---|
| A | **Ligne « en attente de numéro », numérotée par le serveur à son passage des 10 minutes** | Un seul donneur de numéros (le serveur, sous son verrou) : jamais de doublon. Aucune nouvelle autorisation Google. | Le numéro arrive en 10 minutes au plus ; on ne place pas la série avant. |
| B | Le planning demande le numéro au serveur tout de suite (appel Internet depuis le planning) | Immédiat | Nouvelle autorisation Google à accepter ; l'adresse du serveur change à chaque déploiement (il faudrait la recopier dans le planning) ; une clé secrète à garder dans le planning ; panne si le serveur ne répond pas. |
| C | Le planning donne lui-même le numéro (compteur dans le Sheet) | Immédiat | Deux programmes sans verrou commun : deux numéros identiques possibles. **Écarté d'office.** |
| D | Le serveur réserve à l'avance quelques numéros pour le planning | Immédiat | Numéros dans le désordre ; lignes « réservées » à gérer dans le journal et l'appli ; quand la réserve est vide, il faut quand même la solution A. |

**Choix : A**, avec un raccourci : dans l'appli, page « Séries d'atelier », un conducteur a un bouton **« Numéroter les séries
tapées dans le planning »** qui lance tout de suite le même passage (même fonction, même verrou). En réunion : un clic, le
numéro est là en quelques secondes.

### Fonctionnement

- **Dans PRÉVISION ATELIER**, sous la dernière série : une ligne de saisie « ➕ nouvelle série : tape le chantier ici ».
  Franck tape le chantier (son numéro ou son nom, complété d'après l'onglet LISTES ; inconnu : refusé avec un message).
  Le programme crée aussitôt la ligne dans SÉRIES, **sous le verrou du planning** : chantier, « Réf. » = `PLN-` + identifiant
  unique, N° = « ⏳1 » (« ⏳2 »… : une étiquette provisoire, unique parmi les lignes en attente), « Demandée par » = Planning.
  Les autres cases tapées sur la même ligne (type, désignation, délai, heures) sont prises en même temps.
- La ligne apparaît dans la grille avec « ⏳1 » dans « N° ». Tant qu'elle attend : type (liste de choix), désignation, délai
  et heures se tapent sur sa ligne ; **pas d'initiale dans les jours** (refusée : « cette série attend son numéro »), pas de
  case de commande. Effacer son chantier = l'annuler (la ligne reste dans SÉRIES, état « annulée », jamais supprimée).
- **Le serveur**, à son passage des 10 minutes (du lundi au samedi, de 6 h à 20 h, si les séries sont allumées), ouvre SÉRIES
  et prend les lignes dont la « Réf. » commence par `PLN-`, dont le N° n'est pas encore un vrai numéro, qui ne sont pas
  annulées, dont le chantier est rempli et dont le type est un type de RÉGLAGES ATELIER (relu sur place). Pour chacune :
  `serInscrire_(réf, …, 'bureau')` (numéro sous verrou, idempotent par la référence), puis écriture du numéro sur la ligne
  retrouvée par sa référence. 10 lignes au plus par passage, 40 par jour. Une ligne sans type attend (la grille le dit).
- Pour une ligne `PLN-`, le serveur n'écrit jamais le chantier, le type, le délai, la précision : ce qui est tapé dans le
  planning fait foi. Il écrit le numéro, « Validée par » et l'état « à planifier » si l'état est vide.
- Le planning voit le numéro à la frappe suivante, à « Vérifier l'atelier », ou au passage des 10 minutes du programme de
  publication (il compare déjà la grille au registre).
- **Garde-fous** : 20 lignes en attente au plus ; le serveur refuse une référence `PLN-` mal formée ; un collage de plus de
  5 lignes d'un coup est refusé ; le calcul des états, les commandes, « Placer une série », « Comparer » ignorent une ligne
  sans vrai numéro.
- **Coût** : un accès de plus au planning par passage du serveur (environ 1 à 2 secondes, soit 2 à 4 minutes par jour sur
  les 90 minutes de déclencheurs du compte gratuit).

### Limites assumées

- Jusqu'à 10 minutes sans numéro (ou un clic dans l'appli).
- Le type d'une série numérotée ne se change plus dans la grille (comme le chantier).
- Si le serveur est éteint ou en panne, les lignes attendent ; rien n'est perdu.

## Point 1 — colonne « Type » et tri par type

- Colonnes de gauche, dans l'ordre : Cdt, Chantier, **Type**, Désignation ✎, Délai ✎, Qté, N°, Gars, Heures ✎, Jours,
  Reste (j), **Faite ✎**, Alerte (13 au lieu de 11). « Désignation » ne montre plus que la précision.
- Tri : le rang du type, puis le délai (sans délai : en bas du groupe), puis le numéro. Type inconnu ou vide : dernier groupe.
- **Ordre réglable** : dans RÉGLAGES ATELIER, la colonne F de la liste des types (vide aujourd'hui) devient « Ordre dans la
  prévision » : un nombre. Sans nombre : l'ordre de la liste. Solution écartée : déplacer les lignes de la liste (peu commode,
  et la liste alimente d'autres menus).
- **Passage d'une grille 1.10 à 1.11** : le programme du planning (lui seul) insère les deux colonnes dans l'onglet (les
  largeurs, traits et formats des jours suivent), puis redessine tout. Le programme de publication, s'il voit l'ancienne
  disposition, ne dessine pas et attend. Les placements (onglet PLACEMENTS À VENIR, onglets de semaine) ne sont pas touchés.

## Point 3 — « Faite le »

- **Échange des colonnes 9 (« Matériaux », cachée, qui ne sert plus) et 15 (« Faite le »)** de SÉRIES : les autres colonnes
  ne bougent pas. Fait par « Vérifier l'atelier » / « Installer les séries d'atelier », sous verrou : les valeurs, les deux
  titres, le format de date, le fond, la colonne cachée, les formules qui citent la colonne (SÉRIES FAITES…).
- **Sans casser le serveur** : le serveur v11.12 lit le titre de la colonne 9 ; « Faite le » y est → nouvelle disposition,
  sinon l'ancienne. Il accepte donc les deux. Un serveur v11.11 devant un onglet déjà échangé refuserait d'écrire (son
  garde-fou) : pour l'éviter sans dépendre de l'ordre des collages, le serveur v11.12 écrit sa version dans une case de
  RÉGLAGES ATELIER, et **le planning n'échange les colonnes que s'il y lit v11.12 ou plus** ; sinon il le dit (« sera fait
  quand le serveur v11.12 sera en place ») et tout marche comme avant.
- **15 jours grisée** : une série dont « Faite le » a moins de 15 jours reste dans la grille, ligne en gris moyen, à sa place
  dans son groupe ; elle ne compte plus dans le « reste à placer ». Après 15 jours, elle quitte la grille.
- **La noter faite depuis la grille** : colonne « Faite ✎ » : « x » (ou « a ») = aujourd'hui, ou une date ; effacer = la
  série redevient ouverte. Écrit dans « Faite le » de SÉRIES. Solution écartée : une case à cocher par ligne (les lignes
  changent de place à chaque dessin : il faudrait reposer les cases à chaque fois).

## Point 4 — COMMANDES

- Les quatre colonnes sont **cachées, pas supprimées** (toutes servent : skills pour « N° devis » et « Bon », calcul et point
  du lundi pour « Besoin » et « Alerte »). Aucune colonne ne change de numéro : rien à migrer.
- « Alerte » cachée, **« Reçu » se retrouve juste après « État »** : colonne élargie, fond de couleur, titre en gras.
- **Le retard dans « État »** : une commande en retard (semaine de l'ARC passée, ou délai habituel dépassé) garde son mot
  d'état (les listes et les calculs le comparent) mais s'affiche en rouge gras, suivie de « ⚠ en retard » (format
  d'affichage de la case, la valeur ne change pas). Les autres alertes restent dans la colonne cachée et dans le point du lundi.

## Fichiers touchés

- Planning : `Series.gs` (colonnes, échange, ordre des types, lignes en attente), `PrevisionAtelier.gs` (colonnes, tri,
  série faite grisée, lignes en attente, passage de disposition), `PrevisionSaisie.gs` (ligne de saisie, « Faite ✎ », type
  d'une ligne en attente), `Prevision.gs` / `Placer.gs` / `Comparer.gs` (ignorer les lignes sans numéro), `Commandes.gs`
  (colonnes cachées, « Reçu », retard), `Regles.gs` (version), `Planning.gs` (messages de « Vérifier l'atelier »).
- Serveur : `Series.gs` (passage des lignes `PLN-`, disposition lue, version écrite), `Atelier.gs` (colonne « Faite le »
  lue), `Api.gs` (action du bouton), `Config.gs` (v11.12). Appli : `series.html` (bouton), `commun/config.js` (10.12).
- Tests, guides, `docs/structure-sheet.md`, `CHANGELOG.md`, `DECISIONS.md`, feuille d'essais, procédure de production.

## Ordre de construction (petits lots)

1. Point 4 (COMMANDES) — seul, sans risque pour les données.
2. Point 1 (colonne Type, tri, passage de disposition) avec la colonne « Faite ✎ » et la série grisée 15 jours (point 3, grille).
3. Point 3 (échange des colonnes de SÉRIES, serveur tolérant).
4. Point 2 (lignes en attente : planning, puis serveur, puis bouton de l'appli).
5. Relecture indépendante de l'ensemble (un tour), documents, feuille d'essais.

## Tests prévus (faux Google)

- Numéros : deux passages du serveur sur la même ligne → un seul numéro ; ligne sans type → attend ; ligne annulée → ignorée ;
  fiche de l'appli et ligne du planning dans le même passage → deux numéros différents ; plafonds.
- Grille : tri par type puis délai, ordre réglé en F, passage d'une grille 1.10 (placements gardés), série faite grisée puis
  partie au 16e jour, « x » dans « Faite ✎ », ligne de saisie (chantier inconnu refusé, collage).
- SÉRIES : échange des colonnes (valeurs, titres, formules), refus tant que le serveur n'a pas dit v11.12, serveur devant
  l'ancienne et la nouvelle disposition.
- COMMANDES : colonnes cachées, retard affiché, valeur d'état inchangée.

## Ce que Franck fera (plus tard, sur TEST d'abord)

Envoyer le serveur v11.12, coller les deux programmes du planning 1.11, « Vérifier l'atelier » (deux fois : la seconde
échange les colonnes une fois le serveur vu), puis la feuille d'essais.

## Après la critique indépendante (11/12/2026) — ce qui change dans ce plan

La critique n'a trouvé aucun chemin où un numéro sortirait deux fois. Elle a trouvé 2 points bloquants et 9 importants ; le plan
est corrigé ainsi (ces lignes l'emportent sur le texte au-dessus) :

- **Échange des colonnes de SÉRIES (bloquant)** : fait par deux déplacements de colonnes de Google (`moveColumns` : valeurs,
  formats, validations, protections et formules suivent ; insensible à un tri), jamais par recopie des valeurs. **Une copie de
  l'onglet SÉRIES est faite juste avant** (onglet caché, daté). L'échange est **réversible** par une fonction à lancer dans
  l'éditeur (pour un retour au serveur v11.11). Les titres et la formule de SÉRIES FAITES sont refaits.
- **Une seule disposition dans le code** : le lecteur du registre remet les lignes dans la nouvelle disposition en mémoire ;
  une fonction donne la colonne de « Faite le » pour les écritures.
- **Nouvelle série** : la ligne « ➕ » est un BROUILLON gardé par tous les dessins (les deux programmes). Rien n'est créé tant
  que Franck n'a pas tapé « ok » dans la colonne N° de cette ligne : la série est alors créée d'un coup, avec chantier et type
  obligatoires (type inconnu : refusé), par `appendRow`. Plus de ligne « sans type qui attend ». Un second « ok » pour le même
  chantier, type et désignation encore en attente est refusé (pas de doublon après une coupure).
- **L'étiquette provisoire est tirée de la référence** (« ⏳a3f9 »), jamais redonnée ; la ligne est retrouvée par sa « Réf. ».
  L'état d'une ligne en attente reste VIDE (la page Atelier de l'appli ne la montre pas). Annuler une ligne en attente :
  effacer son « ⏳… » dans la colonne N° de la grille.
- **Le serveur**, pour une référence `PLN-` : n'écrit que le N°, « Validée par » et l'état (vide → « à planifier ») — aussi au
  second passage et à l'annulation ; relit l'état juste avant ; écrit la ligne tout de suite. Le bouton de l'appli ne lance
  que cette étape. Chantier écrit avec le NOM exact de l'onglet LISTES.
- **Les lignes en attente** : sautées par le calcul des états (sans message d'erreur), gardées par la grille et par la
  comparaison grille / registre des deux programmes ; signalées par « Vérifier l'atelier » et le point du lundi si elles
  attendent depuis plus d'un jour.
- **Passage de la grille 1.10 à 1.11** : aucune insertion de colonnes. Deux colonnes de plus à la fin, présentation rejouée
  (largeurs, formats, traits), case des largeurs vidée, dessin complet. La disposition est reconnue à toute la ligne de
  titres. **Ordre de collage : le programme de publication d'abord** (il attend), le planning ensuite.
- **COMMANDES** : pas de format d'affichage. La règle « ligne en rouge » est limitée aux deux alertes de retard, et la case
  « État » passe en rouge gras. Les autres alertes restent dans la colonne cachée et dans le point du lundi. « Besoin » caché :
  il ne se tape plus pour une commande sans série (décision de Franck) ; un collage large remplit aussi les colonnes cachées
  (dit dans le guide).
- **Ordre des types** (colonne F de RÉGLAGES ATELIER) : seuls les nombres sont lus (d'anciens préfixes peuvent y rester).
- Trois durées à dire dans le guide : 15 jours (grille), 7 jours (ligne masquée dans SÉRIES), 30 jours (page Atelier).

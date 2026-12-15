# Planning 1.19 — plan court (15/12/2026)

Demandes de Franck du 15/12 : (1) un calendrier des absences connues d'avance ; (2) la saisie rapide dans les colonnes de gauche
de PRÉVISION ATELIER. Seul le planning change (le serveur v11.13 et l'appli 10.13 ne bougent pas).

## 1. Calendrier des absences connues d'avance

### Ce qui existe déjà (et sert tel quel)
- L'onglet **ABSENCES** (journal des demandes d'absence ACCEPTÉES dans l'appli, écrit par le programme de publication) est lu par
  `pagAbsencesLues_` → `paAbsences_` : `{ nom: { jour: libellé } }`. Ce dictionnaire sert déjà à : la charge des semaines pas
  encore créées (`paSemainesAVenir_`), le refus d'une initiale tapée un jour d'absence (« … est absent ce jour-là (Congés) »),
  « Placer une série » (jours sautés).
- Dans une semaine créée, une case « Formation », « ½ École »… est reconnue comme absence (`plEstAbsence_`, `PL_CAS_NON_RECOPIES`)
  et compte dans la charge.

### Ce qui est ajouté
- **Un onglet par année scolaire** : « CALENDRIER 2026-2027 » (du lundi de la semaine du 1er septembre au 31 août), créé par le
  menu **Planning Loué → Calendrier des absences** ; le menu **Ajouter l'année suivante au calendrier** crée l'onglet suivant, vide
  (mêmes gars, aucune date recopiée). Choix « année scolaire » plutôt que « 12 mois glissants » : l'école des apprentis et la
  formation suivent l'année scolaire, et un onglet par année ne bouge jamais (pas de colonnes qui glissent sous les doigts).
- **Disposition** : ligne 1 titre + légende des codes ; ligne 2 les semaines (S36…) ; ligne 3 les dates (« lun 01/09 ») ;
  colonne A les gars (ceux de SALARIÉS : la pose, puis l'atelier ; un gars ajouté à SALARIÉS est ajouté en bas par le menu ou par
  « Vérifier l'atelier » ; une ligne n'est jamais supprimée). Une colonne par jour ouvré (lundi à vendredi, ~261 colonnes).
  Fériés en gris ; vendredis sans fabrication en gris clair sur les lignes de l'atelier seulement ; jours passés en gris pâle.
  Colonnes figées : A ; lignes figées : 1 à 3.
- **Codes** : F Formation, E École, C Congés, R RTT, Rc Récupération, A Absent ; « ½F », « ½E »… pour une demi-journée.
  Liste de choix (avec saisie prédictive), texte hors liste refusé à l'écran par Sheets (avertissement) et ignoré par le programme
  (signalé). La poignée de recopie marche (c'est Sheets qui recopie).
- **Le programme ne relit JAMAIS le calendrier pendant une frappe dans la prévision** : à chaque modification du calendrier
  (onEdit de ces onglets), il le **compile** dans un petit onglet caché « CALENDRIER (lu par le programme) », au format des lignes
  d'ABSENCES (nom, du, au, demi-journée, libellé), une ligne par suite de jours consécutifs de même code. `pagAbsencesLues_` lit
  ABSENCES **et** cet onglet (une petite lecture de plus) ; une absence acceptée dans l'appli l'emporte le même jour.
- **Les semaines** :
  - « **Créer la semaine suivante** » écrit le libellé (« Formation », « ½ École ») dans la case du gars ce jour-là, si elle est
    vide ; une case déjà remplie n'est pas touchée et c'est dit dans le message de la création.
  - **Tout de suite** quand le calendrier change et que la semaine existe déjà (semaine en cours et suivantes seulement) : ajout
    dans une case vide ; un code effacé ou changé retire / remplace le libellé **seulement si la case ne contient que lui** ;
    sinon rien n'est touché et c'est signalé (message). L'ancien état est celui de l'onglet compilé (pas `e.oldValue`, absent
    pour la poignée).
- **Messages de refus** : « Paul M. est en formation ce jour-là », « … à l'école », « … en congés », « … en RTT », « … en
  récupération », « … absent ».

## 2. Saisie rapide dans les colonnes de gauche (Qté, Heures, Délai, Désignation, Cdt, Faite, ligne « ➕ »)

### Mesure (faux Google : nombre d'appels à Google par frappe ; temps réel à mesurer par Franck sur TEST)
- Aujourd'hui, chaque frappe à gauche : verrou du document, relecture du registre, écriture, puis **recalcul complet** (charge,
  états, grille : ~7-8 s chez Google, comme une initiale). Une frappe suivante attend le verrou ; si elle arrive pendant le
  dessin, sa case peut être redessinée avec l'ancienne valeur (« perdue »).
### Allègement
- **A. Ligne « ➕ »** (chantier, type, désignation, délai, Qté, heures, Cdt) : rien n'est écrit dans SÉRIES avant « ok ». La frappe
  est acceptée **avant le verrou**, sans recalcul : instantanée. Le dessin d'une autre frappe ne réécrit pas ces cases (il les
  recopie de ce qu'il a lu) ; quand il réécrit TOUTE la grille (une série arrivée), il relit la ligne « ➕ » juste avant d'écrire.
- **B. Lignes des séries** : la frappe est **accusée tout de suite** (texte en gris), mise **en file** (comme les initiales), puis
  écrite par celui qui tient le verrou : toutes les saisies en file en un tour, **un seul recalcul** pour plusieurs frappes.
- **C. Qté et Cdt** ne changent rien au calcul : écrites dans SÉRIES **sans recalcul** (la case est seulement remise en noir).
- **D.** Le dessin ne réécrit jamais une case de gauche encore en file.

## Tests prévus
- Calendrier : création de l'onglet (gars, jours, fériés, codes), compilation, poignée (plusieurs cases), refus d'une initiale,
  charge d'une semaine à venir, écriture dans une semaine existante (case vide / remplie), code effacé / changé, « Créer la
  semaine suivante », année suivante, absence acceptée prioritaire, la frappe dans la prévision ne lit pas le calendrier.
- Saisie : ➕ sans verrou ni recalcul ; deux frappes rapprochées sur des séries → les deux écrites, un seul recalcul ; Qté/Cdt
  sans recalcul ; case en file non écrasée par un dessin ; nombre d'appels à Google avant / après.

## Risques
- Le calendrier est une saisie de plus à tenir : il ne remplace pas les demandes d'absence de l'appli (elles restent).
- Un onglet par année : ~20 × 261 cases, lu seulement quand il change.
- La file des saisies de gauche touche au chemin le plus utilisé de la prévision : relecture indépendante obligatoire.

## Après la critique du plan (agent séparé, 15/12) — ce qui change

- **(bloquant 1) « Créer la semaine suivante »** recopie les chantiers : la case n'est presque jamais vide. À la création, la règle
  de `plAvecAbsence_` s'applique : une **journée entière** d'absence REMPLACE le chantier recopié, une **demi-journée** s'ajoute
  en tête. L'absence est posée AVANT le versement des placements (`pagVerser_`) : une série n'est jamais versée dans une case
  « Formation » sans que ce soit dit. La règle « case vide sinon signalé » ne vaut que pour une semaine DÉJÀ créée.
- **(bloquant 2) Une frappe dans le calendrier ne relance pas le calcul complet.** Elle compile et écrit dans les semaines
  existantes (rapide) ; le recalcul de la prévision est fait par la dernière frappe d'une rafale (modèle `commandes()`), et de
  toute façon à l'ouverture de PRÉVISION ATELIER, la nuit, à « Vérifier l'atelier » et à « Créer la semaine suivante ». L'onglet
  compilé garde l'heure de sa compilation ; « Vérifier l'atelier » recompile toujours.
- **(3) Plusieurs années** : la compilation réunit TOUS les onglets « CALENDRIER AAAA-AAAA ». Chaque onglet va du lundi de la
  semaine du 1er septembre au vendredi qui précède celui de l'année suivante (pas de chevauchement).
- **(4) Rien de plus à lire à chaque frappe** : le résultat compilé est écrit dans PLACEMENTS À VENIR (déjà lu à chaque frappe),
  dans des colonnes à part ; `pagAbsencesLues_` l'y prend. Mesure du nombre de lectures avant / après dans les tests.
- **(5, 6) Saisie de gauche — mesurer d'abord** : chaque étape d'une frappe écrit sa durée dans le journal des exécutions
  (`console.log`), lisible par Franck dans Apps Script → Exécutions, pour comparer avant / après sur TEST. Puis : la ligne « ➕ »
  hors verrou ; une file pour les saisies de gauche des séries (rangées par n° de série, jamais par ligne ; dates gardées en
  dates : « 12/12 » ; photo contrôlée avant la file comme pour les initiales) ; le dessin laisse les cases de gauche en file
  (comme les cases de jours « en attente », avec expiration) ; dans un même tour, les saisies de gauche passent avant les
  initiales ; Qté et Cdt sans recalcul.
- **(7) Un placement déjà gardé un jour devenu absence** : dit à la compilation (« B0012 chez Paul M. le 12/01 : formation ce
  jour-là »), dans le témoin de la prévision.
- **(8) Retirer / remplacer un libellé** : jamais si une absence ACCEPTÉE (journal ABSENCES) tombe ce jour-là. « ½F » : la
  demi-journée est écrite en tête de la case (« ½ Formation »), comme `plAvecAbsence_`.
- **(9) Gars renommé ou parti** : une ligne du calendrier dont le nom n'est plus dans SALARIÉS est gardée, signalée (note et
  message) ; le guide dit de renommer aussi dans le calendrier.
- **(10-16)** : message « semaine publiée : recoche Publier » ; les deux programmes à recoller ; relecture de chaque case juste
  avant d'écrire (le programme de publication écrit aussi les absences acceptées) ; avertissement (pas refus) d'un code hors
  liste, minuscules, « 1/2 F » et « F/2 » acceptés ; pas de gris « jours passés » (il serait faux le lendemain), fériés et
  vendredis refaits à chaque compilation ; les deux onglets rangés avec les autres ; message « … est en formation ce jour-là »
  aux trois endroits ; couleurs et hauteurs des cases écrites comme le reste ; purge : un onglet d'année terminée depuis plus
  de 12 mois est proposé à la suppression par « Vérifier l'atelier » (jamais supprimé sans le clic de Franck).

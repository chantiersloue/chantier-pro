# Journal des modifications — ChantierPro

Chaque lot : **quoi**, **pourquoi**, **comment déployer**. Procédures détaillées dans `docs/lotN-procedure.md`.

## Lot 17 — Numéros de série « B0001 », prévision de charge par épaisseur, point atelier du lundi, **Planning Loué 1.6** — programmes du planning (**Planning Loué 1.6**, **Prévision de charge 1.1**, **Onglets 1.0**) — **construit et testé contre le faux Google ; rien sur TEST, rien en production** (09/12/2026)

**Quoi**
- **Planning Loué 1.7, serveur v11.9, appli 10.10 — réponses de Franck du 10/12 au plan PRÉVISION ATELIER (branche `lot-18`, rien sur TEST)**. (1) **« Désignation » montre le type et la précision** de la série (bâtiment, étage, zone : la case de la fiche de fab, la nouvelle case « Précision » de « Nouvelle série », le repère d'un skill) : nouvelle colonne **« Précision »** tout à droite de SÉRIES, écrite par l'appli à la création de la ligne, ensuite jamais par-dessus ce qui y est tapé ; une frappe dans cette colonne redessine PRÉVISION ATELIER. (2) **Le chef d'atelier qui reçoit les fiches de fabrication est un compte réglable** : onglet *Réglages* de l'appli, ligne « Chef d'atelier : identifiant du compte qui reçoit les fiches de fabrication ». Ce compte reçoit **toutes** les fiches (tous les chantiers) quand la case « Le chef d'atelier reçoit… » est cochée ; case vide : la personne cochée dans Contacts, comme avant ; identifiant faux, compte désactivé, ligne en double : l'administrateur reçoit à la place, le mail du conducteur dit que l'atelier ne l'a pas reçue, et une alerte part (une par jour). (3) **Temps prévu** : la case est montrée, et prise en compte, pour un compte au rôle **Atelier** (toujours cachée aux poseurs). (4) **Série sans semaine souhaitée** : en bas de la liste, alerte « ⚠ sans délai ». (5) **Pas de fabrication le vendredi, réglable** : RÉGLAGES ATELIER, « Fabrication à l'atelier le vendredi : oui ou non », posé à « non » par l'installation — 4 jours disponibles par semaine, colonne grise, sauté par « Placer une série », refusé à la frappe ; ce qui est déjà écrit un vendredi reste compté. Relecture indépendante (un tour) : 1 point bloquant (un journal des séries encore à 26 colonnes faisait tomber la page « Séries d'atelier » et le passage des 10 minutes) et 4 importants, corrigés avec leurs tests ; le faux Sheet des tests refuse maintenant, comme Sheets, une plage plus large que la feuille. **À recoller : le planning d'abord** (les deux programmes, puis « Installer les séries d'atelier »), **le serveur ensuite** (puis `installerLot16Test`). Décisions D20-27 à D20-32.
- **Planning Loué 1.6 — l'onglet PRÉVISION ATELIER (demande de Franck du 09/12, bloc B, point 6)**. Les zones à droite des semaines (séries à planifier, séries de la semaine, commandes, charge) sont **retirées** et remplacées par un seul onglet : une ligne par série à faire (conducteur, chantier, désignation, délai, quantité, n°, gars, heures, jours, reste, alerte), une colonne par jour ouvré de **16 semaines**, la charge par gars et par semaine en haut (jours pris / jours disponibles, absences et fériés retirés), le reste à placer, la semaine en cours et la semaine du délai marquées, une couleur par gars. **Dans les deux sens** : l'initiale d'un gars tapée dans la case d'un jour écrit la série dans la case du gars de la semaine ; ce qui est tapé dans la semaine se relit dans l'onglet. Semaine pas encore créée : le placement est gardé (onglet technique PLACEMENTS À VENIR) et écrit à la création de la semaine. Écarts signalés par un témoin et par « Vérifier l'atelier » ; série placée après son délai ou avant son matériel signalée ; « Placer une série… » marche depuis l'onglet et continue dans les semaines à venir ; menu **« Reprendre une liste de placements… »** pour l'Excel d'avant. La charge compte au plus une journée par case. Image et plan : `docs/prevision-atelier-plan.md`. Guides : `docs/guide-planning.md`, `docs/atelier-au-quotidien.md` (une page). Essais : bloc E de `docs/essais-atelier.md`. Production : `docs/production-atelier.md` (liste à cocher des marches 3 à 6). Fichiers : `planning/PrevisionAtelier.gs` et `planning/PrevisionSaisie.gs` (nouveaux), `Series.gs`, `Prevision.gs`, `Placer.gs`, `Point.gs`, `Regles.gs`, `Onglets.gs`, `Publication.gs`, `Planning.gs`, `tests/lot20-prevision-atelier.test.js` (nouveau). **Les deux programmes sont à recoller ensemble.**
- **Numéro de série demandé par un skill (10/12) — construit, ÉTEINT par défaut** : un programme du PC (`outils/serie_skill.py`) peut demander au serveur de créer une série, comme l'écran « Nouvelle série », avec une clé réservée à cette seule action. Rien ne change tant que Franck n'a pas lancé `genererCleSkill` dans l'éditeur Apps Script et créé le fichier `_prive/serie-skill.json`. Mode d'emploi, garde-fous et texte pour le skill : `docs/contrat-series.md`, chapitre 6. `verifierConfig` gagne une ligne (« Numéro de série demandé par un skill : éteint »). Le serveur reste v11.8 ; son empreinte change (D20-26).
- **Planning 1.6, après la relecture indépendante (10/12)** : une case restée « en attente » est comptée par le témoin et remise à la vérité au bout d'une minute ; une colonne insérée ne fait plus écrire le mauvais jour ; un placement gardé n'est jamais écrit dans un jour passé ; le calcul lancé par une frappe se fait sous verrou ; sans semaine récente, les gars viennent du dernier onglet de semaine ; le témoin dit si un seul des deux programmes a été recollé, et `verifierPublication` signe la version tout de suite (D20-25).
- **Plus d'étape « à valider » — serveur v11.8, appli 10.9 (décision de Franck du 09/12, bloc B des essais)**. (1) **Toute fiche de fabrication envoyée par un compte actif reçoit son numéro tout de suite**, par le même chemin pour un poseur et pour un conducteur ; le **conducteur du chantier** (onglet Chantiers, colonne D) reçoit le PDF en copie pour vérifier, sans doublon, dans le respect du mail unique et du quota ; sans adresse connue, la copie part à l'administrateur et c'est dit. (2) **Un conducteur annule une série** avec un motif (page « Séries d'atelier », « Dernières séries ») : numéro jamais redonné, registre « annulée » avec le motif, aucun mail. (3) **Retiré** : la validation (écrans, action du serveur, mail « À VALIDER », PDF barré, note du conducteur, compteur rouge de la tuile, rappel à 2 jours et alerte à 60 jours, réglage « chef d'atelier qui valide lui-même », dossier « _FICHES À VALIDER »). La correction de l'en-tête d'une série n'existait qu'à la validation : elle disparaît avec elle (annuler, puis renvoyer une fiche). (4) **Le « temps prévu »** n'est montré qu'aux conducteurs et aux admins, et le serveur l'ignore s'il vient d'un autre compte. (5) **Garde-fous** : 20 numéros par jour pour un compte qui n'est ni conducteur ni admin ; une fiche **sans compte actif** ne reçoit jamais de numéro (elle part comme avant les séries, alerte à l'administrateur). (6) **`verifierConfig` contrôle la propriété `PLANNING_SHEET_ID`** (présente, planning ouvrable, onglets SÉRIES et RÉGLAGES ATELIER, TEST ou PRODUCTION comme le serveur) : sur TEST, les séries restaient éteintes parce qu'elle manquait. (7) Les restes d'essais « à valider » ne cassent rien : montrés à part aux conducteurs, annulables, plus jamais créés. Les colonnes du journal et du registre n'ont pas bougé. Testé contre le faux serveur et dans Chrome (375 px et PC) ; **rien chez Google**. **À faire par Franck** : sur TEST, ajouter la propriété `PLANNING_SHEET_ID` au projet de l'appli (marche 1, étape 5 de `docs/essais-atelier.md`), renvoyer le serveur et les pages, puis les gestes 26 à 30 du bloc B ; relire les questions posées dans le compte rendu (prévenir par mail à l'annulation ? plafond de 20 par jour ?).
- **Après la relecture indépendante de la v11.8 (10/12)** : le mail de la fiche d'un poseur dit au conducteur si le chef d'atelier l'a reçue aussi, sinon que c'est à lui de la transmettre à l'atelier ; une série déjà « faite » dans le planning ne s'annule plus ; la procédure de production contrôle `verifierConfig` au bon moment, et dit quoi faire d'une série annulée par erreur ; textes corrigés sur la fiche et la page Séries.
- **Planning Loué 1.5 (09/12, 18 h)** : le véhicule de la colonne de gauche est écrit en petit, à la taille des numéros de chantier, dans le planning (8 points) et sur l'affiche A3 (70 % de la taille de base) ; sur l'affiche, la colonne « Véhicule » est plus étroite et les cinq jours y gagnent. Une semaine déjà créée prend la nouvelle taille à « Vérifier la semaine ». Le bloc « A bis » a été fait par Franck sur TEST en 1.4 : tout bon. **À faire par Franck** : recoller les deux programmes, geste 9 du bloc « A bis ».
- **Planning Loué 1.4 — retours de Franck après le bloc A des essais (09/12, soir)**. (1) **Binôme** : le texte libre (un client, « SAV », « essai ») se recopie chez l'équipier, comme les chantiers ; jamais une absence (Absent, Congés, RTT, Récupération, École, Formation, Férié). (2) **Affiche A3, une seule taille** : à la pose, toutes les cases normales à la taille des prénoms (un chantier seul n'est plus écrit plus gros) ; à l'atelier, toutes à la taille d'une case de trois lignes ; plus petit seulement dans une case qui ne tient pas ; la ligne condensée reste le dernier recours. (3) **Véhicule du jour** : plus de « [N°6.] » au bout du chantier ; le nom du véhicule est écrit en petit, en bas de la case, à la même taille partout. (4) **Couleurs** : une case qui ne contient que des absences est gris foncé, texte blanc (planning et affiche, pose et atelier) ; un camion qui n'est à personne est gris clair. (5) **Numéro coupé** : non reproduit ; l'affiche a été mesurée dans un vrai navigateur (aucun numéro coupé, aucune ligne trop haute) et un numéro ne peut plus être coupé en deux à l'impression. **À faire par Franck** : recoller les deux programmes de `A-COLLER-PLANNING/` sur TEST, puis le bloc « A bis » de `docs/essais-atelier.md`.
- **Réponses de Franck du 09/12 (après-midi)** : (1) une tâche abrégée se reconnaît dès 2 lettres quand une seule tâche commence ainsi ; un début commun à deux tâches est signalé par « Vérifier », jamais deviné. (2) Affiche A3 : une case trop chargée est condensée (une ligne par tâche, noms courts), jamais sous 7 points. (3) Point du lundi : les destinataires sont une case de RÉGLAGES ATELIER (5 adresses au plus), plus de propriété du script. (4) ACCUEIL : une case à cocher par onglet technique caché l'affiche et l'ouvre (**Onglets 1.1**). (5) Fiche de fab : case « Section (Pd) » sur les lignes d'huisserie, Pd calculé d'après le support quand elle est vide ; support « SAD » ; case « Vitrages » sur les portes ; nouveau bloc « Châssis ». (6) Prévision : huisseries comptées par Pd, châssis et portes vitrées au vitrage (ligne « vitrage » de la table : heures par vitrage, sans valeur dans le code). (7) Validation d'une fiche : le conducteur corrige les heures et les quantités ; elles remplacent celles de la fiche dans le registre, sauf une case tapée à la main.
- **Placer une série depuis la charge (lot 19, planning seulement)** : menu « Placer une série… » : une série, un gars de l'atelier, un jour de début ; le programme montre les jours qu'il va remplir puis les écrit (absences, congés et jours fériés sautés ; semaine suivante utilisée si elle existe ; case occupée : sauter ou ajouter, au choix). Rien n'est mémorisé à part : les cases restent la seule vérité. Nouvelle colonne « Reste à placer » dans SÉRIES et ligne « Placées en partie » à droite des semaines. La charge ne compte plus le titre tapé au-dessus d'une série comme un second travail. **À recoller : les deux programmes du planning.** Plan et critique : `docs/lot19-plan.md`.
- **Après la relecture indépendante (09/12)** : les heures corrigées par le conducteur à la validation s'impriment aussi dans le PDF et le mail ; une série déjà « à valider » avant cette livraison reçoit quand même les corrections ; une ancienne ligne « châssis » de la table des temps n'est plus lue (les heures se comptent par vitrage : l'installation ajoute la ligne « vitrage », sans heures) ; le Pd n'est jamais deviné quand la case du support porte deux nombres, quand la Section est illisible ou pour un doublage hors bornes ; la page Séries refuse « 0 » heure et un point dans les quantités. **Après avoir recollé le programme du planning : relance le menu « Installer les séries d’atelier »** (il ajoute la colonne « Reste à placer » et la ligne « vitrage »).
- **Réponses de Franck du 09/12 (soir)** : (1) tâche abrégée dès 2 lettres : confirmé ; (2) nouveau réglage **« Lundi de Pentecôte travaillé »** (RÉGLAGES ATELIER, « non » au départ) ; (3) **portes à oculus** : nature « À oculus », nombre d'oculus dans la case « Vitrages ou oculus », heures sur la ligne **« oculus »** de la table des temps (aucune valeur dans le code) ; sans le nombre : « ?o », série sans heures, dite par « Vérifier l'atelier » (qui liste maintenant toutes les séries sans heures, avec la raison) ; (4) une série placée **en partie reste dans « À planifier »** avec son reste (liste à droite des semaines : colonne « Reste (j) » ; zone de charge : comptée pour son reste) ; (5) **Section « 90x57 » / « 57x90 »** : le plus grand nombre est le Pd, sauf si les deux sont trop proches. À recoller : les deux programmes du planning, le serveur et l'appli. Après : menu « Installer les séries d'atelier » (pose le réglage, la ligne « oculus »), puis « Vérifier l'atelier » (remet les formules des listes).
- **Droits Google donnés en partie (09/12)** : l'écran d'autorisation de Google a maintenant une case par droit ; un droit non donné n'est plus redemandé tout seul (vu sur TEST : Drive refusé après une erreur de collage). `verifierConfig` (serveur) et `verifierPublication` (programme de publication) commencent maintenant par `redemanderAutorisations` : s'il manque un droit, l'écran de Google revient (cocher « Tout sélectionner ») ; sinon la première ligne du journal dit « Autorisations Google : toutes données ». À recoller au prochain envoi : le serveur et le programme de publication (le programme du planning ne change pas).
- **Numéros de série** : une seule lettre **B** et 4 chiffres (B0001, B0002…), quel que soit le type ; le type reste dans sa colonne. Saisie courte « b12 » → B0012, partout. Un seul préfixe dans RÉGLAGES ATELIER. Les anciens numéros (ANCIENNES SÉRIES) ne changent pas.
- **Prévision de charge par épaisseur** : plus de temps fixe par série ; un temps moyen par huisserie selon l'épaisseur lue sur la fiche de fab (« 8x75 + 4x98 + 2 ch »), table réglable dans RÉGLAGES ATELIER (tranches, heures, ligne « châssis »). **Aucune heure n'est écrite dans le programme** : Franck les tape (le dépôt est public).
- **Point atelier du lundi** : un seul mail, éteint tant que l'adresse n'est pas réglée.
- **Planning 1.3 — affiche A3** : toutes les lignes des gars à la même hauteur ; la taille du texte s'ajuste case par case (un chantier : gros et centré ; deux, trois, quatre : de plus en plus petit, dans cette case seulement) ; « Vérifier » signale une case trop chargée.
- **Planning 1.3 — binôme** : la saisie d'un gars se recopie dans la case vide du même jour de ses équipiers (même véhicule ce jour-là), chantiers seulement ; l'équipier suit les changements tant que sa case n'a pas été retouchée à la main.
- **Planning 1.3 — véhicule du jour** : la case du jour prend la couleur du véhicule emprunté (grise s'il n'est à personne), dans le planning et sur l'affiche. Remplace la case grisée de la 1.2.
- **Planning 1.3 — saisies** : « 418 384 » = deux chantiers ; « +384 » ajoute, « -384 » retire. La liste à choix multiples de Google ne peut pas être posée par un programme : abandonnée.
- **Planning 1.3 — atelier** : plusieurs tâches et plusieurs chantiers par case (« hui 403 418 gt 432 ») ; une tâche hors liste a la même présentation, et le menu « Vérifier la semaine » propose de l'ajouter à LISTES.
- **Planning 1.3 — onglets** : ordre remis chaque nuit et à chaque nouvelle semaine, anciennes semaines et onglets techniques cachés (le rangement ne supprime rien ; le passage de nuit garde sa règle du lot 11 : semaines de plus de deux mois recopiées dans HISTORIQUE puis retirées), couleurs par famille, onglet ACCUEIL avec des liens, menus « Ranger les onglets » et « Afficher les onglets cachés ».
- **Relecture indépendante du 09/12 (un tour), corrections** — *appli et serveur* : la vue « Atelier » ne peut plus montrer les séries d'un chantier au nom voisin ; la lettre des séries est toujours B côté serveur ; le serveur vérifie les titres de SÉRIES avant d'y écrire ; la tuile « Atelier » suit le réglage ; la vue gardée est effacée à la déconnexion. *Planning* : le binôme relit la case de l'équipier avant de l'écrire et ne touche jamais une case tapée ou collée au même moment ; « +999 » (numéro hors liste) ne remplace plus la case ; à l'atelier « +hui 903 » s'ajoute dessous ; « b12 » n'est une série que si elle est ouverte dans SÉRIES, jamais après « bât. » ; un onglet ACCUEIL déjà présent n'est plus vidé ; la boîte ne remplace plus un texte libre fini par « ? ».
- **Appli — vue « Atelier » d'un chantier** (tuile dans le chantier, page `atelier.html`) : les séries du chantier en lecture seule pour les poseurs (numéro, type, état, semaines prévues, « faite le »). Jamais l'opérateur, le temps ni un montant. Cachée tant que les séries d'atelier sont éteintes.
- **Appli — fiche de fab** : à la validation, le serveur écrit dans le registre les heures prévues de la fiche et les quantités par épaisseur (« 8x75 + 4x98 » ; « 3x? » quand l'épaisseur manque), seulement si les deux colonnes portent bien leurs titres. Les numéros donnés par le serveur sont en B0001.
- **Boîte des commandes (lot 16 C3)** : un skill écrit un petit fichier à côté du bon de commande ou de l'ARC ; le programme du PC le contrôle et le dépose dans une « boîte » du Drive ; le programme de publication l'inscrit dans COMMANDES et répond par un fichier « retour ». **Éteinte** tant que ses deux réglages sont vides ; une case remplie n'est jamais écrasée ; rien n'est envoyé à un fournisseur. Contrat : `docs/contrat-commandes.md` (version 3).
- Fichiers de l'appli : `apps-script/Atelier.gs` (nouveau), `Series.gs`, `Api.gs`, `Documents.gs`, `atelier.html` et `commun/atelier.js` (nouveaux), `index.html`, `series.html`, `fiche-fabrication.html`, `modeles/fabrication.js` ; boîte : `planning/Boite.gs`, `outils/boite_commandes.py`, `outils/appli_pc.py` ; tests : `lot17-atelier`, `lot17-page`, `lot17-boite`, `test_boite_commandes.py`.
- Fichiers : `planning/Regles.gs`, `Planning.gs`, `Affiche.gs`, `Publication.gs`, `Series.gs`, `Prevision.gs`, `Point.gs`, `Onglets.gs` (nouveau), `outils/construire-planning.js`, les deux fichiers de `A-COLLER-PLANNING/` ; tests : `lot11-regles`, `lot11-planning`, `lot17-prevision`, `lot17-point`, `lot18-onglets`, et les séries des lots 14, 16 et 16 C.

**Pourquoi** : demandes de Franck des 08/12 et 09/12/2026, après l'essai du planning 1.2 sur TEST.

**Pas vérifié** (seul Google peut le dire, c'est dans la procédure d'essais) : ce que Google fait de « +384 » tapé dans une case ; les tailles par case et le centrage sur l'onglet AFFICHE A3 ; le déplacement et le masquage des onglets depuis le passage de nuit ; les liens de la page ACCUEIL ; l'envoi réel du mail du lundi ; pour la boîte : le déplacement d'un fichier et l'écriture du retour dans le vrai Drive, et la synchronisation par Drive pour ordinateur.

**Comment déployer** : pas encore — après les groupes A et B, par la procédure unique d'essais (`docs/essais-groupes.md`). Décisions : D17-1 à D17-27.

## Lot 16 C1 + C2 — Le suivi unique des commandes et l'onglet FOURNISSEURS — programmes du planning seulement (**Commandes d'atelier 2.0**, **Fournisseurs 1.0**) — **construit et testé contre le faux Google ; rien n'a tourné chez Google**

**Quoi**
- **Un seul suivi des commandes, toutes familles**, dans le Sheet « Planning Loué » : onglet **COMMANDES**, une ligne par commande (fournisseur, famille, chantier, série(s), résumé, n° de devis, n° de commande du fournisseur, ARC, semaine de livraison, semaine du besoin, réception, BL, reliquat, bon, annulation). Il remplace les trois onglets de l'ancien classeur Excel.
- **Le programme écrit l'état et l'alerte** (jamais Franck) : 6 états (à commander, commandée, ARC reçu, reçue partiellement, reçue, annulée) et 7 alertes, une seule affichée, la plus grave (semaine à vérifier, remplacée : à annuler, en retard, ARC modifié, ARC manquant, après le besoin, à envoyer).
- **Saisie courte** : « b12 » devient « B0012 » (numérotation du lot 17) et remplit le chantier, la famille et la semaine du besoin (celle où la série est placée dans le planning) ; « a » = aujourd'hui ; « 2 » = « 2027-S02 » ; un numéro de chantier tapé seul est complété ; la famille se remplit d'après le fournisseur quand il n'en a qu'une.
- **Trois listes par formule**, rien à y écrire : **À COMMANDER** (portes, vitrages, bons prêts pas partis), **CDE À RECEVOIR**, **CDE REÇUES**. Une série ne sort de « à commander » que lorsqu'une commande **réellement partie** porte son numéro.
- **Rappel dans SÉRIES et à droite de chaque semaine** (« ▸ ARC reçu S02 », « ⚠ en retard S46 »). Ce que Franck tape lui-même dans ces cases (« sans », une note) n'est jamais effacé.
- **Onglet FOURNISSEURS** (C2) : rempli à la main par Franck, **lu seulement** par le programme (liste de choix, famille automatique, contrôles dans « Vérifier l'atelier »). **Aucune coordonnée de fournisseur dans le dépôt ni dans les tests.**
- **Aucune ligne déplacée ni supprimée par un programme** : une commande reçue est masquée après 15 jours (menu « Afficher toutes les commandes »). **Rien n'est envoyé à un fournisseur.**
- **Premier jour** : l'installation propose de marquer « sans » les séries déjà en cours, pour qu'elles ne sortent pas toutes dans À COMMANDER.
- Fichiers : `planning/Commandes.gs` (réécrit), `planning/Fournisseurs.gs` (nouveau), `planning/Planning.gs` (menu, installation), `outils/construire-planning.js`, les deux fichiers de `A-COLLER-PLANNING/` ; tests : `tests/lot16c-commandes.test.js` (52 tests). L'appli des poseurs, son serveur et ses mails ne changent pas (serveur v11.5, appli 10.6 inchangés).

- **Relecture indépendante du 08/12/2026 (un tour : 1 point bloquant, 9 importants, tous corrigés)** : un calcul parti avant une frappe pouvait remplacer ce que Franck venait de taper (la vraie date de réception remplacée par la date du jour) — le programme n'écrit plus rien sur une ligne qui a changé depuis sa lecture, et la reprend aussitôt ; deux frappes rapprochées se calculent l'une après l'autre (verrou) ; décocher « Reçu » n'efface la date que pour une seule case qui était cochée ; une semaine écrite en entier n'est plus « à vérifier » en vieillissant ; une installation coupée se rattrape à la relance ; un titre changé est nommé ; les cinq listes sont comparées au calcul ; la procédure d'essai ne se contredit plus.

**Pourquoi** : demande de Franck du 08/12/2026 — un seul endroit pour toutes les commandes au lieu de trois onglets Excel, et savoir d'un coup d'œil ce qui n'est pas parti, ce qui est en retard et ce qui arrivera après le besoin.

**Pas vérifié** (seul Google peut le dire) : les formules des listes et celle de la liste des chantiers (essai préalable de 5 minutes dans la procédure), les couleurs, les listes de choix et le masquage dans le Sheet, la vitesse du calcul à la frappe avec plusieurs centaines de lignes, le verrou et le message « titre changé » pendant une frappe, la valeur d'avant d'une case décochée (essai 9 de la procédure), la façon dont Google rend le texte d'une formule (essai 10).

**Comment déployer** : `docs/lot16c-procedure.md` — après le lot 16 A et B ; essai préalable, puis le planning TEST (recoller les deux programmes, « Installer les commandes d'atelier »), puis le vrai planning sur accord de Franck. **Retour arrière** : recoller les deux programmes de la branche `lot-16` ; les onglets restent, plus rien ne les calcule.

**Pas encore construit** : C3 (les skills de commande inscrivent eux-mêmes la ligne et l'ARC, par le pont du PC) et C4 (demandes de prix), voir `docs/lot16c-plan.md`.

## Lot 16 (A et B) — Les séries d'atelier : numéro automatique, fiche de fab « à valider », registre dans le planning — serveur **v11.5**, appli **10.6** — **construit, testé contre le faux serveur et dans Chrome ; livré ÉTEINT ; rien n'a tourné chez Google**

**Quoi**
- **Numéro de série donné par le serveur**, sous verrou : `B0001`, `B0002`… quel que soit le type (numérotation du lot 17 ; la première écriture, `H-0001` / `M-0001` / `A-0001`, n'a jamais été installée). Journal « Séries (journal) » dans le Sheet de l'appli (référence de la fiche → numéro) : une fiche renvoyée par le téléphone retrouve son numéro, un numéro n'est jamais redonné.
- **Fiche de fabrication** : nouvelle liste « Type de série » (« Automatique » par défaut ; le brouillon automatique la reprend). Envoyée par un conducteur ou un admin : numéro tout de suite. Envoyée par un poseur ou un gars de l'atelier : **« à valider »**, sans numéro ; PDF barré « ne pas fabriquer » ; mail « Fiche de fab À VALIDER » au conducteur du chantier.
- **Nouvelle page `series.html`** (tuile « Séries d'atelier », compteur des fiches à valider) : valider (chantier, type, semaine corrigés, note imprimée en tête), annuler avec un motif, **« Nouvelle série »** (un numéro sans fiche), dernières séries, « Mes demandes » pour le poseur, PDF d'une série par le lien du registre. La dernière liste reste lisible hors réseau.
- **Registre** : l'appli écrit chaque série dans l'onglet **SÉRIES** du Sheet « Planning Loué » (une seule fonction ouvre ce classeur en écriture ; garde-fou TEST / PRODUCTION). Planning injoignable : le numéro est donné quand même, la ligne s'écrit au passage suivant (10 minutes).
- **Mails** : envoi « pris » sous verrou ; un envoi coupé n'est **jamais renvoyé tout seul** (alerte « à vérifier »). Rappel à l'admin après 2 jours ouvrés sans validation ; plafond de 20 demandes par jour et par compte.
- **Planning (partie B)** : onglets SÉRIES, SÉRIES FAITES, RÉGLAGES ATELIER (préfixes, 15 types proposés) ; à droite de chaque semaine, « À planifier » et « Séries de la semaine » par formule ; « H12 » tapé dans une case d'atelier est complété et fait passer la série « planifiée » puis « en cours » ; un seul calcul des états (à la frappe, à la demande, la nuit) ; une série faite depuis 7 jours est masquée. **Aucune ligne n'est jamais déplacée ni supprimée par un programme.**
- **Historique** : `outils/reprise_series.py` (sur le PC, une fois) prépare l'onglet ANCIENNES SÉRIES à partir du classeur Excel : année des semaines retrouvée, **nom de l'opérateur non recopié au-delà de 12 mois**, classeur d'origine jamais modifié, rien écrit dans le dépôt.
- **Trois réglages** dans l'onglet *Réglages* (posés décochés par `installerLot16Production`) : le lot lui-même, « le chef d'atelier reçoit les fiches validées », « compte du chef d'atelier qui valide lui-même ».
- Fichiers : `apps-script/Series.gs` (nouveau), `Documents.gs`, `Api.gs`, `Comptes.gs`, `Securite.gs`, `Config.gs`, `modeles/fabrication.js`, `series.html` (nouvelle), `fiche-fabrication.html`, `index.html`, `sw.js`, `commun/config.js`, `planning/Series.gs` (nouveau), `planning/Planning.gs`, `planning/Publication.gs`, `outils/reprise_series.py` (nouveau), `apps-script-test/OutilsTest.gs` ; tests : `tests/lot16-series.test.js`, `tests/lot16-planning.test.js`, `tests/lot16-page.test.js` (vrai Chrome), `tests/test_reprise_series.py`.

- **Relecture indépendante du 08/12/2026 (un tour : 2 points bloquants, 9 importants, tous corrigés ; mineurs utiles repris)** :
  - *rien ne se perd* : les données d'une fiche sont rangées dans Drive **avant** tout le reste ; une fiche n'est validable (et ne reçoit un numéro) que si elles y sont. La fiche d'un conducteur est gardée de la même façon jusqu'à son envoi : si Google coupe le traitement, le passage de 10 minutes finit l'envoi tout seul ;
  - *rien ne se double* : l'envoi a deux étapes (« envoi en cours » : le PDF se fabrique, tout peut être refait ; « envoi des mails » : coupé là, rien n'est refait, alerte). Un PDF qui échoue 3 fois n'est plus retenté (colonne « Essais d'envoi », alerte, relance à la main possible). Le registre est écrit sous verrou (jamais deux lignes pour une série) ;
  - *le téléphone dit vrai* : « déjà validée : série B0012 », « annulée (motif) », « envoi à vérifier par le bureau », au lieu de « enregistrée » ;
  - *éteindre n'abandonne rien* : les fiches déjà « à valider » restent visibles et se valident ; l'appli reste éteinte si le planning n'est pas branché ; alerte si le registre est injoignable plus d'une heure ; pas de rappel le week-end ;
  - *pages* : une actualisation qui échoue ne perd plus la note en cours de frappe ; question avant d'accepter un chantier hors liste ; la fiche de fabrication ne promet plus « chef d'atelier ✓ auto » quand les séries sont en service ; « validée par », la note du conducteur et le bandeau « à valider » ne sont jamais pris d'un téléphone ;
  - *reprise de l'historique* : dans le doute (ligne sans semaine, semaine qui ne suit pas l'ordre), le nom de l'opérateur n'est pas recopié ; un changement d'année doit être confirmé par les lignes suivantes ; toute colonne « opérateur » est traitée ; les remarques libres des lignes anciennes ne sont pas recopiées.

**Pourquoi** : demande de Franck du 08/12/2026 — un seul registre des séries, un numéro qui ne dépend plus d'un classeur Excel tenu à la main, et la fiche d'un poseur relue par un conducteur avant de partir à l'atelier.

**Pas vérifié** (seul Google peut le dire) : les formules des listes (« ; »), les couleurs et le masquage dans le Sheet, le verrou avec deux envois au même instant, l'absence de nouvelle autorisation, un vrai téléphone.

**Comment déployer** : `docs/lot16-procedure.md` — après le groupe A ; envoi sur TEST par Franck, installation, case à cocher. **Retour arrière** : décocher la case « Séries d'atelier ».
## Lot 5b — Un seul mail par fiche (adresses connues, en copie cachée) — serveur **v11.2**, appli **10.3** — **construit, testé contre le faux serveur seulement ; livré ÉTEINT** (rien n'a tourné chez Google)

**Quoi**
- **Nouveau réglage `MAIL_UNIQUE`** dans les « Propriétés du script » (la liste de réglages du serveur, hors du code) : `non` (défaut), `cache` ou `conducteur`. Lu à chaque fiche : il se change **sans recoller le serveur ni refaire de déploiement**. Absent ou mal tapé = `non`. `verifierConfig` affiche la valeur lue.
- **`non`** : le serveur envoie les mails **exactement comme avant** (un mail par adresse connue).
- **`cache`** : les adresses **connues du Sheet** d'une fiche reçoivent **un seul mail**, « À » vide, toutes en copie cachée (personne ne voit l'adresse des autres). Une seule copie du PDF dans « Messages envoyés » de Gmail au lieu d'une par destinataire.
- **`conducteur`** : pareil, avec le conducteur du chantier en « À » s'il est déjà destinataire de la fiche (son adresse devient visible des autres : solution de secours si `cache` échoue aux essais, validée le 18/11).
- **Les demandes d'absence ne sont jamais groupées** (un mail par personne, comme avant).
- **Retour automatique au chemin d'avant (un mail par adresse) pour la fiche en cours** : une seule adresse connue ; plus de 40 ; quota du jour insuffisant pour tout le groupe ou qui entamerait ta réserve de 20 ; refus de Google (une ligne « repli » dans l'onglet *Journal*). Il n'y a donc **jamais de mail groupé dans l'onglet *Mails en attente*** : cet onglet et le renvoi automatique ne changent pas.
- **Rien ne change pour les adresses tapées à la main** : mail séparé, texte imposé, 2 par fiche, 10 par jour, copie cachée au conducteur. `envoyer_`, `differer_`, la boucle des adresses libres et `renvoyerMailsEnAttente` ne sont pas modifiées ; les deux tests « photographie » du lot 0 passent **sans avoir été touchés**.
- **Textes** (vrais avec ou sans le mail unique) : la note de réunion annonce « 3 destinataires (2 choisis + le conducteur du chantier). » au lieu de « 3 mails partiront » ; fin d'envoi « ✓ Compte rendu du 06/11/2026 envoyé — 3 destinataires » ; réponse du serveur et onglet *Envois* : « envoyé à 3 destinataire(s) » ; `verifierConfig` : « Destinataires de mails encore possibles aujourd'hui ».
- **Fonction d'essai `essaiMailUnique`** (copie TEST seulement) : un mail sans « À » à tes adresses, pour vérifier que Google l'accepte et compte bien les copies cachées ; elle refuse de partir si le quota du jour est trop bas (au lieu d'annoncer à tort un refus de Google).
- **Geste d'essai `lireMailsEssai`** (porte de la copie TEST seulement, lecture seule) : relit les derniers mails du chantier d'essai comme la purge les lira, pour vérifier avant d'allumer que Gmail rend bien les copies cachées.
- **Relecture indépendante du 19/11/2026** (un tour, rien de bloquant) : absences sorties du mail groupé, réglage lu hors du bloc d'envoi (plus de ligne « repli » trompeuse), procédure complétée (contrôle de la purge, essai E3 bis du mode `conducteur`).
- **Purge des mails de plus de 3 mois** : `Purges.gs` n'est pas modifié ; un mail groupé est reconnu comme les autres (test ajouté).

**Pourquoi** : Gmail partage les 15 Go du compte avec Drive, et chaque destinataire d'une fiche gardait sa copie du PDF dans « Messages envoyés ». **Le gain n'est pas chiffré** : regarde la ligne Gmail de l'onglet *Stockage* avant d'allumer ; la purge des mails de plus de 3 mois borne déjà cette place. **Le quota ne change pas** : Google compte les destinataires, pas les mails. Plan : `docs/lot5-mail-unique.md` (version 2, après critique indépendante).

**Le faux Google des tests a été corrigé d'abord** (`tests/gas-harness.js`) : il compte chaque adresse de « À », « Copie » et « Copie cachée », et refuse un mail à plus de 50 destinataires, comme le vrai. Toutes les séries passaient encore après ce seul changement.

**Tests** : nouvelle série `tests/lot5b-mail-unique.test.js` (39 tests) ; un test de plus dans `tests/lot5-mails.test.js`. **Tests existants mis à jour** (textes et numéro de version seulement, jamais un nombre de mails attendu) : `tests/lot0.test.js` (version), `tests/lot1-api.test.js` (« Envoyé à 2 destinataire(s) »), `tests/lot3-notes.test.js`, `tests/lot5-stockage.test.js`, `tests/lot8-note.test.js` (version), `tests/lot8-page.test.js` (textes, version).

**Pas vérifié** (le faux Google ne peut pas le dire) : Google accepte-t-il un mail sans « À » (E1) ; le mail arrive-t-il en boîte de réception sur Outlook et Gmail (E2) ; les copies cachées sont-elles lisibles dans « Messages envoyés », ce dont la purge a besoin (E3) ; le quota compté par Google (E4) ; une adresse fausse dans le groupe (E5). **Ne pas passer `MAIL_UNIQUE` à `cache` avant ces cinq essais.**

**Comment déployer** : `docs/lot5b-procedure.md`. Mise en service **une semaine après le lot 8** (la branche `lot-5b` contient le lot 8). Coller le serveur ne change rien à l'envoi tant que le réglage reste à `non`. **Retour arrière** : remettre `MAIL_UNIQUE` à `non` (30 secondes, effet immédiat).
## Groupe B — les lots 10a-1, 10a-2 et 10b, livrés ensemble par-dessus le groupe A — serveur **v11.5**, appli **10.6** — **testé contre le faux serveur et dans Chrome ; rien n'a tourné chez Google**

**Quoi** : les trois lots décrits ci-dessous (« À commander », les articles habituels, le point du vendredi), remis par-dessus le groupe A (lots 8d, 12, 13 et 14) en une seule livraison. Les numéros v11.2 à v11.4 et 10.3 / 10.4 écrits dans leurs entrées sont ceux d'avant le regroupement : **la livraison est la v11.5 / 10.6**.

**Pourquoi** : décision de Franck du 20/11/2026 — groupe A, puis groupe B, puis mail unique ; moins d'envois sur TEST et de mises en production.

**Tests** : toutes les séries du serveur et des pages passent sur la branche fusionnée ; les tests lisent désormais la version du serveur dans `apps-script/Config.gs`.

**Comment déployer** : `docs/essais-groupe-b.md` (un envoi sur TEST, une séance, une mise en production : `installerLot10Production`, `demarrerPointDuVendredi`).

**Retouche du 08/12/2026 — relevé des huisseries (lot 15), dans le groupe B seulement** : le bouton **« Saisir les 3 cotes »** est retiré, à la demande de Franck après l'essai du groupe A (dont l'empreinte ne change pas). Il reste **Conforme / Non conforme**. Rien n'est perdu : sous « Non conforme », les trois cases se remplissent toujours ; une cote hors de la plage admise est dite par l'appli ; un brouillon commencé avec l'ancien bouton revient avec ses cotes, et l'avis est calculé comme avant. Page seule (`reception-huisseries.html`) : **le serveur ne change pas** (v11.5, même empreinte), l'appli reste **10.6** ; les pages sont lues « réseau d'abord », les téléphones prennent donc la nouvelle page sans changer de numéro. Tests : `lot15-releve` 35, `lot15-page` 40.

## Lot 10b — le point du vendredi (un mail par semaine à Franck) — serveur **v11.4**, appli inchangée (**10.4**) — **construit, testé contre le faux serveur seulement** (rien n'a tourné chez Google, aucun mail n'est parti)

**Quoi**
- **Un mail à Franck seul, le vendredi, au premier passage du réveil des 10 minutes après 14 h** (heure de Paris), sans pièce jointe, pris sur la réserve du bureau. **Il part toujours**, même vide (« rien à signaler »).
- Trois parties : **signalements de la semaine** (depuis le mail précédent : chantier, type, urgence, auteur, état) ; **rappel** des « Bloquant » restés « À traiter » depuis 7 jours ou plus ; **point de santé** (mails reportés encore en attente ; place du compte d'après l'onglet *Stockage* ; fiches en erreur ou en attente de leurs photos d'après l'onglet *Envois*).
- Un onglet absent ou illisible ne fait pas échouer le mail : sa partie dit « indisponible ».
- Mail en échec : nouvel essai à chaque passage jusqu'à 18 h, puis abandon pour la semaine (ligne au Journal) ; jamais le samedi, jamais deux la même semaine.
- **Mise en service** : `demarrerPointDuVendredi()` ; arrêt : `arreterPointDuVendredi()` ; essai à la demande : `essaiPointDuVendredi()` ; `verifierConfig` complété.
- **Lecture seule** : aucun onglet n'est modifié. **Aucune page ne change.**
- Fichiers : `apps-script/PointVendredi.gs` (nouveau), `Comptes.gs` (appel à la fin de `traiterComptes`, après le récapitulatif « À commander »), `Config.gs` (`VENDREDI_HEURE`, `VENDREDI_FIN_ESSAIS`, `VENDREDI_RAPPEL_JOURS`), `Admin.gs` (`verifierConfig`), `outils/construire.js` ; tests `tests/lot10-vendredi.test.js`.

**Pourquoi** : voir chaque semaine, sans ouvrir le Sheet, ce qui a été signalé et ce qui traîne ; et savoir que l'appli tourne (`docs/lot10-plan.md`, chapitre 6).

**Pas dans ce lot** : comptes bloqués, fiches restées dans un téléphone, dernière connexion (lot 10b-2, plus tard) ; points ouverts des notes de réunion (idée 7, abandonnée pour l'instant).

**Pas vérifié** : rien n'a tourné chez Google ; l'affichage du mail dans Outlook et sur téléphone ; l'heure réelle d'arrivée.

**Comment déployer** : `docs/lot10-procedure.md`, partie « Lot 10b » (serveur seul : coller, `demarrerPointDuVendredi`, `verifierConfig`, nouveau déploiement).

## Lot 10a-2 — « À commander » : articles habituels, propositions, onglet *Articles* — serveur **v11.3**, appli **10.4** — **construit, testé contre le faux serveur seulement** (rien n'a tourné chez Google)

**Quoi**
- **Les gros boutons des articles habituels** : en haut de `commander.html`, les 5 articles que **ce compte** demande le plus, avec la dernière quantité. Un toucher remplit « Quoi ? » et la quantité (modifiable) ; il reste « Demander ». Rien tant qu'il n'a rien demandé. Recomptés à chaque affichage à partir de « Mes demandes » (90 jours) et des demandes en attente d'envoi : hors réseau aussi, et refaits tout seuls après une réinstallation.
- **Les propositions pendant la frappe** : dès 2 lettres, 3 gros boutons au plus sous « Quoi ? » (48 px au moins) ; ses demandes passées d'abord, puis la liste du Sheet. Sans majuscules ni accents, au début de chaque mot, « x » comme « × ». **Aucune liste à dérouler** (ni `select`, ni `datalist`) ; texte libre toujours possible.
- **L'onglet *Articles*** (facultatif, créé vide par `installerLot10Test` / `installerLot10Production`) : une colonne, un article par ligne. Donné avec « Mes demandes », aux comptes connectés seulement, et seulement s'il a changé ; gardé dans le téléphone. 500 articles et 80 caractères au plus, doublons retirés. Vide, absent, très long, illisible : tout marche.
- **Clavier ouvert** : la barre du haut ne reste plus collée quand il reste peu de hauteur ; le champ, les 3 propositions, « Quantité » et « Demander » tiennent dans 280 px (mesuré dans Chrome, écran réduit).
- Seulement pour « À commander » (pas « Outil en panne »).
- Fichiers : `apps-script/Demandes.gs` (`demArticles_`, étape d'installation, `verifierConfig`), `Api.gs`, `Config.gs` ; `commander.html`, `commun/commander.js`, `commun/config.js` ; tests `tests/lot10-demandes.test.js` (46, dont les 2 des corrections du 10a-1) et `tests/lot10a2-page.test.js` (31, vrai Chrome) ; `tests/faux-serveur.js` (réglage `articles`).

**Pourquoi** : redemander les mêmes vis chaque semaine doit prendre un toucher, pas une saisie avec des gants (`docs/lot10-plan.md`, chapitres 3.4 et 4).

**Le brouillon automatique n'est pas touché** : un bouton touché compte comme une saisie (l'article et la quantité sont gardés et restaurés). `commun/brouillon.js` et `commun/api.js` ne sont pas modifiés.

**Tests existants mis à jour** : la version du serveur citée par les séries (`v11.3`) ; les numéros d'étapes de l'installation du lot 10 (3 étapes) ; `tests/lot10-page.test.js` attend que le message ait changé avant de lire une réponse (il échouait sur un PC chargé, sans rapport avec ce lot : `DECISIONS.md`, D10-41).

**Pas vérifié** : rien n'a tourné chez Google (création et lecture de l'onglet *Articles*) ; **le vrai clavier, avec des gants**, sur Android et sur iPhone ; plein soleil.

**Comment déployer** : `docs/lot10-procedure.md`, partie « Lot 10a-2 » (après le lot 10a-1 : coller le serveur v11.3, relancer `installerLot10Production`, `verifierConfig`, nouveau déploiement, fusion).

## Lot 10a-1 — « À commander » : le petit matériel des poseurs — serveur **v11.2**, appli **10.3** — **construit, testé contre le faux serveur seulement** (rien n'a tourné chez Google, aucun mail n'est parti)

**Quoi**
- **Une tuile « À commander » sur l'accueil**, sous « Hors chantier » : aucun chantier à choisir. Page `commander.html` : deux gros boutons **À commander** (choisi d'avance) / **Outil en panne**, deux champs **Quoi ?** (80 caractères) et **Quantité** (30 ; « Précision (facultative) » pour un outil en panne), bouton **Demander**. Aucune liste à dérouler.
- **Une demande = un article**, envoyé tout de suite ; la page est prête pour le suivant. Le nom du poseur est celui de son **compte**, jamais saisi.
- **Chemin** : la file d'attente commune, nouveau type de fiche « demande », traité comme une note de chantier : compte obligatoire (sans compte, la demande attend dans le téléphone), contrôle du téléphone partagé, ni PDF, ni mail à l'envoi, renvoi sans doublon.
- **Un mail par jour à Franck, du lundi au vendredi, vers 15 h 45** : « À commander — mardi 17/11 (3 demandes) », « À COMMANDER » puis « OUTIL EN PANNE », une ligne par demande (poseur, quoi, quantité). Aucun mail s'il n'y a rien. Il est lancé par le « réveil » des 10 minutes qui existe déjà (aucun réveil en plus), à l'heure de Paris été comme hiver.
- **Si le mail ne peut pas partir** : nouvel essai toutes les 10 minutes jusqu'à 17 h 30, puis report en tête du mail suivant (« DEMANDES NON ENVOYÉES HIER »).
- **Le téléphone dit quand la demande part** : « ✓ Elle part dans le récapitulatif d'aujourd'hui (vers 15 h 45). » ou « ✓ Le récapitulatif d'aujourd'hui est déjà parti : elle sera dans celui de lundi 23/11. » ou, sans réseau, « ⏳ En attente… ».
- **« Mes demandes »** (les siennes, 90 jours), gardées dans le téléphone par compte : « ⏳ en attente d'envoi », « partira dans le prochain récapitulatif », « récapitulatif du 17/11 », « ✓ Commandé ».
- **Onglet *Demandes*** : Date, Poseur, Type, Quoi, Quantité, **Commandé** (case posée par le serveur sur chaque nouvelle ligne), Récapitulatif du, Compte, N° de fiche. Titres changés : rien n'est lu ni écrit, les demandes attendent dans les téléphones, Franck reçoit un mail (un par jour au plus).
- Limites : 30 demandes par compte et par jour ; un texte qui commence par « = » ne devient pas une formule.
- **Deux phrases de renvoi** : sur « À commander », « Menuiserie cassée ou manquante ? Utilise Signaler. » ; sur « Signaler », « Vis, consommables, outil en panne ? Utilise À commander (sur l'accueil). » « Signaler » ne change pas autrement.
- Fichiers : `apps-script/Demandes.gs` (nouveau), `Api.gs`, `Comptes.gs` (appel du récapitulatif à la fin de `traiterComptes`), `Securite.gs` (`mailBureau_`), `Config.gs`, `Admin.gs` (`verifierConfig`), `apps-script-test/OutilsTest.gs` ; `commander.html` (nouvelle), `commun/commander.js` (nouveau), `commun/ui.js`, `commun/config.js`, `index.html`, `signaler.html`, `sw.js`, `outils/construire.js` ; tests `tests/lot10-demandes.test.js` (36) et `tests/lot10-page.test.js` (27, vrai Chrome). `commun/api.js` et `commun/brouillon.js` ne sont pas modifiés.

**Pourquoi** : les poseurs demandaient le petit matériel par téléphone ou par message, au fil de la journée. Une seule liste, un seul mail à une heure où Franck peut encore commander (`docs/lot10-plan.md`, version 3).

**Pas dans ce lot** : les gros boutons des articles habituels, les propositions pendant la frappe et l'onglet *Articles* (lot 10a-2) ; le mail du vendredi (lot 10b).

**Trois écarts avec le plan, pour la sécurité des données** (`DECISIONS.md`, D10-2, D10-7, D10-8) : titres de l'onglet changés → les demandes attendent dans les téléphones au lieu d'être « notées quand même » ; un premier passage après 17 h 30 n'envoie plus le mail ce jour-là ; après 17 h 30 sans passage, le téléphone nomme le jour suivant.

**Tests existants mis à jour** (ce que le lot change, rien d'autre) : la version du serveur citée par `tests/lot0.test.js`, `lot3-notes`, `lot5-stockage`, `lot8-note`, `lot8-points`, `lot8-page`, `lot8c-page` ; `tests/lot0.test.js` installe le lot 10 avant `verifierConfig`. Le faux Google (`tests/gas-harness.js`) sait calculer l'heure dans un fuseau donné (option éteinte par défaut).

**Pas vérifié** : tout ce qui se passe chez Google (la case à cocher posée par le serveur, l'heure de Paris, l'envoi et l'heure réelle du mail, son affichage dans Outlook) ; le clavier ouvert avec des gants ; plein soleil ; une barre de réseau. Ce sont les étapes B et C de la procédure.

**Comment déployer** : `docs/lot10-procedure.md` (après le lot 8 ; le serveur d'abord, puis `installerLot10Production`, `verifierConfig`, nouveau déploiement, fusion).

**Relecture indépendante (17/11/2026, un tour) : rien de bloquant.** Corrigé : deux demandes envoyées à la même seconde par deux téléphones ne peuvent plus s'écrire l'une sur l'autre ; une panne du Sheet juste après l'envoi du récapitulatif ne fait plus repartir le mail ; boutons du panneau de la file à 48 px.

## Lot 15 — Réception support : le relevé des huisseries banche — dans le groupe A (serveur **v11.4**, appli **10.5**, numéros inchangés) — **construit, testé contre le faux serveur et dans Chrome, relu par un agent indépendant et corrigé ; rien n'a tourné chez Google**

**Quoi**
- **Saisie rapide (retouche du 04/12/2026, à la demande de Franck)** : pour la largeur et pour la hauteur, deux gros boutons **Conforme / Non conforme**. « Conforme » : un appui, aucune cote. « Non conforme » : la cote relevée est **obligatoire**, tapée dans la case de sa position (Haut / Milieu / Pied). Le PDF écrit « Conforme » à la place des cotes non tapées (jamais de cote inventée). La saisie des trois cotes reste, par le bouton « Saisir les 3 cotes (l'appli calcule) ». La huisserie suivante propose le repère d'après (B101 → B102). Les deux règles (plage + 4 mm, aplomb non exigé) sont **confirmées par Franck**.
- **Nouvelle page `reception-huisseries.html`**, ouverte par un cinquième bouton « Huisseries banche (relevé des cotes) » de la réception support. Sur une même fiche : **jusqu'à 25 huisseries**, chacune avec sa localisation, ses trois largeurs en fond de feuillure (haut, milieu, pied), sa hauteur depuis le trait de niveau (facultative), son aplomb (Bon / Pas bon + mm), un commentaire et **3 photos au plus** ; des **remarques libres** avec photos.
- **L'appli calcule l'avis** (conforme / non conforme / non évaluée) à partir d'une cote théorique et d'une plage admise saisies **une fois par type de porte** (plage proposée : théorique → théorique + 4 mm, modifiable). Jamais « conforme » par défaut : il faut les trois largeurs et une plage complète (mini et maxi), plus la hauteur si une plage de hauteur est saisie ; l'aplomb n'est pas exigé. L'avis se corrige à la main, et le PDF le dit.
- **Le PDF** (`modeles/huisseries.js`, le même fichier pour la page et pour le serveur) : tableau récapitulatif, bilan, « Reprises à effectuer », signature, puis les photos justificatives huisserie par huisserie.
- **Serveur** : même type de fiche (`reception-support`, lot « huisseries ») → même dossier Drive, même onglet *Réceptions Support*, **aucune installation**. Une fiche peut porter jusqu'à **80 photos si elles sont légères** (8 Mo en tout) ; jusqu'à 15 photos, rien ne change pour les autres fiches. Une photo légère compte pour un quart dans le plafond de 400 photos par jour. Les photos d'une fiche sont lues en une seule fois.
- **Repli** : si Google n'arrive pas à fabriquer le PDF avec ses photos (deuxième échec, échec après plus de 2 min 30, ou exécution coupée pendant le PDF), le relevé part **sans les photos**, qui sont gardées dans un dossier « PHOTOS - … » à côté du PDF ; Franck reçoit une alerte, et l'endroit est écrit dans l'onglet *Envois* et dans le *Journal*.
- **Relecture indépendante du 04/12/2026 (un tour : 1 point bloquant, 7 importants, tous corrigés)** : un aplomb « Bon » sans aucune cote ne donne plus « Conforme » ; un avis corrigé à la main est retiré dès qu'une cote ou la plage change ; « aucune huisserie + simples remarques » ne dit plus « sans réserve » ; le serveur écrit des **marques d'étape** dans l'onglet *Envois* (une panne de Drive ne déclenche plus le repli à tort ; une exécution coupée après le rangement du PDF n'est pas refaite, Franck est prévenu) ; la ligne du Sheet et le déplacement des photos ne se font qu'une fois les mails partis ; deux ajouts de photos en même temps ne dépassent plus les plafonds, et « Envoyer » attend la fin d'un ajout ; un objet envoyé à la place d'un texte ne casse plus rien. Pour toutes les fiches : une panne pendant la lecture des photos est maintenant notée « erreur » (au lieu de laisser la fiche « en cours » 7 minutes).
- Photos du relevé réduites à **640 points** (100 Ko au plus) ; aperçu sans recopie des photos en mémoire.
- Fichiers : `reception-huisseries.html` (nouvelle), `modeles/huisseries.js` (nouveau), `reception-support.html`, `sw.js`, `apps-script/Api.gs`, `Documents.gs`, `Securite.gs`, `apps-script-test/OutilsTest.gs` (une lecture de plus par la porte de service) ; tests : `tests/lot15-releve.test.js` (35), `tests/lot15-page.test.js` (39, vrai Chrome), `tests/reel-lot15.js` et `tests/photos_essai.py` (essai grandeur nature, à lancer après l'envoi sur TEST).

**Pourquoi** : demande de Franck du 04/12/2026 — la réception support par points ne convient pas aux huisseries banche ; il lui faut un tableau de cotes par huisserie et les photos en dessous, comme sur ses relevés faits à la main.

**Pas vérifié** : la fabrication par Google d'un PDF de 75 photos (temps, poids, coupure des pages) ; la lisibilité de l'écran du télémètre à 640 points ; un vrai téléphone.

**Comment déployer** : avec le groupe A, sans rien de plus (`docs/lot15-procedure.md`, `docs/essais-groupes.md`). **Retour arrière** : retirer le bouton de `reception-support.html`.

## Lot 14 — La demande d'absence reliée au planning — serveur **v11.4**, appli **10.5** — **construit, testé contre le faux serveur et dans Chrome ; livré ÉTEINT ; rien n'a tourné chez Google**

**Quoi**
- **Nouvelle ligne « Adresses de la direction » dans l'onglet *Réglages* du Sheet** (1 à 3 adresses, écrites par Franck ; posée par `installerLot14Production`, case vide). **Case vide : les demandes d'absence partent exactement comme avant**, jamais bloquées, et Franck reçoit une alerte (une par jour au plus).
- **Allumé** : le mail part **à la direction seule**, avec le PDF et deux boutons « ✅ Accepter » / « ❌ Refuser » (faits en tableau, pour Outlook ; liens aussi écrits en clair). Le lien, **signé par le serveur**, à **usage unique**, valable **7 jours**, ouvre la nouvelle page `absence-reponse.html` : elle rappelle la demande (sans le motif) ; **« Confirmer » décide** (deux clics en tout, sans compte).
- **Acceptée** : mail d'information au conducteur de travaux (qui, quand, durée, appellation du planning ; jamais le motif) ; **refusée** : rien. Le poseur lit l'état dans **« Mes demandes »**, en haut de la page d'absence (En attente, Acceptée, Refusée, Sans réponse), y compris hors réseau.
- **Données personnelles** : le motif et les précisions ne sont plus écrits que dans le mail de la direction et son PDF (le mail envoyé est **mis à la corbeille de Gmail** juste après l'envoi — exactement ce message, rendu par Gmail à l'envoi : il ne reste pas lisible dans « Messages envoyés », et un mail reçu n'est jamais touché). Onglet *Absences* : « (réservé à la direction) » ; nouvel onglet *Absences suivi* sans motif ; le PDF n'est plus rangé dans Drive ; rien dans « Mails en attente » (si le mail ne part pas, la demande reste dans le téléphone).
- **Planning** (`planning/Publication.gs`, `planning/Regles.gs`) : chaque nuit, et avant chaque publication, les absences acceptées sont lues dans l'appli (lecture seule) et inscrites dans les cases du gars, retrouvé par son compte de l'appli : « Congés », « École », « Formation », sinon « Absent ». Journal dans l'onglet *ABSENCES* du planning.
- `commun/config.js` : « ?env1=test » / « ?env1=prod » choisit le serveur pour une page seulement, sans rien retenir.
- Fichiers : `apps-script/Absences.gs` (nouveau), `Documents.gs`, `Api.gs`, `Comptes.gs`, `Admin.gs`, `Config.gs` ; `absence.html`, `absence-reponse.html` (nouvelle) ; `planning/` ; tests : `tests/lot14-absences.test.js` (46), `tests/lot14-planning.test.js` (21), `tests/lot14-page.test.js` (13, vrai Chrome).
- **Relecture indépendante du 20/11/2026** (un tour, lots 11.1 et 14 ensemble) : rien de bloquant ; cinq points importants corrigés (date d'une demande d'un seul jour écrite en texte ; mail à la direction jamais envoyé deux fois et demande cachée au poseur tant qu'il n'est pas parti ; absence toujours inscrite sur la ligne du bon gars ; « 901 R+1 » plus jamais coupé) et une douzaine de mineurs. Le point laissé à Franck (la boîte « Messages envoyés » garde le mail de la direction) est réglé le 20/11 : le mail part à la corbeille (D14-26).

**Pourquoi** : demande de Franck du 19/11/2026 — la direction répond d'un clic, le planning se met à jour tout seul, et le motif ne circule plus.

**Pas vérifié** : l'aspect du mail dans Outlook ; les indésirables ; une vraie messagerie qui ouvre les liens toute seule ; tout ce qui dépend de Google.

**Comment déployer** : `docs/lot14-procedure.md`. Coller le serveur ne change rien tant que la case « Adresses de la direction » est vide. **Retour arrière** : effacer cette case (30 secondes).

**Relecture indépendante des changements du 20/11** (un tour, rien de bloquant) : la corbeille ne cherche plus dans Gmail (elle jette le message rendu par l'envoi), rien ne peut plus être oublié par le passage de 10 minutes, les mots de santé sont reconnus par leur début (« Accidenté du travail » → Absent).

**Réponses de Franck du 20/11/2026, intégrées** : adresses de la direction dans le Sheet (pas dans le programme) ; case vide = comme avant + alerte ; mail de la direction à la corbeille de Gmail ; appellations RTT et Récupération ; sur la copie TEST, l'installation met l'adresse de Franck et les liens mènent à la copie d'essai, sans rien saisir dans l'éditeur.

## Lot 11.1 — Le Sheet « Planning Loué » (deux programmes, hors de l'appli) — **construit, testé contre un faux Google seulement ; rien n'est installé chez Google**

**Retours sur l'affiche A3 (08/12/2026, après l'essai de la 1.1) — « Planning Loué 1.2 »** (testé contre le faux Google, et la page imprimée dans le vrai Chrome du PC ; rien n'a tourné chez Google) :
- **Impression directe.** « Affiche A3 » (menu ou raccourci) n'ouvre plus un PDF à imprimer à la main : la petite fenêtre porte l'affiche en page (`@page` A3 paysage) et ouvre **la fenêtre d'impression du navigateur** ; il reste un clic sur « Imprimer ». Avec des remarques, elles s'affichent d'abord, avec le bouton « Imprimer l'affiche ». Le lien du PDF reste dans la fenêtre, en secours. Le menu s'appelle maintenant « Affiche A3 : vérifier, préparer, imprimer ».
- **Atelier** : sur l'affiche, la tâche est **au-dessus** de son chantier, comme dans le planning (plus « Huisseries 427 … » sur une ligne).
- **Gras** : le nom du gars, les chantiers et les tâches sont en gras ; le numéro du chantier reste petit et maigre.
- **Plusieurs chantiers (ou tâches) dans la même case** : l'un **sous** l'autre, plus jamais côte à côte. La ligne du gars est plus haute ; le texte de toute l'affiche est réduit si besoin pour que tout tienne sur **une** A3. Les colonnes « Véhicule » et « Nom » prennent la largeur de leur texte.
- Le PDF publié pour les gars (programme de publication) est fait avec la même affiche : il prend la même présentation.
- *Fichiers* : `planning/Regles.gs` (`plTexteAffiche_`, `plTexteAfficheAtelier_`, `plAffiche_`, `plMesuresAffiche_`, nouvelles `plLargeurTexte_`, `plRunsAffiche_`, `plHtmlAffiche_`, `plFenetreAffiche_`), `planning/Affiche.gs`, `planning/Planning.gs`, `docs/guide-planning.md` (le **1 du pavé numérique** pour le raccourci sur un clavier AZERTY, « Imprimer l'affiche »).
- *Tests* : `tests/lot11-regles.test.js` (50), `tests/lot11-planning.test.js` (36), `tests/lot11-publication.test.js` (26), `tests/lot14-planning.test.js` (21), `tests/lot11-livraison.test.js` (4). Dans le vrai Chrome : trois affiches d'essai (12 + 4 gars, 20 + 7 gars très chargés, 3 + 1) sortent chacune sur **une** page A3 en paysage.
- *À faire* : recoller `A-COLLER-PLANNING/1-Programme-du-planning.gs` (et `2-Programme-de-publication.gs` s'il est installé). « À propos » doit afficher **Planning Loué 1.2**. Aucune nouvelle autorisation Google.
- *Pas vérifié sur le vrai Google* (à regarder à l'essai) : que la fenêtre d'impression s'ouvre bien depuis la petite fenêtre de Google Sheets, et qu'elle propose A3 paysage avec l'imprimante du bureau (sinon : le lien « ouvre le PDF A3 ») ; les couleurs à l'impression (case « Graphiques d'arrière-plan ») ; la hauteur des lignes de l'onglet « AFFICHE A3 » (elle est estimée).

**Retours du premier essai (08/12/2026) — « Planning Loué 1.1 »** (essai de Franck sur le Sheet TEST, semaine 50 ; testé contre le faux Google seulement) :
- *Couleurs par équipe* : toute la ligne d'un gars (véhicule, nom, les cinq jours) et sa ligne « véhicule du jour » prennent la couleur de son **véhicule de la semaine** ; deux gars du même véhicule ont la même couleur. Avant, chaque case prenait la couleur du véhicule *du jour*, d'où l'impression de couleurs « par chantier ». Une case « véhicule du jour » **remplie devient grise**. Sur l'affiche, le changement reste écrit entre crochets.
- *Plus de « ½ », « ¼ » devant les chantiers* : les chantiers l'un sous l'autre (4 au plus), à la pose comme à l'atelier. Une part tapée ou ancienne devant un chantier (ou devant « Atelier », « Bureau ») est retirée. Elle est gardée devant une **absence** (« ½ Congés »), parce que le programme des absences inscrit des demi-journées, et devant un **texte libre** (« ½ journée chez le client » : le programme ne retire jamais un morceau d'un texte qu'il ne connaît pas).
- *Demi-journée d'absence acceptée (lot 14)* : elle est maintenant toujours **ajoutée** dans la case, sans rien retirer. Avant, dans une journée coupée en deux, elle remplaçait sa moitié ; sans les « ½ », deux lignes ne disent plus laquelle est celle du matin, et un chantier aurait pu disparaître du planning.
- *Atelier* : chaque tâche sur deux lignes, la tâche puis le chantier dessous ; `hui 901 + prep 903` est complété. La liste des tâches est dans *LISTES*, **colonne K** (remplie à l'installation : Huisseries, Préparation, Gaines techniques, Vantaux GT), proposée dès les premières lettres.
- *Lisibilité* : le numéro du chantier est écrit plus petit que le nom (planning et affiche A3) ; le titre « Semaine N + dates » est centré au-dessus des cinq jours.
- *Hauteurs et largeurs* : ligne « véhicule du jour » moins haute, lignes des gars plus hautes (selon le nombre de lignes écrites et la largeur de la colonne) ; colonnes plus larges pour un onglet neuf ; **les largeurs réglées à la main ne sont plus touchées**, et « Créer la semaine suivante » les reprend. Un onglet resté exactement aux largeurs de la version 1.0 prend les nouvelles à la première vérification.
- *Haut de la semaine* : l'état de la publication (C2 et D2 réunies) passe à la ligne et se lit en entier.
- *Affiche A3 en un geste* : la commande « Affiche A3 : vérifier, préparer, ouvrir le PDF » (fonction `menuAffiche`) vérifie, refait l'affiche et ouvre le PDF ; les remarques s'affichent d'abord s'il y en a. Elle s'importe comme **macro** pour avoir un raccourci clavier (Ctrl + Alt + Maj + chiffre). Un bouton dessiné n'a pas été retenu : il ne marche pas sur téléphone et serait à refaire dans chaque onglet.
- *« Vérifier la semaine » visible* : une case à cocher en haut de la semaine (à droite de « Publier »), le résultat écrit à côté, la liste complète en note de cette case.
- *Tests* : `tests/lot11-regles.test.js` (46), `tests/lot11-planning.test.js` (36), `tests/lot11-publication.test.js` (26), `tests/lot14-planning.test.js` (21), `tests/lot11-livraison.test.js` (4). Le faux Google connaît maintenant le texte à deux tailles, les notes, les cases fusionnées, les largeurs et la fenêtre.
- *Relecture indépendante* (un tour, rien de bloquant) : corrigés avant livraison — une tâche de la liste contenant « + » était coupée et la case grossissait à chaque vérification ; une part devant un texte libre était perdue ; une demi-journée d'absence pouvait retirer un chantier ; un onglet de la version 1.0 ne se mettait pas à niveau en entier (semaine suivante, largeurs, colonne K, case « Vérifier » au format texte) ; l'état de la publication était coupé ; « Livraison 12 portes » voyait son 12 écrit en petit.
- *À faire* : recoller `A-COLLER-PLANNING/1-Programme-du-planning.gs` (et `2-Programme-de-publication.gs` s'il est installé). « À propos » doit afficher **Planning Loué 1.1**. Sur un onglet déjà créé : lancer une fois **Vérifier la semaine** par le menu (il prend la nouvelle présentation ; la colonne K de *LISTES* reçoit les tâches de départ si elle est vide). Importer la macro (`docs/guide-planning.md`).
- **Nouvelle autorisation Google** : la fenêtre de « Affiche A3 » fait demander par Google, à la première commande du menu et pour chaque personne qui s'en sert, le droit d'« afficher du contenu dans des fenêtres » (`script.container.ui`, vérifié dans la documentation officielle le 08/12/2026). Seul le programme du planning est concerné ; il ne touche toujours que ce Sheet.
- *Pas vérifié sur le vrai Google* (à regarder pendant l'essai) : l'aspect du petit numéro dans les cases à liste ; l'ouverture automatique du PDF (le navigateur la bloquera probablement : il reste un clic sur le bouton) ; la durée de la case « Vérifier » (limite de Google : 30 secondes ; au-delà, passer par le menu) ; la case « Vérifier » d'un onglet venu de la version 1.0.

**Correctif du 08/12/2026 — « Planning Loué 1.0.1 »** (défaut trouvé par Franck sur le Sheet TEST : « l'onglet 2026-S50 n'est pas lisible : la date de la semaine… ») :
- *Cause* : la ligne 1 d'un onglet de semaine n'était pas au format texte. Google convertissait la date du lundi (colonne H cachée, « 2026-12-07 ») en date, et le programme ne la reconnaissait plus. Touchait la première semaine de l'installation, « Semaine suivante », « Vérifier la semaine », l'affiche et la publication.
- *Corrigé* : les lignes 1 et 2 sont mises au format texte avant l'écriture (sauf la case à cocher « Publier ») ; la lecture accepte une date dans cette case (relue dans le fuseau du Sheet) et **répare la case** ; le programme de publication l'accepte aussi.
- *Tests* : le faux Google convertit maintenant comme le vrai (un texte en forme de date écrit dans une case qui n'est pas au format texte devient une date) : sans le correctif, 32 tests échouent. Trois tests ajoutés.
- *À faire* : recoller `A-COLLER-PLANNING/1-Programme-du-planning.gs` (et `2-Programme-de-publication.gs` s'il est déjà installé). « À propos » doit afficher **Planning Loué 1.0.1**. Les onglets déjà créés se réparent seuls à la première commande du menu.

**Quoi**
- **Nouveau dossier `planning/`** : les règles (`Regles.gs`, aucun appel à Google), l'écriture de l'affiche (`Affiche.gs`), le programme attaché au Sheet (`Planning.gs`) et le programme de publication (`Publication.gs`). `outils/construire-planning.js` fabrique les deux fichiers à coller de `A-COLLER-PLANNING/`.
- **Le planning** : un onglet par semaine (« 2026-S48 »), **une case par jour** (jamais de cases collées) ; saisie complétée (`901` → « 901 LES TILLEULS », `901 + 903` → deux demi-journées) ; saisie libre toujours acceptée ; couleurs par véhicule, véhicule du jour ; mots de santé en rouge ; menu *Créer la semaine suivante*, *Ajouter / Retirer un gars*, *Vérifier la semaine*, *Préparer l'affiche A3* (une seule A3 en paysage, pose et atelier, texte le plus gros possible).
- **La publication** (programme à part, compte de Loué) : case « Publier » → dans les 10 minutes, le PDF de la semaine dans le dossier *Planning* de l'appli ; avertissement si la semaine est modifiée ensuite ; chaque nuit : liste des chantiers recopiée de l'appli (lecture seule), PDF des semaines finies retirés, semaines de plus de deux mois rangées dans *HISTORIQUE* (effacé à 12 mois). Onglet *APPLI* tenu pour l'appli (favoris du lot 12).
- **Rien ne change dans l'appli** : ni serveur, ni pages, ni numéro de version.
- Tests : `tests/lot11-regles.test.js` (35), `tests/lot11-planning.test.js` (23), `tests/lot11-publication.test.js` (25, dont un essai de bout en bout avec le vrai serveur de l'appli), `tests/lot11-livraison.test.js` (4) ; `tests/faux-google-planning.js`.

**Pourquoi** : remplacer l'onglet de planning du fichier Excel par un Google Sheets tenu à deux, d'où sortent l'affiche de l'atelier et le PDF des gars (demande de Franck ; plan `docs/lot11-1-plan.md`).

**Pas vérifié** : tout ce qui dépend du vrai Google (export en PDF, tailles réelles sur une A3, temps des passages, téléphone, listes de choix). Les essais du chapitre 10 du plan restent à faire avant toute installation.

**Comment déployer** : `docs/lot11-procedure.md` (rien à faire tant que les essais de l'étape 0 ne sont pas faits). Mode d'emploi : `docs/guide-planning.md`.

## Lot 13 — La tuile « Notes » (mes notes) et « Garder pour plus tard » — serveur **v11.3**, appli **10.4** — **construit, testé contre le faux serveur et dans Chrome ; rien n'a tourné chez Google**

**Quoi**
- **« Notes de chantier » s'appelle « Notes »** partout.
- **Tuile « Notes » de l'accueil, pour tout compte** : elle ouvre « Mes notes » (`mes-notes.html`), les notes que la personne a écrites elle-même dans les listes des chantiers, la plus récente en haut, avec le chantier et la date. Une grande case à cocher par note ; les notes cochées descendent dans « Faites ». Hors réseau : dernière liste gardée, cases cochées mises en file d'attente. Conducteurs : un bouton vers la vue « tous chantiers » d'avant, inchangée.
- **Serveur** : la lecture des notes accepte « les miennes ». L'auteur est l'identifiant du compte noté par le serveur à la création ; seules les notes des chantiers que le compte peut encore lire, non « Terminé », sont rendues.
- **Brouillon — « Garder pour plus tard »** : troisième bouton du bandeau de restauration ; en haut de chaque fiche, une ligne « 📝 Garder pour plus tard » (dès que la fiche contient quelque chose) ou « 📝 Brouillons gardés (n) », qui ouvre la liste (Reprendre, Effacer, Garder la fiche en cours). Un brouillon gardé exprès n'est plus reproposé à chaque ouverture ; il n'est jamais poussé dehors par les brouillons mis de côté tout seuls ; 5 au plus par sorte de fiche (au-delà : refus écrit en tête de la liste, rien n'est effacé), 30 jours à partir du jour où il est gardé. Relu par un agent indépendant : deux cas de perte de saisie corrigés (brouillon de plus de 30 jours gardé puis détruit ; frappe faite juste avant « Garder »). Reprendre ou garder commence toujours par ranger, et vérifier qu'il est rangé, ce qui est à l'écran.
- Fichiers : `apps-script/Notes.gs` ; `mes-notes.html` (nouvelle), `commun/notes.js`, `index.html`, `notes.html`, `sw.js` ; `commun/brouillon.js`, `commun/style.css` ; tests : `tests/lot13-notes.test.js` (9), `tests/lot13-page.test.js` (26).

**Pourquoi** : remarques de Franck du 19/11/2026 après ses essais sur téléphone.

**Pas vérifié** : rien n'a tourné chez Google ; « Garder pour plus tard » essayé sur la note de réunion seulement (la brique est commune aux neuf fiches) ; aucun vrai téléphone.

**Comment déployer** : `docs/lot13-procedure.md` (serveur puis pages ; le brouillon ne dépend pas du serveur).

## Lot 12 — Tous les chantiers ouverts à tous les comptes (réglage), nouvel accueil, favoris du planning — serveur **v11.2**, appli **10.3** — **construit, testé contre le faux serveur et dans Chrome, relu par un agent indépendant et corrigé ; rien n'a tourné chez Google**

**Quoi**
- **Le réglage** : onglet *Réglages*, ligne « Tous les comptes ouvrent tous les chantiers », une case à cocher, **livrée décochée**. Cochée : tout compte actif voit et ouvre tous les chantiers (carnet, documents, notes, récapitulatif, fiches), les « Terminé » compris. Lue à chaque demande : elle agit tout de suite, dans les deux sens. Tout ce qui n'est pas « une seule ligne, case cochée » vaut éteint. Elle n'est lue que dans les deux fonctions d'accès (`chantiersVisibles_`, `peutLireChantier_`) ; un test vérifie qu'il n'existe aucun autre chemin. Les cases d'*Accès chantiers* sont gardées.
- **L'accueil** : « Mes chantiers » = les chantiers étoilés par la personne, classés par numéro ; « Tous les chantiers (n) » en dessous, replié, avec la recherche, les terminés en bas, grisés. Étoile à gauche (56 px), « Annuler » pendant 6 secondes. Les étoiles sont dans le téléphone, par compte (`commun/favoris.js`) : elles marchent sans réseau. Le premier jour, les chantiers d'avant ont déjà leur étoile. Le classement « derniers ouverts » et le bouton « Voir tous les chantiers » sont retirés.
- **Les chantiers du planning en favoris** (plan du lot 11.1, chapitre 13), côté appli : le serveur lit l'onglet « APPLI » du futur Sheet « Planning Loué » (jamais d'écriture), tient l'onglet *Planifiés* (séries, coupures), applique le plafond de 4 chantiers nouveaux par gars et par semaine avec un mail à Franck, et envoie « planifie » au téléphone. **Éteint tant que la propriété `PLANNING_SHEET_ID` n'existe pas.**
- Fichiers : `apps-script/Reglages.gs`, `apps-script/Planifies.gs` (nouveaux), `Comptes.gs`, `Api.gs`, `Config.gs` ; `index.html`, `commun/favoris.js` (nouveau) ; porte de TEST (`installerLot12`, `reglerTousChantiers`) ; tests : `tests/lot12-acces.test.js` (35), `tests/lot12-favoris.test.js` (12), `tests/lot12-page.test.js` (18), `tests/reel-lot12.js` (essai réel, à lancer sur la copie TEST) ; le faux Google des tests sait ouvrir un second classeur.

**Pourquoi** : décision de Franck du 19/11/2026 : ne plus limiter les accès par chantier, garder un retour arrière, et donner à chacun une courte liste de ses chantiers.

**Après relecture indépendante (un tour, rien de bloquant)** : une panne de lecture du réglage donne « erreur du serveur » et non un refus (les téléphones n'effacent plus leurs plans gardés) ; un seul mail d'alerte du plafond par lecture du planning ; l'état de la lecture est relu sous le verrou et enregistré avant les écritures ; un numéro partagé avec un chantier terminé désigne le chantier en cours ; les semaines anciennes ne donnent plus de favori à la mise en service ; une étoile suit son chantier quand il reçoit un numéro ; la liste dépliée d'office ne se referme plus à la première étoile ; la carte touchée reste sous le doigt ; une réponse arrivée après un changement de compte est ignorée.

**Pas vérifié** : rien n'a tourné chez Google ; les étoiles avec des gants sur un vrai téléphone ; la lecture d'un vrai planning (il n'existe pas encore) et son coût sur les 90 minutes par jour.

**Comment déployer** : `docs/lot12-procedure.md` (serveur, `installerLot12Production`, pages ; la case se coche le jour voulu).

## Lot 8d — Le récapitulatif des notes de réunion par chantier — serveur **v11.1**, appli **10.2**, programme du PC — **construit, testé contre le faux serveur et dans Chrome, relu par un agent indépendant et corrigé ; rien n'a tourné chez Google**

**Quoi**
- **Le texte de chaque note de réunion est gardé** dans l'onglet *Comptes rendus*, colonne K « Texte de la note » (posée par `installerLot8dTest` / `installerLot8dProduction`). Tant que la colonne n'existe pas, le serveur se comporte comme celui du lot 8.
- **Un fichier « RÉCAPITULATIF DES NOTES - <chantier>.pdf »** par chantier, dans `05 - CHANTIER/COMPTE RENDU` : la date, l'objet, le rédacteur et le texte de chaque note, la plus récente en haut, sans les photos. Refait dans les 10 minutes par le passage qui existe déjà (jamais pendant l'envoi d'une note) ; l'ancien part à la corbeille de Drive ; un échec est retenté, et te prévient par mail au bout d'une heure.
- **Dans l'appli** : une ligne « Récapitulatif des notes » sur l'écran du chantier, et une page légère `recap-notes.html` (lecture seule, gardée dans le téléphone pour le hors réseau, effacée à la déconnexion et quand l'accès au chantier est retiré). Réservée aux comptes qui ont accès au chantier.
- **Programme du PC** : il remplace ce fichier-là dans le dossier du chantier, et lui seul, si la copie du PC est bien celle qu'il avait faite.
- Fichiers : `apps-script/Recapitulatif.gs` (nouveau), `ComptesRendus.gs`, `Api.gs`, `Comptes.gs`, `Securite.gs`, `Config.gs` ; `recap-notes.html` (nouveau), `index.html`, `commun/notes.js`, `sw.js` ; `outils/appli_pc.py` ; porte de service de TEST (`installerLot8d`, `lireRecap`) ; tests : `tests/lot8d-recap.test.js` (31), `tests/lot8d-page.test.js` (11), 7 tests de plus pour le programme du PC (86), `tests/reel-lot8d.js` (essai réel, à lancer sur la copie TEST).
- Les tests ne citent plus le numéro de version du serveur : ils le lisent dans `apps-script/Config.gs`.

**Pourquoi** : demande de Franck du 19/11/2026, après le retrait des points : retrouver d'un coup d'œil tout ce qui s'est dit sur un chantier.

**Après relecture indépendante (un tour)** : deux chantiers de même numéro ne partagent plus leurs notes (un compte qui n'a droit qu'à l'un ne lit plus l'autre) ; un chantier renommé entre la note et le passage garde son fichier ; un seul passage à la fois ; la liste de provenance du PC note ce qui est réellement copié ; une entrée sans date ne permet plus de remplacer ; porte de TEST : `viderColonnesPoints`.

**Pas vérifié** : rien n'a tourné chez Google (fabrication et remplacement du PDF, texte gardé par le vrai Sheet) ; la présentation du PDF ; la page sur un vrai téléphone ; le remplacement sur le PC pendant une synchronisation de MEGA.

**Comment déployer** : `docs/lot8d-procedure.md` (serveur, puis `installerLot8dProduction`, puis pages, puis programme du PC).

## Lot 4c — retouche du 17/11/2026 : dossiers du Drive à ignorer (programme du PC seulement)

**Quoi** : une ligne facultative `"ignorer"` dans `_prive\depot.json` (numéros de chantier ou noms exacts de dossiers du Drive). Ces dossiers ne sont plus copiés, plus déposés, et ne reviennent plus dans « A VOIR ».
**Pourquoi** : un chantier archivé et des dossiers d'essai revenaient à chaque passage.
**Déployer** : rien à installer ; ajouter la ligne (voir `docs/lot4c-procedure.md`). Sans cette ligne, rien ne change. 79 tests.
## Lot 8 — Note de réunion : onglet « Comptes rendus », compteur de mails — serveur **v11.0**, appli **10.1** — **les points (8c) sont retirés** (décision de Franck du 19/11/2026)

**Quoi**
- **La note de réunion reste un texte libre, des photos, un PDF par réunion.** Ni numéro de compte rendu, ni présents (réponses de Franck du 16/11/2026), ni points. Un compte rendu se désigne par sa **date de réunion** : « ✓ Compte rendu du 06/11/2026 envoyé — 3 mails envoyés ».
- **Onglet *Comptes rendus*** : une ligne par note, écrite en une fois sous verrou, jamais deux fois la même fiche ; 10 colonnes. Vérifié avant chaque écriture : titres changés → la note part quand même, Franck est prévenu.
- **Destinataires** : compteur « x mails partiront », 11e adresse de la liste refusée. (L'alerte « moins de 20 mails restants dans la journée », annoncée ici par erreur, appartenait aux points retirés : elle n'existe pas dans cette livraison. La réserve de 20 mails pour Franck, côté serveur, existe toujours.)
- **Retiré le 19/11/2026, avant toute mise en production** : la note « en points » (nouveau point, clore, compléter, rouvrir, reprise des points ouverts d'une réunion à l'autre), le serveur v11.1 et l'appli 10.2 qui la portaient, `commun/comptes-rendus.js`, la page de repli `outils/repli-lot8/`, les tests `tests/lot8-points.test.js` et `tests/lot8c-page.test.js`. Les fichiers sont revenus à l'état relu le 16/11 (enregistrement `d3040a0`) ; le travail retiré reste dans l'historique Git (`baa2a4b`, `01e9956`).
- Fichiers : `apps-script/ComptesRendus.gs`, `Documents.gs`, `Api.gs`, `Modeles.gs`, `Securite.gs`, `Config.gs` ; `modeles/note.js` ; `note-reunion.html` ; `commun/api.js`, `commun/ui.js`, `commun/config.js` ; tests `tests/lot8-note.test.js`, `tests/lot8-page.test.js`, `tests/reel-lot8.js`.

**Pourquoi** : Franck doute de l'utilité des points, et ils alourdissaient la note pour les gars. Il préfère le fonctionnement d'avant, plus un récapitulatif des notes par chantier (lot 8d, `docs/lot8d-plan.md`, pas construit).

**Pas vérifié** : le vrai verrou de Google avec le serveur v11.0 (`tests/reel-lot8.js`, à relancer sur la copie TEST : les essais réels du 18/11 ont tourné avec le serveur des points) ; gants, soleil, dictée, vrais mails, une barre de réseau (essais de Franck).

**Comment déployer** : `docs/lot8-procedure.md` (une seule livraison : serveur puis pages ; chaque moitié marche avec l'ancienne version de l'autre).

## Lot 8a — Note de réunion : annotation des photos qu'on peut rouvrir — pages seules — **construit, testé contre le faux serveur seulement** (sort avec le lot 8, appli 10.1)

**Quoi**
- Dans la note de réunion, une photo déjà annotée peut être **rouverte** : ses traits reviennent un par un ; la gomme et « annuler le dernier trait » agissent aussi sur les anciens traits. Tous les traits retirés : la photo redevient la photo d'origine.
- La page garde, pour chaque photo annotée, la **photo d'origine** et la **liste des traits**. À chaque « Valider », l'image envoyée est **refaite depuis l'origine** : la photo n'est plus recompressée à chaque validation (avant : les traits étaient fondus dans la photo dès le premier « Valider »).
- Le brouillon automatique garde la photo, son origine et ses traits. Les traits sont allégés avant d'être gardés (points arrondis au pixel, tracé élagué) : 20 traits pèsent environ 1 400 caractères (mesuré par `tests/lot8-page.test.js`).
- Aucune photo de plus de 1,4 Mo n'est gardée par la page (le serveur refuse au-delà de 1,5 Mo) : qualité baissée si besoin, sinon message clair.
- Une photo annotée **avant** la mise à jour garde ses anciens traits pour de bon ; la page le dit : « Les anciens traits de cette photo ne s'effacent plus. » Les nouveaux traits, eux, se modifient.
- Boutons de l'annotation portés à 48 px (gants).
- Fichiers : `note-reunion.html` seulement (plus `commun/config.js` pour la version). `commun/brouillon.js` et `commun/photos.js` ne sont pas modifiés ; les autres fiches ne sont pas touchées.

**Pourquoi** : sur un chantier, on se trompe de trait, ou on veut compléter une photo dix minutes plus tard. Jusqu'ici il fallait reprendre la photo (exigence 12 du plan, `docs/lot8-plan.md`).

**Compatibilité vérifiée par `tests/lot8-page.test.js`** : un brouillon de l'ancienne page se restaure tel quel ; l'ancienne page (9.0) relit un brouillon de la nouvelle : texte et photo annotée reviennent, l'image finale étant à sa place habituelle (essai fait avec un brouillon de la page 10.1). **Non vérifié par un test** : que ce que la page 10.0 envoie au serveur est resté identique octet pour octet (le serveur d'avant accepte ses notes : c'est ce qui est testé).

**Après relecture** : un seul trait à la fois (second doigt ou paume ignorés) ; flèche ou rectangle touché sans glisser : rien n'est gardé ; plafond des traits à 30 000 caractères par photo ; une image qui n'a pas pu être refaite après un brouillon restauré est marquée « ⚠ à vérifier » et retient l'envoi.

**Comment déployer** : `docs/lot8-procedure.md` (pages seules : rien à faire dans Apps Script).
## Lot 5c — Le planning lisible par les seuls comptes de l'appli — serveur **v10.1**, appli **9.1** — **en production depuis le 19/11/2026** (déploiement « Lot 5c — production » ; essai réel sur la copie TEST : `tests/reel-lot5c.js`)

**Quoi** : le serveur ne met plus aucun fichier du dossier *Planning* en partage par lien, et remet en privé ceux qui le sont (le dossier compris). Le téléphone demande le document au serveur avec son compte (nouvelle action `planningFichier`) ; un premier toucher le télécharge, un second l'ouvre. Sans compte, le planning n'est plus servi, même pendant la période sans compte. 5 Mo au plus par document. La liste montre le poids du document, elle est relue à chaque ouverture et effacée à la déconnexion. Fichiers Google envoyés en PDF, raccourcis écartés. Mail à Franck si un partage ne peut pas être retiré ; fonction `fermerPartagesPlanning` à lancer une fois.
**Pourquoi** : demande de Franck du 18/11/2026 : « Seuls les comptes de l'appli doivent pouvoir lire le PDF du planning. » Avant, quiconque avait le lien d'un PDF du planning pouvait le lire sans compte.
**Déployer** : `docs/lot5c-procedure.md` (copie TEST, essais Android et iPhone, production : serveur d'abord, pages ensuite).
**Relecture indépendante (18/11, un tour)** : un point bloquant, les anciens déploiements (adresses publiques dans l'historique) servent encore le planning sans compte : leur archivage est ajouté à la procédure, étape C. Corrigé aussi : planning resté visible après une déconnexion, messages en anglais et délai trop court sur réseau faible, fichiers Google, partage impossible à retirer sans alerte.
**Tests** : nouvelle série `tests/lot5c-planning.test.js` (12 tests) ; `lot0`, `lot2-comptes` et `accueil-page` adaptés (planning privé, plus de lien Drive).

## Lot 5 — Suivi du stockage, alertes et purge sur case cochée — serveur **v10.0**, aucune page ne change — **construit, testé contre le faux serveur seulement** (rien n'a tourné chez Google)

**Quoi**
- **Onglet « Stockage »** (rempli chaque nuit) : la place utilisée sur les 15 Go du compte, en Go et en %, la date de la mesure, une phrase d'état ; une ligne par chantier (poids total, dont carnet, fiches, photos, autres ; nombre de fichiers ; dernier dépôt au carnet ; anciens indices ; date de la mesure de la ligne) ; les lignes « Dossiers techniques », « Dossiers de la racine rattachés à aucun chantier », « Chantiers sans dossier » et « Reste du compte » (calculé seulement après un tour complet, jamais négatif).
- **Suivi de l'objectif de 35 à 40 chantiers en cours**, en haut de l'onglet : « Chantiers en cours », et après un tour complet « Poids moyen d'un chantier en cours » et « À ce rythme, place pour environ n chantiers en cours de plus avant 80 % » (calcul prudent).
- **La mesure** (`mesurerStockage` vers 2 h, `poursuivreMesureStockage` vers 3 h, qui ne fait quelque chose que si le tour n'est pas fini) : lecture seule dans Drive, arrêt propre au bout de 4 minutes, reprise où elle en était. Les fichiers à la corbeille ne sont pas comptés.
- **Deux sources pour la place du compte** : le service avancé Drive s'il est activé (total du compte, part de Drive, part de la corbeille), sinon `DriveApp` ; l'onglet dit laquelle est utilisée.
- **Mails d'alerte** à **80 %** (un mail au franchissement, puis un par mois au plus tant que la place reste au-dessus) et à **95 %** (toujours envoyé, puis un rappel par semaine). Un seuil n'est noté « prévenu » qu'après l'envoi réussi du mail.
- **Date « Terminé »** de l'onglet *Chantiers* : posée toute seule quand le statut passe à « Terminé », effacée s'il change ; une date saisie à la main n'est jamais remplacée.
- **Onglet « Purges »** : une ligne par chose qui peut partir à la corbeille de Drive, avec une case **« Mettre à la corbeille »** et une case **« Annuler »** (25 jours). Deux sortes de lignes : « Anciens indices du carnet » (les dossiers de documents que plus aucun document montré dans l'appli ne désigne) et « Chantier terminé » (fiches et photos, fichier par fichier ; puis le carnet).
- **Conditions d'un chantier terminé**, toutes obligatoires, et **revérifiées quand la case est traitée** : « Terminé » depuis **30 jours** (une constante, `PRG_JOURS_APRES_TERMINE`) ; dossier du chantier pris sur une ligne explicite de *Dossiers chantiers*, sans « À vérifier », porté par un seul chantier, et bien dans le Drive de cet environnement ; relevé `releve-pc.json` du bon chantier, de moins de 7 jours pour proposer et de **moins de 48 heures pour purger** (la recopie vers le PC est automatique, toutes les heures) ; chaque fiche du Drive retrouvée dans le relevé (même chemin, même taille, une ligne du relevé par fiche) ; aucun envoi en attente ni abandonné. La ligne dit toujours ce qui manque et quoi faire.
- **Le traitement des cases** (`traiterPurges`, toutes les 30 minutes) : sort tout de suite s'il n'y a rien à faire ; a son propre verrou et ne prend jamais celui des fiches ; écrit chaque fichier « à faire » dans l'onglet technique **« Purges détail »** avant de le mettre à la corbeille, puis « fait » ; reprend après une exécution coupée ; envoie un mail à Franck à chaque purge.
- **Ne partent jamais** : le dossier d'un chantier, les dossiers des fiches et des photos (ils restent, vides), le relevé, ce qui est hors des dossiers de l'appli. **Aucune suppression définitive nulle part** : la case « Vider la corbeille » du plan d'origine n'est pas construite.
- **Le relevé de présence s'appelle `releve-pc.json`** (précision de Franck du 14/11/2026) : il dit ce qui est dans le dossier du chantier sur le PC ; MEGA ne fait que sauvegarder ce dossier. L'ancien nom `mega-index.json` n'est pas accepté.
- **Programme du PC** (`outils/depot_carnet.py --verifier`) : un ancien indice dont le dossier a été purgé n'est plus signalé comme un défaut.
- **Installation en une fonction** : `installerLot5Test` / `installerLot5Production` (trois onglets, avertissement à la modification des colonnes du serveur, déclencheurs en production seulement). `verifierConfig` contrôle les onglets, la colonne J de *Chantiers* et donne la place du compte.
- **Porte de service de la copie TEST** : `installerLot5` et des lectures (place du compte, haut de l'onglet Stockage, lignes du chantier d'essai, examen de sa purge). Aucun geste ne met quoi que ce soit à la corbeille.

**Pourquoi** : à 100 % de la place, plus aucun fichier ne se crée dans Drive et plus aucun mail ne part ni n'arrive. Il faut voir venir, et pouvoir libérer la place des chantiers terminés sans rien perdre (exigence 5 du plan).

**Comment déployer** : `docs/lot5-procedure.md` (copie TEST d'abord, comparaison du chiffre avec one.google.com/storage, essais de Franck, puis production : coller `A-COLLER-DANS-APPS-SCRIPT/Code.gs`, `installerLot5Production`, nouveau déploiement). Aucune nouvelle autorisation Google n'est attendue ; le service avancé Drive est facultatif.

**Comment vérifier** : `node tests/lot5-stockage.test.js`, `node tests/lot5-mails.test.js`, `python -m unittest tests/test_depot_carnet.py`, et toutes les autres séries du serveur.

**Après la relecture indépendante du 16/11/2026** (aucun point bloquant ; tout est corrigé, avec un test par point) : une ligne dont le chantier affiché ne correspond plus à sa clé (tri d'une partie des colonnes) est refusée et remise en ordre, et le nom du mail vient de la clé ; le dossier d'un autre chantier rangé dans celui-ci n'est jamais parcouru et bloque la purge ; la place et les alertes passent avant tout contrôle d'onglet ; temps de purge plafonné à 30 minutes par jour (« la suite demain »), temps regardé avant chaque fichier, paquets de 10 ; un document montré par le carnet sans ses images est signalé ; la case n'agit que sur une ligne « Proposé » ; clé jamais réutilisée ; ligne en double refusée ; mail envoyé même si la ligne a disparu ; « 95 % » qui oscille : un seul mail ; « Annuler » arrête une purge en cours ; un dossier du carnet modifié depuis moins de 24 heures n'est pas touché ; tutoiement partout.

**Mails envoyés de plus de 3 mois** (décision de Franck du 16/11/2026) : une ligne de plus dans l'onglet *Purges*, proposée par la mesure de la nuit. Choix prudent : elle ne vise que les mails des **fiches de chantier** (liste fermée des objets : note de réunion, bordereaux, quitus, prise de cotes, fiche de fabrication, réception de support, attestation, signalement) **envoyés par l'appli**, avec pièce jointe, de plus de 90 jours, dont l'objet nomme un chantier connu et **dont le PDF est retrouvé dans le dossier Drive de ce chantier**. Jamais une demande d'absence, une fiche d'un chantier inconnu ou mal rangée, un mail reçu, un transfert, un brouillon, un mail suivi, « Important » ou portant un libellé, ni un mail dont le compte est lui-même destinataire. Même case cochée par Franck, même journal écrit avant (rien d'un mail non visé n'y est écrit), même annulation, même plafond de temps ; **corbeille de Gmail seulement, mail par mail, une seule lecture par mail** (service avancé Gmail : lister, lire, mettre à la corbeille, en sortir — rien d'autre). Sur la copie TEST (même compte Google), seuls les mails du chantier d'essai sont visés. **Rien ne prouve dans le dépôt que le service avancé Gmail est activé sur les projets** : `verifierConfig` le dit, et c'est le premier point des essais sur TEST.

**Délais d'une purge étalée sur plusieurs jours** (Drive comme Gmail) : « Annulation possible jusqu'au » et « Place libérée le » se comptent depuis la **plus ancienne** mise à la corbeille de la purge, et la ligne « En cours » les donne déjà.

**Un seul mail par fiche** (validé par Franck le 16/11/2026, avec la règle « rien ne change pour les adresses tapées à la main ») : **pas codé dans ce lot**. Note `docs/lot5-mail-unique.md` (pourquoi, deux solutions, recommandation). Un test photographie le chemin des adresses tapées à la main (`tests/lot0.test.js`) : il devra passer sans être modifié le jour où le mail unique sera codé.

**Reste à faire avec Franck, sur la copie TEST** : ce que mesure vraiment Google ; la durée d'un tour ; ce que devient le contenu d'un dossier mis à la corbeille, et sa restauration ; l'activation du service avancé Drive. Points à trancher : fin de `docs/lot5-procedure.md` (durée de 30 jours, seuil de 80 %, deux mesures pour Gmail, carnet d'un chantier clôturé).

**Décisions de Franck du 14/11/2026, intégrées** : alerte à 80 % (au lieu de 70 % et 85 %), purge 30 jours après la clôture (au lieu de 6 mois), relevé de moins de 48 heures, anciens indices proposés même sur un chantier en cours. L'estimation (`docs/lot5-plan.md`, chapitre 6) montre que Drive tient 40 chantiers en cours, mais que **les mails envoyés gardés par Gmail font déborder le compte en deux à trois ans** : deux mesures sont proposées, hors de ce lot.
## Lot 4c — Le programme du PC : carnet depuis les bordereaux, recopie automatique des fiches de l'appli — **construit, pas encore utilisé sur de vraies données**
## Lot 4c — Le programme du PC : recopie automatique des fiches de l'appli, dépôt automatique au carnet — **construit, pas encore utilisé sur de vraies données**

**Quoi**
- Un programme sur le PC de Franck, `outils/appli_pc.py`. Il fait le pont entre le Drive de l'appli et les **dossiers de chantier du PC** (ceux où travaillent les skills ; MEGA ne fait que les synchroniser).
- **Recopie automatique des fiches** (décision de Franck du 14/11/2026) : **une** tâche du Planificateur de tâches de Windows lance le programme **toutes les heures et à l'ouverture de la session de Franck**, sans fenêtre et sans question. Les **nouvelles** fiches que l'appli a rangées dans le Drive sont recopiées, au même chemin, dans le bon dossier de chantier du PC ; une fiche déjà copiée une fois n'est jamais recopiée (si Franck la déplace ou la supprime, son choix est respecté). Mise en place une seule fois, sans droits d'administrateur : double-clic sur **`outils\installer-tache.bat`** ; arrêt : `outils\retirer-tache.bat`.
- **Le bon dossier est trouvé par le numéro du chantier**, en tête du nom des dossiers (`403 - …`, `403-…`, `403 …`), pour les dossiers du Drive qui sont bien des dossiers de chantier de l'appli. Rien n'est deviné : aucun dossier pour ce numéro, ou plusieurs, ou une correspondance qui contredit le numéro, et rien n'est copié pour ce chantier. Une correspondance écrite à la main (`_prive/depot.json`, commande « Associer les chantiers ») sert pour un dossier sans numéro. Option « un seul chantier » (`--chantier NNN`, question du menu) pour le premier essai.
- **Copie seulement** : sous un nom temporaire, taille vérifiée, **jamais d'écrasement, de déplacement, de renommage ni de suppression**. Signalés sans copie : fichiers hors des dossiers de fiches, `_À CLASSER`, raccourcis Google, doublons `nom (1)`, chemins trop longs, fichiers illisibles, même nom mais autre taille. Jamais les demandes d'absence.
- **`CHANTIERPRO - A VOIR.txt`**, à côté des dossiers de chantier, réécrit quand sa liste change : ce qui demande l'attention de Franck, ou « Rien à signaler ». Le menu prévient si la recopie automatique n'a pas tourné depuis plus de 3 heures.
- Deux autres fichiers écrits : dans chaque dossier de chantier du PC, **`CHANTIERPRO - fiches rapatriees.json`** (la liste cumulée des fiches venues de l'appli, que les skills lisent) ; dans le Drive, **`releve-pc.json`** (le relevé de présence que le lot 5 lira avant toute purge : seulement les fiches du Drive réellement à leur place sur le PC, contenu vérifié pour celles que le programme n'a pas copiées lui-même ; il s'appelait « mega-index.json » dans le contrat précédent).
- **Dépôt automatique au carnet** (décision de Franck du 16/11/2026, qui remplace la confirmation document par document) : au même passage, sans question, le programme dépose au carnet (avec `depot_carnet.py`) les PDF des **bordereaux** (`08 - DOCUMENTS ENVOYES AVEC BORDEREAU/BORDEREAU n`) dont le numéro est dans la liste du carnet, et les PDF que Franck glisse dans un dossier **`À METTRE AU CARNET`** d'un chantier (forme complète des bordereaux, ou forme courte `<n° document>-<indice>-<INTITULÉ>.pdf`). **Les bordereaux d'un chantier ne déposent que si Franck a déclaré sa numérotation** (`--declarer NNN`, choix 6 du menu : « actuelle », ou une table d'anciens numéros propre au chantier, dont seuls les numéros partent) : un ancien numéro ne peut pas être pris pour un numéro d'aujourd'hui. Garde-fous : deux minutes sans que le fichier bouge, en-tête de PDF, 200 Mo au plus, limite de temps par passage avec reprise page par page. Rien n'est supprimé ni déplacé. Ce qui est déposé est listé sept jours dans « A VOIR » ; ce qui ne peut pas l'être y est signalé (nom non reconnu, numéro hors liste ou d'un autre chantier, même indice avec un autre contenu, contenus différents entre les deux sources, PDF illisible). **`outils\appli-pc.bat`** : tout traiter maintenant (même logique, sans question), voir seulement, lire « A VOIR », associer, retirer un document du carnet.
- Un seul traitement à la fois (verrou repris s'il est orphelin), refus avant toute écriture si un réglage est faux, journaux dans `_prive/appli-pc/` (celui des passages automatiques ne grossit pas sans fin).
- `docs/contrat-skills.md` passe en **version 5** : un skill n'écrit jamais dans le Drive de l'appli, qui n'a plus à être relié à Claude ; les textes à coller ne concernent plus que `gestion-documentaire` (chapitre 8) ; « dossier du chantier sur le PC » remplace « MEGA ».
- Ni le serveur ni les pages de l'appli ne changent.

**Pourquoi** : un skill voit le dossier du chantier sur le PC, pas le Drive de l'appli (essai A2, `docs/lot4-etape0.md`) ; le PC voit les deux. Plutôt que de faire écrire des « demandes » par neuf skills, le programme lit ce qu'ils produisent déjà : les bordereaux. Seule une version validée, et confirmée par Franck, part aux poseurs. Et les fiches des téléphones rejoignent l'archive sans aucune manipulation. Plan et critique indépendante : `docs/lot4c-plan.md`.

**Comment déployer** : rien à envoyer sur le serveur ni sur GitHub Pages. Marche à suivre de Franck (réglages, lignes à coller dans le skill, essais, installation de la tâche, limites, retour arrière) : `docs/lot4c-procedure.md`.

**Tests** : `python -m unittest tests/test_appli_pc.py` (78 tests, faux dossiers temporaires, aucune tâche planifiée créée) ; `python -m unittest tests/test_depot_carnet.py` (27). Corrigé le 16/11/2026 après deux relectures indépendantes (`docs/lot4c-plan.md`, chapitre 11). **Pas testé par moi** : le vrai Drive, les vrais dossiers de chantier, la copie TEST, **la création réelle de la tâche planifiée** (sa description n'est vérifiée que dans sa forme) et son lancement sans fenêtre, le double-clic sur les `.bat` au-delà du menu, et les lignes du contrat avec le vrai skill (essais obligatoires de la procédure).

## Lot 4b — Carnet de chantier : hors réseau complet, et retrait de la tuile « Plans » — appli 9.0, serveur **v9.1** — **en production depuis le 16/11/2026** (déploiement « Lot 4 — production »)

**Quoi**
- **« ⬇ Tout télécharger »** sous chaque document (poids restant annoncé) et pour tout le chantier : avancement, arrêt, reprise où on en était. Une seule demande à la fois au serveur.
- États dans la liste : **« ✓ disponible sans réseau, en entier »** ; **« ⚠ plus disponible en entier sans réseau »** quand le téléphone a fait de la place dans un document complet ; « ● Nouvel indice … téléchargez-le » sur les téléphones qui ne savent pas dire s'ils sont en Wi-Fi (iPhone).
- **Android en Wi-Fi** : à l'ouverture du carnet d'un chantier, les plans incomplets se téléchargent tout seuls (case à cocher, cochée au départ), pour les poseurs seulement, jamais au-delà de 150 Mo de carnet, jamais quand des fiches attendent d'être envoyées, et plus après un arrêt par la personne.
- La place se compte **avant** de commencer : un document qui ne tient pas est refusé avec les poids, sans rien effacer ; un document téléchargé en entier n'est jamais chassé par le téléchargement d'un autre.
- Un ancien indice téléchargé en entier reste lisible tant que le nouveau ne l'est pas aussi.
- L'écran reste allumé pendant un téléchargement.

**Retrait de l'ancienne tuile « Plans »** (décision de Franck du 13/11/2026)
- **Quoi, dans l'appli** : dans un chantier, la tuile « Plans » et sa fenêtre de documents n'existent plus (`index.html`) ; la tuile « Carnet » les remplace. Les tuiles Carnet, Signalements, Notes, les fiches et le **planning de l'équipe** ne changent pas.
- **Quoi, sur le serveur** (toujours v9.0) : le dossier `Plans` d'un chantier n'est plus lu. Une ancienne page encore gardée dans un téléphone qui demande les plans d'un chantier reçoit une **liste vide, sans erreur**. Le sous-dossier `Plans` n'est plus créé dans les nouveaux dossiers de chantier. La fonction `lireSousDossier` est supprimée. Le planning garde exactement son fonctionnement (lecture du dossier Planning, partage par lien de ses fichiers).
- **Pourquoi** : le carnet remplace la tuile (plans lus dans l'appli, au zoom, sans réseau, réservés aux comptes). Surtout, **la fin du partage par lien automatique** : jusqu'ici, chaque ouverture de la tuile mettait **tous** les fichiers du dossier `Plans` du chantier en « toute personne disposant du lien » ; un ancien salarié qui avait gardé un lien pouvait toujours ouvrir le plan. L'appli ne pose plus ces partages.
- **Rien n'est supprimé dans le Drive** : les dossiers `Plans` existants et leurs fichiers restent où ils sont, et **les partages par lien déjà posés restent** tant que Franck ne les retire pas.
- **Nouvelle fonction `listerPartagesPlans()`** (`apps-script/Admin.gs`, à lancer dans l'éditeur Apps Script) : écrit dans l'onglet **« Partages Plans »** les fichiers et dossiers encore partagés par lien dans les dossiers `Plans` des chantiers (chantier, chemin, nom, type de partage, date de modification, identifiant). **Lecture seule** : elle ne change aucun partage et ne supprime rien. Si le journal dit « À suivre », la relancer : elle reprend où elle s'était arrêtée. C'est Franck qui décide ensuite de retirer les partages, dans Drive.
- **Comment vérifier** : `node tests/accueil-page.test.js` (page d'accueil dans un vrai Chrome), `node tests/lot0.test.js`, `node tests/lot1-dossiers.test.js`, `node tests/lot2-comptes.test.js`.

**Pourquoi** : préparer son téléphone au dépôt ou en Wi-Fi, et savoir à tout moment si un plan est lisible sans réseau (exigence 9).

**Comment déployer** : `docs/lot4b-procedure.md`. Le serveur reste en v9.0 mais son code change avec le retrait de la tuile « Plans » : le `Code.gs` à coller est celui de `A-COLLER-DANS-APPS-SCRIPT/` de cette livraison.

## Lot 4a — Carnet de chantier : déposer et lire — serveur v9.1, appli 9.0 — **en production depuis le 16/11/2026** (déploiement « Lot 4 — production »)

**Quoi**
- Page **« Carnet »** (`carnet.html`), ouverte depuis un chantier : la liste des plans et documents validés (intitulé, indice, pages, poids, « nouveau »), et une visionneuse plein écran : un doigt déplace, deux doigts ou deux tapes grossissent, bouton de rotation, pages, « Signaler ici » (ouvre le signalement avec le chantier et le repère déjà remplis).
- Les plans sont des **images** (jamais le PDF) : un aperçu de la page d'abord, puis seulement les morceaux de la zone regardée. Ce qui a été vu reste dans le téléphone et se relit **sans réseau**.
- Programme de dépôt sur le PC : `outils/depot_carnet.py` et `outils/deposer.bat` (PDF → images dans `<chantier>/CARNET/`, liste `carnet.json` écrite en dernier ; reprise page par page ; `--verifier`, `--retirer` ; ne supprime jamais rien).
- Serveur : actions `carnet` et `carnetTuiles` (`apps-script/Carnet.gs`) ; droit vérifié à chaque demande ; aucun lien public, aucun identifiant Drive envoyé aux téléphones ; le serveur n'écrit et ne supprime rien dans le carnet. Aucun onglet nouveau, aucun mail.
- Dans le téléphone : base à part pour les plans, limitée (400 Mo, 80 Mo toujours laissés libres), rangée par compte.

**Pourquoi** : les poseurs lisent les plans validés sur leur téléphone, au zoom, même sans réseau, sans manipulation de fichier (exigence 9 du plan).

**Comment déployer** : `docs/lot4a-procedure.md`. Mesures préalables : `docs/lot4-etape0.md`.

## Lot 3 — Notes de chantier : la liste des choses à faire — serveur v8.0, appli 8.0 — **en production depuis le 13/11/2026** (déploiement « Lot 3 — production »)

**Quoi**
- Page **« Notes »** (`notes.html`), ouverte depuis un chantier : la liste des choses à faire du chantier, façon « Keep ». Un élément = une ligne de texte et une case à cocher ; on ajoute en bas de l'écran ; toucher un texte permet de le corriger ; un élément coché descend dans « Éléments terminés », d'où on peut le décocher. Rien ne se supprime. Hors réseau : ajouts et gestes sont gardés dans le téléphone et partent au retour du réseau, dans l'ordre.
- Toute personne qui a accès au chantier lit, ajoute, corrige, coche et décoche. À l'écran : ni auteur, ni date.
- Vue **« Tous chantiers »** pour les conducteurs et l'admin (lecture, recherche, « nouveaux », « avec les terminés », « tout marquer comme lu »).
- Accueil : tuile « Notes » dans chaque chantier, tuile « Notes de chantier » pour les conducteurs, chiffre rouge des éléments nouveaux.
- Serveur : onglets *Notes*, *Notes historique* (une ligne par geste : qui, quoi, quand — le filet de sécurité, invisible dans l'appli) et *Notes vues* ; droits vérifiés par le jeton ; **aucun mail**.
- Installation en une fonction : `installerLot3Test` / `installerLot3Production`.

**Pourquoi** : un pense-bête qui suit le chantier, pas la personne (`PLAN.md`, lot 3). **Simplifié le 13/11/2026 à la demande de Franck**, après ses essais de la première version (notes avec auteur, date, photos, corbeille, historique et export PDF : retirés, code compris). Décisions D3-1 à D3-4 ; plan : `docs/lot3-plan.md`, chapitre 14.

**Comment déployer** : `docs/lot3-procedure.md`.

**Tests** : serveur (`tests/lot3-notes.test.js`), page dans un vrai Chrome en largeur téléphone, hors réseau et en réseau lent (`tests/lot3-page.test.js`), essais réels sur la copie TEST (`tests/reel-lot3.js`) ; toutes les séries existantes repassent. **Pas testé par moi** : un vrai téléphone, en particulier le champ d'ajout avec le clavier ouvert.

## Lot 9b — Contrat avec les skills (12/11/2026) — un document, rien à déployer

**Quoi** : `docs/contrat-skills.md`, le contrat entre l'appli et les skills Claude de Franck : identité du chantier lue dans l'onglet *Chantiers*, intervenants transmis par un fichier que l'appli recopie, carnet, rapatriement des fiches de Drive vers MEGA avec son relevé. Textes à coller dans les skills (chapitre 8). **13/11/2026** : la règle sur les cotes de placards (métré des plinthes) est abandonnée et retirée.

**Pourquoi** : les lots 4, 5 et 8 en dépendent (`PLAN.md`, lot 9). Décisions D9b-1 à D9b-3. Principe retenu après une relecture indépendante : **un skill ne modifie jamais le Sheet de l'appli**.

**Comment déployer** : rien dans l'appli. **Rien n'est collé dans les skills pour l'instant** (décision de Franck du 13/11/2026, D9b-4) : tous les blocs seront mis à jour en une seule fois au lot 4.

**Pas vérifié** : aucun essai avec un vrai skill ni avec le vrai Sheet (hors de ma portée). Le contrat a été relu par un agent indépendant (trois tours) : les corrections sont listées à son chapitre 11.

## Lot 7 — Signalement casse / manquant / à recommander — serveur v7.0, appli 7.0 — **en production depuis le 13/11/2026** (déploiement « Lot 7 — production »)

**Quoi**
- Page **« Signaler »** (`signaler.html`), ouverte depuis un chantier : type et urgence en gros boutons, repère, commentaire, 0 à 3 photos, case « Prévenir l'atelier ». Brouillon automatique, rangement dans le téléphone, envoi au retour du réseau, comme les autres fiches.
- Page **« Signalements »** (`signalements.html`) : le suivi. Conducteurs, admin et atelier voient tout et changent le statut (À traiter / Commandé / Livré / Clos) ; chaque poseur voit les siens.
- Serveur : onglet *Signalements*, PDF (informations et photos) rangé dans `05 - CHANTIER/SIGNALEMENTS`, mail au conducteur du chantier à chaque fois, au chef d'atelier (Contacts, *ChefAtelier* = O) seulement si la case est cochée ; plafond de quota inchangé (mail reporté si besoin).
- Installation en une fonction : `installerLot7Test` / `installerLot7Production`.
- Ce lot emporte l'outillage du serveur (fonction d'installation unique, empreinte du serveur, `verifierConfig` complété).

**Pourquoi** : rien d'oublié sur le chantier, et un suivi visible par tous (`PLAN.md`, lot 7). Décisions D7-1 à D7-3 ; écart avec le plan général : un PDF au lieu des photos brutes en pièces jointes (D7-2).

**Comment déployer** : `docs/lot7-procedure.md`.

**Tests** : serveur 31 (`tests/lot7-signalement.test.js`), page dans un vrai Chrome en largeur téléphone 8 (`tests/lot7-page.test.js`), porte de service 48, essais réels sur la copie TEST (`tests/reel-lot7.js`), toutes les séries des lots précédents.

## Outillage — étape C (12/11/2026) — copie TEST seulement, aucun changement pour les téléphones ni pour la production

**Quoi** : 1. `node outils\envoyer-test.js` envoie le serveur sur la copie TEST avec clasp : c'est Franck qui la lance (2 lignes, 1 clic « Autoriser »), elle vérifie que le projet visé est bien celui de TEST, sauvegarde, envoie, contrôle en ligne par l'empreinte du serveur, et efface le jeton Google dans tous les cas. 2. Une « porte de service », présente seulement dans le serveur envoyé sur TEST, permet à Claude de lancer depuis le PC une liste fermée de gestes d'essai (`node outils/porte.js`). 3. Le serveur renvoie son empreinte (`ping`). 4. `verifierConfig` signale par un ❌ tout reste des outils d'essai hors de TEST.

**Pourquoi** : plus de copier-coller sur TEST, et des essais que Claude peut jouer seul contre le vrai serveur TEST (`docs/automatisation.md`, O-3 à O-5).

**Vérifié en vrai le 12/11/2026** : trois envois par clasp réussis (deux avec la porte, le dernier sans), jeton effacé à chaque fois ; après le dernier, la copie TEST exécute le serveur sans outils d'essai (la porte y répond « action inconnue ») ; déclencheur posé puis retiré par la porte ; démonstration complète (contrôle du lot 2, comptes d'essai, session d'essai acceptée puis annulée, lecture de l'onglet *Envois*, déclencheurs posés puis retirés, copie TEST remise en ordre).

**Comment déployer** : rien en production. Le code est sur la branche `outillage` et entrera dans `main` avec le lot 7. Modes d'emploi : `docs/guide-outillage.md`, `docs/clasp.md`. Pas fait (reporté au lot 7, qui en aura besoin) : les gestes qui touchent à Drive, et l'envoi d'une fiche par un navigateur piloté avec une session d'essai.

## Outillage — étapes A et B (12/11/2026) — outils du PC seulement, aucun changement pour les téléphones

**Quoi** : 1. `main` est verrouillée sur GitHub : plus rien n'y entre sans demande de fusion. 2. `node outils/lien-fusion.js` prépare le lien qui ouvre une demande de fusion déjà remplie (serveur changé ou non, pages changées ou non, empreinte du `Code.gs`) : il reste 3 clics à Franck. 3. La copie d'essai sort de ce dépôt : `node outils/publier-essai.js` la fabrique dans un dossier voisin et la publie dans un dépôt à part (organisation GitHub gratuite), à sa propre adresse, toujours en mode TEST. 4. Prêt mais pas encore en service (branche `outillage`) : l'installation d'un lot en une seule fonction Apps Script.

**Pourquoi** : que Claude fasse seul le maximum pour les prochains lots, sans jamais pouvoir publier la production à la place de Franck (`docs/automatisation.md`, décisions O-2 à O-4).

**Comment déployer** : rien à mettre dans Apps Script, rien ne change pour les poseurs. Franck : fusionner la demande `livraison/outillage` (documents et outils) ; créer l'organisation et le dépôt d'essai (`docs/outillage-plan.md`, séance B). Mode d'emploi : `docs/guide-outillage.md`. Reste à faire : étape C (clasp et porte de service sur TEST).

## Lot 2 — Comptes, rôles, accueil (avec 9a) — serveur v6.0.1, appli 6.0.1 — **en production depuis le 12/11/2026**

**En production (12/11/2026)** : le serveur v6.0.1 tourne sous le déploiement « Lot 2 — production » ; la demande de fusion `livraison/lot-2` (n° 10) est fusionnée : vraies pages 6.0.1, copie d'essai `essai/` retirée. Vérifié par Franck : « À propos » affiche 6.0.1, connexion avec son compte, quitus réel envoyé et reçu. L'ancien déploiement (lot 1) reste en service comme retour arrière jusqu'à la fin de la transition ; d'ici là, les gars sans compte touchent « Continuer sans compte » et l'appli marche comme avant.

**Reste à la charge de Franck** : 1. le jour où il voit les poseurs, installer l'appli sur chaque téléphone (iPhone surtout : c'est aussi l'étape D.11 du lot 1) et remettre à chacun son mot de passe provisoire ; 2. quand tout le monde est connecté et en 6.0.1, lancer `demarrerTransition` ; 3. à la fin de la transition, archiver les anciens déploiements (jamais « Lot 2 — production »). Détail : `docs/lot2-procedure.md`, étape D, points 8 à 10.

**Lot suivant** : pas commencé. Franck répond d'abord aux six décisions de `docs/automatisation.md`.

**Correctif 6.0.1 (après les essais sur TEST)** : essai 12, le bouton ne reste plus bloqué sur « Rangement dans le téléphone… » (même correctif que la 5.1.1 de production) ; essai 14, la colonne État dit « bloqué » dès le 5e essai raté ; journal des incidents dans « À propos » ; nouveau test `node tests/hors-ligne.test.js` (vrai Chrome hors-ligne, avec un autre onglet qui occupe la mémoire du téléphone). Procédure : `docs/lot2-procedure.md`, section « Correctif après tes essais ».

**Quoi**
- **Comptes** : identifiant + mot de passe (connexion une fois tous les 90 jours). Onglet *Utilisateurs* : rôle, case « Réinitialiser » (mot de passe provisoire de 48 h, déblocage, déconnexion), case « Déconnecter ses téléphones », case « Tous les chantiers ». Empreintes des mots de passe dans les Propriétés du script, jamais dans le Sheet. 5 erreurs = 15 min de blocage ; alerte à Franck au-delà de 50 échecs par heure.
- **Droits vérifiés par le serveur** : un poseur ne lit que **ses** chantiers (onglet *Accès chantiers*) et leurs plans ; conducteurs et admin voient tout. Une fiche reste possible pour n'importe quel chantier (auteur noté dans *Envois*).
- **Accueil** : Connexion → Mes chantiers (recherche, derniers ouverts) → fiches du chantier **pré-remplies** + Plans ; Planning, Absence, « Fiche sans chantier choisi » ; « Remplir une fiche sans être connecté » toujours proposé ; À propos : compte, se déconnecter, changer de mot de passe.
- **File d'envoi** : une fiche sans compte ou avec une session terminée attend la connexion (jamais « à vérifier ») et repart dès la connexion. Une panne du serveur ne déconnecte personne.
- **Brouillon** : un chantier pré-rempli ne crée pas de faux brouillon ; le bandeau « Brouillon retrouvé » affiche le chantier du brouillon.
- **Période de transition** de 15 jours, lancée par Franck (`demarrerTransition`) : l'appli marche encore sans compte (onglet *Sans compte*), puis plus rien n'est lisible sans compte. Mail 3 jours avant la fin.
- **9a** : colonnes E à K de *Chantiers* (N°, nom court, adresse, client, architecte, date « Terminé », chemin MEGA) ; nom court dans le nom des PDF ; onglet *Intervenants* créé.
- **Chantier inconnu** : plus de dossier Drive créé par une faute de frappe : le PDF va dans `_À CLASSER` et Franck est prévenu.

**Pourquoi** : chaque gars voit ses chantiers et rien d'autre, et la liste des contacts n'est plus lisible par quiconque connaît l'adresse du serveur.

**Comment déployer** : `docs/lot2-procedure.md` (étapes A à D : serveur TEST, comptes d'essai, essais sur la copie d'essai `livraison/lot-2-essai`, production avec un **nouveau déploiement**).

**Mise à jour avec le lot 1 en production (10/11/2026)** : retouches du lot 1 reprises ; versions 6.0 ; `node outils/construire.js --verifier` refuse désormais un marqueur de conflit oublié ou un script illisible (un service worker cassé avait échappé au contrôle sur la branche du lot 2, jamais en production) ; envoi direct (téléphone qui ne peut pas garder la fiche) : connexion dans la page, sans la quitter ; listes de secours la 1re fois sans réseau ; fiches restées « à vérifier » sur l'appli 5.1 reprises par la 6.0.

**Tests** : `node tests/lot2-comptes.test.js` (44 tests) + tests des lots 0 et 1 ; pages essayées dans le navigateur avec le faux serveur (comptes d'essai), en 375 px.

## Lot 1 — Correctif 5.1.1 : bouton bloqué sur « Rangement dans le téléphone… » — prêt pour la production

**Quoi** : la fiche et ses photos sont rangées dans le téléphone en une seule opération, annulée net au bout de 12 s si la mémoire est bloquée (rien n'est écrit en retard). La fiche part alors directement si le réseau est là ; sinon un message qui **reste à l'écran** dit quoi faire (garder la page ouverte, fermer les autres fenêtres de l'appli et ses onglets dans Chrome, toucher Envoyer de nouveau sans rien changer) et le texte reste en brouillon. Le 2e appui garde le même numéro de fiche : pas de 2e mail. Le brouillon d'une fiche rangée n'est plus jamais reproposé, même si son effacement tarde. La sauvegarde automatique du brouillon a aussi une limite (8 s, puis bandeau rouge). Nouveau : un journal des incidents dans « À propos » (30 jours : rangement bloqué ou lent, sauvegarde bloquée, file occupée), à transmettre au bureau.

**Pourquoi** : essai 12 du lot 2 (Motorola, appli installée, mode avion) : le bouton restait bloqué plus de 2 min sans message. Reproduit sur PC quand un AUTRE onglet de l'appli garde la mémoire du téléphone occupée (Android fige les onglets en arrière-plan) : la page attendait sans limite. Même défaut dans l'appli 5.1 en production (même code de rangement).

**Comment déployer** : fusionner la demande `livraison/lot-1-correctif-file`. Rien à changer dans Apps Script. « À propos » affiche ensuite **5.1.1**.

## Lot 1 — Retouches après les essais (serveur v5.1, appli 5.1) — en production depuis le 10/11/2026

**Quoi**
- **R1 — Photos et croquis en grand dans les PDF** (fabrication, quitus, bordereaux, attestation, note de réunion, réception support) : la 1re photo se place sous le contenu de la page 1 et prend toute la place restante ; chaque croquis a une page entière ; les autres photos ont leur page (deux par page quand elles y gardent leur taille). Les petites images sont agrandies, proportions gardées. Quitus, bordereaux, attestation : les signatures passent avant les photos. Croquis dessinés en résolution double. Le serveur vérifie chaque PDF qui contient des photos et le refait une fois s'il a une page de trop (il garde le meilleur des deux). Nouvelle fonction `essaiMiseEnPage` (TEST, sans mail).
- **R2 — Bordereau matériaux** : nouvel onglet **« Matériaux bordereau »** (créé par `verifierConfig`) ; le Type remplit la case **« Matériaux remis »** (modifiable), qui apparaît dans le PDF.
- **R3 — Sablier** : une fiche partie dont la réponse s'est perdue est redemandée en quelques secondes (et dès le retour dans l'appli) ; le sablier disparaît dès que le serveur confirme. Aucun mail en double (numéro unique, y compris pour l'envoi direct de secours).

**Pourquoi** : retours de Franck après les essais 1 à 18 sur la copie TEST.

**Comment déployer** : `docs/lot1-procedure.md`, section « Retouches » (coller `Code.gs` v5.1 sur TEST, `verifierConfig`, `essaiMiseEnPage`, puis fusionner `livraison/lot-1-essai-2`).

**Tests** : `node tests/lot1-retouches.test.js` (29) ; `node tests/pdf-mise-en-page.js` (23 PDF fabriqués par Chrome) ; file d'envoi essayée dans le navigateur avec le faux serveur (réponse perdue, envoi lent, retour dans l'appli).

## Lot 1 — Fondations (serveur v5, appli 5.0) — en production depuis le 10/11/2026 (avec les retouches, v5.1)

**État au 10/11/2026** : serveur v5.1 collé et déployé en production ; pages fusionnées (demande de fusion #6) ; appli 5.1 essayée sur le téléphone de Franck ; anciens documents du vrai Drive rangés (étape E). **Reste** : l'installation de l'appli sur les iPhone des poseurs (étape D.11), faite le jour où Franck les voit (en même temps que la distribution des mots de passe du lot 2). La copie d'essai `essai/` a été retirée du site.

**Quoi**
- **Envoi sûr** : chaque fiche est rangée dans le téléphone (IndexedDB) puis envoyée ; elle n'est retirée que quand le serveur répond « enregistrée ». Renvoi automatique au retour du réseau, à l'ouverture, au retour dans l'appli. Numéro unique par fiche : jamais de double envoi. Indicateur permanent « ✓ Tout est envoyé » / « ⏳ N en attente ».
- **Serveur v5** : réponses lisibles (`{ok, code, message}`), photos envoyées une par une, onglet *Envois*, verrou, erreurs claires ; l'ancien format reste accepté.
- **Briques communes** (`commun/`) : configuration, appels serveur, messages, photos compressées (1600 px, environ 350 Ko), signatures, brouillon automatique complet (photos dans IndexedDB, bandeau rouge s'il ne peut pas être gardé), destinataires, mode hors-ligne.
- **Un seul modèle par document** (`modeles/`) : l'aperçu, l'impression et le PDF du mail viennent du même modèle. Boutons Imprimer / Enregistrer en PDF.
- **Toutes les pages migrées** : prise de cotes, fabrication (+ **lot 6** : précision libre du délai, colonne M de *Fabrication*), note de réunion, bordereaux (une seule page), quitus, attestation, réception support, absence, accueil. Bugs de l'audit corrigés page par page (liste dans `DECISIONS.md`).
- **Retours terrain** : brouillon de l'attestation avec photos (« Erreur sauvegarde ») ; adresse tapée sans bulle ajoutée à l'envoi ou envoi bloqué ; nouvelle version reçue tout de suite après une fusion.
- **iPhone** : écran « Installer l'appli » ; avertissement sur les fiches tant qu'elle n'est pas installée. **À propos** : version, installation, place utilisée, fiches en attente, mises à jour.
- **Rangement Drive (1.5)** : noms des dossiers dans `dossiers.json` ; dossiers du skill `gestion-documentaire` (`05 - CHANTIER/…`, `07 - ATELIER`, `ADMINISTRATIF/ABSENCES`) ; nommage `<INTITULÉ> <CHANTIER> <AAAA-MM-JJ>[_Vn]` ; onglet *Dossiers chantiers* ; `planMigration` / `executerMigration` / `annulerMigration`.
- **Livraison** : serveur complet en un seul fichier `A-COLLER-DANS-APPS-SCRIPT/Code.gs` ; copie d'essai `essai/` (`node outils/essai.js`), toujours en mode TEST.

**Pourquoi** : zéro fiche perdue avec un réseau faible, un PDF identique à l'aperçu, un code commun maintenable, et le rangement Drive aligné sur MEGA.

**Comment déployer** : `docs/lot1-procedure.md` (étapes A à E : serveur TEST, copie d'essai, essais, production, migration Drive).

**Tests** : `node tests/lot0.test.js`, `node tests/lot1-api.test.js`, `node tests/lot1-dossiers.test.js` (services Google simulés) ; chaque page essayée dans le navigateur avec le faux serveur (`tests/faux-serveur.js`) en 375 px et sur PC, hors-ligne et réseau lent.

## Lot 0 — Correctif : listes vides sur 4 pages — en production

**Quoi** : `attestation.html`, `reception-support.html`, `absence.html` et `index.html` (Chantiers, Planning, documents d'un chantier) chargent maintenant leurs listes comme les 6 autres pages : d'abord un appel **anonyme** (sans les cookies Google), puis l'ancienne méthode (JSONP) seulement si le premier échoue. Aucun autre changement.

**Pourquoi** : à l'étape C, sur la copie TEST, ces 4 pages restaient vides (essais 7, 8, 9 et 12). Elles n'utilisaient que le JSONP, qui envoie les cookies du compte Google connecté et se comporte différemment selon ce compte (règle 3 du CLAUDE.md).

**Comment déployer** : valider la demande de fusion (pull request) `livraison/lot-0-correctif` sur GitHub, attendre quelques minutes, recharger la page (sur le téléphone : fermer puis rouvrir l'appli), puis refaire les essais 7, 8, 9 et 12 de l'étape C. Rien à changer dans Apps Script.

Au passage, les délais d'attente de l'accueil passent à 15 secondes, comme sur les autres pages.

## Lot 0 — Sécurité urgente (Apps Script v4.1) — en production (remplacé par le serveur v5.1 du lot 1)

**Quoi**
- Mails : une adresse du Sheet (*Contacts*, *Contacts notes*) reçoit le mail habituel. Une adresse tapée à la main reçoit un mail **au texte imposé** + le PDF, 2 par fiche et 10 par jour au maximum, avec le conducteur du chantier (ou Franck) en copie cachée. Chaque envoi ou refus est noté dans l'onglet **Journal**.
- Quota : en dessous de 20 mails restants dans la journée, seuls les mails de Franck partent. Les autres vont dans **Mails en attente** et repartent toutes les 2 h.
- Partages : plus aucun partage public automatique, sauf le dossier *Plans* et le *Planning*. Fonctions `listerPartages` / `retirerPartages` / `remettrePartages`.
- Tuile *Chantiers* : seul l'onglet *Plans* est affiché.
- Textes saisis rendus inoffensifs dans les PDF et les mails ; formules neutralisées dans le Sheet ; signatures et photos contrôlées.
- Identifiants Drive retirés du code (Propriétés du script) et de CLAUDE.md.
- **Adresse Apps Script écrite à un seul endroit** : `commun/config.js`, avec un mode test `?env=test` (bandeau rouge).
- Bugs corrigés au passage :
  - destinataire de secours vide (le mail ne partait pas) ;
  - fiche de fabrication qui échouait entièrement si un mail échouait ;
  - bordereaux rangés dans « Quitus » (maintenant « Bordereaux ») ;
  - type de fiche inconnu traité comme une prise de cotes ;
  - tri des documents par date faux d'un mois sur l'autre.
- Outils : `verifierConfig`, `installerDeclencheurs`, `anonymiserCopieTest` (copie TEST uniquement).

**Pourquoi** : n'importe qui connaissant l'adresse Apps Script (publique) pouvait envoyer des mails au nom de Loué et vider le quota. Par ailleurs, l'ouverture d'un chantier dans l'appli partageait publiquement tous ses fichiers.

**Comment déployer** : `docs/lot0-procedure.md` (étapes A à D).

**Tests** : `node tests/lot0.test.js` (30 tests, services Google simulés) ; les 10 pages chargées sans erreur en mode test et en mode production.

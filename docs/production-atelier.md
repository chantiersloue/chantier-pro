# Mise en production de l'atelier — marches 3 à 6 (liste à cocher)

> Pour Franck. Versions de cette livraison : **Planning Loué 1.13**, **serveur v11.12**, **appli 10.12**.
> **Tout part ensemble, dans l'ordre ci-dessous** : le planning 1.13 (marche 4), puis le serveur v11.12 et l'appli 10.12 (marche 3). Si un planning 1.9 à 1.12 est déjà en production, la 1.13 se recolle par-dessus par les mêmes gestes de la marche 4.
> **Décision de Franck du 14/12 (soir)** : une seule mise en production du serveur et de l'appli, **directement en v11.13 / 10.13** (marche 3 faite avec la v11.13, qui contient la marche 7). L'ordre à suivre est l'étape 8 de `docs/production-planning.md`, après tes essais `docs/essais-reorganisation.md`.
> **Nouveau en 1.13** : seul le planning change. Une série tapée dans la grille et placée avant son numéro s'écrit tout de suite dans sa semaine (« ⏳a3f9 chantier — désignation »), remplacée par le numéro à son arrivée ; dans COMMANDES, l'alerte s'affiche dans la case « État » ; le point du lundi liste les livraisons après le besoin.
> **Nouveau en 1.12** : seul le planning change (le serveur et l'appli restent ceux de la 1.11). La grille de PRÉVISION ATELIER perd sa colonne Alerte (les alertes deviennent des notes sur la case N°) ; une série tapée dans la grille se place avant son numéro.
> **Nouveau en 1.11** : le programme de **publication se colle avant** celui du planning ; et « Faite le » change de place dans SÉRIES, toute seule, **après** l'allumage des séries (marche 6).
> À faire **seulement après** ton « essais faits » sur TEST (`docs/essais-1-11.md`, `docs/essais-1-12.md` puis `docs/essais-1-13.md`) **et mon accord**.
> Chaque marche se fait seule, se vérifie seule, et a son retour arrière. Tu peux t'arrêter entre deux marches, plusieurs jours s'il le faut.
> Tout arrive **éteint** : rien ne change pour l'atelier tant que tu n'as pas fait la marche 6.

## Les empreintes à contrôler

Une « empreinte » est le numéro écrit en haut de chaque fichier fabriqué : elle prouve que tu colles le bon fichier. Je te les reconfirme le jour même.

| Fichier (dossier `chantier-pro-lot16`) | Version | Empreinte |
|---|---|---|
| `A-COLLER-PLANNING/1-Programme-du-planning.gs` | Planning Loué 1.16 | `8a574fb813` |
| `A-COLLER-PLANNING/2-Programme-de-publication.gs` | Planning Loué 1.16 | `7b22bb64b6` |
| `A-COLLER-DANS-APPS-SCRIPT/Code.gs` (sans outils d'essai) | v11.12 | `1d87ca792b` |
| Pages de l'appli | 10.12 | `9c38524b3e` |

## L'ordre exact

| Ordre | Quoi | Où | Durée |
|---|---|---|---|
| 1 | Avant de commencer : sauvegardes | vrai planning | 10 min |
| 2 | **Marche 4** — le planning (**la publication d'abord**, puis le planning) | vrai planning | 20 min |
| 3 | **Marche 3** — le serveur et l'appli | production | 25 min |
| 4 | **Marche 5** — les vraies données du « jour 1 » | vrai planning | 1 h, en plusieurs fois |
| 5 | **Marche 6** — ce que tu allumes, un par un | production | un jour entre deux lignes |

**Le planning d'abord, le serveur ensuite** : le planning installe dans SÉRIES les colonnes que le serveur remplit (la « Précision » par exemple). Dans l'autre sens, la précision des premières fiches ne serait pas écrite.

**La marche 3 n'attend pas les essais du groupe B** : la tuile « À commander » (le petit matériel) arrive **cachée**. Elle a son interrupteur, onglet *Réglages* du Sheet de l'appli, ligne « À commander (petit matériel) », **décochée** à l'installation. Tu la coches à la marche 6, **après le bloc D** de `docs/essais-1-11.md`.

## Avant de commencer (moi, puis toi)

- [ ] **Moi** : j'amène la branche principale dans `lot-17`, je relance toutes les séries de tests, je te reconfirme les **quatre empreintes**.
- [ ] **Toi** : `node outils\envoyer-test.js --sans-porte` dans `chantier-pro-lot16` (c'est le fichier exact qui ira en production ; l'empreinte affichée doit être `1d87ca792b`).
- [ ] **Toi** : une sauvegarde du vrai planning : dans le Sheet « Planning Loué », *Fichier → Créer une copie*, nommée « Planning Loué — sauvegarde avant atelier ». Tu la garderas un mois.
- [ ] **Toi** : dans l'éditeur du vrai planning et dans celui du projet de publication, copie le programme actuel dans un fichier texte sur ton PC (Ctrl+A, Ctrl+C, coller dans le Bloc-notes, enregistrer). C'est ton retour arrière le plus rapide.

## Marche 4 — le planning (20 minutes) — à faire en premier

- [ ] **Projet de publication de production, EN PREMIER** : Ctrl+A, colle `A-COLLER-PLANNING/2-Programme-de-publication.gs`, Ctrl+S. En haut du fichier : empreinte `7b22bb64b6`. (La grille de PRÉVISION ATELIER change de colonnes : collé en second, l'ancien programme de publication attendrait sans la redessiner.)
- [ ] Dans le projet de publication : lance **`verifierPublication`** (liste en haut → ▶). Une seule autorisation nouvelle est attendue : **envoyer des mails** (le point atelier du lundi, éteint). Toute autre : n'accepte pas, dis-le-moi.
- [ ] **Vrai planning, tout de suite après** : *Extensions → Apps Script*, Ctrl+A, colle `A-COLLER-PLANNING/1-Programme-du-planning.gs`, Ctrl+S. Empreinte `8a574fb813`.
- [ ] Recharge le Sheet (F5). Menu **Planning Loué → À propos** : « Planning Loué **1.13** ».
- [ ] Menu **Installer les séries d'atelier (une seule fois)**. Vérifie dans RÉGLAGES ATELIER : environnement « **PRODUCTION** ».
- [ ] Menu **Installer les commandes d'atelier (une seule fois)**.
- [ ] **Si tu as écrit des notes à droite d'une semaine, dans les colonnes J à AD, déplace-les maintenant** : l'étape suivante vide ces colonnes (les anciennes listes de l'atelier).
- [ ] Menu **Vérifier l'atelier** : il crée **PRÉVISION ATELIER** (24 semaines) et PLACEMENTS À VENIR, grise les colonnes de SÉRIES écrites par le programme, y ajoute quatre colonnes à droite, pose les cases à cocher des commandes, ajoute la colonne « Ordre » à COMMANDES et les deux listes de types dans RÉGLAGES ATELIER (colonnes U et V). Il range les onglets tout seul.
- [ ] *(planning 1.11)* Le même message dit : « « Faite le » reste en 15e colonne de SÉRIES pour l'instant : le serveur de l'appli n'a pas encore signé sa version 11.12 ». **C'est normal à cette étape** : la colonne changera de place à la marche 6, après l'allumage des séries.
- [ ] *(planning 1.12)* S'il ouvre une fenêtre **Séries faites ou annulées encore placées** : lis la liste, réponds **Oui** pour retirer ces jours à venir des semaines, **Non** pour les garder.
- [ ] *(planning 1.11)* S'il ouvre une fenêtre **Titres de tâche seuls** (des « Huisseries » restés seuls dans une semaine) : lis la liste, réponds **Oui** pour les retirer, **Non** pour les garder.
- [ ] *(planning 1.11)* RÉGLAGES ATELIER, liste des types : colonne **F** « Ordre dans la prévision » (un nombre : 1 en premier ; vide = l'ordre de la liste) et colonne **J** « Titre écrit dans la semaine » (vide = « Préparation », sauf Huisseries, Gaines techniques et Vantaux GT qui gardent leur nom).
- [ ] *(planning 1.10)* Ouvre l'onglet **SALARIÉS** (menu **Afficher les onglets cachés**) : « Vérifier l'atelier » y a ajouté trois colonnes (E à G) et y a écrit l'initiale et la couleur de chaque gars de l'atelier. Change-les si tu veux (« Ba », « Be » ; un numéro de 1 à 8), puis relance **Vérifier l'atelier**. S'il dit que les colonnes E à G « portent déjà autre chose » : libère-les (déplace ce qui y est écrit plus à droite), puis relance.
- [ ] Dans le projet de publication : relance **`verifierPublication`**. La ligne « Version signée dans le planning » dit « ✅ … Planning Loué 1.13 », et la ligne « Grille de la prévision d'atelier » dit « à jour avec SÉRIES ».
- [ ] Vérifie que rien n'a bougé pour les gars : tape un chantier dans une case de la semaine en cours, coche **Publier pour les gars** ; dans les 10 minutes, le PDF de l'appli est à jour.
- [ ] Le lendemain matin : menu **Vérifier l'atelier**. Il ne doit pas dire que le programme de publication est resté à l'ancienne version.

**Ce qui a changé pour les gars à la fin de cette marche : rien.**

**Retour arrière de la marche 4** : recolle dans les deux projets les programmes que tu as copiés dans le Bloc-notes, Ctrl+S, F5. **Pour revenir de la 1.13 à la 1.12** : *avant* le collage, fais numéroter les séries tapées dans le planning (appli, page **Séries**, bouton **Numéroter…**), puis menu **Vérifier l'atelier** : il ne doit plus rester de ligne « ⏳… » dans les semaines (la 1.12 ne sait pas les lire ; s'il en reste, efface-les à la main). Après le collage, sélectionne la colonne « État » de COMMANDES, *Format → Nombre → Texte brut* : les alertes affichées disparaissent (elles restent dans le point du lundi). **Pour revenir de la 1.12 à la 1.11** : après le collage, supprime l'onglet PRÉVISION ATELIER (il ne garde rien en propre : tout se redessine depuis SÉRIES et les semaines ; seule une saisie en cours sur la ligne « ➕ » serait perdue), puis menu **Vérifier l'atelier**, qui le recrée. Les jours d'une série placée avant son numéro restent dans PLACEMENTS À VENIR, marqués « illisible » par la 1.11 mais jamais effacés : replace-les à la main, ou recolle la 1.12, qui les relit. Les onglets ajoutés (SÉRIES, COMMANDES, PRÉVISION ATELIER…) peuvent rester : l'ancien programme ne les lit pas. Si une semaine a été abîmée : *Fichier → Historique des versions* du Sheet, ou la copie de sauvegarde. **Si « Faite le » a déjà changé de place** (marche 6) : avant de recoller un ancien programme, lance d'abord la fonction **`remettreFaiteLeEnColonne15`** dans l'éditeur du planning 1.11 (liste en haut → ▶) : elle remet la colonne à sa place d'avant, garde une copie cachée, et écrit une marque dans la case C4 de RÉGLAGES ATELIER : tant que cette case est remplie, « Vérifier l'atelier » ne refait pas le déplacement.

## Marche 3 — le serveur et l'appli (25 minutes) — après le planning

- [ ] Éditeur Apps Script **de production** de l'appli : remplace tout `Code.gs` par `A-COLLER-DANS-APPS-SCRIPT/Code.gs` du dossier `chantier-pro-lot16`. La ligne `VERSION_API` dit **v11.12** ; la ligne `EMPREINTE_SERVEUR` dit `1d87ca792b`. **Enregistre.**
- [ ] Lance les installations, l'une après l'autre (liste en haut → la fonction → ▶) : **`installerLot10Production`** (onglets *Demandes* et *Articles* du groupe B, et la ligne « À commander (petit matériel) » de l'onglet *Réglages*, **case décochée**), puis **`installerLot16Production`** (les réglages de l'atelier, **cases décochées**). Chacune finit par `✅ … installation terminée.` et se relance sans danger. Je te confirme la liste ce jour-là.
- [ ] Si Google demande une autorisation : lis la liste. Je t'aurai dit avant lesquelles sont attendues. **Une autorisation que je n'ai pas annoncée : n'accepte pas, dis-le-moi.** Coche **toutes** les cases de l'écran (un droit non coché n'est pas redemandé tout seul ; en cas d'oubli : fonction `redemanderAutorisations`).
- [ ] ⚙ *Paramètres du projet* → *Propriétés du script* : la propriété **`PLANNING_SHEET_ID`** vaut l'identifiant du **vrai** Sheet « Planning Loué » (la même valeur que `PLANNING_ID` du projet de publication de production). Elle y est peut-être déjà.
- [ ] Fonction **`demarrerPointDuVendredi`** → ▶ (le mail du vendredi du groupe B ; sans cette étape il ne part pas). Si tu ne le veux pas tout de suite : saute cette ligne.
- [ ] Lance **`verifierConfig`**. La ligne attendue : « ✅ Séries d'atelier (case décochée : éteint) : … marqué « PRODUCTION » comme ce serveur ». Si cette ligne commence par ➖ ou ❌, ou si elle dit « TEST » : **arrête-toi** et envoie-la-moi. Aucune autre ligne ne doit être ❌.
- [ ] **Déployer → Nouveau déploiement** (« Atelier — production »). Donne-moi l'adresse.
- [ ] **Moi** : je mets l'adresse dans `commun/config.js` et je te donne le lien de fusion. **Toi** : tu fusionnes.
- [ ] Vérifie : dans l'appli, « À propos » dit **10.12** et **v11.12**. La tuile « À commander » **n'est pas** sur l'accueil. Envoie une fiche de cotes d'essai sur un chantier d'essai : elle arrive comme d'habitude.

**Ce qui a changé pour les gars à la fin de cette marche : rien.** La tuile « À commander » reste cachée tant que sa case n'est pas cochée (marche 6). L'atelier reste éteint : la case « Séries d'atelier » est décochée, une fiche de fabrication part comme avant.

**Retour arrière de la marche 3** : je remets l'ancienne adresse de déploiement dans `commun/config.js` (une fusion, 5 minutes). L'ancien déploiement existe toujours : ne l'archive qu'une semaine après. Les lignes ajoutées dans l'onglet *Réglages* peuvent rester (décochées, elles ne font rien). Les demandes « À commander » faites entre-temps restent dans les téléphones. **Si « Faite le » a déjà changé de place** : lance d'abord `remettreFaiteLeEnColonne15` dans le planning (un serveur d'avant la v11.12 ne sait lire « Faite le » qu'à son ancienne place).

## Marche 5 — les vraies données du « jour 1 » (une heure, en plusieurs fois si tu veux)

Les fichiers sont sur ton PC, dans `_prive\jour1-atelier\` du dossier principal (jamais dans GitHub). Ouvre d'abord **`LISEZ-MOI.txt`**. Ce sont de vraies données : **relis chaque fichier avant de le coller**. « Coller en valeurs » = Ctrl+Maj+V.

- [ ] **Les temps** : `temps-par-epaisseur-a-coller.txt` → RÉGLAGES ATELIER, colonnes R et S (avec tes heures sur les lignes « vitrage » et « oculus »).
- [ ] **Les types de portes et de vitrage** : onglet TYPES À COLLER de `import-depuis-planning-S50.xlsx` → RÉGLAGES ATELIER, colonne U (portes) et colonne V (vitrage), sous leur titre. Retire ou ajoute ce que tu veux.
- [ ] **Les fournisseurs** : `fournisseurs-depart.xlsx` → onglet FOURNISSEURS, case A2 ; puis tes délais habituels.
- [ ] **Les commandes en cours** : onglet COMMANDES EN COURS de `import-depuis-planning-S50.xlsx` → dans le planning, menu **Afficher toutes les commandes**, puis colle les colonnes A à U, **sans les titres**, à la première ligne libre de l'onglet COMMANDES. Ne colle rien dans les colonnes de droite (« ne pas modifier », « Ordre »). Ne colle pas en plus l'onglet COMMANDES de `commandes-en-cours.xlsx` : elles seraient en double.
- [ ] Menu **Vérifier l'atelier**, puis compare avec l'onglet **APERÇU 1.9** du même fichier : il dit, ligne par ligne, l'état et l'alerte attendus (les totaux sont en haut de cet onglet). Coche « Reçu » et note le BL pour ce qui est arrivé ; puis menu **Ranger les commandes**.
- [ ] **L'historique** : `anciennes-series.xlsx` → *Fichier → Importer* → « Insérer de nouvelles feuilles » (il ne se colle pas).
- [ ] **Les séries en cours** : cette étape attend la marche 6, ligne 1 (la case « Séries d'atelier » cochée). Recrée chaque série de l'onglet SÉRIES À PLANIFIER par le lien **Nouvelle série** de l'appli : elle reçoit son numéro B et arrive seule dans PRÉVISION ATELIER (10 minutes au plus).
- [ ] **Les jours déjà placés dans ton Excel** (onglet PLACEMENTS ATELIER, pour repère) : place chaque série dans PRÉVISION ATELIER en tapant l'initiale du gars dans ses jours, ou avec le menu **Placer une série…**. Commence par les semaines 51 à 53 ; le reste se place au fil des semaines.
- [ ] Au fur et à mesure : dans COMMANDES, écris le numéro B dans « Série(s) » des commandes dont la série vient d'être créée.
- [ ] Ouvre PRÉVISION ATELIER : chaque série a ses jours ; le témoin en haut dit « Rien à signaler. »

**Retour arrière de la marche 5** : chaque collage se défait par Ctrl+Z tout de suite, ou par *Fichier → Historique des versions*. Un placement se défait en effaçant la case dans PRÉVISION ATELIER. Une série créée par erreur s'annule dans l'appli (page Séries) ; son numéro n'est pas redonné.

## Marche 6 — ce que tu allumes, un par un, quand tu veux

Laisse passer au moins un jour entre deux lignes, pour voir l'effet de chacune.

| ☐ | Quoi | Où | Comment vérifier | Pour l'éteindre |
|---|---|---|---|---|
| ☐ | **Séries d'atelier** | Sheet de l'appli, onglet *Réglages* : coche la case | la tuile « Séries d'atelier » apparaît pour les conducteurs ; envoie une fiche de fabrication d'essai : « Série B00xx : fiche enregistrée », une ligne dans SÉRIES, puis dans PRÉVISION ATELIER | décoche la case : les fiches repartent comme avant |
| ☐ | **« Faite le » juste avant les cases de commande** (planning 1.11) — 10 minutes après avoir coché « Séries d'atelier » | planning : menu **Vérifier l'atelier** | « ✅ Onglet SÉRIES : « Faite le » est maintenant juste avant les cases de commande (9e colonne) » ; dans SÉRIES, « Faite le » est en colonne I ; une copie cachée « SÉRIES copie … » est créée (à supprimer dans une semaine). S'il dit que le serveur n'a pas signé : page **Séries d'atelier** de l'appli, bouton **Numéroter les séries tapées dans le planning**, puis relance le menu | fonction `remettreFaiteLeEnColonne15` dans l'éditeur du planning |
| ☐ | **Chef d'atelier : identifiant du compte qui reçoit les fiches de fabrication** | même onglet, case B de la ligne : écris l'**identifiant du compte** (onglet *Utilisateurs*) de la personne qui tient l'atelier | `verifierConfig` dit « chef d'atelier : le compte « … » reçoit les fiches de fabrication » | vide la case : c'est de nouveau la personne cochée « chef d'atelier » dans *Contacts* |
| ☐ | **Le chef d'atelier reçoit les fiches de fabrication** — **à cocher à la mise en service** | même onglet : coche la case | la fiche suivante arrive par mail au compte réglé à la ligne du dessus, **pour tous les chantiers** ; le mail du conducteur dit « Le chef d'atelier reçoit aussi ce mail » | décoche |
| ☐ | **À commander (petit matériel)** — **seulement après le bloc D** des essais sur TEST (`docs/essais-1-11.md`) | Sheet de l'appli, onglet *Réglages* : coche la case | la tuile « À commander » apparaît sur l'accueil des gars (au prochain chargement de l'appli) ; `verifierConfig` dit « ALLUMÉ ». Préviens les gars (`docs/guide-utilisateur.md`) | décoche : la tuile disparaît ; une demande restée dans un téléphone attend, elle n'est pas perdue |
| ☐ | **Point atelier du lundi** | planning, RÉGLAGES ATELIER : « oui » **et** au moins une adresse | menu **Point atelier : aperçu** tout de suite ; le mail le lundi matin | « non », ou vide les adresses |
| ☐ | **Mail unique** | propriété `MAIL_UNIQUE` = `oui` du serveur | une fiche d'essai : un seul mail au lieu de plusieurs | `non` |
| ☐ | **Boîte des commandes** | propriétés `BOITE_COMMANDES_ID` et `BOITE_TRAITES_ID` du projet de publication | `docs/lot16c-procedure.md`, seconde partie | vide les deux propriétés |
| ☐ | **Numéro de série demandé par un skill** (facultatif, à essayer d'abord sur TEST) | éditeur Apps Script du serveur : fonction `genererCleSkill`, puis le fichier `_prive/serie-skill.json` (`docs/contrat-series.md`, chapitre 6) | la commande d'essai du chapitre 6 ; `verifierConfig` dit « ALLUMÉ » | fonction `eteindreCleSkill`, et supprime le fichier |

**Avant de cocher « Séries d'atelier »**, dis aux conducteurs et aux poseurs ce qui change : une fiche de fabrication reçoit son numéro tout de suite ; le conducteur du chantier reçoit la copie et la vérifie ; il peut annuler la série avec un motif (`docs/guide-utilisateur.md`).

**« Comparer prévu / réalisé »** n'a rien à allumer : c'est un menu du planning, qui ne fait rien tant que tu ne le lances pas. Il ne sert qu'une fois que des séries faites ont leur « Temps réalisé ».

## Marche 7 — la réorganisation de l'appli : serveur v11.13 et appli 10.13 (20 minutes)

À faire **après** ton « essais faits » de `docs/essais-reorganisation.md` **et mon accord**. Le planning ne change pas (1.13).

| Fichier (dossier `chantier-pro-lot16`) | Version | Empreinte |
|---|---|---|
| `A-COLLER-DANS-APPS-SCRIPT/Code.gs` (sans outils d'essai) | v11.13 | `864852955f` |
| Pages de l'appli (avec l'adresse du déploiement « Atelier et réorganisation — production ») | 10.13 | `2c10970724` |

**Le serveur d'abord, les pages ensuite.** Une page 10.13 avec l'ancien serveur ignore la case « Urgent » (la demande part à 15 h 45) et « Suivi des demandes » dit « serveur pas à jour ». L'inverse (serveur v11.13, pages 10.12) marche comme avant.

- [ ] Éditeur Apps Script **de production** de l'appli : remplace tout `Code.gs` par `A-COLLER-DANS-APPS-SCRIPT/Code.gs`. La ligne `VERSION_API` dit **v11.13**. **Enregistre.** Aucune installation à lancer, aucune nouvelle autorisation attendue.
- [ ] Lance **`verifierConfig`** : aucune ligne ❌.
- [ ] **Déployer → Nouveau déploiement** (« Réorganisation — production »). Donne-moi l'adresse.
- [ ] **Moi** : je mets l'adresse dans `commun/config.js` et je te donne le lien de fusion. **Toi** : tu fusionnes (les pages 10.13 partent avec).
- [ ] Vérifie : « À propos » dit **10.13** et **v11.13** ; l'accueil a la tuile **À commander** ; un chantier n'a plus Bordereau, Quitus, Attestation ni Note de réunion (ils sont dans **Fiches**).

**L'interrupteur « À commander (petit matériel) »** : tant qu'il est **décoché**, la tuile « À commander » ouvre directement « Matériaux du chantier » (l'ancien « Signaler ») ; Quincaillerie et Outils n'apparaissent pas. **Coche-le** quand tu veux que les gars demandent la quincaillerie et les outils (le bloc D du groupe B est bon). Pour l'éteindre : décoche.

**Ce qui change pour les gars** (à leur dire avant) :
- « Signaler » n'est plus dans le chantier : c'est **À commander → Matériaux du chantier**, sur l'accueil ; leurs anciens signalements d'un chantier sont dans le **Carnet** ;
- Bordereau, Quitus, Attestation et Note de réunion sont dans **Fiches** ; le bordereau ne demande plus que le minimum ;
- la case **« Urgent »** fait partir une demande tout de suite ; c'est pour ce qui bloque vraiment (10 par jour au plus pour toute l'équipe).
- Leurs brouillons en cours sont gardés.

**Retour arrière de la marche 7** : je remets l'adresse du déploiement v11.12 dans `commun/config.js` et les pages 10.12 (une fusion, 5 minutes). Les demandes urgentes déjà marquées restent dans l'onglet *Demandes* ; elles ne repartent pas.

**Archivage** : n'archive le déploiement v11.12 qu'une semaine après, s'il n'y a rien eu à revenir en arrière.

## Si quelque chose ne va pas

| Ce que tu vois | Ce que tu fais |
|---|---|
| Une fiche ne part plus, ou « Appli à mettre à jour » partout | retour arrière de la marche 3 (dis-le-moi : 5 minutes) |
| Le planning ne se publie plus, ou une frappe ne fait plus rien | F5 ; puis retour arrière de la marche 4 |
| PRÉVISION ATELIER montre n'importe quoi | menu **Vérifier l'atelier** (il le redessine en entier ; rien n'y est gardé) |
| Une initiale reste grise dans PRÉVISION ATELIER | attends une demi-minute ; sinon tape une autre case, puis retape l'initiale, et dis-le-moi |
| Une série tapée dans la grille garde « ⏳ » plus de 10 minutes | appli, page **Séries d'atelier**, bouton **Numéroter les séries tapées dans le planning** ; s'il refuse, lis la colonne « Remarque » de sa ligne dans SÉRIES (la raison y est écrite). Les séries d'atelier doivent être allumées |
| Après « Vérifier l'atelier », SÉRIES a ses colonnes mélangées | **ne touche à rien** dans SÉRIES, dis-le-moi : l'onglet d'avant est entier dans la copie cachée « SÉRIES copie … » |
| Un mail d'alerte que tu ne comprends pas | ne coche rien de plus ; transfère-le-moi |
| Tu veux tout arrêter | décoche la case « Séries d'atelier » : l'atelier redevient invisible pour les gars |

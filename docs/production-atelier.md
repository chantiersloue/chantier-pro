# Mise en production de l'atelier — marches 3 à 6 (liste à cocher)

> Pour Franck. Versions de cette livraison : **Planning Loué 1.10**, **serveur v11.11**, **appli 10.11**.
> **Le planning 1.9 peut partir en production avant** (c'est ta décision du 11/12) : la marche 4 est la même, avec les deux fichiers de la livraison du 10/12 (empreintes `54e385098f` et `6d7d3cd473`, « À propos » dit 1.9). La 1.10 se recollera par-dessus plus tard, par le même geste : coller les deux programmes, `verifierPublication`, **Vérifier l'atelier**.
> **Le serveur et l'appli (marche 3) partent avec cette livraison-ci** (v11.11, 10.11), pas avec la v11.10 : c'est elle qui apporte l'interrupteur « À commander ».
> À faire **seulement après** ton « essais faits » sur TEST (`docs/essais-du-11-12.md`) **et mon accord**.
> Chaque marche se fait seule, se vérifie seule, et a son retour arrière. Tu peux t'arrêter entre deux marches, plusieurs jours s'il le faut.
> Tout arrive **éteint** : rien ne change pour l'atelier tant que tu n'as pas fait la marche 6.

## Les empreintes à contrôler

Une « empreinte » est le numéro écrit en haut de chaque fichier fabriqué : elle prouve que tu colles le bon fichier. Je te les reconfirme le jour même.

| Fichier (dossier `chantier-pro-lot16`) | Version | Empreinte |
|---|---|---|
| `A-COLLER-PLANNING/1-Programme-du-planning.gs` | Planning Loué 1.10 | `50b4a98d2b` |
| `A-COLLER-PLANNING/2-Programme-de-publication.gs` | Planning Loué 1.10 | `27ba80c5c2` |
| `A-COLLER-DANS-APPS-SCRIPT/Code.gs` (sans outils d'essai) | v11.11 | `1f587fd704` |
| Pages de l'appli | 10.11 | `c7d12c5827` |

## L'ordre exact

| Ordre | Quoi | Où | Durée |
|---|---|---|---|
| 1 | Avant de commencer : sauvegardes | vrai planning | 10 min |
| 2 | **Marche 4** — le planning (les deux programmes) | vrai planning | 20 min |
| 3 | **Marche 3** — le serveur et l'appli | production | 25 min |
| 4 | **Marche 5** — les vraies données du « jour 1 » | vrai planning | 1 h, en plusieurs fois |
| 5 | **Marche 6** — ce que tu allumes, un par un | production | un jour entre deux lignes |

**Le planning d'abord, le serveur ensuite** : le planning installe dans SÉRIES les colonnes que le serveur remplit (la « Précision » par exemple). Dans l'autre sens, la précision des premières fiches ne serait pas écrite.

**La marche 3 n'attend plus les essais du groupe B (serveur v11.11)** : la tuile « À commander » (le petit matériel) arrive **cachée**. Elle a son interrupteur, onglet *Réglages* du Sheet de l'appli, ligne « À commander (petit matériel) », **décochée** à l'installation. Tu la coches quand tu veux, à la marche 6, après le bloc D de `docs/essais-du-11-12.md`.

## Avant de commencer (moi, puis toi)

- [ ] **Moi** : j'amène la branche principale dans `lot-17`, je relance toutes les séries de tests, je te reconfirme les **quatre empreintes**.
- [ ] **Toi** : `node outils\envoyer-test.js --sans-porte` dans `chantier-pro-lot16` (c'est le fichier exact qui ira en production ; l'empreinte affichée doit être `1f587fd704`).
- [ ] **Toi** : une sauvegarde du vrai planning : dans le Sheet « Planning Loué », *Fichier → Créer une copie*, nommée « Planning Loué — sauvegarde avant atelier ». Tu la garderas un mois.
- [ ] **Toi** : dans l'éditeur du vrai planning et dans celui du projet de publication, copie le programme actuel dans un fichier texte sur ton PC (Ctrl+A, Ctrl+C, coller dans le Bloc-notes, enregistrer). C'est ton retour arrière le plus rapide.

## Marche 4 — le planning (20 minutes) — à faire en premier

- [ ] **Vrai planning** : *Extensions → Apps Script*, Ctrl+A, colle `A-COLLER-PLANNING/1-Programme-du-planning.gs`, Ctrl+S. En haut du fichier : empreinte `50b4a98d2b`.
- [ ] **Projet de publication de production** : Ctrl+A, colle `A-COLLER-PLANNING/2-Programme-de-publication.gs`, Ctrl+S. Empreinte `27ba80c5c2`. **Les deux programmes doivent être recollés à la suite** : le calcul de nuit du programme de publication doit connaître PRÉVISION ATELIER.
- [ ] Dans le projet de publication : lance **`verifierPublication`** (liste en haut → ▶). Une seule autorisation nouvelle est attendue : **envoyer des mails** (le point atelier du lundi, éteint). Toute autre : n'accepte pas, dis-le-moi.
- [ ] Recharge le Sheet (F5). Menu **Planning Loué → À propos** : « Planning Loué **1.10** ».
- [ ] Menu **Installer les séries d'atelier (une seule fois)**. Vérifie dans RÉGLAGES ATELIER : environnement « **PRODUCTION** ».
- [ ] Menu **Installer les commandes d'atelier (une seule fois)**.
- [ ] **Si tu as écrit des notes à droite d'une semaine, dans les colonnes J à AD, déplace-les maintenant** : l'étape suivante vide ces colonnes (les anciennes listes de l'atelier).
- [ ] Menu **Vérifier l'atelier** : il crée **PRÉVISION ATELIER** (24 semaines) et PLACEMENTS À VENIR, grise les colonnes de SÉRIES écrites par le programme, y ajoute quatre colonnes à droite, pose les cases à cocher des commandes, ajoute la colonne « Ordre » à COMMANDES et les deux listes de types dans RÉGLAGES ATELIER (colonnes U et V). Il range les onglets tout seul.
- [ ] *(planning 1.10)* Ouvre l'onglet **SALARIÉS** (menu **Afficher les onglets cachés**) : « Vérifier l'atelier » y a ajouté trois colonnes (E à G) et y a écrit l'initiale et la couleur de chaque gars de l'atelier. Change-les si tu veux (« Ba », « Be » ; un numéro de 1 à 8), puis relance **Vérifier l'atelier**. S'il dit que les colonnes E à G « portent déjà autre chose » : libère-les (déplace ce qui y est écrit plus à droite), puis relance.
- [ ] Dans le projet de publication : relance **`verifierPublication`**. La ligne « Version signée dans le planning » dit « ✅ … Planning Loué 1.10 ».
- [ ] Vérifie que rien n'a bougé pour les gars : tape un chantier dans une case de la semaine en cours, coche **Publier pour les gars** ; dans les 10 minutes, le PDF de l'appli est à jour.
- [ ] Le lendemain matin : menu **Vérifier l'atelier**. Il ne doit pas dire que le programme de publication est resté à l'ancienne version.

**Ce qui a changé pour les gars à la fin de cette marche : rien.**

**Retour arrière de la marche 4** : recolle dans les deux projets les programmes que tu as copiés dans le Bloc-notes, Ctrl+S, F5. Les onglets ajoutés (SÉRIES, COMMANDES, PRÉVISION ATELIER…) peuvent rester : l'ancien programme ne les lit pas. Si une semaine a été abîmée : *Fichier → Historique des versions* du Sheet, ou la copie de sauvegarde.

## Marche 3 — le serveur et l'appli (25 minutes) — après le planning

- [ ] Éditeur Apps Script **de production** de l'appli : remplace tout `Code.gs` par `A-COLLER-DANS-APPS-SCRIPT/Code.gs` du dossier `chantier-pro-lot16`. La ligne `VERSION_API` dit **v11.11** ; la ligne `EMPREINTE_SERVEUR` dit `1f587fd704`. **Enregistre.**
- [ ] Lance les installations, l'une après l'autre (liste en haut → la fonction → ▶) : **`installerLot10Production`** (onglets *Demandes* et *Articles* du groupe B, et la ligne « À commander (petit matériel) » de l'onglet *Réglages*, **case décochée**), puis **`installerLot16Production`** (les réglages de l'atelier, **cases décochées**). Chacune finit par `✅ … installation terminée.` et se relance sans danger. Je te confirme la liste ce jour-là.
- [ ] Si Google demande une autorisation : lis la liste. Je t'aurai dit avant lesquelles sont attendues. **Une autorisation que je n'ai pas annoncée : n'accepte pas, dis-le-moi.** Coche **toutes** les cases de l'écran (un droit non coché n'est pas redemandé tout seul ; en cas d'oubli : fonction `redemanderAutorisations`).
- [ ] ⚙ *Paramètres du projet* → *Propriétés du script* : la propriété **`PLANNING_SHEET_ID`** vaut l'identifiant du **vrai** Sheet « Planning Loué » (la même valeur que `PLANNING_ID` du projet de publication de production). Elle y est peut-être déjà.
- [ ] Fonction **`demarrerPointDuVendredi`** → ▶ (le mail du vendredi du groupe B ; sans cette étape il ne part pas). Si tu ne le veux pas tout de suite : saute cette ligne.
- [ ] Lance **`verifierConfig`**. La ligne attendue : « ✅ Séries d'atelier (case décochée : éteint) : … marqué « PRODUCTION » comme ce serveur ». Si cette ligne commence par ➖ ou ❌, ou si elle dit « TEST » : **arrête-toi** et envoie-la-moi. Aucune autre ligne ne doit être ❌.
- [ ] **Déployer → Nouveau déploiement** (« Atelier — production »). Donne-moi l'adresse.
- [ ] **Moi** : je mets l'adresse dans `commun/config.js` et je te donne le lien de fusion. **Toi** : tu fusionnes.
- [ ] Vérifie : dans l'appli, « À propos » dit **10.11** et **v11.11**. La tuile « À commander » **n'est pas** sur l'accueil. Envoie une fiche de cotes d'essai sur un chantier d'essai : elle arrive comme d'habitude.

**Ce qui a changé pour les gars à la fin de cette marche : rien.** La tuile « À commander » reste cachée tant que sa case n'est pas cochée (marche 6). L'atelier reste éteint : la case « Séries d'atelier » est décochée, une fiche de fabrication part comme avant.

**Retour arrière de la marche 3** : je remets l'ancienne adresse de déploiement dans `commun/config.js` (une fusion, 5 minutes). L'ancien déploiement existe toujours : ne l'archive qu'une semaine après. Les lignes ajoutées dans l'onglet *Réglages* peuvent rester (décochées, elles ne font rien). Les demandes « À commander » faites entre-temps restent dans les téléphones.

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
| ☐ | **Chef d'atelier : identifiant du compte qui reçoit les fiches de fabrication** | même onglet, case B de la ligne : écris l'**identifiant du compte** (onglet *Utilisateurs*) de la personne qui tient l'atelier | `verifierConfig` dit « chef d'atelier : le compte « … » reçoit les fiches de fabrication » | vide la case : c'est de nouveau la personne cochée « chef d'atelier » dans *Contacts* |
| ☐ | **Le chef d'atelier reçoit les fiches de fabrication** — **à cocher à la mise en service** | même onglet : coche la case | la fiche suivante arrive par mail au compte réglé à la ligne du dessus, **pour tous les chantiers** ; le mail du conducteur dit « Le chef d'atelier reçoit aussi ce mail » | décoche |
| ☐ | **À commander (petit matériel)** — après le bloc D des essais sur TEST | Sheet de l'appli, onglet *Réglages* : coche la case | la tuile « À commander » apparaît sur l'accueil des gars (au prochain chargement de l'appli) ; `verifierConfig` dit « ALLUMÉ ». Préviens les gars (`docs/guide-utilisateur.md`) | décoche : la tuile disparaît ; une demande restée dans un téléphone attend, elle n'est pas perdue |
| ☐ | **Point atelier du lundi** | planning, RÉGLAGES ATELIER : « oui » **et** au moins une adresse | menu **Point atelier : aperçu** tout de suite ; le mail le lundi matin | « non », ou vide les adresses |
| ☐ | **Mail unique** | propriété `MAIL_UNIQUE` = `oui` du serveur | une fiche d'essai : un seul mail au lieu de plusieurs | `non` |
| ☐ | **Boîte des commandes** | propriétés `BOITE_COMMANDES_ID` et `BOITE_TRAITES_ID` du projet de publication | `docs/lot16c-procedure.md`, seconde partie | vide les deux propriétés |
| ☐ | **Numéro de série demandé par un skill** (facultatif, à essayer d'abord sur TEST) | éditeur Apps Script du serveur : fonction `genererCleSkill`, puis le fichier `_prive/serie-skill.json` (`docs/contrat-series.md`, chapitre 6) | la commande d'essai du chapitre 6 ; `verifierConfig` dit « ALLUMÉ » | fonction `eteindreCleSkill`, et supprime le fichier |

**Avant de cocher « Séries d'atelier »**, dis aux conducteurs et aux poseurs ce qui change : une fiche de fabrication reçoit son numéro tout de suite ; le conducteur du chantier reçoit la copie et la vérifie ; il peut annuler la série avec un motif (`docs/guide-utilisateur.md`).

**« Comparer prévu / réalisé »** n'a rien à allumer : c'est un menu du planning, qui ne fait rien tant que tu ne le lances pas. Il ne sert qu'une fois que des séries faites ont leur « Temps réalisé ».

## Si quelque chose ne va pas

| Ce que tu vois | Ce que tu fais |
|---|---|
| Une fiche ne part plus, ou « Appli à mettre à jour » partout | retour arrière de la marche 3 (dis-le-moi : 5 minutes) |
| Le planning ne se publie plus, ou une frappe ne fait plus rien | F5 ; puis retour arrière de la marche 4 |
| PRÉVISION ATELIER montre n'importe quoi | menu **Vérifier l'atelier** (il le redessine en entier ; rien n'y est gardé) |
| Une initiale reste grise dans PRÉVISION ATELIER | attends une demi-minute ; sinon tape une autre case, puis retape l'initiale, et dis-le-moi |
| Un mail d'alerte que tu ne comprends pas | ne coche rien de plus ; transfère-le-moi |
| Tu veux tout arrêter | décoche la case « Séries d'atelier » : l'atelier redevient invisible pour les gars |

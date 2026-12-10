# Mise en production de l'atelier — marches 3 à 6 (liste à cocher)

Serveur **v11.9**, appli **10.10**, **Planning Loué 1.9** (les numéros « v11.8 », « 10.9 » et « 1.6 » écrits plus bas dans cette liste se lisent « v11.9 », « 10.10 » et « 1.9 »).

**Ordre à respecter : le planning d'abord, le serveur ensuite.** Colle les deux programmes du planning 1.9 et lance **Installer les séries d'atelier** (il ajoute la colonne « Précision » à SÉRIES et le réglage du vendredi) **avant** de coller le serveur v11.9 : sinon la précision des premières fiches n'est pas écrite au registre (`verifierConfig` le dit : « la colonne « Précision » manque »), et il faudra la taper à la main pour ces séries-là.

 À faire **seulement après** ton « essais faits » sur TEST (`docs/essais-atelier.md`, marche 2) **et mon accord**.
Chaque marche se fait seule, se vérifie seule, et a son retour arrière. Tu peux t'arrêter entre deux marches, plusieurs jours s'il le faut.
Tout arrive **éteint** : rien ne change pour les gars tant que tu n'as pas fait la marche 6.

## Avant de commencer (moi, puis toi)

- [ ] **Moi** : j'amène la branche principale dans `lot-17`, je relance toutes les séries de tests, je te donne les **trois empreintes** à contrôler (serveur, programme du planning, programme de publication).
- [ ] **Toi** : `node outils\envoyer-test.js --sans-porte` dans `chantier-pro-lot16` (c'est le fichier exact qui ira en production ; je vérifie son empreinte).
- [ ] **Toi** : une sauvegarde du vrai planning : dans le Sheet « Planning Loué », *Fichier → Créer une copie*, nommée « Planning Loué — sauvegarde avant atelier ». Tu la garderas un mois.
- [ ] **Toi** : dans l'éditeur du vrai planning et dans celui du projet de publication, copie le programme actuel dans un fichier texte sur ton PC (Ctrl+A, Ctrl+C, coller dans le Bloc-notes, enregistrer). C'est ton retour arrière le plus rapide.

## Marche 3 — le serveur et l'appli (20 minutes)

- [ ] Éditeur Apps Script **de production** de l'appli : remplace tout `Code.gs` par `A-COLLER-DANS-APPS-SCRIPT/Code.gs` du dossier `chantier-pro-lot16`. La ligne `VERSION_API` dit **v11.8**. **Enregistre.**
- [ ] Lance les installations que je te confirme ce jour-là, l'une après l'autre (liste en haut → la fonction → ▶). Au minimum **`installerLot16Production`** ; chacune finit par `✅ … installation terminée.` et se relance sans danger. Elles posent les réglages **cases décochées**.
- [ ] Si Google demande une autorisation : lis la liste. Je t'aurai dit avant lesquelles sont attendues. **Une autorisation que je n'ai pas annoncée : n'accepte pas, dis-le-moi.** Coche **toutes** les cases de l'écran (un droit non coché n'est pas redemandé tout seul ; en cas d'oubli : fonction `redemanderAutorisations`).
- [ ] ⚙ *Paramètres du projet* → *Propriétés du script* : la propriété **`PLANNING_SHEET_ID`** vaut l'identifiant du **vrai** Sheet « Planning Loué » (la même valeur que `PLANNING_ID` du projet de publication de production). Elle y est peut-être déjà (lot 12).
- [ ] Lance **`verifierConfig`**. À ce stade, la ligne « Séries d'atelier » dit « ➖ … MAIS les séries ne sont pas installées dans le planning » : c'est normal (marche 4). Aucune autre ligne ne doit être ❌.
- [ ] **Déployer → Nouveau déploiement** (« Atelier — production »). Donne-moi l'adresse.
- [ ] **Moi** : je mets l'adresse dans `commun/config.js` et je te donne le lien de fusion. **Toi** : tu fusionnes.
- [ ] Vérifie : dans l'appli, « À propos » dit **10.9** et **v11.8**. Envoie une fiche de cotes d'essai sur un chantier d'essai : elle arrive comme d'habitude.

**Ce qui a changé pour les gars à la fin de cette marche : rien** (la case « Séries d'atelier » est décochée ; une fiche de fabrication part comme avant).

**Retour arrière de la marche 3** : je remets l'ancienne adresse de déploiement dans `commun/config.js` (une fusion, 5 minutes). L'ancien déploiement existe toujours : ne l'archive qu'une semaine après. Les lignes ajoutées dans l'onglet *Réglages* peuvent rester (décochées, elles ne font rien).

## Marche 4 — le planning (15 minutes)

- [ ] **Vrai planning** : *Extensions → Apps Script*, Ctrl+A, colle `A-COLLER-PLANNING/1-Programme-du-planning.gs`, Ctrl+S.
- [ ] **Projet de publication de production** : Ctrl+A, colle `A-COLLER-PLANNING/2-Programme-de-publication.gs`, Ctrl+S. **Les deux programmes doivent être recollés le même jour** : le calcul de nuit du programme de publication doit connaître PRÉVISION ATELIER.
- [ ] Dans le projet de publication : lance **`verifierPublication`** (liste en haut → ▶). Une seule autorisation nouvelle est attendue : **envoyer des mails** (le point atelier du lundi, éteint). Toute autre : n'accepte pas, dis-le-moi.
- [ ] Recharge le Sheet (F5). Menu **Planning Loué → À propos** : « Planning Loué **1.6** ».
- [ ] Menu **Installer les séries d'atelier (une seule fois)**. Vérifie dans RÉGLAGES ATELIER : environnement « **PRODUCTION** ».
- [ ] Menu **Installer les commandes d'atelier (une seule fois)**.
- [ ] **Si tu as écrit des notes à droite d'une semaine, dans les colonnes J à AD, déplace-les maintenant** : l'étape suivante vide ces colonnes (les anciennes listes de l'atelier).
- [ ] Menu **Vérifier l'atelier** : les onglets **PRÉVISION ATELIER** et PLACEMENTS À VENIR sont créés. *(Planning 1.9)* Le même menu grise les colonnes de SÉRIES écrites par le programme, y ajoute quatre colonnes à droite, pose les cases à cocher des commandes, et **supprime l'onglet CDE À RECEVOIR** (une liste calculée : si tu y avais écrit quelque chose à la main, copie-le ailleurs avant). Il étend aussi PRÉVISION ATELIER à 24 semaines, remet les traits entre les semaines, et retire des semaines à venir les titres de tâche restés seuls après une recopie (il les liste).
- [ ] Dans le projet de publication : relance **`verifierPublication`**. La ligne « Version signée dans le planning » dit « ✅ … Planning Loué 1.6 ».
- [ ] Menu **Ranger les onglets** : la page ACCUEIL arrive, les onglets techniques se cachent.
- [ ] Retourne dans l'éditeur du **serveur** : relance **`verifierConfig`**. La ligne « Séries d'atelier » dit maintenant « ✅ … marqué « PRODUCTION » comme ce serveur » (ou « ➖ » avec le même texte tant que la case est décochée ; jamais ❌).
- [ ] Vérifie que rien n'a bougé pour les gars : tape un chantier dans une case de la semaine en cours, coche **Publier pour les gars** ; dans les 10 minutes, le PDF de l'appli est à jour.
- [ ] Le lendemain matin : menu **Vérifier l'atelier**. Il ne doit pas dire que le programme de publication est resté à l'ancienne version.

**Retour arrière de la marche 4** : recolle dans les deux projets les programmes que tu as copiés dans le Bloc-notes (ou ceux du dossier `chantier-pro-lot14`, `A-COLLER-PLANNING/`), Ctrl+S, F5. Les onglets ajoutés (SÉRIES, COMMANDES, PRÉVISION ATELIER…) peuvent rester : l'ancien programme ne les lit pas. Si une semaine a été abîmée : *Fichier → Historique des versions* du Sheet, ou la copie de sauvegarde.

## Marche 5 — les fichiers du « jour 1 » (une heure, en plusieurs fois si tu veux)

Les fichiers sont sur ton PC, dans `_prive\jour1-atelier\` du dossier principal. Ouvre d'abord **`LISEZ-MOI.txt`**. Ce sont de vraies données : **relis chaque fichier avant de le coller**.

- [ ] **Les temps** : `temps-par-epaisseur-a-coller.txt` → RÉGLAGES ATELIER, colonnes R et S.
- [ ] **Les fournisseurs** : `fournisseurs-depart.xlsx` → onglet FOURNISSEURS ; puis tes délais habituels.
- [ ] **Les commandes en cours** : onglet COMMANDES EN COURS de `import-depuis-planning-S50.xlsx` → onglet COMMANDES, colonnes A à U, sans les titres, à la première ligne libre, **Ctrl+Maj+V**. (Ne colle pas en plus l'onglet COMMANDES de `commandes-en-cours.xlsx` : elles seraient en double.) Puis menu **Vérifier l'atelier** ; coche « Reçu » pour ce qui est arrivé.
- [ ] **L'historique** : `anciennes-series.xlsx` → *Fichier → Importer* (il ne se colle pas).
- [ ] **Les séries** : cette étape attend la marche 6, ligne 1 (la case « Séries d'atelier » cochée). Recrée chaque série de l'onglet SÉRIES À PLANIFIER par le lien **Nouvelle série** : elle reçoit son numéro B. Note ce numéro dans la colonne jaune de l'onglet CORRESPONDANCE de `reprise-placements.xlsx`.
- [ ] **Les jours déjà placés dans ton Excel** : dans le planning, crée un onglet nommé REPRISE ; colle en valeurs (Ctrl+Maj+V) les colonnes A, B, C de l'onglet REPRISE de `reprise-placements.xlsx` ; menu **Reprendre une liste de placements…** Lis le message : ce qui n'est pas pris est listé, avec la raison. Supprime ensuite l'onglet REPRISE.
- [ ] Ouvre PRÉVISION ATELIER : chaque série a ses jours ; le témoin en haut dit « Rien à signaler. »

**Retour arrière de la marche 5** : chaque collage se défait par Ctrl+Z tout de suite, ou par *Fichier → Historique des versions*. Une reprise de placements se défait en effaçant les cases dans PRÉVISION ATELIER (ou les lignes de PLACEMENTS À VENIR pour les semaines pas encore créées). Une série créée par erreur s'annule dans l'appli (page Séries) ; son numéro n'est pas redonné.

## Marche 6 — ce que tu allumes, un par un, quand tu veux

Laisse passer au moins un jour entre deux lignes, pour voir l'effet de chacune.

| ☐ | Quoi | Où | Comment vérifier | Pour l'éteindre |
|---|---|---|---|---|
| ☐ | **Séries d'atelier** | Sheet de l'appli, onglet *Réglages* : coche la case | la tuile « Séries d'atelier » apparaît pour les conducteurs ; envoie une fiche de fabrication d'essai : « Série B00xx : fiche enregistrée », une ligne dans SÉRIES | décoche la case : les fiches repartent comme avant |
| ☐ | **Chef d'atelier : identifiant du compte qui reçoit les fiches de fabrication** | même onglet, case B de la ligne : écris l'**identifiant du compte** (onglet *Utilisateurs*) de la personne qui tient l'atelier | `verifierConfig` dit « chef d'atelier : le compte « … » reçoit les fiches de fabrication » | vide la case : c'est de nouveau la personne cochée « chef d'atelier » dans *Contacts* |
| ☐ | **Le chef d'atelier reçoit les fiches de fabrication** — **à cocher à la mise en service** | même onglet : coche la case | la fiche suivante arrive par mail au compte réglé à la ligne du dessus, **pour tous les chantiers** ; le mail du conducteur dit « Le chef d'atelier reçoit aussi ce mail » | décoche |
| ☐ | **Point atelier du lundi** | planning, RÉGLAGES ATELIER : « oui » **et** au moins une adresse | menu **Point atelier : aperçu** tout de suite ; le mail le lundi matin | « non », ou vide les adresses |
| ☐ | **Mail unique** | propriété `MAIL_UNIQUE` = `oui` du serveur | une fiche d'essai : un seul mail au lieu de plusieurs | `non` |
| ☐ | **Boîte des commandes** | propriétés `BOITE_COMMANDES_ID` et `BOITE_TRAITES_ID` du projet de publication | `docs/lot16c-procedure.md`, seconde partie | vide les deux propriétés |
| ☐ | **Numéro de série demandé par un skill** (facultatif, à essayer d'abord sur TEST) | éditeur Apps Script du serveur : fonction `genererCleSkill`, puis le fichier `_prive/serie-skill.json` (`docs/contrat-series.md`, chapitre 6) | la commande d'essai du chapitre 6 ; `verifierConfig` dit « ALLUMÉ » | fonction `eteindreCleSkill`, et supprime le fichier |

**Avant de cocher « Séries d'atelier »**, dis aux conducteurs et aux poseurs ce qui change : une fiche de fabrication reçoit son numéro tout de suite ; le conducteur du chantier reçoit la copie et la vérifie ; il peut annuler la série avec un motif (`docs/guide-utilisateur.md`).

## Si quelque chose ne va pas

| Ce que tu vois | Ce que tu fais |
|---|---|
| Une fiche ne part plus, ou « Appli à mettre à jour » partout | retour arrière de la marche 3 (dis-le-moi : 5 minutes) |
| Le planning ne se publie plus, ou une frappe ne fait plus rien | F5 ; puis retour arrière de la marche 4 |
| PRÉVISION ATELIER montre n'importe quoi | menu **Vérifier l'atelier** (il le redessine en entier ; rien n'y est gardé) |
| Un mail d'alerte que tu ne comprends pas | ne coche rien de plus ; transfère-le-moi |
| Tu veux tout arrêter | décoche la case « Séries d'atelier » : tout le reste redevient invisible pour les gars |

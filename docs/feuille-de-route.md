# Feuille de route — mise à jour du 15/12/2026 (soir) : planning 1.17 en production ; planning 1.18 et 1.19 dans ton dossier, à recoller

> Tes actions, dans l'ordre, avec le temps estimé. Elles tiennent compte de tes réponses du 20/11.
> **Depuis vendredi : rien sur la copie TEST ni en production, aucun mail.** Ton dossier principal est resté sur la branche `lot-5`, et `_prive\depot.json` n'a pas été touché.
> **04/12/2026 : le lot 15 (réception support : relevé des huisseries banche) est ajouté au groupe A.** Les numéros de version ne changent pas ; **les empreintes des trois livraisons ont changé** (celles de ce document sont les bonnes).
> Tout est construit et testé contre un faux Google et dans Chrome. Rien n'a tourné chez le vrai Google, et rien sur un vrai téléphone.

## 0 novemvicies. 21/12/2026 : planning 1.34 en production ; planning 1.35 dans ton dossier

- **La 1.34 est en production** (Franck, 21/12 : « tout est OK » — SÉRIES rangé et lignes entières, Vantaux GT reconnu, gars rangés par véhicule et chef en tête, frappe normale). Les 1.31 à 1.33 y sont donc aussi.
- **Planning 1.35** (branche `lot-30`, dans `chantier-pro-lot16`), elle contient la 1.34 : le plateau en gras rouge. Le véhicule dont le nom contient « PLATEAU » est écrit en gras rouge dans les onglets de semaine (colonne A et ligne « véhicule du jour »), dans le PDF publié et dans l'affiche A3. Dans les semaines, c'est une règle de couleur de Google : rien n'est écrit dans les cases, une semaine publiée ne passe pas « Modifié ». Empreintes : publication `56098fd303`, planning `272258c038`. Testée sur le faux Google seulement, relue par Claude seul (mise en forme).
- **À faire par Franck** : recoller la 1.35, lancer « Vérifier l'atelier » (il pose la règle sur toutes les semaines), faire les 6 essais (`docs/essais-1-35.md`). Retour vers la 1.34 : recoller ses deux programmes, sans menu.

## 0 octovicies. 21/12/2026 : planning 1.34 dans ton dossier

- **Planning 1.34** (branche `lot-30`, dans `chantier-pro-lot16`), elle contient la 1.33 : dans les onglets de semaine, les gars de la pose sont rangés par véhicule (N°1, N°2… N°10, puis les véhicules sans numéro, puis les gars sans véhicule), le chef d'équipe en tête de son véhicule. Le chef se coche dans SALARIÉS, colonne H « Chef d'équipe (pose) », ajoutée au premier « Vérifier la semaine ». Rangement à « Créer la semaine suivante », « Vérifier la semaine », « Ajouter un gars » et « Renfort à l'atelier » ; jamais sur une frappe ni la nuit. Une semaine publiée n'est pas rangée (choix de Franck). L'atelier ne change pas. Empreintes : publication `5b812ac05b`, planning `2edd501bee`. Testée sur le faux Google seulement.
- **Relecture indépendante** : rien de bloquant. Deux points importants corrigés : une note posée sur une case suit son gars ; la frappe dans une semaine passe par le verrou du document, pour ne jamais croiser un rangement.
- **Fait par Franck le 21/12** : la 1.34 est recollée, « tout est OK » (voir au-dessus).

## 0 septvicies. 21/12/2026 : planning 1.33 dans ton dossier

- **Planning 1.33** (branche `lot-30`, dans `chantier-pro-lot16`), elle contient la 1.32 : lisibilité. Une ligne sur deux sur fond gris très clair dans CDE REÇUES, dans FOURNISSEURS, et dans COMMANDES sur les commandes reçues. C'est une règle de couleur de Google par onglet, posée par « Vérifier l'atelier » : rien n'est écrit dans les cases, aucune largeur ne change, les couleurs d'alerte passent avant. Empreintes : publication `5fdbcd19b1`, planning `a607613937`. Testée sur le faux Google seulement.
- **À faire par Franck** : recoller la 1.33, lancer « Vérifier l'atelier », faire les 5 essais (`docs/essais-1-33.md`). Retour vers la 1.32 : recoller ses deux programmes, sans menu ; les lignes pâles restent, la fiche dit comment les retirer.
- La demande du 21/12 (gars de la pose par véhicule) est livrée en 1.34, voir au-dessus.

## 0 sexvicies. 18/12/2026 : planning 1.32 dans ton dossier

- **Planning 1.32** (branche `lot-30`, dans `chantier-pro-lot16`), elle contient la 1.31 : la suite d'une série de gaines techniques. Quand tu notes la série faite, une liste « SUITES À DONNER » apparaît en haut de À COMMANDER, avec trois cases : créer la série prévue « Vantaux GT », créer la ligne de portes à commander, ou rien. Une seule question par série (colonne AI de SÉRIES), seulement sur ton geste. Réglage : RÉGLAGES ATELIER, ligne 12, colonnes M et N. Empreintes : publication `74781462ae`, planning `62a1f89c16`. Relecture indépendante faite, corrigée. Pas d'essai sur TEST, à ta demande.
- **À faire par Franck** : nommer la version « avant 1.32 », recoller la 1.32, lancer « Vérifier l'atelier », ajouter le type « Vantaux GT » à la liste des types s'il manque, faire les essais (`docs/essais-1-32.md`). Retour vers la 1.31 : recoller ses deux programmes, sans menu.
- **Pas encore su** : si la 1.31 a été recollée en production. La 1.32 la contient : tu peux passer directement de la 1.30 à la 1.32, en suivant d'abord les précautions de `docs/essais-1-31.md` (le tri de SÉRIES).

## 0 quinvicies. 18/12/2026 : planning 1.31 dans ton dossier

- **La 1.30 est en production** (Franck, 18/12 : « tout est OK »).
- **Planning 1.31** (branche `lot-30`, dans `chantier-pro-lot16`), elle contient la 1.30 : « Rien à commander » sur une série annule aussi sa saisie libre (retour possible le jour même) ; trois rangements la nuit et à « Vérifier l'atelier » : À COMMANDER (violet, vert, bleu, noir), COMMANDES (passées, à commander, reçues, annulées), SÉRIES (les faites sous les autres, colonne AH « Ordre »). Empreintes : publication `3faaefad19`, planning `21c52ad568`. Relecture indépendante faite, corrigée. Pas d'essai sur TEST, à ta demande.
- **C'est la première fois que des lignes de SÉRIES bougent** : décision de Franck du 18/12, après vérification (pas de nouvelle version du serveur). Risque accepté : une écriture dans SÉRIES à la seconde du tri.
- **À faire par Franck** : nommer la version « avant 1.31 », recoller la 1.31, lancer « Vérifier l'atelier » quand personne ne tape dans SÉRIES, faire les essais (`docs/essais-1-31.md`, surtout le n° 2). Retour vers la 1.30 : recoller ses deux programmes, sans menu.

## 0 quatervicies. 18/12/2026 : planning 1.30 dans ton dossier

- **Planning 1.30** (branche `lot-30`, dans `chantier-pro-lot16`), elle contient la 1.29 : dans À COMMANDER, les lignes sont vertes (série faite), bleues (placée), noires (pas placée) ou violettes (saisie libre) ; les saisies libres Portes et Vitrage sont rangées dans la liste de leur famille, sans doublon avec leur série. Empreintes : publication `4758ecd26d`, planning `ea4c42c92b`. Relecture indépendante faite, corrigée. Pas d'essai sur TEST, à ta demande.
- **À faire par Franck** : recoller la 1.30 et faire les essais (`docs/essais-1-30.md`). Retour vers la 1.29 ou la 1.28 : recoller leurs deux programmes, sans menu.
- **Question ouverte** : « Rien à commander » sur une série qui a une saisie libre doit-il aussi annuler la saisie libre ? Aujourd'hui non : elle apparaît en violet.

## 0 tervicies. 18/12/2026 : planning 1.29 dans ton dossier (urgent)

- **Planning 1.29** (branche `lot-30`, dans `chantier-pro-lot16`), elle contient la 1.28 : une série **faite** reste dans À COMMANDER (en orange, « faite le JJ/MM ») tant que sa commande n'est pas partie ; sa case de SÉRIES suit la commande. Empreintes : publication `488ab464ba`, planning `bf950968d8`. Relecture indépendante faite, corrigée. Pas d'essai sur TEST, à ta demande.
- **À faire par Franck** : recoller la 1.29 et faire les essais (`docs/essais-1-29.md`). Retour vers la 1.28 : recoller ses deux programmes, sans menu.

## 0 duovicies. 17/12/2026 : planning 1.28 dans ton dossier

- **Planning 1.26 en production** (recollée et essayée par toi).
- **Planning 1.28** (branche `lot-30`, dans `chantier-pro-lot16`), elle contient la 1.27 : À COMMANDER en une seule colonne de listes, la ligne « ➕ » à la fin ; un menu remet les listes côte à côte. Empreintes : publication `8e857524ff`, planning `edb4ac4a43`. Relecture indépendante faite, corrigée. Pas d'essai sur TEST, à ta demande.
- **À faire par Franck** : recoller la 1.28 (sans passer par la 1.27) et faire les essais (`docs/essais-1-28.md`), puis publier la semaine.

## 0 unvicies. 17/12/2026 : planning 1.27 dans ton dossier

- **Planning 1.27** (branche `lot-30`, dans `chantier-pro-lot16`), elle contient la 1.26 : une commande reçue descend même sans N° BL (case orange pâle) ; les séries faites sont en bas de leur type. Empreintes : publication `f2f5628525`, planning `06a61e8e0d`.
- **À faire par Franck** : recoller la 1.27 (`docs/production-planning.md`, encadré « Planning 1.27 »), avec les essais de la 1.26 (`docs/essais-1-26.md`) s'ils ne sont pas faits.

## 0 vicies. 17/12/2026 : planning 1.26 dans ton dossier

- **Planning 1.25 en production** (recollé par toi) : tout est OK.
- **Planning 1.26** (branche `lot-30`, dans `chantier-pro-lot16`) : dans À COMMANDER, « BONS PRÊTS, PAS PARTIS » a une ligne « ➕ » et une case « Commandée » ; un menu remet l'ancienne formule. Empreintes : publication `55809f518e`, planning `597961c47f`. Relecture indépendante faite, corrigée. Pas d'essai sur TEST, à ta demande.
- **À faire par Franck** : recoller la 1.26 et faire les essais (`docs/essais-1-26.md`), puis publier la semaine.

## 0 novodecies. 17/12/2026 : planning 1.25 dans ton dossier

- **Planning 1.25** (branche `lot-30`, dans `chantier-pro-lot16`), elle contient la 1.24 : désignation affichée dans « Type » de SÉRIES (solution A, pas de nouveau serveur) ; anciens numéros acceptés dans « Série(s) » de COMMANDES ; « Besoin » visible juste avant « État ». Empreintes : publication `0c1aa26ac8`, planning `c3bd380297`.
- **À faire par Franck** : recoller la 1.25 (directement si la 1.24 n'est pas encore recollée ; `docs/production-planning.md`, encadré « Planning 1.25 »), « Vérifier l'atelier », son retour sur « ok » et les largeurs, puis publier la semaine.

## 0 octodecies. 16/12/2026 (nuit) : planning 1.24 dans ton dossier

- **Planning 1.23 en production** (recollé par toi) : titres et regroupement par type OK.
- **Planning 1.24** (branche `lot-30`, dans `chantier-pro-lot16`) : « ok » affiche « ⏳ » tout de suite, la série est écrite sans attendre le rangement de la grille ; une largeur de colonne réglée à la main n'est plus changée (PRÉVISION ATELIER, SÉRIES). Empreintes : publication `fe468e1106`, planning `30d9ff0016`. Relecture indépendante faite, corrigée.
- **À faire par Franck** : recoller la 1.24 (`docs/production-planning.md`, encadré « Planning 1.24 »), « Vérifier l'atelier », régler ses largeurs, puis publier la semaine.
- **Désignation après « Type » dans SÉRIES : A choisie le 17/12 (planning 1.25).** A (conseillé) : la montrer dans la case « Type » par le format d'affichage, sans toucher au serveur. B : déplacer vraiment « Précision » entre C et D : nouvelle version du serveur d'abord.

## 0 septdecies. 16/12/2026 (nuit) : planning 1.23 dans ton dossier

- **Planning 1.22 en production** (recollé par toi) : titres visibles, colonne Cdt remplie, `verifierPublication` tout vert (46 lignes).
- **Planning 1.23** (branche `lot-30`, dans `chantier-pro-lot16`) : titres de type 30 % plus hauts ; séries sans numéro rangées dans leur type. Empreintes : publication `3e162f12f1`, planning `426b5e6c0a`.
- **À faire par Franck** : recoller la 1.23 (`docs/production-planning.md`, encadré « Planning 1.23 »), « Vérifier l'atelier », puis publier la semaine.

## 0 sexdecies. 16/12/2026 (nuit) : planning 1.22 dans ton dossier

- **Planning 1.21 en production** (recollé par toi) : conducteurs ✅, grille à jour. Tu corriges toi-même deux noms dans l'appli, et tu poses la formule de la colonne E.
- **Planning 1.22** (branche `lot-30`, dans `chantier-pro-lot16`) : une ligne de titre par type dans PRÉVISION ATELIER ; plus d'erreur « file de gauche » dans le journal de `verifierPublication` ; le gris d'une saisie de gauche s'en va une fois écrite. Empreintes : publication `462eb9ba79`, planning `04a7e9a91f`. Relecture indépendante faite, corrigée.
- **À faire par Franck** : recoller la 1.22 (`docs/production-planning.md`, encadré « Planning 1.22 »), « Vérifier l'atelier », puis publier la semaine (colonne E remplie d'abord).
- **Attendu de Franck** : la durée des saisies (Exécutions), les essais de `docs/essais-1-19.md`.

## 0 quindecies. 16/12/2026 (soir) : planning 1.21 dans ton dossier

- **Planning 1.21** (branche `lot-29`, dans `chantier-pro-lot16`) : le N° d'un chantier est lu au début de son nom quand la colonne E de l'appli est vide ; c'était la cause de la colonne « Cdt » vide. LISTES n'est plus jamais renommée ni effacée. Empreintes : publication `4bbfd92171`, planning `95ed6a7fba`.
- **À faire par Franck** : recoller la 1.21 (`docs/production-planning.md`, premier encadré) ; remplir la colonne E « N° » de l'onglet *Chantiers* avec la formule **avant** de publier la semaine (sans elle, « Mes chantiers » ne se remplit pas).
- **Attendu de Franck** : le résultat de `verifierPublication`, la durée des saisies de la 1.19 (Exécutions), les essais de `docs/essais-1-19.md`.

## 0 quaterdecies. 16/12/2026 : planning 1.20 dans ton dossier

- Planning 1.19 en production (recollé par toi le 16/12).
- **Planning 1.20** (branche `lot-28`, dans `chantier-pro-lot16`) : conducteurs (LISTES, colonne P) recopiés à part et panne dite en clair ; « devis signé » accepté. Empreintes : publication `9bb320ac4f`, planning `c8cfd578c2`.
- **À confirmer par toi** : la ligne « Conducteurs » de `verifierPublication` (la cause de la colonne P vide n'est pas prouvée). Ensuite : publier la semaine pour les gars.

## 0 terdecies. 15/12/2026 (soir) : planning 1.18 et 1.19 construits, dans ton dossier

- **Planning 1.18** (branche `lot-26`) : « Jours » et « Reste » sur les séries prévues et « ⏳ » ; « Cdt ✎ » partout (colonne AG de SÉRIES).
- **Planning 1.19** (branche `lot-27`, dans ton dossier `chantier-pro-lot16`, contient la 1.18) : saisie rapide à gauche dans PRÉVISION ATELIER (file d'attente, un seul recalcul, mesure dans les Exécutions) ; **calendrier des absences connues d'avance** (onglet par année scolaire, codes F E C R Rc A et ½). Empreintes : publication `0ba33e3be6`, planning `bca0780668`. Essais : `docs/essais-1-19.md`. Relecture indépendante faite, corrigée.
- **À faire par toi** : recoller la 1.19 (publication d'abord), « Vérifier l'atelier », menu « Calendrier des absences » ; m'envoyer les lignes de mesure (Apps Script → Exécutions).
- **Cdt vide en production** : à vérifier par toi (colonne D de l'onglet Chantiers de l'appli, colonne P de LISTES, ligne « dernier passage de nuit » de `verifierPublication`).

## 0 duodecies. 15/12/2026 : production faite, planning 1.17 et guides

- **En production** (fait par toi le 15/12) : serveur v11.13 (`864852955f`), appli 10.13 (`2c10970724`, fusion dans `main`), planning 1.16 ; séries B0001 à B0020 numérotées. Interrupteur « À commander » **éteint** jusqu'à ta décision.
- **Planning 1.17** (branche `lot-25`, dans ton dossier `chantier-pro-lot16`) : Qté gardée sur « ➕ », lignes « ⏳ » modifiables, **séries prévues** (« prévue » ou « p » dans N°, « ok » pour lancer), couleur de la case N° selon l'alerte avec légende. Publication **`81eab3c971`** (à coller en premier), planning **`a5e98c7718`**. **Tu la recolles directement en production** (ta décision du 15/12 : seul le planning change, semaine pas encore publiée) ; retour arrière = les fichiers 1.16 (`7b22bb64b6`, `8a574fb813`).
- **Guides** : « Prise en main » (4 pages) et « Guide complet » (20 pages) ; PDF dans `_prive\guides\`, texte dans `guides\*.md`. Ils disent « le conducteur de travaux » (ta réponse : c'est très bien).
- **Ensuite** : tu publies la semaine pour les gars. Restes connus : « Placer une série… » pour une prévue / « ⏳ », les prévues dans le point du lundi, `docs/guide-poseurs.md` à rafraîchir.

## 0 undecies. 14/12/2026 (soir) : `lot-24` dans ton dossier, une seule mise en production

- **Production du planning** : étapes 1 à 3 faites (vérification de la publication toute verte, 46 chantiers lus, grille à jour). Demain : étapes 4 à 7, puis les essais `docs/essais-reorganisation.md`, puis l'étape 8 **directement en v11.13 / 10.13**.
- **Ton dossier `chantier-pro-lot16`** (`lot-17` = `c751300`) : planning 1.13 inchangé (`c75a2a75ea`, `52b5e27e0e`) ; serveur v11.13 (TEST **`6920f7a970`**, production **`37c08873cf`**) ; pages 10.13 (**`9982fdd0c3`**).
- **Tes réponses** : « Combien ? » obligatoire pour les clés ; ligne facultative « Numéros / repères des clés » imprimée dans le PDF ; 10 urgentes par jour pour l'équipe.

## 0 decies. 14/12/2026 (soir) : la réorganisation de l'appli est construite — branche `lot-24` (pas encore dans ton dossier)

- **Ton dossier `chantier-pro-lot16`** contient la 1.13 et la procédure `docs/production-planning.md` (planning en production, serveur v11.12, appli 10.12, interrupteur « À commander » éteint).
- **La livraison suivante est sur la branche `lot-24`** (dossier `chantier-pro-lot18`, commit `d6da030`, poussée sur GitHub) : **serveur v11.13** (TEST avec porte **`1f85acda4e`**, production **`0622ba7895`**) et **appli 10.13** (pages **`a41f378f74`**). Le planning ne change pas (1.13).
- **Dedans** : une seule tuile « À commander » (Quincaillerie, Outils, Matériaux du chantier, case « Urgent ») ; accueil, Fiches et chantier réordonnés ; « Suivi des demandes » pour les conducteurs ; bordereau réduit (Clés / Matériaux).
- **Relecture indépendante (un tour)** : aucun bloquant, 4 importants corrigés (`DECISIONS.md`, D24-14 et D24-15).
- **Quand tu le demandes** : j'amène `lot-24` dans `chantier-pro-lot16`. Feuille d'essais : `docs/essais-reorganisation.md` (50 minutes ; **serveur d'abord, puis la copie d'essai**). Production : marche 7 de `docs/production-atelier.md`.

## 0 nonies. 14/12/2026 : planning 1.13 construit — branche `lot-23` (pas encore dans ton dossier)

- **Ton dossier `chantier-pro-lot16`** contient la 1.12 (planning `889eecbb9d`, publication `83af31bee4`), pour ta séance du 14/12 (`docs/essais-1-12.md`, puis le bloc D).
- **Planning 1.13** (tes réponses du 14/12) : « ⏳ chantier — désignation » écrit dans la semaine avant le numéro, remplacé par le numéro à son arrivée ; alertes de COMMANDES affichées dans « État » ; rubrique « Livraisons après le besoin » dans le point du lundi. Planning `c75a2a75ea`, publication `52b5e27e0e` ; serveur v11.12 et appli 10.12 inchangés. Essais : `docs/essais-1-13.md` (30 minutes), après ta séance 1.12.
- Types de portes (fichier privé, TYPES À COLLER) : EI30 et EI60 ajoutés.

## 0 octies. 12/12/2026 : tes retours des essais 1.11 sont construits — branche `lot-22` (pas encore dans ton dossier)

- **Essais de la 1.11 : finis** (blocs 1, Q, M, N, O, R, P). Déclencheurs de TEST retirés. Ton dossier `chantier-pro-lot16` contient toujours la 1.11 (`lot-17`).
- **La livraison suivante est sur la branche `lot-22`** (dossier `chantier-pro-lot18`, commit `5903319`, poussée sur GitHub) : **Planning Loué 1.12** seulement (programme du planning **`889eecbb9d`**, programme de publication **`83af31bee4`**). Serveur v11.12 et appli 10.12 **inchangés**.
- **Dedans** : contrôle de la grille après dessin par la publication (séries absentes) ; délai « 51 » / « s51 » lu comme la semaine la plus proche ; plus de colonne Alerte (note orange sur la case N°) et colonnes étroites ; listes déroulantes et chantier libre sur la ligne « ➕ » ; une série tapée dans la grille se place avant son numéro ; série faite encore placée : message, puis fenêtre Oui / Non dans « Vérifier l'atelier ».
- **Relecture indépendante (un tour)** : 1 bloquant, 4 importants, 5 mineurs, corrigés (`DECISIONS.md`, D20-76 à D20-81).
- **Quand tu le demandes** : j'amène `lot-22` dans `chantier-pro-lot16`. Feuille d'essais : `docs/essais-1-12.md` (blocs 1, T, U, V, W ; environ 50 minutes, puis D pour le groupe B). Procédure de production : `docs/production-atelier.md`.
- **Toujours attendu de toi** : ton avis sur l'onglet TYPES À COLLER.

## 0 septies. 11/12/2026 (soir) : tes retours des blocs F et G sont construits — branche `lot-21` (pas encore dans ton dossier)

- **Essais de la 1.10 : finis** (blocs F, G, S1, I, J, K, L). Déclencheurs de TEST retirés (ils avaient expiré). Ton dossier `chantier-pro-lot16` n'a pas été touché : il contient toujours la 1.10.
- **La livraison suivante est sur la branche `lot-21`** (dossier `chantier-pro-lot18`, commit `fbca8e1`, poussée sur GitHub) : **Planning Loué 1.11** (programme du planning **`94d59b8590`**, programme de publication **`29cf9d617d`**), **serveur v11.12** (**`f8aa0353e6`** avec outils d'essai, **`1d87ca792b`** sans), **appli 10.12** (pages `9c38524b3e`). **Rien sur TEST, rien en production, rien n'a tourné chez Google.**
- **Dedans** : PRÉVISION ATELIER rangée par type (colonne « Type », ordre réglable) ; une nouvelle série se tape sur la ligne « ➕ » puis « ok » (le serveur seul donne le numéro, bouton « Numéroter… » dans la page Séries) ; « Faite le » juste avant les cases de commande dans SÉRIES, série faite grisée 15 jours, colonne « Faite ✎ » ; COMMANDES allégée ; titres de tâche dans les semaines (un seul titre, « Préparation », nettoyage sur ton accord) ; fenêtre de fabrication en orange pâle.
- **Relecture indépendante (un tour)** : aucun point bloquant, 3 importants et 8 mineurs corrigés (`DECISIONS.md`, D20-69 à D20-75).
- **Nouveau dans la procédure** : le programme de **publication se colle avant** celui du planning. « Faite le » change de place à « Vérifier l'atelier », une fois le serveur v11.12 passé.
- **Quand tu le demandes** : j'amène `lot-21` dans `chantier-pro-lot16`. Feuille d'essais : `docs/essais-1-11.md` (blocs 1, M, N, O, Q, P, puis D pour le groupe B ; environ 1 h 05, plus 40 minutes pour le bloc D). Procédure de production : `docs/production-atelier.md` (l'interrupteur « À commander » se coche après le bloc D).
- **Toujours attendu de toi** : ton avis sur l'onglet TYPES À COLLER.

## 0 sexies. 11/12/2026, 9 h : séance d'essais sur TEST avec `lot-20` — largeur des jours construite à part

- **À ta demande, `lot-20` est dans ton dossier `chantier-pro-lot16`** (commit `e1b21d6`) : planning 1.10 **`50b4a98d2b`**, publication **`27ba80c5c2`**, serveur de TEST v11.11 **`46cd8cc0d8`** (production : `1f587fd704`), pages 10.11 `c7d12c5827`. **Ce sont les fichiers de ta séance du 11/12.** Le paragraphe « 0 quinquies » (« pas encore dans ton dossier ») est dépassé sur ce point.
- **Ordre de tes essais** : feuille du 11/12, blocs F, G et S1 (le bloc H est remplacé par le bloc I) ; puis `docs/essais-1-10.md`, blocs I, K, L, J. Blocs C et D plus tard. A17 et E17 : bons.
- **Déclencheurs de TEST** posés à 8 h 26 (retrait automatique 2 heures après la dernière pose). Programme de publication de TEST en marche : `arreterPublication` en fin d'essais.
- **Tes réponses** : « Comparer » fait un seul tour par lancement (rien à changer) ; TYPES À COLLER : tu regardes après les essais.
- **Largeur des jours, construite sur `lot-20` (commit suivant, pas dans ton dossier pendant ta séance)** : la colonne d'un jour ne s'élargit que si une case y porte plus de 4 caractères (« +Ba+Be »), juste ce qu'il faut ; elle revient à sa largeur quand la case est vidée. **Les deux programmes du planning seront à recoller** : planning **`bdfb459b5c`**, publication **`4db58b474b`** (toujours « Planning Loué 1.10 »). Serveur et appli inchangés. Testé sur le faux Google seulement (`DECISIONS.md`, D20-68).

## 0 quinquies. 11/12/2026 : tes réponses de la nuit sont construites — branche `lot-20` (pas encore dans ton dossier)

- **Ta séance du 11/12 se fait avec le planning 1.9 et le serveur v11.10** (paragraphe « 0 quater », dossier `chantier-pro-lot16`, commit `920248e`). **Je n'ai pas touché à ce dossier.** Le planning 1.9 peut partir en production avec ces fichiers-là si tes essais sont bons.
- **La livraison suivante est sur la branche `lot-20`** (dossier `chantier-pro-lot18`, commit `e1b21d6`, poussée sur GitHub) : **Planning Loué 1.10** (programme du planning **`50b4a98d2b`**, programme de publication **`27ba80c5c2`**), **serveur v11.11** (**`46cd8cc0d8`** avec outils d'essai, **`1f587fd704`** sans), **appli 10.11** (pages `c7d12c5827`). **Rien sur TEST ni en production, aucun déclencheur, aucun mail. Rien n'a tourné chez Google.**
- **Dedans** : « Comparer prévu / réalisé » avec ta méthode (réalisé ÷ prévu, toutes les séries comptent) ; la page Séries de l'appli montre le délai du planning ; **interrupteur « À commander (petit matériel) »**, éteint par défaut (le serveur et l'appli peuvent partir en production sans attendre le bloc D) ; la précision se tape dans PRÉVISION ATELIER ; **atelier jusqu'à 8 gars** (initiales et couleurs fixes dans SALARIÉS, colonnes E et F ; « Ba », « Be » ; « b+be ») ; **menu « Renfort à l'atelier… »** (un poseur ou un intérimaire pour quelques semaines).
- **Relecture indépendante (un tour)** : aucun point bloquant, 5 importants et 9 mineurs corrigés (`DECISIONS.md`, D20-60 à D20-67).
- **Quand tu le demandes** (après ta séance, ou après la production du planning 1.9) : j'amène `lot-20` dans `chantier-pro-lot16`. Feuille d'essais : `docs/essais-1-10.md` (blocs 1, I, J, K, L, environ 1 heure). Procédure de production à jour : `docs/production-atelier.md`.
- **Fait à ta demande** : le fichier privé `reprise-placements.xlsx` est supprimé.
- **En attente de toi** : ton avis sur l'onglet TYPES À COLLER ; « envoi fait, je commence » pour que je pose les déclencheurs de TEST.
- **Mes questions** : faut-il que « Comparer » refasse lui-même les tours (appliquer, recalculer) ? La largeur des colonnes de jours reste à 26 points (deux gars à deux lettres le même jour débordent) : à élargir ou non ?

## 0 quater. 10/12/2026 (nuit) : planning 1.9 fini, serveur v11.10 — séance d'essais du 11/12

- **Les empreintes du paragraphe « 0 ter » ne sont plus les bonnes.** À recoller depuis `chantier-pro-lot16` (commit `920248e`) : programme du planning **`54e385098f`**, programme de publication **`6d7d3cd473`** (Planning Loué 1.9) ; serveur **v11.10**, empreinte **`fc35511768`** avec outils d'essai (TEST), **`b88410a472`** sans (production) ; pages de l'appli 10.10 inchangées (`2d0b72d28b`). **Rien n'a tourné chez Google. Rien sur TEST, rien en production, aucun déclencheur, aucun mail.**
- **Dedans, en plus du « 0 ter »** : plus d'alerte « même jour » ; menu « Reprendre une liste de placements » retiré ; le serveur ne réécrit plus la semaine souhaitée après la création ; la précision dans le point atelier du lundi ; lectures allégées (une frappe : 144 → 122 allers-retours) ; **nouveau menu « Comparer prévu / réalisé… »** (onglet PRÉVU-RÉALISÉ, une case « Appliquer » par ligne).
- **La feuille à suivre le 11/12 : `chantier-pro-lot16\docs\essais-du-11-12.md`** (blocs 0, 1, F, G, H, S, C, D, avec les durées et ce qui peut sauter). La procédure de production refaite : `docs\production-atelier.md` (le planning d'abord, le serveur après).
- **À savoir avant la production** : mettre le serveur et l'appli 10.10 en production montre la tuile « À commander » (groupe B) aux gars, sans interrupteur. Le planning 1.9, lui, peut partir seul.
- **Vraies données (fichiers privés, `_prive\jour1-atelier`)** : commandes en cours vérifiées avec les règles de la 1.9 (onglet APERÇU 1.9), listes des types de portes et de vitrage (onglet TYPES À COLLER), LISEZ-MOI mis à jour ; copies d'avant dans `_prive\sauvegardes`.
- **Relecture indépendante de l'ensemble (un tour)** : aucun bug bloquant dans le code, 4 points importants et 9 mineurs corrigés (`DECISIONS.md`, D20-52 à D20-59).
- **État de TEST** : planning 1.8, serveur v11.9 ; déclencheurs du serveur de TEST retirés (à reposer au début de la séance) ; programme de publication de TEST en marche (gestes A17 et E17 avant de recoller ; `arreterPublication` en fin d'essais).
- **Questions posées à Franck le 10/12 (nuit)** : méthode de « Comparer » (séries d'une seule épaisseur, vitrage par estimation, mini et maxi sans numéro) ; la page Séries de l'appli montre la semaine de la fiche ; le fichier privé `reprise-placements.xlsx` à supprimer ou non ; le groupe B avant la production du serveur ; les listes de types ; les choix de la 1.9 (couleur du 4e gars, « Précision » modifiable, reçues masquées après 90 jours).

## 0 ter. 10/12/2026 (soir) : Planning Loué 1.9 construit — à recoller sur TEST demain

- **Planning Loué 1.9** (branche `lot-19`, amenée dans `chantier-pro-lot16`, commit `96b2485`) : programme du planning **`78be42693f`**, programme de publication **`718d09a4b0`**. Serveur (v11.9) et appli (10.10) inchangés. **Rien n'a tourné chez Google.**
- **Dedans** : tes sept points de l'après-midi (séries neuves toutes seules dans PRÉVISION ATELIER, délai et heures tapés dans la grille, SÉRIES en suivi seulement, « Faite le », commander par une case à cocher, À COMMANDER, COMMANDES seul onglet de suivi) **et** tes six retours du bloc E (saisie rapide avec initiale grise puis noire, traits remis, « même jour que B00xx » à la place du « ½ », mot de tâche qui part avec la série, jaune vif du délai, 24 semaines).
- **Relectures indépendantes** : sept points, un tour ; six points, deux tours (2 bloquants et 6 importants corrigés, second tour sans bloquant). Détail : `DECISIONS.md`, D20-44 à D20-51.
- **Pour recoller** (depuis `chantier-pro-lot16`) : les **deux** programmes de `A-COLLER-PLANNING/`, F5, « À propos » = « Planning Loué 1.9 » ; `verifierPublication` dans le projet de publication ; menu **Vérifier l'atelier**. Si tu as écrit à la main dans CDE À RECEVOIR, copie-le avant (l'onglet est supprimé). Essais : `docs/essais-atelier.md`, blocs F et G.
- **État de TEST ce soir** : planning 1.8, serveur v11.9 ; les déclencheurs du serveur de TEST sont **retirés** depuis 17 h (à reposer au début de ta séance : préviens-moi) ; le programme de publication de TEST **tourne** (gestes A17 et E17 demain matin), à arrêter par `arreterPublication` en fin d'essais.
- **Restes connus** : le serveur réécrit la semaine souhaitée d'une série dans la minute qui suit sa création (demande une version du serveur) ; E16 pas encore fait ; la précision dans le point du lundi n'est pas construite.

## 0 bis. 10/12/2026 (fin de matinée) : tes réponses sont construites — branche `lot-18`

- **10/12, midi — séance d'essais en cours sur TEST, directement avec `lot-18`** (amenée dans `chantier-pro-lot16`). Serveur v11.9 envoyé (empreinte avec outils d'essai `3e42b62e5c`), `installerLot16Test` passé. **Planning Loué 1.8 construit après tes trois remarques** (commit `ef08650`, programme du planning `22e1790458`, programme de publication `628fdfd458`) : listes de commandes vides qui affichaient « #VALUE! » (formule corrigée et essayée sur une vraie feuille Google), onglets rangés dès qu'une commande en crée un, message plus clair quand le programme de publication n'a pas encore signé sa version. **À recoller sur TEST : les deux programmes, puis « Vérifier l'atelier ».** Les empreintes 1.7 écrites plus bas sont remplacées par celles-ci. Tes réponses : annulation sans mail, le rôle Atelier voit et remplit le temps prévu, le temps prévu reste sur le PDF.
- **Tes réponses du 10/12 au plan PRÉVISION ATELIER sont construites et testées** (faux Google ; branche `lot-18`, dossier `chantier-pro-lot18`, commit `42d1ba8`). **Rien sur TEST ni en production.** Ta séance d'essais du jour se fait avec les versions de `lot-17` ; ces corrections se recollent après.
- **Planning Loué 1.7** (programme du planning `48603d3b48`, programme de publication `00fda33a3f`) : « Désignation » = type + précision (bâtiment, étage, zone), colonne « Précision » tout à droite de SÉRIES ; alerte « ⚠ sans délai » ; réglage « Fabrication à l'atelier le vendredi » (posé à « non »).
- **Serveur v11.9** (empreinte sans outils d'essai `d744dac8dd`), **appli 10.10** (pages `2d0b72d28b`) : la précision de la fiche va au registre ; le chef d'atelier qui reçoit les fiches est un **compte réglé dans l'onglet Réglages** ; le temps prévu est montré au rôle Atelier ; case « Précision » dans « Nouvelle série ».
- **Ordre pour recoller : le planning d'abord** (les deux programmes, puis menu « Installer les séries d'atelier »), **le serveur ensuite** (puis `installerLot16Test`, qui ajoute la ligne du compte du chef d'atelier).
- **À la mise en service** : écrire ton identifiant dans la ligne « Chef d'atelier : identifiant du compte… » et cocher « Le chef d'atelier reçoit les fiches de fabrication » (`docs/production-atelier.md`).
- **Questions ouvertes** : ta réponse 3 (annulation) était coupée après « NON, » ; le temps prévu pour le rôle Atelier : je l'ai compris « il voit et remplit la case » ; un poseur peut lire le temps prévu sur le PDF d'une série de son chantier (à cacher ou non ?).

## 0. Où on en est — 10/12/2026 (matin) : l'atelier, branche `lot-17`

- **Nuit du 09 au 10/12, en autonomie : tes décisions du bloc B sont construites et testées** (faux Google ; branche `lot-17`, dossier `chantier-pro-lot16`, commits `78a28f5`, `9a771c1`, `7af0aca`). **Rien sur TEST ni en production, aucun déclencheur posé, aucun mail.** Rien n'a tourné chez Google.
- **À lire en premier : `chantier-pro-lot16\docs\prevision-atelier-plan.md`** (l'image de l'onglet PRÉVISION ATELIER, les gestes, ce qui change, ce que la relecture a trouvé).
- **Ce qui est fait** :
  - point 0 : la propriété `PLANNING_SHEET_ID` est une étape de la marche 1 et de la production, contrôlée par `verifierConfig` ;
  - points 2 et 3 (serveur **v11.8**, appli **10.9**) : « Temps prévu » caché aux poseurs ; plus d'étape « à valider » (toute fiche de fabrication reçoit son numéro, le conducteur du chantier reçoit la copie) ; annulation avec motif, refusée pour une série notée « faite » ; point 4 : « Copier le numéro » gardé ; point 5 : véhicule en petit (planning 1.5) ;
  - point 6 (**planning 1.6**) : l'onglet **PRÉVISION ATELIER** remplace les listes à droite des semaines ; « Placer une série » marche depuis cet onglet ; reprise de l'ancien classeur (`_prive\jour1-atelier\reprise-placements.xlsx`, mode d'emploi au chapitre 9 du LISEZ-MOI) ;
  - point 7 : COMMANDES EN COURS dans le fichier d'import de la marche 5 ;
  - a : **un numéro de série demandé par un skill** — construit, **éteint par défaut** (`docs/contrat-series.md`, chapitre 6) ; b : guide d'une page `docs/atelier-au-quotidien.md` ; c : `docs/production-atelier.md` (marches 3 à 6 en liste à cocher, retour arrière par marche).
- **Relectures indépendantes (un tour chacune)** : appli/serveur : rien de bloquant ; PRÉVISION ATELIER : 1 bloquant et 6 importants, corrigés ; demande par un skill : 1 bloquant et 4 importants, corrigés. Détail : `DECISIONS.md`, D20-13, D20-25, D20-26.
- **À recoller sur TEST quand tu reprends** (depuis `chantier-pro-lot16`) : le serveur v11.8 (empreinte sans porte **f84b910eb3**), l'appli 10.9 (pages **1fc9701586**), les deux programmes du planning 1.6 (**bd3b1baeec** et **c8e34d358c**) ; puis menu **Vérifier l'atelier** dans le planning, puis **`verifierPublication`** dans le projet de publication (il signe sa version : sans cela, le témoin de la grille dira le lendemain que la publication n'est pas passée). À l'écran d'autorisation de Google : coche **toutes** les cases. **Avant : si tu as des notes à droite d'une semaine (colonnes J à AD), déplace-les** : ces colonnes sont vidées. Ensuite : bloc **E** de `docs/essais-atelier.md`.
- **Préviens-moi au début de ta séance** : je repose les déclencheurs de TEST à ce moment-là (ils sont retirés). À la fin : `arreterPublication`.
- **Mes questions du 10/12** sont dans mon message du matin (charge d'une case, chef d'atelier destinataire, mail à l'annulation, allumer ou non la demande par un skill…).

### Avant, le 09/12 (soir)

- **Planning Loué 1.5 construit le 09/12 (18 h), pas encore sur TEST** (lot-17, commit `10bb3b1`) : le véhicule de la colonne de gauche en petit, planning et affiche. Empreintes à recoller : programme 1 **647f510698**, programme 2 **ef86d07516** ; puis geste 9 du bloc « A bis ». Le planning 1.4 est sur TEST (bloc A bis fait par Franck, tout bon) ; demi-journée d'absence avec un chantier : couleur du véhicule, confirmé. Déclencheurs de TEST posés à 17 h 47 pour le bloc B (retrait automatique vers 19 h 45) ; blocs C et D et geste A17 le 10/12 : les reposer quand Franck prévient.
- **Planning Loué 1.4 construit le 09/12 (soir), pas encore sur TEST** (lot-17, commit `1983601`) : retours de Franck après le bloc A de la marche 2 (binôme : le texte libre se recopie, jamais une absence ; affiche A3 : une seule taille à la pose, une seule à l'atelier, véhicule du jour en petit en bas de la case ; absences en gris foncé, camion ponctuel en gris clair). Empreintes à recoller sur TEST : programme 1 **672110c605**, programme 2 **daa2856d37** ; puis bloc « A bis » de `docs/essais-atelier.md`. Deux questions ouvertes : la demi-journée d'absence avec un chantier (elle garde la couleur du véhicule), et des lignes d'atelier plus hautes pour les cases très chargées. Fichier d'import du planning S50 : son onglet des commandes en cours remplace l'ancien pour la marche 5 ; pas d'import des placements (« Placer une série » suffit).
- **Essais de l'atelier, marche 1 faite le 09/12 (16 h)** : serveur de TEST v11.7 (empreinte b526dc269c, avec porte), planning TEST 1.3, projet « Planning Loué TEST — publication » créé par toi, lots 10 et 16 installés côté appli, copie d'essai publiée en 10.8, essai réel du récapitulatif des notes tout vert. **Déclencheurs de TEST posés** (ils se retirent seuls au bout de 2 h : préviens-moi si ta séance reprend plus tard). À toi : cocher « Séries d'atelier » dans *Réglages* du Sheet TEST, puis la marche 2.
- **Incident du 09/12 (réglé)** : le programme du planning collé par erreur dans le projet de l'appli TEST ; Sheet restauré au 08/12 17 h 53, serveur renvoyé, droits Google redonnés (ils avaient sauté : l'écran de Google a maintenant une case par droit). Depuis, `verifierConfig` et `verifierPublication` redemandent eux-mêmes les droits manquants — **au prochain envoi** : serveur (empreinte sans porte b7f06203c7) et programme de publication (empreinte **aad1482038**, qui remplace 54a4284814) ; le programme du planning ne change pas (ad244bc174).
- **LISTES du planning TEST** : la liste n'est recopiée de l'appli que pour les chantiers qui ont un nom, un **numéro** (colonne E de *Chantiers*) et un statut autre que « Terminé ». Aucun chantier de TEST n'en a : l'ancienne liste est gardée. Si un seul chantier de TEST reçoit un numéro, la liste de TEST sera remplacée par ce seul chantier.
- **Production du groupe A (action 5), le 09/12** : tu as collé le serveur v11.4 en production et fait le nouveau déploiement ; j'ai vérifié en ligne (empreinte e6d3d85120) et mis la nouvelle adresse dans `commun/config.js` (branche `lot-14`, poussée). **Fusion #18 faite le 09/12 : le groupe A est en production** (appli 10.5). L’ancien déploiement est à archiver une semaine plus tard (à partir du 16/12). Avant la production de `lot-17` : j’amènerai `main` dans `lot-17` (nouvelle adresse du serveur). Le projet de publication de TEST n’existait pas : sa création est décrite dans `docs/essais-atelier.md` (encadré de la marche 1). De mon côté : aucun mail, rien d'écrit sur TEST ni en production (lecture seule).
- **Tes 13 réponses du 09/12 sont construites et testées** (faux Google et Chrome) : tâche abrégée (« van » → Vantaux GT, début commun à deux tâches signalé), affiche condensée avec le nom court (jamais sous 7 points), **heures par vitrage** (case « Vitrages », bloc « Châssis »), **Pd de l'huisserie** (case « Section », sinon calculé d'après le support), destinataires du point du lundi dans une case du Sheet, cases d'ACCUEIL qui ouvrent les onglets techniques, heures et quantités corrigées à la validation (elles s'impriment aussi dans le PDF et le mail), charge réservée à l'encadrement (écrit dans le guide).
- **Ton idée 14, « Placer une série », est construite** : menu **Placer une série…** du planning. Plan critiqué avant la construction, code relu après (`docs/lot19-plan.md`). Rien n'est mémorisé à part : les cases restent la seule vérité.
- **Relecture indépendante des points 4, 5, 10, 12 et 14 (un tour)** : rien de bloquant ; 4 points importants corrigés (un double décompte quand on ajoute la série dans une case occupée, le PDF qui gardait l'ancien temps, les séries déjà « à valider », une ancienne ligne « châssis » de la table des temps).
- **À recoller pour tes essais** (dossier `chantier-pro-lot16`, procédure `docs/essais-atelier.md`) : les deux programmes du planning (empreintes **ad244bc174** et **54a4284814**), le serveur et l'appli 10.8 / v11.7 (livraison **94d519e477**). Après avoir recollé le planning : menu **Installer les séries d'atelier** (il ajoute la colonne « Reste à placer », les lignes « vitrage » et « oculus », le réglage du lundi de Pentecôte), puis **Vérifier l'atelier** (il remet les formules des listes).
- **Ce que tu tapes toi-même dans le Sheet** (jamais dans le dépôt) : tes heures par vitrage, **par oculus**, et tes temps par Pd (`_prive\jour1-atelier\temps-par-epaisseur-a-coller.txt`), ton adresse dans la case du point du lundi.
- **Délais fournisseurs** (dossier ARC, ordre de grandeur seulement) : `_prive\jour1-atelier\delais-depuis-ARC.md` et `.csv`. À compléter à la main.
- **Seul Google peut le dire** (à regarder pendant les essais) : les fenêtres de « Placer une série », la case d'ACCUEIL qui ouvre un onglet caché, les tailles de l'affiche, le rangement des onglets la nuit, l'envoi réel du point du lundi.
- **Tes 5 réponses du 09/12 au soir sont construites et testées** :
  1. Tâche abrégée dès 2 lettres : gardé (un début commun à deux tâches est signalé par « Vérifier »).
  2. **Lundi de Pentecôte** : case **« Lundi de Pentecôte travaillé »** dans RÉGLAGES ATELIER, à « non » au départ.
  3. **Porte à oculus** : nature « À oculus » sur la fiche, nombre d'oculus dans la case « Vitrages ou oculus ». Sans le nombre : rien n'est compté et **Vérifier l'atelier** le dit. Tes heures par oculus se tapent sur la ligne **« oculus »** de la table des temps (aucune valeur dans le code).
  4. Une série placée **en partie reste dans « À planifier »** avec son reste (colonne « Reste (j) »), jusqu'à ce qu'elle soit placée en entier.
  5. **Section « 90x57 » ou « 57x90 »** : le plus grand nombre est le Pd. Signalée seulement si on ne peut pas décider : j'ai retenu « le grand fait 68 ou plus, le petit moins de 68, et au moins 5 mm d'écart » (« 68x65 » et « 90x70 » sont signalées). Dis-moi si tu veux une autre règle.
- **À regarder en premier chez Google** (geste B22 de la procédure) : la liste « SÉRIES À PLANIFIER » à droite des semaines. Sa formule a changé et je ne peux pas l'essayer ici : si elle affiche une erreur, dis-le-moi.

## 0 bis. Où on en était — 08/12/2026

- **Lot 8 fusionné** (appli 10.1) et **groupe A envoyé sur TEST** par toi (v11.4, empreinte 27700e00a0, vérifiée en ligne) : actions 1 et 2 faites.
- **Action 3 faite par moi** : lots 8d, 12 et 14 installés sur TEST ; essais automatiques bons ; copie d'essai publiée en **10.5**.
  - Relevé d'huisseries : le PDF de **75 photos** est fabriqué, rangé et envoyé en **55 secondes** (limite de Google : 6 minutes), 5,6 Mo, 10 pages, aucune photo laissée de côté.
  - Récapitulatif des notes : fait, puis remplacé (toujours un seul fichier). Mon essai avait un oubli (il ne donnait pas le chantier d'essai au compte d'essai) : corrigé, le serveur n'a pas changé.
  - **Mails d'essai partis vers ton adresse : 8** (6 notes d'essai, parce que l'essai des notes a tourné deux fois, et 2 relevés). Le compteur de mails de Google reste incohérent (6 de moins pour les notes, 0 pour les relevés).
- **Action 4 faite par toi le 08/12** : la séance du groupe A est bonne (parties 3 et 4 : A, B, C, D, D bis, E avec R8, F, G). Vérifié de mon côté sur TEST : les 20 derniers envois sont « traité », rien en attente, la livraison du dossier est à jour. **Feu vert pour l'action 5 : la production du groupe A.**
- **Déclencheurs de TEST** (les six tâches automatiques : comptes, mails en attente, corbeille…) : ils ne sont posés que pendant les essais, pour ne pas manger le temps de Google de la production. **C'est moi qui les pose au début de chaque séance** (préviens-moi quand tu commences ; ils se retirent seuls au bout de 2 heures) **et qui les retire après**. Retirés le 08/12 au soir. La production, elle, les a déjà depuis le lot 5 : à l'action 5, regarde seulement que l'écran « Déclencheurs » de l'éditeur de production montre bien six lignes.
- **Relevé des huisseries : le bouton « Saisir les 3 cotes » sera retiré** (ta demande du 08/12 : « Conforme » et « Non conforme » suffisent). Fait avec le groupe B, pour ne pas toucher à ce que tu viens d'essayer.
- **Planning** : la version 1.1 est essayée sur ton Sheet TEST (le planning est bon). La **1.2** corrige l'affiche A3 (impression directe en A3 paysage, tâche au-dessus du chantier, chantiers en gras et l'un sous l'autre) : à recoller depuis `chantier-pro-lot14\A-COLLER-PLANNING\` (empreintes **5bd5611b6c** et **ee48db8555**). Reste de ton essai : deux comptes en même temps, téléphone.
- **Lot 16** (séries d'atelier, branche `lot-16`) et **lot 16 C1 + C2** (suivi unique des commandes et fournisseurs, branche `lot-16c`) : construits et testés contre le faux Google, pas encore sur TEST. Ils viendront après le groupe A.

## 1. En bref

**Trois livraisons sont prêtes, à mettre en production l'une après l'autre**, avec un jour d'écart au moins :

| Ordre | Livraison | Dossier (branche) | Serveur / appli | Ce qu'elle contient |
|---|---|---|---|---|
| 1 | **Groupe A** | `chantier-pro-lot14` (`lot-14`) | v11.4 / 10.5 | lots 8d (récapitulatif des notes), 12 (accueil, étoiles, réglage « tous les chantiers »), 13 (« Mes notes », « Garder pour plus tard »), 14 (absences), **15 (relevé des huisseries banche, ajouté le 04/12)** ; et le planning (11.1), qui ne touche pas l'appli |
| 2 | **Groupe B** | `chantier-pro-lot10a2` (`lot-10b`) | v11.5 / 10.6 | le groupe A, plus les lots 10a-1 et 10a-2 (« À commander ») et 10b (le point du vendredi) |
| 3 | **Mail unique** | `chantier-pro-lot5b` (`lot-5b`) | v11.6 / 10.7 | les groupes A et B, plus le mail unique (5b) |

Pour chacune : **un envoi sur TEST, une séance d'essais, une mise en production.** Ce qui arrive éteint, tu l'allumes plus tard d'un réglage : tous les chantiers ouverts, les absences par la direction, le mail unique.

## 2. Tes actions, dans l'ordre

| # | Quoi | Où | Temps |
|---|---|---|---|
| 1 | **Fusionner le lot 8** avec le lien que je t'ai donné, si ce n'est pas fait. Après : « À propos » affiche **10.1** | navigateur | 5 min |
| 2 | **Groupe A sur TEST** : PowerShell dans `chantier-pro-lot14`, `node outils\envoyer-test.js --avec-porte`. Attends `✅ Envoi réussi`, version **v11.4**, empreinte **27700e00a0** (elle a changé le 04/12 au soir, avec la saisie rapide du relevé : celle-ci est la bonne). Dis-moi « envoi fait » | PC | 5 min |
| 3 | Moi : installation des lots 8d, 12 et 14 sur TEST, essais automatiques (**3 mails d'essai** pour toi, plus **2 mails pour le relevé d'huisseries** — et une alerte si Google ne sait pas faire le PDF de 75 photos), copie d'essai en 10.5. Je te dis « à toi » | — | 10 min |
| 4 | **La séance du groupe A** : `docs/essais-groupes.md` (branche `lot-14`), parties 3 et 4, dont le bloc **D bis** (le relevé des huisseries, 10 minutes, avec **3 vraies photos** : le télémètre doit rester lisible sur le PDF). Avec des gants pour l'accueil et les brouillons, Outlook pour les boutons du mail d'absence. Dis-moi « essais faits », avec une capture d'Outlook et une du PDF du relevé | téléphone, puis PC | 55 min |
| 5 | **Groupe A en production** : partie « Production » de `docs/essais-groupes.md`. Un envoi sans la porte (empreinte **e6d3d85120**), un collage, trois fonctions (`installerLot8dProduction`, `installerLot12Production`, `installerLot14Production`), un nouveau déploiement « Groupe A — production ». Tu me donnes l'adresse, je te donne le lien de fusion | éditeur Apps Script | 20 min |
| 6 | Le programme du PC pour le récapitulatif des notes : étape C de `docs/lot8d-procedure.md` | PC | 5 min |
| 7 | **Groupe B**, un jour après au moins : `docs/essais-groupe-b.md` (dossier `chantier-pro-lot10a2`). Envoi sur TEST avec la porte (empreinte **9b088ecb52**), séance, production (empreinte **6b9773e115** ; `installerLot10Production`, `demarrerPointDuVendredi`) | PC, téléphone | 40 min |
| 8 | **Mail unique**, un jour après au moins : `docs/lot5b-procedure.md` (dossier `chantier-pro-lot5b`). Ses cinq essais se font dans l'éditeur de TEST, avec tes deux adresses. Envoi avec la porte (empreinte **5fc6553805**), puis production sans la porte (empreinte **c3ae1d3002**). Il arrive éteint | PC | 30 min |
| 9 | **Planning (11.1)** : quand tu as 30 minutes, l'étape 0 de `docs/lot11-procedure.md` (branche `lot-14`) : les essais que seul Google peut trancher, sur un Sheet d'essai | PC | 30 min |

**Quand tu le décides, après la production** (5 minutes chacun) :
- **Absences par la direction** : dans le Sheet de production, onglet *Réglages*, ligne « Adresses de la direction », écris les vraies adresses en colonne B (1 à 3, séparées par une virgule). Préviens la direction et les gars avant (`docs/lot14-procedure.md`, étape E). Tant que la case est vide, les demandes partent comme aujourd'hui, et tu reçois une alerte les jours où une absence arrive.
- **Tous les chantiers ouverts à tous les comptes** : la case de la ligne « Tous les comptes ouvrent tous les chantiers », même onglet.
- **Le mail unique** : la propriété `MAIL_UNIQUE` (`docs/lot5b-procedure.md`, étape D), après ses essais.

**Archivage des anciens déploiements** : « Lot 5 — production » le **26/11** ; ensuite, chaque fois **une semaine après** la fusion qui l'a remplacé. Les liens des mails d'absence valent 7 jours.

## 2 bis. Le relevé des huisseries banche (lot 15, ta demande du 04/12)

Dans **Réception support**, un cinquième bouton **« Huisseries banche (relevé des cotes) »** : jusqu'à 25 huisseries sur la même fiche, le tableau récapitulatif puis les photos dans le PDF.

**Saisie rapide (ta demande du 04/12 au soir)** : pour la largeur et pour la hauteur, deux gros boutons **Conforme / Non conforme**. « Conforme » : un appui, aucune cote. « Non conforme » : la cote relevée est **obligatoire**, tapée dans la case de sa position (Haut / Milieu / Pied). Le PDF écrit « Conforme » à la place des cotes non tapées (aucune cote inventée). La saisie des trois cotes reste, par le bouton « Saisir les 3 cotes (l'appli calcule) ». La huisserie suivante propose le repère d'après (B101 → B102). **Une seule hauteur** : sous traverse, depuis le trait de niveau. Mode d'emploi et essais : `docs/lot15-procedure.md` (branche `lot-14`). **Rien à installer, aucun envoi de plus.**

**Deux règles confirmées par toi le 04/12** : la plage proposée **« théorique → théorique + 4 mm »** ; **l'aplomb n'est pas exigé pour dire « conforme »** (« Pas bon », lui, rend non conforme).

**À savoir** : en saisie rapide, c'est celui qui mesure qui juge ; l'appli ne peut pas vérifier un « Conforme » donné sans cote.

## 3. Tes réponses du 20/11 : ce qui est fait

| Ta réponse | Ce que j'ai fait |
|---|---|
| Adresses de la direction réglables dans le Sheet, 1 à 3, pas dans le code ; case vide = la demande part comme aujourd'hui, avec une alerte | Ligne « Adresses de la direction » de l'onglet *Réglages*, posée par `installerLot14Production` **case vide**. La colonne C dit ce que l'appli a compris. Une alerte par jour au plus, sans aucun détail de la demande |
| Sur TEST : mon adresse | L'installation de TEST met ton adresse, celle des alertes. **Si c'est celle du compte Google de Loué lui-même**, je te le dirai : il faudra ajouter ton Outlook dans la case, sinon la corbeille ne serait pas essayée |
| Lien 7 jours, une seule réponse ; PDF pas rangé dans Drive, motif pas dans le Sheet | inchangé |
| Congés, École, Formation, plus RTT et Récupération ; le reste « Absent » | Fait (page, appli, planning). **J'ai ajouté une règle, dis-moi si elle te va** : une demande dont le motif ne dit rien et dont les heures sont prises sur le « repos compensateur » s'affiche « Récupération » (comme « congés payés » → « Congés »). Un motif de santé donne toujours « Absent », quoi qu'il soit coché |
| Le mail de la direction à la corbeille de Gmail | Fait. Le programme jette **exactement le message qu'il vient d'envoyer** (Gmail le lui rend à l'envoi) : jamais un mail reçu ni un autre mail. Si la direction est l'adresse du compte lui-même, le mail est gardé (le jeter le supprimerait de sa boîte). Google vide la corbeille au bout de 30 jours |
| Regroupement : groupe A, puis B, puis mail unique | Les trois livraisons sont refaites dans cet ordre, chacune contient la précédente |
| Le reste (8d, 12, 13 et le planning) : OK | — |

## 4. Ce que les relectures indépendantes ont trouvé (un tour chacune)

- **Lots 11.1 et 14, première version** : rien de bloquant ; cinq points importants corrigés. Une date d'un seul jour aurait été illisible. Un mail à la direction pouvait partir deux fois. Une absence pouvait s'inscrire sur la ligne d'un autre gars. « 901 R+1 » était coupé en deux.
- **Changements du 20/11** (tes réponses) : rien de bloquant ; cinq points importants corrigés :
  - la première façon de retrouver le mail à jeter (une recherche dans Gmail) pouvait jeter **une réponse de la direction** : remplacée par le message rendu à l'envoi ;
  - un mail pouvait rester dans « Messages envoyés » sans que personne ne le sache ;
  - une panne durable de Gmail ne te prévenait jamais ;
  - des motifs de santé (« Accidenté du travail », « Hospitalisé ») pouvaient donner « Congés » ;
  - l'essai sur TEST risquait de ne pas essayer la corbeille.
- Les relectures d'avant (8d, 12, 13, mail unique) : corrigées la semaine dernière.
- **Lot 15 (04/12)** : un point bloquant et sept importants, tous corrigés :
  - un aplomb « Bon » **sans aucune cote** donnait « Conforme » : il faut maintenant les trois largeurs et le mini + le maxi ;
  - un avis corrigé à la main restait après un changement de cote : il est retiré, et l'appli le dit ;
  - une panne de Drive pouvait faire partir le PDF sans ses photos à tort ; un traitement coupé par Google pouvait doubler le PDF et le mail ; des photos gardées à part pouvaient ne laisser aucune trace : le serveur note maintenant ses étapes dans l'onglet *Envois*.

## 5. À savoir

- **Le compteur de mails de Google** a baissé de 4 pour 2 mails pendant les essais du lot 8 : pas encore expliqué. À mesurer à part avant d'allumer le mail unique (son essai E4 le fait).
- **Une adresse de direction mal tapée mais bien formée** fait partir le mail sans erreur : vérifie-les bien en les écrivant.
- **Jamais vérifié, pour tous ces lots** : un vrai téléphone, le vrai Google, Outlook (les boutons du mail d'absence), une vraie impression A3.
- **Relevé des huisseries** : jamais mesuré chez Google, le PDF de 75 photos (temps, poids, coupure des pages) ; je le mesure sur la copie TEST juste après ton envoi. Si Google n'y arrive pas, le relevé part sans ses photos, gardées dans un dossier à côté du PDF, et tu reçois une alerte. À vérifier par toi : l'écran du télémètre lisible sur les photos (elles sont réduites à 640 points).

## 6. Ce qui reste d'avant (rien n'est urgent)

- **Lot 4e** (images du carnet un peu plus compressées) : copie le PDF d'un plan chargé dans un dossier à part, donne-moi son chemin et dis « essai qualité » ; je le dépose deux fois sur la copie TEST, tu compares au zoom maximum sur le téléphone (`docs/lot4e-procedure.md`, branche `lot-4e`).
- **Essais sur la copie TEST avant de cocher en production** : « Mails envoyés de plus de 3 mois » et « Anciens indices du carnet » (onglet *Purges*).
- **iPhone** : `docs/essais-iphone.md`, 12 essais, avant la remise de l'appli aux poseurs.
- Les 3 PDF « COMPTE RENDU CHANTIER TEST AUTO » et les mails d'essai du lot 8 dans le compte de TEST : à supprimer quand tu veux.
- Au prochain bordereau des plans BAL (n° 108) : refaire le choix 6 du menu de `appli-pc` et ajouter 108 → 108 à sa table.
- `listerPartagesPlans` en production (lecture seule), puis le ménage des partages dans Drive.
- Lot 2 : `demarrerTransition` n'a pas été lancé en production.
- Copie TEST : supprimer les quatre onglets « … (ancienne version …) » ; CHANTIER TEST AUTO est resté à « Terminé ».
- **Planning, avant de commencer** : un numéro pour chaque chantier en cours (colonne E de l'onglet *Chantiers*) ; la note d'information aux salariés, avec la direction ; quel compte Google ouvre le Sheet au bureau ; qui lit la boîte du compte de Loué. L'atelier (lot 11.3) et la feuille d'heures ne sont pas construits.
- Les branches `lot-8d`, `lot-12`, `lot-13`, `lot-11`, `lot-10a1` et `lot-10a2` ne servent plus à livrer : elles sont toutes contenues dans les trois livraisons. Je ne les supprime pas.

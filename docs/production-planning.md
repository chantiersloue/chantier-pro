# Le planning en production, puis le serveur et l'appli — procédure courte

> Pour Franck, écrite le 14/12/2026, mise à jour le soir même. Versions : **Planning Loué 1.16** (le 15/12 : la liste des chantiers de la ligne « ➕ » porte les numéros ; « Qté ✎ » se tape dans la grille ; « Heures ✎ » ne touche plus la fiche), puis directement **serveur v11.13** et **appli 10.13** (la réorganisation de l'appli), en **une seule** mise en production.
> Elle remplace, pour cette mise en production, l'ordre de `docs/production-atelier.md` (qui reste la référence détaillée).
> Ce document est dans GitHub (dépôt public) : il ne contient aucun vrai nom ni identifiant. Les vraies données sont dans `_prive\jour1-atelier\` du dossier principal.

> **Planning 1.35 (21/12)** (elle contient la 1.34) : suis **`docs/essais-1-35.md`**. Empreintes : publication `56098fd303`, puis planning `272258c038`. Le plateau (le véhicule dont le nom contient « PLATEAU ») est en gras rouge dans les semaines, le PDF publié et l'affiche A3. Après le recollage : « Vérifier l'atelier » pose la règle de couleur sur toutes les semaines. Retour vers la 1.34 : recoller ses deux programmes, sans menu.
>
> **Planning 1.34 (21/12)** (elle contient la 1.33) : suis **`docs/essais-1-34.md`**. Empreintes : publication `5b812ac05b`, puis planning `2edd501bee`. Les gars de la pose sont rangés par véhicule, le chef d'équipe en tête (SALARIÉS, colonne H) ; une semaine publiée n'est pas rangée. Retour vers la 1.33 : recoller publication `5fdbcd19b1` puis planning `a607613937`.
>
> **Planning 1.33 (21/12)** (elle contient la 1.32) : suis **`docs/essais-1-33.md`**. Empreintes : publication `5fdbcd19b1`, puis planning `a607613937`. « Vérifier l'atelier » pose une ligne sur deux sur fond gris très clair dans COMMANDES (commandes reçues), CDE REÇUES et FOURNISSEURS. Retour vers la 1.32 : recoller publication `74781462ae` puis planning `62a1f89c16`.
>
> **Planning 1.32 (18/12)** (elle contient la 1.31) : suis **`docs/essais-1-32.md`**. Empreintes : publication `74781462ae`, puis planning `62a1f89c16`. Lance « Vérifier l'atelier » avant de noter une série faite (il pose la colonne AI de SÉRIES et le réglage de la ligne 12) ; ajoute le type « Vantaux GT » à la liste des types s'il manque. Retour vers la 1.31 : recoller publication `3faaefad19` puis planning `21c52ad568`, sans menu.
>
> **Planning 1.31 (18/12)** (elle contient la 1.30) : suis **`docs/essais-1-31.md`**. Empreintes : publication `3faaefad19`, puis planning `21c52ad568`. Lance « Vérifier l'atelier » quand personne ne tape dans SÉRIES (il trie SÉRIES et COMMANDES). Retour vers la 1.30 : recoller publication `4758ecd26d` puis planning `ea4c42c92b`, sans menu.
>
> **Planning 1.30 (18/12)** (elle contient la 1.29) : suis **`docs/essais-1-30.md`**. Empreintes : publication `4758ecd26d`, puis planning `ea4c42c92b`. Retour vers la 1.29 : recoller publication `488ab464ba` puis planning `bf950968d8`, sans menu.
>
> **Planning 1.29 (18/12)** (elle contient la 1.28) : voir **`docs/essais-1-29.md`**. Empreintes : publication `488ab464ba`, puis planning `bf950968d8`. Retour vers la 1.28 : recoller publication `8e857524ff` puis planning `edb4ac4a43`, sans menu.

> **Planning 1.28 (17/12)** (elle contient la 1.27) : suis **`docs/essais-1-28.md`** (recollage, essais sur le vrai planning, retour arrière). Empreintes : publication `8e857524ff`, puis planning `edb4ac4a43`. **Retour arrière : le menu « Remettre À COMMANDER comme avant » D'ABORD, la 1.26 ensuite** (publication `55809f518e`, planning `597961c47f`).

> **Planning 1.27 (17/12)** (elle contient la 1.26 : si tu n'as pas encore recollé la 1.26, passe directement à celle-ci, avec les essais de `docs/essais-1-26.md`) : sur ton vrai planning, **termine ou vide la ligne « ➕ »** de PRÉVISION ATELIER, puis recolle la **publication** d'abord (`A-COLLER-PLANNING\2-Programme-de-publication.gs`, empreinte `f2f5628525`), Ctrl+S ; puis, tout de suite après, le **planning** (`1-Programme-du-planning.gs`, empreinte `06a61e8e0d`), Ctrl+S ; F5 ; « À propos » = **Planning Loué 1.27**. Lance **`verifierPublication`**, puis le menu **Vérifier l'atelier** : il range COMMANDES, pose la couleur de « N° BL » et descend les séries faites. **Retour à la 1.26** : recolle ses deux fichiers (`55809f518e` et `597961c47f`, dans l'historique GitHub) ; l'orange de « N° BL » reste, sans effet.

> **Planning 1.26 (17/12)** : suis **`docs/essais-1-26.md`** (recollage, essais sur le vrai planning, retour arrière). Empreintes : publication `55809f518e`, puis planning `597961c47f`. **Retour arrière : le menu « Remettre la liste des bons prêts en formule » D'ABORD, la 1.25 ensuite** (publication `0c1aa26ac8`, planning `c3bd380297`).

> **Planning 1.25 (17/12)** (elle contient la 1.24 : si tu n'as pas encore recollé la 1.24, passe directement à celle-ci) : sur ton vrai planning, **termine ou vide la ligne « ➕ »**, puis recolle la **publication** d'abord (`A-COLLER-PLANNING\2-Programme-de-publication.gs`, empreinte `0c1aa26ac8`), Ctrl+S ; puis, tout de suite après, le **planning** (`1-Programme-du-planning.gs`, empreinte `c3bd380297`), Ctrl+S ; F5 ; « À propos » = **Planning Loué 1.25**. Lance **`verifierPublication`**, puis le menu **Vérifier l'atelier** : il remontre « Besoin » dans COMMANDES et affiche les désignations dans SÉRIES. Élargis la colonne « Type » de SÉRIES si le texte est coupé : ta largeur reste. Retour arrière : recolle les deux fichiers de la version d'avant (1.24 : `fe468e1106` et `30d9ff0016` ; 1.23 : `3e162f12f1` et `426b5e6c0a` ; dans l'historique GitHub). Tes données restent ; les désignations déjà affichées dans « Type » aussi, mais elles ne suivent plus les changements.

> **Planning 1.24 (16/12)** : sur ton vrai planning, **termine ou vide la ligne « ➕ »**, puis recolle la **publication** d'abord (`A-COLLER-PLANNING\2-Programme-de-publication.gs`, empreinte `fe468e1106`), Ctrl+S ; puis, tout de suite après, le **planning** (`1-Programme-du-planning.gs`, empreinte `30d9ff0016`), Ctrl+S ; F5 ; « À propos » = **Planning Loué 1.24**. Lance **`verifierPublication`** (il signe sa version), puis le menu **Vérifier l'atelier**. Règle ensuite tes largeurs : elles restent. Recolle bien les **deux** programmes à la suite : une publication restée en 1.23 pourrait encore changer la largeur d'un jour élargi. Retour arrière : recolle les deux fichiers 1.23 (`3e162f12f1` et `426b5e6c0a`, dans l'historique GitHub), puis « Vérifier l'atelier » (la 1.23 remettra ses largeurs).

> **Planning 1.23 (16/12)** : recolle la **publication** d'abord (`A-COLLER-PLANNING\2-Programme-de-publication.gs`, empreinte `3e162f12f1`), Ctrl+S ; puis, tout de suite après, le **planning** (`1-Programme-du-planning.gs`, empreinte `426b5e6c0a`), Ctrl+S ; F5 ; « À propos » = **Planning Loué 1.23**. Lance **`verifierPublication`** (il signe sa version), puis le menu **Vérifier l'atelier** : c'est lui qui règle la hauteur des titres. Retour arrière : recolle les deux fichiers 1.22 (`462eb9ba79` et `04a7e9a91f`, dans l'historique GitHub), puis « Vérifier l'atelier ».

> **Planning 1.22 (16/12)** : recolle la **publication** d'abord (`A-COLLER-PLANNING\2-Programme-de-publication.gs`, empreinte `462eb9ba79`), Ctrl+S ; puis, tout de suite après, le **planning** (`1-Programme-du-planning.gs`, empreinte `04a7e9a91f`), Ctrl+S ; F5 ; « À propos » = **Planning Loué 1.22**. Lance **`verifierPublication`** (il signe sa version ; le journal ne doit plus montrer « file de gauche »), puis le menu **Vérifier l'atelier** : les lignes de titre apparaissent et les hauteurs sont réglées. Retour arrière : recolle les deux fichiers 1.21 (`4bbfd92171` et `95ed6a7fba`, dans l'historique GitHub), puis « Vérifier l'atelier » ; quelques lignes peuvent rester plus fines, sans autre effet.

> **Planning 1.21 (16/12)** : recolle la **publication** d'abord (`A-COLLER-PLANNING\2-Programme-de-publication.gs`, empreinte `4bbfd92171`), Ctrl+S ; puis le **planning** (`1-Programme-du-planning.gs`, empreinte `95ed6a7fba`), Ctrl+S ; F5 ; « À propos » = **Planning Loué 1.21**. Lance **`verifierPublication`** : la ligne « Conducteurs » doit être ✅. Coche **N2** de *LISTES* (« Mettre à jour maintenant »), attends 10 minutes au plus et lis N1. Puis menu **Vérifier l'atelier** : la colonne Cdt se remplit. Retour arrière : recolle les deux fichiers de la 1.20 (empreintes `9bb320ac4f` et `c8cfd578c2`).
>
> **Avant de publier la semaine : la colonne E « N° » du Sheet de l'appli.** Le serveur en a besoin : sans elle, publier une semaine n'ajoute aucun chantier à « Mes chantiers » des gars. Dans l'onglet *Chantiers*, en **E2**, colle `=IFERROR(REGEXEXTRACT(A2;"^([0-9]{3,4})\s*-");"")`, puis recopie E2 jusqu'à la dernière ligne. À chaque nouveau chantier, recopie la case du dessus.

> **Planning 1.20 (16/12)** : recolle la **publication** d'abord (`A-COLLER-PLANNING\2-Programme-de-publication.gs`, empreinte `9bb320ac4f`), Ctrl+S ; puis le **planning** (`1-Programme-du-planning.gs`, empreinte `c8cfd578c2`), Ctrl+S ; F5 ; « À propos » = **Planning Loué 1.20**. Dans le projet de publication, lance **`verifierPublication`** et lis la ligne **« Conducteurs (LISTES, colonne P) »** : ✅ = la colonne P est remplie ; ❌ = la raison est écrite. Puis menu **Vérifier l'atelier**. Retour arrière : les deux fichiers 1.19 (`0ba33e3be6` et `bca0780668`, dans l'historique GitHub).

> **Planning 1.19 (15/12)** : sur ton vrai planning, **termine ou vide la ligne « ➕ »**, puis recolle la **publication** d'abord (`A-COLLER-PLANNING\2-Programme-de-publication.gs`, empreinte `0ba33e3be6`), Ctrl+S ; puis le **planning** (`1-Programme-du-planning.gs`, empreinte `bca0780668`), Ctrl+S ; F5 ; « À propos » = **Planning Loué 1.19** ; menu **Vérifier l'atelier** ; puis menu **Calendrier des absences (créer ou compléter)**. Essais : `docs/essais-1-19.md`. Retour arrière : recolle les deux fichiers 1.18 (`fe7c49679e` et `6465962927`, dans l'historique GitHub) ; l'onglet du calendrier reste, il n'est plus lu (les cases déjà écrites dans les semaines restent).

> **Planning 1.18 (15/12)** : sur ton vrai planning, recolle la **publication** d'abord (`A-COLLER-PLANNING\2-Programme-de-publication.gs`, empreinte `fe7c49679e`), Ctrl+S ; puis le **planning** (`1-Programme-du-planning.gs`, empreinte `6465962927`), Ctrl+S ; F5 ; « À propos » = **Planning Loué 1.18** ; menu **Vérifier l'atelier** (il ajoute la colonne AG à SÉRIES et refait la grille une fois : titre « Cdt ✎ »). **Avant de recoller : termine ou vide la ligne « ➕ »** (la grille refaite repart d’une ligne « ➕ » vide). Retour arrière : les fichiers 1.17 (`81eab3c971`, `a5e98c7718`) ; la colonne AG reste, ignorée.

> **Planning 1.17 (15/12, après la production)** : sur ton vrai planning, recolle la **publication** d'abord (`A-COLLER-PLANNING\2-Programme-de-publication.gs`, empreinte `81eab3c971`), Ctrl+S ; puis le **planning** (`1-Programme-du-planning.gs`, empreinte `a5e98c7718`), Ctrl+S ; F5 ; « À propos » = **Planning Loué 1.17** ; menu **Vérifier l'atelier** (il redessine la grille avec la légende). Le serveur (v11.13) et l'appli (10.13) ne changent pas. Retour arrière : recolle les deux fichiers 1.16 (empreintes `7b22bb64b6` et `8a574fb813`, dans l'historique GitHub) ; les séries prévues restent dans SÉRIES (une 1.16 les signale « n'est pas un numéro », sans rien effacer).

> **Mise à jour du 15/12** : tes étapes 1 à 3 ont été faites en 1.13. Recolle les deux programmes en **1.16** (la publication d'abord, empreinte `7b22bb64b6` ; puis le planning, `8a574fb813`), F5, « À propos » = 1.16, puis menu « Vérifier l'atelier » : il ajoute les colonnes AE « Quantité » et AF « Heures (tapées dans le planning) » à SÉRIES et refait la grille (titre « Qté ✎ »). Tes données restent.

## En deux phrases

Il n'existe pas encore de vrai Sheet du planning : on en **crée un neuf**, « Planning Loué », avec le compte Google de Loué (étapes 1 à 7). Tu peux t'en servir dès l'étape 7, avant même que le serveur suive ; le serveur et l'appli passent ensuite (étape 8), et seulement alors les séries tapées dans la grille reçoivent leur numéro.

**Pourquoi un Sheet neuf**, et pas une copie de « Planning Loué TEST » : la copie emporterait les données d'essai, l'environnement « TEST » et des séries d'essai déjà numérotées ; le Sheet neuf s'installe proprement par les menus, en 10 minutes.

## À préparer avant (10 minutes)

- [ ] Être connecté au **compte Google de Loué** (celui qui possède le Sheet et le serveur de l'appli), dans une fenêtre où aucun autre compte Google n'est ouvert.
- [ ] Le dossier `chantier-pro-lot16` à jour (je te le confirme : planning `8a574fb813`, publication `7b22bb64b6`, serveur `1d87ca792b`).
- [ ] `_prive\ids-drive.txt` ouvert : l'identifiant du **Sheet de l'appli de production** et celui du dossier Drive **« Planning »** de l'appli.
- [ ] Le dossier `_prive\jour1-atelier\` : `temps-par-epaisseur-a-coller.txt`, `fournisseurs-depart.xlsx`, `import-depuis-planning-S50.xlsx`, `anciennes-series.xlsx`.
- [ ] Sur papier : la **liste de tes gars** (pose et atelier) et de tes **véhicules**, et tes heures « vitrage » et « oculus » (celles tapées sur TEST).
- [ ] **Le temps** : environ 2 h 30 en tout, en trois fois si tu veux : étapes 1 à 3 (45 min), étapes 4 à 7 (1 h 15), étape 8 (25 min). Tu peux t'arrêter entre deux étapes.

## Étape 1 — le Sheet et son programme (15 minutes)

- [ ] Drive du compte Loué → **Nouveau → Google Sheets**. Nomme-le exactement **Planning Loué**. **Le nom ne doit pas contenir « TEST »** : c'est lui qui dit au programme qu'il est en production.
- [ ] **Extensions → Apps Script**. Efface tout, colle `A-COLLER-PLANNING\1-Programme-du-planning.gs`. Empreinte en haut : `8a574fb813`. Ctrl+S. Ferme l'onglet de l'éditeur.
- [ ] Recharge le Sheet (F5). Menu **Planning Loué → Installer le planning (une seule fois)**. Autorisations attendues : « **ce** classeur seulement » et « afficher des fenêtres dans Google Sheets » (écran « Google n'a pas validé… » → *Paramètres avancés* → *Accéder à …*). Relance le menu : trois lignes ✅ (LISTES, SALARIÉS, première semaine).
- [ ] Menu **Installer les séries d'atelier (une seule fois)**, puis **Installer les commandes d'atelier (une seule fois)**. Dans RÉGLAGES ATELIER, l'environnement dit **PRODUCTION**.
- [ ] Menu **À propos** : « Planning Loué **1.16** ».
- [ ] **Partager** : toi et le chef d'atelier en **Éditeur**, la direction en **Lecteur** si elle le veut. **Jamais par lien.** Roue dentée du partage : décoche « Les éditeurs peuvent modifier les autorisations et partager ».

**Retour arrière** : mets le Sheet à la corbeille. Rien d'autre n'a bougé.

## Étape 2 — le programme de publication (15 minutes)

C'est lui qui recopie la liste des chantiers de l'appli, publie le PDF des gars, redessine PRÉVISION ATELIER toutes les 10 minutes et envoie le point du lundi.

- [ ] **script.google.com** (compte Loué) → **Nouveau projet**, nommé **Planning Loué — publication**. Efface tout, colle `A-COLLER-PLANNING\2-Programme-de-publication.gs`. Empreinte `7b22bb64b6`. Ctrl+S.
- [ ] ⚙ **Paramètres du projet → Propriétés du script** :

  | Propriété | Valeur |
  |---|---|
  | `PLANNING_ID` | l'identifiant du Sheet « Planning Loué » (dans son adresse, entre `/d/` et `/edit`) |
  | `APPLI_SHEET_ID` | l'identifiant du **Sheet de l'appli de production** (il est seulement lu) |
  | `DOSSIER_PLANNING_ID` | l'identifiant du dossier Drive **« Planning »** de l'appli |

  Ne mets **pas** `BOITE_COMMANDES_ID` ni `BOITE_TRAITES_ID` : la boîte des commandes reste éteinte.
- [ ] Fonction **`installerPublication`** → ▶. Autorisations attendues, et **seulement** celles-là : vos feuilles de calcul, votre Drive, se connecter à un service externe (fabriquer le PDF), envoyer des mails en votre nom (point du lundi, éteint), exécuter quand vous n'êtes pas là. **Une autre : n'accepte pas, dis-le-moi.**
- [ ] Le journal montre les **deux minuteries** ✅ : toutes les 10 minutes (`passagePublication`) et chaque nuit vers 3 h (`passageDeNuit`). Le planning lui-même n'a pas de minuterie.
- [ ] Dans le Sheet, onglet **LISTES** : coche **« Mettre à jour maintenant »** (case N2). Dans les 10 minutes, les colonnes A à D se remplissent avec tes chantiers.

**Retour arrière** : fonction **`arreterPublication`** → ▶ (les minuteries sont retirées).

## Étape 3 — les gars et les véhicules (15 minutes)

- [ ] Onglet **LISTES**, colonnes F et G : tes véhicules et leur couleur.
- [ ] Menu **Ajouter un gars…**, un par un : pose ou atelier. Il se range tout seul.
- [ ] Menu **Vérifier l'atelier**. Il crée PRÉVISION ATELIER et PLACEMENTS À VENIR et range les onglets, puis écrit l'initiale et la couleur de chaque gars d'atelier dans SALARIÉS (colonnes E et F ; menu **Afficher les onglets cachés**). Change-les si deux gars ont la même initiale (« Ba », « Be »), puis relance le menu.
- [ ] Projet de publication : **`verifierPublication`** → ▶. Les lignes doivent être ✅ ou dire « à jour ».

**Retour arrière** : menu **Retirer un gars…** ; une ligne de LISTES s'efface à la main.

## Étape 4 — les réglages de l'atelier (15 minutes)

Tout se tape dans l'onglet **RÉGLAGES ATELIER**, comme sur TEST.

- [ ] Colonnes **R et S** : les temps par épaisseur (`temps-par-epaisseur-a-coller.txt`), puis tes heures sur les lignes « vitrage » et « oculus ».
- [ ] « Fabrication à l’atelier le vendredi : oui ou non » et « Lundi de Pentecôte travaillé : oui ou non ».
- [ ] « Point atelier du lundi (mail à 7 h) » : laisse « non » pour l'instant. Tu le passeras à « oui », avec ton adresse sur la ligne « … adresses qui le reçoivent », quand le planning sera rempli (menu **Point atelier : aperçu** pour le voir avant).
- [ ] Colonnes **U et V** : les types de portes et de vitrage, depuis l'onglet **TYPES À COLLER** de `import-depuis-planning-S50.xlsx` (EI30 et EI60 y sont), sous leur titre. Ctrl+Maj+V (coller en valeurs).
- [ ] Facultatif : dans la liste des types, colonne **F** l'ordre d'affichage, colonne **J** le titre écrit dans la semaine.

**Retour arrière** : Ctrl+Z, ou *Fichier → Historique des versions*.

## Étape 5 — fournisseurs et commandes en cours (25 minutes)

- [ ] `fournisseurs-depart.xlsx`, onglet FOURNISSEURS, les lignes **sans les titres** → onglet **FOURNISSEURS** du planning, case A2, Ctrl+Maj+V. Puis tape tes **délais habituels** (un nombre de semaines, ou « Portes 6, Vitrage 3 »).
- [ ] Menu **Afficher toutes les commandes**. `import-depuis-planning-S50.xlsx`, onglet **COMMANDES EN COURS**, colonnes **A à U**, **sans les titres** → première case libre de la colonne A de **COMMANDES**, Ctrl+Maj+V. Rien dans les colonnes de droite. **Ne colle pas** `commandes-en-cours.xlsx` en plus (doublons).
- [ ] Menu **Vérifier l'atelier**. Compare avec l'onglet **APERÇU 1.9** du même fichier : les alertes se lisent maintenant dans la case « État » (« commandée — ⚠ en retard »…).
- [ ] Coche **Reçu** et note le BL de ce qui est déjà arrivé ; puis menu **Ranger les commandes**.

**Retour arrière** : Ctrl+Z tout de suite, ou *Fichier → Historique des versions*.

## Étape 6 — l'historique (5 minutes, facultatif)

- [ ] *Fichier → Importer* → `anciennes-series.xlsx` → **« Insérer de nouvelles feuilles »**. L'onglet s'appelle ANCIENNES SÉRIES.

**Retour arrière** : supprime l'onglet.

## Étape 7 — la première semaine et les séries en cours (40 minutes) — à partir d'ici, tu te sers du planning

- [ ] Remplis la semaine créée par l'installation (chantiers, véhicules, absences), puis menu **Créer la semaine suivante** autant que tu veux.
- [ ] **Les séries en cours**, depuis la ligne **« ➕ »** en bas de PRÉVISION ATELIER : chantier (dans la liste, ou tapé librement), type, désignation, délai, heures, puis **« ok »** dans la colonne N°. La ligne montre « ⏳ » au lieu du numéro. Ta liste de départ : l'onglet **SÉRIES À PLANIFIER** de `import-depuis-planning-S50.xlsx` (chantier, type, heures ; celles à 8 semaines ou moins d'abord).
- [ ] **Place-les tout de suite** : l'initiale du gars dans ses jours, ou menu **Placer une série…**. Les jours sont gardés ; dans la semaine, la case montre « ⏳… chantier — désignation ».
- [ ] Quand une semaine est prête : coche **Publier pour les gars**. Dans les 10 minutes, le PDF est dans la tuile **Planning** de l'appli.

**Tant que l'étape 8 n'est pas faite** : les séries gardent leur « ⏳ ». Elles se placent, se déplacent et comptent dans la charge ; elles reçoivent leur numéro B0001… à l'étape 8. Si tu veux, garde ton Excel une semaine en parallèle, par prudence.

**Ce qui change pour les gars à la fin de l'étape 7** : rien, tant que tu ne coches pas « Publier » ; ensuite, le PDF de la semaine vient du nouveau planning.

**Retour arrière** : ne coche plus « Publier » ; un PDF publié se retire à la main du dossier Drive « Planning ».

## Étape 7 bis — les essais de la réorganisation sur TEST (50 minutes)

Avant l'étape 8 : `docs/essais-reorganisation.md` (serveur v11.13 sur TEST, puis la copie d'essai en 10.13). Écris-moi « essais faits » et ce qui ne va pas ; je corrige, puis je te reconfirme les empreintes de l'étape 8.

## Étape 8 — le serveur v11.13 et l'appli 10.13 en production (30 minutes)

Une seule mise en production : la **marche 3** de `docs/production-atelier.md` (installations, propriétés, séries d'atelier) faite **directement avec la v11.13**, qui contient aussi la **marche 7** (la réorganisation). On saute la v11.12.

| Fichier (dossier `chantier-pro-lot16`) | Version | Empreinte |
|---|---|---|
| `A-COLLER-DANS-APPS-SCRIPT\Code.gs` (sans outils d'essai) | v11.13 | `864852955f` |
| Pages de l'appli (avec l'adresse du déploiement « Atelier et réorganisation — production ») | 10.13 | `2c10970724` |

- [ ] Remplace `Code.gs` de production par `A-COLLER-DANS-APPS-SCRIPT\Code.gs` (**v11.13**, empreinte `864852955f`). Enregistre.
- [ ] **`installerLot10Production`**, puis **`installerLot16Production`**. Si Google demande une autorisation, envoie-la-moi avant d'accepter.
- [ ] ⚙ Propriétés du script : **`PLANNING_SHEET_ID`** = l'identifiant du Sheet « Planning Loué » (le même que `PLANNING_ID` de l'étape 2). Elle n'existe pas encore : ajoute-la.
- [ ] Facultatif : **`demarrerPointDuVendredi`** (ton mail du vendredi vers 14 h).
- [ ] **`verifierConfig`** : la ligne « Séries d'atelier » dit **PRODUCTION**, aucune ligne ❌.
- [ ] **Déployer → Nouveau déploiement**, « Atelier et réorganisation — production ». Donne-moi l'adresse : je la mets dans l'appli et je te donne le lien de fusion. Tu fusionnes. « À propos » dit **10.13 / v11.13**. **Le serveur d'abord, les pages ensuite** : c'est l'ordre de ce geste (les pages ne partent qu'à ta fusion).
- [ ] Vérifie : l'accueil a la tuile **À commander** ; un chantier n'a plus Bordereau, Quitus, Attestation ni Note de réunion (ils sont dans **Fiches**).
- [ ] Sheet de l'appli, onglet *Réglages* : **coche « Séries d'atelier »**. Dans les 10 minutes (ou tout de suite avec le bouton **Numéroter les séries tapées dans le planning** de la page Séries d'atelier), tes « ⏳ » deviennent B0001, B0002…, dans la grille et dans les semaines.
- [ ] Puis, à ton rythme : la ligne « Chef d'atelier : identifiant du compte… » et la case « Le chef d'atelier reçoit les fiches de fabrication » (marche 6 de `docs/production-atelier.md`).
- [ ] Dans COMMANDES, écris le numéro B dans « Série(s) » des commandes dont la série vient d'être numérotée.

### L'interrupteur « À commander (petit matériel) »

Il arrive **décoché**. Décoché, la tuile « À commander » ouvre directement **Matériaux du chantier** (l'ancien « Signaler ») : les gars peuvent signaler une casse ou un manquant dès l'étape 8. **Coche-le** quand tu veux qu'ils demandent aussi la quincaillerie et les outils (le bloc D du groupe B est bon, et la quantité est maintenant facultative). Pour l'éteindre : décoche.

### Ce qui change pour les gars à la fin de l'étape 8 (à leur dire avant)

- **Tous** : l'accueil change d'ordre ; « Signaler » n'est plus dans le chantier : c'est **À commander → Matériaux du chantier**, sur l'accueil ; leurs signalements d'un chantier sont dans le **Carnet** ; Bordereau, Quitus, Attestation et Note de réunion sont dans **Fiches** ; le bordereau ne demande plus que le minimum (pour les clés : « Combien ? » obligatoire, et les numéros si on veut) ; leurs brouillons en cours sont gardés.
- **Case « Urgent »** : pour ce qui bloque vraiment (10 par jour au plus pour toute l'équipe).
- **Poseurs** : la fiche de fabrication reçoit son numéro de série dès l'envoi (« Série B00xx : fiche enregistrée »), et ils retrouvent leurs fiches envoyées. Le temps prévu ne leur est pas montré.
- **Conducteurs** : la tuile **Séries d'atelier** et la tuile **Suivi des demandes** (en dernier).
- **Chef d'atelier** : les fiches de fabrication par mail, une fois sa ligne réglée.
- **Toi** : le récapitulatif « À commander » ne part que si l'interrupteur est coché et qu'il y a des demandes ; le mail du vendredi, si tu l'as démarré.

**Retour arrière de l'étape 8** : décoche « Séries d'atelier » (les fiches repartent comme avant) ; si l'appli elle-même pose problème, je remets les pages d'avant et l'ancienne adresse de déploiement (`commun/config.js`), une fusion, 5 minutes. Le planning continue de marcher seul.

## Étape 9 — l'archivage des anciens déploiements (5 minutes, dans une semaine)

Éditeur Apps Script de production → **Déployer → Gérer les déploiements** → choisis le déploiement → **Archiver**.

- [ ] **« Lot 5c — production »** : dès maintenant, s'il est encore actif (le groupe A l'a remplacé le 09/12).
- [ ] **« Groupe A — production »** : **une semaine après** la fusion de l'étape 8, pas avant. Les liens des mails d'absence restent valables 7 jours, et c'est ton retour arrière le plus rapide pendant cette semaine.
- [ ] Ne touche jamais au déploiement « Atelier — production ».

## Si quelque chose ne va pas

| Ce que tu vois | Ce que tu fais |
|---|---|
| Une autorisation que je n'ai pas annoncée | n'accepte pas, envoie-moi une capture |
| LISTES reste vide après 10 minutes | projet de publication, `verifierPublication`, envoie-moi le journal |
| RÉGLAGES ATELIER dit « TEST » | le nom du Sheet contient « TEST » : renomme-le « Planning Loué », puis menu **Vérifier l'atelier** |
| Une « ⏳ » ne devient pas un numéro après l'étape 8 | bouton **Numéroter…** de la page Séries d'atelier ; sinon lis la colonne « Remarque » de sa ligne dans SÉRIES |
| Le reste | le tableau « Si quelque chose ne va pas » de `docs/production-atelier.md` |

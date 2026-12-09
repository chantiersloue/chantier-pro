# Lot 16 C1 + C2 — Le suivi unique des commandes et l'onglet FOURNISSEURS : procédure de déploiement et d'essai

> **Depuis le 09/12/2026, ce lot se livre avec les lots 16 et 17 en une seule séance : suis `docs/essais-atelier.md`.** Cette page-ci garde l'essai préalable, le détail de l'installation et le tableau des 11 gestes.

> Pour Franck. Tout se passe dans le Sheet « Planning Loué ». **L'appli des poseurs, son serveur et ses mails ne changent pas.**
> **Aucun programme n'envoie quoi que ce soit à un fournisseur.**
> Construit et testé contre le faux Google seulement : **rien n'a encore tourné chez Google**. D'abord le planning TEST, puis le vrai.
> Il faut que le lot 16 A et B (les séries d'atelier) soit déjà installé dans le planning : ce lot s'appuie sur les onglets SÉRIES et RÉGLAGES ATELIER.

## Ce qui change, en clair

- **Cinq onglets de plus** : **COMMANDES** (le suivi : une ligne par commande, toutes familles), **À COMMANDER**, **CDE À RECEVOIR**, **CDE REÇUES** (trois listes par formule, rien à y écrire) et **FOURNISSEURS**.
- Dans **RÉGLAGES ATELIER** : deux cases à cocher par type (« ce type demande une commande de portes / de vitrage »), la liste des **familles** de commandes, et le délai de l'alerte « à envoyer ».
- Dans **SÉRIES** : les deux colonnes « Commande portes » et « Commande vitrage » reçoivent un rappel court écrit par le programme (« ▸ ARC reçu S02 », « ⚠ en retard S46 »). Ce que tu y tapes toi-même n'est jamais effacé.
- À droite de chaque semaine : deux colonnes « Cde portes » et « Cde vitrage ».
- Le mode d'emploi est dans `docs/guide-planning.md`, chapitre « Les commandes ».

## Étape 0 — l'essai préalable (5 minutes, quand tu veux)

Le faux Google de mes tests ne calcule pas les formules : seul Google peut dire s'il accepte les fonctions que j'utilise. Cet essai ne touche à rien.

1. Dans le planning **TEST**, crée un onglet vide, nomme-le `ESSAI`.
2. Tape ces cases (lignes 1 à 3, colonnes A à E), puis les lignes 5 et 6 :

| | A | B | C | D | E |
|---|---|---|---|---|---|
| 1 | B0012 | Portes | commandée | \|B0012\|B0013\| | Type 1 |
| 2 | B0013 | Vitrage | annulée | | Type 2 |
| 3 | B0003 | Portes | à commander | | Type 1 |
| 5 | Type 1 | ☑ | | | |
| 6 | Type 2 | ☐ | | | |

   Pour B5 et B6 : sélectionne les deux cases, menu *Insertion → Case à cocher*, puis coche B5 seulement.

3. Colle ces cinq formules :

| Case | Formule | Tu dois voir |
|---|---|---|
| F1 | `=IFNA(CHOOSECOLS(SORT(FILTER(A1:C3;C1:C3<>"annulée");1;TRUE);1;3);"(aucune)")` | deux lignes : « B0003, à commander » puis « B0012, commandée » |
| F5 | `=COUNTIFS(D1:D3;"*\|"&A2&"\|*";C1:C3;"<>annulée")` | le chiffre **1** |
| F7 | `=IFNA(FILTER(A1:A3&" "&B1:B3;A1:A3<>"");"")` | trois lignes : « B0012 Portes », « B0013 Vitrage », « B0003 Portes » |
| F11 | `=IFNA(FILTER(A1:A3;COUNTIFS(D1:D3;"*\|"&A1:A3&"\|*";C1:C3;"<>annulée")=0);"(aucune)")` | une seule ligne : « B0003 » (la seule série qu'aucune commande ne porte) |
| F13 | `=IFNA(FILTER(A1:A3;COUNTIFS(A5:A6;E1:E3;B5:B6;TRUE)>0);"(aucune)")` | deux lignes : « B0012 » et « B0003 » (les séries dont le type a sa case cochée) |

(Dans les formules, le caractère entre les guillemets et les étoiles est la **barre verticale**, AltGr + 6. Ne recopie pas la barre oblique inversée qui peut apparaître devant elle dans ce document.)

4. Dis-moi ce que tu vois. Une case qui affiche `#ERROR!`, `#NAME?` ou `#N/A` : copie-moi son message, je corrige avant la livraison. Puis supprime l'onglet `ESSAI`.

## Étape A — le planning TEST

1. **Recoller les deux programmes** (comme pour le lot 16 B) :
   - `A-COLLER-PLANNING/1-Programme-du-planning.gs` → dans le planning TEST : *Extensions → Apps Script*, tout sélectionner (Ctrl+A), coller, enregistrer (Ctrl+S) ;
   - `A-COLLER-PLANNING/2-Programme-de-publication.gs` → dans le projet de publication de TEST, de la même façon.
2. Recharge le planning (F5). Menu **Planning Loué → À propos** : tu dois lire « Commandes d'atelier 2.0 — Fournisseurs 1.0 ».
3. Menu **Planning Loué → Installer les commandes d'atelier (une seule fois)**.
   - Une question s'affiche : « N série(s) en cours n'ont pas de ligne de commande : les marquer « sans » ? ». Réponds **Oui** : sans cela, toutes les séries déjà en cours sortiraient dans À COMMANDER. Tu effaceras ensuite « sans » (onglet SÉRIES, colonnes « Commande portes » et « Commande vitrage ») sur les quelques séries réellement à commander.
   - « sans » n'est écrit que dans une case **vide**. Une série où tu avais déjà noté quelque chose dans ces colonnes (« cdé le 12/11 ») garde ta note et **reste dans À COMMANDER** : si elle est déjà commandée, remplace ta note par `sans`, ou crée sa ligne dans COMMANDES.
   - Si l'installation s'arrête sur une erreur : relance la même commande, elle reprend ce qui manque (et repose la question). Quand elle est allée au bout, la case X1 de COMMANDES dit « Installé le … ».
   - Le bilan liste ce qui a été créé. Une ligne qui commence par ⚠ : copie-la-moi.
4. **RÉGLAGES ATELIER** : relis les cases « Commande de portes » et « Commande de vitrage » de chaque type (colonnes H et I), et la liste des familles (colonne K). « Portes » et « Vitrage » doivent garder ces deux noms.
5. **FOURNISSEURS** : ouvre le fichier `_prive\analyse-huisseries\FOURNISSEURS-a-coller.xlsx` (sur ton PC ; il n'est pas dans le dépôt). **Relis-le ligne par ligne** : il vient de mails, il peut contenir autre chose que des fournisseurs — supprime ce qui n'a rien à y faire, corrige les familles. Puis copie les lignes (sans la ligne de titres) et colle-les dans l'onglet FOURNISSEURS, case A2, avec **Ctrl+Maj+V** (« valeurs seulement »). N'utilise pas *Fichier → Importer* : il pourrait remplacer l'onglet.

## Étape B — tes essais sur TEST (10 minutes)

**Avant de commencer** : choisis une série en cours pour l'essai (ici « B0012 » ; prends un de tes numéros). Dans l'onglet SÉRIES, **efface « sans »** dans sa case « Commande portes » (l'installation vient de l'y écrire) : sinon elle n'apparaîtra pas dans À COMMANDER, et le rappel « ▸ ARC reçu » ne s'écrira pas dans sa case.

| N° | Tu fais | Tu dois voir |
|---|---|---|
| 1 | Dans COMMANDES, ligne 2, colonne **Série(s)** : tape `b12` (le numéro de ta série d'essai) | « B0012 », le chantier « N° NOM », la famille, le besoin, l'état **à commander** ; l'alerte **à envoyer** si le besoin est dans moins de 4 semaines |
| 2 | Onglet **À COMMANDER** | la ligne dans « BONS PRÊTS, PAS PARTIS » ; la série toujours dans « PORTES À COMMANDER » |
| 3 | Colonne **Commandée le** : tape `a` | la date du jour ; état **commandée** ; la série a quitté « PORTES À COMMANDER » ; la ligne est dans CDE À RECEVOIR |
| 4 | Colonne **Livraison (ARC)** : tape `2` | « 2027-S02 » (l'année est trouvée seule) ; état **ARC reçu** ; l'alerte **après le besoin** si c'est le cas ; dans SÉRIES, « ▸ ARC reçu S02 » |
| 5 | Ligne 3, colonne **Fournisseur** : choisis un fournisseur qui n'a qu'une famille | la famille se remplit seule |
| 6 | Même ligne : chantier `901` (un numéro de ta liste), besoin `50`, un résumé | « 901 NOM », et la semaine 50 avec son année (« 2026-S50 » en décembre 2026) |
| 7 | Même ligne : **Reliquat** = « 5 panneaux » | état **reçue partiellement** |
| 8 | Coche **Reçu** | la date « Reçue le » ; état **reçue** ; la ligne passe dans CDE REÇUES |
| 9 | Décoche **Reçu** (un clic sur cette seule case) | la date s'efface, l'état revient. **Si la date ne s'efface pas, dis-le-moi** (c'est un point que seul Google peut trancher) ; en attendant, efface-la à la main |
| 10 | Menu **Vérifier l'atelier (séries, commandes)** | un résumé des commandes, et la liste de ce qui est à regarder. **Si une ligne dit qu'une liste « n'affiche pas la même liste que le calcul », « N ligne(s) affichée(s), M d'après le calcul » ou « affiche une erreur » : copie-la-moi** (c'est le contrôle des cinq formules). Si elle dit à chaque fois qu'une formule « avait été effacée ou cassée ; elle est remise » alors que tu n'as touché à rien : copie-la-moi aussi |
| 11 | Onglets CDE À RECEVOIR et CDE REÇUES | aucune case `#ERROR!`, `#REF!` ou `#NAME?` |

Une commande d'essai se supprime en vidant ses cases (sélectionne la ligne, touche Suppr) : le programme retire l'état tout seul.

## Étape C — le vrai planning (seulement après ton accord)

1. Les mêmes gestes que l'étape A, dans le vrai planning et le vrai projet de publication.
2. **Les commandes en cours de l'ancien Excel** (celles qui ne sont pas encore reçues) : recopie-les à la main dans COMMANDES, en collant les valeurs (Ctrl+Maj+V), colonne par colonne :

| Dans l'ancien Excel | Dans COMMANDES |
|---|---|
| la date de la commande | Commandée le |
| le fournisseur | Fournisseur |
| le numéro de série | Série(s) (« b12 » suffit ; plusieurs : « b12 b13 ») |
| ce qui est commandé | Résumé |
| le numéro de commande du fournisseur | N° cde fournisseur |
| la date de l'ARC | ARC reçu le |
| le délai ou la semaine de livraison | Livraison (ARC) (« 2 » ou « 2027-S02 ») |
| le numéro de BL | N° BL |

   Les commandes déjà reçues restent dans l'Excel, qui devient une archive : ne les recopie pas.
3. Préviens le chef d'atelier : c'est dans COMMANDES qu'on note désormais une commande, plus dans l'Excel.

## Retour arrière

Rien n'est détruit par ce lot. Pour revenir en arrière : recolle les deux programmes d'avant (planning 1.2, dossier `chantier-pro-lot14`). Les onglets COMMANDES, À COMMANDER, CDE À RECEVOIR, CDE REÇUES et FOURNISSEURS restent, avec leurs données, mais ne sont plus calculés ; tu peux les garder ou les supprimer à la main.

## Si quelque chose ne va pas

| Tu vois | Ce que ça veut dire, quoi faire |
|---|---|
| « Un onglet COMMANDES existe déjà, mais ce n'est pas celui du programme » | un autre onglet porte ce nom : renomme-le (« COMMANDES ancien »), relance l'installation |
| Une liste affiche `#ERROR!` | la formule n'est pas acceptée par Google : copie-moi le message de la case |
| Une liste affiche `#REF!` | quelque chose a été tapé dans la liste, sous la formule : efface-le ; sinon lance **Vérifier l'atelier**, qui remet la formule |
| L'état ou l'alerte ne bougent plus | la ligne de titres de COMMANDES a été modifiée : un message en bas à droite, et **Vérifier l'atelier**, disent quelle case et quel titre remettre (les 23 titres sont aussi dans le guide) |
| Des lignes ont disparu de COMMANDES | elles sont masquées (reçues ou annulées depuis 15 jours) : menu **Afficher toutes les commandes** |
| « semaine à vérifier » | la semaine tapée est impossible (« 53 » une année sans semaine 53) ou trop loin de la date de commande : écris-la en entier, « 2027-S02 » |

---

# Lot 16 C3 — La boîte des commandes : mise en place et essai

> Pour Franck. À faire **quand un premier skill est prêt à déposer un vrai fichier** (pas avant : tant que la boîte n'est pas allumée, rien ne tourne et rien ne manque).
> Construit et testé contre le faux Google et dans de faux dossiers : **rien n'a encore tourné chez Google ni sur ton PC**. D'abord TEST, puis le vrai planning, avec ton accord.
> Le contrat (ce que les skills déposent) est dans `docs/contrat-commandes.md`. Aucun mail n'est envoyé, rien ne part chez un fournisseur.

## Ce que c'est, en clair

- Un skill écrit un petit fichier à côté du bon de commande ou de l'ARC, dans le dossier du chantier (`04 - COMMANDE FOURNISSEUR`).
- **Le programme du PC** (celui qui recopie déjà les fiches toutes les heures) contrôle ce fichier et le recopie dans un dossier du Drive : la **boîte**.
- **Le programme de publication du planning** (toutes les 10 minutes) lit la boîte, écrit la ligne dans COMMANDES, range le fichier dans le dossier « traités », et écrit le résultat.
- Au passage suivant, le programme du PC recopie ce résultat dans `CHANTIERPRO - A VOIR.txt` (section « Inscrit au suivi des commandes ces sept derniers jours », et un point pour chaque refus).
- **Deux interrupteurs, tous deux éteints au départ** : le dossier `_BOITE COMMANDES` (tant qu'il n'existe pas, le programme du PC ne fait rien de plus qu'avant) et les deux propriétés du script (tant qu'elles sont vides, le programme de publication ne lit rien).

## Avant de commencer

- Le lot 16 C1 + C2 est installé sur ce planning (l'onglet COMMANDES existe) et le programme de publication est celui de cette livraison (`A-COLLER-PLANNING/2-Programme-de-publication.gs`, qui contient la boîte).
- Dans RÉGLAGES ATELIER, la case « Environnement » dit bien **TEST** sur le planning TEST (et **PRODUCTION** sur le vrai) : le programme s'en sert pour ne pas mélanger les deux.

## Étape 1 — créer les deux dossiers (Drive de TEST)

| # | Ce que tu fais | Ce que tu dois voir |
|---|---|---|
| 1 | Dans Google Drive, ouvre le dossier racine de l'appli de TEST (« CHANTIERPRO-TEST »). **Nouveau → Nouveau dossier**, nom exact : `_BOITE COMMANDES` (avec le tiret bas au début) | le dossier, à côté des dossiers de chantier de TEST ; le tiret bas dit à l'appli que ce n'est pas un chantier |
| 2 | Ouvre `_BOITE COMMANDES`, et crée dedans un dossier `traités` | un dossier dans l'autre |
| 3 | Ouvre chacun des deux dossiers et recopie son **identifiant** : c'est la fin de l'adresse, après `/folders/` | deux suites de lettres et de chiffres. Ne les écris jamais dans le dépôt : note-les dans `_prive/ids-test.txt` |

## Étape 2 — allumer le programme de publication (planning TEST)

| # | Ce que tu fais | Ce que tu dois voir |
|---|---|---|
| 1 | script.google.com → le projet du **programme de publication de TEST** → roue dentée **Paramètres du projet** → **Propriétés du script** → **Modifier les propriétés du script** → **Ajouter une propriété** | — |
| 2 | Propriété `BOITE_COMMANDES_ID` : l'identifiant de `_BOITE COMMANDES`. Propriété `BOITE_TRAITES_ID` : l'identifiant de `traités`. **Enregistrer** | les deux lignes dans la liste |
| 3 | Dans l'éditeur, choisis la fonction **verifierPublication** → **Exécuter**, puis regarde le journal | « ✅ Boîte des commandes : « _BOITE COMMANDES », fichiers traités rangés dans « traités » » et « planning de TEST » |

La boîte ne demande aucune autorisation nouvelle : le programme de publication a déjà le droit de lire et d'écrire dans ton Drive (il y dépose les PDF du planning).

## Étape 3 — le programme du PC

Le programme du PC écrit dans le Drive comme il le fait déjà pour le carnet : par le dossier de **Google Drive pour ordinateur**, sans clé ni mot de passe. Il lui faut seulement savoir **de quel planning il attend le résultat** :

- dans le fichier de réglages que tu utilises pour tes essais sur TEST, ajoute la ligne `"environnement": "TEST",` ;
- dans le fichier de réglages de la production, n'ajoute rien : sans cette ligne, c'est « PRODUCTION ».

Un résultat qui viendrait de l'autre planning est refusé, et « A VOIR » le dit : rien n'est alors déposé dans cette boîte.

## Étape 4 — l'essai avec un faux fichier (15 minutes, sur TEST)

Prends un dossier de chantier d'essai **suivi par l'appli de TEST** (celui de tes essais du carnet), dont le nom commence par son numéro. Ci-dessous ce numéro est écrit `901` : mets le tien.

| # | Ce que tu fais | Ce que tu dois voir |
|---|---|---|
| 1 | Dans ce dossier, sous `04 - COMMANDE FOURNISSEUR`, crée avec le Bloc-notes le fichier `CHANTIERPRO - commande ESSAI-1.json` ; colle dedans l'exemple « commande » de `docs/contrat-commandes.md`, avec `"ref": "ESSAI-1"` et `"chantier": "901"` | le fichier, à côté de tes bons |
| 2 | Attends **deux minutes**, puis lance le programme du PC (le double-clic habituel) | « ENVOYÉ AU SUIVI DES COMMANDES : Chantier n° 901 … » ; dans le Drive, `_BOITE COMMANDES` contient `901 - CHANTIERPRO - commande ESSAI-1.json` |
| 3 | Attends dix minutes (ou lance **passagePublication** à la main dans l'éditeur) | dans COMMANDES : une ligne de plus, état **« à commander »**, « Réf. » = `901/ESSAI-1` ; dans le Drive : le fichier est passé dans `traités`, et la boîte contient `CHANTIERPRO - retour commandes.json` |
| 4 | Relance le programme du PC, puis ouvre `CHANTIERPRO - A VOIR.txt` | la section « Inscrit au suivi des commandes ces sept derniers jours » montre la commande (« commande ajoutée ligne … ») |
| 5 | Même chose avec `CHANTIERPRO - arc ESSAI-1.json` (l'exemple « arc », `"ref": "ESSAI-1"`, `"chantier": "901"`) | sur la ligne : « ARC reçu le », le n° de commande, la semaine de livraison ; état **« ARC reçu »** |
| 6 | Dans le fichier « arc », change la semaine (`2027-S04`), enregistre, attends deux minutes, relance le programme du PC, attends dix minutes | la semaine écrite ne change **pas** ; alerte **« ARC modifié »** ; la remarque dit « livraison annoncée 2027-S04 » |
| 7 | Crée `CHANTIERPRO - commande ESSAI-2.json` avec un mauvais numéro de chantier (`"chantier": "999"`), relance le programme du PC | rien dans la boîte ; « A VOIR » : « fichier de commande refusé … n'est pas celui du dossier » |
| 8 | Dans COMMANDES, tape quelque chose dans une case de la ligne d'essai, puis refais partir le fichier « commande » avec un autre résumé | ta case n'est pas écrasée ; « A VOIR » dit la différence |
| 9 | Regarde le dossier du chantier | **rien n'y a été modifié, déplacé ni supprimé** |

Dis-moi surtout : le temps entre le dépôt et la ligne ; si le fichier est bien passé dans `traités` ; si un texte qui commence par « = » dans le résumé s'affiche tel quel (sans devenir une formule, et sans apostrophe visible). Ce sont les trois points que le faux Google ne peut pas prouver.

À la fin de l'essai : supprime les lignes d'essai de COMMANDES et les fichiers d'essai du dossier du chantier (c'est toi qui le fais : les programmes ne suppriment rien).

## Étape 5 — le vrai planning (seulement après ton accord)

Les mêmes étapes 1 à 3 avec le Drive et le programme de publication de la **production** (identifiants à noter dans `_prive/ids-drive.txt`), sans la ligne « environnement » dans les réglages du PC. Une boîte par environnement : ne donne jamais au planning TEST les identifiants de la boîte de production.

## Retour arrière (une minute)

- **Programme de publication** : efface la valeur des deux propriétés `BOITE_COMMANDES_ID` et `BOITE_TRAITES_ID` (ou supprime-les) : la boîte est éteinte, la publication continue comme avant.
- **Programme du PC** : renomme le dossier `_BOITE COMMANDES` (par exemple `_BOITE COMMANDES arrêtée`) : le programme du PC ne fait plus rien pour les commandes, et la section disparaît de « A VOIR ».
- Les lignes déjà inscrites dans COMMANDES restent ; les fichiers des skills n'ont jamais été touchés.

## Si quelque chose ne va pas (la boîte)

| Tu vois | Ce que ça veut dire, quoi faire |
|---|---|
| « A VOIR » : « … fichier(s) attendent dans la boîte depuis plus d'un jour » | le programme de publication ne lit pas la boîte : propriétés vides, ou programme arrêté. Lance **verifierPublication** |
| « A VOIR » : « le fichier « retour » de la boîte vient du planning de … » | le PC et le planning ne sont pas du même environnement : vérifie la ligne « environnement » des réglages du PC et les identifiants de la boîte |
| verifierPublication : « cette boîte sert déjà au planning de … » | la boîte a déjà servi à l'autre planning : crée une boîte à part, ou, si c'est voulu, supprime le fichier « retour » de la boîte |
| « A VOIR » : « ce dossier n'est pas un chantier suivi par l'appli » | le fichier est dans un dossier que l'appli ne connaît pas (pas de dossier du même numéro dans le Drive) : rien n'est envoyé |
| « A VOIR » : « PAS inscrit au suivi des commandes … la commande de cet ARC n'a pas été trouvée » | l'ARC ne retrouve pas sa ligne : recopie-le à la main dans COMMANDES (le message est répété sept jours) |
| Le passage de publication dit « boîte : ⚠ … » | une panne de la boîte (dossier supprimé, Drive indisponible) : le planning est publié quand même ; copie-moi le message |

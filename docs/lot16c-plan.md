# Lot 16 C — Les commandes reliées aux séries : plan détaillé et maquette

> Pour Franck. Suite de `docs/lot16-plan.md` (chapitre 4), que tu as validé le 08/12/2026 : « C1, C2, C3, avec un plan détaillé et une maquette avant de construire ».
> **Tout se passe dans le Sheet « Planning Loué »** : seuls les deux programmes du planning changent. **L'appli, son serveur et ses mails ne changent pas.** Rien n'est envoyé à personne, jamais.
> Construit et testé contre le faux Google seulement. Rien sur TEST ni en production sans toi.
> **Version 2 (08/12/2026)** : plan repris après la critique d'un agent séparé (0 point bloquant, 11 importants, 4 mineurs). Ce qui a changé est résumé au chapitre 8.

## 1. Ce que tu verras

Quatre onglets de plus dans le planning. Tu n'écris que dans **un seul** : COMMANDES. Les trois autres sont des listes qui se remplissent toutes seules.

| Onglet | À quoi il sert | Tu y écris ? |
|---|---|---|
| **CDE EN ATTENTE** | ce qu'il reste **à commander** (portes à gauche, vitrages à droite) | non |
| **COMMANDES** | le registre : une ligne par commande passée | **oui** |
| **CDE À RECEVOIR** | les commandes passées, pas encore reçues, **triées par semaine de livraison** | non |
| **CDE REÇUES** | l'archive des commandes reçues | non |

### COMMANDES — le seul onglet où tu écris

Une ligne par commande. Les lignes ne bougent jamais : la plus récente est en bas.

| N° série(s) | Chantier | Objet | Fournisseur | N° de commande | Commandée le | Livraison (ARC) | Reçu | Reçue le | N° BL | Annulée | Remarque | État |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| H-0012 | CHANTIER ESSAI 1 | Portes | FOURNISSEUR A | 4500123 | 30/11/2026 | 2026-S51 | ☑ | 14/12/2026 | BL 778 | ☐ | | reçue |
| H-0015 H-0016 | CHANTIER ESSAI 2 | Portes | FOURNISSEUR A | 4500131 | 07/12/2026 | 2027-S02 | ☐ | | | ☐ | | attendue |
| A-0044 | CHANTIER ESSAI 3 | Vitrage | FOURNISSEUR B | V-2291 | 27/11/2026 | | ☐ | | | ☐ | | **ARC manquant** |
| A-0031 | CHANTIER ESSAI 1 | Vitrage | FOURNISSEUR B | V-2250 | 16/11/2026 | 2026-S49 | ☐ | | | ☐ | | **en retard** |
| | CHANTIER ESSAI 4 | Autre | FOURNISSEUR C | Q-18 | 08/12/2026 | 2026-S52 | ☐ | | | ☐ | quincaillerie | attendue |

Ce que **tu tapes** : le ou les numéros de série (**H12** suffit ; une commande pour plusieurs séries : **H15 H16**), l'objet si le programme ne l'a pas trouvé, le fournisseur, le n° de commande, la semaine de l'ARC (**2** ou **S2** suffit), le n° de BL, et tu coches **Reçu**.

Ce que **le programme fait** tout seul, à la frappe :
- « H12 » devient « H-0012 » ; le **chantier** est toujours celui de la série ; l'**objet** se remplit quand le type de la série ne demande qu'une sorte de commande (Portes ou Vitrage) ;
- « Commandée le » : la date du jour où tu tapes le n° de commande. Elle n'est écrite que si la case est vide : ta correction n'est jamais écrasée ;
- « 2 » devient « 2027-S02 ». L'année est déduite de la date de commande : la semaine la plus proche entre 8 semaines avant et 43 semaines après. Une semaine impossible ou incohérente donne l'état **semaine à vérifier**, en rouge, au lieu d'être devinée ;
- **Reçu** coché : « Reçue le » = aujourd'hui (si la case est vide) et la ligne passe en gris. **La case cochée fait foi.** Si tu la décoches toi-même, la date s'efface ; aucun autre calcul n'efface jamais une date ;
- **Annulée** cochée : la ligne est barrée, et la série redevient « à commander » si elle n'a pas d'autre commande ;
- la colonne **État**, toujours un de ces mots exacts : *commandée*, *attendue*, **ARC manquant** (5 jours du lundi au vendredi après la commande, toujours pas de semaine), **en retard** (le vendredi de la semaine de livraison est passé), *reçue*, *annulée*, **semaine à vérifier**.
- Une commande reçue **en partie** : laisse la ligne telle quelle et ajoute une deuxième ligne pour ce qui est arrivé (ou pour le reliquat).
- Une commande sans série (quincaillerie, outillage) : laisse le n° de série vide, écris le chantier toi-même, objet « Autre ».
- Quinze jours après la réception (ou l'annulation), la ligne est **masquée** (pas supprimée). Menu **Planning Loué → Afficher toutes les commandes** pour les revoir.

### CDE EN ATTENTE — ce qu'il reste à commander (rien à y écrire)

| PORTES À COMMANDER | | | | | | | VITRAGES À COMMANDER | | | | | |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **N°** | **Chantier** | **Type** | **Souhaitée** | **Prévu** | **Remarque** | | **N°** | **Chantier** | **Type** | **Souhaitée** | **Prévu** | **Remarque** |
| H-0017 | CHANTIER ESSAI 5 | Huisseries | 2027-S01 | **Thomas R. : lun. 04/01** | | | A-0046 | CHANTIER ESSAI 5 | Châssis vitrés | 2027-S04 | | |
| H-0018 | CHANTIER ESSAI 2 | Huisseries | 2027-S03 | | | | | | | | | |

Une série est dans la liste quand : elle a un numéro, elle n'est ni « à valider », ni « faite », ni « annulée » ; son type demande cette commande (les règles ci-dessous) ; **aucune ligne de COMMANDES non annulée ne porte son numéro pour cet objet** ; et sa case « Commande portes » (ou « Commande vitrage ») de SÉRIES ne contient pas le mot **sans**. Les plus pressées (semaine souhaitée) sont en haut. **En rouge** : la série est déjà placée dans le planning alors que rien n'est commandé.
- Rien à commander pour cette série (tu as le stock) ? Tape **sans** dans sa case « Commande portes » de SÉRIES. Seul ce mot exact la retire de la liste.

### CDE À RECEVOIR et CDE REÇUES (rien à y écrire)

- **CDE À RECEVOIR** : les commandes ni reçues ni annulées, **triées par semaine de livraison**. C'est ta liste « par date » : le tri est fait par la formule, sans jamais déplacer une ligne du registre.
- **CDE REÇUES** : toutes les commandes reçues, la plus récente en haut. Rien n'est jamais supprimé.
- En haut de chaque onglet : **« Dernier calcul : 08/12/2026 à 7 h 42 »**. Les états « en retard » et « ARC manquant » changent avec les jours : cette ligne te dit de quand ils datent.

### Dans SÉRIES et dans les semaines : un rappel court

| N° | Chantier | Type | … | Commande portes | Commande vitrage |
|---|---|---|---|---|---|
| H-0012 | CHANTIER ESSAI 1 | Huisseries | | reçue | |
| H-0015 | CHANTIER ESSAI 2 | Huisseries | | attendue S02 | |
| H-0018 | CHANTIER ESSAI 2 | Huisseries | | **⚠ attendue S02** | |
| A-0044 | CHANTIER ESSAI 3 | Portes vitrées | | reçue | **⚠ ARC manquant** |
| H-0019 | CHANTIER ESSAI 6 | Huisseries | | sans | |

- Ces deux cases sont un **simple affichage**. Le programme n'y écrit que si la case est vide ou porte un texte qu'il a écrit lui-même. Ce que tu y tapes (« sans », « voir stock ») n'est jamais effacé.
- **⚠ en rouge** : la série est placée dans le planning **avant** la semaine de livraison de sa commande, ou elle est placée alors que la commande est en retard, sans ARC, ou avec une semaine à vérifier.
- Le même rappel apparaît à droite de chaque semaine, dans « Séries de la semaine » (deux colonnes de plus : Cde portes, Cde vitrage).

### Les règles : quel type demande quelle commande

Dans RÉGLAGES ATELIER, deux colonnes de **cases à cocher** à droite de la liste des types :

| Type de série | Préfixe | Abréviation | Commande de portes | Commande de vitrage |
|---|---|---|---|---|
| Huisseries | H | Huiss. | ☑ | ☐ |
| Portes intérieures / blocs-portes | A | Portes | ☑ | ☐ |
| Portes vitrées | A | P. vitr. | ☑ | ☑ |
| Châssis vitrés | A | Châssis | ☐ | ☑ |
| Étagères | A | Étag. | ☐ | ☐ |

C'est ma proposition de départ, posée d'après le nom du type : tu coches et décoches.

## 2. Les choix (deux solutions comparées)

### 2.1 Des lignes qui déménagent, ou un seul registre et des vues ?

| Solution | Pour | Contre |
|---|---|---|
| A. De vrais onglets ; le programme **déplace** la ligne de l'un à l'autre | exactement ton image de départ | déplacer = supprimer une ligne sous le curseur de quelqu'un ; deux programmes et plusieurs personnes dans le même Sheet ; une coupure au milieu donne une ligne en double ou perdue |
| **B. Un registre, COMMANDES, où l'on écrit ; les autres onglets sont des listes par formule** | aucune ligne déplacée ni supprimée, jamais ; même principe que SÉRIES et SÉRIES FAITES, déjà construit et testé | tu n'écris que dans COMMANDES ; les autres onglets se lisent |

**Retenu : B.**

### 2.2 « La fabrication propose les commandes » : une ligne créée par le programme, ou une liste par formule ?

| Solution | Pour | Contre |
|---|---|---|
| A. À la validation, le programme **crée une ligne** dans COMMANDES | un peu moins de frappe | l'appli n'écrit pas dans cet onglet : la ligne n'arriverait qu'au passage suivant ; une ligne supprimée par erreur serait recréée ; une commande pour trois séries ferait trois lignes |
| **B. CDE EN ATTENTE est une formule** (type qui demande une commande + aucune commande dans COMMANDES) | **immédiat** : la série apparaît dès que l'appli l'a validée ; aucun doublon possible ; rien à mémoriser | tu tapes le numéro de série (3 caractères) en plus du n° de commande |

**Retenu : B.** La formule compte **directement** les lignes de COMMANDES : elle ne dépend pas d'une case recopiée par le programme. Et **Vérifier l'atelier** refait le même calcul de son côté et te dit s'il n'affiche pas la même liste (une formule cassée ne passe pas inaperçue).

### 2.3 Le tri par date

Un tri fait par le programme déplace les lignes : c'est le risque écarté au 2.1. **Retenu** : COMMANDES reste dans l'ordre où tu écris ; l'onglet **CDE À RECEVOIR** donne la liste triée par semaine de livraison, par formule. (Ne pose pas de filtre Google sur COMMANDES : il gênerait le masquage des lignes anciennes.)

### 2.4 Qui calcule l'état et le rouge ?

| Solution | Pour | Contre |
|---|---|---|
| A. Des formules dans chaque ligne | immédiat | une formule par ligne que l'on écrase en tapant ; les jours ouvrés s'écrivent différemment selon la langue du Sheet |
| **B. Le programme écrit l'état en mots fixes** ; les couleurs et les listes suivent ces mots | un seul calcul, testé sans Google | « en retard » et « ARC manquant » n'apparaissent qu'au calcul suivant |

**Retenu : B**, avec un calcul qui se **rejoue en entier** sur toutes les lignes, à quatre moments : à chaque frappe dans COMMANDES, SÉRIES (colonne État) ou une case d'atelier ; à **Vérifier l'atelier** ; chaque nuit ; et **à l'ouverture du Sheet, une fois par jour**. Une frappe sautée par Google, un collage, une ligne effacée sont rattrapés de la même façon.

### 2.5 Les jours ouvrés

« 5 jours ouvrés » = 5 jours du lundi au vendredi. Les jours fériés ne sont pas retirés (le planning n'a pas de calendrier des fériés) : l'alerte « ARC manquant » peut arriver un jour trop tôt, jamais trop tard.

## 3. Les règles exactes

- **Série ↔ commande** : par les numéros de la colonne A (une colonne technique à droite les garde sous la forme `|H-0015|H-0016|`) et par l'objet. Plusieurs commandes pour une même série et un même objet : la case de la série montre la plus inquiétante.
- **Texte écrit dans la case de la série** : *semaine à vérifier*, *ARC manquant*, *en retard Sxx*, *commandée*, *attendue Sxx*, *reçue*, avec **⚠** devant quand la série est placée trop tôt.
- **Aucune date n'est effacée par un calcul.** Seul ton décochage de « Reçu » efface « Reçue le ».
- **Une ligne de COMMANDES n'est jamais supprimée ni déplacée par un programme.**
- **Rien n'est bloqué** : un numéro de série inconnu, un objet oublié, un type sans règle sont dits par « Vérifier l'atelier ».
- **Pas installé = rien ne change** : sans l'onglet COMMANDES, aucun de ces calculs ne tourne. Un onglet « COMMANDES » qui existerait déjà avec d'autres titres n'est pas touché : l'installation s'arrête et le dit.
- **L'appli n'écrit pas dans ces onglets.**

## 4. Découpage et endroits touchés

| Lot | Contenu |
|---|---|
| **C1** | COMMANDES (frappe complétée, dates, cases Reçu et Annulée, semaine de l'ARC, états, couleurs), CDE À RECEVOIR, CDE REÇUES, masquage à 15 jours |
| **C2** | les deux colonnes de règles, CDE EN ATTENTE |
| **C3** | le rappel sur la ligne de la série et dans les semaines, le ⚠, les contrôles de « Vérifier l'atelier » |

Livrés ensemble, mis en service par : **Planning Loué → Installer les commandes d'atelier (une seule fois)**.

| Fichier | Changement |
|---|---|
| `planning/Commandes.gs` (nouveau) | les règles (calculs testés sans Google) et les gestes sur le Sheet |
| `planning/Planning.gs` | la frappe dans COMMANDES, l'ouverture, le menu, « Vérifier l'atelier » |
| `planning/Publication.gs` | le passage de nuit |
| `planning/Series.gs` | les deux colonnes de plus dans « Séries de la semaine » |
| `outils/construire-planning.js`, `A-COLLER-PLANNING/` | le nouveau fichier dans les deux programmes |
| `tests/lot16c-commandes.test.js` (nouveau) | tout, contre le faux Google du planning |
| `docs/guide-planning.md`, `docs/lot16-procedure.md`, `CHANGELOG.md`, `DECISIONS.md` | mode d'emploi, procédure |

## 5. Risques et parades

| Risque | Parade |
|---|---|
| Une formule que Google n'accepte pas (le faux Google ne calcule pas les formules) | même repli « ; » → « , » que pour les séries ; formules sans `{ }` ni `QUERY` ; « Vérifier l'atelier » compare ce que l'onglet affiche à son propre calcul et redit la liste en clair ; à regarder en premier dans tes essais |
| Quelqu'un ajoute ou trie une ligne pendant le calcul | les lignes sont relues juste avant d'écrire ; si elles ont bougé, rien n'est écrit et le calcul suivant rattrape |
| Le programme écrase ce que tu as tapé | « Commandée le » et « Reçue le » : écrites seulement si vides ; cases de SÉRIES : seulement si vides ou écrites par lui |
| Une frappe sautée par Google | le calcul complet repasse à la frappe suivante, à l'ouverture, à « Vérifier l'atelier » et chaque nuit |
| Temps de programme (90 minutes par jour sur le compte gratuit) | un calcul de plus dans le passage de nuit (quelques secondes) |
| Données personnelles | aucune : ni opérateur ni temps dans ces onglets. La colonne « Prévu » de CDE EN ATTENTE montre un prénom, comme le planning lui-même |
| Noms de fournisseurs | écrits seulement dans ton Sheet, jamais dans le dépôt (les tests utilisent de faux noms) |

## 6. Tests (contre le faux Google, rien chez Google)

Numéros de série (un, plusieurs, illisible, inconnu) ; chantier et objet complétés ; dates écrites seulement si vides ; case Reçu cochée puis décochée ; semaine de l'ARC (« 2 », « S2 », « 2027-S02 », passage d'année, semaine 53, incohérente) ; chaque état ; 5 jours du lundi au vendredi ; commande annulée ; plusieurs commandes pour une série ; case de la série jamais écrasée ; ⚠ ; masquage à 15 jours ; registre qui bouge pendant le calcul ; ouverture une fois par jour ; pas installé = rien ; onglet COMMANDES étranger ; installation relancée ; texte des formules ; les deux programmes fabriqués.

## 7. Ce que tu devras faire

Recoller les deux programmes du planning, lancer **Installer les commandes d'atelier**, relire les cases des règles, puis 10 minutes d'essais sur le planning TEST (liste dans `docs/lot16-procedure.md`).

## 8. Ce que la critique a fait changer (version 2)

1. CDE EN ATTENTE compte directement les lignes de COMMANDES (elle ne dépend plus d'une case recopiée) ; les cases de SÉRIES ne sont plus qu'un affichage.
2. Une commande peut porter **plusieurs séries**.
3. L'état est en **mots fixes** ; une case à cocher **Annulée** remplace le mot à taper.
4. L'année de la semaine d'ARC est déduite de la date de commande, et une semaine incohérente est **signalée**, pas devinée.
5. Aucune date n'est effacée par un calcul ; les dates ne sont écrites que si la case est vide.
6. Le calcul se rejoue en entier, aussi à l'ouverture du Sheet ; « Dernier calcul » est affiché.
7. Un onglet de plus, **CDE À RECEVOIR**, trié par semaine de livraison (ta demande de tri), et le conseil du filtre Google est retiré.
8. Le ⚠ est visible dans les semaines, pas seulement dans SÉRIES ; il vaut aussi pour une commande en retard ou sans ARC.
9. Les règles par type sont des cases à cocher ; « Vérifier l'atelier » signale un type inconnu.
10. L'installation ne reconnaît COMMANDES qu'à ses titres exacts.
11. Les jours fériés ne sont pas comptés (dit clairement, chapitre 2.5).

**Abandonné** : l'idée d'une colonne « à commander avant le » (date limite calculée d'après la semaine souhaitée et un délai par fournisseur). Elle demande un délai par fournisseur que personne ne tient à jour. À reprendre seulement si tu la demandes.

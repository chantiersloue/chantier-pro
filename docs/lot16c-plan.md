# Lot 16 C — Les commandes reliées aux séries : plan détaillé et maquette

> Pour Franck. Suite de `docs/lot16-plan.md` (chapitre 4), que tu as validé le 08/12/2026 : « C1, C2, C3, avec un plan détaillé et une maquette avant de construire ».
> **Tout se passe dans le Sheet « Planning Loué »** : seuls les deux programmes du planning changent. **L'appli, son serveur et ses mails ne changent pas.** Rien n'est envoyé à personne, jamais.
> Construit et testé contre le faux Google seulement. Rien sur TEST ni en production sans toi.

## 1. Ce que tu verras

Trois onglets de plus dans le planning, et deux colonnes de SÉRIES qui se remplissent toutes seules.

### COMMANDES — le seul onglet où tu écris

Une ligne par commande. Les lignes ne bougent jamais : la plus récente est en bas.

| N° série | Chantier | Objet | Fournisseur | N° de commande | Commandée le | Livraison (ARC) | Reçu | Reçue le | N° BL | Remarque | État |
|---|---|---|---|---|---|---|---|---|---|---|---|
| H-0012 | CHANTIER ESSAI 1 | Portes | FOURNISSEUR A | 4500123 | 30/11/2026 | 2026-S51 | ☑ | 14/12/2026 | BL 778 | | reçue |
| H-0015 | CHANTIER ESSAI 2 | Portes | FOURNISSEUR A | 4500131 | 07/12/2026 | 2027-S02 | ☐ | | | | attendue S02 |
| A-0044 | CHANTIER ESSAI 3 | Vitrage | FOURNISSEUR B | V-2291 | 27/11/2026 | | ☐ | | | | **ARC manquant** |
| A-0031 | CHANTIER ESSAI 1 | Vitrage | FOURNISSEUR B | V-2250 | 16/11/2026 | 2026-S49 | ☐ | | | | **en retard (S49)** |
| | CHANTIER ESSAI 4 | Quincaillerie | FOURNISSEUR C | Q-18 | 08/12/2026 | 2026-S52 | ☐ | | | hors série | attendue S52 |

Ce que **tu tapes** : le numéro de série (**H12** suffit), le fournisseur, le n° de commande, la semaine de l'ARC (**2** ou **S2** suffit), le n° de BL, et tu coches **Reçu**.
Ce que **le programme fait** tout seul, à la frappe :
- « H12 » devient « H-0012 », le chantier se remplit, l'objet aussi quand le type n'en demande qu'un (Portes ou Vitrage) ;
- « Commandée le » : la date du jour où tu tapes le n° de commande (tu peux la corriger) ;
- « 2 » devient « 2027-S02 » : l'année est celle de la commande, ou la suivante si la semaine est déjà passée ;
- **Reçu** coché : « Reçue le » = aujourd'hui, la ligne passe en gris ; décoché : la date s'efface ;
- la colonne **État** : *commandée*, *attendue S02*, **ARC manquant** (5 jours ouvrés après la commande, toujours pas de semaine), **en retard** (la semaine de livraison est passée), *reçue*.
- Une commande sans série (quincaillerie, outillage) : laisse le n° de série vide, tout le reste marche pareil.
- Quinze jours après la réception, la ligne est **masquée** (pas supprimée) : elle se lit dans CDE REÇUES.

### CDE EN ATTENTE — ce qu'il reste à commander (rien à y écrire)

Deux listes côte à côte, remplies par formule dès qu'une série est validée dans l'appli :

| PORTES À COMMANDER | | | | | | VITRAGES À COMMANDER | | | | |
|---|---|---|---|---|---|---|---|---|---|---|
| **N°** | **Chantier** | **Type** | **Souhaitée** | **Prévu** | | **N°** | **Chantier** | **Type** | **Souhaitée** | **Prévu** |
| H-0016 | CHANTIER ESSAI 2 | Huisseries | 2027-S03 | | | A-0046 | CHANTIER ESSAI 5 | Châssis vitrés | 2027-S04 | |
| H-0017 | CHANTIER ESSAI 5 | Huisseries | 2027-S01 | **Thomas R. : lun. 04/01** | | | | | | |

Une série est dans la liste tant que **sa case « Commande portes » (ou « Commande vitrage ») est vide dans SÉRIES**. Elle en sort toute seule dès que tu écris sa commande dans COMMANDES. **En rouge** : la série est déjà placée dans le planning alors que rien n'est commandé.
- Rien à commander pour cette série (tu as le stock) ? Tape **sans** dans sa case « Commande portes » de SÉRIES : elle sort de la liste.

### CDE REÇUES — l'archive (rien à y écrire)

Les commandes reçues depuis plus de 15 jours, par formule. Rien n'est jamais supprimé.

### Dans SÉRIES : l'état des commandes sur la ligne de la série

| N° | Chantier | Type | … | Commande portes | Commande vitrage |
|---|---|---|---|---|---|
| H-0012 | CHANTIER ESSAI 1 | Huisseries | | reçue ✓ | |
| H-0015 | CHANTIER ESSAI 2 | Huisseries | | attendue S02 | |
| H-0018 | CHANTIER ESSAI 2 | Huisseries | | **⚠ attendue S02, série prévue S01** | |
| A-0044 | CHANTIER ESSAI 3 | Portes vitrées | | reçue ✓ | commandée (ARC ?) |
| H-0019 | CHANTIER ESSAI 6 | Huisseries | | sans | |

- Le programme écrit ces deux cases **seulement si elles sont vides ou si c'est lui qui les a écrites**. Ce que tu y tapes toi-même (« sans », « voir stock ») n'est jamais effacé.
- **⚠ en rouge** : la série est placée dans le planning **avant** la semaine de livraison de sa commande.
- Les mêmes textes apparaissent dans la liste « Séries de la semaine », à droite de chaque semaine ? Non : pour ne pas l'alourdir, seule la commande **Vérifier l'atelier** les rappelle (« H-0018 : prévue S01, portes attendues S02 »).

### Les règles : quel type demande quelle commande

Dans RÉGLAGES ATELIER, deux colonnes de plus à droite de la liste des types :

| Type de série | Préfixe | Abréviation | Commande de portes | Commande de vitrage |
|---|---|---|---|---|
| Huisseries | H | Huiss. | oui | |
| Portes intérieures / blocs-portes | A | Portes | oui | |
| Portes vitrées | A | P. vitr. | oui | oui |
| Châssis vitrés | A | Châssis | | oui |
| Étagères | A | Étag. | | |

Tu écris « oui » où il faut. C'est ma proposition de départ : tu la corriges.

## 2. Les choix (deux solutions comparées)

### 2.1 Trois onglets : des lignes qui déménagent, ou un seul registre et deux vues ?

| Solution | Pour | Contre |
|---|---|---|
| A. Trois vrais onglets ; le programme **déplace** la ligne de l'un à l'autre (« commandé », puis « reçu depuis 15 jours ») | exactement ton image de départ | déplacer = supprimer une ligne sous le curseur de quelqu'un ; deux programmes (la frappe, la nuit) et plusieurs personnes dans le même Sheet ; une coupure au milieu donne une ligne en double ou perdue. C'est ce que la critique du plan avait fait retirer pour SÉRIES |
| **B. Un registre, COMMANDES, où l'on écrit ; CDE EN ATTENTE et CDE REÇUES sont des listes par formule** | aucune ligne déplacée ni supprimée, jamais ; même principe que SÉRIES et SÉRIES FAITES, déjà construit et testé ; rien à réconcilier | tu n'écris que dans COMMANDES ; les deux autres onglets se lisent |

**Retenu : B.** Tu as bien tes trois onglets, avec le même contenu ; seul l'endroit où tu tapes change.

### 2.2 « La fabrication propose les commandes » : une ligne créée par le programme, ou une liste par formule ?

| Solution | Pour | Contre |
|---|---|---|
| A. À la validation, le programme **crée une ligne** dans COMMANDES ; tu n'as plus qu'à taper le n° de commande | un peu moins de frappe | l'appli n'écrit pas dans cet onglet : la ligne n'arriverait qu'au passage suivant du programme (la nuit, ou à ta prochaine frappe) ; une ligne supprimée par erreur serait recréée ; il faut une mémoire de ce qui a été créé |
| **B. CDE EN ATTENTE est une formule sur SÉRIES** (type qui demande une commande + case de commande vide) ; pour commander, tu tapes « H12 » dans COMMANDES et le programme complète | **immédiat** : la série apparaît dès que l'appli l'a validée, sans attendre aucun programme ; aucun doublon possible ; rien à mémoriser | tu tapes le numéro de série (3 caractères) en plus du n° de commande |

**Retenu : B.** Et par sécurité, la commande **Vérifier l'atelier** redit la même liste en clair (« 2 séries attendent une commande de portes : H-0016, H-0017 ») : si une formule ne s'affichait pas chez Google, l'information ne serait pas perdue.

### 2.3 Le tri par date

Tu avais demandé des commandes triées par date. Un tri fait par le programme déplace toutes les lignes : c'est le risque écarté au 2.1. **Retenu** : pas de tri automatique ; les lignes sont dans l'ordre où tu les écris (donc par date), les reçues sont masquées au bout de 15 jours, et tu peux poser un **filtre** de Google (Données → Créer un filtre) pour trier à l'écran quand tu veux : le programme retrouve chaque ligne par son contenu, pas par sa place.

### 2.4 Qui calcule l'état et le rouge ?

| Solution | Pour | Contre |
|---|---|---|
| A. Des formules dans chaque ligne | immédiat | une formule par ligne que l'on écrase en tapant ; « 5 jours ouvrés » s'écrit différemment selon la langue du Sheet |
| **B. Le programme écrit le texte de l'état** (à la frappe, à « Vérifier l'atelier », et chaque nuit) ; les couleurs suivent ce texte | un seul calcul, testé sans Google ; les jours ouvrés et les jours fériés sont ceux du planning | « en retard » et « ARC manquant » apparaissent au passage de la nuit (c'est le bon rythme : ils changent avec les jours) |

**Retenu : B.**

## 3. Les règles exactes

- **Série ↔ commande** : par le n° de série de la colonne A et l'objet (Portes, Vitrage). Plusieurs commandes pour une même série et un même objet : la case de la série montre la moins avancée.
- **Texte écrit dans la case de la série**, du moins avancé au plus avancé : *commandée (ARC ?)* → *attendue Sxx* → *en retard (Sxx)* → *reçue ✓*. Avec **⚠** devant si la série est placée avant la semaine de livraison, ou placée alors que l'ARC manque.
- **ARC manquant** : n° de commande saisi, pas de semaine de livraison, et 5 jours ouvrés passés depuis « Commandée le » (samedis, dimanches et jours fériés non comptés).
- **En retard** : pas reçue, et le vendredi de la semaine de livraison est passé.
- **Une ligne de COMMANDES n'est jamais supprimée ni déplacée par un programme.** Une commande annulée : tu écris « annulée » dans la colonne État (le programme n'y touche plus, la série redevient « à commander » si elle n'a pas d'autre commande).
- **Un numéro de série inconnu** dans COMMANDES : rien n'est bloqué, « Vérifier l'atelier » le signale.
- **Pas installé = rien ne change** : sans l'onglet COMMANDES, aucun de ces calculs ne tourne.
- **L'appli n'écrit pas dans ces onglets**, et son garde-fou ne change pas (elle n'écrit que dans SÉRIES et RÉGLAGES ATELIER).

## 4. Découpage et endroits touchés

| Lot | Contenu |
|---|---|
| **C1** | l'onglet COMMANDES (frappe complétée, dates, case Reçu, semaine de l'ARC, états, couleurs), CDE REÇUES, masquage à 15 jours |
| **C2** | les deux colonnes de règles, l'onglet CDE EN ATTENTE, la complétion « H12 » dans COMMANDES |
| **C3** | l'état des commandes sur la ligne de la série, le ⚠, les rappels de « Vérifier l'atelier » |

Construits l'un après l'autre, **livrés ensemble** (les mêmes deux fichiers à recoller), mis en service par une commande du menu : **Planning Loué → Installer les commandes d'atelier (une seule fois)**.

| Fichier | Changement |
|---|---|
| `planning/Commandes.gs` (nouveau) | les règles (calculs testés sans Google) et les gestes sur le Sheet |
| `planning/Planning.gs` | la frappe dans COMMANDES, le menu, « Vérifier l'atelier » |
| `planning/Publication.gs` | le passage de nuit (états, masquage) |
| `planning/Series.gs` | rien dans le calcul des états des séries ; les deux cases de commande sont écrites par `Commandes.gs` |
| `outils/construire-planning.js`, `A-COLLER-PLANNING/` | le nouveau fichier dans les deux programmes |
| `tests/lot16c-commandes.test.js` (nouveau) | tout, contre le faux Google du planning |
| `docs/guide-planning.md`, `docs/lot16-procedure.md`, `CHANGELOG.md`, `DECISIONS.md` | mode d'emploi, procédure |

## 5. Risques et parades

| Risque | Parade |
|---|---|
| Une formule que Google n'accepte pas (liste des types par `MATCH` + `FILTER`) | même repli « ; » → « , » que pour les séries ; « Vérifier l'atelier » redit la liste en clair ; à regarder dans tes essais |
| Quelqu'un trie ou ajoute une ligne pendant le calcul | comme pour SÉRIES : les lignes sont relues juste avant d'écrire ; si elles ont bougé, rien n'est écrit et le calcul suivant rattrape |
| Le programme écrase ce que tu as tapé dans « Commande portes » | il n'écrit que si la case est vide ou porte un texte qu'il reconnaît comme le sien |
| Une frappe sautée par Google (collage, frappe très rapide) | le calcul repasse à chaque frappe suivante, à « Vérifier l'atelier » et chaque nuit |
| Temps de programme (90 minutes par jour sur le compte gratuit) | un calcul de plus dans le passage de nuit (quelques secondes) ; rien de plus toutes les 10 minutes |
| Données personnelles | aucune : ni opérateur, ni temps dans ces onglets |
| Noms de fournisseurs | ils ne sont écrits que dans ton Sheet, jamais dans le dépôt (les tests utilisent de faux noms) |

## 6. Tests (contre le faux Google, rien chez Google)

Complétion « H12 » ; dates automatiques ; case Reçu cochée, décochée, collée sur plusieurs lignes ; semaine de l'ARC (« 2 », « S2 », « 2027-S02 », passage d'année) ; chaque état ; 5 jours ouvrés avec un jour férié ; plusieurs commandes pour une série ; case de la série jamais écrasée ; ⚠ quand la série est placée trop tôt ; masquage à 15 jours ; registre qui bouge pendant le calcul ; pas installé = rien ; installation relancée sans rien casser ; les textes des formules.

## 7. Ce que tu devras faire

Recoller les deux programmes du planning, lancer **Installer les commandes d'atelier**, relire les « oui » des règles, puis 10 minutes d'essais sur le planning TEST (liste dans la procédure).

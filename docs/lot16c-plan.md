# Lot 16 C — Le suivi unique des commandes, les fournisseurs, les demandes de prix, le lien avec les skills

> Pour Franck. **Version 4 (08/12/2026)** : tes quatre compléments du 08/12, repris après la critique d'un agent séparé (2 points bloquants, 12 importants, 3 mineurs : chapitre 10).
> **Tout se passe dans le Sheet « Planning Loué »**, plus un ajout au programme du PC pour le lien avec les skills. **L'appli des poseurs, son serveur et ses mails ne changent pas.**
> **Rien n'est envoyé à un fournisseur par un programme, jamais** : au plus, un texte de mail que tu relis et que tu envoies toi-même.
> Construit et testé contre le faux Google seulement. Rien sur TEST ni en production sans toi.
> Une première version (portes et vitrages seulement) est déjà construite et testée contre le faux Google, sur la branche `lot-16c` : elle sert de base.

## 1. Ce que tu verras

Six onglets de plus dans le planning. Tu n'écris que dans **trois** : COMMANDES, FOURNISSEURS et DEMANDES DE PRIX.

| Onglet | À quoi il sert | Tu y écris ? |
|---|---|---|
| **COMMANDES** | **le suivi unique** : une ligne par commande, toutes familles. Il remplace CDE_PORTES, CDE_VITRAGE et CDE_EN_ATTENTE de l'ancien Excel | **oui** |
| **À COMMANDER** | le rappel de ce qui n'est **pas encore parti** : les séries sans commande (portes, vitrages) et les bons prêts mais pas envoyés | non |
| **CDE À RECEVOIR** | les commandes parties et pas encore reçues, triées par semaine de livraison | non |
| **CDE REÇUES** | l'archive des commandes reçues | non |
| **FOURNISSEURS** | les fournisseurs, leurs contacts, leur façon de commander | **oui** |
| **DEMANDES DE PRIX** | (à essayer, en dernier) comparer 2 ou 3 fournisseurs pour des matériaux | **oui** |

### 1.1 COMMANDES — le suivi unique

Une ligne par commande, la plus récente en bas. Les colonnes sont celles que tu as listées, dans ton ordre.

| Commandée le | Fournisseur | Famille | Chantier | Série(s) | Résumé | N° devis | N° cde fournisseur | ARC reçu le | Livraison (ARC) | Besoin | État | Alerte | Reçu | Reçue le | N° BL | Reliquat | Bon | Annulée | Remarque | Réf. |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 30/11/2026 | FOURNISSEUR A | Portes | 901 CHANTIER ESSAI 1 | H-0012 | 12 portes pré-ferrées | | 4500123 | 02/12/2026 | 2026-S51 | 2026-S51 | reçue | | ☑ | 14/12/2026 | BL 778 | | bon portes H12.xlsx | ☐ | | 901/PORTES-H0012-1 |
| 07/12/2026 | FOURNISSEUR A | Portes | 903 CHANTIER ESSAI 2 | H-0015 H-0016 | 20 portes EI30 | | 4500131 | 09/12/2026 | 2027-S04 | 2027-S02 | ARC reçu | **après le besoin** | ☐ | | | | | ☐ | | |
| 27/11/2026 | FOURNISSEUR B | Vitrage | 905 CHANTIER ESSAI 3 | A-0044 | 6 vitrages feuilletés | | | | | 2026-S51 | commandée | **ARC manquant** | ☐ | | | | | ☐ | | |
| 16/11/2026 | FOURNISSEUR C | Panneaux et chants | 901 CHANTIER ESSAI 1 | | 30 panneaux MDF 19 | D-2291 | | 18/11/2026 | 2026-S49 | 2026-S50 | reçue partiellement | **en retard** | ☐ | | BL 91 | 5 panneaux | | ☐ | | |
| | FOURNISSEUR D | Quincaillerie | 903 CHANTIER ESSAI 2 | | serrures 3 points | | | | | 2026-S50 | à commander | **à envoyer** | ☐ | | | | | ☐ | | |

**L'état** (écrit par le programme, un seul mot exact). Quand plusieurs conditions sont vraies, c'est la première de la liste qui l'emporte :

| Ordre | État | Quand |
|---|---|---|
| 1 | *annulée* | « Annulée » est cochée |
| 2 | *reçue* | « Reçu » est coché. **La case cochée fait foi.** |
| 3 | *reçue partiellement* | « Reliquat » dit ce qui manque encore (« 0 », « RAS », « non », « - » ne comptent pas) |
| 4 | *ARC reçu* | « ARC reçu le » ou « Livraison (ARC) » est rempli |
| 5 | *commandée* | « Commandée le » est rempli |
| 6 | *à commander* | la ligne existe, rien n'est parti |

**L'alerte, en ROUGE** (écrite par le programme, vide quand tout va bien). Une seule est montrée, la plus grave ; quand elle est réglée, la suivante apparaît. Une ligne reçue ou annulée n'a plus d'alerte.

| Ordre | Alerte | Quand |
|---|---|---|
| 1 | **semaine à vérifier** | la semaine de livraison tapée est impossible ou incohérente (jamais devinée) |
| 2 | **remplacée : à annuler** | un bon refait par un skill remplace cette commande : à toi de cocher « Annulée » |
| 3 | **en retard** | le vendredi de la semaine de livraison est passé, « Reçu » n'est pas coché |
| 4 | **ARC modifié** | un nouvel ARC lu par un skill annonce une autre semaine que celle écrite (la remarque dit laquelle) |
| 5 | **ARC manquant** | 5 jours du lundi au vendredi après « Commandée le », ni date d'ARC ni semaine de livraison |
| 6 | **après le besoin** | la semaine de livraison est après la semaine du besoin |
| 7 | **à envoyer** | la ligne est « à commander » et le besoin est dans moins de 4 semaines (réglable) |

Ce que **le programme complète** à la frappe (rien n'est jamais refusé) :
- **Fournisseur** : une liste tirée de FOURNISSEURS (avertissement seulement : un nom hors liste est accepté, et signalé par « Vérifier l'atelier »). La **famille** se remplit quand le fournisseur n'en a qu'une.
- **Série(s)** : « H12 » devient « H-0012 » ; une commande pour plusieurs séries : « H15 H16 ». Le **chantier** (« N° NOM », d'après la liste du planning) et le **besoin** viennent alors de la série.
- **Chantier** sans série : tu le choisis dans la liste « N° NOM » du planning.
- **Besoin** : la première semaine où la série est placée dans le planning ; sinon sa semaine souhaitée ; plusieurs séries : la plus proche. Sans série, tu tapes la semaine et le programme n'y touche pas.
- **Livraison (ARC)** : « 2 » ou « S2 » devient « 2027-S02 » (année déduite de la date de commande). Pour un reliquat, tu y écris la semaine annoncée du reliquat : « en retard » continue de veiller tant que « Reçu » n'est pas coché.
- **Commandée le**, **ARC reçu le** : la date, ou simplement **a** (aujourd'hui).
- **Reçu** coché : « Reçue le » = aujourd'hui si la case est vide. Si tu décoches toi-même, la date s'efface ; aucun autre calcul n'efface jamais une date.
- **Réf.** : écrite par le programme pour une commande venue d'un skill ou d'une demande de prix ; vide pour une ligne tapée à la main.
- Quinze jours après la réception, la ligne est **masquée** : elle se lit dans CDE REÇUES. Une ligne annulée est masquée 15 jours après sa date de commande (la nuit suivante si elle n'était jamais partie). Menu **Planning Loué → Afficher toutes les commandes** pour tout revoir.

### 1.2 À COMMANDER — ce qui n'est pas encore parti (rien à y écrire)

Trois listes côte à côte : **PORTES À COMMANDER**, **VITRAGES À COMMANDER** (les séries), et **BONS PRÊTS, PAS PARTIS** (les lignes de COMMANDES à l'état « à commander », les plus pressées en haut).

| PORTES À COMMANDER | | | | | |
|---|---|---|---|---|---|
| **N°** | **Chantier** | **Type** | **Souhaitée** | **Prévu** | **Remarque** |
| H-0017 | CHANTIER ESSAI 5 | Huisseries | 2027-S01 | **Paul M. : lun. 04/01** | |

Une série y figure dès que l'appli l'a validée, si son type demande cette commande (deux cases à cocher par type dans RÉGLAGES ATELIER) et tant qu'**aucune commande réellement partie** (ni annulée, ni encore « à commander ») ne porte son numéro pour cette famille. Un bon préparé mais pas envoyé ne la fait donc pas sortir du rappel. **En rouge** : la série est déjà placée dans le planning. Rien à commander (tu as le stock) ? Tape **sans** dans sa case « Commande portes » de SÉRIES.

Sur la ligne de la série (onglet SÉRIES) et à droite de chaque semaine, un rappel court écrit par le programme : « ▸ bon prêt, pas parti », « ▸ ARC reçu S02 », « ▸ reçue », **« ⚠ ARC reçu S04 »** (la série est placée avant la livraison). Ce que tu tapes toi-même dans ces cases n'est jamais effacé.

### 1.3 FOURNISSEURS

| Fournisseur | Famille(s) | Contact(s) | Adresse mail | Téléphone | Mode de commande | Délai habituel (semaines) | À consulter | Remarque |
|---|---|---|---|---|---|---|---|---|
| FOURNISSEUR A | Portes | M. Essai | commandes@fournisseur-a.example | 02 00 00 00 01 | bon joint | 4 | ☐ | |
| FOURNISSEUR C | Panneaux et chants, Bois massif | Mme Essai | devis@fournisseur-c.example | 02 00 00 00 03 | texte du mail | 1 | ☑ | |

- **Mode de commande** : liste « bon joint / texte du mail / site / devis signé ». **À consulter** : case à cocher. **Téléphone** : au format texte (le zéro de tête reste).
- **Famille(s)** : texte libre, plusieurs familles séparées par une virgule. La liste des familles est dans RÉGLAGES ATELIER (au départ : Portes, Vitrage, Panneaux et chants, Bois massif, Quincaillerie, Machines et consommables, Divers). Une famille mal écrite est signalée par « Vérifier l'atelier ».
- **Remplissage de départ, sans outil dans le dépôt** : pendant une séance, je fabrique **une fois** un fichier dans `_prive/` à partir de tes deux sources privées. Tu le relis **ligne par ligne** (une liste tirée de mails peut contenir autre chose que des fournisseurs : tu retires ce qui n'a rien à y faire), puis tu **colles les valeurs** dans l'onglet (Ctrl+Maj+V). Pas de « Fichier → Importer », qui pourrait remplacer l'onglet. Ces données réelles ne passent ni par le dépôt, ni par moi dans le Sheet.
- Ces coordonnées viennent des mails envoyés par le chef d'atelier : je te conseille de le lui dire.

### 1.4 DEMANDES DE PRIX (à essayer, en dernier)

Le principe, que je détaillerai dans une maquette **avant de le construire**, après quelques semaines d'usage du suivi :

1. Tu listes des matériaux (désignation, dimensions, quantité, unité) ; les lignes d'une même demande portent le même numéro. Le port se met comme une ligne de plus.
2. Menu **Préparer la demande de prix** : le programme inscrit les 2 ou 3 fournisseurs cochés « à consulter » pour cette famille (tu peux changer les noms) et écrit, pour chacun, **le texte du mail prêt à copier** (destinataire, objet, corps). **Tu colles dans ta messagerie et tu envoies toi-même.** Un lien « Ouvrir le brouillon » s'ajoute seulement quand le texte est assez court pour lui (chapitre 2.5).
3. Tu saisis les prix et les délais reçus, sur les mêmes lignes.
4. Un onglet **COMPARATIF**, par formule (aucune ligne ajoutée dans ta saisie) : le total par fournisseur, le délai, **le moins cher en vert**. Un devis **incomplet** (un prix manquant) est marqué « incomplet » et ne peut pas être « le moins cher ».
5. Tu choisis le fournisseur **retenu, ligne par ligne** (une demande peut être partagée entre deux fournisseurs), puis menu **Créer les commandes de la demande** : une ligne « à commander » par fournisseur retenu dans COMMANDES, créée une seule fois.

### 1.5 Le lien avec tes skills

Le contrat proposé est dans `docs/contrat-commandes.md` (à donner au skill). En bref :

1. Le skill dépose **un petit fichier** à côté du bon, dans `04 - COMMANDE FOURNISSEUR` du chantier : `CHANTIERPRO - commande <réf>.json` quand il a préparé un bon, `CHANTIERPRO - arc <réf>.json` quand il a lu un ARC.
2. **Le programme du PC** (toutes les heures) contrôle la forme du fichier et le recopie dans une « boîte » du Drive. Il ne modifie ni ne supprime rien dans tes dossiers.
3. **Le programme de publication du planning** (toutes les 10 minutes) lit la boîte, inscrit, puis **range le fichier dans « traités »** et écrit le résultat dans un fichier « retour ». La boîte est donc vide la plupart du temps.
4. **Le programme du PC relit le « retour »** : ce qui a été inscrit ou refusé est écrit dans `CHANTIERPRO - A VOIR.txt`, comme pour le carnet.
5. Un fichier « commande » crée une ligne « à commander » (le bon est prêt, rien n'est parti). Un fichier « arc » complète la ligne de la commande. **Une case que tu as remplie n'est jamais écrasée** : une différence est écrite dans « Remarque » et lève l'alerte « ARC modifié ».

## 2. Les choix (deux solutions comparées)

### 2.1 « Les commandes reçues partent dans CDE REÇUES tous les 15 jours »

| Solution | Pour | Contre |
|---|---|---|
| A. Tous les 15 jours, le programme **déplace** les lignes reçues | exactement ta phrase | déplacer = supprimer des lignes pendant que quelqu'un tape ; une coupure au milieu donne une ligne en double ou perdue ; les références des skills doivent suivre |
| **B. La ligne reste dans COMMANDES, masquée 15 jours après la réception ; CDE REÇUES la montre par formule** | même résultat à l'écran ; aucune ligne déplacée ni supprimée ; déjà construit et testé | COMMANDES grossit ; des lignes masquées restent entre les lignes visibles |

**Retenu : B**, avec trois précautions : les nouvelles lignes s'écrivent toujours en bas, sous les lignes masquées ; **ne tire pas et ne colle pas un bloc par-dessus des lignes masquées** (écrit dans le guide) ; « Vérifier l'atelier » prévient quand l'onglet approche de sa limite (5 000 lignes lues), avec une procédure d'archive annuelle faite par toi (copie de l'onglet en « COMMANDES 2026 », puis suppression à la main des lignes reçues de l'année).

### 2.2 Les séries à commander : des lignes créées par le programme, ou une liste par formule ?

| Solution | Pour | Contre |
|---|---|---|
| A. À la validation d'une série, le programme **crée une ligne « à commander »** | tout dans un seul onglet | une commande pour trois séries donnerait trois lignes à fusionner ; la ligne n'arrive qu'au passage suivant ; une ligne supprimée par erreur serait recréée |
| **B. L'onglet À COMMANDER est une formule** | immédiat ; aucun doublon ; une ligne pour plusieurs séries | un onglet de plus à regarder |

**Retenu : B.** L'état « à commander » existe dans COMMANDES pour les lignes que toi, un skill ou une demande de prix avez préparées ; elles restent visibles dans À COMMANDER tant qu'elles ne sont pas parties.

### 2.3 État et alerte : une colonne ou deux ?

Tes cinq états disent **où en est** la commande ; tes trois cas en rouge disent **ce qui ne va pas**. Une commande peut être « ARC reçu » et « après le besoin ». **Retenu : deux colonnes**, en mots fixes, avec un ordre de priorité écrit (chapitre 1.1) et testé.

### 2.4 Qui écrit dans le Sheet pour les skills ?

| Solution | Pour | Contre |
|---|---|---|
| **A. Fichier dans le dossier du chantier → programme du PC → boîte du Drive → programme de publication** | le pont qui existe déjà pour le carnet ; aucun nouvel accès, aucune clé sur le PC | jusqu'à 1 h 10 de délai ; un aller (boîte) et un retour (résultat) à construire |
| B. Le programme du PC appelle le serveur de l'appli par internet | immédiat | une clé de plus sur le PC, une porte de plus sur le serveur |
| C. Le skill écrit avec le connecteur Google Sheets | simple en apparence | le connecteur ouvre tous les classeurs du compte, sans verrou : écarté depuis le contrat du carnet |

**Retenu : A.** Qui contrôle quoi : **le programme du PC**, la forme (texte lisible, clés obligatoires, chantier du dossier, référence bien formée) ; **le programme de publication**, ce qui dépend du Sheet (référence déjà inscrite, ARC sans commande, fournisseur ou famille inconnus, différence avec une case remplie).

### 2.5 Le texte d'une demande de prix

| Solution | Pour | Contre |
|---|---|---|
| **A. Le texte du mail dans des cases, à copier** (destinataire, objet, corps) | marche toujours ; aucune autorisation ; le mail part de **ta** messagerie, envoyé par toi | un copier-coller |
| A bis. En plus, un lien « Ouvrir le brouillon » (`mailto:`) | un clic | limité : une fois codé, le lien ne porte qu'environ 6 à 8 lignes de texte ; selon le réglage du PC, il peut ouvrir une autre messagerie que la tienne. **À mesurer dans l'essai préalable** |
| B. Un brouillon créé dans Gmail par le programme | un vrai brouillon | dans la boîte Gmail du compte de Loué, pas dans ta messagerie ; une autorisation Google de plus |

**Retenu : A**, et A bis seulement si l'essai préalable montre qu'il ouvre bien ta messagerie.

### 2.6 « Lien vers le bon »

Le bon est dans le dossier du chantier, sur ton PC et sur MEGA : il n'a pas d'adresse internet. **Retenu** : la colonne « Bon » porte **le nom du fichier** (écrit par le skill, ou par toi) ; on le retrouve dans `04 - COMMANDE FOURNISSEUR` du chantier. Tu peux y coller un lien à la main. Recopier chaque bon dans le Drive doublerait MEGA et prendrait de la place sur les 15 Go : écarté.

### 2.7 Le tri par date, qui calcule, les jours ouvrés

Inchangés : pas de tri par programme (CDE À RECEVOIR est la liste triée) ; un seul calcul, rejoué en entier à la frappe, à l'ouverture du Sheet (une fois par jour), à « Vérifier l'atelier » et chaque nuit ; « 5 jours ouvrés » = 5 jours du lundi au vendredi, sans retirer les fériés.

## 3. Les règles exactes

- **Aucun programme ne déplace ni ne supprime une ligne** de COMMANDES, de FOURNISSEURS ou de DEMANDES DE PRIX.
- **Aucune date n'est effacée par un calcul.** Le programme n'écrit que dans des cases vides, dans ses propres colonnes (État, Alerte, Réf., Besoin et Chantier d'une ligne avec série, colonnes techniques), et il remet au propre ce que tu viens de taper (« h12 », « 2 », « a »).
- **Série ↔ commande** : par les numéros de série et la famille (Portes, Vitrage). Plusieurs commandes pour une série : le rappel montre la plus inquiétante.
- **Rien n'est bloqué** : fournisseur ou famille hors liste, série inconnue, type sans règle sont acceptés et dits par « Vérifier l'atelier ». Les noms sont comparés sans tenir compte des majuscules ni des accents.
- **Pas installé = rien ne change.** Un onglet « COMMANDES » qui existerait déjà avec d'autres titres n'est pas touché : l'installation s'arrête et le dit.
- **Une ligne venue d'un skill** est écrite sur la première ligne vraiment libre (aucun texte dans la ligne), relue juste avant et juste après l'écriture ; le calcul est relancé aussitôt par le même programme. Un texte qui commence par « = », « + », « - » ou « @ » est écrit comme du texte, jamais comme une formule.
- **Une commande tapée à la main puis déposée aussi par un skill** (même chantier, même famille, mêmes séries, pas de Réf.) : le programme ne crée pas de doublon, il rattache la référence à ta ligne et ne remplit que ses cases vides.
- **Annule et remplace** : la nouvelle ligne est créée ; l'ancienne reçoit l'alerte « remplacée : à annuler ». **Tu coches « Annulée » toi-même.**
- **TEST et production ne se mélangent pas** : une boîte par environnement ; le « retour » dit de quel planning il vient (la case « Environnement » de RÉGLAGES ATELIER), et le programme du PC refuse un retour qui n'est pas le sien.
- **L'appli des poseurs n'écrit pas dans ces onglets.**

## 4. La reprise de l'existant (le premier jour)

- **Les séries déjà en cours** : sans précaution, toutes sortiraient dans À COMMANDER le jour de l'installation. L'installation te pose donc la question : « N séries en cours n'ont pas de ligne de commande : les marquer **sans** ? ». Tu réponds oui, puis tu effaces « sans » sur les quelques séries réellement à commander.
- **Les commandes en cours de l'ancien Excel** (pas encore reçues) : tu les recopies à la main dans COMMANDES, colonne par colonne (tableau de correspondance dans la procédure), en **collant les valeurs**. Les commandes déjà reçues restent dans l'Excel, qui devient une archive.

## 5. Découpage et ordre de construction

| Ordre | Lot | Contenu | Ce qui change | Dépend de |
|---|---|---|---|---|
| 0 | **essai préalable** (5 minutes, par toi, sur le planning TEST) | quatre formules à coller (et, pour C4 seulement, un lien) : Google les accepte-t-il ? Détail dans `docs/lot16c-procedure.md`, étape 0 | rien | lot 16 A et B installés sur TEST |
| 1 | **C1** | COMMANDES en suivi unique (familles, états, alertes, besoin, Réf.), À COMMANDER, CDE À RECEVOIR, CDE REÇUES, rappels, reprise du premier jour | les deux programmes du planning | lot 16 A et B en service |
| 2 | **C2** | FOURNISSEURS (onglet, liste de choix, famille d'après le fournisseur) ; le fichier de départ dans `_prive/` | les deux programmes du planning | C1 |
| 3 | **C3** | le contrat avec les skills : fichiers « commande » et « arc », boîte, retour | le programme du PC, le programme de publication | C1, C2, **et un premier skill réellement prêt** |
| 4 | **C4** | DEMANDES DE PRIX et COMPARATIF (essai), avec sa propre maquette avant | le programme du planning | C1 et C2 ; quelques semaines d'usage |

- **C1 et C2 sont livrés ensemble** (une seule commande d'installation). C3 et C4 sont livrés chacun à part.
- **C3 est le lot le plus délicat** (il touche au Drive et au programme du PC) : il n'est construit qu'une fois le contrat accepté par toi et un premier skill prêt à déposer un vrai fichier ; relecture indépendante obligatoire. Il n'est actif sur ton PC qu'une fois fusionné dans la branche de ton dossier principal (celle de la tâche planifiée).
- Chaque livraison : construite contre le faux Google, relue, puis installée sur le planning TEST **par toi**, 10 minutes d'essais, puis le vrai planning.

| Fichier | Changement |
|---|---|
| `planning/Commandes.gs` | repris : colonnes, familles, états et alertes, besoin, listes, reprise |
| `planning/Fournisseurs.gs` (nouveau) | l'onglet, les listes de choix |
| `planning/DemandesPrix.gs` (nouveau, C4) | le texte des mails, le comparatif, « Créer les commandes » |
| `planning/Planning.gs`, `planning/Publication.gs` | la frappe, le menu, la nuit ; la lecture de la boîte (C3) |
| `outils/appli_pc.py` | contrôler et recopier les fichiers des skills, relire le retour (C3) |
| `docs/contrat-commandes.md` (nouveau) | le contrat à donner aux skills |
| `tests/lot16c-*.test.js`, `tests/test_*.py` | tout, contre le faux Google et de faux dossiers |
| guides, procédure, CHANGELOG, DECISIONS | mode d'emploi, déploiement |

## 6. Risques et parades

| Risque | Parade |
|---|---|
| Une formule que Google n'accepte pas (le faux Google ne calcule pas les formules) | l'essai préalable ; « Vérifier l'atelier » compare ce que l'onglet affiche à son propre calcul |
| Le programme écrase ce que tu as tapé | il n'écrit que dans des cases vides ou dans ses propres colonnes ; un test par colonne |
| Quelqu'un tape pendant qu'un programme écrit | les lignes sont relues juste avant d'écrire ; si elles ont bougé, rien n'est écrit et le passage suivant rattrape |
| Un bon prêt mais jamais envoyé passe inaperçu | il reste dans À COMMANDER, et l'alerte « à envoyer » se lève quand le besoin approche |
| Un fichier de skill mal fait | rien n'est inscrit à moitié ; le motif revient dans `CHANTIERPRO - A VOIR.txt` |
| La boîte grossit, le programme la relit sans fin | chaque fichier traité est rangé dans « traités » (vidé au bout de 12 mois) ; boîte vide : un coup d'œil de moins d'une seconde |
| Un mail part par erreur | impossible : aucun programme n'envoie de mail |
| Coordonnées des fournisseurs | seulement dans le Sheet ; jamais dans le dépôt ni dans les tests ; fichier de départ gardé dans `_prive/`, relu par toi ; coordonnées professionnelles, limitées à ce qui sert à commander |
| Temps de programme (90 minutes par jour sur le compte gratuit) | calcul de nuit : quelques secondes ; boîte : rien à faire quand elle est vide |
| Trop d'onglets | six de plus, dont trois où l'on écrit ; ils remplacent trois onglets de l'ancien Excel et des tableaux séparés |

## 7. Tests (contre le faux Google et de faux dossiers, rien chez Google)

Ceux de la première version (30, repris), plus : chaque état et son ordre de priorité ; chaque alerte et son ordre ; « Reliquat » à « 0 » ou « RAS » ; besoin d'après la série placée, souhaitée, tapée ; « a » = aujourd'hui ; fournisseur → famille ; noms comparés sans majuscules ni accents ; bon prêt qui ne sort pas la série du rappel ; reprise du premier jour ; fichier « commande » inscrit une seule fois, rangé dans « traités », retour écrit ; fichier « arc » : cases vides seulement, ARC modifié, repli par n° de commande, aucune ligne trouvée ; annule et remplace ; ligne tapée à la main puis fichier du skill ; texte commençant par « = » ; environnement TEST contre production ; boîte vide ; limite de lignes ; comparatif (total, incomplet, moins cher) ; commandes créées une seule fois ; aucun nom réel dans le dépôt.

## 8. Ce que tu devras faire

1. L'essai préalable sur le planning TEST (5 minutes).
2. Pour C1 et C2 : recoller les deux programmes du planning, lancer **Installer les commandes d'atelier**, répondre à la question sur les séries en cours, relire les cases des règles, relire puis coller le fichier des fournisseurs, recopier les commandes en cours de l'Excel.
3. Pour C3 : créer la boîte dans le Drive (une pour TEST, une pour le vrai), noter son identifiant dans les propriétés du programme de publication et dans `_prive/depot.json` ; donner `docs/contrat-commandes.md` à tes skills.
4. Pour C4 : valider la maquette, puis recoller le programme.

## 9. Là où je m'écarte de ta demande, et mes questions

Écarts (dis-moi si l'un d'eux te gêne) :
1. **Les lignes reçues ne sont pas déplacées** : elles restent dans COMMANDES, masquées, et se lisent dans CDE REÇUES (chapitre 2.1).
2. **Un onglet À COMMANDER à part** pour les séries sans commande, au lieu de lignes créées dans le suivi (chapitre 2.2).
3. **Six états** au lieu de cinq (« annulée » en plus) et **sept alertes** au lieu de trois (les tiennes, plus « semaine à vérifier », « remplacée : à annuler », « ARC modifié », « à envoyer »).
4. **« Bon » = le nom du fichier**, pas un lien (chapitre 2.6).
5. **Le fichier de départ des fournisseurs** est préparé une fois, sans outil gardé dans le dépôt, et tu le colles toi-même.

Questions :
1. **Livraison la même semaine que le besoin** : pas d'alerte (ta règle : « après le besoin »). Veux-tu une alerte dès la même semaine ?
2. **Le besoin d'une commande sans série** : tu tapes la semaine toi-même. D'accord ?
3. **« À envoyer » 4 semaines avant le besoin** : le bon délai ?
4. **Qui voit FOURNISSEURS** : toutes les personnes qui peuvent modifier le planning. D'accord ?

## 10. Ce que la critique a fait changer (version 4)

**Bloquants** : (1) un bon préparé mais pas envoyé sortait de tous les rappels → il reste dans À COMMANDER, alerte « à envoyer » ; (2) la boîte du Drive ne se vidait pas et les refus ne revenaient pas jusqu'à toi → dossier « traités », fichier « retour » relu par le programme du PC, partage écrit de qui contrôle quoi.
**Importants** : écriture d'une ligne par deux programmes (première ligne vraiment libre, relue avant et après) ; ARC retrouvé aussi par le n° de commande, colonne « Réf. » visible ; ARC rectificatif (« ARC modifié ») ; ordre de priorité des états et des alertes, « Reliquat » à « 0 » ; noms comparés sans majuscules ni accents, famille inconnue acceptée ; reprise du premier jour ; fournisseurs collés en valeurs, sans outil dans le dépôt ; comparatif dans un onglet à part, devis incomplet exclu, choix ligne par ligne ; texte à copier plutôt que lien ; lignes masquées et limite de l'onglet ; chantier « N° NOM » d'après la liste du planning ; TEST et production séparés, textes neutralisés.
**Mineurs** : la liste honnête de mes écarts (chapitre 9) ; le plan général mis en accord ; les cas à trancher avec toi (questions 1 à 3).

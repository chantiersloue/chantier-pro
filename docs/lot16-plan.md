# Lot 16 — Les séries d'atelier : registre, numéro automatique, planning, commandes — PLAN

> Demande de Franck du 08/12/2026 : les conducteurs tiennent l'atelier. **But : plus de ressaisie, plus d'oubli.**
> Ordre voulu : **A et B d'abord, puis C, puis F.** G est un rangement, sans programme.
> Ce document est un plan : **rien n'est construit**. Tous les exemples sont inventés (aucun vrai nom de chantier, de salarié ni de fournisseur).
> Rien sur la copie TEST ni en production sans Franck. Rien ne part à un fournisseur sans Franck.
> Plan critiqué le 08/12 par un agent indépendant : ce qu'il a changé est au chapitre 12.

## 1. Ce que j'ai lu avant d'écrire (lecture seule, rien n'est copié dans le dépôt)

| Document | Ce que j'en retiens |
|---|---|
| Le classeur Excel des fabrications en cours | un seul onglet, plusieurs milliers de séries. Colonnes : chantier (texte libre), type, n°, semaines, opérateur, temps, matériaux (montant), commande de portes, commande de vitrage. Presque tous les numéros sont en « A » ; quelques doublons |
| Le type de fabrication | écrit à la main : des centaines d'écritures différentes pour une quinzaine de vrais types. C'est la première ressaisie à supprimer : une liste fermée |
| Les fiches de fab par série (Excel) | en-tête : n° de série, date, chantier, responsable, délai souhaité, opérateurs, temps objectif et réalisé, auto-contrôle |
| Les bons de commande de portes et de vitrages, les ARC | ils restent faits comme aujourd'hui : le lot 16 **suit** les commandes, il ne les écrit pas |
| Le fichier des placards | une seule version trouvée (V3.2). La V4.1 n'est pas dans le dossier de l'atelier : question 12 |
| L'appli et le planning existants | la fiche de fabrication a déjà une case « N° de série » grisée (« Auto »), jamais remplie, et un délai « Pour le / Semaine ». Le planning (lot 11.1) a une ligne par gars d'atelier, une case par jour, jusqu'à 4 tâches l'une sous l'autre |

Mots employés : **ARC** = l'accusé de réception de commande du fournisseur ; **BL** = le bon de livraison ; **verrou** = « un seul à la fois » dans un programme ; **référence** d'une série = un code technique invisible qui la suit partout, même sans numéro.

**Limites de Google vérifiées le 08/12/2026** (pages officielles « Quotas for Google Services », « Simple Triggers », « LockService ») : 100 destinataires de mails par jour ; 6 minutes par exécution ; 90 minutes de déclencheurs par jour ; 30 exécutions en même temps. Un programme lancé par une frappe dans le Sheet (`onEdit`) dure 30 secondes au plus, ne modifie **que son propre Sheet**, n'est **pas** lancé quand c'est un programme qui écrit, et Google ne garde que les 2 dernières frappes en attente. **Un verrou ne vaut que pour un seul programme** : deux programmes différents ne peuvent pas le partager.

## 2. Ce que tu verras

**Dans le Sheet « Planning Loué »**, quatre onglets de plus, et deux colonnes dans chaque semaine :

| Onglet | Contenu | Qui écrit |
|---|---|---|
| **SÉRIES** | le registre. Une ligne par série : n°, chantier, type, semaine souhaitée, état, prévu (qui, quels jours : écrit par le programme), opérateur, temps, matériaux (montant), commande portes, commande vitrage, PDF, demandée par, validée par, faite le | l'appli : la ligne, le numéro, le PDF. Le programme du planning : l'état, « prévu ». Toi : « faite », opérateur, temps, montant |
| **SÉRIES FAITES** | les séries faites depuis plus d'une semaine | personne : une formule |
| **ANCIENNES SÉRIES** | l'historique du classeur Excel, avec ses anciens numéros | personne (import fait une fois) |
| **RÉGLAGES ATELIER** | les préfixes (« H : Huisseries »), le dernier numéro donné (affiché, pas modifiable), la liste des types avec le préfixe de chacun ; plus tard les règles des commandes | toi |
| chaque onglet de semaine, à droite | **« À planifier »** : les séries validées dont la semaine souhaitée est celle-ci **ou une semaine passée** (en rouge si en retard), pas encore placées. **« Séries de la semaine »** : celles qui sont placées, avec leur état ; une série faite y est grisée | personne : deux formules |

**Dans l'appli :**

| Qui | Quoi |
|---|---|
| tout compte | fait une fiche de fabrication. Une case de plus : **Type de série** (liste ; proposé d'après le contenu de la fiche). La semaine souhaitée vient du **délai déjà saisi** (pas de nouvelle case) |
| un poseur | sa fiche part **« à valider »** : pas de numéro, pas de mail à l'atelier. Il lit « Envoyée à ton conducteur pour validation » |
| le conducteur | reçoit un mail « Fiche de fab à valider » ; l'accueil affiche **« Fiches à valider (2) »**. Il ouvre, corrige, touche **« Valider »**. Le numéro tombe à ce moment ; le PDF définitif part avec |
| un conducteur qui fait la fiche lui-même | validée tout de suite : numéro, PDF, registre |
| un conducteur, pour une série faite au bureau | **« Nouvelle série »** : chantier, type, semaine. Le numéro s'affiche en gros (avec du réseau). Un lien « Nouvelle série » dans le Sheet ouvre cet écran |

**Le chemin d'une série :**

`à valider` → (validation : numéro) → `à planifier` → (tu l'écris dans la case d'un gars) → `planifiée` → (son jour arrive) → `en cours` → (tu choisis « faite ») → `faite`, grisée, puis au bout de 7 jours sa ligne est masquée dans SÉRIES et se lit dans SÉRIES FAITES.
Deux sorties : `annulée` (une demande refusée, ou une série validée par erreur : **son numéro reste visible**, il n'est jamais redonné).

## 3. Les choix techniques (deux solutions comparées au moins)

### 3.1 Qui donne le numéro, et où est-il gardé ? (le choix le plus important)

Deux validations au même instant ne doivent jamais recevoir le même numéro : il faut un **verrou**, donc **un seul programme** qui numérote (voir 1).

| Solution | Pour | Contre |
|---|---|---|
| **A. Le serveur de l'appli numérote, et garde son propre « journal des numéros » dans le Sheet de l'appli** (référence de la fiche → numéro, qui, quand). L'onglet SÉRIES du planning est rempli **juste après** | un seul verrou ; le journal n'est modifiable par personne d'autre ; une fiche renvoyée deux fois, ou validée par deux conducteurs en même temps, retrouve **le même numéro** dans le journal ; si le planning est en panne, la fiche part quand même et la ligne de SÉRIES est écrite au passage suivant (toutes les 10 minutes) | le numéro existe à deux endroits (journal, registre) : une commande *Vérifier l'atelier* les compare |
| B. Le compteur dans le Sheet du planning, lu par le serveur | tout au même endroit | tout éditeur du planning peut changer le compteur ou trier le registre : doublons et trous possibles ; planning en panne = plus aucune fiche de fab |
| C. Le Sheet numérote les séries du bureau, l'appli les siennes | tout se fait dans le Sheet | aucun verrou commun : deux numéros identiques possibles |

**Retenu : A.** Règles :
- le numéro est pris **à la validation seulement**, sous verrou, après avoir vérifié dans le journal que la fiche n'en a pas déjà un ;
- chaque demande (« Valider », « Nouvelle série ») porte un identifiant créé par le téléphone : renvoyée après une coupure, elle ne prend pas un second numéro ;
- les données de **toute** fiche validée sont gardées côté serveur jusqu'à ce que le PDF et les mails soient partis : un PDF en échec est refait par le serveur, avec le même numéro, sans dépendre du téléphone ;
- un numéro tapé par un téléphone est ignoré ; le « dernier numéro » de RÉGLAGES ATELIER est un affichage.

**« Nouvelle série » depuis le bureau** : deux façons possibles, à choisir (question 6).

| Façon | Pour | Contre |
|---|---|---|
| **A. Un lien dans le Sheet ouvre l'écran « Nouvelle série » de l'appli** | numéro **tout de suite** | on quitte le Sheet le temps d'un écran |
| D. Tu tapes la ligne dans SÉRIES, état « à numéroter » ; le serveur lui donne son numéro à son passage | tout dans le Sheet, comme « Publier » | **jusqu'à 10 minutes d'attente** ; passer plus souvent coûterait trop sur les 90 minutes |

Écartée : le programme du Sheet qui appelle le serveur (il faudrait y écrire l'adresse du serveur, qui change à chaque déploiement, et une clé secrète lisible par tout éditeur du Sheet).

### 3.2 Le registre dans le planning : l'appli doit y écrire

Aujourd'hui la règle est « l'appli **lit** le planning, elle n'y écrit jamais » (deux tests le vérifient). Ta demande oblige à la changer.

| Solution | Pour | Contre |
|---|---|---|
| **A. Le serveur de l'appli écrit dans le Sheet du planning, dans le seul onglet SÉRIES** (ajouter une ligne ; écrire le numéro et le PDF sur une ligne) et la case « dernier numéro » | la ligne apparaît tout de suite ; un seul registre de travail | l'appli a maintenant le droit d'écrire dans le planning |
| B. Le registre dans le Sheet de l'appli, recopié dans le planning | l'appli n'écrit pas dans le planning | tes corrections (état, temps, opérateur) devraient revenir dans l'autre sens : deux copies à réconcilier |

**Retenu : A, avec garde-fous :**
- une seule fonction ouvre le planning en écriture ; elle refuse tout autre onglet (test) ; **jamais un onglet de semaine** ;
- **aucun programme ne déplace ni ne supprime une ligne de SÉRIES** : une ligne ancienne est masquée, pas déplacée. Chaque écriture retrouve sa ligne par la référence, écrit, puis relit que c'est la bonne (si quelqu'un a trié entre-temps) ;
- **garde-fou TEST / production** : RÉGLAGES ATELIER porte une case « environnement ». Le serveur de TEST refuse d'écrire dans un Sheet marqué « production », et l'inverse. Sans la propriété qui donne l'identifiant du planning, **le lot est éteint** : les fiches de fab partent comme aujourd'hui. C'est aussi le retour arrière ;
- tout texte venu d'un téléphone est neutralisé avant d'être écrit (protection existante) ; tout ce qui est **lu** dans le planning (préfixes, types) est contrôlé : préfixe de 1 à 3 lettres, unique, sinon « A » ;
- la liste des types est recopiée côté appli une fois par jour (et par une commande) : les téléphones ne dépendent pas du planning.

### 3.3 La fiche « à valider » : où attend-elle, et que corrige le conducteur ?

Aujourd'hui les photos d'une fiche ne sont gardées que dans le PDF ; le dossier provisoire des photos est vidé au bout de 7 jours.

| Solution | Pour | Contre |
|---|---|---|
| **A. Un dossier « _FICHES À VALIDER » dans le Drive de l'appli : un sous-dossier par fiche (données et photos), gardé tant qu'elle attend** | pas de limite de taille ; les photos restent | un dossier de plus (compté dans l'onglet *Stockage*) |
| B. Les données dans une cellule du Sheet | simple | 50 000 caractères au plus par cellule ; photos perdues au bout de 7 jours |

**Retenu : A.** Après validation ou annulation, le sous-dossier part à la corbeille. Une fiche qui attend depuis 2 jours ouvrés : un rappel par jour, **à toi seul**, un seul mail pour toutes. Au bout de 60 jours : alerte, rien n'est supprimé sans toi. Plafond : 20 fiches à valider par compte et par jour.

**Partent « à valider »** : la fiche d'un poseur, mais aussi toute fiche dont l'auteur n'est pas sûr (compte désactivé, « sans compte », ancienne page restée dans un téléphone, fiche préparée par un poseur et envoyée depuis le téléphone d'un conducteur). **Peut valider** : tout compte Conducteur ou Admin (question 4). Un poseur ne lit que ses propres demandes.

**Ce que le conducteur corrige** : deux niveaux possibles (question 1).

| Niveau | Pour | Contre |
|---|---|---|
| **1. L'en-tête (chantier, type, délai) et une « note du conducteur » imprimée en tête du PDF** ; puis Valider ou Annuler | simple, sûr, vite construit ; les cotes du poseur ne peuvent pas disparaître par erreur | pour changer une cote, il l'écrit dans la note |
| 2. Toute la fiche (lignes, cotes, photos), dans l'écran habituel | c'est une vraie correction | la fiche doit être rechargée dans la page sans rien perdre : c'est le risque le plus fort du lot |

Je propose **le niveau 1 d'abord (lot A2), le niveau 2 ensuite (lot A3)**. Garde-fous du niveau 2 : la fiche à valider a **son propre brouillon**, séparé du brouillon de ta fiche en cours (aujourd'hui il n'y en a qu'un : sans cette séparation, ouvrir une fiche à valider écraserait ton brouillon) ; un test rouvre une fiche et la renvoie sans rien changer : les données doivent être identiques ; les photos non modifiées ne sont pas renvoyées.

**Refus** : pas d'aller-retour avec le poseur (son brouillon est effacé à l'envoi : il devrait tout retaper). Le conducteur corrige, ou **annule** avec un motif, écrit dans le registre (question 5).

### 3.4 « La série entre toute seule dans le planning »

Un programme qui écrit dans le Sheet ne déclenche pas le programme du planning (voir 1). Donc :

| Solution | Pour | Contre |
|---|---|---|
| **A. « À planifier » et « Séries de la semaine » sont des formules** qui lisent le registre | aucun programme, aucun retard ; vaut pour une semaine créée plus tard ; impossible à désynchroniser | une formule peut être effacée, ou bloquée par un texte tapé dessous : la zone est protégée (avertissement) et *Vérifier la semaine* la repose |
| B. Le serveur de l'appli écrit dans l'onglet de la semaine | — | l'appli toucherait aux onglets de semaine ; si l'onglet n'existe pas encore, il faudrait rattraper |

**Retenu : A.** Les deux colonnes sont **à droite du planning**, hors de la zone lue pour l'affiche A3 et le PDF des gars (ils sont fabriqués à partir des 7 premières colonnes seulement) : ni imprimées, ni publiées. La semaine se compare par la date de son lundi (déjà écrite dans chaque onglet). Une série en retard reste visible dans la semaine en cours, en rouge : elle ne peut pas être oubliée dans un onglet passé.

**Placer une série** : dans la case d'un gars d'atelier, tu tapes son numéro (« b12 ») ; le programme complète en **texte court** (« B0012 Huiss. 901 », abréviation réglable par type) pour ne pas faire rétrécir l'affiche A3. Une série peut être placée sur plusieurs jours ou plusieurs gars.

**Un seul état, à un seul endroit : le registre.** Le planning ne recopie pas l'état, il le montre par formule. Rien n'est écrit dans la case du gars quand la série est faite (un « ✓ » y changerait le planning publié et afficherait « modifié depuis la publication » à tort) : le gris est dans le registre et dans la colonne « Séries de la semaine ».

**Un seul calcul des états**, toujours le même, au lieu de réagir à chaque frappe : il relit les cases d'atelier de toutes les semaines à partir de la semaine en cours, puis met à jour l'état et « prévu » dans le registre. Il est lancé à chaque frappe dans une case d'atelier, par la commande *Vérifier l'atelier*, et chaque nuit par le programme de publication. Ainsi un collage, un effacement de plusieurs cases, « Retirer un gars » ou une frappe sautée par Google sont rattrapés. Ses règles :

| Situation | État |
|---|---|
| numéro présent dans une case d'un jour à venir | `planifiée` |
| numéro présent dans une case d'aujourd'hui ou d'un jour passé | `en cours` (jamais de retour en arrière : une série commencée ne redevient pas « à planifier », même si son onglet est supprimé au bout de deux mois) |
| numéro dans aucune case, série jamais commencée | `à planifier` |
| `faite` ou `annulée` (choisi par toi) | n'est plus touché |
| ligne sans numéro passée à la main en « à planifier » | signalée en rouge : **seule l'appli donne un numéro** |

**« Créer la semaine suivante »** recopie aujourd'hui les tâches de l'atelier. Règle proposée : **une tâche qui porte un numéro de série n'est pas recopiée** (comme une absence) ; une série à cheval sur deux semaines se replace à la main. Sans cette règle, une série se retrouverait planifiée deux fois sans que tu l'aies voulu.

**Opérateur** : « prévu » est écrit par le programme (les gars chez qui la série est placée) ; « opérateur » et « temps » sont à toi : le programme ne les écrase jamais.

### 3.5 Le lien vers le PDF

| Solution | Pour | Contre |
|---|---|---|
| **A. Un lien vers l'appli**, qui montre le PDF au compte connecté | marche avec ton compte de l'appli, sur PC et téléphone ; le Drive reste fermé | il faut être connecté à l'appli |
| B. Le lien du fichier dans Drive | direct | le Drive de l'appli est fermé : avec ton compte Google personnel, tu tomberais sur « demande d'accès » |

**Retenu : A.**

### 3.6 La reprise de l'historique

| Solution | Pour | Contre |
|---|---|---|
| **A. Tu importes le classeur Excel dans le Sheet** (Fichier → Importer → « Insérer de nouvelles feuilles »), une fois ; l'onglet est renommé ANCIENNES SÉRIES et protégé | aucun programme ; rien ne passe par le dépôt ni par moi ; 5 minutes | l'onglet garde la présentation d'Excel |
| B. Un programme sur ton PC qui nettoie puis envoie | types harmonisés | un outil de plus, pour un onglet qu'on ne fait que consulter |

**Retenu : A.** Pas de renumérotation. **Attention, données personnelles** : cet historique porte des noms d'opérateurs et des temps sur plusieurs années, alors que l'historique du planning est limité à 12 mois. La durée est à décider avec la direction (question 9).

### 3.7 Les préfixes et les types

Deux petits tableaux dans RÉGLAGES ATELIER, que tu modifies toi-même : les préfixes (H Huisseries, M Mobilier, A Autres) et les types (« Huisseries → H », « Étagères → A », avec l'abréviation de chacun pour le planning). Un type inconnu donne « A » : jamais de blocage. Une ancienne page sans type : le serveur le déduit du contenu de la fiche, sinon « Autres ». Je te proposerai une quinzaine de types tirés des écritures les plus fréquentes (question 2).

## 4. C — Les commandes reliées aux séries (après A et B)

> **Mis à jour le 08/12/2026 (tes compléments).** Ce chapitre est remplacé par le plan détaillé `docs/lot16c-plan.md` (version 4) : **un seul suivi des commandes, toutes familles** (onglet COMMANDES), un onglet **FOURNISSEURS**, des **demandes de prix** de matériaux (à essayer) et un **contrat avec tes skills** (`docs/contrat-commandes.md`). **Les lignes ci-dessous ne sont plus le plan** : elles sont gardées pour mémoire (ce que tu avais validé au départ, portes et vitrages seulement). En cas de différence, `docs/lot16c-plan.md` fait foi.

C'est le lot 11.3 du plan du planning, relié aux séries. Trois onglets : **CDE EN ATTENTE**, **COMMANDES**, **CDE REÇUES**.

- Table de règles dans RÉGLAGES ATELIER : « type Huisseries → une commande de portes », « type Châssis vitré → une commande de vitrages ». Réglable.
- À la validation d'une série, la règle crée une ligne dans CDE EN ATTENTE. **Rien n'est envoyé à personne** : c'est une ligne à traiter par toi.
- Tu passes la commande comme aujourd'hui (ton bon, ton mail). Tu notes le **n° de commande** : la ligne passe dans COMMANDES. Tu notes la **semaine de l'ARC**. À la livraison : case **« Reçu »**, la date se met seule, tu tapes le **n° de BL**.
- Sur la ligne de la série : « portes reçues ✓ » ou « en attente S12 ».
- **En rouge** : une série planifiée avant la semaine de livraison de sa commande ; une commande sans ARC 5 jours ouvrés après.
- Tous les 15 jours, la nuit : les commandes reçues passent dans CDE REÇUES.
- Les mêmes garde-fous qu'au 3.2 (lignes jamais déplacées par deux programmes à la fois). Découpage **C1, C2, C3**, avec **un plan détaillé et une maquette avant de construire**.

## 5. F — Les matériaux (à essayer, en dernier)

- Sur la fiche de fab et sur « Nouvelle série » : un petit tableau facultatif « Besoins » (matériau dans une liste, quantité, unité). Exemple : « MDF 19 : 3 panneaux ».
- Onglet BESOINS ; liste des matériaux et **fournisseur de chacun** dans RÉGLAGES ATELIER.
- Onglet **BESOINS À COMMANDER** (un autre nom que l'onglet « À COMMANDER » du suivi des commandes, chapitre 4), refait par une commande du menu : les besoins non commandés, **regroupés par fournisseur**. Tu coches « commandé ». Aucun envoi.
- À revoir au moment de le construire : les demandes de prix (16.C4) et le suivi unique couvrent peut-être déjà ce besoin.
- C'est un essai : après un mois d'usage de A et B, pour voir si les besoins sont vraiment remplis.

## 6. G — Le rangement des modèles (aucun programme)

Règle proposée : **un seul fichier modèle par type de fiche** dans le dossier de l'atelier ; l'ancien part dans un sous-dossier « ANCIENS MODÈLES » (rien n'est supprimé). Pour les placards, je ne peux pas trancher sans voir la V4.1 (question 12).

## 7. Les endroits touchés (A et B)

| Où | Quoi |
|---|---|
| `fiche-fabrication.html` | case « Type de série » ; texte de la case du numéro ; message après l'envoi ; lots A2 et A3 : ouverture d'une fiche à valider, « Valider », « Annuler » |
| `serie.html` (nouvelle page) | « Nouvelle série » pour les conducteurs |
| `index.html` | tuiles « Fiches à valider (n) » et « Nouvelle série » pour les conducteurs |
| `modeles/fabrication.js` | modèle unique du PDF et de l'aperçu : numéro en gros, « demandée par », « validée par », note du conducteur |
| `apps-script/Series.gs` (nouveau), `Documents.gs`, `Api.gs`, `Reglages.gs`, `Stockage.gs` | journal des numéros sous verrou, écriture dans SÉRIES, fiches à valider, reprise des PDF en échec, rappel, PDF servi au compte connecté |
| `planning/Regles.gs`, `Planning.gs`, `Publication.gs` | numéro de série dans une case d'atelier, calcul unique des états, formules des deux colonnes, *Vérifier l'atelier*, installation des onglets, « Créer la semaine suivante » |
| `tests/` | voir 9 ; deux tests existants (« l'appli n'écrit jamais dans le planning ») sont à réécrire : « seulement dans SÉRIES » |
| `docs/`, `CHANGELOG.md`, `DECISIONS.md` | procédure pas à pas, guide des poseurs, guide du conducteur |

Règle des 4 endroits (modèle, écran, aperçu PDF, serveur) : le type et le numéro passent par les quatre.

**Ce qui ne change pas** : les autres fiches ; le brouillon automatique ; l'envoi hors réseau (la fiche attend dans le téléphone ; le numéro est donné quand le serveur la reçoit).

**Les mails** : la fiche d'un poseur ne part plus tout de suite à l'atelier. Par série : 1 mail « à valider » (au conducteur du chantier, à défaut à toi), puis la fiche validée au conducteur, et au chef d'atelier quand tu l'allumes : **2 à 3 destinataires par série**, plus un rappel par jour au plus. Loin des 100 par jour. **Un seul interrupteur** pour le chef d'atelier : une ligne de l'onglet *Réglages* (« Le chef d'atelier reçoit les fiches validées », éteinte) ; la colonne « O » des contacts continue seulement de dire qui il est.

**Le temps de Google (90 minutes par jour)**, à mesurer sur TEST : le calcul des états à chaque frappe (1 à 3 secondes) est compté sur le compte de celui qui tape ; la comparaison de nuit ajoute quelques secondes au programme de publication ; le passage de 10 minutes de l'appli n'ouvre le planning que s'il reste une ligne à écrire.

## 8. Risques et parades

| Risque | Parade |
|---|---|
| Deux séries avec le même numéro | un seul programme numérote, sous verrou, avec son journal ; tests : deux validations simultanées, même fiche validée deux fois, demande rejouée |
| Un trou dans les numéros | numéro pris à la validation seulement ; PDF raté refait par le serveur ; une série annulée garde son numéro, visible |
| L'appli abîme le planning | écriture limitée à SÉRIES, vérifiée par un test ; aucune ligne déplacée ni supprimée |
| Essais de TEST écrits dans le vrai registre | case « environnement » vérifiée avant toute écriture |
| Le planning est en panne ou un onglet a été renommé | la fiche part quand même (numéro, PDF, mail) ; la ligne est écrite plus tard ; alerte à toi |
| Quelqu'un trie le registre ou change un état à la main | ligne retrouvée par sa référence ; *Vérifier l'atelier* compare le journal et le registre ; numéros en double en rouge |
| Une fiche à valider oubliée | tuile avec compteur ; rappel quotidien à toi seul après 2 jours ouvrés |
| Une série validée mais jamais placée | elle reste dans « À planifier » de la semaine en cours, en rouge |
| Le brouillon d'un conducteur écrasé par une fiche à valider | brouillon séparé pour chaque fiche à valider ; au niveau 1 la fiche du poseur n'est pas rechargée dans la page |
| Les anciens numéros en « A » et les nouveaux se ressemblent | écriture différente (question 3) ; historique dans un onglet à part |
| Les 6 minutes de Google | numéro et journal en 1 à 3 secondes, sous verrou ; le PDF se fait après, hors verrou |
| Données personnelles (opérateurs, temps) | même partage nominatif que le planning ; durée de conservation à décider (question 9) ; à ajouter à la note d'information des salariés |

## 9. Tests (tous contre le faux Google et le faux serveur, rien chez Google)

- **Numérotation** : un compteur par préfixe ; deux validations simultanées ; la même fiche validée par deux conducteurs ; demande rejouée ; PDF en échec puis refait par le serveur ; numéro tapé par un téléphone ignoré ; type inconnu ; préfixe ajouté ou mal écrit dans le Sheet.
- **Validation** : poseur, compte désactivé, « sans compte », ancienne page (tous « à valider », aucun numéro, aucun mail à l'atelier) ; conducteur (numéro tout de suite) ; note du conducteur ; annulation ; droits de lecture ; plafond ; rappel.
- **Écriture dans le planning** : aucun autre onglet touché ; aucune ligne déplacée ; textes neutralisés ; ligne retrouvée après un tri ; mauvais environnement refusé ; planning indisponible puis repris ; lot éteint sans la propriété.
- **Planning** : complétion courte ; calcul des états (jour à venir, jour passé, plusieurs cases, collage, effacement, gars retiré, onglet supprimé) ; « Créer la semaine suivante » ne recopie pas une série ; affiche A3 et PDF publié inchangés par les deux colonnes ; taille du texte de l'affiche inchangée.
- **Pages** (Chrome, 375 px et PC, réseau lent, hors réseau) : fiche de fab, écran « à valider », « Nouvelle série », brouillon intact ; niveau 2 : aller-retour sans perte.
- Toutes les séries de tests existantes avant chaque livraison ; une relecture indépendante par lot (serveur, mails et données sont touchés).

## 10. Découpage

| Lot | Contenu | Ce que tu recolles ou envoies |
|---|---|---|
| **16.0** | onglets SÉRIES, SÉRIES FAITES, RÉGLAGES ATELIER ; import de l'historique | le programme du planning |
| **16.A1 + A2**, mis en service **ensemble** | numéro automatique, journal, « Nouvelle série », fiche d'un conducteur numérotée ; fiche d'un poseur « à valider », correction de niveau 1, validation, annulation, mails, rappel | le serveur de l'appli et les pages (un envoi) |
| **16.A3** (si tu le veux) | correction complète de la fiche par le conducteur | le serveur et les pages |
| **16.B** | les deux colonnes des semaines, placement, calcul des états, « faite », masquage à 7 jours | les **deux** programmes du planning |
| **16.C1 + C2**, livrés ensemble | le suivi unique des commandes (toutes familles) et l'onglet FOURNISSEURS — `docs/lot16c-plan.md` | les deux programmes du planning ; le fichier de départ des fournisseurs, préparé une fois dans `_prive/`, que tu relis et colles toi-même |
| **16.C3** | le contrat avec les skills : fichiers « commande » et « arc » — `docs/contrat-commandes.md` ; seulement quand le contrat est accepté et un premier skill prêt | le programme du PC et le programme de publication |
| **16.C4** | les demandes de prix de matériaux (essai), avec sa propre maquette avant | le programme du planning |
| **16.F** | matériaux (essai) | — |

A1 et A2 sont construits et testés l'un après l'autre, mais livrés ensemble : avec A1 seul, les fiches des poseurs n'entreraient pas dans le registre. Chaque livraison : construite contre le faux serveur, relue par un agent indépendant, puis un envoi sur TEST **par toi**, une séance d'essais, puis la production.

## 11. Ce qui doit être en service avant

1. **La fusion du lot 8** (le lien que tu as déjà) : « À propos » affiche 10.1.
2. **Le groupe A en production** (serveur v11.4, appli 10.5) : le lot 16 est construit dessus.
3. **Le planning (lot 11.1)** : pour 16.0 et A, il suffit que le **Sheet « Planning Loué » existe avec son programme** (étape 0 faite : les essais que seul Google peut trancher) ; pour B, il faut aussi le **programme de publication** en service, et que tu te serves vraiment du planning chaque semaine.
4. **Pour C (commandes)** : A et B du lot 16 en service. **Pour C3 en plus** : la tâche planifiée du programme du PC installée (lot 4c), et le lot fusionné dans la branche de ton dossier principal — c'est de là que la tâche lance le programme.
5. Les groupes B et « mail unique » ne sont pas nécessaires avant. Ordre conseillé : groupe A, puis lot 16 (A), puis je reporte le lot 16 dans le groupe B et dans le mail unique, comme pour le lot 15 (les deux touchent le mail de la fiche de fab).

## 12. Ce que la critique indépendante a changé (08/12)

| Elle a trouvé | Ce que j'ai changé |
|---|---|
| Compteur et mémoire des numéros dans un Sheet que tout éditeur modifie : doublons et trous possibles ; planning en panne = fiches bloquées | journal des numéros dans le Sheet de l'appli ; SÉRIES rempli juste après ; identifiant sur chaque demande (3.1) |
| Deux programmes qui déplacent des lignes la nuit sans verrou commun | plus aucune ligne déplacée ni supprimée ; SÉRIES FAITES par formule (3.2) |
| L'état « à la frappe » ne résiste pas à « Créer la semaine suivante », aux collages, aux onglets supprimés | un seul calcul des états, relancé à la frappe, à la demande et la nuit, avec ses règles (3.4) |
| « Corriger dans l'appli » menaçait le brouillon automatique | deux niveaux, brouillon séparé, test d'aller-retour (3.3) |
| Mentions à ne pas mettre dans un dépôt public | retirées |
| Aucun garde-fou TEST / production ; aucun retour arrière | case « environnement » ; lot éteint sans la propriété (3.2) |
| « Semaine souhaitée » doublait le délai déjà saisi | une seule saisie : le délai (2) |
| Le texte complété faisait rétrécir l'affiche ; le « ✓ » dans la case faussait « modifié depuis la publication » | texte court ; gris dans le registre et par formule (3.4) |
| Lien Drive inutilisable avec un compte personnel | lien vers l'appli (3.5) |
| Une série validée jamais placée restait dans un onglet passé | « À planifier » montre aussi les retards, en rouge (2) |
| Deux interrupteurs pour le chef d'atelier ; mails mal comptés | un seul interrupteur ; 2 à 3 destinataires par série (7) |
| A1 sans A2 laissait le registre incomplet | livrés ensemble (10) |

## 13. Mes questions pour toi

| # | Question | Ma recommandation |
|---|---|---|
| 1 | **Corriger quoi ?** L'en-tête et une note du conducteur, ou toute la fiche (cotes, photos) ? | l'en-tête et la note d'abord (A2) ; toute la fiche ensuite (A3) si ça manque |
| 2 | **La liste des types**, et une fiche qui mélange huisseries et autre chose : une série ou deux ? | une quinzaine de types que je te propose à corriger ; **une fiche = une série**, du type que tu choisis |
| 3 | **L'écriture du numéro**, et « repart de zéro » : une fois, ou chaque année ? | « H-0001 », « M-0001 », « A-0001 » (jamais confondus avec les anciens « A 4512 ») ; une seule fois ; après 9 999, le numéro continue à 5 chiffres |
| 4 | **Qui valide ?** Et un compte « Atelier » : validé tout de suite ou à valider ? | tout Conducteur ou Admin valide ; le mail part au conducteur du chantier ; un compte Atelier part « à valider » |
| 5 | **Refuser une fiche** : aller-retour avec le poseur, ou simple annulation ? | annulation avec un motif écrit dans le registre ; tu préviens le poseur toi-même |
| 6 | **« Nouvelle série » au bureau** : l'écran de l'appli (numéro tout de suite), ou une ligne tapée dans le Sheet (numéro dans les 10 minutes) ? | l'écran de l'appli, ouvert par un lien du Sheet |
| 7 | **Une série validée par erreur** : qui l'annule ? | toi ou un conducteur, dans le registre ; le numéro reste, marqué « annulée » |
| 8 | **Qui modifie le Sheet du planning**, et avec quel compte Google ? | toi et les conducteurs, chacun son compte, en partage nominatif |
| 9 | **L'historique** : tout importer, ou seulement 12 mois ? Combien de temps garder opérateurs et temps ? | à décider avec la direction ; à défaut, tout l'historique **sans la colonne opérateur** au-delà de 12 mois |
| 10 | **« Créer la semaine suivante »** ne recopie pas les séries placées : d'accord ? | oui |
| 11 | **Qui remet la fiche validée aux gars de l'atelier** en ce moment ? Et les fiches Excel du bureau, on continue ? | le conducteur qui valide l'imprime ; les fiches Excel continuent, avec le numéro donné par « Nouvelle série » |
| 12 | **Le fichier des placards V4.1** : où est-il ? | garder la plus récente si c'est elle qui sert ; l'autre dans « ANCIENS MODÈLES » |

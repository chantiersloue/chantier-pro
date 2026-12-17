# Planning Loué — mode d'emploi (une page)

Pour Franck et le chef d'atelier. Le planning est un Google Sheets : **un onglet par semaine** (« 2026-S48 »).

## Remplir une case (un gars de la pose, un jour)

| Tu veux | Tu tapes | Tu obtiens |
|---|---|---|
| un chantier toute la journée | `901` puis Entrée | 901 LES TILLEULS |
| deux chantiers dans la journée | `901 + 903` | 901 LES TILLEULS, et dessous 903 LES LILAS |
| deux chantiers, plus vite | `901 903` (deux numéros, une espace) | la même chose |
| trois ou quatre chantiers | `901 + 903 + 920` ou `901 903 920` | les chantiers l'un sous l'autre (4 au plus) |
| **ajouter** un chantier à une case déjà remplie | `+903` | le 903 s'ajoute sous ce que la case contenait |
| **retirer** un chantier d'une case | `-903` | le 903 est retiré, le reste ne bouge pas |
| une absence | `abs` | Absent |
| congés, école, formation, férié | `cong`, `eco`, `for`, `fer` | Congés, École, Formation, Férié |
| une demi-journée d'absence | `1/2 cong + 901` | ½ Congés, et dessous 901 LES TILLEULS |
| autre chose (un client, un SAV) | `Mr DUPONT` | accepté tel quel |

- Le **numéro du chantier est écrit plus petit** que son nom : c'est voulu, pour lire le nom de loin.
- Plus de « ½ » ni de « ¼ » devant les chantiers. La part n'est gardée que devant une **absence** (et devant un texte libre que tu as tapé toi-même, comme « ½ journée chez le client »).
- Un « + » collé dans un texte n'est pas une coupure : `901 R+1` reste « 901 R+1 ». Pour deux chantiers, mets des espaces (`901 + 903`) ou tape deux numéros (`901+903`).
- `+903` et `-903` marchent **une case à la fois** (pas en collant plusieurs cases), à la pose comme à l'atelier. Si la case redevient seulement « 903 » au lieu d'ajouter, c'est que Google a lu « +903 » comme un nombre : tape alors `901 903` (toute la case).
- Tu peux aussi choisir dans la liste de la case. Le petit triangle rouge de Google sur une saisie libre ou sur une case à plusieurs lignes est normal : **rien n'est jamais refusé**.
- **Jamais de mot de santé** (maladie, accident, arrêt…) : écris **Absent**. Une case qui en contient un passe en rouge.

## Le véhicule et les couleurs

- **Colonne A** : le véhicule de la semaine, écrit **en petit** (à la taille des numéros de chantier), dans le planning comme sur l'affiche. **Toute la ligne du gars prend la couleur de ce véhicule**, et sa ligne « véhicule du jour » aussi. Deux gars dans le même véhicule ont la même couleur : on voit les équipes d'un coup d'œil.
- **Ligne « véhicule du jour »**, sous chaque gars : à remplir seulement le jour où il change de véhicule. Ce jour-là, **sa case du jour et la case « véhicule du jour » du dessous prennent la couleur de ce véhicule**, si c'est le véhicule de la semaine d'un autre gars : on voit avec qui il monte. Si ce véhicule n'est celui de personne cette semaine (camion pris pour un jour), les deux cases sont **gris clair**.
- **Une absence** (Absent, Congés, RTT, Récupération, École, Formation, Férié) : la case est **gris foncé**, texte blanc, quelle que soit la couleur du véhicule, à la pose comme à l'atelier. Les deux gris se distinguent d'un coup d'œil : gris foncé = il n'est pas là ; gris clair = il a pris un camion qui n'est à personne.
- **Une demi-journée d'absence avec un chantier dans la même case** (« ½ Congés » et un chantier) : la case **garde la couleur du véhicule**, parce que le gars travaille ce jour-là ; « ½ Congés » reste écrit. Une case qui ne contient **que** des absences (« ½ Congés » seul compris) est gris foncé.

### Le binôme (les gars du même véhicule)

- Les gars qui ont **le même véhicule** forment une équipe. Tu remplis la case de l'un : **le chantier se recopie dans la case du même jour de ses équipiers, si elle est vide**.
- Les **chantiers** et le **texte libre** (un client, « SAV », « essai »…) se recopient. **Jamais une absence** (Absent, Congés, RTT, Récupération, École, Formation, Férié) : celle d'un gars n'est pas celle de son équipier. D'une case mêlée (« ½ Congés » et un chantier), tout est recopié sauf l'absence.
- Tu changes ensuite la case du premier : **l'équipier suit**… sauf si tu as changé sa case à la main entre-temps (elle est alors à toi, le programme n'y touche plus).
- Tu vides la case du premier : celle de l'équipier (recopiée) se vide aussi. Tu mets le premier en congés : l'équipier **garde** ses chantiers.
- L'équipe se lit **jour par jour** : le jour où un gars a un « véhicule du jour », il fait équipe avec ceux de CE véhicule, et plus avec son équipe habituelle. Remplis donc le véhicule du jour **avant** les chantiers ; une case déjà remplie ne change pas quand tu changes le véhicule après coup.
- Une case déjà remplie n'est **jamais** écrasée, même si elle est tapée ou collée au même moment que celle du premier.

## L'atelier

Une case par jour et par gars. Chaque tâche tient sur deux lignes : **la tâche d'abord, le chantier dessous**.

| Tu tapes | Tu obtiens |
|---|---|
| `hui 901` | Huisseries, et dessous 901 LES TILLEULS |
| `hui 901 + prep 903` | Huisseries / 901 LES TILLEULS, puis dessous Préparation / 903 LES LILAS |
| `hui 901 903 gt 920` | Huisseries / 901 LES TILLEULS / 903 LES LILAS, puis Gaines techniques / 920 MAIRIE |
| `hui b12` | Huisseries, et dessous la série B0012 |

- La liste des tâches est dans l'onglet *LISTES*, **colonne K** (Huisseries, Préparation, Gaines techniques, Vantaux GT…). Ajoute les tiennes à la suite : elles sont proposées dès les premières lettres. **Deux lettres suffisent** quand une seule tâche de la liste commence ainsi (`van` → Vantaux GT, `hui` → Huisseries). Un début qui désigne **deux** tâches (`pré` : Préparation ou Prémontage) n'est pas deviné : la case reste telle quelle et « Vérifier la semaine » te demande un mot plus long. Seul un mot qui n'est le début d'aucune tâche devient une tâche hors liste.
- **Plusieurs tâches et plusieurs chantiers dans une case** : chaque mot de tâche ouvre un bloc, les numéros qui suivent sont ses chantiers. Une tâche de plusieurs mots se tape aussi par ses **initiales** (`gt` = Gaines techniques).
- Une tâche qui n'est pas dans la liste (`gaines spéciales 920`) est **présentée comme les autres** : en gras, au-dessus de ses chantiers, avec une majuscule. « Vérifier la semaine » la signale et **propose de l'ajouter à la liste** (menu) : réponds Oui, c'est fait.
- Une tâche qui n'est pas dans la liste est acceptée telle quelle. Le petit triangle rouge de Google sur une case de l'atelier est normal (la case contient deux lignes, la liste n'en connaît qu'une).

## En haut de la semaine

- Le **numéro de la semaine et ses dates** sont centrés au-dessus des cinq jours.
- **Case « Vérifier la semaine »** (ligne 2, à droite de « Publier ») : coche-la. Le programme complète ce qui ne l'est pas, remet les couleurs et l'ordre, puis écrit le résultat à côté : « ✅ Rien à signaler (08/12 à 14 h 05) » ou « ⚠ 3 remarques… ». **Passe la souris sur ce résultat** pour lire la liste. La case se décoche toute seule. Elle ne bloque rien.

### Les séries d'atelier (lot 16)

- **L'onglet SÉRIES** est le registre, et depuis le planning 1.9 un onglet de **suivi** : une ligne par série. L'appli écrit la ligne, le numéro et le lien du PDF. **On n'y remplit que les colonnes sur fond blanc** : l'opérateur, le temps réalisé, « Faite le », la remarque et les deux cases « Portes commandées » / « Vitrage commandé ». Les colonnes grisées sont écrites par le programme (un avertissement s'affiche si on les modifie). Le délai et les heures prévues se changent dans PRÉVISION ATELIER (colonnes « Délai ✎ » et « Heures ✎ »).
- **Placer une série** : dans la case d'un gars de l'atelier, tape son numéro en court, **b12** (ou B12). Le programme complète (« B0012 Huiss. 901 ») et l'état passe tout seul à « planifiée », puis « en cours » le jour venu. Tu peux écrire à la suite (« b12 finir les bâtis ») : la série compte quand même.
- **Placer une série sur plusieurs jours d'un coup** : menu **Placer une série…**. Clique d'abord sur la ligne de la série (onglet SÉRIES), ou sur la case du gars le jour où il commence : le programme te demande seulement ce qui manque (la série, le gars, le jour « 24/11 »). Il te **montre les jours** qu'il va remplir et n'écrit qu'après ton accord. Dans chaque case, il écrit **la tâche puis la série** (« Huisseries » / « B0012 Huiss. 901 »), comme si tu avais tapé « hui b12 » (la série seule si son type n'est pas une tâche de ta liste). Il remplit autant de jours que le **« Reste à placer »** de la série, saute les absences, les congés et les **jours fériés**, et continue sur la semaine suivante **si son onglet existe** (sinon il s'arrête et le dit : crée la semaine, relance). Une case déjà occupée : il te propose de la **sauter** ou d'y **ajouter** la série (elle est écrite au-dessus de ce qui était là, et la journée est partagée à parts égales). Il n'écrit jamais dans le passé. Ensuite, **les cases restent la seule vérité** : tu corriges à la main, tout se recalcule d'après les cases.
- **Le reste à placer** : une série placée **en partie** garde son **reste** en jours (onglet PRÉVISION ATELIER, colonne « Reste (j) »), jusqu'à ce qu'elle soit placée en entier. Le reste se lit aussi dans la dernière colonne de SÉRIES (**jours prévus − jours placés**). Une tâche écrite **juste au-dessus** d'une série (« hui b12 ») est son titre : la journée est celle de la série. Pour compter un autre travail le même jour, écris-le **sous** la série, ou avec sa part (« ½ rangement »). Le **lundi de Pentecôte** est sauté comme un férié tant que la case **« Lundi de Pentecôte travaillé »** de RÉGLAGES ATELIER dit « non » ; écris « oui » si vous le travaillez.
- **Attention aux textes qui commencent par « B » et un nombre** : dans une case d'atelier, « B5 plans » est lu comme la série B0005 (dès qu'elle existe). Écris « plans B5 ». Les anciens numéros (« H12 », « A 9924 ») ne sont plus des séries : ils restent du texte.
- **Un bâtiment « B2 » n'est pas une série** : écris **« bât. B2 »** (ou bâtiment, bloc, cage, hall, étage…) : juste après un de ces mots, le programme ne lit pas un numéro de série. Et « b12 » n'est lu comme une série que si elle existe dans SÉRIES et n'est ni faite ni annulée : « b99 » qui n'existe pas reste un texte. Si une série passe quand même « en cours » par erreur, corrige la case puis remets son état à la main dans l'onglet SÉRIES.
- **À droite de chaque semaine, il n'y a plus rien** (planning 1.6) : les listes « À planifier », « Séries de la semaine » et la charge sont remplacées par l'onglet **PRÉVISION ATELIER** (chapitre suivant). « Vérifier l'atelier » retire les anciennes listes.
- **Une série est finie** : écris la date dans **« Faite le »** (ou choisis « faite » dans la colonne État : la date se met toute seule ; ou tape **x** dans la colonne « Faite ✎ » de PRÉVISION ATELIER). Elle reste **15 jours** dans PRÉVISION ATELIER, **grisée**, puis la quitte ; dans SÉRIES, sa ligne est masquée sept jours après et se lit dans l'onglet SÉRIES FAITES. Date écrite par erreur : efface-la, la série est rouverte. *(planning 1.11)* « Faite le » est maintenant **juste avant les cases de commande** (colonne I) : c'est « Vérifier l'atelier » qui l'y déplace, une fois le serveur v11.12 en place ; il garde l'onglet d'avant dans une copie cachée « SÉRIES copie … ». Si tu fais un retour arrière (`remettreFaiteLeEnColonne15`), la colonne reste à son ancienne place tant que tu n'as pas effacé la case C4 de RÉGLAGES ATELIER.
- **Ne tape jamais un numéro toi-même** dans SÉRIES : demande-le par le lien « Nouvelle série » de l'onglet RÉGLAGES ATELIER, ou tape la série sur la ligne « ➕ » de PRÉVISION ATELIER (chapitre suivant). Ne supprime ni ne déplace une ligne.
- **RÉGLAGES ATELIER** : la liste des types (avec l'abréviation écrite dans le planning), que tu changes toi-même. Ne touche ni à la case « Environnement », ni au préfixe « B » des séries, ni au dernier numéro donné. Toutes les séries portent la même lettre : **B0001, B0002…** ; le type (huisseries, mobilier, gaines…) est une information à part, il ne change pas le numéro.
- **ANCIENNES SÉRIES** : l'historique d'avant, avec ses anciens numéros. On ne fait que le consulter.

### Les commandes (lot 16 C)

**Un seul suivi, toutes familles** (portes, vitrage, panneaux et chants, bois massif, quincaillerie, machines et consommables) : l'onglet **COMMANDES**, une ligne par commande : en haut les commandes en cours, en dessous les commandes reçues. **Aucun programme n'envoie quoi que ce soit à un fournisseur.**

| Tu veux | Tu fais | Le programme écrit |
|---|---|---|
| noter un bon prêt, pas encore envoyé | une nouvelle ligne : fournisseur, famille, chantier ou série, résumé | état **à commander** |
| relier la commande à une série | colonne Série(s) : `b12` (plusieurs : `b12 b13`) | « B0012 », le chantier, la famille et la **semaine du besoin** (celle où la série est placée, sinon sa semaine souhaitée) |
| dire que la commande est partie | colonne Commandée le : la date, ou `a` (aujourd'hui) | état **commandée** |
| noter l'ARC | ARC reçu le : la date ou `a` ; Livraison (ARC) : `2` | « 2027-S02 » ; état **ARC reçu** |
| noter une livraison incomplète | Reliquat : ce qui manque (« 5 panneaux ») ; dans Livraison (ARC), la semaine annoncée du reliquat | état **reçue partiellement** |
| noter la réception | coche **Reçu** ; tape le n° de BL | la date « Reçue le » ; état **reçue** |
| annuler une commande | coche **Annulée** (ne supprime pas la ligne) | état **annulée** |

- **Sans série** (panneaux, quincaillerie…) : choisis le chantier dans la liste (ou tape son numéro, `901`) et tape la **semaine du besoin** (`50`) dans **« Besoin »**, juste avant « État » : sans elle, pas d'alerte « à envoyer ». Avec une série, c'est le programme qui l'écrit.
- **Un ancien numéro de série** (d'avant les numéros B) : tape-le tel quel dans « Série(s) ». Il est gardé, sans lien avec l'onglet SÉRIES. Seul un numéro B absent de SÉRIES, ou mal tapé, est signalé par **Vérifier l'atelier**.
- **L'alerte, en rouge** (une seule à la fois, la plus grave) : *semaine à vérifier* · *remplacée : à annuler* · **en retard** (la semaine de livraison est passée, pas de réception) · *ARC modifié* · **ARC manquant** (5 jours du lundi au vendredi après la commande) · **après le besoin** (livraison prévue après la semaine du besoin) · *à envoyer* (un bon prêt, pas parti, dont le besoin est dans moins de 4 semaines).
- **Une commande sans série, depuis À COMMANDER** (planning 1.26) : sur la ligne **« ➕ »** de « BONS PRÊTS, PAS PARTIS », remplis **Famille** et **Résumé** (obligatoires), et si tu veux chantier, fournisseur, besoin (`3`), série ou ancien numéro, remarque. Tape **« ok »** sur le ➕ : « ⏳ », puis la commande est créée dans COMMANDES, « à commander ». Attends que la ligne se vide avant de taper la suivante. Une ligne à moitié remplie, sans « ok », reste là.
- **Le bon est parti** : coche **« Commandée »** sur sa ligne. La date du jour est écrite dans COMMANDES ; la ligne reste grisée jusqu'à la nuit. Trompé ? Décoche-la le jour même, avant d'avoir complété la commande : la date est retirée. Le reste de la liste est une **copie** : le n°, l'ARC et les corrections se tapent dans COMMANDES (la colonne « Ligne » dit où).
- **Commander une série, en une case** (planning 1.9) : dans **À COMMANDER** (ou dans SÉRIES), coche **« Commandée »** sur sa ligne. Le programme crée la ligne dans COMMANDES : date du jour, famille, chantier, série, résumé (le type à commander et la précision), besoin. Il te reste le **fournisseur** (la semaine de livraison est alors estimée, suivie de « ? ») et le **n° de commande**. Rien n'est envoyé au fournisseur.
- **À COMMANDER** : les séries dont le type demande une commande de portes ou de vitrage et qui n'ont **aucune commande partie** (en rouge : la série est déjà placée), et les bons prêts pas partis. Deux cases par ligne : **« Commandée »** et **« Rien à commander »** (tu as le stock : la série reçoit « sans » dans SÉRIES ; pour revenir en arrière, efface « sans » dans SÉRIES). La colonne **« Type de portes ✎ »** (ou de vitrage) se remplit à la main : liste de choix de RÉGLAGES ATELIER (colonnes U et V), texte libre accepté. À part ces cases, la ligne « ➕ » et la case « Commandée » des bons prêts (planning 1.26), rien ne s'écrit dans cet onglet : le programme le redessine.
- **Case cochée par erreur** : décoche-la tout de suite **dans SÉRIES** : la ligne de COMMANDES est vidée si tu n'y as encore rien tapé. Sinon elle reste (coche « Annulée » sur sa ligne).
- **Les commandes reçues** : coche **Reçu** et tape le **N° BL**. La ligne se grise ; au rangement suivant (chaque nuit, à « Vérifier l'atelier », ou menu **Ranger les commandes**), elle descend **sous les commandes en cours**, la plus récente d'abord. Avec un **reliquat**, elle reste en haut, sur fond orange (« reçue partiellement ») : quand le reliquat est arrivé, efface-le ou écris « ras ». **CDE REÇUES** : l'historique (rien à y écrire). L'onglet CDE À RECEVOIR n'existe plus : les commandes en cours sont le haut de COMMANDES.
- **Dans SÉRIES** : le rappel court (« ▸ ARC reçu S02 ») est dans deux colonnes tout à droite ; dans PRÉVISION ATELIER, la colonne Alerte dit « ⚠ matériel ». **« ⚠ »** : la série est placée dans le planning alors que sa commande n'est pas partie, pas confirmée, en retard, ou annoncée après.
- **Trois mois** après la réception (quinze jours après une annulation), la ligne est **masquée** (jamais supprimée). Menu **Afficher toutes les commandes** pour tout revoir.
- **Rien n'est jamais refusé** : un fournisseur ou une famille hors liste, une série inconnue sont acceptés, et dits par **Vérifier l'atelier**.
- **Tu tapes pendant que le programme calcule ?** Ta frappe gagne toujours : le programme n'écrit pas sur une ligne que tu viens de changer, il la reprend au calcul suivant (une ou deux secondes).
- **Les 23 titres de COMMANDES** (ligne 1, à ne pas changer) : Commandée le · Fournisseur · Famille · Chantier · Série(s) · Résumé · N° devis · N° cde fournisseur · ARC reçu le · Livraison (ARC) · Besoin · État · Alerte · Reçu · Reçue le · N° BL · Reliquat · Bon · Annulée · Remarque · Réf. · Séries (ne pas modifier) · Signal (ne pas modifier).
- **À ne pas faire dans COMMANDES** : supprimer ou déplacer une ligne, trier l'onglet, modifier la ligne de titres, écrire dans État, Alerte et les trois dernières colonnes. **Ne tire pas et ne colle pas un bloc par-dessus des lignes masquées** : affiche d'abord toutes les commandes.
- **FOURNISSEURS** : une ligne par fournisseur (familles séparées par une virgule, contacts, adresse mail, téléphone, mode de commande — bon joint, texte du mail, site ou devis signé —, délai habituel, « à consulter » pour les demandes de prix). Tu le tiens à jour toi-même ; il sert de liste de choix à COMMANDES. Titres à ne pas changer : Fournisseur, Famille(s), Contact(s), Adresse mail, Téléphone, Mode de commande, Délai habituel (semaines), À consulter, Remarque.
- **RÉGLAGES ATELIER** : colonnes H et I, les types qui demandent une commande de portes ou de vitrage ; colonne K, la liste des familles (« Portes » et « Vitrage » doivent garder ces noms) ; case N6, le délai de l'alerte « à envoyer » ; colonne P, la liste des chantiers (une formule : ne rien y écrire).
- **Archiver les commandes** (quand **Vérifier l'atelier** dit que l'onglet approche de sa limite — pas avant plusieurs années) : menu **Afficher toutes les commandes** ; clic droit sur l'onglet COMMANDES → Dupliquer, renomme la copie « COMMANDES 2026 » ; puis, dans COMMANDES, supprime à la main les lignes **reçues** de l'année finie.

- **La vue allégée (planning 1.11)** : dans COMMANDES, les colonnes « N° devis », « Alerte » et « Bon » sont **cachées** (pas supprimées : les programmes et le point du lundi les lisent toujours). **« Reçu »** est juste après « État », large, en vert. Une commande **en retard** a sa ligne en rouge et son état en rouge gras. **Planning 1.13** : l'alerte se lit dans la case « État », en mots courts, après l'état : « commandée — ⚠ ARC manquant », « ARC reçu — ⚠ livraison après le besoin », « ARC reçu — ⚠ en retard »… Elle est **affichée**, pas écrite : si tu cliques sur la case, la barre de formule ne montre que « commandée » (les listes et les autres programmes lisent toujours ce mot-là). Le point du lundi liste aussi les livraisons après le besoin. Pour revoir une colonne cachée : sélectionne les colonnes voisines, clic droit, *Afficher les colonnes* ; elle reste affichée.

### La prévision de charge, le point du lundi, la boîte des commandes (lot 17)

- **Prévision de charge** : pour chaque série, le programme compte les heures à partir des quantités écrites par la fiche de fab et de **ta table des temps** (onglet RÉGLAGES ATELIER, colonnes R et S). Les huisseries sont comptées par **Pd** (la profondeur de l'huisserie : la case « Section » de la fiche, sinon le Pd calculé d'après le support) : « 8x90 + 4x68 ». Les **châssis et les portes vitrées** sont comptés au vitrage : « 6v » = 6 vitrages, multipliés par la ligne **« vitrage »** de la table (heures par vitrage) ; ces heures s'ajoutent à celles des huisseries de la série. Une ligne dont le Pd ou le nombre de vitrages manque (« 3x? », « ?v ») : la série est dite **sans heures**, jamais un chiffre inventé. Tu peux corriger les deux cases dans SÉRIES, ou à la validation de la fiche dans l'appli.
- **Portes à oculus** : sur la fiche de fab, nature **« À oculus »** et, dans la case « Vitrages ou oculus », le **nombre d'oculus par porte**. Les heures = oculus × ta valeur de la ligne **« oculus »** de la table des temps (à côté de la ligne « vitrage »). Sans le nombre : la série est « sans heures » et **Vérifier l'atelier** le dit ; rien n'est compté d'office. **Section écrite « 90x57 » ou « 57x90 »** : le Pd est le plus grand des deux nombres ; s'ils sont trop proches pour décider (« 68x65 », « 90x70 »), la ligne est signalée.
- **Vérifier l'atelier** liste les séries **sans heures** et la raison (nombre de vitrages ou d'oculus manquant, Pd illisible, ligne de la table sans heures…).
- **Qui voit la charge** : ce Sheet n'est partagé qu'avec **l'encadrement** (toi, le chef d'atelier, la direction). La charge n'est **jamais** sur l'affiche A3 ni dans le PDF publié pour les gars, et le programme ne compare jamais le prévu et le réalisé **par personne**. Ne partage pas ce Sheet plus largement.
- **Point atelier du lundi** : menu **Point atelier : aperçu** pour le lire quand tu veux (aucun mail ne part). Le mail du lundi matin ne part que si la case de RÉGLAGES ATELIER dit « oui » **et** si la case **« adresses qui le reçoivent »** (juste dessous) contient au moins une adresse — plusieurs adresses séparées par des virgules, 5 au plus ; une fois par semaine. C'est toi qui écris ces adresses, dans le Sheet.
- **Boîte des commandes** : éteinte tant que ses deux dossiers ne sont pas réglés. Allumée, le passage de nuit inscrit dans COMMANDES les fichiers déposés par le programme du PC ; un ARC ne remplace qu'une case vide ou une semaine estimée par le programme (« 2027-S03 ? »), jamais un texte que tu as tapé.
- Le détail des réglages : `docs/essais-atelier.md`.

### L'onglet PRÉVISION ATELIER (planning 1.6)

C'est là que se pilote l'atelier : **une ligne par série à faire**, **une colonne par jour ouvré des 24 prochaines semaines**, et en haut **la charge de chaque gars** (jours pris / jours disponibles). Image et explications : `docs/prevision-atelier-plan.md`.

- **Placer** : tape **l'initiale du gars** dans la case du jour, sur la ligne de la série (« b » ; deux gars : « b+t »). Tu peux copier-coller ou tirer la poignée sur plusieurs jours. **Retirer** : efface la case. **Changer de gars** : tape l'autre initiale.
- **Initiale grise = reçue ; initiale noire = écrite** (planning 1.9). Dès ta frappe, l'initiale passe en majuscule, en gris, sur la couleur du gars : le programme l'a reçue. Elle devient noire quand la série est écrite dans la semaine. Tu peux taper plusieurs cases à la suite sans attendre : elles sont toutes prises. Une initiale encore grise après une demi-minute n'a pas été prise : elle est effacée à la saisie suivante, retape-la ; le témoin en haut dit « ⏳ 1 case(s) en attente ».
- **Ne déplace pas une case en la glissant ou par couper-coller** : efface la case de départ et tape l'initiale dans la case d'arrivée.
- **N'ajoute et ne retire aucune colonne ni aucune ligne** dans cet onglet (le programme le voit, refuse la saisie et redessine l'onglet).
- **Semaine déjà créée** : la série est écrite tout de suite dans la case du gars (« Huisseries » / « B0012 Huiss. 901 »). **Semaine pas encore créée** : le placement est **gardé**, et écrit dans la semaine quand tu fais « Créer la semaine suivante ».
- **Dans l'autre sens** : ce que tu tapes, déplaces ou effaces dans une case d'atelier d'une semaine se relit tout seul ici. **L'onglet de la semaine fait foi.**
- **Le mot de la tâche part avec la série** (planning 1.9) : quand une série est retirée d'une case, le mot de sa tâche juste au-dessus (« Huisseries ») est retiré aussi, sauf s'il sert encore : une autre série ou un chantier écrit dessous. Un autre texte que tu as tapé au-dessus d'une série (« SAV Dupont ») et une tâche tapée seule ne sont jamais touchés. « Créer la semaine suivante » ne recopie plus un mot de tâche sans sa série.
- **Le titre écrit dans la semaine dépend du type (planning 1.11)** : au-dessus d'une série, le programme écrit « Huisseries », « Gaines techniques » ou « Vantaux GT » pour ces trois types, et **« Préparation »** pour tous les autres (Plinthes, Divers, Tablettes…). Tu changes ce titre type par type dans RÉGLAGES ATELIER, colonne **« Titre écrit dans la semaine »** (J). **Deux séries du même titre le même jour chez un gars : le titre est écrit une seule fois**, les séries dessous. « Vérifier l'atelier » liste les titres restés seuls (sans rien dessous) et ne les retire **que si tu réponds Oui**. À savoir : si tu as tapé toi-même « Préparation » seul dans une case, puis placé une série de ce titre le même jour, le mot devient le titre de la série et part avec elle ; et si tu changes un titre dans la colonne J, les anciens titres déjà écrits dans les semaines ne sont pas refaits.
- **Dans les colonnes de gauche, seules celles marquées « ✎ » se tapent** : Désignation, Délai, Heures, Faite. Le reste et la charge sont écrits par le programme (une frappe y est effacée).
- **Refusé, avec un message en bas de l'écran** : un jour passé (corrige dans l'onglet de sa semaine), un jour férié, un **vendredi** tant que le réglage « Fabrication à l'atelier le vendredi » est à « non », un gars absent toute la journée, une initiale inconnue, une case qui a déjà 3 travaux.
- **Deux séries le même jour pour un gars** : c'est permis et rien ne le signale (les deux lignes s'affichent normalement). La charge compte ce jour une seule journée.
- **Couleurs** : une couleur par gars ; fond **jaune vif** = la semaine du délai ; fond **orange pâle** = la fenêtre de fabrication (ci-dessous) ; initiale **rouge** = placée après le délai ; gris clair = jour férié ou vendredi sans fabrication ; ligne **gris moyen** = série faite ; bleu foncé = la semaine en cours.
- **L'initiale et la couleur de chaque gars sont fixes (planning 1.10)** : elles sont écrites dans l'onglet **SALARIÉS**, colonnes **« Initiales à l'atelier »** et **« Couleur à l'atelier (1 à 8) »**, par le menu **Vérifier l'atelier**. Tu peux les changer : deux gars qui commencent par la même lettre → « Ba » et « Be » (ou « B » et « Be ») ; la couleur → un numéro de 1 à 8 (bleu, vert, orange, violet, rose, turquoise, olive, brun clair). Puis **relance « Vérifier l'atelier »** : une frappe dans SALARIÉS ne redessine rien toute seule. Deux gars : « ba+be ». Un nouveau gars reçoit la plus courte initiale libre (« B », sinon « Ba ») et la première couleur libre : celles des autres ne bougent plus, et celles d'un intérimaire reparti lui restent réservées.
- **Jusqu'à 8 gars à l'atelier (planning 1.10)** : une ligne de charge par gars, en haut. Les titres restent figés.
- **La largeur d'un jour suit son contenu (planning 1.10)** : toutes les colonnes de jours font la même largeur, sauf celle d'un jour où une case porte plus de 4 caractères (deux gars dont l'un a une initiale à deux lettres : « +Ba+Be »). Cette colonne-là seulement s'élargit, juste ce qu'il faut, quelques secondes après la frappe ; elle reprend sa largeur d'avant quand la case est vidée. **Planning 1.24** : une largeur que tu règles toi-même reste, à gauche comme dans les jours et dans SÉRIES ; « Vérifier l'atelier » n'y touche plus. Un jour que tu as réglé trop étroit s'élargit quand même si deux initiales longues y arrivent, puis revient à ta largeur.
- **Renfort à l'atelier (planning 1.10)** : menu **Renfort à l'atelier…** — le nom d'un poseur ou d'un intérimaire, puis « 3 » (la semaine 3 seule) ou « 3 à 5 ». Il a sa ligne à l'atelier **ces semaines-là seulement**, et ne compte dans la charge que ces semaines-là. Après, le poseur retrouve sa ligne de pose et son véhicule habituel ; l'intérimaire s'en va. Pour changer ses semaines : relance le menu sur lui (une semaine qui n'est plus dans le renfort lui rend sa ligne de pose). Pour arrêter avant : relance le menu sur lui et tape « 0 ». Le menu refuse un gars qui est déjà à l'atelier sans renfort noté : c'est un gars de l'atelier. **Rien n'est jamais effacé** : si sa ligne porte encore quelque chose, elle est laissée et le message le dit. Les semaines passées ne changent pas (c'est l'historique). Pendant son renfort, un poseur n'a plus de ligne de pose : il ne reçoit pas de chantier dans l'appli. Le renfort est noté dans SALARIÉS, colonne « Renfort à l'atelier » : pour garder le gars à l'atelier pour de bon, efface cette case.
- **Les alertes (planning 1.12 : plus de colonne Alerte, pour voir plus de semaines)** : une série qui a une alerte a sa case **N° en couleur** (planning 1.17 : la couleur de l'alerte la plus grave — **orange** en retard (« après délai », « délai passé », « en retard sur le délai », ou une « ⏳ » refusée / qui attend depuis la veille), **rouge clair** matériel, **violet clair** sans délai, **bleu moyen** sans heures, **gris** non versé ; la légende est en haut de la grille, à gauche) ; passe la souris dessus (ou clique) pour lire la **note** : « ⚠ après délai », « ⚠ en retard sur le délai » (il ne reste plus assez de jours avant la semaine du délai), « ⚠ matériel » (placée avant l'arrivée de sa commande), « ⚠ sans heures », « ⚠ non versé », « ⚠ sans délai » (la série n'a pas de semaine souhaitée : elle est en bas de son type). Le **témoin** en haut à droite garde le résumé. Les colonnes Qté, Heures, Jours, Reste et Faite sont plus étroites, en petits caractères : la grille montre environ 13 jours de plus.
- **Le délai** (planning 1.12) : « 51 », « s51 » ou une date se lisent comme **la semaine 51 la plus proche** (en décembre 2026 : 2026-S51), dans la grille comme dans SÉRIES, où il est réécrit au bon format (« 2026-S51 »). Une année tapée en entier est gardée (« 2027-s51 » devient « 2027-S51 ») ; si elle est à plus de 43 semaines, « Vérifier l'atelier » demande de vérifier l'année. Dans la grille, une semaine d'une autre année que la plus proche s'écrit « 27-S51 ». Un délai illisible (« bientôt ») reste dans SÉRIES tel que tu l'as tapé, la série passe « sans délai » et c'est dit.
- **« Cdt ✎ » (planning 1.18)** : la colonne du conducteur se tape sur toutes les lignes (séries numérotées, « ⏳ », prévues). Une **liste** propose les conducteurs des chantiers ; un autre prénom est accepté. Ta saisie va dans la colonne **AG « Conducteur (tapé dans le planning) »** de SÉRIES et passe avant le conducteur du chantier (celui de l'appli, colonne « Conducteur » de LISTES, recopiée la nuit) ; **efface-la** : celui de l'appli revient. Sur la ligne « ➕ », tape le conducteur dans sa première case : elle devient « **➕ P** » (le signe reste devant, c'est lui qui repère la ligne ; pas de liste sur cette case) et « ok » l'écrit avec la série. Sans conducteur tapé, la série prend celui de son chantier.
- **Colonnes Type et Désignation (planning 1.11)** : le **type** de la série a sa colonne (Huisseries, Gaines techniques, Plinthes…) ; **« Désignation ✎ »** ne montre plus que la **précision** (bâtiment, étage, zone, « aménagements », « portes vitrées »…). La précision vient de la case « Bâtiment / Étage / Zone » de la fiche de fab (ou de la case « Précision » de « Nouvelle série ») ; tu la tapes ou la corriges ici, elle est gardée dans la colonne « Précision » de SÉRIES et n'est jamais remplacée par l'appli. **Planning 1.25** : dans SÉRIES, elle se lit aussi dans la case **« Type »** (« Huisseries — Bât. A »). Elle y est affichée, pas écrite : la barre de formule ne montre que « Huisseries ».
- **Une ligne de titre par type (planning 1.22)** : « HUISSERIES », « GAINES TECHNIQUES »… Les séries sans numéro (« ⏳ », « prévue ») sont dans le groupe de leur type, après les séries numérotées, rangées par délai (planning 1.23). Rien ne s'écrit sur un titre : ce que tu y tapes est retiré. La poignée passe par-dessus : les séries du dessus et du dessous sont remplies, le titre reste.
- **L'ordre des lignes (planning 1.11)** : les séries sont regroupées **par type**, puis rangées par délai dans chaque type (« sans délai » en bas de son type). L'ordre des types est celui de la liste de RÉGLAGES ATELIER ; pour le changer, écris un nombre dans la colonne **« Ordre dans la prévision »** (F) : 1 en premier. La grille se redessine tout de suite.
- **La fenêtre de fabrication (planning 1.11)** : pour chaque série qui a un délai et un reste à placer, les jours **nécessaires** (son « Reste (j) », pour un gars) sont colorés en **orange pâle**, comptés à rebours depuis la semaine qui **précède** celle du délai, sans les fériés, les vendredis sans fabrication ni les jours déjà pris par cette série. Quand tu places des jours, la fenêtre se réduit. S'il ne reste plus assez de jours d'ici là : « ⚠ en retard sur le délai ».
- **Noter une série faite d'ici (planning 1.11)** : colonne **« Faite ✎ »**, tape **x** (aujourd'hui) ou une date (« 12/11 »). C'est écrit dans « Faite le » de SÉRIES. Efface la case : la série est rouverte. Une date future est refusée.
- **Taper une nouvelle série ici (planning 1.11)** : la dernière ligne commence par **« ➕ »**. Tapes-y le **chantier** et le **type** : une **liste déroulante** les propose, et elle se réduit pendant que tu tapes (planning 1.12). Un chantier qui n'est pas dans la liste (SAV, travail ponctuel) est **accepté tel quel**, sans numéro de chantier, avec un petit avertissement. Puis, si tu veux, la désignation, le délai, la **quantité** (gardée depuis la 1.17) et les heures. Tape enfin **ok** dans sa colonne **N°** : la série est créée d'un coup. Elle s'affiche juste au-dessus, avec **« ⏳ »** et quatre caractères à la place du numéro (« ⏳a3f9 ») : **c'est l'appli qui donne le numéro** : il arrive tout seul en 10 à 20 minutes, ou plus vite par le bouton **Numéroter les séries tapées dans le planning** de la page Séries de l'appli.
  - **Planning 1.24** : après **ok**, « ⏳ » s'affiche et la ligne passe en gris tout de suite. Quelques secondes plus tard, une ligne « ➕ » vide est prête dessous : tu peux taper la série suivante sans attendre que la grille soit rangée. Si tu commences à la taper juste en dessous avant, elle passe sur la nouvelle ligne « ➕ ». Si un message dit que ton « ok » n'est pas pris, rien n'a été créé : retape-le.
  - **Elle se place tout de suite (planning 1.12)** : tape les initiales dans ses jours, comme pour une autre série. La grille les montre et la charge les compte aussitôt. **Planning 1.13** : dans une semaine déjà créée, la case du gars porte tout de suite le titre et la ligne « **⏳a3f9 LE CHANTIER — Bât. A** » (chantier et désignation). Une semaine pas encore créée garde le jour dans PLACEMENTS À VENIR et l'écrit, de la même façon, quand tu la crées. Quand le numéro arrive, il remplace « ⏳a3f9 » dans la grille, et dans les semaines la ligne « ⏳… » devient « B0015 Pl. … » au calcul suivant du planning (une frappe, l'ouverture de l'onglet ou « Vérifier l'atelier ») ; le reste de la case ne bouge pas, rien n'est perdu. Ne retape pas la ligne « ⏳… » à la main : c'est le programme qui l'écrit et qui la remplace. « Créer la semaine suivante » ne la recopie pas.
  - **Planning 1.17** : tant qu'elle attend, sa **désignation, son délai, sa Qté et ses heures** se modifient ici, comme pour une série numérotée (cases blanches). Le chantier, le type et « Faite » attendent le numéro. Rare : si le numéro arrive pendant que tu effaces sa désignation, le serveur peut la remettre ; retape-la.
  - **Une série PRÉVUE (planning 1.17)** : tape **prévue** (ou **p**) dans N° de la ligne « ➕ » au lieu de **ok**. La série est notée **sans numéro**, gardée aussi longtemps qu'il faut : sa case N° dit « **prévue a3f9** » sur fond **vert pâle**. Elle se modifie (désignation, délai, Qté, heures), se place avec les initiales, et ses jours comptent dans la charge ; elle compte aussi dans « Reste à placer » (ses heures moins ses jours placés). **Planning 1.18** : ses colonnes « Jours » et « Reste » se remplissent comme pour une série numérotée (51 h → 7,5 jours ; chaque jour placé fait baisser le reste) ; pareil pour une « ⏳ ». Dans les semaines, elle s'écrit comme une « ⏳ ». Elle n'est **pas** dans le point du lundi ni dans l'appli tant qu'elle n'est pas lancée. **Pour la lancer** : tape **ok** dans sa case N° : elle devient « ⏳a3f9 » (ses jours restent) et reçoit son numéro comme les autres. **Pour l'annuler** : efface sa case N°. 40 séries prévues au plus. « Placer une série… » ne marche qu'avec une série numérotée : pour une prévue, tape les initiales.
  - Pour l'annuler avant son numéro : efface son **« ⏳ »** dans la colonne N°. Ses jours déjà placés sont retirés, et le message le dit.
  - Si le serveur la refuse (type inconnu) ou si elle attend depuis la veille, sa case N° est orange et sa note dit pourquoi : corrige la ligne dans SÉRIES, le numéro viendra au passage suivant. Deux séries du même chantier et du même type **sans désignation** : la seconde est refusée tant que la première attend (mets une désignation). Vingt séries au plus peuvent attendre en même temps.
- **Vendredi sans fabrication (planning 1.7)** : onglet RÉGLAGES ATELIER, case **« Fabrication à l'atelier le vendredi : oui ou non »**, posée à **« non »** par « Installer les séries d'atelier ». À « non » : le vendredi ne compte pas dans les jours disponibles (4 jours par semaine et par gars), sa colonne est grise, « Placer une série » le saute, une initiale tapée un vendredi est refusée. **Ce qui est déjà écrit un vendredi reste là et reste compté** (une semaine passée, un vendredi travaillé par exception que tu tapes dans l'onglet de la semaine) : la charge montre alors « 5/4 ». Écris « oui » pour une période où l'atelier fabrique le vendredi : tout revient au prochain calcul (ou menu **Vérifier l'atelier**). Le **lundi de Pentecôte** se règle de la même façon, sur la ligne du dessus ; les autres jours fériés ne sont jamais travaillés.
- **En haut à droite, le témoin** : « Rien à signaler. » ou « ⚠ 2 écart(s) : … ». Un écart = un placement gardé qui n'a pas pu être écrit dans sa semaine (le gars n'y est pas, la case est pleine), ou une série annulée encore écrite dans une case. Rien n'est effacé tout seul : corrige, puis menu **Vérifier l'atelier**.
- **La charge** : une case compte au plus pour sa journée. Une série de 3 jours écrite un seul jour = 1 jour pris, 2 jours dans « reste à placer ».
- **Menu « Placer une série… »** : marche aussi d'ici (curseur sur la ligne de la série ; ou plusieurs cases de jours sélectionnées), et continue dans les semaines pas encore créées.
- **L'onglet PLACEMENTS À VENIR** (caché) garde les placements des semaines pas encore créées. N'y touche pas, sauf pour effacer une ligne signalée en écart.

## Le menu « Planning Loué » (sur PC)

| Commande | Ce qu'elle fait |
|---|---|
| **Vérifier la semaine** | la même chose que la case, avec la liste des remarques dans une fenêtre |
| **Affiche A3 : vérifier, préparer, imprimer** | en un geste : vérifie la semaine, refait l'onglet « AFFICHE A3 », puis ouvre **la fenêtre d'impression du navigateur**, déjà réglée en A3 paysage : il reste à cliquer **Imprimer**. S'il y a des remarques, elles s'affichent d'abord, avec le bouton **Imprimer l'affiche**. **À refaire après chaque changement** |
| **Vérifier l'atelier (séries, commandes)** | relit les cases de l'atelier, met à jour les états du registre, remet une formule effacée ou cassée (onglet SÉRIES FAITES), **redessine PRÉVISION ATELIER**, écrit dans leur semaine les placements gardés, retire les anciennes listes à droite des semaines, et liste ce qui est à regarder (numéro inconnu, numéro écrit deux fois, écarts de PRÉVISION ATELIER…). Pour les commandes : refait le calcul, masque les lignes reçues depuis 15 jours, liste chaque alerte, et relit FOURNISSEURS |
| **Afficher toutes les commandes** | remontre les lignes masquées de COMMANDES (jusqu'à la nuit suivante) |
| **Point atelier : aperçu** | le texte du point du lundi, dans une fenêtre ; aucun mail ne part |
| **Placer une série…** | remplit les cases d'un gars de l'atelier pour une série, sur le nombre de jours qui reste à placer ; montre le résultat avant d'écrire (voir « Les séries d'atelier ») |
| **Comparer prévu / réalisé…** | à la demande : mesure le temps réel par huisserie de chaque tranche d'épaisseur d'après les séries faites, dans l'onglet PRÉVU-RÉALISÉ ; une case « Appliquer » par ligne écrit la valeur dans RÉGLAGES ATELIER (voir « Comparer prévu / réalisé ») |
| **Créer la semaine suivante** | un nouvel onglet avec les mêmes gars, véhicules et chantiers, **et les mêmes largeurs de colonnes**. Les absences du **calendrier des absences** y sont écrites (planning 1.19) ; les autres absences, congés et fériés ne sont pas recopiés |
| **Ajouter un gars… / Retirer un gars…** | dans la semaine ouverte **et les suivantes**, à sa place alphabétique. Les semaines passées ne changent pas |
| **Calendrier des absences (créer ou compléter)** | crée l'onglet de l'année scolaire (« CALENDRIER 2026-2027 ») avec tous les gars de SALARIÉS ; relancé, il ajoute les gars qui manquent, sans rien retirer. Voir « Le calendrier des absences » |
| **Calendrier : ajouter l'année suivante** | crée l'onglet de l'année scolaire suivante, vide (les dates changent chaque année : rien n'est recopié) |
| **Renfort à l'atelier…** | un poseur ou un intérimaire à l'atelier pour quelques semaines (« 3 », « 3 à 5 ») ; « 0 » pour terminer. Voir « L'onglet PRÉVISION ATELIER » |
| **Ranger les onglets** | remet les onglets dans l'ordre, cache les anciennes semaines et les onglets techniques, pose les couleurs, refait la page ACCUEIL. Fait tout seul chaque nuit et à chaque nouvelle semaine |
| **Afficher les onglets cachés** | remontre les onglets techniques (LISTES, SALARIÉS, RÉGLAGES ATELIER…) ou tous les onglets cachés. Ils seront cachés de nouveau la nuit suivante |

### Comparer prévu / réalisé (planning 1.10)

Un menu, **à la demande seulement** : rien ne se calcule tout seul, et rien n'est changé dans RÉGLAGES ATELIER sans ton clic.

- **Ce qu'il lit** : les séries dont **« Faite le »** est dans la période et qui ont un **« Temps réalisé (heures) »** dans SÉRIES. **Le temps réalisé est le total de la série, tous gars confondus** (si deux gars y ont passé 6 h chacun, c'est 12). La colonne « Opérateur » n'est **jamais** lue : le résultat ne dit pas qui a fait quoi.
- **La période** : le menu demande « Depuis quelle date ? ». Vide = les 6 derniers mois ; `01/06/2026` = depuis ce jour ; `01/06/2026 - 30/09/2026` = une période fermée.
- **Le calcul (planning 1.10, ta méthode)** : toutes les séries comptent, même celles qui mélangent deux épaisseurs (les palières 68 + 158).
  1. Pour chaque série : **prévu** = ses quantités × les valeurs actuelles de RÉGLAGES ATELIER ; **rapport** = réalisé ÷ prévu.
  2. Pour chaque ligne des temps (une tranche, le vitrage, l'oculus) : la moyenne des rapports des séries qui la contiennent, chacune comptant pour les heures prévues de cette ligne.
  3. **Valeur proposée = valeur actuelle × ce rapport.** Tu peux le refaire à la main.
- **Plusieurs tours** : le calcul part des valeurs actuelles. Après avoir appliqué, **relance le menu** : l'écart qui reste se réduit à chaque tour. Applique ensemble les lignes d'un même calcul.
- **« Dont séries de cette seule ligne »** : combien de séries n'ont que cette épaisseur, et ce qu'elles donnent à elles seules (heures ÷ quantité). Une série « huisseries + vitrages » n'y est pas comptée : elle a deux lignes. C'est le contrôle : si elles sont assez nombreuses et s'écartent de plus de 10 % de la valeur proposée, la ligne le dit.
- **« Jamais vue seule »** : une ligne qui n'apparaît que dans des séries mélangées. Sa valeur proposée suit le rapport de ces séries, mais le partage entre les lignes vient des valeurs actuelles. Avec seulement des palières dans la même proportion, le partage entre 68 et 158 ne se corrige jamais : il faut quelques séries d'une seule épaisseur.
- **Une ligne sans valeur actuelle** (réglage vide) : mesurée sur les séries qui n'ont qu'elle. Pour le vitrage et l'oculus, à défaut : une **estimation** (le temps de la série, moins ses autres lignes à leur valeur actuelle), montrée **sans case** si l'échantillon est petit.
- **Les séries écartées** sont listées en bas, avec leur numéro et la raison : sans épaisseur (Divers, Plinthes…), sans temps réalisé, temps ou date illisible, série mélangée dont une ligne n'a pas de valeur actuelle. Corrige-les dans SÉRIES et relance le menu.
- **Le résultat** est dans l'onglet **PRÉVU-RÉALISÉ** (refait à chaque lancement, caché la nuit avec les onglets techniques) : la ligne, la valeur actuelle, la valeur proposée, l'écart, le nombre de séries, dont celles de cette seule ligne, la quantité, le mini et le maxi (sans numéro de série), les avertissements : « ⚠ échantillon trop petit » sous 5 séries ou 30 unités, « ⚠ très loin de la valeur actuelle », « ⚠ à vérifier (faute de frappe ?) » avec le numéro de la série en cause — le seul cas où un numéro est montré.
- **Appliquer** : coche la case de la ligne. La valeur proposée est écrite dans RÉGLAGES ATELIER, cette ligne seulement ; les séries **ouvertes** reprennent leurs heures prévues avec la nouvelle valeur (les séries faites gardent les leurs). La case ne marche que **le jour du calcul**, et refuse si le réglage ou les tranches d'épaisseur ont changé entre-temps (« relance le menu »). **Pour revenir en arrière** : retape l'ancienne valeur dans RÉGLAGES ATELIER (elle est restée écrite dans la colonne « Valeur actuelle » du résultat).
- **Ce qui n'est pas lu** : l'onglet ANCIENNES SÉRIES (pas de quantités), et le type de la série (une série de portes écrite « 8x75 » compte comme des huisseries de 75).

### Les onglets (planning 1.3)

- **Ordre**, de gauche à droite : ACCUEIL, la semaine en cours, la semaine suivante, SÉRIES, COMMANDES, À COMMANDER, AFFICHE A3, puis le reste.
- **ACCUEIL** : une page de liens. Clique sur un nom pour aller à l'onglet. Plus bas, **les onglets techniques** (cachés) ont chacun une **case à cocher** : coche-la, l'onglet s'affiche et s'ouvre ; modifie-le à volonté, il sera caché de nouveau au passage de nuit. N'écris rien d'autre sur cette page : elle est refaite par le programme.
- **Cachés** : les semaines passées depuis plus d'une semaine, et les onglets techniques (LISTES, SALARIÉS, APPLI, ABSENCES, HISTORIQUE, RÉGLAGES ATELIER). Le rangement ne supprime rien. **Comme depuis la première version**, le passage de nuit recopie dans HISTORIQUE les semaines de plus de deux mois, puis retire leur onglet ; les lignes d'HISTORIQUE de plus de 12 mois sont effacées.
- **Si tu avais déjà un onglet ACCUEIL à toi**, le programme n'y touche pas et te le dit : renomme-le pour avoir la page de liens.
- **RÉGLAGES ATELIER est caché lui aussi** (lien « Nouvelle série », temps par épaisseur, interrupteur du point du lundi) : menu **Afficher les onglets cachés** quand tu en as besoin. Pour ajouter un chantier, une tâche ou un nom court dans LISTES : menu **Afficher les onglets cachés**, fais ta modification ; l'onglet se recachera tout seul la nuit.
- **Couleurs des onglets** : bleu = le planning (semaines, affiche, accueil) ; orange = l'atelier et les commandes ; gris = technique.
- Un onglet que tu as créé toi-même n'est ni caché ni coloré : il est seulement rangé après les autres.

### Le raccourci clavier de l'affiche (à régler une fois)

1. **Extensions → Macros → Importer une macro**.
2. Sur la ligne **menuAffiche**, clique **Ajouter la fonction**, puis ferme.
3. **Extensions → Macros → Gérer les macros**.
4. Sur la ligne *menuAffiche*, tape un chiffre (par exemple **1**), puis **Mettre à jour**.

Ensuite : **Ctrl + Alt + Maj + 1** prépare l'affiche et ouvre la fenêtre d'impression. **Sur un clavier français (AZERTY), c'est le 1 du pavé numérique** (à droite du clavier) qui marche, pas celui de la rangée du haut.

### Imprimer l'affiche

- Dans la fenêtre d'impression : choisis l'imprimante, vérifie **A3** et **Paysage** (ils sont demandés par le programme ; l'imprimante doit avoir du papier A3), puis clique **Imprimer**. La petite fenêtre se ferme toute seule.
- Les couleurs des véhicules ne sortent pas ? Dans la fenêtre d'impression : **Plus de paramètres** → coche **Graphiques d'arrière-plan** (Chrome s'en souvient).
- Sur l'affiche : les chantiers sont **en gras**, leur numéro en petit ; deux chantiers le même jour sont **l'un sous l'autre** ; à l'atelier, la tâche est **au-dessus** de son chantier, comme dans le planning. Tout tient toujours sur **une** feuille.
- **Toutes les lignes des gars ont la même hauteur** (celle de deux lignes de texte). **Une seule taille de texte pour toutes les cases normales** : à la pose, celle des prénoms (un chantier ou deux, c'est pareil) ; à l'atelier, celle d'une case de trois lignes (la tâche et deux chantiers). Le texte n'est plus petit que dans une case qui ne tient pas (trois chantiers, un nom très long), et dans cette case seulement. Une case de l'atelier vraiment trop chargée (cinq lignes ou plus, en général) est **condensée** en dernier recours : une ligne par tâche. « Vérifier la semaine » signale une case **trop chargée** (texte trop petit pour être lu).
- Le jour où un gars change de véhicule, sa case a la **couleur de ce véhicule** (gris clair si le camion n'est à personne), et le nom du véhicule est écrit **en petit, en bas de la case**, comme sous la case dans le planning. Une absence est **gris foncé**, comme dans le planning.
- **Pour un texte plus gros** : donne un **nom court** aux chantiers dont le nom est long (onglet *LISTES*, colonne C). Un nom trop long pour sa colonne réduit le texte de sa case.
- Rien ne s'ouvre, ou la feuille sort mal ? Dans la petite fenêtre, clique **ouvre le PDF A3** et imprime ce PDF (c'est l'ancienne façon ; elle marche toujours).

La première fois, Google demande une **autorisation de plus** pour ce programme : « afficher du contenu dans des fenêtres ». C'est cette petite fenêtre, rien d'autre : le programme ne touche toujours que ce Sheet.

### Les largeurs de colonnes

Règle-les à la main comme tu veux : **le programme n'y touche plus**, et la semaine suivante les reprend. Les hauteurs de lignes, elles, sont réglées par le programme selon ce qui est écrit dans les cases.

## Publier pour les gars

1. Coche **Publier pour les gars** (case B2, en haut de la semaine).
2. Dans les 10 minutes : le PDF est dans l'appli (tuile *Planning*), la case se décoche, et à côté tu lis **« Publié le 20/11 à 16 h 10 »**.
3. Tu modifies la semaine après ? L'état affiche **« ⚠ Modifié depuis la publication… »** : les gars voient encore l'ancienne version. **Recoche Publier.**
4. Pour annuler avant la publication : décoche.

Publie la semaine en cours et, dès qu'elle est prête, la suivante. Le lundi, le PDF de la semaine finie disparaît tout seul de l'appli.

## Le calendrier des absences (planning 1.19)

Pour les absences **connues d'avance** (formation, école des apprentis, congés posés, RTT, récupération) : ce ne sont pas des demandes à valider dans l'appli, tu les tapes une fois pour toute l'année.

- **L'onglet** : menu **Calendrier des absences (créer ou compléter)**. Un onglet par année scolaire, du lundi de la semaine du 1er septembre au vendredi de fin août. Une ligne par gars (pose et atelier), une colonne par jour ouvré. Les jours fériés sont gris (et les vendredis sans fabrication, sur les lignes de l'atelier).
- **Les codes** : **F** Formation, **E** École, **C** Congés, **R** RTT, **Rc** Récupération, **A** Absent. Une demi-journée : **½F** (ou « 1/2 F », « F/2 »). Les minuscules marchent (« f » devient « F »). La liste de choix de la case les propose. La poignée de recopie marche : tape « E » le lundi et tire jusqu'au vendredi.
- **Un code inconnu** (« zz ») n'est pas refusé : il est dit (petit message en bas à droite) et ne compte pas.
- **Ce que fait le planning** :
  - **PRÉVISION ATELIER** : la charge en tient compte tout de suite, et une initiale tapée un jour d'absence est refusée (« Paul M. est en formation ce jour-là »). « Placer une série » saute ces jours-là.
  - **Une semaine pas encore créée** : « Créer la semaine suivante » écrit l'absence dans la case du gars, à la place du chantier recopié (une demi-journée s'ajoute en haut de la case).
  - **Une semaine déjà créée** : l'absence n'est écrite que dans une **case vide**. Une case déjà remplie n'est **jamais écrasée** : un message te le dit, à toi de voir. Effacée du calendrier, l'absence est retirée de la case si elle y est seule (la case reste vide : le chantier recopié à la création n'est pas remis).
  - Les jours passés ne bougent jamais.
- **Une semaine déjà publiée** qui change : recoche **Publier** (le message le rappelle).
- **Un gars renommé** dans SALARIÉS : renomme-le aussi dans le calendrier (colonne A) ; ses dates ne comptent que sous le nom écrit dans les semaines. Le menu signale les noms qui ne sont plus dans SALARIÉS.
- **Chaque année** (en juin ou juillet) : menu **Calendrier : ajouter l'année suivante**. Un onglet terminé depuis plus de 12 mois est signalé par « Vérifier l'atelier » : supprime-le (données personnelles).
- **N'insère pas de colonne** dans le calendrier : les dates de la ligne 3 désignent les jours. Si c'est arrivé, c'est dit : annule (Ctrl+Z) ou supprime la colonne en trop. En attendant, les absences déjà prises en compte restent comptées.
- Une demande d'absence **acceptée dans l'appli** n'a pas à être tapée ici : elle continue de s'inscrire toute seule (et l'emporte sur le calendrier le même jour).
- L'onglet caché **CALENDRIER (lu par le programme)** est refait à chaque saisie : n'y touche pas.

## Les absences acceptées par la direction (lot 14)

- Une demande d'absence **acceptée** s'inscrit toute seule dans les cases du gars : « Congés », « École », « Formation », sinon « Absent ». Dans la nuit, et toujours juste avant une publication.
- Une **demi-journée** s'ajoute dans la case (« ½ Congés », en haut pour le matin, en bas pour l'après-midi) **sans rien retirer** : s'il y avait deux chantiers ce jour-là, retire toi-même celui qui saute.
- L'onglet ***ABSENCES*** en tient le journal : ce qui a été inscrit, ce qui était écrit dans la case avant, et **ce qui reste à inscrire à la main** (gars sans compte de l'appli dans *SALARIÉS*, dates illisibles).
- Tu peux corriger une case après coup : elle ne sera pas réécrite.
- Une semaine déjà publiée où une absence vient s'inscrire affiche « ⚠ Modifié depuis la publication » : recoche **Publier**.

## À ne pas faire

- Ne supprime pas la **colonne H** (cachée) : c'est le repère des programmes. Si un onglet devient « illisible » : Fichier → Historique des versions → restaurer.
- Ne renomme pas un onglet de semaine. N'ajoute pas de ligne à la main : passe par *Ajouter un gars*.
- Ne modifie pas les onglets *APPLI* et *ABSENCES*, ni les colonnes A à D de *LISTES* : ils sont écrits par le programme.

## Si quelque chose ne va pas

| Tu vois | Ce que ça veut dire |
|---|---|
| « ⚠ Pas encore publié (…) : nouvel essai dans 10 minutes » | Google a eu un raté : attends. Au 3e échec la case se décoche : recoche plus tard, ou dépose le PDF à la main dans le dossier *Planning* |
| « ⚠ Onglet illisible, pas publié : la ligne 14 (« … ») n'est pas une ligne du planning » | quelque chose a été tapé sous le tableau : efface cette ligne. S'il dit que les repères ont été effacés : restaure l'onglet (historique des versions) |
| « ⚠ Trop tôt » | tu as coché « Publier » sur une semaine à plus de 5 semaines : recoche plus tard |
| La colonne **Cdt** est vide, ou *LISTES* dit « ⚠ conducteurs : … » (case N1) | lance `verifierPublication` (projet de publication) : sa ligne « Conducteurs » remplit la colonne P tout de suite, ou dit pourquoi elle ne peut pas (classeur lu, colonne lue) |
| `verifierPublication` dit « N° des chantiers : colonne E … vide » | le planning lit le N° au début du nom (« 901-NOM »), mais l'appli a besoin de la colonne E de l'onglet *Chantiers* : recopie la formule de la ligne du dessus (elle est dans `production-planning.md`, encadré 1.21) |
| *LISTES* dit « gardés, mais absents de l'appli » (case N1) | ces chantiers sont dans ton planning mais pas dans l'onglet *Chantiers* : crée-les dans l'appli, ou vide leur ligne dans *LISTES* |
| Un chantier renommé dans l'appli garde son ancien nom dans le planning | c'est voulu (tes séries et tes semaines portent ce nom) : change-le toi-même dans *LISTES*, colonne B |
| Dans *LISTES*, « ⚠ pas mise à jour le … » | la liste des chantiers n'a pas pu être relue dans l'appli : l'ancienne est gardée ; elle se remettra à jour la nuit suivante, ou coche « Mettre à jour maintenant » |
| Un chantier manque dans la liste | il n'a pas de numéro dans l'onglet *Chantiers* de l'appli, ou il est « Terminé » |

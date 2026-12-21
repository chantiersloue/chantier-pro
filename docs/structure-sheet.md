# Structure du Google Sheet ChantierPro

> Ne mets ici QUE les noms des onglets et des colonnes, jamais de vraies données : ce fichier est public.
> Un exemple complet (avec 2 lignes fictives) est dans `\_prive/exemple-sheet.xlsx`.

## Onglet « Chantiers »

|Colonne|Titre|À quoi ça sert|Exemple fictif|
|-|-|-|-|
|A |NOM|NOM DES CHANTIERS|CHANTIERS TEST 1|
|B|REFERENCE|LIEU DU CHANTIER|LIEU TEST 1|
|C|STATUT|?||
|D|Conducteur|Pré-remplit le champ conducteur des fiches|DUPONT|
|E||||

**Lot 2 (9a)** : colonnes ajoutées après D (titres écrits par `preparerOngletsLot2`) :

|Colonne|Titre|À quoi ça sert|
|-|-|-|
|E|N°|Numéro du chantier (celui des dossiers MEGA)|
|F|Nom court|Utilisé dans le nom des PDF s'il est rempli|
|G|Adresse|Affichée dans « Mes chantiers »|
|H|Client||
|I|Architecte||
|J|Date « Terminé »|Remplie toute seule par le serveur quand le statut passe à « Terminé », effacée s'il change (lot 5) ; une date saisie à la main est gardée. Sert à la purge (30 jours après)|
|K|Chemin MEGA|Dossier du chantier dans MEGA|

Statut (C) : liste En préparation / En cours / Terminé (avertissement seulement). Un chantier « Terminé » n'apparaît plus dans « Mes chantiers » des poseurs.

## Onglet « Utilisateurs » (lot 2)

|Colonne|Titre|Rempli par|
|-|-|-|
|A|Identifiant (minuscules, chiffres, - ou _)|Franck|
|B|Nom (liste de l'onglet Contacts)|Franck|
|C|Rôle : Poseur / Conducteur / Atelier / Admin|Franck|
|D|Actif (case)|Franck|
|E|Réinitialiser le mot de passe (case)|Franck coche, l'appli décoche|
|F|Mot de passe provisoire|l'appli (effacé à la première connexion)|
|G|Provisoire valable jusqu'au|l'appli (48 h)|
|H|Déconnecter ses téléphones (case)|Franck coche, l'appli décoche|
|I|Tous les chantiers (case)|Franck|
|J|État|l'appli|

Les empreintes des mots de passe ne sont **pas** dans le Sheet (Propriétés du script, `COMPTE_<identifiant>`).

## Onglet « Accès chantiers » (lot 2)

Ligne 1 : « Chantier », « Remarque (appli) », puis un identifiant de poseur / atelier par colonne. Une ligne par chantier, une case par personne. Lignes et colonnes ajoutées par l'appli, jamais supprimées.

Lot 12 : quand le réglage « Tous les comptes ouvrent tous les chantiers » est allumé, la case B1 affiche « CASES SANS EFFET SUR LES ACCÈS » ; les cases sont gardées telles quelles (éteindre le réglage leur rend leur effet). Une case cochée met encore le chantier, une fois, dans « Mes chantiers » de la personne.

## Onglet « Réglages » (lot 12 — créé par `installerLot12Test` / `installerLot12Production`)

|Colonne|Titre|Contenu|
|-|-|-|
|A|Réglage|« Tous les comptes ouvrent tous les chantiers »|
|B|Allumé|**Une case à cocher.** Cochée : tout compte actif voit et ouvre tous les chantiers. Décochée (livraison) : chacun voit ses chantiers cochés|
|C|État (écrit par l'appli)|« Allumé depuis le … » / « Éteint depuis le … », mis à jour dans les 10 minutes|

- La case agit **tout de suite** (elle est lue à chaque demande d'un téléphone).
- Tout ce qui n'est pas « une seule ligne à ce nom, case cochée » vaut **éteint** : un texte (« oui »), la ligne en double, la ligne renommée, l'onglet absent. « VRAI » tapé à la main dans la case devient une case cochée (Google Sheets le transforme) : cela allume.
- Toute personne qui peut modifier le Sheet peut cocher la case.
- Ne change pas le texte de la colonne A.

## Onglet « Planifiés » (lot 12 — créé par l'appli au premier passage, quand le planning existera)

Une ligne par gars et par chantier où il a été planifié : Compte, N° du chantier, Chantier, Série commencée le (lundi), Dernière semaine planifiée (lundi), Mis à jour le. En colonne H, « À voir » : ce que l'appli a ignoré dans le planning (compte inconnu, numéro qui n'est pas celui d'un seul chantier en cours — un chantier « Terminé » qui porte le même numéro ne compte pas —, plus de 4 chantiers nouveaux pour un gars). **Écrit par l'appli seulement** ; ne rien y modifier.

- **Propriété du script `PLANNING_SHEET_ID`** : l'identifiant du Sheet « Planning Loué ». Tant qu'elle n'existe pas, l'appli ne lit aucun planning et cet onglet n'est pas créé.
- **Propriété `PLANIF_ETAT`** : ce que l'appli retient d'une lecture à l'autre (semaines déjà lues, mails d'alerte déjà envoyés). Ne pas la modifier.
- L'appli **lit** l'onglet « APPLI » du planning ; elle n'écrit **jamais** dans le planning.

## Onglet « Intervenants » (lot 2, 9a)

Chantier, Nom, Société, Lot / fonction, Mail, Téléphone, Mis à jour le. Vide pour l'instant : la transmission des intervenants par les skills a été abandonnée le 13/11/2026 (D9b-5). La note de réunion (lot 8) laissera ajouter les intervenants à la main.

## Onglets techniques du lot 2

- **Sans compte** : fiches et lectures reçues sans compte pendant la période de transition.
- **Envois**, colonne G **Auteur (compte)**. Depuis le lot 15, la colonne F **Détail** porte, pendant le traitement d'un relevé d'huisseries, une **marque d'étape** (« étape : PDF », « étape : rangé ») ; à la fin, elle dit aussi où sont les photos si le PDF est parti sans elles. Ne pas modifier cette colonne à la main.

## Onglet « Signalements » (lot 7 — créé par `installerLot7Test` / `installerLot7Production`)

Une ligne par signalement, écrite par l'appli. **Seule la colonne M (Statut) se modifie à la main** (liste déroulante).

| Col. | Contenu | Exemple |
|---|---|---|
|A|Numéro (celui de la fiche ; sert à ne jamais écrire deux fois le même)|fiche-…|
|B|Reçu le (heure du serveur)|12/11/2026 14:07|
|C|Chantier| |
|D|Auteur (identifiant du compte, vérifié par le serveur ; vide si « sans compte »)|poseur01|
|E|Auteur (nom affiché)| |
|F|Type : Casse / Manquant / À recommander|Casse|
|G|Urgence : Bloquant / Cette semaine / Pas urgent|Bloquant|
|H|Repère|Porte P12|
|I|Commentaire| |
|J|Photos (nombre ; elles sont dans le PDF)|1|
|K|Atelier prévenu : Oui / Non|Non|
|L|Remarque de l'appli (par exemple : aucun chef d'atelier dans Contacts)| |
|M|**Statut** : À traiter / Commandé / Livré / Clos|À traiter|
|N|Statut modifié par l'appli le| |
|O|Statut modifié par l'appli par| |
|P|Mail à la réception : envoyé / reporté / envoyé et reporté / aucun (« en cours » si le traitement a été coupé avant le mail : le téléphone réessaie)|envoyé|
|Q|Saisi le (date et heure du téléphone)|12/11/2026 14h05|

- Le PDF de chaque signalement est rangé dans le dossier du chantier, sous `05 - CHANTIER/SIGNALEMENTS`.
- Un statut tapé à la main hors de la liste est lu « À traiter » par l'appli. Les colonnes N et O ne parlent que des changements faits dans l'appli.
- Tu peux trier ou filtrer l'onglet : l'appli retrouve chaque signalement par son numéro, pas par sa position.
- Les colonnes de texte (numéro, chantier, auteur, repère, commentaire…) sont au format « texte brut » : un repère « 1/2 » n'y devient pas une date.
- Le chef d'atelier prévenu par la case « Prévenir l'atelier » est le contact (ou les contacts) dont la colonne **ChefAtelier** de l'onglet *Contacts* vaut `O`.

## Onglets « Notes », « Notes historique », « Notes vues » (lot 3 — créés par `installerLot3Test` / `installerLot3Production`)

La liste des choses à faire de chaque chantier. Écrits par l'appli seulement. Tu peux les trier et les filtrer.

**Notes** — une ligne par élément de liste :

| Col. | Contenu |
|---|---|
|A|Numéro (sert à ne jamais écrire deux fois le même élément)|
|B|Chantier (le nom de l'onglet *Chantiers*)|
|C|Texte (une seule ligne)|
|D|Fait : Oui / vide|
|E|Créé le (heure du serveur)|
|F|Créé par : nom (identifiant du compte)|
|G|Texte modifié le|
|H|Texte modifié par (identifiant) : sert au chiffre rouge « nouveau »|
|I|Coché le|
|J|Coché par : nom (identifiant)|

**Notes historique** — le filet de sécurité : une ligne **par geste**, jamais affichée dans l'appli.

| Col. | Contenu |
|---|---|
|A|Le (heure du serveur)|
|B|Numéro de l'élément|
|C|Chantier|
|D|Geste : création / modification / modification en même temps / coché / décoché|
|E|Ancien texte (pour une modification)|
|F|Nouveau texte (création, modification)|
|G|Par (nom)|
|H|Par (identifiant du compte)|

« modification en même temps » : la personne a corrigé un texte que quelqu'un d'autre venait de changer ; sa version a remplacé l'autre, et les deux sont dans cet onglet.

**Notes vues** — la dernière visite de chaque personne sur chaque chantier (pour « nouveau ») : Identifiant, Chantier, Vue le.

- **L'appli ne supprime jamais rien.** Pour faire disparaître pour de bon un élément écrit par erreur : supprime sa ligne dans l'onglet *Notes* (toi seul). Sinon, coche-le.
- **Chantier renommé dans l'onglet *Chantiers*** : sa liste reste sous l'ancien nom. Remplace-le aussi dans la colonne B de l'onglet *Notes* (Édition → Rechercher et remplacer, dans cette feuille seulement).
- Ne modifie rien d'autre à la main dans ces trois onglets.

## Onglet « Comptes rendus » (lot 8 — créé par `installerLot8Test` / `installerLot8Production`, ou à la première note)

Une ligne par note de réunion reçue, écrite **en une fois** par l'appli. Un compte rendu se désigne par sa **date de réunion** (il n'a pas de numéro).

|Colonne|Titre|Contenu|
|-|-|-|
|A|Numéro de fiche|Créé par le téléphone ; sert à ne jamais compter deux fois la même note|
|B|Chantier|Le nom de l'onglet *Chantiers* (ou le nom tapé, si le chantier est hors liste)|
|C|N° du chantier|Colonne E de l'onglet *Chantiers*, s'il est rempli|
|D|Date de la réunion|Telle qu'elle est sur la note (jj/mm/aaaa)|
|E|Objet||
|F|Rédigé par|Le nom affiché sur la note|
|G|Compte qui a envoyé|« Nom (identifiant) », vérifié par le serveur, ou « sans compte »|
|H|Nom du PDF|Le fichier rangé dans Drive|
|I|Reçu le|Heure du serveur|
|J|Remarque de l'appli|« chantier hors liste », « reçu après le compte rendu du … »…|
|K|Texte de la note|**Lot 8d**, colonne posée par `installerLot8dTest` / `installerLot8dProduction`. Le texte saisi dans la note (20 000 caractères au plus ; au-delà il est coupé, et le dit). Sert au récapitulatif des notes du chantier|

- Colonnes de texte en « texte brut » ; une formule tapée dans l'objet ou un nom reste du texte.
- **Ne change pas la ligne de titres.** Si elle change, l'appli n'écrit plus rien dans l'onglet : les notes partent quand même (PDF et mails), mais sans ligne ici, et Franck reçoit un mail (un par jour au plus). Remets les titres : tout reprend.
- Tu peux trier l'onglet : l'appli retrouve une note par son numéro de fiche, jamais par sa place.
- **Aucune adresse de destinataire** n'est gardée ici. Les **photos** ne sont pas gardées ici : elles sont dans le PDF. Le **texte** de la note est gardé en colonne K depuis le lot 8d (avant : dans le PDF seulement).
- **Colonne K (lot 8d)** : tant qu'elle n'existe pas, le serveur ne garde aucun texte et ne fait aucun récapitulatif. **Changer son titre arrête le récapitulatif** (les notes partent comme avant) ; remettre « Texte de la note » le fait reprendre. Un texte qui commence par « = », « + », « - » ou « @ » est précédé d'une apostrophe : il reste du texte, jamais une formule.
- **Propriété du script `RECAP_A_REFAIRE`** (lot 8d) : la liste des chantiers dont le fichier « RÉCAPITULATIF DES NOTES - … » est à refaire au prochain passage de 10 minutes. Elle se vide toute seule ; ne pas la modifier.
- Sur la copie TEST seulement, les colonnes K à N portaient encore les titres des points (lot 8c, retiré le 19/11/2026 avant toute mise en production). Elles sont vidées par la porte de service (`viderColonnesPoints`) avant l'installation du lot 8d, qui a besoin de la colonne K.
- **Deux chantiers de même N°** : le récapitulatif (lot 8d) ne les mélange jamais ; il suit alors chaque chantier par son nom exact.

## Onglet « Demandes » (lot 10a-1 — créé par `installerLot10Test` / `installerLot10Production`, ou à la première demande)

Une ligne par demande « À commander » ou « Outil en panne » d'un poseur (petit matériel : visserie, consommables, outillage). Aucun chantier.

|Colonne|Titre|Contenu|Exemple fictif|
|-|-|-|-|
|A|Date|Heure d'arrivée au serveur. **C'est elle qui décide du récapitulatif**, pas l'heure du téléphone|17/11/2026 10:02|
|B|Poseur|Le nom du **compte** qui a envoyé (jamais saisi)|Poseur A|
|C|Type|« À commander » ou « Outil en panne »|À commander|
|D|Quoi|80 caractères au plus|Vis 4×40|
|E|Quantité|30 caractères au plus ; pour un outil en panne : la précision (facultative)|2 boîtes|
|F|Commandé|**Case à cocher, posée par l'appli sur chaque nouvelle ligne. C'est la seule colonne que Franck remplit.** Cochée : le poseur voit « ✓ Commandé »|☐|
|G|Récapitulatif du|Vide = pas encore partie dans un mail. Sinon la date du mail (jj/mm/aaaa), écrite par l'appli|17/11/2026|
|H|Compte|Identifiant du compte (technique)|poseura|
|I|N° de fiche|Créé par le téléphone ; sert à ne jamais noter deux fois la même demande (technique)||

- **Le mail** : du lundi au vendredi, au premier passage du réveil des 10 minutes après 15 h 45 (heure de Paris), toutes les lignes dont la colonne G est vide partent dans un mail à Franck, puis la date est écrite en G. Réglages : `DEMANDES_HEURE_LIMITE` et `DEMANDES_FIN_ESSAIS` dans `apps-script/Config.gs`.
- Case cochée **avant** le mail : la ligne y figure quand même, avec « (déjà commandé) ».
- Une cellule F **sans case** (colonne refaite à la main) est tolérée : « oui », « x », « ok » comptent comme cochée.
- **Ne change pas la ligne de titres et ne déplace pas les colonnes.** Sinon l'appli ne lit et n'écrit plus rien ici : les demandes attendent dans les téléphones, le mail ne part pas, et Franck reçoit un mail d'alerte (un par jour au plus). Remets les titres : tout repart, rien n'est perdu.
- **Ne vide pas la colonne G à la main** : la ligne repartirait dans le prochain mail.
- Tu peux **trier** l'onglet et **supprimer** une ligne (demande faite par erreur) : l'appli retrouve une demande par son N° de fiche, jamais par sa place.
- Colonnes de texte en « texte brut » ; une formule tapée dans « Quoi » reste du texte.
- 30 demandes par compte et par jour au plus.
- Deux réglages techniques sont gardés dans les Propriétés du script (pas dans le Sheet) : `DEMANDES_PASSAGE` (le dernier jour dont le récapitulatif est fait) et `DEMANDES_REPORT` (un récapitulatif qui n'a pas pu partir avant 17 h 30).

## Onglet « Articles » (lot 10a-2 — facultatif ; créé vide par `installerLot10Test` / `installerLot10Production`)

La liste des articles que Franck propose à **tous** les poseurs pendant la frappe, sur la page « À commander ». **Une seule colonne, un article par ligne.**

|Colonne|Titre|Contenu|Exemple fictif|
|-|-|-|-|
|A|Article|Le nom de l'article, comme tu veux le voir écrit dans les demandes. 80 caractères au plus (le reste est coupé)|Vis 4×40|

- **Facultatif** : vide ou absent, tout marche (les poseurs ont quand même les propositions tirées de leurs propres demandes).
- **500 articles au plus** : les 500 premiers sont proposés (lus dans les 2 000 premières lignes). `verifierConfig` le dit si la liste est trop longue.
- **L'ordre compte** : quand plusieurs articles conviennent, ceux du haut sont proposés d'abord (3 propositions au plus).
- **Doublons retirés tout seuls** : « Vis 4×40 », « vis 4x40 » et « VIS 4 X 40 » ne font qu'un (le premier écrit est gardé).
- La première ligne « Article » est un titre : elle n'est pas proposée. Tu peux la retirer.
- Lignes vides et formules en erreur : ignorées. Une formule tapée ici n'est jamais exécutée dans les téléphones : c'est du texte.
- La liste n'est donnée qu'aux **comptes connectés**. Un téléphone la reçoit à l'ouverture de « À commander » (avec du réseau), seulement si elle a changé, et la garde pour le hors réseau.
- Tu peux trier, vider ou supprimer l'onglet : rien ne casse.

## Le point du vendredi (lot 10b) : ce qu'il lit, sans rien écrire

Le mail du vendredi ne crée et ne modifie aucun onglet. Il **lit** :

|Onglet|Ce qui est lu|Si l'onglet manque|
|-|-|-|
|*Signalements*|« Reçu le », Chantier, Auteur, Type, Urgence, Statut. **La ligne de titres doit rester celle de l'appli**|la partie dit « indisponible »|
|*Mails en attente*|les lignes au statut « en attente » et leur date|« rien à signaler »|
|*Stockage*|les cellules « Place utilisée » et « Mesurée le » (lignes 2 et 3)|« pas encore mesurée »|
|*Envois*|les fiches au statut « erreur » ou « en attente de photos », reçues depuis 30 jours|« rien à signaler »|

- Sa mémoire est dans les Propriétés du script (pas dans le Sheet) : `VENDREDI_POINT` (en service ou non, dernier vendredi réglé, date du dernier mail parti).
- Un mail abandonné (pas parti avant 18 h) laisse une ligne dans l'onglet *Journal* : fiche « point du vendredi », statut « abandonné ».

## Onglet « Installation » (outillage)

Bilan des fonctions d'installation (`installerLot7…`, `controlerInstallationLot2`) : date, lot, environnement, mode, ligne du bilan. Les 50 dernières lignes sont gardées. Peut être supprimé sans risque.

## Onglet « Prise de Cote »

Une ligne par placard relevé, écrite par la fiche « Prise de cotes ». Les titres de la ligne 1 sont anciens et décalés : **c'est la position des colonnes qui compte**.

|Colonne|Contenu|
|-|-|
|A|Référence de la fiche|
|B|Chantier|
|C|Bâtiment|
|D|Auteur|
|E|Date|
|F|N° du logement|
|G|Pièce|
|H|Hauteur de façade (mm)|
|I|Largeur entre plinthes (mm)|
|J|Largeur en haut de façade (mm)|
|K|Longueur de l'aménagement (mm)|
|L|Profondeur de l'aménagement (mm)|
|M|Côté de la penderie|
|N|Hauteur de plinthe (mm)|
|O|Sol|
|P|Socle|
|Q|Commentaires|
|R|Reçu le (heure du serveur)|

Aucun skill ne lit cet onglet (la règle 5 du contrat `docs/contrat-skills.md` a été abandonnée le 13/11/2026).

## Onglet « Partages Plans » (lot 4b — créé par `listerPartagesPlans`)

État des lieux, écrit par la fonction `listerPartagesPlans()` (à lancer dans l'éditeur Apps Script) : les fichiers et dossiers **encore partagés par lien** dans les dossiers `Plans` des chantiers, depuis le retrait de la tuile « Plans ». La fonction ne modifie rien dans le Drive ; chaque nouvelle liste remplace la précédente. L'onglet peut être supprimé sans risque : il est recréé au lancement suivant.

|Colonne|Contenu|
|-|-|
|A|Chantier|
|B|Chemin dans le dossier du chantier (« Plans › sous-dossier »)|
|C|Nom du fichier ou du dossier|
|D|Élément : fichier ou dossier|
|E|Type de partage (« toute personne disposant du lien — lecture »…)|
|F|Modifié le (jj/mm/aaaa)|
|G|Identifiant Drive (pour retrouver l'élément)|

Aucun skill ne lit cet onglet. À ne pas confondre avec « Partages (lot 0) », qui sert au retour arrière du lot 0.

## Onglets « Stockage », « Purges », « Purges détail » (lot 5 — créés par `installerLot5Test` / `installerLot5Production`)

Remplis par le serveur. Franck ne coche que les deux cases de l'onglet *Purges* ; il peut trier les lignes (le serveur les retrouve par leur clé), mais ne doit rien modifier d'autre (Google l'avertit s'il essaie). Si une ligne de titres est changée, le serveur n'y lit et n'y écrit plus rien, et prévient Franck par mail.

### « Stockage »

Le haut de l'onglet (lignes 1 à 12) : le titre en colonne A, la valeur en colonne B.

|Ligne|Titre (colonne A)|Valeur (colonne B)|
|-|-|-|
|1|Stockage du compte Google|L'état en une phrase : « Tout va bien : 41 % (alerte à 80 %) », « Attention : 82 % », « URGENT : 96 % », « Mesure en cours : 12 dossier(s) sur 31 »|
|2|Place utilisée|En Go, sur 15 Go, et en %|
|3|Mesurée le|Date de ce chiffre|
|4|D'où vient ce chiffre|Service avancé Drive, ou DriveApp (à comparer avec one.google.com/storage)|
|5|Dont Drive|Connu seulement avec le service avancé Drive|
|6|Dont Gmail et Photos|idem|
|7|Dont corbeille de Drive|idem|
|8|Dossiers de l'appli|Poids et nombre de fichiers mesurés, date du dernier tour complet (ou « Mesure en cours »)|
|9|Chantiers en cours|Nombre de chantiers au statut « En cours » (objectif de Franck : 35 à 40)|
|10|Poids moyen d'un chantier en cours|Après un tour de mesure complet seulement ; vide si les données manquent|
|11|Place pour d'autres chantiers|« À ce rythme, place pour environ n chantiers en cours de plus avant 80 % » (calcul prudent : chaque nouveau chantier compté une fois et demie le poids moyen)|
|12|À savoir|Rappel fixe : les mails envoyés restent dans Gmail, qui compte dans les 15 Go|

Le tableau : titres en ligne 14, une ligne par dossier de chantier à partir de la ligne 15.

|Colonne|Titre|Contenu|
|-|-|-|
|A|Chantier|Nom du chantier (plusieurs noms si un dossier est noté pour plusieurs chantiers) ; ou une ligne d'ensemble : « Dossiers techniques », « Dossiers de la racine rattachés à aucun chantier », « Chantiers sans dossier », « Reste du compte »|
|B|Statut|Celui de l'onglet *Chantiers*|
|C|Date « Terminé »|Celle de l'onglet *Chantiers*|
|D|Poids total (Mo)|Tout le dossier du chantier, corbeille non comptée|
|E|dont carnet (Mo)||
|F|dont fiches (Mo)|Les sous-dossiers des fiches de l'appli (`dossiers.json`)|
|G|dont photos (Mo)||
|H|dont autres (Mo)|Ce qui est hors des dossiers de l'appli (le relevé `releve-pc.json` compris)|
|I|Fichiers|Nombre de fichiers|
|J|Dernier dépôt au carnet|Date de `carnet.json`|
|K|Anciens indices (nombre)|Dossiers du carnet que plus aucun document montré ne désigne|
|L|Anciens indices (Mo)||
|M|Mesuré le|Date de la mesure de CETTE ligne|
|N|Purge|Ce que dit l'onglet *Purges* pour ce chantier|
|O|Clé (ne pas modifier)|« chantier:identifiant du dossier » ou « special:… » : sert au serveur à retrouver la ligne|

### « Purges »

Une ligne par chose qui peut être mise à la corbeille de Drive. Le serveur n'efface et ne déplace jamais une ligne.

|Colonne|Titre|Contenu|
|-|-|-|
|A|Chantier||
|B|Quoi|« Anciens indices du carnet », « Chantier terminé », ou « Mails envoyés de plus de 3 mois » (une seule ligne, chantier « (tout le compte) »)|
|C|Poids (Mo)|Ce qui partirait|
|D|Fichiers|Nombre de fichiers qui partiraient|
|E|Possible ?|oui / non|
|F|Pourquoi (ou ce qui manque)|Si c'est non : ce qui manque, et quoi faire|
|G|Mettre à la corbeille|**Case cochée par Franck.** N'agit que sur une ligne à l'état « Proposé ». Traitée dans la demi-heure, après une nouvelle vérification de toutes les conditions|
|H|État|Proposé, Impossible, En cours, Fait, Fait (mail à envoyer), Annulation en cours, Annulé|
|I|Message|Ce que le serveur a fait la dernière fois sur cette ligne|
|J|Mis à la corbeille le|Date de la première mise à la corbeille de cette purge|
|K|Fichiers mis à la corbeille|D'après l'onglet *Purges détail*|
|L|Place libérée le|30 jours après la plus ancienne mise à la corbeille de cette purge : la corbeille compte dans les 15 Go|
|M|Annuler|**Case cochée par Franck**, dans les 25 jours : tout ressort de la corbeille|
|N|Annulation possible jusqu'au|25 jours après la plus ancienne mise à la corbeille de cette purge (remplie dès que la ligne est « En cours »)|
|O|Mise à jour le||
|P|Clé (ne pas modifier)|Quatre morceaux séparés par une barre verticale : la sorte (indices ou termine), le nom du chantier en minuscules, l'identifiant du dossier, un numéro. Sert au serveur à retrouver la ligne, même triée|

### « Purges détail » (technique)

Le journal : une ligne par fichier (ou par dossier de document du carnet), écrite « à faire » **avant** la mise à la corbeille, puis marquée. Sert à l'annulation, à la reprise après une coupure, et au retour arrière à la main.

|Colonne|Titre|Contenu|
|-|-|-|
|A|Clé de la ligne|La clé de la ligne de l'onglet *Purges*|
|B|Type|fichier, dossier, ou mail (identifiant du mail dans Gmail)|
|C|Identifiant|Identifiant Drive|
|D|Chemin|Depuis le dossier du chantier ; pour un mail : sa date et le début de son objet (seuls les mails mis à la corbeille sont notés)|
|E|Taille (octets)||
|F|Fichiers|1 pour un fichier ; le nombre de fichiers contenus pour un dossier|
|G|Noté le||
|H|État|à faire, fait, refusé : …, échec : …, non fait (exécution coupée), non fait (temps écoulé), remis, non remis (…) ; « — purge précédente » ajouté aux lignes d'une annulation plus ancienne sur la même clé|
|I|Mis à jour le||

## Onglet « Dossiers chantiers » (lot 1.5)

Écrit par l'appli : pour chaque chantier, le dossier Drive où elle range ses documents.

|Colonne|Contenu|
|-|-|
|A|Chantier|
|B|Dossier Drive (son nom au moment où l'appli l'a noté)|
|C|Identifiant du dossier (c'est lui qui fait foi pour l'appli)|
|D|Trouvé par : nom exact / ressemblance / créé|
|E|À vérifier : « OUI… » si le dossier a été trouvé par ressemblance. Tant que cette cellule n'est pas vide, aucune purge n'est proposée pour ce chantier (lot 5) : vérifier le dossier, puis effacer la cellule|

## Onglet « Fonctions »

|Colonne|Titre|À quoi ça sert|Exemple fictif|
|-|-|-|-|
|A|FONCTIONS|TYPE DE METIERS|ELECTRICIEN|

## Onglet « Types »

|Colonne|Titre|À quoi ça sert|Exemple fictif|
|-|-|-|-|
|A|TYPES|DIFFERNET MODELES DE CYLINDRE OU CLE|PASS GENERA|

## Onglet « Matériaux bordereau » (lot 1, retouche R2 — créé vide par `verifierConfig`)

Une ligne **par matériau** ; le même type est répété sur plusieurs lignes. Une ligne avec seulement la colonne A ajoute un type sans liste.

|Colonne|Titre|À quoi ça sert|Exemple fictif|
|-|-|-|-|
|A|Type|Proposé dans le champ « Type » du bordereau matériaux|KIT POSE FENETRE|
|B|Matériau|Ligne ajoutée à « Matériaux remis » quand ce type est choisi|VIS INOX 4X40|
|C|Quantité|Quantité proposée (modifiable sur le téléphone), telle quelle|20|

Si l'onglet est vide, le champ « Type » propose l'onglet *Materiaux*, comme avant.

## Onglet « Absences suivi » (lot 14 — créé tout seul à la première demande, quand la ligne « Adresses de la direction » de l'onglet Réglages donne une adresse)

Une ligne par demande d'absence. **Aucun motif n'y est écrit.** Le programme de publication du planning vient y lire les demandes « Acceptée ».

|Colonne|Titre|Contenu|
|-|-|-|
|A|Numéro|le numéro de la fiche (celui de l'onglet *Envois*)|
|B|Reçue le|heure du serveur|
|C|Compte|l'identifiant du compte qui a envoyé la demande (vide : sans compte)|
|D|Demandeur|le nom écrit dans la demande|
|E|Date d'absence|le texte de la demande (« Du 30/11/2026 au 02/12/2026 »)|
|F, G|Du, Au|les mêmes dates, en AAAA-MM-JJ (vides si illisibles)|
|H|Durée|Matin, Après-midi ou Journée entière|
|I|Appellation (planning)|Absent, Congés, École ou Formation|
|J|État|En attente, Acceptée ou Refusée (écrit par la réponse de la direction)|
|K|Décidée le|heure de la réponse|
|L|Mail au conducteur|« à envoyer », puis « envoyé le … » (demandes acceptées)|
|M|Mail à la direction|« envoyé le … » ; vide tant que le mail n'est pas parti (le poseur ne voit alors pas la demande « En attente »)|
|N|Copie dans Gmail|« à mettre à la corbeille … », puis « à la corbeille le … » (le mail envoyé à la direction sort de « Messages envoyés ») ; « gardé » s'il est aussi dans la boîte de réception du compte ; « pas trouvé… : à supprimer à la main » après 24 h|

Onglet *Absences* (d'avant) : avec le lot 14 allumé, les colonnes Imputation, Motif et Précisions contiennent « (réservé à la direction) » et « Email perso » reste vide.

**Onglet « Réglages », ligne « Adresses de la direction (demandes d'absence) »** (lot 14, posée par `installerLot14Test` / `installerLot14Production`) : colonne B = 1 à 3 adresses séparées par une virgule (vide en production à l'installation : Franck les écrit) ; colonne C = ce que l'appli a compris, écrit par elle. Case vide : les demandes partent comme avant, avec une alerte à Franck.

Propriété du script facultative : `ADRESSE_APPLI` (adresse des pages pour les liens du mail ; sans elle, l'appli de production, ou la copie d'essai sur la copie TEST).

## Onglet « Séries (journal) » (lot 16 : le journal des numéros de série)

Créé par `installerLot16Test` / `installerLot16Production`. **Écrit par l'appli seule : ne rien y modifier à la main.** Une ligne par fiche de fabrication ou par « Nouvelle série ».

|Col.|Titre|Contenu|
|---|---|---|
|A|Référence|le numéro de la fiche dans le téléphone (une fiche renvoyée retrouve sa ligne) ; pour une « Nouvelle série », le numéro de la demande faite par la page|
|B à D|N°, Préfixe, Rang|« B0012 », « B », 12, donnés dès l'arrivée de la fiche (vides seulement sur une ancienne ligne « à valider », d'avant la v11.8). Une seule lettre pour toutes les séries (case A6 de RÉGLAGES ATELIER, « B » si elle est vide), puis 4 chiffres, sans tiret ; au-delà de 9999 : « B10000 »|
|E à G|Chantier, Type, Semaine souhaitée|ce qui est écrit dans le registre (« 2026-S51 »)|
|H|État|« validée » (= numérotée), « annulée » ; « à valider » : état d'avant la v11.8, plus jamais écrit (une ligne qui le porte encore s'annule dans l'appli)|
|I à L|Demandée par / le, Validée par / le|identifiants de comptes et dates. « (skill) » dans « Demandée par » : une série demandée par un skill du PC (`docs/contrat-series.md`, chapitre 6). « Validée par » : le conducteur ou l'admin qui a envoyé la fiche (vide pour la fiche d'un autre compte), puis celui qui a annulé la série ; « Validée le » : la date du numéro, puis celle de l'annulation|
|M|PDF (identifiant Drive)|le PDF définitif, servi par l'appli au compte connecté (jamais de lien public)|
|N|Registre|« écrit » ou « à écrire » (planning injoignable : rattrapé au passage suivant)|
|O|Origine|« fiche », « bureau » (« fiche à valider » : avant la v11.8)|
|P, Q|Note du conducteur, Motif d'annulation|la note n'est plus écrite depuis la v11.8 (la colonne reste)|
|R|Mails|« à envoyer » → « envoi en cours … » (le PDF se fabrique : rien n'est parti, l'envoi peut être refait) → « envoi des mails … » (rangement et mails : coupé là, rien n'est refait) → « partis » ; « à vérifier » (jamais renvoyé tout seul) ; « sans objet ». **Seule cellule que Franck peut corriger à la main** : `à envoyer` pour relancer un envoi « à vérifier », `partis` s'il était bien parti|
|S|Dossier (données de la fiche)|le dossier de `_FICHES DE FAB EN COURS` (à la racine du Drive de l'appli, créé à la première fiche) qui garde les données de la fiche tant qu'elle n'est pas partie ; avant la v11.8 : `_FICHES À VALIDER`|
|T, U|Auteur, Résumé|ce que la page « Séries d'atelier » affiche|
|V|Semaine de la fiche|la semaine demandée à l'origine (le délai imprimé ne change que si le conducteur la corrige)|
|W|Essais d'envoi|nombre d'envois en échec ; à 3, plus rien n'est retenté (« à vérifier », alerte). À vider pour relancer|
|X|Heures prévues (fiche de fab)|lot 17 : le « Temps prévu (heures) » de la fiche, un nombre (7,5) ; vide si la case n'est pas remplie|
|Y|Quantités (fiche de fab)|lot 17 : les huisseries de la fiche par épaisseur de support, un texte : « 8x75 + 4x98 » (8 huisseries en 75 mm, 4 en 98 mm) ; « 3x? » = épaisseur illisible ; « ?x75 » = quantité illisible|

Ces deux valeurs sont recopiées dans le registre du planning (onglet SÉRIES, colonnes 19 et 20) à la création de la ligne ; ensuite, seulement dans une case vide (ce que le bureau a écrit n'est jamais remplacé). L'appli n'écrit jamais les colonnes 21 à 24 du registre.

**Onglet « Réglages », trois lignes** : « Séries d'atelier (numéro automatique, registre) » (case : le lot est en service), « Le chef d'atelier reçoit les fiches de fabrication » (case ; l'ancien libellé « … validées » est toujours compris), et, depuis la v11.9, « Chef d'atelier : identifiant du compte qui reçoit les fiches de fabrication » (texte : l'identifiant d'un compte de l'onglet Utilisateurs ; vide : la personne cochée « chef d'atelier » dans Contacts ; identifiant inconnu, compte désactivé ou sans adresse : l'administrateur reçoit à sa place, et `verifierConfig` le dit).

**Précision d'une série (planning 1.7, serveur v11.9)** : onglet SÉRIES du planning, **26e colonne « Précision (bâtiment, étage, zone) »**, à droite de « Reste à placer » — écrite par l'appli à la création de la ligne (la « zone » de la fiche de fab, la « Précision » de « Nouvelle série », le repère d'un skill), ensuite seulement dans une case vide ; lue par le planning pour la colonne « Désignation » de PRÉVISION ATELIER. Journal des séries de l'appli : **27e colonne « Précision »** (la feuille est élargie d'une colonne par le serveur). Onglet RÉGLAGES ATELIER, ligne 11 (colonnes M et N) : « Fabrication à l'atelier le vendredi : oui ou non ». La ligne « Compte du chef d'atelier qui valide lui-même (son identifiant) » d'une installation d'avant la v11.8 ne sert plus.

Propriétés du script écrites par l'appli : `SERIES_DERNIERS` (le dernier rang donné : jamais redonné), `SERIES_TYPES` (la lettre des séries — case A6 de RÉGLAGES ATELIER — et les types — colonne E —, relus une fois par jour dans le planning ; la colonne F n'est jamais lue ; la case C6 reçoit le dernier rang donné, pour affichage), `SERIES_JOUR`. Le registre lui-même est dans le Sheet « Planning Loué » (propriété `PLANNING_SHEET_ID`, déjà posée pour le lot 12) : onglets SÉRIES et RÉGLAGES ATELIER, décrits dans `docs/guide-planning.md`.

## Autres onglets

(Recopie le même tableau pour chaque onglet.)

## Onglet « Réceptions Support » — lignes du relevé des huisseries banche (lot 15)

Mêmes colonnes que les autres réceptions support (aucune colonne ajoutée). Pour un relevé d'huisseries :

|Colonne|Contenu|Exemple|
|---|---|---|
|F — Lot|toujours « Huisseries banche »|Huisseries banche|
|G — Nb OK|nombre d'huisseries **conformes**|18|
|H — Nb NOK|nombre d'huisseries **non conformes**|2|
|I — Nb SO|toujours 0|0|
|J — Observations|le compte entre crochets, puis les observations saisies|[20 huisserie(s) : 18 conforme(s) · 2 non conforme(s)] Paliers encombrés|

Le détail (cotes de chaque huisserie) n'est pas dans le Sheet : il est dans le PDF, rangé dans `05 - CHANTIER/OPR - RESERVES - QUITUS`.

## Ajouts du planning 1.10, du serveur v11.11 (11/12/2026)

**Onglets de semaine, règle de mise en forme « plateau »** *(planning 1.35)* : une règle « le texte contient PLATEAU » → gras rouge, la première de l'onglet, sur la colonne A des gars de la pose et sur les colonnes C à G de chaque ligne « véhicule du jour ». Posée par le programme (à chaque écriture de la semaine, et par « Vérifier l'atelier » sur toutes les semaines). Elle n'écrit rien dans les cases. Une règle ajoutée à la main reste, après elle.

**Onglet SALARIÉS du planning, colonne H « Chef d'équipe (pose) »** *(planning 1.34)* : une case à cocher par gars (« x », « oui », « chef » acceptés). Posée par « Vérifier la semaine », « Créer la semaine suivante » ou « Ajouter un gars », seulement si la colonne est vide ; une case n'est posée qu'en face d'un nom. Lue pour ranger les gars de la pose dans les onglets de semaine : par véhicule, le chef d'équipe en tête. La publication ne la lit pas.

**Onglet SALARIÉS du planning, colonnes E à G** (posées par le menu « Vérifier l'atelier », seulement si les trois colonnes sont vides ; la colonne D « Compte de l'appli » n'est jamais écrite) :

| Colonne | Titre | Contenu |
|---|---|---|
| E | Initiales à l'atelier | l'initiale du gars dans PRÉVISION ATELIER (1 à 4 lettres : « B », « Ba », « Be »). Écrite par le programme si la case est vide ; jamais réécrite ensuite |
| F | Couleur à l'atelier (1 à 8) | le numéro de sa couleur. Écrit par le programme si la case est vide |
| G | Renfort à l'atelier (écrit par le menu) | « 2027-S02 à 2027-S03 » ou « 2027-S02 à 2027-S03, puis pose ». Vide : pas de renfort (un gars de l'atelier y reste) |

Les deux programmes (planning, publication) lisent ces colonnes ; seuls les menus du planning les écrivent (« Vérifier l'atelier », « Ajouter un gars », « Renfort à l'atelier »).

**Onglet « Réglages » du Sheet de l'appli, ligne « À commander (petit matériel) »** (posée par `installerLot10Test` / `installerLot10Production`, **case décochée**) : cochée, la tuile « À commander » est montrée aux gars et le serveur enregistre les demandes ; décochée, la tuile est cachée, la liste des demandes est vide, et une demande reçue est refusée comme « serveur occupé » (rien n'est écrit ; le téléphone la garde et réessaie). Plusieurs lignes de ce nom : éteint, et `verifierConfig` le dit.

**Page « Séries d'atelier » de l'appli** : la semaine montrée est le **délai du registre** (onglet SÉRIES du planning, colonne « Semaine souhaitée »), pas celle de la fiche ; si elles diffèrent, la semaine de la fiche est rappelée entre parenthèses ; délai effacé dans le planning : « sans délai ».

## Ajouts du planning 1.11, du serveur v11.12 (11/12/2026)

**Onglet SÉRIES du planning — « Faite le » en 9e colonne.** « Faite le » et l'ancienne colonne « Matériaux (ne sert plus) » **échangent leur place** : « Faite le » passe de la 15e à la **9e colonne** (I), juste avant « Portes commandées » ; « Matériaux » passe en 15e, toujours cachée. Aucune autre colonne ne change de numéro. L'échange est fait par le menu **Vérifier l'atelier**, par deux déplacements de colonne entière, seulement quand : le serveur de l'appli a signé une version ≥ 11.12 (ci-dessous), le programme de publication est à la même version que le planning, et l'essai du déplacement sur un onglet de brouillon a donné l'ordre attendu. L'onglet d'avant est gardé dans une copie cachée « SÉRIES copie AAAA-MM-JJ ». Le planning, la publication et le serveur **lisent le titre de la 9e colonne à chaque exécution** pour savoir où est « Faite le » : les deux dispositions sont comprises. Retour arrière : fonction `remettreFaiteLeEnColonne15` (éditeur du planning). **Un échange arrêté en route** (colonnes 10 à 15 décalées d'un cran) est reconnu par les trois programmes : ils ne lisent plus et n'écrivent plus SÉRIES, et « Vérifier l'atelier » finit le déplacement.

**Onglet RÉGLAGES ATELIER.**

| Où | Quoi |
|---|---|
| Ligne 4, colonnes A et B | « Serveur de l'appli (version…) » et la version (« v11.12 »), **écrites par le serveur** à son passage des 10 minutes (ou par le bouton « Numéroter… ») quand les séries sont allumées. Le planning la lit avant de déplacer « Faite le ». Ne pas modifier. |
| Ligne 4, colonne C | Vide, sauf après un retour arrière (`remettreFaiteLeEnColonne15`) : « Laisser « Faite le » en 15e colonne… ». Tant que cette case est remplie, « Vérifier l'atelier » ne redéplace pas « Faite le ». |
| Colonne F (liste des types) | « Ordre dans la prévision (1, 2, 3…) » : l'ordre des types dans PRÉVISION ATELIER. Vide : l'ordre de la liste. |
| Colonne J (liste des types) | « Titre écrit dans la semaine » : le mot écrit au-dessus d'une série de ce type dans la case d'un gars. Vide : le type lui-même pour Huisseries, Gaines techniques et Vantaux GT, « Préparation » pour les autres. |

**Une série tapée dans le planning (ligne « ➕ » de PRÉVISION ATELIER).** Le planning ajoute une ligne au bas de SÉRIES : « N° » = **« ⏳ » + 4 caractères** (une étiquette, pas un numéro), chantier, type, semaine souhaitée, **état vide**, « Demandée par » = « Planning (tapée le JJ/MM/AAAA) », **« Réf. » = « PLN- » + un identifiant unique**, les heures en 19e colonne (calcul « fiche »), la précision en 26e. Le **serveur** reconnaît ces lignes à leur référence « PLN- » et à leur étiquette « ⏳ », leur donne un numéro par le même chemin que les autres séries (sous verrou, une seule fois par référence), puis réécrit la ligne : numéro, état « à planifier ». Type inconnu ou chantier vide : pas de numéro, la raison est écrite dans « Remarque ». Plafonds : 20 lignes en attente (planning), 10 numéros par passage et 40 par jour (serveur). Annulée avant son numéro (son « ⏳ » effacé dans la colonne N° de la grille) : état « annulée », jamais supprimée. Le serveur relit la ligne juste avant de donner le numéro. **Planning 1.12** : l'étiquette est toujours tirée de la référence (« PLN-a3f9… » → « ⏳a3f9 ») ; une série en attente peut être placée : ses jours sont gardés dans PLACEMENTS À VENIR (colonne A = l'étiquette), jamais écrits dans un onglet de semaine avant le numéro ; ensuite le programme du planning les y écrit. La semaine souhaitée tapée à la main (« s51 », « 51 », une date) est réécrite au format « AAAA-SNN ».

**Onglet PRÉVISION ATELIER — 12 colonnes à gauche** (planning 1.12 ; 13 en 1.11) : Cdt, Chantier, **Type**, Désignation ✎ (la précision seule), Délai ✎, Qté, N°, Gars, Heures ✎, Jours, Reste (j), **Faite ✎** ; les jours commencent en 13e colonne. Plus de colonne Alerte : l'alerte est la **note** de la case N°, qui est alors orange. Cdt, Qté, Heures, Jours, Reste et Faite en 8 points. La ligne « ➕ » a des listes de choix (chantiers de LISTES, types de RÉGLAGES ATELIER) qui acceptent aussi un texte libre. PLACEMENTS À VENIR, case I1 : la dernière panne du dessin de la grille par le programme de publication (vide si tout va bien). Lignes triées par type (ordre de la colonne F), puis par délai. Une série faite reste 15 jours, grisée. Sous les séries : les lignes en attente de numéro (« ⏳ »), puis la ligne de saisie « ➕ ». Rien n'y est gardé, sauf ce qui est tapé sur la ligne « ➕ » : tout se redessine depuis SÉRIES et les onglets de semaine.

**Onglet SÉRIES, colonne 3 « Type »** *(planning 1.25)* : la **valeur** est le type seul (« Huisseries ») ; la désignation (colonne 26, « Précision ») est **affichée** par le format de nombre (`@" — Bât. A"`). Un programme qui lit l'onglet doit lire les **valeurs** (`getValues`, ou « valeurs brutes » par un connecteur), pas le texte affiché.

**Onglet À COMMANDER** *(planning 1.28 ; avant, trois listes côte à côte en A, H et N)* : ligne 1 = date du dernier calcul ; puis trois listes **l'une sous l'autre**, chacune avec une ligne de titre, une ligne d'en-têtes et au moins une ligne (« (aucune) » si elle est vide), séparées par une ligne blanche. **PORTES** et **VITRAGES À COMMANDER**, colonnes A à F : Commandée, Rien à commander, N°, Chantier — désignation, Type ✎, Remarque. **AUTRES À COMMANDER**, colonnes A à K : Commandée, Besoin, Famille, Chantier, Résumé, Remarque, Fournisseur, Série(s), Alerte, Bon, Ligne. Juste dessous, la ligne de saisie « ➕ ». Aucun numéro de ligne n'est fixe : un programme doit chercher les titres. « Ligne » = numéro de ligne dans COMMANDES (« ✓ 12 » : commande partie dans la journée, grisée). C'est une copie : la source reste COMMANDES. *(planning 1.29)* Les listes de séries contiennent aussi les séries **faites** sans commande partie : remarque commençant par « faite le JJ/MM ». *(planning 1.30)* Couleur du texte, avec un fond pâle : vert = faite, bleu = placée, noir = pas placée, violet = saisie libre, gris = traitée. PORTES et VITRAGES contiennent aussi les **saisies libres** de leur famille (lignes de COMMANDES sans « Commandée le ») : A et B = deux cases à cocher, C = « Série(s) » de la commande, D = « chantier — résumé », E vide, F = « besoin Sxx — remarque », G à J vides, **K = numéro de ligne dans COMMANDES** (c'est ce K rempli qui distingue une saisie libre d'une série). AUTRES À COMMANDER ne contient que les autres familles.

**Une ligne sur deux sur fond gris très clair** *(planning 1.33)* : dans COMMANDES (commandes reçues seulement, hors colonne « Reçu »), CDE REÇUES et FOURNISSEURS, une règle de mise en forme conditionnelle dont la formule finit par `ISODD(ROW())`. Posée et entretenue par « Vérifier l'atelier ». Aucune case n'est écrite.

**Onglet SÉRIES, colonne AI (35e) « Suite (demandée une fois) »** *(planning 1.32)* : posée par « Vérifier l'atelier », après la colonne AH. Vide, ou « à demander : type suivant » (la question est affichée en haut de À COMMANDER), ou la réponse de Franck : « série prévue : type (jj/mm/aaaa) », « commande : type (jj/mm/aaaa) », « rien : type (jj/mm/aaaa) ». Écrite seulement sur un geste de Franck ; une case remplie n'est jamais redemandée. Le serveur de l'appli ne la lit pas et n'y écrit pas.

**Onglet RÉGLAGES ATELIER, ligne 12, colonnes M et N** *(planning 1.32)* : « Suite d'une série faite : type → type suivant (plusieurs : séparés par ;) » et sa valeur, par exemple « Gaines techniques → Vantaux GT ». Les deux types doivent être dans la liste des types (colonne E).

**Onglet À COMMANDER, le bloc « SUITES À DONNER »** *(planning 1.32)* : présent seulement quand une question est posée, entre la ligne 1 et le titre de PORTES À COMMANDER (titre, en-têtes, une ligne par série, une ligne blanche). Colonnes A à C : les cases « Créer la série », « Créer la commande », « Rien » ; D : la série faite ; E : la suite ; F : la remarque ; K : le numéro de la série (technique).

**Onglet SÉRIES, colonne AH (34e) « Ordre (ne pas modifier) »** *(planning 1.31)* : posée par « Vérifier l'atelier », tout à droite. Le planning y écrit le rang voulu de chaque ligne, puis trie l'onglet sur cette colonne, la nuit et à « Vérifier l'atelier » : les séries faites sous les autres, la plus récente en haut. **Les lignes de SÉRIES peuvent donc changer de place** : tout programme doit retrouver une série par son numéro ou sa référence, jamais par sa ligne (c'est le cas du serveur de l'appli et du planning). Les 33 premières colonnes ne changent pas.

**Onglet COMMANDES, l'ordre des lignes** *(planning 1.31)* : les commandes passées pas encore reçues (de la plus ancienne « Commandée le » à la plus récente), puis celles à commander, puis les reçues (la plus récente d'abord), puis les annulées. Colonne « Signal » (23e, technique) : elle peut porter une marque `sans:AAAA-MM-JJ:numéro:empreinte`, écrite quand « Rien à commander » sur une série a annulé sa saisie libre (elle sert au retour du jour même ; sans effet ensuite).

**Onglet COMMANDES** : les colonnes « N° devis », « Alerte » et « Bon » sont **cachées** (aucune ne change de numéro ; elles sont toujours lues et écrites par les programmes). *(Planning 1.25)* « Besoin » (11e) est visible ; « Série(s) » (5e) peut contenir un ancien numéro, en texte libre : seuls les numéros B sont dans « Séries (ne pas modifier) » (22e). « Reçu » est élargie, sur fond vert. Deux règles de mise en forme colorent en rouge une ligne en retard. *(Planning 1.13)* La case « État » garde comme **valeur** le mot fixe de l'état (« commandée ») ; l'alerte est **affichée** par son format de nombre (`@" — ⚠ ARC manquant"`), réécrit par chaque calcul des commandes : une formule ou un programme qui lit la valeur ne voit jamais l'alerte (`getDisplayValues` la voit).

**Page « Séries d'atelier » de l'appli (10.12)** : action `seriesNumeroter` (un conducteur, séries allumées) — le bouton « Numéroter les séries tapées dans le planning ».

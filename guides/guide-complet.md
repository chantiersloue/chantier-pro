# ChantierPro — guide complet

*L'appli de chantier, le planning et tous leurs réglages. Appli 10.13, serveur v11.13, planning 1.17 — décembre 2026.*

> Les chantiers, les personnes et les fournisseurs de ce guide sont inventés : 901 LES TILLEULS, 903 LES LILAS, Paul M. (pose), Kévin L. et Thomas R. (atelier).
> Pour démarrer vite : la **prise en main**. Ici, tout est expliqué, réglages compris.

**Sommaire** : 1. Comment c'est organisé · 2. L'appli, écran par écran · 3. Les rôles et les comptes · 4. Le Sheet de l'appli et ses réglages · 5. Les mails automatiques · 6. Le planning de la semaine · 7. L'atelier : séries et prévision · 8. Les commandes · 9. Les réglages du planning · 10. Ce que fait chaque menu du planning · 11. Les limites du compte Google gratuit · 12. En cas de problème · 13. Ce qu'il ne faut pas faire

## 1. Comment c'est organisé

<!-- schema:organisation -->

- **L'appli** : des pages web qui s'installent sur le téléphone comme une application. Elles marchent sans réseau : ce qui est fait hors réseau attend dans le téléphone et part tout seul.
- **Le serveur** : un programme Google (« Apps Script » : un programme attaché à un Google Sheets) qui reçoit les fiches, fabrique les PDF, envoie les mails et donne les numéros de série. Il passe aussi **toutes les 10 minutes** pour le travail de fond (mails en attente, récapitulatifs, séries tapées dans le planning).
- **Le Sheet de l'appli** : les chantiers, les comptes, les réglages, les demandes, les signalements. Il n'est partagé qu'avec le conducteur de travaux.
- **Le Sheet du planning** : les semaines, l'atelier, les commandes. Deux programmes y sont attachés : **celui du planning** (le menu **Planning Loué**, et tout ce qui se passe quand tu tapes dans une case) et **celui de publication** (toutes les 10 minutes et chaque nuit : le PDF des gars, la liste des chantiers, le rangement des onglets, le calcul des commandes).
- **Google Drive** : les PDF et les plans. **MEGA** reste l'archive maître des dossiers chantier, sur le PC. Le **programme du PC** dépose les plans dans le carnet et recopie les fiches.

**Les mots utiles**

| Mot | Ce qu'il veut dire |
|---|---|
| onglet | une page d'un Google Sheets (les noms en bas de l'écran) |
| case à cocher | une case qui se coche d'un clic ; cochée = allumé |
| menu | la liste qui s'ouvre en cliquant sur **Planning Loué**, en haut du Sheet du planning |
| hors réseau | sans 4G ni Wi-Fi ; l'appli garde tout dans le téléphone |
| brouillon | ce que tu as tapé, gardé tout seul dans le téléphone |
| passage des 10 minutes, de nuit | les moments où les programmes travaillent seuls |
| série | un lot de fabrication de l'atelier, avec un numéro : **B** et quatre chiffres (B0021) |
| délai | la semaine où la série doit être prête (« 2027-S03 ») |
| Pd | la profondeur d'une huisserie, en mm ; elle donne le temps de fabrication |
| ARC | l'accusé de réception de commande du fournisseur (avec sa semaine de livraison) |
| BL, reliquat | le bon de livraison ; ce qui manque à une livraison incomplète |

## 2. L'appli, écran par écran

### 2.1 Installer, se connecter

- **Installer** (une fois) : iPhone, dans **Safari** : **Partager** → **Sur l'écran d'accueil** → **Ajouter**. Android, dans **Chrome** : **⋮** → **Installer l'application**. Ouvre ensuite toujours l'appli par son icône : sur iPhone, sans installation, les brouillons et les fiches pas encore parties peuvent être effacés au bout de 7 jours sans visite. Une fiche commencée dans Safari ne se retrouve pas dans l'appli installée : envoie-la avant d'installer.
- **Se connecter** : identifiant + mot de passe provisoire (une seule fois, 48 heures) → ton mot de passe (8 caractères au moins), tapé deux fois. Bouton **Afficher** pour voir ce que tu tapes. L'appli reste connectée ; elle redemande le mot de passe après **90 jours** sans l'ouvrir, ou si le bureau déconnecte le téléphone (téléphone perdu).
- **Mot de passe oublié, ou « identifiant bloqué »** (5 erreurs) : le bureau donne un nouveau provisoire.
- **Sans compte ou sans réseau** : **« Remplir une fiche sans être connecté »** ; la fiche part après la connexion.
- **Se déconnecter** (téléphone prêté) : Accueil → **À propos** → **Se déconnecter**. Les fiches pas encore parties restent dans le téléphone.

### 2.2 L'accueil et les chantiers

<!-- schema:accueil -->

- **Mes chantiers** : les chantiers marqués **★**, classés par numéro. Y arrivent tout seuls : ceux que le bureau t'a donnés, ceux où tu es planifié ; pour un conducteur, ceux dont il est le conducteur.
- **☆ / ★**, à gauche du nom : ajoute ou retire un favori (bouton **Annuler** pendant 6 secondes). Ça marche sans réseau. Une étoile retirée ne revient pas toute seule, sauf si tu es de nouveau planifié sur ce chantier après une coupure.
- **Tous les chantiers** : touche pour déplier ; recherche s'il y en a beaucoup ; les terminés en bas, en gris.
- **Dans un chantier** : Carnet, Notes, Fabrication, Prise de cotes, Réception support, Atelier (si les séries sont en service), Récapitulatif des notes. Carnet, Notes, Atelier et Récapitulatif demandent un compte.
- **Sous les chantiers** : Notes, Fiches, À commander, Planning, Demande d'absence, Séries d'atelier, Suivi des demandes (conducteurs). Sans compte, la tuile Fiches propose aussi **Matériaux du chantier**.
- Un chantier manque ? Demande au bureau de te le donner. En attendant, passe par **Fiches** et tape le chantier : l'appli te demande de confirmer.

### 2.3 Envoyer une fiche

- Remplis, fais signer, **Envoyer**. La fiche est d'abord rangée dans le téléphone, puis elle part. En haut : **✓ Tout est envoyé**, ou **⏳ 1 fiche en attente** (touche l'indicateur pour voir la liste ou relancer).
- **« Pas encore confirmée par le bureau »** : la fiche est sans doute arrivée ; l'appli redemande seule. **Ne refais pas la fiche** : un renvoi automatique ne crée jamais de second mail, une fiche refaite à la main, si.
- **Photos** : 10 au plus, réduites toutes seules. Dans le PDF, la première est sur la page 1, chaque croquis a sa page.
- **Aperçu** : le PDF exact qui partira ; sur PC, **Imprimer** ou **Enregistrer en PDF**.
- **Destinataires** : choisis dans la liste, ou tape une adresse puis **+ Ajouter** (elle apparaît dans une bulle). Une adresse incomplète bloque l'envoi. **2 adresses tapées à la main au plus par fiche** (la personne reçoit le PDF avec un message standard, et le conducteur du chantier est prévenu). Pour quelqu'un qui revient souvent, le bureau l'ajoute à la liste.
- **Rare : « le téléphone n'a pas pu garder la fiche »** (navigation privée, mémoire pleine) : elle part directement, page ouverte ; si on te demande de te connecter, fais-le dans la petite fenêtre, sans quitter la fiche.

### 2.4 Les fiches, une par une

- **Fabrication** : ce que l'atelier doit fabriquer. Remplis **« Bâtiment / Étage / Zone »** : c'est ce qui distingue deux séries du même chantier dans le planning. « Type de série » : laisse **Automatique** ou choisis le type. À l'envoi : **« Série B0021 : fiche enregistrée. »** Le conducteur du chantier reçoit la fiche par mail et la vérifie ; le chef d'atelier aussi, si c'est réglé.
  - **Huisseries** : choisis le type de support (Cloison, Doublage, Tunnel, Feuillure, SAD) et son épaisseur. La case **« Section (Pd) »** montre en gris la profondeur calculée ; tape la tienne si ce n'est pas la bonne (« 90 » ou « 90x57 » : le plus grand nombre est le Pd).
  - **Châssis** : bouton **« Châssis »**, et dans **« Vitrages »** le nombre de vitrages **par châssis**. **Porte vitrée** : nature « Vitrée » et le nombre de vitrages. **Porte à oculus** : nature « À oculus » et le **nombre d'oculus par porte**. Ces nombres servent à calculer le temps de l'atelier.
  - **« Temps prévu (heures) »** : seulement pour les conducteurs et le compte Atelier ; facultatif.
  - 20 fiches de fabrication par jour au plus pour un compte qui n'est pas conducteur.
- **Prise de cotes** : façades et placards.
- **Note de réunion** : chantier et « Rédigé par » obligatoires. Écris ou dicte avec le micro du clavier. **Dessiner sur une photo** : touche la photo ; stylo, flèche, rectangle, six couleurs, gomme (elle efface tes traits, pas la photo), ↶ pour annuler, **Valider**. Le conducteur du chantier reçoit toujours une copie ; 10 adresses de la liste au plus. Message de fin : « ✓ Compte rendu du … envoyé — 3 destinataires ».
- **Bordereau** : s'ouvre sur **Clés** ; **Matériaux** en haut de la fiche.
  - **Clés** : le chantier, à qui c'est remis (nom et entreprise, ou « Particulier »), **Quoi ?**, **Combien ?**, la **signature du preneur** (obligatoire) ; une ligne facultative « Numéros / repères des clés ». La mention sur la perte de clés s'affiche avant la signature.
  - **Matériaux** : une seule case **« Ce qui est remis »**, une ligne par matériau. « Remis à », l'entreprise et la signature sont facultatifs. **« Remplir avec une liste type »** si le bureau en a préparé (onglet *Matériaux bordereau*).
- **Quitus** : le chantier soldé, avec signature. **Attestation** : mise en œuvre, DAS, levée d'observations.
- **Réception support** : le contrôle du support. **Huisseries banche** : le type de porte (cote théorique, mini, maxi), puis **+ Ajouter une huisserie** ; largeur mesurée en haut, au milieu et en pied → **✓ Conforme**, ou **✗ Non conforme** + la cote relevée dans la case de sa position. Hauteur, aplomb, commentaire, 3 photos au plus. 25 huisseries au plus par relevé. Le PDF part au conducteur.

### 2.5 À commander

<!-- schema:demande -->

- **Quincaillerie** et **Outils** : il faut être connecté ; ton nom est celui de ton compte. **Quoi ?**, la quantité (ou la précision pour un outil), facultative ; **Demander**. Un article à la fois. Tes 5 articles les plus demandés sont en haut, en boutons verts ; dès 2 lettres tapées, l'appli propose jusqu'à 3 articles (ceux de l'onglet *Articles*, et tes anciennes demandes).
- **Urgent** décochée : la demande part dans le **récapitulatif de 15 h 45** (du lundi au vendredi ; faite après 15 h 45, elle part dans celui du jour ouvré suivant). Cochée : **tout de suite**, dans un mail à elle seule (10 par jour au plus pour toute l'équipe ; les suivantes attendent le récapitulatif, l'appli le dit).
- **Matériaux du chantier** (l'ancien « Signaler ») : marche aussi sans compte. Chantier, **Casse**, **Manquant** ou **À recommander**, **Urgent (bloquant)**, où et quoi, 3 photos, **Prévenir l'atelier** si besoin, **Envoyer le signalement** : le conducteur du chantier reçoit un mail tout de suite.
- **Les réponses de la page** : « ✓ Elle part dans le récapitulatif d'aujourd'hui », « ✓ Partie tout de suite au bureau (urgent) », « ⚠ Pas envoyée tout de suite » (quota du jour : elle part au récapitulatif ; bloquant : appelle), « ⏳ En attente » (pas de réseau).
- **Mes demandes** : les 90 derniers jours et leur état, jusqu'à **« ✓ Commandé »**. 30 demandes par jour au plus.
- **L'interrupteur** : Quincaillerie et Outils ne marchent que si la ligne « À commander (petit matériel) » est cochée dans l'onglet *Réglages* (chapitre 4). Sinon la tuile ouvre directement Matériaux du chantier, et une demande déjà dans un téléphone attend sans se perdre.

### 2.6 Notes, Mes notes, Récapitulatif des notes

- **Notes** (dans un chantier) : la liste des choses à faire. Écris (ou dicte), **Ajouter** ; coche quand c'est fait (l'élément descend dans « Éléments terminés »). Touche un texte pour le corriger. Rien ne se supprime. « ● nouveau » et le chiffre rouge montrent ce que les autres ont changé. Aucun mail.
- **Notes** (accueil) = **Mes notes** : tout ce que tu as écrit, tous chantiers ; coche la grande case quand c'est fait.
- **Récapitulatif des notes** (dans un chantier) : toutes les notes de réunion du chantier, la plus récente en haut (sans les photos). Lisible sans réseau.

### 2.7 Le carnet (les plans)

- Les plans validés par le bureau, toujours au dernier indice, déposés par le programme du PC. Un doigt déplace, deux doigts (ou deux tapes, ou **+ −**) grossissent, **⟳** tourne, **‹ ›** changent de page. **« ⚠ Signaler ici »** ouvre un signalement avec le chantier et le plan notés. Le lien **Signalements du chantier** est dans le carnet.
- **Sans réseau** : ce qui a déjà été ouvert se relit. **« ⬇ Tout télécharger »** (par document ou tout le chantier), en Wi-Fi, appli ouverte ; compter 7 minutes pour trois grands plans. « ✓ disponible sans réseau, en entier ». « ⚠ plus disponible en entier » : retélécharger. **« ⚠ ANCIEN INDICE »** : un nouvel indice existe.
- **Android** : en Wi-Fi, les plans ouverts se téléchargent seuls (case à décocher si le forfait est limité : un partage de connexion compte comme du Wi-Fi). **iPhone** : rien ne part seul.

### 2.8 Atelier (dans un chantier) et Séries d'atelier (accueil)

- **Atelier** : les séries du chantier, en lecture seule : **À faire**, **Planifiée semaine 49**, **En cours**, **Prête à charger** (affichée 30 jours). Sans réseau : la dernière liste reçue, avec sa date.
- **Séries d'atelier** → **Mes fiches de fabrication** (poseurs) : tes fiches, leur numéro, **Voir le PDF** ; *Annulée* avec le motif si le conducteur l'a annulée.
- **Pour les conducteurs**, même page :
  - **Dernières séries** : les 30 dernières, avec **Voir le PDF**.
  - **Annuler la série…** : motif obligatoire. Le numéro n'est jamais redonné ; le registre passe « annulée ». L'appli ne prévient personne : préviens l'atelier et la personne. Une série déjà « faite » ne s'annule plus ; une série plus ancienne que les 30 dernières s'annule dans le planning (onglet SÉRIES, état « annulée »).
  - **Nouvelle série** : chantier, type, semaine, précision → un numéro sans fiche (bouton **Copier le numéro**).
  - **Numéroter les séries tapées dans le planning** : donne tout de suite leur numéro aux « ⏳ » de PRÉVISION ATELIER (sinon : 10 minutes au plus).
  - Il faut du réseau pour annuler ou demander un numéro.

### 2.9 Suivi des demandes et signalements

- **Dans un chantier** : **Carnet** → **Signalements du chantier**. Un poseur voit ceux qu'il a envoyés et leur état : **À traiter**, **Commandé**, **Livré**, **Clos**.
- **Tuile Suivi des demandes** (conducteurs) : d'abord **la quincaillerie et les outils de tous les gars** (90 jours), avec la case **« Commandé »** (la même que dans l'onglet *Demandes* ; cochée, la ligne se grise et le gars voit « ✓ Commandé » ; décochable tout de suite si c'est une erreur) ; ensuite les **signalements** de tous les chantiers, avec les quatre boutons d'état. « En cours » cache ce qui est commandé ou clos, « Tout » le remontre. Il faut du réseau pour changer un état.
- Les comptes **Atelier** voient aussi tous les signalements et changent leur état.

### 2.10 Demande d'absence

- Ton nom, la date (un jour, une période, une semaine), la durée, sur quoi les heures sont prises, le motif (Congés, RTT, Récupération, École, Formation, autre), ta signature, **Envoyer la demande**. 5 demandes par jour au plus.
- Elle part à **la direction**, à elle seule (les adresses de la ligne « Adresses de la direction » de l'onglet *Réglages*). La réponse se lit **dans l'appli** : En attente, **Acceptée**, **Refusée** ; « Sans réponse » après 7 jours ; « ⏳ dans le téléphone » si elle n'est pas partie.
- **Une absence acceptée s'inscrit toute seule dans le planning** (chapitre 6.7).

### 2.11 Le planning dans l'appli

- Tuile **Planning** → touche le document : « ⏳ Téléchargement… », « ✓ Prêt », **touche encore** : le PDF s'ouvre. Réseau et compte obligatoires (un lien transféré ne marche pas). Le PDF est celui que le bureau a **publié** ; le lundi, celui de la semaine finie disparaît.

### 2.12 Ne rien perdre

- **Brouillon automatique** : tout est gardé dans le téléphone, photos et signatures comprises. À la réouverture : **« Brouillon retrouvé — chantier X — Le restaurer ? »** → **Restaurer** ou **Repartir à zéro**. Vérifie le chantier écrit dans le bandeau.
- **« 📝 Garder pour plus tard »** : range la fiche en cours et en ouvre une vide ; **« 📝 Brouillons gardés »** → **Reprendre**. 5 au plus par sorte de fiche, 30 jours chacun. Ce n'est pas une archive.
- **Bandeau rouge « Brouillon NON enregistré »** ou « Photos non gardées » : mémoire pleine ou navigation privée. Envoie avant de fermer.
- **Mise à jour** : bandeau **« Nouvelle version — Mettre à jour »**, quand tu veux ; le brouillon est gardé. **À propos** : la version, la place utilisée, les fiches en attente, **Vérifier les mises à jour**.

## 3. Les rôles et les comptes

| Rôle | Chantiers qu'il ouvre | Ce qu'il a en plus |
|---|---|---|
| **Poseur** | ses chantiers cochés dans *Accès chantiers* (ou tous, si le réglage « Tous les comptes ouvrent tous les chantiers » est allumé) | ses fiches, ses demandes, ses signalements, Mes fiches de fabrication |
| **Atelier** | comme un poseur | la case « Temps prévu » de la fiche de fabrication ; tous les signalements et leur état ; il peut recevoir les fiches de fabrication (chef d'atelier) |
| **Conducteur** | tous | les fiches de fabrication de ses chantiers en copie ; Séries d'atelier (annuler, nouvelle série, numéroter) ; **Suivi des demandes** ; tous les signalements |
| **Admin** | tous | tout ce que fait un conducteur, et les alertes de l'appli |

**Gérer les comptes** — Sheet de l'appli, onglet *Utilisateurs* :

- **Nouveau compte** : une ligne ; l'**identifiant** (minuscules, chiffres, - ou _), le **nom** (pris dans *Contacts*), le **rôle**, coche **Actif**, puis coche **Réinitialiser le mot de passe** : dans les 10 minutes, le **mot de passe provisoire** apparaît (valable 48 heures) ; donne-le à la personne avec son identifiant.
- **Mot de passe oublié, identifiant bloqué** : recoche **Réinitialiser le mot de passe**.
- **Téléphone perdu** : coche **Déconnecter ses téléphones**. **Quelqu'un s'en va** : décoche **Actif**.
- **Tous les chantiers** (case) : ce compte ouvre tous les chantiers.
- Onglet *Accès chantiers* : une case par chantier et par personne (sans effet quand le réglage « Tous les comptes ouvrent tous les chantiers » est allumé).
- **Le Sheet de l'appli ne se partage avec personne** : qui peut le modifier peut se faire passer pour n'importe quel compte.

## 4. Le Sheet de l'appli et ses réglages

### 4.1 L'onglet *Réglages* : les interrupteurs

Colonne A : le nom du réglage (**ne le change jamais**) ; colonne B : la case (ou le texte) ; colonne C : ce que l'appli a compris, écrit par elle dans les 10 minutes. La case agit tout de suite. **Tout ce qui n'est pas « une seule ligne à ce nom, case cochée » vaut éteint** (un texte « oui », une ligne en double, une ligne renommée).

| Ligne (colonne A) | Colonne B | Ce que ça fait |
|---|---|---|
| **Tous les comptes ouvrent tous les chantiers** | case | cochée : tout compte actif voit et ouvre tous les chantiers ; décochée : chacun ses chantiers cochés dans *Accès chantiers* (les cases sont gardées) |
| **À commander (petit matériel)** | case | cochée : Quincaillerie et Outils marchent, le récapitulatif de 15 h 45 part ; décochée : la tuile ouvre Matériaux du chantier, les demandes attendent dans les téléphones |
| **Séries d'atelier (numéro automatique, registre)** | case | cochée : numéros de série, registre SÉRIES du planning, tuiles Atelier et Séries d'atelier ; décochée : les fiches de fabrication repartent comme avant |
| **Chef d'atelier : identifiant du compte qui reçoit les fiches de fabrication** | texte | l'identifiant d'un compte de *Utilisateurs* ; vide : la personne cochée « chef d'atelier » dans *Contacts*. Identifiant faux ou compte désactivé : l'administrateur reçoit à sa place, et une alerte part |
| **Le chef d'atelier reçoit les fiches de fabrication** | case | cochée : ce compte reçoit **toutes** les fiches de fabrication, tous chantiers ; le mail du conducteur le dit |
| **Adresses de la direction (demandes d'absence)** | texte | 1 à 3 adresses séparées par une virgule : les demandes d'absence partent là. Vide : elles partent comme avant, avec une alerte |

### 4.2 Les autres onglets que tu touches

| Onglet | Ce que tu y fais |
|---|---|
| *Chantiers* | numéro, nom, **statut** (En préparation, En cours, Terminé), **conducteur** (colonne D : il reçoit les copies), chemin MEGA. Un chantier « Terminé » sort de « Mes chantiers » |
| *Utilisateurs*, *Accès chantiers* | les comptes (chapitre 3) |
| *Contacts* | les personnes proposées comme destinataires, et la case « chef d'atelier » |
| *Demandes* | la case **Commandé**, seule colonne à remplir. Tu peux trier, supprimer une ligne faite par erreur ; ne change pas les titres et ne vide pas la colonne « Récapitulatif du » |
| *Articles* | facultatif : un article par ligne, colonne A (500 au plus), proposés à tous pendant la frappe |
| *Matériaux bordereau* | les listes types du bordereau matériaux (type, matériau, quantité) |
| *Signalements* | l'état se change plutôt dans l'appli ; ne change pas la ligne de titres |
| *Stockage*, *Purges* | la place du compte et ce qui peut aller à la corbeille (chapitre 11) |

Les autres onglets (*Journal*, *Mails en attente*, *Envois*, *Planifiés*, *Séries (journal)*…) sont écrits par l'appli : on les lit, on n'y touche pas.

## 5. Les mails automatiques

- **Les fiches** : chaque fiche part en PDF à ses destinataires. Si Google refuse un mail (quota du jour atteint, panne), il est **reporté** (onglet *Mails en attente*) et renvoyé toutes les 2 heures ; rien n'est perdu.
- **Le récapitulatif de 15 h 45** (du lundi au vendredi) : un mail au bureau avec toutes les demandes de quincaillerie et d'outils depuis le précédent. Aucun mail s'il n'y a rien. Seulement si « À commander (petit matériel) » est coché. Ce qui est déjà coché « Commandé » y figure avec « (déjà commandé) ».
- **Le point du vendredi** (vers 14 h, au conducteur de travaux seul) : les signalements de la semaine et leur état, le rappel des « Bloquant » restés « À traiter » depuis une semaine, et la santé de l'appli (mails en attente, place du compte, fiches bloquées). **Il part toujours, même vide** : s'il n'arrive pas un vendredi, quelque chose ne tourne plus (préviens Claude). Il a été mis en route une fois depuis l'éditeur du serveur.
- **Le point atelier du lundi** (mail à 7 h, programme du planning) : les rubriques **séries à planifier**, **commandes en retard**, **ARC manquants**, **livraisons après le besoin**, **arrivages de la semaine**, **séries placées avant l'arrivée de leur matériel** (et d'anciennes fiches « à valider » s'il en reste). Il ne part que si RÉGLAGES ATELIER dit « oui » **et** qu'il y a au moins une adresse (chapitre 9.1). À tout moment : menu **Point atelier : aperçu** (aucun mail ne part).
- **Les alertes** : quand quelque chose cloche (adresse fausse, onglet abîmé), l'appli envoie un mail d'alerte à l'administrateur, une fois par jour au plus. Si tu ne le comprends pas : ne coche rien de plus, transfère-le à Claude.

## 6. Le planning de la semaine

### 6.1 Les onglets

<!-- schema:semaine -->

- **De gauche à droite** : ACCUEIL, la semaine en cours, la suivante, SÉRIES, COMMANDES, À COMMANDER, AFFICHE A3, puis le reste. **Couleurs** : bleu = le planning, orange = l'atelier et les commandes, gris = technique.
- **ACCUEIL** : une page de liens ; plus bas, une **case à cocher par onglet technique caché** (LISTES, SALARIÉS, RÉGLAGES ATELIER…) : coche-la, l'onglet s'ouvre. Il se recache la nuit. N'écris rien d'autre sur cette page.
- **Cachés** : les semaines passées depuis plus d'une semaine, et les onglets techniques. Les semaines de plus de deux mois sont recopiées dans HISTORIQUE puis retirées (HISTORIQUE garde 12 mois).

### 6.2 Remplir une case

| Tu tapes | Tu obtiens |
|---|---|
| `901` | 901 LES TILLEULS (le numéro plus petit que le nom) |
| `901 903` ou `901 + 903` | les deux chantiers, l'un sous l'autre (4 au plus) |
| `+903` / `-903` | ajoute / retire ce chantier ; une case à la fois |
| `abs`, `cong`, `eco`, `for`, `fer` | Absent, Congés, École, Formation, Férié |
| `1/2 cong + 901` | ½ Congés, et dessous 901 LES TILLEULS |
| `Mr DUPONT`, `SAV` | accepté tel quel |

- Rien n'est jamais refusé ; le petit triangle rouge de Google sur une saisie libre est normal.
- `901 R+1` reste « 901 R+1 » : pour deux chantiers, mets des espaces. Si « +903 » remplace la case au lieu d'ajouter, tape toute la case (`901 903`).
- **Jamais de mot de santé** : écris **Absent** (une case qui en contient un passe en rouge).

### 6.3 Les véhicules, les couleurs, le binôme

- **Colonne A** : le véhicule de la semaine, écrit en petit ; toute la ligne du gars prend sa couleur (LISTES, colonnes F et G).
- **Ligne « véhicule du jour »**, sous chaque gars : seulement le jour où il change de véhicule ; sa case prend la couleur de ce véhicule (gris clair si ce camion n'est à personne cette semaine).
- **Absence** : case **gris foncé**, texte blanc. Une demi-journée d'absence avec un chantier garde la couleur du véhicule.
- **Le binôme** : les gars du même véhicule forment une équipe. Le chantier (ou le texte libre) tapé pour l'un se recopie dans la case **vide** du même jour de l'autre ; jamais une absence. L'équipier suit tes changements tant que tu n'as pas touché sa case à la main. Remplis le véhicule du jour **avant** les chantiers.

### 6.4 L'atelier dans la semaine

| Tu tapes | Tu obtiens |
|---|---|
| `hui 901` | Huisseries, et dessous 901 LES TILLEULS |
| `hui 901 + prep 903` | Huisseries / 901 LES TILLEULS, puis Préparation / 903 LES LILAS |
| `gt 903` | Gaines techniques / 903 LES LILAS (les initiales d'une tâche de plusieurs mots) |
| `hui b21` | Huisseries, et dessous la série B0021 |

- Les tâches sont dans LISTES, colonne K ; ajoute les tiennes. Deux lettres suffisent quand une seule tâche commence ainsi. Un début commun à deux tâches (« pré » : Préparation ou Prémontage) n'est pas deviné. Une tâche hors liste est acceptée ; « Vérifier la semaine » propose de l'ajouter.
- **« B » suivi d'un nombre** est lu comme une série (si elle existe et n'est ni faite ni annulée) : écris « plans B5 » plutôt que « B5 plans », et **« bât. B2 »** pour un bâtiment.

### 6.5 Vérifier, créer la semaine suivante, ajouter un gars

- **Case « Vérifier la semaine »** (ligne 2, à droite de « Publier ») : le programme complète, remet les couleurs et l'ordre, puis écrit « ✅ Rien à signaler (heure) » ou « ⚠ 3 remarques » (survole le résultat pour lire la liste). Elle ne bloque rien.
- **Créer la semaine suivante** : mêmes gars, véhicules, chantiers et largeurs ; pas les absences. Les placements d'atelier gardés pour cette semaine s'y écrivent.
- **Ajouter un gars… / Retirer un gars…** : dans la semaine ouverte et les suivantes, à sa place alphabétique. N'ajoute jamais une ligne à la main.
- **Largeurs de colonnes** : règle-les comme tu veux ; la semaine suivante les reprend.

### 6.6 Publier pour les gars, l'affiche A3

- **Publier** : coche **Publier pour les gars** (case B2). Dans les 10 minutes : le PDF est dans l'appli, la case se décoche, « Publié le 20/11 à 16 h 10 ». Changement après coup : « ⚠ Modifié depuis la publication » → **recoche**. Décocher avant la publication l'annule. Publie la semaine en cours et, dès qu'elle est prête, la suivante.
- **Affiche A3** : menu **Affiche A3 : vérifier, préparer, imprimer** : il vérifie, refait l'onglet AFFICHE A3 et ouvre la fenêtre d'impression en A3 paysage ; clique **Imprimer**. Couleurs absentes : **Plus de paramètres** → **Graphiques d'arrière-plan**. Rien ne s'ouvre : lien **ouvre le PDF A3** dans la petite fenêtre.
- **Raccourci clavier** (à régler une fois) : **Extensions → Macros → Importer une macro** → ligne *menuAffiche* → **Ajouter la fonction** ; puis **Gérer les macros** → tape **1** → **Mettre à jour**. Ensuite **Ctrl + Alt + Maj + 1** (le 1 du **pavé numérique**).
- **Texte trop petit sur l'affiche** : donne un **nom court** au chantier (LISTES, colonne C).

### 6.7 Les absences acceptées

- Une demande d'absence **acceptée** s'inscrit seule dans les cases du gars (« Congés », « École », « Formation », sinon « Absent »), la nuit et juste avant une publication. Une demi-journée s'ajoute sans rien retirer.
- L'onglet ABSENCES en tient le journal, avec **ce qui reste à inscrire à la main** (gars sans compte dans SALARIÉS, dates illisibles). Une case corrigée à la main n'est pas réécrite.

## 7. L'atelier : séries et prévision

### 7.1 Les séries

- Un numéro unique : **B** + 4 chiffres (B0001, B0002…), donné **par l'appli seule**, quel que soit le type. Le type (Huisseries, Plinthes, Gaines techniques…) est à part. Pour taper un numéro, « b21 » suffit.
- **Trois façons d'en créer une** : une fiche de fabrication envoyée de l'appli ; le lien **Nouvelle série** (RÉGLAGES ATELIER, ou page Séries d'atelier) ; la ligne **« ➕ »** de PRÉVISION ATELIER.
- **États** : à planifier → planifiée (placée) → en cours (le jour venu) → faite ; ou annulée.
- **Onglet SÉRIES** (le registre) : une ligne par série. Tu ne remplis que les colonnes **sur fond blanc** : opérateur, temps réalisé, « Faite le », remarque, « Portes commandées », « Vitrage commandé », type de portes ou de vitrage à commander. Les colonnes grises sont écrites par les programmes. **Ne tape jamais un numéro, ne supprime ni ne déplace une ligne.**
- Une série faite reste 15 jours dans PRÉVISION ATELIER, grisée ; sept jours après, sa ligne de SÉRIES est masquée et se lit dans SÉRIES FAITES. **ANCIENNES SÉRIES** : l'historique d'avant, à consulter seulement.

### 7.2 Le trajet d'une série tapée dans le planning

<!-- schema:serie -->

1. Ligne **« ➕ »** (tout en bas de PRÉVISION ATELIER) : **chantier** (liste déroulante qui se réduit pendant la frappe ; « 901 » suffit ; un numéro seul hors liste est refusé, un chantier hors liste comme un SAV est accepté), **type**, puis si tu veux la **désignation**, le **délai**, la **Qté**, les **heures**.
<!-- 1.17 -->
2. La **Qté** tapée avant « ok » est gardée : elle s'affiche sur la ligne de la série.
<!-- fin 1.17 -->
3. **ok** dans **N°** : la série s'affiche au-dessus avec **« ⏳a3f9 »** (quatre caractères à la place du numéro). Le numéro arrive en 10 à 20 minutes (ou bouton **Numéroter les séries tapées dans le planning**) et remplace « ⏳a3f9 » partout.
<!-- 1.17 -->
4. **prévue** (ou **p**) dans **N°**, au lieu de « ok » : la série est notée **sans numéro**. N° affiche **« prévue a3f9 »** sur **fond vert pâle**. Elle est gardée **aussi longtemps qu'il faut** (aucune durée limite, « Vérifier l'atelier » ne la réclame pas), **modifiable** (Désignation ✎, Délai ✎, Qté ✎, Heures ✎), **plaçable** (initiales, « Placer une série… »), **comptée dans la charge**, et visible dans les semaines comme une « ⏳ ». Elle ne compte pas dans les 20 séries qui peuvent attendre un numéro.
   - **La lancer** : tape **ok** dans son N° : elle passe en « ⏳ », puis reçoit son numéro. **Ses jours placés restent.**
   - **L'annuler** : efface son N°. Elle passe « annulée » dans SÉRIES (jamais supprimée), ses jours à venir sont retirés.
<!-- fin 1.17 -->
<!-- 1.17 -->
5. **Une « ⏳ » se modifie aussi** dans Désignation ✎, Délai ✎, Qté ✎, Heures ✎, comme une série numérotée ; ta saisie est gardée même si le numéro arrive pendant que tu tapes. « Faite ✎ » attend le numéro.
<!-- fin 1.17 -->
6. **Placée avant son numéro** : dans une semaine déjà créée, la case du gars porte tout de suite le titre et « **⏳a3f9 LES LILAS — Bât. A** » ; dans une semaine pas encore créée, le jour est gardé et écrit à sa création. Au numéro, la ligne devient « B0022 Pl. LES LILAS ». **Ne retape pas la ligne « ⏳… » à la main.**
7. **Annuler une « ⏳ »** : efface son « ⏳ » dans N° ; ses jours placés sont retirés.
8. **Refus** : deux séries du même chantier et du même type **sans désignation** (la seconde attend que la première ait son numéro : mets une désignation) ; 20 séries au plus en attente. Si le serveur la refuse (type inconnu) ou si elle attend depuis la veille, sa case N° est orange et sa note dit pourquoi ; la raison est aussi dans la colonne « Remarque » de SÉRIES.

### 7.3 L'onglet PRÉVISION ATELIER

<!-- schema:prevision -->

- **Une ligne par série à faire**, **une colonne par jour ouvré des 24 prochaines semaines**, et en haut **la charge de chaque gars** : jours pris / jours disponibles (absences, fériés et vendredis sans fabrication retirés). « 4/4 » = plein.
- **Les colonnes** : Cdt (le conducteur), Chantier, Type, **Désignation ✎** (la précision : bâtiment, étage, zone), **Délai ✎**, **Qté ✎**, N°, Gars, **Heures ✎**, Jours, Reste (jours encore à placer), **Faite ✎**. **Seules les colonnes « ✎ » se tapent** ; ailleurs, une frappe est effacée.
- **Le délai** : « 51 », « s51 » ou une date = la semaine 51 la plus proche ; une année tapée est gardée (« 2027-s51 »). Effacé : la série descend en bas de son type, « sans délai ».
- **Qté ✎** : un nombre seul ; il remplace à l'écran la quantité de la fiche sans l'effacer et ne calcule pas d'heures. **Heures ✎** : ta valeur l'emporte sur la fiche et sur le calcul ; efface-la et elles reviennent.
<!-- 1.17 -->
- **L'ordre des lignes** : par type (ordre réglable, chapitre 9.1), puis par délai ; les séries sans numéro (« ⏳ » et « prévue ») viennent après les autres de leur type. Tout en bas : la ligne « ➕ ».
<!-- fin 1.17 -->
- **Placer** : l'**initiale** du gars dans la case du jour (« t » ; deux gars : « t+k ») ; copier-coller et poignée acceptés. **Retirer** : efface la case. **Changer de gars** : tape l'autre initiale. Initiale **grise** = reçue, **noire** = écrite dans la semaine ; grise après une demi-minute : retape-la (le témoin dit « ⏳ 1 case(s) en attente »).
- **Refusé, avec un message en bas de l'écran** : un jour passé (corrige dans l'onglet de la semaine), un férié, un vendredi sans fabrication, un gars absent toute la journée, une initiale inconnue, une case qui a déjà 3 travaux.
- **Dans les deux sens** : ce qui est tapé dans l'onglet d'une semaine se relit ici. **L'onglet de la semaine fait foi.** Semaine pas encore créée : le placement est gardé (onglet caché PLACEMENTS À VENIR) et écrit à sa création.
- **Le titre dans la semaine** : « Huisseries », « Gaines techniques » ou « Vantaux GT » pour ces types, « Préparation » pour les autres (réglable). Deux séries du même titre le même jour chez un gars : le titre une seule fois. Le titre part avec la série quand il ne sert plus.
- **Deux séries le même jour pour un gars** : permis, rien ne le signale ; la charge compte une journée.
- **Faite ✎** : **x** (aujourd'hui) ou une date (« 12/11 ») ; effacée, la série est rouverte. Une date future est refusée.
- **Ne déplace pas une case en la glissant ou par couper-coller** ; n'ajoute ni ne retire de colonne ou de ligne dans cet onglet.

**Les couleurs de la grille**

| Couleur | Ce qu'elle dit |
|---|---|
| une couleur par gars | ses jours (SALARIÉS, colonne F) |
| **jaune vif** | la semaine du délai |
| **orange pâle** | la fenêtre de fabrication : les jours nécessaires à la série, juste avant la semaine du délai |
| initiale **rouge** | jour placé après le délai |
| gris clair | férié, ou vendredi sans fabrication |
| ligne gris moyen | série faite |
| bleu foncé | la semaine en cours |

<!-- 1.17 -->
**La couleur de la case N°** : celle de l'alerte **la plus grave** ; **toutes** les alertes restent écrites dans la **note** de la case (survole la case pour la lire). Une légende est en haut de la grille.

| Rang | Couleur | Alerte |
|---|---|---|
| 1 | **orange** | en retard sur le délai : « délai passé », « en retard sur le délai » (plus assez de jours avant la semaine du délai), « après délai » ; ou une « ⏳ » refusée, ou qui attend depuis la veille |
| 2 | **rouge clair** | matériel : la série est placée avant l'arrivée de sa commande (commande en retard ou pas partie) |
| 3 | **violet clair** | sans délai |
| 4 | **bleu moyen** | sans heures (la charge compte alors une journée par case) |
| 5 | **gris** | non versé : un jour placé qui n'a pas pu être écrit dans sa semaine (le gars n'y est pas, la case est pleine) |
| — | **vert pâle** | une série **prévue** (pas une alerte) |
<!-- fin 1.17 -->

- **Le témoin**, en haut à droite : « Rien à signaler. » ou « ⚠ 2 écart(s) : … ». Corrige, puis menu **Vérifier l'atelier**. Rien n'est effacé tout seul.

### 7.4 La prévision de charge (les heures)

- Les heures d'une série viennent, dans l'ordre : des **Heures ✎** tapées dans la grille ; sinon du **temps prévu** de la fiche ; sinon du **calcul** : les quantités de la fiche × ta **table des temps** (RÉGLAGES ATELIER). Les huisseries sont comptées par **Pd** (« 8x90 + 4x68 »), les châssis et portes vitrées par **vitrage** (« 6v »), les portes à oculus par **oculus** (« 2o »).
- Il manque un Pd, un nombre de vitrages ou d'oculus (« 3x? », « ?v ») : la série est **« sans heures »** ; aucun chiffre n'est inventé. **Vérifier l'atelier** donne la raison.
- **Qui voit la charge** : ce Sheet n'est partagé qu'avec l'encadrement. La charge n'est jamais sur l'affiche ni dans le PDF des gars, et rien n'est comparé par personne.

### 7.5 « Placer une série… » (menu)

- Clique d'abord sur la ligne de la série (SÉRIES ou PRÉVISION ATELIER), ou sur la case du gars le jour où il commence. Le programme demande ce qui manque (la série, le gars, le jour « 24/11 »), **montre les jours** qu'il va remplir et n'écrit qu'après ton accord.
- Il remplit autant de jours que le **reste à placer**, saute absences, congés, fériés (le **lundi de Pentecôte** selon le réglage) et vendredis sans fabrication, continue sur les semaines suivantes : une semaine pas encore créée garde ses jours et les reçoit à sa création (la semaine du premier jour, elle, doit exister). Case occupée : **sauter** ou **ajouter**. Jamais dans le passé.

### 7.6 Le renfort ponctuel à l'atelier

- Menu **Renfort à l'atelier…** : le nom d'un poseur ou d'un intérimaire, puis « 3 » (semaine 3) ou « 3 à 5 ». Il a sa ligne à l'atelier **ces semaines-là seulement** et ne compte dans la charge que ces semaines-là. Après, le poseur retrouve sa ligne de pose et son véhicule ; l'intérimaire s'en va.
- Changer ses semaines : relance le menu sur lui. Arrêter avant : relance et tape **0**.
- Pendant son renfort, un poseur n'a pas de ligne de pose (il ne reçoit pas de chantier dans l'appli). Rien n'est jamais effacé : une ligne qui porte encore quelque chose est laissée, et le message le dit. Les semaines passées ne changent pas.
- Le renfort est noté dans SALARIÉS, colonne « Renfort à l'atelier » ; pour garder le gars à l'atelier pour de bon, efface cette case. Le menu refuse un gars qui est déjà à l'atelier sans renfort noté. Jusqu'à **8 gars** à l'atelier.

### 7.7 Finir une série, « Comparer prévu / réalisé »

- **Finie** : **x** dans « Faite ✎ » (ou la date dans « Faite le » de SÉRIES, ou « faite » dans sa colonne État). Dans SÉRIES, écris l'**opérateur** et le **temps réalisé** : **le total de la série, tous gars confondus** (deux gars pendant 6 h : 12).
- **Comparer prévu / réalisé…** (menu, à la demande seulement) : il demande « Depuis quelle date ? » (vide = 6 mois ; « 01/06/2026 » ; « 01/06/2026 - 30/09/2026 »). Il lit les séries faites qui ont un temps réalisé et propose, pour chaque ligne de la table des temps : **valeur proposée = valeur actuelle × (réalisé ÷ prévu)** en moyenne. Résultat dans l'onglet **PRÉVU-RÉALISÉ** : valeur actuelle, proposée, écart, nombre de séries, mini et maxi, avertissements (« ⚠ échantillon trop petit » sous 5 séries ou 30 unités, « ⚠ très loin », « ⚠ à vérifier (faute de frappe ?) »), et les séries écartées avec leur raison.
- **Appliquer** : coche la case de la ligne (le jour du calcul seulement) ; la valeur va dans RÉGLAGES ATELIER et les séries **ouvertes** reprennent leurs heures. Relance ensuite : l'écart se réduit à chaque tour. **Retour arrière** : retape l'ancienne valeur (elle est dans la colonne « Valeur actuelle » du résultat).
- La colonne « Opérateur » n'est **jamais** lue : le résultat ne dit pas qui a fait quoi.

## 8. Les commandes

<!-- schema:commande -->

- **COMMANDES** : une ligne par commande, toutes familles (portes, vitrage, panneaux et chants, bois massif, quincaillerie, machines et consommables, divers). En haut les commandes en cours, en dessous les reçues. **Aucun programme n'envoie quoi que ce soit à un fournisseur.**

| Tu veux | Tu fais | Le programme écrit |
|---|---|---|
| noter un bon prêt, pas encore envoyé | une ligne : fournisseur, famille, chantier ou série, résumé | état **à commander** |
| relier à une série | « Série(s) » : `b21` (plusieurs : `b21 b22`) | B0021, le chantier, la famille, la semaine du besoin |
| dire que la commande est partie | « Commandée le » : la date, ou `a` | **commandée** |
| noter l'ARC | « ARC reçu le » : `a` ; « Livraison (ARC) » : `2` | « 2027-S02 » ; **ARC reçu** |
| livraison incomplète | « Reliquat » : ce qui manque | **reçue partiellement** (fond orange) |
| réception | coche **Reçu**, tape le **N° BL** | « Reçue le » ; **reçue** |
| annuler | coche **Annulée** (ne supprime pas la ligne) | **annulée** |

- **Sans série** : choisis le chantier (ou tape « 901 ») et la **semaine du besoin** (« 50 »).
- **Les alertes** se lisent dans la case **« État »**, après l'état : « commandée — ⚠ ARC manquant » (5 jours ouvrés sans ARC), « ARC reçu — ⚠ livraison après le besoin », « ⚠ en retard » (semaine de livraison passée : **ligne rouge**), « à envoyer » (bon pas parti, besoin dans moins de 4 semaines), « semaine à vérifier », « ARC modifié », « remplacée : à annuler ». En cliquant sur la case, la barre de formule ne montre que l'état : c'est normal.
- **À COMMANDER** : les séries dont le type demande des portes ou du vitrage et qui n'ont aucune commande partie (en rouge : déjà placée), et les bons pas partis. Coche **« Commandée »** : la ligne est créée dans COMMANDES (date, famille, chantier, série, résumé, besoin) ; il te reste le **fournisseur** (la livraison est alors estimée, suivie de « ? ») et le **n° de commande**. **« Rien à commander »** : tu as le stock (la série reçoit « sans » dans SÉRIES). **« Type de portes ✎ »** / de vitrage : liste de choix, texte libre accepté. Rien d'autre ne s'écrit dans cet onglet.
- **Cochée par erreur** : décoche tout de suite **dans SÉRIES** (« Portes commandées », « Vitrage commandé ») ; la ligne de COMMANDES est vidée si rien n'y a été tapé, sinon coche « Annulée ».
- **Rangement** : chaque nuit, à « Vérifier l'atelier » ou par le menu **Ranger les commandes**, les reçues (N° BL rempli) descendent sous les commandes en cours, la plus récente d'abord. Avec un reliquat, la ligne reste en haut, en orange : quand il est arrivé, efface-le ou écris « ras ». **Trois mois** après la réception (quinze jours après une annulation), la ligne est masquée, jamais supprimée : menu **Afficher toutes les commandes**. **CDE REÇUES** : l'historique.
- **Vue allégée** : « N° devis », « Besoin », « Alerte » et « Bon » sont des colonnes **cachées** (pas supprimées). Pour en revoir une : sélectionne les colonnes voisines, clic droit, *Afficher les colonnes* ; « Vérifier l'atelier » les recache.
- **Dans SÉRIES** : le rappel court (« ▸ ARC reçu S02 ») est dans les deux colonnes tout à droite. **« ⚠ »** : série placée alors que sa commande n'est pas partie, pas confirmée, en retard, ou annoncée après.
- **Tu tapes pendant que le programme calcule** : ta frappe gagne toujours.
- **Archiver** (quand « Vérifier l'atelier » dit que l'onglet approche de sa limite, pas avant plusieurs années) : **Afficher toutes les commandes**, clic droit sur l'onglet → Dupliquer, renomme « COMMANDES 2026 », puis supprime à la main, dans COMMANDES, les lignes reçues de l'année finie.

## 9. Les réglages du planning

Ces onglets sont cachés : menu **Afficher les onglets cachés**, ou la case de l'onglet sur la page ACCUEIL. Ils se recachent la nuit.

### 9.1 RÉGLAGES ATELIER

| Où | Quoi | À savoir |
|---|---|---|
| en haut : « Environnement », lien **Nouvelle série**, version du serveur | écrits à l'installation et par l'appli | **ne pas modifier** (sauf cliquer le lien) |
| colonnes A à C : préfixe « B », dernier numéro donné | écrits par l'appli | **ne pas modifier** |
| colonne E et G : **les types de série** et leur abréviation (« Huiss. », « Pl. ») | à toi | l'abréviation est écrite dans le planning (« B0021 Huiss. 901 ») |
| colonne F : **Ordre dans la prévision (1, 2, 3…)** | à toi | 1 en premier ; vide : l'ordre de la liste. La grille se redessine tout de suite |
| colonnes H et I : **commande de portes / de vitrage** | cases à cocher | les types qui demandent cette commande (ils sortent dans À COMMANDER) |
| colonne J : **Titre écrit dans la semaine** | à toi | vide : « Huisseries », « Gaines techniques », « Vantaux GT » pour ces types, « Préparation » pour les autres. Les titres déjà écrits ne sont pas refaits |
| colonne K : **Familles de commandes** | à toi | « Portes » et « Vitrage » doivent garder ces noms |
| colonnes M et N : délai de l'alerte « à envoyer » | 4 (semaines) | |
| — : « Prévision de charge : heures de travail par jour » | 7 | |
| — : **« Point atelier du lundi (mail à 7 h) : oui ou non »** | « non » au départ | « oui » pour le mail du lundi |
| — : **« Point atelier du lundi : adresses qui le reçoivent »** | séparées par des virgules | 5 au plus ; sans adresse, aucun mail |
| — : **« Lundi de Pentecôte travaillé : oui ou non »** | « non » | non : sauté comme un férié |
| — : **« Fabrication à l'atelier le vendredi : oui ou non »** | « non » | non : 4 jours par semaine et par gars, vendredi gris et refusé ; ce qui est déjà écrit un vendredi reste compté (« 5/4 »). « oui » pour une période où l'atelier fabrique le vendredi |
| colonne P : la liste des chantiers | une formule | **ne rien y écrire** |
| colonnes R et S : **la table des temps** | à toi | « jusqu'à … mm » (75, 98, 128, et plus) → heures par huisserie ; ligne **vitrage** (heures par vitrage) ; ligne **oculus** (heures par oculus). Aucune heure n'est écrite d'office : c'est toi qui les tapes |
| colonnes U et V : **types de portes / de vitrage à commander** | à toi | les listes de choix de la colonne « Type de portes ✎ » d'À COMMANDER |

Un réglage changé est pris en compte tout de suite (tout est recompté). Un « oui / non » illisible est signalé par « Vérifier l'atelier ».

### 9.2 LISTES

- **A, B, D** : les chantiers (numéro, nom, liste de saisie), écrits par le programme de publication depuis l'onglet *Chantiers* de l'appli (un chantier sans numéro ou « Terminé » n'y est pas). « Mettre à jour maintenant » : la case à cocher pour relire tout de suite. « ⚠ pas mise à jour le … » : l'ancienne liste est gardée, elle se remettra à jour la nuit.
- **C** : le **nom court** d'un chantier pour l'affiche (à toi ; il est gardé).
- **F, G** : les **véhicules** et leur **couleur** (« #RRGGBB », pastel).
- **I** : les autres cas (Absent, Congés, RTT, Récupération, École, Formation, Férié, Atelier, Bureau, SAV / divers).
- **K** : les **tâches de l'atelier** (Huisseries, Préparation, Gaines techniques, Vantaux GT…) : ajoute les tiennes à la suite.

### 9.3 SALARIÉS

| Colonne | Contenu | Qui l'écrit |
|---|---|---|
| A | Nom (prénom et initiale) : « Thomas R. » | menu Ajouter un gars |
| B | Équipe : Pose ou Atelier | menu |
| C | Véhicule habituel | toi |
| D | Compte de l'appli | **réservée au conducteur de travaux** (colonne verrouillée) : sert à inscrire les absences et à donner les chantiers dans l'appli |
| E | **Initiales à l'atelier** (« T », « Ba », « Be ») | « Vérifier l'atelier » si vide ; tu peux la changer |
| F | **Couleur à l'atelier (1 à 8)** : bleu, vert, orange, violet, rose, turquoise, olive, brun clair | idem |
| G | **Renfort à l'atelier** (« 2027-S02 à 2027-S03 ») | le menu Renfort |

- Deux gars qui commencent par la même lettre : « Ba » et « Be » ; tape « ba+be » pour les deux. Après un changement : relance **Vérifier l'atelier** (une frappe dans SALARIÉS ne redessine rien).
- Un nouveau gars reçoit la plus courte initiale libre et la première couleur libre ; celles d'un intérimaire reparti lui restent réservées.

### 9.4 FOURNISSEURS

- Une ligne par fournisseur, tenue par toi : **Fournisseur**, **Famille(s)** (séparées par une virgule), **Contact(s)**, **Adresse mail**, **Téléphone**, **Mode de commande** (bon joint, texte du mail, site ou devis signé), **Délai habituel (semaines)** (« 6 », ou « Portes 6, Vitrage 3 » : il sert à estimer la livraison), **À consulter**, **Remarque**. Ne change pas les titres.
- Il sert de liste de choix à COMMANDES ; un fournisseur d'une seule famille remplit la famille tout seul. Un fournisseur hors liste est accepté et signalé par « Vérifier l'atelier ».

## 10. Ce que fait chaque menu du planning

Menu **Planning Loué**, en haut du Sheet du planning (sur PC).

| Menu | Ce qu'il fait |
|---|---|
| **Vérifier la semaine** | comme la case du même nom : complète, remet couleurs et ordre, et montre les remarques dans une fenêtre (case trop chargée, tâche hors liste, début de tâche ambigu…) |
| **Affiche A3 : vérifier, préparer, imprimer** | vérifie la semaine, refait l'onglet AFFICHE A3, ouvre la fenêtre d'impression en A3 paysage. À refaire après chaque changement |
| **Vérifier l'atelier (séries, commandes)** | relit les cases d'atelier, remet les états des séries, **redessine PRÉVISION ATELIER en entier**, écrit les placements gardés, masque les séries faites, recalcule les commandes et les range, relit FOURNISSEURS, pose les initiales et couleurs manquantes, et liste ce qui est à regarder. Il propose (Oui / Non) de retirer les titres de tâche restés seuls et les jours à venir d'une série faite. Ne bloque jamais rien |
| **Afficher toutes les commandes** | remontre les lignes masquées de COMMANDES, jusqu'à la nuit suivante |
| **Ranger les commandes (les reçues en bas)** | en haut les commandes en cours, en dessous les reçues (la plus récente d'abord), puis les annulées ; aucune ligne supprimée |
| **Point atelier : aperçu** | le texte du point du lundi dans une fenêtre ; aucun mail ne part |
| **Placer une série…** | remplit les cases d'un gars de l'atelier sur le reste à placer, après t'avoir montré les jours (chapitre 7.5) |
| **Comparer prévu / réalisé…** | mesure les temps réels d'après les séries faites, dans l'onglet PRÉVU-RÉALISÉ (chapitre 7.7) |
| **Créer la semaine suivante** | nouvel onglet : mêmes gars, véhicules, chantiers et largeurs, sans les absences ; y écrit les placements d'atelier gardés |
| **Ajouter un gars…** | dans la semaine ouverte et les suivantes, à sa place alphabétique (pose ou atelier) |
| **Retirer un gars…** | idem ; les semaines passées ne changent pas ; il dit si un renfort est encore noté |
| **Renfort à l'atelier…** | un poseur ou un intérimaire à l'atelier pour « 3 » ou « 3 à 5 » ; « 0 » pour terminer (chapitre 7.6) |
| **Ranger les onglets** | remet l'ordre, cache les anciennes semaines et les onglets techniques, pose les couleurs, refait ACCUEIL (fait seul chaque nuit) |
| **Afficher les onglets cachés** | remontre les onglets techniques ou tous les onglets cachés, jusqu'à la nuit |
| **Installer le planning (une seule fois)** | crée LISTES, SALARIÉS (colonne « Compte de l'appli » verrouillée) et une première semaine ; ne touche pas à ce qui existe |
| **Installer les séries d'atelier (une seule fois)** | crée SÉRIES, SÉRIES FAITES, RÉGLAGES ATELIER (types, réglages, table des temps sans heures) ; relançable sans danger |
| **Installer les commandes d'atelier (une seule fois)** | crée COMMANDES, À COMMANDER, CDE REÇUES et les listes de RÉGLAGES ATELIER ; la première fois, propose de marquer « sans » les séries déjà en cours |
| **À propos** | les versions des programmes |

## 11. Les limites du compte Google gratuit

Le compte est un compte Google gratuit. Ses limites (elles peuvent changer : Google les publie sur sa page « Quotas for Google Services ») :

| Limite | Ce que ça veut dire pour toi |
|---|---|
| **100 destinataires de mails par jour** | chaque adresse d'une fiche compte. Au-delà, les mails sont **reportés** au lendemain (onglet *Mails en attente*) ; rien n'est perdu. D'où les plafonds de l'appli : 10 demandes urgentes par jour, 2 adresses tapées à la main par fiche, 10 adresses de la liste par note |
| **15 Go pour Drive, Gmail et Photos ensemble** | onglet *Stockage* : la place utilisée (alerte à 80 %), le poids de chaque chantier, la place pour d'autres chantiers. Les mails envoyés comptent aussi |
| 6 minutes par programme, 90 minutes par jour de passages automatiques | c'est pourquoi les programmes travaillent par petits morceaux (toutes les 10 minutes, la nuit). Une publication peut attendre le passage suivant |

**Faire de la place** : onglet *Purges* du Sheet de l'appli. Le serveur propose ce qui peut aller à la corbeille (anciens indices du carnet, chantiers terminés depuis 30 jours, mails envoyés de plus de 3 mois). Coche **« Mettre à la corbeille »** sur une ligne « Proposé » ; c'est fait dans la demi-heure. **« Annuler »** pendant 25 jours : tout ressort de la corbeille. La place est libérée 30 jours après (la corbeille compte dans les 15 Go). MEGA garde l'archive maître.

## 12. En cas de problème

### Pour les gars

| Tu vois | Tu fais |
|---|---|
| ⏳ fiche en attente | rien : elle part au retour du réseau, même appli fermée. **Ne la refais pas** |
| « Pas encore confirmée par le bureau » | rien : l'appli redemande seule |
| « Brouillon retrouvé » | **Restaurer** (vérifie le chantier du bandeau) |
| bandeau rouge « Brouillon NON enregistré » | envoie la fiche avant de fermer ; fais de la place dans le téléphone |
| pas de réseau sur le chantier | remplis et envoie quand même ; les plans se lisent s'ils ont été téléchargés |
| quelque chose de bloquant, sans réseau | **téléphone au bureau** |
| « identifiant bloqué », mot de passe oublié | demande un nouveau provisoire au bureau |
| un chantier manque | demande au bureau ; en attendant, **Fiches** |
| « Trop de fiches aujourd'hui pour ce compte » | la fiche reste dans le téléphone : **Réessayer** demain, ou vois avec le bureau |
| tout le reste | **préviens le bureau** (le conducteur de travaux) |

### Pour le conducteur de travaux

| Tu vois | Tu fais |
|---|---|
| une série garde « ⏳ » plus de 20 minutes | appli, **Séries d'atelier** → **Numéroter les séries tapées dans le planning**. Toujours rien : lis la colonne « Remarque » de sa ligne dans SÉRIES (la raison y est). Les séries d'atelier doivent être allumées (onglet *Réglages*) |
| la case N° d'une série est orange avec « refusée » | corrige la ligne dans SÉRIES (type inconnu, chantier vide) ; le numéro viendra au passage suivant |
| « ⚠ Pas encore publié (…) : nouvel essai dans 10 minutes » | attends. Au 3e échec la case se décoche : recoche plus tard |
| « ⚠ Onglet illisible, pas publié : la ligne 14 … » | efface ce qui a été tapé sous le tableau ; si les repères ont été effacés : *Fichier → Historique des versions* |
| « ⚠ Trop tôt » | la semaine est à plus de 5 semaines : recoche plus tard |
| un message du planning que tu ne comprends pas | lis-le jusqu'au bout (il dit souvent quoi faire), puis menu **Vérifier l'atelier** |
| PRÉVISION ATELIER montre n'importe quoi | menu **Vérifier l'atelier** : il la redessine en entier (rien n'y est gardé à part) |
| une initiale reste grise | attends une demi-minute ; sinon tape une autre case, puis retape l'initiale |
| le témoin dit « ⚠ 2 écart(s) » | corrige la case de la semaine (gars absent, case pleine), puis **Vérifier l'atelier** |
| une série passée « en cours » par erreur (« B5 plans ») | corrige la case, puis remets son état à la main dans SÉRIES |
| SÉRIES a ses colonnes mélangées après « Vérifier l'atelier » | **ne touche à rien** dans SÉRIES, préviens Claude : l'onglet d'avant est dans une copie cachée « SÉRIES copie … » |
| un chantier manque dans LISTES | il n'a pas de numéro dans l'onglet *Chantiers* de l'appli, ou il est « Terminé » ; sinon coche « Mettre à jour maintenant » |
| le mail du vendredi n'est pas arrivé | préviens Claude |
| une demande de Google d'**autorisation** que personne n'a annoncée | **n'accepte pas**, envoie une capture à Claude |
| un mail d'alerte que tu ne comprends pas | ne coche rien de plus, transfère-le à Claude |

### Revenir en arrière

- **Une case ou un onglet abîmé** : Ctrl + Z tout de suite, ou *Fichier → Historique des versions* (Google garde les versions précédentes du Sheet).
- **Une fonction de l'appli qui pose problème** : décoche son interrupteur dans l'onglet *Réglages* (« À commander (petit matériel) », « Séries d'atelier »…) : elle s'éteint tout de suite, rien n'est perdu.
- **L'appli elle-même** : préviens Claude ; l'ancienne version se remet en quelques minutes.
- **Le planning** : il continue de marcher seul, même si l'appli a un souci ; ne coche plus « Publier » si le PDF est faux (un PDF publié se retire à la main du dossier Drive « Planning »).
- **Qui appeler** : les gars → **le bureau** ; le bureau → **Claude**.

## 13. Ce qu'il ne faut pas faire

- Ne supprime pas la **colonne H** cachée d'une semaine ; ne renomme pas un onglet de semaine ; n'ajoute pas de ligne à la main (menu **Ajouter un gars…**).
- Ne modifie pas les onglets APPLI, ABSENCES, PLACEMENTS À VENIR, ni les colonnes A, B, D de LISTES.
- Dans SÉRIES : ne tape jamais un numéro, ne supprime ni ne déplace de ligne.
- Dans COMMANDES : ne supprime, ne déplace ni ne trie de ligne ; ne change pas la ligne de titres ; n'écris pas dans État, Alerte et les trois dernières colonnes ; ne colle pas un bloc par-dessus des lignes masquées (affiche d'abord toutes les commandes).
- Dans PRÉVISION ATELIER : n'ajoute ni ne retire de colonne ou de ligne, ne glisse pas une case.
- Ne partage le Sheet de l'appli avec personne ; le Sheet du planning seulement avec l'encadrement.
- Ne change pas le nom d'un réglage (colonne A de *Réglages*), ni les titres des onglets de l'appli.
- N'écris jamais un mot de santé dans le planning.

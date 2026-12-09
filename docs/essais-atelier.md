# Séance unique d'essais — atelier (séries, commandes, prévision de charge), planning 1.5, groupe B et mail unique

> Pour Franck. **Une seule séance sur TEST**, puis la production marche par marche.
> Livraison : dossier `chantier-pro-lot16`, branche `lot-17` — **serveur v11.7**, **appli 10.8**, **Planning Loué 1.5** (les deux programmes de `A-COLLER-PLANNING/`).
> Elle contient tout ce qui n'est pas encore en production : groupe B (« À commander », point du vendredi), mail unique, lot 16 (séries d'atelier), lot 16 C (commandes, fournisseurs, boîte des commandes), lot 17 (prévision de charge, délais, point du lundi, vue « Atelier »), planning 1.3.
> **État au 09/12/2026** : construit et testé contre le faux serveur, le faux Google et dans Chrome. **Rien n'a tourné chez Google.** Tout ce qui est nouveau arrive **éteint**.
> **Ne passe à la marche suivante que si la précédente est verte.** Sinon : arrête-toi et envoie-moi une capture.

## L'ordre de mise en service

| Marche | Quoi | Où | Qui |
|---|---|---|---|
| 0 | Production du **groupe A** (déjà essayé) | production | toi, `docs/essais-groupes.md` |
| 1 | Installation de cette livraison | TEST | toi (15 min), puis moi |
| 2 | Tes essais | TEST | toi (1 h, en deux fois si tu veux) |
| 3 | Serveur et appli | production | toi (20 min) |
| 4 | Programme du planning, puis programme de publication | vrai planning | toi (15 min) |
| 5 | Fichiers du « jour 1 » relus et collés | vrai planning | toi |
| 6 | Ce que tu allumes, un par un, quand tu veux | production | toi |

Rien de la marche 3 à 6 sans ton « essais faits » et mon accord.

## Marche 1 — installer sur TEST

1. Dans `chantier-pro-lot16` : `node outils\envoyer-test.js --avec-porte` (le serveur de TEST ; « À propos » doit dire **v11.7** et **10.8**).
2. **Planning TEST** : colle `A-COLLER-PLANNING/1-Programme-du-planning.gs` (dans le Sheet : *Extensions → Apps Script*, Ctrl+A, coller, Ctrl+S) et `2-Programme-de-publication.gs` (dans le projet de publication de TEST ; **s'il n'existe pas encore, crée-le : encadré juste dessous**). Recharge le Sheet (F5). Menu **Planning Loué → À propos** : « Planning Loué 1.3 ».
3. **Une autorisation de plus, une seule** : le programme de **publication** demande maintenant le droit d'**envoyer des mails** (pour le point atelier du lundi, aux adresses que tu écris toi-même dans RÉGLAGES ATELIER, éteint par défaut). Dans le projet de publication, lance **`verifierPublication`** à la main (liste en haut → ▶) et accepte. **Aucune autre autorisation nouvelle** ne doit apparaître, ni dans le planning, ni dans l'appli : si c'est le cas, n'accepte pas et dis-le-moi.
4. Menu **Installer les séries d'atelier (une seule fois)**, puis **Installer les commandes d'atelier (une seule fois)** (détail et réponses aux questions : `docs/lot16-procedure.md`, étape A, et `docs/lot16c-procedure.md`, étapes 0 et A).
5. Tu me dis « envoi fait ». Je pose les déclencheurs de TEST, je lance l'installation côté appli et mes essais automatiques, puis je te dis « à toi ».
6. Tu coches la case **Séries d'atelier** dans l'onglet *Réglages* du Sheet TEST.

### Si le projet de publication de TEST n'existe pas encore (15 minutes, une seule fois)

Les essais du planning, des séries et des commandes marchent **sans lui**. Il sert à : la liste des chantiers recopiée de l'appli (onglet LISTES), le rangement des onglets pendant la nuit (geste A17), la vérification des adresses du point du lundi (geste B18) et son envoi d'essai. Comme ce programme ira ensuite dans le vrai planning, mieux vaut qu'il ait tourné une fois sur TEST.

1. **script.google.com** (compte de Loué) → **Nouveau projet**. Nomme-le **« Planning Loué TEST — publication »** (le mot TEST dans le nom : tu ne le confondras pas avec le vrai).
2. Efface le contenu de `Code.gs`, colle tout `A-COLLER-PLANNING/2-Programme-de-publication.gs` du dossier `chantier-pro-lot16`. **Enregistre** (Ctrl+S).
3. Roue dentée **Paramètres du projet** : le fuseau horaire doit être celui de **Paris**. Plus bas, **Propriétés du script** → **Ajouter une propriété du script**, trois fois :

   | Propriété (à taper telle quelle) | Valeur | Où la lire |
   |---|---|---|
   | `PLANNING_ID` | l'identifiant du Sheet **« Planning Loué TEST »** | dans son adresse, entre `/d/` et `/edit` |
   | `APPLI_SHEET_ID` | l'identifiant du Sheet **« ChantierPro TEST »** (il n'est que **lu**) | dans son adresse, entre `/d/` et `/edit` (c'est la 2ᵉ ligne de `_prive\ids-test.txt`) |
   | `DOSSIER_PLANNING_ID` | l'identifiant du dossier **« Planning »** du Drive **« CHANTIERPRO-TEST »** | ouvre ce dossier : dans l'adresse, après `/folders/` |

   Si le projet Apps Script de l'appli **de TEST** a déjà les propriétés `PLANNING_SHEET_ID` et `DRIVE_PLANNING_ID`, ce sont les mêmes valeurs que `PLANNING_ID` et `DOSSIER_PLANNING_ID` : recopie-les. **Ne mets aucune autre propriété** (ni sauvegarde, ni boîte des commandes : elles restent éteintes). **Enregistre les propriétés du script.**
4. Retour à l'éditeur : fonction **`verifierPublication`** → **Exécuter** → autorise. Comme le projet est neuf, Google montre **toute** la liste d'un coup, et c'est normal ici : feuilles de calcul, fichiers Drive, service externe (la fabrication du PDF), s'exécuter en ton absence, **envoyer des e-mails** (le point du lundi). **Coche « Tout sélectionner »** : l'écran de Google a maintenant une case par droit, et un droit non coché est refusé ensuite **sans que Google le redemande**.
5. **Journal d'exécution**, à lire avant d'aller plus loin :
   - `✅ Planning (PLANNING_ID) : « Planning Loué TEST », …` → **le nom doit contenir TEST**. Si tu lis le nom du vrai planning : **arrête-toi**, corrige la propriété, ne lance rien d'autre ;
   - `✅ Sheet de l'appli … : N ligne(s) dans l'onglet Chantiers` → N est le nombre de chantiers de ta copie de TEST (pas celui de la vraie liste) ;
   - `✅ Dossier « Planning » de l'appli … : « Planning »` ;
   - « Copie de sauvegarde : pas réglée », « Boîte des commandes : éteinte », deux ❌ pour les minuteries, « Point atelier du lundi : éteint » : tout cela est attendu.
6. Fonction **`installerPublication`** → Exécuter : les deux minuteries passent à ✅ (toutes les 10 minutes, et la nuit vers 3 h).
7. Dans le Planning TEST, onglet LISTES : coche **« Mettre à jour maintenant »** (N2). Dans les 10 minutes, les colonnes A à D se remplissent avec les chantiers de la copie de TEST.
8. **À la fin des essais** (après le geste A17 du lendemain matin) : fonction **`arreterPublication`** → Exécuter, pour que rien ne tourne pour rien sur TEST.

### Si un programme dit « Vous n'êtes pas autorisé à appeler… » (droits donnés en partie)

Depuis 2025, l'écran d'autorisation de Google laisse choisir les droits un par un (source : *Authorization Scopes*, « Handle granular OAuth permissions », developers.google.com/apps-script/concepts/scopes). Si une case n'a pas été cochée, ou si un autre programme a été autorisé par erreur dans le même projet, le programme tourne avec des droits réduits et Google ne redemande rien. Pour faire revenir l'écran, **dans le projet concerné et lui seul** :

1. Ouvre l'éditeur **depuis le bon Sheet** (*Extensions → Apps Script*) : c'est ce qui garantit que tu es dans le bon projet.
2. À gauche, **＋ → Script**, nomme le fichier `Temporaire`, colle ces trois lignes, enregistre :

   ```
   function redemanderAutorisations() {
     ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
   }
   ```
3. Choisis la fonction `redemanderAutorisations` → **Exécuter**. L'écran d'autorisation revient : **coche « Tout sélectionner »**, puis Continuer.
4. Relance la vérification habituelle (`verifierConfig` pour l'appli, `verifierPublication` pour la publication), puis supprime le fichier `Temporaire` (⋮ à côté de son nom → Supprimer).

Cette fonction n'agit que sur le projet où elle est lancée. **À partir du prochain envoi, plus besoin du fichier `Temporaire`** : `verifierConfig` (appli) et `verifierPublication` (publication) commencent eux-mêmes par ce contrôle, et la fonction `redemanderAutorisations` existe dans les deux programmes. **Ne passe pas par la page « Connexions tierces » du compte Google** : deux projets peuvent y porter le même nom, et retirer l'accès du mauvais arrêterait la production.

## Marche 2 — tes essais sur TEST

### A. Planning 1.3 (20 minutes, au PC)

Prends deux gars de la pose qui ont **le même véhicule** en colonne A (« l'équipe »), et un troisième d'un autre véhicule.

| N° | Tu fais | Tu dois voir |
|---|---|---|
| 1 | Case vide du premier gars de l'équipe, mardi : tape deux numéros de ta liste séparés par une espace (`418 384`) | les deux chantiers l'un sous l'autre ; **la case du mardi de son équipier se remplit pareil** |
| 2 | Même case : tape `+` et un troisième numéro (`+403`) | le troisième chantier **s'ajoute** ; l'équipier suit. **Si la case ne contient plus que ce numéro, dis-le-moi** (Google a lu un nombre : c'est le point que je ne peux pas vérifier ici) |
| 3 | Même case : tape `-384` | ce chantier est retiré, les autres restent ; l'équipier suit |
| 4 | Case de l'**équipier** : tape autre chose à la main. Puis change la case du premier | la case de l'équipier **ne bouge plus** |
| 5 | Mercredi : remplis la case du premier, puis tape `cong` dans cette même case | le premier est en congés ; l'équipier **garde** son chantier |
| 6 | Jeudi, ligne « véhicule du jour » du troisième gars : choisis le véhicule de l'équipe | sa case du jeudi et la case véhicule du dessous prennent **la couleur de l'équipe** |
| 7 | Jeudi : tape un chantier dans la case vide du premier gars de l'équipe | le chantier se recopie chez son équipier **et chez le troisième gars** (il est dans ce véhicule ce jour-là) |
| 8 | Vendredi, « véhicule du jour » d'un gars : tape un véhicule que personne n'a cette semaine | les deux cases sont **gris clair** |
| 9 | Atelier : `hui 403 418 gt 432` | Huisseries / deux chantiers, puis Gaines techniques / un chantier ; les deux tâches en gras |
| 10 | Atelier : `gaines spéciales 432`, puis menu **Vérifier la semaine** | même présentation que les autres ; la fenêtre propose d'ajouter « Gaines spéciales » à la liste : **Oui** |
| 11 | Menu **Affiche A3** | toutes les lignes des gars **à la même hauteur** ; toutes les cases normales à la même taille ; la case du jeudi du troisième gars à la couleur de l'équipe, avec le véhicule écrit en petit en bas de la case ; **une seule feuille** dans la fenêtre d'impression |
| 12 | Charge une case de l'atelier exprès (deux tâches, quatre chantiers aux noms longs), menu **Affiche A3** | sur l'affiche, la case est **condensée** : une ligne par tâche, avec les **noms courts** (« Huisseries : 403 OPALE, 418 BELLE ÉPOQUE »), jamais plus petit que 7 points. Si elle reste illisible, « Vérifier la semaine » dit « case trop chargée » |
| 13 | Menu **Ranger les onglets** | ordre : ACCUEIL, semaine en cours, suivante, SÉRIES, COMMANDES, À COMMANDER, AFFICHE A3 ; LISTES, SALARIÉS, APPLI, ABSENCES, RÉGLAGES ATELIER cachés ; onglets bleus, orange, gris |
| 14 | Onglet **ACCUEIL** : clique un lien ; puis, plus bas (« ONGLETS TECHNIQUES »), **coche la case** de LISTES | le lien t'amène sur l'onglet ; la case cochée **affiche et ouvre LISTES**, puis se décoche. Tu peux le modifier ; il sera caché de nouveau le lendemain matin |
| 15 | Menu **Afficher les onglets cachés** → Oui | les onglets techniques reviennent, tout à droite ; LISTES contient « Gaines spéciales » en colonne K |
| 16 | Menu **Créer la semaine suivante** | la nouvelle semaine se place juste après la semaine en cours |
| 17 | **Le lendemain matin** | les onglets techniques sont de nouveau cachés, l'ordre est bon |
| 18 | Sur ton téléphone : remplis une case | la saisie marche comme avant (pas plus lente : **plus de 4 secondes par frappe, dis-le-moi**) |
| 19 | Atelier : `van 901` (avec « Vantaux GT » dans ta liste). Puis, si deux tâches de ta liste commencent pareil (Préparation et Prémontage), `pré 901` et **Vérifier la semaine** | `van` → **Vantaux GT** (deux lettres suffisent quand une seule tâche commence ainsi). `pré 901` reste tel quel et « Vérifier » dit que « pré » est le début de plusieurs tâches |

### A bis. Planning 1.4 — tes retours du bloc A, à revoir une fois le programme recollé (10 minutes)

Recolle d'abord `A-COLLER-PLANNING/1-Programme-du-planning.gs` dans le Planning TEST (« À propos » doit dire **1.4**), puis `2-Programme-de-publication.gs` dans le projet de publication de TEST.

| N° | Tu fais | Tu dois voir |
|---|---|---|
| 1 | Case vide du premier gars de l'équipe : tape `essai` (un texte libre) | le texte **se recopie** chez son équipier |
| 2 | Autre jour, même gars : tape `rtt`, puis `cong`, puis `½ congés` et un chantier dessous | rien ne se recopie pour une absence ; du mélange, **seul le chantier** arrive chez l'équipier |
| 3 | Regarde la case où tu as mis `rtt` ou `cong` | fond **gris foncé**, texte **blanc**, quel que soit le véhicule |
| 4 | Regarde la case « ½ Congés » + chantier | elle **garde la couleur du véhicule** (le gars travaille ce jour-là) : dis-moi si tu la préfères gris foncé |
| 5 | « Véhicule du jour » : un véhicule que personne n'a cette semaine | les deux cases en **gris clair**, bien différent du gris foncé |
| 6 | Atelier : mets un gars en `cong` | sa case est gris foncé aussi |
| 7 | Menu **Affiche A3** | à la pose, **un chantier seul est écrit à la taille des prénoms**, comme deux chantiers ; à l'atelier, une, deux ou trois lignes à la **même taille** ; le véhicule du jour **en petit en bas de la case** (« N°9 Trafic »), plus de crochets ; les absences en gris foncé ; **aucun numéro de chantier coupé** |
| 8 | Imprime-la en A3 | les deux gris se distinguent ; le texte blanc se lit sur le gris foncé |
| 9 | **Planning 1.5** (programme recollé, « À propos » = 1.5) : menu **Vérifier la semaine**, puis menu **Affiche A3** | dans le planning, le véhicule de la colonne de gauche est écrit **en petit** (une semaine déjà créée le prend à « Vérifier la semaine ») ; sur l'affiche aussi, et la colonne « Véhicule » est plus étroite |

### B. Séries d'atelier (20 minutes)

Les 10 gestes du tableau de `docs/lot16-procedure.md`, étape B (numéros **B0001**, **B0002**…). En plus :

| N° | Tu fais | Tu dois voir |
|---|---|---|
| 11 | Sur une fiche de fabrication, bloc « Huisserie seule » : deux lignes avec leur **type de support** et son épaisseur (Cloison 72, puis Feuillure), leur quantité, et le temps prévu ; valide | la case **« Section (Pd) »** de chaque ligne montre en gris le Pd calculé (90, puis 68) ; dans SÉRIES, la colonne des quantités porte « 3x68 + 5x90 » (tes chiffres), la colonne « Heures prévues » ton temps. Une case « Section » remplie à la main l'emporte |
| 12 | Onglet RÉGLAGES ATELIER, table des temps par épaisseur (colonnes R et S) : tape tes temps (fichier `_prive\jour1-atelier\temps-par-epaisseur-a-coller.txt`), puis menu **Vérifier l'atelier** | la prévision de charge de la série se calcule ; une série dont une épaisseur manque (« 3x? ») est dite « à vérifier », jamais comptée à moitié |
| 13 | Avec un compte de poseur, dans un chantier qui a une série : tuile **Atelier** | les séries du chantier : numéro, type, état, semaines prévues. **Ni opérateur, ni temps, ni montant** |
| 14 | Menu **Point atelier : aperçu** | le texte du point du lundi s'affiche ; **aucun mail ne part** |
| 15 | Fiche de fabrication : ajoute un bloc **« Châssis »** (1 châssis, **3 vitrages**) ; sur une porte, nature **Vitrée** et **2 vitrages** ; envoie | dans SÉRIES, les quantités finissent par « 5v » (5 vitrages). Sans le nombre de vitrages : « ?v », et la série est dite « sans heures » |
| 16 | RÉGLAGES ATELIER, table des temps (colonnes R et S) : sur la ligne **« vitrage »**, tape tes heures par vitrage ; menu **Vérifier l'atelier** | les heures de la série = huisseries par Pd **+** vitrages × ta valeur |
| 17 | Avec un compte de poseur, envoie une fiche avec un temps prévu. Avec ton compte, page **Séries** → « à valider » : **corrige les heures et les quantités**, valide | dans SÉRIES, les deux cases portent **tes** corrections. Refais l'essai en tapant d'abord une valeur à la main dans la case du registre : elle n'est **pas** remplacée |
| 18 | RÉGLAGES ATELIER : case **« Point atelier du lundi : adresses qui le reçoivent »** : tape ton adresse (plusieurs : séparées par des virgules, 5 au plus). Dans le projet de publication, lance `verifierPublication` | « adresses : 1 réglée(s) ». Case vide : « AUCUNE lisible : rien ne partira » |
| 19 | **Placer une série** : une série de 3 jours prévus (dernière colonne de SÉRIES : reste 3). Dans la semaine prochaine, tape « Congés » le mercredi d'un gars de l'atelier. Clique sur la ligne de la série dans SÉRIES, puis menu **Placer une série…** : jour = le mardi (« jj/mm »), gars = le début de son nom | une fenêtre montre **mardi, jeudi, vendredi** et « Absence(s) sautée(s) : mer. » ; après OK, les trois cases portent la tâche et la série (« Huisseries » / « B00xx Huiss. … ») ; dans SÉRIES : jours placés 3, reste 0 |
| 20 | Même commande, en cliquant d'abord sur **la case du jeudi** d'un gars (série de 3 jours), alors que la semaine d'après **n'existe pas** | une seule question (la série) ; jeudi et vendredi sont écrits ; le message dit que la semaine suivante n'existe pas et qu'il reste 1 jour ; à droite de la semaine, la zone de charge dit « … dont 1 placée(s) en partie : B00xx reste 1 j ». Crée la semaine, relance : le lundi est écrit |
| 21 | Même commande sur un jour où la case du gars porte déjà un chantier | **une** fenêtre avec les deux solutions : **Oui** = sauter la case, **Non** = ajouter la série dans la case (au-dessus du chantier ; la journée compte alors pour moitié) ; **Annuler** n'écrit rien. Essaie aussi un jour passé (refusé) et une série « faite » (refusée) |
| 22 | Après le geste 20 (série placée en partie) : regarde, à droite de la semaine, la liste **« SÉRIES À PLANIFIER »** | la série y est **toujours**, avec son **reste** dans la colonne « Reste (j) » ; une fois le dernier jour placé, elle en sort. **Si la liste affiche une erreur (#ERROR!, #VALUE!…), dis-le-moi : cette formule ne s'essaie que chez Google** |
| 23 | Fiche de fab : une porte de nature **« À oculus »**, **sans** nombre dans la case « Vitrages ou oculus » ; valide ; menu **Vérifier l'atelier** | dans SÉRIES, les quantités finissent par « ?o » ; « Vérifier l'atelier » dit « Série B00xx : sans heures prévues (nombre d'oculus manquant…) ». Avec le nombre (2) et tes heures sur la ligne **« oculus »** de la table des temps : les heures se comptent |
| 24 | Fiche de fab, huisserie : dans « Section (Pd) », écris **57x90** | dans SÉRIES, la quantité est comptée en **x90** |
| 25 | RÉGLAGES ATELIER : la case **« Lundi de Pentecôte travaillé »** | elle est là, à « non » (le lundi de Pentecôte est sauté par « Placer une série ») ; « oui » le rend travaillé |

### C. Commandes (10 minutes)

Les 11 gestes du tableau de `docs/lot16c-procedure.md`, étape B. La boîte des commandes (C3) reste **éteinte** : elle s'essaiera quand le premier skill écrira ses fichiers (`docs/lot16c-procedure.md`, seconde partie).

### D. Groupe B et mail unique

Leurs essais sont dans `docs/essais-groupes.md` (groupe B) et `docs/lot5b-procedure.md` (mail unique, réglage `MAIL_UNIQUE`). Une vérification de plus si tu allumes `MAIL_UNIQUE` sur TEST : valide une fiche de fabrication → **un seul mail**, les destinataires en copie cachée.

### Ce que seul Google peut dire (regarde-le pendant ces essais)

- ce que devient `+403` tapé dans une case (geste A2) ;
- les tailles de texte case par case et le centrage sur l'onglet AFFICHE A3, et le rendu imprimé (geste A11) ;
- le déplacement et le masquage des onglets pendant la nuit (geste A17), les liens d'ACCUEIL et **la case à cocher qui ouvre un onglet caché** (geste A14 : si l'onglet s'affiche mais ne s'ouvre pas tout seul, dis-le-moi) ;
- la mémoire du binôme : une petite note sur la case H1 de la semaine (colonne cachée) — n'y touche pas ;
- les formules des listes (SÉRIES, COMMANDES), déjà listées dans les procédures des lots 16 et 16 C ;
- le temps d'une frappe quand deux personnes écrivent en même temps.
- **Placer une série** (gestes B19 à B21) : les fenêtres de question s'ouvrent bien l'une après l'autre, le texte des fenêtres tient à l'écran, et la case écrite a la même présentation (gras, couleur) que si tu avais tapé « b12 ».

À la fin : tu me dis « essais faits » (ou ce qui ne va pas). **Je retire les déclencheurs de TEST.**

## Marche 3 — production : serveur et appli

Comme pour le groupe A (`docs/essais-groupes.md`, « Production du groupe A »), avec le `Code.gs` du dossier `chantier-pro-lot16` (**v11.7**) : coller, lancer les installations que je te listerai ce jour-là, **Nouveau déploiement**, me donner l'adresse ; je la mets dans `commun/config.js` et je te donne le lien de fusion. « À propos » : **10.8**.

## Marche 4 — production : le planning

1. Colle les deux programmes dans le **vrai** planning et son projet de publication. Lance `verifierPublication` (l'autorisation « envoyer des mails »).
2. Menus **Installer les séries d'atelier**, puis **Installer les commandes d'atelier**.
3. Menu **Ranger les onglets** : la page ACCUEIL arrive, les onglets techniques se cachent.

## Marche 5 — les fichiers du « jour 1 »

Ils sont sur ton PC, dans `_prive\jour1-atelier\` du dossier principal (jamais dans le dépôt). Ouvre d'abord **`LISEZ-MOI.txt`** : il dit quoi coller où, dans quel ordre, et quoi relire avant. Ce sont de vraies données : **relis chaque fichier avant de le coller**.

L'ordre :

1. **Les temps** : `temps-par-epaisseur-a-coller.txt` → RÉGLAGES ATELIER, colonnes R et S (avec tes heures sur les lignes « vitrage » et « oculus »).
2. **Les fournisseurs** : `fournisseurs-depart.xlsx` → onglet FOURNISSEURS, puis tes délais habituels.
3. **Les commandes en cours** : l'onglet **COMMANDES EN COURS** de **`import-depuis-planning-S50.xlsx`** (préparé depuis ton Excel de planning : il a le n° de commande, la semaine de livraison, le BL et le reliquat) → onglet COMMANDES du planning, colonnes A à U, sans la ligne de titres, à la première ligne libre, Ctrl+Maj+V. **Il remplace l'onglet COMMANDES de `commandes-en-cours.xlsx` : ne colle pas les deux**, les commandes seraient en double. Puis menu **Vérifier l'atelier** : une livraison annoncée dans une semaine passée donne « en retard » (coche « Reçu » pour ce qui est arrivé), une ligne sans semaine donne « ARC manquant ».
4. **L'historique** : `anciennes-series.xlsx` → *Fichier → Importer* (il ne se colle pas).
5. **Les séries et leurs jours** : les onglets SÉRIES À PLANIFIER et PLACEMENTS ATELIER du fichier d'import **ne se collent pas**. Chaque série se recrée dans l'appli (elle reçoit son numéro B…), puis se place avec le menu **Placer une série…** (le premier jour et le gars sont dans le fichier). Taper seulement la tâche et le chantier dans les cases remplirait la semaine, mais sans numéro de série : le planning ne saurait pas que la série est placée. « Placer une série » n'écrit que dans les semaines déjà créées : commence par les deux semaines qui viennent.

## Marche 6 — ce que tu allumes toi-même, un par un

| Quoi | Où | Éteint tant que |
|---|---|---|
| Séries d'atelier | case de l'onglet *Réglages* (Sheet de l'appli) | la case est décochée |
| Le chef d'atelier reçoit les fiches validées | même onglet | la case est décochée |
| Point atelier du lundi | onglet RÉGLAGES ATELIER : la case « oui » **et** au moins une adresse dans la case « adresses qui le reçoivent » | l'un des deux manque |
| Mail unique | propriété `MAIL_UNIQUE` du serveur | elle vaut `non` ou n'existe pas |
| Boîte des commandes | propriétés `BOITE_COMMANDES_ID` et `BOITE_TRAITES_ID` du projet de publication | les deux sont vides |

## Retour arrière

- **Planning** : recolle les deux programmes de la version 1.2 (dossier `chantier-pro-lot14`, `A-COLLER-PLANNING/`). Les onglets ajoutés peuvent rester : ils ne gênent pas. Les onglets cachés se réaffichent par un clic droit sur un onglet → « Afficher ».
- **Serveur** : remets l'ancienne adresse de déploiement dans `commun/config.js` (je le fais avec toi).
- **Chaque nouveauté** s'éteint par sa case ou sa propriété (tableau ci-dessus), sans rien recoller.

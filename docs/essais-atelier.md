# Séance unique d'essais — atelier (séries, commandes, prévision de charge), planning 1.5, groupe B et mail unique

> Pour Franck. **Une seule séance sur TEST**, puis la production marche par marche.
> Livraison : dossier `chantier-pro-lot16`, branche `lot-17` (avancée jusqu'à `lot-18` le 10/12) — **serveur v11.9**, **appli 10.10**, **Planning Loué 1.9** (les deux programmes de `A-COLLER-PLANNING/`). Les essais se font directement avec ces versions (décision de Franck du 10/12) : les numéros « v11.8 », « 10.9 » et « 1.6 » écrits plus bas se lisent « v11.9 », « 10.10 » et « 1.9 ». **Le planning 1.9 (10/12, après-midi) s'essaie avec le bloc F**, après avoir recollé les deux programmes.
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

1. Dans `chantier-pro-lot16` : `node outils\envoyer-test.js --avec-porte` (le serveur de TEST ; « À propos » doit dire **v11.9** et **10.10**).
2. **Planning TEST** : colle `A-COLLER-PLANNING/1-Programme-du-planning.gs` (dans le Sheet : *Extensions → Apps Script*, Ctrl+A, coller, Ctrl+S) et `2-Programme-de-publication.gs` (dans le projet de publication de TEST ; **s'il n'existe pas encore, crée-le : encadré juste dessous**). Recharge le Sheet (F5). Menu **Planning Loué → À propos** : « Planning Loué 1.9 ».
3. **Une autorisation de plus, une seule** : le programme de **publication** demande maintenant le droit d'**envoyer des mails** (pour le point atelier du lundi, aux adresses que tu écris toi-même dans RÉGLAGES ATELIER, éteint par défaut). Dans le projet de publication, lance **`verifierPublication`** à la main (liste en haut → ▶) et accepte. **Aucune autre autorisation nouvelle** ne doit apparaître, ni dans le planning, ni dans l'appli : si c'est le cas, n'accepte pas et dis-le-moi.
4. Menu **Installer les séries d'atelier (une seule fois)** — **à relancer même sur une copie déjà installée, avant d'envoyer la première fiche** : il ajoute la colonne « Précision » à SÉRIES et le réglage du vendredi —, puis **Installer les commandes d'atelier (une seule fois)** (détail et réponses aux questions : `docs/lot16-procedure.md`, étape A, et `docs/lot16c-procedure.md`, étapes 0 et A). **Puis, dans le projet de publication, relance `verifierPublication`** : c'est le menu « Installer les séries d'atelier » qui crée l'onglet PLACEMENTS À VENIR, et c'est dans cet onglet que le programme de publication écrit sa version. Lancé avant, il répond « pas encore possible » et « Vérifier l'atelier » dit ensuite que le programme de publication n'a pas encore signé sa version : il suffit de le relancer. *(Planning 1.8 : les onglets créés sont rangés tout de suite — PRÉVISION ATELIER à sa place, PLACEMENTS À VENIR caché.)*
5. **La propriété `PLANNING_SHEET_ID` du projet ChantierPro TEST** (c'est elle qui branche l'appli sur le planning ; sans elle, la case « Séries d'atelier » a beau être cochée, les séries restent éteintes et l'onglet *Réglages* écrit « Case cochée, MAIS le planning n'est pas réglé »). Dans l'éditeur Apps Script du projet de l'appli **de TEST** : ⚙ *Paramètres du projet* → *Propriétés du script* → *Modifier les propriétés du script* → *Ajouter une propriété* : nom `PLANNING_SHEET_ID`, valeur = **la même que `PLANNING_ID` du projet de publication de TEST** (l'identifiant du Sheet « Planning Loué TEST ») → *Enregistrer*. Puis lance **`verifierConfig`** (liste en haut → ▶) : tu dois lire une ligne **« ✅ Séries d'atelier (…) : propriété PLANNING_SHEET_ID présente, planning ouvrable, onglets SÉRIES et RÉGLAGES ATELIER présents, marqué « TEST » comme ce serveur »**. Une ligne ❌ (ou ➖ tant que la case est décochée) dit ce qui manque et quoi faire.
6. Tu me dis « envoi fait ». Je pose les déclencheurs de TEST, je lance l'installation côté appli (relancée sur une copie déjà installée, elle corrige le libellé du réglage « Le chef d'atelier reçoit les fiches de fabrication » marque « NE SERT PLUS » l'ancienne ligne « Compte du chef d'atelier qui valide lui-même », et ajoute la ligne « Chef d'atelier : identifiant du compte qui reçoit les fiches de fabrication ») et mes essais automatiques, puis je te dis « à toi ».
7. Tu coches la case **Séries d'atelier** dans l'onglet *Réglages* du Sheet TEST.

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

**Il n'y a plus de validation** (ta décision du 09/12) : toute fiche de fabrication envoyée par un compte de l'appli reçoit son numéro tout de suite ; le conducteur du chantier en reçoit une copie pour la vérifier, et peut annuler la série. Les 10 gestes du tableau de `docs/lot16-procedure.md`, étape B (numéros **B0001**, **B0002**…). En plus :

| N° | Tu fais | Tu dois voir |
|---|---|---|
| 11 | Sur une fiche de fabrication, bloc « Huisserie seule » : deux lignes avec leur **type de support** et son épaisseur (Cloison 72, puis Feuillure), leur quantité, et le temps prévu (avec **ton** compte : un poseur n'a pas cette case) ; envoie | la case **« Section (Pd) »** de chaque ligne montre en gris le Pd calculé (90, puis 68) ; dans SÉRIES, la colonne des quantités porte « 3x68 + 5x90 » (tes chiffres), la colonne « Heures prévues » ton temps. Une case « Section » remplie à la main l'emporte |
| 12 | Onglet RÉGLAGES ATELIER, table des temps par épaisseur (colonnes R et S) : tape tes temps (fichier `_prive\jour1-atelier\temps-par-epaisseur-a-coller.txt`), puis menu **Vérifier l'atelier** | la prévision de charge de la série se calcule ; une série dont une épaisseur manque (« 3x? ») est dite « à vérifier », jamais comptée à moitié |
| 13 | Avec un compte de poseur, dans un chantier qui a une série : tuile **Atelier** | les séries du chantier : numéro, type, état, semaines prévues. **Ni opérateur, ni temps, ni montant** |
| 14 | Menu **Point atelier : aperçu** | le texte du point du lundi s'affiche ; **aucun mail ne part** |
| 15 | Fiche de fabrication : ajoute un bloc **« Châssis »** (1 châssis, **3 vitrages**) ; sur une porte, nature **Vitrée** et **2 vitrages** ; envoie | dans SÉRIES, les quantités finissent par « 5v » (5 vitrages). Sans le nombre de vitrages : « ?v », et la série est dite « sans heures » |
| 16 | RÉGLAGES ATELIER, table des temps (colonnes R et S) : sur la ligne **« vitrage »**, tape tes heures par vitrage ; menu **Vérifier l'atelier** | les heures de la série = huisseries par Pd **+** vitrages × ta valeur |
| 17 | Avec **ton** compte, envoie une fiche avec un temps prévu. Puis, dans SÉRIES, tape une autre valeur à la main dans la case « Heures prévues » de cette série | la case garde **ta** valeur : l'appli ne la remplace jamais. Pour la fiche d'un poseur, la case « Heures prévues » arrive **vide** (voir geste 26) : c'est toi qui la remplis dans le registre, si tu veux un temps plutôt que le calcul par épaisseur |
| 18 | RÉGLAGES ATELIER : case **« Point atelier du lundi : adresses qui le reçoivent »** : tape ton adresse (plusieurs : séparées par des virgules, 5 au plus). Dans le projet de publication, lance `verifierPublication` | « adresses : 1 réglée(s) ». Case vide : « AUCUNE lisible : rien ne partira » |
| 19 | **Placer une série** : une série de 3 jours prévus (dernière colonne de SÉRIES : reste 3). Dans la semaine prochaine, tape « Congés » le mercredi d'un gars de l'atelier. Clique sur la ligne de la série dans SÉRIES, puis menu **Placer une série…** : jour = le mardi (« jj/mm »), gars = le début de son nom | une fenêtre montre **mardi, jeudi, vendredi** et « Absence(s) sautée(s) : mer. » ; après OK, les trois cases portent la tâche et la série (« Huisseries » / « B00xx Huiss. … ») ; dans SÉRIES : jours placés 3, reste 0 |
| 20 | Même commande, en cliquant d'abord sur **la case du jeudi** d'un gars (série de 3 jours), alors que la semaine d'après **n'existe pas** | une seule question (la série) ; jeudi et vendredi sont écrits ; le message dit que la semaine suivante n'existe pas et qu'il reste 1 jour ; à droite de la semaine, la zone de charge dit « … dont 1 placée(s) en partie : B00xx reste 1 j ». Crée la semaine, relance : le lundi est écrit |
| 21 | Même commande sur un jour où la case du gars porte déjà un chantier | **une** fenêtre avec les deux solutions : **Oui** = sauter la case, **Non** = ajouter la série dans la case (au-dessus du chantier ; la journée compte alors pour moitié) ; **Annuler** n'écrit rien. Essaie aussi un jour passé (refusé) et une série « faite » (refusée) |
| 22 | Après le geste 20 (série placée en partie) : regarde, à droite de la semaine, la liste **« SÉRIES À PLANIFIER »** | la série y est **toujours**, avec son **reste** dans la colonne « Reste (j) » ; une fois le dernier jour placé, elle en sort. **Si la liste affiche une erreur (#ERROR!, #VALUE!…), dis-le-moi : cette formule ne s'essaie que chez Google** |
| 23 | Fiche de fab : une porte de nature **« À oculus »**, **sans** nombre dans la case « Vitrages ou oculus » ; envoie ; menu **Vérifier l'atelier** | dans SÉRIES, les quantités finissent par « ?o » ; « Vérifier l'atelier » dit « Série B00xx : sans heures prévues (nombre d'oculus manquant…) ». Avec le nombre (2) et tes heures sur la ligne **« oculus »** de la table des temps : les heures se comptent |
| 24 | Fiche de fab, huisserie : dans « Section (Pd) », écris **57x90** | dans SÉRIES, la quantité est comptée en **x90** |
| 25 | RÉGLAGES ATELIER : la case **« Lundi de Pentecôte travaillé »** | elle est là, à « non » (le lundi de Pentecôte est sauté par « Placer une série ») ; « oui » le rend travaillé |
| 25 bis | *(planning 1.7)* RÉGLAGES ATELIER : la case **« Fabrication à l'atelier le vendredi »** | elle est là, à « non » : dans PRÉVISION ATELIER, les colonnes du vendredi sont grises, la charge dit « …/4 », une initiale tapée un vendredi est refusée (« jour non travaillé »), « Placer une série » saute le vendredi ; « oui » : tout revient |
| 25 ter | *(planning 1.7, serveur v11.9)* Envoie deux fiches de fab du même chantier, avec deux « Bâtiment / Étage / Zone » différents | dans PRÉVISION ATELIER, « Désignation » dit « Huisseries — … » avec la zone de chacune ; dans SÉRIES, la colonne « Précision » (tout à droite) les porte |
| 25 quater | *(planning 1.7)* Dans SÉRIES, vide la « Semaine souhaitée » d'une série ouverte | dans PRÉVISION ATELIER, elle passe tout en bas, avec « ⚠ sans délai » |
| 25 quinquies | *(serveur v11.9)* Onglet *Réglages* de l'appli : écris **ton identifiant** dans la case « Chef d'atelier : identifiant du compte… », coche « Le chef d'atelier reçoit… » ; avec un compte de poseur, envoie une fiche de fab d'un chantier **d'un autre conducteur** | tu reçois la fiche (et ce conducteur aussi) ; `verifierConfig` dit « chef d'atelier : le compte « … » reçoit les fiches de fabrication » |
| 26 | **Plus de validation.** Avec un compte de **poseur** : ouvre la fiche de fabrication | la case **« Temps prévu »** n'est **pas** là (elle y est avec ton compte) ; « Type de série » et les quantités sont là ; sous le bouton d'envoi : « Le numéro de série est donné à l'envoi. La fiche part au conducteur du chantier, qui la vérifie. » |
| 27 | Toujours en poseur : envoie la fiche (chantier dont **tu** es le conducteur dans l'onglet *Chantiers*, colonne D) | le poseur lit tout de suite **« Série B00xx : fiche enregistrée. »** ; tuile **Séries d'atelier** → « Mes fiches de fabrication » : la fiche avec son numéro et « Voir le PDF » |
| 28 | Ta boîte mail | **un seul** mail « Fiche fabrication — Série B00xx — … » avec le PDF **définitif** (pas de bandeau), et la phrase « Fiche envoyée par … : son numéro de série a été donné automatiquement. Conducteur du chantier : merci de la vérifier ». **Aucun** mail « À VALIDER ». Dans SÉRIES : la ligne est « à planifier », « Validée par » est vide, « Heures prévues » est vide, les quantités sont écrites |
| 29 | Avec ton compte : accueil, puis tuile **Séries d'atelier** → « Dernières séries » → **Annuler la série…** sur la série du geste 27 : écris un motif, **Annuler cette série** | la tuile n'a **plus de chiffre rouge** ; sans motif, c'est refusé ; avec : « Série B00xx annulée. Pensez à prévenir… » ; dans SÉRIES la ligne passe **« annulée »**, la remarque dit « Annulée : ton motif », le lien du PDF est retiré ; le poseur lit « Annulée » et le motif dans « Mes fiches de fabrication ». La fiche suivante prend le numéro **suivant** (un numéro annulé n'est jamais redonné) |
| 30 | S'il reste des fiches « à valider » de tes essais d'avant : la page **Séries d'atelier** les montre à part, dans **« Anciennes fiches « à valider » »** | elles n'ont pas de numéro et n'en auront pas ; **Annuler la fiche…** (un motif) les fait disparaître une par une ; rien d'autre n'est cassé. « Nouvelle série » donne toujours son numéro en gros, avec **« Copier le numéro »** |

### C. Commandes (10 minutes)

Les 11 gestes du tableau de `docs/lot16c-procedure.md`, étape B. La boîte des commandes (C3) reste **éteinte** : elle s'essaiera quand le premier skill écrira ses fichiers (`docs/lot16c-procedure.md`, seconde partie).

### D. Groupe B et mail unique

Leurs essais sont dans `docs/essais-groupes.md` (groupe B) et `docs/lot5b-procedure.md` (mail unique, réglage `MAIL_UNIQUE`). Une vérification de plus si tu allumes `MAIL_UNIQUE` sur TEST : envoie une fiche de fabrication avec un compte de poseur → **un seul mail**, adressé au conducteur du chantier (réglage `conducteur`), les autres destinataires en copie cachée.

### E. PRÉVISION ATELIER — planning 1.6 (20 minutes, au PC)

Avant : recolle **les deux** programmes 1.6 (planning de TEST **et** projet de publication de TEST), puis menu **Vérifier l'atelier**, puis, dans le projet de publication, lance **`verifierPublication`** (il signe sa version dans le planning ; sans cela, le témoin de la grille dira dès le lendemain que le programme de publication n'est pas passé). **Si tu as écrit des notes à droite d'une semaine, dans les colonnes J à AD, déplace-les avant** : ces colonnes sont vidées. Lis d'abord `docs/prevision-atelier-plan.md` (l'image). Il te faut deux séries ouvertes avec des heures prévues (celles du bloc B conviennent), et deux gars dans l'atelier.

| N° | Tu fais | Tu dois voir |
|---|---|---|
| E1 | Menu **Vérifier l'atelier** | deux onglets neufs : **PRÉVISION ATELIER** (en tête) et PLACEMENTS À VENIR (caché) ; le message dit « anciennes zones retirées de n semaine(s) » ; **à droite des semaines, il n'y a plus rien** (ni listes, ni charge, plus de décalage au défilement) |
| E2 | Onglet PRÉVISION ATELIER | une ligne par série ouverte, triée par délai ; 24 semaines de jours (16 avant le planning 1.9) ; la semaine en cours en bleu foncé ; en haut, une ligne par gars avec son initiale, sa couleur et « 0/5 » ; le prénom du conducteur dans « Cdt » (vide jusqu'au premier passage de nuit du programme de publication 1.6, ou jusqu'à « Mettre à jour maintenant » dans LISTES) |
| E3 | Sur la ligne d'une série, dans la case d'un jour de la **semaine suivante (déjà créée)** : tape l'initiale d'un gars, en minuscule | en 1 à 3 secondes : la case passe en majuscule sur la couleur du gars ; dans l'onglet de la semaine, la case de ce gars ce jour-là porte la tâche puis « B00xx … » ; dans SÉRIES, l'état est « planifiée » ; la charge du gars passe à « 1/5 » |
| E4 | Tire la poignée de cette case sur les deux jours suivants | les trois jours sont placés ; « Reste (j) » de la série baisse d'autant |
| E5 | Efface une de ces cases | la série est retirée de la case du gars dans la semaine ; le reste remonte |
| E6 | Dans une case, tape les deux initiales (« b+t ») | la case montre « +B+T » ; la série est écrite chez les deux gars |
| E7 | **Dans l'autre sens** : dans l'onglet de la semaine, tape « hui b00xx » dans une case vide d'un gars de l'atelier, puis efface une case placée à l'étape E3 | PRÉVISION ATELIER montre l'initiale au nouveau jour, et plus rien au jour effacé |
| E8 | Une case d'un jour dans **une semaine pas encore créée** (dans 3 semaines) : tape une initiale | la case prend la couleur ; l'état de la série est « planifiée » ; rien n'a changé dans les onglets de semaine ; l'onglet caché PLACEMENTS À VENIR a une ligne (menu « Afficher les onglets cachés » pour le voir) |
| E9 | Place ainsi deux jours dans la semaine qui suit la dernière semaine créée, puis menu **Créer la semaine suivante** | le message dit « 2 placement(s) prévu(s) dans l'onglet PRÉVISION ATELIER ont été écrits » ; les cases des gars de la nouvelle semaine portent la série ; PLACEMENTS À VENIR n'a plus ces lignes |
| E10 | Tape une initiale un jour **passé**, puis un **jour férié** (le 25/12), puis une lettre qui n'est l'initiale de personne | chaque fois : un message en bas à droite (« Pas pris : … »), et la case redevient vide |
| E11 | Dans une semaine créée, tape « Congés » dans la case d'un gars, puis dans PRÉVISION ATELIER son initiale ce jour-là | refusé : « … est absent ce jour-là » ; sa charge de la semaine passe à « …/4 » |
| E12 | Curseur sur la ligne d'une série, colonne d'un jour ; menu **Placer une série…** ; donne le gars | la fenêtre montre les jours ; après « OK », les cases sont remplies, y compris dans les semaines pas encore créées (« n jour(s) gardé(s) ») |
| E13 | Sélectionne 4 cases de jours sur la ligne d'une série ; menu **Placer une série…** ; donne le gars | ces 4 jours sont placés pour ce gars (un jour férié ou d'absence est sauté et dit) |
| E14 | Place une série **après la semaine de son délai** | l'initiale est en rouge gras ; la colonne Alerte dit « ⚠ après délai » ; la semaine du délai a un fond jaune vif (planning 1.9) |
| E15 | Dans l'appli (page Séries), **annule** une série qui est placée dans une case à venir ; puis menu **Vérifier l'atelier** | la série quitte PRÉVISION ATELIER ; le témoin en haut dit « ⚠ 1 écart(s) : B00xx est annulée mais encore écrite dans … » ; efface la case dans la semaine : le témoin revient à « Rien à signaler. » |
| E16 | Onglet neuf nommé REPRISE : ligne 1 des titres, puis 3 lignes « B00xx », le nom d'un gars, une date (14/01/2027) ; menu **Reprendre une liste de placements…** | « 3 ligne(s) lue(s), 3 jour(s) placé(s) » ; relancée : « 0 jour(s) placé(s) » |
| E17 | Le lendemain matin (après le passage de nuit du programme de publication 1.6) : menu **Vérifier l'atelier** | le message ne parle pas du programme de publication (il est bien en 1.6) ; la colonne « Cdt » est remplie |
| E18 | Tape une initiale dans une case, puis **glisse** cette case sur le jour d'à côté (ou coupe-la et colle-la) | dis-moi ce que tu vois. Attendu : la série est écrite au jour d'arrivée ; au jour de départ, la case reste vide un moment, le témoin dit « ⏳ 1 case(s) en attente », puis l'initiale y revient (la série est donc sur les deux jours : efface celui que tu ne veux pas) |
| E19 | Tape vite quatre initiales à la suite sur quatre jours | *(planning 1.9 : voir G3)* chacune passe tout de suite en majuscule grise sur la couleur du gars, puis en noir ; aucune à retaper |

### F. Planning 1.9 — piloter depuis PRÉVISION ATELIER, commander par une case à cocher (25 minutes, au PC)

Avant : recolle **les deux** programmes 1.9 (planning de TEST **et** projet de publication de TEST), F5, « À propos » = « Planning Loué 1.9 » ; dans le projet de publication, lance **`verifierPublication`** ; puis menu **Vérifier l'atelier**. **Si tu as écrit quelque chose à la main dans l'onglet CDE À RECEVOIR, copie-le ailleurs avant** : cet onglet est supprimé (c'était une liste calculée).

| N° | Tu fais | Tu dois voir |
|---|---|---|
| F1 | Menu **Vérifier l'atelier** | le message liste : colonne « Ordre » ajoutée à COMMANDES ; deux listes de choix dans RÉGLAGES ATELIER (colonnes U et V) ; À COMMANDER « écrit par le programme » ; **CDE À RECEVOIR supprimé**. Relancé : il ne redit rien de tout cela |
| F2 | Onglet **SÉRIES** | titres « … (écrit par le programme) » sur les colonnes grisées ; fond blanc sur Opérateur, Temps réalisé, les deux cases de commande, Faite le, Remarque ; la colonne « Matériaux » n'est plus visible ; quatre colonnes de plus tout à droite |
| F3 | SÉRIES : une série d'huisseries, une de portes vitrées, une d'étagères | huisseries : **une case à cocher** dans « Portes commandées », rien (gris) dans « Vitrage commandé » ; portes vitrées : deux cases ; étagères : aucune case |
| F4 | Modifie une case grisée de SÉRIES (le chantier, par exemple) | Google affiche un **avertissement**, et te laisse faire si tu confirmes (annule) |
| F5 | **Avec ton téléphone, sans toucher au Sheet** : envoie une fiche de fabrication. Attends 10 minutes, Sheet fermé ou ouvert sur un autre onglet | la série est dans PRÉVISION ATELIER, à sa place, **sans que tu aies rien retapé** (note le temps qu'il a fallu) |
| F6 | PRÉVISION ATELIER, colonne **« Délai ✎ »** d'une série : tape `2` (ou une autre semaine) | la case écrit la semaine en entier, la série **change de place** dans la liste ; dans SÉRIES, « Semaine souhaitée » a la même semaine |
| F7 | Même colonne : **efface** le délai | la série passe tout en bas, « ⚠ sans délai » ; dans SÉRIES, la semaine souhaitée est vide |
| F8 | Colonne **« Heures ✎ »** d'une série sans heures (Divers, Plinthes…) : tape `6` | « Jours » et « Reste » se calculent ; plus de « ⚠ sans heures » |
| F9 | Même colonne, sur une série aux heures **calculées** : tape une autre valeur, puis efface-la | ta valeur compte (jours recalculés) ; effacée : les heures calculées reviennent |
| F10 | Tape dans une autre colonne de gauche (le chantier, la désignation) | la case est remise comme avant, avec un message en bas à droite |
| F11 | SÉRIES : écris la date du jour dans **« Faite le »** d'une série ouverte | l'état passe à « faite » ; la série **quitte PRÉVISION ATELIER** |
| F12 | Efface cette date | la série revient (« à planifier ») |
| F13 | Onglet **À COMMANDER** | deux listes avec deux cases par ligne (« Commandée », « Rien à commander »), le n°, « chantier — désignation », le **type à commander ✎** ; plus de « Souhaitée » ni de « Prévu » ; en rouge : les séries déjà placées |
| F14 | À COMMANDER : dans « Type de portes ✎ » d'une série, choisis « Alvéolaire » ; sur une autre, tape un texte libre | le texte reste (dis-moi si la liste se propose bien quand tu tapes les premières lettres) ; dans SÉRIES, tout à droite, le type est écrit sur la ligne de la série |
| F15 | À COMMANDER : coche **« Commandée »** sur la première série | un message en bas à droite (« commande de portes créée, ligne n de COMMANDES ») ; la ligne **reste à sa place, grisée**, avec « ✓ commandée » (elle sort de la liste à la nuit, ou au menu « Vérifier l'atelier ») ; dans COMMANDES, une ligne neuve : date du jour, « Portes », le chantier, la série, le résumé (type — précision), le besoin, état « commandée » ; dans SÉRIES, sa case « Portes commandées » est **cochée** |
| F16 | COMMANDES : sur cette ligne, choisis le fournisseur | « Livraison (ARC) » se remplit avec une semaine suivie de « ? » (délai habituel du fournisseur) |
| F17 | SÉRIES : coche « Portes commandées » sur une autre série, puis **décoche-la aussitôt** | cochée : une ligne dans COMMANDES ; décochée : la ligne de COMMANDES est **vidée** (elle reste, vide) ; dans À COMMANDER, la série redevient à commander (sa ligne n'est plus grisée) |
| F18 | Recoche-la, tape un n° de commande sur sa ligne de COMMANDES, puis décoche dans SÉRIES | message « a déjà été remplie : elle n'est pas retirée » ; la ligne reste, la case **redevient cochée** |
| F19 | À COMMANDER : coche **« Rien à commander »** sur une série | sa ligne **se grise** (« ✓ rien à commander ») ; dans SÉRIES, sa case porte « sans ». Décoche « Rien à commander » (ou efface « sans » dans SÉRIES) : la case à cocher revient, la série redevient à commander |
| F20 | COMMANDES : sur une commande partie, coche **Reçu** et tape un **N° BL** ; sur une autre, coche Reçu, tape un N° BL **et** un reliquat (« 2 portes ») | la première se grise (état « reçue ») ; la seconde est sur **fond orange**, état « reçue partiellement ». **Aucune ligne ne bouge** pendant que tu tapes |
| F21 | Menu **Ranger les commandes (les reçues en bas)** | le message dit combien de lignes ont bougé ; la commande reçue est **sous** les commandes en cours ; celle au reliquat est restée **en haut**. Vérifie sur une ligne que tout a suivi (fournisseur, n°, remarque, cases cochées) |
| F22 | Remplace le reliquat par `ras`, puis menu **Ranger les commandes** | état « reçue » ; elle descend avec les reçues, la plus récente en premier |
| F23 | Onglet **CDE REÇUES** | les deux commandes reçues, la plus récente en haut |

### G. Planning 1.9 (suite) — tes retours du bloc E : vitesse, traits, même jour, titres seuls (15 minutes, au PC)

Avant : les deux programmes 1.9 sont recollés (bloc F). Lance le menu **Vérifier l'atelier** une fois.

| N° | Tu fais | Tu dois voir |
|---|---|---|
| G1 | Menu **Vérifier l'atelier** | PRÉVISION ATELIER va maintenant jusqu'à **24 semaines** ; les traits entre les semaines sont nets partout ; le message liste, semaine par semaine, les « titre(s) de tâche resté(s) seul(s) … retiré(s) » (les « Huisseries » sans série de S52 ont disparu), et dit que ce nettoyage **n'est fait qu'une fois**. Relancé : il ne le redit pas |
| G2 | Regarde dans les semaines les cases où tu avais tapé **une tâche seule à la main** | elles sont toujours là. Si le message en a retiré une que tu voulais garder, retape-la (elle ne sera plus jamais retirée) et dis-moi laquelle. S'il reste un « Huisseries » seul que tu ne veux pas (sa série avait été déplacée depuis), efface-le à la main |
| G3 | Tape **vite** quatre initiales à la suite, sur quatre jours | chacune passe **tout de suite** en majuscule, **grise**, sur la couleur du gars ; puis toutes deviennent **noires** (écrites dans la semaine). Aucune à retaper. Dis-moi combien de secondes entre la frappe et le gris, puis entre le gris et le noir |
| G4 | Tire **vite** la poignée d'une case sur quatre jours, en partant du **lundi** | les quatre jours sont pris ; **pas de trait** recopié entre les jours ; le trait à gauche de chaque lundi est là |
| G5 | Si une initiale reste grise | attends quelques secondes : elle doit passer en noir toute seule. Si elle est encore grise après une demi-minute, tape une autre case : elle est alors **effacée** (pas prise) ; retape-la, et dis-le-moi |
| G6 | Place le même gars sur **deux séries le même jour** (un jour à venir) | rien n'est refusé ; l'initiale est **rouge** sur les deux lignes ; la colonne Alerte des deux lignes dit « ⚠ même jour que B00xx » ; plus de « ½ ». Efface l'une des deux : l'alerte part |
| G7 | Efface une initiale dans PRÉVISION ATELIER (une série seule dans sa case) ; puis, dans une semaine, tape « hui b00xx 901 » (une série **et** un chantier) et efface son initiale dans PRÉVISION ATELIER | 1er cas : la case du gars est **vide**, le mot de la tâche est parti avec la série. 2e cas : il reste « Huisseries » et le chantier (le mot sert encore au chantier) |
| G8 | Menu **Créer la semaine suivante** depuis une semaine où des séries sont placées | dans la nouvelle semaine, aucun « Huisseries » seul ; une tâche que tu avais tapée seule est bien recopiée |
| G9 | Regarde une série dont le délai est dans quelques semaines | sa semaine de délai a un **fond jaune vif**, bien visible ; une case placée dans cette semaine garde la couleur du gars |

### Ce que seul Google peut dire (regarde-le pendant ces essais)

- ce que devient `+403` tapé dans une case (geste A2) ;
- les tailles de texte case par case et le centrage sur l'onglet AFFICHE A3, et le rendu imprimé (geste A11) ;
- le déplacement et le masquage des onglets pendant la nuit (geste A17), les liens d'ACCUEIL et **la case à cocher qui ouvre un onglet caché** (geste A14 : si l'onglet s'affiche mais ne s'ouvre pas tout seul, dis-le-moi) ;
- la mémoire du binôme : une petite note sur la case H1 de la semaine (colonne cachée) — n'y touche pas ;
- les formules des listes (SÉRIES, COMMANDES), déjà listées dans les procédures des lots 16 et 16 C ;
- le temps d'une frappe quand deux personnes écrivent en même temps.
- **PRÉVISION ATELIER** (bloc E) : le temps entre ta frappe et la couleur (dis-moi s'il dépasse 5 secondes) ; ce que fait Sheets quand tu tapes « b+t » (s'il propose autre chose, décoche Outils → Saisie semi-automatique et dis-le-moi) ; la poignée de recopie sur plusieurs jours ; l'onglet avec 80 colonnes de jours (lisible ? trop large ?) ; le retrait des anciennes zones à droite des semaines (rien d'autre n'a disparu).
- **Placer une série** (gestes B19 à B21) : les fenêtres de question s'ouvrent bien l'une après l'autre, le texte des fenêtres tient à l'écran, et la case écrite a la même présentation (gras, couleur) que si tu avais tapé « b12 ».
- **Planning 1.9** (bloc F) : les cases à cocher posées par le programme dans SÉRIES et À COMMANDER (elles se cochent bien ? une case affiche-t-elle « FALSE » ou « TRUE » en texte ?) ; le fond gris là où il n'y a pas de case ; la saisie prédictive de la liste des types ; le temps entre le clic sur « Commandée » et la ligne dans COMMANDES (dis-moi s'il dépasse 5 secondes) ; le tri de « Ranger les commandes » (les lignes masquées, les cases à cocher et les couleurs suivent-elles ?) ; la suppression de l'onglet CDE À RECEVOIR.
- **Planning 1.9, suite** (bloc G) : la **file des saisies** s'appuie sur les « propriétés du document », jamais essayées dans une frappe chez Google (si elles sont refusées, la saisie marche quand même, une par une : dis-moi si une initiale reste grise) ; une rafale de frappes ne doit jamais dépasser les 30 secondes que Google laisse à une frappe (si des initiales restent grises sans message, dis-le-moi) ; le temps réel entre la frappe et le gris, puis le noir ; les traits remis après la poignée ; l'onglet avec 120 colonnes de jours (lisible ? plus lent à ouvrir ?) ; le jaune du délai à l'écran et à l'impression.

À la fin : tu me dis « essais faits » (ou ce qui ne va pas). **Je retire les déclencheurs de TEST.**

## Marches 3 à 6 — la production

**La liste à cocher complète, avec le retour arrière de chaque marche, est dans `docs/production-atelier.md`.** Ce qui suit en est le résumé.

## Marche 3 — production : serveur et appli

Comme pour le groupe A (`docs/essais-groupes.md`, « Production du groupe A »), avec le `Code.gs` du dossier `chantier-pro-lot16` (**v11.8**) : coller, lancer les installations que je te listerai ce jour-là, **Nouveau déploiement**, me donner l'adresse ; je la mets dans `commun/config.js` et je te donne le lien de fusion. « À propos » : **10.9**.

**Avant de cocher la case « Séries d'atelier » en production** : dans les *Propriétés du script* du serveur de production (⚙ *Paramètres du projet*), la propriété **`PLANNING_SHEET_ID`** doit valoir l'identifiant du **vrai** Sheet « Planning Loué » (la même valeur que `PLANNING_ID` du projet de publication de production ; le lot 12 s'en sert déjà : elle y est peut-être). Lance **`verifierConfig`** : la ligne « Séries d'atelier » doit être **✅ … marqué « PRODUCTION » comme ce serveur**. Sans cette propriété, la case cochée ne suffit pas : les séries restent éteintes.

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
5. **Les séries et leurs jours** : les onglets SÉRIES À PLANIFIER et PLACEMENTS ATELIER du fichier d'import **ne se collent pas**. Chaque série se recrée par le lien **Nouvelle série** (elle reçoit son numéro B…). Les jours déjà placés dans ton Excel se reprennent d'un coup avec **`reprise-placements.xlsx`** : tu notes le nouveau numéro B de chaque série dans son onglet CORRESPONDANCE, tu colles son onglet REPRISE dans un onglet REPRISE du planning, puis menu **Reprendre une liste de placements…** (les jours des semaines pas encore créées sont gardés et s'écriront à la création de la semaine). Le détail est dans le `LISEZ-MOI.txt`, chapitre 9.

## Marche 6 — ce que tu allumes toi-même, un par un

| Quoi | Où | Éteint tant que |
|---|---|---|
| Séries d'atelier | case de l'onglet *Réglages* (Sheet de l'appli) | la case est décochée |
| Le chef d'atelier reçoit les fiches de fabrication | même onglet | la case est décochée |
| Chef d'atelier : identifiant du compte qui reçoit les fiches (v11.9) | même onglet, case B : l'identifiant d'un compte | la case est vide : c'est la personne cochée « chef d'atelier » dans *Contacts* |
| Point atelier du lundi | onglet RÉGLAGES ATELIER : la case « oui » **et** au moins une adresse dans la case « adresses qui le reçoivent » | l'un des deux manque |
| Mail unique | propriété `MAIL_UNIQUE` du serveur | elle vaut `non` ou n'existe pas |
| Boîte des commandes | propriétés `BOITE_COMMANDES_ID` et `BOITE_TRAITES_ID` du projet de publication | les deux sont vides |

## Retour arrière

- **Planning** : recolle les deux programmes de la version 1.2 (dossier `chantier-pro-lot14`, `A-COLLER-PLANNING/`). Les onglets ajoutés peuvent rester : ils ne gênent pas. Les onglets cachés se réaffichent par un clic droit sur un onglet → « Afficher ».
- **Serveur** : remets l'ancienne adresse de déploiement dans `commun/config.js` (je le fais avec toi).
- **Chaque nouveauté** s'éteint par sa case ou sa propriété (tableau ci-dessus), sans rien recoller.

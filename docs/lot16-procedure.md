# Lot 16 — Les séries d'atelier (parties A et B) : procédure de déploiement et d'essai

> Pour Franck. Plan : `docs/lot16-plan.md`. Choix de construction : `DECISIONS.md` (D16-…).
> **Depuis le 09/12/2026, ce lot se livre avec les lots 16 C et 17, le groupe B et le mail unique, en une seule séance : suis `docs/essais-atelier.md`** (l'ordre, ce que je fais, ce que tu fais). Cette page-ci garde le détail des réglages et le tableau des 10 gestes.
> **Depuis la v11.8 (décision de Franck du 09/12/2026), il n'y a plus d'étape « à valider »** : toute fiche de fabrication d'un compte de l'appli reçoit son numéro tout de suite. Cette page est à jour.
> Une livraison : le **serveur v11.8**, les **pages, appli 10.9**, les **deux programmes du planning** (`A-COLLER-PLANNING/`, remis à jour) et un petit programme pour ton PC (`outils/reprise_series.py`).
> **Le lot 16 est construit par-dessus le groupe A** (lots 8d, 12, 13, 14, 15 — serveur v11.4) : il ne s'essaie sur TEST qu'**après** le groupe A.
> **État au 08/12/2026** : construit, testé contre le faux serveur et dans Chrome, relu par un agent indépendant et corrigé. **Rien n'a tourné chez Google**, ni sur TEST ni en production ; aucun vrai mail n'est parti ; aucun vrai téléphone.
> **Le lot est livré ÉTEINT** : tant que la case « Séries d'atelier » de l'onglet *Réglages* n'est pas cochée, la fiche de fabrication, l'accueil et les mails sont **exactement comme aujourd'hui**.
> **Ne passe à l'étape suivante que si la précédente est verte.** Sinon : arrête-toi et envoie-moi une capture.

## Ce qui change, en clair

- **Une série = un numéro**, donné par l'appli et par elle seule : **B0001**, **B0002**, **B0003**… : la même lettre pour toutes les séries (décision du 09/12/2026). Le type (huisseries, mobilier, gaines…) est une information à part, il ne change pas le numéro. Jamais deux fois le même, jamais redonné, même après une annulation.
- **Une fiche de fabrication est envoyée depuis l'appli** (par toi, un conducteur, un poseur, un gars de l'atelier : tout compte actif) : elle reçoit son numéro **tout de suite**. Le message le dit (« Série B0012 : fiche enregistrée. »), le PDF le porte, et la série s'écrit dans le registre, « à planifier ».
- **Qui reçoit le PDF** : le **conducteur du chantier** (onglet *Chantiers*, colonne D) — c'est sa copie, pour vérifier, quand la fiche vient d'un autre que lui —, le conducteur ou l'admin qui envoie la fiche, et le chef d'atelier si son réglage est coché. Une adresse ne la reçoit jamais deux fois. Pour la fiche d'un poseur, le mail dit : « Fiche envoyée par … : son numéro de série a été donné automatiquement. Conducteur du chantier : merci de la vérifier ». Si le conducteur du chantier n'a pas d'adresse dans *Contacts*, la copie part à l'administrateur (le mail et l'onglet *Envois* le disent).
- **Le « temps prévu »** n'est demandé qu'aux conducteurs et aux admins : un poseur ne voit pas la case, et le serveur ignore un temps envoyé par un autre compte. Les quantités par épaisseur, elles, viennent de toutes les fiches.
- **Garde-fous** : 20 numéros par jour au plus pour un compte qui n'est ni conducteur ni admin (la 21e fiche reste dans le téléphone jusqu'au lendemain) ; une fiche arrivée **sans compte actif** (compte désactivé, téléphone pas connecté) ne reçoit **jamais** de numéro : elle part comme avant les séries, et tu reçois une alerte.
- **Tu annules une série** avec un motif (obligatoire) : tuile **« Séries d'atelier »** → « Dernières séries » → **Annuler la série…**. Le numéro n'est jamais redonné ; le registre passe « annulée » avec le motif (sauf une série déjà « faite » : son état reste, le motif est noté en remarque) ; la personne qui avait envoyé la fiche lit « Annulée » et le motif dans « Mes fiches de fabrication ». **Aucun mail ne part** : c'est toi qui préviens l'atelier et la personne. Il n'y a pas de correction de l'en-tête d'une série dans l'appli : pour un mauvais chantier ou un mauvais type, annule et fais renvoyer la fiche (ou corrige la ligne à la main dans le registre).
- **« Nouvelle série »** (même écran) : chantier, type, semaine → un numéro, sans fiche. Pour les fiches Excel du bureau, qui continuent comme aujourd'hui avec ce numéro.
- **Le registre** : onglet **SÉRIES** du Sheet « Planning Loué ». Une ligne par série. L'appli y écrit la ligne, le numéro et le lien du PDF ; le programme du planning y écrit l'état et « Prévu » ; **toi**, tu y écris « faite », l'opérateur, le temps, le montant.
- **Dans le planning** : à droite de chaque semaine, deux listes par formule, **« À planifier »** (les séries pas encore placées) et **« Séries de la semaine »**. Tu places une série en tapant son numéro court dans la case d'un gars de l'atelier (**b12** ou B12) : le programme complète (« B0012 Huiss. 901 ») et l'état passe tout seul à « planifiée », puis « en cours ».
- **Rien n'est jamais perdu** : si le PDF, le mail ou le planning est en panne au moment de l'envoi, la fiche est gardée et ça repart tout seul dans les 10 minutes. Si un mail risque d'être parti deux fois, l'appli **ne le renvoie pas** et te prévient.

## Les deux réglages (Sheet de l'appli, onglet *Réglages*)

| Ligne | À quoi elle sert |
|---|---|
| **Séries d'atelier (numéro automatique, registre)** — case | décochée : tout est comme avant. Cochée : le lot 16 est en service, sans rien redéployer |
| **Le chef d'atelier reçoit les fiches de fabrication** — case | décochée : la fiche part au conducteur du chantier (et au conducteur qui l'envoie). Cochée : le chef d'atelier la reçoit aussi |

Une copie installée avant la v11.8 porte l'ancien libellé « … fiches de fabrication validées » (toujours compris, et corrigé quand l'installation est relancée) et une troisième ligne, « Compte du chef d'atelier qui valide lui-même » : elle **ne sert plus** (l'installation l'écrit en colonne C), tu peux la supprimer.

**À savoir** : pour qu'un conducteur reçoive le PDF de la fiche qu'il envoie, **le nom de son compte doit être écrit comme dans l'onglet *Contacts*** (c'est là que l'appli lit son adresse).

## Les types de séries

L'installation du planning pose **15 types** dans l'onglet RÉGLAGES ATELIER (colonnes E et G ; la colonne F reste vide) : Huisseries, Mobilier, Portes intérieures / blocs-portes, Portes vitrées, Châssis vitrés, Gaines techniques, Ébrasements, Plinthes, Étagères, Aménagement de placard, Socles, Habillages / tablettes, Trappes, Menuiseries extérieures, Divers atelier. **Tu les modifies toi-même** (le nom, l'abréviation qui s'écrit dans le planning). L'appli relit la liste une fois par jour ; un type inconnu n'est jamais un blocage : la série reçoit son numéro comme les autres.

## Étape A — la copie TEST (après le groupe A)

1. **J'attends ton « envoi fait » du groupe A.** Ensuite je t'écris : « dossier prêt, branche lot-17, serveur v11.8 ».
2. Dans le dossier `chantier-pro-lot16`, tu lances :
   ```
   node outils\envoyer-test.js --avec-porte
   ```
3. **Le planning TEST** (le Sheet « Planning Loué TEST ») : colle les deux fichiers de `A-COLLER-PLANNING/` à la place des anciens, comme au lot 11 (`docs/lot11-procedure.md`). Recharge le Sheet, puis menu **Planning Loué → Installer les séries d'atelier (une seule fois)**. Le message doit dire : onglets SÉRIES, SÉRIES FAITES et RÉGLAGES ATELIER créés, **environnement « TEST »**.
4. **La propriété `PLANNING_SHEET_ID`** du projet Apps Script de l'appli **de TEST** (⚙ *Paramètres du projet* → *Propriétés du script*) : l'identifiant du Sheet « Planning Loué TEST », la même valeur que `PLANNING_ID` du projet de publication de TEST. Lance `verifierConfig` : la ligne « Séries d'atelier » doit être ✅ (détail : `docs/essais-atelier.md`, marche 1).
5. Tu me dis « envoi fait ». Je lance l'installation côté appli par la porte de service (deux lignes dans *Réglages*, onglet « Séries (journal) »), puis mes essais automatiques.
6. **Tu coches la case « Séries d'atelier »** dans l'onglet *Réglages* du Sheet TEST.

## Étape B — tes essais sur TEST (20 minutes)

| | Ce que tu fais | Ce que tu dois voir |
|---|---|---|
| 1 | Avec ton compte : une fiche de fabrication, type « Huisseries » | « Série B0001 : fiche enregistrée. » ; le mail avec le PDF numéroté ; une ligne B0001 « à planifier » dans SÉRIES |
| 2 | Avec un compte de poseur : une fiche de fabrication, type laissé sur « Automatique » | « Série B0002 : fiche enregistrée. » tout de suite ; **un seul** mail, avec le PDF définitif, au conducteur du chantier (« merci de la vérifier ») ; une ligne B0002 « à planifier » dans SÉRIES |
| 3 | Avec ton compte : accueil | la tuile « Séries d'atelier » **n'a pas de chiffre rouge** ; elle dit « Nouvelle série, dernières séries » |
| 4 | Tuile → « Dernières séries » → « Voir le PDF » sur B0002 | le PDF de la série s'ouvre (le même que celui du mail) |
| 5 | « Nouvelle série » : chantier, type « Mobilier », semaine | **B0003** en gros (le numéro suivant, quel que soit le type), avec « Copier le numéro » ; la ligne dans le registre ; aucun mail |
| 6 | « Dernières séries » → **Annuler la série…** sur B0002, avec un motif | ligne « annulée » barrée dans SÉRIES, avec le motif en remarque ; le poseur lit « Annulée » et le motif dans « Mes fiches de fabrication » |
| 7 | Dans le planning TEST, tape **b1** dans la case d'un gars de l'atelier, demain | la case devient « B0001 Huiss. … » ; B0001 passe « planifiée » ; elle quitte « À planifier » et apparaît dans « Séries de la semaine » |
| 8 | Dans SÉRIES, clique le lien de la colonne **PDF** | l'appli s'ouvre : « Télécharger le PDF », puis le PDF |
| 9 | Dans RÉGLAGES ATELIER, clique le lien **Nouvelle série** | l'appli s'ouvre sur le formulaire |
| 10 | Sur ton téléphone : la tuile, « Annuler la série… », « Nouvelle série » | tout se fait au pouce, sans défilement de côté |

**Ce que seul Google peut trancher (je ne peux pas le vérifier ici)** — regarde-le pendant ces essais :
- les deux listes à droite des semaines s'affichent (formules avec « ; ») et se mettent à jour ;
- les couleurs de SÉRIES : ligne rouge si un état est écrit sans numéro, grise si « faite », barrée si « annulée » ;
- une série « faite » depuis plus de 7 jours est masquée dans SÉRIES et se lit dans SÉRIES FAITES ;
- aucune nouvelle autorisation n'est demandée par Google (l'appli lit déjà le planning depuis le lot 12 ; si une fenêtre d'autorisation apparaît quand même, **ne l'accepte pas** et dis-le-moi) ;
- deux fiches envoyées au même instant reçoivent bien deux numéros différents ;
- le PDF d'une fiche avec beaucoup de photos se fabrique dans les temps.

## Étape C — la production (seulement après ton accord)

1. Collage du serveur et déploiement : comme pour le groupe A (`docs/essais-groupes.md`, partie « Production »), avec le fichier de `A-COLLER-DANS-APPS-SCRIPT/`.
2. Dans l'éditeur de production, lance **`installerLot16Production`** (journal : `✅ Lot 16 : installation terminée.`). Elle pose les deux réglages, **cases décochées**, et l'onglet « Séries (journal) » ; on peut la relancer sans danger. Ajoute aussi la propriété **`PLANNING_SHEET_ID`** du serveur de production (l'identifiant du **vrai** planning). À ce stade, `verifierConfig` dit « ➖ Séries d'atelier … MAIS les séries ne sont pas installées dans le planning » : c'est normal, le planning s'installe au point 3.
3. **Le vrai planning** : colle les deux programmes, menu **Installer les séries d'atelier (une seule fois)**. Vérifie : environnement « **PRODUCTION** ». Relance alors `verifierConfig` dans l'éditeur du serveur : il doit dire « ✅ Séries d'atelier … marqué « PRODUCTION » comme ce serveur ».
4. Relis les 15 types dans RÉGLAGES ATELIER (le préfixe « B » et le dernier numéro ne se touchent pas).
5. **Importe l'historique** (ci-dessous).
6. Publie les pages (fusion vers `main`, c'est toi).
7. **Le jour où tu veux commencer** : coche la case « Séries d'atelier ». Le premier numéro sera B0001.

**Retour arrière** : décoche la case. Les **nouvelles** fiches repartent comme avant dans la minute ; les séries déjà données restent dans le registre, rien n'est effacé.
Une fiche **déjà numérotée** dont l'envoi n'est pas fini (PDF en panne, traitement coupé) est menée au bout par le passage de 10 minutes, même case décochée. La tuile et la page « Séries d'atelier » disparaissent ; le PDF d'une série déjà donnée reste ouvrable par son lien.

**À savoir** : la case ne suffit pas si le planning n'est pas branché (propriété `PLANNING_SHEET_ID`) : l'appli reste alors éteinte, l'écrit en colonne C (« Case cochée, MAIS le planning n'est pas réglé ») et `verifierConfig` le dit en ❌, avec ce qu'il faut faire.

## L'historique : l'onglet ANCIENNES SÉRIES (une seule fois, 10 minutes)

Le classeur Excel des fabrications est repris **tel quel, avec ses anciens numéros**, dans un onglet à part que l'on ne fait que consulter. Règle que tu as fixée : **au-delà de 12 mois, le nom de l'opérateur n'est pas recopié** (le type et le temps restent).

Le classeur n'écrit pas l'année des semaines (« S 50 ») : un petit programme la retrouve d'après l'ordre des lignes, retire les lignes vides et les noms de plus de 12 mois, et écrit **un nouveau fichier**. Il ne modifie jamais ton classeur, n'envoie rien nulle part.

1. Ouvre une fenêtre de commandes dans le dossier `chantier-pro-lot16`.
2. D'abord sans rien écrire, pour lire le compte rendu :
   ```
   python outils\reprise_series.py --classeur "<chemin de ton classeur Excel>" --verifier
   ```
   Regarde la ligne **« Premières lignes datées »** : elle donne l'année comprise pour les premières lignes du classeur (« ligne 4 : S 50 → 2026 »). Si elle est fausse, ajoute `--annee 2026` (l'année de la première ligne datée). Regarde aussi « Années retrouvées » : la plus ancienne doit être l'année où le classeur a commencé.
   Le compte rendu se termine souvent par des lignes « à regarder » (numéros en double, lignes sans semaine, lignes mal rangées) : c'est normal, lis-les.
3. Puis pour de bon (le fichier s'écrit **hors du dépôt**, par exemple sur ton Bureau) :
   ```
   python outils\reprise_series.py --classeur "<chemin de ton classeur Excel>" --sortie "<ton Bureau>\anciennes-series.xlsx"
   ```
4. **Dans le doute, le nom n'est pas recopié** : sur une ligne sans semaine, ou dont la semaine ne suit pas l'ordre du classeur (une « S 51 » perdue au milieu des « S 10 »), le programme ne peut pas dater la ligne à coup sûr ; il retire le nom de l'opérateur, comme au-delà de 12 mois. Sur ces mêmes lignes et sur les lignes anciennes, les remarques écrites dans les colonnes sans titre ne sont pas recopiées non plus (un nom peut s'y trouver) ; les nombres et les semaines le sont. Le compte rendu donne les numéros de lignes.
5. Dans le Sheet « Planning Loué » : **Fichier → Importer → Importer** (choisis `anciennes-series.xlsx`) → **« Insérer de nouvelles feuilles »**. L'onglet s'appelle déjà ANCIENNES SÉRIES.
6. Clic droit sur l'onglet → **Protéger la feuille** → « Afficher un avertissement » (personne n'a à y écrire).
7. Supprime `anciennes-series.xlsx` de ton Bureau.

Si la commande répond qu'il manque « openpyxl » : `pip install openpyxl` (gratuit), puis recommence.

## Si quelque chose ne va pas

| Ce que tu vois | Ce que ça veut dire |
|---|---|
| Mail d'alerte « Registre des séries (planning) : à vérifier » | l'appli n'arrive pas à écrire dans SÉRIES depuis plus d'une heure (planning injoignable, onglet renommé, environnement TEST / PRODUCTION qui ne correspond pas), ou le registre a été trié pendant une écriture. Le numéro est donné et gardé ; la ligne s'écrira toute seule dès que c'est réparé |
| Mail d'alerte « Fiche de fabrication : envoi à vérifier » | **soit** un envoi a été coupé par Google après la fabrication du PDF : l'appli ne sait pas si le mail est parti, **elle ne le renvoie pas** (regarde « Messages envoyés » ; le PDF est dans le dossier Drive du chantier) ; **soit** le PDF n'a pas pu être fabriqué 3 fois de suite : plus rien n'est retenté. Dans les deux cas la ligne de l'onglet « Séries (journal) » dit « à vérifier » dans la colonne « Mails », et les données de la fiche sont gardées dans le dossier Drive `_FICHES DE FAB EN COURS` (créé tout seul à la première fiche ; l'ancien dossier `_FICHES À VALIDER` d'une copie d'essai ne sert plus : tu peux le supprimer quand il est vide de fiches utiles) |
| Relancer un envoi « à vérifier » | dans « Séries (journal) », sur la ligne de la fiche : écris `à envoyer` dans la colonne « Mails » et vide la colonne « Essais d'envoi ». L'appli renvoie la fiche dans les 10 minutes. Si le mail était bien parti : écris `partis` (le rappel s'arrête) |
| Rappel « Fiches de fabrication : envoi à vérifier (rappel) » | du lundi au vendredi, tant qu'un envoi est « à vérifier » (15 jours au plus) |
| Mail d'alerte « Fiche de fabrication partie SANS numéro de série (pas de compte actif) » | une fiche est arrivée d'un compte désactivé ou d'un téléphone pas connecté : elle est partie comme avant les séries (chef d'atelier et conducteur choisi sur la fiche), sans numéro. Si elle doit être fabriquée : « Nouvelle série », et reporte le numéro sur la fiche |
| Sur la page : « Anciennes fiches « à valider » » | des fiches reçues avant la v11.8 (copie d'essai) : elles n'ont pas de numéro. Annule-les ; si la fabrication est à faire, la personne renvoie sa fiche |
| Une série annulée par erreur | l'appli ne sait pas revenir en arrière, et le numéro ne se redonne pas. Le plus simple : la personne renvoie sa fiche (nouveau numéro). Pour garder le même numéro, corrige à la main **les deux** endroits : dans le Sheet de l'appli, onglet « Séries (journal) », ligne de la série : État = `validée`, Motif vidé ; dans le planning, onglet SÉRIES : État = `à planifier`. Le lien du PDF revient au passage suivant (10 minutes) |
| « Cette série est notée « faite » dans le planning : elle ne s'annule plus » | une série faite garde son PDF et son état. Si « faite » est une erreur, corrige d'abord l'état dans l'onglet SÉRIES, puis annule |
| Une ligne rouge dans SÉRIES | un état a été écrit à la main sur une ligne sans numéro : seule l'appli donne un numéro (« Nouvelle série ») |
| « Trop de fiches de fabrication aujourd'hui pour ce compte (20) » | plafond contre les erreurs, pour un compte qui n'est ni conducteur ni admin : la fiche reste dans le téléphone ; toucher « Réessayer » le lendemain |

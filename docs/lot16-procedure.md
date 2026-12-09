# Lot 16 — Les séries d'atelier (parties A et B) : procédure de déploiement et d'essai

> Pour Franck. Plan : `docs/lot16-plan.md`. Choix de construction : `DECISIONS.md` (D16-…).
> **Depuis le 09/12/2026, ce lot se livre avec les lots 16 C et 17, le groupe B et le mail unique, en une seule séance : suis `docs/essais-atelier.md`** (l'ordre, ce que je fais, ce que tu fais). Cette page-ci garde le détail des réglages et le tableau des 10 gestes.
> Une livraison : le **serveur v11.7**, les **pages, appli 10.8**, les **deux programmes du planning** (`A-COLLER-PLANNING/`, remis à jour) et un petit programme pour ton PC (`outils/reprise_series.py`).
> **Le lot 16 est construit par-dessus le groupe A** (lots 8d, 12, 13, 14, 15 — serveur v11.4) : il ne s'essaie sur TEST qu'**après** le groupe A.
> **État au 08/12/2026** : construit, testé contre le faux serveur et dans Chrome, relu par un agent indépendant et corrigé. **Rien n'a tourné chez Google**, ni sur TEST ni en production ; aucun vrai mail n'est parti ; aucun vrai téléphone.
> **Le lot est livré ÉTEINT** : tant que la case « Séries d'atelier » de l'onglet *Réglages* n'est pas cochée, la fiche de fabrication, l'accueil et les mails sont **exactement comme aujourd'hui**.
> **Ne passe à l'étape suivante que si la précédente est verte.** Sinon : arrête-toi et envoie-moi une capture.

## Ce qui change, en clair

- **Une série = un numéro**, donné par l'appli et par elle seule : **B0001**, **B0002**, **B0003**… : la même lettre pour toutes les séries (décision du 09/12/2026). Le type (huisseries, mobilier, gaines…) est une information à part, il ne change pas le numéro. Jamais deux fois le même, jamais redonné, même après une annulation.
- **Tu envoies une fiche de fabrication** (toi, un conducteur, un admin) : elle reçoit son numéro tout de suite. Le message te le dit (« Série B0012 : fiche enregistrée. »), le PDF le porte, et la série s'écrit dans le registre.
- **Un poseur ou un gars de l'atelier envoie une fiche** : elle part **« à valider »**, sans numéro. Le conducteur du chantier reçoit un mail « Fiche de fab À VALIDER » avec un PDF barré d'un bandeau « ne pas fabriquer ». Le gars lit « Envoyée à votre conducteur pour validation ».
- **Tu valides** dans l'appli, tuile **« Séries d'atelier »** (un compteur rouge dit combien de fiches attendent) : tu peux corriger le chantier, le type et la semaine, et écrire une note qui s'imprime en tête de la fiche. Le numéro est donné à ce moment-là, le PDF définitif part par mail. **N'importe quel conducteur ou admin peut valider.**
- **Tu annules** une demande avec un motif (obligatoire). Le gars voit « Annulée » et le motif dans « Mes demandes ». C'est toi qui le préviens de vive voix.
- **« Nouvelle série »** (même écran) : chantier, type, semaine → un numéro, sans fiche. Pour les fiches Excel du bureau, qui continuent comme aujourd'hui avec ce numéro.
- **Le registre** : onglet **SÉRIES** du Sheet « Planning Loué ». Une ligne par série. L'appli y écrit la ligne, le numéro et le lien du PDF ; le programme du planning y écrit l'état et « Prévu » ; **toi**, tu y écris « faite », l'opérateur, le temps, le montant.
- **Dans le planning** : à droite de chaque semaine, deux listes par formule, **« À planifier »** (les séries validées pas encore placées) et **« Séries de la semaine »**. Tu places une série en tapant son numéro court dans la case d'un gars de l'atelier (**b12** ou B12) : le programme complète (« B0012 Huiss. 901 ») et l'état passe tout seul à « planifiée », puis « en cours ».
- **Rien n'est jamais perdu** : si le PDF, le mail ou le planning est en panne au moment de l'envoi, la fiche est gardée et ça repart tout seul dans les 10 minutes. Si un mail risque d'être parti deux fois, l'appli **ne le renvoie pas** et te prévient.

## Les trois réglages (Sheet de l'appli, onglet *Réglages*)

| Ligne | À quoi elle sert |
|---|---|
| **Séries d'atelier (numéro automatique, registre)** — case | décochée : tout est comme avant. Cochée : le lot 16 est en service, sans rien redéployer |
| **Le chef d'atelier reçoit les fiches de fabrication validées** — case | décochée : la fiche validée part au conducteur du chantier et à celui qui valide. Cochée : le chef d'atelier la reçoit aussi |
| **Compte du chef d'atelier qui valide lui-même (son identifiant)** — texte | vide : seuls les conducteurs et les admins valident. Avec l'identifiant de son compte : ses propres fiches reçoivent leur numéro sans passer par toi |

**À savoir** : pour qu'un conducteur reçoive le PDF de la fiche qu'il valide, **le nom de son compte doit être écrit comme dans l'onglet *Contacts*** (c'est là que l'appli lit son adresse).

## Les types de séries

L'installation du planning pose **15 types** dans l'onglet RÉGLAGES ATELIER (colonnes E et G ; la colonne F reste vide) : Huisseries, Mobilier, Portes intérieures / blocs-portes, Portes vitrées, Châssis vitrés, Gaines techniques, Ébrasements, Plinthes, Étagères, Aménagement de placard, Socles, Habillages / tablettes, Trappes, Menuiseries extérieures, Divers atelier. **Tu les modifies toi-même** (le nom, l'abréviation qui s'écrit dans le planning). L'appli relit la liste une fois par jour ; un type inconnu n'est jamais un blocage : la série reçoit son numéro comme les autres.

## Étape A — la copie TEST (après le groupe A)

1. **J'attends ton « envoi fait » du groupe A.** Ensuite je t'écris : « dossier prêt, branche lot-17, serveur v11.7 ».
2. Dans le dossier `chantier-pro-lot16`, tu lances :
   ```
   node outils\envoyer-test.js --avec-porte
   ```
3. **Le planning TEST** (le Sheet « Planning Loué TEST ») : colle les deux fichiers de `A-COLLER-PLANNING/` à la place des anciens, comme au lot 11 (`docs/lot11-procedure.md`). Recharge le Sheet, puis menu **Planning Loué → Installer les séries d'atelier (une seule fois)**. Le message doit dire : onglets SÉRIES, SÉRIES FAITES et RÉGLAGES ATELIER créés, **environnement « TEST »**.
4. Tu me dis « envoi fait ». Je lance l'installation côté appli par la porte de service (trois lignes dans *Réglages*, onglet « Séries (journal) », dossier « _FICHES À VALIDER »), puis mes essais automatiques.
5. **Tu coches la case « Séries d'atelier »** dans l'onglet *Réglages* du Sheet TEST.

## Étape B — tes essais sur TEST (20 minutes)

| | Ce que tu fais | Ce que tu dois voir |
|---|---|---|
| 1 | Avec ton compte : une fiche de fabrication, type « Huisseries » | « Série B0001 : fiche enregistrée. » ; le mail avec le PDF numéroté ; une ligne B0001 « à planifier » dans SÉRIES |
| 2 | Avec un compte de poseur : une fiche de fabrication, type laissé sur « Automatique » | « Envoyée à votre conducteur pour validation » ; **un seul** mail « À VALIDER » ; une ligne **sans numéro**, « à valider », en italique |
| 3 | Avec ton compte : accueil | la tuile « Séries d'atelier » porte un **1** |
| 4 | Tuile → « Voir le PDF », puis « Valider… » : change le type, écris une note, valide | un numéro ; le mail définitif avec ta note en tête ; **la même ligne** du registre passe « à planifier » (pas une deuxième ligne) |
| 5 | « Nouvelle série » : chantier, type « Mobilier », semaine | **B0002** en gros (le numéro suivant, quel que soit le type) ; la ligne dans le registre ; aucun mail |
| 6 | Un poseur envoie une fiche ; tu l'annules avec un motif | ligne « annulée » barrée ; le poseur lit le motif dans « Mes demandes » |
| 7 | Dans le planning TEST, tape **b1** dans la case d'un gars de l'atelier, demain | la case devient « B0001 Huiss. … » ; B0001 passe « planifiée » ; elle quitte « À planifier » et apparaît dans « Séries de la semaine » |
| 8 | Dans SÉRIES, clique le lien de la colonne **PDF** | l'appli s'ouvre : « Télécharger le PDF », puis le PDF |
| 9 | Dans RÉGLAGES ATELIER, clique le lien **Nouvelle série** | l'appli s'ouvre sur le formulaire |
| 10 | Sur ton téléphone : la tuile, « Valider… », « Nouvelle série » | tout se fait au pouce, sans défilement de côté |

**Ce que seul Google peut trancher (je ne peux pas le vérifier ici)** — regarde-le pendant ces essais :
- les deux listes à droite des semaines s'affichent (formules avec « ; ») et se mettent à jour ;
- les couleurs de SÉRIES : ligne rouge si un état est écrit sans numéro, grise si « faite », barrée si « annulée » ;
- une série « faite » depuis plus de 7 jours est masquée dans SÉRIES et se lit dans SÉRIES FAITES ;
- aucune nouvelle autorisation n'est demandée par Google (l'appli lit déjà le planning depuis le lot 12 ; si une fenêtre d'autorisation apparaît quand même, **ne l'accepte pas** et dis-le-moi) ;
- deux fiches envoyées au même instant reçoivent bien deux numéros différents ;
- le PDF d'une fiche avec beaucoup de photos se fabrique dans les temps.

## Étape C — la production (seulement après ton accord)

1. Collage du serveur et déploiement : comme pour le groupe A (`docs/essais-groupes.md`, partie « Production »), avec le fichier de `A-COLLER-DANS-APPS-SCRIPT/`.
2. Dans l'éditeur de production, lance **`installerLot16Production`** (journal : `✅ Lot 16 : installation terminée.`). Elle pose les trois réglages, **cases décochées** ; on peut la relancer sans danger.
3. **Le vrai planning** : colle les deux programmes, menu **Installer les séries d'atelier (une seule fois)**. Vérifie : environnement « **PRODUCTION** ».
4. Relis les 15 types dans RÉGLAGES ATELIER (le préfixe « B » et le dernier numéro ne se touchent pas).
5. **Importe l'historique** (ci-dessous).
6. Publie les pages (fusion vers `main`, c'est toi).
7. **Le jour où tu veux commencer** : coche la case « Séries d'atelier ». Le premier numéro sera B0001.

**Retour arrière** : décoche la case. Les **nouvelles** fiches repartent comme avant dans la minute ; les séries déjà données restent dans le registre, rien n'est effacé.
Les fiches **déjà « à valider »** ne sont pas abandonnées : la tuile et la page « Séries d'atelier » restent visibles pour les conducteurs tant qu'il en reste, et chacune se valide (elle reçoit son numéro et part) ou s'annule normalement. La colonne C de la ligne du réglage te dit combien il en reste. Seul « Nouvelle série » est fermé.

**À savoir** : la case ne suffit pas si le planning n'est pas branché (propriété `PLANNING_SHEET_ID`) : l'appli reste alors éteinte et l'écrit en colonne C (« Case cochée, MAIS le planning n'est pas réglé »).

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
| Mail d'alerte « Fiche de fabrication : envoi à vérifier » | **soit** un envoi a été coupé par Google après la fabrication du PDF : l'appli ne sait pas si le mail est parti, **elle ne le renvoie pas** (regarde « Messages envoyés » ; le PDF est dans le dossier Drive du chantier) ; **soit** le PDF n'a pas pu être fabriqué 3 fois de suite : plus rien n'est retenté. Dans les deux cas la ligne de l'onglet « Séries (journal) » dit « à vérifier » dans la colonne « Mails », et les données de la fiche sont gardées dans le dossier Drive `_FICHES À VALIDER` |
| Relancer un envoi « à vérifier » | dans « Séries (journal) », sur la ligne de la fiche : écris `à envoyer` dans la colonne « Mails » et vide la colonne « Essais d'envoi ». L'appli renvoie la fiche dans les 10 minutes. Si le mail était bien parti : écris `partis` (le rappel s'arrête) |
| Rappel « Fiches de fabrication : à valider ou à vérifier » | du lundi au vendredi : une demande attend depuis 2 jours ouvrés, ou un envoi est « à vérifier » |
| Sur la page : « Fiche encore en cours de réception » | le serveur n'a pas fini de ranger les données de cette fiche : elle se valide quelques minutes plus tard (aucun numéro n'est donné avant) |
| Une ligne rouge dans SÉRIES | un état a été écrit à la main sur une ligne sans numéro : seule l'appli donne un numéro (« Nouvelle série ») |
| « Serveur occupé » sur une fiche à valider | le même compte a déjà envoyé 20 demandes aujourd'hui (plafond contre les erreurs) : la fiche reste dans le téléphone ; toucher « Réessayer » le lendemain |

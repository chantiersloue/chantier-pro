# Feuille d'essais du 11/12/2026 — une seule feuille, dans l'ordre

> Pour Franck. Tout se fait sur **TEST** (Sheet « Planning Loué TEST », appli « Loué ESSAI »). Rien en production.
> Dossier : `chantier-pro-lot16`. Versions à essayer : **Planning Loué 1.9**, **serveur v11.10**, appli **10.10** (inchangée).
> **Rien de tout cela n'a encore tourné chez Google** : c'est ta séance qui le dira. Si un geste ne donne pas ce qui est écrit, arrête-toi et envoie-moi une capture.

| Bloc | Quoi | Durée | Si le temps manque |
|---|---|---|---|
| 0 | Les deux gestes du matin, **avant de recoller** | 5 min | à faire |
| 1 | Installation (serveur, deux programmes du planning) | 15 min | à faire |
| F | Planning 1.9 : piloter depuis PRÉVISION ATELIER, commander par une case | 25 min | à faire (F22 et F23 peuvent sauter) |
| G | Planning 1.9 : vitesse, traits, deux séries le même jour, titres seuls | 15 min | à faire (G8 et G9 peuvent sauter) |
| H | Comparer prévu / réalisé (nouveau) | 15 min | H1 à H5 à faire ; H6 et H7 peuvent sauter |
| S | Serveur v11.10 : le délai tapé dans le planning gagne | 10 min | S1 à faire ; S2 peut sauter |
| C | Le reste des commandes | 10 min | **peut sauter** (à refaire avant la production des commandes) |
| D | Groupe B (« À commander », point du vendredi) | 40 min | **peut sauter demain**, mais à faire **avant de mettre le serveur et l'appli en production** : l'appli 10.10 apporte la tuile « À commander » aux gars |

Total : environ 2 h 15. Le strict nécessaire demain (blocs 0, 1, F, G, H1 à H5, S1) : environ 1 h 20. Avec cela, le **planning 1.9** peut aller en production (il ne change rien pour les gars). Le serveur et l'appli attendent le bloc D.

## Les empreintes à contrôler

Une « empreinte » est le numéro écrit en haut de chaque fichier fabriqué : elle prouve que tu colles bien le bon fichier.

| Quoi | Version | Empreinte |
|---|---|---|
| Serveur de TEST (avec porte) | v11.10 | `fc35511768` |
| Serveur de production (sans porte) | v11.10 | `b88410a472` |
| Pages de l'appli | 10.10 | `2d0b72d28b` |
| `A-COLLER-PLANNING/1-Programme-du-planning.gs` | Planning Loué 1.9 | `54e385098f` |
| `A-COLLER-PLANNING/2-Programme-de-publication.gs` | Planning Loué 1.9 | `6d7d3cd473` |

## Bloc 0 — avant de recoller (5 minutes)

Le programme de publication de TEST a tourné cette nuit avec la version 1.8. Regarde-le **avant** de coller la 1.9.

| N° | Tu fais | Tu dois voir |
|---|---|---|
| A17 | Ouvre le planning de TEST | les onglets techniques sont cachés, les semaines d'avant la semaine dernière aussi ; la page ACCUEIL est à jour |
| E17 | Menu **Vérifier l'atelier** | le message ne dit pas que le programme de publication est resté à une ancienne version ; dans PRÉVISION ATELIER, la colonne « Cdt » est remplie |

## Bloc 1 — installation (15 minutes)

1. Dans `chantier-pro-lot16`, lance l'envoi du serveur de TEST :
   ```
   node outils\envoyer-test.js --avec-porte
   ```
   Attends `✅ Envoi réussi`, version **v11.10**, empreinte `fc35511768`.
2. **Si tu as écrit quelque chose à la main dans l'onglet CDE À RECEVOIR, copie-le ailleurs** : cet onglet est supprimé par la 1.9 (c'était une liste calculée).
3. Planning de TEST : *Extensions → Apps Script*, Ctrl+A, colle `1-Programme-du-planning.gs`, Ctrl+S. Projet de publication de TEST : Ctrl+A, colle `2-Programme-de-publication.gs`, Ctrl+S. **Les deux.**
4. Recharge le Sheet (F5). Menu **Planning Loué → À propos** : « Planning Loué 1.9 ».
5. Dans le projet de publication : lance **`verifierPublication`**.
6. Menu **Vérifier l'atelier**.
7. Écris-moi « envoi fait, je commence ». **Je pose alors les déclencheurs de TEST** (ils tiennent 2 heures ; dis-moi si tu continues après).

## Bloc F — piloter depuis PRÉVISION ATELIER, commander par une case (25 minutes, au PC)

| N° | Tu fais | Tu dois voir |
|---|---|---|
| F1 | Menu **Vérifier l'atelier** (déjà lancé au bloc 1 : lis son message) | colonne « Ordre » ajoutée à COMMANDES ; deux listes de choix dans RÉGLAGES ATELIER (colonnes U et V) ; À COMMANDER « écrit par le programme » ; **CDE À RECEVOIR supprimé**. Relancé : il ne redit rien de tout cela |
| F2 | Onglet **SÉRIES** | titres « … (écrit par le programme) » sur les colonnes grisées ; fond blanc sur Opérateur, Temps réalisé, les deux cases de commande, Faite le, Remarque ; la colonne « Matériaux » n'est plus visible ; quatre colonnes de plus tout à droite |
| F3 | SÉRIES : une série d'huisseries, une de portes vitrées, une d'étagères | huisseries : **une case à cocher** dans « Portes commandées », rien (gris) dans « Vitrage commandé » ; portes vitrées : deux cases ; étagères : aucune case |
| F4 | Modifie une case grisée de SÉRIES (le chantier, par exemple) | Google affiche un **avertissement**, et te laisse faire si tu confirmes (annule) |
| F5 | **Avec ton téléphone, sans toucher au Sheet** : envoie une fiche de fabrication. Attends 10 minutes | la série est dans PRÉVISION ATELIER, à sa place, **sans que tu aies rien retapé** (note le temps qu'il a fallu) |
| F6 | PRÉVISION ATELIER, colonne **« Délai ✎ »** d'une série : tape `2` (ou une autre semaine) | la case écrit la semaine en entier, la série **change de place** ; dans SÉRIES, « Semaine souhaitée » a la même semaine |
| F7 | Même colonne : **efface** le délai | la série passe tout en bas, « ⚠ sans délai » ; dans SÉRIES, la semaine souhaitée est vide |
| F8 | Colonne **« Heures ✎ »** d'une série sans heures (Divers, Plinthes…) : tape `6` | « Jours » et « Reste » se calculent ; plus de « ⚠ sans heures » |
| F9 | Même colonne, sur une série aux heures **calculées** : tape une autre valeur, puis efface-la | ta valeur compte (jours recalculés) ; effacée : les heures calculées reviennent |
| F10 | Tape dans une autre colonne de gauche (le chantier, la désignation) | la case est remise comme avant, avec un message en bas à droite |
| F11 | SÉRIES : écris la date du jour dans **« Faite le »** d'une série ouverte | l'état passe à « faite » ; la série **quitte PRÉVISION ATELIER** |
| F12 | Efface cette date | la série revient (« à planifier ») |
| F13 | Onglet **À COMMANDER** | deux listes avec deux cases par ligne (« Commandée », « Rien à commander »), le n°, « chantier — désignation », le **type à commander ✎** ; plus de « Souhaitée » ni de « Prévu » ; en rouge : les séries déjà placées |
| F14 | À COMMANDER : dans « Type de portes ✎ » d'une série, choisis « Alvéolaire » ; sur une autre, tape un texte libre | le texte reste (dis-moi si la liste se propose bien quand tu tapes les premières lettres) ; dans SÉRIES, tout à droite, le type est écrit sur la ligne de la série |
| F15 | À COMMANDER : coche **« Commandée »** sur la première série | un message en bas à droite (« commande de portes créée, ligne n de COMMANDES ») ; la ligne **reste à sa place, grisée**, avec « ✓ commandée » ; dans COMMANDES, une ligne neuve : date du jour, « Portes », le chantier, la série, le résumé (type — précision), le besoin, état « commandée » ; dans SÉRIES, sa case « Portes commandées » est **cochée** |
| F16 | COMMANDES : sur cette ligne, choisis le fournisseur | « Livraison (ARC) » se remplit avec une semaine suivie de « ? » (délai habituel du fournisseur) |
| F17 | SÉRIES : coche « Portes commandées » sur une autre série, puis **décoche-la aussitôt** | cochée : une ligne dans COMMANDES ; décochée : la ligne de COMMANDES est **vidée** (elle reste, vide) ; dans À COMMANDER, la série redevient à commander |
| F18 | Recoche-la, tape un n° de commande sur sa ligne de COMMANDES, puis décoche dans SÉRIES | message « a déjà été remplie : elle n'est pas retirée » ; la ligne reste, la case **redevient cochée** |
| F19 | À COMMANDER : coche **« Rien à commander »** sur une série | sa ligne **se grise** (« ✓ rien à commander ») ; dans SÉRIES, sa case porte « sans ». Décoche : la case à cocher revient, la série redevient à commander |
| F20 | COMMANDES : sur une commande partie, coche **Reçu** et tape un **N° BL** ; sur une autre, coche Reçu, tape un N° BL **et** un reliquat (« 2 portes ») | la première se grise (état « reçue ») ; la seconde est sur **fond orange**, état « reçue partiellement ». **Aucune ligne ne bouge** pendant que tu tapes |
| F21 | Menu **Ranger les commandes (les reçues en bas)** | le message dit combien de lignes ont bougé ; la commande reçue est **sous** les commandes en cours ; celle au reliquat est restée **en haut**. Vérifie sur une ligne que tout a suivi (fournisseur, n°, remarque, cases cochées) |
| F22 | *(peut sauter)* Remplace le reliquat par `ras`, puis menu **Ranger les commandes** | état « reçue » ; elle descend avec les reçues, la plus récente en premier |
| F23 | *(peut sauter)* Onglet **CDE REÇUES** | les deux commandes reçues, la plus récente en haut |

## Bloc G — vitesse, traits, deux séries le même jour, titres seuls (15 minutes, au PC)

| N° | Tu fais | Tu dois voir |
|---|---|---|
| G1 | Menu **Vérifier l'atelier** (lis son message) | PRÉVISION ATELIER va jusqu'à **24 semaines** ; les traits entre les semaines sont nets partout ; le message liste, semaine par semaine, les « titre(s) de tâche resté(s) seul(s) … retiré(s) », et dit que ce nettoyage **n'est fait qu'une fois** |
| G2 | Regarde dans les semaines les cases où tu avais tapé **une tâche seule à la main** | elles sont toujours là. Si le message en a retiré une que tu voulais garder, retape-la et dis-moi laquelle. S'il reste un « Huisseries » seul que tu ne veux pas, efface-le à la main |
| G3 | Tape **vite** quatre initiales à la suite, sur quatre jours | chacune passe **tout de suite** en majuscule, **grise**, sur la couleur du gars ; puis toutes deviennent **noires**. Aucune à retaper. **Dis-moi combien de secondes entre la frappe et le gris, puis entre le gris et le noir** |
| G4 | Tire **vite** la poignée d'une case sur quatre jours, en partant du **lundi** | les quatre jours sont pris ; **pas de trait** recopié entre les jours ; le trait à gauche de chaque lundi est là |
| G5 | Si une initiale reste grise | attends quelques secondes : elle doit passer en noir toute seule. Si elle est encore grise après une demi-minute, tape une autre case : elle est alors **effacée** ; retape-la, et dis-le-moi |
| G6 | Place le même gars sur **deux séries le même jour** | rien n'est refusé ; les deux initiales s'affichent **normalement** (couleur du gars, texte noir) ; **aucune alerte** dans la colonne Alerte ; pas de « ½ ». En haut, dans la charge du gars, ce jour compte **une journée**, pas deux |
| G7 | Efface une initiale dans PRÉVISION ATELIER (une série seule dans sa case) ; puis, dans une semaine, tape « hui b00xx 901 » (une série **et** un chantier) et efface son initiale dans PRÉVISION ATELIER | 1er cas : la case du gars est **vide**, le mot de la tâche est parti avec la série. 2e cas : il reste « Huisseries » et le chantier |
| G8 | *(peut sauter)* Menu **Créer la semaine suivante** depuis une semaine où des séries sont placées | dans la nouvelle semaine, aucun « Huisseries » seul ; une tâche que tu avais tapée seule est bien recopiée |
| G9 | *(peut sauter)* Regarde une série dont le délai est dans quelques semaines | sa semaine de délai a un **fond jaune vif** ; une case placée dans cette semaine garde la couleur du gars |

## Bloc H — Comparer prévu / réalisé (15 minutes, au PC)

Ce menu ne fait rien tout seul : il calcule quand tu le demandes, et n'écrit dans RÉGLAGES ATELIER que si tu coches une case.

**Avant** : dans SÉRIES, prépare cinq séries d'essai (colonne T « Quantités », « Temps réalisé (heures) », « Faite le »). La colonne « Quantités » est grisée (écrite par le programme) : Google affiche son avertissement à chaque case, réponds **OK**, c'est voulu pour cet essai :
trois séries d'huisseries **d'une seule épaisseur** (par exemple `8x75`, `10x75`, `12x75`), avec un temps réalisé chacune (par exemple 9, 11, 13) et la date du jour dans « Faite le » ; une série **mélangée** (`8x75 + 4x98`) avec un temps et la date ; une série faite **sans temps réalisé**.

| N° | Tu fais | Tu dois voir |
|---|---|---|
| H1 | Menu **Planning Loué → Comparer prévu / réalisé…** | une fenêtre demande « Depuis quelle date ? » et propose les 6 derniers mois |
| H2 | Laisse vide, **OK** | un message : « 3 série(s) comptée(s), 2 écartée(s)… » (**au moins** 3 et 2 : les autres séries faites de TEST comptent aussi), et l'onglet **PRÉVU-RÉALISÉ** s'ouvre |
| H3 | Lis la ligne « jusqu'à 75 mm » | valeur actuelle = celle de RÉGLAGES ATELIER ; valeur réelle = **total des heures ÷ total des huisseries** (avec l'exemple : 33 ÷ 30 = 1,1 — refais le calcul à la main) ; l'écart en % ; le mini et le maxi par série (1,08 – 1,13 avec l'exemple, sans numéro de série) ; « ⚠ échantillon trop petit (3 série(s), 30 huisserie(s)) » ; une case à cocher « Appliquer ». Plus bas, « SÉRIES ÉCARTÉES (2) » : la série mélangée et la série sans temps, **avec leur numéro** |
| H4 | Ouvre RÉGLAGES ATELIER | **rien n'a changé** dans les colonnes R et S |
| H5 | Dans PRÉVU-RÉALISÉ, coche **Appliquer** sur la ligne « jusqu'à 75 mm » | la colonne Résultat dit « ✓ Appliquée le … : 1,1 h (avant : …) » ; dans RÉGLAGES ATELIER, la ligne 75 a la nouvelle valeur ; dans PRÉVISION ATELIER, les séries ouvertes de cette épaisseur ont de nouvelles heures. **Note le temps entre le clic et le message « 1 valeur(s) écrite(s) dans RÉGLAGES ATELIER… » en bas à droite de l'écran** (le « ✓ » s'écrit avant la fin du recalcul). Puis **retape ton ancienne valeur** dans RÉGLAGES ATELIER (c'est le retour arrière) |
| H6 | *(peut sauter)* Relance le menu, tape `01/12/2026` ; puis relance et tape `hier` | la période commence au 01/12/2026 ; « hier » est refusé avec un exemple, rien n'est écrit |
| H7 | *(peut sauter)* Tape quelque chose ailleurs dans l'onglet PRÉVU-RÉALISÉ ; le lendemain, coche une case restée de la veille | rien ne se passe ; le lendemain : « ⚠ Pas appliquée : ce résultat date du … », la case se décoche. (L'onglet est caché pendant la nuit, comme les onglets techniques : menu **Afficher les onglets cachés** pour le revoir.) |

À savoir : une série qui mélange plusieurs épaisseurs, ou dont l'épaisseur manque, n'est jamais comptée. La colonne « Opérateur » n'est pas lue : le résultat ne dit jamais qui a fait quoi. Le temps réalisé est le **total de la série, tous gars confondus**.

## Bloc S — serveur v11.10 (10 minutes)

| N° | Tu fais | Tu dois voir |
|---|---|---|
| S1 | Prends une série créée pendant le bloc F (par exemple celle de F5). Dans PRÉVISION ATELIER, **change son délai** dans la colonne « Délai ✎ » (par exemple « 3 » au lieu de « 2 »). Puis, dans l'appli, page **Séries d'atelier**, **annule cette série** avec un motif (c'est le seul geste de l'appli qui réécrit la ligne d'une série après sa création) | dans SÉRIES, la ligne passe « annulée » et sa semaine souhaitée est **toujours celle que tu as tapée dans le planning** (avec l'ancien serveur, elle serait revenue à la semaine de la fiche). La série quitte PRÉVISION ATELIER |
| S2 | *(peut sauter)* Menu **Point atelier : aperçu** | les lignes des séries à planifier et des alertes « matériel » montrent la **précision** (bâtiment, étage, zone) de la série |

## Bloc C — le reste des commandes (10 minutes) — peut sauter

Les gestes de `docs/lot16c-procedure.md` que le bloc F ne couvre pas, écrits pour la 1.9.

| N° | Tu fais | Tu dois voir |
|---|---|---|
| C1 | Dans COMMANDES, première ligne libre, colonne **Série(s)** : tape le numéro court d'une série (`b12`) | le numéro complet, le chantier « N° NOM », la famille, le besoin, l'état **à commander** ; l'alerte **à envoyer** si le besoin est dans moins de 4 semaines |
| C2 | Onglet **À COMMANDER** | la ligne dans « BONS PRÊTS, PAS PARTIS » |
| C3 | Colonne **Commandée le** : tape `a` | la date du jour ; état **commandée** |
| C4 | Colonne **Livraison (ARC)** : tape `2` | « 2027-S02 » (l'année est trouvée seule) ; état **ARC reçu** ; dans SÉRIES, tout à droite, « ▸ ARC reçu S02 » dans le suivi de la commande |
| C5 | Ligne suivante, colonne **Fournisseur** : choisis un fournisseur qui n'a qu'une famille ; chantier `901`, besoin `50` | la famille se remplit seule ; « 901 NOM » ; « 2026-S50 » |
| C6 | Sur une commande reçue : **décoche Reçu** (un clic sur cette seule case) | la date « Reçue le » s'efface, l'état revient. Si la date ne s'efface pas, dis-le-moi |
| C7 | Menu **Vérifier l'atelier** | un résumé des commandes. Si une ligne dit qu'une liste « n'affiche pas la même liste que le calcul » ou « affiche une erreur » : copie-la-moi |

Une commande d'essai se supprime en vidant ses cases (sélectionne la ligne, touche Suppr).

## Bloc D — groupe B (40 minutes) — peut sauter demain, à faire avant la production du serveur

« À commander » (le petit matériel) et le point du vendredi. Compte de **poseur** d'essai, appli « Loué ESSAI », « À propos » = **10.10**.
**Avec le serveur v11.11 (livraison suivante, `docs/essais-1-10.md`)** : coche d'abord la case « À commander (petit matériel) » de l'onglet *Réglages* du Sheet « ChantierPro TEST », sinon la tuile reste cachée.
Si la tuile « À commander » n'apparaît pas, ou si le Sheet « ChantierPro TEST » n'a pas d'onglet *Demandes* : dis-le-moi, je lance l'installation.

| N° | Tu fais | Tu dois voir |
|---|---|---|
| D1 | Sheet « ChantierPro TEST », onglet *Articles* : écris quatre articles sous le titre (`Vis 4×40`, `Embout de vissage`, `Cartouches silicone blanc`, `Éclisse alu`) | — |
| D2 | Téléphone : accueil → **À commander** | « À commander » est déjà choisi |
| D3 | Tape `vi` dans « Quoi ? », puis `ecl` | « Vis 4×40 » et « Embout de vissage » sont proposés ; puis « Éclisse alu » (sans accent tapé) |
| D4 | Touche « Vis 4×40 », écris `2 boîtes`, **Demander** | « ⏳ Demande notée », puis « ✓ Elle part dans le récapitulatif d'aujourd'hui (vers 15 h 45) » ; un gros bouton vert **Vis 4×40 — 2 boîtes** en haut |
| D5 | Touche ce bouton, change en `3 boîtes`, **Demander** ; fais trois autres demandes | les boutons s'ajoutent, **5 au plus** |
| D6 | **Outil en panne** : « Visseuse à choc », **Demander** | le second champ s'appelle « Précision (facultative) » |
| D7 | **Avec des gants, le clavier ouvert** | le champ remonte-t-il ? Vois-tu les propositions et **Demander** au-dessus du clavier ? Dis-moi ce qui gêne |
| D8 | **Mode avion** : rouvre « À commander », touche un bouton, **Demander** ; remets le réseau | « ⏳ En attente… » ; puis elle part seule ; dans l'onglet *Demandes*, **une seule** ligne pour elle |
| D9 | Commence une demande, **ferme l'appli sans toucher Demander**, rouvre | « Brouillon retrouvé » → **Restaurer** |
| D10 | *(peut sauter)* Un second compte sur le même téléphone | il n'a **pas** les boutons du premier |
| D11 | Dans un chantier, **Signaler** | la phrase « Vis, consommables, outil en panne ? Utilise À commander » est en bas |
| D12 | Au PC, onglet *Demandes* : coche « Commandé » sur une ligne ; rouvre « À commander » au téléphone | « ✓ Commandé ». Décoche |
| D13 | Éditeur Apps Script **de la copie TEST** : fonction **`essaiPointDuVendredi`** → ▶ | le journal commence par `✅ Essai du point du vendredi (TEST) : mail envoyé à … seulement` |
| D14 | Lis le mail « [ESSAI] Point du vendredi … » dans Outlook **et** sur ton téléphone | les trois parties sont là et se lisent |

## Ce que seul Google peut dire (regarde-le pendant la séance)

- **Vitesse** : le temps entre une frappe dans PRÉVISION ATELIER et le gris, puis le noir. Ma mesure sur le faux Google donne environ 120 allers-retours avec Google pour une frappe quand 10 semaines sont créées (144 avant allègement), soit une douzaine de secondes **estimées** jusqu'au noir ; l'initiale grise, elle, doit être immédiate. Sur TEST, il y a moins de semaines : ce sera plus court.
- **La file des saisies** (« propriétés du document ») : si une initiale reste grise sans message, dis-le-moi.
- **Les cases à cocher** posées par le programme (SÉRIES, À COMMANDER, PRÉVU-RÉALISÉ) : se cochent-elles ? Une case affiche-t-elle « FALSE » en texte ?
- **Comparer prévu / réalisé** : la fenêtre de question, l'ouverture de l'onglet, le temps du recalcul après « Appliquer » (il doit rester sous 30 secondes).
- **Le tri** de « Ranger les commandes » : les couleurs et les cases suivent-elles leur ligne ?
- **Les traits** remis après la poignée, et le fond jaune du délai à l'impression.

## À la fin

1. Dans le projet de publication de TEST : lance **`arreterPublication`**.
2. Écris-moi « essais faits », avec tes remarques. **Je retire les déclencheurs de TEST.**
3. Si F, G, H et S1 sont bons : la suite est `docs/production-atelier.md` (l'ordre exact, les empreintes, le collage des vraies données).

# Feuille d'essais — Planning Loué 1.13 (serveur v11.12 et appli 10.12 inchangés)

> Pour Franck. Tout se fait sur **TEST**. Rien en production. Seulement **ce qui change** depuis la 1.12.
> **Seul le planning change** : pas d'envoi du serveur, pas de publication de la copie d'essai de l'appli (elle reste en 10.12).
> **Rien de tout cela n'a encore tourné chez Google** : c'est ta séance qui le dira. Si un geste ne donne pas ce qui est écrit, arrête-toi et envoie-moi une capture.

| Bloc | Quoi | Durée | Si le temps manque |
|---|---|---|---|
| 1 | Installation (**la publication d'abord**) | 5 min | à faire |
| X | « ⏳ chantier — désignation » dans les semaines, avant le numéro | 15 min | X1 à X5 à faire ; X6 et X7 peuvent sauter |
| Y | Les alertes de COMMANDES dans « État » et dans le point du lundi | 10 min | Y1, Y2 et Y4 à faire |

## Les empreintes à contrôler

| Quoi | Version | Empreinte |
|---|---|---|
| `A-COLLER-PLANNING/2-Programme-de-publication.gs` (**à coller en premier**) | Planning Loué 1.13 | `52b5e27e0e` |
| `A-COLLER-PLANNING/1-Programme-du-planning.gs` | Planning Loué 1.13 | `c75a2a75ea` |
| Serveur de TEST (avec porte), inchangé | v11.12 | `f8aa0353e6` |
| Pages de l'appli, inchangées | 10.12 | `9c38524b3e` |

## Bloc 1 — installation (5 minutes)

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| 1.1 | Dis-moi « je commence » : je pose les déclencheurs de TEST | ma réponse |
| 1.2 | **Projet de publication de TEST** : colle `2-Programme-de-publication.gs`, Ctrl+S, puis lance **`installerPublication`** (si tu avais lancé `arreterPublication` : il remet les minuteries ; sinon **`verifierPublication`** suffit) | « Version signée… Planning Loué 1.13 » |
| 1.3 | **Planning de TEST** : colle `1-Programme-du-planning.gs`, Ctrl+S, F5 | « À propos » : Planning Loué 1.13 |
| 1.4 | Menu **Vérifier l'atelier** | pas d'erreur |

## Bloc X — « ⏳ » dans les semaines, avant le numéro (15 minutes)

Prends une semaine **déjà créée** (S51 ou S52) et une semaine **pas encore créée**.

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| X1 | PRÉVISION ATELIER, ligne « ➕ » : un chantier, le type **Plinthes**, la désignation **Bât. A**, puis **ok** dans N° | une ligne « ⏳a3f9 » (4 caractères au hasard) |
| X2 | Sur cette ligne, tape une initiale dans un jour de la **semaine déjà créée** | dans la grille : comme avant (gris puis noir, la charge compte). **Dans l'onglet de la semaine**, case de ce gars ce jour-là : « **Préparation** » et dessous « **⏳a3f9 LE CHANTIER — Bât. A** » |
| X3 | Dans **cette même case de l'onglet de la semaine**, ajoute à la main une ligne **hui 901** (Alt+Entrée pour aller à la ligne) | la ligne « ⏳… » reste **telle quelle** ; « Huisseries » et « 901 … » sont rangés dessous comme d'habitude |
| X4 | Dans la grille, **efface** l'initiale de X2 | dans la semaine, « ⏳… » et son titre « Préparation » partent ; « Huisseries / 901 … » reste |
| X5 | Remets l'initiale. Puis appli « Loué ESSAI », page **Séries d'atelier**, bouton **Numéroter les séries tapées dans le planning** ; attends son « ✅ ». Puis, dans le planning, tape et efface une lettre dans une case vide de la grille (ou menu **Vérifier l'atelier**) | la grille porte le numéro (B00xx). Dans l'onglet de la semaine : « Préparation » et dessous « **B00xx Pl. …** » ; **plus de « ⏳ »** ; rien d'autre n'a bougé dans la case. Le message de « Vérifier l'atelier » dit « … le numéro arrivé remplace « ⏳ » dans les semaines » |
| X6 | *(peut sauter)* Une autre série « ➕ » : une initiale dans la semaine créée, une dans la semaine pas créée. Puis **efface son « ⏳ »** dans la colonne N° | « Série annulée … Ses jours placés à venir (2) sont retirés. » ; dans l'onglet de la semaine, sa ligne « ⏳ » et son titre sont partis |
| X7 | *(peut sauter)* Une série « ⏳ » placée dans la **dernière semaine créée** ; menu **Créer la semaine suivante** | la nouvelle semaine ne recopie **ni** la ligne « ⏳ » **ni** son titre |

## Bloc Y — les alertes de COMMANDES (10 minutes)

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| Y1 | COMMANDES : une ligne avec « Commandée le » il y a **plus d'une semaine**, sans ARC. Menu **Vérifier l'atelier** | sa case « État » montre « **commandée — ⚠ ARC manquant** » |
| Y2 | Clique sur cette case « État » et regarde la **barre de formule** (en haut) | elle ne montre que « **commandée** » : c'est voulu (l'alerte est affichée, pas écrite ; les listes et les autres programmes lisent toujours « commandée »). **Si la case montre seulement « commandée », sans l'alerte, ou une erreur : envoie-moi une capture** (c'est le point que je n'ai pas pu essayer chez Google) |
| Y3 | Une ligne avec une livraison (ARC) **après** la semaine du besoin de sa série | « **ARC reçu — ⚠ livraison après le besoin** » |
| Y4 | Tape une date dans « ARC le » de la ligne Y1, puis **Vérifier l'atelier** | « ⚠ ARC manquant » disparaît (« ARC reçu ») |
| Y5 | Menu **Point atelier : aperçu** | une rubrique « **LIVRAISONS APRÈS LE BESOIN** » liste la ligne Y3 (« livraison Sxx, besoin Syy ») ; les retards et les ARC manquants restent dans leurs rubriques |

## Fin de séance

- Dis-moi « essais faits » : je retire les déclencheurs de TEST.
- Lance `arreterPublication` dans le projet de publication de TEST.

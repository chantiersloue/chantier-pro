# Planning 1.31 — recollage, essais et retour arrière

> Pour Franck, 18/12/2026. Compte 15 à 20 minutes.
> La 1.31 contient la 1.30.
> **Depuis la 1.32** (`docs/essais-1-32.md`) : une liste « SUITES À DONNER » peut apparaître en haut de À COMMANDER, au-dessus de PORTES, quand tu notes faite une série de gaines techniques.
> Ce document est public : aucun vrai nom ici.

## Ce qui change

**1. « Rien à commander » sur une série qui a une saisie libre**

- La série reçoit « sans » dans SÉRIES, **et sa saisie libre est annulée** : « Annulée » est cochée sur sa ligne de COMMANDES. Un message le dit, avec le numéro de la ligne. Rien n'est supprimé.
- **Décoché le jour même** (la case « Rien à commander » de la ligne grisée de la série) : « sans » est retiré et « Annulée » est décochée. Les deux reviennent comme avant.
- Effacer « sans » dans SÉRIES le jour même fait la même chose.
- Si la ligne de COMMANDES a été changée entre-temps, ou si c'est un autre jour : elle reste annulée, et un message dit où la décocher.
- Une saisie libre qui porte **plusieurs séries** (« b12 b13 ») n'est pas annulée : la commande de l'autre série serait perdue. Un message le dit.

**2. Trois rangements, aux moments calmes** (la nuit et le menu « Vérifier l'atelier » ; jamais pendant une frappe)

| Onglet | De haut en bas |
|---|---|
| **À COMMANDER** (PORTES et VITRAGES) | les saisies libres (violet), puis les séries faites (vert), placées (bleu), pas placées (noir). Dans chaque groupe, l'ordre d'avant. |
| **COMMANDES** | 1. les commandes **passées, pas encore reçues** (« commandée », « ARC reçu », reçue en partie), de la plus ancienne « Commandée le » à la plus récente ; 2. les commandes **à commander** ; 3. les **reçues**, la plus récente en haut ; 4. les **annulées**. |
| **SÉRIES** | les séries pas encore faites, dans leur ordre ; puis les **faites**, la plus récente en haut. |

Pour SÉRIES :

- Une nouvelle colonne tout à droite, **AH « Ordre (ne pas modifier) »**. Le programme y écrit le rang de chaque ligne, puis demande à Google de trier. N'y touche pas.
- Les lignes sont déplacées **entières** (cases cochées, « sans », remarques, colonnes de droite). Aucune n'est supprimée.
- Dans la journée, rien ne bouge : une série notée « faite » descend la nuit, ou à « Vérifier l'atelier ».
- Une série annulée reste à sa place.
- Une nouvelle série (venue de l'appli ou de la ligne « ➕ ») arrive tout en bas, sous les faites. Elle remonte au rangement suivant.
- Tant qu'une série « ⏳ » attend son numéro, SÉRIES n'est pas rangé : « Vérifier l'atelier » le dit, et le rangement se fait au passage suivant.
- Aucune nouvelle version du serveur de l'appli : il retrouve une série par sa référence, pas par sa ligne.

**Le risque que tu as accepté** : si l'appli ou quelqu'un écrit dans SÉRIES à la seconde même du tri, une case peut tomber sur une autre série. Pour le réduire, le programme relit SÉRIES juste avant de trier (une case a changé : il ne trie pas, il attend le passage suivant) et vérifie l'ordre juste après. **Lance « Vérifier l'atelier » quand personne ne tape dans SÉRIES.** Si l'appli dit « Le registre a bougé », elle réessaie toute seule.

## A. Recoller

1. Dans le planning : *Fichier → Historique des versions → Nommer la version actuelle* : « avant 1.31 ». **Ne saute pas cette étape** : c'est elle qui permet de retrouver l'ordre d'avant de SÉRIES.
2. Projet **publication** : efface tout, colle `A-COLLER-PLANNING\2-Programme-de-publication.gs`, empreinte `3faaefad19`, Ctrl+S.
3. Projet du **planning**, tout de suite après : `1-Programme-du-planning.gs`, empreinte `21c52ad568`, Ctrl+S.
4. F5 sur le planning. Menu *À propos* : **Planning Loué 1.31**.
5. Lance `verifierPublication`, puis le menu **Vérifier l'atelier**, **avant toute autre frappe** et quand personne ne tape dans SÉRIES. C'est lui qui pose la colonne AH et qui fait les trois rangements.

Son message doit contenir : « colonne AH « Ordre (ne pas modifier) » ajoutée », « Onglet SÉRIES : N ligne(s) rangée(s) » et « N ligne(s) rangée(s) (les commandes passées en haut, puis celles à commander, les reçues, les annulées) ».

**Recolle bien les deux programmes** : la nuit, c'est la publication qui range.

## B. Les essais, juste après

| | Tu fais | Tu dois voir |
|---|---|---|
| 1 | Ouvre **SÉRIES** | Les séries faites sont en bas, la dernière faite (B0004, si aucune autre n'a été faite depuis) juste sous la dernière série pas faite. Les séries faites depuis plus de 7 jours sont toujours masquées. |
| 2 | Choisis **deux séries faites et deux séries en cours** que tu connais bien | Leur ligne est entière et juste : chantier, type, semaine, « Faite le », cases de commande (cochée, vide ou « sans »), remarque. **C'est l'essai le plus important.** |
| 3 | Va tout à droite de SÉRIES | Colonne **AH « Ordre (ne pas modifier) »** : 1, 2, 3… de haut en bas. |
| 4 | Ouvre **SÉRIES FAITES** et **PRÉVISION ATELIER** | Rien n'a changé : les mêmes séries, les mêmes jours placés. |
| 5 | Ouvre **COMMANDES** | En haut, les commandes passées pas encore reçues, la plus ancienne en premier ; puis celles à commander ; puis les reçues ; les annulées tout en bas. Prends deux commandes que tu connais : leur ligne est entière. |
| 6 | Ouvre **À COMMANDER** | Dans PORTES et dans VITRAGES : le violet en haut, puis le vert, le bleu, le noir. |
| 7 | Sur la ligne « ➕ » : Famille **Portes**, Série(s) = **le numéro d'une série noire de PORTES**, Résumé **essai 1.31**, puis **ok** | Pas de nouvelle ligne : la série dit « saisie libre : COMMANDES, ligne … » dans sa remarque. |
| 8 | Coche **« Rien à commander »** sur cette série | Elle se grise. Un message dit : « sa saisie libre est annulée aussi (COMMANDES, ligne …) ». Dans COMMANDES, « Annulée » est cochée sur la ligne « essai 1.31 », et sur elle seule. Dans SÉRIES, la case de la série dit « sans ». |
| 9 | Décoche aussitôt **« Rien à commander »** sur la ligne grisée | Un message dit : « sa saisie libre est de nouveau à commander ». Dans COMMANDES, « Annulée » est décochée ; dans SÉRIES, « sans » est retiré. |
| 10 | Ménage : dans COMMANDES, coche **« Annulée »** sur la ligne « essai 1.31 » | La série redevient une ligne noire ordinaire au calcul suivant. |
| 11 | Dans l'appli, ouvre **Séries d'atelier** | La même liste qu'avant. |

**Si une ligne de SÉRIES ou de COMMANDES n'est pas entière, si une case est sur une autre série, ou si une autre commande que « essai 1.31 » est annulée : arrête-toi, ne tape plus rien, et dis-le-moi.** Je ne peux pas essayer le tri sans le vrai Google.

Le lendemain matin : regarde SÉRIES et COMMANDES une fois (le rangement de la nuit a tourné), et refais l'essai 2.

## C. Retour arrière vers la 1.30

Pas de menu à lancer.

1. Recolle la **publication 1.30** (empreinte `4758ecd26d`) : ouvre [ce fichier](https://github.com/chantiersloue/chantier-pro/blob/b663cc83cbe9ab350e4502a1d6d9b1880219998d/A-COLLER-PLANNING/2-Programme-de-publication.gs), bouton *Copy raw file* (les deux petits carrés, en haut à droite du texte), colle, Ctrl+S.
2. Recolle le **planning 1.30** (empreinte `ea4c42c92b`) : [ce fichier](https://github.com/chantiersloue/chantier-pro/blob/b663cc83cbe9ab350e4502a1d6d9b1880219998d/A-COLLER-PLANNING/1-Programme-du-planning.gs), même geste.
3. F5, *À propos* = **Planning Loué 1.30**, puis « Vérifier l'atelier ».

Ce que tu retrouves : plus aucun tri de SÉRIES ; COMMANDES et À COMMANDER sont rangés comme en 1.30 dès la nuit suivante (ou à « Vérifier l'atelier »).

Ce qui ne revient pas tout seul, et qui ne gêne pas :

- **SÉRIES garde l'ordre du dernier rangement** et sa colonne AH. La 1.30 ne s'en sert pas et n'y touche pas. Tu peux laisser la colonne AH ; ne la supprime que si tu ne reviens pas à la 1.31.
- Pour retrouver l'ordre d'avant de SÉRIES : *Fichier → Historique des versions*, version « avant 1.31 ». **Attention : restaurer une version remet TOUT le planning à cette date** (les frappes faites depuis sont perdues). Ne le fais que juste après le recollage, ou demande-moi.
- Une saisie libre annulée par « Rien à commander » reste annulée. Sa ligne de COMMANDES garde une petite marque technique (« sans:… ») dans une colonne de droite : sans effet.

Plus loin en arrière (1.29, 1.28, 1.26) : reviens d'abord à la 1.30, puis suis `docs/essais-1-30.md`.

## À savoir

- **Dans la journée, une ligne ne change jamais de place**, dans aucun des trois onglets. Une ligne nouvelle se met en bas, et monte à sa place la nuit ou à « Vérifier l'atelier ».
- **Menu « Ranger les commandes »** : il range COMMANDES tout de suite, avec le nouvel ordre. Il ne range pas SÉRIES.
- **Ne trie pas SÉRIES ni COMMANDES à la main** (menu Données de Google) : laisse faire le programme.
- **Le point du lundi** cite les numéros de ligne de COMMANDES : ils suivent le nouvel ordre.
- **Revenir sur un « Rien à commander » quand la ligne grisée n'est plus là** (après « Vérifier l'atelier » ou la nuit) : efface « sans » dans SÉRIES. Le jour même, la saisie libre revient toute seule, et un message le dit. Un autre jour, elle reste annulée : décoche « Annulée » sur sa ligne de COMMANDES (menu **Afficher toutes les commandes** si elle est masquée).
- **Une saisie libre dont « Série(s) » porte autre chose que le numéro de la série** (un ancien numéro, un numéro mal tapé) n'est pas annulée par « Rien à commander » : un message le dit.
- **Cocher une case de commande dans SÉRIES pendant « Vérifier l'atelier »** : la commande est créée pour la bonne série, même si sa ligne vient de changer de place.
- **Une série rouverte** (« Faite le » effacé) reste où elle est : seules les séries faites sont déplacées.
- **Une série faite sans date** dans « Faite le » se met tout en bas ; le calcul écrit la date, et elle prend sa place au rangement suivant.
- **Si « Vérifier l'atelier » dit « la colonne AH contient déjà autre chose »** : tu avais écrit dans cette colonne. Le programme n'y touche pas et ne range pas SÉRIES. Déplace ce contenu plus à droite, puis relance.
- **Un filtre posé sur SÉRIES** (menu Données) empêche le rangement : « Vérifier l'atelier » le dit. Retire-le.
- **Une série « ⏳ » qui n'a jamais son numéro** (le serveur la refuse : sa case N° est orange) bloque le rangement de SÉRIES : corrige sa ligne ou annule-la.
- **Si « Vérifier l'atelier » dit « SÉRIES a bougé pendant le rangement »** : quelqu'un ou l'appli écrivait à ce moment-là. Rien n'a été déplacé ; relance-le, ou attends la nuit.
- **Si « Vérifier l'atelier » dit « ⚠ après le rangement, SÉRIES n'est pas dans l'ordre attendu »** : ne tape plus rien et dis-le-moi.

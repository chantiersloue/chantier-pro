# Planning 1.30 — recollage, essais et retour arrière

> Pour Franck, 18/12/2026. Compte 10 à 15 minutes si tu es déjà en 1.29 ou en 1.28.
> La 1.30 contient la 1.29 et la 1.28.
> **Depuis la 1.31** (`docs/essais-1-31.md`) : aux moments calmes, les saisies libres sont **en haut** de PORTES et de VITRAGES, avant les séries ; et « Rien à commander » sur une série annule aussi sa saisie libre.
> Ce document est public : aucun vrai nom ici.

## Ce qui change

**1. Les couleurs des lignes, dans PORTES et VITRAGES À COMMANDER** (texte foncé sur fond pâle) :

| Couleur | Ce que ça veut dire |
|---|---|
| **Vert** | la série est **faite** : il ne manque que la commande |
| **Bleu** | la série est **placée** dans la grille, pas encore faite |
| **Noir**, sans fond | la série n'est **pas placée** |
| **Violet** | une **saisie libre** |
| Gris | la ligne est traitée (« ✓ … ») ; elle part la nuit ou à « Vérifier l'atelier » |

- Plus de rouge ni d'orange dans ces deux listes. La légende est dans leur titre.
- Une série placée **et** faite est verte.
- Dans AUTRES À COMMANDER, le rouge reste : il dit qu'il y a une alerte.

**2. Les saisies libres rangées dans leur famille**

- Une saisie libre (une ligne de COMMANDES sans « Commandée le ») de famille **Portes** est dans PORTES À COMMANDER ; de famille **Vitrage**, dans VITRAGES À COMMANDER. Elle est **en violet**, après les séries.
- AUTRES À COMMANDER ne garde que les autres familles (quincaillerie, panneaux, bois…).
- Ce que sa ligne montre, sous les colonnes des séries :
  - **N°** : ce que tu as mis dans « Série(s) » (un ancien numéro, un numéro B, ou rien) ;
  - **Chantier — désignation** : le chantier, puis le résumé ;
  - **Remarque** : le besoin d'abord (« besoin S50 »), puis ta remarque ;
  - **K « Ligne »**, loin à droite : le numéro de sa ligne dans COMMANDES. Le programme en a besoin, n'y touche pas.
  - Le fournisseur, l'alerte et le bon se lisent dans COMMANDES.
- **« Commandée »** sur une saisie libre : comme avant, sa ligne de COMMANDES est datée d'aujourd'hui.
- **« Rien à commander »** sur une saisie libre : **« Annulée » est cochée dans COMMANDES**. Rien n'est supprimé.
- **Pas de doublon** : une saisie libre qui porte le numéro d'une série de la liste (« b4 ») n'a pas de ligne à elle. La ligne de la série le dit dans sa remarque : « saisie libre : COMMANDES, ligne 12 ». Coche « Commandée » sur la série : c'est la saisie libre qui est datée, aucune ligne n'est créée.
- **La ligne « ➕ »** ne change pas : une seule, tout en bas, avec la famille à choisir. Après « ok », la saisie va toute seule dans la liste de sa famille.

## A. Recoller

**Tu es encore en 1.26 ?** Fais d'abord le point 1 de `docs/essais-1-28.md` (vider la ligne « ➕ » de PRÉVISION ATELIER), puis suis cette page : « Vérifier l'atelier » mettra aussi les listes l'une sous l'autre.

1. Dans le planning : *Fichier → Historique des versions → Nommer la version actuelle* : « avant 1.30 ».
2. Projet **publication** : efface tout, colle `A-COLLER-PLANNING\2-Programme-de-publication.gs`, empreinte `4758ecd26d`, Ctrl+S.
3. Projet du **planning**, tout de suite après : `1-Programme-du-planning.gs`, empreinte `ea4c42c92b`, Ctrl+S.
4. F5 sur le planning. Menu *À propos* : **Planning Loué 1.30**.
5. Lance `verifierPublication`, puis le menu **Vérifier l'atelier**, **avant toute autre frappe** : c'est lui qui range les saisies libres et qui écrit les nouveaux titres.

**Recolle bien les deux programmes.** Avec un seul, les saisies libres changent de liste toutes les dix minutes (sans rien abîmer dans COMMANDES).

## B. Les essais, juste après

| | Tu fais | Tu dois voir |
|---|---|---|
| 1 | Ouvre **À COMMANDER** | Le titre de PORTES et celui de VITRAGES finissent par « (vert : série faite ; bleu : placée, pas encore faite ; noir : pas placée ; violet : saisie libre) ». |
| 2 | Regarde les lignes de PORTES | Les séries faites (B0004, B0001…) sur **fond vert pâle**, avec « faite le … ». Les séries placées en **bleu**. Les autres en noir. Aucune ligne rouge ni orange. |
| 3 | Regarde le bas de PORTES et de VITRAGES | Tes saisies libres Portes et Vitrage, en **violet**, avec leur numéro, « chantier — résumé » et « besoin S.. » au début de la remarque. AUTRES À COMMANDER ne montre plus que les autres familles. |
| 4 | Si une saisie libre porte le numéro d'une série de la liste (« b4 ») | Elle n'a pas de ligne à elle. La ligne de la série dit « saisie libre : COMMANDES, ligne … » dans sa remarque. |
| 5 | Sur la ligne « ➕ » : Famille **Portes**, Résumé **essai 1.30**, puis **ok** | La saisie apparaît en bas de **PORTES**, en violet. Elle n'est pas dans AUTRES. |
| 6 | Coche **« Commandée »** sur cette ligne violette | Elle se grise : « ✓ commandée ». Dans COMMANDES, sa ligne est datée d'aujourd'hui. |
| 7 | Décoche aussitôt **« Commandée »** sur la ligne grisée | La date est retirée dans COMMANDES, la ligne redevient violette. |
| 8 | Coche **« Rien à commander »** sur cette ligne | Elle se grise : « ✓ annulée ». Dans COMMANDES, « Annulée » est cochée sur sa ligne. C'est aussi ce qui fait le ménage de l'essai. |
| 9 | La ligne « ➕ », si tu y avais une saisie avant de recoller | Elle est toujours là, entière. |

**Si une saisie arrive sur une autre ligne, ou si une autre commande que celle de la ligne est datée ou annulée : arrête-toi et dis-le-moi.** Je ne peux pas l'essayer sans le vrai Google.

## C. Retour arrière

Dans les trois cas : rien n'est perdu dans COMMANDES ni dans SÉRIES. Les commandes datées ou annulées en 1.30 le restent.

### Vers la 1.29 (tu étais en 1.29)

Les listes ont la même disposition : pas de menu à lancer.

1. Recolle la **publication 1.29** (empreinte `488ab464ba`) : ouvre [ce fichier](https://github.com/chantiersloue/chantier-pro/blob/776a7afa3d3888039aa2b8964c727fb7d6243ed7/A-COLLER-PLANNING/2-Programme-de-publication.gs), bouton *Copy raw file* (les deux petits carrés, en haut à droite du texte), colle, Ctrl+S.
2. Recolle le **planning 1.29** (empreinte `bf950968d8`) : [ce fichier](https://github.com/chantiersloue/chantier-pro/blob/776a7afa3d3888039aa2b8964c727fb7d6243ed7/A-COLLER-PLANNING/1-Programme-du-planning.gs), même geste.
3. F5, *À propos* = **Planning Loué 1.29**, puis « Vérifier l'atelier ».

Ce que tu retrouves : les saisies libres Portes et Vitrage retournent dans AUTRES À COMMANDER ; le rouge et l'orange reviennent ; les anciens titres aussi.

### Vers la 1.28 (tu étais en 1.28)

Même geste, sans menu.

1. Recolle la **publication 1.28** (empreinte `8e857524ff`) : [ce fichier](https://github.com/chantiersloue/chantier-pro/blob/e296236281a741a5aebc221a2330aeb673032481/A-COLLER-PLANNING/2-Programme-de-publication.gs).
2. Recolle le **planning 1.28** (empreinte `edb4ac4a43`) : [ce fichier](https://github.com/chantiersloue/chantier-pro/blob/e296236281a741a5aebc221a2330aeb673032481/A-COLLER-PLANNING/1-Programme-du-planning.gs).
3. F5, *À propos* = **Planning Loué 1.28**, puis « Vérifier l'atelier ».

Ce que tu retrouves : comme pour la 1.29, et les séries faites quittent la liste. Ce qui ne revient pas tout seul : le titre de PORTES et celui de VITRAGES gardent la légende des couleurs (sans effet ; tu peux retaper le titre).

### Vers la 1.26 (tu étais en 1.26)

Suis la partie C de `docs/essais-1-28.md` : **le menu « Remettre À COMMANDER comme avant » d'abord, la 1.26 ensuite.** Le menu rend les saisies libres à la liste « BONS PRÊTS, PAS PARTIS ».

## À savoir

- **Dans la journée, une ligne ne change jamais de place.** Une série qui arrive se met donc en bas, sous les saisies libres. La nuit et à « Vérifier l'atelier », la liste est refaite : les séries d'abord, puis les saisies libres, la plus pressée en premier.
- Une série change de couleur dès le calcul suivant (placée : bleu ; faite : vert).
- **Annuler par erreur** : dans COMMANDES, décoche « Annulée » sur la ligne. Si elle est masquée : menu **Afficher toutes les commandes**.
- **« Rien à commander » sur une série qui a déjà une saisie libre** : la série reçoit « sans », et la saisie libre apparaît alors en violet (un message le dit). Si elle ne sert plus, coche « Rien à commander » sur sa ligne violette.
- **Deux saisies libres pour la même série** : « Commandée » sur la série ne date rien et le dit. Tape « a » dans « Commandée le » sur la bonne ligne de COMMANDES.
- **Décocher « Commandée » sur une série dont la saisie libre a été datée** : la date est retirée le jour même, si tu n'as rien complété (n° de commande, ARC…). Sinon la commande reste, et un message le dit.
- Une saisie libre sans rien dans « Série(s) » a sa case « N° » vide : c'est normal.
- **L'alerte d'une saisie libre Portes ou Vitrage** (« à envoyer »…) ne se voit plus dans À COMMANDER : elle reste dans COMMANDES et dans le point du lundi. Dis-moi si tu veux la revoir ici.
- **Deux saisies libres qui se ressemblent** (même chantier, même résumé, deux fournisseurs) ont deux lignes violettes pareilles. Pour ne pas te tromper, date-les dans COMMANDES, ou mets le fournisseur dans la remarque.
- Une ligne grisée « ✓ rangée ailleurs dans cet onglet » : la commande est toujours à commander, mais dans une autre liste (sa famille a changé) ou sur la ligne de sa série.

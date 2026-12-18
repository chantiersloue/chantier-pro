# Planning 1.29 — recollage, essais et retour arrière

> Pour Franck, 18/12/2026. Compte 10 à 15 minutes si tu es déjà en 1.28.
> La 1.29 contient la 1.28 et la 1.27.
> Ce document est public : aucun vrai nom ici.

## Ce qui change

Une série **faite** reste dans **À COMMANDER** (portes ou vitrage) tant que sa commande n'est pas partie.

- Elle y est **en orange**, avec **« faite le JJ/MM »** au début de la remarque.
- Elle y reste même masquée dans SÉRIES (7 jours) et sortie de PRÉVISION ATELIER (15 jours).
- Elle en sort quand tu coches **« Commandée »** ou **« Rien à commander »**, ou quand une commande partie porte son numéro.
- Dans SÉRIES, sa case « Portes commandées » / « Vitrage commandé » se coche quand la commande part, comme pour une série en cours.
- Une série qui porte **« sans »** ne revient pas. Une série annulée ou « à valider » n'y est jamais.

## A. Recoller

**Tu es encore en 1.26 ?** Fais d'abord le point 1 de `docs/essais-1-28.md` (vider la ligne « ➕ » de PRÉVISION ATELIER), puis suis cette page : « Vérifier l'atelier » mettra aussi les listes l'une sous l'autre.

1. Dans le planning : *Fichier → Historique des versions → Nommer la version actuelle* : « avant 1.29 ».
2. Projet **publication** : efface tout, colle `A-COLLER-PLANNING\2-Programme-de-publication.gs`, empreinte `@PUB@`, Ctrl+S.
3. Projet du **planning**, tout de suite après : `1-Programme-du-planning.gs`, empreinte `@PLA@`, Ctrl+S.
4. F5 sur le planning. Menu *À propos* : **Planning Loué 1.29**.
5. Lance `verifierPublication`, puis le menu **Vérifier l'atelier**.

## B. Les essais, juste après

| | Tu fais | Tu dois voir |
|---|---|---|
| 1 | Ouvre **À COMMANDER** | Dans PORTES : B0004, B0001 et B0002, **en orange**, avec « faite le … » dans la remarque. Le titre des portes dit « en orange : elle est faite ». |
| 2 | Regarde le reste de la liste | D'autres séries faites peuvent apparaître : toutes celles dont la case de SÉRIES n'est ni cochée ni « sans ». C'est voulu. |
| 3 | Sur B0001 (si rien à commander) : coche **« Rien à commander »** | La ligne se grise. Dans SÉRIES, sa case dit « sans ». |
| 4 | Sur B0004 : coche **« Commandée »** | La ligne se grise. Dans COMMANDES, une ligne « Portes, B0004 » datée d'aujourd'hui. Dans SÉRIES, « Portes commandées » est cochée sur B0004. |
| 5 | Décoche aussitôt **« Commandée »** sur la ligne grisée de B0004 | La ligne de COMMANDES se vide, B0004 revient en orange, sa case de SÉRIES est décochée. (Saute cet essai si tu as vraiment commandé.) |
| 6 | Relis le message de « Vérifier l'atelier » | S'il dit « la case « Portes commandées » était cochée, sans commande dans COMMANDES : elle est décochée » : voir ci-dessous. |
| 7 | La ligne « ➕ », si tu y avais une saisie | Elle est toujours là, entière. |

**Une case décochée par « Vérifier l'atelier » (essai 6)** : c'est une série faite dont la case était cochée alors qu'aucune commande ne porte son numéro dans COMMANDES. Elle est maintenant dans la liste. Si la commande est passée depuis longtemps : coche « Rien à commander ». Sinon : coche « Commandée » le jour où tu commandes.

## C. Retour arrière

### Vers la 1.28 (tu étais en 1.28)

Les listes ont la même disposition : pas de menu à lancer.

1. Recolle la **publication 1.28** (empreinte `8e857524ff`) : ouvre [ce fichier](https://github.com/chantiersloue/chantier-pro/blob/e296236281a741a5aebc221a2330aeb673032481/A-COLLER-PLANNING/2-Programme-de-publication.gs), bouton *Copy raw file* (les deux petits carrés, en haut à droite du texte), colle, Ctrl+S.
2. Recolle le **planning 1.28** (empreinte `edb4ac4a43`) : [ce fichier](https://github.com/chantiersloue/chantier-pro/blob/e296236281a741a5aebc221a2330aeb673032481/A-COLLER-PLANNING/1-Programme-du-planning.gs), même geste.
3. F5, *À propos* = **Planning Loué 1.28**, puis « Vérifier l'atelier ».

Ce que tu retrouves : les séries faites quittent À COMMANDER (grisées, puis retirées). Rien n'est perdu : les commandes créées restent dans COMMANDES, les « sans » et les cases cochées restent dans SÉRIES.

### Vers la 1.26 (tu étais en 1.26)

Suis la partie C de `docs/essais-1-28.md` : **le menu « Remettre À COMMANDER comme avant » d'abord, la 1.26 ensuite.**

## À savoir

- Dans la journée, une série qui devient faite reste sur sa ligne et passe en orange. Le tri se fait la nuit et par « Vérifier l'atelier ».
- Une série faite est en orange même si elle était en rouge (déjà placée) : l'orange passe devant.
- Pour sortir une série de la liste sans commande : « Rien à commander ». Pour la faire revenir : efface « sans » dans SÉRIES.

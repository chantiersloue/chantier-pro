# Planning 1.26 (dans la 1.27) — recollage, essais et retour arrière

> Pour Franck, 17/12/2026. Compte 20 à 30 minutes, à un moment calme : personne d'autre dans COMMANDES pendant les essais.
> **Remplacé par `docs/essais-1-28.md`** : dans la 1.28, À COMMANDER est en une seule colonne et le menu de retour a changé de nom.
> Le dossier contenait alors la **1.27**, qui comprend la 1.26 : les empreintes ci-dessous sont les siennes.
> Ce document est public : aucun vrai nom ici.

## A. Recoller

1. Termine ou vide la ligne « ➕ » de PRÉVISION ATELIER.
2. Dans le planning : *Fichier → Historique des versions → Nommer la version actuelle* : « avant 1.26 ». C'est ta sécurité.
3. Projet **publication** : efface tout, colle `A-COLLER-PLANNING\2-Programme-de-publication.gs`, empreinte `f2f5628525`, Ctrl+S.
4. Projet du **planning**, tout de suite après : `1-Programme-du-planning.gs`, empreinte `06a61e8e0d`, Ctrl+S.
5. F5 sur le planning. Menu *À propos* : **Planning Loué 1.27**.
6. Lance `verifierPublication`, puis le menu **Vérifier l'atelier**. Tu dois lire « ✅ Onglet À COMMANDER : « BONS PRÊTS, PAS PARTIS » a une ligne « ➕ »… ».
   - S'il dit que des cases sont déjà remplies (N, W ou X) : rien n'a été changé. Déplace ce que tu y avais écrit et relance.

**À regarder** : la ligne « ➕ » est sous les titres, tes bons prêts sont dessous, les deux listes de gauche et tes largeurs n'ont pas bougé.

## B. La photo de COMMANDES (avant les essais, après « Vérifier l'atelier »)

1. Clic droit sur l'onglet COMMANDES → **Dupliquer**. Renomme la copie **AVANT**.
2. Dans la **copie AVANT**, case **A1**, colle :

```
=IFERROR(JOIN(" ; ";FILTER(ROW(COMMANDES!A2:A);BYROW(COMMANDES!A2:U<>A2:U;LAMBDA(l;OR(l)))));"aucune")
```

Cette case donne les numéros des lignes de COMMANDES qui ont changé depuis la photo. Maintenant, elle doit dire **aucune**.

Ne lance **pas** « Vérifier l'atelier » avant l'étape D : il range COMMANDES, et toutes les lignes déplacées compteraient comme changées. Pour la même raison, fais B, C et D le même jour.

## C. Les essais, dans À COMMANDER

| | Tu fais | Tu dois voir |
|---|---|---|
| 1 | Résumé `ESSAI 1`, rien d'autre, puis `ok` sur le ➕ | Un message : il manque la Famille. Rien dans COMMANDES, ta saisie est restée. |
| 2 | Ajoute une Famille, puis `ok` | « ⏳ » ; la ligne se vide ; un message donne le numéro de ligne dans COMMANDES et rappelle le chantier. ESSAI 1 apparaît dans la liste. |
| 3 | Dès que la ligne est vide : famille, résumé `ESSAI 2`, besoin `3`, une remarque, `ok` | ESSAI 2 en bas de la liste, besoin **2027-S03**, ta remarque à droite. |
| 4 | Dans COMMANDES, regarde les deux lignes | « Commandée le » vide, état « à commander ». |
| 5 | Coche « Commandée » sur ESSAI 1 | La ligne se grise sans bouger. Dans COMMANDES, « Commandée le » = aujourd'hui. |
| 6 | Décoche-la | La date est retirée, la ligne n'est plus grise. |
| 7 | Coche ESSAI 2 et laisse-la cochée | Grisée, datée. |

## D. Annuler les essais et contrôler COMMANDES

1. Dans COMMANDES, coche **« Annulée »** sur ESSAI 1 et ESSAI 2.
2. Lis la case **A1** de l'onglet AVANT : elle doit donner **seulement les numéros des deux lignes d'essai**.
   - Un autre numéro : compare cette ligne dans les deux onglets. Si ce n'est ni toi ni un collègue qui l'a changée, envoie-moi ce que tu vois.
   - Elle dit encore « aucune » ou affiche une erreur : la formule ne marche pas chez toi. Dis-le-moi, et compare les lignes à l'œil.
3. Dernier essai : sur la ligne « ➕ », tape seulement un résumé, `ESSAI 3`, sans « ok ». Lance **Vérifier l'atelier**. ESSAI 3 doit être **toujours là**, et les lignes grisées parties. Efface ensuite ESSAI 3.
4. Supprime l'onglet **AVANT** (vérifie bien son nom avant de confirmer).

Les deux lignes d'essai restent dans COMMANDES, annulées : elles ne comptent plus nulle part.

## E. Retour arrière (vers la 1.25)

**L'ordre compte : le menu d'abord, la 1.25 ensuite.**

1. Vide la ligne « ➕ » de « BONS PRÊTS, PAS PARTIS » (sinon le menu refuse, pour ne pas perdre ta saisie).
2. Menu *Planning Loué* → **Remettre la liste des bons prêts en formule** → Oui. La liste redevient celle d'avant. Tes largeurs, les deux autres listes et COMMANDES ne changent pas.
3. **Ne lance pas « Vérifier l'atelier » à ce moment-là** : le programme en place remettrait la ligne « ➕ ».
4. Recolle la **publication 1.25** (empreinte `0c1aa26ac8`) : ouvre [ce fichier](https://github.com/chantiersloue/chantier-pro/blob/f2efed64d46263f802d247ec4f6ce1cb4b9bbc2d/A-COLLER-PLANNING/2-Programme-de-publication.gs), bouton *Copy raw file* (les deux petits carrés, en haut à droite du texte), colle, Ctrl+S.
5. Recolle le **planning 1.25** (empreinte `c3bd380297`) : [ce fichier](https://github.com/chantiersloue/chantier-pro/blob/f2efed64d46263f802d247ec4f6ce1cb4b9bbc2d/A-COLLER-PLANNING/1-Programme-du-planning.gs), même geste.
6. F5, *À propos* = **Planning Loué 1.25**, puis « Vérifier l'atelier ».

Les commandes créées entre-temps restent dans COMMANDES : ce sont des lignes comme les autres.

**Si tu as recollé la 1.25 sans passer par le menu** : la liste affiche une erreur. Rien n'est perdu dans COMMANDES. Remets la 1.27, lance « Vérifier l'atelier », puis reprends au point 1.

## À savoir

- La liste est une copie : tape le n°, l'ARC et les corrections dans COMMANDES.
- Si tu changes COMMANDES, la liste suit au calcul, une dizaine de secondes après. Si c'est un skill qui écrit dans COMMANDES, elle suit au prochain calcul.
- Si tu recommences à taper sur « ➕ » avant qu'elle se vide, rien n'est créé et un message te demande de vérifier la ligne : attends qu'elle soit vide.
- Si COMMANDES a changé juste avant que tu coches, rien n'est daté et un message te demande de recocher.

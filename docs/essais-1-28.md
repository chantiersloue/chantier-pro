# Planning 1.28 — recollage, essais et retour arrière

> Pour Franck, 17/12/2026. Compte 20 à 30 minutes, à un moment calme : personne d'autre dans le planning pendant les essais.
> **Le dossier contient maintenant la 1.30** (elle contient la 1.29 et la 1.28) : suis `docs/essais-1-30.md`. Cette page reste utile pour le passage depuis la 1.26 et pour le retour vers la 1.26.
> La 1.28 contient la 1.27.
> Ce document est public : aucun vrai nom ici.

## Ce qui change

- **À COMMANDER** : une seule colonne de listes, à partir de A. De haut en bas : PORTES, VITRAGES, AUTRES À COMMANDER, puis la ligne « ➕ » juste sous la dernière ligne.
- **COMMANDES** (1.27) : une commande reçue descend même sans N° BL ; la case vide est en orange pâle.
- **PRÉVISION ATELIER** (1.27) : les séries faites sont en bas de leur type.

| Colonne | PORTES et VITRAGES | AUTRES À COMMANDER |
|---|---|---|
| A | Commandée | Commandée (et le « ➕ ») |
| B | Rien à commander | Besoin |
| C | N° | Famille |
| D | Chantier — désignation | Chantier |
| E | Type ✎ | Résumé |
| F | Remarque | Remarque |
| G à K | vides | Fournisseur, Série(s), Alerte, Bon, Ligne |

## A. Recoller

1. Termine ou vide la ligne « ➕ » de PRÉVISION ATELIER. Celle de À COMMANDER peut rester remplie : elle suit.
2. Dans le planning : *Fichier → Historique des versions → Nommer la version actuelle* : « avant 1.28 ». C'est ta sécurité.
3. Projet **publication** : efface tout, colle `A-COLLER-PLANNING\2-Programme-de-publication.gs`, empreinte `8e857524ff`, Ctrl+S.
4. Projet du **planning**, tout de suite après : `1-Programme-du-planning.gs`, empreinte `edb4ac4a43`, Ctrl+S.
5. F5 sur le planning. Menu *À propos* : **Planning Loué 1.28**.
6. Lance `verifierPublication`, puis le menu **Vérifier l'atelier**. C'est lui qui met les listes l'une sous l'autre. Tu dois lire « ✅ Onglet À COMMANDER : les trois listes sont maintenant l'une sous l'autre… ».
   - S'il dit que des cases sont déjà remplies (en G, par exemple) : rien n'a été changé. Déplace ce que tu y avais écrit et relance.

**Recolle bien les deux programmes** : une publication restée en 1.26 abîmerait la nouvelle page à son passage.

**À regarder** : les trois titres l'un sous l'autre, tes commandes à passer sous « AUTRES À COMMANDER », la ligne « ➕ » à la fin. Tes largeurs n'ont pas bougé. Les colonnes G à K sont peut-être trop étroites pour leur nouveau contenu : règle-les une fois, elles resteront.

## B. Les essais, dans À COMMANDER

| | Tu fais | Tu dois voir |
|---|---|---|
| 1 | Sur « ➕ » : famille, résumé `ESSAI 1`, puis `ok` | « ⏳ », puis la ligne se vide. ESSAI 1 est juste au-dessus du « ➕ », qui est descendu d'une ligne. |
| 2 | Sur « ➕ » : une famille et le résumé `ESSAI 2`, **sans « ok »** | Rien ne se passe. Laisse-la comme ça. |
| 3 | Dans SÉRIES, choisis une série marquée `sans` pour les portes et efface ce `sans` (note son numéro) | Elle s'ajoute en bas de PORTES. Tout ce qui est dessous descend, et ESSAI 2 est **toujours entier sur la ligne « ➕ »**. |
| 4 | **L'essai important.** Commence à taper une remarque sur la ligne « ➕ », **sans valider**. Pendant ce temps, un collègue (ou toi, dans une autre fenêtre) efface un autre `sans` dans SÉRIES. Attends que la ligne descende, puis valide. | La remarque est sur la ligne « ➕ », pas sur une autre. |
| 5 | Coche « Commandée » sur ESSAI 1 | La ligne se grise sans bouger ; dans COMMANDES, « Commandée le » = aujourd'hui. |
| 6 | Dans À COMMANDER, coche « Rien à commander » sur les séries des essais 3 et 4 | Grisées. `sans` est revenu dans SÉRIES. |
| 7 | Lance **Vérifier l'atelier** | Les lignes grisées partent, tout remonte, ESSAI 2 est toujours là. |
| 8 | Dans COMMANDES : une commande reçue sans N° BL | Elle est avec les reçues, « N° BL » en orange pâle. |
| 9 | Dans PRÉVISION ATELIER | Les séries faites sont en bas de leur type. |

**Pour finir** : vide la ligne « ➕ » et coche « Annulée » sur ESSAI 1 dans COMMANDES.

Si l'essai 4 ne donne pas ça, dis-le-moi : c'est le seul point que je ne peux pas vérifier sans le vrai Google.

## C. Retour arrière (vers la 1.26)

**L'ordre compte : le menu d'abord, la 1.26 ensuite.**

1. Vide la ligne « ➕ » de À COMMANDER (sinon le menu refuse, pour ne pas perdre ta saisie).
2. Menu *Planning Loué* → **Remettre À COMMANDER comme avant (listes côte à côte)** → Oui. Les trois listes reviennent côte à côte, sans « ➕ » pour l'instant. Tes largeurs et COMMANDES ne changent pas.
3. **Ne lance pas « Vérifier l'atelier » à ce moment-là** : le programme en place remettrait les listes l'une sous l'autre.
4. Recolle la **publication 1.26** (empreinte `55809f518e`) : ouvre [ce fichier](https://github.com/chantiersloue/chantier-pro/blob/672018a2717f5488ec93ec9388eb47e3d28b7fda/A-COLLER-PLANNING/2-Programme-de-publication.gs), bouton *Copy raw file* (les deux petits carrés, en haut à droite du texte), colle, Ctrl+S.
5. Recolle le **planning 1.26** (empreinte `597961c47f`) : [ce fichier](https://github.com/chantiersloue/chantier-pro/blob/672018a2717f5488ec93ec9388eb47e3d28b7fda/A-COLLER-PLANNING/1-Programme-du-planning.gs), même geste.
6. F5, *À propos* = **Planning Loué 1.26**, puis « Vérifier l'atelier » : il remet la ligne « ➕ » et les cases « Commandée » des bons prêts, comme avant.

Les commandes créées entre-temps restent dans COMMANDES.

**Si tu as recollé la 1.26 sans passer par le menu** : la page À COMMANDER est abîmée, rien n'est perdu dans COMMANDES. Remets la 1.28, lance « Vérifier l'atelier » (il refait la page), puis reprends au point 1.

## À savoir

- Dans la journée, rien ne change de place à l'intérieur d'une liste : les nouvelles lignes vont en bas, les lignes traitées restent grisées. Le tri et le nettoyage se font la nuit et par « Vérifier l'atelier ».
- Si une liste s'allonge pile au moment où tu coches, le programme retrouve la bonne commande, ou ne fait rien et te demande de recommencer.
- Une série venue de l'appli attend que la ligne « ➕ » soit vide, ou ta prochaine saisie dans SÉRIES, COMMANDES ou À COMMANDER, pour apparaître ici.
- Tu peux écrire des notes sous la ligne « ➕ » : le programme n'y touche pas.
- Un titre ou une ligne supprimés par erreur : la page se refait toute seule au calcul suivant, avec ta saisie en cours.

# Planning 1.33 — recollage, essais et retour arrière

> Pour Franck, 21/12/2026. Compte 5 minutes.
> La 1.33 contient la 1.32.
> Ce document est public : aucun vrai nom ici.

## Ce qui change

**Une ligne sur deux sur fond gris très clair**, pour mieux suivre une ligne des yeux :

- dans **CDE REÇUES** ;
- dans **FOURNISSEURS** ;
- dans **COMMANDES**, sur les **commandes reçues** seulement (les lignes grisées).

C'est une règle de couleur de Google (« mise en forme conditionnelle »), une par onglet, qui colore les lignes d'après leur numéro (3, 5, 7…). Elle suit donc toute seule une liste qui s'allonge ou qui est retriée. **Rien n'est écrit dans les cases** : ni le contenu ni les largeurs ne changent.

Dans COMMANDES, les couleurs d'alerte passent avant : la case « N° BL » à remplir reste orange, une commande en retard reste en rouge, la colonne « Reçu » reste verte.

## A. Recoller

1. Projet **publication** : efface tout, colle `A-COLLER-PLANNING\2-Programme-de-publication.gs`, empreinte `5fdbcd19b1`, Ctrl+S.
2. Projet du **planning**, tout de suite après : `1-Programme-du-planning.gs`, empreinte `a607613937`, Ctrl+S.
3. F5 sur le planning. Menu *À propos* : **Planning Loué 1.33**.
4. Lance `verifierPublication`, puis le menu **Vérifier l'atelier** : c'est lui qui pose les trois règles. Son message doit dire trois fois « une ligne sur deux … est sur fond gris très clair » (COMMANDES, CDE REÇUES, FOURNISSEURS).

Si tu n'as pas encore recollé la 1.32 ou la 1.31, fais aussi leurs étapes (`docs/essais-1-32.md`, `docs/essais-1-31.md`).

## B. Les essais, juste après

| | Tu fais | Tu dois voir |
|---|---|---|
| 1 | Ouvre **FOURNISSEURS** | Une ligne sur deux en gris très clair, sur les lignes remplies seulement. Les textes et les largeurs n'ont pas changé. |
| 2 | Trie FOURNISSEURS comme tu le fais d'habitude, ou ajoute un fournisseur en bas | L'alternance reste régulière. |
| 3 | Ouvre **CDE REÇUES** | Une ligne sur deux en gris très clair. |
| 4 | Ouvre **COMMANDES**, descends aux commandes reçues | Une ligne grisée sur deux a un fond gris très clair. Les commandes en cours n'ont pas de fond. La colonne « Reçu » est verte partout. Une case « N° BL » vide est toujours orange. |
| 5 | Relance **Vérifier l'atelier** | Son message ne parle plus des lignes pâles, et rien n'a changé à l'écran. |

Si un fond gris cache une couleur dont tu as besoin, dis-le-moi.

## C. Retour arrière vers la 1.32

1. Recolle la **publication 1.32** (empreinte `74781462ae`) : ouvre [ce fichier](https://github.com/chantiersloue/chantier-pro/blob/8a2ca7a0f279081379fcc1f0a2d520afcbd41572/A-COLLER-PLANNING/2-Programme-de-publication.gs), bouton *Copy raw file*, colle, Ctrl+S.
2. Recolle le **planning 1.32** (empreinte `62a1f89c16`) : [ce fichier](https://github.com/chantiersloue/chantier-pro/blob/8a2ca7a0f279081379fcc1f0a2d520afcbd41572/A-COLLER-PLANNING/1-Programme-du-planning.gs), même geste.
3. F5, *À propos* = **Planning Loué 1.32**.

Les lignes pâles restent : la 1.32 ne les connaît pas et n'y touche pas, elles ne gênent rien. Pour les retirer, dans chacun des trois onglets :

1. menu *Format → Mise en forme conditionnelle* ;
2. dans le volet de droite, repère la règle dont la formule finit par `ISODD(ROW())` ;
3. clique sur sa poubelle.

Ne le fais qu'après être revenu à la 1.32 : en 1.33, « Vérifier l'atelier » la reposerait.

## À savoir

- **Une couleur de case mise à la main** dans FOURNISSEURS ou CDE REÇUES ne se voit plus sur une ligne pâle : la règle passe devant. Sur les autres lignes, elle se voit.
- **Dans la journée, une commande que tu viens de noter reçue** reste à sa place parmi les commandes en cours : elle peut être pâle ou non. L'alternance devient régulière au rangement de la nuit, quand les reçues sont regroupées.
- **Si tu ajoutes beaucoup de lignes en bas d'un onglet** et que les dernières ne sont pas colorées : lance « Vérifier l'atelier », il étend la règle.
- **Un onglet FOURNISSEURS dont les titres ont été changés** n'est pas touché.

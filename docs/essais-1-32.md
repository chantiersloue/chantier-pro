# Planning 1.32 — recollage, essais et retour arrière

> Pour Franck, 18/12/2026. Compte 15 minutes.
> La 1.32 contient la 1.31.
> Ce document est public : aucun vrai nom ici.

## Ce qui change

**La suite d'une série de gaines techniques.** Quand **tu** notes faite une série de type « Gaines techniques » (**x** dans « Faite ✎ » de PRÉVISION ATELIER, ou « Faite le » / État dans SÉRIES) :

- un message en bas de l'écran dit : « B… est faite : que fait-on de la suite « Vantaux GT » ? Réponds dans l'onglet À COMMANDER, tout en haut » ;
- une liste **« SUITES À DONNER »** apparaît tout en haut de **À COMMANDER**, au-dessus de PORTES : une ligne orange par série, avec trois cases. Tu en coches **une seule** :

| Case | Ce que le programme fait |
|---|---|
| **Créer la série** | Une série **prévue** (sans numéro, pas placée) est ajoutée dans SÉRIES, type « Vantaux GT », avec le chantier, la désignation, le conducteur, la quantité et le délai de la série de gaines. Elle arrive dans PRÉVISION ATELIER dans les 10 minutes. Tu la places et tu lui donnes son numéro plus tard (« ok » dans sa case N°), comme d'habitude. |
| **Créer la commande** | Une ligne « à commander » est ajoutée dans COMMANDES : famille Portes, le chantier, le résumé « Vantaux GT — désignation — qté N », et le numéro de la série de gaines dans « Série(s) ». Elle se voit en **violet** dans PORTES À COMMANDER. |
| **Rien** | Rien n'est créé, c'est noté. Décochée le jour même, la question revient. |

- Après ta réponse, la ligne se grise (« ✓ … »). Quand il n'y a plus de question, la liste disparaît toute seule, la nuit ou à « Vérifier l'atelier ».
- **La question n'est posée qu'une fois par série.** Ta réponse est écrite dans SÉRIES, tout à droite, colonne **AI « Suite (demandée une fois) »**. Tant que cette case est remplie, décocher puis recocher « Faite » ne redemande rien et ne crée rien en double.
- **Seulement sur ton geste** : jamais la nuit, jamais à « Vérifier l'atelier », jamais quand l'appli écrit.
- **Le réglage** est dans RÉGLAGES ATELIER, **ligne 12, colonnes M et N** : « Gaines techniques → Vantaux GT ». Pour un autre type plus tard, ajoute « ; Autre type → Type suivant » dans la case N12.
- Le type suivant doit exister dans la liste des types (colonne E). Sinon rien n'est proposé, et un message le dit : le programme n'invente pas de type.

Pourquoi une liste à cocher et pas une fenêtre Oui / Non : Google coupe une frappe au bout de 30 secondes et n'ouvre aucune fenêtre sur téléphone. La liste marche partout et ne s'oublie pas.

## A. Recoller

1. Dans le planning : *Fichier → Historique des versions → Nommer la version actuelle* : « avant 1.32 ».
2. Projet **publication** : efface tout, colle `A-COLLER-PLANNING\2-Programme-de-publication.gs`, empreinte `74781462ae`, Ctrl+S.
3. Projet du **planning**, tout de suite après : `1-Programme-du-planning.gs`, empreinte `62a1f89c16`, Ctrl+S.
4. F5 sur le planning. Menu *À propos* : **Planning Loué 1.32**.
5. Lance `verifierPublication`, puis le menu **Vérifier l'atelier**, **avant de noter une série faite**. C'est lui qui pose la colonne AI et le réglage.
6. Lis son message :
   - il doit dire « colonne AI « Suite (demandée une fois) » ajoutée » et « réglage « Suite d'une série faite » ajouté (ligne 12, colonnes M et N) » ;
   - s'il dit **« le type suivant « Vantaux GT » n'est pas dans la liste des types »** : dans RÉGLAGES ATELIER, ajoute une ligne à la liste des types, « Vantaux GT » en colonne E, et remplis ses colonnes voisines comme pour les autres types. Relance « Vérifier l'atelier » : la remarque doit avoir disparu.

## B. Les essais, juste après

Fais-les sur **une série de gaines déjà faite dont la suite n'est pas encore décidée**. Si tu n'en as pas, garde cette fiche pour la première série de gaines que tu finiras.

| | Tu fais | Tu dois voir |
|---|---|---|
| 1 | Ouvre **À COMMANDER** | Rien n'a changé : pas de liste « SUITES À DONNER », PORTES commence en ligne 2. |
| 2 | Dans **SÉRIES**, efface la date **« Faite le »** de ta série de gaines, puis retape-la (la même date) | Le message « B… est faite : que fait-on de la suite « Vantaux GT » ? ». Dans SÉRIES, colonne AI : « à demander : Vantaux GT ». |
| 3 | Ouvre **À COMMANDER** | Tout en haut : « SUITES À DONNER », une ligne orange avec le numéro, le chantier, la désignation, « Vantaux GT — qté … ». Dessous, PORTES, VITRAGES, AUTRES et la ligne « ➕ » sont intacts. |
| 4 | Coche **« Rien »** | La ligne se grise : « ✓ rien à faire ». Colonne AI de SÉRIES : « rien : Vantaux GT (date du jour) ». |
| 5 | Décoche aussitôt **« Rien »** | La ligne redevient orange. Colonne AI : « à demander : Vantaux GT ». |
| 6 | Coche **ta vraie réponse** : « Créer la commande » ou « Créer la série » | **Commande** : la ligne se grise (« ✓ ligne à commander créée ») ; en bas de COMMANDES, une ligne Portes « Vantaux GT — … », sans « Commandée le », avec le numéro de la série ; dans PORTES À COMMANDER, une ligne violette. **Série** : la ligne se grise (« ✓ série prévue créée ») ; en bas de SÉRIES, une ligne « prévue … », type Vantaux GT, avec le chantier, la désignation, le conducteur, la quantité, le délai ; elle arrive dans PRÉVISION ATELIER dans les 10 minutes. |
| 7 | Dans SÉRIES, efface puis retape **« Faite le »** de la même série | Aucune nouvelle question, rien de créé en double. |
| 8 | Lance **Vérifier l'atelier** | La liste « SUITES À DONNER » a disparu, PORTES est de nouveau en ligne 2. |

**Si une ligne de PORTES, VITRAGES ou AUTRES a changé, si ta saisie de la ligne « ➕ » a bougé, ou si une série ou une commande est créée deux fois : arrête-toi et dis-le-moi.** Je ne peux pas essayer l'arrivée de la liste sans le vrai Google.

## C. Retour arrière vers la 1.31

Pas de menu à lancer.

1. Recolle la **publication 1.31** (empreinte `3faaefad19`) : ouvre [ce fichier](https://github.com/chantiersloue/chantier-pro/blob/92bb5fef8d2810d34415954ccc1ae64250610228/A-COLLER-PLANNING/2-Programme-de-publication.gs), bouton *Copy raw file* (les deux petits carrés, en haut à droite du texte), colle, Ctrl+S.
2. Recolle le **planning 1.31** (empreinte `21c52ad568`) : [ce fichier](https://github.com/chantiersloue/chantier-pro/blob/92bb5fef8d2810d34415954ccc1ae64250610228/A-COLLER-PLANNING/1-Programme-du-planning.gs), même geste.
3. F5, *À propos* = **Planning Loué 1.31**, puis « Vérifier l'atelier ».

Ce que tu retrouves : la liste « SUITES À DONNER » est retirée de À COMMANDER (la 1.31 refait la page, ta saisie de la ligne « ➕ » est gardée), plus aucune question.

Ce qui reste, et qui ne gêne pas :

- la colonne AI de SÉRIES et la ligne 12 du réglage : la 1.31 ne s'en sert pas et n'y touche pas ;
- les séries prévues et les commandes déjà créées : ce sont des lignes ordinaires ;
- une question restée sans réponse (« à demander : … » en colonne AI) : elle revient si tu recolles la 1.32.

Plus loin en arrière : reviens d'abord à la 1.31, puis suis `docs/essais-1-31.md`.

## À savoir

- **Une seule case par ligne.** Plusieurs cases cochées d'un coup : rien n'est fait, elles sont décochées, un message le dit.
- **Défaire une réponse** :
  - « Rien » : décoche la case le jour même, tant que la ligne grisée est là ;
  - « Créer la série » : efface la case N° de la série prévue dans PRÉVISION ATELIER ;
  - « Créer la commande » : coche « Annulée » sur sa ligne, dans COMMANDES.
- **Reposer la question** (après avoir défait, ou un autre jour) : dans SÉRIES, efface la case AI de la série, puis efface et retape sa date « Faite le ».
- **Une série de gaines faite avant la 1.32** ne reçoit pas de question toute seule. Elle en reçoit une si tu retouches sa date « Faite le » ou son État : c'est le moyen de l'avoir. Si tu n'en veux pas, coche « Rien ».
- **Une série notée faite par l'appli** (pas par toi) ne reçoit pas de question : efface et retape sa date « Faite le » dans SÉRIES.
- **Une série rouverte avant ta réponse** (« Faite » effacé) : la question est retirée. Renotée faite, elle revient.
- **Après « Créer la commande »**, la série de gaines a dans SÉRIES une case « Portes commandées » avec le rappel « bon prêt, pas parti » : c'est la ligne « Vantaux GT », qui porte son numéro. Cocher cette case date la ligne.
- **Si le type « Gaines techniques » demande déjà une commande de portes** dans tes réglages : la ligne créée ne fait pas de ligne violette à part. Elle est notée dans la remarque de la série de gaines, dans PORTES À COMMANDER (règle « pas de doublon » de la 1.30).
- **Deux séries de gaines du même chantier avec la même désignation** : la deuxième « Créer la série » est refusée (la même série prévue existe déjà). Change la désignation de l'une, ou coche « Rien ».
- **Une série de gaines sans chantier, ou avec un délai illisible** : sans chantier, rien n'est créé et un message le dit ; avec un délai illisible, la série prévue est créée sans délai, et le message le dit.
- **Plus de 50 lignes collées d'un coup** dans « Faite le » : la suite n'est pas proposée, un message le dit.
- **Tant que « Vérifier l'atelier » n'a pas été lancé** après le recollage, la question n'est pas posée : un message le dit.
- **Si « Vérifier l'atelier » dit « la colonne AI contient déjà autre chose »** ou « la ligne 12 (colonnes M et N) est déjà occupée » : tu avais écrit là. Le programme n'y touche pas et la suite n'est pas en service. Déplace ce contenu, puis relance.
- **Pendant qu'une saisie est en cours sur la ligne « ➕ »**, la liste « SUITES À DONNER » arrive quand même sur ton geste : ta saisie descend avec sa ligne, elle n'est pas touchée.

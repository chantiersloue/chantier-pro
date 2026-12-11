# Plan court — Planning Loué 1.10 : « Comparer » refait, atelier jusqu'à 8 gars

> Pour Franck, et pour la relecture indépendante. Branche `lot-20`. Rien sur TEST, rien en production.
> Commande de Franck du 11/12/2026 (matin), points 1 et 7. Les points 2, 4 et 6 (page Séries, interrupteur « À commander », précision modifiable) sont simples et ne sont pas dans ce plan.
> **Plan corrigé après la critique indépendante du 11/12/2026** (avis : « construire avec corrections ») : la partie A a reçu ses avertissements, la partie B (renfort, initiales) a été re-spécifiée. Ce document décrit ce qui est construit.

## A. Comparer prévu / réalisé : la méthode de Franck

**Pourquoi changer** : la 1.9 ne compte que les séries d'une seule épaisseur ; les palières (68 + 158) seraient presque toutes écartées.

**La méthode** (décision de Franck) :

1. Séries prises : « Faite le » dans la période, « Temps réalisé » lisible, quantités lisibles, et **une valeur actuelle pour chacune de ses lignes** (tranches, vitrage, oculus).
2. Pour chaque série : `prévu = Σ quantité × valeur actuelle` ; `rapport = réalisé ÷ prévu`.
3. Pour chaque ligne du tableau des temps : `rapport de la ligne = moyenne des rapports des séries qui la contiennent, pondérée par les heures prévues de cette ligne dans chaque série` ; `valeur proposée = valeur actuelle × rapport de la ligne`.
4. Affiché par ligne : valeur actuelle, valeur proposée, écart, nombre de séries, **dont séries de cette seule ligne (et leur mesure directe, heures ÷ quantité)**, quantité, mini et maxi en heures (sans numéro de série), avertissements, case à cocher.

**Ce que la critique a fait ajouter**

- **« Jamais vue seule »** : quand une ligne n'apparaît que dans des séries mélangées, la répartition entre les lignes vient des valeurs actuelles ; c'est écrit sur la ligne.
- **Écart avec la mesure directe** : si les séries d'une seule ligne sont assez nombreuses (5 séries, 30 unités) et donnent une valeur à plus de 10 % de la valeur proposée, c'est écrit.
- **Plusieurs tours** : le calcul part des valeurs actuelles ; après avoir appliqué, on relance le menu, et l'écart restant se réduit à chaque tour. C'est dit en haut du résultat. Les lignes d'un même calcul vont ensemble.
- **Série très loin des autres** (faute de frappe probable) : comparée à la médiane des rapports ; c'est le seul cas où un numéro de série est montré.
- **Une ligne sans valeur actuelle** : mesurée sur les séries qui n'ont qu'elle ; pour le vitrage et l'oculus, à défaut, l'estimation « le reste » (temps de la série moins ses autres lignes), sans case si l'échantillon est petit.
- La clé d'une ligne du résultat porte un repère de version : un résultat de la 1.9 ne peut plus être appliqué.

**Deux solutions comparées**

| | Pour | Contre |
|---|---|---|
| a. Méthode de Franck (rapport réalisé ÷ prévu) | compte toutes les séries ; se refait à la main | dépend des valeurs actuelles ; dans une série mélangée, toutes les lignes reçoivent le même rapport ; il faut plusieurs tours |
| b. Moindres carrés sur toutes les séries | exact si assez de séries | impossible à vérifier à la main ; instable avec peu de séries |

**Choix : a** (c'est la demande). Limite connue, dite à Franck : avec seulement des palières dans la même proportion 68 / 158, la répartition entre les deux tranches ne se corrige jamais ; il faut quelques séries d'une seule épaisseur.

## B. Atelier jusqu'à 8 gars

1. **8 gars** : la limite d'une semaine passe de 7 à 8 (`PL_MAX_ATELIER`).
2. **Trois colonnes de plus dans SALARIÉS** (E à G) : « Initiales à l'atelier », « Couleur à l'atelier (1 à 8) », « Renfort à l'atelier (écrit par le menu) ».
   - Posées par « Vérifier l'atelier », **seulement si les trois colonnes sont vides** ; sinon rien n'est écrit, et c'est dit. La colonne D (compte de l'appli, verrouillée) n'est jamais touchée.
   - Tant que les titres n'y sont pas, tout reste comme en 1.9 (initiales calculées, couleurs dans l'ordre).
   - Écrites **par les menus seulement** (« Vérifier l'atelier », « Ajouter un gars », « Renfort à l'atelier ») : jamais pendant une frappe, jamais la nuit. Une case remplie n'est jamais réécrite.
   - Lues par les deux programmes (planning et publication), dans le fichier commun.
3. **Couleur fixe par gars** : un numéro de 1 à 8. Sans numéro (ou numéro déjà porté par un gars affiché) : la première couleur libre. Pendant une frappe, la couleur est lue dans la grille (la case du gars, colonne A).
4. **Initiale fixe par gars** : celle de la colonne E, telle qu'elle est écrite (« Ba », « Be »). Un gars sans initiale reçoit la plus courte écriture libre : l'arrivée d'un « Bruno » ne change plus le « B » de Bastien. « b+be » : l'initiale exacte passe avant le début du nom.
5. **8 couleurs** : bleu, vert, orange, violet, rose, turquoise (les six premières, bien séparées), puis olive et brun clair. Ni jaune (délai), ni gris (férié). Les couleurs des véhicules sont choisies par Franck dans LISTES : le programme ne peut pas garantir qu'elles diffèrent.
6. **Renfort à l'atelier** — deux solutions comparées :

| | Pour | Contre |
|---|---|---|
| a. Case « atelier » dans SALARIÉS | un seul endroit | ne dit pas quelles semaines ; rien ne se déduit de la colonne « Équipe », jamais tenue à jour |
| b. Une marque « de la semaine … à la semaine … », écrite par un menu | une seule règle pour les semaines créées et pas encore créées ; la charge ne le compte que ces semaines-là | une colonne de plus |

   **Choix : b.** Menu **« Renfort à l'atelier… »** : le nom (reconnu par son début ; un nom inconnu = « nouveau gars ? Oui / Non »), puis « 3 » ou « 3 à 5 » ; « 0 » pour terminer.
   - **Sans marque, rien ne change** : un gars de l'atelier y reste, comme avant.
   - Semaine **dans** le renfort : le gars a sa ligne à l'atelier (sa ligne de pose, vide ou « Atelier », est retirée). Semaine **après** : sa ligne d'atelier est retirée ; un poseur retrouve sa ligne de pose et son véhicule habituel.
   - **Jamais une ligne occupée n'est effacée** : elle est laissée, et c'est dit. « 0 » arrête le renfort à la fin de la dernière semaine où sa ligne porte encore quelque chose.
   - La même marque règle : les semaines déjà créées (au moment du menu, à partir de la semaine en cours ; les semaines passées ne changent jamais), « Créer la semaine suivante », les semaines pas encore créées (charge), et l'initiale tapée dans la grille (refusée hors de son renfort).
   - Un poseur en renfort n'a plus de ligne de pose ces semaines-là : il ne reçoit pas de chantier dans l'appli. C'est dit dans le message.
7. **Présentation** : les titres de la grille restent figés jusqu'à 18 lignes (14 avant) ; la colonne « Gars » passe de 46 à 64 points ; les jours restent à 26 points (deux gars à deux lettres le même jour : le texte déborde sur la case voisine si elle est vide, sinon il est coupé — la colonne « Gars » les donne tous).
8. **Affiche A3** : rien à changer au calcul. Mesuré avec 10 poseurs : 19 points à 3 gars d'atelier, 16 à 6, 14 à 8 ; 9 points avec 20 poseurs et 8 gars. Pas de seuil : le texte baisse un peu à chaque gars ajouté.
9. **Tests** : 6 et 8 gars sur le faux Google (grille, charge, saisie « ba », « b+be », couleur changée, colonnes occupées, renfort d'un poseur et d'un intérimaire, semaine suivante, programme de publication, affiche).

## Pas vérifiable sans Google

- La saisie semi-automatique de Sheets quand « B » et « Be » existent dans la même colonne.
- Le rendu imprimé des 8 couleurs.
- Les temps réels (mesurés sur le faux Google : identiques à 4, 6 et 8 gars).

## Ce que Franck devra faire

Recoller les deux programmes, puis menu « Vérifier l'atelier » (il ajoute les trois colonnes à SALARIÉS, fixe l'initiale et la couleur de chacun, redessine la grille). Rien d'autre.

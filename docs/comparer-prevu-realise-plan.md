# Comparer prévu / réalisé — plan court (10/12/2026)

> **Après la critique indépendante (10/12/2026, soir) — ce qui a été construit diffère du choix 1 proposé ci-dessous.** Le critique a jugé bloquant le prorata des valeurs actuelles (le résultat dépendrait du réglage qu'on veut corriger). **Construit** : une tranche est mesurée sur les séries qui n'ont que des huisseries de cette tranche ; les séries mélangées sont écartées et listées ; vitrage et oculus : mesure directe sur les séries de vitrages seuls, sinon estimation « le reste » ; application à sens unique, le jour du calcul, par libellé relu. Le détail est dans `DECISIONS.md` (D20-56) et en tête de `planning/Comparer.gs`. Le texte ci-dessous est gardé comme trace du plan soumis.

## La commande de Franck

Un menu « Comparer prévu / réalisé », **seulement quand il le demande, jamais automatique**.

- Il prend les séries **faites** (« Faite le » rempli) qui ont un « Temps réalisé (heures) » dans SÉRIES, sur une période choisie (par défaut les 6 derniers mois).
- Il calcule, pour chaque tranche d'épaisseur de RÉGLAGES ATELIER (et pour la ligne vitrage), le temps réel moyen par huisserie, en répartissant le temps réalisé de chaque série selon ses quantités, sans temps fixe.
- Il affiche : tranche, valeur actuelle, valeur réelle, nombre de séries et d'huisseries, avertissement si l'échantillon est trop petit (moins de 5 séries ou de 30 huisseries).
- Un bouton par ligne applique la nouvelle valeur dans RÉGLAGES ATELIER. Rien n'est changé sans son clic.
- Les séries mélangées ou sans épaisseur sont écartées et comptées à part.
- Jamais par personne : la colonne Opérateur n'est pas lue.

## Ce qui existe déjà (à réutiliser, sans le changer)

- `planning/Prevision.gs` : `pvQuantites_` lit « 8x75 + 4x98 + 6v + 2o » ; `pvForfaits_` lit le tableau des temps (tranches « jusqu'à … mm », « et plus », « vitrage », « oculus ») ; `pvTranche_` donne la tranche d'une épaisseur ; `pvgReglagesLus_` lit RÉGLAGES ATELIER (colonnes R et S, à partir de la ligne 7).
- `planning/Series.gs` : SÉRIES, colonnes 5 (État), 8 (Temps réalisé), 15 (Faite le), 20 (Quantités).
- Une frappe dans RÉGLAGES ATELIER relance déjà le calcul des heures de toutes les séries (`plgSurEditionReglages_`).

## Choix 1 — comment répartir le temps d'une série entre ses tranches

Une série d'une seule tranche ne pose pas de question : tout son temps va à cette tranche. La question ne se pose que pour une série qui en mélange plusieurs (« 8x75 + 4x98 », ou des huisseries et des vitrages).

| | A. Au prorata des valeurs actuelles | B. Moindres carrés à temps positifs (la méthode de l'analyse de décembre) |
|---|---|---|
| Principe | Le temps réalisé de la série est partagé entre ses tranches dans les proportions de son temps prévu (quantité × valeur actuelle). Valeur réelle d'une tranche = heures reçues ÷ huisseries. | On cherche d'un coup les temps par tranche qui expliquent le mieux les temps de toutes les séries. |
| Se comprend | En une phrase, se vérifie à la main | Non (calcul de matrices) |
| Petit échantillon | Stable : chaque tranche bouge dans le même sens que ses séries | Instable : deux tranches qui vont souvent ensemble (128 mm et vitrage) peuvent sortir à 0 h et 3 h |
| Défaut | Dans une série mélangée, le rapport entre les tranches reste celui des valeurs actuelles ; seules les séries d'une seule tranche le corrigent | Aucun biais, mais des valeurs parfois absurdes, dangereuses avec un bouton « appliquer » |
| Si une valeur actuelle manque | La série mélangée ne peut pas être répartie : elle est écartée et comptée | Calculable |

**Choix proposé : A**, avec, sur chaque ligne, le nombre de séries « d'une seule tranche » à côté du nombre total, pour que Franck voie sur quoi repose le chiffre. Valeur réelle = somme des heures réparties ÷ somme des quantités (une grosse série pèse plus qu'une petite).

## Choix 2 — où afficher le résultat et comment appliquer

| | A. Un onglet de résultat, une case à cocher par ligne | B. Une fenêtre (HTML) avec un bouton par ligne | C. Des questions successives |
|---|---|---|---|
| « Un bouton par ligne » | Une case « Appliquer » par ligne (le même geste que « commander » en 1.9) | Oui | Non (on tape les numéros des lignes) |
| Reste visible, s'imprime | Oui | Non | Non |
| Testable sans Google | Entièrement | Le code de la fenêtre ne peut pas être testé hors de Google | Oui |
| Coût | Un onglet de plus (réécrit à chaque comparaison, jamais lu par le reste du programme) | Du code dans une fenêtre, jamais essayé | Le moins de code |

**Choix proposé : A.** Onglet « PRÉVU-RÉALISÉ », créé par le menu, réécrit en entier à chaque comparaison.

## Ce qui sera construit

1. **Le menu « Comparer prévu / réalisé… »** (programme du planning seulement). Une question : « Depuis quelle date ? » (vide = 6 mois avant aujourd'hui ; « 01/06/2026 » ; ou « 01/06/2026 - 30/11/2026 »). Rien d'autre ne lance ce calcul.
2. **La règle** (`pcComparer_`, sans Google, testée seule) :
   - prises : état « faite », « Faite le » dans la période, temps réalisé lisible et supérieur à 0, quantités lisibles en entier ;
   - écartées, comptées par raison : pas de temps réalisé ; pas de quantités (Divers, Plinthes…) ; quantités illisibles ; épaisseur manquante (« 12 », « 3x? ») ; nombre de vitrages ou d'oculus manquant (« 2 ch », « ?v ») ; épaisseur hors des tranches ; série mélangée dont une tranche n'a pas encore de valeur actuelle ;
   - par ligne du tableau des temps : valeur actuelle, valeur réelle (au centième), écart en %, séries (dont d'une seule tranche), quantité, avertissement « échantillon trop petit » (moins de 5 séries ou de 30 huisseries / vitrages / oculus) ;
   - un total : heures prévues avec les valeurs actuelles et heures réalisées, sur les séries prises.
3. **L'onglet « PRÉVU-RÉALISÉ »** : en tête la période, la date du calcul, le nombre de séries prises et écartées (avec les raisons) ; puis une ligne par tranche avec une case « Appliquer ». Pas de case quand il n'y a pas de valeur réelle. La colonne Opérateur n'est jamais lue.
4. **Cocher « Appliquer »** (une frappe dans l'onglet) : le programme relit RÉGLAGES ATELIER ; si la valeur actuelle n'est plus celle affichée ou si la tranche n'y est plus, il refuse, décoche et le dit ; sinon il écrit la valeur réelle dans la case des heures de cette tranche, note « ✓ appliquée le … (avant : 1,2) » sur la ligne, et relance le calcul des heures des séries, comme une frappe dans RÉGLAGES ATELIER. **Décocher** remet l'ancienne valeur, si la case porte encore la valeur appliquée.
5. **Rangement** : l'onglet est connu de « Ranger les onglets » (avec les onglets techniques) ; il n'est lu par aucun autre calcul.
6. **Documents** : guide (dont : le temps réalisé est le total de la série, tous gars confondus), feuille d'essais, CHANGELOG, DECISIONS.

## Risques vus

- Une valeur appliquée par erreur : la ligne garde l'ancienne valeur, et décocher la remet.
- Deux comparaisons à la suite : l'onglet est réécrit en entier ; une case cochée avant n'a plus d'effet.
- Une frappe ne dure que 30 secondes chez Google : appliquer = une écriture, puis le calcul des séries (déjà fait aujourd'hui à chaque frappe dans RÉGLAGES ATELIER).
- Aucune donnée réelle, aucun temps, aucun nom dans le dépôt : les tests utilisent des séries inventées.

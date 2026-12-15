# Contrat « commandes » entre les skills de Franck et le suivi des commandes (lot 16 C3)

> **Version 3, du 09/12/2026 — ce n'est plus une proposition : c'est construit et testé, mais PAS ENCORE INSTALLÉ** (ni sur le planning TEST, ni en production). Ce document décrit ce qu'un skill dépose pour qu'une commande ou un ARC entre tout seul dans l'onglet COMMANDES du Sheet « Planning Loué ». Il complète `docs/contrat-skills.md` (carnet, fiches) et suit les mêmes principes.
> À donner au skill qui prépare les bons de portes et de vitrages, et au skill qui lit les ARC. Le texte à leur transmettre est au chapitre 6.
>
> **Ce qui change depuis la version 2** : les deux programmes existent (`planning/Boite.gs` dans le programme de publication, `outils/boite_commandes.py` dans le programme du PC) ; les numéros de série s'écrivent **`B0012`** (une lettre B et quatre chiffres, sans tiret : décision du 09/12/2026) ; une semaine de livraison **estimée** par le programme (« 2027-S03 ? ») est remplacée par celle de l'ARC ; les règles 7 à 11 disent exactement ce qui est fait. **Le format des fichiers n'a pas changé** : `contrat` vaut toujours `1`.
> **Tant que la boîte n'est pas allumée** (chapitre 7), un fichier déposé par un skill attend dans le dossier du chantier, sans dommage : il sera pris le jour où elle le sera.

## En deux minutes

- **Un skill ne touche ni au Google Sheet ni au Drive.** Il écrit un petit fichier dans le dossier du chantier, à côté du bon ou de l'ARC. C'est tout.
- **Le programme du PC** (`outils/appli_pc.py`, lancé toutes les heures par Windows) contrôle la forme de ce fichier et le recopie dans une « boîte » du Drive. **Le programme de publication du planning** (toutes les 10 minutes) lit la boîte, écrit dans COMMANDES, range le fichier dans « traités » et écrit le résultat dans un fichier « retour ».
- **Rien n'est envoyé à un fournisseur** par ces programmes. Une commande déposée par un skill entre à l'état **« à commander »** : le bon et le brouillon sont prêts, c'est Franck qui envoie.
- **Une case remplie par Franck n'est jamais écrasée.** Ce qui a été inscrit, et ce qui n'a pas pu l'être, est écrit dans `CHANTIERPRO - A VOIR.txt`, **à côté des dossiers de chantier** (le même fichier que pour le carnet).

Délai normal entre le dépôt du fichier et la ligne dans le Sheet : de 10 minutes à 1 h 10. Le résultat revient dans « A VOIR » au passage suivant du programme du PC (une heure de plus au maximum).

## 1. Où déposer, et sous quel nom

Dans le dossier du chantier sur le PC, sous-dossier **`04 - COMMANDE FOURNISSEUR`** (à la racine de ce sous-dossier ou dans un de ses sous-dossiers, quatre niveaux au plus), **à côté du bon ou de l'ARC** :

| Fichier | Quand |
|---|---|
| `CHANTIERPRO - commande <réf>.json` | le skill a préparé un bon de commande (et son brouillon de mail) |
| `CHANTIERPRO - arc <réf>.json` | le skill a lu un ARC (accusé de réception de commande) reçu du fournisseur |

**`<réf>`** est la référence de la commande, choisie par le skill qui prépare le bon :
- 3 à 40 caractères : lettres sans accent, chiffres, tirets. Exemple : `PORTES-B0012-1`.
- **unique dans le chantier** et **stable** : le même bon garde toujours la même référence.
- un bon refait pour **remplacer** une commande prend une **nouvelle** référence (`PORTES-B0012-2`) et nomme l'ancienne (clé `remplace`).
- dans le Sheet, la colonne « Réf. » montre `<n° du chantier>/<réf>` (exemple : `901/PORTES-B0012-1`).

**Le skill qui lit un ARC retrouve la référence** en lisant les fichiers `CHANTIERPRO - commande *.json` du même dossier (même fournisseur, mêmes séries). S'il n'en trouve pas — la commande a été passée sans le skill —, il nomme son fichier `CHANTIERPRO - arc <n° de commande du fournisseur>.json` et laisse la clé `ref` vide : le programme cherchera la ligne autrement (chapitre 3).

Le fichier est du texte au format JSON, en UTF-8, de moins de 100 Ko. Les clés inconnues sont ignorées. Le chantier est **toujours celui du dossier** où se trouve le fichier (son numéro, lu en tête du nom du dossier : `NNN - …`) : la clé `chantier` sert seulement de contrôle.

**Les numéros de série** s'écrivent `B0012` : la lettre B et quatre chiffres, sans tiret, quel que soit le type de la série. L'écriture courte (`b12`, `B12`) est comprise. Le skill recopie le numéro qui est sur la fiche de fab ; il n'en invente jamais (voir `docs/contrat-series.md`).

## 2. Le fichier « commande »

```json
{
  "contrat": 1,
  "sorte": "commande",
  "ref": "PORTES-B0012-1",
  "chantier": "901",
  "famille": "Portes",
  "fournisseur": "FOURNISSEUR A",
  "series": ["B0012"],
  "resume": "12 portes pré-ferrées, 4 portes EI30",
  "devis": "",
  "bon": "901 - bon portes B12.xlsx",
  "preparee_le": "2026-12-08",
  "commandee_le": "",
  "remplace": ""
}
```

| Clé | Obligatoire | Ce que c'est |
|---|---|---|
| `contrat` | oui | toujours `1` (la version du format des fichiers) |
| `sorte` | oui | `commande` |
| `ref` | oui | la référence, la même que dans le nom du fichier |
| `chantier` | oui | le numéro du chantier ; il doit être celui du dossier, sinon rien n'est inscrit |
| `famille` | oui | `Portes`, `Vitrage`, `Panneaux et chants`, `Bois massif`, `Quincaillerie`, `Machines et consommables` ou `Divers`. Une autre famille est **inscrite quand même et signalée** |
| `fournisseur` | oui | le nom du fournisseur, tel que Franck l'écrit d'habitude. Il est comparé à l'onglet FOURNISSEURS **sans tenir compte des majuscules ni des accents** ; un nom inconnu est inscrit quand même et signalé. Le skill n'a pas à lire le Sheet |
| `series` | non | les numéros de série concernés (`B0012`), tels qu'ils sont sur la fiche de fab ; liste vide pour une commande sans série |
| `resume` | oui | une ligne, 120 caractères au plus (le reste est coupé) : ce qui est commandé |
| `devis` | non | le numéro du devis du fournisseur, s'il y en a un |
| `bon` | non | le **nom du fichier** du bon, dans le même dossier (pas un chemin complet) |
| `preparee_le` | oui | le jour où le bon a été préparé, `AAAA-MM-JJ` |
| `commandee_le` | non | **vide** tant que le mail n'est pas parti ; le skill ne le remplit que si Franck lui a dit que la commande est envoyée |
| `remplace` | non | la référence de la commande que ce bon annule et remplace |

Ce que fait le programme :
- il **ajoute une ligne** sous la dernière ligne remplie de COMMANDES (fournisseur, famille, chantier, séries, résumé, devis, nom du bon, « Commandée le » si elle est donnée, « Réf. ») ; l'état « à commander » (ou « commandée ») est calculé aussitôt ;
- **si Franck a déjà tapé cette commande à la main** (même chantier, même famille, mêmes séries, pas de « Réf. », ligne ni reçue ni annulée ; pour une commande sans série : le même fournisseur aussi) : pas de seconde ligne ; la référence est rattachée à la ligne de Franck, et seules ses cases vides sont remplies. Si **deux** lignes tapées à la main peuvent convenir, rien n'est deviné : une ligne est ajoutée, et « A VOIR » dit de vérifier le doublon ;
- avec `remplace` : la ligne de l'ancienne commande reçoit l'alerte **« remplacée : à annuler »** et la remarque « remplacée par … » ; **c'est Franck qui coche « Annulée »** ;
- le chantier est écrit « N° NOM » d'après la liste du planning ; un numéro absent de cette liste est inscrit seul, et signalé.

## 3. Le fichier « arc »

```json
{
  "contrat": 1,
  "sorte": "arc",
  "ref": "PORTES-B0012-1",
  "chantier": "901",
  "fournisseur": "FOURNISSEUR A",
  "series": ["B0012"],
  "arc_recu_le": "2026-12-10",
  "numero_commande": "4500123",
  "semaine_livraison": "2027-S02",
  "ecarts": "2 portes en 830 au lieu de 930",
  "arc": "ARC 4500123.pdf"
}
```

| Clé | Obligatoire | Ce que c'est |
|---|---|---|
| `contrat`, `sorte`, `chantier` | oui | comme ci-dessus ; `sorte` vaut `arc` |
| `ref` | non | **la référence de la commande**, quand le skill l'a retrouvée ; vide sinon |
| `fournisseur`, `series` | non | servent à retrouver la ligne quand `ref` est vide |
| `arc_recu_le` | oui | le jour où l'ARC a été reçu, `AAAA-MM-JJ` |
| `numero_commande` | non | le numéro de commande donné par le fournisseur |
| `semaine_livraison` | non | la semaine de livraison annoncée, `AAAA-Sxx` (année et semaine au sens du calendrier : `2027-S02`). Si l'ARC donne un jour, le skill donne la semaine de ce jour. Si l'ARC ne donne pas de délai : vide |
| `ecarts` | non | une ligne, 200 caractères au plus (le reste est coupé) : ce que l'ARC change par rapport au bon. Vide si tout est conforme |
| `arc` | non | le nom du fichier de l'ARC, dans le même dossier |

**Comment le programme retrouve la ligne**, dans cet ordre, toujours dans le même chantier :
1. par la référence (`ref`) ;
2. sinon par le n° de commande du fournisseur, s'il est déjà écrit sur une ligne ;
3. sinon par le fournisseur et la série, **s'il n'y a qu'une seule ligne possible** (ni reçue, ni annulée).

Aucune ligne, ou plusieurs lignes possibles : **rien n'est inscrit, rien n'est deviné**. « A VOIR » le dit pendant sept jours ; Franck recopie alors l'ARC à la main dans sa ligne.

**Ce qu'il écrit** : « ARC reçu le », « Livraison (ARC) » et « N° cde fournisseur », **si ces cases sont vides**. Les écarts vont dans « Remarque », à la suite de ce qui y est déjà. Une différence avec une case déjà remplie est dite dans « A VOIR », jamais appliquée.

**Une semaine estimée n'est pas une case remplie.** Quand la commande n'a pas encore d'ARC, le programme du planning peut écrire dans « Livraison (ARC) » une semaine **estimée** d'après le délai habituel du fournisseur : elle se termine par un point d'interrogation (« 2027-S03 ? »). Pour un ARC, cette case compte comme **vide** : la semaine de l'ARC la remplace, sans alerte. Un ARC sans délai ne touche pas à l'estimation.

**Un ARC rectificatif** (le fournisseur change la semaine) : le skill **réécrit le même fichier** avec les nouvelles valeurs. La semaine déjà écrite dans le Sheet n'est pas remplacée : la ligne reçoit l'alerte **« ARC modifié »** et la remarque dit la nouvelle semaine. C'est Franck qui corrige la case ; l'alerte part alors toute seule.

## 4. Les règles des programmes (pour savoir à quoi s'attendre)

**Le programme du PC** (il ne connaît pas le Sheet) :
1. Il lit un fichier seulement s'il n'a pas bougé depuis **deux minutes** et s'il pèse moins de 100 Ko.
2. Il contrôle **la forme** : texte lisible, clés obligatoires présentes, `chantier` égal au numéro du dossier, référence bien formée et égale à celle du nom du fichier, dates et semaine bien écrites.
3. Il recopie le fichier dans la boîte du Drive sous le nom `<n° du chantier> - <nom du fichier>` (deux chantiers peuvent avoir la même référence). Un fichier dont le contenu a changé est recopié de nouveau.
4. **Il ne modifie, ne déplace et ne supprime rien** dans le dossier du chantier. Le skill peut laisser ses fichiers en place pour toujours.
5. Un fichier `CHANTIERPRO - commande …` ou `CHANTIERPRO - arc …` trouvé dans un dossier qui n'est **pas un chantier suivi par l'appli** n'est pas recopié : « A VOIR » le signale.
6. Il relit le fichier « retour » et écrit dans `CHANTIERPRO - A VOIR.txt` : la section « Inscrit au suivi des commandes ces sept derniers jours », et ce qui a été refusé, avec le nom du fichier et le motif.

**Le programme de publication** (il connaît le Sheet) :
7. Un fichier est **inscrit une seule fois**. S'il revient corrigé (même référence), seules les cases **encore vides** de la ligne sont complétées ; une différence avec ce qui est déjà écrit est signalée, jamais appliquée.
8. Deux fichiers « commande » **différents** avec la même référence dans un chantier : le second est refusé et signalé. (Le programme du PC le voit quand les deux fichiers sont dans deux sous-dossiers du même chantier ; le programme de publication, quand les deux sont ensemble dans la boîte. Arrivé plus tard, le second est traité comme une correction : règle 7.)
9. Chaque fichier traité, inscrit ou refusé, est rangé dans le dossier « traités » (mis à la corbeille de Drive au bout de 12 mois, jamais supprimé pour de bon) : la boîte est vide la plupart du temps. Dix fichiers au plus sont traités par passage ; les suivants le sont dix minutes après.
10. Un texte qui commence par « = », « + », « - » ou « @ » est écrit comme du texte, jamais comme une formule.
11. **TEST et production ne se mélangent pas** : une boîte par environnement ; le « retour » dit de quel planning il vient ; le programme du PC refuse un retour qui n'est pas le sien et ne dépose rien dans cette boîte ; le programme de publication ne lit pas une boîte dont le « retour » vient de l'autre planning.

**Combien de temps un refus est répété dans « A VOIR »** : un fichier mal formé, tant qu'il est là sans être corrigé ; un ARC dont la commande n'a pas été trouvée, sept jours. Des fichiers restés plus d'un jour dans la boîte sans être lus sont signalés aussi (le programme de publication est arrêté, ou la boîte n'est pas allumée).

**Rien de tout cela n'empêche le reste** : une panne de la boîte n'arrête ni la publication du planning, ni la recopie des fiches, ni le carnet. Aucun mail n'est envoyé.

## 5. Ce que le skill ne fait pas

- Il n'ouvre ni le Sheet « Planning Loué » ni le Drive de l'appli.
- Il n'écrit pas de fichier « commande » pour un bon qu'il n'a pas produit lui-même.
- Il ne supprime ni ne renomme un fichier `CHANTIERPRO - …` déjà déposé (pour corriger : il réécrit le même fichier, sous le même nom).
- Il n'envoie aucun mail : il prépare un brouillon, Franck l'envoie.
- Il ne touche pas à `CHANTIERPRO - A VOIR.txt`.
- Il n'invente pas de numéro de série : il recopie celui de la fiche de fab.

## 6. Texte prêt à transmettre (à coller dans les skills de LOUE TRAVAIL)

> **Suivi des commandes (contrat `contrat-commandes`, version 3 ; format des fichiers : `contrat` = 1).** Après avoir produit un bon de commande dans `04 - COMMANDE FOURNISSEUR`, écris à côté un fichier `CHANTIERPRO - commande <réf>.json` (texte JSON, UTF-8, moins de 100 Ko) avec les clés `contrat` (1), `sorte` (« commande »), `ref`, `chantier` (le numéro en tête du nom du dossier du chantier), `famille` (Portes, Vitrage, Panneaux et chants, Bois massif, Quincaillerie, Machines et consommables ou Divers), `fournisseur`, `series` (liste de numéros comme `B0012` : la lettre B et quatre chiffres, recopiés de la fiche de fab, jamais inventés ; liste vide s'il n'y en a pas), `resume` (une ligne, 120 caractères au plus), `devis`, `bon` (le nom du fichier du bon, sans chemin), `preparee_le` (`AAAA-MM-JJ`), `commandee_le` (vide tant que Franck n'a pas envoyé), `remplace`. `<réf>` fait 3 à 40 caractères (lettres sans accent, chiffres, tirets), par exemple `PORTES-B0012-1` ; elle est la même dans le nom du fichier et dans la clé `ref`, unique dans le chantier, et ne change jamais pour un même bon ; un bon qui en remplace un autre prend une nouvelle référence et nomme l'ancienne dans `remplace`. Après avoir lu un ARC, cherche la référence de sa commande dans les fichiers `CHANTIERPRO - commande *.json` du même dossier, puis écris `CHANTIERPRO - arc <réf>.json` avec `contrat` (1), `sorte` (« arc »), `ref`, `chantier`, `fournisseur`, `series`, `arc_recu_le` (`AAAA-MM-JJ`), `numero_commande`, `semaine_livraison` (`AAAA-Sxx`, la semaine du jour annoncé ; vide si l'ARC ne donne pas de délai), `ecarts` (une ligne, 200 caractères au plus ; vide si tout est conforme), `arc` (le nom du fichier de l'ARC) ; si tu ne trouves pas la commande, laisse `ref` vide et nomme le fichier d'après le n° de commande du fournisseur. Pour un ARC rectificatif, réécris le même fichier. Pour corriger un fichier, réécris-le sous le même nom. N'ouvre jamais le Sheet ni le Drive, n'envoie aucun mail, ne supprime et ne renomme aucun fichier `CHANTIERPRO - …`, ne touche pas à `CHANTIERPRO - A VOIR.txt`. Dans le doute sur une valeur, laisse la clé vide plutôt que de deviner, et dis-le à Franck. Le résultat (inscrit, ou refusé avec le motif) apparaît dans `CHANTIERPRO - A VOIR.txt`, à côté des dossiers de chantier, dans les deux heures.

## 7. Où en est la mise en place

| Pièce | État au 09/12/2026 |
|---|---|
| Programme de publication : `planning/Boite.gs` (livré dans `A-COLLER-PLANNING/2-Programme-de-publication.gs`) | construit, testé contre le faux Google (`tests/lot17-boite.test.js`) ; **éteint** tant que les deux propriétés du script `BOITE_COMMANDES_ID` et `BOITE_TRAITES_ID` sont vides |
| Programme du PC : `outils/boite_commandes.py`, appelé par `outils/appli_pc.py` | construit, testé (`tests/test_boite_commandes.py`) ; **éteint** tant que le dossier `_BOITE COMMANDES` n'existe pas à la racine du Drive de l'appli |
| Installation sur TEST, puis en production | **pas faite** : procédure dans `docs/lot16c-procedure.md` (« La boîte des commandes ») |
| Jamais vérifié chez Google | le déplacement d'un fichier vers « traités », l'apostrophe devant un texte qui commence par « = », le temps réel d'un passage, la façon dont Google Drive pour ordinateur montre la boîte au PC : à regarder pendant l'essai sur TEST |

Pour information, le fichier « retour » (`CHANTIERPRO - retour commandes.json`, dans la boîte ; un skill n'a pas à le lire) :

```json
{
  "contrat": 1,
  "planning": "TEST",
  "ecrit_le": "2026-12-10 16:10",
  "resultats": [
    { "fichier": "CHANTIERPRO - commande PORTES-B0012-1.json", "chantier": "901", "sorte": "commande", "ref": "PORTES-B0012-1",
      "resultat": "inscrit", "message": "commande ajoutée ligne 7, à l’état « à commander »", "le": "2026-12-10" }
  ]
}
```

`resultat` vaut `inscrit`, `complété`, `déjà inscrit` ou `refusé`. Un résultat y reste 30 jours ; « A VOIR » en montre sept.

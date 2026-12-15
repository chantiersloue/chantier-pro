# Contrat « séries » : ce que prépare le skill « séries d'huisseries depuis le tableau de portes »

> **PROPOSITION du 09/12/2026, complétée le 10/12/2026.** Par défaut, rien n'a besoin d'être construit : le skill prépare un tableau et Franck crée les séries (chapitres 1 à 5). Depuis le 10/12, une **demande de numéro par programme** existe aussi, **éteinte par défaut** (chapitre 6) : tant que Franck ne l'a pas allumée, les chapitres 1 à 5 sont les seuls qui comptent.
> **Ancien début de cette note :** rien n'est construit pour ce contrat, et rien n'a besoin de l'être. Ce document dit ce que le futur skill de LOUE TRAVAIL prépare pour que Franck crée les séries d'atelier en quelques minutes. Il suit les mêmes principes que `docs/contrat-commandes.md` et `docs/contrat-skills.md`.
> Le texte à transmettre au skill est au chapitre 5.

## En deux minutes

- **Le skill ne crée pas de série lui-même** (sauf si Franck a allumé la demande par programme du chapitre 6 : c'est alors toujours l'appli qui donne le numéro, jamais le skill). Le numéro d'une série (`B0012`) est donné par l'appli : c'est le seul endroit qui tient le compteur. Un numéro inventé ailleurs ferait un doublon.
- **Il n'y a pas de fichier à déposer** : tant qu'un contrat de dépôt n'est pas décidé, le skill prépare un **tableau**, et c'est Franck qui saisit chaque ligne dans « Nouvelle série ».
- **Le skill ne touche ni au Google Sheet ni au Drive de l'appli**, et n'envoie rien à personne.

## 1. Le numéro d'une série

- Une seule écriture pour toutes les séries : **la lettre B et quatre chiffres, sans tiret** — `B0001`, `B0002`… (décision du 09/12/2026). L'écriture courte `b12` ou `B12` veut dire `B0012`.
- **Le type de la série** (huisseries, portes vitrées, mobilier…) est une information à part : il ne change plus le numéro.
- Les numéros d'avant (onglet ANCIENNES SÉRIES) ne sont pas concernés : le skill les recopie tels qu'ils sont, sans les convertir.
- Le skill **n'invente, ne réserve et ne devine jamais** un numéro. Tant que Franck ne lui a pas donné le numéro, il écrit « n° à venir ».

## 2. Ce que le skill prépare, pour chaque série

Un tableau, une ligne par série, dans l'ordre où Franck le saisira dans « Nouvelle série » :

| Colonne | Ce que c'est | Exemple |
|---|---|---|
| Chantier | le numéro et le nom du chantier, tels qu'ils sont dans l'appli | `901 LES TILLEULS` |
| Type | le type de la série, pris dans la liste des types de l'atelier (celle de l'écran « Nouvelle série ») ; s'il hésite, il le dit | `Huisseries` |
| Semaine souhaitée | la semaine où la série doit être faite, `AAAA-Sxx` ; vide si Franck ne l'a pas dite | `2027-S05` |
| Quantités | ce qu'il y a à fabriquer, sous la forme courte que lit la prévision de charge de l'atelier (chapitre 3) | `8x75 + 4x98` |
| Heures prévues | **seulement s'il les connaît** (un temps écrit sur un document, ou donné par Franck) ; sinon vide — jamais une estimation maison | `14` |
| Repère | ce qui permet à Franck de reconnaître la série dans le tableau de portes (bâtiment, niveau, lot de portes) | `Bât. A, niveaux 1 et 2` |

Le skill range ce tableau dans le dossier du chantier, à côté du tableau de portes (un fichier Excel ou un texte, au choix de Franck), sous un nom qui ne commence **pas** par `CHANTIERPRO -` (ce début de nom est réservé aux fichiers lus par les programmes).

## 3. La forme des quantités

La colonne « Quantités » de l'écran « Nouvelle série » se lit ainsi (prévision de charge de l'atelier, lot 17) :

- **un nombre d'huisseries par épaisseur de cloison** (la cote « Pd » de la fiche de fab, en millimètres) : `8x75 + 4x98` veut dire 8 huisseries en 75 et 4 huisseries en 98 ;
- **les châssis à part** : `2 ch` ;
- les morceaux sont séparés par un `+` : `8x75 + 4x98 + 2 ch`.

Le skill compte ce qui est dans le tableau de portes ; il n'arrondit pas et ne regroupe pas deux épaisseurs différentes. Si une épaisseur manque dans le tableau, il laisse la quantité vide pour cette ligne et le dit à Franck : une case vide vaut mieux qu'un chiffre inventé. Les temps par huisserie ne sont pas dans le skill : ils sont réglés par Franck dans le planning (onglet RÉGLAGES ATELIER), et c'est le planning qui calcule les heures.

> **À confirmer avant de construire le skill** : cette forme est celle que lit la prévision de charge au 09/12/2026 (temps moyen par huisserie selon son épaisseur). Si elle change, ce chapitre et le texte du chapitre 5 changent avec elle.

## 4. Ce que fait Franck, et ce que le skill fait ensuite

1. Franck ouvre « Nouvelle série » (tuile de l'appli, ou lien dans l'onglet RÉGLAGES ATELIER du planning) et saisit une ligne du tableau : chantier, type, semaine souhaitée, quantités, heures prévues s'il y en a.
2. L'appli affiche le numéro (`B0012`). Franck le reporte dans le tableau du skill, ou le lui dicte.
3. Le skill écrit alors ce numéro sur ses documents (fiche de fab, tableau de portes, bons de commande : clé `series` de `docs/contrat-commandes.md`).

Ce que le skill ne fait pas :
- il n'ouvre ni le Sheet « Planning Loué » ni le Drive de l'appli, et ne remplit pas « Nouvelle série » à la place de Franck ;
- il n'écrit aucun fichier `CHANTIERPRO - …` pour les séries ;
- il ne donne pas de numéro, et ne change pas un numéro déjà donné ;
- il n'envoie aucun mail.

**Si la saisie à la main devient trop longue** : la demande de numéro par programme du chapitre 6 (construite le 10/12/2026, éteinte par défaut). Tant qu'elle est éteinte, le skill ne prépare rien pour cela.

## 5. Texte prêt à transmettre (à coller dans le skill de LOUE TRAVAIL)

> **Séries d'atelier (contrat `contrat-series`, proposition du 09/12/2026).** Tu prépares les séries d'huisseries à partir du tableau de portes, mais tu ne crées jamais de série toi-même : le numéro d'une série est donné par l'appli ChantierPro (écran « Nouvelle série »), que Franck remplit. Pour chaque série, prépare une ligne de tableau avec : le chantier (numéro et nom), le type de série (pris dans la liste des types de l'atelier ; dis-le si tu hésites), la semaine souhaitée (`AAAA-Sxx`, vide si Franck ne l'a pas dite), les quantités sous la forme courte « nombre x épaisseur de cloison en mm », séparées par « + », les châssis à part (« 8x75 + 4x98 + 2 ch »), les heures prévues seulement si tu les connais par un document ou par Franck (sinon vide, jamais une estimation), et un repère pour reconnaître la série (bâtiment, niveau). Range ce tableau dans le dossier du chantier, à côté du tableau de portes, sous un nom qui ne commence pas par `CHANTIERPRO -`. Un numéro de série s'écrit avec la lettre B et quatre chiffres, sans tiret (`B0012`), quel que soit le type ; tu n'en inventes, n'en réserves et n'en devines aucun : tant que Franck ne te l'a pas donné, écris « n° à venir » ; quand il te le donne, reporte-le sur la fiche de fab, le tableau de portes et les bons de commande. Ne convertis pas les anciens numéros. N'ouvre jamais le Google Sheet ni le Drive de l'appli, n'envoie aucun mail, n'écris aucun fichier `CHANTIERPRO - …` pour les séries. Dans le doute sur une quantité ou une épaisseur, laisse la case vide et dis-le à Franck.

## 6. La demande de numéro par programme (construite le 10/12/2026, ÉTEINTE par défaut)

**En une phrase** : un petit programme du PC de Franck, `outils/serie_skill.py`, demande au serveur de l'appli de créer une série, exactement comme l'écran « Nouvelle série », et affiche le numéro reçu. Le skill lance ce programme ; il ne touche toujours ni au Google Sheet ni au Drive, et n'envoie aucun mail.

### Pourquoi cette forme (deux autres ont été écartées)

| Solution | Pourquoi oui / pourquoi non |
|---|---|
| **Une clé réservée à cette seule demande** (retenue) | la clé ne permet qu'une chose : créer une série. Elle ne donne accès à aucune fiche, aucun chantier, aucun compte. Le numéro revient tout de suite. Éteinte tant que la clé n'existe pas. |
| Un fichier déposé dans le Drive, lu toutes les 10 minutes (comme les commandes) | le numéro reviendrait trop tard : le skill en a besoin pour l'écrire sur la fiche de fab qu'il est en train de préparer. |
| Le mot de passe d'un conducteur rangé sur le PC | un mot de passe ouvre **tout** ce que le conducteur peut faire dans l'appli. Trop pour un programme. |

### Ce qui protège

- **Éteint par défaut** : sans la propriété `SERIES_CLE_SKILL` sur le serveur, la demande reçoit « pas en service », quoi qu'on envoie. Sans le fichier `_prive/serie-skill.json` sur le PC, le programme ne fait rien.
- **La clé** : 48 caractères tirés au hasard. Le serveur n'en garde qu'une empreinte. Elle n'est **jamais** dans le dépôt, jamais affichée par le programme, jamais dans une adresse. Elle apparaît à un seul endroit : le journal d'exécution de `genererCleSkill`, qui reste lisible quelques jours dans « Exécutions » de l'éditeur Apps Script (pour le compte Google de l'appli seulement).
- **Une clé fausse** reçoit la même réponse que « pas en service » ; la première de la journée est notée dans l'onglet Journal et Franck reçoit un mail d'alerte (un par jour au plus). C'est le **seul mail** que cette fonction peut faire partir, et seulement quand elle est allumée.
- **Les mêmes contrôles que « Nouvelle série », en plus sévère** : le chantier doit être écrit **exactement comme dans l'appli**, le type doit être dans la liste, la semaine s'écrit `AAAA-Sxx`.
- **30 numéros par jour au plus** pour le programme.
- **Pas de doublon** : la même demande (même chantier, même type, même semaine, même repère) rend le même numéro. Relancer après une coupure est sans danger. **Le repère est obligatoire** : deux séries différentes du même chantier, du même type et de la même semaine ont deux repères différents.
- **Les « voisines »** : la réponse donne les autres séries non annulées du même chantier, du même type et de la même semaine. S'il y en a, le skill les montre à Franck (le même besoin écrit autrement — « Bât. A » puis « Bat. A » — ferait un second numéro).
- **Une série annulée n'est jamais redonnée** : si Franck annule une série créée par le programme, la même demande est refusée (`SERIE_ANNULEE`). Pour la recréer : un autre repère.
- **Changer la clé secrète du serveur** (`changerCle`, qui déconnecte tous les téléphones) éteint aussi cette demande, et le dit.
- Dans le journal des séries, la ligne porte « (skill) » dans « Demandée par » et « Skill du PC » comme auteur : Franck la voit dans l'écran « Séries d'atelier » et peut l'annuler comme une autre.

### Allumer (Franck, une fois par environnement — d'abord sur TEST)

1. Éditeur Apps Script du serveur → choisir la fonction **`genererCleSkill`** → **Exécuter**. Le journal d'exécution montre la clé. (S'il dit « Refusé : une clé existe déjà », lance d'abord `eteindreCleSkill`.)
2. Sur le PC, dans le dossier `_prive` de **ton dossier principal `chantier-pro`** (celui d'où le skill lancera le programme : la clé et l'adresse du serveur sont lues dans le dossier où se trouve le programme), créer le fichier **`serie-skill.json`** avec ce contenu (la clé entre les guillemets) :
   `{ "environnement": "TEST", "cle": "la clé recopiée" }` — `"PRODUCTION"` pour le vrai serveur.
3. Essai sans rien envoyer : `python outils/serie_skill.py --chantier "NOM DU CHANTIER" --type "Huisseries" --semaine 2027-S05 --repere "essai" --essai` → une ligne qui montre la demande.
4. Essai réel sur TEST : la même commande sans `--essai` → `{"ok": true, "numero": "B00xx", …}` ; la série apparaît dans l'écran « Séries d'atelier » et dans l'onglet SÉRIES du planning de TEST. Annule-la ensuite depuis l'écran ; relancée, la même commande répond alors `SERIE_ANNULEE` (c'est voulu). **C'est cet essai qui prouve que le programme passe chez le vrai Google** : ici, il n'a tourné que contre un faux serveur.
5. `verifierConfig` dit « Numéro de série demandé par un skill : ALLUMÉ ».

**Éteindre** : fonction **`eteindreCleSkill`** dans l'éditeur (la clé ne marche plus), et supprimer le fichier `_prive/serie-skill.json`. **Changer de clé** : `eteindreCleSkill`, puis `genererCleSkill`, et recopier la nouvelle.

### La commande, et ce qu'elle répond

```
python outils/serie_skill.py --chantier "901 LES TILLEULS" --type "Huisseries" --semaine 2027-S05 --repere "Bât. A niveaux 1 et 2" --quantites "8x75 + 4x98" --heures 14
```

`--repere` est obligatoire ; depuis la v11.9, il sert aussi de **précision** de la série (colonne « Précision » de SÉRIES, montrée dans « Désignation » de PRÉVISION ATELIER) : écris-y le bâtiment, l'étage ou la zone, en 80 caractères au plus. `--quantites` et `--heures` sont facultatifs (mêmes règles qu'aux chapitres 2 et 3 : jamais une estimation maison). La réponse est **une ligne de JSON** (les accents y sont écrits `\u00e9` : c'est normal), avec `"environnement"` (`TEST` ou `PRODUCTION`) :

| Réponse | Ce que le skill fait |
|---|---|
| `{"ok": true, "numero": "B0012", "deja": false, …}` | il écrit `B0012` sur ses documents |
| `"deja": true` | cette série existait déjà (même demande) : même numéro, rien de créé en double. Il le **dit à Franck** s'il ne s'y attendait pas (ce n'était pas une relance) |
| `"voisines": ["B0010"]` | d'autres séries existent pour ce chantier, ce type et cette semaine : il les montre à Franck (un doublon ?) |
| `"environnement": "TEST"` | un numéro de la copie d'essai : il ne l'écrit **jamais** sur un vrai document |
| `"code": "SERIE_ANNULEE"` | Franck a annulé cette série : il ne la recrée pas de lui-même, il demande à Franck |
| `"code": "ETEINT"` ou `"INDISPONIBLE"` | la demande par programme n'est pas allumée : il revient aux chapitres 2 à 4 (tableau, « n° à venir ») |
| `"code": "CHANTIER_INCONNU"` / `"TYPE_INCONNU"` / `"DONNEES_INVALIDES"` | il n'insiste pas, ne devine pas : il montre le message à Franck |
| `"code": "PLAFOND"` | 30 séries aujourd'hui : il s'arrête et le dit à Franck |
| `"code": "PANNE"` / `"SERVEUR_OCCUPE"` | il relance **la même commande** une fois ; si ça échoue encore, il écrit « n° à venir » et le dit |
| `"code": "ACTION_INCONNUE"` | le serveur n'a pas encore cette fonction (ou le dossier du dépôt est en retard sur l'adresse du serveur) : il le dit à Franck |
| `"code": "REGLAGE"` | le fichier `_prive/serie-skill.json` est mal écrit : il le dit à Franck, sans l'ouvrir |

Code de sortie du programme : 0 = numéro reçu ; 1 = refus ou panne ; 2 = commande mal écrite ; 3 = éteint.

### Texte à ajouter au skill, seulement quand la demande par programme est allumée

> **Numéro de série par programme (contrat `contrat-series`, chapitre 6).** Quand Franck te dit que la demande par programme est allumée, tu peux obtenir toi-même le numéro d'une série : lance `python outils/serie_skill.py --chantier "<chantier, écrit exactement comme dans l'appli>" --type "<type de la liste>" --semaine <AAAA-Sxx> --repere "<bâtiment, niveau…>"` (ajoute `--quantites` et `--heures` seulement si tu les connais), depuis le dossier du dépôt de l'appli. Lis la ligne de JSON : si `ok` vaut `true`, le numéro est dans `numero` ; reporte-le sur tes documents — sauf si `environnement` vaut `TEST` (numéro d'essai : jamais sur un vrai document). Une seule demande par série ; le repère est obligatoire, et deux séries différentes du même chantier, du même type et de la même semaine ont deux repères différents ; garde le même repère, écrit pareil, si tu relances. Si `voisines` n'est pas vide, ou si `deja` vaut `true` alors que tu ne relançais pas, montre-le à Franck avant de continuer (un doublon ?). Tu ne lis jamais le fichier `_prive/serie-skill.json`, tu n'affiches jamais la clé, tu n'appelles jamais le serveur autrement que par ce programme. Si la réponse dit `ETEINT`, `INDISPONIBLE`, `PLAFOND`, `SERIE_ANNULEE`, `ACTION_INCONNUE`, `REGLAGE` ou un refus (`CHANTIER_INCONNU`, `TYPE_INCONNU`, `DONNEES_INVALIDES`), tu n'insistes pas et tu ne devines rien : écris « n° à venir » et montre le message à Franck. Tu ne crées une série que pour un tableau de portes que Franck t'a demandé de traiter, et tu lui donnes à la fin la liste des numéros obtenus.

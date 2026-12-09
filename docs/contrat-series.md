# Contrat « séries » : ce que prépare le skill « séries d'huisseries depuis le tableau de portes »

> **PROPOSITION du 09/12/2026 — rien n'est construit pour ce contrat, et rien n'a besoin de l'être.** Ce document dit ce que le futur skill de LOUE TRAVAIL prépare pour que Franck crée les séries d'atelier en quelques minutes. Il suit les mêmes principes que `docs/contrat-commandes.md` et `docs/contrat-skills.md`.
> Le texte à transmettre au skill est au chapitre 5.

## En deux minutes

- **Le skill ne crée pas de série lui-même.** Le numéro d'une série (`B0012`) est donné par l'appli, par l'écran **« Nouvelle série »** : c'est le seul endroit qui tient le compteur. Un numéro inventé ailleurs ferait un doublon.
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

**Plus tard, peut-être** : si la saisie à la main devient trop longue, un contrat de dépôt pourra être étudié (un fichier par série, lu par les programmes, comme pour les commandes). Ce n'est ni décidé ni construit : le skill ne doit rien préparer pour cela.

## 5. Texte prêt à transmettre (à coller dans le skill de LOUE TRAVAIL)

> **Séries d'atelier (contrat `contrat-series`, proposition du 09/12/2026).** Tu prépares les séries d'huisseries à partir du tableau de portes, mais tu ne crées jamais de série toi-même : le numéro d'une série est donné par l'appli ChantierPro (écran « Nouvelle série »), que Franck remplit. Pour chaque série, prépare une ligne de tableau avec : le chantier (numéro et nom), le type de série (pris dans la liste des types de l'atelier ; dis-le si tu hésites), la semaine souhaitée (`AAAA-Sxx`, vide si Franck ne l'a pas dite), les quantités sous la forme courte « nombre x épaisseur de cloison en mm », séparées par « + », les châssis à part (« 8x75 + 4x98 + 2 ch »), les heures prévues seulement si tu les connais par un document ou par Franck (sinon vide, jamais une estimation), et un repère pour reconnaître la série (bâtiment, niveau). Range ce tableau dans le dossier du chantier, à côté du tableau de portes, sous un nom qui ne commence pas par `CHANTIERPRO -`. Un numéro de série s'écrit avec la lettre B et quatre chiffres, sans tiret (`B0012`), quel que soit le type ; tu n'en inventes, n'en réserves et n'en devines aucun : tant que Franck ne te l'a pas donné, écris « n° à venir » ; quand il te le donne, reporte-le sur la fiche de fab, le tableau de portes et les bons de commande. Ne convertis pas les anciens numéros. N'ouvre jamais le Google Sheet ni le Drive de l'appli, n'envoie aucun mail, n'écris aucun fichier `CHANTIERPRO - …` pour les séries. Dans le doute sur une quantité ou une épaisseur, laisse la case vide et dis-le à Franck.

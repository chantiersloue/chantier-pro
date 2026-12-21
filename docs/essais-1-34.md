# Planning 1.34 — recollage, essais et retour arrière

> Pour Franck, 21/12/2026. Compte 10 à 15 minutes.
> La 1.34 contient la 1.33 (une ligne sur deux en gris très clair) : tu peux passer directement de la 1.32 à la 1.34.
> Ce document est public : aucun vrai nom ici.

## Ce qui change

**Dans les onglets de semaine, les gars de la POSE sont rangés par véhicule** (colonne A), et plus par ordre alphabétique :

1. les véhicules dans l'ordre de leur numéro : N°1, N°2, N°3… N°10 (l'ordre des nombres) ;
2. puis les véhicules sans numéro, par ordre alphabétique ;
3. puis les gars sans véhicule.

Dans chaque véhicule : **le chef d'équipe d'abord**, puis les autres par ordre alphabétique.

- Le numéro d'un véhicule est le nombre écrit après « N° » ; sans « N° », c'est le premier nombre de son nom (« Fourgon 3 » = 3).
- Le véhicule qui compte est celui de la **colonne A**. Le « véhicule du jour » ne change pas l'ordre.
- Chaque gars est déplacé d'un bloc : son nom, son véhicule, ses cinq jours et sa ligne « véhicule du jour ».
- **La partie ATELIER ne change pas** (ordre alphabétique, comme avant).

**Le chef d'équipe se note dans l'onglet SALARIÉS, colonne H** : une case à cocher « Chef d'équipe (pose) » en face de chaque gars. La colonne est ajoutée toute seule au premier « Vérifier la semaine ». Elle suit le gars s'il change de véhicule. Tu peux cocher deux chefs dans le même véhicule : ils sont tous les deux en tête.

**Quand les gars sont-ils rangés ?**

| Moment | Rangés ? |
|---|---|
| « Créer la semaine suivante » | oui, la nouvelle semaine seulement |
| « Vérifier la semaine » (menu ou case) | oui |
| « Ajouter un gars », « Renfort à l'atelier » | oui (ces menus rangeaient déjà par ordre alphabétique) |
| une frappe dans une case | jamais |
| la nuit | jamais |

**Une semaine déjà publiée n'est pas rangée** (ton choix du 21/12). Tant que son état dit « Publié le … », « Vérifier la semaine » garde l'ordre des gars et le dit dans ses remarques. Elle est rangée dans deux cas :

- sa case « Publier » est cochée (elle va être publiée de nouveau) ;
- son état dit « ⚠ Modifié depuis la publication » (il faut la republier de toute façon).

## A. Recoller

1. Nomme la version actuelle du Sheet : *Fichier → Historique des versions → Nommer la version actuelle*, « avant 1.34 ».
2. Projet **publication** : efface tout, colle `A-COLLER-PLANNING\2-Programme-de-publication.gs`, empreinte `5b812ac05b`, Ctrl+S.
3. Projet du **planning**, tout de suite après : `1-Programme-du-planning.gs`, empreinte `2edd501bee`, Ctrl+S.
4. F5 sur le planning. Menu *À propos* : **Planning Loué 1.34**.
5. Lance `verifierPublication`, puis le menu **Vérifier l'atelier** (il pose les lignes pâles de la 1.33, si ce n'est pas déjà fait).

Si tu n'as pas encore recollé la 1.32 ou la 1.31, fais aussi leurs étapes (`docs/essais-1-32.md`, `docs/essais-1-31.md`).

## B. Les essais, juste après

Fais-les sur une semaine **pas encore publiée** (la semaine prochaine, par exemple).

| | Tu fais | Tu dois voir |
|---|---|---|
| 1 | Avant de commencer, note sur un papier, pour deux gars de véhicules différents : leurs chantiers du lundi et du mardi, et leur « véhicule du jour » s'il y en a un | — |
| 2 | Menu **Vérifier la semaine** | Une remarque dit que la colonne H « Chef d'équipe (pose) » est ajoutée dans SALARIÉS. Les gars sont par véhicule : N°1, N°2… ; dans chaque véhicule, par ordre alphabétique (aucun chef n'est encore coché). |
| 3 | Regarde tes deux gars | Chacun a **ses** chantiers et **sa** ligne « véhicule du jour » juste dessous. La partie ATELIER n'a pas changé. |
| 4 | Onglet **SALARIÉS** : coche « Chef d'équipe » pour le chef de chaque véhicule | La colonne D (compte de l'appli) n'a pas changé. |
| 5 | Reviens à la semaine, **Vérifier la semaine** | Chaque chef est en tête de son véhicule. Plus de remarque sur la colonne H. |
| 6 | Ouvre une semaine **publiée** (état « Publié le … »), celle de cette semaine ou une suivante, **Vérifier la semaine** | Les gars **ne bougent pas**. Une remarque dit : « Les gars de la pose ne sont pas rangés par véhicule : cette semaine est publiée… ». L'état reste « Publié le … ». |
| 7 | Dans une case de la pose, tape un numéro de chantier ; dans une case de l'atelier, tape une tâche | Complétés comme d'habitude, sans attente. La frappe passe maintenant par un verrou : c'est l'essai que je ne peux pas faire sans le vrai Google. Si une frappe n'est plus complétée, ou seulement après plusieurs secondes, dis-le-moi. |
| 8 | Au prochain **Créer la semaine suivante** | La nouvelle semaine est rangée dès sa création ; la semaine de départ n'a pas bougé. |

Si une case d'un gars se retrouve chez un autre, ne tape plus rien, et dis-le-moi : *Fichier → Historique des versions → « avant 1.34 »* te rend l'onglet.

## C. Retour arrière vers la 1.33

1. Recolle la **publication 1.33** (empreinte `5fdbcd19b1`) : ouvre [ce fichier](https://github.com/chantiersloue/chantier-pro/blob/c03abed000d565839bedbeea84b094c50cbaa16c/A-COLLER-PLANNING/2-Programme-de-publication.gs), bouton *Copy raw file*, colle, Ctrl+S.
2. Recolle le **planning 1.33** (empreinte `a607613937`) : [ce fichier](https://github.com/chantiersloue/chantier-pro/blob/c03abed000d565839bedbeea84b094c50cbaa16c/A-COLLER-PLANNING/1-Programme-du-planning.gs), même geste.
3. F5, *À propos* = **Planning Loué 1.33**.

Il n'y a pas de menu à lancer. Recolle bien les deux programmes. Les semaines gardent l'ordre où elles sont ; le prochain « Vérifier la semaine » de la 1.33 les remet par ordre alphabétique, chaque gars avec ses cases. La colonne H de SALARIÉS reste, sans gêne : tu peux la vider à la main.

Attention à une semaine **rangée puis publiée** en 1.34 : le premier « Vérifier la semaine » (ou « Affiche A3 ») de la 1.33 la remet par ordre alphabétique, et elle passe « ⚠ Modifié depuis la publication ». Recoche « Publier ».

## À savoir

- **Une note posée sur une case** (clic droit → Insérer une note) suit son gars. Ce qui est tapé **à droite du tableau** (colonne I et suivantes) et une ligne masquée ne suivent pas : ils restent à leur numéro de ligne.
- **Une frappe pendant qu'une commande tourne** (« Vérifier la semaine », un menu) attend la fin de la commande avant d'être complétée, 8 secondes au plus. C'est voulu : sans cela, elle pourrait compléter la case d'un autre gars pendant que les lignes changent de place.
- **N'étire pas les cases à cocher de la colonne H** vers le bas, sous le dernier gars : un nouveau gars serait noté tout en bas de l'onglet.
- **Une semaine passée et publiée** n'est pas rangée, sans remarque : elle ne se republie pas.
- **Pour ranger une semaine publiée** : coche « Publier », puis lance tout de suite « Vérifier la semaine ». Elle est rangée, puis publiée de nouveau dans les 10 minutes. Si la publication passe avant ton « Vérifier », recommence.
- **Une semaine publiée où tu ajoutes un gars** (menu « Ajouter un gars ») est rangée : elle a changé, il faut la republier de toute façon.
- **Un véhicule changé à la main en colonne A** : le gars ne bouge pas tout de suite. Il rejoint son nouveau véhicule au prochain « Vérifier la semaine ».
- **Si la colonne H de SALARIÉS porte déjà autre chose**, rien n'y est écrit et une remarque te le dit. Les gars sont alors par ordre alphabétique dans chaque véhicule.
- **Sans case à cocher**, un « x » ou « oui » tapé en colonne H marche aussi.
- **Le nom du chef** doit être écrit pareil dans SALARIÉS et dans la semaine (les majuscules et les accents ne comptent pas).
- **« N°1 », « N° 1 » et « N°01 »** sont le même véhicule. « N°1 bis » est un autre véhicule, rangé juste après.
- **Un véhicule sans « N° »** est rangé d'après le premier nombre de son nom : une immatriculation « AB-123-CD » compte pour 123.

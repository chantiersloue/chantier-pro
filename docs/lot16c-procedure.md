# Lot 16 C1 + C2 — Le suivi unique des commandes et l'onglet FOURNISSEURS : procédure de déploiement et d'essai

> Pour Franck. Tout se passe dans le Sheet « Planning Loué ». **L'appli des poseurs, son serveur et ses mails ne changent pas.**
> **Aucun programme n'envoie quoi que ce soit à un fournisseur.**
> Construit et testé contre le faux Google seulement : **rien n'a encore tourné chez Google**. D'abord le planning TEST, puis le vrai.
> Il faut que le lot 16 A et B (les séries d'atelier) soit déjà installé dans le planning : ce lot s'appuie sur les onglets SÉRIES et RÉGLAGES ATELIER.

## Ce qui change, en clair

- **Cinq onglets de plus** : **COMMANDES** (le suivi : une ligne par commande, toutes familles), **À COMMANDER**, **CDE À RECEVOIR**, **CDE REÇUES** (trois listes par formule, rien à y écrire) et **FOURNISSEURS**.
- Dans **RÉGLAGES ATELIER** : deux cases à cocher par type (« ce type demande une commande de portes / de vitrage »), la liste des **familles** de commandes, et le délai de l'alerte « à envoyer ».
- Dans **SÉRIES** : les deux colonnes « Commande portes » et « Commande vitrage » reçoivent un rappel court écrit par le programme (« ▸ ARC reçu S02 », « ⚠ en retard S46 »). Ce que tu y tapes toi-même n'est jamais effacé.
- À droite de chaque semaine : deux colonnes « Cde portes » et « Cde vitrage ».
- Le mode d'emploi est dans `docs/guide-planning.md`, chapitre « Les commandes ».

## Étape 0 — l'essai préalable (5 minutes, quand tu veux)

Le faux Google de mes tests ne calcule pas les formules : seul Google peut dire s'il accepte les fonctions que j'utilise. Cet essai ne touche à rien.

1. Dans le planning **TEST**, crée un onglet vide, nomme-le `ESSAI`.
2. Tape ces cases (lignes 1 à 3, colonnes A à E), puis les lignes 5 et 6 :

| | A | B | C | D | E |
|---|---|---|---|---|---|
| 1 | H-0012 | Portes | commandée | \|H-0012\|H-0013\| | Type 1 |
| 2 | H-0013 | Vitrage | annulée | | Type 2 |
| 3 | A-0003 | Portes | à commander | | Type 1 |
| 5 | Type 1 | ☑ | | | |
| 6 | Type 2 | ☐ | | | |

   Pour B5 et B6 : sélectionne les deux cases, menu *Insertion → Case à cocher*, puis coche B5 seulement.

3. Colle ces cinq formules :

| Case | Formule | Tu dois voir |
|---|---|---|
| F1 | `=IFNA(CHOOSECOLS(SORT(FILTER(A1:C3;C1:C3<>"annulée");1;TRUE);1;3);"(aucune)")` | deux lignes : « A-0003, à commander » puis « H-0012, commandée » |
| F5 | `=COUNTIFS(D1:D3;"*\|"&A2&"\|*";C1:C3;"<>annulée")` | le chiffre **1** |
| F7 | `=IFNA(FILTER(A1:A3&" "&B1:B3;A1:A3<>"");"")` | trois lignes : « H-0012 Portes », « H-0013 Vitrage », « A-0003 Portes » |
| F11 | `=IFNA(FILTER(A1:A3;COUNTIFS(D1:D3;"*\|"&A1:A3&"\|*";C1:C3;"<>annulée")=0);"(aucune)")` | une seule ligne : « A-0003 » (la seule série qu'aucune commande ne porte) |
| F13 | `=IFNA(FILTER(A1:A3;COUNTIFS(A5:A6;E1:E3;B5:B6;TRUE)>0);"(aucune)")` | deux lignes : « H-0012 » et « A-0003 » (les séries dont le type a sa case cochée) |

(Dans les formules, le caractère entre les guillemets et les étoiles est la **barre verticale**, AltGr + 6. Ne recopie pas la barre oblique inversée qui peut apparaître devant elle dans ce document.)

4. Dis-moi ce que tu vois. Une case qui affiche `#ERROR!`, `#NAME?` ou `#N/A` : copie-moi son message, je corrige avant la livraison. Puis supprime l'onglet `ESSAI`.

## Étape A — le planning TEST

1. **Recoller les deux programmes** (comme pour le lot 16 B) :
   - `A-COLLER-PLANNING/1-Programme-du-planning.gs` → dans le planning TEST : *Extensions → Apps Script*, tout sélectionner (Ctrl+A), coller, enregistrer (Ctrl+S) ;
   - `A-COLLER-PLANNING/2-Programme-de-publication.gs` → dans le projet de publication de TEST, de la même façon.
2. Recharge le planning (F5). Menu **Planning Loué → À propos** : tu dois lire « Commandes d'atelier 2.0 — Fournisseurs 1.0 ».
3. Menu **Planning Loué → Installer les commandes d'atelier (une seule fois)**.
   - Une question s'affiche : « N série(s) en cours n'ont pas de ligne de commande : les marquer « sans » ? ». Réponds **Oui** : sans cela, toutes les séries déjà en cours sortiraient dans À COMMANDER. Tu effaceras ensuite « sans » (onglet SÉRIES, colonnes « Commande portes » et « Commande vitrage ») sur les quelques séries réellement à commander.
   - « sans » n'est écrit que dans une case **vide**. Une série où tu avais déjà noté quelque chose dans ces colonnes (« cdé le 12/11 ») garde ta note et **reste dans À COMMANDER** : si elle est déjà commandée, remplace ta note par `sans`, ou crée sa ligne dans COMMANDES.
   - Si l'installation s'arrête sur une erreur : relance la même commande, elle reprend ce qui manque (et repose la question). Quand elle est allée au bout, la case X1 de COMMANDES dit « Installé le … ».
   - Le bilan liste ce qui a été créé. Une ligne qui commence par ⚠ : copie-la-moi.
4. **RÉGLAGES ATELIER** : relis les cases « Commande de portes » et « Commande de vitrage » de chaque type (colonnes H et I), et la liste des familles (colonne K). « Portes » et « Vitrage » doivent garder ces deux noms.
5. **FOURNISSEURS** : ouvre le fichier `_prive\analyse-huisseries\FOURNISSEURS-a-coller.xlsx` (sur ton PC ; il n'est pas dans le dépôt). **Relis-le ligne par ligne** : il vient de mails, il peut contenir autre chose que des fournisseurs — supprime ce qui n'a rien à y faire, corrige les familles. Puis copie les lignes (sans la ligne de titres) et colle-les dans l'onglet FOURNISSEURS, case A2, avec **Ctrl+Maj+V** (« valeurs seulement »). N'utilise pas *Fichier → Importer* : il pourrait remplacer l'onglet.

## Étape B — tes essais sur TEST (10 minutes)

**Avant de commencer** : choisis une série en cours pour l'essai (ici « H-0012 » ; prends un de tes numéros). Dans l'onglet SÉRIES, **efface « sans »** dans sa case « Commande portes » (l'installation vient de l'y écrire) : sinon elle n'apparaîtra pas dans À COMMANDER, et le rappel « ▸ ARC reçu » ne s'écrira pas dans sa case.

| N° | Tu fais | Tu dois voir |
|---|---|---|
| 1 | Dans COMMANDES, ligne 2, colonne **Série(s)** : tape `h12` (le numéro de ta série d'essai) | « H-0012 », le chantier « N° NOM », la famille, le besoin, l'état **à commander** ; l'alerte **à envoyer** si le besoin est dans moins de 4 semaines |
| 2 | Onglet **À COMMANDER** | la ligne dans « BONS PRÊTS, PAS PARTIS » ; la série toujours dans « PORTES À COMMANDER » |
| 3 | Colonne **Commandée le** : tape `a` | la date du jour ; état **commandée** ; la série a quitté « PORTES À COMMANDER » ; la ligne est dans CDE À RECEVOIR |
| 4 | Colonne **Livraison (ARC)** : tape `2` | « 2027-S02 » (l'année est trouvée seule) ; état **ARC reçu** ; l'alerte **après le besoin** si c'est le cas ; dans SÉRIES, « ▸ ARC reçu S02 » |
| 5 | Ligne 3, colonne **Fournisseur** : choisis un fournisseur qui n'a qu'une famille | la famille se remplit seule |
| 6 | Même ligne : chantier `901` (un numéro de ta liste), besoin `50`, un résumé | « 901 NOM », et la semaine 50 avec son année (« 2026-S50 » en décembre 2026) |
| 7 | Même ligne : **Reliquat** = « 5 panneaux » | état **reçue partiellement** |
| 8 | Coche **Reçu** | la date « Reçue le » ; état **reçue** ; la ligne passe dans CDE REÇUES |
| 9 | Décoche **Reçu** (un clic sur cette seule case) | la date s'efface, l'état revient. **Si la date ne s'efface pas, dis-le-moi** (c'est un point que seul Google peut trancher) ; en attendant, efface-la à la main |
| 10 | Menu **Vérifier l'atelier (séries, commandes)** | un résumé des commandes, et la liste de ce qui est à regarder. **Si une ligne dit qu'une liste « n'affiche pas la même liste que le calcul », « N ligne(s) affichée(s), M d'après le calcul » ou « affiche une erreur » : copie-la-moi** (c'est le contrôle des cinq formules). Si elle dit à chaque fois qu'une formule « avait été effacée ou cassée ; elle est remise » alors que tu n'as touché à rien : copie-la-moi aussi |
| 11 | Onglets CDE À RECEVOIR et CDE REÇUES | aucune case `#ERROR!`, `#REF!` ou `#NAME?` |

Une commande d'essai se supprime en vidant ses cases (sélectionne la ligne, touche Suppr) : le programme retire l'état tout seul.

## Étape C — le vrai planning (seulement après ton accord)

1. Les mêmes gestes que l'étape A, dans le vrai planning et le vrai projet de publication.
2. **Les commandes en cours de l'ancien Excel** (celles qui ne sont pas encore reçues) : recopie-les à la main dans COMMANDES, en collant les valeurs (Ctrl+Maj+V), colonne par colonne :

| Dans l'ancien Excel | Dans COMMANDES |
|---|---|
| la date de la commande | Commandée le |
| le fournisseur | Fournisseur |
| le numéro de série | Série(s) (« H12 » suffit ; plusieurs : « H12 H13 ») |
| ce qui est commandé | Résumé |
| le numéro de commande du fournisseur | N° cde fournisseur |
| la date de l'ARC | ARC reçu le |
| le délai ou la semaine de livraison | Livraison (ARC) (« 2 » ou « 2027-S02 ») |
| le numéro de BL | N° BL |

   Les commandes déjà reçues restent dans l'Excel, qui devient une archive : ne les recopie pas.
3. Préviens le chef d'atelier : c'est dans COMMANDES qu'on note désormais une commande, plus dans l'Excel.

## Retour arrière

Rien n'est détruit par ce lot. Pour revenir en arrière : recolle les deux programmes d'avant (branche `lot-16`). Les onglets COMMANDES, À COMMANDER, CDE À RECEVOIR, CDE REÇUES et FOURNISSEURS restent, avec leurs données, mais ne sont plus calculés ; tu peux les garder ou les supprimer à la main.

## Si quelque chose ne va pas

| Tu vois | Ce que ça veut dire, quoi faire |
|---|---|
| « Un onglet COMMANDES existe déjà, mais ce n'est pas celui du programme » | un autre onglet porte ce nom : renomme-le (« COMMANDES ancien »), relance l'installation |
| Une liste affiche `#ERROR!` | la formule n'est pas acceptée par Google : copie-moi le message de la case |
| Une liste affiche `#REF!` | quelque chose a été tapé dans la liste, sous la formule : efface-le ; sinon lance **Vérifier l'atelier**, qui remet la formule |
| L'état ou l'alerte ne bougent plus | la ligne de titres de COMMANDES a été modifiée : un message en bas à droite, et **Vérifier l'atelier**, disent quelle case et quel titre remettre (les 23 titres sont aussi dans le guide) |
| Des lignes ont disparu de COMMANDES | elles sont masquées (reçues ou annulées depuis 15 jours) : menu **Afficher toutes les commandes** |
| « semaine à vérifier » | la semaine tapée est impossible (« 53 » une année sans semaine 53) ou trop loin de la date de commande : écris-la en entier, « 2027-S02 » |

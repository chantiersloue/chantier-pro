# Lot 17 — L'atelier, suite : prévision de charge, délais des fournisseurs, point du lundi, vue « Atelier », boîte des commandes (C3)

> **Plan du 08/12/2026.** Commande de Franck du 08/12 (9 points). Tout se construit sur des branches, contre le faux Google ; **rien sur TEST ni en production sans Franck**. Ce lot se pose par-dessus le lot 16 (séries) et le lot 16 C (commandes), qui ne sont encore installés nulle part : la disposition des zones peut donc encore bouger sans rien casser.
> Ce fichier est public : aucun nom réel, aucun chiffre tiré des classeurs privés.

## 1. Ce que Franck a demandé (résumé)

1. **Prévision de charge de l'atelier** (primordial) : pour chaque série, des heures prévues et un nombre de jours ; deux façons de calculer au choix par série (temps de la fiche de fab, ou nombre d'huisseries de chaque épaisseur × le temps moyen de cette épaisseur — décision du 09/12/2026 : plus de temps fixe par série) ; heures par jour réglables ; affichage dans « À planifier » et, à droite de chaque semaine, le total prévu par gars et pour l'atelier, comparé aux jours disponibles (absences comprises). **Une aide pour étaler, pas un juge** : aucune alerte bloquante, c'est Franck qui place les jours.
2. **Délais habituels des fournisseurs** : par fournisseur et par famille ; proposés comme semaine de livraison prévue (modifiable) ; une commande qui dépasse son délai habituel se voit.
3. **Point atelier du lundi** : un mail à Franck, lundi 7 h, court, seulement ce qui demande une action, avec le lien vers le Sheet ; un réglage pour l'allumer et l'éteindre.
4. **Vue « Atelier » dans chaque chantier de l'appli** : pour les poseurs, lecture seule, lisible hors réseau.
5. **C3** : la boîte par laquelle les skills déposent une commande ou un ARC (contrat `docs/contrat-commandes.md`).
6. Une seule séance d'essais et un ordre de mise en service.

Hors de ce plan (faits à part) : les fichiers de départ du « jour 1 » (préparés dans le dossier privé, relus par Franck avant collage) ; le retrait du bouton « Saisir les 3 cotes » (groupe B).

## 2. La prévision de charge

### 2.1 Les données : six colonnes de plus à la fin de SÉRIES

| Col. | Titre | Qui écrit |
|---|---|---|
| 19 | Heures prévues (fiche de fab) | l'appli quand la fiche les porte, sinon Franck ou le chef d'atelier |
| 20 | Quantités par épaisseur (forfait) | l'appli, d'après la fiche de fab (quantités GP + DP de chaque ligne, regroupées par épaisseur Pd), ou à la main : « 8x75 + 4x98 + 2 ch » (« 3x? » : épaisseur illisible sur la fiche) |
| 21 | Calcul des heures | choix : « fiche » ou « forfait » ; vide = automatique |
| 22 | Heures (prévision) | le programme |
| 23 | Jours (prévision) | le programme |
| 24 | Jours placés | le programme |

**Pourquoi à la fin** : les 18 premières colonnes sont partagées avec le serveur de l'appli (un test compare les deux listes) ; on n'y touche pas. Les nouvelles colonnes ont leur propre liste (`SR_P`), recopiée côté appli pour les deux seules qu'elle écrit (19 et 20).

**Règle du calcul** (une seule fonction, sans service de Google, testée) :
- « fiche » : les heures de la colonne 19 ;
- « forfait » : pour chaque épaisseur, quantité × heures par huisserie de sa tranche (« jusqu'à 75 mm », « jusqu'à 98 »…, « et plus »), plus les châssis × la ligne « châssis ». Une épaisseur qui manque ou une tranche sans heures : rien n'est calculé (pas de somme partielle), et la raison est écrite ;
- vide (automatique) : la fiche si elle a des heures, sinon le forfait s'il est calculable ;
- rien de calculable : les cases restent vides et la série est comptée « sans heures prévues » (jamais de chiffre inventé) ;
- jours = heures ÷ heures par jour, arrondis au demi-jour supérieur.

**Réglages** (onglet RÉGLAGES ATELIER, colonnes libres à droite) : « heures de travail par jour » (valeur de départ neutre : 7) et la table des **temps par épaisseur d'huisserie** (colonnes R et S) : « Épaisseur (Pd) : jusqu'à … mm » | « Heures par huisserie ». Le programme pose trois tranches (75, 98, 128), la ligne « et plus » et la ligne « châssis », **sans heures** : tant que Franck n'a pas écrit ses valeurs, le forfait ne calcule rien. Les tranches et les heures se changent à la main. Les valeurs de départ de Franck sont dans un fichier privé (jamais dans le dépôt, qui est public).

| Choix | Retenu | Écarté, et pourquoi |
|---|---|---|
| Qui calcule | **le programme** (aux mêmes moments que le calcul des états : frappe dans l'atelier, frappe dans SÉRIES, « Vérifier l'atelier », nuit) | des formules dans SÉRIES : l'appli ajoute des lignes en bas, une formule par ligne serait à recopier, et lire « 12 hsn + 4 hlc » en formule est illisible pour un débutant |
| Temps de la fiche | **un champ facultatif « Temps prévu (heures) » ajouté à la fiche de fabrication de l'appli**, écrit par le serveur dans la colonne 19 (les 4 endroits : modèle, écran, aperçu PDF, serveur) ; modifiable ensuite dans le Sheet | saisie dans le Sheet seulement : la demande dit « saisis sur la fiche de fab » |
| Forfaits | **table de tranches d'épaisseur réglable + quantités « 8x75 + 4x98 »** (09/12) | un temps fixe par série ou par code de tâche (première version, abandonnée : le temps dépend surtout de l'épaisseur) |

### 2.2 L'affichage

- **« À planifier »** (à droite de chaque semaine) passe de 4 à 6 colonnes : N°, Chantier, Type, Souhaitée, **Heures, Jours**. Deux formules côte à côte, triées de la même façon (`SORT(FILTER(…); FILTER(colonne souhaitée…); TRUE)`) : uniquement des fonctions anciennes de Google Sheets. « Séries de la semaine » et les deux cases de commande sont décalées de deux colonnes (constantes `SR_S`, rien d'installé à déplacer).
- **« CHARGE DE L'ATELIER (prévision) »**, plus à droite, écrite par le programme (des valeurs, pas des formules) : une ligne par gars de l'atelier — Prévu (h), Prévu (j), Disponible (j), Reste (j) —, une ligne « Atelier (total) », puis « À planifier » (heures et jours des séries souhaitées pour cette semaine ou avant, pas encore placées) et, s'il y en a, le nombre de cases comptées sans heures. **Aucune couleur d'alerte, rien de bloquant.**

**Comment la charge est comptée** :
- les heures d'une série sont **réparties à parts égales sur toutes ses cases placées** (un gars, un jour). Une série de 35 h placée sur 5 cases pèse 7 h par case ; placée sur 2 cases seulement, 17,5 h par case : le manque de jours se voit dans « Reste », sans alerte. « Jours placés » (colonne 24) se compare à « Jours (prévision) » ;
- une case qui porte deux séries compte pour une demi-journée de chacune ;
- une série placée **sans heures prévues** compte une journée par case (une demi si la case est partagée) et est dénombrée à part ;
- une case de l'atelier occupée par autre chose qu'une série ou une absence (un chantier, « Bureau »…) compte comme une journée prise ;
- **disponible** = 5 jours moins les absences écrites dans le planning (« ½ Congés » = une demi-journée ; un jour férié est une absence) ;
- pour une série commencée depuis longtemps, les semaines plus anciennes sont relues seulement si la série y était placée (la colonne « Semaines prévues » les garde) ; un onglet déjà rangé dans l'historique n'est plus compté.

| Choix | Retenu | Écarté |
|---|---|---|
| Répartition | **parts égales sur les cases placées** | compter seulement les cases (sans heures) : ne dit pas si 2 jours suffisent pour 35 h |
| Zone « charge » | **valeurs écrites par le programme**, réécrites seulement si elles changent | formules : il faudrait lire les cases de texte du planning en formule (illisible, fragile) |

**Temps de Google** : la zone est calculée avec les semaines déjà relues pour les états (aucune lecture de plus, sauf semaines anciennes d'une série en cours) ; au plus une écriture par semaine dont la charge change. À mesurer sur TEST (objectif : moins d'une seconde de plus par frappe).

**Garde-fous** : la prévision ne peut jamais empêcher le calcul des états (elle tourne après, dans un bloc protégé) ; une case remplie par Franck (colonnes 19 à 21) n'est jamais écrasée par le programme du planning ; l'appli n'écrit les colonnes 19 et 20 qu'à la création de la ligne.

## 3. Les délais habituels des fournisseurs

- **Où** : la colonne « Délai habituel (semaines) » de FOURNISSEURS existe déjà. Elle accepte **un nombre** (« 6 ») ou **un délai par famille** (« Portes 6, Vitrage 3 »). Les valeurs de départ, calculées sur les commandes passées (date de commande → semaine de livraison de l'ARC, médiane par fournisseur et par famille, avec le nombre de commandes qui a servi), sont dans le fichier de départ privé que Franck relit.
- **Dans COMMANDES**, une colonne de plus à la fin : **« Livraison prévue (délai habituel) »**. Le programme y propose `semaine de la commande + délai` dès que « Commandée le » est rempli, que le fournisseur a un délai pour cette famille, et que la case est vide. **Modifiable** : une case remplie n'est jamais écrasée ; vidée, elle est proposée de nouveau.
- **Ce qui se voit** (colonne « Alerte », après les alertes existantes, sans rien bloquer) : **« délai habituel dépassé »** quand la commande n'est ni reçue ni annulée, sans semaine d'ARC, et que la semaine prévue est passée ; **« plus long que d'habitude »** quand l'ARC annonce une semaine postérieure à la semaine prévue. La semaine de l'ARC, quand elle existe, fait toujours foi pour « en retard » et pour « série placée avant sa livraison » ; sans ARC, la semaine prévue sert pour ce dernier contrôle, **marquée incertaine (« ? »)**.

| Choix | Retenu | Écarté |
|---|---|---|
| Où proposer | **une colonne à part** | pré-remplir « Livraison (ARC) » : mélangerait une estimation et l'engagement du fournisseur, et ferait croire qu'un ARC est arrivé |

## 4. Le point atelier du lundi

- **Qui envoie** : le programme de publication (le seul qui tourne sans personne). **Pas de nouvelle minuterie** : le passage des 10 minutes regarde si on est lundi après 7 h (heure de Paris) et si le point de cette semaine n'est pas encore parti ; un envoi raté est retenté au passage suivant (3 essais), puis abandonné jusqu'au lundi d'après.
- **À qui** : une seule adresse, lue dans une **propriété du script** du programme de publication (`POINT_ATELIER_MAIL`), jamais dans le dépôt ni dans le Sheet (le Sheet est partagé : une adresse modifiable par tous enverrait le point à n'importe qui). Sans adresse : rien n'est envoyé, « Vérifier » le dit.
- **Allumer / éteindre** : une case de RÉGLAGES ATELIER (« oui » / « non », **« non » au départ**).
- **Contenu** (texte simple, une ligne par chose, 15 lignes au plus par rubrique puis « et N autres ») : fiches à valider ; séries à planifier (avec heures et jours, ou « heures non prévues ») ; commandes en retard ; ARC manquants ; arrivages de la semaine (semaine d'ARC ; ceux qui ne reposent que sur le délai habituel sont marqués « incertain ») ; séries placées avant l'arrivée de leur matériel. Une rubrique vide n'est pas écrite ; rien à signaler : un mail d'une ligne (le silence voudrait dire « panne »). Le lien du Sheet à la fin. Une valeur illisible est dite « à vérifier », jamais devinée.
- **Aperçu sans mail** : une commande du menu du planning (« Point atelier : aperçu ») montre le même texte dans une fenêtre ; c'est elle qu'on essaie d'abord.
- **⚠ Nouvelle autorisation Google** : le programme de publication n'envoyait aucun mail. L'envoi demande à Franck d'**accepter une autorisation de plus** (« envoyer des mails en votre nom ») la première fois. Quota : 1 destinataire par semaine sur 100 par jour.

| Choix | Retenu | Écarté |
|---|---|---|
| Déclenchement | **dans le passage des 10 minutes** | une minuterie hebdomadaire : une de plus à poser, et un passage raté n'est pas rattrapé |
| Adresse | **propriété du script** | case du Sheet (modifiable par tous) ; adresse du compte (autorisation supplémentaire) |

## 5. La vue « Atelier » dans chaque chantier de l'appli

- Une tuile **« Atelier »** dans l'écran du chantier ouvre `atelier.html?chantier=…` : les séries du chantier, en lecture seule, avec leur état dit simplement — **à faire** (à planifier), **planifiée semaine N**, **en cours**, **prête à charger** (faite) — ; les séries « à valider » et annulées ne sont pas montrées ; les séries faites restent visibles 30 jours.
- **Serveur** : une action de lecture qui lit le registre SÉRIES du planning (le serveur y écrit déjà), filtre sur le chantier, et ne rend que : numéro, type, état, semaines prévues, date « faite le ». **Ni opérateur, ni temps, ni montant** (données personnelles et prix). Contrôle d'accès : le même que pour le carnet du chantier.
- **Hors réseau** : la dernière réponse est gardée dans le téléphone (même principe que les notes : petite donnée texte), affichée avec « vu le … » ; liée au compte, effacée si un autre compte se connecte.
- Tout est derrière le réglage du lot 16 : éteint, la tuile n'apparaît pas.

## 6. C3 : la boîte des commandes

Construit tel que décrit dans `docs/contrat-commandes.md` (déjà critiqué une fois) : le programme du PC contrôle la forme et recopie les fichiers `CHANTIERPRO - commande … / arc ….json` dans une boîte du Drive ; le programme de publication lit la boîte toutes les 10 minutes, écrit dans COMMANDES (cases remplies jamais écrasées, rien de deviné), range dans « traités », écrit le « retour » ; le programme du PC recopie le retour dans « A VOIR ». Réglages : deux propriétés de plus dans le programme de publication (dossier de la boîte, dossier des traités), jamais dans le dépôt ; **éteint tant qu'elles sont vides**. Le contrat est mis à jour (version 3) avec : la clé facultative `quantites` et `heures_prevues` pour le futur skill des séries d'huisseries (qui passe par l'écran « Nouvelle série » de l'appli tant qu'un contrat « séries » n'est pas écrit — proposé à part, pas construit ici).

## 7. Ordre de construction et de mise en service

Construction : (a) prévision de charge, (b) délais, (c) point du lundi, dans le programme du planning ; (d) vue « Atelier » et champ « Temps prévu » dans l'appli ; (e) C3. Puis **une branche d'intégration** : groupe B + mail unique + lot 16 + lot 16 C + lot 17, avec **un seul numéro de version** de l'appli et du serveur (les lots 16 et le groupe B portaient le même numéro).

Mise en service proposée (chaque marche s'arrête si la précédente n'est pas bonne) :
1. production du **groupe A** (déjà essayé) ;
2. sur TEST, **une seule séance** : l'intégration complète (appli + serveur), le programme du planning et le programme de publication ;
3. en production : le serveur et l'appli de l'intégration ; puis le programme du planning (« Installer l'atelier ») ; puis le programme de publication ; puis collage des fichiers de départ relus (anciennes séries, commandes en cours, fournisseurs, forfaits) ; en dernier, le point du lundi (allumé par Franck).

**Retour arrière** : chaque onglet ajouté peut être masqué sans rien casser ; le programme du planning précédent (1.2) se recolle ; le serveur revient à la version précédente par l'ancienne adresse de déploiement ; le point du lundi s'éteint par sa case.

## 8. Tests prévus

Séries nouvelles contre le faux Google : règles de la prévision (forfaits, quantités, arrondis, répartition, absences, case partagée, série sans heures, semaines anciennes), zones posées et réécrites seulement si elles changent, délais (lecture « Portes 6, Vitrage 3 », proposition, alertes), point du lundi (heure, une seule fois, éteint, sans adresse, contenu), boîte C3 (chaque règle du contrat), vue « Atelier » (filtre, rien de personnel, hors réseau). Les séries existantes du planning, des séries et des commandes restent vertes.

## 9. Ce que Franck devra faire

Accepter l'autorisation « envoyer des mails » du programme de publication ; donner l'adresse du point (propriété du script) ; donner ses vraies valeurs de forfaits et d'heures par jour ; relire les fichiers de départ avant de les coller ; créer les deux dossiers de la boîte (C3) quand le premier skill sera prêt.

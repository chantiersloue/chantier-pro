# Planning 1.17 — plan court (demande de Franck du 15/12/2026, après la mise en production)

Quatre points : (1) la Qté tapée sur la ligne « ➕ » ; (2) les séries **prévues** sans numéro ; (3) la couleur de la case N° selon
l'alerte, avec une légende ; (4) deux guides (prise en main, guide complet). Seul le programme du planning change (et celui de la
publication, qui embarque les mêmes fichiers). **Le serveur de l'appli et les pages ne changent pas.**

## 1. Qté sur la ligne « ➕ »

Constat : `pagCreerSerie_` écrit bien la Qté dans la colonne AE de SÉRIES, mais la ligne « ⏳ » de la grille n'affiche jamais sa
Qté (`paGrille_`, bloc `enAttente` : case vide), et la case Qté de la ligne « ➕ » n'est pas blanche (`PA_BROUILLON_BLANCHES` sans la
colonne 6). Franck voit donc sa Qté disparaître au « ok ».

- La ligne « ⏳ » (et « prévue ») affiche sa Qté (AE) ; la case Qté de « ➕ » devient blanche.
- Demande de Franck du matin, reportée : une ligne « ⏳ » accepte Désignation ✎, Délai ✎, Qté ✎, Heures ✎ comme une série numérotée
  (aujourd'hui : refus « elle se modifiera quand elle l'aura »). « Faite ✎ » reste refusée tant qu'il n'y a pas de numéro.
  La ligne de SÉRIES est retrouvée **par sa référence PLN-…** (jamais par sa place), sous le verrou du document ; si le numéro
  arrive pendant la frappe, c'est la même ligne : la saisie est gardée.

## 2. Séries prévues, sans numéro

Saisie : sur la ligne « ➕ », **« prévue »** (ou « p ») dans N° au lieu de « ok ».

- Dans SÉRIES : une ligne comme une « ⏳ » (référence `PLN-<uuid>`, même contrôle des doublons et de l'étiquette libre), mais la
  case N° porte **« prévue a3f9 »** au lieu de « ⏳a3f9 ». Le serveur de l'appli ne numérote QUE les lignes dont le N° commence
  par « ⏳ » (`serNumeroterPlanning_`) : une ligne « prévue » n'est donc jamais numérotée, sans rien changer au serveur.
- Son étiquette interne reste celle de sa référence (`⏳a3f9`, `srEtiquetteDeRef_`) : ses jours placés sont gardés sous cette
  étiquette, exactement comme ceux d'une « ⏳ ». Dans les semaines, elle s'écrit comme une « ⏳ » (« ⏳a3f9 CHANTIER — désignation »).
- Dans la grille : bloc du bas, avec les « ⏳ », N° = « prévue a3f9 » (fond vert pâle), Gars, Qté, Heures, Délai affichés.
  Modifiable dans Désignation ✎, Délai ✎, Qté ✎, Heures ✎ (comme au point 1). Plaçable (initiales dans les jours ; « Placer une
  série » reste réservé aux séries numérotées, comme pour les « ⏳ »), comptée dans la charge.
- **Lancer** : « ok » tapé dans son N° → la case N° de SÉRIES devient « ⏳a3f9 » (même étiquette : les jours placés ne bougent
  pas) → le serveur lui donne son numéro au passage suivant. Contrôles avant : le plafond de 20 séries en attente (les prévues
  n'y comptent pas), le chantier et le type toujours valables.
- **Annuler** : N° effacé → la ligne passe « annulée » (jamais supprimée), ses jours à venir sont retirés (comme une « ⏳ »).
- Aucune durée limite : une prévue reste tant qu'elle n'est ni lancée ni annulée. « Vérifier l'atelier » ne la signale pas comme
  « attend son numéro depuis… ».
- Endroits à adapter (tous ceux qui reconnaissent une « ⏳ » par le texte de son N°) : `srEtiquettes_` (Series.gs, ligne lue si N° =
  « ⏳… » OU « prévue … »), `srgRegistre_` (Series.gs:267), `paEnAttente_` (+ drapeau `prevue`, + Qté), `paGrille_`, la photo des N° de
  `pagSurEdition_` (PrevisionSaisie.gs:603, une lecture commune `paLireNumeroGrille_` : « B0012 », « ⏳a3f9 » ou « prévue a3f9 »),
  `pagAnnulerAttente_`, `pagCreerSerie_` (option prévue), l'empreinte des lignes (PrevisionAtelier.gs:1145-1151), Planning.gs:992.

## 3. Couleur de la case N° selon l'alerte, et légende

Une seule couleur par case, la plus grave l'emporte ; toutes les alertes restent écrites dans la note.

| Rang | Alerte(s) | Couleur |
|---|---|---|
| 1 | en retard : « délai passé », « en retard sur le délai », « après délai » ; « ⏳ » refusée ou qui attend depuis la veille | orange `#F6A543` (l'actuelle) |
| 2 | matériel (commande en retard) | rouge clair `#EA9999` (proposé) |
| 3 | sans délai | violet clair `#D5C4F0` |
| 4 | sans heures | bleu moyen `#6FA8DC` |
| 5 | non versé | gris `#CCCCCC` (proposé) |

- Une fonction commune `paCouleurAlerte_(texteDeLaNote)` sert au dessin ET à `pagAlertes_` (qui remet l'alerte « matériel » entre
  deux dessins : aujourd'hui elle remet toujours de l'orange).
- La légende : lignes 3 et 4, colonnes Chantier à Désignation (vides aujourd'hui), cinq cases colorées avec leur mot.
- Ligne « prévue » : fond vert pâle `#D9EAD3` dans N°, pas de couleur d'alerte (la note peut quand même dire « sans heures »).

## 4. Guides

`guides/prise-en-main.md` (2 à 4 pages) et `guides/guide-complet.md`, avec des schémas en HTML/CSS ; PDF faits par Chrome sans
interface, déposés dans `_prive/guides/` (jamais dans le dépôt). Faux noms seulement (LES TILLEULS, LES LILAS, Paul M., Kévin L.).

## Tests prévus

Faux Google : création « prévue », jamais numérotée par `serNumeroterPlanning_` (test croisé avec le vrai code du serveur), placée,
comptée, lancée (« ok ») puis numérotée avec ses jours ; annulée ; Qté/Heures/Délai/Désignation tapés sur « ⏳ » et « prévue » ; numéro
arrivé pendant la frappe ; couleurs (une par rang, la plus grave l'emporte) et `pagAlertes_` ; légende. Séries complètes avant livraison.

## Risques

- Une ligne « prévue » mal reconnue par un endroit oublié : elle serait ignorée (pas de perte : SÉRIES garde tout) → recherche
  systématique de `PA_ATTENTE`, `SR_ATTENTE`, `srLireAttente_` et `paEnAttente_`.
- Le PDF des gars montre « ⏳a3f9 … » pour une prévue placée : voulu (« visible dans les semaines comme les ⏳ »).

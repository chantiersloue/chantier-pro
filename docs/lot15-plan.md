# Lot 15 — Réception support : le relevé des huisseries banche — plan

> Commande de Franck du 04/12/2026, validée (« Je lance »). Branche `lot-15`, partie de `lot-14` ; livré **dans le groupe A**.
> Rien sur la copie TEST ni en production tant que Franck n'a pas fait l'envoi.

## 1. La commande

La fiche « Réception support » note des points par lot (aplomb, niveau… conforme ou non). Franck veut, pour les **huisseries banche** (huisseries métalliques coulées dans le voile béton), un relevé **huisserie par huisserie**, autant qu'il veut sur la même fiche (25 au plus), avec :

- un **tableau récapitulatif** : repère, largeur en fond de feuillure (haut, milieu, pied), hauteur (du trait de niveau au dessous de la traverse haute), aplomb ;
- **l'appli qui calcule** les écarts et l'avis à partir d'une cote théorique et d'une plage admise saisies une fois ; l'avis reste corrigeable ;
- l'aplomb en **Bon / Pas bon**, avec l'écart en mm et un commentaire si pas bon ;
- des **remarques libres** avec photos ;
- les **photos justificatives** en petit sous le tableau ;
- un **PDF Loué** (le formulaire du gros œuvre reste rempli à part), avec la liste des reprises prête à recopier ;
- utilisable par Franck et par les poseurs, au téléphone, avec brouillon et envoi différé.

## 2. Choix techniques (au moins deux solutions comparées)

| Sujet | Retenu | Écarté, et pourquoi |
|---|---|---|
| Où saisir | **Une page à part**, `reception-huisseries.html`, ouverte par un 5ᵉ bouton « Huisseries banche » de la page Réception support (le chantier déjà tapé suit) | Tout mettre dans `reception-support.html` : la page actuelle et son brouillon seraient modifiés en profondeur (règle 5 : ne jamais casser le brouillon). Une page à part a **son propre brouillon** |
| Type de fiche côté serveur | **Le même type `reception-support`**, avec `lot: 'huisseries'` : même dossier Drive, même onglet du Sheet, mêmes libellés, mêmes purges, rien à installer | Un nouveau type : cinq tables à compléter côté serveur (traitements, libellés, dossiers, stockage, migration), sans rien apporter |
| Calcul de l'avis | **Une seule fonction**, dans `modeles/huisseries.js` (copiée dans le serveur par `construire.js`) : la page, l'aperçu, le PDF, le mail et le Sheet disent la même chose | Recalculer à trois endroits : trois occasions de se contredire |
| Cotes théoriques | **Des « types de porte »** saisis une fois (nom, largeur théorique, plage, hauteur théorique, plage) ; chaque huisserie choisit son type (le même que la précédente par défaut) | Recopier les cotes dans chaque huisserie : corriger une cote théorique demanderait de repasser sur toutes |
| Photos | **3 au plus par huisserie et par remarque, 80 au plus par relevé, réduites à 800 px** (60 à 150 Ko au lieu de 200 à 400 Ko) : le poids total du PDF reste dans ce que l'appli produit déjà (10 à 15 photos de 300 Ko) | Garder 1 600 px : 75 photos pèseraient 25 Mo, au-delà de ce que Google convertit et de ce qu'un mail accepte |
| Plafond de photos du serveur | **Selon le poids** : une photo de 300 Ko au plus est « petite » ; 80 photos par fiche si elles sont petites, 15 sinon (comme aujourd'hui) ; une petite photo compte pour un quart dans le plafond du jour | Faire dire au téléphone « c'est un relevé » : il faudrait toucher la file d'envoi commune (`commun/api.js`), pour le même résultat |
| Mise en page des photos | Un **bloc par huisserie** (titre avec ses cotes, jusqu'à 3 photos côte à côte, 56 × 62 mm au plus), insécable ; pas de contrôle du nombre de pages | La mise en page commune (`mep_photos`) : une ou deux photos par page, soit 40 pages pour 75 photos |

## 3. Les données de la fiche

```
{ type: 'reception-support', lot: 'huisseries', lotLabel: 'Huisseries banche',
  chantier, precision (localisation), signataire, date, observations, destinataires, signature,
  portes:     [{ id, nom, theo, min, max, hTheo, hMin, hMax }],                    // 6 au plus
  huisseries: [{ repere, porte (id), haut, milieu, pied, hauteur,
                 aplomb: 'ok' | 'nok' | '', aplombMm, aplombNote,
                 force: '' | 'ok' | 'nok', note, photos: [...] }],                // 25 au plus
  remarques:  [{ lieu, texte, reserve: true | false, photos: [...] }] }            // 10 au plus
```

Toutes les cotes sont des **millimètres entiers**. Une cote tapée comme l'affiche le télémètre (« 0,934 ») est convertie (934).

**Règles de l'avis** (`hb_evaluer`) :
- largeur : chaque cote (haut, milieu, pied) hors de la plage → « trop de jeu » (au-dessus) ou « pas assez de jeu » (en dessous) ;
- hauteur : jugée seulement si une plage est saisie → « trop haute » / « trop basse » ; sinon l'écart est seulement affiché ;
- aplomb « Pas bon » → « faux aplomb de N mm » ;
- état : non conforme s'il y a au moins un motif ; conforme seulement avec les trois largeurs, une plage complète (mini et maxi) et, si une plage de hauteur est saisie, la hauteur ; sinon « non évaluée », avec ce qui manque (règle durcie après la relecture du 04/12, voir DECISIONS D15-18 et D15-19) ;
- l'état peut être **forcé** (conforme ou non conforme) avec un commentaire : le PDF écrit alors « (avis corrigé) », et les cotes hors plage restent en rouge.

Plage par défaut : en tapant la largeur théorique, la plage se pré-remplit à **théorique → théorique + 4 mm** (la règle de l'exemple de Franck, 933 → 933 à 937), modifiable. Aucune plage par défaut pour la hauteur.

## 4. L'écran (une main, des gants)

1. Chantier, localisation, signataire, date ; destinataires (briques communes, inchangées).
2. **Types de porte** : une carte par type ; « + Ajouter un type ».
3. **Huisseries** : une carte par huisserie. La carte en cours est ouverte ; les autres sont repliées en une ligne (« B001 · 934 / 940 / 936 · ✗ Non conforme »), qu'on touche pour rouvrir. Dans la carte : repère, type (boutons, s'il y en a plusieurs), trois grandes cases chiffrées, hauteur, aplomb (deux gros boutons), avis calculé en direct, « Corriger l'avis », photos (📷 Photo, 🖼 Galerie). « + Ajouter une huisserie » en bas.
4. **Remarques** : emplacement, texte, « Réserve » ou « Simple remarque », photos.
5. Observations, bilan en direct, signature, Aperçu, Envoyer.

Saisir un chiffre ne réaffiche jamais la liste (le clavier ne se ferme pas) : seuls l'avis et le bilan sont mis à jour.

## 5. Le PDF (`modele_huisseries`)

En-tête Loué ; chantier, localisation, date, signataire ; les types de porte et leurs plages ; la méthode de mesure ; le **tableau** (N°, repère, porte, haut, milieu, pied, écarts, hauteur, aplomb, avis ; hors plage en rouge) ; le **bilan** (« réception sans réserve » / « avec réserves ») ; **Reprises à effectuer** (deux colonnes, « Repère / emplacement » et « Reprise à effectuer », comme les formulaires de gros œuvre) ; les simples remarques ; les observations ; la signature ; puis les **photos** par huisserie et par remarque.

Le mail reprend le bilan et la liste des reprises en texte, pour les copier.

## 6. Le serveur

- `Documents.gs` : `traiterReceptionSupport` passe la main à `traiterReleveHuisseries_` quand `lot === 'huisseries'`. Onglet *Réceptions Support* : mêmes colonnes (Lot = « Huisseries banche », Nb OK / Nb NOK = huisseries conformes / non conformes). Rangement : même dossier, nom « RECEPTION SUPPORT … HUISSERIES BANCHE … ».
- `Api.gs` : plafond de photos selon le poids (voir 2) ; `joindrePhotos_` lit la liste des photos du dossier **une seule fois** (aujourd'hui, une fois par photo : trop lent pour 75).
- Données reçues bornées (25 huisseries, 10 remarques, 6 types, textes tronqués) : une fiche fabriquée à la main ne peut pas faire un PDF géant.
- **Aucun onglet nouveau, aucun réglage, aucune fonction d'installation.**

## 7. Risques

| Risque | Parade |
|---|---|
| Google n'arrive pas à convertir un PDF de 75 photos (jamais mesuré) | Photos de 800 px ; essai réel sur la copie TEST avec 75 photos (`tests/reel-lot15.js`) avant la production ; si l'essai échoue, on baisse le plafond (une constante côté page, une côté serveur) |
| Photo du télémètre illisible à 800 px | Dans le PDF une photo fait 5 cm : 800 px y donnent plus de 350 points par pouce ; à vérifier par Franck sur une vraie photo pendant la séance |
| Brouillon de 75 photos trop lourd pour le téléphone | 75 × 120 Ko = 9 Mo, dans IndexedDB (la copie sans photos reste dans localStorage) : même mécanisme qu'aujourd'hui |
| Envoi long en réseau faible (75 photos une par une) | La file d'envoi existante reprend là où elle s'est arrêtée ; rien à refaire |
| Le changement du plafond de photos touche toutes les fiches | Pour une photo de plus de 300 Ko, rien ne change (15) ; tests des deux cas |
| Une ancienne page et le nouveau serveur, ou l'inverse | Le serveur est déployé avant les pages (comme toujours) ; les quatre lots existants ne changent pas |

## 8. Tests

- `tests/lot15-releve.test.js` (faux Google) : règles de l'avis ; PDF ; Sheet ; rangement ; mail ; textes piégés ; bornes ; 75 photos ; plafonds de photos ; l'ancienne réception inchangée.
- `tests/lot15-page.test.js` (vrai Chrome, 375 px) : saisie de deux huisseries, avis en direct, repli des cartes, brouillon (rechargement), photo, aperçu, envoi au faux serveur, hors réseau, passage depuis la page Réception support.
- `tests/reel-lot15.js` : essai réel sur la copie TEST, après l'envoi de Franck (un relevé de 25 huisseries et 75 photos ; un mail pour Franck).
- Séries existantes concernées : `lot1-api`, `lot1-retouches`, `lot0`, `hors-ligne`, `installation`, `outils`.

## 9. Ce que Franck aura à faire

Rien de plus que pour le groupe A : le même envoi sur TEST, puis, dans la séance, 10 minutes d'essais du relevé (5 huisseries, de vraies photos de télémètre, lecture du PDF reçu). En production : rien à installer.

## 10. Après la critique du plan (un tour, agent indépendant) : ce qui a changé

- **PDF de 75 photos jamais mesuré** → repli « PDF sans photos » (photos gardées à côté du PDF, alerte), et un essai grandeur nature sur la copie TEST (`tests/reel-lot15.js`).
- **Seuil de 300 Ko par photo** → remplacé par un plafond par fiche : 80 photos et 8 Mo ; jusqu'à 15 photos, rien ne change.
- **« Conforme » dit trop vite** → il faut les trois largeurs et une plage admise ; sinon « non évaluée » ; confirmation à l'envoi.
- Photos à **640 points** (et non 800), 100 Ko au plus ; aperçu par adresses `blob:` ; page ajoutée au service worker ; `joindrePhotos_` lit le dossier une seule fois ; compteur de photos par fiche gardé en cache ; colonne « Localisation ».
- Le détail et les raisons : `DECISIONS.md`, D15-1 à D15-17.

## 11. Après la relecture du code (04/12/2026, un tour, agent indépendant)

1 point bloquant, 7 importants, 10 mineurs. Corrigés : la règle « conforme » (trois largeurs, plage complète, hauteur si une plage de hauteur existe), l'avis corrigé à la main retiré quand une cote change, le bilan sans huisserie, les marques d'étape du serveur (repli déclenché à bon escient, exécution coupée après le rangement jamais refaite), l'ordre du traitement (rien de définitif avant les mails), la trace des photos gardées à part (onglet Envois et Journal), les ajouts de photos simultanés, les textes d'en-tête contrôlés. Acceptés tels quels : voir DECISIONS D15-27. Détail : DECISIONS D15-18 à D15-27.

## 12. Retouche du 04/12/2026 : la saisie rapide (demande de Franck)

Franck : « est-ce qu'on ne pourrait pas avoir juste largeur avec conforme / non conforme, et si non conforme saisie manuelle de la cote et de la position ». Fait : deux boutons **Conforme / Non conforme** pour la largeur et pour la hauteur ; « non conforme » demande la cote (obligatoire), tapée dans la case de sa position ; la saisie des trois cotes reste, par un bouton ; le PDF n'invente aucune cote. Les deux règles (plage + 4 mm, aplomb non exigé) sont confirmées. Seuls le modèle (`modeles/huisseries.js`) et la page changent ; le serveur ne fait que recopier le modèle. Décisions : `DECISIONS.md`, D15-28 à D15-37.

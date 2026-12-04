# Lot 15 — Réception support : le relevé des huisseries banche — procédure de déploiement et de test

> Pour Franck. Plan : `docs/lot15-plan.md`. Demande du 04/12/2026.
> Le lot 15 voyage **dans le groupe A** (branche `lot-14`, serveur **v11.4**, appli **10.5**) : **aucun envoi de plus, rien à installer**, ni sur la copie TEST ni en production.
> **État au 04/12/2026** : construit, testé contre le faux serveur (31 tests) et dans un vrai Chrome en largeur téléphone (28 vérifications, dont un relevé de 25 huisseries et 75 photos), relu par un agent indépendant (un tour : 1 point bloquant et 7 importants, tous corrigés). **Rien n'a tourné chez Google**, et aucun vrai téléphone.

## Ce qui change, en clair

- Dans **Réception support**, un cinquième bouton : **« Huisseries banche (relevé des cotes) »**. Il ouvre une nouvelle page, le chantier déjà rempli.
- **Types de porte**, à saisir une fois : le nom (« palière BP 1.2 »), la **cote théorique** en fond de feuillure, le **mini** et le **maxi admis**. Dès que tu tapes la cote théorique, l'appli propose « théorique → théorique + 4 mm » (933 → 933 à 937, comme sur ton exemple) : **corrige si ta tolérance est autre**. La hauteur sous traverse (depuis le trait de niveau) est facultative, et n'a aucune plage proposée.
- **Huisseries** : « + Ajouter une huisserie », autant que tu veux **jusqu'à 25 par relevé**. Pour chacune : localisation / repère, **haut, milieu, pied**, hauteur (facultatif), **aplomb** (Bon / Pas bon + mm), un commentaire, **3 photos au plus**. Une cote tapée comme sur le télémètre (« 0,934 ») est mise en millimètres (934).
- **L'avis se calcule tout seul**, pendant la frappe : *Conforme*, *Non conforme : trop de jeu au milieu (940)*, ou *Non évaluée* (avec ce qui manque). **L'appli ne dit jamais « conforme » par défaut** : il lui faut les **trois largeurs** et une plage **complète** (le mini et le maxi) ; si tu as saisi une plage de hauteur pour ce type de porte, il lui faut aussi la hauteur. **L'aplomb n'est pas exigé** : « Pas bon » rend non conforme, mais une huisserie sans aplomb noté peut être conforme. Tu peux **corriger l'avis à la main** : le PDF l'écrit (« avis corrigé à la main ») ; si tu changes ensuite une cote ou la plage, ta correction est retirée (l'appli te le dit).
- Quand tu ajoutes une huisserie, la précédente **se replie** en une ligne (repère, cotes, avis). Un appui la rouvre.
- **Autres remarques** : ce qui ne tient pas dans le tableau (pied de feuillure non rebouché…), en « Réserve (à reprendre) » ou « Simple remarque », avec photos.
- **Le PDF** : l'en-tête Loué, le **tableau récapitulatif** (localisation, haut, milieu, pied, écarts, hauteur, aplomb, avis ; les cotes hors plage en rouge), le bilan (« supports réceptionnés avec / sans réserves »), la liste **« Reprises à effectuer »** (prête à recopier dans le formulaire du gros œuvre), la signature, puis les **photos justificatives**, huisserie par huisserie.
- **Rangement** : même dossier Drive que les réceptions support (`05 - CHANTIER/OPR - RESERVES - QUITUS`), même onglet *Réceptions Support* du Sheet (Lot « Huisseries banche », Nb OK = conformes, Nb NOK = non conformes). Le mail part au conducteur du chantier et aux destinataires choisis.
- **Après l'envoi**, la page garde le chantier, le signataire et **les types de porte** : tu enchaînes sur le niveau suivant (tant que la page reste ouverte ; si tu la fermes juste après l'envoi, les types sont à retaper).
- **Brouillon automatique**, envoi **hors réseau** (le relevé attend dans le téléphone) : comme les autres fiches.

**À savoir**
- Les photos d'un relevé sont **plus petites** que celles des autres fiches (640 points au lieu de 1 600) : elles sont imprimées en vignettes, et un relevé peut en porter 75. **À vérifier sur ton téléphone : l'écran du télémètre reste-t-il lisible sur le PDF ?**
- **Si Google n'arrive pas à fabriquer le PDF avec toutes ses photos** (jamais mesuré avec 75 photos) : le relevé part quand même, **sans les photos**, avec un encadré « Photos non jointes » ; les photos sont gardées dans un dossier **« PHOTOS - … » à côté du PDF**, et tu reçois une alerte ; l'endroit est aussi écrit dans l'onglet *Envois* (colonne Détail) et dans le *Journal*. Si l'alerte parle du dossier **« _PHOTOS EN COURS »**, déplace les photos **au plus vite** : ce dossier est vidé tout seul au bout de 7 jours. Cas très rare : si Google coupe le traitement juste après avoir rangé le PDF, rien n'est refait (pour ne rien doubler) et tu reçois une alerte « Relevé d'huisseries coupé en route » qui dit quoi vérifier. Je mesure ça moi-même sur la copie TEST (`tests/reel-lot15.js`) juste après ton envoi.
- La réception support « classique » (les quatre autres lots) **ne change pas**.

## Deux règles à me confirmer

1. **La plage proposée « théorique → théorique + 4 mm »** (933 → 933 à 937) : est-ce bien ta tolérance habituelle ? Sinon, dis-moi laquelle proposer.
2. **L'aplomb n'est pas exigé pour dire « conforme »** : une huisserie dont les trois largeurs sont bonnes est conforme même si personne n'a noté l'aplomb. Si tu préfères que l'aplomb soit obligatoire, c'est une ligne à changer.

## Étape 1 — sur la copie TEST (dans la séance du groupe A)

L'envoi est celui du groupe A (`docs/essais-groupes.md`, partie 1). Ensuite, **moi** : l'essai grandeur nature (un relevé de 25 huisseries et 75 photos fabriquées, sur le chantier d'essai ; deux mails pour toi). **Toi**, au téléphone (10 minutes, copie d'essai) :

1. Accueil → un chantier d'essai → **Réception support** → **Huisseries banche**. Le chantier est déjà rempli.
2. Type de porte : tape un nom et **933**. La plage devient **933 / 937**.
3. **+ Ajouter une huisserie** : repère « B101 », **934 / 935 / 936** → « Conforme », en vert.
4. Une deuxième : « B102 », **934 / 940 / 936** → « Non conforme : trop de jeu au milieu (940) », la case 940 en rouge ; la première s'est repliée.
5. Sur la deuxième : **Pas bon**, 4 mm ; puis **3 vraies photos** (le plan, l'écran du télémètre, le niveau). **Avec des gants** : les boutons sont-ils assez gros ?
6. Une remarque : « Palier — pied de feuillure non rebouché », avec une photo.
7. **Aperçu** (en haut) : le tableau et les photos sont là.
8. Ferme l'appli en pleine saisie, rouvre la page : le bandeau propose de **restaurer** ; tout revient, photos comprises.
9. Signe, **Envoyer**. Dans Outlook : le PDF. **Le télémètre est-il lisible sur les photos ? Le tableau te convient-il ?** Envoie-moi une capture.
10. **Mode avion** : refais un relevé d'une huisserie, envoie ; coupe le mode avion : il part tout seul.

## Étape 2 — production

Rien de particulier : le relevé arrive avec le groupe A (`docs/essais-groupes.md`, « Production du groupe A »). **Aucune fonction d'installation à lancer pour le lot 15.**

## Retour arrière

Le relevé est une page de plus : pour le retirer sans toucher au reste, il suffit d'enlever le bouton de `reception-support.html` (dis-le-moi, deux minutes). Les relevés déjà envoyés restent dans le Drive et le Sheet.

## Ce qui n'a pas pu être vérifié avant ton envoi

- La fabrication par **Google** d'un PDF de 75 photos (temps, poids, coupure des pages) ; le repli « sans photos » n'a tourné que sur le faux Google.
- La **lisibilité** de l'écran du télémètre à 640 points, et le poids réel des photos d'un vrai téléphone.
- L'aspect du PDF de Google (Chrome et Google ne coupent pas les pages exactement pareil).

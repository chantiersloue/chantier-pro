# Réorganisation de l'appli (lot 24) — plan

> Demande de Franck du 14/12/2026 (priorité 2). Serveur **v11.13**, appli **10.13**. Branche `lot-24`.
> Rien ne part en production avant ses essais sur TEST.

## 1. Ce qui est demandé

1. **« À commander » remplace aussi « Signaler »** : une seule tuile, trois choix.
   - **Quincaillerie** : l'actuel « À commander », **quantité facultative**. Il part dans le récapitulatif de 15 h 45.
   - **Outils** : l'actuel « Outil en panne ». Il part dans le récapitulatif de 15 h 45.
   - **Matériaux du chantier** : l'actuel signalement (chantier choisi ou tapé, « Quoi », « Où et quoi exactement » facultatif, photos). Il part tout de suite au conducteur du chantier.
   - Une case **« urgent »**, décochée par défaut, dans les trois choix : cochée, la demande part tout de suite au lieu d'attendre 15 h 45. Il n'y a plus de choix « Urgence » obligatoire.
   - Les anciens signalements restent visibles depuis le carnet du chantier.
2. **L'accueil, dans cet ordre** : chantiers favoris et « Tous les chantiers » ; Notes ; Fiches ; À commander ; Planning ; Demande d'absence ; Séries d'atelier (selon le rôle).
3. **La tuile « Fiches »** : Fabrication, Prise de cotes, Notes de réunion, Bordereau, Quitus, Attestation. « Bordereau » réunit l'organigramme et les matériaux ; son contenu réduit est à faire valider par Franck **avant** d'être construit.
4. **Dans un chantier** : Carnet, Notes, Fabrication, Prise de cotes, Atelier, Récapitulatif des notes. Bordereau, Quitus, Attestation et Notes de réunion ne sont plus que dans « Fiches ». Aucun lien ne doit casser, et les brouillons existants doivent être gardés.

## 2. Les choix techniques

### 2.1 Une page ou deux pour « À commander » ?

- **A (retenu)** : on garde deux pages, `commander.html` (Quincaillerie, Outils) et `signaler.html` (Matériaux du chantier). Les deux affichent en haut **la même rangée de trois gros boutons**. Celui de la page en cours est coché ; un appui sur un autre ouvre l'autre page (`commander.html?sorte=…`, ou `signaler.html`). Les brouillons, la file d'envoi, les photos et le serveur de chaque page ne changent pas.
- **B (écarté)** : tout réunir en une seule page. C'est une réécriture de deux pages qui marchent, avec un risque sur les brouillons et la file d'attente des envois. Le poseur ne verrait aucune différence.

### 2.2 La tuile « À commander » et l'interrupteur

La tuile porte maintenant les signalements, qui marchent sans interrupteur. Elle devient donc **toujours visible**, comme l'était « Signaler ».
- L'interrupteur « À commander (petit matériel) » ne commande plus que **Quincaillerie et Outils**. Éteint, ces deux boutons montrent « pas encore en service » et ne notent rien (comportement actuel) ; « Matériaux du chantier » marche toujours.
- Sans compte connecté : Quincaillerie et Outils demandent de se connecter (comme aujourd'hui) ; Matériaux marche comme le signalement actuel.

### 2.3 La case « urgent »

- **Quincaillerie et Outils** (serveur, `Demandes.gs`) : la demande reçoit `urgent: true`. Une fois la ligne écrite, le serveur envoie **tout de suite un mail au bureau** pour cette demande seule (`mailBureau_`), puis écrit « urgent, envoyé le jj/mm à hh h mm » dans « Récapitulatif du » : le récapitulatif de 15 h 45 ne la répète pas.
  - Si le mail ne part pas (quota, panne) : la case reste vide et la demande part à 15 h 45. Le téléphone le dit.
  - **Garde-fou** : 10 demandes urgentes au plus par jour pour tout le monde (propriété du jour). Au-delà, elles attendent 15 h 45 et le téléphone le dit.
- **Matériaux du chantier** (serveur, signalement) : il part déjà tout de suite. La case remplace le choix obligatoire Bloquant / Cette semaine / Pas urgent : cochée, le signalement est noté **« Urgent »** ; décochée, **« Pas urgent »**.
  - Le serveur accepte « Urgent » en plus des trois anciennes valeurs, pour qu'un signalement resté dans la file d'un téléphone non mis à jour passe toujours.
  - « Urgent » s'affiche en rouge comme « Bloquant », dans le suivi et dans l'objet du mail.

### 2.4 Les noms

À l'écran, « À commander » devient **Quincaillerie** et « Outil en panne » devient **Outils**. Dans l'onglet *Demandes*, la colonne Type garde les valeurs actuelles (« À commander », « Outil en panne ») : les lignes déjà écrites et le point du vendredi continuent de les lire. Le récapitulatif de 15 h 45 titre ses parties « QUINCAILLERIE » et « OUTILS ».

### 2.5 Accueil, Fiches, chantier : une seule page `index.html`

- **Accueil** : on réordonne les tuiles existantes, sans en créer.
  - « Fiche sans chantier choisi » devient **« Fiches »**.
  - La tuile « Signalements » de l'accueil (le suivi de tous les chantiers, montrée aux seuls conducteurs) n'est pas dans la liste de Franck. Elle reste **en dernier**, et la question lui est posée : pas de suppression sans son accord.
- **Fiches** (la page du chantier ouverte sans chantier) : les six cartes dans l'ordre demandé. « Signaler » en sort, puisqu'il est maintenant dans « À commander ».
  - **Réception support** n'est cité nulle part par Franck. Elle reste **en 7e carte** (et dans le chantier, après le récapitulatif), et la question lui est posée.
- **Dans un chantier** : Carnet, Notes, Fabrication, Prise de cotes, Atelier, Récapitulatif des notes, montrés comme les tuiles actuelles. La grille des fiches est cachée dans un chantier.
- **Le suivi des signalements d'un chantier** : la tuile « Signalements » du chantier s'en va. Un lien **« Signalements du chantier »** est ajouté en haut de la page Carnet, et ouvre `signalements.html` pour ce chantier.

### 2.6 Bordereau

- **Dans ce lot** : une seule carte « Bordereau ». `bordereau.html` sans `?type=` montre d'abord deux gros boutons : **Clés (organigramme)** et **Matériaux**. Chacun ouvre la fiche actuelle correspondante (`?type=orga` ou `?type=materiaux`).
  - Ce qui ne change pas : les brouillons (clés `bord_orga`, `bord_mat`), les deux sortes de PDF, les onglets du Sheet et le programme du PC qui lit les bordereaux.
  - Les anciennes adresses `bordereau-orga.html` et `bordereau-materiaux.html` restent des renvois.
- **Après accord de Franck** : le contenu réduit (proposition dans le compte rendu). Il ne sera pas construit sans son accord.

## 3. Les liens et les brouillons

- Aucune page n'est supprimée ni renommée. Toutes les adresses actuelles (`signaler.html`, `bordereau.html?type=…`, les renvois) marchent toujours ; un lien ancien, gardé dans un mail ou une page, ouvre la même page qu'avant.
- Clés de brouillon inchangées sur toutes les pages.
  - Le brouillon d'un signalement commencé avec l'ancien choix « Urgence » se restaure sans ce choix. Le poseur coche « urgent » s'il le faut.
  - Un brouillon « À commander » (s'il en reste) se restaure dans Quincaillerie ou Outils, comme avant.
- Le service worker ne reçoit aucun nouveau fichier. Les numéros de version changent (10.13 / v11.13), ce qui force la mise à jour.

## 4. Ce qui ne change pas

Les fiches elles-mêmes, leurs PDF et leurs mails ; le carnet ; les notes ; les séries ; le planning ; le récapitulatif de 15 h 45, à part ses titres et les urgentes en moins ; le point du vendredi.

## 5. Tests prévus

- **Tests du serveur sur le faux Google** :
  - demande urgente : mail tout de suite, ligne marquée, absente du récapitulatif ;
  - mail en échec : la demande part à 15 h 45 ;
  - 11e urgente du jour : elle part à 15 h 45 ;
  - quantité vide acceptée ;
  - signalement « Urgent » accepté, et anciennes valeurs encore acceptées.
- **Pages dans Chrome, à 375 px et sur PC** :
  - accueil dans l'ordre, avec et sans compte, interrupteur éteint ou allumé ;
  - Fiches ;
  - chantier ;
  - les trois boutons d'« À commander » et le passage d'une page à l'autre ;
  - Quincaillerie sans quantité ;
  - case « urgent » ;
  - restauration d'un ancien brouillon de signalement ;
  - Bordereau sans type, puis chacun des deux ;
  - lien « Signalements du chantier » du carnet ;
  - hors réseau et réseau lent.
- Toutes les séries de tests avant la livraison. `node --check`, équilibre des balises.

## 6. Ce que Franck fera

L'envoi sur TEST avec la porte, la publication de la copie d'essai, la feuille d'essais courte (`docs/essais-reorganisation.md`), puis la production comme d'habitude (nouveau déploiement, fusion).

## 7. Révisions après la critique indépendante (14/12/2026)

Un agent séparé a critiqué ce plan (4 bloquants, 12 importants, 9 mineurs). Ce qui change :

- **Marque d'une demande urgente** : « Récapitulatif du » reçoit « urgent jj/mm/aaaa ». « Mes demandes » et la réponse « déjà reçue » la reconnaissent (« partie en urgence le jj/mm »).
- **Le mail urgent part sous le verrou** de la réception de la demande, avant la marque. S'il est coupé entre les deux, la demande repart à 15 h 45 : un double, accepté. Le serveur refuse une case « urgent » qui n'est ni vraie ni fausse. Un renvoi du même téléphone (même n° de fiche) ne renvoie jamais le mail.
- **Garde-fous de quota** :
  - pas de mail urgent s'il reste moins de 15 envois dans la journée ;
  - 10 urgentes au plus par jour, une urgente n'étant comptée que si son mail est parti ;
  - chaque envoi est noté dans le Journal ;
  - sinon, le téléphone nomme le vrai jour du récapitulatif.
- **Le récapitulatif de 15 h 45** garde, pour mémoire, la liste des urgentes déjà envoyées le jour même. Ses parties s'appellent QUINCAILLERIE et OUTILS.
- **Signalement « urgent »** : pas de nouvelle valeur. Case cochée = « Bloquant », décochée = « Pas urgent ». Le serveur, le PDF, le suivi et le rappel du vendredi ne changent pas, et l'objet du mail non plus (décision D7-1). La case porte l'identifiant de l'ancien bouton « Bloquant » : un ancien brouillon « Bloquant » la restaure cochée.
- **« Où et quoi exactement » devient vraiment facultatif**, sur la page et sur le serveur. Le serveur passe sur TEST, puis en production, **avant** les pages.
- **Interrupteur éteint, ou sans compte** :
  - la tuile ouvre directement « Matériaux du chantier » ;
  - sur la page « À commander », si l'interrupteur est connu éteint, « Demander » est bloqué avant la mise en file ; plus rien ne s'accumule dans le téléphone ;
  - si l'état n'est pas connu, le comportement reste celui d'aujourd'hui.
- **Quincaillerie ↔ Outils** se change dans la page, sans la recharger. Seul « Matériaux du chantier » change de page, et `?sorte=` est lu avant le brouillon. La case « urgent » n'est jamais gardée dans un brouillon « À commander » ; elle se décoche après chaque envoi. Elle a une grande zone à toucher et une phrase claire.
- **Sans compte** :
  - la carte « Signaler (matériaux du chantier) » reste dans « Fiches », seulement pour qui n'est pas connecté ;
  - dans un chantier, Fabrication, Prise de cotes et Réception support restent visibles et reçoivent le chantier.
- **Bordereau** : le choix Clés / Matériaux se fait dans « Fiches », avant d'ouvrir la page. La page n'ouvre jamais de brouillon sans type. Les renvois `bordereau-orga.html` et `bordereau-materiaux.html` gardent le chantier.
- **La tuile « Signalements » de l'accueil** est montrée à tout compte, poseurs compris. Elle reste en dernier, et la question est posée à Franck.
- **Code orphelin retiré** : le renvoi « À commander » de `signaler.html` et le renvoi « Signaler » de `commander.html`. Les textes du serveur sont mis à jour. Le titre « Hors chantier » de l'accueil est retiré.
- **Correction** : le point du vendredi lit *Signalements*, pas *Demandes* (§2.4).

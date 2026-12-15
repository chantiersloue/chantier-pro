# ChantierPro — prise en main

*L'appli de chantier (sur le téléphone) et le planning (Google Sheets, au bureau). Appli 10.13, planning 1.17, décembre 2026.*

> Chantiers et personnes inventés : 901 LES TILLEULS, 903 LES LILAS, Paul M., Kévin L., Thomas R. Tout le détail et tous les réglages : le **guide complet**.

## Partie 1 — Pour les gars, sur le téléphone

### Installer et se connecter (une seule fois)

- **Installer** : ouvre l'adresse de l'appli donnée par le bureau. **iPhone** : Safari → **Partager** (carré avec une flèche) → **Sur l'écran d'accueil** → **Ajouter**. **Android** : Chrome → **⋮** → **Installer l'application**. Ensuite, ouvre **toujours** l'appli par son icône (sinon un iPhone peut effacer tes fiches pas encore parties).
- **Se connecter** : le bureau te donne un **identifiant** et un **mot de passe provisoire** (une seule fois, 48 heures). **Connexion** → tape les deux → choisis **ton** mot de passe (8 caractères au moins). L'appli reste connectée 90 jours.
- **Pas de compte, ou pas de réseau ?** **« Remplir une fiche sans être connecté »** : la fiche est gardée et part plus tard.

### L'accueil

<!-- schema:accueil -->

- **Mes chantiers** : tes favoris (★). Ceux que le bureau t'a donnés et ceux où tu es au planning y arrivent seuls. **☆** ajoute, **★** retire (bouton **Annuler** pendant 6 secondes). **Tous les chantiers** : touche pour déplier.

### Les fiches

| Fiche | À quoi elle sert |
|---|---|
| **Fabrication** | ce que l'atelier doit fabriquer. Elle reçoit son **numéro de série** dès l'envoi : « Série B0021 : fiche enregistrée. » |
| **Prise de cotes** | les cotes des façades et des placards |
| **Note de réunion** | le compte rendu, avec photos (tu peux dessiner dessus) ; le conducteur en reçoit toujours une copie |
| **Bordereau** | s'ouvre sur **Clés** (quoi, combien, signature du preneur obligatoire) ; **Matériaux** en haut (une ligne par matériau, signature facultative) |
| **Quitus**, **Attestation** | chantier soldé ; mise en œuvre, DAS, levée d'observations |
| **Réception support** | le contrôle du support ; bouton **Huisseries banche** pour le relevé des cotes |

Remplis, fais signer, **Envoyer**. En haut : **✓ Tout est envoyé**, ou **⏳ 1 fiche en attente** (pas de réseau : **ne refais pas la fiche**, elle part seule). **Aperçu** = le PDF qui partira. 10 photos au plus.

### À commander

<!-- schema:demande -->

- **Quincaillerie** (vis, consommables) : **Quoi ?**, la quantité si tu la connais, **Demander**. Un article à la fois ; tes habituels sont en gros boutons verts. **Outils** : un outil en panne.
- **Matériaux du chantier** : chantier, puis **Casse**, **Manquant** ou **À recommander** ; « Où et quoi » et 3 photos, facultatifs mais utiles ; **Envoyer le signalement**.
- **Urgent** : pour ce qui bloque vraiment. **Mes demandes** (en bas) : où en est chaque demande, jusqu'à **« ✓ Commandé »**. Si Quincaillerie et Outils ne sont pas en service, la tuile ouvre Matériaux du chantier.

### Les notes, le carnet, l'absence, le planning

- **Notes** (dans un chantier) : les choses à faire, la même liste pour l'équipe. Écris en bas, **Ajouter** ; fait : **coche la case**. Rien ne s'efface, aucun mail ne part.
- **Carnet** : les plans au dernier indice. Un doigt déplace, deux doigts grossissent, **⟳** tourne. **Avant un chantier sans réseau** : en Wi-Fi, **« ⬇ Tout télécharger »**, appli ouverte, jusqu'à « ✓ disponible sans réseau, en entier ». **« ⚠ ANCIEN INDICE »** : le plan a changé.
- **Demande d'absence** : date, durée, motif, signature, **Envoyer la demande**. La réponse se lit dans l'appli (En attente, **Acceptée**, **Refusée**) ; acceptée, elle s'inscrit seule au planning.
- **Planning** : touche le document, « ✓ Prêt », **touche encore** : le PDF de la semaine s'ouvre (réseau et compte obligatoires).

### Ne rien perdre

- Tout ce que tu tapes est **gardé seul** dans le téléphone, photos et signatures comprises. À la réouverture : **« Brouillon retrouvé »** → **Restaurer** (vérifie le chantier du bandeau). **« 📝 Garder pour plus tard »** range une fiche commencée.
- **Bandeau rouge « Brouillon NON enregistré »** : téléphone plein. **Envoie avant de fermer.**
- **Sans réseau, tout marche** : fiches, notes, demandes attendent (« ⏳ ») et partent seules. **Ne refais jamais une fiche. Bloquant et pas de réseau : téléphone au bureau.**

<!-- saut -->

## Partie 2 — Pour le conducteur de travaux (Sheet du planning, sur PC)

Un onglet par semaine (« 2026-S51 »), plus l'atelier et les commandes. Les commandes du programme sont dans le menu **Planning Loué**.

### Remplir une semaine

| Tu tapes dans la case d'un gars | Tu obtiens |
|---|---|
| `901` · `901 903` | 901 LES TILLEULS · les deux chantiers l'un sous l'autre (4 au plus) |
| `+903` · `-903` | ajoute · retire ce chantier, le reste ne bouge pas |
| `abs` `cong` `eco` `for` `fer` · `1/2 cong + 901` | Absent, Congés, École, Formation, Férié · ½ Congés et le chantier dessous |
| à l'atelier : `hui 901` · `hui b21` | Huisseries et, dessous, le chantier · la série B0021 |

- **Colonne A** : le véhicule ; la ligne du gars prend sa couleur. Même véhicule = équipe : le chantier de l'un se recopie dans la case vide de l'autre (jamais une absence). **Jamais de mot de santé** : écris **Absent**.
- **Case « Vérifier la semaine »** (en haut) : le résultat s'écrit à côté (survole-le). Menu **Créer la semaine suivante** : mêmes gars et chantiers, sans les absences.

### Créer et placer une série d'atelier

<!-- schema:serie -->

1. **PRÉVISION ATELIER**, dernière ligne **« ➕ »** : le chantier (liste, ou « 901 » ; un SAV hors liste est accepté), le type ; si tu les as : désignation (bâtiment, étage), délai (« 3 » = semaine 3), Qté, heures.
2. **ok** dans **N°** : la série affiche **« ⏳a3f9 »**, puis son numéro en 10 à 20 minutes (plus vite : appli, **Séries d'atelier** → **Numéroter les séries tapées dans le planning**).
<!-- 1.17 -->
3. Pas encore décidée ? **prévue** (ou **p**) au lieu de « ok » : notée **sans numéro** (« prévue a3f9 », vert pâle), gardée aussi longtemps qu'il faut, modifiable, plaçable, comptée dans la charge. Pour la lancer : **ok** dans son N°. N° effacé : annulée.
<!-- fin 1.17 -->
4. **Placer** : l'**initiale du gars** dans la case du jour (« t » ; deux gars : « t+k ») ; poignée pour plusieurs jours ; **effacer** retire. Grise = reçue, noire = écrite dans la semaine. Plusieurs jours d'un coup : menu **Placer une série…** La semaine se remplit seule (« Huisseries » / « B0021 Huiss. 901 »).

<!-- schema:prevision -->

<!-- 1.17 -->
- **Case N°** : la couleur de l'alerte la plus grave (légende en haut de la grille) ; survole-la pour lire toutes ses alertes.
<!-- fin 1.17 -->
- **Série finie** : **x** dans « Faite ✎ ». **Un doute** : menu **Vérifier l'atelier** (il redessine tout et dit ce qui est à regarder).

### Suivre les commandes

- **À COMMANDER** (séries qui demandent portes ou vitrage) : coche **« Commandée »** (la ligne est créée dans COMMANDES) ou **« Rien à commander »**.
- **COMMANDES** : fournisseur, n° de commande ; **a** dans « Commandée le » ; l'ARC et sa semaine. Livrée : coche **« Reçu »** et tape le **N° BL** (il manque quelque chose : « Reliquat »). Ligne **rouge** = en retard ; les autres alertes sont dans « État ». Menu **Ranger les commandes**. Rien n'est envoyé à un fournisseur.

### Publier, imprimer, suivre les demandes

- **Publier pour les gars** : coche la case **B2** de la semaine ; dans les 10 minutes, le PDF est dans l'appli (« Publié le … »). « ⚠ Modifié depuis la publication » : **recoche**.
- **Affiche A3** : menu **Affiche A3 : vérifier, préparer, imprimer** (ou Ctrl + Alt + Maj + 1 du pavé numérique) ; A3 paysage, **Imprimer**. À refaire après chaque changement.
- **Suivi des demandes** (tuile de l'appli) : la quincaillerie et les outils de tous les gars, puis les signalements. Coche **« Commandé »** : le gars voit « ✓ Commandé ». Un signalement : **À traiter**, **Commandé**, **Livré**, **Clos**.

### Ta semaine en bref

- **Chaque jour** : le mail de 15 h 45 (les demandes) → coche « Commandé ».
- **Lundi** : le point atelier (mail, ou menu **Point atelier : aperçu**) ; PRÉVISION ATELIER ; les lignes rouges de COMMANDES ; « x » sur les séries finies.
- **Vendredi** : le mail « Point du vendredi » (vers 14 h) ; **Créer la semaine suivante**, **Vérifier l'atelier**, **Vérifier la semaine**, **Publier**, l'affiche.
- **Un message que tu ne comprends pas** : ne touche à rien de plus, préviens Claude.

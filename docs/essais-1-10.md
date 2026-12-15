# Feuille d'essais — Planning Loué 1.10, serveur v11.11, appli 10.11

> Pour Franck. Tout se fait sur **TEST**. Rien en production. À faire **après** les essais du 11/12 (`docs/essais-du-11-12.md`).
> **Rien de tout cela n'a encore tourné chez Google** : c'est ta séance qui le dira. Si un geste ne donne pas ce qui est écrit, arrête-toi et envoie-moi une capture.

| Bloc | Quoi | Durée | Si le temps manque |
|---|---|---|---|
| 1 | Installation | 10 min | à faire |
| I | Comparer prévu / réalisé, nouvelle méthode | 10 min | I1 à I3 à faire |
| J | Atelier jusqu'à 8 gars : initiales, couleurs, renfort | 25 min | J1 à J8 à faire |
| K | La précision tapée dans PRÉVISION ATELIER | 5 min | à faire |
| L | Serveur v11.11 : le délai dans la page Séries, l'interrupteur « À commander » | 10 min | à faire |

## Les empreintes à contrôler

| Quoi | Version | Empreinte |
|---|---|---|
| Serveur de TEST (avec porte) | v11.11 | `46cd8cc0d8` |
| Serveur de production (sans porte) | v11.11 | `1f587fd704` |
| Pages de l'appli | 10.11 | `c7d12c5827` |
| `A-COLLER-PLANNING/1-Programme-du-planning.gs` | Planning Loué 1.10 | `bdfb459b5c` |
| `A-COLLER-PLANNING/2-Programme-de-publication.gs` | Planning Loué 1.10 | `4db58b474b` |

## Bloc 1 — installation (10 minutes)

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| 1.1 | Dis-moi « je commence » : je pose les déclencheurs de TEST | ma réponse |
| 1.2 | Dans `chantier-pro-lot16` : `node outils\envoyer-test.js --avec-porte` | l'empreinte du serveur de TEST ci-dessus |
| 1.3 | Colle les deux programmes de `A-COLLER-PLANNING/`, F5 | « À propos » : Planning Loué 1.10 |
| 1.4 | Projet de publication : `verifierPublication` | « Version signée… Planning Loué 1.10 » |
| 1.5 | Dis-moi « envoi fait » : je lance `installerLot10Test` (la ligne de l'interrupteur) | ma réponse |
| 1.6 | Menu **Vérifier l'atelier** | « colonnes Initiales…, Couleur…, Renfort… ajoutées » et « initiale et couleur fixées pour … » |

## Bloc I — Comparer prévu / réalisé (10 minutes)

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| I1 | Menu **Comparer prévu / réalisé…**, période vide | l'onglet PRÉVU-RÉALISÉ ; les séries mélangées (68 + 158) sont **comptées** (plus dans les écartées) |
| I2 | Lis une ligne : « Valeur proposée », « Dont séries de cette seule ligne » | valeur proposée = valeur actuelle × rapport ; refais-le à la main sur une série |
| I3 | Coche « Appliquer » sur une ligne, puis relance le menu | la valeur est dans RÉGLAGES ATELIER ; au second tour, l'écart de cette ligne a diminué |
| I4 | Une ligne « jamais vue seule » ou « échantillon trop petit » | l'avertissement est écrit ; pas de case pour une estimation sur petit échantillon |

## Bloc J — l'atelier jusqu'à 8 gars (25 minutes, au PC)

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| J1 | Menu **Afficher les onglets cachés**, onglet **SALARIÉS** | colonnes E, F, G avec leurs titres ; une initiale et un numéro de couleur pour chaque gars de l'atelier ; la colonne D (comptes) intacte |
| J2 | Menu **Ajouter un gars…** : trois gars d'essai à l'atelier, dont deux qui commencent par la même lettre | PRÉVISION ATELIER : une ligne de charge par gars, une couleur différente pour chacun, les titres restent figés |
| J3 | Dans SALARIÉS, écris « Ba » et « Be » (ou « B » et « Be ») pour les deux ; change un numéro de couleur ; menu **Vérifier l'atelier** | les initiales et la couleur ont changé dans la grille |
| J4 | Dans la grille, tape « ba », puis « ba+be » sur un autre jour | prises ; la case montre « Ba », « +Ba+Be » ; dans la semaine, la série est écrite chez les deux. **La colonne du jour de « +Ba+Be » s'élargit seule** (les autres ne bougent pas) ; efface la case : elle reprend sa largeur |
| J5 | **À regarder** : en tapant « b », Sheets propose-t-il de compléter tout seul ? | dis-moi ce qu'il propose (je ne peux pas l'essayer sans Google) |
| J6 | Vide la ligne de pose d'un poseur d'essai dans la semaine prochaine. Menu **Renfort à l'atelier…** : son nom, puis les numéros de la semaine prochaine et de la suivante (« 51 à 52 ») | message « … est en renfort à l'atelier de … à …, puis il revient à la pose » ; dans la semaine prochaine, sa ligne est à l'atelier ; la semaine en cours n'a pas changé |
| J6 bis | Relance le menu sur lui avec **une seule** semaine (la seconde) | « … revient à la pose » pour la semaine prochaine : elle lui rend sa ligne de pose ; il n'est plus à l'atelier que la semaine d'après. Puis remets les deux semaines (« 51 à 52 ») pour la suite |
| J7 | PRÉVISION ATELIER : tape son initiale dans un jour de son renfort, puis dans un jour **après** | pris ; puis refusé : « … n'est en renfort à l'atelier que de … à … » ; sa charge n'est comptée que ces deux semaines |
| J8 | Menu **Créer la semaine suivante**, deux fois | 1re : il est encore à l'atelier ; 2e : « sauf le renfort à l'atelier : … revient à la pose », il a retrouvé sa ligne de pose et son véhicule |
| J9 | Renfort d'un intérimaire : un nom inconnu → « C'est un NOUVEAU gars ? » Oui → « 51 » | une ligne d'atelier cette semaine-là ; une ligne dans SALARIÉS |
| J10 | Place une série à son nom, puis menu Renfort → son nom → « 0 » | « s'arrête à la fin de la semaine … : sa ligne d'atelier porte encore quelque chose » ; **rien n'est effacé** |
| J10 bis | Menu **Renfort à l'atelier…** → le nom d'un de tes gars de l'atelier | refusé : « … est déjà à l'atelier dans le planning, sans renfort noté » ; rien n'a changé |
| J11 | Menu **Affiche A3** avec 6 gars à l'atelier | tout tient sur la feuille ; dis-moi si le texte reste lisible |
| J12 | Retire les gars d'essai (menu **Retirer un gars…**) | la grille revient à tes gars ; leurs couleurs n'ont pas bougé |

## Bloc K — la précision (5 minutes)

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| K1 | PRÉVISION ATELIER, colonne « Désignation ✎ » : tape « Huisseries — Bât. B, 2e étage » | la case le garde ; onglet SÉRIES, colonne « Précision » : « Bât. B, 2e étage » |
| K2 | Tape seulement « Bât. C » | la case montre « (type) — Bât. C » ; le type n'a pas changé |
| K3 | Vide la case | le type seul revient ; la précision est vide dans SÉRIES |

## Bloc L — serveur v11.11 (10 minutes)

| N° | Geste | Ce que tu dois voir |
|---|---|---|
| L1 | Dans le planning, change le délai d'une série (PRÉVISION ATELIER, « Délai ✎ ») ; ouvre la page **Séries d'atelier** de l'appli | la carte montre la semaine du planning, et « (demandée : semaine N) » si la fiche disait autre chose |
| L2 | Efface ce délai dans le planning ; recharge la page | « sans délai » |
| L3 | Sheet de l'appli, onglet *Réglages* : la ligne « À commander (petit matériel) » est **décochée**. Ouvre l'accueil avec un compte de poseur | pas de tuile « À commander » |
| L4 | Coche la case ; recharge l'accueil | la tuile apparaît ; une demande d'essai part |
| L5 | Décoche ; mets le téléphone hors réseau, ouvre la page par son adresse, envoie une demande, remets le réseau | « pas encore en service : la demande est gardée dans le téléphone » ; rien dans l'onglet *Demandes* ; recoche : la demande part. Laisse la case cochée sur TEST pour les essais du groupe B |

## À la fin

Dis-moi « essais faits » : je retire les déclencheurs de TEST. Pense à `arreterPublication`.

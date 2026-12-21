# Planning 1.35 — recollage, essais et retour arrière

> Pour Franck, 21/12/2026. Compte 10 minutes.
> La 1.35 contient la 1.34 (les gars de la pose rangés par véhicule).
> Ce document est public : aucun vrai nom ici.

## Ce qui change

**Le plateau est écrit en GRAS ROUGE**, pour voir tout de suite qui l'a.

- **Dans les onglets de semaine** : en colonne A (le véhicule de la semaine du gars) et sur la ligne fine « véhicule du jour ». Le rouge arrive dès que tu choisis le véhicule, sans rien lancer.
- **Dans le PDF publié pour les gars et dans l'affiche A3** : dans la colonne du véhicule, et en bas de la case le jour où un gars prend le plateau.
- **Le plateau est reconnu au mot « PLATEAU »** dans le nom du véhicule, pas à son numéro. Si « N°11 PLATEAU » devient « N°12 PLATEAU », rien à changer.
- **Les chantiers et l'atelier ne sont pas concernés** : un chantier ou une tâche dont le nom porterait le mot « plateau » reste écrit normalement.

**Comment c'est fait** : dans chaque semaine, une règle de mise en forme de Google (« le texte contient PLATEAU » → gras rouge). Rien n'est écrit dans les cases : **une semaine publiée ne passe pas « ⚠ Modifié »**.

**Quand la règle est-elle posée ?**

| Moment | Ce qui se passe |
|---|---|
| « Vérifier l'atelier » (menu) | la règle est posée sur **toutes les semaines** qui ne l'ont pas ; le message le dit la première fois |
| « Créer la semaine suivante » | la nouvelle semaine a la règle dès sa création |
| « Vérifier la semaine », « Ajouter un gars », « Renfort à l'atelier » | la règle est remise sur les bonnes lignes si les gars ont changé de place |

## A. Recoller

1. Nomme la version actuelle du Sheet : *Fichier → Historique des versions → Nommer la version actuelle*, « avant 1.35 ».
2. Projet **publication** : efface tout, colle `A-COLLER-PLANNING\2-Programme-de-publication.gs`, empreinte `56098fd303`, Ctrl+S.
3. Projet du **planning**, tout de suite après : `1-Programme-du-planning.gs`, empreinte `272258c038`, Ctrl+S.
4. F5 sur le planning. Menu *À propos* : **Planning Loué 1.35**.
5. Lance `verifierPublication`, puis le menu **Vérifier l'atelier**. Son message doit dire : « ✅ Semaines : le véhicule dont le nom contient « PLATEAU » est écrit en gras rouge (règle de couleur posée dans … onglet(s)…) ».

## B. Les essais, juste après

| | Tu fais | Tu dois voir |
|---|---|---|
| 1 | Ouvre une semaine où un gars a le plateau en colonne A | « N°11 PLATEAU » est en gras rouge. Les autres véhicules n'ont pas changé. |
| 2 | Dans une semaine **pas encore publiée**, sur la ligne fine « véhicule du jour » d'un gars, choisis le plateau pour un jour | La case passe en gras rouge tout de suite. Efface-la si c'était un essai : elle redevient normale. |
| 3 | Ouvre une semaine **publiée** (état « Publié le … ») | Le plateau y est en gras rouge aussi. L'état dit toujours « Publié le … ». Regarde de nouveau 10 minutes plus tard : toujours « Publié le … », pas de « ⚠ Modifié ». |
| 4 | Menu **Affiche A3** sur une semaine où quelqu'un a le plateau | Dans l'affiche, le plateau est en gras rouge dans la colonne du véhicule. Le jour où un autre gars le prend, « N°11 PLATEAU » est en gras rouge en bas de sa case. |
| 5 | À ta prochaine publication (case « Publier ») | Le PDF des gars montre le plateau en gras rouge. |
| 6 | Au prochain **Créer la semaine suivante** | Le plateau est en gras rouge dès la création. |

Si autre chose que le plateau passe en rouge, ou si une semaine publiée passe « ⚠ Modifié » sans que tu y aies touché, dis-le-moi.

## C. Retour arrière vers la 1.34

1. Recolle la **publication 1.34** (empreinte `5b812ac05b`) : ouvre [ce fichier](https://github.com/chantiersloue/chantier-pro/blob/58b72aea019be4d5741f3789110bf082761bf5cc/A-COLLER-PLANNING/2-Programme-de-publication.gs), bouton *Copy raw file*, colle, Ctrl+S.
2. Recolle le **planning 1.34** (empreinte `2edd501bee`) : [ce fichier](https://github.com/chantiersloue/chantier-pro/blob/58b72aea019be4d5741f3789110bf082761bf5cc/A-COLLER-PLANNING/1-Programme-du-planning.gs), même geste.
3. F5, *À propos* = **Planning Loué 1.34**.

Il n'y a pas de menu à lancer. Recolle bien les deux programmes.

- **Dans les semaines, la règle reste** : le plateau reste en gras rouge. Mais la 1.34 ne la suit plus : après un « Vérifier la semaine » qui range les gars, ou un « Ajouter un gars », le rouge du « véhicule du jour » peut ne plus être sur les bonnes lignes.
- **Pour retirer la règle d'une semaine** : *Format → Mise en forme conditionnelle*, clique sur la règle « Le texte contient PLATEAU », puis sur la corbeille.
- **Le PDF et l'affiche** reviennent comme avant à la prochaine publication ou au prochain « Affiche A3 ».

## À savoir

- **Un PDF déjà publié n'est pas refait** : le rouge y arrive à la prochaine publication de la semaine.
- **Garde « PLATEAU » en majuscules** dans le nom du véhicule (onglet LISTES), comme aujourd'hui. Le PDF et l'affiche le reconnaissent aussi en minuscules ; pour la règle de Google dans les semaines, je n'ai pas pu le vérifier sans le vrai Google.
- **Deux véhicules avec le mot « PLATEAU »** : les deux sont en gras rouge.
- **Une règle de couleur que tu ajoutes toi-même** dans une semaine reste. Celle du plateau passe devant.
- **« Vérifier l'atelier » ne relit pas une semaine passée qui a déjà la règle** : ses lignes ne bougent plus.
- **Dans l'affiche, un jour sans chantier** ne montre pas le véhicule du jour (comme avant) : le plateau n'y apparaît donc pas ce jour-là.

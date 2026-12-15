// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — LE RANGEMENT DES ONGLETS ET L'ONGLET « ACCUEIL » (planning 1.3)
//
// Demande de Franck du 09/12/2026. Chaque nuit (programme de publication), à chaque nouvelle semaine créée, et par le menu :
//   - l'ORDRE des onglets : ACCUEIL, la semaine en cours, la semaine suivante, SÉRIES (avec « à planifier »), COMMANDES,
//     À COMMANDER, AFFICHE A3, puis le reste (les semaines plus lointaines, la semaine dernière, les autres listes de
//     l'atelier, les onglets que Franck a créés lui-même) ;
//   - les onglets MASQUÉS (ce fichier ne supprime rien) : les semaines passées depuis plus d'une semaine, et les onglets techniques ;
//   - une COULEUR d'onglet par famille (planning : bleu ; atelier et commandes : orange ; technique : gris) ;
//   - l'onglet ACCUEIL : un lien vers chaque onglet important.
// Règles de prudence :
//   - ce rangement ne supprime rien (le passage de nuit du lot 11, lui, recopie dans l'historique les semaines de plus de
//     deux mois, puis retire leur onglet : c'est dit sur la page d'accueil) ; et rien n'est jamais RÉAFFICHÉ tout seul (un onglet masqué à la main le reste) : seul le
//     menu « Afficher les onglets cachés » réaffiche ;
//   - un onglet que le programme ne connaît pas (créé par Franck) n'est ni masqué ni coloré : il est seulement rangé après
//     les autres ;
//   - seuls des onglets VISIBLES sont déplacés, et le moins possible (ceux qui sont déjà dans le bon ordre entre eux ne
//     bougent pas) ; un onglet qui va être masqué est d'abord envoyé derrière les autres : les masqués restent au fond ;
//   - l'onglet ouvert par celui qui lance la commande n'est pas masqué sous ses yeux, et il reste ouvert ;
//   - tout est fait onglet par onglet : une panne sur l'un n'empêche pas les autres, et elle est dite ;
//   - relancé sans changement, le rangement n'écrit rien.
// Les fonctions « og…_ » sont des règles (aucun service de Google) ; les fonctions « ogg…_ » touchent au Sheet.
// Ce fichier est dans les DEUX programmes (planning et publication).
// ═══════════════════════════════════════════════════════════════════════════════
const OG_VERSION = 'Onglets 1.1';
const OG_ACCUEIL = 'ACCUEIL';
const OG_COULEURS = { planning: '#3D85C6', atelier: '#E69138', technique: '#999999' };   // bleu, orange, gris
// L'onglet ACCUEIL : le titre, une ligne d'aide, puis une ligne par onglet (le lien, et à quoi il sert) ; la référence (C1)
// dit au programme si la page est à jour (elle n'est réécrite que si quelque chose a changé)
// Sous les liens (réponse de Franck du 09/12/2026) : les onglets techniques, cachés chaque nuit, avec une CASE À COCHER chacun
// (colonne C) : la cocher affiche l'onglet et l'ouvre — un lien ne peut pas ouvrir un onglet caché.
const OG_A = { ligTitre: 1, ligAide: 2, lig1: 4, colLien: 1, colQuoi: 2, colRef: 3, colCase: 3, max: 40 };
const OG_TECH_TITRE = 'ONGLETS TECHNIQUES (cachés chaque nuit) — coche la case pour afficher et ouvrir l’onglet';
const OG_TITRE = 'PLANNING LOUÉ — ACCUEIL';
const OG_AIDE = 'Clique sur un nom pour aller à l’onglet. Cette page est refaite par le programme : n’y écris rien.';
const OG_PIED = 'Les anciennes semaines et les onglets techniques sont cachés : menu « Planning Loué » → « Afficher les onglets cachés ». '
  + 'Une semaine de plus de deux mois est recopiée dans l’onglet ' + PL_ONGLETS.historique + ', puis son onglet est retiré.';

// ══════════════════════════════════════════════════════════
// LES RÈGLES (aucun service de Google)
// ══════════════════════════════════════════════════════════
// Les onglets que le programme connaît, par leur nom (pris dans les constantes des autres fichiers, jamais réécrits ici)
function ogConnus_() {
  const pl = typeof PL_ONGLETS !== 'undefined' ? PL_ONGLETS : {}, sr = typeof SR_ONGLETS !== 'undefined' ? SR_ONGLETS : {}, cd = typeof CD_ONGLETS !== 'undefined' ? CD_ONGLETS : {};
  const pa = typeof PA_ONGLETS !== 'undefined' ? PA_ONGLETS : {};      // planning 1.6 : PRÉVISION ATELIER en tête, PLACEMENTS À VENIR technique
  const liste = l => l.filter(Boolean);
  return { accueil: OG_ACCUEIL,
    // après les deux semaines, dans cet ordre (« À PLANIFIER / SÉRIES » de la demande : c'est l'onglet SÉRIES)
    tete: liste([pa.prevision, sr.series, cd.commandes, cd.aCommander, pl.affiche]),
    // puis, après les autres semaines visibles
    suite: liste([cd.recues, cd.fournisseurs, sr.faites, sr.anciennes]),
    planning: liste([OG_ACCUEIL, pl.affiche]),
    atelier: liste([pa.prevision, sr.series, sr.faites, sr.anciennes, cd.commandes, cd.aCommander, cd.recues, cd.fournisseurs]),
    technique: liste([pl.listes, pl.salaries, pl.appli, pl.absences, pl.historique, sr.reglages, pa.memoire, sr.comparer, typeof CA_LU !== 'undefined' ? CA_LU : '']),
    quoiTechnique: liste([[pl.listes, 'Les chantiers, les tâches, les véhicules, les noms courts'], [pl.salaries, 'Les gars, leur équipe, leur véhicule habituel'],
      [sr.reglages, 'Les types de séries, les réglages des commandes, les temps de la prévision, le point du lundi'], [pl.absences, 'Les absences acceptées (écrites par l’appli)'],
      [pl.historique, 'Les anciennes semaines'], [pl.appli, 'Ce que lit l’appli (ne pas modifier)'],
      [pa.memoire, 'Les placements d’atelier des semaines pas encore créées (écrit par le programme)'],
      [sr.comparer, 'Le dernier résultat du menu « Comparer prévu / réalisé » (refait par le menu)'],
      [typeof CA_LU !== 'undefined' ? CA_LU : '', 'Le calendrier des absences, tel que le programme le lit (refait à chaque saisie)']].map(x => (x[0] ? x : null))),
    quoi: liste([[pa.prevision, 'Les séries à faire, jour par jour, et la charge de l’atelier'], [sr.series, 'Les séries d’atelier : à planifier, planifiées, en cours'], [cd.commandes, 'Le suivi de toutes les commandes'],
      [cd.aCommander, 'Ce qui reste à commander'], [pl.affiche, 'L’affiche de la semaine, à imprimer'],
      [cd.recues, 'Les commandes reçues'], [cd.fournisseurs, 'Les fournisseurs et leurs délais habituels'], [sr.faites, 'Les séries terminées'],
      [sr.anciennes, 'L’historique des séries d’avant l’appli']].map(x => (x[0] ? x : null))) };
}
// La famille d'un onglet : 'planning' (une semaine, l'affiche, l'accueil), 'atelier', 'technique', ou '' (onglet inconnu)
function ogFamille_(nom, connus) {
  const k = connus || ogConnus_();
  if (plLundiDeNom_(nom) || k.planning.indexOf(nom) > -1) return 'planning';
  if (typeof caAnneeDeNom_ === 'function' && caAnneeDeNom_(nom)) return 'planning';      // (planning 1.19) le calendrier des absences
  if (k.atelier.indexOf(nom) > -1) return 'atelier';
  if (k.technique.indexOf(nom) > -1) return 'technique';
  return '';
}
// LE PLAN DE RANGEMENT. onglets = [{ nom, cache }] dans l'ordre actuel ; aujourdhui = « AAAA-MM-JJ ».
// Rend { ordre: tous les noms dans l'ordre voulu (les affichés, puis ceux à masquer, puis les déjà masqués), visibles: ceux
//        qui restent affichés (dans l'ordre voulu), masquer: ceux qu'il faut masquer (affichés aujourd'hui, dans leur ordre
//        actuel), couleurs: { nom: couleur }, courante, suivante, derniere: noms ou '' }.
// Masqués : les onglets techniques, et les semaines dont le lundi est AVANT celui de la semaine dernière (la semaine
// dernière reste affichée). Un onglet déjà masqué (par le programme ou à la main) reste masqué.
function ogPlan_(onglets, aujourdhui) {
  const k = ogConnus_(), courant = plLundi_(aujourdhui), suivant = plDecaler_(courant, 7), dernier = plDecaler_(courant, -7);
  const lignes = (onglets || []).map((o, i) => {
    const nom = String(o.nom), lundi = plLundiDeNom_(nom), famille = ogFamille_(nom, k);
    let rang = 40, cle = '';
    if (nom === k.accueil) rang = 0;
    else if (lundi && lundi === courant) rang = 1;
    else if (lundi && lundi === suivant) rang = 2;
    else if (k.tete.indexOf(nom) > -1) rang = 3 + k.tete.indexOf(nom);
    else if (lundi && lundi > suivant) { rang = 10; cle = lundi; }
    else if (lundi && lundi === dernier) rang = 11;
    else if (typeof caAnneeDeNom_ === 'function' && caAnneeDeNom_(nom)) { rang = 12; cle = nom; }      // (planning 1.19) après les semaines
    else if (k.suite.indexOf(nom) > -1) rang = 20 + k.suite.indexOf(nom);
    return { nom: nom, i: i, lundi: lundi, famille: famille, cache: !!o.cache, aMasquer: famille === 'technique' || (!!lundi && lundi < dernier), rang: rang, cle: cle };
  });
  const visibles = lignes.filter(l => !l.cache && !l.aMasquer).sort((a, b) => a.rang - b.rang || (a.cle < b.cle ? -1 : a.cle > b.cle ? 1 : 0) || a.i - b.i);
  const derriere = lignes.filter(l => l.aMasquer && !l.cache).concat(lignes.filter(l => l.cache));
  const couleurs = {};
  lignes.forEach(l => { if (l.famille) couleurs[l.nom] = OG_COULEURS[l.famille]; });
  const nomDe = lundi => { const l = visibles.filter(x => x.lundi === lundi)[0]; return l ? l.nom : ''; };
  return { ordre: visibles.concat(derriere).map(l => l.nom), visibles: visibles.map(l => l.nom), masquer: lignes.filter(l => l.aMasquer && !l.cache).map(l => l.nom),
    couleurs: couleurs, courante: nomDe(courant), suivante: nomDe(suivant), derniere: nomDe(dernier) };
}
// LES DÉPLACEMENTS à faire pour que les onglets « cibles » se suivent dans cet ordre, en bougeant le moins d'onglets possible :
// la plus longue suite d'onglets déjà rangés entre eux ne bouge pas. ordre = tous les noms, dans l'ordre actuel.
// Rend [{ nom, position }], à faire dans l'ordre : position = la place d'arrivée de l'onglet (la première est 1) parmi TOUS
// les onglets, masqués compris, au moment de ce déplacement. Un onglet qui n'est pas dans « cibles » n'est jamais déplacé.
function ogDeplacements_(ordre, cibles) {
  const liste = (ordre || []).slice(), rang = {};
  (cibles || []).forEach((n, i) => { rang[n] = i; });
  const cur = liste.filter(n => rang[n] !== undefined), lon = cur.map(() => 1), prec = cur.map(() => -1);
  let fin = -1;
  cur.forEach((n, i) => {
    for (let k = 0; k < i; k++) if (rang[cur[k]] < rang[n] && lon[k] + 1 > lon[i]) { lon[i] = lon[k] + 1; prec[i] = k; }
    if (fin < 0 || lon[i] > lon[fin]) fin = i;
  });
  const fixes = {};
  for (let i = fin; i > -1; i = prec[i]) fixes[cur[i]] = true;
  const gestes = [];
  (cibles || []).forEach((nom, k) => {
    if (fixes[nom] || liste.indexOf(nom) < 0) return;
    liste.splice(liste.indexOf(nom), 1);
    const place = k === 0 ? 0 : liste.indexOf(cibles[k - 1]) + 1;      // juste après celui qui doit le précéder
    liste.splice(place, 0, nom);
    gestes.push({ nom: nom, position: place + 1 });
  });
  return gestes;
}
// Les lignes de l'onglet ACCUEIL : [{ onglet, texte (le lien), quoi (à quoi sert l'onglet) }], dans l'ordre des onglets.
// Seulement les onglets affichés que le programme connaît (un lien vers un onglet masqué ne mènerait nulle part).
function ogAccueil_(plan) {
  const k = ogConnus_(), quoi = {};
  k.quoi.forEach(x => { quoi[x[0]] = x[1]; });
  const lignes = [];
  plan.visibles.forEach(nom => {
    if (nom === k.accueil) return;
    const lundi = plLundiDeNom_(nom);
    if (lundi) {
      const devant = nom === plan.courante ? 'Semaine en cours : ' : nom === plan.suivante ? 'Semaine suivante : ' : nom === plan.derniere ? 'Semaine dernière : ' : 'Semaine ';
      lignes.push({ onglet: nom, texte: devant + nom, quoi: plTitre_(lundi) });
    } else if (quoi[nom]) lignes.push({ onglet: nom, texte: nom, quoi: quoi[nom] });
  });
  return lignes;
}
// La seconde partie de la page d'accueil : les onglets techniques qui existent — [{ onglet, quoi }]
function ogTechniques_(existe) { return ogConnus_().quoiTechnique.filter(x => existe(x[0])).map(x => ({ onglet: x[0], quoi: x[1] })); }
// Le bilan d'un rangement, en une ligne (journal du passage de nuit)
function ogTexte_(r) {
  if (!r) return 'pas fait';
  const morceaux = [];
  if (r.accueil) morceaux.push('accueil ' + r.accueil);
  if (r.deplaces) morceaux.push(r.deplaces + ' déplacé(s)');
  if (r.masques) morceaux.push(r.masques + ' masqué(s)');
  if (r.colores) morceaux.push(r.colores + ' coloré(s)');
  if (r.remarques && r.remarques.length) morceaux.push('⚠ ' + r.remarques.join(' ; '));
  return morceaux.length ? morceaux.join(', ') : 'rien à changer';
}

// ══════════════════════════════════════════════════════════
// DANS LE SHEET
// ══════════════════════════════════════════════════════════
function oggErreur_(err) { return String(err && err.message ? err.message : err).slice(0, 120); }
function oggCache_(sh) { try { return !!sh.isSheetHidden(); } catch (err) { return false; } }
// La couleur actuelle d'un onglet, « #rrggbb » en minuscules ; '' s'il n'en a pas (ou si elle ne peut pas être lue)
function oggCouleur_(sh) {
  try {
    const c = sh.getTabColorObject();
    if (!c) return '';
    const t = String(c.asRgbColor().asHexString()).toLowerCase();
    return '#' + t.slice(-6);
  } catch (err) { return ''; }
}
// L'onglet ACCUEIL, créé en première position (une seule fois). La présentation n'est posée qu'à la création.
function oggCreerAccueil_(ss) {
  const sh = ss.insertSheet(OG_ACCUEIL, 0);
  try {
    sh.setColumnWidth(OG_A.colLien, 320);
    sh.setColumnWidth(OG_A.colQuoi, 460);
    sh.setColumnWidth(OG_A.colRef, 110);
    sh.getRange(OG_A.ligTitre, 1).setFontSize(18).setFontWeight('bold');
    sh.getRange(OG_A.lig1, OG_A.colLien, OG_A.max, 1).setFontSize(14);
    sh.getRange(OG_A.lig1, OG_A.colLien, OG_A.max, 2).setVerticalAlignment('middle');
    sh.setRowHeights(OG_A.lig1, OG_A.max, 34);
    sh.getRange(OG_A.ligTitre, OG_A.colRef).setFontColor('#B7B7B7').setFontSize(8);
    sh.setHiddenGridlines(true);
    sh.getRange(1, 1, sh.getMaxRows(), OG_A.colRef).protect().setDescription('Accueil : page refaite par le programme').setWarningOnly(true);
  } catch (err) { console.error('oggCreerAccueil_, présentation :', oggErreur_(err)); }
  return sh;
}
// L'onglet ACCUEIL est-il celui du programme ? Oui s'il est vide, s'il porte son titre, ou sa référence. Un onglet du même nom
// rempli par quelqu'un d'autre n'est JAMAIS vidé (relecture du 09/12/2026).
function oggAccueilAMoi_(sh) {
  if (sh.getLastRow() === 0) return true;
  return plTexte_(sh.getRange(OG_A.ligTitre, 1).getValue()) === plTexte_(OG_TITRE) || /^réf\. /.test(plTexte_(sh.getRange(OG_A.ligTitre, OG_A.colRef).getValue()));
}
// Écrit l'onglet ACCUEIL s'il n'est pas à jour. Rend '' (rien à changer), 'écrit', ou 'sans liens' (les liens n'ont pas pu
// être posés : les noms sont écrits quand même, et ce sera réessayé au prochain rangement).
// Un lien « #gid=… » est celui que Google Sheets écrit lui-même (Insertion → Lien → « Feuilles de ce classeur ») : il reste
// bon dans une copie du classeur, et ne contient pas l'adresse du classeur.
function oggEcrireAccueil_(ss, plan, parNom) {
  const sh = ss.getSheetByName(OG_ACCUEIL);
  if (!sh || !oggAccueilAMoi_(sh)) return '';
  const lignes = ogAccueil_(plan).slice(0, OG_A.max).filter(l => !!parNom[l.onglet]).map(l => ({ texte: l.texte, quoi: l.quoi, gid: parNom[l.onglet].getSheetId() }));
  const tech = ogTechniques_(n => !!parNom[n]);
  const ref = 'réf. ' + plEmpreinte_(OG_VERSION + JSON.stringify(lignes) + JSON.stringify(tech));
  if (plTexte_(sh.getRange(OG_A.ligTitre, OG_A.colRef).getValue()) === ref) return '';
  const haut = Math.max(sh.getLastRow(), OG_A.lig1);
  try { sh.getRange(OG_A.lig1, OG_A.colCase, haut, 1).removeCheckboxes(); } catch (err) { /* aucune case à retirer */ }
  sh.getRange(1, 1, haut, OG_A.colRef).clearContent();
  sh.getRange(OG_A.ligTitre, 1).setValue(OG_TITRE);
  sh.getRange(OG_A.ligAide, 1).setValue(OG_AIDE);
  let liens = true;
  if (lignes.length) {
    const plage = sh.getRange(OG_A.lig1, OG_A.colLien, lignes.length, 1);
    try { plage.setRichTextValues(lignes.map(l => [SpreadsheetApp.newRichTextValue().setText(l.texte).setLinkUrl('#gid=' + l.gid).build()])); }
    catch (err) { liens = false; console.error('oggEcrireAccueil_, liens :', oggErreur_(err)); plage.setValues(lignes.map(l => [l.texte])); }
    sh.getRange(OG_A.lig1, OG_A.colQuoi, lignes.length, 1).setValues(lignes.map(l => [l.quoi]));
  }
  let suite = OG_A.lig1 + lignes.length + 1;
  if (tech.length) {
    sh.getRange(suite, 1).setValue(OG_TECH_TITRE);
    sh.getRange(suite + 1, 1, tech.length, 2).setValues(tech.map(x => [x.onglet, x.quoi]));
    try { sh.getRange(suite + 1, OG_A.colCase, tech.length, 1).insertCheckboxes(); }
    catch (err) { console.error('oggEcrireAccueil_, cases :', oggErreur_(err)); }
    suite += tech.length + 2;
  }
  sh.getRange(suite, 1).setValue(OG_PIED);
  if (liens) sh.getRange(OG_A.ligTitre, OG_A.colRef).setValue(ref);
  return liens ? 'écrit' : 'sans liens';
}
// Une case cochée dans la partie « onglets techniques » de l'ACCUEIL (une saisie : aucune fenêtre possible) : l'onglet est
// affiché et ouvert, la case est décochée. Il sera caché de nouveau au passage de nuit. Rend 'ouvert', 'refusé' ou ''.
function oggSurEdition_(ss, sh, plage) {
  if (plage.getNumRows() !== 1 || plage.getNumColumns() !== 1 || plage.getColumn() !== OG_A.colCase || plage.getRow() < OG_A.lig1) return '';
  const v = plage.getValue();
  if (!(v === true || String(v).toUpperCase() === 'TRUE')) return '';
  const nom = plTexte_(sh.getRange(plage.getRow(), 1).getValue());
  plage.setValue(false);
  const cible = ogConnus_().technique.indexOf(nom) > -1 ? ss.getSheetByName(nom) : null;
  if (!cible) return '';
  try { cible.showSheet(); cible.activate(); return 'ouvert'; }
  catch (err) { console.error('oggSurEdition_ :', oggErreur_(err)); return 'refusé'; }
}
// LE RANGEMENT. options.actif = le nom de l'onglet ouvert par celui qui lance la commande (il n'est pas masqué, et il reste
// ouvert) ; rien à donner depuis une minuterie. Rend { ok, deplaces, masques, colores, accueil, remarques }.
// Ne supprime rien, ne réaffiche rien. Relancé sans changement : aucune écriture.
function oggRanger_(ss, aujourdhui, options) {
  const o = options || {}, r = { ok: true, deplaces: 0, masques: 0, colores: 0, accueil: '', remarques: [] };
  let feuilles = ss.getSheets(), active = false;
  if (!feuilles.some(sh => !!plLundiDeNom_(sh.getName()))) { r.ok = false; r.remarques.push('aucune semaine dans ce classeur : rien n’est rangé'); return r; }
  // 1. L'onglet ACCUEIL, s'il manque
  if (!ss.getSheetByName(OG_ACCUEIL)) {
    try { oggCreerAccueil_(ss); r.accueil = 'créé'; active = true; feuilles = ss.getSheets(); }
    catch (err) { r.remarques.push('onglet ' + OG_ACCUEIL + ' pas créé (' + oggErreur_(err) + ')'); }
  } else if (!oggAccueilAMoi_(ss.getSheetByName(OG_ACCUEIL))) {
    r.remarques.push('un onglet ' + OG_ACCUEIL + ' existait déjà, avec autre chose dedans : il n’est pas touché (renomme-le pour avoir la page de liens)');
  }
  const etat = feuilles.map(sh => ({ nom: sh.getName(), cache: oggCache_(sh) })), plan = ogPlan_(etat, aujourdhui), parNom = {};
  feuilles.forEach(sh => { parNom[sh.getName()] = sh; });
  // 2. Les couleurs (seulement celles qui ne sont pas déjà bonnes)
  Object.keys(plan.couleurs).forEach(nom => {
    try { if (oggCouleur_(parNom[nom]) !== plan.couleurs[nom].toLowerCase()) { parNom[nom].setTabColor(plan.couleurs[nom]); r.colores++; } }
    catch (err) { r.remarques.push('couleur de « ' + nom + ' » pas posée (' + oggErreur_(err) + ')'); }
  });
  // 3. L'ordre, AVANT de masquer : les onglets affichés qui le restent, puis ceux qui vont être masqués (ils partent au fond).
  //    « moveActiveSheet(position) » : la place d'arrivée, la première est 1, tous les onglets comptés (documentation de
  //    Google : la position ne dépasse pas le nombre d'onglets). Les places sont calculées d'avance : au premier refus, on
  //    s'arrête de déplacer (rien n'est abîmé), et l'ordre est repris au rangement suivant.
  const cibles = plan.visibles.concat(plan.masquer);
  let panne = false;
  ogDeplacements_(etat.map(e => e.nom), cibles).forEach(d => {
    if (panne) return;
    try {
      parNom[d.nom].activate();
      active = true;
      ss.moveActiveSheet(d.position);
      r.deplaces++;
    } catch (err) { panne = true; r.remarques.push('« ' + d.nom + ' » pas déplacé (' + oggErreur_(err) + ') : l’ordre sera repris au prochain rangement'); }
  });
  // 4. Masquer (jamais l'onglet ouvert, jamais le dernier onglet affiché)
  let affiches = etat.filter(e => !e.cache).length;
  plan.masquer.forEach(nom => {
    if (o.actif && nom === o.actif) { r.remarques.push('« ' + nom + ' » reste affiché : c’est l’onglet ouvert (il sera caché au prochain rangement)'); return; }
    if (affiches <= 1) { r.remarques.push('« ' + nom + ' » reste affiché : c’est le dernier onglet visible'); return; }
    try { parNom[nom].hideSheet(); affiches--; r.masques++; }
    catch (err) { r.remarques.push('« ' + nom + ' » pas masqué (' + oggErreur_(err) + ')'); }
  });
  // 5. Celui qui a lancé la commande retrouve son onglet
  if (active && o.actif && parNom[o.actif]) { try { parNom[o.actif].activate(); } catch (err) {} }
  // 6. La page d'accueil
  try {
    const e = oggEcrireAccueil_(ss, plan, parNom);
    if (e && !r.accueil) r.accueil = 'mis à jour';
    if (e === 'sans liens') r.remarques.push('onglet ' + OG_ACCUEIL + ' : les liens n’ont pas pu être posés (les noms sont écrits)');
  } catch (err) { r.remarques.push('onglet ' + OG_ACCUEIL + ' pas mis à jour (' + oggErreur_(err) + ')'); }
  // 7. Contrôle : les onglets que le programme range sont-ils dans l'ordre voulu ? (un onglet masqué à la main n'est pas regardé)
  try {
    const obtenus = ss.getSheets().map(sh => sh.getName()).filter(n => cibles.indexOf(n) > -1);
    if (!panne && JSON.stringify(obtenus) !== JSON.stringify(cibles)) r.remarques.push('l’ordre voulu n’est pas obtenu en entier (rien n’est perdu : à reprendre à la main, ou au prochain rangement)');
  } catch (err) {}
  return r;
}
// Les onglets masqués : { technique: [noms], autres: [noms] (anciennes semaines, onglets masqués à la main) }
function oggCaches_(ss) {
  const k = ogConnus_(), c = { technique: [], autres: [] };
  ss.getSheets().forEach(sh => { if (oggCache_(sh)) (k.technique.indexOf(sh.getName()) > -1 ? c.technique : c.autres).push(sh.getName()); });
  return c;
}
// Réaffiche les onglets masqués : les techniques seulement, ou tous (tout = vrai). Rend { montres: [noms], pannes: [textes] }.
function oggAfficher_(ss, tout) {
  const k = ogConnus_(), r = { montres: [], pannes: [] };
  ss.getSheets().forEach(sh => {
    let nom = '';
    try {
      nom = sh.getName();
      if (!oggCache_(sh) || (!tout && k.technique.indexOf(nom) < 0)) return;
      sh.showSheet();
      r.montres.push(nom);
    } catch (err) { r.pannes.push('« ' + nom + ' » pas réaffiché (' + oggErreur_(err) + ')'); }
  });
  return r;
}

// ── Les deux commandes du menu (programme du planning seulement : elles passent par plgCommande_) ──
function menuRangerOnglets() {
  const titre = 'Ranger les onglets';
  return plgCommande_(titre, (ss, ui) => {
    const actif = ss.getActiveSheet();
    const r = oggRanger_(ss, plgAujourdhui_(), { actif: actif ? actif.getName() : '' });
    const lignes = [];
    if (!r.ok) lignes.push('Pas fait : ' + r.remarques.join(' ; ') + '.');
    else {
      lignes.push(r.deplaces || r.masques || r.colores || r.accueil ? 'Fait : ' + ogTexte_({ accueil: r.accueil, deplaces: r.deplaces, masques: r.masques, colores: r.colores }) + '.' : 'Tout était déjà rangé : rien n’a été changé.');
      r.remarques.forEach(x => lignes.push('⚠ ' + x + '.'));
      lignes.push('');
      lignes.push('Ordre : ' + OG_ACCUEIL + ', la semaine en cours, la semaine suivante, puis l’atelier et les commandes. Les anciennes semaines et les onglets techniques sont cachés : menu « Afficher les onglets cachés ».');
    }
    ui.alert(titre, lignes.join('\n'), ui.ButtonSet.OK);
    return r;
  });
}
function menuAfficherOngletsCaches() {
  const titre = 'Afficher les onglets cachés';
  return plgCommande_(titre, (ss, ui) => {
    const c = oggCaches_(ss);
    if (!c.technique.length && !c.autres.length) { ui.alert(titre, 'Aucun onglet n’est caché.', ui.ButtonSet.OK); return null; }
    let tout = !c.technique.length;
    if (c.technique.length && c.autres.length) {
      const rep = ui.alert(titre, 'OUI : seulement les onglets techniques (' + c.technique.join(', ') + ').\n\nNON : tous les onglets cachés, c’est-à-dire aussi les ' + c.autres.length + ' autre(s) (anciennes semaines…).', ui.ButtonSet.YES_NO_CANCEL);
      if (rep !== ui.Button.YES && rep !== ui.Button.NO) return null;
      tout = rep === ui.Button.NO;
    }
    const r = oggAfficher_(ss, tout);
    const lignes = [r.montres.length + ' onglet(s) réaffiché(s), tout à droite : ' + r.montres.join(', ') + '.'];
    r.pannes.forEach(x => lignes.push('⚠ ' + x + '.'));
    lignes.push('');
    lignes.push('Ils seront cachés de nouveau cette nuit, ou tout de suite par le menu « Ranger les onglets ».');
    ui.alert(titre, lignes.join('\n'), ui.ButtonSet.OK);
    return r;
  });
}

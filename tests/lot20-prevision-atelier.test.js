// Tests du lot 20 (planning 1.6) — L'ONGLET « PRÉVISION ATELIER » (planning/PrevisionAtelier.gs et PrevisionSaisie.gs) :
//   node tests/lot20-prevision-atelier.test.js
// Les règles (sans Google), puis l'onglet dans un faux Google : la saisie dans les deux sens, les semaines pas encore créées,
// le versement, les écarts, le programme de publication. Tous les noms sont inventés.
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { creerFaux, charger } = require('./faux-google-planning');
const { LIVRAISONS, assembler } = require('../outils/construire-planning');

const j = x => JSON.stringify(x);
const egal = (a, b, m) => assert.strictEqual(j(a), j(b), m);
let reussis = 0;
function test(nom, fn) {
  try { fn(); reussis++; console.log('  ✓ ' + nom); }
  catch (e) { console.log('  ✗ ' + nom + '\n    ' + String(e.stack || e.message).split('\n').slice(0, 8).join('\n    ')); process.exitCode = 1; }
}
const COMMUNS = ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'PrevisionAtelier.gs'];
const FICHIERS = COMMUNS.concat(['Affiche.gs', 'PrevisionSaisie.gs', 'Placer.gs', 'Planning.gs']);
const R = () => { const g = creerFaux({ classeurs: { P: { onglets: {} } }, actif: 'P' }); return charger(g, ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Prevision.gs', 'PrevisionAtelier.gs']); };
const REG = { 'B0012': { numero: 'B0012' }, 'B0203': { numero: 'B0203' } };
const GARS = [{ nom: 'Paul M.', code: 'P' }, { nom: 'Thomas R.', code: 'T' }];

console.log('Lot 20 — les règles');
test('les initiales : la plus courte écriture qui distingue les gars ; deux mêmes prénoms → prénom + nom ; jamais deux fois la même', () => {
  const r = R(), codes = l => r.paCodes_(l).map(x => x.code);
  egal(codes(['Bastien T.', 'Paul M.']), ['B', 'P']);
  egal(codes(['Thomas R.', 'Tom V.', 'Paul M.']), ['TH', 'TO', 'P']);
  egal(codes(['Thomas R.', 'Thomas B.']), ['TR', 'TB']);
  egal(codes(['Thomas R.', 'Thomas R']).length, 2);
  assert.ok(new Set(codes(['Thomas R.', 'Thomas R', 'Tristan'])).size === 3, 'trois écritures différentes');
});
test('ce qui est tapé dans une case de jour : une initiale, le début d’un nom, deux gars (« p+t »), la part de journée ignorée', () => {
  const r = R();
  egal(r.paLireSaisie_('p', GARS), { noms: ['Paul M.'], inconnus: [] });
  egal(r.paLireSaisie_(' +P+T ', GARS), { noms: ['Paul M.', 'Thomas R.'], inconnus: [] });
  egal(r.paLireSaisie_('T½', GARS), { noms: ['Thomas R.'], inconnus: [] });
  egal(r.paLireSaisie_('tho, paul', GARS), { noms: ['Thomas R.', 'Paul M.'], inconnus: [] });
  egal(r.paLireSaisie_('z', GARS), { noms: [], inconnus: ['z'] });
  egal(r.paLireSaisie_('', GARS), { noms: [], inconnus: [] });
});
test('PLACEMENTS À VENIR relu : une ligne illisible est gardée (jamais utilisée), une série fermée ou une semaine passée sont retirées, un doublon compte une fois', () => {
  const r = R();
  const m = r.paMemoire_([['B0012', '2026-12-01', 'Paul M.', ''], ['b12', '2026-12-01', 'paul m.', ''], ['B0012', 'mardi', 'Paul M.', ''], ['B0999', '2026-12-01', 'Paul M.', ''],
    ['B0012', '2026-11-10', 'Paul M.', ''], ['B0012', '2026-12-05', 'Paul M.', ''], ['', '', '', '']], { B0012: true }, '2026-11-16');
  egal(m.entrees, [{ numero: 'B0012', jour: '2026-12-01', nom: 'Paul M.', probleme: '' }]);
  egal(m.illisibles.map(x => x[1]), ['mardi', '2026-12-05'], 'un samedi n’est pas un jour de l’atelier');
  egal(m.retirees.length, 2);
});
test('ajouter une série dans une case : case vide, titre resté seul, après une demi-absence, case occupée (au-dessus) ; déjà là : rien', () => {
  const r = R(), a = (avant, tache) => r.paAjouter_(avant, tache === undefined ? 'Huisseries' : tache, 'B0012 Huiss. 901', 'B0012', REG);
  egal(a(''), 'Huisseries\nB0012 Huiss. 901');
  egal(a('', ''), 'B0012 Huiss. 901');
  egal(a('Huisseries'), 'Huisseries\nB0012 Huiss. 901', 'le titre recopié de la semaine d’avant ne devient pas un autre travail');
  egal(a('½ Congés'), '½ Congés\nHuisseries\nB0012 Huiss. 901');
  egal(a('Rangement'), 'Huisseries\nB0012 Huiss. 901\nRangement', 'au-dessus : « Rangement » ne devient pas le titre de la série');
  egal(a('Huisseries\nB0203 Huiss. 903'), 'Huisseries\nB0203 Huiss. 903\nB0012 Huiss. 901', '(planning 1.11) le même titre déjà là : la série dessous, un seul titre');
  egal(a('Huisseries\nB0012 finir les bâtis'), 'Huisseries\nB0012 finir les bâtis');
});
test('retirer une série d’une case : ses lignes, et son titre s’il ne sert plus ; le reste de la case ne bouge pas', () => {
  const r = R(), x = avant => r.paRetirer_(avant, 'Huisseries', 'B0012', REG);
  egal(x('Huisseries\nB0012 Huiss. 901'), '');
  egal(x('Huisseries\nB0012 finir les bâtis\nRangement'), 'Rangement', '« B0012 finir les bâtis » est une ligne de la série');
  egal(x('Huisseries\nB0012 Huiss. 901\nB0203 Huiss. 903'), 'Huisseries\nB0203 Huiss. 903', 'le titre sert encore à l’autre série');
  egal(x('½ Congés\nB0012 Huiss. 901'), '½ Congés');
  egal(x('Placards\nB0012 Huiss. 901'), 'Placards', 'un titre qui n’est pas la tâche de la série reste');
  egal(x('SAV Dupont\nB0012 Huiss. 901'), 'SAV Dupont', 'un texte tapé à la main reste');
  egal(x('Huisseries\nB0012 Huiss. 901\n901 LES TILLEULS'), 'Huisseries\n901 LES TILLEULS', '(relecture) le titre sert encore au chantier écrit dessous');
  egal(x('Huisseries\nB0012 Huiss. 901\nB0012 finir les bâtis'), '', 'toutes ses lignes, puis son titre');
  egal(x('Huisseries\nB0012 Huiss. 901\n½ 901 LES TILLEULS'), 'Huisseries\n½ 901 LES TILLEULS', 'un chantier avec une part de journée est un chantier');
  egal(x('Rangement\nHuisseries\nB0012 Huiss. 901'), 'Rangement', 'seule la ligne juste au-dessus est son titre');
  egal(x('901 LES TILLEULS\nB0012 Huiss. 901'), '901 LES TILLEULS', 'un chantier n’est pas un titre');
  egal(x('Rangement'), 'Rangement');
});
test('les absences acceptées (journal) et les semaines pas encore créées : férié, absence, séries ; lues comme une vraie semaine', () => {
  const r = R();
  const abs = r.paAbsences_([['A1', 'Paul M.', '2026-12-21', '2026-12-22', 'journée', 'Congés'], ['A2', 'Thomas R.', new Date(2026, 11, 23), '23/12/2026', 'Matin', 'RTT'], ['A3', '', '2026-12-21', '2026-12-21', '', '']]);
  egal(abs, { 'paul m.': { '2026-12-21': 'Congés', '2026-12-22': 'Congés' }, 'thomas r.': { '2026-12-23': '½ RTT' } });
  const s = r.paSemainesAVenir_({ entrees: [{ numero: 'B0012', jour: '2026-12-23', nom: 'Thomas R.' }, { numero: 'B0012', jour: '2026-12-24', nom: 'Paul M.' }], lundis: ['2026-12-21', '2026-12-28'],
    gars: ['Paul M.', 'Thomas R.'], ferie: iso => r.psFerie_(iso, {}), absences: abs });
  egal(s.map(x => [x.lundi, x.virtuelle]), [['2026-12-21', true], ['2026-12-28', true]]);
  egal(s[0].atelier, [{ nom: 'Paul M.', jours: ['Congés', 'Congés', '', 'B0012', 'Férié'] }, { nom: 'Thomas R.', jours: ['', '', '½ RTT\nB0012', '', 'Férié'] }]);
  egal(s[1].atelier[0].jours[4], 'Férié', 'le 1er janvier');
  egal(r.paPlacements_(s, REG), { B0012: [{ jour: '2026-12-23', nom: 'Thomas R.' }, { jour: '2026-12-24', nom: 'Paul M.' }] });
  egal(r.srPlacements_(s, REG).B0012.length, 2, 'le calcul des états les compte');
  egal(s[0].lignesDe['thomas r.'], 2);
});
test('la charge : un jour férié compte comme une absence même s’il n’est pas tapé dans la case', () => {
  const r = R(), s = [{ lundi: '2026-12-21', atelier: [{ nom: 'Paul M.', jours: ['B0012', '', '', '', 'B0012'] }] }];
  const sans = r.pvCharge_(s, { B0012: 14 }, REG, 7), avec = r.pvCharge_(s, { B0012: 14 }, REG, 7, iso => r.psFerie_(iso, {}));
  egal([sans.parSemaine['2026-12-21'].gars[0].dispo, sans.poids.B0012], [5, 2]);
  egal([avec.parSemaine['2026-12-21'].gars[0].dispo, avec.poids.B0012], [4, 1], 'le 25/12 n’est pas un jour disponible, et la série n’y est pas comptée');
});
test('ce que demande une saisie : ajout, retrait, remplacement ; refus du passé, du férié, de l’absent, de l’initiale inconnue', () => {
  const r = R();
  const o = cellules => r.paDemande_({ cellules: cellules, lig1: 10, numeros: ['B0012', 'B0203'], lundi0: '2026-11-16', nbSemaines: 16, gars: GARS, aujourdhui: '2026-11-19',
    ferie: iso => r.psFerie_(iso, {}), placements: { B0012: [{ jour: '2026-11-24', nom: 'Paul M.' }] }, absent: (nom, jour) => nom === 'Thomas R.' && jour === '2026-11-26' });
  const col = iso => 12 + Math.round((Date.parse(iso) - Date.parse('2026-11-16')) / 86400000 / 7 | 0) * 5 + (new Date(iso).getUTCDay() + 6) % 7;
  egal(o([{ ligne: 10, colonne: col('2026-11-25'), texte: 'p' }]).ops, [{ numero: 'B0012', jour: '2026-11-25', ajouter: ['Paul M.'], retirer: [] }]);
  egal(o([{ ligne: 10, colonne: col('2026-11-24'), texte: '' }]).ops, [{ numero: 'B0012', jour: '2026-11-24', ajouter: [], retirer: ['Paul M.'] }]);
  egal(o([{ ligne: 10, colonne: col('2026-11-24'), texte: 't' }]).ops, [{ numero: 'B0012', jour: '2026-11-24', ajouter: ['Thomas R.'], retirer: ['Paul M.'] }]);
  egal(o([{ ligne: 10, colonne: col('2026-11-24'), texte: 'P' }]).ops, [], 'déjà placé : rien à faire');
  egal(o([{ ligne: 11, colonne: col('2026-11-19'), texte: 'p' }]).aujourdhui, true);
  const refus = t => o([{ ligne: 11, colonne: t[0], texte: t[1] }]);
  assert.ok(/passé/.test(refus([col('2026-11-17'), 'p']).refus[0]) && !refus([col('2026-11-17'), 'p']).ops.length);
  assert.ok(/jour non travaillé \(Noël\)/.test(refus([col('2026-12-25'), 'p']).refus[0]));
  assert.ok(/Thomas R\. est absent/.test(refus([col('2026-11-26'), 't']).refus[0]));
  assert.ok(/« z » n’est pas l’initiale/.test(refus([col('2026-11-25'), 'z']).refus[0]));
  egal(o([{ ligne: 9, colonne: col('2026-11-25'), texte: 'p' }, { ligne: 10, colonne: 5, texte: 'p' }, { ligne: 12, colonne: col('2026-11-25'), texte: 'p' }]), { ops: [], refus: [], aujourdhui: false }, 'hors des lignes de séries ou hors des jours : rien');
});
test('la grille : les titres, une ligne par série triée par délai, la couleur du gars, le rouge après le délai, les alertes, la charge', () => {
  const r = R();
  const g = r.paGrille_({ aujourdhui: '2026-11-19', nbSemaines: 4, gars: [{ nom: 'Paul M.', code: 'P', couleur: '#BDD7EE' }], ferie: () => '', ecarts: ['B0012 Paul M. : pas encore versé'],
    series: [{ numero: 'B0203', chantier: 'LES LILAS', type: 'Étagères', delai: '2026-S49', cdt: 'Franck', qte: 12, heures: null, jours: null, reste: null },
      { numero: 'B0012', chantier: 'LES TILLEULS', type: 'Huisseries', delai: '2026-S48', qte: 8, heures: 21, jours: 3, reste: 1, materiel: true, nonVerse: true }],
    placements: { B0012: [{ jour: '2026-11-24', nom: 'Paul M.' }, { jour: '2026-12-01', nom: 'Paul M.' }, { jour: '2026-12-01', nom: 'Inconnu' }] },
    charge: { '2026-11-23': { gars: [{ nom: 'Paul M.', heures: 7, jours: 6, dispo: 5, reste: -1 }], total: { heures: 7, jours: 6, dispo: 5, reste: -1 } } } });
  egal([g.valeurs.length, g.nbCol, g.lig1, g.numeros], [10, 31, 9, ['B0012', 'B0203']]);
  egal(g.valeurs[1][1], '2026-11-16');
  assert.ok(/1 écart\(s\) : B0012 Paul M\./.test(g.valeurs[0][11]), g.valeurs[0][11]);
  egal(g.valeurs[1][11], 'S47 · 16/11');
  egal(g.valeurs[7].slice(0, 11), r.lire('PA_TITRES'));
  egal(g.valeurs[8].slice(0, 11), ['', 'LES TILLEULS', 'Huisseries', 'S48', 8, 'B0012', 'P, Inc', 21, 3, 1, '⚠ après délai · matériel · non versé']);
  egal(g.valeurs[9].slice(0, 11), ['Franck', 'LES LILAS', 'Étagères', 'S49', 12, 'B0203', '', '', '', '', '⚠ sans heures']);
  const c = iso => 11 + Math.floor((Date.parse(iso) - Date.parse('2026-11-16')) / 86400000 / 7) * 5 + (new Date(iso).getUTCDay() + 6) % 7;
  egal([g.valeurs[8][c('2026-11-24')], g.fonds[8][c('2026-11-24')], g.couleurs[8][c('2026-11-24')]], ['P', '#BDD7EE', '#000000']);
  egal([g.valeurs[8][c('2026-12-01')], g.couleurs[8][c('2026-12-01')], g.gras[8][c('2026-12-01')]], ['+P+Inc', r.lire('PL_ROUGE'), 'bold'], 'placée après son délai : en rouge');
  egal(g.fonds[8][c('2026-11-25')], r.lire('PA_FOND').delai, 'la semaine du délai est marquée');
  egal([g.valeurs[4][1], g.valeurs[4][c('2026-11-23')], g.couleurs[4][c('2026-11-23')]], ['Paul M.', '6/5', r.lire('PL_ROUGE')], 'un gars trop chargé : en rouge');
  egal(g.valeurs[6][c('2026-11-23')], '1', 'le reste à placer des séries dont le délai est arrivé');
  egal(r.paAlerteMateriel_('⚠ après délai · non versé', true), '⚠ après délai · matériel · non versé');
  egal(r.paAlerteMateriel_('⚠ matériel', false), '');
});

// ── Dans le faux Google : jeudi 19/11/2026 (semaine 2026-S47). Deux semaines créées (S47, S48), Paul M. et Thomas R. à l'atelier ──
const LISTES = () => [
  ['N°', 'Chantier', 'Nom court (affiche)', 'Liste de saisie', '', 'Véhicule', 'Couleur', '', 'Autres cas', '', 'Tâches', '', 'Liste des chantiers', 'jamais mise à jour', '', 'Conducteur (écrit par le programme)'],
  ['901', 'LES TILLEULS', 'Tilleuls', '', '', 'Plateau 1', '#FFE0B2', '', 'Absent', '', 'Huisseries', '', 'Mettre à jour maintenant', false, '', 'Franck Dupont'],
  ['903', 'LES LILAS', '', '', '', 'Fourgon 2', '#C8E6C9', '', 'Congés', '', 'Placards', '', '', '', '', ''],
];
const SALARIES = () => [['Nom', 'Équipe', 'Véhicule habituel', 'Compte de l’appli'], ['Kévin L.', 'Pose', 'Plateau 1', 'poseur01']];
const semaine = lundi => ({ lundi: lundi, publier: false, etat: '',
  pose: [{ nom: 'Kévin L.', vehicule: 'Plateau 1', jours: ['901 LES TILLEULS', '', '', '', ''], vehiculesJour: ['', '', '', '', ''] }],
  atelier: [{ nom: 'Paul M.', jours: ['', '', '', '', ''] }, { nom: 'Thomas R.', jours: ['', '', '', '', ''] }] });
const PA = 'PRÉVISION ATELIER', MEM = 'PLACEMENTS À VENIR';
function installe(options) {
  const o = options || {};
  const g = creerFaux({ classeurs: { PLANNING: { nom: 'Planning Loué', onglets: { 'LISTES': LISTES(), 'SALARIÉS': SALARIES() } } }, actif: 'PLANNING' });
  g.onglet('PLANNING', 'LISTES').maxColonnes = 26;
  const ctx = charger(g, FICHIERS), ss = g.classeurs.PLANNING.api;
  const p = { g: g, ctx: ctx, ss: ss };
  (o.semaines || [['2026-S47', '2026-11-16'], ['2026-S48', '2026-11-23']]).forEach(x => { const sh = ss.insertSheet(x[0], 0); ctx.plgEcrireSemaine_(ss, sh, semaine(x[1]), ctx.plgListes_(ss)); });
  ctx.srgInstaller_(ss);
  // ces tests ont été écrits avec un vendredi fabriqué : le réglage (posé à « non » par l'installation) est remis à « oui » ; le vendredi sans fabrication a ses propres tests
  if (!o.vendrediFerme) ss.getSheetByName('RÉGLAGES ATELIER').getRange(11, 14).setValue('oui');
  p.series = g.onglet('PLANNING', 'SÉRIES');
  [['B0012', 'LES TILLEULS', 'Huisseries', '2026-S48', 'à planifier', '', '', '', '', '', '', '', 'poseur01', 'cond01', '', '', 'ref-0001-aaaa', ''],
    ['B0103', 'LES LILAS', 'Étagères', '2026-S50', 'à planifier', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-0002-aaaa', ''],
    ['B0050', 'LES LILAS', 'Huisseries', '2026-S40', 'faite', '', '', '', '', '', '', '', '', 'cond01', new Date(2026, 9, 2), '', 'ref-0003-aaaa', '']].forEach(l => p.series.lignes.push(l.slice()));
  p.sem = nom => g.onglet('PLANNING', nom);
  p.ligneDe = (nom, gars) => p.sem(nom).lignes.findIndex(l => l[1] === gars && l[7] === 'A') + 1;
  p.cases = (nom, gars) => p.sem(nom).lignes[p.ligneDe(nom, gars) - 1].slice(2, 7).map(x => String(x || ''));
  p.taper = (nom, gars, jour, texte) => { const sh = ss.getSheetByName(nom), l = p.ligneDe(nom, gars), c = 3 + jour; sh.getRange(l, c).setValue(texte); ctx.onEdit({ range: sh.getRange(l, c), source: ss }); };
  p.serie = numero => p.series.lignes.filter(l => l[0] === numero)[0];
  // heures de la fiche de B0012 : 21 h → 3 jours de 7 h (ce premier calcul dessine la grille)
  const sh = ss.getSheetByName('SÉRIES'), l = p.series.lignes.findIndex(x => x[0] === 'B0012') + 1;
  sh.getRange(l, 19).setValue(21); ctx.onEdit({ range: sh.getRange(l, 19), source: ss });
  // ── la grille ──
  p.pa = () => g.onglet('PLANNING', PA);
  p.ligne = numero => p.pa().lignes.findIndex(x => x[6] === numero) + 1;      // (planning 1.11 : « N° » est la 7e colonne)
  p.col = iso => 14 + Math.floor((Date.parse(iso) - Date.parse(String(p.pa().lignes[1][1]))) / 86400000 / 7) * 5 + (new Date(iso).getUTCDay() + 6) % 7;
  p.caseDe = (numero, iso) => String(p.pa().lignes[p.ligne(numero) - 1][p.col(iso) - 1] || '');
  p.fond = (numero, iso) => p.pa().fonds[p.ligne(numero) + ':' + p.col(iso)];
  p.gauche = numero => p.pa().lignes[p.ligne(numero) - 1].slice(0, 13);
  // une frappe dans la grille : la case est écrite (comme le fait Sheets), puis onEdit est appelé avec ce qui a été tapé
  p.ecrire = (numero, iso, texte) => { ss.getSheetByName(PA).getRange(p.ligne(numero), p.col(iso)).setValue(texte); };
  p.editer = (numero, iso, texte) => ctx.onEdit({ range: ss.getSheetByName(PA).getRange(p.ligne(numero), p.col(iso)), source: ss, value: texte === '' ? undefined : texte });
  p.frappe = (numero, iso, texte) => { g.journal.length = 0; p.ecrire(numero, iso, texte); p.editer(numero, iso, texte); return p.toasts(); };
  p.toasts = () => g.journal.filter(x => x[1] === 'toast').map(x => String(x[2]));
  p.mem = () => g.onglet('PLANNING', MEM).lignes.slice(1).filter(x => x && x.slice(0, 4).some(v => v !== '' && v !== undefined)).map(x => x.slice(0, 4).map(v => (v === undefined ? '' : v)));
  p.garder = lignes => { const m = ss.getSheetByName(MEM); m.getRange(2, 1, lignes.length, 4).setValues(lignes); };
  p.calculer = options2 => ctx.srgCalculer_(ss, ctx.plgAujourdhui_(), options2);
  p.charge = (gars, lundi) => { const l = p.pa().lignes.findIndex(x => x[1] === gars); return String(p.pa().lignes[l][p.col(lundi) - 1] || ''); };
  p.temoin = () => String(p.pa().lignes[0][13]);
  p.erreurs = () => g.journal.filter(x => x[0] === 'console').map(x => x[2]);
  return p;
}
const BLOC = 'Huisseries\nB0012 Huiss. 901';
const r_fermees = p => p.ctx.paFermeesPlacees_([['B0050', '', '', '', 'faite'], ['B0012', '', '', '', 'Annulée']], { B0050: [{ jour: '2026-11-19', nom: 'Paul M.' }], B0012: [{ jour: '2026-11-18', nom: 'Paul M.' }] }, '2026-11-19');      // faite aujourd'hui, annulée hier : rien

console.log('\nLot 20 — l’onglet dans le Sheet');
test('l’installation crée PRÉVISION ATELIER et PLACEMENTS À VENIR ; la grille : 24 semaines, les séries ouvertes triées par délai, le conducteur, la charge par gars', () => {
  const p = installe();
  assert.ok(p.g.noms('PLANNING').indexOf(PA) > -1 && p.g.noms('PLANNING').indexOf(MEM) > -1, j(p.g.noms('PLANNING')));
  const l = p.pa().lignes;
  egal([l[1][1], typeof l[1][1]], ['2026-11-16', 'string'], 'le premier lundi reste un texte');
  egal([l[1][11], l[1][11 + 75], l[1][11 + 115], l[1].length, l[2].slice(11, 16), l[3].slice(11, 16)], ['S47 · 16/11', 'S09 · 01/03', 'S17 · 26/04', 11 + 120, ['16', '17', '18', '19', '20'], ['L', 'M', 'M', 'J', 'V']]);
  egal(l.slice(4, 6).map(x => x.slice(0, 2)), [['P', 'Paul M.'], ['T', 'Thomas R.']]);
  egal([p.ligne('B0012'), p.ligne('B0103'), p.ligne('B0050')], [10, 11, 0], 'une série faite n’est pas dans la grille');
  egal(p.gauche('B0012'), ['Franck', 'LES TILLEULS', 'Huisseries', 'S48', '', 'B0012', '', 21, 3, 3, '']);
  egal(p.gauche('B0103').slice(5), ['B0103', '', '', '', '', '⚠ sans heures']);
  egal([p.charge('Paul M.', '2026-11-16'), p.charge('Paul M.', '2026-12-21'), p.charge('Thomas R.', '2026-11-30')], ['0/5', '0/4', '0/5'], 'S52 : le 25/12 est retiré ; S49, pas encore créée : les gars de la dernière semaine créée');
  egal(p.temoin(), 'Rien à signaler.');
  egal(p.pa().figees, 9, 'les titres restent à l’écran');
  egal(p.erreurs(), []);
  // relancée : rien n'est recréé ; recalculé sans changement : rien n'est réécrit
  const avant = p.pa().ecritures;
  assert.ok(!p.ctx.pagInstaller_(p.ss).length);
  p.calculer();
  egal(p.pa().ecritures, avant, 'aucune écriture quand rien ne change');
});
test('une initiale tapée dans une semaine déjà créée : la case du gars reçoit la tâche et la série, tout de suite ; la grille est remise au propre', () => {
  const p = installe();
  egal(p.frappe('B0012', '2026-11-24', 'p'), []);
  egal(p.cases('2026-S48', 'Paul M.'), ['', BLOC, '', '', '']);
  egal([p.serie('B0012')[4], p.serie('B0012')[17], p.serie('B0012')[23], p.serie('B0012')[24]], ['planifiée', '|2026-S48|', 1, 2]);
  egal([p.caseDe('B0012', '2026-11-24'), p.fond('B0012', '2026-11-24'), p.gauche('B0012')[6], p.gauche('B0012')[9]], ['P', '#BDD7EE', 'P', 2], 'la minuscule tapée est remise en majuscule, avec la couleur de Paul');
  egal(p.charge('Paul M.', '2026-11-23'), '1/5');
  egal(p.mem(), [], 'rien n’est gardé à part : la semaine existe');
  // deux gars le même jour, puis un seul
  egal(p.frappe('B0012', '2026-11-24', 'p+t'), []);
  egal([p.caseDe('B0012', '2026-11-24'), p.cases('2026-S48', 'Thomas R.')[1]], ['+P+T', BLOC]);
  egal(p.frappe('B0012', '2026-11-24', 't'), []);
  egal([p.caseDe('B0012', '2026-11-24'), p.cases('2026-S48', 'Paul M.')[1], p.cases('2026-S48', 'Thomas R.')[1]], ['T', '', BLOC]);
  // effacer : la série est retirée de la case, elle redevient « à planifier »
  egal(p.frappe('B0012', '2026-11-24', ''), []);
  egal([p.cases('2026-S48', 'Thomas R.')[1], p.serie('B0012')[4], p.caseDe('B0012', '2026-11-24'), p.gauche('B0012')[9]], ['', 'à planifier', '', 3]);
  egal(p.erreurs(), []);
});
test('une case déjà occupée : la série est écrite au-dessus (journée partagée) ; au retrait, le reste de la case est gardé', () => {
  const p = installe();
  p.taper('2026-S48', 'Paul M.', 2, 'Rangement');
  p.frappe('B0012', '2026-11-25', 'p');
  egal(p.cases('2026-S48', 'Paul M.')[2], BLOC + '\nRangement');
  egal(p.caseDe('B0012', '2026-11-25'), 'P', '(planning 1.9) plus de « ½ » dans la grille');
  p.frappe('B0012', '2026-11-25', '');
  egal(p.cases('2026-S48', 'Paul M.')[2], 'Rangement');
});
test('dans l’autre sens : une série tapée, déplacée ou retirée dans une case de la semaine met la grille à jour', () => {
  const p = installe();
  p.taper('2026-S48', 'Thomas R.', 3, 'hui b12');
  egal([p.caseDe('B0012', '2026-11-26'), p.fond('B0012', '2026-11-26'), p.gauche('B0012')[6]], ['T', '#C6E0B4', 'T']);
  p.taper('2026-S48', 'Thomas R.', 3, '');
  p.taper('2026-S48', 'Paul M.', 4, 'b12');
  egal([p.caseDe('B0012', '2026-11-26'), p.caseDe('B0012', '2026-11-27'), p.gauche('B0012')[6]], ['', 'P', 'P']);
  egal(p.erreurs(), []);
});
test('une semaine PAS ENCORE CRÉÉE : le placement est gardé dans PLACEMENTS À VENIR, compté partout (état, jours placés, charge), sans toucher aucune semaine', () => {
  const p = installe();
  egal(p.frappe('B0012', '2026-12-01', 't'), []);
  egal(p.mem(), [['B0012', '2026-12-01', 'Thomas R.', '']]);
  egal([p.serie('B0012')[4], p.serie('B0012')[17], p.serie('B0012')[23], p.serie('B0012')[24]], ['planifiée', '|2026-S49|', 1, 2]);
  egal([p.caseDe('B0012', '2026-12-01'), p.charge('Thomas R.', '2026-11-30'), p.charge('Paul M.', '2026-11-30')], ['T', '1/5', '0/5']);
  assert.ok(/après délai/.test(p.gauche('B0012')[10]), 'placée en S49 pour un délai en S48 : ' + p.gauche('B0012')[10]);
  // effacée : la ligne gardée part
  p.frappe('B0012', '2026-12-01', '');
  egal([p.mem(), p.serie('B0012')[4], p.caseDe('B0012', '2026-12-01')], [[], 'à planifier', '']);
});
test('« Créer la semaine suivante » : les placements gardés sont écrits dans les cases de la nouvelle semaine, et la mémoire est vidée', () => {
  const p = installe();
  p.frappe('B0012', '2026-12-01', 't'); p.frappe('B0012', '2026-12-02', 't'); p.frappe('B0103', '2026-12-08', 'p');
  p.ss.setActiveSheet(p.ss.getSheetByName('2026-S48'));
  const r = p.ctx.plgCreerSuivante_(p.ss);
  egal([r.nom, r.verses], ['2026-S49', 2]);
  assert.ok(/2 placement\(s\) prévu\(s\) dans l’onglet PRÉVISION ATELIER ont été écrits/.test(r.message), r.message);
  egal(p.cases('2026-S49', 'Thomas R.'), ['', BLOC, BLOC, '', '']);
  egal(p.mem(), [['B0103', '2026-12-08', 'Paul M.', '']], 'ce qui est prévu pour S50 reste gardé');
  egal([p.caseDe('B0012', '2026-12-01'), p.caseDe('B0103', '2026-12-08'), p.serie('B0012')[23]], ['T', 'P', 2]);
  egal(p.temoin(), 'Rien à signaler.');
  // rejouable : un second calcul n'écrit rien de plus
  const avant = p.sem('2026-S49').ecritures;
  p.calculer();
  egal(p.sem('2026-S49').ecritures, avant);
  egal(p.erreurs(), []);
});
test('un placement gardé qui ne peut pas être versé (le gars n’est plus dans l’atelier de la semaine) : il reste, avec la raison, il n’est compté nulle part, et c’est signalé', () => {
  const p = installe();
  p.frappe('B0012', '2026-12-01', 't');
  // la semaine S49 est créée SANS Thomas
  const s = semaine('2026-11-30'); s.atelier = [{ nom: 'Paul M.', jours: ['', '', '', '', ''] }];
  p.ctx.plgEcrireSemaine_(p.ss, p.ss.insertSheet('2026-S49', 0), s, p.ctx.plgListes_(p.ss));
  const r = p.calculer();
  egal(r.verses, 0);
  assert.ok(/Thomas R\. n’est pas dans l’atelier de la semaine 2026-S49/.test(p.mem()[0][3]), j(p.mem()));
  egal([p.serie('B0012')[4], p.serie('B0012')[23]], ['à planifier', ''], 'jamais compté tant qu’il n’est pas dans une case');
  assert.ok(/1 écart\(s\) : B0012 Thomas R\. mar\. 01\/12 : pas encore versé/.test(p.temoin()), p.temoin());
  assert.ok(/non versé/.test(p.gauche('B0012')[10]), p.gauche('B0012')[10]);
  egal(p.caseDe('B0012', '2026-12-01'), '', 'la grille ne montre que ce qui est vraiment dans la semaine');
  // Thomas est ajouté à la semaine : le calcul suivant verse le placement
  p.ss.setActiveSheet(p.ss.getSheetByName('2026-S49'));
  p.ctx.plgAjouter_(p.ss, 'Thomas R.', 'atelier');
  egal([p.mem(), p.cases('2026-S49', 'Thomas R.')[1], p.temoin(), p.serie('B0012')[4]], [[], BLOC, 'Rien à signaler.', 'planifiée']);
});
test('un placement gardé ne fait jamais passer une série « en cours » : gardé pour la semaine en cours sans onglet, il attend et il est signalé', () => {
  const p = installe({ semaines: [['2026-S46', '2026-11-09']] });      // la semaine en cours (S47) n'est pas créée
  p.garder([['B0012', '2026-11-19', 'Paul M.', ''], ['B0012', '2026-11-24', 'Paul M.', '']]);
  p.calculer();
  egal([p.serie('B0012')[4], p.serie('B0012')[17]], ['planifiée', '|2026-S48|'], 'seul le placement d’une semaine À VENIR compte');
  assert.ok(/la semaine en cours n’est pas créée/.test(p.temoin()), p.temoin());
  egal(p.mem().length, 2, 'rien n’est perdu');
  // taper aujourd'hui dans la grille : refusé (la semaine n'existe pas)
  assert.ok(/la semaine 2026-S47 n’est pas créée/.test(p.frappe('B0103', '2026-11-20', 'p')[0]));
});
test('les refus : jour passé, initiale inconnue, jour férié, gars absent, trop de travaux dans la case — la case est remise comme avant, et c’est dit', () => {
  const p = installe();
  assert.ok(/ce jour est passé/.test(p.frappe('B0012', '2026-11-17', 'p')[0]));
  egal(p.caseDe('B0012', '2026-11-17'), '');
  assert.ok(/« z » n’est pas l’initiale d’un gars/.test(p.frappe('B0012', '2026-11-24', 'z')[0]));
  assert.ok(/jour non travaillé \(Noël\)/.test(p.frappe('B0012', '2026-12-25', 'p')[0]));
  p.taper('2026-S48', 'Paul M.', 0, 'Congés');
  assert.ok(/Paul M\. est absent ce jour-là/.test(p.frappe('B0012', '2026-11-23', 'p')[0]));
  p.ss.getSheetByName('2026-S48').getRange(p.ligneDe('2026-S48', 'Thomas R.'), 3).setValue('B0103 Étag. 903\nB0050 Huiss. 903\nRangement');      // deux séries et autre chose : 3 travaux
  assert.ok(/contient déjà 3 travaux/.test(p.frappe('B0012', '2026-11-23', 't')[0]), j(p.toasts()));
  egal([p.caseDe('B0012', '2026-11-23'), p.caseDe('B0012', '2026-11-24'), p.caseDe('B0012', '2026-12-25'), p.serie('B0012')[4], p.mem()], ['', '', '', 'à planifier', []]);
  // une frappe hors des jours (colonne de gauche, ligne de charge) : remise comme avant, sans un mot
  p.g.journal.length = 0;
  const sh = p.ss.getSheetByName(PA);
  sh.getRange(p.ligne('B0012'), 2).setValue('oups'); p.ctx.onEdit({ range: sh.getRange(p.ligne('B0012'), 2), source: p.ss, value: 'oups' });
  egal([p.gauche('B0012')[1], p.toasts()], ['LES TILLEULS', []]);
  egal(p.erreurs(), []);
});
test('une absence acceptée (journal ABSENCES) dans une semaine pas encore créée : le placement est refusé, et le disponible baisse', () => {
  const p = installe();
  p.ss.insertSheet('ABSENCES').getRange(1, 1, 2, 6).setValues([['Numéro', 'Nom (planning)', 'Du', 'Au', 'Durée', 'Appellation'], ['A1', 'Paul M.', '2026-12-07', '2026-12-08', 'journée', 'Congés']]);
  assert.ok(/Paul M\. est absent ce jour-là/.test(p.frappe('B0012', '2026-12-08', 'p')[0]), j(p.toasts()));
  egal([p.mem(), p.charge('Paul M.', '2026-12-07'), p.charge('Thomas R.', '2026-12-07')], [[], '0/3', '0/5']);
  egal(p.frappe('B0012', '2026-12-09', 'p'), []);
  egal(p.charge('Paul M.', '2026-12-07'), '1/3');
});
test('placée AUJOURD’HUI depuis la grille : la série passe « en cours », et un message le dit', () => {
  const p = installe();
  assert.ok(/elle passe « en cours »/.test(p.frappe('B0012', '2026-11-19', 'p')[0]));
  egal([p.serie('B0012')[4], p.cases('2026-S47', 'Paul M.')[3]], ['en cours', BLOC]);
});
test('deux frappes rapprochées : la seconde case, tapée pendant que la première est traitée, n’est pas effacée ; elle est prise à son tour', () => {
  const p = installe();
  p.ecrire('B0012', '2026-11-24', 'p'); p.ecrire('B0012', '2026-11-25', 't');      // les deux cases sont tapées…
  p.editer('B0012', '2026-11-24', 'p');                                              // … la première est traitée
  egal([p.caseDe('B0012', '2026-11-24'), p.fond('B0012', '2026-11-24'), p.caseDe('B0012', '2026-11-25'), p.cases('2026-S48', 'Thomas R.')[2]], ['P', '#BDD7EE', 't', ''], 'la seconde attend : elle n’est pas écrite dans la semaine');
  egal([p.fond('B0012', '2026-11-25'), p.pa().textes[p.ligne('B0012') + ':' + p.col('2026-11-25')]], ['#C6E0B4', '#888888'], '(planning 1.9) une initiale GRISE est reçue, pas encore écrite');
  p.editer('B0012', '2026-11-25', 't');
  egal([p.caseDe('B0012', '2026-11-25'), p.fond('B0012', '2026-11-25'), p.pa().textes[p.ligne('B0012') + ':' + p.col('2026-11-25')], p.cases('2026-S48', 'Thomas R.')[2]], ['T', '#C6E0B4', '#000000', BLOC]);
  // une frappe dans une SEMAINE redessine tout : une case restée en attente est effacée (elle n'a jamais été prise)
  p.ecrire('B0103', '2026-11-26', 'p');
  p.taper('2026-S48', 'Paul M.', 4, 'Rangement');
  egal(p.caseDe('B0103', '2026-11-26'), '');
});
test('l’onglet change pendant l’attente du verrou (une série arrive, les lignes se décalent) : (planning 1.9) la saisie est écrite pour SA série, jamais sur la ligne qui a pris sa place', () => {
  const p = installe();
  p.ecrire('B0103', '2026-11-24', 'p');
  // pendant que la saisie attend le verrou, une série au délai plus court arrive et un autre calcul redessine la grille
  let fait = false;
  Object.defineProperty(p.g, 'verrouOccupe', { configurable: true, get() {
    if (!fait) { fait = true; p.series.lignes.push(['B0104', 'LES LILAS', 'Huisseries', '2026-S49', 'à planifier', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-0004-aaaa', '']); p.calculer(); }
    return false; } });
  p.g.journal.length = 0;
  p.ctx.onEdit({ range: p.ss.getSheetByName(PA).getRange(11, p.col('2026-11-24')), source: p.ss, value: 'p' });
  egal(p.toasts(), [], 'rien à retaper');
  egal([p.ligne('B0104'), p.ligne('B0103')], [11, 12], 'la nouvelle série a pris la ligne 11');
  assert.ok(/^Préparation\nB0103/.test(p.cases('2026-S48', 'Paul M.')[1]), j(p.cases('2026-S48', 'Paul M.')));
  egal([p.serie('B0104')[4], p.serie('B0103')[4], p.caseDe('B0104', '2026-11-24'), p.caseDe('B0103', '2026-11-24')], ['à planifier', 'planifiée', '', 'P']);
});
test('une saisie que Google rapporte mais que la case ne contient plus, un verrou occupé, la fenêtre qui a glissé : rien n’est pris, et c’est dit', () => {
  const p = installe();
  p.g.journal.length = 0;
  p.editer('B0012', '2026-11-24', 'p');                         // la case est vide : l'onglet a été redessiné entre la frappe et le traitement
  assert.ok(/redessiné pendant ta saisie/.test(p.toasts()[0]));
  p.g.verrouOccupe = true;
  assert.ok(/reçue, pas encore écrite/.test(p.frappe('B0012', '2026-11-24', 'p')[0]), '(planning 1.9) elle reste en file');
  p.g.verrouOccupe = false;
  egal(p.cases('2026-S48', 'Paul M.'), ['', '', '', '', '']);
  // le lundi suivant : la grille est encore celle de la semaine passée → redessinée, la saisie est à refaire
  p.calculer({ force: true });
  p.g.maintenant = Date.UTC(2026, 10, 23, 8, 0);
  const col = p.col('2026-11-24');
  p.g.journal.length = 0;
  p.ss.getSheetByName(PA).getRange(p.ligne('B0012'), col).setValue('p');
  p.ctx.onEdit({ range: p.ss.getSheetByName(PA).getRange(p.ligne('B0012'), col), source: p.ss, value: 'p' });
  assert.ok(/remis à jour/.test(p.toasts()[0]), j(p.toasts()));
  egal([p.pa().lignes[1][1], p.cases('2026-S48', 'Paul M.')], ['2026-11-23', ['', '', '', '', '']]);
  // à l'ouverture du Sheet : même rattrapage
  p.g.maintenant = Date.UTC(2026, 10, 30, 8, 0);
  egal([p.ctx.pagOuverture_(p.ss, '2026-11-30'), p.pa().lignes[1][1], p.ctx.pagOuverture_(p.ss, '2026-11-30')], ['redessiné', '2026-11-30', 'à jour']);
});
test('un collage de plusieurs cases, et une sélection trop grande', () => {
  const p = installe();
  const sh = p.ss.getSheetByName(PA), l = p.ligne('B0012'), c = p.col('2026-11-24');
  sh.getRange(l, c, 2, 3).setValues([['p', 'p', 't'], ['', 't', '']]);
  p.g.journal.length = 0;
  p.ctx.onEdit({ range: sh.getRange(l, c, 2, 3), source: p.ss });
  egal([p.cases('2026-S48', 'Paul M.').slice(1, 4), p.cases('2026-S48', 'Thomas R.').slice(1, 4)], [[BLOC, BLOC, ''], ['', 'Préparation\nB0103 Étag. 903', BLOC]]);
  egal(p.toasts(), []);
  const avant = j(p.sem('2026-S48').lignes);
  p.ctx.onEdit({ range: sh.getRange(l, 12, 30, 20), source: p.ss });
  assert.ok(/Trop de cases à la fois/.test(p.toasts()[0]));
  egal(j(p.sem('2026-S48').lignes), avant);
});
test('une série faite ou annulée quitte la grille, et ses placements gardés sont retirés', () => {
  const p = installe();
  p.frappe('B0103', '2026-12-08', 'p');
  egal(p.mem().length, 1);
  const sh = p.ss.getSheetByName('SÉRIES'), l = p.series.lignes.findIndex(x => x[0] === 'B0103') + 1;
  sh.getRange(l, 5).setValue('annulée'); p.ctx.onEdit({ range: sh.getRange(l, 5), source: p.ss });
  egal([p.ligne('B0103'), p.mem(), p.pa().lignes.slice(10).every(l => l.every(v => v === '' || v === undefined))], [0, [], true], 'la ligne libérée est effacée');
  assert.ok(Object.keys(p.pa().fonds).every(k => +k.split(':')[0] <= 10 || !p.pa().fonds[k] || /^#f+$/i.test(p.pa().fonds[k])), 'et ses couleurs aussi');
});
test('une série ANNULÉE (par l’appli, par exemple) encore écrite dans une case à venir : signalée, jamais retirée toute seule', () => {
  const p = installe();
  p.frappe('B0103', '2026-11-25', 'p'); p.frappe('B0103', '2026-11-26', 'p');
  const sh = p.ss.getSheetByName('SÉRIES'), l = p.series.lignes.findIndex(x => x[0] === 'B0103') + 1;
  sh.getRange(l, 5).setValue('annulée'); p.ctx.onEdit({ range: sh.getRange(l, 5), source: p.ss });
  assert.ok(/1 écart\(s\) : B0103 est annulée mais encore écrite dans 2 case\(s\) \(Paul M\. mer\. 25\/11…\) : à retirer à la main/.test(p.temoin()), p.temoin());
  egal(p.cases('2026-S48', 'Paul M.')[2], 'Préparation\nB0103 Étag. 903', 'la case n’est pas touchée');
  p.taper('2026-S48', 'Paul M.', 2, ''); p.taper('2026-S48', 'Paul M.', 3, '');
  egal(p.temoin(), 'Rien à signaler.');
  egal(r_fermees(p), []);
});
test('le signal « matériel » : il suit le rappel des commandes écrit dans SÉRIES (planning 1.9 : les deux colonnes de suivi, à droite), même entre deux dessins', () => {
  const p = installe();
  p.frappe('B0012', '2026-11-24', 'p');
  p.serie('B0012')[26] = '⚠ S50 : après le début';
  egal(p.ctx.pagAlertes_(p.ss), { ecrites: 1 });
  egal(p.gauche('B0012')[10], '⚠ matériel');
  p.calculer();
  egal(p.gauche('B0012')[10], '⚠ matériel', 'le dessin suivant dit la même chose');
  p.serie('B0012')[26] = 'S47 reçue';
  p.ctx.pagAlertes_(p.ss);
  egal(p.gauche('B0012')[10], '');
});
test('« Vérifier l’atelier » : installe ce qui manque, redessine en entier une grille abîmée, liste les écarts, et contrôle la version du programme de publication', () => {
  const p = installe();
  p.frappe('B0012', '2026-11-24', 'p');
  const sh = p.ss.getSheetByName(PA);
  sh.getRange(p.ligne('B0012'), p.col('2026-11-26')).setValue('T');       // écrit sans passer par la saisie (annulation, tri…)
  sh.getRange(5, 2).setValue('n’importe quoi');
  p.garder([['B0012', '2026-11-25', 'Zoé X.', '']]);
  const r = p.ctx.plgVerifierAtelier_(p.ss);
  egal([p.caseDe('B0012', '2026-11-26'), p.pa().lignes[4][1], p.caseDe('B0012', '2026-11-24')], ['', 'Paul M.', 'P']);
  assert.ok(/B0012 Zoé X\. mer\. 25\/11 : pas encore versé dans sa semaine \(Zoé X\. n’est pas dans l’atelier de la semaine 2026-S48\)/.test(r.message), r.message);
  assert.ok(/n’a pas encore signé sa version « Planning Loué 1.10 » dans le planning .*lance « verifierPublication »/.test(r.message), r.message);
  // le programme de publication passe (même Sheet, sans les fichiers du programme du planning) : il signe, et ne verse rien
  const g2 = creerFaux({ classeurs: {}, actif: 'PLANNING' }); g2.classeurs = p.g.classeurs;      // un autre projet Apps Script, le même classeur
  const pub = charger(g2, COMMUNS.concat(['Point.gs', 'Onglets.gs', 'Affiche.gs', 'Boite.gs', 'Publication.gs']));
  p.frappe('B0103', '2026-12-08', 't');
  const nuit = pub.srgCalculer_(p.ss, '2026-11-19', { masquer: true });
  egal([nuit.verses, p.serie('B0103')[4], p.g.onglet('PLANNING', MEM).lignes[0][5]], [0, 'planifiée', 'Planning Loué 1.10 — 2026-11-19'], 'le placement à venir est compté par le calcul de nuit');
  assert.ok(!/programme de publication/.test(p.ctx.plgVerifierAtelier_(p.ss).message));
  p.g.onglet('PLANNING', MEM).lignes[0][5] = 'Planning Loué 1.5 — 2026-11-18';
  assert.ok(/⚠ Le programme de publication est en « Planning Loué 1\.5 »/.test(p.ctx.plgVerifierAtelier_(p.ss).message));
  egal(p.erreurs(), []);
});
test('« Placer une série… » depuis PRÉVISION ATELIER : la ligne donne la série, la case le premier jour ; les jours des semaines pas créées sont gardés', () => {
  const p = installe();
  const sh = p.ss.getSheetByName(PA);
  p.ss.setActiveSheet(sh); p.pa().curseur = [p.ligne('B0012'), p.col('2026-11-26')]; p.pa().selection = null;
  p.g.ui.reponses = [{ bouton: 'OK', texte: 'pa' }, 'OK']; p.g.ui.alertes.length = 0;
  const r = p.ctx.menuPlacerSerie();
  egal([r.ok, r.ecrites, r.gardes, r.gars], [true, 2, 1, 'Paul M.']);
  egal([p.cases('2026-S48', 'Paul M.').slice(3), p.mem()], [[BLOC, BLOC], [['B0012', '2026-11-30', 'Paul M.', '']]]);
  assert.ok(/1 jour\(s\) gardé\(s\) pour des semaines pas encore créées/.test(r.message), r.message);
  egal([p.serie('B0012')[23], p.serie('B0012')[24], p.caseDe('B0012', '2026-11-30')], [3, 0, 'P']);
});
test('« Placer une série… » sur plusieurs cases sélectionnées : ces jours-là, pour le gars demandé ; fériés et absences sautés et dits', () => {
  const p = installe();
  p.taper('2026-S48', 'Thomas R.', 2, 'Congés');
  p.ss.setActiveSheet(p.ss.getSheetByName(PA)); p.pa().selection = [p.ligne('B0103'), p.col('2026-11-24'), 1, 5];      // du mardi 24 au lundi 30
  p.g.ui.reponses = [{ bouton: 'OK', texte: 't' }]; p.g.ui.alertes.length = 0;
  const r = p.ctx.menuPlacerSerie();
  egal([r.faits, r.refus.length], [4, 1]);
  assert.ok(/mer\. 25\/11 : Thomas R\. est absent/.test(r.message), r.message);
  egal([p.cases('2026-S48', 'Thomas R.').slice(1), p.mem()], [['Préparation\nB0103 Étag. 903', 'Congés', 'Préparation\nB0103 Étag. 903', 'Préparation\nB0103 Étag. 903'], [['B0103', '2026-11-30', 'Thomas R.', '']]]);
});
test('un placement gardé plus loin que les 24 semaines affichées : compté dans les jours placés, pas encore dessiné, et c’est dit', () => {
  const p = installe();
  p.garder([['B0012', '2027-05-18', 'Paul M.', '']]);      // semaine 2027-S20 : la grille s'arrête à 2027-S17
  const r = p.calculer();
  egal([p.serie('B0012')[4], p.serie('B0012')[17], p.serie('B0012')[23], p.gauche('B0012')[6], p.temoin()], ['planifiée', '|2027-S20|', 1, 'P', 'Rien à signaler.']);
  assert.ok(/1 semaine\(s\) plus lointaine\(s\) que les 24 affichées/.test(r.remarques.join('\n')), r.remarques.join('\n'));
  egal(p.mem().length, 1);
});
test('retirer un gars : ses placements gardés pour plus tard sont signalés (jamais effacés tout seuls)', () => {
  const p = installe();
  p.frappe('B0012', '2026-12-01', 't');
  p.ss.setActiveSheet(p.ss.getSheetByName('2026-S48'));
  p.ctx.plgRetirer_(p.ss, 'Thomas R.', false);
  assert.ok(/Thomas R\. n’est plus dans l’atelier de la dernière semaine créée : 1 placement\(s\) gardé\(s\)/.test(p.temoin()), p.temoin());
  egal(p.mem().length, 1);
});

console.log('\nLot 20 — après la relecture indépendante');
const H1 = p => String(p.g.onglet('PLANNING', MEM).lignes[0][7] || '');
test('une case en attente n’attend pas pour toujours : le témoin dit combien ; plus d’une minute après, la saisie suivante remet toute la grille à ce que disent les semaines', () => {
  const p = installe();
  p.ecrire('B0012', '2026-11-25', 't');                  // une case dont la saisie n'arrivera jamais (verrou occupé, case glissée…)
  p.frappe('B0012', '2026-11-24', 'p');
  egal(p.caseDe('B0012', '2026-11-25'), 't');
  assert.ok(/1 case\(s\) en attente/.test(p.temoin()), p.temoin());
  assert.ok(parseInt(H1(p), 10) > 1, 'l’heure est retenue');
  p.g.maintenant += 30000; p.frappe('B0103', '2026-11-26', 'p');       // 30 secondes après : elle attend encore
  egal([p.caseDe('B0012', '2026-11-25'), /1 case\(s\) en attente/.test(p.temoin())], ['t', true]);
  p.g.maintenant += 45000; p.frappe('B0103', '2026-11-27', 'p');       // plus d'une minute : remise à la vérité
  egal([p.caseDe('B0012', '2026-11-25'), H1(p), /en attente/.test(p.temoin())], ['', '', false]);
  egal(p.cases('2026-S48', 'Thomas R.')[2], '', 'rien n’a été écrit pour la case jamais prise');
  egal(p.erreurs(), []);
});
test('une colonne insérée dans la grille : la saisie n’est pas écrite le mauvais jour ; rien n’est pris, l’onglet est redessiné, et c’est dit', () => {
  const p = installe();
  p.pa().lignes.forEach(l => l.splice(11, 0, ''));       // une colonne insérée juste avant les jours : tout est décalé d'un cran
  const sh = p.ss.getSheetByName(PA), col = p.col('2026-11-24') + 1, lig = p.ligne('B0012');
  egal(String(p.pa().lignes[2][col - 1]), '24', 'la colonne décalée porte la date du 24');
  p.g.journal.length = 0;
  sh.getRange(lig, col).setValue('p'); p.ctx.onEdit({ range: sh.getRange(lig, col), source: p.ss, value: 'p' });
  assert.ok(/colonnes de l’onglet avaient bougé/.test(p.toasts()[0]), j(p.toasts()));
  egal([p.cases('2026-S48', 'Paul M.'), p.serie('B0012')[4]], [['', '', '', '', ''], 'à planifier']);
  egal(String(p.pa().lignes[2][p.col('2026-11-24') - 1]), '24', 'la grille est redessinée à sa place');
  // le curseur de « Placer une série » : colonnes décalées, seul le numéro est rendu
  p.pa().lignes.forEach(l => l.splice(11, 0, ''));
  p.ss.setActiveSheet(p.ss.getSheetByName(PA)); p.pa().selection = [p.ligne('B0012'), col, 1, 1];
  const cur = p.ctx.pagCurseur_(p.ss);
  egal([cur.numero, cur.jour], ['B0012', undefined]);
});
test('une semaine créée après coup : un placement gardé pour un jour déjà passé n’y est jamais écrit (la série ne passe pas « en cours » toute seule) ; il est signalé', () => {
  const p = installe({ semaines: [['2026-S46', '2026-11-09']] });     // jeudi 19/11 : la semaine en cours n'est pas créée
  p.garder([['B0012', '2026-11-17', 'Paul M.', ''], ['B0012', '2026-11-20', 'Paul M.', '']]);
  const sh = p.ss.insertSheet('2026-S47', 0); p.ctx.plgEcrireSemaine_(p.ss, sh, semaine('2026-11-16'), p.ctx.plgListes_(p.ss));
  p.calculer();
  egal(p.cases('2026-S47', 'Paul M.'), ['', '', '', '', BLOC], 'seul le vendredi (à venir) est écrit');
  egal([p.serie('B0012')[4], p.mem()], ['planifiée', [['B0012', '2026-11-17', 'Paul M.', 'jour passé : pas écrit dans la semaine']]]);
  assert.ok(/jour passé/.test(p.temoin()), p.temoin());
  p.calculer();
  egal(p.mem().length, 1, 'rejouable');
});
test('aucune semaine créée depuis la semaine dernière (retour de congés) : les gars viennent du dernier onglet de semaine ; le refus d’une initiale dit lesquelles existent', () => {
  const p = installe({ semaines: [['2026-S44', '2026-10-26']] });
  assert.ok(p.pa().lignes.some(l => l[1] === 'Paul M.') && p.pa().lignes.some(l => l[1] === 'Thomas R.'), 'les lignes de charge sont là');
  egal(p.frappe('B0012', '2026-11-24', 'p'), []);
  egal(p.mem(), [['B0012', '2026-11-24', 'Paul M.', '']]);
  assert.ok(/P = Paul M\., T = Thomas R\./.test(p.frappe('B0012', '2026-11-25', 'z')[0]));
});
test('un seul des deux programmes recollé : le témoin de la grille le dit (le lendemain si la publication n’a jamais signé ; tout de suite si elle signe une autre version)', () => {
  const p = installe(), m = p.ss.getSheetByName(MEM);
  assert.ok(!/programme de publication/.test(p.temoin()), 'le jour même : on attend la nuit');
  p.g.maintenant += 86400000; p.calculer();
  assert.ok(/n’a fait aucun passage de nuit en « Planning Loué 1.10 »/.test(p.temoin()), p.temoin());
  m.getRange(1, 6).setValue('Planning Loué 1.5 — 2026-11-20'); p.calculer();
  assert.ok(/est en « Planning Loué 1\.5 », pas en « Planning Loué 1.10 »/.test(p.temoin()), p.temoin());
  // « verifierPublication » (lancée à la main après avoir recollé le programme de publication) signe tout de suite
  const g2 = creerFaux({ classeurs: {}, actif: 'PLANNING' }); g2.classeurs = p.g.classeurs; g2.maintenant = p.g.maintenant;
  const pub = charger(g2, COMMUNS.concat(['Point.gs', 'Onglets.gs', 'Affiche.gs', 'Boite.gs', 'Publication.gs']));
  egal(pub.pagSigner_(p.ss, '2026-11-20'), true);
  p.calculer();
  egal(p.temoin(), 'Rien à signaler.');
});
test('verrou occupé pendant une frappe dans une semaine : les états sont calculés, rien n’est versé ni dessiné, la grille est marquée ; la saisie suivante la remet en entier', () => {
  const p = installe();
  p.garder([['B0103', '2026-11-25', 'Thomas R.', '']]);            // un placement gardé dont la semaine existe : à verser
  p.g.verrouOccupe = true;
  p.taper('2026-S48', 'Paul M.', 1, 'hui b12');
  p.g.verrouOccupe = false;
  egal([p.serie('B0012')[4], p.caseDe('B0012', '2026-11-24'), p.cases('2026-S48', 'Thomas R.')[2], p.mem().length, H1(p)], ['planifiée', '', '', 1, '1'], 'état calculé ; ni versement, ni dessin');
  p.frappe('B0012', '2026-11-27', 't');
  egal([p.caseDe('B0012', '2026-11-24'), p.caseDe('B0103', '2026-11-25'), p.mem().length, H1(p)], ['P', 'T', 0, '']);
  egal(p.erreurs(), []);
});

console.log('\nPlanning 1.7 — désignation, « sans délai », vendredi sans fabrication');
test('« Désignation » montre le type ET la précision du registre (bâtiment, étage, zone) : deux séries du même chantier se distinguent', () => {
  const p = installe();
  const se = p.ss.getSheetByName('SÉRIES');
  p.series.lignes.push(['B0104', 'LES TILLEULS', 'Huisseries', '2026-S48', 'à planifier', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-0004-aaaa', '']);
  se.getRange(p.series.lignes.findIndex(x => x[0] === 'B0012') + 1, 26).setValue('Distri BAT E RDC');
  se.getRange(p.series.lignes.findIndex(x => x[0] === 'B0104') + 1, 26).setValue('Distri BAT E R+1');
  p.calculer();
  egal([p.gauche('B0012')[2], p.gauche('B0104')[2], p.gauche('B0103')[2]], ['Huisseries — Distri BAT E RDC', 'Huisseries — Distri BAT E R+1', 'Étagères'], 'sans précision : le type seul');
  egal(p.erreurs(), []);
});
test('une série sans semaine souhaitée : en bas de la liste, avec l’alerte « sans délai »', () => {
  const p = installe();
  p.series.lignes.push(['B0001', 'LES TILLEULS', 'Mobilier', '', 'à planifier', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-0005-aaaa', '']);
  p.calculer();
  egal([p.ligne('B0012') < p.ligne('B0103'), p.ligne('B0103') < p.ligne('B0001')], [true, true], 'après toutes celles qui ont un délai, même avec un plus petit numéro');
  egal([p.gauche('B0001')[3], /⚠ sans délai/.test(p.gauche('B0001')[10]), /sans délai/.test(p.gauche('B0012')[10])], ['', true, false]);
});
test('vendredi sans fabrication (réglage à « non ») : 4 jours disponibles, la colonne du vendredi est grisée, une initiale y est refusée et c’est dit ; à « oui », tout revient', () => {
  const p = installe({ vendrediFerme: true });
  egal([p.charge('Paul M.', '2026-11-23'), p.charge('Paul M.', '2026-12-21')], ['0/4', '0/4'], 'S52 : le vendredi 25/12 n’est retiré qu’une fois');
  egal(p.fond('B0012', '2026-11-27'), '#E0E0E0', 'grisée comme un jour férié');
  const dit = p.frappe('B0012', '2026-11-27', 'p');
  assert.ok(/jour non travaillé \(Vendredi sans fabrication\)/.test(dit[0]), j(dit));
  egal([p.caseDe('B0012', '2026-11-27'), p.cases('2026-S48', 'Paul M.')[4], p.serie('B0012')[4]], ['', '', 'à planifier']);
  egal(p.frappe('B0012', '2026-11-26', 'p'), [], 'le jeudi est pris');
  p.ss.getSheetByName('RÉGLAGES ATELIER').getRange(11, 14).setValue('oui');
  p.calculer();
  egal([p.charge('Paul M.', '2026-11-23'), p.frappe('B0012', '2026-11-27', 'p')], ['1/5', []]);
  egal(p.erreurs(), []);
});

test('vendredi sans fabrication : ce qui est DÉJÀ placé un vendredi (dans une semaine, ou gardé pour une semaine pas encore créée) reste montré, compté et versé — rien ne disparaît', () => {
  const p = installe();                                           // vendredi fabriqué : deux vendredis sont placés
  egal(p.frappe('B0012', '2026-11-27', 'p'), []);                 // S48, créée
  egal(p.frappe('B0012', '2026-12-04', 'p'), []);                 // S49, pas encore créée : gardé
  egal([p.serie('B0012')[23], p.mem().map(x => x.slice(0, 3))], [2, [['B0012', '2026-12-04', 'Paul M.']]]);
  p.ss.getSheetByName('RÉGLAGES ATELIER').getRange(11, 14).setValue('non');
  p.calculer();
  egal([p.serie('B0012')[23], p.caseDe('B0012', '2026-11-27'), p.caseDe('B0012', '2026-12-04'), p.charge('Paul M.', '2026-11-23'), p.charge('Paul M.', '2026-11-30')], [2, 'P', 'P', '1/4', '1/4']);
  egal(p.mem().length, 1, 'le placement gardé est toujours là');
  egal(p.erreurs(), []);
});
test('une précision tapée dans SÉRIES (26e colonne) redessine « Désignation » tout de suite ; « sans délai » et « matériel » gardent le même ordre d’un calcul à l’autre', () => {
  const p = installe();
  const se = p.ss.getSheetByName('SÉRIES'), l = p.series.lignes.findIndex(x => x[0] === 'B0012') + 1;
  se.getRange(l, 26).setValue('Bât. B, 2e étage');
  p.ctx.onEdit({ range: se.getRange(l, 26), source: p.ss });
  egal(p.gauche('B0012')[2], 'Huisseries — Bât. B, 2e étage');
  se.getRange(l, 26).setValue('x'.repeat(200));
  p.ctx.onEdit({ range: se.getRange(l, 26), source: p.ss });
  egal(p.gauche('B0012')[2].length, 'Huisseries — '.length + 80, 'une précision démesurée est coupée à 80 caractères');
  egal([p.ctx.paAlerteMateriel_('⚠ sans délai', true), p.ctx.paAlerteMateriel_('⚠ sans délai · matériel', true), p.ctx.paAlerteMateriel_('⚠ sans délai · matériel', false)],
    ['⚠ sans délai · matériel', '⚠ sans délai · matériel', '⚠ sans délai']);
});

console.log('\nPlanning 1.9 — nouvelles séries toutes seules, pilotage depuis la grille, « Faite le », SÉRIES en suivi');
test('une série créée ou annulée par l’appli (aucune frappe) : la grille n’est plus à jour ; le passage des 10 minutes et l’ouverture du Sheet la redessinent ; un même registre n’est essayé qu’une fois', () => {
  const p = installe();
  egal(p.ctx.pagAJour_(p.ss).ok, true);
  p.series.lignes.push(['B0104', 'LES TILLEULS', 'Plinthes', '2026-S49', 'à planifier', '', '', '', '', '', '', '', 'poseur01', 'cond01', '', '', 'ref-0004-aaaa', '']);
  const a = p.ctx.pagAJour_(p.ss);
  egal([a.ok, a.manquantes], [false, ['B0104']]);
  egal(p.ligne('B0104'), 0, 'pas encore dans la grille');
  // le programme de publication (un autre projet Apps Script, le même classeur) : son passage redessine
  const g2 = creerFaux({ classeurs: {}, actif: 'PLANNING' }); g2.classeurs = p.g.classeurs; g2.maintenant = p.g.maintenant;
  const pub = charger(g2, COMMUNS.concat(['Point.gs', 'Onglets.gs', 'Affiche.gs', 'Boite.gs', 'Publication.gs']));
  const etat = { semaines: {}, echecs: {} };
  // PLACEMENTS À VENIR est seulement LU par ce passage : une ligne que le calcul du planning retirerait (série faite) y reste
  p.garder([['B0050', '2026-12-08', 'Paul M.', '']]);
  const dit = pub.pubAtelier_(p.ss, etat);
  assert.ok(/prévision redessinée \(1 série\(s\) arrivée\(s\) : B0104\)/.test(dit), dit);
  egal(p.gauche('B0104').slice(1, 4), ['LES TILLEULS', 'Plinthes', 'S49']);
  egal(p.mem(), [['B0050', '2026-12-08', 'Paul M.', '']], 'la mémoire n’a pas été réécrite');
  egal([pub.pubAtelier_(p.ss, etat), etat.atelier], ['', undefined], 'à jour : rien à faire, rien de gardé');
  // annulée par l'appli : elle sort de la grille
  p.serie('B0104')[4] = 'annulée';
  assert.ok(/prévision redessinée/.test(pub.pubAtelier_(p.ss, etat)));
  egal(p.ligne('B0104'), 0);
  // une grille qui ne peut pas être redessinée : un seul essai pour ce registre-là (pas de calcul toutes les 10 minutes)
  p.series.lignes.push(['B0105', 'LES LILAS', 'Socles', '', 'à planifier', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-0005-aaaa', '']);
  const dessiner = pub.pagDessiner_; pub.pagDessiner_ = () => null;
  assert.ok(/prévision redessinée/.test(pub.pubAtelier_(p.ss, etat)));
  assert.ok(etat.atelier, 'la signature du registre est gardée');
  let calculs = 0; const calculer = pub.srgCalculer_; pub.srgCalculer_ = (...x) => { calculs++; return calculer(...x); };
  egal([pub.pubAtelier_(p.ss, etat), calculs], ['', 0], 'le même registre n’est pas réessayé');
  pub.pagDessiner_ = dessiner;
  // l'ouverture du Sheet (programme du planning) rattrape
  egal(p.ctx.pagOuverture_(p.ss, p.ctx.plgAujourdhui_()), 'redessiné');
  assert.ok(p.ligne('B0105') > 0 && /sans délai/.test(p.gauche('B0105')[10]), j(p.gauche('B0105')));
  egal(p.ctx.pagOuverture_(p.ss, p.ctx.plgAujourdhui_()), 'à jour');
});
test('le délai et les heures se tapent dans la grille et sont écrits dans SÉRIES ; effacés : « sans délai », retour au forfait (rien n’est perdu) ; une colonne grisée est remise telle quelle', () => {
  const p = installe(), sh = p.ss.getSheetByName(PA);
  const taper = (numero, col, v) => { p.g.journal.length = 0; const x = sh.getRange(p.ligne(numero), col); x.setValue(v); p.ctx.onEdit({ range: x, source: p.ss, value: v === '' ? undefined : String(v) }); return p.toasts(); };
  egal(taper('B0103', 4, 49), []);
  egal([p.serie('B0103')[3], p.gauche('B0103')[3]], ['2026-S49', 'S49']);
  egal(taper('B0103', 4, 'S2'), []);
  egal([p.serie('B0103')[3], p.gauche('B0103')[3]], ['2027-S02', 'S02'], 'la semaine courte prend l’année qui vient');
  egal(taper('B0103', 4, ''), []);
  egal(p.serie('B0103')[3], '');
  assert.ok(/sans délai/.test(p.gauche('B0103')[10]) && p.ligne('B0103') > p.ligne('B0012'), 'sans délai : en bas, et c’est dit');
  assert.ok(/B0103 : « bientôt » n’est pas une semaine/.test(taper('B0103', 4, 'bientôt')[0]));
  egal([p.serie('B0103')[3], p.gauche('B0103')[3]], ['', ''], 'refusé : rien d’écrit, la case est remise');
  // les heures : ma valeur compte ; effacées : retour au calcul par forfait, la valeur tapée reste écrite dans SÉRIES
  egal(taper('B0103', 8, 10.5), []);
  egal([p.serie('B0103')[18], p.serie('B0103')[20], p.gauche('B0103')[7], p.gauche('B0103')[8]], [10.5, 'fiche', 10.5, 1.5]);
  egal(taper('B0012', 8, 14), []);
  egal([p.serie('B0012')[18], p.gauche('B0012')[7], p.gauche('B0012')[8]], [14, 14, 2], 'une heure calculée est corrigée');
  egal(taper('B0012', 8, ''), []);
  egal([p.serie('B0012')[18], p.serie('B0012')[20], p.gauche('B0012')[7]], [14, 'forfait', '']);
  assert.ok(/sans heures/.test(p.gauche('B0012')[10]));
  assert.ok(/B0012 : « beaucoup » n’est pas un nombre d’heures/.test(taper('B0012', 8, 'beaucoup')[0]));
  // une colonne grisée (le chantier) : rien n'est écrit dans SÉRIES, la case est redessinée
  taper('B0012', 2, 'AUTRE');
  egal([p.gauche('B0012')[1], p.serie('B0012')[1]], ['LES TILLEULS', 'LES TILLEULS']);
  const l = p.ligne('B0012');
  egal([p.pa().fonds[l + ':4'], p.pa().fonds[l + ':8'], p.pa().fonds[l + ':2'], p.pa().fonds[l + ':6']], ['#FFFFFF', '#FFFFFF', '#F3F3F3', '#F3F3F3']);
  egal(p.erreurs(), []);
});
test('planning 1.10 — la précision se tape dans « Désignation » : écrite dans SÉRIES (26e colonne), le type ne change jamais ; vidée : plus de précision', () => {
  const p = installe(), sh = p.ss.getSheetByName(PA), r = p.ctx;
  egal([r.paPrecisionTapee_('Huisseries', 'Huisseries — Bât. B, 2e étage'), r.paPrecisionTapee_('Huisseries', 'huisseries - RDC'), r.paPrecisionTapee_('Huisseries', 'Bât. C'),
    r.paPrecisionTapee_('Huisseries', 'Huisseries'), r.paPrecisionTapee_('Huisseries', ''), r.paPrecisionTapee_('Huisseries', 'Huisseries palières A'), r.paPrecisionTapee_('', '  Zone  nord ')],
    ['Bât. B, 2e étage', 'RDC', 'Bât. C', '', '', 'Huisseries palières A', 'Zone nord']);
  const taper = (numero, v) => { p.g.journal.length = 0; const x = sh.getRange(p.ligne(numero), 3); x.setValue(v); p.ctx.onEdit({ range: x, source: p.ss, value: v === '' || v instanceof Date ? undefined : String(v) }); return p.toasts(); };
  egal(p.pa().lignes[p.pa().lignes.findIndex(x => x[5] === 'N°')][2], 'Désignation ✎');
  egal(taper('B0012', 'Huisseries — Bât. B, 2e étage'), []);
  egal([p.serie('B0012')[25], p.serie('B0012')[2], p.gauche('B0012')[2]], ['Bât. B, 2e étage', 'Huisseries', 'Huisseries — Bât. B, 2e étage']);
  egal(taper('B0012', 'Bât. C'), []);
  egal([p.serie('B0012')[25], p.serie('B0012')[2], p.gauche('B0012')[2]], ['Bât. C', 'Huisseries', 'Huisseries — Bât. C'], 'tapé sans le type : tout est la précision');
  egal(taper('B0012', ''), []);
  egal([p.serie('B0012')[25], p.gauche('B0012')[2]], ['', 'Huisseries'], 'case vidée : plus de précision, le type est redessiné');
  assert.ok(/lue comme une date/.test(taper('B0012', new Date(2026, 0, 2))[0]));
  egal(p.serie('B0012')[25], '', 'une date : refusée, rien d’écrit');
  const l = p.ligne('B0012');
  egal(p.pa().fonds[l + ':3'], '#FFFFFF', 'la case de la désignation est sur fond blanc (elle se tape)');
  egal(p.erreurs(), []);
});
test('« Faite le » rempli dans SÉRIES : la série passe « faite » et quitte la grille ; effacé : elle est rouverte ; un texte qui n’est pas une date ne ferme rien, et c’est dit', () => {
  const p = installe(), sh = p.ss.getSheetByName('SÉRIES'), l = p.series.lignes.findIndex(x => x[0] === 'B0103') + 1;
  const taper = v => { const x = sh.getRange(l, 15); x.setValue(v); p.ctx.onEdit({ range: x, source: p.ss }); };
  taper(new Date(2026, 10, 19));
  egal([p.serie('B0103')[4], p.ligne('B0103')], ['faite', 0]);
  taper('');
  egal(p.serie('B0103')[4], 'à planifier');
  assert.ok(p.ligne('B0103') > 0, 'rouverte : de retour dans la grille');
  taper('bientôt');
  egal(p.serie('B0103')[4], 'à planifier');
  assert.ok(p.calculer().remarques.some(x => /B0103\) : « Faite le » n’est pas une date lisible/.test(x)));
  // la règle seule : une série annulée ou à valider n'est jamais fermée par une date
  const r = p.ctx.srCalculer_([['B0001', 'X', 'Socles', '', 'annulée', '', '', '', '', '', '', '', '', '', new Date(2026, 10, 1), '', 'r1', ''],
    ['B0002', 'X', 'Socles', '', 'en cours', '', '', '', '', '', '', '', '', '', new Date(2026, 10, 1), '', 'r2', '']], {}, '2026-11-19', '2026-S46');
  egal([r.ecritures.map(e => [e.ligne, e.col, e.valeur]), r.masquer], [[[3, 5, 'faite']], [3]], 'faite depuis plus de 7 jours : fermée et masquée');
  assert.ok(r.remarques.some(x => /SÉRIES, B0002 : passée à « faite » parce que « Faite le » est rempli \(01\/11\/2026\)\. Si elle n’est pas finie, efface cette date\./.test(x)), r.remarques.join('\n'));
  // un onglet SÉRIES qui n'a pas encore ses colonnes du planning 1.9 (« Vérifier l'atelier » pas encore lancé) : aucune série n'est fermée par sa date
  const s = p.ctx.srCalculer_([['B0002', 'X', 'Socles', '', 'en cours', '', '', '', '', '', '', '', '', '', new Date(2026, 10, 1), '', 'r2', '']], {}, '2026-11-19', '2026-S46', true);
  egal(s.ecritures.filter(e => e.col === 5), [], 'la série reste « en cours »');
});
test('une série « faite » dont l’État est remis à la main sur un état ouvert : « Faite le » est effacé (sinon elle serait refermée aussitôt)', () => {
  const p = installe(), sh = p.ss.getSheetByName('SÉRIES'), l = p.series.lignes.findIndex(x => x[0] === 'B0103') + 1;
  const taper = (c, v) => { const x = sh.getRange(l, c); x.setValue(v); p.ctx.onEdit({ range: x, source: p.ss }); };
  taper(15, new Date(2026, 10, 19));
  egal(p.serie('B0103')[4], 'faite');
  taper(5, 'en cours');
  egal([p.serie('B0103')[4], p.serie('B0103')[14] || ''], ['en cours', '']);
  assert.ok(p.ligne('B0103') > 0, 'de retour dans la grille');
});
test('SÉRIES en onglet de suivi : titres remis (un titre changé à la main est gardé), colonnes grisées avec avertissement, « Matériaux » cachée ; relancé : rien de plus ; le serveur reconnaît toujours l’onglet', () => {
  const p = installe(), t = p.series.lignes[0], SUIVI = p.ctx.lire('SR_PROTECTION_SUIVI');
  egal([t[0], t[7], t[8], t[14]], ['N° (écrit par le programme)', 'Temps réalisé (heures)', 'Matériaux (ne sert plus)', 'Faite le']);
  egal(p.series.cachees, [9]);
  egal([p.series.fonds['2:1'], p.series.fonds['2:7'], p.series.fonds['2:10'], p.series.fonds['2:15'], p.series.fonds['2:19']], ['#EFEFEF', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#EFEFEF']);
  assert.ok(p.series.protections.some(x => x.description === SUIVI));
  egal(p.ctx.srgSuivi_(p.ss), [], 'tout y est : rien à refaire');
  // un onglet installé avant le planning 1.9 : les titres d'avant, pas d'avertissement du suivi
  p.ctx.lire('SR_TITRES_AVANT').forEach((x, i) => { t[i] = x; });
  t[1] = 'Chantier (mon titre)';
  p.series.protections = p.series.protections.filter(x => x.description !== SUIVI); p.series.cachees = [];
  const r = p.ctx.srgSuivi_(p.ss);
  egal([t[0], t[1], t[7], t[8]], ['N° (écrit par le programme)', 'Chantier (mon titre)', 'Temps réalisé (heures)', 'Matériaux (ne sert plus)']);
  assert.ok(r.length === 2 && /titre\(s\) mis à jour/.test(r[0]) && /onglet de SUIVI/.test(r[1]), j(r));
  egal(p.series.cachees, [9]);
  assert.ok(p.ctx.plgVerifierAtelier_(p.ss).remarques.every(x => !/SUIVI/.test(x)), '« Vérifier l’atelier » ne le refait pas');
  // les titres que le serveur de l'appli reconnaît (apps-script/Series.gs, SER_C_REPERES) gardent leur début
  const norm = x => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const serveur = fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Series.gs'), 'utf8');
  const reperes = JSON.parse(/const SER_C_REPERES = (\[.*\]);/.exec(serveur)[1].replace(/'/g, '"'));
  assert.ok(reperes.length >= 5);
  reperes.forEach(x => assert.ok(norm(p.ctx.lire('SR_TITRES')[x[0] - 1]).indexOf(x[1]) === 0, 'colonne ' + x[0] + ' : ' + x[1]));
});

console.log('\nLot 20 — les deux programmes');
test('dans chaque programme assemblé, toute fonction « …_ » appelée est définie (ou appelée sous un « typeof … === \'function\' »)', () => {
  const connus = { '2-Programme-de-publication.gs': { plgCommande_: true, plgAujourdhui_: true } };      // menus de Onglets.gs : jamais lancés par le programme de publication
  LIVRAISONS.forEach(l => {
    const t = assembler(l).texte, defs = {}, corps = {};
    t.split(/\n(?=function [A-Za-z0-9_]+\()/).forEach(m => { const x = /^function ([A-Za-z0-9_]+)\(/.exec(m); if (x) { defs[x[1]] = true; corps[x[1]] = m.replace(/\/\/.*$/gm, ''); } });
    const manquent = [];
    Object.keys(corps).forEach(nom => (corps[nom].match(/\b[a-z][A-Za-z0-9]*_(?=\()/g) || []).forEach(a => {
      if (defs[a] || (connus[l.fichier] || {})[a]) return;
      if (!new RegExp('typeof ' + a + ' [!=]== \'function\'').test(corps[nom])) manquent.push(a + ' (appelée par ' + nom + ')');
    }));
    egal(manquent, [], l.fichier);
  });
  const pub = LIVRAISONS.filter(l => /publication/.test(l.fichier))[0].sources;
  assert.ok(pub.indexOf('PrevisionAtelier.gs') > -1 && pub.indexOf('PrevisionSaisie.gs') < 0 && pub.indexOf('Placer.gs') < 0, 'le programme de publication dessine, il ne saisit pas');
});
test('le fichier commun n’écrit jamais dans une semaine : ni texte riche, ni couleur de semaine, ni fonction de Planning.gs', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'planning', 'PrevisionAtelier.gs'), 'utf8').replace(/\/\/.*$/gm, '');
  ['plgEcrireRiches_', 'plgColorer_', 'plgListes_', 'plgAujourdhui_', 'plgLargeursJours_', 'plgLireSemaine_', 'DriveApp', 'MailApp', 'UrlFetchApp', 'openById', 'ScriptApp'].forEach(m => assert.ok(code.indexOf(m) < 0, m + ' ne doit pas apparaître dans PrevisionAtelier.gs'));
  const saisie = fs.readFileSync(path.join(__dirname, '..', 'planning', 'PrevisionSaisie.gs'), 'utf8').replace(/\/\/.*$/gm, '');
  ['DriveApp', 'MailApp', 'UrlFetchApp', 'openById', 'ScriptApp', 'deleteRow', 'deleteSheet'].forEach(m => assert.ok(saisie.indexOf(m) < 0, m + ' ne doit pas apparaître dans PrevisionSaisie.gs'));
});

console.log('\nLot 20 — planning 1.9 : la saisie rapide, les traits, le même jour, les titres restés seuls, 24 semaines');
const GRIS = '#888888', NOIR = '#000000';
// une frappe, avec ce que rend le programme (onEdit ne rend rien)
const saisir = (p, numero, iso, texte) => p.ctx.pagSurEdition_(p.ss, p.ss.getSheetByName(PA), p.ss.getSheetByName(PA).getRange(p.ligne(numero), p.col(iso)), texte === '' ? undefined : texte);
const texteDe = (p, numero, iso) => p.pa().textes[p.ligne(numero) + ':' + p.col(iso)];
const file = p => Object.keys(p.g.proprietesDoc).filter(k => k.indexOf('PA_FILE_') === 0);
test('les règles de la saisie rapide : l’accusé de réception, les gars lus dans la grille, des cases désignées par la série et le jour, la dernière frappe compte', () => {
  const r = R(), gars = [{ nom: 'Paul M.', code: 'P', couleur: '#BDD7EE' }, { nom: 'Thomas R.', code: 'T', couleur: '#C6E0B4' }];
  egal(r.paAccuse_('p', gars), { texte: 'P', fond: '#BDD7EE' });
  egal(r.paAccuse_(' t + paul ', gars), { texte: '+T+P', fond: '#C6E0B4' });
  egal(r.paAccuse_('', gars), { texte: '', fond: '#FFFFFF' }, 'une case effacée');
  egal(r.paAccuse_('z', gars), null, 'illisible : pas d’accusé (la saisie sera refusée, et dite)');
  const tete = [['titre'], [], [], [], ['P', 'Paul M.'], ['T', 'Thomas R.'], ['', 'Atelier : …'], ['', 'Reste…'], ['Cdt', 'Chantier']];
  egal(r.paGarsEcrits_(tete, 8), [{ nom: 'Paul M.', code: 'P', couleur: '#BDD7EE' }, { nom: 'Thomas R.', code: 'T', couleur: '#C6E0B4' }]);
  const cases = r.paCases_([{ ligne: 10, colonne: 12, texte: 'p' }, { ligne: 11, colonne: 18, texte: 't' }, { ligne: 9, colonne: 12, texte: 'x' }, { ligne: 10, colonne: 5, texte: 'x' }], 10, ['B0012', 'B0203'], '2026-11-16', 24);
  egal(cases, [{ numero: 'B0012', jour: '2026-11-16', texte: 'p' }, { numero: 'B0203', jour: '2026-11-24', texte: 't' }], 'ni la ligne des titres, ni les colonnes de gauche');
  egal(r.paFusion_([[{ numero: 'B0012', jour: '2026-11-24', texte: 'p' }, { numero: 'B0203', jour: '2026-11-24', texte: 't' }], [{ numero: 'B0012', jour: '2026-11-24', texte: '' }]]).map(c => c.numero + c.texte), ['B0012', 'B0203t']);
  egal(r.lire('PA_SEMAINES'), 24);
  assert.ok(r.lire('PA_FOND').delai === '#FFD400' && r.lire('PA_COULEURS').indexOf(r.lire('PA_FOND').delai) < 0 && r.lire('PA_COULEURS').slice(0, 4).indexOf('#FFE699') < 0, 'le jaune du délai ne ressemble à la couleur d’aucun des premiers gars');
});
test('le même gars sur deux séries le même jour : les deux lignes s’affichent normalement — ni rouge, ni alerte, ni « ½ »', () => {
  const r = R();
  const g = r.paGrille_({ aujourdhui: '2026-11-19', nbSemaines: 2, gars: [{ nom: 'Paul M.', code: 'P', couleur: '#BDD7EE' }, { nom: 'Thomas R.', code: 'T', couleur: '#C6E0B4' }], ferie: () => '',
    series: [{ numero: 'B0012', chantier: 'LES TILLEULS', type: 'Huisseries', delai: '2026-S48', heures: 21, jours: 3, reste: 0 }, { numero: 'B0203', chantier: 'LES LILAS', type: 'Étagères', delai: '2026-S48', heures: 7, jours: 1, reste: 0 }],
    placements: { B0012: [{ jour: '2026-11-24', nom: 'Paul M.' }, { jour: '2026-11-25', nom: 'Paul M.' }, { jour: '2026-11-25', nom: 'Thomas R.' }],
      B0203: [{ jour: '2026-11-25', nom: 'Paul M.' }, { jour: '2026-11-26', nom: 'Thomas R.' }] }, charge: {} });
  const c = iso => 11 + Math.floor((Date.parse(iso) - Date.parse('2026-11-16')) / 86400000 / 7) * 5 + (new Date(iso).getUTCDay() + 6) % 7;
  const a = g.lig1 - 1, b = g.lig1;
  egal([g.valeurs[a][5], g.valeurs[b][5]], ['B0012', 'B0203']);
  egal([g.valeurs[a][c('2026-11-25')], g.couleurs[a][c('2026-11-25')], g.gras[a][c('2026-11-25')]], ['+P+T', NOIR, 'normal'], 'deux gars : « +P+T », sans part de journée');
  egal([g.valeurs[b][c('2026-11-25')], g.couleurs[b][c('2026-11-25')], g.gras[b][c('2026-11-25')]], ['P', NOIR, 'normal']);
  egal([g.valeurs[a][10], g.valeurs[b][10]], ['', ''], 'aucune alerte');
  assert.ok(r.lire('PA_ALERTES').memeJour === undefined);
});
test('le même jour, dans le Sheet : les deux séries sont placées, rien n’est signalé', () => {
  const p = installe();
  p.frappe('B0012', '2026-11-24', 'p'); p.frappe('B0103', '2026-11-24', 'p');
  egal([p.caseDe('B0012', '2026-11-24'), p.caseDe('B0103', '2026-11-24')], ['P', 'P'], 'les deux sont placées, sans « ½ »');
  egal([texteDe(p, 'B0012', '2026-11-24'), texteDe(p, 'B0103', '2026-11-24')], [NOIR, NOIR]);
  assert.ok(!/même jour/.test(p.gauche('B0012')[10]) && !/même jour/.test(p.gauche('B0103')[10]), j([p.gauche('B0012')[10], p.gauche('B0103')[10]]));
});
test('l’accusé de réception : avant d’attendre son tour, l’initiale est en majuscule, grise, sur la couleur du gars, et la saisie est en file ; une fois écrite, elle est noire et la file est vide', () => {
  const p = installe();
  let vu = null;
  p.ecrire('B0012', '2026-11-24', 'p');
  p.g.pendantVerrou = () => { vu = [p.caseDe('B0012', '2026-11-24'), p.fond('B0012', '2026-11-24'), texteDe(p, 'B0012', '2026-11-24'), file(p).length, p.cases('2026-S48', 'Paul M.')[1], p.g.flush > 0]; };
  const r = saisir(p, 'B0012', '2026-11-24', 'p');
  egal(vu, ['P', '#BDD7EE', GRIS, 1, '', true], 'au moment d’attendre le verrou : reçue, pas encore écrite');
  egal([r.faits, r.saisies, p.caseDe('B0012', '2026-11-24'), texteDe(p, 'B0012', '2026-11-24'), p.cases('2026-S48', 'Paul M.')[1], file(p).length], [1, 1, 'P', NOIR, BLOC, 0]);
  // une initiale inconnue : pas d'accusé, elle est refusée et la case est remise comme avant
  p.ecrire('B0012', '2026-11-25', 'z');
  p.g.pendantVerrou = () => { vu = [p.caseDe('B0012', '2026-11-25'), texteDe(p, 'B0012', '2026-11-25')]; };
  p.g.journal.length = 0;
  saisir(p, 'B0012', '2026-11-25', 'z');
  egal([vu[0], p.caseDe('B0012', '2026-11-25'), /n’est pas l’initiale/.test(p.toasts()[0])], ['z', '', true]);
});
test('une rafale : trois initiales tapées très vite sont écrites en UN passage ; les frappes qui attendaient derrière trouvent leur saisie déjà écrite', () => {
  const p = installe();
  let commandes = 0, r1 = null;
  const cdg = p.ctx.cdgCalculer_;
  p.ctx.cdgCalculer_ = function () { commandes++; return cdg.apply(this, arguments); };
  ['2026-11-24', '2026-11-25', '2026-11-26'].forEach(d => p.ecrire('B0012', d, 't'));
  // la 2e et la 3e frappe arrivent pendant que la 1re a le verrou : elles sont en file ; la 1re écrit tout
  p.g.pendantVerrou = () => {
    p.g.pendantVerrou = () => { p.g.pendantVerrou = () => { r1 = saisir(p, 'B0012', '2026-11-24', 't'); }; egal(saisir(p, 'B0012', '2026-11-26', 't'), 'déjà écrite'); };
    egal(saisir(p, 'B0012', '2026-11-25', 't'), 'déjà écrite');
  };
  // (les trois frappes s'emboîtent : la 3e attend la 2e, qui attend la 1re — celle qui passe en premier écrit les trois)
  p.g.pendantVerrou();
  egal([r1.faits, r1.saisies, r1.refus], [3, 3, []]);
  egal(p.cases('2026-S48', 'Thomas R.'), ['', BLOC, BLOC, BLOC, ''], 'les trois jours sont écrits dans la semaine');
  egal(['2026-11-24', '2026-11-25', '2026-11-26'].map(d => p.caseDe('B0012', d) + texteDe(p, 'B0012', d)), ['T' + NOIR, 'T' + NOIR, 'T' + NOIR]);
  egal([file(p).length, commandes, p.temoin(), p.erreurs()], [0, 1, 'Rien à signaler.', []], 'la file est vide ; les commandes n’ont été recalculées qu’une fois');
});
test('une saisie qui n’a pas pu avoir le verrou reste en file, et le dit ; la frappe suivante l’écrit avec la sienne', () => {
  const p = installe();
  p.g.verrouOccupe = true; p.g.journal.length = 0;
  p.ecrire('B0012', '2026-11-24', 'p');
  egal(saisir(p, 'B0012', '2026-11-24', 'p'), 'en file');
  assert.ok(/reçue, pas encore écrite/.test(p.toasts()[0]), j(p.toasts()));
  // … mais si le passage qui tenait le verrou l'a écrite pendant l'attente (elle n'est plus en file) : aucun message
  p.g.journal.length = 0;
  p.ecrire('B0012', '2026-11-27', 'p');
  p.g.pendantVerrou = () => { file(p).filter(k => /2026-11-27/.test(p.g.proprietesDoc[k])).forEach(k => { delete p.g.proprietesDoc[k]; }); };
  egal([saisir(p, 'B0012', '2026-11-27', 'p'), p.toasts()], ['déjà écrite', []]);
  p.pa().lignes[p.ligne('B0012') - 1][p.col('2026-11-27') - 1] = '';
  egal([file(p).length, p.cases('2026-S48', 'Paul M.')[1], p.caseDe('B0012', '2026-11-24'), texteDe(p, 'B0012', '2026-11-24')], [1, '', 'P', GRIS]);
  p.g.verrouOccupe = false;
  p.ecrire('B0103', '2026-11-25', 't');
  const r = saisir(p, 'B0103', '2026-11-25', 't');
  egal([r.saisies, r.faits, p.cases('2026-S48', 'Paul M.')[1], file(p).length, texteDe(p, 'B0012', '2026-11-24')], [2, 2, BLOC, 0, NOIR]);
  assert.ok(/^Préparation\nB0103/.test(p.cases('2026-S48', 'Thomas R.')[2]), p.cases('2026-S48', 'Thomas R.')[2]);
});
test('pendant qu’un passage écrit, une autre frappe arrive et n’a pas le verrou : le passage en cours l’écrit avant de rendre la main (second tour), sans autre frappe', () => {
  const p = installe();
  let commandes = 0;
  const cdg = p.ctx.cdgCalculer_, appliquer = p.ctx.pagAppliquer_;
  p.ctx.cdgCalculer_ = function () { commandes++; return cdg.apply(this, arguments); };
  p.ctx.pagAppliquer_ = function () {
    p.ctx.pagAppliquer_ = appliquer;
    p.ecrire('B0012', '2026-11-25', 't'); p.g.verrouOccupe = true; egal(saisir(p, 'B0012', '2026-11-25', 't'), 'en file'); p.g.verrouOccupe = false;
    return appliquer.apply(this, arguments);
  };
  p.ecrire('B0012', '2026-11-24', 'p');
  const r = saisir(p, 'B0012', '2026-11-24', 'p');
  egal([r.saisies, r.faits, commandes, file(p).length, p.cases('2026-S48', 'Paul M.')[1], p.cases('2026-S48', 'Thomas R.')[2]], [2, 2, 1, 0, BLOC, BLOC]);
  egal([p.caseDe('B0012', '2026-11-25'), texteDe(p, 'B0012', '2026-11-25'), p.temoin()], ['T', NOIR, 'Rien à signaler.']);
});
test('… et s’il ne reste plus de temps (plus de 16 secondes depuis la frappe) : elle est laissée telle quelle (grise, comptée par le témoin), les commandes attendent ; la frappe suivante l’écrit', () => {
  const p = installe();
  let commandes = 0;
  const cdg = p.ctx.cdgCalculer_, appliquer = p.ctx.pagAppliquer_;
  p.ctx.cdgCalculer_ = function () { commandes++; return cdg.apply(this, arguments); };
  p.ctx.pagAppliquer_ = function () {
    p.ctx.pagAppliquer_ = appliquer;
    p.g.maintenant += 20000;
    p.ecrire('B0012', '2026-11-25', 't'); p.g.verrouOccupe = true; saisir(p, 'B0012', '2026-11-25', 't'); p.g.verrouOccupe = false;
    return appliquer.apply(this, arguments);
  };
  p.ecrire('B0012', '2026-11-24', 'p');
  const r = saisir(p, 'B0012', '2026-11-24', 'p');
  egal([r.saisies, commandes, file(p).length, p.cases('2026-S48', 'Thomas R.')[2]], [1, 0, 1, ''], 'la première est écrite seule ; il reste une saisie toute fraîche en file : pas de calcul des commandes');
  egal([p.caseDe('B0012', '2026-11-25'), p.fond('B0012', '2026-11-25'), texteDe(p, 'B0012', '2026-11-25')], ['T', '#C6E0B4', GRIS], 'la seconde n’est pas effacée');
  assert.ok(/⏳ 1 case\(s\) en attente/.test(p.temoin()), p.temoin());
  p.ecrire('B0103', '2026-11-26', 'p');
  const r2 = saisir(p, 'B0103', '2026-11-26', 'p');
  egal([r2.saisies, r2.faits, commandes, file(p).length, p.cases('2026-S48', 'Thomas R.')[2], texteDe(p, 'B0012', '2026-11-25'), p.temoin()], [2, 2, 1, 0, BLOC, NOIR, 'Rien à signaler.']);
});
test('la limite des 30 secondes de Google : pas de tour de plus s’il ne peut pas finir à temps (un tour de 12 secondes : le suivant finirait à 24) ; après 23 secondes, les commandes sont laissées à plus tard', () => {
  const p = installe();
  let commandes = 0;
  const cdg = p.ctx.cdgCalculer_, appliquer = p.ctx.pagAppliquer_;
  p.ctx.cdgCalculer_ = function () { commandes++; return cdg.apply(this, arguments); };
  p.ctx.pagAppliquer_ = function () {
    p.ctx.pagAppliquer_ = appliquer;
    p.g.maintenant += 12000;      // moins de 16 secondes depuis la frappe, mais un second tour aussi long dépasserait 21 secondes
    p.ecrire('B0012', '2026-11-25', 't'); p.g.verrouOccupe = true; saisir(p, 'B0012', '2026-11-25', 't'); p.g.verrouOccupe = false;
    return appliquer.apply(this, arguments);
  };
  p.ecrire('B0012', '2026-11-24', 'p');
  const r = saisir(p, 'B0012', '2026-11-24', 'p');
  egal([r.saisies, file(p).length, p.cases('2026-S48', 'Paul M.')[1], p.cases('2026-S48', 'Thomas R.')[2], texteDe(p, 'B0012', '2026-11-25')], [1, 1, BLOC, '', GRIS], 'la seconde attend la frappe suivante');
  // une frappe seule qui a duré 24 secondes : elle est écrite, la grille est à jour, les commandes ne sont pas recalculées cette fois
  const q = installe();
  let commandesQ = 0;
  const cdgQ = q.ctx.cdgCalculer_, appliquerQ = q.ctx.pagAppliquer_;
  q.ctx.cdgCalculer_ = function () { commandesQ++; return cdgQ.apply(this, arguments); };
  q.ctx.pagAppliquer_ = function () { q.ctx.pagAppliquer_ = appliquerQ; q.g.maintenant += 24000; return appliquerQ.apply(this, arguments); };
  q.ecrire('B0012', '2026-11-24', 'p');
  const rq = saisir(q, 'B0012', '2026-11-24', 'p');
  egal([rq.saisies, rq.faits, commandesQ, file(q).length, q.cases('2026-S48', 'Paul M.')[1], texteDe(q, 'B0012', '2026-11-24')], [1, 1, 0, 0, BLOC, NOIR]);
  assert.ok(q.erreurs().some(x => /commandes pas recalculées cette fois/.test(String(x))), j(q.erreurs()));
});
test('une saisie restée en file n’est JAMAIS rejouée après 45 secondes : la semaine corrigée à la main entre-temps n’est pas défaite ; une saisie dite « pas prise » (erreur) sort de la file', () => {
  const p = installe();
  p.g.verrouOccupe = true;
  p.ecrire('B0012', '2026-11-24', 'p');
  egal(saisir(p, 'B0012', '2026-11-24', 'p'), 'en file');
  p.g.verrouOccupe = false;
  p.taper('2026-S48', 'Thomas R.', 1, BLOC);                       // Franck place lui-même Thomas dans la semaine : la grille suit
  egal([p.caseDe('B0012', '2026-11-24'), p.fond('B0012', '2026-11-24'), texteDe(p, 'B0012', '2026-11-24')], ['T', '#C6E0B4', NOIR], 'l’initiale grise jamais écrite ne laisse ni son texte ni sa couleur');
  p.g.maintenant += 50000;
  p.ecrire('B0103', '2026-11-26', 'p');
  const r = saisir(p, 'B0103', '2026-11-26', 'p');
  egal([r.saisies, p.cases('2026-S48', 'Paul M.')[1], p.cases('2026-S48', 'Thomas R.')[1], file(p).length], [1, '', BLOC, 0], 'Paul n’est pas écrit mardi, Thomas n’est pas retiré');
  // une erreur pendant l'écriture : « pas pu être prise » — et elle ne l'est pas plus tard
  const appliquer = p.ctx.pagAppliquer_;
  p.ctx.pagAppliquer_ = () => { throw new Error('panne'); };
  p.g.journal.length = 0;
  p.ecrire('B0103', '2026-11-27', 'p');
  egal(saisir(p, 'B0103', '2026-11-27', 'p'), 'erreur');
  p.ctx.pagAppliquer_ = appliquer;
  assert.ok(/n’a pas pu être prise/.test(p.toasts()[0]), j(p.toasts()));
  egal(file(p).length, 0);
});
test('une initiale grise jamais écrite (saisie restée en file, puis périmée) : le dessin suivant, même sans saisie, vide la case ET lui rend son fond', () => {
  const p = installe();
  p.g.verrouOccupe = true;
  p.ecrire('B0012', '2026-11-24', 'p');
  saisir(p, 'B0012', '2026-11-24', 'p');
  p.g.verrouOccupe = false;
  egal([p.caseDe('B0012', '2026-11-24'), p.fond('B0012', '2026-11-24')], ['P', '#BDD7EE']);
  p.g.maintenant += 50000;
  p.calculer();                                                    // (le passage des 10 minutes, ou une frappe dans une semaine)
  egal([p.caseDe('B0012', '2026-11-24'), p.fond('B0012', '2026-11-24') === '#BDD7EE', texteDe(p, 'B0012', '2026-11-24'), p.cases('2026-S48', 'Paul M.')[1]], ['', false, NOIR, '']);
});
test('une longue série de frappes (plus d’une minute) : tant que les cases en attente changent, rien n’est remis à zéro sous les doigts', () => {
  const p = installe();
  p.ecrire('B0012', '2026-11-25', 't');                            // une case dont le passage n'est pas encore arrivé
  p.frappe('B0012', '2026-11-24', 'p');
  p.g.maintenant += 40000;
  p.ecrire('B0103', '2026-11-27', 't');                            // une autre, 40 secondes après
  p.frappe('B0103', '2026-11-26', 'p');
  p.g.maintenant += 40000;                                         // 80 secondes après la première : les mêmes cases n'attendent que depuis 40 s
  p.frappe('B0103', '2026-11-25', 'p');
  egal([p.caseDe('B0012', '2026-11-25'), p.caseDe('B0103', '2026-11-27'), /2 case\(s\) en attente/.test(p.temoin())], ['t', 't', true]);
});
test('une série faite ou annulée pendant l’attente du verrou : la saisie n’est écrite nulle part, et c’est dit', () => {
  const p = installe();
  p.ecrire('B0012', '2026-11-24', 'p');
  p.g.pendantVerrou = () => { p.serie('B0012')[4] = 'annulée'; };
  p.g.journal.length = 0;
  const r = saisir(p, 'B0012', '2026-11-24', 'p');
  egal([r.faits, p.cases('2026-S48', 'Paul M.')[1], file(p).length], [0, '', 0]);
  assert.ok(/B0012 : cette série n’est plus à faire/.test(p.toasts()[0] || ''), j(p.toasts()));
});
test('la file ne répond pas (propriétés du document refusées) : la frappe est traitée seule, comme avant — rien n’est cassé', () => {
  const p = installe();
  p.g.proprietesDocPanne = 'service refusé';
  const t = p.frappe('B0012', '2026-11-24', 'p');
  egal([t, p.cases('2026-S48', 'Paul M.')[1], p.caseDe('B0012', '2026-11-24'), texteDe(p, 'B0012', '2026-11-24')], [[], BLOC, 'P', NOIR]);
  assert.ok(p.erreurs().some(x => /file \(ajout\)/.test(x)), j(p.erreurs()));
  // … et un verrou occupé redevient alors une saisie pas prise
  p.g.verrouOccupe = true; p.g.journal.length = 0;
  p.ecrire('B0012', '2026-11-25', 'p');
  egal(saisir(p, 'B0012', '2026-11-25', 'p'), 'occupé');
  assert.ok(/n’est pas prise/.test(p.toasts()[0]), j(p.toasts()));
});
test('une saisie en file trop vieille (plus de 45 secondes), d’une autre semaine ou illisible n’est jamais écrite : elle est retirée de la file', () => {
  const p = installe();
  const lundi = String(p.pa().lignes[1][1]), t = p.g.maintenant;
  p.g.proprietesDoc['PA_FILE_1_a'] = JSON.stringify({ t: t - 200000, lundi0: lundi, rect: { l1: 10, c1: 20, l2: 10, c2: 20 }, cases: [['B0012', '2026-11-26', 'p']] });
  p.g.proprietesDoc['PA_FILE_2_b'] = JSON.stringify({ t: t - 1000, lundi0: '2026-11-09', rect: { l1: 10, c1: 20, l2: 10, c2: 20 }, cases: [['B0012', '2026-11-27', 'p']] });
  p.g.proprietesDoc['PA_FILE_3_c'] = 'pas du JSON';
  p.g.proprietesDoc['AUTRE'] = 'gardée';
  p.frappe('B0012', '2026-11-24', 'p');
  egal([p.cases('2026-S48', 'Paul M.'), Object.keys(p.g.proprietesDoc)], [['', BLOC, '', '', ''], ['AUTRE']]);
});
test('deux saisies en file sur la même case : la dernière compte ; trop de cases à la fois : les plus anciennes d’abord, le reste attend', () => {
  const p = installe();
  const lundi = String(p.pa().lignes[1][1]), t = p.g.maintenant, l = p.ligne('B0012');
  const entree = (cle, age, cases) => { p.g.proprietesDoc[cle] = JSON.stringify({ t: t - age, lundi0: lundi, rect: { l1: l, c1: p.col('2026-11-24'), l2: l, c2: p.col('2026-11-27') }, cases: cases }); };
  entree('PA_FILE_1_a', 9000, [['B0012', '2026-11-25', 'p']]);
  entree('PA_FILE_2_b', 5000, [['B0012', '2026-11-25', 't']]);
  const r = p.frappe('B0012', '2026-11-24', 'p');
  egal([r, p.cases('2026-S48', 'Paul M.'), p.cases('2026-S48', 'Thomas R.'), file(p).length], [[], ['', BLOC, '', '', ''], ['', '', BLOC, '', ''], 0], 'mercredi : « t », la dernière frappe');
});
test('la photo est floue (l’onglet est redessiné entre les deux lectures, les lignes se décalent) : rien n’est pris, et c’est dit', () => {
  const p = installe();
  p.ecrire('B0103', '2026-11-24', 'p');
  const sh = p.ss.getSheetByName(PA), vraie = sh.getRange(11, p.col('2026-11-24'));
  const plage = { getRow: () => vraie.getRow(), getColumn: () => vraie.getColumn(), getNumRows: () => 1, getNumColumns: () => 1, getSheet: () => sh,
    getValues: () => { const v = vraie.getValues(); p.series.lignes.push(['B0104', 'LES LILAS', 'Huisseries', '2026-S49', 'à planifier', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-0004-aaaa', '']); p.calculer(); return v; } };
  p.g.journal.length = 0;
  egal(p.ctx.pagSurEdition_(p.ss, sh, plage, 'p'), 'bougé');
  assert.ok(/retape/.test(p.toasts()[0] || ''), j(p.toasts()));
  egal([p.cases('2026-S48', 'Paul M.'), p.caseDe('B0104', '2026-11-24'), p.caseDe('B0103', '2026-11-24'), file(p).length], [['', '', '', '', ''], '', '', 0]);
});
test('les traits : après une saisie (la poignée de recopie emporte le trait du bord de la semaine), ils sont remis sur ses lignes — effacés puis posés à gauche de chaque lundi ; partout à « Vérifier l’atelier »', () => {
  const p = installe();
  p.pa().bordures.length = 0;
  const l = p.ligne('B0012'), sh = p.ss.getSheetByName(PA);
  // la poignée tirée du lundi 23 au mercredi 25 : une plage de trois cases, avec la couleur et le gras de la case d'origine
  sh.getRange(l, p.col('2026-11-23'), 1, 3).setValues([['p', 'p', 'p']]);
  p.ctx.onEdit({ range: sh.getRange(l, p.col('2026-11-23'), 1, 3), source: p.ss });
  egal(p.cases('2026-S48', 'Paul M.').slice(0, 3), [BLOC, BLOC, BLOC]);
  const b = p.pa().bordures;
  egal(b.length, 2);
  egal([b[0].l1, b[0].l2, b[0].c1, b[0].c2, b[0].a.slice(0, 6)], [l, l, 12, 11 + 120, [false, null, false, false, false, null]], 'les traits de la ligne sont effacés (entre les jours, et ceux du haut et du bas)…');
  egal([b[1].liste.length, b[1].liste[1], b[1].a.slice(0, 2)], [24, 'Q' + l + ':Q' + l, [null, true]], '… puis posés à gauche des 24 lundis');
  egal([b[1].liste[0], b[1].liste[23]], ['L' + l + ':L' + l, 'DW' + l + ':DW' + l]);
  egal([12, 26, 27, 131].map(c => R().paColonneA1_(c)), ['L', 'Z', 'AA', 'EA']);
  p.pa().bordures.length = 0;
  p.ctx.plgVerifierAtelier_(p.ss);
  egal([p.pa().bordures.length, p.pa().bordures[0].l1, p.pa().bordures[0].l2 > 100], [2, 2, true], 'toute la hauteur de la grille');
});
test('une recopie refusée (jour passé) : la couleur, le rouge et le gras emportés par la poignée ne restent pas dans la case', () => {
  const p = installe();
  const l = p.ligne('B0012'), c = p.col('2026-11-17'), k = l + ':' + c;
  p.pa().fonds[k] = '#BDD7EE'; p.pa().textes[k] = '#CC0000'; p.pa().gras[k] = 'bold';
  const t = p.frappe('B0012', '2026-11-17', 'p');
  assert.ok(/ce jour est passé/.test(t[0]), j(t));
  egal([p.caseDe('B0012', '2026-11-17'), p.pa().fonds[k], p.pa().textes[k], p.pa().gras[k]], ['', '#FFFFFF', NOIR, 'normal']);
});
test('24 semaines : un onglet créé pour 16 reçoit les colonnes qui manquent, avec leur largeur, leur texte brut et les traits', () => {
  const p = installe();
  const f = p.pa();
  f.maxColonnes = 11 + 80; f.lignes.forEach(r => { r.length = Math.min(r.length, 91); }); for (let c = 92; c <= 131; c++) delete f.largeurs[c];
  f.bordures.length = 0;
  p.calculer();
  egal([f.maxColonnes, f.largeurs[92], f.largeurs[131], f.texteBrut['12:131'], f.lignes[1][11 + 80], f.lignes[1][11 + 115]], [131, 26, 26, true, 'S10 · 08/03', 'S17 · 26/04']);
  egal([f.bordures.length, f.bordures[1].liste.length], [2, 24]);
  // une initiale tapée dans la 24e semaine est prise (gardée : la semaine n'est pas créée)
  p.frappe('B0012', '2027-04-27', 'p');
  egal([p.mem().some(x => x[0] === 'B0012' && x[1] === '2027-04-27'), p.caseDe('B0012', '2027-04-27')], [true, 'P']);
});
test('« Créer la semaine suivante » : le titre d’une série part avec elle (« Huisseries » ne reste plus seul) ; une tâche tapée seule est recopiée', () => {
  const p = installe();
  p.frappe('B0012', '2026-11-24', 'p');                         // mardi : « Huisseries » + la série
  p.taper('2026-S48', 'Paul M.', 2, 'Placards');                // mercredi : une tâche tapée seule
  p.frappe('B0012', '2026-11-26', 'p'); p.frappe('B0103', '2026-11-26', 'p');      // jeudi : deux séries
  p.ss.setActiveSheet(p.ss.getSheetByName('2026-S48'));
  p.ctx.plgCreerSuivante_(p.ss);
  egal(p.cases('2026-S49', 'Paul M.'), ['', '', 'Placards', '', '']);
  const r = R();
  egal(r.plSemaineSuivante_({ lundi: '2026-11-23', pose: [], atelier: [{ nom: 'Paul M.', jours: ['Huisseries\nB0012 Huiss. 901\nHuisseries\nB0203 Huiss. 903', 'Huisseries\nB0012 Huiss. 901\nRangement', 'Huisseries', '½ Congés\nB0012 Huiss. 901', ''] }] },
    r.plIndex_([{ numero: '901', nom: 'LES TILLEULS' }], ['Absent', 'Congés'], ['Huisseries']), l => /^B\d{4}/.test(l)).atelier[0].jours, ['', 'Rangement', 'Huisseries', '', '']);
  // (relecture) un chantier écrit sous la série garde son titre ; un texte tapé à la main au-dessus d'une série reste
  egal(r.plSemaineSuivante_({ lundi: '2026-11-23', pose: [], atelier: [{ nom: 'Paul M.', jours: ['Huisseries\nB0012 Huiss. 901\n901 LES TILLEULS', 'SAV Dupont\nB0012 Huiss. 901', 'Huisseries\nB0012 Huiss. 901\nB0203 Huiss. 903\n901 LES TILLEULS', '', ''] }] },
    r.plIndex_([{ numero: '901', nom: 'LES TILLEULS' }], ['Absent', 'Congés'], ['Huisseries']), l => /^B\d{4}/.test(l)).atelier[0].jours, ['Huisseries\n901 LES TILLEULS', 'SAV Dupont', 'Huisseries\n901 LES TILLEULS', '', '']);
});
test('les titres restés seuls après une recopie (la règle) : reconnus par la case de la semaine d’avant ; une tâche tapée seule, ou qui a encore un chantier ou une série dessous, reste', () => {
  const r = R(), x = (valeur, avant, herites) => r.paTitresRecopies_(valeur, avant, REG, herites);
  egal(x('Huisseries', 'Huisseries\nB0012 Huiss. 901'), { texte: '', retires: ['Huisseries'] });
  egal(x('Huisseries\nHuisseries', 'Huisseries\nB0012 Huiss. 901\nHuisseries\nB0203 Huiss. 903').texte, '', '« Huisseries / Huisseries »');
  egal(x('Huisseries\nHuisseries', 'Huisseries\nB0012 Huiss. 901').texte, 'Huisseries', 'un seul était un reste');
  egal(x('Huisseries', 'Huisseries').texte, 'Huisseries', 'tapée seule la semaine d’avant aussi : ce n’est pas un reste');
  egal(x('Huisseries', 'Huisseries', ['Huisseries']).texte, '', '… sauf si elle y était elle-même un reste (recopié de semaine en semaine)');
  egal(x('Huisseries', '').texte, 'Huisseries');
  egal(x('Huisseries\n903 LES LILAS', 'Huisseries\nB0012 Huiss. 901').texte, 'Huisseries\n903 LES LILAS', 'un chantier dessous : il sert');
  egal(x('Huisseries\nB0203 Huiss. 903', 'Huisseries\nB0012 Huiss. 901').texte, 'Huisseries\nB0203 Huiss. 903', 'une série dessous : il sert');
  egal(x('Huisseries\nRangement', 'Huisseries\nB0012 Huiss. 901').texte, 'Rangement');
  egal(x('½ Congés\nHuisseries', 'Huisseries\nB0012 Huiss. 901').texte, '½ Congés');
  egal(x('Placards', 'Huisseries\nB0012 Huiss. 901').texte, 'Placards', 'un autre titre');
  egal(r.paTitresRecopies_('SAV Dupont', 'SAV Dupont\nB0012 Huiss. 901', REG, null, ['Huisseries']).texte, 'SAV Dupont', 'avec la liste des tâches : seul un mot de la liste peut être un reste');
  egal(r.paTitresRecopies_('Huisseries', 'Huisseries\nB0012 Huiss. 901', REG, null, ['Huisseries']).texte, '');
});
test('« Vérifier l’atelier » retire les titres restés seuls des semaines déjà recopiées, de semaine en semaine, et le dit ; une tâche tapée seule et les jours passés ne sont pas touchés', () => {
  const p = installe({ semaines: [['2026-S47', '2026-11-16'], ['2026-S48', '2026-11-23'], ['2026-S49', '2026-11-30']] });
  const poser = (nom, gars, jour, texte) => { p.ss.getSheetByName(nom).getRange(p.ligneDe(nom, gars), 3 + jour).setValue(texte); };
  // S47 (semaine en cours, jeudi 19) : vendredi, Paul fait la série ; lundi (passé), Thomas la faisait
  poser('2026-S47', 'Paul M.', 4, BLOC); poser('2026-S47', 'Thomas R.', 0, BLOC);
  // S48, comme le planning 1.8 la recopiait : les titres seuls ; mercredi, « Placards » tapé à la main
  poser('2026-S48', 'Paul M.', 4, 'Huisseries'); poser('2026-S48', 'Thomas R.', 0, 'Huisseries'); poser('2026-S48', 'Paul M.', 2, 'Placards'); poser('2026-S48', 'Thomas R.', 3, 'Huisseries');
  // S49, recopiée de S48 : les mêmes restes
  poser('2026-S49', 'Paul M.', 4, 'Huisseries'); poser('2026-S49', 'Thomas R.', 0, 'Huisseries\nRangement'); poser('2026-S49', 'Paul M.', 2, 'Placards'); poser('2026-S49', 'Thomas R.', 3, 'Huisseries');
  const r = p.ctx.plgVerifierAtelier_(p.ss);
  egal([p.cases('2026-S48', 'Paul M.'), p.cases('2026-S48', 'Thomas R.')], [['', '', 'Placards', '', ''], ['', '', '', 'Huisseries', '']], 'jeudi : « Huisseries » tapé seul (rien la semaine d’avant) reste');
  egal([p.cases('2026-S49', 'Paul M.'), p.cases('2026-S49', 'Thomas R.')], [['', '', 'Placards', '', ''], ['Rangement', '', '', 'Huisseries', '']]);
  egal(p.cases('2026-S47', 'Paul M.')[4], BLOC, 'une case qui porte sa série n’est pas touchée');
  const dits = r.remarques.filter(x => /titre\(s\) de tâche/.test(x));
  egal(dits.length, 2);
  assert.ok(/Semaine 2026-S48 : 2 titre\(s\)/.test(dits[0]) && /Paul M\. ven\. 27\/11/.test(dits[0]) && /Semaine 2026-S49 : 2 titre\(s\)/.test(dits[1]), j(dits));
  assert.ok(r.remarques.some(x => /n’est fait qu’une fois/.test(x)), 'c’est dit');
  // (relecture) UNE SEULE FOIS : une tâche retapée seule au même endroit, avec le même mot, n'est plus jamais retirée
  poser('2026-S48', 'Paul M.', 4, 'Huisseries');
  egal(p.ctx.plgVerifierAtelier_(p.ss).remarques.filter(x => /titre\(s\) de tâche|qu’une fois/.test(x)), [], 'une seconde fois : rien n’est retiré, rien n’est redit');
  egal(p.cases('2026-S48', 'Paul M.')[4], 'Huisseries');
});
test('une frappe coûte moins d’allers-retours avec Google qu’avant (sur ce même jeu d’essai, en 1.8 : 115 lectures ou écritures, dont 30 lectures de valeurs et 22 écritures de valeurs ; en 1.9 : 78, 22 et 5) : garde-fou', () => {
  const p = installe();
  p.frappe('B0012', '2026-11-24', 'p');
  p.g.appels = {};
  p.frappe('B0012', '2026-11-25', 't');
  // ce qui ne coûte rien chez Google (désigner une plage, lire un nom déjà connu) n'est pas compté
  const gratuits = /^(Sheet\.getRange|Sheet\.getName|Sheet\.getRangeList|Spreadsheet\.getSheetByName|Range\.(getA1Notation|getRow|getColumn|getNumRows|getNumColumns|getSheet))$/;
  const a = p.g.appels, cles = Object.keys(a).filter(k => !gratuits.test(k)), total = cles.reduce((s, k) => s + a[k], 0);
  const detail = cles.sort((x, y) => a[y] - a[x]).map(k => a[k] + ' ' + k).join(', ');
  if (process.env.MESURE) console.log('    MESURE ' + total + ' — ' + detail);
  assert.ok(total <= 80, 'appels coûteux : ' + total + ' — ' + detail);      // 69 après la mesure du 10/12/2026 (registre, semaines et mémoire lus en une fois)
  assert.ok((a['Range.getValues'] || 0) + (a['Range.getValue'] || 0) <= 24 && (a["Range.setValues"] || 0) <= 8, 'lectures de valeurs : ' + detail);
});

test('relecture du 10/12 au soir — le verrou a mis plus de 12 secondes à venir : la saisie reste en file (grise), rien n’est commencé ; la frappe suivante l’écrit', () => {
  const p = installe();
  p.ecrire('B0012', '2026-11-24', 'p');
  p.g.pendantVerrou = () => { p.g.maintenant += 13000; };
  const r = saisir(p, 'B0012', '2026-11-24', 'p');
  egal([r, file(p).length, p.cases('2026-S48', 'Paul M.')[1], texteDe(p, 'B0012', '2026-11-24')], ['en file', 1, '', GRIS]);
  p.g.maintenant += 3000;
  p.ecrire('B0012', '2026-11-25', 't');
  const r2 = saisir(p, 'B0012', '2026-11-25', 't');
  egal([r2.saisies, file(p).length, p.cases('2026-S48', 'Paul M.')[1], p.cases('2026-S48', 'Thomas R.')[2]], [2, 0, BLOC, BLOC]);
});

console.log('\nPlanning 1.10 — l’atelier jusqu’à 8 gars : initiales et couleurs fixes, renfort à l’atelier');
test('les initiales et les couleurs fixes : la fiche est gardée (« Ba », « Be »), un nouveau prend la plus courte écriture libre, une couleur par numéro ; « b+be » désigne deux gars', () => {
  const r = R(), C = r.lire('PA_COULEURS'), court = l => l.map(g => [g.nom, g.code, g.numero]);
  egal([C.length, new Set(C).size, C.indexOf(r.lire('PA_FOND').delai), C.indexOf(r.lire('PA_FOND').ferie), C.indexOf(r.lire('PA_FOND').programme)], [8, 8, -1, -1, -1], '8 couleurs différentes, aucune n’est le jaune du délai ni un gris');
  egal(court(r.paGarsFixes_(['Paul M.', 'Thomas R.'], {})), [['Paul M.', 'P', 1], ['Thomas R.', 'T', 2]], 'sans fiche : comme avant');
  // Bastien a « B » et la couleur 3 ; Bruno arrive : « BR », la première couleur libre ; le « B » de Bastien ne change pas
  const fiche = { 'bastien t.': { code: 'B', numero: '3' } };
  const g1 = r.paGarsFixes_(['Bastien T.', 'Bruno K.', 'Paul M.'], fiche);
  egal(court(g1), [['Bastien T.', 'B', 3], ['Bruno K.', 'Br', 1], ['Paul M.', 'P', 2]]);
  egal([g1[0].couleur, g1[0].fixe, g1[1].fixe], [C[2], { code: true, numero: true }, { code: false, numero: false }]);
  egal(r.paLireSaisie_('b+br', g1), { noms: ['Bastien T.', 'Bruno K.'], inconnus: [] });
  // deux lettres, comme Franck les écrit ; « b » seul ne désigne alors personne (deux noms commencent par b)
  const deux = r.paGarsFixes_(['Bastien T.', 'Benoît R.'], { 'bastien t.': { code: 'Ba', numero: 1 }, 'benoit r.': { code: 'Be', numero: 2 } });
  egal([court(deux), r.paLireSaisie_('ba+be', deux), r.paLireSaisie_('b', deux)], [[['Bastien T.', 'Ba', 1], ['Benoît R.', 'Be', 2]], { noms: ['Bastien T.', 'Benoît R.'], inconnus: [] }, { noms: [], inconnus: ['b'] }]);
  egal(r.paAccuse_('ba+be', deux), { texte: '+Ba+Be', fond: C[0] });
  const bbe = r.paGarsFixes_(['Bastien T.', 'Benoît R.'], { 'bastien t.': { code: 'B', numero: 1 }, 'benoit r.': { code: 'Be', numero: 2 } });
  egal(r.paLireSaisie_('b+be', bbe), { noms: ['Bastien T.', 'Benoît R.'], inconnus: [] }, '« b+be » : l’initiale exacte passe avant le début du nom');
  // la même initiale ou la même couleur écrite deux fois : le premier la garde, l'autre reçoit une valeur libre (et ce n'est pas « fixe »)
  const memes = r.paGarsFixes_(['Bastien T.', 'Benoît R.'], { 'bastien t.': { code: 'B', numero: 4 }, 'benoit r.': { code: 'b', numero: 4 } });
  egal([court(memes), memes[1].fixe], [[['Bastien T.', 'B', 4], ['Benoît R.', 'Be', 1]], { code: false, numero: false }]);
  egal(r.paGarsFixes_(['Paul M.'], { 'paul m.': { code: '', numero: '12' } })[0].numero, 1, 'un numéro hors de 1 à 8 n’est pas pris');
  // 8 gars : 8 couleurs différentes ; un 9e (un gars parti, encore dans une semaine affichée) reçoit quand même une initiale et une couleur
  const huit = ['Alain A.', 'Bruno B.', 'Carl C.', 'Denis D.', 'Eric E.', 'Farid F.', 'Gilles G.', 'Hugo H.'];
  egal(new Set(r.paGarsFixes_(huit, {}).map(g => g.couleur)).size, 8);
  const neuf = r.paGarsFixes_(huit.concat(['Ivan I.']), {});
  egal([neuf.length, new Set(neuf.map(g => g.code)).size, !!neuf[8].couleur], [9, 9, true]);
  // la couleur lue dans la grille (les fonds de la colonne A des lignes de la charge) : elle suit le gars, pas son rang
  const tete = [[], [], [], [], ['B', 'Bastien T.'], ['Be', 'Benoît R.'], ['Atelier', '']];
  egal(r.paGarsEcrits_(tete, 7, ['#f8cbad', '#BDD7EE', '#ffffff']), [{ nom: 'Bastien T.', code: 'B', couleur: '#F8CBAD' }, { nom: 'Benoît R.', code: 'Be', couleur: '#BDD7EE' }]);
});
test('le renfort, les règles : la marque lue et écrite, ce qui est tapé (« 3 », « 3 à 5 », « 0 »), une semaine mise d’accord sans jamais effacer une ligne occupée', () => {
  const r = R(), sem = x => { const n = +String(x).replace(/\D/g, ''); return n >= 1 && n <= 53 ? '2027-S' + (n < 10 ? '0' : '') + n : ''; };
  egal([r.plRenfortLire_('2027-S02 à 2027-S03, puis pose'), r.plRenfortLire_('2027-S02 à 2027-S02'), r.plRenfortLire_(''), r.plRenfortLire_('2027-S05 à 2027-S03'), r.plRenfortLire_('bientôt')],
    [{ de: '2027-S02', a: '2027-S03', pose: true }, { de: '2027-S02', a: '2027-S02', pose: false }, null, null, null]);
  egal([r.plRenfortEcrire_({ de: '2027-S02', a: '2027-S03', pose: true }), r.plRenfortEcrire_({ de: '2027-S02', a: '2027-S02' }), r.plRenfortEcrire_({ de: '2027-S04', a: '2027-S02' }), r.plRenfortEcrire_(null)],
    ['2027-S02 à 2027-S03, puis pose', '2027-S02 à 2027-S02', '', '']);
  egal([r.plRenfortActif_({ de: '2026-S48', a: '2026-S49' }, '2026-11-23'), r.plRenfortActif_({ de: '2026-S48', a: '2026-S49' }, '2026-12-07'), r.plRenfortActif_(null, '2026-11-23')], [true, false, false]);
  egal([r.plRenfortSaisie_('3', sem), r.plRenfortSaisie_('3 à 5', sem), r.plRenfortSaisie_('S3 au S5', sem), r.plRenfortSaisie_('0', sem), r.plRenfortSaisie_(' fin ', sem)],
    [{ de: '2027-S03', a: '2027-S03' }, { de: '2027-S03', a: '2027-S05' }, { de: '2027-S03', a: '2027-S05' }, { fin: true }, { fin: true }]);
  assert.ok(/après la dernière/.test(r.plRenfortSaisie_('5 à 3', sem).erreur) && /n’est pas une semaine/.test(r.plRenfortSaisie_('bientôt', sem).erreur) && r.plRenfortSaisie_('', sem).erreur);
  const cinq = () => ['', '', '', '', ''];
  const sem48 = () => ({ lundi: '2026-11-23', pose: [{ nom: 'Kévin L.', vehicule: 'Plateau 1', jours: ['Atelier', '', '', '', ''], vehiculesJour: cinq() }, { nom: 'Luc B.', vehicule: 'Fourgon 2', jours: ['901 LES TILLEULS', '', '', '', ''], vehiculesJour: cinq() }],
    atelier: [{ nom: 'Paul M.', jours: cinq() }] });
  const K = { nom: 'kévin l.', de: '2026-S48', a: '2026-S49', pose: true, vehicule: 'Plateau 1' }, L = { nom: 'Luc B.', de: '2026-S48', a: '2026-S48', pose: true, vehicule: 'Fourgon 2' }, J = { nom: 'Jean X.', de: '2026-S48', a: '2026-S48', pose: false };
  // dans le renfort : la ligne de pose vide (ou « Atelier ») devient une ligne d'atelier ; une ligne de pose occupée est laissée, et c'est dit
  const a = r.plAppliquerRenforts_(sem48(), [K, L, J], false);
  egal([a.semaine.pose.map(g => g.nom), a.semaine.atelier.map(g => g.nom)], [['Luc B.'], ['Jean X.', 'Kévin L.', 'Paul M.']]);
  egal(a.faits, ['2026-S48 : Kévin L. passe de la pose à l’atelier', '2026-S48 : Jean X. est ajouté à l’atelier']);
  assert.ok(a.remarques.length === 1 && /la ligne de pose de Luc B\. n’est pas vide/.test(a.remarques[0]), j(a.remarques));
  // à la création d'une semaine (recopie) : ce que la ligne porte n'est qu'une recopie, le gars passe à l'atelier
  egal(r.plAppliquerRenforts_(sem48(), [L], true).semaine.atelier.map(g => g.nom), ['Luc B.', 'Paul M.']);
  // déjà fait : rien ne change, rien n'est dit ; avant le renfort : rien
  egal([r.plAppliquerRenforts_(a.semaine, [K], false).faits, r.plAppliquerRenforts_(sem48(), [{ nom: 'Kévin L.', de: '2026-S49', a: '2026-S50', pose: true }], false).faits], [[], []]);
  // après le renfort : la ligne d'atelier vide est retirée, le poseur retrouve sa ligne de pose et son véhicule ; l'intérimaire s'en va
  const sem50 = occupe => ({ lundi: '2026-12-07', pose: [{ nom: 'Luc B.', vehicule: 'Fourgon 2', jours: cinq(), vehiculesJour: cinq() }], atelier: [{ nom: 'Jean X.', jours: cinq() }, { nom: 'Kévin L.', jours: [occupe || '', '', '', '', ''] }, { nom: 'Paul M.', jours: cinq() }] });
  const b = r.plAppliquerRenforts_(sem50(), [K, J], false);
  egal([b.semaine.pose.map(g => [g.nom, g.vehicule]), b.semaine.atelier.map(g => g.nom), b.faits],
    [[['Kévin L.', 'Plateau 1'], ['Luc B.', 'Fourgon 2']], ['Paul M.'], ['2026-S50 : Kévin L. revient à la pose', '2026-S50 : Jean X. n’est plus à l’atelier (renfort terminé)']]);
  // … sauf si sa ligne d'atelier porte quelque chose : elle est laissée, et c'est dit (jamais à la création : c'est une recopie)
  const c = r.plAppliquerRenforts_(sem50('Huisseries\nB0012 Huiss. 901'), [K], false);
  egal([c.semaine.atelier.map(g => g.nom), c.faits], [['Jean X.', 'Kévin L.', 'Paul M.'], []]);
  assert.ok(/la ligne d’atelier de Kévin L\. n’est pas vide/.test(c.remarques[0]));
  egal(r.plAppliquerRenforts_(sem50('Débit'), [K], true).semaine.atelier.map(g => g.nom), ['Jean X.', 'Paul M.']);
  // jamais plus de 8 gars à l'atelier
  const pleine = { lundi: '2026-11-23', pose: [], atelier: [1, 2, 3, 4, 5, 6, 7, 8].map(i => ({ nom: 'Gars ' + i, jours: cinq() })) };
  assert.ok(/déjà 8 gars à l’atelier/.test(r.plAppliquerRenforts_(pleine, [J], false).remarques[0]));
  egal([r.lire('PL_MAX_ATELIER'), r.plAjouterGars_(pleine, 'Neuvième N.', 'atelier', '').ok], [8, false]);
});
// six gars à l'atelier dans les deux semaines créées (Paul M. et Thomas R. y sont déjà)
const six = p => { ['Bastien T.', 'Benoît R.', 'Lucas D.', 'Marc V.'].forEach(nom => ['2026-S47', '2026-S48'].forEach(s => {
  const sh = p.ss.getSheetByName(s), x = p.ctx.plAjouterGars_(p.ctx.plgLireSemaine_(sh), nom, 'atelier', '');
  assert.ok(x.ok, x.message); p.ctx.plgEcrireSemaine_(p.ss, sh, x.semaine, p.ctx.plgListes_(p.ss)); })); };
const salaries = p => p.g.onglet('PLANNING', 'SALARIÉS').lignes.map(l => [0, 1, 2, 3, 4, 5, 6].map(k => (l[k] === undefined ? '' : l[k])));
test('6 gars à l’atelier : « Vérifier l’atelier » fixe l’initiale et la couleur de chacun dans SALARIÉS (colonnes E à G, sans toucher au compte de l’appli) ; une ligne de charge et une couleur par gars', () => {
  const p = installe();
  six(p);
  const dit = p.ctx.plgVerifierAtelier_(p.ss).message;
  assert.ok(/colonnes « Initiales à l’atelier », « Couleur à l’atelier \(1 à 8\) » et « Renfort à l’atelier » ajoutées/.test(dit) && /initiale et couleur fixées pour/.test(dit), dit);
  const s = salaries(p);
  egal(s[0].slice(3), ['Compte de l’appli', 'Initiales à l’atelier', 'Couleur à l’atelier (1 à 8)', 'Renfort à l’atelier (écrit par le menu)']);
  egal(s[1], ['Kévin L.', 'Pose', 'Plateau 1', 'poseur01', '', '', ''], 'le poseur n’est pas touché');
  const fixes = {}; s.slice(2).forEach(l => { fixes[l[0]] = [l[1], l[4], l[5]]; });
  egal(Object.keys(fixes).sort(), ['Bastien T.', 'Benoît R.', 'Lucas D.', 'Marc V.', 'Paul M.', 'Thomas R.']);
  egal([fixes['Bastien T.'][1], fixes['Benoît R.'][1], fixes['Paul M.'][0]], ['Ba', 'Be', 'Atelier']);
  egal(Object.keys(fixes).map(k => fixes[k][2]).sort(), [1, 2, 3, 4, 5, 6], 'six numéros de couleur différents');
  // la grille : six lignes de charge, six couleurs, les titres figés juste dessous
  const L = p.pa().lignes, titres = L.findIndex(x => x[5] === 'N°') + 1, C = p.ctx.lire ? null : null;
  const charge = L.slice(4, titres - 1).filter(x => x[0] && x[1]).map(x => x[1]);
  egal([charge.length, new Set(charge.map((n, i) => p.pa().fonds[(5 + i) + ':1'])).size, p.pa().figees, titres], [6, 6, titres, 13]);
  assert.ok(p.charge('Marc V.', '2026-11-23') !== '' && p.charge('Bastien T.', '2026-11-23') !== '', 'chacun a sa charge');
  // une frappe : l'initiale à deux lettres, la couleur du gars (celle de sa ligne de charge)
  const lB = L.findIndex(x => x[1] === 'Bastien T.') + 1, lBe = L.findIndex(x => x[1] === 'Benoît R.') + 1;
  egal(p.frappe('B0012', '2026-11-24', 'ba'), []);
  egal([p.caseDe('B0012', '2026-11-24'), p.fond('B0012', '2026-11-24')], ['Ba', p.pa().fonds[lB + ':1']]);
  assert.ok(/désigne|n’est pas|inconnu|Pas pris/i.test(p.frappe('B0012', '2026-11-25', 'b').join(' ')), '« b » seul : deux gars commencent par b, rien n’est pris');
  // Franck écrit « B » et « Be » dans SALARIÉS, change la couleur de Bastien, puis « Vérifier l'atelier » : « b+be » est pris
  const sal = p.ss.getSheetByName('SALARIÉS'), ligneDe = nom => salaries(p).findIndex(l => l[0] === nom) + 1;
  sal.getRange(ligneDe('Bastien T.'), 5).setValue('B'); sal.getRange(ligneDe('Benoît R.'), 5).setValue('Be');
  const avant = p.pa().fonds[lB + ':1'], libre = [1, 2, 3, 4, 5, 6, 7, 8].filter(n => Object.keys(fixes).every(k => fixes[k][2] !== n))[0];
  sal.getRange(ligneDe('Bastien T.'), 6).setValue(libre);
  assert.ok(!/⚠ SALARIÉS/.test(p.ctx.plgVerifierAtelier_(p.ss).message));
  egal(p.frappe('B0012', '2026-11-25', 'b+be'), []);
  egal([p.caseDe('B0012', '2026-11-25'), p.caseDe('B0012', '2026-11-24'), p.gauche('B0012')[6]], ['+B+Be', 'B', 'B, Be']);
  const C8 = R().lire('PA_COULEURS');
  egal([p.fond('B0012', '2026-11-24'), p.fond('B0012', '2026-11-24') !== avant], [C8[libre - 1], true], 'la couleur changée dans SALARIÉS est celle de ses cases');
  egal([p.cases('2026-S48', 'Bastien T.')[1] !== '', p.cases('2026-S48', 'Benoît R.')[2] !== '', p.cases('2026-S48', 'Bastien T.')[2] !== ''], [true, true, true], 'écrit dans les lignes de la semaine');
  // deux fois la même initiale dans SALARIÉS : c'est dit, rien n'est réécrit par-dessus
  sal.getRange(ligneDe('Benoît R.'), 5).setValue('b');
  const dit2 = p.ctx.plgVerifierAtelier_(p.ss).message;
  assert.ok(/l’initiale « b » de Benoît R\. est déjà celle d’un autre gars/.test(dit2), dit2);
  egal(salaries(p)[ligneDe('Benoît R.') - 1][4], 'b');
  // le programme de publication (calcul de nuit) lit les mêmes initiales et les mêmes couleurs
  const g2 = creerFaux({ classeurs: {}, actif: 'PLANNING' }); g2.classeurs = p.g.classeurs; g2.maintenant = p.g.maintenant;
  const pub = charger(g2, COMMUNS.concat(['Point.gs', 'Onglets.gs', 'Affiche.gs', 'Boite.gs', 'Publication.gs']));
  egal(pub.pagLire_(p.ss, '2026-11-19').gars, p.ctx.pagLire_(p.ss, '2026-11-19').gars);
  egal(p.erreurs(), []);
});
test('8 gars à l’atelier : les titres restent figés (ligne 15), 8 couleurs ; un 9e est refusé ; des colonnes E à G déjà occupées dans SALARIÉS : rien n’est écrit, et c’est dit', () => {
  const p = installe();
  six(p);
  ['Noé P.', 'Oscar Q.'].forEach(nom => ['2026-S47', '2026-S48'].forEach(s => { const sh = p.ss.getSheetByName(s), x = p.ctx.plAjouterGars_(p.ctx.plgLireSemaine_(sh), nom, 'atelier', ''); assert.ok(x.ok, x.message); p.ctx.plgEcrireSemaine_(p.ss, sh, x.semaine, p.ctx.plgListes_(p.ss)); }));
  assert.ok(/Déjà 8 gars à l’atelier/.test(p.ctx.plAjouterGars_(p.ctx.plgLireSemaine_(p.ss.getSheetByName('2026-S48')), 'Neuvième N.', 'atelier', '').message));
  // les colonnes E à G portent autre chose : rien n'y est écrit
  p.ss.getSheetByName('SALARIÉS').getRange(1, 5).setValue('Téléphone');
  const dit = p.ctx.plgVerifierAtelier_(p.ss).message;
  assert.ok(/les colonnes E à G portent déjà autre chose \(« Téléphone »\)/.test(dit), dit);
  egal(salaries(p).map(l => l.slice(4)), [['Téléphone', '', ''], ['', '', '']]);
  const L = p.pa().lignes, titres = L.findIndex(x => x[5] === 'N°') + 1;
  egal([titres, p.pa().figees, new Set([5, 6, 7, 8, 9, 10, 11, 12].map(l => p.pa().fonds[l + ':1'])).size], [15, 15, 8]);
  egal(p.frappe('B0012', '2026-11-24', 'osc'), []);
  egal(p.caseDe('B0012', '2026-11-24'), 'O');
  egal(p.erreurs(), []);
});
test('le renfort d’un poseur : sa ligne passe à l’atelier pour ses semaines seulement, il compte dans la charge ces semaines-là, une initiale tapée après est refusée ; à la fin, il retrouve sa ligne de pose', () => {
  const p = installe(), ss = p.ss, ctx = p.ctx;
  // Kévin L. (poseur) : sa ligne de pose de S48 est vidée d'abord
  const vider = nom => { const sh = ss.getSheetByName(nom), s = ctx.plgLireSemaine_(sh); s.pose[0].jours = ['', '', '', '', '']; ctx.plgEcrireSemaine_(ss, sh, s, ctx.plgListes_(ss)); };
  const qui = ctx.plgRenfortQui_(ss, 'kév');
  egal([qui.nom, qui.connu, qui.pose, qui.renfort], ['Kévin L.', true, true, null]);
  // sa ligne de pose de S48 porte un chantier : il n'est pas déplacé, et c'est dit ; la marque est notée quand même
  const r0 = ctx.plgRenfort_(ss, qui, '48 à 49');
  assert.ok(r0.ok && /la ligne de pose de Kévin L\. n’est pas vide/.test(r0.message), r0.message);
  egal(ctx.plgLireSemaine_(ss.getSheetByName('2026-S48')).atelier.map(g => g.nom), ['Paul M.', 'Thomas R.']);
  vider('2026-S48');
  const r1 = ctx.plgRenfort_(ss, ctx.plgRenfortQui_(ss, 'Kévin L.'), '48 à 49');
  assert.ok(/Kévin L\. est en renfort à l’atelier de 2026-S48 à 2026-S49, puis il revient à la pose/.test(r1.message) && /2026-S48 : Kévin L\. passe de la pose à l’atelier/.test(r1.message) && /il ne reçoit pas de chantier dans l’appli/.test(r1.message), r1.message);
  const s47 = ctx.plgLireSemaine_(ss.getSheetByName('2026-S47')), s48 = ctx.plgLireSemaine_(ss.getSheetByName('2026-S48'));
  egal([s47.pose.map(g => g.nom), s47.atelier.map(g => g.nom), s48.pose.map(g => g.nom), s48.atelier.map(g => g.nom)], [['Kévin L.'], ['Paul M.', 'Thomas R.'], [], ['Kévin L.', 'Paul M.', 'Thomas R.']], 'la semaine en cours (avant le renfort) ne change pas');
  const s = salaries(p), k = s.filter(l => l[0] === 'Kévin L.')[0];
  egal([k.slice(0, 4), k[6], !!k[4], !!k[5]], [['Kévin L.', 'Pose', 'Plateau 1', 'poseur01'], '2026-S48 à 2026-S49, puis pose', true, true]);
  // la grille : sa ligne de charge ; S48 (créée) et S49 (pas encore créée) le comptent, S50 non
  assert.ok(p.pa().lignes.some(x => x[1] === 'Kévin L.'));
  egal(p.frappe('B0012', '2026-11-24', 'k'), []);                                    // S48, créée
  egal(p.frappe('B0012', '2026-12-01', 'k'), []);                                    // S49, pas encore créée : gardé
  const refus = p.frappe('B0012', '2026-12-08', 'k');                                // S50 : après son renfort
  assert.ok(/Kévin L\. n’est en renfort à l’atelier que de 2026-S48 à 2026-S49/.test(refus.join(' ')), j(refus));
  egal([p.caseDe('B0012', '2026-11-24'), p.caseDe('B0012', '2026-12-01'), p.caseDe('B0012', '2026-12-08'), p.mem().map(x => x.slice(0, 3))], ['K', 'K', '', [['B0012', '2026-12-01', 'Kévin L.']]]);
  assert.ok(p.charge('Kévin L.', '2026-11-23') !== '' && p.charge('Kévin L.', '2026-11-30') !== '' && p.charge('Kévin L.', '2026-12-07') === '' && p.charge('Kévin L.', '2026-11-16') === '',
    j([p.charge('Kévin L.', '2026-11-16'), p.charge('Kévin L.', '2026-11-23'), p.charge('Kévin L.', '2026-11-30'), p.charge('Kévin L.', '2026-12-07')]));
  assert.ok(p.charge('Paul M.', '2026-12-07') !== '', 'un gars de l’atelier sans renfort compte toutes les semaines');
  // « Créer la semaine suivante » : S49 → il est encore à l'atelier (son placement gardé y est versé) ; S50 → il revient à la pose
  ss.setActiveSheet(ss.getSheetByName('2026-S48'));
  const c49 = ctx.plgCreerSuivante_(ss), s49 = ctx.plgLireSemaine_(ss.getSheetByName('2026-S49'));
  assert.ok(c49.ok && /avec les mêmes gars, les mêmes véhicules/.test(c49.message), c49.message);
  egal([s49.atelier.map(g => g.nom), s49.pose.map(g => g.nom), /B0012/.test(s49.atelier[0].jours[1])], [['Kévin L.', 'Paul M.', 'Thomas R.'], [], true]);
  ss.setActiveSheet(ss.getSheetByName('2026-S49'));
  const c50 = ctx.plgCreerSuivante_(ss), s50 = ctx.plgLireSemaine_(ss.getSheetByName('2026-S50'));
  assert.ok(/avec les mêmes gars \(sauf le renfort à l’atelier : Kévin L\. revient à la pose\)/.test(c50.message), c50.message);
  egal([s50.atelier.map(g => g.nom), s50.pose.map(g => [g.nom, g.vehicule])], [['Paul M.', 'Thomas R.'], [['Kévin L.', 'Plateau 1']]]);
  egal(p.erreurs(), []);
});
test('le renfort d’un intérimaire : créé, noté dans SALARIÉS, retiré à la fin ; « 0 » termine le renfort sans jamais effacer une ligne occupée ; « Ajouter un gars » à l’atelier efface la marque', () => {
  const p = installe(), ss = p.ss, ctx = p.ctx;
  const qui = ctx.plgRenfortQui_(ss, 'Jean X.');
  egal([qui.nom, qui.connu, qui.pose], ['Jean X.', false, false]);
  assert.ok(/déjà passée/.test(ctx.plgRenfort_(ss, qui, '46').message) && /n’est pas une semaine/.test(ctx.plgRenfort_(ss, qui, 'bientôt').message) && /rien à terminer/.test(ctx.plgRenfort_(ss, qui, '0').message));
  const r = ctx.plgRenfort_(ss, qui, '47 à 48');
  assert.ok(/Jean X\. est en renfort à l’atelier de 2026-S47 à 2026-S48\./.test(r.message) && !/puis il revient/.test(r.message), r.message);
  egal(['2026-S47', '2026-S48'].map(n => ctx.plgLireSemaine_(ss.getSheetByName(n)).atelier.map(g => g.nom)), [['Jean X.', 'Paul M.', 'Thomas R.'], ['Jean X.', 'Paul M.', 'Thomas R.']]);
  const ligne = () => salaries(p).filter(l => l[0] === 'Jean X.')[0];
  egal([ligne()[1], ligne()[6], !!ligne()[4]], ['Atelier', '2026-S47 à 2026-S48', true]);
  // une série placée à son nom en S48, puis « 0 » : S47 (en cours) vide → retirée ; S48 occupée → laissée, le renfort s'arrête à S48
  egal(p.frappe('B0012', '2026-11-24', 'j'), []);
  const f = ctx.plgRenfort_(ss, ctx.plgRenfortQui_(ss, 'jean'), '0');
  assert.ok(/s’arrête à la fin de la semaine 2026-S48/.test(f.message), f.message);
  egal([ligne()[6], ctx.plgLireSemaine_(ss.getSheetByName('2026-S48')).atelier.map(g => g.nom), p.caseDe('B0012', '2026-11-24')], ['2026-S47 à 2026-S48', ['Jean X.', 'Paul M.', 'Thomas R.'], 'J'], 'rien n’est effacé');
  // la série retirée, « 0 » encore : le renfort est terminé, ses lignes vides sont retirées, la marque est effacée
  egal(p.frappe('B0012', '2026-11-24', ''), []);
  const f2 = ctx.plgRenfort_(ss, ctx.plgRenfortQui_(ss, 'jean'), '0');
  assert.ok(/Le renfort de Jean X\. est terminé\./.test(f2.message), f2.message);
  egal([ligne()[6], ['2026-S47', '2026-S48'].map(n => ctx.plgLireSemaine_(ss.getSheetByName(n)).atelier.map(g => g.nom))], ['', [['Paul M.', 'Thomas R.'], ['Paul M.', 'Thomas R.']]]);
  assert.ok(!p.pa().lignes.some(x => x[1] === 'Jean X.'), 'il n’a plus de ligne de charge');
  egal(ligne().slice(0, 2), ['Jean X.', 'Atelier'], 'sa ligne de SALARIÉS reste (l’historique), avec son initiale et sa couleur');
  // « Ajouter un gars » (atelier) : il y est pour de bon, une marque de renfort est effacée
  ctx.plgRenfort_(ss, ctx.plgRenfortQui_(ss, 'jean'), '48');
  egal(ligne()[6], '2026-S48 à 2026-S48');
  ss.setActiveSheet(ss.getSheetByName('2026-S47'));
  ctx.plgAjouter_(ss, 'Jean X.', 'atelier');
  egal([ligne()[6], ctx.plgLireSemaine_(ss.getSheetByName('2026-S47')).atelier.map(g => g.nom)], ['', ['Jean X.', 'Paul M.', 'Thomas R.']]);
  // une semaine dont le renfort est fini, où il est encore à l'atelier : « Vérifier l'atelier » le dit
  p.ss.getSheetByName('SALARIÉS').getRange(salaries(p).findIndex(l => l[0] === 'Jean X.') + 1, 7).setValue('2026-S46 à 2026-S47');
  assert.ok(/Renfort : Jean X\. est encore à l’atelier dans la semaine 2026-S48 alors que son renfort s’arrête à 2026-S47/.test(ctx.plgVerifierAtelier_(ss).message));
  egal(p.erreurs(), []);
});
test('relecture du 11/12 — un renfort raccourci défait la semaine qui n’y est plus ; « 0 » défait tout ; un gars de l’atelier (sans marque) n’est jamais pris pour un renfort', () => {
  const p = installe(), ss = p.ss, ctx = p.ctx;
  const noms = n => { const s = ctx.plgLireSemaine_(ss.getSheetByName(n)); return [s.pose.map(g => g.nom), s.atelier.map(g => g.nom)]; };
  const vider = nom => { const sh = ss.getSheetByName(nom), s = ctx.plgLireSemaine_(sh); s.pose[0].jours = ['', '', '', '', '']; ctx.plgEcrireSemaine_(ss, sh, s, ctx.plgListes_(ss)); };
  vider('2026-S47'); vider('2026-S48');
  ctx.plgRenfort_(ss, ctx.plgRenfortQui_(ss, 'Kévin L.'), '47 à 48');
  egal([noms('2026-S47'), noms('2026-S48')], [[[], ['Kévin L.', 'Paul M.', 'Thomas R.']], [[], ['Kévin L.', 'Paul M.', 'Thomas R.']]]);
  // corrigé en « 48 » : la semaine 47 (qui n'est plus dans le renfort) lui rend sa ligne de pose et son véhicule
  const r = ctx.plgRenfort_(ss, ctx.plgRenfortQui_(ss, 'Kévin L.'), '48');
  assert.ok(/2026-S47 : Kévin L\. revient à la pose/.test(r.message), r.message);
  egal([noms('2026-S47'), noms('2026-S48'), ctx.plgLireSemaine_(ss.getSheetByName('2026-S47')).pose[0].vehicule], [[['Kévin L.'], ['Paul M.', 'Thomas R.']], [[], ['Kévin L.', 'Paul M.', 'Thomas R.']], 'Plateau 1']);
  assert.ok(p.charge('Kévin L.', '2026-11-16') === '' && p.charge('Kévin L.', '2026-11-23') !== '', 'il ne compte plus dans la charge de la semaine 47');
  // « 0 » : tout est défait, la marque est effacée
  const f = ctx.plgRenfort_(ss, ctx.plgRenfortQui_(ss, 'Kévin L.'), '0');
  assert.ok(/Le renfort de Kévin L\. est terminé/.test(f.message), f.message);
  egal([noms('2026-S47'), noms('2026-S48'), salaries(p).filter(l => l[0] === 'Kévin L.')[0][6]], [[['Kévin L.'], ['Paul M.', 'Thomas R.']], [['Kévin L.'], ['Paul M.', 'Thomas R.']], '']);
  // un gars de l'atelier désigné par erreur (« pau ») : refusé, rien n'est écrit, il reste à l'atelier
  const perm = ctx.plgRenfortQui_(ss, 'pau');
  assert.ok(/Paul M\. est déjà à l’atelier dans le planning, sans renfort noté/.test(perm.erreur || ''), j(perm));
  const rp = ctx.plgRenfort_(ss, perm, '50 à 51');
  assert.ok(!rp.ok && /Pas fait/.test(rp.message), rp.message);
  egal([(salaries(p).filter(l => l[0] === 'Paul M.')[0] || [])[6] || '', noms('2026-S48')[1]], ['', ['Paul M.', 'Thomas R.']]);
  egal(p.erreurs(), []);
});
test('relecture du 11/12 — un ancien intérimaire passé à la pose y revient après un nouveau renfort ; un gars retiré à la main pendant son renfort : c’est dit ; la pose pleine : il est laissé à l’atelier', () => {
  const p = installe(), ss = p.ss, ctx = p.ctx, r = R();
  // Jean X. : intérimaire en renfort la semaine 47 (marque sans « puis pose »), puis ajouté à la POSE de la semaine 48
  ctx.plgRenfort_(ss, ctx.plgRenfortQui_(ss, 'Jean X.'), '47');
  egal(salaries(p).filter(l => l[0] === 'Jean X.')[0][6], '2026-S47 à 2026-S47');
  ss.setActiveSheet(ss.getSheetByName('2026-S48'));
  assert.ok(ctx.plgAjouter_(ss, 'Jean X.', 'pose').ok);
  const qui = ctx.plgRenfortQui_(ss, 'Jean X.');
  egal(qui.pose, true, 'il a une ligne de pose : il y reviendra, quoi que dise sa vieille marque');
  const r1 = ctx.plgRenfort_(ss, qui, '47');
  assert.ok(/puis il revient à la pose/.test(r1.message), r1.message);
  egal(salaries(p).filter(l => l[0] === 'Jean X.')[0][6], '2026-S47 à 2026-S47, puis pose');
  // retiré à la main alors que son renfort court encore : le message le dit
  ss.setActiveSheet(ss.getSheetByName('2026-S47'));
  const ret = ctx.plgRetirer_(ss, 'Jean X.', false);
  assert.ok(ret.ok && /Son renfort à l’atelier est toujours noté \(2026-S47 à 2026-S47, puis pose\)/.test(ret.message), ret.message);
  assert.ok(!/renfort/.test(ctx.plgRetirer_(ss, 'Thomas R.', true).message), 'un gars sans renfort : rien de plus dans le message');
  // la règle : la pose est pleine à la fin du renfort → il est laissé à l'atelier, et c'est dit ; une marque en minuscules se lit comme les autres
  const pleine = { lundi: '2026-12-07', pose: [], atelier: [{ nom: 'Kévin L.', jours: ['', '', '', '', ''] }] };
  for (let i = 0; i < r.lire('PL_MAX_POSE'); i++) pleine.pose.push({ nom: 'Poseur ' + i, vehicule: '', jours: ['', '', '', '', ''], vehiculesJour: ['', '', '', '', ''] });
  const x = r.plAppliquerRenforts_(pleine, [{ nom: 'Kévin L.', de: '2026-S48', a: '2026-S49', pose: true, vehicule: 'Plateau 1' }], false);
  egal([x.semaine.atelier.map(g => g.nom), x.faits, /la pose a déjà \d+ gars ; Kévin L\. est laissé à l’atelier/.test(x.remarques[0] || '')], [['Kévin L.'], [], true]);
  egal(r.plRenfortLire_('2026-s53 à 2027-s01, puis pose'), { de: '2026-S53', a: '2027-S01', pose: true });
  // « Créer la semaine suivante » dit ce que le renfort n'a pas pu faire (atelier plein)
  egal(p.erreurs(), []);
});
test('relecture du 11/12 — l’initiale et la couleur d’un gars reparti (noté dans SALARIÉS, plus affiché) ne sont pas données à un nouveau ; une précision plus longue que la grille ne se retape pas ici', () => {
  const r = R(), court = l => l.map(g => [g.nom, g.code, g.numero]);
  const fiche = { 'alain z.': { code: 'A', numero: '1' } };
  const g = r.paGarsFixes_(['Albert B.', 'Paul M.'], fiche);
  egal(court(g), [['Albert B.', 'Al', 2], ['Paul M.', 'P', 3]], '« A » et la couleur 1 restent à Alain');
  // Alain revient : rien ne change pour Albert (ses valeurs ont été écrites dans la fiche entre-temps)
  const fiche2 = Object.assign({ 'albert b.': { code: 'Al', numero: '2' }, 'paul m.': { code: 'P', numero: '3' } }, fiche);
  egal(court(r.paGarsFixes_(['Alain Z.', 'Albert B.', 'Paul M.'], fiche2)), [['Alain Z.', 'A', 1], ['Albert B.', 'Al', 2], ['Paul M.', 'P', 3]]);
  // les 8 couleurs gardées par des gars repartis : un nouveau reçoit quand même une couleur (la première libre à l'écran)
  const pleine = {}; for (let i = 1; i <= 8; i++) pleine['parti ' + i] = { code: 'X' + i, numero: String(i) };
  egal(r.paGarsFixes_(['Paul M.'], pleine)[0].numero, 1);
  // la précision : 100 caractères dans SÉRIES, la grille en montre 80 → retaper est refusé (la fin serait perdue) ; vider reste permis
  const p = installe(), sh = p.ss.getSheetByName(PA), longue = 'Bât. A, 1er étage, '.repeat(6).slice(0, 100);
  const taper = (numero, v) => { p.g.journal.length = 0; const x = sh.getRange(p.ligne(numero), 3); x.setValue(v); p.ctx.onEdit({ range: x, source: p.ss, value: v === '' ? undefined : String(v) }); return p.toasts(); };
  p.ss.getSheetByName('SÉRIES').getRange(p.series.lignes.findIndex(x => x[0] === 'B0012') + 1, 26).setValue(longue);
  assert.ok(/sa précision est plus longue que ce que la grille montre/.test(taper('B0012', 'Huisseries — Bât. A URGENT').join(' ')));
  egal(p.serie('B0012')[25], longue, 'rien n’est perdu');
  egal(taper('B0012', ''), []);
  egal(p.serie('B0012')[25], '');
  egal(p.erreurs(), []);
});
test('planning 1.10 — la largeur d’un jour suit son contenu : « +Pa+T » élargit la colonne de ce jour seulement (juste ce qu’il faut) ; la case vidée, elle revient à 26 ; une frappe ordinaire ne règle aucune largeur', () => {
  const r = R(), J = r.lire('PA_LARGEUR_JOUR');
  const grille = [[], [], [], ['', '', '', '', '', '', '', '', '', '', '', 'B', '+B+T', '+Ba+Be', '', '+Ba+Be+Th']];
  grille.unshift(['', '', '', '', '', '', '', '', '', '', '', 'Lundi très long', '', '', '', '']);      // une ligne du haut : jamais comptée
  egal(r.paJoursLarges_(grille, 5), [[14, 48], [16, 69]], '4 caractères ou moins : rien ; au-delà : 6 + 7 par caractère');
  egal([r.paLargesTexte_([[14, 48], [16, 69]]), r.paLargesLire_('14:48,16:69'), r.paLargesLire_(''), r.paLargesTexte_([])], ['14:48,16:69', { 14: 48, 16: 69 }, {}, '']);
  egal(r.paJoursLarges_([['', '', '', '', '', '', '', '', '', '', '', 'x'.repeat(40)]], 1), [[12, 100]], 'jamais plus de 100');
  // dans la grille : Paul M. reçoit l'initiale « Pa » (SALARIÉS, colonne E), puis « pa+t » est tapé un mardi
  const p = installe(), ss = p.ss;
  p.ctx.plgVerifierAtelier_(ss);
  const sal = ss.getSheetByName('SALARIÉS'), lp = salaries(p).findIndex(l => l[0] === 'Paul M.') + 1;
  sal.getRange(lp, 5).setValue('Pa');
  p.ctx.plgVerifierAtelier_(ss);
  const sh = ss.getSheetByName(PA), c = p.col('2026-11-24'), largeur = k => sh.getColumnWidth(k);
  let reglages = 0; const regler = sh.setColumnWidth; sh.setColumnWidth = (a, b) => { reglages++; return regler(a, b); };
  egal([largeur(c), largeur(c + 1)], [J, J]);
  // une frappe ordinaire (une seule initiale) : aucune largeur n'est réglée
  egal(p.frappe('B0012', '2026-11-25', 't'), []);
  egal(reglages, 0, 'aucun réglage de largeur pour une frappe ordinaire');
  egal([largeur(c), largeur(c + 1)], [J, J]);
  egal(p.frappe('B0012', '2026-11-24', 'pa+t'), []);
  egal([p.caseDe('B0012', '2026-11-24'), largeur(c), largeur(c - 1), largeur(c + 1), reglages], ['+Pa+T', 41, J, J, 1], 'cette colonne seulement, en un seul réglage');
  assert.ok(/ L\d+:41$/.test(String(p.pa().lignes[1][2])), String(p.pa().lignes[1][2]));
  // « Vérifier l'atelier » ne change rien ; la case vidée : la colonne revient à 26, et la grille ne retient plus rien
  // « Vérifier l'atelier » remet une largeur changée à la main
  sh.setColumnWidth(c, 26); reglages = 0;
  p.ctx.plgVerifierAtelier_(ss);
  egal([largeur(c), reglages], [41, 1]);
  egal(p.frappe('B0012', '2026-11-24', ''), []);
  egal([largeur(c), / L/.test(String(p.pa().lignes[1][2])), reglages], [J, false, 2], 'un seul réglage de plus : le retour à 26');
  egal(p.erreurs(), []);
});
test('l’affiche A3 et les semaines : 6 puis 8 lignes d’atelier tiennent toujours sur la feuille (le texte baisse à chaque gars ajouté, jamais sous 7 points)', () => {
  const r = R();
  const faire = (np, na) => { const s = { lundi: '2026-11-23', pose: [], atelier: [] };
    for (let i = 0; i < np; i++) s.pose.push({ nom: 'Poseur ' + i, vehicule: 'Plateau 1', jours: ['901 LES TILLEULS', '901 LES TILLEULS', '903 LES LILAS', '903 LES LILAS', 'Congés'], vehiculesJour: ['', '', '', '', ''] });
    for (let i = 0; i < na; i++) s.atelier.push({ nom: 'Atelier ' + i, jours: ['Huisseries\n901 LES TILLEULS', 'Placards', '', '', ''] });
    return r.plMesuresAffiche_(r.plAffiche_(s, r.plIndex_ ? r.plIndex_([], [], []) : {})); };
  const t = [3, 6, 8].map(n => faire(10, n).taille), haut = [3, 6, 8].map(n => faire(10, n).hauteursMm.reduce((a, b) => a + b, 0));
  assert.ok(t[0] > t[1] && t[1] > t[2] && t[2] >= 9, j(t));
  assert.ok(haut.every(h => h <= 297), 'la hauteur totale tient sur une A3 en paysage (297 mm) : ' + j(haut));
  assert.ok(faire(20, 8).taille >= 7, 'même avec 20 poseurs et 8 gars d’atelier');
  console.log('      (taille du texte de l’affiche avec 10 poseurs : ' + [3, 6, 8].map((n, i) => n + ' gars d’atelier = ' + t[i] + ' pt').join(', ') + ' ; 20 poseurs et 8 gars = ' + faire(20, 8).taille + ' pt)');
});

console.log('\nPlanning 1.11 — les titres de tâche dans les semaines');
const TYPES111 = [{ type: 'Huisseries', abrev: 'Huiss.', titre: '' }, { type: 'Plinthes', abrev: '', titre: '' }, { type: 'Gaines techniques', abrev: 'Gaines', titre: '' },
  { type: 'Vantaux GT', abrev: '', titre: '' }, { type: 'Mobilier', abrev: 'Mob.', titre: 'Agencement' }];
test('(1.11) le titre d’une série suit son TYPE : Huisseries, Gaines techniques et Vantaux GT gardent leur nom, tous les autres → « Préparation » ; réglable par type (colonne J)', () => {
  const r = R();
  egal(['Huisseries', 'gaines techniques', 'Vantaux GT', 'Plinthes', 'Divers atelier', 'Mobilier', 'Type inconnu', ''].map(t => r.srTitre_(t, TYPES111)),
    ['Huisseries', 'Gaines techniques', 'Vantaux GT', 'Préparation', 'Préparation', 'Agencement', 'Préparation', 'Préparation']);
  egal(r.srTitres_(TYPES111), ['Huisseries', 'Préparation', 'Gaines techniques', 'Vantaux GT', 'Agencement']);
  // l'ordre d'affichage : le nombre de la colonne F, sinon la place dans la liste (après ceux qui ont un nombre) ; inconnu : en bas
  const types = r.srTypes_([['Huisseries', '', '', ''], ['Plinthes', '', '1', ''], ['Mobilier', '', 'H', ''], ['Divers', '', '2,5', '']]);
  egal(types.map(t => t.ordre), [null, 1, null, 2.5]);
  egal(['Plinthes', 'Divers', 'Huisseries', 'Mobilier', 'Autre'].map(t => r.srRangType_(t, types)), [1, 2.5, 10000, 10002, 20000]);
});
test('(1.11) plusieurs séries du même titre dans une case : UN seul titre, les séries dessous ; un autre titre : son propre bloc, au-dessus', () => {
  const r = R(), a = (avant, tache) => r.paAjouter_(avant, tache, 'B0012 Huiss. 901', 'B0012', REG);
  egal(a('Huisseries\nB0203 Huiss. 903', 'Huisseries'), 'Huisseries\nB0203 Huiss. 903\nB0012 Huiss. 901');
  egal(a('Préparation\nB0203 Plinthes 903', 'Huisseries'), 'Huisseries\nB0012 Huiss. 901\nPréparation\nB0203 Plinthes 903');
  egal(a('Huisseries\nB0203 Huiss. 903\nRangement', 'Huisseries'), 'Huisseries\nB0203 Huiss. 903\nB0012 Huiss. 901\nRangement', 'la série se range sous les séries du titre, avant le reste');
  // un titre suivi d'un chantier (tapé à la main), sans série : ce n'est pas le bloc des séries
  egal(a('Huisseries\n901 LES TILLEULS', 'Huisseries'), 'Huisseries\nB0012 Huiss. 901\nHuisseries\n901 LES TILLEULS');
});
test('(1.11) retirer une série : son titre part avec elle s’il est un titre du programme (même si son type a changé depuis) ; jamais un autre texte', () => {
  const r = R(), titres = ['Huisseries', 'Préparation'];
  egal(r.paRetirer_('Préparation\nB0012 Huiss. 901', 'Huisseries', 'B0012', REG, titres), '', 'le type a changé : « Préparation » était son titre');
  egal(r.paRetirer_('SAV Dupont\nB0012 Huiss. 901', 'Huisseries', 'B0012', REG, titres), 'SAV Dupont');
  egal(r.paRetirer_('Huisseries\nB0203 Huiss. 903\nB0012 Huiss. 901', 'Huisseries', 'B0012', REG, titres), 'Huisseries\nB0203 Huiss. 903');
  egal(r.paRetirer_('Huisseries\nB0012 Huiss. 901\nB0203 Huiss. 903', 'Huisseries', 'B0012', REG, titres), 'Huisseries\nB0203 Huiss. 903', 'le titre sert encore à l’autre série');
});
test('(1.11) regrouper : deux blocs du même titre deviennent un seul, sans perdre une ligne ; rien d’autre ne bouge', () => {
  const r = R(), g = v => r.paRegrouper_(v, REG, ['Huisseries', 'Préparation']);
  egal(g('Huisseries\nB0012 Huiss. 901\nHuisseries\nB0203 Huiss. 903'), 'Huisseries\nB0012 Huiss. 901\nB0203 Huiss. 903');
  egal(g('Huisseries\nB0012 Huiss. 901\nRangement\nHuisseries\nB0203 Huiss. 903'), 'Huisseries\nB0012 Huiss. 901\nB0203 Huiss. 903\nRangement');
  egal(g('Huisseries\nB0012 Huiss. 901\nPréparation\nB0203 Plinthes 903'), 'Huisseries\nB0012 Huiss. 901\nPréparation\nB0203 Plinthes 903', 'deux titres différents : rien');
  egal(g('Huisseries\n901 LES TILLEULS\nHuisseries\nB0203 Huiss. 903'), 'Huisseries\n901 LES TILLEULS\nHuisseries\nB0203 Huiss. 903', 'un titre suivi d’un chantier : pas touché');
  egal(g('SAV Dupont\nB0012 Huiss. 901\nSAV Dupont\nB0203 Huiss. 903'), 'SAV Dupont\nB0012 Huiss. 901\nSAV Dupont\nB0203 Huiss. 903', 'un titre tapé à la main : pas touché');
  egal(g(''), '');
});
test('(1.11) les titres restés seuls : un titre du programme sans rien dessous ; un titre suivi d’un texte ou d’un chantier n’en est pas un', () => {
  const r = R(), s = v => r.paTitresSeuls_(v, REG, ['Huisseries', 'Préparation']);
  egal(s('Huisseries'), { texte: '', retires: ['Huisseries'] });
  egal(s('Huisseries\nHuisseries\nB0012 Huiss. 901'), { texte: 'Huisseries\nB0012 Huiss. 901', retires: ['Huisseries'] });
  egal(s('B0012 Huiss. 901\nPréparation'), { texte: 'B0012 Huiss. 901', retires: ['Préparation'] });
  egal(s('Préparation\nSAV Dupont'), { texte: 'Préparation\nSAV Dupont', retires: [] });
  egal(s('Huisseries\n901 LES TILLEULS'), { texte: 'Huisseries\n901 LES TILLEULS', retires: [] });
  egal(s('Placards'), { texte: 'Placards', retires: [] }, 'un mot qui n’est pas un titre du programme');
});
test('(1.11) dans le Sheet : deux séries de même type le même jour chez un gars → un seul « Huisseries » ; un autre type → « Préparation » ; en retirant, le titre part avec la dernière', () => {
  const p = installe();
  p.series.lignes.push(['B0013', 'LES LILAS', 'Huisseries', '2026-S49', 'à planifier', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-0013-aaaa', '']);
  p.calculer({ force: true });
  p.frappe('B0012', '2026-11-24', 'p'); p.frappe('B0013', '2026-11-24', 'p'); p.frappe('B0103', '2026-11-24', 'p');
  egal(p.cases('2026-S48', 'Paul M.')[1], 'Préparation\nB0103 Étag. 903\nHuisseries\nB0012 Huiss. 901\nB0013 Huiss. 903');
  p.frappe('B0012', '2026-11-24', '');
  egal(p.cases('2026-S48', 'Paul M.')[1], 'Préparation\nB0103 Étag. 903\nHuisseries\nB0013 Huiss. 903');
  p.frappe('B0013', '2026-11-24', '');
  egal(p.cases('2026-S48', 'Paul M.')[1], 'Préparation\nB0103 Étag. 903');
});
test('(1.11) « Vérifier l’atelier » : RÉGLAGES ATELIER reçoit « Ordre » (F) et « Titre » (J) une seule fois, les titres entrent dans la liste des tâches ; les blocs en double sont regroupés ; les titres seuls sont LISTÉS, retirés seulement sur le « Oui »', () => {
  const p = installe();
  const re = p.g.onglet('PLANNING', 'RÉGLAGES ATELIER'), sem = p.ss.getSheetByName('2026-S48'), l = p.ligneDe('2026-S48', 'Paul M.');
  re.lignes[5][5] = 'H';                                   // un ancien préfixe resté en colonne F
  sem.getRange(l, 4).setValue('Huisseries');                                                  // mardi 24 : un titre seul
  sem.getRange(l, 5).setValue('Huisseries\nB0012 Huiss. 901\nHuisseries\nB0050 Huiss. 903');  // mercredi 25 : deux blocs
  sem.getRange(l, 6).setValue('Placards');                                                     // jeudi 26 : une tâche tapée, pas un titre du programme
  p.g.ui.reponses = ['OK', 'NO'];
  const r1 = p.ctx.menuVerifierAtelier();
  egal([re.lignes[4][5], re.lignes[4][9], re.lignes[5][5], re.lignes[5][9]], ['Ordre dans la prévision (1, 2, 3…)', 'Titre écrit dans la semaine', '', 'Huisseries']);
  const titres = re.lignes.slice(5).map(x => x[9]).filter(Boolean);
  assert.ok(titres.indexOf('Préparation') > -1 && titres.indexOf('Gaines techniques') > -1, j(titres));
  const taches = p.g.onglet('PLANNING', 'LISTES').lignes.slice(1).map(x => x[10]).filter(Boolean);
  assert.ok(['Huisseries', 'Placards', 'Préparation', 'Gaines techniques', 'Vantaux GT'].every(t => taches.indexOf(t) > -1), j(taches));
  egal(p.cases('2026-S48', 'Paul M.').slice(1, 4), ['Huisseries', 'Huisseries\nB0012 Huiss. 901\nB0050 Huiss. 903', 'Placards'], 'regroupé ; « Non » : le titre seul reste');
  egal(r1.titresSeuls.map(x => [x.nom, x.jour, x.titre]), [['Paul M.', '2026-11-24', 'Huisseries']]);
  assert.ok(/regroupées sous un seul/.test(r1.message), r1.message);
  // relancé : rien n'est reposé ; « Oui » : le titre seul est retiré, « Placards » reste
  re.lignes[6][9] = 'Mon titre';
  p.g.ui.reponses = ['OK', 'YES', 'OK'];
  const r2 = p.ctx.menuVerifierAtelier();
  egal([re.lignes[6][9], r2.titresRetires, p.cases('2026-S48', 'Paul M.').slice(1, 4)], ['Mon titre', 1, ['', 'Huisseries\nB0012 Huiss. 901\nB0050 Huiss. 903', 'Placards']]);
  assert.ok(!/Ordre dans la prévision/.test(r2.message), 'la colonne n’est posée qu’une fois');
});

console.log('\n' + reussis + ' test(s) réussi(s)' + (process.exitCode ? ' — DES TESTS ONT ÉCHOUÉ' : ''));

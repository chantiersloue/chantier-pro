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
const COMMUNS = ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'PrevisionAtelier.gs', 'Calendrier.gs'];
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
  const col = iso => r.lire('PA_G').colJour1 + Math.round((Date.parse(iso) - Date.parse('2026-11-16')) / 86400000 / 7 | 0) * 5 + (new Date(iso).getUTCDay() + 6) % 7;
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
test('la grille : les titres, une ligne par série triée par type puis par délai, la couleur du gars, le rouge après le délai, les alertes, la charge', () => {
  const r = R(), G = r.lire('PA_G'), J1 = G.colJour1 - 1;
  const g = r.paGrille_({ aujourdhui: '2026-11-19', nbSemaines: 4, gars: [{ nom: 'Paul M.', code: 'P', couleur: '#BDD7EE' }], ferie: () => '', ecarts: ['B0012 Paul M. : pas encore versé'],
    series: [{ numero: 'B0203', chantier: 'LES LILAS', type: 'Étagères', delai: '2026-S49', cdt: 'Franck', qte: 12, heures: null, jours: null, reste: null },
      { numero: 'B0012', chantier: 'LES TILLEULS', type: 'Huisseries', delai: '2026-S48', qte: 8, heures: 21, jours: 3, reste: 1, materiel: true, nonVerse: true }],
    placements: { B0012: [{ jour: '2026-11-24', nom: 'Paul M.' }, { jour: '2026-12-01', nom: 'Paul M.' }, { jour: '2026-12-01', nom: 'Inconnu' }] },
    charge: { '2026-11-23': { gars: [{ nom: 'Paul M.', heures: 7, jours: 6, dispo: 5, reste: -1 }], total: { heures: 7, jours: 6, dispo: 5, reste: -1 } } } });
  // (planning 1.11) sans la liste des types, tous les types ont le même rang : par nom de type (Étagères avant Huisseries), puis par délai
  egal([g.valeurs.length, g.nbCol, g.lig1, g.numeros, g.ligBrouillon], [12, 12 + 5 * 4, 9, ['', 'B0203', '', 'B0012'], 0]);
  // (planning 1.22) une ligne de titre avant chaque type ; elles sont mises de côté, la suite ne regarde que les séries
  egal([g.titres, g.valeurs[8][1], g.valeurs[10][1]], [[9, 11], 'ÉTAGÈRES', 'HUISSERIES']);
  ['valeurs', 'fonds', 'couleurs', 'gras', 'notes'].forEach(k => { g[k] = g[k].filter((x, i) => g.titres.indexOf(i + 1) < 0); });
  egal(g.valeurs[1][1], '2026-11-16');
  assert.ok(/1 écart\(s\) : B0012 Paul M\./.test(g.valeurs[0][J1]), g.valeurs[0][J1]);
  egal(g.valeurs[1][J1], 'S47 · 16/11');
  egal([G.nbGauche, G.colJour1, G.colAlerte, r.lire('PA_MODIFIABLES')], [12, 13, undefined, [1, 4, 5, 6, 9, 12]]);      // (planning 1.18) « Cdt ✎ » aussi      // (planning 1.12) plus de colonne « Alerte »
  egal(r.lire('PA_TITRES'), ['Cdt ✎', 'Chantier', 'Type', 'Désignation ✎', 'Délai ✎', 'Qté ✎', 'N°', 'Gars', 'Heures ✎', 'Jours', 'Reste', 'Faite ✎']);
  egal(g.valeurs[7].slice(0, 12), r.lire('PA_TITRES'));
  egal(g.valeurs[7][12], '', 'rien après les 12 titres');
  egal(g.valeurs[8].slice(0, 12), ['Franck', 'LES LILAS', 'Étagères', '', 'S49', 12, 'B0203', '', '', '', '', '']);
  egal(g.valeurs[9].slice(0, 12), ['', 'LES TILLEULS', 'Huisseries', '', 'S48', 8, 'B0012', 'P, Inc', 21, 3, 1, '']);
  // (planning 1.12) l'alerte : la note de la case « N° », orange ; une ligne par note, vide sans alerte
  egal([g.notes.length, g.notes[8], g.notes[9], g.notes[7], g.fonds[8][G.colNumero - 1], g.fonds[9][G.colNumero - 1], g.fonds[8][G.colGars - 1]],
    [10, '⚠ sans heures', '⚠ après délai · matériel · non versé', '', '#6FA8DC', '#F6A543', r.lire('PA_FOND').programme]);      // (1.17) bleu = sans heures ; orange = en retard l'emporte
  const c = iso => J1 + Math.floor((Date.parse(iso) - Date.parse('2026-11-16')) / 86400000 / 7) * 5 + (new Date(iso).getUTCDay() + 6) % 7;
  egal([g.valeurs[9][c('2026-11-24')], g.fonds[9][c('2026-11-24')], g.couleurs[9][c('2026-11-24')]], ['P', '#BDD7EE', '#000000']);
  egal([g.valeurs[9][c('2026-12-01')], g.couleurs[9][c('2026-12-01')], g.gras[9][c('2026-12-01')]], ['+P+Inc', r.lire('PL_ROUGE'), 'bold'], 'placée après son délai : en rouge');
  egal(g.fonds[9][c('2026-11-25')], r.lire('PA_FOND').delai, 'la semaine du délai est marquée');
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
  g.onglet('PLANNING', 'LISTES').maxColonnes = 26; g.verrouScriptOccupe = false;      // (planning 1.24) deux verrous distincts, comme chez Google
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
  p.col = iso => ctx.lire('PA_G').colJour1 + Math.floor((Date.parse(iso) - Date.parse(String(p.pa().lignes[1][1]))) / 86400000 / 7) * 5 + (new Date(iso).getUTCDay() + 6) % 7;
  p.caseDe = (numero, iso) => String(p.pa().lignes[p.ligne(numero) - 1][p.col(iso) - 1] || '');
  p.fond = (numero, iso) => p.pa().fonds[p.ligne(numero) + ':' + p.col(iso)];
  p.gauche = numero => p.pa().lignes[p.ligne(numero) - 1].slice(0, ctx.lire('PA_G').nbGauche);
  // (planning 1.11) une case de gauche par le NOM de sa colonne dans PA_G : p.de('B0012', 'colAlerte')
  p.G = ctx.lire('PA_G');
  // (planning 1.12) l'alerte d'une ligne est la NOTE de sa case « N° » : p.de('B0012', 'colAlerte') la rend ; p.orange(numero) dit si la case est orange
  p.note = ligne => p.pa().notes[ligne + ':' + p.G.colNumero] || '';
  p.de = (numero, nom) => nom === 'colAlerte' ? p.note(p.ligne(numero)) : p.gauche(numero)[p.G[nom] - 1];
  // (planning 1.17) « orange » = la case a la couleur d'une alerte (orange, rouge clair, violet, bleu ou gris selon la plus grave)
  p.orange = numero => { const f = p.pa().fonds[p.ligne(numero) + ':' + p.G.colNumero]; return f === ctx.lire('PA_FOND').alerte || ctx.lire('PA_ALERTE_COULEURS').some(x => x.couleur === f); };
  p.ligTitres = () => p.pa().lignes.findIndex(x => x[p.G.colNumero - 1] === 'N°') + 1;
  // une frappe dans la grille : la case est écrite (comme le fait Sheets), puis onEdit est appelé avec ce qui a été tapé
  p.ecrire = (numero, iso, texte) => { ss.getSheetByName(PA).getRange(p.ligne(numero), p.col(iso)).setValue(texte); };
  p.editer = (numero, iso, texte) => ctx.onEdit({ range: ss.getSheetByName(PA).getRange(p.ligne(numero), p.col(iso)), source: ss, value: texte === '' ? undefined : texte });
  p.frappe = (numero, iso, texte) => { g.journal.length = 0; p.ecrire(numero, iso, texte); p.editer(numero, iso, texte); return p.toasts(); };
  p.toasts = () => g.journal.filter(x => x[1] === 'toast').map(x => String(x[2]));
  p.mem = () => g.onglet('PLANNING', MEM).lignes.slice(1).filter(x => x && x.slice(0, 4).some(v => v !== '' && v !== undefined)).map(x => x.slice(0, 4).map(v => (v === undefined ? '' : v)));
  p.garder = lignes => { const m = ss.getSheetByName(MEM); m.getRange(2, 1, lignes.length, 4).setValues(lignes); };
  p.calculer = options2 => ctx.srgCalculer_(ss, ctx.plgAujourdhui_(), options2);
  p.charge = (gars, lundi) => { const l = p.pa().lignes.findIndex(x => x[1] === gars); return String(p.pa().lignes[l][p.col(lundi) - 1] || ''); };
  p.temoin = () => String(p.pa().lignes[0][p.G.colJour1 - 1]);
  p.erreurs = () => g.journal.filter(x => x[0] === 'console').map(x => x[2]);
  return p;
}
const BLOC = 'Huisseries\nB0012 Huiss. 901';
const r_fermees = p => p.ctx.paFermeesPlacees_([['B0050', '', '', '', 'faite'], ['B0012', '', '', '', 'Annulée']], { B0050: [{ jour: '2026-11-19', nom: 'Paul M.' }], B0012: [{ jour: '2026-11-18', nom: 'Paul M.' }] }, '2026-11-19');      // faite aujourd'hui, annulée hier : rien

console.log('\nLot 20 — l’onglet dans le Sheet');
test('l’installation crée PRÉVISION ATELIER et PLACEMENTS À VENIR ; la grille : 24 semaines, les séries ouvertes triées par type puis par délai, la ligne « ➕ » en dernier, le conducteur, la charge par gars', () => {
  const p = installe();
  assert.ok(p.g.noms('PLANNING').indexOf(PA) > -1 && p.g.noms('PLANNING').indexOf(MEM) > -1, j(p.g.noms('PLANNING')));
  const l = p.pa().lignes;
  egal([l[1][1], typeof l[1][1]], ['2026-11-16', 'string'], 'le premier lundi reste un texte');
  const J1 = p.G.colJour1 - 1;
  egal([l[1][J1], l[1][J1 + 75], l[1][J1 + 115], l[1].length, l[2].slice(J1, J1 + 5), l[3].slice(J1, J1 + 5)], ['S47 · 16/11', 'S09 · 01/03', 'S17 · 26/04', 12 + 120, ['16', '17', '18', '19', '20'], ['L', 'M', 'M', 'J', 'V']]);
  egal(l.slice(4, 6).map(x => x.slice(0, 2)), [['P', 'Paul M.'], ['T', 'Thomas R.']]);
  egal(l[8].slice(0, 12), p.ctx.lire('PA_TITRES'));
  egal([p.ligne('B0012'), p.ligne('B0103'), p.ligne('B0050')], [11, 13, 0], 'Huisseries avant Étagères (l’ordre de la liste des types) ; une série faite depuis plus de 15 jours n’est pas dans la grille');
  // jeudi 19/11, délai en S48, 3 jours à placer : il ne reste que jeudi et vendredi avant la semaine du délai
  egal(p.gauche('B0012'), ['Franck', 'LES TILLEULS', 'Huisseries', '', 'S48', '', 'B0012', '', 21, 3, 3, '']);
  egal(p.gauche('B0103').slice(2), ['Étagères', '', 'S50', '', 'B0103', '', '', '', '', '']);
  // (planning 1.12) les alertes sont les notes des cases « N° », orange ; les colonnes de chiffres sont plus étroites et écrites en 8
  egal([p.de('B0012', 'colAlerte'), p.de('B0103', 'colAlerte'), p.orange('B0012'), p.orange('B0103')], ['⚠ en retard sur le délai', '⚠ sans heures', true, true]);
  { const f = p.pa(), larg = []; for (let c = 1; c <= 12; c++) larg.push(f.largeurs[c]);
    egal([larg, larg.reduce((s, x) => s + x, 0), [1, 2, 5, 6, 7, 8, 12].map(c => f.tailles['11:' + c]), f.tailles['11:13']], [p.ctx.lire('PA_LARGEURS'), 762, [8, 9, 9, 8, 9, 8, 8], 9]); }
  egal([l.length, l[13][0], p.note(14)], [14, '➕', p.ctx.lire('PA_BROUILLON_AIDE')], '(planning 1.11) la ligne « ➕ » est la dernière');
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
  egal([p.caseDe('B0012', '2026-11-24'), p.fond('B0012', '2026-11-24'), p.de('B0012', 'colGars'), p.de('B0012', 'colReste')], ['P', '#BDD7EE', 'P', 2], 'la minuscule tapée est remise en majuscule, avec la couleur de Paul');
  egal(p.charge('Paul M.', '2026-11-23'), '1/5');
  egal(p.mem(), [], 'rien n’est gardé à part : la semaine existe');
  // deux gars le même jour, puis un seul
  egal(p.frappe('B0012', '2026-11-24', 'p+t'), []);
  egal([p.caseDe('B0012', '2026-11-24'), p.cases('2026-S48', 'Thomas R.')[1]], ['+P+T', BLOC]);
  egal(p.frappe('B0012', '2026-11-24', 't'), []);
  egal([p.caseDe('B0012', '2026-11-24'), p.cases('2026-S48', 'Paul M.')[1], p.cases('2026-S48', 'Thomas R.')[1]], ['T', '', BLOC]);
  // effacer : la série est retirée de la case, elle redevient « à planifier »
  egal(p.frappe('B0012', '2026-11-24', ''), []);
  egal([p.cases('2026-S48', 'Thomas R.')[1], p.serie('B0012')[4], p.caseDe('B0012', '2026-11-24'), p.de('B0012', 'colReste')], ['', 'à planifier', '', 3]);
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
  egal([p.caseDe('B0012', '2026-11-26'), p.fond('B0012', '2026-11-26'), p.de('B0012', 'colGars')], ['T', '#C6E0B4', 'T']);
  p.taper('2026-S48', 'Thomas R.', 3, '');
  p.taper('2026-S48', 'Paul M.', 4, 'b12');
  egal([p.caseDe('B0012', '2026-11-26'), p.caseDe('B0012', '2026-11-27'), p.de('B0012', 'colGars')], ['', 'P', 'P']);
  egal(p.erreurs(), []);
});
test('une semaine PAS ENCORE CRÉÉE : le placement est gardé dans PLACEMENTS À VENIR, compté partout (état, jours placés, charge), sans toucher aucune semaine', () => {
  const p = installe();
  egal(p.frappe('B0012', '2026-12-01', 't'), []);
  egal(p.mem(), [['B0012', '2026-12-01', 'Thomas R.', '']]);
  egal([p.serie('B0012')[4], p.serie('B0012')[17], p.serie('B0012')[23], p.serie('B0012')[24]], ['planifiée', '|2026-S49|', 1, 2]);
  egal([p.caseDe('B0012', '2026-12-01'), p.charge('Thomas R.', '2026-11-30'), p.charge('Paul M.', '2026-11-30')], ['T', '1/5', '0/5']);
  assert.ok(/après délai/.test(p.de('B0012', 'colAlerte')), 'placée en S49 pour un délai en S48 : ' + p.de('B0012', 'colAlerte'));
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
  assert.ok(/non versé/.test(p.de('B0012', 'colAlerte')), p.de('B0012', 'colAlerte'));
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
  assert.ok(/Paul M\. est en congés ce jour-là/.test(p.frappe('B0012', '2026-11-23', 'p')[0]));      // (planning 1.19 : l'absence est nommée)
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
  assert.ok(/Paul M\. est en congés ce jour-là/.test(p.frappe('B0012', '2026-12-08', 'p')[0]), j(p.toasts()));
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
  p.ctx.onEdit({ range: p.ss.getSheetByName(PA).getRange(13, p.col('2026-11-24')), source: p.ss, value: 'p' });
  egal(p.toasts(), [], 'rien à retaper');
  egal([p.ligne('B0104'), p.ligne('B0103')], [12, 14], 'la grille a glissé d’une ligne sous la frappe');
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
  // (planning 1.22) le bloc passe par-dessus la ligne de titre « ÉTAGÈRES » : ce qui y tombe n'est pris nulle part, et le titre reste
  sh.getRange(l, c, 3, 3).setValues([['p', 'p', 't'], ['p', 'p', 'p'], ['', 't', '']]);
  p.g.journal.length = 0;
  p.ctx.onEdit({ range: sh.getRange(l, c, 3, 3), source: p.ss });
  egal(p.pa().lignes[l].slice(0, 13 + 20).filter(v => v !== ''), ['ÉTAGÈRES', '▾']);
  egal([p.cases('2026-S48', 'Paul M.').slice(1, 4), p.cases('2026-S48', 'Thomas R.').slice(1, 4)], [[BLOC, BLOC, ''], ['', 'Préparation\nB0103 Étag. 903', BLOC]]);
  egal(p.toasts(), []);
  const avant = j(p.sem('2026-S48').lignes);
  p.ctx.onEdit({ range: sh.getRange(l, p.G.colJour1, 30, 20), source: p.ss });
  assert.ok(/Trop de cases à la fois/.test(p.toasts()[0]));
  egal(j(p.sem('2026-S48').lignes), avant);
});
test('une série ANNULÉE quitte la grille tout de suite, et ses placements gardés sont retirés (une série faite, elle, reste 15 jours : voir plus bas)', () => {
  const p = installe();
  p.frappe('B0103', '2026-12-08', 'p');
  egal(p.mem().length, 1);
  const sh = p.ss.getSheetByName('SÉRIES'), l = p.series.lignes.findIndex(x => x[0] === 'B0103') + 1;
  sh.getRange(l, 5).setValue('annulée'); p.ctx.onEdit({ range: sh.getRange(l, 5), source: p.ss });
  // (planning 1.11) la ligne « ➕ » remonte (ligne 12 ; 1.22 : le titre de son type part aussi) ; les lignes libérées dessous sont effacées
  egal([p.ligne('B0103'), p.mem(), p.pa().lignes[11][0], p.pa().lignes.slice(12).every(l => l.every(v => v === '' || v === undefined))], [0, [], '➕', true], 'la ligne libérée est effacée');
  assert.ok(Object.keys(p.pa().fonds).every(k => +k.split(':')[0] <= 12 || !p.pa().fonds[k] || /^#f+$/i.test(p.pa().fonds[k])), 'et ses couleurs aussi');
});
test('une série ANNULÉE (par l’appli, par exemple) encore écrite dans une case à venir : signalée, jamais retirée toute seule', () => {
  const p = installe();
  p.frappe('B0103', '2026-11-25', 'p'); p.frappe('B0103', '2026-11-26', 'p');
  const sh = p.ss.getSheetByName('SÉRIES'), l = p.series.lignes.findIndex(x => x[0] === 'B0103') + 1;
  sh.getRange(l, 5).setValue('annulée'); p.ctx.onEdit({ range: sh.getRange(l, 5), source: p.ss });
  assert.ok(/1 écart\(s\) : B0103 est annulée mais encore écrite dans 2 case\(s\) \(Paul M\. mer\. 25\/11…\) : menu « Vérifier l’atelier » pour les retirer/.test(p.temoin()), p.temoin());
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
  egal(p.de('B0012', 'colAlerte'), '⚠ matériel');
  p.calculer();
  egal(p.de('B0012', 'colAlerte'), '⚠ matériel', 'le dessin suivant dit la même chose');
  p.serie('B0012')[26] = 'S47 reçue';
  p.ctx.pagAlertes_(p.ss);
  egal(p.de('B0012', 'colAlerte'), '');
});
// la version du programme (PL_VERSION), prête à entrer dans une expression régulière : elle change à chaque version du planning
const VERSION = p => p.ctx.lire('PL_VERSION').replace(/\./g, '\\.');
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
  assert.ok(new RegExp('n’a pas encore signé sa version « ' + VERSION(p) + ' » dans le planning .*lance « verifierPublication »').test(r.message), r.message);
  // le programme de publication passe (même Sheet, sans les fichiers du programme du planning) : il signe, et ne verse rien
  const g2 = creerFaux({ classeurs: {}, autonome: true }); g2.classeurs = p.g.classeurs;      // un autre projet Apps Script, le même classeur
  const pub = charger(g2, COMMUNS.concat(['Point.gs', 'Onglets.gs', 'Affiche.gs', 'Boite.gs', 'Publication.gs']));
  p.frappe('B0103', '2026-12-08', 't');
  const nuit = pub.srgCalculer_(p.ss, '2026-11-19', { masquer: true });
  egal([nuit.verses, p.serie('B0103')[4], p.g.onglet('PLANNING', MEM).lignes[0][5]], [0, 'planifiée', p.ctx.lire('PL_VERSION') + ' — 2026-11-19'], 'le placement à venir est compté par le calcul de nuit');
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
  assert.ok(/mer\. 25\/11 : Thomas R\. est en congés/.test(r.message), r.message);
  egal([p.cases('2026-S48', 'Thomas R.').slice(1), p.mem()], [['Préparation\nB0103 Étag. 903', 'Congés', 'Préparation\nB0103 Étag. 903', 'Préparation\nB0103 Étag. 903'], [['B0103', '2026-11-30', 'Thomas R.', '']]]);
});
test('un placement gardé plus loin que les 24 semaines affichées : compté dans les jours placés, pas encore dessiné, et c’est dit', () => {
  const p = installe();
  p.garder([['B0012', '2027-05-18', 'Paul M.', '']]);      // semaine 2027-S20 : la grille s'arrête à 2027-S17
  const r = p.calculer();
  egal([p.serie('B0012')[4], p.serie('B0012')[17], p.serie('B0012')[23], p.de('B0012', 'colGars'), p.temoin()], ['planifiée', '|2027-S20|', 1, 'P', 'Rien à signaler.']);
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
  p.pa().lignes.forEach(l => l.splice(p.G.nbGauche, 0, ''));       // une colonne insérée juste avant les jours : tout est décalé d'un cran
  const sh = p.ss.getSheetByName(PA), col = p.col('2026-11-24') + 1, lig = p.ligne('B0012');
  egal(String(p.pa().lignes[2][col - 1]), '24', 'la colonne décalée porte la date du 24');
  p.g.journal.length = 0;
  sh.getRange(lig, col).setValue('p'); p.ctx.onEdit({ range: sh.getRange(lig, col), source: p.ss, value: 'p' });
  assert.ok(/colonnes de l’onglet avaient bougé/.test(p.toasts()[0]), j(p.toasts()));
  egal([p.cases('2026-S48', 'Paul M.'), p.serie('B0012')[4]], [['', '', '', '', ''], 'à planifier']);
  egal(String(p.pa().lignes[2][p.col('2026-11-24') - 1]), '24', 'la grille est redessinée à sa place');
  // le curseur de « Placer une série » : colonnes décalées, seul le numéro est rendu
  p.pa().lignes.forEach(l => l.splice(p.G.nbGauche, 0, ''));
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
  assert.ok(new RegExp('n’a fait aucun passage de nuit en « ' + VERSION(p) + ' »').test(p.temoin()), p.temoin());
  m.getRange(1, 6).setValue('Planning Loué 1.5 — 2026-11-20'); p.calculer();
  assert.ok(new RegExp('est en « Planning Loué 1\\.5 », pas en « ' + VERSION(p) + ' »').test(p.temoin()), p.temoin());
  // « verifierPublication » (lancée à la main après avoir recollé le programme de publication) signe tout de suite
  const g2 = creerFaux({ classeurs: {}, autonome: true }); g2.classeurs = p.g.classeurs; g2.maintenant = p.g.maintenant;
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
test('(planning 1.11) « Type » a sa colonne ; « Désignation » ne montre que la précision du registre (bâtiment, étage, zone) : deux séries du même chantier se distinguent', () => {
  const p = installe();
  const se = p.ss.getSheetByName('SÉRIES');
  p.series.lignes.push(['B0104', 'LES TILLEULS', 'Huisseries', '2026-S48', 'à planifier', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-0004-aaaa', '']);
  se.getRange(p.series.lignes.findIndex(x => x[0] === 'B0012') + 1, 26).setValue('Distri BAT E RDC');
  se.getRange(p.series.lignes.findIndex(x => x[0] === 'B0104') + 1, 26).setValue('Distri BAT E R+1');
  p.calculer();
  const vu = n => [p.de(n, 'colType'), p.de(n, 'colDesignation')];
  egal([vu('B0012'), vu('B0104'), vu('B0103')], [['Huisseries', 'Distri BAT E RDC'], ['Huisseries', 'Distri BAT E R+1'], ['Étagères', '']], 'sans précision : « Désignation » reste vide');
  egal(p.erreurs(), []);
});
test('une série sans semaine souhaitée : en bas DE SON TYPE (planning 1.11), avec l’alerte « sans délai »', () => {
  const p = installe();
  p.series.lignes.push(['B0001', 'LES TILLEULS', 'Huisseries', '', 'à planifier', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-0005-aaaa', '']);
  p.calculer();
  egal([p.ligne('B0012'), p.ligne('B0001'), p.ligne('B0103')], [11, 12, 14], 'après celles de son type qui ont un délai, même avec un plus petit numéro ; avant le type suivant');
  egal([p.de('B0001', 'colDelai'), /⚠ sans délai/.test(p.de('B0001', 'colAlerte')), /sans délai/.test(p.de('B0012', 'colAlerte'))], ['', true, false]);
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
test('une précision tapée dans SÉRIES (26e colonne) redessine « Désignation » tout de suite (la précision seule, coupée à 80 caractères) ; « sans délai » et « matériel » gardent le même ordre d’un calcul à l’autre', () => {
  const p = installe();
  const se = p.ss.getSheetByName('SÉRIES'), l = p.series.lignes.findIndex(x => x[0] === 'B0012') + 1;
  se.getRange(l, 26).setValue('Bât. B, 2e étage');
  p.ctx.onEdit({ range: se.getRange(l, 26), source: p.ss });
  egal([p.de('B0012', 'colType'), p.de('B0012', 'colDesignation')], ['Huisseries', 'Bât. B, 2e étage']);
  se.getRange(l, 26).setValue('x'.repeat(200));
  p.ctx.onEdit({ range: se.getRange(l, 26), source: p.ss });
  egal([p.de('B0012', 'colDesignation'), p.ctx.lire('PA_PRECISION_MAX')], ['x'.repeat(80), 80], 'une précision démesurée est coupée à 80 caractères');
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
  const g2 = creerFaux({ classeurs: {}, autonome: true }); g2.classeurs = p.g.classeurs; g2.maintenant = p.g.maintenant;
  const pub = charger(g2, COMMUNS.concat(['Point.gs', 'Onglets.gs', 'Affiche.gs', 'Boite.gs', 'Publication.gs']));
  const etat = { semaines: {}, echecs: {} };
  // PLACEMENTS À VENIR est seulement LU par ce passage : une ligne que le calcul du planning retirerait (série faite) y reste
  p.garder([['B0050', '2026-12-08', 'Paul M.', '']]);
  const dit = pub.pubAtelier_(p.ss, etat);
  assert.ok(/prévision redessinée \(1 série\(s\) arrivée\(s\) : B0104\)/.test(dit), dit);
  egal(p.gauche('B0104').slice(1, 5), ['LES TILLEULS', 'Plinthes', '', 'S49']);
  egal(p.mem(), [['B0050', '2026-12-08', 'Paul M.', '']], 'la mémoire n’a pas été réécrite');
  egal([pub.pubAtelier_(p.ss, etat), etat.atelier], ['', undefined], 'à jour : rien à faire, rien de gardé');
  // annulée par l'appli : elle sort de la grille
  p.serie('B0104')[4] = 'annulée';
  assert.ok(/prévision redessinée/.test(pub.pubAtelier_(p.ss, etat)));
  egal(p.ligne('B0104'), 0);
  // une grille qui ne peut pas être redessinée : un seul essai pour ce registre-là (pas de calcul toutes les 10 minutes)
  p.series.lignes.push(['B0105', 'LES LILAS', 'Socles', '', 'à planifier', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-0005-aaaa', '']);
  // (planning 1.12) LE DESSIN EST CONTRÔLÉ : la grille n'est pas à jour après le calcul → c'est dit (plus de « redessinée » à tort),
  // noté (l'état, la case I1 de PLACEMENTS À VENIR), et réessayé au passage suivant — trois fois au plus pour un même registre
  const dessiner = pub.pagDessiner_; pub.pagDessiner_ = () => null;
  let calculs = 0; const calculer = pub.srgCalculer_; pub.srgCalculer_ = (...x) => { calculs++; return calculer(...x); };
  const d1 = pub.pubAtelier_(p.ss, etat);
  assert.ok(/^⚠ grille pas à jour : /.test(d1) && !/redessinée/.test(d1), d1);
  assert.ok(/essai 1 sur 3/.test(etat.atelierPanne) && p.ctx.pagPannePublication_(p.ss) === etat.atelierPanne, j(etat));
  pub.pubAtelier_(p.ss, etat); pub.pubAtelier_(p.ss, etat);
  egal([calculs, /essai 3 sur 3/.test(etat.atelierPanne)], [3, true], 'le passage suivant réessaie');
  egal([pub.pubAtelier_(p.ss, etat), calculs], ['', 3], 'après trois essais, le même registre n’est plus réessayé (pas de calcul toutes les 10 minutes)');
  pub.pagDessiner_ = dessiner; pub.srgCalculer_ = calculer;
  // un registre qui change (une autre série arrive) est réessayé tout de suite, et cette fois la grille suit : la panne est effacée
  p.series.lignes.push(['B0106', 'LES LILAS', 'Socles', '', 'à planifier', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-0006-aaaa', '']);
  assert.ok(/prévision redessinée \(2 série\(s\) arrivée\(s\) : B0105, B0106\)/.test(pub.pubAtelier_(p.ss, etat)));
  egal([etat.atelierPanne, etat.atelierEssais, p.ctx.pagPannePublication_(p.ss), p.ligne('B0106') > 0], [undefined, undefined, '', true]);
  p.series.lignes.pop();
  p.ss.getSheetByName(PA).getRange(p.ligne('B0105'), 1, 1, 12).clearContent();      // (la suite : la grille sans B0105, comme si rien n'était passé)
  // l'ouverture du Sheet (programme du planning) rattrape
  egal(p.ctx.pagOuverture_(p.ss, p.ctx.plgAujourdhui_()), 'redessiné');
  assert.ok(p.ligne('B0105') > 0 && /sans délai/.test(p.de('B0105', 'colAlerte')), j(p.gauche('B0105')));
  egal(p.ctx.pagOuverture_(p.ss, p.ctx.plgAujourdhui_()), 'à jour');
});
test('le délai et les heures se tapent dans la grille et sont écrits dans SÉRIES ; effacés : « sans délai », retour au forfait (rien n’est perdu) ; une colonne grisée est remise telle quelle', () => {
  const p = installe(), sh = p.ss.getSheetByName(PA);
  const taper = (numero, col, v) => { p.g.journal.length = 0; const x = sh.getRange(p.ligne(numero), col); x.setValue(v); p.ctx.onEdit({ range: x, source: p.ss, value: v === '' ? undefined : String(v) }); return p.toasts(); };
  const G = p.G, D = G.colDelai, H = G.colHeures;
  egal([D, H, p.pa().lignes[p.ligTitres() - 1][D - 1], p.pa().lignes[p.ligTitres() - 1][H - 1]], [5, 9, 'Délai ✎', 'Heures ✎']);
  egal(taper('B0103', D, 49), []);
  egal([p.serie('B0103')[3], p.de('B0103', 'colDelai')], ['2026-S49', 'S49']);
  egal(taper('B0103', D, 'S2'), []);
  egal([p.serie('B0103')[3], p.de('B0103', 'colDelai')], ['2027-S02', 'S02'], 'la semaine courte prend l’année qui vient');
  egal(taper('B0103', D, ''), []);
  egal(p.serie('B0103')[3], '');
  assert.ok(/sans délai/.test(p.de('B0103', 'colAlerte')) && p.ligne('B0103') > p.ligne('B0012'), 'sans délai : en bas, et c’est dit');
  assert.ok(/B0103 : « bientôt » n’est pas une semaine/.test(taper('B0103', D, 'bientôt')[0]));
  egal([p.serie('B0103')[3], p.de('B0103', 'colDelai')], ['', ''], 'refusé : rien d’écrit, la case est remise');
  // les heures (planning 1.16) : ma valeur compte, écrite dans la colonne AF ; la fiche et le calcul ne sont jamais touchés ;
  // effacée : ce qu'il y avait avant revient
  egal(taper('B0103', H, 10.5), []);
  egal([p.serie('B0103')[31], p.serie('B0103')[18] || '', p.serie('B0103')[20] || '', p.de('B0103', 'colHeures'), p.de('B0103', 'colJours')], [10.5, '', '', 10.5, 1.5]);
  egal(taper('B0012', H, 14), []);
  egal([p.serie('B0012')[31], p.serie('B0012')[18], p.de('B0012', 'colHeures'), p.de('B0012', 'colJours')], [14, 21, 14, 2], 'une heure de la fiche est corrigée : la fiche reste');
  egal(taper('B0012', H, ''), []);
  egal([p.serie('B0012')[31] || '', p.serie('B0012')[18], p.serie('B0012')[20] || '', p.de('B0012', 'colHeures')], ['', 21, '', 21], 'effacée : les heures de la fiche reviennent');
  assert.ok(!/sans heures/.test(p.de('B0012', 'colAlerte')));
  assert.ok(/B0012 : « beaucoup » n’est pas un nombre d’heures/.test(taper('B0012', H, 'beaucoup')[0]));
  // une colonne grisée (le chantier, le type) : rien n'est écrit dans SÉRIES, la case est redessinée
  taper('B0012', G.colChantier, 'AUTRE'); taper('B0012', G.colType, 'Plinthes');
  egal([p.de('B0012', 'colChantier'), p.serie('B0012')[1], p.de('B0012', 'colType'), p.serie('B0012')[2]], ['LES TILLEULS', 'LES TILLEULS', 'Huisseries', 'Huisseries']);
  // les colonnes « ✎ » (désignation, délai, heures, faite) sont blanches, les autres grisées
  const l = p.ligne('B0012'), fonds = [];
  for (let c = 1; c <= G.nbGauche; c++) fonds.push(p.pa().fonds[l + ':' + c] === '#FFFFFF' ? 'blanc' : (p.pa().fonds[l + ':' + c] === '#F3F3F3' ? 'gris' : p.pa().fonds[l + ':' + c]));
  egal(fonds, ['blanc', 'gris', 'gris', 'blanc', 'blanc', 'blanc', p.ctx.lire('PA_FOND').alerte, 'gris', 'blanc', 'gris', 'gris', 'blanc'], '(planning 1.12) la case « N° » est orange : la ligne a une alerte (sa note)');
  assert.ok(/en retard sur le délai/.test(p.de('B0012', 'colAlerte')) && !/sans heures/.test(p.de('B0012', 'colAlerte')), p.de('B0012', 'colAlerte'));      // (1.16) les heures de la fiche sont revenues
  egal(p.erreurs(), []);
});
test('planning 1.10 — la précision se tape dans « Désignation » : écrite dans SÉRIES (26e colonne), le type ne change jamais ; vidée : plus de précision', () => {
  const p = installe(), sh = p.ss.getSheetByName(PA), r = p.ctx;
  egal([r.paPrecisionTapee_('Huisseries', 'Huisseries — Bât. B, 2e étage'), r.paPrecisionTapee_('Huisseries', 'huisseries - RDC'), r.paPrecisionTapee_('Huisseries', 'Bât. C'),
    r.paPrecisionTapee_('Huisseries', 'Huisseries'), r.paPrecisionTapee_('Huisseries', ''), r.paPrecisionTapee_('Huisseries', 'Huisseries palières A'), r.paPrecisionTapee_('', '  Zone  nord ')],
    ['Bât. B, 2e étage', 'RDC', 'Bât. C', '', '', 'Huisseries palières A', 'Zone nord']);
  const taper = (numero, v) => { p.g.journal.length = 0; const x = sh.getRange(p.ligne(numero), p.G.colDesignation); x.setValue(v); p.ctx.onEdit({ range: x, source: p.ss, value: v === '' || v instanceof Date ? undefined : String(v) }); return p.toasts(); };
  const vu = n => [p.de(n, 'colType'), p.de(n, 'colDesignation')];
  egal([p.G.colDesignation, p.pa().lignes[p.ligTitres() - 1][p.G.colDesignation - 1]], [4, 'Désignation ✎']);
  // (planning 1.11) la case ne montre plus que la précision ; taper le type en tête (comme avant) l'enlève encore
  egal(taper('B0012', 'Huisseries — Bât. B, 2e étage'), []);
  egal([p.serie('B0012')[25], p.serie('B0012')[2], vu('B0012')], ['Bât. B, 2e étage', 'Huisseries', ['Huisseries', 'Bât. B, 2e étage']]);
  egal(taper('B0012', 'Bât. C'), []);
  egal([p.serie('B0012')[25], p.serie('B0012')[2], vu('B0012')], ['Bât. C', 'Huisseries', ['Huisseries', 'Bât. C']], 'tapé sans le type : tout est la précision');
  egal(taper('B0012', ''), []);
  egal([p.serie('B0012')[25], vu('B0012')], ['', ['Huisseries', '']], 'case vidée : plus de précision, le type reste dans sa colonne');
  assert.ok(/lue comme une date/.test(taper('B0012', new Date(2026, 0, 2))[0]));
  egal(p.serie('B0012')[25], '', 'une date : refusée, rien d’écrit');
  const l = p.ligne('B0012');
  egal([p.pa().fonds[l + ':' + p.G.colDesignation], p.pa().fonds[l + ':' + p.G.colType]], ['#FFFFFF', '#F3F3F3'], 'la case de la désignation est sur fond blanc (elle se tape), celle du type est grisée');
  egal(p.erreurs(), []);
});
test('« Faite le » rempli dans SÉRIES : la série passe « faite » et (planning 1.11) reste dans la grille, grisée, avec sa date ; effacé : elle est rouverte ; un texte qui n’est pas une date ne ferme rien, et c’est dit', () => {
  const p = installe(), sh = p.ss.getSheetByName('SÉRIES'), l = p.series.lignes.findIndex(x => x[0] === 'B0103') + 1;
  const taper = v => { const x = sh.getRange(l, 15); x.setValue(v); p.ctx.onEdit({ range: x, source: p.ss }); };
  const F = p.ctx.lire('PA_FOND'), fondNumero = () => p.pa().fonds[p.ligne('B0103') + ':' + p.G.colNumero];
  taper(new Date(2026, 10, 19));
  egal([p.serie('B0103')[4], p.ligne('B0103'), p.de('B0103', 'colFaite'), fondNumero(), p.de('B0103', 'colAlerte')], ['faite', 13, '19/11', F.faite, ''], 'faite aujourd’hui : sa ligne reste, en gris moyen, sans alerte');
  taper('');
  egal([p.serie('B0103')[4], p.ligne('B0103'), p.de('B0103', 'colFaite'), fondNumero(), p.de('B0103', 'colAlerte')], ['à planifier', 13, '', '#6FA8DC', '⚠ sans heures'], 'rouverte : sa ligne n’est plus grisée, son alerte revient (case « N° » orange)');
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
  egal([p.de('B0103', 'colFaite'), p.pa().fonds[p.ligne('B0103') + ':1']], ['19/11', p.ctx.lire('PA_FOND').faite], '(planning 1.11) faite : grisée dans la grille');
  taper(5, 'en cours');
  egal([p.serie('B0103')[4], p.serie('B0103')[14] || ''], ['en cours', '']);
  egal([p.ligne('B0103') > 0, p.de('B0103', 'colFaite'), p.pa().fonds[p.ligne('B0103') + ':1']], [true, '', p.ctx.lire('PA_FOND').blanc], 'rouverte : sa ligne n’est plus grisée');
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
  const J1 = r.lire('PA_G').colJour1;      // la colonne du premier lundi ; J1 + 6 : le mardi de la semaine suivante ; J1 - 1 : la dernière colonne de gauche
  const cases = r.paCases_([{ ligne: 10, colonne: J1, texte: 'p' }, { ligne: 11, colonne: J1 + 6, texte: 't' }, { ligne: 9, colonne: J1, texte: 'x' }, { ligne: 10, colonne: 5, texte: 'x' }, { ligne: 10, colonne: J1 - 1, texte: 'x' }], 10, ['B0012', 'B0203'], '2026-11-16', 24);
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
  const G = r.lire('PA_G'), c = iso => G.colJour1 - 1 + Math.floor((Date.parse(iso) - Date.parse('2026-11-16')) / 86400000 / 7) * 5 + (new Date(iso).getUTCDay() + 6) % 7;
  // (planning 1.11 : sans la liste des types, « Étagères » passe avant « Huisseries » — chaque ligne est donc prise par son numéro)
  const a = g.lig1 - 1 + g.numeros.indexOf('B0012'), b = g.lig1 - 1 + g.numeros.indexOf('B0203');
  egal([g.numeros.slice().sort(), g.valeurs[a][G.colNumero - 1], g.valeurs[b][G.colNumero - 1]], [['', '', 'B0012', 'B0203'], 'B0012', 'B0203']);
  egal([g.valeurs[a][c('2026-11-25')], g.couleurs[a][c('2026-11-25')], g.gras[a][c('2026-11-25')]], ['+P+T', NOIR, 'normal'], 'deux gars : « +P+T », sans part de journée');
  egal([g.valeurs[b][c('2026-11-25')], g.couleurs[b][c('2026-11-25')], g.gras[b][c('2026-11-25')]], ['P', NOIR, 'normal']);
  egal([g.notes[a], g.notes[b]], ['', ''], 'aucune alerte');
  assert.ok(r.lire('PA_ALERTES').memeJour === undefined);
});
test('le même jour, dans le Sheet : les deux séries sont placées, rien n’est signalé', () => {
  const p = installe();
  p.frappe('B0012', '2026-11-24', 'p'); p.frappe('B0103', '2026-11-24', 'p');
  egal([p.caseDe('B0012', '2026-11-24'), p.caseDe('B0103', '2026-11-24')], ['P', 'P'], 'les deux sont placées, sans « ½ »');
  egal([texteDe(p, 'B0012', '2026-11-24'), texteDe(p, 'B0103', '2026-11-24')], [NOIR, NOIR]);
  assert.ok(!/même jour/.test(p.de('B0012', 'colAlerte')) && !/même jour/.test(p.de('B0103', 'colAlerte')), j([p.de('B0012', 'colAlerte'), p.de('B0103', 'colAlerte')]));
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
  egal([b[0].l1, b[0].l2, b[0].c1, b[0].c2, b[0].a.slice(0, 6)], [l, l, 13, 12 + 120, [false, null, false, false, false, null]], 'les traits de la ligne sont effacés (entre les jours, et ceux du haut et du bas)…');
  // (planning 1.12) les lundis sont aux colonnes 13 (« M »), 18 (« R »)… 128 (« DX »)
  egal([b[1].liste.length, b[1].liste[1], b[1].a.slice(0, 2)], [24, 'R' + l + ':R' + l, [null, true]], '… puis posés à gauche des 24 lundis');
  egal([b[1].liste[0], b[1].liste[23]], ['M' + l + ':M' + l, 'DX' + l + ':DX' + l]);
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
  const NG = p.G.nbGauche, N16 = NG + 80, N24 = NG + 120;      // (planning 1.11 : 13 colonnes à gauche) 93 colonnes pour 16 semaines, 133 pour 24
  f.maxColonnes = N16; f.lignes.forEach(r => { r.length = Math.min(r.length, N16); }); for (let c = N16 + 1; c <= N24; c++) delete f.largeurs[c];
  f.bordures.length = 0;
  p.calculer();
  egal([f.maxColonnes, f.largeurs[N16 + 1], f.largeurs[N24], f.texteBrut['12:' + N24], f.lignes[1][NG + 80], f.lignes[1][NG + 115]], [132, 26, 26, true, 'S10 · 08/03', 'S17 · 26/04']);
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
  const L = p.pa().lignes, titres = p.ligTitres();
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
  egal([p.caseDe('B0012', '2026-11-25'), p.caseDe('B0012', '2026-11-24'), p.de('B0012', 'colGars')], ['+B+Be', 'B', 'B, Be']);
  const C8 = R().lire('PA_COULEURS');
  egal([p.fond('B0012', '2026-11-24'), p.fond('B0012', '2026-11-24') !== avant], [C8[libre - 1], true], 'la couleur changée dans SALARIÉS est celle de ses cases');
  egal([p.cases('2026-S48', 'Bastien T.')[1] !== '', p.cases('2026-S48', 'Benoît R.')[2] !== '', p.cases('2026-S48', 'Bastien T.')[2] !== ''], [true, true, true], 'écrit dans les lignes de la semaine');
  // deux fois la même initiale dans SALARIÉS : c'est dit, rien n'est réécrit par-dessus
  sal.getRange(ligneDe('Benoît R.'), 5).setValue('b');
  const dit2 = p.ctx.plgVerifierAtelier_(p.ss).message;
  assert.ok(/l’initiale « b » de Benoît R\. est déjà celle d’un autre gars/.test(dit2), dit2);
  egal(salaries(p)[ligneDe('Benoît R.') - 1][4], 'b');
  // le programme de publication (calcul de nuit) lit les mêmes initiales et les mêmes couleurs
  const g2 = creerFaux({ classeurs: {}, autonome: true }); g2.classeurs = p.g.classeurs; g2.maintenant = p.g.maintenant;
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
  const titres = p.ligTitres();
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
  const taper = (numero, v) => { p.g.journal.length = 0; const x = sh.getRange(p.ligne(numero), p.G.colDesignation); x.setValue(v); p.ctx.onEdit({ range: x, source: p.ss, value: v === '' ? undefined : String(v) }); return p.toasts(); };
  p.ss.getSheetByName('SÉRIES').getRange(p.series.lignes.findIndex(x => x[0] === 'B0012') + 1, 26).setValue(longue);
  assert.ok(/sa précision est plus longue que ce que la grille montre/.test(taper('B0012', 'Huisseries — Bât. A URGENT').join(' ')));
  egal(p.serie('B0012')[25], longue, 'rien n’est perdu');
  egal(taper('B0012', ''), []);
  egal(p.serie('B0012')[25], '');
  egal(p.erreurs(), []);
});
test('planning 1.10 — la largeur d’un jour suit son contenu : « +Pa+T » élargit la colonne de ce jour seulement (juste ce qu’il faut) ; la case vidée, elle revient à 26 ; une frappe ordinaire ne règle aucune largeur', () => {
  const r = R(), J = r.lire('PA_LARGEUR_JOUR');
  // (planning 1.11) 13 colonnes à gauche : les jours commencent à la colonne 14 ; un texte long À GAUCHE n'élargit rien
  const NG = r.lire('PA_G').nbGauche, gauche = dernier => new Array(NG - 1).fill('').concat([dernier || '']);
  const grille = [[], [], [], gauche('⚠ une alerte bien longue').concat(['B', '+B+T', '+Ba+Be', '', '+Ba+Be+Th'])];
  grille.unshift(gauche().concat(['Lundi très long', '', '', '', '']));      // une ligne du haut : jamais comptée
  egal(r.paJoursLarges_(grille, 5), [[NG + 3, 48], [NG + 5, 69]], '4 caractères ou moins : rien ; au-delà : 6 + 7 par caractère');
  egal(NG, 12);
  // (planning 1.24) ce qui est retenu : le besoin, la largeur posée, celle d'avant ; l'écriture courte du planning 1.23 se relit
  const etat = { 16: { besoin: 48, posee: 48, avant: 30 }, 18: { besoin: 69, posee: 0, avant: 0 } };
  egal([r.paLargesTexte_(etat), r.paLargesLire_('16:48:48:30,18:69:0:0'), r.paLargesLire_('16:48'), r.paLargesLire_(''), r.paLargesTexte_({})], ['16:48:48:30,18:69:0:0', etat, { 16: { besoin: 48, posee: 48, avant: 26 } }, {}, '']);
  egal(r.paJoursLarges_([gauche().concat(['x'.repeat(40)])], 1), [[NG + 1, 100]], 'jamais plus de 100');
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
  assert.ok(/ L\d+:41:41:26$/.test(String(p.pa().lignes[1][2])), String(p.pa().lignes[1][2]));
  // « Vérifier l'atelier » ne règle rien ; la case vidée : la colonne revient à 26, et la grille ne retient plus rien
  reglages = 0;
  p.ctx.plgVerifierAtelier_(ss);
  egal([largeur(c), reglages], [41, 0]);
  egal(p.frappe('B0012', '2026-11-24', ''), []);
  egal([largeur(c), / L/.test(String(p.pa().lignes[1][2])), reglages], [J, false, 1], 'un seul réglage de plus : le retour à 26');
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
  p.g.ui.reponses = ['OK', 'NO', 'NO'];      // (planning 1.12 : la troisième fenêtre propose de retirer B0050, faite et encore placée)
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
  p.g.ui.reponses = ['OK', 'YES', 'OK', 'NO'];
  const r2 = p.ctx.menuVerifierAtelier();
  egal([re.lignes[6][9], r2.titresRetires, p.cases('2026-S48', 'Paul M.').slice(1, 4)], ['Mon titre', 1, ['', 'Huisseries\nB0012 Huiss. 901\nB0050 Huiss. 903', 'Placards']]);
  // (planning 1.12) B0050 est FAITE et encore écrite mercredi : listée ; « Oui » → elle est retirée de cette case, le reste ne bouge pas
  egal(r2.fermees.map(x => [x.numero, x.etat, x.cases.length]), [['B0050', 'faite', 1]]);
  p.g.ui.reponses = ['OK', 'YES', 'OK'];
  const r3 = p.ctx.menuVerifierAtelier();
  egal([r3.fermeesRetirees, p.cases('2026-S48', 'Paul M.').slice(1, 4)], [1, ['', 'Huisseries\nB0012 Huiss. 901', 'Placards']]);
  egal(p.ctx.plgVerifierAtelier_(p.ss).fermees, [], 'plus rien à proposer');
  assert.ok(!/Ordre dans la prévision/.test(r2.message), 'la colonne n’est posée qu’une fois');
});

console.log('\nPlanning 1.11 — la nouvelle grille : tri par type, série faite, « Faite ✎ », fenêtre de fabrication, ligne « ➕ », ancienne disposition');
const SERIE = (numero, chantier, type, delai) => [numero, chantier, type, delai, 'à planifier', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-' + numero + '-aaaa', ''];
// une frappe dans une colonne de gauche de la grille (désignée par son nom dans PA_G) ; rend les messages (toasts)
const taperGauche = (p, numero, colonne, v) => { p.g.journal.length = 0; const x = p.ss.getSheetByName(PA).getRange(p.ligne(numero), p.G[colonne]); x.setValue(v);
  p.ctx.onEdit({ range: x, source: p.ss, value: v === '' ? undefined : String(v) }); return p.toasts(); };
// le programme de PUBLICATION : un autre projet Apps Script (la fonction pubNuit_ y existe), le même classeur. Rend [ses fonctions, son faux Google]
const publication = p => { const g2 = creerFaux({ classeurs: {}, autonome: true }); g2.classeurs = p.g.classeurs; g2.maintenant = p.g.maintenant;
  return [charger(g2, COMMUNS.concat(['Point.gs', 'Onglets.gs', 'Affiche.gs', 'Boite.gs', 'Publication.gs'])), g2]; };
// les jours (AAAA-MM-JJ) dont la case porte ce fond, sur la ligne d'une série
const joursAuFond = (p, numero, fond) => { const jours = [], lundi = String(p.pa().lignes[1][1]);
  for (let d = 0; d < 7 * 24; d++) { if (d % 7 > 4) continue; const iso = new Date(Date.parse(lundi) + d * 86400000).toISOString().slice(0, 10); if (p.fond(numero, iso) === fond) jours.push(iso); }
  return jours; };

test('(1.11) le tri, la règle : d’abord le TYPE (son ordre réglé, sinon sa place dans la liste, après ceux qui ont un ordre ; un type absent de la liste : tout en bas), puis le délai (sans délai : en bas de son type), puis le numéro', () => {
  const r = R();
  const s = (numero, type, delai) => ({ numero: numero, chantier: 'LES LILAS', type: type, delai: delai, heures: 7, jours: 1, reste: 0 });
  const series = [s('B0009', 'Type inconnu', '2026-S47'), s('B0008', 'Plinthes', '2026-S49'), s('B0007', 'Huisseries', ''), s('B0006', 'Huisseries', '2026-S50'), s('B0005', 'Huisseries', '2026-S48'),
    s('B0004', 'Huisseries', '2026-S48'), s('B0003', 'Mobilier', '2026-S47')];
  const ordre = types => r.paGrille_({ aujourdhui: '2026-11-19', nbSemaines: 2, gars: [], ferie: () => '', series: series, types: types, placements: {}, charge: {} }).numeros.filter(Boolean);      // (1.22 : sans les lignes de titre)
  // sans ordre réglé : la place dans la liste (Huisseries, Mobilier, Plinthes) ; « Mobilier » en S47 ne passe pas devant les huisseries
  egal(ordre(r.srTypes_([['Huisseries', '', '', ''], ['Mobilier', '', '', ''], ['Plinthes', '', '', '']])), ['B0004', 'B0005', 'B0006', 'B0007', 'B0003', 'B0008', 'B0009']);
  // « Plinthes » = 1, « Mobilier » = 2 : devant « Huisseries », qui n'a pas de nombre
  egal(ordre(r.srTypes_([['Huisseries', '', '', ''], ['Mobilier', '', '2', ''], ['Plinthes', '', '1', '']])), ['B0008', 'B0003', 'B0004', 'B0005', 'B0006', 'B0007', 'B0009']);
  // la liste par défaut du programme : Huisseries, Mobilier… Plinthes, Étagères
  const defaut = r.lire('SR_TYPES_DEFAUT').map(x => x[0]);
  assert.ok(defaut.indexOf('Huisseries') === 0 && defaut.indexOf('Mobilier') < defaut.indexOf('Plinthes') && defaut.indexOf('Plinthes') < defaut.indexOf('Étagères'), j(defaut));
  egal(ordre(r.srTypes_(r.lire('SR_TYPES_DEFAUT'))), ['B0004', 'B0005', 'B0006', 'B0007', 'B0003', 'B0008', 'B0009']);
  // sans la liste des types (les tests de règles) : par nom de type, puis délai, puis numéro
  egal(ordre(undefined), ['B0004', 'B0005', 'B0006', 'B0007', 'B0003', 'B0008', 'B0009']);
});
test('(1.11) dans le Sheet : un ordre tapé dans RÉGLAGES ATELIER (colonne F, en face du type) redessine la grille tout de suite ; effacé : retour à l’ordre de la liste ; un type retiré de la liste : tout en bas ; la ligne « ➕ » reste la dernière', () => {
  const p = installe(), SR = p.ctx.lire('SR_R'), re = p.ss.getSheetByName('RÉGLAGES ATELIER'), f = p.g.onglet('PLANNING', 'RÉGLAGES ATELIER');
  const ligneDuType = t => f.lignes.findIndex((l, i) => i >= SR.lig1 - 1 && l[SR.colType - 1] === t) + 1;
  const taper = (type, colonne, v) => { const l = ligneDuType(type); assert.ok(l >= SR.lig1, 'type introuvable dans les réglages : ' + type); const x = re.getRange(l, colonne); x.setValue(v);
    p.ctx.onEdit({ range: x, source: p.ss, value: v === '' ? undefined : String(v) }); };
  const lignes = () => ['B0012', 'B0104', 'B0200', 'B0103'].map(p.ligne);
  egal([SR.lig1, SR.colType, SR.colOrdre], [6, 5, 6], 'lignes à partir de 6, E = le type, F = son ordre');
  // une série de plinthes au délai très proche, et une d'étagères au délai plus proche que B0103 (avec un plus grand numéro)
  p.series.lignes.push(SERIE('B0104', 'LES LILAS', 'Plinthes', '2026-S47'), SERIE('B0200', 'LES TILLEULS', 'Étagères', '2026-S49'));
  p.calculer();
  egal(lignes(), [11, 13, 15, 16], 'l’ordre de la liste : Huisseries, Plinthes, Étagères ; dans un type, le délai avant le numéro');
  taper('Étagères', SR.colOrdre, 1);
  egal(lignes(), [14, 16, 11, 12], '« Étagères » = 1 : devant les types sans nombre');
  taper('Plinthes', SR.colOrdre, 2);
  egal(lignes(), [16, 14, 11, 12]);
  taper('Huisseries', SR.colOrdre, 1); taper('Étagères', SR.colOrdre, 3);
  egal(lignes(), [11, 13, 15, 16]);
  taper('Huisseries', SR.colOrdre, ''); taper('Étagères', SR.colOrdre, ''); taper('Plinthes', SR.colOrdre, '');
  egal(lignes(), [11, 13, 15, 16], 'effacé : l’ordre de la liste');
  egal([p.pa().lignes.length, p.pa().lignes[16][0]], [17, '➕']);
  // le type lui-même (colonne E) : « Plinthes » n'est plus dans la liste → ses séries passent tout en bas
  taper('Plinthes', SR.colType, 'Plinthes bois');
  egal(lignes(), [11, 16, 13, 14], 'un type absent de la liste : tout en bas');
  egal([p.pa().lignes.length, p.pa().lignes[16][0], p.erreurs()], [17, '➕', []]);
});
test('(1.11) une série FAITE reste dans la grille : toute sa ligne en gris moyen, sans alerte ni « Reste », la date dans « Faite ✎ » ; elle la quitte 15 jours après ; annulée, elle la quitte tout de suite', () => {
  const p = installe(), se = p.ss.getSheetByName('SÉRIES'), F = p.ctx.lire('PA_FOND'), T = p.ctx.lire('PA_TEXTE'), nbCol = 12 + 5 * 24;
  egal([p.ctx.lire('PA_FAITE_JOURS'), F.faite, T.faite], [15, '#B7B7B7', '#434343']);
  egal(p.ligne('B0050'), 0, 'faite le 02/10 (plus de 15 jours) : absente');
  // B0012 est placée aujourd'hui (elle passe « en cours »), puis « Faite le » est rempli dans SÉRIES
  p.frappe('B0012', '2026-11-19', 'p');
  const l = p.series.lignes.findIndex(x => x[0] === 'B0012') + 1;
  se.getRange(l, 15).setValue(new Date(2026, 10, 19)); p.ctx.onEdit({ range: se.getRange(l, 15), source: p.ss });
  const lg = p.ligne('B0012');
  egal([p.serie('B0012')[4], lg, p.ligne('B0103')], ['faite', 11, 13], 'elle garde sa place');
  egal([p.de('B0012', 'colChantier'), p.de('B0012', 'colType'), p.de('B0012', 'colDelai'), p.de('B0012', 'colGars'), p.de('B0012', 'colReste'), p.de('B0012', 'colFaite'), p.de('B0012', 'colAlerte')],
    ['LES TILLEULS', 'Huisseries', 'S48', 'P', '', '19/11', ''], 'ni « Reste », ni alerte ; la date en JJ/MM');
  const fonds = [], textes = [];
  for (let c = 1; c <= nbCol; c++) { if (fonds.indexOf(p.pa().fonds[lg + ':' + c]) < 0) fonds.push(p.pa().fonds[lg + ':' + c]); }
  for (let c = 1; c <= 12; c++) { if (textes.indexOf(p.pa().textes[lg + ':' + c]) < 0) textes.push(p.pa().textes[lg + ':' + c]); }
  egal([fonds, textes], [['#B7B7B7'], ['#434343']], 'toute la ligne : les 12 colonnes de gauche et tous les jours (ni jaune du délai, ni orange, ni couleur du gars)');
  egal([p.caseDe('B0012', '2026-11-19'), p.pa().textes[lg + ':' + p.col('2026-11-19')]], ['P', '#434343'], 'le jour où elle a été faite se lit encore, en gris');
  egal([p.de('B0103', 'colAlerte'), p.pa().fonds[p.ligne('B0103') + ':1'], p.temoin()], ['⚠ sans heures', F.blanc, 'Rien à signaler.'], 'les autres lignes ne changent pas');
  // 14 jours après (jeudi 03/12) : encore là ; 16 jours après (samedi 05/12) : partie
  p.g.maintenant = Date.UTC(2026, 11, 3, 8, 0); p.calculer();
  egal([p.pa().lignes[1][1], p.ligne('B0012') > 0, p.de('B0012', 'colFaite')], ['2026-11-30', true, '19/11']);
  p.g.maintenant = Date.UTC(2026, 11, 5, 8, 0); p.calculer();
  egal([p.ligne('B0012'), p.ligne('B0103') > 0, p.serie('B0012')[4]], [0, true, 'faite'], 'elle a quitté la grille ; elle reste « faite » dans SÉRIES');
  // une série faite PUIS annulée (par l'appli : aucune frappe) quitte la grille au dessin suivant, même le jour même
  const q = installe(), lq = q.series.lignes.findIndex(x => x[0] === 'B0103') + 1, sq = q.ss.getSheetByName('SÉRIES');
  sq.getRange(lq, 15).setValue(new Date(2026, 10, 19)); q.ctx.onEdit({ range: sq.getRange(lq, 15), source: q.ss });
  egal([q.ligne('B0103') > 0, q.de('B0103', 'colFaite')], [true, '19/11']);
  q.serie('B0103')[4] = 'annulée'; q.calculer();
  egal([q.ligne('B0103'), q.erreurs(), p.erreurs()], [0, [], []]);
});
test('(1.11) « Faite ✎ » se tape dans la grille : « x » = aujourd’hui, « 12/11 » ou « 12/11/2026 » = ce jour-là ; une date future ou un texte illisible : refusés, et dits ; case vidée : la série est rouverte', () => {
  const p = installe(), r = p.ctx, faiteLe = n => r.srIso_(p.serie(n)[14]), F = r.lire('PA_FOND');
  const vu = n => [p.serie(n)[4], faiteLe(n), p.de(n, 'colFaite'), p.pa().fonds[p.ligne(n) + ':1']];
  egal([p.G.colFaite, p.pa().lignes[p.ligTitres() - 1][p.G.colFaite - 1], p.pa().fonds[p.ligne('B0103') + ':' + p.G.colFaite]], [12, 'Faite ✎', '#FFFFFF'], 'une colonne « ✎ », sur fond blanc');
  // la règle : ce qui est tapé → une date ; '' = case vidée ; null = illisible
  egal(['x', 'X', 'a', 'ok', 'oui', 'fait'].map(t => r.paFaiteTapee_(t, '2026-11-19')), ['2026-11-19', '2026-11-19', '2026-11-19', '2026-11-19', '2026-11-19', '2026-11-19']);
  egal(['12/11', '12/11/2026', '2/1/2026', '20/11', '', '   ', 'bientôt', '32/11', '12'].map(t => r.paFaiteTapee_(t, '2026-11-19')), ['2026-11-12', '2026-11-12', '2026-01-02', '2026-11-20', '', '', null, null, null]);
  // « x » : faite aujourd'hui ; la ligne se grise
  egal(taperGauche(p, 'B0103', 'colFaite', 'x'), []);
  egal(vu('B0103'), ['faite', '2026-11-19', '19/11', F.faite]);
  // case vidée : « Faite le » est effacé dans SÉRIES, la série redevient « à planifier »
  egal(taperGauche(p, 'B0103', 'colFaite', ''), []);
  egal(vu('B0103'), ['à planifier', '', '', F.blanc]);
  // une date, courte puis entière
  egal(taperGauche(p, 'B0103', 'colFaite', '12/11'), []);
  egal(vu('B0103'), ['faite', '2026-11-12', '12/11', F.faite]);
  egal(taperGauche(p, 'B0103', 'colFaite', '13/11/2026'), []);
  egal(vu('B0103'), ['faite', '2026-11-13', '13/11', F.faite], 'la date d’une série déjà faite se corrige');
  // une date future : refusée, rien n'est écrit, la case est remise
  const futur = taperGauche(p, 'B0012', 'colFaite', '20/11');
  assert.ok(futur.length === 1 && /B0012 : le 20\/11 n’est pas encore passé/.test(futur[0]), j(futur));
  egal(vu('B0012'), ['à planifier', '', '', F.blanc]);
  assert.ok(/n’est pas encore passé/.test(taperGauche(p, 'B0012', 'colFaite', '25/11/2026').join(' ')));
  // un texte illisible : refusé, et dit
  const illisible = taperGauche(p, 'B0012', 'colFaite', 'bientôt');
  assert.ok(illisible.length === 1 && /B0012 : « bientôt » n’est pas une date/.test(illisible[0]), j(illisible));
  egal([vu('B0012'), vu('B0103')], [['à planifier', '', '', F.blanc], ['faite', '2026-11-13', '13/11', F.faite]]);
  egal(p.erreurs(), []);
});
test('(1.11) la fenêtre de fabrication, la règle : les jours encore nécessaires en orange pâle, à rebours depuis le vendredi d’avant la semaine du délai ; fériés, vendredis fermés, jours déjà placés et jours passés sautés ; pas assez de jours : « en retard sur le délai »', () => {
  const r = R(), F = r.lire('PA_FOND'), A = r.lire('PA_ALERTES'), G = r.lire('PA_G'), N = 8;
  egal([F.fenetre, F.delai, A.fenetre], ['#FFDDB5', '#FFD400', 'en retard sur le délai']);
  const grille = (serie, plus) => r.paGrille_(Object.assign({ aujourdhui: '2026-11-19', nbSemaines: N, gars: [{ nom: 'Paul M.', code: 'P', couleur: '#BDD7EE' }], ferie: iso => r.psFerie_(iso, {}),
    series: [Object.assign({ numero: 'B0012', chantier: 'LES TILLEULS', type: 'Huisseries', delai: '2026-S49', heures: 21, jours: 3, reste: 2 }, serie)], placements: {}, charge: {} }, plus || {}));
  const c = iso => G.colJour1 - 1 + Math.floor((Date.parse(iso) - Date.parse('2026-11-16')) / 86400000 / 7) * 5 + (new Date(iso).getUTCDay() + 6) % 7;
  const jours = (g, fond) => { const liste = []; for (let d = 0; d < 7 * N; d++) { const iso = r.plDecaler_('2026-11-16', d); if (d % 7 < 5 && g.fonds[g.lig1][c(iso)] === fond) liste.push(iso); } return liste; };
  const alerte = g => g.notes[g.lig1];
  const S49 = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'];
  // le cas simple : jeudi 19/11, délai en S49, 2 jours à placer → le jeudi 26 et le vendredi 27 ; la semaine du délai reste jaune
  let g = grille({});
  egal([jours(g, F.fenetre), jours(g, F.delai), alerte(g)], [['2026-11-26', '2026-11-27'], S49, '']);
  // le reste est arrondi au jour supérieur
  egal([jours(grille({ reste: 1.5 }), F.fenetre), jours(grille({ reste: 2.5 }), F.fenetre), jours(grille({ reste: 0.5 }), F.fenetre)],
    [['2026-11-26', '2026-11-27'], ['2026-11-25', '2026-11-26', '2026-11-27'], ['2026-11-27']]);
  // rien à placer, pas d'heures, pas de délai, série faite : pas de fenêtre
  egal([jours(grille({ reste: 0 }), F.fenetre), jours(grille({ reste: null, heures: null, jours: null }), F.fenetre), jours(grille({ delai: '' }), F.fenetre), jours(grille({ faite: '2026-11-18' }), F.fenetre)], [[], [], [], []]);
  egal(alerte(grille({ delai: '' })), '⚠ sans délai');
  // un jour férié est sauté : délai en S53 (lundi 28/12), le vendredi d'avant est Noël
  g = grille({ delai: '2026-S53' });
  egal([g.valeurs[1][c('2026-12-28')], jours(g, F.fenetre), g.fonds[g.lig1][c('2026-12-25')], alerte(g)], ['S53 · 28/12', ['2026-12-23', '2026-12-24'], F.ferie, '']);
  // « vendredi sans fabrication » : les vendredis sont sautés (et grisés)
  g = grille({ reste: 3 }, { ferie: iso => r.psFerie_(iso, { vendrediFerme: true }) });
  egal([jours(g, F.fenetre), g.fonds[g.lig1][c('2026-11-27')], g.fonds[g.lig1][c('2026-12-04')], alerte(g)], [['2026-11-24', '2026-11-25', '2026-11-26'], F.ferie, F.ferie, '']);
  // des jours déjà placés : ils gardent la couleur du gars, et ne comptent plus dans la fenêtre (le reste à placer a baissé d'autant)
  g = grille({ reste: 2 }, { placements: { B0012: [{ jour: '2026-11-26', nom: 'Paul M.' }] } });
  egal([jours(g, F.fenetre), g.fonds[g.lig1][c('2026-11-26')], g.valeurs[g.lig1][c('2026-11-26')]], [['2026-11-25', '2026-11-27'], '#BDD7EE', 'P']);
  // un gars placé dans la semaine du délai : sa case garde sa couleur, les autres leur jaune
  g = grille({ reste: 1 }, { placements: { B0012: [{ jour: '2026-12-01', nom: 'Paul M.' }] } });
  egal([jours(g, F.fenetre), jours(g, F.delai), g.fonds[g.lig1][c('2026-12-01')]], [['2026-11-27'], S49.filter(x => x !== '2026-12-01'), '#BDD7EE']);
  // pas assez de jours d'ici là (les jours passés ne comptent pas) : délai en S48, 3 jours à placer, il ne reste que jeudi et vendredi
  g = grille({ delai: '2026-S48', reste: 3 });
  egal([jours(g, F.fenetre), alerte(g), g.fonds[g.lig1][G.colNumero - 1]], [['2026-11-19', '2026-11-20'], '⚠ en retard sur le délai', F.alerte]);
  egal([jours(grille({ delai: '2026-S48', reste: 2 }), F.fenetre), alerte(grille({ delai: '2026-S48', reste: 2 }))], [['2026-11-19', '2026-11-20'], ''], 'juste assez : pas d’alerte');
  // le délai est CETTE semaine et il reste du travail à placer : plus aucun jour avant la semaine du délai
  egal([jours(grille({ delai: '2026-S47', reste: 1 }), F.fenetre), alerte(grille({ delai: '2026-S47', reste: 1 }))], [[], '⚠ en retard sur le délai']);
  // … sauf si la ligne dit déjà « délai passé » ou « après délai » : une seule alerte sur le délai
  egal(alerte(grille({ delai: '2026-S46', reste: 2 })), '⚠ délai passé');
  egal(alerte(grille({ delai: '2026-S48', reste: 3 }, { placements: { B0012: [{ jour: '2026-12-01', nom: 'Paul M.' }] } })), '⚠ après délai');
  // le signal « matériel » se range après l'alerte sur le délai, quelle qu'elle soit
  egal(r.paAlerteMateriel_('⚠ en retard sur le délai · sans heures', true), '⚠ en retard sur le délai · matériel · sans heures');
});
test('(1.11) la fenêtre de fabrication, dans le Sheet : « en retard sur le délai » ; le délai repoussé, la fenêtre suit ; un jour placé, elle se réduit ; tout est placé : plus d’orange', () => {
  const p = installe(), F = p.ctx.lire('PA_FOND'), S49 = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'];
  const vu = () => [joursAuFond(p, 'B0012', F.fenetre), p.de('B0012', 'colReste'), p.de('B0012', 'colAlerte')];
  // jeudi 19/11 : B0012 (3 jours, délai en S48) n'a plus que jeudi et vendredi avant la semaine de son délai
  egal(vu(), [['2026-11-19', '2026-11-20'], 3, '⚠ en retard sur le délai']);
  egal([joursAuFond(p, 'B0012', F.delai), joursAuFond(p, 'B0103', F.fenetre), joursAuFond(p, 'B0103', F.delai).length], [['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27'], [], 5], 'B0103, sans heures : pas de fenêtre');
  // le délai est repoussé à S49 (tapé dans la grille) : les 3 derniers jours de S48
  egal(taperGauche(p, 'B0012', 'colDelai', 49), []);
  egal([vu(), joursAuFond(p, 'B0012', F.delai)], [[['2026-11-25', '2026-11-26', '2026-11-27'], 3, ''], S49]);
  // Paul est placé le jeudi 26 : sa case prend sa couleur, il reste 2 jours → mercredi 25 et vendredi 27
  egal(p.frappe('B0012', '2026-11-26', 'p'), []);
  egal([vu(), p.fond('B0012', '2026-11-26'), p.caseDe('B0012', '2026-11-26')], [[['2026-11-25', '2026-11-27'], 2, ''], '#BDD7EE', 'P']);
  // Thomas est placé le lundi 23 (hors de la fenêtre) : il reste 1 jour → le vendredi 27 seulement
  egal(p.frappe('B0012', '2026-11-23', 't'), []);
  egal(vu(), [['2026-11-27'], 1, '']);
  // le dernier jour est placé : plus rien en orange ; retiré : la fenêtre revient
  egal(p.frappe('B0012', '2026-11-27', 'p'), []);
  egal([vu(), joursAuFond(p, 'B0012', F.delai)], [[[], 0, ''], S49]);
  egal(p.frappe('B0012', '2026-11-27', ''), []);
  egal([vu(), p.erreurs()], [[['2026-11-27'], 1, ''], []]);
});
test('(1.11) la fenêtre de fabrication avec « vendredi sans fabrication » : les vendredis sont sautés (ils restent grisés), la fenêtre remonte d’un jour', () => {
  const p = installe({ vendrediFerme: true }), F = p.ctx.lire('PA_FOND');
  // jeudi 19/11, délai en S48, 3 jours : il ne reste que ce jeudi
  egal([joursAuFond(p, 'B0012', F.fenetre), p.fond('B0012', '2026-11-20'), p.de('B0012', 'colAlerte')], [['2026-11-19'], F.ferie, '⚠ en retard sur le délai']);
  egal(taperGauche(p, 'B0012', 'colDelai', 49), []);
  egal([joursAuFond(p, 'B0012', F.fenetre), p.fond('B0012', '2026-11-27'), p.de('B0012', 'colAlerte')], [['2026-11-24', '2026-11-25', '2026-11-26'], F.ferie, '']);
  egal([joursAuFond(p, 'B0012', F.delai), p.fond('B0012', '2026-12-04')], [['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03'], F.ferie], 'la semaine du délai : jaune, sauf son vendredi fermé');
  // le réglage remis à « oui » : le vendredi 27 redevient un jour de la fenêtre
  p.ss.getSheetByName('RÉGLAGES ATELIER').getRange(11, 14).setValue('oui');
  p.calculer();
  egal([joursAuFond(p, 'B0012', F.fenetre), p.erreurs()], [['2026-11-25', '2026-11-26', '2026-11-27'], []]);
});
test('(1.11) la ligne « ➕ » : toujours la DERNIÈRE ligne ; ce qui y est tapé (chantier, type, désignation, délai, heures) est gardé d’un dessin à l’autre, même quand une série arrive au-dessus ; rien n’est écrit dans SÉRIES', () => {
  const p = installe(), sh = p.ss.getSheetByName(PA), G = p.G;
  const lb = () => p.pa().lignes.findIndex(x => x[0] === '➕') + 1, brouillon = () => p.pa().lignes[lb() - 1].slice(0, 12);
  egal([p.ctx.lire('PA_BROUILLON'), p.ctx.lire('PA_BROUILLON_SAISIE'), lb(), p.pa().lignes.length], ['➕', [2, 3, 4, 5, 6, 9], 14, 14]);
  egal([brouillon(), p.note(lb())], [['➕', '', '', '', '', '', '', '', '', '', '', ''], p.ctx.lire('PA_BROUILLON_AIDE')]);
  // (planning 1.12) ses listes de choix : le chantier (LISTES) et le type (RÉGLAGES ATELIER), sur CETTE ligne seulement, texte libre accepté
  const choix = () => p.pa().validations.map(x => [x.r, x.c, x.nr, x.nc]);
  egal(choix(), [[14, G.colChantier, 1, 1], [14, G.colType, 1, 1], [10, G.colCdt, 4, 1]]);
  egal(p.pa().sansListe, ['A10', 'A12'], '(1.22) les lignes de titre n’ont pas la liste des conducteurs');      // (planning 1.18) la liste des conducteurs, lignes des séries
  const series = p.series.lignes.length;
  const taper = (colonne, v) => { p.g.journal.length = 0; const x = sh.getRange(lb(), colonne); x.setValue(v); p.ctx.onEdit({ range: x, source: p.ss, value: String(v) }); return p.toasts(); };
  egal([taper(G.colChantier, 'LES LILAS'), taper(G.colType, 'Plinthes'), taper(G.colDesignation, 'Bât. A'), taper(G.colDelai, 'S50'), taper(G.colHeures, 12)], [[], [], [], [], []]);
  const attendu = ['➕', 'LES LILAS', 'Plinthes', 'Bât. A', 'S50', '', '', '', 12, '', '', ''];
  egal(brouillon(), attendu, 'chaque frappe redessine la grille : rien n’est effacé');
  // une case de cette ligne qui ne se tape pas (« Jours ») est remise à vide
  taper(G.colJours, 'oups');
  egal(brouillon(), attendu);
  // un calcul, une frappe ailleurs, « Vérifier l'atelier » : toujours là
  p.calculer();
  p.frappe('B0012', '2026-11-24', 'p');
  egal(taperGauche(p, 'B0103', 'colHeures', 7), []);
  egal([brouillon(), lb()], [attendu, 14]);
  p.ctx.plgVerifierAtelier_(p.ss);
  egal([brouillon(), lb()], [attendu, 14], '« Vérifier l’atelier » redessine tout, sauf ce qui est tapé là');
  // une série arrive, une autre est annulée : la ligne suit, toujours en dernier, avec ce qui y est tapé
  p.series.lignes.push(SERIE('B0104', 'LES LILAS', 'Huisseries', '2026-S49'), SERIE('B0105', 'LES LILAS', 'Socles', '2026-S51'));
  p.calculer();
  egal([lb(), p.pa().lignes.length, brouillon()], [17, 17, attendu]);
  egal([choix(), p.note(17), p.note(14)], [[[17, G.colChantier, 1, 1], [17, G.colType, 1, 1], [10, G.colCdt, 7, 1]], p.ctx.lire('PA_BROUILLON_AIDE'), ''], 'la ligne a bougé : ses listes de choix et son aide la suivent');
  p.serie('B0104')[4] = 'annulée'; p.serie('B0105')[4] = 'annulée'; p.serie('B0103')[4] = 'annulée'; p.calculer();
  egal([lb(), p.pa().lignes.filter(l => l.some(v => v !== '' && v !== undefined)).length, brouillon()], [12, 12, attendu]);
  egal([p.series.lignes.length, p.series.lignes.some(l => l[1] === 'LES LILAS' && l[2] === 'Plinthes'), p.erreurs()], [series + 2, false, []], 'le brouillon n’est qu’un dessin : aucune série n’est créée');
});
// La grille telle que le planning 1.11 la dessinait : 13 colonnes à gauche (« Reste (j) », et « Alerte » en 13e), les jours à partir de
// la 14e. Elle est refabriquée ici à partir de la grille d'aujourd'hui (l'alerte, aujourd'hui en note, revient dans sa colonne).
const TITRES_111 = ['Cdt', 'Chantier', 'Type', 'Désignation ✎', 'Délai ✎', 'Qté', 'N°', 'Gars', 'Heures ✎', 'Jours', 'Reste (j)', 'Faite ✎', 'Alerte'];
const LARGEURS_111 = [60, 150, 120, 170, 42, 38, 58, 64, 48, 42, 52, 54, 200];
const remettreEn111 = p => {
  const f = p.pa(), G = p.G, titres = p.ligTitres();
  f.lignes = f.lignes.map((l, i) => {
    const x = l.slice();
    x.splice(12, 0, i === titres - 1 ? 'Alerte' : (i >= titres ? (f.notes[(i + 1) + ':' + G.colNumero] || '') : ''));
    if (i === titres - 1) { x[10] = 'Reste (j)'; x[5] = 'Qté'; x[0] = 'Cdt'; }
    return x;
  });
  f.notes = {}; f.validations = [];
  f.maxColonnes = 13 + 120;
  LARGEURS_111.forEach((l, i) => { f.largeurs[i + 1] = l; });
  for (let c = 14; c <= 133; c++) f.largeurs[c] = 26;
  assert.strictEqual(j(f.lignes[titres - 1].slice(0, 14)), j(TITRES_111.concat([''])), 'la ligne des titres du planning 1.11');
  return f;
};
test('(1.12) une grille restée dans la disposition du planning 1.11 (13 colonnes à gauche, « Alerte » en 13e) : le programme du PLANNING la refait en entier à son premier dessin, présentation comprise ; la colonne en trop à droite est retirée ; rien n’est perdu', () => {
  const p = installe(), sh = p.ss.getSheetByName(PA);
  p.frappe('B0012', '2026-11-24', 'p');
  p.ss.getSheetByName('SÉRIES').getRange(p.series.lignes.findIndex(x => x[0] === 'B0012') + 1, 26).setValue('Bât. B');
  p.calculer();
  const f = remettreEn111(p);
  egal([f.lignes[10][6], f.lignes[10][3], f.lignes[12][12], f.lignes[1][13], f.lignes[2].slice(13, 18), f.lignes[10][13 + 6], f.lignes.length, f.lignes[13][0]],
    ['B0012', 'Bât. B', '⚠ sans heures', 'S47 · 16/11', ['16', '17', '18', '19', '20'], 'P', 14, '➕'], 'comme le planning 1.11 la dessinait');
  egal([p.ctx.pagAncienne_(sh), p.ctx.paDisposition_(f.lignes), p.ctx.pagAJour_(p.ss).ok], [true, false, false]);
  p.g.journal.length = 0;
  p.calculer();                                                    // le premier dessin du planning 1.12
  const l = f.lignes;
  egal([p.ctx.pagAncienne_(sh), p.ctx.pagAJour_(p.ss).ok], [false, true]);
  egal([l[8].slice(0, 12), l[8].indexOf('Alerte')], [p.ctx.lire('PA_TITRES'), -1]);
  egal([p.ligne('B0012'), p.ligne('B0103'), l[13][0], l.length], [11, 13, '➕', 14]);
  egal(p.gauche('B0012'), ['Franck', 'LES TILLEULS', 'Huisseries', 'Bât. B', 'S48', '', 'B0012', 'P', 21, 3, 2, '']);
  // l'alerte est redevenue la note de la case « N° », orange ; la ligne « ➕ » a son aide et ses listes de choix
  egal([p.de('B0103', 'colAlerte'), p.orange('B0103'), p.de('B0012', 'colAlerte'), p.orange('B0012'), p.note(14), p.pa().validations.length], ['⚠ sans heures', true, '', false, p.ctx.lire('PA_BROUILLON_AIDE'), 3]);
  // les jours ont glissé d'une colonne vers la gauche : la 13e colonne est le premier lundi, et rien ne dépasse à droite
  egal([l[1].slice(11, 13), l[2].slice(11, 17), l[3].slice(11, 17)], [['', 'S47 · 16/11'], ['', '16', '17', '18', '19', '20'], ['', 'L', 'M', 'M', 'J', 'V']]);
  egal([f.maxColonnes, Math.max.apply(null, l.map(x => x.length))], [132, 132], 'la 133e colonne (le dernier vendredi de l’ancienne grille) est retirée');
  egal([p.caseDe('B0012', '2026-11-24'), p.fond('B0012', '2026-11-24'), p.caseDe('B0012', '2026-11-26'), p.cases('2026-S48', 'Paul M.')[1]], ['P', '#BDD7EE', '', BLOC]);
  egal([p.charge('Paul M.', '2026-11-23'), p.charge('Thomas R.', '2026-11-23'), p.temoin()], ['1/5', '0/5', 'Rien à signaler.']);
  // la présentation est rejouée (pagPresenter_(sh, true)) : les 12 largeurs de gauche, les jours à 26, 12 colonnes figées, les chiffres en 8
  const largeurs = []; for (let c = 1; c <= 12; c++) largeurs.push(f.largeurs[c]);
  egal([largeurs, f.largeurs[13], f.largeurs[132], f.texteBrut['10:' + p.G.colFaite], f.texteBrut['10:132'], f.tailles['10:6'], f.tailles['11:2']], [p.ctx.lire('PA_LARGEURS'), 26, 26, true, true, 8, 9]);
  assert.ok(p.g.journal.some(x => x[0] === 'Sheet' && x[1] === 'setFrozenColumns' && x[2] === 12), 'les 12 colonnes de gauche sont figées');
  egal(p.erreurs(), []);
  // le dessin suivant n'y revient pas : rien n'est réécrit
  const ecritures = f.ecritures; p.g.journal.length = 0;
  p.calculer();
  egal([f.ecritures, p.g.journal.some(x => x[1] === 'setFrozenColumns'), p.g.journal.some(x => x[1] === 'setNotes')], [ecritures, false, false]);
  // les constantes des élargissements « d'une version d'avant » n'existent plus
  ['PA_LARGEUR_DESIGNATION_AVANT', 'PA_LARGEUR_ALERTE_AVANT', 'PA_LARGEUR_GARS_AVANT'].forEach(nom => assert.throws(() => p.ctx.lire(nom), /is not defined/, nom));
});
test('(1.12) une frappe dans une grille restée dans la disposition du planning 1.11 : refusée et dite (« retape ta saisie »), rien n’est écrit nulle part — ni dans la semaine, ni dans SÉRIES —, la grille est refaite', () => {
  const p = installe(), sh = p.ss.getSheetByName(PA);
  remettreEn111(p);
  // une initiale dans la case du mercredi 25/11, là où elle était dans l'ancienne grille (une colonne plus à droite)
  const lig = p.ligne('B0012'), col = p.col('2026-11-25') + 1;
  egal(String(p.pa().lignes[2][col - 1]), '25', 'l’ancienne colonne du 25');
  p.g.journal.length = 0;
  sh.getRange(lig, col).setValue('t'); p.ctx.onEdit({ range: sh.getRange(lig, col), source: p.ss, value: 't' });
  assert.ok(p.toasts().length === 1 && /L’onglet vient d’être remis à jour.*retape ta saisie/.test(p.toasts()[0]), j(p.toasts()));
  egal([p.cases('2026-S48', 'Thomas R.'), p.serie('B0012')[4], p.mem(), file(p).length], [['', '', '', '', ''], 'à planifier', [], 0]);
  egal([p.pa().lignes[8].slice(0, 12), p.ligne('B0012'), p.caseDe('B0012', '2026-11-25'), p.caseDe('B0012', '2026-11-26'), p.caseDe('B0012', '2026-11-23'), p.pa().lignes[13][0]], [p.ctx.lire('PA_TITRES'), 11, '', '', '', '➕'], 'la grille est refaite, la frappe n’y reste pas');
  // l'ancienne colonne « Alerte » (la 13e) est aujourd'hui le premier lundi : un texte tapé là ne devient pas un placement ; un délai tapé à gauche non plus
  const q = installe(), shq = q.ss.getSheetByName(PA);
  remettreEn111(q);
  q.g.journal.length = 0;
  const x = shq.getRange(q.ligne('B0012'), 13); x.setValue('p'); q.ctx.onEdit({ range: x, source: q.ss, value: 'p' });
  assert.ok(/L’onglet vient d’être remis à jour.*retape ta saisie/.test(q.toasts()[0] || ''), j(q.toasts()));
  egal([q.serie('B0012')[4], q.mem(), q.cases('2026-S47', 'Paul M.'), q.caseDe('B0012', '2026-11-16')], ['à planifier', [], ['', '', '', '', ''], '']);
  const r = installe(), shr = r.ss.getSheetByName(PA);
  remettreEn111(r);
  r.g.journal.length = 0;
  const y = shr.getRange(r.ligne('B0012'), r.G.colDelai); y.setValue(50); r.ctx.onEdit({ range: y, source: r.ss, value: '50' });
  assert.ok(/L’onglet vient d’être remis à jour.*retape ta saisie/.test(r.toasts()[0] || ''), j(r.toasts()));
  egal([r.serie('B0012')[3], r.de('B0012', 'colDelai')], ['2026-S48', 'S48']);
  egal([p.erreurs(), q.erreurs(), r.erreurs()], [[], [], []]);
});
test('(1.12) l’ancienne disposition et le programme de PUBLICATION : il ne dessine pas (il rend « attend »), ne touche ni aux cases ni à la présentation ; le planning refait la grille, puis la publication dessine de nouveau', () => {
  const p = installe();
  p.frappe('B0012', '2026-11-24', 'p');
  const f = remettreEn111(p), [pub, g2] = publication(p);
  assert.ok(typeof pub.pubNuit_ === 'function' && typeof p.ctx.pubNuit_ === 'undefined', 'la fonction pubNuit_ n’existe que dans le programme de publication');
  const avant = j(f.lignes), ecritures = f.ecritures, fonds = j(f.fonds);
  let rendu = 'pas appelée';
  const dessiner = pub.pagDessiner_; pub.pagDessiner_ = function () { rendu = dessiner.apply(this, arguments); return rendu; };
  // le calcul de nuit, puis le passage des 10 minutes
  const nuit = pub.srgCalculer_(p.ss, '2026-11-19', { masquer: true });
  egal(rendu, { ecrit: false, attend: true });
  egal([nuit.dessin, j(f.lignes) === avant, f.ecritures, j(f.fonds) === fonds, f.maxColonnes, f.largeurs[13], j(f.notes)], [false, true, ecritures, true, 133, 200, '{}'], 'rien n’est écrit, rien n’est présenté de nouveau');
  rendu = 'pas appelée';
  const dit = pub.pubAtelier_(p.ss, { semaines: {}, echecs: {} });
  egal([rendu, j(f.lignes) === avant, f.ecritures, pub.pagAncienne_(p.ss.getSheetByName(PA))], [{ ecrit: false, attend: true }, true, ecritures, true]);
  egal(g2.journal.filter(x => x[0] === 'console').map(x => x[2]), [], 'attendre le programme du planning n’est pas une panne : ' + dit);
  // le programme du planning passe : la grille est refaite…
  p.calculer();
  egal([f.lignes[8].slice(0, 12), p.ligne('B0012'), p.caseDe('B0012', '2026-11-24'), f.maxColonnes], [p.ctx.lire('PA_TITRES'), 11, 'P', 132]);
  // … et le programme de publication la dessine de nouveau (une série arrivée par l'appli)
  p.series.lignes.push(SERIE('B0104', 'LES TILLEULS', 'Plinthes', '2026-S49'));
  rendu = 'pas appelée';
  assert.ok(/prévision redessinée \(1 série\(s\) arrivée\(s\) : B0104\)/.test(pub.pubAtelier_(p.ss, { semaines: {}, echecs: {} })));
  egal([rendu.ecrit, rendu.attend, p.ligne('B0104') > 0, pub.pagAJour_(p.ss).ok, p.pa().lignes[p.pa().lignes.length - 1][0]], [true, undefined, true, true, '➕']);
  egal([p.erreurs(), g2.journal.filter(x => x[0] === 'console').map(x => x[2])], [[], []]);
});
test('(1.11) la grille est-elle à jour (pagAJour_) ? Elle compare aussi le type, la précision et la date « Faite » ; une série faite depuis plus de 15 jours encore dessinée : pas à jour', () => {
  const p = installe(), aJour = () => p.ctx.pagAJour_(p.ss).ok;
  egal(aJour(), true);
  // le type, puis la précision, changés dans SÉRIES sans frappe (par l'appli)
  p.serie('B0103')[2] = 'Plinthes';
  egal(aJour(), false, 'le type a changé');
  p.calculer();
  egal([aJour(), p.de('B0103', 'colType')], [true, 'Plinthes']);
  p.serie('B0103')[25] = 'Bât. C';
  egal(aJour(), false, 'la précision a changé');
  p.calculer();
  egal([aJour(), p.de('B0103', 'colDesignation')], [true, 'Bât. C']);
  // la précision au-delà de ce que la grille montre (80 caractères) : la grille n'a pas à être redessinée
  p.serie('B0103')[25] = 'x'.repeat(80); p.calculer();
  p.serie('B0103')[25] = 'x'.repeat(80) + ' et la suite';
  egal(aJour(), true);
  // « Faite le » rempli par l'appli : le calcul doit passer ; puis la date change
  p.serie('B0103')[14] = new Date(2026, 10, 18);
  egal(aJour(), false, '« Faite le » rempli, la série n’est pas encore « faite »');
  p.calculer();
  egal([aJour(), p.serie('B0103')[4], p.de('B0103', 'colFaite')], [true, 'faite', '18/11']);
  p.serie('B0103')[14] = new Date(2026, 10, 17);
  egal(aJour(), false, 'la date « Faite » a changé');
  p.calculer();
  egal([aJour(), p.de('B0103', 'colFaite')], [true, '17/11']);
  // le programme de publication dit la même chose (il a sa propre date du jour)
  const [pub] = publication(p);
  egal(pub.pagAJour_(p.ss).ok, true);
  // vendredi 04/12 : la série faite le 17/11 (plus de 15 jours) est encore dessinée → pas à jour ; redessinée : elle est partie
  p.g.maintenant = Date.UTC(2026, 11, 4, 8, 0);
  egal(aJour(), false);
  p.calculer();
  egal([aJour(), p.ligne('B0103'), p.erreurs()], [true, 0, []]);
});
test('(1.11) pagAJour_ reconnaît la ligne des titres à TOUS ses titres : un seul titre différent, et la grille n’est plus « à jour »', () => {
  const p = installe(), l = p.pa().lignes[p.ligTitres() - 1], T = p.ctx.lire('PA_TITRES');
  egal([p.ctx.pagAJour_(p.ss).ok, l.slice(0, 12)], [true, T]);
  const pasVus = [];
  T.forEach((titre, k) => { l[k] = titre + ' (avant)'; if (p.ctx.pagAJour_(p.ss).ok) pasVus.push((k + 1) + ' « ' + titre + ' »'); l[k] = titre; });
  egal(pasVus, [], 'colonnes dont le titre changé n’est pas vu');
  egal(p.ctx.pagAJour_(p.ss).ok, true);
});

// ══════════════════════════════════════════════════════════
console.log('\nPlanning 1.11 — une série tapée dans la grille (« ok » sur la ligne « ➕ ») ; « Faite le » en 9e colonne de SÉRIES');
const brouillon111 = p => {
  const sh = p.ss.getSheetByName(PA), G = p.G;
  const lb = () => p.pa().lignes.findIndex(x => String(x[0]).indexOf('➕') === 0) + 1;
  const taper = (colonne, v, ligne) => { p.g.journal.length = 0; const x = sh.getRange(ligne || lb(), colonne); x.setValue(v); p.ctx.onEdit({ range: x, source: p.ss, value: String(v) }); return p.toasts(); };
  const remplir = (chantier, type, designation, delai, heures) => { taper(G.colChantier, chantier); taper(G.colType, type); if (designation) taper(G.colDesignation, designation); if (delai) taper(G.colDelai, delai); if (heures) taper(G.colHeures, heures); };
  const attente = () => p.series.lignes.filter(r => String(r[0]).indexOf('⏳') === 0);
  return { sh, G, lb, taper, remplir, attente };
};

test('(1.11) « ok » dans « N° » de la ligne « ➕ » : UNE ligne est ajoutée dans SÉRIES (étiquette « ⏳ », référence « PLN- », état vide), le brouillon est vidé, la série attend dans la grille ; jamais de numéro donné par le planning', () => {
  const p = installe(), b = brouillon111(p), G = b.G;
  const avant = p.series.lignes.length;
  egal([p.ctx.lire('SR_ATTENTE'), p.ctx.lire('SR_REF_PLANNING')], [p.ctx.lire('PA_ATTENTE'), p.ctx.lire('PA_REF_PLANNING')], 'les deux fichiers parlent de la même étiquette');
  b.remplir('les lilas', 'plin', 'Bât. A, RDC', '50', 12);
  egal(p.series.lignes.length, avant, 'tant que « ok » n’est pas tapé, rien n’est créé');
  const dit = b.taper(G.colNumero, 'ok');
  assert.ok(/^Série ajoutée : LES LILAS — Plinthes — Bât\. A, RDC\. Son numéro arrive tout seul, en 10 à 20 minutes/.test(dit[0]), j(dit));
  egal(p.series.lignes.length, avant + 1);
  const l = p.series.lignes[p.series.lignes.length - 1];
  egal([/^⏳[0-9a-f]{4}$/.test(l[0]), l[1], l[2], l[3], l[4], /^Planning \(tapée le 19\/11\/2026\)$/.test(l[12]), /^PLN-[0-9a-f-]{20,}$/.test(l[16]), l[18], l[20], l[31], l[25]],
    [true, 'LES LILAS', 'Plinthes', '2026-S50', '', true, true, '', '', 12, 'Bât. A, RDC']);      // (planning 1.16) les heures vont dans AF
  // dans la grille : la série attend dans le groupe de son type (1.23 : « PLINTHES », entre les huisseries et les étagères) ; « ➕ » est vide de nouveau
  const lignes = p.pa().lignes, la = lignes.findIndex(x => String(x[G.colNumero - 1]).indexOf('⏳') === 0) + 1;
  egal([la, b.lb(), lignes[la - 1].slice(1, 5), lignes[la - 1][G.colHeures - 1], p.note(la)], [13, lignes.length, ['LES LILAS', 'Plinthes', 'Bât. A, RDC', 'S50'], 12, p.ctx.lire('PA_ATTENTE_AIDE')]);
  egal(lignes[b.lb() - 1].slice(0, 12), ['➕', '', '', '', '', '', '', '', '', '', '', '']);
  // « ok » encore, sur le brouillon vide : refusé, rien de créé
  assert.ok(/Série pas créée : remplis au moins le chantier et le type/.test(b.taper(G.colNumero, 'ok')[0]), j(p.toasts()));
  egal([p.series.lignes.length, p.pa().lignes[b.lb() - 1][G.colNumero - 1]], [avant + 1, ''], 'le « ok » refusé est effacé');
  // la même série une seconde fois : refusée
  b.remplir('LES LILAS', 'Plinthes', 'Bât. A, RDC');
  assert.ok(/est déjà plus haut dans la grille/.test(b.taper(G.colNumero, 'ok')[0]), j(p.toasts()));
  egal(p.series.lignes.length, avant + 1);
  // un calcul, « Vérifier l'atelier » : la ligne attend toujours, sans remarque « n'est pas un numéro », et c'est dit
  const v = p.ctx.plgVerifierAtelier_(p.ss);
  assert.ok(!/n’est pas un numéro de série/.test(j(v)), j(v.remarques));
  assert.ok(/1 série\(s\) tapée\(s\) dans PRÉVISION ATELIER attendent leur numéro \(le serveur/.test(j(v)), j(v).slice(0, 600));
  egal(b.attente().length, 1);
  // (planning 1.17, demande de Franck du 15/12) son délai se modifie pendant qu'elle attend ; son chantier, non
  b.taper(G.colDelai, '51', la);
  egal(l[3], '2026-S51');
  assert.ok(/seuls le conducteur, la désignation, le délai, la quantité et les heures/.test(b.taper(G.colChantier, 'LES TILLEULS', la)[0]), j(p.toasts()));
  egal(l[1], 'LES LILAS');
  // LE SERVEUR DE L'APPLI donne le numéro (il écrit « N° » et l'état) : la série devient une série comme les autres
  l[0] = 'B0200'; l[4] = 'à planifier'; l[12] = 'Planning';
  p.calculer();
  egal([p.ligne('B0200') > 0, p.de('B0200', 'colChantier'), p.de('B0200', 'colType'), p.de('B0200', 'colHeures'), b.attente().length], [true, 'LES LILAS', 'Plinthes', 12, 0]);
  egal(p.erreurs(), []);
});

test('(1.11) « ok » refusé, rien n’est créé : type inconnu, texte qui correspond à plusieurs chantiers, délai ou heures illisibles ; 20 séries en attente au plus', () => {
  const p = installe(), b = brouillon111(p), G = b.G;
  const avant = p.series.lignes.length;
  const essai = (chantier, type, delai, heures) => { b.remplir(chantier, type, '', delai, heures); const d = b.taper(G.colNumero, 'ok'); b.taper(G.colDelai, ''); b.taper(G.colHeures, ''); return d[0] || ''; };
  assert.ok(/« LES » correspond à plusieurs chantiers/.test(essai('LES', 'Plinthes')), j(p.toasts()));
  assert.ok(/« Type inventé » n’est pas dans la liste des types de série/.test(essai('LES LILAS', 'Type inventé')), j(p.toasts()));
  assert.ok(/le délai n’est pas une semaine/.test(essai('LES LILAS', 'Plinthes', 'bientôt')), j(p.toasts()));
  assert.ok(/les heures ne sont pas un nombre/.test(essai('LES LILAS', 'Plinthes', '', 'beaucoup')), j(p.toasts()));
  egal(p.series.lignes.length, avant);
  // le plafond
  for (let i = 1; i <= 20; i++) { b.remplir('LES LILAS', 'Plinthes', 'zone ' + i); b.taper(G.colNumero, 'ok'); }
  egal(b.attente().length, 20);
  b.remplir('LES LILAS', 'Plinthes', 'zone 21');
  assert.ok(/20 séries attendent déjà leur numéro/.test(b.taper(G.colNumero, 'ok')[0]), j(p.toasts()));
  egal([b.attente().length, new Set(b.attente().map(r => r[0])).size, new Set(b.attente().map(r => r[16])).size], [20, 20, 20], 'vingt étiquettes et vingt références différentes');
});

test('(1.11) une série qui attend son numéro s’annule en effaçant son « ⏳ » dans N° (pas son chantier) : sa ligne de SÉRIES passe « annulée » (jamais supprimée), elle quitte la grille', () => {
  const p = installe(), b = brouillon111(p), G = b.G;
  b.remplir('LES TILLEULS', 'Huisseries', 'Bât. C');
  b.taper(G.colNumero, 'ok');
  const n = p.series.lignes.length, la = p.pa().lignes.findIndex(x => String(x[G.colNumero - 1]).indexOf('⏳') === 0) + 1;
  // le chantier effacé n'annule rien (juste après « ok », cette ligne est à la place exacte du brouillon)
  assert.ok(/seuls le conducteur, la désignation, le délai, la quantité et les heures se tapent/.test(b.taper(G.colChantier, '', la)[0]), j(p.toasts()));
  egal([p.series.lignes[n - 1][4], p.pa().lignes[la - 1][G.colChantier - 1]], ['', 'LES TILLEULS']);
  const dit = b.taper(G.colNumero, '', la);
  assert.ok(/^Série annulée \(elle n’aura pas de numéro\) : LES TILLEULS — Huisseries — Bât\. C\.$/.test(dit[0]), j(dit));
  const l = p.series.lignes[n - 1];
  egal([p.series.lignes.length, l[4], /^Annulée avant son numéro, dans PRÉVISION ATELIER \(19\/11\)$/.test(l[15]), p.pa().lignes.some(x => String(x[G.colNumero - 1]).indexOf('⏳') === 0)], [n, 'annulée', true, false]);
  const v = p.ctx.plgVerifierAtelier_(p.ss);
  assert.ok(!/attendent leur numéro|n’est pas un numéro de série/.test(j(v)), j(v).slice(0, 500));
});

// « Faite le » : le serveur signe sa version (case B4 de RÉGLAGES ATELIER), la publication signe la sienne (onglet mémoire)
const signer111 = (p, serveur) => {
  if (serveur) p.ss.getSheetByName('RÉGLAGES ATELIER').getRange(4, 1, 1, 2).setValues([['Serveur de l’appli (version, écrite par l’appli)', serveur]]);
  p.ss.getSheetByName(MEM).getRange(1, p.ctx.lire('PA_M').colVersion).setValue(p.ctx.lire('PL_VERSION') + ' — signé pour le test');
};
test('(1.11) « Faite le » passe en 9e colonne de SÉRIES à « Vérifier l’atelier », seulement quand le serveur a signé v11.12 : deux déplacements de colonne, une copie cachée, tout le programme suit ; et le retour arrière', () => {
  const p = installe(), sr = p.series;
  const titres0 = sr.lignes[0].slice(0, 18), b50 = () => sr.lignes.find(r => r[0] === 'B0050');
  const date50 = b50()[14];
  assert.ok(date50 instanceof Date, 'B0050 est faite : sa date est en 15e colonne');
  // le serveur n'a pas signé (ou une version d'avant) : rien ne bouge, et c'est dit
  signer111(p, '');
  let v = j(p.ctx.plgVerifierAtelier_(p.ss));
  assert.ok(/« Faite le » reste en 15e colonne de SÉRIES pour l’instant : le serveur de l’appli n’a pas encore signé sa version 11\.12/.test(v), v.slice(0, 700));
  signer111(p, 'v11.11');
  p.ctx.plgVerifierAtelier_(p.ss);
  egal([sr.lignes[0].slice(0, 18), p.ctx.lire('SR_C').faiteLe, p.g.noms('PLANNING').filter(n => /copie|ESSAI/.test(n))], [titres0, 15, []]);
  // signé : l'échange
  signer111(p, 'v11.12');
  v = j(p.ctx.plgVerifierAtelier_(p.ss));
  assert.ok(/« Faite le » est maintenant juste avant les cases de commande \(9e colonne\)\. L’onglet d’avant est gardé dans la copie cachée « SÉRIES copie 2026-11-19 »/.test(v), v.slice(0, 900));
  const attendu = titres0.slice(); attendu[8] = titres0[14]; attendu[14] = titres0[8];
  egal(sr.lignes[0].slice(0, 18), attendu, 'seules les colonnes 9 et 15 ont changé de place');
  egal([b50()[8] instanceof Date && b50()[8].getTime() === date50.getTime(), b50()[14], p.ctx.lire('SR_C').faiteLe, p.ctx.lire('SR_C').materiaux], [true, '', 9, 15]);
  const copie = p.g.onglet('PLANNING', 'SÉRIES copie 2026-11-19');
  egal([!!copie.cache, copie.lignes[0].slice(0, 18), p.g.noms('PLANNING').some(n => /ESSAI/.test(n))], [true, titres0, false], 'la copie garde l’onglet d’avant ; l’onglet d’essai est supprimé');
  egal(p.g.journal.filter(x => x[1] === 'moveColumns').length >= 4, true, 'essayé sur un brouillon, puis fait sur SÉRIES');
  // relancé : rien de plus
  v = j(p.ctx.plgVerifierAtelier_(p.ss));
  assert.ok(!/Faite le/.test(v.replace(/Faite le »? ?n’est pas une date/g, '')) || !/déplac|reste en 15e/.test(v), v.slice(0, 500));
  egal([sr.lignes[0].slice(0, 18), p.g.noms('PLANNING').filter(n => /copie/.test(n)).length], [attendu, 1]);
  // TOUT LE PROGRAMME SUIT : « Faite ✎ » tapée dans la grille écrit en 9e colonne ; la série se grise ; effacée : rouverte
  egal(taperGauche(p, 'B0012', 'colFaite', 'x'), []);
  const b12 = sr.lignes.find(r => r[0] === 'B0012');
  egal([b12[8] instanceof Date, b12[14], b12[4], p.de('B0012', 'colFaite')], [true, '', 'faite', '19/11']);
  egal(taperGauche(p, 'B0012', 'colFaite', ''), []);
  egal([b12[8], b12[4] !== 'faite', p.de('B0012', 'colFaite')], ['', true, '']);
  // … une date tapée dans la 9e colonne de SÉRIES ferme la série
  const lig = sr.lignes.indexOf(b12) + 1, sh = p.ss.getSheetByName('SÉRIES');
  sh.getRange(lig, 9).setValue(new Date(2026, 10, 18)); p.ctx.onEdit({ range: sh.getRange(lig, 9), source: p.ss });
  egal([b12[4], p.de('B0012', 'colFaite')], ['faite', '18/11']);
  egal(p.erreurs(), []);
  // LE RETOUR ARRIÈRE (lancé dans l'éditeur) : comme avant, avec une seconde copie
  const dit = p.ctx.remettreFaiteLeEnColonne15();
  assert.ok(/« Faite le » est revenue à sa place d’avant \(15e colonne\)/.test(dit), dit);
  const r12 = sr.lignes.find(r => r[0] === 'B0012');      // (les lignes ont été refaites par le déplacement)
  egal([sr.lignes[0].slice(0, 18), r12[14] instanceof Date, r12[8], p.ctx.lire('SR_C').faiteLe, p.g.noms('PLANNING').filter(n => /copie/.test(n)).length], [titres0, true, '', 15, 2]);
  assert.ok(/déjà en 15e colonne/.test(p.ctx.remettreFaiteLeEnColonne15()));
});

test('(1.11) l’échange est refusé sans rien changer si le déplacement d’une colonne ne fait pas ce qui est prévu (essai sur un brouillon), ou si les titres des colonnes 9 et 15 ne sont pas ceux attendus', () => {
  const p = installe(), sr = p.series;
  signer111(p, 'v11.12');
  const titres0 = sr.lignes[0].slice(0, 18);
  // un Google où moveColumns ne fait rien
  const vrai = p.ss.getSheetByName('SÉRIES').moveColumns;
  p.g.sansDeplacement = true;
  let v = j(p.ctx.srgEchanger_(p.ss, '2026-11-19', 'aller'));
  assert.ok(/n’a pas donné le résultat attendu/.test(v), v);
  egal([sr.lignes[0].slice(0, 18), p.g.noms('PLANNING').filter(n => /copie|ESSAI/.test(n))], [titres0, []]);
  p.g.sansDeplacement = false;
  assert.ok(typeof vrai === 'function');
  // un titre changé à la main
  sr.lignes[0][8] = 'Ma colonne';
  v = j(p.ctx.srgEchanger_(p.ss, '2026-11-19', 'aller'));
  assert.ok(/les colonnes 9 et 15 ne portent pas les titres attendus/.test(v), v);
  egal([sr.lignes[0][8], sr.lignes[0][14] === titres0[14], p.g.noms('PLANNING').filter(n => /copie|ESSAI/.test(n))], ['Ma colonne', true, []]);
});

// ── après la relecture indépendante du 11/12/2026
test('(1.11, relecture) un échange arrêté À MOITIÉ (le premier déplacement fait, pas le second) : le programme ne lit plus et n’écrit plus SÉRIES ; « Vérifier l’atelier » finit le déplacement', () => {
  const p = installe(), sr = p.series, sh = p.ss.getSheetByName('SÉRIES');
  signer111(p, 'v11.12');
  const titres0 = sr.lignes[0].slice(0, 18);
  sh.moveColumns(sh.getRange(1, 15, 1, 1), 9);      // comme si Google avait lâché entre les deux déplacements
  egal([p.ctx.srEtatColonnes_(sr.lignes[0]), p.ctx.srgRegistre_(p.ss)], ['moitie', null]);
  // une frappe dans SÉRIES (l'état) n'écrit rien nulle part
  const avant = j(sr.lignes), b12 = sr.lignes.findIndex(r => r[0] === 'B0012') + 1;
  sh.getRange(b12, 5).setValue('faite'); p.ctx.onEdit({ range: sh.getRange(b12, 5), source: p.ss, value: 'faite' });
  sh.getRange(b12, 5).setValue(JSON.parse(avant)[b12 - 1][4]);
  egal(j(sr.lignes), avant, 'aucune date, aucune remarque écrite dans une colonne décalée');
  // un Google qui refuse encore : on s'arrête là, et c'est dit
  p.g.sansDeplacement = true;
  let v = p.ctx.plgVerifierAtelier_(p.ss);
  egal([v.ok, /ne sont pas dans un ordre connu/.test(v.message), /s’est arrêté en route/.test(j(v.remarques)), j(sr.lignes)], [false, true, true, avant]);
  // … puis il répond : le second déplacement seul est fait
  p.g.sansDeplacement = false;
  v = j(p.ctx.plgVerifierAtelier_(p.ss));
  assert.ok(/resté à moitié fait, est terminé : elle est en 9e colonne/.test(v), v.slice(0, 600));
  const attendu = titres0.slice(); attendu[8] = titres0[14]; attendu[14] = titres0[8];
  egal([sr.lignes[0].slice(0, 18), p.ctx.srEtatColonnes_(sr.lignes[0]), p.ctx.lire('SR_DISPO').bloque, !!p.ctx.srgRegistre_(p.ss)], [attendu, 'neuve', false, true]);
  egal([sr.cachees.indexOf(9) < 0, sr.cachees.indexOf(15) > -1], [true, true], '« Faite le » est montrée, « Matériaux » cachée');
});

test('(1.11, relecture) après un échange réussi : « Faite le » montrée, « Matériaux » cachée ; le RETOUR ARRIÈRE TIENT : « Vérifier l’atelier » ne refait pas l’échange tant que la case C4 de RÉGLAGES ATELIER n’est pas effacée', () => {
  const p = installe(), sr = p.series, re = p.ss.getSheetByName('RÉGLAGES ATELIER');
  signer111(p, 'v11.12');
  const titres0 = sr.lignes[0].slice(0, 18);
  p.ctx.plgVerifierAtelier_(p.ss);
  egal([p.ctx.lire('SR_C').faiteLe, sr.cachees.indexOf(9) < 0, sr.cachees.indexOf(15) > -1], [9, true, true]);
  const dit = p.ctx.remettreFaiteLeEnColonne15();
  assert.ok(/revenue à sa place d’avant \(15e colonne\).*Elle y restera/.test(dit), dit);
  egal([sr.lignes[0].slice(0, 18), re.getRange(4, 3).getValue(), re.getRange(4, 2).getValue()], [titres0, p.ctx.lire('SR_RESTER'), 'v11.12'], 'la version signée par le serveur est toujours là');
  let v = j(p.ctx.plgVerifierAtelier_(p.ss));
  assert.ok(/« Faite le » reste en 15e colonne de SÉRIES : tu l’y as remise \(retour arrière\)\. Pour la redéplacer : efface la case C4 de RÉGLAGES ATELIER/.test(v), v.slice(0, 700));
  egal([sr.lignes[0].slice(0, 18), p.ctx.lire('SR_C').faiteLe], [titres0, 15]);
  re.getRange(4, 3).setValue('');
  v = j(p.ctx.plgVerifierAtelier_(p.ss));
  assert.ok(/« Faite le » est maintenant juste avant les cases de commande/.test(v), v.slice(0, 700));
  egal(p.ctx.lire('SR_C').faiteLe, 9);
});

test('(1.11, relecture) une ligne « ⏳ » refusée par le serveur, ou qui attend depuis la veille : la colonne Alerte de la grille le dit ; une désignation qui commence par « = » n’est jamais une formule', () => {
  const p = installe(), b = brouillon111(p), G = b.G;
  b.remplir('LES LILAS', 'Plinthes', '=+ Bât. A');
  b.taper(G.colNumero, 'ok');
  const l = p.series.lignes[p.series.lignes.length - 1];
  egal(l[25], 'Bât. A');
  const alerte = () => { p.calculer(); const i = p.pa().lignes.findIndex(r => String(r[G.colNumero - 1]).indexOf('⏳') === 0); return p.note(i + 1); };
  egal(alerte(), p.ctx.lire('PA_ATTENTE_AIDE'));
  l[15] = 'Numéro refusé : le type « Plinthes » n’est pas dans la liste des types.';
  assert.ok(/^⚠ Numéro refusé : le type « Plinthes » n’est pas dans la liste des types\. Corrige-la dans SÉRIES .*efface son « ⏳ » dans N°/.test(alerte()), alerte());
  l[15] = ''; l[12] = 'Planning (tapée le 18/11/2026)';
  assert.ok(/^⚠ attend son numéro depuis le 18\/11 : essaie le bouton « Numéroter… »/.test(alerte()), alerte());
});

test('(1.12) un chantier hors liste (SAV, travail ponctuel) tapé sur la ligne « ➕ » : accepté tel quel, sans numéro de chantier, avec un petit avertissement ; un texte qui correspond à PLUSIEURS chantiers reste refusé', () => {
  const p = installe(), b = brouillon111(p), G = b.G, avant = p.series.lignes.length;
  b.remplir('  SAV   appartement 12 ', 'Plinthes', 'porte de placard', 'S50', 3);
  const dit = b.taper(G.colNumero, 'ok');
  assert.ok(dit.length === 1 && /« SAV appartement 12 » n’est pas dans la liste des chantiers : gardé tel quel, sans numéro de chantier/.test(dit[0]), j(dit));
  const l = p.series.lignes[p.series.lignes.length - 1];
  egal([p.series.lignes.length, l[1], l[2], l[3], String(l[0]).indexOf('⏳'), String(l[16]).indexOf('PLN-')], [avant + 1, 'SAV appartement 12', 'Plinthes', '2026-S50', 0, 0]);
  const la = p.pa().lignes.findIndex(x => String(x[G.colNumero - 1]).indexOf('⏳') === 0) + 1;
  egal(p.pa().lignes[la - 1].slice(0, 5), ['', 'SAV appartement 12', 'Plinthes', 'porte de placard', 'S50'], 'dans la grille : pas de conducteur (le chantier n’est pas dans LISTES)');
  // un chantier de la liste : aucun avertissement
  b.remplir('les lilas', 'Plinthes');
  assert.ok(!/gardé tel quel/.test(b.taper(G.colNumero, 'ok')[0]), j(p.toasts()));
  // un texte qui correspond à plusieurs chantiers : refusé, comme avant ; une formule n'est jamais gardée
  b.remplir('LES', 'Plinthes');
  assert.ok(/« LES » correspond à plusieurs chantiers/.test(b.taper(G.colNumero, 'ok')[0]), j(p.toasts()));
  b.remplir('=SOMME(A1)', 'Plinthes'); b.taper(G.colNumero, 'ok');
  egal([p.series.lignes.length, p.series.lignes[p.series.lignes.length - 1][1]], [avant + 3, 'SOMME(A1)']);
  egal(p.erreurs(), []);
});
test('(1.16) « Heures ✎ » : tapées, elles l’emportent sur la fiche sans l’effacer ; effacées, les heures de la fiche reviennent ; la quantité tapée ne change rien aux heures', () => {
  const p = installe(), G = p.G;
  egal(p.series.lignes[0].slice(30, 33), p.ctx.lire('SR_Q_TITRES'), 'AE, AF et AG (1.18) posées à l’installation');
  p.serie('B0012')[18] = 20; p.calculer();
  egal(p.de('B0012', 'colHeures'), 20, 'les heures de la fiche');
  egal(taperGauche(p, 'B0012', 'colHeures', 7.5), []);
  egal([p.serie('B0012')[31], p.serie('B0012')[18], p.de('B0012', 'colHeures')], [7.5, 20, 7.5]);
  egal(taperGauche(p, 'B0012', 'colQte', 40), []);
  egal(p.de('B0012', 'colHeures'), 7.5, 'la quantité tapée ne recalcule rien');
  egal(taperGauche(p, 'B0012', 'colHeures', ''), []);
  egal([p.serie('B0012')[31] || '', p.serie('B0012')[18], p.de('B0012', 'colHeures')], ['', 20, 20], 'effacées : la fiche revient');
  // une ancienne correction (planning 1.9 à 1.15, écrite sur la fiche avec « calcul : fiche ») reste comptée telle quelle
  p.serie('B0103')[18] = 6; p.serie('B0103')[20] = 'fiche'; p.calculer();
  egal(p.de('B0103', 'colHeures'), 6);
  egal(p.erreurs(), []);
});
test('(1.15) « Qté ✎ » : un nombre seul, écrit dans la colonne AE de SÉRIES ; il remplace à l’écran la quantité de la fiche sans l’effacer ; vidé, la fiche revient ; aucun calcul d’heures ; aussi sur la ligne « ➕ »', () => {
  const p = installe(), G = p.G;
  p.ctx.plgVerifierAtelier_(p.ss);
  egal([p.series.lignes[0][30], p.ctx.lire('PA_TITRES')[G.colQte - 1]], [p.ctx.lire('SR_Q_TITRE'), 'Qté ✎'], 'la colonne AE est posée par « Vérifier l’atelier »');
  p.serie('B0012')[19] = '8x90 + 4x68'; p.calculer();
  const heures = p.de('B0012', 'colHeures');
  egal(p.de('B0012', 'colQte'), 12, 'la quantité de la fiche');
  egal(taperGauche(p, 'B0012', 'colQte', 28), []);
  egal([p.serie('B0012')[30], p.serie('B0012')[19], p.de('B0012', 'colQte'), p.de('B0012', 'colHeures')], [28, '8x90 + 4x68', 28, heures], 'la fiche n’est pas touchée ; les heures non plus');
  egal(taperGauche(p, 'B0012', 'colQte', ''), []);
  egal([p.serie('B0012')[30] || '', p.de('B0012', 'colQte'), p.de('B0012', 'colHeures')], ['', 12, heures], 'vidée : la quantité de la fiche revient');
  assert.ok(/« 8x90 » n’est pas une quantité \(attendu : un nombre seul, 28\)/.test(taperGauche(p, 'B0012', 'colQte', '8x90').join(' ')), j(p.toasts()));
  egal([p.serie('B0012')[30] || '', p.de('B0012', 'colQte')], ['', 12], 'refusé : rien n’est écrit');
  // une série sans fiche (B0103, sans heures) : la quantité s'affiche, les heures restent vides
  egal(taperGauche(p, 'B0103', 'colQte', '5'), []);
  egal([p.serie('B0103')[30], String(p.de('B0103', 'colQte')), p.de('B0103', 'colHeures'), p.de('B0103', 'colAlerte')], [5, '5', '', '⚠ sans heures']);
  // la ligne « ➕ »
  const b = brouillon111(p), avant = p.series.lignes.length;
  b.remplir('LES LILAS', 'Plinthes'); b.taper(G.colQte, 'beaucoup');
  assert.ok(/la quantité n’est pas un nombre seul/.test(b.taper(G.colNumero, 'ok')[0]), j(p.toasts()));
  egal(p.series.lignes.length, avant, 'rien n’est créé');
  b.taper(G.colQte, 40); b.taper(G.colNumero, 'ok');
  const l = p.series.lignes[p.series.lignes.length - 1];
  egal([p.series.lignes.length, l[1], l[19], l[30]], [avant + 1, 'LES LILAS', '', 40]);
  egal(p.erreurs(), []);
});
test('(1.14) la ligne « ➕ » : les chantiers sont proposés avec leur numéro (« 903 LES LILAS ») ; « 901 » seul suffit ; un numéro seul hors liste est refusé ; un SAV qui commence par un nombre reste accepté', () => {
  const p = installe(), b = brouillon111(p), G = b.G, avant = p.series.lignes.length;
  const regle = p.pa().validations.filter(x => x.c === G.colChantier)[0];
  egal([regle && regle.r, regle && regle.v && regle.v.liste, regle && regle.v && regle.v.invalide], [b.lb(), ['901 LES TILLEULS', '903 LES LILAS'], true], 'la liste porte les numéros ; texte libre accepté');
  const dernier = () => p.series.lignes[p.series.lignes.length - 1];
  b.remplir('903 LES LILAS', 'Plinthes');
  assert.ok(!/gardé tel quel/.test(b.taper(G.colNumero, 'ok')[0] || ''), j(p.toasts()));
  egal([p.series.lignes.length, dernier()[1]], [avant + 1, 'LES LILAS'], 'SÉRIES garde le nom seul, comme avant');
  b.remplir(901, 'Plinthes', 'Bât. B');
  b.taper(G.colNumero, 'ok');
  egal([p.series.lignes.length, dernier()[1]], [avant + 2, 'LES TILLEULS'], '« 901 » seul (même lu comme un nombre)');
  b.remplir('427', 'Plinthes');
  assert.ok(/le chantier n° 427 n’est pas dans la liste des chantiers/.test(b.taper(G.colNumero, 'ok')[0]), j(p.toasts()));
  egal(p.series.lignes.length, avant + 2, 'rien n’est créé');
  b.remplir('12 rue des Pins SAV', 'Plinthes');
  assert.ok(/« 12 rue des Pins SAV » n’est pas dans la liste des chantiers : gardé tel quel/.test(b.taper(G.colNumero, 'ok')[0]), j(p.toasts()));
  egal([p.series.lignes.length, dernier()[1]], [avant + 3, '12 rue des Pins SAV']);
  egal(p.erreurs(), []);
});
test('(1.12) l’alerte d’une ligne est la note de sa case « N° » : elle suit la série quand les lignes bougent, part quand l’alerte part, et n’est réécrite que si elle change', () => {
  const p = installe();
  egal([p.de('B0103', 'colAlerte'), p.orange('B0103')], ['⚠ sans heures', true]);
  // des heures : plus de « sans heures » ; la note est retirée, la case redevient grise
  p.ss.getSheetByName('SÉRIES').getRange(p.series.lignes.findIndex(x => x[0] === 'B0103') + 1, 19).setValue(7);
  p.calculer();
  egal([p.de('B0103', 'colAlerte'), p.orange('B0103')], ['', false]);
  // une série arrive au-dessus : chaque note reste sur SA série, aucune ne traîne sur l'ancienne ligne
  const avant = p.ligne('B0012');
  p.series.lignes.push(SERIE('B0001', 'LES LILAS', 'Huisseries', '2026-S47'));
  p.calculer();
  egal([p.ligne('B0012') > avant, /en retard sur le délai/.test(p.de('B0012', 'colAlerte')), p.de('B0103', 'colAlerte')], [true, true, '']);
  egal(Object.keys(p.pa().notes).filter(k => p.pa().notes[k] && Number(k.split(':')[1]) !== p.G.colNumero), [], 'aucune note ailleurs que dans la colonne « N° »');
  // un dessin de plus, une frappe qui ne change aucune alerte : les notes ne sont pas réécrites
  p.g.journal.length = 0;
  p.calculer();
  egal(p.g.journal.filter(x => x[1] === 'setNotes').length, 0);
  egal(p.erreurs(), []);
});

test('(1.12) le délai tapé à la main dans SÉRIES est lu comme partout (« s51 », « 51 », « 2027-s51 », une date) et réécrit au bon format ; l’année se voit dans la grille quand ce n’est pas la semaine la plus proche ; illisible : « sans délai », et c’est dit', () => {
  const p = installe(), R1 = R();
  p.serie('B0012')[3] = 's51'; p.serie('B0103')[3] = '2027-s51';
  const r1 = p.calculer();
  egal([p.serie('B0012')[3], p.serie('B0103')[3], p.de('B0012', 'colDelai'), p.de('B0103', 'colDelai')], ['2026-S51', '2027-S51', 'S51', '27-S51']);
  assert.ok(r1.remarques.some(x => /Série B0012 : délai « s51 » réécrit « 2026-S51 »\.$/.test(x)), j(r1.remarques));
  assert.ok(r1.remarques.some(x => /Série B0103 : délai « 2027-s51 » réécrit « 2027-S51 » — c’est dans plus de 43 semaines : vérifie l’année/.test(x)), j(r1.remarques));
  // un nombre, une date : la semaine la plus proche ; le calcul suivant n'y revient pas
  p.serie('B0012')[3] = 51; p.serie('B0103')[3] = new Date(2026, 11, 16);
  p.calculer();
  egal([p.serie('B0012')[3], p.serie('B0103')[3], p.de('B0103', 'colDelai')], ['2026-S51', '2026-S51', 'S51']);
  assert.ok(!p.calculer().remarques.some(x => /réécrit/.test(x)));
  // illisible : rangée « sans délai », dite, et la case de SÉRIES n'est pas effacée (Franck voit ce qu'il a tapé)
  p.serie('B0012')[3] = 'bientôt';
  const r2 = p.calculer();
  assert.ok(r2.remarques.some(x => /⚠ Série B0012 : délai illisible « bientôt »/.test(x)), j(r2.remarques));
  egal([p.serie('B0012')[3], p.de('B0012', 'colDelai'), /sans délai/.test(p.de('B0012', 'colAlerte'))], ['bientôt', '', true]);
  // la règle d'affichage
  egal([R1.paDelaiCourt_('2026-S51', '2026-11-19'), R1.paDelaiCourt_('2027-S51', '2026-11-19'), R1.paDelaiCourt_('2027-S02', '2026-12-10'), R1.paDelaiCourt_('', '2026-11-19')], ['S51', '27-S51', 'S02', '']);
  egal(p.erreurs(), []);
});
test('(1.12) les étiquettes « ⏳ » : lues depuis la référence de la ligne ; la ligne numérotée l’emporte sur sa copie ; une étiquette inconnue ou mal formée n’est jamais une série ; PLACEMENTS À VENIR les lit et les garde', () => {
  const r = R();
  egal([r.srLireAttente_('⏳a3f9'), r.srLireAttente_('⏳zzzz'), r.srLireAttente_('⏳a3f9 x'), r.srEtiquetteDeRef_('PLN-a3f9c2d1-0000'), r.srEtiquetteDeRef_('PLN-A3F9c2d1'), r.srEtiquetteDeRef_('ref-0001'), r.srEtiquetteDeRef_('PLN-xy')],
    ['⏳a3f9', '', '', '⏳a3f9', '⏳a3f9', '', '']);
  const L = (numero, etat, ref) => { const l = new Array(30).fill(''); l[0] = numero; l[1] = 'LES LILAS'; l[2] = 'Plinthes'; l[4] = etat; l[16] = ref; return l; };
  const lignes = [L('B0012', 'à planifier', 'ref-1'), L('⏳a3f9', '', 'PLN-a3f9aaaa-1'), L('B0015', 'à planifier', 'PLN-b7c1aaaa-1'), L('⏳b7c1', '', 'PLN-b7c1aaaa-1'),
    L('⏳c0c0', 'annulée', 'PLN-c0c0aaaa-1'), L('B0016', 'faite', 'PLN-d1d1aaaa-1'), L('texte libre', '', 'PLN-e2e2aaaa-1')];
  const e = r.srEtiquettes_(lignes);
  egal([e['⏳a3f9'], e['⏳b7c1'], e['⏳c0c0'].ouverte, e['⏳d1d1'].numero + ' ' + e['⏳d1d1'].ouverte, e['⏳e2e2']],
    [{ numero: '⏳a3f9', attente: true, prevue: false, ouverte: true, ligne: 3, doubles: 1 }, { numero: 'B0015', attente: false, prevue: false, ouverte: true, ligne: 4, doubles: 2 }, false, 'B0016 false', undefined]);
  // (relecture du 12/12) une copie qui attend l'emporte sur son original annulé ; une copie annulée ne l'emporte jamais
  const e2 = r.srEtiquettes_([L('⏳f0f0', 'annulée', 'PLN-f0f0aaaa-1'), L('⏳f0f0', '', 'PLN-f0f0aaaa-1'), L('B0020', 'à planifier', 'PLN-a1a1aaaa-1'), L('⏳a1a1', 'annulée', 'PLN-a1a1aaaa-1')]);
  egal([e2['⏳f0f0'].ligne, e2['⏳f0f0'].ouverte, e2['⏳f0f0'].doubles, e2['⏳a1a1'].numero], [3, true, 2, 'B0020']);
  egal(Object.keys(r.srOuvertes_(lignes)).sort(), ['B0012', 'B0015', '⏳a3f9', '⏳b7c1'].sort(), 'la copie restée « ⏳b7c1 » désigne B0015 ; une série annulée ou faite n’est plus ouverte');
  const reg = { B0015: { numero: 'B0015' }, '⏳b7c1': { numero: 'B0015' }, '⏳a3f9': { numero: '⏳a3f9', attente: true } };
  egal([r.srSerieDe_('⏳a3f9', reg).numero, r.srSerieDe_('⏳b7c1', reg).numero, r.srSerieDe_('⏳ffff', reg), r.srSerieDe_('⏳a3f9b', reg), r.srSerieDe_('B15 Huiss.', reg).numero, r.srSerieDe_('⏳a3f9', null)],
    ['⏳a3f9', 'B0015', null, null, 'B0015', null]);
  egal(r.pvCase_('Préparation\n⏳a3f9\nB15 Pl. 902\n⏳b7c1', reg), { absence: 0, series: ['⏳a3f9', 'B0015'], autre: false }, 'dans une case lue en mémoire : deux séries, la seconde comptée une fois');
  // PLACEMENTS À VENIR
  const net = r.paMemoire_([['⏳a3f9', '2026-12-01', 'Paul M.', ''], ['⏳b7c1', '2026-12-01', 'Paul M.', ''], ['B0015', '2026-12-01', 'Paul M.', ''], ['⏳ffff', '2026-12-01', 'Paul M.', ''], ['⏳zzzz', '2026-12-01', 'Paul M.', '']],
    r.srOuvertes_(lignes), '2026-11-16', e);
  egal(net.entrees, [{ numero: 'B0015', jour: '2026-12-01', nom: 'Paul M.', probleme: '', etiquette: '⏳b7c1' }, { numero: '⏳a3f9', jour: '2026-12-01', nom: 'Paul M.', probleme: '', etiquette: '⏳a3f9' }]);
  egal([net.retirees.length, /série ⏳ffff \(sans numéro\), Paul M\./.test(net.retirees[0]), net.illisibles.map(x => x[0])], [1, true, ['⏳zzzz']], 'inconnue : retirée et dite ; mal formée : gardée telle quelle, jamais utilisée');
});
test('(1.13) une série tapée dans la grille se place AVANT son numéro : dans une semaine créée, la case porte le titre et « ⏳xxxx chantier — désignation » ; une semaine pas créée la garde ; au numéro, le programme du planning remplace « ⏳ » par la ligne de la série, sans rien perdre', () => {
  const p = installe(), b = brouillon111(p), G = b.G;
  b.remplir('LES LILAS', 'Plinthes', 'Bât. A', 'S50', 14);
  b.taper(G.colNumero, 'ok');
  const l = b.attente()[0], etq = String(l[0]);
  assert.ok(/^⏳[0-9a-f]{4}$/.test(etq) && p.ligne(etq) > 0, etq);
  // une semaine DÉJÀ CRÉÉE (S48, mardi 24 : Paul) et une semaine PAS CRÉÉE (S49, mardi 1er décembre : Thomas)
  egal([p.frappe(etq, '2026-11-24', 'p'), p.frappe(etq, '2026-12-01', 't')], [[], []]);
  egal([p.cases('2026-S48', 'Paul M.')[1], p.mem()], ['Préparation\n' + etq + ' LES LILAS — Bât. A', [[etq, '2026-12-01', 'Thomas R.', '']]]);
  egal([p.caseDe(etq, '2026-11-24'), p.fond(etq, '2026-11-24'), p.caseDe(etq, '2026-12-01'), p.de(etq, 'colGars'), p.pa().textes[p.ligne(etq) + ':' + p.col('2026-11-24')]], ['P', '#BDD7EE', 'T', 'P, T', '#000000']);
  egal([p.charge('Paul M.', '2026-11-23'), p.charge('Thomas R.', '2026-11-30'), p.charge('Thomas R.', '2026-11-23'), p.temoin()], ['1/5', '1/5', '0/5', 'Rien à signaler.'], 'comptés dans la charge, sans écart');
  // un second gars le même jour, puis retiré : tout se fait avant le numéro, la case de chacun suit
  egal([p.frappe(etq, '2026-11-24', 'p+t'), p.caseDe(etq, '2026-11-24'), p.cases('2026-S48', 'Thomas R.')[1]], [[], '+P+T', 'Préparation\n' + etq + ' LES LILAS — Bât. A']);
  egal([p.frappe(etq, '2026-11-24', 'p'), p.caseDe(etq, '2026-11-24'), p.cases('2026-S48', 'Thomas R.')[1]], [[], 'P', ''], 'retirée : sa ligne et son titre partent');
  // les refus sont les mêmes que pour une série numérotée
  assert.ok(/ce jour est passé/.test(p.frappe(etq, '2026-11-17', 'p')[0] || ''), j(p.toasts()));
  assert.ok(/n’est pas l’initiale d’un gars/.test(p.frappe(etq, '2026-11-25', 'z')[0] || ''), j(p.toasts()));
  // « Vérifier l'atelier » et le programme de publication n'y touchent pas
  p.ctx.plgVerifierAtelier_(p.ss);
  const [pub, g2] = publication(p);
  pub.pubAtelier_(p.ss, { semaines: {}, echecs: {} });
  egal([p.mem().length, p.caseDe(etq, '2026-11-24'), p.caseDe(etq, '2026-12-01'), p.cases('2026-S48', 'Paul M.')[1]], [1, 'P', 'T', 'Préparation\n' + etq + ' LES LILAS — Bât. A']);
  // LE SERVEUR DONNE LE NUMÉRO. La PUBLICATION passe d'abord : la grille porte le numéro, les jours sont là et comptés ; la semaine
  // garde « ⏳ » (la publication n'écrit jamais dans une semaine), sans écart : « ⏳ » y désigne la série B0200
  l[0] = 'B0200'; l[4] = 'à planifier'; l[12] = 'Planning';
  pub.pubAtelier_(p.ss, { semaines: {}, echecs: {} });
  egal([p.ligne(etq), p.caseDe('B0200', '2026-11-24'), p.caseDe('B0200', '2026-12-01'), p.de('B0200', 'colGars'), p.cases('2026-S48', 'Paul M.')[1], p.charge('Paul M.', '2026-11-23'), p.temoin()],
    [0, 'P', 'T', 'P, T', 'Préparation\n' + etq + ' LES LILAS — Bât. A', '1/5', 'Rien à signaler.']);
  // … puis le programme du PLANNING (une frappe, l'ouverture, « Vérifier l'atelier ») : « ⏳ » devient la ligne de la série
  const r = p.calculer();
  const ecrit = p.cases('2026-S48', 'Paul M.')[1];
  assert.ok(/^Préparation\nB0200 /.test(ecrit) && ecrit.indexOf('⏳') < 0, ecrit);
  assert.ok(r.remarques.some(x => /1 case\(s\) : le numéro arrivé remplace « ⏳ »/.test(x)), j(r.remarques));
  egal([p.mem(), p.caseDe('B0200', '2026-11-24'), p.caseDe('B0200', '2026-12-01'), p.serie('B0200')[4], p.charge('Paul M.', '2026-11-23'), p.temoin()],
    [[[etq, '2026-12-01', 'Thomas R.', '']], 'P', 'T', 'planifiée', '1/5', 'Rien à signaler.']);
  // le jour de la semaine pas créée reste gardé sous l'étiquette ; il est écrit, sous le NUMÉRO, quand la semaine est créée
  // la série numérotée se replace comme les autres
  egal([p.frappe('B0200', '2026-12-01', ''), p.mem(), p.caseDe('B0200', '2026-12-01')], [[], [], '']);
  egal([p.frappe('B0200', '2026-12-02', 't'), p.mem()], [[], [['B0200', '2026-12-02', 'Thomas R.', '']]]);
  egal([p.erreurs(), g2.journal.filter(x => x[0] === 'console').map(x => x[2])], [[], []]);
});
test('(1.13) la ligne « ⏳… » écrite dans une semaine n’est jamais découpée ni prise pour une autre série (« — B2 », « 901 ») ; « Créer la semaine suivante » ne la recopie pas ; Franck peut taper dans la même case', () => {
  const p = installe(), b = brouillon111(p), G = b.G;
  b.remplir('LES TILLEULS', 'Plinthes', 'B12 901', 'S50'); b.taper(G.colNumero, 'ok');      // une désignation qui ressemble à une série et à un chantier
  const etq = String(b.attente()[0][0]);
  p.frappe(etq, '2026-11-24', 'p');
  const attendu = 'Préparation\n' + etq + ' LES TILLEULS — B12 901';
  egal(p.cases('2026-S48', 'Paul M.')[1], attendu);
  egal([p.charge('Paul M.', '2026-11-23'), p.caseDe('B0012', '2026-11-24')], ['1/5', ''], 'ni B0012 ni le chantier 901 ne reçoivent ce jour');
  // la règle de mise en forme d'une case tapée à la main la laisse telle quelle, même entourée d'autre chose
  const idx = p.ctx.plgListes_(p.ss).index;
  egal(p.ctx.plCompleterAtelier_(attendu + '\nhui 901', idx), 'Préparation\n' + etq + ' LES TILLEULS — B12 901\nHuisseries\n901 LES TILLEULS');
  egal(p.ctx.plAtelierDetail_(attendu, idx).sortes[1], 'chantier', 'la ligne « ⏳ » est lue comme une ligne de série, jamais comme une tâche hors liste');
  // la semaine suivante ne recopie ni la ligne « ⏳ » ni son titre
  const r = p.ctx.plSemaineSuivante_({ lundi: '2026-11-23', publier: false, etat: '', pose: [], atelier: [{ nom: 'Paul M.', jours: ['', attendu, '', '', ''] }] }, idx, l => p.ctx.plEstLigneAttente_(l));
  egal(r.atelier[0].jours[1], '');
  egal(p.erreurs(), []);
});
test('(1.13) le numéro arrive pendant une saisie : la case tapée sur la ligne « ⏳ » est écrite pour SA série ; le jour déjà écrit sous « ⏳ » n’est pas écrit deux fois', () => {
  const p = installe(), b = brouillon111(p), G = b.G, sh = b.sh;
  b.remplir('LES LILAS', 'Plinthes', 'Bât. A', 'S50', 14);
  b.taper(G.colNumero, 'ok');
  const l = b.attente()[0], etq = String(l[0]);
  p.frappe(etq, '2026-11-24', 'p');
  // la frappe est faite sur la ligne « ⏳ », le numéro arrive avant qu'elle soit traitée
  p.ecrire(etq, '2026-11-25', 'p');
  const case25 = sh.getRange(p.ligne(etq), p.col('2026-11-25'));
  l[0] = 'B0200'; l[4] = 'à planifier'; l[12] = 'Planning';
  p.g.journal.length = 0;
  p.ctx.onEdit({ range: case25, source: p.ss, value: 'p' });
  egal(p.toasts(), []);
  const c = p.cases('2026-S48', 'Paul M.');
  assert.ok(/^Préparation\nB0200 /.test(c[1]) && /^Préparation\nB0200 /.test(c[2]) && c.join('').indexOf('⏳') < 0, j(c));
  egal([p.mem(), p.ligne(etq), p.caseDe('B0200', '2026-11-24'), p.caseDe('B0200', '2026-11-25')], [[], 0, 'P', 'P']);
  // une case qui porte déjà la série sous son numéro ET sous « ⏳ » (écrite à la main) : une seule ligne reste
  const s48 = p.ss.getSheetByName('2026-S48');
  const lig = p.ligneDe('2026-S48', 'Paul M.');
  s48.getRange(lig, 6).setValue('Préparation\n' + etq + ' LES LILAS — Bât. A\nB0200 Pl. LES LILAS');
  p.calculer();
  egal((p.cases('2026-S48', 'Paul M.')[3].match(/B0200/g) || []).length, 1, p.cases('2026-S48', 'Paul M.')[3]);
  egal(p.erreurs(), []);
});
test('(1.13) annuler une série placée avant son numéro : ses jours à venir partent des semaines (ligne « ⏳ » et titre) et de PLACEMENTS À VENIR, et c’est dit ; reconnue à l’étiquette effacée ou à ce que sa ligne montre, jamais à sa place', () => {
  const p = installe(), b = brouillon111(p), G = b.G, sh = b.sh;
  b.remplir('LES LILAS', 'Plinthes', 'Bât. A'); b.taper(G.colNumero, 'ok');
  b.remplir('LES LILAS', 'Plinthes', 'Bât. B'); b.taper(G.colNumero, 'ok');
  const [A, B] = b.attente().map(r => String(r[0])), lA = b.attente()[0], lB = b.attente()[1];
  p.frappe(A, '2026-11-24', 'p'); p.frappe(A, '2026-12-01', 't'); p.frappe(B, '2026-11-25', 'p'); p.frappe(B, '2026-12-02', 'p');
  egal([p.mem().length, /⏳/.test(p.cases('2026-S48', 'Paul M.')[2])], [2, true]);
  // la ligne de A reçoit son numéro SANS que la grille soit redessinée : les lignes « ⏳ » ne sont plus à la place que donne l'ordre de SÉRIES
  lA[0] = 'B0300'; lA[4] = 'à planifier';
  const x = sh.getRange(p.ligne(B), G.colNumero);
  p.g.journal.length = 0; x.setValue('');
  p.ctx.onEdit({ range: x, source: p.ss, oldValue: B });
  assert.ok(/^Série annulée \(elle n’aura pas de numéro\) : LES LILAS — Plinthes — Bât\. B\. Ses jours placés à venir \(2\) sont retirés\.$/.test(p.toasts()[0] || ''), j(p.toasts()));
  egal([lB[4], lA[4] === 'annulée', p.mem(), /B0300/.test(p.cases('2026-S48', 'Paul M.')[1]), p.cases('2026-S48', 'Paul M.')[2]], ['annulée', false, [[A, '2026-12-01', 'Thomas R.', '']], true, ''],
    'B est annulée, ses deux jours sont retirés (la semaine et la mémoire) ; A garde les siens');
  // sans l'ancienne valeur (Google ne la donne pas toujours) : la ligne est reconnue à son chantier, son type et sa désignation
  const q = installe(), bq = brouillon111(q);
  bq.remplir('LES LILAS', 'Plinthes', 'Bât. A'); bq.taper(G.colNumero, 'ok');
  bq.remplir('LES LILAS', 'Plinthes', 'Bât. B'); bq.taper(G.colNumero, 'ok');
  const [A2, B2] = bq.attente().map(r => String(r[0])), mA = bq.attente()[0], mB = bq.attente()[1];
  q.frappe(A2, '2026-12-01', 't');
  mA[0] = 'B0300'; mA[4] = 'à planifier';
  assert.ok(/Série annulée .* Bât\. B\.$/.test(bq.taper(G.colNumero, '', q.ligne(B2))[0] || ''), j(q.toasts()));
  egal([mB[4], mA[4], q.mem()], ['annulée', 'planifiée', [[A2, '2026-12-01', 'Thomas R.', '']]], 'A a reçu son numéro et garde son jour à venir : elle est « planifiée »');
  egal([p.erreurs(), q.erreurs()], [[], []]);
});
test('(1.12, relecture) une étiquette neuve n’est jamais celle d’une ancienne série tapée dans le planning (même numérotée ou faite) : ses jours ne partent pas sur cette autre série', () => {
  const p = installe(), b = brouillon111(p), G = b.G;
  // une ancienne série tapée dans le planning, numérotée depuis : sa référence commence comme le premier tirage du faux Google (« 9e37 »)
  p.series.lignes.push(['B0150', 'LES LILAS', 'Plinthes', '2026-S50', 'faite', '', '', '', '', '', '', '', 'Planning', 'cond01', '', '', 'PLN-9e3779b1-0000', '']);
  b.remplir('LES LILAS', 'Plinthes', 'Bât. A'); b.taper(G.colNumero, 'ok');
  const etq = String(b.attente()[0][0]);
  assert.ok(/^⏳[0-9a-f]{4}$/.test(etq) && etq !== '⏳9e37', etq);
  egal([p.frappe(etq, '2026-11-24', 'p'), p.cases('2026-S48', 'Paul M.')[1], p.serie('B0150')[4]], [[], 'Préparation\n' + etq + ' LES LILAS — Bât. A', 'faite']);
  // une étiquette déjà gardée dans PLACEMENTS À VENIR n'est pas tirée non plus
  const r = p.ctx;
  egal(r.paMemoire_([['⏳9e37', '2026-12-01', 'Paul M.', '']], r.srOuvertes_(p.series.lignes.slice(1)), '2026-11-16', r.srEtiquettes_(p.series.lignes.slice(1))).retirees.length, 1, 'l’ancienne étiquette désigne une série faite : un placement à son nom serait retiré, jamais donné à la nouvelle');
  egal(p.erreurs(), []);
});
test('(1.12, relecture) le numéro arrive APRÈS le jour placé : le jour n’est pas perdu, il reste compté et sa ligne « ⏳ » devient celle de la série ; le message « placée aujourd’hui » ne parle pas d’une série sans numéro', () => {
  const p = installe(), b = brouillon111(p), G = b.G;
  b.remplir('LES LILAS', 'Plinthes', 'Bât. A'); b.taper(G.colNumero, 'ok');
  const l = b.attente()[0], etq = String(l[0]);
  egal([p.frappe(etq, '2026-11-19', 'p'), p.frappe(etq, '2026-11-20', 'p')], [[], []], 'aujourd’hui (jeudi) : pas de « elle passe en cours »');
  // vendredi : le jeudi est passé ; toujours compté
  p.g.maintenant = Date.UTC(2026, 10, 20, 8, 0);
  p.calculer();
  egal([p.charge('Paul M.', '2026-11-16'), /⏳/.test(p.cases('2026-S47', 'Paul M.')[3])], ['2/5', true]);
  // le lundi suivant, le numéro arrive : les deux jours (passés) de la semaine 47 portent maintenant B0200
  p.g.maintenant = Date.UTC(2026, 10, 23, 8, 0);
  l[0] = 'B0200'; l[4] = 'à planifier';
  const r = p.calculer();
  const c = p.cases('2026-S47', 'Paul M.');
  assert.ok(/B0200/.test(c[3]) && /B0200/.test(c[4]) && c.join('').indexOf('⏳') < 0, j(c));
  egal([p.mem(), r.remarques.some(x => /semaine est passée/.test(x))], [[], false]);
  egal(p.erreurs(), []);
});
test('(1.12, relecture) un jour gardé sous étiquette dans PLACEMENTS À VENIR, numéro arrivé, la publication passe avant le planning : c’est un écart (« ouvre PRÉVISION ATELIER avant de publier ») ; il disparaît quand le planning l’a écrit', () => {
  const p = installe(), b = brouillon111(p), G = b.G;
  b.remplir('LES LILAS', 'Plinthes', 'Bât. A'); b.taper(G.colNumero, 'ok');
  const l = b.attente()[0], etq = String(l[0]);
  p.garder([[etq, '2026-11-24', 'Paul M.', '']]);      // (une semaine créée après le placement : le jour attend d'y être écrit)
  l[0] = 'B0200'; l[4] = 'à planifier';
  const [pub] = publication(p);
  pub.pubAtelier_(p.ss, { semaines: {}, echecs: {} });
  assert.ok(/1 écart/.test(p.temoin()) && /B0200 .*pas encore écrit dans sa semaine/.test(p.temoin()), p.temoin());
  p.calculer();
  egal([p.temoin(), /^Préparation\nB0200 /.test(p.cases('2026-S48', 'Paul M.')[1])], ['Rien à signaler.', true]);
});

test('(1.13) un jour gardé sous étiquette, dont la semaine vient d’être créée : il y est écrit tout de suite, en « ⏳ … », sans attendre le numéro', () => {
  const p = installe(), b = brouillon111(p), G = b.G;
  b.remplir('LES LILAS', 'Plinthes', 'Bât. A'); b.taper(G.colNumero, 'ok');
  const etq = String(b.attente()[0][0]);
  p.garder([[etq, '2026-11-24', 'Paul M.', '']]);
  const r = p.calculer();
  egal([p.cases('2026-S48', 'Paul M.')[1], p.mem(), p.caseDe(etq, '2026-11-24'), p.charge('Paul M.', '2026-11-23')], ['Préparation\n' + etq + ' LES LILAS — Bât. A', [], 'P', '1/5']);
  assert.ok(r.remarques.some(x => /1 placement\(s\) gardé\(s\) écrit\(s\)/.test(x)), j(r.remarques));
  egal(p.erreurs(), []);
});
test('(1.13, relecture) au numéro, ce que Franck a ajouté au bout de la ligne « ⏳ » est gardé ; une ligne « ⏳ » en double (la série est déjà dans la case sous son numéro) part avec son titre, sans rien toucher d’autre', () => {
  const p = installe(), b = brouillon111(p), G = b.G;
  b.remplir('LES LILAS', 'Plinthes', 'Bât. A'); b.taper(G.colNumero, 'ok');
  const l = b.attente()[0], etq = String(l[0]);
  p.frappe(etq, '2026-11-24', 'p'); p.frappe(etq, '2026-11-25', 'p');
  const s48 = p.ss.getSheetByName('2026-S48'), lig = p.ligneDe('2026-S48', 'Paul M.');
  // mardi : Franck complète la ligne ; mercredi : la série est déjà écrite sous son numéro (sous un autre titre), avec un chantier à part
  s48.getRange(lig, 4).setValue('Préparation\n' + etq + ' LES LILAS — Bât. A finir chants');
  s48.getRange(lig, 5).setValue('Préparation\n' + etq + ' LES LILAS — Bât. A\nHuisseries\nB0200 Pl. LES LILAS\nGaines techniques\n901 LES TILLEULS');
  l[0] = 'B0200'; l[4] = 'à planifier';
  p.calculer();
  const c = p.cases('2026-S48', 'Paul M.');
  assert.ok(/^Préparation\nB0200 .* finir chants$/.test(c[1]), c[1]);
  egal(c[2], 'Huisseries\nB0200 Pl. LES LILAS\nGaines techniques\n901 LES TILLEULS');
  egal(p.erreurs(), []);
});
test('(1.12, relecture) une ligne de SÉRIES recopiée : une seule ligne « ⏳ » dans la grille ; l’original annulé n’emporte pas les jours de sa copie qui attend ; c’est dit dans « Vérifier l’atelier »', () => {
  const p = installe(), b = brouillon111(p), G = b.G;
  b.remplir('LES LILAS', 'Plinthes', 'Bât. A'); b.taper(G.colNumero, 'ok');
  const l = b.attente()[0], etq = String(l[0]);
  p.frappe(etq, '2026-12-01', 't');
  p.series.lignes.push(l.slice());      // Franck recopie la ligne
  p.calculer();
  egal(p.pa().lignes.filter(x => String(x[G.colNumero - 1]) === etq).length, 1);
  l[4] = 'annulée';      // l'original est annulé ; la copie attend toujours
  const v = p.ctx.plgVerifierAtelier_(p.ss);
  assert.ok(/a sa référence sur 2 lignes/.test(j(v)), j(v).slice(0, 600));
  egal([p.mem(), p.caseDe(etq, '2026-12-01')], [[[etq, '2026-12-01', 'Thomas R.', '']], 'T']);
  egal(p.erreurs(), []);
});
test('(1.12, relecture) effacer le « ⏳ » d’une ligne qui vient de recevoir son numéro : rien n’est annulé, et c’est dit', () => {
  const p = installe(), b = brouillon111(p), G = b.G, sh = b.sh;
  b.remplir('LES LILAS', 'Plinthes', 'Bât. A'); b.taper(G.colNumero, 'ok');
  const l = b.attente()[0], etq = String(l[0]);
  l[0] = 'B0300'; l[4] = 'à planifier';
  const x = sh.getRange(p.ligne(etq), G.colNumero);
  p.g.journal.length = 0; x.setValue('');
  p.ctx.onEdit({ range: x, source: p.ss, oldValue: etq });
  assert.ok(/vient de recevoir son numéro \(B0300\) : rien n’est annulé/.test(p.toasts()[0] || ''), j(p.toasts()));
  egal(l[4], 'à planifier');
});

test('(1.12, relecture) « x » dans « Faite ✎ » d’une série encore placée dans des jours à venir : un message le dit tout de suite (la fenêtre est dans « Vérifier l’atelier »)', () => {
  const p = installe();
  p.frappe('B0012', '2026-11-24', 'p'); p.frappe('B0012', '2026-11-25', 'p');
  const sh = p.ss.getSheetByName(PA), c = sh.getRange(p.ligne('B0012'), p.G.colFaite);
  p.g.journal.length = 0; c.setValue('x'); p.ctx.onEdit({ range: c, source: p.ss, value: 'x' });
  assert.ok(p.toasts().some(x => /B0012 est faite mais encore placée dans 2 jour\(s\) à venir : menu « Vérifier l’atelier » pour les retirer\./.test(x)), j(p.toasts()));
  egal(p.serie('B0012')[4], 'faite');
});

// ══════════════════════════════════════════════════════════
console.log('\nPlanning 1.17 — la Qté sur la ligne « ➕ », les séries prévues (sans numéro), la couleur de la case N° selon l’alerte');
// une frappe dans « N° » avec ce que Google dit avoir été remplacé (e.oldValue)
const tapeN = (p, ligne, v, ancien) => { p.g.journal.length = 0; const x = p.ss.getSheetByName(PA).getRange(ligne, p.G.colNumero); x.setValue(v);
  p.ctx.onEdit({ range: x, source: p.ss, value: v === '' ? undefined : String(v), oldValue: ancien }); return p.toasts(); };
const ligneN = (p, texte) => p.pa().lignes.findIndex(x => String(x[p.G.colNumero - 1]) === texte) + 1;

test('(1.17) la Qté tapée sur la ligne « ➕ » avant « ok » est gardée : écrite dans SÉRIES (AE) et montrée sur la ligne « ⏳ » ; la case Qté de « ➕ » est blanche', () => {
  const p = installe(), b = brouillon111(p), G = b.G;
  egal(p.pa().fonds[b.lb() + ':' + G.colQte], p.ctx.lire('PA_FOND').blanc);
  b.remplir('LES LILAS', 'Plinthes', 'Bât. A', '50', 12);
  b.taper(G.colQte, 28);
  b.taper(G.colNumero, 'ok');
  const l = b.attente()[0], la = p.pa().lignes.findIndex(x => String(x[G.colNumero - 1]).indexOf('⏳') === 0) + 1;
  egal([l[30], p.pa().lignes[la - 1][G.colQte - 1], p.pa().fonds[la + ':' + G.colQte], p.pa().fonds[la + ':' + G.colChantier]], [28, 28, p.ctx.lire('PA_FOND').blanc, p.ctx.lire('PA_FOND').programme]);
  // (demande du matin) sur la ligne « ⏳ » : Qté, heures, désignation se modifient ; « Faite » non
  b.taper(G.colQte, 30, la); b.taper(G.colHeures, '7,5', la); b.taper(G.colDesignation, 'Bât. B', la);
  egal([l[30], l[31], l[25]], [30, 7.5, 'Bât. B']);
  assert.ok(/pas encore de numéro/.test(b.taper(G.colFaite, 'x', la)[0]), j(p.toasts()));
  egal(p.erreurs(), []);
});

test('(1.17) une série PRÉVUE : « prévue » dans N° de « ➕ » → notée sans numéro (« prévue a3f9 »), modifiable, plaçable, dans « Reste à placer » ; « ok » la lance (« ⏳ », ses jours restent) ; le numéro arrive ; une autre s’annule en effaçant N°', () => {
  const p = installe(), b = brouillon111(p), G = b.G, F = p.ctx.lire('PA_FOND');
  const avant = p.series.lignes.length;
  const resteS50 = () => { const k = p.pa().lignes.findIndex(x => /^Reste à placer/.test(String(x[1]))); return Number(String(p.pa().lignes[k][p.col('2026-12-07') - 1] || '0').replace(',', '.')); };
  const base = resteS50();
  b.remplir('LES TILLEULS', 'Plinthes', 'Bât. C', '49', 14);
  b.taper(G.colQte, 12);
  const dit = b.taper(G.colNumero, 'Prévue');
  assert.ok(/^Série prévue notée \(sans numéro\) : LES TILLEULS — Plinthes — Bât\. C\./.test(dit[0]), j(dit));
  egal(p.series.lignes.length, avant + 1);
  let l = p.series.lignes[avant];
  const etq = '⏳' + l[0].slice(7), refL = l[16];
  egal([/^prévue [0-9a-f]{4}$/.test(l[0]), l[4], l[30], l[31], l[3]], [true, '', 12, 14, '2026-S49']);
  egal(b.attente().length, 0, 'elle n’attend AUCUN numéro');
  // dans la grille : N° « prévue a3f9 », fond vert pâle, son aide
  let lp = ligneN(p, l[0]);
  egal([lp > 0, p.pa().fonds[lp + ':' + G.colNumero], p.note(lp), p.pa().lignes[lp - 1][G.colQte - 1], p.pa().lignes[b.lb() - 1].slice(0, 7)],
    [true, p.ctx.lire('PA_FOND_PREVUE'), p.ctx.lire('PA_PREVUE_AIDE'), 12, ['➕', '', '', '', '', '', '']]);
  // modifiable : délai, désignation
  b.taper(G.colDelai, '50', lp); b.taper(G.colDesignation, 'Bât. D', lp);
  egal([l[3], l[25]], ['2026-S50', 'Bât. D']);
  // « Reste à placer » la compte : 14 h = 2 jours de 7 h, délai S50
  egal(resteS50() - base, 2);
  // plaçable : une initiale dans un jour de sa ligne
  lp = ligneN(p, l[0]);
  const sh = p.ss.getSheetByName(PA), c = p.col('2026-11-24');
  p.g.journal.length = 0; sh.getRange(lp, c).setValue('t'); p.ctx.onEdit({ range: sh.getRange(lp, c), source: p.ss, value: 't' });
  const dansS48 = () => p.cases('2026-S48', 'Thomas R.')[1];      // la semaine S48 existe : le jour y est écrit, comme pour une « ⏳ »
  egal([dansS48().indexOf(etq) > -1, String(p.pa().lignes[ligneN(p, l[0]) - 1][c - 1])], [true, 'T'], j([p.toasts(), dansS48()]));
  egal(resteS50() - base, 1, 'un jour placé : il reste 1 jour');
  // « Vérifier l'atelier » : comptée, pas « n'est pas un numéro », pas « attend son numéro »
  const v = j(p.ctx.plgVerifierAtelier_(p.ss));
  // (planning 1.31) « Vérifier l'atelier » range SÉRIES (les faites en bas) : la série prévue a pu changer de ligne, on la retrouve par sa référence
  l = p.series.lignes.filter(x => x[16] === refL)[0];
  assert.ok(refL && l, 'la série prévue est toujours dans SÉRIES');
  assert.ok(/1 série\(s\) prévue\(s\)/.test(v) && !/n’est pas un numéro de série/.test(v) && !/attendent leur numéro/.test(v), v.slice(0, 600));
  // « ok » dans son N° : lancée
  p.g.maintenant = Date.UTC(2026, 10, 20, 8, 0);
  lp = ligneN(p, l[0]);
  // (relecture) sans l'ancienne valeur (« ok » collé) : rien n'est lancé, et c'est dit
  assert.ok(/Rien n’a été lancé/.test(tapeN(p, lp, 'ok')[0]), j(p.toasts()));
  egal([l[0].indexOf('prévue'), String(p.pa().lignes[lp - 1][G.colNumero - 1])], [0, l[0]]);
  const lance = tapeN(p, lp, 'ok', l[0]);
  assert.ok(/^Série lancée : LES TILLEULS — Plinthes — Bât\. D\. Son numéro arrive/.test(lance[0]), j(lance));
  egal([l[0], l[12], b.attente().length, ligneN(p, etq) > 0, dansS48().indexOf(etq) > -1], [etq, 'Planning (lancée le 20/11/2026)', 1, true, true]);
  egal(p.ligne(etq) > 0 && String(p.pa().lignes[p.ligne(etq) - 1][c - 1]), 'T', 'lancée : son jour est toujours là');
  // le serveur donne le numéro : ses jours sont ceux de la série
  l[0] = 'B0201'; l[4] = 'à planifier'; l[12] = 'Planning';
  p.calculer();
  egal([p.ligne('B0201') > 0, p.caseDe('B0201', '2026-11-24'), p.de('B0201', 'colQte')], [true, 'T', 12]);
  // une autre prévue, annulée en effaçant son N°
  b.remplir('LES LILAS', 'Plinthes', 'Bât. E');
  b.taper(G.colNumero, 'p');
  const l2 = p.series.lignes[p.series.lignes.length - 1];
  const annule = tapeN(p, ligneN(p, l2[0]), '', l2[0]);
  assert.ok(/^Série annulée/.test(annule[0]), j(annule));
  egal([l2[4], ligneN(p, l2[0])], ['annulée', 0]);
  egal(p.erreurs(), []);
});

test('(1.17) la couleur de la case N° : celle de l’alerte la plus grave (en retard, matériel, sans délai, sans heures, non versé) ; la légende en haut de la grille', () => {
  const r = R(), c = r.lire('PA_ALERTE_COULEURS').map(x => x.couleur), A = r.lire('PA_ALERTES');
  egal([r.paCouleurAlerte_([A.sansHeures]), r.paCouleurAlerte_([A.sansDelai, A.sansHeures]), r.paCouleurAlerte_([A.materiel, A.sansDelai]), r.paCouleurAlerte_([A.fenetre, A.materiel]),
    r.paCouleurAlerte_([A.nonVerse]), r.paCouleurAlerte_('⚠ après délai · matériel'), r.paCouleurAlerte_([]), r.paCouleurAlerte_('')],
    [c[3], c[2], c[1], c[0], c[4], c[0], '', '']);
  egal(c, ['#F6A543', '#EA9999', '#D5C4F0', '#6FA8DC', '#CCCCCC']);
  const p = installe(), lg = r.lire('PA_LEGENDE');
  egal(lg.map(x => [String(p.pa().lignes[x[0] - 1][x[1] - 1]), x[3] ? p.pa().fonds[x[0] + ':' + x[1]] : '']), lg.map(x => [x[2], x[3]]));
  // B0103 n'a pas d'heures : bleu moyen
  egal([p.de('B0103', 'colAlerte'), p.pa().fonds[p.ligne('B0103') + ':' + p.G.colNumero]], ['⚠ sans heures', '#6FA8DC']);
});

// ══════════════════════════════════════════════════════════
console.log('\nPlanning 1.18 — « Jours » et « Reste » des séries sans numéro ; « Cdt ✎ »');

test('(1.18) une série PRÉVUE (ou « ⏳ ») a ses « Jours » et son « Reste » comme une série numérotée (51 h → 7,5 j ; un jour placé → 6,5)', () => {
  const p = installe(), b = brouillon111(p), G = b.G;
  b.remplir('LES TILLEULS', 'Plinthes', 'Bât. C', '50', 51);
  b.taper(G.colNumero, 'p');
  const l = p.series.lignes[p.series.lignes.length - 1], vu = () => { const x = p.pa().lignes.find(r => String(r[G.colNumero - 1]) === l[0]); return [x[G.colJours - 1], x[G.colReste - 1]]; };
  egal(vu(), [7.5, 7.5]);
  const lp = p.pa().lignes.findIndex(r => String(r[G.colNumero - 1]) === l[0]) + 1, sh = p.ss.getSheetByName(PA), c = p.col('2026-11-24');
  p.g.journal.length = 0; sh.getRange(lp, c).setValue('t'); p.ctx.onEdit({ range: sh.getRange(lp, c), source: p.ss, value: 't' });
  egal(vu(), [7.5, 6.5], j(p.toasts()));
  // les heures effacées : plus de jours ni de reste
  b.taper(G.colHeures, '', lp);
  egal(vu(), ['', '']);
  egal(p.erreurs(), []);
});

test('(1.18) « Cdt ✎ » : tapé sur une série numérotée, une « ⏳ », une prévue ou la ligne « ➕ » → écrit dans SÉRIES (AG) et montré ; effacé → le conducteur de l’appli revient ; une liste de choix sur les lignes des séries', () => {
  const p = installe(), b = brouillon111(p), G = b.G, F = p.ctx.lire('PA_FOND');
  const reg = () => p.ctx.srgRegistre_(p.ss), ligneSerie = n => p.series.lignes.findIndex(r => r[0] === n);
  egal([p.series.lignes[0][32], p.gauche('B0012')[0], p.pa().fonds[p.ligne('B0012') + ':' + G.colCdt]], ['Conducteur (tapé dans le planning)', 'Franck', F.blanc]);
  // une série numérotée
  b.taper(G.colCdt, 'Paul', p.ligne('B0012'));
  egal([p.series.lignes[ligneSerie('B0012')][32], p.gauche('B0012')[0]], ['Paul', 'Paul'], j(p.toasts()));
  b.taper(G.colCdt, '', p.ligne('B0012'));
  egal([p.series.lignes[ligneSerie('B0012')][32], p.gauche('B0012')[0]], ['', 'Franck'], 'effacé : celui de l’appli revient');
  // la ligne « ➕ » : « ➕ P », gardé d'un dessin à l'autre, repris par « ok » ; le brouillon revient à « ➕ »
  b.taper(G.colCdt, 'Kévin');
  egal(p.pa().lignes[b.lb() - 1][0], '➕ Kévin');
  b.remplir('LES LILAS', 'Plinthes', 'Bât. A', '50', 7);
  egal(p.pa().lignes[b.lb() - 1][0], '➕ Kévin', 'gardé pendant qu’on remplit le reste');
  b.taper(G.colNumero, 'ok');
  const l = b.attente()[0], la = p.pa().lignes.findIndex(x => String(x[G.colNumero - 1]).indexOf('⏳') === 0) + 1;
  egal([l[32], p.pa().lignes[la - 1][0], p.pa().lignes[b.lb() - 1][0], p.pa().fonds[la + ':' + G.colCdt]], ['Kévin', 'Kévin', '➕', F.blanc]);
  // sur la ligne « ⏳ » : changé, puis effacé (le conducteur du chantier LES LILAS revient)
  b.taper(G.colCdt, 'Paul', la);
  egal([l[32], p.pa().lignes[la - 1][0]], ['Paul', 'Paul']);
  b.taper(G.colCdt, '', la);
  egal(l[32], '');
  // une prévue
  b.remplir('LES TILLEULS', 'Plinthes', 'Bât. D');
  b.taper(G.colNumero, 'prévue');
  const l2 = p.series.lignes[p.series.lignes.length - 1], lp = p.pa().lignes.findIndex(r => String(r[G.colNumero - 1]) === l2[0]) + 1;
  egal(p.pa().lignes[lp - 1][0], 'Franck', 'sans conducteur tapé : celui du chantier');
  b.taper(G.colCdt, 'Thomas', lp);
  egal([l2[32], p.pa().lignes[p.pa().lignes.findIndex(r => String(r[G.colNumero - 1]) === l2[0])][0]], ['Thomas', 'Thomas']);
  // la liste de choix : sur les lignes des séries (pas la charge, pas la ligne « ➕ »)
  const regle = p.pa().validations.filter(x => x.c === G.colCdt)[0];
  egal([regle && regle.r, regle && regle.r + regle.nr, regle && regle.v && regle.v.invalide], [p.ligTitres() + 1, b.lb(), true]);
  egal([reg().aCdt, p.erreurs()], [true, []]);
});

test('(1.18, relecture) la ligne « ➕ » est reconnue à sa place quand sa case « Cdt » a perdu son signe (frappe pas encore traitée, poignée qui déborde) : rien du brouillon n’est perdu', () => {
  const p = installe(), b = brouillon111(p), G = b.G, sh = p.ss.getSheetByName(PA);
  b.remplir('LES LILAS', 'Étagères', 'Bât. A', '50', 7);      // (1.23) le dernier type de la grille : sa ligne « ⏳ » touche la ligne « ➕ »
  // la case « Cdt » remplacée par « P » (sa frappe attend encore le verrou), puis une autre case du brouillon est tapée
  const lb = b.lb();
  sh.getRange(lb, G.colCdt).setValue('P');
  p.g.journal.length = 0; sh.getRange(lb, G.colQte).setValue(12); p.ctx.onEdit({ range: sh.getRange(lb, G.colQte), source: p.ss, value: '12' });
  p.ctx.srgCalculer_(p.ss, '2026-11-20', { force: true });
  egal(p.pa().lignes[lb - 1].slice(0, 9), ['➕ P', 'LES LILAS', 'Étagères', 'Bât. A', '50', 12, '', '', 7]);
  // une ligne « ⏳ » au-dessus, puis « Paul » recopié sur elle ET sur la ligne « ➕ » (deux cases d'un coup)
  b.taper(G.colNumero, 'ok');
  b.remplir('LES TILLEULS', 'Plinthes', 'Bât. B');
  const la = p.pa().lignes.findIndex(x => String(x[G.colNumero - 1]).indexOf('⏳') === 0) + 1, lb2 = b.lb();
  egal(lb2, la + 1);
  const pl = sh.getRange(la, G.colCdt, 2, 1);
  pl.setValues([['Paul'], ['Paul']]);
  p.g.journal.length = 0; p.ctx.onEdit({ range: pl, source: p.ss });
  egal([b.attente()[0][32], p.pa().lignes[lb2 - 1].slice(0, 4)], ['Paul', ['➕ Paul', 'LES TILLEULS', 'Plinthes', 'Bât. B']], j(p.toasts()));
  // un texte qui ferait une formule est nettoyé ; une date est refusée
  b.taper(G.colCdt, '=Paul', la);
  egal(b.attente()[0][32], 'Paul');
  egal(p.erreurs(), []);
});

// (planning 1.19) LA SAISIE RAPIDE À GAUCHE (demande de Franck du 15/12/2026 : « environ 10 secondes avant de pouvoir taper la case suivante »)
const saisirG = (p, numero, colonne, v) => { const sh = p.ss.getSheetByName(PA), x = sh.getRange(p.ligne(numero), p.G[colonne]); x.setValue(v); return p.ctx.pagSurEdition_(p.ss, sh, x, v === '' ? undefined : String(v)); };
const fileG = p => Object.keys(p.g.proprietesDoc).filter(k => k.indexOf('PA_GAUCHE_') === 0);
test('(1.19) trois saisies à gauche tapées très vite (heures, quantité, conducteur) : toutes prises, en UN passage, UNE seule remise à jour de la grille ; la durée de chaque étape est notée', () => {
  const p = installe(), logs = [];
  let calculs = 0;
  const srg = p.ctx.srgCalculer_;
  p.ctx.srgCalculer_ = function () { calculs++; return srg.apply(this, arguments); };
  p.ctx.console.log = (...a) => logs.push(a.join(' '));
  let r3 = null, r2 = null;
  // la 2e et la 3e frappe arrivent pendant que la 1re attend le verrou : celle qui l'obtient écrit les trois
  p.g.pendantVerrou = () => { p.g.pendantVerrou = () => { r3 = saisirG(p, 'B0103', 'colCdt', 'Paul'); }; r2 = saisirG(p, 'B0012', 'colQte', 28); };
  const r1 = saisirG(p, 'B0012', 'colHeures', 14);
  egal([r1, r2, r3.faits, r3.refus, calculs], ['déjà écrite', 'déjà écrite', 3, [], 1]);
  egal([p.serie('B0012')[31], p.serie('B0012')[30], p.serie('B0103')[32]], [14, 28, 'Paul']);
  egal([p.de('B0012', 'colHeures'), p.de('B0012', 'colQte'), p.de('B0103', 'colCdt'), fileG(p), p.erreurs()], [14, 28, 'Paul', [], []]);
  assert.ok(logs.some(l => /frappe \(gauche\) : \d+ ms en tout, verrou \d+ ms, ecriture \d+ ms, calcul \d+ ms/.test(l)), j(logs));
  // une quantité seule : écrite sans aucun calcul, le gris de l'accusé est retiré ; effacée : la grille est refaite (celle de la fiche revient)
  calculs = 0;
  egal([saisirG(p, 'B0012', 'colQte', 30).faits, calculs, p.serie('B0012')[30], p.de('B0012', 'colQte')], [1, 0, 30, 30]);
  assert.ok(p.pa().textes[p.ligne('B0012') + ':' + p.G.colQte] !== GRIS);
  saisirG(p, 'B0012', 'colQte', '');
  egal([calculs, p.serie('B0012')[30] || ''], [1, '']);
  // « =Paul » est nettoyé : écrit « Paul », la grille est refaite
  calculs = 0;
  saisirG(p, 'B0103', 'colCdt', '=Thomas');
  egal([calculs, p.serie('B0103')[32], p.de('B0103', 'colCdt')], [1, 'Thomas', 'Thomas']);
});
test('(1.19) une saisie à gauche qui n’a pas eu le verrou reste en file, en gris, et le dit ; un autre dessin ne l’efface pas ; la frappe suivante (même une initiale) l’écrit', () => {
  const p = installe();
  p.g.verrouOccupe = true; p.g.journal.length = 0;
  egal(saisirG(p, 'B0012', 'colHeures', 9), 'en file');
  assert.ok(/reçue \(en gris\)/.test(p.toasts()[0]), j(p.toasts()));
  egal([p.pa().textes[p.ligne('B0012') + ':' + p.G.colHeures], fileG(p).length], [GRIS, 1]);
  p.g.verrouOccupe = false;
  // un autre passage redessine la grille (une autre frappe) : la case en file garde ce qui a été tapé
  p.ctx.srgCalculer_(p.ss, p.ctx.plgAujourdhui_(), { saisie: { l1: 1, c1: 1, l2: 1, c2: 1 } });
  egal([p.de('B0012', 'colHeures'), p.serie('B0012')[31] || '', p.pa().textes[p.ligne('B0012') + ':' + p.G.colHeures]], [9, '', GRIS]);
  // la frappe suivante est une initiale : elle écrit aussi la saisie en file
  p.ecrire('B0012', '2026-11-24', 'p');
  saisir(p, 'B0012', '2026-11-24', 'p');
  egal([p.serie('B0012')[31], p.de('B0012', 'colHeures'), fileG(p), p.erreurs()], [9, 9, [], []]);
});
test('(1.21 bis) LE PROGRAMME DE PUBLICATION n’a pas de « propriétés du document » : son passage redessine la grille sans erreur dans le journal ; une saisie de gauche en file n’est pas perdue', () => {
  const p = installe();
  p.g.verrouOccupe = true;
  egal(saisirG(p, 'B0012', 'colHeures', 9), 'en file');
  p.g.verrouOccupe = false;
  const [pub, g2] = publication(p);
  egal(pub.lire('PropertiesService.getDocumentProperties()'), null);
  pub.pubAtelier_(p.ss, { semaines: {}, echecs: {} });
  egal([g2.journal.filter(x => x[0] === 'console').map(x => x[2]), fileG(p).length], [[], 1]);
  // la frappe suivante écrit la saisie en file, et la grille la montre
  p.ecrire('B0012', '2026-11-24', 'p');
  saisir(p, 'B0012', '2026-11-24', 'p');
  egal([p.serie('B0012')[31], p.de('B0012', 'colHeures'), fileG(p), p.erreurs()], [9, 9, [], []]);
});
test('(1.19) la ligne « ➕ » n’attend plus le verrou : une case tapée est gardée telle quelle, même verrou occupé ; une réécriture complète de la grille la relit avant d’écrire', () => {
  const p = installe(), b = brouillon111(p), G = b.G, sh = b.sh;
  p.g.verrouOccupe = true;
  let x = sh.getRange(b.lb(), G.colChantier); x.setValue('LES LILAS');
  egal(p.ctx.pagSurEdition_(p.ss, sh, x, 'LES LILAS'), 'brouillon');
  x = sh.getRange(b.lb(), G.colCdt); x.setValue('P');
  egal([p.ctx.pagSurEdition_(p.ss, sh, x, 'P'), p.pa().lignes[b.lb() - 1][0]], ['brouillon', '➕ P']);
  p.g.verrouOccupe = false;
  // une case de la ligne « ➕ » tapée sans être traitée, puis une réécriture complète (Vérifier l'atelier) : la case est gardée
  sh.getRange(b.lb(), G.colType).setValue('Plinthes');
  p.calculer({ force: true });
  egal(p.pa().lignes[b.lb() - 1].slice(0, 3), ['➕ P', 'LES LILAS', 'Plinthes']);
  egal(p.erreurs(), []);
});

console.log('\nPlanning 1.19 — le calendrier des absences connues d’avance');
const CAL = 'CALENDRIER 2026-2027', CAL_LU = 'CALENDRIER (lu par le programme)';
test('(1.19) les règles du calendrier : les codes (½, 1/2, /2, minuscules, mots entiers), l’année scolaire sans chevauchement, les jours compilés en périodes, une case de semaine jamais écrasée', () => {
  const g = creerFaux({ classeurs: { P: { onglets: {} } }, actif: 'P' }), c = charger(g, ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Prevision.gs', 'PrevisionAtelier.gs', 'Calendrier.gs']);
  const code = v => { const x = c.caCode_(v); return x === null ? null : (x.inconnu ? '?' + x.texte : x.propre + ':' + x.libelle); };
  egal(['f', ' 1/2 f ', 'F/2', '½e', 'rc', 'Rc', 'formation', 'École', 'récup', 'zz', '', null].map(code),
    ['F:Formation', '½F:Formation', '½F:Formation', '½E:École', 'Rc:Récupération', 'Rc:Récupération', 'F:Formation', 'E:École', 'Rc:Récupération', '?zz', null, null]);
  const b = c.caBornes_(2026), b2 = c.caBornes_(2027);
  egal([b.nom, b.lundi, b.fin, b.jours.length, b2.lundi, b.fin < b2.lundi], ['CALENDRIER 2026-2027', '2026-08-31', '2027-08-27', 260, '2027-08-30', true]);
  egal(['2026-12-15', '2026-08-31', '2026-08-28', '2027-08-27', '2027-08-30'].map(x => c.caAnneeDe_(x)), [2026, 2026, 2025, 2026, 2027]);
  egal([c.caAnneeDeNom_('CALENDRIER 2026-2027'), c.caAnneeDeNom_('CALENDRIER 2026-2028'), c.caAnneeDeNom_(CAL_LU), c.caEtiquette_('2026-08-31'), c.caSemaine_('2026-08-31'), c.caSemaine_('2026-09-01')],
    [2026, 0, 0, 'lu 31/08', 'S36', '']);
  egal(c.caCompiles_([{ nom: 'Paul M.', jour: '2026-12-21', libelle: 'Formation', demi: false }, { nom: 'Paul M.', jour: '2026-12-18', libelle: 'Formation', demi: false },
    { nom: 'Paul M.', jour: '2026-12-22', libelle: 'Congés', demi: false }, { nom: 'Thomas R.', jour: '2026-12-18', libelle: 'École', demi: true }]),
    [['calendrier', 'Paul M.', '2026-12-18', '2026-12-21', 'journée', 'Formation'], ['calendrier', 'Paul M.', '2026-12-22', '2026-12-22', 'journée', 'Congés'],
      ['calendrier', 'Thomas R.', '2026-12-18', '2026-12-18', 'matin', 'École']], 'vendredi puis lundi : une seule période');
  const F = { libelle: 'Formation', demi: false }, C = { libelle: 'Congés', demi: false }, dF = { libelle: 'Formation', demi: true };
  const cas = (v, a, n, acc) => { const x = c.caCase_(v, a, n, acc || ''); return [x.valeur, x.change, !!x.signal]; };
  egal([cas('', null, F), cas('901 LES TILLEULS', null, F), cas('Formation', F, C), cas('Formation', F, null), cas('Formation', F, null, 'Formation'),
    cas('Férié', null, F), cas('½ Formation', null, dF), cas('', null, dF), cas('Formation\n901 LES TILLEULS', F, null)],
    [['Formation', true, false], ['901 LES TILLEULS', false, true], ['Congés', true, false], ['', true, false], ['Formation', false, true],
      ['Férié', false, false], ['½ Formation', false, false], ['½ Formation', true, false], ['Formation\n901 LES TILLEULS', false, true]]);
  egal(['Formation', 'École', '½ Congés', 'RTT', 'Récupération', 'Absent', 'Férié'].map(x => c.paPhraseAbsent_('Paul M.', x)),
    ['Paul M. est en formation ce jour-là', 'Paul M. est à l’école ce jour-là', 'Paul M. est en congés ce jour-là', 'Paul M. est en RTT ce jour-là',
      'Paul M. est en récupération ce jour-là', 'Paul M. est absent ce jour-là', 'Paul M. ne travaille pas (férié) ce jour-là']);
});
const calendrier = p => {
  p.ctx.menuCalendrier();
  const cal = p.g.onglet('PLANNING', CAL), sh = p.ss.getSheetByName(CAL), jours = p.ctx.caBornes_(2026).jours;
  const col = iso => 3 + jours.indexOf(iso), ligne = gars => cal.lignes.findIndex(x => x[0] === gars) + 1;
  const taper = (gars, iso, v) => { p.g.journal.length = 0; const x = sh.getRange(ligne(gars), col(iso)); x.setValue(v); return p.ctx.cagSurEdition_(p.ss, sh, x); };
  const lu = () => (p.g.onglet('PLANNING', CAL_LU) ? p.g.onglet('PLANNING', CAL_LU).lignes.slice(1).filter(x => x && x[1]).map(x => x.slice(0, 6)) : []);
  return { cal, sh, col, ligne, taper, lu, de: (gars, iso) => String(cal.lignes[ligne(gars) - 1][col(iso) - 1] || '') };
};
test('(1.19) le menu crée l’onglet de l’année : les gars de SALARIÉS et leur équipe, les semaines et les dates, la liste des codes ; relancé, il complète sans rien retirer ; l’année suivante se crée vide', () => {
  const p = installe(), k = calendrier(p);
  assert.ok(k.cal, j(p.g.noms('PLANNING')));
  egal([k.cal.lignes[1].slice(0, 3), k.cal.lignes[2].slice(2, 4), k.cal.lignes[k.ligne('Paul M.') - 1][1], k.cal.lignes[k.ligne('Thomas R.') - 1][1]],
    [['Gars', 'Équipe', 'S36'], ['lu 31/08', 'ma 01/09'], 'Atelier', 'Atelier']);
  assert.ok(/est créé/.test(p.g.ui.alertes[p.g.ui.alertes.length - 1].texte), j(p.g.ui.alertes));
  const avant = k.cal.lignes.filter(x => x[0]).length;
  p.ctx.menuCalendrier();
  egal(k.cal.lignes.filter(x => x[0]).length, avant, 'relancé : rien en double');
  p.ctx.menuCalendrierSuivant();
  const s = p.g.onglet('PLANNING', 'CALENDRIER 2027-2028');
  egal([s.lignes[2][2], s.lignes.slice(3).every(r => r.slice(2).every(v => v === '' || v === undefined))], ['lu 30/08', true]);
  p.ctx.menuCalendrierSuivant();
  assert.ok(/existe déjà/.test(p.g.ui.alertes[p.g.ui.alertes.length - 1].texte));
  egal(p.g.ui.alertes.filter(x => /Pas fait/.test(x.texte)), []);
  egal(p.erreurs(), []);
});
test('(1.19) une absence tapée : « f » devient « F », elle est compilée, écrite dans la case VIDE d’une semaine déjà créée ; la prévision refuse ce gars ce jour-là (« est en formation ») ; effacée : la case est vidée', () => {
  const p = installe(), k = calendrier(p);
  egal(k.taper('Paul M.', '2026-11-25', 'f'), 'recalculé');
  egal([k.de('Paul M.', '2026-11-25'), k.lu()], ['F', [['calendrier', 'Paul M.', '2026-11-25', '2026-11-25', 'journée', 'Formation']]]);
  egal(p.cases('2026-S48', 'Paul M.')[2], 'Formation');
  assert.ok(/Paul M\. est en formation ce jour-là/.test(p.frappe('B0012', '2026-11-25', 'p').join(' ')), j(p.toasts()));
  // une case déjà remplie n'est jamais écrasée : c'est dit
  p.frappe('B0012', '2026-11-26', 'p');
  const plein = p.cases('2026-S48', 'Paul M.')[3];
  assert.ok(plein.indexOf('B0012') > -1, plein);
  k.taper('Paul M.', '2026-11-26', '1/2 c');
  egal([k.de('Paul M.', '2026-11-26'), p.cases('2026-S48', 'Paul M.')[3]], ['½C', plein]);
  assert.ok(/contient déjà/.test(p.toasts().join(' ')), j(p.toasts()));
  // un code inconnu : dit, pas compté
  k.taper('Paul M.', '2026-11-27', 'zz');
  assert.ok(/Pas un code/.test(p.toasts().join(' ')), j(p.toasts()));
  // effacée : la case de la semaine est vidée
  k.taper('Paul M.', '2026-11-25', '');
  egal([p.cases('2026-S48', 'Paul M.')[2], k.lu().length], ['', 1]);
  egal(p.erreurs(), []);
});
test('(1.19) une semaine pas encore créée : l’absence compte tout de suite (placement refusé), puis « Créer la semaine suivante » l’écrit dans la case, à la place du chantier recopié', () => {
  const p = installe(), k = calendrier(p);
  k.taper('Paul M.', '2026-12-02', 'F');
  assert.ok(/Paul M\. est en formation ce jour-là/.test(p.frappe('B0012', '2026-12-02', 'p').join(' ')), j(p.toasts()));
  p.ss.setActiveSheet(p.ss.getSheetByName('2026-S48'));
  p.ctx.menuSemaineSuivante();
  egal(p.cases('2026-S49', 'Paul M.')[2], 'Formation');
  assert.ok(/absences du calendrier sont écrites \(1 jour/.test(p.g.ui.alertes[p.g.ui.alertes.length - 1].texte), j(p.g.ui.alertes));
  egal(p.erreurs(), []);
});
test('(1.19) une rafale dans le calendrier : chaque frappe compile, mais la charge (le long calcul) n’est refaite qu’UNE fois, par la dernière', () => {
  const p = installe(), k = calendrier(p);
  let calculs = 0;
  const srg = p.ctx.srgCalculer_;
  p.ctx.srgCalculer_ = function () { calculs++; return srg.apply(this, arguments); };
  let r2 = '';
  p.g.pendantVerrou = () => { r2 = k.taper('Thomas R.', '2026-11-26', 'E'); };
  const r1 = k.taper('Paul M.', '2026-11-25', 'F');
  egal([r2, r1, calculs, k.lu().length], ['recalculé', 'rien', 1, 2]);
});

test('(1.19, relecture) une colonne insérée par erreur dans le calendrier : rien n’est retiré des semaines, les absences déjà prises comptent encore, c’est dit ; le menu refuse de réécrire les dates', () => {
  const p = installe(), k = calendrier(p);
  k.taper('Paul M.', '2026-11-25', 'F');
  egal(p.cases('2026-S48', 'Paul M.')[2], 'Formation');
  const titre = k.cal.lignes[2][k.col('2026-11-24') - 1];
  k.sh.getRange(3, k.col('2026-11-24')).setValue('xx');      // les dates ne sont plus à leur place
  k.taper('Thomas R.', '2026-11-26', 'E');
  egal([p.cases('2026-S48', 'Paul M.')[2], k.lu().map(x => x[1])], ['Formation', ['Paul M.']]);
  assert.ok(/plus à leur place/.test(p.toasts().join(' ')), j(p.toasts()));
  assert.ok(/Paul M\. est en formation/.test(p.frappe('B0012', '2026-11-25', 'p').join(' ')));
  p.g.ui.alertes.length = 0;
  p.ctx.menuCalendrier();
  assert.ok(p.g.ui.alertes.some(x => /plus à leur place/.test(x.texte) && /Rien n’a été modifié/.test(x.texte)), j(p.g.ui.alertes));
  egal([k.cal.lignes[2][k.col('2026-11-24') - 1], titre !== 'xx'], ['xx', true]);
});
test('(1.19, relecture) une saisie de gauche mise en file pendant une frappe dans le calendrier est écrite par celle-ci ; « Placer une série » saute un jour du calendrier même quand la case est déjà remplie', () => {
  const p = installe(), k = calendrier(p);
  // la case de Thomas R. le 25 est remplie (B0103) ; le calendrier ne l'écrase pas, mais « Placer une série » saute ce jour-là
  p.frappe('B0103', '2026-11-25', 't');
  k.taper('Thomas R.', '2026-11-25', 'R');
  assert.ok(p.cases('2026-S48', 'Thomas R.')[2].indexOf('B0103') > -1);
  p.ss.setActiveSheet(p.ss.getSheetByName(PA)); p.pa().selection = [p.ligne('B0012'), p.col('2026-11-25'), 1, 2];
  p.g.ui.reponses = [{ bouton: 'OK', texte: 't' }]; p.g.ui.alertes.length = 0;
  const r = p.ctx.menuPlacerSerie();
  assert.ok(/mer\. 25\/11 : Thomas R\. est en RTT/.test(r.message || j(p.g.ui.alertes)), r.message || j(p.g.ui.alertes));
  // une saisie de gauche en file (verrou occupé) : la frappe suivante dans le calendrier l'écrit
  p.g.verrouOccupe = true;
  egal(saisirG(p, 'B0012', 'colHeures', 30), 'en file');
  p.g.verrouOccupe = false;
  k.taper('Paul M.', '2026-11-27', 'C');
  egal([fileG(p).length, p.serie('B0012')[31], p.pa().textes[p.ligne('B0012') + ':' + p.G.colHeures]], [0, 30, NOIR]);
  egal(p.erreurs(), []);
});

console.log('\nPlanning 1.22 — une ligne de titre par type de séries');
// les lignes de titre de la grille : [ligne, texte]
const titres122 = p => p.pa().lignes.map((l, i) => [i + 1, l]).filter(x => x[1] && x[1][p.G.colNumero - 1] === '▾').map(x => [x[0], x[1][1]]);
const propre122 = (p, l, texte) => { const f = p.pa(), v = f.lignes[l - 1].map(x => (x === undefined ? '' : x)), T = p.ctx.lire('PA_TITRE_FOND'); let fonds = true;
  for (let c = 1; c <= 132; c++) if (f.fonds[l + ':' + c] !== T) fonds = false;
  egal([v.filter(x => x !== ''), v[1], fonds, f.textes[l + ':2'], f.textes[l + ':7'], f.gras[l + ':2']], [[texte, '▾'], texte, true, NOIR, T, 'bold'], 'le titre « ' + texte + ' », ligne ' + l); };
test('(1.22) un titre fin au-dessus de chaque type, rien dans les jours ; ni série, ni numéro : la charge, « à jour », le curseur et l’alerte des commandes l’ignorent ; « ➕ » reste en bas', () => {
  const p = installe(), f = p.pa();
  egal([titres122(p), p.ligne('B0012'), p.ligne('B0103'), f.lignes[13][0], f.lignes.length], [[[10, 'HUISSERIES'], [12, 'ÉTAGÈRES']], 11, 13, '➕', 14]);
  propre122(p, 10, 'HUISSERIES'); propre122(p, 12, 'ÉTAGÈRES');
  egal([10, 11, 12, 13].map(l => [f.hauteurs[l] || 21, f.tailles[l + ':2']]), [[21, 11], [21, 9], [21, 11], [21, 9]], '(1.23) 30 % plus haut que 16, texte en 11');
  egal([p.ctx.pagAJour_(p.ss).ok, p.ctx.pagAlertes_(p.ss).ecrites, p.temoin()], [true, 0, 'Rien à signaler.']);
  p.ss.setActiveSheet(p.ss.getSheetByName(PA)); f.selection = [12, p.col('2026-11-25'), 1, 2];
  egal(p.ctx.pagCurseur_(p.ss), {});
  // un type vide, un type écrit de deux façons, une série qui attend son numéro (1.23 : sous le titre de son type)
  const g = p.ctx.paGrille_({ aujourdhui: '2026-11-19', nbSemaines: 2, gars: [], ferie: () => 'férié', placements: {}, charge: {}, brouillon: true, types: [],
    series: [['B0001', 'Gaines techniques'], ['B0002', ''], ['B0003', 'gaines  Techniques']].map(x => ({ numero: x[0], chantier: 'LES LILAS', type: x[1], delai: '2026-S48' })), enAttente: [{ etiquette: '⏳a3f9', chantier: 'LES LILAS', type: 'Plinthes' }] });
  egal(g.titres.map(l => g.valeurs[l - 1][1]), ['SANS TYPE', 'GAINES TECHNIQUES', 'PLINTHES']);
  egal([g.numeros, g.ligBrouillon, g.valeurs.length], [['', 'B0002', '', 'B0001', 'B0003', '', '⏳a3f9', ''], g.valeurs.length, g.lig1 + 7]);
  egal(p.ctx.paGrille_({ aujourdhui: '2026-11-19', nbSemaines: 2, gars: [], series: [], enAttente: [], brouillon: true }).titres, [], 'aucune série : aucun titre');
  egal(p.erreurs(), []);
});
test('(1.22) une frappe SUR un titre (un jour, le nom, le signe caché, la case effacée) : rien n’est pris ni calculé, le titre est remis, et c’est dit', () => {
  const p = installe(), sh = p.ss.getSheetByName(PA), series = j(p.series.lignes), semaines = j(p.sem('2026-S48').lignes);
  let calculs = 0; const srg = p.ctx.srgCalculer_; p.ctx.srgCalculer_ = function () { calculs++; return srg.apply(this, arguments); };
  [[p.col('2026-11-25'), 'p', undefined], [p.G.colChantier, 'LES LILAS', 'ÉTAGÈRES'], [p.G.colChantier, '', 'ÉTAGÈRES'], [p.G.colNumero, 'ok', '▾'], [p.G.colNumero, '', '▾'], [p.G.colQte, 12, undefined], [p.G.colCdt, 'Paul', undefined]].forEach(x => {
    p.g.journal.length = 0;
    const c = sh.getRange(12, x[0]); c.setValue(x[1]).setBackground('#BDD7EE').setFontColor('#123456');
    egal(p.ctx.pagSurEdition_(p.ss, sh, c, x[1] === '' ? undefined : String(x[1]), x[2]), 'titre', j(x));
    assert.ok(p.toasts().length === 1 && /ligne de titre/.test(p.toasts()[0]), j(p.toasts()));
    propre122(p, 12, 'ÉTAGÈRES');
  });
  // … un recalcul seulement pour « N° » (deux frappes ici) : voir le test suivant
  egal([calculs, j(p.series.lignes) === series, j(p.sem('2026-S48').lignes) === semaines, file(p), fileG(p), p.erreurs()], [2, true, true, [], [], []]);
  // le verrou est occupé : le message est le même, rien n'est mis en file
  p.g.verrouOccupe = true; p.g.journal.length = 0;
  const o = sh.getRange(12, p.col('2026-11-25')); o.setValue('p');
  egal([p.ctx.pagSurEdition_(p.ss, sh, o, 'p'), /ligne de titre/.test(p.toasts().join('')), file(p)], ['titre', true, []]);
  p.g.verrouOccupe = false; p.calculer(); egal(p.pa().lignes[11].filter(v => v !== ''), ['ÉTAGÈRES', '▾']);
  // une série arrive pendant l'attente du verrou (les lignes glissent) : la grille entière est remise, aucune série n'est couverte par un titre
  const c = sh.getRange(12, p.col('2026-11-25')); c.setValue('p');
  p.g.pendantVerrou = () => { p.series.lignes.push(['B0104', 'LES LILAS', 'Huisseries', '2026-S49', 'à planifier', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-0004-aaaa', '']); p.calculer(); };
  egal(p.ctx.pagSurEdition_(p.ss, sh, c, 'p'), 'titre');
  egal([titres122(p), p.ligne('B0012'), p.ligne('B0104'), p.ligne('B0103')], [[[10, 'HUISSERIES'], [13, 'ÉTAGÈRES']], 11, 12, 14]);
});
test('(1.22, relecture) le signe invisible d’un titre COLLÉ sur une série (sa case « N° », ou toute la ligne de titre) : la série revient dans la grille', () => {
  const p = installe(), sh = p.ss.getSheetByName(PA);
  p.series.lignes.push(SERIE('B0104', 'LES LILAS', 'Huisseries', '2026-S49')); p.calculer();
  const avant = j(p.pa().lignes), series = j(p.series.lignes);
  [[p.G.colNumero, 1], [1, 132]].forEach(x => {
    const c = sh.getRange(11, x[0], 1, x[1]);
    c.setValues(sh.getRange(10, x[0], 1, x[1]).getValues());
    egal(p.ctx.pagSurEdition_(p.ss, sh, c, undefined, undefined), 'titre');
    egal([j(p.pa().lignes) === avant, j(p.series.lignes) === series, p.ligne('B0012')], [true, true, 11]);
  });
  egal(p.erreurs(), []);
});
test('(1.22, relecture) une saisie de gauche en file, écrite par une frappe dans le calendrier des absences : son gris s’en va aussi', () => {
  const p = installe();
  p.g.verrouOccupe = true; egal(saisirG(p, 'B0012', 'colHeures', 28), 'en file'); p.g.verrouOccupe = false;
  const r = p.ctx.pagViderFileG_(p.ss, '2026-11-19');
  egal([r.lourd, r.rects.length], [true, 1]);
  p.ctx.srgCalculer_(p.ss, '2026-11-19', { saisie: r.rects });
  egal([p.de('B0012', 'colHeures'), p.pa().textes[p.ligne('B0012') + ':' + p.G.colHeures]], [28, NOIR]);
});
test('(1.22) la poignée tirée PAR-DESSUS un titre : initiales, conducteur, heures vont aux séries du dessus et du dessous ; le titre est remis, sans gris', () => {
  const p = installe(), sh = p.ss.getSheetByName(PA);
  const tirer = (c, v) => { const x = sh.getRange(11, c, 3, 1); x.setValues([[v], [v], [v]]).setBackground('#FFFFFF'); p.g.journal.length = 0; return p.ctx.pagSurEdition_(p.ss, sh, x); };
  tirer(p.col('2026-11-24'), 'p');
  egal([p.caseDe('B0012', '2026-11-24'), p.caseDe('B0103', '2026-11-24'), p.toasts()], ['P', 'P', []]);
  egal(p.cases('2026-S48', 'Paul M.')[1].split('\n').filter(x => /^B0/.test(x)).map(x => x.slice(0, 5)).sort(), ['B0012', 'B0103']);
  propre122(p, 12, 'ÉTAGÈRES');
  [['colCdt', 'Paul', 32], ['colHeures', 14, 31], ['colQte', 5, 30]].forEach(x => {
    egal(tirer(p.G[x[0]], x[1]).faits, 2);
    egal([p.serie('B0012')[x[2]], p.serie('B0103')[x[2]], p.de('B0012', x[0]), p.de('B0103', x[0])], [x[1], x[1], x[1], x[1]]);
    propre122(p, 12, 'ÉTAGÈRES');
    ['B0012', 'B0103'].forEach(n => assert.ok(p.pa().textes[p.ligne(n) + ':' + p.G[x[0]]] !== GRIS, x[0] + ' ' + n + ' : plus de gris'));
  });
  // l'accusé de réception (en gris) passe aussi par-dessus le titre, qui reste vide
  const numeros = ['', 'B0012', '', 'B0103'], x = sh.getRange(11, p.col('2026-12-01'), 3, 1); x.setValues([['t'], ['t'], ['t']]);
  egal(p.ctx.pagAccuser_(sh, x.getValues(), { l1: 11, c1: p.col('2026-12-01'), l2: 13, c2: p.col('2026-12-01') }, 10, numeros, [{ nom: 'Thomas R.', code: 'T', couleur: '#C6E0B4' }], sh.getRange(1, 1, 14, 12).getValues()), true);
  egal(x.getValues(), [['T'], [''], ['T']]);
  egal(p.erreurs(), []);
});
test('(1.22) les hauteurs ne sont réglées que quand un titre change de place : jamais par une frappe ordinaire ; un titre qui part rend sa hauteur ; la publication dessine la même grille', () => {
  const p = installe(), f = p.pa(), vus = []; const h = p.ss.getSheetByName(PA);
  ['setRowHeights', 'setRowHeightsForced'].forEach(m => { const vrai = h[m]; h[m] = (l, n, v) => { vus.push([l, n, v]); return vrai(l, n, v); }; });
  p.frappe('B0012', '2026-11-25', 'p'); saisirG(p, 'B0012', 'colDelai', 'S50'); saisirG(p, 'B0103', 'colHeures', 7);
  egal(vus, []);
  p.series.lignes.push(SERIE('B0104', 'LES LILAS', 'Huisseries', '2026-S49')); p.calculer();
  egal([titres122(p).map(x => x[0]), vus, f.tailles['12:2'], f.tailles['13:2']], [[10, 13], [[12, 1, 21], [13, 1, 21]], 9, 11]);
  const [pub, g2] = publication(p), ecritures = f.ecritures;
  pub.srgCalculer_(p.ss, '2026-11-19');
  egal([f.ecritures, g2.journal.filter(x => x[0] === 'console')], [ecritures, []]);
  p.serie('B0103')[4] = 'annulée'; p.calculer();
  egal([titres122(p), f.tailles['13:2'], f.lignes[12][0]], [[[10, 'HUISSERIES']], 9, '➕']);
  // les titres fins laissés par le planning 1.22 (16) : « Vérifier l'atelier » remet tout à la bonne hauteur
  f.hauteurs[10] = 16; f.hauteurs[12] = 16; f.tailles['10:2'] = 9; p.ctx.plgVerifierAtelier_(p.ss);
  egal([f.hauteurs[10], f.hauteurs[12], f.tailles['10:2'], f.tailles['11:2']], [21, 21, 11, 9]);
  egal(p.erreurs(), []);
});
test('(1.22) le gris « reçue » s’en va dès que la saisie de gauche est écrite : heures, délai, désignation, même si rien d’autre ne change dans la grille', () => {
  const p = installe(), c = k => p.pa().textes[p.ligne('B0012') + ':' + p.G[k]];
  [['colHeures', 21], ['colHeures', 22], ['colDesignation', 'Bât. A'], ['colDelai', 'S49'], ['colCdt', 'Paul'], ['colQte', 4]].forEach(x => { saisirG(p, 'B0012', x[0], x[1]); egal(c(x[0]), NOIR, j(x)); });
  egal(p.erreurs(), []);
});

console.log('\nPlanning 1.23 — les séries sans numéro dans le groupe de leur type');
test('(1.23) le tri, la règle : dans chaque type, les séries numérotées (par délai), puis les « ⏳ » et les prévues mêlées, par délai (sans délai : en bas) ; plus de titre « SANS NUMÉRO »', () => {
  const r = R(), s = (numero, type, delai) => ({ numero: numero, chantier: 'LES LILAS', type: type, delai: delai, heures: 7, jours: 1, reste: 1 });
  const a = (n, type, delai, prevue) => ({ etiquette: '⏳' + n, prevue: !!prevue, chantier: 'LES TILLEULS', type: type, delai: delai, heures: 7 });
  const g = r.paGrille_({ aujourdhui: '2026-11-19', nbSemaines: 6, heuresJour: 7, gars: [], ferie: () => '', placements: {}, charge: {}, brouillon: true,
    types: r.srTypes_([['Huisseries', '', '', ''], ['Plinthes', '', '', ''], ['Étagères', '', '', '']]),
    series: [s('B0003', 'Étagères', '2026-S48'), s('B0002', 'Huisseries', ''), s('B0001', 'Huisseries', '2026-S51')],
    enAttente: [a('aaa1', 'Étagères', '2026-S47'), a('aaa2', 'Huisseries', '', true), a('aaa3', 'huisseries', '2026-S50'), a('aaa4', 'Huisseries', '2026-S48', true), a('aaa5', 'Plinthes', '2026-S49', true), a('aaa6', 'Huisseries', '2026-S50', true), a('aaa7', 'Type retiré', '2026-S47')] });
  egal(g.numeros, ['', 'B0001', 'B0002', '⏳aaa4', '⏳aaa3', '⏳aaa6', '⏳aaa2', '', '⏳aaa5', '', 'B0003', '⏳aaa1', '', '⏳aaa7', '']);
  egal(g.titres.map(l => [l, g.valeurs[l - 1][1]]), [[g.lig1, 'HUISSERIES'], [g.lig1 + 7, 'PLINTHES'], [g.lig1 + 9, 'ÉTAGÈRES'], [g.lig1 + 12, 'TYPE RETIRÉ']]);
  egal([g.ligBrouillon, g.valeurs.length], [g.lig1 + 14, g.lig1 + 14], 'la ligne « ➕ » reste la dernière');
  // une frappe sur un titre qui n'a que des séries sans numéro : le bon titre est remis
  egal([g.lig1, g.lig1 + 7, g.lig1 + 12].map(l => r.paTitreVoulu_(g.valeurs, l - 1)), ['HUISSERIES', 'PLINTHES', 'TYPE RETIRÉ']);
  // le reste à placer les compte comme avant (S48 et avant : B0003, aaa1, aaa4 et aaa7, un jour chacune)
  egal(g.valeurs[g.lig1 - 3].filter(v => v !== '').slice(1, 3), ['2', '4']);
});
test('(1.23) dans le Sheet : une prévue rangée parmi les huisseries se place, se modifie, se lance et s’annule comme avant ; son délai la déplace dans son groupe ; la poignée passe de la série numérotée à elles', () => {
  const p = installe(), b = brouillon111(p), G = b.G, sh = p.ss.getSheetByName(PA);
  const creer = (precision, delai, n) => { b.remplir('LES LILAS', 'Huisseries', precision, delai, 14); b.taper(G.colNumero, n); return p.series.lignes[p.series.lignes.length - 1]; };
  const s1 = creer('Bât. A', '50', 'prévue'), s2 = creer('Bât. B', '49', 'ok');
  const ou = s => p.pa().lignes.findIndex(x => x[G.colNumero - 1] === s[0]) + 1, colonne = iso => p.col(iso);
  egal([titres122(p), p.ligne('B0012'), ou(s2), ou(s1), p.ligne('B0103'), b.lb()], [[[10, 'HUISSERIES'], [14, 'ÉTAGÈRES']], 11, 12, 13, 15, 16]);
  // le délai change : elle passe devant l'autre, et garde ce qu'elle montre
  b.taper(G.colDelai, 48, ou(s1));
  egal([s1[3], ou(s1), ou(s2), p.pa().lignes[11].slice(1, 5)], ['2026-S48', 12, 13, ['LES LILAS', 'Huisseries', 'Bât. A', 'S48']]);
  // la poignée : le conducteur, puis une initiale, de la série numérotée jusqu'aux deux autres (et par-dessus le titre suivant)
  const tirer = (c, v) => { const x = sh.getRange(11, c, 5, 1); x.setValues([[v], [v], [v], [v], [v]]); return p.ctx.pagSurEdition_(p.ss, sh, x); };
  tirer(G.colCdt, 'Paul');
  egal([p.serie('B0012')[32], s1[32], s2[32], p.serie('B0103')[32]], ['Paul', 'Paul', 'Paul', 'Paul']);
  tirer(colonne('2026-11-25'), 'p');
  egal([11, 12, 13, 14, 15].map(l => p.pa().lignes[l - 1][colonne('2026-11-25') - 1]), ['P', 'P', 'P', '', ''], 'la quatrième est refusée (trois travaux par jour au plus), et c’est dit');
  assert.ok(/Pas pris : B0103, .*contient déjà 3 travaux/.test(p.toasts().join(' ')), j(p.toasts()));
  propre122(p, 14, 'ÉTAGÈRES');
  egal([b.lb(), p.pa().lignes.length, p.ctx.pagAJour_(p.ss).ok, p.erreurs()], [16, 16, true, []]);
  // « Faite ✎ » tirée par-dessus elles : seules les séries numérotées sont faites ; rien ne reste écrit sur les autres
  tirer(G.colFaite, 'x');
  egal([p.serie('B0012')[4], p.serie('B0103')[4], s1[4], s2[4], [11, 12, 13, 14, 15].map(l => p.pa().lignes[l - 1][G.colFaite - 1])], ['faite', 'faite', '', '', ['19/11', '', '', '', '19/11']], j(p.toasts()));
  tirer(G.colFaite, '');
  egal([p.serie('B0012')[14] || '', [11, 12, 13].map(l => p.pa().lignes[l - 1][G.colFaite - 1]), titres122(p).map(x => x[0])], ['', ['', '', ''], [10, 14]]);
  // « ok » sur la prévue : lancée ; puis annulée en effaçant son « ⏳ » ; l'autre ne bouge pas
  const etq = p.ctx.srEtiquetteDeNumero_(s1[0]), frapper = (l, v, avant) => { const x = sh.getRange(l, G.colNumero); x.setValue(v); return p.ctx.pagSurEdition_(p.ss, sh, x, v === '' ? undefined : v, avant); };
  egal([frapper(ou(s1), 'ok', s1[0]), s1[0]], [{ lancee: etq }, etq]);
  egal(frapper(ou(s1), '', etq), { annulee: etq });
  egal([s1[4], ou(s2), p.ligne('B0012'), p.ligne('B0103'), titres122(p).map(x => x[0])], ['annulée', 12, 11, 14, [10, 13]]);
  egal(p.erreurs(), []);
});

console.log('\nPlanning 1.24 — « ok » tout de suite, les largeurs de Franck');
const GRIS_T = R().lire('PA_TEXTE').gris;
// (1.24) une frappe « ok » telle que Google la donne : la valeur tapée, rien avant ; ligne = celle de la ligne « ➕ » par défaut
const okPlus = (p, b, mot, ligne) => { p.g.journal.length = 0; const x = b.sh.getRange(ligne || b.lb(), b.G.colNumero); x.setValue(mot || 'ok'); return p.ctx.pagSurEdition_(p.ss, b.sh, x, mot || 'ok', undefined); };
const numeroDe = (p, l) => String(p.pa().lignes[l - 1][p.G.colNumero - 1] || '');
test('(1.24) « ok » : « ⏳ » et la ligne en gris AVANT toute création ; la série est écrite et montrée (avec une ligne « ➕ » vide dessous) même si un autre dessin tient le verrou', () => {
  const p = installe(), b = brouillon111(p), G = b.G;
  b.remplir('LES LILAS', 'Huisseries', 'Bât. A', '50', 12);
  const l = b.lb(), vus = [];
  p.g.surAppel = nom => { if (nom === 'Sheet.appendRow') vus.push([numeroDe(p, l), p.pa().textes[l + ':' + G.colChantier]]); };
  p.g.verrouOccupe = true;
  const r = okPlus(p, b); p.g.surAppel = null;
  const s = b.attente();
  egal([vus, s.length, r], [[['⏳', GRIS_T]], 1, { creee: p.ctx.srEtiquetteDeNumero_(s[0][0]) }]);
  egal([p.pa().lignes[l - 1].slice(1, 5), numeroDe(p, l), p.pa().textes[l + ':' + G.colChantier], b.lb(), numeroDe(p, l + 1)], [['LES LILAS', 'Huisseries', 'Bât. A', 'S50'], s[0][0], GRIS_T, l + 1, '']);
  assert.ok(/Sa ligne reste grise/.test(p.toasts().join(' ')), j(p.toasts()));
  // le verrou rendu : la frappe suivante range la série dans le groupe de son type, en noir ; rien n'est doublé
  p.g.verrouOccupe = false;
  p.frappe('B0012', '2026-11-24', 't'); p.calculer();
  egal([ligneN(p, s[0][0]), p.ligne('B0012'), titres122(p), b.attente().length, p.ctx.pagAJour_(p.ss).ok, p.erreurs()], [12, 11, [[10, 'HUISSERIES'], [13, 'ÉTAGÈRES']], 1, true, []]);
});
test('(1.24) trois « ok » qui s’enchaînent pendant que le premier attend son dessin : trois séries, une seule fois chacune ; un seul dessin les range toutes', () => {
  const p = installe(), b = brouillon111(p);
  const faire = (nom, delai) => { b.remplir('LES LILAS', 'Plinthes', nom, delai, 7); p.g.maintenant += 1000; return okPlus(p, b); };
  let dessins = 0; const vrai = p.ctx.paGrille_; p.ctx.paGrille_ = c => { dessins++; return vrai(c); };
  p.g.pendantVerrou = () => { p.g.maintenant += 1000; p.g.pendantVerrou = () => { p.g.maintenant += 1000; faire('Bât. C', '49'); }; faire('Bât. B', '50'); };
  faire('Bât. A', '51');
  egal([b.attente().map(r => r[25]), dessins], [['Bât. A', 'Bât. B', 'Bât. C'], 1], j(p.toasts()));
  const l = p.pa().lignes, h = l.findIndex(x => x[1] === 'PLINTHES');
  egal([l.slice(h + 1, h + 4).map(x => x[3]), l.length, b.lb(), p.ctx.pagAJour_(p.ss).ok, p.erreurs()], [['Bât. C', 'Bât. B', 'Bât. A'], b.lb(), b.lb(), true, []]);
});
test('(1.24) « ok » pendant qu’une autre frappe redessine la grille : ni la série créée, ni ce qui est déjà tapé pour la suivante ne sont effacés', () => {
  const p = installe(), b = brouillon111(p), G = b.G, vrai = p.ctx.paGrille_;
  b.remplir('LES LILAS', 'Gaines techniques', 'Bât. A', '50', 12);
  // un dessin complet (une série vient d'arriver dans SÉRIES), la grille déjà calculée, pas encore écrite
  p.series.lignes.push(['B0200', 'LES LILAS', 'Huisseries', '2026-S49', 'à planifier', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-0200-aaaa', '']);
  p.ctx.paGrille_ = c => { const g = vrai(c); p.ctx.paGrille_ = vrai; p.g.verrouOccupe = true; okPlus(p, b); b.sh.getRange(b.lb(), G.colChantier).setValue('LES TILLEULS'); p.g.verrouOccupe = false; return g; };
  p.calculer();
  const s = b.attente();
  egal([s.length, ligneN(p, s[0][0]) > 0, p.ligne('B0200') > 0, p.pa().lignes[b.lb() - 1][1], b.lb()], [1, true, true, 'LES TILLEULS', p.pa().lignes.length]);
  // le dessin suivant : tout est rangé, et la suite tapée est toujours là
  p.calculer();
  egal([ligneN(p, s[0][0]) > 0, p.pa().lignes[b.lb() - 1][1], p.pa().lignes.filter(x => String(x[G.colNumero - 1]) === s[0][0]).length, p.ctx.pagAJour_(p.ss).ok, p.erreurs()], [true, 'LES TILLEULS', 1, true, []]);
});
test('(1.24) un « ok » effacé, ou une ligne « ➕ » déplacée, par le dessin d’avant : ce que Google dit avoir été tapé compte ; le même « ok » donné deux fois ne crée rien de plus', () => {
  const p = installe(), b = brouillon111(p), G = b.G;
  b.remplir('LES LILAS', 'Plinthes', 'Bât. A', '50', 12);
  const x = b.sh.getRange(b.lb() - 1, G.colNumero);      // la ligne « ➕ » est descendue d'un cran ; la case, remise par le dessin, ne dit plus « ok »
  egal(Object.keys(p.ctx.pagSurEdition_(p.ss, b.sh, x, 'ok', undefined)), ['creee']);
  egal(b.attente().length, 1);
  p.ctx.pagSurEdition_(p.ss, b.sh, x, 'ok', undefined);
  egal(b.attente().length, 1, 'le brouillon est vide : rien à créer');
  b.remplir('LES LILAS', 'Plinthes', 'Bât. B', '50', 12);
  const y = b.sh.getRange(b.lb(), G.colNumero); y.setValue('⏳');
  egal([p.ctx.pagSurEdition_(p.ss, b.sh, y, 'ok', undefined), b.attente().length, p.erreurs()], ['déjà reçue', 1, []]);
});
test('(1.24) « ok » refusé, ou trop de « ok » à la fois : rien n’est créé, le « ⏳ » s’en va, ce qui est tapé reste en noir ; retapé, il passe', () => {
  const p = installe(), b = brouillon111(p), G = b.G;
  b.remplir('LES LILAS', '', 'Bât. A', '50', 12);
  const reste = () => [b.attente().length, p.pa().lignes[b.lb() - 1].slice(1, 5).map(String), numeroDe(p, b.lb()), p.pa().textes[b.lb() + ':' + G.colChantier]];
  const avant = p.pa().lignes[b.lb() - 1].slice(1, 5).map(String);
  assert.ok(okPlus(p, b).refus, 'sans type : refusé');
  egal(reste(), [0, avant, '', NOIR]);
  b.taper(G.colType, 'Plinthes');
  p.g.verrouScriptOccupe = true;
  egal(okPlus(p, b), 'occupé');
  egal([reste()[0], reste()[2], reste()[3]], [0, '', NOIR]);
  assert.ok(/rien n’a été créé\. Retape-le/.test(p.toasts().join(' ')), j(p.toasts()));
  p.g.verrouScriptOccupe = false;
  okPlus(p, b);
  egal([b.attente().length, p.erreurs()], [1, []]);
});
test('(1.24) « ok » sur une série prévue : « ⏳ » tout de suite, lancée même pendant un autre dessin ; pas pris : elle redevient « prévue »', () => {
  const p = installe(), b = brouillon111(p), G = b.G;
  b.remplir('LES LILAS', 'Huisseries', 'Bât. A', '50', 12); okPlus(p, b, 'prévue');
  const s = p.series.lignes[p.series.lignes.length - 1], prevue = s[0], etq = p.ctx.srEtiquetteDeNumero_(prevue), l = ligneN(p, prevue);
  const lancer = () => { p.g.journal.length = 0; const x = b.sh.getRange(l, G.colNumero); x.setValue('ok'); return p.ctx.pagSurEdition_(p.ss, b.sh, x, 'ok', prevue); };
  p.g.verrouScriptOccupe = true;
  egal([lancer(), s[0], numeroDe(p, l), p.pa().textes[l + ':2']], ['occupé', prevue, prevue, NOIR]);
  p.g.verrouScriptOccupe = false; p.g.verrouOccupe = true;
  egal([lancer(), s[0], numeroDe(p, l), p.pa().textes[l + ':2']], [{ lancee: etq }, etq, etq, GRIS_T]);
  p.g.verrouOccupe = false; p.calculer();
  egal([ligneN(p, etq), p.series.lignes.filter(r => p.ctx.srEtiquetteDeNumero_(r[0]) === etq).length, p.ctx.pagAJour_(p.ss).ok, p.erreurs()], [l, 1, true, []]);
});
test('(1.24) une panne : création impossible, le brouillon reste ; dessin impossible après la création, la série est bien dans SÉRIES et c’est dit', () => {
  const p = installe(), b = brouillon111(p), creer = p.ctx.pagCreerSerie_, calcul = p.ctx.srgCalculer_;
  b.remplir('LES LILAS', 'Plinthes', 'Bât. A', '50', 12);
  p.ctx.pagCreerSerie_ = () => { throw new Error('panne'); };
  egal([okPlus(p, b), b.attente().length, p.pa().lignes[b.lb() - 1][1], numeroDe(p, b.lb())], ['erreur', 0, 'LES LILAS', '']);
  p.ctx.pagCreerSerie_ = creer; p.ctx.srgCalculer_ = () => { throw new Error('panne'); };
  egal([okPlus(p, b), b.attente().length], ['erreur', 1]);
  assert.ok(/bien enregistrée dans SÉRIES/.test(p.toasts().join(' ')), j(p.toasts()));
  p.ctx.srgCalculer_ = calcul; p.calculer();
  egal([ligneN(p, b.attente()[0][0]) > 0, p.ctx.pagAJour_(p.ss).ok], [true, true]);
});
test('(1.24) le passage des 10 minutes entre la création et le dessin, puis plusieurs « ok » : la ligne « ➕ » garde ses listes de choix et reste la dernière', () => {
  const p = installe(), b = brouillon111(p), G = b.G, [pub, g2] = publication(p);
  b.remplir('LES LILAS', 'Plinthes', 'Bât. A', '50', 12);
  p.g.pendantVerrou = () => { g2.maintenant = p.g.maintenant += 1000; pub.pubAtelier_(p.ss, { semaines: {}, echecs: {} }); p.g.maintenant += 1000; };
  okPlus(p, b);
  b.remplir('LES LILAS', 'Plinthes', 'Bât. B', '49', 12); p.g.maintenant += 1000; okPlus(p, b);
  const liste = (l, c) => p.pa().validations.some(x => x.r <= l && x.r + x.nr > l && x.c <= c && x.c + x.nc > c);
  egal([b.attente().length, p.pa().lignes.filter(x => String(x[G.colNumero - 1]).indexOf('⏳') === 0).length, b.lb(), p.ctx.pagAJour_(p.ss).ok], [2, 2, p.pa().lignes.length, true]);
  egal([liste(b.lb(), G.colChantier), liste(b.lb(), G.colType), liste(b.lb() - 1, G.colChantier), p.erreurs()], [true, true, false, []]);
});
// pendant que SÉRIES reçoit la ligne (2 à 3 secondes chez Google) : ce que Franck tape à ce moment, avec sa propre exécution
const pendantCreation = (p, fn) => { p.g.surAppel = nom => { if (nom === 'Sheet.appendRow') { p.g.surAppel = null; fn(); } }; };
const frapperEn = (p, b, l, c, v) => { const x = b.sh.getRange(l, c); x.setValue(v); return p.ctx.pagSurEdition_(p.ss, b.sh, x, String(v), undefined); };
test('(1.24, relecture) la série suivante tapée sous la ligne « ➕ » pendant la création passe sur la nouvelle ligne « ➕ » ; aussi si le type est nouveau, ou si un autre dessin passe à ce moment ; une case changée sur la ligne « ➕ » aussi', () => {
  ['Huisseries', 'Plinthes'].forEach(type => [false, true].forEach(dessin => {
    const p = installe(), b = brouillon111(p), G = b.G;
    b.remplir('LES LILAS', type, 'Bât. A', '50', 12);
    const l = b.lb();
    pendantCreation(p, () => {
      egal([frapperEn(p, b, l + 1, G.colChantier, 'LES TILLEULS'), frapperEn(p, b, l + 1, G.colCdt, 'Paul')], ['brouillon', 'brouillon']);
      if (dessin) p.calculer({ entier: true });
      b.sh.getRange(l, G.colQte).setValue(8);
    });
    okPlus(p, b);
    const plus = p.pa().lignes[b.lb() - 1];
    egal([b.attente().length, plus[G.colChantier - 1], plus[0], plus[G.colQte - 1], plus[G.colType - 1], b.lb()], [1, 'LES TILLEULS', '➕ Paul', 8, '', p.pa().lignes.length], type + ' ' + dessin);
    egal([p.pa().textes[b.lb() + ':2'], p.ctx.pagAJour_(p.ss).ok, p.erreurs()], [NOIR, true, []]);
  }));
});
test('(1.24, relecture) un dessin qui remet sur la ligne « ➕ » la série déjà créée : elle en est retirée, même quand ce « ok » n’a plus de dessin à faire ; pas de deuxième série plus tard', () => {
  const p = installe(), b = brouillon111(p), G = b.G;
  b.remplir('LES LILAS', 'Huisseries', 'Bât. A', '50', 12);
  p.g.pendantVerrou = () => {
    [[G.colChantier, 'LES LILAS'], [G.colType, 'Huisseries'], [G.colDesignation, 'Bât. A'], [G.colDelai, '50'], [G.colHeures, 12]].forEach(c => b.sh.getRange(b.lb(), c[0]).setValue(c[1]));
    p.g.maintenant += 1000; p.g.proprietesDoc.PA_DESSIN = String(p.g.maintenant); p.g.maintenant += 1000;
  };
  okPlus(p, b);
  egal([b.attente().length, p.pa().lignes[b.lb() - 1].slice(1, 9).filter(x => x !== '' && x !== undefined), p.erreurs()], [1, [], []]);
});
test('(1.24, relecture) « Cdt » tapé en dernier puis « ok » aussitôt (le signe « ➕ » est couvert) : la série est créée, avec son conducteur', () => {
  const p = installe(), b = brouillon111(p), G = b.G;
  b.remplir('LES LILAS', 'Huisseries', 'Bât. A', '50', 12);
  const l = b.lb(); b.sh.getRange(l, G.colCdt).setValue('Paul'); const x = b.sh.getRange(l, G.colNumero); x.setValue('ok');
  egal(p.ctx.pagSurEdition_(p.ss, b.sh, b.sh.getRange(l, G.colCdt), 'Paul', '➕'), 'brouillon');
  p.ctx.pagSurEdition_(p.ss, b.sh, x, 'ok', undefined);
  egal([b.attente().length, b.attente()[0][32], b.lb(), p.pa().lignes[b.lb() - 1][0], p.ctx.pagAJour_(p.ss).ok, p.erreurs()], [1, 'Paul', p.pa().lignes.length, '➕', true, []]);
});
test('(1.24, relecture) un « ok » retapé sur une case qui porte déjà son étiquette ne crée pas la série suivante ; les lignes ont bougé : aucune autre série ne reçoit le « ⏳ »', () => {
  const p = installe(), b = brouillon111(p), G = b.G;
  b.remplir('LES LILAS', 'Huisseries', 'Bât. A', '50', 12); okPlus(p, b);
  b.remplir('LES TILLEULS', 'Plinthes', 'Bât. B', '50', 12);
  p.g.journal.length = 0;
  const l = ligneN(p, b.attente()[0][0]);
  egal([p.ctx.pagSurEdition_(p.ss, b.sh, b.sh.getRange(l, G.colNumero), 'ok', undefined), b.attente().length], ['déjà reçue', 1]);
  assert.ok(/retape ok/.test(p.toasts().join(' ')), j(p.toasts()));
  // l'accusé, donné avec une ligne qui n'est plus la bonne
  const faux = p.ligne('B0103'), vus = [];
  p.g.surAppel = () => { if (numeroDe(p, faux) !== 'B0103') vus.push(numeroDe(p, faux)); };
  p.ctx.pagOk_(p.ss, b.sh, { ligne: faux, contenu: [], aujourdhui: '2026-11-19', t0: p.g.maintenant, rect: null, dire: () => {} }); p.g.surAppel = null;
  egal([vus, numeroDe(p, faux), p.erreurs()], [[], 'B0103', []]);
});
test('(1.24, relecture) grille pas rangée (verrou occupé) : le passage des 10 minutes la range ; « ok » sur une prévue déjà numérotée : la grille montre son numéro', () => {
  const p = installe(), b = brouillon111(p), G = b.G, [pub] = publication(p), etat = { semaines: {}, echecs: {} };
  b.remplir('LES LILAS', 'Huisseries', 'Bât. A', '50', 12);
  p.g.verrouOccupe = true; okPlus(p, b); p.g.verrouOccupe = false;
  const e = b.attente()[0][0];
  egal([p.ctx.pagAJour_(p.ss).ok, p.pa().textes[ligneN(p, e) + ':2']], [false, GRIS_T]);
  pub.pubAtelier_(p.ss, etat);
  egal([p.ctx.pagAJour_(p.ss).ok, ligneN(p, e), p.pa().textes[ligneN(p, e) + ':2'], pub.pubAtelier_(p.ss, etat)], [true, 12, NOIR, '']);
  b.remplir('LES LILAS', 'Huisseries', 'Bât. B', '50', 12); okPlus(p, b, 'prévue');
  const s = p.series.lignes[p.series.lignes.length - 1], prevue = s[0], l = ligneN(p, prevue);
  s[0] = 'B0201'; s[4] = 'à planifier';
  const x = b.sh.getRange(l, G.colNumero); x.setValue('ok');
  egal([p.ctx.pagSurEdition_(p.ss, b.sh, x, 'ok', prevue), p.ligne('B0201') > 0, ligneN(p, prevue), p.erreurs()], [{ lancee: '' }, true, 0, []]);
});
test('(1.24, relecture) une colonne insérée par erreur dans la grille, un titre effacé dans SÉRIES : « Vérifier l’atelier » répare sans remettre les largeurs du programme', () => {
  const p = installe(), ss = p.ss, sh = ss.getSheetByName(PA), se = ss.getSheetByName('SÉRIES');
  p.ctx.plgVerifierAtelier_(ss);
  for (let k = 1; k <= 33; k++) se.setColumnWidth(k, 300 + k);
  for (let k = 1; k <= 132; k++) sh.setColumnWidth(k, 60 + k);
  se.getRange(1, 31).setValue(''); se.getRange(1, 33).setValue(''); se.getRange(1, 26).setValue('');
  p.pa().maxColonnes = 133; p.pa().lignes.forEach(r => r.splice(2, 0, ''));
  p.ctx.plgVerifierAtelier_(ss); p.ctx.plgVerifierAtelier_(ss);
  const attendu = []; for (let k = 1; k <= 132; k++) attendu.push(60 + k);
  egal([attendu.map((x, i) => sh.getColumnWidth(i + 1)), p.ligne('B0012') > 0, p.pa().maxColonnes], [attendu, true, 132]);
  egal([26, 31, 33].map(k => se.getColumnWidth(k)), [326, 331, 333]);
});
test('planning 1.24 — une largeur réglée à la main reste : à gauche, dans les jours et dans SÉRIES, après une frappe, « Vérifier l’atelier », une ligne de titres abîmée, la nuit ; seul un jour trop étroit pour « +Pa+T » est élargi, puis remis à SA largeur', () => {
  const p = installe(), ss = p.ss, sh = ss.getSheetByName(PA), se = ss.getSheetByName('SÉRIES');
  p.ctx.plgVerifierAtelier_(ss);
  ss.getSheetByName('SALARIÉS').getRange(salaries(p).findIndex(l => l[0] === 'Paul M.') + 1, 5).setValue('Pa');
  p.ctx.plgVerifierAtelier_(ss);
  const c = p.col('2026-11-24'), e = p.col('2026-11-26'), t = p.col('2026-11-27');
  const toutes = () => [Object.assign({}, p.pa().largeurs), Object.assign({}, p.series.largeurs)];
  for (let k = 1; k <= 12; k++) sh.setColumnWidth(k, 200 + k);
  sh.setColumnWidth(c, 33); sh.setColumnWidth(e, 90); sh.setColumnWidth(t, 20);
  for (let k = 1; k <= 33; k++) se.setColumnWidth(k, 300 + k);
  const mienne = toutes();
  p.frappe('B0012', '2026-11-25', 't'); p.ctx.plgVerifierAtelier_(ss); p.calculer();
  sh.getRange(p.ligTitres(), 3).setValue('abîmé'); p.ctx.plgVerifierAtelier_(ss);
  egal(p.pa().lignes[p.ligTitres() - 1][2], p.ctx.lire('PA_TITRES')[2], 'la ligne des titres est remise');
  const [pub] = publication(p); pub.pubAtelier_(ss, { semaines: {}, echecs: {} });
  egal(toutes(), mienne, 'rien n’a bougé');
  // un jour trop étroit est élargi, un jour assez large non ; vidés : chacun retrouve SA largeur
  p.frappe('B0012', '2026-11-24', 'pa+t'); p.frappe('B0012', '2026-11-26', 'pa+t');
  egal([sh.getColumnWidth(c), sh.getColumnWidth(e)], [41, 90]);
  p.frappe('B0012', '2026-11-24', ''); p.frappe('B0012', '2026-11-26', '');
  egal(toutes(), mienne);
  // Franck change la largeur d'un jour élargi : la sienne reste, même plus étroite, et même quand la case est vidée
  p.frappe('B0012', '2026-11-24', 'pa+t'); sh.setColumnWidth(c, 30);
  p.ctx.plgVerifierAtelier_(ss); p.frappe('B0012', '2026-11-25', '');
  egal(sh.getColumnWidth(c), 30);
  p.frappe('B0012', '2026-11-24', '');
  egal([sh.getColumnWidth(c), p.erreurs()], [30, []]);
});


console.log('\nPlanning 1.25 — la désignation dans la case « Type » de SÉRIES');
test('la désignation est affichée dans « Type » par le format de la case ; la valeur reste le type seul', () => {
  const r = R();
  egal(['Bât. A', '', '  ', 'Bât. "A"\\1er\nétage', 'x'.repeat(100)].map(r.srFormatType_), ['@" — Bât. A"', '@', '@', '@" — Bât. A 1er étage"', '@" — ' + 'x'.repeat(60) + '"']);
  const p = installe(), sh = p.ss.getSheetByName(PA), ligne = n => p.series.lignes.findIndex(l => l[0] === n) + 1;
  const montre = n => [p.series.lignes[ligne(n) - 1][2], p.series.formats[ligne(n) + ':3']];
  // tapée dans « Désignation ✎ » de la grille
  const taper = (numero, v) => { const x = sh.getRange(p.ligne(numero), p.G.colDesignation); x.setValue(v); p.ctx.onEdit({ range: x, source: p.ss, value: v === '' ? undefined : v }); };
  taper('B0012', 'Bât. A');
  egal(montre('B0012'), ['Huisseries', '@" — Bât. A"']);
  // tapée dans SÉRIES, puis vidée
  const se = p.ss.getSheetByName('SÉRIES'), x = se.getRange(ligne('B0012'), 26);
  x.setValue('Bât. B, 2e étage'); p.ctx.onEdit({ range: x, source: p.ss, value: 'Bât. B, 2e étage' });
  egal(montre('B0012'), ['Huisseries', '@" — Bât. B, 2e étage"']);
  x.setValue(''); p.ctx.onEdit({ range: x, source: p.ss });
  egal(montre('B0012'), ['Huisseries', '@']);
  // une ligne de l'appli, avec un format hérité de la ligne du dessus : remise d'accord au passage de la publication, puis plus rien à écrire
  p.series.lignes[ligne('B0012') - 1][25] = 'Zone 3'; p.series.formats[ligne('B0012') + ':3'] = '@" — Bât. Z"';
  const [ctx2, g2] = publication(p);
  const passage = () => { p.g.journal.length = 0; ctx2.srgCalculer_(g2.classeurs.PLANNING.api, '2026-11-19', { memoireLue: true }); return p.g.journal.filter(a => a[1] === 'setNumberFormats' && a[2] === p.series.lignes.length - 1).length; };
  egal([passage(), montre('B0012'), passage()], [1, ['Huisseries', '@" — Zone 3"'], 0]);
  // sans la colonne « Précision » : rien n'est touché
  p.series.lignes[0][25] = 'Autre chose'; p.series.lignes[ligne('B0012') - 1][25] = 'Zone 4';
  egal([passage(), montre('B0012')], [0, ['Huisseries', '@" — Zone 3"']]);
});
console.log('\nPlanning 1.27 — les séries faites en bas de leur type');
test('(1.27) la règle : dans chaque type, les séries à faire, puis celles sans numéro, puis les faites (par délai) ; celles qui viennent d’être notées restent à leur place', () => {
  const r = R(), s = (numero, type, delai, faite) => ({ numero: numero, chantier: 'LES LILAS', type: type, delai: delai, faite: faite || '', heures: 7, jours: 1, reste: 0 });
  const series = [s('B0001', 'Huisseries', '2026-S47', '2026-11-18'), s('B0002', 'Huisseries', '2026-S46', '2026-11-10'), s('B0003', 'Huisseries', '2026-S49'), s('B0004', 'Huisseries', ''), s('B0005', 'Plinthes', '2026-S47', '2026-11-18'), s('B0006', 'Plinthes', '2026-S51')];
  const ordre = enPlace => r.paGrille_({ aujourdhui: '2026-11-19', nbSemaines: 2, gars: [], ferie: () => '', series: series, enPlace: enPlace, enAttente: [{ etiquette: '⏳a3f9', chantier: 'LES LILAS', type: 'Huisseries' }], types: [], placements: {}, charge: {} }).numeros.filter(Boolean);
  egal(ordre(), ['B0003', 'B0004', '⏳a3f9', 'B0002', 'B0001', 'B0006', 'B0005']);
  egal(ordre({ B0001: true }), ['B0001', 'B0003', 'B0004', '⏳a3f9', 'B0002', 'B0006', 'B0005']);
  // d'après la grille affichée : qui reste à sa place ?
  const F = { B0001: true, B0002: true, B0005: true };
  egal(r.paFaitesEnPlace_(['N°', '▾', 'B0001', 'B0003', 'B0002', '▾', 'B0005', ''], F), { B0001: true }, 'B0002 et B0005 sont déjà en bas de leur type');
  egal(r.paFaitesEnPlace_(['N°', '▾', 'B0001', '⏳a3f9', 'B0002', '', ''], F), { B0001: true }, 'une série sans numéro est à faire');
  egal([r.paFaitesEnPlace_([], F), r.paFaitesEnPlace_(['N°', '▾', 'B0003', ''], F)], [{}, {}]);
});
test('(1.27) dans la grille : un « x » grise la ligne sans la déplacer, même après d’autres frappes ou le passage des 10 minutes ; « Vérifier l’atelier » et la nuit la descendent ; rouverte, elle remonte', () => {
  const p = installe();
  ['S47', 'S49', 'S50', 'S51'].forEach((d, i) => p.series.lignes.push(SERIE('B020' + i, 'LES LILAS', 'Huisseries', '2026-' + d)));
  p.calculer();
  const ordre = () => p.pa().lignes.slice(9).map(l => l[6]).filter(x => /^B/.test(x || ''));
  egal(ordre(), ['B0200', 'B0012', 'B0201', 'B0202', 'B0203', 'B0103']);
  // trois séries notées à la suite : les lignes ne bougent pas, chaque « x » va à la bonne série
  ['B0200', 'B0012', 'B0201'].forEach(n => egal(taperGauche(p, n, 'colFaite', 'x'), []));
  egal([ordre(), ['B0200', 'B0012', 'B0201', 'B0202'].map(n => p.serie(n)[4])], [['B0200', 'B0012', 'B0201', 'B0202', 'B0203', 'B0103'], ['faite', 'faite', 'faite', 'à planifier']]);
  p.frappe('B0203', '2026-11-25', 'p'); p.ctx.srgCalculer_(p.ss, '2026-11-19', { memoireLue: true }); p.calculer();
  egal(ordre(), ['B0200', 'B0012', 'B0201', 'B0202', 'B0203', 'B0103']);
  // effacée aussitôt : à la même place
  egal(taperGauche(p, 'B0201', 'colFaite', ''), []);
  egal([ordre(), p.serie('B0201')[4]], [['B0200', 'B0012', 'B0201', 'B0202', 'B0203', 'B0103'], 'à planifier']);
  // le moment calme : les faites en bas de leur type, au-dessus du type suivant ; rien n'est perdu
  p.ctx.plgVerifierAtelier_(p.ss);
  egal([ordre(), p.caseDe('B0203', '2026-11-25')], [['B0201', 'B0202', 'B0203', 'B0200', 'B0012', 'B0103'], 'P']);
  egal([p.pa().fonds[p.ligne('B0012') + ':1'], p.pa().fonds[p.ligne('B0201') + ':1'], p.ctx.pagAJour_(p.ss).ok], [p.ctx.lire('PA_FOND').faite, p.ctx.lire('PA_FOND').blanc, true]);
  // les frappes d'après les laissent en bas ; une nouvelle faite reste à sa place ; la nuit la descend
  egal(taperGauche(p, 'B0202', 'colFaite', 'x'), []);
  egal(ordre(), ['B0201', 'B0202', 'B0203', 'B0200', 'B0012', 'B0103']);
  p.ctx.srgCalculer_(p.ss, '2026-11-19', { masquer: true });
  egal(ordre(), ['B0201', 'B0203', 'B0200', 'B0012', 'B0202', 'B0103']);
  // rouverte : elle reprend sa place de délai
  egal(taperGauche(p, 'B0200', 'colFaite', ''), []);
  egal([ordre(), p.erreurs()], [['B0200', 'B0201', 'B0203', 'B0012', 'B0202', 'B0103'], []]);
});
// ══════════════════════════════════════════════════════════
// PLANNING 1.32 — la suite d'une série faite : « Faite ✎ » dans la grille pose la question, « Créer la série » crée une série prévue
// ══════════════════════════════════════════════════════════
const AC132 = 'À COMMANDER';
const avecSuite = () => {
  const p = installe();
  p.ctx.cdgInstaller_(p.ss, p.ctx.plgAujourdhui_());
  p.ctx.plgVerifierAtelier_(p.ss);      // pose la colonne AI de SÉRIES et le réglage de la ligne 12
  const re = p.g.onglet('PLANNING', 'RÉGLAGES ATELIER');
  let k = 5; while ((re.lignes[k] || [])[4]) k++;
  while (re.lignes.length <= k) re.lignes.push([]);
  re.lignes[k][4] = 'Vantaux GT'; re.lignes[k][6] = 'Vant.';
  const s = SERIE('B0021', 'LES TILLEULS', 'Gaines techniques', '2026-S50');
  while (s.length < 33) s.push('');
  s[25] = 'BAT B'; s[30] = 12; s[32] = 'Franck';
  p.series.lignes.push(s); p.calculer();
  p.ac = () => p.g.onglet('PLANNING', AC132).lignes;
  p.rangPortes = () => p.ac().findIndex(l => String((l || [])[0] || '').indexOf('PORTES À COMMANDER') === 0) + 1;
  p.question = numero => p.ac().findIndex((l, i) => i < p.rangPortes() - 1 && (l || [])[10] === numero) + 1;
  p.cocher = (numero, col, x) => { p.g.journal.length = 0; const ou = p.ss.getSheetByName(AC132).getRange(p.question(numero), col); ou.setValue(x); p.ctx.onEdit({ range: ou, source: p.ss, value: String(x).toUpperCase() }); return p.toasts(); };
  p.suite = numero => { const x = p.serie(numero)[34]; return x === undefined || x === null ? '' : x; };
  return p;
};

test('planning 1.32 — « Faite ✎ » sur une série de gaines pose la question de sa suite (une fois) ; effacée avant la réponse, la question est retirée ; une autre série n’en pose pas', () => {
  const p = avecSuite();
  egal([p.rangPortes(), p.suite('B0021')], [2, '']);
  let t = taperGauche(p, 'B0021', 'colFaite', 'x');
  assert.ok(t.some(x => /B0021 est faite : que fait-on de la suite « Vantaux GT » \? Réponds dans l’onglet À COMMANDER, tout en haut/.test(x)), j(t));
  egal([p.suite('B0021'), p.serie('B0021')[4], p.rangPortes(), p.question('B0021')], ['à demander : Vantaux GT', 'faite', 6, 4]);
  egal(p.ac()[3].slice(0, 6), [false, false, false, 'B0021 — LES TILLEULS — BAT B (Gaines techniques)', 'Vantaux GT — qté 12', 'faite le 19/11']);
  // « Faite » effacée : la question s'en va (grisée pendant la journée)
  t = taperGauche(p, 'B0021', 'colFaite', '');
  assert.ok(t.some(x => /B0021 n’est plus faite : la question de sa suite est retirée/.test(x)), j(t));
  egal([p.suite('B0021'), p.ac()[3][5]], ['', '✓ plus à demander']);
  // une série d'un autre type : rien
  taperGauche(p, 'B0103', 'colFaite', 'x');
  egal([p.suite('B0103'), p.serie('B0103')[4]], ['', 'faite']);
  egal(p.erreurs(), []);
});

test('planning 1.32 — « Créer la série » : UNE série PRÉVUE « Vantaux GT » dans SÉRIES, avec le chantier, la désignation, le conducteur, la quantité et le délai de la série de gaines ; jamais deux', () => {
  const p = avecSuite();
  taperGauche(p, 'B0021', 'colFaite', 'x');
  const n0 = p.series.lignes.length;
  const t = p.cocher('B0021', 1, true);
  egal(p.series.lignes.length, n0 + 1);
  const s = p.series.lignes[n0];
  assert.ok(/^prévue [0-9a-f]{4}$/.test(String(s[0])) && /^PLN-/.test(String(s[16])), j(s.slice(0, 17)));
  egal([s[1], s[2], s[3], s[25], s[30], s[32]], ['LES TILLEULS', 'Vantaux GT', '2026-S50', 'BAT B', 12, 'Franck']);
  egal([p.suite('B0021'), p.ac()[p.question('B0021') - 1].slice(0, 3), p.ac()[p.question('B0021') - 1][5]], ['série prévue : Vantaux GT (19/11/2026)', [true, false, false], '✓ série prévue créée']);
  assert.ok(t.some(x => /Série prévue notée \(sans numéro\) : LES TILLEULS — Vantaux GT — BAT B.*Elle arrive dans PRÉVISION ATELIER dans les 10 minutes/.test(x)), j(t));
  // la série de gaines elle-même n'a pas bougé
  egal([p.serie('B0021')[1], p.serie('B0021')[2], p.serie('B0021')[4]], ['LES TILLEULS', 'Gaines techniques', 'faite']);
  // recochée, ou la réponse perdue en route : aucune deuxième série
  p.cocher('B0021', 1, false); p.cocher('B0021', 1, true);
  egal(p.series.lignes.length, n0 + 1);
  p.serie('B0021')[34] = 'à demander : Vantaux GT'; p.ctx.cdgCalculer_(p.ss, p.ctx.plgAujourdhui_());
  const t2 = p.cocher('B0021', 1, true);
  assert.ok(t2.some(x => /Série « Vantaux GT » pas créée : la même série \(même chantier, même type, même désignation\) est déjà plus haut dans la grille.*La question reste posée/.test(x)), j(t2));
  egal([p.series.lignes.length, p.suite('B0021'), p.ac()[p.question('B0021') - 1].slice(0, 3)], [n0 + 1, 'à demander : Vantaux GT', [false, false, false]]);
  // la grille la montre au dessin suivant
  p.calculer();
  assert.ok(p.pa().lignes.some(x => /^prévue /.test(String((x || [])[p.G.colNumero - 1])) && String(x[p.G.colType - 1]).indexOf('Vantaux GT') === 0), 'la série prévue est dans PRÉVISION ATELIER');
  egal(p.erreurs(), []);
});

test('planning 1.32 — le type suivant retiré de la liste après la question : « Créer la série » ne l’invente pas ; un chantier dont le nom commence par un numéro n’est pas pris pour un autre chantier', () => {
  const p = avecSuite();
  taperGauche(p, 'B0021', 'colFaite', 'x');
  const re = p.g.onglet('PLANNING', 'RÉGLAGES ATELIER'), k = re.lignes.findIndex(l => (l || [])[4] === 'Vantaux GT'), n0 = p.series.lignes.length;
  re.lignes[k][4] = '';
  const t = p.cocher('B0021', 1, true);
  assert.ok(t.some(x => /Le type « Vantaux GT » n’est pas dans la liste des types de RÉGLAGES ATELIER \(colonne E\) : ajoute-le, puis recoche/.test(x)), j(t));
  egal([p.series.lignes.length, p.suite('B0021')], [n0, 'à demander : Vantaux GT']);
  re.lignes[k][4] = 'Vantaux GT';
  // « 903 logements » n'est pas le chantier n° 903 de la liste (LES LILAS) : il est gardé tel quel
  p.serie('B0021')[1] = '903 logements';
  p.ctx.cdgCalculer_(p.ss, p.ctx.plgAujourdhui_());
  p.cocher('B0021', 1, true);
  egal([p.series.lignes.length, p.series.lignes[n0][1], p.series.lignes[n0][2]], [n0 + 1, '903 logements', 'Vantaux GT']);
});

console.log('\n' + reussis + ' test(s) réussi(s)' + (process.exitCode ? ' — DES TESTS ONT ÉCHOUÉ' : ''));

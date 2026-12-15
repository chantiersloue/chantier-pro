// Tests du lot 19 — PLACER UNE SÉRIE DEPUIS LA CHARGE (planning/Placer.gs) :
//   node tests/lot19-placer.test.js
// Les règles (sans Google), puis la commande dans un faux Google. Tous les noms sont inventés.
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { creerFaux, charger } = require('./faux-google-planning');

const j = x => JSON.stringify(x);
const egal = (a, b, m) => assert.strictEqual(j(a), j(b), m);
let reussis = 0;
function test(nom, fn) {
  try { fn(); reussis++; console.log('  ✓ ' + nom); }
  catch (e) { console.log('  ✗ ' + nom + '\n    ' + String(e.stack || e.message).split('\n').slice(0, 8).join('\n    ')); process.exitCode = 1; }
}
const FICHIERS = ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'Affiche.gs', 'Placer.gs', 'Planning.gs'];
const R = () => { const g = creerFaux({ classeurs: { P: { onglets: {} } }, actif: 'P' }); return charger(g, ['Regles.gs', 'Series.gs', 'Prevision.gs', 'Placer.gs']); };
const REG = { 'B0012': { numero: 'B0012' }, 'B0203': { numero: 'B0203' }, 'B0204': { numero: 'B0204' } };
// Une semaine telle que le programme la lit : Paul M. en ligne 10, Thomas R. en ligne 11
const sem = (r, lundi, paul, thomas) => {
  const s = { lundi: lundi, atelier: [{ nom: 'Paul M.', jours: paul || ['', '', '', '', ''] }, { nom: 'Thomas R.', jours: thomas || ['', '', '', '', ''] }], lignesDe: {} };
  s.lignesDe[r.plNorm_('Paul M.')] = 10; s.lignesDe[r.plNorm_('Thomas R.')] = 11;
  return s;
};
const plan = (r, o, semaines) => { const s = {}; semaines.forEach(x => { s[x.lundi] = x; });
  return r.psPlan_(Object.assign({ numero: 'B0012', jours: 3, gars: 'Paul M.', debut: '2026-11-24', mode: 'sauter', semaines: s, registre: REG }, o)); };
const jours = p => p.cases.map(c => c.jour.slice(5));

console.log('Lot 19 — les règles');
test('les jours fériés français sont calculés (fixes et de Pâques) ; le jour de début : vide = prochain jour ouvré, « 24/11 », jamais dans le passé', () => {
  const r = R();
  egal([r.psPaques_(2026), r.psPaques_(2027), r.psPaques_(2030)], ['2026-04-05', '2027-03-28', '2030-04-21']);
  egal(['2026-12-25', '2027-01-01', '2026-04-06', '2026-05-14', '2026-05-25', '2026-05-01', '2026-11-11', '2026-11-24', '2026-04-05'].map(r.psFerie_),
    ['Noël', 'Jour de l’an', 'Lundi de Pâques', 'Ascension', 'Lundi de Pentecôte', 'Fête du travail', '11 novembre', '', '']);
  const d = (t, auj) => { const x = r.psDate_(t, auj || '2026-11-19'); return x.iso || 'refus : ' + x.erreur; };
  egal([d(''), d('', '2026-11-20'), d('', '2026-12-24'), d('24/11'), d('24/11/2026'), d('5.1'), d('19/11')], ['2026-11-20', '2026-11-23', '2026-12-28', '2026-11-24', '2026-11-24', '2027-01-05', '2026-11-19']);
  assert.ok(/déjà passé/.test(d('18/11')) && /déjà passé/.test(d('18/11/2026')), 'hier n’est pas « l’an prochain »');
  assert.ok(/samedi/.test(d('21/11')) && /n’est pas une date/.test(d('mardi')) && /calendrier/.test(d('31/02')));
});
test('le gars : son nom ou son début ; un début commun à deux gars, ou un inconnu, est refusé', () => {
  const r = R(), g = (t, noms) => { const x = r.psGars_(t, noms || ['Paul M.', 'Thomas R.']); return x.nom || 'refus : ' + x.erreur; };
  egal([g('pa'), g('THOMAS r.'), g(' t ')], ['Paul M.', 'Thomas R.', 'Thomas R.']);
  assert.ok(/plusieurs gars \(Paul M\., Pascal R\.\)/.test(g('pa', ['Paul M.', 'Pascal R.'])) && /n’est pas un gars de l’atelier/.test(g('zo')) && /aucun nom/.test(g('')));
});
test('la charge : le titre tapé au-dessus d’une série (« hui b12 ») n’est pas un autre travail ; un chantier, si', () => {
  const r = R(), c = v => { const x = r.pvCase_(v, REG); return [x.series, x.autre, x.absence]; };
  egal([c('Huisseries\nB0012 Huiss. 901'), c('901 LES TILLEULS\nB0012 Huiss. 901'), c('Huisseries\n901 LES TILLEULS'), c('B0012 Huiss. 901\nPlacards'), c('½ Congés\nHuisseries\nB0012 Huiss. 901'), c('½ Rangement\nB0012 Huiss. 901'), c('Huisseries\nB0012 Huiss. 901\nRangement')],
    [[['B0012'], false, 0], [['B0012'], true, 0], [[], true, 0], [['B0012'], true, 0], [['B0012'], false, 0.5], [['B0012'], true, 0], [['B0012'], true, 0]]);
});
test('3 jours à partir du mardi : mardi, mercredi, jeudi ; 2,5 jours : trois cases ; une absence entière est sautée ; une demi-absence compte pour une demi-journée', () => {
  const r = R();
  egal(jours(plan(r, {}, [sem(r, '2026-11-23')])), ['11-24', '11-25', '11-26']);
  egal(jours(plan(r, { jours: 2.5 }, [sem(r, '2026-11-23')])), ['11-24', '11-25', '11-26']);
  const p = plan(r, {}, [sem(r, '2026-11-23', ['', '', 'Congés', '', ''])]);
  egal([jours(p), p.sautes.absences, p.reste, p.arret], [['11-24', '11-26', '11-27'], ['2026-11-25'], 0, '']);
  const q = plan(r, {}, [sem(r, '2026-11-23', ['', '½ Congés', '', '', '']), sem(r, '2026-11-30')]);
  egal([jours(q), q.cases.map(c => c.part), q.cases[0].ligne, q.cases[0].colonne], [['11-24', '11-25', '11-26', '11-27'], [0.5, 1, 1, 1], 10, 4]);
});
test('case occupée — A « sauter » : elle est laissée ; B « ajouter » : la série y est ajoutée, la journée est partagée ; jamais plus de 3 blocs', () => {
  const r = R(), s = () => [sem(r, '2026-11-23', ['', '', '901 LES TILLEULS', '', '']), sem(r, '2026-11-30')];
  const a = plan(r, {}, s()), b = plan(r, { mode: 'ajouter' }, s());
  egal([jours(a), a.sautes.occupees], [['11-24', '11-26', '11-27'], ['2026-11-25']]);
  egal([jours(b), b.cases.map(c => [c.partage, c.part]), b.cases[1].avant], [['11-24', '11-25', '11-26', '11-27'], [[false, 1], [true, 0.5], [false, 1], [false, 1]], '901 LES TILLEULS']);
  const plein = plan(r, { mode: 'ajouter' }, [sem(r, '2026-11-23', ['', '901 LES TILLEULS\nB0203 Mob. 903\nB0204 Mob. 903', '', '', ''])]);
  egal([jours(plein), plein.sautes.occupees], [['11-25', '11-26', '11-27'], ['2026-11-24']]);
});
test('une case qui contient déjà la série n’est ni réécrite ni recomptée (le reste à placer en tient déjà compte)', () => {
  const r = R(), p = plan(r, { jours: 2 }, [sem(r, '2026-11-23', ['', 'B0012 Huiss. 901', '', '', ''])]);
  egal([jours(p), p.deja], [['11-25', '11-26'], 1]);
});
test('la semaine suivante sert si elle existe ; sinon la commande s’arrête et dit ce qui reste ; un gars absent de la semaine suivante, ou écrit deux fois : arrêt', () => {
  const r = R();
  egal(jours(plan(r, { debut: '2026-11-26' }, [sem(r, '2026-11-23'), sem(r, '2026-11-30')])), ['11-26', '11-27', '11-30']);
  const p = plan(r, { debut: '2026-11-26' }, [sem(r, '2026-11-23')]);
  egal([jours(p), p.reste], [['11-26', '11-27'], 1]);
  assert.ok(/la semaine 2026-S49 n’existe pas encore/.test(p.arret) && /Il restera 1 jour/.test(r.psTexteSautes_(p)), p.arret);
  const sans = sem(r, '2026-11-30'); sans.atelier = sans.atelier.slice(1);
  assert.ok(/Paul M\. n’est pas dans l’atelier de la semaine 2026-S49/.test(plan(r, { debut: '2026-11-26' }, [sem(r, '2026-11-23'), sans]).arret));
  const double = sem(r, '2026-11-23'); double.lignesDe[r.plNorm_('Paul M.')] = 0;
  const d = plan(r, {}, [double]);
  assert.ok(/écrit deux fois/.test(d.arret) && d.cases.length === 0, d.arret);
  assert.ok(/n’est pas lisible/.test(plan(r, {}, [{ lundi: '2026-11-23', illisible: true }]).arret));
});
test('un jour férié est sauté même si sa case est vide (vendredi 25/12/2026) ; 30 cases et 16 semaines au plus : la boucle s’arrête toujours', () => {
  const r = R(), p = plan(r, { debut: '2026-12-24', jours: 2 }, [sem(r, '2026-12-21'), sem(r, '2026-12-28')]);
  egal([jours(p), p.sautes.feries], [['12-24', '12-28'], ['2026-12-25']]);
  const semaines = []; for (let i = 0; i < 12; i++) semaines.push(sem(r, r.plDecaler_('2027-02-01', 7 * i)));
  const long = plan(r, { debut: '2027-02-01', jours: 99 }, semaines);
  egal(long.cases.length, 30); assert.ok(/pas plus de 30 cases/.test(long.arret));
  const conges = []; for (let i = 0; i < 18; i++) conges.push(sem(r, r.plDecaler_('2027-02-01', 7 * i), ['Congés', 'Congés', 'Congés', 'Congés', 'Congés']));
  const rien = plan(r, { debut: '2027-02-01', jours: 3 }, conges);
  assert.ok(rien.cases.length === 0 && /au-delà de 16 semaines/.test(rien.arret), rien.arret);
});

// ── Dans le faux Google : jeudi 19/11/2026 (semaine 2026-S47). Deux semaines (S47, S48), Paul M. et Thomas R. à l'atelier ──
const LISTES = () => [
  ['N°', 'Chantier', 'Nom court (affiche)', 'Liste de saisie', '', 'Véhicule', 'Couleur', '', 'Autres cas', '', 'Tâches', '', 'Liste des chantiers', 'jamais mise à jour'],
  ['901', 'LES TILLEULS', 'Tilleuls', '', '', 'Plateau 1', '#FFE0B2', '', 'Absent', '', 'Huisseries', '', 'Mettre à jour maintenant', false],
  ['903', 'LES LILAS', '', '', '', 'Fourgon 2', '#C8E6C9', '', 'Congés', '', 'Placards', '', '', ''],
];
const SALARIES = () => [['Nom', 'Équipe', 'Véhicule habituel', 'Compte de l’appli'], ['Kévin L.', 'Pose', 'Plateau 1', 'poseur01']];
const semaine = lundi => ({ lundi: lundi, publier: false, etat: '',
  pose: [{ nom: 'Kévin L.', vehicule: 'Plateau 1', jours: ['901 LES TILLEULS', '', '', '', ''], vehiculesJour: ['', '', '', '', ''] }],
  atelier: [{ nom: 'Paul M.', jours: ['', '', '', '', ''] }, { nom: 'Thomas R.', jours: ['', '', '', '', ''] }] });
function installe(vendrediFerme) {
  const g = creerFaux({ classeurs: { PLANNING: { nom: 'Planning Loué', onglets: { 'LISTES': LISTES(), 'SALARIÉS': SALARIES() } } }, actif: 'PLANNING' });
  const ctx = charger(g, FICHIERS), ss = g.classeurs.PLANNING.api;
  const p = { g: g, ctx: ctx, ss: ss };
  [['2026-S47', '2026-11-16'], ['2026-S48', '2026-11-23']].forEach(x => { const sh = ss.insertSheet(x[0], 0); ctx.plgEcrireSemaine_(ss, sh, semaine(x[1]), ctx.plgListes_(ss)); });
  ctx.srgInstaller_(ss);
  // ces tests ont été écrits avec un vendredi fabriqué : le réglage (posé à « non » par l'installation) est remis à « oui » ; le vendredi sans fabrication a ses propres tests
  if (!vendrediFerme) ss.getSheetByName('RÉGLAGES ATELIER').getRange(11, 14).setValue('oui');
  p.series = g.onglet('PLANNING', 'SÉRIES');
  [['B0012', 'LES TILLEULS', 'Huisseries', '2026-S48', 'à planifier', '', '', '', '', '', '', '', 'poseur01', 'cond01', '', '', 'ref-0001-aaaa', ''],
    ['B0103', 'LES LILAS', 'Étagères', '2026-S48', 'à planifier', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-0002-aaaa', ''],
    ['B0050', 'LES LILAS', 'Huisseries', '2026-S40', 'faite', '', '', '', '', '', '', '', '', 'cond01', new Date(2026, 9, 2), '', 'ref-0003-aaaa', '']].forEach(l => p.series.lignes.push(l.slice()));
  p.sem = nom => g.onglet('PLANNING', nom);
  p.ligneDe = (nom, gars) => p.sem(nom).lignes.findIndex(l => l[1] === gars && l[7] === 'A') + 1;
  p.cases = (nom, gars) => p.sem(nom).lignes[p.ligneDe(nom, gars) - 1].slice(2, 7).map(x => String(x || ''));
  p.taper = (nom, gars, jour, texte) => { const sh = ss.getSheetByName(nom), l = p.ligneDe(nom, gars), c = 3 + jour; sh.getRange(l, c).setValue(texte); ctx.onEdit({ range: sh.getRange(l, c), source: ss }); };
  p.serie = numero => p.series.lignes.filter(l => l[0] === numero)[0];
  // heures de la fiche de B0012 : 21 h → 3 jours de 7 h
  const sh = ss.getSheetByName('SÉRIES'), l = p.series.lignes.findIndex(x => x[0] === 'B0012') + 1;
  sh.getRange(l, 19).setValue(21); ctx.onEdit({ range: sh.getRange(l, 19), source: ss });
  // le curseur : sur la ligne d'une série, ou sur la case d'un gars
  p.surSerie = numero => { ss.setActiveSheet(ss.getSheetByName('SÉRIES')); p.series.curseur = [p.series.lignes.findIndex(x => x[0] === numero) + 1, 1]; };
  p.surCase = (nom, gars, jour) => { ss.setActiveSheet(ss.getSheetByName(nom)); p.sem(nom).curseur = [p.ligneDe(nom, gars), 3 + jour]; };
  p.ailleurs = () => { ss.setActiveSheet(ss.getSheetByName('LISTES')); };
  p.placer = reponses => { g.ui.reponses = reponses.slice(); g.ui.alertes.length = 0; const r = ctx.menuPlacerSerie(); p.dit = g.ui.alertes.map(a => a.texte); return r; };
  return p;
}
const S = /(^|\n)B0012 /, BLOC = 'Huisseries\nB0012 [^\n]*';      // la tâche puis la série, comme la frappe « hui b12 »

console.log('\nLot 19 — la commande « Placer une série… » dans le Sheet');
test('le curseur sur la série : deux questions (le jour, le gars), le résultat est montré, puis les cases sont écrites ; SÉRIES : 3 jours placés, reste 0', () => {
  const p = installe();
  egal([p.serie('B0012')[22], p.serie('B0012')[24]], [3, 3], 'avant : 3 jours prévus, 3 à placer');
  p.surSerie('B0012');
  const r = p.placer([{ bouton: 'OK', texte: '24/11' }, { bouton: 'OK', texte: 'pa' }, 'OK']);
  egal([r.ok, r.ecrites, r.gars], [true, 3, 'Paul M.']);
  const c = p.cases('2026-S48', 'Paul M.');
  egal(c.map(x => S.test(x)), [false, true, true, true, false]);
  assert.ok(new RegExp('^' + BLOC + '901$').test(c[1]), 'la tâche puis la série, comme la frappe « hui b12 » : ' + j(c[1]));
  egal(p.cases('2026-S48', 'Thomas R.'), ['', '', '', '', ''], 'seules les cases du gars choisi');
  egal([p.serie('B0012')[23], p.serie('B0012')[24]], [3, 0]);
  assert.ok(p.serie('B0012')[4] !== 'à planifier', 'son état suit les cases : ' + p.serie('B0012')[4]);
  assert.ok(/mar\. 24\/11, mer\. 25\/11, jeu\. 26\/11 — 3 case\(s\)/.test(p.dit[2]) && /Écrire ces cases \?/.test(p.dit[2]), p.dit[2]);
  // relancée : rien à placer
  p.surSerie('B0012');
  assert.ok(p.placer([]) && /déjà placée en entier/.test(p.dit[0]), p.dit[0]);
});
test('rien n’est écrit sans le « Oui » : Annuler à la confirmation, ou à une question', () => {
  const p = installe(); p.surSerie('B0012');
  egal(p.placer([{ bouton: 'OK', texte: '24/11' }, { bouton: 'OK', texte: 'pa' }, 'CANCEL']), null);
  egal(p.placer([{ bouton: 'CANCEL', texte: '24/11' }]), null);
  egal([p.cases('2026-S48', 'Paul M.'), p.serie('B0012')[24]], [['', '', '', '', ''], 3]);
});
test('le curseur sur la case d’un gars de l’atelier : le gars et le jour sont connus, une seule question (la série)', () => {
  const p = installe(); p.surCase('2026-S48', 'Thomas R.', 3);
  const r = p.placer([{ bouton: 'OK', texte: 'b12' }, 'OK']);
  egal([r.ecrites, p.cases('2026-S48', 'Thomas R.').map(x => S.test(x)), p.serie('B0012')[24]], [2, [false, false, false, true, true], 1]);
  assert.ok(/la semaine 2026-S49 n’existe pas encore/.test(r.arret) && /B0012 LES TILLEULS \(reste 3 j\)/.test(p.dit[0]), p.dit[0]);
  // (planning 1.6) plus de zone de charge dans la semaine : le reste se lit dans SÉRIES (colonne « Reste », vérifiée ci-dessus) et dans PRÉVISION ATELIER
  assert.ok(p.sem('2026-S48').lignes.every(l => (l || []).slice(8).every(v => v === undefined || v === '')), 'rien n’est écrit à droite du planning de la semaine');
});
test('une case occupée : UNE fenêtre montre les deux solutions ; Oui = sauter, Non = ajouter (journée partagée)', () => {
  let p = installe(); p.taper('2026-S48', 'Paul M.', 2, '901'); p.surSerie('B0012');
  let r = p.placer([{ bouton: 'OK', texte: '24/11' }, { bouton: 'OK', texte: 'paul' }, 'YES']);
  assert.ok(/OUI = SAUTER[\s\S]*mar\. 24\/11, jeu\. 26\/11, ven\. 27\/11[\s\S]*NON = AJOUTER[\s\S]*mer\. 25\/11 \(partagée\)/.test(p.dit[2]), p.dit[2]);
  egal([r.ecrites, p.cases('2026-S48', 'Paul M.').map(x => S.test(x)), p.cases('2026-S48', 'Paul M.')[2]], [3, [false, true, false, true, true], '901 LES TILLEULS']);
  p = installe(); p.taper('2026-S48', 'Paul M.', 2, '901'); p.surSerie('B0012');
  r = p.placer([{ bouton: 'OK', texte: '24/11' }, { bouton: 'OK', texte: 'paul' }, 'NO']);
  const c = p.cases('2026-S48', 'Paul M.');
  assert.ok(new RegExp('^' + BLOC + '\n901 LES TILLEULS$').test(c[2]) && S.test(c[1]) && S.test(c[3]) && S.test(c[4]), 'la série au-dessus de ce qui était là : ' + j(c));
  egal([r.ecrites, p.serie('B0012')[23], p.serie('B0012')[24]], [4, 3.5, 0], '1 + 0,5 + 1 + 1 jours placés');
});
test('une case qui change entre le calcul et l’écriture est laissée, et dite ; les autres sont écrites', () => {
  const p = installe(); p.surSerie('B0012');
  const vrai = p.ctx.srgReglages_;
  p.ctx.srgReglages_ = ss => { p.ss.getSheetByName('2026-S48').getRange(p.ligneDe('2026-S48', 'Paul M.'), 5).setValue('Congés'); return vrai(ss); };   // quelqu'un tape pendant la fenêtre
  const r = p.placer([{ bouton: 'OK', texte: '24/11' }, { bouton: 'OK', texte: 'pa' }, 'OK']);
  egal([r.ecrites, r.laissees, p.cases('2026-S48', 'Paul M.')[2]], [2, ['2026-11-25'], 'Congés']);
  assert.ok(/1 case\(s\) laissée\(s\)/.test(r.message));
});
test('refus : dans le passé, série faite, numéro inconnu, gars inconnu, semaine qui n’existe pas ; une série sans jours prévus : la commande demande le nombre de jours', () => {
  const p = installe();
  p.surCase('2026-S47', 'Paul M.', 0);
  egal(p.placer([{ bouton: 'OK', texte: 'b12' }, { bouton: 'CANCEL', texte: '' }]), null, 'une case passée : le jour est demandé');
  assert.ok(/déjà passée/.test(p.dit[1]) && /À partir de quel jour/.test(p.dit[1]), j(p.dit));
  p.surSerie('B0050'); assert.ok(!p.placer([]).ok && /« faite »/.test(p.dit[0]));
  p.ailleurs();
  assert.ok(!p.placer([{ bouton: 'OK', texte: 'b999' }]).ok && /n’est pas dans l’onglet SÉRIES/.test(p.dit[1]));
  assert.ok(!p.placer([{ bouton: 'OK', texte: 'b12' }, { bouton: 'OK', texte: '24/11' }, { bouton: 'OK', texte: 'kévin' }]).ok && /n’est pas un gars de l’atelier/.test(p.dit[3]), j(p.dit));
  assert.ok(!p.placer([{ bouton: 'OK', texte: 'b12' }, { bouton: 'OK', texte: '15/12' }]).ok && /2026-S51 n’existe pas encore/.test(p.dit[2]), j(p.dit));
  egal(p.cases('2026-S48', 'Paul M.'), ['', '', '', '', '']);
  // B0103 n'a ni heures ni quantités : pas de jours prévus
  const r = p.placer([{ bouton: 'OK', texte: 'b103' }, { bouton: 'OK', texte: '2' }, { bouton: 'OK', texte: '26/11' }, { bouton: 'OK', texte: 'tho' }, 'OK']);
  egal([r.ecrites, p.cases('2026-S48', 'Thomas R.').map(x => /^Préparation\nB0103 /.test(x))], [2, [false, false, false, true, true]]);
});
test('solution « ajouter » dans une case qui porte un texte seul (« Rangement ») : il reste un autre travail, la journée est partagée — pas de double décompte', () => {
  const p = installe(), sh = p.ss.getSheetByName('2026-S48'), l = p.ligneDe('2026-S48', 'Paul M.');
  sh.getRange(l, 3).setValue('Rangement'); sh.getRange(l, 4).setValue('Rangement');
  p.surSerie('B0012');
  const r = p.placer([{ bouton: 'OK', texte: '23/11' }, { bouton: 'OK', texte: 'pa' }, 'NO']);
  const c = p.cases('2026-S48', 'Paul M.'), voulu = new RegExp('^' + BLOC + '\nRangement$');
  assert.ok(voulu.test(c[0]) && voulu.test(c[1]) && S.test(c[2]) && S.test(c[3]) && !c[4], j(c));
  egal([r.ecrites, p.serie('B0012')[23], p.serie('B0012')[24]], [4, 3, 0], '0,5 + 0,5 + 1 + 1 jours placés : ni plus, ni moins');
});
test('la colonne « Reste à placer » n’est écrite que sous SON titre (la commande calcule le reste elle-même) ; une série faite n’a plus de reste', () => {
  let p = installe();
  p.series.lignes[0][24] = 'Mes notes'; p.serie('B0012')[24] = 'à voir avec Paul';
  p.surSerie('B0012');
  const r = p.placer([{ bouton: 'OK', texte: '24/11' }, { bouton: 'OK', texte: 'pa' }, 'OK']);
  egal([r.ecrites, p.serie('B0012')[23], p.serie('B0012')[24]], [3, 3, 'à voir avec Paul']);
  p = installe();
  egal(p.serie('B0012')[24], 3);
  p.serie('B0012')[4] = 'faite';
  p.ctx.srgCalculer_(p.ss, '2026-11-19');
  egal(p.serie('B0012')[24], '');
});
test('le lundi de Pentecôte : sauté comme un férié, sauf si le réglage « Lundi de Pentecôte travaillé » dit oui', () => {
  const r = R();
  egal([r.psFerie_('2026-05-25'), r.psFerie_('2026-05-25', { pentecoteTravaille: true }), r.psFerie_('2026-05-14', { pentecoteTravaille: true })], ['Lundi de Pentecôte', '', 'Ascension']);
  egal([r.psDate_('', '2026-05-22').iso, r.psDate_('', '2026-05-22', { pentecoteTravaille: true }).iso], ['2026-05-26', '2026-05-25']);
  egal([jours(plan(r, { debut: '2026-05-25', jours: 1 }, [sem(r, '2026-05-25')])), jours(plan(r, { debut: '2026-05-25', jours: 1, pentecoteTravaille: true }, [sem(r, '2026-05-25')]))], [['05-26'], ['05-25']]);
  // dans le Sheet : la case est posée à l'installation, « non » ; Franck la change lui-même
  const p = installe(), re = p.ss.getSheetByName('RÉGLAGES ATELIER'), PV = p.ctx.lire('PV_R');
  egal([re.getRange(PV.ligPentecote, PV.colReglage).getValue(), re.getRange(PV.ligPentecote, PV.colValeur).getValue(), p.ctx.pvgReglages_(p.ss).pentecoteTravaille],
    ['Lundi de Pentecôte travaillé : oui ou non', 'non', false]);
  re.getRange(PV.ligPentecote, PV.colValeur).setValue('Oui');
  egal(p.ctx.pvgReglages_(p.ss).pentecoteTravaille, true);
});
test('« Vérifier l’atelier » dit une série sans heures et pourquoi (vitrages ou oculus sans leur nombre) ; une série sans rien du tout n’est pas listée', () => {
  const p = installe(), sh = p.ss.getSheetByName('SÉRIES'), l = p.series.lignes.findIndex(x => x[0] === 'B0103') + 1;
  let rem = p.ctx.srgCalculer_(p.ss, '2026-11-19').remarques;
  assert.ok(!rem.some(x => /B0103/.test(x)), j(rem));
  sh.getRange(l, 20).setValue('?o');
  rem = p.ctx.srgCalculer_(p.ss, '2026-11-19').remarques;
  assert.ok(rem.some(x => /^Série B0103 : sans heures prévues \(.*oculus/.test(x)), j(rem));
});
test('Placer.gs : ni suppression, ni création d’onglet, ni mail, ni Drive, ni réglage, ni accent grave ; il n’est que dans le programme du planning', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'planning', 'Placer.gs'), 'utf8');
  ['deleteSheet', 'insertSheet', 'deleteRow', 'clearContent', 'MailApp', 'GmailApp', 'DriveApp', 'UrlFetchApp', 'PropertiesService', 'ScriptApp', 'openById'].forEach(mot => assert.ok(code.indexOf(mot) < 0, mot));
  assert.ok(code.indexOf(String.fromCharCode(96)) < 0, 'pas d’accent grave');
  const lire = f => fs.readFileSync(path.join(__dirname, '..', 'A-COLLER-PLANNING', f), 'utf8');
  assert.ok(lire('1-Programme-du-planning.gs').indexOf('function psgPlacer_') > -1 && lire('2-Programme-de-publication.gs').indexOf('function psgPlacer_') < 0);
});

console.log('\nPlanning 1.7 — le vendredi sans fabrication');
test('réglage « Fabrication à l’atelier le vendredi » à « non » (posé par l’installation) : le vendredi est sauté sans être listé parmi les fériés ; à « oui », il est pris', () => {
  const r = R(), semaines = [sem(r, '2026-11-23'), sem(r, '2026-11-30')];
  const ferme = plan(r, { debut: '2026-11-26', jours: 3, vendrediFerme: true }, semaines), ouvert = plan(r, { debut: '2026-11-26', jours: 3 }, semaines);
  egal([jours(ferme), ferme.sautes.feries, jours(ouvert)], [['11-26', '11-30', '12-01'], [], ['11-26', '11-27', '11-30']]);
  egal([r.psFerie_('2026-11-27', { vendrediFerme: true }), r.psFerie_('2026-11-27', {}), r.psFerie_('2026-12-25', { vendrediFerme: true })], ['Vendredi sans fabrication', '', 'Noël']);
  // un vendredi tapé comme jour de début : c'est dit (au lieu de commencer le lundi sans un mot) ; sans date, le lendemain d'un jeudi est le lundi
  assert.ok(/est un vendredi : pas de fabrication le vendredi/.test(r.psDate_('27/11', '2026-11-19', { vendrediFerme: true }).erreur));
  egal([r.psDate_('27/11', '2026-11-19', {}).iso, r.psDate_('', '2026-11-26', { vendrediFerme: true }).iso], ['2026-11-27', '2026-11-30']);
  // dans le Sheet : l'installation pose « non » ; la commande saute le vendredi
  const p = installe(true);
  egal([String(p.ss.getSheetByName('RÉGLAGES ATELIER').getRange(11, 13).getValue()), String(p.ss.getSheetByName('RÉGLAGES ATELIER').getRange(11, 14).getValue()), p.ctx.pvgReglages_(p.ss).vendrediFerme],
    ['Fabrication à l’atelier le vendredi : oui ou non', 'non', true]);
  p.surSerie('B0012');
  p.placer([{ bouton: 'OK', texte: '26/11' }, { bouton: 'OK', texte: 'pa' }, 'OK']);
  egal(p.cases('2026-S48', 'Paul M.').map(x => S.test(x)), [false, false, false, true, false], 'jeudi pris, vendredi sauté');
});

console.log('\n' + reussis + ' test(s) réussi(s)' + (process.exitCode ? ' — DES TESTS ONT ÉCHOUÉ' : ''));

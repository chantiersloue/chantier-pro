// Tests du lot 17 — LA PRÉVISION DE CHARGE DE L'ATELIER (planning/Prevision.gs, Series.gs, Planning.gs) :
//   node tests/lot17-prevision.test.js
// Les règles (sans Google), puis les gestes dans un faux Google. Tous les noms et tous les temps sont inventés.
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
const FICHIERS = ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'Affiche.gs', 'Planning.gs'];
const LISTES = () => [
  ['N°', 'Chantier', 'Nom court (affiche)', 'Liste de saisie', '', 'Véhicule', 'Couleur', '', 'Autres cas', '', 'Tâches', '', 'Liste des chantiers', 'jamais mise à jour'],
  ['901', 'LES TILLEULS', 'Tilleuls', '', '', 'Plateau 1', '#FFE0B2', '', 'Absent', '', 'Huisseries', '', 'Mettre à jour maintenant', false],
  ['903', 'LES LILAS', '', '', '', 'Fourgon 2', '#C8E6C9', '', 'Congés', '', 'Placards', '', '', ''],
];
const SALARIES = () => [['Nom', 'Équipe', 'Véhicule habituel', 'Compte de l’appli'], ['Kévin L.', 'Pose', 'Plateau 1', 'poseur01']];
const semaine = (lundi, atelier) => ({ lundi: lundi, publier: false, etat: '',
  pose: [{ nom: 'Kévin L.', vehicule: 'Plateau 1', jours: ['901 LES TILLEULS', '', '', '', ''], vehiculesJour: ['', '', '', '', ''] }],
  atelier: atelier || [{ nom: 'Paul M.', jours: ['', '', '', '', ''] }, { nom: 'Thomas R.', jours: ['', '', '', '', ''] }] });
// « Aujourd'hui » du faux Google : jeudi 19/11/2026 (semaine 2026-S47, lundi 16/11). Un planning installé, deux semaines, trois séries.
function installe(lignes, semaines) {
  const g = creerFaux({ classeurs: { PLANNING: { nom: 'Planning Loué', onglets: { 'LISTES': LISTES(), 'SALARIÉS': SALARIES() } } }, actif: 'PLANNING' });
  const ctx = charger(g, FICHIERS), ss = g.classeurs.PLANNING.api;
  const p = { g: g, ctx: ctx, ss: ss };
  (semaines || [['2026-S47', '2026-11-16'], ['2026-S48', '2026-11-23']]).forEach(x => {
    const sh = ss.insertSheet(x[0], 0);
    ctx.plgEcrireSemaine_(ss, sh, semaine(x[1], x[2]), ctx.plgListes_(ss));
  });
  ctx.srgInstaller_(ss);
  // ces tests ont été écrits avec un vendredi fabriqué : le réglage (posé à « non » par l'installation) est remis à « oui » ; le vendredi sans fabrication a ses propres tests
  ss.getSheetByName('RÉGLAGES ATELIER').getRange(11, 14).setValue('oui');
  p.series = g.onglet('PLANNING', 'SÉRIES');
  (lignes || [
    ['B0012', 'LES TILLEULS', 'Huisseries', '2026-S47', 'à planifier', '', '', '', '', '', '', '', 'poseur01', 'cond01', '', '', 'ref-0001-aaaa', ''],
    ['B0103', 'LES LILAS', 'Étagères', '2026-S46', 'à planifier', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-0002-aaaa', ''],
    ['', 'LES LILAS', 'Plinthes', '2026-S48', 'à valider', '', '', '', '', '', '', '', 'poseur01', '', '', '', 'ref-0003-aaaa', ''],
  ]).forEach(l => p.series.lignes.push(l.slice()));
  p.sem = nom => g.onglet('PLANNING', nom);
  p.ligneDe = (nom, gars) => p.sem(nom).lignes.findIndex(l => l[1] === gars && l[7] === 'A') + 1;
  p.taper = (nom, gars, jour, texte) => {
    const sh = ss.getSheetByName(nom), l = p.ligneDe(nom, gars), c = 3 + jour;
    sh.getRange(l, c).setValue(texte);
    ctx.onEdit({ range: sh.getRange(l, c), source: ss });
    return p.sem(nom).lignes[l - 1][c - 1];
  };
  p.serie = numero => p.series.lignes.filter(l => l[0] === numero)[0];
  p.prevision = numero => { const l = p.serie(numero) || []; return [18, 19, 20, 21, 22, 23].map(k => (l[k] === null || l[k] === undefined ? '' : l[k])); };
  // Une frappe dans SÉRIES (colonne c de la série) ou dans RÉGLAGES ATELIER
  p.ecrireSerie = (numero, c, valeur) => {
    const sh = ss.getSheetByName('SÉRIES'), l = p.series.lignes.findIndex(x => x[0] === numero) + 1;
    sh.getRange(l, c).setValue(valeur);
    return ctx.onEdit({ range: sh.getRange(l, c), source: ss });
  };
  p.regler = (lig, c, valeur) => {
    const sh = ss.getSheetByName('RÉGLAGES ATELIER');
    sh.getRange(lig, c).setValue(valeur);
    ctx.onEdit({ range: sh.getRange(lig, c), source: ss });
  };
  // Planning 1.6 : la charge n'est plus écrite à droite de la semaine (elle est dessinée dans l'onglet PRÉVISION ATELIER) ; elle se lit
  // dans ce que rend le calcul. p.calcul() = la prévision rendue par srgCalculer_ ({ ecrites, remarques, series, charge, heuresJour }) ;
  // p.charge(lundi) = une ligne par gars puis le total, comme l'ancienne zone : [nom, prévu (h), prévu (j), disponible (j), reste (j)] ;
  // p.reste(numéro) = { jours, places, reste } de la série (reste : null tant qu'elle n'est dans aucune case, ou sans heures prévues).
  p.calcul = () => ctx.srgCalculer_(ss, '2026-11-19').prevision;
  p.charge = lundi => {
    const c = p.calcul().charge.parSemaine[lundi];
    return c ? c.gars.map(x => [x.nom, x.heures, x.jours, x.dispo, x.reste]).concat([['Atelier (total)', c.total.heures, c.total.jours, c.total.dispo, c.total.reste]]) : [];
  };
  p.reste = numero => { const s = p.calcul().series.filter(x => x.numero === numero)[0]; return s ? { jours: s.jours, places: s.places, reste: s.reste } : null; };
  // ce qu'un onglet de semaine porte au-delà de la colonne H (« ligne:colonne=valeur ») : plus rien depuis le planning 1.6
  p.aDroite = nom => [].concat(...p.sem(nom).lignes.map((l, i) => (l || []).map((v, k) => (k >= 8 && v !== '' && v !== undefined && v !== null ? (i + 1) + ':' + (k + 1) + '=' + v : null)).filter(Boolean)));
  return p;
}
const R = () => { const g = creerFaux({ classeurs: { P: { onglets: {} } }, actif: 'P' }); return charger(g, ['Regles.gs', 'Series.gs', 'Prevision.gs']); };
// Des temps INVENTÉS (aucun rapport avec les vrais) : jusqu'à 75 mm → 2 h ; jusqu'à 98 → 1 h ; jusqu'à 128 → sans heures ; au-delà → 4 h ; par vitrage → 1,5 h
const FORFAITS = r => r.pvForfaits_([['75', 2], ['98 mm', '1'], [128, ''], ['Et plus', 4], ['Vitrage', '1,5']]);
const REG = { 'B0012': { numero: 'B0012' }, 'B0203': { numero: 'B0203' }, 'B0107': { numero: 'B0107' } };

console.log('Lot 17 — les règles : nombres, forfaits, quantités');
test('un nombre se lit avec une virgule ou un « h » ; une case vide ou illisible ne donne rien', () => {
  const r = R();
  egal([7, '7,5', '7.5 h', ' 12 heures', '', 'abc', -1, '7h30'].map(v => r.pvNombre_(v)), [7, 7.5, 7.5, 12, null, null, null, null]);
});
test('la table des temps par épaisseur : des bornes en mm, « et plus », « châssis » ; heures facultatives ; doublon et ligne illisible signalés', () => {
  const r = R();
  const f = r.pvForfaits_([['98', '1'], ['75', 2], ['75', 9], ['épais', 1], [128, 'beaucoup'], ['et plus', 4], ['Au-delà', 5], ['vitrage', '1,5'], ['châssis', 2], ['', '']]);
  egal(f.tranches, [{ max: 75, heures: 2 }, { max: 98, heures: 1 }, { max: 128, heures: null }], 'rangées par épaisseur croissante');
  egal([f.auDela, f.vitrage], [{ heures: 4 }, { heures: 1.5 }]);
  egal(f.problemes.length, 5);
  assert.ok(/« jusqu’à 75 » est écrite deux fois/.test(f.problemes[0]) && /« épais » n’est pas lisible/.test(f.problemes[1]) && /heures de la ligne « jusqu’à 128 »/.test(f.problemes[2])
    && /« et plus » est écrite deux fois/.test(f.problemes[3]) && /« châssis » n’est plus lue : les châssis et les portes vitrées se comptent par vitrage/.test(f.problemes[4]), j(f.problemes));
  egal(r.pvForfaits_([]), { tranches: [], auDela: null, vitrage: null, oculus: null, problemes: [] });
});
test('la tranche d’une épaisseur : la première borne qui la contient (« jusqu’à » compris) ; au-delà de la dernière borne, « et plus »', () => {
  const r = R(), f = FORFAITS(r);
  egal([60, 75, 76, 80, 98, 108, 128, 129, 137, 200].map(e => { const t = r.pvTranche_(e, f); return t.heures; }), [2, 2, 1, 1, 1, null, null, 4, 4, 4]);
  egal(r.pvTranche_(140, r.pvForfaits_([['75', 2]])), null, 'sans ligne « et plus » : pas de tranche');
});
test('les quantités : « 8x75 + 4x98 + 2 ch », « 8 x 75 », « 8×75 mm », « 2 châssis », « 3x? » ; le reste est dit illisible', () => {
  const r = R();
  egal(r.pvQuantites_('8x75 + 4x98 + 2 ch').morceaux, [{ quantite: 8, epaisseur: 75, chassis: false }, { quantite: 4, epaisseur: 98, chassis: false }, { quantite: 2, epaisseur: null, chassis: true }]);
  egal(r.pvQuantites_('8 x 75 ; 4×98 mm et 2 Châssis').morceaux.map(m => [m.quantite, m.epaisseur, m.chassis]), [[8, 75, false], [4, 98, false], [2, null, true]]);
  egal(r.pvQuantites_('3x? + 12').morceaux.map(m => [m.quantite, m.epaisseur, m.chassis]), [[3, null, false], [12, null, false]], 'épaisseur inconnue : gardée, jamais devinée');
  egal(['douze', '0x75', 'x75', '8x75x2', '12 hsn', '8x0'].map(t => r.pvQuantites_(t).illisible), ['douze', '0x75', 'x75', '8x75x2', '12 hsn', '8x0']);
  egal(r.pvQuantites_(''), { morceaux: [], illisible: '' });
});

console.log('\nLot 17 — les règles : les heures et les jours d’une série');
test('« fiche » : les heures de la fiche ; « forfait » : nombre d’huisseries de chaque épaisseur × le temps de sa tranche ; vide : la fiche d’abord, sinon le forfait', () => {
  const r = R(), f = FORFAITS(r);
  const h = (fiche, q, calcul) => { const x = r.pvHeures_({ heuresFiche: fiche, quantites: q, calcul: calcul }, f); return [x.heures, x.source]; };
  egal(h(24, '8x75', 'fiche'), [24, 'fiche']);
  egal(h(24, '8x75 + 4x98 + 2x140 + 6v', 'Forfait'), [37, 'forfait'], '8 × 2 + 4 × 1 + 2 × 4 + 6 vitrages × 1,5 : les vitrages s’ajoutent aux huisseries');
  egal(h('', '6 vitrages', ''), [9, 'forfait'], 'des châssis seuls');
  egal(h(24, '8x75', ''), [24, 'fiche']);
  egal(h('', '8x75', ''), [16, 'forfait']);
  egal(h('', '3x60 + 3x80', ''), [9, 'forfait'], 'une épaisseur entre deux bornes va dans la tranche du dessus');
  egal(h('', '', 'fiche'), [null, '']);
});
test('pas de temps fixe par série, jamais de chiffre inventé : épaisseur manquante, tranche sans heures, châssis sans ligne, quantité illisible → rien, et la raison', () => {
  const r = R(), f = FORFAITS(r);
  const p = (fiche, q, calcul, forfaits) => { const x = r.pvHeures_({ heuresFiche: fiche, quantites: q, calcul: calcul }, forfaits || f); assert.strictEqual(x.heures, null); return x.pourquoi; };
  assert.ok(/épaisseur manquante pour 12 huisserie\(s\)/.test(p('', '12', '')), 'un nombre seul ne donne plus d’heures');
  assert.ok(/épaisseur manquante pour 3 huisserie\(s\)/.test(p('', '8x75 + 3x?', '')), 'pas de somme partielle');
  assert.ok(/la tranche « jusqu’à 128 mm » n’a pas encore ses heures/.test(p('', '8x75 + 2x108', '')));
  assert.ok(/pas de tranche pour l’épaisseur 140 mm/.test(p('', '2x140', '', r.pvForfaits_([['75', 2]]))));
  assert.ok(/pas de ligne « vitrage »/.test(p('', '6v', '', r.pvForfaits_([['75', 2]]))));
  assert.ok(/la ligne « vitrage » n’a pas encore ses heures/.test(p('', '6v', '', r.pvForfaits_([['vitrage', '']]))));
  assert.ok(/nombre de vitrages manquant \(châssis ou porte vitrée\)/.test(p('', '8x75 + ?v', '')), 'une ligne sans son nombre de vitrages : rien, pas de somme partielle');
  assert.ok(/nombre de vitrages manquant pour 2 châssis/.test(p('', '2 ch', '')), 'l’ancienne écriture « 2 ch » ne donne plus d’heures : il faut les vitrages');
  egal(r.pvQuantites_('6v + ?v + 2 Vitrages').morceaux.map(m => [m.quantite, m.vitrages]), [[6, true], [null, true], [2, true]]);
  egal(r.pvForfaits_([['Châssis', 4]]).vitrage, null, 'une ancienne ligne « châssis » (heures par châssis) n’est jamais lue comme des heures par vitrage');
  egal(r.pvForfaits_([['Vitrage', 4], ['vitrages', 5]]).problemes.length, 1, 'la ligne « vitrage » écrite deux fois est signalée');
  assert.ok(/illisible/.test(p('', 'une douzaine', '')));
  assert.ok(/heures de la fiche illisibles/.test(p('beaucoup', '', 'fiche')));
  assert.ok(/calcul « au pif » inconnu/.test(p('', '', 'au pif')));
  egal(p('', '', ''), '', 'rien de rempli : rien à dire');
});
test('les jours : au demi-jour supérieur (16 h à 7 h par jour → 2,5 j)', () => {
  const r = R();
  egal([[16, 7], [7, 7], [7.1, 7], [35, 7], [20, 8], [1, 7]].map(x => r.pvJours_(x[0], x[1])), [2.5, 1, 1.5, 5, 2.5, 0.5]);
});

console.log('\nLot 17 — les règles : la charge');
test('une case : une absence prend sa part (« ½ Congés »), une série n’est comptée qu’une fois, le reste est « autre chose »', () => {
  const r = R();
  egal(r.pvCase_('½ Congés\nB12 Huiss. 901', REG), { absence: 0.5, series: ['B0012'], autre: false });
  egal(r.pvCase_('Férié', REG), { absence: 1, series: [], autre: false });
  egal(r.pvCase_('Huisseries\n901 LES TILLEULS', REG), { absence: 0, series: [], autre: true });
  egal(r.pvCase_('B0012 Huiss. 901\nB12 finir les bâtis\nb203 Mob. 903', REG), { absence: 0, series: ['B0012', 'B0203'], autre: false });
  egal(r.pvCase_('B0099 pas au registre', REG), { absence: 0, series: [], autre: true });
  egal(r.pvCase_('¼ RTT\n¾ Formation', REG).absence, 1);
});
test('35 h sur 5 cases : 7 h par case ; sur 2 cases seulement : 7 h par case aussi (planning 1.6 : une case ne compte jamais plus que sa journée, le reste de la série reste « à placer »)', () => {
  const r = R();
  const s = jours => [{ lundi: '2026-11-23', atelier: [{ nom: 'Paul M.', jours: jours }, { nom: 'Thomas R.', jours: ['', '', '', '', ''] }] }];
  const c5 = r.pvCharge_(s(['B0012', 'B0012', 'B0012', 'B0012', 'B0012']), { 'B0012': 35 }, REG, 7);
  egal(c5.parSemaine['2026-11-23'].gars[0], { nom: 'Paul M.', heures: 35, jours: 5, dispo: 5, reste: 0 });
  egal(c5.poids, { 'B0012': 5 });
  const c2 = r.pvCharge_(s(['B0012', 'B0012', '', '', '']), { 'B0012': 35 }, REG, 7);
  egal(c2.parSemaine['2026-11-23'].gars[0], { nom: 'Paul M.', heures: 14, jours: 2, dispo: 5, reste: 3 }, '2 jours placés sur 5 : le gars est pris 2 jours, pas 5');
  egal(c2.poids, { 'B0012': 2 });
  const c1 = r.pvCharge_(s(['B0012', 'B0203', 'B0203', 'B0203', 'B0203']), { 'B0012': 21, 'B0203': 14 }, REG, 7);
  // B0012 (21 h) dans une seule case : 7 h ; B0203 (14 h) dans 4 cases, plus qu'il n'en faut : 3,5 h par case
  egal(c1.parSemaine['2026-11-23'].gars[0], { nom: 'Paul M.', heures: 21, jours: 3, dispo: 5, reste: 2 });
  const trop = r.pvCharge_(s(['B0012', 'B0203', '', '', '']), { 'B0012': 35, 'B0203': 14 }, REG, 7);
  egal(trop.parSemaine['2026-11-23'].gars[0], { nom: 'Paul M.', heures: 14, jours: 2, dispo: 5, reste: 3 });
  egal(trop.parSemaine['2026-11-23'].total, { heures: 14, jours: 2, dispo: 10, reste: 8, sansHeures: 0 });
});
test('une série répartie sur deux gars et deux semaines : chacun reçoit sa part des heures', () => {
  const r = R();
  const c = r.pvCharge_([
    { lundi: '2026-11-16', atelier: [{ nom: 'Paul M.', jours: ['', '', '', 'B0012', 'B0012'] }] },
    { lundi: '2026-11-23', atelier: [{ nom: 'Paul M.', jours: ['B0012', '', '', '', ''] }, { nom: 'Thomas R.', jours: ['B0012', '', '', '', ''] }] }], { 'B0012': 40 }, REG, 8);
  egal(c.poids, { 'B0012': 4 });
  // 40 h sur 4 cases : 10 h par case, ramenées à la journée de 8 h (le dernier jour de la série reste « à placer »)
  egal(c.parSemaine['2026-11-16'].gars[0], { nom: 'Paul M.', heures: 16, jours: 2, dispo: 5, reste: 3 });
  egal(c.parSemaine['2026-11-23'].gars.map(g => [g.heures, g.reste]), [[8, 4], [8, 4]]);
});
test('case partagée, absences, série sans heures prévues, autre chose qu’une série', () => {
  const r = R();
  const c = r.pvCharge_([{ lundi: '2026-11-23', atelier: [
    { nom: 'Paul M.', jours: ['B0012\nb203', '½ Congés\nB12', 'Congés', 'Huisseries\n901 LES TILLEULS', 'B0107'] },
    { nom: 'Thomas R.', jours: ['Férié', '', '', '', ''] }] }], { 'B0012': 14, 'B0203': 7, 'B0107': null }, REG, 7);
  // B0012 (14 h) : une demi-case lundi + une demi-journée mardi = 1 jour placé → 3,5 h + 3,5 h ; B0203 (7 h) : une demi-case → 3,5 h
  egal(c.poids, { 'B0012': 1, 'B0203': 0.5, 'B0107': 1 });
  // Paul : 7 (B0012) + 3,5 (B0203) + 7 (autre chose, jeudi) + 7 (B0107 sans heures : une journée) = 24,5 h ; disponible 5 − 1,5 d'absence : sa semaine est pleine
  egal(c.parSemaine['2026-11-23'].gars[0], { nom: 'Paul M.', heures: 24.5, jours: 3.5, dispo: 3.5, reste: 0 });
  egal(c.parSemaine['2026-11-23'].gars[1], { nom: 'Thomas R.', heures: 0, jours: 0, dispo: 4, reste: 4 });
  egal(c.parSemaine['2026-11-23'].total, { heures: 24.5, jours: 3.5, dispo: 7.5, reste: 4, sansHeures: 1 });
});

console.log('\nLot 17 — dans le Sheet : l’installation');
test('l’installation ajoute les six colonnes à SÉRIES, les deux réglages et la table des temps par épaisseur (sans heures) ; relancée, elle ne remplace rien', () => {
  const p = installe();
  egal(p.series.lignes[0].slice(18, 26), p.ctx.lire('SR_P_TITRES'));
  const re = p.g.onglet('PLANNING', 'RÉGLAGES ATELIER').lignes;
  egal(re[6].slice(12, 14), ['Prévision de charge : heures de travail par jour', 7]);
  egal(re[7].slice(12, 14), ['Point atelier du lundi (mail à 7 h) : oui ou non', 'non']);
  egal(re[4].slice(17, 19), p.ctx.lire('PV_FORFAITS_TITRES'));
  egal([5, 6, 7, 8, 9].map(i => re[i].slice(17, 19)), [['75', ''], ['98', ''], ['128', ''], ['et plus', ''], ['vitrage', '']]);
  egal(p.ctx.pvgReglages_(p.ss).heuresJour, 7);
  egal(p.ctx.pvgReglages_(p.ss).point, false);
  const sh = p.ss.getSheetByName('RÉGLAGES ATELIER');
  sh.getRange(7, 14).setValue('7,5'); sh.getRange(6, 19).setValue(2); sh.getRange(8, 14).setValue('Oui');
  const bilan = p.ctx.srgInstaller_(p.ss).join('\n');
  assert.ok(/les colonnes de la prévision y sont déjà/.test(bilan) && /la table des temps par épaisseur y est déjà/.test(bilan), bilan);
  const r = p.ctx.pvgReglages_(p.ss);
  egal([r.heuresJour, r.point, r.forfaits.tranches[0].heures, r.problemes], [7.5, true, 2, []]);
});
test('les positions des réglages tiennent avec celles des commandes (même tableau « Réglage / Valeur », lignes différentes)', () => {
  const p = installe();
  const PV = p.ctx.lire('PV_R'), CD = p.ctx.lire('CD_R'), SR = p.ctx.lire('SR_R');
  egal([PV.colReglage, PV.colValeur, PV.ligHeures, PV.ligPoint], [CD.colReglage, CD.colValeur, SR.lig1 + 1, SR.lig1 + 2]);
  assert.ok(PV.colTranche > CD.colChantiers, 'la table des temps par épaisseur est à droite de tout ce que les commandes utilisent');
  p.ctx.cdgInstaller_(p.ss, '2026-11-19');
  const re = p.g.onglet('PLANNING', 'RÉGLAGES ATELIER').lignes;
  assert.ok(/Bon prêt/.test(re[5][12]) && /Prévision de charge/.test(re[6][12]), 'l’installation des commandes n’écrase pas les réglages de la prévision');
  egal(p.ctx.pvgReglages_(p.ss).heuresJour, 7);
});
test('planning 1.6 — plus aucune formule « À planifier » ni zone à droite d’une semaine : l’installation, le calcul et « Vérifier l’atelier » n’y écrivent rien, aucune colonne n’est ajoutée', () => {
  const p = installe();
  egal(Object.keys(p.ctx.srFormules_('2026-S48')), ['faites'], 'les formules « à planifier », « heures », « reste » et « séries de la semaine » n’existent plus');
  egal(['pvAPlanifier_', 'pvBloc_', 'pvgEcrireZone_', 'srgPoserSemaine_', 'cdgPoserSemaine_'].filter(n => typeof p.ctx[n] === 'function'), [], 'les fonctions qui écrivaient les zones sont parties');
  p.regler(6, 19, 2);
  p.ecrireSerie('B0012', 20, '10x75');
  p.taper('2026-S48', 'Paul M.', 0, 'B0012');
  const s = p.sem('2026-S48');
  egal([p.aDroite('2026-S47'), p.aDroite('2026-S48'), Object.keys(s.formules).filter(k => Number(k.split(':')[1]) > 8), s.regles.filter(x => typeof x.getBooleanCondition !== 'function').length, s.protections.length, s.maxColonnes], [[], [], [], 0, 0, 26]);   // (planning 1.35) la règle « plateau en gras rouge » est dans les colonnes A à G
  // ce qui est tapé à droite du planning n'est ni effacé ni « reposé » par « Vérifier l'atelier »
  p.ss.getSheetByName('2026-S48').getRange(3, 14).setValue('oups');
  egal(p.ctx.plgVerifierAtelier_(p.ss).posees, 0);
  egal([p.aDroite('2026-S48'), Object.keys(s.formules).filter(k => Number(k.split(':')[1]) > 8), s.maxColonnes], [['3:14=oups'], [], 26]);
});

console.log('\nLot 17 — dans le Sheet : le calcul');
test('une quantité tapée dans SÉRIES : les heures et les jours s’écrivent ; sans forfait réglé, la raison est écrite à la place', () => {
  const p = installe();
  egal(p.ecrireSerie('B0012', 20, '10x75'), undefined);
  egal(p.prevision('B0012'), ['', '10x75', '', '? la tranche « jusqu’à 75 mm » n’a pas encore ses heures', '', '']);
  p.regler(6, 19, 2);          // jusqu'à 75 mm : 2 h par huisserie (valeur inventée) → tout est recompté à la frappe du réglage
  egal(p.prevision('B0012'), ['', '10x75', '', 20, 3, '']);
  p.ecrireSerie('B0012', 19, 12);       // les heures de la fiche passent devant (calcul automatique)
  egal(p.prevision('B0012').slice(3), [12, 2, '']);
  p.ecrireSerie('B0012', 21, 'forfait');
  egal(p.prevision('B0012').slice(3), [20, 3, '']);
  p.regler(7, 14, 10);         // journée de 10 h
  egal(p.prevision('B0012').slice(3), [20, 2, '']);
  egal(p.prevision('B0103'), ['', '', '', '', '', ''], 'une série sans rien de rempli reste vide');
});
test('une frappe dans une colonne qui ne compte pas (opérateur) ne relance rien', () => {
  const p = installe();
  const sh = p.ss.getSheetByName('SÉRIES');
  egal(p.ctx.plgSurEditionSeries_(p.ss, sh.getRange(2, 7)), 'hors des colonnes suivies');
  egal(p.ctx.plgSurEditionSeries_(p.ss, sh.getRange(2, 20)), 'fait');
  egal(p.ctx.plgSurEditionSeries_(p.ss, sh.getRange(2, 22)), 'hors des colonnes suivies');
  egal(p.ctx.plgSurEditionReglages_(p.ss, p.ss.getSheetByName('RÉGLAGES ATELIER').getRange(6, 2)), 'hors des réglages de la prévision');
});
test('la série placée dans le planning : « Jours placés » dans SÉRIES, et la charge rendue par le calcul (gars, total, reste de la série) ; planning 1.6 : plus rien n’est écrit à droite de la semaine', () => {
  const p = installe();
  p.regler(6, 19, 2);
  p.ecrireSerie('B0012', 20, '10x75');
  p.taper('2026-S48', 'Paul M.', 0, 'B0012');
  p.taper('2026-S48', 'Paul M.', 1, 'B0012');
  egal(p.serie('B0012')[4], 'planifiée');
  egal(p.prevision('B0012').slice(3), [20, 3, 2]);
  egal(p.calcul().heuresJour, 7, 'la journée de 7 h');
  egal(p.charge('2026-11-23'), [['Paul M.', 14, 2, 5, 3], ['Thomas R.', 0, 0, 5, 5], ['Atelier (total)', 14, 2, 10, 8]], 'deux cases : deux jours pris (le troisième jour de la série reste « à placer »)');
  // ce qui reste à placer : B0012 est placée en partie (2 jours sur 3) ; B0103 n'a pas d'heures prévues et n'est dans aucune case
  egal([p.reste('B0012'), p.reste('B0103'), p.calcul().charge.parSemaine['2026-11-23'].total.sansHeures], [{ jours: 3, places: 2, reste: 1 }, { jours: '', places: 0, reste: null }, 0]);
  // la semaine en cours : personne n'y est placé
  egal(p.charge('2026-11-16'), [['Paul M.', 0, 0, 5, 5], ['Thomas R.', 0, 0, 5, 5], ['Atelier (total)', 0, 0, 10, 10]]);
  // planning 1.6 : la charge n'est plus écrite à droite des semaines, et aucune colonne n'y est ajoutée
  egal([p.aDroite('2026-S47'), p.aDroite('2026-S48'), p.g.onglet('PLANNING', '2026-S48').maxColonnes], [[], [], 26]);
  // les 8 colonnes du planning n'ont pas bougé
  egal(p.ctx.plgLireSemaine_(p.ss.getSheetByName('2026-S48')).atelier[0].jours.slice(0, 2).map(x => x.split(' ')[0]), ['B0012', 'B0012']);
});
test('ce qui reste à placer, série par série (planning 1.6 : la ligne « À planifier » de la zone n’existe plus, le calcul le rend) : placée en partie → son reste ; en entier → 0 ; dans aucune case ou sans heures → rien ; faite → absente', () => {
  const L = (numero, etat, heures) => [numero, 'LES TILLEULS', 'Huisseries', '2026-S47', etat, '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-' + numero + '-aaaa', '', heures, '', '', '', '', '', ''];
  const NUMEROS = ['B0300', 'B0301', 'B0302', 'B0303', 'B0304', 'B0305'];
  const p = installe([L('B0300', 'à planifier', 21), L('B0301', 'à planifier', 14), L('B0302', 'faite', 7), L('B0303', 'à planifier', 7), L('B0304', 'à planifier', ''), L('B0305', 'à planifier', 20)]);
  p.taper('2026-S48', 'Paul M.', 0, 'B0300');                                               // 1 jour sur 3
  p.taper('2026-S48', 'Paul M.', 1, 'B0301'); p.taper('2026-S48', 'Paul M.', 2, 'B0301');     // 2 jours sur 2
  p.taper('2026-S48', 'Thomas R.', 0, 'B0303\n901 LES TILLEULS');                            // une demi-journée sur 1 (case partagée avec un chantier)
  p.taper('2026-S48', 'Thomas R.', 1, 'B0304');                                             // sans heures prévues
  egal(NUMEROS.map(p.reste), [{ jours: 3, places: 1, reste: 2 }, { jours: 2, places: 2, reste: 0 }, null, { jours: 1, places: 0.5, reste: 0.5 }, { jours: '', places: 1, reste: null }, { jours: 3, places: 0, reste: null }]);
  // la colonne « Reste à placer » de SÉRIES dit la même chose (une série qui n'est dans aucune case : tous ses jours)
  egal(NUMEROS.map(n => { const x = p.serie(n)[24]; return x === undefined || x === null ? '' : x; }), [2, 0, '', 0.5, '', 3]);
});
test('rien ne change : rien n’est réécrit ; une absence tapée met la charge à jour (planning 1.6 : la charge est rendue par le calcul, plus rien n’est écrit dans la semaine)', () => {
  const p = installe(), ONGLETS = ['2026-S47', '2026-S48', 'SÉRIES'];
  p.regler(6, 19, 2);
  p.ecrireSerie('B0012', 20, '10x75');
  p.taper('2026-S48', 'Paul M.', 0, 'B0012');
  const ecritures = ONGLETS.map(n => p.g.onglet('PLANNING', n).ecritures);
  const r = p.ctx.srgCalculer_(p.ss, '2026-11-19');
  egal([r.prevision.ecrites, 'zones' in r.prevision], [0, false], 'rien à écrire dans SÉRIES ; plus aucune zone à écrire dans les semaines');
  egal(ONGLETS.map(n => p.g.onglet('PLANNING', n).ecritures), ecritures, 'aucune écriture, ni dans les semaines ni dans SÉRIES');
  p.taper('2026-S48', 'Paul M.', 4, 'Congés');
  p.taper('2026-S48', 'Thomas R.', 4, '1/2 Congés');
  egal(p.charge('2026-11-23'), [['Paul M.', 7, 1, 4, 3], ['Thomas R.', 0, 0, 4.5, 4.5], ['Atelier (total)', 7, 1, 8.5, 7.5]]);
  // un gars retiré de la semaine : il sort de la charge ; la série, placée 1 jour sur 3, garde son reste
  p.ss.setActiveSheet(p.ss.getSheetByName('2026-S48'));
  const s = p.ctx.plgLireSemaine_(p.ss.getSheetByName('2026-S48'));
  p.ctx.plgEcrireSemaine_(p.ss, p.ss.getSheetByName('2026-S48'), p.ctx.plRetirerGars_(s, 'Thomas R.').semaine, p.ctx.plgListes_(p.ss));
  egal([p.charge('2026-11-23'), p.reste('B0012')], [[['Paul M.', 7, 1, 4, 3], ['Atelier (total)', 7, 1, 4, 3]], { jours: 3, places: 1, reste: 2 }]);
  egal([p.aDroite('2026-S47'), p.aDroite('2026-S48')], [[], []], 'rien à droite des semaines');
});
test('une série commencée depuis longtemps : ses semaines plus anciennes comptent dans la répartition (relues seulement pour elle, jamais réécrites)', () => {
  const p = installe([
    ['B0012', 'LES TILLEULS', 'Huisseries', '2026-S44', 'en cours', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-0001-aaaa', '|2026-S44|', 40, '', '', '', '', ''],
  ], [['2026-S44', '2026-10-26', [{ nom: 'Paul M.', jours: ['B0012 Huiss. 901', 'B0012 Huiss. 901', 'B0012 Huiss. 901', '', ''] }]], ['2026-S47', '2026-11-16'], ['2026-S48', '2026-11-23']]);
  const ecritures44 = p.sem('2026-S44').ecritures;
  p.taper('2026-S48', 'Paul M.', 0, 'B0012');
  // 40 h sur 4 cases (3 en S44, 1 en S48) : 10 h par case, ramenées à la journée de 7 h en S48 — pas 40 (planning 1.6 : la charge se lit dans ce que rend le calcul)
  egal(p.charge('2026-11-23')[0], ['Paul M.', 7, 1, 5, 4]);
  egal(p.prevision('B0012').slice(3), [40, 6, 4]);
  egal([p.aDroite('2026-S44'), p.sem('2026-S44').ecritures], [[], ecritures44], 'une semaine ancienne n’est pas réécrite');
});
test('une série faite garde ses heures ; une série sans heures placée compte une journée par case, et c’est compté à part (planning 1.6 : le compte « sans heures » de la charge rendue par le calcul)', () => {
  const p = installe([
    ['B0012', 'LES TILLEULS', 'Huisseries', '2026-S47', 'faite', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-0001-aaaa', '', '', '', '', 14, 2, 2],
    ['B0103', 'LES LILAS', 'Étagères', '2026-S46', 'à planifier', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-0002-aaaa', '', '', '', '', '', '', ''],
  ]);
  p.taper('2026-S48', 'Paul M.', 0, 'B0103');
  p.taper('2026-S48', 'Paul M.', 1, 'B0103');
  egal(p.serie('B0012').slice(21, 24), [14, 2, 2], 'les cases d’une série faite ne sont plus touchées');
  egal(p.charge('2026-11-23')[0], ['Paul M.', 14, 2, 5, 3]);
  // (jusqu'à la version 1.5, la dernière ligne de la zone le disait : « 2 jour(s) placé(s) pour des séries sans heures prévues »)
  egal(p.calcul().charge.parSemaine['2026-11-23'].total.sansHeures, 2, '2 jours placés pour des séries sans heures prévues : comptés à part');
  egal(p.prevision('B0103').slice(3), ['', '', 2]);
});
test('une panne de la prévision n’empêche jamais le calcul des états, et elle est dite', () => {
  const p = installe();
  p.ctx.pvgReglages_ = () => { throw new Error('panne inventée'); };
  p.taper('2026-S48', 'Paul M.', 0, 'B0012');
  egal(p.serie('B0012')[4], 'planifiée');
  const r = p.ctx.srgCalculer_(p.ss, '2026-11-19');
  assert.ok(r.remarques.some(x => /La prévision de charge n’a pas pu être calculée \(panne inventée\)/.test(x)), j(r.remarques));
});
test('« Vérifier l’atelier » dit les réglages illisibles ; le passage de nuit (programme de publication) calcule aussi la prévision', () => {
  const p = installe();
  p.regler(7, 14, 'beaucoup');
  p.regler(6, 19, 'deux');
  const r = p.ctx.plgVerifierAtelier_(p.ss);
  assert.ok(/« heures de travail par jour » n’est pas lisible/.test(r.message) && /les heures de la ligne « jusqu’à 75 » ne sont pas lisibles/.test(r.message), r.message);
  const source = fs.readFileSync(path.join(__dirname, '..', 'A-COLLER-PLANNING', '2-Programme-de-publication.gs'), 'utf8');
  assert.ok(/function pvgCalculer_/.test(source) && /function pvCharge_/.test(source));
});
test('aucun temps n’est écrit dans le programme : les tranches de départ n’ont pas d’heures', () => {
  const r = R();
  egal(r.lire('PV_FORFAITS_DEFAUT').map(l => l[1]), ['', '', '', '', '', '']);
});
test('les deux fichiers à coller du planning sont à jour', () => {
  const { construire } = require('../outils/construire-planning');
  assert.ok(construire(true).every(x => x.aJour), 'lancer : node outils/construire-planning.js');
});

test('oculus : « 2o » × les heures de la ligne « oculus » ; « ?o », ligne absente ou sans heures → rien, et la raison (jamais de chiffre inventé)', () => {
  const r = R(), f = r.pvForfaits_([['75', 2], ['vitrage', 4], ['Oculus', '1,5']]);
  const h = (q, ff) => { const x = r.pvHeures_({ heuresFiche: '', quantites: q, calcul: '' }, ff || f); return x.heures === null ? x.pourquoi : x.heures; };
  egal(f.oculus, { heures: 1.5 });
  egal([h('2o'), h('4x75 + 2 oculus'), h('1v + 2o')], [3, 11, 7]);
  assert.ok(/nombre d’oculus manquant/.test(h('4x75 + ?o')), h('4x75 + ?o'));
  assert.ok(/pas de ligne « oculus »/.test(h('2o', r.pvForfaits_([['75', 2]]))) && /« oculus » n’a pas encore ses heures/.test(h('2o', r.pvForfaits_([['oculus', '']]))));
  egal(r.pvForfaits_([['oculus', 1], ['par oculus', 2]]).problemes.length, 1, 'écrite deux fois : signalée');
});

console.log('\nPlanning 1.7 — la colonne « Précision » et le vendredi sans fabrication');
test('un onglet SÉRIES d’avant la 1.7 (25 colonnes) reçoit sa colonne « Précision » à l’installation ; une colonne déjà occupée n’est pas écrasée, et c’est dit', () => {
  const p = installe();
  const se = p.ss.getSheetByName('SÉRIES');
  egal(String(se.getRange(1, 26).getValue()), 'Précision (bâtiment, étage, zone)', 'installation neuve : les huit titres');
  se.getRange(1, 26).setValue('');                                // comme un onglet installé en 1.6
  assert.ok(/la colonne « Précision \(bâtiment, étage, zone\) » est ajoutée/.test(p.ctx.srgInstaller_(p.ss).join('\n')));
  egal(String(se.getRange(1, 26).getValue()), 'Précision (bâtiment, étage, zone)');
  se.getRange(1, 26).setValue('Ma colonne');
  const bilan = p.ctx.srgInstaller_(p.ss).join('\n');
  assert.ok(/à droite de « Reste à placer » est déjà occupée \(« Ma colonne »\)/.test(bilan), bilan);
  egal(String(se.getRange(1, 26).getValue()), 'Ma colonne');
});
test('la précision du registre est lue avec le numéro (parNumero) ; un registre plus étroit : précision vide, rien ne casse', () => {
  const p = installe();
  const se = p.ss.getSheetByName('SÉRIES'), l = p.series.lignes.findIndex(x => x[0] === 'B0012') + 1;
  se.getRange(l, 26).setValue('Distri BAT E RDC');
  egal([p.ctx.srgRegistre_(p.ss).parNumero.B0012.precision, p.ctx.srgRegistre_(p.ss).parNumero.B0103.precision], ['Distri BAT E RDC', '']);
});
test('le vendredi sans fabrication : la ligne du réglage absente (avant l’installation) = comme avant ; « non » : 4 jours disponibles par semaine et par gars', () => {
  const p = installe();
  const re = p.ss.getSheetByName('RÉGLAGES ATELIER');
  egal(p.ctx.pvgReglages_(p.ss).vendrediFerme, false, '« oui »');
  re.getRange(11, 14).setValue('non');
  egal(p.ctx.pvgReglages_(p.ss).vendrediFerme, true);
  re.getRange(11, 14).setValue('');
  egal(p.ctx.pvgReglages_(p.ss).vendrediFerme, true, 'case vidée : pas « oui », donc pas de fabrication');
  re.getRange(11, 13).setValue('');
  egal(p.ctx.pvgReglages_(p.ss).vendrediFerme, false, 'ligne absente : comme avant la 1.7');
  const r = p.ctx, s = [{ lundi: '2026-11-23', atelier: [{ nom: 'Paul M.', jours: ['B0012', '', '', '', 'B0012'] }] }];
  const ferme = r.pvCharge_(s, { B0012: 14 }, { B0012: { numero: 'B0012' } }, 7, iso => r.psFerie_(iso, { vendrediFerme: true }));
  egal([ferme.parSemaine['2026-11-23'].gars[0].dispo, ferme.poids.B0012, ferme.parSemaine['2026-11-23'].gars[0].jours], [4, 2, 2],
    'le vendredi n’est pas un jour disponible, mais ce qui y est DÉJÀ écrit reste compté (rien n’est perdu quand le réglage passe à « non »)');
  const noel = r.pvCharge_([{ lundi: '2026-12-21', atelier: [{ nom: 'Paul M.', jours: ['B0012', '', '', '', 'B0012'] }] }], { B0012: 14 }, { B0012: { numero: 'B0012' } }, 7, iso => r.psFerie_(iso, { vendrediFerme: true }));
  egal([noel.parSemaine['2026-12-21'].gars[0].dispo, noel.poids.B0012], [4, 1], 'un vrai férié (vendredi 25/12) reste traité comme une absence, et n’est retiré qu’une fois');
});

test('dans le Sheet, réglage à « non » : une série déjà écrite un lundi ET un vendredi garde ses 2 jours placés ; le gars a 4 jours disponibles', () => {
  const p = installe();
  p.ss.getSheetByName('RÉGLAGES ATELIER').getRange(11, 14).setValue('non');
  p.taper('2026-S48', 'Paul M.', 0, 'hui b12'); p.taper('2026-S48', 'Paul M.', 4, 'hui b12');
  const charge = p.ctx.srgCalculer_(p.ss, p.ctx.plgAujourdhui_()).prevision.charge.parSemaine['2026-11-23'].gars[0];
  egal([p.serie('B0012')[23], charge.dispo, charge.jours], [2, 4, 2]);
});
test('le réglage du vendredi : une valeur illisible est dite (et le vendredi reste sans fabrication) ; une ligne 11 occupée par autre chose n’est pas lue, et c’est dit', () => {
  const p = installe();
  const re = p.ss.getSheetByName('RÉGLAGES ATELIER');
  re.getRange(11, 14).setValue('ouii');
  let r = p.ctx.pvgReglages_(p.ss);
  egal([r.vendrediFerme, r.problemes.filter(x => /vendredi » n’est pas lisible \(ouii\)/.test(x)).length], [true, 1]);
  re.getRange(11, 14).setValue('Non');
  egal(p.ctx.pvgReglages_(p.ss).problemes, []);
  re.getRange(11, 13).setValue('Ma note à moi'); re.getRange(11, 14).setValue('non');
  r = p.ctx.pvgReglages_(p.ss);
  egal([r.vendrediFerme, r.problemes.filter(x => /la ligne 11 \(colonne M\) porte autre chose/.test(x)).length], [false, 1]);
  assert.ok(/la ligne 11 \(colonne M\) est déjà occupée \(« Ma note à moi »\)/.test(p.ctx.srgInstaller_(p.ss).join('\n')));
});
test('la 26e colonne de SÉRIES n’est la précision que si elle en porte le titre : une autre colonne à cette place n’est jamais montrée', () => {
  const p = installe();
  const se = p.ss.getSheetByName('SÉRIES'), l = p.series.lignes.findIndex(x => x[0] === 'B0012') + 1;
  se.getRange(l, 26).setValue('Bât. B');
  egal(p.ctx.srgRegistre_(p.ss).parNumero.B0012.precision, 'Bât. B');
  se.getRange(1, 26).setValue('Ma colonne');
  egal(p.ctx.srgRegistre_(p.ss).parNumero.B0012.precision, '');
});

console.log('\n' + reussis + ' test(s) réussi(s)' + (process.exitCode ? ' — DES TESTS ONT ÉCHOUÉ' : ''));

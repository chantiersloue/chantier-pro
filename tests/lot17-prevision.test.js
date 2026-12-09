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
  p.zone = nom => p.sem(nom).lignes.map(l => (l || []).slice(25, 30)).filter(l => l.some(x => x !== '' && x !== undefined && x !== null));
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
test('35 h sur 5 cases : 7 h par case ; sur 2 cases seulement : 17,5 h par case, et le « reste » devient négatif (rien n’est bloqué)', () => {
  const r = R();
  const s = jours => [{ lundi: '2026-11-23', atelier: [{ nom: 'Paul M.', jours: jours }, { nom: 'Thomas R.', jours: ['', '', '', '', ''] }] }];
  const c5 = r.pvCharge_(s(['B0012', 'B0012', 'B0012', 'B0012', 'B0012']), { 'B0012': 35 }, REG, 7);
  egal(c5.parSemaine['2026-11-23'].gars[0], { nom: 'Paul M.', heures: 35, jours: 5, dispo: 5, reste: 0 });
  egal(c5.poids, { 'B0012': 5 });
  const c2 = r.pvCharge_(s(['B0012', 'B0012', '', '', '']), { 'B0012': 35 }, REG, 7);
  egal(c2.parSemaine['2026-11-23'].gars[0], { nom: 'Paul M.', heures: 35, jours: 5, dispo: 5, reste: 0 });
  egal(c2.poids, { 'B0012': 2 });
  const c1 = r.pvCharge_(s(['B0012', 'B0203', 'B0203', 'B0203', 'B0203']), { 'B0012': 21, 'B0203': 14 }, REG, 7);
  egal(c1.parSemaine['2026-11-23'].gars[0], { nom: 'Paul M.', heures: 35, jours: 5, dispo: 5, reste: 0 });
  const trop = r.pvCharge_(s(['B0012', 'B0203', '', '', '']), { 'B0012': 35, 'B0203': 14 }, REG, 7);
  egal(trop.parSemaine['2026-11-23'].gars[0], { nom: 'Paul M.', heures: 49, jours: 7, dispo: 5, reste: -2 });
  egal(trop.parSemaine['2026-11-23'].total, { heures: 49, jours: 7, dispo: 10, reste: 3, sansHeures: 0 });
});
test('une série répartie sur deux gars et deux semaines : chacun reçoit sa part des heures', () => {
  const r = R();
  const c = r.pvCharge_([
    { lundi: '2026-11-16', atelier: [{ nom: 'Paul M.', jours: ['', '', '', 'B0012', 'B0012'] }] },
    { lundi: '2026-11-23', atelier: [{ nom: 'Paul M.', jours: ['B0012', '', '', '', ''] }, { nom: 'Thomas R.', jours: ['B0012', '', '', '', ''] }] }], { 'B0012': 40 }, REG, 8);
  egal(c.poids, { 'B0012': 4 });
  egal(c.parSemaine['2026-11-16'].gars[0], { nom: 'Paul M.', heures: 20, jours: 2.5, dispo: 5, reste: 2.5 });
  egal(c.parSemaine['2026-11-23'].gars.map(g => [g.heures, g.reste]), [[10, 3.8], [10, 3.8]]);
});
test('case partagée, absences, série sans heures prévues, autre chose qu’une série', () => {
  const r = R();
  const c = r.pvCharge_([{ lundi: '2026-11-23', atelier: [
    { nom: 'Paul M.', jours: ['B0012\nb203', '½ Congés\nB12', 'Congés', 'Huisseries\n901 LES TILLEULS', 'B0107'] },
    { nom: 'Thomas R.', jours: ['Férié', '', '', '', ''] }] }], { 'B0012': 14, 'B0203': 7, 'B0107': null }, REG, 7);
  // B0012 : une demi-case lundi + une demi-journée mardi = 1 jour placé → 7 h + 7 h ; B0203 : une demi-case → ses 7 h
  egal(c.poids, { 'B0012': 1, 'B0203': 0.5, 'B0107': 1 });
  // Paul : 14 (B0012) + 7 (B0203) + 7 (autre chose, jeudi) + 7 (B0107 sans heures : une journée) = 35 h ; disponible 5 − 1,5 d'absence
  egal(c.parSemaine['2026-11-23'].gars[0], { nom: 'Paul M.', heures: 35, jours: 5, dispo: 3.5, reste: -1.5 });
  egal(c.parSemaine['2026-11-23'].gars[1], { nom: 'Thomas R.', heures: 0, jours: 0, dispo: 4, reste: 4 });
  egal(c.parSemaine['2026-11-23'].total, { heures: 35, jours: 5, dispo: 7.5, reste: 2.5, sansHeures: 1 });
});
test('ce qui reste à placer pour une semaine : les « à planifier » souhaitées pour cette semaine ou avant ; les séries sans heures sont dénombrées', () => {
  const r = R();
  const series = [{ numero: 'B0012', etat: 'à planifier', semaine: '2026-S47', heures: 20 }, { numero: 'B0103', etat: 'À planifier', semaine: '2026-S46', heures: null },
    { numero: 'B0201', etat: 'planifiée', semaine: '2026-S46', heures: 50 }, { numero: 'B0202', etat: 'à planifier', semaine: '2026-S49', heures: 9 }, { numero: '', etat: 'à planifier', semaine: '2026-S46', heures: 3 }];
  egal(r.pvAPlanifier_(series, '2026-S48'), { nb: 2, heures: 20, sans: 1, partielles: [] });
  egal(r.pvAPlanifier_(series, '2026-S49'), { nb: 3, heures: 29, sans: 1, partielles: [] });
  egal(r.pvAPlanifier_(series, '2026-S45'), { nb: 0, heures: 0, sans: 0, partielles: [] });
  // (Franck, 09/12) une série placée EN PARTIE reste « à planifier » pour son reste ; placée en entier, ou faite : plus rien
  const partielle = [{ numero: 'B0300', etat: 'planifiée', semaine: '2026-S47', heures: 21, places: 1, reste: 2 }, { numero: 'B0301', etat: 'en cours', semaine: '2026-S47', heures: 14, places: 2, reste: 0 },
    { numero: 'B0302', etat: 'faite', semaine: '2026-S47', heures: 7, places: 0, reste: 1 }, { numero: 'B0303', etat: 'En cours', semaine: '2026-S49', heures: 7, places: 0.5, reste: 0.5 }];
  egal(r.pvAPlanifier_(partielle, '2026-S48', 7), { nb: 1, heures: 14, sans: 0, partielles: [{ numero: 'B0300', reste: 2 }] });
});

console.log('\nLot 17 — dans le Sheet : l’installation');
test('l’installation ajoute les six colonnes à SÉRIES, les deux réglages et la table des temps par épaisseur (sans heures) ; relancée, elle ne remplace rien', () => {
  const p = installe();
  egal(p.series.lignes[0].slice(18), p.ctx.lire('SR_P_TITRES'));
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
test('les formules « À planifier » : la seconde (heures, jours) trie comme la première, et les zones sont décalées de deux colonnes', () => {
  const p = installe();
  const f = p.ctx.srFormules_('2026-S48');
  const COND = '((\'SÉRIES\'!E2:E="à planifier")+((\'SÉRIES\'!E2:E="planifiée")+(\'SÉRIES\'!E2:E="en cours"))*((\'SÉRIES\'!W2:W-\'SÉRIES\'!X2:X)*100>1))>0;\'SÉRIES\'!D2:D<="2026-S48"';
  egal(f.aPlanifierHeures, '=IFNA(SORT(FILTER(\'SÉRIES\'!V2:V;' + COND + ');FILTER(\'SÉRIES\'!D2:D;' + COND + ');TRUE;FILTER(\'SÉRIES\'!A2:A;' + COND + ');TRUE);"")');
  egal(f.aPlanifierReste, '=IFNA(SORT(FILTER(\'SÉRIES\'!Y2:Y;' + COND + ');FILTER(\'SÉRIES\'!D2:D;' + COND + ');TRUE;FILTER(\'SÉRIES\'!A2:A;' + COND + ');TRUE);"")', 'le reste à placer, face à sa série');
  const s = p.sem('2026-S48');
  egal([s.formules['3:10'], s.formules['3:14'], s.formules['3:15'], s.formules['3:17']], [f.aPlanifier, f.aPlanifierHeures, f.aPlanifierReste, f.semaine]);
  egal(s.lignes[1].slice(9, 15), ['N°', 'Chantier', 'Type', 'Souhaitée', 'Heures', 'Reste (j)']);
  egal(s.lignes[1].slice(16, 22), ['N°', 'Chantier', 'Type', 'Souhaitée', 'État', 'Prévu']);
  // la seconde formule effacée est reposée par « Vérifier l'atelier »
  p.ss.getSheetByName('2026-S48').getRange(3, 14).setValue('oups');
  egal(p.ctx.plgVerifierAtelier_(p.ss).posees, 1);
  egal(p.sem('2026-S48').lignes[2][13], f.aPlanifierHeures);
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
test('la série placée dans le planning : « Jours placés » dans SÉRIES, et la charge à droite de la semaine (gars, total, à planifier)', () => {
  const p = installe();
  p.regler(6, 19, 2);
  p.ecrireSerie('B0012', 20, '10x75');
  p.taper('2026-S48', 'Paul M.', 0, 'B0012');
  p.taper('2026-S48', 'Paul M.', 1, 'B0012');
  egal(p.serie('B0012')[4], 'planifiée');
  egal(p.prevision('B0012').slice(3), [20, 3, 2]);
  const z = p.zone('2026-S48');
  assert.ok(/^CHARGE DE L’ATELIER — prévision \(journée de 7 h\)/.test(z[0][0]), z[0][0]);
  egal(z.slice(1, 5), [['Gars', 'Prévu (h)', 'Prévu (j)', 'Disponible (j)', 'Reste (j)'], ['Paul M.', 20, 2.9, 5, 2.1], ['Thomas R.', 0, 0, 5, 5], ['Atelier (total)', 20, 2.9, 10, 7.1]]);
  egal(z.slice(5), [['À planifier (souhaitées pour cette semaine ou avant) : 2 série(s)', 7, 1, '', ''], ['… dont 1 sans heures prévues (pas comptées)', '', '', '', ''], ['… dont 1 placée(s) en partie : B0012 reste 1 j', '', '', '', '']]);
  // la semaine en cours : personne n'y est placé ; la même série reste à planifier
  egal(p.zone('2026-S47').slice(2, 5), [['Paul M.', 0, 0, 5, 5], ['Thomas R.', 0, 0, 5, 5], ['Atelier (total)', 0, 0, 10, 10]]);
  assert.ok(p.g.onglet('PLANNING', '2026-S48').maxColonnes >= 30, 'les colonnes manquantes sont ajoutées à droite');
  // les 8 colonnes du planning n'ont pas bougé
  egal(p.ctx.plgLireSemaine_(p.ss.getSheetByName('2026-S48')).atelier[0].jours.slice(0, 2).map(x => x.split(' ')[0]), ['B0012', 'B0012']);
});
test('rien ne change : rien n’est réécrit ; une absence tapée met la charge à jour', () => {
  const p = installe();
  p.regler(6, 19, 2);
  p.ecrireSerie('B0012', 20, '10x75');
  p.taper('2026-S48', 'Paul M.', 0, 'B0012');
  const r = p.ctx.srgCalculer_(p.ss, '2026-11-19');
  egal([r.prevision.ecrites, r.prevision.zones], [0, 0]);
  p.taper('2026-S48', 'Paul M.', 4, 'Congés');
  p.taper('2026-S48', 'Thomas R.', 4, '1/2 Congés');
  egal(p.zone('2026-S48').slice(2, 5), [['Paul M.', 20, 2.9, 4, 1.1], ['Thomas R.', 0, 0, 4.5, 4.5], ['Atelier (total)', 20, 2.9, 8.5, 5.6]]);
  // un gars retiré de la semaine : la zone raccourcit, les lignes en trop sont effacées
  p.ss.setActiveSheet(p.ss.getSheetByName('2026-S48'));
  const s = p.ctx.plgLireSemaine_(p.ss.getSheetByName('2026-S48'));
  p.ctx.plgEcrireSemaine_(p.ss, p.ss.getSheetByName('2026-S48'), p.ctx.plRetirerGars_(s, 'Thomas R.').semaine, p.ctx.plgListes_(p.ss));
  p.ctx.srgCalculer_(p.ss, '2026-11-19');
  egal(p.zone('2026-S48').slice(2).map(l => l[0]), ['Paul M.', 'Atelier (total)', 'À planifier (souhaitées pour cette semaine ou avant) : 2 série(s)', '… dont 1 sans heures prévues (pas comptées)', '… dont 1 placée(s) en partie : B0012 reste 2 j']);
});
test('une série commencée depuis longtemps : ses semaines plus anciennes comptent dans la répartition (relues seulement pour elle)', () => {
  const p = installe([
    ['B0012', 'LES TILLEULS', 'Huisseries', '2026-S44', 'en cours', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-0001-aaaa', '|2026-S44|', 40, '', '', '', '', ''],
  ], [['2026-S44', '2026-10-26', [{ nom: 'Paul M.', jours: ['B0012 Huiss. 901', 'B0012 Huiss. 901', 'B0012 Huiss. 901', '', ''] }]], ['2026-S47', '2026-11-16'], ['2026-S48', '2026-11-23']]);
  p.taper('2026-S48', 'Paul M.', 0, 'B0012');
  // 40 h sur 4 cases (3 en S44, 1 en S48) : 10 h en S48, pas 40
  egal(p.zone('2026-S48')[2], ['Paul M.', 10, 1.4, 5, 3.6]);
  egal(p.prevision('B0012').slice(3), [40, 6, 4]);
  egal(p.zone('2026-S44'), [], 'une semaine ancienne n’est pas réécrite');
});
test('une série faite garde ses heures ; une série sans heures placée compte une journée par case, et c’est dit', () => {
  const p = installe([
    ['B0012', 'LES TILLEULS', 'Huisseries', '2026-S47', 'faite', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-0001-aaaa', '', '', '', '', 14, 2, 2],
    ['B0103', 'LES LILAS', 'Étagères', '2026-S46', 'à planifier', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-0002-aaaa', '', '', '', '', '', '', ''],
  ]);
  p.taper('2026-S48', 'Paul M.', 0, 'B0103');
  p.taper('2026-S48', 'Paul M.', 1, 'B0103');
  egal(p.serie('B0012').slice(21, 24), [14, 2, 2], 'les cases d’une série faite ne sont plus touchées');
  egal(p.zone('2026-S48')[2], ['Paul M.', 14, 2, 5, 3]);
  assert.ok(/^2 jour\(s\) placé\(s\) pour des séries sans heures prévues/.test(p.zone('2026-S48').pop()[0]), j(p.zone('2026-S48').pop()));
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

console.log('\n' + reussis + ' test(s) réussi(s)' + (process.exitCode ? ' — DES TESTS ONT ÉCHOUÉ' : ''));

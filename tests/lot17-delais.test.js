// Tests du lot 17 — LES DÉLAIS HABITUELS DES FOURNISSEURS (planning/Fournisseurs.gs, Commandes.gs) :
//   node tests/lot17-delais.test.js
// Les règles seulement (aucun service de Google). Tous les noms et tous les délais sont inventés.
'use strict';
const assert = require('assert');
const { creerFaux, charger } = require('./faux-google-planning');

const j = x => JSON.stringify(x);
const egal = (a, b, m) => assert.strictEqual(j(a), j(b), m);
let reussis = 0;
function test(nom, fn) {
  try { fn(); reussis++; console.log('  ✓ ' + nom); }
  catch (e) { console.log('  ✗ ' + nom + '\n    ' + String(e.stack || e.message).split('\n').slice(0, 8).join('\n    ')); process.exitCode = 1; }
}
const R = (() => { const g = creerFaux({ classeurs: { P: { onglets: {} } }, actif: 'P' }); return charger(g, ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs']); })();
const FAMILLES = R.lire('CD_FAMILLES_DEFAUT'), A = R.lire('CD_ALERTES');
const FOURNISSEURS = () => R.frIndex_([
  ['FOURNISSEUR A', 'Portes, Vitrage', '', '', '', '', 'Portes 6, Vitrage 3', false, ''],
  ['FOURNISSEUR B', 'Quincaillerie', '', '', '', '', '2', false, ''],
  ['FOURNISSEUR C', 'Portes', '', '', '', '', '', false, ''],
], FAMILLES);
// Une ligne de COMMANDES (23 colonnes) : commandée le, fournisseur, famille, livraison, besoin, et le reste
const C = R.lire('CD_C');
function ligne(o) {
  const l = Array.from({ length: C.nb }, () => '');
  Object.keys(o).forEach(k => { l[C[k] - 1] = o[k]; });
  return l;
}
// Le calcul d'une seule ligne : ce qui serait écrit dans « Livraison », « État », « Alerte »
function calcul(o, aujourdhui) {
  const r = R.cdCalculer_([ligne(o)], [], {}, aujourdhui || '2026-11-19', { familles: FAMILLES, fournisseurs: FOURNISSEURS() });
  const ecrit = col => { const e = r.ecritures.filter(x => x.col === col).pop(); return e ? e.valeur : '(pas écrit)'; };
  return { livraison: ecrit(C.livraison), etat: ecrit(C.etat), alerte: ecrit(C.alerte), r: r };
}

console.log('Lot 17 — le délai habituel d’un fournisseur');
test('un nombre de semaines (« 6 », « 6,5 », 4), ou un délai par famille (« Portes 6, Vitrage 3 »)', () => {
  egal(R.frDelais_('6'), { defaut: 6, parFamille: {}, probleme: '' });
  egal(R.frDelais_('6,5').defaut, 6.5);
  egal(R.frDelais_(4).defaut, 4);
  egal(R.frDelais_(''), { defaut: null, parFamille: {}, probleme: '' });
  egal(R.frDelais_('Portes 6, Vitrage 3'), { defaut: null, parFamille: { portes: 6, vitrage: 3 }, probleme: '' });
  egal(R.frDelais_('Panneaux et chants : 4 ; Bois massif = 2').parFamille, { 'panneaux et chants': 4, 'bois massif': 2 });
});
test('ce qui est ambigu ou illisible n’est pas retenu, et c’est dit (« Portes 6,5 », « vite », 0, 99)', () => {
  egal(['Portes 6,5', 'vite', '0', '99', 'Portes 6, Portes 4'].map(t => { const d = R.frDelais_(t); return [d.defaut, Object.keys(d.parFamille).length, !!d.probleme]; }),
    [[null, 0, true], [null, 0, true], [null, 0, true], [null, 0, true], [null, 0, true]]);
  const x = R.frIndex_([['FOURNISSEUR A', 'Portes', '', '', '', '', 'Portes 6,5', false, ''], ['FOURNISSEUR B', 'Portes', '', '', '', '', 'Peinture 3', false, '']], FAMILLES);
  assert.ok(x.problemes.some(p => /ligne 2 : le délai habituel « 5 » n’est pas lisible/.test(p)), j(x.problemes));
  assert.ok(x.problemes.some(p => /ligne 3 : délai habituel : la famille « peinture » n’est pas dans la liste/.test(p)), j(x.problemes));
});
test('le délai pour une famille : celui de la famille, sinon le délai général, sinon rien', () => {
  const f = FOURNISSEURS().parNom;
  egal([R.frDelaiPour_(f['fournisseur a'], 'Portes'), R.frDelaiPour_(f['fournisseur a'], 'vitrage'), R.frDelaiPour_(f['fournisseur a'], 'Quincaillerie')], [6, 3, null]);
  egal([R.frDelaiPour_(f['fournisseur b'], 'Quincaillerie'), R.frDelaiPour_(f['fournisseur b'], ''), R.frDelaiPour_(f['fournisseur c'], 'Portes'), R.frDelaiPour_(null, 'Portes')], [2, 2, null, null]);
});

console.log('\nLot 17 — la semaine de livraison estimée (« ? »)');
test('une semaine suivie de « ? » est une estimation ; sans « ? », rien ne change', () => {
  egal(R.cdSemaine_('2026-S51 ?', '2026-11-02'), { code: '2026-S51', estimee: true });
  egal(R.cdSemaine_('S2?', '2026-12-07'), { code: '2027-S02', estimee: true });
  egal(R.cdSemaine_('≈ 51 ?', '2026-11-02'), { code: '2026-S51', estimee: true });
  egal(R.cdSemaine_('2026-S51', '2026-11-02'), { code: '2026-S51' });
  egal([R.cdSemaine_('?', '2026-11-02'), R.cdSemaine_('bientôt ?', '2026-11-02')], [{ erreur: true }, { erreur: true }]);
});
test('une commande partie, sans semaine : la semaine prévue est proposée avec « ? » (commande + délai de la famille) ; elle ne vaut pas un ARC', () => {
  const x = calcul({ commandeeLe: '02/11/2026', fournisseur: 'fournisseur a', famille: 'Portes' }, '2026-11-04');
  egal([x.livraison, x.etat, x.alerte], ['2026-S51 ?', 'commandée', '(pas écrit)']);
  egal(calcul({ commandeeLe: '02/11/2026', fournisseur: 'FOURNISSEUR A', famille: 'Vitrage' }, '2026-11-04').livraison, '2026-S48 ?');
  egal(calcul({ commandeeLe: '05/11/2026', fournisseur: 'FOURNISSEUR B', famille: 'Quincaillerie' }, '2026-11-06').livraison, '2026-S47 ?');
});
test('rien n’est proposé sans délai connu, sans date de commande, ou pour une commande reçue ou annulée', () => {
  egal(calcul({ commandeeLe: '02/11/2026', fournisseur: 'FOURNISSEUR C', famille: 'Portes' }).livraison, '(pas écrit)');
  egal(calcul({ commandeeLe: '02/11/2026', fournisseur: 'FOURNISSEUR A', famille: 'Quincaillerie' }).livraison, '(pas écrit)');
  egal(calcul({ fournisseur: 'FOURNISSEUR A', famille: 'Portes', resume: 'bon prêt' }).livraison, '(pas écrit)');
  egal(calcul({ commandeeLe: '02/11/2026', fournisseur: 'FOURNISSEUR A', famille: 'Portes', recu: true }).livraison, '(pas écrit)');
  egal(calcul({ commandeeLe: '02/11/2026', fournisseur: 'FOURNISSEUR A', famille: 'Portes', annulee: true }).livraison, '(pas écrit)');
  egal(calcul({ commandeeLe: '02/11/2026', fournisseur: 'Inconnu', famille: 'Portes' }).livraison, '(pas écrit)');
});
test('modifiable : une case remplie n’est jamais remplacée (la semaine de l’ARC, ou une estimation tapée par Franck)', () => {
  const arc = calcul({ commandeeLe: '02/11/2026', fournisseur: 'FOURNISSEUR A', famille: 'Portes', livraison: '2026-S52' }, '2026-11-04');
  egal([arc.livraison, arc.etat], ['(pas écrit)', 'ARC reçu']);
  const main = calcul({ commandeeLe: '02/11/2026', fournisseur: 'FOURNISSEUR A', famille: 'Portes', livraison: '50 ?' }, '2026-11-04');
  egal([main.livraison, main.etat], ['2026-S50 ?', 'commandée'], 'remise au propre, jamais remplacée par le délai habituel');
  egal(calcul({ commandeeLe: '02/11/2026', fournisseur: 'FOURNISSEUR A', famille: 'Portes', livraison: '2026-S50 ?' }, '2026-11-04').livraison, '(pas écrit)');
});

console.log('\nLot 17 — ce qui se voit');
test('sans ARC, la semaine estimée passée : « délai habituel dépassé », avant « ARC manquant »', () => {
  const o = { commandeeLe: '02/11/2026', fournisseur: 'FOURNISSEUR A', famille: 'Portes', livraison: '2026-S51 ?' };
  egal(calcul(o, '2026-11-20').alerte, A.arcManquant, 'tant que la semaine estimée n’est pas passée : l’ARC manque');
  egal(calcul(o, '2026-12-18').alerte, A.arcManquant, 'le vendredi de la semaine estimée : pas encore');
  egal(calcul(o, '2026-12-21').alerte, A.habituelDepasse);
  egal(calcul(Object.assign({}, o, { recu: true }), '2026-12-21').alerte, '(pas écrit)', 'reçue : plus d’alerte');
});
test('la semaine de l’ARC fait foi : « en retard » quand elle est passée ; « plus long que d’habitude » au-delà d’une semaine de plus', () => {
  const o = l => ({ commandeeLe: '02/11/2026', arcLe: '04/11/2026', fournisseur: 'FOURNISSEUR A', famille: 'Portes', livraison: l });
  egal(calcul(o('2026-S51'), '2026-11-19').alerte, '(pas écrit)', 'comme d’habitude');
  egal(calcul(o('2026-S52'), '2026-11-19').alerte, '(pas écrit)', 'une semaine de plus : toléré');
  egal(calcul(o('2026-S53'), '2026-11-19').alerte, A.plusLong);
  egal(calcul(o('2026-S46'), '2026-11-19').alerte, A.retard);
  egal(calcul({ commandeeLe: '02/11/2026', arcLe: '04/11/2026', fournisseur: 'FOURNISSEUR C', famille: 'Portes', livraison: '2027-S10' }, '2026-11-19').alerte, '(pas écrit)', 'pas de délai connu : rien à comparer');
});
test('une estimation après le besoin se voit ; le rappel dans SÉRIES garde son « ⚠ » tant que le fournisseur n’a pas confirmé', () => {
  const series = [['B0012', 'LES TILLEULS', 'Huisseries', '2026-S50', 'planifiée', '', '', '', '', '', '', '', '', '', '', '', 'ref', '|2026-S50|']];
  const r = R.cdCalculer_([ligne({ commandeeLe: '17/11/2026', fournisseur: 'FOURNISSEUR A', famille: 'Portes', series: 'B0012' })], series, { huisseries: { portes: true, vitrage: false } }, '2026-11-18',
    { familles: FAMILLES, fournisseurs: FOURNISSEURS(), suivi: true });
  const ecrit = col => { const e = r.ecritures.filter(x => x.col === col).pop(); return e ? e.valeur : ''; };
  egal([ecrit(C.livraison), ecrit(C.besoin), ecrit(C.alerte)], ['2026-S53 ?', '2026-S50', A.estimeeApres]);
  egal(r.affichages.filter(a => a.col === R.lire('SR_X').suiviPortes).map(a => a.valeur), ['⚠ commandée ≈ S53 ?']);
  // une estimation AVANT le besoin ne retire pas le ⚠ : seule la semaine d'un ARC le fait
  const tot = R.cdAffichage_([{ etat: 'ARC reçu', alerte: '', code: '2026-S48', estimee: true }], '2026-S50', false);
  egal(tot, '⚠ ARC reçu');
  egal(R.cdAffichage_([{ etat: 'ARC reçu', alerte: '', code: '2026-S48', estimee: false }], '2026-S50', false), '▸ ARC reçu S48');
});
test('les trois alertes nouvelles sont des mots fixes, comptés dans le bilan', () => {
  egal([A.habituelDepasse, A.estimeeApres, A.plusLong], ['délai habituel dépassé', 'estimée après le besoin', 'plus long que d’habitude']);
  const x = calcul({ commandeeLe: '02/11/2026', fournisseur: 'FOURNISSEUR A', famille: 'Portes', livraison: '2026-S51 ?' }, '2026-12-21');
  egal(x.r.bilan.alertes[A.habituelDepasse].length, 1);
});

console.log('\n' + reussis + ' test(s) réussi(s)' + (process.exitCode ? ' — DES TESTS ONT ÉCHOUÉ' : ''));

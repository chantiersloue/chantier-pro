// Tests du planning 1.9 — COMPARER PRÉVU / RÉALISÉ (planning/Comparer.gs) :
//   node tests/lot21-comparer.test.js
// Les règles (sans Google), puis le menu et la case « Appliquer » dans un faux Google. Tous les noms et tous les temps sont inventés.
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
const FICHIERS = ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'Onglets.gs', 'Affiche.gs', 'Comparer.gs', 'Planning.gs'];
const LISTES = () => [
  ['N°', 'Chantier', 'Nom court (affiche)', 'Liste de saisie', '', 'Véhicule', 'Couleur', '', 'Autres cas', '', 'Tâches', '', 'Liste des chantiers', 'jamais mise à jour'],
  ['901', 'LES TILLEULS', 'Tilleuls', '', '', 'Plateau 1', '#FFE0B2', '', 'Absent', '', 'Huisseries', '', 'Mettre à jour maintenant', false],
];
const SALARIES = () => [['Nom', 'Équipe', 'Véhicule habituel', 'Compte de l’appli'], ['Kévin L.', 'Pose', 'Plateau 1', 'poseur01']];
// Une ligne de SÉRIES (30 colonnes). o = { numero, etat, faiteLe, temps, quantites, operateur, type }
function serie(o) {
  const l = []; for (let i = 0; i < 30; i++) l.push('');
  l[0] = o.numero; l[1] = 'LES TILLEULS'; l[2] = o.type || 'Huisseries'; l[3] = '2026-S40'; l[4] = o.etat === undefined ? 'faite' : o.etat;
  l[6] = o.operateur || ''; l[7] = o.temps === undefined ? '' : o.temps; l[14] = o.faiteLe === undefined ? '10/10/2026' : o.faiteLe; l[16] = 'ref-' + o.numero; l[19] = o.quantites === undefined ? '' : o.quantites;
  return l;
}
const regles = charger(creerFaux({ classeurs: { PLANNING: { nom: 'Planning Loué', onglets: { 'LISTES': LISTES() } } }, actif: 'PLANNING' }), FICHIERS);
const forfaits = heures => regles.pvForfaits_([['75', heures[0]], ['98', heures[1]], ['128', heures[2]], ['et plus', heures[3]], ['vitrage', heures[4]], ['oculus', heures[5]]]);
const PERIODE = { debut: '2026-05-19', fin: '2026-11-19' };
const ligneDe = (r, cle) => r.lignes.filter(x => x.cle === cle)[0];
const raisons = r => r.ecartees.map(x => x.raison.split(' ').slice(0, 4).join(' ') + ' : ' + x.numeros.join(','));

console.log('Les règles (aucun service de Google)');
test('la période : vide = les 6 derniers mois ; une date = depuis ce jour ; deux dates = une période fermée ; le reste est refusé', () => {
  egal(regles.pcPeriode_('', '2026-11-19'), { debut: '2026-05-19', fin: '2026-11-19', erreur: '' });
  egal(regles.pcPeriode_('  ', '2026-08-31'), { debut: '2026-02-28', fin: '2026-08-31', erreur: '' }, '31/08 moins 6 mois : le dernier jour de février');
  egal(regles.pcPeriode_('', '2026-03-15'), { debut: '2025-09-15', fin: '2026-03-15', erreur: '' }, 'à cheval sur deux années');
  egal(regles.pcPeriode_('01/06/2026', '2026-11-19'), { debut: '2026-06-01', fin: '2026-11-19', erreur: '' });
  egal(regles.pcPeriode_('du 1/6/2026 au 30/09/2026', '2026-11-19'), { debut: '2026-06-01', fin: '2026-09-30', erreur: '' });
  egal(regles.pcPeriode_('01/06/2026 - 30/09/2026', '2026-11-19'), { debut: '2026-06-01', fin: '2026-09-30', erreur: '' });
  assert.ok(/n’est pas une date/.test(regles.pcPeriode_('juin', '2026-11-19').erreur));
  assert.ok(/n’est pas une date/.test(regles.pcPeriode_('31/02/2026', '2026-11-19').erreur), 'un jour qui n’existe pas');
  assert.ok(/n’est pas une date/.test(regles.pcPeriode_('01/06/2026 bientôt', '2026-11-19').erreur), 'un mot en trop');
  assert.ok(/après la date de fin/.test(regles.pcPeriode_('01/10/2026 - 01/06/2026', '2026-11-19').erreur));
});
test('une tranche est mesurée sur ses séries d’huisseries seules : heures réalisées ÷ huisseries, sans temps fixe', () => {
  const r = regles.pcComparer_([serie({ numero: 'B0001', temps: 12, quantites: '10x75' }), serie({ numero: 'B0002', temps: '21', quantites: '12x72 + 8x75' }),
    serie({ numero: 'B0003', temps: '30,5 h', quantites: '20x98' })], forfaits(['1', '1,2', '', '', '', '']), PERIODE);
  const t75 = ligneDe(r, 't75'), t98 = ligneDe(r, 't98');
  egal([t75.reelle, t75.series, t75.unites, t75.actuelle, t75.ecart], [1.1, 2, 30, 1, 10], '33 h pour 30 huisseries (72 et 75 mm sont dans la même tranche)');
  egal([t98.reelle, t98.series, t98.unites, t98.ecart], [1.53, 1, 20, 28], '30,5 h pour 20 huisseries, au centième');
  egal([t75.min, t75.max], [1.05, 1.2], 'le mini et le maxi par série, SANS numéro de série');
  assert.ok(t75.avertissements.some(x => /échantillon trop petit \(2 série\(s\), 30 huisserie\(s\)\)/.test(x)), 'moins de 5 séries');
  egal([t75.applicable, ligneDe(r, 't128').applicable, ligneDe(r, 't128').pourquoiPas], [true, false, 'aucune série à compter sur la période'], 'l’avertissement n’empêche pas la case');
  egal([r.prises, r.totalRealise, r.totalActuel, r.horsPeriode], [3, 63.5, 54, 0], 'avec les valeurs actuelles : 30 × 1 + 20 × 1,2');
});
test('le résultat ne dépend PAS des valeurs actuelles des réglages (il se recalcule à la main, il est le même après application)', () => {
  const lignes = [serie({ numero: 'B0001', temps: 12, quantites: '10x75' }), serie({ numero: 'B0002', temps: 9, quantites: '10x75' })];
  const a = regles.pcComparer_(lignes, forfaits(['1', '', '', '', '', '']), PERIODE), b = regles.pcComparer_(lignes, forfaits(['9', '3', '', '', '2', '']), PERIODE);
  const c = regles.pcComparer_(lignes, forfaits(['', '', '', '', '', '']), PERIODE);
  egal([ligneDe(a, 't75').reelle, ligneDe(b, 't75').reelle, ligneDe(c, 't75').reelle], [1.05, 1.05, 1.05]);
  egal([ligneDe(c, 't75').actuelle, ligneDe(c, 't75').ecart, ligneDe(c, 't75').applicable, c.totalActuel], [null, null, true, null], 'tableau sans heures (l’état de départ) : pas d’écart, la case est là');
  egal([ligneDe(regles.pcComparer_(lignes, forfaits(['1,05', '', '', '', '', '']), PERIODE), 't75').applicable,
    ligneDe(regles.pcComparer_(lignes, forfaits(['1,05', '', '', '', '', '']), PERIODE), 't75').pourquoiPas], [false, 'c’est déjà la valeur actuelle']);
});
test('les séries mélangées, sans épaisseur, sans temps… sont écartées et listées avec leur numéro ; les autres ne sont pas concernées', () => {
  const r = regles.pcComparer_([
    serie({ numero: 'B0001', temps: 12, quantites: '10x75' }),
    serie({ numero: 'B0002', temps: 30, quantites: '8x75 + 4x98' }),                       // plusieurs tranches
    serie({ numero: 'B0003', temps: 6, quantites: '' }),                                    // Divers, Plinthes : pas de quantité
    serie({ numero: 'B0004', temps: '', quantites: '10x75' }),                              // pas de temps
    serie({ numero: 'B0005', temps: '12h30', quantites: '10x75' }),                         // temps illisible
    serie({ numero: 'B0006', temps: 5, quantites: '3x? + 2x75' }),                          // épaisseur manquante
    serie({ numero: 'B0007', temps: 5, quantites: 'des portes' }),                          // quantité illisible
    serie({ numero: 'B0008', temps: 5, quantites: '10x75', faiteLe: '' }),                  // « faite » sans date
    serie({ numero: 'B0009', temps: 5, quantites: '10x75', faiteLe: '8/12' }),              // date illisible
    serie({ numero: 'B0010', temps: 5, quantites: '10x75', faiteLe: '01/02/2026' }),        // hors période
    serie({ numero: 'B0011', temps: 5, quantites: '10x75', etat: 'annulée' }),              // annulée : pas concernée
    serie({ numero: 'B0012', temps: '', quantites: '10x75', etat: 'en cours', faiteLe: '' }),   // ouverte : pas concernée
    serie({ numero: 'B0001', temps: 99, quantites: '10x75' }),                              // numéro en double
    serie({ numero: 'B0013', temps: 5, quantites: '4x75 + 2v + 1o' }),                      // vitrages et oculus
    serie({ numero: 'B0014', temps: 5, quantites: '2 ch' }),                                // ancien « châssis »
    serie({ numero: 'B0015', temps: 5, quantites: '4x75 + ?v' }),                           // nombre de vitrages manquant
    serie({ numero: 'B0016', temps: 0, quantites: '10x75' }),                               // zéro heure
    serie({ numero: 'B0017', temps: 7, quantites: '5x75', faiteLe: new Date(2026, 9, 12) }),   // une vraie date de Sheets : comptée
  ], forfaits(['1', '1', '1', '1', '1', '1']), PERIODE);
  egal([ligneDe(r, 't75').series, ligneDe(r, 't75').unites, ligneDe(r, 't75').reelle, r.prises, r.horsPeriode], [2, 15, 1.27, 2, 1]);
  egal(raisons(r), ['série mélangée : plusieurs : B0002', 'pas de quantité (série : B0003', 'pas de temps réalisé : B0004', 'temps réalisé illisible (attendu : B0005,B0016',
    'épaisseur manquante (« 3x? : B0006', 'quantité illisible (attendu : : B0007', 'état « faite » : B0008', 'date « Faite le : B0009',
    'numéro écrit deux fois : B0001', 'série mélangée : des : B0013', 'châssis sans nombre de : B0014', 'nombre de vitrages manquant : B0015']);
});
test('une épaisseur au-delà de la dernière tranche, sans ligne « et plus » : écartée, jamais rangée dans une autre tranche', () => {
  const f = regles.pvForfaits_([['75', '1'], ['98', '1,2']]);
  const r = regles.pcComparer_([serie({ numero: 'B0001', temps: 12, quantites: '10x140' })], f, PERIODE);
  egal([r.lignes.map(x => x.cle), r.prises, raisons(r)], [['t75', 't98'], 0, ['épaisseur au-delà de la : B0001']]);
  const r2 = regles.pcComparer_([serie({ numero: 'B0001', temps: 12, quantites: '10x140' })], forfaits(['1', '1', '1', '2', '', '']), PERIODE);
  egal([ligneDe(r2, 'plus').reelle, ligneDe(r2, 'plus').libelle], [1.2, 'et plus']);
});
test('vitrage : mesuré sur les séries de vitrages seuls ; « huisseries + vitrages » donne une estimation (le temps moins les huisseries à leur valeur RÉELLE)', () => {
  const seules = [1, 2, 3, 4, 5].map(i => serie({ numero: 'B010' + i, temps: 10, quantites: '10x75' }));      // 75 mm : 1 h réelle
  const r = regles.pcComparer_(seules.concat([serie({ numero: 'B0201', temps: 3, quantites: '6v' }), serie({ numero: 'B0202', temps: 12, quantites: '10x75 + 20v' })]),
    forfaits(['1', '', '', '', '0,5', '']), PERIODE);
  const v = ligneDe(r, 'vitrage');
  egal([v.reelle, v.series, v.unites, v.estimation, v.applicable], [0.19, 2, 26, true, false], '(3 + (12 − 10 × 1)) ÷ 26 vitrages');
  assert.ok(/estimation sur un échantillon trop petit/.test(v.pourquoiPas), 'une estimation sur peu de séries n’a pas de case');
  assert.ok(v.avertissements.some(x => /^estimation : /.test(x)) && v.avertissements.some(x => /échantillon trop petit/.test(x)));
  egal(v.min, 0.5, 'le mini et le maxi ne montrent que les mesures directes');
  // l'exemple du critique : la valeur actuelle du vitrage (0,5 h, fausse) ne change RIEN à la mesure des 75 mm
  egal([ligneDe(r, 't75').reelle, ligneDe(r, 't75').series], [1, 5], 'la série « 10x75 + 20v » n’entre pas dans la moyenne des huisseries');
  // avec assez de séries, l'estimation a sa case
  const beaucoup = seules.concat([1, 2, 3, 4, 5].map(i => serie({ numero: 'B030' + i, temps: 11, quantites: '10x75 + 8v' })));
  const v2 = ligneDe(regles.pcComparer_(beaucoup, forfaits(['1', '', '', '', '0,5', '']), PERIODE), 'vitrage');
  egal([v2.reelle, v2.series, v2.unites, v2.estimation, v2.applicable, v2.ecart], [0.13, 5, 40, true, true, -74]);
  // des vitrages seuls : une mesure directe, pas une estimation
  const v3 = ligneDe(regles.pcComparer_([serie({ numero: 'B0201', temps: 3, quantites: '6v' })], forfaits(['1', '', '', '', '0,5', '']), PERIODE), 'vitrage');
  egal([v3.reelle, v3.estimation, v3.applicable], [0.5, false, false], 'déjà la valeur actuelle');
});
test('une série « huisseries + vitrages » sans aucune série d’huisseries seules dans sa tranche est écartée ; un temps restant négatif ne donne rien', () => {
  const r = regles.pcComparer_([serie({ numero: 'B0001', temps: 12, quantites: '10x98 + 6v' }), serie({ numero: 'B0002', temps: 12, quantites: '10x75 + 4o' })], forfaits(['1', '1', '', '', '0,5', '0,3']), PERIODE);
  egal([r.prises, ligneDe(r, 'vitrage').series, raisons(r)], [0, 0, ['vitrages : aucune série : B0001', 'oculus : aucune série : B0002']]);
  const r2 = regles.pcComparer_([serie({ numero: 'B0001', temps: 30, quantites: '10x75' }), serie({ numero: 'B0002', temps: 12, quantites: '10x75 + 4o' })], forfaits(['1', '', '', '', '', '0,3']), PERIODE);
  egal([ligneDe(r2, 'oculus').reelle, ligneDe(r2, 'oculus').applicable, ligneDe(r2, 'oculus').pourquoiPas], [null, false, 'le temps restant est nul ou négatif : pas d’estimation possible'], '12 − 10 × 3 = −18');
  const r3 = regles.pcComparer_([serie({ numero: 'B0001', temps: 12, quantites: '10x75 + 4v' })], regles.pvForfaits_([['75', '1']]), PERIODE);
  egal(raisons(r3), ['pas de ligne « : B0001'], 'pas de ligne « vitrage » dans les réglages');
});
test('une faute de frappe dans un temps réalisé se voit : la série très loin de la moyenne est nommée ; au-delà de 50 h, jamais de case', () => {
  const r = regles.pcComparer_([1, 2, 3, 4].map(i => serie({ numero: 'B000' + i, temps: 12, quantites: '10x75' })).concat([serie({ numero: 'B0005', temps: 125, quantites: '10x75' })]),
    forfaits(['1,2', '', '', '', '', '']), PERIODE);
  const l = ligneDe(r, 't75');
  egal([l.reelle, l.max, l.applicable], [3.46, 12.5, true]);
  assert.ok(l.avertissements.some(x => /à vérifier \(faute de frappe \?\) : B0001 = 1,2 h, B0002 = 1,2 h, B0003 = 1,2 h, B0004 = 1,2 h…|à vérifier \(faute de frappe \?\) : .*B0005 = 12,5 h/.test(x)), j(l.avertissements));
  const r2 = regles.pcComparer_([serie({ numero: 'B0001', temps: 600, quantites: '10x75' })], forfaits(['1,2', '', '', '', '', '']), PERIODE);
  egal([ligneDe(r2, 't75').reelle, ligneDe(r2, 't75').applicable], [60, false]);
  assert.ok(/au-delà de 50 h/.test(ligneDe(r2, 't75').pourquoiPas));
});
test('relecture du 10/12 au soir — une valeur très loin du réglage actuel est dite en clair (une seule série, faute de frappe) ; une estimation appuyée sur une tranche peu mesurée n’a pas de case ; « oculus » sans « (s) »', () => {
  // « 125 » tapé pour « 12,5 » sur la seule série de la tranche : le détecteur « loin de la moyenne » demande deux séries, pas celui-ci
  const l = ligneDe(regles.pcComparer_([serie({ numero: 'B0001', temps: 125, quantites: '10x98' })], forfaits(['1', '1,2', '', '', '', '']), PERIODE), 't98');
  egal([l.reelle, l.applicable], [12.5, true]);
  assert.ok(l.avertissements.some(x => /très loin de la valeur actuelle/.test(x)), l.avertissements.join(' | '));
  // un écart ordinaire ne le dit pas
  const l2 = ligneDe(regles.pcComparer_([serie({ numero: 'B0001', temps: 15, quantites: '10x98' })], forfaits(['1', '1,2', '', '', '', '']), PERIODE), 't98');
  assert.ok(!l2.avertissements.some(x => /très loin/.test(x)));
  // six séries « huisseries + vitrages », mais la tranche des huisseries n'est mesurée que sur UNE série : pas de case pour le vitrage
  const r = regles.pcComparer_([serie({ numero: 'B0100', temps: 10, quantites: '10x75' })].concat([1, 2, 3, 4, 5, 6].map(i => serie({ numero: 'B030' + i, temps: 11, quantites: '10x75 + 8v' }))),
    forfaits(['1', '', '', '', '0,5', '']), PERIODE);
  const v = ligneDe(r, 'vitrage');
  egal([v.series, v.unites, v.estimation, v.applicable], [6, 48, true, false]);
  assert.ok(v.avertissements.some(x => /elle-même mesurée sur un échantillon trop petit/.test(x)), v.avertissements.join(' | '));
  // le texte affiché : « 4 oculus », jamais « oculus(s) »
  const o = ligneDe(regles.pcComparer_([serie({ numero: 'B0001', temps: 2, quantites: '4o' })], forfaits(['1', '', '', '', '', '0,3']), PERIODE), 'oculus');
  assert.ok(o.avertissements.some(x => /4 oculus\)/.test(x)) && !o.avertissements.some(x => /oculus\(s\)/.test(x)), o.avertissements.join(' | '));
  // la période : « du … à … » est comprise
  egal(regles.pcPeriode_('du 01/06/2026 à 30/09/2026', '2026-11-19'), { debut: '2026-06-01', fin: '2026-09-30', erreur: '' });
  egal(regles.pcPeriode_('depuis le 01/06/2026', '2026-11-19'), { debut: '2026-06-01', fin: '2026-11-19', erreur: '' });
});
test('JAMAIS par personne : la colonne « Opérateur » n’est pas lue (même résultat quel que soit son contenu, et le code n’y touche pas)', () => {
  const sans = [serie({ numero: 'B0001', temps: 12, quantites: '10x75' }), serie({ numero: 'B0002', temps: 9, quantites: '10x75' })];
  const avec = [serie({ numero: 'B0001', temps: 12, quantites: '10x75', operateur: 'Paul M.' }), serie({ numero: 'B0002', temps: 9, quantites: '10x75', operateur: 'Thomas R.' })];
  const f = forfaits(['1', '', '', '', '', '']);
  egal(regles.pcComparer_(sans, f, PERIODE), regles.pcComparer_(avec, f, PERIODE));
  const source = fs.readFileSync(path.join(__dirname, '..', 'planning', 'Comparer.gs'), 'utf8').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n');
  assert.ok(!/operateur|opérateur/i.test(source), 'aucune ligne de code ne nomme la colonne Opérateur');
  assert.ok(!/Paul|Thomas/.test(j(regles.pcTableau_(regles.pcComparer_(avec, f, PERIODE), PERIODE, '2026-11-19'))), 'aucun nom dans le résultat');
});
test('la ligne des réglages est retrouvée par son libellé, écrit comme Franck l’écrit (« 75 mm », « vitrages », « + ») ; le premier doublon sert', () => {
  const t = [['75 mm', '1'], ['', ''], ['98', ''], ['75', '9'], ['+', '2'], ['Vitrages', '0,5'], ['oculus', ''], ['n’importe quoi', '3']];
  egal(['t75', 't98', 'plus', 'vitrage', 'oculus', 't128', ''].map(c => regles.pcLigneReglage_(t, c)), [0, 2, 4, 5, 6, -1, -1]);
});
test('la case de contrôle d’une ligne : jour, clé, valeur réelle, valeur actuelle ; une case abîmée n’est pas lue', () => {
  egal(regles.pcCleLue_(regles.pcCle_('2026-11-19', 't75', 1.1, 1, '75,98+')), { fait: false, jour: '2026-11-19', cle: 't75', reelle: 1.1, actuelle: 1, bornes: '75,98+' });
  egal(regles.pcCleLue_(regles.pcCle_('2026-11-19', 'vitrage', 0.13, null, '75')), { fait: false, jour: '2026-11-19', cle: 'vitrage', reelle: 0.13, actuelle: null, bornes: '75' });
  egal([regles.pcCleLue_(''), regles.pcCleLue_('2026-11-19|t75'), regles.pcCleLue_('2026-11-19|t75|abc|1|75'), regles.pcCleLue_('2026-11-19|t75||1|75'), regles.pcCleLue_('2026-11-19|t75|1.1|1')], [null, null, null, null, null]);
});

// ── Dans un faux Google : « aujourd'hui » = jeudi 19/11/2026 ──
function installe(lignes, heures) {
  const g = creerFaux({ classeurs: { PLANNING: { nom: 'Planning Loué', onglets: { 'LISTES': LISTES(), 'SALARIÉS': SALARIES() } } }, actif: 'PLANNING' });
  const ctx = charger(g, FICHIERS), ss = g.classeurs.PLANNING.api;
  const sh = ss.insertSheet('2026-S47', 0);
  ctx.plgEcrireSemaine_(ss, sh, { lundi: '2026-11-16', publier: false, etat: '', pose: [], atelier: [{ nom: 'Paul M.', jours: ['', '', '', '', ''] }] }, ctx.plgListes_(ss));
  ctx.srgInstaller_(ss);
  const p = { g: g, ctx: ctx, ss: ss, series: g.onglet('PLANNING', 'SÉRIES'), reglages: () => g.onglet('PLANNING', 'RÉGLAGES ATELIER') };
  (heures || ['1', '1,2', '', '', '0,5', '']).forEach((h, i) => ss.getSheetByName('RÉGLAGES ATELIER').getRange(6 + i, 19).setValue(h));
  (lignes || []).forEach(l => p.series.lignes.push(l.slice()));
  p.table = () => p.reglages().lignes.slice(5, 11).map(l => [l[17], l[18]]);
  p.resultat = () => g.onglet('PLANNING', 'PRÉVU-RÉALISÉ');
  p.menu = texte => { g.ui.reponses = [{ bouton: 'OK', texte: texte || '' }]; g.ui.alertes.length = 0; return ctx.menuComparer(); };
  p.ligne = libelle => p.resultat().lignes.findIndex(l => l && l[0] === libelle) + 1;
  p.cocher = (libelles, valeur) => {
    const api = ss.getSheetByName('PRÉVU-RÉALISÉ'), ls = [].concat(libelles).map(p.ligne);
    ls.forEach(l => api.getRange(l, 9).setValue(valeur === undefined ? true : valeur));
    return ctx.onEdit({ range: api.getRange(Math.min.apply(null, ls), 9, Math.max.apply(null, ls) - Math.min.apply(null, ls) + 1, 1), source: ss });
  };
  p.cel = (libelle, col) => p.resultat().lignes[p.ligne(libelle) - 1][col - 1];
  return p;
}
const FAITES = () => [serie({ numero: 'B0001', temps: 12, quantites: '10x75' }), serie({ numero: 'B0002', temps: 21, quantites: '20x75' }),
  serie({ numero: 'B0003', temps: 30, quantites: '20x98' }), serie({ numero: 'B0004', temps: 30, quantites: '8x75 + 4x98' }),
  serie({ numero: 'B0005', temps: '', quantites: '10x75', etat: 'à planifier', faiteLe: '' })];

console.log('\nLe menu et la case « Appliquer » (faux Google)');
test('le menu est dans « Planning Loué » ; l’onglet du résultat est un onglet technique, connu aussi du programme de publication', () => {
  const p = installe(FAITES());
  p.ctx.onOpen();
  assert.ok(p.g.ui.menus[0].items.some(i => i[0] === 'Comparer prévu / réalisé…' && i[1] === 'menuComparer'));
  egal(p.ctx.ogFamille_('PRÉVU-RÉALISÉ'), 'technique');
  const publication = charger(creerFaux({ classeurs: { PLANNING: { nom: 'Planning Loué', onglets: { 'LISTES': LISTES() } } }, actif: 'PLANNING' }), ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Onglets.gs']);
  egal([publication.ogFamille_('PRÉVU-RÉALISÉ'), typeof publication.pcComparer_], ['technique', 'undefined'], 'le rangement de la nuit connaît l’onglet sans avoir le fichier Comparer.gs');
  const sources = fs.readFileSync(path.join(__dirname, '..', 'outils', 'construire-planning.js'), 'utf8');
  egal((sources.match(/'Comparer\.gs'/g) || []).length, 1, 'Comparer.gs est dans le programme du planning seulement');
});
test('le menu écrit le résultat dans l’onglet PRÉVU-RÉALISÉ et ne change RIEN dans RÉGLAGES ATELIER', () => {
  const p = installe(FAITES()), avant = j(p.table()), series = j(p.series.lignes);
  const r = p.menu('');
  egal([r.ok, j(p.table()) === avant, j(p.series.lignes) === series], [true, true, true]);
  const o = p.resultat().lignes;
  assert.ok(/^COMPARER PRÉVU \/ RÉALISÉ — séries faites du 19\/05\/2026 au 19\/11\/2026 — calculé le 19\/11\/2026$/.test(o[0][0]), o[0][0]);
  assert.ok(/^3 série\(s\) comptée\(s\), 1 écartée\(s\), 0 faite\(s\) hors de la période\. Temps réalisé des séries comptées : 63 h ; avec les valeurs actuelles des réglages, elles compteraient 54 h\./.test(o[2][0]), o[2][0]);
  assert.ok(/tous gars confondus/.test(o[2][0]));
  egal(o[4], ['Ligne de RÉGLAGES ATELIER', 'Valeur actuelle (h)', 'Valeur réelle (h)', 'Écart', 'Séries comptées', 'Huisseries (ou vitrages) comptés', 'Mini – maxi par série (h)', 'Avertissement', 'Appliquer', 'Résultat', 'Contrôle (ne pas modifier)']);
  egal(o[5].slice(0, 9), ['jusqu’à 75 mm', '1', '1,1', '+10 %', 2, 30, '1,05 – 1,2', '⚠ échantillon trop petit (2 série(s), 30 huisserie(s)) : valeur peu sûre', false]);
  egal([o[5][10], o[6].slice(0, 4), o[6][8]], ['2026-11-19|t75|1.1|1|75,98,128+', ['jusqu’à 98 mm', '1,2', '1,5', '+25 %'], false]);
  egal([o[7][0], o[7][2], o[7][8], o[7][9]], ['jusqu’à 128 mm', '', '', 'Pas de case : aucune série à compter sur la période.'], 'une ligne sans mesure n’a pas de case');
  egal(Object.keys(p.resultat().cases).filter(k => /:9$/.test(k)).sort(), ['6:9', '7:9'], 'deux cases « Appliquer »');
  const bas = o.map(l => l[0]).filter(x => /ÉCARTÉES|mélangée/.test(x));
  egal(bas, ['SÉRIES ÉCARTÉES (1) — corrige-les dans SÉRIES, puis relance le menu', '1 — série mélangée : plusieurs tranches d’épaisseur : B0004']);
  const dit = p.g.ui.alertes[p.g.ui.alertes.length - 1].texte;
  assert.ok(/3 série\(s\) comptée\(s\), 1 écartée\(s\)/.test(dit) && /2 ligne\(s\) ont une case « Appliquer »/.test(dit) && /Rien n’est changé dans RÉGLAGES ATELIER/.test(dit), dit);
});
test('la période tapée est respectée ; une date illisible ou « Annuler » : rien n’est écrit', () => {
  const p = installe(FAITES().concat([serie({ numero: 'B0009', temps: 40, quantites: '10x75', faiteLe: '01/03/2026' })]));
  p.menu('01/01/2026');
  assert.ok(/du 01\/01\/2026 au 19\/11\/2026/.test(p.resultat().lignes[0][0]));
  egal(p.cel('jusqu’à 75 mm', 5), 3, 'la série de mars est comptée');
  p.menu('');
  egal([p.cel('jusqu’à 75 mm', 5), /1 faite\(s\) hors de la période/.test(p.resultat().lignes[2][0])], [2, true]);
  const q = installe(FAITES());
  egal([q.menu('hier').ok, q.resultat(), /n’est pas une date/.test(q.g.ui.alertes[q.g.ui.alertes.length - 1].texte)], [false, undefined, true]);
  q.g.ui.reponses = [{ bouton: 'CANCEL', texte: '' }];
  egal([q.ctx.menuComparer().message, q.resultat()], ['annulé', undefined]);
});
test('cocher « Appliquer » : la valeur est écrite dans RÉGLAGES ATELIER (cette ligne seulement), le résultat le dit, les séries ouvertes sont recalculées', () => {
  const p = installe(FAITES());
  p.menu('');
  const r = p.cocher('jusqu’à 75 mm');
  egal(p.table(), [['75', '1,1'], ['98', '1,2'], ['128', ''], ['et plus', ''], ['vitrage', '0,5'], ['oculus', '']]);
  egal(p.cel('jusqu’à 75 mm', 10), '✓ Appliquée le 19/11/2026 : 1,1 h (avant : 1). Pour revenir en arrière : retape l’ancienne valeur dans RÉGLAGES ATELIER.');
  egal(p.cel('jusqu’à 75 mm', 11), 'fait|t75|1.1|1|75,98,128+');
  egal(p.series.lignes.filter(l => l[0] === 'B0005')[0][21], 11, 'la série ouverte « 10x75 » : 10 × 1,1 h');
  egal(p.series.lignes.filter(l => l[0] === 'B0001')[0][21], '', 'une série faite garde ce qu’elle avait');
  // recocher, décocher : plus rien ne se passe
  p.ss.getSheetByName('RÉGLAGES ATELIER').getRange(6, 19).setValue('1');
  p.cocher('jusqu’à 75 mm', false); p.cocher('jusqu’à 75 mm', true);
  egal(p.table()[0], ['75', '1'], 'une ligne déjà appliquée n’écrit plus rien (pas de retour arrière caché, pas de seconde écriture)');
});
test('plusieurs cases cochées d’un coup (barre d’espace, collage) : chacune est appliquée', () => {
  const p = installe(FAITES());
  p.menu('');
  p.cocher(['jusqu’à 75 mm', 'jusqu’à 98 mm']);
  egal(p.table().slice(0, 2), [['75', '1,1'], ['98', '1,5']]);
  assert.ok(/^✓ Appliquée/.test(p.cel('jusqu’à 98 mm', 10)));
});
test('un tableau des temps encore vide (l’état de départ) : la valeur réelle s’applique quand même', () => {
  const p = installe(FAITES(), ['', '', '', '', '', '']);
  p.menu('');
  egal([p.cel('jusqu’à 75 mm', 2), p.cel('jusqu’à 75 mm', 4), p.cel('jusqu’à 75 mm', 11)], ['', '', '2026-11-19|t75|1.1||75,98,128+']);
  p.cocher('jusqu’à 75 mm');
  egal([p.table()[0], /\(avant : vide\)/.test(p.cel('jusqu’à 75 mm', 10))], [['75', '1,1'], true]);
});
test('refusé, case décochée, rien d’écrit : un résultat d’un autre jour, une valeur changée depuis le calcul, une ligne triée ou retapée, une ligne disparue', () => {
  const refus = (prepare, motif) => {
    const p = installe(FAITES());
    p.menu('');
    prepare(p);
    p.cocher('jusqu’à 98 mm');
    egal([p.cel('jusqu’à 98 mm', 9), p.table()[1][1] === '1,5'], [false, false], motif);
    assert.ok(new RegExp('^⚠ Pas appliquée : .*' + motif).test(p.cel('jusqu’à 98 mm', 10)), p.cel('jusqu’à 98 mm', 10));
    return p;
  };
  refus(p => { p.g.maintenant = Date.UTC(2026, 10, 20, 9, 0); }, 'ce résultat date du 19/11/2026');
  refus(p => p.ss.getSheetByName('RÉGLAGES ATELIER').getRange(7, 19).setValue('1,3'), 'a changé depuis le calcul \\(1,3\\)');
  refus(p => p.ss.getSheetByName('RÉGLAGES ATELIER').getRange(7, 19).setValue(''), 'a changé depuis le calcul \\(vide\\)');
  refus(p => p.ss.getSheetByName('RÉGLAGES ATELIER').getRange(7, 18).setValue('100'), 'n’existe plus dans RÉGLAGES ATELIER');
  refus(p => { p.resultat().lignes[p.ligne('jusqu’à 98 mm') - 1][10] = '2026-11-19|t75|1.1|1|75,98,128+'; }, 'ne correspond plus à son contrôle');
  refus(p => { p.resultat().lignes[p.ligne('jusqu’à 98 mm') - 1][10] = ''; }, 'n’est pas lisible');
  refus(p => { p.resultat().lignes[p.ligne('jusqu’à 98 mm') - 1][10] = '2026-11-19|t98|125|1.2|75,98,128+'; }, 'pas un nombre d’heures plausible');
  // (relecture) une tranche ajoutée après le calcul : « jusqu'à 98 mm » ne couvre plus les mêmes épaisseurs, la valeur mesurée ne vaut plus
  refus(p => p.ss.getSheetByName('RÉGLAGES ATELIER').getRange(8, 18).setValue('85'), 'les tranches d’épaisseur de RÉGLAGES ATELIER ont changé');
  refus(p => { p.g.verrouOccupe = true; }, 'quelqu’un d’autre lance une commande');
});
test('la ligne des réglages est retrouvée même si Franck a déplacé ou réécrit ses tranches (« 98 mm » plus bas dans le tableau)', () => {
  const p = installe(FAITES());
  const re = p.ss.getSheetByName('RÉGLAGES ATELIER');
  re.getRange(6, 18, 6, 2).setValues([['vitrage', '0,5'], ['75', '1'], ['', ''], ['et plus', ''], ['98 mm', '1,2'], ['oculus', '']]);
  p.menu('');
  p.cocher('jusqu’à 98 mm');
  egal(p.table(), [['vitrage', '0,5'], ['75', '1'], ['', ''], ['et plus', ''], ['98 mm', '1,5'], ['oculus', '']]);
});
test('une frappe ailleurs dans l’onglet du résultat ne fait rien ; relancer le menu refait tout l’onglet (une ligne appliquée devient « déjà la valeur actuelle »)', () => {
  const p = installe(FAITES());
  p.menu('');
  const api = p.ss.getSheetByName('PRÉVU-RÉALISÉ'), avant = j(p.table());
  api.getRange(6, 3).setValue('9');
  egal([j(p.ctx.onEdit({ range: api.getRange(6, 3), source: p.ss })), j(p.table()) === avant], [undefined, true]);
  api.getRange(40, 1).setValue('un reste d’un ancien calcul');
  p.cocher('jusqu’à 75 mm');
  p.menu('');
  egal([p.cel('jusqu’à 75 mm', 2), p.cel('jusqu’à 75 mm', 3), p.cel('jusqu’à 75 mm', 9), p.cel('jusqu’à 75 mm', 10)], ['1,1', '1,1', '', 'Pas de case : c’est déjà la valeur actuelle.']);
  egal([p.resultat().lignes.some(l => l && l[0] === 'un reste d’un ancien calcul'), Object.keys(p.resultat().cases).filter(k => /:9$/.test(k) && p.resultat().cases[k]).sort()], [false, ['7:9']]);
});
test('sans les séries d’atelier, ou sans le tableau des temps : le menu le dit et n’écrit rien', () => {
  const g = creerFaux({ classeurs: { PLANNING: { nom: 'Planning Loué', onglets: { 'LISTES': LISTES(), 'SALARIÉS': SALARIES() } } }, actif: 'PLANNING' });
  const ctx = charger(g, FICHIERS);
  egal(ctx.menuComparer().ok, false);
  assert.ok(/ne sont pas installées/.test(g.ui.alertes[g.ui.alertes.length - 1].texte));
  assert.ok(!g.onglet('PLANNING', 'PRÉVU-RÉALISÉ'));
});

console.log('\n' + (process.exitCode ? 'ÉCHOUÉ' : reussis + ' tests réussis'));

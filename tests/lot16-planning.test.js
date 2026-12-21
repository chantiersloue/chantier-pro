// Tests du lot 16 — les SÉRIES D'ATELIER dans le planning (planning/Series.gs, Planning.gs, Publication.gs) :
//   node tests/lot16-planning.test.js
// Les règles (sans Google), puis les gestes dans un faux Google. Tous les noms sont inventés. Rien n'est envoyé nulle part.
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
const LISTES = () => [
  ['N°', 'Chantier', 'Nom court (affiche)', 'Liste de saisie', '', 'Véhicule', 'Couleur', '', 'Autres cas', '', 'Tâches', '', 'Liste des chantiers', 'jamais mise à jour'],
  ['901', 'LES TILLEULS', 'Tilleuls', '', '', 'Plateau 1', '#FFE0B2', '', 'Absent', '', 'Huisseries', '', 'Mettre à jour maintenant', false],
  ['903', 'LES LILAS', '', '', '', 'Fourgon 2', '#C8E6C9', '', 'Congés', '', 'Placards', '', '', ''],
];
const SALARIES = () => [['Nom', 'Équipe', 'Véhicule habituel', 'Compte de l’appli'], ['Kévin L.', 'Pose', 'Plateau 1', 'poseur01']];
// « Aujourd'hui » du faux Google : jeudi 19/11/2026 (semaine 2026-S47, lundi 16/11)
function planning(fichiers) {
  const g = creerFaux({ classeurs: { PLANNING: { nom: 'Planning Loué', onglets: { 'LISTES': LISTES(), 'SALARIÉS': SALARIES() } } }, actif: 'PLANNING' });
  const ctx = charger(g, fichiers || ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'Affiche.gs', 'Planning.gs']);
  return { g: g, ctx: ctx, ss: g.classeurs.PLANNING.api };
}
const semaine = (lundi, atelier) => ({ lundi: lundi, publier: false, etat: '',
  pose: [{ nom: 'Kévin L.', vehicule: 'Plateau 1', jours: ['901 LES TILLEULS', '', '', '', ''], vehiculesJour: ['', '', '', '', ''] }],
  atelier: atelier || [{ nom: 'Paul M.', jours: ['', '', '', '', ''] }, { nom: 'Thomas R.', jours: ['', '', '', '', ''] }] });
// Un planning installé, avec la semaine en cours (S47) et la suivante (S48), et trois séries dans le registre
function installe(lignes, fichiers) {
  const p = planning(fichiers);
  ['2026-S47', '2026-S48'].forEach((nom, i) => {
    const sh = p.ss.insertSheet(nom, 0);
    p.ctx.plgEcrireSemaine_(p.ss, sh, semaine(i ? '2026-11-23' : '2026-11-16'), p.ctx.plgListes_(p.ss));
  });
  p.ctx.srgInstaller_(p.ss);
  p.series = p.g.onglet('PLANNING', 'SÉRIES');
  (lignes || [
    ['B0012', 'LES TILLEULS', 'Huisseries', '2026-S47', 'à planifier', '', '', '', '', '', '', '', 'poseur01', 'cond01', '', '', 'ref-0001-aaaa', ''],
    ['B0103', 'CHANTIER INCONNU DU PLANNING', 'Étagères', '2026-S46', 'à planifier', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-0002-aaaa', ''],
    ['', 'LES LILAS', 'Plinthes', '2026-S48', 'à valider', '', '', '', '', '', '', '', 'poseur01', '', '', '', 'ref-0003-aaaa', ''],
  ]).forEach(l => p.series.lignes.push(l.slice()));
  p.sem = nom => p.g.onglet('PLANNING', nom);
  // La ligne d'un gars d'atelier dans un onglet de semaine (numéro de ligne), et une frappe dans une de ses cases
  p.ligneDe = (nom, gars) => p.sem(nom).lignes.findIndex(l => l[1] === gars && l[7] === 'A') + 1;
  p.taper = (nom, gars, jour, texte) => {
    const sh = p.ss.getSheetByName(nom), l = p.ligneDe(nom, gars), c = 3 + jour;
    sh.getRange(l, c).setValue(texte);
    p.ctx.onEdit({ range: sh.getRange(l, c), source: p.ss });
    return p.sem(nom).lignes[l - 1][c - 1];
  };
  p.serie = numero => p.series.lignes.filter(l => l[0] === numero)[0];
  return p;
}
const R = () => { const g = creerFaux({ classeurs: { P: { onglets: {} } }, actif: 'P' }); return charger(g, ['Regles.gs', 'Series.gs']); };
// Planning 1.6 : plus rien n'est posé à droite du planning d'une semaine (tout est dans l'onglet PRÉVISION ATELIER).
// Ce qu'un onglet de semaine porte au-delà de la colonne H : les cases remplies (« ligne:colonne=valeur »), les formules,
// et — pour tout l'onglet — les mises en forme conditionnelles et les protections (une semaine neuve n'en a aucune).
const aDroite = f => ({
  cases: [].concat(...f.lignes.map((l, i) => (l || []).map((v, k) => (k >= 8 && v !== '' && v !== undefined && v !== null ? (i + 1) + ':' + (k + 1) + '=' + v : null)).filter(Boolean))),
  formules: Object.keys(f.formules).filter(k => Number(k.split(':')[1]) > 8).sort(),
  // (planning 1.35) la règle « plateau en gras rouge » du programme (colonnes A à G, « le texte contient ») n'est pas comptée
  regles: f.regles.filter(x => typeof x.getBooleanCondition !== 'function').map(x => x.formule),
  protections: f.protections.map(x => x.description),
});
const RIEN_A_DROITE = { cases: [], formules: [], regles: [], protections: [] };
// Avec l'onglet PRÉVISION ATELIER (planning 1.6) : c'est lui qui retire les anciennes zones des semaines
const FICHIERS_16 = ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'PrevisionAtelier.gs', 'Affiche.gs', 'PrevisionSaisie.gs', 'Planning.gs'];
// Les zones que les versions 1.0 à 1.5 posaient à droite d'une semaine, remises À LA MAIN comme elles étaient dans un vrai Sheet :
// J à O « Séries à planifier », Q à V « Séries de la semaine », W et X les deux cases de commande, Z à AD la charge de l'atelier,
// avec leurs trois mises en forme conditionnelles et leur avertissement. titres = { j, q, w, z } pour en changer un à la main.
function anciennesZones(p, nom, titres) {
  const t = titres || {}, sh = p.ss.getSheetByName(nom), App = p.g.contexte.SpreadsheetApp;
  if (sh.getMaxColumns() < 30) sh.insertColumnsAfter(sh.getMaxColumns(), 30 - sh.getMaxColumns());
  sh.getRange(1, 10).setValue(t.j || 'SÉRIES À PLANIFIER (souhaitées pour cette semaine ou avant)').setFontWeight('bold').setBackground('#DDDDDD');
  sh.getRange(2, 10, 1, 6).setValues([['N°', 'Chantier', 'Type', 'Souhaitée', 'Heures', 'Reste (j)']]);
  sh.getRange(3, 10).setFormula('=IFNA(SORT(FILTER(\'SÉRIES\'!A2:D;\'SÉRIES\'!E2:E="à planifier");4;TRUE);"(aucune)")');
  sh.getRange(4, 10, 1, 6).setValues([['B0103', 'CHANTIER INCONNU DU PLANNING', 'Étagères', '2026-S46', 14, 2]]);
  sh.getRange(1, 17).setValue(t.q || 'SÉRIES DE LA SEMAINE (écrites dans les cases de l’atelier)').setBackground('#DDDDDD');
  sh.getRange(2, 17, 1, 6).setValues([['N°', 'Chantier', 'Type', 'Souhaitée', 'État', 'Prévu']]);
  sh.getRange(3, 17).setFormula('=IFERROR(FILTER(\'SÉRIES\'!A2:F;ISNUMBER(SEARCH("|' + nom + '|";\'SÉRIES\'!R2:R)));"(aucune)")');
  sh.getRange(4, 17, 1, 6).setValues([['B0012', 'LES TILLEULS', 'Huisseries', '2026-S47', 'planifiée', 'Thomas R. : mar. 24/11']]);
  sh.getRange(2, 23, 1, 2).setValues([[t.w || 'Cde portes', 'Cde vitrage']]);
  sh.getRange(3, 23).setFormula('=IFERROR(FILTER(\'SÉRIES\'!J2:K;ISNUMBER(SEARCH("|' + nom + '|";\'SÉRIES\'!R2:R)));"")');
  sh.getRange(4, 23, 1, 2).setValues([['⚠ à commander', 'sans']]);
  sh.getRange(1, 26).setValue(t.z || 'CHARGE DE L’ATELIER — prévision (journée de 7 h)').setBackground('#DDDDDD');
  sh.getRange(2, 26, 4, 5).setValues([['Gars', 'Prévu (h)', 'Prévu (j)', 'Disponible (j)', 'Reste (j)'], ['Paul M.', 0, 0, 5, 5], ['Thomas R.', 7, 1, 5, 4], ['Atelier (total)', 7, 1, 10, 9]]);
  const regle = (formule, plage) => App.newConditionalFormatRule().whenFormulaSatisfied(formule).setRanges([plage]).build();
  sh.setConditionalFormatRules(sh.getConditionalFormatRules().concat([regle('=($M3<>"")*($M3<"' + nom + '")', sh.getRange(3, 10, 300, 6)),
    regle('=$U3="faite"', sh.getRange(3, 17, 300, 6)), regle('=LEFT(W3)="⚠"', sh.getRange(3, 23, 300, 2))]));
  sh.getRange(1, 10, 3, 13).protect().setDescription('Séries d’atelier : zone remplie par formule').setWarningOnly(true);
}

console.log('Lot 16 — les règles : numéros, types');
test('un numéro : la lettre B et 4 chiffres au moins, sans tiret (B0001, B9999, B12345)', () => {
  const r = R();
  egal([r.srNumero_(1), r.srNumero_(12), r.srNumero_(9999), r.srNumero_(12345)], ['B0001', 'B0012', 'B9999', 'B12345']);
  egal(r.lire('SR_PREFIXE'), 'B');
});
test('un numéro se lit en tête de ligne, collé : « b12 », « B12 », « B0012 », « b-12 », « B12 finir » ; pas « B 12 », pas « B12b », pas « B0 », pas une autre lettre', () => {
  const r = R();
  egal(['b12', 'B12', 'B0012', 'b-12', 'B-0012', 'B12 finir les bâtis', 'b12345'].map(t => r.srLireNumero_(t)), [{ numero: 'B0012', reste: '' }, { numero: 'B0012', reste: '' },
    { numero: 'B0012', reste: '' }, { numero: 'B0012', reste: '' }, { numero: 'B0012', reste: '' }, { numero: 'B0012', reste: 'finir les bâtis' }, { numero: 'B12345', reste: '' }]);
  egal(['B 12 étagères', 'B12b', 'B0', 'B0000', 'Huisseries 901', '12', 'ABCD12', 'B12é', 'Bureau', ''].map(t => r.srLireNumero_(t)), [null, null, null, null, null, null, null, null, null, null]);
  // les anciens numéros (H 1313, A 9924…) et les anciennes lettres ne sont plus des numéros de série
  egal(['H12', 'h12', 'H-0012', 'A3', 'M-0003', 'A 9924', 'H1313', 'PI7'].map(t => r.srLireNumero_(t)), [null, null, null, null, null, null, null, null]);
});
test('les types : un type écrit deux fois ne compte qu’une fois ; plus de préfixe par type', () => {
  const r = R();
  egal(r.srTypes_([['Huisseries', 'Huiss.'], ['Étagères', ''], ['huisseries', 'autre'], ['', 'x']]), [{ type: 'Huisseries', abrev: 'Huiss.', ordre: null, titre: '', rang: 0 }, { type: 'Étagères', abrev: '', ordre: null, titre: '', rang: 1 }]);
});
test('les valeurs proposées : une quinzaine de types, tous avec une abréviation courte ; aucune table de préfixes', () => {
  const r = R(), types = r.lire('SR_TYPES_DEFAUT');
  assert.ok(types.length >= 12 && types.length <= 18, String(types.length));
  types.forEach(t => { egal(t.length, 2); assert.ok(t[1] && t[1].length <= 9, t[0] + ' : abréviation de 9 caractères au plus'); });
  ['SR_PREFIXES_DEFAUT', 'SR_PREFIXE_DEFAUT'].forEach(n => assert.throws(() => r.lire(n), n));
  ['srPrefixes_', 'srCourt_'].forEach(n => assert.strictEqual(typeof r[n], 'undefined', n));
});
test('le texte court d’une case : « B0012 Huiss. 901 » (numéro du chantier s’il est dans le planning, sinon le début de son nom)', () => {
  const r = R(), index = r.plIndex_([{ numero: '901', nom: 'LES TILLEULS', court: 'Tilleuls' }], ['Absent']);
  const types = [{ type: 'Huisseries', abrev: 'Huiss.' }];
  egal(r.srTexteCase_({ numero: 'B0012', chantier: 'Les Tilleuls', type: 'Huisseries' }, types, index), 'B0012 Huiss. 901');
  egal(r.srTexteCase_({ numero: 'B0103', chantier: 'CHANTIER INCONNU DU PLANNING', type: 'Aménagement de placard' }, types, index), 'B0103 Aménagem. CHANTIER INCON');
});
test('une case d’atelier : seule une ligne qui est SEULEMENT un numéro du registre est complétée', () => {
  const r = R(), index = r.plIndex_([{ numero: '901', nom: 'LES TILLEULS' }], []), reg = { 'B0012': { numero: 'B0012', chantier: 'LES TILLEULS', type: 'Huisseries' } };
  egal(r.srCompleterAtelier_('b12\nRangement\nB13\nB12 finir les bâtis\nH12', reg, [], index), 'B0012 Huisseri. 901\nRangement\nB13\nB12 finir les bâtis\nH12');
});

console.log('Lot 16 — les règles : le calcul des états');
const LIGNE = (numero, etat, extra) => { const l = [numero, 'LES TILLEULS', 'Huisseries', '2026-S47', etat, '', '', '', '', '', '', '', '', '', '', '', 'ref-' + numero, '']; Object.keys(extra || {}).forEach(k => { l[Number(k) - 1] = extra[k]; }); return l; };
const AUJ = '2026-11-19';
test('placée un jour à venir → « planifiée » ; aujourd’hui ou un jour passé → « en cours » ; nulle part → « à planifier »', () => {
  const r = R();
  const semaines = [{ lundi: '2026-11-16', atelier: [{ nom: 'Thomas R.', jours: ['', '', '', 'B0002 Huiss. 901', 'B0001 Huiss. 901\nRangement'] }, { nom: 'Paul M.', jours: ['', '', '', '', 'B0001'] }] },
    { lundi: '2026-11-23', atelier: [{ nom: 'Thomas R.', jours: ['B0001 suite', '', '', '', ''] }] }];
  const lignes = [LIGNE('B0001', 'à planifier'), LIGNE('B0002', 'à planifier'), LIGNE('B0003', 'planifiée', { 6: 'Thomas R. : lun. 09/11', 18: '|2026-S46|' })];
  const reg = {}; lignes.forEach(l => { reg[l[0]] = { numero: l[0] }; });
  const c = r.srCalculer_(lignes, r.srPlacements_(semaines, reg), AUJ, '2026-S46');
  const de = (ligne, col) => (c.ecritures.filter(e => e.ligne === ligne && e.col === col)[0] || {}).valeur;
  egal([de(2, 5), de(3, 5), de(4, 5)], ['planifiée', 'en cours', 'à planifier']);
  egal(de(2, 6), 'Paul M. : ven. 20/11 ; Thomas R. : ven. 20/11, lun. 23/11');
  egal([de(2, 18), de(3, 18), de(4, 18)], ['|2026-S47|2026-S48|', '|2026-S47|', '']);
  egal(de(4, 6), '', 'une série retirée du planning, jamais commencée : « Prévu » est vidé');
  egal(c.remarques, []);
});
test('une série commencée ne revient JAMAIS en arrière, même retirée de toutes les cases ; son « Prévu » et ses semaines passées restent', () => {
  const r = R(), lignes = [LIGNE('B0001', 'en cours', { 6: 'Thomas R. : lun. 02/11', 18: '|2026-S45|' })];
  const c = r.srCalculer_(lignes, {}, AUJ, '2026-S46');
  egal(c.ecritures, []);
});
test('« faite » reçoit sa date (une seule fois) et n’est plus touchée ; masquée 7 jours après ; « annulée » et « à valider » : jamais touchées', () => {
  const r = R();
  const lignes = [LIGNE('B0001', 'faite'), LIGNE('B0002', 'Faite', { 15: '12/11/2026' }), LIGNE('B0003', 'faite', { 15: '2026-11-13' }), LIGNE('B0004', 'annulée'), LIGNE('', 'à valider'), LIGNE('B0005', 'faite', { 15: new Date(2026, 10, 1) })];
  const placements = { 'B0001': [{ jour: '2026-11-20', nom: 'x' }], 'B0004': [{ jour: '2026-11-20', nom: 'x' }] };
  const c = r.srCalculer_(lignes, placements, AUJ, '2026-S46');
  egal(c.ecritures, [{ ligne: 2, col: 15, valeur: AUJ, date: true }]);
  egal(c.masquer, [3, 7], 'faite le 12/11 (7 jours) et le 01/11 : masquées ; faite le 13/11 (6 jours) : pas encore');
});
test('une ligne sans numéro passée à la main en « à planifier », un numéro illisible, un numéro en double : dits, rien n’est écrit dessus', () => {
  const r = R();
  const c = r.srCalculer_([LIGNE('', 'à planifier'), LIGNE('A 12', 'à planifier'), LIGNE('B0001', 'à planifier'), LIGNE('B0001', 'à planifier'), ['', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '']], {}, AUJ, '2026-S46');
  egal(c.ecritures, []);
  assert.strictEqual(c.remarques.length, 3, j(c.remarques));
  assert.ok(/Seule l’appli donne un numéro/.test(c.remarques[0]) && /n’est pas un numéro/.test(c.remarques[1]) && /deux fois/.test(c.remarques[2]), j(c.remarques));
});
test('« Créer la semaine suivante » : la tâche qui porte un numéro de série n’est pas recopiée, les autres tâches de la case le sont', () => {
  const r = R(), index = r.plIndex_([], ['Absent']), reg = { 'B0012': { numero: 'B0012' } };
  const s = { lundi: '2026-11-16', pose: [{ nom: 'K', vehicule: '', jours: ['B0012', '', '', '', ''], vehiculesJour: ['', '', '', '', ''] }], atelier: [{ nom: 'T', jours: ['B0012 Huiss. 901\nRangement', 'B0012', 'B0099 autre', 'Bureau', ''] }] };
  const suivante = r.plSemaineSuivante_(s, index, l => !!r.srSerieDe_(l, reg));
  egal(suivante.atelier[0].jours, ['Rangement', '', 'B0099 autre', 'Bureau', '']);
  egal(suivante.pose[0].jours[0], 'B0012', 'une case de POSE n’est pas concernée');
  egal(r.plSemaineSuivante_(s, index).atelier[0].jours[0], 'B0012 Huiss. 901\nRangement', 'sans le lot 16 : comme avant');
});
test('planning 1.6 — plus aucune formule pour les semaines : la seule qui reste est celle de SÉRIES FAITES, avec des « ; », et rien d’autre que l’onglet SÉRIES', () => {
  const r = R(), f = r.srFormules_('2026-S48');
  egal(Object.keys(f), ['faites'], 'les formules des anciennes zones (« à planifier », « séries de la semaine ») n’existent plus');
  egal(r.srFormules_(''), f, 'le nom de la semaine ne change plus rien');
  assert.ok(/'SÉRIES'!E2:E="faite"/.test(f.faites) && /'SÉRIES'!O2:O<=TODAY\(\)-7/.test(f.faites), f.faites);
  assert.ok(f.faites.indexOf(',') < 0 && f.faites.indexOf(';') > -1, 'des « ; », pas de « , » : ' + f.faites);
  egal((f.faites.match(/!/g) || []).length, (f.faites.match(/'SÉRIES'!/g) || []).length, 'aucun autre onglet que SÉRIES');
});

console.log('Lot 16 — installer les séries dans le planning');
test('sans l’onglet SÉRIES (lot pas installé) : le planning se comporte exactement comme avant, rien n’est ajouté aux semaines', () => {
  const p = planning();
  const sh = p.ss.insertSheet('2026-S47', 0);
  p.ctx.plgEcrireSemaine_(p.ss, sh, semaine('2026-11-16'), p.ctx.plgListes_(p.ss));
  const f = p.g.onglet('PLANNING', '2026-S47'), l = f.lignes.findIndex(x => x[1] === 'Thomas R.') + 1;
  sh.getRange(l, 3).setValue('B0012');
  p.ctx.onEdit({ range: sh.getRange(l, 3), source: p.ss });
  egal(f.lignes[l - 1][2], 'B0012');
  assert.ok(f.lignes.every(x => x.length <= 8), 'rien au-delà de la colonne H');
  egal(p.g.journal.filter(x => x[0] === 'console'), []);
  egal(p.ctx.plgVerifierAtelier_(p.ss).ok, false);
});
test('l’installation crée SÉRIES, SÉRIES FAITES et RÉGLAGES ATELIER, et ne pose plus rien à droite des semaines (planning 1.6) ; relancée, elle ne touche à rien', () => {
  const p = installe([]);
  egal(p.g.noms('PLANNING').filter(n => /SÉRIES|ATELIER/.test(n)), ['SÉRIES', 'SÉRIES FAITES', 'RÉGLAGES ATELIER']);
  egal(p.series.lignes[0], p.ctx.lire('SR_TITRES').concat(p.ctx.lire('SR_P_TITRES')).concat(p.ctx.lire('SR_X_TITRES')).concat(p.ctx.lire('SR_Q_TITRES')).concat([p.ctx.lire('SR_ORDRE_TITRE'), p.ctx.lire('SR_SUITE_TITRE')]));      // (planning 1.31) AH : « Ordre » ; (planning 1.32) AI : « Suite »      // (planning 1.15) AE : la quantité tapée
  const re = p.g.onglet('PLANNING', 'RÉGLAGES ATELIER');
  egal(re.lignes[1].slice(0, 2), ['Environnement', 'PRODUCTION']);
  egal(re.lignes[2][1], 'https://chantiersloue.github.io/chantier-pro/series.html?nouvelle=1');
  egal([re.lignes[5].slice(0, 3), re.lignes[6].slice(0, 3).filter(Boolean), re.lignes[5].slice(4, 7), re.lignes[4].slice(4, 7)],
    [['B', 'Toutes les séries (B0001, B0002…)', '0'], [], ['Huisseries', '', 'Huiss.'], ['Type de série', '', 'Abréviation (planning)']], 'un seul préfixe, la colonne F reste vide');
  egal(re.lignes[5].slice(4, 7), ['Huisseries', '', 'Huiss.']);
  // planning 1.6 : ni « Séries à planifier », ni « Séries de la semaine », ni charge à droite du planning (tout est dans PRÉVISION ATELIER)
  ['2026-S47', '2026-S48'].forEach(nom => {
    egal(aDroite(p.sem(nom)), RIEN_A_DROITE, nom + ' : rien au-delà de la colonne H (ni valeur, ni formule, ni mise en forme, ni protection)');
    egal(p.sem(nom).maxColonnes, 26, nom + ' : aucune colonne ajoutée');
  });
  const ecritures = p.g.noms('PLANNING').map(n => p.g.onglet('PLANNING', n).ecritures);
  const bilan = p.ctx.srgInstaller_(p.ss);
  assert.ok(bilan.slice(0, 4).every(l => /^•/.test(l)), bilan.join('\n'));
  assert.ok(!/zone/i.test(bilan.join('\n')), 'le bilan ne parle d’aucune zone posée ni retirée : ' + bilan.join('\n'));
  egal(p.g.noms('PLANNING').map(n => p.g.onglet('PLANNING', n).ecritures), ecritures, 'aucune écriture à la seconde installation');
});
test('un Sheet nommé « … TEST … » est installé en environnement TEST, avec le lien de la copie d’essai', () => {
  const g = creerFaux({ classeurs: { PLANNING: { nom: 'Planning Loué TEST', onglets: { 'LISTES': LISTES() } } }, actif: 'PLANNING' });
  const ctx = charger(g, ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'Affiche.gs', 'Planning.gs']);
  ctx.srgInstaller_(g.classeurs.PLANNING.api);
  const re = g.onglet('PLANNING', 'RÉGLAGES ATELIER');
  egal([re.lignes[1][1], re.lignes[2][1]], ['TEST', 'https://loue-essai.github.io/chantier-pro/series.html?nouvelle=1']);
});
test('les 8 colonnes du planning ne changent pas : la semaine relue est la même avec ou sans les séries, et « Vérifier la semaine » ne pose rien à droite (planning 1.6)', () => {
  const p = installe();
  const sh = p.ss.getSheetByName('2026-S47');
  const avant = j(p.ctx.plgLireSemaine_(sh));
  p.ss.setActiveSheet(sh);
  p.ctx.plgVerifier_(p.ss);
  egal(j(p.ctx.plgLireSemaine_(sh)), avant);
  egal(aDroite(p.sem('2026-S47')), RIEN_A_DROITE, 'ni zone, ni mise en forme, ni protection à droite du planning');
  // une série placée, puis le calcul : rien non plus (la charge n'est plus écrite dans la semaine)
  p.taper('2026-S48', 'Thomas R.', 1, 'b12');
  p.ctx.srgCalculer_(p.ss, AUJ);
  egal([aDroite(p.sem('2026-S47')), aDroite(p.sem('2026-S48'))], [RIEN_A_DROITE, RIEN_A_DROITE]);
});
test('« Vérifier l’atelier » ne pose plus rien à droite d’une semaine et ne touche pas à ce qui y est tapé (planning 1.6) ; la formule de SÉRIES FAITES, effacée ou cassée, est remise', () => {
  const p = installe();
  p.ss.getSheetByName('2026-S48').getRange(3, 10).setValue('oups');
  const r = p.ctx.plgVerifierAtelier_(p.ss);
  egal(r.posees, 0, 'rien n’est posé, rien n’est retiré');
  egal(aDroite(p.sem('2026-S48')), Object.assign({}, RIEN_A_DROITE, { cases: ['3:10=oups'] }), 'ce qui est tapé à droite du planning reste, et rien n’est écrit à côté');
  egal(aDroite(p.sem('2026-S47')), RIEN_A_DROITE);
  assert.ok(!/zones/.test(r.message), r.message);
  assert.ok(!/SÉRIES FAITES/.test(r.message), 'la formule des séries faites, intacte, n’est pas signalée : ' + r.message);
  // la formule de l'onglet des séries faites, cassée par une colonne supprimée (« #REF! ») : remise, et dite
  const fa = p.ss.getSheetByName('SÉRIES FAITES');
  fa.getRange(2, 1).setFormula('=IFERROR(FILTER(#REF!;#REF!="faite");"")');
  const r2 = p.ctx.plgVerifierAtelier_(p.ss);
  assert.ok(/sa formule avait été effacée ou cassée ; elle est remise/.test(r2.message), r2.message);
  egal(String(fa.getRange(2, 1).getFormula()).replace(/[;,]/g, ';'), p.ctx.srFormules_('').faites.replace(/[;,]/g, ';'));
});
test('planning 1.6 — « Vérifier l’atelier » retire les anciennes zones à droite des semaines (valeurs, formules, mises en forme, avertissement) sans toucher aux 8 colonnes du planning ; une zone dont le titre a été changé à la main reste ; au second passage, plus rien n’est retiré', () => {
  const p = installe(null, FICHIERS_16), SEMAINES = ['2026-S47', '2026-S48', '2026-S49'], App = p.g.contexte.SpreadsheetApp;
  p.ctx.plgEcrireSemaine_(p.ss, p.ss.insertSheet('2026-S49', 0), semaine('2026-11-30'), p.ctx.plgListes_(p.ss));
  p.taper('2026-S48', 'Thomas R.', 1, 'b12');
  egal(SEMAINES.map(n => aDroite(p.sem(n))), [RIEN_A_DROITE, RIEN_A_DROITE, RIEN_A_DROITE], 'avant : la version 1.6 n’a rien posé à droite');
  // S48 : les quatre zones intactes, et ce que Franck a écrit lui-même (colonnes I, P et Y, une mise en forme et un avertissement à lui)
  anciennesZones(p, '2026-S48');
  const sh48 = p.ss.getSheetByName('2026-S48');
  sh48.getRange(5, 9).setValue('note de Franck'); sh48.getRange(5, 16).setValue('autre note'); sh48.getRange(5, 25).setValue('encore une');
  sh48.setConditionalFormatRules(sh48.getConditionalFormatRules().concat([App.newConditionalFormatRule().whenFormulaSatisfied('=$C5="x"').setRanges([sh48.getRange(5, 3, 10, 5)]).build()]));
  sh48.getRange(1, 1, 2, 8).protect().setDescription('Avertissement de Franck');
  // S47 : les quatre titres changés à la main → ce ne sont plus les zones du programme, rien n'est retiré
  anciennesZones(p, '2026-S47', { j: 'MES SÉRIES À MOI', q: 'Séries de la semaine (ma liste)', w: 'Commande portes', z: 'Charge (à la main)' });
  // S49 : un seul titre changé (J1) → cette zone-là reste, les trois autres partent
  anciennesZones(p, '2026-S49', { j: 'À ne pas oublier' });
  egal(aDroite(p.sem('2026-S48')).regles.length + aDroite(p.sem('2026-S48')).protections.length, 6, 'les zones sont bien là avant le passage');
  const colonne = k => Number(k.split(':')[1]);
  const planning8 = n => j([p.sem(n).lignes.map(l => (l || []).slice(0, 8)), Object.keys(p.sem(n).fonds).filter(k => colonne(k) <= 8).sort().map(k => k + '=' + p.sem(n).fonds[k]),
    p.ctx.plgLireSemaine_(p.ss.getSheetByName(n))]);
  const avant = SEMAINES.map(planning8), avant47 = j(aDroite(p.sem('2026-S47'))), j49 = aDroite(p.sem('2026-S49')).cases.filter(c => colonne(c.split('=')[0]) <= 15);
  const r = p.ctx.plgVerifierAtelier_(p.ss);
  egal([r.ok, r.posees], [true, 2], 'S48 et S49 nettoyées, S47 laissée');
  assert.ok(/anciennes zones retirées de 2 semaine\(s\)/.test(r.message), r.message);
  egal(aDroite(p.sem('2026-S48')), { cases: ['5:9=note de Franck', '5:16=autre note', '5:25=encore une'], formules: [], regles: ['=$C5="x"'], protections: ['Avertissement de Franck'] },
    'S48 : les quatre zones sont parties (valeurs, formules, mises en forme, avertissement) ; ce qui est à Franck reste');
  egal(Object.keys(p.sem('2026-S48').fonds).filter(k => colonne(k) > 8), [], 'les couleurs de fond des titres aussi');
  egal(j(aDroite(p.sem('2026-S47'))), avant47, 'S47 : des titres changés à la main, rien n’est retiré');
  egal([aDroite(p.sem('2026-S49')).cases, aDroite(p.sem('2026-S49')).formules], [j49, ['3:10']], 'S49 : la zone au titre changé (J à O) reste entière, les trois autres sont parties');
  egal(j49.length, 14, 'titre, en-têtes, formule et une ligne de valeurs');
  egal(SEMAINES.map(planning8), avant, 'les 8 colonnes du planning : ni valeur ni couleur changée, la semaine se relit pareil');
  egal(p.g.journal.filter(x => x[0] === 'console'), [], 'aucune panne cachée');
  // second passage : plus rien à retirer, plus rien d'écrit dans les semaines
  const ecritures = SEMAINES.map(n => p.sem(n).ecritures), aDroiteAvant = j(SEMAINES.map(n => aDroite(p.sem(n))));
  const r2 = p.ctx.plgVerifierAtelier_(p.ss);
  egal([r2.posees, /anciennes zones/.test(r2.message)], [0, false], r2.message);
  egal([SEMAINES.map(n => p.sem(n).ecritures), j(SEMAINES.map(n => aDroite(p.sem(n))))], [ecritures, aDroiteAvant]);
});
test('planning 1.6 — « Installer les séries d’atelier », relancée sur un planning qui porte encore les anciennes zones, les retire aussi, et le dit ; sans le fichier de la prévision d’atelier, rien n’est retiré', () => {
  const p = installe(null, FICHIERS_16);
  anciennesZones(p, '2026-S48');
  const avant = j(p.sem('2026-S48').lignes.map(l => (l || []).slice(0, 8)));
  const bilan = p.ctx.srgInstaller_(p.ss).join('\n');
  assert.ok(/Les anciennes zones à droite du planning sont retirées de 1 semaine\(s\)/.test(bilan), bilan);
  egal(aDroite(p.sem('2026-S48')), RIEN_A_DROITE);
  egal(j(p.sem('2026-S48').lignes.map(l => (l || []).slice(0, 8))), avant);
  assert.ok(!/anciennes zones/.test(p.ctx.srgInstaller_(p.ss).join('\n')), 'relancée encore : plus rien à retirer');
  // un assemblage sans PrevisionAtelier.gs : les zones ne sont ni reposées ni retirées, et rien ne casse
  const q = installe();
  anciennesZones(q, '2026-S48');
  const zones = j(aDroite(q.sem('2026-S48')));
  egal([q.ctx.plgVerifierAtelier_(q.ss).posees, j(aDroite(q.sem('2026-S48')))], [0, zones]);
  egal(q.g.journal.filter(x => x[0] === 'console'), []);
});

console.log('Lot 16 — placer une série, et le calcul des états dans le Sheet');
test('taper « b12 » dans la case d’un gars d’atelier : le texte court s’écrit, la série devient « planifiée », « Prévu » et la semaine sont notés', () => {
  const p = installe();
  egal(p.taper('2026-S48', 'Thomas R.', 1, 'b12'), 'B0012 Huiss. 901');
  egal(p.serie('B0012').slice(4, 6), ['planifiée', 'Thomas R. : mar. 24/11']);
  egal(p.serie('B0012')[17], '|2026-S48|');
  egal(p.serie('B0103')[4], 'à planifier');
  egal(p.series.lignes[3][4], 'à valider', 'la demande sans numéro n’est pas touchée');
});
test('placée aujourd’hui → « en cours » ; retirée ensuite : elle reste « en cours »', () => {
  const p = installe();
  p.taper('2026-S47', 'Paul M.', 3, 'B0103');
  egal(p.serie('B0103')[4], 'en cours');
  egal(p.sem('2026-S47').lignes[p.ligneDe('2026-S47', 'Paul M.') - 1][5], 'B0103 Étag. CHANTIER INCON');
  p.taper('2026-S47', 'Paul M.', 3, '');
  egal(p.serie('B0103').slice(4, 6), ['en cours', 'Paul M. : jeu. 19/11']);
});
test('placée un jour à venir puis retirée : elle redevient « à planifier » ; une case avec un texte libre n’est pas réécrite', () => {
  const p = installe();
  p.taper('2026-S48', 'Thomas R.', 0, 'B0012');
  egal(p.taper('2026-S48', 'Thomas R.', 0, 'Rangement de l’atelier'), 'Rangement de l’atelier');
  egal(p.serie('B0012').slice(4, 6), ['à planifier', '']);
  egal(p.serie('B0012')[17], '');
  egal(p.taper('2026-S48', 'Thomas R.', 2, 'B0099'), 'B0099', 'un numéro qui n’est pas dans le registre reste tel quel');
});
test('un gros collage (plus de 300 cases) n’est pas complété, mais le calcul des états le voit quand même', () => {
  const p = installe();
  const sh = p.ss.getSheetByName('2026-S48'), l = p.ligneDe('2026-S48', 'Thomas R.');
  sh.getRange(l, 3).setValue('B0012');
  p.ctx.plgSurEdition_(p.ss, sh, { getRow: () => 1, getColumn: () => 1, getNumRows: () => 100, getNumColumns: () => 8 });
  egal(p.sem('2026-S48').lignes[l - 1][2], 'B0012');
  egal(p.serie('B0012')[4], 'planifiée');
});
test('dans SÉRIES, choisir « faite » : la date se met seule ; une frappe dans une autre colonne ne lance rien', () => {
  const p = installe();
  const sh = p.ss.getSheetByName('SÉRIES');
  sh.getRange(2, 7).setValue('Thomas R.');
  const avant = p.series.ecritures;
  p.ctx.onEdit({ range: sh.getRange(2, 7), source: p.ss });
  egal(p.series.ecritures, avant);
  sh.getRange(2, 5).setValue('faite');
  p.ctx.onEdit({ range: sh.getRange(2, 5), source: p.ss });
  const le = p.serie('B0012')[14];
  egal([le.getFullYear(), le.getMonth() + 1, le.getDate()], [2026, 11, 19]);
  egal(p.serie('B0012')[6], 'Thomas R.', '« Opérateur » n’est jamais touché');
});
test('« Vérifier l’atelier » masque les séries faites depuis 7 jours (rien n’est supprimé ; planning 1.31 : la série faite descend sous les autres) et dit ce qui est à regarder', () => {
  const p = installe();
  p.series.lignes[1][4] = 'faite'; p.series.lignes[1][14] = new Date(2026, 10, 10);
  p.series.lignes.push(['', 'LES LILAS', 'Socles', '2026-S47', 'à planifier', '', '', '', '', '', '', '', '', '', '', '', 'ref-0004-aaaa', '']);
  const avant = p.series.lignes.slice(1).map(l => j(l.slice(0, 18))).sort();
  const r = p.ctx.plgVerifierAtelier_(p.ss);
  egal(p.series.lignes.slice(1).map(l => l[16]), ['ref-0002-aaaa', 'ref-0003-aaaa', 'ref-0004-aaaa', 'ref-0001-aaaa'], 'la série faite est en bas, les autres dans leur ordre');
  egal(p.series.masquees, { 5: true }, 'c’est la ligne de la série faite qui est masquée, là où elle est maintenant');
  egal(p.series.lignes.slice(1).map(l => j(l.slice(0, 18))).sort(), avant, 'les mêmes lignes, case pour case');
  assert.ok(r.remarques.some(x => /sans numéro/.test(x)), j(r.remarques));
  assert.ok(r.remarques.some(x => /Onglet SÉRIES : 4 ligne\(s\) rangée\(s\) \(les séries faites sous les autres, la plus récente en haut\)\. Aucune ligne n’est supprimée\./.test(x)), j(r.remarques));
  // la série est rouverte (planning 1.9 : « Faite le » fait foi, il faut donc l'effacer aussi) : sa ligne est de nouveau visible au passage suivant
  const faite = p.series.lignes.filter(l => l[16] === 'ref-0001-aaaa')[0];
  faite[4] = 'en cours'; faite[14] = '';
  p.ctx.plgVerifierAtelier_(p.ss);
  egal(p.series.masquees, {});
  egal(p.series.lignes.slice(1).map(l => l[16]), ['ref-0002-aaaa', 'ref-0003-aaaa', 'ref-0004-aaaa', 'ref-0001-aaaa'], 'une série rouverte ne remonte pas : seules les faites sont déplacées');
});
test('(planning 1.31) l’ordre voulu de SÉRIES : les séries pas faites dans leur ordre, puis les faites de la plus récente à la plus ancienne (sans date : en bas) ; les annulées ne bougent pas ; les lignes vides tout en bas', () => {
  const ctx = R(), C = ctx.lire('SR_C'), L = (numero, etat, le) => { const l = LIGNE(numero, etat); if (le) l[C.faiteLe - 1] = le; return l; };
  const lignes = [
    L('B0001', 'à planifier'),                          // 0
    L('B0002', 'faite', new Date(2026, 10, 10)),        // 1 faite le 10/11
    L('B0003', 'en cours'),                             // 2
    L('B0004', 'faite', new Date(2026, 10, 15)),        // 3 faite le 15/11 : la plus récente, juste sous la dernière pas faite
    L('B0005', 'annulée'),                              // 4 annulée : reste à sa place
    L('B0006', 'faite'),                                // 5 faite, sans date : tout en bas des faites
    new Array(18).fill(''),                             // 6 vide
    L('B0007', 'planifiée'),                            // 7
    L('B0008', 'Faite', '15/11/2026'),                  // 8 faite le 15/11 aussi (date en texte, majuscule) : après la 3
  ];
  const o = ctx.srOrdre_(lignes);
  egal(o.ordre, [0, 2, 4, 7, 3, 8, 1, 5]);
  egal(o.cles, [1, 7, 2, 5, 3, 8, '', 4, 6]);
  egal(o.deplacees, 7);
  egal(ctx.srOrdre_([lignes[0], lignes[2], lignes[3], lignes[1], lignes[6]]), { ordre: [0, 1, 2, 3], cles: [1, 2, 3, 4, ''], deplacees: 0 }, 'déjà rangé : rien à déplacer');
  egal(ctx.srOrdre_([]), { ordre: [], cles: [], deplacees: 0 });
});
test('(planning 1.31, relecture) la colonne AH n’est prise que si elle est ENTIÈREMENT vide : des notes tapées là (avec ou sans titre) ne sont jamais remplacées, et c’est dit ; un filtre posé sur SÉRIES, ou un tri refusé par Google : rien n’est déplacé, rien ne s’arrête', () => {
  // un Sheet d'avant la 1.31 : 33 colonnes, puis des notes tapées à la main dans la 34e, sans titre
  const p = installe([LIGNE('B0001', 'faite', { 15: new Date(2026, 10, 17) }), LIGNE('B0002', 'à planifier')]);
  p.series.lignes[0][33] = ''; p.series.lignes[1][33] = 'note de Franck'; p.series.lignes[2][33] = '';
  let r = p.ctx.plgVerifierAtelier_(p.ss);
  egal([p.series.lignes[0][33], p.series.lignes[1][33], p.series.lignes.slice(1).map(l => l[0])], ['', 'note de Franck', ['B0001', 'B0002']], 'rien n’est écrit dans AH, rien n’est rangé');
  assert.ok(r.remarques.some(x => /la colonne AH contient déjà autre chose : le programme n’y touche pas\. Déplace ce contenu dans une colonne plus à droite pour que TOUTE la colonne AH soit vide/.test(x)), j(r.remarques));
  assert.ok(r.remarques.some(x => /Rangement de SÉRIES : la colonne « Ordre » n’est pas posée/.test(x)), j(r.remarques));
  // avec un titre à elle : pareil, et le message cite ce titre
  p.series.lignes[0][33] = 'Mes notes';
  r = p.ctx.plgVerifierAtelier_(p.ss);
  egal([p.series.lignes[0][33], p.series.lignes[1][33]], ['Mes notes', 'note de Franck']);
  assert.ok(r.remarques.some(x => /la colonne AH contient déjà autre chose \(« Mes notes »\)/.test(x)), j(r.remarques));
  // la colonne vidée en entier : elle est prise, et SÉRIES est rangé
  p.series.lignes[0][33] = ''; p.series.lignes[1][33] = '';
  r = p.ctx.plgVerifierAtelier_(p.ss);
  egal([p.series.lignes[0][33], p.series.lignes.slice(1).map(l => l[0])], ['Ordre (ne pas modifier)', ['B0002', 'B0001']]);
  // un filtre posé à la main sur SÉRIES : pas de tri, c'est dit
  const q = installe([LIGNE('B0001', 'faite', { 15: new Date(2026, 10, 17) }), LIGNE('B0002', 'à planifier')]);
  const sh = q.ss.getSheetByName('SÉRIES');
  sh.getFilter = () => ({});
  r = q.ctx.plgVerifierAtelier_(q.ss);
  egal(q.series.lignes.slice(1).map(l => l[0]), ['B0001', 'B0002']);
  assert.ok(r.remarques.some(x => /Rangement de SÉRIES : un filtre est posé sur SÉRIES : retire-le/.test(x)), j(r.remarques));
  delete sh.getFilter;
  // Google refuse le tri (cellules fusionnées…) : « Vérifier l'atelier » va au bout, rien n'est déplacé
  const vraie = sh.getRange;
  sh.getRange = (...a) => { const x = vraie.apply(sh, a); x.sort = () => { throw new Error('Vous ne pouvez pas trier une plage contenant des cellules fusionnées'); }; return x; };
  r = q.ctx.plgVerifierAtelier_(q.ss);
  sh.getRange = vraie;
  egal(q.series.lignes.slice(1).map(l => l[0]), ['B0001', 'B0002']);
  assert.ok(r.remarques.some(x => /Rangement de SÉRIES : Google a refusé le tri de SÉRIES \(Vous ne pouvez pas trier/.test(x)), j(r.remarques));
  r = q.ctx.plgVerifierAtelier_(q.ss);
  egal(q.series.lignes.slice(1).map(l => l[0]), ['B0002', 'B0001'], 'au passage suivant, le tri se fait');
});
test('(planning 1.31) le rangement de SÉRIES : les lignes entières sont déplacées, aucune n’est perdue ; lancé par « Vérifier l’atelier » et la nuit, jamais par une frappe ; pas tant qu’une série « ⏳ » attend son numéro, ni si SÉRIES change pendant le rangement, ni sans la colonne « Ordre »', () => {
  const p = installe([LIGNE('B0001', 'faite', { 15: new Date(2026, 10, 17), 10: 'sans', 16: 'remarque 1', 31: 12 }), LIGNE('B0002', 'à planifier', { 10: true, 16: 'remarque 2' }),
    LIGNE('B0003', 'faite', { 15: new Date(2026, 10, 18), 16: 'remarque 3' }), LIGNE('B0004', 'en cours', { 11: 'sans', 32: 7.5 })]);
  const ordre = () => p.series.lignes.slice(1).map(l => l[0]), entieres = () => p.series.lignes.slice(1).map(l => j(Array.from({ length: 33 }, (_, i) => (l[i] === undefined || l[i] === null ? '' : l[i])))).sort();
  egal(p.series.lignes[0][33], 'Ordre (ne pas modifier)', 'la colonne AH est posée à l’installation');
  // une frappe dans une semaine ne range rien
  p.taper('2026-S48', 'Paul M.', 0, 'B0002 Huiss. 901');
  egal(ordre(), ['B0001', 'B0002', 'B0003', 'B0004']);
  // une série « ⏳ » attend son numéro : rien n'est rangé, et c'est dit
  p.series.lignes.push(LIGNE('⏳a3f9', 'à planifier', { 17: 'PLN-20261119-a3f9' }));
  let r = p.ctx.plgVerifierAtelier_(p.ss);
  egal(ordre(), ['B0001', 'B0002', 'B0003', 'B0004', '⏳a3f9']);
  assert.ok(r.remarques.some(x => /Rangement de SÉRIES : 1 série\(s\) « ⏳ » sans numéro pour l’instant : SÉRIES sera rangé dès que le numéro sera arrivé/.test(x)), j(r.remarques));
  // le numéro est arrivé : au « Vérifier l'atelier » suivant, les faites descendent, la plus récente en haut
  p.series.lignes[5][0] = 'B0005';
  const avant = entieres();
  r = p.ctx.plgVerifierAtelier_(p.ss);
  egal(ordre(), ['B0002', 'B0004', 'B0005', 'B0003', 'B0001']);
  egal(entieres(), avant, 'les mêmes lignes, case pour case (« sans », la case cochée, les remarques, les colonnes de droite)');
  egal([p.serie('B0001')[9], p.serie('B0001')[15], p.serie('B0001')[30], p.serie('B0002')[9], p.serie('B0004')[10], p.serie('B0004')[31]], ['sans', 'remarque 1', 12, true, 'sans', 7.5]);
  egal(p.series.lignes.slice(1).map(l => l[33]), [1, 2, 3, 4, 5], 'la colonne « Ordre »');
  assert.ok(r.remarques.some(x => /Onglet SÉRIES : 5 ligne\(s\) rangée\(s\)/.test(x)), j(r.remarques));
  // relancé : plus rien à déplacer, rien n'est dit
  r = p.ctx.plgVerifierAtelier_(p.ss);
  egal([ordre(), r.remarques.filter(x => /SÉRIES : \d+ ligne\(s\) rangée|Rangement de SÉRIES/.test(x))], [['B0002', 'B0004', 'B0005', 'B0003', 'B0001'], []]);
  egal(p.ctx.srgRanger_(p.ss), { rangees: 0, pourquoi: '' });
  // une série est faite aujourd'hui ; l'appli ajoute une ligne pendant le rangement : rien n'est trié cette fois
  p.serie('B0002')[4] = 'faite'; p.serie('B0002')[14] = new Date(2026, 10, 19);
  const vraiFlush = p.ctx.SpreadsheetApp.flush;
  let une = true;
  p.ctx.SpreadsheetApp.flush = () => { if (une) { une = false; p.series.lignes.push(LIGNE('B0006', 'à planifier')); } };
  egal(p.ctx.srgRanger_(p.ss), { rangees: 0, pourquoi: 'SÉRIES a bougé pendant le rangement : rien n’a été déplacé, le prochain passage rattrapera' });
  egal(ordre(), ['B0002', 'B0004', 'B0005', 'B0003', 'B0001', 'B0006']);
  // … ou quelqu'un change une case pendant le rangement
  une = true;
  p.ctx.SpreadsheetApp.flush = () => { if (une) { une = false; p.serie('B0004')[15] = 'tapé pendant le tri'; } };
  egal(p.ctx.srgRanger_(p.ss).rangees, 0);
  egal(ordre(), ['B0002', 'B0004', 'B0005', 'B0003', 'B0001', 'B0006']);
  p.ctx.SpreadsheetApp.flush = vraiFlush;
  // au passage suivant, tout est rangé : B0002 (faite le 19/11) juste sous la dernière série pas faite
  egal(p.ctx.srgRanger_(p.ss), { rangees: 6, pourquoi: '' });
  egal(ordre(), ['B0004', 'B0005', 'B0006', 'B0002', 'B0003', 'B0001']);
  // sans la colonne « Ordre » (un Sheet d'avant le planning 1.31, ou un titre effacé) : rien n'est déplacé, c'est dit
  p.series.lignes[0][33] = '';
  p.serie('B0004')[4] = 'faite'; p.serie('B0004')[14] = new Date(2026, 10, 1);
  egal(p.ctx.srgRanger_(p.ss), { rangees: 0, pourquoi: 'la colonne « Ordre » n’est pas posée dans SÉRIES (lance « Vérifier l’atelier »)' });
  egal(ordre(), ['B0004', 'B0005', 'B0006', 'B0002', 'B0003', 'B0001']);
});
test('le registre a bougé pendant le calcul (un tri, une ligne ajoutée par l’appli) : rien n’est écrit cette fois', () => {
  const p = installe();
  const sh = p.ss.getSheetByName('2026-S48'), l = p.ligneDe('2026-S48', 'Thomas R.');
  sh.getRange(l, 3).setValue('B0012 Huiss. 901');
  // le faux Google trie le registre entre la lecture et l'écriture
  const vrai = p.ctx.srCalculer_;
  p.ctx.srCalculer_ = (...a) => { const r = vrai(...a); p.series.lignes.splice(1, 2, p.series.lignes[2], p.series.lignes[1]); return r; };
  const r = p.ctx.srgCalculer_(p.ss, AUJ);
  egal(r.ecrites, 0);
  assert.ok(/a bougé/.test(r.remarques[0]), j(r.remarques));
  p.ctx.srCalculer_ = vrai;
  egal(p.ctx.srgCalculer_(p.ss, AUJ).ecrites > 0, true, 'le calcul suivant rattrape');
  egal(p.serie('B0012')[4], 'planifiée');
});
test('un onglet de semaine illisible est sauté et signalé, les autres sont comptés', () => {
  const p = installe();
  p.taper('2026-S48', 'Thomas R.', 0, 'B0012');
  p.sem('2026-S47').lignes[0][7] = '';
  const r = p.ctx.srgCalculer_(p.ss, AUJ);
  assert.ok(r.remarques.some(x => /2026-S47/.test(x) && /pas lisible/.test(x)), j(r.remarques));
  egal(p.serie('B0012')[4], 'planifiée');
});
test('« Créer la semaine suivante » ne recopie pas la série, et la nouvelle semaine n’a plus rien à droite du planning (planning 1.6)', () => {
  const p = installe();
  p.taper('2026-S48', 'Thomas R.', 0, 'B0012');
  p.taper('2026-S48', 'Thomas R.', 1, 'Rangement');
  p.ss.setActiveSheet(p.ss.getSheetByName('2026-S48'));
  const r = p.ctx.plgCreerSuivante_(p.ss);
  egal(r.nom, '2026-S49');
  const f = p.sem('2026-S49'), l = f.lignes.findIndex(x => x[1] === 'Thomas R.');
  egal(f.lignes[l].slice(2, 4), ['', 'Rangement']);
  egal([aDroite(f), f.maxColonnes], [RIEN_A_DROITE, 26], 'ni zone, ni formule, ni colonne ajoutée');
  assert.ok(/Les séries d’atelier de la semaine d’avant \(B0012…\) non plus\./.test(r.message), r.message);
  egal(p.serie('B0012')[4], 'planifiée', 'la série reste placée dans la semaine d’avant : son état ne bouge pas');
});

console.log('Lot 16 — la nuit (programme de publication), et les garde-fous');
test('le passage de nuit refait le même calcul et masque les séries faites ; sans SÉRIES, il dit « pas installées »', () => {
  const p = installe(null, ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'Affiche.gs', 'Planning.gs', 'Publication.gs']), ctx = p.ctx;
  p.g.proprietes.PLANNING_ID = 'PLANNING';
  const sh = p.ss.getSheetByName('2026-S47');
  sh.getRange(p.ligneDe('2026-S47', 'Thomas R.'), 3).setValue('B0012 Huiss. 901');   // lundi 16/11 : un jour passé, écrit sans frappe (collage)
  p.series.lignes[2][4] = 'faite'; p.series.lignes[2][14] = new Date(2026, 10, 2);
  const bilan = ctx.pubNuit_();
  assert.ok(/séries d’atelier : \d+ cellule\(s\), 1 masquée\(s\)/.test(bilan), bilan);
  egal(p.serie('B0012')[4], 'en cours');
  // (planning 1.31) la nuit, la série faite est d'abord rangée sous les autres : c'est sa nouvelle ligne qui est masquée
  assert.ok(/rangement des séries : 2 ligne\(s\) déplacée\(s\) ; séries d’atelier/.test(bilan), bilan);
  egal([p.series.lignes.slice(1).map(l => l[16]), p.series.masquees], [['ref-0001-aaaa', 'ref-0003-aaaa', 'ref-0002-aaaa'], { 4: true }]);
  const sans = planning(['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'Affiche.gs', 'Publication.gs']);
  sans.g.proprietes.PLANNING_ID = 'PLANNING';
  assert.ok(/séries d’atelier : pas installées/.test(sans.ctx.pubNuit_()));
});
test('aucun programme du planning ne supprime une ligne de SÉRIES (ni deleteRow, ni moveRows dans Series.gs) ; (planning 1.31) un seul geste en déplace : le rangement, par un seul tri de Google', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'planning', 'Series.gs'), 'utf8').replace(/\/\/.*$/gm, '');
  ['deleteRow', 'deleteRows', '.sort(', 'moveRows', 'insertRow', 'clearContent', '.clear('].forEach(m => {
    const n = code.split(m).length - 1;
    assert.ok(m === '.sort(' ? n <= 6 : n === 0, m + ' dans Series.gs (' + n + ')');   // « .sort( » : des tableaux en mémoire, et le tri du rangement
  });
  // un seul tri d'une plage, dans srgRanger_
  const i = code.indexOf('function srgRanger_('), k = code.indexOf('\nfunction ', i + 1), fois = x => (x.match(/\)\.sort\(\{/g) || []).length;
  egal([i > -1, fois(code), fois(code.slice(i, k))], [true, 1, 1]);
  ['DriveApp', 'GmailApp', 'MailApp', 'UrlFetchApp', 'openById', 'PropertiesService', 'ScriptApp'].forEach(m => assert.ok(code.indexOf(m) < 0, m + ' ne doit pas apparaître dans Series.gs'));
});
test('les colonnes de SÉRIES sont les mêmes dans le planning et dans le serveur de l’appli', () => {
  const p = R(), serveur = fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Series.gs'), 'utf8');
  const m = /const SER_C = (\{[^}]+\});/.exec(serveur);
  assert.ok(m, 'SER_C dans apps-script/Series.gs');
  const lu = Function('return ' + m[1])(), attendu = p.lire('SR_C');
  Object.keys(lu).forEach(k => assert.strictEqual(lu[k], attendu[k], 'colonne « ' + k + ' »'));
  ['SER_ONGLET_SERIES = \'SÉRIES\'', 'SER_ONGLET_REGLAGES = \'RÉGLAGES ATELIER\''].forEach(t => assert.ok(serveur.indexOf(t) > -1, t));
});
test('les deux fichiers à coller du planning sont à jour et contiennent les séries', () => {
  const { construire } = require('../outils/construire-planning');
  const r = construire(true);
  assert.ok(r.every(x => x.aJour), 'lancer : node outils/construire-planning.js');
  ['1-Programme-du-planning.gs', '2-Programme-de-publication.gs'].forEach(f => assert.ok(/function srCalculer_/.test(fs.readFileSync(path.join(__dirname, '..', 'A-COLLER-PLANNING', f), 'utf8')), f));
});
test('relecture du 09/12 — à la frappe, « b12 » n’est une série que si elle est OUVERTE dans le registre, et jamais juste après « bât. »', () => {
  const r = R(), index = r.plIndex_([{ numero: '901', nom: 'LES TILLEULS' }], ['Absent'], ['Huisseries']);
  egal(r.plSaisieAtelier_('hui 901 b99', index), ['Huisseries', '901 LES TILLEULS', 'B0099'], 'sans registre connu : comme avant');
  index.series = r.srOuvertes_([LIGNE('B0002', 'à planifier'), LIGNE('B0003', 'faite'), LIGNE('B0004', 'annulée'), LIGNE('B0005', 'en cours')]);
  egal(index.series, { B0002: true, B0005: true });
  egal(r.plSaisieAtelier_('hui 901 b2', index), ['Huisseries', '901 LES TILLEULS', 'B0002']);
  egal(r.plSaisieAtelier_('hui 901 bât. B2', index), null, '« bât. B2 » est un bâtiment : la ligne n’est pas découpée');
  egal(r.plSaisieAtelier_('hui 901 bâtiment b2', index), null);
  egal(r.plSaisieAtelier_('hui b99', index), null, 'une série qui n’existe pas reste un texte');
  egal(r.plSaisieAtelier_('hui 901 b3', index), null, 'une série finie aussi');
  egal(r.plAjouterRetirer_('+b99', '901 LES TILLEULS', index), null);
  egal(r.plSigneInconnu_('+b99', '901 LES TILLEULS', true, index).valeur, '901 LES TILLEULS');
  egal([r.plCompleterAtelier_('hui 901 bât. B2', index), r.plCompleterAtelier_('hui b99', index)], ['Huisseries\n901 bât. B2', 'hui b99'], 'aucune série écrite');
});

console.log('Planning 1.35 — « Vérifier l’atelier » pose la règle « plateau en gras rouge » sur les semaines qui ne l’ont pas');
test('des semaines d’avant la 1.35 (sans la règle) : « Vérifier l’atelier » la pose et le dit, sans rien écrire dans les 8 colonnes ; relancé : plus rien, plus de message', () => {
  const p = installe();
  const noms = ['2026-S47', '2026-S48'], laRegle = n => p.sem(n).regles.filter(x => typeof x.getBooleanCondition === 'function');
  const avecPose = noms.filter(n => p.sem(n).lignes.some(l => l && l[7] === 'P'));
  assert.ok(avecPose.length > 0, 'au moins une semaine a des gars à la pose');
  egal(avecPose.map(n => laRegle(n).length), avecPose.map(() => 1), 'écrites par le programme : elles ont la règle');
  avecPose.forEach(n => { p.sem(n).regles = []; });
  const valeursAvant = j(noms.map(n => p.sem(n).lignes));
  let r = p.ctx.plgVerifierAtelier_(p.ss);
  assert.ok(new RegExp('« PLATEAU » est écrit en gras rouge \\(règle de couleur posée dans ' + avecPose.length + ' onglet').test(r.message), r.message);
  egal(avecPose.map(n => laRegle(n).length), avecPose.map(() => 1));
  egal(j(noms.map(n => p.sem(n).lignes)), valeursAvant, 'aucune case n’a changé');
  r = p.ctx.plgVerifierAtelier_(p.ss);
  assert.ok(r.message.indexOf('PLATEAU') < 0, r.message);
});

console.log('\n' + reussis + ' test(s) réussi(s)' + (process.exitCode ? ' — DES TESTS ONT ÉCHOUÉ' : ''));

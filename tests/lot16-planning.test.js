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
    ['H-0012', 'LES TILLEULS', 'Huisseries', '2026-S47', 'à planifier', '', '', '', '', '', '', '', 'poseur01', 'cond01', '', '', 'ref-0001-aaaa', ''],
    ['A-0003', 'CHANTIER INCONNU DU PLANNING', 'Étagères', '2026-S46', 'à planifier', '', '', '', '', '', '', '', '', 'cond01', '', '', 'ref-0002-aaaa', ''],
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

console.log('Lot 16 — les règles : numéros, préfixes, types');
test('« H-0012 » s’écrit avec 4 chiffres au moins ; « H12 » est sa forme courte', () => {
  const r = R();
  egal([r.srNumero_('H', 1), r.srNumero_('A', 9999), r.srNumero_('M', 12345)], ['H-0001', 'A-9999', 'M-12345']);
  egal([r.srCourt_('H-0012'), r.srCourt_('A-9999'), r.srCourt_('M-12345'), r.srCourt_('texte')], ['H12', 'A9999', 'M12345', 'texte']);
});
test('un numéro se lit en tête de ligne, collé : « H12 », « h-12 », « H-0012 », « H12 finir » ; pas « A 12 », pas « H12b », pas « H0 »', () => {
  const r = R();
  egal(['H12', 'h-12', 'H-0012', 'H12 finir les bâtis', 'PI7'].map(t => r.srLireNumero_(t)), [{ numero: 'H-0012', reste: '' }, { numero: 'H-0012', reste: '' },
    { numero: 'H-0012', reste: '' }, { numero: 'H-0012', reste: 'finir les bâtis' }, { numero: 'PI-0007', reste: '' }]);
  egal(['A 12 étagères', 'H12b', 'H0', 'Huisseries 901', '12', 'ABCD12', 'H12é', ''].map(t => r.srLireNumero_(t)), [null, null, null, null, null, null, null, null]);
});
test('les préfixes : 1 à 3 lettres, sans doublon, « A » existe toujours ; un type au préfixe inconnu donne « A »', () => {
  const r = R();
  const p = r.srPrefixes_([['h', 'Huisseries'], ['M', 'Mobilier'], ['H', 'encore'], ['HUIS', 'trop long'], ['É', 'accent'], ['', '']]);
  egal(p.liste, [{ prefixe: 'H', libelle: 'Huisseries' }, { prefixe: 'M', libelle: 'Mobilier' }, { prefixe: 'A', libelle: 'Autres' }]);
  assert.strictEqual(p.problemes.length, 3, j(p.problemes));
  egal(r.srTypes_([['Huisseries', 'h', 'Huiss.'], ['Étagères', 'Z', ''], ['huisseries', 'M', ''], ['', 'H', '']], p.liste),
    [{ type: 'Huisseries', prefixe: 'H', abrev: 'Huiss.' }, { type: 'Étagères', prefixe: 'A', abrev: '' }]);
});
test('les valeurs proposées : 3 préfixes, une quinzaine de types, tous avec un préfixe connu et une abréviation courte', () => {
  const r = R(), prefixes = r.lire('SR_PREFIXES_DEFAUT'), types = r.lire('SR_TYPES_DEFAUT');
  egal(prefixes.map(x => x[0]), ['H', 'M', 'A']);
  assert.ok(types.length >= 12 && types.length <= 18, String(types.length));
  types.forEach(t => { assert.ok(prefixes.some(p => p[0] === t[1]), t[0]); assert.ok(t[2] && t[2].length <= 9, t[0] + ' : abréviation de 9 caractères au plus'); });
});
test('le texte court d’une case : « H12 Huiss. 901 » (numéro du chantier s’il est dans le planning, sinon le début de son nom)', () => {
  const r = R(), index = r.plIndex_([{ numero: '901', nom: 'LES TILLEULS', court: 'Tilleuls' }], ['Absent']);
  const types = [{ type: 'Huisseries', prefixe: 'H', abrev: 'Huiss.' }];
  egal(r.srTexteCase_({ numero: 'H-0012', chantier: 'Les Tilleuls', type: 'Huisseries' }, types, index), 'H12 Huiss. 901');
  egal(r.srTexteCase_({ numero: 'A-0003', chantier: 'CHANTIER INCONNU DU PLANNING', type: 'Aménagement de placard' }, types, index), 'A3 Aménagem. CHANTIER INCON');
});
test('une case d’atelier : seule une ligne qui est SEULEMENT un numéro du registre est complétée', () => {
  const r = R(), index = r.plIndex_([{ numero: '901', nom: 'LES TILLEULS' }], []), reg = { 'H-0012': { numero: 'H-0012', chantier: 'LES TILLEULS', type: 'Huisseries' } };
  egal(r.srCompleterAtelier_('h12\nRangement\nH13\nH12 finir les bâtis', reg, [], index), 'H12 Huisseri. 901\nRangement\nH13\nH12 finir les bâtis');
});

console.log('Lot 16 — les règles : le calcul des états');
const LIGNE = (numero, etat, extra) => { const l = [numero, 'LES TILLEULS', 'Huisseries', '2026-S47', etat, '', '', '', '', '', '', '', '', '', '', '', 'ref-' + numero, '']; Object.keys(extra || {}).forEach(k => { l[Number(k) - 1] = extra[k]; }); return l; };
const AUJ = '2026-11-19';
test('placée un jour à venir → « planifiée » ; aujourd’hui ou un jour passé → « en cours » ; nulle part → « à planifier »', () => {
  const r = R();
  const semaines = [{ lundi: '2026-11-16', atelier: [{ nom: 'Thomas R.', jours: ['', '', '', 'H2 Huiss. 901', 'H1 Huiss. 901\nRangement'] }, { nom: 'Paul M.', jours: ['', '', '', '', 'H1'] }] },
    { lundi: '2026-11-23', atelier: [{ nom: 'Thomas R.', jours: ['H1 suite', '', '', '', ''] }] }];
  const lignes = [LIGNE('H-0001', 'à planifier'), LIGNE('H-0002', 'à planifier'), LIGNE('H-0003', 'planifiée', { 6: 'Thomas R. : lun. 09/11', 18: '|2026-S46|' })];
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
  const r = R(), lignes = [LIGNE('H-0001', 'en cours', { 6: 'Thomas R. : lun. 02/11', 18: '|2026-S45|' })];
  const c = r.srCalculer_(lignes, {}, AUJ, '2026-S46');
  egal(c.ecritures, []);
});
test('« faite » reçoit sa date (une seule fois) et n’est plus touchée ; masquée 7 jours après ; « annulée » et « à valider » : jamais touchées', () => {
  const r = R();
  const lignes = [LIGNE('H-0001', 'faite'), LIGNE('H-0002', 'Faite', { 15: '12/11/2026' }), LIGNE('H-0003', 'faite', { 15: '2026-11-13' }), LIGNE('H-0004', 'annulée'), LIGNE('', 'à valider'), LIGNE('H-0005', 'faite', { 15: new Date(2026, 10, 1) })];
  const placements = { 'H-0001': [{ jour: '2026-11-20', nom: 'x' }], 'H-0004': [{ jour: '2026-11-20', nom: 'x' }] };
  const c = r.srCalculer_(lignes, placements, AUJ, '2026-S46');
  egal(c.ecritures, [{ ligne: 2, col: 15, valeur: AUJ, date: true }]);
  egal(c.masquer, [3, 7], 'faite le 12/11 (7 jours) et le 01/11 : masquées ; faite le 13/11 (6 jours) : pas encore');
});
test('une ligne sans numéro passée à la main en « à planifier », un numéro illisible, un numéro en double : dits, rien n’est écrit dessus', () => {
  const r = R();
  const c = r.srCalculer_([LIGNE('', 'à planifier'), LIGNE('A 12', 'à planifier'), LIGNE('H-0001', 'à planifier'), LIGNE('H1', 'à planifier'), ['', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '']], {}, AUJ, '2026-S46');
  egal(c.ecritures, []);
  assert.strictEqual(c.remarques.length, 3, j(c.remarques));
  assert.ok(/Seule l’appli donne un numéro/.test(c.remarques[0]) && /n’est pas un numéro/.test(c.remarques[1]) && /deux fois/.test(c.remarques[2]), j(c.remarques));
});
test('« Créer la semaine suivante » : la tâche qui porte un numéro de série n’est pas recopiée, les autres tâches de la case le sont', () => {
  const r = R(), index = r.plIndex_([], ['Absent']), reg = { 'H-0012': { numero: 'H-0012' } };
  const s = { lundi: '2026-11-16', pose: [{ nom: 'K', vehicule: '', jours: ['H12', '', '', '', ''], vehiculesJour: ['', '', '', '', ''] }], atelier: [{ nom: 'T', jours: ['H12 Huiss. 901\nRangement', 'H12', 'H99 autre', 'Bureau', ''] }] };
  const suivante = r.plSemaineSuivante_(s, index, l => !!r.srSerieDe_(l, reg));
  egal(suivante.atelier[0].jours, ['Rangement', '', 'H99 autre', 'Bureau', '']);
  egal(suivante.pose[0].jours[0], 'H12', 'une case de POSE n’est pas concernée');
  egal(r.plSemaineSuivante_(s, index).atelier[0].jours[0], 'H12 Huiss. 901\nRangement', 'sans le lot 16 : comme avant');
});
test('les formules d’une semaine : le code de la semaine en dur, des « ; », et rien d’autre que l’onglet SÉRIES', () => {
  const r = R(), f = r.srFormules_('2026-S48');
  egal(f.aPlanifier, '=IFNA(SORT(FILTER(\'SÉRIES\'!A2:D;\'SÉRIES\'!E2:E="à planifier";\'SÉRIES\'!D2:D<="2026-S48");4;TRUE;1;TRUE);"(aucune)")');
  egal(f.semaine, '=IFERROR(FILTER(\'SÉRIES\'!A2:F;ISNUMBER(SEARCH("|2026-S48|";\'SÉRIES\'!R2:R)));"(aucune)")');
  assert.ok(/'SÉRIES'!E2:E="faite"/.test(f.faites) && /'SÉRIES'!O2:O<=TODAY\(\)-7/.test(f.faites), f.faites);
});

console.log('Lot 16 — installer les séries dans le planning');
test('sans l’onglet SÉRIES (lot pas installé) : le planning se comporte exactement comme avant, rien n’est ajouté aux semaines', () => {
  const p = planning();
  const sh = p.ss.insertSheet('2026-S47', 0);
  p.ctx.plgEcrireSemaine_(p.ss, sh, semaine('2026-11-16'), p.ctx.plgListes_(p.ss));
  const f = p.g.onglet('PLANNING', '2026-S47'), l = f.lignes.findIndex(x => x[1] === 'Thomas R.') + 1;
  sh.getRange(l, 3).setValue('H12');
  p.ctx.onEdit({ range: sh.getRange(l, 3), source: p.ss });
  egal(f.lignes[l - 1][2], 'H12');
  assert.ok(f.lignes.every(x => x.length <= 8), 'rien au-delà de la colonne H');
  egal(p.g.journal.filter(x => x[0] === 'console'), []);
  egal(p.ctx.plgVerifierAtelier_(p.ss).ok, false);
});
test('l’installation crée SÉRIES, SÉRIES FAITES et RÉGLAGES ATELIER, pose les deux zones des semaines ; relancée, elle ne touche à rien', () => {
  const p = installe([]);
  egal(p.g.noms('PLANNING').filter(n => /SÉRIES|ATELIER/.test(n)), ['SÉRIES', 'SÉRIES FAITES', 'RÉGLAGES ATELIER']);
  egal(p.series.lignes[0], p.ctx.lire('SR_TITRES').concat(p.ctx.lire('SR_P_TITRES')));
  const re = p.g.onglet('PLANNING', 'RÉGLAGES ATELIER');
  egal(re.lignes[1].slice(0, 2), ['Environnement', 'PRODUCTION']);
  egal(re.lignes[2][1], 'https://chantiersloue.github.io/chantier-pro/series.html?nouvelle=1');
  egal(re.lignes[5].slice(0, 2), ['H', 'Huisseries']);
  egal(re.lignes[5].slice(4, 7), ['Huisseries', 'H', 'Huiss.']);
  const f = p.sem('2026-S48');
  egal(f.formules['3:10'], p.ctx.srFormules_('2026-S48').aPlanifier);
  egal(f.formules['3:17'], p.ctx.srFormules_('2026-S48').semaine);
  egal(f.lignes[1].slice(9, 13), ['N°', 'Chantier', 'Type', 'Souhaitée']);
  egal(f.regles.map(x => x.formule), ['=($M3<>"")*($M3<"2026-S48")', '=$U3="faite"']);
  egal(f.protections.map(x => [x.r, x.c, x.nr, x.nc]), [[1, 10, 3, 13]]);
  assert.ok(f.lignes.slice(3).every(l => (l || []).slice(8).every(v => v === undefined || v === '')), 'rien sous la ligne 3 à droite : la place est libre pour les formules');
  const ecritures = p.g.noms('PLANNING').map(n => p.g.onglet('PLANNING', n).ecritures);
  const bilan = p.ctx.srgInstaller_(p.ss);
  assert.ok(bilan.slice(0, 4).every(l => /^•/.test(l)), bilan.join('\n'));
  egal(p.g.noms('PLANNING').map(n => p.g.onglet('PLANNING', n).ecritures), ecritures, 'aucune écriture à la seconde installation');
});
test('un Sheet nommé « … TEST … » est installé en environnement TEST, avec le lien de la copie d’essai', () => {
  const g = creerFaux({ classeurs: { PLANNING: { nom: 'Planning Loué TEST', onglets: { 'LISTES': LISTES() } } }, actif: 'PLANNING' });
  const ctx = charger(g, ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'Affiche.gs', 'Planning.gs']);
  ctx.srgInstaller_(g.classeurs.PLANNING.api);
  const re = g.onglet('PLANNING', 'RÉGLAGES ATELIER');
  egal([re.lignes[1][1], re.lignes[2][1]], ['TEST', 'https://loue-essai.github.io/chantier-pro/series.html?nouvelle=1']);
});
test('les 8 colonnes du planning ne changent pas : la semaine relue est la même avec ou sans les séries, et « Vérifier la semaine » garde les zones', () => {
  const p = installe();
  const sh = p.ss.getSheetByName('2026-S47');
  const avant = j(p.ctx.plgLireSemaine_(sh));
  p.ss.setActiveSheet(sh);
  p.ctx.plgVerifier_(p.ss);
  egal(j(p.ctx.plgLireSemaine_(sh)), avant);
  egal(p.sem('2026-S47').formules['3:10'], p.ctx.srFormules_('2026-S47').aPlanifier);
  egal(p.sem('2026-S47').regles.length, 2, 'les mises en forme ne sont pas posées deux fois');
  egal(p.sem('2026-S47').protections.length, 1);
});
test('une formule effacée ou écrasée est reposée par « Vérifier l’atelier »', () => {
  const p = installe();
  p.ss.getSheetByName('2026-S48').getRange(3, 10).setValue('oups');
  const r = p.ctx.plgVerifierAtelier_(p.ss);
  egal(r.posees, 1);
  egal(p.sem('2026-S48').lignes[2][9], p.ctx.srFormules_('2026-S48').aPlanifier);
  assert.ok(!/SÉRIES FAITES/.test(r.message), 'la formule des séries faites, intacte, n’est pas signalée : ' + r.message);
  // la formule de l'onglet des séries faites, cassée par une colonne supprimée (« #REF! ») : remise, et dite
  const fa = p.ss.getSheetByName('SÉRIES FAITES');
  fa.getRange(2, 1).setFormula('=IFERROR(FILTER(#REF!;#REF!="faite");"")');
  const r2 = p.ctx.plgVerifierAtelier_(p.ss);
  assert.ok(/sa formule avait été effacée ou cassée ; elle est remise/.test(r2.message), r2.message);
  egal(String(fa.getRange(2, 1).getFormula()).replace(/[;,]/g, ';'), p.ctx.srFormules_('').faites.replace(/[;,]/g, ';'));
});

console.log('Lot 16 — placer une série, et le calcul des états dans le Sheet');
test('taper « h12 » dans la case d’un gars d’atelier : le texte court s’écrit, la série devient « planifiée », « Prévu » et la semaine sont notés', () => {
  const p = installe();
  egal(p.taper('2026-S48', 'Thomas R.', 1, 'h12'), 'H12 Huiss. 901');
  egal(p.serie('H-0012').slice(4, 6), ['planifiée', 'Thomas R. : mar. 24/11']);
  egal(p.serie('H-0012')[17], '|2026-S48|');
  egal(p.serie('A-0003')[4], 'à planifier');
  egal(p.series.lignes[3][4], 'à valider', 'la demande sans numéro n’est pas touchée');
});
test('placée aujourd’hui → « en cours » ; retirée ensuite : elle reste « en cours »', () => {
  const p = installe();
  p.taper('2026-S47', 'Paul M.', 3, 'A3');
  egal(p.serie('A-0003')[4], 'en cours');
  egal(p.sem('2026-S47').lignes[p.ligneDe('2026-S47', 'Paul M.') - 1][5], 'A3 Étag. CHANTIER INCON');
  p.taper('2026-S47', 'Paul M.', 3, '');
  egal(p.serie('A-0003').slice(4, 6), ['en cours', 'Paul M. : jeu. 19/11']);
});
test('placée un jour à venir puis retirée : elle redevient « à planifier » ; une case avec un texte libre n’est pas réécrite', () => {
  const p = installe();
  p.taper('2026-S48', 'Thomas R.', 0, 'H12');
  egal(p.taper('2026-S48', 'Thomas R.', 0, 'Rangement de l’atelier'), 'Rangement de l’atelier');
  egal(p.serie('H-0012').slice(4, 6), ['à planifier', '']);
  egal(p.serie('H-0012')[17], '');
  egal(p.taper('2026-S48', 'Thomas R.', 2, 'H99'), 'H99', 'un numéro qui n’est pas dans le registre reste tel quel');
});
test('un gros collage (plus de 300 cases) n’est pas complété, mais le calcul des états le voit quand même', () => {
  const p = installe();
  const sh = p.ss.getSheetByName('2026-S48'), l = p.ligneDe('2026-S48', 'Thomas R.');
  sh.getRange(l, 3).setValue('H12');
  p.ctx.plgSurEdition_(p.ss, sh, { getRow: () => 1, getColumn: () => 1, getNumRows: () => 100, getNumColumns: () => 8 });
  egal(p.sem('2026-S48').lignes[l - 1][2], 'H12');
  egal(p.serie('H-0012')[4], 'planifiée');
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
  const le = p.serie('H-0012')[14];
  egal([le.getFullYear(), le.getMonth() + 1, le.getDate()], [2026, 11, 19]);
  egal(p.serie('H-0012')[6], 'Thomas R.', '« Opérateur » n’est jamais touché');
});
test('« Vérifier l’atelier » masque les séries faites depuis 7 jours (rien n’est déplacé ni supprimé) et dit ce qui est à regarder', () => {
  const p = installe();
  p.series.lignes[1][4] = 'faite'; p.series.lignes[1][14] = new Date(2026, 10, 10);
  p.series.lignes.push(['', 'LES LILAS', 'Socles', '2026-S47', 'à planifier', '', '', '', '', '', '', '', '', '', '', '', '', '']);
  const avant = j(p.series.lignes.map(l => l[16]));
  const r = p.ctx.plgVerifierAtelier_(p.ss);
  egal(p.series.masquees, { 2: true });
  egal(j(p.series.lignes.map(l => l[16])), avant, 'les lignes sont restées à leur place');
  assert.ok(r.remarques.some(x => /sans numéro/.test(x)), j(r.remarques));
  // la série repasse « en cours » à la main : sa ligne est de nouveau visible au passage suivant
  p.series.lignes[1][4] = 'en cours';
  p.ctx.plgVerifierAtelier_(p.ss);
  egal(p.series.masquees, {});
});
test('le registre a bougé pendant le calcul (un tri, une ligne ajoutée par l’appli) : rien n’est écrit cette fois', () => {
  const p = installe();
  const sh = p.ss.getSheetByName('2026-S48'), l = p.ligneDe('2026-S48', 'Thomas R.');
  sh.getRange(l, 3).setValue('H12 Huiss. 901');
  // le faux Google trie le registre entre la lecture et l'écriture
  const vrai = p.ctx.srCalculer_;
  p.ctx.srCalculer_ = (...a) => { const r = vrai(...a); p.series.lignes.splice(1, 2, p.series.lignes[2], p.series.lignes[1]); return r; };
  const r = p.ctx.srgCalculer_(p.ss, AUJ);
  egal(r.ecrites, 0);
  assert.ok(/a bougé/.test(r.remarques[0]), j(r.remarques));
  p.ctx.srCalculer_ = vrai;
  egal(p.ctx.srgCalculer_(p.ss, AUJ).ecrites > 0, true, 'le calcul suivant rattrape');
  egal(p.serie('H-0012')[4], 'planifiée');
});
test('un onglet de semaine illisible est sauté et signalé, les autres sont comptés', () => {
  const p = installe();
  p.taper('2026-S48', 'Thomas R.', 0, 'H12');
  p.sem('2026-S47').lignes[0][7] = '';
  const r = p.ctx.srgCalculer_(p.ss, AUJ);
  assert.ok(r.remarques.some(x => /2026-S47/.test(x) && /pas lisible/.test(x)), j(r.remarques));
  egal(p.serie('H-0012')[4], 'planifiée');
});
test('« Créer la semaine suivante » ne recopie pas la série, et la nouvelle semaine a ses deux zones', () => {
  const p = installe();
  p.taper('2026-S48', 'Thomas R.', 0, 'H12');
  p.taper('2026-S48', 'Thomas R.', 1, 'Rangement');
  p.ss.setActiveSheet(p.ss.getSheetByName('2026-S48'));
  const r = p.ctx.plgCreerSuivante_(p.ss);
  egal(r.nom, '2026-S49');
  const f = p.sem('2026-S49'), l = f.lignes.findIndex(x => x[1] === 'Thomas R.');
  egal(f.lignes[l].slice(2, 4), ['', 'Rangement']);
  egal(f.formules['3:17'], p.ctx.srFormules_('2026-S49').semaine);
  assert.ok(/se replacent à la main/.test(r.message));
});

console.log('Lot 16 — la nuit (programme de publication), et les garde-fous');
test('le passage de nuit refait le même calcul et masque les séries faites ; sans SÉRIES, il dit « pas installées »', () => {
  const p = installe(null, ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'Affiche.gs', 'Planning.gs', 'Publication.gs']), ctx = p.ctx;
  p.g.proprietes.PLANNING_ID = 'PLANNING';
  const sh = p.ss.getSheetByName('2026-S47');
  sh.getRange(p.ligneDe('2026-S47', 'Thomas R.'), 3).setValue('H12 Huiss. 901');   // lundi 16/11 : un jour passé, écrit sans frappe (collage)
  p.series.lignes[2][4] = 'faite'; p.series.lignes[2][14] = new Date(2026, 10, 2);
  const bilan = ctx.pubNuit_();
  assert.ok(/séries d’atelier : \d+ cellule\(s\), 1 masquée\(s\)/.test(bilan), bilan);
  egal(p.serie('H-0012')[4], 'en cours');
  egal(p.series.masquees, { 3: true });
  const sans = planning(['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'Affiche.gs', 'Publication.gs']);
  sans.g.proprietes.PLANNING_ID = 'PLANNING';
  assert.ok(/séries d’atelier : pas installées/.test(sans.ctx.pubNuit_()));
});
test('aucun programme du planning ne déplace ni ne supprime une ligne de SÉRIES (ni deleteRow, ni sort, ni moveRows dans Series.gs)', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'planning', 'Series.gs'), 'utf8').replace(/\/\/.*$/gm, '');
  ['deleteRow', 'deleteRows', '.sort(', 'moveRows', 'insertRow', 'clearContent', '.clear('].forEach(m => {
    const n = code.split(m).length - 1;
    assert.ok(m === '.sort(' ? n <= 4 : n === 0, m + ' dans Series.gs (' + n + ')');   // « .sort( » : seulement des tableaux en mémoire
  });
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

console.log('\n' + reussis + ' test(s) réussi(s)' + (process.exitCode ? ' — DES TESTS ONT ÉCHOUÉ' : ''));

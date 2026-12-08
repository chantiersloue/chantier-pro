// Tests du lot 16 C — les COMMANDES D'ATELIER reliées aux séries (planning/Commandes.gs, Planning.gs, Publication.gs) :
//   node tests/lot16c-commandes.test.js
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
const FICHIERS = ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Affiche.gs', 'Planning.gs'];
const AUJ = '2026-11-19';   // « aujourd'hui » du faux Google : jeudi 19/11/2026 (semaine 2026-S47, lundi 16/11)
const LISTES = () => [
  ['N°', 'Chantier', 'Nom court (affiche)', 'Liste de saisie', '', 'Véhicule', 'Couleur', '', 'Autres cas', '', 'Tâches', '', 'Liste des chantiers', 'jamais mise à jour'],
  ['901', 'LES TILLEULS', 'Tilleuls', '', '', 'Plateau 1', '#FFE0B2', '', 'Absent', '', 'Huisseries', '', 'Mettre à jour maintenant', false],
  ['903', 'LES LILAS', '', '', '', 'Fourgon 2', '#C8E6C9', '', 'Congés', '', 'Placards', '', '', ''],
];
const SALARIES = () => [['Nom', 'Équipe', 'Véhicule habituel', 'Compte de l’appli'], ['Kévin L.', 'Pose', 'Plateau 1', 'poseur01']];
const semaine = lundi => ({ lundi: lundi, publier: false, etat: '',
  pose: [{ nom: 'Kévin L.', vehicule: 'Plateau 1', jours: ['901 LES TILLEULS', '', '', '', ''], vehiculesJour: ['', '', '', '', ''] }],
  atelier: [{ nom: 'Paul M.', jours: ['', '', '', '', ''] }, { nom: 'Thomas R.', jours: ['', '', '', '', ''] }] });
const serie = (numero, chantier, type, souhaitee, etat) => [numero, chantier, type, souhaitee, etat || 'à planifier', '', '', '', '', '', '', '', 'poseur01', 'cond01', '', '', 'ref-' + (numero || 'sans') + '-aaaa', ''];
const SERIES = () => [
  serie('H-0012', 'LES TILLEULS', 'Huisseries', '2026-S48'),
  serie('H-0013', 'LES TILLEULS', 'Huisseries', '2026-S50'),
  serie('A-0003', 'LES LILAS', 'Portes vitrées', '2026-S49'),
  serie('A-0004', 'LES LILAS', 'Étagères', '2026-S49'),
  serie('A-0005', 'LES LILAS', 'Châssis vitrés', '2026-S46', 'faite'),
  serie('', 'LES LILAS', 'Huisseries', '2026-S48', 'à valider'),
];
// Un planning avec deux semaines (S47, S48), les séries installées et six séries dans le registre ; commandes : installées ou non
function planning(options) {
  const o = options || {};
  const g = creerFaux({ classeurs: { PLANNING: { nom: 'Planning Loué', onglets: { 'LISTES': LISTES(), 'SALARIÉS': SALARIES() } } }, actif: 'PLANNING' });
  const ctx = charger(g, o.fichiers || FICHIERS), ss = g.classeurs.PLANNING.api;
  const p = { g: g, ctx: ctx, ss: ss };
  if (!o.sansSemaines) ['2026-S47', '2026-S48'].forEach((nom, i) => ctx.plgEcrireSemaine_(ss, ss.insertSheet(nom, 0), semaine(i ? '2026-11-23' : '2026-11-16'), ctx.plgListes_(ss)));
  if (o.sansSeries) return p;
  ctx.srgInstaller_(ss);
  p.series = g.onglet('PLANNING', 'SÉRIES');
  (o.series || SERIES()).forEach(l => p.series.lignes.push(l.slice()));
  p.serie = numero => p.series.lignes.filter(l => l[0] === numero)[0];
  p.sem = nom => g.onglet('PLANNING', nom);
  if (o.sansCommandes) return p;
  p.bilan = ctx.cdgInstaller_(ss, AUJ);
  p.cde = g.onglet('PLANNING', 'COMMANDES');
  p.sh = ss.getSheetByName('COMMANDES');
  // Une frappe dans COMMANDES (ligne, colonne, valeur) : comme Franck, puis le programme réagit
  p.taper = (ligne, col, valeur) => { p.sh.getRange(ligne, col).setValue(valeur); ctx.onEdit({ range: p.sh.getRange(ligne, col), source: ss }); return p.cde.lignes[ligne - 1]; };
  // Une ligne écrite sans frappe (collage) : [séries, chantier, objet, fournisseur, n°, commandée le, livraison, reçu, reçue le, BL, annulée, remarque]
  p.coller = (ligne, valeurs) => valeurs.forEach((v, k) => { if (v !== undefined) p.cde.lignes[ligne - 1][k] = v; });
  p.calculer = options2 => ctx.cdgCalculer_(ss, AUJ, options2);
  // Placer une série dans une case d'atelier (la frappe relance les deux calculs)
  p.placer = (nomSemaine, gars, jour, texte) => {
    const sh = ss.getSheetByName(nomSemaine), l = p.sem(nomSemaine).lignes.findIndex(x => x[1] === gars && x[7] === 'A') + 1;
    sh.getRange(l, 3 + jour).setValue(texte); ctx.onEdit({ range: sh.getRange(l, 3 + jour), source: ss });
  };
  return p;
}
const jour = d => (d && typeof d.getFullYear === 'function' ? d.getFullYear() + '-' + String(d.getMonth() + 101).slice(1) + '-' + String(d.getDate() + 100).slice(1) : d);
const R = (() => { const g = creerFaux({ classeurs: { P: { onglets: {} } }, actif: 'P' }); return charger(g, ['Regles.gs', 'Series.gs', 'Commandes.gs']); })();

console.log('Lot 16 C — les règles : numéros, semaine de l’ARC, états');
test('les numéros de série d’une case : un, plusieurs, écrits court, en double, illisibles', () => {
  egal(R.cdSeries_('h12'), { numeros: ['H-0012'], illisibles: [] });
  egal(R.cdSeries_('H12 h13, A-0044 ; H-0012'), { numeros: ['H-0012', 'H-0013', 'A-0044'], illisibles: [] });
  egal(R.cdSeries_('H12 et stock'), { numeros: ['H-0012'], illisibles: ['et', 'stock'] });
  egal(R.cdSeries_(''), { numeros: [], illisibles: [] });
  egal(R.cdCles_(['H-0012', 'H-0013']), '|H-0012|H-0013|');
  egal(R.cdCles_([]), '');
});
test('la semaine de l’ARC tapée court : l’année est déduite de la date de commande (8 semaines avant, 43 après)', () => {
  egal(R.cdSemaine_('2', '2026-12-07'), { code: '2027-S02' });
  egal(R.cdSemaine_('S2', '2026-12-07'), { code: '2027-S02' });
  egal(R.cdSemaine_('s02', '2026-12-07'), { code: '2027-S02' });
  egal(R.cdSemaine_('51', '2026-11-30'), { code: '2026-S51' });
  egal(R.cdSemaine_('45', '2026-12-07'), { code: '2026-S45' }, 'cinq semaines avant la commande : saisie après coup, même année');
  egal(R.cdSemaine_('40', '2026-12-07'), { code: '2027-S40' }, 'dix semaines avant : c’est l’an prochain');
  egal(R.cdSemaine_('53', '2026-12-07'), { code: '2026-S53' }, '2026 a une semaine 53');
  egal(R.cdSemaine_(2, '2026-12-07'), { code: '2027-S02' }, 'un nombre (case qui n’est pas au format texte)');
  egal(R.cdSemaine_('', '2026-12-07'), { code: '' });
});
test('la semaine écrite en entier ou comme un jour est gardée ; impossible ou incohérente : signalée, jamais devinée', () => {
  egal(R.cdSemaine_('2027-S02', '2026-12-07'), { code: '2027-S02' });
  egal(R.cdSemaine_('2027 s2', '2026-12-07'), { code: '2027-S02' });
  egal(R.cdSemaine_('15/01/2027', '2026-12-07'), { code: '2027-S02' });
  egal(R.cdSemaine_(new Date(2027, 0, 15), '2026-12-07'), { code: '2027-S02' });
  egal(R.cdSemaine_('53', '2027-06-01'), { erreur: true }, 'ni 2027 ni 2028 n’ont de semaine 53');
  egal(R.cdSemaine_('2025-S53', '2026-12-07'), { erreur: true });
  egal(R.cdSemaine_('2030-S02', '2026-12-07'), { erreur: true }, 'trois ans plus tard');
  egal(R.cdSemaine_('2026-S20', '2026-12-07'), { erreur: true }, 'six mois avant la commande');
  egal(R.cdSemaine_('fin janvier', '2026-12-07'), { erreur: true });
  egal(R.cdSemaine_('0', '2026-12-07'), { erreur: true });
});
test('5 jours du lundi au vendredi (les samedis et dimanches ne comptent pas, les fériés ne sont pas retirés)', () => {
  egal(R.cdJoursOuvres_('2026-11-30', '2026-12-07'), 5);
  egal(R.cdJoursOuvres_('2026-12-04', '2026-12-07'), 1);
  egal(R.cdJoursOuvres_('2026-12-05', '2026-12-06'), 0);
  egal(R.cdJoursOuvres_('2026-12-07', '2026-12-07'), 0);
  egal(R.cdJoursOuvres_('2026-01-05', '2026-12-07'), 99);
});
test('les états, en mots fixes : annulée, reçue (la case fait foi), semaine à vérifier, en retard, attendue, ARC manquant, commandée', () => {
  const e = (c, auj) => R.cdEtat_(Object.assign({ annulee: false, recu: false, semaine: { code: '' }, commandeeLe: '2026-11-12' }, c), auj || AUJ);
  egal(e({ annulee: true, recu: true }), 'annulée');
  egal(e({ recu: true, semaine: { erreur: true } }), 'reçue');
  egal(e({ semaine: { erreur: true } }), 'semaine à vérifier');
  egal(e({ semaine: { code: '2026-S46' } }), 'en retard');
  egal(e({ semaine: { code: '2026-S47' } }), 'attendue', 'le vendredi de la semaine n’est pas passé');
  egal(e({ semaine: { code: '2026-S47' } }, '2026-11-21'), 'en retard', 'le samedi : le vendredi est passé');
  egal(e({}), 'ARC manquant', 'commandée le jeudi 12, on est le jeudi 19 : 5 jours');
  egal(e({ commandeeLe: '2026-11-13' }), 'commandée', '4 jours seulement');
  egal(e({ commandeeLe: '' }), 'commandée');
});
test('le rappel court d’une série : la commande la plus inquiétante, « ⚠ » si la série est placée trop tôt', () => {
  const a = (c, prochaine, finie) => R.cdAffichage_(c, prochaine || '', !!finie);
  egal(a([]), '');
  egal(a([{ etat: 'attendue', code: '2027-S02' }]), '▸ attendue S02');
  egal(a([{ etat: 'attendue', code: '2027-S02' }], '2026-S50'), '⚠ attendue S02', 'placée avant la livraison');
  egal(a([{ etat: 'attendue', code: '2026-S50' }], '2026-S50'), '▸ attendue S50', 'placée la semaine même de la livraison : pas d’alerte');
  egal(a([{ etat: 'attendue', code: '2026-S49' }, { etat: 'attendue', code: '2027-S02' }], '2026-S50'), '⚠ attendue S02', 'deux commandes : la plus tardive');
  egal(a([{ etat: 'reçue', code: '2026-S45' }, { etat: 'ARC manquant', code: '' }], '2026-S50'), '⚠ ARC manquant');
  egal(a([{ etat: 'en retard', code: '2026-S46' }]), '▸ en retard S46', 'pas placée : pas de ⚠');
  egal(a([{ etat: 'en retard', code: '2026-S46' }], '2026-S48'), '⚠ en retard S46');
  egal(a([{ etat: 'commandée', code: '' }], '2026-S48', true), '▸ commandée', 'série faite : plus d’alerte');
  egal(a([{ etat: 'reçue', code: '2026-S45' }], '2026-S48'), '▸ reçue');
  egal([R.cdEstAffichage_('▸ reçue'), R.cdEstAffichage_('⚠ ARC manquant'), R.cdEstAffichage_('sans'), R.cdEstAffichage_('reçue'), R.cdEstAffichage_('')], [true, true, false, false, false],
    'un mot tapé par Franck, même « reçue », n’est pas un texte du programme');
});
test('les formules : IFNA et non IFERROR, ni { } ni QUERY ; à commander = aucune ligne de COMMANDES non annulée pour ce numéro et cet objet', () => {
  const f = R.cdFormules_();
  [f.portes, f.vitrage, f.recevoir, f.recues].forEach(t => { assert.ok(/^=IFNA\(/.test(t) && !/[{}]|QUERY|IFERROR/.test(t), t); });
  assert.ok(f.portes.indexOf("COUNTIFS('COMMANDES'!$N$2:$N;\"*|\"&'SÉRIES'!A2:A&\"|*\";'COMMANDES'!$C$2:$C;\"Portes\";'COMMANDES'!$M$2:$M;\"<>annulée\")=0") > -1, f.portes);
  assert.ok(f.portes.indexOf("COUNTIFS('RÉGLAGES ATELIER'!$E$6:$E$65;'SÉRIES'!C2:C;'RÉGLAGES ATELIER'!$H$6:$H$65;TRUE)>0") > -1, f.portes);
  assert.ok(f.portes.indexOf("'SÉRIES'!J2:J<>\"sans\"") > -1 && f.vitrage.indexOf("'SÉRIES'!K2:K<>\"sans\"") > -1 && f.vitrage.indexOf('$I$6:$I$65') > -1 && f.vitrage.indexOf('"Vitrage"') > -1);
  ['à valider', 'faite', 'annulée'].forEach(e => assert.ok(f.portes.indexOf("'SÉRIES'!E2:E<>\"" + e + '"') > -1, e));
  assert.ok(/;4;TRUE\);1;2;3;4;6;16\);"\(aucune\)"\)$/.test(f.portes), 'triée par semaine souhaitée ; N°, Chantier, Type, Souhaitée, Prévu, Remarque');
  assert.ok(/;7;TRUE\);1;2;3;4;5;6;7;13;12\)/.test(f.recevoir) && f.recevoir.indexOf('<>"reçue"') > -1 && f.recevoir.indexOf('<>"annulée"') > -1, f.recevoir);
  assert.ok(/="reçue"\);9;FALSE\)/.test(f.recues), f.recues);
  egal(f.calcul, '="Dernier calcul des états : "&\'COMMANDES\'!P1');
  egal(f.semaine('2026-S48'), '=IFERROR(FILTER(\'SÉRIES\'!J2:K;ISNUMBER(SEARCH("|2026-S48|";\'SÉRIES\'!R2:R)));"")');
});

console.log('Lot 16 C — l’installation');
test('quatre onglets créés (CDE EN ATTENTE juste avant COMMANDES), les règles cochées d’après le nom du type, les semaines complétées', () => {
  const p = planning();
  egal(p.g.noms('PLANNING').slice(-4), ['CDE EN ATTENTE', 'COMMANDES', 'CDE À RECEVOIR', 'CDE REÇUES']);
  egal(p.cde.lignes[0].slice(0, 14), p.ctx.lire('CD_TITRES'));
  egal(p.cde.lignes[0].slice(14, 16)[0], 'Dernier calcul');
  assert.ok(/^19\/11\/2026 à \d\d h \d\d$/.test(p.cde.lignes[0][15]), p.cde.lignes[0][15]);
  egal([p.cde.cases['2:8'], p.cde.cases['2:11'], p.cde.cases['1000:8'], p.cde.cases['2:9']], [true, true, true, undefined], 'cases à cocher : Reçu et Annulée');
  egal(p.cde.regles.length, 4);
  const re = p.g.onglet('PLANNING', 'RÉGLAGES ATELIER'), regle = type => { const l = re.lignes.filter(x => x[4] === type)[0]; return [l[7], l[8]]; };
  egal(re.lignes[4].slice(7, 9), ['Commande de portes', 'Commande de vitrage']);
  egal([regle('Huisseries'), regle('Portes intérieures / blocs-portes'), regle('Portes vitrées'), regle('Châssis vitrés'), regle('Étagères'), regle('Mobilier')],
    [[true, false], [true, false], [true, true], [false, true], [false, false], [false, false]]);
  const f = p.ctx.cdFormules_(), at = p.g.onglet('PLANNING', 'CDE EN ATTENTE');
  egal([at.formules['1:1'], at.formules['4:1'], at.formules['4:8']], [f.calcul, f.portes, f.vitrage]);
  egal(at.lignes[2].slice(0, 6), ['N°', 'Chantier', 'Type', 'Souhaitée', 'Prévu', 'Remarque']);
  egal(at.lignes[2].slice(7, 13), ['N°', 'Chantier', 'Type', 'Souhaitée', 'Prévu', 'Remarque']);
  egal(p.g.onglet('PLANNING', 'CDE À RECEVOIR').formules['4:1'], f.recevoir);
  egal(p.g.onglet('PLANNING', 'CDE REÇUES').formules['4:1'], f.recues);
  egal(p.sem('2026-S48').lignes[1].slice(20, 22), ['Cde portes', 'Cde vitrage']);
  egal(p.sem('2026-S48').formules['3:21'], f.semaine('2026-S48'));
  egal(p.sem('2026-S48').formules['3:15'], p.ctx.srFormules_('2026-S48').semaine, 'la zone des séries n’a pas bougé');
  assert.ok(p.series.regles.some(r => r.formule === '=LEFT(J2)="⚠"'), j(p.series.regles.map(r => r.formule)));
  assert.ok(/Premier calcul fait : à commander — portes : H-0012, H-0013, A-0003 ; vitrages : A-0003\./.test(p.bilan.join('\n')), p.bilan.join('\n'));
});
test('relancée : rien n’est touché (aucune écriture hors de l’heure du calcul, règles non doublées, cases des types gardées)', () => {
  const p = planning(), re = p.g.onglet('PLANNING', 'RÉGLAGES ATELIER'), huisseries = re.lignes.filter(x => x[4] === 'Huisseries')[0];
  huisseries[7] = false;   // Franck a décoché
  const avant = p.g.noms('PLANNING').filter(n => n !== 'COMMANDES').map(n => p.g.onglet('PLANNING', n).ecritures), regles = [p.cde.regles.length, p.series.regles.length, p.sem('2026-S48').regles.length];
  const bilan = p.ctx.cdgInstaller_(p.ss, AUJ);
  egal(bilan.filter(l => /^•/.test(l)).length, bilan.length, bilan.join('\n'));
  egal(p.g.noms('PLANNING').filter(n => n !== 'COMMANDES').map(n => p.g.onglet('PLANNING', n).ecritures), avant);
  egal([p.cde.regles.length, p.series.regles.length, p.sem('2026-S48').regles.length], regles);
  egal(huisseries[7], false);
});
test('un onglet « COMMANDES » qui existe déjà avec d’autres titres n’est pas celui du programme : on s’arrête, rien n’est créé ni calculé', () => {
  const p = planning({ sansCommandes: true });
  const autre = p.ss.insertSheet('COMMANDES', 0);
  autre.getRange(1, 1, 2, 3).setValues([['Fournisseur', 'Montant', 'Date'], ['FOURNISSEUR A', 1200, '']]);
  const noms = p.g.noms('PLANNING'), ecritures = p.g.onglet('PLANNING', 'COMMANDES').ecritures;
  const bilan = p.ctx.cdgInstaller_(p.ss, AUJ);
  assert.ok(bilan.length === 1 && /ce n’est pas celui du programme/.test(bilan[0]) && /Rien n’a été fait/.test(bilan[0]), j(bilan));
  egal(p.g.noms('PLANNING'), noms);
  autre.getRange(2, 1).setValue('h12'); p.ctx.onEdit({ range: autre.getRange(2, 1), source: p.ss });
  egal(p.g.onglet('PLANNING', 'COMMANDES').lignes[1], ['h12', 1200, ''], 'une frappe dans cet onglet n’est pas complétée');
  egal(p.g.onglet('PLANNING', 'COMMANDES').ecritures, ecritures + 1);
  egal(p.ctx.cdgCalculer_(p.ss, AUJ), null);
});
test('sans les séries d’atelier : l’installation des commandes refuse, et le dit', () => {
  const p = planning({ sansSeries: true });
  const noms = p.g.noms('PLANNING');
  assert.ok(/lance d’abord « Installer les séries d’atelier »/.test(p.ctx.cdgInstaller_(p.ss, AUJ)[0]));
  egal(p.g.noms('PLANNING'), noms);
});
test('pas installé = rien ne change : « Vérifier l’atelier », l’ouverture et les frappes d’atelier marchent comme avant', () => {
  const p = planning({ sansCommandes: true });
  p.ctx.onOpen();
  const r = p.ctx.plgVerifierAtelier_(p.ss);
  egal([r.ok, r.commandes], [true, null]);
  assert.ok(!/ommandes/.test(r.message), r.message);
  egal(p.sem('2026-S48').formules['3:21'], undefined, 'pas de colonnes de commande dans les semaines');
  egal(p.serie('H-0012').slice(9, 11), ['', '']);
});

console.log('Lot 16 C — la frappe dans COMMANDES');
test('« h12 » → « H-0012 », le chantier de la série, l’objet proposé, l’état ; le n° de commande pose la date ; « 2 » → « 2027-S02 »', () => {
  const p = planning();
  let l = p.taper(2, 1, 'h12');
  egal(l.slice(0, 3).concat(l.slice(12, 14)), ['H-0012', 'LES TILLEULS', 'Portes', 'commandée', '|H-0012|']);
  egal(l[5] || '', '', 'pas de date tant qu’il n’y a pas de n° de commande');
  l = p.taper(2, 5, '4500123');
  egal([jour(l[5]), l[12]], [AUJ, 'commandée']);
  l = p.taper(2, 7, '2');
  egal([l[6], l[12]], ['2027-S02', 'attendue']);
  egal(p.serie('H-0012')[9], '▸ attendue S02', 'le rappel dans SÉRIES');
  egal(p.calculer().aCommander, { Portes: ['H-0013', 'A-0003'], Vitrage: ['A-0003'] }, 'H-0012 n’est plus à commander');
  egal(p.calculer().ecrites, 0, 'un second calcul n’écrit rien');
});
test('une commande pour plusieurs séries ; un type qui demande portes ET vitrage : l’objet est à choisir ; hors série : rien n’est complété', () => {
  const p = planning();
  let l = p.taper(2, 1, 'H12 h13');
  egal([l[0], l[1], l[2], l[13]], ['H-0012 H-0013', 'LES TILLEULS', 'Portes', '|H-0012|H-0013|']);
  l = p.taper(3, 1, 'a3');
  egal([l[0], l[1], l[2] || ''], ['A-0003', 'LES LILAS', '']);
  let r = p.calculer();
  assert.ok(r.remarques.some(x => /ligne 3 : l’objet est à choisir/.test(x)), j(r.remarques));
  egal(r.aCommander, { Portes: ['A-0003'], Vitrage: ['A-0003'] }, 'sans objet, la série reste à commander');
  l = p.taper(3, 3, 'vitrages');
  egal(l[2], 'Vitrage');
  egal(p.calculer().aCommander, { Portes: ['A-0003'], Vitrage: [] });
  l = p.taper(4, 4, 'FOURNISSEUR C'); l = p.taper(4, 2, 'CHANTIER ESSAI 4');
  egal([l[0] || '', l[1], l[2] || '', l[12], l[13] || ''], ['', 'CHANTIER ESSAI 4', '', 'commandée', '']);
  l = p.taper(5, 1, 'H12 A4');
  egal(l[1], 'LES TILLEULS + LES LILAS', 'deux chantiers : les deux noms');
});
test('une date n’est écrite que si la case est vide : « Commandée le » et « Reçue le » corrigées à la main ne sont jamais écrasées', () => {
  const p = planning();
  p.taper(2, 1, 'H12');
  p.cde.lignes[1][5] = new Date(2026, 10, 2);              // Franck a écrit la vraie date avant le n° de commande
  let l = p.taper(2, 5, '4500123');
  egal(jour(l[5]), '2026-11-02');
  p.cde.lignes[1][8] = new Date(2026, 10, 17);             // la marchandise est arrivée avant-hier
  l = p.taper(2, 8, true);
  egal([jour(l[8]), l[12]], ['2026-11-17', 'reçue']);
  l = p.taper(3, 5, 'V-2291'); l = p.taper(3, 8, true);
  egal([jour(l[5]), jour(l[8]), l[12]], [AUJ, AUJ, 'reçue'], 'cases vides : la date du jour');
});
test('« Reçu » décoché à la main : la date de réception s’efface ; aucun autre calcul n’efface une date', () => {
  const p = planning();
  p.taper(2, 1, 'H12'); p.taper(2, 5, '4500123'); p.taper(2, 8, true);
  egal(p.serie('H-0012')[9], '▸ reçue');
  let l = p.taper(2, 8, false);
  egal([l[8], l[12]], ['', 'commandée']);
  // une ligne collée : pas reçue, mais une date de réception écrite (une erreur de collage) : le calcul ne l'efface pas
  p.coller(3, ['H13', '', 'Portes', 'FOURNISSEUR A', '4500131', new Date(2026, 10, 16), '51', false, new Date(2026, 10, 18)]);
  p.calculer(); p.ctx.plgVerifierAtelier_(p.ss);
  l = p.cde.lignes[2];
  egal([l[0], jour(l[5]), l[6], jour(l[8]), l[12]], ['H-0013', '2026-11-16', '2026-S51', '2026-11-18', 'attendue']);
  // une frappe dans une AUTRE colonne de la même ligne ne l'efface pas non plus
  l = p.taper(3, 10, 'BL 778');
  egal(jour(l[8]), '2026-11-18');
});
test('ARC manquant après 5 jours, en retard quand le vendredi est passé, semaine incohérente signalée et laissée telle quelle', () => {
  const p = planning();
  p.coller(2, ['H12', '', 'Portes', 'FOURNISSEUR A', '4500123', new Date(2026, 10, 12)]);
  p.coller(3, ['H13', '', 'Portes', 'FOURNISSEUR A', '4500124', new Date(2026, 10, 13)]);
  p.coller(4, ['A3', '', 'Portes', 'FOURNISSEUR A', '4500125', new Date(2026, 10, 2), '46']);
  p.coller(5, ['A3', '', 'Vitrage', 'FOURNISSEUR B', 'V-2250', new Date(2026, 10, 2), 'fin janvier']);
  p.coller(6, ['A4', '', 'Autre', 'FOURNISSEUR C', 'Q-18', '12 novembre']);
  const r = p.calculer();
  egal([2, 3, 4, 5, 6].map(n => p.cde.lignes[n - 1][12]), ['ARC manquant', 'commandée', 'en retard', 'semaine à vérifier', 'commandée']);
  egal([p.cde.lignes[3][6], p.cde.lignes[4][6]], ['2026-S46', 'fin janvier']);
  egal(r.bilan, { retard: ['n° 4500125 (S46)'], arc: ['n° 4500123'], semaine: ['ligne 5'], nb: 5 });
  assert.ok(r.remarques.some(x => /ligne 6 : la date « Commandée le » n’est pas lisible/.test(x)), j(r.remarques));
  egal(p.cde.lignes[5][5], '12 novembre', 'une date illisible n’est pas remplacée');
  egal([p.serie('H-0012')[9], p.serie('H-0013')[9], p.serie('A-0003')[9], p.serie('A-0003')[10]], ['▸ ARC manquant', '▸ commandée', '▸ en retard S46', '▸ semaine à vérifier']);
});
test('une commande annulée : la ligne reste, la série redevient « à commander », son rappel s’efface', () => {
  const p = planning();
  p.taper(2, 1, 'H12'); p.taper(2, 5, '4500123');
  egal(p.serie('H-0012')[9], '▸ commandée');
  const l = p.taper(2, 11, true);
  egal([l[0], l[12]], ['H-0012', 'annulée']);
  egal(p.serie('H-0012')[9], '');
  egal(p.calculer().aCommander.Portes, ['H-0012', 'H-0013', 'A-0003']);
  p.taper(3, 1, 'H12'); p.taper(3, 5, '4500140');     // recommandée ailleurs
  egal(p.serie('H-0012')[9], '▸ commandée');
  egal(p.calculer().aCommander.Portes, ['H-0013', 'A-0003']);
});
test('les cases de SÉRIES sont un affichage : « sans » et tout texte tapé par Franck ne sont jamais écrasés ; seul « sans » retire de la liste', () => {
  const p = planning();
  p.serie('H-0012')[9] = 'sans'; p.serie('H-0013')[9] = 'voir stock'; p.serie('A-0003')[9] = 'Sans'; p.serie('A-0003')[10] = 'sans vitrage';
  egal(p.calculer().aCommander, { Portes: ['H-0013'], Vitrage: ['A-0003'] });
  p.taper(2, 1, 'H12 H13'); p.taper(2, 5, '4500123'); p.taper(2, 7, '50');
  egal([p.serie('H-0012')[9], p.serie('H-0013')[9]], ['sans', 'voir stock']);
  egal(p.calculer().aCommander.Portes, [], 'H-0013 a une commande : elle n’est plus à commander, même si sa case porte un autre texte');
});
test('plusieurs commandes pour une série : le rappel montre la plus inquiétante ; une ligne vidée perd son état', () => {
  const p = planning();
  p.coller(2, ['H12', '', 'Portes', 'FOURNISSEUR A', '4500123', new Date(2026, 10, 2), '45', true, new Date(2026, 10, 6)]);
  p.coller(3, ['H12', '', 'Portes', 'FOURNISSEUR A', '4500150', new Date(2026, 10, 12)]);
  p.calculer();
  egal([p.cde.lignes[1][12], p.cde.lignes[2][12], p.serie('H-0012')[9]], ['reçue', 'ARC manquant', '▸ ARC manquant']);
  p.sh.getRange(3, 1, 1, 7).clearContent(); p.ctx.onEdit({ range: p.sh.getRange(3, 1, 1, 7), source: p.ss });
  egal([p.cde.lignes[2][12], p.cde.lignes[2][13], p.serie('H-0012')[9]], ['', '', '▸ reçue']);
});
test('un numéro illisible ou inconnu, un type sans règle : rien n’est bloqué, tout est dit', () => {
  const p = planning({ series: SERIES().concat([serie('A-0009', 'LES LILAS', 'Verrière sur mesure', '2026-S50')]) });
  const l = p.taper(2, 1, 'H12 et h99');
  egal([l[0], l[13], l[1]], ['H-0012 H-0099 et', '|H-0012|H-0099|', 'LES TILLEULS']);
  const r = p.calculer();
  assert.ok(r.remarques.some(x => /ligne 2 : « et » n’est pas un numéro de série/.test(x)), j(r.remarques));
  assert.ok(r.remarques.some(x => /ligne 2 : la série H-0099 n’est pas dans le registre/.test(x)), j(r.remarques));
  assert.ok(r.remarques.some(x => /Le type « Verrière sur mesure »/.test(x) && /aucune commande ne sera proposée/.test(x)), j(r.remarques));
});

console.log('Lot 16 C — le rappel dans le planning, le masquage, les contrôles');
test('« ⚠ » : la série est placée avant la semaine de livraison (visible dans SÉRIES ; la semaine a ses deux colonnes)', () => {
  const p = planning();
  p.taper(2, 1, 'H12'); p.taper(2, 5, '4500123'); p.taper(2, 7, '2');
  egal(p.serie('H-0012')[9], '▸ attendue S02');
  p.placer('2026-S48', 'Thomas R.', 1, 'H12');                 // mardi 24/11 : avant la livraison (S02 de 2027)
  egal([p.serie('H-0012')[4], p.serie('H-0012')[17], p.serie('H-0012')[9]], ['planifiée', '|2026-S48|', '⚠ attendue S02']);
  p.taper(2, 7, '47');                                         // l'ARC est corrigé : livraison cette semaine
  egal(p.serie('H-0012')[9], '▸ attendue S47');
  p.taper(2, 7, '46');                                         // en retard, et la série est placée
  egal([p.cde.lignes[1][12], p.serie('H-0012')[9]], ['en retard', '⚠ en retard S46']);
  p.taper(2, 8, true);
  egal(p.serie('H-0012')[9], '▸ reçue');
});
test('une commande reçue (ou annulée) depuis 15 jours est masquée, jamais supprimée ; « Afficher toutes les commandes » la remontre', () => {
  const p = planning();
  p.coller(2, ['H12', '', 'Portes', 'FOURNISSEUR A', '4500123', new Date(2026, 9, 5), '44', true, new Date(2026, 10, 4)]);   // reçue le 04/11 : 15 jours
  p.coller(3, ['H13', '', 'Portes', 'FOURNISSEUR A', '4500124', new Date(2026, 9, 5), '45', true, new Date(2026, 10, 5)]);   // 14 jours
  p.coller(4, ['A3', '', 'Portes', 'FOURNISSEUR A', '4500125', new Date(2026, 9, 5), '', false, '', '', true]);              // annulée, commandée le 05/10
  egal(p.calculer().masquees, 2);
  egal(p.cde.masquees, {}, 'une frappe ne masque rien');
  p.ctx.plgVerifierAtelier_(p.ss);
  egal(p.cde.masquees, { 2: true, 4: true });
  egal(p.cde.lignes.slice(1, 4).map(l => l[4]), ['4500123', '4500124', '4500125'], 'aucune ligne supprimée ni déplacée');
  egal(p.ctx.menuAfficherCommandes(), true);
  egal(p.cde.masquees, {});
});
test('COMMANDES bouge pendant le calcul (quelqu’un tape) : rien n’est écrit cette fois, le calcul suivant rattrape', () => {
  const p = planning();
  p.coller(2, ['h12', '', '', 'FOURNISSEUR A', '4500123']);
  const vrai = p.ctx.cdCalculer_;
  p.ctx.cdCalculer_ = (...a) => { const r = vrai(...a); p.cde.lignes[1][3] = 'FOURNISSEUR B'; return r; };
  const r = p.calculer();
  egal(r.ecrites, 0);
  assert.ok(/COMMANDES a bougé/.test(r.remarques.join(' ')), j(r.remarques));
  egal(p.cde.lignes[1][0], 'h12');
  p.ctx.cdCalculer_ = vrai;
  assert.ok(p.calculer().ecrites > 0);
  egal([p.cde.lignes[1][0], p.cde.lignes[1][3]], ['H-0012', 'FOURNISSEUR B']);
});
test('à l’ouverture du Sheet : le calcul, une fois par jour (« en retard » apparaît même si la nuit n’a pas tourné)', () => {
  const p = planning();
  p.taper(2, 1, 'H12'); p.taper(2, 5, '4500123'); p.taper(2, 7, '47');
  egal(p.cde.lignes[1][12], 'attendue');
  const ecritures = p.cde.ecritures;
  p.ctx.onOpen();
  egal(p.cde.ecritures, ecritures, 'déjà calculé aujourd’hui : rien');
  p.g.maintenant += 2 * 86400000;                              // samedi 21/11 : le vendredi de la semaine 47 est passé
  p.ctx.onOpen();
  egal([p.cde.lignes[1][12], p.serie('H-0012')[9]], ['en retard', '▸ en retard S47']);
  assert.ok(/^21\/11\/2026 à /.test(p.cde.lignes[0][15]), p.cde.lignes[0][15]);
});
test('« Vérifier l’atelier » : dit ce qui est en retard ou sans ARC, repose une formule effacée, compare la liste affichée à son calcul', () => {
  const p = planning(), at = p.g.onglet('PLANNING', 'CDE EN ATTENTE'), f = p.ctx.cdFormules_();
  p.coller(2, ['H12', '', 'Portes', 'FOURNISSEUR A', '4500123', new Date(2026, 10, 12)]);
  p.coller(3, ['A3', '', 'Portes', 'FOURNISSEUR A', '4500125', new Date(2026, 10, 2), '46']);
  // ce que Google afficherait : la bonne liste pour les portes, une liste fausse pour les vitrages
  at.affiches['4:1'] = 'H-0013'; at.affiches['4:8'] = '(aucune)';
  p.g.onglet('PLANNING', 'CDE REÇUES').lignes[3][0] = 'texte tapé par erreur';
  let r = p.ctx.plgVerifierAtelier_(p.ss);
  assert.ok(/Commandes : 2 ligne\(s\), \d+ cellule\(s\) mise\(s\) à jour, 0 ligne\(s\) ancienne\(s\) masquée\(s\)\. À commander — portes : H-0013 ; vitrages : A-0003\./.test(r.message), r.message);
  const t = r.remarques.join('\n');
  assert.ok(/1 commande\(s\) en retard : n° 4500125 \(S46\)\./.test(t) && /1 commande\(s\) sans ARC depuis 5 jours : n° 4500123\./.test(t), t);
  assert.ok(/CDE EN ATTENTE \(vitrage\) n’affiche pas la même liste que le calcul\. D’après le calcul, à commander : A-0003\./.test(t), t);
  assert.ok(!/CDE EN ATTENTE \(portes\)/.test(t), t);
  assert.ok(/Onglet CDE REÇUES : une formule avait été effacée ou cassée ; elle est remise/.test(t), t);
  egal(p.g.onglet('PLANNING', 'CDE REÇUES').formules['4:1'], f.recues);
  at.affiches['4:1'] = '#REF!';
  r = p.ctx.plgVerifierAtelier_(p.ss);
  assert.ok(/CDE EN ATTENTE \(portes\) : la formule affiche une erreur \(#REF!\)\. D’après le calcul, à commander : H-0013\./.test(r.remarques.join('\n')), r.remarques.join('\n'));
  // l'onglet COMMANDES renommé par erreur : c'est dit, rien n'est calculé
  p.sh.setName('COMMANDES 2');
  r = p.ctx.plgVerifierAtelier_(p.ss);
  assert.ok(/Onglet COMMANDES introuvable/.test(r.remarques.join('\n')), r.remarques.join('\n'));
});
test('une nouvelle semaine reçoit aussi ses deux colonnes de commande ; une formule abîmée est reposée par « Vérifier l’atelier »', () => {
  const p = planning();
  const sh = p.ss.insertSheet('2026-S49', 0);
  p.ctx.plgEcrireSemaine_(p.ss, sh, semaine('2026-11-30'), p.ctx.plgListes_(p.ss));
  const f = p.ctx.cdFormules_();
  egal([p.sem('2026-S49').formules['3:21'], p.sem('2026-S49').lignes[1][20]], [f.semaine('2026-S49'), 'Cde portes']);
  const regles = p.sem('2026-S49').regles.length;
  p.ss.getSheetByName('2026-S49').getRange(3, 21).setValue('effacé par erreur');
  p.ctx.plgVerifierAtelier_(p.ss);
  egal([p.sem('2026-S49').lignes[2][20], p.sem('2026-S49').regles.length], [f.semaine('2026-S49'), regles]);
});

console.log('Lot 16 C — la nuit, et les garde-fous');
test('le passage de nuit refait le même calcul et masque les lignes anciennes ; sans COMMANDES, il dit « pas installées »', () => {
  const p = planning({ fichiers: FICHIERS.concat(['Publication.gs']) });
  p.g.proprietes.PLANNING_ID = 'PLANNING';
  p.coller(2, ['h12', '', '', 'FOURNISSEUR A', '4500123', new Date(2026, 9, 5), '44', true, new Date(2026, 10, 2)]);
  p.coller(3, ['H13', '', '', 'FOURNISSEUR A', '4500124', new Date(2026, 10, 2), '46']);
  const bilan = p.ctx.pubNuit_();
  assert.ok(/commandes d’atelier : \d+ cellule\(s\), 1 masquée\(s\)/.test(bilan), bilan);
  egal([p.cde.lignes[1][0], p.cde.lignes[1][12], p.cde.lignes[2][12]], ['H-0012', 'reçue', 'en retard']);
  egal(p.cde.masquees, { 2: true });
  const sans = planning({ fichiers: ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Affiche.gs', 'Publication.gs'], sansCommandes: true, sansSemaines: true });
  sans.g.proprietes.PLANNING_ID = 'PLANNING';
  assert.ok(/commandes d’atelier : pas installées/.test(sans.ctx.pubNuit_()));
});
test('aucun programme ne déplace ni ne supprime une ligne de COMMANDES, et aucun n’efface une date hors du décochage de « Reçu »', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'planning', 'Commandes.gs'), 'utf8').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n');
  ['deleteRow', 'deleteRows', '.sort(', 'moveRows', 'deleteSheet', '.clear()', 'MailApp', 'GmailApp', 'UrlFetchApp', 'DriveApp'].forEach(m => {
    if (m === '.sort(') { assert.ok(!/getRange\([^)]*\)\.sort\(/.test(code), 'tri d’une plage'); return; }
    assert.ok(code.indexOf(m) < 0, m + ' ne doit pas être dans Commandes.gs');
  });
  egal((code.match(/clearContent\(/g) || []).length, 1, 'un seul effacement : la date de réception, au décochage direct');
  assert.ok(!/`/.test(code), 'pas de gabarit de texte (accents graves)');
});
test('les deux programmes fabriqués contiennent les commandes, après les séries', () => {
  const { LIVRAISONS, SORTIE } = require('../outils/construire-planning');
  LIVRAISONS.forEach(l => {
    egal(l.sources.slice(0, 3), ['Regles.gs', 'Series.gs', 'Commandes.gs']);
    const t = fs.readFileSync(path.join(SORTIE, l.fichier), 'utf8');
    assert.ok(t.indexOf('function cdgCalculer_(') > t.indexOf('function srgCalculer_(') && t.indexOf('function srgCalculer_(') > -1, l.fichier);
  });
});

console.log(reussis + ' test(s) réussi(s)' + (process.exitCode ? ' — DES TESTS ONT ÉCHOUÉ' : ''));

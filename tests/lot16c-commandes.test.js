// Tests du lot 16 C1 + C2 — le SUIVI UNIQUE DES COMMANDES (toutes familles) et l'onglet FOURNISSEURS
// (planning/Commandes.gs, Fournisseurs.gs, Planning.gs, Publication.gs) :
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
const FICHIERS = ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'Affiche.gs', 'Planning.gs'];
const AUJ = '2026-11-19';   // « aujourd'hui » du faux Google : jeudi 19/11/2026 (semaine 2026-S47, lundi 16/11)
// Les colonnes de COMMANDES, par un nom court (les mêmes numéros que CD_C : un test les compare)
const C = { cmd: 1, four: 2, fam: 3, chantier: 4, series: 5, resume: 6, devis: 7, num: 8, arc: 9, liv: 10, besoin: 11, etat: 12, alerte: 13, recu: 14, recueLe: 15, bl: 16,
  reliquat: 17, bon: 18, annulee: 19, remarque: 20, ref: 21, cles: 22, signal: 23 };
const v = (ligne, noms) => noms.split(' ').map(n => { const x = ligne[C[n] - 1]; return x === undefined || x === null ? '' : x; });
// Planning 1.6 : plus rien n'est posé à droite du planning d'une semaine (« Cde portes / Cde vitrage » compris). Ce qu'un onglet de
// semaine porte au-delà de la colonne H (cases « ligne:colonne=valeur », formules) et, pour tout l'onglet, ses mises en forme et protections.
const aDroite = f => ({
  cases: [].concat(...f.lignes.map((l, i) => (l || []).map((x, k) => (k >= 8 && x !== '' && x !== undefined && x !== null ? (i + 1) + ':' + (k + 1) + '=' + x : null)).filter(Boolean))),
  formules: Object.keys(f.formules).filter(k => Number(k.split(':')[1]) > 8).sort(),
  regles: f.regles.filter(x => typeof x.getBooleanCondition !== 'function').map(x => x.formule),   // (planning 1.35) sans la règle « plateau en gras rouge » du programme (colonnes A à G)
  protections: f.protections.map(x => x.description),
});
const RIEN_A_DROITE = { cases: [], formules: [], regles: [], protections: [] };
const LISTES = () => [
  ['N°', 'Chantier', 'Nom court (affiche)', 'Liste de saisie', '', 'Véhicule', 'Couleur', '', 'Autres cas', '', 'Tâches', '', 'Liste des chantiers', 'jamais mise à jour'],
  ['901', 'LES TILLEULS', 'Tilleuls', '', '', 'Plateau 1', '#FFE0B2', '', 'Absent', '', 'Huisseries', '', 'Mettre à jour maintenant', false],
  ['903', 'LES LILAS', '', '', '', 'Fourgon 2', '#C8E6C9', '', 'Congés', '', 'Placards', '', '', ''],
];
const SALARIES = () => [['Nom', 'Équipe', 'Véhicule habituel', 'Compte de l’appli'], ['Kévin L.', 'Pose', 'Plateau 1', 'poseur01']];
const semaine = lundi => ({ lundi: lundi, publier: false, etat: '',
  pose: [{ nom: 'Kévin L.', vehicule: 'Plateau 1', jours: ['901 LES TILLEULS', '', '', '', ''], vehiculesJour: ['', '', '', '', ''] }],
  atelier: [{ nom: 'Paul M.', jours: ['', '', '', '', ''] }, { nom: 'Luc B.', jours: ['', '', '', '', ''] }] });
const serie = (numero, chantier, type, souhaitee, etat) => [numero, chantier, type, souhaitee, etat || 'à planifier', '', '', '', '', '', '', '', 'poseur01', 'cond01', '', '', 'ref-' + (numero || 'sans') + '-aaaa', ''];
const SERIES = () => [
  serie('B0012', 'LES TILLEULS', 'Huisseries', '2026-S48'),
  serie('B0013', 'LES TILLEULS', 'Huisseries', '2026-S50'),
  serie('B0103', 'LES LILAS', 'Portes vitrées', '2026-S49'),
  serie('B0104', 'LES LILAS', 'Étagères', '2026-S49'),
  // (planning 1.29) une série faite reste à commander : celle-ci porte « sans », comme les séries de la reprise du premier jour
  Object.assign(serie('B0105', 'LES LILAS', 'Châssis vitrés', '2026-S46', 'faite'), { 10: 'sans' }),
  serie('', 'LES LILAS', 'Huisseries', '2026-S48', 'à valider'),
];
// Des fournisseurs INVENTÉS (adresses en « .example », numéros de téléphone qui n'existent pas)
const FOURNISSEURS = () => [
  ['FOURNISSEUR A', 'Portes', 'M. Essai', 'commandes@fournisseur-a.example', '02 00 00 00 01', 'bon joint', '4', false, ''],
  ['FOURNISSEUR B', 'vitrages', 'Mme Essai', 'devis@fournisseur-b.example', '02 00 00 00 02', 'texte du mail', '3', false, ''],
  ['FOURNISSEUR C', 'Panneaux et chants, Bois massif', '', 'devis@fournisseur-c.example', '02 00 00 00 03', 'site', '1', true, ''],
];
const ac_ = p => p.g.onglet('PLANNING', 'À COMMANDER');
const acLignes = p => p.g.onglet('PLANNING', 'À COMMANDER').lignes;
// (planning 1.28) les trois listes sont l'une sous l'autre : où commence chacune (k = 0 portes, 1 vitrages, 2 autres), et la ligne « ➕ »
const DEBUTS = ['PORTES À COMMANDER', 'VITRAGES À COMMANDER', 'AUTRES À COMMANDER'];
const debutAC = (p, k) => { const i = acLignes(p).findIndex(l => String((l || [])[0] || '').indexOf(DEBUTS[k]) === 0); assert.ok(i > 0, DEBUTS[k]); return i + 3; };
const ligPlus = p => { const i = acLignes(p).findIndex(l => (l || [])[8] === '◂ ok sur ➕'); assert.ok(i > 0, 'ligne ➕'); return i + 1; };
// Les tests écrits avant la 1.28 gardent leurs adresses d'alors (portes A à F, vitrages H à M, autres N à X, première ligne 4, « ➕ » en ligne 4
// et les bons prêts à partir de la ligne 5) : elles sont traduites ici. Ils vérifient ainsi que RIEN n'a changé dans le fonctionnement.
const COL_AUTRES = { 14: 1, 15: 2, 16: 7, 17: 3, 18: 4, 19: 8, 20: 5, 21: 10, 22: 9, 23: 6, 24: 11 };
const place = (p, l, c) => (c < 7 ? [debutAC(p, 0) + l - 4, c] : c < 14 ? [debutAC(p, 1) + l - 4, c - 7] : [l === 4 ? ligPlus(p) : debutAC(p, 2) + l - (l < 4 ? 4 : 5), COL_AUTRES[c]]);
const acR = (p, l, c) => { const x = place(p, l, c); return p.ss.getSheetByName('À COMMANDER').getRange(x[0], x[1]); };
const acK = (p, l, c) => place(p, l, c).join(':');
const dansAC = (p, ligne, col, valeur) => { const x = acR(p, ligne, col); x.setValue(valeur); p.ctx.onEdit({ range: x, source: p.ss }); };
// Les numéros d'une des deux listes de séries (col = 3 : portes ; 10 : vitrages, comme avant la 1.28)
const toutAC = (p, col) => acLignes(p).slice(debutAC(p, col === 3 ? 0 : 1) - 1, debutAC(p, col === 3 ? 1 : 2) - 3).filter(l => { const x = (l || [])[2]; return x !== '' && x !== undefined && x !== null && x !== '(aucune)'; });
const listeAC = (p, col) => toutAC(p, col).filter(l => String(l[5] || '').charAt(0) !== '✓').map(l => l[2]);
const grisesAC = (p, col) => toutAC(p, col).filter(l => String(l[5] || '').charAt(0) === '✓').map(l => [l[2], l[0], l[1], l[5]]);
// Une ligne de AUTRES À COMMANDER, dans l'ordre des colonnes d'AVANT la 1.28 : commandée, besoin, fournisseur, famille, chantier, série(s), résumé, bon, alerte, remarque, ligne
const commeAvant = l => [0, 1, 6, 2, 3, 7, 4, 9, 8, 5, 10].map(k => { const x = (l || [])[k]; return x === undefined || x === null ? '' : x; });
const bonsDe = p => ac_(p).lignes.slice(debutAC(p, 2) - 1, ligPlus(p) - 1).map(commeAvant).filter(l => l.some(x => x !== ''));
const plusDe = p => commeAvant(ac_(p).lignes[ligPlus(p) - 1]);
// (planning 1.30) les saisies libres rangées dans PORTES (k = 0) ou VITRAGES (k = 1) : les lignes qui portent leur « Ligne » de COMMANDES en K
const libresBrutes = (p, k) => acLignes(p).slice(debutAC(p, k) - 1, debutAC(p, k + 1) - 3).filter(l => { const x = (l || [])[10]; return x !== '' && x !== undefined && x !== null; });
const libresAC = (p, k) => libresBrutes(p, k).map(l => Array.from({ length: 11 }, (_, i) => { const x = l[i]; return x === undefined || x === null ? '' : x; }));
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
  p.four = g.onglet('PLANNING', 'FOURNISSEURS');
  if (o.fournisseurs && p.four) FOURNISSEURS().forEach((l, k) => { p.four.lignes[k + 1] = l; });   // lignes 2 à 4 (les cases à cocher remplissent déjà la colonne H)
  // Une frappe dans COMMANDES (ligne, nom de la colonne, valeur) : comme Franck, puis le programme réagit
  // (oldValue : ce que la case contenait avant, en texte, comme Google le donne pour une case seule ; absent si elle était vide)
  p.taper = (ligne, nom, valeur) => {
    const avant = (p.cde.lignes[ligne - 1] || [])[C[nom] - 1], e = { range: p.sh.getRange(ligne, C[nom]), source: ss };
    if (avant !== undefined && avant !== null && avant !== '') e.oldValue = String(avant).toUpperCase();
    p.sh.getRange(ligne, C[nom]).setValue(valeur); ctx.onEdit(e); return p.cde.lignes[ligne - 1];
  };
  // Une ligne écrite sans frappe (collage) : { four: 'FOURNISSEUR A', series: 'B0012', … }
  p.coller = (ligne, valeurs) => { while (p.cde.lignes.length < ligne) p.cde.lignes.push([]); Object.keys(valeurs).forEach(n => { p.cde.lignes[ligne - 1][C[n] - 1] = valeurs[n]; }); };
  p.calculer = options2 => ctx.cdgCalculer_(ss, AUJ, options2);
  // Placer une série dans une case d'atelier (la frappe relance les deux calculs)
  p.placer = (nomSemaine, gars, jour, texte) => {
    const sh = ss.getSheetByName(nomSemaine), l = p.sem(nomSemaine).lignes.findIndex(x => x[1] === gars && x[7] === 'A') + 1;
    sh.getRange(l, 3 + jour).setValue(texte); ctx.onEdit({ range: sh.getRange(l, 3 + jour), source: ss });
  };
  return p;
}
const jour = d => (d && typeof d.getFullYear === 'function' ? d.getFullYear() + '-' + String(d.getMonth() + 101).slice(1) + '-' + String(d.getDate() + 100).slice(1) : d);
const R = (() => { const g = creerFaux({ classeurs: { P: { onglets: {} } }, actif: 'P' }); return charger(g, ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs']); })();

console.log('Lot 16 C — les règles : numéros, semaines, dates');
test('les colonnes des tests sont celles du programme (23 colonnes, dans l’ordre demandé par Franck)', () => {
  const c = R.lire('CD_C'), t = R.lire('CD_TITRES');
  egal([c.commandeeLe, c.fournisseur, c.famille, c.chantier, c.series, c.resume, c.devis, c.numero, c.arcLe, c.livraison, c.besoin, c.etat, c.alerte, c.recu, c.recueLe, c.bl, c.reliquat, c.bon,
    c.annulee, c.remarque, c.ref, c.cles, c.signal], Object.keys(C).map(k => C[k]));
  egal([t.length, c.nb, t[0], t[11], t[12], t[20]], [23, 23, 'Commandée le', 'État', 'Alerte', 'Réf.']);
  egal(c.recueLe, c.recu + 1, '« Reçue le » est juste à droite de « Reçu » (le décochage en dépend)');
});
test('les numéros de série d’une case : un, plusieurs, écrits court, en double, illisibles', () => {
  const lu = t => { const s = R.cdSeries_(t); return [s.numeros, s.illisibles, s.propre, s.douteux]; };
  egal(lu('b12'), [['B0012'], [], 'B0012', []]);
  egal(lu('B0012 b13, B0144 ; B0012'), [['B0012', 'B0013', 'B0144'], [], 'B0012 B0013 B0144', []]);
  egal(lu('b12/b13'), [['B0012', 'B0013'], [], 'B0012 B0013', []]);
  egal(lu(''), [[], [], '', []]);
  // planning 1.25 : les anciens numéros, gardés tels que tapés
  egal(lu('24/113'), [[], ['24/113'], '24/113', []]);
  egal(lu('H-458, 459 ; S 12'), [[], ['H-458', '459', 'S', '12'], 'H-458, 459 ; S 12', []]);
  egal(lu('24/113, b12'), [['B0012'], ['24/113'], '24/113, B0012', []]);
  egal(lu('113'), [[], ['113'], '113', []]);
  egal(lu('BAT 3'), [[], ['BAT', '3'], 'BAT 3', []]);
  // … mais un numéro B mal tapé reste signalé
  egal(lu('B12x'), [[], ['B12x'], 'B12x', ['B12x']]);
  egal(lu('b 12'), [[], ['b', '12'], 'b 12', ['b 12']]);
  egal(R.cdCles_(['B0012', 'B0013']), '|B0012|B0013|');
  egal(R.cdCles_([]), '');
});
test('une semaine tapée court : l’année est déduite de la date de commande (8 semaines avant, 43 après)', () => {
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
test('une semaine écrite en entier ou comme un jour est gardée ; impossible ou incohérente : signalée, jamais devinée', () => {
  egal(R.cdSemaine_('2027-S02', '2026-12-07'), { code: '2027-S02' });
  egal(R.cdSemaine_('2027 s2', '2026-12-07'), { code: '2027-S02' });
  egal(R.cdSemaine_('15/01/2027', '2026-12-07'), { code: '2027-S02' });
  egal(R.cdSemaine_(new Date(2027, 0, 15), '2026-12-07'), { code: '2027-S02' });
  egal(R.cdSemaine_('53', '2027-06-01'), { erreur: true }, 'ni 2027 ni 2028 n’ont de semaine 53');
  egal(R.cdSemaine_('2025-S53', '2026-12-07'), { erreur: true });
  egal(R.cdSemaine_('2030-S02', '2026-12-07'), { erreur: true }, 'trois ans plus tard');
  egal(R.cdSemaine_('2026-S20', '2026-12-07'), { code: '2026-S20' }, 'écrite en entier, elle n’est jamais « trop ancienne » : une ligne en retard vieillit');
  egal(R.cdSemaine_('fin janvier', '2026-12-07'), { erreur: true });
  egal(R.cdSemaine_('0', '2026-12-07'), { erreur: true });
});
test('une date : un jour, « 08/12/2026 », ou « a » pour aujourd’hui ; illisible : signalée, jamais devinée', () => {
  egal(R.cdJour_('a', AUJ), { iso: AUJ, ecrire: true });
  egal(R.cdJour_(' A ', AUJ), { iso: AUJ, ecrire: true });
  egal(R.cdJour_('08/12/2026', AUJ), { iso: '2026-12-08' });
  egal(R.cdJour_(new Date(2026, 11, 8), AUJ), { iso: '2026-12-08' });
  egal(R.cdJour_('', AUJ), { iso: '' });
  egal(R.cdJour_('12 novembre', AUJ), { erreur: true });
  egal(R.cdJour_('hier', AUJ), { erreur: true });
});
test('5 jours du lundi au vendredi (les samedis et dimanches ne comptent pas, les fériés ne sont pas retirés)', () => {
  egal(R.cdJoursOuvres_('2026-11-30', '2026-12-07'), 5);
  egal(R.cdJoursOuvres_('2026-12-04', '2026-12-07'), 1);
  egal(R.cdJoursOuvres_('2026-12-05', '2026-12-06'), 0);
  egal(R.cdJoursOuvres_('2026-12-07', '2026-12-07'), 0);
  egal(R.cdJoursOuvres_('2026-01-05', '2026-12-07'), 99);
  egal(R.cdJoursOuvres_('', '2026-12-07'), 0);
});

console.log('Lot 16 C — les règles : les six états, les sept alertes, leur ordre');
test('l’état, en mots fixes, le premier vrai : annulée > reçue > reçue partiellement > ARC reçu > commandée > à commander', () => {
  const e = c => R.cdEtat_(Object.assign({ annulee: false, recu: false, reliquat: false, arcLe: '', livraisonRemplie: false, commandeeLe: '' }, c));
  egal(e({ annulee: true, recu: true, reliquat: true, arcLe: '2026-11-10', commandeeLe: '2026-11-02' }), 'annulée');
  egal(e({ recu: true, reliquat: true, arcLe: '2026-11-10' }), 'reçue partiellement', 'planning 1.9 : un reliquat écrit garde la commande en cours, même « Reçu » coché');
  egal(e({ recu: true, arcLe: '2026-11-10' }), 'reçue');
  egal(e({ reliquat: true, arcLe: '2026-11-10', commandeeLe: '2026-11-02' }), 'reçue partiellement');
  egal(e({ arcLe: '2026-11-10', commandeeLe: '2026-11-02' }), 'ARC reçu');
  egal(e({ livraisonRemplie: true }), 'ARC reçu', 'une semaine de livraison sans date d’ARC : l’ARC est bien là');
  egal(e({ commandeeLe: '2026-11-02' }), 'commandée');
  egal(e({}), 'à commander');
  egal(Object.keys(R.lire('CD_ETATS')).length, 6);
});
test('« Reliquat » : « 0 », « RAS », « non », « - » ne comptent pas ; tout autre texte dit ce qui manque', () => {
  egal(['5 panneaux', '2', 'reste 1 porte'].map(R.cdReliquat_), [true, true, true]);
  egal(['', '0', 0, 'RAS', 'ras', 'Non', '-', 'aucun', 'Néant', false].map(R.cdReliquat_), [false, false, false, false, false, false, false, false, false, false]);
});
test('l’alerte, la plus grave d’abord ; une commande reçue ou annulée n’en a plus', () => {
  const a = (c, etat, auj, delai) => R.cdAlerte_(Object.assign({ semaine: { code: '' }, besoin: { code: '' }, signal: { remplacee: false, arc: '' }, commandeeLe: '' }, c), etat, auj || AUJ, delai || 4);
  egal(a({ semaine: { erreur: true }, signal: { remplacee: true, arc: '' } }, 'reçue'), '');
  egal(a({ semaine: { code: '2026-S40' } }, 'annulée'), '');
  // 1. semaine à vérifier (livraison ou besoin), devant tout le reste
  egal(a({ semaine: { erreur: true }, signal: { remplacee: true, arc: '' } }, 'ARC reçu'), 'semaine à vérifier');
  egal(a({ besoin: { erreur: true } }, 'à commander'), 'semaine à vérifier');
  // 2. remplacée, devant « en retard »
  egal(a({ semaine: { code: '2026-S46' }, signal: { remplacee: true, arc: '' } }, 'ARC reçu'), 'remplacée : à annuler');
  // 3. en retard : le vendredi de la semaine de livraison est passé
  egal(a({ semaine: { code: '2026-S46' }, signal: { remplacee: false, arc: '2026-S50' } }, 'ARC reçu'), 'en retard', 'devant « ARC modifié »');
  egal(a({ semaine: { code: '2026-S47' } }, 'ARC reçu'), '', 'le vendredi de la semaine n’est pas passé');
  egal(a({ semaine: { code: '2026-S47' } }, 'ARC reçu', '2026-11-21'), 'en retard', 'le samedi : le vendredi est passé');
  egal(a({ semaine: { code: '2026-S46' } }, 'reçue partiellement'), 'en retard', 'un reliquat attendu dont la semaine est passée');
  // 4. ARC modifié : un nouvel ARC annonce une autre semaine que celle écrite
  egal(a({ semaine: { code: '2027-S02' }, signal: { remplacee: false, arc: '2027-S05' }, besoin: { code: '2026-S50' } }, 'ARC reçu'), 'ARC modifié', 'devant « après le besoin »');
  egal(a({ semaine: { code: '2027-S05' }, signal: { remplacee: false, arc: '2027-S05' } }, 'ARC reçu'), '', 'Franck a corrigé la case : plus d’alerte');
  // 5. ARC manquant : 5 jours après la commande, seulement pour une commande « commandée »
  egal(a({ commandeeLe: '2026-11-12' }, 'commandée'), 'ARC manquant', 'commandée le jeudi 12, on est le jeudi 19 : 5 jours');
  egal(a({ commandeeLe: '2026-11-13' }, 'commandée'), '', '4 jours seulement');
  egal(a({ commandeeLe: '2026-11-02' }, 'reçue partiellement'), '', 'la marchandise arrive : l’ARC ne manque plus');
  // 6. après le besoin : strictement après (la même semaine : pas d’alerte)
  egal(a({ semaine: { code: '2027-S04' }, besoin: { code: '2027-S02' } }, 'ARC reçu'), 'après le besoin');
  egal(a({ semaine: { code: '2027-S02' }, besoin: { code: '2027-S02' } }, 'ARC reçu'), '');
  egal(a({ semaine: { code: '2027-S02' } }, 'ARC reçu'), '', 'pas de besoin connu');
  // 7. à envoyer : un bon prêt, pas parti, dont le besoin est dans moins de 4 semaines (réglable)
  egal(a({ besoin: { code: '2026-S50' } }, 'à commander'), 'à envoyer', 'dans 3 semaines');
  egal(a({ besoin: { code: '2026-S51' } }, 'à commander'), '', 'dans 4 semaines : pas encore');
  egal(a({ besoin: { code: '2026-S51' } }, 'à commander', AUJ, 6), 'à envoyer', 'délai réglé à 6 semaines');
  egal(a({ besoin: { code: '2026-S45' } }, 'à commander'), 'à envoyer', 'le besoin est déjà passé');
  egal(a({}, 'à commander'), '', 'pas de besoin : pas d’alerte (la ligne reste dans « bons prêts »)');
  egal(a({ besoin: { code: '2026-S50' } }, 'commandée'), '', 'partie : ce n’est plus « à envoyer »');
  egal(Object.keys(R.lire('CD_ALERTES')).length, 10);   // 7 du lot 16 C, 3 du lot 17 (délais habituels)
});
test('la colonne technique « Signal » (réservée aux skills) : « remplacee », « arc:2027-S05 »', () => {
  egal(R.cdSignal_(''), { remplacee: false, arc: '' });
  egal(R.cdSignal_('remplacee'), { remplacee: true, arc: '' });
  egal(R.cdSignal_('arc:2027-S05|remplacee'), { remplacee: true, arc: '2027-S05' });
  egal(R.cdSignal_('arc:janvier'), { remplacee: false, arc: '' });
});
test('la famille est écrite comme dans la liste ; une famille inconnue est gardée telle quelle (jamais refusée)', () => {
  const f = ['Portes', 'Vitrage', 'Panneaux et chants', 'Bois massif'];
  egal(['portes', 'porte', 'VITRAGES', 'panneaux et chant', 'bois massif', 'Peinture', ''].map(x => R.cdFamille_(x, f)), ['Portes', 'Portes', 'Vitrage', 'Panneaux et chants', 'Bois massif', 'Peinture', '']);
  egal(R.cdFamille_('vitrage', ['Bois massif']), 'Vitrage', '« Portes » et « Vitrage » sont toujours reconnues, même retirées de la liste');
  egal([R.cdFamilleConnue_('Portes', f), R.cdFamilleConnue_('Peinture', f), R.cdFamilleConnue_('quincaillerie', null)], [true, false, true]);
});
test('les chantiers du planning : « N° NOM » ; un nom ou un numéro en double ne sert pas (on ne devine pas)', () => {
  const c = R.cdChantiers_([{ numero: '901', nom: 'LES TILLEULS' }, { numero: '903', nom: 'LES LILAS' }, { numero: '905', nom: 'Les Lilas' }, { numero: '907', nom: 'A' }, { numero: '907', nom: 'B' }]);
  egal([c.parNumero['901'], c.parNom['les tilleuls'], c.parNom['les lilas'], c.parNumero['907'], c.parNumero['903']], ['901 LES TILLEULS', '901 LES TILLEULS', '', undefined, '903 LES LILAS']);
});
test('le rappel court d’une série : la commande la plus inquiétante, « ⚠ » si la série est placée trop tôt', () => {
  const a = (c, prochaine, finie) => R.cdAffichage_(c.map(x => Object.assign({ alerte: '', code: '' }, x)), prochaine || '', !!finie);
  egal(a([]), '');
  egal(a([{ etat: 'à commander' }]), '▸ bon prêt, pas parti');
  egal(a([{ etat: 'à commander', alerte: 'à envoyer' }], '2026-S48'), '⚠ bon prêt, pas parti', 'la série est placée, le bon n’est pas parti');
  egal(a([{ etat: 'ARC reçu', code: '2027-S02' }]), '▸ ARC reçu S02');
  egal(a([{ etat: 'ARC reçu', code: '2027-S02' }], '2026-S50'), '⚠ ARC reçu S02', 'placée avant la livraison');
  egal(a([{ etat: 'ARC reçu', code: '2026-S50' }], '2026-S50'), '▸ ARC reçu S50', 'placée la semaine même de la livraison : pas d’alerte');
  egal(a([{ etat: 'ARC reçu', code: '2026-S49' }, { etat: 'ARC reçu', code: '2027-S02' }], '2026-S50'), '⚠ ARC reçu S02', 'deux commandes : la plus tardive');
  egal(a([{ etat: 'ARC reçu', code: '' }], '2026-S50'), '⚠ ARC reçu', 'un ARC sans semaine, et la série est placée');
  egal(a([{ etat: 'reçue', code: '2026-S45' }, { etat: 'commandée', alerte: 'ARC manquant' }], '2026-S50'), '⚠ ARC manquant');
  egal(a([{ etat: 'ARC reçu', alerte: 'en retard', code: '2026-S46' }]), '▸ en retard S46', 'pas placée : pas de ⚠');
  egal(a([{ etat: 'ARC reçu', alerte: 'en retard', code: '2026-S46' }], '2026-S48'), '⚠ en retard S46');
  egal(a([{ etat: 'reçue partiellement', code: '2026-S49' }], '2026-S48'), '⚠ reçue en partie S49');
  egal(a([{ etat: 'commandée' }], '2026-S48', true), '▸ commandée', 'série faite : plus d’alerte');
  egal(a([{ etat: 'reçue', code: '2026-S45' }], '2026-S48'), '▸ reçue');
  egal([R.cdEstAffichage_('▸ reçue'), R.cdEstAffichage_('⚠ ARC manquant'), R.cdEstAffichage_('sans'), R.cdEstAffichage_('reçue'), R.cdEstAffichage_('')], [true, true, false, false, false],
    'un mot tapé par Franck, même « reçue », n’est pas un texte du programme');
});
test('les formules : IFNA et non IFERROR, ni { } ni QUERY ; planning 1.9 : plus de formule pour les séries à commander (écrites par le programme) ni pour CDE À RECEVOIR', () => {
  const f = R.cdFormules_();
  [f.bons, f.recues, f.chantiers].forEach(t => { assert.ok(/^=IFNA\(/.test(t) && !/[{}]|QUERY|IFERROR/.test(t), t); });
  // planning 1.8 (vu chez Google le 10/12/2026) : CHOOSECOLS(#N/A) rend #VALUE!, qu'IFNA laisse passer → jamais autour de FILTER ni de SORT
  [f.bons, f.recues].forEach(x => assert.ok(/^=IFNA\(SORT\(FILTER\(CHOOSECOLS\(/.test(x) && !/CHOOSECOLS\((SORT|FILTER)/.test(x), x));
  egal(f.bons, "=IFNA(SORT(FILTER(CHOOSECOLS('COMMANDES'!A2:U;11;2;3;4;5;6;18;13);'COMMANDES'!L2:L=\"à commander\");1;TRUE);\"(aucune)\")");
  assert.ok(/CHOOSECOLS\('COMMANDES'!A2:U;15;2;3;4;5;6;8;1;16;18;20\);/.test(f.recues) && /="reçue"\);1;FALSE\);"\(aucune\)"\)$/.test(f.recues), f.recues);
  egal(f.calcul, '="Dernier calcul des états : "&\'COMMANDES\'!Z1');
  egal(f.chantiers, "=IFNA(FILTER('LISTES'!A2:A&\" \"&'LISTES'!B2:B;'LISTES'!A2:A<>\"\";'LISTES'!B2:B<>\"\");\"\")");
  egal(Object.keys(f).sort(), ['bons', 'calcul', 'chantiers', 'recues'], 'ni « portes », ni « vitrage », ni « recevoir » : ces listes ne sont plus des formules');
});
test('FOURNISSEURS, les règles : familles séparées par une virgule, un nom écrit deux fois, une famille ou un mode inconnus, une adresse mal écrite', () => {
  egal(R.frFamilles_('Panneaux et chants, Bois massif ; Portes'), ['Panneaux et chants', 'Bois massif', 'Portes'], '« et » ne sépare pas');
  egal(R.frFamilles_(''), []);
  egal([R.frMailsMalEcrits_('a@b.example, c@d.example'), R.frMailsMalEcrits_('commandes@fournisseur'), R.frMailsMalEcrits_('')], [[], ['commandes@fournisseur'], []]);
  const x = R.frIndex_(FOURNISSEURS().concat([
    ['Fournisseur A', 'Vitrage', '', '', '', '', '', false, ''],
    ['FOURNISSEUR D', 'Peinture', '', 'pas une adresse', '', 'par téléphone', '', true, ''],
    ['', '', 'M. Sans Nom', '', '', '', '', false, ''],
    ['', '', '', '', '', '', '', false, ''],
  ]), null);
  egal(x.nb, 4);
  egal(x.parNom['fournisseur a'], { nom: 'FOURNISSEUR A', familles: ['Portes'], consulter: false, ligne: 2, delais: { defaut: 4, parFamille: {}, probleme: '' } });
  egal([x.parNom['fournisseur b'].familles, x.parNom['fournisseur c'].familles, x.parNom['fournisseur c'].consulter], [['Vitrage'], ['Panneaux et chants', 'Bois massif'], true]);
  const t = x.problemes.join('\n');
  assert.ok(/ligne 5 : « Fournisseur A » est déjà écrit ligne 2/.test(t) && /ligne 6 : la famille « Peinture » n’est pas dans la liste/.test(t)
    && /ligne 6 : le mode de commande « par téléphone » n’est pas dans la liste/.test(t) && /ligne 6 : l’adresse mail semble mal écrite/.test(t)
    && /ligne 7 : des renseignements, mais pas de nom/.test(t), t);
  egal(x.problemes.length, 5, 'une ligne vide n’est pas un problème');
});

console.log('Lot 16 C — l’installation');
test('quatre onglets créés (À COMMANDER juste avant COMMANDES ; planning 1.9 : plus de CDE À RECEVOIR), les réglages, les listes de choix ; les semaines ne reçoivent plus rien à droite (planning 1.6)', () => {
  const p = planning();
  egal(p.g.noms('PLANNING').slice(-4), ['À COMMANDER', 'COMMANDES', 'CDE REÇUES', 'FOURNISSEURS']);
  egal(p.g.noms('PLANNING').indexOf('CDE À RECEVOIR'), -1);
  egal(p.cde.lignes[0][26], 'Ordre (ne pas modifier)', 'la colonne technique du rangement, tout à droite');
  egal(p.cde.lignes[0].slice(0, 23), p.ctx.lire('CD_TITRES'));
  egal(p.cde.lignes[0][24], 'Dernier calcul');
  assert.ok(/^19\/11\/2026 à \d\d h \d\d$/.test(p.cde.lignes[0][25]), p.cde.lignes[0][25]);
  egal([p.cde.cases['2:14'], p.cde.cases['2:19'], p.cde.cases['1000:14'], p.cde.cases['2:15']], [true, true, true, undefined], 'cases à cocher : Reçu et Annulée');
  // planning 1.11 : le retard seul colore (la case « État » en rouge gras, la ligne en rouge) ; quatre colonnes cachées ; « Reçu » large, en vert
  egal(p.cde.regles.map(r => r.formule), ['=$L2="annulée"', '=$L2="reçue"', '=($M2="en retard")+($M2="délai habituel dépassé")', '=($M2="en retard")+($M2="délai habituel dépassé")', '=$L2="reçue partiellement"', '=($L2="reçue")*($P2="")', '=($L2="reçue")*ISODD(ROW())']);
  egal([p.cde.cachees.slice().sort((a, b) => a - b), p.cde.largeurs[14]], [[7, 13, 18], 90], '« N° devis », « Alerte », « Bon » : cachées, jamais supprimées ; « Besoin » visible (planning 1.25)');
  egal(p.cde.validations.map(x => x.c).sort(), [2, 3, 4], 'trois listes de choix : fournisseur, famille, chantier');
  assert.ok(p.cde.validations.every(x => x.v.invalide === true), 'des avertissements seulement : rien n’est jamais refusé');
  const re = p.g.onglet('PLANNING', 'RÉGLAGES ATELIER'), regle = type => { const l = re.lignes.filter(x => x[4] === type)[0]; return [l[7], l[8]]; };
  egal(re.lignes[4].slice(7, 9), ['Commande de portes', 'Commande de vitrage']);
  egal([regle('Huisseries'), regle('Portes intérieures / blocs-portes'), regle('Portes vitrées'), regle('Châssis vitrés'), regle('Étagères'), regle('Mobilier')],
    [[true, false], [true, false], [true, true], [false, true], [false, false], [false, false]]);
  egal([re.lignes[4][10], re.lignes.slice(5, 12).map(l => l[10])], ['Familles de commandes', p.ctx.lire('CD_FAMILLES_DEFAUT')]);
  egal([re.lignes[4][12], re.lignes[5][13]], ['Réglage des commandes', 4]);
  const f = p.ctx.cdFormules_(), ac = p.g.onglet('PLANNING', 'À COMMANDER');
  egal(re.formules['6:16'], f.chantiers);
  egal([ac.formules, ac.figees], [{ '1:1': f.calcul }, 1], 'les trois listes sont écrites par le programme ; seule la ligne 1 est figée');
  egal(ac.lignes[2].slice(0, 6), ['Commandée', 'Rien à commander', 'N°', 'Chantier — désignation', 'Type de portes ✎', 'Remarque']);
  // (planning 1.28) de haut en bas : portes (3 séries), vitrages (1), autres (aucune), puis « ➕ »
  egal(ac.lignes.slice(1).map(l => String((l || [])[0] || (l || [])[2] || (l || [])[1] || '').split(/ —| \(vert/)[0]), ['PORTES À COMMANDER', 'Commandée', 'B0012', 'B0103', 'B0013', '', 'VITRAGES À COMMANDER', 'Commandée', 'B0103', '', 'AUTRES À COMMANDER', 'Commandée', '(aucune)', '➕']);
  egal(ac.lignes[8].slice(0, 6), ['Commandée', 'Rien à commander', 'N°', 'Chantier — désignation', 'Type de vitrage ✎', 'Remarque']);
  egal(ac.protections.length, 0, 'À COMMANDER a des cases à cocher : il n’est pas protégé');
  egal([re.lignes[4].slice(20, 22), re.lignes.slice(5, 8).map(l => l[20]), re.lignes[5][21] || ''], [p.ctx.lire('CD_TYPES_TITRES'), ['Alvéolaire', 'Distribution', 'Palière + communs'], ''], 'les deux listes des types à commander');
  egal(ac.lignes[12].slice(0, 11), ['Commandée', 'Besoin', 'Famille', 'Chantier', 'Résumé', 'Remarque', 'Fournisseur', 'Série(s)', 'Alerte', 'Bon', 'Ligne']);
  egal(p.g.onglet('PLANNING', 'CDE REÇUES').formules['4:1'], f.recues);
  egal(p.four.lignes[0], p.ctx.lire('FR_TITRES'));
  egal([p.four.cases['2:8'], p.four.validations.map(x => x.c), p.four.validations[0].v.liste], [true, [6], ['bon joint', 'texte du mail', 'site', 'devis signé']]);
  // planning 1.6 : ni « Cde portes / Cde vitrage » ni aucune autre zone à droite des semaines (le signal « matériel » est dans PRÉVISION ATELIER)
  ['2026-S47', '2026-S48'].forEach(nom => egal(aDroite(p.sem(nom)), RIEN_A_DROITE, nom + ' : rien au-delà de la colonne H'));
  assert.ok(!/posées à droite|semaine\(s\)/.test(p.bilan.faits.join('\n')), 'le bilan ne parle plus des semaines : ' + p.bilan.faits.join('\n'));
  assert.ok(p.series.regles.some(r => r.formule === '=LEFT(AA2)="⚠"') && p.series.regles.some(r => r.formule === '=NOT(ISLOGICAL(J2))') && !p.series.regles.some(r => r.formule === '=LEFT(J2)="⚠"'), j(p.series.regles.map(r => r.formule)));
  egal([p.bilan.cree, p.bilan.aCommander], [true, { Portes: ['B0012', 'B0013', 'B0103'], Vitrage: ['B0103'] }]);
  assert.ok(/Premier calcul fait : à commander — portes : B0012, B0013, B0103 ; vitrages : B0103\./.test(p.bilan.faits.join('\n')), p.bilan.faits.join('\n'));
});
test('relancée : rien n’est touché (aucune écriture hors de l’heure du calcul, règles et listes de choix non doublées, réglages gardés)', () => {
  const p = planning({ fournisseurs: true }), re = p.g.onglet('PLANNING', 'RÉGLAGES ATELIER'), huisseries = re.lignes.filter(x => x[4] === 'Huisseries')[0];
  huisseries[7] = false; re.lignes[5][13] = 6; re.lignes[5][10] = 'Blocs-portes';   // Franck a décoché, changé le délai, renommé une famille
  p.calculer();                                                                      // (sa frappe dans RÉGLAGES ATELIER relance le calcul)
  const avant = p.g.noms('PLANNING').filter(n => n !== 'COMMANDES').map(n => p.g.onglet('PLANNING', n).ecritures);
  const regles = [p.cde.regles.length, p.series.regles.length, p.sem('2026-S48').regles.length, p.cde.validations.length, p.four.validations.length];
  const bilan = p.ctx.cdgInstaller_(p.ss, AUJ);
  egal([bilan.cree, bilan.faits.filter(l => /^•/.test(l)).length], [false, bilan.faits.length], bilan.faits.join('\n'));
  egal(p.g.noms('PLANNING').filter(n => n !== 'COMMANDES').map(n => p.g.onglet('PLANNING', n).ecritures), avant);
  egal([p.cde.regles.length, p.series.regles.length, p.sem('2026-S48').regles.length, p.cde.validations.length, p.four.validations.length], regles);
  egal([huisseries[7], re.lignes[5][13], re.lignes[5][10], p.four.lignes[1][0], p.four.lignes[3][0]], [false, 6, 'Blocs-portes', 'FOURNISSEUR A', 'FOURNISSEUR C']);
});
test('un onglet « COMMANDES » qui existe déjà avec d’autres titres n’est pas celui du programme : on s’arrête, rien n’est créé ni calculé', () => {
  const p = planning({ sansCommandes: true });
  const autre = p.ss.insertSheet('COMMANDES', 0);
  autre.getRange(1, 1, 2, 3).setValues([['Fournisseur', 'Montant', 'Date'], ['FOURNISSEUR A', 1200, '']]);
  const noms = p.g.noms('PLANNING'), ecritures = p.g.onglet('PLANNING', 'COMMANDES').ecritures, re = p.g.onglet('PLANNING', 'RÉGLAGES ATELIER').ecritures;
  const bilan = p.ctx.cdgInstaller_(p.ss, AUJ);
  assert.ok(bilan.faits.length === 1 && !bilan.cree && /n’est pas celle du programme/.test(bilan.faits[0]) && /case A1 : le titre doit être « Commandée le »/.test(bilan.faits[0]) && /Rien n’a été fait/.test(bilan.faits[0]), j(bilan));
  egal([p.g.noms('PLANNING'), p.g.onglet('PLANNING', 'RÉGLAGES ATELIER').ecritures], [noms, re]);
  autre.getRange(2, 1).setValue('b12'); p.ctx.onEdit({ range: autre.getRange(2, 1), source: p.ss });
  egal(p.g.onglet('PLANNING', 'COMMANDES').lignes[1], ['b12', 1200, ''], 'une frappe dans cet onglet n’est pas complétée');
  egal(p.g.onglet('PLANNING', 'COMMANDES').ecritures, ecritures + 1);
  egal(p.ctx.cdgCalculer_(p.ss, AUJ), null);
});
test('un onglet « FOURNISSEURS » qui existe déjà n’est jamais touché ; s’il a d’autres titres, c’est dit et il n’est pas lu', () => {
  const p = planning({ sansCommandes: true });
  const autre = p.ss.insertSheet('FOURNISSEURS', 0);
  autre.getRange(1, 1, 2, 2).setValues([['Nom', 'Téléphone'], ['FOURNISSEUR A', '02 00 00 00 01']]);
  const ecritures = p.g.onglet('PLANNING', 'FOURNISSEURS').ecritures;
  const bilan = p.ctx.cdgInstaller_(p.ss, AUJ);
  assert.ok(/Un onglet « FOURNISSEURS » existe déjà, mais ses titres ne sont pas ceux du programme/.test(bilan.faits.join('\n')), bilan.faits.join('\n'));
  egal([p.g.onglet('PLANNING', 'FOURNISSEURS').ecritures, p.g.onglet('PLANNING', 'FOURNISSEURS').lignes[1]], [ecritures, ['FOURNISSEUR A', '02 00 00 00 01']]);
  egal(p.ctx.frgLire_(p.ss), null);
  assert.ok(/Onglet FOURNISSEURS : sa ligne de titres a été changée/.test(p.ctx.plgVerifierAtelier_(p.ss).remarques.join('\n')));
});
test('sans les séries d’atelier : l’installation des commandes refuse, et le dit', () => {
  const p = planning({ sansSeries: true });
  const noms = p.g.noms('PLANNING');
  assert.ok(/lance d’abord « Installer les séries d’atelier »/.test(p.ctx.cdgInstaller_(p.ss, AUJ).faits[0]));
  egal(p.g.noms('PLANNING'), noms);
});
test('pas installé = rien ne change : « Vérifier l’atelier », l’ouverture et les frappes d’atelier marchent comme avant', () => {
  const p = planning({ sansCommandes: true });
  p.ctx.onOpen();
  const r = p.ctx.plgVerifierAtelier_(p.ss);
  egal([r.ok, r.commandes], [true, null]);
  assert.ok(!/ommandes/.test(r.message), r.message);
  egal(p.sem('2026-S48').formules['3:23'], undefined, 'pas de colonnes de commande dans les semaines');
  egal(p.serie('B0012').slice(9, 11), ['', '']);
});
test('la reprise du premier jour, par le menu : « Oui » marque « sans » les séries en cours (cases vides seulement) ; « Non » les laisse', () => {
  const p = planning({ sansCommandes: true });
  p.serie('B0013')[9] = 'voir stock';                         // un texte de Franck : jamais remplacé
  p.g.ui.reponses = ['YES'];
  const faits = p.ctx.menuInstallerCommandes();
  assert.ok(/3 série\(s\) en cours n’ont pas de ligne de commande/.test(p.g.ui.alertes[0].texte) && /Les marquer « sans »/.test(p.g.ui.alertes[0].texte), p.g.ui.alertes[0].texte);
  assert.ok(/3 case\(s\) marquée\(s\) « sans »/.test(faits.join('\n')), faits.join('\n'));
  egal([p.serie('B0012')[9], p.serie('B0013')[9], p.serie('B0103')[9], p.serie('B0103')[10], p.serie('B0104')[9]], ['sans', 'voir stock', 'sans', 'sans', '']);
  egal(p.ctx.cdgCalculer_(p.ss, AUJ).aCommander, { Portes: ['B0013'], Vitrage: [] }, 'B0013 reste à commander : sa case portait un autre texte');
  // relancée : COMMANDES existe déjà, la question n'est plus posée
  const n = p.g.ui.alertes.length;
  p.ctx.menuInstallerCommandes();
  egal(p.g.ui.alertes.length, n + 1, 'une seule fenêtre : le bilan');
  const q = planning({ sansCommandes: true });
  q.g.ui.reponses = ['NO'];
  assert.ok(/laissées dans À COMMANDER/.test(q.ctx.menuInstallerCommandes().join('\n')));
  egal(q.serie('B0012')[9], false, 'planning 1.9 : une case à cocher, décochée');
});

console.log('Lot 16 C — la frappe dans COMMANDES');
test('« b12 » → « B0012 », le chantier « N° NOM », la famille, le besoin de la série ; « a » = aujourd’hui ; « 2 » → « 2027-S02 »', () => {
  const p = planning();
  let l = p.taper(2, 'series', 'b12');
  egal(v(l, 'series chantier fam besoin etat alerte cles'), ['B0012', '901 LES TILLEULS', 'Portes', '2026-S48', 'à commander', 'à envoyer', '|B0012|']);
  egal(v(l, 'cmd'), [''], 'pas de date tant que la commande n’est pas partie');
  l = p.taper(2, 'cmd', 'a');
  egal([jour(l[0])].concat(v(l, 'etat alerte')), [AUJ, 'commandée', '']);
  l = p.taper(2, 'liv', '2');
  egal(v(l, 'liv etat alerte'), ['2027-S02', 'ARC reçu', 'après le besoin'], 'livraison S02 de 2027, besoin S48 de 2026');
  egal(p.serie('B0012')[26], '▸ ARC reçu S02', 'le rappel dans SÉRIES');
  l = p.taper(2, 'arc', 'A');
  egal(jour(l[C.arc - 1]), AUJ);
  egal(p.calculer().aCommander, { Portes: ['B0013', 'B0103'], Vitrage: ['B0103'] }, 'B0012 n’est plus à commander');
  egal(p.calculer().ecrites, 0, 'un second calcul n’écrit rien');
});
test('un bon prêt mais pas parti ne sort PAS la série du rappel : elle reste « à commander » tant que la commande n’est pas partie', () => {
  const p = planning();
  const l = p.taper(2, 'series', 'B0012');
  egal(v(l, 'etat'), ['à commander']);
  let r = p.calculer();
  egal([r.aCommander.Portes, r.bilan.bons, p.serie('B0012')[26]], [['B0012', 'B0013', 'B0103'], 1, '▸ bon prêt, pas parti']);
  p.taper(2, 'cmd', 'a');
  r = p.calculer();
  egal([r.aCommander.Portes, r.bilan.bons, p.serie('B0012')[26]], [['B0013', 'B0103'], 0, '▸ commandée']);
});
test('une commande sans série (panneaux, quincaillerie…) : fournisseur écrit comme dans FOURNISSEURS, famille d’après le fournisseur, chantier et besoin tapés', () => {
  const p = planning({ fournisseurs: true });
  let l = p.taper(2, 'four', 'fournisseur a');
  egal(v(l, 'four fam etat alerte'), ['FOURNISSEUR A', 'Portes', 'à commander', ''], 'un fournisseur qui n’a qu’une famille : elle se remplit');
  l = p.taper(3, 'four', 'Fournisseur C');
  egal(v(l, 'four fam'), ['FOURNISSEUR C', ''], 'deux familles : à choisir');
  l = p.taper(3, 'fam', 'panneaux et chant');
  l = p.taper(3, 'chantier', '903');
  l = p.taper(3, 'besoin', '50');
  l = p.taper(3, 'resume', '30 panneaux MDF 19');
  egal(v(l, 'fam chantier besoin etat alerte series cles'), ['Panneaux et chants', '903 LES LILAS', '2026-S50', 'à commander', 'à envoyer', '', '']);
  l = p.taper(3, 'cmd', '16/11/2026'); l = p.taper(3, 'liv', '51');
  egal(v(l, 'liv besoin etat alerte'), ['2026-S51', '2026-S50', 'ARC reçu', 'après le besoin'], 'le besoin tapé n’est pas touché');
  l = p.taper(4, 'four', 'INCONNU SARL'); l = p.taper(4, 'fam', 'Peinture'); l = p.taper(4, 'chantier', 'DÉPÔT');
  egal(v(l, 'four fam chantier etat'), ['INCONNU SARL', 'Peinture', 'DÉPÔT', 'à commander'], 'rien n’est refusé');
  const r = p.calculer();
  egal([r.bilan.fournisseursInconnus, r.bilan.famillesInconnues, r.aCommander], [['INCONNU SARL'], ['Peinture'], { Portes: ['B0012', 'B0013', 'B0103'], Vitrage: ['B0103'] }]);
  const t = p.ctx.plgVerifierAtelier_(p.ss).remarques.join('\n');
  assert.ok(/fournisseur\(s\) absent\(s\) de l’onglet FOURNISSEURS : INCONNU SARL\./.test(t) && /famille\(s\) absente\(s\) de la liste de RÉGLAGES ATELIER : Peinture\./.test(t), t);
});
test('FOURNISSEURS vide (pas encore rempli) : aucun fournisseur n’est signalé comme inconnu', () => {
  const p = planning();
  p.taper(2, 'four', 'FOURNISSEUR A');
  egal(p.calculer().bilan.fournisseursInconnus, []);
});
test('une commande pour plusieurs séries : le besoin le plus proche ; un type qui demande portes ET vitrage : la famille est à choisir', () => {
  const p = planning();
  let l = p.taper(2, 'series', 'B0012 b13');
  egal(v(l, 'series chantier fam besoin cles'), ['B0012 B0013', '901 LES TILLEULS', 'Portes', '2026-S48', '|B0012|B0013|']);
  l = p.taper(3, 'series', 'b103');
  egal(v(l, 'series chantier fam besoin'), ['B0103', '903 LES LILAS', '', '2026-S49']);
  let r = p.calculer();
  assert.ok(r.remarques.some(x => /ligne 3 : la famille est à choisir/.test(x)), j(r.remarques));
  l = p.taper(3, 'fam', 'vitrages'); p.taper(3, 'cmd', 'a');
  egal(v(l, 'fam'), ['Vitrage']);
  egal(p.calculer().aCommander, { Portes: ['B0012', 'B0013', 'B0103'], Vitrage: [] });
  l = p.taper(5, 'series', 'B0012 B0104');
  egal(v(l, 'chantier'), ['901 LES TILLEULS + 903 LES LILAS'], 'deux chantiers : les deux');
});
test('le besoin suit le planning : la première semaine où la série est placée, sinon sa semaine souhaitée ; avec une série, un besoin tapé est remplacé', () => {
  const p = planning();
  let l = p.taper(2, 'series', 'B0013');
  egal(v(l, 'besoin'), ['2026-S50'], 'pas placée : la semaine souhaitée');
  l = p.taper(2, 'besoin', '2027-S10');
  egal(v(l, 'besoin'), ['2026-S50'], 'la série fait foi');
  p.placer('2026-S48', 'Paul M.', 1, 'B0013');
  egal([p.serie('B0013')[17], v(p.cde.lignes[1], 'besoin alerte')], ['|2026-S48|', ['2026-S48', 'à envoyer']], 'placée en S48 : le besoin avance');
});
test('une date n’est écrite que si la case est vide : « Commandée le » et « Reçue le » écrites à la main ne sont jamais écrasées', () => {
  const p = planning();
  p.coller(2, { series: 'B0012', cmd: new Date(2026, 10, 2), recueLe: new Date(2026, 10, 17) });   // la marchandise est arrivée avant-hier
  let l = p.taper(2, 'recu', true);
  egal([jour(l[0]), jour(l[C.recueLe - 1])].concat(v(l, 'etat alerte')), ['2026-11-02', '2026-11-17', 'reçue', '']);
  p.taper(3, 'four', 'FOURNISSEUR C'); l = p.taper(3, 'recu', true);
  egal([jour(l[C.recueLe - 1])].concat(v(l, 'etat cmd')), [AUJ, 'reçue', ''], 'case vide : la date du jour ; « Commandée le » n’est pas inventée');
});
test('« Reçu » décoché à la main : la date de réception s’efface ; aucun autre calcul n’efface une date', () => {
  const p = planning();
  p.taper(2, 'series', 'B0012'); p.taper(2, 'cmd', 'a'); p.taper(2, 'recu', true);
  egal(p.serie('B0012')[26], '▸ reçue');
  let l = p.taper(2, 'recu', false);
  egal(v(l, 'recueLe etat'), ['', 'commandée']);
  // plusieurs cases décochées d'un coup (barre d'espace, collage) : aucune date n'est effacée
  p.taper(2, 'recu', true);
  p.coller(4, { four: 'FOURNISSEUR A', resume: 'chants', cmd: new Date(2026, 10, 10), recu: true, recueLe: new Date(2026, 10, 12) });
  p.cde.lignes[1][C.recu - 1] = false; p.cde.lignes[3][C.recu - 1] = false;
  p.ctx.onEdit({ range: p.sh.getRange(2, C.recu, 3, 1), source: p.ss });
  egal([jour(p.cde.lignes[1][C.recueLe - 1]), jour(p.cde.lignes[3][C.recueLe - 1])], ['2026-11-19', '2026-11-12']);
  // une case déjà décochée, réécrite décochée, avec une date tapée à la main (une réception en partie) : la date reste
  p.coller(5, { four: 'FOURNISSEUR A', resume: 'bois', cmd: new Date(2026, 10, 10), recu: false, recueLe: new Date(2026, 10, 13) });
  l = p.taper(5, 'recu', false);
  egal(jour(l[C.recueLe - 1]), '2026-11-13');
  p.cde.lignes[1][C.recueLe - 1] = ''; p.cde.lignes[3] = []; p.cde.lignes[4] = [];
  // une ligne collée : pas reçue, mais une date de réception écrite (une erreur de collage) : le calcul ne l'efface pas
  p.coller(3, { series: 'B0013', fam: 'Portes', four: 'FOURNISSEUR A', num: '4500131', cmd: new Date(2026, 10, 16), liv: '51', recu: false, recueLe: new Date(2026, 10, 18) });
  p.calculer(); p.ctx.plgVerifierAtelier_(p.ss);
  const k13 = p.cde.lignes.findIndex((x, i) => i > 0 && x && x[C.series - 1] === 'B0013');      // (1.31) rangée : la plus ancienne commande passée en haut
  l = p.cde.lignes[k13];
  egal([k13, jour(l[0]), jour(l[C.recueLe - 1])].concat(v(l, 'series liv etat alerte')), [1, '2026-11-16', '2026-11-18', 'B0013', '2026-S51', 'ARC reçu', 'après le besoin']);
  l = p.taper(k13 + 1, 'bl', 'BL 778');                               // une frappe dans une AUTRE colonne ne l'efface pas non plus
  egal(jour(l[C.recueLe - 1]), '2026-11-18');
});
test('les alertes en rouge de Franck : livraison après le besoin, pas d’ARC 5 jours après la commande, semaine de livraison dépassée', () => {
  const p = planning();
  p.coller(2, { series: 'B0012', fam: 'Portes', four: 'FOURNISSEUR A', cmd: new Date(2026, 10, 12) });                 // jeudi 12 : 5 jours
  p.coller(3, { series: 'B0013', fam: 'Portes', four: 'FOURNISSEUR A', cmd: new Date(2026, 10, 13) });                 // 4 jours
  p.coller(4, { series: 'B0103', fam: 'Portes', four: 'FOURNISSEUR A', num: '4500125', cmd: new Date(2026, 10, 2), liv: '46' });
  p.coller(5, { series: 'B0103', fam: 'Vitrage', four: 'FOURNISSEUR B', cmd: new Date(2026, 10, 2), liv: 'fin janvier' });
  p.coller(6, { four: 'FOURNISSEUR C', fam: 'Quincaillerie', cmd: '12 novembre', num: 'Q-18' });
  p.coller(7, { four: 'FOURNISSEUR C', fam: 'Panneaux et chants', cmd: new Date(2026, 10, 2), arc: new Date(2026, 10, 4), liv: '46', bl: 'BL 91', reliquat: '5 panneaux', besoin: '2026-S50' });
  p.coller(8, { four: 'FOURNISSEUR C', fam: 'Bois massif', cmd: new Date(2026, 10, 16), arc: new Date(2026, 10, 18), liv: '2027-S04', besoin: '2027-S02' });
  p.coller(9, { four: 'FOURNISSEUR C', fam: 'Bois massif', num: 'B-77' });
  const r = p.calculer();
  egal([2, 3, 4, 5, 6, 7, 8, 9].map(n => v(p.cde.lignes[n - 1], 'etat alerte').join(' / ')),
    ['commandée / ARC manquant', 'commandée / ', 'ARC reçu / en retard', 'ARC reçu / semaine à vérifier', 'à commander / ', 'reçue partiellement / en retard', 'ARC reçu / après le besoin', 'à commander / ']);
  egal([v(p.cde.lignes[3], 'liv'), v(p.cde.lignes[4], 'liv'), v(p.cde.lignes[5], 'cmd')], [['2026-S46'], ['fin janvier'], ['12 novembre']], 'une semaine ou une date illisible n’est jamais remplacée');
  egal(r.bilan.alertes, { 'semaine à vérifier': ['FOURNISSEUR B, ligne 5'], 'remplacée : à annuler': [], 'en retard': ['FOURNISSEUR A, ligne 4', 'FOURNISSEUR C, ligne 7'], 'ARC modifié': [],
    'ARC manquant': ['FOURNISSEUR A, ligne 2'], 'après le besoin': ['FOURNISSEUR C, ligne 8'], 'à envoyer': [], 'délai habituel dépassé': [], 'estimée après le besoin': [], 'plus long que d’habitude': [] });
  egal([r.bilan.nb, r.bilan.bons], [8, 2]);
  // (planning 1.13) l'alerte se lit dans « État », en mots courts, par le FORMAT de la case : sa valeur reste le mot fixe de l'état
  const fmt = n => (p.cde.formats || {})[n + ':' + C.etat];
  egal([2, 3, 4, 5, 6, 7, 8].map(fmt), ['@" — ⚠ ARC manquant"', '@', '@" — ⚠ en retard"', '@" — ⚠ semaine à vérifier"', '@', '@" — ⚠ en retard"', '@" — ⚠ livraison après le besoin"']);
  const n0 = p.g.journal.filter(x => x[1] === 'setNumberFormats').length;
  p.calculer();
  egal(p.g.journal.filter(x => x[1] === 'setNumberFormats').length, n0, 'rien n’a changé : les formats ne sont pas réécrits');
  assert.ok(r.remarques.some(x => /ligne 6 : la date « Commandée le » n’est pas lisible/.test(x)), j(r.remarques));
  assert.ok(r.remarques.some(x => /ligne 9 : un n° de commande du fournisseur, mais pas de date « Commandée le »/.test(x)), j(r.remarques));
  egal([p.serie('B0012')[26], p.serie('B0013')[26], p.serie('B0103')[26], p.serie('B0103')[27]], ['▸ ARC manquant', '▸ commandée', '▸ en retard S46', '▸ semaine à vérifier']);
});
test('un reliquat : « reçue partiellement », même « Reçu » coché (planning 1.9), jusqu’à ce que le reliquat soit effacé ; « 0 » ou « RAS » dans Reliquat ne compte pas', () => {
  const p = planning();
  p.coller(2, { four: 'FOURNISSEUR C', fam: 'Panneaux et chants', cmd: new Date(2026, 10, 2), liv: '2026-S49', reliquat: '5 panneaux' });
  p.coller(3, { four: 'FOURNISSEUR C', fam: 'Panneaux et chants', cmd: new Date(2026, 10, 2), liv: '2026-S49', reliquat: 'RAS' });
  p.calculer();
  egal([v(p.cde.lignes[1], 'etat alerte'), v(p.cde.lignes[2], 'etat alerte')], [['reçue partiellement', ''], ['ARC reçu', '']]);
  const l = p.taper(2, 'recu', true);
  egal(v(l, 'etat reliquat'), ['reçue partiellement', '5 panneaux'], 'le reliquat garde la commande dans les commandes en cours ; son texte n’est pas effacé');
  egal(v(p.taper(2, 'reliquat', 'ras'), 'etat'), ['reçue'], 'le reliquat est arrivé : « ras » (ou la case vidée)');
  egal(v(p.taper(2, 'reliquat', ''), 'etat'), ['reçue']);
});
test('une commande annulée : la ligne reste, la série redevient « à commander », son rappel s’efface', () => {
  const p = planning();
  p.taper(2, 'series', 'B0012'); p.taper(2, 'cmd', 'a');
  egal(p.serie('B0012')[26], '▸ commandée');
  const l = p.taper(2, 'annulee', true);
  egal(v(l, 'series etat alerte'), ['B0012', 'annulée', '']);
  egal(p.serie('B0012')[26], '');
  egal(p.calculer().aCommander.Portes, ['B0012', 'B0013', 'B0103']);
  p.taper(3, 'series', 'B0012'); p.taper(3, 'cmd', 'a');          // recommandée ailleurs
  egal(p.serie('B0012')[26], '▸ commandée');
  egal(p.calculer().aCommander.Portes, ['B0013', 'B0103']);
});
test('les cases de SÉRIES sont un rappel : « sans » et tout texte tapé par Franck ne sont jamais écrasés ; seul « sans » retire de la liste', () => {
  const p = planning();
  p.serie('B0012')[9] = 'sans'; p.serie('B0013')[9] = 'voir stock'; p.serie('B0103')[9] = 'Sans'; p.serie('B0103')[10] = 'sans vitrage';
  egal(p.calculer().aCommander, { Portes: ['B0013'], Vitrage: ['B0103'] });
  p.taper(2, 'series', 'B0012 B0013'); p.taper(2, 'cmd', 'a'); p.taper(2, 'liv', '50');
  egal([p.serie('B0012')[9], p.serie('B0013')[9]], ['sans', 'voir stock']);
  egal(p.calculer().aCommander.Portes, [], 'B0013 a une commande partie : elle n’est plus à commander, même si sa case porte un autre texte');
});
test('plusieurs commandes pour une série : le rappel montre la plus inquiétante ; une ligne vidée perd son état et son alerte', () => {
  const p = planning();
  p.coller(2, { series: 'B0012', fam: 'Portes', four: 'FOURNISSEUR A', cmd: new Date(2026, 10, 2), liv: '45', recu: true, recueLe: new Date(2026, 10, 6) });
  p.coller(3, { series: 'B0012', fam: 'Portes', four: 'FOURNISSEUR A', cmd: new Date(2026, 10, 12) });
  p.calculer();
  egal([v(p.cde.lignes[1], 'etat alerte'), v(p.cde.lignes[2], 'etat alerte'), p.serie('B0012')[26]], [['reçue', ''], ['commandée', 'ARC manquant'], '▸ ARC manquant']);
  p.sh.getRange(3, 1, 1, 11).clearContent(); p.ctx.onEdit({ range: p.sh.getRange(3, 1, 1, 11), source: p.ss });
  egal([v(p.cde.lignes[2], 'etat alerte cles'), p.serie('B0012')[26]], [['', '', ''], '▸ reçue']);
});
test('un numéro illisible ou inconnu, un type sans règle : rien n’est bloqué, tout est dit', () => {
  const p = planning({ series: SERIES().concat([serie('B0109', 'LES LILAS', 'Verrière sur mesure', '2026-S50')]) });
  const l = p.taper(2, 'series', 'B0012 et b99');
  egal(v(l, 'series cles chantier'), ['B0012 et B0099', '|B0012|B0099|', '901 LES TILLEULS']);
  p.taper(3, 'series', 'b 12');
  const r = p.calculer();
  assert.ok(!r.remarques.some(x => /« et »/.test(x)), j(r.remarques));
  assert.ok(r.remarques.some(x => /ligne 3 : « b 12 » ressemble à un numéro B mal écrit/.test(x)), j(r.remarques));
  assert.ok(r.remarques.some(x => /ligne 2 : la série B0099 n’est pas dans le registre/.test(x)), j(r.remarques));
  assert.ok(r.remarques.some(x => /Le type « Verrière sur mesure »/.test(x) && /aucune commande ne sera proposée/.test(x)), j(r.remarques));
});
test('le délai de l’alerte « à envoyer » et la liste des familles se règlent dans RÉGLAGES ATELIER', () => {
  const p = planning(), re = p.g.onglet('PLANNING', 'RÉGLAGES ATELIER');
  p.coller(2, { four: 'FOURNISSEUR C', fam: 'peinture', besoin: '2026-S52' });     // dans 5 semaines
  let r = p.calculer();
  egal([v(p.cde.lignes[1], 'fam alerte'), r.bilan.famillesInconnues, r.listes.delaiEnvoi], [['peinture', ''], ['peinture'], 4]);
  re.lignes[5][13] = 6; re.lignes[12][10] = 'Peinture';
  r = p.calculer();
  egal([v(p.cde.lignes[1], 'fam alerte'), r.bilan.famillesInconnues, r.listes.delaiEnvoi], [['Peinture', 'à envoyer'], [], 6]);
  re.lignes[5][13] = 'bientôt';
  egal(p.calculer().listes.delaiEnvoi, 4, 'un réglage illisible : 4 semaines');
});
test('la colonne « Signal » (réservée aux skills) : « remplacée : à annuler » jusqu’à ce que Franck coche « Annulée » ; « ARC modifié » jusqu’à ce qu’il corrige la semaine', () => {
  const p = planning();
  p.coller(2, { series: 'B0012', fam: 'Portes', four: 'FOURNISSEUR A', cmd: new Date(2026, 10, 16), liv: '2026-S48', ref: '901/PORTES-H0012-1', signal: 'remplacee' });
  p.coller(3, { series: 'B0013', fam: 'Portes', four: 'FOURNISSEUR A', cmd: new Date(2026, 10, 16), arc: new Date(2026, 10, 17), liv: '2026-S49', signal: 'arc:2026-S50' });
  p.calculer();
  egal([v(p.cde.lignes[1], 'etat alerte ref'), v(p.cde.lignes[2], 'etat alerte liv')], [['ARC reçu', 'remplacée : à annuler', '901/PORTES-H0012-1'], ['ARC reçu', 'ARC modifié', '2026-S49']]);
  egal(v(p.taper(2, 'annulee', true), 'etat alerte'), ['annulée', '']);
  egal(v(p.taper(3, 'liv', '50'), 'liv alerte signal'), ['2026-S50', '', 'arc:2026-S50'], 'la semaine corrigée par Franck : plus d’alerte');
});

console.log('Lot 16 C — le rappel dans le planning, le masquage, les contrôles');
test('« ⚠ » : la série est placée avant la semaine de livraison (visible dans SÉRIES ; la semaine a ses deux colonnes)', () => {
  const p = planning();
  p.taper(2, 'series', 'B0012'); p.taper(2, 'cmd', 'a'); p.taper(2, 'liv', '2');
  egal(p.serie('B0012')[26], '▸ ARC reçu S02');
  p.placer('2026-S48', 'Luc B.', 1, 'B0012');                    // mardi 24/11 : avant la livraison (S02 de 2027)
  egal([p.serie('B0012')[4], p.serie('B0012')[17], p.serie('B0012')[26]], ['planifiée', '|2026-S48|', '⚠ ARC reçu S02']);
  p.taper(2, 'liv', '47');                                      // l'ARC est corrigé : livraison cette semaine
  egal(p.serie('B0012')[26], '▸ ARC reçu S47');
  p.taper(2, 'liv', '46');                                      // en retard, et la série est placée
  egal([v(p.cde.lignes[1], 'etat alerte'), p.serie('B0012')[26]], [['ARC reçu', 'en retard'], '⚠ en retard S46']);
  p.taper(2, 'recu', true);
  egal(p.serie('B0012')[26], '▸ reçue');
});
test('une commande reçue depuis 90 jours (planning 1.9 : 3 mois) ou annulée depuis 15 jours est masquée, jamais supprimée ; « Afficher toutes les commandes » la remontre', () => {
  const p = planning();
  p.coller(2, { series: 'B0012', fam: 'Portes', num: '4500123', cmd: new Date(2026, 6, 6), liv: '30', recu: true, recueLe: new Date(2026, 7, 21) });   // reçue le 21/08 : 90 jours
  p.coller(3, { series: 'B0013', fam: 'Portes', num: '4500124', cmd: new Date(2026, 6, 6), liv: '30', recu: true, recueLe: new Date(2026, 7, 22) });   // 89 jours
  p.coller(4, { series: 'B0103', fam: 'Portes', num: '4500125', cmd: new Date(2026, 9, 5), annulee: true });                                           // annulée, commandée le 05/10
  p.coller(5, { four: 'FOURNISSEUR C', resume: 'bon refait', annulee: true });                                                                       // annulée sans être jamais partie
  p.coller(6, { four: 'FOURNISSEUR C', resume: 'annulée hier', cmd: new Date(2026, 10, 18), annulee: true });
  egal(p.calculer().masquees, 3);
  egal(p.cde.masquees, {}, 'une frappe ne masque rien');
  p.ctx.plgVerifierAtelier_(p.ss);
  egal(p.cde.masquees, { 3: true, 4: true, 5: true });
  egal(p.cde.lignes.slice(1, 4).map(l => v(l, 'num')[0]), ['4500124', '4500123', '4500125'], 'aucune ligne supprimée ; (1.27) la reçue la plus récente d’abord, même sans N° BL');
  egal(p.ctx.menuAfficherCommandes(), true);
  egal(p.cde.masquees, {});
});
test('quelqu’un tape pendant le calcul : sa ligne n’est pas écrite par ce calcul-là (ni SÉRIES), le second passage rattrape ; les autres lignes sont écrites', () => {
  const p = planning();
  p.coller(2, { series: 'b12', four: 'FOURNISSEUR A', cmd: new Date(2026, 10, 16) });
  p.coller(3, { series: 'b13', four: 'FOURNISSEUR A', cmd: new Date(2026, 10, 16) });
  const vrai = p.ctx.cdCalculer_;
  let passages = 0;
  // pendant le PREMIER calcul, Franck change le fournisseur de la ligne 2
  p.ctx.cdCalculer_ = (...a) => { const r = vrai(...a); if (++passages === 1) p.cde.lignes[1][C.four - 1] = 'FOURNISSEUR B'; return r; };
  let r = p.calculer();
  egal([passages, r.sautees, /COMMANDES a bougé/.test(r.remarques.join(' '))], [2, 0, false], 'un second passage, tout de suite');
  egal([v(p.cde.lignes[1], 'series four etat'), v(p.cde.lignes[2], 'series etat'), p.serie('B0012')[26]], [['B0012', 'FOURNISSEUR B', 'commandée'], ['B0013', 'commandée'], '▸ commandée']);
  // quelqu'un tape sans arrêt (à chaque passage) : sa ligne n'est pas écrite, c'est dit, rien n'est masqué ; le calcul suivant rattrape
  const q = planning();
  q.coller(2, { series: 'b12', four: 'FOURNISSEUR A', cmd: new Date(2026, 10, 16) });
  q.coller(3, { series: 'b13', four: 'FOURNISSEUR A', cmd: new Date(2026, 10, 16) });
  const vraiQ = q.ctx.cdCalculer_;
  let k = 0;
  q.ctx.cdCalculer_ = (...a) => { const x = vraiQ(...a); q.cde.lignes[1][C.resume - 1] = 'frappe ' + (++k); return x; };
  r = q.calculer();
  egal([r.sautees, /1 ligne\(s\) n’ont pas été écrites/.test(r.remarques.join(' '))], [1, true], j(r.remarques));
  egal([v(q.cde.lignes[1], 'series etat'), v(q.cde.lignes[2], 'series etat'), q.serie('B0012')[26] || ''], [['b12', ''], ['B0013', 'commandée'], '']);
  q.ctx.cdCalculer_ = vraiQ;
  q.calculer();
  egal([v(q.cde.lignes[1], 'series resume etat'), q.serie('B0012')[26]], [['B0012', 'frappe 2', 'commandée'], '▸ commandée']);
});
test('ce que Franck vient de taper n’est jamais remplacé par un calcul parti avant (la vraie date de réception, la famille, une ligne supprimée)', () => {
  const p = planning();
  p.coller(2, { series: 'b12', four: 'FOURNISSEUR A', fam: 'Portes', cmd: new Date(2026, 10, 16), recu: true });
  const vrai = p.ctx.cdCalculer_;
  let passages = 0;
  // « Reçu » coché ; pendant le calcul (qui a lu « Reçue le » vide), Franck tape la vraie date : le 17/11
  p.ctx.cdCalculer_ = (...a) => { const r = vrai(...a); if (++passages === 1) p.cde.lignes[1][C.recueLe - 1] = new Date(2026, 10, 17); return r; };
  p.calculer();
  egal([jour(p.cde.lignes[1][C.recueLe - 1])].concat(v(p.cde.lignes[1], 'etat')), ['2026-11-17', 'reçue'], 'pas la date du jour');
  // une ligne supprimée pendant le calcul : la date de « a » ne tombe pas sur la ligne voisine
  const q = planning();
  q.coller(2, { four: 'FOURNISSEUR A', cmd: 'a' });
  q.coller(3, { four: 'FOURNISSEUR A', resume: 'un bon prêt' });
  const vraiQ = q.ctx.cdCalculer_;
  let n = 0;
  q.ctx.cdCalculer_ = (...a) => { const x = vraiQ(...a); if (++n === 1) q.cde.lignes.splice(1, 1); return x; };
  q.calculer();
  egal(v(q.cde.lignes[1], 'cmd resume etat'), ['', 'un bon prêt', 'à commander'], 'la ligne voisine n’est pas devenue « commandée »');
  // un texte qui commencerait comme une formule n'est pas réécrit par le programme
  const f = planning();
  f.coller(2, { series: '=a, =b', resume: 'essai' });
  f.calculer();
  egal(v(f.cde.lignes[1], 'series'), ['=a, =b']);
});
test('une installation coupée en route se rattrape à la relance : les listes de choix sont posées, la question du premier jour est posée', () => {
  const p = planning({ sansCommandes: true }), vraie = p.ctx.cdgCreerListes_;
  p.ctx.cdgCreerListes_ = () => { throw new Error('coupé par Google'); };
  egal(p.ctx.menuInstallerCommandes(), null);
  assert.ok(/Pas fait : coupé par Google/.test(p.g.ui.alertes[0].texte), p.g.ui.alertes[0].texte);
  const cde = p.g.onglet('PLANNING', 'COMMANDES');
  egal([cde.validations.length, cde.lignes[0][23] || ''], [0, ''], 'COMMANDES est créé, mais l’installation n’est pas allée au bout');
  p.ctx.cdgCreerListes_ = vraie;
  p.g.ui.reponses = ['NO'];
  const faits = p.ctx.menuInstallerCommandes();
  assert.ok(/série\(s\) en cours n’ont pas de ligne de commande/.test(p.g.ui.alertes[1].texte), p.g.ui.alertes[1].texte);
  egal([cde.validations.length, /^Installé le 19\/11\/2026$/.test(cde.lignes[0][23]), /laissées dans À COMMANDER/.test(faits.join('\n'))], [3, true, true]);
});
test('à l’ouverture du Sheet : le calcul, une fois par jour (« en retard » apparaît même si la nuit n’a pas tourné)', () => {
  const p = planning();
  p.taper(2, 'series', 'B0012'); p.taper(2, 'cmd', 'a'); p.taper(2, 'liv', '47');
  egal(v(p.cde.lignes[1], 'etat alerte'), ['ARC reçu', '']);
  const ecritures = p.cde.ecritures;
  p.ctx.onOpen();
  egal(p.cde.ecritures, ecritures, 'déjà calculé aujourd’hui : rien');
  p.g.maintenant += 2 * 86400000;                              // samedi 21/11 : le vendredi de la semaine 47 est passé
  p.ctx.onOpen();
  egal([v(p.cde.lignes[1], 'alerte'), p.serie('B0012')[26]], [['en retard'], '▸ en retard S47']);
  assert.ok(/^21\/11\/2026 à /.test(p.cde.lignes[0][25]), p.cde.lignes[0][25]);
});
test('« Vérifier l’atelier » : dit chaque alerte, repose une formule effacée, redessine une liste de À COMMANDER abîmée, relit FOURNISSEURS', () => {
  const p = planning({ fournisseurs: true }), ac = p.g.onglet('PLANNING', 'À COMMANDER'), f = p.ctx.cdFormules_(), re = p.g.onglet('PLANNING', 'RÉGLAGES ATELIER');
  p.four.lignes[4] = ['fournisseur a', 'Portes', '', '', '', '', '', false, ''];
  p.coller(2, { series: 'B0012', fam: 'Portes', four: 'FOURNISSEUR A', cmd: new Date(2026, 10, 12) });
  p.coller(3, { series: 'B0103', fam: 'Portes', four: 'FOURNISSEUR A', cmd: new Date(2026, 10, 2), liv: '46' });
  p.coller(4, { four: 'FOURNISSEUR C', fam: 'Bois massif', besoin: '2026-S48', resume: 'chêne 27 mm' });
  // planning 1.9 : les deux listes de À COMMANDER sont écrites par le programme ; un texte tapé dedans par erreur est remis en état
  acR(p, 4, 3).setValue('tapé par erreur'); acR(p, 4, 11).setValue('');
  p.g.onglet('PLANNING', 'CDE REÇUES').lignes[3][0] = 'texte tapé par erreur';
  re.lignes[5][15] = 'effacée par erreur';
  let r = p.ctx.plgVerifierAtelier_(p.ss);
  assert.ok(/Commandes : 3 ligne\(s\), \d+ cellule\(s\) mise\(s\) à jour, 0 ligne\(s\) ancienne\(s\) masquée\(s\)(, \d+ ligne\(s\) rangée\(s\) \([^)]*\))?\. À commander — portes : B0013 ; vitrages : B0103 ; bons prêts, pas partis : 1\./.test(r.message), r.message);
  const t = r.remarques.join('\n');
  assert.ok(/1 commande\(s\) en retard : FOURNISSEUR A, ligne 2\./.test(t) && /1 commande\(s\) sans ARC depuis 5 jours : FOURNISSEUR A, ligne 3\./.test(t)
    && /1 commande\(s\) prête\(s\) mais pas partie\(s\), alors que le besoin approche : FOURNISSEUR C, ligne 4\./.test(t), t);
  egal([toutAC(p, 3).map(l => l[2]), toutAC(p, 10).map(l => l[2])], [['B0013'], ['B0103']], 'les deux listes sont redessinées d’après le calcul');
  assert.ok(/Onglet CDE REÇUES : une formule avait été effacée ou cassée ; elle est remise/.test(t), t);
  assert.ok(/FOURNISSEURS, ligne 5 : « fournisseur a » est déjà écrit ligne 2/.test(t), t);
  assert.ok(/RÉGLAGES ATELIER : la formule de la liste des chantiers avait été effacée ; elle est remise\./.test(t), t);
  egal([p.g.onglet('PLANNING', 'CDE REÇUES').formules['4:1'], re.lignes[5][15]], [f.recues, f.chantiers]);
  p.g.onglet('PLANNING', 'CDE REÇUES').affiches['4:1'] = '#REF!';
  r = p.ctx.plgVerifierAtelier_(p.ss);
  assert.ok(/Onglet CDE REÇUES : une formule affiche une erreur \(#REF!\)\./.test(r.remarques.join('\n')), r.remarques.join('\n'));
  // l'onglet FOURNISSEURS supprimé, puis COMMANDES renommé par erreur : c'est dit
  p.ss.deleteSheet(p.ss.getSheetByName('FOURNISSEURS'));
  assert.ok(/Onglet FOURNISSEURS introuvable/.test(p.ctx.plgVerifierAtelier_(p.ss).remarques.join('\n')));
  p.sh.setName('COMMANDES 2');
  r = p.ctx.plgVerifierAtelier_(p.ss);
  assert.ok(/Onglet COMMANDES introuvable/.test(r.remarques.join('\n')), r.remarques.join('\n'));
});
test('l’onglet approche de sa limite (4 000 lignes sur 5 000 lues) : « Vérifier l’atelier » propose l’archive de l’année', () => {
  const p = planning();
  for (let i = 2; i <= 4001; i++) p.coller(i, { four: 'FOURNISSEUR C', recu: true, recueLe: new Date(2026, 10, 18), etat: 'reçue' });
  const t = p.ctx.plgVerifierAtelier_(p.ss).remarques.join('\n');
  assert.ok(/COMMANDES approche de sa limite \(4000 lignes sur 5000 lues\) : fais l’archive de l’année/.test(t), t);
  egal(v(p.cde.lignes[4000], 'four etat'), ['FOURNISSEUR C', 'reçue'], 'aucune ligne supprimée');
});
test('une nouvelle semaine ne reçoit plus les deux colonnes de commande (planning 1.6) ; « Vérifier l’atelier » n’y pose rien et ne touche pas à ce qui y est tapé', () => {
  const p = planning();
  const sh = p.ss.insertSheet('2026-S49', 0);
  p.ctx.plgEcrireSemaine_(p.ss, sh, semaine('2026-11-30'), p.ctx.plgListes_(p.ss));
  egal([aDroite(p.sem('2026-S49')), p.sem('2026-S49').maxColonnes], [RIEN_A_DROITE, 26], 'ni « Cde portes », ni formule, ni mise en forme, ni colonne ajoutée');
  p.ss.getSheetByName('2026-S49').getRange(3, 23).setValue('tapé par Franck');
  const r = p.ctx.plgVerifierAtelier_(p.ss);
  egal([r.posees, aDroite(p.sem('2026-S49'))], [0, Object.assign({}, RIEN_A_DROITE, { cases: ['3:23=tapé par Franck'] })], 'rien n’est reposé, rien n’est effacé');
  egal(['2026-S47', '2026-S48'].map(nom => aDroite(p.sem(nom))), [RIEN_A_DROITE, RIEN_A_DROITE]);
});

console.log('Lot 16 C — la nuit, et les garde-fous');
test('le passage de nuit refait le même calcul et masque les lignes anciennes ; sans COMMANDES, il dit « pas installées »', () => {
  const p = planning({ fichiers: FICHIERS.concat(['Publication.gs']), fournisseurs: true });
  p.g.proprietes.PLANNING_ID = 'PLANNING';
  p.coller(2, { series: 'b12', four: 'fournisseur a', num: '4500123', cmd: new Date(2026, 6, 6), liv: '30', recu: true, recueLe: new Date(2026, 7, 3) });
  p.coller(3, { series: 'B0013', four: 'FOURNISSEUR A', num: '4500124', cmd: new Date(2026, 10, 2), liv: '46' });
  const bilan = p.ctx.pubNuit_();
  assert.ok(/rangement des commandes : 2 ligne\(s\) déplacée\(s\) ; commandes d’atelier/.test(bilan), 'le rangement passe avant le calcul : ' + bilan);
  assert.ok(/commandes d’atelier : \d+ cellule\(s\), 1 masquée\(s\)/.test(bilan), bilan);
  egal([v(p.cde.lignes[2], 'series four fam etat'), v(p.cde.lignes[1], 'etat alerte')], [['B0012', 'FOURNISSEUR A', 'Portes', 'reçue'], ['ARC reçu', 'en retard']], '(1.27) la reçue, sans N° BL, est descendue');
  egal(p.cde.masquees, { 3: true });
  const sans = planning({ fichiers: ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'Affiche.gs', 'Publication.gs'], sansCommandes: true, sansSemaines: true });
  sans.g.proprietes.PLANNING_ID = 'PLANNING';
  assert.ok(/commandes d’atelier : pas installées/.test(sans.ctx.pubNuit_()));
});
test('aucun programme ne supprime une ligne ni n’envoie quoi que ce soit ; un seul geste déplace des lignes (le rangement), un seul supprime un onglet (CDE À RECEVOIR), un seul vide une ligne (la case décochée)', () => {
  const code = ['Commandes.gs', 'Fournisseurs.gs'].map(f => fs.readFileSync(path.join(__dirname, '..', 'planning', f), 'utf8').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n')).join('\n');
  ['deleteRow(', 'moveRows', 'deleteColumn', 'MailApp', 'GmailApp', 'UrlFetchApp', 'DriveApp', 'mailto:'].forEach(m => assert.ok(code.indexOf(m) < 0, m + ' ne doit pas être dans le suivi des commandes'));
  // le corps d'une fonction (de « function nom( » à la fonction suivante)
  const corps = nom => { const i = code.indexOf('function ' + nom + '('), k = code.indexOf('\nfunction ', i + 1); assert.ok(i > -1, nom); return code.slice(i, k < 0 ? code.length : k); };
  const fois = (motif, texte) => ((texte === undefined ? code : texte).match(motif) || []).length;
  egal([fois(/\)\.sort\(\{/g), fois(/\)\.sort\(\{/g, corps('cdgRanger_'))], [1, 1], 'un seul tri d’une plage : le rangement de COMMANDES');
  egal([fois(/deleteSheet\(/g), fois(/deleteSheet\(/g, corps('cdgRetirerRecevoir_'))], [1, 1], 'un seul onglet supprimé : l’ancienne liste CDE À RECEVOIR');
  egal(fois(/\.clear\(\)/g), 0, 'aucun effacement complet');
  // (planning 1.28) des lignes sont insérées ou retirées dans À COMMANDER seulement : cdgAppliquer_ n'est appelée que par cdgDessiner_, et lui par cdgACommander_
  egal([fois(/deleteRows\(/g), fois(/deleteRows\(/g, corps('cdgAppliquer_')), fois(/insertRowsBefore\(/g), fois(/insertRowsBefore\(/g, corps('cdgAppliquer_')), fois(/insertRowsBefore\(/g, corps('cdgEcrirePage_'))], [3, 1, 4, 1, 1]);
  // (planning 1.32) … et dans le bloc « SUITES À DONNER », du même onglet : cdgSuites_ n'est appelée que par cdgDessiner_ et par le retour vers la 1.26
  egal([fois(/deleteRows\(/g, corps('cdgSuites_')), fois(/insertRowsBefore\(/g, corps('cdgSuites_'))], [2, 2]);
  egal([fois(/cdgAppliquer_\(/g), fois(/cdgAppliquer_\(/g, corps('cdgDessiner_')), fois(/cdgDessiner_\(/g), fois(/cdgDessiner_\(/g, corps('cdgACommander_'))], [2, 1, 2, 1]);
  assert.ok(/getSheetByName\(CD_ONGLETS\.aCommander\)/.test(corps('cdgACommander_')));
  // les effacements de contenu : la date de réception (décochage direct de « Reçu »), une case de commande de SÉRIES, la ligne
  // créée par une case décochée aussitôt — jamais une autre case de COMMANDES
  // (planning 1.30) dans cdgCase_, deux de plus : « Commandée le » et la livraison estimée d'une saisie libre que la case de la série avait datée le jour même
  egal([fois(/clearContent\(/g, corps('cdgSurEdition_')), fois(/clearContent\(/g, corps('cdgCase_')), fois(/clearContent\(/g, corps('cdgCalculerUneFois_'))], [1, 3, 2]);
  // (planning 1.26) la ligne « ➕ » vidée après « ok », et les DEUX seules cases de COMMANDES effacées : « Commandée le » et la livraison
  // estimée, quand la case est décochée le jour même
  egal(['cdgSurPlus_', 'cdgDecocherBon_'].map(n => fois(/clearContent\(/g, corps(n))), [1, 2]);
  egal(fois(/clearContent\(/g), 9, 'aucun autre effacement');
  assert.ok(!/`/.test(code), 'pas de gabarit de texte (accents graves)');
});
test('aucune coordonnée réelle dans le dépôt : ni adresse mail ni téléphone dans les programmes ; les tests n’ont que des adresses « .example »', () => {
  ['Commandes.gs', 'Fournisseurs.gs'].forEach(f => {
    const t = fs.readFileSync(path.join(__dirname, '..', 'planning', f), 'utf8');
    assert.ok(!/[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(t), 'une adresse mail dans ' + f);
    assert.ok(!/0\d([ .]?\d\d){4}/.test(t), 'un numéro de téléphone dans ' + f);
  });
  const adresses = fs.readFileSync(__filename, 'utf8').match(/[\w.+-]+@[\w-]+\.[a-z]{2,}/gi) || [];
  assert.ok(adresses.length > 0 && adresses.every(a => /\.example$/.test(a)), j(adresses));
});
test('les deux programmes fabriqués contiennent les commandes puis les fournisseurs, après les séries', () => {
  const { LIVRAISONS, SORTIE } = require('../outils/construire-planning');
  LIVRAISONS.forEach(l => {
    egal(l.sources.slice(0, 4), ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs']);
    const t = fs.readFileSync(path.join(SORTIE, l.fichier), 'utf8');
    assert.ok(t.indexOf('function frgLire_(') > t.indexOf('function cdgCalculer_(') && t.indexOf('function cdgCalculer_(') > t.indexOf('function srgCalculer_(') && t.indexOf('function srgCalculer_(') > -1, l.fichier);
  });
});
test('sans Fournisseurs.gs (un ancien assemblage) : le suivi marche quand même, sans l’onglet FOURNISSEURS', () => {
  const p = planning({ fichiers: FICHIERS.filter(f => f !== 'Fournisseurs.gs') });
  egal(p.g.noms('PLANNING').slice(-3), ['À COMMANDER', 'COMMANDES', 'CDE REÇUES']);
  egal(v(p.taper(2, 'series', 'b12'), 'series etat'), ['B0012', 'à commander']);
});

// ══════════════════════════════════════════════════════════════════════════════════════════════
// PLANNING 1.9 — commander par une case à cocher ; À COMMANDER écrit par le programme ; COMMANDES, le seul onglet de suivi
// ══════════════════════════════════════════════════════════════════════════════════════════════
console.log('Planning 1.9 — commander par une case à cocher, À COMMANDER, le rangement de COMMANDES');
// Une case (ou un texte) dans SÉRIES, comme Franck : la valeur est posée, puis le programme réagit
const dansSeries = (p, numero, col, valeur) => {
  const l = p.series.lignes.findIndex(x => x[0] === numero) + 1, sh = p.ss.getSheetByName('SÉRIES');
  sh.getRange(l, col).setValue(valeur); p.ctx.onEdit({ range: sh.getRange(l, col), source: p.ss });
};
// Une case (ou un texte) dans À COMMANDER
// Les numéros d'une des deux listes de séries de À COMMANDER (col = 3 : portes ; 10 : vitrages, comme avant la 1.28)
// (planning 1.9, après relecture : une série qui n'est plus à commander reste sur sa ligne, grisée « ✓ … », jusqu'au moment calme suivant)
const dits = p => p.g.journal.filter(x => x[1] === 'toast').map(x => String(x[2]));
const remplies = p => p.cde.lignes.slice(1).filter(l => l && !R.cdVide_(l.concat(Array(23).fill('')).slice(0, 23))).length;
const PORTES = 10, VITRAGE = 11, TYPE_PORTES = 29, PRECISION = 26;
// Une ligne de COMMANDES (23 cases), par les noms courts de C
const rangee = o => { const r = Array(23).fill(''); Object.keys(o).forEach(k => { r[C[k] - 1] = o[k]; }); return r; };
// Une ligne lue dans le faux Google, sur 23 cases comparables
const entiere = l => j(Array.from({ length: 23 }, (_, k) => { const x = (l || [])[k]; return x === undefined || x === null ? '' : jour(x); }));

test('les colonnes des tests sont celles du programme (cases de SÉRIES, colonnes de suivi, À COMMANDER)', () => {
  const c = R.lire('SR_C'), x = R.lire('SR_X'), a = R.lire('CD_A');
  egal([c.cdePortes, c.cdeVitrage, x.suiviPortes, x.suiviVitrage, x.typePortes, x.typeVitrage, R.lire('SR_P').precision], [PORTES, VITRAGE, 27, 28, TYPE_PORTES, 30, PRECISION]);
  egal([a.commandee, a.sans, a.numero, a.chantier, a.type, a.remarque, a.cols], [0, 1, 2, 3, 4, 5, 6]);
  egal(R.lire('SR_TITRES').slice(8, 11), ['Matériaux (ne sert plus)', 'Portes commandées', 'Vitrage commandé']);
});
test('SÉRIES : une case à cocher pour les types qui demandent une commande, rien pour les autres ; « sans » et un texte tapé ne sont jamais remplacés ; un ancien rappel devient une case', () => {
  const p = planning();
  egal([p.serie('B0012')[9], p.serie('B0012')[10], p.serie('B0103')[9], p.serie('B0103')[10], p.serie('B0104')[9], p.serie('B0104')[10], p.serie('B0105')[10]], [false, '', false, false, '', '', 'sans'],
    'Huisseries : portes ; Portes vitrées : les deux ; Étagères : rien ; une série faite marquée « sans » : « sans » reste');
  egal([p.series.cases['2:10'], p.series.cases['2:11'], p.series.cases['4:11'], p.series.cases['5:10']], [true, undefined, true, undefined]);
  dansSeries(p, 'B0013', PORTES, 'voir stock');
  dansSeries(p, 'B0103', PORTES, 'Sans');
  p.calculer();
  egal([p.serie('B0013')[9], p.serie('B0103')[9]], ['voir stock', 'Sans'], 'ce que Franck a tapé reste');
  egal(listeAC(p, 3), ['B0012', 'B0013'], '« sans » sort la série de la liste ; un autre texte non');
  // un rappel écrit par une version d'avant (« ▸ commandée ») : remplacé par une case, le rappel va dans la colonne de suivi
  const q = planning();
  q.coller(2, { series: 'B0012', fam: 'Portes', four: 'FOURNISSEUR A', cmd: new Date(2026, 10, 16) });
  q.serie('B0012')[9] = '▸ commandée'; delete q.series.cases['2:10'];
  q.calculer();
  egal([q.serie('B0012')[9], q.serie('B0012')[26], q.series.cases['2:10']], [true, '▸ commandée', true]);
  // une série « sans commande » dont le type ne demande rien, mais qui a une commande à son numéro : elle a sa case, cochée
  q.coller(3, { series: 'B0104', fam: 'Portes', four: 'FOURNISSEUR A', cmd: new Date(2026, 10, 16) });
  q.calculer();
  egal(q.serie('B0104')[9], true);
});
test('cocher dans SÉRIES : la ligne est créée dans COMMANDES (date du jour, famille, série, chantier, résumé = type à commander — précision, besoin) ; la série sort de À COMMANDER ; rien n’est envoyé', () => {
  const p = planning({ fournisseurs: true });
  p.serie('B0012')[TYPE_PORTES - 1] = 'Alvéolaire'; p.serie('B0012')[PRECISION - 1] = 'BAT E RDC';
  egal(listeAC(p, 3), ['B0012', 'B0103', 'B0013'], 'avant : les trois séries, la plus pressée en haut');
  dansSeries(p, 'B0012', PORTES, true);
  const l = p.cde.lignes[1];
  egal([jour(l[C.cmd - 1])].concat(v(l, 'fam series resume chantier besoin etat signal four num')), ['2026-11-19', 'Portes', 'B0012', 'Alvéolaire — BAT E RDC', '901 LES TILLEULS', '2026-S48', 'commandée', 'case', '', '']);
  egal([p.serie('B0012')[9], p.serie('B0012')[26], listeAC(p, 3)], [true, '▸ commandée', ['B0103', 'B0013']]);
  egal([grisesAC(p, 3), toutAC(p, 3).map(l => l[2])], [[['B0012', true, false, '✓ commandée']], ['B0012', 'B0103', 'B0013']], 'la ligne reste À SA PLACE, grisée, cochée : rien ne remonte sous la souris');
  assert.ok(/B0012 : commande de portes créée, ligne 2 de COMMANDES, datée d’aujourd’hui\. Il reste à y choisir le fournisseur/.test(dits(p).join('\n')), dits(p).join('\n'));
  // le fournisseur choisi : la livraison est estimée d'après son délai habituel (4 semaines), suivie de « ? »
  egal(v(p.taper(2, 'four', 'fournisseur a'), 'four liv'), ['FOURNISSEUR A', '2026-S51 ?']);
  // cocher de nouveau (la case d'une autre vue, un double clic) : la commande existe déjà, rien n'est créé
  const r = p.ctx.cdgCase_(p.ss, 'B0012', 'Portes', true, AUJ);
  egal([r.fait, /existe déjà \(COMMANDES, ligne 2\)/.test(r.message), remplies(p)], ['', true, 1]);
  // le vitrage de la même façon, sur la ligne suivante
  dansSeries(p, 'B0103', VITRAGE, true);
  egal(v(p.cde.lignes[2], 'fam series etat signal'), ['Vitrage', 'B0103', 'commandée', 'case']);
  egal([p.serie('B0103')[10], p.serie('B0103')[9], listeAC(p, 10), grisesAC(p, 10)], [true, false, [], [['B0103', true, false, '✓ commandée']]]);
  // au moment calme suivant (« Vérifier l'atelier », la nuit) : les listes sont refaites, sans les lignes grisées
  p.calculer({ masquer: true });
  egal([toutAC(p, 3).map(l => l[2]), toutAC(p, 10), acR(p, 4, 10).getValue(), ac_(p).cases[acK(p, 4, 8)]], [['B0103', 'B0013'], [], '(aucune)', undefined]);
  assert.ok(!p.g.journal.some(x => /MailApp|GmailApp|UrlFetch/.test(String(x[0]))), 'aucun envoi');
});
test('décocher aussitôt : la ligne est VIDÉE (jamais supprimée) si rien n’y a été tapé ; sinon un avertissement, la ligne reste et la case redevient cochée', () => {
  const p = planning();
  p.coller(2, { four: 'FOURNISSEUR C', fam: 'Bois massif', resume: 'chêne 27 mm', cmd: new Date(2026, 10, 12) });
  p.calculer();
  dansSeries(p, 'B0012', PORTES, true);
  egal(v(p.cde.lignes[2], 'series etat signal'), ['B0012', 'commandée', 'case'], 'créée sous la dernière ligne remplie');
  const nb = p.cde.lignes.length;
  dansSeries(p, 'B0012', PORTES, false);
  egal(v(p.cde.lignes[2], 'cmd fam series resume chantier besoin etat alerte cles signal'), ['', '', '', '', '', '', '', '', '', '']);
  egal([p.cde.lignes.length, v(p.cde.lignes[1], 'four resume etat'), p.serie('B0012')[9], listeAC(p, 3)[0]], [nb, ['FOURNISSEUR C', 'chêne 27 mm', 'commandée'], false, 'B0012'], 'aucune ligne supprimée, l’autre commande intacte');
  assert.ok(/B0012 : la commande de portes \(COMMANDES, ligne 3\) est retirée : rien n’y avait été tapé\./.test(dits(p).join('\n')), dits(p).join('\n'));
  // recochée (même ligne), puis le n° de commande tapé : décocher ne retire plus rien
  dansSeries(p, 'B0012', PORTES, true);
  p.taper(3, 'num', '4500999');
  dansSeries(p, 'B0012', PORTES, false);
  egal([v(p.cde.lignes[2], 'series num etat'), p.serie('B0012')[9]], [['B0012', '4500999', 'commandée'], true]);
  assert.ok(/a déjà été remplie : elle n’est pas retirée, et la case reste cochée\. Pour l’annuler, coche « Annulée » sur sa ligne\./.test(dits(p).pop()), dits(p).pop());
  // un résumé retapé par Franck compte comme une frappe
  const q = planning();
  dansSeries(q, 'B0013', PORTES, true);
  q.taper(2, 'resume', '12 blocs-portes');
  dansSeries(q, 'B0013', PORTES, false);
  egal([v(q.cde.lignes[1], 'series resume'), q.serie('B0013')[9]], [['B0013', '12 blocs-portes'], true]);
  // une ligne tapée à la main (pas venue d'une case) n'est jamais vidée par un décochage
  const t = planning();
  t.coller(2, { series: 'B0012', fam: 'Portes', cmd: new Date(2026, 10, 16) });
  t.calculer();
  egal(t.serie('B0012')[9], true);
  dansSeries(t, 'B0012', PORTES, false);
  egal([v(t.cde.lignes[1], 'series etat'), t.serie('B0012')[9]], [['B0012', 'commandée'], true]);
});
test('un bon prêt existe déjà pour la série : cocher le date d’aujourd’hui, sans créer de ligne ; deux bons prêts : rien n’est fait, c’est dit', () => {
  const p = planning();
  p.coller(2, { series: 'B0012', fam: 'Portes', four: 'FOURNISSEUR A', resume: 'bon prêt' });
  p.calculer();
  egal([v(p.cde.lignes[1], 'etat'), p.serie('B0012')[9]], [['à commander'], false]);
  dansSeries(p, 'B0012', PORTES, true);
  egal([jour(p.cde.lignes[1][C.cmd - 1]), v(p.cde.lignes[1], 'etat resume signal'), remplies(p), p.serie('B0012')[9]], ['2026-11-19', ['commandée', 'bon prêt', ''], 1, true]);
  assert.ok(/le bon prêt de la ligne 2 de COMMANDES est daté d’aujourd’hui/.test(dits(p).join('\n')));
  const q = planning();
  q.coller(2, { series: 'B0013', fam: 'Portes', four: 'FOURNISSEUR A' }); q.coller(3, { series: 'B0013', fam: 'Portes', four: 'FOURNISSEUR B' });
  q.calculer();
  dansSeries(q, 'B0013', PORTES, true);
  egal([remplies(q), v(q.cde.lignes[1], 'cmd'), v(q.cde.lignes[2], 'cmd'), q.serie('B0013')[9]], [2, [''], [''], false], 'rien de daté, la case est décochée par le calcul');
  assert.ok(/plusieurs bons prêts portent cette série \(COMMANDES, lignes 2, 3\)/.test(dits(q).join('\n')), dits(q).join('\n'));
});
test('À COMMANDER : « Commandée » crée la commande, « Rien à commander » écrit « sans » dans SÉRIES, le type à commander est écrit dans SÉRIES ; toute autre frappe est remise en état ; en bleu (1.30) : la série est déjà placée', () => {
  const p = planning(), ac = p.g.onglet('PLANNING', 'À COMMANDER');
  egal([listeAC(p, 3), listeAC(p, 10)], [['B0012', 'B0103', 'B0013'], ['B0103']]);
  egal(toutAC(p, 3)[0].slice(0, 6), [false, false, 'B0012', 'LES TILLEULS — Huisseries', '', ''], 'ni « Souhaitée » ni « Prévu »');
  egal([ac.cases[acK(p, 4, 1)], ac.cases[acK(p, 4, 2)], ac.cases[acK(p, 6, 2)], ac.cases[acK(p, 4, 8)], ac.cases[acK(p, 7, 1)]], [true, true, true, true, undefined]);
  assert.ok(ac.validations.some(x => x.c === 5 && x.r === debutAC(p, 0) && x.v.invalide === true) && ac.validations.some(x => x.c === 5 && x.r === debutAC(p, 1) && x.v.invalide === true), 'le type : une liste de choix, texte libre accepté');
  // le type de portes à commander
  dansAC(p, 4, 5, 'Distribution');
  egal([p.serie('B0012')[TYPE_PORTES - 1], toutAC(p, 3)[0][4]], ['Distribution', 'Distribution']);
  dansAC(p, 4, 5, '=1+1');
  egal([p.serie('B0012')[TYPE_PORTES - 1], toutAC(p, 3)[0][4]], ['Distribution', 'Distribution'], 'un texte qui commence comme une formule n’est jamais écrit');
  // « Rien à commander » pour les portes de B0103 (elle garde son vitrage à commander)
  dansAC(p, 5, 2, true);
  egal([p.serie('B0103')[9], p.series.cases['4:10'], listeAC(p, 3), listeAC(p, 10)], ['sans', undefined, ['B0012', 'B0013'], ['B0103']], '« sans » remplace la case à cocher');
  assert.ok(/B0103 : marquée « sans » \(rien à commander en portes\)\. Pour revenir en arrière : décoche « Rien à commander » sur sa ligne \(demain : efface « sans » dans SÉRIES\)\./.test(dits(p).join('\n')), dits(p).join('\n'));
  assert.ok(/B0012 : type de portes à commander noté \(« Distribution »\)\./.test(dits(p).join('\n')) && /B0012 : ce type n’a pas pu être noté/.test(dits(p).join('\n')), 'le type : toujours un message, qui nomme la série');
  egal(grisesAC(p, 3), [['B0103', false, true, '✓ rien à commander']], 'la ligne reste à sa place, grisée, « Rien à commander » cochée');
  // revenir en arrière, sur la ligne grisée : « Rien à commander » décochée → « sans » est retiré, la case de SÉRIES revient, la série aussi
  dansAC(p, 5, 2, false);
  egal([p.serie('B0103')[9], p.series.cases['4:10'], listeAC(p, 3), grisesAC(p, 3)], [false, true, ['B0012', 'B0103', 'B0013'], []]);
  assert.ok(/B0103 : « sans » retiré : la série est de nouveau à commander \(portes\)\./.test(dits(p).pop()), dits(p).pop());
  // … ou « sans » effacé dans SÉRIES
  dansAC(p, 5, 2, true);
  dansSeries(p, 'B0103', PORTES, '');
  egal([p.serie('B0103')[9], listeAC(p, 3)], [false, ['B0012', 'B0103', 'B0013']]);
  // « Commandée »
  dansAC(p, 4, 1, true);
  egal([v(p.cde.lignes[1], 'fam series resume etat signal'), p.serie('B0012')[9], listeAC(p, 3)], [['Portes', 'B0012', 'Distribution', 'commandée', 'case'], true, ['B0103', 'B0013']]);
  dansAC(p, 4, 8, true);
  egal([v(p.cde.lignes[2], 'fam series etat'), listeAC(p, 10), grisesAC(p, 10), ac.cases[acK(p, 4, 8)]], [['Vitrage', 'B0103', 'commandée'], [], [['B0103', true, false, '✓ commandée']], true]);
  // « Commandée » décochée aussitôt sur la ligne grisée : la commande est retirée (rien n'y a été tapé), la série revient
  dansAC(p, 4, 8, false);
  egal([v(p.cde.lignes[2], 'fam series etat'), listeAC(p, 10), p.serie('B0103')[10]], [['', '', ''], ['B0103'], false]);
  // une frappe ailleurs dans la liste (la désignation) : remise en état ; un numéro inconnu : la ligne reste en place et le dit
  dansAC(p, 5, 4, 'autre chose');
  egal(toutAC(p, 3)[1].slice(2, 4), ['B0103', 'LES LILAS — Portes vitrées']);
  dansAC(p, 4, 3, 'B9999');
  egal([listeAC(p, 3), grisesAC(p, 3), remplies(p)], [['B0103', 'B0013'], [['B9999', false, false, '✓ série inconnue']], 1]);
  // en bleu (planning 1.30 ; en rouge avant) : la série est déjà placée dans une semaine
  p.placer('2026-S48', 'Paul M.', 1, 'B0013');
  const rouge = p.ctx.lire('CD_BLEU');
  egal([toutAC(p, 3)[2][2], ac.textes[acK(p, 6, 3)], ac.textes[acK(p, 5, 3)], ac.textes[acK(p, 4, 3)]], ['B0013', rouge, '#000000', p.ctx.lire('SR_GRIS')], 'bleu : déjà placée ; gris : plus à commander');
});
test('À COMMANDER : une case sur une ligne sans série ne fait rien ; plusieurs cases cochées d’un coup : chacune est prise', () => {
  const p = planning(), sh = p.ss.getSheetByName('À COMMANDER');
  // la ligne blanche entre deux listes ne porte pas de série : cocher là ne fait rien, la case est vidée
  dansAC(p, 7, 1, true);
  egal(acR(p, 7, 1).getValue(), '');
  egal(remplies(p), 0);
  // deux cases cochées d'un coup (sélection, barre d'espace) : les deux commandes sont créées, les deux lignes restent en place
  sh.getRange(4, 1, 2, 1).setValues([[true], [true]]); p.ctx.onEdit({ range: sh.getRange(4, 1, 2, 1), source: p.ss });
  egal([remplies(p), p.cde.lignes.slice(1, 3).map(l => v(l, 'series etat')), grisesAC(p, 3).map(x => x[0]), listeAC(p, 3)], [2, [['B0012', 'commandée'], ['B0103', 'commandée']], ['B0012', 'B0103'], ['B0013']]);
});
// ── après la relecture indépendante du planning 1.9 ──
test('deux cases cochées coup sur coup dans SÉRIES : le calcul de la première ne décoche JAMAIS la seconde, les deux commandes sont créées', () => {
  const p = planning(), sh = p.ss.getSheetByName('SÉRIES'), l12 = p.series.lignes.findIndex(x => x[0] === 'B0012') + 1, l13 = p.series.lignes.findIndex(x => x[0] === 'B0013') + 1;
  sh.getRange(l12, PORTES).setValue(true); sh.getRange(l13, PORTES).setValue(true);      // les deux clics sont faits avant que le programme réagisse
  p.ctx.onEdit({ range: sh.getRange(l12, PORTES), source: p.ss, value: 'TRUE' });
  egal([remplies(p), p.serie('B0012')[9], p.serie('B0013')[9]], [1, true, true], 'la seconde case reste cochée');
  p.ctx.onEdit({ range: sh.getRange(l13, PORTES), source: p.ss, value: 'TRUE' });
  egal([remplies(p), p.cde.lignes.slice(1, 3).map(l => v(l, 'series etat signal'))], [2, [['B0012', 'commandée', 'case'], ['B0013', 'commandée', 'case']]]);
  // ce que Google dit avoir été tapé passe avant ce que la case contient : même remise à FAUX entre-temps, le clic est pris
  const q = planning(), shq = q.ss.getSheetByName('SÉRIES');
  q.ctx.onEdit({ range: shq.getRange(l12, PORTES), source: q.ss, value: 'TRUE' });
  egal([remplies(q), v(q.cde.lignes[1], 'series etat'), q.serie('B0012')[9]], [1, ['B0012', 'commandée'], true]);
});
test('une case restée cochée sans commande (le programme n’a pas vu le clic) : un calcul ordinaire n’y touche pas ; « Vérifier l’atelier » la décoche et le dit', () => {
  const p = planning();
  p.serie('B0013')[9] = true;
  p.calculer(); p.placer('2026-S48', 'Paul M.', 1, 'B0012');
  egal([p.serie('B0013')[9], remplies(p), listeAC(p, 3)], [true, 0, ['B0012', 'B0103', 'B0013']], 'ni décochée, ni commandée : elle reste à commander');
  const r = p.ctx.plgVerifierAtelier_(p.ss).remarques.join('\n');
  assert.ok(/SÉRIES, B0013 : la case « Portes commandées » était cochée, sans commande dans COMMANDES : elle est décochée\. Recoche-la pour créer la commande\./.test(r), r);
  egal([p.serie('B0013')[9], remplies(p)], [false, 0]);
});
test('plusieurs cases de SÉRIES cochées d’un coup (sélection, barre d’espace) : une commande par case ; au-delà de 20, les suivantes sont décochées et c’est dit', () => {
  const p = planning(), sh = p.ss.getSheetByName('SÉRIES'), l1 = p.series.lignes.findIndex(x => x[0] === 'B0012') + 1;
  egal(p.series.lignes.slice(l1 - 1, l1 + 2).map(x => x[0]), ['B0012', 'B0013', 'B0103'], 'trois séries qui se suivent');
  sh.getRange(l1, PORTES, 3, 1).setValues([[true], [true], [true]]);
  p.ctx.onEdit({ range: sh.getRange(l1, PORTES, 3, 1), source: p.ss });
  egal([remplies(p), p.cde.lignes.slice(1, 4).map(l => v(l, 'series etat')), listeAC(p, 3)], [3, [['B0012', 'commandée'], ['B0013', 'commandée'], ['B0103', 'commandée']], []]);
  egal(dits(p).pop().split('\n').length, 3, 'un message par commande créée');
  egal(R.lire('CD_GESTES_MAX'), 20);
});
test('« sans » tapé dans une case de commande de SÉRIES : la case à cocher est retirée de dessous (le texte se voit) ; effacé : la case revient', () => {
  const p = planning(), sh = p.ss.getSheetByName('SÉRIES'), l = p.series.lignes.findIndex(x => x[0] === 'B0012') + 1;
  egal(p.series.cases[l + ':' + PORTES], true);
  sh.getRange(l, PORTES).setValue('sans'); p.ctx.onEdit({ range: sh.getRange(l, PORTES), source: p.ss, value: 'sans' });
  egal([p.serie('B0012')[9], p.series.cases[l + ':' + PORTES], listeAC(p, 3)], ['sans', undefined, ['B0103', 'B0013']]);
  sh.getRange(l, PORTES).setValue(''); p.ctx.onEdit({ range: sh.getRange(l, PORTES), source: p.ss });
  egal([p.serie('B0012')[9], p.series.cases[l + ':' + PORTES], listeAC(p, 3)], [false, true, ['B0012', 'B0103', 'B0013']]);
});
test('À COMMANDER : une case cochée que le programme n’a pas encore prise est prise à la frappe suivante ; les lignes ne changent jamais de place pendant la journée', () => {
  const p = planning(), sh = p.ss.getSheetByName('À COMMANDER');
  sh.getRange(4, 1).setValue(true); sh.getRange(5, 1).setValue(true);                      // deux clics avant que le programme réagisse
  p.ctx.onEdit({ range: sh.getRange(4, 1), source: p.ss, value: 'TRUE' });
  egal([remplies(p), p.cde.lignes.slice(1, 3).map(l => v(l, 'series')), toutAC(p, 3).map(l => l[2])], [2, [['B0012'], ['B0103']], ['B0012', 'B0103', 'B0013']], 'les deux sont prises, dans l’ordre des lignes');
  p.ctx.onEdit({ range: sh.getRange(5, 1), source: p.ss, value: 'TRUE' });
  egal(remplies(p), 2, 'la seconde frappe ne crée rien de plus');
  // une commande créée ailleurs (dans SÉRIES, par quelqu'un d'autre) : la liste ne remonte pas — la ligne 6 est toujours B0013
  const q = planning(), shq = q.ss.getSheetByName('À COMMANDER');
  dansSeries(q, 'B0012', PORTES, true);
  egal(toutAC(q, 3).map(l => l[2]), ['B0012', 'B0103', 'B0013']);
  shq.getRange(4, 1).setValue(true); q.ctx.onEdit({ range: shq.getRange(4, 1), source: q.ss, value: 'TRUE' });        // un clic sur la ligne grisée de B0012
  egal([remplies(q), v(q.cde.lignes[1], 'series')], [1, ['B0012']], 'rien n’est créé pour une autre série');
  // une série nouvelle s'ajoute EN BAS (pas à sa place triée), tant que la liste n'est pas refaite
  q.series.lignes.push(['B0014', 'LES TILLEULS', 'Huisseries', '2026-S47', 'à planifier']);
  q.calculer();
  egal(toutAC(q, 3).map(l => l[2]), ['B0012', 'B0103', 'B0013', 'B0014']);
  q.calculer({ masquer: true });
  egal(toutAC(q, 3).map(l => l[2])[0], 'B0014', 'refaite au moment calme : triée par délai');
  // une case cochée pas encore prise survit à ce moment calme : elle suit sa série
  const t = planning(), sht = t.ss.getSheetByName('À COMMANDER');
  sht.getRange(6, 1).setValue(true);
  t.calculer({ masquer: true });
  egal(toutAC(t, 3).map(l => [l[2], l[0]]), [['B0012', false], ['B0103', false], ['B0013', true]]);
});
test('une commande annulée (ou effacée) dans COMMANDES : la case de la série est décochée par cette frappe, et la série revient dans À COMMANDER', () => {
  const p = planning();
  dansSeries(p, 'B0012', PORTES, true);
  p.taper(2, 'num', '4500111');
  egal([p.serie('B0012')[9], listeAC(p, 3)], [true, ['B0103', 'B0013']]);
  p.taper(2, 'annulee', true);
  egal([v(p.cde.lignes[1], 'etat'), p.serie('B0012')[9], listeAC(p, 3)], [['annulée'], false, ['B0012', 'B0103', 'B0013']]);
});
test('une ligne de COMMANDES porte déjà la série, sans famille : cocher ne crée pas de doublon, et dit quoi faire', () => {
  const p = planning();
  // (une série de portes vitrées demande portes ET vitrage : la famille de la ligne ne peut pas être devinée)
  p.coller(2, { series: 'B0103', num: 'N1', cmd: new Date(2026, 10, 16) });
  p.calculer();
  dansSeries(p, 'B0103', PORTES, true);
  egal([remplies(p), p.serie('B0103')[9]], [1, false]);
  assert.ok(/B0103 : la ligne 2 de COMMANDES porte déjà cette série, sans famille\. Choisis-y la famille \(« Portes »\) : rien n’a été créé\./.test(dits(p).pop()), dits(p).pop());
});
test('le rangement remontre les lignes masquées avant de trier (le masquage tient à la place, pas à la commande)', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'planning', 'Commandes.gs'), 'utf8'), i = code.indexOf('function cdgRanger_('), corps = code.slice(i, code.indexOf('\nfunction ', i + 1));
  assert.ok(corps.indexOf('sh.showRows(2, n)') > -1 && corps.indexOf('sh.showRows(2, n)') < corps.indexOf('.sort({'));
});
test('l’ordre voulu de COMMANDES (1.31) : les commandes passées en haut, puis celles à commander, puis les reçues (la plus récente d’abord), puis les annulées ; (1.27) une reçue sans BL descend aussi, une reçue avec reliquat reste avec les passées', () => {
  const L = [
    rangee({ four: 'A', cmd: '02/11/2026' }),                                                              // 0 en cours
    rangee({ four: 'B', cmd: '02/11/2026', recu: true, recueLe: new Date(2026, 10, 10), bl: 'BL1' }),      // 1 reçue le 10/11
    rangee({}),                                                                                                    // 2 vide
    rangee({ four: 'C' }),                                                                                         // 3 bon prêt
    rangee({ four: 'D', cmd: '02/11/2026', recu: true, recueLe: new Date(2026, 10, 15), bl: 'BL2' }),      // 4 reçue le 15/11
    rangee({ four: 'E', annulee: true }),                                                                          // 5 annulée
    rangee({ four: 'F', cmd: '02/11/2026', recu: true, recueLe: new Date(2026, 10, 12) }),                 // 6 reçue, pas de BL
    rangee({ four: 'G', cmd: '02/11/2026', recu: true, recueLe: new Date(2026, 10, 12), bl: 'BL3', reliquat: '2 portes' }),   // 7 reliquat
    rangee({ four: 'H', cmd: '02/11/2026', recu: true, recueLe: new Date(2026, 10, 12), bl: 'BL4', reliquat: 'RAS' }),        // 8 reçue le 12/11
  ];
  const o = R.cdOrdre_(L);
  egal(o.ordre, [0, 7, 3, 4, 6, 8, 1, 5]);
  egal(o.cles, [1, 7, '', 3, 4, 8, 5, 2, 6]);
  egal(o.deplacees, 7, 'la ligne 0 est déjà à sa place');
  egal(R.cdOrdre_([L[0], L[3], L[4], L[1], L[5], L[2]]), { ordre: [0, 1, 2, 3, 4], cles: [1, 2, 3, 4, 5, ''], deplacees: 0 }, 'déjà rangé : rien à déplacer');
  egal(R.cdOrdre_([]), { ordre: [], cles: [], deplacees: 0 });
  // (1.31) les commandes passées : de la plus ancienne « Commandée le » à la plus récente ; la dernière passée juste au-dessus des « à commander »
  const M = [
    rangee({ four: 'A' }),                                                          // 0 à commander
    rangee({ four: 'B', cmd: new Date(2026, 10, 12) }),                             // 1 passée le 12/11
    rangee({ four: 'C', cmd: new Date(2026, 10, 2), arc: new Date(2026, 10, 4) }),  // 2 passée le 02/11, ARC reçu
    rangee({ four: 'D' }),                                                          // 3 à commander
    rangee({ four: 'E', cmd: new Date(2026, 10, 12) }),                             // 4 passée le 12/11 aussi : après la 1
    rangee({ four: 'F', liv: '2026-S50' }),                                         // 5 une livraison annoncée, sans date de commande : passée, en tête
    rangee({ four: 'G', cmd: new Date(2026, 9, 20), recu: true, reliquat: '1 porte' }),   // 6 reçue en partie : passée le 20/10
    rangee({ four: 'H', cmd: new Date(2026, 9, 1), annulee: true }),                // 7 annulée
  ];
  egal(R.cdOrdre_(M).ordre, [5, 6, 2, 1, 4, 0, 3, 7]);
});
test('le rangement de COMMANDES : les lignes entières sont déplacées, aucune n’est perdue ; lancé par « Vérifier l’atelier » et par le menu, jamais par une frappe', () => {
  const p = planning();
  p.coller(2, { series: 'B0012', fam: 'Portes', four: 'FOURNISSEUR A', num: 'N1', cmd: new Date(2026, 10, 2), liv: '46', recu: true, recueLe: new Date(2026, 10, 10), bl: 'BL1', remarque: 'remarque 1' });
  p.coller(3, { series: 'B0013', fam: 'Portes', four: 'FOURNISSEUR A', num: 'N2', cmd: new Date(2026, 10, 12), remarque: 'remarque 2' });
  p.coller(4, { four: 'FOURNISSEUR C', fam: 'Bois massif', num: 'N3', cmd: new Date(2026, 10, 2), recu: true, recueLe: new Date(2026, 10, 17), bl: 'BL3', reliquat: '3 plateaux' });
  p.coller(5, { four: 'FOURNISSEUR C', fam: 'Bois massif', num: 'N4', cmd: new Date(2026, 10, 2), recu: true, recueLe: new Date(2026, 10, 17), bl: 'BL4' });
  p.calculer();
  egal(p.cde.lignes.slice(1, 5).map(l => v(l, 'num etat')), [['N1', 'reçue'], ['N2', 'commandée'], ['N3', 'reçue partiellement'], ['N4', 'reçue']], 'une frappe ne range rien');
  const avant = p.cde.lignes.slice(1, 5).map(entiere).sort();
  const r = p.ctx.plgVerifierAtelier_(p.ss);
  egal(p.cde.lignes.slice(1, 5).map(l => v(l, 'num etat remarque')), [['N3', 'reçue partiellement', ''], ['N2', 'commandée', 'remarque 2'], ['N4', 'reçue', ''], ['N1', 'reçue', 'remarque 1']],
    '(1.31) les passées en haut, la plus ancienne d’abord (N3 du 02/11, N2 du 12/11) ; puis les reçues, la plus récente d’abord');
  egal(p.cde.lignes.slice(1, 5).map(entiere).sort(), avant, 'les mêmes lignes, case pour case');
  egal(p.cde.lignes.slice(1, 5).map(l => l[26]), [1, 2, 3, 4], 'la colonne « Ordre »');
  assert.ok(/, 3 ligne\(s\) rangée\(s\) \(les commandes passées en haut, puis celles à commander, les reçues, les annulées\)\./.test(r.message), r.message);
  // le rappel de SÉRIES suit toujours la bonne commande
  egal([p.serie('B0012')[26], p.serie('B0013')[26]], ['▸ reçue', '▸ ARC manquant']);
  // relancé : plus rien à déplacer
  egal(p.ctx.cdgRanger_(p.ss), { rangees: 0, pourquoi: '' });
  // le reliquat arrive : « ras » → au rangement suivant (le menu), la commande descend avec les reçues
  p.taper(2, 'reliquat', 'ras');
  egal(p.cde.lignes.slice(1, 5).map(l => v(l, 'num')[0]), ['N3', 'N2', 'N4', 'N1'], 'la frappe ne déplace rien');
  p.ctx.menuRangerCommandes();
  egal(p.cde.lignes.slice(1, 5).map(l => v(l, 'num')[0]), ['N2', 'N3', 'N4', 'N1'], 'N3 descend avec les reçues ; N3 et N4 reçues le même jour : leur ordre est gardé');
  assert.ok(/2 ligne\(s\) déplacée\(s\) : en haut les commandes passées pas encore reçues \(la plus ancienne d’abord\), puis celles à commander/.test(p.g.ui.alertes[p.g.ui.alertes.length - 1].texte), p.g.ui.alertes[p.g.ui.alertes.length - 1].texte);
  p.ctx.menuRangerCommandes();
  assert.ok(/Tout est déjà rangé/.test(p.g.ui.alertes[p.g.ui.alertes.length - 1].texte), p.g.ui.alertes[p.g.ui.alertes.length - 1].texte);
  // sans la colonne « Ordre » (un Sheet d'avant le planning 1.9) : rien n'est déplacé, c'est dit
  p.cde.lignes[0][26] = '';
  p.coller(6, { four: 'FOURNISSEUR C', fam: 'Divers', num: 'N5', cmd: new Date(2026, 10, 18) });
  egal(p.ctx.cdgRanger_(p.ss), { rangees: 0, pourquoi: 'la colonne « Ordre » n’est pas posée (lance « Vérifier l’atelier »)' });
  egal(p.cde.lignes.slice(1, 6).map(l => v(l, 'num')[0]), ['N2', 'N3', 'N4', 'N1', 'N5']);
});
test('planning 1.11 — un onglet COMMANDES déjà installé : « Vérifier l’atelier » cache trois colonnes, élargit « Reçu » et remplace les deux règles « toute alerte » par les règles de retard ; une seule fois (une colonne remontrée à la main le reste)', () => {
  const p = planning(), sh = p.ss.getSheetByName('COMMANDES');
  // l'état d'avant la 1.11 : les deux règles « toute alerte », rien de caché
  const avant = p.cde.regles.filter(x => !/en retard/.test(x.formule));
  const vieille = () => p.ctx.SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$M2<>""').setFontColor('#CC0000').setRanges([sh.getRange(2, 1, 10, 21)]).build();
  sh.setConditionalFormatRules(avant.concat([vieille(), vieille()]));
  p.cde.cachees.length = 0; delete p.cde.largeurs[14];
  const t = p.ctx.plgVerifierAtelier_(p.ss).remarques.join('\n');
  assert.ok(/✅ Onglet COMMANDES : vue allégée/.test(t), t);
  egal(p.cde.regles.map(x => x.formule).filter(f => /M2/.test(f)), ['=($M2="en retard")+($M2="délai habituel dépassé")', '=($M2="en retard")+($M2="délai habituel dépassé")']);
  egal([p.cde.cachees.slice().sort((a, b) => a - b), p.cde.largeurs[14], p.cde.lignes[0].slice(0, 23)], [[7, 13, 18], 90, p.ctx.lire('CD_TITRES')], 'aucune colonne supprimée ni déplacée');
  // relancé : rien n'est refait (Franck a remontré une colonne : elle reste visible)
  p.cde.cachees.length = 0;
  const t2 = p.ctx.plgVerifierAtelier_(p.ss).remarques.join('\n');
  assert.ok(!/vue allégée/.test(t2), t2);
  egal([p.cde.cachees, p.cde.regles.filter(x => /M2/.test(x.formule)).length], [[], 2]);
});
test('planning 1.25 — « Besoin » cachée par la 1.24 : « Vérifier l’atelier » la remontre une seule fois, étroite, sans bouger une colonne ; recachée ou élargie par Franck, elle le reste', () => {
  const p = planning(), neuf = () => { p.cde.cachees = [7, 11, 13, 18]; p.cde.notes = {}; p.cde.largeurs[11] = 90; };
  egal([p.cde.largeurs[11], /Sans série : tape la semaine/.test(p.cde.notes['1:11'])], [80, true], 'une installation neuve : visible, étroite, avec sa note');
  neuf();
  const titres = p.cde.lignes[0].slice();
  const t = p.ctx.plgVerifierAtelier_(p.ss).remarques.join('\n');
  assert.ok(/✅ Onglet COMMANDES : la colonne « Besoin » est de nouveau visible/.test(t), t);
  egal([p.cde.cachees, p.cde.largeurs[11], p.cde.lignes[0].slice(0, 23)], [[7, 13, 18], 80, titres.slice(0, 23)]);
  egal([titres[10], titres[11]], ['Besoin', 'État'], 'juste avant « État »');
  // recachée et élargie à la main : plus touchée
  p.cde.cachees = [7, 11, 13, 18]; p.cde.largeurs[11] = 140;
  const t2 = p.ctx.plgVerifierAtelier_(p.ss).remarques.join('\n');
  assert.ok(!/« Besoin »/.test(t2), t2);
  egal([p.cde.cachees, p.cde.largeurs[11]], [[7, 11, 13, 18], 140]);
  // déjà remontrée à la main avant la 1.25 : sa largeur reste, une note de Franck aussi
  neuf(); p.cde.cachees = [7, 13, 18]; p.cde.largeurs[11] = 120; p.cde.notes['1:11'] = 'à voir avec Paul M.';
  p.ctx.plgVerifierAtelier_(p.ss);
  egal([p.cde.cachees, p.cde.largeurs[11], p.cde.notes['1:11'].split('\n')[0]], [[7, 13, 18], 120, 'à voir avec Paul M.']);
});
test('planning 1.25 — une ligne libre avec un ancien numéro : gardé tel quel, pas signalé, sans lien avec SÉRIES ; le besoin tapé (« 3 ») donne l’alerte « à envoyer »', () => {
  const p = planning();
  p.taper(2, 'series', '24/113'); p.taper(2, 'four', 'FOURNISSEUR C'); p.taper(2, 'fam', 'Portes'); p.taper(2, 'chantier', '903'); p.taper(2, 'resume', 'une porte seule');
  let l = p.taper(2, 'besoin', '3');
  egal(v(l, 'series cles chantier besoin etat alerte'), ['24/113', '', '903 LES LILAS', '2027-S03', 'à commander', '']);
  l = p.taper(2, 'besoin', '49');
  egal([v(l, 'besoin etat alerte'), p.cde.formats['2:12']], [['2026-S49', 'à commander', 'à envoyer'], '@" — ⚠ à envoyer"']);
  const r = p.calculer();
  assert.ok(!r.remarques.some(x => /COMMANDES, ligne 2/.test(x)), j(r.remarques));
  egal(p.serie('B0012')[26] || '', '', 'aucune série n’est touchée');
  // avec une série : le besoin est celui de la série, une autre semaine tapée est remplacée
  p.taper(3, 'series', 'b12');
  egal(v(p.taper(3, 'besoin', '10'), 'besoin'), ['2026-S48']);
});
test('un Sheet du planning 1.8 : « Vérifier l’atelier » pose la colonne « Ordre », les listes des types, convertit À COMMANDER et supprime CDE À RECEVOIR ; relancé, il ne refait rien', () => {
  const p = planning(), ac = p.g.onglet('PLANNING', 'À COMMANDER'), re = p.g.onglet('PLANNING', 'RÉGLAGES ATELIER'), acSh = p.ss.getSheetByName('À COMMANDER');
  // l'état d'avant : pas de colonne « Ordre », pas de listes de types, À COMMANDER par formules, l'onglet CDE À RECEVOIR
  p.cde.lignes[0][26] = '';
  re.lignes[4][20] = ''; re.lignes[4][21] = ''; [5, 6, 7].forEach(i => { re.lignes[i][20] = ''; });
  acSh.getRange(2, 1, acSh.getMaxRows() - 1, 24).clear(); ac.validations.length = 0;
  acSh.getRange(3, 15, 1, 8).setValues([p.ctx.lire('CD_AVANT').entetes]); acSh.getRange(4, 15).setFormula(p.ctx.cdFormules_().bons);
  acSh.getRange(2, 1).setValue('PORTES À COMMANDER (les plus pressées en haut ; en rouge : la série est déjà placée)');
  acSh.getRange(3, 1, 1, 6).setValues([['N°', 'Chantier', 'Type', 'Souhaitée', 'Prévu', 'Remarque']]);
  acSh.getRange(4, 1).setFormula('=IFNA(SORT(FILTER(1;1);4;TRUE);"(aucune)")');
  acSh.getRange(2, 8).setValue('VITRAGES À COMMANDER');
  acSh.getRange(4, 8).setFormula('=IFNA(SORT(FILTER(1;1);4;TRUE);"(aucune)")');
  const rec = p.ss.insertSheet('CDE À RECEVOIR', p.ss.getSheets().length);
  rec.getRange(2, 1).setValue('COMMANDES À RECEVOIR (la plus proche en haut)'); rec.getRange(4, 1).setFormula('=IFNA(1;"(aucune)")');
  const r = p.ctx.plgVerifierAtelier_(p.ss), t = r.remarques.join('\n');
  assert.ok(/✅ Onglet COMMANDES : colonne technique « Ordre » ajoutée/.test(t) && /✅ RÉGLAGES ATELIER : deux listes de choix, colonnes U et V/.test(t)
    && /✅ Onglet À COMMANDER : les trois listes sont maintenant l’une sous l’autre/.test(t) && /✅ Onglet CDE À RECEVOIR supprimé/.test(t), t);
  egal([p.cde.lignes[0][26], re.lignes[4].slice(20, 22), re.lignes[5][20], p.g.noms('PLANNING').indexOf('CDE À RECEVOIR')], ['Ordre (ne pas modifier)', p.ctx.lire('CD_TYPES_TITRES'), 'Alvéolaire', -1]);
  egal([acSh.getRange(4, 1).getFormula(), acSh.getRange(4, 8).getFormula(), plusDe(p)[0], ac.lignes[2].slice(0, 6), listeAC(p, 3), listeAC(p, 10)],
    ['', '', '➕', ['Commandée', 'Rien à commander', 'N°', 'Chantier — désignation', 'Type de portes ✎', 'Remarque'], ['B0012', 'B0103', 'B0013'], ['B0103']]);
  const r2 = p.ctx.plgVerifierAtelier_(p.ss);
  assert.ok(!/✅/.test(r2.remarques.join('\n')), r2.remarques.join('\n'));
  // un onglet CDE À RECEVOIR que quelqu'un a transformé (plus de formule) n'est pas supprimé : c'est dit
  const autre = p.ss.insertSheet('CDE À RECEVOIR', p.ss.getSheets().length);
  autre.getRange(2, 1).setValue('Mes notes de réception');
  assert.ok(/Onglet CDE À RECEVOIR : il ne ressemble plus à la liste du programme .* il n’est pas supprimé/.test(p.ctx.cdgNeuf_(p.ss).join('\n')));
  assert.ok(p.g.noms('PLANNING').indexOf('CDE À RECEVOIR') > -1);
  // un onglet À COMMANDER qui n'est pas celui du programme n'est pas vidé
  const q = planning(), qSh = q.ss.getSheetByName('À COMMANDER');
  qSh.getRange(2, 1, 30, 13).clear(); qSh.getRange(2, 1).setValue('Ma liste à moi'); qSh.getRange(3, 1).setValue('Mon titre'); qSh.getRange(4, 1).setValue('ma ligne');
  assert.ok(/Onglet À COMMANDER : il ne ressemble pas à la liste du programme ; il est laissé tel quel/.test(q.ctx.cdgNeuf_(q.ss).join('\n')));
  q.calculer();
  egal(q.g.onglet('PLANNING', 'À COMMANDER').lignes[3][0], 'ma ligne');
});
test('SÉRIES sans ses colonnes de suivi (planning 1.9 pas encore vérifié) : le calcul n’écrit rien dans SÉRIES, et dit de lancer « Vérifier l’atelier »', () => {
  const p = planning();
  p.coller(2, { series: 'B0012', fam: 'Portes', four: 'FOURNISSEUR A', cmd: new Date(2026, 10, 16) });
  [26, 27, 28, 29].forEach(k => { p.series.lignes[0][k] = ''; });
  p.serie('B0012')[9] = 'texte d’avant';
  const n = p.series.ecritures, r = p.calculer();
  assert.ok(/les colonnes du planning 1\.9 \(suivi des commandes\) ne sont pas posées\. Lance « Vérifier l’atelier »/.test(r.remarques.join('\n')), r.remarques.join('\n'));
  egal([p.series.ecritures, p.serie('B0012')[9], v(p.cde.lignes[1], 'etat')], [n, 'texte d’avant', ['commandée']], 'COMMANDES est calculé quand même');
});
test('les deux programmes à coller portent le planning 1.9 (cases à cocher, rangement) ; rien n’y envoie quoi que ce soit à un fournisseur', () => {
  ['1-Programme-du-planning.gs', '2-Programme-de-publication.gs'].forEach(f => {
    const code = fs.readFileSync(path.join(__dirname, '..', 'A-COLLER-PLANNING', f), 'utf8');
    ['function cdgCase_(', 'function cdgRanger_(', 'function cdgNeuf_(', 'function cdOrdre_(', 'function srgRanger_(', 'function srOrdre_(', 'function cdgSuites_(', 'function srgSuitesGeste_(', 'Planning Loué 1.35'].forEach(m => assert.ok(code.indexOf(m) > -1, f + ' : ' + m));
  });
  const un = fs.readFileSync(path.join(__dirname, '..', 'A-COLLER-PLANNING', '1-Programme-du-planning.gs'), 'utf8');
  assert.ok(un.indexOf('function menuRangerCommandes(') > -1 && !/MailApp|GmailApp/.test(un.split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n')), 'le programme du planning n’envoie aucun mail');
});

test('(1.20) FOURNISSEURS : « devis signé » est accepté, quels que soient l’accent (composé ou non), les majuscules et l’espace insécable ; un vrai inconnu est dit', () => {
  const l = (nom, mode) => [nom, '', '', '', '', mode, '', false, ''];
  const dire = modes => R.frIndex_(modes.map((m, i) => l('FOURNISSEUR ' + i, m)), []).problemes.filter(x => /mode de commande/.test(x));
  egal(dire(['devis signé', 'devis signé', 'Devis signé', 'DEVIS SIGNÉ', 'devis signe', 'bon joint', 'texte du mail', 'site', '']), []);
  egal(dire(['pigeon']).length, 1);
});

// ═══════════════════════════════════════════════════════════════════════════════════════
// PLANNING 1.26 — « BONS PRÊTS, PAS PARTIS » écrite par le programme : la ligne « ➕ », la case « Commandée », le retour arrière
// ═══════════════════════════════════════════════════════════════════════════════════════
console.log('Planning 1.26 — à commander, saisie libre');
const acF = p => p.g.onglet('PLANNING', 'À COMMANDER');
// Les cases de la ligne « ➕ » : O besoin, P fournisseur, Q famille, R chantier, S série, T résumé, W remarque
const PLUS = { besoin: 15, four: 16, fam: 17, chantier: 18, series: 19, resume: 20, remarque: 23 };
const frapper = (p, l, c, x) => { const ou = acR(p, l, c); ou.setValue(x); return p.ctx.cdgSurEditionACommander_(p.ss, ou, AUJ, typeof x === 'boolean' ? String(x).toUpperCase() : x); };
const remplir = (p, o) => Object.keys(o).forEach(k => egal(frapper(p, 4, PLUS[k], o[k]), 'brouillon'));
const saisir = (p, o) => { remplir(p, o); return frapper(p, 4, 14, 'ok'); };
const copie = p => j(p.cde.lignes.map(l => (l || []).slice(0, 23).map(x => jour(x))));
const VIDE_PLUS = ['➕', '', '', '', '', '', '', '', '◂ ok sur ➕', '', ''];

test('(1.26) la liste est posée : « (aucune) », puis la ligne « ➕ » avec ses trois listes de choix', () => {
  const p = planning({ fournisseurs: true }), ac = acF(p);
  egal([plusDe(p), bonsDe(p)], [VIDE_PLUS, [['', '(aucune)', '', '', '', '', '', '', '', '', '']]]);
  egal(ac.validations.filter(x => x.r === ligPlus(p)).map(x => [x.c, x.nr, x.v.invalide]).sort(), [[3, 1, true], [4, 1, true], [7, 1, true]], 'fournisseur, famille, chantier : listes de choix, texte libre accepté');
  egal([listeAC(p, 3), listeAC(p, 10)], [['B0012', 'B0103', 'B0013'], ['B0103']]);
});
test('(1.26) « ok » : la ligne est créée dans COMMANDES sans « Commandée le », sur la première ligne libre ; « ➕ » se vide ; la commande apparaît dans la liste ; plusieurs saisies de suite', () => {
  const p = planning({ fournisseurs: true });
  p.coller(2, { four: 'FOURNISSEUR A', fam: 'Portes', cmd: new Date(2026, 10, 16), resume: 'déjà là', num: '77' });
  p.calculer();
  const avant = entiere(p.cde.lignes[1]);
  egal(saisir(p, { besoin: '50', four: 'fournisseur b', fam: 'Vitrage', chantier: '903', series: '24/113', resume: 'un vitrage 44.2', remarque: 'urgent' }), 'créée');
  egal(v(p.cde.lignes[2], 'cmd four fam chantier series resume besoin etat remarque cles'), ['', 'FOURNISSEUR B', 'Vitrage', '903 LES LILAS', '24/113', 'un vitrage 44.2', '2026-S50', 'à commander', 'urgent', '']);
  egal(plusDe(p), VIDE_PLUS);
  // (planning 1.30) famille Vitrage : la saisie est rangée dans VITRAGES À COMMANDER, plus dans AUTRES
  egal([bonsDe(p), libresAC(p, 1)], [[['', '(aucune)', '', '', '', '', '', '', '', '', '']], [[false, false, '24/113', '903 LES LILAS — un vitrage 44.2', '', 'besoin S50 — urgent', '', '', '', '', '3']]]);
  egal(saisir(p, { fam: 'portes', chantier: 'Mme Essai', resume: 'une porte 83' }), 'créée');
  egal(saisir(p, { fam: 'Quincaillerie', resume: 'paumelles' }), 'créée');
  egal([v(p.cde.lignes[3], 'fam chantier resume etat'), v(p.cde.lignes[4], 'fam chantier resume etat')], [['Portes', 'Mme Essai', 'une porte 83', 'à commander'], ['Quincaillerie', '', 'paumelles', 'à commander']]);
  egal([bonsDe(p).map(l => [l[6], l[10]]), libresAC(p, 0).map(l => [l[2], l[3], l[10]]), libresAC(p, 1).length], [[['paumelles', '5']], [['', 'Mme Essai — une porte 83', '4']], 1], '(1.30) chacune dans la liste de sa famille');
  egal(entiere(p.cde.lignes[1]), avant, 'la commande qui était là n’a pas bougé');
  const t = dits(p).join('\n');
  assert.ok(/Créée dans COMMANDES, ligne 3 : Vitrage, un vitrage 44\.2\./.test(t) && /ligne 5 : Quincaillerie, paumelles\.\nSans chantier/.test(t) && !/ligne 4[^\n]*\nSans chantier/.test(t), t);
  // la formule : « =1+1 » ou « -3 portes » ne devient jamais une formule
  saisir(p, { fam: 'Divers', resume: '-3 portes' });
  assert.ok(/^'?-3 portes$/.test(p.cde.lignes[5][5]), p.cde.lignes[5][5]);
});
test('(1.26) Famille ou Résumé manquant : rien n’est créé, le message dit lequel, la saisie reste ; ligne vide : rien ; « Besoin » illisible : créée, et c’est dit', () => {
  const p = planning(), n = () => p.cde.lignes.slice(1).filter(l => l && l[5]).length;
  egal(frapper(p, 4, 14, 'OK'), 'refus');
  egal(saisir(p, { chantier: '901 LES TILLEULS', resume: 'une porte' }), 'refus');
  egal([n(), plusDe(p)], [0, ['➕', '', '', '', '901 LES TILLEULS', '', 'une porte', '', '◂ ok sur ➕', '', '']]);
  frapper(p, 4, PLUS.resume, '');
  egal(frapper(p, 4, 14, 'ok'), 'refus');
  const t = dits(p).join('\n');
  assert.ok(/est vide : rien n’a été créé/.test(t) && /il manque la Famille\. /.test(t) && /il manque la Famille et le Résumé\. /.test(t), t);
  egal(saisir(p, { fam: 'Divers', resume: 'une porte', besoin: 'bientôt' }), 'créée');
  egal([n(), v(p.cde.lignes[1], 'besoin alerte')], [1, ['bientôt', 'semaine à vérifier']]);
  assert.ok(/« Besoin » \(« bientôt »\) n’est pas une semaine lisible/.test(dits(p).join('\n')));
});
test('(1.26) une ligne « ➕ » à moitié remplie, sans « ok », n’est jamais effacée : ni par un calcul, ni par « Vérifier l’atelier », ni par la nuit ; elle ne coûte aucun calcul', () => {
  const p = planning({ fournisseurs: true });
  remplir(p, { fam: 'Divers', chantier: '901 LES TILLEULS', remarque: 'à voir' });
  const attendu = ['➕', '', '', 'Divers', '901 LES TILLEULS', '', '', '', '◂ ok sur ➕', 'à voir', ''];
  p.taper(2, 'fam', 'Divers'); p.calculer(); egal(plusDe(p), attendu);
  p.ctx.plgVerifierAtelier_(p.ss); egal(plusDe(p), attendu);
  p.calculer({ masquer: true }); egal(plusDe(p), attendu);
  p.ctx.cdgInstaller_(p.ss, AUJ); egal(plusDe(p), attendu);
  // le signe effacé ou remplacé revient ; la saisie reste
  frapper(p, 4, 14, 'zz'); egal(plusDe(p), attendu);
  acR(p, 4, 14).setValue(''); p.calculer(); egal(plusDe(p), attendu);
  acR(p, 4, 14).setValue('⏳'); p.calculer(); egal(plusDe(p)[0], '⏳', 'un « ok » est peut-être en route'); p.calculer({ masquer: true }); egal(plusDe(p), attendu);
});
test('(1.26) « ok » : « ⏳ » tout de suite ; ce qui est retapé pendant ce temps pour la saisie suivante reste ; deux « ok » de suite ne créent qu’une ligne ; verrou occupé : rien n’est créé', () => {
  const p = planning(), sh = p.ss.getSheetByName('À COMMANDER');
  remplir(p, { fam: 'Divers', resume: 'première', chantier: 'Mme Essai' });
  let vu = '';
  p.g.pendantVerrou = () => { vu = plusDe(p)[0]; };
  egal(frapper(p, 4, 14, 'ok'), 'créée');
  egal([vu, plusDe(p)], ['⏳', VIDE_PLUS]);
  acR(p, 4, 14).setValue('ok');
  egal(p.ctx.cdgSurEditionACommander_(p.ss, acR(p, 4, 14), AUJ, 'ok'), 'refus');
  egal(bonsDe(p).length, 1);
  // retapé juste après la création : les cases changées restent, les autres se vident
  remplir(p, { fam: 'Panneaux', resume: 'deuxième', chantier: 'Mme Essai' });
  const creer = p.ctx.cdgCreerLibre_;
  // (relecture) retapée PENDANT l'attente du verrou : ni l'ancienne ni la nouvelle saisie n'est créée, c'est dit
  p.g.pendantVerrou = () => { acR(p, 4, PLUS.resume).setValue('trop tôt'); };
  egal([frapper(p, 4, 14, 'ok'), plusDe(p)[6], bonsDe(p).length], ['refus', 'trop tôt', 1]);
  assert.ok(/a changé juste après ton « ok » : rien n’a été créé/.test(dits(p).join('\n')));
  frapper(p, 4, PLUS.resume, 'deuxième');
  p.ctx.cdgCreerLibre_ = (a, b, c) => { const r = creer(a, b, c); acR(p, 4, PLUS.resume).setValue('troisième'); return r; };
  egal(frapper(p, 4, 14, 'ok'), 'créée');
  p.ctx.cdgCreerLibre_ = creer;
  egal([plusDe(p).slice(0, 7), bonsDe(p).map(l => l[6])], [['➕', '', '', '', '', '', 'troisième'], ['première', 'deuxième']]);
  frapper(p, 4, PLUS.fam, 'Divers');
  p.g.verrouScriptOccupe = true;
  egal(frapper(p, 4, 14, 'ok'), 'occupé');
  p.g.verrouScriptOccupe = false;
  egal([plusDe(p).slice(0, 7), p.cde.lignes.filter(l => l && l[5] === 'troisième').length], [['➕', '', '', 'Divers', '', '', 'troisième'], 0]);
  assert.ok(/ton « ok » n’est pas pris, rien n’a été créé/.test(dits(p).join('\n')));
});
test('(1.26) une panne après la création : la commande n’est pas perdue, le message dit de ne pas retaper « ok »', () => {
  const p = planning();
  remplir(p, { fam: 'Divers', resume: 'une porte' });
  const creer = p.ctx.cdgCreerLibre_, brut = p.ctx.cdgBrut_;
  p.ctx.cdgCreerLibre_ = (a, b, c) => { const r = creer(a, b, c); p.ctx.cdgBrut_ = () => { throw new Error('panne'); }; return r; };
  const r = frapper(p, 4, 14, 'ok');
  p.ctx.cdgCreerLibre_ = creer; p.ctx.cdgBrut_ = brut;
  egal([r, p.cde.lignes[1][5], plusDe(p)[0]], ['erreur', 'une porte', '➕']);
  assert.ok(/ligne 2 : Divers, une porte\.[\s\S]*vide-la à la main, ne retape pas ok/.test(dits(p).join('\n')), dits(p).join('\n'));
});
test('(1.26) « Commandée » cochée : « Commandée le » = aujourd’hui dans COMMANDES, et rien d’autre ; la ligne est grisée à sa place jusqu’à la nuit ; décochée : la date est retirée', () => {
  const p = planning({ fournisseurs: true }), ac = acF(p);
  ['une', 'deux', 'trois'].forEach(x => saisir(p, { fam: 'Divers', resume: x, four: 'FOURNISSEUR A', remarque: x === 'deux' ? '✓ vu avec lui' : '' }));
  const avant = p.cde.lignes.map(entiere);
  egal(frapper(p, 6, 14, true), 'datée');
  egal(v(p.cde.lignes[2], 'cmd etat resume liv').map(jour), [AUJ, 'commandée', 'deux', '2026-S51 ?']);
  egal([entiere(p.cde.lignes[1]), entiere(p.cde.lignes[3])], [avant[1], avant[3]]);
  egal(bonsDe(p).map(l => [l[0], l[6], l[9], l[10]]), [[false, 'une', '', '2'], [true, 'deux', '✓ commandée — ✓ vu avec lui', '✓ 3'], [false, 'trois', '', '4']]);
  egal([ac.textes[acK(p, 6, 20)], ac.textes[acK(p, 5, 20)], ac.textes[acK(p, 7, 20)]], [p.ctx.lire('SR_GRIS'), '#000000', '#000000']);
  p.calculer(); p.calculer();
  egal(bonsDe(p)[1].slice(6), ['deux', '', '', '✓ commandée — ✓ vu avec lui', '✓ 3'], 'un calcul de plus n’ajoute rien');
  // décochée le jour même : la date et la livraison estimée partent, la ligne redevient comme avant
  egal(frapper(p, 6, 14, false), 'date retirée');
  egal([entiere(p.cde.lignes[2]), bonsDe(p)[1]], [avant[2], [false, '', 'FOURNISSEUR A', 'Divers', '', '', 'deux', '', '', '✓ vu avec lui', '3']]);
  // recochée, puis la nuit : la ligne quitte la liste
  frapper(p, 6, 14, true); p.calculer({ masquer: true });
  egal(bonsDe(p).map(l => [l[6], l[10]]), [['une', '2'], ['trois', '4']]);
  egal([ac.cases[acK(p, 7, 14)], ac.cases[acK(p, 6, 14)]], [undefined, true]);
});
test('(1.26) décochée après avoir complété la commande (n°, fournisseur, ou livraison changée), ou le lendemain : la date reste, et c’est dit', () => {
  [['num', 'CF-12'], ['four', 'FOURNISSEUR C'], ['liv', '2027-S03'], ['remarque', 'appelé']].forEach(x => {
    const p = planning({ fournisseurs: true });
    saisir(p, { fam: 'Divers', resume: 'une', four: 'FOURNISSEUR A' });
    frapper(p, 5, 14, true);
    p.taper(2, x[0], x[1]);
    egal([frapper(p, 5, 14, false), jour(p.cde.lignes[1][0]), bonsDe(p)[0][0]], ['rien', AUJ, true], x[0]);
    assert.ok(/La date n’est pas retirée/.test(dits(p).join('\n')));
  });
  const q = planning();
  saisir(q, { fam: 'Divers', resume: 'une' }); frapper(q, 5, 14, true);
  q.cde.lignes[1][0] = new Date(2026, 10, 18);
  egal([frapper(q, 5, 14, false), jour(q.cde.lignes[1][0])], ['rien', '2026-11-18']);
});
test('(1.26) la bonne ligne, ou rien : COMMANDES triée entre-temps → la commande est retrouvée ; changée entre-temps → rien n’est daté ; deux commandes identiques → une seule est datée', () => {
  const p = planning(), sh = p.ss.getSheetByName('À COMMANDER');
  ['une', 'deux', 'trois'].forEach(x => saisir(p, { fam: 'Divers', resume: x }));
  // l'ordre de COMMANDES change sans que la liste le sache (un tri fait à la main)
  const l = p.cde.lignes, t = l[1]; l[1] = l[3]; l[3] = t;
  egal(frapper(p, 5, 14, true), 'datée');
  egal([1, 2, 3].map(i => [l[i][5], jour(l[i][0] || '')]), [['trois', ''], ['deux', ''], ['une', AUJ]]);
  egal(bonsDe(p).map(x => [x[0], x[6], x[10]]), [[true, 'une', '✓ 4'], [false, 'deux', '3'], [false, 'trois', '2']], 'les lignes de la liste restent à leur place');
  // changée entre-temps
  l[2][5] = 'deux, en chêne';
  egal(frapper(p, 6, 14, true), 'calcul');
  egal([l[2][0] || '', bonsDe(p)[1].slice(0, 7)], ['', [false, '', '', 'Divers', '', '', 'deux, en chêne']]);
  assert.ok(/COMMANDES a changé depuis l’affichage de cette ligne\. Rien n’a été daté/.test(dits(p).join('\n')));
  // deux commandes identiques
  const q = planning();
  [1, 2].forEach(() => saisir(q, { fam: 'Divers', resume: 'pareille' }));
  egal(frapper(q, 6, 14, true), 'datée');
  egal([q.cde.lignes[1][0] || '', jour(q.cde.lignes[2][0]), bonsDe(q).map(x => x[0])], ['', AUJ, [false, true]]);
});
test('(1.26) une case cochée pas encore prise n’est pas perdue par un calcul ; un clic effacé par un calcul est dit ; une ligne de COMMANDES supprimée ou annulée grise la sienne', () => {
  const p = planning(), sh = p.ss.getSheetByName('À COMMANDER');
  ['une', 'deux', 'trois'].forEach(x => saisir(p, { fam: 'Divers', resume: x }));
  acR(p, 6, 14).setValue(true); p.calculer();
  egal(bonsDe(p).map(x => x[0]), [false, true, false]);
  egal(frapper(p, 5, 14, true), 'datée');
  egal([1, 2, 3].map(i => jour(p.cde.lignes[i][0] || '')), [AUJ, AUJ, ''], 'les deux cases sont prises');
  acR(p, 7, 14).setValue(false);
  p.ctx.cdgSurEditionACommander_(p.ss, acR(p, 7, 14), AUJ, 'TRUE');
  assert.ok(/La liste était en cours de mise à jour : recoche la case/.test(dits(p).join('\n')));
  // un texte tapé dans la liste par erreur est retiré ; COMMANDES n'a pas changé
  const avant = copie(p);
  frapper(p, 7, 20, 'texte par erreur');
  egal([bonsDe(p).filter(x => x[6] === 'trois').length, bonsDe(p).filter(x => x[6] === 'texte par erreur').length, copie(p)], [1, 0, avant]);
  p.taper(4, 'annulee', true);
  egal(bonsDe(p)[2].slice(0, 1).concat(bonsDe(p)[2].slice(9)), [false, '✓ annulée', '✓ 4']);
  const q = planning();
  ['une', 'deux'].forEach(x => saisir(q, { fam: 'Divers', resume: x }));
  q.cde.lignes.splice(1, 1); q.calculer();
  egal(bonsDe(q).map(x => [x[6], x[9], x[10]]), [['une', '✓ plus à commander', '✓ 2'], ['deux', '', '2']]);
});
test('(1.26, puis 1.30) une saisie libre qui porte une série : PAS DE DOUBLON, la série tient lieu de ligne ; « Commandée » sur la série date la saisie libre, sans créer de ligne ; décochée, la date est retirée et la case de SÉRIES aussi', () => {
  const p = planning();
  saisir(p, { fam: 'Portes', resume: 'blocs-portes', series: 'b12' });
  egal([v(p.cde.lignes[1], 'series chantier besoin'), listeAC(p, 3), libresAC(p, 0), bonsDe(p).map(l => l[1])], [['B0012', '901 LES TILLEULS', '2026-S48'], ['B0012', 'B0103', 'B0013'], [], ['(aucune)']]);
  egal(frapper(p, 4, 1, true), 'datée');
  egal([jour(p.cde.lignes[1][0]), remplies(p), listeAC(p, 3), grisesAC(p, 3).map(x => x[0]), p.serie('B0012')[PORTES - 1]], [AUJ, 1, ['B0103', 'B0013'], ['B0012'], true]);
  egal(frapper(p, 4, 1, false), 'date retirée');
  egal([p.cde.lignes[1][0] || '', v(p.cde.lignes[1], 'fam series resume etat'), remplies(p), listeAC(p, 3), libresAC(p, 0), p.serie('B0012')[PORTES - 1]], ['', ['Portes', 'B0012', 'blocs-portes', 'à commander'], 1, ['B0012', 'B0103', 'B0013'], [], false]);
  // complétée après la date (un n° de commande) : la date reste, et c'est dit
  frapper(p, 4, 1, true); p.cde.lignes[1][C.num - 1] = 'N77';
  egal([frapper(p, 4, 1, false), jour(p.cde.lignes[1][0])], ['rien', AUJ]);
  assert.ok(/B0012 : la commande de portes \(COMMANDES, ligne 2\) a déjà été remplie/.test(dits(p).join('\n')), dits(p).join('\n'));
});
test('(1.26, relecture) deux commandes identiques : jamais l’une à la place de l’autre, ni en décochant, ni quand une case est restée cochée', () => {
  const p = planning({ fournisseurs: true }), sh = p.ss.getSheetByName('À COMMANDER'), dates = () => [1, 2].map(i => jour(p.cde.lignes[i][0] || ''));
  [1, 2].forEach(() => saisir(p, { fam: 'Divers', resume: 'pareille' }));
  frapper(p, 5, 14, true); frapper(p, 6, 14, true);
  p.taper(2, 'num', 'CF-1');
  egal([frapper(p, 5, 14, false), dates()], ['rien', [AUJ, AUJ]]);
  const q = planning();
  [1, 2].forEach(() => saisir(q, { fam: 'Divers', resume: 'pareille' }));
  q.cde.lignes[1][0] = new Date(2026, 10, 19);      // datée, mais la liste n'a pas pu être redessinée : sa case est restée cochée
  acR(q, 5, 14).setValue(true);
  frapper(q, 4, 14, 'zz'); frapper(q, 6, 20, 'x');
  egal([1, 2].map(i => jour(q.cde.lignes[i][0] || '')), [AUJ, '']);
});
test('(1.26, relecture) « ok » coupé par Google après la création : le suivant prévient au lieu de créer un doublon ; un texte tapé dans la liste : on dit où l’écrire', () => {
  const p = planning(), sh = p.ss.getSheetByName('À COMMANDER');
  saisir(p, { fam: 'Divers', resume: 'une' });
  remplir(p, { fam: 'Divers', resume: 'une' });
  acR(p, 4, 14).setValue('ok');
  egal(p.ctx.cdgSurEditionACommander_(p.ss, acR(p, 4, 14), AUJ, 'ok', '⏳'), 'refus');
  assert.ok(/semble déjà créée \(COMMANDES, ligne 2\)/.test(dits(p).join('\n')));
  egal([bonsDe(p).length, frapper(p, 4, 14, 'ok'), bonsDe(p).length], [1, 'créée', 2], 'retapé : créée (deux commandes pareilles, c’est permis)');
  frapper(p, 5, PLUS.four, 'FOURNISSEUR A');
  assert.ok(/complète la commande dans l’onglet COMMANDES, ligne 2\./.test(dits(p).join('\n')));
  egal(bonsDe(p)[0][2], '');
  // « ok » dont la case a été remise à « ➕ » par un calcul juste avant : la valeur donnée par Google compte
  remplir(p, { fam: 'Divers', resume: 'trois' });
  egal([p.ctx.cdgSurEditionACommander_(p.ss, acR(p, 4, 14), AUJ, 'ok', '➕'), bonsDe(p).length], ['créée', 3]);
});
test('(1.26) les frappes passent par onEdit avec la valeur tapée ; le menu a sa ligne', () => {
  const p = planning(), sh = p.ss.getSheetByName('À COMMANDER');
  dansAC(p, 4, PLUS.fam, 'Divers'); dansAC(p, 4, PLUS.resume, 'une'); dansAC(p, 4, 14, 'ok');
  egal([bonsDe(p).length, plusDe(p)], [1, VIDE_PLUS]);
  acR(p, 5, 14).setValue(true); p.ctx.onEdit({ range: acR(p, 5, 14), source: p.ss, value: 'TRUE' });
  egal(jour(p.cde.lignes[1][0]), AUJ);
  p.ctx.onOpen();
  assert.ok(j(p.g.ui.menus || p.g.journal).indexOf('menuDispositionAvant') > -1);
});

test('(1.27) « Reçu » sans N° BL : la ligne descend au rangement, jamais pendant la frappe ; la case « N° BL » a sa règle orange, posée une seule fois ; ni alerte ni message', () => {
  const p = planning(), regle = () => p.cde.regles.filter(r => /P2/.test(r.formule));
  p.coller(2, { four: 'FOURNISSEUR A', fam: 'Portes', num: 'N1', cmd: new Date(2026, 10, 2) });
  p.coller(3, { four: 'FOURNISSEUR A', fam: 'Portes', num: 'N2', cmd: new Date(2026, 10, 17) });
  p.calculer(); p.g.journal.length = 0;
  p.taper(2, 'recu', true);
  egal([v(p.cde.lignes[1], 'num etat alerte bl'), v(p.cde.lignes[2], 'num')], [['N1', 'reçue', '', ''], ['N2']], 'la frappe ne déplace rien');
  assert.ok(!/BL/.test(dits(p).join('\n')), dits(p).join('\n'));
  p.ctx.plgVerifierAtelier_(p.ss);
  egal([1, 2].map(i => v(p.cde.lignes[i], 'num etat')), [['N2', 'commandée'], ['N1', 'reçue']]);
  p.ctx.plgVerifierAtelier_(p.ss);
  egal(regle().map(r => r.formule), ['=($L2="reçue")*($P2="")']);
  // un Sheet en 1.26 : la règle manque, « Vérifier l'atelier » la pose et le dit
  p.cde.regles.splice(p.cde.regles.indexOf(regle()[0]), 1);
  assert.ok(/✅ Onglet COMMANDES : sur une commande reçue, la case « N° BL » est en orange pâle/.test(p.ctx.plgVerifierAtelier_(p.ss).remarques.join('\n')));
  egal(regle().length, 1);
});

// ═══════════════════════════════════════════════════════════════════════════════════════
// PLANNING 1.28 — À COMMANDER : les trois listes l'une sous l'autre, la ligne « ➕ » à la fin
// ═══════════════════════════════════════════════════════════════════════════════════════
console.log('Planning 1.28 — À COMMANDER en une seule colonne');
const feuilleAC = p => p.ss.getSheetByName('À COMMANDER');
const ajouterSerie = (p, n, type) => p.series.lignes.push([n, 'LES TILLEULS', type || 'Huisseries', '2026-S47', 'à planifier']);
// La première colonne de la page, en clair : titres, numéros, résumés, « ➕ »
const pageAC = p => ac_(p).lignes.slice(1, ligPlus(p)).map(l => { const x = k => (l || [])[k]; return DEBUTS.concat(['Commandée', '➕']).filter(d => String(x(0) || '').indexOf(d) === 0)[0] || (x(10) ? (typeof x(1) === 'boolean' ? x(2) || x(3) : x(4)) : x(2) || x(1) || ''); });
const PAGE = ['PORTES À COMMANDER', 'Commandée', 'B0012', 'B0103', 'B0013', '', 'VITRAGES À COMMANDER', 'Commandée', 'B0103', '', 'AUTRES À COMMANDER', 'Commandée', '(aucune)', '➕'];
// L'onglet tel que la 1.26 et la 1.27 le laissent : les trois listes côte à côte, « ➕ » en ligne 4 (N à X), les bons prêts dessous
function enPlanning126(p, brouillon, bons) {
  egal(p.ctx.cdgDispositionAvant_(p.ss).fait, true);
  const sh = feuilleAC(p);
  sh.getRange(4, 15).setValue('');
  sh.getRange(3, 14, 1, 11).setValues([['Commandée', 'Besoin', 'Fournisseur', 'Famille', 'Chantier', 'Série(s)', 'Résumé', 'Bon', 'Alerte', 'Remarque', 'Ligne']]);
  sh.getRange(4, 14, 1, 11).setValues([brouillon || ['➕', '', '', '', '', '', '', '◂ ok sur ➕', '', '', '']]);
  (bons || []).forEach((l, i) => { sh.getRange(5 + i, 14).insertCheckboxes(); sh.getRange(5 + i, 14, 1, 11).setValues([l]); });
  return sh;
}
// Coupe une fonction au n-ième appel d'un geste sur l'onglet (geste vide : au n-ième getRange). Rend vrai si elle a été coupée.
function couperAC(p, geste, n, fn) {
  const sh = feuilleAC(p), getRange = sh.getRange; let i = 0, coupe = false;
  const tic = () => { if (++i === n) { coupe = true; throw new Error('Service Spreadsheets'); } };
  sh.getRange = (...a) => { if (!geste) { tic(); return getRange(...a); } const r = getRange(...a), f = r[geste]; r[geste] = (...b) => { tic(); return f(...b); }; return r; };
  try { fn(); } catch (err) { if (!coupe) throw err; } finally { sh.getRange = getRange; }
  return coupe;
}

test('(1.28) les trois listes de haut en bas, de A à K ; une liste s’allonge : celles du dessous descendent, la saisie en cours avec ; elle se raccourcit la nuit : tout remonte ; les largeurs ne bougent pas', () => {
  const p = planning({ fournisseurs: true }), ac = ac_(p), larg = () => j(ac.largeurs);
  egal(pageAC(p), PAGE);
  assert.ok(ac.lignes.every(l => (l || []).length <= 11 || l.slice(11).every(x => x === '' || x === undefined)), 'rien à droite de K');
  feuilleAC(p).setColumnWidth(4, 222); const avant = larg();
  saisir(p, { fam: 'Divers', resume: 'une' });
  remplir(p, { fam: 'Divers', chantier: 'Mme Essai', remarque: 'à moitié' });
  const brouillon = plusDe(p), l0 = ligPlus(p);
  ajouterSerie(p, 'B0014'); ajouterSerie(p, 'B0015'); ajouterSerie(p, 'B0016', 'Portes vitrées');
  p.calculer();
  egal([pageAC(p), ligPlus(p) - l0, plusDe(p)], [['PORTES À COMMANDER', 'Commandée', 'B0012', 'B0103', 'B0013', 'B0014', 'B0015', 'B0016', '', 'VITRAGES À COMMANDER', 'Commandée', 'B0103', 'B0016', '', 'AUTRES À COMMANDER', 'Commandée', 'une', '➕'], 4, brouillon]);
  // l'allure suit : le vert et les listes de choix de « ➕ » sur sa ligne seulement, les cases à cocher sur les séries et les bons
  const l = ligPlus(p), vert = p.ctx.lire('CD_PLUS_FOND');
  egal(Object.keys(ac.fonds).filter(k => ac.fonds[k] === vert).map(k => Number(k.split(':')[0])).filter((x, i, t) => t.indexOf(x) === i), [l]);
  egal(Object.keys(ac.notes).filter(k => k.split(':')[1] === '1').map(k => Number(k.split(':')[0])).sort((a, b) => a - b), [debutAC(p, 2) - 1, l]);
  egal(ac.validations.filter(x => x.c !== 5).map(x => [x.r, x.nr, x.c]).sort((a, b) => a[2] - b[2]), [[l, 1, 3], [l, 1, 4], [l, 1, 7]]);
  egal(Object.keys(ac.cases).map(k => k.split(':').map(Number)).filter(x => x[1] === 1).map(x => x[0]).sort((a, b) => a - b), [4, 5, 6, 7, 8, 9, 13, 14, 18], 'six portes, deux vitrages, un bon prêt');
  // la nuit, deux séries commandées quittent la liste : tout remonte
  dansSeries(p, 'B0014', PORTES, true); dansSeries(p, 'B0015', PORTES, true);
  egal(ligPlus(p), l, 'dans la journée, une ligne partie reste, grisée');
  p.calculer({ masquer: true });
  egal([ligPlus(p), plusDe(p), larg()], [l - 2, brouillon, avant]);
  frapper(p, 4, PLUS.resume, 'deux');
  egal([frapper(p, 4, 14, 'ok'), bonsDe(p).map(x => x[6])], ['créée', ['une', 'deux']]);
});
test('(1.28) les trois listes vides : leurs titres restent, avec « (aucune) » ; un calcul qui ne change rien n’écrit rien', () => {
  const p = planning({ series: [] }), ac = ac_(p);
  egal(pageAC(p), ['PORTES À COMMANDER', 'Commandée', '(aucune)', '', 'VITRAGES À COMMANDER', 'Commandée', '(aucune)', '', 'AUTRES À COMMANDER', 'Commandée', '(aucune)', '➕']);
  egal(Object.keys(ac.cases), []);
  p.calculer(); const n = ac.ecritures; p.calculer(); p.calculer();
  egal(ac.ecritures, n);
  ajouterSerie(p, 'B0014'); p.calculer();
  egal([pageAC(p)[2], ac.cases['4:1'], pageAC(p).length], ['B0014', true, 12], '« (aucune) » laisse sa place');
});
test('(1.28) la ligne « ➕ » descend PENDANT la frappe : ce qui est tapé reste sur elle, « ok » crée la bonne commande, jamais une autre', () => {
  const p = planning(), sh = feuilleAC(p);
  saisir(p, { fam: 'Divers', resume: 'une' });
  // Google annonce la frappe sur l'ancienne ligne ; entre-temps la page a gagné deux lignes, et la case tapée est descendue
  remplir(p, { fam: 'Divers' });
  const l = ligPlus(p);
  acR(p, 4, PLUS.resume).setValue('vis');
  ajouterSerie(p, 'B0014'); ajouterSerie(p, 'B0015'); p.calculer();
  const n = ac_(p).ecritures;
  egal([p.ctx.cdgSurEditionACommander_(p.ss, sh.getRange(l, 5), AUJ, 'vis'), ac_(p).ecritures - n, plusDe(p).slice(0, 7)], ['brouillon', 0, ['➕', '', '', 'Divers', '', '', 'vis']]);
  const l2 = ligPlus(p);
  acR(p, 4, 14).setValue('ok');
  ajouterSerie(p, 'B0016'); p.calculer();
  egal([p.ctx.cdgSurEditionACommander_(p.ss, sh.getRange(l2, 1), AUJ, 'ok'), bonsDe(p).map(x => x[6]), plusDe(p)], ['créée', ['une', 'vis'], VIDE_PLUS]);
  // la page descend pendant l'attente du verrou de « ok »
  remplir(p, { fam: 'Divers', resume: 'colle' });
  p.g.pendantVerrou = () => { ajouterSerie(p, 'B0017'); p.g.contexte.cdgDessiner_(p.ss, sh, p.ctx.cdgEtat_(p.ss, AUJ), false, true); };
  const l3 = ligPlus(p);
  egal([frapper(p, 4, 14, 'ok'), bonsDe(p).map(x => x[6]), plusDe(p)], ['créée', ['une', 'vis', 'colle'], VIDE_PLUS]);
  assert.ok(ligPlus(p) > l3 + 1, 'la page est bien descendue');
});
test('(1.28) un clic sur une case pendant que la page descend : la commande que la ligne MONTRAIT est datée, ou rien', () => {
  const p = planning(), sh = feuilleAC(p);
  ['une', 'deux', 'trois'].forEach(x => saisir(p, { fam: 'Divers', resume: x }));
  // 1. la page descend pendant l'attente du verrou : le geste a été lu avant, c'est « deux » qui est datée
  const descendre = n => { ajouterSerie(p, n); p.g.contexte.cdgDessiner_(p.ss, sh, p.ctx.cdgEtat_(p.ss, AUJ), false, true); };
  p.g.pendantVerrou = () => descendre('B0014');
  egal([frapper(p, 6, 14, true), [1, 2, 3].map(i => jour(p.cde.lignes[i][0] || ''))], ['datée', ['', AUJ, '']]);
  // 2. décochée, la page descend encore : la date de « deux » est retirée, pas celle d'une autre
  p.g.pendantVerrou = () => descendre('B0015');
  egal([frapper(p, 6, 14, false), [1, 2, 3].map(i => jour(p.cde.lignes[i][0] || ''))], ['date retirée', ['', '', '']]);
  // 3. descendue avant même la lecture : la case cochée est descendue avec sa commande ; l'ancienne adresse ne montre plus ce qui a été tapé
  const x = acR(p, 7, 14), l = x.getRow(); x.setValue(true);
  descendre('B0016'); descendre('B0017');
  p.ctx.cdgSurEditionACommander_(p.ss, sh.getRange(l, 1), AUJ, 'TRUE');
  egal([1, 2, 3].map(i => jour(p.cde.lignes[i][0] || '')), ['', '', AUJ]);
  // 4. la même chose avec une série des vitrages, quand la liste des portes s'allonge
  const y = acR(p, 4, 8), ly = y.getRow(); y.setValue(true); descendre('B0018');
  p.ctx.cdgSurEditionACommander_(p.ss, sh.getRange(ly, 1), AUJ, 'TRUE');
  egal([p.serie('B0103')[VITRAGE - 1], p.serie('B0103')[PORTES - 1]], [true, false]);
});
test('(1.28) la page change entre la lecture et l’écriture : rien n’est écrit au mauvais endroit, le dessin recommence', () => {
  const p = planning(), sh = feuilleAC(p), lire = p.ctx.cdgLirePage_; let n = 0;
  saisir(p, { fam: 'Divers', resume: 'une' }); remplir(p, { resume: 'à moitié' });
  ajouterSerie(p, 'B0014');
  // juste avant la relecture, l'utilisateur coche une case et continue sa saisie
  p.g.contexte.cdgLirePage_ = s => { if (++n === 2) { acR(p, 5, 14).setValue(true); acR(p, 4, PLUS.fam).setValue('Divers'); } return lire(s); };
  p.calculer(); p.g.contexte.cdgLirePage_ = lire;
  egal([pageAC(p).slice(2, 6), bonsDe(p).map(x => [x[0], x[6]]), plusDe(p).slice(0, 7)], [['B0012', 'B0103', 'B0013', 'B0014'], [[true, 'une']], ['➕', '', '', 'Divers', '', '', 'à moitié']]);
});
test('(1.28) le passage des 10 minutes (un autre programme) : il dessine aussi la page, mais ne déplace rien tant que la ligne « ➕ » est occupée', () => {
  const p = planning(), doc = p.g.contexte.LockService.getDocumentLock;
  remplir(p, { fam: 'Divers', resume: 'vis' });
  p.g.contexte.LockService.getDocumentLock = () => null;
  // (relecture) une saisie en cours, ou un « ok » en route : il ne déplace rien
  ajouterSerie(p, 'B0014'); p.calculer(); egal(pageAC(p), PAGE);
  acR(p, 4, 14).setValue('⏳'); ajouterSerie(p, 'B0015'); p.calculer(); egal(pageAC(p).slice(0, 13), PAGE.slice(0, 13));
  p.calculer({ masquer: true });
  egal([pageAC(p).indexOf('B0015') > -1, plusDe(p).slice(0, 7)], [true, ['➕', '', '', 'Divers', '', '', 'vis']], 'la nuit, un « ⏳ » oublié ne bloque rien');
  frapper(p, 4, PLUS.fam, ''); frapper(p, 4, PLUS.resume, '');
  p.g.contexte.LockService.getDocumentLock = () => null;
  ajouterSerie(p, 'B0016'); p.calculer(); assert.ok(pageAC(p).indexOf('B0016') > -1);
  p.g.contexte.LockService.getDocumentLock = doc;
});
test('(1.28) sous la ligne « ➕ » et à droite de K : ce qui y est écrit n’est jamais touché, et suit', () => {
  const p = planning(), sh = feuilleAC(p), l = ligPlus(p);
  sh.getRange(l + 2, 4).setValue('ma note'); sh.getRange(5, 13).setValue('note à droite');
  egal(p.ctx.cdgSurEditionACommander_(p.ss, sh.getRange(l + 2, 4), AUJ, 'ma note'), 'sous les listes');
  ajouterSerie(p, 'B0014'); p.calculer(); p.ctx.plgVerifierAtelier_(p.ss);
  egal([sh.getRange(l + 3, 4).getValue(), plusDe(p)], ['ma note', VIDE_PLUS]);
  // la liste se raccourcit sous une note : la ligne est vidée, pas retirée ; la note reste, la page reste bonne au calcul suivant
  const q = planning(), qs = feuilleAC(q);
  qs.getRange(6, 13).setValue('note à droite');
  dansSeries(q, 'B0012', PORTES, true); q.calculer({ masquer: true });
  const page = pageAC(q), note = () => ac_(q).lignes.filter(x => (x || [])[12] === 'note à droite').length;
  egal([page.slice(0, 8), note()], [['PORTES À COMMANDER', 'Commandée', 'B0103', 'B0013', '', '', 'VITRAGES À COMMANDER', 'Commandée'], 1]);
  q.calculer(); q.calculer({ masquer: true }); egal([pageAC(q), note()], [page, 1]);
});
test('(1.28, relecture) la ligne « ➕ » vidée ou supprimée avec des notes dessous : les notes restent, avec leurs formules, et aucune ne devient une saisie', () => {
  ['vidée', 'supprimée'].forEach(geste => [false, true].forEach(avecBon => {
    const p = planning(), sh = feuilleAC(p);
    if (avecBon) saisir(p, { fam: 'Divers', resume: 'une' });
    const l = ligPlus(p);
    sh.getRange(l + 2, 1).setValue('Notes perso'); sh.getRange(l + 3, 2).setValue('rappeler'); sh.getRange(l + 4, 3).setFormula('=1+1'); sh.getRange(l + 3, 2).setBackground('#123456');
    if (geste === 'vidée') sh.getRange(l, 1, 1, 11).clearContent(); else sh.deleteRows(l, 1);
    p.calculer(); p.calculer({ masquer: true });
    const ac = ac_(p), i = ac.lignes.findIndex(x => (x || [])[0] === 'Notes perso') + 1, q = ligPlus(p);
    egal([plusDe(p), pageAC(p), i > q, sh.getRange(i + 1, 2).getValue(), ac.fonds[(i + 1) + ':2'], sh.getRange(i + 2, 3).getFormula()],
      [VIDE_PLUS, PAGE.slice(0, 12).concat([avecBon ? 'une' : '(aucune)', '➕']), true, 'rappeler', '#123456', '=1+1'], geste);
  }));
  // une page à refaire plus longue : ce qui est dessous descend, sans être réécrit
  const p = planning(), sh = feuilleAC(p); sh.getRange(ligPlus(p) + 1, 2).setValue('note collée');
  sh.deleteRows(debutAC(p, 1) - 3, 1); ['B0014', 'B0015'].forEach(n => ajouterSerie(p, n)); p.calculer();
  egal([pageAC(p).length, sh.getRange(ligPlus(p) + 1, 2).getValue(), plusDe(p)], [16, 'note collée', VIDE_PLUS]);
});
test('(1.28, relecture) taper ailleurs que sur « ➕ » : un message dit où écrire', () => {
  const p = planning(), sh = feuilleAC(p), taper = (l, c, x) => { sh.getRange(l, c).setValue(x); p.ctx.cdgSurEditionACommander_(p.ss, sh.getRange(l, c), AUJ, x); return /Écris sur la ligne « ➕ »/.test(dits(p).pop() || ''); };
  egal([taper(debutAC(p, 2), 5, 'une porte'), pageAC(p)], [true, PAGE]);
  p.g.journal.length = 0; egal(taper(ligPlus(p) + 1, 1, 'ok'), true);
});
test('(1.28) un titre, un en-tête ou une ligne effacés, supprimés, insérés au mauvais endroit : la page se refait, avec la saisie en cours et les cases cochées', () => {
  const gestes = {
    'titre PORTES effacé': (p, sh) => sh.getRange(2, 1).setValue(''),
    'titre VITRAGES effacé': (p, sh) => sh.getRange(debutAC(p, 1) - 2, 1).setValue(''),
    'titre AUTRES effacé': (p, sh) => sh.getRange(debutAC(p, 2) - 2, 1).setValue(''),
    'titre PORTES supprimé': (p, sh) => sh.deleteRows(2, 1),
    'titre et en-têtes VITRAGES supprimés': (p, sh) => sh.deleteRows(debutAC(p, 1) - 2, 2),
    'titre et en-têtes AUTRES supprimés': (p, sh) => sh.deleteRows(debutAC(p, 2) - 2, 2),
    'en-têtes PORTES effacés': (p, sh) => sh.getRange(3, 1, 1, 11).setValues([new Array(11).fill('')]),
    'en-têtes AUTRES effacés': (p, sh) => sh.getRange(debutAC(p, 2) - 1, 1, 1, 11).setValues([new Array(11).fill('')]),
    'ligne blanche supprimée': (p, sh) => sh.deleteRows(debutAC(p, 1) - 3, 1),
    'ligne insérée en haut': (p, sh) => sh.insertRowsBefore(2, 1),
    'ligne insérée dans les portes': (p, sh) => sh.insertRowsBefore(5, 2),
    'ligne insérée entre titre et en-têtes': (p, sh) => sh.insertRowsBefore(3, 1),
    'ligne insérée avant « ➕ »': (p, sh) => sh.insertRowsBefore(ligPlus(p), 1),
    'signe « ➕ » effacé': (p, sh) => sh.getRange(ligPlus(p), 1).setValue(''),
    'aide « ◂ ok » effacée': (p, sh) => sh.getRange(ligPlus(p), 9).setValue(''),
    'signe et aide effacés': (p, sh) => { const l = ligPlus(p); sh.getRange(l, 1).setValue(''); sh.getRange(l, 9).setValue(''); },
  };
  Object.keys(gestes).forEach(nom => [false, true].forEach(calme => {
    const p = planning(), sh = feuilleAC(p);
    ['une', 'deux'].forEach(x => saisir(p, { fam: 'Divers', resume: x }));
    remplir(p, { fam: 'Divers', resume: 'à moitié' });
    acR(p, 6, 14).setValue(true); acR(p, 5, 1).setValue(true);      // deux cases cochées, pas encore prises
    gestes[nom](p, sh);
    p.calculer(calme ? { masquer: true } : undefined);
    const serie = toutAC(p, 3).filter(l => l[2] === 'B0103')[0];
    egal([pageAC(p), plusDe(p).slice(0, 7), bonsDe(p).map(x => x[0]), serie[0], ac_(p).cases[acK(p, 4, 8)], sh.getRange(1, 1).getFormula() !== ''],
      [PAGE.slice(0, 12).concat(['une', 'deux', '➕']), ['➕', '', '', 'Divers', '', '', 'à moitié'], [false, true], true, true, true], nom + (calme ? ' (nuit)' : ''));
    const n = ac_(p).ecritures; p.calculer(); egal(ac_(p).ecritures, n, nom + ' : réparé une fois pour toutes');
  }));
  // la ligne « ➕ » supprimée : elle revient, vide ; une ligne d'une liste supprimée : la série et le bon prêt reviennent
  const p = planning(), sh = feuilleAC(p);
  saisir(p, { fam: 'Divers', resume: 'une' });
  sh.deleteRows(ligPlus(p), 1); p.calculer(); egal([plusDe(p), bonsDe(p).length], [VIDE_PLUS, 1]);
  sh.deleteRows(debutAC(p, 2), 1); sh.deleteRows(4, 1); p.calculer();
  egal([toutAC(p, 3).map(l => l[2]).sort(), bonsDe(p).map(x => x[6]), plusDe(p)], [['B0012', 'B0013', 'B0103'], ['une'], VIDE_PLUS]);
});
test('(1.28) « Vérifier l’atelier » met les trois listes l’une sous l’autre depuis la 1.26 : la saisie en cours et les cases cochées suivent ; ni les largeurs ni COMMANDES ne bougent ; avant, rien n’est pris ni abîmé', () => {
  const p = planning({ fournisseurs: true }), ac = ac_(p);
  saisir(p, { fam: 'Divers', resume: 'une', besoin: '50', four: 'FOURNISSEUR A', remarque: 'urgent' }); saisir(p, { fam: 'Divers', resume: 'deux' });
  const ligne = bonsDe(p), sh = enPlanning126(p, ['➕', '51', 'FOURNISSEUR B', 'Divers', 'Mme Essai', 'B0012', 'à moitié', '◂ ok sur ➕', '', 'voir', ''], ligne);
  sh.setColumnWidth(20, 333); sh.setColumnWidth(3, 77);
  const largeurs = j(ac.largeurs), cde = copie(p), avant = j(ac.lignes);
  // avant « Vérifier l'atelier » : les calculs laissent l'onglet tranquille, un geste dit quoi faire
  ajouterSerie(p, 'B0014'); p.calculer(); p.calculer({ masquer: true }); egal(j(ac.lignes), avant);
  sh.getRange(5, 14).setValue(true);
  egal(p.ctx.cdgSurEditionACommander_(p.ss, sh.getRange(5, 14), AUJ, 'TRUE'), 'ancienne disposition');
  assert.ok(/lance le menu Planning Loué → Vérifier l’atelier/.test(dits(p).pop()));
  sh.getRange(5, 2).setValue(true);                                    // B0103 : « Rien à commander », cochée aussi
  const t = p.ctx.plgVerifierAtelier_(p.ss).remarques.join('\n');
  assert.ok(/✅ Onglet À COMMANDER : les trois listes sont maintenant l’une sous l’autre/.test(t), t);
  egal([pageAC(p).length, pageAC(p).slice(-4), plusDe(p)], [16, ['Commandée', 'une', 'deux', '➕'], ['➕', '51', 'FOURNISSEUR B', 'Divers', 'Mme Essai', 'B0012', 'à moitié', '', '◂ ok sur ➕', 'voir', '']]);
  egal([bonsDe(p), toutAC(p, 3).filter(l => l[1] === true).map(l => l[2])], [[[true].concat(ligne[0].slice(1)), ligne[1]], ['B0103']]);
  egal([j(ac.largeurs), copie(p), ac.figees, ac.regles.length, sh.getRange(4, 15).getFormula()], [largeurs, cde, 1, 0, '']);
  assert.ok(ac.lignes.every(l => (l || []).slice(11).every(x => x === '' || x === undefined || x === null)), 'les anciennes colonnes L à X sont vides');
  assert.ok(!Object.keys(ac.cases).some(k => Number(k.split(':')[1]) > 2) && !Object.keys(ac.notes).some(k => Number(k.split(':')[1]) > 11) && !ac.validations.some(x => x.c > 7));
  assert.ok(!/✅/.test(p.ctx.plgVerifierAtelier_(p.ss).remarques.join('\n')), 'relancé : rien à refaire');
  frapper(p, 4, PLUS.remarque, 'prise');                              // une frappe ailleurs ne prend rien ; un clic prend les cases
  egal(frapper(p, 6, 14, true), 'datée'); egal([1, 2].map(i => jour(p.cde.lignes[i][0] || '')), [AUJ, AUJ]);
});
test('(1.28, relecture) depuis la 1.26, une ligne insérée au-dessus de « ➕ » : la saisie suit quand même', () => {
  const p = planning(), sh = enPlanning126(p, ['➕', '', '', 'Divers', '', '', 'à moitié', '◂ ok sur ➕', '', '', '']);
  sh.insertRowsBefore(4, 1); sh.getRange(4, 1, 1, 24).clearDataValidations(); sh.getRange(4, 1, 1, 24).clearContent();
  p.ctx.plgVerifierAtelier_(p.ss);
  egal([pageAC(p), plusDe(p).slice(0, 7)], [PAGE, ['➕', '', '', 'Divers', '', '', 'à moitié']]);
});
test('(1.28) depuis la 1.25 (la formule) aussi ; des cases remplies à la main dans les colonnes libres, ou une formule bloquée : rien n’est changé, et c’est dit', () => {
  const p = planning({ fournisseurs: true }), ac = ac_(p), sh = feuilleAC(p);
  saisir(p, { fam: 'Divers', resume: 'une', besoin: '50' });
  egal(p.ctx.cdgDispositionAvant_(p.ss).fait, true);
  [[9, 23, 'W9'], [12, 7, 'G12'], [5, 14, 'N5']].forEach(x => {
    sh.getRange(x[0], x[1]).setValue('ma note'); const avant = j(ac.lignes), t = p.ctx.plgVerifierAtelier_(p.ss).remarques.join('\n');
    assert.ok(t.indexOf('ces cases sont déjà remplies : ' + x[2] + '. Déplace ce que tu y as écrit') > -1, t);
    egal(j(ac.lignes), avant); sh.getRange(x[0], x[1]).setValue('');
  });
  ac.affiches['4:15'] = '#REF!';
  assert.ok(/du texte tapé à la main bloque la liste/.test(p.ctx.cdgNeuf_(p.ss).join('\n')));
  delete ac.affiches['4:15'];
  assert.ok(/✅ Onglet À COMMANDER/.test(p.ctx.plgVerifierAtelier_(p.ss).remarques.join('\n')));
  egal([pageAC(p), plusDe(p), bonsDe(p)[0].slice(0, 2).concat(bonsDe(p)[0][10])], [PAGE.slice(0, 12).concat(['une', '➕']), VIDE_PLUS, [false, '2026-S50', '2']]);
});
test('(1.28) le menu « Remettre À COMMANDER comme avant » : les listes côte à côte et la formule de la 1.25 ; bloqué par une saisie, une case cochée ou une note ; les largeurs et COMMANDES ne bougent pas', () => {
  const p = planning({ fournisseurs: true }), ac = ac_(p), sh = feuilleAC(p), retour = () => p.ctx.cdgDispositionAvant_(p.ss);
  saisir(p, { fam: 'Divers', resume: 'une', besoin: '50' });
  sh.setColumnWidth(5, 333);
  const largeurs = j(ac.largeurs), cde = copie(p), bloque = motif => { const avant = j(ac.lignes), r = retour(); egal([r.fait, motif.test(r.message), j(ac.lignes) === avant], [false, true, true], r.message); };
  remplir(p, { fam: 'Divers' }); bloque(/contient une saisie/); frapper(p, 4, PLUS.fam, '');
  acR(p, 5, 14).setValue(true); bloque(/vient d’être cochée et n’est pas encore prise \(une\)/); acR(p, 5, 14).setValue(false);
  sh.getRange(5, 13).setValue('à droite'); bloque(/Ces cases, à droite des listes, sont remplies : M5\. Déplace/); sh.getRange(5, 13).setValue('');
  const note = sh.getRange(ligPlus(p) + 3, 2); note.setValue('ma note'); bloque(/du texte sous la ligne « ➕ »/); note.setValue('');
  acR(p, 6, 1).setValue(true);                                        // une case de série cochée, pas encore prise : elle suit
  p.g.ui.reponses = []; p.ctx.menuDispositionAvant();
  egal([ac.lignes[1][0].indexOf('PORTES À COMMANDER'), ac.lignes[1][7].indexOf('VITRAGES À COMMANDER'), ac.lignes[1][14]], [0, 0, 'BONS PRÊTS, PAS PARTIS (toutes familles ; les plus pressés en haut)']);
  egal([ac.lignes[2].slice(0, 6), ac.lignes[2].slice(7, 13), ac.lignes[2].slice(13, 24)], [['Commandée', 'Rien à commander', 'N°', 'Chantier — désignation', 'Type de portes ✎', 'Remarque'],
    ['Commandée', 'Rien à commander', 'N°', 'Chantier — désignation', 'Type de vitrage ✎', 'Remarque'], ['', 'Besoin', 'Fournisseur', 'Famille', 'Chantier', 'Série(s)', 'Résumé', 'Bon', 'Alerte', '', '']]);
  egal([ac.lignes.slice(3, 6).map(l => [l[0], l[1], l[2], l[9] || '']), sh.getRange(4, 15).getFormula(), ac.figees, ac.regles.map(x => x.formule)],
    [[[false, false, 'B0012', 'B0103'], [false, false, 'B0103', ''], [true, false, 'B0013', '']], p.ctx.cdFormules_().bons, 3, ['=$V4<>""']]);
  egal([Object.keys(ac.cases).sort(), ac.validations.map(x => [x.r, x.nr, x.c]), Object.keys(ac.notes)], [['4:1', '4:2', '4:8', '4:9', '5:1', '5:2', '6:1', '6:2'], [[4, 3, 5], [4, 1, 12]], []]);
  assert.ok(ac.lignes.slice(6).every(l => (l || []).every(x => x === '' || x === undefined || x === null)), 'plus rien sous les listes');
  egal([j(ac.largeurs), copie(p), retour().fait, /déjà côte à côte/.test(retour().message)], [largeurs, cde, false, true]);
});
test('(1.28) la conversion et le retour arrière, coupés par Google à n’importe quel moment, se relancent et arrivent au même état', () => {
  const etat = p => { const ac = ac_(p), net = o => Object.keys(o).sort(); return j([ac.lignes.map(l => Array.from({ length: 24 }, (_, k) => { const x = (l || [])[k]; return x === undefined || x === null ? '' : x; })).filter((l, i) => i < 30),
    feuilleAC(p).getRange(4, 15).getFormula(), net(ac.cases), net(ac.notes), ac.validations.map(x => [x.r, x.nr, x.c].join()).sort(), ac.figees, ac.regles.length, copie(p)]); };
  const neuf = () => { const p = planning(); saisir(p, { fam: 'Divers', resume: 'une', besoin: '50' }); return p; };
  const vers = { retour: [neuf, p => p.ctx.cdgDispositionAvant_(p.ss)],
    conversion: [() => { const p = neuf(); enPlanning126(p, ['➕', '', '', 'Divers', '', '', 'à moitié', '◂ ok sur ➕', '', '', ''], [[true].concat(bonsDeAvant)]); return p; }, p => { p.ctx.cdgConvertirACommander_(p.ss); p.calculer({ masquer: true }); p.ctx.cdgConvertirACommander_(p.ss); }] };
  const bonsDeAvant = bonsDe(neuf())[0].slice(1);
  Object.keys(vers).forEach(nom => {
    const [faire, lancer] = vers[nom], temoin = faire(); lancer(temoin);
    let coupes = 0;
    ['', 'setValues', 'setValue', 'clearDataValidations', 'clearNote', 'setFontWeight', 'setNumberFormat', 'setNumberFormats', 'insertCheckboxes', 'setFontColors', 'setDataValidation', 'setFormula'].forEach(geste => {
      for (let n = 1; n < 80; n++) {
        const p = faire();
        if (!couperAC(p, geste, n, () => { if (nom === 'retour') p.ctx.cdgDispositionAvant_(p.ss); else p.ctx.cdgConvertirACommander_(p.ss); })) break;
        coupes++; lancer(p);
        egal(etat(p), etat(temoin), nom + ' coupé : ' + (geste || 'getRange') + ' ' + n);
      }
    });
    assert.ok(coupes >= 30, nom + ' : ' + coupes);
  });
});

// ══════════════════════════════════════════════════════════
// Planning 1.29 (demande de Franck du 18/12/2026) — une série FAITE reste à commander tant que la commande n'est pas partie
// ══════════════════════════════════════════════════════════
console.log('Planning 1.29 — une série faite reste à commander');
// B0001 : huisseries faites le 15/11, case vide (jamais suivie) ; B0002 : faite, « sans » (la reprise du premier jour) ; B0003 : annulée
const AVEC_FAITES = () => SERIES().concat([serie('B0001', 'LES TILLEULS', 'Huisseries', '2026-S40', 'faite'), Object.assign(serie('B0002', 'LES TILLEULS', 'Huisseries', '2026-S41', 'faite'), { 9: 'sans' }),
  serie('B0003', 'LES TILLEULS', 'Huisseries', '2026-S42', 'annulée')]);
const faireLe = (p, numero, jour) => { const s = p.serie(numero); s[4] = 'faite'; s[p.ctx.lire('SR_C').faiteLe - 1] = jour; };
const ligneAC = (p, numero) => toutAC(p, 3).filter(l => l[2] === numero)[0];
const fondAC = (p, numero) => { const i = acLignes(p).findIndex(l => (l || [])[2] === numero) + 1; return ac_(p).fonds[i + ':3']; };
const couleurAC = (p, numero) => { const i = acLignes(p).findIndex(l => (l || [])[2] === numero) + 1; return ac_(p).textes[i + ':3']; };
test('(1.29) une série faite dont la commande n’est pas partie : elle est dans À COMMANDER, en vert (1.30), avec « faite le JJ/MM » ; « sans », annulée et « à valider » : jamais', () => {
  const p = planning({ series: AVEC_FAITES() }), orange = p.ctx.lire('CD_VERT'), pale = p.ctx.lire('CD_FOND_DE')['#38761d'];
  egal(listeAC(p, 3), ['B0012', 'B0103', 'B0013', 'B0001'], 'B0001 faite : listée, après les séries en cours ; B0002 « sans » et B0003 annulée : non');
  egal(listeAC(p, 10), ['B0103'], 'B0105, faite avec « sans » : elle ne revient pas');
  egal([ligneAC(p, 'B0001').slice(0, 6), couleurAC(p, 'B0001'), couleurAC(p, 'B0012'), fondAC(p, 'B0001'), fondAC(p, 'B0012') || null], [[false, false, 'B0001', 'LES TILLEULS — Huisseries', '', 'faite'], orange, '#000000', pale, null]);
  // la case de SÉRIES : posée, décochée (comme pour une série active) ; « sans » n'est pas touché
  const l1 = p.series.lignes.indexOf(p.serie('B0001')) + 1;
  egal([p.serie('B0001')[9], p.series.cases[l1 + ':10'], p.serie('B0002')[9], p.serie('B0003')[9], p.serie('B0105')[10]], [false, true, 'sans', '', 'sans']);
  // la date et la remarque de la série
  faireLe(p, 'B0001', new Date(2026, 10, 15)); p.serie('B0001')[15] = 'portes à la pose';
  p.calculer();
  egal(ligneAC(p, 'B0001')[5], 'faite le 15/11 — portes à la pose');
  // une série active qui devient faite dans la journée : elle reste sur sa ligne, en vert (et plus en bleu, même placée)
  p.placer('2026-S48', 'Paul M.', 1, 'B0013');
  egal(couleurAC(p, 'B0013'), p.ctx.lire('CD_BLEU'));
  faireLe(p, 'B0013', '19/11/2026'); p.calculer();
  egal([listeAC(p, 3), ligneAC(p, 'B0013')[5], couleurAC(p, 'B0013'), fondAC(p, 'B0013'), grisesAC(p, 3)], [['B0012', 'B0103', 'B0013', 'B0001'], 'faite le 19/11', orange, pale, []], 'dans la journée : elle reste sur sa ligne');
  // masquée dans SÉRIES (faite depuis plus de 7 jours), et la nuit : elle y est toujours
  p.series.masquees[l1] = true;
  p.calculer({ masquer: true });
  egal([listeAC(p, 3), couleurAC(p, 'B0001'), ligneAC(p, 'B0001')[5], fondAC(p, 'B0012') || null, fondAC(p, 'B0013')], [['B0001', 'B0013', 'B0012', 'B0103'], orange, 'faite le 15/11 — portes à la pose', null, pale], '(1.31) la nuit : les faites d’abord (vert), puis les autres');
});
test('(1.29) sur une série faite : « Commandée » crée la commande et coche la case de SÉRIES ; « Rien à commander » écrit « sans » ; cocher dans SÉRIES marche aussi', () => {
  const p = planning({ series: AVEC_FAITES() });
  const l = acLignes(p).findIndex(x => (x || [])[2] === 'B0001') + 1, sh = p.ss.getSheetByName('À COMMANDER');
  const cocher = (lig, col) => { sh.getRange(lig, col).setValue(true); p.ctx.onEdit({ range: sh.getRange(lig, col), source: p.ss }); };
  cocher(l, 1);
  egal([v(p.cde.lignes[1], 'fam series etat besoin alerte'), p.serie('B0001')[9], listeAC(p, 3), grisesAC(p, 3)], [['Portes', 'B0001', 'commandée', '', ''], true, ['B0012', 'B0103', 'B0013'], [['B0001', true, false, '✓ commandée']]]);
  p.calculer({ masquer: true });
  egal([listeAC(p, 3), p.serie('B0001')[9]], [['B0012', 'B0103', 'B0013'], true], 'la nuit : elle sort de la liste, sa case reste cochée');
  // « Rien à commander » sur une autre série faite
  const q = planning({ series: AVEC_FAITES() }), m = acLignes(q).findIndex(x => (x || [])[2] === 'B0001') + 1, sq = q.ss.getSheetByName('À COMMANDER');
  sq.getRange(m, 2).setValue(true); q.ctx.onEdit({ range: sq.getRange(m, 2), source: q.ss });
  egal([q.serie('B0001')[9], listeAC(q, 3), remplies(q)], ['sans', ['B0012', 'B0103', 'B0013'], 0]);
  // (relecture) un texte tapé à la main dans la case de SÉRIES : la série est listée ; « Rien à commander » le garde dans la remarque de la série
  const t = planning({ series: AVEC_FAITES() }), st = t.ss.getSheetByName('À COMMANDER');
  t.serie('B0001')[9] = 'commandé en mai'; t.serie('B0001')[15] = 'urgent'; t.calculer();
  const n = acLignes(t).findIndex(x => (x || [])[2] === 'B0001') + 1;
  egal([listeAC(t, 3), t.serie('B0001')[9]], [['B0012', 'B0103', 'B0013', 'B0001'], 'commandé en mai']);
  st.getRange(n, 2).setValue(true); t.ctx.onEdit({ range: st.getRange(n, 2), source: t.ss });
  egal([t.serie('B0001')[9], t.serie('B0001')[15], listeAC(t, 3)], ['sans', 'urgent — commandé en mai', ['B0012', 'B0103', 'B0013']]);
  assert.ok(/B0001 : le texte de sa case \(« commandé en mai »\) est gardé dans la remarque de la série\./.test(dits(t).join('\n')), dits(t).join('\n'));
  // la case cochée dans SÉRIES, sur une série faite
  const r = planning({ series: AVEC_FAITES() });
  dansSeries(r, 'B0001', PORTES, true);
  egal([v(r.cde.lignes[1], 'fam series etat'), r.serie('B0001')[9], listeAC(r, 3)], [['Portes', 'B0001', 'commandée'], true, ['B0012', 'B0103', 'B0013']]);
});
test('(1.29) la case d’une série faite suit la commande : cochée quand elle part, décochée aux moments calmes si la commande n’existe pas (et c’est dit)', () => {
  const p = planning({ series: AVEC_FAITES() });
  // une commande de portes tapée dans COMMANDES pour B0001 : la case se coche, la série sort de la liste
  p.taper(2, 'fam', 'Portes'); p.taper(2, 'series', 'B0001'); p.taper(2, 'cmd', 'a');
  egal([p.serie('B0001')[9], listeAC(p, 3)], [true, ['B0012', 'B0103', 'B0013']]);
  // une case cochée sans commande (cochée à la main avant, commande annulée depuis) : le calcul ordinaire n'y touche pas
  const q = planning({ series: AVEC_FAITES() });
  q.serie('B0001')[9] = true;
  q.calculer(); q.calculer({ decocher: true }); q.taper(2, 'remarque', 'autre chose');
  egal([q.serie('B0001')[9], listeAC(q, 3)], [true, ['B0012', 'B0103', 'B0013', 'B0001']], 'cochée sans commande : la série est quand même dans la liste ; une frappe dans COMMANDES ne la décoche pas');
  const r = q.ctx.cdgCalculer_(q.ss, AUJ, { masquer: true });
  egal(q.serie('B0001')[9], false);
  assert.ok(r.remarques.some(x => /B0001 : la case « Portes commandées » était cochée, sans commande dans COMMANDES : elle est décochée/.test(x)), r.remarques.join('\n'));
});
test('(1.29, puis 1.30) le titre des portes porte la légende des couleurs : il est mis à jour aux moments calmes seulement ; la page n’est pas refaite', () => {
  const p = planning({ series: AVEC_FAITES() }), sh = p.ss.getSheetByName('À COMMANDER'), ancien = p.ctx.lire('CD_AVANT').titres[0];
  sh.getRange(2, 1).setValue(ancien); sh.getRange(ligPlus(p), 5).setValue('saisie en cours');
  p.calculer();
  egal(sh.getRange(2, 1).getValue(), ancien);
  p.calculer({ masquer: true });
  assert.ok(/\(vert : série faite ; bleu : placée, pas encore faite ; noir : pas placée ; violet : saisie libre\)$/.test(sh.getRange(2, 1).getValue()), sh.getRange(2, 1).getValue());
  egal([listeAC(p, 3), sh.getRange(ligPlus(p), 5).getValue()], [['B0001', 'B0012', 'B0103', 'B0013'], 'saisie en cours']);
});
test('(1.29) le calcul seul : toutes les séries faites sont lues, quel que soit leur âge ; un type qui ne demande rien : rien', () => {
  const regles = { huisseries: { portes: true, vitrage: false }, etageres: { portes: false, vitrage: false } };
  const s = (n, type, etat, le) => { const r = serie(n, 'LES TILLEULS', type, '2026-S10', etat); r[R.lire('SR_C').faiteLe - 1] = le || ''; return r; };
  const r = R.cdCalculer_([], [s('B0001', 'Huisseries', 'faite', '01/03/2026'), s('B0002', 'Étagères', 'faite', '01/03/2026'), s('B0003', 'Huisseries', 'annulée'), s('B0004', 'Huisseries', 'à valider'),
    s('B0005', 'Huisseries', 'en cours'), s('B0006', 'Huisseries', 'faite', '01/12/2025'), s('B0007', 'Ancien type', 'faite', '01/03/2026')], regles, AUJ, { suivi: true });
  egal([r.aCommander.Portes, r.details.Portes.map(x => [x.numero, x.remarque, !!x.faite]), r.cases.map(x => [x.ligne, x.voulue])],
    [['B0001', 'B0005', 'B0006'], [['B0005', '', false], ['B0001', 'faite le 01/03', true], ['B0006', 'faite le 01/12/2025', true]], [[2, false], [6, false], [7, false]]]);
  assert.ok(r.remarques.some(x => /Le type « Ancien type » \(onglet SÉRIES\) n’est pas dans la liste de RÉGLAGES ATELIER/.test(x)), 'une série faite d’un type inconnu : c’est dit');
  // le besoin d'une commande : celui d'une série en cours ; pour une série faite, ce que Franck tape (rien ici), donc pas de fausse alerte
  const cde = (series, liv) => rangee({ cmd: '10/11/2026', fam: 'Portes', series: series, arc: '12/11/2026', liv: liv });
  const q = R.cdCalculer_([cde('B0001', '2027-S02'), cde('B0005', '2027-S02')], [s('B0001', 'Huisseries', 'faite', '01/03/2026'), s('B0005', 'Huisseries', 'en cours')], regles, AUJ, { suivi: true });
  const ecrit = (l, c) => (q.ecritures.filter(e => e.ligne === l && e.col === C[c])[0] || {}).valeur;
  egal([ecrit(2, 'besoin'), ecrit(2, 'alerte'), ecrit(3, 'besoin'), ecrit(3, 'alerte')], [undefined, undefined, '2026-S10', 'après le besoin']);
});

// ═══════════════════════════════════════════════════════════════════════════════════════
// PLANNING 1.30 (demande de Franck du 18/12/2026) — les couleurs des lignes (vert, bleu, noir, violet) ; les saisies libres rangées dans leur famille
// ═══════════════════════════════════════════════════════════════════════════════════════
console.log('Planning 1.30 — couleurs, saisies libres dans leur famille');
const LEGENDE = '(vert : série faite ; bleu : placée, pas encore faite ; noir : pas placée ; violet : saisie libre)';
const VERT = ['#38761D', '#D9EAD3'], BLEU = ['#1155CC', '#CFE2F3'], NOIR = ['#000000', null], VIOLET = ['#674EA7', '#D9D2E9'], GRIS = ['#9E9E9E', null];
// la couleur du texte et du fond d'une ligne de l'onglet (lue sur le N°, colonne C, et sur la remarque, colonne F : toute la ligne est teintée)
const rangAC = (p, l) => acLignes(p).indexOf(l) + 1;
const teinteAC = (p, l) => { const i = rangAC(p, l), a = ac_(p); egal([a.textes[i + ':6'], a.fonds[i + ':6'] || null], [a.textes[i + ':3'], a.fonds[i + ':3'] || null], 'toute la ligne a la même teinte'); return [a.textes[i + ':3'], a.fonds[i + ':3'] || null]; };
// une frappe sur une vraie ligne de l'onglet (l = la ligne lue dans acLignes, c = la colonne : 1 « Commandée », 2 « Rien à commander »)
const frapperSur = (p, l, c, x) => { const ou = p.ss.getSheetByName('À COMMANDER').getRange(rangAC(p, l), c); ou.setValue(x); return p.ctx.cdgSurEditionACommander_(p.ss, ou, AUJ, typeof x === 'boolean' ? String(x).toUpperCase() : x); };
const titreAC = (p, k) => String(acLignes(p)[debutAC(p, k) - 3][0]);

test('(1.30) les couleurs : vert = série faite, bleu = placée pas encore faite, noir = pas placée, violet = saisie libre ; texte foncé sur fond pâle ; plus de rouge ; la légende est dans le titre des deux listes', () => {
  const p = planning({ series: AVEC_FAITES() });
  p.placer('2026-S48', 'Paul M.', 1, 'B0013');
  egal(saisir(p, { fam: 'Portes', resume: 'une porte 83', chantier: 'Mme Essai', series: '1234' }), 'créée');
  egal(saisir(p, { fam: 'Vitrage', resume: 'un vitrage 44.2' }), 'créée');
  const t = n => teinteAC(p, ligneAC(p, n));
  egal([t('B0001'), t('B0013'), t('B0012'), t('1234'), teinteAC(p, libresBrutes(p, 1)[0])], [VERT, BLEU, NOIR, VIOLET, VIOLET]);
  egal([titreAC(p, 0).slice(-LEGENDE.length), titreAC(p, 1), /en rouge : une alerte\)$/.test(titreAC(p, 2))], [LEGENDE, 'VITRAGES À COMMANDER ' + LEGENDE, true]);
  // une série placée ET faite : verte (la fabrication est finie) ; la nuit : les mêmes couleurs, les saisies libres après les séries
  faireLe(p, 'B0013', '19/11/2026');
  p.calculer({ masquer: true });
  egal([t('B0013'), t('B0001'), t('B0012'), t('1234'), listeAC(p, 3)], [VERT, VERT, NOIR, VIOLET, ['1234', 'B0001', 'B0013', 'B0012', 'B0103']]);
  const rouge = p.ctx.lire('PL_ROUGE'), a = ac_(p);
  egal(Object.keys(a.textes).filter(k => a.textes[k] === rouge), [], 'plus aucune ligne rouge');
  // une ligne cochée « Commandée » reste grisée, sans fond, jusqu'à la nuit
  frapperSur(p, ligneAC(p, 'B0012'), 1, true);
  egal([t('B0012'), grisesAC(p, 3).map(x => x[0])], [GRIS, ['B0012']]);
  p.calculer({ masquer: true });
  egal([grisesAC(p, 3), listeAC(p, 3)], [[], ['1234', 'B0001', 'B0013', 'B0103']]);
});
test('(1.30) une page de la 1.29 (rouge, orange, anciens titres) : les couleurs sont refaites au premier calcul, les titres aux moments calmes ; rien d’autre ne bouge', () => {
  const p = planning({ series: AVEC_FAITES() }), a = ac_(p), sh = p.ss.getSheetByName('À COMMANDER');
  p.placer('2026-S48', 'Paul M.', 1, 'B0013'); p.calculer();
  const peindre = (n, texte, fond) => { const i = rangAC(p, ligneAC(p, n)); for (let c = 1; c <= 11; c++) { a.textes[i + ':' + c] = texte; a.fonds[i + ':' + c] = fond; } };
  peindre('B0013', '#CC0000', null); peindre('B0001', '#B45F06', '#FCE5CD');
  sh.getRange(debutAC(p, 0) - 2, 1).setValue(p.ctx.lire('CD_AVANT').titres[0]); sh.getRange(debutAC(p, 1) - 2, 1).setValue('VITRAGES À COMMANDER');
  const lesLignes = () => j(acLignes(p).map(l => j((l || []).slice(1, 11))).sort()), avant = lesLignes();
  p.calculer();
  egal([teinteAC(p, ligneAC(p, 'B0013')), teinteAC(p, ligneAC(p, 'B0001')), titreAC(p, 1)], [BLEU, VERT, 'VITRAGES À COMMANDER'], 'les couleurs tout de suite ; les titres attendent un moment calme');
  p.calculer({ masquer: true });
  // (1.31) au moment calme les lignes sont aussi rangées par couleur : les mêmes lignes, dans un autre ordre
  egal([titreAC(p, 0).slice(-LEGENDE.length), titreAC(p, 1), lesLignes()], [LEGENDE, 'VITRAGES À COMMANDER ' + LEGENDE, avant]);
});
test('(1.30) les saisies libres dans leur famille : Portes dans PORTES, Vitrage dans VITRAGES, le reste dans AUTRES ; le numéro, « chantier — résumé », la remarque précédée du besoin, la « Ligne » en K ; la nuit : après les séries, les plus pressées d’abord', () => {
  const p = planning({ fournisseurs: true });
  saisir(p, { fam: 'Portes', resume: '3 portes CF', chantier: '903', series: '1234', besoin: '50', remarque: 'urgent', four: 'FOURNISSEUR A' });
  saisir(p, { fam: 'vitrage', resume: 'un vitrage 44.2', remarque: 'à voir' });
  saisir(p, { fam: 'Quincaillerie', resume: 'paumelles' });
  saisir(p, { fam: 'Portes', resume: 'une porte 83', besoin: '49' });
  egal(libresAC(p, 0), [[false, false, '1234', '903 LES LILAS — 3 portes CF', '', 'besoin S50 — urgent', '', '', '', '', '2'], [false, false, '', 'une porte 83', '', 'besoin S49', '', '', '', '', '5']]);
  egal([libresAC(p, 1).map(l => [l[2], l[3], l[5], l[10]]), bonsDe(p).map(l => [l[3], l[6], l[10]])], [[['', 'un vitrage 44.2', 'à voir', '3']], [['Quincaillerie', 'paumelles', '4']]]);
  egal(pageAC(p), ['PORTES À COMMANDER', 'Commandée', 'B0012', 'B0103', 'B0013', '1234', 'une porte 83', '', 'VITRAGES À COMMANDER', 'Commandée', 'B0103', 'un vitrage 44.2', '', 'AUTRES À COMMANDER', 'Commandée', 'paumelles', '➕']);
  // deux cases à cocher sur une saisie libre, pas de liste de choix dans « Type »
  const a = ac_(p), i = rangAC(p, libresBrutes(p, 0)[0]);
  egal([a.cases[i + ':1'], a.cases[i + ':2'], a.validations.filter(x => x.r <= i && x.r + (x.nr || 1) > i && x.c === 5).length], [true, true, 0]);
  // dans la journée, une nouvelle série s'ajoute en bas (rien ne change de place) ; la nuit : les séries, puis les saisies libres, la plus pressée d'abord
  ajouterSerie(p, 'B0014'); p.calculer();
  egal(toutAC(p, 3).map(l => l[2]).concat(libresAC(p, 0).map(l => l[10])), ['B0012', 'B0103', 'B0013', '1234', 'B0014', '2', '5']);
  p.calculer({ masquer: true });
  egal([acLignes(p).slice(debutAC(p, 0) - 1, debutAC(p, 1) - 3).map(l => l[2] || l[3]).filter(Boolean), libresAC(p, 0).map(l => l[10])], [['une porte 83', '1234', 'B0014', 'B0012', 'B0103', 'B0013'], ['5', '2']]);
  // COMMANDES n'a reçu que les quatre lignes créées
  egal([remplies(p), v(p.cde.lignes[1], 'fam series resume besoin etat')], [4, ['Portes', '1234', '3 portes CF', '2026-S50', 'à commander']]);
});
test('(1.30) sur une saisie libre de PORTES : « Commandée » date sa ligne de COMMANDES et rien d’autre, la ligne est grisée à sa place ; décochée le jour même, la date est retirée ; une frappe ailleurs sur la ligne est remise en état', () => {
  const p = planning({ fournisseurs: true });
  saisir(p, { fam: 'Portes', resume: '3 portes CF', chantier: '903', series: '1234', besoin: '50', remarque: 'urgent' });
  saisir(p, { fam: 'Portes', resume: 'une porte 83' });
  const avant = [entiere(p.cde.lignes[1]), entiere(p.cde.lignes[2])];
  egal(frapperSur(p, libresBrutes(p, 0)[0], 1, true), 'datée');
  egal([jour(p.cde.lignes[1][0]), v(p.cde.lignes[1], 'etat annulee'), entiere(p.cde.lignes[2]), remplies(p)], [AUJ, ['commandée', false], avant[1], 2]);
  egal([libresAC(p, 0)[0], teinteAC(p, libresBrutes(p, 0)[0]), teinteAC(p, libresBrutes(p, 0)[1])], [[true, false, '1234', '903 LES LILAS — 3 portes CF', '', '✓ commandée — besoin S50 — urgent', '', '', '', '', '✓ 2'], GRIS, VIOLET]);
  assert.ok(/Portes, 903 LES LILAS — 3 portes CF : commandée aujourd’hui \(COMMANDES, ligne 2\)\. Il reste à y compléter le fournisseur et le n° de commande\./.test(dits(p).join('\n')), dits(p).join('\n'));
  egal(frapperSur(p, libresBrutes(p, 0)[0], 1, false), 'date retirée');
  egal([entiere(p.cde.lignes[1]), libresAC(p, 0)[0].slice(0, 6), teinteAC(p, libresBrutes(p, 0)[0])], [avant[0], [false, false, '1234', '903 LES LILAS — 3 portes CF', '', 'besoin S50 — urgent'], VIOLET]);
  // un texte tapé sur la ligne (la désignation) : remis en état, et le message dit où écrire
  frapperSur(p, libresBrutes(p, 0)[0], 4, 'autre chose');
  egal(libresAC(p, 0)[0][3], '903 LES LILAS — 3 portes CF');
  assert.ok(/Cette liste est une copie : complète la commande dans l’onglet COMMANDES, ligne 2\./.test(dits(p).join('\n')));
  // COMMANDES a changé depuis l'affichage (le résumé retouché) : rien n'est daté, la case est décochée, et c'est dit
  p.cde.lignes[2][C.resume - 1] = 'une porte 93';
  const l2 = libresBrutes(p, 0)[1];
  l2[0] = true;
  egal([frapperSur(p, l2, 1, true), p.cde.lignes[2][0] || '', libresAC(p, 0)[1].slice(0, 4)], ['calcul', '', [false, false, '', 'une porte 93']]);
  assert.ok(/COMMANDES a changé depuis l’affichage de cette ligne\. Rien n’a été daté/.test(dits(p).join('\n')), dits(p).join('\n'));
});
test('(1.30) « Rien à commander » sur une saisie libre : « Annulée » est cochée dans COMMANDES, rien n’est supprimé ; la ligne est grisée jusqu’à la nuit ; la série du même numéro n’est jamais marquée « sans »', () => {
  const p = planning();
  // la saisie porte B0104 (des étagères : aucune porte à commander pour cette série) : elle a sa ligne, en violet, avec le numéro B
  saisir(p, { fam: 'Portes', resume: 'deux portes', series: 'b104' });
  saisir(p, { fam: 'Vitrage', resume: 'un vitrage' });
  egal([libresAC(p, 0).map(l => [l[2], l[3], l[10]]), teinteAC(p, libresBrutes(p, 0)[0])], [[['B0104', '903 LES LILAS — deux portes', '2']], VIOLET]);
  egal(frapperSur(p, libresBrutes(p, 0)[0], 2, true), 'annulée');
  egal([p.cde.lignes[1][C.annulee - 1], v(p.cde.lignes[1], 'cmd fam series resume etat'), remplies(p), p.serie('B0104')[PORTES - 1] === 'sans'], [true, ['', 'Portes', 'B0104', 'deux portes', 'annulée'], 2, false]);
  egal([libresAC(p, 0)[0], teinteAC(p, libresBrutes(p, 0)[0])], [[false, true, 'B0104', '903 LES LILAS — deux portes', '', '✓ annulée — besoin S49', '', '', '', '', '✓ 2'], GRIS]);
  assert.ok(/Portes, 903 LES LILAS — deux portes : annulée \(COMMANDES, ligne 2\)\. Pour revenir en arrière : décoche « Annulée » sur sa ligne dans COMMANDES/.test(dits(p).join('\n')), dits(p).join('\n'));
  // décochée sur la ligne grisée : rien ne change dans COMMANDES, le message dit où revenir en arrière
  frapperSur(p, libresBrutes(p, 0)[0], 2, false);
  egal([p.cde.lignes[1][C.annulee - 1], libresAC(p, 0)[0][1]], [true, true]);
  assert.ok(/Pour la remettre à commander : décoche « Annulée » sur sa ligne dans COMMANDES \(ligne 2\)\./.test(dits(p).join('\n')));
  // « Annulée » décochée dans COMMANDES : elle revient, en violet ; la nuit, une annulée a quitté la liste
  p.cde.lignes[1][C.annulee - 1] = false; p.calculer();
  egal([libresAC(p, 0)[0].slice(0, 6), teinteAC(p, libresBrutes(p, 0)[0])], [[false, false, 'B0104', '903 LES LILAS — deux portes', '', 'besoin S49'], VIOLET]);
  frapperSur(p, libresBrutes(p, 1)[0], 2, true);
  p.calculer({ masquer: true });
  egal([libresAC(p, 0).length, libresAC(p, 1), p.cde.lignes[2][C.annulee - 1], remplies(p)], [1, [], true, 2]);
});
test('(1.30) pas de doublon : une saisie libre qui porte une série de la liste n’a pas de ligne à elle ; (1.31) « Rien à commander » sur la série écrit « sans » ET annule sa saisie libre, et c’est dit ; décochée le jour même, les deux reviennent ; deux séries sur la même saisie : une seule commande datée', () => {
  const p = planning();
  saisir(p, { fam: 'Portes', resume: 'blocs-portes', series: 'b12 b13' });
  saisir(p, { fam: 'Vitrage', resume: 'vitrages', series: 'B0103' });
  egal([listeAC(p, 3), listeAC(p, 10), libresAC(p, 0), libresAC(p, 1), bonsDe(p).map(l => l[1])], [['B0012', 'B0103', 'B0013'], ['B0103'], [], [], ['(aucune)']]);
  egal([teinteAC(p, ligneAC(p, 'B0012')), ligneAC(p, 'B0012')[5], ligneAC(p, 'B0013')[5], toutAC(p, 10)[0][5]], [NOIR, 'saisie libre : COMMANDES, ligne 2', 'saisie libre : COMMANDES, ligne 2', 'saisie libre : COMMANDES, ligne 3'], 'la série garde sa couleur de série, et dit qu’une saisie libre existe');
  // (1.31) « Rien à commander » sur B0103 (vitrage) : « sans » dans SÉRIES, et sa saisie libre est annulée dans COMMANDES (jamais supprimée)
  const entiere3 = entiere(p.cde.lignes[2]);
  egal(frapperSur(p, toutAC(p, 10)[0], 2, true), 'sans');
  egal([p.serie('B0103')[VITRAGE - 1], grisesAC(p, 10).map(x => x[0]), libresAC(p, 1), p.cde.lignes[2][C.annulee - 1], v(p.cde.lignes[2], 'etat')[0], remplies(p)], ['sans', ['B0103'], [], true, 'annulée', 2]);
  assert.ok(/B0103 : sa saisie libre est annulée aussi \(COMMANDES, ligne 3 : « Annulée » est cochée\)\. Pour revenir en arrière aujourd’hui : décoche « Rien à commander » sur la ligne de la série, ou efface « sans » dans SÉRIES\./.test(dits(p).join('\n')), dits(p).join('\n'));
  assert.ok(/^sans:2026-11-19:B0103:[0-9a-z]+$/.test(p.cde.lignes[2][C.signal - 1]), String(p.cde.lignes[2][C.signal - 1]));
  // décochée le jour même : « sans » est retiré, « Annulée » est décochée, la marque est retirée ; la série redit sa saisie libre
  egal(frapperSur(p, toutAC(p, 10)[0], 2, false), 'sans retiré');
  egal([p.serie('B0103')[VITRAGE - 1] === 'sans', p.cde.lignes[2][C.annulee - 1], p.cde.lignes[2][C.signal - 1], v(p.cde.lignes[2], 'etat')[0], listeAC(p, 10), toutAC(p, 10)[0][5], libresAC(p, 1)],
    [false, false, '', 'à commander', ['B0103'], 'saisie libre : COMMANDES, ligne 3', []]);
  egal(entiere(p.cde.lignes[2]), entiere3, 'la ligne de COMMANDES est revenue comme avant, case pour case');
  assert.ok(/B0103 : sa saisie libre est de nouveau à commander \(COMMANDES, ligne 3 : « Annulée » est décochée\)\./.test(dits(p).join('\n')), dits(p).join('\n'));
  // … mais pas si la ligne a été changée entre-temps : elle reste annulée, et le message dit où le faire
  egal(frapperSur(p, toutAC(p, 10)[0], 2, true), 'sans');
  p.cde.lignes[2][C.remarque - 1] = 'voir avec le vitrier';
  egal([frapperSur(p, toutAC(p, 10)[0], 2, false), p.cde.lignes[2][C.annulee - 1], p.serie('B0103')[VITRAGE - 1] === 'sans'], ['sans retiré', true, false]);
  assert.ok(/B0103 : sa saisie libre \(COMMANDES, ligne 3\) a été changée depuis : elle reste annulée\. Pour la remettre à commander : décoche « Annulée » sur sa ligne dans COMMANDES\./.test(dits(p).join('\n')), dits(p).join('\n'));
  // une saisie libre qui porte DEUX séries n'est jamais annulée par « Rien à commander » sur l'une d'elles (la commande de l'autre serait perdue)
  const d = planning();
  saisir(d, { fam: 'Portes', resume: 'blocs-portes', series: 'b12 b13' });
  egal([frapperSur(d, ligneAC(d, 'B0012'), 2, true), d.serie('B0012')[PORTES - 1], d.cde.lignes[1][C.annulee - 1] || false, ligneAC(d, 'B0013')[5]], ['sans', 'sans', false, 'saisie libre : COMMANDES, ligne 2']);
  assert.ok(/B0012 : sa saisie libre porte aussi d’autres séries \(B0012, B0013 — COMMANDES, ligne 2\) : elle n’est pas annulée\./.test(dits(d).join('\n')), dits(d).join('\n'));
  // « Commandée » sur B0013 : la saisie libre des deux séries est datée, aucune ligne créée ; B0012 sort aussi de la liste
  egal(frapperSur(p, ligneAC(p, 'B0013'), 1, true), 'datée');
  egal([jour(p.cde.lignes[1][0]), remplies(p), listeAC(p, 3), grisesAC(p, 3).map(x => [x[0], x[3]]), p.serie('B0012')[PORTES - 1], p.serie('B0013')[PORTES - 1]], [AUJ, 2, ['B0103'], [['B0012', '✓ commandée'], ['B0013', '✓ commandée']], true, true]);
  // deux saisies libres pour la même série : rien n'est daté, le message dit quoi faire
  const q = planning();
  [1, 2].forEach(n => saisir(q, { fam: 'Portes', resume: 'portes ' + n, series: 'b12' }));
  egal([frapperSur(q, ligneAC(q, 'B0012'), 1, true), q.cde.lignes[1][0] || '', q.cde.lignes[2][0] || '', libresAC(q, 0)], ['calcul', '', '', []]);
  assert.ok(/B0012 : plusieurs bons prêts portent cette série \(COMMANDES, lignes 2, 3\)/.test(dits(q).join('\n')), dits(q).join('\n'));
});
test('(1.30, relecture) deux saisies libres qui se ressemblent (deux fournisseurs) et une ligne insérée dans COMMANDES sans calcul : rien n’est daté ni annulé à la place de l’autre ; sans décalage, chacune est datée à sa ligne', () => {
  const p = planning({ fournisseurs: true });
  saisir(p, { fam: 'Portes', resume: '10 portes', chantier: '903', four: 'FOURNISSEUR A' });
  saisir(p, { fam: 'Portes', resume: '10 portes', chantier: '903', four: 'FOURNISSEUR B' });
  egal(libresAC(p, 0).map(l => [l[3], l[10]]), [['903 LES LILAS — 10 portes', '2'], ['903 LES LILAS — 10 portes', '3']]);
  // une ligne insérée en haut de COMMANDES, sans frappe ensuite : les deux commandes descendent d'une ligne, la liste affiche encore 2 et 3
  p.cde.lignes.splice(1, 0, new Array(23).fill(''));
  const l3 = libresBrutes(p, 0)[1];
  l3[0] = true;
  egal([frapperSur(p, l3, 1, true), p.cde.lignes.slice(1, 5).map(l => (l || [])[0] || '')], ['calcul', ['', '', '', '']]);
  assert.ok(/COMMANDES a changé depuis l’affichage de cette ligne\. Rien n’a été daté/.test(dits(p).join('\n')), dits(p).join('\n'));
  egal(libresAC(p, 0).map(l => [l[0], l[10]]).sort(), [[false, '3'], [false, '4']], 'la liste est remise à jour : les nouvelles lignes');
  const l4 = libresBrutes(p, 0)[1];
  p.cde.lignes.splice(1, 0, new Array(23).fill(''));
  egal([frapperSur(p, l4, 2, true), p.cde.lignes.slice(1, 6).map(l => (l || [])[C.annulee - 1] === true)], ['calcul', [false, false, false, false, false]]);
  // sans décalage : la ligne affichée est datée, et elle seule
  const la = libresBrutes(p, 0)[1], n = Number(la[10]);
  egal([frapperSur(p, la, 1, true), p.cde.lignes.map((l, i) => (i > 0 && l && l[0] ? i + 1 : 0)).filter(Boolean)], ['datée', [n]]);
});
test('(1.30, relecture) la saisie libre porte deux séries : décochée le jour même, les cases de SÉRIES des DEUX séries sont décochées ; une commande toujours à commander mais rangée ailleurs : la ligne grisée le dit', () => {
  const p = planning();
  saisir(p, { fam: 'Portes', resume: 'blocs-portes', series: 'b12 b13' });
  egal([frapperSur(p, ligneAC(p, 'B0013'), 1, true), p.serie('B0012')[PORTES - 1], p.serie('B0013')[PORTES - 1]], ['datée', true, true]);
  egal([frapperSur(p, ligneAC(p, 'B0013'), 1, false), p.cde.lignes[1][0] || '', p.serie('B0012')[PORTES - 1], p.serie('B0013')[PORTES - 1], listeAC(p, 3)], ['date retirée', '', false, false, ['B0012', 'B0103', 'B0013']]);
  // une saisie libre de AUTRES dont la famille devient Portes dans la journée : grisée « rangée ailleurs », et montrée en violet dans PORTES
  const q = planning();
  saisir(q, { fam: 'Divers', resume: 'une porte 83' });
  q.taper(2, 'fam', 'Portes');
  egal([bonsDe(q).map(l => [l[0], l[9], l[10]]), libresAC(q, 0).map(l => [l[3], l[10]])], [[[false, '✓ rangée ailleurs dans cet onglet', '✓ 2']], [['une porte 83', '2']]]);
  // le message du « ok » quand la saisie porte une série
  assert.ok(/Si la série B0012, B0013 est déjà dans la liste, cette saisie n’a pas de ligne à elle/.test(dits(p).join('\n')), dits(p).join('\n'));
});
test('(1.30) la page abîmée ou refaite : les saisies libres restent dans leur liste, une case cochée pas encore prise n’est pas perdue ; le menu « Remettre À COMMANDER comme avant » les rend à la formule des bons prêts', () => {
  const p = planning(), sh = p.ss.getSheetByName('À COMMANDER');
  saisir(p, { fam: 'Portes', resume: 'une porte 83', series: '1234' }); saisir(p, { fam: 'Divers', resume: 'deux' });
  remplir(p, { resume: 'à moitié' });
  // une case cochée que le programme n'a pas encore vue, puis le titre de PORTES effacé : la page est refaite, la case est toujours cochée
  libresBrutes(p, 0)[0][0] = true;
  sh.getRange(debutAC(p, 0) - 2, 1).setValue('');
  p.calculer();
  egal([pageAC(p), libresAC(p, 0).map(l => [l[0], l[2], l[10]]), plusDe(p)[6]], [['PORTES À COMMANDER', 'Commandée', '1234', 'B0012', 'B0103', 'B0013', '', 'VITRAGES À COMMANDER', 'Commandée', 'B0103', '', 'AUTRES À COMMANDER', 'Commandée', 'deux', '➕'], [[true, '1234', '2']], 'à moitié']);
  // le menu de retour : bloqué par la saisie en cours, puis par la case cochée ; ensuite les listes côte à côte, sans la saisie libre (la formule la montre)
  const menu = () => p.ctx.cdgDispositionAvant_(p.ss);
  assert.ok(/La ligne « ➕ » contient une saisie/.test(menu().message));
  sh.getRange(ligPlus(p), 5).setValue('');
  assert.ok(/Une case vient d’être cochée et n’est pas encore prise \(une porte 83\)/.test(menu().message), menu().message);
  libresBrutes(p, 0)[0][0] = false;
  const r = menu(), a = ac_(p);
  egal([r.fait, a.lignes.slice(3).map(l => (l || [])[2]).filter(Boolean), a.lignes.slice(3).map(l => (l || [])[9]).filter(Boolean), !!a.formules['4:15']], [true, ['B0012', 'B0103', 'B0013'], ['B0103'], true]);
  egal(Object.keys(a.fonds).filter(k => /^[4-9]:/.test(k) && a.fonds[k]), [], 'plus aucun fond de couleur sur les lignes');
  // « Vérifier l'atelier » avec ce programme-ci : les listes de nouveau l'une sous l'autre, la saisie libre de nouveau dans PORTES, en violet
  p.ctx.plgVerifierAtelier_(p.ss);
  egal([pageAC(p), teinteAC(p, libresBrutes(p, 0)[0]), remplies(p)], [['PORTES À COMMANDER', 'Commandée', '1234', 'B0012', 'B0103', 'B0013', '', 'VITRAGES À COMMANDER', 'Commandée', 'B0103', '', 'AUTRES À COMMANDER', 'Commandée', 'deux', '➕'], VIOLET, 2]);
});
test('(1.30) le calcul seul : libres = les « à commander » de famille Portes ou Vitrage sans série de la liste ; autres = les autres familles ; une commande partie, reçue ou annulée n’y est jamais', () => {
  const p = planning();
  [{ fam: 'Portes', resume: 'a', series: '1234', besoin: '2026-S50' }, { fam: 'Portes', resume: 'b', series: 'B0012' }, { fam: 'Vitrage', resume: 'c' }, { fam: 'Quincaillerie', resume: 'd' },
    { fam: 'Portes', resume: 'e', cmd: new Date(2026, 10, 16) }, { fam: 'Portes', resume: 'f', annulee: true }, { fam: 'Portes', resume: 'g', series: 'B0104' }].forEach((o, i) => p.coller(2 + i, o));
  const r = p.ctx.cdgEtat_(p.ss, AUJ);
  egal([r.libres.Portes.map(x => [x.ligne, x.v]), r.libres.Vitrage.map(x => [x.ligne, x.v]), r.autres.map(x => x.ligne), r.bons.map(x => x.ligne)],
    [[[2, ['1234', 'a', 'besoin S50']], [8, ['B0104', '903 LES LILAS — g', 'besoin S49']]], [[4, ['', 'c', '']]], [5], [2, 3, 4, 5, 8]]);
});

// ══════════════════════════════════════════════════════════
console.log('\nPlanning 1.31 — les rangements des moments calmes ; « Rien à commander » annule aussi la saisie libre de la série');
test('(1.31) À COMMANDER aux moments calmes : les saisies libres (violet), puis les séries faites (vert), placées (bleu), pas placées (noir) ; dans chaque groupe l’ordre est gardé ; dans la journée rien ne change de place', () => {
  const p = planning({ series: AVEC_FAITES() });
  p.placer('2026-S48', 'Paul M.', 1, 'B0013');
  p.calculer({ masquer: true });
  const teintes = () => listeAC(p, 3).map(n => teinteAC(p, ligneAC(p, n)));
  egal([listeAC(p, 3), teintes()], [['B0001', 'B0013', 'B0012', 'B0103'], [VERT, BLEU, NOIR, NOIR]]);
  // dans la journée : deux saisies libres arrivent en bas ; une série qui vient d'être placée change de couleur, pas de place
  saisir(p, { fam: 'Portes', resume: 'une porte 83', series: '1234' });
  saisir(p, { fam: 'Portes', resume: 'deux portes', series: '1235' });
  p.placer('2026-S48', 'Paul M.', 2, 'B0103');
  p.calculer();
  egal([listeAC(p, 3), teintes()], [['B0001', 'B0013', 'B0012', 'B0103', '1234', '1235'], [VERT, BLEU, NOIR, BLEU, VIOLET, VIOLET]]);
  // une frappe dans COMMANDES ne range rien non plus
  p.taper(2, 'remarque', 'urgent');
  egal(listeAC(p, 3), ['B0001', 'B0013', 'B0012', 'B0103', '1234', '1235']);
  // le moment calme (« Vérifier l'atelier ») : violet, vert, bleu, noir ; dans un groupe, l'ordre d'avant (celui du calcul : B0103 avant B0013 ; 1234 avant 1235)
  p.ctx.plgVerifierAtelier_(p.ss);
  egal([listeAC(p, 3), teintes()], [['1234', '1235', 'B0001', 'B0103', 'B0013', 'B0012'], [VIOLET, VIOLET, VERT, BLEU, BLEU, NOIR]]);
  // VITRAGES suit la même règle ; relancé, plus rien ne bouge
  saisir(p, { fam: 'Vitrage', resume: 'un vitrage', series: '1236' });
  egal(listeAC(p, 10), ['B0103', '1236']);
  p.calculer({ masquer: true });
  egal([listeAC(p, 10), listeAC(p, 3)], [['1236', 'B0103'], ['1234', '1235', 'B0001', 'B0103', 'B0013', 'B0012']]);
  p.calculer({ masquer: true });
  egal([listeAC(p, 10), listeAC(p, 3)], [['1236', 'B0103'], ['1234', '1235', 'B0001', 'B0103', 'B0013', 'B0012']]);
});
test('(1.31) « Rien à commander » sur une série : seule SA saisie libre est annulée (même famille, à commander) ; une commande déjà partie ou d’une autre famille n’est pas touchée ; décochée un autre jour, la saisie libre reste annulée', () => {
  const p = planning();
  saisir(p, { fam: 'Portes', resume: 'blocs-portes', series: 'b12' });                       // ligne 2 : la saisie libre de B0012
  saisir(p, { fam: 'Quincaillerie', resume: 'paumelles', series: 'b12' });                   // ligne 3 : une autre famille, pour la même série
  saisir(p, { fam: 'Portes', resume: 'autres portes', series: 'b13' });                      // ligne 4 : la saisie libre d'une AUTRE série
  p.coller(5, { fam: 'Portes', resume: 'déjà parties', series: 'B0104', cmd: new Date(2026, 10, 10) });
  p.calculer();
  const avant = [2, 3, 4].map(i => entiere(p.cde.lignes[i]));
  egal(frapperSur(p, ligneAC(p, 'B0012'), 2, true), 'sans');
  egal([p.serie('B0012')[PORTES - 1], [1, 2, 3, 4].map(i => p.cde.lignes[i][C.annulee - 1] === true), [2, 3, 4].map(i => entiere(p.cde.lignes[i]))], ['sans', [true, false, false, false], avant]);
  egal(dits(p).filter(x => /saisie libre est annulée aussi/.test(x)).length, 1, 'un seul message d’annulation');
  // le lendemain (la marque porte la date d'hier) : décocher ne la rétablit pas, et le message dit où le faire
  const m = [];
  egal([p.ctx.cdgRetablirLibres_(p.ss, 'B0012', 'Portes', '2026-11-20', m), p.cde.lignes[1][C.annulee - 1]], [0, true]);
  assert.ok(/B0012 : sa saisie libre \(COMMANDES, ligne 2\) a été annulée un autre jour : elle reste annulée\. Pour la remettre à commander : décoche « Annulée » sur sa ligne dans COMMANDES\./.test(m.join('\n')), m.join('\n'));
  // le même jour, pour une autre série ou une autre famille : rien
  egal([p.ctx.cdgRetablirLibres_(p.ss, 'B0013', 'Portes', AUJ, []), p.ctx.cdgRetablirLibres_(p.ss, 'B0012', 'Vitrage', AUJ, []), p.cde.lignes[1][C.annulee - 1]], [0, 0, true]);
  // la nuit : la commande annulée descend tout en bas de COMMANDES, avec sa marque ; rien n'est supprimé
  const n = remplies(p);
  p.ctx.plgVerifierAtelier_(p.ss);
  const pleines = p.cde.lignes.slice(1).filter(l => l && l[C.resume - 1]);
  egal([remplies(p), pleines.map(l => l[C.resume - 1]), /^sans:2026-11-19:B0012:/.test(pleines[3][C.signal - 1])], [n, ['déjà parties', 'paumelles', 'autres portes', 'blocs-portes'], true]);
});
test('(1.31, relecture) une case cochée dans SÉRIES pendant que « Vérifier l’atelier » range SÉRIES : la commande est créée pour la série COCHÉE (retrouvée par son numéro), jamais pour celle qui a pris sa ligne', () => {
  const p = planning();
  p.calculer();
  const b12 = p.serie('B0012'); b12[4] = 'faite'; b12[p.ctx.lire('SR_C').faiteLe - 1] = new Date(2026, 10, 18);
  p.calculer();
  p.ctx.srgSuivi_ && p.ctx.plgVerifierAtelier_(p.ss);      // pose la colonne « Ordre », range une première fois
  const b13 = p.serie('B0013'); b13[4] = 'faite'; b13[p.ctx.lire('SR_C').faiteLe - 1] = new Date(2026, 10, 19);      // faite aujourd'hui : le prochain rangement la déplace
  const sr = p.ss.getSheetByName('SÉRIES'), ligne = p.series.lignes.findIndex(l => l[0] === 'B0103') + 1, avant = p.series.lignes.slice(1).map(l => l[0]);
  sr.getRange(ligne, PORTES).setValue(true);                                   // Franck coche « Portes commandées » sur B0103…
  p.g.pendantVerrou = () => { p.ctx.srgRanger_(p.ss); };                        // … pendant l'attente, SÉRIES est rangé
  p.g.journal.length = 0;
  p.ctx.onEdit({ range: sr.getRange(ligne, PORTES), source: p.ss, value: 'TRUE' });
  const apres = p.series.lignes.slice(1).map(l => l[0]);
  assert.ok(j(apres) !== j(avant) && p.series.lignes[ligne - 1][0] !== 'B0103', 'le rangement a bien déplacé la ligne cochée : ' + j([avant, apres]));
  const creees = p.cde.lignes.slice(1).filter(l => l && l[C.series - 1]).map(l => [l[C.series - 1], l[C.fam - 1], jour(l[0])]);
  egal([creees, p.serie('B0103')[PORTES - 1], p.series.lignes.slice(1).filter(l => l[0] !== 'B0103' && l[PORTES - 1] === true).length], [[['B0103', 'Portes', AUJ]], true, 0]);
  assert.ok(/B0103 : commande de portes créée/.test(dits(p).join('\n')) && !/B001[23] : commande/.test(dits(p).join('\n')), dits(p).join('\n'));
});
test('(1.31, relecture) « sans » effacé à la main dans SÉRIES le jour même (la ligne grisée n’est plus là après « Vérifier l’atelier ») : la saisie libre annulée revient aussi, et c’est dit ; un autre jour, elle reste annulée, et c’est dit', () => {
  const p = planning();
  saisir(p, { fam: 'Vitrage', resume: 'vitrages', series: 'B0103' });
  const entiere2 = entiere(p.cde.lignes[1]);
  egal(frapperSur(p, toutAC(p, 10)[0], 2, true), 'sans');
  p.ctx.plgVerifierAtelier_(p.ss);                                              // le moment calme : la ligne grisée part
  egal([grisesAC(p, 10), p.serie('B0103')[VITRAGE - 1]], [[], 'sans']);
  const sr = p.ss.getSheetByName('SÉRIES'), ligne = () => p.series.lignes.findIndex(l => l[0] === 'B0103') + 1;
  const effacer = () => { sr.getRange(ligne(), VITRAGE).setValue(''); p.g.journal.length = 0; p.ctx.onEdit({ range: sr.getRange(ligne(), VITRAGE), source: p.ss, oldValue: 'sans' }); };
  effacer();
  const libre = () => p.cde.lignes.filter(l => l && l[C.resume - 1] === 'vitrages')[0];
  egal([libre()[C.annulee - 1], libre()[C.signal - 1], entiere(libre()), listeAC(p, 10)], [false, '', entiere2, ['B0103']]);
  assert.ok(/B0103 : sa saisie libre est de nouveau à commander/.test(dits(p).join('\n')), dits(p).join('\n'));
  // un autre jour : la marque est celle d'hier → elle reste annulée, le message dit où la décocher
  egal(frapperSur(p, toutAC(p, 10)[0], 2, true), 'sans');
  libre()[C.signal - 1] = String(libre()[C.signal - 1]).replace('2026-11-19', '2026-11-18');
  effacer();
  egal(libre()[C.annulee - 1], true);
  assert.ok(/B0103 : sa saisie libre \(COMMANDES, ligne \d+\) a été annulée un autre jour : elle reste annulée\. Pour la remettre à commander : décoche « Annulée » sur sa ligne dans COMMANDES\./.test(dits(p).join('\n')), dits(p).join('\n'));
});
test('(1.31, relecture) « Rien à commander » n’annule pas une saisie libre dont « Série(s) » porte autre chose que ce seul numéro (un ancien numéro, un numéro mal tapé) ; la série placée entre-temps n’empêche pas le retour ; l’arrivée d’un ARC garde la marque', () => {
  ['B12 B13x', '24/113 B12', '1234 b12'].forEach(texte => {
    const p = planning();
    saisir(p, { fam: 'Portes', resume: 'blocs-portes', series: texte });
    egal([frapperSur(p, ligneAC(p, 'B0012'), 2, true), p.serie('B0012')[PORTES - 1], p.cde.lignes[1][C.annulee - 1] || false], ['sans', 'sans', false], texte);
    assert.ok(/B0012 : sa saisie libre porte aussi autre chose dans « Série\(s\) » \(« [^»]+ » — COMMANDES, ligne 2\) : elle n’est pas annulée\./.test(dits(p).join('\n')), texte + ' : ' + dits(p).join('\n'));
  });
  // la série est placée entre le coché et le décoché (le calcul réécrit « Besoin » de la saisie libre) : le retour marche quand même
  const p = planning();
  saisir(p, { fam: 'Portes', resume: 'blocs-portes', series: 'b13' });
  egal([frapperSur(p, ligneAC(p, 'B0013'), 2, true), p.cde.lignes[1][C.annulee - 1]], ['sans', true]);
  p.cde.lignes[1][C.besoin - 1] = '2026-S45'; p.cde.lignes[1][C.chantier - 1] = '901 LES TILLEULS (autre)';      // ce que le calcul écrit lui-même
  egal([frapperSur(p, ligneAC(p, 'B0013'), 2, false), p.cde.lignes[1][C.annulee - 1]], ['sans retiré', false]);
  // … mais « Reçu » coché entre-temps : elle reste annulée
  egal(frapperSur(p, ligneAC(p, 'B0013'), 2, true), 'sans');
  p.cde.lignes[1][C.recu - 1] = true;
  egal([frapperSur(p, ligneAC(p, 'B0013'), 2, false), p.cde.lignes[1][C.annulee - 1]], ['sans retiré', true]);
  // la marque survit à la réécriture de « Signal » par la boîte des ARC
  const B = charger(creerFaux({ classeurs: { P: { onglets: {} } }, actif: 'P' }), ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Boite.gs']);
  egal([B.btSignal_('remplacee|sans:2026-11-19:B0013:abc', { arc: '2027-S05' }), B.btSignal_('', { arc: '2027-S05' }), B.btSignal_('arc:2027-S01', { remplacee: true })],
    ['remplacee|arc:2027-S05|sans:2026-11-19:B0013:abc', 'arc:2027-S05', 'remplacee|arc:2027-S01']);
});
test('(1.31, relecture) l’ordre de COMMANDES : un texte illisible dans « Commandée le » (« mardi ») laisse la ligne avec les commandes à commander, comme son état', () => {
  const o = R.cdOrdre_([rangee({ four: 'A' }), rangee({ four: 'B', cmd: 'mardi' }), rangee({ four: 'C', cmd: new Date(2026, 10, 12) }), rangee({ four: 'D', cmd: '05/11/2026' })]);
  egal(o.ordre, [3, 2, 0, 1]);
});

// ══════════════════════════════════════════════════════════
// PLANNING 1.32 — la suite d'une série faite (« Gaines techniques » → « Vantaux GT ») : « SUITES À DONNER », en haut de À COMMANDER
// ══════════════════════════════════════════════════════════
const SUITE = 35, QUANTITES = 20;
const gaines = (numero, etat) => { const s = serie(numero, 'LES TILLEULS', 'Gaines techniques', '2026-S47', etat); while (s.length < 26) s.push(''); s[QUANTITES - 1] = '12'; s[PRECISION - 1] = 'BAT B'; return s; };
const reglagesAT = p => p.g.onglet('PLANNING', 'RÉGLAGES ATELIER');
const ajouterType = (p, nom) => { const re = reglagesAT(p); let k = 5; while ((re.lignes[k] || [])[4]) k++; while (re.lignes.length <= k) re.lignes.push([]); re.lignes[k][4] = nom; re.lignes[k][6] = nom.slice(0, 6); };
const FAITE_LE = p => p.ctx.lire('SR_C').faiteLe;
const suiteDe = (p, numero) => { const x = p.serie(numero)[SUITE - 1]; return x === undefined || x === null ? '' : x; };
// le bloc : les lignes entre la ligne 1 et le titre de PORTES (vide s'il n'y a pas de bloc)
const rangPortes = p => acLignes(p).findIndex(l => String((l || [])[0] || '').indexOf('PORTES À COMMANDER') === 0) + 1;
const blocS = p => acLignes(p).slice(1, rangPortes(p) - 1).map(l => Array.from({ length: 11 }, (_, i) => { const x = (l || [])[i]; return x === undefined || x === null ? '' : x; }));
const questions = p => blocS(p).slice(2, -1);
const ligneS = (p, numero) => acLignes(p).findIndex((l, i) => i < rangPortes(p) - 1 && (l || [])[10] === numero) + 1;
const cocherS = (p, numero, col, x) => { const ou = p.ss.getSheetByName('À COMMANDER').getRange(ligneS(p, numero), col); ou.setValue(x); return p.ctx.cdgSurEditionACommander_(p.ss, ou, AUJ, String(x).toUpperCase()); };
const ORANGE = ['#B45F06', '#FCE5CD'];
const teinteS = (p, numero) => { const i = ligneS(p, numero), a = ac_(p); return [a.textes[i + ':4'], a.fonds[i + ':4'] || null]; };
function avecGaines(options) {
  const p = planning(Object.assign({ series: SERIES().concat([gaines('B0021'), gaines('B0022')]) }, options || {}));
  p.ctx.plgVerifierAtelier_(p.ss);      // pose le réglage de la ligne 12 (les colonnes M et N existent maintenant)
  return p;
}
const QUESTION = n => [false, false, false, n + ' — LES TILLEULS — BAT B (Gaines techniques)', 'Vantaux GT — qté 12', 'faite le 19/11', '', '', '', '', n];

test('planning 1.32 — la case « Suite » se lit et s’écrit ; le réglage « Gaines techniques → Vantaux GT » : types reconnus sans la casse, un type suivant absent de la liste n’est pas inventé', () => {
  egal(R.srSuiteLue_(''), null);
  egal(R.srSuiteLue_('à demander : Vantaux GT'), { quoi: 'aDemander', vers: 'Vantaux GT', le: '' });
  egal(R.srSuiteLue_('A DEMANDER:Vantaux GT'), { quoi: 'aDemander', vers: 'Vantaux GT', le: '' });
  egal(R.srSuiteLue_('rien : Vantaux GT (18/12/2026)'), { quoi: 'rien', vers: 'Vantaux GT', le: '2026-12-18' });
  egal(R.srSuiteLue_('série prévue : Vantaux GT (18/12/2026)').quoi, 'serie');
  egal(R.srSuiteLue_('commande : Vantaux GT (18/12/2026)').quoi, 'commande');
  egal(R.srSuiteLue_('vu avec Paul').quoi, 'autre');      // une case remplie autrement : jamais redemandée
  ['aDemander', 'serie', 'commande', 'rien'].forEach(q => egal(R.srSuiteLue_(R.srSuiteTexte_(q, 'Vantaux GT', q === 'aDemander' ? '' : '2026-11-19')), { quoi: q, vers: 'Vantaux GT', le: q === 'aDemander' ? '' : '2026-11-19' }));
  const T = ['Huisseries', 'Gaines techniques', 'Vantaux GT', 'Portes intérieures / blocs-portes'];
  egal(R.srSuitesRegles_('Gaines techniques → Vantaux GT', T), { regles: [{ de: 'Gaines techniques', vers: 'Vantaux GT', inconnu: false }], problemes: [] });
  egal(R.srSuitesRegles_('gaines techniques -> vantaux gt ; Huisseries > Portes intérieures / blocs-portes', T).regles.map(x => x.de + '>' + x.vers), ['Gaines techniques>Vantaux GT', 'Huisseries>Portes intérieures / blocs-portes']);
  let r = R.srSuitesRegles_('Gaines techniques → Vantaux GT', ['Huisseries', 'Gaines techniques']);
  egal([r.regles, r.problemes.length], [[{ de: 'Gaines techniques', vers: 'Vantaux GT', inconnu: true }], 1]);
  assert.ok(/le type suivant « Vantaux GT » n’est pas dans la liste des types/.test(r.problemes[0]), r.problemes[0]);
  r = R.srSuitesRegles_('Gaines → Vantaux GT ; n’importe quoi ; Huisseries → Huisseries ; Gaines techniques → Vantaux GT ; Gaines techniques → Huisseries', T);
  egal([r.regles.map(x => x.de), r.problemes.length], [['Gaines techniques'], 4]);
  egal(R.srSuitesRegles_('', T), { regles: [], problemes: [] });
});

test('planning 1.32 — « Vérifier l’atelier » pose la colonne AI et le réglage de la ligne 12 ; sans le type « Vantaux GT » dans la liste, il le dit, et une série de gaines notée faite ne crée aucune question', () => {
  const p = planning({ series: SERIES().concat([gaines('B0021')]) });
  const r = p.ctx.plgVerifierAtelier_(p.ss).remarques.join('\n');
  egal([p.series.lignes[0][SUITE - 1], (reglagesAT(p).lignes[11] || []).slice(12, 14)], ['Suite (demandée une fois)', ['Suite d’une série faite : type → type suivant (plusieurs : séparés par ;)', 'Gaines techniques → Vantaux GT']]);
  assert.ok(/le type suivant « Vantaux GT » n’est pas dans la liste des types \(colonne E\) : ajoute-le/.test(r), r);
  // relancé : rien n'est reposé, une valeur changée par Franck est gardée
  reglagesAT(p).lignes[11][13] = 'Gaines techniques → Huisseries';
  p.ctx.plgVerifierAtelier_(p.ss);
  egal(reglagesAT(p).lignes[11][13], 'Gaines techniques → Huisseries');
  reglagesAT(p).lignes[11][13] = 'Gaines techniques → Vantaux GT';
  dansSeries(p, 'B0021', FAITE_LE(p), new Date(2026, 10, 19));
  egal([suiteDe(p, 'B0021'), blocS(p).length, p.serie('B0021')[4]], ['', 0, 'faite']);
  assert.ok(dits(p).some(t => /B0021 est faite\. Sa suite « Vantaux GT » n’est pas proposée : ce type n’est pas dans la liste des types/.test(t)), j(dits(p)));
  // une ligne 12 déjà occupée par autre chose : rien n'y est écrit, et c'est dit
  const q = planning({ series: SERIES() });
  while (reglagesAT(q).lignes.length < 12) reglagesAT(q).lignes.push([]);
  reglagesAT(q).lignes[11][12] = 'Ma note'; reglagesAT(q).lignes[11][13] = '';
  const t = q.ctx.plgVerifierAtelier_(q.ss).remarques.join('\n');
  egal(reglagesAT(q).lignes[11].slice(12, 14), ['Ma note', '']);
  assert.ok(/la ligne 12 \(colonnes M et N\) est déjà occupée \(« Ma note »\)/.test(t), t);
});

test('planning 1.32 — une série de gaines notée faite PAR FRANCK : la question est posée une fois, en haut de À COMMANDER, sans rien déplacer d’autre ; rouverte avant la réponse, elle est retirée ; une série d’un autre type, la nuit et « Vérifier l’atelier » ne posent aucune question', () => {
  const p = avecGaines();
  ajouterType(p, 'Vantaux GT');
  p.calculer();
  const avant = [listeAC(p, 3), listeAC(p, 10), bonsDe(p), plusDe(p)];
  egal([rangPortes(p), blocS(p)], [2, []]);
  // un brouillon sur la ligne « ➕ » : il doit suivre
  remplir(p, { fam: 'Quincaillerie', resume: 'Paumelles', remarque: 'en cours de frappe' });
  const brouillon = plusDe(p);
  dansSeries(p, 'B0021', FAITE_LE(p), new Date(2026, 10, 19));
  egal([suiteDe(p, 'B0021'), p.serie('B0021')[4]], ['à demander : Vantaux GT', 'faite']);
  assert.ok(dits(p).some(t => /B0021 est faite : que fait-on de la suite « Vantaux GT » \? Réponds dans l’onglet À COMMANDER, tout en haut/.test(t)), j(dits(p)));
  const b = blocS(p);
  egal([b.length, String(b[0][0]).indexOf('SUITES À DONNER — '), b[1], b[2], b[3], rangPortes(p)],
    [4, 0, ['Créer la série', 'Créer la commande', 'Rien', 'Série faite', 'Suite', 'Remarque', '', '', '', '', 'N°'], QUESTION('B0021'), ['', '', '', '', '', '', '', '', '', '', ''], 6]);
  egal(teinteS(p, 'B0021'), ORANGE);
  egal([listeAC(p, 3), listeAC(p, 10), bonsDe(p), plusDe(p)], [avant[0], avant[1], avant[2], brouillon], 'les listes et le brouillon de la ligne « ➕ » sont intacts');
  assert.ok(p.ctx.cdgLirePage_(p.ss.getSheetByName('À COMMANDER')).saine);
  // un calcul de plus n'écrit rien de plus
  const photo = j(acLignes(p)); p.calculer(); egal(j(acLignes(p)), photo);
  // une deuxième série de gaines : sa question s'ajoute sous la première
  dansSeries(p, 'B0022', FAITE_LE(p), new Date(2026, 10, 19));
  egal(questions(p), [QUESTION('B0021'), QUESTION('B0022')]);
  // rouverte avant la réponse (« Faite le » effacé) : la question est retirée ; pendant la journée sa ligne reste, grisée
  dansSeries(p, 'B0021', FAITE_LE(p), '');
  egal([suiteDe(p, 'B0021'), p.serie('B0021')[4] !== 'faite', questions(p).map(l => [l[10], l[5]])], ['', true, [['B0021', '✓ plus à demander'], ['B0022', 'faite le 19/11']]]);
  assert.ok(dits(p).some(t => /B0021 n’est plus faite : la question de sa suite est retirée/.test(t)));
  // … et renotée faite : la question revient (rien n'avait été créé), une seule fois
  dansSeries(p, 'B0021', FAITE_LE(p), new Date(2026, 10, 19));
  egal([suiteDe(p, 'B0021'), questions(p).map(l => l[10])], ['à demander : Vantaux GT', ['B0021', 'B0022']]);
  // une série d'un autre type : aucune question
  dansSeries(p, 'B0012', FAITE_LE(p), new Date(2026, 10, 19));
  egal([suiteDe(p, 'B0012'), questions(p).length], ['', 2]);
  // la nuit et « Vérifier l'atelier » : une série de gaines faite sans geste de Franck (écrite dans le registre) ne reçoit aucune question
  const s = gaines('B0023', 'faite'); s[FAITE_LE(p) - 1] = new Date(2026, 10, 18); p.series.lignes.push(s);
  p.calculer({ masquer: true }); p.ctx.plgVerifierAtelier_(p.ss);
  egal([suiteDe(p, 'B0023'), questions(p).map(l => l[10]), plusDe(p)], ['', ['B0021', 'B0022'], brouillon]);
  egal(remplies(p), 0, 'aucune commande n’a été créée');
});

test('planning 1.32 — « Rien » : noté, la ligne se grise ; décoché le jour même, la question revient ; au moment calme le bloc s’en va en entier et la page est comme avant', () => {
  const p = avecGaines();
  ajouterType(p, 'Vantaux GT'); p.calculer();
  const page0 = j(acLignes(p).filter(l => (l || []).some(x => x !== '' && x !== null && x !== undefined)).slice(1));
  dansSeries(p, 'B0021', FAITE_LE(p), new Date(2026, 10, 19));
  egal(cocherS(p, 'B0021', 3, true), 'rien noté');
  egal([suiteDe(p, 'B0021'), questions(p)[0].slice(0, 3), questions(p)[0][5], teinteS(p, 'B0021')], ['rien : Vantaux GT (19/11/2026)', [false, false, true], '✓ rien à faire', GRIS]);
  egal(cocherS(p, 'B0021', 3, false), 'rouverte');
  egal([suiteDe(p, 'B0021'), questions(p), teinteS(p, 'B0021')], ['à demander : Vantaux GT', [QUESTION('B0021')], ORANGE]);
  // deux cases cochées coup sur coup : la première compte, la deuxième ne crée rien
  egal(cocherS(p, 'B0021', 3, true), 'rien noté');
  egal(cocherS(p, 'B0021', 2, true), 'refus');
  assert.ok(dits(p).some(t => /B0021 : la suite a déjà sa réponse \(« rien : Vantaux GT \(19\/11\/2026\) »/.test(t)), j(dits(p)));
  egal([questions(p)[0].slice(0, 3), remplies(p)], [[false, false, true], 0]);
  // renotée faite après la réponse : pas de deuxième question
  dansSeries(p, 'B0021', FAITE_LE(p), ''); dansSeries(p, 'B0021', FAITE_LE(p), new Date(2026, 10, 19));
  egal(suiteDe(p, 'B0021'), 'rien : Vantaux GT (19/11/2026)');
  // le moment calme : le bloc s'en va, tout remonte
  p.calculer({ masquer: true });
  egal([rangPortes(p), blocS(p)], [2, []]);
  assert.ok(p.ctx.cdgLirePage_(p.ss.getSheetByName('À COMMANDER')).saine);
  egal(j(acLignes(p).filter(l => (l || []).some(x => x !== '' && x !== null && x !== undefined)).slice(1)), page0, 'la page est celle d’avant la question');
  // un autre jour, « Rien » ne se décoche plus tout seul : la case AI dit quoi écrire
  p.serie('B0022')[4] = 'faite'; p.serie('B0022')[SUITE - 1] = 'à demander : Vantaux GT'; p.calculer();
  cocherS(p, 'B0022', 3, true); p.serie('B0022')[SUITE - 1] = 'rien : Vantaux GT (18/11/2026)';
  egal(cocherS(p, 'B0022', 3, false), 'refus');
  egal(suiteDe(p, 'B0022'), 'rien : Vantaux GT (18/11/2026)');
});

test('planning 1.32 — « Créer la commande » : UNE saisie libre Portes dans COMMANDES (chantier, « Vantaux GT — BAT B — qté 12 », le numéro de la série), en violet dans PORTES À COMMANDER ; jamais deux ; « Créer la série » hors du planning est refusé sans rien perdre', () => {
  const p = avecGaines();
  ajouterType(p, 'Vantaux GT'); p.calculer();
  dansSeries(p, 'B0021', FAITE_LE(p), new Date(2026, 10, 19));
  // sans le programme de la prévision (cet assemblage) : la série ne peut pas être créée, la question reste, la case est décochée
  egal(cocherS(p, 'B0021', 1, true), 'refus');
  egal([suiteDe(p, 'B0021'), questions(p), p.series.lignes.length], ['à demander : Vantaux GT', [QUESTION('B0021')], 1 + SERIES().length + 2]);
  const n0 = remplies(p);
  egal(cocherS(p, 'B0021', 2, true), 'commande créée');
  const l = p.cde.lignes.filter(x => x && x[C.series - 1] === 'B0021')[0];
  egal([remplies(p), v(l, 'cmd fam chantier series resume'), suiteDe(p, 'B0021')], [n0 + 1, ['', 'Portes', '901 LES TILLEULS', 'B0021', 'Vantaux GT — BAT B — qté 12'], 'commande : Vantaux GT (19/11/2026)']);
  egal([questions(p)[0].slice(0, 3), questions(p)[0][5], teinteS(p, 'B0021')], [[false, true, false], '✓ ligne à commander créée (dans COMMANDES)', GRIS]);
  // elle est dans PORTES À COMMANDER, en violet, avec son numéro
  const libre = libresBrutes(p, 0).filter(x => x[2] === 'B0021')[0];
  assert.ok(libre, j(libresAC(p, 0)));
  egal([libre[3], teinteAC(p, libre)], ['901 LES TILLEULS — Vantaux GT — BAT B — qté 12', VIOLET]);
  // recochée, décochée, renotée faite : aucune deuxième ligne
  egal(cocherS(p, 'B0021', 2, false), 'refus');
  egal(cocherS(p, 'B0021', 2, true), 'refus');
  dansSeries(p, 'B0021', FAITE_LE(p), ''); dansSeries(p, 'B0021', FAITE_LE(p), new Date(2026, 10, 19));
  egal([remplies(p), suiteDe(p, 'B0021'), questions(p)[0].slice(0, 3)], [n0 + 1, 'commande : Vantaux GT (19/11/2026)', [false, true, false]]);
  // la réponse perdue en route (la case AI est restée « à demander ») : le deuxième geste reconnaît la ligne, il n'en crée pas d'autre
  p.serie('B0021')[SUITE - 1] = 'à demander : Vantaux GT'; p.calculer();
  egal(cocherS(p, 'B0021', 2, true), 'commande déjà là');
  egal([remplies(p), suiteDe(p, 'B0021')], [n0 + 1, 'commande : Vantaux GT (19/11/2026)']);
  // le moment calme : le bloc s'en va, la saisie libre reste dans sa liste
  p.calculer({ masquer: true });
  egal([blocS(p), libresBrutes(p, 0).filter(x => x[2] === 'B0021').length], [[], 1]);
});

test('planning 1.32 — le bloc abîmé est refait sans rien perdre ; une note à sa droite le garde ; le retour vers la 1.26 le retire ; une case qui a changé de ligne pendant la frappe ne fait rien', () => {
  const p = avecGaines();
  ajouterType(p, 'Vantaux GT'); p.calculer();
  const sh = feuilleAC(p), listes = () => [listeAC(p, 3), listeAC(p, 10), bonsDe(p), plusDe(p)];
  remplir(p, { fam: 'Quincaillerie', resume: 'Paumelles' });
  const avant = listes();
  dansSeries(p, 'B0021', FAITE_LE(p), new Date(2026, 10, 19));
  dansSeries(p, 'B0022', FAITE_LE(p), new Date(2026, 10, 19));
  // ses en-têtes supprimés, puis son titre effacé, puis une ligne glissée dedans : la page est refaite, le bloc reposé
  [() => sh.deleteRows(3, 1), () => sh.getRange(2, 1).setValue(''), () => sh.insertRowsBefore(5, 1)].forEach((casser, k) => {
    casser(); p.calculer();
    egal([questions(p), listes(), p.ctx.cdgLirePage_(sh).saine, rangPortes(p)], [[QUESTION('B0021'), QUESTION('B0022')], avant, true, 7], 'casse n° ' + (k + 1));
  });
  // la frappe arrive après un dessin qui a changé la ligne de place : la case lue ne dit pas ce qui a été tapé → rien n'est fait
  const ou = sh.getRange(ligneS(p, 'B0021'), 3);
  egal(p.ctx.cdgSurEditionACommander_(p.ss, ou, AUJ, 'TRUE'), 'calcul');
  egal(suiteDe(p, 'B0021'), 'à demander : Vantaux GT');
  // un texte tapé dans le bloc (pas une case) : remis par le calcul, aucune réponse
  sh.getRange(ligneS(p, 'B0021'), 5).setValue('autre chose');
  egal(p.ctx.cdgSurEditionACommander_(p.ss, sh.getRange(ligneS(p, 'B0021'), 5), AUJ, 'autre chose'), 'calcul');
  egal([questions(p), suiteDe(p, 'B0021')], [[QUESTION('B0021'), QUESTION('B0022')], 'à demander : Vantaux GT']);
  // une note à droite du bloc : plus de question → le bloc reste, avec « (aucune) », la note n'est pas effacée
  sh.getRange(4, 13).setValue('ma note');
  cocherS(p, 'B0021', 3, true); cocherS(p, 'B0022', 3, true);
  p.calculer({ masquer: true });
  egal([blocS(p).slice(2, -1).map(l => [l[3], l[10]]), acLignes(p)[3][12], listes()], [[['(aucune)', '—']], 'ma note', avant]);
  sh.getRange(4, 13).setValue('');
  p.calculer({ masquer: true });
  egal([blocS(p), rangPortes(p), listes()], [[], 2, avant]);
  // le retour vers la 1.26 (listes côte à côte) : le bloc est retiré d'abord, les questions restent dans SÉRIES
  const q = avecGaines();
  ajouterType(q, 'Vantaux GT'); q.calculer();
  dansSeries(q, 'B0021', FAITE_LE(q), new Date(2026, 10, 19));
  egal(questions(q).length, 1);
  const r = q.ctx.cdgDispositionAvant_(q.ss);
  egal([r.fait, acLignes(q).some(l => String((l || [])[0] || '').indexOf('SUITES À DONNER') === 0), suiteDe(q, 'B0021')], [true, false, 'à demander : Vantaux GT']);
});

// ── après la relecture indépendante de la 1.32 ──
test('planning 1.32 — un geste des listes dont la ligne vient de descendre parce que le bloc est arrivé (la frappe porte l’ancien numéro de ligne, qui tombe dans le bloc) est pris quand même', () => {
  const p = avecGaines();
  ajouterType(p, 'Vantaux GT'); p.calculer();
  const sh = feuilleAC(p), rangDe = n => acLignes(p).findIndex((l, i) => i >= rangPortes(p) && (l || [])[2] === n) + 1;
  const l12 = rangDe('B0012'), l103 = rangDe('B0103'), n0 = remplies(p);
  egal([l12, l103], [4, 5]);
  dansSeries(p, 'B0021', FAITE_LE(p), new Date(2026, 10, 19));      // le bloc arrive : 4 lignes de plus au-dessus de PORTES
  egal([rangDe('B0012'), rangDe('B0103'), ligneS(p, 'B0021')], [8, 9, 4]);
  // « Commandée » cochée sur B0012 pendant ce temps : la case est descendue avec sa ligne, la frappe arrive avec l'ancienne ligne (la question)
  sh.getRange(8, 1).setValue(true);
  p.ctx.cdgSurEditionACommander_(p.ss, sh.getRange(l12, 1), AUJ, 'TRUE');
  egal([remplies(p), p.cde.lignes.some(x => x && x[C.series - 1] === 'B0012' && x[C.cmd - 1]), suiteDe(p, 'B0021'), questions(p)], [n0 + 1, true, 'à demander : Vantaux GT', [QUESTION('B0021')]]);
  // « Rien à commander » sur B0103 : l'ancienne ligne tombe sur la ligne blanche du bloc
  sh.getRange(rangDe('B0103'), 2).setValue(true);
  p.ctx.cdgSurEditionACommander_(p.ss, sh.getRange(l103, 2), AUJ, 'TRUE');
  egal([p.serie('B0103')[9], suiteDe(p, 'B0021'), remplies(p)], ['sans', 'à demander : Vantaux GT', n0 + 1]);
});

test('planning 1.32 — plusieurs cases du bloc cochées d’un coup : rien n’est créé, elles sont décochées, un message le dit ; deux calculs qui retirent le bloc en même temps : le second ne supprime rien', () => {
  const p = avecGaines();
  ajouterType(p, 'Vantaux GT'); p.calculer();
  const sh = feuilleAC(p);
  dansSeries(p, 'B0021', FAITE_LE(p), new Date(2026, 10, 19));
  const n0 = remplies(p), nbS = p.series.lignes.length;
  sh.getRange(4, 1, 1, 3).setValues([[true, true, true]]);
  p.ctx.cdgSurEditionACommander_(p.ss, sh.getRange(4, 1, 1, 3), AUJ, undefined);
  egal([questions(p), suiteDe(p, 'B0021'), remplies(p), p.series.lignes.length], [[QUESTION('B0021')], 'à demander : Vantaux GT', n0, nbS]);
  assert.ok(dits(p).some(t => /SUITES À DONNER : coche une seule case à la fois\. Rien n’est fait\./.test(t)), j(dits(p)));
  // une série sans chantier : la commande n'est pas créée, le message dit pourquoi
  dansSeries(p, 'B0022', FAITE_LE(p), new Date(2026, 10, 19));
  p.serie('B0022')[1] = ''; p.calculer();
  egal(cocherS(p, 'B0022', 2, true), 'refus');
  assert.ok(dits(p).some(t => /B0022 n’a pas de chantier dans SÉRIES : écris-le, puis recoche\. Rien n’est créé\./.test(t)), j(dits(p)));
  egal([remplies(p), suiteDe(p, 'B0022')], [n0, 'à demander : Vantaux GT']);
  p.serie('B0022')[1] = 'LES TILLEULS';
  // la page lue AVANT (bloc présent), puis un autre calcul retire le bloc : le calcul en retard ne retire rien de plus
  remplir(p, { fam: 'Quincaillerie', resume: 'Paumelles' });
  cocherS(p, 'B0021', 3, true); cocherS(p, 'B0022', 3, true);
  const vieille = p.ctx.cdgLirePage_(sh), listes = () => [listeAC(p, 3), listeAC(p, 10), bonsDe(p), plusDe(p)], nb = () => acLignes(p).filter(l => (l || []).some(x => x !== '' && x !== null && x !== undefined)).length;
  p.calculer({ masquer: true });
  egal(blocS(p), []);
  const apres = [listes(), nb()];
  egal(p.ctx.cdgSuites_(p.ss, sh, vieille, { suites: { ouvertes: [], reponses: {} } }, true), false);
  egal([listes(), nb()], apres, 'rien n’a été supprimé une deuxième fois');
  // … et la page lue SANS bloc, puis un autre calcul le pose : le calcul en retard n'en pose pas un deuxième
  p.serie('B0021')[SUITE - 1] = 'à demander : Vantaux GT';
  const sans = p.ctx.cdgLirePage_(sh);
  p.calculer();
  egal(questions(p).map(l => l[10]), ['B0021']);
  const photo = j(acLignes(p));
  egal(p.ctx.cdgSuites_(p.ss, sh, sans, { suites: p.ctx.srSuitesVues_(p.ctx.srgRegistre_(p.ss)) }, false), false);
  egal(j(acLignes(p)), photo);
});

test('planning 1.32 — « Faite le » collé avec d’autres colonnes pose la question aussi ; avant « Vérifier l’atelier » (colonne « Suite » pas posée), un message le dit ; un type suivant qui finit par une date est refusé', () => {
  const p = avecGaines();
  ajouterType(p, 'Vantaux GT'); p.calculer();
  const se = p.ss.getSheetByName('SÉRIES'), l = p.series.lignes.findIndex(x => x && x[0] === 'B0021') + 1, etat = p.ctx.lire('SR_C').etat;
  se.getRange(l, FAITE_LE(p)).setValue(new Date(2026, 10, 19));
  p.ctx.onEdit({ range: se.getRange(l, Math.min(etat, FAITE_LE(p)), 1, Math.abs(FAITE_LE(p) - etat) + 1), source: p.ss });
  egal([suiteDe(p, 'B0021'), questions(p).map(x => x[10])], ['à demander : Vantaux GT', ['B0021']]);
  // la colonne « Suite » pas encore posée
  const q = planning({ series: SERIES().concat([gaines('B0021')]) });
  q.series.lignes[0][SUITE - 1] = '';      // comme juste après le recollage, avant « Vérifier l'atelier »
  dansSeries(q, 'B0021', FAITE_LE(q), new Date(2026, 10, 19));
  assert.ok(dits(q).some(t => /La suite d’une série faite n’est pas encore en service : lance le menu Planning Loué → Vérifier l’atelier/.test(t)), j(dits(q)));
  dansSeries(q, 'B0012', FAITE_LE(q), new Date(2026, 10, 19));
  egal(dits(q).filter(t => /pas encore en service/.test(t)).length, 1, 'une série d’un autre type : pas de message');
  const r = R.srSuitesRegles_('Gaines techniques → Vantaux (01/02/2026)', ['Gaines techniques', 'Vantaux (01/02/2026)']);
  egal([r.regles, r.problemes.length], [[], 1]);
});

// ══════════════════════════════════════════════════════════
// PLANNING 1.33 — lisibilité : une ligne sur deux sur fond pâle (CDE REÇUES, FOURNISSEURS, commandes reçues de COMMANDES)
// ══════════════════════════════════════════════════════════
test('planning 1.33 — une règle « une ligne sur deux » par onglet : la dernière de COMMANDES (les alertes passent avant), hors de la colonne « Reçu » ; relancée, rien n’est doublé ni écrit ; retirée ou devenue trop courte, elle est reposée ; les règles de Franck sont gardées', () => {
  const p = planning({ fournisseurs: true });
  const rec = p.g.onglet('PLANNING', 'CDE REÇUES'), bande = f => f.regles.filter(r => /ISODD\(ROW\(\)\)/.test(r.formule));
  const co = p.ss.getSheetByName('COMMANDES'), re = p.ss.getSheetByName('CDE REÇUES'), fo = p.ss.getSheetByName('FOURNISSEURS');
  const n = co.getMaxRows() - 1;
  egal(p.cde.regles.map(r => r.formule).slice(-2), ['=($L2="reçue")*($P2="")', '=($L2="reçue")*ISODD(ROW())']);
  egal(bande(p.cde).map(r => r.plages), [[[2, 1, n, 13], [2, 15, n, 7]]], 'toutes les colonnes de A à « Réf », sauf « Reçu » (la 14e, sur fond vert)');
  egal(bande(rec).map(r => [r.formule, r.plages]), [['=($A4<>"")*ISODD(ROW())', [[4, 1, re.getMaxRows() - 3, 11]]]]);
  egal(bande(p.four).map(r => [r.formule, r.plages]), [['=($A2<>"")*ISODD(ROW())', [[2, 1, fo.getMaxRows() - 1, 9]]]]);
  // relancée : rien de plus, aucune largeur ni aucun contenu touché
  const photo = () => j([p.cde.regles, rec.regles, p.four.regles, p.cde.largeurs, rec.largeurs, p.four.largeurs, p.four.lignes, p.cde.lignes.slice(1), rec.formules]);
  const avant = photo(), ecrits = [rec.ecritures, p.four.ecritures];
  egal(p.ctx.cdgBandes_(p.ss), []);
  p.ctx.plgVerifierAtelier_(p.ss);
  egal([photo(), rec.ecritures, p.four.ecritures], [avant, ecrits[0], ecrits[1]]);
  // une règle de Franck dans FOURNISSEURS, la règle retirée dans CDE REÇUES, une règle d'alerte ajoutée APRÈS la bande dans COMMANDES
  const perso = { formule: '=$F2="mail"', plages: [[2, 6, 10, 1]] };
  p.four.regles.unshift(perso);
  rec.regles.splice(rec.regles.indexOf(bande(rec)[0]), 1);
  p.cde.regles.push({ formule: '=$M2="autre alerte"', plages: [[2, 1, n, 21]] });
  const dit = p.ctx.cdgBandes_(p.ss);
  egal(dit.length, 1, j(dit));
  assert.ok(/Onglet CDE REÇUES : une ligne sur deux est sur fond gris très clair/.test(dit[0]), dit[0]);
  egal([p.four.regles.map(r => r.formule), bande(rec).length, p.cde.regles.map(r => r.formule).slice(-2)],
    [['=$F2="mail"', '=($A2<>"")*ISODD(ROW())'], 1, ['=$M2="autre alerte"', '=($L2="reçue")*ISODD(ROW())']]);
  // des lignes ajoutées en bas de FOURNISSEURS : la règle est étendue, sans message
  fo.insertRowsAfter(fo.getMaxRows(), 20);
  egal([p.ctx.cdgBandes_(p.ss), bande(p.four).map(r => r.plages)], [[], [[[2, 1, fo.getMaxRows() - 1, 9]]]]);
  // un onglet FOURNISSEURS qui n'est pas celui du programme (ses titres changés) : pas touché
  p.four.regles.splice(p.four.regles.indexOf(bande(p.four)[0]), 1);
  p.four.lignes[0][0] = 'Autre titre';
  egal([p.ctx.cdgBandes_(p.ss), bande(p.four).length], [[], 0]);
});

console.log(reussis + ' test(s) réussi(s)' + (process.exitCode ? ' — DES TESTS ONT ÉCHOUÉ' : ''));

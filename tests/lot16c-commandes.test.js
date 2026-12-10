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
  regles: f.regles.map(x => x.formule),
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
  serie('B0105', 'LES LILAS', 'Châssis vitrés', '2026-S46', 'faite'),
  serie('', 'LES LILAS', 'Huisseries', '2026-S48', 'à valider'),
];
// Des fournisseurs INVENTÉS (adresses en « .example », numéros de téléphone qui n'existent pas)
const FOURNISSEURS = () => [
  ['FOURNISSEUR A', 'Portes', 'M. Essai', 'commandes@fournisseur-a.example', '02 00 00 00 01', 'bon joint', '4', false, ''],
  ['FOURNISSEUR B', 'vitrages', 'Mme Essai', 'devis@fournisseur-b.example', '02 00 00 00 02', 'texte du mail', '3', false, ''],
  ['FOURNISSEUR C', 'Panneaux et chants, Bois massif', '', 'devis@fournisseur-c.example', '02 00 00 00 03', 'site', '1', true, ''],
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
  egal(R.cdSeries_('b12'), { numeros: ['B0012'], illisibles: [] });
  egal(R.cdSeries_('B0012 b13, B0144 ; B0012'), { numeros: ['B0012', 'B0013', 'B0144'], illisibles: [] });
  egal(R.cdSeries_('B0012 et stock'), { numeros: ['B0012'], illisibles: ['et', 'stock'] });
  egal(R.cdSeries_(''), { numeros: [], illisibles: [] });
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
  egal(e({ recu: true, reliquat: true, arcLe: '2026-11-10' }), 'reçue', 'la case cochée fait foi, même avec un reliquat écrit');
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
test('les formules : IFNA et non IFERROR, ni { } ni QUERY ; une série sort de « à commander » seulement pour une commande réellement partie ; planning 1.6 : plus de formule pour les semaines', () => {
  const f = R.cdFormules_();
  [f.portes, f.vitrage, f.bons, f.recevoir, f.recues, f.chantiers].forEach(t => { assert.ok(/^=IFNA\(/.test(t) && !/[{}]|QUERY|IFERROR/.test(t), t); });
  assert.ok(f.portes.indexOf("COUNTIFS('COMMANDES'!$V$2:$V;\"*|\"&'SÉRIES'!A2:A&\"|*\";'COMMANDES'!$C$2:$C;\"Portes\";'COMMANDES'!$L$2:$L;\"<>annulée\";'COMMANDES'!$L$2:$L;\"<>à commander\")=0") > -1, f.portes);
  assert.ok(f.portes.indexOf("COUNTIFS('RÉGLAGES ATELIER'!$E$6:$E$65;'SÉRIES'!C2:C;'RÉGLAGES ATELIER'!$H$6:$H$65;TRUE)>0") > -1, f.portes);
  assert.ok(f.portes.indexOf("'SÉRIES'!J2:J<>\"sans\"") > -1 && f.vitrage.indexOf("'SÉRIES'!K2:K<>\"sans\"") > -1 && f.vitrage.indexOf('$I$6:$I$65') > -1 && f.vitrage.indexOf('"Vitrage"') > -1);
  ['à valider', 'faite', 'annulée'].forEach(e => assert.ok(f.portes.indexOf("'SÉRIES'!E2:E<>\"" + e + '"') > -1, e));
  assert.ok(f.portes.indexOf("=IFNA(SORT(FILTER(CHOOSECOLS('SÉRIES'!A2:P;1;2;3;4;6;16);'SÉRIES'!A2:A<>\"\";") === 0 && /=0\);4;TRUE\);"\(aucune\)"\)$/.test(f.portes),
    'N°, Chantier, Type, Souhaitée, Prévu, Remarque ; triée par semaine souhaitée (la 4e colonne montrée) : ' + f.portes);
  // planning 1.8 (vu chez Google le 10/12/2026) : CHOOSECOLS(#N/A) rend #VALUE!, qu'IFNA laisse passer → jamais autour de FILTER ni de SORT
  [f.portes, f.vitrage, f.bons, f.recevoir, f.recues].forEach(x => assert.ok(/^=IFNA\(SORT\(FILTER\(CHOOSECOLS\(/.test(x) && !/CHOOSECOLS\((SORT|FILTER)/.test(x), x));
  egal(f.bons, "=IFNA(SORT(FILTER(CHOOSECOLS('COMMANDES'!A2:U;11;2;3;4;5;6;18;13);'COMMANDES'!L2:L=\"à commander\");1;TRUE);\"(aucune)\")");
  assert.ok(/CHOOSECOLS\('COMMANDES'!A2:U;10;11;2;3;4;5;6;8;1;12;13;17\);/.test(f.recevoir) && /\);1;TRUE\);"\(aucune\)"\)$/.test(f.recevoir) && ['reçue', 'annulée', 'à commander'].every(e => f.recevoir.indexOf('<>"' + e + '"') > -1), f.recevoir);
  assert.ok(/CHOOSECOLS\('COMMANDES'!A2:U;15;2;3;4;5;6;8;1;16;18;20\);/.test(f.recues) && /="reçue"\);1;FALSE\);"\(aucune\)"\)$/.test(f.recues), f.recues);
  egal(f.calcul, '="Dernier calcul des états : "&\'COMMANDES\'!Z1');
  egal(f.chantiers, "=IFNA(FILTER('LISTES'!A2:A&\" \"&'LISTES'!B2:B;'LISTES'!A2:A<>\"\";'LISTES'!B2:B<>\"\");\"\")");
  egal(Object.keys(f).sort(), ['bons', 'calcul', 'chantiers', 'portes', 'recevoir', 'recues', 'vitrage'], 'la formule « Cde portes / Cde vitrage » des semaines n’existe plus');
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
test('cinq onglets créés (À COMMANDER juste avant COMMANDES), les réglages, les listes de choix ; les semaines ne reçoivent plus rien à droite (planning 1.6)', () => {
  const p = planning();
  egal(p.g.noms('PLANNING').slice(-5), ['À COMMANDER', 'COMMANDES', 'CDE À RECEVOIR', 'CDE REÇUES', 'FOURNISSEURS']);
  egal(p.cde.lignes[0].slice(0, 23), p.ctx.lire('CD_TITRES'));
  egal(p.cde.lignes[0][24], 'Dernier calcul');
  assert.ok(/^19\/11\/2026 à \d\d h \d\d$/.test(p.cde.lignes[0][25]), p.cde.lignes[0][25]);
  egal([p.cde.cases['2:14'], p.cde.cases['2:19'], p.cde.cases['1000:14'], p.cde.cases['2:15']], [true, true, true, undefined], 'cases à cocher : Reçu et Annulée');
  egal(p.cde.regles.map(r => r.formule), ['=$L2="annulée"', '=$L2="reçue"', '=$M2<>""', '=$M2<>""']);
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
  egal([ac.formules['1:1'], ac.formules['4:1'], ac.formules['4:8'], ac.formules['4:15']], [f.calcul, f.portes, f.vitrage, f.bons]);
  egal(ac.lignes[2].slice(0, 6), ['N°', 'Chantier', 'Type', 'Souhaitée', 'Prévu', 'Remarque']);
  egal(ac.lignes[2].slice(14, 22), ['Besoin', 'Fournisseur', 'Famille', 'Chantier', 'Série(s)', 'Résumé', 'Bon', 'Alerte']);
  egal(p.g.onglet('PLANNING', 'CDE À RECEVOIR').formules['4:1'], f.recevoir);
  egal(p.g.onglet('PLANNING', 'CDE REÇUES').formules['4:1'], f.recues);
  egal(p.four.lignes[0], p.ctx.lire('FR_TITRES'));
  egal([p.four.cases['2:8'], p.four.validations.map(x => x.c), p.four.validations[0].v.liste], [true, [6], ['bon joint', 'texte du mail', 'site', 'devis signé']]);
  // planning 1.6 : ni « Cde portes / Cde vitrage » ni aucune autre zone à droite des semaines (le signal « matériel » est dans PRÉVISION ATELIER)
  ['2026-S47', '2026-S48'].forEach(nom => egal(aDroite(p.sem(nom)), RIEN_A_DROITE, nom + ' : rien au-delà de la colonne H'));
  assert.ok(!/posées à droite|semaine\(s\)/.test(p.bilan.faits.join('\n')), 'le bilan ne parle plus des semaines : ' + p.bilan.faits.join('\n'));
  assert.ok(p.series.regles.some(r => r.formule === '=LEFT(J2)="⚠"'), j(p.series.regles.map(r => r.formule)));
  egal([p.bilan.cree, p.bilan.aCommander], [true, { Portes: ['B0012', 'B0013', 'B0103'], Vitrage: ['B0103'] }]);
  assert.ok(/Premier calcul fait : à commander — portes : B0012, B0013, B0103 ; vitrages : B0103\./.test(p.bilan.faits.join('\n')), p.bilan.faits.join('\n'));
});
test('relancée : rien n’est touché (aucune écriture hors de l’heure du calcul, règles et listes de choix non doublées, réglages gardés)', () => {
  const p = planning({ fournisseurs: true }), re = p.g.onglet('PLANNING', 'RÉGLAGES ATELIER'), huisseries = re.lignes.filter(x => x[4] === 'Huisseries')[0];
  huisseries[7] = false; re.lignes[5][13] = 6; re.lignes[5][10] = 'Blocs-portes';   // Franck a décoché, changé le délai, renommé une famille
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
  egal(q.serie('B0012')[9], '');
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
  egal(p.serie('B0012')[9], '▸ ARC reçu S02', 'le rappel dans SÉRIES');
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
  egal([r.aCommander.Portes, r.bilan.bons, p.serie('B0012')[9]], [['B0012', 'B0013', 'B0103'], 1, '▸ bon prêt, pas parti']);
  p.taper(2, 'cmd', 'a');
  r = p.calculer();
  egal([r.aCommander.Portes, r.bilan.bons, p.serie('B0012')[9]], [['B0013', 'B0103'], 0, '▸ commandée']);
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
  egal(p.serie('B0012')[9], '▸ reçue');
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
  l = p.cde.lignes[2];
  egal([jour(l[0]), jour(l[C.recueLe - 1])].concat(v(l, 'series liv etat alerte')), ['2026-11-16', '2026-11-18', 'B0013', '2026-S51', 'ARC reçu', 'après le besoin']);
  l = p.taper(3, 'bl', 'BL 778');                               // une frappe dans une AUTRE colonne ne l'efface pas non plus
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
  assert.ok(r.remarques.some(x => /ligne 6 : la date « Commandée le » n’est pas lisible/.test(x)), j(r.remarques));
  assert.ok(r.remarques.some(x => /ligne 9 : un n° de commande du fournisseur, mais pas de date « Commandée le »/.test(x)), j(r.remarques));
  egal([p.serie('B0012')[9], p.serie('B0013')[9], p.serie('B0103')[9], p.serie('B0103')[10]], ['▸ ARC manquant', '▸ commandée', '▸ en retard S46', '▸ semaine à vérifier']);
});
test('un reliquat : « reçue partiellement » tant que « Reçu » n’est pas coché ; « 0 » ou « RAS » dans Reliquat ne compte pas', () => {
  const p = planning();
  p.coller(2, { four: 'FOURNISSEUR C', fam: 'Panneaux et chants', cmd: new Date(2026, 10, 2), liv: '2026-S49', reliquat: '5 panneaux' });
  p.coller(3, { four: 'FOURNISSEUR C', fam: 'Panneaux et chants', cmd: new Date(2026, 10, 2), liv: '2026-S49', reliquat: 'RAS' });
  p.calculer();
  egal([v(p.cde.lignes[1], 'etat alerte'), v(p.cde.lignes[2], 'etat alerte')], [['reçue partiellement', ''], ['ARC reçu', '']]);
  const l = p.taper(2, 'recu', true);
  egal(v(l, 'etat reliquat'), ['reçue', '5 panneaux'], 'la case cochée fait foi ; le texte du reliquat n’est pas effacé');
});
test('une commande annulée : la ligne reste, la série redevient « à commander », son rappel s’efface', () => {
  const p = planning();
  p.taper(2, 'series', 'B0012'); p.taper(2, 'cmd', 'a');
  egal(p.serie('B0012')[9], '▸ commandée');
  const l = p.taper(2, 'annulee', true);
  egal(v(l, 'series etat alerte'), ['B0012', 'annulée', '']);
  egal(p.serie('B0012')[9], '');
  egal(p.calculer().aCommander.Portes, ['B0012', 'B0013', 'B0103']);
  p.taper(3, 'series', 'B0012'); p.taper(3, 'cmd', 'a');          // recommandée ailleurs
  egal(p.serie('B0012')[9], '▸ commandée');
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
  egal([v(p.cde.lignes[1], 'etat alerte'), v(p.cde.lignes[2], 'etat alerte'), p.serie('B0012')[9]], [['reçue', ''], ['commandée', 'ARC manquant'], '▸ ARC manquant']);
  p.sh.getRange(3, 1, 1, 11).clearContent(); p.ctx.onEdit({ range: p.sh.getRange(3, 1, 1, 11), source: p.ss });
  egal([v(p.cde.lignes[2], 'etat alerte cles'), p.serie('B0012')[9]], [['', '', ''], '▸ reçue']);
});
test('un numéro illisible ou inconnu, un type sans règle : rien n’est bloqué, tout est dit', () => {
  const p = planning({ series: SERIES().concat([serie('B0109', 'LES LILAS', 'Verrière sur mesure', '2026-S50')]) });
  const l = p.taper(2, 'series', 'B0012 et b99');
  egal(v(l, 'series cles chantier'), ['B0012 B0099 et', '|B0012|B0099|', '901 LES TILLEULS']);
  const r = p.calculer();
  assert.ok(r.remarques.some(x => /ligne 2 : « et » n’est pas un numéro de série/.test(x)), j(r.remarques));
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
  egal(p.serie('B0012')[9], '▸ ARC reçu S02');
  p.placer('2026-S48', 'Luc B.', 1, 'B0012');                    // mardi 24/11 : avant la livraison (S02 de 2027)
  egal([p.serie('B0012')[4], p.serie('B0012')[17], p.serie('B0012')[9]], ['planifiée', '|2026-S48|', '⚠ ARC reçu S02']);
  p.taper(2, 'liv', '47');                                      // l'ARC est corrigé : livraison cette semaine
  egal(p.serie('B0012')[9], '▸ ARC reçu S47');
  p.taper(2, 'liv', '46');                                      // en retard, et la série est placée
  egal([v(p.cde.lignes[1], 'etat alerte'), p.serie('B0012')[9]], [['ARC reçu', 'en retard'], '⚠ en retard S46']);
  p.taper(2, 'recu', true);
  egal(p.serie('B0012')[9], '▸ reçue');
});
test('une commande reçue (ou annulée) depuis 15 jours est masquée, jamais supprimée ; « Afficher toutes les commandes » la remontre', () => {
  const p = planning();
  p.coller(2, { series: 'B0012', fam: 'Portes', num: '4500123', cmd: new Date(2026, 9, 5), liv: '44', recu: true, recueLe: new Date(2026, 10, 4) });   // reçue le 04/11 : 15 jours
  p.coller(3, { series: 'B0013', fam: 'Portes', num: '4500124', cmd: new Date(2026, 9, 5), liv: '45', recu: true, recueLe: new Date(2026, 10, 5) });   // 14 jours
  p.coller(4, { series: 'B0103', fam: 'Portes', num: '4500125', cmd: new Date(2026, 9, 5), annulee: true });                                           // annulée, commandée le 05/10
  p.coller(5, { four: 'FOURNISSEUR C', resume: 'bon refait', annulee: true });                                                                       // annulée sans être jamais partie
  p.coller(6, { four: 'FOURNISSEUR C', resume: 'annulée hier', cmd: new Date(2026, 10, 18), annulee: true });
  egal(p.calculer().masquees, 3);
  egal(p.cde.masquees, {}, 'une frappe ne masque rien');
  p.ctx.plgVerifierAtelier_(p.ss);
  egal(p.cde.masquees, { 2: true, 4: true, 5: true });
  egal(p.cde.lignes.slice(1, 4).map(l => v(l, 'num')[0]), ['4500123', '4500124', '4500125'], 'aucune ligne supprimée ni déplacée');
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
  egal([v(p.cde.lignes[1], 'series four etat'), v(p.cde.lignes[2], 'series etat'), p.serie('B0012')[9]], [['B0012', 'FOURNISSEUR B', 'commandée'], ['B0013', 'commandée'], '▸ commandée']);
  // quelqu'un tape sans arrêt (à chaque passage) : sa ligne n'est pas écrite, c'est dit, rien n'est masqué ; le calcul suivant rattrape
  const q = planning();
  q.coller(2, { series: 'b12', four: 'FOURNISSEUR A', cmd: new Date(2026, 10, 16) });
  q.coller(3, { series: 'b13', four: 'FOURNISSEUR A', cmd: new Date(2026, 10, 16) });
  const vraiQ = q.ctx.cdCalculer_;
  let k = 0;
  q.ctx.cdCalculer_ = (...a) => { const x = vraiQ(...a); q.cde.lignes[1][C.resume - 1] = 'frappe ' + (++k); return x; };
  r = q.calculer();
  egal([r.sautees, /1 ligne\(s\) n’ont pas été écrites/.test(r.remarques.join(' '))], [1, true], j(r.remarques));
  egal([v(q.cde.lignes[1], 'series etat'), v(q.cde.lignes[2], 'series etat'), q.serie('B0012')[9]], [['b12', ''], ['B0013', 'commandée'], '']);
  q.ctx.cdCalculer_ = vraiQ;
  q.calculer();
  egal([v(q.cde.lignes[1], 'series resume etat'), q.serie('B0012')[9]], [['B0012', 'frappe 2', 'commandée'], '▸ commandée']);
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
  egal([v(p.cde.lignes[1], 'alerte'), p.serie('B0012')[9]], [['en retard'], '▸ en retard S47']);
  assert.ok(/^21\/11\/2026 à /.test(p.cde.lignes[0][25]), p.cde.lignes[0][25]);
});
test('« Vérifier l’atelier » : dit chaque alerte, repose une formule effacée, compare la liste affichée à son calcul, relit FOURNISSEURS', () => {
  const p = planning({ fournisseurs: true }), ac = p.g.onglet('PLANNING', 'À COMMANDER'), f = p.ctx.cdFormules_(), re = p.g.onglet('PLANNING', 'RÉGLAGES ATELIER');
  p.four.lignes[4] = ['fournisseur a', 'Portes', '', '', '', '', '', false, ''];
  p.coller(2, { series: 'B0012', fam: 'Portes', four: 'FOURNISSEUR A', cmd: new Date(2026, 10, 12) });
  p.coller(3, { series: 'B0103', fam: 'Portes', four: 'FOURNISSEUR A', cmd: new Date(2026, 10, 2), liv: '46' });
  p.coller(4, { four: 'FOURNISSEUR C', fam: 'Bois massif', besoin: '2026-S48', resume: 'chêne 27 mm' });
  // ce que Google afficherait : la bonne liste pour les portes, une liste fausse pour les vitrages
  ac.affiches['4:1'] = 'B0013'; ac.affiches['4:8'] = '(aucune)';
  p.g.onglet('PLANNING', 'CDE REÇUES').lignes[3][0] = 'texte tapé par erreur';
  re.lignes[5][15] = 'effacée par erreur';
  let r = p.ctx.plgVerifierAtelier_(p.ss);
  assert.ok(/Commandes : 3 ligne\(s\), \d+ cellule\(s\) mise\(s\) à jour, 0 ligne\(s\) ancienne\(s\) masquée\(s\)\. À commander — portes : B0013 ; vitrages : B0103 ; bons prêts, pas partis : 1\./.test(r.message), r.message);
  const t = r.remarques.join('\n');
  assert.ok(/1 commande\(s\) en retard : FOURNISSEUR A, ligne 3\./.test(t) && /1 commande\(s\) sans ARC depuis 5 jours : FOURNISSEUR A, ligne 2\./.test(t)
    && /1 commande\(s\) prête\(s\) mais pas partie\(s\), alors que le besoin approche : FOURNISSEUR C, ligne 4\./.test(t), t);
  assert.ok(/À COMMANDER \(vitrage\) n’affiche pas la même liste que le calcul\. D’après le calcul, à commander : B0103\./.test(t), t);
  assert.ok(!/À COMMANDER \(portes\)/.test(t), t);
  assert.ok(/Onglet CDE REÇUES : une formule avait été effacée ou cassée ; elle est remise/.test(t), t);
  assert.ok(/FOURNISSEURS, ligne 5 : « fournisseur a » est déjà écrit ligne 2/.test(t), t);
  assert.ok(/RÉGLAGES ATELIER : la formule de la liste des chantiers avait été effacée ; elle est remise\./.test(t), t);
  egal([p.g.onglet('PLANNING', 'CDE REÇUES').formules['4:1'], re.lignes[5][15]], [f.recues, f.chantiers]);
  ac.affiches['4:1'] = '#REF!';
  r = p.ctx.plgVerifierAtelier_(p.ss);
  assert.ok(/Onglet À COMMANDER : une formule affiche une erreur \(#REF!\)\. D’après le calcul, à commander : B0013\./.test(r.remarques.join('\n')), r.remarques.join('\n'));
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
  p.coller(2, { series: 'b12', four: 'fournisseur a', num: '4500123', cmd: new Date(2026, 9, 5), liv: '44', recu: true, recueLe: new Date(2026, 10, 2) });
  p.coller(3, { series: 'B0013', four: 'FOURNISSEUR A', num: '4500124', cmd: new Date(2026, 10, 2), liv: '46' });
  const bilan = p.ctx.pubNuit_();
  assert.ok(/commandes d’atelier : \d+ cellule\(s\), 1 masquée\(s\)/.test(bilan), bilan);
  egal([v(p.cde.lignes[1], 'series four fam etat'), v(p.cde.lignes[2], 'etat alerte')], [['B0012', 'FOURNISSEUR A', 'Portes', 'reçue'], ['ARC reçu', 'en retard']]);
  egal(p.cde.masquees, { 2: true });
  const sans = planning({ fichiers: ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'Affiche.gs', 'Publication.gs'], sansCommandes: true, sansSemaines: true });
  sans.g.proprietes.PLANNING_ID = 'PLANNING';
  assert.ok(/commandes d’atelier : pas installées/.test(sans.ctx.pubNuit_()));
});
test('aucun programme ne déplace ni ne supprime une ligne, n’efface une date hors du décochage de « Reçu », ni n’envoie quoi que ce soit', () => {
  const code = ['Commandes.gs', 'Fournisseurs.gs'].map(f => fs.readFileSync(path.join(__dirname, '..', 'planning', f), 'utf8').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n')).join('\n');
  ['deleteRow', 'deleteRows', '.sort(', 'moveRows', 'deleteSheet', '.clear()', 'MailApp', 'GmailApp', 'UrlFetchApp', 'DriveApp', 'mailto:'].forEach(m => {
    if (m === '.sort(') { assert.ok(!/getRange\([^)]*\)\.sort\(/.test(code), 'tri d’une plage'); return; }
    assert.ok(code.indexOf(m) < 0, m + ' ne doit pas être dans le suivi des commandes');
  });
  egal((code.match(/clearContent\(/g) || []).length, 1, 'un seul effacement : la date de réception, au décochage direct');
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
  egal(p.g.noms('PLANNING').slice(-4), ['À COMMANDER', 'COMMANDES', 'CDE À RECEVOIR', 'CDE REÇUES']);
  egal(v(p.taper(2, 'series', 'b12'), 'series etat'), ['B0012', 'à commander']);
});

console.log(reussis + ' test(s) réussi(s)' + (process.exitCode ? ' — DES TESTS ONT ÉCHOUÉ' : ''));

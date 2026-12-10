// Tests du planning 1.3 — LE RANGEMENT DES ONGLETS ET L'ONGLET ACCUEIL (planning/Onglets.gs) :
//   node tests/lot18-onglets.test.js
// Contre le faux Google (aucune connexion). Tous les noms sont inventés.
// Les deux commandes du menu passent par plgCommande_ (Planning.gs) : ici, une doublure minimale, pour ne dépendre que de Onglets.gs.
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
  catch (e) { console.log('  ✗ ' + nom + '\n    ' + String(e.stack || e.message).split('\n').slice(0, 10).join('\n    ')); process.exitCode = 1; }
}
const FICHIERS = ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Onglets.gs'];
const MERCREDI = '2026-12-09';          // semaine 2026-S50 (lundi 07/12/2026)
// Un classeur comme celui de Franck avant le premier rangement : les semaines d'abord, puis tout dans l'ordre des installations
const AVANT = ['2026-S52', '2026-S51', '2026-S50', '2026-S49', '2026-S48', '2026-S47', 'LISTES', 'SALARIÉS', 'AFFICHE A3', 'APPLI', 'HISTORIQUE', 'ABSENCES',
  'SÉRIES', 'SÉRIES FAITES', 'RÉGLAGES ATELIER', 'COMMANDES', 'À COMMANDER', 'CDE À RECEVOIR', 'CDE REÇUES', 'FOURNISSEURS', 'Mes notes'];
const VISIBLES = ['ACCUEIL', '2026-S50', '2026-S51', 'SÉRIES', 'COMMANDES', 'À COMMANDER', 'AFFICHE A3', '2026-S52', '2026-S49', 'CDE À RECEVOIR', 'CDE REÇUES', 'FOURNISSEURS', 'SÉRIES FAITES', 'Mes notes'];
const CACHES = ['2026-S48', '2026-S47', 'LISTES', 'SALARIÉS', 'APPLI', 'HISTORIQUE', 'ABSENCES', 'RÉGLAGES ATELIER'];
const BLEU = '#3D85C6', ORANGE = '#E69138', GRIS = '#999999';

function R() { return charger(creerFaux({}), FICHIERS); }
function monde(noms) {
  const onglets = {};
  (noms || AVANT).forEach(n => { onglets[n] = [['contenu de ' + n]]; });
  const g = creerFaux({ classeurs: { PLANNING: { nom: 'Planning Loué', onglets: onglets } }, actif: 'PLANNING' });
  const ctx = charger(g, FICHIERS), ss = g.classeurs.PLANNING.api, c = g.classeurs.PLANNING;
  // Doublure de Planning.gs : la commande est lancée telle quelle, « aujourd'hui » est le mercredi des tests
  ctx.plgCommande_ = (nom, f) => f(ss, g.contexte.SpreadsheetApp.getUi());
  ctx.plgAujourdhui_ = () => m.aujourdhui;
  const m = { g: g, ctx: ctx, ss: ss, c: c, aujourdhui: MERCREDI,
    noms: () => g.noms('PLANNING'),
    caches: () => c.onglets.filter(o => o.cache).map(o => o.nom),
    couleur: n => g.onglet('PLANNING', n).couleur || '',
    ecritures: () => c.onglets.reduce((n, f) => n + f.ecritures, 0),
    gestes: () => [c.deplacements || 0, c.onglets.reduce((n, f) => n + (f.masquages || 0), 0), c.onglets.reduce((n, f) => n + (f.colorations || 0), 0)],
    accueil: () => { const f = g.onglet('PLANNING', 'ACCUEIL'); return f.lignes.map((l, i) => [l[0] || '', l[1] || '', (f.liens || {})[(i + 1) + ':1'] || '']).filter(l => l[0]); } };
  return m;
}
const etat = (noms, caches) => noms.map(n => ({ nom: n, cache: (caches || []).indexOf(n) > -1 }));

console.log('Planning 1.3 — les règles : l’ordre, les onglets masqués, les couleurs');
test('l’ordre voulu : ACCUEIL, semaine en cours, semaine suivante, SÉRIES, COMMANDES, À COMMANDER, AFFICHE A3, puis le reste', () => {
  const r = R(), p = r.ogPlan_(etat(['ACCUEIL'].concat(AVANT)), MERCREDI);
  egal(p.visibles, VISIBLES);
  egal(p.ordre, VISIBLES.concat(CACHES), 'les onglets masqués restent derrière, dans leur ordre actuel');
  egal([p.courante, p.suivante, p.derniere], ['2026-S50', '2026-S51', '2026-S49']);
});
test('masqués : les onglets techniques et les semaines passées depuis plus d’une semaine ; la semaine dernière reste affichée', () => {
  const r = R(), p = r.ogPlan_(etat(AVANT), MERCREDI);
  egal(p.masquer, ['2026-S48', '2026-S47', 'LISTES', 'SALARIÉS', 'APPLI', 'HISTORIQUE', 'ABSENCES', 'RÉGLAGES ATELIER']);
  assert.ok(p.visibles.indexOf('2026-S49') > -1 && p.visibles.indexOf('Mes notes') > -1, 'un onglet inconnu n’est jamais masqué');
  // le lundi suivant, la semaine 49 passe à son tour derrière
  egal(r.ogPlan_(etat(AVANT), '2026-12-14').masquer.slice(0, 3), ['2026-S49', '2026-S48', '2026-S47']);
  // un dimanche compte encore dans sa semaine
  egal(r.ogPlan_(etat(AVANT), '2026-12-13').courante, '2026-S50');
});
test('un onglet déjà masqué (par le programme ou à la main) reste masqué : il n’est ni réaffiché, ni compté dans l’ordre des visibles', () => {
  const r = R(), p = r.ogPlan_(etat(AVANT, ['AFFICHE A3', 'LISTES', '2026-S51']), MERCREDI);
  assert.ok(p.visibles.indexOf('AFFICHE A3') < 0 && p.visibles.indexOf('2026-S51') < 0);
  assert.ok(p.masquer.indexOf('LISTES') < 0 && p.masquer.indexOf('AFFICHE A3') < 0, 'rien à masquer deux fois');
  egal(p.suivante, '', 'la semaine suivante est masquée à la main : pas de lien vers elle');
  egal(p.visibles.slice(0, 4), ['2026-S50', 'SÉRIES', 'COMMANDES', 'À COMMANDER']);
});
test('la semaine en cours n’existe pas encore : les autres onglets gardent leur ordre ; un nom qui ressemble à une semaine sans en être une est un onglet inconnu', () => {
  const r = R(), p = r.ogPlan_(etat(['2026-S51', 'SÉRIES', '2026-S49', '2026-S99', 'Semaine 50']), MERCREDI);
  egal(p.visibles, ['2026-S51', 'SÉRIES', '2026-S49', '2026-S99', 'Semaine 50']);
  egal([p.courante, p.masquer, Object.keys(p.couleurs)], ['', [], ['2026-S51', 'SÉRIES', '2026-S49']]);
});
test('le passage d’une année à l’autre : en semaine 1 de 2027, la semaine 53 de 2026 est « la semaine dernière »', () => {
  const r = R(), p = r.ogPlan_(etat(['2026-S52', '2026-S53', '2027-S01', '2027-S02', '2027-S03']), '2027-01-06');
  egal([p.courante, p.suivante, p.derniere, p.masquer], ['2027-S01', '2027-S02', '2026-S53', ['2026-S52']]);
  egal(p.visibles, ['2027-S01', '2027-S02', '2027-S03', '2026-S53']);
});
test('une couleur par famille : planning en bleu, atelier et commandes en orange, technique en gris ; un onglet inconnu n’est pas coloré', () => {
  const r = R(), c = r.ogPlan_(etat(['ACCUEIL'].concat(AVANT)), MERCREDI).couleurs;
  egal(['ACCUEIL', '2026-S50', '2026-S47', 'AFFICHE A3'].map(n => c[n]), [BLEU, BLEU, BLEU, BLEU]);
  egal(['SÉRIES', 'SÉRIES FAITES', 'COMMANDES', 'À COMMANDER', 'CDE À RECEVOIR', 'CDE REÇUES', 'FOURNISSEURS'].map(n => c[n]), Array(7).fill(ORANGE));
  egal(['LISTES', 'SALARIÉS', 'APPLI', 'HISTORIQUE', 'ABSENCES', 'RÉGLAGES ATELIER'].map(n => c[n]), Array(6).fill(GRIS));
  egal(c['Mes notes'], undefined);
  egal(r.ogFamille_('ANCIENNES SÉRIES'), 'atelier');
});
test('les déplacements : le moins possible (ce qui est déjà rangé ne bouge pas), jamais un onglet qui n’est pas à ranger', () => {
  const r = R(), jouer = (ordre, gestes) => { const l = ordre.slice(); gestes.forEach(d => { l.splice(l.indexOf(d.nom), 1); l.splice(d.position - 1, 0, d.nom); }); return l; };
  egal(r.ogDeplacements_(['a', 'b', 'c'], ['a', 'b', 'c']), []);
  egal(r.ogDeplacements_(['b', 'c', 'd', 'a'], ['a', 'b', 'c', 'd']), [{ nom: 'a', position: 1 }], 'un seul onglet bouge, pas trois');
  egal(r.ogDeplacements_(['a', 'x', 'b', 'c'], ['b', 'c', 'a']), [{ nom: 'a', position: 4 }], 'vers la droite : la place d’arrivée, tous les onglets comptés');
  // un onglet masqué à la main (« m ») au milieu : il n'est pas déplacé, les autres se rangent autour
  const ordre = ['d', 'm', 'c', 'b', 'a'], gestes = r.ogDeplacements_(ordre, ['a', 'b', 'c', 'd']);
  egal([gestes.length, gestes.some(d => d.nom === 'm'), jouer(ordre, gestes).filter(n => n !== 'm')], [3, false, ['a', 'b', 'c', 'd']]);
  // le classeur des tests : après les déplacements, tout est dans l'ordre voulu
  const depart = ['ACCUEIL'].concat(AVANT), p = r.ogPlan_(etat(depart), MERCREDI), g = r.ogDeplacements_(depart, p.visibles.concat(p.masquer));
  egal(jouer(depart, g), VISIBLES.concat(CACHES));
  assert.ok(g.every(d => d.position >= 1 && d.position <= depart.length));
});
test('la page d’accueil : un lien par onglet affiché que le programme connaît, dans l’ordre des onglets', () => {
  const r = R(), l = r.ogAccueil_(r.ogPlan_(etat(['ACCUEIL'].concat(AVANT)), MERCREDI));
  egal(l.map(x => x.texte), ['Semaine en cours : 2026-S50', 'Semaine suivante : 2026-S51', 'SÉRIES', 'COMMANDES', 'À COMMANDER', 'AFFICHE A3', 'Semaine 2026-S52',
    'Semaine dernière : 2026-S49', 'CDE À RECEVOIR', 'CDE REÇUES', 'FOURNISSEURS', 'SÉRIES FAITES']);
  assert.ok(/^Semaine 50/.test(l[0].quoi) && /07/.test(l[0].quoi) && /commander/.test(l[4].quoi), j(l.slice(0, 5)));
  assert.ok(l.every(x => x.onglet !== 'Mes notes' && x.onglet !== 'LISTES'), 'ni onglet inconnu, ni onglet masqué');
});

console.log('\nPlanning 1.3 — dans le Sheet : le rangement');
test('premier rangement : ACCUEIL est créé en tête, l’ordre est remis, les onglets techniques et les vieilles semaines sont masqués, les couleurs posées', () => {
  const m = monde(), r = m.ctx.oggRanger_(m.ss, MERCREDI);
  egal(m.noms(), VISIBLES.concat(CACHES));
  egal(m.caches(), CACHES);
  egal([r.ok, r.accueil, r.masques, r.remarques], [true, 'créé', 8, []]);
  egal(r.colores, AVANT.length, 'tous les onglets connus (21 moins « Mes notes », plus ACCUEIL)');
  egal(['ACCUEIL', '2026-S50', 'SÉRIES', 'COMMANDES', 'LISTES', 'Mes notes'].map(m.couleur), [BLEU, BLEU, ORANGE, ORANGE, GRIS, '']);
  egal(m.noms().length, AVANT.length + 1, 'rien n’est supprimé');
  egal(m.g.onglet('PLANNING', 'LISTES').lignes, [['contenu de LISTES']], 'le contenu d’un onglet masqué n’est pas touché');
});
test('la page d’accueil écrite : chaque nom est un lien vers son onglet (#gid=…), sans adresse du classeur', () => {
  const m = monde();
  m.ctx.oggRanger_(m.ss, MERCREDI);
  const a = m.accueil(), gid = n => '#gid=' + m.g.onglet('PLANNING', n).id;
  egal(a[0][0], 'PLANNING LOUÉ — ACCUEIL');
  egal(a.slice(2, 6).map(l => [l[0], l[2]]), [['Semaine en cours : 2026-S50', gid('2026-S50')], ['Semaine suivante : 2026-S51', gid('2026-S51')], ['SÉRIES', gid('SÉRIES')], ['COMMANDES', gid('COMMANDES')]]);
  egal(a.filter(l => l[2]).length, 12);
  assert.ok(/Afficher les onglets cachés/.test(a[a.length - 1][0]), a[a.length - 1][0]);
  assert.ok(!/docs\.google\.com/.test(j(m.g.onglet('PLANNING', 'ACCUEIL').lignes) + j(m.g.onglet('PLANNING', 'ACCUEIL').liens)));
});
test('relancé sans changement : aucun onglet déplacé, masqué ou coloré, aucune écriture', () => {
  const m = monde();
  m.ctx.oggRanger_(m.ss, MERCREDI);
  const gestes = m.gestes(), ecritures = m.ecritures();
  const r = m.ctx.oggRanger_(m.ss, MERCREDI);
  egal([r.deplaces, r.masques, r.colores, r.accueil, r.remarques], [0, 0, 0, '', []]);
  egal([m.gestes(), m.ecritures()], [gestes, ecritures]);
  egal(m.ctx.ogTexte_(r), 'rien à changer');
});
test('une nouvelle semaine commence : la semaine d’avant passe derrière, la suivante devient « en cours », l’accueil suit ; rien d’autre ne bouge', () => {
  const m = monde();
  m.ctx.oggRanger_(m.ss, MERCREDI);
  const r = m.ctx.oggRanger_(m.ss, '2026-12-14');          // lundi de la semaine 51
  egal(m.noms().slice(0, 9), ['ACCUEIL', '2026-S51', '2026-S52', 'SÉRIES', 'COMMANDES', 'À COMMANDER', 'AFFICHE A3', '2026-S50', 'CDE À RECEVOIR']);
  egal(m.caches().slice().sort(), CACHES.concat(['2026-S49']).sort());
  egal([r.masques, r.colores, r.accueil, r.remarques], [1, 0, 'mis à jour', []]);
  egal(r.deplaces, 3, 'trois onglets bougent : la semaine 52 avance, la semaine 50 recule, la semaine 49 part au fond');
  egal(m.noms().slice(12, 14), ['Mes notes', '2026-S49']);
  egal(m.accueil().slice(2, 4).map(l => l[0]), ['Semaine en cours : 2026-S51', 'Semaine suivante : 2026-S52']);
  egal(m.accueil().filter(l => /2026-S49/.test(l[0])).length, 0, 'plus de lien vers une semaine masquée');
});
test('« Créer la semaine suivante » : la nouvelle semaine prend sa place, et celui qui l’a créée reste dessus', () => {
  const m = monde(AVANT.filter(n => n !== '2026-S51'));
  m.ctx.oggRanger_(m.ss, MERCREDI);
  const sh = m.ss.insertSheet('2026-S51', m.ss.getSheetByName('2026-S50').getIndex());
  m.ss.setActiveSheet(sh);
  const r = m.ctx.oggRanger_(m.ss, MERCREDI, { actif: '2026-S51' });
  egal(m.noms().slice(0, 4), ['ACCUEIL', '2026-S50', '2026-S51', 'SÉRIES']);
  egal([m.ss.getActiveSheet().getName(), m.couleur('2026-S51'), r.remarques], ['2026-S51', BLEU, []]);
});
test('l’onglet ouvert par celui qui lance le rangement n’est pas masqué sous ses yeux, et il reste ouvert ; il est masqué au rangement suivant', () => {
  const m = monde();
  m.ss.setActiveSheet(m.ss.getSheetByName('LISTES'));
  const r = m.ctx.oggRanger_(m.ss, MERCREDI, { actif: 'LISTES' });
  egal([m.caches().indexOf('LISTES'), m.ss.getActiveSheet().getName(), r.masques], [-1, 'LISTES', 7]);
  assert.ok(r.remarques.length === 1 && /« LISTES » reste affiché : c’est l’onglet ouvert/.test(r.remarques[0]), j(r.remarques));
  m.ctx.oggRanger_(m.ss, MERCREDI);                        // la nuit : personne n'est dessus
  assert.ok(m.caches().indexOf('LISTES') > -1);
});
test('jamais le dernier onglet affiché ; un classeur sans semaine n’est pas touché', () => {
  const m = monde(['2026-S40', 'LISTES']);
  m.g.onglet('PLANNING', 'LISTES').cache = true;
  const r0 = m.ctx.oggRanger_(m.ss, MERCREDI);             // ACCUEIL est créé : la vieille semaine peut être masquée
  egal([m.noms(), m.caches(), r0.remarques], [['ACCUEIL', '2026-S40', 'LISTES'], ['2026-S40', 'LISTES'], []]);
  const m2 = monde(['LISTES', 'SALARIÉS']), r = m2.ctx.oggRanger_(m2.ss, MERCREDI);
  egal([r.ok, m2.noms(), m2.caches(), m2.ecritures()], [false, ['LISTES', 'SALARIÉS'], [], 0]);
  assert.ok(/aucune semaine/.test(r.remarques[0]));
  // ACCUEIL ne peut pas être créé (panne inventée) : le seul onglet affiché, une vieille semaine, reste affiché
  const m3 = monde(['2026-S40']);
  m3.ss.insertSheet = () => { throw new Error('panne inventée'); };
  const r3 = m3.ctx.oggRanger_(m3.ss, MERCREDI);
  egal([m3.noms(), m3.caches()], [['2026-S40'], []]);
  assert.ok(/ACCUEIL pas créé/.test(r3.remarques[0]) && /dernier onglet visible/.test(r3.remarques[1]), j(r3.remarques));
});
test('une panne sur un onglet (masquage, couleur, déplacement) n’arrête pas les autres, et elle est dite', () => {
  const m = monde();
  m.g.onglet('PLANNING', 'SALARIÉS').api.hideSheet = () => { throw new Error('masquage refusé'); };
  m.g.onglet('PLANNING', 'COMMANDES').api.setTabColor = () => { throw new Error('couleur refusée'); };
  const r = m.ctx.oggRanger_(m.ss, MERCREDI);
  egal(m.caches(), CACHES.filter(n => n !== 'SALARIÉS'));
  egal([r.masques, m.couleur('À COMMANDER'), m.couleur('COMMANDES')], [7, ORANGE, '']);
  assert.ok(r.remarques.some(x => /« SALARIÉS » pas masqué \(masquage refusé\)/.test(x)) && r.remarques.some(x => /couleur de « COMMANDES » pas posée/.test(x)), j(r.remarques));
  // un déplacement refusé : on s'arrête de déplacer (sans rien casser), le reste est fait, et c'est repris la fois suivante
  const m2 = monde();
  let refus = 2;
  const vrai = m2.ss.moveActiveSheet;
  m2.ss.moveActiveSheet = pos => { if (refus-- === 0) throw new Error('déplacement refusé'); return vrai(pos); };
  const r2 = m2.ctx.oggRanger_(m2.ss, MERCREDI);
  egal([r2.deplaces, m2.caches().length, m2.noms().length], [2, 8, AVANT.length + 1]);
  assert.ok(r2.remarques.length === 1 && /pas déplacé \(déplacement refusé\)/.test(r2.remarques[0]), j(r2.remarques));
  m2.ss.moveActiveSheet = vrai;
  // les onglets masqués pendant la panne ne sont plus déplacés (on ne déplace que des onglets affichés) : les affichés sont dans l'ordre voulu
  egal([m2.ctx.oggRanger_(m2.ss, MERCREDI).remarques, m2.noms().filter(n => m2.caches().indexOf(n) < 0), m2.caches().slice().sort()], [[], VISIBLES, CACHES.slice().sort()]);
});
test('les liens de l’accueil ne peuvent pas être posés : les noms sont écrits quand même, c’est dit, et c’est réessayé la fois suivante', () => {
  const m = monde();
  const vrai = m.g.contexte.SpreadsheetApp.newRichTextValue;
  m.g.contexte.SpreadsheetApp.newRichTextValue = () => { throw new Error('texte riche refusé'); };
  const r = m.ctx.oggRanger_(m.ss, MERCREDI);
  egal(m.accueil().slice(2, 4), [['Semaine en cours : 2026-S50', 'Semaine 50 — du 07 au 11/12/2026', ''], ['Semaine suivante : 2026-S51', 'Semaine 51 — du 14 au 18/12/2026', '']]);
  assert.ok(r.remarques.some(x => /les liens n’ont pas pu être posés/.test(x)), j(r.remarques));
  m.g.contexte.SpreadsheetApp.newRichTextValue = vrai;
  const r2 = m.ctx.oggRanger_(m.ss, MERCREDI);
  egal([r2.accueil, r2.remarques, m.accueil().filter(l => l[2]).length], ['mis à jour', [], 12]);
});

console.log('\nPlanning 1.3 — dans le Sheet : les deux commandes du menu');
test('« Afficher les onglets cachés » : OUI = les onglets techniques seulement ; ils sont cachés de nouveau au rangement suivant ; rien n’est supprimé', () => {
  const m = monde();
  m.ctx.oggRanger_(m.ss, MERCREDI);
  const r = m.ctx.menuAfficherOngletsCaches();                    // réponse par défaut du faux : OUI
  egal(r.montres, ['LISTES', 'SALARIÉS', 'APPLI', 'HISTORIQUE', 'ABSENCES', 'RÉGLAGES ATELIER']);
  egal(m.caches(), ['2026-S48', '2026-S47']);
  const a = m.g.ui.alertes;
  assert.ok(/OUI : seulement les onglets techniques \(LISTES, SALARIÉS/.test(a[0].texte) && /les 2 autre\(s\)/.test(a[0].texte), a[0].texte);
  assert.ok(/6 onglet\(s\) réaffiché\(s\)/.test(a[1].texte) && /cachés de nouveau cette nuit/.test(a[1].texte), a[1].texte);
  m.ctx.oggRanger_(m.ss, MERCREDI);
  egal([m.caches(), m.noms()], [CACHES, VISIBLES.concat(CACHES)]);
});
test('« Afficher les onglets cachés » : NON = tous, y compris les anciennes semaines ; Annuler = rien ; rien de caché = c’est dit', () => {
  const m = monde();
  m.ctx.oggRanger_(m.ss, MERCREDI);
  m.g.ui.reponses.push('CANCEL');
  egal([m.ctx.menuAfficherOngletsCaches(), m.caches().length], [null, 8]);
  m.g.ui.reponses.push('NO');
  egal([m.ctx.menuAfficherOngletsCaches().montres.length, m.caches()], [8, []]);
  m.g.ui.alertes.length = 0;
  egal(m.ctx.menuAfficherOngletsCaches(), null);
  egal(m.g.ui.alertes[0].texte, 'Aucun onglet n’est caché.');
  // seulement d'anciennes semaines cachées (les techniques déjà réaffichés) : pas de question, elles sont réaffichées
  const m2 = monde(['2026-S50', '2026-S40', 'SÉRIES']);
  m2.ctx.oggRanger_(m2.ss, MERCREDI);
  egal([m2.ctx.menuAfficherOngletsCaches().montres, m2.g.ui.alertes.length], [['2026-S40'], 1]);
});
test('« Ranger les onglets » : range sans masquer l’onglet ouvert, et dit ce qui a été fait ; relancé : « rien n’a été changé »', () => {
  const m = monde();
  m.ss.setActiveSheet(m.ss.getSheetByName('RÉGLAGES ATELIER'));
  const r = m.ctx.menuRangerOnglets();
  egal([r.ok, m.ss.getActiveSheet().getName(), m.caches().indexOf('RÉGLAGES ATELIER')], [true, 'RÉGLAGES ATELIER', -1]);
  const t = m.g.ui.alertes[0].texte;
  assert.ok(/^Fait : accueil créé, \d+ déplacé\(s\), 7 masqué\(s\), 21 coloré\(s\)\./.test(t) && /« RÉGLAGES ATELIER » reste affiché/.test(t) && /sont cachés : menu/.test(t), t);
  m.ss.setActiveSheet(m.ss.getSheetByName('2026-S50'));
  m.ctx.menuRangerOnglets();
  m.ctx.menuRangerOnglets();
  assert.ok(/^Tout était déjà rangé : rien n’a été changé\./.test(m.g.ui.alertes[2].texte), m.g.ui.alertes[2].texte);
  // un classeur pas installé
  const m2 = monde(['LISTES']);
  m2.ctx.menuRangerOnglets();
  assert.ok(/^Pas fait : aucune semaine/.test(m2.g.ui.alertes[0].texte));
});

console.log('\nPlanning 1.8 — une commande qui crée un onglet range aussitôt');
test('PRÉVISION ATELIER et PLACEMENTS À VENIR viennent d’être créés (en dernier) : rangés tout de suite, l’onglet technique caché, l’onglet ouvert gardé', () => {
  const onglets = {};
  AVANT.forEach(n => { onglets[n] = [['contenu de ' + n]]; });
  const g = creerFaux({ classeurs: { PLANNING: { nom: 'Planning Loué', onglets: onglets } }, actif: 'PLANNING' });
  const ctx = charger(g, ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'PrevisionAtelier.gs', 'Affiche.gs', 'Onglets.gs', 'Planning.gs']);
  const ss = g.classeurs.PLANNING.api, cl = g.classeurs.PLANNING, noms = () => g.noms('PLANNING'), caches = () => cl.onglets.filter(o => o.cache).map(o => o.nom);
  ctx.plgAujourdhui_ = () => MERCREDI;
  ss.setActiveSheet(ss.getSheetByName('SÉRIES'));
  const actif = ctx.plgActif_(ss), faits = ctx.pagInstaller_(ss);
  egal([actif, faits.length, noms().slice(-2), ss.getActiveSheet().getName()], ['SÉRIES', 2, ['PLACEMENTS À VENIR', 'PRÉVISION ATELIER'], 'PRÉVISION ATELIER'], 'créés en dernier, et Google ouvre le dernier créé');
  const lignes = ctx.plgRangerApresCreation_(ss, actif, faits);
  assert.ok(/^✅ Onglets rangés : accueil créé, \d+ déplacé\(s\), \d+ masqué\(s\)/.test(lignes[0]), lignes[0]);
  const n = noms();
  egal(n.slice(0, 5), ['ACCUEIL', '2026-S50', '2026-S51', 'PRÉVISION ATELIER', 'SÉRIES'], 'la prévision juste après les deux semaines, devant SÉRIES');
  egal([caches().indexOf('PLACEMENTS À VENIR') > -1, caches().indexOf('PRÉVISION ATELIER'), ss.getActiveSheet().getName()], [true, -1, 'SÉRIES']);
  // rien de créé : rien n'est rangé (pas un geste) ; un classeur sans semaine : rien, et aucune ligne
  const gestes = cl.deplacements || 0;
  egal([ctx.plgRangerApresCreation_(ss, 'SÉRIES', ctx.pagInstaller_(ss)), ctx.plgRangerApresCreation_(ss, 'SÉRIES', ['• Onglet SÉRIES : il existait déjà, pas touché.']), cl.deplacements || 0], [[], [], gestes]);
  const g2 = creerFaux({ classeurs: { PLANNING: { nom: 'Planning Loué', onglets: { LISTES: [['x']] } } }, actif: 'PLANNING' });
  const ctx2 = charger(g2, ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'PrevisionAtelier.gs', 'Affiche.gs', 'Onglets.gs', 'Planning.gs']);
  ctx2.plgAujourdhui_ = () => MERCREDI;
  egal(ctx2.plgRangerApresCreation_(g2.classeurs.PLANNING.api, 'LISTES', ['✅ Onglet PRÉVISION ATELIER créé : …']), []);
});

console.log('\nPlanning 1.3 — le fichier');
test('Onglets.gs ne supprime jamais un onglet, n’ouvre aucune fenêtre lui-même, n’utilise ni mail, ni Drive, ni réglage, ni accent grave', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'planning', 'Onglets.gs'), 'utf8');
  ['deleteSheet', 'getUi()', 'getActiveSpreadsheet', 'openById', 'MailApp', 'GmailApp', 'DriveApp', 'UrlFetchApp', 'PropertiesService', 'ScriptApp', 'showSheet()'].forEach(mot => {
    const n = code.split(mot).length - 1;
    assert.strictEqual(n, mot === 'showSheet()' ? 2 : 0, mot + ' : ' + n + ' fois');      // showSheet : dans oggAfficher_ (le menu) et oggSurEdition_ (la case de l’ACCUEIL)
  });
  assert.ok(code.indexOf(String.fromCharCode(96)) < 0, 'pas d’accent grave (gabarit de texte)');
  assert.ok(/\r\n/.test(code) && !/[^\r]\n/.test(code), 'fins de ligne CRLF');
  assert.ok(!/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/.test(code) && !/[-\w]{40,}/.test(code.replace(/[═─]+/g, '')), 'ni adresse, ni identifiant');
});
test('les noms des onglets viennent des constantes des autres fichiers (aucun nom réécrit dans Onglets.gs, sauf ACCUEIL)', () => {
  const r = R(), k = r.ogConnus_(), code = fs.readFileSync(path.join(__dirname, '..', 'planning', 'Onglets.gs'), 'utf8').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n');
  egal(k.technique, ['LISTES', 'SALARIÉS', 'APPLI', 'ABSENCES', 'HISTORIQUE', 'RÉGLAGES ATELIER']);
  egal(k.tete, ['SÉRIES', 'COMMANDES', 'À COMMANDER', 'AFFICHE A3']);
  ['\'LISTES\'', '\'SALARIÉS\'', '\'SÉRIES\'', '\'COMMANDES\'', '\'AFFICHE A3\'', '\'RÉGLAGES ATELIER\''].forEach(n => assert.ok(code.indexOf(n) < 0, n + ' est écrit en dur'));
  // sans Series.gs ni Commandes.gs (fichier chargé seul avec les règles) : rien ne casse
  const seul = charger(creerFaux({}), ['Regles.gs', 'Onglets.gs']);
  egal(seul.ogPlan_(etat(['2026-S50', 'LISTES', 'SÉRIES']), MERCREDI).masquer, ['LISTES']);
});
test('relecture du 09/12 — un onglet ACCUEIL déjà là, rempli par quelqu’un d’autre, n’est jamais vidé : c’est dit, et le reste est rangé', () => {
  const m = monde(['ACCUEIL'].concat(AVANT)), f = m.g.onglet('PLANNING', 'ACCUEIL');
  f.lignes = [['Mes notes à moi', 'À faire lundi']];
  const r = m.ctx.oggRanger_(m.ss, MERCREDI);
  egal(f.lignes, [['Mes notes à moi', 'À faire lundi']]);
  assert.ok(r.remarques.some(x => /existait déjà/.test(x)), JSON.stringify(r.remarques));
  egal([r.accueil, m.caches().length, m.noms()[0]], ['', CACHES.length, 'ACCUEIL']);
  // la page écrite par le programme, elle, est reconnue (à son titre) et mise à jour
  const n = monde(); n.ctx.oggRanger_(n.ss, MERCREDI);
  const lignes = n.accueil().length;
  n.g.onglet('PLANNING', 'ACCUEIL').lignes[0][2] = '';
  n.ctx.oggRanger_(n.ss, MERCREDI);
  assert.ok(lignes > 3 && n.accueil().length === lignes, 'réécrite');
});
test('réponse de Franck du 09/12 — ACCUEIL liste les onglets techniques cachés, avec une case à cocher : cochée, l’onglet est affiché et ouvert, la case se décoche', () => {
  const m = monde(); m.ctx.oggRanger_(m.ss, MERCREDI);
  const f = m.g.onglet('PLANNING', 'ACCUEIL'), noms = f.lignes.map(l => l[0] || '');
  const titre = noms.findIndex(x => /^ONGLETS TECHNIQUES/.test(x));
  assert.ok(titre > 0, JSON.stringify(noms));
  const tech = noms.slice(titre + 1).filter(x => CACHES.indexOf(x) > -1);
  egal(tech.slice().sort(), ['ABSENCES', 'APPLI', 'HISTORIQUE', 'LISTES', 'RÉGLAGES ATELIER', 'SALARIÉS']);
  const ligne = noms.indexOf('LISTES') + 1;
  egal([f.cases[ligne + ':3'], f.lignes[ligne - 1][2]], [true, false], 'une case à cocher, décochée');
  assert.ok(m.caches().indexOf('LISTES') > -1);
  // par la frappe (onEdit) : la case est cochée
  const cocher = l => { m.ss.getSheetByName('ACCUEIL').getRange(l, 3).setValue(true); return m.ctx.oggSurEdition_(m.ss, m.ss.getSheetByName('ACCUEIL'), m.ss.getSheetByName('ACCUEIL').getRange(l, 3)); };
  egal([cocher(ligne), m.caches().indexOf('LISTES'), f.lignes[ligne - 1][2]], ['ouvert', -1, false]);
  // une case cochée ailleurs (ligne d'un lien, ligne vide) : rien
  egal([cocher(4), cocher(titre + 1)], ['', '']);
  // au rangement suivant, l'onglet est caché de nouveau, et la page n'est pas réécrite
  const avant = f.ecritures; m.ctx.oggRanger_(m.ss, MERCREDI);
  assert.ok(m.caches().indexOf('LISTES') > -1 && f.ecritures === avant);
});

console.log('\n' + reussis + ' test(s) réussi(s)' + (process.exitCode ? ' — DES TESTS ONT ÉCHOUÉ' : ''));

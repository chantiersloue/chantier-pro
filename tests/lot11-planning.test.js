// Tests du lot 11.1 — le PROGRAMME DU PLANNING (planning/Planning.gs, attaché au Sheet) dans un faux Google :
//   node tests/lot11-planning.test.js
// Tous les noms sont inventés. Rien n'est envoyé nulle part.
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
  catch (e) { console.log('  ✗ ' + nom + '\n    ' + String(e.stack || e.message).split('\n').slice(0, 7).join('\n    ')); process.exitCode = 1; }
}
const LISTES = () => [
  ['N°', 'Chantier', 'Nom court (affiche)', 'Liste de saisie', '', 'Véhicule', 'Couleur', '', 'Autres cas', '', 'Tâches', '', 'Liste des chantiers', 'jamais mise à jour'],
  ['901', 'LES TILLEULS', 'Tilleuls', '', '', 'Plateau 1', '#FFE0B2', '', 'Absent', '', 'Huisseries', '', 'Mettre à jour maintenant', false],
  ['903', 'LES LILAS', '', '', '', 'Fourgon 2', '#C8E6C9', '', 'Congés', '', 'Placards', '', '', ''],
  ['920', 'MAIRIE', '', '', '', '', '', '', 'École', '', '', '', '', ''],
  ['', '', '', '', '', '', '', '', 'Formation', '', '', '', '', ''],
  ['', '', '', '', '', '', '', '', 'Férié', '', '', '', '', ''],
  ['', '', '', '', '', '', '', '', 'Atelier', '', '', '', '', ''],
  ['', '', '', '', '', '', '', '', 'Bureau', '', '', '', '', ''],
  ['', '', '', '', '', '', '', '', 'SAV / divers', '', '', '', '', ''],
];
const SALARIES = () => [['Nom', 'Équipe', 'Véhicule habituel', 'Compte de l’appli'], ['Kévin L.', 'Pose', 'Plateau 1', 'poseur01'], ['Éric A.', 'Pose', 'Fourgon 2', '']];
// Un classeur « Planning Loué » avec une semaine (2026-S47, celle du 16/11/2026 : « aujourd'hui » est le jeudi 19/11/2026)
function planning(extra) {
  const g = creerFaux(Object.assign({ classeurs: { PLANNING: { nom: 'Planning Loué', onglets: { 'LISTES': LISTES(), 'SALARIÉS': SALARIES() } } }, actif: 'PLANNING' }, extra || {}));
  const ctx = charger(g, ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'Onglets.gs', 'Affiche.gs', 'Planning.gs']);
  g.ss = g.classeurs.PLANNING.api;
  return { g: g, ctx: ctx, ss: g.ss };
}
function avecSemaine() {
  const p = planning();
  const s = { lundi: '2026-11-16', publier: false, etat: '',
    pose: [{ nom: 'Bruno M.', vehicule: 'Fourgon 2', jours: ['903 LES LILAS', 'Mr DUPONT', 'École', 'Formation', 'Férié'], vehiculesJour: ['', '', '', '', ''] },
      { nom: 'Kévin L.', vehicule: 'Plateau 1', jours: ['901 LES TILLEULS', '901 LES TILLEULS', '901 LES TILLEULS\n903 LES LILAS', 'Absent', 'Congés'], vehiculesJour: ['', '', 'Fourgon 2', '', ''] }],
    atelier: [{ nom: 'Thomas R.', jours: ['Huisseries 901, 903', '', 'Bureau', '', ''] }] };
  const sh = p.ss.insertSheet('2026-S47', 0);
  p.ctx.plgEcrireSemaine_(p.ss, sh, s, p.ctx.plgListes_(p.ss), p.ctx.lire('PL_LARGEURS'));   // un onglet neuf : les largeurs de départ
  p.ss.setActiveSheet(sh);
  p.sh = sh; p.f = p.g.onglet('PLANNING', '2026-S47');
  return p;
}
const valeurs = f => f.lignes.map(l => Array.from({ length: 8 }, (_, i) => (l[i] === undefined ? '' : l[i])));

console.log('Lot 11.1 — installer le planning');
test('dans un classeur vide : LISTES, SALARIÉS et la semaine en cours sont créés ; la colonne « Compte de l’appli » est verrouillée', () => {
  const g = creerFaux({ classeurs: { PLANNING: { nom: 'Planning Loué', onglets: { 'Feuille 1': [] } } }, actif: 'PLANNING' });
  const ctx = charger(g, ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'Onglets.gs', 'Affiche.gs', 'Planning.gs']);
  const r = ctx.plgInstaller_(g.classeurs.PLANNING.api);
  egal(g.noms('PLANNING'), ['2026-S47', 'Feuille 1', 'LISTES', 'SALARIÉS']);
  assert.ok(r.every(l => /^✅/.test(l)), r.join('\n'));
  const li = g.onglet('PLANNING', 'LISTES');
  egal(li.lignes[0].slice(0, 3), ['N°', 'Chantier', 'Nom court (affiche)']);
  egal(li.lignes.slice(1, 1 + ctx.lire('PL_CAS').length).map(l => l[8]), ctx.lire('PL_CAS'));
  egal(li.lignes[1][13], false, 'la case « Mettre à jour maintenant »');
  const pr = g.onglet('PLANNING', 'SALARIÉS').protections;
  egal([pr.length, pr[0].c, pr[0].editeurs, pr[0].domaine], [1, 4, [], false]);
  const sem = ctx.plLireSemaine_(valeurs(g.onglet('PLANNING', '2026-S47')));
  egal([sem.lundi, sem.pose.length, sem.atelier.length], ['2026-11-16', 0, 0]);
});
test('relancé : rien n’est remplacé (ni les listes, ni les salariés, ni les semaines)', () => {
  const p = avecSemaine();
  const avant = j([p.g.onglet('PLANNING', 'LISTES').lignes, p.g.onglet('PLANNING', 'SALARIÉS').lignes, p.f.lignes]);
  const r = p.ctx.plgInstaller_(p.ss);
  assert.ok(r.every(l => /^•/.test(l)), r.join('\n'));
  egal(j([p.g.onglet('PLANNING', 'LISTES').lignes, p.g.onglet('PLANNING', 'SALARIÉS').lignes, p.f.lignes]), avant);
});
test('le menu « Planning Loué » propose toutes ses commandes (planning 1.26 : remettre la liste des bons prêts en formule ; planning 1.10 : le renfort à l’atelier ; planning 1.9 : ranger les commandes ; lot 19 : placer une série ; lot 16 : deux pour les séries d’atelier, deux pour les commandes ; lot 17 : l’aperçu du point atelier ; planning 1.3 : les onglets)', () => {
  const p = planning(); p.ctx.onOpen();
  egal(p.g.ui.menus[0].items.map(i => i[1]), ['menuVerifier', 'menuAffiche', 'menuVerifierAtelier', 'menuAfficherCommandes', 'menuRangerCommandes', 'menuPointAtelier', 'menuPlacerSerie', 'menuComparer', 'menuSemaineSuivante', 'menuAjouterGars', 'menuRetirerGars', 'menuRenfortAtelier', 'menuCalendrier', 'menuCalendrierSuivant',
    'menuRangerOnglets', 'menuAfficherOngletsCaches', 'menuInstaller', 'menuInstallerSeries', 'menuInstallerCommandes', 'menuBonsFormule', 'menuAPropos'], '« Vérifier » et « Affiche A3 » en tête : ce sont les plus utilisées');
  p.g.ui.menus[0].items.forEach(i => assert.strictEqual(typeof p.ctx[i[1]], 'function', i[1]));
});

console.log('Lot 11.1 — une semaine dans son onglet');
test('écrite puis relue : la même ; case « Publier » à cocher ; colonne H cachée ; listes de choix en « avertissement seulement »', () => {
  const p = avecSemaine();
  const s = p.ctx.plgLireSemaine_(p.sh);
  egal(s.pose.map(g => g.nom), ['Bruno M.', 'Kévin L.']);
  egal(s.pose[1].vehiculesJour, ['', '', 'Fourgon 2', '', '']);
  egal(p.f.lignes[1].slice(0, 7), ['Publier pour les gars', false, 'Pas encore publié', '', 'Vérifier la semaine ➜', false, '']);
  assert.ok(p.f.cases['2:2'] && p.f.cases['2:6'], 'B2 (« Publier ») et F2 (« Vérifier ») sont de vraies cases à cocher');
  // la semaine et ses dates : en C1, centrées au-dessus des cinq jours (C1 à G1 réunies), plus dans la case B1
  egal([p.f.lignes[0][0], p.f.lignes[0][1], p.f.lignes[0][2]], ['PLANNING LOUÉ', '', 'Semaine 47 — du 16 au 20/11/2026']);
  egal(p.f.fusions, ['1:3:1:5', '2:3:1:2'], 'C1 à G1 (le titre), C2 et D2 (l’état de la publication, qui doit se lire en entier)');
  egal(p.f.hauteurs[2], 36, 'la ligne 2 a la place de deux lignes de texte');
  egal(p.f.cachees, [8]);
  assert.ok(p.f.validations.length >= 5 && p.f.validations.every(v => v.v.invalide === true), 'la saisie libre est toujours acceptée');
  // couleurs par véhicule : la ligne de Kévin en Plateau 1, celle de Bruno en Fourgon 2 ; planning 1.3 : le mercredi, Kévin monte
  // dans le Fourgon 2 de Bruno → sa case de ce jour prend la couleur de la ligne de Bruno
  egal([p.f.fonds['7:1'], p.f.fonds['7:3'], p.f.fonds['7:5'], p.f.fonds['7:7'], p.f.fonds['5:3']], ['#FFE0B2', '#FFE0B2', '#C8E6C9', '#666666', '#C8E6C9']);   // planning 1.4 : le vendredi, « Congés » : gris foncé
  // sa ligne « véhicule du jour » : la même couleur, et la case du mercredi (remplie) de la couleur de ce véhicule
  egal([p.f.fonds['8:2'], p.f.fonds['8:3'], p.f.fonds['8:5']], ['#FFE0B2', '#FFE0B2', '#C8E6C9']);
  // le numéro du chantier est écrit plus petit que son nom ; hauteurs : gars plus hauts, « véhicule du jour » plus fin
  egal(p.f.riches['7:3'], [{ debut: 0, fin: 3, taille: 8, gras: false }]);
  egal(p.f.riches['7:5'].map(x => [x.debut, x.fin]), [[0, 3], [17, 20]]);
  egal(p.f.riches['7:6'], [], '« Absent » : rien de petit');
  egal([p.f.hauteurs[7], p.f.hauteurs[8], p.f.hauteurs[10]], [52, 18, 62]);
  // les cases de l'atelier proposent les tâches de LISTES (colonne K) ; les largeurs ne sont pas touchées quand on ne les donne pas
  assert.ok(p.f.validations.some(v => v.r === 10 && v.c === 3 && v.nc === 5 && v.v.plage.getColumn() === 11), 'liste des tâches sur la ligne de l’atelier');
  p.f.largeurs[4] = 310;
  p.ctx.plgEcrireSemaine_(p.ss, p.sh, s, p.ctx.plgListes_(p.ss));
  egal(p.f.largeurs, { 1: 110, 2: 140, 3: 230, 4: 310, 5: 230, 6: 230, 7: 230 });
});
// Défaut trouvé sur le Sheet TEST le 08/12/2026 : la ligne 1 n'était pas au format texte, Google convertissait « 2026-12-07 » en
// date, et « Vérifier la semaine » disait « l'onglet n'est pas lisible ». Le faux Google convertit maintenant comme le vrai.
test('la date du lundi (colonne H, ligne 1) reste un TEXTE après l’installation, « Semaine suivante » et l’ajout d’un gars : la semaine se vérifie', () => {
  const g = creerFaux({ classeurs: { PLANNING: { nom: 'Planning Loué', onglets: { 'Feuille 1': [] } } }, actif: 'PLANNING' });
  const ctx = charger(g, ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'Onglets.gs', 'Affiche.gs', 'Planning.gs']), ss = g.classeurs.PLANNING.api;
  ctx.plgInstaller_(ss);
  ss.setActiveSheet(ss.getSheetByName('2026-S47'));
  ctx.plgCreerSuivante_(ss);
  egal(['2026-S47', '2026-S48'].map(n => g.onglet('PLANNING', n).lignes[0][7]), ['2026-11-16', '2026-11-23']);
  egal(['2026-S47', '2026-S48'].map(n => ctx.plgLireSemaine_(ss.getSheetByName(n)).lundi), ['2026-11-16', '2026-11-23']);
  ss.setActiveSheet(ss.getSheetByName('2026-S47'));
  egal(ctx.plgVerifier_(ss).nom, '2026-S47', '« Vérifier la semaine » ne dit plus « l’onglet n’est pas lisible »');
  egal(g.onglet('PLANNING', '2026-S47').lignes[0][7], '2026-11-16', 'réécrite par la vérification : toujours un texte');
  const p = avecSemaine();
  egal([p.f.lignes[0][7], p.f.texteBrut['1:8'], p.f.texteBrut['2:2'], p.f.texteBrut['2:3']], ['2026-11-16', true, undefined, true], 'texte partout, sauf la case à cocher « Publier »');
  egal(typeof p.f.lignes[1][1], 'boolean');
});
test('un onglet créé AVANT la correction (sa date du lundi est devenue une date) : il est lu quand même, et sa case est réparée', () => {
  const p = avecSemaine();
  p.f.texteBrut = {}; p.f.lignes[0][7] = new Date(Date.UTC(2026, 10, 15, 23));   // ce que Google rend : minuit à Paris, lundi 16/11/2026
  const s = p.ctx.plgLireSemaine_(p.sh);
  egal([s.lundi, p.f.lignes[0][7], p.f.texteBrut['1:8']], ['2026-11-16', '2026-11-16', true]);
  // les commandes du menu marchent sur un tel onglet : « Semaine suivante », « Vérifier la semaine »
  const q = avecSemaine();
  q.f.texteBrut = {}; q.f.lignes[0][7] = new Date(Date.UTC(2026, 10, 15, 23));
  q.ctx.menuSemaineSuivante();
  egal([q.g.noms('PLANNING').filter(n => /^2026-S/.test(n)), q.g.onglet('PLANNING', '2026-S48').lignes[0][7]], [['2026-S47', '2026-S48'], '2026-11-23']);
  // une date qui n'est pas un lundi (la case a vraiment été changée) : toujours « pas lisible », avec la raison
  const r = avecSemaine();
  r.f.lignes[0][7] = new Date(Date.UTC(2026, 10, 17, 23));
  assert.throws(() => r.ctx.plgLireSemaine_(r.sh), /n’est pas lisible : la date de la semaine/);
});
test('saisie : « 901 » devient « 901 LES TILLEULS », « 901 + 920 » les deux chantiers l’un sous l’autre (sans « ½ ») ; une saisie libre reste telle quelle', () => {
  const p = avecSemaine();
  const taper = (l, c, v) => { p.sh.getRange(l, c).setValue(v); p.ctx.onEdit({ range: p.sh.getRange(l, c), source: p.ss }); return p.f.lignes[l - 1][c - 1]; };
  egal(taper(5, 4, 901), '901 LES TILLEULS');
  egal(p.f.riches['5:4'], [{ debut: 0, fin: 3, taille: 8, gras: false }], 'le numéro en petit dès la saisie');
  egal(taper(5, 5, '901 + 920'), '901 LES TILLEULS\n920 MAIRIE');
  egal(taper(5, 6, 'cong'), 'Congés');
  egal(taper(5, 7, 'Mr MARTIN, 12 rue des Lilas'), 'Mr MARTIN, 12 rue des Lilas');
  egal(taper(5, 3, '901 + 903 + 920'), '901 LES TILLEULS\n903 LES LILAS\n920 MAIRIE');
  egal(p.f.hauteurs[5], 66, 'la ligne grandit avec le nombre de chantiers');
  egal(taper(9, 3, '901'), '901', 'la ligne de titre « ATELIER » n’est pas complétée');
});
test('saisie à l’atelier : « hui 901 » → la tâche (en gras) et, dessous, le chantier (numéro en petit) ; plusieurs tâches l’une sous l’autre', () => {
  const p = avecSemaine();
  const taper = (l, c, v) => { p.sh.getRange(l, c).setValue(v); p.ctx.onEdit({ range: p.sh.getRange(l, c), source: p.ss }); return p.f.lignes[l - 1][c - 1]; };
  egal(taper(10, 4, 'hui 901'), 'Huisseries\n901 LES TILLEULS');
  egal(p.f.riches['10:4'], [{ debut: 0, fin: 10, gras: true }, { debut: 11, fin: 14, taille: 8, gras: false }]);
  egal(taper(10, 5, 'plac 903 + hui 920'), 'Placards\n903 LES LILAS\nHuisseries\n920 MAIRIE', 'les tâches viennent de LISTES, colonne K');
  egal(p.f.hauteurs[10], 74);
  egal(taper(10, 6, 'Huisseries'), 'Huisseries', 'choisie dans la liste déroulante');
  egal(taper(10, 7, 'rangement de l’atelier'), 'rangement de l’atelier');
  // « Vérifier la semaine » range aussi ce qui avait été collé à l'atelier
  p.sh.getRange(10, 3).setValue('hui 903');
  p.ctx.plgVerifier_(p.ss);
  egal(p.ctx.plLireSemaine_(valeurs(p.f)).atelier[0].jours[0], 'Huisseries\n903 LES LILAS');
});
test('saisie : un mot à éviter passe en rouge ; un véhicule du jour choisi donne SA couleur à la case du jour (gris s’il n’est à personne), le reste de la ligne garde la couleur du véhicule de la semaine', () => {
  const p = avecSemaine();
  p.sh.getRange(5, 3).setValue('arrêt maladie'); p.ctx.onEdit({ range: p.sh.getRange(5, 3), source: p.ss });
  egal(p.f.textes['5:3'], '#CC0000');
  egal(p.f.lignes[4][2], 'arrêt maladie', 'jamais refusé ni effacé : seulement signalé');
  p.sh.getRange(6, 4).setValue('Plateau 1'); p.ctx.onEdit({ range: p.sh.getRange(6, 4), source: p.ss });
  egal([p.f.fonds['5:4'], p.f.fonds['5:3']], ['#FFE0B2', '#C8E6C9'], 'le mardi, Bruno monte dans le Plateau 1 de Kévin : sa case du mardi prend la couleur de Kévin ; le reste de sa ligne reste en Fourgon 2');
  egal([p.f.fonds['6:3'], p.f.fonds['6:4']], ['#C8E6C9', '#FFE0B2'], 'la case « véhicule du jour » du mardi aussi');
  p.sh.getRange(6, 4).setValue('Camion de location'); p.ctx.onEdit({ range: p.sh.getRange(6, 4), source: p.ss });
  egal([p.f.fonds['5:4'], p.f.fonds['6:4']], ['#D9D9D9', '#D9D9D9'], 'un camion qui n’est le véhicule de la semaine de personne : gris clair');
  p.sh.getRange(6, 4).setValue(''); p.ctx.onEdit({ range: p.sh.getRange(6, 4), source: p.ss });
  egal([p.f.fonds['6:4'], p.f.fonds['5:4']], ['#C8E6C9', '#C8E6C9'], 'vidée, elle reprend la couleur du véhicule');
});
test('saisie hors d’une semaine (LISTES), sans événement, ou dans un onglet illisible : rien ne se passe, aucune erreur', () => {
  const p = avecSemaine();
  const li = p.ss.getSheetByName('LISTES');
  const avant = j(p.g.onglet('PLANNING', 'LISTES').lignes);
  p.ctx.onEdit({ range: li.getRange(2, 1), source: p.ss }); p.ctx.onEdit(); p.ctx.onEdit({});
  egal(j(p.g.onglet('PLANNING', 'LISTES').lignes), avant);
  p.g.classeurs.PLANNING.onglets = p.g.classeurs.PLANNING.onglets.filter(o => o.nom !== 'LISTES');     // LISTES supprimé par erreur
  p.ctx.onEdit({ range: p.sh.getRange(5, 3), source: p.ss });
  assert.ok(p.g.journal.some(l => l[0] === 'console' && /onEdit/.test(l[2])), 'l’erreur est notée, pas montrée');
});
test('un collage de plusieurs cases est complété d’un coup', () => {
  const p = avecSemaine();
  p.sh.getRange(5, 3, 1, 3).setValues([['901', '903', 'abs']]);
  p.ctx.onEdit({ range: p.sh.getRange(5, 3, 1, 3), source: p.ss });
  egal(p.f.lignes[4].slice(2, 5), ['901 LES TILLEULS', '903 LES LILAS', 'Absent']);
});

console.log('Lot 11.1 — créer la semaine suivante');
test('nouvel onglet « 2026-S48 », juste après ; chantiers recopiés, absences et véhicules du jour non ; « Publier » décoché', () => {
  const p = avecSemaine();
  p.sh.getRange(2, 2).setValue(true);
  const r = p.ctx.plgCreerSuivante_(p.ss);
  assert.ok(r.ok && r.nom === '2026-S48', j(r));
  egal(p.g.noms('PLANNING').slice(0, 2), ['2026-S47', '2026-S48']);
  const s = p.ctx.plLireSemaine_(valeurs(p.g.onglet('PLANNING', '2026-S48')));
  egal([s.lundi, s.publier], ['2026-11-23', false]);
  egal(s.pose[1].jours, ['901 LES TILLEULS', '901 LES TILLEULS', '901 LES TILLEULS\n903 LES LILAS', '', '']);
  egal(s.pose[1].vehiculesJour, ['', '', '', '', '']);
  egal(s.pose[0].jours, ['903 LES LILAS', 'Mr DUPONT', '', '', '']);
  egal(p.g.onglet('PLANNING', '2026-S48').lignes[2].slice(2, 4), ['Lundi 23/11', 'Mardi 24/11']);
  egal(p.ss.getActiveSheet().getName(), '2026-S48');
});
test('elle existe déjà : rien n’est modifié, elle est seulement ouverte', () => {
  const p = avecSemaine();
  p.ctx.plgCreerSuivante_(p.ss);
  const f48 = p.g.onglet('PLANNING', '2026-S48');
  f48.api.getRange(5, 3).setValue('920 MAIRIE');
  p.ss.setActiveSheet(p.sh);
  const avant = j(f48.lignes), r = p.ctx.plgCreerSuivante_(p.ss);
  assert.ok(!r.ok && /existe déjà/.test(r.message));
  egal(j(f48.lignes), avant);
  egal(p.g.noms('PLANNING').filter(n => /^2026-S/.test(n)), ['2026-S47', '2026-S48']);
});
test('passage d’année : la semaine suivante de 2026-S53 est 2027-S01', () => {
  const p = planning();
  const sh = p.ss.insertSheet('2026-S53', 0);
  p.ctx.plgEcrireSemaine_(p.ss, sh, { lundi: '2026-12-28', publier: false, etat: '', pose: [], atelier: [] }, p.ctx.plgListes_(p.ss));
  p.ss.setActiveSheet(sh);
  egal(p.ctx.plgCreerSuivante_(p.ss).nom, '2027-S01');
  egal(p.g.onglet('PLANNING', '2027-S01').lignes[0][2], 'Semaine 1 — du 04 au 08/01/2027');
});
test('onglet de semaine illisible (colonne H effacée) : la commande s’arrête avec un message clair, rien n’est créé', () => {
  const p = avecSemaine();
  p.f.lignes.forEach(l => { l[7] = ''; });
  p.g.ui.reponses = [];
  const r = p.ctx.menuSemaineSuivante();
  egal(r, null);
  assert.ok(/Pas fait : l’onglet « 2026-S47 » n’est pas lisible/.test(p.g.ui.alertes[0].texte), p.g.ui.alertes[0].texte);
  egal(p.g.noms('PLANNING').filter(n => /^2026-S/.test(n)), ['2026-S47']);
});

console.log('Lot 11.1 — ajouter et retirer un gars');
test('ajouter : dans la semaine ouverte ET les suivantes, à sa place ; véhicule habituel repris de SALARIÉS ; rien dans les semaines passées', () => {
  const p = avecSemaine();
  p.ctx.plgCreerSuivante_(p.ss);                       // S48 (active)
  const r = p.ctx.plgAjouter_(p.ss, 'Éric A.', 'pose');
  assert.ok(r.ok, j(r));
  const noms = n => p.ctx.plLireSemaine_(valeurs(p.g.onglet('PLANNING', n))).pose.map(g => g.nom + ' / ' + g.vehicule);
  egal(noms('2026-S48'), ['Bruno M. / Fourgon 2', 'Éric A. / Fourgon 2', 'Kévin L. / Plateau 1']);
  egal(noms('2026-S47'), ['Bruno M. / Fourgon 2', 'Kévin L. / Plateau 1'], 'la semaine passée ne change pas');
  // les saisies des autres n'ont pas bougé
  egal(p.ctx.plLireSemaine_(valeurs(p.g.onglet('PLANNING', '2026-S48'))).pose[2].jours[0], '901 LES TILLEULS');
});
test('ajouter un gars inconnu de SALARIÉS : il y est noté (sans compte de l’appli) ; le même deux fois : refusé', () => {
  const p = avecSemaine();
  assert.ok(p.ctx.plgAjouter_(p.ss, 'Paul N.', 'atelier').ok);
  egal(p.g.onglet('PLANNING', 'SALARIÉS').lignes[3].slice(0, 3), ['Paul N.', 'Atelier', '']);
  egal(p.ctx.plLireSemaine_(valeurs(p.f)).atelier.map(g => g.nom), ['Paul N.', 'Thomas R.']);
  const r = p.ctx.plgAjouter_(p.ss, 'paul n.', 'pose');
  assert.ok(!r.ok && /déjà dans cette semaine/.test(r.message), j(r));
  egal(p.g.onglet('PLANNING', 'SALARIÉS').lignes.length, 4);
});
test('par le menu : le nom, puis « Oui = pose, Non = atelier » ; Annuler ne fait rien', () => {
  const p = avecSemaine();
  p.g.ui.reponses = [{ bouton: 'OK', texte: ' Paul N. ' }, 'NO', 'OK'];
  assert.ok(p.ctx.menuAjouterGars().ok);
  egal(p.ctx.plLireSemaine_(valeurs(p.f)).atelier.map(g => g.nom), ['Paul N.', 'Thomas R.']);
  const avant = j(p.f.lignes);
  p.g.ui.reponses = [{ bouton: 'CANCEL', texte: 'Quelqu’un' }];
  egal(p.ctx.menuAjouterGars(), null);
  p.g.ui.reponses = [{ bouton: 'OK', texte: 'Quelqu’un' }, 'CANCEL'];
  egal(p.ctx.menuAjouterGars(), null);
  egal(j(p.f.lignes), avant);
});
test('retirer : demande confirmation et prévient si des saisies seront effacées ; « Non » ne retire rien', () => {
  const p = avecSemaine();
  const avant = j(p.f.lignes);
  p.g.ui.reponses = [{ bouton: 'OK', texte: 'kévin l.' }, 'NO'];
  egal(p.ctx.menuRetirerGars(), null);
  assert.ok(/Ce qui est écrit sur ses lignes sera effacé/.test(p.g.ui.alertes[1].texte), p.g.ui.alertes[1].texte);
  egal(j(p.f.lignes), avant);
  p.g.ui.reponses = [{ bouton: 'OK', texte: 'kévin l.' }, 'YES', 'OK'];
  assert.ok(p.ctx.menuRetirerGars().ok);
  egal(p.ctx.plLireSemaine_(valeurs(p.f)).pose.map(g => g.nom), ['Bruno M.']);
  // aucune ligne orpheline ne reste sous le tableau
  egal(p.f.lignes.filter(l => l[7] === 'V').length, 1);
  egal(p.f.lignes.slice(8).every(l => l.every(v => v === '' || v === undefined)), true);
});
test('retirer un inconnu : message, rien ne change', () => {
  const p = avecSemaine(), avant = j(p.f.lignes);
  p.g.ui.reponses = [{ bouton: 'OK', texte: 'Personne' }];
  assert.ok(!p.ctx.menuRetirerGars().ok);
  egal(j(p.f.lignes), avant);
});
test('quelqu’un d’autre lance une commande au même moment : « réessaie dans une minute », rien n’est fait', () => {
  const p = avecSemaine(); p.g.verrouOccupe = true;
  egal(p.ctx.menuSemaineSuivante(), null);
  assert.ok(/Réessaie dans une minute/.test(p.g.ui.alertes[0].texte));
  egal(p.g.noms('PLANNING').filter(n => /^2026-S/.test(n)), ['2026-S47']);
});

console.log('Lot 11.1 — vérifier la semaine');
test('saisies complétées, ordre alphabétique rétabli, liste de saisie refaite, remarques affichées', () => {
  const p = avecSemaine();
  // on dérègle : une saisie non complétée (collage), un mot à éviter, un véhicule hors liste
  p.sh.getRange(7, 3).setValue('901+903'); p.sh.getRange(5, 4).setValue('accident'); p.sh.getRange(5, 1).setValue('Camion X');
  p.g.ui.reponses = ['OK'];
  const r = p.ctx.menuVerifier();
  const s = p.ctx.plLireSemaine_(valeurs(p.f));
  egal(s.pose[1].jours[0], '901 LES TILLEULS\n903 LES LILAS', 'une saisie collée sans passer par la complétion est rattrapée');
  const tout = r.remarques.join(' | ');
  assert.ok(/Bruno M\., mardi : le mot « accident »/.test(tout), tout);
  assert.ok(/Bruno M\. : le véhicule « Camion X » n’est pas dans la liste/.test(tout), tout);
  egal(p.g.onglet('PLANNING', 'LISTES').lignes.slice(1, 5).map(l => l[3]), ['901 LES TILLEULS', '903 LES LILAS', '920 MAIRIE', 'Absent']);
  assert.ok(/remise d’aplomb/.test(p.g.ui.alertes[0].texte));
  // le résultat est aussi écrit à côté de la case « Vérifier la semaine » (G2), la liste complète dans la note de la case
  assert.ok(/^⚠ \d+ remarques \(19\/11 à 16 h 10\) : passe la souris ici pour les lire$/.test(p.f.lignes[1][6]), p.f.lignes[1][6]);
  assert.ok(/accident/.test(p.f.notes['2:7']) && /Camion X/.test(p.f.notes['2:7']), p.f.notes['2:7']);
});

console.log('Lot 11.1 (planning 1.1) — la case « Vérifier la semaine », en haut de la semaine');
test('cocher la case lance la vérification : la case se décoche, le résultat est écrit à côté, aucune fenêtre ; la décocher ne fait rien', () => {
  const p = avecSemaine();
  p.sh.getRange(7, 3).setValue('901+903');
  p.sh.getRange(2, 6).setValue(true); p.ctx.onEdit({ range: p.sh.getRange(2, 6), source: p.ss });
  egal(p.f.lignes[1][5], false, 'la case est décochée');
  egal(p.f.lignes[1][6], '⚠ 1 remarque (19/11 à 16 h 10) : passe la souris ici pour la lire');
  egal(p.f.notes['2:7'], 'Bruno M., mardi : « Mr DUPONT » n’est pas dans la liste (accepté tel quel).', 'la remarque est dans la note de la case');
  egal(p.f.lignes[6][2], '901 LES TILLEULS\n903 LES LILAS', 'la semaine a été remise d’aplomb');
  egal([p.g.ui.alertes.length, p.g.ui.fenetres.length], [0, 0], 'lancée par une saisie, elle n’ouvre aucune fenêtre');
  // plus rien à signaler : c'est dit, et la note de la fois d'avant est effacée
  p.sh.getRange(5, 4).setValue('920'); p.ctx.onEdit({ range: p.sh.getRange(5, 4), source: p.ss });
  p.sh.getRange(2, 6).setValue(true); p.ctx.onEdit({ range: p.sh.getRange(2, 6), source: p.ss });
  egal([p.f.lignes[1][5], p.f.lignes[1][6], p.f.notes['2:7']], [false, '✅ Rien à signaler (19/11 à 16 h 10)', undefined]);
  const ecritures = p.f.ecritures;
  p.sh.getRange(2, 6).setValue(false); p.ctx.onEdit({ range: p.sh.getRange(2, 6), source: p.ss });
  egal(p.f.ecritures, ecritures + 1, 'décochée à la main : rien d’autre n’est écrit');
});
test('… quelqu’un d’autre lance une commande, ou l’onglet n’est pas lisible : la case se décoche et dit pourquoi, rien n’est abîmé', () => {
  const p = avecSemaine();
  p.g.verrouOccupe = true;
  p.sh.getRange(2, 6).setValue(true); p.ctx.onEdit({ range: p.sh.getRange(2, 6), source: p.ss });
  egal([p.f.lignes[1][5], p.f.lignes[1][6]], [false, 'Quelqu’un d’autre lance une commande : recoche dans une minute.']);
  p.g.verrouOccupe = false;
  p.f.lignes.forEach(l => { if (l.length > 7) l[7] = ''; });
  p.f.lignes[0][7] = '2026-11-16';
  const avant = j(p.f.lignes.map(l => l.slice(0, 5)));
  p.sh.getRange(2, 6).setValue(true); p.ctx.onEdit({ range: p.sh.getRange(2, 6), source: p.ss });
  egal(p.f.lignes[1][5], false);
  assert.ok(/^⚠ Pas vérifiée : l’onglet « 2026-S47 » n’est pas lisible/.test(p.f.lignes[1][6]), p.f.lignes[1][6]);
  egal(j(p.f.lignes.map(l => l.slice(0, 5))), avant, 'aucune case du planning n’a changé');
});

console.log('Lot 11.1 (planning 1.1) — un Sheet installé avec la version 1.0 se met à niveau');
// Un classeur comme la version 1.0.1 l'a laissé : titre en B1, « ½ » devant les chantiers, pas de case « Vérifier », toute la
// ligne 2 au format texte (sauf « Publier »), colonnes aux anciennes largeurs, LISTES sans la colonne des tâches.
function ancien() {
  const listes = LISTES().map(l => l.map((x, i) => (i === 10 ? '' : x)));
  const onglet = [
    ['PLANNING LOUÉ', 'Semaine 47 — du 16 au 20/11/2026', '', '', '', '', '', '2026-11-16'],
    ['Publier pour les gars', false, 'Pas encore publié', '', '', '', '', 'Planning Loué 1.0.1'],
    ['Véhicule', 'Nom', 'Lundi 16/11', 'Mardi 17/11', 'Mercredi 18/11', 'Jeudi 19/11', 'Vendredi 20/11', ''],
    ['POSE', '', '', '', '', '', '', 'T'],
    ['Plateau 1', 'Kévin L.', '½ 901 LES TILLEULS\n½ 903 LES LILAS', '¼ 901 LES TILLEULS\n¾ Mr DUPONT', '901 LES TILLEULS', '', '', 'P'],
    ['', 'véhicule du jour', '', '', '', '', '', 'V'],
    ['ATELIER', '', '', '', '', '', '', 'T'],
    ['', 'Thomas R.', 'hui 901', '', '', '', '', 'A']];
  const g = creerFaux({ classeurs: { PLANNING: { nom: 'Planning Loué', onglets: { '2026-S47': onglet, 'LISTES': listes, 'SALARIÉS': SALARIES() } } }, actif: 'PLANNING' });
  const ctx = charger(g, ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'Onglets.gs', 'Affiche.gs', 'Planning.gs']), ss = g.classeurs.PLANNING.api, f = g.onglet('PLANNING', '2026-S47');
  for (let l = 1; l <= 8; l++) for (let c = 1; c <= 8; c++) if (!(l === 2 && c === 2)) f.texteBrut[l + ':' + c] = true;
  [110, 130, 190, 190, 190, 190, 190].forEach((x, i) => { f.largeurs[i + 1] = x; });
  ss.setActiveSheet(ss.getSheetByName('2026-S47'));
  return { g: g, ctx: ctx, ss: ss, f: f, sh: ss.getSheetByName('2026-S47') };
}
test('« Vérifier la semaine » (menu) : titre centré, « ½ » retirés devant les chantiers, atelier rangé, colonnes élargies, tâches de départ en colonne K', () => {
  const p = ancien();
  p.g.ui.reponses = ['OK'];
  p.ctx.menuVerifier();
  egal([p.f.lignes[0][1], p.f.lignes[0][2]], ['', 'Semaine 47 — du 16 au 20/11/2026']);
  egal(p.f.lignes[4].slice(2, 5), ['901 LES TILLEULS\n903 LES LILAS', '901 LES TILLEULS\n¾ Mr DUPONT', '901 LES TILLEULS'], 'la part reste devant le texte libre : rien n’est perdu');
  egal(p.f.lignes[7][2], 'Huisseries\n901 LES TILLEULS');
  egal(p.f.largeurs, { 1: 110, 2: 140, 3: 230, 4: 230, 5: 230, 6: 230, 7: 230 }, 'les largeurs posées par la version 1.0 (jamais réglées à la main) deviennent les nouvelles');
  egal(p.g.onglet('PLANNING', 'LISTES').lignes.slice(0, 5).map(l => l[10]), ['Tâches de l’atelier', 'Huisseries', 'Préparation', 'Gaines techniques', 'Vantaux GT']);
  // la case « Vérifier » : une vraie case à cocher, qui marche (au format texte, elle rendrait le texte « TRUE »)
  assert.ok(p.f.cases['2:6'] && !p.f.texteBrut['2:6'] && !p.f.texteBrut['2:2'], 'F2 et B2 ne sont plus au format texte');
  p.sh.getRange(5, 3).setValue('903');
  p.sh.getRange(2, 6).setValue(true);
  egal(p.f.lignes[1][5], true, 'cochée : la valeur est bien « vrai »');
  p.ctx.onEdit({ range: p.sh.getRange(2, 6), source: p.ss });
  egal([p.f.lignes[1][5], p.f.lignes[4][2]], [false, '903 LES LILAS']);
  // une liste de tâches déjà remplie n'est jamais touchée ; une largeur réglée à la main bloque toute remise aux largeurs de départ
  p.g.onglet('PLANNING', 'LISTES').lignes[1][10] = 'Placards';
  p.f.largeurs[3] = 300;
  p.ctx.plgVerifier_(p.ss);
  egal([p.g.onglet('PLANNING', 'LISTES').lignes[1][10], p.f.largeurs[3]], ['Placards', 300]);
});
test('… une largeur déjà réglée à la main sur l’ancien onglet : aucune largeur n’est changée ; « Créer la semaine suivante » sans avoir vérifié : cases rangées quand même', () => {
  const p = ancien();
  p.f.largeurs[4] = 260;
  p.ctx.plgCreerSuivante_(p.ss);
  const n = p.g.onglet('PLANNING', '2026-S48');
  egal(n.lignes[4].slice(2, 5), ['901 LES TILLEULS\n903 LES LILAS', '901 LES TILLEULS\n¾ Mr DUPONT', '901 LES TILLEULS']);
  egal(n.lignes[7][2], 'Huisseries\n901 LES TILLEULS');
  egal(n.largeurs, { 1: 110, 2: 130, 3: 190, 4: 260, 5: 190, 6: 190, 7: 190 }, 'les largeurs de l’onglet de départ, telles quelles');
  p.ctx.plgVerifier_(p.ss, p.sh);
  egal(p.f.largeurs, { 1: 110, 2: 130, 3: 190, 4: 260, 5: 190, 6: 190, 7: 190 });
});
test('… si Google rend le texte « TRUE » pour la case cochée (case restée au format texte) : la vérification part quand même', () => {
  const p = avecSemaine();
  p.sh.getRange(7, 3).setValue('901+903');
  p.f.texteBrut['2:6'] = true; p.sh.getRange(2, 6).setValue(true);
  egal(p.f.lignes[1][5], 'TRUE');
  p.ctx.onEdit({ range: p.sh.getRange(2, 6), source: p.ss });
  egal([p.f.lignes[1][5], p.f.lignes[6][2]], [false, '901 LES TILLEULS\n903 LES LILAS']);
});

console.log('Lot 11.1 (planning 1.1) — les largeurs des colonnes');
test('largeurs de départ plus larges ; celles réglées à la main ne sont plus écrasées (« Vérifier », « Ajouter un gars ») et sont reprises par la semaine suivante', () => {
  const g = creerFaux({ classeurs: { PLANNING: { nom: 'Planning Loué', onglets: { 'Feuille 1': [] } } }, actif: 'PLANNING' });
  const ctx = charger(g, ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'Onglets.gs', 'Affiche.gs', 'Planning.gs']), ss = g.classeurs.PLANNING.api;
  ctx.plgInstaller_(ss);
  const f = g.onglet('PLANNING', '2026-S47');
  egal(f.largeurs, { 1: 110, 2: 140, 3: 230, 4: 230, 5: 230, 6: 230, 7: 230 }, 'à l’installation : les largeurs de départ');
  egal(g.onglet('PLANNING', 'LISTES').lignes.slice(1, 5).map(l => l[10]), ['Huisseries', 'Préparation', 'Gaines techniques', 'Vantaux GT'], 'LISTES, colonne K : des tâches de départ');
  f.largeurs[2] = 180; f.largeurs[4] = 310;                         // Franck élargit deux colonnes à la main
  ss.setActiveSheet(ss.getSheetByName('2026-S47'));
  ctx.plgAjouter_(ss, 'Kévin L.', 'pose');
  ctx.plgVerifier_(ss);
  egal(f.largeurs, { 1: 110, 2: 180, 3: 230, 4: 310, 5: 230, 6: 230, 7: 230 }, 'rien n’est écrasé');
  ctx.plgCreerSuivante_(ss);
  egal(g.onglet('PLANNING', '2026-S48').largeurs, { 1: 110, 2: 180, 3: 230, 4: 310, 5: 230, 6: 230, 7: 230 }, 'la semaine suivante reprend les largeurs réglées');
});

console.log('Lot 11.1 (planning 1.1) — l’affiche A3 en un geste (menu ou raccourci clavier)');
test('« Affiche A3 » vérifie d’abord la semaine, refait l’affiche, puis montre les remarques et le bouton qui imprime (le PDF en secours)', () => {
  const p = avecSemaine();
  p.sh.getRange(7, 3).setValue('901+903');
  const r = p.ctx.menuAffiche();
  egal([r.nom, r.remarques.length], ['2026-S47', 1]);
  egal(p.f.lignes[6][2], '901 LES TILLEULS\n903 LES LILAS', 'la semaine a été vérifiée avant');
  egal(p.g.onglet('PLANNING', 'AFFICHE A3').lignes[4][2], '901 Tilleuls\n903 LES LILAS', 'l’affiche part de la semaine vérifiée');
  egal([p.g.ui.fenetres.length, p.g.ui.alertes.length], [1, 0]);
  const fen = p.g.ui.fenetres[0];
  egal(fen.titre, 'Affiche A3 — semaine 2026-S47');
  assert.ok(fen.html.indexOf('Mr DUPONT') > -1 && fen.html.indexOf('onclick="imprimer()"') > -1 && fen.html.indexOf('ouvre le PDF A3') > -1, fen.html);
  assert.ok(fen.html.indexOf('window.open') < 0 && fen.html.indexOf('setTimeout(imprimer') < 0, 'avec des remarques, rien ne s’ouvre tout seul');
  assert.ok(fen.html.indexOf('@page{size:A3 landscape') > -1 && fen.html.indexOf('<span class="n">901</span> Tilleuls<br><span class="n">903</span> LES LILAS') > -1, 'la fenêtre porte l’affiche à imprimer, de la semaine vérifiée');
  egal(r.remarques.length > 0 && fen.hauteur > 400, true);
  assert.ok(/export\?format=pdf&amp;gid=\d+&amp;size=A3.*&amp;range=A1:G7"/.test(fen.html), fen.html);
  assert.ok(/^⚠ 1 remarque \(19\/11 à 16 h 10\)/.test(p.f.lignes[1][6]));
});
test('… sans remarque, la fenêtre d’impression s’ouvre toute seule ; relancée depuis l’onglet de l’affiche, c’est la MÊME semaine qui est refaite (pas la dernière créée)', () => {
  const p = avecSemaine();
  p.sh.getRange(5, 4).setValue('920');
  p.ctx.plgCreerSuivante_(p.ss);
  p.ss.setActiveSheet(p.sh);
  p.ctx.menuAffiche();
  assert.ok(/setTimeout\(imprimer,400\);<\/script>$/.test(p.g.ui.fenetres[0].html) && p.g.ui.fenetres[0].html.indexOf('window.open') < 0, p.g.ui.fenetres[0].html.slice(-400));
  assert.ok(p.g.ui.fenetres[0].html.indexOf('href="https://docs.google.com/spreadsheets/d/PLANNING/export?format=pdf') > -1, 'le lien du PDF reste là, en secours');
  egal(p.ss.getActiveSheet().getName(), 'AFFICHE A3');
  const r = p.ctx.menuAffiche();
  egal([r.nom, p.g.ui.fenetres[1].titre], ['2026-S47', 'Affiche A3 — semaine 2026-S47']);
  assert.ok(/Semaine 2026-S47, préparée/.test(p.g.onglet('PLANNING', 'AFFICHE A3').lignes[1][8]));
});
test('… si la fenêtre ne peut pas s’ouvrir : un message simple, avec les remarques et le chemin du PDF', () => {
  const p = avecSemaine();
  p.g.ui.fenetrePanne = true;
  p.ctx.menuAffiche();
  egal(p.g.ui.fenetres.length, 0);
  const a = p.g.ui.alertes[p.g.ui.alertes.length - 1];
  assert.ok(a.titre === 'Affiche A3 — semaine 2026-S47' && /Mr DUPONT/.test(a.texte) && /Ouvrir le PDF de l’affiche/.test(a.texte), j(a));
});
test('… onglet illisible : rien n’est préparé, le message dit pourquoi', () => {
  const p = avecSemaine();
  p.f.lignes[0][7] = '';
  egal(p.ctx.menuAffiche(), null);
  assert.ok(/Pas fait : l’onglet « 2026-S47 » n’est pas lisible/.test(p.g.ui.alertes[0].texte), p.g.ui.alertes[0].texte);
  egal(p.g.onglet('PLANNING', 'AFFICHE A3'), null);
});

console.log('Lot 11.1 — l’affiche A3');
test('onglet « AFFICHE A3 » : une ligne par gars, pose et atelier ensemble, chantiers en gras et l’un sous l’autre, lien vers le PDF hors de la zone imprimée', () => {
  const p = avecSemaine();
  const r = p.ctx.plgAffiche_(p.ss);
  const a = p.g.onglet('PLANNING', 'AFFICHE A3');
  egal(a.lignes[0][0], 'PLANNING LOUÉ — Semaine 47 — du 16 au 20/11/2026');
  egal(a.lignes.slice(1).map(l => l[1]), ['Nom', '', 'Bruno M.', 'Kévin L.', '', 'Thomas R.']);
  egal(a.lignes[4].slice(0, 7), ['Plateau 1', 'Kévin L.', '901 Tilleuls', '901 Tilleuls', '901 Tilleuls\n903 LES LILAS\nFourgon 2', 'Absent', 'Congés']);
  egal([a.fonds['5:6'], a.fonds['5:7'], a.fonds['4:5'], a.fonds['7:5']], ['#666666', '#666666', '#666666', '#FFFFFF'], 'planning 1.4 : les absences sur fond gris foncé (« Bureau », à l’atelier, n’en est pas une)');
  egal([a.textes['5:6'], a.textes['5:5']], ['#FFFFFF', '#000000'], 'texte blanc sur le gris foncé');
  egal(a.lignes[6].slice(1, 3), ['Thomas R.', 'Huisseries 901, 903']);
  egal([a.fonds['5:1'], a.fonds['5:3'], a.fonds['5:5'], a.fonds['4:3']], ['#FFE0B2', '#FFE0B2', '#C8E6C9', '#C8E6C9'], 'la ligne a la couleur du véhicule du gars ; le mercredi, Kévin monte dans le Fourgon 2 de Bruno : la case prend sa couleur, et « Fourgon 2 » est écrit en bas de la case');
  egal(a.fusions, ['1:1:1:7'], 'le titre (semaine et dates) est centré sur toute la largeur');
  egal(a.riches['5:3'].map(x => [x.debut, x.fin, x.gras, x.taille ? x.taille < r.taille : null]), [[0, 3, false, true], [3, 12, true, null]], 'le numéro du chantier petit et maigre, son nom en gras');
  egal(a.riches['5:5'].map(x => [x.debut, x.fin, x.gras]), [[0, 3, false], [3, 13, true], [13, 16, false], [16, 26, true], [27, 36, false]], 'deux chantiers l’un sous l’autre, puis le véhicule du jour, maigre');
  assert.ok(a.riches['5:5'][4].taille < a.tailles['5:5'], 'le véhicule du jour est écrit plus petit que le reste de la case');
  egal([a.gras['5:1'], a.gras['5:2'], a.gras['5:3'], a.gras['7:2'], a.gras['7:3']], ['normal', 'bold', 'bold', 'bold', 'bold'], 'le nom du gars et ses chantiers en gras, à la pose comme à l’atelier');
  egal(a.hauteurs[5], a.hauteurs[4], 'planning 1.3 : la ligne de Kévin (deux chantiers le mercredi) a la même hauteur que celle de Bruno');
  assert.ok(a.tailles['5:3'] === r.taille && a.tailles['5:5'] <= r.taille, 'c’est la taille du texte qui change, case par case : un chantier seul ' + a.tailles['5:3'] + ', deux ' + a.tailles['5:5'] + ', base ' + r.taille);
  assert.ok(Math.abs(Object.keys(a.hauteurs).slice(0, 7).reduce((s, l) => s + a.hauteurs[l], 0) - Math.round(281 * 3.7795)) <= 7, 'les sept lignes remplissent la feuille A3');
  assert.ok(r.html.indexOf('<table id="affiche"') === 0 && r.html.indexOf('Kévin L.') > -1, 'la même affiche, en page à imprimer');
  egal(a.riches['2:3'], [], 'les titres des jours ne sont pas touchés');
  assert.ok(/^=HYPERLINK\("https:\/\/docs\.google\.com\/spreadsheets\/d\/PLANNING\/export\?format=pdf&gid=\d+&size=A3&portrait=false&scale=4.*&range=A1:G7";"Ouvrir le PDF de l’affiche"\)$/.test(a.formules['1:9']), a.formules['1:9']);
  assert.ok(/Semaine 2026-S47, préparée le 19\/11 à 16:10/.test(a.lignes[1][8]), a.lignes[1][8]);
  assert.ok(r.taille >= 14, 'texte en ' + r.taille + ' points');
  egal(Object.keys(a.largeurs).length >= 7, true);
});
test('refaite après un changement : l’ancienne affiche est entièrement remplacée (aucune ligne d’avant ne reste)', () => {
  const p = avecSemaine();
  p.ctx.plgAffiche_(p.ss);
  p.ss.setActiveSheet(p.sh);
  p.ctx.plgRetirer_(p.ss, 'Kévin L.', false); p.ctx.plgRetirer_(p.ss, 'Thomas R.', false);
  p.ctx.plgAffiche_(p.ss);
  const a = p.g.onglet('PLANNING', 'AFFICHE A3');
  egal(a.lignes.filter(l => l.some(v => v !== '' && v !== undefined)).map(l => l[1]), ['', 'Nom', '', 'Bruno M.']);
  egal(p.g.noms('PLANNING').filter(n => n === 'AFFICHE A3').length, 1);
});

console.log('Lot 11.1 — ce programme ne sort pas du Sheet');
test('le programme du planning n’appelle ni Drive, ni mail, ni adresse extérieure, ni un autre classeur', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'planning', 'Planning.gs'), 'utf8').replace(/\/\/.*$/gm, '');
  ['DriveApp', 'GmailApp', 'MailApp', 'UrlFetchApp', 'openById', 'openByUrl', 'ScriptApp', 'PropertiesService'].forEach(m => assert.ok(code.indexOf(m) < 0, m + ' ne doit pas apparaître dans Planning.gs'));
  const p = avecSemaine();
  p.ctx.plgCreerSuivante_(p.ss); p.ctx.plgAffiche_(p.ss); p.ctx.plgVerifier_(p.ss);
  egal([Object.keys(p.g.fichiers).length, p.g.exports.length, p.g.crees.length, p.g.classeurs.PLANNING.ouvertures], [0, 0, 0, 0]);
});
test('aucun nom réel, aucun identifiant, aucune adresse dans les fichiers du planning (le dépôt est public)', () => {
  ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'Affiche.gs', 'Planning.gs', 'Publication.gs'].forEach(f => {
    const code = fs.readFileSync(path.join(__dirname, '..', 'planning', f), 'utf8');
    assert.ok(!/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/.test(code), f + ' : une adresse e-mail');
    assert.ok(!/[-\w]{40,}/.test(code.replace(/═+/g, '')), f + ' : une longue chaîne qui ressemble à un identifiant Google');
  });
});

console.log('\nPlanning 1.3 — par la frappe : le binôme, « +903 » et « -903 », les tâches hors liste');
test('binôme : la saisie d’un gars se recopie chez son équipier du jour (même véhicule ce jour-là), le suit, et s’arrête dès que la case est changée à la main', () => {
  const p = avecSemaine();
  // lignes : 5 Bruno (Fourgon 2), 6 son véhicule du jour, 7 Kévin (Plateau 1), 8 son véhicule du jour ; colonne 6 = jeudi
  const taper = (l, c, v, avant) => { p.sh.getRange(l, c).setValue(v); p.ctx.onEdit({ range: p.sh.getRange(l, c), source: p.ss, oldValue: avant }); return p.f.lignes[l - 1][c - 1]; };
  taper(7, 6, '');                                   // le jeudi de Kévin est libre…
  taper(8, 6, 'Fourgon 2');                          // … et ce jour-là il monte dans le Fourgon 2 de Bruno
  taper(5, 6, '');
  egal(taper(5, 6, '920'), '920 MAIRIE');
  egal(p.f.lignes[6][5], '920 MAIRIE', 'Kévin, équipier de Bruno le jeudi, reçoit le chantier');
  egal(p.f.riches['7:6'], [{ debut: 0, fin: 3, taille: 8, gras: false }], 'écrit comme une saisie : le numéro en petit');
  assert.ok(/^Mémoire du binôme/.test(p.f.notes['1:8']), 'la mémoire est dans la note de la case H1 (colonne cachée), nulle part ailleurs');
  egal(p.f.lignes[6][3], '901 LES TILLEULS', 'le mardi, où ils n’ont pas le même véhicule, rien n’a bougé');
  egal(taper(5, 6, '903', '920 MAIRIE'), '903 LES LILAS');
  egal(p.f.lignes[6][5], '903 LES LILAS', 'Bruno change : Kévin suit');
  // « +901 » ajoute, « -903 » retire, et l'équipier suit toujours
  egal(taper(5, 6, '+901', '903 LES LILAS'), '903 LES LILAS\n901 LES TILLEULS');
  egal(p.f.lignes[6][5], '903 LES LILAS\n901 LES TILLEULS');
  egal(taper(5, 6, '-903', '903 LES LILAS\n901 LES TILLEULS'), '901 LES TILLEULS');
  egal(p.f.lignes[6][5], '901 LES TILLEULS');
  // une absence ne se recopie jamais ; l'équipier garde son chantier
  egal(taper(5, 6, 'cong', '901 LES TILLEULS'), 'Congés');
  egal(p.f.lignes[6][5], '901 LES TILLEULS');
  egal(taper(5, 6, '920', 'Congés'), '920 MAIRIE');
  egal(p.f.lignes[6][5], '920 MAIRIE', 'il suit de nouveau');
  // Kévin change sa case à la main : elle ne suit plus
  egal(taper(7, 6, 'Absent', '920 MAIRIE'), 'Absent');
  egal(p.f.lignes[4][5], '920 MAIRIE', 'la case de Bruno (tapée à la main) ne bouge pas');
  egal(taper(5, 6, '903', '920 MAIRIE'), '903 LES LILAS');
  egal(p.f.lignes[6][5], 'Absent');
  assert.ok(!p.f.notes['1:8'], 'plus rien à retenir : la note est retirée');
  // une case déjà remplie n'est jamais écrasée (lundi : Bruno 903, Kévin 901, véhicules différents de toute façon)
  egal(p.f.lignes[6][2], '901 LES TILLEULS');
});
test('« +903 » et « -901 » dans une case remplie : ajouter ou retirer un chantier sans retaper la case ; lus aussi si Google en a fait une formule', () => {
  const p = avecSemaine();
  const taper = (l, c, v, avant) => { p.sh.getRange(l, c).setValue(v); p.ctx.onEdit({ range: p.sh.getRange(l, c), source: p.ss, oldValue: avant }); return p.f.lignes[l - 1][c - 1]; };
  egal(taper(7, 3, '+903', '901 LES TILLEULS'), '901 LES TILLEULS\n903 LES LILAS');
  egal(taper(7, 3, '+ 920', '901 LES TILLEULS\n903 LES LILAS'), '901 LES TILLEULS\n903 LES LILAS\n920 MAIRIE');
  egal(taper(7, 3, -901, '901 LES TILLEULS\n903 LES LILAS\n920 MAIRIE'), '903 LES LILAS\n920 MAIRIE', '« -901 » lu comme un nombre par Google');
  egal(taper(7, 3, '901 903'), '901 LES TILLEULS\n903 LES LILAS', 'deux numéros séparés par une espace');
  egal(taper(7, 3, '- voir avec Paul', '901 LES TILLEULS'), '- voir avec Paul', 'un texte qui commence par un tiret reste un texte');
  // Google a fait de « +903 » une formule : c'est la formule qui est relue
  p.sh.getRange(7, 4).setFormula('=+903'); p.ctx.onEdit({ range: p.sh.getRange(7, 4), source: p.ss, oldValue: '901 LES TILLEULS' });
  egal(p.f.lignes[6][3], '901 LES TILLEULS\n903 LES LILAS');
  // à l'atelier (ligne 10) aussi
  egal(taper(10, 4, 'hui 901 903 plac 920'), 'Huisseries\n901 LES TILLEULS\n903 LES LILAS\nPlacards\n920 MAIRIE');
  egal(taper(10, 4, '-903', 'Huisseries\n901 LES TILLEULS\n903 LES LILAS\nPlacards\n920 MAIRIE'), 'Huisseries\n901 LES TILLEULS\nPlacards\n920 MAIRIE');
  egal(p.f.riches['10:4'].filter(x => x.gras).map(x => [x.debut, x.fin]), [[0, 10], [28, 36]], 'les deux tâches en gras');
});
test('atelier : une tâche hors liste est présentée comme les autres ; « Vérifier la semaine » propose de l’ajouter à LISTES, colonne K', () => {
  const p = avecSemaine();
  p.sh.getRange(10, 4).setValue('gaines spéciales 920'); p.ctx.onEdit({ range: p.sh.getRange(10, 4), source: p.ss });
  egal(p.f.lignes[9][3], 'Gaines spéciales\n920 MAIRIE');
  egal(p.f.riches['10:4'], [{ debut: 0, fin: 16, gras: true }, { debut: 17, fin: 20, taille: 8, gras: false }], 'en gras, au-dessus de son chantier, comme une tâche de la liste');
  const li = p.g.onglet('PLANNING', 'LISTES'), taches = () => li.lignes.slice(1).map(l => l[10]).filter(Boolean);
  const avant = taches();
  p.g.ui.reponses.push('OK', 'NO');                 // la fenêtre des remarques, puis « Les ajouter ? » : non
  let r = p.ctx.menuVerifier();
  egal(r.horsListe, ['Gaines spéciales']);
  egal([r.ajoutees, taches()], [undefined, avant], 'refusé : la liste ne change pas');
  r = p.ctx.menuVerifier();                         // cette fois : oui (réponse par défaut du faux)
  egal(r.ajoutees, 1);
  egal(taches(), avant.concat(r.horsListe), 'ajoutées sous les autres');
  assert.ok(p.g.ui.alertes.some(x => /Les ajouter à la liste/.test(j(x))), 'la question est posée');
  r = p.ctx.menuVerifier();
  egal(r.horsListe, [], 'elles sont maintenant dans la liste : plus rien à proposer');
  egal(taches().length, avant.length + 1, 'jamais de doublon');
});
test('« Créer la semaine suivante » range les onglets : ACCUEIL, la semaine en cours, la suivante ; les onglets techniques sont masqués, jamais supprimés', () => {
  const p = avecSemaine();
  const avant = p.g.noms('PLANNING').slice().sort();
  const r = p.ctx.menuSemaineSuivante();
  egal([r.ok, r.nom], [true, '2026-S48']);
  const noms = p.g.noms('PLANNING');
  egal(noms.slice(0, 3), ['ACCUEIL', '2026-S47', '2026-S48']);
  egal(noms.slice().sort(), avant.concat(['2026-S48', 'ACCUEIL']).sort(), 'aucun onglet supprimé');
  egal([p.g.onglet('PLANNING', 'LISTES').cache, !!p.g.onglet('PLANNING', '2026-S48').cache, !!p.g.onglet('PLANNING', 'ACCUEIL').cache], [true, false, false]);
  egal(p.ss.getActiveSheet().getName(), '2026-S48', 'la nouvelle semaine reste ouverte');
  // la saisie marche toujours avec LISTES masqué
  const sh = p.ss.getSheetByName('2026-S48');
  sh.getRange(5, 3).setValue('920'); p.ctx.onEdit({ range: sh.getRange(5, 3), source: p.ss });
  egal(p.g.onglet('PLANNING', '2026-S48').lignes[4][2], '920 MAIRIE');
  // « Afficher les onglets cachés » les réaffiche
  p.ctx.menuAfficherOngletsCaches();
  egal(!!p.g.onglet('PLANNING', 'LISTES').cache, false);
});
test('relecture du 09/12 — binôme : une case tapée chez l’équipier pendant le traitement n’est pas écrasée ; un collage sur les deux lignes non plus', () => {
  const p = avecSemaine();
  const taper = (l, c, v, avant) => { p.sh.getRange(l, c).setValue(v); p.ctx.onEdit({ range: p.sh.getRange(l, c), source: p.ss, oldValue: avant }); return p.f.lignes[l - 1][c - 1]; };
  taper(7, 6, ''); taper(8, 6, 'Fourgon 2'); taper(5, 6, '');
  // quelqu'un tape « Congés » chez Kévin entre la lecture du programme (lancé par la frappe chez Bruno) et son écriture
  const vrai = p.ctx.plBinome_;
  p.ctx.plBinome_ = function () { const r = vrai.apply(null, arguments); p.sh.getRange(7, 6).setValue('Congés'); return r; };
  egal(taper(5, 6, '920'), '920 MAIRIE');
  p.ctx.plBinome_ = vrai;
  egal(p.f.lignes[6][5], 'Congés', 'la case de Kévin est relue avant d’être écrite : elle garde ce qui vient d’y être tapé');
  assert.ok(!p.f.notes['1:8'], 'et elle ne suit pas Bruno');
  // Kévin suit Bruno, puis un collage couvre les deux lignes : chacun garde ce qui a été collé
  taper(7, 6, '', 'Congés');
  taper(5, 6, '920', '920 MAIRIE');
  egal(p.f.lignes[6][5], '920 MAIRIE', 'il suit');
  p.sh.getRange(5, 6).setValue('903'); p.sh.getRange(6, 6).setValue(''); p.sh.getRange(7, 6).setValue('901 LES TILLEULS');
  p.ctx.onEdit({ range: p.sh.getRange(5, 6, 3, 1), source: p.ss });
  egal([p.f.lignes[4][5], p.f.lignes[6][5]], ['903 LES LILAS', '901 LES TILLEULS']);
});
test('relecture du 09/12 — « +999 » (numéro hors liste) ne remplace jamais la case : elle garde ses chantiers ; à l’atelier, « +plac 903 » s’ajoute dessous', () => {
  const p = avecSemaine();
  const taper = (l, c, v, avant) => { p.sh.getRange(l, c).setValue(v); p.ctx.onEdit({ range: p.sh.getRange(l, c), source: p.ss, oldValue: avant }); return p.f.lignes[l - 1][c - 1]; };
  egal(taper(7, 3, '+999', '901 LES TILLEULS'), '901 LES TILLEULS');
  egal(taper(7, 3, '+903 999', '901 LES TILLEULS'), '901 LES TILLEULS', 'un seul numéro inconnu : rien n’est changé');
  egal(taper(7, 3, '-999', '901 LES TILLEULS'), '901 LES TILLEULS');
  egal(taper(10, 4, 'hui 901'), 'Huisseries\n901 LES TILLEULS');
  egal(taper(10, 4, '+plac 903', 'Huisseries\n901 LES TILLEULS'), 'Huisseries\n901 LES TILLEULS\nPlacards\n903 LES LILAS');
  egal(taper(10, 4, '+999', 'Huisseries\n901 LES TILLEULS\nPlacards\n903 LES LILAS'), 'Huisseries\n901 LES TILLEULS\nPlacards\n903 LES LILAS');
});

console.log('\n' + reussis + ' test(s) réussi(s)' + (process.exitCode ? ' — DES TESTS ONT ÉCHOUÉ' : ''));

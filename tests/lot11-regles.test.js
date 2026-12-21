// Tests du lot 11.1 — les RÈGLES du planning (planning/Regles.gs), sans aucun Google : node tests/lot11-regles.test.js
// Tous les noms sont inventés.
'use strict';
const assert = require('assert');
const { creerFaux, charger } = require('./faux-google-planning');

const R = charger(creerFaux(), ['Regles.gs']);
const j = x => JSON.stringify(x);
const egal = (a, b, m) => assert.strictEqual(j(a), j(b), m);
let reussis = 0;
function test(nom, fn) {
  try { fn(); reussis++; console.log('  ✓ ' + nom); }
  catch (e) { console.log('  ✗ ' + nom + '\n    ' + String(e.stack || e.message).split('\n').slice(0, 7).join('\n    ')); process.exitCode = 1; }
}
const CHANTIERS = [{ numero: '901', nom: 'LES TILLEULS', court: 'Tilleuls' }, { numero: '903', nom: 'LES LILAS', court: '' }, { numero: '90', nom: 'ÉCOLE DU BOURG', court: '' },
  { numero: '912', nom: 'RÉSIDENCE DE L’HÔPITAL', court: 'Rés. Hôpital' }, { numero: '920', nom: 'MAIRIE', court: '' }, { numero: '921', nom: 'MAISON DUPONT', court: '' }];
const index = R.plIndex_(CHANTIERS, R.lire('PL_CAS'));

console.log('Lot 11.1 — les semaines');
test('lundi d’un jour, décalage, passage de mois et d’année', () => {
  egal(R.plLundi_('2026-11-19'), '2026-11-16');
  egal(R.plLundi_('2026-11-16'), '2026-11-16');
  egal(R.plLundi_('2026-11-22'), '2026-11-16', 'un dimanche appartient à la semaine qui finit');
  egal(R.plDecaler_('2026-12-28', 7), '2027-01-04');
  egal(R.plDecaler_('2028-02-28', 1), '2028-02-29', 'année bissextile');
});
test('numéro de semaine ISO : 2026 a 53 semaines, puis 2027-S01', () => {
  egal(R.plSemaine_('2026-11-19'), { annee: 2026, semaine: 47 });
  egal(R.plSemaine_('2026-12-28'), { annee: 2026, semaine: 53 });
  egal(R.plSemaine_('2027-01-01'), { annee: 2026, semaine: 53 }, 'le 1er janvier 2027 est encore dans la semaine 53 de 2026');
  egal(R.plSemaine_('2027-01-04'), { annee: 2027, semaine: 1 });
  egal(R.plSemaine_('2025-12-29'), { annee: 2026, semaine: 1 }, 'le 29/12/2025 est déjà dans la semaine 1 de 2026');
  egal(R.plSemaine_('2024-12-30'), { annee: 2025, semaine: 1 });
});
test('nom de l’onglet et retour : « 2026-S48 » ↔ lundi ; un nom qui n’est pas une vraie semaine est refusé', () => {
  egal(R.plNomOnglet_('2026-11-23'), '2026-S48');
  egal(R.plLundiDeNom_('2026-S48'), '2026-11-23');
  egal(R.plNomOnglet_('2026-12-28'), '2026-S53');
  egal(R.plLundiDeNom_('2026-S53'), '2026-12-28');
  egal(R.plLundiDeNom_('2027-S01'), '2027-01-04');
  egal(R.plLundiDeNom_('2025-S53'), '', '2025 n’a pas de semaine 53');
  ['LISTES', 'AFFICHE A3', '2026-S00', '2026-S54', '2026-S4', 'S48', '2026-s48 '].forEach(n => egal(R.plLundiDeNom_(n), '', n));
  // toutes les semaines de 2024 à 2032 : aller et retour
  for (let l = '2024-01-01'; l < '2033-01-01'; l = R.plDecaler_(l, 7)) egal(R.plLundiDeNom_(R.plNomOnglet_(l)), l, l);
});
test('la semaine suivante de S53 est 2027-S01', () => {
  egal(R.plNomOnglet_(R.plDecaler_(R.plLundiDeNom_('2026-S53'), 7)), '2027-S01');
  egal(R.plNomOnglet_(R.plDecaler_(R.plLundiDeNom_('2027-S52'), 7)), '2028-S01', '2027 n’a que 52 semaines');
});
test('titres, en-têtes et nom du PDF, y compris à cheval sur deux mois ou deux années', () => {
  egal(R.plTitre_('2026-11-23'), 'Semaine 48 — du 23 au 27/11/2026');
  egal(R.plTitre_('2026-11-30'), 'Semaine 49 — du 30/11 au 04/12/2026');
  egal(R.plTitre_('2026-12-28'), 'Semaine 53 — du 28/12/2026 au 01/01/2027');
  egal(R.plNomFichier_('2026-11-23'), 'Planning S48 du 23 au 27-11');
  egal(R.plNomFichier_('2026-11-30'), 'Planning S49 du 30-11 au 04-12');
  egal(R.plNomFichier_('2026-12-28'), 'Planning S53 du 28-12 au 01-01');
  assert.ok(!/[\/\\:*?"<>|]/.test(R.plNomFichier_('2026-12-28')), 'aucun caractère interdit dans un nom de fichier');
  egal(R.plEntetes_('2026-11-30'), ['Véhicule', 'Nom', 'Lundi 30/11', 'Mardi 01/12', 'Mercredi 02/12', 'Jeudi 03/12', 'Vendredi 04/12']);
});

console.log('Lot 11.1 — la saisie');
test('« 901 » + Entrée → « 901 LES TILLEULS » ; le numéro exact d’abord (« 90 » n’est pas « 901 »)', () => {
  egal(R.plCompleter_('901', index), '901 LES TILLEULS');
  egal(R.plCompleter_(901, index), '901 LES TILLEULS', 'un nombre tapé dans une case non « texte »');
  egal(R.plCompleter_('90', index), '90 ÉCOLE DU BOURG');
  egal(R.plCompleter_(' 901  les  til ', index), '901 LES TILLEULS');
  egal(R.plCompleter_('901 LES TILLEULS', index), '901 LES TILLEULS', 'déjà complet : inchangé');
  egal(R.plCompleter_('901 pose des plinthes', index), '901 pose des plinthes', 'un texte après le numéro est gardé');
});
test('le début d’un nom de chantier complète s’il n’y en a qu’un ; sinon rien n’est deviné', () => {
  egal(R.plCompleter_('91', index), '912 RÉSIDENCE DE L’HÔPITAL', 'un seul chantier commence par 91');
  egal(R.plCompleter_('92', index), '92', 'deux chantiers commencent par 92 : on ne devine pas');
  egal(R.plCompleter_('9', index), '9', 'un seul caractère : rien');
});
test('saisie libre : acceptée telle quelle, jamais refusée', () => {
  egal(R.plCompleter_('Mr DUPONT', index), 'Mr DUPONT');
  egal(R.plCompleter_('12 rue des Lilas', index), '12 rue des Lilas');
  egal(R.plCompleter_('', index), '');
  egal(R.plCompleter_(null, index), '');
  egal(R.plCompleter_('   ', index), '');
});
test('les autres cas : en entier ou par leur début, sans accents ni majuscules', () => {
  egal(R.plCompleter_('absent', index), 'Absent');
  egal(R.plCompleter_('abs', index), 'Absent');
  egal(R.plCompleter_('CONGES', index), 'Congés');
  egal(R.plCompleter_('cong', index), 'Congés');
  egal(R.plCompleter_('ecole', index), 'École');
  egal(R.plCompleter_('for', index), 'Formation');
  egal(R.plCompleter_('sav', index), 'SAV / divers');
  egal(R.plCompleter_('fe', index), 'fe', 'deux lettres : trop court');
  egal(R.plCompleter_('rtt', index), 'RTT');
  egal(R.plCompleter_('recup', index), 'Récupération');
});
test('plusieurs chantiers dans la journée : « 901 + 903 » → les chantiers l’un sous l’autre, SANS part devant (jusqu’à 4)', () => {
  egal(R.plCompleter_('901 + 903', index), '901 LES TILLEULS\n903 LES LILAS');
  egal(R.plCompleter_('901 ; 903', index), '901 LES TILLEULS\n903 LES LILAS');
  egal(R.plCompleter_('901;903', index), '901 LES TILLEULS\n903 LES LILAS');
  egal(R.plCompleter_('901+903', index), '901 LES TILLEULS\n903 LES LILAS', 'sans espaces autour du +');
  egal(R.plCompleter_('901\n903', index), '901 LES TILLEULS\n903 LES LILAS');
  egal(R.plCompleter_('901 + 903 + 920', index), '901 LES TILLEULS\n903 LES LILAS\n920 MAIRIE');
  egal(R.plCompleter_('901 + 903 + 920 + abs', index), '901 LES TILLEULS\n903 LES LILAS\n920 MAIRIE\nAbsent');
});
test('une part (« ½ », « 1/4 ») devant un chantier est retirée ; devant une absence elle est gardée (demi-journée d’absence)', () => {
  egal(R.plCompleter_('1/4 901 + 903', index), '901 LES TILLEULS\n903 LES LILAS');
  egal(R.plCompleter_('3/4 901 + 1/4 903', index), '901 LES TILLEULS\n903 LES LILAS');
  egal(R.plCompleter_('1/2 901', index), '901 LES TILLEULS');
  egal(R.plCompleter_('½ 901 LES TILLEULS\n½ 903 LES LILAS', index), '901 LES TILLEULS\n903 LES LILAS', 'une case d’une ancienne semaine est nettoyée');
  egal(R.plCompleter_('1/2 cong + 901', index), '½ Congés\n901 LES TILLEULS');
  egal(R.plCompleter_('½ Congés\n901 LES TILLEULS', index), '½ Congés\n901 LES TILLEULS', 'ce que le programme des absences écrit n’est pas touché');
  egal(R.plCompleter_('901 + 1/2 abs', index), '901 LES TILLEULS\n½ Absent');
  egal(R.plCompleter_('½ Bureau', index), 'Bureau', '« Bureau » n’est pas une absence');
  egal([R.plEstAbsence_('congés'), R.plEstAbsence_('Atelier'), R.plEstAbsence_('901 LES TILLEULS')], [true, false, false]);
});
test('un « + » dans un texte n’est PAS une coupure : « 901 R+1 », un chantier « RÉSIDENCE A+B », une tâche d’atelier', () => {
  const avecPlus = R.plIndex_(CHANTIERS.concat([{ numero: '905', nom: 'RÉSIDENCE A+B', court: '' }, { numero: '906', nom: 'LOT 1 ; LOT 2', court: '' }]), R.lire('PL_CAS'));
  egal(R.plCompleter_('901 R+1', avecPlus), '901 R+1');
  egal(R.plCompleter_('901 LES TILLEULS R+2', avecPlus), '901 LES TILLEULS R+2');
  egal(R.plCompleter_('Mr DUPONT R+1', avecPlus), 'Mr DUPONT R+1');
  egal(R.plCompleter_('905', avecPlus), '905 RÉSIDENCE A+B');
  egal(R.plCompleter_('905 RÉSIDENCE A+B', avecPlus), '905 RÉSIDENCE A+B', 'choisi dans la liste : jamais coupé');
  egal(R.plCompleter_('906 LOT 1 ; LOT 2', avecPlus), '906 LOT 1 ; LOT 2');
  egal(R.plCompleter_('905 + 901', avecPlus), '905 RÉSIDENCE A+B\n901 LES TILLEULS');
  egal(R.plCompleter_('905+901', avecPlus), '905 RÉSIDENCE A+B\n901 LES TILLEULS', 'collé : coupé seulement si chaque morceau est un numéro connu');
  egal(R.plCompleter_('901+R', avecPlus), '901+R');
  // … et relu, rangé, vérifié, affiché : toujours le même texte
  ['901 R+1', '905 RÉSIDENCE A+B\n901 LES TILLEULS', '906 LOT 1 ; LOT 2'].forEach(t => {
    egal(R.plCompleter_(R.plCompleter_(t, avecPlus), avecPlus), t, t);
    egal(R.plLireCase_(t, avecPlus).morceaux.length, t.split('\n').length, t);
  });
  egal(R.plTexteAffiche_('905 RÉSIDENCE A+B\n901 LES TILLEULS', avecPlus), '905 RÉSIDENCE A+B\n901 Tilleuls');
  egal(R.plTexteAffiche_('½ 905 RÉSIDENCE A+B\n½ Congés', avecPlus), '905 RÉSIDENCE A+B\n½ Congés', 'ancienne case : la part du chantier n’est plus affichée, celle de l’absence oui');
  const s = { lundi: '2026-11-23', pose: [], atelier: [{ nom: 'Thomas R.', jours: ['Débit R+1', '', '', '', ''] }] };
  egal(R.plVerifier_(s, avecPlus).semaine.atelier[0].jours[0], 'Débit R+1');
});
test('compléter deux fois ne change plus rien (aucune boucle possible)', () => {
  ['901', '901 + 903', '1/4 901 + 903', 'abs', 'Mr DUPONT + 901', '901 + 903 + 920 + 921 + 90', '¾ 901 + 903 + 920'].forEach(t => {
    const une = R.plCompleter_(t, index);
    egal(R.plCompleter_(une, index), une, t);
  });
});
test('lire une case : morceaux, numéros ; une part d’une ancienne semaine est lue et mise de côté ; plus de 4 chantiers : c’est dit, jamais refusé', () => {
  egal(R.plLireCase_('901 LES TILLEULS', index), { morceaux: [{ quarts: 0, texte: '901 LES TILLEULS', numero: '901' }], probleme: '' });
  egal(R.plLireCase_('½ 901 LES TILLEULS\n½ Mr DUPONT', index).morceaux.map(m => [m.quarts, m.texte, m.numero]), [[2, '901 LES TILLEULS', '901'], [2, 'Mr DUPONT', '']]);
  egal(R.plLireCase_('¾ 901\n¾ 903', index).probleme, '', 'les parts ne sont plus comptées');
  egal(R.plLireCase_('901\n903\n920\n921', index).probleme, '');
  egal(R.plLireCase_('901\n903\n920\n921\n90', index).probleme, 'plus de 4 chantiers dans la journée');
  egal(R.plLireCase_('', index), { morceaux: [], probleme: '' });
});
test('le numéro d’une ligne : le PREMIER mot, exact ; une adresse ne devient pas un chantier', () => {
  egal(R.plNumero_('901 LES TILLEULS', index), '901');
  egal(R.plNumero_('9010 autre chose', index), '');
  egal(R.plNumero_('12 rue des Lilas', index), '');
  egal(R.plNumero_('rue 901', index), '');
  egal(R.plNumero_('90 ÉCOLE DU BOURG', index), '90');
});
test('un numéro en double dans la liste ne sert ni à compléter ni à reconnaître un chantier', () => {
  const double = R.plIndex_(CHANTIERS.concat([{ numero: '901', nom: 'UN AUTRE', court: '' }]), R.lire('PL_CAS'));
  egal(R.plNumero_('901 LES TILLEULS', double), '');
  egal(R.plCompleter_('901', double), '901');
  egal(R.plCompleter_('903', double), '903 LES LILAS');
});
test('mots à éviter (santé) : trouvés en mot entier, sans accents ; pas dans le nom d’un chantier de la liste', () => {
  egal(R.plMotAEviter_('Arrêt maladie', index), 'arret');
  egal(R.plMotAEviter_('½ 901 LES TILLEULS\n½ malade', index), 'malade');
  egal(R.plMotAEviter_('HOPITAL', index), 'hopital');
  egal(R.plMotAEviter_('accident de trajet', index), 'accident');
  egal(R.plMotAEviter_('AT', index), 'at');
  egal(R.plMotAEviter_('912 RÉSIDENCE DE L’HÔPITAL', index), '', 'le nom d’un chantier de la liste');
  egal(R.plMotAEviter_('Atelier', index), '', '« at » n’est pas trouvé dans « Atelier »');
  egal(R.plMotAEviter_('Absent', index), '');
  egal(R.plMotAEviter_('Formation', index), '');
  egal(R.plMotAEviter_('', index), '');
});

console.log('Lot 11.1 — le modèle d’une semaine');
const semaine = () => ({ lundi: '2026-11-23', publier: false, etat: '',
  pose: [{ nom: 'Kévin L.', vehicule: 'Plateau 1', jours: ['901 LES TILLEULS', '901 LES TILLEULS', '901 LES TILLEULS\n903 LES LILAS', 'Absent', 'Congés'], vehiculesJour: ['', '', 'Fourgon 2', '', ''] },
    { nom: 'Bruno M.', vehicule: 'Fourgon 2', jours: ['903 LES LILAS', 'Mr DUPONT', 'École', 'Formation', 'Férié'], vehiculesJour: ['', '', '', '', ''] }],
  atelier: [{ nom: 'Thomas R.', jours: ['Huisseries 901, 903\nPlacards 920', '', 'Bureau', '', 'Congés'] }] });
test('grille écrite puis relue : la même semaine (aller et retour)', () => {
  const s = semaine(), grille = R.plGrilleSemaine_(s);
  egal(grille[0][7], '2026-11-23');
  egal(grille[0].slice(0, 3), ['PLANNING LOUÉ', '', 'Semaine 48 — du 23 au 27/11/2026'], 'le titre de la semaine est en C1 : il sera centré au-dessus des cinq jours');
  egal(grille[1].slice(0, 7), ['Publier pour les gars', false, 'Pas encore publié', '', 'Vérifier la semaine ➜', false, ''], 'ligne 2 : la case « Publier » et la case « Vérifier »');
  egal(grille.map(l => l[7]).slice(2), ['', 'T', 'P', 'V', 'P', 'V', 'T', 'A']);
  assert.ok(grille.every(l => l.length === 8), 'toujours 8 colonnes');
  const relue = R.plLireSemaine_(grille);
  egal([relue.lundi, relue.pose, relue.atelier], [s.lundi, s.pose, s.atelier]);
});
test('onglet illisible (colonne H effacée, date fausse, lundi qui n’en est pas un) : rendu « null », jamais deviné', () => {
  const g = R.plGrilleSemaine_(semaine());
  egal(R.plLireSemaine_(g.map(l => l.slice(0, 7))), null);
  const faux = g.map(l => l.slice()); faux[0][7] = '2026-11-24';
  egal(R.plLireSemaine_(faux), null, 'un mardi');
  const sansReperes = g.map((l, i) => { const c = l.slice(); if (i > 1) c[7] = ''; return c; });
  egal(R.plLireSemaine_(sansReperes), null, 'les repères des lignes effacés (la date est encore là) : illisible, pas « une semaine vide »');
  const ligneEnTrop = g.map(l => l.slice()); ligneEnTrop.push(['', 'Ajouté à la main', '901', '', '', '', '', '']);
  egal(R.plLireSemaine_(ligneEnTrop), null, 'une ligne ajoutée à la main sous le tableau, sans repère');
  assert.ok(/repères des lignes .* ont été effacés/.test(R.plPourquoiIllisible_(sansReperes)), R.plPourquoiIllisible_(sansReperes));
  assert.ok(/^la ligne 11 \(« Ajouté à la main »\) n’est pas une ligne du planning/.test(R.plPourquoiIllisible_(ligneEnTrop)), R.plPourquoiIllisible_(ligneEnTrop));
  assert.ok(/date de la semaine/.test(R.plPourquoiIllisible_(faux)));
  egal(R.plPourquoiIllisible_(g), '', 'un onglet lisible : rien à dire');
  egal(R.plLireSemaine_([]), null);
  egal(R.plLireSemaine_(null), null);
});
test('semaine suivante : mêmes gars et véhicules, chantiers recopiés ; absences, congés, école, formation, fériés et véhicule du jour NON recopiés', () => {
  const s = R.plSemaineSuivante_(semaine(), index);
  egal(s.lundi, '2026-11-30');
  egal([s.publier, s.etat], [false, '']);
  egal(s.pose[0].jours, ['901 LES TILLEULS', '901 LES TILLEULS', '901 LES TILLEULS\n903 LES LILAS', '', '']);
  egal(s.pose[0].vehiculesJour, ['', '', '', '', '']);
  egal(s.pose[0].vehicule, 'Plateau 1');
  egal(s.pose[1].jours, ['903 LES LILAS', 'Mr DUPONT', '', '', '']);
  egal(s.atelier[0].jours, ['Huisseries\n901 LES TILLEULS\n903 LES LILAS\nPlacards\n920 MAIRIE', '', 'Bureau', '', ''], 'planning 1.3 : chaque tâche sur sa ligne (même hors liste), ses chantiers dessous');
});
test('… depuis une semaine écrite par la version 1.0 : les « ½ » devant les chantiers ne sont pas recopiés, l’atelier est rangé', () => {
  const vieille = semaine();
  vieille.pose[0].jours = ['½ 901 LES TILLEULS\n½ 903 LES LILAS', '¼ 901 LES TILLEULS\n¾ Mr DUPONT', '901', '', ''];
  vieille.atelier[0].jours = ['hui 901', '', '', '', ''];
  const s = R.plSemaineSuivante_(vieille, R.plIndex_(CHANTIERS, R.lire('PL_CAS'), ['Huisseries']));
  egal(s.pose[0].jours, ['901 LES TILLEULS\n903 LES LILAS', '901 LES TILLEULS\n¾ Mr DUPONT', '901 LES TILLEULS', '', '']);
  egal(s.atelier[0].jours[0], 'Huisseries\n901 LES TILLEULS');
});
test('… une demi-journée d’absence vide toute la journée (à ressaisir) plutôt que de recopier une moitié fausse', () => {
  const s = semaine(); s.pose[0].jours[0] = '½ 901 LES TILLEULS\n½ Absent';
  egal(R.plSemaineSuivante_(s, index).pose[0].jours[0], '');
});
test('ajouter un gars : à sa place dans son véhicule (planning 1.34 : Plateau 1 avant Fourgon 2 ; accents ignorés) ; doublon, nom vide et trop-plein refusés avec un message', () => {
  let r = R.plAjouterGars_(semaine(), 'Éric A.', 'pose', 'Plateau 1');
  assert.ok(r.ok);
  egal(r.semaine.pose.map(g => g.nom), ['Éric A.', 'Kévin L.', 'Bruno M.']);
  egal(r.semaine.pose[0], { nom: 'Éric A.', vehicule: 'Plateau 1', jours: ['', '', '', '', ''], vehiculesJour: ['', '', '', '', ''] });
  r = R.plAjouterGars_(semaine(), 'Alain Z.', 'atelier', '');
  egal(r.semaine.atelier.map(g => g.nom), ['Alain Z.', 'Thomas R.']);
  assert.ok(!R.plAjouterGars_(semaine(), 'kevin l.', 'pose', '').ok, 'déjà là (majuscules et accents ignorés)');
  assert.ok(!R.plAjouterGars_(semaine(), 'Thomas R.', 'pose', '').ok, 'déjà à l’atelier');
  assert.ok(!R.plAjouterGars_(semaine(), '  ', 'pose', '').ok);
  const plein = semaine(); for (let i = plein.pose.length; i < 20; i++) plein.pose.push({ nom: 'Gars ' + i, vehicule: '', jours: ['', '', '', '', ''], vehiculesJour: ['', '', '', '', ''] });
  assert.ok(/Déjà 20 gars/.test(R.plAjouterGars_(plein, 'Un de trop', 'pose', '').message));
});
test('retirer un gars : dit s’il avait des saisies ; inconnu = message, rien ne change', () => {
  const r = R.plRetirerGars_(semaine(), 'KÉVIN L.');
  assert.ok(r.ok && r.avaitDesSaisies === true);
  egal(r.semaine.pose.map(g => g.nom), ['Bruno M.']);
  const s = semaine(), inconnu = R.plRetirerGars_(s, 'Personne');
  assert.ok(!inconnu.ok); egal(s.pose.length, 2);
});
test('vérifier la semaine : saisies complétées, gars triés, remarques (hors liste, mot à éviter, trop de chantiers, doublon)', () => {
  const s = semaine();
  s.pose[0].jours = ['901', '901 + 903', 'arrêt maladie', '901\n903\n920\n921\n90', 'Mr DUPONT'];
  s.pose.push({ nom: 'bruno m.', vehicule: '', jours: ['', '', '', '', ''], vehiculesJour: ['', '', '', '', ''] });
  const r = R.plVerifier_(s, index);
  egal(r.semaine.pose.map(g => g.nom), ['Kévin L.', 'Bruno M.', 'bruno m.']);   // planning 1.34 : Plateau 1, Fourgon 2, puis le gars sans véhicule
  egal(r.semaine.pose[0].jours.slice(0, 2), ['901 LES TILLEULS', '901 LES TILLEULS\n903 LES LILAS']);
  const tout = r.remarques.join(' | ');
  assert.ok(/Kévin L\., mercredi : le mot « arret » ne doit pas être écrit/.test(tout), tout);
  assert.ok(/Kévin L\., jeudi : plus de 4 chantiers dans la journée/.test(tout), tout);
  assert.ok(/Kévin L\., vendredi : « Mr DUPONT » n’est pas dans la liste \(accepté tel quel\)/.test(tout), tout);
  assert.ok(/« bruno m\. » est écrit deux fois/.test(tout), tout);
  assert.ok(!/part/.test(tout), 'plus aucune remarque sur les parts : ' + tout);
  const r2 = R.plVerifier_(semaine(), index);
  assert.ok(!/n’est pas dans la liste/.test(r2.remarques.filter(x => !/Mr DUPONT|la tâche « Placards »/.test(x)).join(' | ')), 'Absent, Congés, École… ne sont pas des remarques : ' + r2.remarques.join(' | '));
  egal(r2.horsListe, ['Placards'], 'planning 1.3 : la tâche hors liste est rendue à part, pour proposer de l’ajouter');
  // le résumé écrit à côté de la case « Vérifier » : court (il tient dans la case) ; la liste est dans la note de la case
  egal(R.plResumeVerif_([], '08/12 à 14 h 05'), '✅ Rien à signaler (08/12 à 14 h 05)');
  egal(R.plResumeVerif_(['a'], '08/12 à 14 h 05'), '⚠ 1 remarque (08/12 à 14 h 05) : passe la souris ici pour la lire');
  egal(R.plResumeVerif_(['a', 'b', 'c'], '08/12 à 14 h 05'), '⚠ 3 remarques (08/12 à 14 h 05) : passe la souris ici pour les lire');
});

console.log('Lot 11.1 (planning 1.1) — l’atelier : la tâche, et dessous son chantier');
const TACHES = ['Huisseries', 'Préparation', 'Gaines techniques', 'Vantaux GT', 'Vantaux'];
const indexA = R.plIndex_(CHANTIERS, R.lire('PL_CAS'), TACHES);
test('« hui 901 » → « Huisseries » et, dessous, « 901 LES TILLEULS » ; la tâche est reconnue en entier ou par son début (3 lettres, une seule possible)', () => {
  egal(R.plCompleterAtelier_('hui 901', indexA), 'Huisseries\n901 LES TILLEULS');
  egal(R.plCompleterAtelier_('Huisseries 901', indexA), 'Huisseries\n901 LES TILLEULS');
  egal(R.plCompleterAtelier_('prépa 903', indexA), 'Préparation\n903 LES LILAS', 'sans se soucier des accents');
  egal(R.plCompleterAtelier_('gaines tech 920', indexA), 'Gaines techniques\n920 MAIRIE', 'une tâche en deux mots');
  egal(R.plCompleterAtelier_('vantaux gt 901', indexA), 'Vantaux GT\n901 LES TILLEULS');
  egal(R.plCompleterAtelier_('vantaux 901', indexA), 'Vantaux\n901 LES TILLEULS', 'écrite en entier, elle gagne sur « Vantaux GT »');
  egal(R.plCompleterAtelier_('van 901', indexA), 'van 901', '« van » est le début de deux tâches de cette liste (Vantaux GT, Vantaux) : rien n’est deviné, la ligne reste telle quelle');
  egal([R.plTachesAmbigues_('van', TACHES), R.plTachesAmbigues_('hui', TACHES), R.plTachesAmbigues_('vantaux', TACHES), R.plTachesAmbigues_('zz', TACHES)], [['Vantaux GT', 'Vantaux'], [], [], []]);
  egal(R.plCompleterAtelier_('van 901', R.plIndex_(CHANTIERS, R.lire('PL_CAS'), ['Huisseries', 'Vantaux GT'])), 'Vantaux GT\n901 LES TILLEULS', 'une seule tâche commence par « van » : c’est elle (réponse de Franck du 09/12)');
  egal(R.plCompleterAtelier_('hu 901', indexA), 'Huisseries\n901 LES TILLEULS', 'deux lettres suffisent quand une seule tâche commence ainsi');
  const ambigu = R.plVerifier_({ lundi: '2026-11-23', pose: [], atelier: [{ nom: 'Thomas', jours: ['van 901', 'Cartons 901', '', '', ''] }] }, indexA);
  assert.ok(ambigu.remarques.some(x => /Thomas, lundi : « van » est le début de plusieurs tâches \(Vantaux GT, Vantaux\)/.test(x)), ambigu.remarques.join(' | '));
  egal(ambigu.horsListe, ['Cartons'], 'le mot ambigu n’est pas proposé comme tâche à ajouter ; un mot qui n’est le début d’aucune tâche, si');
  egal(R.plCompleterAtelier_('hui', indexA), 'Huisseries', 'une tâche sans chantier');
  egal(R.plCompleterAtelier_('901', indexA), '901 LES TILLEULS', 'un chantier sans tâche');
  egal(R.plCompleterAtelier_('Huisseries rangement', indexA), 'Huisseries\nrangement', 'la tâche écrite en entier, suivie d’un texte libre : gardé tel quel, dessous');
  egal(R.plCompleterAtelier_('hui rangement', indexA), 'hui rangement', 'une tâche ABRÉGÉE suivie d’autre chose qu’un chantier : on ne devine pas, le texte reste tel quel');
  egal(R.plCompleterAtelier_('pré du haut', indexA), 'pré du haut', '« pré » est aussi un mot : jamais coupé');
  egal(R.plCompleterAtelier_('hui 901+903', indexA), 'Huisseries\n901 LES TILLEULS\n903 LES LILAS', 'deux chantiers collés après la tâche : rangés du premier coup');
  egal(R.plCompleterAtelier_(R.plCompleterAtelier_('hui 901+903', indexA), indexA), R.plCompleterAtelier_('hui 901+903', indexA));
  egal(R.plCompleterAtelier_('Débit R+1', indexA), 'Débit R+1', 'un texte libre reste tel quel');
  egal(R.plCompleterAtelier_('cong', indexA), 'Congés');
  egal(R.plCompleterAtelier_('1/2 cong + hui 901', indexA), '½ Congés\nHuisseries\n901 LES TILLEULS');
  egal(R.plCompleterAtelier_('', indexA), '');
  egal(R.plTacheEnTete_('hui 901', TACHES), { tache: 'Huisseries', reste: '901', exacte: false });
  egal(R.plTacheEnTete_('Huisseries 901', TACHES), { tache: 'Huisseries', reste: '901', exacte: true });
  egal(R.plTacheEnTete_('rangement', TACHES), null);
});
test('plusieurs tâches : « hui 901 + prep 903 » → les blocs tâche + chantier l’un sous l’autre ; une case déjà rangée ne change plus', () => {
  const rangee = 'Huisseries\n901 LES TILLEULS\nPréparation\n903 LES LILAS';
  egal(R.plCompleterAtelier_('hui 901 + prep 903', indexA), rangee);
  egal(R.plCompleterAtelier_('hui 901 ; prep 903', indexA), rangee);
  egal(R.plCompleterAtelier_('hui 901\nprep 903', indexA), rangee);
  ['hui 901 + prep 903', 'hui', '901', 'hui rangement', 'Huisseries rangement', 'hui 901+903', 'Débit R+1', 'van 901', '1/2 cong + hui 901', 'gaines tech 920 + vantaux gt 901 + hui 903 + prep 90'].forEach(t => {
    const une = R.plCompleterAtelier_(t, indexA);
    egal(R.plCompleterAtelier_(une, indexA), une, 'compléter deux fois : ' + t);
  });
  egal(R.plBlocsAtelier_(rangee, indexA), [{ tache: 'Huisseries', chantier: '901 LES TILLEULS' }, { tache: 'Préparation', chantier: '903 LES LILAS' }]);
  egal(R.plBlocsAtelier_('Huisseries\nrangement\n901 LES TILLEULS', indexA), [{ tache: 'Huisseries', chantier: 'rangement' }, { tache: '', chantier: '901 LES TILLEULS' }], 'un texte sous une tâche lui appartient ; le chantier qui suit est seul');
  egal(R.plBlocsAtelier_('½ Congés\n901 LES TILLEULS', indexA), [{ tache: '½ Congés', chantier: '' }, { tache: '', chantier: '901 LES TILLEULS' }], 'une absence ne prend pas de chantier');
  egal(R.plBlocsAtelier_('Rangement\nNettoyage', indexA).length, 2, 'deux textes libres : deux blocs');
  egal(R.plBlocsAtelier_('', indexA), []);
});
test('vérifier la semaine à l’atelier : cases complétées ; plus de 4 tâches dans la journée : c’est dit', () => {
  const s = { lundi: '2026-11-23', publier: false, etat: '', pose: [], atelier: [{ nom: 'Thomas R.', jours: ['hui 901', 'hui 901 + prep 903 + gaines 920 + vantaux gt 921', 'hui 901 + prep 903 + gaines 920 + vantaux gt 921 + hui 90', '', 'cong'] }] };
  const r = R.plVerifier_(s, indexA);
  egal(r.semaine.atelier[0].jours[0], 'Huisseries\n901 LES TILLEULS');
  egal(r.semaine.atelier[0].jours[1].split('\n').length, 8, '4 tâches = 8 lignes');
  egal(r.semaine.atelier[0].jours[4], 'Congés');
  egal(r.remarques, ['Thomas R., mercredi : plus de 4 tâches dans la journée.']);
  // sans liste de tâches dans LISTES (colonne K vide) : la liste par défaut sert
  egal(index.taches, R.lire('PL_TACHES'));
  egal(R.plIndex_(CHANTIERS, null, ['Huisseries', ' huisseries ', '', 'Pose']).taches, ['Huisseries', 'Pose'], 'sans doublon ni vide');
});
test('la semaine suivante recopie les tâches de l’atelier, pas les absences', () => {
  const s = { lundi: '2026-11-23', publier: false, etat: '', pose: [], atelier: [{ nom: 'Thomas R.', jours: ['Huisseries\n901 LES TILLEULS', '½ Congés\nHuisseries\n901 LES TILLEULS', 'Congés', '', ''] }] };
  egal(R.plSemaineSuivante_(s, indexA).atelier[0].jours, ['Huisseries\n901 LES TILLEULS', '', '', '', '']);
});

test('une tâche de la liste qui contient « + » ou « ; » n’est jamais coupée, et la case ne grossit pas à chaque vérification', () => {
  const ix = R.plIndex_(CHANTIERS, R.lire('PL_CAS'), ['Portes + bâtis', 'Débit ; usinage', 'Huisseries']);
  egal(R.plCompleterAtelier_('Portes + bâtis', ix), 'Portes + bâtis');
  egal(R.plCompleterAtelier_('Portes + bâtis 901', ix), 'Portes + bâtis\n901 LES TILLEULS');
  egal(R.plCompleterAtelier_('Débit ; usinage\n903 LES LILAS', ix), 'Débit ; usinage\n903 LES LILAS');
  let v = 'Portes + bâtis\n901 LES TILLEULS\nHuisseries\n903 LES LILAS';
  for (let i = 0; i < 3; i++) { egal(R.plCompleterAtelier_(v, ix), v, 'passage ' + i); v = R.plCompleterAtelier_(v, ix); }
  egal(R.plBlocsAtelier_(v, ix), [{ tache: 'Portes + bâtis', chantier: '901 LES TILLEULS' }, { tache: 'Huisseries', chantier: '903 LES LILAS' }]);
});
test('un « autre cas » écrit en entier gagne sur un début de tâche (« Formation », « SAV / divers »)', () => {
  const ix = R.plIndex_(CHANTIERS, R.lire('PL_CAS'), ['Formation interne', 'SAV', 'Huisseries']);
  egal(R.plCompleterAtelier_('Formation', ix), 'Formation');
  egal(R.plCompleterAtelier_('SAV / divers', ix), 'SAV / divers');
  egal(R.plCompleterAtelier_('for', ix), 'Formation interne', 'l’abréviation, elle, désigne la tâche');
  egal(R.plCompleterAtelier_('SAV 901', ix), 'SAV\n901 LES TILLEULS');
});
test('une part écrite devant un TEXTE LIBRE est gardée (jamais un morceau de texte retiré) ; devant un chantier ou « Atelier », « Bureau » : retirée', () => {
  egal(R.plCompleter_('1/2 journée chez le client', index), '½ journée chez le client');
  egal(R.plCompleter_('3/4 h de trajet', index), '¾ h de trajet');
  egal(R.plCompleter_('½ Mr DUPONT\n½ 901 LES TILLEULS', index), '½ Mr DUPONT\n901 LES TILLEULS');
  egal(R.plCompleter_('½ Atelier\n½ 901', index), 'Atelier\n901 LES TILLEULS');
  egal(R.plCompleter_('1/2 Bureau', index), 'Bureau');
  egal(R.plCompleter_('½ 901 pose des plinthes', index), '901 pose des plinthes', 'une ligne qui commence par un chantier de la liste');
  egal(R.plCompleterAtelier_('1/2 journée de rangement', indexA), '½ journée de rangement');
  egal(R.plTexteAffiche_('½ journée chez le client\n½ 901 LES TILLEULS', index), '½ journée chez le client\n901 Tilleuls');
  ['1/2 journée chez le client', '½ Mr DUPONT + 901', '3/4 h de trajet'].forEach(x => egal(R.plCompleter_(R.plCompleter_(x, index), index), R.plCompleter_(x, index), 'stable : ' + x));
});

console.log('Lot 11.1 — l’affiche compacte');
test('une ligne par gars ; nom court ; plusieurs chantiers dans la même case : l’un SOUS l’autre, sans part ; le véhicule du jour, quand il diffère, seul sur la dernière ligne de la case', () => {
  const a = R.plAffiche_(semaine(), index);
  egal(a.titre, 'PLANNING LOUÉ — Semaine 48 — du 23 au 27/11/2026');
  egal(a.sortes, ['entete', 'section', 'pose', 'pose', 'section', 'atelier']);
  egal(a.lignes[2], ['Plateau 1', 'Kévin L.', '901 Tilleuls', '901 Tilleuls', '901 Tilleuls\n903 LES LILAS\nFourgon 2', 'Absent', 'Congés']);
  egal([a.pieds[2], a.pieds[3]], [[false, false, true, false, false], [false, false, false, false, false]], 'planning 1.4 : quelles cases portent un véhicule du jour sur leur dernière ligne');
  egal([a.absences[2], a.absences[3], a.absences[5]], [[false, false, false, true, true], [false, false, true, true, true], [false, false, false, false, true]], '… et quelles cases ne contiennent que des absences');
  egal(a.lignes[3], ['Fourgon 2', 'Bruno M.', '903 LES LILAS', 'Mr DUPONT', 'École', 'Formation', 'Férié']);
  egal(a.lignes[5], ['', 'Thomas R.', 'Huisseries 901, 903\nPlacards 920', '', 'Bureau', '', 'Congés']);
  assert.ok(a.lignes.every(l => l.length === 7));
  // l'atelier (planning 1.2) : la tâche AU-DESSUS de son chantier, comme dans le planning ; les blocs l'un sous l'autre
  egal(R.plTexteAfficheAtelier_('Huisseries\n901 LES TILLEULS\nPréparation\n903 LES LILAS', indexA), 'Huisseries\n901 Tilleuls\nPréparation\n903 LES LILAS');
  egal(R.plTexteAfficheAtelier_('½ Congés\nHuisseries\n901 LES TILLEULS', indexA), '½ Congés\nHuisseries\n901 Tilleuls');
  egal(a.plusLong, 'Huisseries 901, 903'.length, 'la plus longue LIGNE de texte, pas la case entière');
});
test('taille du texte : environ 16 points pour 12 poseurs et 4 gars d’atelier, plus petit mais lisible pour 20 + 7', () => {
  const faire = (np, na) => { const s = { lundi: '2026-11-23', pose: [], atelier: [] };
    for (let i = 0; i < np; i++) s.pose.push({ nom: 'Poseur ' + i, vehicule: 'Plateau 1', jours: ['901 LES TILLEULS', '901 LES TILLEULS', '903 LES LILAS', '903 LES LILAS', 'Congés'], vehiculesJour: ['', '', '', '', ''] });
    for (let i = 0; i < na; i++) s.atelier.push({ nom: 'Atelier ' + i, jours: ['Huisseries 901', '', '', '', ''] });
    return R.plMesuresAffiche_(R.plAffiche_(s, index)); };
  const ordinaire = faire(12, 4), pire = faire(20, 7);
  assert.ok(ordinaire.taille >= 14 && ordinaire.taille <= 24, 'ordinaire : ' + ordinaire.taille);
  assert.ok(pire.taille >= 9 && pire.taille <= ordinaire.taille, 'pire cas : ' + pire.taille);
  // tout tient sur la feuille A3 paysage : 404 mm × 281 mm utiles, à 96 points par pouce
  [ordinaire, pire].forEach(m => {
    assert.ok(m.largeurs.reduce((s, x) => s + x, 0) <= Math.round(404 * 3.7795) + 7, 'largeur');
    assert.strictEqual(m.largeurs.length, 7);
    assert.ok(Math.abs(m.largeursMm.reduce((s, x) => s + x, 0) - 404) < 0.01, 'les sept colonnes font la largeur de la feuille');
    egal(m.lignesParCase, 1, 'ni le véhicule, ni le nom, ni un chantier ne passe à la ligne');
  });
  // les colonnes « Véhicule » et « Nom » prennent la largeur de leur texte : un nom long élargit sa colonne, dans une limite
  const noms = nom => R.plMesuresAffiche_(R.plAffiche_({ lundi: '2026-11-23', atelier: [], pose: [{ nom: nom, vehicule: 'Plateau 1', jours: ['901 LES TILLEULS', '', '', '', ''], vehiculesJour: ['', '', '', '', ''] }] }, index));
  assert.ok(noms('Jean-Baptiste L.').largeursMm[1] > noms('Léo M.').largeursMm[1]);
  assert.ok(noms('Un nom beaucoup trop long pour une affiche').largeursMm[1] <= 60);
  [ordinaire, pire].forEach(m => {
    const total = m.hauteurs.reduce((s, x) => s + x, 0);
    assert.ok(Math.abs(total - Math.round(281 * 3.7795)) <= m.hauteurs.length, 'la feuille est remplie, sans dépasser : ' + total);
    assert.ok(Math.abs(m.hauteursMm.reduce((s, x) => s + x, 0) - 281) < 0.01);
  });
  egal(pire.hauteurs.length, 1 + 3 + 20 + 7, 'une hauteur par ligne : le titre, les jours, POSE, ATELIER et les gars');
});
test('planning 1.3 — l’affiche : toutes les lignes des gars ont la même hauteur, quoi qu’il y soit écrit ; c’est la taille du texte qui change, case par case', () => {
  const faire = (np, jour) => { const s = { lundi: '2026-11-23', pose: [], atelier: [{ nom: 'Atelier 1', jours: ['Huisseries\n901 LES TILLEULS', '', '', '', ''] }] };
    for (let i = 0; i < np; i++) s.pose.push({ nom: 'Poseur ' + i, vehicule: 'Plateau 1', jours: [i === 0 ? jour : '901 LES TILLEULS', '901 LES TILLEULS\n903 LES LILAS', '903 LES LILAS', '', 'Congés'], vehiculesJour: ['', '', '', '', ''] });
    return R.plMesuresAffiche_(R.plAffiche_(s, index)); };
  const simple = faire(12, '901 LES TILLEULS'), triple = faire(12, '901 LES TILLEULS\n903 LES LILAS\n920 MAIRIE'), quatre = faire(12, '901 LES TILLEULS\n903 LES LILAS\n920 MAIRIE\n921 MAISON DUPONT');
  // les lignes de hauteurs : 0 titre, 1 jours, 2 POSE, 3 à 14 les poseurs, 15 ATELIER, 16 le gars de l'atelier
  [simple, triple, quatre].forEach(m => {
    const gars = m.hauteursMm.slice(3, 15).concat([m.hauteursMm[16]]);
    assert.ok(gars.every(h => Math.abs(h - gars[0]) < 0.001), 'même hauteur pour tous les gars, pose et atelier');
    assert.ok(Math.abs(m.hauteursMm.reduce((x, y) => x + y, 0) - 281) < 0.01, 'la feuille est remplie exactement');
    assert.ok(gars[0] > 1.7 * m.hauteursMm[2], 'la ligne d’un gars a la hauteur de deux lignes de texte');
  });
  egal([simple.hauteursMm[3], simple.taille], [triple.hauteursMm[3], triple.taille], 'trois chantiers dans une case ne changent ni la hauteur ni la taille de base');
  egal([quatre.hauteursMm[3], quatre.taille], [simple.hauteursMm[3], simple.taille]);
  // les tailles : [ligne du tableau][colonne] ; la ligne 2 est le premier poseur (0 jours, 1 POSE)
  const seul = simple.tailles[2][2], deux = simple.tailles[2][3], trois = triple.tailles[2][2], quat = quatre.tailles[2][2];
  egal(seul, simple.taille, 'planning 1.4 : un chantier seul est écrit à la taille de base, comme deux (plus de texte « gros »)');
  egal(deux, simple.taille, 'deux chantiers : la taille de base');
  assert.ok(trois < deux && quat < trois && quat >= 7, 'trois : plus petit ; quatre : plus petit encore (' + [seul, deux, trois, quat].join(', ') + ')');
  egal(triple.tailles[3][2], seul, '… dans cette case seulement : le gars d’en dessous garde la taille de base');
  egal(simple.tailles[2][5], simple.taille, 'une case vide garde la taille de base');
  egal(simple.tailles[2].slice(0, 2), [Math.round(simple.taille * 0.7), simple.taille], 'le nom : la taille de base ; planning 1.5 : le véhicule est écrit petit, à la taille des numéros de chantier');
  egal([simple.tailles[0][0], simple.tailles[1][0], simple.tailles[15][0]], [simple.taille, simple.taille, Math.round(simple.taille * 0.7)], 'le titre « Véhicule » et la ligne POSE gardent la taille de base ; l’atelier suit la même règle');
  // la colonne du véhicule est plus étroite qu'avec un texte à la taille de base : la place va aux cinq jours
  const large = nom => R.plMesuresAffiche_(R.plAffiche_({ lundi: '2026-11-23', atelier: [], pose: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => ({ nom: 'Poseur ' + i, vehicule: nom, jours: ['901 LES TILLEULS', '', '', '', ''], vehiculesJour: ['', '', '', '', ''] })) }, index));
  const lg = large('Fourgon long 12');
  assert.ok(lg.largeursMm[0] > 20 && lg.largeursMm[0] < 48 && lg.largeursMm[0] < Math.ceil(R.plLargeurTexte_('Fourgon long 12') * lg.taille * 0.3528 + 3.5), 'largeur de la colonne du véhicule : ' + lg.largeursMm[0] + ' mm');
  assert.ok(lg.largeursMm[0] >= R.plLargeurTexte_('Fourgon long 12') * lg.tailles[2][0] * 0.3528 + 3.5, 'le nom du véhicule, à la taille où il est écrit, tient dans sa colonne');
  egal([simple.chargees, triple.chargees], [[], []], 'rien de trop chargé');
  egal([simple.lignesParCase, triple.lignesParCase, quatre.lignesParCase], [2, 3, 4]);
  // 20 poseurs et 7 gars d'atelier, avec quatre chantiers dans une case : la case est écrite à la taille mini, et elle est signalée
  const s = { lundi: '2026-11-23', pose: [], atelier: [] };
  for (let i = 0; i < 20; i++) s.pose.push({ nom: 'Poseur ' + i, vehicule: 'Plateau 1', jours: [i === 0 ? '901 LES TILLEULS\n903 LES LILAS\n920 MAIRIE\n921 MAISON DUPONT' : '901 LES TILLEULS', '', '', '', ''], vehiculesJour: ['', '', '', '', ''] });
  for (let i = 0; i < 7; i++) s.atelier.push({ nom: 'Atelier ' + i, jours: ['Huisseries\n901 LES TILLEULS', '', '', '', ''] });
  s.atelier[0].jours[0] = 'Huisseries\n901 LES TILLEULS\n903 LES LILAS\nPréparation\n920 MAIRIE';
  const aff = R.plAffiche_(s, index), plein = R.plMesuresAffiche_(aff);
  assert.ok(plein.taille >= 9 && plein.taille < simple.taille, 'plus de gars : une taille de base plus petite (' + plein.taille + ')');
  assert.ok(Math.abs(plein.hauteursMm.reduce((x, y) => x + y, 0) - 281) < 0.01, 'tout tient sur la feuille');
  // réponse de Franck du 09/12 : une case qui ne tient pas à 7 points est CONDENSÉE sur une ligne, avec le nom court des chantiers
  egal(aff.lignes[2][2], '901 Tilleuls, 903 LES LILAS, 920 MAIRIE, 921 MAISON DUPONT', 'la case aux quatre chantiers, pour 27 gars');
  egal(aff.lignes[23][2], 'Huisseries : 901 Tilleuls, 903 LES LILAS\nPréparation : 920 MAIRIE', 'à l’atelier : un bloc par ligne');
  egal(aff.lignes[3][2], '901 Tilleuls', 'les autres cases ne changent pas');
  assert.ok(plein.tailles[2][2] >= 7 && plein.tailles[23][2] >= 7, 'jamais sous 7 points : ' + plein.tailles[2][2] + ', ' + plein.tailles[23][2]);
  egal(plein.chargees, [], 'condensées, elles tiennent');
  // une case que même cela ne sauve pas : écrite à 7 points, et signalée
  s.pose[0].jours[0] = [1, 2, 3, 4].map(i => 'Un texte libre vraiment très long numéro ' + i + ' qui ne tient pas dans la case').join('\n');
  const trop = R.plMesuresAffiche_(R.plAffiche_(s, index));
  egal([trop.chargees.map(x => [x.ligne, x.colonne]), trop.tailles[2][2]], [[[2, 2]], 7], 'jamais sous 7 points');
  const v = R.plVerifier_(s, index);
  assert.ok(v.remarques.some(x => /Poseur 0, lundi : case trop chargée pour l’affiche/.test(x)), '« Vérifier » le dit : ' + v.remarques.join(' | '));
  // un texte libre très long : il passe à la ligne plutôt que d'être écrit minuscule ; il n'est jamais perdu
  const longNom = R.plMesuresAffiche_(R.plAffiche_({ lundi: '2026-11-23', atelier: [], pose: [{ nom: 'Poseur', vehicule: 'Plateau 1', vehiculesJour: ['', '', '', '', ''],
    jours: ['Un texte libre vraiment très long qui ne tient pas dans la colonne', '', '', '', ''] }] }, index));
  assert.ok(longNom.taille >= 7 && longNom.taille <= 24);
  assert.ok(longNom.tailles[2][2] >= 9, 'texte long : coupé en lignes, à une taille lisible (' + longNom.tailles[2][2] + ')');
  // même sans gars, ou avec un seul : rien ne casse
  egal(R.plMesuresAffiche_(R.plAffiche_({ lundi: '2026-11-23', pose: [], atelier: [] }, index)).tailles.length, 1);
});
test('planning 1.2 — sur l’affiche tout est en gras (les noms des chantiers se lisent de loin), sauf le numéro, petit et maigre', () => {
  egal(R.plRunsAffiche_('901 Tilleuls\n903 LES LILAS', index, 8), [{ debut: 0, fin: 3, taille: 8, gras: false }, { debut: 3, fin: 13, gras: true }, { debut: 13, fin: 16, taille: 8, gras: false }, { debut: 16, fin: 26, gras: true }]);
  egal(R.plRunsAffiche_('Huisseries\n901 Tilleuls', indexA, 8), [{ debut: 0, fin: 11, gras: true }, { debut: 11, fin: 14, taille: 8, gras: false }, { debut: 14, fin: 23, gras: true }], 'la tâche et le nom du chantier en gras');
  egal(R.plRunsAffiche_('Congés', index, 8), [{ debut: 0, fin: 6, gras: true }]);
  egal(R.plRunsAffiche_('', index, 8), []);
});
test('planning 1.2 — l’affiche en page à imprimer : une feuille A3 en paysage, mêmes lignes et mêmes couleurs, chantiers l’un sous l’autre, rien de tapé ne casse la page', () => {
  const a = R.plAffiche_(semaine(), index);
  const html = R.plHtmlAffiche_(a, [{ nom: 'Plateau 1', couleur: '#FFE0B2' }, { nom: 'Fourgon 2', couleur: 'rouge' }], index);
  assert.ok(/^<table id="affiche" style="font-size:\d+pt"><colgroup>(<col style="width:[\d.]+mm">){7}<\/colgroup>/.test(html), html.slice(0, 300));
  egal((html.match(/<tr /g) || []).length, a.lignes.length + 1, 'le titre, puis une ligne par ligne de l’affiche');
  assert.ok(html.indexOf('<td colspan="7" class="t">PLANNING LOUÉ — Semaine 48 — du 23 au 27/11/2026</td>') > -1);
  assert.ok(/<div style="font-size:[\d.]+em"><span class="n">901<\/span> Tilleuls<br><span class="n">903<\/span> LES LILAS<\/div><div class="p">Fourgon 2<\/div>/.test(html), 'deux chantiers : l’un sous l’autre, le numéro en petit ; planning 1.4 : le véhicule du jour en petit, en bas');
  assert.ok(html.indexOf('[') < 0, 'plus de marque entre crochets');
  assert.ok(/<td class="j" style="[^"]*background:#666666;color:#FFFFFF">Absent<\/td>/.test(html), 'planning 1.4 : une absence sur fond gris foncé, texte blanc');
  assert.ok(/<tr class="pose" style="height:[\d.]+mm;background:#FFE0B2"><td class="v" style="color:#CC0000;font-weight:bold">Plateau 1<\/td><td>Kévin L\.<\/td>/.test(html), 'la ligne a la couleur du véhicule (planning 1.35 : le plateau en gras rouge)');
  assert.ok(/<tr class="pose" style="height:[\d.]+mm;background:#FFFFFF"><td class="v">Fourgon 2/.test(html), 'une couleur mal écrite dans LISTES n’entre pas dans la page');
  assert.ok(html.indexOf('<tr class="section" style="height:') > -1 && html.indexOf('<td colspan="7">ATELIER</td>') > -1);
  const somme = (html.match(/<tr [^>]*height:([\d.]+)mm/g) || []).map(x => Number(/height:([\d.]+)mm/.exec(x)[1])).reduce((s, x) => s + x, 0);
  assert.ok(somme > 270 && somme <= 277.5, 'les hauteurs remplissent la feuille en laissant la place des traits : ' + somme);
  // une affiche trop chargée pour la taille mini (20 gars, 4 chantiers par jour) : les hauteurs tiennent quand même sur une feuille
  const plein = { lundi: '2026-11-23', atelier: [], pose: [] };
  for (let i = 0; i < 20; i++) plein.pose.push({ nom: 'Poseur ' + i, vehicule: 'Plateau 1', vehiculesJour: ['', '', '', '', ''], jours: ['901 LES TILLEULS\n903 LES LILAS\n920 MAIRIE\n921 MAISON DUPONT', '', '', '', ''] });
  const charge = R.plHtmlAffiche_(R.plAffiche_(plein, index), [], index);
  const sommeCharge = (charge.match(/<tr [^>]*height:([\d.]+)mm/g) || []).map(x => Number(/height:([\d.]+)mm/.exec(x)[1])).reduce((s, x) => s + x, 0);
  assert.ok(sommeCharge > 270 && sommeCharge <= 277.5, 'affiche très chargée : ' + sommeCharge);
  const mechant = R.plHtmlAffiche_(R.plAffiche_({ lundi: '2026-11-23', atelier: [], pose: [{ nom: '<b>x</b>', vehicule: '"><script>', vehiculesJour: ['', '', '', '', ''], jours: ['</td><script>alert(1)</script>', '', '', '', ''] }] }, index), [], index);
  assert.ok(mechant.indexOf('<script') < 0 && mechant.indexOf('<b>') < 0 && mechant.indexOf('&lt;script&gt;alert(1)') > -1, mechant);
});

console.log('Lot 11.1 — ce que lit l’appli (onglet APPLI)');
test('une ligne SEMAINE, puis une ligne PLANIFIE par gars de la pose et par chantier ; l’atelier, les saisies libres et les gars sans compte sont ignorés', () => {
  const comptes = R.plComptes_([['Kévin L.', 'Pose', 'Plateau 1', 'poseur01'], ['Bruno M.', 'Pose', '', ''], ['Thomas R.', 'Atelier', '', 'atelier01']]);
  egal(comptes.problemes, []);
  const l = R.plLignesAppli_([{ semaine: semaine(), publieLe: '20/11 à 16 h 10' }], comptes.comptes, index);
  egal(l, [['SEMAINE', '2026-11-23', '', '', '20/11 à 16 h 10'], ['PLANIFIE', '2026-11-23', 'poseur01', '901', '20/11 à 16 h 10'], ['PLANIFIE', '2026-11-23', 'poseur01', '903', '20/11 à 16 h 10']]);
});
test('une semaine publiée sans personne de planifié donne quand même sa ligne SEMAINE (c’est elle qui fait une coupure)', () => {
  const vide = { lundi: '2026-11-30', pose: [{ nom: 'Kévin L.', vehicule: '', jours: ['Congés', 'Congés', '', '', ''], vehiculesJour: ['', '', '', '', ''] }], atelier: [] };
  egal(R.plLignesAppli_([{ semaine: vide, publieLe: 'x' }], { 'kevin l.': 'poseur01' }, index), [['SEMAINE', '2026-11-30', '', '', 'x']]);
});
test('un compte donné à deux gars, ou deux lignes du même nom : ignorés tous les deux, et signalés', () => {
  const c = R.plComptes_([['Kévin L.', 'Pose', '', 'poseur01'], ['Bruno M.', 'Pose', '', 'POSEUR01'], ['Éric A.', 'Pose', '', 'poseur03'], ['eric a.', 'Pose', '', 'poseur04'], ['Seul S.', 'Pose', '', 'poseur05']]);
  egal(c.comptes['kevin l.'], ''); egal(c.comptes['bruno m.'], ''); egal(c.comptes['eric a.'], '');
  egal(c.comptes['seul s.'], 'poseur05');
  egal(c.problemes.length, 2);
});
test('« 90 » ne vaut pas pour « 901 » ; un numéro tapé dans une adresse ne compte pas', () => {
  const s = { lundi: '2026-11-23', pose: [{ nom: 'Kévin L.', vehicule: '', jours: ['90 ÉCOLE DU BOURG', '9010 inconnu', '12 rue des Lilas', 'voir 901', ''], vehiculesJour: ['', '', '', '', ''] }], atelier: [] };
  egal(R.plLignesAppli_([{ semaine: s, publieLe: '' }], { 'kevin l.': 'poseur01' }, index).filter(l => l[0] === 'PLANIFIE').map(l => l[3]), ['90']);
});
test('empreinte du contenu : change quand une case change, pas quand on coche « Publier » ou que l’état change', () => {
  const a = semaine(), b = semaine(); b.publier = true; b.etat = 'Publié le 20/11 à 16 h 10';
  egal(R.plEmpreinte_(R.plContenu_(a)), R.plEmpreinte_(R.plContenu_(b)));
  b.pose[0].jours[1] = '903 LES LILAS';
  assert.notStrictEqual(R.plEmpreinte_(R.plContenu_(a)), R.plEmpreinte_(R.plContenu_(b)));
});

console.log('Lot 11.1 — les listes, l’historique, les couleurs');
test('liste des chantiers recopiée de l’appli : non « Terminé », avec numéro, triée par numéro ; le nom court tapé dans le planning est gardé ; planning 1.6 : le conducteur (colonne D de l’appli) suit chaque chantier', () => {
  const lignes = [['LES TILLEULS', 'LIEU', 'En cours', 'Franck', '901', 'Tilleuls (appli)'], ['VIEUX CHANTIER', '', 'Terminé', '', '850', ''], ['SANS NUMÉRO', '', 'En cours', '', '', ''],
    ['LES LILAS', '', 'En cours', '', '903', ''], ['ÉCOLE DU BOURG', '', 'En attente', ' Élise ', 90, 'École'], ['DOUBLON', '', 'En cours', '', '903', ''], ['', '', '', '', '', '']];
  const l = R.plListeChantiers_(lignes, [{ numero: '901', court: 'Tilleuls' }, { numero: '850', court: 'Vieux' }]);
  egal(l, [{ numero: '90', nom: 'ÉCOLE DU BOURG', court: 'École', conducteur: 'Élise' }, { numero: '901', nom: 'LES TILLEULS', court: 'Tilleuls', conducteur: 'Franck' }, { numero: '903', nom: 'LES LILAS', court: '', conducteur: '' }]);
});
test('(1.21) colonne N° vide : le N° est pris au début du nom (« 901-… ») ; CE QUI EST DÉJÀ DANS LISTES N’EST NI RENOMMÉ NI EFFACÉ ; ce qui est sorti, en double, illisible ou différent est dit', () => {
  egal(['901-FOYER TEST', '901 – FOYER TEST', '12-14 RUE DES PINS', 'SAV 901-2', '932-09 ET 10', '100'].map(x => { const d = R.plDecoupeChantier_(x, ''); return [d.numero, d.nom]; }),
    [['901', 'FOYER TEST'], ['901', 'FOYER TEST'], ['', '12-14 RUE DES PINS'], ['', 'SAV 901-2'], ['932', '09 ET 10'], ['', '100']]);
  egal([R.plDecoupeChantier_('901-FOYER TEST', 901), R.plDecoupeChantier_('901-FOYER TEST', '903')], [{ numero: '901', nom: 'FOYER TEST' }, { numero: '903', nom: '901-FOYER TEST' }]);
  const ap = [['901-TILLEULS', 'V', '', 'Franck', '', 'T'], ['903-LILAS', '', '', 'Seb', '', ''], ['100-DIVERS', '', '', '', '', ''], ['100-PARTICULIERS', '', '', '', '', ''], ['0905-ORME', '', 'Terminé', '', '', ''], ['SANS NUMERO', '', '', '', '', ''], ['910-NEUF', '', '', '', '', '']];
  const anc = [{ numero: '901', nom: 'LES TILLEULS — VILLE', court: '' }, { numero: 903, nom: 'LILASERAIE', court: 'Lil' }, { numero: '905', nom: 'ORME', court: '' }, { numero: '850', nom: 'A', court: '' }, { numero: '850', nom: 'B', court: '' }, { numero: '', nom: 'LIBRE', court: 'x' }];
  const b = {}, l = R.plListeChantiers_(ap, anc, b), vue = x => x.map(c => [c.numero, c.nom, c.court]);
  egal(vue(l), [['100', 'DIVERS', ''], ['850', 'A', ''], ['850', 'B', ''], ['901', 'LES TILLEULS — VILLE', 'T'], ['903', 'LILASERAIE', 'Lil'], ['910', 'NEUF', ''], ['', 'LIBRE', 'x']]);
  egal(b, { lisibles: 5, sansNumero: 6, illisibles: ['SANS NUMERO'], doubles: ['100 PARTICULIERS'], partis: ['905'], inconnus: ['850', '850'], differents: ['903 : « LILASERAIE » ici, « LILAS » dans l’appli'], sansLien: [] });
  egal(vue(R.plListeChantiers_(ap, l)), vue(l), 'un deuxième passage ne change rien');
  const deux = [{ numero: '100', nom: 'DIVERS — X', court: '' }, { numero: '100', nom: 'PARTICULIERS — Y', court: 'Part' }], b2 = {}, l2 = R.plListeChantiers_(ap.slice(2, 4), deux, b2);
  egal([vue(l2), b2.doubles], [[['100', 'DIVERS — X', ''], ['100', 'PARTICULIERS — Y', 'Part']], []]);
  egal(R.plChoix_(R.plIndex_(l2, ['Absent'])), ['100 DIVERS — X', '100 PARTICULIERS — Y', 'Absent']);
  const b3 = {}; R.plListeChantiers_(ap.slice(2, 4), [deux[1]], b3); egal(b3.doubles, ['100 DIVERS'], 'c’est bien celui qui manque qui est nommé');
  const fini = ap.slice(2, 4).map(r => r.slice()), b4 = {}; fini[0][2] = 'Terminé'; egal([vue(R.plListeChantiers_(fini, deux, b4)), b4.partis], [[['100', 'PARTICULIERS — Y', 'Part']], ['100']]);
  const b5 = {}, l5 = R.plListeChantiers_([['905-PIN', '', '', '', '', ''], ['906-FRENE', '', '', '', '', ''], ['907-NEUF', '', '', '', '', '']], [{ numero: '', nom: 'PIN — VILLE', court: '' }, { numero: '850', nom: 'FRENE', court: '' }], b5);
  egal([vue(l5), b5.sansLien], [[['850', 'FRENE', ''], ['907', 'NEUF', ''], ['', 'PIN — VILLE', '']], ['905 PIN', '906 FRENE']], 'déjà là sans son N° : pas ajouté à côté, mais dit');
  egal(R.plListeChantiers_([['SANS NUMERO', '', '', '', '', '']], anc), [], 'rien de lisible : l’appelant garde l’ancienne liste');
});
test('la liste de saisie : tous les « N° NOM », puis les autres cas', () => {
  const choix = R.plChoix_(index);
  egal(choix.slice(0, 2), ['901 LES TILLEULS', '903 LES LILAS']);
  egal(choix.slice(-R.lire('PL_CAS').length), R.lire('PL_CAS'));
});
test('historique : une ligne par gars, journée coupée sur une ligne', () => {
  const l = R.plLignesHistorique_(semaine());
  egal(l.length, 3);
  egal(l[0], ['2026-11-23', 'Pose', 'Kévin L.', '901 LES TILLEULS', '901 LES TILLEULS', '901 LES TILLEULS / 903 LES LILAS', 'Absent', 'Congés']);
  egal(l[2].slice(0, 4), ['2026-11-23', 'Atelier', 'Thomas R.', 'Huisseries 901, 903 / Placards 920']);
});
test('couleurs PAR VÉHICULE (l’équipe), pas par chantier : toute la ligne du gars et sa ligne « véhicule du jour » ; le jour où il change de véhicule, la case prend la couleur de CE véhicule (gris clair s’il n’est à personne) ; planning 1.4 : une absence est gris foncé', () => {
  const vehicules = [{ nom: 'Plateau 1', couleur: '#ffe0b2' }, { nom: 'Fourgon 2', couleur: '#C8E6C9' }, { nom: 'Sans couleur', couleur: 'vert' }];
  const s = semaine(); s.pose[1].jours[1] = 'arrêt maladie'; s.pose[1].vehicule = 'Inconnu';
  s.pose.push({ nom: 'Yann P.', vehicule: 'plateau 1', jours: ['920 MAIRIE', '921 MAISON DUPONT', '', '', ''], vehiculesJour: ['', '', '', '', ''] });
  const st = R.plStyles_(R.plGrilleSemaine_(s), vehicules, index);
  egal(st.fonds.length, 9); egal(st.fonds[0][0], '#1A4A8A', 'ligne POSE');
  egal(st.fonds[1], ['#FFE0B2', '#FFE0B2', '#FFE0B2', '#FFE0B2', '#D9D9D9', '#666666', '#666666'], 'Kévin : sa ligne en Plateau 1, quels que soient les chantiers ; le mercredi il prend le Fourgon 2, qui n’est le véhicule de la semaine de personne ici : gris clair ; jeudi et vendredi, absent : gris foncé');
  egal([st.textes[1][4], st.textes[1][5], st.textes[1][6]], ['#000000', '#FFFFFF', '#FFFFFF'], 'sur le gris foncé, le texte est blanc');
  egal(st.fonds[2], ['#FFE0B2', '#FFE0B2', '#FFE0B2', '#FFE0B2', '#D9D9D9', '#FFE0B2', '#FFE0B2'], 'sa ligne « véhicule du jour » : même couleur, et la même case grise le mercredi');
  // planning 1.3 : si ce véhicule est celui de la semaine d'un autre gars, la case du jour (et celle du dessous) prend SA couleur
  const s2 = semaine();
  const st2 = R.plStyles_(R.plGrilleSemaine_(s2), vehicules, index);
  egal([s2.pose[0].nom, s2.pose[0].vehiculesJour[2], s2.pose[1].vehicule], ['Kévin L.', 'Fourgon 2', 'Fourgon 2'], 'Kévin monte le mercredi dans le Fourgon 2 de Bruno');
  egal(st2.fonds[1], ['#FFE0B2', '#FFE0B2', '#FFE0B2', '#FFE0B2', '#C8E6C9', '#666666', '#666666'], 'le mercredi, la case de Kévin a la couleur de la ligne de Bruno');
  egal(st2.fonds[2], ['#FFE0B2', '#FFE0B2', '#FFE0B2', '#FFE0B2', '#C8E6C9', '#FFE0B2', '#FFE0B2'], '… et la case « véhicule du jour » du dessous aussi');
  egal(st2.fonds[3], ['#C8E6C9', '#C8E6C9', '#C8E6C9', '#C8E6C9', '#666666', '#666666', '#666666'], 'la ligne de Bruno garde sa couleur ; École, Formation, Férié : gris foncé');
  // une demi-journée d'absence AVEC un chantier : le gars travaille ce jour-là, la case garde la couleur du véhicule ; seule : gris foncé
  const s4 = semaine(); s4.pose[0].jours = ['½ Congés\n901 LES TILLEULS', '½ Congés', 'RTT\nRécupération', 'Bureau', 'Mr DUPONT'];
  egal(R.plStyles_(R.plGrilleSemaine_(s4), vehicules, index).fonds[1].slice(2), ['#FFE0B2', '#666666', '#666666', '#FFE0B2', '#FFE0B2'], '« Bureau » et un texte libre ne sont pas des absences');
  egal([R.plToutAbsence_(''), R.plToutAbsence_('congés'), R.plToutAbsence_('1/2 RTT'), R.plToutAbsence_('Atelier')], [false, true, true, false]);
  // à l'atelier aussi
  const g4 = R.plGrilleSemaine_(s4), st4 = R.plStyles_(g4, vehicules, index), la = g4.findIndex(r => r[7] === 'A') - 3;
  egal([st4.fonds[la][6], st4.textes[la][6], st4.fonds[la][4]], ['#666666', '#FFFFFF', '#FFFFFF'], 'Thomas, à l’atelier, en congés le vendredi');
  // le véhicule du jour égal au véhicule de la semaine : rien ne change ; sur l'affiche, même règle
  const s3 = semaine(); s3.pose[0].vehiculesJour = ['Plateau 1', '', 'Fourgon 2', 'Camion de location', ''];
  egal(R.plStyles_(R.plGrilleSemaine_(s3), vehicules, index).fonds[1], ['#FFE0B2', '#FFE0B2', '#FFE0B2', '#FFE0B2', '#C8E6C9', '#666666', '#666666'], 'jeudi : absent, le gris foncé passe avant le gris clair du camion');
  const a3 = R.plAffiche_(s3, index);
  egal(a3.duJour[2], ['', '', 'Fourgon 2', 'Camion de location', ''], 'l’affiche sait quel jour il change, et pour quel véhicule');
  egal([R.plCouleurJour_('fourgon 2', a3.deLaSemaine, vehicules), R.plCouleurJour_('Camion de location', a3.deLaSemaine, vehicules)], ['#C8E6C9', '#D9D9D9']);
  const html3 = R.plHtmlAffiche_(a3, vehicules, index);
  assert.ok(/background:#C8E6C9"><div style="font-size:[\d.]+em"><span class="n">901<\/span> Tilleuls<br><span class="n">903<\/span> LES LILAS<\/div><div class="p">Fourgon 2<\/div>/.test(html3), 'sur l’affiche imprimée aussi, avec le véhicule du jour en bas de la case');
  assert.ok(html3.indexOf('Camion de location') < 0 && a3.pieds[2][3] === false, 'un jour d’absence : pas de véhicule du jour écrit');
  // un camion qui n'est à personne, un jour travaillé : gris clair, et son nom en bas de la case
  const s5 = semaine(); s5.pose[0].vehiculesJour = ['Camion de location', '', '', '', ''];
  const a5 = R.plAffiche_(s5, index), html5 = R.plHtmlAffiche_(a5, vehicules, index);
  egal(a5.lignes[2][2], '901 Tilleuls\nCamion de location');
  assert.ok(html5.indexOf('style="background:#D9D9D9"><span class="n">901</span> Tilleuls<div class="p">Camion de location</div>') > -1, html5.slice(0, 900));
  egal(st.textes[2][4], '#000000');
  egal(st.fonds[3], ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#666666', '#666666', '#666666'], 'véhicule inconnu : blanc (École, Formation, Férié : gris foncé)');
  egal(st.fonds[4], ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF']);
  egal(st.fonds[5], ['#FFE0B2', '#FFE0B2', '#FFE0B2', '#FFE0B2', '#FFE0B2', '#FFE0B2', '#FFE0B2'], 'deux gars du même véhicule (écrit autrement) : la même couleur, sur d’autres chantiers');
  egal(st.fonds[8], ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#666666'], 'l’atelier n’a pas de véhicule (le vendredi, « Congés » : gris foncé)');
  egal(st.textes[3][3], '#CC0000', 'mot à éviter en rouge');
  egal(st.textes[1][2], '#000000');
  egal(R.plCouleurVehicule_('sans couleur', vehicules), '#FFFFFF', 'un code de couleur mal écrit est ignoré');
});

console.log('Lot 11.1 (planning 1.1) — la lisibilité, les hauteurs, la fenêtre de l’affiche');
test('le numéro du chantier est écrit plus petit que son nom : positions dans le texte, ligne par ligne ; à l’atelier la tâche est en gras', () => {
  egal(R.plRuns_('901 LES TILLEULS', index, 8, false), [{ debut: 0, fin: 3, taille: 8, gras: false }]);
  egal(R.plRuns_('901 LES TILLEULS\n903 LES LILAS', index, 8, false), [{ debut: 0, fin: 3, taille: 8, gras: false }, { debut: 17, fin: 20, taille: 8, gras: false }]);
  egal(R.plRuns_('½ Congés\n901 LES TILLEULS', index, 8, false), [{ debut: 9, fin: 12, taille: 8, gras: false }]);
  egal(R.plRuns_('Absent', index, 8, false), []);
  egal(R.plRuns_('Mr DUPONT', index, 8, false), [], 'pas de numéro connu : rien de petit');
  egal(R.plRuns_('9010 autre', index, 8, false), [], '« 9010 » n’est pas le chantier 901');
  egal(R.plRuns_('', index, 8, false), []); egal(R.plRuns_(null, index, 8, false), []);
  // l'affiche : les morceaux sont séparés par « / », le numéro peut suivre la tâche
  egal(R.plRuns_('901 Tilleuls / 903 LES LILAS [Fou.]', index, 11, false, true).map(r => [r.debut, r.fin, r.taille]), [[0, 3, 11], [15, 18, 11]]);
  egal(R.plRuns_('Huisseries 901 Tilleuls', indexA, 11, false, true).map(r => [r.debut, r.fin]), [[11, 14]]);
  // dans le planning, seul le PREMIER mot de la ligne peut être un numéro : un nombre dans un texte libre n'est pas un chantier
  egal(R.plRuns_('Livraison 901 portes', index, 8, false), [], '« 901 » au milieu d’un texte libre : pas un chantier');
  egal(R.plRuns_('½ 901 LES TILLEULS', index, 8, false).map(r => [r.debut, r.fin]), [[2, 5]], 'après une part (ancienne case)');
  egal(R.plRuns_('constructor toString', index, 8, false), [], 'un mot qui porte le nom d’une fonction de JavaScript n’est pas un chantier');
  egal(R.plRuns_('constructor 12', index, 8, false, true), []);
  egal(R.plNumero_('constructor', index), '');
  // l'atelier dans le planning : la tâche en gras, le numéro du chantier en petit, une absence ni l'un ni l'autre
  // (planning 1.3 : « rangement », tâche hors liste, a la même présentation que les autres)
  egal(R.plRuns_('Huisseries\n901 LES TILLEULS\n½ Congés\nrangement', indexA, 8, true), [{ debut: 0, fin: 10, gras: true }, { debut: 11, fin: 14, taille: 8, gras: false }, { debut: 37, fin: 46, gras: true }]);
  egal(R.plRuns_('Préparation\ndu camion', indexA, 8, true), [{ debut: 0, fin: 11, gras: true }], 'le texte libre écrit sous une tâche de la liste n’est pas une tâche');
  const t = 'Gaines techniques\n920 MAIRIE';
  R.plRuns_(t, indexA, 8, true).forEach(r => assert.ok(r.debut >= 0 && r.fin <= t.length && r.fin > r.debut));
});
test('hauteur des lignes : « véhicule du jour » plus fine, lignes des gars plus hautes, et qui grandissent avec le nombre de lignes de la case', () => {
  const l = jours => ['', '', jours[0] || '', jours[1] || '', '', '', '', ''];
  egal(R.plHauteur_('V', l([])), 18);
  egal(R.plHauteur_('T', l([])), 24);
  egal(R.plHauteur_('P', l(['901 LES TILLEULS'])), 52);
  egal(R.plHauteur_('P', l(['901 LES TILLEULS\n903 LES LILAS'])), 52);
  egal(R.plHauteur_('P', l(['a', '901\n903\n920\n921'])), 84, 'la case la plus remplie décide');
  egal(R.plHauteur_('A', l(['Huisseries\n901 LES TILLEULS'])), 62, 'l’atelier ne descend pas sous sa hauteur d’avant');
  egal(R.plHauteur_('A', l(['a\nb\nc\nd'])), 74);
  // dans une colonne étroite (largeur réglée à la main, ou ancien onglet), un texte prend plus de lignes : la ligne est plus haute
  const long = l(['905 UN NOM DE CHANTIER ASSEZ LONG\n901 LES TILLEULS\n903 LES LILAS']);
  egal(R.plHauteur_('P', long, [230, 230, 230, 230, 230]), R.plHauteur_('P', long));
  assert.ok(R.plHauteur_('P', long, [120, 230, 230, 230, 230]) > R.plHauteur_('P', long), 'colonne étroite : plus haut');
  egal(R.plHauteur_('P', long, [0, null, 'x']), R.plHauteur_('P', long), 'largeurs illisibles : celles de départ');
  egal(R.plHauteur_('A', l(['a\nb\nc\nd\ne\nf\ng\nh'])), 138, '4 tâches sur deux lignes');
  assert.ok(R.plHauteur_('P', l(['905 UN NOM DE CHANTIER VRAIMENT TRÈS LONG QUI PASSE À LA LIGNE\n901\n903'])) > R.plHauteur_('P', l(['905 COURT\n901\n903'])), 'un nom très long compte pour deux lignes');
});
test('la fenêtre de « Affiche A3 » : sans remarque le PDF s’ouvre seul ; avec des remarques elles sont montrées, et rien ne s’ouvre seul ; un texte tapé ne peut pas casser la fenêtre', () => {
  const adresse = 'https://docs.google.com/spreadsheets/d/ID/export?format=pdf&gid=1&range=A1:G9';
  const sans = R.plFenetreAffiche_('2026-S48', adresse, []);
  assert.ok(sans.indexOf('rien à signaler') > -1 && sans.indexOf('window.open("' + adresse + '","_blank")') > -1, sans);
  assert.ok(sans.indexOf('href="https://docs.google.com/spreadsheets/d/ID/export?format=pdf&amp;gid=1&amp;range=A1:G9" target="_blank"') > -1, 'le bouton reste là si le navigateur bloque l’ouverture');
  const avec = R.plFenetreAffiche_('2026-S48', adresse, ['Kévin L., lundi : « <b>x</b> & "y" » n’est pas dans la liste']);
  assert.ok(avec.indexOf('window.open') < 0, 'avec des remarques, le PDF ne s’ouvre pas tout seul');
  assert.ok(avec.indexOf('&lt;b&gt;x&lt;/b&gt; &amp; &quot;y&quot;') > -1 && avec.indexOf('<b>x</b>') < 0, avec);
  assert.ok(avec.indexOf('Ouvrir le PDF A3') > -1);
  assert.ok(R.plFenetreAffiche_('2026-S48', 'https://x/</script><b>', []).indexOf('</script><b>') < 0, 'une adresse ne peut pas fermer la balise du script');
  const beaucoup = R.plFenetreAffiche_('2026-S48', adresse, Array.from({ length: 30 }, (_, i) => 'remarque ' + i));
  assert.ok(beaucoup.indexOf('remarque 24') > -1 && beaucoup.indexOf('remarque 25') < 0 && beaucoup.indexOf('et 5 autre(s)') > -1);
});
test('planning 1.2 — la fenêtre avec l’affiche : sans remarque la fenêtre d’impression s’ouvre seule (A3 paysage) ; avec des remarques, un bouton « Imprimer » ; le PDF reste en secours', () => {
  const adresse = 'https://docs.google.com/spreadsheets/d/ID/export?format=pdf&gid=1&range=A1:G9';
  const affiche = R.plHtmlAffiche_(R.plAffiche_(semaine(), index), [], index);
  const sans = R.plFenetreAffiche_('2026-S48', adresse, [], affiche);
  assert.ok(sans.indexOf('@page{size:A3 landscape;margin:8mm}') > -1, 'la feuille demandée au navigateur : A3 en paysage');
  assert.ok(sans.indexOf('#affiche td.v{font-weight:normal;font-size:70%}') > -1, 'planning 1.5 : le véhicule est écrit petit sur l’affiche imprimée aussi');
  assert.ok(/\.n\{[^}]*white-space:nowrap/.test(sans) && /\.p\{font-size:65%/.test(sans), 'planning 1.4 : un numéro de chantier n’est jamais coupé en deux ; le véhicule du jour est petit');
  assert.ok(sans.indexOf('@media print{.ecran{display:none!important}') > -1 && sans.indexOf('<div id="zone"><table id="affiche"') > -1, 'à l’impression, on ne voit que l’affiche');
  assert.ok(/setTimeout\(imprimer,400\);<\/script>$/.test(sans) && sans.indexOf('window.print()') > -1, 'la fenêtre d’impression s’ouvre toute seule');
  assert.ok(sans.indexOf('window.open') < 0, 'le PDF ne s’ouvre plus tout seul');
  assert.ok(sans.indexOf('onclick="imprimer()"') > -1 && sans.indexOf('Imprimer l’affiche (A3 paysage)') > -1);
  assert.ok(sans.indexOf('href="https://docs.google.com/spreadsheets/d/ID/export?format=pdf&amp;gid=1&amp;range=A1:G9" target="_blank"') > -1 && sans.indexOf('ouvre le PDF A3') > -1, 'le PDF reste en secours');
  assert.ok(sans.indexOf('window.onafterprint') > -1 && sans.indexOf('google.script.host.close()') > -1, 'la fenêtre se ferme après l’impression');
  const avec = R.plFenetreAffiche_('2026-S48', adresse, ['Kévin L., lundi : « <b>x</b> » n’est pas dans la liste'], affiche);
  assert.ok(avec.indexOf('setTimeout(imprimer') < 0, 'avec des remarques, rien ne s’ouvre tout seul');
  assert.ok(avec.indexOf('onclick="imprimer()"') > -1 && avec.indexOf('&lt;b&gt;x&lt;/b&gt;') > -1 && avec.indexOf('<b>x</b>') < 0, avec.slice(0, 900));
  // les balises sont équilibrées : la fenêtre ne peut pas être cassée par l'affiche
  ['table', 'tr', 'td', 'div', 'span', 'script', 'style'].forEach(b => egal((sans.match(new RegExp('<' + b + '[ >]', 'g')) || []).length, (sans.match(new RegExp('</' + b + '>', 'g')) || []).length, b));
});

test('planning 1.4 — l’affiche : une seule taille pour les cases normales (pose : la taille de base ; atelier : celle de trois lignes) ; le véhicule du jour en bas de la case ne réduit pas un chantier seul', () => {
  const s = { lundi: '2026-11-23', pose: [], atelier: [] };
  for (let i = 0; i < 12; i++) s.pose.push({ nom: 'Poseur ' + i, vehicule: 'Plateau 1', jours: ['901 LES TILLEULS', '901 LES TILLEULS\n903 LES LILAS', '901 LES TILLEULS', '901 LES TILLEULS\n903 LES LILAS', 'Congés'], vehiculesJour: ['', '', i === 0 ? 'N°9 Trafic' : '', i === 0 ? 'N°9 Trafic' : '', i === 0 ? 'N°9 Trafic' : ''] });
  ['Huisseries', 'Huisseries\n901 LES TILLEULS', 'Huisseries\n901 LES TILLEULS\n903 LES LILAS', 'Huisseries\n901 LES TILLEULS\n903 LES LILAS\n920 MAIRIE', 'Congés'].forEach((x, i) => s.atelier.push({ nom: 'Atelier ' + i, jours: [x, '', '', '', ''] }));
  const a = R.plAffiche_(s, indexA), m = R.plMesuresAffiche_(a), T = m.taille;
  // lignes du tableau : 0 jours, 1 POSE, 2 à 13 les poseurs, 14 ATELIER, 15 à 19 l'atelier
  egal(m.tailles[3].slice(2), [T, T, T, T, T], 'pose : un chantier, deux chantiers, une absence : la même taille, celle des prénoms');
  egal(m.tailles[3][1], T);
  const n = m.tailles[15][2];
  egal([m.tailles[16][2], m.tailles[17][2], m.tailles[19][2]], [n, n, n], 'atelier : une, deux ou trois lignes : la même taille');
  assert.ok(n < T && n >= 9, 'celle d’une case de trois lignes, plus petite que la taille de base : ' + n + ' contre ' + T);
  assert.ok(m.tailles[18][2] < n && m.tailles[18][2] >= 7, 'quatre lignes : plus petit, dans cette case seulement (' + m.tailles[18][2] + ')');
  egal(m.chargees, [], 'rien de trop chargé');
  // le véhicule du jour : sur la dernière ligne, il ne compte pas comme un chantier
  egal([a.lignes[2][4], a.lignes[2][5], a.lignes[2][6]], ['901 Tilleuls\nN°9 Trafic', '901 Tilleuls\n903 LES LILAS\nN°9 Trafic', 'Congés'], 'le nom du véhicule, tel qu’il est écrit dans le planning ; rien un jour d’absence');
  egal(m.tailles[2][4], T, 'un chantier et son véhicule du jour : le chantier garde sa taille normale');
  egal(m.taillePied, Math.round(T * 0.65), 'le véhicule du jour : une seule taille sur toute l’affiche');
  const h = R.plHtmlAffiche_(a, [], indexA);
  assert.ok(h.indexOf('<td class="j" style="background:#D9D9D9"><span class="n">901</span> Tilleuls<div class="p">N°9 Trafic</div></td>') > -1, 'case à la taille normale : rien de plus (gris clair : ce véhicule n’est à personne)');
  assert.ok(/<td class="j" style="background:#D9D9D9"><div style="font-size:0\.\d+em"><span class="n">901<\/span> Tilleuls<br><span class="n">903<\/span> LES LILAS<\/div><div class="p">N°9 Trafic<\/div><\/td>/.test(h), 'case réduite : seuls les chantiers le sont, pas le véhicule du jour');
  assert.ok(m.tailles[2][5] < T && m.tailles[2][5] >= 9, 'deux chantiers et le véhicule du jour : un peu plus petit, pour tenir (' + m.tailles[2][5] + ')');
  egal(R.plRunsAffiche_('901 Tilleuls\nN°9 Trafic', indexA, 8, 9), [{ debut: 0, fin: 3, taille: 8, gras: false }, { debut: 3, fin: 12, gras: true }, { debut: 13, fin: 23, taille: 9, gras: false }], 'le véhicule : petit et maigre');
  egal(R.plRunsAffiche_('901 Tilleuls\n903 LES LILAS', indexA, 8, 0).length, 4, 'sans véhicule du jour : la dernière ligne est un chantier comme un autre');
  // 20 poseurs et 7 gars d'atelier : la taille normale de l'atelier ne descend pas sous 9 points
  const p = { lundi: '2026-11-23', pose: [], atelier: [] };
  for (let i = 0; i < 20; i++) p.pose.push({ nom: 'Poseur ' + i, vehicule: 'Plateau 1', jours: ['901 LES TILLEULS', '', '', '', ''], vehiculesJour: ['', '', '', '', ''] });
  for (let i = 0; i < 7; i++) p.atelier.push({ nom: 'Atelier ' + i, jours: ['Huisseries\n901 LES TILLEULS', 'Huisseries', '', '', ''] });
  const mp = R.plMesuresAffiche_(R.plAffiche_(p, indexA));
  egal([mp.tailles[23][2], mp.tailles[23][3], mp.chargees], [9, 9, []], 'feuille pleine (taille de base ' + mp.taille + ')');
});
console.log('\nPlanning 1.3 — la saisie de plusieurs chantiers, l’atelier à plusieurs tâches, le binôme');
test('« 901 903 » : deux numéros de la liste séparés par une espace sont deux chantiers ; un texte n’est jamais coupé', () => {
  egal(R.plCompleter_('901 903', index), '901 LES TILLEULS\n903 LES LILAS');
  egal(R.plCompleter_('901 903 920', index), '901 LES TILLEULS\n903 LES LILAS\n920 MAIRIE');
  egal(R.plCompleter_('901 + 903', index), '901 LES TILLEULS\n903 LES LILAS', 'l’ancienne façon marche toujours');
  egal(R.plCompleter_('901 LES TILLEULS', index), '901 LES TILLEULS');
  egal(R.plCompleter_('901 pose des plinthes', index), '901 pose des plinthes', 'un texte après le numéro : gardé tel quel');
  egal(R.plCompleter_('901 9010', index), '901 9010', '« 9010 » n’est pas un chantier : rien n’est coupé');
  egal(R.plCompleter_(R.plCompleter_('901 903', index), index), '901 LES TILLEULS\n903 LES LILAS', 'une case rangée ne change plus');
});
test('« +903 » ajoute un chantier à la case, « -901 » le retire ; tout autre texte reste un texte', () => {
  egal(R.plAjouterRetirer_('+903', '901 LES TILLEULS', index), '901 LES TILLEULS\n903 LES LILAS');
  egal(R.plAjouterRetirer_('+ 903 920', '901 LES TILLEULS', index), '901 LES TILLEULS\n903 LES LILAS\n920 MAIRIE');
  egal(R.plAjouterRetirer_('+903 +920', '901 LES TILLEULS', index), '901 LES TILLEULS\n903 LES LILAS\n920 MAIRIE');
  egal(R.plAjouterRetirer_('+901', '901 LES TILLEULS', index), '901 LES TILLEULS', 'déjà dans la case : pas de doublon');
  egal(R.plAjouterRetirer_('+903', '', index), '903 LES LILAS', 'dans une case vide : le chantier');
  egal(R.plAjouterRetirer_('+903', undefined, index), '903 LES LILAS');
  egal(R.plAjouterRetirer_('+903', 'Congés', index), 'Congés\n903 LES LILAS', 'ce qui était écrit est gardé');
  egal(R.plAjouterRetirer_('-901', '901 LES TILLEULS\n903 LES LILAS', index), '903 LES LILAS');
  egal(R.plAjouterRetirer_(-901, '901 LES TILLEULS\n903 LES LILAS', index), '903 LES LILAS', 'un « -901 » que Google aurait lu comme un nombre');
  egal(R.plAjouterRetirer_('-901 -903', '901 LES TILLEULS\n903 LES LILAS', index), '');
  egal(R.plAjouterRetirer_('-920', '901 LES TILLEULS', index), '901 LES TILLEULS', 'pas dans la case : rien ne change');
  egal(R.plAjouterRetirer_('-901', 'Huisseries\n901 LES TILLEULS\n903 LES LILAS', indexA), 'Huisseries\n903 LES LILAS', 'à l’atelier aussi');
  egal(['- voir avec Paul', '+33 6 12 34', '901', '+', '-', '+ 901 demain', ''].map(x => R.plAjouterRetirer_(x, '901 LES TILLEULS', index)), [null, null, null, null, null, null, null]);
});
test('atelier : « hui 901 903 gt 920 » → chaque tâche ouvre un bloc, les numéros qui suivent lui appartiennent', () => {
  const rangee = 'Huisseries\n901 LES TILLEULS\n903 LES LILAS\nGaines techniques\n920 MAIRIE';
  egal(R.plCompleterAtelier_('hui 901 903 gt 920', indexA), rangee);
  egal(R.plCompleterAtelier_('Huisseries 901, 903 gaines tech 920', indexA), rangee, 'tâches écrites en entier ou par leur début, virgule tolérée');
  egal(R.plCompleterAtelier_(rangee, indexA), rangee, 'une case rangée ne change plus');
  egal(R.plCompleterAtelier_('gt', indexA), 'Gaines techniques', 'les initiales d’une tâche de plusieurs mots');
  egal(R.plTacheEnTete_('gt 920', TACHES), { tache: 'Gaines techniques', reste: '920', exacte: false });
  egal(R.plTacheEnTete_('vg', TACHES), { tache: 'Vantaux GT', reste: '', exacte: false });
  egal(R.plCompleterAtelier_('901 903', indexA), '901 LES TILLEULS\n903 LES LILAS', 'des chantiers sans tâche');
  egal(R.plBlocsAtelier_(rangee, indexA), [{ tache: 'Huisseries', chantier: '901 LES TILLEULS\n903 LES LILAS' }, { tache: 'Gaines techniques', chantier: '920 MAIRIE' }]);
  egal(R.plTexteAfficheAtelier_(rangee, indexA), 'Huisseries\n901 Tilleuls\n903 LES LILAS\nGaines techniques\n920 MAIRIE');
  // les textes libres ne sont jamais abîmés
  egal(['Livraison 901 portes', 'pré du haut', 'hui rangement', 'Débit R+1', 'Rangement', '½ journée de rangement'].map(x => R.plCompleterAtelier_(x, indexA)),
    ['Livraison 901 portes', 'pré du haut', 'hui rangement', 'Débit R+1', 'Rangement', '½ journée de rangement']);
  egal(R.plCompleterAtelier_('cong', indexA), 'Congés');
  egal(R.plCompleterAtelier_('Formation', indexA), 'Formation');
});
test('atelier : une tâche hors liste (« gaines spéciales 920 ») a la même présentation que les autres, et « Vérifier » propose de l’ajouter', () => {
  egal(R.plCompleterAtelier_('gaines spéciales 920', indexA), 'Gaines spéciales\n920 MAIRIE', 'majuscule en tête, au-dessus de son chantier');
  egal(R.plCompleterAtelier_('hui 901 gaines spéciales 920 903', indexA), 'Huisseries\n901 LES TILLEULS\nGaines spéciales\n920 MAIRIE\n903 LES LILAS');
  const rangee = 'Gaines spéciales\n920 MAIRIE\n903 LES LILAS';
  egal(R.plCompleterAtelier_(rangee, indexA), rangee, 'une case rangée ne change plus');
  egal(R.plBlocsAtelier_(rangee, indexA), [{ tache: 'Gaines spéciales', chantier: '920 MAIRIE\n903 LES LILAS' }]);
  egal(R.plRuns_(rangee, indexA, 8, true), [{ debut: 0, fin: 16, gras: true }, { debut: 17, fin: 20, taille: 8, gras: false }, { debut: 28, fin: 31, taille: 8, gras: false }], 'en gras, comme une tâche de la liste');
  egal(R.plAtelierDetail_('Huisseries\n901 LES TILLEULS\nGaines spéciales\nCongés\n½ journée de rangement', indexA).sortes, ['tache', 'chantier', 'tache', 'cas', 'texte']);
  const s = { lundi: '2026-11-23', pose: [], atelier: [{ nom: 'Paul M.', jours: ['gaines spéciales 920', 'Gaines spéciales', 'hui 901', 'Congés', ''] }] };
  const v = R.plVerifier_(s, indexA);
  egal(v.horsListe, ['Gaines spéciales'], 'une seule fois, même écrite deux jours');
  egal(v.remarques.filter(x => /Gaines spéciales/.test(x)).length, 1);
  assert.ok(/la tâche « Gaines spéciales » \(Paul M\., lundi\) n’est pas dans la liste des tâches.*LISTES, colonne K/.test(v.remarques.join(' | ')), v.remarques.join(' | '));
  egal(v.semaine.atelier[0].jours[0], 'Gaines spéciales\n920 MAIRIE');
});
// Une feuille de semaine : lignes 1 à 3 (titre, cases, en-têtes), puis un gars par ligne « P » et, dessous, sa ligne « véhicule du jour »
const feuille = () => [[], [], [],
  ['Plateau 1', 'Kévin L.', '', '', '', '', '', 'P'], ['', '', '', '', '', '', '', 'V'],
  ['Plateau 1', 'Bruno M.', '', '', '', '', '', 'P'], ['', '', '', 'Fourgon 2', '', '', '', 'V'],
  ['Fourgon 2', 'Léo M.', '', '', '', '', '', 'P'], ['', '', '', '', '', '', '', 'V'],
  ['', 'Sans Véhicule', '', '', '', '', '', 'P'], ['', '', '', '', '', '', '', 'V'],
  ['', 'Atelier 1', '', '', '', '', '', 'A']];
test('binôme : ce qui est tapé dans la case d’un gars se recopie chez ses équipiers (même véhicule) si leur case est vide : les chantiers et le texte libre, jamais une absence', () => {
  const v = feuille(), etat = {};
  const taper = (l, c, x) => { v[l - 1][c - 1] = x; return R.plBinome_(v, l, c, index, etat).map(x => ({ ligne: x.ligne, colonne: x.colonne, valeur: x.valeur })); };
  egal(taper(4, 3, '901 LES TILLEULS'), [{ ligne: 6, colonne: 3, valeur: '901 LES TILLEULS' }], 'Bruno (Plateau 1) reçoit le chantier ; Léo (Fourgon 2) non');
  egal([v[5][2], v[7][2], v[9][2], v[11][2]], ['901 LES TILLEULS', '', '', ''], 'ni l’autre véhicule, ni un gars sans véhicule, ni l’atelier');
  // planning 1.4 : jamais une absence ; le texte libre, lui, est recopié ; d'une case mêlée, tout sauf l'absence
  egal(taper(4, 5, 'Congés'), []);
  egal(taper(4, 5, 'Mr DUPONT'), [{ ligne: 6, colonne: 5, valeur: 'Mr DUPONT' }], 'un client (texte libre) est recopié');
  ['Absent', 'Congés', 'RTT', 'Récupération', 'École', 'Formation', 'Férié', '½ RTT', 'congés\nFormation'].forEach(x => egal(taper(4, 7, x), [], x));
  egal(taper(4, 7, 'essai\n½ RTT\nSAV / divers'), [{ ligne: 6, colonne: 7, valeur: 'essai\nSAV / divers' }], 'le texte libre et « SAV / divers », sans l’absence');
  egal(taper(4, 7, 'Récupération'), [], 'le premier est absent : l’équipier garde ce qu’il a');
  egal(v[5][6], 'essai\nSAV / divers');
  egal(taper(4, 5, '½ Congés\n903 LES LILAS'), [{ ligne: 6, colonne: 5, valeur: '903 LES LILAS' }]);
  // une case déjà remplie n'est jamais écrasée
  v[5][5] = 'Formation';
  egal(taper(4, 6, '920 MAIRIE'), []);
  egal(v[5][5], 'Formation');
  // le véhicule du JOUR compte : mardi, Bruno est dans le Fourgon 2 → il fait équipe avec Léo, pas avec Kévin
  egal(taper(4, 4, '901 LES TILLEULS'), []);
  egal(taper(8, 4, '903 LES LILAS'), [{ ligne: 6, colonne: 4, valeur: '903 LES LILAS' }]);
  // un gars sans véhicule ne forme d'équipe avec personne ; une ligne d'atelier ou « véhicule du jour » ne recopie rien
  egal(taper(10, 3, '920 MAIRIE'), []);
  egal(taper(12, 3, 'Huisseries'), []);
  egal(taper(5, 3, 'Plateau 1'), []);
});
test('binôme : si la case du premier change, l’équipier suit — sauf si sa case a été changée à la main entre-temps', () => {
  const v = feuille(), etat = {};
  const taper = (l, c, x) => { v[l - 1][c - 1] = x; return R.plBinome_(v, l, c, index, etat).map(x => ({ ligne: x.ligne, colonne: x.colonne, valeur: x.valeur })); };
  taper(4, 3, '901 LES TILLEULS');
  egal(taper(4, 3, '903 LES LILAS'), [{ ligne: 6, colonne: 3, valeur: '903 LES LILAS' }], 'il suit');
  egal(taper(4, 3, '903 LES LILAS\n920 MAIRIE'), [{ ligne: 6, colonne: 3, valeur: '903 LES LILAS\n920 MAIRIE' }], 'un chantier ajouté : il suit');
  egal(taper(4, 3, 'Congés'), [], 'le premier en congés : l’équipier garde ses chantiers');
  egal(v[5][2], '903 LES LILAS\n920 MAIRIE');
  egal(taper(4, 3, '901 LES TILLEULS'), [{ ligne: 6, colonne: 3, valeur: '901 LES TILLEULS' }], 'il suit toujours');
  egal(taper(4, 3, ''), [{ ligne: 6, colonne: 3, valeur: '' }], 'la case du premier est vidée : la sienne aussi');
  // changée à la main : elle ne suit plus
  taper(4, 3, '901 LES TILLEULS');
  egal(taper(6, 3, '920 MAIRIE'), [], 'Bruno change sa case : celle de Kévin (tapée à la main) ne bouge pas');
  egal(v[3][2], '901 LES TILLEULS');
  egal(taper(4, 3, '903 LES LILAS'), [], 'et Bruno ne suit plus Kévin');
  egal(v[5][2], '920 MAIRIE');
  egal(etat, {}, 'plus rien à retenir');
  // l'équipier ne tire pas le premier : Kévin tape, Bruno suit ; puis c'est Bruno qui change → Kévin reste
  const w = feuille(), e2 = {};
  w[3][3] = '901 LES TILLEULS'; R.plBinome_(w, 4, 4, index, e2);          // mardi : Bruno est dans un autre véhicule → rien
  w[3][5] = '901 LES TILLEULS'; R.plBinome_(w, 4, 6, index, e2);          // jeudi : Bruno suit
  egal(w[5][5], '901 LES TILLEULS');
  w[5][5] = '903 LES LILAS';
  egal(R.plBinome_(w, 6, 6, index, e2), []);
  egal(w[3][5], '901 LES TILLEULS');
});

console.log('Planning 1.34 — les gars de la pose rangés par véhicule, le chef d’équipe en premier');
const equipes = () => {
  const g = (nom, vehicule, lundi, vj) => ({ nom: nom, vehicule: vehicule, jours: [lundi, '', '', '', ''], vehiculesJour: ['', vj || '', '', '', ''] });
  return { lundi: '2026-11-23', publier: false, etat: '',
    pose: [g('Alain B.', 'N°10', '901 LES TILLEULS', 'N°1'), g('Bruno M.', 'N°2', '903 LES LILAS'), g('Denis C.', '', 'Absent'), g('Éric A.', 'N°2', '901 LES TILLEULS'),
      g('Kévin L.', 'N°1', '903 LES LILAS', 'N°10'), g('Luc D.', 'Kangoo', '901 LES TILLEULS'), g('Marc E.', 'N°10', 'Congés'), g('Noé F.', 'Berlingo', '')],
    atelier: [{ nom: 'Thomas R.', jours: ['Bureau', '', '', '', ''] }, { nom: 'Alban S.', jours: ['', '', '', '', ''] }] };
};
const CHEFS = { 'eric a.': true, 'marc e.': true };
test('le numéro d’un véhicule : celui qui suit « N° », sinon le premier nombre ; aucun nombre : pas de numéro', () => {
  egal(['N°1', 'N° 10', 'n°3 Trafic', 'Plateau 2', 'Trafic 12 N°4', 'No 7', 'Kangoo', '', null].map(R.plNumeroVehicule_), [1, 10, 3, 2, 4, 7, null, null, null]);
});
test('l’ordre : N°1, N°2, N°10 (l’ordre des nombres), puis les véhicules sans numéro (alphabétique), puis les gars sans véhicule ; dans un véhicule, le chef puis les autres', () => {
  egal(CHEFS[R.plNorm_('Éric A.')], true, 'les chefs sont donnés sans majuscules ni accents');
  const s = equipes(), avant = j(s.pose.slice().sort((a, b) => (a.nom < b.nom ? -1 : 1)));
  const r = R.plTrierPose_(s.pose, CHEFS);
  egal(r.map(g => g.nom + ' ' + g.vehicule), ['Kévin L. N°1', 'Éric A. N°2', 'Bruno M. N°2', 'Marc E. N°10', 'Alain B. N°10', 'Noé F. Berlingo', 'Luc D. Kangoo', 'Denis C. ']);
  egal(j(r.slice().sort((a, b) => (a.nom < b.nom ? -1 : 1))), avant, 'chaque gars garde ses cinq jours et ses véhicules du jour');
  assert.ok(r.every(g => s.pose.indexOf(g) > -1) && r.length === s.pose.length, 'les mêmes gars, ni plus ni moins');
  // sans chef : alphabétique dans chaque véhicule ; le véhicule du jour ne compte pas (Alain reste dans le N°10)
  egal(R.plTrierPose_(s.pose).map(g => g.nom), ['Kévin L.', 'Bruno M.', 'Éric A.', 'Alain B.', 'Marc E.', 'Noé F.', 'Luc D.', 'Denis C.']);
  // deux chefs dans le même véhicule : tous les deux en tête, par ordre alphabétique ; relancé : le même ordre
  const deux = R.plTrierPose_(s.pose, { 'eric a.': true, 'bruno m.': true, 'marc e.': true });
  egal(deux.map(g => g.nom).slice(1, 3), ['Bruno M.', 'Éric A.']);
  egal(R.plTrierPose_(r, CHEFS).map(g => g.nom), r.map(g => g.nom));
  egal(R.plTrierPose_([], CHEFS), []);
});
test('la grille écrite puis relue : la ligne « véhicule du jour » suit son gars', () => {
  const s = equipes(); s.pose = R.plTrierPose_(s.pose, CHEFS);
  const grille = R.plGrilleSemaine_(s), k = grille.findIndex(l => l[1] === 'Kévin L.'), a = grille.findIndex(l => l[1] === 'Alain B.');
  egal([grille[k].slice(0, 3), grille[k + 1].slice(1, 4), grille[a].slice(0, 3), grille[a + 1].slice(1, 4)],
    [['N°1', 'Kévin L.', '903 LES LILAS'], ['véhicule du jour', '', 'N°10'], ['N°10', 'Alain B.', '901 LES TILLEULS'], ['véhicule du jour', '', 'N°1']]);
  egal(j(R.plLireSemaine_(grille).pose), j(s.pose));
});
test('« Vérifier la semaine » range la pose par véhicule ; l’atelier reste par ordre alphabétique', () => {
  const r = R.plVerifier_(equipes(), Object.assign({}, index, { chefs: CHEFS }));
  egal(r.semaine.pose.map(g => g.nom), ['Kévin L.', 'Éric A.', 'Bruno M.', 'Marc E.', 'Alain B.', 'Noé F.', 'Luc D.', 'Denis C.']);
  egal(r.semaine.atelier.map(g => g.nom), ['Alban S.', 'Thomas R.']);
  assert.ok(!r.remarques.some(x => /rangés par véhicule/.test(x)), r.remarques.join(' | '));
});
test('une semaine publiée et pas changée depuis n’est pas rangée, et c’est dit ; « Publier » cochée, ou « Modifié depuis la publication » : elle est rangée', () => {
  const idx = Object.assign({}, index, { chefs: CHEFS }), noms = s => s.pose.map(g => g.nom).join(',');
  const publiee = equipes(); publiee.etat = 'Publié le 20/11 à 10 h 05';
  const depart = noms(publiee);
  let r = R.plVerifier_(publiee, idx);
  egal(noms(r.semaine), depart);
  egal(r.remarques.filter(x => /rangés par véhicule/.test(x)), ['Les gars de la pose ne sont pas rangés par véhicule : cette semaine est publiée, et la ranger la marquerait « Modifié ». Pour la ranger : coche « Publier », puis relance tout de suite « Vérifier la semaine ».']);
  egal(r.semaine.atelier.map(g => g.nom), ['Alban S.', 'Thomas R.'], 'l’atelier est rangé comme avant');
  // « Publier » cochée : elle va être publiée de nouveau, elle est rangée
  const cochee = equipes(); cochee.etat = 'Publié le 20/11 à 10 h 05'; cochee.publier = true;
  r = R.plVerifier_(cochee, idx);
  egal([r.semaine.pose[0].nom, r.remarques.some(x => /rangés par véhicule/.test(x))], ['Kévin L.', false]);
  // déjà marquée « Modifié » : il faudra la republier de toute façon
  const modifiee = equipes(); modifiee.etat = '⚠ Modifié depuis la publication du 20/11 à 10 h 05 : les gars voient encore l’ancienne version. Recoche « Publier ».';
  egal(R.plVerifier_(modifiee, idx).semaine.pose[0].nom, 'Kévin L.');
  // publiée et déjà dans le bon ordre : rien à dire
  const rangee = equipes(); rangee.pose = R.plTrierPose_(rangee.pose, CHEFS); rangee.etat = 'Publié le 20/11 à 10 h 05';
  r = R.plVerifier_(rangee, idx);
  egal([noms(r.semaine), r.remarques.some(x => /rangés par véhicule/.test(x))], ['Kévin L.,Éric A.,Bruno M.,Marc E.,Alain B.,Noé F.,Luc D.,Denis C.', false]);
  egal([R.plEstPubliee_(null), R.plEstPubliee_({ etat: 'Pas encore publié' }), R.plEstPubliee_({ etat: '' })], [false, false, false]);
});
test('ajouter un gars à la pose : dans son véhicule, après le chef ; un renfort qui revient à la pose aussi', () => {
  let r = R.plAjouterGars_(equipes(), 'Carl Z.', 'pose', 'N°2', CHEFS);
  egal(r.semaine.pose.map(g => g.nom).slice(0, 5), ['Kévin L.', 'Éric A.', 'Bruno M.', 'Carl Z.', 'Marc E.']);
  const s = equipes(); s.atelier.push({ nom: 'Yann G.', jours: ['', '', '', '', ''] });
  r = R.plAppliquerRenforts_(s, [{ nom: 'Yann G.', de: '2026-S46', a: '2026-S47', pose: true, vehicule: 'N°1' }], false, CHEFS);
  egal(r.semaine.pose.map(g => g.nom).slice(0, 3), ['Kévin L.', 'Yann G.', 'Éric A.'], j(r));
});

test('(relecture) « N°1 », « N° 1 » et « N°01 » sont le même véhicule : le chef passe devant ; « N°1 bis » est un autre véhicule', () => {
  const g = (nom, vehicule) => ({ nom: nom, vehicule: vehicule, jours: ['', '', '', '', ''], vehiculesJour: ['', '', '', '', ''] });
  const r = R.plTrierPose_([g('Alain B.', 'N° 1'), g('Bruno M.', 'N°01'), g('Zoé C.', 'N°1'), g('Yann D.', 'N°1 bis'), g('Carl E.', 'n°1')], { 'zoe c.': true });
  egal(r.map(x => x.nom), ['Zoé C.', 'Alain B.', 'Bruno M.', 'Carl E.', 'Yann D.']);
});
test('(relecture) une semaine PASSÉE et publiée : pas rangée, et aucune remarque (elle ne se republie pas)', () => {
  const s = equipes(); s.etat = 'Publié le 13/11 à 10 h 05';
  const depart = s.pose.map(g => g.nom).join(','), r = R.plVerifier_(s, Object.assign({}, index, { chefs: CHEFS, semainePassee: true }));
  egal([r.semaine.pose.map(g => g.nom).join(','), r.remarques.some(x => /rangés par véhicule/.test(x))], [depart, false]);
});
test('(relecture) la clé de chaque ligne d’une semaine : le gars, sa ligne « véhicule du jour », le titre ; un nom écrit deux fois est numéroté', () => {
  const s = equipes(); s.pose = s.pose.slice(0, 2).concat([{ nom: 'alain b.', vehicule: '', jours: ['', '', '', '', ''], vehiculesJour: ['', '', '', '', ''] }]);
  egal(R.plClesLignes_(R.plGrilleSemaine_(s).slice(3)),
    ['T|pose|1', 'P|alain b.|1', 'vj|P|alain b.|1', 'P|bruno m.|1', 'vj|P|bruno m.|1', 'P|alain b.|2', 'vj|P|alain b.|2', 'T|atelier|1', 'A|thomas r.|1', 'A|alban s.|1']);
  egal(R.plClesLignes_([['', 'véhicule du jour', '', '', '', '', '', 'V'], ['', '', '', '', '', '', '', ''], null]), ['', '', '']);
});

console.log('Planning 1.35 — le plateau en gras rouge');
test('le plateau est reconnu au MOT « plateau » dans le nom du véhicule (majuscules et accents ignorés), pas au numéro', () => {
  egal(['N°11 PLATEAU', 'n°3 plateau', 'Plateau 1', 'Le Plâteau', 'N°11', 'Fourgon 2', '', null, undefined].map(R.plEstPlateau_), [true, true, true, true, false, false, false, false, false]);
});
test('les plages de la règle d’une semaine : la colonne A du premier au dernier gars de la pose, puis les cinq jours de chaque ligne « véhicule du jour » ; rien sans gars à la pose', () => {
  egal(R.plPlagesPlateau_(R.plGrilleSemaine_(semaine())), [[5, 1, 3, 1], [6, 3, 1, 5], [8, 3, 1, 5]]);
  const s = semaine(); s.pose = [];
  egal(R.plPlagesPlateau_(R.plGrilleSemaine_(s)), []);
  egal([R.plPlagesPlateau_(null), R.plPlagesPlateau_([])], [[], []]);
});
test('affiche : le véhicule du jour « plateau », en bas de la case, est en gras rouge ; un autre véhicule reste maigre', () => {
  const rouge = R.plRunsAffiche_('901 Tilleuls\nN°11 PLATEAU', index, 8, 7), noir = R.plRunsAffiche_('901 Tilleuls\nFourgon 2', index, 8, 7);
  egal(rouge[rouge.length - 1], { debut: 13, fin: 25, taille: 7, gras: true, couleur: '#CC0000' });
  egal(noir[noir.length - 1], { debut: 13, fin: 22, taille: 7, gras: false });
  // un chantier qui porterait le mot « plateau », sans véhicule du jour : rien en rouge
  assert.ok(R.plRunsAffiche_('Mr PLATEAU', index, 8, 0).every(x => !x.couleur));
});
test('affiche à imprimer : le véhicule de la semaine « plateau » et le véhicule du jour « plateau » sont en gras rouge ; les autres ne changent pas', () => {
  const s = semaine(); s.pose[1].vehiculesJour = ['Plateau 1', '', '', '', ''];
  const html = R.plHtmlAffiche_(R.plAffiche_(s, index), [{ nom: 'Plateau 1', couleur: '#FFE0B2' }, { nom: 'Fourgon 2', couleur: '#C8E6C9' }], index);
  assert.ok(html.indexOf('<td class="v" style="color:#CC0000;font-weight:bold">Plateau 1</td>') > -1, 'le véhicule de la semaine');
  assert.ok(html.indexOf('<td class="v">Fourgon 2</td>') > -1, 'un autre véhicule');
  assert.ok(html.indexOf('<div class="p" style="color:#CC0000;font-weight:bold">Plateau 1</div>') > -1, 'le véhicule du jour');
  assert.ok(html.indexOf('<div class="p">Fourgon 2</div>') > -1, 'un autre véhicule du jour');
});

console.log('\n' + reussis + ' test(s) réussi(s)' + (process.exitCode ? ' — DES TESTS ONT ÉCHOUÉ' : ''));

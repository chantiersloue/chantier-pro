// Tests du lot 17, côté appli — (1) la fiche de fabrication : le « Temps prévu (heures) » facultatif (colonne 19 de l'onglet
// SÉRIES du planning : un nombre) et les quantités d'huisseries par épaisseur (colonne 20 : « 8x75 + 4x98 »), écrits à la création
// de la ligne, ensuite seulement dans une case vide ; (2) la vue « Atelier » d'un chantier (action « atelier ») : lecture seule,
// même accès que le carnet, rien de personnel.
// Tout se passe dans le faux Google : node tests/lot17-atelier.test.js
// Tous les noms sont inventés ; aucun vrai mail ne part.
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { creerGoogle, chargerScript } = require('./gas-harness');

const FRANCK = 'franck@loue.test', SEB = 'seb@loue.test', CHEF = 'chef@loue.test';
const JEUDI = new Date(2026, 10, 19, 10, 0, 0).getTime();   // jeudi 19/11/2026, semaine 47
const JOUR = 86400000;
const R_LOT = 'Séries d’atelier (numéro automatique, registre)';
const TITRES = ['N°', 'Chantier', 'Type', 'Semaine souhaitée', 'État', 'Prévu (écrit par le programme)', 'Opérateur', 'Temps', 'Matériaux (montant)',
  'Commande portes', 'Commande vitrage', 'PDF', 'Demandée par', 'Validée par', 'Faite le', 'Remarque', 'Réf. (ne pas modifier)', 'Semaines prévues (ne pas modifier)'];
// Les six colonnes de la prévision de charge, posées par le programme du planning (lot 17) à droite des 18 premières
const TITRES_17 = ['Heures prévues (fiche de fab)', 'Quantités : « 8x75 + 4x98 »', 'Calcul des heures (fiche ou forfait ; vide : automatique)',
  'Heures (prévision, écrit par le programme)', 'Jours (prévision, écrit par le programme)', 'Jours placés (écrit par le programme)'];
const j = x => JSON.stringify(x);
const egal = (a, b, m) => assert.strictEqual(j(a), j(b), m);

// RÉGLAGES ATELIER : A6 = la lettre de toutes les séries (« B »), B6 = son libellé, C6 = le dernier numéro donné ; E = les types, G = l'abréviation
function reglagesAtelier(env) {
  const types = [['Huisseries', 'Huiss.'], ['Mobilier', 'Mob.'], ['Portes intérieures / blocs-portes', 'Portes'], ['Divers atelier', 'Divers']];
  const l = [['RÉGLAGES ATELIER'], ['Environnement', env], ['Lien', ''], [], ['Préfixe', 'Libellé', 'Dernier numéro', '', 'Type', '', 'Abréviation']];
  types.forEach((t, i) => l.push(i ? ['', '', '', '', t[0], '', t[1]] : ['B', 'Séries d’atelier', 0, '', t[0], '', t[1]]));
  return l;
}
// o.titres : les titres de l'onglet SÉRIES (défaut : les 18 du lot 16 + les 6 du lot 17) ; o.colonnes : le nombre de colonnes de l'onglet
// o.allume : false = réglage éteint ; o.installe : false = lot 16 pas installé ; o.planningEnv : ce que dit B2 de RÉGLAGES ATELIER
function environnement(o = {}) {
  const g = creerGoogle({ nomSheet: 'ChantierPro', proprietes: { DRIVE_ROOT_ID: 'RACINE', DRIVE_PLANNING_ID: 'PLANNING', HACHAGE_ITERATIONS: '200', PLANNING_SHEET_ID: 'PLAN' },
    feuilles: {
      'Contacts': [['Nom', 'Role', 'Email', 'ChefEquipe', 'Destinataire', 'ConducteurDefaut', 'ChefAtelier', 'absenceNotif'],
        ['Franck ESSAI', 'Conducteur de travaux', FRANCK, 'O', 'N', 'O', 'N', 'O'],
        ['Sébastien ESSAI', 'Conducteur de travaux', SEB, 'O', 'N', 'N', 'N', 'O'],
        ['Chef ESSAI', 'Chef d’atelier', CHEF, 'N', 'N', 'N', 'O', 'N']],
      'Contacts notes': [['Nom', 'Email']],
      'Chantiers': [['Nom', 'Référence', 'Statut', 'Conducteur', 'N°'], ['CHANTIER TEST 1', 'LIEU 1', 'En cours', 'Sébastien ESSAI', '0501'],
        ['CHANTIER TEST 2', 'LIEU 2', 'En cours', 'Franck ESSAI', '0502'], ['Résidence de l’Été', 'LIEU 3', 'En cours', '', '0503']],
    },
    classeurs: { PLAN: { 'APPLI': [['Semaine']], '2026-S48': [['S48'], [''], ['Véhicule', 'Nom']],
      'SÉRIES': [(o.titres || TITRES.concat(TITRES_17)).slice()], 'RÉGLAGES ATELIER': reglagesAtelier(o.planningEnv || 'PRODUCTION') } } });
  g.creerElement('dossier', 'Loué Menuiserie - Chantiers', null, { id: 'RACINE' });
  g.creerElement('dossier', 'Planning', null, { id: 'PLANNING' });
  g.ctx = chargerScript(g);
  g.now = JEUDI; g.ctx.maintenant_ = () => g.now;
  g.ctx.genererCle(); g.ctx.preparerOngletsLot2();
  const u = g.feuilles['Utilisateurs'];
  u.lignes.length = 1;
  [['franck', 'Franck ESSAI', 'Admin'], ['seb', 'Sébastien ESSAI', 'Conducteur'], ['kevin', 'Kévin ESSAI', 'Poseur'], ['thomas27', 'Thomas ESSAI', 'Poseur']]
    .forEach(x => u.lignes.push([x[0], x[1], x[2], true, false, '', '', false, false, '']));
  g.ctx.traiterComptes();
  // Kévin a le chantier 1 et « Résidence de l'Été » ; Thomas n'a aucun chantier
  const acces = g.feuilles['Accès chantiers'], col = acces.lignes[0].indexOf('kevin');
  assert.ok(col > 0, 'colonne de kevin dans « Accès chantiers »');
  acces.lignes.forEach(l => { if (l[0] === 'CHANTIER TEST 1' || l[0] === 'Résidence de l’Été') l[col] = true; });
  if (o.installe !== false) {
    assert.ok(/installation terminée/.test(g.ctx.installerLot16Production()));
    if (o.allume !== false) regler(g, true);
  }
  if (o.colonnes) g.classeurs.PLAN.feuilles['SÉRIES'].api.getMaxColumns = () => o.colonnes;
  g.mails.length = 0;
  return g;
}
const regler = (g, v) => { const l = g.feuilles['Réglages'].lignes.find(x => x[0] === R_LOT); assert.ok(l, 'ligne du réglage'); l[1] = v; };
let numero = 0;
const idFiche = () => 'fiche-' + String(++numero).padStart(4, '0') + '-abcd';
const poster = (g, corps) => JSON.parse(g.ctx.doPost({ postData: { contents: JSON.stringify(corps) } }).contenu);
const jeton = (g, id) => g.ctx.fabriquerJeton_(id, 1);
const appel = (g, qui, action, corps) => poster(g, Object.assign({ action: action }, corps || {}, qui ? { jeton: jeton(g, qui) } : {}));
const HUISSERIES = [{ id: 1, type: 'porte', porteType: 'huisserie', rows: [{ id: 1, repere: 'H1', qt: '2', section: '75', sensH: 'GP' }, { id: 2, repere: 'H2', qt: '3', section: '75', sensH: 'DP' }] }];
const fiche = extra => Object.assign({ type: 'fabrication', chantier: 'CHANTIER TEST 1', auteur: 'Quelqu’un', conducteur: 'Franck ESSAI', chefAtelier: 'Chef ESSAI',
  date: '19/11/2026', delai: 'Semaine S49', delaiPrecision: '', serie: '', blocs: HUISSERIES, commentaires: 'Attention au sens d’ouverture' }, extra || {});
const envoyer = (g, qui, donnees, id) => poster(g, Object.assign({ action: 'fiche', id: id || idFiche(), donnees: donnees || fiche() }, qui ? { jeton: jeton(g, qui), saisiPar: qui } : {}));
const journal = g => (g.feuilles['Séries (journal)'] ? g.feuilles['Séries (journal)'].lignes.slice(1) : []);
const feuilleSeries = g => g.classeurs.PLAN.feuilles['SÉRIES'];
const registre = g => feuilleSeries(g).lignes.slice(1);
const pdfs = g => g.mails.filter(m => m.opts && m.opts.attachments).map(m => String(m.opts.attachments[0].contenu));
const ecrituresPlanning = g => Object.keys(g.classeurs.PLAN.feuilles).reduce((n, k) => n + (g.classeurs.PLAN.feuilles[k].ecritures || 0), 0);
const lire = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

let reussis = 0;
function test(nom, fn) {
  try { fn(); reussis++; console.log('  ✓ ' + nom); }
  catch (e) { console.log('  ✗ ' + nom + '\n    ' + String(e.stack || e.message).split('\n').slice(0, 8).join('\n    ')); process.exitCode = 1; }
}

console.log('Lot 17 — fiche de fabrication : le temps prévu (colonne 19) et les quantités par épaisseur (colonne 20)');
test('la constante SER_P vaut { heuresFiche: 19, quantites: 20 } (à comparer à SR_P du planning à l’intégration) ; les colonnes 21 à 24 n’y sont pas', () => {
  const source = lire('apps-script/Series.gs');
  assert.ok(source.indexOf('const SER_P = { heuresFiche: 19, quantites: 20 };') > -1);
  egal((source.match(/SER_P\.\w+/g) || []).filter(x => x !== 'SER_P.heuresFiche' && x !== 'SER_P.quantites'), []);
});
test('réglage ÉTEINT : le temps prévu est ignoré — ni dans le PDF, ni dans le mail, ni dans le planning', () => {
  const g = environnement({ allume: false });
  const r = envoyer(g, 'seb', fiche({ serie: '0412', tempsPrevu: '12' }));
  egal(r.code, 'ENREGISTRE');
  assert.ok(pdfs(g).length && !/Temps prévu/.test(pdfs(g)[0]) && !/Temps prévu/.test(String(g.mails[0].opts.htmlBody || '')));
  egal([journal(g).length, registre(g).length], [0, 0]);
});
test('conducteur, numéro donné tout de suite : 7,5 (un nombre d’heures) en colonne 19 et « 5x75 » (un texte) en colonne 20, à la création de la ligne', () => {
  const g = environnement();
  const r = envoyer(g, 'seb', fiche({ tempsPrevu: '7,5' }));
  egal([r.code, /Série B0001/.test(r.message)], ['ENREGISTRE', true]);
  const l = registre(g)[0];
  egal([l.length, l[0], l[4], l[18], l[19]], [20, 'B0001', 'à planifier', 7.5, '5x75']);
  egal([journal(g)[0][23], journal(g)[0][24]], [7.5, '5x75']);
  assert.ok(/Temps prévu : <b[^>]*>7,5 h<\/b>/.test(pdfs(g)[0]), 'le PDF dit « Temps prévu : 7,5 h »');
  assert.ok(g.mails.some(m => /Temps prévu<\/td><td>7,5 h/.test(String(m.opts.htmlBody || ''))), 'le mail aussi');
  egal(g.feuilles['Séries (journal)'].lignes[0].slice(23, 25), ['Heures prévues (fiche de fab)', 'Quantités (fiche de fab)']);
});
test('temps prévu facultatif : sans lui, la colonne 19 reste vide (les quantités, elles, sont écrites) ; « 12 » s’écrit 12', () => {
  const g = environnement();
  envoyer(g, 'seb', fiche());
  envoyer(g, 'seb', fiche({ tempsPrevu: 12 }));
  egal(registre(g).map(l => [l.length, l[18], l[19]]), [[20, '', '5x75'], [20, 12, '5x75']]);
  assert.ok(!/Temps prévu/.test(pdfs(g)[0]) && /Temps prévu : <b[^>]*>12 h<\/b>/.test(pdfs(g)[1]));
});
test('un temps illisible, nul, négatif, démesuré ou piégé n’est jamais écrit ni imprimé', () => {
  ['abc', '0', '-3', '12 h', '99999', '<b>4</b>', '=1+1', { a: 1 }, ['4']].forEach(v => {
    const g = environnement();
    egal(envoyer(g, 'seb', fiche({ tempsPrevu: v, blocs: [] })).code, 'ENREGISTRE', j(v));
    egal([registre(g)[0].length, journal(g)[0][23]], [18, ''], j(v));
    assert.ok(!/Temps prévu/.test(pdfs(g)[0]), j(v));
  });
});
test('poseur, fiche « à valider » : les deux cases sont écrites à la création de la ligne ; ce que le bureau y corrige ensuite n’est JAMAIS remplacé (validation comprise)', () => {
  const g = environnement();
  const id = idFiche();
  egal(envoyer(g, 'kevin', fiche({ tempsPrevu: '6' }), id).code, 'ENREGISTRE');
  let l = registre(g)[0];
  egal([l.length, l[4], l[18], l[19]], [20, 'à valider', 6, '5x75']);
  assert.ok(/Temps prévu : <b[^>]*>6 h<\/b>/.test(pdfs(g)[0]), 'le PDF provisoire le dit');
  // le bureau corrige les heures et les quantités dans le planning : la validation n'y touche pas
  l[18] = 9; l[19] = '5x98';
  egal(appel(g, 'seb', 'serieValider', { ref: id }).data.numero, 'B0001');
  g.now += JOUR; g.ctx.traiterComptes();
  l = registre(g)[0];
  egal([registre(g).length, l.length, l[0], l[4], l[18], l[19]], [1, 20, 'B0001', 'à planifier', 9, '5x98']);
  assert.ok(/Temps prévu : <b[^>]*>6 h<\/b>/.test(pdfs(g)[pdfs(g).length - 1]), 'le PDF définitif garde le temps de la fiche');
});
test('une ligne créée avant que le planning ait ses colonnes : à la mise à jour suivante (la validation), les deux cases VIDES sont remplies, rien d’autre', () => {
  const g = environnement({ titres: TITRES });
  const id = idFiche();
  envoyer(g, 'kevin', fiche({ tempsPrevu: '6' }), id);
  egal(registre(g)[0].length, 18);
  TITRES_17.forEach((x, i) => { feuilleSeries(g).lignes[0][18 + i] = x; });   // le programme du planning pose ses six colonnes
  appel(g, 'seb', 'serieValider', { ref: id });
  g.now += JOUR; g.ctx.traiterComptes();
  const l = registre(g)[0];
  egal([l.length, l[0], l[4], l[18], l[19]], [20, 'B0001', 'à planifier', 6, '5x75']);
  // une case vidée par le bureau APRÈS coup n'est remplie qu'à une nouvelle mise à jour de la série ; une case remplie n'est jamais touchée
  l[18] = 4;
  g.now += JOUR; g.ctx.traiterComptes();
  egal([registre(g)[0][18], registre(g)[0][19], registre(g)[0].length], [4, '5x75', 20]);
});
test('quantités : « 8x75 + 4x98 » — pour chaque épaisseur de support, la somme des quantités des lignes d’huisserie (GP et DP ensemble), par épaisseur croissante', () => {
  const h = (rows, genre) => ({ id: 1, type: 'porte', porteType: genre || 'huisserie', rows: rows });
  const cas = [
    ['deux épaisseurs, sens mélangés, dans l’ordre croissant', { blocs: [h([{ repere: 'A', qt: 3, section: '98', sensH: 'GP' }, { repere: 'B', qt: '5', section: 75, sensH: 'DP' },
      { repere: 'C', qt: 3, section: '75', sensH: 'GP' }, { repere: 'D', qt: 1, section: '98', sensH: 'DP 2 vtx' }])] }, '8x75 + 4x98'],
    ['plusieurs blocs additionnés ; un bloc-porte complet compte pour son huisserie', { blocs: [h([{ repere: 'A', qt: 2, section: '100' }]),
      h([{ repere: 'P', qt: 1, section: '100' }, { repere: 'Q', qt: 2, section: '72' }], 'complet')] }, '2x72 + 3x100'],
    ['l’ancien champ « qte », « 75 mm », une épaisseur à virgule', { blocs: [h([{ repere: 'A', qte: 3, section: '75 mm' }, { repere: 'B', qt: 1, section: '72,5' }])] }, '1x72,5 + 3x75'],
    ['une ligne sans épaisseur lisible : « 4x? », en dernier', { blocs: [h([{ repere: 'A', qt: 3, section: '' }, { repere: 'B', qt: 2, section: '75' }, { repere: 'C', qt: 1, section: 'env. 100' }])] }, '2x75 + 4x?'],
    ['une ligne sans quantité lisible : « ?x75 » (jamais une somme fausse)', { blocs: [h([{ repere: 'A', qt: 3, section: '75' }, { repere: 'B', qt: '', section: '75' }, { repere: 'C', qt: '2', section: '98' }])] }, '?x75 + 2x98'],
    ['une ligne laissée vide (avec ce que la page pose d’office) ne compte pas', { blocs: [h([{ id: 1, repere: 'A', qt: 2, section: '75' }, { id: 2, repere: '', qt: '', hautVantail: '2040', talon: '3', largVantail: '' }])] }, '2x75'],
    ['un bloc de photos, un vantail seul, un bloc « divers » : pas comptés', { blocs: [h([{ repere: 'A', qt: 2, section: '75' }]), { id: 2, type: 'photo', rows: [], nbPhotos: 1 },
      h([{ repere: 'V', qt: 6 }], 'vantail'), { id: 4, type: 'divers', rows: [{ repere: 'D', qte: 9 }] }] }, '2x75'],
    ['le type de série choisi ne change rien (plus de forfait par série)', { typeSerie: 'Mobilier', blocs: [h([{ repere: 'A', qt: 2, section: '75' }])] }, '2x75'],
    ['que des vantaux et du divers : rien (un châssis n’est pas reconnaissable dans une fiche : aucun « ch » n’est inventé)', { typeSerie: 'Divers atelier',
      blocs: [h([{ repere: 'V', qt: 6 }], 'vantail'), { id: 2, type: 'divers', rows: [{ repere: 'Châssis 1', qte: 2 }] }] }, ''],
    ['aucun bloc : rien', { blocs: [] }, ''],
    ['des valeurs piégées ne sont jamais recopiées', { blocs: [h([{ repere: '=1+1', qt: '=2', section: '<b>75</b>' }])] }, '?x?'],
  ];
  cas.forEach(c => {
    const g = environnement();
    egal(envoyer(g, 'seb', fiche(c[1])).code, 'ENREGISTRE', c[0]);
    const l = registre(g)[0];
    egal([l.length, l[19] === undefined ? '' : l[19], journal(g)[0][24]], [c[2] === '' ? 18 : 20, c[2], c[2]], c[0]);
  });
});
test('un planning d’avant le lot 17 (18 colonnes, ou 26 sans les titres, ou d’autres titres) : la série est écrite comme au lot 16, sans échec', () => {
  [{ titres: TITRES, colonnes: 18 }, { titres: TITRES }, { titres: TITRES.concat(['Notes du bureau', 'Autre chose']) },
    { titres: TITRES.concat(['Heures prévues (fiche de fab)', 'Autre chose']) }].forEach((o, i) => {
    const g = environnement(o);
    egal(envoyer(g, 'seb', fiche({ tempsPrevu: '8' })).code, 'ENREGISTRE', 'cas ' + i);
    const l = registre(g)[0];
    egal([registre(g).length, l.length, l[0], l[4], journal(g)[0][13]], [1, 18, 'B0001', 'à planifier', 'écrit'], 'cas ' + i);
    egal([journal(g)[0][23], journal(g)[0][24]], [8, '5x75'], 'le journal de l’appli, lui, garde les deux valeurs (cas ' + i + ')');
  });
});
test('des titres écrits autrement (majuscules, accents, espaces) sont reconnus ; « Nouvelle série » du bureau : 18 cases, rien à écrire', () => {
  const g = environnement({ titres: TITRES.concat(['  HEURES PREVUES  (fiche)', 'quantités']) });
  envoyer(g, 'seb', fiche({ tempsPrevu: '8' }));
  egal(appel(g, 'franck', 'serieNouvelle', { id: 'serie-0009-abcd', chantier: 'CHANTIER TEST 1', type: 'Mobilier', semaine: '2026-S50' }).ok, true);
  egal(registre(g).map(l => [l[0], l.length, l[18] === undefined ? '' : l[18]]), [['B0001', 20, 8], ['B0002', 18, '']]);
});
test('un journal créé avant le lot 17 (23 titres) reçoit ses deux titres à la première inscription, sans rien perdre', () => {
  const g = environnement();
  const jn = g.feuilles['Séries (journal)'];
  jn.lignes[0].length = 23;
  envoyer(g, 'seb', fiche({ tempsPrevu: '4' }));
  egal([jn.lignes[0].length, jn.lignes[0][22], jn.lignes[0][23], jn.lignes[0][24], jn.lignes[1][23]], [26, 'Essais d’envoi', 'Heures prévues (fiche de fab)', 'Quantités (fiche de fab)', 4]);
});

console.log('Lot 17 — la vue « Atelier » d’un chantier (lecture seule)');
// Une ligne du registre, avec TOUT ce que la vue ne doit jamais rendre
const ligne = o => { const l = new Array(24).fill('');
  l[0] = o.numero; l[1] = o.chantier === undefined ? 'CHANTIER TEST 1' : o.chantier; l[2] = o.type || 'Huisseries'; l[3] = '2026-S46'; l[4] = o.etat;
  l[5] = 'lun. 23/11 (1 j)'; l[6] = 'OPERATEUR SECRET'; l[7] = '12 h 30'; l[8] = 4321.5; l[9] = 'CDE PORTES SECRETE'; l[10] = 'CDE VITRAGE SECRETE'; l[11] = 'https://lien.secret/pdf';
  l[12] = 'DEMANDEUR SECRET'; l[13] = 'VALIDEUR SECRET'; l[14] = o.faiteLe === undefined ? '' : o.faiteLe; l[15] = 'REMARQUE SECRETE'; l[16] = 'ref-' + o.numero; l[17] = o.semaines || '';
  l[18] = 77.25; l[19] = '66x75'; l[20] = 'calcul secret'; l[21] = 55.5; l[22] = 8.25; l[23] = 3;
  return l; };
const remplir = (g, lignes) => { lignes.forEach(l => feuilleSeries(g).lignes.push(l)); };
const vue = (g, qui, chantier) => appel(g, qui, 'atelier', { chantier: chantier === undefined ? 'CHANTIER TEST 1' : chantier });
test('pas installé ou réglage éteint : action refusée (INDISPONIBLE) ; sans compte : connexion demandée', () => {
  egal(vue(environnement({ installe: false }), 'seb').code, 'INDISPONIBLE');
  const g = environnement({ allume: false });
  remplir(g, [ligne({ numero: 'B0001', etat: 'en cours' })]);
  const r = vue(g, 'seb');
  egal([r.ok, r.code, r.data], [false, 'INDISPONIBLE', undefined]);
  egal(vue(environnement(), null).code, 'CONNEXION_REQUISE');
});
test('même accès que le carnet : un poseur ne voit que ses chantiers ; chantier inconnu ou vide : refusé', () => {
  const g = environnement();
  remplir(g, [ligne({ numero: 'B0001', etat: 'en cours' }), ligne({ numero: 'B0002', etat: 'en cours', chantier: 'CHANTIER TEST 2' })]);
  egal(vue(g, 'kevin').data.series.map(s => s.numero), ['B0001']);
  egal([vue(g, 'kevin', 'CHANTIER TEST 2').code, vue(g, 'thomas27').code, vue(g, 'seb', 'CHANTIER INCONNU').code, vue(g, 'seb', '').code, vue(g, 'seb', 12).code],
    ['INTERDIT', 'INTERDIT', 'INTERDIT', 'INTERDIT', 'INTERDIT']);
  egal(vue(g, 'kevin', 'CHANTIER TEST 2').data, undefined);
  egal([vue(g, 'seb', 'CHANTIER TEST 2').data.series.map(s => s.numero), vue(g, 'franck', 'chantier test 2').data.chantier], [['B0002'], 'CHANTIER TEST 2']);
  // le même refus que le carnet, mot pour mot
  egal(vue(g, 'thomas27').message, appel(g, 'thomas27', 'carnet', { chantier: 'CHANTIER TEST 1' }).message);
});
test('les états dits simplement, dans l’ordre utile ; ni « à valider », ni annulée, ni état inconnu, ni ligne sans numéro', () => {
  const g = environnement();
  remplir(g, [ligne({ numero: 'B0001', etat: 'à planifier' }), ligne({ numero: 'B0002', etat: 'Planifiée', semaines: '|2026-S49|2026-S50|' }),
    ligne({ numero: 'B0003', etat: 'en cours', semaines: '|2026-S46|2026-S47|2026-S48|' }), ligne({ numero: 'B0101', etat: 'faite', type: 'Mobilier', faiteLe: new Date(2026, 10, 12) }),
    ligne({ numero: '', etat: 'à valider' }), ligne({ numero: 'B0004', etat: 'annulée' }), ligne({ numero: 'B0005', etat: 'en attente' }), ligne({ numero: '', etat: 'en cours' }),
    ligne({ numero: 'B0006', etat: ' PLANIFIEE ', semaines: '|2026-S48|' }), ligne({ numero: 'B0007', etat: 'à valider' })]);
  const d = vue(g, 'kevin').data;
  egal(d.series, [
    { numero: 'B0101', type: 'Mobilier', etat: 'prête à charger', semaines: [], faiteLe: '12/11/2026' },
    { numero: 'B0003', type: 'Huisseries', etat: 'en cours', semaines: ['2026-S47', '2026-S48'], faiteLe: '' },
    { numero: 'B0006', type: 'Huisseries', etat: 'planifiée', semaines: ['2026-S48'], faiteLe: '' },
    { numero: 'B0002', type: 'Huisseries', etat: 'planifiée', semaines: ['2026-S49', '2026-S50'], faiteLe: '' },
    { numero: 'B0001', type: 'Huisseries', etat: 'à faire', semaines: [], faiteLe: '' }]);
  egal([d.chantier, d.semaine, d.heure, Object.keys(d).sort()], ['CHANTIER TEST 1', '2026-S47', JEUDI, ['chantier', 'heure', 'semaine', 'series']]);
});
test('JAMAIS l’opérateur, le temps, un montant, le demandeur, le valideur, une remarque, une commande, un lien ni la prévision de charge', () => {
  const g = environnement();
  remplir(g, [ligne({ numero: 'B0001', etat: 'à planifier' }), ligne({ numero: 'B0002', etat: 'planifiée', semaines: '|2026-S49|' }),
    ligne({ numero: 'B0003', etat: 'en cours' }), ligne({ numero: 'B0004', etat: 'faite', faiteLe: '10/11/2026' })]);
  const r = vue(g, 'kevin'), texte = j(r);
  egal(r.data.series.length, 4);
  ['SECRET', '12 h 30', '4321', 'lien.secret', '77.25', '66x75', 'calcul secret', '55.5', '8.25', 'ref-B', 'lun. 23/11', '2026-S46'].forEach(x => assert.ok(texte.indexOf(x) < 0, 'la réponse contient « ' + x + ' »'));
  r.data.series.forEach(s => egal(Object.keys(s).sort(), ['etat', 'faiteLe', 'numero', 'semaines', 'type']));
});
test('le chantier est reconnu malgré les majuscules, les accents, les espaces, et « N° NOM » ou « NOM N° » ; jamais le chantier d’un autre', () => {
  const g = environnement();
  remplir(g, [ligne({ numero: 'B0001', etat: 'en cours', chantier: '  chantier   tést 1 ' }), ligne({ numero: 'B0002', etat: 'en cours', chantier: '0501 CHANTIER TEST 1' }),
    ligne({ numero: 'B0003', etat: 'en cours', chantier: 'Chantier Test 1 - 0501' }), ligne({ numero: 'B0004', etat: 'en cours', chantier: '0501' }),
    ligne({ numero: 'B0005', etat: 'en cours', chantier: 'CHANTIER TEST 10' }), ligne({ numero: 'B0006', etat: 'en cours', chantier: '0502 CHANTIER TEST 1' }),
    ligne({ numero: 'B0007', etat: 'en cours', chantier: 'CHANTIER TEST' }), ligne({ numero: 'B0008', etat: 'en cours', chantier: '' }),
    ligne({ numero: 'B0009', etat: 'en cours', chantier: 'RESIDENCE DE L\'ETE' }), ligne({ numero: 'B0010', etat: 'en cours', chantier: '0503 – Résidence de l’été' })]);
  egal(vue(g, 'kevin').data.series.map(s => s.numero), ['B0001', 'B0002', 'B0003', 'B0004']);
  egal(vue(g, 'kevin', 'Résidence de l’Été').data.series.map(s => s.numero), ['B0009', 'B0010']);
  // deux chantiers portent le même numéro : le numéro seul ne désigne plus personne (« N° NOM » reste reconnu)
  g.feuilles['Chantiers'].lignes[2][4] = '0501';
  egal(vue(g, 'kevin').data.series.map(s => s.numero), ['B0001', 'B0002', 'B0003']);
});
test('« prête à charger » : visible 30 jours après « Faite le » (une vraie date, « JJ/MM/AAAA » ou « AAAA-MM-JJ »), puis plus rien', () => {
  const g = environnement();
  remplir(g, [ligne({ numero: 'B0001', etat: 'faite', faiteLe: new Date(2026, 9, 20) }),      // 20/10 : il y a 30 jours → encore visible
    ligne({ numero: 'B0002', etat: 'faite', faiteLe: new Date(2026, 9, 19) }),                 // 19/10 : il y a 31 jours → plus visible
    ligne({ numero: 'B0003', etat: 'faite', faiteLe: '18/11/2026' }), ligne({ numero: 'B0004', etat: 'faite', faiteLe: '2026-10-01' }),
    ligne({ numero: 'B0005', etat: 'faite', faiteLe: '' }),                                    // « faite » tapée à l'instant : la date arrive au prochain calcul
    ligne({ numero: 'B0006', etat: 'faite', faiteLe: 'hier' })]);
  egal(vue(g, 'kevin').data.series.map(s => [s.numero, s.etat, s.faiteLe]), [['B0001', 'prête à charger', '20/10/2026'], ['B0003', 'prête à charger', '18/11/2026'],
    ['B0005', 'prête à charger', ''], ['B0006', 'prête à charger', '']]);
  g.now += JOUR;
  egal(vue(g, 'kevin').data.series.map(s => s.numero), ['B0003', 'B0005', 'B0006']);
});
test('semaines prévues : seulement celles à venir (la semaine en cours comprise), 4 au plus ; une planification passée : « planifiée » sans semaine', () => {
  const g = environnement();
  remplir(g, [ligne({ numero: 'B0001', etat: 'planifiée', semaines: '|2026-S52|2026-S47|2026-S51|2026-S49|2026-S50|2026-S48|2026-S46|' }),
    ligne({ numero: 'B0002', etat: 'planifiée', semaines: '|2026-S45|2026-S46|' }), ligne({ numero: 'B0003', etat: 'planifiée', semaines: 'n’importe quoi | 2027-S01 |' }),
    ligne({ numero: 'B0004', etat: 'à planifier', semaines: '|2026-S49|' })]);
  egal(vue(g, 'kevin').data.series.map(s => [s.numero, s.semaines]), [['B0001', ['2026-S47', '2026-S48', '2026-S49', '2026-S50']], ['B0003', ['2027-S01']], ['B0002', []], ['B0004', []]]);
});
test('LECTURE SEULE : rien n’est écrit dans le planning ni dans l’appli ; un planning qui ne répond pas ou d’un autre environnement : refus clair', () => {
  const g = environnement();
  remplir(g, [ligne({ numero: 'B0001', etat: 'en cours' })]);
  const avant = [ecrituresPlanning(g), j(registre(g)), j(journal(g)), g.mails.length];
  for (let i = 0; i < 3; i++) egal(vue(g, 'kevin').ok, true);
  egal([ecrituresPlanning(g), j(registre(g)), j(journal(g)), g.mails.length], avant);
  g.classeurs.PLAN.enPanne = true;
  let r = vue(g, 'kevin');
  egal([r.ok, r.code, r.data, /planning de l’atelier ne répond pas/.test(r.message)], [false, 'PLANNING', undefined, true]);
  g.classeurs.PLAN.enPanne = false;
  egal(vue(environnement({ planningEnv: 'TEST' }), 'kevin').code, 'PLANNING');
  // un onglet SÉRIES vide : une liste vide ; un onglet dont les colonnes ne sont pas celles attendues : refus clair, rien de lu de travers
  egal(vue(environnement(), 'kevin').data.series, []);
  const e = environnement({ titres: TITRES.slice(0, 5), colonnes: 5 });
  remplir(e, [['B0001', 'CHANTIER TEST 1', 'Huisseries', '2026-S46', 'à planifier']]);
  egal(vue(e, 'kevin').code, 'PLANNING');
});
test('le code : Atelier.gs n’écrit rien et n’ouvre le planning que par serRegistreOuvrir_ ; l’action est dans la liste du serveur', () => {
  const source = lire('apps-script/Atelier.gs');
  assert.ok(!/setValue|setValues|appendRow|deleteRow|clearContent|insertRow|openById|createFile|setTrashed|sendEmail|distribuer_|alerte_/.test(source), 'aucune écriture, aucun mail');
  egal((source.match(/serRegistreOuvrir_\(\)/g) || []).length, 1);
  assert.ok(/'seriePdf', 'atelier'\]/.test(lire('apps-script/Api.gs')) && /corps\.action === 'atelier'\)\s+return serAtelier_\(qui\.compte, corps\)/.test(lire('apps-script/Api.gs')));
  assert.ok(/'atelier\.html'/.test(lire('sw.js')), 'atelier.html est gardée par le service worker');
  assert.ok(/commun\/atelier\.js\?v=/.test(lire('sw.js')), 'commun/atelier.js aussi');
  // la liste gardée dans le téléphone n'est pas dans la base des notes (dont le ménage efface toute sorte inconnue)
  assert.ok(/localStorage/.test(lire('commun/atelier.js')) && !/indexedDB|loue_notes_/.test(lire('commun/atelier.js').replace(/\/\/.*$/gm, '')));
});
test('aucune fuite entre chantiers : une clé n’est gardée que si elle ne peut désigner qu’un seul chantier (relecture du 09/12)', () => {
  const g = environnement();
  const ch = g.feuilles['Chantiers'].lignes;
  [['DUPONT', '2'], ['DUPONT 2', '9'], ['LOGEMENTS', '36'], ['36 LOGEMENTS', '77'], ['CLOS ST-JEAN', '12'], ['Clos St Jean', '13']].forEach(x => ch.push([x[0], 'LIEU', 'En cours', 'Sébastien ESSAI', x[1]]));
  const cles = n => Object.keys(g.ctx.serClesChantier_(n)).sort();
  egal(cles('DUPONT'), ['2', '2 dupont', 'dupont'], '« dupont 2 » est le nom d’un AUTRE chantier : pas une clé de DUPONT');
  egal(cles('DUPONT 2'), ['9', '9 dupont 2', 'dupont 2', 'dupont 2 9']);
  egal(cles('LOGEMENTS'), ['36', 'logements', 'logements 36'], '« 36 logements » est un autre chantier');
  egal(cles('36 LOGEMENTS'), ['36 logements', '36 logements 77', '77', '77 36 logements']);
  egal([cles('CLOS ST-JEAN'), cles('Clos St Jean')], [[], []], 'deux chantiers écrits presque pareil : rien n’est montré, à aucun des deux');
  egal(cles('Chantier inconnu'), []);
  // de bout en bout : la série écrite « DUPONT 2 » n'apparaît pas dans la vue de DUPONT
  const lignes = [['B0001', 'DUPONT', 'Huisseries', '2026-S46', 'à planifier'], ['B0002', 'DUPONT 2', 'Huisseries', '2026-S46', 'à planifier'], ['B0003', '2 dupont', 'Huisseries', '2026-S46', 'à planifier']]
    .map(l => { const r = new Array(18).fill(''); l.forEach((v, i) => { r[i] = v; }); return r; });
  egal(g.ctx.serAtelierSeries_(lignes, g.ctx.serClesChantier_('DUPONT'), '2026-11-19').map(s => s.numero), ['B0001', 'B0003']);
  egal(g.ctx.serAtelierSeries_(lignes, g.ctx.serClesChantier_('DUPONT 2'), '2026-11-19').map(s => s.numero), ['B0002']);
});

console.log('\nRéponses de Franck du 09/12 — le Pd de l’huisserie, les vitrages, les heures corrigées à la validation');
test('le Pd d’une huisserie : la case « Section » d’abord ; sinon d’après le support et son épaisseur ; rien de lisible : rien', () => {
  const g = environnement(), pd = r => g.ctx.fabricationPd(r);
  egal([{ support: 'Cloison', epSupport: '72' }, { support: 'cloison', epSupport: 100 }, { support: 'CLOISON', epSupport: '84 mm' }, { support: 'Cloison', epSupport: '50' },
    { support: 'Feuillure', epSupport: '' }, { support: 'Tunnel', epSupport: '160' }, { support: 'SAD', epSupport: '200' }, { support: 'SAD 180' },
    { support: 'Doublage', epSupport: '100' }, { support: 'doublage 120' }, { support: 'Cloison', epSupport: '72', section: '95' }, { section: '68,5' }].map(pd),
  [90, 115, 100, 68, 68, 68, 68, 90, 108, 128, 95, 68.5]);
  egal([{ support: 'Cloison', epSupport: '98' }, { support: 'SAD', epSupport: '160' }, { support: 'Doublage' }, { support: '', epSupport: '75' }, { support: 'Mur', epSupport: '200' },
    { support: 'Cloison', epSupport: '72', section: 'large' }, null, {}].map(pd), [null, null, null, null, null, null, null, null]);
  // une Section à deux nombres : le plus grand est le Pd (68 ou plus), l'autre l'épaisseur ; trop proches, ou du même côté de 68 : rien
  egal(['90x57', '57x90', '68 x 57', '115/57 mm', '90,5×58', '90x70', '68x65', '57x58', '45x90x12'].map(s => pd({ support: 'Cloison', epSupport: '72', section: s })),
    [90, 90, 68, 115, 90.5, null, null, null, null]);
  // jamais de chiffre inventé : deux nombres dans la case du support, un doublage hors bornes, une Section « 0 »
  egal([{ support: 'Doublage 100+13' }, { support: 'Doublage R+1 12' }, { support: 'SAD 180/200' }, { support: 'Doublage', epSupport: '999' },
    { support: 'Cloison', epSupport: '72', section: '0' }].map(pd), [null, null, null, null, null]);
});
test('quantités par Pd : « Ép. sup. » est l’épaisseur du SUPPORT, jamais comptée telle quelle — « 3x68 + 5x90 + 2x? »', () => {
  const g = environnement(), h = (rows, genre) => ({ id: 1, type: 'porte', porteType: genre || 'huisserie', rows: rows });
  egal(g.ctx.serQuantitesFiche_({ blocs: [h([{ repere: 'A', qt: 3, support: 'Cloison', epSupport: '72' }, { repere: 'B', qt: 2, support: 'SAD', epSupport: '180' },
    { repere: 'C', qt: 1, support: 'Feuillure' }, { repere: 'D', qt: 2, support: 'Cloison', epSupport: '98' }]),
    h([{ repere: 'E', qt: 2, support: 'Tunnel', epSupport: 200 }], 'complet')] }), '3x68 + 5x90 + 2x?');
});
test('vitrages : « 6v » = quantité × vitrages des châssis et des portes vitrées, ajouté aux huisseries ; une ligne sans son nombre de vitrages : « ?v »', () => {
  const g = environnement(), q = blocs => g.ctx.serQuantitesFiche_({ blocs: blocs });
  const b = (genre, rows) => ({ id: 1, type: 'porte', porteType: genre, rows: rows });
  egal(q([b('chassis', [{ repere: 'CH1', qt: 1, vitrages: '3' }, { repere: 'CH2', qt: 2, vitrages: 1 }])]), '5v', 'châssis à 2 montants : 3 vitrages ; 2 châssis à 1 vitrage');
  egal(q([b('complet', [{ repere: 'P1', qt: 2, nature: 'Vitrée', vitrages: '2', support: 'Cloison', epSupport: '72' }, { repere: 'P2', qt: 3, nature: 'Feu', support: 'Cloison', epSupport: '72' }])]),
    '5x90 + 4v', 'la porte vitrée compte pour son huisserie ET ses vitrages ; la porte pleine seulement pour son huisserie');
  egal(q([b('vantail', [{ repere: 'V1', qt: 2, vitrages: 2 }, { repere: 'V2', qt: 4, nature: 'Alvéolaire', vitrages: '0' }, { repere: 'V3', qt: 1, nature: 'Âme pleine' }])]), '4v');
  egal(q([b('chassis', [{ repere: 'CH1', qt: 1, vitrages: '3' }, { repere: 'CH2', qt: 2, vitrages: '' }])]), '?v', 'jamais une somme partielle');
  egal(q([b('vantail', [{ repere: 'V1', qt: 2, nature: 'vitrée' }])]), '?v', 'porte vitrée sans son nombre de vitrages');
  egal(q([b('chassis', [{ repere: 'CH1', qt: '', vitrages: '3' }])]), '?v', 'quantité illisible');
  egal(q([b('chassis', [{ id: 4, repere: '', qt: '', vitrages: '' }])]), '', 'une ligne laissée vide ne compte pas');
  egal([g.ctx.serQuantitesTexte_('8x90 + 6v'), g.ctx.serQuantitesTexte_('?v'), g.ctx.serQuantitesSaisie_('8 X 90 + 6 Vitrages'), g.ctx.serQuantitesSaisie_('=1+1')], ['8x90 + 6v', '?v', '8 x 90 + 6 v', '']);
});
test('le PDF : colonne « Section (Pd) » (le Pd calculé est marqué « calc. »), colonne « Vitrages », bloc « Châssis »', () => {
  const g = environnement(), esc = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const html = g.ctx.modele_fabrication({ chantier: 'CHANTIER TEST 1', blocs: [
    { id: 1, type: 'porte', porteType: 'huisserie', rows: [{ repere: 'H1', qt: 2, support: 'Cloison', epSupport: '72' }, { repere: 'H2', qt: 1, support: 'Cloison', epSupport: '72', section: '95' }] },
    { id: 2, type: 'porte', porteType: 'chassis', rows: [{ repere: 'CH1', qt: 1, haut: 1200, larg: 2400, vitrages: 3, observations: '<b>2 montants</b>' }] }] }, esc);
  assert.ok(/Section \(Pd\)/.test(html) && />90 <span[^>]*>calc\.<\/span>/.test(html) && />95<\/td>/.test(html), 'Pd calculé marqué, Pd écrit tel quel');
  assert.ok(/Châssis — Bloc 2/.test(html) && />Vitrages<\/th>/.test(html) && /&lt;b>2 montants/.test(html) && !/<b>2 montants/.test(html), 'bloc Châssis, texte échappé');
});
test('validation : les heures et les quantités corrigées par le conducteur remplacent celles de la fiche, dans le journal et dans le registre', () => {
  const g = environnement(), id = idFiche();
  envoyer(g, 'kevin', fiche({ tempsPrevu: '6' }), id);
  let l = registre(g)[0];
  egal([l[4], l[18], l[19], journal(g)[0][25]], ['à valider', 6, '5x75', '6|5x75']);
  const vue = appel(g, 'seb', 'series').data.aValider[0];
  egal([vue.heures, vue.quantites], [6, '5x75'], 'la page reçoit les valeurs à corriger');
  egal(appel(g, 'seb', 'serieValider', { ref: id, heures: '9,5', quantites: '5 X 90 + 2 vitrages' }).data.numero, 'B0001');
  g.now += JOUR; g.ctx.traiterComptes();
  l = registre(g)[0];
  egal([l[0], l[4], l[18], l[19]], ['B0001', 'à planifier', 9.5, '5 x 90 + 2 v']);
  assert.ok(/Temps prévu : <b[^>]*>9,5 h<\/b>/.test(pdfs(g)[pdfs(g).length - 1]), 'le PDF définitif imprime les heures corrigées');
  assert.ok(g.mails.some(m => /Temps prévu<\/td><td>9,5 h/.test(String(m.opts.htmlBody || ''))), 'le mail aussi');
  egal([journal(g)[0][23], journal(g)[0][24], journal(g)[0][25]], [9.5, '5 x 90 + 2 v', '9.5|5 x 90 + 2 v']);
});
test('validation : une case du registre tapée à la main n’est jamais remplacée ; un champ vidé efface ; un champ illisible ou absent garde la fiche', () => {
  // tapée à la main dans le registre : gardée, même si le conducteur corrige à la validation
  let g = environnement(), id = idFiche();
  envoyer(g, 'kevin', fiche({ tempsPrevu: '6' }), id);
  registre(g)[0][18] = 11;
  appel(g, 'seb', 'serieValider', { ref: id, heures: '9', quantites: '4x90' });
  g.now += JOUR; g.ctx.traiterComptes();
  egal([registre(g)[0][18], registre(g)[0][19], journal(g)[0][23]], [11, '4x90', 9], 'les heures tapées à la main restent ; les quantités, elles, suivent');
  // un champ vidé par le conducteur : la case est vidée
  g = environnement(); id = idFiche();
  envoyer(g, 'kevin', fiche({ tempsPrevu: '6' }), id);
  appel(g, 'seb', 'serieValider', { ref: id, heures: '', quantites: '  ' });
  g.now += JOUR; g.ctx.traiterComptes();
  egal([registre(g)[0][18], registre(g)[0][19], journal(g)[0][23], journal(g)[0][24]], ['', '', '', '']);
  // illisible, ou page d'avant (champs absents) : la fiche est gardée
  [{ heures: 'beaucoup', quantites: '=1+1' }, {}].forEach(corps => {
    g = environnement(); id = idFiche();
    envoyer(g, 'kevin', fiche({ tempsPrevu: '6' }), id);
    appel(g, 'seb', 'serieValider', Object.assign({ ref: id }, corps));
    g.now += JOUR; g.ctx.traiterComptes();
    egal([registre(g)[0][18], registre(g)[0][19]], [6, '5x75'], j(corps));
  });
});

test('validation d’une série arrivée avant que l’appli note ce qu’elle écrit au registre : les corrections du conducteur passent quand même ; une case tapée à la main reste', () => {
  let g = environnement(), id = idFiche();
  envoyer(g, 'kevin', fiche({ tempsPrevu: '6' }), id);
  journal(g)[0][25] = '';                                   // comme une série « à valider » d'avant cette livraison
  egal(registre(g)[0][18], 6);
  appel(g, 'seb', 'serieValider', { ref: id, heures: '9' });
  g.now += JOUR; g.ctx.traiterComptes();
  egal([registre(g)[0][18], journal(g)[0][23]], [9, 9]);
  g = environnement(); id = idFiche();
  envoyer(g, 'kevin', fiche({ tempsPrevu: '6' }), id);
  journal(g)[0][25] = ''; registre(g)[0][18] = 11;
  appel(g, 'seb', 'serieValider', { ref: id, heures: '9' });
  g.now += JOUR; g.ctx.traiterComptes();
  egal(registre(g)[0][18], 11, 'tapée à la main : jamais remplacée');
});

test('porte à oculus : le nombre d’oculus dans la case → « 2o » ; case vide → « ?o », rien n’est compté d’office ; « 2 oculus » tapé à la validation se lit', () => {
  const g = environnement(), q = rows => g.ctx.serQuantitesFiche_({ blocs: [{ type: 'porte', porteType: 'vantail', rows: rows }] });
  egal([q([{ qt: '2', nature: 'Âme pleine à oculus', vitrages: '1' }]), q([{ qt: '2', nature: 'À oculus' }]), q([{ qt: '2', nature: 'À oculus', vitrages: '0' }]),
    q([{ qt: '3', nature: 'Vitrée', vitrages: '2' }, { qt: '1', nature: 'à OCULUS', vitrages: '2' }]), q([{ qt: '2', nature: 'Âme pleine' }])], ['2o', '?o', '?o', '6v + 2o', '']);
  egal([g.ctx.serQuantitesSaisie_('8 X 90 + 2 oculus'), g.ctx.serQuantitesTexte_('8x90 + ?o')], ['8 x 90 + 2 o', '8x90 + ?o']);
});

console.log('\n' + reussis + ' test(s) réussi(s)' + (process.exitCode ? ' — DES TESTS ONT ÉCHOUÉ' : ''));

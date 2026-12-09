// Tests du lot 15 (réception support : relevé des huisseries banche) : node tests/lot15-releve.test.js
// Règles de l'avis (modeles/huisseries.js), PDF, Sheet, rangement, mail, bornes, photos nombreuses, repli « sans photos ».
// Tout tourne sur un faux Google (tests/gas-harness.js) : jamais la copie TEST, jamais la production, aucun vrai mail.
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { creerGoogle, chargerScript } = require('./gas-harness');

const FRANCK = 'franck@loue.test', SEB = 'seb@loue.test';
const SIG_PNG = 'data:image/png;base64,' + Buffer.from('signature').toString('base64');
// « JPEG » = en-tête réaliste (APP0, tables, SOF0 avec la taille) suivi d'un texte qui rend chaque photo unique
function jpeg(w, h, marque, poids) {
  const app0 = Buffer.from([0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00]);
  const dqt = Buffer.concat([Buffer.from([0xFF, 0xDB, 0x00, 0x43, 0x00]), Buffer.alloc(64, 1)]);
  const sof = Buffer.from([0xFF, 0xC0, 0x00, 0x11, 0x08, h >> 8, h & 255, w >> 8, w & 255, 0x03, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1]);
  const corps = Buffer.concat([Buffer.from([0xFF, 0xD8]), app0, dqt, sof, Buffer.from([0xFF, 0xDA, 0x00, 0x02]), Buffer.from('photo-' + (marque || ''))]);
  return (poids ? Buffer.concat([corps, Buffer.alloc(Math.max(0, poids - corps.length), 7)]) : corps).toString('base64');
}

function environnement(options = {}) {
  const google = creerGoogle(Object.assign({
    proprietes: { DRIVE_ROOT_ID: 'RACINE', DRIVE_PLANNING_ID: 'PLANNING' },
    feuilles: {
      'Contacts': [['Nom', 'Role', 'Email', 'ChefEquipe', 'Destinataire', 'ConducteurDefaut', 'ChefAtelier', 'absenceNotif'],
        ['Franck PAVAGEAU', 'Conducteur de travaux', FRANCK, 'O', 'N', 'O', 'N', 'O'],
        ['Sébastien', 'Conducteur de travaux', SEB, 'O', 'N', 'N', 'N', 'N']],
      'Contacts notes': [['Nom', 'Email']],
      'Chantiers': [['Nom', 'Référence', 'Statut', 'Conducteur'], ['CHANTIER TEST 1', 'LIEU', 'En cours', 'Sébastien']],
    },
  }, options));
  google.racine = google.creerElement('dossier', 'Loué Menuiserie - Chantiers', null, { id: 'RACINE' });
  google.creerElement('dossier', 'Planning', null, { id: 'PLANNING' });
  google.ctx = chargerScript(google);
  return google;
}
const poster = (g, corps) => JSON.parse(g.ctx.doPost({ postData: { contents: JSON.stringify(corps) } }).contenu);
const mailsPdf = g => g.mails.filter(m => m.opts && m.opts.attachments);
const pdfDe = g => (mailsPdf(g)[0] || { opts: { attachments: [{ contenu: '' }] } }).opts.attachments[0].contenu;
const dossierOpr = g => g.racine.enfants.find(e => e.nom === 'CHANTIER TEST 1').enfants.find(e => e.nom === '05 - CHANTIER').enfants.find(e => e.nom === 'OPR - RESERVES - QUITUS');
const dossierTemp = (g, id) => { const t = g.racine.enfants.find(e => e.nom === '_PHOTOS EN COURS'); return t ? t.enfants.find(e => e.nom === id) : null; };

// Un relevé comme celui d'un palier : un type de porte (théorique 933, admis 933 à 937), trois huisseries
const PORTE = { id: 'p1', nom: 'palière BP 1.2', theo: '933', min: '933', max: '937', hTheo: '', hMin: '', hMax: '' };
const H = (repere, haut, milieu, pied, extra) => Object.assign({ repere: repere, porte: 'p1', haut: haut, milieu: milieu, pied: pied, hauteur: '',
  aplomb: '', aplombMm: '', aplombNote: '', force: '', note: '', photos: [] }, extra || {});
const releve = extra => Object.assign({ type: 'reception-support', lot: 'huisseries', lotLabel: 'Huisseries banche', chantier: 'CHANTIER TEST 1',
  precision: 'Bât. B – R+1', signataire: 'Franck PAVAGEAU', date: '04/12/2026', observations: 'Paliers encombrés', signature: SIG_PNG, destinataires: [],
  portes: [PORTE], huisseries: [H('B101', '934', '935', '936'), H('B102', '934', '940', '936'), H('B103', '0,935', '', '')], remarques: [] }, extra || {});

// Le modèle chargé seul (comme dans la page) : mêmes fonctions que celles du serveur
const M = vm.createContext({});
['mise-en-page.js', 'huisseries.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'modeles', f), 'utf8'), M, { filename: f }));
const esc = s => String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const avis = (h, porte) => { const b = M.hb_bilan({ portes: [porte || PORTE], huisseries: [h] }); return Object.assign({ texte: M.hb_avis(b.lignes[0].h, b.lignes[0].e) }, b.lignes[0].e); };

let reussis = 0;
function test(nom, fn) {
  try { fn(); reussis++; console.log('  ✓ ' + nom); }
  catch (e) { console.log('  ✗ ' + nom + '\n    ' + e.message); process.exitCode = 1; }
}

console.log('Lot 15 — règles de l’avis');

test('cotes lues en millimètres ; une cote tapée en mètres (0,934) est convertie ; le reste est refusé', () => {
  const cas = [['934', 934], ['934,4', 934], ['0,934', 934], ['2.045', 2045], [' 9 34 ', 934], [934, 934], ['abc', null], ['', null], ['0', null], ['-5', null],
    ['9e9', null], ['1234567', null], [null, null], [undefined, null]];
  cas.forEach(c => assert.strictEqual(M.hb_nombre(c[0]), c[1], JSON.stringify(c[0])));
  assert.strictEqual(M.hb_ecartMm('4,5'), 4.5);
  assert.strictEqual(M.hb_ecartMm('abc'), null);
});

test('conforme : il faut les TROIS largeurs dans la plage admise', () => {
  const a = avis(H('A', '934', '935', '936'));
  assert.strictEqual(a.etat, 'ok'); assert.strictEqual(a.texte, 'Conforme');
  assert.deepStrictEqual(Array.from(a.ecarts), [1, 2, 3]);
  assert.strictEqual(avis(H('A', '933', '937', '933')).etat, 'ok', 'les bornes sont admises');
});

test('non conforme : trop de jeu, pas assez de jeu, avec la cote fautive', () => {
  const a = avis(H('A', '934', '940', '936'));
  assert.strictEqual(a.etat, 'nok');
  assert.strictEqual(a.texte, 'Non conforme : trop de jeu au milieu (940)');
  assert.deepStrictEqual(Object.assign({}, a.hors), { haut: false, milieu: true, pied: false, hauteur: false });
  const b = avis(H('A', '930', '938', '931'));
  assert.strictEqual(b.texte, 'Non conforme : trop de jeu au milieu (938) ; pas assez de jeu en haut (930) et en pied (931)');
});

test('jamais « conforme » par défaut : il manque une largeur, la plage ou une de ses bornes → non évaluée, avec la raison', () => {
  const a = avis(H('A', '934', '', ''));
  assert.strictEqual(a.etat, ''); assert.strictEqual(a.texte, 'Non évaluée (cotes de largeur incomplètes)');
  const b = avis(H('A', '934', '935', '936'), Object.assign({}, PORTE, { min: '', max: '' }));
  assert.strictEqual(b.etat, ''); assert.strictEqual(b.texte, 'Non évaluée (aucune plage admise saisie pour ce type de porte)');
  // Une seule borne ne suffit pas pour dire « conforme » (il faut le mini ET le maxi)…
  const c = avis(H('A', '934', '935', '936'), Object.assign({}, PORTE, { min: '' }));
  assert.strictEqual(c.etat, ''); assert.strictEqual(c.texte, 'Non évaluée (plage admise incomplète : il faut le mini et le maxi)');
  assert.strictEqual(avis(H('A', '934', '935', '936'), Object.assign({}, PORTE, { max: '' })).etat, '');
  // … mais elle suffit pour dire « non conforme »
  assert.strictEqual(avis(H('A', '934', '940', '936'), Object.assign({}, PORTE, { min: '' })).etat, 'nok');
  // Aucune largeur relevée : jamais « conforme », quoi qu'il y ait d'autre (relecture du 04/12 : un aplomb « Bon » seul donnait « Conforme »)
  const v = avis(H('A', '', '', ''));
  assert.strictEqual(v.etat, ''); assert.strictEqual(v.texte, 'Non évaluée (largeur non contrôlée)');
  const seul = avis(H('A', '', '', '', { aplomb: 'ok' }));
  assert.strictEqual(seul.etat, ''); assert.strictEqual(seul.auto, ''); assert.strictEqual(seul.texte, 'Non évaluée (largeur non contrôlée)');
  // Une seule cote, mais hors plage : c'est déjà non conforme
  assert.strictEqual(avis(H('A', '', '941', '')).etat, 'nok');
});

test('aplomb et hauteur : un faux aplomb ou une traverse hors plage rend l’huisserie non conforme', () => {
  const a = avis(H('A', '934', '935', '936', { aplomb: 'nok', aplombMm: '4,5', aplombNote: 'montant gauche' }));
  assert.strictEqual(a.texte, 'Non conforme : faux aplomb de 4,5 mm (montant gauche)');
  assert.strictEqual(avis(H('A', '934', '935', '936', { aplomb: 'ok' })).etat, 'ok');
  const porteH = Object.assign({}, PORTE, { hTheo: '1040', hMin: '1038', hMax: '1045' });
  const b = avis(H('A', '934', '935', '936', { hauteur: '1,050' }), porteH);
  assert.strictEqual(b.texte, 'Non conforme : traverse trop haute (1050)');
  assert.strictEqual(b.ecartH, 10);
  assert.strictEqual(avis(H('A', '934', '935', '936', { hauteur: '1030' }), porteH).texte, 'Non conforme : traverse trop basse (1030)');
  assert.strictEqual(avis(H('A', '934', '935', '936', { hauteur: '1040' }), porteH).etat, 'ok');
  // Une plage de hauteur est saisie pour ce type de porte : sans la hauteur relevée, pas de « conforme »
  const sansH = avis(H('A', '934', '935', '936'), porteH);
  assert.strictEqual(sansH.etat, ''); assert.strictEqual(sansH.texte, 'Non évaluée (hauteur non contrôlée)');
  assert.strictEqual(avis(H('A', '934', '935', '936', { hauteur: '1040' }), Object.assign({}, porteH, { hMin: '' })).texte,
    'Non évaluée (plage de hauteur incomplète : il faut le mini et le maxi)');
  // Une hauteur relevée sans plage de hauteur ne gêne pas ; l'aplomb n'est pas exigé
  assert.strictEqual(avis(H('A', '934', '935', '936', { hauteur: '1040' })).etat, 'ok');
  // Sans aucune largeur : ni un aplomb « Bon » ni une hauteur dans sa plage ne suffisent à dire « conforme »…
  assert.strictEqual(avis(H('A', '', '', '', { aplomb: 'ok' })).etat, '');
  assert.strictEqual(avis(H('A', '', '', '', { hauteur: '1040' }), porteH).etat, '');
  // … mais un faux aplomb ou une traverse hors plage suffisent à dire « non conforme »
  assert.strictEqual(avis(H('A', '', '', '', { aplomb: 'nok' })).etat, 'nok');
  assert.strictEqual(avis(H('A', '', '', '', { hauteur: '1050' }), porteH).etat, 'nok');
});

test('avis corrigé à la main : il l’emporte, et le PDF le dit', () => {
  const a = avis(H('A', '934', '940', '936', { force: 'ok', note: 'accepté par le conducteur' }));
  assert.strictEqual(a.etat, 'ok'); assert.strictEqual(a.corrige, true);
  assert.strictEqual(a.texte, 'Conforme malgré : trop de jeu au milieu (940) (avis corrigé à la main) — accepté par le conducteur');
  const b = avis(H('A', '934', '935', '936', { force: 'nok' }));
  assert.strictEqual(b.texte, 'Non conforme (avis corrigé à la main)');
  assert.strictEqual(avis(H('A', '934', '935', '936', { force: 'ok' })).corrige, false, 'même avis que le calcul : rien à signaler');
});

test('bilan : avec réserves, sans réserve, incomplet, vide ; une remarque « réserve » compte', () => {
  const b = d => M.hb_bilan(Object.assign({ portes: [PORTE] }, d));
  assert.strictEqual(b({ huisseries: [H('A', '934', '935', '936')] }).verdict, 'sans');
  assert.strictEqual(b({ huisseries: [H('A', '934', '935', '936'), H('B', '934', '940', '936')] }).verdict, 'avec');
  assert.strictEqual(b({ huisseries: [H('A', '934', '935', '936'), H('B', '934', '', '')] }).verdict, 'incomplet');
  assert.strictEqual(b({ huisseries: [] }).verdict, 'vide');
  const r = b({ huisseries: [H('A', '934', '935', '936')], remarques: [{ lieu: 'Palier', texte: 'Pied de feuillure non rebouché', reserve: true }] });
  assert.strictEqual(r.verdict, 'avec');
  assert.deepStrictEqual(Array.from(r.reprises).map(x => [x.ou, x.quoi]), [['Palier', 'Pied de feuillure non rebouché']]);
  assert.strictEqual(b({ huisseries: [H('A', '934', '935', '936')], remarques: [{ lieu: 'Palier', texte: 'RAS', reserve: false }] }).verdict, 'sans');
  // Aucune huisserie et une simple remarque : jamais « sans réserve » (rien n'a été relevé)
  const seule = b({ huisseries: [], remarques: [{ lieu: 'Palier', texte: 'RAS', reserve: false }] });
  assert.strictEqual(seule.verdict, 'remarques'); assert.strictEqual(M.hb_verdict(seule), 'AUCUNE HUISSERIE RELEVÉE : REMARQUES SEULEMENT');
  assert.strictEqual(b({ huisseries: [], remarques: [{ lieu: 'Palier', texte: 'Trou', reserve: true }] }).verdict, 'avec');
  // Une huisserie dont seul l'aplomb est noté : relevé incomplet, pas « sans réserve »
  assert.strictEqual(b({ huisseries: [H('A', '', '', '', { aplomb: 'ok' })] }).verdict, 'incomplet');
  const c = b({ huisseries: [H('B102', '934', '940', '936')] });
  assert.strictEqual(M.hb_compte(c), '1 huisserie(s) : 0 conforme(s) · 1 non conforme(s)');
  assert.strictEqual(c.reprises[0].ou, 'B102 — palière BP 1.2');
  assert.strictEqual(c.reprises[0].quoi, 'Fond de feuillure 934 / 940 / 936 mm (haut / milieu / pied), admis de 933 à 937 mm : trop de jeu au milieu (940)');
});

test('plusieurs types de porte : chaque huisserie est jugée sur les cotes de SON type', () => {
  const b = M.hb_bilan({ portes: [PORTE, { id: 'p2', nom: 'porte de 830', theo: '833', min: '833', max: '837' }],
    huisseries: [H('A', '834', '835', '836', { porte: 'p2' }), H('B', '834', '835', '836'), H('C', '934', '935', '936', { porte: 'inconnu' })] });
  assert.deepStrictEqual(b.lignes.map(l => l.e.etat), ['ok', 'nok', 'ok'], 'type inconnu → premier type');
});

// ── Saisie rapide (demande de Franck du 04/12/2026) : « Conforme » en un appui, la cote seulement si ça ne va pas ──
test('saisie rapide : largeur « conforme » sans aucune cote → Conforme, même sans plage admise', () => {
  const a = avis(H('A', '', '', '', { largeur: 'ok' }));
  assert.strictEqual(a.etat, 'ok'); assert.strictEqual(a.auto, 'ok'); assert.strictEqual(a.texte, 'Conforme'); assert.strictEqual(a.corrige, false);
  assert.strictEqual(avis(H('A', '', '', '', { largeur: 'ok' }), Object.assign({}, PORTE, { theo: '', min: '', max: '' })).etat, 'ok');
  // Une valeur inconnue ne vaut rien ; un aplomb « Pas bon » l'emporte ; une cote hors plage aussi (jamais « conforme » contre une cote)
  assert.strictEqual(avis(H('A', '', '', '', { largeur: 'oui' })).etat, '');
  assert.strictEqual(avis(H('A', '', '', '', { largeur: { toString: 1 } })).etat, '');
  assert.strictEqual(avis(H('A', '', '', '', { largeur: 'ok', aplomb: 'nok', aplombMm: '6' })).texte, 'Non conforme : faux aplomb de 6 mm');
  assert.strictEqual(avis(H('A', '', '941', '', { largeur: 'ok' })).texte, 'Non conforme : trop de jeu au milieu (941)');
});

test('saisie rapide : largeur « non conforme » avec la cote et sa position ; sans cote, c’est dit', () => {
  const a = avis(H('A', '', '940', '', { largeur: 'nok' }));
  assert.strictEqual(a.etat, 'nok'); assert.strictEqual(a.texte, 'Non conforme : trop de jeu au milieu (940)');
  assert.deepStrictEqual(Object.assign({}, a.hors), { haut: false, milieu: true, pied: false, hauteur: false });
  // Pas de plage saisie, ou cote dans la plage : l'avis de celui qui a mesuré l'emporte, avec sa cote (en rouge dans le PDF)
  const b = avis(H('A', '', '', '941', { largeur: 'nok' }), Object.assign({}, PORTE, { theo: '', min: '', max: '' }));
  assert.strictEqual(b.texte, 'Non conforme : largeur non conforme en pied (941)'); assert.strictEqual(b.hors.pied, true);
  assert.strictEqual(avis(H('A', '935', '', '936', { largeur: 'nok' })).texte, 'Non conforme : largeur non conforme en haut (935) et en pied (936)');
  const c = avis(H('A', '', '', '', { largeur: 'nok' }));
  assert.strictEqual(c.etat, 'nok'); assert.strictEqual(c.texte, 'Non conforme : largeur non conforme (cote non précisée)');
  // La reprise demandée au gros œuvre : la cote et sa position, en clair
  const r = M.hb_bilan({ portes: [PORTE], huisseries: [H('B102', '', '940', '', { largeur: 'nok' })] }).reprises[0];
  assert.strictEqual(r.quoi, 'Fond de feuillure 940 mm au milieu, admis de 933 à 937 mm : trop de jeu au milieu (940)');
});

test('saisie rapide : hauteur « conforme » sans cote, « non conforme » avec sa cote ; une seule hauteur par huisserie', () => {
  const porteH = Object.assign({}, PORTE, { hTheo: '1040', hMin: '1038', hMax: '1045' });
  // Une plage de hauteur est saisie : la hauteur doit être jugée (ou relevée) pour dire « conforme »
  assert.strictEqual(avis(H('A', '', '', '', { largeur: 'ok' }), porteH).texte, 'Non évaluée (hauteur non contrôlée)');
  assert.strictEqual(avis(H('A', '', '', '', { largeur: 'ok', hauteurAvis: 'ok' }), porteH).etat, 'ok');
  assert.strictEqual(avis(H('A', '934', '935', '936', { hauteurAvis: 'ok' }), porteH).etat, 'ok', 'trois cotes + hauteur jugée');
  const a = avis(H('A', '', '', '', { largeur: 'ok', hauteurAvis: 'nok', hauteur: '1050' }), porteH);
  assert.strictEqual(a.texte, 'Non conforme : traverse trop haute (1050)'); assert.strictEqual(a.hors.hauteur, true);
  // Sans plage de hauteur : la cote donnée est écrite telle quelle ; sans cote, c'est dit
  const b = avis(H('A', '', '', '', { largeur: 'ok', hauteurAvis: 'nok', hauteur: '1,052' }));
  assert.strictEqual(b.texte, 'Non conforme : hauteur non conforme (1052)'); assert.strictEqual(b.hors.hauteur, true);
  assert.strictEqual(avis(H('A', '', '', '', { largeur: 'ok', hauteurAvis: 'nok' })).texte, 'Non conforme : hauteur non conforme (cote non précisée)');
  // « Hauteur conforme » seule ne suffit jamais : il faut la largeur
  assert.strictEqual(avis(H('A', '', '', '', { hauteurAvis: 'ok' })).texte, 'Non évaluée (largeur non contrôlée)');
  assert.strictEqual(M.hb_normaliser({ huisseries: [{ hauteurTN: '1200', hauteur: '1040' }] }).huisseries[0].hauteurTN, undefined, 'pas de seconde hauteur');
});

test('saisie rapide, PDF : jamais de cote inventée — « Conforme » à la place des cotes, les cotes seulement là où elles ont été tapées', () => {
  // Tout en saisie rapide : une seule colonne « Largeur », pas de colonne Haut / Milieu / Pied ni d'écarts
  const tout = M.modele_huisseries(releve({ huisseries: [H('B101', '', '', '', { largeur: 'ok' }), H('B102', '', '', '', { largeur: 'ok', aplomb: 'ok' })] }), esc);
  assert.ok(tout.indexOf('>Largeur</th>') > -1 && tout.indexOf('>Haut</th>') < 0 && tout.indexOf('>Écarts</th>') < 0 && tout.indexOf('>Hauteur</th>') < 0, 'colonnes');
  assert.strictEqual((tout.match(/color:#196B3B;font-weight:700">Conforme<\/td>/g) || []).length, 2, 'deux largeurs « Conforme », en vert');
  assert.ok(tout.indexOf('SUPPORTS RÉCEPTIONNÉS SANS RÉSERVE') > -1 && tout.indexOf('2 huisserie(s) : 2 conforme(s) · 0 non conforme(s)') > -1);
  assert.ok(tout.indexOf('dans les cotes admises pour le type de porte') > -1 && tout.indexOf('les cotes relevées sont écrites') < 0, 'légende sans cote');
  assert.ok(!/>\s*93\d\s*</.test(tout.replace(/théorique 933 mm, admis de 933 à 937 mm/g, '')), 'aucune cote de largeur dans le tableau');
  // Un mélange : la conforme tient sur les trois colonnes, la non conforme montre sa cote à sa position, en rouge
  const mixte = M.modele_huisseries(releve({ huisseries: [H('B101', '', '', '', { largeur: 'ok', hauteurAvis: 'ok' }),
    H('B102', '', '940', '', { largeur: 'nok', hauteurAvis: 'nok', hauteur: '1052' }), H('B103', '934', '935', '936')] }), esc);
  ['>Haut</th>', '>Milieu</th>', '>Pied</th>', '>Hauteur</th>', '<td colspan="3"', 'color:#B32E2E;font-weight:700">940</td>', 'color:#B32E2E;font-weight:700">1052',
    'les cotes relevées sont écrites, en mm', 'Fond de feuillure 940 mm au milieu, admis de 933 à 937 mm', 'Hauteur sous traverse 1052 mm au-dessus du trait de niveau',
    '3 huisserie(s) : 2 conforme(s) · 1 non conforme(s)'].forEach(t => assert.ok(mixte.indexOf(t) > -1, t));
  assert.ok(mixte.indexOf('undefined') < 0 && mixte.indexOf('NaN') < 0 && mixte.indexOf('null') < 0);
});

test('un objet envoyé à la place d’un texte ou d’une cote ne casse rien et n’écrit rien', () => {
  const piege = { toString: 1, valueOf: 2 };   // String(piege) lèverait une erreur
  const d = { chantier: piege, precision: piege, signataire: ['x'], date: { a: 1 }, observations: piege, signature: piege,
    portes: [{ id: piege, nom: piege, theo: piege, min: piege, max: piege }],
    huisseries: [{ repere: piege, porte: piege, haut: piege, milieu: piege, pied: piege, hauteur: piege, aplombMm: piege, aplombNote: piege, note: piege,
      photos: [{ data: jpeg(640, 480, 'x'), mimeType: piege }] }],
    remarques: [{ lieu: piege, texte: piege, photos: [] }, { lieu: 'Palier', texte: piege }] };
  const html = M.modele_huisseries(d, esc);
  assert.ok(html.indexOf('[object') < 0 && html.indexOf('undefined') < 0 && html.indexOf('NaN') < 0, 'rien d’écrit à la place');
  assert.ok(html.indexOf('data:image/jpeg;base64,') > -1, 'type d’image inconnu → jpeg');
  assert.strictEqual(M.hb_texte(42, 10), '42'); assert.strictEqual(M.hb_texte(NaN, 10), ''); assert.strictEqual(M.hb_texte(true, 10), '');
  assert.strictEqual(M.hb_nombre(piege), null); assert.strictEqual(M.hb_ecartMm(piege), null);
});

console.log('Lot 15 — PDF (modèle seul)');

test('PDF : tableau (localisation, cotes, écarts, avis), bilan, reprises, photos par huisserie ; aucune colonne inutile', () => {
  const html = M.modele_huisseries(releve({ huisseries: [H('B101', '934', '935', '936', { photos: [{ data: jpeg(640, 480, 'a'), mimeType: 'image/jpeg' }] }), H('B102', '934', '940', '936')],
    remarques: [{ lieu: 'Palier R+1', texte: 'Barre d’écartement tordue', reserve: true, photos: [{ data: jpeg(480, 640, 'b'), mimeType: 'image/jpeg' }] },
      { lieu: '', texte: 'Accès par l’escalier B', reserve: false, photos: [] }] }), esc);
  ['RÉCEPTION SUPPORT', 'Relevé des huisseries banche', 'CHANTIER TEST 1', 'Bât. B – R+1', 'palière BP 1.2', 'théorique 933 mm, admis de 933 à 937 mm',
    'data-hb="tableau"', '>Localisation</th>', '>Écarts</th>', 'Non conforme : trop de jeu au milieu (940)', 'SUPPORTS RÉCEPTIONNÉS AVEC RÉSERVES',
    '2 huisserie(s) : 1 conforme(s) · 1 non conforme(s) · 1 autre(s) réserve(s)', 'data-hb="reprises"', 'Barre d’écartement tordue', 'Accès par l’escalier B',
    'Photos justificatives', 'B101 — palière BP 1.2 : 934 / 935 / 936 mm', 'Paliers encombrés', SIG_PNG].forEach(t => assert.ok(html.indexOf(t) > -1, t));
  assert.ok(html.indexOf('>Hauteur</th>') < 0 && html.indexOf('>Aplomb</th>') < 0 && html.indexOf('>Porte</th>') < 0, 'colonnes vides non affichées');
  assert.ok(html.indexOf('data-mep=') < 0, 'pas de contrôle des pages pour ce modèle');
  assert.strictEqual((html.match(/data-hb="photos"/g) || []).length, 2, 'un bloc de photos par huisserie ou remarque qui en a');
  assert.ok(html.indexOf('width:56mm') > -1, 'photo en largeur : 56 mm de large');
  assert.ok(html.indexOf('width:46.5mm') > -1, 'photo en hauteur : limitée à 62 mm de haut');
  assert.ok(/color:#B32E2E;font-weight:700">940</.test(html), 'cote hors plage en rouge');
});

test('aperçu de la page : les photos sont montrées par leur adresse « blob: » ; le serveur, lui, les ignore', () => {
  const d = releve({ huisseries: [H('B101', '934', '935', '936', { photos: [{ url: 'blob:http://127.0.0.1/abc', mepTaille: { w: 640, h: 480 } }, { url: 'javascript:alert(1)' }, { url: 'https://exemple.test/x.jpg' }] })] });
  const apercu = M.modele_huisseries(d, esc, { apercu: true });
  assert.ok(apercu.indexOf('<img src="blob:http://127.0.0.1/abc" style="width:56mm') > -1, 'photo par son adresse, à la taille du PDF');
  assert.ok(apercu.indexOf('javascript:') < 0 && apercu.indexOf('exemple.test') < 0, 'seules les adresses « blob: » passent');
  const serveur = M.modele_huisseries(d, esc);
  assert.ok(serveur.indexOf('blob:') < 0 && serveur.indexOf('Photos justificatives') < 0, 'sans le mot « aperçu » : aucune adresse dans le PDF');
});

console.log('Lot 15 — serveur');

test('relevé enregistré : PDF, Sheet (mêmes colonnes que les réceptions), Drive (même dossier), conducteur + destinataires', () => {
  const g = environnement();
  const r = poster(g, { action: 'fiche', id: 'fiche-1500-abcd', donnees: releve({ destinataires: [FRANCK] }) });
  assert.strictEqual(r.code, 'ENREGISTRE', JSON.stringify(r));
  const html = pdfDe(g);
  ['Relevé des huisseries banche', 'B101', 'B102', 'Non conforme : trop de jeu au milieu (940)', 'Non évaluée (cotes de largeur incomplètes)',
    '3 huisserie(s) : 1 conforme(s) · 1 non conforme(s) · 1 non évaluée(s)', SIG_PNG].forEach(t => assert.ok(html.indexOf(t) > -1, t));
  assert.ok(/>935<\/td><td[^>]*>—<\/td>/.test(html), 'la cote tapée « 0,935 » est écrite 935');
  assert.deepStrictEqual(mailsPdf(g).map(m => m.to).sort(), [FRANCK, SEB].sort());
  const m = mailsPdf(g)[0];
  assert.strictEqual(m.sujet, '[Loué App] Réception Support — CHANTIER TEST 1 — Huisseries banche — Bât. B – R+1');
  ['SUPPORTS RÉCEPTIONNÉS AVEC RÉSERVES', 'Reprises à effectuer :', '- B102 — palière BP 1.2 : Fond de feuillure 934 / 940 / 936 mm'].forEach(t => assert.ok(m.texte.indexOf(t) > -1, t));
  assert.ok(/^Reception_CHANTIER_TEST_1_Huisseries_banche.*\.pdf$/.test(m.opts.attachments[0].nom), m.opts.attachments[0].nom);
  const f = g.feuilles['Réceptions Support'].lignes;
  assert.deepStrictEqual(Array.from(f[0]), ['Horodatage', 'Chantier', 'Précision', 'Signataire', 'Date', 'Lot', 'Nb OK', 'Nb NOK', 'Nb SO', 'Observations']);
  assert.deepStrictEqual(Array.from(f[1]).slice(1), ['CHANTIER TEST 1', 'Bât. B – R+1', 'Franck PAVAGEAU', '04/12/2026', 'Huisseries banche', 1, 1, 0,
    '[3 huisserie(s) : 1 conforme(s) · 1 non conforme(s) · 1 non évaluée(s)] Paliers encombrés']);
  const rangement = dossierOpr(g);
  assert.strictEqual(rangement.enfants.length, 1, 'PDF rangé dans OPR - RESERVES - QUITUS');
  assert.ok(/HUISSERIES BANCHE/.test(rangement.enfants[0].nom), rangement.enfants[0].nom);
  assert.strictEqual(g.feuilles['Envois'].lignes[1][4], 'traité');
});

test('la réception support « classique » n’a pas changé (même PDF qu’avant, même objet)', () => {
  const g = environnement();
  const r = poster(g, { action: 'fiche', id: 'fiche-1501-abcd', donnees: { type: 'reception-support', chantier: 'CHANTIER TEST 1', precision: 'Bât. B',
    signataire: 'Franck PAVAGEAU', date: '04/12/2026', lot: 'men-int', lotLabel: 'Menuiserie Intérieure', observations: '', signature: SIG_PNG, destinataires: [],
    points: [{ label: 'Aplomb', state: 'ok', comment: '', photos: [] }, { label: 'Planéité', state: 'nok', comment: 'Bosse', photos: [] }] } });
  assert.strictEqual(r.code, 'ENREGISTRE', JSON.stringify(r));
  const html = pdfDe(g);
  assert.ok(html.indexOf('Menuiserie Intérieure') > -1 && html.indexOf('1 conforme(s) · 1 non conforme(s)') > -1);
  assert.ok(html.indexOf('Relevé des huisseries banche') < 0);
  assert.strictEqual(mailsPdf(g)[0].sujet, '[Loué App] Réception Support — CHANTIER TEST 1 — Menuiserie Intérieure');
});

test('textes piégés échappés partout (PDF) ; aucune formule dans le Sheet ; données hors format ignorées sans erreur', () => {
  const g = environnement();
  const piege = '<script>alert(1)</script>';
  const r = poster(g, { action: 'fiche', id: 'fiche-1502-abcd', donnees: releve({ observations: '=HYPERLINK("x")', precision: '<b>R+1</b>',
    portes: [Object.assign({}, PORTE, { nom: 'Vis 4" <90' })],
    huisseries: [H(piege, '934', '940', '936', { note: piege, aplomb: 'nok', aplombNote: '"><img src=x>', photos: [{ data: '"><script>', mimeType: 'text/html' }] }),
      null, 'texte', 42, { haut: { a: 1 }, milieu: ['x'], pied: true, photos: 'non' }],
    remarques: [{ lieu: piege, texte: piege, reserve: true, photos: [{ url: 'blob:x' }] }, 'x', null] }) });
  assert.strictEqual(r.code, 'ENREGISTRE', JSON.stringify(r));
  const html = pdfDe(g);
  assert.ok(html.indexOf('<script>') < 0 && html.indexOf('<img src=x>') < 0 && html.indexOf('<b>R+1</b>') < 0, 'rien n’est interprété');
  assert.ok(html.indexOf('&lt;script&gt;alert(1)&lt;/script&gt;') > -1 && html.indexOf('Vis 4&quot; &lt;90') > -1);
  assert.ok(html.indexOf('blob:') < 0, 'adresse de photo refusée côté serveur');
  const cellule = String(g.feuilles['Réceptions Support'].lignes[1][9]);
  assert.ok(cellule.charAt(0) === '[' || cellule.charAt(0) === '\'', cellule);
  assert.strictEqual(g.feuilles['Réceptions Support'].lignes[1][2].charAt(0), '<', 'le texte reste un texte');
  // Des objets à la place des textes de l'en-tête : le relevé est traité, rien n'est écrit à leur place
  const piege2 = { toString: 1 };
  const r2 = poster(g, { action: 'fiche', id: 'fiche-1503-abcd', donnees: releve({ precision: piege2, signataire: piege2, date: piege2, observations: piege2 }) });
  assert.strictEqual(r2.code, 'ENREGISTRE', JSON.stringify(r2));
  assert.deepStrictEqual(Array.from(g.feuilles['Réceptions Support'].lignes[2]).slice(1, 5), ['CHANTIER TEST 1', '', '', '']);
  assert.ok(mailsPdf(g).every(m => m.sujet.indexOf('[object') < 0 && m.opts.attachments[0].contenu.indexOf('[object') < 0));
});

test('bornes : 25 huisseries, 10 remarques, 6 types de porte, 3 photos par huisserie au plus', () => {
  const d = releve({ portes: Array.from({ length: 9 }, (_, i) => Object.assign({}, PORTE, { id: 'p' + (i + 1), nom: 'type-' + (i + 1) })),
    huisseries: Array.from({ length: 40 }, (_, i) => H('REP-' + (i + 1), '934', '935', '936', i === 0 ? { photos: Array.from({ length: 6 }, (_, k) => ({ data: jpeg(640, 480, 'k' + k), mimeType: 'image/jpeg' })) } : {})),
    remarques: Array.from({ length: 14 }, (_, i) => ({ lieu: 'LIEU-' + (i + 1), texte: 'x', reserve: false })) });
  const b = M.hb_bilan(d);
  assert.strictEqual(b.lignes.length, 25); assert.strictEqual(b.n.remarques.length, 10); assert.strictEqual(b.n.portes.length, 6);
  assert.strictEqual(b.n.huisseries[0].photos.length, 3);
  const html = M.modele_huisseries(d, esc);
  assert.ok(html.indexOf('REP-25<') > -1 && html.indexOf('REP-26<') < 0);
  assert.ok(html.indexOf(jpeg(640, 480, 'k2')) > -1 && html.indexOf(jpeg(640, 480, 'k3')) < 0);
});

console.log('Lot 15 — photos nombreuses');

const envoyerPhotos = (g, fiche, n, poids, debut) => {
  const reps = [];
  for (let i = debut || 0; i < (debut || 0) + n; i++) {
    reps.push(poster(g, { action: 'photo', id: 'photo-' + String(1000 + i) + '-abcd', fiche: fiche, mime: 'image/jpeg', data: jpeg(640, 480, 'n' + i, poids) }));
  }
  return reps;
};
// 25 huisseries × 3 photos = 75 photos, envoyées une par une avant la fiche
const releve75 = () => releve({ huisseries: Array.from({ length: 25 }, (_, i) => H('B' + (101 + i), '934', '935', '936',
  { photos: [0, 1, 2].map(k => ({ photoRef: 'photo-' + String(1000 + i * 3 + k) + '-abcd' })) })) });

test('75 photos légères (25 huisseries × 3) : toutes reçues, toutes dans le PDF, le dossier temporaire part à la corbeille', () => {
  const g = environnement();
  const reps = envoyerPhotos(g, 'fiche-1510-abcd', 75, 90000);
  assert.ok(reps.every(x => x.code === 'PHOTO_RECUE'), JSON.stringify(reps.filter(x => x.code !== 'PHOTO_RECUE')[0]));
  const lectures = g.etat.lecturesBlob;   // (si le faux Google les compte)
  const r = poster(g, { action: 'fiche', id: 'fiche-1510-abcd', donnees: releve75() });
  assert.strictEqual(r.code, 'ENREGISTRE', JSON.stringify(r));
  const html = pdfDe(g);
  assert.strictEqual((html.match(/data-hb="photos"/g) || []).length, 25);
  assert.strictEqual((html.match(/<img src="data:image\/jpeg;base64,/g) || []).length, 75);
  [0, 37, 74].forEach(i => assert.ok(html.indexOf(jpeg(640, 480, 'n' + i, 90000)) > -1, 'photo ' + i));
  assert.strictEqual(dossierTemp(g, 'fiche-1510-abcd').corbeille, true);
  assert.strictEqual(lectures, undefined);
  // Compteur du jour : une photo légère compte pour un quart (75 photos ≈ 19, pas 75 sur les 400 du jour)
  const cle = Object.keys(g.proprietes).find(k => /^PHOTOS_\d/.test(k));
  assert.strictEqual(Number(g.proprietes[cle]), 18.75);
});

test('plafonds : 80 photos légères au plus par fiche ; au-delà de 15, pas plus de 8 Mo en tout', () => {
  const g = environnement();
  const reps = envoyerPhotos(g, 'fiche-1511-abcd', 81, 2000);
  assert.ok(reps.slice(0, 80).every(x => x.code === 'PHOTO_RECUE'));
  assert.strictEqual(reps[80].code, 'LIMITE'); assert.ok(/80 photos/.test(reps[80].message), reps[80].message);
  // Photos lourdes (600 Ko) : les 15 premières passent toujours (comme avant), la 16e est refusée (9 Mo déjà reçus)
  const lourdes = envoyerPhotos(g, 'fiche-1512-abcd', 16, 600000);
  assert.ok(lourdes.slice(0, 15).every(x => x.code === 'PHOTO_RECUE'));
  assert.strictEqual(lourdes[15].code, 'LIMITE'); assert.ok(/15 photos/.test(lourdes[15].message), lourdes[15].message);
  // Photos moyennes (300 Ko) : 26 passent (7,8 Mo), la 27e dépasserait 8 Mo
  const moyennes = envoyerPhotos(g, 'fiche-1513-abcd', 28, 300000);
  assert.deepStrictEqual(moyennes.map(x => x.code === 'PHOTO_RECUE').lastIndexOf(true), 26);
  assert.strictEqual(moyennes[27].code, 'LIMITE');
  // Une photo déjà reçue et renvoyée (réponse perdue) est toujours acceptée, même au plafond
  assert.strictEqual(envoyerPhotos(g, 'fiche-1511-abcd', 1, 2000, 5)[0].code, 'PHOTO_RECUE');
});

test('le compte des photos d’une fiche survit à la perte du cache (il est relu dans le dossier)', () => {
  const g = environnement();
  envoyerPhotos(g, 'fiche-1514-abcd', 80, 2000);
  Object.keys(g.cache || {}).forEach(k => { delete g.cache[k]; });
  assert.strictEqual(envoyerPhotos(g, 'fiche-1514-abcd', 1, 2000, 200)[0].code, 'LIMITE');
});

console.log('Lot 15 — repli « sans photos » (PDF trop lourd à fabriquer)');

// Google refuse de fabriquer un PDF qui contient des photos, les n premières fois
const panneAvecPhotos = (g, n, avant) => {
  const vrai = g.contexte.HtmlService.createHtmlOutput;
  const appels = { complets: 0, sansPhotos: 0 };
  g.contexte.HtmlService.createHtmlOutput = html => {
    const avecPhotos = html.indexOf('<img src="data:image/jpeg') > -1;
    appels[avecPhotos ? 'complets' : 'sansPhotos']++;
    if (avant) avant(avecPhotos);
    if (avecPhotos && n-- > 0) throw new Error('Exceeded maximum execution time');
    return vrai(html);
  };
  return appels;
};
const releve3 = () => releve({ huisseries: [H('B101', '934', '935', '936', { photos: [0, 1, 2].map(k => ({ photoRef: 'photo-' + (1000 + k) + '-abcd' })) })] });
// Les dates sont fabriquées dans le monde du serveur simulé (sinon il ne les reconnaît pas comme des dates)
const dateServeur = (g, ms) => vm.runInContext('new Date(' + ms + ')', g.ctx);
const ligneEnvoi = (g, id) => g.feuilles['Envois'].lignes.find(l => l[0] === id);
// Une fiche restée « en cours » depuis 10 minutes (l'exécution précédente a été coupée par Google), avec sa marque d'étape
const ficheCoupee = (g, id, detail) => {
  if (!g.feuilles['Envois']) poster(g, { action: 'fiche', id: 'fiche-1599-abcd', donnees: releve() });   // crée l'onglet Envois
  g.feuilles['Envois'].lignes.push([id, dateServeur(g, Date.now() - 10 * 60 * 1000), 'reception-support', 'CHANTIER TEST 1', 'en cours', detail, '']);
};
const journal = g => (g.feuilles['Journal'] ? g.feuilles['Journal'].lignes : []).filter(l => l[4] === 'photos à part' || l[4] === 'à vérifier');

test('1er échec : rien n’est écrit, le téléphone réessaiera ; 2e échec : le PDF part SANS les photos, gardées à côté de lui', () => {
  const g = environnement();
  envoyerPhotos(g, 'fiche-1520-abcd', 3, 90000);
  const appels = panneAvecPhotos(g, 99);
  const r1 = poster(g, { action: 'fiche', id: 'fiche-1520-abcd', donnees: releve3() });
  assert.strictEqual(r1.code, 'ERREUR', JSON.stringify(r1));
  assert.strictEqual(mailsPdf(g).length, 0, 'aucun PDF envoyé');
  assert.ok(!g.feuilles['Réceptions Support'], 'aucune ligne écrite avant que le PDF existe');
  assert.strictEqual(dossierTemp(g, 'fiche-1520-abcd').corbeille, false, 'photos gardées pour le nouvel essai');
  assert.strictEqual(ligneEnvoi(g, 'fiche-1520-abcd')[4], 'erreur');
  assert.ok(/^PDF du relevé : /.test(ligneEnvoi(g, 'fiche-1520-abcd')[5]), ligneEnvoi(g, 'fiche-1520-abcd')[5]);
  const r2 = poster(g, { action: 'fiche', id: 'fiche-1520-abcd', donnees: releve3() });
  assert.strictEqual(r2.code, 'ENREGISTRE', JSON.stringify(r2));
  assert.deepStrictEqual(appels, { complets: 2, sansPhotos: 1 });
  const html = pdfDe(g);
  assert.ok(html.indexOf('data-hb="sans-photos"') > -1 && html.indexOf('Les 3 photo(s) de ce relevé') > -1);
  assert.ok(html.indexOf('<img src="data:image/jpeg') < 0 && html.indexOf('data-hb="tableau"') > -1, 'le tableau est là, pas les photos');
  assert.ok(html.indexOf('data-hb="photos"') < 0, 'aucun bloc de photos fabriqué');
  assert.strictEqual(g.feuilles['Réceptions Support'].lignes.length, 2, 'une seule ligne dans le Sheet');
  // Le dossier des photos est rangé à côté du PDF, sous un nom parlant, et n'est PAS à la corbeille
  const rangement = dossierOpr(g);
  const pdf = rangement.enfants.find(e => e.type === 'fichier'), photos = rangement.enfants.find(e => e.type === 'dossier');
  assert.ok(pdf && photos, 'PDF et dossier de photos côte à côte');
  assert.strictEqual(photos.nom, 'PHOTOS - ' + pdf.nom.replace(/\.pdf$/i, ''));
  assert.strictEqual(photos.corbeille, false); assert.strictEqual(photos.enfants.length, 3);
  assert.ok(!dossierTemp(g, 'fiche-1520-abcd'), 'plus rien dans « _PHOTOS EN COURS »');
  // Franck est prévenu, le mail du relevé le dit aussi, et l'endroit est écrit dans l'onglet Envois et dans le Journal
  const alerte = g.mails.find(m => /parti sans ses photos/.test(m.sujet));
  assert.ok(alerte && alerte.to === FRANCK && alerte.texte.indexOf(photos.nom) > -1, 'alerte avec le nom du dossier');
  assert.ok(mailsPdf(g)[0].texte.indexOf('Les photos n’ont pas pu être mises dans le PDF') > -1);
  const envoi = ligneEnvoi(g, 'fiche-1520-abcd');
  assert.strictEqual(envoi[4], 'traité');
  assert.ok(envoi[5].indexOf('PDF sans ses 3 photo(s)') > -1 && envoi[5].indexOf(photos.nom) > -1, envoi[5]);
  assert.ok(journal(g).length === 1 && journal(g)[0][5].indexOf(photos.nom) > -1, 'une ligne dans le Journal');
});

test('1er échec passager puis 2e essai réussi : PDF complet, avec ses photos', () => {
  const g = environnement();
  envoyerPhotos(g, 'fiche-1521-abcd', 3, 90000);
  panneAvecPhotos(g, 1);
  assert.strictEqual(poster(g, { action: 'fiche', id: 'fiche-1521-abcd', donnees: releve3() }).code, 'ERREUR');
  const r = poster(g, { action: 'fiche', id: 'fiche-1521-abcd', donnees: releve3() });
  assert.strictEqual(r.code, 'ENREGISTRE', JSON.stringify(r));
  assert.strictEqual((pdfDe(g).match(/<img src="data:image\/jpeg/g) || []).length, 3);
  assert.strictEqual(dossierTemp(g, 'fiche-1521-abcd').corbeille, true);
  assert.ok(!g.mails.some(m => /parti sans ses photos/.test(m.sujet)));
  assert.strictEqual(journal(g).length, 0);
});

test('les marques d’étape sont écrites (et forcées) pendant le traitement : « PDF » avant le PDF, « rangé » avant les mails', () => {
  const g = environnement();
  envoyerPhotos(g, 'fiche-1530-abcd', 3, 90000);
  const vues = [];
  panneAvecPhotos(g, 0, () => vues.push(ligneEnvoi(g, 'fiche-1530-abcd')[5]));
  const vrai = g.contexte.GmailApp.sendEmail;
  g.contexte.GmailApp.sendEmail = function () { vues.push(ligneEnvoi(g, 'fiche-1530-abcd')[5]); return vrai.apply(this, arguments); };
  const avant = g.etat.flush;
  assert.strictEqual(poster(g, { action: 'fiche', id: 'fiche-1530-abcd', donnees: releve3() }).code, 'ENREGISTRE');
  assert.deepStrictEqual(vues, ['étape : PDF', 'étape : rangé']);
  assert.ok(g.etat.flush - avant >= 2, 'chaque marque est écrite tout de suite (flush)');
  assert.ok(/envoy/.test(ligneEnvoi(g, 'fiche-1530-abcd')[5]) && !/tape :/.test(ligneEnvoi(g, 'fiche-1530-abcd')[5]), 'le détail final remplace la marque');
});

test('exécution coupée PENDANT le PDF (marque « étape : PDF ») : le PDF complet n’est pas retenté, il part sans les photos', () => {
  const g = environnement();
  envoyerPhotos(g, 'fiche-1522-abcd', 3, 90000);
  ficheCoupee(g, 'fiche-1522-abcd', 'étape : PDF');
  const appels = panneAvecPhotos(g, 99);
  const r = poster(g, { action: 'fiche', id: 'fiche-1522-abcd', donnees: releve3() });
  assert.strictEqual(r.code, 'ENREGISTRE', JSON.stringify(r));
  assert.deepStrictEqual(appels, { complets: 0, sansPhotos: 1 });
  assert.ok(g.mails.some(m => /parti sans ses photos/.test(m.sujet)));
  // Moins de 7 minutes : la fiche est peut-être encore en cours de traitement → on attend, rien n'est refait
  g.feuilles['Envois'].lignes.push(['fiche-1523-abcd', dateServeur(g, Date.now()), 'reception-support', 'CHANTIER TEST 1', 'en cours', 'étape : PDF', '']);
  assert.strictEqual(poster(g, { action: 'fiche', id: 'fiche-1523-abcd', donnees: releve3() }).code, 'EN_COURS');
});

test('fiche restée « en cours » SANS marque du PDF (coupée ailleurs) : le PDF complet est tenté normalement', () => {
  const g = environnement();
  envoyerPhotos(g, 'fiche-1531-abcd', 3, 90000);
  ficheCoupee(g, 'fiche-1531-abcd', '');
  const appels = panneAvecPhotos(g, 0);
  const r = poster(g, { action: 'fiche', id: 'fiche-1531-abcd', donnees: releve3() });
  assert.strictEqual(r.code, 'ENREGISTRE', JSON.stringify(r));
  assert.deepStrictEqual(appels, { complets: 1, sansPhotos: 0 });
  assert.strictEqual((mailsPdf(g)[mailsPdf(g).length - 1].opts.attachments[0].contenu.match(/<img src="data:image\/jpeg/g) || []).length, 3);
});

test('panne de Drive pendant la lecture des photos : c’est une erreur (pas « en cours »), et le repli n’est pas déclenché à tort', () => {
  const g = environnement();
  envoyerPhotos(g, 'fiche-1532-abcd', 3, 90000);
  const fichier = dossierTemp(g, 'fiche-1532-abcd').enfants[0];
  const vraiBlob = fichier.api.getBlob;
  fichier.api.getBlob = () => { throw new Error('Drive indisponible'); };
  const r1 = poster(g, { action: 'fiche', id: 'fiche-1532-abcd', donnees: releve3() });
  assert.strictEqual(r1.code, 'ERREUR', JSON.stringify(r1));
  const envoi = ligneEnvoi(g, 'fiche-1532-abcd');
  assert.strictEqual(envoi[4], 'erreur'); assert.ok(/^Lecture des photos : Drive indisponible/.test(envoi[5]), envoi[5]);
  assert.strictEqual(mailsPdf(g).length, 0);
  fichier.api.getBlob = vraiBlob;
  const appels = panneAvecPhotos(g, 0);
  const r2 = poster(g, { action: 'fiche', id: 'fiche-1532-abcd', donnees: releve3() });
  assert.strictEqual(r2.code, 'ENREGISTRE', JSON.stringify(r2));
  assert.deepStrictEqual(appels, { complets: 1, sansPhotos: 0 }, 'PDF complet, avec ses photos');
  assert.ok(!g.mails.some(m => /parti sans ses photos/.test(m.sujet)));
});

test('PDF complet qui échoue après plus de 2 min 30 : pas de second essai complet, le prochain essai part sans les photos', () => {
  const g = environnement();
  envoyerPhotos(g, 'fiche-1533-abcd', 3, 90000);
  // Horloge du serveur simulé : chaque essai de PDF complet « dure » 200 secondes
  vm.runInContext('(function () { var vrai = Date.now, plus = 0; Date.now = function () { return vrai() + plus; }; globalThis.avancerHorloge = function (ms) { plus += ms; }; })()', g.ctx);
  const appels = panneAvecPhotos(g, 99, avecPhotos => { if (avecPhotos) g.ctx.avancerHorloge(200000); });
  assert.strictEqual(poster(g, { action: 'fiche', id: 'fiche-1533-abcd', donnees: releve3() }).code, 'ERREUR');
  assert.ok(/^PDF du relevé, sans photos au prochain essai : /.test(ligneEnvoi(g, 'fiche-1533-abcd')[5]), ligneEnvoi(g, 'fiche-1533-abcd')[5]);
  const r = poster(g, { action: 'fiche', id: 'fiche-1533-abcd', donnees: releve3() });
  assert.strictEqual(r.code, 'ENREGISTRE', JSON.stringify(r));
  assert.deepStrictEqual(appels, { complets: 1, sansPhotos: 1 });
});

test('exécution coupée APRÈS le rangement du PDF (marque « étape : rangé ») : rien n’est refait, Franck est prévenu', () => {
  const g = environnement();
  envoyerPhotos(g, 'fiche-1534-abcd', 3, 90000);
  ficheCoupee(g, 'fiche-1534-abcd', 'étape : rangé — PDF sans ses 3 photo(s)');
  const nbMails = g.mails.length;
  const appels = panneAvecPhotos(g, 0);
  const r = poster(g, { action: 'fiche', id: 'fiche-1534-abcd', donnees: releve3() });
  assert.strictEqual(r.code, 'ENREGISTRE', JSON.stringify(r)); assert.strictEqual(r.data.incomplet, true);
  assert.deepStrictEqual(appels, { complets: 0, sansPhotos: 0 }, 'aucun PDF refait');
  assert.strictEqual(g.mails.filter(m => m.opts && m.opts.attachments).length, mailsPdf(g).length);
  assert.strictEqual(g.mails.length, nbMails + 1, 'un seul mail : l’alerte');
  const alerte = g.mails[g.mails.length - 1];
  assert.ok(/coupé en route/.test(alerte.sujet) && alerte.to === FRANCK, alerte.sujet);
  assert.ok(alerte.texte.indexOf('_PHOTOS EN COURS') > -1 && alerte.texte.indexOf('fiche-1534-abcd') > -1 && alerte.texte.indexOf('au plus vite') > -1, alerte.texte);
  const envoi = ligneEnvoi(g, 'fiche-1534-abcd');
  assert.strictEqual(envoi[4], 'traité (incomplet)'); assert.ok(envoi[5].indexOf('fiche-1534-abcd') > -1, envoi[5]);
  assert.strictEqual(dossierTemp(g, 'fiche-1534-abcd').corbeille, false, 'les photos ne sont pas jetées');
  assert.strictEqual(journal(g).length, 1);
  // Renvoyée encore : déjà reçue, rien de plus
  assert.strictEqual(poster(g, { action: 'fiche', id: 'fiche-1534-abcd', donnees: releve3() }).code, 'DEJA_RECU');
  assert.strictEqual(g.mails.length, nbMails + 1);
  // PDF complet coupé après son rangement : même réponse, sans parler des photos
  ficheCoupee(g, 'fiche-1535-abcd', 'étape : rangé');
  assert.strictEqual(poster(g, { action: 'fiche', id: 'fiche-1535-abcd', donnees: releve() }).data.incomplet, true);
  assert.ok(ligneEnvoi(g, 'fiche-1535-abcd')[5].indexOf('_PHOTOS EN COURS') < 0);
});

test('deux relevés partis sans leurs photos le même jour : une seule alerte par mail, mais l’endroit est écrit pour CHACUN (Envois, Journal)', () => {
  const g = environnement();
  ['fiche-1536-abcd', 'fiche-1537-abcd'].forEach(id => {
    envoyerPhotos(g, id, 3, 90000);
    ficheCoupee(g, id, 'étape : PDF');
  });
  panneAvecPhotos(g, 99);
  ['fiche-1536-abcd', 'fiche-1537-abcd'].forEach(id => assert.strictEqual(poster(g, { action: 'fiche', id: id, donnees: releve3() }).code, 'ENREGISTRE'));
  assert.strictEqual(g.mails.filter(m => /parti sans ses photos/.test(m.sujet)).length, 1, 'une alerte par jour');
  const dossiers = dossierOpr(g).enfants.filter(e => e.type === 'dossier').map(e => e.nom);
  assert.strictEqual(dossiers.length, 2); assert.notStrictEqual(dossiers[0], dossiers[1]);
  const details = ['fiche-1536-abcd', 'fiche-1537-abcd'].map(id => ligneEnvoi(g, id)[5]);
  assert.ok(dossiers.every(nom => details.some(d => d.indexOf(nom) > -1)), JSON.stringify(details));
  assert.strictEqual(journal(g).length, 2);
});

test('relevé sans photo : pas de repli (une panne reste une erreur que le téléphone réessaie)', () => {
  const g = environnement();
  g.contexte.HtmlService.createHtmlOutput = () => { throw new Error('Service error'); };
  assert.strictEqual(poster(g, { action: 'fiche', id: 'fiche-1524-abcd', donnees: releve() }).code, 'ERREUR');
  assert.strictEqual(poster(g, { action: 'fiche', id: 'fiche-1524-abcd', donnees: releve() }).code, 'ERREUR');
  assert.strictEqual(ligneEnvoi(g, 'fiche-1524-abcd')[5], 'Service error');
  assert.ok(!g.mails.some(m => /parti sans ses photos/.test(m.sujet)));
});

test('repli : même si le dossier des photos ne peut pas être déplacé, le relevé part et les photos ne sont pas jetées', () => {
  const g = environnement();
  envoyerPhotos(g, 'fiche-1525-abcd', 3, 90000);
  panneAvecPhotos(g, 99);
  poster(g, { action: 'fiche', id: 'fiche-1525-abcd', donnees: releve3() });
  dossierTemp(g, 'fiche-1525-abcd').api.moveTo = () => { throw new Error('Drive indisponible'); };
  const r = poster(g, { action: 'fiche', id: 'fiche-1525-abcd', donnees: releve3() });
  assert.strictEqual(r.code, 'ENREGISTRE', JSON.stringify(r));
  const temp = dossierTemp(g, 'fiche-1525-abcd');
  assert.ok(temp && temp.corbeille === false, 'photos toujours dans « _PHOTOS EN COURS », pas à la corbeille');
  const alerte = g.mails.find(m => /parti sans ses photos/.test(m.sujet));
  assert.ok(alerte && alerte.texte.indexOf('fiche-1525-abcd') > -1 && alerte.texte.indexOf('au plus vite') > -1, 'l’alerte dit où sont les photos');
  assert.ok(ligneEnvoi(g, 'fiche-1525-abcd')[5].indexOf('_PHOTOS EN COURS') > -1);
});

test('repli puis panne des mails : rien de définitif n’est fait (ni ligne du Sheet, ni déplacement des photos) ; le nouvel essai finit le travail', () => {
  const g = environnement();
  envoyerPhotos(g, 'fiche-1538-abcd', 3, 90000);
  ficheCoupee(g, 'fiche-1538-abcd', 'étape : PDF');
  const appels = panneAvecPhotos(g, 99);
  const vrai = g.ctx.distribuer_;
  g.ctx.distribuer_ = () => { throw new Error('Service des mails indisponible'); };
  const r1 = poster(g, { action: 'fiche', id: 'fiche-1538-abcd', donnees: releve3() });
  assert.strictEqual(r1.code, 'ERREUR', JSON.stringify(r1));
  const envoi = ligneEnvoi(g, 'fiche-1538-abcd');
  assert.strictEqual(envoi[4], 'erreur');
  assert.ok(/^PDF du relevé, sans photos au prochain essai : Service des mails indisponible/.test(envoi[5]), envoi[5]);
  assert.strictEqual(g.feuilles['Réceptions Support'].lignes.length, 2, 'seule la ligne du relevé qui a créé l’onglet Envois');
  const temp = dossierTemp(g, 'fiche-1538-abcd');
  assert.ok(temp && temp.corbeille === false && temp.enfants.length === 3, 'les photos attendent le nouvel essai, là où le serveur les relira');
  assert.strictEqual(journal(g).length, 0);
  g.ctx.distribuer_ = vrai;
  const r2 = poster(g, { action: 'fiche', id: 'fiche-1538-abcd', donnees: releve3() });
  assert.strictEqual(r2.code, 'ENREGISTRE', JSON.stringify(r2));
  assert.deepStrictEqual(appels, { complets: 0, sansPhotos: 2 }, 'le PDF complet n’est jamais retenté');
  assert.strictEqual(g.feuilles['Réceptions Support'].lignes.length, 3, 'une seule ligne pour ce relevé');
  assert.ok(!dossierTemp(g, 'fiche-1538-abcd'), 'le dossier des photos est maintenant à côté du PDF');
  assert.strictEqual(journal(g).length, 1);
});

console.log('Lot 15 — livraison');

test('le modèle du relevé est copié à l’identique dans Modeles.gs ; la page est gardée pour le hors-réseau', () => {
  const lf = s => s.replace(/\r\n/g, '\n');
  const modele = lf(fs.readFileSync(path.join(__dirname, '..', 'modeles', 'huisseries.js'), 'utf8')).trim();
  assert.ok(lf(fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Modeles.gs'), 'utf8')).indexOf(modele) > -1, 'lancer « node outils/construire.js »');
  assert.ok(lf(fs.readFileSync(path.join(__dirname, '..', 'A-COLLER-DANS-APPS-SCRIPT', 'Code.gs'), 'utf8')).indexOf('function traiterReleveHuisseries_(') > -1);
  const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  assert.ok(sw.indexOf("'reception-huisseries.html'") > -1 && /modeles\/huisseries\.js\?v=/.test(sw));
  const page = fs.readFileSync(path.join(__dirname, '..', 'reception-huisseries.html'), 'utf8');
  assert.ok(/modeles\/huisseries\.js\?v=[0-9a-f]+/.test(page) && page.indexOf("cle: 'reception-huisseries'") > -1);
  assert.ok(fs.readFileSync(path.join(__dirname, '..', 'reception-support.html'), 'utf8').indexOf('reception-huisseries.html') > -1, 'bouton d’accès');
});

console.log(reussis + ' test(s) réussi(s)' + (process.exitCode ? ' — DES TESTS ONT ÉCHOUÉ' : ''));

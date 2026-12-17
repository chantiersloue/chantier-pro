// Tests du lot 16 C3 — LA BOÎTE DES COMMANDES (planning/Boite.gs, et son accroche dans Publication.gs) :
//   node tests/lot17-boite.test.js
// Les règles (sans Google), puis les gestes dans un faux Google (tests/faux-google-planning.js). Le contrat est dans
// docs/contrat-commandes.md. Tous les noms sont inventés. Rien n'est envoyé nulle part.
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { creerFaux, charger } = require('./faux-google-planning');

const j = x => JSON.stringify(x);
const egal = (a, b, m) => assert.strictEqual(j(a), j(b), m);
const contient = (texte, morceau, m) => assert.ok(String(texte).indexOf(morceau) > -1, (m || 'attendu') + ' : « ' + morceau + ' » dans « ' + texte + ' »');
let reussis = 0;
function test(nom, fn) {
  try { fn(); reussis++; console.log('  ✓ ' + nom); }
  catch (e) { console.log('  ✗ ' + nom + '\n    ' + String(e.stack || e.message).split('\n').slice(0, 8).join('\n    ')); process.exitCode = 1; }
}
// Les fichiers du programme de publication, plus Planning.gs (qui installe les onglets, comme le fait Franck depuis le menu)
const PLANNING = path.join(__dirname, '..', 'planning');
const FICHIERS = ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'Affiche.gs', 'Planning.gs', 'Boite.gs', 'Publication.gs']
  .filter(f => fs.existsSync(path.join(PLANNING, f)));
const AUJ = '2026-11-19';   // « aujourd'hui » du faux Google : jeudi 19/11/2026
const JOUR = 86400000;
const LISTES = () => [
  ['N°', 'Chantier', 'Nom court (affiche)', 'Liste de saisie', '', 'Véhicule', 'Couleur', '', 'Autres cas', '', 'Tâches', '', 'Liste des chantiers', 'jamais mise à jour'],
  ['901', 'LES TILLEULS', 'Tilleuls', '', '', 'Plateau 1', '#FFE0B2', '', 'Absent', '', 'Huisseries', '', 'Mettre à jour maintenant', false],
  ['903', 'LES LILAS', '', '', '', 'Fourgon 2', '#C8E6C9', '', 'Congés', '', 'Placards', '', '', ''],
];
const SALARIES = () => [['Nom', 'Équipe', 'Véhicule habituel', 'Compte de l’appli'], ['Kévin L.', 'Pose', 'Plateau 1', 'poseur01']];
const FOURNISSEURS = () => [
  ['FOURNISSEUR A', 'Portes', 'M. Essai', 'commandes@fournisseur-a.example', '02 00 00 00 01', 'bon joint', '4', false, ''],
  ['FOURNISSEUR B', 'Vitrage', 'Mme Essai', 'devis@fournisseur-b.example', '02 00 00 00 02', 'texte du mail', '3', false, ''],
];
// Les deux fichiers du contrat (exemples de docs/contrat-commandes.md)
const commande = plus => Object.assign({ contrat: 1, sorte: 'commande', ref: 'PORTES-B0012-1', chantier: '901', famille: 'Portes', fournisseur: 'FOURNISSEUR A',
  series: [S12], resume: '12 portes pré-ferrées, 4 portes EI30', devis: '', bon: '901 - bon portes B12.xlsx', preparee_le: '2026-11-18', commandee_le: '', remplace: '' }, plus || {});
const arc = plus => Object.assign({ contrat: 1, sorte: 'arc', ref: 'PORTES-B0012-1', chantier: '901', fournisseur: 'FOURNISSEUR A', series: [S12],
  arc_recu_le: '2026-11-19', numero_commande: '4500123', semaine_livraison: '2027-S02', ecarts: '2 portes en 830 au lieu de 930', arc: 'ARC 4500123.pdf' }, plus || {});
const NOM_C = '901 - CHANTIERPRO - commande PORTES-B0012-1.json', NOM_A = '901 - CHANTIERPRO - arc PORTES-B0012-1.json';
const jour = d => (d && typeof d.getFullYear === 'function' ? d.getFullYear() + '-' + String(d.getMonth() + 101).slice(1) + '-' + String(d.getDate() + 100).slice(1) : d);

// Un planning où les séries et les commandes sont installées, une boîte et son dossier « traités », l'environnement TEST
function monde(options) {
  const o = options || {};
  const g = creerFaux({ classeurs: { PLANNING: { nom: 'Planning Loué', onglets: { 'LISTES': LISTES(), 'SALARIÉS': SALARIES() } } }, actif: 'PLANNING',
    dossiers: { DOSSIER: 'Planning', BOITE: 'Boîte des commandes', TRAITES: 'Commandes traitées' },
    proprietes: Object.assign({ PLANNING_ID: 'PLANNING', BOITE_COMMANDES_ID: 'BOITE', BOITE_TRAITES_ID: 'TRAITES' }, o.proprietes || {}) });
  Object.keys(g.proprietes).forEach(k => { if (g.proprietes[k] === null) delete g.proprietes[k]; });
  const ctx = charger(g, FICHIERS), ss = g.classeurs.PLANNING.api, m = { g: g, ctx: ctx, ss: ss };
  const C = ctx.lire('CD_C'), SR_R = ctx.lire('SR_R'), SR_ONGLETS = ctx.lire('SR_ONGLETS');
  m.C = C;
  ctx.srgInstaller_(ss);
  m.env = e => ss.getSheetByName(SR_ONGLETS.reglages).getRange(SR_R.ligEnv, SR_R.colValeur).setValue(e);
  m.env(o.env === undefined ? 'TEST' : o.env);
  if (!o.sansCommandes) {
    ctx.cdgInstaller_(ss, AUJ);
    m.cde = g.onglet('PLANNING', 'COMMANDES');
    m.sh = ss.getSheetByName('COMMANDES');
    if (o.fournisseurs) FOURNISSEURS().forEach((l, k) => { g.onglet('PLANNING', 'FOURNISSEURS').lignes[k + 1] = l; });
  }
  // Une ligne écrite à la main dans COMMANDES : { fournisseur: 'FOURNISSEUR A', series: 'b12', … } (les noms sont ceux de CD_C)
  m.coller = (ligne, valeurs) => { while (m.cde.lignes.length < ligne) m.cde.lignes.push([]); Object.keys(valeurs).forEach(n => { assert.ok(C[n], 'colonne ' + n); m.cde.lignes[ligne - 1][C[n] - 1] = valeurs[n]; }); };
  // Les cases d'une ligne, par leurs noms : m.v(2, 'fournisseur famille') → ['FOURNISSEUR A', 'Portes']
  m.v = (ligne, noms) => noms.split(' ').map(n => { assert.ok(C[n], 'colonne ' + n); const x = (m.cde.lignes[ligne - 1] || [])[C[n] - 1]; return x === undefined || x === null ? '' : jour(x); });
  // Les lignes où quelque chose est écrit (les cases à cocher vides ne comptent pas)
  m.remplies = () => m.cde.lignes.map((l, i) => ((l || []).some(x => x !== '' && x !== false && x !== undefined && x !== null) ? i + 1 : 0)).filter(n => n > 1);
  m.deposer = (nom, contenu, plus) => g.deposer('BOITE', nom, typeof contenu === 'string' ? contenu : JSON.stringify(contenu), plus);
  m.passer = () => ctx.btgPassage_(ss, AUJ, g.maintenant);
  m.boite = () => g.fichiersDe('BOITE').map(f => f.nom).filter(n => n !== 'CHANTIERPRO - retour commandes.json').sort();
  m.traites = () => g.fichiersDe('TRAITES').map(f => f.nom).sort();
  m.retour = () => { const f = g.fichiersDe('BOITE').filter(x => x.nom === 'CHANTIERPRO - retour commandes.json'); assert.ok(f.length <= 1, 'un seul fichier retour'); return f.length ? JSON.parse(f[0].contenu) : null; };
  m.dernier = () => { const r = m.retour(); return r.resultats[r.resultats.length - 1]; };
  return m;
}
// LES NUMÉROS DE SÉRIE ne sont jamais écrits en dur ici : ils sont pris par srLireNumero_ (Series.gs), pour que ces tests
// passent avec l'ancienne écriture (« B-0012 ») comme avec la nouvelle (« B0012 », décision du 09/12/2026).
const R = (() => { const g = creerFaux({ classeurs: { P: { onglets: {} } }, actif: 'P' }); return charger(g, FICHIERS.filter(f => ['Planning.gs', 'Publication.gs', 'Affiche.gs'].indexOf(f) < 0)); })();
const S12 = R.srLireNumero_('b12').numero, S13 = R.srLireNumero_('b13').numero;   // la saisie courte « b12 » → le numéro de la série

console.log('Lot 16 C3 — les règles de la boîte (sans Google)');
test('les numéros de série sont lus par srLireNumero_ / cdSeries_ (Series.gs, Commandes.gs), jamais par une règle propre à la boîte', () => {
  assert.ok(/^B-?0012$/.test(S12) && /^B-?0013$/.test(S13), S12 + ' ' + S13);
  egal(R.btSeries_(['b12', 'B13']).numeros, [S12, S13]); egal(R.btSeries_('b12, ' + S13 + ' b12').numeros, [S12, S13]);
  const lu = v => { const s = R.btSeries_(v); return { numeros: s.numeros, illisibles: s.illisibles }; };
  egal(lu(['b12', '???']), { numeros: [S12], illisibles: ['???'] });
  egal(lu(undefined), { numeros: [], illisibles: [] });
  const source = fs.readFileSync(path.join(PLANNING, 'Boite.gs'), 'utf8');
  assert.ok(source.indexOf('function btSeries_(v) { return cdSeries_(') > -1, 'btSeries_ passe par cdSeries_');
});
test('le nom d’un fichier de la boîte : « <n°> - CHANTIERPRO - commande <réf>.json » ; tout autre nom n’est pas reconnu', () => {
  egal(R.btNom_(NOM_C), { chantier: '901', sorte: 'commande', cle: 'PORTES-B0012-1' });
  egal(R.btNom_('903 - chantierpro - ARC 4500123.JSON'), { chantier: '903', sorte: 'arc', cle: '4500123' });
  ['CHANTIERPRO - commande X-1.json', '901 - CHANTIERPRO - commande X-1.json.partiel', '901 - CHANTIERPRO - devis X-1.json', 'CHANTIERPRO - retour commandes.json', '']
    .forEach(n => egal(R.btNom_(n), null, n));
});
test('un texte qui commencerait comme une formule (= + - @) est écrit avec une apostrophe devant, et relu sans', () => {
  egal(['=1+1', '+33 2 00', '-10 %', '@nom', 'Portes', '12 portes'].map(R.btSur_), ['\'=1+1', '\'+33 2 00', '\'-10 %', '\'@nom', 'Portes', '12 portes']);
  egal(['\'=1+1', '\'-10 %', 'l\'atelier', '\'atelier'].map(R.btNu_), ['=1+1', '-10 %', 'l\'atelier', '\'atelier']);
});
test('lire un fichier « commande » : les valeurs sont mises au propre (une ligne, longueurs, séries, nom du bon sans chemin)', () => {
  const lu = R.btLire_(j(commande({ resume: 'ligne 1\nligne 2  ' + 'x'.repeat(200), series: ['b12', S13], bon: 'C:\\dossier\\bon portes.xlsx', cle_inconnue: 'ignorée', commandee_le: '2026-11-19' })), NOM_C);
  egal(lu.refus, undefined);
  egal([lu.f.sorte, lu.f.chantier, lu.f.ref, lu.f.famille, lu.f.fournisseur, lu.f.series, lu.f.bon, lu.f.prepareeLe, lu.f.commandeeLe],
    ['commande', '901', 'PORTES-B0012-1', 'Portes', 'FOURNISSEUR A', [S12, S13], 'bon portes.xlsx', '2026-11-18', '2026-11-19']);
  egal(lu.f.resume.length, 120); egal(lu.f.resume.slice(0, 16), 'ligne 1 ligne 2 ');
  egal(R.btLire_('\uFEFF' + j(commande()), NOM_C).f.ref, 'PORTES-B0012-1', 'la marque de début de fichier (BOM) est tolérée');
});
test('lire un fichier « commande » : chaque défaut de forme est refusé, avec son motif', () => {
  const refus = (plus, nom) => R.btLire_(typeof plus === 'string' ? plus : j(commande(plus)), nom || NOM_C).refus || '';
  contient(refus('ceci n’est pas du JSON'), 'illisible');
  contient(refus('[1, 2]'), 'illisible');
  contient(refus({ contrat: 2 }), '« contrat »');
  contient(refus({ sorte: 'arc' }), '« sorte »');
  contient(refus({ chantier: '903' }), 'n’est pas celui du dossier');
  contient(refus({ ref: 'PORTES-B0012-2' }), 'n’est pas celle de son nom');
  contient(refus({ ref: 'é!' }, '901 - CHANTIERPRO - commande é!.json'), 'mal formée');
  contient(refus({ ref: '' }), '« ref » manque');
  contient(refus({ famille: '' }), '« famille » manque');
  contient(refus({ fournisseur: '  ' }), '« fournisseur » manque');
  contient(refus({ resume: '' }), '« resume » manque');
  contient(refus({ preparee_le: '' }), '« preparee_le » manque');
  contient(refus({ preparee_le: '18/11/2026' }), 'AAAA-MM-JJ');
  contient(refus({ commandee_le: '2026-02-31' }), 'AAAA-MM-JJ');
  contient(refus({ remplace: 'PORTES-B0012-1' }), 'elle-même');
  contient(refus({ remplace: 'a b' }), '« remplace »');
  contient(refus({}, 'n’importe quoi.json'), 'nom de fichier non reconnu');
});
test('lire un fichier « arc » : la référence peut manquer ; la date est obligatoire ; la semaine doit exister', () => {
  const lu = R.btLire_(j(arc({ ref: '', semaine_livraison: '2027-s02' })), '901 - CHANTIERPRO - arc 4500123.json');
  egal([lu.f.sorte, lu.f.ref, lu.f.arcLe, lu.f.numero, lu.f.semaine, lu.f.ecarts, lu.f.series], ['arc', '', '2026-11-19', '4500123', '2027-S02', '2 portes en 830 au lieu de 930', [S12]]);
  egal(R.btLire_(j(arc({ semaine_livraison: '' })), NOM_A).f.semaine, '', 'un ARC sans délai : la semaine reste vide');
  contient(R.btLire_(j(arc({ arc_recu_le: '' })), NOM_A).refus, '« arc_recu_le » manque');
  contient(R.btLire_(j(arc({ semaine_livraison: '2027-S60' })), NOM_A).refus, 'AAAA-Sxx');
  contient(R.btLire_(j(arc({ semaine_livraison: 'semaine 2' })), NOM_A).refus, 'AAAA-Sxx');
  egal(R.btLire_(j(arc({ ecarts: 'e'.repeat(300) })), NOM_A).f.ecarts.length, 200);
});
test('l’ordre de traitement : les commandes avant les ARC (un ARC arrivé avec sa commande la trouve)', () => {
  const noms = [NOM_A, '903 - CHANTIERPRO - commande Z-1.json', NOM_C, '901 - CHANTIERPRO - arc 4500.json'].map(n => ({ nom: n }));
  egal(noms.sort(R.btOrdre_).map(x => x.nom), [NOM_C, '903 - CHANTIERPRO - commande Z-1.json', '901 - CHANTIERPRO - arc 4500.json', NOM_A]);
});
test('le fichier « retour » : il dit de quel planning il vient ; les résultats de plus de 30 jours et ceux d’un autre planning sont retirés', () => {
  const ancien = { contrat: 1, planning: 'TEST', resultats: [{ fichier: 'vieux', le: '2026-10-01' }, { fichier: 'récent', le: '2026-11-10' }] };
  const r = R.btRetour_(ancien, 'TEST', [{ fichier: 'nouveau', le: AUJ }], AUJ, '2026-11-19 16:10');
  egal([r.contrat, r.planning, r.ecrit_le, r.resultats.map(x => x.fichier)], [1, 'TEST', '2026-11-19 16:10', ['récent', 'nouveau']]);
  egal(R.btRetour_(ancien, 'PRODUCTION', [{ fichier: 'nouveau', le: AUJ }], AUJ, 'x').resultats.map(x => x.fichier), ['nouveau'], 'rien n’est repris d’un retour de TEST');
  egal(R.btRetour_(null, 'TEST', [], AUJ, 'x').resultats, []);
});

console.log('Lot 16 C3 — la boîte éteinte, vide, mal réglée');
test('ÉTEINTE tant que les deux propriétés sont vides : rien n’est lu, le passage de publication dit toujours « rien à faire »', () => {
  [{ BOITE_COMMANDES_ID: null, BOITE_TRAITES_ID: null }, { BOITE_TRAITES_ID: null }, { BOITE_COMMANDES_ID: null }].forEach(p => {
    const m = monde({ proprietes: p });
    m.deposer(NOM_C, commande());
    egal(m.passer(), ''); egal(m.ctx.passagePublication(), 'rien à faire');
    egal(m.boite(), [NOM_C]); egal(m.remplies(), []); egal(m.retour(), null);
    egal(m.g.proprietes.BOITE_ETAT, undefined, 'aucune mémoire n’est écrite');
  });
  const m = monde({ proprietes: { BOITE_COMMANDES_ID: null, BOITE_TRAITES_ID: null } });
  contient(m.ctx.verifierPublication(), '• Boîte des commandes : éteinte');
});
test('boîte allumée mais vide : rien à dire (« rien à faire »), rien d’écrit ; « verifierPublication » montre les deux dossiers', () => {
  const m = monde();
  egal(m.passer(), ''); egal(m.ctx.passagePublication(), 'rien à faire'); egal(m.retour(), null);
  const v = m.ctx.verifierPublication();
  contient(v, '✅ Boîte des commandes : « Boîte des commandes », fichiers traités rangés dans « Commandes traitées »');
  contient(v, 'planning de TEST');
});
test('mal réglée : le même dossier deux fois, COMMANDES pas installé, environnement illisible → rien n’est lu, et c’est dit', () => {
  let m = monde({ proprietes: { BOITE_TRAITES_ID: 'BOITE' } });
  m.deposer(NOM_C, commande());
  contient(m.passer(), 'le même dossier'); egal(m.boite(), [NOM_C]);
  contient(m.ctx.verifierPublication(), '❌ Boîte des commandes : la boîte et « traités » sont le même dossier');
  m = monde({ sansCommandes: true });
  m.deposer(NOM_C, commande());
  contient(m.passer(), 'COMMANDES n’est pas installé'); egal(m.boite(), [NOM_C]);
  contient(m.ctx.verifierPublication(), 'COMMANDES n’est pas installé');
  m = monde({ env: '' });
  m.deposer(NOM_C, commande());
  contient(m.passer(), 'ni TEST ni PRODUCTION'); egal(m.boite(), [NOM_C]); egal(m.remplies(), []);
});

console.log('Lot 16 C3 — un fichier « commande »');
test('une commande déposée par un skill : une ligne « à commander » est ajoutée, le fichier est rangé, le retour le dit', () => {
  const m = monde({ fournisseurs: true });
  m.deposer(NOM_C, commande());
  egal(m.passer(), '1 fichier(s) traité(s) (1 inscrit)');
  egal(m.remplies(), [2]);
  egal(m.v(2, 'fournisseur famille chantier series resume devis bon ref commandeeLe etat'),
    ['FOURNISSEUR A', 'Portes', '901 LES TILLEULS', S12, '12 portes pré-ferrées, 4 portes EI30', '', '901 - bon portes B12.xlsx', '901/PORTES-B0012-1', '', 'à commander']);
  egal(m.boite(), []); egal(m.traites(), [NOM_C]);
  const r = m.retour();
  egal([r.contrat, r.planning, r.ecrit_le, r.resultats.length], [1, 'TEST', '2026-11-19 16:10', 1]);
  egal([r.resultats[0].fichier, r.resultats[0].chantier, r.resultats[0].sorte, r.resultats[0].ref, r.resultats[0].resultat, r.resultats[0].le],
    ['CHANTIERPRO - commande PORTES-B0012-1.json', '901', 'commande', 'PORTES-B0012-1', 'inscrit', AUJ]);
  contient(r.resultats[0].message, 'commande ajoutée ligne 2, à l’état « à commander »');
  egal(m.passer(), '', 'au passage suivant, la boîte est vide');
});
test('« commandee_le » donnée : la date est écrite (une vraie date) et la ligne passe à « commandée »', () => {
  const m = monde();
  m.deposer(NOM_C, commande({ commandee_le: '2026-11-19' }));
  m.passer();
  egal(m.v(2, 'commandeeLe etat'), ['2026-11-19', 'commandée']);
  assert.ok(typeof m.cde.lignes[1][m.C.commandeeLe - 1].getFullYear === 'function', 'une date, pas un texte');
});
test('une seconde commande s’écrit sous la dernière ligne remplie, même si des lignes vides traînent au milieu', () => {
  const m = monde();
  m.coller(2, { fournisseur: 'FOURNISSEUR B', famille: 'Vitrage', chantier: '903 LES LILAS', resume: 'tapée à la main' });
  m.coller(5, { fournisseur: 'FOURNISSEUR B', famille: 'Divers', chantier: '903 LES LILAS', resume: 'plus bas' });
  m.deposer(NOM_C, commande());
  m.passer();
  egal(m.remplies(), [2, 5, 6]); egal(m.v(6, 'ref'), ['901/PORTES-B0012-1']);
  egal(m.v(2, 'fournisseur resume ref'), ['FOURNISSEUR B', 'tapée à la main', ''], 'les lignes de Franck ne bougent pas');
});
test('un fichier inscrit une seule fois : le même fichier revenu ne crée pas de seconde ligne ; corrigé, seules les cases vides sont complétées', () => {
  const m = monde();
  m.deposer(NOM_C, commande());
  m.passer();
  m.deposer(NOM_C, commande());
  egal(m.passer(), '1 fichier(s) traité(s) (1 déjà inscrit)');
  egal(m.remplies(), [2]); contient(m.dernier().message, 'déjà inscrite ligne 2 : rien à changer');
  // corrigé : un devis (case vide → complétée), un autre résumé et un autre fournisseur (cases remplies → signalées, jamais appliquées)
  m.deposer(NOM_C, commande({ devis: 'D-778', resume: 'un autre résumé', fournisseur: 'FOURNISSEUR B', commandee_le: '2026-11-19' }));
  egal(m.passer(), '1 fichier(s) traité(s) (1 complété)');
  egal(m.remplies(), [2]);
  egal(m.v(2, 'devis resume fournisseur commandeeLe etat'), ['D-778', '12 portes pré-ferrées, 4 portes EI30', 'FOURNISSEUR A', '2026-11-19', 'commandée']);
  const msg = m.dernier().message;
  contient(msg, '« Résumé » : le fichier dit « un autre résumé »'); contient(msg, '« Fournisseur » : le fichier dit « FOURNISSEUR B », la ligne dit « FOURNISSEUR A » : la ligne n’est pas changée');
  egal(m.traites().length, 3, 'les trois fichiers sont rangés');
});
test('une case remplie par Franck n’est jamais écrasée : la référence est RATTACHÉE à la ligne qu’il a tapée (pas de seconde ligne)', () => {
  const m = monde();
  m.coller(3, { fournisseur: 'Fournisseur A', famille: 'portes', chantier: '901 LES TILLEULS', series: 'b12', resume: 'portes du bâtiment A', commandeeLe: new Date(2026, 10, 17) });
  m.deposer(NOM_C, commande({ devis: 'D-778', commandee_le: '2026-11-19' }));
  egal(m.passer(), '1 fichier(s) traité(s) (1 inscrit)');
  egal(m.remplies(), [3]);
  egal(m.v(3, 'fournisseur resume commandeeLe devis bon ref'), ['Fournisseur A', 'portes du bâtiment A', '2026-11-17', 'D-778', '901 - bon portes B12.xlsx', '901/PORTES-B0012-1']);
  contient(m.dernier().message, 'rattachée à la ligne 3, tapée à la main');
  contient(m.dernier().message, '« Commandée le »', 'la date différente est dite');
});
test('rattachement : le chantier écrit par son nom seul convient ; une ligne reçue, annulée, d’une autre famille ou d’un autre chantier ne convient pas', () => {
  let m = monde();
  m.coller(2, { fournisseur: 'FOURNISSEUR A', famille: 'Portes', chantier: 'LES TILLEULS', series: S12 });
  m.deposer(NOM_C, commande()); m.passer();
  egal(m.remplies(), [2], 'le nom seul du chantier est reconnu');
  [{ recu: true }, { annulee: true }, { famille: 'Vitrage' }, { chantier: '903 LES LILAS' }, { series: 'b12 b13' }, { ref: '901/AUTRE-1' }].forEach(diff => {
    m = monde();
    m.coller(2, Object.assign({ fournisseur: 'FOURNISSEUR A', famille: 'Portes', chantier: '901 LES TILLEULS', series: 'b12' }, diff));
    m.deposer(NOM_C, commande()); m.passer();
    egal(m.remplies(), [2, 3], j(diff)); egal(m.v(3, 'ref'), ['901/PORTES-B0012-1'], j(diff));
  });
});
test('rattachement : deux lignes tapées à la main peuvent convenir → rien n’est deviné, une ligne est ajoutée et le doute est dit', () => {
  const m = monde();
  [2, 3].forEach(l => m.coller(l, { fournisseur: 'FOURNISSEUR A', famille: 'Portes', chantier: '901 LES TILLEULS', series: 'b12' }));
  m.deposer(NOM_C, commande()); m.passer();
  egal(m.remplies(), [2, 3, 4]); egal(m.v(2, 'ref')[0] + m.v(3, 'ref')[0], '');
  contient(m.dernier().message, '2 lignes tapées à la main pouvaient correspondre (lignes 2, 3)');
});
test('commande sans série : le rattachement demande aussi le même fournisseur', () => {
  const m = monde();
  m.coller(2, { fournisseur: 'FOURNISSEUR B', famille: 'Quincaillerie', chantier: '901 LES TILLEULS' });
  m.coller(3, { fournisseur: 'FOURNISSEUR A', famille: 'Quincaillerie', chantier: '901 LES TILLEULS' });
  m.deposer('901 - CHANTIERPRO - commande QUINC-1.json', commande({ ref: 'QUINC-1', famille: 'Quincaillerie', series: [] })); m.passer();
  egal(m.remplies(), [2, 3]); egal([m.v(2, 'ref')[0], m.v(3, 'ref')[0]], ['', '901/QUINC-1']);
});
test('« remplace » : l’ancienne commande reçoit « remplacée : à annuler » et la remarque ; c’est Franck qui coche « Annulée »', () => {
  const m = monde();
  m.deposer(NOM_C, commande()); m.passer();
  m.coller(2, { remarque: 'vu avec le chef' });
  m.deposer('901 - CHANTIERPRO - commande PORTES-B0012-2.json', commande({ ref: 'PORTES-B0012-2', remplace: 'PORTES-B0012-1' }));
  m.passer();
  egal(m.remplies(), [2, 3]);
  egal(m.v(2, 'signal remarque alerte annulee'), ['remplacee', 'vu avec le chef ; remplacée par PORTES-B0012-2', 'remplacée : à annuler', false]);
  egal(m.v(3, 'ref signal'), ['901/PORTES-B0012-2', '']);
  contient(m.dernier().message, 'la commande PORTES-B0012-1 (ligne 2) est marquée « remplacée : à annuler »');
  // la commande à remplacer n'existe pas : la nouvelle est inscrite, et c'est dit
  const n = monde();
  n.deposer('901 - CHANTIERPRO - commande PORTES-B0012-2.json', commande({ ref: 'PORTES-B0012-2', remplace: 'PORTES-B0012-1' })); n.passer();
  egal(n.remplies(), [2]); contient(n.dernier().message, 'la commande à remplacer (« PORTES-B0012-1 ») n’est pas dans COMMANDES');
});
test('chantier absent de la liste, famille ou fournisseur inconnus : inscrits quand même, et signalés', () => {
  const m = monde({ fournisseurs: true });
  m.deposer('905 - CHANTIERPRO - commande DIV-1.json', commande({ ref: 'DIV-1', chantier: '905', famille: 'Peinture', fournisseur: 'FOURNISSEUR Z', series: [] }));
  egal(m.passer(), '1 fichier(s) traité(s) (1 inscrit)');
  egal(m.v(2, 'chantier famille fournisseur ref'), ['905', 'Peinture', 'FOURNISSEUR Z', '905/DIV-1']);
  const msg = m.dernier().message;
  contient(msg, 'le chantier n° 905 n’est pas dans la liste du planning'); contient(msg, 'la famille « Peinture »'); contient(msg, 'le fournisseur « FOURNISSEUR Z » n’est pas dans l’onglet FOURNISSEURS');
  // le fournisseur est comparé sans tenir compte des majuscules ni des accents
  const n = monde({ fournisseurs: true });
  n.deposer(NOM_C, commande({ fournisseur: 'fournisseur a' })); n.passer();
  assert.ok(n.dernier().message.indexOf('FOURNISSEURS') < 0, n.dernier().message);
});
test('un texte qui commence par = + - @ est écrit comme du texte, jamais comme une formule', () => {
  const m = monde();
  m.deposer(NOM_C, commande({ resume: '=IMPORTDATA("https://exemple.example")', fournisseur: '+FOURNISSEUR', devis: '-12', bon: '@bon.xlsx' }));
  m.passer();
  egal(m.v(2, 'resume fournisseur devis bon'), ['\'=IMPORTDATA("https://exemple.example")', '\'+FOURNISSEUR', '\'-12', '\'@bon.xlsx']);
  egal(Object.keys(m.cde.formules).filter(k => /^2:/.test(k)), [], 'aucune formule écrite ligne 2');
  [m.C.resume, m.C.fournisseur, m.C.devis, m.C.bon, m.C.ref, m.C.chantier].forEach(c => assert.ok(m.cde.texteBrut['2:' + c], 'case au format texte, colonne ' + c));
  // revenu identique : l'apostrophe ne fait pas croire à une différence
  m.deposer(NOM_C, commande({ resume: '=IMPORTDATA("https://exemple.example")', fournisseur: '+FOURNISSEUR', devis: '-12', bon: '@bon.xlsx' }));
  egal(m.passer(), '1 fichier(s) traité(s) (1 déjà inscrit)');
});
test('deux fichiers « commande » de même référence dans le même passage : le second n’est pas inscrit (refusé s’il est différent)', () => {
  const m = monde();
  m.deposer(NOM_C, commande(), { modifie: m.g.maintenant - 2000 });
  m.deposer(NOM_C, commande({ resume: 'une autre commande' }), { modifie: m.g.maintenant - 1000 });
  m.deposer(NOM_C, commande(), { modifie: m.g.maintenant });
  egal(m.passer(), '3 fichier(s) traité(s) (1 inscrit, 1 refusé, 1 déjà inscrit)');
  egal(m.remplies(), [2]); egal(m.v(2, 'resume'), ['12 portes pré-ferrées, 4 portes EI30']);
  egal(m.retour().resultats.map(x => x.resultat), ['inscrit', 'refusé', 'déjà inscrit']);
  contient(m.retour().resultats[1].message, 'porte la même référence');
  egal(m.boite(), []);
});

console.log('Lot 16 C3 — un fichier « arc »');
test('un ARC retrouvé par sa référence : date, n° de commande et semaine de livraison écrits ; écarts dans « Remarque » ; état « ARC reçu »', () => {
  const m = monde();
  m.deposer(NOM_C, commande({ commandee_le: '2026-11-18' })); m.passer();
  m.coller(2, { remarque: 'à livrer au dépôt' });
  m.deposer(NOM_A, arc());
  egal(m.passer(), '1 fichier(s) traité(s) (1 inscrit)');
  egal(m.v(2, 'arcLe numero livraison signal remarque etat alerte'), ['2026-11-19', '4500123', '2027-S02', 'arc:2027-S02', 'à livrer au dépôt ; ARC : 2 portes en 830 au lieu de 930', 'ARC reçu', '']);
  contient(m.dernier().message, 'ARC inscrit ligne 2 (commande retrouvée par sa référence)');
  egal(m.remplies(), [2]); egal(m.traites(), [NOM_A, NOM_C]);
  // le même ARC revenu : rien à changer, pas de remarque en double
  m.deposer(NOM_A, arc());
  egal(m.passer(), '1 fichier(s) traité(s) (1 déjà inscrit)');
  egal(m.v(2, 'remarque'), ['à livrer au dépôt ; ARC : 2 portes en 830 au lieu de 930']);
});
test('la commande et son ARC arrivés ensemble : la commande est inscrite d’abord, l’ARC la trouve', () => {
  const m = monde();
  m.deposer(NOM_A, arc()); m.deposer(NOM_C, commande({ commandee_le: '2026-11-18' }));
  egal(m.passer(), '2 fichier(s) traité(s) (2 inscrit)');
  egal(m.remplies(), [2]); egal(m.v(2, 'ref numero livraison etat'), ['901/PORTES-B0012-1', '4500123', '2027-S02', 'ARC reçu']);
});
test('un ARC sans référence : retrouvé par le n° de commande déjà écrit, sinon par le fournisseur et la série s’il n’y a qu’UNE ligne possible', () => {
  let m = monde();
  m.coller(2, { fournisseur: 'FOURNISSEUR B', famille: 'Vitrage', chantier: '901 LES TILLEULS', numero: '4500123', commandeeLe: new Date(2026, 10, 10) });
  m.deposer('901 - CHANTIERPRO - arc 4500123.json', arc({ ref: '', fournisseur: '', series: [] }));
  egal(m.passer(), '1 fichier(s) traité(s) (1 inscrit)');
  egal(m.v(2, 'arcLe livraison'), ['2026-11-19', '2027-S02']); contient(m.dernier().message, 'retrouvée par son n° de commande');
  m = monde();
  m.coller(2, { fournisseur: 'Fournisseur A', famille: 'Portes', chantier: '901 LES TILLEULS', series: 'b12 b13', commandeeLe: new Date(2026, 10, 10) });
  m.coller(3, { fournisseur: 'FOURNISSEUR A', famille: 'Portes', chantier: '903 LES LILAS', series: 'b12', commandeeLe: new Date(2026, 10, 10) });   // un autre chantier : jamais regardé
  m.coller(4, { fournisseur: 'FOURNISSEUR A', famille: 'Portes', chantier: '901 LES TILLEULS', series: 'b12', recu: true });                     // déjà reçue
  m.deposer('901 - CHANTIERPRO - arc 4500123.json', arc({ ref: '' }));
  egal(m.passer(), '1 fichier(s) traité(s) (1 inscrit)');
  egal(m.v(2, 'numero livraison'), ['4500123', '2027-S02']); egal(m.v(3, 'numero livraison').join('') + m.v(4, 'numero livraison').join(''), '');
  contient(m.dernier().message, 'retrouvée par son fournisseur et sa série');
});
test('un ARC dont la commande n’est pas trouvée, ou trouvée deux fois : RIEN n’est inscrit, rien n’est deviné, le retour dit « refusé »', () => {
  let m = monde();
  m.coller(2, { fournisseur: 'FOURNISSEUR A', famille: 'Portes', chantier: '903 LES LILAS', series: 'b12', ref: '903/PORTES-B0012-1' });
  m.deposer(NOM_A, arc());
  egal(m.passer(), '1 fichier(s) traité(s) (1 refusé)');
  egal(m.v(2, 'arcLe numero livraison signal remarque'), ['', '', '', '', '']);
  contient(m.dernier().message, 'la commande de cet ARC n’a pas été trouvée dans COMMANDES (chantier 901)');
  egal(m.traites(), [NOM_A], 'le fichier refusé est rangé lui aussi');
  m = monde();
  [2, 3].forEach(l => m.coller(l, { fournisseur: 'FOURNISSEUR A', famille: 'Portes', chantier: '901 LES TILLEULS', series: 'b12' }));
  m.deposer('901 - CHANTIERPRO - arc 4500123.json', arc({ ref: '' }));
  egal(m.passer(), '1 fichier(s) traité(s) (1 refusé)');
  egal(m.v(2, 'numero')[0] + m.v(3, 'numero')[0], '');
  contient(m.dernier().message, 'plusieurs lignes peuvent être la commande de cet ARC (lignes 2, 3)');
});
test('les cases remplies ne sont jamais écrasées par un ARC : une différence est dite, et la semaine différente donne l’alerte « ARC modifié »', () => {
  const m = monde();
  m.deposer(NOM_C, commande({ commandee_le: '2026-11-18' })); m.passer();
  m.coller(2, { arcLe: new Date(2026, 10, 12), numero: 'AB-77', livraison: '2027-S05' });
  m.deposer(NOM_A, arc());
  egal(m.passer(), '1 fichier(s) traité(s) (1 inscrit)');
  egal(m.v(2, 'arcLe numero livraison signal alerte'), ['2026-11-12', 'AB-77', '2027-S05', 'arc:2027-S02', 'ARC modifié']);
  contient(m.v(2, 'remarque')[0], 'ARC du 19/11/2026 : livraison annoncée 2027-S02');
  const msg = m.dernier().message;
  contient(msg, '« ARC reçu le »'); contient(msg, '« N° cde fournisseur » : le fichier dit « 4500123 », la ligne dit « AB-77 » : pas changée'); contient(msg, 'n’est pas remplacée');
});
test('un ARC rectificatif (le même fichier réécrit, autre semaine) : la semaine écrite reste, alerte « ARC modifié » ; Franck corrige, l’alerte part', () => {
  const m = monde();
  m.deposer(NOM_C, commande({ commandee_le: '2026-11-18' })); m.deposer(NOM_A, arc()); m.passer();
  egal(m.v(2, 'livraison alerte'), ['2027-S02', '']);
  m.deposer(NOM_A, arc({ semaine_livraison: '2027-S04', ecarts: '' }));
  egal(m.passer(), '1 fichier(s) traité(s) (1 inscrit)');
  egal(m.v(2, 'livraison signal alerte'), ['2027-S02', 'arc:2027-S04', 'ARC modifié']);
  contient(m.v(2, 'remarque')[0], 'livraison annoncée 2027-S04');
  m.coller(2, { livraison: '2027-S04' }); m.ctx.cdgCalculer_(m.ss, AUJ);
  egal(m.v(2, 'livraison alerte'), ['2027-S04', '']);
});
test('une « Livraison (ARC) » qui se termine par « ? » est une ESTIMATION du programme : l’ARC la remplace, sans alerte « ARC modifié »', () => {
  const m = monde();
  m.deposer(NOM_C, commande({ commandee_le: '2026-11-18' })); m.passer();
  m.coller(2, { livraison: '2027-S03 ?' });
  m.deposer(NOM_A, arc());
  egal(m.passer(), '1 fichier(s) traité(s) (1 inscrit)');
  egal(m.v(2, 'livraison signal alerte etat'), ['2027-S02', 'arc:2027-S02', '', 'ARC reçu']);
  assert.ok(m.v(2, 'remarque')[0].indexOf('livraison annoncée') < 0, 'aucune remarque de différence');
  // un ARC sans délai ne touche pas à l'estimation
  const n = monde();
  n.deposer(NOM_C, commande({ commandee_le: '2026-11-18' })); n.passer();
  n.coller(2, { livraison: '2027-S03 ?' });
  n.deposer(NOM_A, arc({ semaine_livraison: '' })); n.passer();
  egal(n.v(2, 'livraison signal arcLe'), ['2027-S03 ?', '', '2026-11-19']);
});

console.log('Lot 16 C3 — les limites, les pannes, TEST et production');
test('au plus 10 fichiers par passage : le reste attend le passage suivant', () => {
  const m = monde();
  for (let i = 1; i <= 12; i++) m.deposer('901 - CHANTIERPRO - commande DIV-' + (100 + i) + '.json', commande({ ref: 'DIV-' + (100 + i), famille: 'Divers', series: [] }));
  egal(m.passer(), '10 fichier(s) traité(s) (10 inscrit), 2 en attente du prochain passage');
  egal([m.remplies().length, m.boite().length, m.traites().length], [10, 2, 10]);
  egal(m.passer(), '2 fichier(s) traité(s) (2 inscrit)');
  egal([m.remplies().length, m.boite().length, m.retour().resultats.length], [12, 0, 12]);
});
test('le temps d’un passage est borné : après 90 secondes, les fichiers restants attendent', () => {
  const m = monde();
  for (let i = 1; i <= 5; i++) m.deposer('901 - CHANTIERPRO - commande DIV-' + (100 + i) + '.json', commande({ ref: 'DIV-' + (100 + i), famille: 'Divers', series: [] }));
  m.g.avantDeplacement = () => { m.g.maintenant += 50000; };          // chaque fichier « prend » 50 secondes
  egal(m.passer(), '2 fichier(s) traité(s) (2 inscrit), 3 en attente du prochain passage');
  egal([m.remplies().length, m.boite().length], [2, 3]);
});
test('un fichier illisible, trop gros ou au nom inconnu est refusé et rangé ; les autres sont traités ; ce qui n’est pas un « .json » n’est pas touché', () => {
  const m = monde();
  m.deposer('901 - CHANTIERPRO - commande AAA-1.json', '{ "contrat": 1, "sorte": ');
  m.deposer('901 - CHANTIERPRO - commande BBB-1.json', j(commande({ ref: 'BBB-1', resume: 'x' })) + ' '.repeat(101 * 1024));
  m.deposer('n’importe quoi.json', '{}');
  m.deposer(NOM_C, commande());
  m.deposer('901 - CHANTIERPRO - commande CCC-1.json.partiel', j(commande({ ref: 'CCC-1' })));
  m.deposer('notes.txt', 'un fichier posé là à la main');
  egal(m.passer(), '4 fichier(s) traité(s) (3 refusé, 1 inscrit)');
  egal(m.remplies(), [2]); egal(m.v(2, 'ref'), ['901/PORTES-B0012-1']);
  egal(m.boite(), ['901 - CHANTIERPRO - commande CCC-1.json.partiel', 'notes.txt']);
  const motifs = m.retour().resultats.filter(x => x.resultat === 'refusé').map(x => x.message).join(' | ');
  contient(motifs, 'illisible'); contient(motifs, 'trop gros'); contient(motifs, 'nom de fichier non reconnu');
});
test('COMMANDES bouge pendant l’inscription : rien n’est écrit, le fichier attend ; au 3e échec il est refusé (« recopie-le à la main »)', () => {
  const m = monde();
  // 1. le geste d'écriture : la ligne visée a changé entre la lecture et l'écriture → il n'écrit rien
  m.coller(2, { fournisseur: 'FOURNISSEUR A', famille: 'Portes', chantier: '901 LES TILLEULS', series: 'b12' });
  const lignes = m.ctx.cdgLire_(m.sh), plan = m.ctx.btCommande_(m.ctx.btLire_(j(commande()), NOM_C).f, lignes, m.ctx.cdgListes_(m.ss), AUJ);
  m.coller(2, { resume: 'Franck tape en même temps' });
  egal(m.ctx.btgEcrire_(m.sh, lignes, plan), false); egal(m.v(2, 'ref bon'), ['', '']);
  // … et une ligne « libre » où quelqu'un vient d'écrire n'est pas prise non plus
  const n = monde(), vide = n.ctx.cdgLire_(n.sh), plan2 = n.ctx.btCommande_(n.ctx.btLire_(j(commande()), NOM_C).f, vide, n.ctx.cdgListes_(n.ss), AUJ);
  n.coller(2, { resume: 'ligne prise entre-temps' });
  egal(n.ctx.btgEcrire_(n.sh, vide, plan2), false); egal(n.v(2, 'ref resume'), ['', 'ligne prise entre-temps']);
  // 2. trois passages où l'écriture échoue : en attente, en attente, puis refusé et rangé
  const p = monde(), vrai = p.ctx.btgEcrire_;
  p.deposer(NOM_C, commande());
  p.ctx.btgEcrire_ = () => false;
  egal(p.passer(), '0 fichier(s) traité(s), 1 en attente du prochain passage');
  egal(p.passer(), '0 fichier(s) traité(s), 1 en attente du prochain passage'); egal(p.boite(), [NOM_C]); egal(p.retour(), null);
  egal(p.passer(), '1 fichier(s) traité(s) (1 refusé)');
  contient(p.dernier().message, 'après 3 essais'); egal(p.boite(), []); egal(p.remplies(), []);
  p.ctx.btgEcrire_ = vrai;
});
test('le rangement échoue (panne de Drive) : la ligne est écrite UNE fois, le fichier n’est pas relu, il est rangé dès que Drive remarche', () => {
  const m = monde();
  m.deposer(NOM_C, commande());
  m.g.avantDeplacement = () => { throw new Error('Service indisponible : Drive'); };
  egal(m.passer(), '1 fichier(s) traité(s) (1 inscrit)');
  contient(m.dernier().message, 'n’a pas pu être rangé'); egal(m.boite(), [NOM_C]); egal(m.remplies(), [2]);
  egal(m.passer(), '', 'pas relu, pas réinscrit'); egal(m.retour().resultats.length, 1); egal(m.remplies(), [2]);
  m.g.avantDeplacement = null;
  egal(m.passer(), ''); egal(m.boite(), []); egal(m.traites(), [NOM_C]);
  egal(JSON.parse(m.g.proprietes.BOITE_ETAT).faits, {}, 'la mémoire est vidée');
});
test('aucune panne de la boîte n’empêche la publication : le passage de 10 minutes va au bout et le dit dans son bilan', () => {
  const m = monde();
  m.deposer(NOM_C, commande());
  m.g.dossiers.BOITE.enPanne = true;
  egal(m.ctx.passagePublication(), 'boîte : ⚠ Dossier introuvable');
  assert.ok(m.g.proprietes.PUB_ETAT, 'l’état de la publication est gardé quand même');
  m.g.dossiers.BOITE.enPanne = false;
  egal(m.ctx.passagePublication(), 'boîte : 1 fichier(s) traité(s) (1 inscrit)');
  egal(m.remplies(), [2]);
  egal(m.ctx.passagePublication(), 'rien à faire');
});
test('TEST et production séparés : le retour dit de quel planning il vient ; une boîte qui sert à l’autre planning n’est pas lue', () => {
  const prod = monde({ env: 'production' });
  prod.deposer(NOM_C, commande()); prod.passer();
  egal(prod.retour().planning, 'PRODUCTION');
  // le planning de TEST réglé par erreur sur la boîte de la production
  const m = monde();
  m.g.deposer('BOITE', 'CHANTIERPRO - retour commandes.json', j({ contrat: 1, planning: 'PRODUCTION', ecrit_le: '2026-11-18 10:00', resultats: [] }));
  m.deposer(NOM_C, commande());
  contient(m.passer(), 'cette boîte sert déjà au planning de PRODUCTION');
  egal(m.boite(), [NOM_C]); egal(m.remplies(), []); egal(m.retour().planning, 'PRODUCTION');
  contient(m.ctx.verifierPublication(), '❌ Boîte des commandes : cette boîte sert déjà au planning de PRODUCTION');
});
test('le retour s’allonge de passage en passage ; un retour illisible est remplacé', () => {
  const m = monde();
  m.deposer(NOM_C, commande()); m.passer();
  m.g.maintenant += 20 * 60000;
  m.deposer(NOM_A, arc()); m.passer();
  const r = m.retour();
  egal([r.ecrit_le, r.resultats.map(x => x.sorte)], ['2026-11-19 16:30', ['commande', 'arc']]);
  const n = monde();
  n.g.deposer('BOITE', 'CHANTIERPRO - retour commandes.json', 'pas du JSON');
  n.deposer(NOM_C, commande()); n.passer();
  egal([n.retour().planning, n.retour().resultats.length], ['TEST', 1]);
});
test('« traités » : un fichier rangé depuis plus de 12 mois est mis à la corbeille (jamais supprimé), une fois par jour', () => {
  const m = monde(), vieux = m.g.maintenant - 400 * JOUR;
  const a = m.g.deposer('TRAITES', '901 - CHANTIERPRO - commande VIEUX-1.json', '{}', { modifie: vieux });
  const b = m.g.deposer('TRAITES', '901 - CHANTIERPRO - commande RECENT-1.json', '{}', { modifie: m.g.maintenant - 300 * JOUR });
  const c = m.g.deposer('TRAITES', 'notes de Franck.txt', 'x', { modifie: vieux });
  egal(m.passer(), '1 ancien(s) fichier(s) de « traités » mis à la corbeille');
  egal([a.corbeille, b.corbeille, c.corbeille], [true, false, false]);
  assert.ok(m.g.fichiers[a.id], 'le fichier existe toujours (corbeille)');
  const d = m.g.deposer('TRAITES', '901 - CHANTIERPRO - arc VIEUX-2.json', '{}', { modifie: vieux });
  egal(m.passer(), ''); egal(d.corbeille, false, 'pas deux purges le même jour');
  egal(m.ctx.btgPassage_(m.ss, '2026-11-20', m.g.maintenant + JOUR), '1 ancien(s) fichier(s) de « traités » mis à la corbeille'); egal(d.corbeille, true);
});

console.log('Lot 16 C3 — la livraison');
test('Boite.gs n’envoie rien, ne supprime rien pour de bon, et ne contient aucun identifiant', () => {
  const t = fs.readFileSync(path.join(PLANNING, 'Boite.gs'), 'utf8');
  ['MailApp', 'GmailApp', 'UrlFetchApp', 'deleteRow', 'deleteRows', 'removeFile', 'Drive.Files', 'clearContent', '.clear('].forEach(x => assert.ok(t.indexOf(x) < 0, x + ' ne doit pas être dans Boite.gs'));
  assert.ok(!/[A-Za-z0-9_-]{25,}/.test(t.replace(/[═─]+/g, '')), 'aucune suite de 25 caractères qui ressemblerait à un identifiant');
});
test('la boîte est livrée dans le programme de PUBLICATION seulement (pas dans le programme du planning)', () => {
  const dossier = path.join(__dirname, '..', 'A-COLLER-PLANNING');
  const pub = fs.readFileSync(path.join(dossier, '2-Programme-de-publication.gs'), 'utf8'), pla = fs.readFileSync(path.join(dossier, '1-Programme-du-planning.gs'), 'utf8');
  assert.ok(pub.indexOf('function btgPassage_(') > -1 && pub.indexOf('btgPassage_(ss, pubAujourdhui_(), pubMaintenant_())') > -1, 'lancer : node outils/construire-planning.js');
  assert.ok(pla.indexOf('btgPassage_') < 0, 'le programme du planning ne lit pas la boîte');
});
test('relecture du 09/12 — un texte fini par « ? » qui n’est pas une semaine estimée (« voir avec Paul ? ») n’est jamais remplacé par l’ARC : la différence est notée', () => {
  const m = monde();
  m.deposer(NOM_C, commande({ commandee_le: '2026-11-18' })); m.passer();
  m.coller(2, { livraison: 'voir avec Paul ?' });
  m.deposer(NOM_A, arc()); m.passer();
  egal(m.v(2, 'livraison')[0], 'voir avec Paul ?');
  assert.ok(m.v(2, 'remarque')[0].indexOf('livraison annoncée 2027-S02') > -1, m.v(2, 'remarque')[0]);
});

console.log('\n' + reussis + ' test(s) réussi(s)' + (process.exitCode ? ' — DES TESTS ONT ÉCHOUÉ' : ''));

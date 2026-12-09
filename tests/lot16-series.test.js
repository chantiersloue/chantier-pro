// Tests du lot 16 — les séries d'atelier côté serveur de l'appli : numéro automatique sous verrou, fiche de fabrication
// « à valider », validation, annulation, « Nouvelle série », registre dans le planning (onglet SÉRIES), pannes et rattrapage.
// Tout se passe dans le faux Google : node tests/lot16-series.test.js
// Tous les noms sont inventés ; aucun vrai mail ne part.
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { creerGoogle, chargerScript } = require('./gas-harness');

const FRANCK = 'franck@loue.test', SEB = 'seb@loue.test', CHEF = 'chef@loue.test', MARC = 'marc@loue.test';
const JEUDI = new Date(2026, 10, 19, 10, 0, 0).getTime();   // jeudi 19/11/2026, semaine 47
const MINUTE = 60000, JOUR = 86400000;
const R_LOT = 'Séries d’atelier (numéro automatique, registre)';
const R_CHEF_RECOIT = 'Le chef d’atelier reçoit les fiches de fabrication validées';
const R_CHEF_VALIDE = 'Compte du chef d’atelier qui valide lui-même (son identifiant)';
const TITRES = ['N°', 'Chantier', 'Type', 'Semaine souhaitée', 'État', 'Prévu (écrit par le programme)', 'Opérateur', 'Temps', 'Matériaux (montant)',
  'Commande portes', 'Commande vitrage', 'PDF', 'Demandée par', 'Validée par', 'Faite le', 'Remarque', 'Réf. (ne pas modifier)', 'Semaines prévues (ne pas modifier)'];
const j = x => JSON.stringify(x);
const egal = (a, b, m) => assert.strictEqual(j(a), j(b), m);

// L'onglet RÉGLAGES ATELIER du planning : B2 = environnement ; ligne 6 : A = la lettre de toutes les séries (« B »), B = son libellé,
// C = le dernier numéro donné (0 au départ) ; à partir de la ligne 6 : les types (E) et leur abréviation (G). La colonne F reste vide.
// typesEnPlus : [type, ce qui est écrit en colonne F (jamais lu), abréviation] ; prefixe : ce qui est écrit en A6 (défaut : « B »)
function reglagesAtelier(env, typesEnPlus, prefixe) {
  const types = [['Huisseries', '', 'Huiss.'], ['Mobilier', '', 'Mob.'], ['Portes intérieures / blocs-portes', '', 'Portes'], ['Divers atelier', '', 'Divers']].concat(typesEnPlus || []);
  const l = [['RÉGLAGES ATELIER'], ['Environnement', env], ['Lien', ''], [], ['Préfixe', 'Libellé', 'Dernier numéro', '', 'Type', '', 'Abréviation']];
  types.forEach((t, i) => l.push(i ? ['', '', '', '', t[0], t[1], t[2]] : [prefixe === undefined ? 'B' : prefixe, 'Séries d’atelier', 0, '', t[0], t[1], t[2]]));
  return l;
}
// o.planning : false = pas de planning ; 'TEST' / 'PRODUCTION' = ce qui est écrit dans B2 de RÉGLAGES ATELIER (défaut : l'environnement du serveur)
// o.installe : false = le lot n'est pas installé ; o.allume : false = installé mais case décochée
function environnement(o = {}) {
  const proprietes = Object.assign({ DRIVE_ROOT_ID: 'RACINE', DRIVE_PLANNING_ID: 'PLANNING', HACHAGE_ITERATIONS: '200' }, o.test ? { ENVIRONNEMENT: 'TEST' } : {},
    o.planning === false ? {} : { PLANNING_SHEET_ID: 'PLAN' });
  const env = typeof o.planning === 'string' ? o.planning : (o.test ? 'TEST' : 'PRODUCTION');
  const g = creerGoogle({ nomSheet: o.test ? 'ChantierPro TEST' : 'ChantierPro', proprietes: proprietes, quota: o.quota,
    feuilles: {
      'Contacts': [['Nom', 'Role', 'Email', 'ChefEquipe', 'Destinataire', 'ConducteurDefaut', 'ChefAtelier', 'absenceNotif'],
        ['Franck ESSAI', 'Conducteur de travaux', FRANCK, 'O', 'N', 'O', 'N', 'O'],
        ['Sébastien ESSAI', 'Conducteur de travaux', SEB, 'O', 'N', 'N', 'N', 'O'],
        ['Marc ESSAI', 'Conducteur de travaux', MARC, 'O', 'N', 'N', 'N', 'N'],
        ['Chef ESSAI', 'Chef d’atelier', CHEF, 'N', 'N', 'N', 'O', 'N']],
      'Contacts notes': [['Nom', 'Email']],
      'Chantiers': [['Nom', 'Référence', 'Statut', 'Conducteur', 'N°'], ['CHANTIER TEST 1', 'LIEU 1', 'En cours', 'Sébastien ESSAI', '0501'],
        ['CHANTIER TEST 2', 'LIEU 2', 'En cours', 'Franck ESSAI', '0502'], ['CHANTIER TEST 3', 'LIEU 3', 'En cours', '', '0503']],
    },
    classeurs: o.planning === false ? {} : { PLAN: Object.assign({ 'APPLI': [['Semaine']], '2026-S48': [['S48'], [''], ['Véhicule', 'Nom']] },
      o.sansOngletSeries ? {} : { 'SÉRIES': [TITRES], 'RÉGLAGES ATELIER': reglagesAtelier(env, o.types, o.prefixe) }) } });
  g.creerElement('dossier', 'Loué Menuiserie - Chantiers', null, { id: 'RACINE' });
  g.creerElement('dossier', 'Planning', null, { id: 'PLANNING' });
  g.ctx = chargerScript(g);
  g.now = JEUDI; g.ctx.maintenant_ = () => g.now;
  g.ctx.genererCle(); g.ctx.preparerOngletsLot2();
  const u = g.feuilles['Utilisateurs'];
  u.lignes.length = 1;
  [['franck', 'Franck ESSAI', 'Admin'], ['seb', 'Sébastien ESSAI', 'Conducteur'], ['marc', 'Marc ESSAI', 'Conducteur'], ['kevin', 'Kévin ESSAI', 'Poseur'],
    ['thomas27', 'Thomas ESSAI', 'Poseur'], ['atelier1', 'Lucas ESSAI', 'Atelier'], ['chef', 'Chef ESSAI', 'Atelier']]
    .forEach(x => u.lignes.push([x[0], x[1], x[2], true, false, '', '', false, false, '']));
  g.ctx.traiterComptes();
  if (o.installe !== false) {
    const bilan = o.test ? g.ctx.installerLot16Test() : g.ctx.installerLot16Production();
    assert.ok(/installation terminée/.test(bilan), bilan);
    if (o.allume !== false) regler(g, R_LOT, true);
  }
  g.mails.length = 0;
  return g;
}
const regler = (g, nom, v) => { const l = g.feuilles['Réglages'].lignes.find(x => x[0] === nom); assert.ok(l, 'ligne « ' + nom + ' » dans Réglages'); l[1] = v; };
const etatReglage = g => String(g.feuilles['Réglages'].lignes.find(x => x[0] === R_LOT)[2]);
let numero = 0;
const idFiche = () => 'fiche-' + String(++numero).padStart(4, '0') + '-abcd';
const poster = (g, corps) => JSON.parse(g.ctx.doPost({ postData: { contents: JSON.stringify(corps) } }).contenu);
const jeton = (g, id) => g.ctx.fabriquerJeton_(id, 1);
const appel = (g, qui, action, corps) => poster(g, Object.assign({ action: action }, corps || {}, qui ? { jeton: jeton(g, qui) } : {}));
const HUISSERIES = [{ id: 1, type: 'porte', porteType: 'huisserie', rows: [{ repere: 'H1', qte: 2 }] }];
const BLOC_PORTE = [{ id: 1, type: 'porte', porteType: 'complet', rows: [{ repere: 'P1', qte: 1 }] }];
const fiche = extra => Object.assign({ type: 'fabrication', chantier: 'CHANTIER TEST 1', auteur: 'Quelqu’un', conducteur: 'Franck ESSAI', chefAtelier: 'Chef ESSAI',
  date: '19/11/2026', delai: 'Semaine S49', delaiPrecision: '', serie: '', blocs: HUISSERIES, commentaires: 'Attention au sens d’ouverture' }, extra || {});
// Comme un vrai téléphone : « rangée par » = le compte connecté (extra.saisiPar pour un téléphone prêté, ou '' pour une vieille page)
const envoyer = (g, qui, donnees, id, extra) => poster(g, Object.assign({ action: 'fiche', id: id || idFiche(), donnees: donnees || fiche() }, qui ? { jeton: jeton(g, qui), saisiPar: qui } : {}, extra || {}));
const journal = g => (g.feuilles['Séries (journal)'] ? g.feuilles['Séries (journal)'].lignes.slice(1) : []);
const registre = g => g.classeurs.PLAN.feuilles['SÉRIES'].lignes.slice(1).map(l => Array.from({ length: 18 }, (_, i) => (l[i] === undefined ? '' : l[i])));
const ecrituresHorsSeries = g => Object.keys(g.classeurs.PLAN.feuilles).filter(n => n !== 'SÉRIES' && n !== 'RÉGLAGES ATELIER').reduce((n, k) => n + (g.classeurs.PLAN.feuilles[k].ecritures || 0), 0);
const pdfs = g => g.mails.filter(m => m.opts && m.opts.attachments).map(m => m.opts.attachments[0].contenu);
const a = (g, sujet) => g.mails.filter(m => sujet.test(m.sujet)).map(m => m.to).sort();
const dossierAValider = g => Object.values(g.elements).filter(e => e.type === 'dossier' && e.nom === '_FICHES À VALIDER')[0];
const fichiersDe = (g, ref) => { const d = dossierAValider(g).enfants.filter(e => e.nom === ref)[0]; return d ? { dossier: d, noms: d.enfants.filter(e => !e.corbeille).map(e => e.nom).sort() } : null; };

let reussis = 0;
function test(nom, fn) {
  try { fn(); reussis++; console.log('  ✓ ' + nom); }
  catch (e) { console.log('  ✗ ' + nom + '\n    ' + String(e.stack || e.message).split('\n').slice(0, 8).join('\n    ')); process.exitCode = 1; }
}

console.log('Lot 16 — éteint ou pas installé : exactement comme avant');
test('pas installé : la fiche part au chef d’atelier et au conducteur choisi, avec le numéro tapé ; rien dans le planning, aucun journal', () => {
  const g = environnement({ installe: false });
  const r = envoyer(g, 'kevin', fiche({ serie: '0412' }));
  egal([r.code, r.message], ['ENREGISTRE', 'Fiche enregistrée. Envoyé à 2 destinataire(s).']);
  egal(a(g, /Fiche fabrication/), [CHEF, FRANCK]);
  assert.ok(/Série 0412/.test(g.mails[0].sujet) && pdfs(g)[0].indexOf('0412') > -1);
  egal([journal(g).length, registre(g).length, ecrituresHorsSeries(g), g.feuilles['Fabrication'].lignes[1][0]], [0, 0, 0, '0412']);
  egal(appel(g, 'seb', 'moi').data.series, { allume: false });
  egal(appel(g, 'seb', 'series').data, { allume: false });
  egal(appel(g, 'seb', 'listes').data.typesSerie, []);
  egal(appel(g, 'seb', 'serieNouvelle', { id: 'serie-0001-abcd', chantier: 'CHANTIER TEST 1', type: 'Huisseries', semaine: '2026-S49' }).code, 'INDISPONIBLE');
});
test('installé mais case décochée : comme avant ; l’installation crée trois lignes éteintes, le journal et le dossier, et se relance sans rien doubler', () => {
  const g = environnement({ allume: false });
  egal(g.feuilles['Réglages'].lignes.filter(l => [R_LOT, R_CHEF_RECOIT, R_CHEF_VALIDE].indexOf(l[0]) > -1).map(l => l[1]), [false, false, '']);
  assert.ok(g.feuilles['Séries (journal)'] && dossierAValider(g));
  const avant = j(g.feuilles['Réglages'].lignes);
  assert.ok(/déjà fait/.test(g.ctx.installerLot16Production()));
  assert.strictEqual(j(g.feuilles['Réglages'].lignes), avant);
  assert.ok(/Refusé/.test(g.ctx.installerLot16Test()), 'la fonction de TEST refuse la production');
  const r = envoyer(g, 'seb', fiche({ serie: '0413' }));
  egal([r.message, a(g, /Fiche fabrication/), journal(g).length, registre(g).length], ['Fiche enregistrée. Envoyé à 2 destinataire(s).', [CHEF, FRANCK], 0, 0]);
  g.now += 11 * MINUTE; g.ctx.traiterComptes();
  assert.ok(/^Éteint/.test(etatReglage(g)), etatReglage(g));
  egal(ecrituresHorsSeries(g) + (g.classeurs.PLAN.feuilles['SÉRIES'].ecritures || 0), 0, 'éteint : rien n’est écrit dans le planning');
});

console.log('Lot 16 — la fiche d’un conducteur : numéro tout de suite');
test('numéro donné par le serveur (celui du téléphone est ignoré), PDF et mail au conducteur du chantier et à celui qui valide, ligne « à planifier » dans le registre', () => {
  const g = environnement();
  const id = idFiche(), r = envoyer(g, 'franck', fiche({ serie: '9999' }), id);
  egal([r.code, r.message, r.data.serie], ['ENREGISTRE', 'Série B0001 : fiche enregistrée.', 'B0001']);
  egal(a(g, /Fiche fabrication — Série B0001/), [FRANCK, SEB], 'conducteur du chantier + celui qui valide ; pas le chef d’atelier (réglage éteint)');
  assert.ok(pdfs(g)[0].indexOf('B0001') > -1 && pdfs(g)[0].indexOf('9999') < 0 && pdfs(g)[0].indexOf('Type : <b') > -1);
  assert.ok(/Huisseries/.test(g.mails[0].opts.htmlBody));
  const l = journal(g)[0];
  egal([l[0], l[1], l[2], l[3], l[4], l[5], l[6], l[7], l[8], l[10], l[13], l[14], l[17]],
    [id, 'B0001', 'B', 1, 'CHANTIER TEST 1', 'Huisseries', '2026-S49', 'validée', 'franck', 'franck', 'écrit', 'fiche', 'partis']);
  assert.ok(l[12], 'identifiant du PDF rangé');
  const reg = registre(g);
  egal(reg.length, 1);
  egal([reg[0][0], reg[0][1], reg[0][2], reg[0][3], reg[0][4], reg[0][12], reg[0][13], reg[0][16]], ['B0001', 'CHANTIER TEST 1', 'Huisseries', '2026-S49', 'à planifier', 'Franck ESSAI', 'Franck ESSAI', id]);
  egal(reg[0][11], 'https://chantiersloue.github.io/chantier-pro/series.html?pdf=B0001', 'le lien du PDF est une adresse de l’appli, pas un lien Drive');
  egal(g.classeurs.PLAN.feuilles['RÉGLAGES ATELIER'].lignes[5][2], 1, 'dernier numéro donné (case C6 : un compteur)');
  egal(g.feuilles['Fabrication'].lignes[1][0], 'B0001');
  egal(ecrituresHorsSeries(g), 0, 'aucune écriture ailleurs que dans SÉRIES et RÉGLAGES ATELIER');
});
test('réglage « le chef d’atelier reçoit » allumé : il reçoit aussi la fiche validée', () => {
  const g = environnement();
  regler(g, R_CHEF_RECOIT, true);
  envoyer(g, 'seb');
  egal(a(g, /Fiche fabrication/), [CHEF, SEB]);
});
test('une fiche renvoyée ne prend jamais un second numéro ; une panne du PDF au premier essai garde le même numéro au second', () => {
  const g = environnement();
  const id = idFiche(), vrai = g.contexte.HtmlService.createHtmlOutput;
  g.contexte.HtmlService.createHtmlOutput = () => { throw new Error('Conversion en panne'); };
  egal(envoyer(g, 'seb', fiche(), id).code, 'ERREUR');
  egal([journal(g).length, journal(g)[0][1], journal(g)[0][17], pdfs(g).length], [1, 'B0001', 'à envoyer', 0]);
  g.contexte.HtmlService.createHtmlOutput = vrai;
  egal(envoyer(g, 'seb', fiche(), id).message, 'Série B0001 : fiche enregistrée.');
  egal(envoyer(g, 'seb', fiche(), id).code, 'DEJA_RECU');
  egal([journal(g).length, journal(g)[0][17], a(g, /Fiche fabrication/).length, registre(g).length], [1, 'partis', 1, 1]);
});
test('UN SEUL compteur pour tous les types, dans l’ordre (B0001, B0002…), sans tiret ; une ligne du journal effacée par erreur ne fait jamais redonner un numéro', () => {
  const g = environnement();
  const n = d => envoyer(g, 'seb', d).data.serie;
  egal([n(fiche()), n(fiche()), n(fiche({ typeSerie: 'Mobilier' })), n(fiche({ blocs: BLOC_PORTE })), n(fiche({ blocs: [], typeSerie: 'Type inventé' })), n(fiche())],
    ['B0001', 'B0002', 'B0003', 'B0004', 'B0005', 'B0006']);
  // le type reste une information à part ; la case C6 de RÉGLAGES ATELIER suit le dernier numéro donné
  egal(g.classeurs.PLAN.feuilles['RÉGLAGES ATELIER'].lignes[5].slice(0, 3), ['B', 'Séries d’atelier', 6]);
  egal(journal(g).map(l => l[5]), ['Huisseries', 'Huisseries', 'Mobilier', 'Portes intérieures / blocs-portes', 'Divers atelier', 'Huisseries']);
  g.feuilles['Séries (journal)'].lignes.length = 1;
  egal(n(fiche()), 'B0007');
  // au-delà de 9999 : cinq chiffres
  g.proprietes.SERIES_DERNIERS = JSON.stringify({ B: 9999 });
  egal([n(fiche()), n(fiche())], ['B10000', 'B10001']);
});
test('la semaine souhaitée vient du délai : « Semaine S19 » = la prochaine, « Pour le 30/11 » (un lundi) = la semaine d’avant, illisible = la semaine en cours', () => {
  const g = environnement();
  const s = (delai, jour) => g.ctx.serSemaineDuDelai_(delai, jour || '2026-11-19');
  egal([s('Semaine S49'), s('Semaine S19'), s('Semaine S46'), s('Pour le 30/11'), s('Pour le 01/12'), s('Pour le 03/12'), s('Pour le 15/01'), s('Pour le 31/02'), s('vite'), s('')],
    ['2026-S49', '2027-S19', '2026-S46', '2026-S48', '2026-S48', '2026-S49', '2027-S02', '2026-S47', '2026-S47', '2026-S47']);
  egal([g.ctx.serCodeSemaine_('2026-11-23'), g.ctx.serCodeSemaine_('2027-01-01'), g.ctx.serCodeSemaine_('2026-12-31'), g.ctx.serLundiDeCode_('2026-S48'), g.ctx.serLundiDeCode_('2026-S54'), g.ctx.serLundiDeCode_('S48')],
    ['2026-S48', '2026-S53', '2026-S53', '2026-11-23', '', '']);
  egal(g.ctx.serSemainesProposees_('2026-11-19').slice(0, 2), [{ code: '2026-S47', texte: 'S47 — du 16/11 au 20/11' }, { code: '2026-S48', texte: 'S48 — du 23/11 au 27/11' }]);
});

console.log('Lot 16 — la fiche d’un poseur : « à valider »');
test('pas de numéro, pas de mail à l’atelier : un mail « À VALIDER » au conducteur du chantier, les données gardées dans Drive, une ligne « à valider » dans le registre', () => {
  const g = environnement();
  const id = idFiche(), r = envoyer(g, 'kevin', fiche({ serie: '0777' }), id);
  egal([r.code, r.message], ['ENREGISTRE', 'Envoyée à votre conducteur pour validation (pas encore de numéro de série).']);
  egal([a(g, /Fiche de fab À VALIDER — CHANTIER TEST 1/), g.mails.length], [[SEB], 1]);
  assert.ok(pdfs(g)[0].indexOf('FICHE À VALIDER') > -1 && pdfs(g)[0].indexOf('0777') < 0, 'PDF provisoire avec bandeau, sans le numéro tapé');
  assert.ok(g.mails[0].texte.indexOf('https://chantiersloue.github.io/chantier-pro/series.html') > -1);
  egal(fichiersDe(g, id).noms, ['A-VALIDER.pdf', 'fiche.json']);
  const l = journal(g)[0];
  egal([l[0], l[1], l[4], l[5], l[6], l[7], l[8], l[13], l[14], l[17], l[19]], [id, '', 'CHANTIER TEST 1', 'Huisseries', '2026-S49', 'à valider', 'kevin', 'écrit', 'fiche à valider', 'partis', 'Kévin ESSAI']);
  const reg = registre(g)[0];
  egal([reg[0], reg[1], reg[2], reg[4], reg[12], reg[16]], ['', 'CHANTIER TEST 1', 'Huisseries', 'à valider', 'Kévin ESSAI', id]);
  assert.ok(!g.feuilles['Fabrication'], 'aucune ligne dans l’onglet Fabrication avant la validation');
  egal(envoyer(g, 'kevin', fiche(), id).code, 'DEJA_RECU');
  egal(g.mails.length, 1);
});
test('partent « à valider » : un gars de l’atelier, un compte désactivé, une fiche sans compte, une fiche rangée par un autre ; le chef d’atelier réglé valide lui-même', () => {
  const g = environnement();
  egal(envoyer(g, 'atelier1').message, 'Envoyée à votre conducteur pour validation (pas encore de numéro de série).');
  egal(envoyer(g, 'chef').message, 'Envoyée à votre conducteur pour validation (pas encore de numéro de série).', 'le chef d’atelier, tant que le réglage est vide');
  egal(envoyer(g, null).message, 'Envoyée à votre conducteur pour validation (pas encore de numéro de série).');
  egal(envoyer(g, 'seb', fiche(), null, { saisiPar: 'kevin' }).message, 'Envoyée à votre conducteur pour validation (pas encore de numéro de série).', 'téléphone prêté');
  egal(envoyer(g, 'marc', fiche(), null, { saisiPar: '' }).message, 'Envoyée à votre conducteur pour validation (pas encore de numéro de série).', 'une page qui ne dit pas qui a rangé la fiche');
  const jt = jeton(g, 'thomas27');
  g.feuilles['Utilisateurs'].lignes.find(l => l[0] === 'thomas27')[3] = false;
  egal(poster(g, { action: 'fiche', id: idFiche(), donnees: fiche(), jeton: jt }).message, 'Envoyée à votre conducteur pour validation (pas encore de numéro de série).');
  egal(journal(g).map(l => [l[7], l[8]]), [['à valider', 'atelier1'], ['à valider', 'chef'], ['à valider', 'sans compte'], ['à valider', 'seb'], ['à valider', 'marc'], ['à valider', 'thomas27']]);
  regler(g, R_CHEF_VALIDE, 'Chef');
  egal(envoyer(g, 'chef').message, 'Série B0001 : fiche enregistrée.', 'réglage rempli : il valide comme un conducteur');
  egal(appel(g, 'chef', 'moi').data.series, { allume: true, atelier: true, valideur: true, aValider: 6 });
  egal(appel(g, 'atelier1', 'moi').data.series, { allume: true, atelier: true, valideur: false, aValider: 0 });
});
test('chantier sans conducteur : le mail « à valider » part au conducteur choisi sur la fiche, à défaut à l’administrateur', () => {
  const g = environnement();
  envoyer(g, 'kevin', fiche({ chantier: 'CHANTIER TEST 3', conducteur: 'Marc ESSAI' }));
  envoyer(g, 'kevin', fiche({ chantier: 'CHANTIER TEST 3', conducteur: '' }));
  egal(a(g, /À VALIDER/), [FRANCK, MARC]);
});
test('plafond : 20 fiches « à valider » par compte et par jour ; la 21e reste dans le téléphone', () => {
  const g = environnement({ quota: 500 });
  for (let i = 0; i < 20; i++) egal(envoyer(g, 'kevin').code, 'ENREGISTRE');
  const r = envoyer(g, 'kevin');
  egal(r.code, 'SERVEUR_OCCUPE');
  assert.ok(/reste dans le téléphone\. Touchez « Réessayer » demain/.test(r.message), r.message);
  egal(envoyer(g, 'thomas27').code, 'ENREGISTRE', 'un autre compte n’est pas gêné');
  egal(journal(g).length, 21);
});

console.log('Lot 16 — valider, annuler');
test('le conducteur valide en corrigeant l’en-tête et en ajoutant une note : le numéro tombe, le PDF définitif part, la MÊME ligne du registre passe « à planifier »', () => {
  const g = environnement();
  const id = idFiche();
  envoyer(g, 'kevin', fiche(), id);
  const liste = appel(g, 'seb', 'series').data;
  egal([liste.allume, liste.valideur, liste.aValider.length, liste.aValider[0].ref, liste.aValider[0].auteur, liste.aValider[0].pdf, liste.semaine], [true, true, 1, id, 'Kévin ESSAI', true, '2026-S47']);
  assert.ok(liste.types.indexOf('Mobilier') > -1 && liste.semaines.length === 16);
  egal(appel(g, 'kevin', 'serieValider', { ref: id }).code, 'INTERDIT');
  g.mails.length = 0;
  const r = appel(g, 'seb', 'serieValider', { ref: id, chantier: 'CHANTIER TEST 2', type: 'Mobilier', semaine: '2026-S50', note: 'Chêne clair, pas hêtre.\nVoir plan B.' });
  egal([r.code, r.data.numero, r.data.parti], ['OK', 'B0001', true]);
  egal(a(g, /Fiche fabrication — Série B0001 — CHANTIER TEST 2/), [FRANCK, SEB], 'conducteur du chantier corrigé + celui qui valide');
  const pdf = pdfs(g)[0];
  assert.ok(pdf.indexOf('B0001') > -1 && pdf.indexOf('Note du conducteur (Sébastien ESSAI)') > -1 && pdf.indexOf('Chêne clair, pas hêtre.') > -1 && pdf.indexOf('Validée par') > -1
    && pdf.indexOf('Semaine S50') > -1 && pdf.indexOf('FICHE À VALIDER') < 0 && pdf.indexOf('CHANTIER TEST 2') > -1, 'PDF définitif');
  const reg = registre(g);
  egal(reg.length, 1, 'pas de seconde ligne');
  egal([reg[0][0], reg[0][1], reg[0][2], reg[0][3], reg[0][4], reg[0][12], reg[0][13], reg[0][15], reg[0][16]],
    ['B0001', 'CHANTIER TEST 2', 'Mobilier', '2026-S50', 'à planifier', 'Kévin ESSAI', 'Sébastien ESSAI', 'Note du conducteur : Chêne clair, pas hêtre.\nVoir plan B.', id]);
  egal([journal(g)[0][1], journal(g)[0][7], journal(g)[0][13], journal(g)[0][17]], ['B0001', 'validée', 'écrit', 'partis']);
  assert.ok(fichiersDe(g, id).dossier.corbeille, 'le dossier d’attente part à la corbeille');
  egal([g.feuilles['Fabrication'].lignes[1][0], g.feuilles['Fabrication'].lignes[1][1]], ['B0001', 'CHANTIER TEST 2']);
  // Un second conducteur valide la même fiche (ou la réponse s'était perdue) : le même numéro, rien ne repart
  g.mails.length = 0;
  egal(appel(g, 'marc', 'serieValider', { ref: id, type: 'Huisseries' }).data.numero, 'B0001');
  egal([g.mails.length, journal(g).length, registre(g).length], [0, 1, 1]);
  egal(appel(g, 'seb', 'serieAnnuler', { ref: id, motif: 'doublon' }).code, 'DEJA_VALIDEE');
  egal(appel(g, 'kevin', 'series').data.miennes.map(s => [s.numero, s.etat]), [['B0001', 'validée']]);
});
test('validation sans rien changer : le délai du poseur reste tel quel sur le PDF', () => {
  const g = environnement();
  const id = idFiche();
  envoyer(g, 'kevin', fiche({ delai: 'Pour le 03/12' }), id);
  g.mails.length = 0;
  egal(appel(g, 'seb', 'serieValider', { ref: id }).data.numero, 'B0001');
  assert.ok(pdfs(g)[0].indexOf('Pour le 03/12') > -1 && pdfs(g)[0].indexOf('Note du conducteur') < 0);
});
test('le PDF échoue à la validation : le numéro est acquis, la fiche repart au passage suivant, une seule fois', () => {
  const g = environnement();
  const id = idFiche();
  envoyer(g, 'kevin', fiche(), id);
  g.mails.length = 0;
  const vrai = g.contexte.HtmlService.createHtmlOutput;
  g.contexte.HtmlService.createHtmlOutput = () => { throw new Error('Conversion en panne'); };
  const r = appel(g, 'seb', 'serieValider', { ref: id });
  egal([r.code, r.data.numero, r.data.parti, g.mails.length, journal(g)[0][17]], ['OK', 'B0001', false, 0, 'à envoyer']);
  g.contexte.HtmlService.createHtmlOutput = vrai;
  g.now += 11 * MINUTE; g.ctx.traiterComptes();
  egal([a(g, /Fiche fabrication — Série B0001/), journal(g)[0][17], registre(g)[0][4]], [[SEB], 'partis', 'à planifier']);
  assert.ok(registre(g)[0][11], 'lien du PDF écrit');
  g.now += 11 * MINUTE; g.ctx.traiterComptes();
  egal(a(g, /Fiche fabrication — Série B0001/).length, 1, 'rien ne repart au passage d’après');
});
test('annuler demande un motif ; il est écrit dans le registre et montré au poseur ; une fiche annulée ne se valide plus', () => {
  const g = environnement();
  const id = idFiche();
  envoyer(g, 'kevin', fiche(), id);
  g.mails.length = 0;
  egal(appel(g, 'seb', 'serieAnnuler', { ref: id, motif: '  ' }).code, 'DONNEES_INVALIDES');
  egal(appel(g, 'kevin', 'serieAnnuler', { ref: id, motif: 'x' }).code, 'INTERDIT');
  egal(appel(g, 'seb', 'serieAnnuler', { ref: id, motif: 'Déjà commandé chez le fournisseur' }).code, 'OK');
  const reg = registre(g)[0];
  egal([reg[0], reg[4], reg[15], g.mails.length], ['', 'annulée', 'Annulée : Déjà commandé chez le fournisseur', 0]);
  assert.ok(fichiersDe(g, id).dossier.corbeille);
  egal(appel(g, 'seb', 'serieValider', { ref: id }).code, 'DEJA_ANNULEE');
  egal(appel(g, 'seb', 'series').data.aValider.length, 0);
  egal(appel(g, 'kevin', 'series').data.miennes.map(s => [s.etat, s.motif]), [['annulée', 'Déjà commandé chez le fournisseur']]);
  egal(appel(g, 'seb', 'serieValider', { ref: 'fiche-inconnue-0000' }).code, 'INTROUVABLE');
});

console.log('Lot 16 — « Nouvelle série » depuis le bureau');
test('chantier, type, semaine : le numéro tout de suite, aucun mail, une ligne dans le registre ; deux clics = un seul numéro', () => {
  const g = environnement();
  const corps = { id: 'serie-0001-abcd', chantier: 'CHANTIER TEST 2', type: 'Mobilier', semaine: '2026-S50' };
  const r = appel(g, 'franck', 'serieNouvelle', corps);
  egal([r.code, r.data.numero, r.data.registre, r.data.deja], ['OK', 'B0001', true, false]);
  const r2 = appel(g, 'franck', 'serieNouvelle', corps);
  egal([r2.data.numero, r2.data.deja, journal(g).length, registre(g).length, g.mails.length], ['B0001', true, 1, 1, 0]);
  egal(registre(g)[0].slice(0, 5).concat([registre(g)[0][11], registre(g)[0][12]]), ['B0001', 'CHANTIER TEST 2', 'Mobilier', '2026-S50', 'à planifier', '', 'Franck ESSAI']);
  egal(appel(g, 'kevin', 'serieNouvelle', Object.assign({}, corps, { id: 'serie-0002-abcd' })).code, 'INTERDIT');
  egal(appel(g, 'seb', 'serieNouvelle', Object.assign({}, corps, { id: 'serie-0003-abcd', type: 'Inconnu' })).code, 'DONNEES_INVALIDES');
  egal(appel(g, 'seb', 'serieNouvelle', Object.assign({}, corps, { id: 'serie-0004-abcd', semaine: '2026-S60' })).code, 'DONNEES_INVALIDES');
  egal(appel(g, 'seb', 'serieNouvelle', Object.assign({}, corps, { id: 'serie-0005-abcd', chantier: ' ' })).code, 'DONNEES_INVALIDES');
  egal(appel(g, 'seb', 'serieNouvelle', Object.assign({}, corps, { id: 'x' })).code, 'DONNEES_INVALIDES');
  egal(appel(g, 'seb', 'series').data.recentes.map(s => s.numero), ['B0001']);
});

console.log('Lot 16 — le registre : pannes, garde-fou, respect de ce que le bureau a écrit');
test('planning en panne : la fiche part quand même avec son numéro ; la ligne est écrite au passage suivant, dès que le planning revient', () => {
  const g = environnement();
  g.classeurs.PLAN.enPanne = true;
  const r = envoyer(g, 'seb');
  egal([r.message, a(g, /Fiche fabrication/).length, journal(g)[0][13], registre(g).length], ['Série B0001 : fiche enregistrée.', 1, 'à écrire', 0]);
  g.now += 11 * MINUTE; g.ctx.traiterComptes();
  assert.ok(/MAIS le registre n’est pas joignable/.test(etatReglage(g)), etatReglage(g));
  egal(journal(g)[0][13], 'à écrire');
  g.classeurs.PLAN.enPanne = false;
  g.now += 11 * MINUTE; g.ctx.traiterComptes();
  egal([journal(g)[0][13], registre(g).length, registre(g)[0][0], registre(g)[0][4]], ['écrit', 1, 'B0001', 'à planifier']);
  assert.ok(/^Allumé : le registre du planning est joignable/.test(etatReglage(g)), etatReglage(g));
});
test('garde-fou : un planning marqué TEST n’est jamais écrit par le serveur de production (ni l’inverse), les numéros sont donnés quand même', () => {
  const g = environnement({ planning: 'TEST' });
  egal(envoyer(g, 'seb').message, 'Série B0001 : fiche enregistrée.');
  g.now += 11 * MINUTE; g.ctx.traiterComptes();
  egal([registre(g).length, journal(g)[0][13], g.classeurs.PLAN.feuilles['SÉRIES'].ecritures || 0, g.classeurs.PLAN.feuilles['RÉGLAGES ATELIER'].ecritures || 0], [0, 'à écrire', 0, 0]);
  assert.ok(/garde-fou/.test(etatReglage(g)), etatReglage(g));
  const t = environnement({ test: true, planning: 'PRODUCTION' });
  envoyer(t, 'seb');
  egal([registre(t).length, t.classeurs.PLAN.feuilles['SÉRIES'].ecritures || 0], [0, 0]);
  const ok = environnement({ test: true });
  envoyer(ok, 'seb');
  egal([registre(ok).length, registre(ok)[0][11]], [1, 'https://loue-essai.github.io/chantier-pro/series.html?pdf=B0001']);
});
test('planning sans onglet SÉRIES (lot pas installé côté planning) : rien n’est écrit, les numéros sont donnés ; au bout d’une heure l’administrateur est prévenu', () => {
  const g = environnement({ sansOngletSeries: true });
  egal(envoyer(g, 'seb').message, 'Série B0001 : fiche enregistrée.');
  egal([journal(g)[0][13], ecrituresHorsSeries(g)], ['à écrire', 0]);
  g.mails.length = 0;
  g.now += 11 * MINUTE; g.ctx.traiterComptes();
  egal([a(g, /Registre des séries/), /MAIS le registre n’est pas joignable/.test(etatReglage(g))], [[], true], 'une panne courte ne dérange personne');
  g.now += 55 * MINUTE; g.ctx.traiterComptes();
  egal(a(g, /Registre des séries \(planning\) : à vérifier/), [FRANCK]);
  assert.ok(/1 ligne\(s\) attendent/.test(g.mails[0].texte), g.mails[0].texte);
});
test('case cochée mais planning pas réglé (propriété absente) : les séries restent éteintes, la fiche part comme avant, et c’est écrit dans Réglages', () => {
  const s = environnement({ planning: false });
  egal(envoyer(s, 'seb', fiche({ serie: '0414' })).message, 'Fiche enregistrée. Envoyé à 2 destinataire(s).');
  egal([journal(s).length, appel(s, 'seb', 'moi').data.series], [0, { allume: false }]);
  s.now += 11 * MINUTE; s.ctx.traiterComptes();
  assert.ok(/^Case cochée, MAIS le planning n’est pas réglé/.test(etatReglage(s)), etatReglage(s));
});
test('l’appli retrouve sa ligne par la référence (registre trié entre-temps) et ne touche pas à un état posé par le planning', () => {
  const g = environnement();
  const id = idFiche();
  envoyer(g, 'kevin', fiche(), id);
  envoyer(g, 'seb');
  const f = g.classeurs.PLAN.feuilles['SÉRIES'];
  f.lignes = [f.lignes[0], f.lignes[2], f.lignes[1]];   // le bureau a trié : la ligne « à valider » est maintenant en 3
  f.lignes[1][4] = 'planifiée'; f.lignes[1][5] = 'Paul M. : lun. 23/11';
  appel(g, 'seb', 'serieValider', { ref: id });
  const reg = registre(g);
  egal(reg.map(l => [l[0], l[4], l[16] === id]), [['B0001', 'planifiée', false], ['B0002', 'à planifier', true]]);
  egal(reg[0][5], 'Paul M. : lun. 23/11', 'la colonne « Prévu » n’est jamais écrite par l’appli');
  // une ligne déjà « planifiée » par le bureau avant que l'appli ne la mette à jour : l'état est respecté
  f.lignes[2][4] = 'en cours';
  g.feuilles['Séries (journal)'].lignes[1][13] = 'à écrire';
  g.now += 11 * MINUTE; g.ctx.traiterComptes();
  egal(registre(g)[1][4], 'en cours');
});
test('SENS UNIQUE, nouvelle règle : l’appli n’écrit dans le planning que dans SÉRIES et RÉGLAGES ATELIER, par une seule fonction d’ouverture', () => {
  const g = environnement();
  const id = idFiche();
  envoyer(g, 'kevin', fiche(), id); envoyer(g, 'seb'); appel(g, 'seb', 'serieValider', { ref: id });
  appel(g, 'franck', 'serieNouvelle', { id: 'serie-0009-abcd', chantier: 'CHANTIER TEST 1', type: 'Mobilier', semaine: '2026-S50' });
  g.now += JOUR; g.ctx.traiterComptes();
  egal(ecrituresHorsSeries(g), 0);
  const lire = f => fs.readFileSync(path.join(__dirname, '..', 'apps-script', f), 'utf8');
  const source = lire('Series.gs');
  egal((source.match(/openById\(/g) || []).length, 1, 'une seule ouverture du planning dans Series.gs');
  const ouvrir = source.slice(source.indexOf('function serRegistreOuvrir_('), source.indexOf('// Écrire (ou mettre à jour) la ligne'));
  assert.ok(/openById\(/.test(ouvrir) && /getSheetByName\(SER_ONGLET_SERIES\)/.test(ouvrir) && /getSheetByName\(SER_ONGLET_REGLAGES\)/.test(ouvrir) && /return \{ sh: sh, regl: regl \};/.test(ouvrir));
  egal((ouvrir.match(/getSheetByName\(/g) || []).length, 2, 'elle ne rend que ces deux onglets');
  assert.ok(/environnementReel_\(\)\.env/.test(ouvrir), 'et elle contrôle l’environnement');
  assert.ok(!/deleteRow|deleteRows|clear\(|clearContent|insertRow|moveRows|sort\(/.test(source), 'aucune suppression, aucun déplacement de ligne');
  const tout = fs.readdirSync(path.join(__dirname, '..', 'apps-script')).filter(x => x.endsWith('.gs')).map(lire).join('\n');
  egal((tout.match(/openById\(/g) || []).length, 2, 'dans tout le serveur : la lecture (Planifies.gs) et le registre (Series.gs), rien d’autre');
});
test('les types viennent de la colonne E de RÉGLAGES ATELIER, relus une fois par jour ; la colonne F (l’ancien préfixe par type) n’est jamais lue', () => {
  const g = environnement({ types: [['Placards sur mesure', 'M', 'Plac.'], ['Autre type', 'ZZ', '']] });
  egal(envoyer(g, 'seb', fiche({ typeSerie: 'Placards sur mesure' })).data.serie, 'B0001', 'avant la première lecture : type inconnu, déduit du contenu');
  g.now += 11 * MINUTE; g.ctx.traiterComptes();
  egal(envoyer(g, 'seb', fiche({ typeSerie: 'Placards sur mesure' })).data.serie, 'B0002', 'ce qui est écrit en colonne F (« M ») ne change pas le numéro');
  egal(envoyer(g, 'seb', fiche({ typeSerie: 'Autre type' })).data.serie, 'B0003');
  egal(journal(g).map(l => [l[1], l[2], l[3], l[5]]), [['B0001', 'B', 1, 'Huisseries'], ['B0002', 'B', 2, 'Placards sur mesure'], ['B0003', 'B', 3, 'Autre type']]);
  const types = appel(g, 'kevin', 'listes').data.typesSerie;
  assert.ok(types.indexOf('Placards sur mesure') > -1 && types.length === 6, j(types));
  assert.ok(!/colTypePrefixe|serPrefixeDe_/.test(fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Series.gs'), 'utf8')), 'plus de préfixe par type dans le serveur');
});
test('la lettre des séries est TOUJOURS « B » : la case A6 de RÉGLAGES ATELIER n’est pas lue (un ancien tableau avec « H » ne donne jamais de H0001)', () => {
  [['', 'B0001'], ['b', 'B0001'], ['HM', 'B0001'], ['7', 'B0001'], ['B-', 'B0001'], ['C', 'B0001'], ['H', 'B0001'], ['a', 'B0001']].forEach(c => {
    const g = environnement({ prefixe: c[0] });
    g.now += 11 * MINUTE; g.ctx.traiterComptes();
    egal(envoyer(g, 'seb', fiche()).data.serie, c[1], 'A6 = ' + j(c[0]));
  });
});
test('saisie courte d’un numéro : « b1 », « B1 », « B0001 » désignent la série B0001 (le PDF d’une série demandé par son numéro)', () => {
  const g = environnement();
  envoyer(g, 'seb', fiche());
  ['b1', 'B1', 'B0001', ' b 1 ', 'B-1', 'b0001', 'B00001'].forEach(n => egal(appel(g, 'seb', 'seriePdf', { numero: n }).data.numero, 'B0001', j(n)));
  ['1', 'BB1', 'B', 'B0', 'B1x', 'B 1 2'].forEach(n => egal(appel(g, 'seb', 'seriePdf', { numero: n }).code, 'DONNEES_INVALIDES', j(n)));
  egal(appel(g, 'seb', 'seriePdf', { numero: 'b2' }).code, 'INTROUVABLE');
});

console.log('Lot 16 — le PDF d’une série, servi au compte');
test('PDF définitif : un conducteur, l’auteur, l’atelier ; pas un poseur étranger au chantier ; PDF provisoire : un conducteur ou l’auteur seulement', () => {
  const g = environnement();
  const id = idFiche();
  envoyer(g, 'kevin', fiche(), id);
  const prov = appel(g, 'kevin', 'seriePdf', { ref: id });
  egal([prov.code, prov.data.attente, prov.data.nom], ['OK', true, 'A-VALIDER.pdf']);
  assert.ok(Buffer.from(prov.data.b64, 'base64').toString('utf8').indexOf('FICHE À VALIDER') > -1);
  egal([appel(g, 'seb', 'seriePdf', { ref: id }).code, appel(g, 'thomas27', 'seriePdf', { ref: id }).code, appel(g, 'atelier1', 'seriePdf', { ref: id }).code], ['OK', 'INTERDIT', 'INTERDIT']);
  appel(g, 'seb', 'serieValider', { ref: id });
  const def = appel(g, 'atelier1', 'seriePdf', { numero: 'b1' });
  egal([def.code, def.data.attente, def.data.numero], ['OK', false, 'B0001']);
  assert.ok(Buffer.from(def.data.b64, 'base64').toString('utf8').indexOf('B0001') > -1);
  egal([appel(g, 'kevin', 'seriePdf', { numero: 'B0001' }).code, appel(g, 'thomas27', 'seriePdf', { numero: 'B0001' }).code, appel(g, 'seb', 'seriePdf', { numero: 'B0099' }).code,
    appel(g, 'seb', 'seriePdf', { numero: '=1+1' }).code, appel(g, null, 'seriePdf', { numero: 'B0001' }).code], ['OK', 'INTERDIT', 'INTROUVABLE', 'DONNEES_INVALIDES', 'CONNEXION_REQUISE']);
});

console.log('Lot 16 — le passage : rappel, envoi coupé');
test('une fiche qui attend depuis 2 jours ouvrés : un rappel à l’administrateur seul', () => {
  const g = environnement();
  envoyer(g, 'kevin');
  g.mails.length = 0;
  g.now += JOUR; g.ctx.traiterComptes();       // vendredi : 1 jour ouvré
  egal(a(g, /Fiches de fabrication : à valider/), []);
  g.now += 3 * JOUR; g.ctx.traiterComptes();   // lundi : 2 jours ouvrés
  egal([a(g, /Fiches de fabrication : à valider/), g.mails.length], [[FRANCK], 1]);
  assert.ok(/CHANTIER TEST 1/.test(g.mails[0].texte) && /Kévin ESSAI/.test(g.mails[0].texte));
  egal(g.ctx.serJoursOuvres_(JEUDI, JEUDI + 4 * JOUR), 2);
});
test('pas de rappel le week-end : il part le lundi', () => {
  const g = environnement();
  envoyer(g, 'kevin');
  g.mails.length = 0;
  g.now += 9 * JOUR; g.ctx.traiterComptes();   // samedi 28/11
  egal(g.mails.length, 0);
  g.now += 2 * JOUR; g.ctx.traiterComptes();   // lundi 30/11
  egal(a(g, /Fiches de fabrication : à valider/), [FRANCK]);
});
test('un envoi coupé par Google APRÈS la fabrication du PDF : rien n’est refait, la ligne passe « à vérifier », l’administrateur est prévenu, puis rappelé le lendemain', () => {
  const g = environnement();
  envoyer(g, 'seb');
  g.mails.length = 0;
  g.feuilles['Séries (journal)'].lignes[1][17] = 'envoi des mails ' + g.now;
  g.now += 5 * MINUTE; g.ctx.traiterComptes();
  egal([journal(g)[0][17], g.mails.length], ['envoi des mails ' + (g.now - 5 * MINUTE), 0], 'moins de 15 minutes : peut-être encore en route');
  g.now += 11 * MINUTE; g.ctx.traiterComptes();
  egal([journal(g)[0][17], a(g, /Fiche de fabrication : envoi à vérifier/), a(g, /Fiche fabrication/)], ['à vérifier', [FRANCK], []]);
  assert.ok(/coupée pendant son envoi/.test(g.mails[0].texte));
  g.mails.length = 0;
  g.now += JOUR; g.ctx.traiterComptes();       // vendredi
  egal(a(g, /Fiches de fabrication : à valider ou à vérifier/), [FRANCK]);
  assert.ok(/1 fiche\(s\) dont l’envoi est « à vérifier »/.test(g.mails[0].texte) && /B0001/.test(g.mails[0].texte), g.mails[0].texte);
});

console.log('Lot 16 — corrections après relecture : rien ne se perd, rien ne se double');
const enPanne = g => { const vrai = g.contexte.HtmlService.createHtmlOutput; g.contexte.HtmlService.createHtmlOutput = () => { throw new Error('Conversion en panne'); }; return () => { g.contexte.HtmlService.createHtmlOutput = vrai; }; };
test('fiche d’un poseur dont le PDF provisoire échoue : ses données sont DÉJÀ à l’abri ; validée, elle part entière ; le téléphone qui la renvoie apprend son numéro', () => {
  const g = environnement();
  const id = idFiche(), reparer = enPanne(g);
  egal(envoyer(g, 'kevin', fiche(), id).code, 'ERREUR');
  egal([journal(g)[0][7], !!journal(g)[0][18], fichiersDe(g, id).noms, journal(g)[0][22]], ['à valider', true, ['fiche.json'], 1]);
  egal(appel(g, 'seb', 'series').data.aValider.map(s => [s.ref, s.prete]), [[id, true]]);
  egal(appel(g, 'seb', 'seriePdf', { ref: id }).code, 'INTROUVABLE', 'pas encore de PDF provisoire');
  reparer();
  g.mails.length = 0;
  const r = appel(g, 'seb', 'serieValider', { ref: id, note: 'Vu' });
  egal([r.code, r.data.numero, r.data.parti], ['OK', 'B0001', true]);
  assert.ok(pdfs(g)[0].indexOf('B0001') > -1 && pdfs(g)[0].indexOf('Attention au sens d') > -1, 'le PDF définitif contient bien la fiche');
  g.mails.length = 0;
  const r2 = envoyer(g, 'kevin', fiche(), id);
  egal([r2.code, r2.message, r2.data.serie, g.mails.length], ['ENREGISTRE', 'Cette fiche a déjà été validée : série B0001.', 'B0001', 0]);
});
test('pas de numéro pour une fiche dont les données ne sont pas (ou plus) dans Drive', () => {
  const g = environnement();
  const id = idFiche();
  envoyer(g, 'kevin', fiche(), id);
  const ligne = g.feuilles['Séries (journal)'].lignes[1], dossier = ligne[18];
  ligne[18] = '';
  const r = appel(g, 'seb', 'serieValider', { ref: id });
  egal([r.code, /en cours de réception/.test(r.message), journal(g)[0][1], journal(g)[0][7]], ['PAS_PRETE', true, '', 'à valider']);
  egal(appel(g, 'seb', 'series').data.aValider[0].prete, false);
  ligne[18] = dossier;
  fichiersDe(g, id).dossier.enfants.filter(e => e.nom === 'fiche.json').forEach(e => { e.corbeille = true; });
  egal([appel(g, 'seb', 'serieValider', { ref: id }).code, journal(g)[0][1]], ['DONNEES_PERDUES', '']);
});
test('fiche annulée puis renvoyée par le téléphone : refus définitif, avec le motif', () => {
  const g = environnement();
  const id = idFiche(), reparer = enPanne(g);
  envoyer(g, 'kevin', fiche(), id);
  reparer();
  appel(g, 'seb', 'serieAnnuler', { ref: id, motif: 'Doublon' });
  const r = envoyer(g, 'kevin', fiche(), id);
  egal([r.code, r.message], ['DONNEES_INVALIDES', 'Cette fiche a été annulée par le conducteur (Doublon).']);
});
test('fiche d’un conducteur coupée pendant la fabrication du PDF : le téléphone patiente, le passage finit l’envoi avec les données gardées, une seule fois', () => {
  const g = environnement();
  const id = idFiche(), reparer = enPanne(g);
  egal(envoyer(g, 'seb', fiche(), id).code, 'ERREUR');
  reparer();
  const ligne = g.feuilles['Séries (journal)'].lignes[1];
  egal([ligne[1], !!ligne[18], fichiersDe(g, id).noms], ['B0001', true, ['fiche.json']]);
  // comme si Google avait coupé le traitement (aucun rattrapage n'a tourné)
  ligne[17] = 'envoi en cours ' + g.now; ligne[22] = '';
  g.mails.length = 0;
  g.now += 8 * MINUTE;
  const r = envoyer(g, 'seb', fiche(), id);
  egal([r.code, /envoi en cours/.test(r.message), g.mails.length], ['SERVEUR_OCCUPE', true, 0]);
  g.now += 8 * MINUTE; g.ctx.traiterComptes();
  egal([journal(g)[0][17], a(g, /Fiche fabrication — Série B0001/), registre(g).map(l => l[4]), journal(g)[0][22]], ['partis', [SEB], ['à planifier'], 1]);
  assert.ok(pdfs(g)[0].indexOf('B0001') > -1 && fichiersDe(g, id).dossier.corbeille, 'PDF parti, données jetées');
  const r2 = envoyer(g, 'seb', fiche(), id);
  egal([r2.message, a(g, /Fiche fabrication — Série B0001/).length, registre(g).length], ['Série B0001 : fiche enregistrée.', 1, 1]);
});
test('fiche d’un conducteur coupée pendant le rangement ou les mails : jamais renvoyée ; le téléphone apprend que le bureau vérifie', () => {
  const g = environnement();
  const id = idFiche(), reparer = enPanne(g);
  envoyer(g, 'seb', fiche(), id);
  reparer();
  g.feuilles['Séries (journal)'].lignes[1][17] = 'envoi des mails ' + g.now;
  g.mails.length = 0;
  g.now += 16 * MINUTE;
  const r = envoyer(g, 'seb', fiche(), id);
  egal([r.code, r.message, r.data.serie], ['ENREGISTRE', 'Série B0001 : fiche reçue. Son envoi est à vérifier par le bureau (il est prévenu).', 'B0001']);
  egal([journal(g)[0][17], a(g, /envoi à vérifier/), a(g, /Fiche fabrication/)], ['à vérifier', [FRANCK], []]);
});
test('un PDF qui échoue toujours : 3 essais, puis « à vérifier » et une alerte ; remis « à envoyer » par le bureau, il repart', () => {
  const g = environnement();
  const id = idFiche(), reparer = enPanne(g);
  egal([envoyer(g, 'seb', fiche(), id).code, envoyer(g, 'seb', fiche(), id).code], ['ERREUR', 'ERREUR']);
  egal([journal(g)[0][17], journal(g)[0][22]], ['à envoyer', 2]);
  g.mails.length = 0;
  egal(envoyer(g, 'seb', fiche(), id).code, 'ERREUR');
  egal([journal(g)[0][17], journal(g)[0][22], a(g, /envoi à vérifier/)], ['à vérifier', 3, [FRANCK]]);
  assert.ok(/après 3 essais/.test(g.mails[0].texte) && /Essais d’envoi/.test(g.mails[0].texte), g.mails[0].texte);
  egal(envoyer(g, 'seb', fiche(), id).message, 'Série B0001 : fiche reçue. Son envoi est à vérifier par le bureau (il est prévenu).', 'le téléphone ne réessaie plus');
  g.now += 11 * MINUTE; g.ctx.traiterComptes();
  egal(journal(g)[0][17], 'à vérifier', 'le passage ne retente pas non plus');
  reparer();
  const ligne = g.feuilles['Séries (journal)'].lignes[1];
  ligne[17] = 'à envoyer'; ligne[22] = '';
  g.mails.length = 0;
  g.now += 11 * MINUTE; g.ctx.traiterComptes();
  egal([journal(g)[0][17], a(g, /Fiche fabrication — Série B0001/)], ['partis', [SEB]]);
});
test('validée par un conducteur, puis par un second : le même numéro, et le second apprend que ses corrections ne sont pas prises', () => {
  const g = environnement();
  const id = idFiche();
  envoyer(g, 'kevin', fiche(), id);
  egal(appel(g, 'seb', 'serieValider', { ref: id, chantier: 'CHANTIER TEST 1' }).data.numero, 'B0001');
  g.mails.length = 0;
  const r = appel(g, 'marc', 'serieValider', { ref: id, chantier: 'CHANTIER TEST 2', note: 'Autre avis' });
  egal([r.code, r.message, r.data.deja, g.mails.length, registre(g)[0][1]],
    ['OK', 'Série B0001 : déjà validée par Sébastien ESSAI. Vos corrections ne sont pas prises en compte.', true, 0, 'CHANTIER TEST 1']);
});
test('ce que seul le serveur écrit (validée par, note du conducteur, bandeau « à valider ») n’est jamais pris d’un téléphone ; éteint, pas de ligne « Type »', () => {
  const g = environnement();
  envoyer(g, 'seb', fiche({ validePar: 'FAUX VALIDEUR', noteConducteur: 'NOTE FORGEE', aValider: true }));
  assert.ok(pdfs(g)[0].indexOf('FAUX VALIDEUR') < 0 && pdfs(g)[0].indexOf('NOTE FORGEE') < 0 && pdfs(g)[0].indexOf('FICHE À VALIDER') < 0);
  assert.ok(!/FAUX VALIDEUR/.test(g.mails[0].opts.htmlBody));
  const e = environnement({ allume: false });
  envoyer(e, 'seb', fiche({ typeSerie: 'Huisseries', validePar: 'FAUX VALIDEUR' }));
  assert.ok(pdfs(e)[0].indexOf('Type : <b') < 0 && pdfs(e)[0].indexOf('FAUX VALIDEUR') < 0 && !/Huisseries|FAUX VALIDEUR/.test(e.mails[0].opts.htmlBody));
});
test('éteindre le réglage n’abandonne aucune fiche : celles qui attendent se valident encore ; les nouvelles partent comme avant', () => {
  const g = environnement();
  const id = idFiche();
  envoyer(g, 'kevin', fiche(), id);
  regler(g, R_LOT, false);
  g.mails.length = 0;
  const liste = appel(g, 'seb', 'series').data;
  egal([liste.allume, liste.eteint, liste.aValider.length, appel(g, 'seb', 'moi').data.series], [true, true, 1, { allume: true, atelier: false, valideur: true, aValider: 1 }]);   // atelier : la vue des chantiers est éteinte avec le réglage
  egal(envoyer(g, 'kevin', fiche({ serie: '0415' })).message, 'Fiche enregistrée. Envoyé à 2 destinataire(s).', 'une nouvelle fiche part comme avant');
  egal([journal(g).length, appel(g, 'seb', 'serieNouvelle', { id: 'serie-0009-abcd', chantier: 'CHANTIER TEST 1', type: 'Huisseries', semaine: '2026-S49' }).code], [1, 'INDISPONIBLE']);
  g.now += 11 * MINUTE; g.ctx.traiterComptes();
  assert.ok(/^Éteint/.test(etatReglage(g)) && /ATTENTION : il reste 1 fiche\(s\) à valider/.test(etatReglage(g)), etatReglage(g));
  g.mails.length = 0;
  const r = appel(g, 'seb', 'serieValider', { ref: id });
  egal([r.code, r.data.numero, r.data.parti, a(g, /Fiche fabrication — Série B0001/), registre(g).map(l => l[4])], ['OK', 'B0001', true, [SEB], ['à planifier']]);
  egal([appel(g, 'seb', 'series').data, appel(g, 'seb', 'moi').data.series], [{ allume: false }, { allume: false }], 'plus rien en attente : la page et la tuile disparaissent');
  egal(appel(g, 'seb', 'seriePdf', { numero: 'B0001' }).code, 'OK', 'le PDF d’une série déjà donnée reste ouvrable');
  g.now += 11 * MINUTE; g.ctx.traiterComptes();
  assert.ok(/^Éteint/.test(etatReglage(g)) && !/ATTENTION/.test(etatReglage(g)), etatReglage(g));
});
test('fiche validée pendant les quelques secondes où son annonce « à valider » part : l’annonce ne prend pas l’envoi du PDF définitif, qui part bien', () => {
  const g = environnement();
  const id = idFiche();
  let numero = '';
  // au moment précis où le mail « à valider » part, un conducteur valide (le journal passe « validée », « à envoyer »)
  const vrai = g.ctx.distribuer_;
  g.ctx.distribuer_ = o => {
    if (!numero && /À VALIDER/.test(o.sujet)) {
      const sh = g.ctx.serJournal_(), s = g.ctx.serTrouver_(sh, id);
      g.ctx.serEcrire_(sh, s.ligne, { numero: 'B0001', prefixe: 'B', rang: 1, etat: 'validée', valideePar: 'seb', valideeLe: new Date(g.now), mails: 'à envoyer' });
      numero = 'B0001';
    }
    return vrai(o);
  };
  envoyer(g, 'kevin', fiche(), id);
  g.ctx.distribuer_ = vrai;
  egal([journal(g)[0][7], journal(g)[0][17]], ['validée', 'à envoyer'], 'la fin de l’annonce n’a pas écrasé « à envoyer »');
  g.mails.length = 0;
  g.now += 11 * MINUTE; g.ctx.traiterComptes();
  egal([journal(g)[0][17], a(g, /Fiche fabrication — Série B0001/)], ['partis', [SEB]]);
});
test('le journal a sa colonne « Essais d’envoi »', () => {
  const g = environnement();
  const sh = g.ctx.SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Séries (journal)');
  egal(sh.getRange(1, 1, 1, 23).getValues()[0][22], 'Essais d’envoi');
});
test('garde-fou des colonnes : une colonne insérée dans SÉRIES → rien n’est écrit au mauvais endroit, la ligne attend, et tout reprend quand les colonnes sont remises', () => {
  const g = environnement();
  const f = g.classeurs.PLAN.feuilles['SÉRIES'];
  f.lignes[0].splice(5, 0, 'Ma colonne');                    // le bureau insère une colonne en F
  const r = envoyer(g, 'seb', fiche());
  egal([r.data.serie, f.lignes.length, journal(g)[0][13]], ['B0001', 1, 'à écrire'], 'le numéro est donné, rien n’est écrit dans le registre');
  g.now += 11 * MINUTE; g.ctx.traiterComptes();
  egal(f.lignes.length, 1, 'toujours rien au passage suivant');
  f.lignes[0].splice(5, 1);                                  // la colonne est retirée
  g.now += 11 * MINUTE; g.ctx.traiterComptes();
  egal([f.lignes.length, f.lignes[1][0], f.lignes[1][16] !== ''], [2, 'B0001', true], 'la ligne est écrite, à sa place');
});

console.log('\n' + reussis + ' test(s) réussi(s)' + (process.exitCode ? ' — DES TESTS ONT ÉCHOUÉ' : ''));

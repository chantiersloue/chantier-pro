// Tests du lot 16 — les séries d'atelier côté serveur de l'appli : numéro automatique sous verrou pour toute fiche de
// fabrication d'un compte actif (plus d'étape « à valider » depuis la v11.8), copie au conducteur du chantier, annulation
// avec un motif, « Nouvelle série », registre dans le planning (onglet SÉRIES), pannes et rattrapage, verifierConfig.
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
const R_CHEF_RECOIT = 'Le chef d’atelier reçoit les fiches de fabrication';
const R_CHEF_COMPTE = 'Chef d’atelier : identifiant du compte qui reçoit les fiches de fabrication';
// Les deux libellés posés par une installation d'avant la v11.8 (copie TEST)
const R_CHEF_RECOIT_AVANT = 'Le chef d’atelier reçoit les fiches de fabrication validées';
const R_CHEF_VALIDE_AVANT = 'Compte du chef d’atelier qui valide lui-même (son identifiant)';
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
const dossierNomme = (g, nom) => Object.values(g.elements).filter(e => e.type === 'dossier' && e.nom === nom)[0];
const dossierEnCours = g => dossierNomme(g, '_FICHES DE FAB EN COURS');   // les données d'une fiche, le temps de son envoi
const fichiersDe = (g, ref) => { const d = dossierEnCours(g).enfants.filter(e => e.nom === ref)[0]; return d ? { dossier: d, noms: d.enfants.filter(e => !e.corbeille).map(e => e.nom).sort() } : null; };
const enPanne = g => { const vrai = g.contexte.HtmlService.createHtmlOutput; g.contexte.HtmlService.createHtmlOutput = () => { throw new Error('Conversion en panne'); }; return () => { g.contexte.HtmlService.createHtmlOutput = vrai; }; };
const desactiver = (g, id) => { const jt = jeton(g, id); g.feuilles['Utilisateurs'].lignes.find(l => l[0] === id)[3] = false; return jt; };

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
test('installé mais case décochée : comme avant ; l’installation crée deux lignes éteintes et le journal (aucun dossier), et se relance sans rien doubler', () => {
  const g = environnement({ allume: false });
  egal(g.feuilles['Réglages'].lignes.filter(l => [R_LOT, R_CHEF_RECOIT].indexOf(l[0]) > -1).map(l => l[1]), [false, false]);
  egal(g.feuilles['Réglages'].lignes.filter(l => /valid/i.test(l[0])).length, 0, 'plus aucun réglage de validation');
  assert.ok(g.feuilles['Séries (journal)'] && !dossierNomme(g, '_FICHES À VALIDER') && !dossierEnCours(g), 'le journal, et aucun dossier créé à l’installation');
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
test('copie installée avant la v11.8 : l’ancien libellé « … validées » est reconnu tel quel, puis corrigé par l’installation (la case garde sa valeur) ; l’ancienne ligne « chef qui valide » est marquée « NE SERT PLUS » et ne donne aucun droit', () => {
  const g = environnement();
  const R = g.feuilles['Réglages'].lignes;
  const ligne = R.find(l => l[0] === R_CHEF_RECOIT);
  ligne[0] = R_CHEF_RECOIT_AVANT; ligne[1] = true;
  R.push([R_CHEF_VALIDE_AVANT, 'chef', 'Vide : seuls les conducteurs et les admins valident.']);
  const id = idFiche();
  envoyer(g, 'seb', fiche(), id);
  egal(a(g, /Fiche fabrication/), [CHEF, SEB], 'sous l’ancien libellé, la case cochée est bien lue');
  egal(appel(g, 'chef', 'serieAnnuler', { ref: id, motif: 'x' }).code, 'INTERDIT', 'le compte écrit dans l’ancien réglage n’est pas un conducteur');
  egal(appel(g, 'chef', 'moi').data.series, { allume: true, atelier: true, conducteur: false });
  const bilan = g.ctx.installerLot16Production();
  assert.ok(/ancien libellé corrigé/.test(bilan) && /ligne marquée/.test(bilan), bilan);
  egal([R.filter(l => l[0] === R_CHEF_RECOIT).map(l => l[1]), R.filter(l => l[0] === R_CHEF_RECOIT_AVANT).length, R.filter(l => l[0] === R_LOT).map(l => l[1])], [[true], 0, [true]]);
  assert.ok(/^NE SERT PLUS/.test(R.find(l => l[0] === R_CHEF_VALIDE_AVANT)[2]), R.find(l => l[0] === R_CHEF_VALIDE_AVANT)[2]);
  const apres = j(R);
  assert.ok(/déjà fait/.test(g.ctx.installerLot16Production()) && j(R) === apres, 'relancée : rien ne bouge');
  // les deux libellés à la fois : dans le doute, le réglage est éteint, et l'installation le dit
  R.push([R_CHEF_RECOIT_AVANT, true, '']);
  g.mails.length = 0;
  envoyer(g, 'seb');
  egal(a(g, /Fiche fabrication/), [SEB]);
  assert.ok(/plusieurs lignes « Le chef d’atelier reçoit/.test(g.ctx.installerLot16Production()));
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
test('v11.10 : la semaine souhaitée n’est écrite qu’à la création de la ligne ; changée ou effacée dans le planning, elle n’est plus jamais remplacée', () => {
  const g = environnement();
  const ref = 'serie-0001-abcd';
  egal(appel(g, 'franck', 'serieNouvelle', { id: ref, chantier: 'CHANTIER TEST 2', type: 'Mobilier', semaine: '2026-S50' }).data.numero, 'B0001');
  const ligne = g.classeurs.PLAN.feuilles['SÉRIES'].lignes[1];
  egal(ligne[3], '2026-S50', 'à la création : la semaine de la fiche');
  ligne[3] = '2026-S52';                       // Franck change le délai dans PRÉVISION ATELIER
  ligne[1] = 'CHANTIER MAL ÉCRIT';             // … les autres colonnes de l'appli, elles, sont toujours remises
  egal(g.ctx.serRegistreSynchroniser_(ref), true);
  egal([registre(g)[0][1], registre(g)[0][3], registre(g).length], ['CHANTIER TEST 2', '2026-S52', 1]);
  ligne[3] = '';                               // délai effacé : la série reste « sans délai »
  egal(g.ctx.serRegistreSynchroniser_(ref), true);
  egal(registre(g)[0][3], '');
  egal(journal(g).length, 1);
});
test('v11.11 : la page « Séries » montre le DÉLAI DU REGISTRE (celui du planning), pas la semaine de la fiche ; « semaineFiche » seulement si elle diffère ; registre illisible : la fiche', () => {
  const g = environnement();
  const ref = 'serie-0001-abcd';
  egal(appel(g, 'franck', 'serieNouvelle', { id: ref, chantier: 'CHANTIER TEST 2', type: 'Mobilier', semaine: '2026-S50' }).data.numero, 'B0001');
  const vue = () => appel(g, 'seb', 'series').data.recentes.map(s => [s.numero, s.semaine, s.semaineFiche]);
  egal(vue(), [['B0001', '2026-S50', '']], 'même semaine : rien de plus');
  const ligne = g.classeurs.PLAN.feuilles['SÉRIES'].lignes[1];
  ligne[3] = '2026-S52';                       // Franck change le délai dans PRÉVISION ATELIER
  egal(vue(), [['B0001', '2026-S52', '2026-S50']]);
  ligne[3] = '';                               // délai effacé : « sans délai », la semaine de la fiche est rappelée
  egal(vue(), [['B0001', '', '2026-S50']]);
  // le registre ne s'ouvre pas (une colonne déplacée : garde-fou) : la semaine de la fiche, comme avant, et la page s'ouvre
  ligne[3] = '2026-S52';
  const titres = g.classeurs.PLAN.feuilles['SÉRIES'].lignes[0], t1 = titres[1];
  titres[1] = 'Autre chose';                   // la colonne 2 (« Chantier ») est un des cinq titres repères
  egal(vue(), [['B0001', '2026-S50', '']]);
  titres[1] = t1;
  egal(vue(), [['B0001', '2026-S52', '2026-S50']], 'colonnes remises : de nouveau le délai du planning');
  // une série sans ligne au registre (registre en panne à la création) : la semaine de la fiche
  g.classeurs.PLAN.feuilles['SÉRIES'].lignes.splice(1, 1);
  egal(vue(), [['B0001', '2026-S50', '']]);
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

console.log('Lot 16 — la fiche d’un poseur : numéro tout de suite, comme celle d’un conducteur (plus d’étape « à valider »)');
test('poseur : le numéro tombe à l’envoi ; le conducteur du chantier reçoit le PDF en copie, avec la phrase « à vérifier » ; ligne « à planifier » dans le registre, « Validée par » vide', () => {
  const g = environnement();
  const id = idFiche(), r = envoyer(g, 'kevin', fiche({ serie: '0777' }), id);
  egal([r.code, r.message, r.data.serie], ['ENREGISTRE', 'Série B0001 : fiche enregistrée.', 'B0001']);
  egal([a(g, /Fiche fabrication — Série B0001 — CHANTIER TEST 1/), g.mails.length], [[SEB], 1], 'le conducteur du chantier seul (le chef d’atelier : réglage éteint)');
  assert.ok(pdfs(g)[0].indexOf('B0001') > -1 && pdfs(g)[0].indexOf('0777') < 0 && !/VALIDER|Validée par|Note du conducteur/.test(pdfs(g)[0]), 'le PDF définitif, sans rien de l’ancienne validation');
  assert.ok(/Fiche envoyée par Kévin ESSAI : son numéro de série a été donné automatiquement/.test(g.mails[0].opts.htmlBody) && /merci de la vérifier/.test(g.mails[0].texte), g.mails[0].texte);
  assert.ok(!/À VALIDER/.test(g.mails[0].sujet) && !/Validée par/.test(g.mails[0].opts.htmlBody));
  assert.ok(/L’atelier ne reçoit pas ce mail : c’est à vous de lui transmettre la fiche/.test(g.mails[0].opts.htmlBody), 'réglage du chef d’atelier décoché : le mail le dit au conducteur');
  const l = journal(g)[0];
  egal([l[0], l[1], l[4], l[5], l[6], l[7], l[8], l[10], l[13], l[14], l[17], l[19]], [id, 'B0001', 'CHANTIER TEST 1', 'Huisseries', '2026-S49', 'validée', 'kevin', '', 'écrit', 'fiche', 'partis', 'Kévin ESSAI']);
  const reg = registre(g);
  egal(reg.length, 1);
  egal([reg[0][0], reg[0][1], reg[0][2], reg[0][4], reg[0][12], reg[0][13], reg[0][16]], ['B0001', 'CHANTIER TEST 1', 'Huisseries', 'à planifier', 'Kévin ESSAI', '', id]);
  egal(g.feuilles['Fabrication'].lignes[1][0], 'B0001');
  assert.ok(!dossierNomme(g, '_FICHES À VALIDER') && fichiersDe(g, id).dossier.corbeille, 'les données gardées le temps de l’envoi sont jetées ; l’ancien dossier n’est jamais créé');
  egal(envoyer(g, 'kevin', fiche(), id).code, 'DEJA_RECU');
  egal([g.mails.length, journal(g).length], [1, 1]);
  egal(appel(g, 'kevin', 'series').data.miennes.map(s => [s.numero, s.etat, s.pdf]), [['B0001', 'validée', true]]);
  // la fiche d'un conducteur n'a pas cette phrase
  g.mails.length = 0;
  envoyer(g, 'franck');
  assert.ok(!/donné automatiquement/.test(g.mails[0].opts.htmlBody + g.mails[0].texte));
});
test('tout compte actif, quel que soit son rôle (atelier, téléphone prêté, page qui ne dit pas qui a rangé la fiche) : un numéro, par le même chemin', () => {
  const g = environnement();
  egal(envoyer(g, 'atelier1').data.serie, 'B0001');
  egal(envoyer(g, 'chef').data.serie, 'B0002');
  egal(envoyer(g, 'seb', fiche(), null, { saisiPar: 'kevin' }).data.serie, 'B0003', 'téléphone prêté : c’est le compte qui envoie (vérifié par son jeton) qui compte');
  egal(envoyer(g, 'marc', fiche(), null, { saisiPar: '' }).data.serie, 'B0004', 'une page qui ne dit pas qui a rangé la fiche');
  egal(journal(g).map(l => [l[1], l[7], l[8], l[10], l[14]]), [['B0001', 'validée', 'atelier1', '', 'fiche'], ['B0002', 'validée', 'chef', '', 'fiche'], ['B0003', 'validée', 'seb', 'seb', 'fiche'], ['B0004', 'validée', 'marc', 'marc', 'fiche']]);
  egal(registre(g).map(l => l[4]), ['à planifier', 'à planifier', 'à planifier', 'à planifier']);
  egal([appel(g, 'chef', 'moi').data.series, appel(g, 'seb', 'moi').data.series], [{ allume: true, atelier: true, conducteur: false }, { allume: true, atelier: true, conducteur: true }]);
  const source = fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Series.gs'), 'utf8');
  egal((source.match(/serInscrire_\(ref, infos, 'fiche'\)/g) || []).length, 1, 'un seul chemin pour toutes les fiches');
  assert.ok(!/serValider_|serDemander_|A-VALIDER\.pdf/.test(source), 'plus de validation dans le serveur');
});
test('pas de doublon : le conducteur du chantier qui envoie lui-même sa fiche la reçoit une fois ; le chef d’atelier (réglage allumé) aussi, même si son adresse est celle du conducteur', () => {
  const g = environnement();
  envoyer(g, 'seb');                                   // CHANTIER TEST 1 : son conducteur est Sébastien
  egal(a(g, /Fiche fabrication/), [SEB]);
  g.mails.length = 0;
  envoyer(g, 'marc');                                  // un autre conducteur : lui, et la copie au conducteur du chantier
  egal(a(g, /Fiche fabrication/), [MARC, SEB]);
  g.mails.length = 0;
  regler(g, R_CHEF_RECOIT, true);
  envoyer(g, 'kevin');
  egal(a(g, /Fiche fabrication/), [CHEF, SEB]);
  g.mails.length = 0;
  g.feuilles['Contacts'].lignes.find(l => l[0] === 'Chef ESSAI')[2] = 'SEB@loue.test';   // la même adresse, écrite en majuscules
  g.ctx.ADRESSES_CONNUES_ = null;
  envoyer(g, 'kevin');
  egal(a(g, /Fiche fabrication/), [SEB]);
});
test('mail unique (lot 5b) : un seul mail pour la fiche d’un poseur, « À » = le conducteur du chantier, le chef d’atelier en copie cachée ; le quota compte les destinataires', () => {
  const g = environnement({ quota: 50 });
  regler(g, R_CHEF_RECOIT, true);
  g.proprietes.MAIL_UNIQUE = 'conducteur';
  const r = envoyer(g, 'kevin');
  const m = g.mails.filter(x => /Fiche fabrication/.test(x.sujet));
  egal([r.data.serie, r.data.envoyes, m.length, m[0].to, String(m[0].opts.bcc)], ['B0001', 2, 1, SEB, CHEF]);
  assert.ok(/merci de la vérifier/.test(m[0].texte) && /Le chef d’atelier reçoit aussi ce mail/.test(m[0].texte));
  egal(g.ctx.MailApp.getRemainingDailyQuota(), 48);
});
test('chantier sans conducteur : la copie part au conducteur choisi sur la fiche ; à défaut à l’administrateur, et c’est dit (mail, onglet Envois)', () => {
  const g = environnement();
  envoyer(g, 'kevin', fiche({ chantier: 'CHANTIER TEST 3', conducteur: 'Marc ESSAI' }));
  egal(a(g, /Fiche fabrication/), [MARC]);
  assert.ok(!/pas d’adresse connue/.test(g.mails[0].texte));
  g.mails.length = 0;
  const id = idFiche();
  envoyer(g, 'kevin', fiche({ chantier: 'CHANTIER TEST 3', conducteur: '' }), id);
  egal(a(g, /Fiche fabrication/), [FRANCK]);
  assert.ok(/Le conducteur de ce chantier n’a pas d’adresse connue : cette copie est envoyée à l’administrateur/.test(g.mails[0].texte), g.mails[0].texte);
  const envoi = g.feuilles['Envois'].lignes.find(l => l[0] === id);
  assert.ok(/conducteur du chantier sans adresse connue : copie envoyée à l’administrateur/.test(envoi[5]), j(envoi));
  // le chef d'atelier ne remplace pas le conducteur : l'administrateur reçoit quand même la copie
  g.mails.length = 0;
  regler(g, R_CHEF_RECOIT, true);
  envoyer(g, 'kevin', fiche({ chantier: 'CHANTIER TEST 3', conducteur: '' }));
  egal(a(g, /Fiche fabrication/), [CHEF, FRANCK]);
});
test('plafond : 20 numéros par jour pour un compte qui n’est ni conducteur ni admin ; la 21e fiche reste dans le téléphone ; un conducteur n’a pas de plafond', () => {
  const g = environnement({ quota: 500 });
  for (let i = 0; i < 20; i++) egal(envoyer(g, 'kevin').code, 'ENREGISTRE');
  const r = envoyer(g, 'kevin');
  egal(r.code, 'SERVEUR_OCCUPE');
  assert.ok(/Trop de fiches de fabrication aujourd’hui pour ce compte \(20\).*reste dans le téléphone\. Touchez « Réessayer » demain/.test(r.message), r.message);
  egal(envoyer(g, 'thomas27').data.serie, 'B0021', 'un autre compte n’est pas gêné, et aucun numéro n’a été perdu');
  egal(journal(g).length, 21);
  for (let i = 0; i < 21; i++) egal(envoyer(g, 'seb').code, 'ENREGISTRE');
  egal(journal(g).length, 42);
  g.now += JOUR;
  egal(envoyer(g, 'kevin').data.serie, 'B0043', 'le lendemain, le compte repart');
});
test('sans compte actif (téléphone non connecté, compte désactivé) : JAMAIS de numéro ; la fiche part comme avant les séries, et le bureau est prévenu', () => {
  const g = environnement();
  const r = envoyer(g, null, fiche({ serie: '0888', typeSerie: 'Mobilier', tempsPrevu: '12' }));
  egal([r.code, r.message, r.data.serie], ['ENREGISTRE', 'Fiche envoyée SANS numéro de série (compte désactivé ou téléphone non connecté) : le bureau est prévenu.', undefined]);
  egal(a(g, /Fiche fabrication — CHANTIER TEST 1/), [CHEF, FRANCK], 'comme avant : le chef d’atelier et le conducteur choisi sur la fiche');
  assert.ok(!/0888|B0001|Type : <b|Temps prévu/.test(pdfs(g)[0]), 'ni numéro (même tapé), ni type, ni temps prévu');
  egal(a(g, /Fiche de fabrication partie SANS numéro de série/), [FRANCK]);
  assert.ok(/téléphone non connecté/.test(g.mails.filter(m => /SANS numéro/.test(m.sujet))[0].texte) && /Nouvelle série/.test(g.mails.filter(m => /SANS numéro/.test(m.sujet))[0].texte));
  egal([journal(g).length, registre(g).length, g.feuilles['Fabrication'].lignes[1][0]], [0, 0, '']);
  g.mails.length = 0;
  const r2 = poster(g, { action: 'fiche', id: idFiche(), donnees: fiche(), jeton: desactiver(g, 'thomas27') });
  egal([r2.code, /SANS numéro de série/.test(r2.message), journal(g).length, a(g, /Fiche fabrication — CHANTIER TEST 1/)], ['ENREGISTRE', true, 0, [CHEF, FRANCK]]);
  egal(envoyer(g, 'kevin').data.serie, 'B0001', 'aucun numéro n’a été pris');
});
test('une fiche déjà numérotée suit sa ligne du journal : renvoyée après la désactivation du compte, elle garde son numéro et part', () => {
  const g = environnement();
  const id = idFiche(), reparer = enPanne(g);
  egal(envoyer(g, 'thomas27', fiche(), id).code, 'ERREUR');
  egal([journal(g)[0][1], journal(g)[0][17]], ['B0001', 'à envoyer']);
  reparer();
  const r = poster(g, { action: 'fiche', id: id, donnees: fiche(), jeton: desactiver(g, 'thomas27') });
  egal([r.message, r.data.serie, journal(g).length, journal(g)[0][17], a(g, /Fiche fabrication — Série B0001/)], ['Série B0001 : fiche enregistrée.', 'B0001', 1, 'partis', [SEB]]);
});

console.log('Lot 16 — un conducteur annule une série, avec un motif');
test('annuler demande un motif et un conducteur ; journal et registre passent « annulée », le lien du PDF est retiré, le poseur voit le motif ; le numéro n’est jamais redonné', () => {
  const g = environnement();
  const id = idFiche();
  envoyer(g, 'kevin', fiche(), id);
  g.mails.length = 0;
  egal(appel(g, 'seb', 'serieAnnuler', { ref: id, motif: '  ' }).code, 'DONNEES_INVALIDES');
  egal([appel(g, 'kevin', 'serieAnnuler', { ref: id, motif: 'x' }).code, appel(g, 'atelier1', 'serieAnnuler', { ref: id, motif: 'x' }).code], ['INTERDIT', 'INTERDIT']);
  egal([appel(g, 'seb', 'serieAnnuler', { ref: 'fiche-inconnue-0000', motif: 'x' }).code, appel(g, 'seb', 'serieAnnuler', { ref: '=1+1', motif: 'x' }).code], ['INTROUVABLE', 'DONNEES_INVALIDES']);
  // sa fiche est en train de partir : on attend
  g.feuilles['Séries (journal)'].lignes[1][17] = 'envoi des mails ' + g.now;
  egal([appel(g, 'seb', 'serieAnnuler', { ref: id, motif: 'Erreur' }).code, journal(g)[0][7]], ['SERVEUR_OCCUPE', 'validée']);
  g.feuilles['Séries (journal)'].lignes[1][17] = 'partis';
  const r = appel(g, 'seb', 'serieAnnuler', { ref: id, motif: 'Erreur de chantier' });
  egal([r.code, r.message, r.data.numero], ['OK', 'Série B0001 annulée. Pensez à prévenir l’atelier et la personne qui avait envoyé la fiche.', 'B0001']);
  const reg = registre(g);
  egal([reg.length, reg[0][0], reg[0][4], reg[0][11], reg[0][13], reg[0][15], g.mails.length], [1, 'B0001', 'annulée', '', 'Sébastien ESSAI', 'Annulée : Erreur de chantier', 0]);
  egal([journal(g)[0][1], journal(g)[0][7], journal(g)[0][10], journal(g)[0][13], journal(g)[0][16], journal(g)[0][17]], ['B0001', 'annulée', 'seb', 'écrit', 'Erreur de chantier', 'partis']);
  egal(appel(g, 'kevin', 'series').data.miennes.map(s => [s.numero, s.etat, s.motif, s.pdf]), [['B0001', 'annulée', 'Erreur de chantier', false]]);
  egal(appel(g, 'seb', 'series').data.recentes.map(s => [s.numero, s.etat]), [['B0001', 'annulée']]);
  egal(appel(g, 'seb', 'seriePdf', { numero: 'B0001' }).code, 'INTROUVABLE');
  // un second conducteur annule la même série (ou la réponse s'était perdue) : rien ne change, le premier motif reste
  const r2 = appel(g, 'marc', 'serieAnnuler', { ref: id, motif: 'Autre motif' });
  egal([r2.code, r2.data.deja, r2.message, journal(g)[0][16], journal(g)[0][10]], ['OK', true, 'Série B0001 : déjà annulée (Erreur de chantier).', 'Erreur de chantier', 'seb']);
  egal(envoyer(g, 'kevin').data.serie, 'B0002', 'le numéro annulé n’est jamais redonné');
});
test('annuler et le planning : une ligne « planifiée » ou « en cours » passe « annulée » (comme le geste à la main) ; une série « faite » ne s’annule plus ; le motif s’ajoute à la remarque du bureau, sans la remplacer', () => {
  const g = environnement();
  const ids = [idFiche(), idFiche(), idFiche()];
  ids.forEach(id => envoyer(g, 'kevin', fiche(), id));
  const f = g.classeurs.PLAN.feuilles['SÉRIES'];
  f.lignes[1][4] = 'planifiée'; f.lignes[1][5] = 'Paul M. : lun. 23/11';
  f.lignes[2][4] = 'Faite'; f.lignes[2][15] = 'Livrée le 20/11';
  f.lignes[3][4] = 'En cours'; f.lignes[3][15] = 'Urgent';
  const reps = ids.map((id, i) => appel(g, 'seb', 'serieAnnuler', { ref: id, motif: 'Motif ' + (i + 1) }));
  egal(reps.map(r => r.code), ['OK', 'REFUS', 'OK']);
  assert.ok(/notée « faite »/.test(reps[1].message));
  egal(registre(g).map(l => [l[0], l[4], l[5], l[15]]), [['B0001', 'annulée', 'Paul M. : lun. 23/11', 'Annulée : Motif 1'], ['B0002', 'Faite', '', 'Livrée le 20/11'], ['B0003', 'annulée', '', 'Urgent — Annulée : Motif 3']]);
  assert.ok(String(registre(g)[1][11]).indexOf('series.html?pdf=B0002') > -1, 'la série faite garde le lien de son PDF');
  egal(g.feuilles['Séries (journal)'].lignes[2][7], 'validée', 'le journal de la série faite ne change pas');
  egal([registre(g).length, ecrituresHorsSeries(g)], [3, 0]);
  // une nouvelle synchronisation n'ajoute pas le motif une seconde fois
  g.feuilles['Séries (journal)'].lignes[3][13] = 'à écrire';
  g.now += 11 * MINUTE; g.ctx.traiterComptes();
  egal(registre(g)[2][15], 'Urgent — Annulée : Motif 3');
});
test('une série annulée avant que sa fiche soit partie (PDF en panne) : rien ne part, ni tout de suite ni au passage ; le téléphone qui renvoie la fiche est refusé pour de bon, avec le motif', () => {
  const g = environnement();
  const id = idFiche(), reparer = enPanne(g);
  egal(envoyer(g, 'kevin', fiche(), id).code, 'ERREUR');
  reparer();
  egal([journal(g)[0][1], journal(g)[0][17], fichiersDe(g, id).noms], ['B0001', 'à envoyer', ['fiche.json']]);
  egal(appel(g, 'seb', 'serieAnnuler', { ref: id, motif: 'Doublon' }).code, 'OK');
  egal([journal(g)[0][7], journal(g)[0][17], registre(g).map(l => [l[0], l[4]])], ['annulée', 'sans objet', [['B0001', 'annulée']]]);
  assert.ok(fichiersDe(g, id).dossier.corbeille, 'ses données gardées partent à la corbeille');
  g.mails.length = 0;
  g.now += 11 * MINUTE; g.ctx.traiterComptes();
  egal([a(g, /Fiche fabrication/), journal(g)[0][17]], [[], 'sans objet']);
  const r = envoyer(g, 'kevin', fiche(), id);
  egal([r.code, r.message, g.mails.length], ['DONNEES_INVALIDES', 'Cette fiche a été annulée (Doublon).', 0]);
});
test('restes d’avant la v11.8 (copie TEST) : une ligne « à valider » ne casse rien ; montrée à part comme ancienne, sans PDF, jamais rappelée, annulable ; « valider » n’existe plus', () => {
  const g = environnement();
  envoyer(g, 'seb');
  const REF = 'fiche-9001-abcd';
  const ancienne = new Array(26).fill('');
  [[0, REF], [4, 'CHANTIER TEST 1'], [5, 'Mobilier'], [6, '2026-S49'], [7, 'à valider'], [8, 'kevin'], [9, new Date(g.now - JOUR)], [13, 'écrit'], [14, 'fiche à valider'],
    [17, 'partis'], [18, 'DOSSIER-DISPARU'], [19, 'Kévin ESSAI'], [20, 'Délai : Semaine S49 — 1 bloc(s), 0 photo(s)']].forEach(x => { ancienne[x[0]] = x[1]; });
  g.feuilles['Séries (journal)'].lignes.push(ancienne);
  g.classeurs.PLAN.feuilles['SÉRIES'].lignes.push(['', 'CHANTIER TEST 1', 'Mobilier', '2026-S49', 'à valider', '', '', '', '', '', '', '', 'Kévin ESSAI', '', '', '', REF, '']);
  const c = appel(g, 'seb', 'series').data;
  egal([c.recentes.map(s => s.numero), c.anciennes.map(s => [s.ref, s.etat, s.numero, s.pdf]), c.aValider, c.valideur], [['B0001'], [[REF, 'à valider', '', false]], undefined, undefined]);
  egal(appel(g, 'kevin', 'series').data.miennes.map(s => [s.etat, s.numero]), [['à valider', '']]);
  egal([appel(g, 'seb', 'seriePdf', { ref: REF }).code, appel(g, 'seb', 'serieValider', { ref: REF }).code], ['INTROUVABLE', 'ACTION_INCONNUE']);
  // le téléphone renvoie cette vieille fiche : on lui dit ce qui est vrai, sans numéro, sans mail, sans seconde ligne
  g.mails.length = 0;
  const r = envoyer(g, 'kevin', fiche(), REF);
  egal([r.code, /avant le changement de règle : elle n’a pas de numéro de série/.test(r.message), r.data.serie, journal(g).length, g.mails.length], ['ENREGISTRE', true, undefined, 2, 0]);
  // quatre jours plus tard (un lundi) : aucun rappel, le passage ne touche pas à cette ligne
  g.now += 4 * JOUR; g.ctx.traiterComptes();
  egal([g.mails.length, journal(g)[1][7], registre(g)[1][4]], [0, 'à valider', 'à valider']);
  const an = appel(g, 'seb', 'serieAnnuler', { ref: REF, motif: 'Reste des essais' });
  egal([an.code, an.message], ['OK', 'Ancienne fiche « à valider » annulée. Pensez à prévenir l’atelier et la personne qui avait envoyé la fiche.']);
  egal([registre(g).length, registre(g)[1].slice(0, 5), registre(g)[1][15]], [2, ['', 'CHANTIER TEST 1', 'Mobilier', '2026-S49', 'annulée'], 'Annulée : Reste des essais']);
  egal([appel(g, 'seb', 'series').data.anciennes.length, appel(g, 'kevin', 'series').data.miennes.map(s => [s.etat, s.motif])], [0, [['annulée', 'Reste des essais']]]);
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
test('verifierConfig contrôle la propriété PLANNING_SHEET_ID : absente, planning sans onglet SÉRIES, planning de l’autre environnement, planning en panne, tout bon ; case décochée ou lot pas installé : ce n’est pas une erreur', () => {
  const v = g => g.ctx.verifierSeries_();
  const bon = environnement();
  assert.ok(/^✅ Séries d’atelier \(case cochée\) : propriété PLANNING_SHEET_ID présente, planning ouvrable, onglets SÉRIES et RÉGLAGES ATELIER présents, marqué « PRODUCTION » comme ce serveur/.test(v(bon)), v(bon));
  assert.ok(bon.ctx.verifierConfig().split('\n').some(l => /^✅ Séries d’atelier \(case cochée\)/.test(l)), 'la ligne est dans verifierConfig');
  egal(ecrituresHorsSeries(bon) + (bon.classeurs.PLAN.feuilles['SÉRIES'].ecritures || 0) + (bon.classeurs.PLAN.feuilles['RÉGLAGES ATELIER'].ecritures || 0), 0, 'le contrôle n’écrit rien dans le planning');
  assert.ok(/^✅ .*marqué « TEST » comme ce serveur/.test(v(environnement({ test: true }))));
  const absente = v(environnement({ planning: false }));
  assert.ok(/^❌ Séries d’atelier \(case cochée\) : la propriété PLANNING_SHEET_ID est ABSENTE : les séries restent ÉTEINTES malgré la case cochée/.test(absente)
    && /Propriétés du script → ajouter PLANNING_SHEET_ID = l’identifiant du Sheet du planning \(la même valeur que la propriété PLANNING_ID du projet de publication du planning\)/.test(absente), absente);
  assert.ok(environnement({ planning: false }).ctx.verifierConfig().split('\n').some(l => /^❌ Séries d’atelier/.test(l)));
  assert.ok(/^➖ Séries d’atelier \(case décochée : éteint\) : la propriété PLANNING_SHEET_ID est ABSENTE \(à ajouter avant de cocher la case\)/.test(v(environnement({ planning: false, allume: false }))));
  assert.ok(/^➖ Séries d’atelier \(pas installées : lancer installerLot16Test ou installerLot16Production\)/.test(v(environnement({ planning: false, installe: false }))));
  const sansOnglet = v(environnement({ sansOngletSeries: true }));
  assert.ok(/^❌ .*présente, MAIS les séries ne sont pas installées dans le planning \(onglets SÉRIES et RÉGLAGES ATELIER\)/.test(sansOnglet), sansOnglet);
  const croise = v(environnement({ planning: 'TEST' }));
  assert.ok(/^❌ .*présente, MAIS garde-fou : ce planning est marqué « TEST » et ce serveur est « PRODUCTION »/.test(croise), croise);
  assert.ok(/^➖ .*case décochée.*MAIS garde-fou/.test(v(environnement({ planning: 'TEST', allume: false }))), 'case décochée : signalé, sans alarme');
  const panne = environnement(); panne.classeurs.PLAN.enPanne = true;
  assert.ok(/^❌ .*présente, MAIS /.test(v(panne)), v(panne));
});
test('l’appli retrouve sa ligne par la référence (registre trié entre-temps) et ne touche pas à un état posé par le planning', () => {
  const g = environnement();
  const id = idFiche();
  envoyer(g, 'kevin', fiche(), id);
  envoyer(g, 'seb');
  const f = g.classeurs.PLAN.feuilles['SÉRIES'];
  f.lignes = [f.lignes[0], f.lignes[2], f.lignes[1]];   // le bureau a trié : la série B0001 est maintenant en ligne 3
  f.lignes[1][4] = 'planifiée'; f.lignes[1][5] = 'Paul M. : lun. 23/11';
  f.lignes[2][4] = 'en cours';
  g.feuilles['Séries (journal)'].lignes[1][13] = 'à écrire';   // la ligne de B0001 est à récrire (comme après une panne du planning)
  g.now += 11 * MINUTE; g.ctx.traiterComptes();
  const reg = registre(g);
  egal(reg.map(l => [l[0], l[4], l[16] === id]), [['B0002', 'planifiée', false], ['B0001', 'en cours', true]], 'pas de seconde ligne, les états du planning sont respectés');
  egal([reg[0][5], journal(g)[0][13]], ['Paul M. : lun. 23/11', 'écrit'], 'la colonne « Prévu » n’est jamais écrite par l’appli');
});
test('SENS UNIQUE, nouvelle règle : l’appli n’écrit dans le planning que dans SÉRIES et RÉGLAGES ATELIER, par une seule fonction d’ouverture', () => {
  const g = environnement();
  const id = idFiche();
  envoyer(g, 'kevin', fiche(), id); envoyer(g, 'seb'); appel(g, 'seb', 'serieAnnuler', { ref: id, motif: 'Essai' });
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
test('le PDF d’une série : un conducteur, la personne qui a envoyé la fiche, l’atelier ; pas un poseur étranger au chantier, pas sans compte', () => {
  const g = environnement();
  const id = idFiche();
  envoyer(g, 'kevin', fiche(), id);
  const def = appel(g, 'atelier1', 'seriePdf', { numero: 'b1' });
  egal([def.code, def.data.numero, def.data.mime, Object.keys(def.data).indexOf('attente')], ['OK', 'B0001', 'application/pdf', -1]);
  assert.ok(Buffer.from(def.data.b64, 'base64').toString('utf8').indexOf('B0001') > -1);
  egal([appel(g, 'kevin', 'seriePdf', { numero: 'B0001' }).code, appel(g, 'kevin', 'seriePdf', { ref: id }).code, appel(g, 'seb', 'seriePdf', { ref: id }).code, appel(g, 'thomas27', 'seriePdf', { numero: 'B0001' }).code,
    appel(g, 'seb', 'seriePdf', { numero: 'B0099' }).code, appel(g, 'seb', 'seriePdf', { numero: '=1+1' }).code, appel(g, null, 'seriePdf', { numero: 'B0001' }).code],
  ['OK', 'OK', 'OK', 'INTERDIT', 'INTROUVABLE', 'DONNEES_INVALIDES', 'CONNEXION_REQUISE']);
});

console.log('Lot 16 — le passage : envoi coupé, rappel des envois à vérifier');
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
  egal(a(g, /Fiches de fabrication : envoi à vérifier \(rappel\)/), [FRANCK]);
  assert.ok(/1 fiche\(s\) de fabrication dont l’envoi est « à vérifier »/.test(g.mails[0].texte) && /B0001/.test(g.mails[0].texte), g.mails[0].texte);
});

console.log('Lot 16 — corrections après relecture : rien ne se perd, rien ne se double');
test('fiche (ici d’un poseur) coupée pendant la fabrication du PDF : le numéro est acquis, le téléphone patiente, le passage finit l’envoi avec les données gardées, une seule fois', () => {
  const g = environnement();
  const id = idFiche(), reparer = enPanne(g);
  egal(envoyer(g, 'kevin', fiche(), id).code, 'ERREUR');
  reparer();
  const ligne = g.feuilles['Séries (journal)'].lignes[1];
  egal([ligne[1], !!ligne[18], fichiersDe(g, id).noms], ['B0001', true, ['fiche.json']]);
  // comme si Google avait coupé le traitement (aucun rattrapage n'a tourné)
  ligne[17] = 'envoi en cours ' + g.now; ligne[22] = '';
  g.mails.length = 0;
  g.now += 8 * MINUTE;
  const r = envoyer(g, 'kevin', fiche(), id);
  egal([r.code, /envoi en cours/.test(r.message), g.mails.length], ['SERVEUR_OCCUPE', true, 0]);
  g.now += 8 * MINUTE; g.ctx.traiterComptes();
  egal([journal(g)[0][17], a(g, /Fiche fabrication — Série B0001/), registre(g).map(l => l[4]), journal(g)[0][22]], ['partis', [SEB], ['à planifier'], 1]);
  assert.ok(pdfs(g)[0].indexOf('B0001') > -1 && fichiersDe(g, id).dossier.corbeille, 'PDF parti, données jetées');
  const r2 = envoyer(g, 'kevin', fiche(), id);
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
test('les anciens champs de la validation (validée par, note du conducteur, bandeau) envoyés par un téléphone n’ont aucun effet ; éteint, pas de ligne « Type »', () => {
  const g = environnement();
  envoyer(g, 'seb', fiche({ validePar: 'FAUX VALIDEUR', noteConducteur: 'NOTE FORGEE', aValider: true }));
  assert.ok(pdfs(g)[0].indexOf('FAUX VALIDEUR') < 0 && pdfs(g)[0].indexOf('NOTE FORGEE') < 0 && pdfs(g)[0].indexOf('FICHE À VALIDER') < 0);
  assert.ok(!/FAUX VALIDEUR/.test(g.mails[0].opts.htmlBody));
  const e = environnement({ allume: false });
  envoyer(e, 'seb', fiche({ typeSerie: 'Huisseries', validePar: 'FAUX VALIDEUR' }));
  assert.ok(pdfs(e)[0].indexOf('Type : <b') < 0 && pdfs(e)[0].indexOf('FAUX VALIDEUR') < 0 && !/Huisseries|FAUX VALIDEUR/.test(e.mails[0].opts.htmlBody));
});
test('éteindre le réglage : les nouvelles fiches partent comme avant, la page et la tuile disparaissent ; une fiche déjà numérotée est menée au bout, le PDF d’une série donnée reste ouvrable', () => {
  const g = environnement();
  const id = idFiche(), reparer = enPanne(g);
  egal(envoyer(g, 'kevin', fiche(), id).code, 'ERREUR');   // B0001 : numérotée, pas encore partie
  reparer();
  envoyer(g, 'seb');                                        // B0002 : partie
  regler(g, R_LOT, false);
  egal([appel(g, 'seb', 'series').data, appel(g, 'seb', 'moi').data.series], [{ allume: false }, { allume: false }]);
  egal(envoyer(g, 'kevin', fiche({ serie: '0415' })).message, 'Fiche enregistrée. Envoyé à 2 destinataire(s).', 'une nouvelle fiche part comme avant');
  egal([journal(g).length, appel(g, 'seb', 'serieNouvelle', { id: 'serie-0009-abcd', chantier: 'CHANTIER TEST 1', type: 'Huisseries', semaine: '2026-S49' }).code,
    appel(g, 'seb', 'serieAnnuler', { ref: id, motif: 'x' }).code], [2, 'INDISPONIBLE', 'INDISPONIBLE']);
  egal(appel(g, 'seb', 'seriePdf', { numero: 'B0002' }).code, 'OK', 'le PDF d’une série déjà donnée reste ouvrable');
  g.mails.length = 0;
  g.now += 11 * MINUTE; g.ctx.traiterComptes();
  egal([journal(g)[0][17], a(g, /Fiche fabrication — Série B0001/), registre(g).map(l => l[0])], ['partis', [SEB], ['B0002', 'B0001']]);
  assert.ok(/^Éteint/.test(etatReglage(g)) && !/ATTENTION|valider/.test(etatReglage(g)), etatReglage(g));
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

console.log('\nNuméro de série demandé par un skill (éteint par défaut)');
const { spawnSync } = require('child_process');
const os = require('os');
const ID_SK = n => 'sk-' + String(n).padStart(40, '0');
const demandeSkill = (g, cle, extra) => poster(g, Object.assign({ action: 'serieSkill', cle: cle, id: ID_SK(1), chantier: 'CHANTIER TEST 1', type: 'Huisseries', semaine: '2026-S49', repere: 'Bât. A' }, extra || {}));
const cleDe = texte => (String(texte).match(/\n([0-9a-f]{48})\n/) || [])[1];
const lignesJournal = g => (g.feuilles['Journal'] ? g.feuilles['Journal'].lignes.length - 1 : 0);
test('éteint par défaut : sans la propriété SERIES_CLE_SKILL, la réponse est « pas en service » quoi qu’on envoie, rien n’est écrit, aucun mail ; l’action n’existe pas en GET', () => {
  const g = environnement();
  assert.ok(!('SERIES_CLE_SKILL' in g.proprietes));
  const r = [demandeSkill(g, ''), demandeSkill(g, 'a'.repeat(48)), demandeSkill(g, undefined, { jeton: jeton(g, 'franck') })];
  egal(r.map(x => [x.ok, x.code]), [[false, 'INDISPONIBLE'], [false, 'INDISPONIBLE'], [false, 'INDISPONIBLE']]);
  egal([journal(g).length, g.mails.length, lignesJournal(g)], [0, 0, 0]);
  assert.ok(/Numéro de série demandé par un skill : éteint/.test(g.ctx.verifierConfig()));
  // allumé : une demande en GET (la clé serait dans l'adresse) ne fait rien
  const cle = cleDe(g.ctx.genererCleSkill());
  const get = g.ctx.doGet({ parameter: { action: 'serieSkill', cle: cle, id: ID_SK(1), chantier: 'CHANTIER TEST 1', type: 'Huisseries', semaine: '2026-S49', repere: 'Bât. A' } });
  egal([journal(g).length, /B0001/.test(String(get && get.contenu))], [0, false], 'rien n’est créé par un GET');
});
test('allumé par genererCleSkill : le serveur ne garde qu’une empreinte de la clé ; la bonne clé donne un numéro, comme « Nouvelle série », sans aucun mail', () => {
  const g = environnement();
  const cle = cleDe(g.ctx.genererCleSkill());
  assert.ok(/^[0-9a-f]{48}$/.test(cle), 'une clé de 48 caractères');
  assert.ok(g.proprietes.SERIES_CLE_SKILL && g.proprietes.SERIES_CLE_SKILL.indexOf(cle) < 0, 'la propriété ne contient pas la clé');
  const r = demandeSkill(g, cle, { chantier: '  chantier   test 1 ', repere: 'Bât. A niveaux 1 et 2', quantites: '8x75 + 4x98', heures: '14' });
  egal([r.ok, r.data.numero, r.data.chantier, r.data.type, r.data.semaine, r.data.deja, r.data.registre, r.data.voisines], [true, 'B0001', 'CHANTIER TEST 1', 'Huisseries', '2026-S49', false, true, []]);
  assert.ok(!('jeton' in r), 'aucun jeton n’est rendu');
  const l = journal(g)[0], f = g.classeurs.PLAN.feuilles['SÉRIES'].lignes;
  egal([l[8], g.mails.length, f.length, f[1][0], f[1][1], f[1][12]], ['(skill)', 0, 2, 'B0001', 'CHANTIER TEST 1', 'Skill du PC']);
  assert.ok(j(l).indexOf('Série demandée par un skill — Bât. A niveaux 1 et 2') > -1, 'le repère est gardé dans le journal');
  egal([l[23], l[24]], [14, '8x75 + 4x98'], 'heures prévues et quantités sont gardées (elles vont au registre quand il a ses deux colonnes : même chemin que pour une fiche)');
  // la même demande : le même numéro, pas de seconde ligne
  const r2 = demandeSkill(g, cle, { chantier: 'CHANTIER TEST 1' });
  egal([r2.data.numero, r2.data.deja, journal(g).length], ['B0001', true, 1]);
  // un conducteur la voit dans ses séries récentes
  const vues = appel(g, 'seb', 'series').data.recentes;
  egal([vues.length, vues[0].numero, vues[0].auteur], [1, 'B0001', 'Skill du PC']);
  assert.ok(/Numéro de série demandé par un skill : ALLUMÉ/.test(g.ctx.verifierConfig()) && g.ctx.verifierConfig().indexOf(cle) < 0, 'verifierConfig ne montre jamais la clé');
  // le passage de 10 minutes : aucun mail pour cette série
  g.now += 11 * MINUTE; g.ctx.traiterComptes();
  egal(g.mails.length, 0);
});
test('une série du skill ANNULÉE n’est jamais redonnée comme bonne : la même demande est refusée ; avec un autre repère, un nouveau numéro', () => {
  const g = environnement();
  const cle = cleDe(g.ctx.genererCleSkill());
  egal(demandeSkill(g, cle).data.numero, 'B0001');
  egal(appel(g, 'seb', 'serieAnnuler', { ref: ID_SK(1), motif: 'essai' }).code, 'OK');
  const r = demandeSkill(g, cle);
  egal([r.ok, r.code, /B0001.*annulée.*change le repère/.test(r.message), journal(g).length], [false, 'SERIE_ANNULEE', true, 1]);
  const r2 = demandeSkill(g, cle, { id: ID_SK(2), repere: 'Bât. A (bis)' });
  egal([r2.data.numero, r2.data.voisines], ['B0002', []], 'la série annulée n’est pas une voisine');
});
test('voisines : la réponse donne les autres séries non annulées du même chantier, du même type et de la même semaine (un doublon possible)', () => {
  const g = environnement();
  const cle = cleDe(g.ctx.genererCleSkill());
  egal(appel(g, 'seb', 'serieNouvelle', { id: idFiche(), chantier: 'CHANTIER TEST 1', type: 'Huisseries', semaine: '2026-S49' }).data.numero, 'B0001');
  egal(demandeSkill(g, cle, { id: ID_SK(1), repere: 'Bât. A' }).data.voisines, ['B0001']);
  egal(demandeSkill(g, cle, { id: ID_SK(2), repere: 'Bat. A' }).data.voisines, ['B0001', 'B0002'], 'le même besoin écrit autrement : un second numéro, mais c’est dit');
  egal(demandeSkill(g, cle, { id: ID_SK(3), repere: 'Bât. B', semaine: '2026-S50' }).data.voisines, [], 'une autre semaine : pas de voisine');
});
test('une clé fausse : même réponse que « pas en service », rien n’est créé ; la première de la journée est notée et signalée (un mail à l’administrateur), pas les suivantes', () => {
  const g = environnement();
  const cle = cleDe(g.ctx.genererCleSkill()), fausse = cle.slice(0, 47) + (cle[47] === '0' ? '1' : '0');
  const r = [demandeSkill(g, fausse), demandeSkill(g, ''), demandeSkill(g, cle.toUpperCase()), demandeSkill(g, { a: 1 }), demandeSkill(g, fausse)];
  egal(r.map(x => j(x)), r.map(() => j({ ok: false, code: 'INDISPONIBLE', message: 'La demande de numéro par un skill n’est pas en service.' })));
  const alertes = g.mails.filter(m => /clé refusée/.test(m.sujet));
  egal([journal(g).length, lignesJournal(g), alertes.length, g.mails.length, alertes[0].to], [0, 1, 1, 1, FRANCK]);
  assert.ok(g.mails.every(m => j(m).indexOf(cle) < 0), 'la clé n’est dans aucun mail');
  assert.ok(/dernière clé fausse reçue le \d{4}-\d{2}-\d{2}/.test(g.ctx.verifierConfig()));
  egal(demandeSkill(g, cle).data.numero, 'B0001', 'la bonne clé marche toujours');
  // la clé secrète du serveur absente : la même réponse que « pas en service » (rien ne dit « allumé »), pas d'erreur du serveur
  const garde = g.proprietes.CLE_JETON; delete g.proprietes.CLE_JETON;
  egal(j(demandeSkill(g, cle)), j({ ok: false, code: 'INDISPONIBLE', message: 'La demande de numéro par un skill n’est pas en service.' }));
  g.proprietes.CLE_JETON = garde;
});
test('la clé ne remplace pas les contrôles : séries éteintes, chantier inconnu, type inconnu, semaine, identifiant ou repère illisibles → refus, aucun numéro', () => {
  const g = environnement();
  const cle = cleDe(g.ctx.genererCleSkill());
  const codes = [demandeSkill(g, cle, { chantier: 'CHANTIER QUI N’EXISTE PAS' }), demandeSkill(g, cle, { type: 'Charpente' }), demandeSkill(g, cle, { semaine: 'S49' }),
    demandeSkill(g, cle, { id: 'fiche-0001-abcd' }), demandeSkill(g, cle, { chantier: '' }), demandeSkill(g, cle, { repere: '   ' }), demandeSkill(g, cle, { repere: undefined })].map(x => x.code);
  egal(codes, ['CHANTIER_INCONNU', 'TYPE_INCONNU', 'DONNEES_INVALIDES', 'DONNEES_INVALIDES', 'CHANTIER_INCONNU', 'DONNEES_INVALIDES', 'DONNEES_INVALIDES']);
  regler(g, R_LOT, false);
  egal(demandeSkill(g, cle).code, 'INDISPONIBLE', 'case des séries décochée : rien');
  egal(journal(g).length, 0);
  // des quantités ou des heures illisibles ne sont pas prises (la série est créée sans elles)
  regler(g, R_LOT, true);
  const r = demandeSkill(g, cle, { quantites: '=IMPORTRANGE("x")', heures: 'beaucoup' });
  egal([r.ok, journal(g)[0][23], journal(g)[0][24]], [true, '', '']);
  // l'identifiant d'une série qui n'est pas celle du skill (une série du bureau) n'est pas rendu
  const ref = 'sk-' + 'a'.repeat(40);
  egal(appel(g, 'seb', 'serieNouvelle', { id: ref, chantier: 'CHANTIER TEST 2', type: 'Mobilier', semaine: '2026-S49' }).data.numero, 'B0002');
  egal(demandeSkill(g, cle, { id: ref }).code, 'DONNEES_INVALIDES');
});
test('plafond du jour : 30 numéros au plus par jour pour le skill (compté sous le verrou) ; une demande déjà servie est toujours redonnée ; le lendemain, ça repart', () => {
  const g = environnement();
  const cle = cleDe(g.ctx.genererCleSkill());
  for (let i = 1; i <= 30; i++) assert.strictEqual(demandeSkill(g, cle, { id: ID_SK(i), repere: 'Lot ' + i, semaine: i % 2 ? '2026-S49' : '2026-S50' }).ok, true);
  const trop = demandeSkill(g, cle, { id: ID_SK(31), repere: 'Lot 31' });
  egal([trop.ok, trop.code, journal(g).length], [false, 'PLAFOND', 30]);
  egal(demandeSkill(g, cle, { id: ID_SK(7), repere: 'Lot 7' }).data.numero, 'B0007', 'une demande déjà servie est redonnée');
  egal(appel(g, 'seb', 'serieNouvelle', { id: idFiche(), chantier: 'CHANTIER TEST 2', type: 'Mobilier', semaine: '2026-S49' }).data.numero, 'B0031', '« Nouvelle série » n’est pas plafonnée par le skill');
  g.now += JOUR;
  egal(demandeSkill(g, cle, { id: ID_SK(31), repere: 'Lot 31' }).data.numero, 'B0032');
});
test('éteindre : eteindreCleSkill retire la clé, l’ancienne ne marche plus ; genererCleSkill ne remplace jamais une clé en place ; changerCle éteint le skill et le dit', () => {
  const g = environnement();
  const cle = cleDe(g.ctx.genererCleSkill());
  const empreinte = g.proprietes.SERIES_CLE_SKILL;
  assert.ok(/^Refusé : une clé existe déjà/.test(g.ctx.genererCleSkill()));
  egal([g.proprietes.SERIES_CLE_SKILL === empreinte, demandeSkill(g, cle).ok], [true, true], 'la clé en place n’a pas changé');
  g.ctx.eteindreCleSkill();
  egal(['SERIES_CLE_SKILL' in g.proprietes, demandeSkill(g, cle, { id: ID_SK(2) }).code, g.mails.length], [false, 'INDISPONIBLE', 0]);
  const cle2 = cleDe(g.ctx.genererCleSkill());
  egal([cle2 !== cle, demandeSkill(g, cle2, { id: ID_SK(2), repere: 'Bât. B' }).ok], [true, true]);
  g.proprietes.CONFIRMER_CHANGER_CLE = 'OUI';
  assert.ok(/demande de numéro de série par un skill est ÉTEINTE/.test(g.ctx.changerCle()));
  egal(['SERIES_CLE_SKILL' in g.proprietes, demandeSkill(g, cle2, { id: ID_SK(3) }).code, g.mails.length], [false, 'INDISPONIBLE', 0], 'éteint proprement : pas de mail « clé fausse »');
});
const PYTHON = spawnSync('python', ['--version'], { encoding: 'utf8' }).status === 0;
const OUTIL = path.join(__dirname, '..', 'outils', 'serie_skill.py');
const ENV_PY = { encoding: 'utf8', env: Object.assign({}, process.env, { PYTHONIOENCODING: 'utf-8' }) };
test('le programme du PC (outils/serie_skill.py) : éteint sans fichier de réglages ; sa demande d’essai est celle que le serveur accepte, et la clé n’est jamais affichée', () => {
  assert.ok(PYTHON, 'python est nécessaire pour ce test (le programme du PC est en Python)');
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'serie-skill-'));
  const lancer = (reglages, args) => spawnSync('python', [OUTIL, '--chantier', 'CHANTIER TEST 1', '--type', 'Huisseries', '--semaine', '2026-S49', '--reglages', reglages].concat(args || []), ENV_PY);
  try {
    const absent = lancer(path.join(dossier, 'absent.json'), ['--essai', '--repere', 'Bât. A']);
    egal([absent.status, JSON.parse(absent.stdout).code], [3, 'ETEINT']);
    egal(lancer(path.join(dossier, 'absent.json'), ['--essai']).status, 2, 'sans repère : la commande est mal écrite');
    const g = environnement({ test: true });
    const cle = cleDe(g.ctx.genererCleSkill()), fichier = path.join(dossier, 'serie-skill.json');
    fs.writeFileSync(fichier, '﻿' + JSON.stringify({ environnement: 'TEST', cle: cle }));      // comme enregistré par le Bloc-notes
    const a = lancer(fichier, ['--essai', '--repere', 'Bât. A', '--quantites', '8x75 + 4x98', '--heures', '14']);
    assert.strictEqual(a.status, 0, a.stderr);
    assert.ok(a.stdout.indexOf(cle) < 0 && a.stderr.indexOf(cle) < 0, 'la clé n’est jamais affichée');
    assert.ok(/^[\x20-\x7e\r\n]*$/.test(a.stdout), 'la sortie est en ASCII pur (lisible quel que soit l’encodage de la console)');
    const d = JSON.parse(a.stdout).demande;
    assert.ok(/^sk-[0-9a-f]{40}$/.test(d.id) && !('cle' in d));
    const b = JSON.parse(lancer(fichier, ['--essai', '--repere', '  bât.  a ']).stdout).demande, autre = JSON.parse(lancer(fichier, ['--essai', '--repere', 'Bât. B']).stdout).demande;
    egal([b.id === d.id, autre.id === d.id], [true, false], 'même demande, même identifiant ; un autre repère, une autre série');
    // la demande d'essai, complétée de la clé comme le fait le programme, est acceptée telle quelle par le serveur
    const r = poster(g, Object.assign({}, d, { cle: cle }));
    egal([r.ok, r.data.numero, journal(g)[0][23], journal(g)[0][24]], [true, 'B0001', 14, '8x75 + 4x98']);
    // réglages illisibles, semaine mal écrite, repère vide : refus sans rien envoyer, toujours une ligne de JSON
    fs.writeFileSync(fichier, JSON.stringify({ environnement: 'ICI', cle: cle }));
    egal(JSON.parse(lancer(fichier, ['--essai', '--repere', 'x']).stdout).code, 'REGLAGE');
    fs.writeFileSync(fichier, '[1, 2]');
    egal(JSON.parse(lancer(fichier, ['--essai', '--repere', 'x']).stdout).code, 'REGLAGE');
    fs.writeFileSync(fichier, 'pas du JSON');
    egal(JSON.parse(lancer(fichier, ['--essai', '--repere', 'x']).stdout).code, 'REGLAGE');
    egal(JSON.parse(spawnSync('python', [OUTIL, '--chantier', 'X', '--type', 'Y', '--semaine', 'S49', '--repere', 'x', '--essai'], ENV_PY).stdout).code, 'DONNEES_INVALIDES');
    egal(JSON.parse(spawnSync('python', [OUTIL, '--chantier', 'X', '--type', 'Y', '--semaine', '2026-S49', '--repere', '  ', '--essai'], ENV_PY).stdout).code, 'DONNEES_INVALIDES');
  } finally { fs.rmSync(dossier, { recursive: true, force: true }); }
});
test('le programme du PC contre un faux serveur local : la redirection de Google est suivie sans renvoyer la clé ; page d’erreur, réponse coupée, refus → une ligne de JSON, jamais la clé', () => {
  assert.ok(PYTHON, 'python est nécessaire pour ce test');
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'serie-skill-')), fichier = path.join(dossier, 'serie-skill.json'), cle = 'c'.repeat(47) + '7';
  fs.writeFileSync(fichier, JSON.stringify({ environnement: 'TEST', cle: cle }));
  const jouer = scenario => {
    const r = spawnSync('python', [path.join(__dirname, 'serie-skill-faux-serveur.py'), scenario, fichier], ENV_PY);
    assert.ok(r.stdout.indexOf(cle) < 0 && r.stderr.indexOf(cle) < 0, 'la clé n’est jamais affichée (' + scenario + ')');
    const lignes = r.stdout.trim().split(/\r?\n/);
    assert.strictEqual(lignes.length, 2, scenario + ' : ' + r.stdout + r.stderr);
    return { outil: JSON.parse(lignes[0]), recu: JSON.parse(lignes[1]) };
  };
  try {
    const ok = jouer('ok');
    egal([ok.outil.ok, ok.outil.numero, ok.outil.voisines, ok.outil.environnement, ok.recu.code_de_sortie], [true, 'B0042', ['B0040'], 'TEST', 0]);
    egal([ok.recu.posts, ok.recu.gets, ok.recu.action, ok.recu.cle_dans_le_corps_du_post, ok.recu.cle_dans_la_seconde_demande, ok.recu.corps_de_la_seconde_demande],
      [1, 1, 'serieSkill', true, false, 0], 'la clé part dans le corps du POST, jamais dans la seconde demande');
    const refus = jouer('refus');
    egal([refus.outil.ok, refus.outil.code, refus.recu.code_de_sortie], [false, 'CHANTIER_INCONNU', 1]);
    egal(['html', 'coupe'].map(s => { const x = jouer(s); return [x.outil.ok, x.outil.code, x.recu.code_de_sortie]; }), [[false, 'PANNE', 1], [false, 'PANNE', 1]]);
  } finally { fs.rmSync(dossier, { recursive: true, force: true }); }
});
test('le programme du PC ne contient ni adresse de serveur ni clé ; SeriesSkill.gs ne lit aucun compte, n’ouvre ni Drive ni autre Sheet, et n’écrit un mail que par l’alerte', () => {
  const py = fs.readFileSync(OUTIL, 'utf8');
  assert.ok(!/macros\/s\/[A-Za-z0-9_-]{20,}/.test(py) && !/[0-9a-f]{48}/.test(py), 'ni adresse ni clé dans le programme');
  const gs = fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'SeriesSkill.gs'), 'utf8');
  assert.ok(!/identifier_|avecJeton_|GmailApp|MailApp|DriveApp|openById/.test(gs), 'ni compte, ni mail direct, ni Drive dans SeriesSkill.gs');
  egal((gs.match(/alerte_\(/g) || []).length, 1, 'un seul mail possible : l’alerte « clé refusée » (un par jour au plus, à l’administrateur)');
});

console.log('v11.9 — le chef d’atelier qui reçoit les fiches est un compte réglable');
const pour = g => g.mails.filter(x => /Fiche fabrication/.test(x.sujet)).reduce((l, m) => l.concat(String(m.to || '').split(','), String((m.opts && m.opts.bcc) || '').split(',')), []).map(x => x.trim()).filter(Boolean).sort();
test('l’installation pose la ligne du compte (case vide), une seule fois ; case vide : la personne cochée « chef d’atelier » dans Contacts, comme avant', () => {
  const g = environnement();
  egal(g.feuilles['Réglages'].lignes.filter(x => x[0] === R_CHEF_COMPTE).map(x => x[1]), ['']);
  assert.ok(/déjà en place|rien à faire|installation terminée/.test(g.ctx.installerLot16Production()));
  egal(g.feuilles['Réglages'].lignes.filter(x => x[0] === R_CHEF_COMPTE).length, 1);
  regler(g, R_CHEF_RECOIT, true);
  envoyer(g, 'kevin');
  egal(pour(g), [CHEF, SEB].sort());
  assert.ok(/chef d’atelier : la personne cochée « chef d’atelier » dans l’onglet Contacts reçoit les fiches/.test(g.ctx.verifierSeries_()), g.ctx.verifierSeries_());
});
test('un identifiant dans la case : CE compte reçoit toutes les fiches (aussi celles des chantiers d’un autre conducteur), l’ancien chef des Contacts ne les reçoit plus', () => {
  const g = environnement();
  regler(g, R_CHEF_RECOIT, true); regler(g, R_CHEF_COMPTE, ' Franck ');
  const r = envoyer(g, 'kevin');                                  // CHANTIER TEST 1 : le chantier de Sébastien
  egal([r.data.serie, pour(g)], ['B0001', [FRANCK, SEB].sort()]);
  assert.ok(g.mails.some(m => /Le chef d’atelier reçoit aussi ce mail/.test(String(m.texte || ''))));
  g.mails.length = 0;
  envoyer(g, 'kevin', fiche({ chantier: 'CHANTIER TEST 2' }));    // le chantier de Franck : une seule fois dans les destinataires
  egal(pour(g), [FRANCK]);
  assert.ok(/chef d’atelier : le compte « Franck » reçoit les fiches de fabrication/.test(g.ctx.verifierSeries_()), g.ctx.verifierSeries_());
});
test('case « Le chef d’atelier reçoit… » décochée : le compte réglé ne reçoit rien de plus, et le contrôle le dit', () => {
  const g = environnement();
  regler(g, R_CHEF_COMPTE, 'franck');
  envoyer(g, 'kevin');
  egal(pour(g), [SEB]);
  assert.ok(/chef d’atelier : il ne reçoit PAS les fiches de fabrication/.test(g.ctx.verifierSeries_()));
});
test('identifiant inconnu, compte désactivé ou sans adresse : l’administrateur reçoit à la place (la fiche arrive toujours à quelqu’un), et le contrôle dit pourquoi', () => {
  [['personne', /identifiant « personne » inconnu/], ['thomas27', /pas d’adresse dans l’onglet Contacts pour « Thomas ESSAI »/], ['marc', /compte désactivé/]].forEach(x => {
    const g = environnement();
    regler(g, R_CHEF_RECOIT, true); regler(g, R_CHEF_COMPTE, x[0]);
    if (x[0] === 'marc') { g.feuilles['Utilisateurs'].lignes.find(l => l[0] === 'marc')[3] = false; }
    envoyer(g, 'kevin');
    egal(pour(g), [FRANCK, SEB].sort(), x[0]);
    const v = g.ctx.verifierSeries_();
    assert.ok(/⚠ chef d’atelier : le compte réglé ne peut pas recevoir les fiches/.test(v) && x[1].test(v) && /l’administrateur les reçoit à sa place/.test(v), v);
    // le mail du conducteur ne dit PAS que le chef a reçu ; une alerte part à l'administrateur
    const fab = g.mails.filter(m => /Fiche fabrication/.test(m.sujet));
    assert.ok(fab.some(m => /L’atelier ne reçoit pas ce mail/.test(String(m.texte || ''))) && !fab.some(m => /Le chef d’atelier reçoit aussi ce mail/.test(String(m.texte || ''))), x[0]);
    assert.ok(g.mails.some(m => /compte du chef d’atelier est mal réglé/.test(String(m.sujet))), 'alerte : ' + x[0]);
    assert.ok(pour(g).indexOf(CHEF) < 0, 'jamais l’ancien chef quand un compte est réglé');
  });
});
test('la ligne du compte écrite deux fois : on ne choisit pas au hasard — l’administrateur reçoit, et le contrôle le dit', () => {
  const g = environnement();
  regler(g, R_CHEF_RECOIT, true); regler(g, R_CHEF_COMPTE, 'franck');
  g.feuilles['Réglages'].lignes.push([R_CHEF_COMPTE, 'seb', '']);
  envoyer(g, 'kevin');
  egal(pour(g), [FRANCK, SEB].sort());
  assert.ok(/écrite plusieurs fois/.test(g.ctx.verifierSeries_()));
});
test('numéro demandé par un skill : le repère sert de précision (27e colonne du journal)', () => {
  const g = environnement();
  const cle = cleDe(g.ctx.genererCleSkill());
  egal(demandeSkill(g, cle, { repere: 'Bât. A niveaux 1 et 2' }).ok, true);
  egal(g.feuilles['Séries (journal)'].lignes[1][26], 'Bât. A niveaux 1 et 2');
});

test('un journal d’avant la v11.9 (26 colonnes, pas encore élargi) : la page « Séries d’atelier », le lien d’un PDF et le passage des 10 minutes le lisent sans erreur ; la fiche suivante l’élargit', () => {
  const g = environnement();
  envoyer(g, 'seb');
  const jn = g.feuilles['Séries (journal)'];
  jn.lignes.forEach(l => { l.length = 26; }); jn.maxColonnes = 26;      // comme sur une copie installée en v11.8
  assert.throws(() => jn.api.getRange(2, 1, 1, 27).getValues(), /columns are out of bounds/, 'le faux Sheet refuse, comme Sheets, une plage plus large que la feuille');
  const liste = appel(g, 'seb', 'series');
  egal([liste.ok, liste.data.recentes.map(x => [x.numero, x.precision])], [true, [['B0001', '']]]);
  assert.ok(!/erreur/.test(String(g.ctx.seriesPassage_())), String(g.ctx.seriesPassage_()));
  assert.ok(appel(g, 'seb', 'seriePdf', { numero: 'B0001' }).code !== 'ERREUR');
  envoyer(g, 'kevin', fiche({ zone: 'Bât. C' }));
  egal([jn.api.getMaxColumns(), jn.lignes[2][26]], [27, 'Bât. C']);
});
test('le contrôle dit quand le registre du planning n’a pas encore sa colonne « Précision » (planning à recoller et à réinstaller d’abord)', () => {
  const g = environnement();
  assert.ok(/⚠ la colonne « Précision » manque dans l’onglet SÉRIES du planning/.test(g.ctx.verifierSeries_()));
  const se = g.classeurs.PLAN.feuilles['SÉRIES'];
  while (se.lignes[0].length < 25) se.lignes[0].push('');
  se.lignes[0][25] = 'Précision (bâtiment, étage, zone)';
  assert.ok(!/colonne « Précision » manque/.test(g.ctx.verifierSeries_()));
});

// ══════════════════════════════════════════════════════════
console.log('\nv11.12 — les séries tapées dans le planning ; « Faite le » en 9e ou en 15e colonne');
// Une ligne tapée dans le planning : étiquette « ⏳… » à la place du numéro, référence « PLN-… », état vide
const lignePln = (ref, o) => { o = o || {}; const l = new Array(26).fill('');
  l[0] = '⏳' + ref.slice(4, 8); l[1] = o.chantier === undefined ? 'CHANTIER TEST 2' : o.chantier; l[2] = o.type || 'Mobilier'; l[3] = o.semaine === undefined ? '2026-S50' : o.semaine;
  l[4] = o.etat || ''; l[16] = ref; l[18] = o.heures === undefined ? '' : o.heures; l[25] = o.precision || ''; return l; };
const avecPrevision = g => { const t = g.classeurs.PLAN.feuilles['SÉRIES'].lignes[0]; t[18] = 'Heures prévues (fiche de fab)'; t[19] = 'Quantités : « 8x75 + 4x98 »'; t[25] = 'Précision (bâtiment, étage, zone)';
  g.classeurs.PLAN.feuilles['SÉRIES'].maxColonnes = 30; };
const REF_A = 'PLN-a3f9c1d2-0000-4000-8000-000000000001', REF_B = 'PLN-b7e2c1d2-0000-4000-8000-000000000002';

test('une série tapée dans le planning reçoit son numéro au passage : la ligne garde sa place, l’état devient « à planifier », jamais un second numéro', () => {
  const g = environnement();
  avecPrevision(g);
  envoyer(g, 'seb');      // B0001, par une fiche
  const se = g.classeurs.PLAN.feuilles['SÉRIES'];
  se.lignes.push(lignePln(REF_A, { heures: 6, precision: 'Bât. B, tablettes' }));
  g.now += 11 * 60 * 1000;
  const bilan = String(g.ctx.seriesPassage_());
  assert.ok(/planning : B0002/.test(bilan), bilan);
  const l = se.lignes[2];
  egal([l[0], l[1], l[2], l[3], l[4], l[12], l[13], l[16], l[18], l[25]], ['B0002', 'CHANTIER TEST 2', 'Mobilier', '2026-S50', 'à planifier', 'Planning', 'Planning', REF_A, 6, 'Bât. B, tablettes']);
  egal(se.lignes.length, 3, 'aucune ligne ajoutée : la ligne tapée est complétée sur place');
  const j = journal(g).filter(x => x[0] === REF_A);
  egal([j.length, j[0][1], j[0][13], j[0][14]], [1, 'B0002', 'écrit', 'bureau']);
  // le serveur a signé sa version dans RÉGLAGES ATELIER (ligne 4)
  const r4 = g.classeurs.PLAN.feuilles['RÉGLAGES ATELIER'].lignes[3];
  egal([/^Serveur de l’appli/.test(r4[0]), /^v11\.1[2-9]$/.test(r4[1])], [true, true], r4[1]);   // la version du serveur (v11.12 et suivantes)
  // les passages suivants : rien de plus, aucun mail
  g.mails.length = 0;
  g.now += 10 * 60 * 1000; g.ctx.seriesPassage_();
  g.now += 10 * 60 * 1000; g.ctx.seriesPassage_();
  egal([journal(g).length, se.lignes.length, se.lignes[2][0], g.mails.length], [2, 3, 'B0002', 0]);
  // la série suivante, par une fiche : le numéro d'après (jamais deux fois le même)
  envoyer(g, 'seb');
  egal(journal(g).map(x => x[1]), ['B0001', 'B0002', 'B0003']);
});

test('le numéro est donné même si l’écriture de la ligne échoue : au passage suivant la ligne est complétée, avec le MÊME numéro', () => {
  const g = environnement();
  const se = g.classeurs.PLAN.feuilles['SÉRIES'];
  se.lignes.push(lignePln(REF_A));
  // la série est inscrite au journal, puis le registre « tombe » avant l'écriture de la ligne
  g.ctx.serInscrire_(REF_A, { chantier: 'CHANTIER TEST 2', type: 'Mobilier', semaine: '2026-S50', demandeePar: 'Planning', auteur: 'Planning' }, 'bureau');
  egal([journal(g)[0][1], se.lignes[1][0]], ['B0001', '⏳a3f9']);
  g.now += 11 * 60 * 1000; g.ctx.seriesPassage_();
  egal([journal(g).length, se.lignes[1][0], se.lignes[1][4]], [1, 'B0001', 'à planifier']);
});

test('pas de numéro pour : une ligne annulée avant son numéro, un type inconnu (la raison est écrite une seule fois dans « Remarque »), une référence qui n’est pas celle du planning', () => {
  const g = environnement();
  const se = g.classeurs.PLAN.feuilles['SÉRIES'];
  se.lignes.push(lignePln(REF_A, { etat: 'annulée' }));
  se.lignes.push(lignePln(REF_B, { type: 'Type inventé' }));
  const autre = lignePln('PLN-c0000000-0000-4000-8000-000000000003'); autre[16] = 'fiche-xyz'; se.lignes.push(autre);
  const sansChantier = lignePln('PLN-d0000000-0000-4000-8000-000000000004', { chantier: '' }); se.lignes.push(sansChantier);
  g.now += 11 * 60 * 1000;
  const bilan = String(g.ctx.seriesPassage_());
  assert.ok(/refusées : 2/.test(bilan), bilan);
  egal([journal(g).length, se.lignes[1][0], se.lignes[2][0], se.lignes[3][0]], [0, '⏳a3f9', '⏳b7e2', '⏳c000']);
  assert.ok(/^Numéro refusé : le type « Type inventé » n’est pas dans la liste des types\.$/.test(se.lignes[2][15]), se.lignes[2][15]);
  assert.ok(/^Numéro refusé : le chantier est vide\.$/.test(se.lignes[4][15]), se.lignes[4][15]);
  g.now += 10 * 60 * 1000; g.ctx.seriesPassage_();
  egal(se.lignes[2][15].split('Numéro refusé').length, 2, 'la raison n’est pas réécrite à chaque passage');
  // le type corrigé dans le planning : la série est numérotée au passage suivant
  se.lignes[2][2] = 'Huisseries';
  g.now += 10 * 60 * 1000; g.ctx.seriesPassage_();
  egal([se.lignes[2][0], se.lignes[2][4], journal(g).length], ['B0001', 'à planifier', 1]);
});

test('le bouton de la page Séries : un conducteur numérote tout de suite (10 séries par appel au plus) ; un poseur est refusé ; séries éteintes : rien', () => {
  const g = environnement();
  const se = g.classeurs.PLAN.feuilles['SÉRIES'];
  for (let i = 1; i <= 11; i++) se.lignes.push(lignePln('PLN-' + ('0000' + i).slice(-4) + 'aaaa-0000-4000-8000-00000000000' + (i % 10), { type: 'Huisseries' }));
  egal(appel(g, 'kevin', 'seriesNumeroter').code, 'INTERDIT');
  egal(journal(g).length, 0);
  const r = appel(g, 'seb', 'seriesNumeroter');
  egal([r.ok, r.data.numerotees.length, r.data.numerotees[0], r.data.numerotees[9], r.data.reste], [true, 10, 'B0001', 'B0010', 1]);
  assert.ok(/10 séries numérotées : B0001, .*Il en reste 1 : appuyez encore\.$/.test(r.message), r.message);
  const r2 = appel(g, 'seb', 'seriesNumeroter');
  egal([r2.data.numerotees, r2.data.reste], [['B0011'], 0]);
  const r3 = appel(g, 'seb', 'seriesNumeroter');
  egal([r3.ok, r3.message, journal(g).length], [true, 'Aucune série n’attend son numéro dans le planning.', 11]);
  egal(new Set(journal(g).map(x => x[1])).size, 11, 'onze numéros différents');
  // séries éteintes
  const g2 = environnement({ allume: false });
  g2.classeurs.PLAN.feuilles['SÉRIES'].lignes.push(lignePln(REF_A));
  egal(appel(g2, 'seb', 'seriesNumeroter').code, 'INDISPONIBLE');
  g2.now += 11 * 60 * 1000; g2.ctx.seriesPassage_();
  egal([journal(g2).length, g2.classeurs.PLAN.feuilles['SÉRIES'].lignes[1][0]], [0, '⏳a3f9']);
  // la page : le bouton et son action
  const page = fs.readFileSync(path.join(__dirname, '..', 'series.html'), 'utf8');
  assert.ok(/id="btn-numeroter"/.test(page) && /action: 'seriesNumeroter'/.test(page) && /\$\('bloc-planning'\)\.hidden = !d\.conducteur;/.test(page));
});

test('plafond : 40 séries du planning par jour ; au-delà, les lignes attendent et Franck est prévenu', () => {
  const g = environnement();
  const se = g.classeurs.PLAN.feuilles['SÉRIES'];
  for (let i = 1; i <= 42; i++) se.lignes.push(lignePln('PLN-' + ('0000' + i).slice(-4) + 'bbbb-0000-4000-8000-0000000000' + ('0' + i).slice(-2), { type: 'Huisseries' }));
  for (let k = 0; k < 4; k++) appel(g, 'seb', 'seriesNumeroter');
  egal(journal(g).length, 40);
  g.mails.length = 0;
  const r = appel(g, 'seb', 'seriesNumeroter');
  egal([r.data.numerotees.length, r.data.reste, journal(g).length], [0, 2, 40]);
  assert.ok(/plafond du jour atteint/.test(r.message), r.message);
});

test('« Faite le » échangée avec « Matériaux » (planning 1.11) : le serveur lit les deux dispositions, écrit toujours aux bonnes colonnes ; sans « Faite le » ni en 9e ni en 15e : garde-fou', () => {
  const g = environnement();
  const se = g.classeurs.PLAN.feuilles['SÉRIES'], t = se.lignes[0];
  const t9 = t[8], t15 = t[14];
  t[8] = t15; t[14] = t9;      // nouvelle disposition
  const r = envoyer(g, 'seb');
  egal([r.ok, se.lignes[1][0], se.lignes[1][4], se.lignes[1][8], se.lignes[1][14], se.lignes[1][16] !== ''], [true, 'B0001', 'à planifier', '', '', true]);
  egal(journal(g)[0][13], 'écrit');
  // ni l'une ni l'autre : rien n'est écrit, la ligne attend
  t[8] = 'Autre chose';
  envoyer(g, 'seb');
  egal([journal(g)[1][13], se.lignes.length], ['à écrire', 2]);
  // remise comme avant (15e colonne) : la ligne est écrite au passage suivant
  t[8] = t9; t[14] = t15;
  g.now += 11 * 60 * 1000; g.ctx.seriesPassage_();
  egal([journal(g)[1][13], se.lignes.length, se.lignes[2][0]], ['écrit', 3, 'B0002']);
});

// ── après la relecture indépendante du 11/12/2026
test('(relecture) un échange des colonnes arrêté à moitié dans le planning : le serveur ne lit ni n’écrit le registre (garde-fou), il reprend une fois le déplacement fini', () => {
  const g = environnement();
  envoyer(g, 'seb');
  const se = g.classeurs.PLAN.feuilles['SÉRIES'], t0 = se.lignes[0].slice();
  egal(/^mat/i.test(String(t0[8]).normalize('NFD').replace(/[̀-ͯ]/g, '')), true, 'le registre d’essai a bien sa colonne « Matériaux » en 9e');
  // le premier déplacement seul : 15 → 9, les colonnes 9 à 14 glissent d'un cran
  const demi = t0.slice(); demi.splice(8, 0, demi.splice(14, 1)[0]);
  se.lignes[0] = demi;
  assert.throws(() => g.ctx.serRegistreOuvrir_(), /le déplacement de la colonne « Faite le » n’est pas terminé/);
  const avant = JSON.stringify(se.lignes);
  se.lignes.push(lignePln(REF_A));
  g.now += 11 * 60 * 1000;
  g.ctx.seriesPassage_();
  egal(se.lignes[se.lignes.length - 1][0], '⏳' + REF_A.slice(4, 8), 'aucun numéro écrit dans un onglet décalé');
  egal(JSON.stringify(se.lignes.slice(0, -1)), avant);
  // le second déplacement fait (10 → 15) : la nouvelle disposition, tout repart
  const neuf = t0.slice(); neuf[8] = t0[14]; neuf[14] = t0[8];
  se.lignes[0] = neuf;
  g.now += 11 * 60 * 1000;
  g.ctx.seriesPassage_();
  assert.ok(/^B\d{4}$/.test(se.lignes[se.lignes.length - 1][0]), String(se.lignes[se.lignes.length - 1][0]));
});

test('(relecture) une ligne annulée dans le planning PENDANT le passage (après la lecture du début) ne reçoit pas de numéro ; dix lignes refusées ne bloquent pas les suivantes', () => {
  const g = environnement();
  avecPrevision(g);
  const se = g.classeurs.PLAN.feuilles['SÉRIES'];
  se.lignes.push(lignePln(REF_A), lignePln(REF_B));
  const ligneA = se.lignes.length - 2, journal0 = journal(g).length;
  // Franck efface le « ⏳ » de la première entre la lecture du registre et son tour : simulé par la fonction appelée entre les deux
  const vraie = g.ctx.serRegistreAPrevision_;
  g.ctx.serRegistreAPrevision_ = sh => { se.lignes[ligneA][4] = 'annulée'; return vraie(sh); };
  const b = g.ctx.serNumeroterPlanning_();
  g.ctx.serRegistreAPrevision_ = vraie;
  egal([b.numerotees.length, b.reste, se.lignes[ligneA][0], /^B\d{4}$/.test(se.lignes[ligneA + 1][0]), journal(g).length - journal0], [1, 0, '⏳' + REF_A.slice(4, 8), true, 1], 'un seul numéro donné, à la seconde');
  // dix lignes refusées (type inconnu), puis une bonne : au premier passage les dix sont refusées, au suivant la bonne passe devant
  for (let i = 0; i < 10; i++) se.lignes.push(lignePln('PLN-c0000000-0000-4000-8000-00000000001' + i, { type: 'Type inventé' }));
  egal(g.ctx.serNumeroterPlanning_().refusees.length, 10);
  const REF_C = 'PLN-d1d1d1d1-0000-4000-8000-000000000009';
  se.lignes.push(lignePln(REF_C));
  const b2 = g.ctx.serNumeroterPlanning_();
  egal([b2.numerotees.length, /^B\d{4}$/.test(se.lignes[se.lignes.length - 1][0])], [1, true], 'la bonne ligne n’attend pas derrière les dix refusées');
});

test('(planning 1.17) une série PRÉVUE (« prévue a3f9 » dans N°) n’est JAMAIS numérotée par le serveur, ni signalée ; lancée (« ⏳a3f9 »), elle reçoit son numéro', () => {
  const g = environnement();
  avecPrevision(g);
  const se = g.classeurs.PLAN.feuilles['SÉRIES'];
  const l = lignePln(REF_A); l[0] = 'prévue ' + REF_A.slice(4, 8);
  se.lignes.push(l);
  const n = se.lignes.length - 1, journal0 = journal(g).length, avant = JSON.stringify(se.lignes);
  const b = g.ctx.serNumeroterPlanning_();
  g.now += 11 * 60 * 1000;
  g.ctx.seriesPassage_();
  egal([b.numerotees.length, b.refusees.length, se.lignes[n][0], journal(g).length - journal0, JSON.stringify(se.lignes) === avant], [0, 0, 'prévue a3f9', 0, true], 'rien n’est écrit nulle part');
  // lancée par le planning : son N° devient son étiquette, le passage suivant la numérote
  se.lignes[n][0] = '⏳' + REF_A.slice(4, 8);
  const b2 = g.ctx.serNumeroterPlanning_();
  egal([b2.numerotees.length, /^B\d{4}$/.test(se.lignes[n][0]), se.lignes[n][16]], [1, true, REF_A]);
});

console.log('\n' + reussis + ' test(s) réussi(s)' + (process.exitCode ? ' — DES TESTS ONT ÉCHOUÉ' : ''));

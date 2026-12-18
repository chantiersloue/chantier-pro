// Tests du lot 17 — LE POINT ATELIER DU LUNDI (planning/Point.gs, l'envoi dans Publication.gs, l'aperçu dans Planning.gs) :
//   node tests/lot17-point.test.js
// Contre le faux Google (aucun mail réel, aucune connexion). Tous les noms, chantiers, fournisseurs et adresses sont inventés.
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
const FICHIERS = ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'Point.gs', 'Affiche.gs', 'Planning.gs', 'Publication.gs'];
const ADRESSE = 'conducteur@loue-essai.example';
// Heure de Paris en novembre = heure universelle + 1
const paris = (jour, heure, minute) => Date.UTC(2026, 10, jour, heure - 1, minute || 0);
const LISTES = () => [
  ['N°', 'Chantier', 'Nom court (affiche)', 'Liste de saisie', '', 'Véhicule', 'Couleur', '', 'Autres cas', '', 'Tâches', '', 'Liste des chantiers', 'jamais mise à jour'],
  ['901', 'LES TILLEULS', 'Tilleuls', '', '', 'Plateau 1', '#FFE0B2', '', 'Absent', '', 'Huisseries', '', 'Mettre à jour maintenant', false],
  ['903', 'LES LILAS', '', '', '', 'Fourgon 2', '#C8E6C9', '', 'Congés', '', 'Placards', '', '', ''],
];
const SALARIES = () => [['Nom', 'Équipe', 'Véhicule habituel', 'Compte de l’appli'], ['Kévin L.', 'Pose', 'Plateau 1', 'poseur01']];
const CHANTIERS_APPLI = () => [['Numéro', 'Nom', 'Adresse', 'Conducteur', 'Actif', 'Dossier'], ['901', 'LES TILLEULS', '', 'cond01', 'oui', ''], ['903', 'LES LILAS', '', 'cond01', 'oui', '']];
const semaine = (lundi, atelier) => ({ lundi: lundi, publier: false, etat: '',
  pose: [{ nom: 'Kévin L.', vehicule: 'Plateau 1', jours: ['901 LES TILLEULS', '', '', '', ''], vehiculesJour: ['', '', '', '', ''] }],
  atelier: atelier });
// Une ligne de SÉRIES (24 colonnes) ; heures = « Heures prévues (fiche de fab) »
const serie = (numero, chantier, type, souhaitee, etat, heures) => [numero, chantier, type, souhaitee, etat || 'à planifier', '', '', '', '', '', '', '', 'poseur01', 'cond01', '', '', 'ref-' + (numero || 'sans') + '-aaaa', '',
  heures || '', '', '', '', '', ''];
const SERIES = () => [
  serie('B0012', 'LES TILLEULS', 'Huisseries', '2026-S48', '', 14),
  serie('B0103', 'LES LILAS', 'Étagères', '2026-S46'),
  serie('', 'LES LILAS', 'Plinthes', '2026-S49', 'à valider'),
  serie('B0013', 'LES TILLEULS', 'Huisseries', '2026-S49'),     // placée en S49, sa commande de portes est en retard
  serie('B0014', 'LES LILAS', 'Huisseries', '2026-S48'),        // placée mercredi de cette semaine, rien de commandé
  serie('B0105', 'LES LILAS', 'Étagères', '2026-S45', 'faite'),
];
// Les commandes : commandée le, fournisseur, famille, chantier, séries, résumé, …, livraison (colonne 10)
const commande = (le, fournisseur, famille, series, resume, livraison) => { const l = Array.from({ length: 23 }, () => ''); l[0] = le; l[1] = fournisseur; l[2] = famille; l[4] = series; l[5] = resume; l[9] = livraison || ''; return l; };
const COMMANDES = () => [
  commande('02/11/2026', 'FOURNISSEUR A', 'Portes', 'B0013', '12 portes', '2026-S47'),              // en retard (S47 est passée)
  commande('09/11/2026', 'FOURNISSEUR B', 'Quincaillerie', '', 'Paumelles', ''),                 // ARC manquant
  commande('16/11/2026', 'FOURNISSEUR C', 'Vitrage', '', 'Vitrages feuilletés', '2026-S48'),     // arrivage de la semaine
  commande('17/11/2026', 'FOURNISSEUR D', 'Divers', '', 'Colle', '2026-S48 ?'),                  // arrivage estimé : incertain
  commande('26/10/2026', 'FOURNISSEUR E', 'Bois massif', '', 'Avivés', '2026-S46 ?'),            // délai habituel dépassé
];
// Un planning complet (séries et commandes installées), lundi 23/11/2026 (semaine 2026-S48), avec le programme de publication
function monde(options) {
  const o = options || {};
  const g = creerFaux({ maintenant: o.maintenant || paris(23, 3, 0),
    classeurs: { PLANNING: { nom: 'Planning Loué', onglets: { 'LISTES': LISTES(), 'SALARIÉS': SALARIES() } }, APPLI: { nom: 'ChantierPro', onglets: { 'Chantiers': CHANTIERS_APPLI() } } },
    dossiers: { DOSSIER: 'Planning' }, actif: 'PLANNING',
    proprietes: Object.assign({ PLANNING_ID: 'PLANNING', APPLI_SHEET_ID: 'APPLI', DOSSIER_PLANNING_ID: 'DOSSIER' }, o.proprietes || {}) });
  const ctx = charger(g, o.fichiers || FICHIERS), ss = g.classeurs.PLANNING.api;
  const m = { g: g, ctx: ctx, ss: ss };
  [['2026-S48', '2026-11-23', [{ nom: 'Paul M.', jours: ['', '', 'B0014', '', ''] }]], ['2026-S49', '2026-11-30', [{ nom: 'Paul M.', jours: ['B0013', '', '', '', ''] }]]]
    .forEach(x => ctx.plgEcrireSemaine_(ss, ss.insertSheet(x[0], 0), semaine(x[1], x[2]), ctx.plgListes_(ss)));
  m.regler = valeur => ss.getSheetByName('RÉGLAGES ATELIER').getRange(8, 14).setValue(valeur);
  m.adresses = valeur => ss.getSheetByName('RÉGLAGES ATELIER').getRange(9, 14).setValue(valeur);
  m.a = (jour, heure, minute) => { g.maintenant = paris(jour, heure, minute); };
  m.etat = () => JSON.parse(g.proprietes.PUB_ETAT || '{}');
  m.ecritures = () => g.classeurs.PLANNING.onglets.reduce((n, f) => n + f.ecritures, 0);
  if (o.sansSeries) return m;
  ctx.srgInstaller_(ss);
  (o.series || SERIES()).forEach(l => g.onglet('PLANNING', 'SÉRIES').lignes.push(l.slice()));
  if (!o.sansCommandes) {
    ctx.cdgInstaller_(ss, '2026-11-23');
    const cde = o.commandes || COMMANDES();
    ss.getSheetByName('COMMANDES').getRange(2, 1, cde.length, 23).setValues(cde);
  }
  if (o.allume !== false) m.regler('oui');
  m.adresses(o.adresses === undefined ? ADRESSE : o.adresses);
  if (!o.sansNuit) ctx.passageDeNuit();        // le passage de 3 h du lundi : les états et les alertes sont calculés
  return m;
}
const R = (() => { const g = creerFaux({ classeurs: { P: { onglets: {} } }, actif: 'P' }); return charger(g, ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'Point.gs']); })();

console.log('Lot 17 — le point atelier : la règle');
test('six rubriques, tirées de ce qui est écrit dans SÉRIES et COMMANDES ; rien d’autre', () => {
  const s = (o) => { const l = Array.from({ length: 24 }, () => ''); Object.keys(o).forEach(k => { l[k - 1] = o[k]; }); return l; };
  const c = (o) => { const l = Array.from({ length: 23 }, () => ''); Object.keys(o).forEach(k => { l[k - 1] = o[k]; }); return l; };
  const p = R.ptPoint_([
    s({ 2: 'LES LILAS', 3: 'Plinthes', 4: '2026-S49', 5: 'à valider', 13: 'poseur01' }),
    s({ 1: 'B0012', 2: 'LES TILLEULS', 3: 'Huisseries', 4: '2026-S48', 5: 'à planifier', 22: 14, 23: 2, 26: 'Distri BAT E RDC' }),
    s({ 1: 'B0103', 2: 'LES LILAS', 3: 'Étagères', 4: '2026-S46', 5: 'à planifier' }),
    s({ 1: 'B0107', 2: 'LES LILAS', 3: 'Huisseries', 4: '', 5: 'à planifier', 22: '? code « hxx » inconnu' }),
    s({ 1: 'B0013', 2: 'LES TILLEULS', 3: 'Huisseries', 5: 'planifiée', 27: '⚠ en retard S47', 18: '|2026-S49|', 26: 'Palières BAT A' }),
    s({ 1: 'B0014', 2: 'LES LILAS', 3: 'Huisseries', 5: 'en cours', 18: '|2026-S48|' }),
    s({ 1: 'B0015', 2: 'LES LILAS', 3: 'Huisseries', 5: 'planifiée', 27: '▸ reçue', 18: '|2026-S48|' }),
    s({ 1: 'B0105', 2: 'LES LILAS', 3: 'Étagères', 5: 'faite', 27: '⚠ en retard S40' }),
  ], [
    c({ 1: '02/11/2026', 2: 'FOURNISSEUR A', 4: '901 LES TILLEULS', 6: '12 portes', 10: '2026-S47', 12: 'ARC reçu', 13: 'en retard' }),
    c({ 1: '09/11/2026', 2: 'FOURNISSEUR B', 6: 'Paumelles', 12: 'commandée', 13: 'ARC manquant' }),
    c({ 2: 'FOURNISSEUR C', 6: 'Vitrages', 10: '2026-S48', 12: 'ARC reçu' }),
    c({ 2: 'FOURNISSEUR D', 6: 'Colle', 10: '2026-S48 ?', 12: 'commandée' }),
    c({ 2: 'FOURNISSEUR E', 6: 'Avivés', 10: '2026-S46 ?', 12: 'commandée', 13: 'délai habituel dépassé' }),
    c({ 2: 'FOURNISSEUR F', 6: 'Chants', 10: '2026-S48', 12: 'reçue' }),
    c({ 2: 'FOURNISSEUR G', 6: 'Vis', 12: 'à commander', 13: 'à envoyer' }),
    c({ 2: 'FOURNISSEUR H', 6: 'Portes', 10: '2026-S48', 12: 'reçue partiellement' }),
  ], '2026-11-23', { aCommander: { Portes: ['B0014', 'B0015'], Vitrage: [] } });
  egal(p.semaine, '2026-S48');
  egal(p.rubriques.fiches, ['LES LILAS — Plinthes — souhaitée S49 — demandée par poseur01']);
  egal(p.rubriques.aPlanifier, ['B0103 — LES LILAS — Étagères — souhaitée S46 (dépassée) : heures non prévues', 'B0012 — LES TILLEULS — Huisseries — Distri BAT E RDC — souhaitée S48 : 14 h (2 j)',
    'B0107 — LES LILAS — Huisseries — sans semaine souhaitée : heures non calculées (code « hxx » inconnu)']);
  egal(p.heures, { total: 14, sans: 2 });
  egal(p.rubriques.retards, ['FOURNISSEUR A — 901 LES TILLEULS — 12 portes (ligne 2) : attendue S47, pas reçue',
    'FOURNISSEUR E — Avivés (ligne 6) : estimée S46 d’après le délai habituel, toujours sans ARC — incertain']);
  egal(p.rubriques.arc, ['FOURNISSEUR B — Paumelles (ligne 3) : commandée le 09/11, pas d’ARC']);
  egal(p.rubriques.arrivages, ['FOURNISSEUR C — Vitrages (ligne 4)', 'FOURNISSEUR D — Colle (ligne 5) — incertain : semaine estimée, pas d’ARC', 'FOURNISSEUR H — Portes (ligne 9) : reliquat attendu']);
  // une série faite n'est plus signalée ; « ▸ reçue » n'est pas un souci ; B0014 (en cours) n'a rien de commandé
  egal(p.rubriques.materiel, ['B0013 — LES TILLEULS — Palières BAT A — placée S49 — portes : en retard S47', 'B0014 — LES LILAS — en cours — portes : rien de commandé']);
  egal(p.autres, { 'à envoyer': 1 });
  egal(p.nb, 12);
});
test('(planning 1.13) une livraison annoncée ou estimée après la semaine du besoin est listée dans le point (« LIVRAISONS APRÈS LE BESOIN »), plus seulement comptée', () => {
  const c = (o) => { const l = Array.from({ length: 23 }, () => ''); Object.keys(o).forEach(k => { l[k - 1] = o[k]; }); return l; };
  const p = R.ptPoint_([], [
    c({ 2: 'FOURNISSEUR A', 6: 'Portes', 10: '2027-S04', 11: '2027-S02', 12: 'ARC reçu', 13: 'après le besoin' }),
    c({ 2: 'FOURNISSEUR B', 6: 'Vitrages', 10: '2027-S05 ?', 11: '2027-S03', 12: 'commandée', 13: 'estimée après le besoin' }),
  ], '2026-11-23');
  egal(p.rubriques.apres, ['FOURNISSEUR A — Portes (ligne 2) : livraison S04, besoin S02', 'FOURNISSEUR B — Vitrages (ligne 3) : livraison S05 (estimée, pas d’ARC), besoin S03']);
  egal(p.autres, {});
  assert.ok(/LIVRAISONS APRÈS LE BESOIN/.test(R.ptTexte_(p, {}).corps), R.ptTexte_(p, {}).corps);
});
test('le texte : les rubriques vides ne sont pas écrites ; 15 lignes au plus par rubrique, le reste est compté ; rien du tout : une phrase', () => {
  const vide = R.ptTexte_(R.ptPoint_([], [], '2026-11-23'), { lien: 'https://exemple.invalid/planning' });
  egal(vide.objet, 'Point atelier S48 : rien à signaler');
  assert.ok(/^Point atelier — semaine 48 \(lundi 23\/11\)\n\nRien à signaler/.test(vide.corps), vide.corps);
  assert.ok(/Le planning : https:\/\/exemple\.invalid\/planning$/.test(vide.corps));
  const s = n => { const l = Array.from({ length: 24 }, () => ''); l[0] = 'B' + ('000' + n).slice(-4); l[1] = 'LES LILAS'; l[2] = 'Huisseries'; l[3] = '2026-S50'; l[4] = 'à planifier'; l[21] = 3.5; l[22] = 0.5; return l; };
  const p = R.ptPoint_(Array.from({ length: 20 }, (x, i) => s(i + 1)), [], '2026-11-23');
  const t = R.ptTexte_(p, { notes: ['Une note.'] });
  egal(t.objet, 'Point atelier S48 : 20 ligne(s) à voir');
  const lignes = t.corps.split('\n');
  egal(lignes[2], 'SÉRIES À PLANIFIER (20) — 70 h prévues');
  egal(lignes.filter(l => /^- /.test(l)).length, 15);
  assert.ok(lignes.indexOf('… et 5 autre(s) : voir le Sheet') > -1 && lignes.indexOf('Une note.') > -1, t.corps);
  assert.ok(!/FICHES|COMMANDES EN RETARD|ARC MANQUANTS|ARRIVAGES/.test(t.corps), 'aucune rubrique vide');
  egal(R.ptTexte_(p, { max: 8 }).corps.split('\n').filter(l => /^- /.test(l)).length, 8);
});

console.log('\nLot 17 — le point atelier lu dans le Sheet (après le passage de la nuit)');
test('de bout en bout : les états et les alertes calculés la nuit donnent les six rubriques ; la lecture n’écrit rien', () => {
  const m = monde(), avant = m.ecritures();
  const p = m.ctx.ptgPoint_(m.ss, '2026-11-23');
  egal(m.ecritures(), avant, 'aucune écriture');
  egal(p.rubriques.fiches, ['LES LILAS — Plinthes — souhaitée S49 — demandée par poseur01']);
  egal(p.rubriques.aPlanifier, ['B0103 — LES LILAS — Étagères — souhaitée S46 (dépassée) : heures non prévues', 'B0012 — LES TILLEULS — Huisseries — souhaitée S48 : 14 h (2 j)']);
  egal(p.rubriques.retards.map(l => l.replace(/^.*\(ligne/, '(ligne')), ['(ligne 2) : estimée S46 d’après le délai habituel, toujours sans ARC — incertain', '(ligne 3) : attendue S47, pas reçue']);      // (planning 1.31) la nuit a rangé COMMANDES : les commandes passées de la plus ancienne à la plus récente
  assert.ok(p.rubriques.arc.some(l => /^FOURNISSEUR B — Paumelles \(ligne 4\) : commandée le 09\/11, pas d’ARC$/.test(l)), j(p.rubriques.arc));
  assert.ok(p.rubriques.arrivages.some(l => /^FOURNISSEUR C — Vitrages feuilletés \(ligne 5\)$/.test(l)), j(p.rubriques.arrivages));
  assert.ok(p.rubriques.arrivages.some(l => /^FOURNISSEUR D — Colle \(ligne 6\) — incertain : semaine estimée, pas d’ARC$/.test(l)), j(p.rubriques.arrivages));
  egal(p.rubriques.materiel, ['B0013 — LES TILLEULS — placée S49 — portes : en retard S47', 'B0014 — LES LILAS — placée S48 — portes : rien de commandé']);
  egal(p.notes, []);
});
test('les commandes pas installées, ou pas recalculées aujourd’hui : c’est dit, rien n’est inventé ; les séries pas installées : pas de point', () => {
  const sans = monde({ sansCommandes: true });
  const p = sans.ctx.ptgPoint_(sans.ss, '2026-11-23');
  egal([p.rubriques.retards, p.rubriques.arc, p.rubriques.arrivages, p.rubriques.materiel], [[], [], [], []]);
  assert.ok(/commandes d’atelier ne sont pas installées/.test(p.notes[0]), j(p.notes));
  const m = monde();
  const demain = m.ctx.ptgPoint_(m.ss, '2026-11-24');
  assert.ok(demain.notes.some(n => /le dernier calcul des commandes date du 23\/11\/2026/.test(n)), j(demain.notes));
  const nu = monde({ sansSeries: true });
  egal(nu.ctx.ptgPoint_(nu.ss, '2026-11-23'), null);
});
test('menu « Point atelier : aperçu » : le même texte dans une fenêtre, 8 lignes par rubrique, dit si le mail est allumé ; ni mail ni écriture', () => {
  const m = monde(), avant = m.ecritures();
  m.a(23, 9, 0);
  const r = m.ctx.menuPointAtelier(), a = m.g.ui.alertes[m.g.ui.alertes.length - 1];
  egal([a.titre, m.g.mails.length, m.ecritures() - avant], [r.objet, 0, 0]);
  assert.ok(/SÉRIES À PLANIFIER \(2\) — 14 h prévues, 1 série\(s\) sans heures/.test(a.texte) && /Le mail du lundi à 7 h est ALLUMÉ/.test(a.texte), a.texte);
  m.regler('non');
  m.ctx.menuPointAtelier();
  assert.ok(/Le mail du lundi à 7 h est ÉTEINT/.test(m.g.ui.alertes[m.g.ui.alertes.length - 1].texte));
});

console.log('\nLot 17 — l’envoi du lundi (programme de publication)');
test('lundi avant 7 h : rien ; à 7 h 05 : UN mail, à la seule adresse du réglage, avec le lien du Sheet ; ensuite plus rien de la semaine', () => {
  const m = monde();
  m.a(23, 6, 50); egal([m.ctx.passagePublication(), m.g.mails.length], ['rien à faire', 0]);
  m.a(23, 7, 5); egal(m.ctx.passagePublication(), 'point atelier : envoyé');
  egal(m.g.mails.length, 1);
  const mail = m.g.mails[0];
  egal([Object.keys(mail).sort(), mail.to], [['body', 'subject', 'to'], ADRESSE]);
  assert.ok(/^Point atelier S48 : \d+ ligne\(s\) à voir$/.test(mail.subject), mail.subject);
  ['ANCIENNES FICHES « À VALIDER » (à annuler dans l’appli, page Séries) (1)', 'SÉRIES À PLANIFIER (2) — 14 h prévues, 1 série(s) sans heures', 'COMMANDES EN RETARD (2)', 'ARC MANQUANTS', 'ARRIVAGES DE LA SEMAINE', 'SÉRIES PLACÉES AVANT L’ARRIVÉE DE LEUR MATÉRIEL (2)',
    'Le planning : https://docs.google.com/spreadsheets/d/PLANNING', 'Pour ne plus recevoir ce point : onglet RÉGLAGES ATELIER'].forEach(t => assert.ok(mail.body.indexOf(t) > -1, t + '\n' + mail.body));
  assert.ok(mail.body.indexOf('passage de la nuit') < 0, 'la nuit a tourné : pas de mise en garde');
  egal([m.etat().point.semaine, /^envoyé le 23\/11 à 7 h 05$/.test(m.etat().point.dernier)], ['2026-S48', true]);
  m.a(23, 7, 15); egal([m.ctx.passagePublication(), m.g.mails.length], ['rien à faire', 1]);
  m.a(25, 10, 0); egal([m.ctx.passagePublication(), m.g.mails.length], ['rien à faire', 1]);
  m.a(30, 7, 5); m.ctx.passagePublication(); egal([m.g.mails.length, m.etat().point.semaine], [2, '2026-S49'], 'le lundi suivant : le point de la semaine 49');
  assert.ok(/passage de la nuit n’a pas tourné aujourd’hui \(dernier : 2026-11-23\)/.test(m.g.mails[1].body), 'la nuit du 30 n’a pas tourné : c’est dit');
});
test('réglage « non » (ou vide) : rien ne part ; allumé le mardi : il part au passage suivant ; allumé le jeudi : il attend lundi', () => {
  const m = monde({ allume: false });
  m.a(23, 7, 5); egal([m.ctx.passagePublication(), m.g.mails.length], ['rien à faire', 0]);
  m.regler('non'); m.a(23, 8, 0); m.ctx.passagePublication(); egal(m.g.mails.length, 0);
  m.regler('oui'); m.a(24, 14, 0); egal([m.ctx.passagePublication(), m.g.mails.length], ['point atelier : envoyé', 1]);
  const n = monde({ allume: false });
  n.regler('oui'); n.a(26, 9, 0); egal([n.ctx.passagePublication(), n.g.mails.length], ['rien à faire', 0]);
});
test('les destinataires sont la case de RÉGLAGES ATELIER : vide ou illisible, rien ne part et « Vérifier » le dit ; plusieurs adresses séparées par des virgules ; 5 au plus', () => {
  ['', 'pas une adresse', 'a@loue-essai, b'].forEach(a => {
    const m = monde({ adresses: a });
    m.a(23, 7, 5);
    egal([m.ctx.passagePublication(), m.g.mails.length], ['point atelier : adresse absente', 0], a);
    assert.ok(/Point atelier du lundi : allumé ; adresses \(onglet RÉGLAGES ATELIER\) : AUCUNE lisible : rien ne partira/.test(m.ctx.verifierPublication()), m.ctx.verifierPublication());
  });
  const m = monde({ adresses: 'a@loue-essai.example, b@loue-essai.example ; A@loue-essai.example,pas une adresse' }); m.a(23, 7, 5);
  egal([m.ctx.passagePublication(), m.g.mails.length, m.g.mails[0].to], ['point atelier : envoyé', 1, 'a@loue-essai.example,b@loue-essai.example']);
  const v = m.ctx.verifierPublication();
  assert.ok(/✅ Point atelier du lundi : allumé ; adresses \(onglet RÉGLAGES ATELIER\) : 2 réglée\(s\), 1 illisible\(s\) ou en trop \(5 au plus\) ; dernier : envoyé le 23\/11 à 7 h 05 ; mails encore possibles aujourd’hui : 100/.test(v), v);
  assert.ok(v.indexOf('loue-essai') < 0, '« Vérifier » n’affiche jamais les adresses');
  const r = m.ctx.pvAdresses_(['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(x => x + '@loue-essai.example').join(','));
  egal([r.adresses.length, r.refusees], [5, 2]);
  // aucune adresse dans le code, plus de propriété
  const code = fs.readFileSync(path.join(__dirname, '..', 'planning', 'Publication.gs'), 'utf8');
  assert.ok(code.indexOf('POINT_ATELIER_MAIL') < 0);
});
test('l’envoi échoue : 3 essais dans la journée, pas un toutes les 10 minutes ; le lendemain il réessaie ; une publication n’est jamais empêchée', () => {
  const m = monde();
  m.g.mailPanne = 'Service indisponible';
  m.ss.getSheetByName('2026-S48').getRange(2, 2).setValue(true);     // « Publier » coché
  m.a(23, 7, 5);
  const r = m.ctx.passagePublication();
  assert.ok(/2026-S48 : publiée ; point atelier : ⚠ Service indisponible/.test(r), r);
  assert.ok(m.etat().semaines['2026-11-23'], 'la publication est faite et gardée malgré l’échec du mail');
  [15, 25, 35, 45].forEach(mn => { m.a(23, 7, mn); m.ctx.passagePublication(); });
  egal([m.etat().point.essais, m.etat().point.essaisLe, m.etat().point.semaine, m.g.mails.length], [3, '2026-11-23', undefined, 0]);
  assert.ok(/^⚠ pas envoyé le 23\/11 à 7 h 25 \(Service indisponible\)$/.test(m.etat().point.dernier), m.etat().point.dernier);
  m.g.mailPanne = '';
  m.a(23, 9, 0); egal([m.ctx.passagePublication(), m.g.mails.length], ['rien à faire', 0], 'plus d’essai aujourd’hui');
  m.a(24, 7, 5); egal([m.ctx.passagePublication(), m.g.mails.length, m.etat().point.semaine], ['point atelier : envoyé', 1, '2026-S48']);
});
test('envoyerPointAtelier (à la main) : part tout de suite avec « [ESSAI] », même éteint et un jeudi ; ne compte pas pour le lundi', () => {
  const m = monde({ allume: false });
  m.a(26, 15, 0);
  egal(m.ctx.envoyerPointAtelier(), 'point atelier : essai envoyé');
  egal([m.g.mails.length, m.g.mails[0].to, /^\[ESSAI\] Point atelier S48 : /.test(m.g.mails[0].subject), m.etat().point.semaine], [1, ADRESSE, true, undefined]);
  const sans = monde({ adresses: '' });
  egal([sans.ctx.envoyerPointAtelier(), sans.g.mails.length], ['point atelier : adresse absente', 0]);
});
test('sans Point.gs, ou sans les séries : le passage de 10 minutes ne change pas', () => {
  const m = monde({ fichiers: FICHIERS.filter(f => f !== 'Point.gs'), sansNuit: true });
  m.a(23, 7, 5); egal([m.ctx.passagePublication(), m.g.mails.length], ['rien à faire', 0]);
  const n = monde({ sansSeries: true, sansNuit: true, allume: false });
  n.a(23, 7, 5); egal([n.ctx.passagePublication(), n.g.mails.length], ['rien à faire', 0]);
});

console.log('\nLot 17 — ce qui ne doit jamais arriver');
test('Point.gs ne fait que lire : ni envoi, ni Drive, ni réglage du script, ni écriture ; le programme du planning n’envoie toujours rien', () => {
  const lire = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  const code = lire('planning/Point.gs').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n');
  ['MailApp', 'GmailApp', 'DriveApp', 'UrlFetchApp', 'openById', 'PropertiesService', 'ScriptApp', 'setValue', 'setValues', 'clearContent', 'deleteRow', 'insertRow', 'mailto:'].forEach(x => assert.ok(code.indexOf(x) < 0, x + ' dans Point.gs'));
  const planning = lire('A-COLLER-PLANNING/1-Programme-du-planning.gs'), publication = lire('A-COLLER-PLANNING/2-Programme-de-publication.gs');
  ['MailApp', 'GmailApp'].forEach(x => assert.ok(planning.split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n').indexOf(x) < 0, x + ' dans le programme du planning'));
  assert.ok(planning.indexOf('function ptgPoint_') > -1 && publication.indexOf('function ptgPoint_') > -1 && publication.indexOf('function pubPoint_') > -1);
  egal((publication.match(/MailApp\.sendEmail\(/g) || []).length, 1);
});

console.log('\n' + reussis + ' test(s) réussi(s)' + (process.exitCode ? ' — DES TESTS ONT ÉCHOUÉ' : ''));

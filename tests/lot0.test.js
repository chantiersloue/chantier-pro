// Tests du lot 0 (sécurité) : node tests/lot0.test.js
'use strict';
// Le numéro de version du serveur est lu dans apps-script/Config.gs : un nouveau lot ne fait plus changer ce fichier de tests
const VERSION_SERVEUR = (/VERSION_API = '([^']+)'/.exec(require('fs').readFileSync(require('path').join(__dirname, '..', 'apps-script', 'Config.gs'), 'utf8')) || [])[1];
const assert = require('assert');
const { creerGoogle, chargerScript } = require('./gas-harness');

const FRANCK = 'franck@loue.test', SEB = 'seb@loue.test', ATELIER = 'atelier@loue.test', ARCHI = 'archi@externe.test';
const SIG = 'data:image/png;base64,iVBORw0KGgo=';
const PHOTO = { data: '/9j/4AAQSkZJRg==', mimeType: 'image/jpeg', label: 'Photo 1' };

function environnement(options = {}) {
  const google = creerGoogle(Object.assign({
    proprietes: { DRIVE_ROOT_ID: 'RACINE', DRIVE_PLANNING_ID: 'PLANNING' },
    feuilles: {
      'Contacts': [
        ['Nom', 'Role', 'Email', 'ChefEquipe', 'Destinataire', 'ConducteurDefaut', 'ChefAtelier', 'absenceNotif'],
        ['Franck PAVAGEAU', 'Conducteur de travaux', FRANCK, 'O', 'N', 'O', 'N', 'O'],
        ["Sébastien L'ÉQUIPE", 'Conducteur de travaux', SEB, 'O', 'N', 'N', 'N', 'N'],
        ['Thomas', "Chef d'atelier", ATELIER, 'N', 'N', 'N', 'O', 'N'],
      ],
      'Contacts notes': [['Nom', 'Email'], ['Archi', ARCHI]],
      'Chantiers': [['Nom', 'Référence', 'Statut', 'Conducteur'], ['CHANTIER TEST 1', 'LIEU', 'En cours', "Sébastien L'ÉQUIPE"]],
      'Prise de Cote': [['', 'REF']],
      'Fabrication': [['Ref']],
    },
  }, options));
  const racine = google.creerElement('dossier', 'Loué Menuiserie - Chantiers', null, { id: 'RACINE' });
  google.creerElement('dossier', 'Planning', null, { id: 'PLANNING' });
  google.racine = racine;
  google.ctx = chargerScript(google);
  return google;
}
function poster(g, payload) {
  return JSON.parse(g.ctx.doPost({ postData: { contents: JSON.stringify(payload) } }).contenu);
}
// Lot 2 : l'alerte à Franck « Document à classer » (chantier inconnu → _À CLASSER) n'est pas un destinataire de la fiche
const destinatairesDe = g => g.mails.filter(m => !/^\[Loué App\] Document à classer/.test(m.sujet)).map(m => m.to).sort();
const journal = g => (g.feuilles['Journal'] ? g.feuilles['Journal'].lignes.slice(1) : []);
const pdfHtml = g => g.mails.length ? g.mails[0].opts.attachments[0].contenu : '';

let reussis = 0;
function test(nom, fn) {
  try { fn(); reussis++; console.log('  ✓ ' + nom); }
  catch (e) { console.log('  ✗ ' + nom + '\n    ' + e.message); process.exitCode = 1; }
}

console.log('Lot 0 — envois normaux (adresses du Sheet), comme avant');

test('note de réunion : destinataires du Sheet servis normalement + copie au conducteur du chantier (lot 1)', () => {
  const g = environnement();
  const r = poster(g, { type: 'note', chantier: 'CHANTIER TEST 1', auteur: 'Franck', date: '29/10/2026', objet: 'Réunion',
    commentaires: 'RAS', destinataires: [FRANCK, ARCHI], photosBase64: [PHOTO] });
  assert.strictEqual(r.status, 'ok');
  assert.deepStrictEqual(destinatairesDe(g), [ARCHI, FRANCK, SEB].sort());
  assert.ok(g.mails.every(m => m.sujet.indexOf('Note de réunion') > -1 && !m.opts.bcc));
  assert.strictEqual(journal(g).length, 0);
});

test('cotes : conducteur calculé par le serveur, ligne écrite dans le Sheet', () => {
  const g = environnement();
  poster(g, { type: 'cotes', chantier: 'CHANTIER TEST 1', batiment: 'A', auteur: 'Killian', conducteur: "Sébastien L'ÉQUIPE",
    date: '29/10/2026', socle: 'NON', commentaires: '', lignes: [{ logt: '12', piece: 'Chambre', haut: '2495', lep: '-5' }] });
  assert.deepStrictEqual(destinatairesDe(g), [SEB]);
  const ligne = g.feuilles['Prise de Cote'].lignes[1];
  assert.strictEqual(ligne[1], 'CHANTIER TEST 1');
  assert.strictEqual(ligne[8], '-5', 'une cote négative reste une cote');
});

test('cotes : conducteur inconnu → Franck (plus de destinataire vide)', () => {
  const g = environnement();
  poster(g, { type: 'cotes', chantier: 'X', conducteur: 'Personne', lignes: [] });
  assert.deepStrictEqual(destinatairesDe(g), [FRANCK]);
});

test('fabrication : chef d\'atelier + conducteur, PDF unique par mail', () => {
  const g = environnement();
  poster(g, { type: 'fabrication', chantier: 'CHANTIER TEST 1', auteur: 'Franck', conducteur: 'Franck PAVAGEAU',
    chefAtelier: 'Thomas', date: '29/10/2026', delai: 'S48', commentaires: '<span style="color: rgb(179, 46, 46);">Urgent</span>',
    photosBase64: [], blocs: [] });
  assert.deepStrictEqual(destinatairesDe(g), [ATELIER, FRANCK].sort());
  assert.ok(pdfHtml(g).indexOf('<span style="color:rgb(179, 46, 46)">Urgent</span>') > -1, 'la mise en forme autorisée est gardée');
});

test('fabrication : un mail en échec ne fait plus planter la fiche (reporté)', () => {
  const g = environnement({ mailEnPanne: true });
  const r = poster(g, { type: 'fabrication', chantier: 'CHANTIER TEST 1', conducteur: 'Franck PAVAGEAU', blocs: [] });
  assert.strictEqual(r.status, 'ok');
  assert.strictEqual(g.feuilles['Fabrication'].lignes.length, 2, 'la fiche est enregistrée');
  assert.strictEqual(g.feuilles['Mails en attente'].lignes.length, 3, '2 mails reportés');
});

['bordereau-orga', 'bordereau-materiaux'].forEach(type => test(type + ' : envoi et dossier du bordereau (lot 1.5)', () => {
  const g = environnement();
  poster(g, { type, chantier: 'CHANTIER TEST 1', date: '29/10/2026', heure: '10:00', soussigne: 'Franck', preneur: 'M. X',
    typeDoc: 'Pass GENERAL', nombre: '2', sigLoue: SIG, sigPreneur: SIG, destinataires: [FRANCK], photosBase64: [PHOTO] });
  assert.deepStrictEqual(destinatairesDe(g), [FRANCK, SEB].sort(), 'destinataire choisi + copie au conducteur du chantier');
  const chantier = g.racine.enfants.find(e => e.nom === 'CHANTIER TEST 1');
  const sous = chantier.enfants.find(e => e.nom === '05 - CHANTIER').enfants.find(e => e.nom === (type === 'bordereau-orga' ? 'ORGANIGRAMME' : 'BORDEREAUX MATERIAUX'));
  assert.ok(sous.enfants.length === 1, 'PDF rangé dans le dossier du bordereau');
  assert.ok(!chantier.enfants.some(e => e.nom === 'Quitus'), 'plus jamais dans « Quitus »');
  assert.ok(pdfHtml(g).indexOf(SIG) > -1, 'la signature est dans le PDF');
}));

test('quitus : envoi normal', () => {
  const g = environnement();
  poster(g, { type: 'quitus', chantier: 'CHANTIER TEST 1', date: '29/10/2026', intervenant: 'Client', solde: 'OUI',
    sigLoue: SIG, sigIntervenant: SIG, destinataires: [SEB], photosBase64: [] });
  assert.deepStrictEqual(destinatairesDe(g), [SEB]);
});

test('absence : destinataires « absenceNotif » calculés + email perso connu', () => {
  const g = environnement();
  poster(g, { type: 'absence', nom: 'Killian', dateAbsence: '30/10/2026', signature: SIG, emailPerso: SEB, destinataires: [] });
  assert.deepStrictEqual(destinatairesDe(g), [FRANCK, SEB].sort());
});

test('réception support : conducteur + destinataire supplémentaire connus', () => {
  const g = environnement();
  poster(g, { type: 'reception-support', chantier: 'CHANTIER TEST 1', lotLabel: 'Menuiserie Intérieure', signature: SIG,
    points: [{ label: 'Planéité', state: 'ok', comment: '', photos: [] }], conducteurEmail: SEB, destSupp: FRANCK });
  assert.deepStrictEqual(destinatairesDe(g), [FRANCK, SEB].sort());
});

test('attestation : conducteur absent → conducteur du chantier', () => {
  const g = environnement();
  poster(g, { type: 'attestation', typeAttest: 'autre', typeLabel: 'Mise en œuvre', chantier: 'CHANTIER TEST 1',
    signataire: 'Franck PAVAGEAU', objet: 'Pose OK', photos: [], signature: SIG, conducteurEmail: '' });
  assert.deepStrictEqual(destinatairesDe(g), [SEB]);
});

console.log('Lot 0 — adresses tapées à la main (« libres »)');

test('adresse libre : mail au contenu imposé, PJ renommée, copie cachée au conducteur, journal', () => {
  const g = environnement();
  poster(g, { type: 'quitus', chantier: 'CHANTIER TEST 1', intervenant: 'Client <b>gras</b>',
    description: 'Cliquez sur http://arnaque.test', destinataires: ['client@gmail.test'], photosBase64: [] });
  assert.strictEqual(g.mails.length, 2, 'le client + la copie habituelle au conducteur du chantier');
  const m = g.mails.find(x => x.to === 'client@gmail.test');
  assert.strictEqual(m.sujet, 'Loué Menuiserie — Quitus — CHANTIER TEST 1');
  assert.ok(m.texte.indexOf('arnaque') < 0 && !m.opts.htmlBody, 'aucun texte libre dans le mail');
  assert.strictEqual(m.opts.bcc, SEB, 'conducteur du chantier en copie cachée');
  assert.ok(/^Loue Menuiserie - Quitus - \d{4}-\d{2}-\d{2}\.pdf$/.test(m.opts.attachments[0].nom));
  assert.deepStrictEqual(journal(g).map(l => l[4]), ['envoyé']);
});

test('adresse libre : chantier inventé → absent du sujet, copie à Franck', () => {
  const g = environnement();
  poster(g, { type: 'quitus', chantier: 'Gagnez un iPhone !', destinataires: ['x@y.test'], photosBase64: [] });
  const libre = g.mails.find(x => x.to === 'x@y.test');
  assert.strictEqual(libre.sujet, 'Loué Menuiserie — Quitus');
  assert.strictEqual(libre.opts.bcc, FRANCK);
});

test('adresse libre : 3e adresse sur une fiche refusée, une seule alerte par jour', () => {
  const g = environnement();
  poster(g, { type: 'note', chantier: 'CHANTIER TEST 1', destinataires: ['a@x.test', 'b@x.test', 'c@x.test', 'd@x.test'] });
  const libres = g.mails.filter(m => m.to !== FRANCK && m.to !== SEB);   // SEB : copie au conducteur du chantier
  assert.strictEqual(libres.length, 2);
  const alertes = g.mails.filter(m => m.to === FRANCK && m.sujet.indexOf('Envoi refusé') > -1);
  assert.strictEqual(alertes.length, 1, 'une seule alerte');
  assert.deepStrictEqual(journal(g).map(l => l[4]).sort(), ['envoyé', 'envoyé', 'refusé', 'refusé']);
});

test('adresse libre : plafond de 10 par jour pour toute l\'appli', () => {
  const g = environnement({ quota: 100 });
  for (let i = 0; i < 6; i++) {
    poster(g, { type: 'quitus', chantier: 'CHANTIER TEST 1', destinataires: ['p' + i + '@x.test', 'q' + i + '@x.test'] });
  }
  const envoyes = journal(g).filter(l => l[4] === 'envoyé').length;
  const refuses = journal(g).filter(l => l[4] === 'refusé').length;
  assert.strictEqual(envoyes, 10);
  assert.strictEqual(refuses, 2);
});

// Règle de Franck du 16/11/2026 (D5-25) : le chemin des adresses tapées à la main ne doit JAMAIS changer, quel que soit le
// sort fait plus tard aux adresses connues (mail unique en copie cachée). Les deux tests « photographie » qui suivent ne
// regardent QUE ce chemin : ils devront passer SANS ÊTRE MODIFIÉS le jour où le mail unique sera codé.
const FICHE_MIXTE = { type: 'note', chantier: 'CHANTIER TEST 1', auteur: 'Franck', date: '29/10/2026', objet: 'Réunion <script>',
  commentaires: 'Texte libre de la fiche', destinataires: [FRANCK, ARCHI, 'client@gmail.test', 'voisin@orange.test', 'troisieme@x.test'] };
const TEXTE_IMPOSE = 'Bonjour,\n\nVeuillez trouver ci-joint le document « Note de réunion » établi par Loué Menuiserie.\n\nCordialement,\nLoué Menuiserie';
const estLibre = a => /gmail\.test|orange\.test|x\.test/.test(String(a));
test('photographie (FIGÉE) du chemin des adresses tapées à la main : un mail séparé par adresse, texte imposé, plafonds, copie cachée au conducteur', () => {
  const g = environnement();
  assert.strictEqual(poster(g, FICHE_MIXTE).status, 'ok');
  const libres = g.mails.filter(m => estLibre(m.to));
  assert.deepStrictEqual(libres.map(m => [m.to, m.sujet, m.opts.bcc, m.opts.name, !!m.opts.htmlBody, m.opts.attachments.length]), [
    ['client@gmail.test', 'Loué Menuiserie — Note de réunion — CHANTIER TEST 1', SEB, 'Loué Menuiserie', false, 1],
    ['voisin@orange.test', 'Loué Menuiserie — Note de réunion — CHANTIER TEST 1', SEB, 'Loué Menuiserie', false, 1]], 'un mail par adresse tapée à la main, 2 par fiche au plus, conducteur du chantier en copie cachée');
  libres.forEach(m => {
    assert.strictEqual(m.texte, TEXTE_IMPOSE, 'texte imposé, rien de la fiche');
    assert.ok(/^Loue Menuiserie - Note de réunion - \d{4}-\d{2}-\d{2}\.pdf$/.test(m.opts.attachments[0].nom), m.opts.attachments[0].nom);
  });
  // une adresse tapée à la main n'est jamais mêlée à un autre mail (ni destinataire, ni copie, ni copie cachée)
  g.mails.forEach(m => {
    const toutes = [m.to, m.opts.cc, m.opts.bcc].filter(Boolean).join(',').split(/[,;]+/).map(x => x.trim()).filter(Boolean);
    assert.ok(toutes.filter(estLibre).length <= 1 && (toutes.filter(estLibre).length === 0 || estLibre(m.to)), 'mail à ' + toutes.join(', '));
  });
  // la troisième adresse libre : refusée, journalisée, une alerte à Franck
  assert.strictEqual(g.mails.filter(m => [m.to, m.opts.bcc].join(',').indexOf('troisieme@x.test') > -1).length, 0);
  assert.deepStrictEqual(journal(g).map(l => [l[3], l[4]]), [['client@gmail.test', 'envoyé'], ['voisin@orange.test', 'envoyé'], ['troisieme@x.test', 'refusé']]);
  assert.ok(/copie cachée à seb@loue\.test/.test(journal(g)[0][5]) && /plus de 2 adresses libres sur la même fiche/.test(journal(g)[2][5]));
  assert.strictEqual(g.mails.filter(m => m.to === FRANCK && /Envoi refusé/.test(m.sujet)).length, 1);
  // plafond de 10 adresses libres par jour pour toute l'appli : inchangé
  for (let i = 0; i < 5; i++) poster(g, { type: 'quitus', chantier: 'CHANTIER TEST 1', destinataires: ['p' + i + '@x.test', 'q' + i + '@x.test'] });
  assert.strictEqual(journal(g).filter(l => l[4] === 'envoyé').length, 10);
  assert.ok(journal(g).filter(l => l[4] === 'refusé').some(l => /plafond de 10 adresses libres par jour/.test(l[5])));
  assert.strictEqual(g.mails.filter(m => estLibre(m.to)).length, 10, 'dix mails « libres » dans la journée, pas un de plus');
});
test('photographie (FIGÉE) : mail à une adresse tapée à la main REPORTÉ faute de quota — une ligne « Mails en attente » au texte imposé, copie cachée au conducteur ; le renvoi l’envoie tel quel', () => {
  const g = environnement({ quota: 21 });   // 20 destinataires sont réservés à Franck : il n'en reste qu'un pour les autres
  poster(g, { type: 'quitus', chantier: 'CHANTIER TEST 1', destinataires: ['client@gmail.test'] });
  assert.strictEqual(g.mails.filter(m => estLibre(m.to)).length, 0, 'pas envoyé : il faudrait 2 destinataires (l’adresse et le conducteur en copie cachée)');
  const attente = g.feuilles['Mails en attente'].lignes.slice(1).filter(l => estLibre(l[3]));
  assert.strictEqual(attente.length, 1);
  const l = attente[0];
  assert.deepStrictEqual([l[1], l[2], l[3], l[4], l[5], l[7], l[10], l[13]], ['quitus', 'CHANTIER TEST 1', 'client@gmail.test', SEB, 'Loué Menuiserie — Quitus — CHANTIER TEST 1', '', 'en attente', 'libre']);
  assert.strictEqual(l[6], 'Bonjour,\n\nVeuillez trouver ci-joint le document « Quitus » établi par Loué Menuiserie.\n\nCordialement,\nLoué Menuiserie');
  assert.ok(/^Loue Menuiserie - Quitus - \d{4}-\d{2}-\d{2}\.pdf$/.test(l[9]), l[9]);
  assert.ok(journal(g).some(x => x[3] === 'client@gmail.test' && x[4] === 'reporté'));
  // le lendemain, le quota est revenu : le renvoi envoie CE mail, à l'identique
  g.etat.quota = 100;
  g.ctx.renvoyerMailsEnAttente();
  const m = g.mails.filter(x => x.to === 'client@gmail.test');
  assert.strictEqual(m.length, 1);
  assert.deepStrictEqual([m[0].sujet, m[0].opts.bcc, m[0].texte, !!m[0].opts.htmlBody], ['Loué Menuiserie — Quitus — CHANTIER TEST 1', SEB, l[6], false]);
  assert.ok(/^Loue Menuiserie - Quitus - /.test(m[0].opts.attachments[0].nom));
  assert.strictEqual(l[10], 'envoyé');
});
// Ce test-ci décrit le comportement ACTUEL des adresses connues du Sheet. Il est APPELÉ À CHANGER le jour du mail unique
// (docs/lot5-mail-unique.md) : c'est lui qu'on réécrira, pas les deux « photographies » ci-dessus.
test('adresses connues du Sheet, comportement actuel (appelé à changer avec le mail unique) : un mail chacune, objet de la fiche, sans copie cachée', () => {
  const g = environnement();
  poster(g, FICHE_MIXTE);
  const connues = g.mails.filter(m => /^\[Loué App\] Note de réunion/.test(m.sujet));
  assert.deepStrictEqual(connues.map(m => m.to).sort(), [ARCHI, FRANCK, SEB].sort());
  assert.ok(connues.every(m => !m.opts.bcc && m.sujet === '[Loué App] Note de réunion — CHANTIER TEST 1 — Réunion <script>'));
  assert.strictEqual(g.mails.length, 6, '3 adresses connues + 2 libres + 1 alerte');
  assert.strictEqual(g.etat.quota, 100 - 3 - 2 * 2 - 1, 'le quota se compte par destinataire : chaque mail libre en compte 2');
});

test('adresse mal formée : refusée sans envoi', () => {
  const g = environnement();
  poster(g, { type: 'quitus', chantier: 'CHANTIER TEST 1', destinataires: ['pas une adresse', 'a@b'] });
  assert.strictEqual(g.mails.filter(m => m.to !== FRANCK && m.to !== SEB).length, 0);
});

test('quitus sans destinataire : copie au conducteur du chantier calculée par le serveur', () => {
  const g = environnement();
  poster(g, { type: 'quitus', chantier: 'CHANTIER TEST 1', destinataires: [] });
  assert.deepStrictEqual(destinatairesDe(g), [SEB]);
  const h = environnement();
  poster(h, { type: 'quitus', chantier: 'Chantier inconnu', destinataires: [] });
  assert.deepStrictEqual(destinatairesDe(h), [FRANCK], 'chantier sans conducteur : Franck');
});

console.log('Lot 0 — quota de mails');

test('quota bas : mails reportés, ceux de Franck partent ; renvoi automatique ensuite', () => {
  const g = environnement({ quota: 21 });
  poster(g, { type: 'note', chantier: 'CHANTIER TEST 1', destinataires: [FRANCK, ARCHI] });
  assert.deepStrictEqual(destinatairesDe(g), [FRANCK], 'seul Franck reçoit');
  const attente = g.feuilles['Mails en attente'].lignes;
  assert.strictEqual(attente.length, 3, 'archi et conducteur du chantier reportés');
  assert.strictEqual(attente[1][3], ARCHI);
  g.etat.quota = 100;
  g.ctx.renvoyerMailsEnAttente();
  assert.deepStrictEqual(destinatairesDe(g), [ARCHI, FRANCK, SEB].sort());
  assert.strictEqual(g.feuilles['Mails en attente'].lignes[1][10], 'envoyé');
});

test('absence reportée (lot 1.5) : le PDF rangé dans ADMINISTRATIF/ABSENCES sert au renvoi et n’est jamais mis à la corbeille', () => {
  const g = environnement({ quota: 5 });
  poster(g, { type: 'absence', nom: 'Killian', dateDepot: '09/11/2026', dateAbsence: '30/11/2026', emailPerso: SEB });
  const abs = g.racine.enfants.find(e => e.nom === 'ADMINISTRATIF').enfants.find(e => e.nom === 'ABSENCES');
  assert.ok(abs && abs.enfants.length === 1, 'PDF rangé dans ADMINISTRATIF/ABSENCES');
  assert.ok(!g.racine.enfants.some(e => e.nom === '_MAILS EN ATTENTE'), 'plus de PDF temporaire');
  const attente = g.feuilles['Mails en attente'].lignes;
  assert.strictEqual(attente[1][8], abs.enfants[0].id, 'le mail reporté reprend le PDF rangé');
  g.etat.quota = 100;
  g.ctx.renvoyerMailsEnAttente();
  assert.ok(g.mails.some(m => m.to === SEB), 'mail reporté envoyé');
  assert.ok(!abs.enfants[0].corbeille, 'le PDF rangé reste en place');
});

test('absence reportée, rangement Drive en échec : PDF temporaire dans _MAILS EN ATTENTE puis corbeille (comme avant)', () => {
  const g = environnement({ quota: 5 });
  g.ctx.classerDocument_ = () => null;
  poster(g, { type: 'absence', nom: 'Killian', dateAbsence: '30/10/2026', emailPerso: SEB });
  const dossier = g.racine.enfants.find(e => e.nom === '_MAILS EN ATTENTE');
  assert.ok(dossier && dossier.enfants.length === 1);
  g.etat.quota = 100;
  g.ctx.renvoyerMailsEnAttente();
  assert.ok(dossier.enfants[0].corbeille, 'PDF temporaire à la corbeille');
});

console.log('Lot 0 — injection de texte');

test('texte piégé échappé dans le PDF, signature et image extérieures supprimées', () => {
  const g = environnement();
  poster(g, { type: 'quitus', chantier: 'CHANTIER TEST 1', intervenant: '<script>alert(1)</script>', description: 'passage < 90 cm "OK"',
    sigLoue: 'https://evil.test/x.png', sigIntervenant: SIG,
    photosBase64: [{ data: '"><img src=x onerror=alert(1)>', mimeType: 'text/html' }], destinataires: [FRANCK] });
  const html = pdfHtml(g);
  assert.ok(html.indexOf('<script>') < 0 && html.indexOf('&lt;script&gt;') > -1);
  assert.ok(html.indexOf('passage &lt; 90 cm &quot;OK&quot;') > -1, 'un « < » ne coupe plus le texte');
  assert.ok(html.indexOf('evil.test') < 0 && html.indexOf('onerror') < 0);
});

test('fabrication : commentaires — balises dangereuses retirées, mise en forme gardée', () => {
  const g = environnement();
  poster(g, { type: 'fabrication', chantier: 'CHANTIER TEST 1', conducteur: 'Franck PAVAGEAU', blocs: [],
    commentaires: '<b>Gras</b><img src=x onerror=alert(1)><a href="http://x">lien</a><span style="font-size:1.4em;background:url(x)">Grand</span>' });
  const html = pdfHtml(g);
  assert.ok(html.indexOf('<b>Gras</b>') > -1);
  assert.ok(html.indexOf('<img') < 0 && html.indexOf('href') < 0 && html.indexOf('url(') < 0);
  assert.ok(html.indexOf('<span style="font-size:1.4em">Grand</span>') > -1);
});

test('Sheet : une formule saisie est neutralisée', () => {
  const g = environnement();
  poster(g, { type: 'cotes', chantier: '=HYPERLINK("http://x")', conducteur: 'Franck PAVAGEAU', lignes: [{ logt: '+33', piece: '@moi' }] });
  const l = g.feuilles['Prise de Cote'].lignes[1];
  assert.strictEqual(l[1], "'=HYPERLINK(\"http://x\")");
  assert.strictEqual(l[5], "'+33");
  assert.strictEqual(l[6], "'@moi");
});

test('type de fiche inconnu : refusé (avant, il était traité comme une fiche de cotes)', () => {
  const g = environnement();
  const r = poster(g, { type: 'spam', destinataires: [ARCHI] });
  assert.strictEqual(r.status, 'error');
  assert.strictEqual(g.mails.length, 0);
});

console.log('Lot 0 — consultation et partages Drive');

test('doGet : version, callback JSONP contrôlé', () => {
  const g = environnement();
  assert.strictEqual(g.ctx.doGet({ parameter: {} }).contenu, 'Loué App API ' + VERSION_SERVEUR + ' OK');
  const r = g.ctx.doGet({ parameter: { action: 'getContacts', callback: 'alert(1);x' } });
  assert.ok(r.contenu.charAt(0) === '{', 'callback invalide ignoré : JSON simple');
});

// Lot 4b : la tuile « Plans » est retirée. Le serveur ne lit plus le dossier Plans et n'y pose plus aucun partage.
// Compte tous les changements de partage demandés au faux Drive (même ceux qui ne changeraient rien)
function espionnerPartages(g) {
  const appels = [];
  Object.values(g.elements).forEach(el => { const vrai = el.api.setSharing; el.api.setSharing = (a, p) => { appels.push(el.nom + ' → ' + a); return vrai(a, p); }; });
  return appels;
}
test('getDossiers d’un chantier (anciennes pages) : liste vide sans erreur, dossier Plans ni lu ni partagé', () => {
  const g = environnement();
  const ch = g.creerElement('dossier', 'CHANTIER TEST 1', g.racine);
  const plans = g.creerElement('dossier', 'Plans', ch);
  const acces = g.creerElement('dossier', 'Accès', ch);
  const p1 = g.creerElement('fichier', 'plan.pdf', plans);
  const p2 = g.creerElement('fichier', 'coupe.pdf', g.creerElement('dossier', 'Indice B', plans));
  const a1 = g.creerElement('fichier', 'codes.pdf', acces);
  const appels = espionnerPartages(g);
  const texte = g.ctx.doGet({ parameter: { action: 'getDossiers', chantier: 'CHANTIER TEST 1' } }).contenu;
  assert.deepStrictEqual(JSON.parse(texte), { dossiers: { plans: [] } });
  assert.ok(texte.indexOf('plan.pdf') < 0 && texte.indexOf(p1.id) < 0, 'aucun nom ni identifiant de fichier rendu');
  [p1, p2, a1, plans].forEach(el => assert.strictEqual(el.acces, 'PRIVATE', el.nom + ' reste privé'));
  assert.deepStrictEqual(appels, [], 'aucun changement de partage demandé au Drive');
  // chantier sans dossier, nom vide, nom absent : même réponse, jamais d'erreur ni de dossier créé
  ['CHANTIER INCONNU', '', undefined].forEach(nom => {
    const r = JSON.parse(g.ctx.doGet({ parameter: { action: 'getDossiers', chantier: nom } }).contenu);
    assert.deepStrictEqual(r, { dossiers: { plans: [] } }, 'chantier « ' + nom + ' »');
  });
  assert.deepStrictEqual(g.racine.enfants.map(e => e.nom), ['CHANTIER TEST 1'], 'rien de créé dans le Drive');
  // rappel JSONP (repli des anciennes pages)
  assert.strictEqual(g.ctx.doGet({ parameter: { action: 'getDossiers', chantier: 'CHANTIER TEST 1', callback: 'cb1' } }).contenu, 'cb1({"dossiers":{"plans":[]}})');
  assert.strictEqual(typeof g.ctx.lireSousDossier, 'undefined', 'la fonction qui partageait les fichiers de Plans est supprimée');
});

test('getDossiers du planning SANS compte (lot 5c) : refusé, même pendant la transition ; aucun fichier partagé', () => {
  const g = environnement();
  const s45 = g.creerElement('fichier', 'S45.pdf', g.elements['PLANNING']); s45.acces = 'ANYONE_WITH_LINK'; s45.permission = 'VIEW';
  const appels = espionnerPartages(g);
  const r = JSON.parse(g.ctx.doGet({ parameter: { action: 'getDossiers', chantier: '__PLANNING__' } }).contenu);
  assert.deepStrictEqual(r, { erreur: 'CONNEXION_REQUISE', message: 'Connectez-vous pour voir le planning' });
  assert.strictEqual(g.ctx.doGet({ parameter: { action: 'getDossiers', chantier: '__PLANNING__', callback: 'cb2' } }).contenu.indexOf('cb2({"erreur":"CONNEXION_REQUISE"'), 0);
  assert.deepStrictEqual(appels, [], 'le Drive n’est même pas ouvert');
});

test('PDF produits : plus jamais partagés publiquement', () => {
  const g = environnement();
  poster(g, { type: 'quitus', chantier: 'CHANTIER TEST 1', destinataires: [FRANCK] });
  const quitus = g.racine.enfants.find(e => e.nom === 'CHANTIER TEST 1').enfants.find(e => e.nom === '05 - CHANTIER').enfants.find(e => e.nom === 'OPR - RESERVES - QUITUS');
  assert.strictEqual(quitus.enfants[0].acces, 'PRIVATE');
});

test('lister / retirer / remettre les partages : Plans gardés, Planning retiré (lot 5c), hors appli intact', () => {
  const g = environnement();
  const partager = el => { el.acces = 'ANYONE_WITH_LINK'; el.permission = 'VIEW'; return el; };
  const ch = g.creerElement('dossier', 'CHANTIER TEST 1', g.racine);
  const plan = partager(g.creerElement('fichier', 'plan.pdf', g.creerElement('dossier', 'Plans', ch)));
  const codes = partager(g.creerElement('fichier', 'codes.pdf', g.creerElement('dossier', 'Accès', ch)));
  const dossierSecu = partager(g.creerElement('dossier', 'Sécurité', ch));
  const planning = partager(g.creerElement('fichier', 'S45.pdf', g.elements['PLANNING']));
  const perso = partager(g.creerElement('fichier', 'vacances.jpg', g.creerElement('dossier', 'Perso', null)));
  assert.ok(/Liste terminée/.test(g.ctx.listerPartages()));
  const lignes = g.feuilles['Partages (lot 0)'].lignes.slice(1).filter(l => l[0]);
  assert.strictEqual(lignes.length, 4, 'le fichier perso hors appli n\'est pas listé');
  const decision = nom => lignes.find(l => l[1] === nom)[6];
  assert.strictEqual(decision('plan.pdf'), 'garder');
  assert.strictEqual(decision('S45.pdf'), 'à retirer');
  assert.strictEqual(decision('codes.pdf'), 'à retirer');
  assert.strictEqual(decision('Sécurité'), 'à retirer');
  g.ctx.retirerPartages();
  assert.strictEqual(codes.acces, 'PRIVATE');
  assert.strictEqual(dossierSecu.acces, 'PRIVATE');
  assert.strictEqual(plan.acces, 'ANYONE_WITH_LINK');
  assert.strictEqual(planning.acces, 'PRIVATE');
  assert.strictEqual(perso.acces, 'ANYONE_WITH_LINK');
  g.ctx.remettrePartages();
  assert.strictEqual(codes.acces, 'ANYONE_WITH_LINK');
  assert.strictEqual(codes.permission, 'VIEW');
});

test('retirerPartages refuse de tourner si la liste n\'est pas terminée', () => {
  const g = environnement();
  g.ctx.retirerPartages();
  assert.ok(!g.feuilles['Partages (lot 0)']);
});

test('installerDeclencheurs + verifierConfig', () => {
  const g = environnement();
  g.ctx.installerDeclencheurs();
  g.ctx.installerDeclencheurs();
  assert.deepStrictEqual(g.declencheurs, ['renvoyerMailsEnAttente', 'traiterComptes', 'surModificationSheet', 'mesurerStockage', 'poursuivreMesureStockage', 'traiterPurges']);   // lot 2 : 3 déclencheurs ; lot 5 : 3 de plus
  assert.ok(g.ctx.verifierConfig().indexOf('❌ Clé des jetons') > -1, 'lot 2 pas mis en place : signalé');
  g.ctx.genererCle(); g.ctx.preparerOngletsLot2();
  assert.ok(g.ctx.verifierConfig().indexOf('❌ Onglet « Signalements »') > -1, 'lot 7 pas installé : signalé');
  assert.ok(/installation terminée/.test(g.ctx.installerLot7Production()), 'lot 7 installé');
  assert.ok(g.ctx.verifierConfig().indexOf('❌ Onglet « Stockage »') > -1, 'lot 5 pas installé : signalé');
  assert.ok(/installation terminée/.test(g.ctx.installerLot5Production()), 'lot 5 installé');
  assert.ok(g.ctx.verifierConfig().indexOf('❌ Onglet « Demandes »') > -1, 'lot 10 pas installé : signalé');
  assert.ok(/installation terminée/.test(g.ctx.installerLot10Production()), 'lot 10 installé');
  const rapport = g.ctx.verifierConfig();
  assert.ok(rapport.indexOf('❌') < 0, rapport);
});

test('propriété DRIVE_ROOT_ID manquante : verifierConfig le signale', () => {
  const g = environnement({ proprietes: {} });
  assert.ok(g.ctx.verifierConfig().indexOf('❌ DRIVE_ROOT_ID') > -1);
});


console.log('Copie TEST');
test('anonymiserCopieTest : refuse sur le vrai Sheet, remplace sur TEST', () => {
  const g = environnement();
  assert.ok(/Refusé/.test(g.ctx.anonymiserCopieTest()));
  assert.strictEqual(g.feuilles['Contacts'].lignes[1][2], FRANCK);
  const t = environnement({ proprietes: { DRIVE_ROOT_ID: 'RACINE', DRIVE_PLANNING_ID: 'PLANNING', ENVIRONNEMENT: 'TEST' } });
  t.contexte.SpreadsheetApp.getActiveSpreadsheet().getName = () => 'ChantierPro TEST';
  assert.ok(/4 adresse/.test(t.ctx.anonymiserCopieTest()));
  assert.strictEqual(t.feuilles['Contacts'].lignes[2][2], 'franck+contact2@loue.test');
  assert.strictEqual(t.feuilles['Contacts notes'].lignes[1][1], 'franck+contact4@loue.test');
});

console.log('Corrections après la revue indépendante');
test('remettre puis retirer à nouveau : les partages sont bien retirés', () => {
  const g = environnement();
  const ch = g.creerElement('dossier', 'CHANTIER TEST 1', g.racine);
  const codes = g.creerElement('fichier', 'codes.pdf', g.creerElement('dossier', 'Accès', ch));
  codes.acces = 'ANYONE_WITH_LINK'; codes.permission = 'VIEW';
  g.ctx.listerPartages(); g.ctx.retirerPartages(); g.ctx.remettrePartages();
  assert.strictEqual(codes.acces, 'ANYONE_WITH_LINK');
  g.ctx.retirerPartages();
  assert.strictEqual(codes.acces, 'PRIVATE');
});
test('relancer listerPartages après un retrait : refusé (la liste sert au retour arrière)', () => {
  const g = environnement();
  const ch = g.creerElement('dossier', 'CHANTIER TEST 1', g.racine);
  const f = g.creerElement('fichier', 'codes.pdf', g.creerElement('dossier', 'Accès', ch));
  f.acces = 'ANYONE_WITH_LINK'; f.permission = 'VIEW';
  g.ctx.listerPartages(); g.ctx.retirerPartages();
  assert.ok(/Refusé/.test(g.ctx.listerPartages()));
  g.ctx.remettrePartages();
  assert.strictEqual(f.acces, 'ANYONE_WITH_LINK', 'le retour arrière marche toujours');
});
test('partage hérité : dossiers traités d\'abord, fichiers marqués « déjà privé »', () => {
  const g = environnement({ heritage: true });
  const ch = g.creerElement('dossier', 'CHANTIER TEST 1', g.racine);
  ch.acces = 'ANYONE_WITH_LINK'; ch.permission = 'VIEW';
  const plans = g.creerElement('dossier', 'Plans', ch);
  const plan = g.creerElement('fichier', 'plan.pdf', plans); plan.acces = 'ANYONE_WITH_LINK'; plan.permission = 'VIEW';
  const codes = g.creerElement('fichier', 'codes.pdf', g.creerElement('dossier', 'Accès', ch));
  g.ctx.listerPartages();
  const r = g.ctx.retirerPartages();
  assert.ok(/Terminé/.test(r), r);
  assert.strictEqual(ch.acces, 'PRIVATE');
  assert.strictEqual(g.contexte.DriveApp.getFileById(codes.id).getSharingAccess(), 'PRIVATE', 'codes.pdf plus accessible');
  assert.strictEqual(plan.acces, 'ANYONE_WITH_LINK', 'le plan reste partagé');
  const etats = g.feuilles['Partages (lot 0)'].lignes.slice(1).map(l => l[7]);
  assert.ok(etats.every(e => !/erreur/.test(e)), etats.join(' | '));
});
test('destinataires : une chaîne au lieu d\'un tableau est ignorée, 20 adresses au plus', () => {
  const g = environnement();
  poster(g, { type: 'note', chantier: 'CHANTIER TEST 1', destinataires: 'a@x.test' });
  assert.deepStrictEqual(destinatairesDe(g), [SEB], 'seule la copie au conducteur du chantier part');
  const beaucoup = Array.from({ length: 500 }, (_, i) => 'pirate' + i + '@x.test');
  poster(g, { type: 'note', chantier: 'CHANTIER TEST 1', destinataires: beaucoup });
  assert.ok(journal(g).length <= 21, 'journal borné (20 lignes + 1 ligne de résumé) : ' + journal(g).length);
});
test('cellule Contacts avec deux adresses : les deux sont servies comme avant', () => {
  const g = environnement();
  g.feuilles['Contacts'].lignes[2][2] = 'seb@loue.test, bureau@loue.test';
  poster(g, { type: 'cotes', chantier: 'CHANTIER TEST 1', conducteur: "Sébastien L'ÉQUIPE", lignes: [] });
  assert.deepStrictEqual(destinatairesDe(g), ['bureau@loue.test', 'seb@loue.test']);
  assert.strictEqual(journal(g).length, 0, "aucune n'est traitée comme adresse libre");
});
test('serveur occupé : l\'adresse libre est refusée avec le bon motif (pas « plafond »)', () => {
  const g = environnement({ verrouOccupe: true });
  poster(g, { type: 'quitus', chantier: 'CHANTIER TEST 1', destinataires: ['client@x.test'] });
  assert.ok(/serveur occupé/.test(journal(g)[0][5]));
});

console.log('Corrections du 2e tour de revue');
test('plus de 20 destinataires du Sheet : tous servis', () => {
  const lignes = [['Nom', 'Email']];
  for (let i = 0; i < 25; i++) lignes.push(['Interv ' + i, 'interv' + i + '@ext.test']);
  const g = environnement();
  g.feuilles['Contacts notes'].lignes = lignes;
  poster(g, { type: 'note', chantier: 'CHANTIER TEST 1', destinataires: lignes.slice(1).map(l => l[1]) });
  assert.strictEqual(g.mails.length, 26, '25 + la copie au conducteur du chantier');
});
test('retour arrière depuis la sauvegarde CSV (colonne État vide)', () => {
  const g = environnement();
  const ch = g.creerElement('dossier', '100-PARTICULIERS/DIVERS', g.racine);
  const plan = g.creerElement('fichier', 'plan.pdf', g.creerElement('dossier', 'Plans', ch));
  const codes = g.creerElement('fichier', 'codes.pdf', g.creerElement('dossier', 'Accès', ch));
  [plan, codes].forEach(f => { f.acces = 'ANYONE_WITH_LINK'; f.permission = 'VIEW'; });
  g.ctx.listerPartages();
  const sauvegarde = g.feuilles['Partages (lot 0)'].lignes.map(l => l.slice());
  assert.strictEqual(sauvegarde.find(l => l[1] === 'plan.pdf')[6], 'garder', 'un « / » dans le nom du chantier ne décale plus le chemin');
  g.ctx.retirerPartages();
  assert.strictEqual(codes.acces, 'PRIVATE');
  g.feuilles['Partages (lot 0)'].lignes = sauvegarde;   // onglet perdu puis réimporté depuis le CSV
  g.ctx.remettreDepuisSauvegarde();
  assert.strictEqual(codes.acces, 'ANYONE_WITH_LINK');
});

console.log('\nLot 4b — listerPartagesPlans : les partages par lien restés dans les dossiers « Plans » (lecture seule)');
// Un Drive d'essai : 4 dossiers de chantier (dont un connu seulement par l'onglet « Dossiers chantiers »), des partages dans et hors de Plans
function drivePartagesPlans(options) {
  const g = environnement(Object.assign({ heritage: true }, options || {}));
  const partager = (el, acces, droit) => { el.acces = acces || 'ANYONE_WITH_LINK'; el.permission = droit || 'VIEW'; return el; };
  const e = { g: g, partager: partager };
  const ch1 = g.creerElement('dossier', 'CHANTIER TEST 1', g.racine);
  e.plans1 = g.creerElement('dossier', 'Plans', ch1);
  e.partage = partager(g.creerElement('fichier', 'RDC.pdf', e.plans1));
  e.prive = g.creerElement('fichier', 'privé.pdf', e.plans1);
  e.corbeille = partager(g.creerElement('fichier', 'jeté.pdf', e.plans1)); e.corbeille.corbeille = true;
  e.sous = partager(g.creerElement('dossier', 'Indice B', e.plans1), 'ANYONE', 'EDIT');
  e.herite = g.creerElement('fichier', 'coupe.pdf', e.sous);                       // partagé par son dossier
  e.profond = partager(g.creerElement('fichier', '=DETAIL.pdf', g.creerElement('dossier', 'Détails', e.sous)));
  e.codes = partager(g.creerElement('fichier', 'codes.pdf', g.creerElement('dossier', 'Accès', ch1)));   // hors de Plans : pas listé
  // chantier rangé ailleurs que sous son nom, connu par l'onglet « Dossiers chantiers »
  const ch2 = g.creerElement('dossier', '2026-014 RESIDENCE', g.racine);
  e.autre = partager(g.creerElement('fichier', 'façade.pdf', g.creerElement('dossier', 'Plans', ch2)));
  g.feuilles['Dossiers chantiers'] = null;
  g.ctx.noterDossierChantier_('CHANTIER TEST 2', ch2.api, 'nom exact');
  g.ctx.noterDossierChantier_('CHANTIER DISPARU', { getName: () => 'x', getId: () => 'identifiant-inconnu' }, 'nom exact');
  // chantier sans dossier Plans ; chantier dont le dossier Plans est entièrement privé
  g.creerElement('dossier', 'Fiches', g.creerElement('dossier', 'CHANTIER SANS PLANS', g.racine));
  g.creerElement('fichier', 'plan.pdf', g.creerElement('dossier', 'Plans', g.creerElement('dossier', 'CHANTIER PRIVE', g.racine)));
  // jamais regardés : dossier technique, planning, dossier hors de l'appli
  partager(g.creerElement('fichier', 'x.pdf', g.creerElement('dossier', 'Plans', g.creerElement('dossier', '_À CLASSER', g.racine))));
  e.planning = partager(g.creerElement('fichier', 'S45.pdf', g.elements['PLANNING']));
  partager(g.creerElement('fichier', 'perso.pdf', g.creerElement('dossier', 'Plans', g.creerElement('dossier', 'Perso', null))));
  return e;
}
const lignesPlans = g => g.feuilles['Partages Plans'].lignes.slice(1).filter(l => l[0] !== '' && l[0] !== undefined);
const photoDrive = g => JSON.stringify(Object.values(g.elements).map(el => [el.id, el.nom, el.acces, el.permission, el.corbeille, el.parents.map(p => p.id), el.enfants.length]));

test('listerPartagesPlans : liste les fichiers et dossiers partagés des dossiers Plans, et eux seuls', () => {
  const e = drivePartagesPlans(), g = e.g;
  const appels = espionnerPartages(g), avant = photoDrive(g);
  const bilan = g.ctx.listerPartagesPlans();
  assert.ok(/^Liste terminée : 6 ligne\(s\) dans l’onglet « Partages Plans »/.test(bilan), bilan);
  assert.ok(/4 dossier\(s\) de chantier parcouru\(s\), dont 1 sans dossier « Plans »/.test(bilan), bilan);
  assert.ok(/Rien n’a été modifié dans le Drive/.test(bilan), bilan);
  assert.deepStrictEqual(Array.from(g.feuilles['Partages Plans'].lignes[0]), ['Chantier', 'Chemin', 'Nom', 'Élément', 'Type de partage', 'Modifié le', 'Identifiant']);
  const l = lignesPlans(g);
  const vues = l.map(x => x.slice(0, 5).join(' | ')).sort();
  assert.deepStrictEqual(vues, [
    'CHANTIER TEST 1 | Plans | RDC.pdf | fichier | toute personne disposant du lien — lecture',
    'CHANTIER TEST 1 | Plans › Indice B | Indice B | dossier | public (trouvable sur Internet) — modification',
    'CHANTIER TEST 1 | Plans › Indice B | coupe.pdf | fichier | public (trouvable sur Internet)',
    'CHANTIER TEST 1 | Plans › Indice B › Détails | Détails | dossier | public (trouvable sur Internet)',   // partage hérité du dossier parent
    "CHANTIER TEST 1 | Plans › Indice B › Détails | '=DETAIL.pdf | fichier | toute personne disposant du lien — lecture",
    'CHANTIER TEST 2 | Plans | façade.pdf | fichier | toute personne disposant du lien — lecture',
  ].sort());
  const rdc = l.find(x => x[2] === 'RDC.pdf');
  assert.strictEqual(rdc[5], '29/10/2026');
  assert.strictEqual(rdc[6], e.partage.id);
  // lecture seule : aucun partage changé, rien de déplacé, de créé ni de supprimé dans le Drive
  assert.deepStrictEqual(appels, []);
  assert.strictEqual(photoDrive(g), avant);
  assert.ok(!g.feuilles['Partages (lot 0)'], 'l’onglet du lot 0 (retour arrière) n’est ni créé ni touché');
  assert.ok(!('PARTAGES_PLANS_SUITE' in g.proprietes), 'rien à reprendre');
  assert.ok(!g.racine.enfants.some(x => x.nom === 'dossiers.json'), 'dossiers.json absent : pas créé par une simple lecture');
  // relancée : la liste est refaite, pas doublée ; un partage retiré entre-temps par Franck disparaît de la liste
  e.partage.acces = 'PRIVATE'; e.partage.permission = 'NONE';
  assert.ok(/^Liste terminée : 5 ligne/.test(g.ctx.listerPartagesPlans()));
  assert.strictEqual(lignesPlans(g).length, 5);
  assert.ok(!lignesPlans(g).some(x => x[2] === 'RDC.pdf'));
});

test('listerPartagesPlans : rien de partagé, pas d’onglet « Dossiers chantiers », nom du dossier Plans changé dans dossiers.json', () => {
  const g = environnement();
  g.creerElement('fichier', 'plan.pdf', g.creerElement('dossier', 'Plans', g.creerElement('dossier', 'CHANTIER TEST 1', g.racine)));
  const bilan = g.ctx.listerPartagesPlans();
  assert.ok(/^Liste terminée : 0 ligne/.test(bilan) && /1 dossier\(s\) de chantier parcouru\(s\), dont 0 sans/.test(bilan), bilan);
  assert.ok(!g.feuilles['Dossiers chantiers'], 'onglet « Dossiers chantiers » pas créé par une simple lecture');
  const g2 = environnement();
  g2.creerElement('fichier', 'dossiers.json', g2.racine, { contenu: JSON.stringify({ documents: { plans: '02 - PLANS/VALIDES' } }) });
  const ch = g2.creerElement('dossier', 'CHANTIER TEST 1', g2.racine);
  g2.creerElement('fichier', 'ancien.pdf', g2.creerElement('dossier', 'Plans', ch)).acces = 'ANYONE_WITH_LINK';
  g2.creerElement('fichier', 'neuf.pdf', g2.creerElement('dossier', 'VALIDES', g2.creerElement('dossier', '02 - PLANS', ch))).acces = 'ANYONE_WITH_LINK';
  assert.ok(/^Liste terminée : 2 ligne/.test(g2.ctx.listerPartagesPlans()));
  assert.deepStrictEqual(lignesPlans(g2).map(x => [x[1], x[2]]).sort(), [['Plans', 'ancien.pdf'], ['VALIDES', 'neuf.pdf']]);   // l'ancien dossier « Plans » aussi : la tuile le partageait avant que le nom soit réglable
  // le dossier du chantier lui-même partagé : il est listé (tout ce qu'il contient l'est alors aussi)
  ch.acces = 'ANYONE_WITH_LINK';
  const bilan3 = g2.ctx.listerPartagesPlans();
  assert.ok(lignesPlans(g2).some(x => x[3] === 'dossier du chantier' && x[2] === 'CHANTIER TEST 1') && /commencez par les dossiers/.test(bilan3), bilan3);
});

test('listerPartagesPlans : limite de temps — s’arrête proprement, reprend où elle en était, sans doublon ni oubli', () => {
  const attendu = (() => { const e = drivePartagesPlans(); e.g.ctx.listerPartagesPlans(); return lignesPlans(e.g).map(x => x.slice(0, 5).join(' | ')).sort(); })();
  const e = drivePartagesPlans(), g = e.g;
  // Horloge d'essai : chaque lecture de l'heure avance d'une minute (la limite est de 4 min 30 par passage)
  const D = require('vm').runInContext('Date', g.ctx);
  let t = D.now();
  D.now = () => (t += 60 * 1000);
  const appels = espionnerPartages(g), avant = photoDrive(g);
  const bilans = [];
  for (let n = 0; n < 12; n++) { bilans.push(g.ctx.listerPartagesPlans()); if (/^Liste terminée/.test(bilans[n])) break; }
  assert.ok(bilans.length > 2 && bilans.length < 12, bilans.length + ' passage(s) : ' + bilans.join(' / '));
  assert.ok(/^À suivre : \d dossier\(s\) de chantier parcouru\(s\) sur 4, .* Relancer listerPartagesPlans\(\) pour continuer\.$/.test(bilans[0]), bilans[0]);
  assert.ok('PARTAGES_PLANS_SUITE' in g.proprietes === false, 'la reprise est oubliée une fois la liste terminée');
  // une reprise PÉRIMÉE n'est jamais suivie : onglet vidé entre deux passages, ou reprise vieille de plus d'une heure → tout est refait
  const p = drivePartagesPlans(), gp = p.g;
  gp.ctx.listerPartagesPlans();
  const complete = lignesPlans(gp).map(x => x.slice(0, 5).join(' | ')).sort();
  gp.proprietes.PARTAGES_PLANS_SUITE = JSON.stringify({ apres: 'zzzz', chantiers: 4, sansPlans: 0, incomplets: 0, partages: 0, lignes: 0, debut: Date.now() });   // « tout est fait », mais l'onglet dit autre chose
  assert.ok(/^Liste terminée : 6 ligne/.test(gp.ctx.listerPartagesPlans()));
  assert.deepStrictEqual(lignesPlans(gp).map(x => x.slice(0, 5).join(' | ')).sort(), complete);
  gp.proprietes.PARTAGES_PLANS_SUITE = JSON.stringify({ apres: 'zzzz', chantiers: 4, sansPlans: 0, incomplets: 0, partages: 6, lignes: 6, debut: Date.now() - 2 * 3600000 });   // trop vieille
  assert.ok(/^Liste terminée : 6 ligne/.test(gp.ctx.listerPartagesPlans()));
  assert.deepStrictEqual(lignesPlans(gp).map(x => x.slice(0, 5).join(' | ')).sort(), complete);
  // CHANTIER TEST 1 a trop d'éléments pour un passage de cette horloge : signalé « liste incomplète », jamais recommencé sans fin
  const l = lignesPlans(g);
  const incomplets = l.filter(x => /^⚠ liste incomplète/.test(x[2]));
  assert.deepStrictEqual(incomplets.map(x => x[0]), ['CHANTIER TEST 1']);
  assert.ok(/⚠ 1 chantier\(s\) avec une liste incomplète/.test(bilans[bilans.length - 1]), bilans[bilans.length - 1]);
  const vues = l.filter(x => !/^⚠/.test(x[2])).map(x => x.slice(0, 5).join(' | '));
  assert.strictEqual(new Set(vues).size, vues.length, 'aucun doublon');
  vues.forEach(v => assert.ok(attendu.indexOf(v) > -1, 'ligne inattendue : ' + v));
  attendu.filter(v => v.indexOf('CHANTIER TEST 1') !== 0).forEach(v => assert.ok(vues.indexOf(v) > -1, 'ligne oubliée : ' + v));
  assert.deepStrictEqual(appels, []);
  assert.strictEqual(photoDrive(g), avant);
  // une nouvelle liste repart de zéro
  D.now = () => t;
  assert.ok(/^Liste terminée : 6 ligne/.test(g.ctx.listerPartagesPlans()));
  assert.deepStrictEqual(lignesPlans(g).map(x => x.slice(0, 5).join(' | ')).sort(), attendu);
});

test('verifierConfig : les droits Google manquants sont redemandés d’abord (écran à cases) ; rien n’est avalé si Google arrête l’exécution', () => {
  const g = environnement(), S = g.ctx.ScriptApp, appels = [];
  assert.ok(/ne sait pas les contrôler/.test(g.ctx.verifierConfig()), 'un Google sans cette commande : dit, sans erreur');
  S.AuthMode = { FULL: 'FULL' }; S.requireAllScopes = mode => { appels.push(mode); };
  assert.ok(/✅ Autorisations Google : toutes données/.test(g.ctx.verifierConfig()));
  assert.deepStrictEqual(appels, ['FULL']);
  S.requireAllScopes = () => { throw new Error('autorisation demandée'); };
  assert.throws(() => g.ctx.verifierConfig(), /autorisation demandée/, 'l’arrêt de Google n’est pas avalé : l’écran peut s’afficher');
});

console.log('\n' + reussis + ' test(s) réussi(s)' + (process.exitCode ? ' — DES TESTS ÉCHOUENT' : ''));

// Faux serveur local : exécute le VRAI code Apps Script (apps-script/*.gs) avec les services Google simulés.
// Sert à tester les pages dans le navigateur sans toucher ni au TEST ni à la production.
//   node tests/faux-serveur.js [port]          (8790 par défaut)
// Puis ouvrir la page locale avec ?api=http://127.0.0.1:8790/exec (accepté seulement sur localhost).
// Réglages à chaud : GET /reglage?mode=normal|lent|panne|perdue|quota
//   lent   : chaque réponse attend 6 s       panne : erreur 500
//   perdue : la fiche est traitée mais la réponse n'arrive pas (le téléphone renverra : doublon ignoré)
//   quota  : plus que 5 mails possibles aujourd'hui
// Lot 2 — comptes d'essai (mot de passe « Essai-2026 ») : poseur1 (CHANTIER TEST 1 coché), conducteur1 (Sébastien TEST), admin1 ;
//   « nouveau1 » n'a qu'un mot de passe provisoire (affiché au démarrage).
// Lot 4 — LOUE_RACINE_ESSAI=<dossier> : ce dossier (un faux « Drive de l'appli » rempli par outils/depot_carnet.py) est recopié dans le faux Drive ;
//   GET /reglage?mode=acces&id=poseur1&valeur=0 retire au compte la case de CHANTIER TEST 1 (1 : la remet) ; /recharger-carnet relit le dossier.
//   GET /reglage?mode=transition-finie (fin de la période sans compte) | transition-ouverte | deconnecter&id=poseur1 | jeton-ancien
// Lot 10 — LOUE_FUSEAUX=1 : l'heure de Paris est calculée comme chez Google (quel que soit le réglage du PC) ;
//   GET /reglage?mode=horloge&quand=2026-11-17T10:00:00%2B01:00 règle l'horloge du serveur (quand=reel : la vraie heure) ;
//   mode=reveil : un passage du réveil des 10 minutes (traiterComptes, donc le récapitulatif « À commander ») ;
//   mode=oublier-passage : efface la marque « passage du jour fait » (le faux serveur a pu la poser à son démarrage, à la vraie heure) ;
//   mode=commande&quoi=<texte>&valeur=1 : coche (0 : décoche) la case « Commandé » des demandes dont « Quoi » est ce texte.
// Lot 10a-2 — mode=articles&liste=<a|b|c> : remplit l'onglet « Articles » (sous son titre ; liste vide : onglet vidé) ;
//   mode=articles&nombre=600 : 600 articles « Article long 001 »… ; mode=articles&absent=1 : l'onglet est retiré.
'use strict';
const http = require('http');
const { creerGoogle, chargerScript } = require('./gas-harness');

const port = Number(process.argv[2] || 8790);
// Lot 16 : un faux « Planning Loué » réduit au registre des séries (onglets SÉRIES et RÉGLAGES ATELIER), ouvert seulement
// après /reglage?mode=series (la propriété PLANNING_SHEET_ID n'existe pas avant : les autres essais ne le voient pas)
const TITRES_SERIES = ['N°', 'Chantier', 'Type', 'Semaine souhaitée', 'État', 'Prévu (écrit par le programme)', 'Opérateur', 'Temps', 'Matériaux (montant)',
  'Commande portes', 'Commande vitrage', 'PDF', 'Demandée par', 'Validée par', 'Faite le', 'Remarque', 'Réf. (ne pas modifier)', 'Semaines prévues (ne pas modifier)'];
// A6 = la lettre de toutes les séries (« B »), B6 = son libellé, C6 = le dernier numéro donné ; E = les types, G = l'abréviation (F reste vide)
const REGLAGES_ATELIER = [['RÉGLAGES ATELIER'], ['Environnement', 'PRODUCTION'], ['Lien', ''], [], ['Préfixe', 'Libellé', 'Dernier numéro', '', 'Type', '', 'Abréviation'],
  ['B', 'Séries d’atelier', 0, '', 'Huisseries', '', 'Huiss.'], ['', '', '', '', 'Mobilier', '', 'Mob.'], ['', '', '', '', 'Portes intérieures / blocs-portes', '', 'Portes'],
  ['', '', '', '', 'Divers atelier', '', 'Divers']];
const google = creerGoogle({
  fuseaux: process.env.LOUE_FUSEAUX === '1',
  proprietes: { DRIVE_ROOT_ID: 'RACINE', DRIVE_PLANNING_ID: 'PLANNING' },
  classeurs: { PLANSERIES: { 'SÉRIES': [TITRES_SERIES], 'RÉGLAGES ATELIER': REGLAGES_ATELIER } },
  feuilles: {
    'Contacts': [['Nom', 'Role', 'Email', 'ChefEquipe', 'Destinataire', 'ConducteurDefaut', 'ChefAtelier', 'absenceNotif'],
      ['Franck TEST', 'Conducteur de travaux', 'franck@loue.test', 'O', 'N', 'O', 'N', 'O'],
      ['Sébastien TEST', 'Conducteur de travaux', 'seb@loue.test', 'O', 'N', 'N', 'N', 'N'],
      ['Thomas TEST', "Chef d'atelier", 'atelier@loue.test', 'N', 'N', 'N', 'O', 'N']],
    'Contacts notes': [['Nom', 'Email'], ['Archi TEST', 'archi@ext.test']],
    'Chantiers': [['Nom', 'Référence', 'Statut', 'Conducteur'], ['CHANTIER TEST 1', 'LIEU 1', 'En cours', 'Sébastien TEST'],
      ['CHANTIER TEST 2', 'LIEU 2', 'En cours', 'Franck TEST']],
    'Materiaux': [['Materiaux'], ['Médium'], ['Mélaminé']],
    'Finitions': [['Finitions'], ['BLANC']],
    'Quincaillerie': [['Quincaillerie'], ['Paumelles']],
    'Fonctions': [['Fonctions'], ['OPC']],
    'Types': [['Types'], ['Pass GENERAL']],
    'Matériaux bordereau': [['Type', 'Matériau', 'Quantité'], ['Kit pose fenêtre', 'Vis inox 4x40', 20], ['Kit pose fenêtre', 'Cartouche de mousse', 1],
      ['Kit pose porte', 'Cales', 8], ['Clés de chantier', '', '']],
    'Prise de Cote': [['', 'REF']], 'Fabrication': [['Ref']],
  },
});
google.creerElement('dossier', 'Loué Menuiserie - Chantiers', null, { id: 'RACINE' });
google.creerElement('dossier', 'Planning', null, { id: 'PLANNING' });
// Un planning d'essai (lu par l'accueil) ; /etat dit quels fichiers du faux Drive sont partagés par lien
google.creerElement('fichier', 'Planning S46.pdf', google.elements.PLANNING, { contenu: '%PDF-1.4 planning d’essai', mime: 'application/pdf' });
// Lot 8 : LOUE_CODE_GS=<fichier> charge un AUTRE serveur à la place d'apps-script/ (le Code.gs d'avant le lot 8b, pour
// vérifier que la nouvelle page marche avec l'ancien serveur)
const ctx = chargerScript(google, process.env.LOUE_CODE_GS || undefined);
let mode = 'normal';
// Lot 4 : recopie d'un dossier du PC dans le faux Drive (dossiers et fichiers, octets compris)
const fs = require('fs'), path = require('path');
function recopier(dossierPc, parent) {
  fs.readdirSync(dossierPc, { withFileTypes: true }).forEach(e => {
    const chemin = path.join(dossierPc, e.name);
    const existant = parent.enfants.find(x => x.nom === e.name && !x.corbeille);
    if (e.isDirectory()) recopier(chemin, existant || google.creerElement('dossier', e.name, parent));
    else if (existant) { existant.contenu = fs.readFileSync(chemin); existant.maj = fs.statSync(chemin).mtimeMs; }
    else google.creerElement('fichier', e.name, parent, { contenu: fs.readFileSync(chemin) }).maj = fs.statSync(chemin).mtimeMs;
  });
}
const chargerCarnet = () => { if (process.env.LOUE_RACINE_ESSAI) recopier(process.env.LOUE_RACINE_ESSAI, google.elements.RACINE); };
const viderCacheCarnet = () => Object.keys(google.cache).forEach(k => { if (/^carnet:/.test(k)) delete google.cache[k]; });
// le dossier CARNET du chantier d'essai dans le faux Drive
const dossierCarnet = () => { const ch = google.elements.RACINE.enfants.find(x => x.nom === 'CHANTIER TEST 1' && !x.corbeille); return ch ? ch.enfants.find(x => x.nom === 'CARNET' && !x.corbeille) : null; };
chargerCarnet();
// Lot 2 : comptes d'essai
ctx.genererCle();
ctx.preparerOngletsLot2();
const U = google.feuilles['Utilisateurs'];
[['poseur1', 'Thomas TEST', 'Poseur'], ['conducteur1', 'Sébastien TEST', 'Conducteur'], ['admin1', 'Franck TEST', 'Admin'], ['nouveau1', 'Thomas TEST', 'Poseur'],
  ['atelier1', 'Thomas TEST', 'Atelier'], ['poseur2', 'Kévin TEST', 'Poseur']]   // lot 7 : un compte Atelier et un second poseur
  .forEach(([id, nom, role], i) => { U.lignes[i + 1] = [id, nom, role, true, true, '', '', false, false, '']; });   // en haut, comme Franck
ctx.traiterComptes();
ctx.installerLot3Production();   // lot 3 : onglets des notes de chantier
console.log(ctx.installerLot7Production().split(String.fromCharCode(10)).filter(l => /installation terminée|❌|Refusé/.test(l)).join(' ') || 'Lot 7 : installation non confirmée');   // lot 7 : onglet Signalements
if (typeof ctx.installerLot8Production === 'function') ctx.installerLot8Production();   // lot 8b : onglet « Comptes rendus » (absent d'un ancien serveur)
if (typeof ctx.installerLot10Production === 'function') ctx.installerLot10Production();   // lot 10 : onglet « Demandes » (absent d'un ancien serveur)
// v11.11 : « À commander » est livré ÉTEINT ; le faux serveur l'ALLUME (les essais des pages le supposent en service).
// GET /reglage?mode=commander&valeur=0|1 l'éteint ou le rallume.
const ligneCommander = () => (google.feuilles['Réglages'] || { lignes: [] }).lignes.find(x => String(x[0]) === 'À commander (petit matériel)');
if (ligneCommander()) ligneCommander()[1] = true;
if (typeof ctx.installerLot8dProduction === 'function') ctx.installerLot8dProduction();   // lot 8d : colonne « Texte de la note » (absente d'un ancien serveur)
U.lignes.slice(1).filter(l => l[0]).forEach(l => {
  if (l[0] === 'nouveau1') { console.log('Compte « nouveau1 » : mot de passe provisoire ' + l[5]); return; }
  const r = ctx.motDePasse_({ identifiant: l[0], ancien: l[5], nouveau: 'Essai-2026' });
  if (!r.ok) console.log('Compte ' + l[0] + ' : ' + r.message);
});
ctx.traiterComptes();
const A = google.feuilles['Accès chantiers'];
const colP = A.lignes[0].indexOf('poseur1'), colP2 = A.lignes[0].indexOf('poseur2');
A.lignes.forEach(l => { if (l[0] === 'CHANTIER TEST 1') { l[colP] = true; l[colP2] = true; } });   // lot 3 : poseur2 aussi sur ce chantier

http.createServer((req, res) => {
  const entetes = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json; charset=utf-8' };
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/reglage') {
    const m = url.searchParams.get('mode') || 'normal';
    if (m === 'transition-finie') { google.proprietes.FIN_TRANSITION = String(Date.now() - 1000); res.writeHead(200, entetes); return res.end('{"transition":"finie"}'); }
    // Lot 14 : la direction répond aux demandes d'absence depuis son mail (ligne « Adresses de la direction » de l'onglet Réglages)
    if (m === 'absences-direction' || m === 'absences-avant') {
      if (!google.feuilles['Réglages']) ctx.feuille_('Réglages', ['Réglage', 'Allumé', 'État (écrit par l’appli)']);
      const NOM = 'Adresses de la direction (demandes d’absence)';
      const r = google.feuilles['Réglages'], l = r.lignes.find(x => x[0] === NOM);
      const valeur = m === 'absences-direction' ? 'direction@loue.test' : null;
      if (l && valeur === null) r.lignes.splice(r.lignes.indexOf(l), 1);
      else if (l) l[1] = valeur; else if (valeur !== null) r.lignes.push([NOM, valeur, '']);
      res.writeHead(200, entetes); return res.end(JSON.stringify({ absences: m === 'absences-direction' ? 'direction' : 'avant' }));
    }
    // Lot 16 — /reglage?mode=series&valeur=1|0 : installe le lot (une fois), branche le faux registre, coche ou décoche la case
    if (m === 'series') {
      google.proprietes.PLANNING_SHEET_ID = 'PLANSERIES';
      const bilan = ctx.installerLot16Production();
      const l = (google.feuilles['Réglages'] || { lignes: [] }).lignes.find(x => /^Séries d’atelier/.test(String(x[0])));
      if (l) l[1] = url.searchParams.get('valeur') !== '0';
      res.writeHead(200, entetes); return res.end(JSON.stringify({ series: !!l && l[1], installe: /installation terminée/.test(bilan) }));
    }
    // Lot 16 — /reglage?mode=serie-ancienne : pose dans le journal une fiche « à valider » comme il en reste sur une copie
    // installée avant la v11.8 (sans numéro, sans ligne dans le registre), demandée par poseur2
    if (m === 'serie-ancienne') {
      const J = google.feuilles['Séries (journal)'], l = new Array(26).fill('');
      [[0, 'fiche-9001-abcd'], [4, 'CHANTIER TEST 1'], [5, 'Mobilier'], [6, ctx.serCodeSemaine_(ctx.serAujourdhui_())], [7, 'à valider'], [8, 'poseur2'], [9, new Date(Date.now() - 86400000)],
        [13, 'écrit'], [14, 'fiche à valider'], [17, 'partis'], [19, 'Kévin TEST'], [20, 'Délai : Semaine S51 — 1 bloc(s), 0 photo(s)']].forEach(x => { l[x[0]] = x[1]; });
      if (J) J.lignes.push(l);
      res.writeHead(200, entetes); return res.end(JSON.stringify({ ancienne: !!J }));
    }
    // Lot 17 — /reglage?mode=atelier-essai : les colonnes de la prévision de charge et des séries d'essai dans le faux registre
    // (tous les états, avec ce que la vue « Atelier » ne doit jamais montrer) ; /reglage?mode=planning-panne&valeur=1|0 : le planning ne répond plus
    if (m === 'atelier-essai') {
      const f = google.classeurs.PLANSERIES.feuilles['SÉRIES'], ici = ctx.serAujourdhui_();
      ['Heures prévues (fiche de fab)', 'Quantités : « 8x75 + 4x98 »', 'Calcul des heures (vide : automatique)'].forEach((x, i) => { f.lignes[0][18 + i] = x; });
      const semaine = decalage => ctx.serCodeSemaine_(ctx.serDecaler_(ici, decalage)), jour = n => new Date(Date.now() - n * 86400000);
      const l = (numero, chantier, type, etat, faiteLe, semaines) => [numero, chantier, type, semaine(-7), etat, 'lun. (1 j)', 'OPERATEUR SECRET', '12 h 30', 4321.5, '', '', 'https://lien.secret/pdf',
        'DEMANDEUR SECRET', 'VALIDEUR SECRET', faiteLe, 'REMARQUE SECRETE', 'ref-' + numero, semaines, 77.25, '66x75 + 33x98'];
      [l('B0101', 'CHANTIER TEST 1', 'Huisseries', 'faite', jour(3), ''), l('B0102', 'chantier test 1', 'Huisseries', 'en cours', '', '|' + semaine(-7) + '|' + semaine(0) + '|'),
        l('B0107', 'CHANTIER TEST 1', 'Mobilier', 'planifiée', '', '|' + semaine(7) + '|'), l('B0103', 'CHANTIER TEST 1', 'Huisseries', 'à planifier', '', ''),
        l('B0104', 'CHANTIER TEST 1', 'Huisseries', 'annulée', '', ''), l('B0105', 'CHANTIER TEST 2', 'Huisseries', 'en cours', '', '|' + semaine(0) + '|'),
        l('B0106', 'CHANTIER TEST 1', 'Huisseries', 'faite', jour(40), '')].forEach(x => f.lignes.push(x));
      res.writeHead(200, entetes); return res.end(JSON.stringify({ atelier: 'essai', semaine: semaine(0), suivante: semaine(7) }));
    }
    if (m === 'planning-panne') {
      google.classeurs.PLANSERIES.enPanne = url.searchParams.get('valeur') !== '0';
      res.writeHead(200, entetes); return res.end(JSON.stringify({ planningEnPanne: google.classeurs.PLANSERIES.enPanne }));
    }
    if (m === 'transition-ouverte') { delete google.proprietes.FIN_TRANSITION; res.writeHead(200, entetes); return res.end('{"transition":"ouverte"}'); }
    if (m === 'deconnecter') {
      const l = U.lignes.find(x => x[0] === url.searchParams.get('id'));
      if (l) { l[7] = true; ctx.traiterComptes(); }
      res.writeHead(200, entetes); return res.end('{"deconnecte":' + !!l + '}');
    }
    // Lot 12 — /reglage?mode=lot12 : prépare le monde du lot 12 (numéros de chantier, cinq chantiers de plus dont un terminé,
    //   onglet Réglages). mode=tous-chantiers&valeur=1|0 : allume ou éteint le réglage. mode=planifie&id=…&numero=…&debut=AAAA-MM-JJ :
    //   pose une ligne dans l'onglet Planifiés, comme l'aurait fait la lecture du planning (testée côté serveur, sans page).
    if (m === 'lot12') {
      const C = google.feuilles['Chantiers'].lignes;
      if (C.length < 5) {
        C[1][4] = '0501'; C[2][4] = '0502';
        C.push(['CHANTIER TEST 3', 'LIEU 3', 'En cours', 'Franck TEST', '90'], ['CHANTIER TEST 4', 'LIEU 4', 'En cours', 'Franck TEST', '1201'],
          ['CHANTIER SANS NUMERO', 'LIEU 5', 'En cours', 'Franck TEST', ''], ['CHANTIER TEST 5', 'LIEU 7', 'En cours', 'Franck TEST', '0700'], ['CHANTIER FINI', 'LIEU 6', 'Terminé', 'Sébastien TEST', '0400']);
        ctx.installerLot12Production();
        ctx.traiterComptes();
      }
      res.writeHead(200, entetes); return res.end('{"lot12":true}');
    }
    if (m === 'commander') {
      const l = ligneCommander();
      if (l) l[1] = url.searchParams.get('valeur') === '1';
      res.writeHead(200, entetes); return res.end('{"reglage":' + !!l + '}');
    }
    if (m === 'tous-chantiers') {
      const l = (google.feuilles['Réglages'] || { lignes: [] }).lignes.find(x => /Tous les comptes/.test(String(x[0])));
      if (l) l[1] = url.searchParams.get('valeur') === '1';
      res.writeHead(200, entetes); return res.end('{"reglage":' + !!l + '}');
    }
    if (m === 'planifie') {
      google.proprietes.PLANNING_SHEET_ID = 'PLAN';
      const sh = ctx.feuille_('Planifiés', ['Compte', 'N° du chantier', 'Chantier', 'Série commencée le (lundi)', 'Dernière semaine planifiée (lundi)', 'Mis à jour le', '', 'À voir (écrit par l’appli)']);
      const P = google.feuilles['Planifiés'].lignes, id = url.searchParams.get('id'), numero = url.searchParams.get('numero'), debut = url.searchParams.get('debut');
      const aujourdhui = new Date().toISOString().slice(0, 10);
      const ligne = P.find(x => x[0] === id && x[1] === numero);
      if (ligne) { ligne[3] = debut; ligne[4] = aujourdhui; } else P.push([id, numero, '', debut, aujourdhui, new Date()]);
      res.writeHead(200, entetes); return res.end('{"planifie":' + !!sh + '}');
    }
    if (m === 'acces') {
      const col = A.lignes[0].indexOf(url.searchParams.get('id'));
      const lequel = url.searchParams.get('chantier') || 'CHANTIER TEST 1';   // lot 12 : &chantier=… pour une autre case
      if (col > 1) A.lignes.forEach(l => { if (l[0] === lequel) l[col] = url.searchParams.get('valeur') === '1'; });
      res.writeHead(200, entetes); return res.end('{"acces":' + (col > 1) + '}');
    }
    // Lot 10 : horloge du serveur, passage du réveil des 10 minutes, case « Commandé »
    if (m === 'horloge') {
      const quand = url.searchParams.get('quand') || 'reel', ms = quand === 'reel' ? 0 : Date.parse(quand);
      if (quand !== 'reel' && !(ms > 0)) { res.writeHead(400, entetes); return res.end('{"erreur":"date illisible"}'); }
      ctx.maintenant_ = quand === 'reel' ? () => Date.now() : () => ms;
      res.writeHead(200, entetes); return res.end(JSON.stringify({ horloge: quand === 'reel' ? 'reel' : ms }));
    }
    if (m === 'oublier-passage') { delete google.proprietes.DEMANDES_PASSAGE; delete google.proprietes.DEMANDES_REPORT; res.writeHead(200, entetes); return res.end('{"passage":"oublié"}'); }
    if (m === 'reveil') { res.writeHead(200, entetes); return res.end(JSON.stringify({ reveil: ctx.traiterComptes() })); }
    if (m === 'commande') {
      const quoi = url.searchParams.get('quoi') || '', valeur = url.searchParams.get('valeur') === '1';
      let n = 0;
      ((google.feuilles['Demandes'] || { lignes: [] }).lignes).slice(1).forEach(l => { if (l[3] === quoi) { l[5] = valeur; n++; } });
      res.writeHead(200, entetes); return res.end(JSON.stringify({ commande: n }));
    }
    if (m === 'articles') {
      if (url.searchParams.get('absent') === '1') delete google.feuilles['Articles'];
      else {
        if (!google.feuilles['Articles']) ctx.installerLot10Production();   // recrée l'onglet, vide
        const nombre = Number(url.searchParams.get('nombre') || 0);
        const liste = nombre > 0 ? Array.from({ length: nombre }, (_, i) => 'Article long ' + String(i + 1).padStart(3, '0'))
          : (url.searchParams.get('liste') || '').split('|').filter(Boolean);
        google.feuilles['Articles'].lignes = [['Article']].concat(liste.map(t => [t]));
      }
      res.writeHead(200, entetes); return res.end(JSON.stringify({ articles: google.feuilles['Articles'] ? google.feuilles['Articles'].lignes.length - 1 : 'absent' }));
    }
    if (m === 'recharger-carnet') { chargerCarnet(); viderCacheCarnet(); res.writeHead(200, entetes); return res.end('{"carnet":"relu"}'); }
    // Lot 4 : la liste carnet.json absente (en cours d'arrivée) puis revenue ; un second état du Drive (redépôt, nouvel indice) ; un compte désactivé
    if (m === 'carnet-sans-liste' || m === 'carnet-liste') {
      const c = dossierCarnet(); if (c) c.enfants.forEach(x => { if (x.nom === 'carnet.json') x.corbeille = m === 'carnet-sans-liste'; });
      viderCacheCarnet(); res.writeHead(200, entetes); return res.end('{"liste":"' + m + '"}');
    }
    if (m === 'carnet-introuvable' || m === 'carnet-retrouve') {
      const ch = google.elements.RACINE.enfants.find(x => x.nom === 'CHANTIER TEST 1' && !x.corbeille);
      if (ch) ch.enfants.forEach(x => { if (x.nom === 'CARNET') x.corbeille = m === 'carnet-introuvable'; });
      viderCacheCarnet(); res.writeHead(200, entetes); return res.end('{"carnet":"' + m + '"}');
    }
    if (m === 'carnet-2') {
      const c = dossierCarnet(); if (c) c.enfants.forEach(x => { x.corbeille = true; });
      if (process.env.LOUE_RACINE_ESSAI_2) recopier(process.env.LOUE_RACINE_ESSAI_2, google.elements.RACINE);
      viderCacheCarnet(); res.writeHead(200, entetes); return res.end('{"carnet":"second état"}');
    }
    if (m === 'desactiver') {
      const l = U.lignes.find(x => x[0] === url.searchParams.get('id'));
      if (l) { l[3] = false; ctx.traiterComptes(); }
      res.writeHead(200, entetes); return res.end('{"desactive":' + !!l + '}');
    }
    mode = m;
    if (mode === 'quota') google.etat.quota = 5; else google.etat.quota = 100;
    res.writeHead(200, entetes); return res.end(JSON.stringify({ mode }));
  }
  if (url.pathname === '/etat') {
    res.writeHead(200, entetes);
    return res.end(JSON.stringify({ mode, mails: google.mails.map(m => ({ to: m.to, sujet: m.sujet, bcc: m.opts.bcc || '' })),
      envois: (google.feuilles['Envois'] || { lignes: [] }).lignes, quota: google.etat.quota,
      signalements: (google.feuilles['Signalements'] || { lignes: [] }).lignes,   // lot 7
      receptions: (google.feuilles['Réceptions Support'] || { lignes: [] }).lignes.slice(1).map(l => l.slice(1)),   // lot 15
      // lot 14 : le suivi des absences, et les liens « accepter » / « refuser » du dernier mail à la direction
      absences: (google.feuilles['Absences suivi'] || { lignes: [] }).lignes.slice(1).map(l => [l[0], l[2], l[3], l[4], l[7], l[8], l[9], l[11]]),
      liensAbsence: (google.mails.filter(m => /Demande d'absence/.test(m.sujet)).slice(-1)[0] || { texte: '' }).texte.match(/https:\/\/\S+absence-reponse\.html\?\S+/g) || [],
      notes: (google.feuilles['Notes'] || { lignes: [] }).lignes,                 // lot 3
      // lot 16 : le journal des séries (numéro, chantier, type, semaine, état, registre, mails) et le registre du faux planning
      series: (google.feuilles['Séries (journal)'] || { lignes: [] }).lignes.slice(1).map(l => [l[1], l[4], l[5], l[6], l[7], l[13], l[17]]),
      registre: google.classeurs.PLANSERIES.feuilles['SÉRIES'].lignes.slice(1).map(l => [l[0], l[1], l[2], l[3], l[4], l[15] || '']),
      // lot 17 : les deux colonnes de la prévision de charge écrites par l'appli (heures de la fiche, quantité)
      registre17: google.classeurs.PLANSERIES.feuilles['SÉRIES'].lignes.slice(1).map(l => [l[0], l[4], l[18] === undefined ? '' : l[18], l[19] === undefined ? '' : l[19]]),
      comptesRendus: (google.feuilles['Comptes rendus'] || { lignes: [] }).lignes,   // lot 8b
      // lot 10 : l'onglet « Demandes » et les récapitulatifs « À commander » partis (sujet et texte)
      demandes: (google.feuilles['Demandes'] || { lignes: [] }).lignes,
      recaps: google.mails.filter(m => /^À commander — /.test(m.sujet)).map(m => ({ to: m.to, sujet: m.sujet, texte: m.texte })),
      urgents: google.mails.filter(m => /^Urgent — /.test(m.sujet)).map(m => ({ to: m.to, sujet: m.sujet })),   // v11.13 : demandes « urgent »
      // lot 8b : le texte des 5 derniers PDF envoyés (sans les images), pour vérifier ce qui est imprimé
      pdfs: google.mails.filter(m => m.opts && m.opts.attachments && m.opts.attachments[0]).slice(-5)
        .map(m => ({ sujet: m.sujet, texte: String(m.opts.attachments[0].contenu).replace(/base64,[A-Za-z0-9+\/=]+/g, 'base64,…').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 3000),
          images: (String(m.opts.attachments[0].contenu).match(/<img /g) || []).length })),
      version: ctx.doGet({ parameter: {} }).contenu,
      partagesParLien: Object.values(google.elements).filter(e => e.acces !== 'PRIVATE').map(e => e.nom),
      sansCompte: (google.feuilles['Sans compte'] || { lignes: [] }).lignes, utilisateurs: U.lignes.map(l => [l[0], l[2], l[5], l[9]]) }));
  }
  let corps = '';
  req.on('data', c => { corps += c; });
  req.on('end', () => {
    const repondre = () => {
      if (mode === 'panne') { res.writeHead(500, entetes); return res.end('{"erreur":"panne simulée"}'); }
      let sortie;
      try {
        const parametres = Object.fromEntries(url.searchParams);
        sortie = req.method === 'POST' ? ctx.doPost({ postData: { contents: corps } }) : ctx.doGet({ parameter: parametres });
      } catch (e) {
        res.writeHead(500, entetes); return res.end(JSON.stringify({ erreur: e.message }));
      }
      // « perdue » : seule la réponse de la FICHE est perdue (la fiche, elle, a bien été traitée)
      if (mode === 'perdue' && req.method === 'POST' && corps.indexOf('"action":"fiche"') > -1) { req.socket.destroy(); return; }
      const jsonp = /^[A-Za-z_$][\w$]*\(/.test(sortie.contenu);
      res.writeHead(200, Object.assign({}, entetes, jsonp ? { 'Content-Type': 'application/javascript' } : {}));
      res.end(sortie.contenu);
    };
    if (mode === 'lent') setTimeout(repondre, 6000); else repondre();
  });
}).listen(port, '127.0.0.1', () => console.log('Faux serveur Apps Script sur http://127.0.0.1:' + port + '/exec'));

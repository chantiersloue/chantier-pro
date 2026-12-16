// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — L'ONGLET « FOURNISSEURS » (lot 16 C2)
//
// Ce fichier est recopié dans les DEUX programmes du planning (outils/construire-planning.js), après Commandes.gs.
// L'onglet FOURNISSEURS est rempli À LA MAIN par Franck (fournisseur, familles, contacts, adresse mail, téléphone, mode de
// commande, délai habituel, « à consulter pour les demandes de prix »). Ce programme le LIT seulement :
//   - il sert de liste de choix à la colonne « Fournisseur » de COMMANDES (un nom hors liste est accepté, et signalé) ;
//   - quand un fournisseur n'a qu'une famille, la famille de la commande se remplit seule ;
//   - « Vérifier l'atelier » dit ce qui est à corriger (un nom écrit deux fois, une famille inconnue, une adresse mal écrite).
// RIEN N'EST ENVOYÉ À PERSONNE par ce programme : les adresses ne servent qu'à être lues par Franck.
// LES COORDONNÉES DES FOURNISSEURS SONT DES DONNÉES RÉELLES : elles ne sont que dans le Sheet, JAMAIS dans ce dépôt (public),
// ni dans les tests (qui n'utilisent que des noms inventés).
// ═══════════════════════════════════════════════════════════════════════════════
const FR_VERSION = 'Fournisseurs 1.1';
const FR_TITRES = ['Fournisseur', 'Famille(s)', 'Contact(s)', 'Adresse mail', 'Téléphone', 'Mode de commande', 'Délai habituel (semaines)', 'À consulter', 'Remarque'];
const FR_C = { nom: 1, familles: 2, contacts: 3, mail: 4, tel: 5, mode: 6, delai: 7, consulter: 8, remarque: 9, nb: 9 };
const FR_MODES = ['bon joint', 'texte du mail', 'site', 'devis signé'];
// (planning 1.20) les DEUX côtés sont comparés sans accents, sans majuscules et sans espaces insécables : avant, « devis signé » tapé
// perdait son accent, pas celui de la liste — il était toujours refusé
function frModeConnu_(mode) {
  const net = v => plNorm_(String(v === null || v === undefined ? '' : v).replace(/[\u00a0\u2007\u202f]/g, ' '));
  return FR_MODES.some(m => net(m) === net(mode));
}
const FR_LIGNES_MAX = 500;         // lignes lues dans FOURNISSEURS, au plus

// ── Les règles (aucun service de Google) ──
// Les familles d'une case : « Panneaux et chants, Bois massif » → ['Panneaux et chants', 'Bois massif'] (séparées par une virgule,
// un point-virgule ou un retour à la ligne ; « et » ne sépare pas : « Panneaux et chants » est UNE famille)
function frFamilles_(texte) {
  return String(texte === null || texte === undefined ? '' : texte).split(/[,;\n]+/).map(plTexte_).filter((f, k, t) => f && t.indexOf(f) === k);
}
// Lot 17 — LE DÉLAI HABITUEL (colonne « Délai habituel (semaines) ») : un nombre de semaines (« 6 », « 6,5 »), ou un délai par
// famille, en semaines entières (« Portes 6, Vitrage 3 »). Rend { defaut: nombre ou null, parFamille: { portes: 6 }, probleme }.
// « Portes 6,5 » est ambigu (la virgule sépare les familles) : rien n'est retenu, et c'est dit.
function frDelais_(texte) {
  const r = { defaut: null, parFamille: {}, probleme: '' }, bon = n => n > 0 && n <= 60;
  if (typeof texte === 'number') { if (bon(texte)) r.defaut = texte; else if (texte) r.probleme = String(texte); return r; }
  const t = plTexte_(texte);
  if (!t) return r;
  if (/^\d+([.,]\d+)?$/.test(t)) { const n = Number(t.replace(',', '.')); if (bon(n)) r.defaut = n; else r.probleme = t; return r; }
  t.split(/[,;\n]+/).map(plTexte_).filter(Boolean).forEach(m => {
    const x = /^([^\d]*[A-Za-zÀ-ÿ][^\d:=]*?)\s*[:=]?\s*(\d{1,2})$/.exec(m);
    if (!x || !bon(Number(x[2])) || r.parFamille[plNorm_(x[1])] !== undefined) { r.probleme = r.probleme || m; return; }
    r.parFamille[plNorm_(x[1])] = Number(x[2]);
  });
  if (r.probleme) r.parFamille = {};
  return r;
}
// Le délai habituel d'un fournisseur de l'index pour une famille : celui de la famille, sinon le délai général ; null si rien
function frDelaiPour_(f, famille) {
  const d = f && f.delais;
  if (!d) return null;
  const k = plNorm_(famille);
  return k && d.parFamille[k] !== undefined ? d.parFamille[k] : d.defaut;
}
// Une adresse mail a-t-elle la forme d'une adresse ? (plusieurs adresses : séparées par une virgule, un point-virgule ou un espace)
function frMailsMalEcrits_(texte) {
  return plTexte_(texte).split(/[\s,;]+/).filter(a => a && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(a));
}
// L'index des fournisseurs. lignes = FOURNISSEURS sans les titres (9 colonnes) ; familles = la liste de RÉGLAGES ATELIER.
// Rend { parNom: { 'fournisseur a': { nom, familles: [...], consulter, ligne, delais: frDelais_ } }, nb, problemes: [textes pour Franck] }.
// Un nom écrit deux fois : la PREMIÈRE ligne sert, la seconde est signalée.
function frIndex_(lignes, familles) {
  const parNom = {}, problemes = [];
  let nb = 0;
  (lignes || []).forEach((r, i) => {
    const ligne = i + 2, nom = plTexte_(r[FR_C.nom - 1]), ou = 'FOURNISSEURS, ligne ' + ligne + ' : ';
    if (!nom) {
      if (r.slice(1, FR_C.nb).some(v => v !== false && plTexte_(v))) problemes.push(ou + 'des renseignements, mais pas de nom de fournisseur.');
      return;
    }
    const cle = plNorm_(nom);
    if (parNom[cle]) { problemes.push(ou + '« ' + nom.slice(0, 40) + ' » est déjà écrit ligne ' + parNom[cle].ligne + ' (seule la première ligne sert).'); return; }
    const lues = frFamilles_(r[FR_C.familles - 1]).map(f => cdFamille_(f, familles));
    lues.filter(f => !cdFamilleConnue_(f, familles)).forEach(f => problemes.push(ou + 'la famille « ' + f.slice(0, 40) + ' » n’est pas dans la liste de RÉGLAGES ATELIER (plusieurs familles : séparées par une virgule).'));
    const mode = plTexte_(r[FR_C.mode - 1]);
    if (mode && !frModeConnu_(mode)) problemes.push(ou + 'le mode de commande « ' + mode.slice(0, 30) + ' » n’est pas dans la liste (' + FR_MODES.join(', ') + ').');
    if (frMailsMalEcrits_(r[FR_C.mail - 1]).length) problemes.push(ou + 'l’adresse mail semble mal écrite.');
    const delais = frDelais_(r[FR_C.delai - 1]);
    if (delais.probleme) problemes.push(ou + 'le délai habituel « ' + delais.probleme.slice(0, 25) + ' » n’est pas lisible (un nombre de semaines, ou par famille : « Portes 6, Vitrage 3 »).');
    Object.keys(delais.parFamille).forEach(k => { if (!cdFamilleConnue_(cdFamille_(k, familles), familles)) problemes.push(ou + 'délai habituel : la famille « ' + k.slice(0, 30) + ' » n’est pas dans la liste de RÉGLAGES ATELIER.'); });
    parNom[cle] = { nom: nom, familles: lues, consulter: cdVrai_(r[FR_C.consulter - 1]), ligne: ligne, delais: delais };
    nb++;
  });
  return { parNom: parNom, nb: nb, problemes: problemes };
}

// ── Les gestes sur le Sheet ──
// L'onglet FOURNISSEURS, reconnu à sa ligne de titres EXACTE ; null sinon
function frgOnglet_(ss) {
  const sh = ss.getSheetByName(CD_ONGLETS.fournisseurs);
  if (!sh) return null;
  try {
    const t = sh.getRange(1, 1, 1, FR_C.nb).getValues()[0];
    return FR_TITRES.every((x, i) => plTexte_(t[i]) === x) ? sh : null;
  } catch (err) { return null; }
}
// L'index lu dans le Sheet ; null si l'onglet n'est pas là (ou n'est pas celui du programme)
function frgLire_(ss, familles) {
  const sh = frgOnglet_(ss);
  if (!sh) return null;
  const n = Math.min(FR_LIGNES_MAX, Math.max(0, sh.getLastRow() - 1));
  return frIndex_(n ? sh.getRange(2, 1, n, FR_C.nb).getValues() : [], familles);
}
// Créer l'onglet FOURNISSEURS s'il manque (vide : Franck y colle ses fournisseurs). Un onglet qui existe n'est jamais touché.
// Rend les lignes du bilan.
function frgInstaller_(ss) {
  const nom = CD_ONGLETS.fournisseurs;
  if (ss.getSheetByName(nom)) return [frgOnglet_(ss) ? '• Onglet ' + nom + ' : il existait déjà, pas touché.'
    : '⚠ Un onglet « ' + nom + ' » existe déjà, mais ses titres ne sont pas ceux du programme : il n’est pas lu. Renomme-le, puis relance cette commande.'];
  const sh = ss.insertSheet(nom, ss.getSheets().length), faits = [];
  sh.getRange(1, 1, 1, FR_C.nb).setValues([FR_TITRES]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE).setWrap(true);
  sh.setFrozenRows(1);
  try {
    const n = Math.max(1, sh.getMaxRows() - 1);
    // texte brut partout : un téléphone garde son zéro de tête, une adresse reste une adresse
    sh.getRange(2, 1, n, FR_C.consulter - 1).setNumberFormat('@');                       // pas la case à cocher « À consulter »
    sh.getRange(2, FR_C.remarque, n, 1).setNumberFormat('@');
    sh.getRange(2, FR_C.consulter, n, 1).insertCheckboxes();
    sh.getRange(2, FR_C.mode, n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(FR_MODES, true).setAllowInvalid(true).build());
    [[FR_C.nom, 200], [FR_C.familles, 220], [FR_C.contacts, 200], [FR_C.mail, 240], [FR_C.tel, 130], [FR_C.mode, 130], [FR_C.delai, 110], [FR_C.consulter, 100], [FR_C.remarque, 260]]
      .forEach(x => sh.setColumnWidth(x[0], x[1]));
  } catch (err) { faits.push('⚠ Onglet ' + nom + ' : présentation incomplète (' + err.message + ').'); }
  faits.push('✅ Onglet ' + nom + ' créé, vide : colle-y tes fournisseurs (en « valeurs seulement » : Ctrl+Maj+V).');
  return faits;
}

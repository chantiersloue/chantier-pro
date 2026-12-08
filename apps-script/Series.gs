// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
// LOT 16 — LES SÉRIES D'ATELIER : numéro automatique, fiche de fabrication « à valider », registre dans le planning
//
// Demande de Franck (08/12/2026) : les conducteurs tiennent l'atelier ; plus de numéro donné à la main, plus de ressaisie.
//   - UN RÉGLAGE, livré ÉTEINT : la ligne « Séries d'atelier » de l'onglet « Réglages ». Éteint (ou sans la ligne) : la fiche de
//     fabrication part EXACTEMENT comme avant ce lot. C'est aussi le retour arrière.
//   - SEUL CE SERVEUR DONNE UN NUMÉRO, sous verrou, et il le garde dans SON journal (onglet « Séries (journal) » de ce Sheet :
//     référence de la fiche → numéro). Une fiche renvoyée, ou validée par deux conducteurs en même temps, retrouve le MÊME
//     numéro. Un numéro tapé par un téléphone est ignoré.
//   - La fiche d'un conducteur (ou d'un admin, ou du chef d'atelier réglé) est numérotée tout de suite. Toute autre fiche
//     (poseur, gars de l'atelier, compte désactivé, sans compte, fiche rangée par un autre) part « À VALIDER » : pas de numéro,
//     pas de mail à l'atelier ; ses données attendent dans le dossier Drive « _FICHES À VALIDER ». Un conducteur la valide
//     (en-tête corrigé, note imprimée en tête du PDF) : le numéro tombe à ce moment ; ou il l'annule, avec un motif.
//   - LE REGISTRE est l'onglet SÉRIES du Sheet « Planning Loué ». C'est le SEUL onglet du planning où l'appli écrit (avec la
//     case « dernier numéro » de RÉGLAGES ATELIER), par UNE SEULE fonction (serRegistreOuvrir_), jamais dans une semaine ;
//     aucune ligne n'est déplacée ni supprimée ; le serveur de TEST refuse un planning marqué PRODUCTION, et l'inverse.
//     Planning en panne : la fiche part quand même, la ligne est écrite au passage suivant (toutes les 10 minutes).
// Plan : docs/lot16-plan.md. Décisions : D16-… (DECISIONS.md). Aucun nom réel ni identifiant ici : le dépôt est public.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
const SHEET_SERIES_JOURNAL = 'Séries (journal)';
const SER_J_ENTETES = ['Référence', 'N°', 'Préfixe', 'Rang', 'Chantier', 'Type', 'Semaine souhaitée', 'État', 'Demandée par (compte)', 'Demandée le',
  'Validée par (compte)', 'Validée le', 'PDF (identifiant Drive)', 'Registre', 'Origine', 'Note du conducteur', 'Motif d’annulation', 'Mails',
  'Dossier (fiche à valider)', 'Auteur', 'Résumé', 'Semaine de la fiche'];
const COL_SJ = { ref: 1, numero: 2, prefixe: 3, rang: 4, chantier: 5, type: 6, semaine: 7, etat: 8, demandeePar: 9, demandeeLe: 10, valideePar: 11,
  valideeLe: 12, pdf: 13, registre: 14, origine: 15, note: 16, motif: 17, mails: 18, dossier: 19, auteur: 20, resume: 21, semaineFiche: 22, nb: 22 };
const SER_ETAT = { aValider: 'à valider', validee: 'validée', annulee: 'annulée' };
const SER_REG = { ecrit: 'écrit', aEcrire: 'à écrire' };
const SER_MAILS = { aEnvoyer: 'à envoyer', partis: 'partis', sans: 'sans objet', enCours: 'envoi en cours ', aVerifier: 'à vérifier' };
const SER_ORIGINE = { fiche: 'fiche', demande: 'fiche à valider', bureau: 'bureau' };
// Le registre, dans le Sheet « Planning Loué » (mêmes colonnes que planning/Series.gs : un test les compare)
const SER_ONGLET_SERIES = 'SÉRIES';
const SER_ONGLET_REGLAGES = 'RÉGLAGES ATELIER';
const SER_C = { numero: 1, chantier: 2, type: 3, semaine: 4, etat: 5, prevu: 6, operateur: 7, temps: 8, materiaux: 9, cdePortes: 10, cdeVitrage: 11, pdf: 12, demandee: 13, validee: 14, faiteLe: 15, remarque: 16, ref: 17, semaines: 18, nb: 18 };
const SER_R = { ligEnv: 2, colValeur: 2, lig1: 6, max: 60, colPrefixe: 1, colDernier: 3, colType: 5, colTypePrefixe: 6, nbCol: 7 };
const SER_ETAT_REGISTRE = { aValider: 'à valider', aPlanifier: 'à planifier', annulee: 'annulée' };
// Les trois lignes de l'onglet « Réglages »
const SER_REGLAGE_LOT = 'Séries d’atelier (numéro automatique, registre)';
const SER_REGLAGE_CHEF_RECOIT = 'Le chef d’atelier reçoit les fiches de fabrication validées';
const SER_REGLAGE_CHEF_VALIDE = 'Compte du chef d’atelier qui valide lui-même (son identifiant)';
const SER_DOSSIER = '_FICHES À VALIDER';
const SER_FICHIER_DONNEES = 'fiche.json';
const SER_FICHIER_PDF = 'A-VALIDER.pdf';
const SER_MAX_PAR_JOUR = 20;                 // fiches « à valider » par compte et par jour
const SER_RAPPEL_JOURS_OUVRES = 2;           // une fiche qui attend depuis 2 jours ouvrés : rappel quotidien à Franck seul
const SER_ALERTE_JOURS = 60;                 // … depuis 60 jours : alerte (rien n'est supprimé sans lui)
const SER_PDF_MAX_OCTETS = 10 * 1024 * 1024;
const SER_COUPE_MS = 15 * 60 * 1000;         // un envoi « en cours » depuis plus de 15 minutes a été coupé : Franck vérifie
const SER_PROP_TYPES = 'SERIES_TYPES';       // { jour, prefixes: ['H'…], types: [[type, préfixe]…] } : la copie de RÉGLAGES ATELIER
const SER_PROP_DERNIERS = 'SERIES_DERNIERS'; // { H: 12, … } : le plus grand rang donné par préfixe (le journal fait foi ; ceci le double)
const SER_PROP_JOUR = 'SERIES_JOUR';         // le jour du dernier passage quotidien (types, rappel)
const SER_PREFIXE_DEFAUT = 'A';
const SER_PREFIXES_DEFAUT = ['H', 'M', 'A'];
const SER_TYPES_DEFAUT = [['Huisseries', 'H'], ['Mobilier', 'M'], ['Portes intérieures / blocs-portes', 'A'], ['Portes vitrées', 'A'], ['Châssis vitrés', 'A'],
  ['Gaines techniques', 'A'], ['Ébrasements', 'A'], ['Plinthes', 'A'], ['Étagères', 'A'], ['Aménagement de placard', 'A'], ['Socles', 'A'],
  ['Habillages / tablettes', 'A'], ['Trappes', 'A'], ['Menuiseries extérieures', 'A'], ['Divers atelier', 'A']];
const SER_TYPE_SECOURS = 'Divers atelier';

let SERIES_LU_ = null;   // le réglage, lu une fois par requête (remis à zéro par routerV5_ et par le passage de 10 minutes)

// ── Les réglages (onglet « Réglages ») ──
function serNet_(t) { return String(t === null || t === undefined ? '' : t).replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase(); }
// Les trois lignes : { lot: { ligne, valeur }, chefRecoit, chefValide, sh } ; une ligne absente ou écrite deux fois : { ligne: 0, valeur: '' }
function serReglages_() {
  if (SERIES_LU_) return SERIES_LU_;
  const r = { sh: null, lot: { ligne: 0, valeur: '' }, chefRecoit: { ligne: 0, valeur: '' }, chefValide: { ligne: 0, valeur: '' } };
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_REGLAGES);
  if (sh && sh.getLastRow() >= 2) {
    r.sh = sh;
    const lignes = sh.getRange(2, 1, Math.min(50, sh.getLastRow() - 1), 2).getValues();
    [['lot', SER_REGLAGE_LOT], ['chefRecoit', SER_REGLAGE_CHEF_RECOIT], ['chefValide', SER_REGLAGE_CHEF_VALIDE]].forEach(x => {
      const trouvees = [];
      lignes.forEach((l, i) => { if (serNet_(l[0]) === serNet_(x[1])) trouvees.push(i); });
      if (trouvees.length === 1) r[x[0]] = { ligne: trouvees[0] + 2, valeur: lignes[trouvees[0]][1] };
    });
  }
  SERIES_LU_ = r;
  return r;
}
// Vrai seulement si la case de la ligne « Séries d'atelier » est cochée. Une panne de lecture du Sheet remonte (le téléphone réessaie).
function seriesAllume_() { return serReglages_().lot.valeur === true; }
// Qui valide : tout Conducteur ou Admin, et le compte du chef d'atelier écrit dans le réglage (décision de Franck du 08/12/2026)
function serPeutValider_(compte) {
  if (!compte || !compte.id || compte.etiquette) return false;
  if (compte.conducteur === true) return true;
  const chef = normaliserId_(serReglages_().chefValide.valeur);
  return !!chef && chef === compte.id;
}
// Les adresses qui reçoivent une fiche validée : le conducteur du chantier (à défaut celui choisi sur la fiche), la personne
// qui valide (elle imprime), et le chef d'atelier si son réglage est allumé. Personne : Franck.
function serDestinataires_(brut, nomValideur) {
  const a = [emailConducteurChantier_(brut.chantier) || emailContact_(brut.conducteur), emailContact_(nomValideur)];
  if (serReglages_().chefRecoit.valeur === true) {
    const chef = getContactsRaw().find(r => String(r[6]).toUpperCase() === 'O');
    if (chef) a.push(String(chef[2] || ''));
  }
  const liste = a.reduce((t, x) => t.concat(decouperAdresses_(x)), []).filter((x, i, t) => t.findIndex(y => y.toLowerCase() === x.toLowerCase()) === i);
  return liste.length ? liste : [emailAdmin_()];
}

// ── Les types et les préfixes (copie de RÉGLAGES ATELIER, refaite une fois par jour : les téléphones ne dépendent pas du planning) ──
function serTypes_() {
  let lu = null;
  try { lu = JSON.parse(propriete_(SER_PROP_TYPES) || 'null'); } catch (e) { lu = null; }
  const prefixes = lu && Array.isArray(lu.prefixes) && lu.prefixes.length ? lu.prefixes : SER_PREFIXES_DEFAUT;
  const types = lu && Array.isArray(lu.types) && lu.types.length ? lu.types : SER_TYPES_DEFAUT;
  return { prefixes: prefixes, types: types.map(t => ({ type: String(t[0]), prefixe: prefixes.indexOf(t[1]) > -1 ? t[1] : SER_PREFIXE_DEFAUT })) };
}
// Le type tel qu'il est écrit dans la liste, ou '' s'il n'y est pas
function serTypeConnu_(texte) {
  const t = serTypes_().types.filter(x => serNet_(x.type) === serNet_(texte))[0];
  return t ? t.type : '';
}
function serPrefixeDe_(type) {
  const t = serTypes_().types.filter(x => serNet_(x.type) === serNet_(type))[0];
  return t ? t.prefixe : SER_PREFIXE_DEFAUT;
}
// Une ancienne page n'envoie pas de type : déduit du contenu (que des huisseries → « Huisseries » ; des blocs-portes → « Portes… »)
function serDeduireType_(brut) {
  const blocs = (Array.isArray(brut && brut.blocs) ? brut.blocs : []).filter(b => b && b.type === 'porte');
  let type = '';
  if (blocs.length && blocs.every(b => b.porteType === 'huisserie')) type = serTypeConnu_('Huisseries');
  else if (blocs.length) type = serTypeConnu_('Portes intérieures / blocs-portes');
  return type || serTypeConnu_(SER_TYPE_SECOURS) || SER_TYPE_SECOURS;
}
// Relit RÉGLAGES ATELIER dans le planning et garde la liste. Tout ce qui est lu est contrôlé (préfixe de 1 à 3 lettres, unique).
function serRafraichirTypes_() {
  const v = serRegistreOuvrir_().regl.getRange(SER_R.lig1, 1, SER_R.max, SER_R.nbCol).getValues();
  const prefixes = [], types = [], vus = {};
  v.forEach(r => { const p = String(r[SER_R.colPrefixe - 1] || '').trim().toUpperCase(); if (/^[A-Z]{1,3}$/.test(p) && prefixes.indexOf(p) < 0) prefixes.push(p); });
  if (prefixes.indexOf(SER_PREFIXE_DEFAUT) < 0) prefixes.push(SER_PREFIXE_DEFAUT);
  v.forEach(r => {
    const type = String(r[SER_R.colType - 1] || '').replace(/\s+/g, ' ').trim().slice(0, 60), p = String(r[SER_R.colTypePrefixe - 1] || '').trim().toUpperCase();
    if (!type || vus[serNet_(type)]) return;
    vus[serNet_(type)] = true;
    types.push([type, prefixes.indexOf(p) > -1 ? p : SER_PREFIXE_DEFAUT]);
  });
  if (!types.length) throw new Error('aucun type lisible dans ' + SER_ONGLET_REGLAGES);
  PropertiesService.getScriptProperties().setProperty(SER_PROP_TYPES, JSON.stringify({ jour: serAujourdhui_(), prefixes: prefixes, types: types }));
  return types.length + ' type(s), ' + prefixes.length + ' préfixe(s)';
}

// ── Les semaines (norme ISO, comme le planning) : un jour s'écrit « AAAA-MM-JJ », une semaine « 2026-S48 » ──
function serAujourdhui_() { return Utilities.formatDate(new Date(maintenant_()), 'Europe/Paris', 'yyyy-MM-dd'); }
function serDate_(iso) { const p = String(iso).split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])); }
function serIso_(d) { const z = n => (n < 10 ? '0' : '') + n; return d.getUTCFullYear() + '-' + z(d.getUTCMonth() + 1) + '-' + z(d.getUTCDate()); }
function serDecaler_(iso, jours) { const d = serDate_(iso); d.setUTCDate(d.getUTCDate() + jours); return serIso_(d); }
function serLundi_(iso) { return serDecaler_(iso, -((serDate_(iso).getUTCDay() + 6) % 7)); }
function serCodeSemaine_(iso) {
  const lundi = serLundi_(iso), annee = Number(serDecaler_(lundi, 3).slice(0, 4)), premier = serLundi_(annee + '-01-04');
  const n = 1 + Math.round((serDate_(lundi) - serDate_(premier)) / (7 * 86400000));
  return annee + '-S' + (n < 10 ? '0' : '') + n;
}
// Le lundi d'un code « 2026-S48 », ou '' si cette semaine n'existe pas
function serLundiDeCode_(code) {
  const m = /^(\d{4})-S(\d{2})$/.exec(String(code || '').trim());
  if (!m || Number(m[2]) < 1 || Number(m[2]) > 53) return '';
  const lundi = serDecaler_(serLundi_(m[1] + '-01-04'), (Number(m[2]) - 1) * 7);
  return serCodeSemaine_(lundi) === m[1] + '-S' + m[2] ? lundi : '';
}
// La semaine souhaitée, d'après le délai déjà saisi sur la fiche (pas de nouvelle case) :
//   « Semaine S19 » → la prochaine semaine 19 (celle de cette année, sauf si elle est passée depuis plus de 6 mois) ;
//   « Pour le 30/11 » → la semaine de ce jour ; si c'est un lundi ou un mardi, la semaine d'AVANT (il faut que ce soit prêt) ;
//   rien de lisible → la semaine en cours. Le conducteur peut la changer à la validation.
function serSemaineDuDelai_(delai, aujourdhui) {
  const courante = serCodeSemaine_(aujourdhui), t = String(delai || '');
  const s = /S\s*(\d{1,2})\b/.exec(t);
  if (s) {
    const annee = Number(courante.slice(0, 4)), code = a => a + '-S' + (Number(s[1]) < 10 ? '0' : '') + Number(s[1]);
    const lundi = serLundiDeCode_(code(annee));
    if (!lundi) return serLundiDeCode_(code(annee + 1)) ? code(annee + 1) : courante;
    return lundi < serDecaler_(aujourdhui, -182) && serLundiDeCode_(code(annee + 1)) ? code(annee + 1) : code(annee);
  }
  const d = /(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?/.exec(t);
  if (d) {
    const z = n => (Number(n) < 10 ? '0' : '') + Number(n);
    let iso = (d[3] || aujourdhui.slice(0, 4)) + '-' + z(d[2]) + '-' + z(d[1]);
    if (serIso_(serDate_(iso)) !== iso) return courante;                               // 31/02 : pas une date
    if (!d[3] && iso < serDecaler_(aujourdhui, -182)) iso = (Number(iso.slice(0, 4)) + 1) + iso.slice(4);
    const rang = (serDate_(iso).getUTCDay() + 6) % 7;
    return serCodeSemaine_(rang <= 1 ? serDecaler_(iso, -7) : iso);
  }
  return courante;
}
// Les semaines proposées dans l'appli : de la semaine en cours à 15 semaines devant. [{ code, texte }]
function serSemainesProposees_(aujourdhui) {
  const jm = iso => iso.slice(8, 10) + '/' + iso.slice(5, 7), liste = [];
  for (let i = 0, lundi = serLundi_(aujourdhui); i < 16; i++, lundi = serDecaler_(lundi, 7)) {
    const code = serCodeSemaine_(lundi);
    liste.push({ code: code, texte: 'S' + code.slice(6) + ' — du ' + jm(lundi) + ' au ' + jm(serDecaler_(lundi, 4)) });
  }
  return liste;
}

// ── Le journal des numéros (onglet de CE Sheet : personne d'autre que l'appli n'y écrit) ──
function serJournal_() { return feuille_(SHEET_SERIES_JOURNAL, SER_J_ENTETES); }
function serLignes_(sh) { return sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, COL_SJ.nb).getValues() : []; }
function serObjet_(r, ligne) {
  const o = { ligne: ligne };
  Object.keys(COL_SJ).forEach(k => { if (k !== 'nb') o[k] = r[COL_SJ[k] - 1]; });
  ['ref', 'numero', 'prefixe', 'chantier', 'type', 'semaine', 'etat', 'demandeePar', 'valideePar', 'pdf', 'registre', 'origine', 'note', 'motif', 'mails', 'dossier', 'auteur', 'resume', 'semaineFiche']
    .forEach(k => { o[k] = String(o[k] === null || o[k] === undefined ? '' : o[k]); });
  return o;
}
// La série d'une référence (ou d'un numéro), ou null
function serTrouver_(sh, ref, parNumero) {
  const lignes = serLignes_(sh), col = (parNumero ? COL_SJ.numero : COL_SJ.ref) - 1;
  for (let i = 0; i < lignes.length; i++) if (String(lignes[i][col]) === String(ref)) return serObjet_(lignes[i], i + 2);
  return null;
}
function serEcrire_(sh, ligne, valeurs) {
  Object.keys(valeurs).forEach(k => { sh.getRange(ligne, COL_SJ[k]).setValue(cellule_(valeurs[k])); });
}
function serMs_(v) { return v instanceof Date || (v && typeof v.getTime === 'function') ? v.getTime() : 0; }
// Le prochain rang d'un préfixe : après le plus grand du journal ET après le plus grand jamais donné (gardé à part : une
// ligne du journal effacée par erreur ne fait jamais redonner un numéro)
function serProchainRang_(lignes, prefixe) {
  let max = 0;
  lignes.forEach(r => { if (String(r[COL_SJ.prefixe - 1]) === prefixe) max = Math.max(max, Number(r[COL_SJ.rang - 1]) || 0); });
  let gardes = {};
  try { gardes = JSON.parse(propriete_(SER_PROP_DERNIERS) || '{}') || {}; } catch (e) { gardes = {}; }
  const rang = Math.max(max, Number(gardes[prefixe]) || 0) + 1;
  gardes[prefixe] = rang;
  PropertiesService.getScriptProperties().setProperty(SER_PROP_DERNIERS, JSON.stringify(gardes));
  return rang;
}
function serNumero_(prefixe, rang) { const n = String(rang); return prefixe + '-' + (n.length < 4 ? '0000'.slice(n.length) + n : n); }
function serVerrou_() {
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(15000)) { const e = new Error('Serveur occupé, nouvel essai automatique'); e.occupe = true; throw e; }
  return verrou;
}
// Inscrire une série dans le journal, SOUS VERROU. Une référence déjà connue rend sa ligne telle quelle (jamais un second numéro).
//   mode : 'fiche' (fiche d'un valideur : numéro tout de suite), 'bureau' (« Nouvelle série »), 'demande' (à valider : pas de numéro)
// Rend { serie, nouveau }.
function serInscrire_(ref, infos, mode) {
  const verrou = serVerrou_();
  try {
    const sh = serJournal_(), deja = serTrouver_(sh, ref);
    if (deja) return { serie: deja, nouveau: false };
    const lignes = serLignes_(sh), maintenant = new Date(maintenant_());
    if (mode === 'demande') {
      const jour = serAujourdhui_(), n = lignes.filter(r => String(r[COL_SJ.demandeePar - 1]) === infos.demandeePar && String(r[COL_SJ.origine - 1]) === SER_ORIGINE.demande
        && serMs_(r[COL_SJ.demandeeLe - 1]) && Utilities.formatDate(r[COL_SJ.demandeeLe - 1], 'Europe/Paris', 'yyyy-MM-dd') === jour).length;
      if (n >= SER_MAX_PAR_JOUR) { const e = new Error('Trop de fiches à valider aujourd’hui pour ce compte (' + SER_MAX_PAR_JOUR + ') : celle-ci est gardée dans le téléphone et partira demain.'); e.occupe = true; throw e; }
    }
    const l = new Array(COL_SJ.nb).fill('');
    const poser = (k, v) => { l[COL_SJ[k] - 1] = v; };
    poser('ref', ref); poser('chantier', infos.chantier); poser('type', infos.type); poser('semaine', infos.semaine); poser('semaineFiche', infos.semaine);
    poser('demandeePar', infos.demandeePar); poser('demandeeLe', maintenant); poser('auteur', infos.auteur); poser('resume', infos.resume || '');
    poser('registre', SER_REG.aEcrire);
    if (mode === 'demande') { poser('etat', SER_ETAT.aValider); poser('origine', SER_ORIGINE.demande); poser('mails', SER_MAILS.aEnvoyer); }
    else {
      const prefixe = serPrefixeDe_(infos.type), rang = serProchainRang_(lignes, prefixe);
      poser('prefixe', prefixe); poser('rang', rang); poser('numero', serNumero_(prefixe, rang));
      poser('etat', SER_ETAT.validee); poser('valideePar', infos.demandeePar); poser('valideeLe', maintenant);
      poser('origine', mode === 'bureau' ? SER_ORIGINE.bureau : SER_ORIGINE.fiche);
      poser('mails', mode === 'bureau' ? SER_MAILS.sans : SER_MAILS.aEnvoyer);
    }
    sh.appendRow(l.map(cellule_));
    SpreadsheetApp.flush();
    const serie = serTrouver_(sh, ref);
    if (!serie) throw new Error('la série n’a pas pu être inscrite dans le journal');
    return { serie: serie, nouveau: true };
  } finally { verrou.releaseLock(); }
}
// Prendre l'envoi d'une série (PDF et mails), SOUS VERROU : un seul traitement à la fois. Rend false si un autre l'a déjà pris.
function serPrendreEnvoi_(ref) {
  const verrou = serVerrou_();
  try {
    const sh = serJournal_(), s = serTrouver_(sh, ref);
    if (!s || s.mails !== SER_MAILS.aEnvoyer) return false;
    serEcrire_(sh, s.ligne, { mails: SER_MAILS.enCours + maintenant_() });
    SpreadsheetApp.flush();
    return true;
  } finally { verrou.releaseLock(); }
}
function serNoter_(ref, valeurs) {
  const sh = serJournal_(), s = serTrouver_(sh, ref);
  if (s) serEcrire_(sh, s.ligne, valeurs);
}

// ── LA FICHE DE FABRICATION, réglage allumé (appelée par traiterFicheFabrication) ──
function serTraiterFiche_(data, brut, contexte) {
  contexte = contexte || {};
  // Une ancienne page (sans numéro de fiche) : une référence est créée ici ; elle part toujours « à valider »
  const ref = contexte.id ? String(contexte.id) : 'anc-' + Utilities.getUuid();
  const compte = contexte.compte || null;
  const type = serTypeConnu_(brut.typeSerie) || serDeduireType_(brut);
  const nbBlocs = (Array.isArray(brut.blocs) ? brut.blocs : []).length, nbPhotos = (Array.isArray(brut.photosBase64) ? brut.photosBase64 : []).length;
  const infos = { chantier: String(brut.chantier || '').slice(0, 120), type: type, semaine: serSemaineDuDelai_(brut.delai, serAujourdhui_()),
    demandeePar: contexte.auteurId || 'sans compte', auteur: String(contexte.auteurNom && contexte.auteurId ? contexte.auteurNom : (brut.auteur || 'sans compte')).slice(0, 80),
    resume: ('Délai : ' + String(brut.delai || '—') + (brut.delaiPrecision ? ' (' + String(brut.delaiPrecision) + ')' : '') + ' — ' + nbBlocs + ' bloc(s), ' + nbPhotos + ' photo(s)'
      + (brut.zone ? ' — Zone : ' + String(brut.zone) : '')).slice(0, 300) };
  brut.typeSerie = type; data.typeSerie = esc_(type);
  // Validée tout de suite : le compte qui envoie peut valider, et c'est bien lui qui a rangé la fiche (téléphone prêté : à valider)
  const direct = serPeutValider_(compte) && (!contexte.saisiPar || contexte.saisiPar === compte.id);
  if (!direct) return serDemander_(data, brut, contexte, ref, infos);
  const s = serInscrire_(ref, infos, 'fiche').serie;
  if (s.etat === SER_ETAT.annulee) { const e = new Error('Cette série a été annulée.'); e.refusDefinitif = true; throw e; }
  // Le numéro du serveur, jamais celui du téléphone
  brut.serie = s.numero; data.serie = esc_(s.numero);
  serEnvoyer_(s, data, brut, compte.nom || '');
  try { serRegistreSynchroniser_(ref); } catch (err) { console.error('Registre des séries :', err.message); }
  contexte.serie = s.numero;
  contexte.message = 'Série ' + s.numero + ' : fiche enregistrée.';
}
// Le PDF définitif, son rangement, les mails, la ligne de l'onglet Fabrication : UNE fois par série (pris sous verrou).
// Une panne avant le premier mail rend la main (nouvel essai) ; coupé en plein envoi : rien n'est refait, Franck vérifie.
function serEnvoyer_(s, data, brut, nomValideur) {
  if (!serPrendreEnvoi_(s.ref)) return false;
  try {
    const fichier = fabEnregistrerEtEnvoyer_(data, brut, { adresses: serDestinataires_(brut, nomValideur) });
    serNoter_(s.ref, { pdf: fichier ? fichier.getId() : '', mails: SER_MAILS.partis, registre: SER_REG.aEcrire });
    return true;
  } catch (err) {
    serNoter_(s.ref, { mails: mailsPartis_() ? SER_MAILS.aVerifier : SER_MAILS.aEnvoyer });
    throw err;
  }
}
// Une fiche « à valider » : ses données et son PDF provisoire attendent dans Drive ; le conducteur du chantier est prévenu.
function serDemander_(data, brut, contexte, ref, infos) {
  const s = serInscrire_(ref, infos, 'demande').serie;
  contexte.message = 'Envoyée à votre conducteur pour validation (pas encore de numéro de série).';
  if (s.etat !== SER_ETAT.aValider || s.mails !== SER_MAILS.aEnvoyer) return;   // déjà rangée et annoncée (fiche renvoyée après une réponse perdue)
  brut.serie = ''; data.serie = '';
  const dossier = trouverOuCreerSousDossier(serDossier_(true), ref);
  const vider = nom => { const it = dossier.getFilesByName(nom); while (it.hasNext()) it.next().setTrashed(true); };
  vider(SER_FICHIER_DONNEES); vider(SER_FICHIER_PDF);
  dossier.createFile(SER_FICHIER_DONNEES, JSON.stringify(brut), 'application/json');
  const blob = pdfDuModele_(modele_fabrication, Object.assign({}, validerImages_(brut), { aValider: true }), SER_FICHIER_PDF);
  const pdf = dossier.createFile(blob);
  serNoter_(ref, { dossier: dossier.getId() });
  if (!serPrendreEnvoi_(ref)) return;
  try {
    const adresses = decouperAdresses_(emailConducteurChantier_(brut.chantier) || emailContact_(brut.conducteur));
    const lien = absAdresseAppli_() + 'series.html';
    const ligne = (titre, valeur) => '<tr><td style="color:#6A6460;padding:3px 14px 3px 0">' + titre + '</td><td>' + valeur + '</td></tr>';
    distribuer_({
      fiche: 'fabrication', chantier: brut.chantier, adresses: adresses.length ? adresses : [emailAdmin_()],
      sujet: '[Loué App] Fiche de fab À VALIDER — ' + (brut.chantier || '—'),
      html: '<div style="font-family:Arial,sans-serif;font-size:13px"><p>Bonjour,</p>'
        + '<p>Une fiche de fabrication attend votre <strong>validation</strong> : elle n’a pas encore de numéro de série et l’atelier ne l’a pas reçue.</p>'
        + '<table style="font-size:12px;border-collapse:collapse;margin:12px 0">' + ligne('Chantier', '<strong>' + (data.chantier || '—') + '</strong>')
        + ligne('Type', esc_(infos.type)) + ligne('Rédigée par', esc_(infos.auteur)) + ligne('Délai', data.delai || '—') + '</table>'
        + '<p>Le PDF provisoire est en pièce jointe. Pour valider (ou annuler) : <a href="' + lien + '">ouvrir « Séries d’atelier » dans l’appli</a>.</p>'
        + '<p style="color:#6A6460;font-size:11px;margin-top:16px">Loué App</p></div>',
      texte: 'Bonjour,\n\nUne fiche de fabrication attend votre validation (chantier ' + (brut.chantier || '—') + ', rédigée par ' + infos.auteur
        + '). Elle n’a pas encore de numéro de série.\n\nPour valider : ' + lien + '\n\nLoué App',
      fichier: pdf, nomPDF: nomFichier_('Fab A VALIDER ' + (brut.chantier || '') + '.pdf'), faireBlob: () => blob,
    });
    serNoter_(ref, { mails: SER_MAILS.partis });
  } catch (err) {
    serNoter_(ref, { mails: mailsPartis_() ? SER_MAILS.aVerifier : SER_MAILS.aEnvoyer });
    throw err;
  }
  try { serRegistreSynchroniser_(ref); } catch (err) { console.error('Registre des séries :', err.message); }
}
// Le dossier « _FICHES À VALIDER » (à la racine du Drive de l'appli ; son nom commence par « _ » : jamais pris pour un chantier)
function serDossier_(creer) {
  const racine = DriveApp.getFolderById(driveRootId_());
  if (creer) return trouverOuCreerSousDossier(racine, SER_DOSSIER);
  const it = racine.getFoldersByName(SER_DOSSIER);
  while (it.hasNext()) { const d = it.next(); if (!d.isTrashed()) return d; }
  return null;
}
function serFichier_(idDossier, nom) {
  const it = DriveApp.getFolderById(idDossier).getFilesByName(nom);
  while (it.hasNext()) { const f = it.next(); if (!f.isTrashed()) return f; }
  return null;
}

// ── VALIDER une fiche à valider (action « serieValider ») : le numéro tombe ici, sous verrou ──
function serValider_(compte, corps) {
  const refus = (code, message) => avecJeton_({ ok: false, code: code, message: message }, compte);
  if (!seriesAllume_()) return refus('INDISPONIBLE', 'Les séries d’atelier ne sont pas en service.');
  if (!serPeutValider_(compte)) return refus('INTERDIT', 'Seul un conducteur valide une fiche de fabrication.');
  const ref = String(corps.ref || '');
  if (!idValide_(ref) && !/^anc-[0-9a-f-]{36}$/.test(ref)) return refus('DONNEES_INVALIDES', 'Fiche inconnue');
  let s, numero = '';
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(15000)) return refus('SERVEUR_OCCUPE', 'Serveur occupé : réessayez dans un instant.');
  try {
    const sh = serJournal_();
    s = serTrouver_(sh, ref);
    if (!s) return refus('INTROUVABLE', 'Cette fiche n’est plus dans la liste : actualisez la page.');
    if (s.etat === SER_ETAT.annulee) return refus('DEJA_ANNULEE', 'Cette fiche a été annulée' + (s.motif ? ' (' + s.motif + ')' : '') + '.');
    if (s.etat === SER_ETAT.aValider) {
      // Les corrections du conducteur (niveau 1 : l'en-tête et une note). Une valeur illisible garde celle de la fiche.
      const chantier = String(corps.chantier || '').replace(/\s+/g, ' ').trim().slice(0, 120) || s.chantier;
      const type = serTypeConnu_(corps.type) || serTypeConnu_(s.type) || SER_TYPE_SECOURS;
      const semaine = serLundiDeCode_(corps.semaine) ? String(corps.semaine).trim() : s.semaine;
      const prefixe = serPrefixeDe_(type), rang = serProchainRang_(serLignes_(sh), prefixe);
      numero = serNumero_(prefixe, rang);
      serEcrire_(sh, s.ligne, { numero: numero, prefixe: prefixe, rang: rang, chantier: chantier, type: type, semaine: semaine, etat: SER_ETAT.validee,
        valideePar: compte.id, valideeLe: new Date(maintenant_()), note: String(corps.note || '').replace(/\r/g, '').trim().slice(0, 500),
        registre: SER_REG.aEcrire, mails: SER_MAILS.aEnvoyer });
      SpreadsheetApp.flush();
    } else numero = s.numero;   // déjà validée (par un autre conducteur, ou la réponse s'était perdue) : le même numéro
  } finally { verrou.releaseLock(); }
  // Le PDF définitif et les mails. S'ils échouent, le passage de 10 minutes les refait : le numéro, lui, est acquis.
  let fini = true;
  try { serFinir_(ref, compte.nom || ''); } catch (err) { fini = false; console.error('serFinir_ :', err.message); }
  return avecJeton_({ ok: true, code: 'OK', message: 'Série ' + numero + (fini ? ' : validée, la fiche est partie.' : ' : validée. Le PDF partira dans quelques minutes.'),
    data: { numero: numero, parti: fini } }, compte);
}
// Finir une fiche validée : relire ses données dans Drive, y porter le numéro et les corrections, envoyer, écrire le registre.
function serFinir_(ref, nomValideur) {
  const s = serTrouver_(serJournal_(), ref);
  if (!s || s.etat !== SER_ETAT.validee) return 'rien à faire';
  if (s.origine === SER_ORIGINE.demande && s.mails === SER_MAILS.aEnvoyer) {
    const fichier = s.dossier ? serFichier_(s.dossier, SER_FICHIER_DONNEES) : null;
    if (!fichier) throw new Error('les données de la fiche à valider sont introuvables dans Drive (série ' + s.numero + ')');
    const brut = JSON.parse(fichier.getBlob().getDataAsString());
    // Le délai imprimé suit la semaine si le conducteur l'a changée à la validation
    if (s.semaine && s.semaineFiche && s.semaine !== s.semaineFiche) brut.delai = 'Semaine S' + s.semaine.slice(6);
    brut.serie = s.numero; brut.chantier = s.chantier; brut.typeSerie = s.type; brut.noteConducteur = s.note;
    if (!nomValideur) { const u = utilisateurs_().parId[s.valideePar]; nomValideur = u ? u.nom : ''; }
    brut.validePar = nomValideur || s.valideePar;
    const propre = RAPPORT_ === null;
    if (propre) RAPPORT_ = {};
    try {
      if (serEnvoyer_(s, preparerDonnees_(brut), brut, nomValideur)) { try { DriveApp.getFolderById(s.dossier).setTrashed(true); } catch (e) {} }
    } finally { if (propre) RAPPORT_ = null; }
  }
  serRegistreSynchroniser_(ref);
  return 'fait';
}

// ── ANNULER une demande (action « serieAnnuler ») : un motif, écrit dans le registre ; le poseur est prévenu par Franck ──
function serAnnuler_(compte, corps) {
  const refus = (code, message) => avecJeton_({ ok: false, code: code, message: message }, compte);
  if (!seriesAllume_()) return refus('INDISPONIBLE', 'Les séries d’atelier ne sont pas en service.');
  if (!serPeutValider_(compte)) return refus('INTERDIT', 'Seul un conducteur annule une demande.');
  const ref = String(corps.ref || ''), motif = String(corps.motif || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (!motif) return refus('DONNEES_INVALIDES', 'Écrivez le motif de l’annulation (il est noté dans le registre).');
  let s;
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(15000)) return refus('SERVEUR_OCCUPE', 'Serveur occupé : réessayez dans un instant.');
  try {
    const sh = serJournal_();
    s = serTrouver_(sh, ref);
    if (!s) return refus('INTROUVABLE', 'Cette fiche n’est plus dans la liste : actualisez la page.');
    if (s.etat === SER_ETAT.validee) return refus('DEJA_VALIDEE', 'Cette fiche a déjà été validée (série ' + s.numero + '). Pour annuler une série validée : choisissez « annulée » dans le registre du planning.');
    if (s.etat === SER_ETAT.aValider) serEcrire_(sh, s.ligne, { etat: SER_ETAT.annulee, motif: motif, valideePar: compte.id, valideeLe: new Date(maintenant_()), registre: SER_REG.aEcrire });
  } finally { verrou.releaseLock(); }
  if (s.dossier) { try { DriveApp.getFolderById(s.dossier).setTrashed(true); } catch (e) {} }   // corbeille : récupérable 30 jours
  try { serRegistreSynchroniser_(ref); } catch (err) { console.error('Registre des séries :', err.message); }
  return avecJeton_({ ok: true, code: 'OK', message: 'Demande annulée. Pensez à prévenir la personne qui l’avait faite.', data: { ref: ref } }, compte);
}

// ── NOUVELLE SÉRIE depuis le bureau (action « serieNouvelle ») : chantier, type, semaine → le numéro, tout de suite ──
function serNouvelle_(compte, corps) {
  const refus = (code, message) => avecJeton_({ ok: false, code: code, message: message }, compte);
  if (!seriesAllume_()) return refus('INDISPONIBLE', 'Les séries d’atelier ne sont pas en service.');
  if (!serPeutValider_(compte)) return refus('INTERDIT', 'Seul un conducteur crée une série.');
  if (!idValide_(corps.id)) return refus('DONNEES_INVALIDES', 'Demande illisible : actualisez la page.');
  const chantier = String(corps.chantier || '').replace(/\s+/g, ' ').trim().slice(0, 120), type = serTypeConnu_(corps.type);
  if (!chantier) return refus('DONNEES_INVALIDES', 'Choisissez le chantier.');
  if (!type) return refus('DONNEES_INVALIDES', 'Choisissez le type de série dans la liste.');
  if (!serLundiDeCode_(corps.semaine)) return refus('DONNEES_INVALIDES', 'Choisissez la semaine souhaitée.');
  let r;
  try { r = serInscrire_(String(corps.id), { chantier: chantier, type: type, semaine: String(corps.semaine).trim(), demandeePar: compte.id, auteur: compte.nom || compte.id, resume: 'Série créée au bureau' }, 'bureau'); }
  catch (err) { if (err && err.occupe) return refus('SERVEUR_OCCUPE', 'Serveur occupé : réessayez dans un instant.'); throw err; }
  let registre = true;
  try { serRegistreSynchroniser_(String(corps.id)); } catch (err) { registre = false; console.error('Registre des séries :', err.message); }
  return avecJeton_({ ok: true, code: 'OK', message: 'Série ' + r.serie.numero, data: { numero: r.serie.numero, chantier: r.serie.chantier, type: r.serie.type, semaine: r.serie.semaine,
    registre: registre, deja: !r.nouveau } }, compte);
}

// ── LISTES pour l'appli (action « series ») ──
// Un valideur : les fiches à valider et les dernières séries ; tout compte : ses propres demandes (avec le motif d'une annulation).
function serLister_(compte) {
  if (!seriesAllume_()) return avecJeton_({ ok: true, code: 'OK', message: 'Séries', data: { allume: false } }, compte);
  const valideur = serPeutValider_(compte);
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SERIES_JOURNAL);
  const toutes = sh ? serLignes_(sh).map((r, i) => serObjet_(r, i + 2)) : [];
  const le = v => (serMs_(v) ? texteDate_(serMs_(v)) : '');
  const limite = maintenant_() - 60 * 86400000;
  const carte = s => ({ ref: s.ref, numero: s.numero, chantier: s.chantier, type: s.type, semaine: s.semaine, etat: s.etat, auteur: s.auteur, le: le(s.demandeeLe),
    resume: s.resume, motif: s.motif, pdf: s.etat === SER_ETAT.aValider ? !!s.dossier : !!s.pdf });
  const aujourdhui = serAujourdhui_(), types = serTypes_().types.map(t => t.type);
  return avecJeton_({ ok: true, code: 'OK', message: 'Séries', data: {
    allume: true, valideur: valideur,
    aValider: valideur ? toutes.filter(s => s.etat === SER_ETAT.aValider).map(carte) : [],
    recentes: valideur ? toutes.filter(s => s.etat === SER_ETAT.validee).slice(-12).reverse().map(carte) : [],
    miennes: toutes.filter(s => s.demandeePar === compte.id && s.origine === SER_ORIGINE.demande && serMs_(s.demandeeLe) >= limite).slice(-30).reverse().map(carte),
    types: types, semaines: serSemainesProposees_(aujourdhui), semaine: serCodeSemaine_(aujourdhui) } }, compte);
}
// Pour l'accueil (action « moi ») : { allume, valideur, aValider (nombre) } ; éteint ou illisible : { allume: false }
function serPourAccueil_(compte) {
  try {
    if (!seriesAllume_()) return { allume: false };
    const valideur = serPeutValider_(compte);
    let n = 0;
    if (valideur) {
      const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SERIES_JOURNAL);
      if (sh && sh.getLastRow() > 1) n = sh.getRange(2, COL_SJ.etat, sh.getLastRow() - 1, 1).getValues().filter(r => String(r[0]) === SER_ETAT.aValider).length;
    }
    return { allume: true, valideur: valideur, aValider: n };
  } catch (err) { console.error('serPourAccueil_ :', err.message); return { allume: false }; }
}

// ── LE PDF d'une série, servi au compte connecté (action « seriePdf ») : jamais par un lien Drive ──
// Fiche à valider : un valideur, ou la personne qui l'a faite. Série validée : un valideur, son auteur, un compte de l'atelier,
// ou toute personne qui peut ouvrir le chantier.
function serPdf_(compte, corps) {
  const refus = (code, message) => avecJeton_({ ok: false, code: code, message: message }, compte);
  if (!seriesAllume_()) return refus('INDISPONIBLE', 'Les séries d’atelier ne sont pas en service.');
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SERIES_JOURNAL);
  const numero = String(corps.numero || '').trim().toUpperCase(), ref = String(corps.ref || '');
  if (!/^[A-Z]{1,3}-\d{4,6}$/.test(numero) && !idValide_(ref) && !/^anc-[0-9a-f-]{36}$/.test(ref)) return refus('DONNEES_INVALIDES', 'Série inconnue');
  const s = sh ? (numero ? serTrouver_(sh, numero, true) : serTrouver_(sh, ref)) : null;
  if (!s || s.etat === SER_ETAT.annulee) return refus('INTROUVABLE', 'Cette série n’a pas (ou plus) de PDF.');
  const valideur = serPeutValider_(compte), auteur = s.demandeePar === compte.id;
  const attente = s.etat === SER_ETAT.aValider;
  if (!(valideur || auteur || (!attente && (compte.role === 'Atelier' || peutLireChantier_(compte, s.chantier))))) return refus('INTERDIT', 'Ce document ne fait pas partie de vos chantiers : voyez avec le bureau.');
  let fichier = null;
  try { fichier = attente ? (s.dossier ? serFichier_(s.dossier, SER_FICHIER_PDF) : null) : (s.pdf ? DriveApp.getFileById(s.pdf) : null); } catch (e) { fichier = null; }
  let jete = false;
  try { jete = !!fichier && fichier.isTrashed(); } catch (e) {}
  if (!fichier || jete) return refus('INTROUVABLE', attente ? 'Le PDF provisoire n’est pas encore prêt.' : 'Le PDF de cette série n’est pas (ou plus) dans Drive : il est dans le mail reçu à la validation.');
  const octets = fichier.getBlob().getBytes();
  if (octets.length > SER_PDF_MAX_OCTETS) return refus('TROP_GROS', 'PDF trop lourd pour être ouvert ici (plus de 10 Mo) : il est dans le mail reçu à la validation.');
  return avecJeton_({ ok: true, code: 'OK', message: 'PDF de la série', data: { nom: fichier.getName(), mime: 'application/pdf', b64: Utilities.base64Encode(octets),
    numero: s.numero, attente: attente } }, compte);
}

// ══════════════════════════════════════════════════════════
// LE REGISTRE (onglet SÉRIES du Sheet « Planning Loué »)
// ══════════════════════════════════════════════════════════
// LA SEULE FONCTION QUI OUVRE LE PLANNING POUR Y ÉCRIRE. Elle ne rend QUE les onglets SÉRIES et RÉGLAGES ATELIER (jamais une
// semaine), et refuse un planning qui n'est pas du même environnement que ce serveur (garde-fou TEST / PRODUCTION).
function serRegistreOuvrir_() {
  const id = String(propriete_(PLANIF_PROP_ID)).trim();
  if (!id) throw new Error('le planning n’est pas réglé (propriété ' + PLANIF_PROP_ID + ')');
  const ss = SpreadsheetApp.openById(id);
  const sh = ss.getSheetByName(SER_ONGLET_SERIES), regl = ss.getSheetByName(SER_ONGLET_REGLAGES);
  if (!sh || !regl) throw new Error('les séries ne sont pas installées dans le planning (onglets ' + SER_ONGLET_SERIES + ' et ' + SER_ONGLET_REGLAGES + ')');
  const env = String(regl.getRange(SER_R.ligEnv, SER_R.colValeur).getValue()).trim().toUpperCase(), ici = environnementReel_().env;
  if ((ici !== 'TEST' && ici !== 'PRODUCTION') || env !== ici) throw new Error('garde-fou : ce planning est marqué « ' + (env || 'rien') + ' » et ce serveur est « ' + ici + ' » : rien n’est écrit');
  return { sh: sh, regl: regl };
}
// Écrire (ou mettre à jour) la ligne d'une série dans le registre. La ligne est retrouvée par sa référence, puis relue.
// Jamais déplacée, jamais supprimée. L'appli n'écrit l'état que pour une ligne neuve, ou une ligne encore « à valider ».
function serRegistreEcrire_(s, o) {
  o = o || serRegistreOuvrir_();
  const sh = o.sh;
  const chercher = () => {
    const n = sh.getLastRow() - 1;
    if (n < 1) return 0;
    const refs = sh.getRange(2, SER_C.ref, n, 1).getValues();
    for (let i = 0; i < n; i++) if (String(refs[i][0]).trim() === s.ref) return i + 2;
    return 0;
  };
  const etat = s.etat === SER_ETAT.validee ? SER_ETAT_REGISTRE.aPlanifier : (s.etat === SER_ETAT.annulee ? SER_ETAT_REGISTRE.annulee : SER_ETAT_REGISTRE.aValider);
  const nomDe = id => { try { const u = utilisateurs_().parId[normaliserId_(id)]; return u && u.nom ? u.nom : String(id || ''); } catch (e) { return String(id || ''); } };
  // Le lien du PDF : une adresse de l'appli (le PDF est servi au compte connecté ; le Drive reste fermé)
  const pdf = s.etat === SER_ETAT.validee && s.pdf ? absAdresseAppli_() + 'series.html?pdf=' + encodeURIComponent(s.numero) : '';
  const remarque = s.etat === SER_ETAT.annulee ? 'Annulée : ' + s.motif : (s.note ? 'Note du conducteur : ' + s.note : '');
  const voulu = {};
  voulu[SER_C.numero] = s.numero; voulu[SER_C.chantier] = s.chantier; voulu[SER_C.type] = s.type; voulu[SER_C.semaine] = s.semaine;
  voulu[SER_C.pdf] = pdf; voulu[SER_C.demandee] = s.auteur || nomDe(s.demandeePar); voulu[SER_C.validee] = s.valideePar ? nomDe(s.valideePar) : '';
  let ligne = chercher();
  if (!ligne) {
    const l = new Array(SER_C.nb).fill('');
    Object.keys(voulu).forEach(c => { l[Number(c) - 1] = voulu[c]; });
    l[SER_C.etat - 1] = etat; l[SER_C.remarque - 1] = remarque; l[SER_C.ref - 1] = s.ref;
    sh.appendRow(l.map(cellule_));
    ligne = chercher();
    if (!ligne) throw new Error('la ligne de la série n’a pas pu être écrite dans le registre');
  } else {
    const r = sh.getRange(ligne, 1, 1, SER_C.nb).getValues()[0];
    const ecrire = (col, v) => { if (String(r[col - 1]) !== String(v)) sh.getRange(ligne, col).setValue(cellule_(v)); };
    Object.keys(voulu).forEach(c => ecrire(Number(c), voulu[c]));
    const etatLu = serNet_(r[SER_C.etat - 1]);
    if (!etatLu || etatLu === SER_ETAT_REGISTRE.aValider) ecrire(SER_C.etat, etat);
    if (remarque && !String(r[SER_C.remarque - 1]).trim()) ecrire(SER_C.remarque, remarque);
    // Relu : quelqu'un a pu trier le registre pendant l'écriture
    if (String(sh.getRange(ligne, SER_C.ref).getValue()).trim() !== s.ref) {
      alerte_('Le registre des séries (onglet ' + SER_ONGLET_SERIES + ' du planning) a bougé pendant que l’appli y écrivait la série ' + (s.numero || s.ref)
        + ' (un tri ?). Vérifiez les lignes ' + ligne + ' et voisines : le numéro, le chantier et le type doivent aller ensemble. Le journal de l’appli (onglet « '
        + SHEET_SERIES_JOURNAL + ' ») fait foi.', 'seriesregistre');
      throw new Error('le registre a bougé pendant l’écriture');
    }
  }
  // Le « dernier numéro donné » de RÉGLAGES ATELIER : un affichage (le journal fait foi)
  if (s.numero) try {
    const v = o.regl.getRange(SER_R.lig1, SER_R.colPrefixe, SER_R.max, SER_R.colDernier).getValues();
    for (let i = 0; i < v.length; i++) if (String(v[i][0]).trim().toUpperCase() === s.prefixe) {
      const actuel = String(v[i][SER_R.colDernier - 1]).trim();
      if (!actuel || actuel < s.numero || actuel.length < s.numero.length) o.regl.getRange(SER_R.lig1 + i, SER_R.colDernier).setValue(s.numero);
      break;
    }
  } catch (err) { console.error('dernier numéro :', err.message); }
}
// Mettre le registre à jour pour UNE série, d'après le journal ; la marque « écrit » n'est posée que si tout a réussi
function serRegistreSynchroniser_(ref, o) {
  const sh = serJournal_(), s = serTrouver_(sh, ref);
  if (!s) return false;
  serRegistreEcrire_(s, o);
  serEcrire_(sh, s.ligne, { registre: SER_REG.ecrit });
  return true;
}

// ══════════════════════════════════════════════════════════
// LE PASSAGE (appelé par traiterComptes toutes les 10 minutes, après qu'il a rendu son verrou). Ne lève jamais d'erreur.
// ══════════════════════════════════════════════════════════
function seriesPassage_() {
  try {
    SERIES_LU_ = null;
    const reglages = serReglages_();
    if (!reglages.lot.ligne) return 'pas installé';
    if (reglages.lot.valeur !== true) { serEtatReglage_(reglages, 'Éteint : les fiches de fabrication partent comme avant (numéro donné à la main)'); return 'éteint'; }
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SERIES_JOURNAL);
    const toutes = sh ? serLignes_(sh).map((r, i) => serObjet_(r, i + 2)) : [];
    const maintenant = maintenant_(), bilan = [];
    // 1. Un envoi coupé en route (Google a arrêté le traitement) : rien n'est refait, Franck vérifie
    toutes.filter(s => s.mails.indexOf(SER_MAILS.enCours) === 0 && maintenant - Number(s.mails.slice(SER_MAILS.enCours.length)) > SER_COUPE_MS).forEach(s => {
      serEcrire_(sh, s.ligne, { mails: SER_MAILS.aVerifier });
      alerte_('La fiche de fabrication ' + (s.numero ? 'de la série ' + s.numero : 'à valider') + ' (chantier « ' + s.chantier.slice(0, 80) + ' ») a été coupée pendant son envoi. '
        + 'Rien n’a été refait (pour ne rien doubler). À vérifier : le PDF est-il rangé dans Drive, le mail est-il parti ? Voir l’onglet « ' + SHEET_SERIES_JOURNAL + ' ».', 'series');
      bilan.push('coupé : ' + (s.numero || s.ref));
    });
    // 2. Une fiche validée dont le PDF n'est pas parti (panne à la validation) : deux au plus par passage
    toutes.filter(s => s.etat === SER_ETAT.validee && s.origine === SER_ORIGINE.demande && s.mails === SER_MAILS.aEnvoyer && maintenant - serMs_(s.valideeLe) > 2 * 60 * 1000)
      .slice(0, 2).forEach(s => { try { serFinir_(s.ref, ''); bilan.push('envoyé : ' + s.numero); } catch (err) { console.error('seriesPassage_, envoi :', err.message); bilan.push('envoi en échec : ' + s.numero); } });
    // 3. Le registre : les lignes pas encore écrites (planning en panne au moment de la fiche). Un seul accès au planning.
    const aEcrire = toutes.filter(s => s.registre !== SER_REG.ecrit && maintenant - Math.max(serMs_(s.demandeeLe), serMs_(s.valideeLe)) > 60 * 1000).slice(0, 15);
    const jour = serAujourdhui_(), quotidien = propriete_(SER_PROP_JOUR) !== jour;
    let etat = 'Allumé';
    if (aEcrire.length || quotidien) {
      try {
        const o = serRegistreOuvrir_();
        aEcrire.forEach(s => { serRegistreSynchroniser_(s.ref, o); bilan.push('registre : ' + (s.numero || s.ref)); });
        if (quotidien) bilan.push('types : ' + serRafraichirTypes_());
        etat = 'Allumé : le registre du planning est joignable (vu le ' + texteDate_(maintenant) + ')';
      } catch (err) {
        console.error('seriesPassage_, registre :', err.message);
        etat = 'Allumé, MAIS le registre n’est pas joignable (' + String(err.message).slice(0, 160) + ') : les numéros sont donnés quand même, les lignes seront écrites dès que possible';
        bilan.push('registre en échec');
      }
      serEtatReglage_(reglages, etat);
    }
    // 4. Une fois par jour : le rappel des fiches qui attendent (à Franck seul, un seul mail pour toutes)
    if (quotidien) {
      PropertiesService.getScriptProperties().setProperty(SER_PROP_JOUR, jour);
      const attente = toutes.filter(s => s.etat === SER_ETAT.aValider && serMs_(s.demandeeLe));
      const vieilles = attente.filter(s => serJoursOuvres_(serMs_(s.demandeeLe), maintenant) >= SER_RAPPEL_JOURS_OUVRES);
      const tresVieilles = attente.filter(s => maintenant - serMs_(s.demandeeLe) > SER_ALERTE_JOURS * 86400000);
      if (tresVieilles.length) alerte_(tresVieilles.length + ' fiche(s) de fabrication attendent une validation depuis plus de ' + SER_ALERTE_JOURS + ' jours. Rien n’est supprimé : '
        + 'validez-les ou annulez-les dans l’appli (« Séries d’atelier »).', 'series60');
      else if (vieilles.length) alerte_(vieilles.length + ' fiche(s) de fabrication attendent une validation depuis au moins ' + SER_RAPPEL_JOURS_OUVRES + ' jours ouvrés :\n'
        + vieilles.slice(0, 15).map(s => '• ' + s.chantier.slice(0, 60) + ' — ' + s.type + ' — ' + s.auteur + ' — reçue le ' + texteDate_(serMs_(s.demandeeLe))).join('\n')
        + '\n\nPour valider ou annuler : « Séries d’atelier » dans l’appli.', 'seriesrappel');
    }
    return bilan.length ? bilan.join(' ; ') : 'rien à faire';
  } catch (e) { console.error('seriesPassage_ :', e.message); return 'erreur : ' + e.message; }
}
// Ce que l'appli a compris, écrit en colonne C de la ligne du réglage (seulement quand le texte change, à la minute près)
function serEtatReglage_(reglages, texte) {
  try {
    const c = reglages.sh.getRange(reglages.lot.ligne, 3), actuel = String(c.getValue());
    const sansHeure = t => String(t).replace(/\(vu le [^)]*\)/, '');
    if (sansHeure(actuel) !== sansHeure(texte)) c.setValue(texte);
  } catch (e) { console.error('serEtatReglage_ :', e.message); }
}
// Nombre de jours ouvrés (lundi à vendredi) passés entre deux instants
function serJoursOuvres_(debutMs, finMs) {
  let n = 0;
  const jour = ms => Utilities.formatDate(new Date(ms), 'Europe/Paris', 'yyyy-MM-dd');
  for (let j = serDecaler_(jour(debutMs), 1), fin = jour(finMs), k = 0; j <= fin && k < 400; j = serDecaler_(j, 1), k++) if ((serDate_(j).getUTCDay() + 6) % 7 < 5) n++;
  return n;
}
// Commande à lancer dans l'éditeur : relire tout de suite les types et les préfixes de RÉGLAGES ATELIER (sinon : une fois par jour)
function mettreAJourTypesDeSeries() { const r = serRafraichirTypes_(); Logger.log(r); return r; }

// ══════════════════════════════════════════════════════════
// INSTALLATION (une fonction par environnement ; relançable sans danger). Tout est livré ÉTEINT.
// ══════════════════════════════════════════════════════════
function etapesLot16_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const ligneDe = nom => { SERIES_LU_ = null; const r = serReglages_(); return nom === SER_REGLAGE_LOT ? r.lot.ligne : nom === SER_REGLAGE_CHEF_RECOIT ? r.chefRecoit.ligne : r.chefValide.ligne; };
  const ajouter = (nom, caseACocher, etat) => () => {
    const sh = feuille_(SHEET_REGLAGES, REGLAGES_ENTETES);
    if (sh.getLastRow() >= 2 && sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().some(r => serNet_(r[0]) === serNet_(nom))) throw new Error('l’onglet « ' + SHEET_REGLAGES + ' » contient plusieurs lignes « ' + nom + ' » : n’en garder qu’une');
    const ligne = sh.getLastRow() + 1;
    sh.getRange(ligne, 1).setValue(nom);
    if (caseACocher) sh.getRange(ligne, 2).insertCheckboxes(); else sh.getRange(ligne, 2).setNumberFormat('@').setValue('');
    sh.getRange(ligne, 3).setValue(etat);
    return 'ligne ajoutée';
  };
  return [
    { nom: 'Onglet « ' + SHEET_REGLAGES + ' » : ligne « ' + SER_REGLAGE_LOT + ' » (case décochée)', fait: () => !!ligneDe(SER_REGLAGE_LOT), action: ajouter(SER_REGLAGE_LOT, true, 'Éteint') },
    { nom: 'Onglet « ' + SHEET_REGLAGES + ' » : ligne « ' + SER_REGLAGE_CHEF_RECOIT + ' » (case décochée)', fait: () => !!ligneDe(SER_REGLAGE_CHEF_RECOIT),
      action: ajouter(SER_REGLAGE_CHEF_RECOIT, true, 'Décochée : la fiche validée part au conducteur du chantier et à la personne qui valide') },
    { nom: 'Onglet « ' + SHEET_REGLAGES + ' » : ligne « ' + SER_REGLAGE_CHEF_VALIDE + ' » (vide)', fait: () => !!ligneDe(SER_REGLAGE_CHEF_VALIDE),
      action: ajouter(SER_REGLAGE_CHEF_VALIDE, false, 'Vide : seuls les conducteurs et les admins valident. Écrire ici l’identifiant du compte du chef d’atelier pour qu’il valide lui-même.') },
    { nom: 'Onglet « ' + SHEET_SERIES_JOURNAL + ' » (le journal des numéros)', fait: () => !!ss.getSheetByName(SHEET_SERIES_JOURNAL), action: () => { serJournal_(); return 'onglet créé'; } },
    { nom: 'Dossier « ' + SER_DOSSIER + ' » dans le Drive de l’appli', fait: () => !!serDossier_(false), action: () => { serDossier_(true); return 'dossier créé'; } },
  ];
}
function installerLot16_(attendu) { return installer_('Lot 16', attendu, etapesLot16_()).texte; }
function installerLot16Test() { return installerLot16_('TEST'); }
function installerLot16Production() { return installerLot16_('PRODUCTION'); }

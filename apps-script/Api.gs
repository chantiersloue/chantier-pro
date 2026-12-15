// ═══════════════════════════════════════════════════════════════
// Loué App — Api.gs : points d'entrée (doGet, doPost), contacts, dossiers Drive
// Les fichiers .gs du projet partagent les mêmes constantes et fonctions.
// ═══════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
// GET — contacts, chantiers, planning, listes
// ═══════════════════════════════════════════════════════════════
function doGet(e) {
  const action = e.parameter.action || '';

  // Le nom de la fonction de rappel JSONP est contrôlé : lettres, chiffres, _ et $ seulement
  const cb = /^[A-Za-z_$][A-Za-z0-9_$]{0,60}$/.test(e.parameter.callback || '') ? e.parameter.callback : '';

  // Lot 2 : ces lectures sans compte ne marchent que pendant la période de transition (puis POST avec un jeton)
  if (action === 'getContacts' || action === 'getDossiers') {
    let ouverte = true;
    try { ouverte = transitionOuverte_(); } catch (err) {}
    if (!ouverte) return sortieJson_({ erreur: 'CONNEXION_REQUISE', message: MSG_CONNEXION }, cb);
    if (action === 'getContacts') { noterSansCompte_('listes'); return getContacts(cb); }
    // Lot 5c : le planning n'est plus servi sans compte (seuls les comptes de l'appli le lisent), même pendant la transition
    if (e.parameter.chantier === '__PLANNING__') return sortieJson_({ erreur: 'CONNEXION_REQUISE', message: 'Connectez-vous pour voir le planning' }, cb);
    noterSansCompte_('dossiers');
    return getDossiers(e.parameter.chantier, cb);
  }

  // Ouvrir l'URL dans un navigateur affiche ce texte : sert à vérifier la version déployée
  return ContentService.createTextOutput('Loué App API ' + VERSION_API + ' OK').setMimeType(ContentService.MimeType.TEXT);
}

function sortieJson_(objet, callback) {
  const json = JSON.stringify(objet);
  return callback
    ? ContentService.createTextOutput(callback+'('+json+')').setMimeType(ContentService.MimeType.JAVASCRIPT)
    : ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

// ── Contacts + chantiers + listes ──
function getContacts(callback) { return sortieJson_(donneesListes_(), callback); }
function donneesListes_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const sc = ss.getSheetByName(SHEET_CONTACTS);
  const contacts = sc ? sc.getDataRange().getValues().slice(1).filter(r=>r[0]).map(r=>({
    nom:String(r[0]||''), role:String(r[1]||''), email:String(r[2]||''),
    chefEquipe:String(r[3]||''), destinataire:String(r[4]||''),
    conducteurDefaut:String(r[5]||''), chefAtelier:String(r[6]||''),
    absenceNotif:String(r[7]||''),
  })) : [];

  const sh = ss.getSheetByName(SHEET_CHANTIERS);
  const chantiers = sh ? sh.getDataRange().getValues().slice(1).filter(r=>r[0]).map(r=>({
    nom        : String(r[0]||''),
    reference  : String(r[1]||''),
    statut     : String(r[2]||''),
    conducteur : String(r[3]||''),  // colonne D = conducteur attribué
  })) : [];

  // Contact notes (destinataires note de réunion) — colonnes A=Nom, B=Email
  const sn = ss.getSheetByName(SHEET_CONTACT_NOTES);
  const contactNotes = sn ? sn.getDataRange().getValues().slice(1).filter(r=>r[0]&&r[1]).map(r=>({
    nom:String(r[0]||''), email:String(r[1]||''),
  })) : [];

  function getList(n){ const s=ss.getSheetByName(n); return s?s.getDataRange().getValues().slice(1).map(r=>String(r[0]||'')).filter(v=>v):[]; }
  // Bordereau matériaux (lot 1 R2) : types et matériaux proposés par défaut — une ligne par matériau, le type répété
  const smb = ss.getSheetByName(SHEET_MAT_BORDEREAU);
  // Texte affiché par Sheets (getDisplayValues) : une quantité 2,5 reste « 2,5 » (et pas « 2.5 » ou une date)
  const materiauxBordereau = smb && smb.getLastRow() > 1 ? smb.getRange(2, 1, smb.getLastRow() - 1, 3).getDisplayValues()
    .map(r => ({ type: String(r[0]||'').trim(), materiau: String(r[1]||'').trim(), quantite: String(r[2]||'').trim() }))
    .filter(x => x.type) : [];

  return {
    contacts, chantiers, contactNotes,
    materiaux  : getList(SHEET_MATERIAUX),
    finitions  : getList(SHEET_FINITIONS),
    quincaille : getList(SHEET_QUINCAILLE),
    fonctions  : getList(SHEET_FONCTIONS),
    types      : getList(SHEET_TYPES),
    materiauxBordereau,
  };
}

// ── Planning de l'équipe (et, pour les anciennes pages, la liste vide des plans d'un chantier) ──
function getDossiers(chantierNom, callback) {
  return sortieJson_({ dossiers: lireDossiers_(chantierNom) }, callback);
}
// Le planning (__PLANNING__) : { planning: [...] } ; pour un chantier : { plans: [] }
function lireDossiers_(chantierNom) {
  // Un chantier : plus rien à lire. La tuile « Plans » est retirée (lot 4b) : les plans se lisent dans le carnet.
  // Le Drive n'est pas ouvert, et plus aucun fichier du dossier Plans n'est mis en partage par lien.
  // La liste vide (sans erreur) est pour les anciennes pages encore gardées dans les téléphones.
  if (chantierNom !== '__PLANNING__') return { plans: [] };

  // Planning de l'équipe (lot 5c) : AUCUN lien de partage. Les fichiers sont lus par le serveur et envoyés au seul
  // compte connecté (action planningFichier). Un fichier trouvé partagé (par lien, ou public) est remis en privé.
  const result = {};
  try {
    const planningFolder = DriveApp.getFolderById(drivePlanningId_());
    const restes = [];
    // Le dossier lui-même partagé par lien ouvrirait tous ses fichiers : il est remis en privé aussi
    if (!planningPrive_(planningFolder)) restes.push('le dossier « ' + planningFolder.getName() + ' »');
    const files = planningFolder.getFiles();
    const docs = [];
    while(files.hasNext()) {
      const f = files.next();
      try { if (f.isTrashed()) continue; } catch(e){}
      const mime = f.getMimeType();
      if (mime === PLANNING_RACCOURCI) continue;   // un raccourci Drive n'a pas de contenu à envoyer : pas listé
      if (!planningPrive_(f)) restes.push('« ' + f.getName() + ' »');
      let type = 'link';
      if(mime.includes('pdf'))   type='pdf';
      else if(mime.includes('image')) type='image';
      else if(mime.includes('spreadsheet')||mime.includes('excel')) type='xls';
      else if(mime.includes('presentation')) type='ppt';
      else if(mime.includes('document'))     type='doc';
      let taille = 0;
      try { taille = f.getSize(); } catch(e){}
      docs.push({ id:f.getId(), nom:f.getName(), type, taille, date:Utilities.formatDate(f.getLastUpdated(),'Europe/Paris','dd/MM/yyyy') });
    }
    docs.sort(parDateDecroissante_);
    result.planning = docs;
    // Partage impossible à retirer (fichier d'un autre propriétaire, partage hérité d'un dossier au-dessus) : Franck est prévenu
    if (restes.length) alerte_('Le planning est encore lisible par lien : ' + restes.join(', ') + '. Le serveur n’a pas pu retirer ce partage. '
      + 'Dans Drive : clic droit → Partager → « Accès limité », sur ces éléments ET sur les dossiers au-dessus du dossier Planning.', 'planning');
  } catch(err){ console.error('Planning:', err.message); result.planning=[]; }
  return result;
}
// Remet en privé un fichier ou un dossier partagé par lien (ou public). Rend true s'il est privé ensuite.
function planningPrive_(el) {
  const ouvert = () => { const a = el.getSharingAccess(); return a === DriveApp.Access.ANYONE_WITH_LINK || a === DriveApp.Access.ANYONE; };
  try {
    if (!ouvert()) return true;
    el.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
    return !ouvert();   // relu : un partage hérité d'un dossier au-dessus ne se retire pas ici
  } catch (e) { console.error('Planning, partage :', e.message); return false; }
}
// À lancer une fois dans l'éditeur, juste après la mise en production : retire tout de suite les partages du planning
// (sans attendre qu'un poseur ouvre le planning) et dit ce qui reste ouvert.
function fermerPartagesPlanning() {
  const n = (lireDossiers_('__PLANNING__').planning || []).length;
  const dossier = DriveApp.getFolderById(drivePlanningId_());
  const encore = [];
  if (!planningPrive_(dossier)) encore.push('le dossier');
  const it = dossier.getFiles();
  while (it.hasNext()) { const f = it.next(); if (!f.isTrashed() && f.getMimeType() !== PLANNING_RACCOURCI && !planningPrive_(f)) encore.push('« ' + f.getName() + ' »'); }
  let parent = '';
  try { const p = dossier.getParents(); if (p.hasNext()) { const d = p.next(); if (d.getSharingAccess() !== DriveApp.Access.PRIVATE) parent = d.getName(); } } catch (e) {}
  const m = (encore.length ? '❌ Encore partagé par lien : ' + encore.join(', ') + '. Retire le partage à la main dans Drive.'
    : '✅ Planning : ' + n + ' document(s), aucun partagé par lien.')
    + (parent ? ' ⚠ Le dossier au-dessus (« ' + parent + ' ») est partagé : vérifie qu’il ne donne pas accès au planning.' : '');
  Logger.log(m);
  return m;
}

// ── Lot 5c : un fichier du planning, envoyé au compte connecté (jamais par un lien) ──
const PLANNING_RACCOURCI = 'application/vnd.google-apps.shortcut';
const MAX_PLANNING_OCTETS = 5 * 1024 * 1024;   // 5 Mo au plus par fichier (une barre de réseau)
function planningFichier_(compte, corps) {
  const id = String(corps.id || '');
  const refus = (code, message) => avecJeton_({ ok: false, code: code, message: message }, compte);
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) return refus('DONNEES_INVALIDES', 'Document du planning inconnu');
  let dossier;
  try { dossier = DriveApp.getFolderById(drivePlanningId_()); }
  catch (e) { console.error('Planning:', e.message); return refus('INDISPONIBLE', 'Planning indisponible : voyez avec le bureau.'); }
  // Le fichier doit être DIRECTEMENT dans le dossier Planning (rien d'autre du Drive ne sort par ici) et pas à la corbeille
  let fichier = null;
  const it = dossier.getFiles();
  while (it.hasNext()) { const f = it.next(); if (f.getId() === id) { fichier = f; break; } }
  let jete = false;
  try { jete = !!fichier && fichier.isTrashed(); } catch (e) {}
  if (!fichier || jete || fichier.getMimeType() === PLANNING_RACCOURCI) return refus('INTROUVABLE', 'Ce document n’est plus dans le planning : rouvrez le planning.');
  const tropGros = refus.bind(null, 'TROP_GROS', 'Document trop lourd pour le téléphone (plus de 5 Mo) : voyez avec le bureau.');
  let taille = 0;
  try { taille = fichier.getSize(); } catch (e) {}
  if (taille > MAX_PLANNING_OCTETS) return tropGros();
  // Un fichier Google (Sheets, Docs, Slides) est converti en PDF par getBlob : le type et le nom suivent le contenu réel
  const blob = fichier.getBlob();
  const octets = blob.getBytes();
  if (octets.length > MAX_PLANNING_OCTETS) return tropGros();
  const mime = String(blob.getContentType() || fichier.getMimeType() || 'application/octet-stream');
  let nom = fichier.getName();
  if (mime === 'application/pdf' && !/\.pdf$/i.test(nom)) nom += '.pdf';
  return avecJeton_({ ok: true, code: 'OK', message: 'Document du planning',
    data: { id: id, nom: nom, mime: mime, b64: Utilities.base64Encode(octets) } }, compte);
}

// Tri des documents par date « jj/mm/aaaa », la plus récente en premier
function parDateDecroissante_(a, b) {
  const cle = d => String(d.date || '').split('/').reverse().join('');
  return cle(b).localeCompare(cle(a));
}


// ═══════════════════════════════════════════════════════════════
// POST — routage
// ═══════════════════════════════════════════════════════════════
// Deux formats acceptés :
//  - API v5 (pages refondues, lot 1) : { action: 'fiche' | 'photo' | 'ping', … } → réponse lisible
//    { ok, code, message, data } que la page affiche (« Envoyée ✓ », « en attente », erreur claire) ;
//  - ancien format (pages pas encore refondues) : { type: 'quitus', … } → { status: 'ok' }.
// brut : données telles que reçues (pour le Sheet, les recherches de noms, les sujets de mail)
// data : mêmes données, textes échappés (pour le HTML des PDF et des mails)
const SHEET_ENVOIS = 'Envois';
// Nom de la fonction qui traite chaque type de fiche (résolu au moment de l'appel :
// les fichiers .gs se chargent l'un après l'autre)
const TRAITEMENTS = {
  'fabrication'        : 'traiterFicheFabrication',
  'note'               : 'traiterNoteReunion',
  'bordereau-orga'     : 'traiterBordereau',
  'bordereau-materiaux': 'traiterBordereau',
  'quitus'             : 'traiterQuitus',
  'absence'            : 'traiterAbsence',
  'reception-support'  : 'traiterReceptionSupport',
  'attestation'        : 'traiterAttestation',
  'cotes'              : 'traiterFicheCotes',
  'signalement'        : 'traiterSignalement',   // lot 7 (Signalements.gs)
  'note-chantier'      : 'traiterNoteChantier',  // lot 3 (Notes.gs) : un nouvel élément de la liste du chantier
  'note-action'        : 'traiterNoteAction',    // lot 3 : un geste sur un élément (modifier, cocher, décocher)
  'demande'            : 'traiterDemande',       // lot 10 (Demandes.gs) : « À commander » ou « Outil en panne », sans chantier
};
// Fiches qui suivent le chemin des notes de chantier : compte obligatoire (elles attendent dans le téléphone sinon), ni PDF,
// ni mail à l'envoi, ni photo. Lot 3 : « note-chantier », « note-action » ; lot 10 : « demande ».
function ficheSansMail_(type) { return /^note-/.test(String(type || '')) || type === 'demande'; }

function doPost(e) {
  let corps;
  try {
    corps = JSON.parse(e.postData.contents);
  } catch (err) {
    return repondre_({ ok: false, code: 'DONNEES_INVALIDES', message: 'Données illisibles' });
  }
  if (corps && corps.action) return repondre_(routerV5_(corps));
  // Ancien format (pages d'avant le lot 1) : accepté seulement pendant la transition du lot 2
  try {
    if (!transitionOuverte_()) return repondre_({ status: 'error', message: MSG_CONNEXION });
    noterSansCompte_('fiche', corps);
    traiterFiche_(corps);
    return repondre_({ status: 'ok' });
  } catch (err) {
    console.error('doPost:', err.message);
    return repondre_({ status: 'error', message: err.message });
  }
}

function repondre_(objet) {
  return ContentService.createTextOutput(JSON.stringify(objet)).setMimeType(ContentService.MimeType.JSON);
}

// Fabrique le PDF, classe et envoie une fiche (ancien et nouveau format)
// contexte (lot 7, facultatif) : { id, auteurId, auteurNom } — ce que le SERVEUR sait de la fiche (numéro, compte vérifié
// par le jeton). Jamais lu dans les données du téléphone. Absent pour l'ancien format (pages d'avant le lot 1).
function traiterFiche_(brut, contexte) {
  const nom = brut && Object.prototype.hasOwnProperty.call(TRAITEMENTS, brut.type) ? TRAITEMENTS[brut.type] : '';
  if (!nom) throw new Error('Type de fiche inconnu');
  // Lot 10 : ce que rend le traitement (pour une demande : le récapitulatif où elle part) repart dans la réponse
  return globalThis[nom](preparerDonnees_(brut), brut, contexte);
}

// Lot 2 : chaque action (sauf ping, connexion, motDePasse) passe par identifier_ : jeton valable, ou transition ouverte
function routerV5_(corps) {
  try {
    UTILISATEURS_ = null;   // l'onglet Utilisateurs est relu à chaque requête (un changement agit tout de suite)
    REGLAGE_TOUS_LU_ = null; PLANIFIES_LUS_ = null;   // lot 12 : le réglage « tous les chantiers » et l'onglet Planifiés aussi
    SERIES_LU_ = null;                                // lot 16 : les réglages des séries d'atelier aussi
    DEM_ALLUME_LU_ = null;                            // v11.11 : l'interrupteur « À commander » aussi
    if (corps.action === 'ping') {
      let fin = null;
      try { fin = finTransition_(); } catch (e) {}
      return { ok: true, code: 'OK', message: 'Loué App API ' + VERSION_API, data: { version: VERSION_API, comptes: true,
        transitionJusquau: fin, transitionOuverte: !fin || maintenant_() < fin,
        // Empreinte du code réellement déployé (écrite par outils/construire.js) : sert à vérifier un envoi
        empreinte: typeof EMPREINTE_SERVEUR === 'string' ? EMPREINTE_SERVEUR : '' } };
    }
    // Outils d'essai de la copie TEST : la fonction n'existe QUE dans le serveur envoyé sur TEST
    // (apps-script-test/OutilsTest.gs). En production, cette action est donc une action inconnue comme une autre.
    if (corps.action === 'outilTest' && typeof outilTest_ === 'function') return outilTest_(corps);
    if (corps.action === 'connexion')  return connexion_(corps);
    if (corps.action === 'motDePasse') return motDePasse_(corps);
    // Lot 14 : la réponse de la direction à une demande d'absence. Sans compte : c'est le lien signé du mail qui fait foi.
    if (corps.action === 'absenceVoir')    return absVoir_(corps);
    if (corps.action === 'absenceDecider') return absDecider_(corps);
    // Un numéro de série demandé par un skill du PC (SeriesSkill.gs). Sans compte : c'est une clé qui fait foi. ÉTEINT tant que
    // la propriété SERIES_CLE_SKILL n'existe pas (la réponse est alors la même quoi qu'on envoie).
    if (corps.action === 'serieSkill') return serSkill_(corps);
    if (['photo', 'fiche', 'moi', 'listes', 'dossiers', 'signalements', 'signalementStatut',
      'notes', 'notesNouvelles', 'notesVues', 'carnet', 'carnetTuiles', 'planningFichier', 'demandes', 'demandeCommande', 'recapNotes', 'absencesMiennes',
      'series', 'serieNouvelle', 'serieAnnuler', 'seriesNumeroter', 'seriePdf', 'atelier'].indexOf(corps.action) < 0) return { ok: false, code: 'ACTION_INCONNUE', message: 'Action inconnue' };
    let qui = identifier_(corps);
    const envoi = corps.action === 'photo' || corps.action === 'fiche';
    // Lot 3 : une note de chantier (ou un geste sur une note) demande TOUJOURS un compte en règle : ni « compte désactivé »,
    // ni « sans compte ». Elle attend dans le téléphone (jamais de note sans auteur, rien dans l'onglet « Sans compte »).
    // Lot 10 : une demande « À commander » aussi (le nom du poseur vient du compte, jamais d'une saisie).
    const estNote = corps.action === 'fiche' && ficheSansMail_((corps.donnees || {}).type);
    // Fiche ou photo d'un compte désactivé : acceptée, notée « (compte désactivé) »
    if (qui.refus && qui.desactive && envoi && !estNote) qui = { compte: { id: qui.desactive, etiquette: qui.desactive + ' (compte désactivé)' } };
    // Comptes illisibles (panne) pendant la transition : la fiche passe « sans compte »
    if (qui.refus && qui.sansPossible && envoi && !estNote) qui = { sans: true };
    if (estNote && qui.sans) {
      const rep = { ok: false, code: 'CONNEXION_REQUISE', message: 'Connectez-vous depuis l’accueil : c’est gardé dans le téléphone et partira ensuite.' };
      if (qui.jetonInvalide) rep.jetonInvalide = true;
      return rep;
    }
    if (qui.refus) return qui.refus;
    const marquer = rep => { if (qui.jetonInvalide) rep.jetonInvalide = true; return rep; };   // la page efface son jeton
    if (corps.action === 'photo') { if (qui.sans) noterSansCompte_('photo'); return marquer(avecJeton_(recevoirPhoto_(corps), qui.compte)); }
    if (corps.action === 'fiche') {
      if (qui.sans) noterSansCompte_('fiche', corps.donnees);
      return marquer(avecJeton_(recevoirFiche_(corps, qui.compte), qui.compte));
    }
    // Lectures : réservées aux comptes (sans compte, les anciennes lectures GET servent pendant la transition)
    if (qui.sans) return marquer({ ok: false, code: 'CONNEXION_REQUISE', message: 'Connectez-vous pour voir vos chantiers.' });
    if (corps.action === 'moi')      return moi_(qui.compte);
    if (corps.action === 'listes')   return listes_(qui.compte);
    if (corps.action === 'dossiers') return dossiersCompte_(qui.compte, String(corps.chantier || ''));
    if (corps.action === 'planningFichier') return planningFichier_(qui.compte, corps);   // lot 5c : tout compte actif
    // Lot 7 : suivi des signalements (réservé aux comptes ; droits vérifiés dans Signalements.gs)
    if (corps.action === 'signalements')      return listerSignalements_(qui.compte, corps);
    if (corps.action === 'signalementStatut') return changerStatutSignalement_(qui.compte, corps);
    // Lot 3 : notes de chantier (droits vérifiés dans Notes.gs)
    if (corps.action === 'notes')          return listerNotes_(qui.compte, corps);
    if (corps.action === 'notesNouvelles') return notesNouvelles_(qui.compte);
    if (corps.action === 'notesVues')      return marquerNotesVues_(qui.compte, corps);
    // Lot 4 : carnet de chantier (droits vérifiés dans Carnet.gs)
    if (corps.action === 'carnet')       return carnetLister_(qui.compte, corps);
    // Lot 8d : le récapitulatif des notes de réunion d'un chantier (droits vérifiés dans Recapitulatif.gs)
    if (corps.action === 'recapNotes')   return recapLire_(qui.compte, corps);
    // Lot 14 : l'état des demandes d'absence du compte (aucun motif)
    if (corps.action === 'absencesMiennes') return absMiennes_(qui.compte);
    if (corps.action === 'carnetTuiles') return carnetTuiles_(qui.compte, corps);
    // Lot 10 : « Mes demandes » (seulement celles du compte ; Demandes.gs) ; lot 10a-2 : avec la liste « Articles »
    if (corps.action === 'demandes')     return listerDemandes_(qui.compte, corps);
    if (corps.action === 'demandeCommande') return cocherDemande_(qui.compte, corps);   // v11.13 : la case « Commandé » (conducteur)
    // Lot 16 : les séries d'atelier (droits vérifiés dans Series.gs)
    if (corps.action === 'series')        return serLister_(qui.compte);
    if (corps.action === 'serieNouvelle') return serNouvelle_(qui.compte, corps);
    if (corps.action === 'serieAnnuler')  return serAnnuler_(qui.compte, corps);
    if (corps.action === 'seriesNumeroter') return serNumeroter_(qui.compte);      // v11.12 : les séries tapées dans le planning
    if (corps.action === 'seriePdf')      return serPdf_(qui.compte, corps);
    // Lot 17 : la vue « Atelier » d'un chantier, en lecture seule (droits vérifiés dans Series.gs, comme le carnet)
    if (corps.action === 'atelier')       return serAtelier_(qui.compte, corps);
  } catch (err) {
    console.error('routerV5_:', err.message);
    return { ok: false, code: 'ERREUR', message: 'Erreur du serveur : ' + err.message };
  }
}

// Identifiant fourni par le téléphone (unique par fiche ou par photo) : lettres, chiffres et tirets
function idValide_(id) {
  return /^[A-Za-z0-9-]{8,64}$/.test(String(id || ''));
}

// ── Photos : une par requête, gardées dans « _PHOTOS EN COURS/<id de la fiche> » jusqu'à l'envoi de la fiche ──
const MAX_PHOTO_OCTETS = 1.5 * 1024 * 1024; // 1,5 Mo par photo (une photo compressée fait 200 à 400 Ko)
const MAX_PHOTOS_PAR_FICHE = 15;
const MAX_PHOTOS_PAR_JOUR = 400;            // 600 Mo par jour au pire (temporaires, à la corbeille après usage) : protège les 15 Go
// Lot 15 (relevé des huisseries : jusqu'à 80 petites photos) : au-delà de 15 photos, une fiche n'en reçoit d'autres
// que si elle reste LÉGÈRE (8 Mo en tout). Jusqu'à 15 photos, rien ne change.
const MAX_PHOTOS_FICHE_LEGERE = 80;
const MAX_OCTETS_FICHE_LEGERE = 8 * 1024 * 1024;
const PHOTO_PETITE_OCTETS = 300 * 1024;     // une photo de 300 Ko au plus compte pour un quart dans le plafond du jour
// Nombre et poids des photos déjà reçues pour une fiche. Gardés 6 h en mémoire (cache) : le dossier n'est pas relu à
// chaque photo ; sans mémoire (ou avant un refus : exact = true), il est recompté.
function comptePhotos_(dossier, idFiche, exact) {
  const cache = CacheService.getScriptCache();
  const m = exact ? null : /^(\d+)\|(\d+)$/.exec(String(cache.get('PHF_' + idFiche) || ''));
  if (m) return { n: Number(m[1]), octets: Number(m[2]) };
  let n = 0, octets = 0;
  const it = dossier.getFiles();
  while (it.hasNext()) { const f = it.next(); n++; try { octets += Number(f.getSize()) || 0; } catch (e) {} }
  return { n: n, octets: octets };
}
function noterComptePhotos_(idFiche, n, octets) {
  try { CacheService.getScriptCache().put('PHF_' + idFiche, n + '|' + Math.round(octets), 21600); } catch (e) {}
}
// Dossier « _PHOTOS EN COURS » : créé une seule fois (sous verrou), son identifiant est gardé
function dossierPhotosEnCours_(creer) {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('DOSSIER_PHOTOS_EN_COURS');
  if (id) { try { const d = DriveApp.getFolderById(id); if (!d.isTrashed()) return d; } catch (e) {} }
  if (!creer) return null;
  const d = trouverOuCreerSousDossier(DriveApp.getFolderById(driveRootId_()), '_PHOTOS EN COURS');
  props.setProperty('DOSSIER_PHOTOS_EN_COURS', d.getId());
  return d;
}
function dossierPhotosFiche_(idFiche) {
  return trouverOuCreerSousDossier(dossierPhotosEnCours_(true), idFiche);
}

// Les premiers octets disent la vraie nature du fichier (JPEG FF D8 FF, PNG 89 50 4E 47, WEBP « RIFF….WEBP »)
function signatureImage_(octets, mime) {
  const o = Array.prototype.map.call(octets || [], x => x & 0xFF);
  if (mime === 'image/jpeg') return o[0] === 0xFF && o[1] === 0xD8 && o[2] === 0xFF;
  if (mime === 'image/png')  return o[0] === 0x89 && o[1] === 0x50 && o[2] === 0x4E && o[3] === 0x47;
  if (mime === 'image/webp') return String.fromCharCode.apply(null, o.slice(0, 4)) === 'RIFF' && String.fromCharCode.apply(null, o.slice(8, 12)) === 'WEBP';
  return false;
}

function recevoirPhoto_(corps) {
  if (!idValide_(corps.id) || !idValide_(corps.fiche)) return { ok: false, code: 'DONNEES_INVALIDES', message: 'Identifiant de photo invalide' };
  const mime = /^image\/(jpeg|png|webp)$/.test(corps.mime || '') ? corps.mime : '';
  const b64 = String(corps.data || '');
  if (!mime || !/^[A-Za-z0-9+\/=]+$/.test(b64)) return { ok: false, code: 'DONNEES_INVALIDES', message: 'Photo illisible' };
  if (b64.length * 0.75 > MAX_PHOTO_OCTETS) return { ok: false, code: 'TROP_GROS', message: 'Photo trop lourde (1,5 Mo maximum)' };
  // Sous verrou (court) : création du dossier de la fiche et compteurs ; l'écriture de la photo se fait ensuite
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(15000)) return { ok: false, code: 'SERVEUR_OCCUPE', message: 'Serveur occupé, nouvel essai automatique' };
  if (!signatureImage_(Utilities.base64Decode(b64.slice(0, 24)), mime)) return { ok: false, code: 'DONNEES_INVALIDES', message: 'Le fichier n’est pas une photo' };
  const nom = corps.id + '.' + mime.split('/')[1];
  let dossier;
  try {
    dossier = dossierPhotosFiche_(corps.fiche);
    if (dossier.getFilesByName(nom).hasNext()) return { ok: true, code: 'PHOTO_RECUE', message: 'Photo reçue', data: { id: corps.id } };
    const poids = Math.round(b64.length * 0.75);
    const trop = c => c.n >= MAX_PHOTOS_PAR_FICHE && (c.n >= MAX_PHOTOS_FICHE_LEGERE || c.octets + poids > MAX_OCTETS_FICHE_LEGERE);
    let compte = comptePhotos_(dossier, corps.fiche, false);
    if (trop(compte)) compte = comptePhotos_(dossier, corps.fiche, true);   // avant de refuser : le vrai compte, relu dans le dossier
    if (trop(compte)) {
      noterComptePhotos_(corps.fiche, compte.n, compte.octets);
      return { ok: false, code: 'LIMITE', message: (compte.n >= MAX_PHOTOS_FICHE_LEGERE ? MAX_PHOTOS_FICHE_LEGERE : MAX_PHOTOS_PAR_FICHE) + ' photos au maximum par fiche' };
    }
    const props = PropertiesService.getScriptProperties();
    const cle = 'PHOTOS_' + jour_();
    const jour = Number(props.getProperty(cle) || 0);
    if (jour >= MAX_PHOTOS_PAR_JOUR) {
      alerte_('Plafond de ' + MAX_PHOTOS_PAR_JOUR + " photos par jour atteint : photos refusées jusqu'à demain.", 'photos');
      return { ok: false, code: 'SERVEUR_OCCUPE', message: "Trop de photos aujourd'hui, nouvel essai plus tard" };
    }
    props.setProperty(cle, String(jour + (poids <= PHOTO_PETITE_OCTETS ? 0.25 : 1)));
    noterComptePhotos_(corps.fiche, compte.n + 1, compte.octets + poids);
  } finally {
    verrou.releaseLock();
  }
  dossier.createFile(Utilities.newBlob(Utilities.base64Decode(b64), mime, nom));
  return { ok: true, code: 'PHOTO_RECUE', message: 'Photo reçue', data: { id: corps.id } };
}

// Remplace chaque { photoRef: 'id', … } des données par la photo elle-même (base64), lue dans Drive
// Lot 15 : le dossier est lu UNE fois (index), et chaque photo UNE fois, même citée plusieurs fois (un relevé a
// jusqu'à 80 photos : relire le dossier pour chacune prenait trop de temps).
function joindrePhotos_(valeur, dossier, manquantes, index) {
  if (!index) index = { fichiers: null, lues: Object.create(null) };
  if (Array.isArray(valeur)) return valeur.map(v => joindrePhotos_(v, dossier, manquantes, index));
  if (!valeur || typeof valeur !== 'object') return valeur;
  if (valeur.photoRef) {
    const ref = String(valeur.photoRef);
    if (!index.fichiers) {
      index.fichiers = Object.create(null);
      const it = dossier ? dossier.getFiles() : null;
      while (it && it.hasNext()) { const f = it.next(), cle = f.getName().split('.')[0]; if (!index.fichiers[cle]) index.fichiers[cle] = f; }
    }
    const fichier = idValide_(ref) ? index.fichiers[ref] : null;
    if (!fichier) { manquantes.push(ref); return null; }
    if (!index.lues[ref]) index.lues[ref] = { data: Utilities.base64Encode(fichier.getBlob().getBytes()), mime: fichier.getMimeType() };
    const o = Object.assign({}, valeur);
    delete o.photoRef;
    o.data = index.lues[ref].data;
    o.mimeType = o.mime = index.lues[ref].mime;
    return o;
  }
  const o = {};
  Object.keys(valeur).forEach(k => { o[k] = joindrePhotos_(valeur[k], dossier, manquantes, index); });
  return o;
}

// ── Lot 15 : marques d'étape du relevé des huisseries ──
// Écrites dans la colonne « Détail » de l'onglet Envois PENDANT le traitement, elles disent au nouvel essai où le
// précédent s'est arrêté (un statut « en cours » ou « erreur » seul ne le dit pas : une panne de Drive n'est pas un PDF trop lourd).
const ETAPE_PDF = 'étape : PDF';       // le PDF se fabrique ; coupé là par Google (6 minutes) → il est trop lourd
const ETAPE_RANGE = 'étape : rangé';   // le PDF est rangé dans Drive ; coupé là → ne RIEN refaire (ni PDF, ni mail en double)
const PDF_A_REFAIRE = 'PDF du relevé : ';                                   // échec rapide du PDF complet → un essai complet de plus
const PDF_SANS_PHOTOS = 'PDF du relevé, sans photos au prochain essai : ';   // → le prochain essai part sans les photos
// Comment s'est fini l'essai précédent d'un relevé : 'sans-photos' (le PDF complet ne passe pas), 'pdf-erreur' (il a
// échoué une fois, vite : peut-être une panne passagère), '' (rien à en dire : on refait tout normalement)
function essaiAvant_(statut, detail) {
  if (statut === 'en cours' && detail.indexOf(ETAPE_PDF) === 0) return 'sans-photos';
  if (statut === 'erreur' && detail.indexOf(PDF_SANS_PHOTOS) === 0) return 'sans-photos';
  if (statut === 'erreur' && detail.indexOf(PDF_A_REFAIRE) === 0) return 'pdf-erreur';
  return '';
}
// Nombre de mails déjà partis (ou mis en attente) pour la fiche en cours de traitement
function mailsPartis_() {
  return RAPPORT_ ? (RAPPORT_['envoyé'] || []).length + (RAPPORT_['reporté'] || []).length : 0;
}

// ── Fiche : enregistrée UNE seule fois même si le téléphone la renvoie (numéro unique) ──
function recevoirFiche_(corps, compte) {
  const debut = Date.now();
  if (!idValide_(corps.id)) return { ok: false, code: 'DONNEES_INVALIDES', message: 'Numéro de fiche invalide' };
  const donnees = corps.donnees || {};
  if (!Object.prototype.hasOwnProperty.call(TRAITEMENTS, donnees.type)) return { ok: false, code: 'TYPE_INCONNU', message: 'Type de fiche inconnu' };
  // Lot 7 : un signalement invalide est refusé pour de bon, AVANT de réserver un numéro (ni nouveaux essais, ni alerte)
  if (donnees.type === 'signalement') {
    const refus = validerSignalement_(donnees);
    if (refus) return { ok: false, code: 'DONNEES_INVALIDES', message: refus };
  }

  // Auteur : le compte qui envoie (et celui qui était connecté quand la fiche a été rangée, s'il est différent)
  const saisiPar = normaliserId_(corps.saisiPar);
  // Lot 3 : notes de chantier. Tout est contrôlé ICI, avant de réserver un numéro : aucun nouvel essai inutile, aucune alerte.
  // Lot 10 : une demande « À commander » suit le même chemin (contrôlée par refusDemande_, Demandes.gs)
  const estNote = ficheSansMail_(donnees.type), estDemande = donnees.type === 'demande';
  if (estNote) {
    // Renvoi après une réponse perdue : déjà enregistrée → on le dit, sans recontrôler des droits qui ont pu changer
    // (ni qui tient le téléphone : la note est arrivée, elle doit quitter la file)
    const shEnvois = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_ENVOIS);
    const deja = shEnvois ? chercherEnvoi_(shEnvois, corps.id) : 0;
    if (deja && String(shEnvois.getRange(deja, 5).getValue()).indexOf('traité') === 0) {
      const dejaRecu = { ok: true, code: 'DEJA_RECU', message: 'Déjà enregistré', data: { id: corps.id } };
      // lot 10 : le téléphone redit dans quel récapitulatif la demande part (ou est partie)
      const recapDeja = estDemande ? demEtatFiche_(corps.id) : null;
      if (recapDeja) dejaRecu.data.recap = recapDeja;
      return dejaRecu;
    }
    // Téléphone partagé : ce qu'a écrit X ne part jamais sous le nom de Y (cela attend que X se reconnecte)
    if (compte && saisiPar && saisiPar !== compte.id) return { ok: false, code: 'COMPTE_REFUSE',
      message: 'En attente : écrit par « ' + saisiPar + ' ». Cela partira quand cette personne se reconnectera sur ce téléphone.' };
    let refusNote;
    // onglet des notes aux titres changés : même réponse pour un ajout et pour un geste (le téléphone garde et réessaie)
    try { refusNote = estDemande ? refusDemande_(donnees, compte, corps.id) : refusNote_(donnees, compte); }
    catch (err) { if (err && err.occupe) return Object.assign({ ok: false, code: 'SERVEUR_OCCUPE', message: err.message }, err.attend ? { attend: true } : {}); throw err; }
    if (refusNote) return { ok: false, code: refusNote.code, message: refusNote.message };
  }
  // « rangée par » est déclaré par le téléphone (information, pas une preuve) ; le compte qui envoie est vérifié par le jeton
  const auteur = compte ? (compte.etiquette || compte.id) + (saisiPar && saisiPar !== compte.id && idCompteValide_(saisiPar) ? ' (rangée par ' + saisiPar + ', selon le téléphone)' : '')
                        : 'sans compte';
  // 1. Réserver le numéro (sous verrou, court)
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(15000)) return { ok: false, code: 'SERVEUR_OCCUPE', message: 'Serveur occupé, nouvel essai automatique' };
  let ligne;
  let avant = '';   // lot 15 : comment s'est fini l'essai précédent de CETTE fiche (voir essaiAvant_)
  let coupe = '';   // lot 15 : l'essai précédent a été coupé APRÈS le rangement du PDF (texte de sa marque d'étape)
  try {
    const sh = feuille_(SHEET_ENVOIS, ['Numéro', 'Reçu le', 'Type', 'Chantier', 'Statut', 'Détail']);
    const trouve = chercherEnvoi_(sh, corps.id);
    if (trouve) {
      const statut = String(sh.getRange(trouve, 5).getValue());
      const detailAvant = String(sh.getRange(trouve, 6).getValue());   // lu AVANT d'être vidé
      avant = essaiAvant_(statut, detailAvant);
      const recu = sh.getRange(trouve, 2).getValue();
      if (statut.indexOf('traité') === 0) return { ok: true, code: 'DEJA_RECU', message: 'Fiche déjà reçue', data: { id: corps.id } };   // « traité » ou « traité (incomplet) »
      if (statut === 'en cours' && recu instanceof Date && Date.now() - recu.getTime() < 7 * 60 * 1000) {
        return { ok: false, code: 'EN_COURS', message: 'Fiche en cours de traitement, nouvel essai automatique' };
      }
      ligne = trouve;
      if (statut === 'en cours' && detailAvant.indexOf(ETAPE_RANGE) === 0) {
        // Lot 15 : Google a coupé l'essai précédent alors que le PDF était DÉJÀ rangé dans Drive (et le mail peut-être
        // parti). Tout refaire doublerait le PDF et le mail : on ne refait rien, la fiche est close, Franck vérifie.
        coupe = detailAvant;
        sh.getRange(ligne, 5, 1, 2).setValues([['traité (incomplet)', texteReleveCoupe_(coupe, corps.id)]]);
      } else {
        sh.getRange(ligne, 2, 1, 6).setValues([[new Date(), donnees.type, donnees.chantier || '', 'en cours', '', auteur]].map(r => r.map(cellule_)));
      }
    } else {
      sh.appendRow([corps.id, new Date(), donnees.type, donnees.chantier || '', 'en cours', '', auteur].map(cellule_));
      ligne = sh.getLastRow();
    }
  } finally {
    verrou.releaseLock();
  }

  if (coupe) {
    const texte = texteReleveCoupe_(coupe, corps.id);
    journal_({ fiche: donnees.type, chantier: donnees.chantier }, '', 'à vérifier', texte);
    try { alerte_('Relevé d’huisseries du chantier « ' + String(donnees.chantier || '—').slice(0, 80) + ' ». ' + texte, 'relevecoupe'); } catch (e) {}
    return { ok: true, code: 'ENREGISTRE', message: 'Fiche enregistrée (envoi incomplet : le bureau est prévenu)', data: { incomplet: true } };
  }

  // 2. Photos déposées avant la fiche
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_ENVOIS);
  let dossierPhotos = null;
  if (!estNote) try {   // une note de chantier n'a jamais de photo : pas de recherche dans Drive pour elle
    const enCours = dossierPhotosEnCours_(false);
    // Le dossier à la corbeille (nettoyage après 7 jours) ne compte pas : les photos renvoyées sont dans le nouveau
    const d = enCours ? enCours.getFoldersByName(corps.id) : null;
    while (d && d.hasNext()) { const x = d.next(); if (!x.isTrashed()) { dossierPhotos = x; break; } }
  } catch (e) {}
  const manquantes = [];
  let brut;
  try {
    brut = joindrePhotos_(donnees, dossierPhotos, manquantes);
  } catch (err) {
    // Lot 15 : une panne de Drive pendant la lecture des photos ne laisse plus la fiche « en cours » (elle y restait
    // 7 minutes, et le relevé d'huisseries y voyait à tort un PDF trop lourd) : c'est une erreur, le téléphone réessaie
    sh.getRange(ligne, 5, 1, 2).setValues([['erreur', ('Lecture des photos : ' + (err && err.message)).slice(0, 300)]]);
    alerte_('Une fiche « ' + (donnees.type || '?') + " » n'a pas pu être traitée (lecture des photos : " + (err && err.message) + "). Le téléphone réessaiera ; voir l'onglet Envois.", 'erreur');
    return { ok: false, code: 'ERREUR', message: "Le serveur n'a pas pu traiter la fiche, nouvel essai automatique" };
  }
  if (manquantes.length) {
    sh.getRange(ligne, 5, 1, 2).setValues([['en attente de photos', manquantes.length + ' photo(s) manquante(s)']]);
    return { ok: false, code: 'PHOTOS_MANQUANTES', message: manquantes.length + ' photo(s) pas encore reçue(s)', data: { manquantes: manquantes } };
  }

  // 3. PDF, classement, mails
  RAPPORT_ = {};
  // Ce que le serveur sait de la fiche : son numéro, et le compte vérifié par le jeton (vide si sans compte).
  // Lot 15 : essaiAvant (voir essaiAvant_), le dossier des photos, l'heure de départ ; marquer() écrit une marque
  // d'étape dans la colonne « Détail » (et la fait écrire tout de suite : une exécution coupée ne rend pas la main) ;
  // un traitement qui met photosGardees à true garde le dossier des photos (elles ne sont pas dans le PDF) ;
  // note : phrase ajoutée au « Détail » final de l'onglet Envois (là où sont les photos gardées à part).
  // Lot 16 : message (s'il est rempli par le traitement) remplace « Fiche enregistrée. Envoyé à N destinataire(s). » sur le téléphone.
  const contexte = { id: corps.id, auteurId: compte && compte.id ? compte.id : '',
    auteurNom: compte ? (compte.nom || compte.etiquette || compte.id) : 'sans compte', compte: compte || null,
    essaiAvant: avant, dossierPhotos: dossierPhotos, photosGardees: false, debut: debut, note: '',
    message: '', serie: '',   // lot 16 : message et numéro de série rendus au téléphone
    marquer: texte => { try { sh.getRange(ligne, 6).setValue(texte); SpreadsheetApp.flush(); } catch (e) {} } };
  let resultat = null;
  try {
    resultat = traiterFiche_(brut, contexte);
  } catch (err) {
    // Lot 3 (notes) : « occupé » → le téléphone réessaie ; « refus » → définitif. Ni l'un ni l'autre ne prévient Franck
    // par mail (une seule alerte « fiche non traitée » part par jour : elle doit rester pour les vraies fiches).
    if (err && (err.occupe || err.refusDefinitif)) {
      sh.getRange(ligne, 5, 1, 2).setValues([[err.occupe ? 'erreur' : 'refusé', String(err.message).slice(0, 300)]]);
      RAPPORT_ = null;
      return err.occupe ? { ok: false, code: 'SERVEUR_OCCUPE', message: err.message }
                        : { ok: false, code: 'DONNEES_INVALIDES', message: err.message };
    }
    // Des mails sont déjà partis : renvoyer la fiche les doublerait. On la note traitée et Franck vérifie.
    const partis = mailsPartis_();
    if (partis) {
      sh.getRange(ligne, 5, 1, 2).setValues([['traité (incomplet)', String(err.message).slice(0, 300) + (contexte.note ? ' — ' + contexte.note : '')]]);
      RAPPORT_ = null;
      alerte_('Une fiche « ' + (donnees.type || '?') + ' » a été envoyée en partie (' + err.message + '). ' +
        "Ne pas la renvoyer (les premiers destinataires l'ont reçue) : voir l'onglet Envois et le Journal.", 'erreur');
      return { ok: true, code: 'ENREGISTRE', message: 'Fiche enregistrée (envoi incomplet : le bureau est prévenu)', data: { incomplet: true } };
    }
    sh.getRange(ligne, 5, 1, 2).setValues([['erreur', String(err.message).slice(0, 300)]]);
    RAPPORT_ = null;
    // Souvent passager (Drive, conversion PDF) : le téléphone réessaiera plus tard ; Franck est prévenu
    alerte_('Une fiche « ' + (donnees.type || '?') + " » n'a pas pu être traitée (" + err.message + "). Le téléphone réessaiera ; voir l'onglet Envois.", 'erreur');
    return { ok: false, code: 'ERREUR', message: "Le serveur n'a pas pu traiter la fiche, nouvel essai automatique" };
  }
  const rapport = RAPPORT_;
  RAPPORT_ = null;
  const n = k => (rapport[k] || []).length;
  // Lot 5b : on compte des DESTINATAIRES (vrai avec un mail par adresse comme avec un seul mail en copie cachée)
  const detail = 'envoyé à ' + n('envoyé') + ' destinataire(s)' + (n('reporté') ? ', ' + n('reporté') + ' reporté(s)' : '')
    + (n('refusé') ? ', ' + n('refusé') + ' adresse(s) refusée(s)' : '');
  sh.getRange(ligne, 5, 1, 2).setValues([['traité', estDemande ? 'demande « À commander » (récapitulatif de 15 h 45, ou mail tout de suite si elle est urgente)' : estNote ? 'note de chantier (aucun mail)' : detail + (contexte.note ? ' — ' + contexte.note : '')]]);
  // aucun mail pour une note : pas de « 0 mail envoyé » alarmant sur le téléphone
  if (estNote) {
    const enregistre = { ok: true, code: 'ENREGISTRE', message: 'Enregistré', data: { id: corps.id } };
    // lot 10 : dans quel récapitulatif part la demande (« aujourd'hui », ou le jour nommé)
    if (estDemande && resultat && resultat.recap) enregistre.data.recap = resultat.recap;
    return enregistre;
  }
  if (dossierPhotos && !contexte.photosGardees) { try { dossierPhotos.setTrashed(true); } catch (e) {} }   // les photos sont dans le PDF

  return {
    ok: true, code: 'ENREGISTRE',
    message: contexte.message || ('Fiche enregistrée. ' + detail.charAt(0).toUpperCase() + detail.slice(1) + '.'),
    data: Object.assign({ id: corps.id, envoyes: n('envoyé'), reportes: n('reporté'), refuses: rapport['refusé'] || [] }, contexte.serie ? { serie: contexte.serie } : {}),
  };
}

// Lot 15 : ce que Franck doit vérifier quand un relevé d'huisseries a été coupé après le rangement de son PDF
function texteReleveCoupe_(marque, id) {
  return 'Traitement coupé par Google juste après le rangement du PDF dans Drive ; rien n’a été refait (pour ne rien doubler). '
    + 'À vérifier : le mail est-il parti (sinon, le transférer avec le PDF rangé dans Drive) ? La ligne de l’onglet « Réceptions Support » est-elle là ?'
    + (String(marque).indexOf('sans ses') > -1 ? ' Ce PDF est SANS ses photos : elles sont dans le dossier « _PHOTOS EN COURS » du Drive, sous le numéro '
      + String(id) + ', à déplacer au plus vite (ce dossier est vidé automatiquement au bout de 7 jours).' : '');
}

// Ligne d'un numéro dans l'onglet Envois (recherche rapide), ou 0
function chercherEnvoi_(sh, id) {
  if (sh.getLastRow() < 2) return 0;
  if (sh.createTextFinder) {
    const c = sh.getRange(2, 1, sh.getLastRow() - 1, 1).createTextFinder(id).matchEntireCell(true).findNext();
    return c ? c.getRow() : 0;
  }
  const ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]) === id) return i + 2;
  return 0;
}

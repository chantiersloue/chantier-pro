// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
// LOT 16 — LES SÉRIES D'ATELIER : numéro automatique à l'envoi de la fiche de fabrication, registre dans le planning
//
// Demande de Franck (08/12/2026) : les conducteurs tiennent l'atelier ; plus de numéro donné à la main, plus de ressaisie.
// Décision de Franck du 09/12/2026 (serveur v11.8) : PLUS D'ÉTAPE « À VALIDER ». Toute fiche envoyée par un compte actif
// reçoit son numéro tout de suite ; le conducteur du chantier en reçoit une copie pour vérifier, et peut annuler la série.
//   - UN RÉGLAGE, livré ÉTEINT : la ligne « Séries d'atelier » de l'onglet « Réglages ». Éteint (ou sans la ligne) : la fiche de
//     fabrication part EXACTEMENT comme avant ce lot. C'est aussi le retour arrière.
//   - SEUL CE SERVEUR DONNE UN NUMÉRO, sous verrou, et il le garde dans SON journal (onglet « Séries (journal) » de ce Sheet :
//     référence de la fiche → numéro). Une fiche renvoyée retrouve le MÊME numéro. Un numéro tapé par un téléphone est ignoré.
//   - TOUT COMPTE ACTIF (poseur, atelier, conducteur, admin) : numéro tout de suite, par le même chemin. La fiche part au
//     conducteur du chantier (sa copie, pour vérifier), au conducteur ou à l'admin qui l'envoie, et au chef d'atelier si son
//     réglage est allumé. Un compte qui n'est ni conducteur ni admin : SER_MAX_PAR_JOUR numéros par jour au plus, et son
//     « temps prévu » est ignoré (le champ lui est caché ; on ne fait jamais confiance au téléphone).
//   - SANS COMPTE ACTIF (compte désactivé, téléphone pas connecté) : jamais de numéro. La fiche part comme avant les séries,
//     sans numéro, et le bureau est prévenu.
//   - UN CONDUCTEUR (ou un admin) ANNULE une série, avec un motif : le numéro n'est jamais redonné.
//   - Les données d'une fiche sont gardées dans Drive (dossier SER_DOSSIER) le temps de son envoi : si Google coupe le
//     traitement, le passage de 10 minutes finit le travail.
//   - LE REGISTRE est l'onglet SÉRIES du Sheet « Planning Loué ». C'est le SEUL onglet du planning où l'appli écrit (avec la
//     case « dernier numéro » de RÉGLAGES ATELIER), par UNE SEULE fonction (serRegistreOuvrir_), jamais dans une semaine ;
//     aucune ligne n'est déplacée ni supprimée ; le serveur de TEST refuse un planning marqué PRODUCTION, et l'inverse.
//     Planning en panne : la fiche part quand même, la ligne est écrite au passage suivant (toutes les 10 minutes).
//   - Restes d'avant la v11.8 (copie TEST seulement) : une ligne « à valider » du journal reste lisible et s'annule ; plus
//     aucune n'est créée. Les colonnes du journal et du registre n'ont pas bougé (« Validée par », « Note du conducteur »…
//     restent, même vides). L'ancien dossier Drive « _FICHES À VALIDER » n'est plus utilisé (l'appli ne le supprime pas).
// Plan : docs/lot16-plan.md. Décisions : D16-… (DECISIONS.md). Aucun nom réel ni identifiant ici : le dépôt est public.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
const SHEET_SERIES_JOURNAL = 'Séries (journal)';
const SER_J_ENTETES = ['Référence', 'N°', 'Préfixe', 'Rang', 'Chantier', 'Type', 'Semaine souhaitée', 'État', 'Demandée par (compte)', 'Demandée le',
  'Validée par (compte)', 'Validée le', 'PDF (identifiant Drive)', 'Registre', 'Origine', 'Note du conducteur', 'Motif d’annulation', 'Mails',
  'Dossier (données de la fiche)', 'Auteur', 'Résumé', 'Semaine de la fiche', 'Essais d’envoi',
  'Heures prévues (fiche de fab)', 'Quantités (fiche de fab)',   // lot 17
  'Prévision écrite au registre (heures|quantités)',   // 09/12/2026 : ce que l'appli a écrit dans le registre (voir serRegistreEcrire_)
  'Précision (bâtiment, étage, zone)'];   // v11.9 : ce qui distingue deux séries du même chantier (la « zone » de la fiche)
const COL_SJ = { ref: 1, numero: 2, prefixe: 3, rang: 4, chantier: 5, type: 6, semaine: 7, etat: 8, demandeePar: 9, demandeeLe: 10, valideePar: 11,
  valideeLe: 12, pdf: 13, registre: 14, origine: 15, note: 16, motif: 17, mails: 18, dossier: 19, auteur: 20, resume: 21, semaineFiche: 22, essais: 23,
  heuresFiche: 24, quantites: 25, prevision: 26, precision: 27, nb: 27 };
const SER_PRECISION_MAX = 80;
// « validée » = numérotée (le mot est gardé : rien à migrer). « à valider » : état d'avant la v11.8, PLUS JAMAIS ÉCRIT ; une
// ligne qui le porte encore (essais sur la copie TEST) reste lisible et s'annule.
const SER_ETAT = { aValider: 'à valider', validee: 'validée', annulee: 'annulée' };
const SER_REG = { ecrit: 'écrit', aEcrire: 'à écrire' };
// La colonne « Mails » du journal : « à envoyer » → « envoi en cours <heure> » (le PDF se fabrique : RIEN n'est encore parti, tout peut
// être refait) → « envoi des mails <heure> » (le PDF est fait : rangement dans Drive et mails ; coupé ici, rien n'est refait) → « partis ».
const SER_MAILS = { aEnvoyer: 'à envoyer', partis: 'partis', sans: 'sans objet', enCours: 'envoi en cours ', enMails: 'envoi des mails ', aVerifier: 'à vérifier' };
const SER_ORIGINE = { fiche: 'fiche', bureau: 'bureau' };   // avant la v11.8, il existait aussi « fiche à valider »
// Le registre, dans le Sheet « Planning Loué » (mêmes colonnes que planning/Series.gs : un test les compare)
const SER_ONGLET_SERIES = 'SÉRIES';
const SER_ONGLET_REGLAGES = 'RÉGLAGES ATELIER';
const SER_C = { numero: 1, chantier: 2, type: 3, semaine: 4, etat: 5, prevu: 6, operateur: 7, temps: 8, materiaux: 9, cdePortes: 10, cdeVitrage: 11, pdf: 12, demandee: 13, validee: 14, faiteLe: 15, remarque: 16, ref: 17, semaines: 18, nb: 18 };
const SER_R = { ligEnv: 2, ligServeur: 4, colValeur: 2, lig1: 6, max: 60, colPrefixe: 1, colDernier: 3, colType: 5 };   // A6 = la lettre, C6 = le dernier numéro donné ; E = les types (F n'est jamais lue)
const SER_ETAT_REGISTRE = { aValider: 'à valider', aPlanifier: 'à planifier', faite: 'faite', annulee: 'annulée' };
// Lot 17 — les deux colonnes de la prévision de charge que l'appli écrit dans SÉRIES, à droite des 18 du lot 16 (les mêmes
// numéros que SR_P du planning) : 19 = un NOMBRE d'heures (7,5), 20 = un TEXTE (« 8x75 + 4x98 »). Écrites à la création de la
// ligne ; ensuite seulement dans une case vide (jamais par-dessus ce que le bureau a écrit) ; et seulement si l'onglet a bien
// ces deux colonnes avec leurs titres (SER_P_TITRES : le début attendu, sans accent ni majuscule). Les colonnes 21 à 25 : jamais.
// v11.9 — 26 = « Précision » (bâtiment, étage, zone) : un TEXTE, écrit à la création de la ligne, ensuite seulement dans une case vide.
const SER_P = { heuresFiche: 19, quantites: 20, precision: 26 };
// Les titres repères de SÉRIES : [colonne, début attendu (sans accent ni majuscule), comme on le lit]
const SER_C_REPERES = [[2, 'chantier', 'Chantier'], [5, 'etat', 'État'], [15, 'faite', 'Faite le'], [17, 'ref', 'Réf.'], [18, 'semaines', 'Semaines prévues']];
const SER_P_TITRES = { heuresFiche: 'heures prevues', quantites: 'quantites', precision: 'precision' };
// v11.12 : les séries tapées dans le planning (référence « PLN-… », étiquette « ⏳… » à la place du numéro) ; 10 par passage, 40 par jour
const SER_PLN_REF = /^PLN-[0-9A-Za-z-]{8,60}$/, SER_PLN_ATTENTE = '⏳', SER_PLN_AUTEUR = 'Planning', SER_PLN_MAX_PASSAGE = 10, SER_PLN_MAX_JOUR = 40;
const SER_PLN_REFUS = 'Numéro refusé : ';
const SER_R_SERVEUR = 'Serveur de l’appli (version, écrite par l’appli)';      // case A4 de RÉGLAGES ATELIER ; B4 = la version
const SER_HEURES_MAX = 9999;                 // un temps prévu au-delà n'est pas pris (faute de frappe)
// Les trois lignes de l'onglet « Réglages »
const SER_REGLAGE_LOT = 'Séries d’atelier (numéro automatique, registre)';
const SER_REGLAGE_CHEF_RECOIT = 'Le chef d’atelier reçoit les fiches de fabrication';
// v11.9 : QUI est le chef d'atelier pour les fiches de fabrication : l'identifiant d'un compte (onglet Utilisateurs). Case vide :
// la personne cochée « chef d'atelier » dans l'onglet Contacts, comme avant.
const SER_REGLAGE_CHEF_COMPTE = 'Chef d’atelier : identifiant du compte qui reçoit les fiches de fabrication';
// Les libellés posés par une installation d'avant la v11.8 : le premier est toujours reconnu (il est corrigé par
// installerLot16…) ; le second ne sert plus (sa ligne est marquée « ne sert plus » par installerLot16…)
const SER_REGLAGE_CHEF_RECOIT_AVANT = 'Le chef d’atelier reçoit les fiches de fabrication validées';
const SER_REGLAGE_CHEF_VALIDE_AVANT = 'Compte du chef d’atelier qui valide lui-même (son identifiant)';
const SER_DOSSIER = '_FICHES DE FAB EN COURS';   // les données d'une fiche, le temps de son envoi (créé au besoin, à la racine du Drive de l'appli)
const SER_FICHIER_DONNEES = 'fiche.json';
const SER_MAX_PAR_JOUR = 20;                 // numéros par compte et par jour, pour un compte qui n'est ni conducteur ni admin
const SER_PDF_MAX_OCTETS = 10 * 1024 * 1024;
const SER_COUPE_MS = 15 * 60 * 1000;         // un envoi « en cours » depuis plus de 15 minutes a été coupé par Google
const SER_ESSAIS_MAX = 3;                    // un envoi qui échoue 3 fois n'est plus retenté : « à vérifier », Franck est prévenu
const SER_PROP_TYPES = 'SERIES_TYPES';       // { jour, prefixe: 'B', types: ['Huisseries'…] } : la copie de RÉGLAGES ATELIER
const SER_PROP_DERNIERS = 'SERIES_DERNIERS'; // { B: 12 } : le plus grand rang donné (le journal fait foi ; ceci le double)
const SER_PROP_JOUR = 'SERIES_JOUR';         // le jour du dernier passage quotidien (types, rappel)
// LA NUMÉROTATION (décision du 09/12/2026) : UNE seule lettre pour toutes les séries, « B », puis 4 chiffres, SANS tiret :
// B0001, B0002… (au-delà de 9999 : B10000). Le type de la série (Huisseries, Mobilier…) est une information à part : il ne
// change pas le numéro. La lettre est lue dans la case A6 de RÉGLAGES ATELIER (« B » si elle est vide).
const SER_PREFIXE_DEFAUT = 'B';
const SER_TYPES_DEFAUT = ['Huisseries', 'Mobilier', 'Portes intérieures / blocs-portes', 'Portes vitrées', 'Châssis vitrés', 'Gaines techniques', 'Ébrasements',
  'Plinthes', 'Étagères', 'Aménagement de placard', 'Socles', 'Habillages / tablettes', 'Trappes', 'Menuiseries extérieures', 'Divers atelier'];
const SER_TYPE_SECOURS = 'Divers atelier';

let SERIES_LU_ = null;   // le réglage, lu une fois par requête (remis à zéro par routerV5_ et par le passage de 10 minutes)

// ── Les réglages (onglet « Réglages ») ──
function serNet_(t) { return String(t === null || t === undefined ? '' : t).replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase(); }
// Lot 17 — un nombre positif (« 12 », « 7,5 », 7.5) arrondi au centième, ou '' : jamais un texte, jamais zéro
function serNombre_(v, max) {
  if (typeof v !== 'string' && typeof v !== 'number') return '';
  const x = String(v).trim().replace(',', '.');
  if (!/^\d{1,6}(\.\d{1,6})?$/.test(x)) return '';
  const n = Math.round(Number(x) * 100) / 100;
  return n > 0 && n <= (max || 99999) ? n : '';
}
// Lot 17 — un texte comparable d'un endroit à l'autre : sans accent, sans majuscule, la ponctuation et les espaces réduits à un espace
function serCle_(x) {
  return String(x === null || x === undefined ? '' : x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}
// Les deux lignes : { lot: { ligne, valeur }, chefRecoit, sh } ; une ligne absente ou écrite deux fois : { ligne: 0, valeur: '' }.
// « Le chef d'atelier reçoit… » est reconnue sous son libellé d'avant la v11.8 (« … validées ») comme sous le nouveau.
function serReglages_() {
  if (SERIES_LU_) return SERIES_LU_;
  const r = { sh: null, lot: { ligne: 0, valeur: '' }, chefRecoit: { ligne: 0, valeur: '' }, chefCompte: { ligne: 0, valeur: '' }, planning: false };
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_REGLAGES);
  if (sh && sh.getLastRow() >= 2) {
    r.sh = sh;
    const lignes = sh.getRange(2, 1, Math.min(50, sh.getLastRow() - 1), 2).getValues();
    [['lot', [SER_REGLAGE_LOT]], ['chefRecoit', [SER_REGLAGE_CHEF_RECOIT, SER_REGLAGE_CHEF_RECOIT_AVANT]], ['chefCompte', [SER_REGLAGE_CHEF_COMPTE]]].forEach(x => {
      const noms = x[1].map(serNet_), trouvees = [];
      lignes.forEach((l, i) => { if (noms.indexOf(serNet_(l[0])) > -1) trouvees.push(i); });
      if (trouvees.length === 1) r[x[0]] = { ligne: trouvees[0] + 2, valeur: lignes[trouvees[0]][1] };
      else if (trouvees.length > 1) r[x[0]] = { ligne: 0, valeur: '', doublon: true };
    });
  }
  if (r.lot.valeur === true) r.planning = !!String(propriete_(PLANIF_PROP_ID) || '').trim();
  SERIES_LU_ = r;
  return r;
}
// Vrai seulement si la case de la ligne « Séries d'atelier » est cochée ET si le planning est réglé (sans registre, pas de
// numéro automatique). Une panne de lecture du Sheet remonte (le téléphone réessaie).
function seriesAllume_() { const r = serReglages_(); return r.lot.valeur === true && r.planning; }
// Un compte actif, vérifié par son jeton, quel que soit son rôle (ni « compte désactivé », ni « sans compte »)
function serCompteActif_(compte) { return !!compte && !!compte.id && !compte.etiquette; }
// Un conducteur ou un admin : il crée une série au bureau, annule une série, et son « temps prévu » est pris
function serConducteur_(compte) { return serCompteActif_(compte) && compte.conducteur === true; }
// Les adresses qui reçoivent une fiche numérotée : le conducteur du chantier (onglet Chantiers, colonne D ; à défaut celui
// choisi sur la fiche) — c'est sa COPIE, pour vérifier, quand la fiche vient d'un autre que lui —, la personne qui l'envoie si
// elle est conducteur ou admin (elle imprime), et le chef d'atelier si son réglage est allumé. Une adresse n'y est jamais deux
// fois. Fiche d'un compte qui n'est ni conducteur ni admin, sans aucun conducteur joignable : l'administrateur la reçoit à
// sa place. Personne du tout : l'administrateur.
// Rend { adresses, duBureau (envoyée par un conducteur ou un admin), sansConducteur (la copie est partie à l'administrateur),
// atelier (le chef d'atelier est dans les destinataires) }.
function serDestinataires_(brut, idCompte) {
  let u = null;
  try { u = utilisateurs_().parId[normaliserId_(idCompte)] || null; } catch (e) { u = null; }
  const duBureau = !!u && ROLES_TOUS_CHANTIERS.indexOf(u.role) > -1;
  const conducteur = emailConducteurChantier_(brut.chantier) || emailContact_(brut.conducteur);
  const sansConducteur = !duBureau && !decouperAdresses_(conducteur).length;
  const a = [conducteur, duBureau ? emailContact_(u.nom) : '', sansConducteur ? emailAdmin_() : ''];
  let atelier = false;   // le chef d'atelier est-il dans les destinataires ?
  if (serReglages_().chefRecoit.valeur === true) {
    const chef = serChefAtelier_();
    a.push(chef.adresses); atelier = chef.source !== 'admin' && decouperAdresses_(chef.adresses).length > 0;
    if (chef.source === 'admin') alerte_('Fiches de fabrication : le compte du chef d’atelier réglé dans l’onglet « ' + SHEET_REGLAGES + ' » (ligne « ' + SER_REGLAGE_CHEF_COMPTE
      + ' ») ne peut pas recevoir les fiches : ' + chef.probleme + '. En attendant, c’est l’administrateur qui les reçoit, et l’ATELIER NE LES REÇOIT PAS. '
      + 'À faire : corriger l’identifiant dans la case B de cette ligne (ou la vider : la personne cochée « chef d’atelier » dans Contacts les recevra).', 'serieschef');
  }
  const liste = a.reduce((t, x) => t.concat(decouperAdresses_(x)), []).filter((x, i, t) => t.findIndex(y => y.toLowerCase() === x.toLowerCase()) === i);
  return { adresses: liste.length ? liste : [emailAdmin_()], duBureau: duBureau, sansConducteur: sansConducteur, atelier: atelier };
}

// Le chef d'atelier des fiches de fabrication (v11.9) : le compte dont l'identifiant est écrit dans l'onglet « Réglages »
// (ligne SER_REGLAGE_CHEF_COMPTE) ; case vide (ou ligne absente) : la personne cochée « chef d'atelier » dans Contacts, comme
// avant. Un identifiant inconnu, un compte désactivé ou sans adresse dans Contacts : l'ADMINISTRATEUR reçoit à sa place (la
// fiche arrive toujours à quelqu'un), et verifierConfig le dit. Rend { adresses, source ('compte', 'contacts', 'admin'), probleme }.
function serChefAtelier_() {
  const regle = serReglages_().chefCompte, id = String(regle.valeur === null || regle.valeur === undefined ? '' : regle.valeur).trim();
  if (regle.doublon) return { adresses: emailAdmin_(), source: 'admin', probleme: 'la ligne du compte est écrite plusieurs fois dans l’onglet Réglages (n’en garder qu’une)' };
  if (!id) {
    const chef = getContactsRaw().find(r => String(r[6]).toUpperCase() === 'O');
    return { adresses: chef ? String(chef[2] || '') : '', source: 'contacts', probleme: '' };
  }
  let u = null, double = false;
  try { const tous = utilisateurs_(); u = tous.parId[normaliserId_(id)] || null; double = !!tous.doublons[normaliserId_(id)]; } catch (e) { u = null; }
  const adresses = u && u.actif && !double ? emailContact_(u.nom) : '';
  if (decouperAdresses_(adresses).length) return { adresses: adresses, source: 'compte', probleme: '' };
  return { adresses: emailAdmin_(), source: 'admin', probleme: !u ? 'identifiant « ' + id.slice(0, 40) + ' » inconnu dans l’onglet Utilisateurs' : double ? 'identifiant écrit deux fois dans l’onglet Utilisateurs'
    : !u.actif ? 'compte désactivé' : 'pas d’adresse dans l’onglet Contacts pour « ' + u.nom + ' »' };
}

// ── Les types et le préfixe (copie de RÉGLAGES ATELIER, refaite une fois par jour : les téléphones ne dépendent pas du planning) ──
// Rend { prefixe: 'B', types: [{ type }] }. Une copie gardée sous l'ancienne forme ([type, préfixe]) est relue sans son préfixe.
function serTypes_() {
  let lu = null;
  try { lu = JSON.parse(propriete_(SER_PROP_TYPES) || 'null'); } catch (e) { lu = null; }
  const types = (lu && Array.isArray(lu.types) ? lu.types : []).map(x => String(Array.isArray(x) ? x[0] : x).trim()).filter(Boolean);
  return { prefixe: SER_PREFIXE_DEFAUT, types: (types.length ? types : SER_TYPES_DEFAUT).map(x => ({ type: x })) };
}
// Le type tel qu'il est écrit dans la liste, ou '' s'il n'y est pas
function serTypeConnu_(texte) {
  const t = serTypes_().types.filter(x => serNet_(x.type) === serNet_(texte))[0];
  return t ? t.type : '';
}
// La lettre de toutes les séries
function serPrefixe_() { return serTypes_().prefixe; }
// Un numéro tapé : « b12 », « B12 », « B0012 » (ou « B-12 », par habitude) → « B0012 » ; autre chose : ''
function serNumeroLu_(texte) {
  const m = /^([A-Za-z])\s*-?\s*(\d{1,6})$/.exec(String(texte === null || texte === undefined ? '' : texte).trim());
  return m && Number(m[2]) > 0 ? serNumero_(m[1].toUpperCase(), Number(m[2])) : '';
}
// Une ancienne page n'envoie pas de type : déduit du contenu (que des huisseries → « Huisseries » ; des blocs-portes → « Portes… »)
function serDeduireType_(brut) {
  const blocs = (Array.isArray(brut && brut.blocs) ? brut.blocs : []).filter(b => b && b.type === 'porte');
  let type = '';
  if (blocs.length && blocs.every(b => b.porteType === 'huisserie')) type = serTypeConnu_('Huisseries');
  else if (blocs.length) type = serTypeConnu_('Portes intérieures / blocs-portes');
  return type || serTypeConnu_(SER_TYPE_SECOURS) || SER_TYPE_SECOURS;
}
// Lot 17 — les quantités écrites dans le registre (colonne « Quantités »), pour la prévision de charge : un texte de la forme
// « 8x75 + 4x98 » = pour chaque épaisseur de support (en mm), la somme des quantités des lignes d'huisserie de cette épaisseur
// (quel que soit le sens, GP ou DP), par épaisseur croissante. Les lignes comptées : celles des blocs « Huisserie seule » et
// « Bloc porte complet » (les seules à porter une épaisseur de support). Une ligne sans épaisseur lisible : « 3x? » ; une ligne
// sans quantité lisible : « ?x75 » (le planning le signale : rien n'est deviné). Aucune ligne d'huisserie : rien.
// Les châssis ne sont PAS comptés : rien, dans une fiche, ne dit sans ambiguïté qu'une ligne est un châssis.
// Aucun temps ici : les heures par huisserie sont un réglage du planning.
const SER_Q_GENRES = ['huisserie', 'complet'];
// Règles de Franck du 09/12/2026 :
//   - une huisserie est comptée par son Pd (sa profondeur), pas par l'épaisseur du support : la case « Section » de la ligne,
//     sinon le Pd calculé d'après le support (fabricationPd, dans le modèle de la fiche) — « 8x68 + 4x90 » ; Pd illisible : « 3x? » ;
//   - les vitrages : « 6v » = la somme des quantité × vitrages des lignes de châssis (bloc « Châssis ») et des portes vitrées
//     (nature « Vitrée », ou un nombre de vitrages écrit) ; une de ces lignes sans son nombre de vitrages, ou sans quantité : « ?v »
//     (le planning la compte « sans heures » et le dit : jamais de chiffre inventé).
function serQuantitesFiche_(brut) {
  const texte = v => String(v === null || v === undefined ? '' : v).trim();
  const nombre = k => Number(k.replace(',', '.'));
  const par = {}, ordre = [];   // par['90'] = { n: la somme, inconnue: une quantité illisible } ; ordre : les Pd, croissants
  let vitrages = 0, vitragesInconnus = false, aVitrages = false, oculus = 0, oculusInconnus = false, aOculus = false;
  (Array.isArray(brut && brut.blocs) ? brut.blocs : []).forEach(b => {
    if (!b || b.type !== 'porte') return;
    const huisserie = SER_Q_GENRES.indexOf(b.porteType) > -1, chassis = b.porteType === 'chassis', vantail = b.porteType === 'complet' || b.porteType === 'vantail';
    if (!huisserie && !chassis && !vantail) return;
    (Array.isArray(b.rows) ? b.rows : []).forEach(r => {
      // une ligne laissée vide (la page y pose d'office la hauteur du vantail et le talon) n'est pas une ligne
      if (!r || typeof r !== 'object' || !Object.keys(r).some(k => k !== 'id' && k !== 'hautVantail' && k !== 'talon' && texte(r[k]) !== '')) return;
      const q = texte(r.qt) || texte(r.qte), quantite = /^\d{1,4}$/.test(q) && Number(q) > 0 ? Number(q) : null;
      if (huisserie) {
        const pd = fabricationPd(r), cle = pd === null ? '?' : String(pd).replace('.', ',');
        if (!par[cle]) {
          par[cle] = { n: 0, inconnue: false };
          if (cle !== '?') { let i = 0; while (i < ordre.length && nombre(ordre[i]) < nombre(cle)) i++; ordre.splice(i, 0, cle); }
        }
        if (quantite !== null) par[cle].n += quantite; else par[cle].inconnue = true;
      }
      const nv = texte(r.vitrages), nbVitrages = /^\d{1,2}$/.test(nv) ? Number(nv) : null;
      // Une porte à oculus (nature « … oculus ») : la case porte le nombre d'oculus par porte. Vide : signalée (« ?o »), rien n'est
      // compté d'office (Franck, 09/12/2026). Les oculus ont leur propre temps (ligne « oculus » de RÉGLAGES ATELIER).
      if (vantail && /oculus/i.test(texte(r.nature))) {
        aOculus = true;
        if (quantite !== null && nbVitrages !== null && nbVitrages > 0) oculus += quantite * nbVitrages; else oculusInconnus = true;
        return;
      }
      const vitree = chassis || (vantail && /vitr/i.test(texte(r.nature))) || (nv !== '' && nbVitrages !== 0);
      if (!vitree) return;
      aVitrages = true;
      if (quantite !== null && nbVitrages !== null && nbVitrages > 0) vitrages += quantite * nbVitrages; else vitragesInconnus = true;
    });
  });
  const morceaux = ordre.concat(par['?'] ? ['?'] : []).map(k => (par[k].inconnue ? '?' : par[k].n) + 'x' + k);
  if (aVitrages) morceaux.push((vitragesInconnus ? '?' : vitrages) + 'v');
  if (aOculus) morceaux.push((oculusInconnus ? '?' : oculus) + 'o');
  return morceaux.join(' + ').slice(0, 200);
}
// Le texte des quantités tel qu'il peut être écrit dans le registre (chiffres, « x », « ? », « + », virgule, « ch », « v »), ou ''
function serQuantitesTexte_(v) {
  const x = String(v === null || v === undefined ? '' : v).trim();
  return /^[0-9x?+, chvo]{1,200}$/.test(x) ? x : '';
}
// Ce que l'appli a écrit en dernier dans les deux cases de prévision du registre : « 7.5|8x90 » → ['7.5', '8x90'] ; jamais écrit : null
function serPrevisionEcrite_(v) {
  const t = String(v === null || v === undefined ? '' : v), i = t.indexOf('|');
  return i < 0 ? null : [t.slice(0, i).trim(), t.slice(i + 1).trim()];
}
// La précision d'une série : une ligne de texte, 80 caractères au plus
function serPrecision_(v) { return String(v === null || v === undefined ? '' : v).replace(/\s+/g, ' ').trim().slice(0, SER_PRECISION_MAX); }
function serPrevisionTexte_(s) { return (s.heuresFiche === '' || s.heuresFiche === undefined ? '' : String(s.heuresFiche)) + '|' + String(s.quantites === undefined ? '' : s.quantites); }
// Relit RÉGLAGES ATELIER dans le planning et garde la liste. Le préfixe est TOUJOURS « B » (une seule lettre pour toutes les
// séries, demande de Franck du 09/12/2026) : la case A6 n'est pas lue — le planning, lui, ne reconnaît que les numéros en B.
// Les types : la colonne E. La colonne F (l'ancien « préfixe par type ») n'est JAMAIS lue.
function serRafraichirTypes_() {
  const regl = serRegistreOuvrir_().regl;
  const prefixe = SER_PREFIXE_DEFAUT;
  const types = [], vus = {};
  regl.getRange(SER_R.lig1, SER_R.colType, SER_R.max, 1).getValues().forEach(r => {
    const type = String(r[0] || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!type || vus[serNet_(type)]) return;
    vus[serNet_(type)] = true;
    types.push(type);
  });
  if (!types.length) throw new Error('aucun type lisible dans ' + SER_ONGLET_REGLAGES);
  PropertiesService.getScriptProperties().setProperty(SER_PROP_TYPES, JSON.stringify({ jour: serAujourdhui_(), prefixe: prefixe, types: types }));
  return types.length + ' type(s), préfixe ' + prefixe;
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
// v11.9 : le journal a 27 colonnes, une feuille Google s'arrête à 26 (Z) tant qu'on n'en ajoute pas : la colonne est ajoutée ici,
// une fois (sans elle, la lecture des lignes sortirait de la feuille).
function serJournal_() { return serJournalLarge_(feuille_(SHEET_SERIES_JOURNAL, SER_J_ENTETES)); }
function serJournalLarge_(sh) {
  const large = sh.getMaxColumns();
  if (large < COL_SJ.nb) sh.insertColumnsAfter(large, COL_SJ.nb - large);
  return sh;
}
// Les lignes du journal, toujours sur COL_SJ.nb cases : un journal d'avant la v11.9 (26 colonnes, pas encore élargi : la page
// « Séries d'atelier », le lien d'un PDF et le passage des 10 minutes le lisent sans passer par serJournal_) est complété par des vides.
function serLignes_(sh) {
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  const large = Math.min(COL_SJ.nb, sh.getMaxColumns());
  const lignes = sh.getRange(2, 1, n, large).getValues();
  return large < COL_SJ.nb ? lignes.map(r => { const l = r.slice(); while (l.length < COL_SJ.nb) l.push(''); return l; }) : lignes;
}
function serObjet_(r, ligne) {
  const o = { ligne: ligne };
  Object.keys(COL_SJ).forEach(k => { if (k !== 'nb') o[k] = r[COL_SJ[k] - 1]; });
  ['ref', 'numero', 'prefixe', 'chantier', 'type', 'semaine', 'etat', 'demandeePar', 'valideePar', 'pdf', 'registre', 'origine', 'note', 'motif', 'mails', 'dossier', 'auteur', 'resume', 'semaineFiche', 'prevision', 'precision']
    .forEach(k => { o[k] = String(o[k] === null || o[k] === undefined ? '' : o[k]); });
  o.essais = Number(o.essais) || 0;
  o.heuresFiche = serNombre_(o.heuresFiche, SER_HEURES_MAX); o.quantites = serQuantitesTexte_(o.quantites);   // lot 17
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
// Le prochain rang (un seul compteur : celui de la lettre) : après le plus grand du journal ET après le plus grand jamais donné (gardé à part : une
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
function serNumero_(prefixe, rang) { const n = String(rang); return prefixe + (n.length < 4 ? '0000'.slice(n.length) + n : n); }
function serVerrou_() {
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(15000)) { const e = new Error('Serveur occupé, nouvel essai automatique'); e.occupe = true; throw e; }
  return verrou;
}
// Lot 17 : un journal créé avant ce lot reçoit les titres de ses deux nouvelles colonnes (rien d'autre n'est touché)
function serJournalCompleter_(sh) {
  try {
    const n = COL_SJ.nb - COL_SJ.heuresFiche + 1, lus = sh.getRange(1, COL_SJ.heuresFiche, 1, n).getValues()[0];
    lus.forEach((x, i) => { if (!String(x).trim()) sh.getRange(1, COL_SJ.heuresFiche + i).setValue(SER_J_ENTETES[COL_SJ.heuresFiche - 1 + i]); });
  } catch (err) { console.error('journal des séries (titres du lot 17) :', err.message); }
}
// Inscrire une série dans le journal, SOUS VERROU : le numéro tombe ici. Une référence déjà connue rend sa ligne telle quelle
// (jamais un second numéro).
//   mode : 'fiche' (fiche de fabrication envoyée par un compte actif), 'bureau' (« Nouvelle série »)
//   infos.plafond : vrai pour un compte qui n'est ni conducteur ni admin (SER_MAX_PAR_JOUR numéros par jour au plus)
// Rend { serie, nouveau }.
function serInscrire_(ref, infos, mode) {
  const verrou = serVerrou_();
  try {
    const sh = serJournal_(), deja = serTrouver_(sh, ref);
    if (deja) return { serie: deja, nouveau: false };
    serJournalCompleter_(sh);
    const lignes = serLignes_(sh), maintenant = new Date(maintenant_());
    if (mode === 'fiche' && infos.plafond) {
      const jour = serAujourdhui_(), n = lignes.filter(r => String(r[COL_SJ.demandeePar - 1]) === infos.demandeePar && String(r[COL_SJ.origine - 1]) !== SER_ORIGINE.bureau
        && serMs_(r[COL_SJ.demandeeLe - 1]) && Utilities.formatDate(r[COL_SJ.demandeeLe - 1], 'Europe/Paris', 'yyyy-MM-dd') === jour).length;
      if (n >= SER_MAX_PAR_JOUR) { const e = new Error('Trop de fiches de fabrication aujourd’hui pour ce compte (' + SER_MAX_PAR_JOUR + ') : celle-ci reste dans le téléphone. Touchez « Réessayer » demain.'); e.occupe = true; throw e; }
    }
    // Un plafond par jour demandé par l'appelant (le skill du PC : SeriesSkill.gs), compté ici, sous le verrou
    if (infos.maxParJour) {
      const jour = serAujourdhui_(), n = lignes.filter(r => String(r[COL_SJ.demandeePar - 1]) === infos.demandeePar && serMs_(r[COL_SJ.demandeeLe - 1])
        && Utilities.formatDate(r[COL_SJ.demandeeLe - 1], 'Europe/Paris', 'yyyy-MM-dd') === jour).length;
      if (n >= infos.maxParJour) { const e = new Error('plafond du jour atteint'); e.plafond = true; throw e; }
    }
    const l = new Array(COL_SJ.nb).fill('');
    const poser = (k, v) => { l[COL_SJ[k] - 1] = v; };
    poser('ref', ref); poser('chantier', infos.chantier); poser('type', infos.type); poser('semaine', infos.semaine); poser('semaineFiche', infos.semaine);
    poser('demandeePar', infos.demandeePar); poser('demandeeLe', maintenant); poser('auteur', infos.auteur); poser('resume', infos.resume || '');
    poser('registre', SER_REG.aEcrire);
    // lot 17 : ce que la fiche dit pour la prévision de charge (facultatif) ; recopié dans le registre à la création de sa ligne
    poser('heuresFiche', serNombre_(infos.heuresFiche, SER_HEURES_MAX)); poser('quantites', serQuantitesTexte_(infos.quantites));
    poser('precision', serPrecision_(infos.precision));      // v11.9
    const prefixe = serPrefixe_(), rang = serProchainRang_(lignes, prefixe);
    poser('prefixe', prefixe); poser('rang', rang); poser('numero', serNumero_(prefixe, rang));
    poser('etat', SER_ETAT.validee); poser('valideeLe', maintenant);
    // « Validée par » : le conducteur ou l'admin qui a envoyé la fiche (ou créé la série) ; vide pour la fiche d'un autre compte
    // (personne ne l'a validée : elle est numérotée d'office)
    poser('valideePar', infos.plafond ? '' : infos.demandeePar);
    poser('origine', mode === 'bureau' ? SER_ORIGINE.bureau : SER_ORIGINE.fiche);
    poser('mails', mode === 'bureau' ? SER_MAILS.sans : SER_MAILS.aEnvoyer);
    sh.appendRow(l.map(cellule_));
    SpreadsheetApp.flush();
    const serie = serTrouver_(sh, ref);
    if (!serie) throw new Error('la série n’a pas pu être inscrite dans le journal');
    return { serie: serie, nouveau: true };
  } finally { verrou.releaseLock(); }
}
// Depuis combien de temps un envoi est « en cours » (ms), ou -1 si la case ne dit pas cela
function serAge_(mails, marque) { return String(mails).indexOf(marque) === 0 ? maintenant_() - (Number(String(mails).slice(marque.length)) || 0) : -1; }
// Prendre l'envoi d'une série (PDF et mails), SOUS VERROU : un seul traitement à la fois. Rend false si un autre l'a déjà pris,
// ou si la série n'est pas (ou plus) numérotée — annulée entre-temps : rien ne part.
// Un envoi « en cours » depuis plus de 15 minutes a été coupé AVANT le rangement et les mails : il se reprend.
function serPrendreEnvoi_(ref) {
  const verrou = serVerrou_();
  try {
    const sh = serJournal_(), s = serTrouver_(sh, ref);
    if (!s || s.etat !== SER_ETAT.validee || !(s.mails === SER_MAILS.aEnvoyer || serAge_(s.mails, SER_MAILS.enCours) > SER_COUPE_MS)) return false;
    serEcrire_(sh, s.ligne, { mails: SER_MAILS.enCours + maintenant_() });
    SpreadsheetApp.flush();
    return true;
  } finally { verrou.releaseLock(); }
}
function serNoter_(ref, valeurs) {
  const sh = serJournal_(), s = serTrouver_(sh, ref);
  if (s) serEcrire_(sh, s.ligne, valeurs);
}
// Un envoi a échoué AVANT tout mail : il sera retenté (par le téléphone, ou par le passage de 10 minutes), SER_ESSAIS_MAX fois
// au plus. Ensuite « à vérifier » : plus rien n'est retenté, Franck est prévenu, les données restent dans Drive.
function serEchec_(ref, err) {
  try {
    const sh = serJournal_(), s = serTrouver_(sh, ref);
    if (!s || s.etat !== SER_ETAT.validee) return;
    const essais = s.essais + 1;
    if (essais < SER_ESSAIS_MAX) { serEcrire_(sh, s.ligne, { essais: essais, mails: SER_MAILS.aEnvoyer }); return; }
    serEcrire_(sh, s.ligne, { essais: essais, mails: SER_MAILS.aVerifier });
    alerte_('La fiche de fabrication de la série ' + s.numero + ' (chantier « ' + s.chantier.slice(0, 80) + ' ») n’a pas pu être envoyée après '
      + essais + ' essais (' + String(err && err.message).slice(0, 200) + '). Plus rien n’est retenté. Ses données sont gardées dans Drive (dossier « ' + SER_DOSSIER + ' »). '
      + 'Pour relancer l’envoi : dans l’onglet « ' + SHEET_SERIES_JOURNAL + ' », sur la ligne de cette fiche, écrivez « ' + SER_MAILS.aEnvoyer + ' » dans la colonne « Mails » '
      + 'et videz la colonne « Essais d’envoi ».', 'series');
  } catch (e) { console.error('serEchec_ :', e.message); }
}
// Garder les données d'une fiche dans Drive (dossier SER_DOSSIER/<référence>), le temps de son envoi ; le dossier n'est noté
// dans le journal qu'UNE FOIS le fichier écrit : « dossier noté » veut dire « données à l'abri ». Rend le dossier.
function serGarder_(ref, brut) {
  const dossier = trouverOuCreerSousDossier(trouverOuCreerSousDossier(DriveApp.getFolderById(driveRootId_()), SER_DOSSIER), ref);
  const it = dossier.getFilesByName(SER_FICHIER_DONNEES);
  while (it.hasNext()) it.next().setTrashed(true);
  dossier.createFile(Utilities.newBlob(JSON.stringify(brut), 'application/json', SER_FICHIER_DONNEES));
  serNoter_(ref, { dossier: dossier.getId() });
  SpreadsheetApp.flush();
  return dossier;
}
function serJeter_(idDossier) { if (idDossier) { try { DriveApp.getFolderById(idDossier).setTrashed(true); } catch (e) {} } }   // corbeille : récupérable 30 jours

// ── LA FICHE DE FABRICATION, réglage allumé (appelée par traiterFicheFabrication) ──
// Tout compte actif : le numéro tout de suite, par le MÊME chemin pour un poseur et pour un conducteur.
function serTraiterFiche_(data, brut, contexte) {
  contexte = contexte || {};
  // Une ancienne page (sans numéro de fiche) : une référence est créée ici
  const ref = contexte.id ? String(contexte.id) : 'anc-' + Utilities.getUuid();
  const compte = contexte.compte || null, bureau = serConducteur_(compte);
  // Une fiche déjà dans le journal (nouvel essai du téléphone) suit SA ligne, même si le compte a changé depuis
  const connue = contexte.id ? serTrouver_(serJournal_(), ref) : null;
  if (!connue && !serCompteActif_(compte)) return serSansCompte_(data, brut, contexte);
  const type = serTypeConnu_(brut.typeSerie) || serDeduireType_(brut);
  const nbBlocs = (Array.isArray(brut.blocs) ? brut.blocs : []).length, nbPhotos = (Array.isArray(brut.photosBase64) ? brut.photosBase64 : []).length;
  const infos = { chantier: String(brut.chantier || '').slice(0, 120), type: type, semaine: serSemaineDuDelai_(brut.delai, serAujourdhui_()),
    demandeePar: contexte.auteurId || 'sans compte', auteur: String(contexte.auteurNom && contexte.auteurId ? contexte.auteurNom : (brut.auteur || 'sans compte')).slice(0, 80),
    resume: ('Délai : ' + String(brut.delai || '—') + (brut.delaiPrecision ? ' (' + String(brut.delaiPrecision) + ')' : '') + ' — ' + nbBlocs + ' bloc(s), ' + nbPhotos + ' photo(s)'
      + (brut.zone ? ' — Zone : ' + String(brut.zone) : '')).slice(0, 300),
    precision: brut.zone, plafond: !bureau };
  brut.typeSerie = type; data.typeSerie = esc_(type);
  // Lot 17 : le temps prévu (facultatif), un nombre d'heures ou rien. Il n'est pris QUE d'un conducteur, d'un admin ou (v11.9,
  // réponse de Franck du 10/12/2026) d'un compte au rôle Atelier : le champ est caché aux autres comptes, et on ne fait jamais
  // confiance au téléphone. Une fiche renvoyée garde celui de son journal.
  const donneLeTemps = bureau || (!!compte && compte.role === 'Atelier');
  const heures = connue ? connue.heuresFiche : (donneLeTemps ? serNombre_(brut.tempsPrevu, SER_HEURES_MAX) : '');
  if (heures === '') { delete brut.tempsPrevu; delete data.tempsPrevu; }
  else { brut.tempsPrevu = String(heures).replace('.', ','); data.tempsPrevu = brut.tempsPrevu; }
  // … et les quantités d'huisseries par épaisseur (« 8x75 + 4x98 »), lues dans les blocs : pour tout le monde
  infos.heuresFiche = heures; infos.quantites = serQuantitesFiche_(brut);
  let s = serInscrire_(ref, infos, 'fiche').serie;
  if (s.etat === SER_ETAT.annulee) { const e = new Error('Cette fiche a été annulée' + (s.motif ? ' (' + s.motif + ')' : '') + '.'); e.refusDefinitif = true; throw e; }
  // Un reste d'avant la v11.8 (copie TEST) : la fiche avait été reçue « à valider ». Elle n'a pas de numéro ; on le dit, sans rien refaire.
  if (s.etat !== SER_ETAT.validee) { contexte.message = 'Cette fiche avait été reçue « à valider », avant le changement de règle : elle n’a pas de numéro de série. Voyez avec votre conducteur.'; return; }
  // Le numéro du serveur, jamais celui du téléphone
  brut.serie = s.numero; data.serie = esc_(s.numero);
  contexte.serie = s.numero;
  // Un nouvel essai du téléphone (réponse perdue, traitement coupé) : on dit ce qui est VRAI, sans rien doubler
  const occupe = () => { const e = new Error('Série ' + s.numero + ' : envoi en cours, nouvel essai automatique'); e.occupe = true; return e; };
  if (s.mails === SER_MAILS.partis) { contexte.message = 'Série ' + s.numero + ' : fiche enregistrée.'; return; }
  if (serAge_(s.mails, SER_MAILS.enMails) > SER_COUPE_MS) { serCoupe_(s); s.mails = SER_MAILS.aVerifier; }
  if (s.mails === SER_MAILS.aVerifier) { contexte.message = 'Série ' + s.numero + ' : fiche reçue. Son envoi est à vérifier par le bureau (il est prévenu).'; return; }
  if (serAge_(s.mails, SER_MAILS.enMails) >= 0 || (serAge_(s.mails, SER_MAILS.enCours) >= 0 && serAge_(s.mails, SER_MAILS.enCours) <= SER_COUPE_MS)) throw occupe();
  // Les données sont mises à l'abri AVANT l'envoi : si Google coupe le traitement, le passage de 10 minutes finit le travail
  if (!s.dossier) { serGarder_(ref, brut); s = serTrouver_(serJournal_(), ref) || s; }
  if (!serEnvoyer_(s, data, brut, contexte)) throw occupe();
  serJeter_(s.dossier);
  try { serRegistreSynchroniser_(ref); } catch (err) { console.error('Registre des séries :', err.message); }
  contexte.message = 'Série ' + s.numero + ' : fiche enregistrée.';
}
// Une fiche SANS compte actif (compte désactivé, téléphone pas connecté pendant la transition) : JAMAIS de numéro (un numéro
// engage l'atelier). Elle part comme avant les séries — au chef d'atelier et au conducteur choisi, sans numéro, sans type ni
// temps prévu — et le bureau est prévenu : s'il faut la fabriquer, un conducteur crée la série (« Nouvelle série »).
function serSansCompte_(data, brut, contexte) {
  ['typeSerie', 'tempsPrevu'].forEach(k => { delete brut[k]; delete data[k]; });
  brut.serie = ''; data.serie = '';
  fabEnregistrerEtEnvoyer_(data, brut);
  contexte.message = 'Fiche envoyée SANS numéro de série (compte désactivé ou téléphone non connecté) : le bureau est prévenu.';
  contexte.note = 'sans compte actif : partie sans numéro de série';
  alerte_('Une fiche de fabrication (chantier « ' + String(brut.chantier || '—').slice(0, 80) + ' », rédigée par « ' + String(brut.auteur || '—').slice(0, 60)
    + ' ») est arrivée sans compte actif (' + (contexte.auteurId ? 'compte « ' + contexte.auteurId + ' » désactivé' : 'téléphone non connecté') + '). Aucun numéro de série ne lui a été donné : '
    + 'elle est partie comme avant les séries, au chef d’atelier et au conducteur choisi sur la fiche. Si elle doit être fabriquée : dans l’appli, « Séries d’atelier » → '
    + '« Nouvelle série », puis reportez le numéro sur la fiche.', 'seriessanscompte');
}
// Le PDF, son rangement, les mails, la ligne de l'onglet Fabrication : UNE fois par série (pris sous verrou).
// Tant que le PDF se fabrique, rien n'est parti : une panne (ou une coupure) rend la main, l'envoi sera refait. Dès que le PDF
// est prêt (rangement dans Drive, puis mails), plus rien n'est refait : coupé là, la série passe « à vérifier ».
// contexte (facultatif) : celui de la fiche en cours ; sa « note » finit dans le détail de l'onglet Envois.
function serEnvoyer_(s, data, brut, contexte) {
  if (!serPrendreEnvoi_(s.ref)) return false;
  try {
    const d = serDestinataires_(brut, s.demandeePar);
    // La fiche d'un compte qui n'est ni conducteur ni admin : le mail dit au conducteur du chantier que c'est SA copie, à vérifier
    const mention = d.duBureau ? '' : 'Fiche envoyée par ' + (s.auteur || 'un compte de l’appli') + ' : son numéro de série a été donné automatiquement. '
      + 'Conducteur du chantier : merci de la vérifier (pour l’annuler : « Séries d’atelier » dans l’appli).'
      + (d.atelier ? ' Le chef d’atelier reçoit aussi ce mail.' : ' L’atelier ne reçoit pas ce mail : c’est à vous de lui transmettre la fiche.')
      + (d.sansConducteur ? ' Le conducteur de ce chantier n’a pas d’adresse connue : cette copie est envoyée à l’administrateur.' : '');
    if (d.sansConducteur) {
      console.log('Série ' + s.numero + ' : conducteur du chantier sans adresse connue, copie envoyée à l’administrateur');
      if (contexte) contexte.note = 'conducteur du chantier sans adresse connue : copie envoyée à l’administrateur';
    }
    const fichier = fabEnregistrerEtEnvoyer_(data, brut, { adresses: d.adresses, mention: mention,
      avantRangement: () => { serNoter_(s.ref, { mails: SER_MAILS.enMails + maintenant_() }); SpreadsheetApp.flush(); } });
    serNoter_(s.ref, { pdf: fichier ? fichier.getId() : '', mails: SER_MAILS.partis, registre: SER_REG.aEcrire });
    return true;
  } catch (err) {
    if (mailsPartis_()) {
      serNoter_(s.ref, { mails: SER_MAILS.aVerifier });
      alerte_('La fiche de fabrication de la série ' + s.numero + ' (chantier « ' + s.chantier.slice(0, 80) + ' ») est partie EN PARTIE (' + String(err && err.message).slice(0, 200)
        + '). Rien n’est renvoyé (les premiers destinataires l’ont reçue) : voir le Journal des mails et l’onglet « ' + SHEET_SERIES_JOURNAL + ' ».', 'series');
    } else serEchec_(s.ref, err);
    throw err;
  }
}
// Un envoi coupé par Google APRÈS la fabrication du PDF (rangement, mails) : rien n'est refait, Franck vérifie
function serCoupe_(s) {
  serNoter_(s.ref, { mails: SER_MAILS.aVerifier });
  alerte_('La fiche de fabrication de la série ' + (s.numero || s.ref) + ' (chantier « ' + s.chantier.slice(0, 80) + ' ») a été coupée pendant son envoi. '
    + 'Rien n’a été refait (pour ne rien doubler). À vérifier : le PDF est-il rangé dans Drive, le mail est-il parti ? Voir l’onglet « ' + SHEET_SERIES_JOURNAL + ' ».', 'series');
}
function serFichier_(idDossier, nom) {
  const it = DriveApp.getFolderById(idDossier).getFilesByName(nom);
  while (it.hasNext()) { const f = it.next(); if (!f.isTrashed()) return f; }
  return null;
}
// Finir une série dont la fiche n'est pas partie (envoi coupé ou en panne) : relire ses données gardées dans Drive, y porter
// le numéro, envoyer, écrire le registre. Sert au passage de 10 minutes.
function serFinir_(ref) {
  const s = serTrouver_(serJournal_(), ref);
  if (!s || s.etat !== SER_ETAT.validee) return 'rien à faire';
  const aFaire = s.origine !== SER_ORIGINE.bureau && (s.mails === SER_MAILS.aEnvoyer || serAge_(s.mails, SER_MAILS.enCours) > SER_COUPE_MS);
  if (aFaire && s.dossier) {   // sans dossier : les données ne sont pas arrivées jusqu'à Drive, le téléphone renverra la fiche
    let fichier = null;
    try { fichier = serFichier_(s.dossier, SER_FICHIER_DONNEES); } catch (e) { fichier = null; }
    if (!fichier) {
      const err = new Error('les données de la fiche sont introuvables dans Drive (série ' + s.numero + ')');
      serEchec_(ref, err);
      throw err;
    }
    const brut = JSON.parse(fichier.getBlob().getDataAsString());
    brut.serie = s.numero;
    const propre = RAPPORT_ === null;
    if (propre) RAPPORT_ = {};
    try {
      if (serEnvoyer_(s, preparerDonnees_(brut), brut, null)) serJeter_(s.dossier);
    } finally { if (propre) RAPPORT_ = null; }
  }
  serRegistreSynchroniser_(ref);
  return 'fait';
}

// ── ANNULER une série (action « serieAnnuler ») : un conducteur ou un admin, avec un motif. Le numéro n'est jamais redonné ;
// le motif est écrit dans le registre et montré à la personne qui avait envoyé la fiche. Sert aussi aux restes d'avant la
// v11.8 (fiches « à valider », sans numéro).
function serAnnuler_(compte, corps) {
  const refus = (code, message) => avecJeton_({ ok: false, code: code, message: message }, compte);
  if (!seriesAllume_()) return refus('INDISPONIBLE', 'Les séries d’atelier ne sont pas en service.');
  if (!serConducteur_(compte)) return refus('INTERDIT', 'Seul un conducteur annule une série.');
  const ref = String(corps.ref || ''), motif = String(corps.motif || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (!idValide_(ref) && !/^anc-[0-9a-f-]{36}$/.test(ref)) return refus('DONNEES_INVALIDES', 'Série inconnue');
  if (!motif) return refus('DONNEES_INVALIDES', 'Écrivez le motif de l’annulation (il est noté dans le registre).');
  // Une série notée « faite » dans le registre du planning ne s'annule plus (relecture du 10/12/2026) : son PDF et son état
  // restent. Registre illisible : rien n'est empêché (l'annulation est rattrapée au passage suivant, comme avant).
  let faite = false;
  try { faite = serRegistreEtat_(ref) === SER_ETAT_REGISTRE.faite; } catch (err) { faite = false; }
  if (faite) return refus('REFUS', 'Cette série est notée « faite » dans le planning : elle ne s’annule plus. Si c’est une erreur, corrigez d’abord son état dans l’onglet SÉRIES du planning.');
  let s, deja = false;
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(15000)) return refus('SERVEUR_OCCUPE', 'Serveur occupé : réessayez dans un instant.');
  try {
    const sh = serJournal_();
    s = serTrouver_(sh, ref);
    if (!s) return refus('INTROUVABLE', 'Cette série n’est plus dans la liste : actualisez la page.');
    deja = s.etat === SER_ETAT.annulee;
    if (!deja) {
      // Sa fiche est en train de partir (PDF, mails) : on attend la fin de l'envoi, pour ne rien couper en route
      const enCours = serAge_(s.mails, SER_MAILS.enCours), enMails = serAge_(s.mails, SER_MAILS.enMails);
      if ((enCours >= 0 && enCours <= SER_COUPE_MS) || (enMails >= 0 && enMails <= SER_COUPE_MS)) return refus('SERVEUR_OCCUPE', 'La fiche de cette série est en cours d’envoi : réessayez dans quelques minutes.');
      const valeurs = { etat: SER_ETAT.annulee, motif: motif, valideePar: compte.id, valideeLe: new Date(maintenant_()), registre: SER_REG.aEcrire };
      if (s.mails !== SER_MAILS.partis) valeurs.mails = SER_MAILS.sans;   // une fiche pas encore partie ne partira plus
      serEcrire_(sh, s.ligne, valeurs);
      SpreadsheetApp.flush();
    }
  } finally { verrou.releaseLock(); }
  if (!deja) serJeter_(s.dossier);
  try { serRegistreSynchroniser_(ref); } catch (err) { console.error('Registre des séries :', err.message); }
  const quoi = s.numero ? 'Série ' + s.numero : 'Ancienne fiche « à valider »';
  return avecJeton_({ ok: true, code: 'OK', message: deja ? quoi + ' : déjà annulée' + (s.motif ? ' (' + s.motif + ')' : '') + '.'
    : quoi + ' annulée. Pensez à prévenir l’atelier et la personne qui avait envoyé la fiche.', data: { ref: ref, numero: s.numero, deja: deja } }, compte);
}

// ── NOUVELLE SÉRIE depuis le bureau (action « serieNouvelle ») : chantier, type, semaine → le numéro, tout de suite ──
function serNouvelle_(compte, corps) {
  const refus = (code, message) => avecJeton_({ ok: false, code: code, message: message }, compte);
  if (!seriesAllume_()) return refus('INDISPONIBLE', 'Les séries d’atelier ne sont pas en service.');
  if (!serConducteur_(compte)) return refus('INTERDIT', 'Seul un conducteur crée une série.');
  if (!idValide_(corps.id)) return refus('DONNEES_INVALIDES', 'Demande illisible : actualisez la page.');
  const chantier = String(corps.chantier || '').replace(/\s+/g, ' ').trim().slice(0, 120), type = serTypeConnu_(corps.type);
  if (!chantier) return refus('DONNEES_INVALIDES', 'Choisissez le chantier.');
  if (!type) return refus('DONNEES_INVALIDES', 'Choisissez le type de série dans la liste.');
  if (!serLundiDeCode_(corps.semaine)) return refus('DONNEES_INVALIDES', 'Choisissez la semaine souhaitée.');
  let r;
  try { r = serInscrire_(String(corps.id), { chantier: chantier, type: type, semaine: String(corps.semaine).trim(), demandeePar: compte.id, auteur: compte.nom || compte.id, resume: 'Série créée au bureau', precision: corps.precision }, 'bureau'); }
  catch (err) { if (err && err.occupe) return refus('SERVEUR_OCCUPE', 'Serveur occupé : réessayez dans un instant.'); throw err; }
  let registre = true;
  try { serRegistreSynchroniser_(String(corps.id)); } catch (err) { registre = false; console.error('Registre des séries :', err.message); }
  return avecJeton_({ ok: true, code: 'OK', message: 'Série ' + r.serie.numero, data: { numero: r.serie.numero, chantier: r.serie.chantier, type: r.serie.type, semaine: r.serie.semaine,
    precision: r.serie.precision, registre: registre, deja: !r.nouveau } }, compte);
}

// ── LISTES pour l'appli (action « series ») ──
// Un conducteur (ou un admin) : les dernières séries (il peut en annuler une) et, s'il en reste, les anciennes fiches « à
// valider » d'avant la v11.8 ; tout autre compte : ses propres fiches (son numéro ; le motif d'une annulation).
function serLister_(compte) {
  if (!seriesAllume_()) return avecJeton_({ ok: true, code: 'OK', message: 'Séries', data: { allume: false } }, compte);
  const bureau = serConducteur_(compte);
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SERIES_JOURNAL);
  const toutes = sh ? serLignes_(sh).map((r, i) => serObjet_(r, i + 2)) : [];
  const le = v => (serMs_(v) ? texteDate_(serMs_(v)) : '');
  const limite = maintenant_() - 60 * 86400000;
  // v11.11 (demande de Franck du 11/12/2026) : la semaine montrée est le DÉLAI DU REGISTRE (celui du planning, que Franck change
  // dans PRÉVISION ATELIER), pas la semaine demandée sur la fiche. « semaineFiche » n'est rendue que si elle diffère. Registre
  // illisible, ou série sans ligne au registre : la semaine de la fiche, comme avant.
  let delais = null;
  try { delais = serRegistreDelais_(); } catch (err) { console.error('Séries, délais du registre :', err.message); }
  const carte = s => {
    const connu = !!delais && Object.prototype.hasOwnProperty.call(delais, s.ref), delai = connu ? delais[s.ref] : s.semaine;
    return { ref: s.ref, numero: s.numero, chantier: s.chantier, type: s.type, semaine: delai, semaineFiche: connu && delai !== s.semaine ? s.semaine : '', etat: s.etat,
      auteur: s.auteur, le: le(s.demandeeLe), resume: s.resume, motif: s.motif, precision: s.precision, pdf: s.etat === SER_ETAT.validee && !!s.pdf };
  };
  const aujourdhui = serAujourdhui_(), types = serTypes_().types.map(t => t.type);
  return avecJeton_({ ok: true, code: 'OK', message: 'Séries', data: {
    allume: true, conducteur: bureau,
    recentes: bureau ? toutes.filter(s => s.etat !== SER_ETAT.aValider).slice(-30).reverse().map(carte) : [],
    anciennes: bureau ? toutes.filter(s => s.etat === SER_ETAT.aValider).slice(-30).reverse().map(carte) : [],
    miennes: bureau ? [] : toutes.filter(s => s.demandeePar === compte.id && s.origine !== SER_ORIGINE.bureau && serMs_(s.demandeeLe) >= limite).slice(-30).reverse().map(carte),
    types: types, semaines: serSemainesProposees_(aujourdhui), semaine: serCodeSemaine_(aujourdhui) } }, compte);
}
// Pour l'accueil (action « moi ») : { allume, atelier, conducteur } ; éteint ou illisible : { allume: false }.
// « atelier » (la vue « Atelier » des chantiers) vaut toujours vrai quand c'est allumé : la clé est gardée pour les pages déjà
// installées dans les téléphones.
function serPourAccueil_(compte) {
  try {
    if (!seriesAllume_()) return { allume: false };
    return { allume: true, atelier: true, conducteur: serConducteur_(compte) };
  } catch (err) { console.error('serPourAccueil_ :', err.message); return { allume: false }; }
}

// ── LE PDF d'une série, servi au compte connecté (action « seriePdf ») : jamais par un lien Drive ──
// Un conducteur ou un admin, la personne qui a envoyé la fiche, un compte de l'atelier, ou toute personne qui peut ouvrir le
// chantier. Une série annulée (ou une ancienne fiche « à valider ») n'a pas de PDF à ouvrir.
function serPdf_(compte, corps) {
  const refus = (code, message) => avecJeton_({ ok: false, code: code, message: message }, compte);
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SERIES_JOURNAL);
  if (!seriesAllume_() && !(sh && sh.getLastRow() > 1)) return refus('INDISPONIBLE', 'Les séries d’atelier ne sont pas en service.');   // éteint : les PDF des séries déjà données restent ouvrables
  const numero = serNumeroLu_(corps.numero), ref = String(corps.ref || '');   // « b12 » → « B0012 »
  if (!numero && !idValide_(ref) && !/^anc-[0-9a-f-]{36}$/.test(ref)) return refus('DONNEES_INVALIDES', 'Série inconnue');
  const s = sh ? (numero ? serTrouver_(sh, numero, true) : serTrouver_(sh, ref)) : null;
  if (!s || s.etat !== SER_ETAT.validee) return refus('INTROUVABLE', 'Cette série n’a pas (ou plus) de PDF.');
  if (!(serConducteur_(compte) || s.demandeePar === compte.id || compte.role === 'Atelier' || peutLireChantier_(compte, s.chantier))) return refus('INTERDIT', 'Ce document ne fait pas partie de vos chantiers : voyez avec le bureau.');
  let fichier = null;
  try { fichier = s.pdf ? DriveApp.getFileById(s.pdf) : null; } catch (e) { fichier = null; }
  let jete = false;
  try { jete = !!fichier && fichier.isTrashed(); } catch (e) {}
  if (!fichier || jete) return refus('INTROUVABLE', 'Le PDF de cette série n’est pas (ou plus) dans Drive : il est dans le mail reçu à l’envoi de la fiche.');
  const octets = fichier.getBlob().getBytes();
  if (octets.length > SER_PDF_MAX_OCTETS) return refus('TROP_GROS', 'PDF trop lourd pour être ouvert ici (plus de 10 Mo) : il est dans le mail reçu à l’envoi de la fiche.');
  return avecJeton_({ ok: true, code: 'OK', message: 'PDF de la série', data: { nom: fichier.getName(), mime: 'application/pdf', b64: Utilities.base64Encode(octets),
    numero: s.numero } }, compte);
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
  // Garde-fou des colonnes (relecture du 09/12/2026) : une colonne insérée, supprimée ou déplacée dans SÉRIES ferait écrire les
  // séries au mauvais endroit, et en double. Cinq titres repères sont relus ; s'ils ne sont pas à leur place, rien n'est lu ni
  // écrit (comme un planning en panne : la fiche part, la ligne attend, une alerte par jour).
  const titres = sh.getRange(1, 1, 1, SER_C.nb).getValues()[0];
  // v11.12 : « Faite le » est en 15e colonne, ou en 9e (planning 1.11 : échangée avec l'ancienne colonne « Matériaux », jamais
  // remplie). Les deux dispositions sont lues ; le serveur n'écrit dans aucune de ces deux colonnes.
  const neuve = serCle_(titres[8]).indexOf('faite') === 0;
  SER_C.faiteLe = neuve ? 9 : 15; SER_C.materiaux = neuve ? 15 : 9;
  // (relecture du 11/12/2026) un échange arrêté en route (le premier des deux déplacements fait, pas le second) décale d'un cran
  // les colonnes 10 à 15 sans toucher aux repères : il est reconnu à « Matériaux » ou « Faite le » en 10e colonne, et à la
  // nouvelle disposition sans « Matériaux » en 15e. Rien n'est alors lu ni écrit (comme un planning en panne).
  const mat = i => serCle_(titres[i - 1]).indexOf('materiaux') === 0;
  if (mat(10) || serCle_(titres[9]).indexOf('faite') === 0 || (neuve && !mat(15))) throw new Error('garde-fou : dans l’onglet ' + SER_ONGLET_SERIES
    + ', le déplacement de la colonne « Faite le » n’est pas terminé (menu « Vérifier l’atelier » du planning). Rien n’est écrit tant que ce n’est pas fait');
  SER_C_REPERES.forEach(x0 => {
    const x = x0[1] === 'faite' ? [SER_C.faiteLe, x0[1], x0[2]] : x0;
    if (serCle_(titres[x[0] - 1]).indexOf(x[1]) !== 0) throw new Error('garde-fou : dans l’onglet ' + SER_ONGLET_SERIES + ', la colonne ' + x[0] + ' devrait s’appeler « ' + x[2]
      + '… » : une colonne a été ajoutée, retirée ou déplacée. Rien n’est écrit tant que les colonnes ne sont pas remises');
  });
  return { sh: sh, regl: regl };
}
// v11.11 — Les DÉLAIS du registre : { référence de la série : sa semaine souhaitée telle qu'elle est écrite dans le planning
// (« 2026-S51 », ou '' si Franck l'a effacée) }. Lecture seule, une seule lecture. Lève une erreur si le planning ne s'ouvre pas.
function serRegistreDelais_() {
  const sh = serRegistreOuvrir_().sh, n = sh.getLastRow() - 1, o = {};
  if (n < 1) return o;
  const v = sh.getRange(2, 1, n, SER_C.nb).getValues();
  for (let i = 0; i < n; i++) {
    const ref = String(v[i][SER_C.ref - 1]).trim(), brut = v[i][SER_C.semaine - 1];
    if (!ref || Object.prototype.hasOwnProperty.call(o, ref)) continue;
    // une date tapée à la main dans la colonne (rare) : sa semaine ; sinon le texte tel quel
    o[ref] = serMs_(brut) ? serCodeSemaine_(Utilities.formatDate(new Date(serMs_(brut)), 'Europe/Paris', 'yyyy-MM-dd')) : String(brut === null || brut === undefined ? '' : brut).trim().slice(0, 20);
  }
  return o;
}
// L'état écrit dans le registre pour une série (texte en minuscules, '' si sa ligne n'y est pas). Lecture seule.
function serRegistreEtat_(ref) {
  const sh = serRegistreOuvrir_().sh, n = sh.getLastRow() - 1;
  if (n < 1) return '';
  const v = sh.getRange(2, 1, n, SER_C.nb).getValues();
  for (let i = 0; i < n; i++) if (String(v[i][SER_C.ref - 1]).trim() === String(ref)) return serNet_(v[i][SER_C.etat - 1]);
  return '';
}
// Lot 17 : l'onglet SÉRIES a-t-il les deux colonnes de la prévision (19 et 20), avec leurs titres ? Dans le doute : non.
function serRegistreAPrevision_(sh) {
  try {
    if (sh.getMaxColumns() < SER_P.quantites) return false;
    const titres = sh.getRange(1, SER_P.heuresFiche, 1, 2).getValues()[0];
    return serCle_(titres[0]).indexOf(SER_P_TITRES.heuresFiche) === 0 && serCle_(titres[1]).indexOf(SER_P_TITRES.quantites) === 0;
  } catch (err) { console.error('colonnes de la prévision :', err.message); return false; }
}
// v11.9 : l'onglet a-t-il la colonne « Précision » (26e, posée par « Installer les séries d'atelier » du planning 1.7) ?
function serRegistreAPrecision_(sh) {
  try { return sh.getMaxColumns() >= SER_P.precision && serCle_(sh.getRange(1, SER_P.precision).getValue()).indexOf(SER_P_TITRES.precision) === 0; }
  catch (err) { console.error('colonne de la précision :', err.message); return false; }
}
// Écrire (ou mettre à jour) la ligne d'une série dans le registre. La ligne est retrouvée par sa référence, puis relue.
// Jamais déplacée, jamais supprimée. L'appli n'écrit l'état que pour une ligne neuve ou une ligne encore « à valider » (reste
// d'avant la v11.8) ; et « annulée », quand un conducteur annule la série dans l'appli, sur toute ligne qui n'est pas « faite »
// (le même geste que choisir « annulée » à la main dans le registre). Les autres états sont ceux du planning : jamais touchés.
// La semaine souhaitée : écrite à la création de la ligne seulement (v11.10).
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
  const remarque = s.etat === SER_ETAT.annulee ? 'Annulée : ' + s.motif : '';
  const voulu = {};
  voulu[SER_C.numero] = s.numero; voulu[SER_C.chantier] = s.chantier; voulu[SER_C.type] = s.type; voulu[SER_C.semaine] = s.semaine;
  voulu[SER_C.pdf] = pdf; voulu[SER_C.demandee] = s.auteur || nomDe(s.demandeePar); voulu[SER_C.validee] = s.valideePar ? nomDe(s.valideePar) : '';
  let ligne = chercher();
  if (!ligne) {
    const l = new Array(SER_C.nb).fill('');
    Object.keys(voulu).forEach(c => { l[Number(c) - 1] = voulu[c]; });
    l[SER_C.etat - 1] = etat; l[SER_C.remarque - 1] = remarque; l[SER_C.ref - 1] = s.ref;
    // Lot 17 : les heures de la fiche et les quantités, si l'onglet a ces deux colonnes (un planning d'avant le lot 17 : ligne de 18 cases)
    const avecPrecision = !!s.precision && serRegistreAPrecision_(sh);
    if ((s.heuresFiche !== '' && s.heuresFiche !== undefined) || (s.quantites !== '' && s.quantites !== undefined) || avecPrecision) {
      const aPrevision = serRegistreAPrevision_(sh);
      if (aPrevision || avecPrecision) { l.push(aPrevision && s.heuresFiche !== undefined ? s.heuresFiche : ''); l.push(aPrevision && s.quantites !== undefined ? s.quantites : ''); }
      // v11.9 : la précision, en 26e colonne (les colonnes 21 à 25, celles du planning, restent vides)
      if (avecPrecision) { while (l.length < SER_P.precision - 1) l.push(''); l.push(s.precision); }
    }
    sh.appendRow(l.map(cellule_));
    ligne = chercher();
    if (!ligne) throw new Error('la ligne de la série n’a pas pu être écrite dans le registre');
  } else {
    let r = sh.getRange(ligne, 1, 1, SER_C.nb).getValues()[0];
    if (String(r[SER_C.ref - 1]).trim() !== s.ref) {   // la ligne a bougé entre la recherche et la lecture (un tri) : on la recherche une fois
      ligne = chercher();
      r = ligne ? sh.getRange(ligne, 1, 1, SER_C.nb).getValues()[0] : [];
      if (!ligne || String(r[SER_C.ref - 1]).trim() !== s.ref) throw new Error('le registre bouge pendant l’écriture : nouvel essai au prochain passage');
    }
    const ecrire = (col, v) => { if (String(r[col - 1]) !== String(v)) sh.getRange(ligne, col).setValue(cellule_(v)); };
    // v11.10 : la SEMAINE SOUHAITÉE n'est écrite qu'à la création de la ligne. Ensuite elle appartient au planning : un délai
    // tapé (ou effacé) dans PRÉVISION ATELIER ou dans SÉRIES n'est plus jamais remplacé par celui de la fiche.
    Object.keys(voulu).forEach(c => { if (Number(c) !== SER_C.semaine) ecrire(Number(c), voulu[c]); });
    const etatLu = serNet_(r[SER_C.etat - 1]);
    if (!etatLu || etatLu === SER_ETAT_REGISTRE.aValider
      || (s.etat === SER_ETAT.annulee && etatLu !== SER_ETAT_REGISTRE.faite && etatLu !== SER_ETAT_REGISTRE.annulee)) ecrire(SER_C.etat, etat);
    // Le motif d'une annulation : dans la case vide, ou À LA SUITE de ce que le bureau y a écrit (jamais à la place)
    const remarqueLue = String(r[SER_C.remarque - 1]).trim();
    if (remarque && !remarqueLue) ecrire(SER_C.remarque, remarque);
    else if (remarque && remarqueLue.indexOf(remarque) < 0) ecrire(SER_C.remarque, remarqueLue + ' — ' + remarque);
    // Lot 17 : sur une ligne qui existe déjà, les heures de la fiche et les quantités vont dans une case VIDE, ou dans une case
    // qui porte encore ce que l'appli y avait écrit (colonne « Prévision écrite au registre » du journal). Une case tapée ou
    // corrigée à la main dans le registre n'est JAMAIS remplacée.
    if (serRegistreAPrevision_(sh)) {
      const lues = sh.getRange(ligne, SER_P.heuresFiche, 1, 2).getValues()[0], ecrits = serPrevisionEcrite_(s.prevision);
      [[SER_P.heuresFiche, s.heuresFiche], [SER_P.quantites, s.quantites]].forEach((x, i) => {
        const lu = String(lues[i]).trim(), voulu = x[1] === undefined ? '' : String(x[1]);
        if (lu === voulu) return;
        if (lu === '' || (ecrits && lu === ecrits[i])) sh.getRange(ligne, x[0]).setValue(cellule_(x[1] === undefined ? '' : x[1]));
      });
    }
    // v11.9 : la précision, seulement dans une case VIDE (ce qui a été tapé ou corrigé dans le registre n'est jamais remplacé)
    if (s.precision && serRegistreAPrecision_(sh)) {
      const casePrecision = sh.getRange(ligne, SER_P.precision);
      if (String(casePrecision.getValue()).trim() === '') casePrecision.setValue(cellule_(s.precision));
    }
    // Relu : quelqu'un a pu trier le registre pendant l'écriture
    if (String(sh.getRange(ligne, SER_C.ref).getValue()).trim() !== s.ref) {
      alerte_('Le registre des séries (onglet ' + SER_ONGLET_SERIES + ' du planning) a bougé pendant que l’appli y écrivait la série ' + (s.numero || s.ref)
        + ' (un tri ?). Vérifiez les lignes ' + ligne + ' et voisines : le numéro, le chantier et le type doivent aller ensemble. Le journal de l’appli (onglet « '
        + SHEET_SERIES_JOURNAL + ' ») fait foi.', 'seriesregistre');
      throw new Error('le registre a bougé pendant l’écriture');
    }
  }
  // Le « dernier numéro donné » de RÉGLAGES ATELIER (case C6, face à la lettre en A6) : un compteur AFFICHÉ, que l'appli fait
  // monter (0 au départ, puis 1, 2…). Le journal de l'appli fait foi : une case C6 changée à la main ne change pas la suite.
  if (s.numero && Number(s.rang) > 0) try {
    const c = o.regl.getRange(SER_R.lig1, SER_R.colDernier);
    if (Number(s.rang) > (Number(c.getValue()) || 0)) c.setValue(Number(s.rang));
  } catch (err) { console.error('dernier numéro :', err.message); }
}
// Mettre le registre à jour pour UNE série, d'après le journal ; la marque « écrit » n'est posée que si tout a réussi.
// SOUS VERROU : deux traitements en même temps (le téléphone et le passage de 10 minutes) n'écrivent jamais deux lignes
// pour la même série. Le journal est relu sous le verrou : c'est son dernier état qui est écrit.
function serRegistreSynchroniser_(ref, o) {
  const verrou = serVerrou_();
  try {
    const sh = serJournal_(), s = serTrouver_(sh, ref);
    if (!s) return false;
    serRegistreEcrire_(s, o);
    serEcrire_(sh, s.ligne, { registre: SER_REG.ecrit, prevision: serPrevisionTexte_(s) });
    return true;
  } finally { verrou.releaseLock(); }
}

// ══════════════════════════════════════════════════════════
// v11.12 — LES SÉRIES TAPÉES DANS LE PLANNING (onglet PRÉVISION ATELIER, ligne « ➕ »)
// Le planning écrit une ligne dans SÉRIES avec une référence « PLN-… » et, à la place du numéro, une étiquette « ⏳… ». Il ne
// donne JAMAIS de numéro : c'est ici, par serInscrire_ (sous verrou, une référence = un seul numéro), que le numéro tombe. La
// ligne reçoit ensuite son numéro par serRegistreEcrire_ (la ligne est retrouvée par sa référence ; rien n'est déplacé).
// Une ligne annulée dans le planning avant d'avoir son numéro n'en reçoit pas. Appelée par le passage des 10 minutes et par le
// bouton de la page Séries (conducteur). Rend { numerotees: ['B0012'…], refusees: ['…'], reste, plafond }.
// ══════════════════════════════════════════════════════════
function serNumeroterPlanning_(o) {
  o = o || serRegistreOuvrir_();
  serSignerVersion_(o);
  const sh = o.sh, n = sh.getLastRow() - 1, bilan = { numerotees: [], refusees: [], reste: 0, plafond: false };
  if (n < 1) return bilan;
  const large = Math.min(sh.getMaxColumns(), SER_P.precision), v = sh.getRange(2, 1, n, large).getValues();
  const attente = [];
  v.forEach((r, i) => {
    const ref = String(r[SER_C.ref - 1]).trim(), numero = String(r[SER_C.numero - 1]).trim();
    if (!SER_PLN_REF.test(ref) || numero.indexOf(SER_PLN_ATTENTE) !== 0 || serNet_(r[SER_C.etat - 1]) === SER_ETAT_REGISTRE.annulee) return;
    if (!attente.some(x => x.ref === ref)) attente.push({ r: r, ligne: i + 2, ref: ref });
  });
  if (!attente.length) return bilan;
  const aPrevision = serRegistreAPrevision_(sh), aPrecision = serRegistreAPrecision_(sh);
  let typesRelus = false;
  // (relecture du 11/12/2026) les lignes déjà refusées passent APRÈS les autres : dix refus ne bloquent plus toute la file
  const dejaRefusee = x => String(x.r[SER_C.remarque - 1]).indexOf(SER_PLN_REFUS) >= 0;
  let sautees = 0;
  attente.filter(x => !dejaRefusee(x)).concat(attente.filter(dejaRefusee)).slice(0, SER_PLN_MAX_PASSAGE).forEach(x => {
    if (bilan.plafond) return;
    const chantier = String(x.r[SER_C.chantier - 1]).replace(/\s+/g, ' ').trim().slice(0, 120), typeLu = String(x.r[SER_C.type - 1]).trim();
    let type = serTypeConnu_(typeLu);
    // un type ajouté aujourd'hui dans RÉGLAGES ATELIER : la liste gardée par le serveur est relue (une fois par appel)
    if (!type && typeLu && !typesRelus) { typesRelus = true; try { serRafraichirTypes_(); } catch (err) { console.error('types des séries :', err.message); } type = serTypeConnu_(typeLu); }
    if (!chantier || !type) {
      const raison = SER_PLN_REFUS + (!chantier ? 'le chantier est vide' : 'le type « ' + typeLu.slice(0, 40) + ' » n’est pas dans la liste des types') + '.';
      try { const c = sh.getRange(x.ligne, SER_C.remarque), lu = String(c.getValue()).trim(); if (lu.indexOf(SER_PLN_REFUS) < 0) c.setValue(lu ? lu + ' — ' + raison : raison); } catch (err) { console.error('série du planning refusée :', err.message); }
      bilan.refusees.push(chantier || x.ref);
      return;
    }
    const brut = x.r[SER_C.semaine - 1], semaine = serMs_(brut) ? serCodeSemaine_(Utilities.formatDate(new Date(serMs_(brut)), 'Europe/Paris', 'yyyy-MM-dd')) : String(brut === null || brut === undefined ? '' : brut).trim();
    try {
      // (relecture du 11/12/2026) la ligne est RELUE juste avant de donner le numéro : annulée dans le planning depuis la lecture du
      // début (son « ⏳ » effacé), ou déjà numérotée, elle n'en reçoit pas
      const frais = sh.getRange(x.ligne, 1, 1, SER_C.ref).getValues()[0];
      if (String(frais[SER_C.ref - 1]).trim() !== x.ref || String(frais[SER_C.numero - 1]).trim().indexOf(SER_PLN_ATTENTE) !== 0 || serNet_(frais[SER_C.etat - 1]) === SER_ETAT_REGISTRE.annulee) { sautees++; return; }
      const r = serInscrire_(x.ref, { chantier: chantier, type: type, semaine: serLundiDeCode_(semaine) ? semaine : '', demandeePar: SER_PLN_AUTEUR, auteur: SER_PLN_AUTEUR,
        resume: 'Série tapée dans le planning', precision: aPrecision ? x.r[SER_P.precision - 1] : '', heuresFiche: aPrevision ? x.r[SER_P.heuresFiche - 1] : '',
        quantites: aPrevision ? x.r[SER_P.quantites - 1] : '', maxParJour: SER_PLN_MAX_JOUR }, 'bureau');
      serRegistreSynchroniser_(x.ref, o);
      bilan.numerotees.push(r.serie.numero);
    } catch (err) {
      if (err && err.plafond) { bilan.plafond = true; return; }
      console.error('série du planning ' + x.ref + ' :', err.message);
    }
  });
  bilan.reste = attente.length - bilan.numerotees.length - bilan.refusees.length - sautees;
  if (bilan.plafond) alerte_('Plus de ' + SER_PLN_MAX_JOUR + ' séries tapées dans le planning aujourd’hui : les suivantes recevront leur numéro demain. Si ce n’est pas vous, regardez l’onglet '
    + SER_ONGLET_SERIES + ' du planning (lignes dont le numéro commence par « ' + SER_PLN_ATTENTE + ' »).', 'seriesplanning');
  return bilan;
}
// Le serveur signe sa version dans RÉGLAGES ATELIER (ligne 4 : A = le libellé, B = la version), seulement si elle a changé. Le
// planning attend de la lire avant de changer une colonne de SÉRIES de place. Jamais pendant une simple lecture du registre.
function serSignerVersion_(o) {
  try {
    const c = o.regl.getRange(SER_R.ligServeur, 1, 1, 2), lu = c.getValues()[0];
    if (String(lu[0]).trim() !== SER_R_SERVEUR || String(lu[1]).trim() !== VERSION_API) c.setValues([[SER_R_SERVEUR, VERSION_API]]);
  } catch (err) { console.error('version du serveur dans le planning :', err.message); }
}
// Le bouton « Numéroter les séries tapées dans le planning » de la page Séries (un conducteur) : le même travail, tout de suite
function serNumeroter_(compte) {
  const refus = (code, message) => avecJeton_({ ok: false, code: code, message: message }, compte);
  if (!seriesAllume_()) return refus('INDISPONIBLE', 'Les séries d’atelier ne sont pas en service.');
  if (!serConducteur_(compte)) return refus('INTERDIT', 'Seul un conducteur donne les numéros.');
  let b;
  try { b = serNumeroterPlanning_(); }
  catch (err) {
    if (err && err.occupe) return refus('SERVEUR_OCCUPE', 'Serveur occupé : réessayez dans un instant.');
    console.error('serNumeroter_ :', err.message);
    return refus('PLANNING', 'Le planning ne répond pas pour le moment. Réessayez plus tard.');
  }
  const n = b.numerotees.length;
  const message = (n ? n + ' série' + (n > 1 ? 's' : '') + ' numérotée' + (n > 1 ? 's' : '') + ' : ' + b.numerotees.join(', ') : 'Aucune série n’attend son numéro dans le planning')
    + (b.refusees.length ? '. ' + b.refusees.length + ' refusée(s) : la raison est écrite dans « Remarque », onglet ' + SER_ONGLET_SERIES : '')
    + (b.reste > 0 ? '. Il en reste ' + b.reste + ' : appuyez encore' + (b.plafond ? ' demain (plafond du jour atteint)' : '') : '') + '.';
  return avecJeton_({ ok: true, code: 'OK', message: message, data: { numerotees: b.numerotees, refusees: b.refusees.length, reste: Math.max(0, b.reste) } }, compte);
}

// ══════════════════════════════════════════════════════════
// LE PASSAGE (appelé par traiterComptes toutes les 10 minutes, après qu'il a rendu son verrou). Ne lève jamais d'erreur.
// ══════════════════════════════════════════════════════════
function seriesPassage_() {
  try {
    SERIES_LU_ = null;
    const reglages = serReglages_();
    if (!reglages.lot.ligne) return 'pas installé';
    const allume = seriesAllume_();
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SERIES_JOURNAL);
    // Les restes d'avant la v11.8 (« à valider », sans numéro) ne sont menés nulle part : ils attendent d'être annulés dans l'appli
    const toutes = (sh ? serLignes_(sh).map((r, i) => serObjet_(r, i + 2)) : []).filter(s => s.etat !== SER_ETAT.aValider);
    const maintenant = maintenant_(), bilan = [];
    const enRoute = s => s.mails === SER_MAILS.aEnvoyer || serAge_(s.mails, SER_MAILS.enCours) >= 0 || serAge_(s.mails, SER_MAILS.enMails) >= 0;
    // Éteint : les fiches déjà en route sont menées au bout (envoi, registre) ; sans rien en route, on ne fait rien
    if (!allume) {
      const reste = toutes.filter(s => (s.etat === SER_ETAT.validee && enRoute(s)) || s.registre !== SER_REG.ecrit).length;
      serEtatReglage_(reglages, reglages.lot.valeur === true
        ? 'Case cochée, MAIS le planning n’est pas réglé (propriété ' + PLANIF_PROP_ID + ') : les séries restent ÉTEINTES, les fiches partent comme avant'
        : 'Éteint : les fiches de fabrication partent comme avant (numéro donné à la main)');
      if (!reste) return 'éteint';
    }
    // 1. Un envoi coupé par Google. Avant le rangement du PDF : rien n'est parti, il sera refait (compté comme un essai).
    //    Pendant le rangement ou les mails : rien n'est refait (pour ne rien doubler), Franck vérifie.
    toutes.filter(s => serAge_(s.mails, SER_MAILS.enMails) > SER_COUPE_MS).forEach(s => { serCoupe_(s); s.mails = SER_MAILS.aVerifier; bilan.push('coupé : ' + (s.numero || s.ref)); });
    toutes.filter(s => serAge_(s.mails, SER_MAILS.enCours) > SER_COUPE_MS).forEach(s => {
      serEchec_(s.ref, new Error('traitement coupé par Google pendant la fabrication du PDF'));
      const relu = serTrouver_(sh, s.ref);
      s.mails = relu ? relu.mails : s.mails; s.essais = relu ? relu.essais : s.essais;
      bilan.push('coupé avant l’envoi : ' + (s.numero || s.ref));
    });
    // 2. Une série dont la fiche n'est pas partie (envoi coupé ou en panne) : ses données sont dans Drive, le passage finit le
    //    travail. Deux au plus par passage.
    toutes.filter(s => s.etat === SER_ETAT.validee && s.origine !== SER_ORIGINE.bureau && s.mails === SER_MAILS.aEnvoyer && s.dossier && maintenant - serMs_(s.valideeLe) > 2 * 60 * 1000)
      .slice(0, 2).forEach(s => {
        try { serFinir_(s.ref); s.registre = SER_REG.ecrit; bilan.push('envoyé : ' + s.numero); }   // serFinir_ a écrit le registre
        catch (err) { console.error('seriesPassage_, envoi :', err.message); bilan.push('envoi en échec : ' + s.numero); }
      });
    // 3. Le registre : les lignes pas encore écrites (planning en panne au moment de la fiche). Un seul accès au planning.
    //    Une série dont l'envoi est en cours n'est pas prise : le traitement qui l'envoie écrit sa ligne lui-même.
    const aEcrire = toutes.filter(s => s.registre !== SER_REG.ecrit && serAge_(s.mails, SER_MAILS.enCours) < 0 && serAge_(s.mails, SER_MAILS.enMails) < 0
      && maintenant - Math.max(serMs_(s.demandeeLe), serMs_(s.valideeLe)) > 60 * 1000).slice(0, 15);
    const jour = serAujourdhui_(), quotidien = propriete_(SER_PROP_JOUR) !== jour;
    // v11.12 : allumé, le registre est ouvert à chaque passage (les séries tapées dans le planning y attendent leur numéro)
    if (aEcrire.length || allume) {
      let etat;
      try {
        const o = serRegistreOuvrir_();
        aEcrire.forEach(s => { serRegistreSynchroniser_(s.ref, o); bilan.push('registre : ' + (s.numero || s.ref)); });
        if (allume) {
          const b = serNumeroterPlanning_(o);
          if (b.numerotees.length) bilan.push('planning : ' + b.numerotees.join(', '));
          if (b.refusees.length) bilan.push('planning, refusées : ' + b.refusees.length);
        }
        if (quotidien && allume) bilan.push('types : ' + serRafraichirTypes_());
        etat = 'Allumé : le registre du planning est joignable (vu le ' + texteDate_(maintenant) + ')';
      } catch (err) {
        console.error('seriesPassage_, registre :', err.message);
        etat = 'Allumé, MAIS le registre n’est pas joignable (' + String(err.message).slice(0, 160) + ') : les numéros sont donnés quand même, les lignes seront écrites dès que possible';
        bilan.push('registre en échec');
        // Des lignes attendent depuis plus d'une heure : Franck est prévenu (un mail par jour au plus)
        const vieilles = aEcrire.filter(s => maintenant - Math.max(serMs_(s.demandeeLe), serMs_(s.valideeLe)) > 60 * 60 * 1000);
        if (vieilles.length) alerte_('Le registre des séries (onglet ' + SER_ONGLET_SERIES + ' du planning) n’est pas joignable depuis plus d’une heure : ' + String(err.message).slice(0, 200)
          + '. Les numéros sont donnés quand même et les fiches partent ; ' + vieilles.length + ' ligne(s) attendent d’être écrites dans le registre (elles le seront toutes seules dès qu’il répondra). '
          + 'À vérifier : le planning existe-t-il toujours, les onglets ' + SER_ONGLET_SERIES + ' et ' + SER_ONGLET_REGLAGES + ' ont-ils été renommés ?', 'seriesregistre');
      }
      if (allume) serEtatReglage_(reglages, etat);
    }
    // 4. Une fois par jour, du lundi au vendredi : le rappel des fiches dont l'envoi est « à vérifier » (à Franck seul, un seul mail)
    if (quotidien) {
      PropertiesService.getScriptProperties().setProperty(SER_PROP_JOUR, jour);
      const ouvre = (serDate_(jour).getUTCDay() + 6) % 7 < 5;
      const aVerifier = toutes.filter(s => s.etat === SER_ETAT.validee && s.mails === SER_MAILS.aVerifier && maintenant - Math.max(serMs_(s.demandeeLe), serMs_(s.valideeLe)) < 15 * 86400000);
      if (ouvre && aVerifier.length) alerte_(aVerifier.length + ' fiche(s) de fabrication dont l’envoi est « à vérifier » (onglet « ' + SHEET_SERIES_JOURNAL + ' », colonne « Mails ») :\n'
        + aVerifier.slice(0, 15).map(s => '• ' + (s.numero || s.ref) + ' — ' + s.chantier.slice(0, 60) + ' — ' + s.type).join('\n')
        + '\n\nQuand c’est vérifié : écrivez « ' + SER_MAILS.partis + ' » dans la colonne « Mails » de la ligne (ce rappel s’arrête), ou « ' + SER_MAILS.aEnvoyer
        + ' » en vidant « Essais d’envoi » pour que l’appli renvoie la fiche.', 'seriesrappel');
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
// Commande à lancer dans l'éditeur : relire tout de suite les types et la lettre des séries dans RÉGLAGES ATELIER (sinon : une fois par jour)
function mettreAJourTypesDeSeries() { const r = serRafraichirTypes_(); Logger.log(r); return r; }

// ══════════════════════════════════════════════════════════
// CONTRÔLE (une ligne de verifierConfig) : le réglage, la propriété PLANNING_SHEET_ID et le registre du planning.
// Sans cette propriété, la case a beau être cochée : les séries restent éteintes (constaté sur la copie TEST le 09/12/2026).
// ══════════════════════════════════════════════════════════
// Ce que verifierConfig dit du chef d'atelier (v11.9) : reçoit-il les fiches, et qui est-ce
function serChefTexte_(r) {
  try {
    if (r.chefRecoit.valeur !== true) return ' ; chef d’atelier : il ne reçoit PAS les fiches de fabrication (case « ' + SER_REGLAGE_CHEF_RECOIT + ' » décochée)';
    const chef = serChefAtelier_(), id = String(r.chefCompte.valeur || '').trim();
    if (chef.source === 'compte') return ' ; chef d’atelier : le compte « ' + id + ' » reçoit les fiches de fabrication';
    if (chef.source === 'admin') return ' ; ⚠ chef d’atelier : le compte réglé ne peut pas recevoir les fiches (' + chef.probleme + ') : l’administrateur les reçoit à sa place, l’atelier ne les reçoit pas';
    return ' ; chef d’atelier : ' + (decouperAdresses_(chef.adresses).length ? 'la personne cochée « chef d’atelier » dans l’onglet Contacts reçoit les fiches'
      : '⚠ personne ne reçoit les fiches à l’atelier (aucun compte dans la ligne « ' + SER_REGLAGE_CHEF_COMPTE + ' » de l’onglet Réglages, et personne n’est coché « chef d’atelier » dans Contacts)')
      + (r.chefCompte.ligne ? '' : ' (ligne « ' + SER_REGLAGE_CHEF_COMPTE + ' » absente de l’onglet Réglages : relancer l’installation)');
  } catch (e) { return ' ; chef d’atelier : contrôle impossible (' + String(e && e.message).slice(0, 120) + ')'; }
}
function verifierSeries_() {
  try {
    SERIES_LU_ = null;
    const r = serReglages_(), coche = r.lot.valeur === true;
    const reglage = r.lot.doublon ? 'la ligne du réglage est écrite PLUSIEURS FOIS dans l’onglet Réglages : n’en garder qu’une'
      : !r.lot.ligne ? 'pas installées : lancer installerLot16Test ou installerLot16Production' : coche ? 'case cochée' : 'case décochée : éteint';
    const marque = coche ? '❌ ' : '➖ ';   // tant que la case est décochée, rien ne presse : ce n'est pas une erreur
    const titre = 'Séries d’atelier (' + reglage + ') : ';
    const quoiFaire = 'À faire : éditeur Apps Script de CE projet → ⚙ Paramètres du projet → Propriétés du script → ajouter ' + PLANIF_PROP_ID
      + ' = l’identifiant du Sheet du planning (la même valeur que la propriété PLANNING_ID du projet de publication du planning)';
    if (!String(propriete_(PLANIF_PROP_ID) || '').trim()) return marque + titre + 'la propriété ' + PLANIF_PROP_ID + ' est ABSENTE'
      + (coche ? ' : les séries restent ÉTEINTES malgré la case cochée (aucun numéro automatique, les fiches partent comme avant). ' : ' (à ajouter avant de cocher la case). ') + quoiFaire;
    let sansPrecision = false;
    try { sansPrecision = !serRegistreAPrecision_(serRegistreOuvrir_().sh); }
    catch (e) {
      return marque + titre + 'la propriété ' + PLANIF_PROP_ID + ' est présente, MAIS ' + String(e && e.message).slice(0, 300)
        + '. À vérifier : la valeur est-elle bien l’identifiant du Sheet du planning de CET environnement (' + environnementReel_().env
        + '), ce planning a-t-il ses onglets ' + SER_ONGLET_SERIES + ' et ' + SER_ONGLET_REGLAGES + ', le compte de l’appli peut-il l’ouvrir ?';
    }
    return '✅ ' + titre + 'propriété ' + PLANIF_PROP_ID + ' présente, planning ouvrable, onglets ' + SER_ONGLET_SERIES + ' et ' + SER_ONGLET_REGLAGES
      + ' présents, marqué « ' + environnementReel_().env + ' » comme ce serveur, colonnes du registre à leur place'
      + (sansPrecision ? ' ; ⚠ la colonne « Précision » manque dans l’onglet ' + SER_ONGLET_SERIES + ' du planning : la précision des fiches (bâtiment, étage, zone) n’y est pas écrite. À faire dans le planning (version 1.7) : menu « Installer les séries d’atelier »' : '')
      + serChefTexte_(r);
  } catch (e) { return '❌ Séries d’atelier : contrôle impossible (' + String(e && e.message).slice(0, 200) + ')'; }
}

// ══════════════════════════════════════════════════════════
// INSTALLATION (une fonction par environnement ; relançable sans danger). Tout est livré ÉTEINT.
// ══════════════════════════════════════════════════════════
function etapesLot16_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const ligneDe = nom => { SERIES_LU_ = null; const r = serReglages_(); return nom === SER_REGLAGE_LOT ? r.lot.ligne : r.chefRecoit.ligne; };
  // Les numéros des lignes de l'onglet « Réglages » qui portent ce libellé (0, 1 ou plusieurs)
  const lignesNommees = nom => {
    const sh = ss.getSheetByName(SHEET_REGLAGES), l = [];
    if (sh && sh.getLastRow() >= 2) sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().forEach((r, i) => { if (serNet_(r[0]) === serNet_(nom)) l.push(i + 2); });
    return l;
  };
  const ajouter = (nom, caseACocher, etat) => () => {
    const sh = feuille_(SHEET_REGLAGES, REGLAGES_ENTETES);
    if (lignesNommees(nom).length) throw new Error('l’onglet « ' + SHEET_REGLAGES + ' » contient plusieurs lignes « ' + nom + ' » : n’en garder qu’une');
    const ligne = sh.getLastRow() + 1;
    sh.getRange(ligne, 1).setValue(nom);
    if (caseACocher) sh.getRange(ligne, 2).insertCheckboxes(); else sh.getRange(ligne, 2).setNumberFormat('@').setValue('');
    sh.getRange(ligne, 3).setValue(etat);
    return 'ligne ajoutée';
  };
  const texteChef = 'Décochée : la fiche part au conducteur du chantier (et au conducteur qui l’envoie). Cochée : le chef d’atelier la reçoit aussi';
  const nePlus = 'NE SERT PLUS';
  return [
    { nom: 'Onglet « ' + SHEET_REGLAGES + ' » : ligne « ' + SER_REGLAGE_LOT + ' » (case décochée)', fait: () => !!ligneDe(SER_REGLAGE_LOT), action: ajouter(SER_REGLAGE_LOT, true, 'Éteint') },
    // Une installation d'avant la v11.8 a posé cette ligne sous le libellé « … validées » : il est corrigé, la case garde sa valeur
    { nom: 'Onglet « ' + SHEET_REGLAGES + ' » : ligne « ' + SER_REGLAGE_CHEF_RECOIT + ' » (case décochée)',
      fait: () => !!ligneDe(SER_REGLAGE_CHEF_RECOIT) && !lignesNommees(SER_REGLAGE_CHEF_RECOIT_AVANT).length,
      action: () => {
        const avant = lignesNommees(SER_REGLAGE_CHEF_RECOIT_AVANT);
        if (!avant.length) return ajouter(SER_REGLAGE_CHEF_RECOIT, true, texteChef)();
        if (avant.length > 1 || lignesNommees(SER_REGLAGE_CHEF_RECOIT).length) throw new Error('l’onglet « ' + SHEET_REGLAGES + ' » contient plusieurs lignes « Le chef d’atelier reçoit… » : n’en garder qu’une');
        const sh = ss.getSheetByName(SHEET_REGLAGES);
        sh.getRange(avant[0], 1).setValue(SER_REGLAGE_CHEF_RECOIT);
        sh.getRange(avant[0], 3).setValue(texteChef);
        return 'ancien libellé corrigé (la case garde sa valeur)';
      } },
    // v11.9 : la ligne du compte du chef d'atelier (une case de texte, vide : la personne cochée dans Contacts)
    { nom: 'Onglet « ' + SHEET_REGLAGES + ' » : ligne « ' + SER_REGLAGE_CHEF_COMPTE + ' » (case vide)', fait: () => lignesNommees(SER_REGLAGE_CHEF_COMPTE).length === 1,
      action: ajouter(SER_REGLAGE_CHEF_COMPTE, false, 'Écrire dans la case B l’identifiant du compte (onglet Utilisateurs) qui tient l’atelier : il reçoit les fiches de fabrication quand la case « '
        + SER_REGLAGE_CHEF_RECOIT + ' » est cochée. Case vide : la personne cochée « chef d’atelier » dans l’onglet Contacts') },
    // … et la ligne « Compte du chef d'atelier qui valide lui-même », qui ne sert plus : elle est marquée, jamais supprimée
    { nom: 'Onglet « ' + SHEET_REGLAGES + ' » : l’ancienne ligne « ' + SER_REGLAGE_CHEF_VALIDE_AVANT + ' », s’il y en a une, est marquée « ' + nePlus + ' »',
      fait: () => { const sh = ss.getSheetByName(SHEET_REGLAGES); return lignesNommees(SER_REGLAGE_CHEF_VALIDE_AVANT).every(l => String(sh.getRange(l, 3).getValue()).indexOf(nePlus) === 0); },
      action: () => {
        const sh = ss.getSheetByName(SHEET_REGLAGES);
        lignesNommees(SER_REGLAGE_CHEF_VALIDE_AVANT).forEach(l => sh.getRange(l, 3).setValue(nePlus + ' : il n’y a plus de validation (une fiche reçoit son numéro tout de suite). Vous pouvez supprimer cette ligne.'));
        return 'ligne marquée';
      } },
    { nom: 'Onglet « ' + SHEET_SERIES_JOURNAL + ' » (le journal des numéros)', fait: () => !!ss.getSheetByName(SHEET_SERIES_JOURNAL), action: () => {
      const sh = serJournal_();
      // Tout au format texte (un chantier « 0501 », une référence « 12e5 » ne deviennent jamais des nombres), sauf les dates et les compteurs
      sh.getRange(2, 1, Math.max(1, sh.getMaxRows() - 1), COL_SJ.nb).setNumberFormat('@');
      [COL_SJ.demandeeLe, COL_SJ.valideeLe].forEach(c => sh.getRange(2, c, Math.max(1, sh.getMaxRows() - 1), 1).setNumberFormat('dd/MM/yyyy HH:mm'));
      [COL_SJ.rang, COL_SJ.essais].forEach(c => sh.getRange(2, c, Math.max(1, sh.getMaxRows() - 1), 1).setNumberFormat('0'));
      return 'onglet créé';
    } },
  ];
}
function installerLot16_(attendu) { return installer_('Lot 16', attendu, etapesLot16_()).texte; }
function installerLot16Test() { return installerLot16_('TEST'); }
function installerLot16Production() { return installerLot16_('PRODUCTION'); }

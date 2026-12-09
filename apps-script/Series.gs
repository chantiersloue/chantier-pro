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
  'Dossier (données de la fiche)', 'Auteur', 'Résumé', 'Semaine de la fiche', 'Essais d’envoi',
  'Heures prévues (fiche de fab)', 'Quantités (fiche de fab)',   // lot 17
  'Prévision écrite au registre (heures|quantités)'];   // 09/12/2026 : ce que l'appli a écrit dans le registre (voir serRegistreEcrire_)
const COL_SJ = { ref: 1, numero: 2, prefixe: 3, rang: 4, chantier: 5, type: 6, semaine: 7, etat: 8, demandeePar: 9, demandeeLe: 10, valideePar: 11,
  valideeLe: 12, pdf: 13, registre: 14, origine: 15, note: 16, motif: 17, mails: 18, dossier: 19, auteur: 20, resume: 21, semaineFiche: 22, essais: 23,
  heuresFiche: 24, quantites: 25, prevision: 26, nb: 26 };
const SER_ETAT = { aValider: 'à valider', validee: 'validée', annulee: 'annulée' };
const SER_REG = { ecrit: 'écrit', aEcrire: 'à écrire' };
// La colonne « Mails » du journal : « à envoyer » → « envoi en cours <heure> » (le PDF se fabrique : RIEN n'est encore parti, tout peut
// être refait) → « envoi des mails <heure> » (le PDF est fait : rangement dans Drive et mails ; coupé ici, rien n'est refait) → « partis ».
const SER_MAILS = { aEnvoyer: 'à envoyer', partis: 'partis', sans: 'sans objet', enCours: 'envoi en cours ', enMails: 'envoi des mails ', aVerifier: 'à vérifier' };
const SER_ORIGINE = { fiche: 'fiche', demande: 'fiche à valider', bureau: 'bureau' };
// Le registre, dans le Sheet « Planning Loué » (mêmes colonnes que planning/Series.gs : un test les compare)
const SER_ONGLET_SERIES = 'SÉRIES';
const SER_ONGLET_REGLAGES = 'RÉGLAGES ATELIER';
const SER_C = { numero: 1, chantier: 2, type: 3, semaine: 4, etat: 5, prevu: 6, operateur: 7, temps: 8, materiaux: 9, cdePortes: 10, cdeVitrage: 11, pdf: 12, demandee: 13, validee: 14, faiteLe: 15, remarque: 16, ref: 17, semaines: 18, nb: 18 };
const SER_R = { ligEnv: 2, colValeur: 2, lig1: 6, max: 60, colPrefixe: 1, colDernier: 3, colType: 5 };   // A6 = la lettre, C6 = le dernier numéro donné ; E = les types (F n'est jamais lue)
const SER_ETAT_REGISTRE = { aValider: 'à valider', aPlanifier: 'à planifier', annulee: 'annulée' };
// Lot 17 — les deux colonnes de la prévision de charge que l'appli écrit dans SÉRIES, à droite des 18 du lot 16 (les mêmes
// numéros que SR_P du planning) : 19 = un NOMBRE d'heures (7,5), 20 = un TEXTE (« 8x75 + 4x98 »). Écrites à la création de la
// ligne ; ensuite seulement dans une case vide (jamais par-dessus ce que le bureau a écrit) ; et seulement si l'onglet a bien
// ces deux colonnes avec leurs titres (SER_P_TITRES : le début attendu, sans accent ni majuscule). Les colonnes 21 à 24 : jamais.
const SER_P = { heuresFiche: 19, quantites: 20 };
// Les titres repères de SÉRIES : [colonne, début attendu (sans accent ni majuscule), comme on le lit]
const SER_C_REPERES = [[2, 'chantier', 'Chantier'], [5, 'etat', 'État'], [15, 'faite', 'Faite le'], [17, 'ref', 'Réf.'], [18, 'semaines', 'Semaines prévues']];
const SER_P_TITRES = { heuresFiche: 'heures prevues', quantites: 'quantites' };
const SER_HEURES_MAX = 9999;                 // un temps prévu au-delà n'est pas pris (faute de frappe)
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
// Les trois lignes : { lot: { ligne, valeur }, chefRecoit, chefValide, sh } ; une ligne absente ou écrite deux fois : { ligne: 0, valeur: '' }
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
function serReglages_() {
  if (SERIES_LU_) return SERIES_LU_;
  const r = { sh: null, lot: { ligne: 0, valeur: '' }, chefRecoit: { ligne: 0, valeur: '' }, chefValide: { ligne: 0, valeur: '' }, planning: false, reste: null };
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
  if (r.lot.valeur === true) r.planning = !!String(propriete_(PLANIF_PROP_ID) || '').trim();
  SERIES_LU_ = r;
  return r;
}
// Vrai seulement si la case de la ligne « Séries d'atelier » est cochée ET si le planning est réglé (sans registre, pas de
// numéro automatique). Une panne de lecture du Sheet remonte (le téléphone réessaie).
function seriesAllume_() { const r = serReglages_(); return r.lot.valeur === true && r.planning; }
// Ce qui reste en route dans le journal : { aValider, aEnvoyer }. Lu une fois par requête.
function serReste_() {
  const r = serReglages_();
  if (r.reste) return r.reste;
  const reste = { aValider: 0, aEnvoyer: 0 };
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SERIES_JOURNAL);
  if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, COL_SJ.mails).getValues().forEach(l => {
    const etat = String(l[COL_SJ.etat - 1]), mails = String(l[COL_SJ.mails - 1]);
    if (etat === SER_ETAT.aValider) reste.aValider++;
    else if (etat === SER_ETAT.validee && mails !== SER_MAILS.partis && mails !== SER_MAILS.sans && mails !== SER_MAILS.aVerifier) reste.aEnvoyer++;
  });
  r.reste = reste;
  return reste;
}
// « En service » : allumé, OU éteint avec encore des fiches à valider. Éteindre le réglage n'abandonne aucune fiche : celles
// qui attendent restent visibles, se valident et s'annulent ; seules les NOUVELLES fiches repartent comme avant.
function serEnService_() { return seriesAllume_() || serReste_().aValider > 0; }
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
// Les quantités TAPÉES par le conducteur à la validation : « 8 X 90 + 6 vitrages » → « 8 x 90 + 6 v » ; illisible : ''
function serQuantitesSaisie_(v) {
  return serQuantitesTexte_(String(v === null || v === undefined ? '' : v).toLowerCase().replace(/[×*]/g, 'x').replace(/ch[aâ]ssis/g, 'ch').replace(/vitrages?/g, 'v').replace(/oculus/g, 'o').replace(/\s+/g, ' ').trim());
}
// Ce que l'appli a écrit en dernier dans les deux cases de prévision du registre : « 7.5|8x90 » → ['7.5', '8x90'] ; jamais écrit : null
function serPrevisionEcrite_(v) {
  const t = String(v === null || v === undefined ? '' : v), i = t.indexOf('|');
  return i < 0 ? null : [t.slice(0, i).trim(), t.slice(i + 1).trim()];
}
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
function serJournal_() { return feuille_(SHEET_SERIES_JOURNAL, SER_J_ENTETES); }
function serLignes_(sh) { return sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, COL_SJ.nb).getValues() : []; }
function serObjet_(r, ligne) {
  const o = { ligne: ligne };
  Object.keys(COL_SJ).forEach(k => { if (k !== 'nb') o[k] = r[COL_SJ[k] - 1]; });
  ['ref', 'numero', 'prefixe', 'chantier', 'type', 'semaine', 'etat', 'demandeePar', 'valideePar', 'pdf', 'registre', 'origine', 'note', 'motif', 'mails', 'dossier', 'auteur', 'resume', 'semaineFiche', 'prevision']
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
// Inscrire une série dans le journal, SOUS VERROU. Une référence déjà connue rend sa ligne telle quelle (jamais un second numéro).
//   mode : 'fiche' (fiche d'un valideur : numéro tout de suite), 'bureau' (« Nouvelle série »), 'demande' (à valider : pas de numéro)
// Rend { serie, nouveau }.
// Lot 17 : un journal créé avant ce lot reçoit les titres de ses deux nouvelles colonnes (rien d'autre n'est touché)
function serJournalCompleter_(sh) {
  try {
    const n = COL_SJ.nb - COL_SJ.heuresFiche + 1, lus = sh.getRange(1, COL_SJ.heuresFiche, 1, n).getValues()[0];
    lus.forEach((x, i) => { if (!String(x).trim()) sh.getRange(1, COL_SJ.heuresFiche + i).setValue(SER_J_ENTETES[COL_SJ.heuresFiche - 1 + i]); });
  } catch (err) { console.error('journal des séries (titres du lot 17) :', err.message); }
}
function serInscrire_(ref, infos, mode) {
  const verrou = serVerrou_();
  try {
    const sh = serJournal_(), deja = serTrouver_(sh, ref);
    if (deja) return { serie: deja, nouveau: false };
    serJournalCompleter_(sh);
    const lignes = serLignes_(sh), maintenant = new Date(maintenant_());
    if (mode === 'demande') {
      const jour = serAujourdhui_(), n = lignes.filter(r => String(r[COL_SJ.demandeePar - 1]) === infos.demandeePar && String(r[COL_SJ.origine - 1]) === SER_ORIGINE.demande
        && serMs_(r[COL_SJ.demandeeLe - 1]) && Utilities.formatDate(r[COL_SJ.demandeeLe - 1], 'Europe/Paris', 'yyyy-MM-dd') === jour).length;
      if (n >= SER_MAX_PAR_JOUR) { const e = new Error('Trop de fiches à valider aujourd’hui pour ce compte (' + SER_MAX_PAR_JOUR + ') : celle-ci reste dans le téléphone. Touchez « Réessayer » demain.'); e.occupe = true; throw e; }
    }
    const l = new Array(COL_SJ.nb).fill('');
    const poser = (k, v) => { l[COL_SJ[k] - 1] = v; };
    poser('ref', ref); poser('chantier', infos.chantier); poser('type', infos.type); poser('semaine', infos.semaine); poser('semaineFiche', infos.semaine);
    poser('demandeePar', infos.demandeePar); poser('demandeeLe', maintenant); poser('auteur', infos.auteur); poser('resume', infos.resume || '');
    poser('registre', SER_REG.aEcrire);
    // lot 17 : ce que la fiche dit pour la prévision de charge (facultatif) ; recopié dans le registre à la création de sa ligne
    poser('heuresFiche', serNombre_(infos.heuresFiche, SER_HEURES_MAX)); poser('quantites', serQuantitesTexte_(infos.quantites));
    if (mode === 'demande') { poser('etat', SER_ETAT.aValider); poser('origine', SER_ORIGINE.demande); poser('mails', SER_MAILS.aEnvoyer); }
    else {
      const prefixe = serPrefixe_(), rang = serProchainRang_(lignes, prefixe);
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
// Depuis combien de temps un envoi est « en cours » (ms), ou -1 si la case ne dit pas cela
function serAge_(mails, marque) { return String(mails).indexOf(marque) === 0 ? maintenant_() - (Number(String(mails).slice(marque.length)) || 0) : -1; }
// Prendre l'envoi d'une série (PDF et mails), SOUS VERROU : un seul traitement à la fois. Rend false si un autre l'a déjà pris.
// Un envoi « en cours » depuis plus de 15 minutes a été coupé AVANT le rangement et les mails : il se reprend.
// etat : l'état que la série doit avoir (l'annonce « à valider » ne prend jamais l'envoi d'une fiche validée entre-temps).
function serPrendreEnvoi_(ref, etat) {
  const verrou = serVerrou_();
  try {
    const sh = serJournal_(), s = serTrouver_(sh, ref);
    if (!s || s.etat !== etat || !(s.mails === SER_MAILS.aEnvoyer || serAge_(s.mails, SER_MAILS.enCours) > SER_COUPE_MS)) return false;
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
// etat (facultatif) : ne rien écrire si la série a changé d'état entre-temps (fiche validée pendant son annonce).
function serEchec_(ref, err, etat) {
  try {
    const sh = serJournal_(), s = serTrouver_(sh, ref);
    if (!s || (etat && s.etat !== etat)) return;
    const essais = s.essais + 1;
    if (essais < SER_ESSAIS_MAX) { serEcrire_(sh, s.ligne, { essais: essais, mails: SER_MAILS.aEnvoyer }); return; }
    serEcrire_(sh, s.ligne, { essais: essais, mails: SER_MAILS.aVerifier });
    alerte_('La fiche de fabrication ' + (s.numero ? 'de la série ' + s.numero : 'à valider') + ' (chantier « ' + s.chantier.slice(0, 80) + ' ») n’a pas pu être envoyée après '
      + essais + ' essais (' + String(err && err.message).slice(0, 200) + '). Plus rien n’est retenté. Ses données sont gardées dans Drive (dossier « ' + SER_DOSSIER + ' »). '
      + 'Pour relancer l’envoi : dans l’onglet « ' + SHEET_SERIES_JOURNAL + ' », sur la ligne de cette fiche, écrivez « ' + SER_MAILS.aEnvoyer + ' » dans la colonne « Mails » '
      + 'et videz la colonne « Essais d’envoi ».', 'series');
  } catch (e) { console.error('serEchec_ :', e.message); }
}
// Garder les données d'une fiche dans Drive (dossier « _FICHES À VALIDER/<référence> ») ; le dossier n'est noté dans le journal
// qu'UNE FOIS le fichier écrit : « dossier noté » veut dire « données à l'abri ». Rend le dossier.
function serGarder_(ref, brut) {
  const dossier = trouverOuCreerSousDossier(serDossier_(true), ref);
  const it = dossier.getFilesByName(SER_FICHIER_DONNEES);
  while (it.hasNext()) it.next().setTrashed(true);
  dossier.createFile(Utilities.newBlob(JSON.stringify(brut), 'application/json', SER_FICHIER_DONNEES));
  serNoter_(ref, { dossier: dossier.getId() });
  SpreadsheetApp.flush();
  return dossier;
}
function serJeter_(idDossier) { if (idDossier) { try { DriveApp.getFolderById(idDossier).setTrashed(true); } catch (e) {} } }   // corbeille : récupérable 30 jours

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
  // Lot 17 : le temps prévu (facultatif) — un nombre d'heures, ou rien ; et les quantités d'huisseries par épaisseur (« 8x75 + 4x98 »)
  const heures = serNombre_(brut.tempsPrevu, SER_HEURES_MAX);
  if (heures === '') { delete brut.tempsPrevu; delete data.tempsPrevu; }
  else { brut.tempsPrevu = String(heures).replace('.', ','); data.tempsPrevu = brut.tempsPrevu; }
  infos.heuresFiche = heures; infos.quantites = serQuantitesFiche_(brut);
  // Validée tout de suite : le compte qui envoie peut valider, et c'est bien lui qui a rangé la fiche (téléphone prêté, ou
  // téléphone qui ne dit pas qui a rangé : à valider)
  const direct = serPeutValider_(compte) && contexte.saisiPar === compte.id;
  if (!direct) return serDemander_(data, brut, contexte, ref, infos);
  let s = serInscrire_(ref, infos, 'fiche').serie;
  if (s.etat === SER_ETAT.annulee) { const e = new Error('Cette fiche a été annulée' + (s.motif ? ' (' + s.motif + ')' : '') + '.'); e.refusDefinitif = true; throw e; }
  // Cette fiche est déjà arrivée « à valider » (compte devenu conducteur entre deux essais) : elle le reste
  if (s.etat === SER_ETAT.aValider) return serDemander_(data, brut, contexte, ref, infos);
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
  if (!serEnvoyer_(s, data, brut, compte.nom || '')) throw occupe();
  serJeter_(s.dossier);
  try { serRegistreSynchroniser_(ref); } catch (err) { console.error('Registre des séries :', err.message); }
  contexte.message = 'Série ' + s.numero + ' : fiche enregistrée.';
}
// Le PDF définitif, son rangement, les mails, la ligne de l'onglet Fabrication : UNE fois par série (pris sous verrou).
// Tant que le PDF se fabrique, rien n'est parti : une panne (ou une coupure) rend la main, l'envoi sera refait. Dès que le PDF
// est prêt (rangement dans Drive, puis mails), plus rien n'est refait : coupé là, la série passe « à vérifier ».
function serEnvoyer_(s, data, brut, nomValideur) {
  if (!serPrendreEnvoi_(s.ref, SER_ETAT.validee)) return false;
  try {
    const fichier = fabEnregistrerEtEnvoyer_(data, brut, { adresses: serDestinataires_(brut, nomValideur),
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
  alerte_('La fiche de fabrication ' + (s.numero ? 'de la série ' + s.numero : 'à valider') + ' (chantier « ' + s.chantier.slice(0, 80) + ' ») a été coupée pendant son envoi. '
    + 'Rien n’a été refait (pour ne rien doubler). À vérifier : le PDF est-il rangé dans Drive, le mail est-il parti ? Voir l’onglet « ' + SHEET_SERIES_JOURNAL + ' ».', 'series');
}
// Une fiche « à valider » : ses données et son PDF provisoire attendent dans Drive ; le conducteur du chantier est prévenu.
function serDemander_(data, brut, contexte, ref, infos) {
  const s = serInscrire_(ref, infos, 'demande').serie;
  // Une fiche renvoyée (réponse perdue, traitement coupé) : on dit ce qui est VRAI
  if (s.etat === SER_ETAT.validee) { contexte.serie = s.numero; contexte.message = 'Cette fiche a déjà été validée : série ' + s.numero + '.'; return; }
  if (s.etat === SER_ETAT.annulee) { const e = new Error('Cette fiche a été annulée par le conducteur' + (s.motif ? ' (' + s.motif + ')' : '') + '.'); e.refusDefinitif = true; throw e; }
  contexte.message = 'Envoyée à votre conducteur pour validation (pas encore de numéro de série).';
  brut.serie = ''; data.serie = '';
  // 1. Les données, à l'abri AVANT tout le reste : une fiche n'est validable que si son dossier est noté dans le journal
  const dossier = s.dossier ? DriveApp.getFolderById(s.dossier) : serGarder_(ref, brut);
  // 2. Déjà annoncée (ou annonce à vérifier par le bureau) : la fiche est dans la liste des conducteurs, rien à refaire
  if (s.mails === SER_MAILS.partis || s.mails === SER_MAILS.aVerifier) return;
  if (serAge_(s.mails, SER_MAILS.enMails) >= 0 || (serAge_(s.mails, SER_MAILS.enCours) >= 0 && serAge_(s.mails, SER_MAILS.enCours) <= SER_COUPE_MS)) {
    const e = new Error('Fiche en cours d’envoi, nouvel essai automatique'); e.occupe = true; throw e;
  }
  // 3. Le PDF provisoire et le mail au conducteur. Un PDF qui ne se fabrique pas n'empêche pas de valider (3 essais, puis Franck est prévenu).
  let blob, pdf;
  try {
    blob = pdfDuModele_(modele_fabrication, Object.assign({}, validerImages_(brut), { aValider: true }), SER_FICHIER_PDF);
    const it = dossier.getFilesByName(SER_FICHIER_PDF);
    while (it.hasNext()) it.next().setTrashed(true);
    pdf = dossier.createFile(blob);
  } catch (err) { serEchec_(ref, err, SER_ETAT.aValider); throw err; }
  if (!serPrendreEnvoi_(ref, SER_ETAT.aValider)) return;   // annonce déjà prise, ou fiche validée pendant la fabrication du PDF provisoire
  // La fin de l'annonce n'est notée que si la fiche est toujours « à valider » et que l'envoi est toujours le nôtre : une
  // fiche validée pendant ces quelques secondes garde son « à envoyer » (son PDF définitif part bien).
  const finAnnonce = valeurs => {
    const verrou = serVerrou_();
    try {
      const sh = serJournal_(), x = serTrouver_(sh, ref);
      if (x && x.etat === SER_ETAT.aValider && serAge_(x.mails, SER_MAILS.enCours) >= 0) serEcrire_(sh, x.ligne, valeurs);
    } finally { verrou.releaseLock(); }
  };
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
    finAnnonce({ mails: SER_MAILS.partis });
  } catch (err) {
    if (mailsPartis_()) { try { finAnnonce({ mails: SER_MAILS.aVerifier }); } catch (e) {} } else serEchec_(ref, err, SER_ETAT.aValider);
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
  if (!serEnService_()) return refus('INDISPONIBLE', 'Les séries d’atelier ne sont pas en service.');
  if (!serPeutValider_(compte)) return refus('INTERDIT', 'Seul un conducteur valide une fiche de fabrication.');
  const ref = String(corps.ref || '');
  if (!idValide_(ref) && !/^anc-[0-9a-f-]{36}$/.test(ref)) return refus('DONNEES_INVALIDES', 'Fiche inconnue');
  let s, numero = '', autre = '';
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(15000)) return refus('SERVEUR_OCCUPE', 'Serveur occupé : réessayez dans un instant.');
  try {
    const sh = serJournal_();
    s = serTrouver_(sh, ref);
    if (!s) return refus('INTROUVABLE', 'Cette fiche n’est plus dans la liste : actualisez la page.');
    if (s.etat === SER_ETAT.annulee) return refus('DEJA_ANNULEE', 'Cette fiche a été annulée' + (s.motif ? ' (' + s.motif + ')' : '') + '.');
    if (s.etat === SER_ETAT.aValider) {
      // Pas de numéro tant que les données de la fiche ne sont pas à l'abri dans Drive (fiche encore en cours de réception)
      let donnees = null;
      try { donnees = s.dossier ? serFichier_(s.dossier, SER_FICHIER_DONNEES) : null; } catch (e) { donnees = null; }
      if (!s.dossier) return refus('PAS_PRETE', 'Cette fiche est encore en cours de réception : réessayez dans quelques minutes.');
      if (!donnees) return refus('DONNEES_PERDUES', 'Les données de cette fiche sont introuvables dans Drive : aucun numéro n’est donné. Annulez-la et demandez à son auteur de la refaire.');
      // Les corrections du conducteur (niveau 1 : l'en-tête et une note). Une valeur illisible garde celle de la fiche.
      const chantier = String(corps.chantier || '').replace(/\s+/g, ' ').trim().slice(0, 120) || s.chantier;
      const type = serTypeConnu_(corps.type) || serTypeConnu_(s.type) || SER_TYPE_SECOURS;
      const semaine = serLundiDeCode_(corps.semaine) ? String(corps.semaine).trim() : s.semaine;
      // Décision de Franck du 09/12/2026 : les heures et les quantités corrigées par le conducteur remplacent celles de la fiche.
      // Un champ absent (page d'avant) ou illisible garde la valeur de la fiche ; un champ vidé l'efface.
      const corrige = (recu, lu, garde) => {
        if (recu === undefined || recu === null) return garde;
        if (String(recu).trim() === '') return '';
        const v = lu(recu);
        return v === '' ? garde : v;
      };
      const heuresFiche = corrige(corps.heures, x => serNombre_(typeof x === 'number' ? x : String(x), SER_HEURES_MAX), s.heuresFiche);
      const quantites = corrige(corps.quantites, serQuantitesSaisie_, s.quantites);
      const prefixe = serPrefixe_(), rang = serProchainRang_(serLignes_(sh), prefixe);
      numero = serNumero_(prefixe, rang);
      // Une série arrivée avant que l'appli note ce qu'elle écrit au registre : ce qu'elle y a écrit à l'arrivée, ce sont les
      // valeurs de la fiche. On le note maintenant, pour que les corrections du conducteur puissent les remplacer.
      const dejaNote = serPrevisionEcrite_(s.prevision) ? null : serPrevisionTexte_(s);
      serEcrire_(sh, s.ligne, { numero: numero, prefixe: prefixe, rang: rang, chantier: chantier, type: type, semaine: semaine, etat: SER_ETAT.validee,
        valideePar: compte.id, valideeLe: new Date(maintenant_()), note: String(corps.note || '').replace(/\r/g, '').trim().slice(0, 500),
        registre: SER_REG.aEcrire, mails: SER_MAILS.aEnvoyer, essais: '', heuresFiche: heuresFiche, quantites: quantites });
      if (dejaNote !== null) serEcrire_(sh, s.ligne, { prevision: dejaNote });
      SpreadsheetApp.flush();
    } else {
      // Déjà validée : le même numéro. Par un AUTRE conducteur : les corrections de celui-ci ne sont pas prises, on le lui dit.
      numero = s.numero;
      if (s.valideePar !== compte.id) { const u = utilisateurs_().parId[s.valideePar]; autre = u && u.nom ? u.nom : (s.valideePar || 'un autre conducteur'); }
    }
  } finally { verrou.releaseLock(); }
  // Le PDF définitif et les mails. S'ils échouent, le passage de 10 minutes les refait : le numéro, lui, est acquis.
  if (!autre) { try { serFinir_(ref, compte.nom || ''); } catch (err) { console.error('serFinir_ :', err.message); } }
  const apres = serTrouver_(serJournal_(), ref) || s, parti = apres.mails === SER_MAILS.partis;
  const suite = autre ? ' : déjà validée par ' + autre + '. Vos corrections ne sont pas prises en compte.'
    : parti ? ' : validée, la fiche est partie.'
    : apres.mails === SER_MAILS.aVerifier ? ' : validée. Son envoi est à vérifier par le bureau (il est prévenu).'
    : ' : validée. Le PDF partira dans quelques minutes.';
  return avecJeton_({ ok: true, code: 'OK', message: 'Série ' + numero + suite, data: { numero: numero, parti: parti, deja: !!autre } }, compte);
}
// Finir une série validée dont la fiche n'est pas partie : relire ses données gardées dans Drive, y porter le numéro (et, pour
// une fiche « à valider », les corrections du conducteur), envoyer, écrire le registre. Sert à la validation, et au passage de
// 10 minutes pour TOUTE fiche restée en route (fiche à valider, ou fiche d'un conducteur coupée pendant son envoi).
function serFinir_(ref, nomValideur) {
  const s = serTrouver_(serJournal_(), ref);
  if (!s || s.etat !== SER_ETAT.validee) return 'rien à faire';
  const aFaire = s.origine !== SER_ORIGINE.bureau && (s.mails === SER_MAILS.aEnvoyer || serAge_(s.mails, SER_MAILS.enCours) > SER_COUPE_MS);
  if (aFaire && (s.dossier || s.origine === SER_ORIGINE.demande)) {   // une fiche de conducteur sans dossier : son téléphone la renverra
    let fichier = null;
    try { fichier = s.dossier ? serFichier_(s.dossier, SER_FICHIER_DONNEES) : null; } catch (e) { fichier = null; }
    if (!fichier) {
      const err = new Error('les données de la fiche sont introuvables dans Drive (série ' + s.numero + ')');
      serEchec_(ref, err);
      throw err;
    }
    const brut = JSON.parse(fichier.getBlob().getDataAsString());
    brut.serie = s.numero;
    if (!nomValideur) { const u = utilisateurs_().parId[s.valideePar]; nomValideur = u ? u.nom : ''; }
    if (s.origine === SER_ORIGINE.demande) {
      // Le délai imprimé suit la semaine si le conducteur l'a changée à la validation
      if (s.semaine && s.semaineFiche && s.semaine !== s.semaineFiche) brut.delai = 'Semaine S' + s.semaine.slice(6);
      brut.chantier = s.chantier; brut.typeSerie = s.type; brut.noteConducteur = s.note;
      // Les heures corrigées par le conducteur à la validation s'impriment (PDF, mail) à la place de celles de la fiche
      if (s.heuresFiche === '' || s.heuresFiche === undefined || s.heuresFiche === null) delete brut.tempsPrevu;
      else brut.tempsPrevu = String(s.heuresFiche).replace('.', ',');
      brut.validePar = nomValideur || s.valideePar;
    }
    const propre = RAPPORT_ === null;
    if (propre) RAPPORT_ = {};
    try {
      if (serEnvoyer_(s, preparerDonnees_(brut), brut, nomValideur)) serJeter_(s.dossier);
    } finally { if (propre) RAPPORT_ = null; }
  }
  serRegistreSynchroniser_(ref);
  return 'fait';
}

// ── ANNULER une demande (action « serieAnnuler ») : un motif, écrit dans le registre ; le poseur est prévenu par Franck ──
function serAnnuler_(compte, corps) {
  const refus = (code, message) => avecJeton_({ ok: false, code: code, message: message }, compte);
  if (!serEnService_()) return refus('INDISPONIBLE', 'Les séries d’atelier ne sont pas en service.');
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
  serJeter_(s.dossier);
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
  if (!serEnService_()) return avecJeton_({ ok: true, code: 'OK', message: 'Séries', data: { allume: false } }, compte);
  const valideur = serPeutValider_(compte), eteint = !seriesAllume_();   // éteint, mais il reste des fiches à valider
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SERIES_JOURNAL);
  const toutes = sh ? serLignes_(sh).map((r, i) => serObjet_(r, i + 2)) : [];
  const le = v => (serMs_(v) ? texteDate_(serMs_(v)) : '');
  const limite = maintenant_() - 60 * 86400000;
  const carte = s => ({ ref: s.ref, numero: s.numero, chantier: s.chantier, type: s.type, semaine: s.semaine, etat: s.etat, auteur: s.auteur, le: le(s.demandeeLe),
    resume: s.resume, motif: s.motif, pdf: s.etat === SER_ETAT.aValider ? !!s.dossier : !!s.pdf, prete: s.etat !== SER_ETAT.aValider || !!s.dossier });
  const aujourdhui = serAujourdhui_(), types = serTypes_().types.map(t => t.type);
  return avecJeton_({ ok: true, code: 'OK', message: 'Séries', data: {
    allume: true, valideur: valideur, eteint: eteint,
    aValider: valideur ? toutes.filter(s => s.etat === SER_ETAT.aValider).map(s => Object.assign(carte(s), { heures: s.heuresFiche, quantites: s.quantites })) : [],
    recentes: valideur ? toutes.filter(s => s.etat === SER_ETAT.validee).slice(-12).reverse().map(carte) : [],
    miennes: toutes.filter(s => s.demandeePar === compte.id && s.origine === SER_ORIGINE.demande && serMs_(s.demandeeLe) >= limite).slice(-30).reverse().map(carte),
    types: types, semaines: serSemainesProposees_(aujourdhui), semaine: serCodeSemaine_(aujourdhui) } }, compte);
}
// Pour l'accueil (action « moi ») : { allume, valideur, aValider (nombre) } ; éteint ou illisible : { allume: false }
function serPourAccueil_(compte) {
  try {
    if (!serEnService_()) return { allume: false };
    const valideur = serPeutValider_(compte);
    // atelier : la vue « Atelier » des chantiers n'existe que si le réglage est vraiment allumé (pas seulement « il reste des fiches à valider »)
    return { allume: true, atelier: seriesAllume_(), valideur: valideur, aValider: valideur ? serReste_().aValider : 0 };
  } catch (err) { console.error('serPourAccueil_ :', err.message); return { allume: false }; }
}

// ── LE PDF d'une série, servi au compte connecté (action « seriePdf ») : jamais par un lien Drive ──
// Fiche à valider : un valideur, ou la personne qui l'a faite. Série validée : un valideur, son auteur, un compte de l'atelier,
// ou toute personne qui peut ouvrir le chantier.
function serPdf_(compte, corps) {
  const refus = (code, message) => avecJeton_({ ok: false, code: code, message: message }, compte);
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SERIES_JOURNAL);
  if (!seriesAllume_() && !(sh && sh.getLastRow() > 1)) return refus('INDISPONIBLE', 'Les séries d’atelier ne sont pas en service.');   // éteint : les PDF des séries déjà données restent ouvrables
  const numero = serNumeroLu_(corps.numero), ref = String(corps.ref || '');   // « b12 » → « B0012 »
  if (!numero && !idValide_(ref) && !/^anc-[0-9a-f-]{36}$/.test(ref)) return refus('DONNEES_INVALIDES', 'Série inconnue');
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
  // Garde-fou des colonnes (relecture du 09/12/2026) : une colonne insérée, supprimée ou déplacée dans SÉRIES ferait écrire les
  // séries au mauvais endroit, et en double. Cinq titres repères sont relus ; s'ils ne sont pas à leur place, rien n'est lu ni
  // écrit (comme un planning en panne : la fiche part, la ligne attend, une alerte par jour).
  const titres = sh.getRange(1, 1, 1, SER_C.nb).getValues()[0];
  SER_C_REPERES.forEach(x => {
    if (serCle_(titres[x[0] - 1]).indexOf(x[1]) !== 0) throw new Error('garde-fou : dans l’onglet ' + SER_ONGLET_SERIES + ', la colonne ' + x[0] + ' devrait s’appeler « ' + x[2]
      + '… » : une colonne a été ajoutée, retirée ou déplacée. Rien n’est écrit tant que les colonnes ne sont pas remises');
  });
  return { sh: sh, regl: regl };
}
// Lot 17 : l'onglet SÉRIES a-t-il les deux colonnes de la prévision (19 et 20), avec leurs titres ? Dans le doute : non.
function serRegistreAPrevision_(sh) {
  try {
    if (sh.getMaxColumns() < SER_P.quantites) return false;
    const titres = sh.getRange(1, SER_P.heuresFiche, 1, 2).getValues()[0];
    return serCle_(titres[0]).indexOf(SER_P_TITRES.heuresFiche) === 0 && serCle_(titres[1]).indexOf(SER_P_TITRES.quantites) === 0;
  } catch (err) { console.error('colonnes de la prévision :', err.message); return false; }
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
    // Lot 17 : les heures de la fiche et les quantités, si l'onglet a ces deux colonnes (un planning d'avant le lot 17 : ligne de 18 cases)
    if ((s.heuresFiche !== '' && s.heuresFiche !== undefined) || (s.quantites !== '' && s.quantites !== undefined)) {
      if (serRegistreAPrevision_(sh)) { l.push(s.heuresFiche === undefined ? '' : s.heuresFiche); l.push(s.quantites === undefined ? '' : s.quantites); }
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
    Object.keys(voulu).forEach(c => ecrire(Number(c), voulu[c]));
    const etatLu = serNet_(r[SER_C.etat - 1]);
    if (!etatLu || etatLu === SER_ETAT_REGISTRE.aValider) ecrire(SER_C.etat, etat);
    if (remarque && !String(r[SER_C.remarque - 1]).trim()) ecrire(SER_C.remarque, remarque);
    // Lot 17 : sur une ligne qui existe déjà, les heures de la fiche et les quantités vont dans une case VIDE, ou dans une case
    // qui porte encore ce que l'appli y avait écrit (colonne « Prévision écrite au registre » du journal) : c'est ainsi que les
    // corrections du conducteur, à la validation, remplacent celles de la fiche (Franck, 09/12/2026). Une case tapée ou corrigée
    // à la main dans le registre n'est JAMAIS remplacée.
    if (serRegistreAPrevision_(sh)) {
      const lues = sh.getRange(ligne, SER_P.heuresFiche, 1, 2).getValues()[0], ecrits = serPrevisionEcrite_(s.prevision);
      [[SER_P.heuresFiche, s.heuresFiche], [SER_P.quantites, s.quantites]].forEach((x, i) => {
        const lu = String(lues[i]).trim(), voulu = x[1] === undefined ? '' : String(x[1]);
        if (lu === voulu) return;
        if (lu === '' || (ecrits && lu === ecrits[i])) sh.getRange(ligne, x[0]).setValue(cellule_(x[1] === undefined ? '' : x[1]));
      });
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
// LE PASSAGE (appelé par traiterComptes toutes les 10 minutes, après qu'il a rendu son verrou). Ne lève jamais d'erreur.
// ══════════════════════════════════════════════════════════
function seriesPassage_() {
  try {
    SERIES_LU_ = null;
    const reglages = serReglages_();
    if (!reglages.lot.ligne) return 'pas installé';
    const allume = seriesAllume_();
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SERIES_JOURNAL);
    const toutes = sh ? serLignes_(sh).map((r, i) => serObjet_(r, i + 2)) : [];
    const maintenant = maintenant_(), bilan = [];
    const enRoute = s => s.mails === SER_MAILS.aEnvoyer || serAge_(s.mails, SER_MAILS.enCours) >= 0 || serAge_(s.mails, SER_MAILS.enMails) >= 0;
    const attente = toutes.filter(s => s.etat === SER_ETAT.aValider);
    // Éteint : les fiches déjà en route sont menées au bout (validation, envoi, registre) ; sans rien en route, on ne fait rien
    if (!allume) {
      const reste = attente.length + toutes.filter(s => (s.etat === SER_ETAT.validee && enRoute(s)) || s.registre !== SER_REG.ecrit).length;
      const texte = reglages.lot.valeur === true
        ? 'Case cochée, MAIS le planning n’est pas réglé (propriété ' + PLANIF_PROP_ID + ') : les séries restent ÉTEINTES, les fiches partent comme avant'
        : 'Éteint : les fiches de fabrication partent comme avant (numéro donné à la main)';
      serEtatReglage_(reglages, texte + (attente.length ? '. ATTENTION : il reste ' + attente.length + ' fiche(s) à valider ou à annuler dans l’appli (« Séries d’atelier »)' : ''));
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
    // 2. Une série validée dont la fiche n'est pas partie (panne à la validation, envoi d'un conducteur coupé) : ses données
    //    sont dans Drive, le passage finit le travail. Deux au plus par passage.
    toutes.filter(s => s.etat === SER_ETAT.validee && s.origine !== SER_ORIGINE.bureau && s.mails === SER_MAILS.aEnvoyer && s.dossier && maintenant - serMs_(s.valideeLe) > 2 * 60 * 1000)
      .slice(0, 2).forEach(s => {
        try { serFinir_(s.ref, ''); s.registre = SER_REG.ecrit; bilan.push('envoyé : ' + s.numero); }   // serFinir_ a écrit le registre
        catch (err) { console.error('seriesPassage_, envoi :', err.message); bilan.push('envoi en échec : ' + s.numero); }
      });
    // 3. Le registre : les lignes pas encore écrites (planning en panne au moment de la fiche). Un seul accès au planning.
    //    Une série dont l'envoi est en cours n'est pas prise : le traitement qui l'envoie écrit sa ligne lui-même.
    const aEcrire = toutes.filter(s => s.registre !== SER_REG.ecrit && serAge_(s.mails, SER_MAILS.enCours) < 0 && serAge_(s.mails, SER_MAILS.enMails) < 0
      && maintenant - Math.max(serMs_(s.demandeeLe), serMs_(s.valideeLe)) > 60 * 1000).slice(0, 15);
    const jour = serAujourdhui_(), quotidien = propriete_(SER_PROP_JOUR) !== jour;
    if (aEcrire.length || (quotidien && allume)) {
      let etat;
      try {
        const o = serRegistreOuvrir_();
        aEcrire.forEach(s => { serRegistreSynchroniser_(s.ref, o); bilan.push('registre : ' + (s.numero || s.ref)); });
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
    // 4. Une fois par jour, du lundi au vendredi : le rappel des fiches qui attendent (à Franck seul, un seul mail pour toutes)
    if (quotidien) {
      PropertiesService.getScriptProperties().setProperty(SER_PROP_JOUR, jour);
      const ouvre = (serDate_(jour).getUTCDay() + 6) % 7 < 5;
      const datees = attente.filter(s => serMs_(s.demandeeLe));
      const vieilles = datees.filter(s => serJoursOuvres_(serMs_(s.demandeeLe), maintenant) >= SER_RAPPEL_JOURS_OUVRES);
      const tresVieilles = datees.filter(s => maintenant - serMs_(s.demandeeLe) > SER_ALERTE_JOURS * 86400000);
      const aVerifier = toutes.filter(s => s.mails === SER_MAILS.aVerifier && maintenant - Math.max(serMs_(s.demandeeLe), serMs_(s.valideeLe)) < 15 * 86400000);
      if (ouvre && tresVieilles.length) alerte_(tresVieilles.length + ' fiche(s) de fabrication attendent une validation depuis plus de ' + SER_ALERTE_JOURS + ' jours. Rien n’est supprimé : '
        + 'validez-les ou annulez-les dans l’appli (« Séries d’atelier »).', 'series60');
      if (ouvre && (vieilles.length || aVerifier.length)) alerte_(
        (vieilles.length ? vieilles.length + ' fiche(s) de fabrication attendent une validation depuis au moins ' + SER_RAPPEL_JOURS_OUVRES + ' jours ouvrés :\n'
          + vieilles.slice(0, 15).map(s => '• ' + s.chantier.slice(0, 60) + ' — ' + s.type + ' — ' + s.auteur + ' — reçue le ' + texteDate_(serMs_(s.demandeeLe))).join('\n')
          + '\n\nPour valider ou annuler : « Séries d’atelier » dans l’appli.' : '')
        + (vieilles.length && aVerifier.length ? '\n\n' : '')
        + (aVerifier.length ? aVerifier.length + ' fiche(s) dont l’envoi est « à vérifier » (onglet « ' + SHEET_SERIES_JOURNAL + ' », colonne « Mails ») :\n'
          + aVerifier.slice(0, 15).map(s => '• ' + (s.numero || 'à valider') + ' — ' + s.chantier.slice(0, 60) + ' — ' + s.type).join('\n')
          + '\n\nQuand c’est vérifié : écrivez « ' + SER_MAILS.partis + ' » dans la colonne « Mails » de la ligne (ce rappel s’arrête), ou « ' + SER_MAILS.aEnvoyer
          + ' » en vidant « Essais d’envoi » pour que l’appli renvoie la fiche.' : ''), 'seriesrappel');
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
// Commande à lancer dans l'éditeur : relire tout de suite les types et la lettre des séries dans RÉGLAGES ATELIER (sinon : une fois par jour)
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
    { nom: 'Onglet « ' + SHEET_SERIES_JOURNAL + ' » (le journal des numéros)', fait: () => !!ss.getSheetByName(SHEET_SERIES_JOURNAL), action: () => {
      const sh = serJournal_();
      // Tout au format texte (un chantier « 0501 », une référence « 12e5 » ne deviennent jamais des nombres), sauf les dates et les compteurs
      sh.getRange(2, 1, Math.max(1, sh.getMaxRows() - 1), COL_SJ.nb).setNumberFormat('@');
      [COL_SJ.demandeeLe, COL_SJ.valideeLe].forEach(c => sh.getRange(2, c, Math.max(1, sh.getMaxRows() - 1), 1).setNumberFormat('dd/MM/yyyy HH:mm'));
      [COL_SJ.rang, COL_SJ.essais].forEach(c => sh.getRange(2, c, Math.max(1, sh.getMaxRows() - 1), 1).setNumberFormat('0'));
      return 'onglet créé';
    } },
    { nom: 'Dossier « ' + SER_DOSSIER + ' » dans le Drive de l’appli', fait: () => !!serDossier_(false), action: () => { serDossier_(true); return 'dossier créé'; } },
  ];
}
function installerLot16_(attendu) { return installer_('Lot 16', attendu, etapesLot16_()).texte; }
function installerLot16Test() { return installerLot16_('TEST'); }
function installerLot16Production() { return installerLot16_('PRODUCTION'); }

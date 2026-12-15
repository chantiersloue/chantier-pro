// ═══════════════════════════════════════════════════════════════
// LOUÉ APP — SERVEUR COMPLET, À COLLER DANS APPS SCRIPT (fichier « Code.gs », tout remplacer)
// FICHIER GÉNÉRÉ AUTOMATIQUEMENT par « node outils/construire.js » — NE PAS MODIFIER À LA MAIN :
// les sources sont dans le dossier apps-script/ du dépôt. Version du serveur 864852955f (pages f736d26ad7)
// ═══════════════════════════════════════════════════════════════

const EMPREINTE_SERVEUR = '864852955f';

// ████ Config.gs ████
// ═══════════════════════════════════════════════════════════════
// Loué App — Apps Script v4.1 (lot 0 : sécurité)
// Loué Menuiserie
// ═══════════════════════════════════════════════════════════════

const VERSION_API = 'v11.13';   // 11.13 : « À commander » réorganisé — Quincaillerie et Outils (quantité facultative), case « urgent » (mail tout de suite au bureau, 10 par jour au plus), signalement sans repère ni commentaire ni photo accepté ; 11.12 : les séries tapées dans le planning reçoivent leur numéro ; « Faite le » lue en 9e ou en 15e colonne ; version signée dans le planning ; 11.11 : la page Séries montre le délai du registre (celui du planning) ; interrupteur « À commander (petit matériel) » dans Réglages, éteint à l'installation ; 11.10 : la semaine souhaitée d'une série n'est écrite au registre qu'à la création de sa ligne (un délai tapé dans le planning n'est plus remplacé) ; 11.9 : la précision de la fiche (bâtiment, étage, zone) va au registre des séries ; le chef d'atelier qui reçoit les fiches est un compte réglable ; le rôle Atelier donne le temps prévu ; 11.8 : plus d'étape « à valider » (toute fiche de fabrication d'un compte actif reçoit son numéro tout de suite, copie au conducteur du chantier, un conducteur annule une série avec un motif), temps prévu réservé aux conducteurs et aux admins, verifierConfig contrôle la propriété PLANNING_SHEET_ID ; 11.7 : lots 16 et 17, par-dessus le mail unique — séries d'atelier (numéro automatique « B0001 », registre dans le planning, heures et quantités par épaisseur pour la prévision de charge) et vue « Atelier » d'un chantier ; ÉTEINT tant que la case « Séries d’atelier » de l'onglet Réglages n'est pas cochée ; 11.6 : mail unique (lot 5b : un seul mail par fiche pour les adresses connues, ÉTEINT par défaut : propriété MAIL_UNIQUE), par-dessus le groupe B ; 11.5 : groupe B, par-dessus le groupe A — lots 10a-1 (« À commander » : onglet « Demandes », un mail par jour), 10a-2 (onglet « Articles », propositions pendant la frappe) et 10b (le point du vendredi : un mail par semaine à Franck) ; 11.4 : lot 14 (demande d'absence : réponse de la direction par lien signé, état pour le poseur ; ÉTEINT tant que la ligne « Adresses de la direction » de l'onglet Réglages est vide) ; 11.3 : lot 13 (« Mes notes » : les notes écrites par le compte, tous chantiers) ; 11.2 : lot 12 (réglage « tous les comptes ouvrent tous les chantiers », chantiers du planning en favoris) ; 11.1 : lot 8d (récapitulatif des notes de réunion par chantier ; ce numéro avait servi aux essais du lot 8c, les points, retirés le 19/11/2026 avant toute mise en production) ; 11.0 : lot 8b (onglet « Comptes rendus », une ligne par note de réunion) ; 10.1 : lot 5c (planning lisible par les seuls comptes, plus aucun lien de partage) ; 10.0 : lot 5 (suivi du stockage, purge sur case cochée) ; 9.1 : retrait de la lecture du dossier Plans (lot 4b) ; 9.0 : lot 4a (carnet de chantier) ; 8.0 : lot 3 (notes de chantier) ; 7.0 : lot 7 (signalements) ; 6.0 : lot 2 (comptes)

// ── CONFIGURATION ──
const SHEET_CONTACTS      = 'Contacts';
const SHEET_CONTACT_NOTES = 'Contacts notes';
const SHEET_CHANTIERS   = 'Chantiers';
const SHEET_COTES       = 'Prise de Cote';
const SHEET_FABRICATION = 'Fabrication';
const SHEET_MATERIAUX   = 'Materiaux';
const SHEET_MAT_BORDEREAU = 'Matériaux bordereau';   // lot 1 R2 : A Type, B Matériau, C Quantité (une ligne par matériau)
const SHEET_FINITIONS   = 'Finitions';
const SHEET_QUINCAILLE  = 'Quincaillerie';
const SHEET_FONCTIONS   = 'Fonctions';
const SHEET_TYPES       = 'Types';
const SHEET_ABSENCES    = 'Absences';
const NOM_ENTREPRISE    = 'Loué Menuiserie';

const SHEET_JOURNAL     = 'Journal';
const SHEET_ATTENTE     = 'Mails en attente';
const SHEET_PARTAGES    = 'Partages (lot 0)';

// ── LIMITES D'ENVOI (le quota d'un compte gratuit est de 100 destinataires par jour) ──
const RESERVE_ADMIN         = 20;  // destinataires gardés pour Franck : en dessous, seuls ses mails partent
const MAX_LIBRES_PAR_FICHE  = 2;   // adresses tapées à la main acceptées par fiche
const MAX_LIBRES_PAR_JOUR   = 10;  // adresses tapées à la main acceptées par jour, toute l'appli
const MAX_ESSAIS_ATTENTE    = 12;  // un mail reporté est retenté toutes les 2 h, 12 fois au plus
const MAX_GROUPE_MAIL = 40;        // lot 5b : adresses connues au plus dans un mail groupé (Google refuse plus de 50 destinataires par mail)

// ── LOT 10 — « À COMMANDER » (petit matériel des poseurs) : les réglages. Les heures sont à l'heure de Paris, été comme hiver ──
const DEMANDES_HEURE_LIMITE  = '15:45';  // du lundi au vendredi : le récapitulatif part au premier passage du réveil des 10 minutes après cette heure
const DEMANDES_FIN_ESSAIS    = '17:30';  // si le mail n'a pas pu partir : nouvel essai toutes les 10 minutes jusqu'à cette heure, puis report au récapitulatif suivant
const DEMANDES_MAX_PAR_JOUR  = 30;       // demandes acceptées par compte et par jour
const DEMANDES_JOURS_LISTE   = 90;       // « Mes demandes » : les 90 derniers jours
const DEMANDES_URGENT_MAX_JOUR = 10;     // v11.13 : demandes « urgent » envoyées tout de suite au plus par jour (tous comptes) ; les suivantes attendent le récapitulatif
const DEMANDES_URGENT_RESERVE  = 15;     // v11.13 : pas de mail urgent s'il reste moins de ces envois dans la journée (place gardée aux signalements et au récapitulatif)

// ── LOT 10b — LE POINT DU VENDREDI (un mail par semaine à Franck). Heures de Paris, été comme hiver ──
// Mis en service par demarrerPointDuVendredi(), arrêté par arreterPointDuVendredi() (éditeur Apps Script).
const VENDREDI_HEURE      = '14:00';  // le vendredi : le mail part au premier passage du réveil des 10 minutes après cette heure
const VENDREDI_FIN_ESSAIS = '18:00';  // si le mail n'a pas pu partir : nouvel essai toutes les 10 minutes jusqu'à cette heure, puis abandon pour la semaine
const VENDREDI_RAPPEL_JOURS = 7;      // rappel des signalements « Bloquant » restés « À traiter » depuis ce nombre de jours ou plus

// Sous-dossiers que listerPartages() (lot 0) marque « garder » : leurs partages par lien ne sont pas retirés par retirerPartages().
// Tout le reste est en « accès limité » depuis le lot 0.
// Depuis le lot 4b, l'appli ne lit plus le dossier Plans et n'y pose plus aucun partage : les partages restants se
// listent avec listerPartagesPlans() (lecture seule), et c'est Franck qui décide de les retirer.
const SOUS_DOSSIERS_PARTAGES = ['Plans'];

// ── DRIVE ──
// Les identifiants des dossiers ne sont PAS dans le code (dépôt public).
// Ils sont dans : éditeur Apps Script → Paramètres du projet → Propriétés du script.
//   DRIVE_ROOT_ID     : dossier racine "Loué Menuiserie - Chantiers"
//   DRIVE_PLANNING_ID : dossier Planning
//   EMAIL_ADMIN       : (facultatif) adresse de Franck ; sinon celle du compte qui a déployé
//   MAIL_UNIQUE       : (facultatif, lot 5b) non | cache | conducteur — un seul mail par fiche pour les adresses connues
//                       du Sheet. Absente ou inconnue = non (un mail par adresse). Lue à chaque fiche : le changement est
//                       immédiat, sans nouveau déploiement. Voir modeMailUnique_() et envoyerGroupe_() dans Securite.gs.
//   ADRESSE_APPLI     : (facultatif, lot 14) adresse des pages de l'appli pour les liens du mail d'absence ; sans elle :
//                       l'appli de production, ou la copie d'essai sur la copie TEST. Les adresses de la direction, elles,
//                       sont dans l'onglet « Réglages » du Sheet (voir Absences.gs).
function propriete_(cle) {
  return PropertiesService.getScriptProperties().getProperty(cle) || '';
}
function driveRootId_() {
  const id = propriete_('DRIVE_ROOT_ID');
  if (!id) throw new Error('Propriété du script DRIVE_ROOT_ID manquante');
  return id;
}
function drivePlanningId_() {
  const id = propriete_('DRIVE_PLANNING_ID');
  if (!id) throw new Error('Propriété du script DRIVE_PLANNING_ID manquante');
  return id;
}
function emailAdmin_() {
  return propriete_('EMAIL_ADMIN') || Session.getEffectiveUser().getEmail();
}

// Noms des sous-dossiers dans chaque chantier (exactement comme dans Drive)
const SOUS_DOSSIERS = {
  acces       : 'Accès',
  plans       : 'Plans',
  qt          : 'QT/Tableau',
  cctp        : 'CCTP',
  securite    : 'Sécurité',
  fiches      : 'Fiches',
  notes       : 'Note/Réunion/Réunion',
  quitus      : 'Quitus',
};

// ████ Securite.gs ████
// ═══════════════════════════════════════════════════════════════
// Loué App — Securite.gs : contrôle des destinataires, quota, journal, échappement
// Les fichiers .gs du projet partagent les mêmes constantes et fonctions.
// ═══════════════════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════
// SÉCURITÉ DES ENVOIS (lot 0)
// ══════════════════════════════════════════════════════════
// Règles :
//  - une adresse présente dans l'onglet Contacts (col. C) ou Contacts notes (col. B) reçoit le mail habituel ;
//  - une adresse tapée à la main (« adresse libre ») reçoit un mail au contenu IMPOSÉ + le PDF,
//    MAX_LIBRES_PAR_FICHE par fiche et MAX_LIBRES_PAR_JOUR par jour au plus, avec le conducteur du chantier
//    (ou Franck) en copie cachée ; chaque envoi est noté dans l'onglet Journal ;
//  - sous RESERVE_ADMIN mails restants dans la journée, seuls les mails vers Franck partent :
//    les autres sont reportés dans l'onglet « Mails en attente » et renvoyés toutes les 2 h.
//  - lot 5b : selon la propriété du script MAIL_UNIQUE (non par défaut | cache | conducteur), les adresses CONNUES d'une
//    fiche reçoivent un seul mail, en copie cachée (envoyerGroupe_). Les adresses tapées à la main ne sont pas concernées.

const LIBELLES_FICHES = {
  'note'               : 'Note de réunion',
  'bordereau-orga'     : 'Bordereau de remise (organigramme)',
  'bordereau-materiaux': 'Bordereau de remise (matériaux)',
  'quitus'             : 'Quitus',
  'absence'            : "Demande d'absence",
  'reception-support'  : 'Réception support',
  'attestation'        : 'Attestation',
  'cotes'              : 'Prise de cotes',
  'fabrication'        : 'Fiche de fabrication',
  'signalement'        : 'Signalement',
};

// Champs qui contiennent une image « data: » (signatures)
const CHAMPS_IMAGE_URL = ['sigLoue', 'sigPreneur', 'sigIntervenant', 'signature'];

// Rend un texte inoffensif avant de l'insérer dans du HTML (PDF, mail)
function esc_(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

// Copie des données reçues : textes échappés, images contrôlées
function preparerDonnees_(brut) {
  function nettoyer(v, cle) {
    if (v === null || v === undefined) return v;
    if (Array.isArray(v)) return v.map(x => nettoyer(x, cle));
    if (typeof v === 'object') {
      const o = {};
      Object.keys(v).forEach(k => { o[k] = nettoyer(v[k], k); });
      return o;
    }
    if (typeof v !== 'string') return v;
    if (CHAMPS_IMAGE_URL.indexOf(cle) > -1) return /^data:image\/(png|jpeg);base64,[A-Za-z0-9+\/=]+$/.test(v) ? v : '';
    if (cle === 'data') return /^[A-Za-z0-9+\/=\s]*$/.test(v) ? v : '';
    if (cle === 'mimeType' || cle === 'mime') return /^image\/(jpeg|png|webp|gif)$/.test(v) ? v : 'image/jpeg';
    return esc_(v);
  }
  const data = nettoyer(brut || {}, '');
  // Fiche de fabrication : les commentaires sont mis en forme (gras, couleur, taille) → liste blanche
  if (brut && brut.type === 'fabrication') data.commentaires = nettoyerHtmlRiche_(brut.commentaires);
  return data;
}

// Copie des données reçues pour les modèles uniques (modeles/*.js) : textes laissés bruts
// (le modèle les échappe lui-même), images contrôlées comme dans preparerDonnees_
function validerImages_(brut) {
  function nettoyer(v, cle) {
    if (v === null || v === undefined) return v;
    if (Array.isArray(v)) return v.map(x => nettoyer(x, cle));
    if (typeof v === 'object') {
      const o = {};
      Object.keys(v).forEach(k => { o[k] = nettoyer(v[k], k); });
      return o;
    }
    if (typeof v !== 'string') return v;
    if (CHAMPS_IMAGE_URL.indexOf(cle) > -1) return /^data:image\/(png|jpeg);base64,[A-Za-z0-9+\/=]+$/.test(v) ? v : '';
    if (cle === 'data') return /^[A-Za-z0-9+\/=\s]*$/.test(v) ? v : '';
    if (cle === 'mimeType' || cle === 'mime') return /^image\/(jpeg|png|webp|gif)$/.test(v) ? v : 'image/jpeg';
    return v;
  }
  return nettoyer(brut || {}, '');
}

// Ne garde du HTML que gras / italique / souligné / retours à la ligne et des <span> avec
// couleur, graisse ou taille. Tout le reste (scripts, liens, images, attributs) est supprimé.
function nettoyerHtmlRiche_(html) {
  if (typeof html !== 'string') return '';
  return html.split(/(<[^>]*>)/).map(morceau => {
    if (morceau.charAt(0) !== '<') return morceau.replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const m = morceau.match(/^<\s*(\/?)\s*([a-zA-Z]+)([^>]*)>$/);
    if (!m) return '';
    const ferme = m[1] === '/', balise = m[2].toLowerCase(), attributs = m[3];
    if (['b','strong','i','em','u','div','p'].indexOf(balise) > -1) return ferme ? '</' + balise + '>' : '<' + balise + '>';
    if (balise === 'br') return ferme ? '' : '<br>';
    if (balise === 'span' || balise === 'font') {
      if (ferme) return '</span>';
      const styles = [];
      const style = (attributs.match(/style\s*=\s*"([^"]*)"/i) || [])[1] || '';
      style.split(';').forEach(decl => {
        const i = decl.indexOf(':');
        if (i < 0) return;
        const prop = decl.slice(0, i).trim().toLowerCase(), val = decl.slice(i + 1).trim();
        if (prop === 'color' && /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\))$/i.test(val)) styles.push('color:' + val);
        if (prop === 'font-weight' && /^(bold|bolder|[1-9]00)$/i.test(val)) styles.push('font-weight:' + val);
        if (prop === 'font-size' && /^\d+(\.\d+)?(em|px|%)$/i.test(val)) styles.push('font-size:' + val);
      });
      const couleur = (attributs.match(/color\s*=\s*"?(#[0-9a-f]{3,8})"?/i) || [])[1];
      if (balise === 'font' && couleur) styles.push('color:' + couleur);
      return styles.length ? '<span style="' + styles.join(';') + '">' : '<span>';
    }
    return '';
  }).join('');
}

// Valeur écrite dans le Sheet : un texte qui commence par = + @ (ou - suivi d'une lettre)
// serait pris pour une formule → on le préfixe d'une apostrophe. Les nombres négatifs restent des nombres.
function cellule_(v) {
  if (typeof v !== 'string') return v;
  // « -1+IMPORTDATA(…) » commence comme un nombre mais serait une formule : seul un nombre négatif PUR passe tel quel
  return (/^[=+@]/.test(v) || (/^-/.test(v) && !/^-\s*\d+(?:[.,]\d+)?\s*$/.test(v))) ? "'" + v : v;
}

// Nom de fichier Drive : sans caractères de contrôle, longueur raisonnable
function nomFichier_(nom) {
  return String(nom).replace(/[\u0000-\u001f]/g, ' ').slice(0, 180);
}

function jour_() {
  return Utilities.formatDate(new Date(), 'Europe/Paris', 'yyyy-MM-dd');
}

function estEmail_(s) {
  return /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[A-Za-z]{2,}$/.test(String(s || '').trim());
}

// Adresse mail d'un contact à partir de son nom (onglet Contacts, colonnes A et C)
function emailContact_(nom) {
  const n = String(nom || '').trim().toLowerCase();
  if (!n) return '';
  const r = getContactsRaw().find(r => String(r[0]).trim().toLowerCase() === n);
  return r ? decouperAdresses_(r[2]).join(', ') : '';
}

// Une cellule peut contenir plusieurs adresses (« a@x.fr, b@x.fr ») : on les sépare
function decouperAdresses_(v) {
  return String(v || '').split(/[,;\s]+/).map(s => s.trim()).filter(estEmail_);
}

// Ligne du chantier dans l'onglet Chantiers (colonne A), ou null s'il n'existe pas
function ligneChantier_(nom) {
  const n = String(nom || '').trim().toLowerCase();
  if (!n) return null;
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_CHANTIERS);
  if (!sh) return null;
  return sh.getDataRange().getValues().slice(1).find(r => String(r[0]).trim().toLowerCase() === n) || null;
}

// Mail du conducteur d'un chantier (onglet Chantiers, colonne D → onglet Contacts)
function emailConducteurChantier_(nomChantier) {
  const r = ligneChantier_(nomChantier);
  return r ? emailContact_(r[3]) : '';
}

// Adresses connues : onglet Contacts (col. C) et Contacts notes (col. B), en minuscules
let ADRESSES_CONNUES_ = null;
function adressesConnues_() {
  if (ADRESSES_CONNUES_) return ADRESSES_CONNUES_;
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const res = {};
  const ajouter = v => decouperAdresses_(v).forEach(e => { res[e.toLowerCase()] = true; });
  const sc = ss.getSheetByName(SHEET_CONTACTS);
  if (sc) sc.getDataRange().getValues().slice(1).forEach(r => ajouter(r[2]));
  const sn = ss.getSheetByName(SHEET_CONTACT_NOTES);
  if (sn) sn.getDataRange().getValues().slice(1).forEach(r => ajouter(r[1]));
  ajouter(emailAdmin_());
  ADRESSES_CONNUES_ = res;
  return res;
}

// Point d'entrée unique des mails d'une fiche.
// o = { fiche, chantier, adresses, sujet, texte, html, fichier (Drive ou null), nomPDF, faireBlob }
function distribuer_(o) {
  const connues = adressesConnues_();
  const vues = {}, servies = [], libres = [];
  // Toujours un tableau. Les adresses du Sheet sont toutes servies ; les autres (libres ou mal formées)
  // sont examinées 20 au plus, pour qu'un pirate ne puisse pas remplir le Journal.
  const liste = (Array.isArray(o.adresses) ? o.adresses : [])
    .reduce((acc, a) => acc.concat(String(a || '').split(/[,;]+/)), []);
  let horsSheet = 0, ignorees = 0;
  liste.forEach(a => {
    const email = String(a || '').trim();
    if (!email) return;
    const cle = email.toLowerCase();
    if (vues[cle]) return;
    vues[cle] = true;
    if (connues[cle]) { servies.push(email); return; }
    if (++horsSheet > 20) { ignorees++; return; }
    if (!estEmail_(email)) { journal_(o, email, 'refusé', 'adresse mal formée'); return; }
    libres.push(email);
  });
  if (ignorees) journal_(o, ignorees + ' autre(s) adresse(s)', 'refusé', 'plus de 20 adresses hors Sheet sur une fiche');

  // Toutes les lectures du Sheet AVANT le premier mail : une erreur de lecture ne peut plus couper un envoi à moitié
  const libelle    = LIBELLES_FICHES[o.fiche] || 'Document';
  const chantierOk = ligneChantier_(o.chantier) ? String(o.chantier).trim() : '';  // jamais de texte libre dans le mail

  // Lot 5b : selon la propriété MAIL_UNIQUE, les adresses connues reçoivent UN mail groupé (copie cachée). Quand il n'est pas
  // parti (réglage « non », une seule adresse, plus de MAX_GROUPE_MAIL, quota trop bas, erreur), la ligne d'avant sert telle quelle.
  if (!envoyerGroupe_(o, servies, { sujet: o.sujet, texte: o.texte, html: o.html || '' }))
    servies.forEach(email => envoyer_(o, email, { sujet: o.sujet, texte: o.texte, html: o.html || '', bcc: '' }, 'connue'));
  libres.forEach((email, i) => {
    if (i >= MAX_LIBRES_PAR_FICHE) {
      journal_(o, email, 'refusé', 'plus de ' + MAX_LIBRES_PAR_FICHE + ' adresses libres sur la même fiche');
      alerte_('Adresse refusée (plus de ' + MAX_LIBRES_PAR_FICHE + ' adresses libres sur une fiche « ' + libelle + ' ») : ' + email);
      return;
    }
    const place = reserverLibre_();
    if (place !== 'ok') {
      const motif = place === 'verrou' ? 'serveur occupé, adresse non servie (renvoyer la fiche plus tard)'
                                       : 'plafond de ' + MAX_LIBRES_PAR_JOUR + ' adresses libres par jour atteint';
      journal_(o, email, 'refusé', motif);
      alerte_('Adresse refusée (' + motif + ') : ' + email);
      return;
    }
    const copie = emailConducteurChantier_(o.chantier) || emailAdmin_();
    envoyer_(o, email, {
      sujet: 'Loué Menuiserie — ' + libelle + (chantierOk ? ' — ' + chantierOk : ''),
      texte: 'Bonjour,\n\nVeuillez trouver ci-joint le document « ' + libelle + ' » établi par Loué Menuiserie.\n\n'
           + 'Cordialement,\nLoué Menuiserie',
      html: '',
      bcc: copie,
      nomPJ: 'Loue Menuiserie - ' + libelle + ' - ' + jour_() + '.pdf',
    }, 'libre');
  });
}

// ══════════════════════════════════════════════════════════
// UN SEUL MAIL PAR FICHE (lot 5b) — adresses CONNUES du Sheet seulement
// ══════════════════════════════════════════════════════════
// Les adresses tapées à la main ne passent JAMAIS ici (règle de Franck du 16/11/2026) : elles gardent leur mail séparé.
// envoyer_ et differer_ ne sont pas modifiées : dès que le mail groupé n'est pas possible, distribuer_ reprend le chemin
// d'avant (un mail par adresse). Il n'y a donc jamais de mail groupé dans l'onglet « Mails en attente ».

// Le réglage, lu à chaque fiche dans les Propriétés du script : 'non' (défaut), 'cache' ou 'conducteur'.
// Absent, vide ou inconnu = 'non'. Majuscules, espaces et accent (« Caché ») sont acceptés.
function modeMailUnique_() {
  const v = String(propriete_('MAIL_UNIQUE')).trim().toLowerCase().replace(/é/g, 'e');
  return v === 'cache' || v === 'conducteur' ? v : 'non';
}

// Envoie UN mail à toutes les adresses connues d'une fiche, en copie cachée. Rend true si le mail est parti.
// Rend false sans rien envoyer — l'appelant fait alors comme avant, un mail par adresse — quand :
//  - le réglage est « non » ;
//  - la fiche est une demande d'absence (jamais groupée : fiche de données personnelles, et son envoi est refait au lot 14) ;
//  - il n'y a qu'une adresse (rien à grouper), ou plus de MAX_GROUPE_MAIL ;
//  - le quota du jour ne suffit pas pour tout le groupe, ou l'envoi entamerait la réserve de Franck (RESERVE_ADMIN) :
//    par le chemin d'avant, les premiers partent, les autres sont reportés, et le mail à Franck part toujours ;
//  - la préparation ou l'envoi lève une erreur (une ligne « repli » dans le Journal).
// « À » : vide en mode « cache » ; en mode « conducteur », le conducteur du chantier S'IL EST DÉJÀ destinataire de la
// fiche (personne n'est jamais ajouté), sinon vide.
// m = { sujet, texte, html } : ceux du mail d'avant.
function envoyerGroupe_(o, adresses, m) {
  const n = adresses.length;
  // Le réglage est lu HORS du bloc ci-dessous : si sa lecture échoue, rien n'était allumé — on fait comme avant, sans
  // écrire au Journal une ligne « repli » qui ferait croire à un mail groupé manqué
  let mode = 'non';
  try { mode = modeMailUnique_(); } catch (err) { console.error('Réglage MAIL_UNIQUE illisible :', err.message); }
  if (mode === 'non' || o.fiche === 'absence' || n < 2 || n > MAX_GROUPE_MAIL) return false;
  try {
    let reste = 0;
    try { reste = MailApp.getRemainingDailyQuota(); } catch (e) {}
    if (reste < n || reste - n < RESERVE_ADMIN) return false;
    let a = '', cachees = adresses;
    if (mode === 'conducteur') {
      const conducteurs = decouperAdresses_(emailConducteurChantier_(o.chantier)).map(x => x.toLowerCase());
      const i = adresses.findIndex(x => conducteurs.indexOf(x.toLowerCase()) > -1);
      if (i > -1) { a = adresses[i]; cachees = adresses.filter((x, j) => j !== i); }
    }
    // Le PDF n'est fabriqué qu'une fois pour tous les mails de la fiche (comme dans envoyer_)
    if (!o._blob) o._blob = o.faireBlob();
    const blob = o._blob.copyBlob().setName(o._blob.getName());
    const opts = { attachments: [blob], name: NOM_ENTREPRISE, bcc: cachees.join(', ') };
    if (m.html) opts.htmlBody = m.html;
    GmailApp.sendEmail(a, m.sujet, m.texte, opts);   // dernière instruction du bloc : une erreur ici = rien n'est parti
  } catch (err) {
    console.error('Envoi groupé échoué :', err.message);
    journal_(o, n + ' adresses connues', 'repli', 'mail groupé impossible (' + err.message + ') : un mail par adresse');
    return false;
  }
  // Comme après un envoi réussi à une adresse connue : compté dans la réponse au téléphone, rien au Journal
  adresses.forEach(email => noter_('envoyé', email));
  return true;
}

// Envoie un mail, ou le reporte si le quota du jour est trop bas
function envoyer_(o, email, m, mode) {
  const besoin    = 1 + (m.bcc ? decouperAdresses_(m.bcc).length || 1 : 0);
  const pourAdmin = !m.bcc && email.toLowerCase() === String(emailAdmin_()).toLowerCase();
  let reste = 0;
  try { reste = MailApp.getRemainingDailyQuota(); } catch (e) {}
  if (reste < besoin || (!pourAdmin && reste - besoin < RESERVE_ADMIN)) {
    differer_(o, email, m, mode, 'quota du jour presque atteint');
    return;
  }
  try {
    // Le PDF n'est fabriqué qu'une fois pour tous les destinataires (la conversion est lente)
    if (!o._blob) o._blob = o.faireBlob();
    const blob = o._blob.copyBlob().setName(m.nomPJ || o._blob.getName());
    const opts = { attachments: [blob], name: NOM_ENTREPRISE };
    if (m.html) opts.htmlBody = m.html;
    if (m.bcc)  opts.bcc = m.bcc;
    GmailApp.sendEmail(email, m.sujet, m.texte, opts);
    noter_('envoyé', email);
    if (mode === 'libre') journal_(o, email, 'envoyé', 'adresse libre, copie cachée à ' + m.bcc);
  } catch (err) {
    console.error('Envoi mail échoué :', email, err.message);
    differer_(o, email, m, mode, 'erreur : ' + err.message);
  }
}

// Met un mail de côté dans l'onglet « Mails en attente » (le PDF est gardé dans Drive)
function differer_(o, email, m, mode, motif) {
  try {
    if (!o._idPdf) {
      if (o.fichier) {
        o._idPdf = o.fichier.getId();
      } else {
        const root    = DriveApp.getFolderById(driveRootId_());
        const attente = trouverOuCreerSousDossier(root, '_MAILS EN ATTENTE');
        o._idPdf = attente.createFile(o.faireBlob().setName(o.nomPDF || 'document.pdf')).getId();
      }
    }
    const sh = feuille_(SHEET_ATTENTE, ['Horodatage','Fiche','Chantier','Destinataire','Copie cachée','Sujet','Texte',
      'HTML','ID du PDF','Nom de la pièce jointe','Statut','Essais','Dernier essai','Mode']);
    sh.appendRow([new Date(), o.fiche, o.chantier || '', email, m.bcc || '', m.sujet, m.texte,
      String(m.html || '').slice(0, 45000), o._idPdf, m.nomPJ || o.nomPDF || '', 'en attente', 0, '', mode].map(cellule_));
    journal_(o, email, 'reporté', motif);
    noter_('reporté', email);
  } catch (err) {
    console.error('differer_ :', err.message);
    journal_(o, email, 'perdu', 'impossible de reporter : ' + err.message);
  }
}

// Onglet du Sheet, créé avec ses en-têtes s'il n'existe pas
function feuille_(nom, entetes) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(nom);
  if (!sh) {
    sh = ss.insertSheet(nom);
    sh.appendRow(entetes);
    sh.getRange(1, 1, 1, entetes.length).setFontWeight('bold').setBackground('#1A2B4A').setFontColor('white');
    sh.setFrozenRows(1);
  }
  return sh;
}

// Bilan des envois de la requête en cours, renvoyé à la page (API v5) : {envoyé: [...], reporté: [...], refusé: [...]}
let RAPPORT_ = null;
function noter_(statut, adresse) {
  if (!RAPPORT_) return;
  (RAPPORT_[statut] = RAPPORT_[statut] || []).push(String(adresse));
}

// Une ligne dans l'onglet Journal
function journal_(o, adresse, statut, motif) {
  if (statut === 'refusé') noter_('refusé', adresse);
  try {
    feuille_(SHEET_JOURNAL, ['Horodatage','Fiche','Chantier','Adresse','Statut','Motif'])
      .appendRow([new Date(), o.fiche || '', o.chantier || '', adresse, statut, motif].map(cellule_));
  } catch (err) { console.error('journal_ :', err.message); }
}

// Un mail d'alerte à Franck au plus une fois par jour (le détail est dans l'onglet Journal)
function alerte_(texte, sorte) {
  sorte = sorte || 'refus';
  const props = PropertiesService.getScriptProperties();
  const cle = 'ALERTE_' + sorte.toUpperCase() + '_' + jour_();
  if (props.getProperty(cle)) return;
  props.setProperty(cle, '1');
  try {
    if (MailApp.getRemainingDailyQuota() < 1) return;
    const sujet = {
      abandon: "[Loué App] Mail abandonné — voir l'onglet Mails en attente",
      erreur : "[Loué App] Fiche non traitée — voir l'onglet Envois",
      notes  : '[Loué App] Listes « Notes » bloquées — titres d’un onglet changés',
      comptesrendus: '[Loué App] Notes de réunion non notées — titres de l’onglet « Comptes rendus » changés',
      demandes: '[Loué App] « À commander » bloqué — titres de l’onglet « Demandes » changés',
      photos : "[Loué App] Trop de photos aujourd'hui",
      dossiers : '[Loué App] dossiers.json illisible',
      rangement: '[Loué App] Document non rangé dans Drive',
      relevephotos: '[Loué App] Relevé d’huisseries parti sans ses photos (PDF trop lourd)',
      relevecoupe: '[Loué App] Relevé d’huisseries coupé en route — à vérifier',
      aclasser : '[Loué App] Document à classer (chantier inconnu)',
      connexions: '[Loué App] Beaucoup de connexions ratées',
      transition: '[Loué App] Fin de la période sans compte dans 3 jours',
      demarrage : '[Loué App] Période de transition pas démarrée',
      planning  : '[Loué App] Planning encore lisible par lien',
      recap     : '[Loué App] Récapitulatif des notes en retard',
      absence   : '[Loué App] Demande d’absence partie comme avant — adresses de la direction absentes (onglet Réglages)',
      absenceenvoi: '[Loué App] Demande d’absence pas encore partie vers la direction',
      absencecorbeille: '[Loué App] Mail d’absence à supprimer à la main dans « Messages envoyés »',
      series: '[Loué App] Fiche de fabrication : envoi à vérifier',
      seriesregistre: '[Loué App] Registre des séries (planning) : à vérifier',
      seriesrappel: '[Loué App] Fiches de fabrication : envoi à vérifier (rappel)',
      seriessanscompte: '[Loué App] Fiche de fabrication partie SANS numéro de série (pas de compte actif)',
      serieskill: '[Loué App] Numéro de série demandé par un skill : clé refusée',
      serieschef: '[Loué App] Fiches de fabrication : le compte du chef d’atelier est mal réglé (l’atelier ne les reçoit pas)',
    }[sorte] || "[Loué App] Envoi refusé — voir l'onglet Journal";
    GmailApp.sendEmail(emailAdmin_(), sujet,
      texte + "\n\nLes cas suivants de la journée sont notés dans l'onglet « Journal » du Sheet, sans autre mail.\n\nLoué App",
      { name: NOM_ENTREPRISE });
  } catch (err) { console.error('alerte_ :', err.message); }
}

// Lot 10 — un mail au bureau (Franck), SANS pièce jointe : le récapitulatif « À commander ».
// Même chemin que les alertes : il part tant qu'il reste UN mail dans le quota du jour (il est pris sur la réserve du bureau,
// RESERVE_ADMIN), sans passer par l'onglet « Mails en attente » (c'est l'appelant qui décide de réessayer).
// Rend '' si le mail est parti, sinon la raison (texte court).
function mailBureau_(sujet, texte, html) {
  try {
    if (MailApp.getRemainingDailyQuota() < 1) return 'quota de mails du jour épuisé';
    const opts = { name: NOM_ENTREPRISE };
    if (html) opts.htmlBody = html;
    GmailApp.sendEmail(emailAdmin_(), sujet, texte, opts);
    return '';
  } catch (err) {
    console.error('mailBureau_ :', err.message);
    return 'erreur : ' + String(err && err.message ? err.message : err).slice(0, 200);
  }
}

// Réserve une place dans le plafond quotidien des adresses libres
function reserverLibre_() {
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(10000)) return 'verrou';
  try {
    const props = PropertiesService.getScriptProperties();
    const cle = 'LIBRES_' + jour_();
    const n = Number(props.getProperty(cle) || 0);
    if (n >= MAX_LIBRES_PAR_JOUR) return 'plafond';
    props.setProperty(cle, String(n + 1));
    return 'ok';
  } finally {
    verrou.releaseLock();
  }
}

// ████ Comptes.gs ████
// ═══════════════════════════════════════════════════════════════
// Loué App — Comptes.gs (lot 2) : comptes, mots de passe, jetons de connexion, droits sur les chantiers,
// période de transition. Les fichiers .gs du projet partagent les mêmes constantes et fonctions.
//
// RÈGLE DE SÉCURITÉ : le Sheet n'est partagé qu'avec Franck. Toute personne qui peut le MODIFIER peut aussi ouvrir
// ce script et lire la clé secrète des jetons (Propriétés du script) : elle pourrait se faire passer pour n'importe qui.
//
// Fonctions à lancer dans l'éditeur (choisir la fonction en haut, puis ▶ Exécuter) :
//   genererCle()            une fois : crée la clé secrète des jetons
//   preparerOngletsLot2()   une fois : onglets Utilisateurs, Accès chantiers, Intervenants, colonnes de Chantiers
//   mesurerHachage()        sur TEST : règle le temps de calcul des mots de passe
//   demarrerTransition()    après la fusion des pages du lot 2 : 15 jours où l'appli marche encore sans compte
//   prolongerTransition()   +7 jours ;  finirTransitionMaintenant() : TEST seulement
// ═══════════════════════════════════════════════════════════════

const SHEET_UTILISATEURS = 'Utilisateurs';
const SHEET_ACCES        = 'Accès chantiers';
const SHEET_INTERVENANTS = 'Intervenants';
const SHEET_SANS_COMPTE  = 'Sans compte';

const ROLES = ['Poseur', 'Conducteur', 'Atelier', 'Admin'];
const ROLES_TOUS_CHANTIERS = ['Conducteur', 'Admin'];   // les autres : cases de l'onglet « Accès chantiers »

// Colonnes de l'onglet Utilisateurs (numéros à partir de 1)
const COL_U = { id: 1, nom: 2, role: 3, actif: 4, reinit: 5, provisoire: 6, valable: 7, deconnecter: 8, tous: 9, etat: 10 };
const ENTETES_UTILISATEURS = ['Identifiant', 'Nom', 'Rôle', 'Actif', 'Réinitialiser le mot de passe', 'Mot de passe provisoire',
  'Provisoire valable jusqu’au', 'Déconnecter ses téléphones', 'Tous les chantiers', 'État (rempli par l’appli)'];
const ENTETES_CHANTIERS_9A = ['N°', 'Nom court', 'Adresse', 'Client', 'Architecte', 'Date « Terminé »', 'Chemin MEGA'];
const ENTETES_INTERVENANTS = ['Chantier', 'Nom', 'Société', 'Lot / fonction', 'Mail', 'Téléphone', 'Mis à jour le'];
const STATUTS_CHANTIER = ['En préparation', 'En cours', 'Terminé'];

const DUREE_JETON_JOURS    = 90;    // une connexion tous les 90 jours au plus (prolongée à l'usage)
const PROLONGER_APRES_JOURS = 30;   // un jeton de plus de 30 jours est remplacé par un neuf dans la réponse
const DUREE_PROVISOIRE_H   = 48;    // un mot de passe provisoire sert une fois, pendant 48 h
const ESSAIS_AVANT_BLOCAGE = 5;     // 5 mots de passe faux → identifiant bloqué 15 min
const BLOCAGE_MIN          = 15;
const ECHECS_GLOBAUX_HEURE = 50;    // au-delà, pour toute l'appli : alerte à Franck
const ITERATIONS_DEFAUT    = 2000;  // réglable par la propriété HACHAGE_ITERATIONS (mesurerHachage) ; gardé avec chaque compte
const DUREE_TRANSITION_JOURS = 15;
const MAX_SANS_COMPTE_PAR_JOUR = 200;
const MDP_MIN = 8;
const MDP_EVIDENTS = ['12345678', '123456789', '1234567890', '87654321', '00000000', '11111111', 'azertyui', 'azertyuiop',
  'qwertyui', 'qwertyuiop', 'motdepasse', 'password', 'loueloue', 'menuiserie', 'chantier', 'chantiers'];

const MSG_CONNEXION = 'Appli à mettre à jour ou connexion nécessaire : touchez « Mettre à jour » en haut de l’accueil si le bouton est là, '
  + 'puis connectez-vous. Votre fiche est gardée dans le téléphone.';
const MSG_JETON = 'Session terminée : reconnectez-vous depuis l’accueil. Vos fiches en attente sont gardées.';
const MSG_ERREUR_COMPTES = 'Serveur momentanément indisponible : réessayez dans quelques minutes (les fiches en attente repartent toutes seules)';
const JOURS_FICHES_APRES_DESACTIVATION = 7;   // un compte décoché « Actif » peut encore envoyer les fiches de son téléphone 7 jours

// ── Outils ──
function maintenant_() { return Date.now(); }   // remplacée dans les tests pour simuler le temps qui passe
function normaliserId_(id) { return String(id || '').trim().toLowerCase(); }
function idCompteValide_(id) { return /^[a-z0-9_-]{2,30}$/.test(id); }
function aleatoire_(n) {   // n caractères hexadécimaux aléatoires
  let s = '';
  while (s.length < n) s += Utilities.getUuid().replace(/-/g, '');
  return s.slice(0, n);
}
// Comparaison qui prend toujours le même temps (ne laisse pas deviner un jeton caractère par caractère)
function egaux_(a, b) {
  a = String(a || ''); b = String(b || '');
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}
function texteDate_(ms) { return Utilities.formatDate(new Date(ms), 'Europe/Paris', 'dd/MM/yyyy HH:mm'); }
function codeEnv_() { return propriete_('ENVIRONNEMENT') === 'TEST' ? 't' : 'p'; }

// ── Empreinte d'un mot de passe : HMAC-SHA256 répété n fois avec un sel propre au compte (jamais le mot de passe en clair) ──
function empreinte_(mdp, sel, n) {
  let h = String(sel);
  for (let i = 0; i < n; i++) h = Utilities.base64Encode(Utilities.computeHmacSha256Signature(h, String(mdp)));
  return h;
}
function iterations_() { return Math.max(100, Number(propriete_('HACHAGE_ITERATIONS')) || ITERATIONS_DEFAUT); }
function nouvelleEmpreinte_(mdp) {
  const n = iterations_();
  const sel = aleatoire_(32);
  return { sel: sel, emp: empreinte_(mdp, sel, n), n: n };
}
function verifierEmpreinte_(mdp, e) { return !!(e && e.emp) && egaux_(empreinte_(mdp, e.sel, e.n), e.emp); }

// Mot de passe provisoire : 8 minuscules et chiffres faciles à lire et à taper avec des gants (ni 0/o, ni 1/l/i)
const ALPHABET_PROVISOIRE = 'abcdefghjkmnpqrstuvwxyz23456789';
function motDePasseProvisoire_() {
  const hex = aleatoire_(16);
  let s = '';
  for (let i = 0; i < 8; i++) s += ALPHABET_PROVISOIRE.charAt(parseInt(hex.substr(i * 2, 2), 16) % ALPHABET_PROVISOIRE.length);
  return s;
}

// Règles d'un mot de passe choisi : renvoie '' s'il convient, sinon la raison (affichée telle quelle)
function refusMotDePasse_(mdp, id) {
  const m = String(mdp || '');
  const ident = normaliserId_(id);
  if (m.length < MDP_MIN) return 'Le mot de passe doit faire au moins ' + MDP_MIN + ' caractères.';
  if (m.length > 100) return 'Mot de passe trop long (100 caractères au plus).';
  const bas = m.toLowerCase();
  if (ident && (bas === ident || (ident.length >= 4 && bas.indexOf(ident) > -1))) return 'Le mot de passe ne doit pas contenir votre identifiant.';
  if (/^(.)\1+$/.test(m) || MDP_EVIDENTS.indexOf(bas) > -1) return 'Mot de passe trop facile à deviner : choisissez-en un autre.';
  return '';
}

// ── Données techniques d'un compte (Propriétés du script, jamais dans le Sheet) ──
// emp, sel, n : mot de passe choisi ; prov : { emp, sel, n, exp } mot de passe provisoire en cours ;
// ver : version de session (augmente à chaque « Déconnecter » / « Réinitialiser » / changement de mot de passe)
// Une erreur de LECTURE remonte (le serveur répond alors « ERREUR » : personne n'est déconnecté pour une panne)
function lireCompte_(id) {
  const brut = PropertiesService.getScriptProperties().getProperty('COMPTE_' + id);
  if (!brut) return { ver: 1 };
  try { return JSON.parse(brut); } catch (e) { return { ver: 1 }; }
}
function ecrireCompte_(id, c) { PropertiesService.getScriptProperties().setProperty('COMPTE_' + id, JSON.stringify(c)); }

// ── Clé secrète des jetons ──
// À lancer UNE fois (sur TEST, puis sur la production) : la clé est écrite directement dans les Propriétés du script.
function genererCle() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('CLE_JETON')) {
    const m = 'La clé existe déjà : rien n’est changé.';
    Logger.log(m); return m;
  }
  props.setProperty('CLE_JETON', aleatoire_(96));
  const m = '✅ Clé secrète créée et rangée dans les Propriétés du script (ne la copiez nulle part).';
  Logger.log(m); return m;
}
// Cas grave uniquement (clé divulguée) : TOUS les téléphones devront se reconnecter.
// Garde-fou : refuse si la propriété CONFIRMER_CHANGER_CLE ne vaut pas OUI (à poser à la main juste avant).
function changerCle() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('CONFIRMER_CHANGER_CLE') !== 'OUI') {
    const m = 'Refusé : changer la clé déconnecte TOUS les téléphones. Si c’est vraiment voulu, ajoutez la propriété '
      + 'CONFIRMER_CHANGER_CLE = OUI (Paramètres du projet → Propriétés du script), puis relancez changerCle().';
    Logger.log(m); return m;
  }
  props.setProperty('CLE_JETON', aleatoire_(96));
  props.deleteProperty('CONFIRMER_CHANGER_CLE');
  // La clé d'un skill (SeriesSkill.gs) était signée avec l'ancienne clé : elle ne serait plus reconnue. On l'éteint, et on le dit.
  const skill = !!props.getProperty('SERIES_CLE_SKILL');
  if (skill) props.deleteProperty('SERIES_CLE_SKILL');
  const m = '✅ Nouvelle clé : tous les téléphones devront se reconnecter.'
    + (skill ? ' La demande de numéro de série par un skill est ÉTEINTE : pour la rallumer, lancer genererCleSkill et recopier la nouvelle clé sur le PC.' : '');
  Logger.log(m); return m;
}
function cleJeton_() {
  const k = propriete_('CLE_JETON');
  if (!k) throw new Error('Clé secrète absente : lancer genererCle() dans l’éditeur Apps Script');
  return k;
}

// ── Jeton : « identifiant.environnement.version.expiration.signature » ──
function signer_(texte) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(texte, cleJeton_())).replace(/=+$/, ''); }
function fabriquerJeton_(id, ver) {
  const corps = id + '.' + codeEnv_() + '.' + ver + '.' + (maintenant_() + DUREE_JETON_JOURS * 24 * 3600 * 1000);
  return corps + '.' + signer_(corps);
}
// { id, ver, exp } si la signature est bonne, l'environnement le bon et le jeton pas expiré ; sinon null.
// cleJeton_() peut lever une erreur (clé absente) : c'est voulu (réponse « ERREUR », pas « session terminée »)
function lireJeton_(jeton) {
  const m = String(jeton || '').match(/^([a-z0-9_-]{2,30})\.([pt])\.(\d{1,9})\.(\d{10,16})\.([A-Za-z0-9_-]{20,})$/);
  if (!m) return null;
  if (!egaux_(signer_(m[1] + '.' + m[2] + '.' + m[3] + '.' + m[4]), m[5])) return null;
  if (m[2] !== codeEnv_()) return null;
  if (Number(m[4]) < maintenant_()) return null;
  return { id: m[1], ver: Number(m[3]), exp: Number(m[4]) };
}

// ── Onglet Utilisateurs, lu une fois par requête ──
let UTILISATEURS_ = null;
function utilisateurs_() {
  if (UTILISATEURS_) return UTILISATEURS_;
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_UTILISATEURS);
  if (!sh) throw new Error('Onglet « ' + SHEET_UTILISATEURS + ' » absent : lancer preparerOngletsLot2()');
  const lignes = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, COL_U.etat).getValues() : [];
  const parId = {}, vus = {}, doublons = {};
  lignes.forEach((r, i) => {
    const id = normaliserId_(r[COL_U.id - 1]);
    if (!id) return;
    if (vus[id]) doublons[id] = true;
    vus[id] = true;
    parId[id] = { ligne: i + 2, id: id, brut: String(r[COL_U.id - 1]), nom: String(r[COL_U.nom - 1] || '').trim(),
      role: String(r[COL_U.role - 1] || '').trim(), actif: r[COL_U.actif - 1] === true,
      tousCoche: r[COL_U.tous - 1] === true, valeurs: r };
  });
  UTILISATEURS_ = { sh: sh, lignes: lignes, parId: parId, doublons: doublons };
  return UTILISATEURS_;
}
function compteUtilisable_(u, id) {
  const l = u.parId[id];
  return !!l && !u.doublons[id] && l.actif && ROLES.indexOf(l.role) > -1 && idCompteValide_(id);
}
function profil_(ligne) {
  return { id: ligne.id, nom: ligne.nom, role: ligne.role,
    tous: ROLES_TOUS_CHANTIERS.indexOf(ligne.role) > -1 || ligne.tousCoche,
    conducteur: ROLES_TOUS_CHANTIERS.indexOf(ligne.role) > -1 };
}
function ecrireEtat_(ligne, texte) {
  try { utilisateurs_().sh.getRange(ligne, COL_U.etat).setValue(cellule_(texte)); } catch (e) { console.error('ecrireEtat_ :', e.message); }
}

// ── Qui fait la requête ? ──
// Renvoie { compte } (profil + jetonNeuf éventuel), { sans: true } (pas de jeton, transition ouverte) ou { refus: réponse }
// Codes : JETON_INVALIDE (la page efface le jeton), CONNEXION_REQUISE, COMPTE_REFUSE (jeton gardé),
// COMPTES_INDISPONIBLES (problème du serveur : jeton gardé, la page réessaie comme après une coupure de réseau)
const REFUS_INDISPONIBLE = { ok: false, code: 'COMPTES_INDISPONIBLES', message: MSG_ERREUR_COMPTES };
function identifier_(corps) {
  const jeton = corps && corps.jeton;
  let ouverte = false;
  try { ouverte = transitionOuverte_(); } catch (e) { return { refus: REFUS_INDISPONIBLE }; }
  if (!jeton) return ouverte ? { sans: true } : { refus: { ok: false, code: 'CONNEXION_REQUISE', message: MSG_CONNEXION } };
  try {
    // Jeton faux, expiré ou révoqué (« Déconnecter », « Réinitialiser », nouveau mot de passe) : la page l'efface.
    // Pendant la transition, la requête passe quand même « sans compte » (comme une page qui n'a pas de jeton).
    const invalide = () => ouverte ? { sans: true, jetonInvalide: true }
      : { refus: { ok: false, code: 'JETON_INVALIDE', message: MSG_JETON } };
    const lu = lireJeton_(jeton);
    if (!lu) return invalide();
    const u = utilisateurs_();
    if (!u.parId[lu.id]) return invalide();                               // ligne supprimée
    const c = lireCompte_(lu.id);
    if (Number(c.ver || 1) !== lu.ver) return invalide();
    // Ligne en double, décochée « Actif », rôle mal tapé : refus, mais le jeton est GARDÉ (une faute de saisie dans le
    // Sheet, une fois corrigée, ne doit pas obliger à réinitialiser la personne). Pour révoquer : « Déconnecter ».
    // Les fiches et photos d'un compte refusé sont quand même acceptées (« désactive ») : la dernière fiche d'un gars
    // qui part ne reste pas bloquée dans son téléphone, et envoyer une fiche ne révèle rien.
    const ligneU = u.parId[lu.id];
    const recent = !c.inactifDepuis || maintenant_() - c.inactifDepuis < JOURS_FICHES_APRES_DESACTIVATION * 24 * 3600 * 1000;
    if (!compteUtilisable_(u, lu.id)) return { desactive: !ligneU.actif && !recent ? '' : lu.id, refus: { ok: false, code: 'COMPTE_REFUSE',
      message: 'Compte refusé pour l’instant (désactivé ou mal rempli dans le Sheet) : voyez avec le bureau. Vos fiches sont gardées.' } };
    const compte = profil_(u.parId[lu.id]);
    if (lu.exp - maintenant_() < (DUREE_JETON_JOURS - PROLONGER_APRES_JOURS) * 24 * 3600 * 1000) compte.jetonNeuf = fabriquerJeton_(lu.id, lu.ver);
    return { compte: compte };
  } catch (err) {
    // Onglet illisible, clé absente, Propriétés indisponibles : problème du SERVEUR, le téléphone garde son jeton.
    // Pendant la transition, une fiche passe quand même « sans compte ».
    console.error('identifier_ :', err.message);
    return { refus: REFUS_INDISPONIBLE, sansPossible: ouverte };
  }
}
// Ajoute le jeton neuf (prolongation) à une réponse
function avecJeton_(rep, compte) {
  if (compte && compte.jetonNeuf) rep.jeton = compte.jetonNeuf;
  return rep;
}

// ── Essais ratés : cache du script (pas de quota journalier ; une perte du cache remet seulement un compteur à zéro) ──
function cacheScript_() { return CacheService.getScriptCache(); }
function minutesBlocage_(id) {
  const jusqua = Number(cacheScript_().get('BLOQUE_' + id) || 0);
  return jusqua > maintenant_() ? Math.ceil((jusqua - maintenant_()) / 60000) : 0;
}
function noterEchec_(id) {
  const cache = cacheScript_();
  const heure = 'ECHECS_H_' + Math.floor(maintenant_() / 3600000);
  const globaux = Number(cache.get(heure) || 0) + 1;
  cache.put(heure, String(globaux), 3700);
  if (globaux > ECHECS_GLOBAUX_HEURE) {
    alerte_('Plus de ' + ECHECS_GLOBAUX_HEURE + ' connexions ratées en une heure sur Loué App (dernier identifiant essayé : « '
      + String(id).slice(0, 30) + ' »). Si personne de l’équipe n’est en train de se tromper, quelqu’un essaie de deviner des mots de passe : '
      + 'les identifiants visés se bloquent 15 min à chaque série de 5 essais. Les téléphones déjà connectés ne sont pas touchés.', 'connexions');
  }
  if (!idCompteValide_(id)) return;
  const n = Number(cache.get('ECHECS_' + id) || 0) + 1;
  if (n >= ESSAIS_AVANT_BLOCAGE) {
    cache.put('BLOQUE_' + id, String(maintenant_() + BLOCAGE_MIN * 60000), BLOCAGE_MIN * 60 + 60);
    cache.remove('ECHECS_' + id);
    // État écrit tout de suite dans le Sheet (sinon au passage suivant de traiterComptes, jusqu'à 10 min) ;
    // seulement pour un compte qui existe (un identifiant inventé n'écrit rien). traiterComptes l'effacera au déblocage.
    try {
      const l = utilisateurs_().parId[id];
      if (l) {
        // Sous le verrou du script (le même que traiterComptes) : jamais d'État écrit en même temps que « Réinitialiser » ;
        // verrou pas libre en 2 s : traiterComptes écrira l'état à son passage
        const v = LockService.getScriptLock();
        const deja = !!(v.hasLock && v.hasLock());
        if (deja || v.tryLock(2000)) {
          try { ecrireEtat_(l.ligne, 'bloqué ' + BLOCAGE_MIN + ' min (5 essais ratés) — « Réinitialiser » débloque'); }
          finally { if (!deja) v.releaseLock(); }
        }
      }
    } catch (e) { console.error('noterEchec_ :', e.message); }
  } else {
    cache.put('ECHECS_' + id, String(n), BLOCAGE_MIN * 60);
  }
}
function effacerEchecs_(id) { const c = cacheScript_(); c.remove('ECHECS_' + id); c.remove('BLOQUE_' + id); }

// ── Connexion ──
const MSG_FAUX = 'Identifiant ou mot de passe incorrect.';
function refusConnexion_(message, code) { return { ok: false, code: code || 'REFUS', message: message }; }

// Vérifie identifiant + mot de passe (choisi ou provisoire). Renvoie { ligne, compte, provisoire } ou { refus }
function verifierIdentite_(identifiant, mdp) {
  const id = normaliserId_(identifiant);
  mdp = String(mdp || '');
  if (!idCompteValide_(id) || !mdp || mdp.length > 200) { noterEchec_(id); return { refus: refusConnexion_(MSG_FAUX) }; }
  let u, c;
  try { u = utilisateurs_(); cleJeton_(); c = u.parId[id] ? lireCompte_(id) : null; }
  catch (err) { console.error('verifierIdentite_ :', err.message); return { refus: { ok: false, code: 'COMPTES_INDISPONIBLES', message: 'Serveur indisponible : réessayez dans quelques minutes.' } }; }
  const ligne = u.parId[id];
  // Blocage d'abord, pour TOUT essai (provisoire compris) ; un essai pendant le blocage compte dans l'alerte globale.
  // « Réinitialiser » débloque.
  const bloque = minutesBlocage_(id);
  if (bloque) {
    noterEchec_('');
    return { refus: refusConnexion_('Trop d’essais : identifiant bloqué encore ' + bloque + ' min. '
      + 'Le bureau peut le débloquer tout de suite (case « Réinitialiser le mot de passe »).', 'BLOQUE') };
  }
  // Toujours deux calculs d'empreinte (provisoire et mot de passe, ou calculs factices) : le temps de réponse ne dit rien
  const n = iterations_();
  const provBon = c && c.prov ? verifierEmpreinte_(mdp, c.prov) : (empreinte_(mdp, 'calcul-factice-1', n), false);
  const empBon = c && c.emp ? verifierEmpreinte_(mdp, c) : (empreinte_(mdp, 'calcul-factice-2', n), false);
  const provOk = provBon && c.prov.exp > maintenant_();
  if (provBon && !provOk) return { refus: refusConnexion_('Mot de passe provisoire expiré (48 h) : demandez-en un autre au bureau.', 'PROVISOIRE_EXPIRE') };
  const bon = provOk || empBon;
  if (!bon) { noterEchec_(id); return { refus: refusConnexion_(MSG_FAUX) }; }
  // Bon mot de passe : on peut dire pourquoi ça bloque encore
  if (u.doublons[id]) return { refus: refusConnexion_('Cet identifiant est en double dans le Sheet : prévenez le bureau.') };
  if (!ligne.actif) return { refus: refusConnexion_('Compte désactivé : voyez avec le bureau.') };
  if (ROLES.indexOf(ligne.role) < 0) return { refus: refusConnexion_('Rôle du compte non rempli dans le Sheet : prévenez le bureau.') };
  effacerEchecs_(id);
  return { ligne: ligne, compte: c, provisoire: provOk };
}

function connexion_(corps) {
  const v = verifierIdentite_(corps.identifiant, corps.motDePasse);
  if (v.refus) return v.refus;
  if (v.provisoire) return { ok: false, code: 'NOUVEAU_MDP', message: 'Choisissez votre mot de passe (8 caractères au moins).' };
  noterPremiereConnexion_();
  ecrireEtat_(v.ligne.ligne, 'connecté le ' + texteDate_(maintenant_()));
  return { ok: true, code: 'CONNECTE', message: 'Connecté', data: { jeton: fabriquerJeton_(v.ligne.id, Number(v.compte.ver || 1)), profil: profil_(v.ligne) } };
}

// Changer de mot de passe (premier choix après un provisoire, ou changement volontaire)
function motDePasse_(corps) {
  const v = verifierIdentite_(corps.identifiant, corps.ancien);
  if (v.refus) return v.refus;
  const nouveau = String(corps.nouveau || '');
  const raison = refusMotDePasse_(nouveau, v.ligne.id) || (nouveau === String(corps.ancien) ? 'Choisissez un mot de passe différent de l’ancien.' : '');
  if (raison) return { ok: false, code: 'MDP_REFUSE', message: raison };
  const verrou = LockService.getScriptLock();   // court : deux téléphones qui changent le même mot de passe en même temps
  if (!verrou.tryLock(10000)) return { ok: false, code: 'COMPTES_INDISPONIBLES', message: 'Serveur occupé : réessayez dans une minute.' };
  let c;
  try {
    c = lireCompte_(v.ligne.id);
    const e = nouvelleEmpreinte_(nouveau);
    c.emp = e.emp; c.sel = e.sel; c.n = e.n;
    delete c.prov;
    c.ver = Number(c.ver || 1) + 1;           // les autres téléphones de la personne devront se reconnecter
    ecrireCompte_(v.ligne.id, c);
  } finally { verrou.releaseLock(); }
  try {
    utilisateurs_().sh.getRange(v.ligne.ligne, COL_U.provisoire, 1, 2).setValues([['', '']]);
  } catch (e) { console.error('motDePasse_ :', e.message); }
  noterPremiereConnexion_();
  ecrireEtat_(v.ligne.ligne, 'mot de passe choisi le ' + texteDate_(maintenant_()));
  return { ok: true, code: 'CONNECTE', message: 'Mot de passe enregistré', data: { jeton: fabriquerJeton_(v.ligne.id, c.ver), profil: profil_(v.ligne) } };
}

// ── Chantiers visibles par un compte ──
function lignesChantiers_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_CHANTIERS);
  if (!sh || sh.getLastRow() < 2) return [];
  const larg = Math.max(4, Math.min(11, sh.getLastColumn ? sh.getLastColumn() : 4));
  return sh.getRange(2, 1, sh.getLastRow() - 1, larg).getValues().filter(r => String(r[0] || '').trim());
}
// Noms des chantiers cochés pour un identifiant dans « Accès chantiers » (en minuscules)
function chantiersCoches_(id) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_ACCES);
  if (!sh || sh.getLastRow() < 2) return {};
  const larg = sh.getLastColumn();
  const entetes = sh.getRange(1, 1, 1, larg).getValues()[0].map(normaliserId_);
  const col = entetes.indexOf(id);
  if (col < 2) return {};
  const res = {};
  sh.getRange(2, 1, sh.getLastRow() - 1, larg).getValues().forEach(r => { if (r[col] === true) res[cleChantier_(r[0])] = true; });
  return res;
}
function chantierObjet_(r) {
  return { nom: String(r[0] || '').trim(), reference: String(r[1] || ''), statut: String(r[2] || ''), conducteur: String(r[3] || ''),
    numero: String(r[4] || ''), nomCourt: String(r[5] || ''), adresse: String(r[6] || '') };
}
// LES DEUX SEULES FONCTIONS qui décident quels chantiers un compte peut voir et lire (documents, notes, carnet,
// récapitulatif passent tous par elles). Lot 12 : le réglage « Tous les comptes ouvrent tous les chantiers »
// (Reglages.gs) n'est lu qu'ici. Éteint (ou illisible) : exactement le comportement d'avant le lot 12.
//   « mien » = le chantier va tout seul dans « Mes chantiers » de l'accueil (une fois : le téléphone tient les étoiles) ;
//   « planifie » (Planifies.gs) = le gars y est planifié : même effet, à chaque nouvelle série.
function chantiersVisibles_(compte) {
  const lignes = lignesChantiers_();
  if (compte.tous) {
    const moi = String(compte.nom || '').trim().toLowerCase();
    return planifMarquer_(compte, lignes.map(r => Object.assign(chantierObjet_(r), {
      mien: compte.conducteur ? String(r[3] || '').trim().toLowerCase() === moi : String(r[2] || '').trim() !== 'Terminé' })));
  }
  const coches = chantiersCoches_(compte.id);
  const enCours = r => String(r[2] || '').trim() !== 'Terminé';
  // Réglage allumé : TOUS les chantiers, « Terminé » compris (décision de Franck du 19/11/2026 : visibles, en bas de la
  // liste, grisés — c'est la page qui les range). Une case cochée met encore le chantier dans « Mes chantiers ».
  if (tousChantiersOuverts_()) {
    return planifMarquer_(compte, lignes.map(r => Object.assign(chantierObjet_(r), { mien: !!coches[cleChantier_(r[0])] && enCours(r) })));
  }
  return planifMarquer_(compte, lignes.filter(r => coches[cleChantier_(r[0])] && enCours(r))
    .map(r => Object.assign(chantierObjet_(r), { mien: true })));
}
function peutLireChantier_(compte, nom) {
  if (compte.tous) return true;
  // Réglage allumé : tout chantier DE LA LISTE (un nom inconnu reste refusé)
  if (tousChantiersOuverts_()) return !!ligneChantier_(nom);
  return !!chantiersCoches_(compte.id)[cleChantier_(nom)];
}

// ── Actions de l'API réservées aux comptes ──
function moi_(compte) {
  return avecJeton_({ ok: true, code: 'OK', message: 'Bonjour ' + compte.nom, data: {
    profil: { id: compte.id, nom: compte.nom, role: compte.role, tous: compte.tous, conducteur: compte.conducteur },
    chantiers: chantiersVisibles_(compte),
    series: serPourAccueil_(compte),   // lot 16 : { allume, atelier, conducteur } (la tuile « Séries d'atelier » de l'accueil)
    commander: demPourAccueil_(),      // v11.11 : { allume } (la tuile « À commander », cachée tant que l'interrupteur est éteint)
    transitionJusquau: finTransition_() } }, compte);
}
function listes_(compte) {
  const d = donneesListes_();
  // Les fiches ne proposent pas un chantier « Terminé » à un poseur (comme avant le lot 12) : s'il en tape un, la page
  // lui demande de confirmer, comme pour tout chantier hors de sa liste
  d.chantiers = chantiersVisibles_(compte).filter(c => compte.tous || String(c.statut || '').trim() !== 'Terminé');
  d.partiel = !compte.tous;   // la page demande confirmation pour un chantier hors de la liste
  // Lot 16 : les types de série proposés sur la fiche de fabrication (liste vide = réglage éteint : la page ne montre rien)
  try { d.typesSerie = seriesAllume_() ? serTypes_().types.map(t => t.type) : []; } catch (e) { d.typesSerie = []; }
  return avecJeton_({ ok: true, code: 'OK', message: 'Listes', data: d }, compte);
}
function dossiersCompte_(compte, nom) {
  if (nom !== '__PLANNING__' && !peutLireChantier_(compte, nom)) {
    return { ok: false, code: 'INTERDIT', message: 'Ce chantier ne fait pas partie de vos chantiers : voyez avec le bureau.' };
  }
  return avecJeton_({ ok: true, code: 'OK', message: 'Documents', data: { dossiers: lireDossiers_(nom) } }, compte);
}

// ══════════════════════════════════════════════════════════
// PÉRIODE DE TRANSITION : 15 jours où l'ancienne façon d'envoyer (sans compte) reste acceptée
// ══════════════════════════════════════════════════════════
// Première connexion réussie = les pages du lot 2 sont en service (sert au rappel « transition pas démarrée »)
function noterPremiereConnexion_() {
  try {
    const props = PropertiesService.getScriptProperties();
    if (!props.getProperty('PREMIERE_CONNEXION')) props.setProperty('PREMIERE_CONNEXION', String(maintenant_()));
  } catch (e) {}
}
function transitionOublieeDepuis_() {
  const pc = Number(propriete_('PREMIERE_CONNEXION') || 0);
  return !finTransition_() && pc && maintenant_() - pc > 7 * 24 * 3600 * 1000 ? pc : 0;
}
function finTransition_() { const v = Number(propriete_('FIN_TRANSITION') || 0); return v || null; }
// Pas encore commencée (fin non posée) : tout ce qui marchait au lot 1 continue de marcher
function transitionOuverte_() { const fin = finTransition_(); return !fin || maintenant_() < fin; }

function demarrerTransition() {
  const props = PropertiesService.getScriptProperties();
  if (finTransition_()) {
    const m = 'La transition a déjà commencé : fin le ' + texteDate_(finTransition_()) + '. (prolongerTransition() pour ajouter 7 jours.)';
    Logger.log(m); return m;
  }
  props.setProperty('FIN_TRANSITION', String(maintenant_() + DUREE_TRANSITION_JOURS * 24 * 3600 * 1000));
  props.deleteProperty('ALERTE_TRANSITION_FAITE');
  const m = '✅ Transition commencée : sans compte, l’appli marche encore jusqu’au ' + texteDate_(finTransition_())
    + '. Vous recevrez un mail 3 jours avant. Qui utilise encore l’appli sans compte : onglet « ' + SHEET_SANS_COMPTE + ' ».';
  Logger.log(m); return m;
}
function prolongerTransition() {
  const fin = finTransition_();
  if (!fin) { const m = 'La transition n’a pas commencé : rien à prolonger (demarrerTransition()).'; Logger.log(m); return m; }
  PropertiesService.getScriptProperties().setProperty('FIN_TRANSITION', String(Math.max(fin, maintenant_()) + 7 * 24 * 3600 * 1000));
  PropertiesService.getScriptProperties().deleteProperty('ALERTE_TRANSITION_FAITE');
  const m = '✅ Transition prolongée jusqu’au ' + texteDate_(finTransition_()) + '.';
  Logger.log(m); return m;
}
// Copie TEST seulement : pour essayer ce qui se passe après la transition
function finirTransitionMaintenant() {
  if (propriete_('ENVIRONNEMENT') !== 'TEST') {
    const m = 'Refusé : finirTransitionMaintenant() ne sert qu’à la copie TEST (propriété ENVIRONNEMENT = TEST).';
    Logger.log(m); return m;
  }
  PropertiesService.getScriptProperties().setProperty('FIN_TRANSITION', String(maintenant_() - 1000));
  const m = '✅ TEST : transition terminée, les requêtes sans compte sont maintenant refusées.';
  Logger.log(m); return m;
}

// ── Journal « Sans compte » ──
// fiche : une ligne (200 par jour au plus) ; lectures : un compteur par jour dans le cache, recopié par traiterComptes()
const SORTES_LECTURE = ['listes', 'dossiers', 'planning', 'photo'];
function noterSansCompte_(sorte, donnees) {
  try {
    const cache = cacheScript_();
    if (sorte !== 'fiche') {
      const cle = 'SC_' + jour_() + '_' + sorte;
      cache.put(cle, String(Number(cache.get(cle) || 0) + 1), 6 * 3600);
      return;
    }
    const cleF = 'SCF_' + jour_();
    const n = Number(cache.get(cleF) || 0) + 1;
    cache.put(cleF, String(n), 6 * 3600);
    if (n > MAX_SANS_COMPTE_PAR_JOUR) return;
    const d = donnees || {};
    const nomSaisi = [d.auteur, d.redacteur, d.poseur, d.demandeur, d.nomLoue, d.signataireLoue].filter(Boolean).map(String).join(' / ').slice(0, 100);
    feuille_(SHEET_SANS_COMPTE, ['Date', 'Sorte', 'Fiche', 'Chantier', 'Nom saisi dans la fiche', 'Nombre'])
      .appendRow([new Date(maintenant_()), 'fiche', String(d.type || ''), String(d.chantier || ''), nomSaisi, 1].map(cellule_));
  } catch (e) { console.error('noterSansCompte_ :', e.message); }
}
function recopierCompteursSansCompte_() {
  const cache = cacheScript_();
  const jours = [jour_(), Utilities.formatDate(new Date(maintenant_() - 24 * 3600 * 1000), 'Europe/Paris', 'yyyy-MM-dd')];
  let sh = null, valeurs = null;
  jours.forEach(j => SORTES_LECTURE.forEach(sorte => {
    const cle = 'SC_' + j + '_' + sorte;
    const n = Number(cache.get(cle) || 0);
    if (!n) return;
    if (!sh) {
      sh = feuille_(SHEET_SANS_COMPTE, ['Date', 'Sorte', 'Fiche', 'Chantier', 'Nom saisi dans la fiche', 'Nombre']);
      valeurs = sh.getLastRow() > 1 ? sh.getRange(2, 2, sh.getLastRow() - 1, 5).getValues() : [];   // lu une seule fois
    }
    const etiquette = 'lectures ' + sorte + ' du ' + j;
    let i = valeurs.length - 1;
    while (i >= 0 && valeurs[i][0] !== etiquette) i--;
    if (i >= 0) { valeurs[i][4] = Number(valeurs[i][4] || 0) + n; sh.getRange(i + 2, 6).setValue(valeurs[i][4]); }
    else { sh.appendRow([new Date(maintenant_()), etiquette, '', '', '', n]); valeurs.push([etiquette, '', '', '', n]); }
    // Écrit : on retire du cache ce qui vient d'être recopié (ce qui est arrivé entre-temps reste compté)
    cache.put(cle, String(Math.max(0, Number(cache.get(cle) || 0) - n)), 6 * 3600);
  }));
}

// ══════════════════════════════════════════════════════════
// CASES DU SHEET : Réinitialiser, Déconnecter ; onglet « Accès chantiers » ; alerte de fin de transition
// Lancé par le déclencheur « à la modification » (immédiat sur PC) et toutes les 10 min (secours, téléphone)
// ══════════════════════════════════════════════════════════
function surModificationSheet(e) {
  try {
    const r = e && e.range;
    if (!r || r.getSheet().getName() !== SHEET_UTILISATEURS || r.getColumn() > COL_U.tous) return;   // rien à voir : arrêt immédiat
  } catch (err) { return; }
  traiterComptes();
}

function traiterComptes() {
  const verrou = LockService.getScriptLock();   // le même que motDePasse_ : jamais les deux en même temps sur un compte
  if (!verrou.tryLock(20000)) return 'occupé';
  try {
    UTILISATEURS_ = null;
    const u = utilisateurs_();
    const maintenant = maintenant_();
    u.lignes.forEach((r, i) => {
      const ligne = i + 2;
      const id = normaliserId_(r[COL_U.id - 1]);
      if (!id) return;
      const etatAvant = String(r[COL_U.etat - 1] || '');
      let etat = etatAvant;
      // Seules les cases TRAITÉES sont réécrites (jamais toute la ligne : une case cochée par Franck pendant ce passage
      // n'est pas effacée ; elle sera traitée au passage suivant)
      const ecrire = (col, v) => { const p = u.sh.getRange(ligne, col); if (col === COL_U.provisoire || col === COL_U.valable) p.setNumberFormat('@'); p.setValue(v); };
      const actifBrut = r[COL_U.actif - 1];
      if (/^identifiant (invalide|en double)|^« Actif »/.test(etat)) etat = '';   // problème corrigé depuis : message effacé
      if (!idCompteValide_(id)) { etat = 'identifiant invalide : minuscules, chiffres, - ou _ seulement (2 à 30)'; }
      else if (u.doublons[id]) { etat = 'identifiant en double : corrigez l’une des lignes'; }
      else if (actifBrut !== true && actifBrut !== false && String(actifBrut).trim() !== '') {
        etat = '« Actif » n’est pas une case à cocher : sélectionnez la case, puis Insertion → Case à cocher';
      } else {
        // Date de désactivation (les fiches du téléphone sont encore acceptées 7 jours après)
        const cc = lireCompte_(id);
        if (actifBrut !== true && !cc.inactifDepuis) { cc.inactifDepuis = maintenant; ecrireCompte_(id, cc); }
        if (actifBrut === true && cc.inactifDepuis) { delete cc.inactifDepuis; ecrireCompte_(id, cc); }
        const reinit = r[COL_U.reinit - 1] === true, deco = r[COL_U.deconnecter - 1] === true;
        let c = lireCompte_(id);
        const expire = !reinit && c.prov && c.prov.exp <= maintenant;
        let prov = '';
        if (reinit || deco || expire) {
          c = lireCompte_(id);   // relu juste avant d'écrire (un mot de passe vient peut-être d'être choisi)
          if (reinit) {
            prov = motDePasseProvisoire_();
            c.prov = Object.assign(nouvelleEmpreinte_(prov), { exp: maintenant + DUREE_PROVISOIRE_H * 3600 * 1000 });
            delete c.emp; delete c.sel; delete c.n;   // l'ancien mot de passe ne marche plus (téléphone volé, mot de passe divulgué)
            c.ver = Number(c.ver || 1) + 1;
            effacerEchecs_(id);
          } else if (expire && c.prov && c.prov.exp <= maintenant) delete c.prov;
          if (deco) c.ver = Number(c.ver || 1) + 1;
          ecrireCompte_(id, c);
        }
        if (reinit) {
          ecrire(COL_U.provisoire, prov); ecrire(COL_U.valable, texteDate_(c.prov.exp)); ecrire(COL_U.reinit, false);
          etat = 'provisoire créé le ' + texteDate_(maintenant) + ' : à donner à la personne (valable 48 h)';
        } else if (expire) {
          ecrire(COL_U.provisoire, ''); ecrire(COL_U.valable, '');
          etat = c.emp ? 'provisoire expiré (son mot de passe actuel marche toujours)' : 'provisoire expiré : cochez « Réinitialiser » pour en créer un autre';
        }
        if (deco) { ecrire(COL_U.deconnecter, false); etat = 'téléphones déconnectés le ' + texteDate_(maintenant); }
        const bloque = minutesBlocage_(id);
        if (bloque && etat.indexOf('bloqué') < 0) etat = 'bloqué ' + bloque + ' min (5 essais ratés) — « Réinitialiser » débloque';
        else if (!bloque && /^bloqué/.test(etat)) etat = '';
        if (!c.emp && !c.prov && !etat) etat = 'pas encore de mot de passe : cochez « Réinitialiser »';
      }
      if (etat !== etatAvant) u.sh.getRange(ligne, COL_U.etat).setValue(cellule_(etat));
    });
    synchroniserAcces_(u);
    reglagesEtat_();           // lot 12 : ce que l'appli a compris du réglage « tous les chantiers », écrit dans l'onglet Réglages
    recopierCompteursSansCompte_();
    alerteFinTransition_();
    if (transitionOublieeDepuis_()) alerte_('Les comptes Loué App servent depuis le ' + texteDate_(transitionOublieeDepuis_())
      + ', mais la période de transition n’est pas démarrée : l’appli accepte toujours les envois sans compte. '
      + 'Quand tous les gars sont connectés, lancez demarrerTransition() dans l’éditeur Apps Script (voir docs/lot2-procedure.md).', 'demarrage');
    return 'ok';
  } catch (err) {
    console.error('traiterComptes :', err.message);
    return 'erreur : ' + err.message;
  } finally {
    UTILISATEURS_ = null;
    // Lot 10 : le récapitulatif « À commander » (Demandes.gs), après les comptes, SOUS LE MÊME VERROU (il n'est ni repris ni
    // rendu là-bas) et dans son propre try/catch : s'il plante, les comptes ont déjà été traités et le verrou est rendu ;
    // si le traitement des comptes a planté plus haut, le récapitulatif est lancé quand même.
    try { demRecapituler_(); } catch (err) { console.error('récapitulatif « À commander » :', err && err.message ? err.message : err); }
    // Lot 10b : le point du vendredi (PointVendredi.gs), même règle : sous le même verrou, dans son propre try/catch, après le
    // récapitulatif (l'un qui plante n'empêche ni l'autre, ni les comptes). Hors du vendredi après 14 h, il ne lit rien.
    try { venPasser_(); } catch (err) { console.error('point du vendredi :', err && err.message ? err.message : err); }
    verrou.releaseLock();
    // Lot 8d : les récapitulatifs des notes à refaire, APRÈS avoir rendu le verrou (une note peut partir pendant ce temps)
    recapPassage_();
    // Lot 12 : les chantiers du planning (éteint tant que la propriété PLANNING_SHEET_ID n'existe pas)
    REGLAGE_TOUS_LU_ = null; PLANIFIES_LUS_ = null;
    planifPassage_();
    // Lot 14 : un mail « absence acceptée » au conducteur qui n'a pas pu partir (ne fait rien s'il n'y en a pas)
    absPassage_();
    // Lot 16 : les séries d'atelier (registre à rattraper, envoi en panne, rappel des envois à vérifier) ; ne fait rien si le réglage est éteint
    seriesPassage_();
  }
}

// Onglet « Accès chantiers » : une ligne par chantier, une colonne par poseur / atelier ; ajouts seulement
function synchroniserAcces_(u) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_ACCES);
  if (!sh) {
    sh = feuille_(SHEET_ACCES, ['Chantier', 'Remarque (appli)']);
    try { sh.setFrozenColumns(2); } catch (e) {}
  }
  let larg = Math.max(2, sh.getLastColumn());
  const entetes = sh.getRange(1, 1, 1, larg).getValues()[0].map(normaliserId_);
  // Colonnes manquantes : poseurs / atelier actifs, sans la case « Tous les chantiers »
  const besoin = Object.keys(u.parId).filter(id => {
    const l = u.parId[id];
    return compteUtilisable_(u, id) && ROLES_TOUS_CHANTIERS.indexOf(l.role) < 0 && !l.tousCoche;
  }).filter(id => entetes.indexOf(id) < 0);
  const nbLignes = Math.max(0, sh.getLastRow() - 1);
  besoin.forEach(id => {
    larg++;
    if (sh.getMaxColumns && sh.getMaxColumns() < larg) sh.insertColumnsAfter(sh.getMaxColumns(), larg - sh.getMaxColumns());
    sh.getRange(1, larg).setValue(id).setFontWeight('bold');
    if (nbLignes) sh.getRange(2, larg, nbLignes, 1).insertCheckboxes();
  });
  // Lignes : chantiers manquants ajoutés, lignes orphelines signalées
  const chantiers = lignesChantiers_().map(r => String(r[0]).trim());
  const connus = {};
  chantiers.forEach(n => { connus[cleChantier_(n)] = true; });
  const presents = {};
  if (nbLignes) {
    const lignes = sh.getRange(2, 1, nbLignes, 2).getValues();
    lignes.forEach((r, i) => {
      const cle = cleChantier_(r[0]);
      if (!cle) return;
      presents[cle] = true;
      const remarque = connus[cle] ? '' : 'chantier absent de l’onglet Chantiers (renommé ?)';
      if (String(r[1]) !== remarque) sh.getRange(i + 2, 2).setValue(remarque);
    });
  }
  chantiers.filter(n => !presents[cleChantier_(n)]).forEach(n => {
    sh.appendRow([cellule_(n), '']);
    if (larg > 2) sh.getRange(sh.getLastRow(), 3, 1, larg - 2).insertCheckboxes();
  });
}

function alerteFinTransition_() {
  const fin = finTransition_();
  const props = PropertiesService.getScriptProperties();
  if (!fin || maintenant_() < fin - 3 * 24 * 3600 * 1000 || maintenant_() > fin || props.getProperty('ALERTE_TRANSITION_FAITE')) return;
  props.setProperty('ALERTE_TRANSITION_FAITE', '1');
  alerte_('La période de transition de Loué App se termine le ' + texteDate_(fin) + '. Ensuite, une fiche envoyée sans compte sera refusée '
    + '(elle reste gardée dans le téléphone). Utilisations sans compte des 3 derniers jours (au moins) : ' + resumeSansCompte_(3) + '. '
    + 'Détail dans l’onglet « ' + SHEET_SANS_COMPTE + ' ». Pour ajouter 7 jours : prolongerTransition() dans l’éditeur Apps Script.', 'transition');
}
function resumeSansCompte_(jours) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SANS_COMPTE);
  if (!sh || sh.getLastRow() < 2) return 'aucune';
  const limite = maintenant_() - jours * 24 * 3600 * 1000;
  let fiches = 0, lectures = 0;
  sh.getRange(2, 1, sh.getLastRow() - 1, 6).getValues().forEach(r => {
    if (!(r[0] instanceof Date) || r[0].getTime() < limite) return;
    if (r[1] === 'fiche') fiches++; else lectures += Number(r[5] || 0);
  });
  return fiches + ' fiche(s), ' + lectures + ' lecture(s)';
}

// ══════════════════════════════════════════════════════════
// MISE EN PLACE (une fois) : onglets et colonnes du lot 2
// ══════════════════════════════════════════════════════════
function preparerOngletsLot2() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const lignes = [];
  // Utilisateurs
  const regle = l => SpreadsheetApp.newDataValidation().requireValueInList(l).setAllowInvalid(true).build();
  let sh = ss.getSheetByName(SHEET_UTILISATEURS);
  if (!sh) {
    sh = feuille_(SHEET_UTILISATEURS, ENTETES_UTILISATEURS);
    try { sh.setFrozenColumns(1); } catch (e) {}
    // Listes et cases sur 200 lignes, SEULEMENT à la création : dans Sheets, insertCheckboxes() remet chaque case à FAUX,
    // relancer la fonction décocherait les comptes
    const n = Math.min(199, sh.getMaxRows() - 1);
    sh.getRange(2, COL_U.role, n, 1).setDataValidation(regle(ROLES));
    const contacts = ss.getSheetByName(SHEET_CONTACTS);
    if (contacts && contacts.getMaxRows() > 1) sh.getRange(2, COL_U.nom, n, 1).setDataValidation(SpreadsheetApp.newDataValidation()
      .requireValueInRange(contacts.getRange(2, 1, contacts.getMaxRows() - 1, 1), true).setAllowInvalid(true).build());
    [COL_U.actif, COL_U.reinit, COL_U.deconnecter, COL_U.tous].forEach(c => sh.getRange(2, c, n, 1).insertCheckboxes());
    sh.getRange(2, COL_U.provisoire, n, 2).setNumberFormat('@');
    lignes.push('✅ Onglet « ' + SHEET_UTILISATEURS + ' » créé (cases et listes sur 200 lignes)');
  } else {
    lignes.push('Onglet « ' + SHEET_UTILISATEURS + ' » déjà présent (non modifié)');
    const remplies = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, COL_U.tous).getValues().filter(l => String(l[0]).trim()) : [];
    const sansCase = [COL_U.actif, COL_U.reinit, COL_U.deconnecter, COL_U.tous].filter(c => remplies.some(l => l[c - 1] !== true && l[c - 1] !== false));
    if (sansCase.length) lignes.push('❌ Colonne(s) ' + sansCase.map(c => String.fromCharCode(64 + c)).join(', ')
      + ' sans cases à cocher sur certaines lignes : sélectionnez ces cellules, puis Insertion → Case à cocher.');
  }
  // Accès chantiers
  if (!ss.getSheetByName(SHEET_ACCES)) {
    const a = feuille_(SHEET_ACCES, ['Chantier', 'Remarque (appli)']);
    try { a.setFrozenColumns(2); } catch (e) {}
    lignes.push('✅ Onglet « ' + SHEET_ACCES + ' » créé (rempli automatiquement dans les 10 min)');
  }
  // Intervenants (9a)
  if (!ss.getSheetByName(SHEET_INTERVENANTS)) { feuille_(SHEET_INTERVENANTS, ENTETES_INTERVENANTS); lignes.push('✅ Onglet « ' + SHEET_INTERVENANTS + ' » créé'); }
  // Chantiers : colonnes E à K, seulement si elles sont vides
  const ch = ss.getSheetByName(SHEET_CHANTIERS);
  if (ch) {
    const titres = ch.getRange(1, 5, 1, ENTETES_CHANTIERS_9A.length).getValues()[0];
    const occupees = titres.map((v, i) => String(v).trim() && String(v).trim() !== ENTETES_CHANTIERS_9A[i] ? String.fromCharCode(69 + i) + '1 (« ' + v + ' »)' : '').filter(Boolean);
    if (occupees.length) lignes.push('❌ Onglet Chantiers : cases déjà utilisées, rien n’est écrit : ' + occupees.join(', ') + '. Dites-le à Claude.');
    else {
      ch.getRange(1, 5, 1, ENTETES_CHANTIERS_9A.length).setValues([ENTETES_CHANTIERS_9A]).setFontWeight('bold');
      lignes.push('✅ Onglet Chantiers : colonnes E à K (' + ENTETES_CHANTIERS_9A.join(', ') + ')');
    }
    const statuts = {};
    if (ch.getLastRow() > 1) ch.getRange(2, 3, ch.getLastRow() - 1, 1).getValues().forEach(r => { const s = String(r[0]).trim(); if (s) statuts[s] = (statuts[s] || 0) + 1; });
    const autres = Object.keys(statuts).filter(s => STATUTS_CHANTIER.indexOf(s) < 0);
    ch.getRange(2, 3, Math.max(1, Math.min(ch.getLastRow() + 200, ch.getMaxRows() - 1)), 1).setDataValidation(regle(STATUTS_CHANTIER));
    lignes.push('Statuts : liste « ' + STATUTS_CHANTIER.join(' / ') + ' » (avertissement seulement).'
      + (autres.length ? ' Valeurs actuelles hors liste, à corriger à la main : ' + autres.join(', ') + '.' : ''));
  }
  // Envois : colonne « Auteur (compte) »
  const env = ss.getSheetByName(SHEET_ENVOIS);
  if (env && !String(env.getRange(1, 7).getValue()).trim()) { env.getRange(1, 7).setValue('Auteur (compte)'); lignes.push('✅ Envois : colonne G « Auteur (compte) »'); }
  lignes.push(propriete_('CLE_JETON') ? '✅ Clé des jetons présente' : '❌ Clé des jetons absente : lancer genererCle()');
  const m = lignes.join('\n');
  Logger.log(m); return m;
}

// Contrôles du lot 2, ajoutés à verifierConfig()
function verifierComptes_() {
  const lignes = [];
  const ok = (cond, texte) => lignes.push((cond ? '✅ ' : '❌ ') + texte);
  ok(!!propriete_('CLE_JETON'), 'Clé des jetons (sinon lancer genererCle)');
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  [SHEET_UTILISATEURS, SHEET_ACCES].forEach(n => ok(!!ss.getSheetByName(n), 'Onglet « ' + n + ' » (sinon lancer preparerOngletsLot2)'));
  try {
    const u = utilisateurs_();
    const n = Object.keys(u.parId).filter(id => compteUtilisable_(u, id)).length;
    lignes.push('Comptes actifs : ' + n + (Object.keys(u.doublons).length ? ' — ❌ en double : ' + Object.keys(u.doublons).join(', ') : ''));
  } catch (e) {}
  try {
    const moi = [emailAdmin_(), Session.getEffectiveUser().getEmail()].concat(ss.getOwner ? [ss.getOwner() && ss.getOwner().getEmail()] : [])
      .map(e => String(e || '').toLowerCase());
    const autres = ss.getEditors().map(x => String(x.getEmail()).toLowerCase()).filter(e => e && moi.indexOf(e) < 0);
    ok(!autres.length, autres.length ? 'Le Sheet peut être modifié par d’autres comptes (' + autres.join(', ')
      + ') : ils peuvent lire la clé secrète. Retirez-les du partage.' : 'Sheet modifiable par Franck seul');
  } catch (e) { lignes.push('Partage du Sheet : non vérifiable (' + e.message + ')'); }
  const fin = finTransition_();
  lignes.push(!fin ? (transitionOublieeDepuis_() ? '❌ ' : '') + 'Transition : pas commencée (tout marche encore sans compte ; demarrerTransition() quand tous les gars sont connectés)'
    : (maintenant_() < fin ? 'Transition : sans compte accepté jusqu’au ' + texteDate_(fin) : 'Transition terminée le ' + texteDate_(fin) + ' : sans compte refusé'));
  try {
    const recent = resumeSansCompte_(2);
    if (recent !== 'aucune' && recent !== '0 fiche(s), 0 lecture(s)') lignes.push('⚠ Utilisation sans compte dans les dernières 48 h : ' + recent + ' (onglet « ' + SHEET_SANS_COMPTE + ' »)');
  } catch (e) {}
  lignes.push('Hachage : ' + iterations_() + ' itérations (mesurerHachage pour régler)');
  return lignes.join('\n');
}

// Mesure du temps de hachage (à lancer sur TEST) : conseille un nombre d'itérations pour ≈ 0,3 s
function mesurerHachage() {
  const essai = 1000;
  const debut = Date.now();
  empreinte_('mesure-du-temps', 'sel-de-mesure', essai);
  const ms = Math.max(1, Date.now() - debut);
  const conseil = Math.max(200, Math.round(essai * 300 / ms / 100) * 100);
  const m = essai + ' itérations : ' + ms + ' ms. Conseil pour ≈ 0,3 s : HACHAGE_ITERATIONS = ' + conseil
    + ' (Paramètres du projet → Propriétés du script). Les comptes existants gardent leur réglage.';
  Logger.log(m); return m;
}

// ████ Api.gs ████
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

// ████ Documents.gs ████
// ═══════════════════════════════════════════════════════════════
// Loué App — Documents.gs : fabrication des PDF et envois par type de fiche
// Les fichiers .gs du projet partagent les mêmes constantes et fonctions.
// ═══════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
// PDF D'UN MODÈLE, CONTRÔLÉ (lot 1, retouche R1)
// Le modèle place les photos d'après une ESTIMATION de la hauteur du contenu (photo de la page 1) et la zone utile
// d'une page A4 (pages de photos). Le moteur PDF de Google n'est pas exactement celui de l'aperçu : on compte les pages
// du PDF obtenu. Une page de plus que prévu (photo rejetée, page blanche) → on refait le PDF UNE fois, avec le format
// de page réel, la photo de la page 1 sur une page à elle et des pages de photos moins hautes, et on garde celui des
// deux qui a le moins de pages. (Quelques secondes de plus, rarement ; aussi pour un texte de plusieurs pages.)
// ═══════════════════════════════════════════════════════════════
function pdfDuModele_(modele, d, nom) {
  const html = modele(d, esc_);
  const blob = HtmlService.createHtmlOutput(html).getAs('application/pdf').setName(nom);
  if (html.indexOf('data-mep=') < 0) return blob;   // pas de photo : rien à contrôler
  const info = infoPdf_(blob);
  if (!info.pages) { console.log('Mise en page : nombre de pages illisible dans le PDF de Google, contrôle impossible'); return blob; }
  const prevues = pagesPrevues_(html);
  if (info.pages <= prevues) return blob;
  const d2 = Object.assign({}, d, { _mepSansPage1: true, _mepMargeEnPlus: 10 });
  if (info.l && info.h) d2._mepFormat = { l: info.l, h: info.h };
  const html2 = modele(d2, esc_);
  const blob2 = HtmlService.createHtmlOutput(html2).getAs('application/pdf').setName(nom);
  const info2 = infoPdf_(blob2);
  // On compare les pages EN TROP (le PDF refait a normalement une page prévue de plus : la photo de la page 1
  // y a sa propre page) ; à égalité, le PDF refait est gardé (pages de photos moins hautes, format réel)
  const enTrop = info.pages - prevues, enTrop2 = info2.pages ? info2.pages - pagesPrevues_(html2) : Infinity;
  const garde2 = enTrop2 <= enTrop;
  console.log('Mise en page : ' + info.pages + ' pages pour ' + prevues + ' prévues (format ' + info.l + ' × ' + info.h + ' mm) ; '
    + 'refait : ' + (info2.pages || '?') + ' pages pour ' + pagesPrevues_(html2) + ' prévues → ' + (garde2 ? 'PDF refait gardé' : 'premier PDF gardé'));
  return garde2 ? blob2 : blob;
}
// Pages prévues : pages du contenu (estimées par le modèle) + une par saut de page des photos
function pagesPrevues_(html) {
  const contenu = Number((html.match(/data-mep-contenu="(\d+)"/) || [])[1] || 1);
  return contenu + (html.match(/page-break-before:always/g) || []).length;
}
// Nombre de pages et format (mm) d'un PDF, lus dans le fichier ; {} si illisible
function infoPdf_(blob) {
  let t = '';
  try { t = blob.getDataAsString('ISO-8859-1'); } catch (e) { return {}; }
  const pages = (t.match(/\/Type\s*\/Page(?![s\w])/g) || []).length;
  const m = t.match(/\/MediaBox\s*\[\s*([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s*\]/);
  const mm = x => Math.round(Number(x) * 25.4 / 72);
  return { pages: pages, l: m ? mm(m[3] - m[1]) : 0, h: m ? mm(m[4] - m[2]) : 0 };
}

// ═══════════════════════════════════════════════════════════════
// NOTE DE RÉUNION
// ═══════════════════════════════════════════════════════════════
// contexte (lot 8b) : { id (numéro de fiche créé par le téléphone), auteurId, auteurNom }. Absent pour une page d'avant le
// lot 1 (aucun numéro de fiche : la note part comme avant, sans numéro de compte rendu, car on ne saurait pas la reconnaître
// si elle était renvoyée).
function traiterNoteReunion(data, brut, contexte) {
  const now = new Date();
  // Lot 1 : PDF fabriqué par le modèle unique (modeles/note.js, copié dans Modeles.gs), le même que l'aperçu de la page
  const d = validerImages_(brut);
  if (!d.date) d.date = Utilities.formatDate(now, 'Europe/Paris', 'dd/MM/yyyy');

  // Lot 8 : la note est notée dans l'onglet « Comptes rendus » AVANT le PDF (une ligne, jamais deux fois la même fiche).
  // Serveur occupé (verrou) : rien n'est fabriqué ni envoyé, le téléphone garde la note et réessaie. Onglet illisible :
  // la note part quand même.
  const idFiche = contexte && contexte.id ? String(contexte.id) : '';
  const qui = contexte ? (contexte.auteurId ? (contexte.auteurNom || contexte.auteurId) + ' (' + contexte.auteurId + ')' : 'sans compte') : 'sans compte';
  if (idFiche) crEnregistrer_(idFiche, Object.assign({}, brut, { date: d.date }), qui);
  // Nouvelle page : « remarques » est le texte saisi, « commentaires » en est une copie lisible par un ancien serveur.
  // Ancienne page, ancienne fiche en attente : « commentaires » est le texte saisi.
  if (typeof brut.remarques === 'string') d.commentaires = brut.remarques;
  delete d.remarques;

  const nomPDF = nomFichier_(`Note_${brut.chantier||'—'}_${String(d.date).replace(/\//g,'-')}.pdf`);
  const blob   = pdfDuModele_(modele_note, d, nomPDF);   // fabriqué une seule fois (contrôlé : R1)

  // Classement Drive (lot 1.5 : dossier « note » de dossiers.json, 05 - CHANTIER/COMPTE RENDU par défaut)
  const fichier = classerDocument_('note', blob, brut.chantier, d.date);
  if (idFiche && fichier) crNoterPdf_(idFiche, fichier.getName());

  // Mail : textes échappés (data), le PDF en pièce jointe
  const chantier = data.chantier || '—', auteur = data.auteur || '—';
  const ligneObjet = data.objet ? '<tr><td style="color:#6A6460;padding:3px 14px 3px 0">Objet</td><td>' + data.objet + '</td></tr>' : '';
  const sujet = `[Loué App] Note de réunion — ${brut.chantier||'—'}${brut.objet?' — '+brut.objet:''}`;
  const corps = `<div style="font-family:Arial,sans-serif;font-size:13px">
    <p>Bonjour,</p>
    <p>Veuillez trouver <strong>en pièce jointe</strong> la note de réunion.</p>
    <table style="font-size:12px;border-collapse:collapse;margin:12px 0">
      <tr><td style="color:#6A6460;padding:3px 14px 3px 0">Chantier</td><td><strong>${chantier}</strong></td></tr>
      <tr><td style="color:#6A6460;padding:3px 14px 3px 0">Date</td><td>${esc_(d.date)}</td></tr>
      ${ligneObjet}
      <tr><td style="color:#6A6460;padding:3px 14px 3px 0">Rédigé par</td><td>${auteur}</td></tr>
    </table>
    <p style="color:#6A6460;font-size:11px;margin-top:16px">Loué App · ${Utilities.formatDate(now,'Europe/Paris','dd/MM/yyyy HH:mm')}</p>
  </div>`;

  // Destinataires choisis dans la page + copie au conducteur du chantier calculée par le serveur (sinon Franck) :
  // toujours au moins un destinataire, même chantier tapé à la main (comme le quitus, D1-13) — contrôlés par distribuer_
  // Lot 8 : toutes les adresses connues sont servies (lot 0). Le plafond de 10 adresses connues par note est tenu par la
  // page (« + Ajouter » refusé) : une note déjà en attente dans un téléphone garde donc tous ses destinataires.
  // Lot 5b : selon la propriété MAIL_UNIQUE, distribuer_ leur envoie un mail chacune (« non », le défaut) ou un seul mail
  // en copie cachée (« cache », « conducteur ») ; les adresses tapées à la main gardent toujours leur mail séparé.
  const adresses = (Array.isArray(brut.destinataires) ? brut.destinataires : []).concat([emailConducteurChantier_(brut.chantier) || emailAdmin_()]);
  distribuer_({
    fiche: 'note', chantier: brut.chantier, adresses: adresses,
    sujet: sujet, html: corps, fichier: fichier, nomPDF: nomPDF,
    texte: 'Bonjour,\n\nVeuillez trouver en pièce jointe la note de réunion — ' + (brut.chantier || '—') + '.\n\nLoué App',
    faireBlob: () => blob,
  });
}



// ═══════════════════════════════════════════════════════════════
// BORDEREAU (Organigramme ou Matériaux)
// ═══════════════════════════════════════════════════════════════
function traiterBordereau(data, brut) {
  const isOrga   = brut.type==='bordereau-orga';
  const nomPDF   = nomFichier_(`Bordereau_${isOrga?'Orga':'Mat'}_${brut.chantier||'—'}_${String(brut.date||'').replace(/\//g,'-')}.pdf`);
  // Lot 1 : PDF fabriqué par le modèle unique (modeles/bordereau.js, copié dans Modeles.gs), le même que l'aperçu de la page
  const blob = pdfDuModele_(modele_bordereau, validerImages_(brut), nomPDF);
  // Lot 0 : les bordereaux ont leur propre dossier (ils allaient par erreur dans « Quitus »)
  const fichier = classerDocument_(brut.type === 'bordereau-orga' ? 'bordereau-orga' : 'bordereau-materiaux', blob, brut.chantier, brut.date);
  const sujet = `[Loué App] ${isOrga?'Bordereau Organigramme':'Bordereau Matériaux'} — ${brut.chantier||'—'}`;
  // Copie au conducteur du chantier calculée par le serveur (sinon Franck) : toujours au moins un destinataire
  const adresses = (Array.isArray(brut.destinataires) ? brut.destinataires : []).concat([emailConducteurChantier_(brut.chantier) || emailAdmin_()]);
  distribuer_({
    fiche: brut.type, chantier: brut.chantier, adresses: adresses,
    sujet: sujet, texte: 'Bordereau — ' + (brut.chantier||'—') + '\n\nLoué App', fichier: fichier, nomPDF: nomPDF,
    faireBlob: () => blob,
  });
}

// ═══════════════════════════════════════════════════════════════
// QUITUS
// ═══════════════════════════════════════════════════════════════
function traiterQuitus(data, brut) {
  const chantierBrut    = (brut.chantier||'—') + (brut.precision ? ' — ' + brut.precision : '');
  const nomPDF   = nomFichier_(`Quitus_${chantierBrut}_${String(brut.date||'').replace(/\//g,'-')}.pdf`);
  // Lot 1 : PDF fabriqué par le modèle unique (modeles/quitus.js, copié dans Modeles.gs), le même que l'aperçu de la page
  const blob = pdfDuModele_(modele_quitus, validerImages_(brut), nomPDF);
  const fichier = classerDocument_('quitus', blob, brut.chantier, brut.date, brut.precision);
  const pdfUnique = () => blob;   // le même PDF sert au classement et aux mails
  const sujet = `[Loué App] Quitus — ${chantierBrut}`;
  // Copie au conducteur du chantier calculée par le serveur (sinon Franck) : toujours au moins un destinataire
  const adresses = (Array.isArray(brut.destinataires) ? brut.destinataires : []).concat([emailConducteurChantier_(brut.chantier) || emailAdmin_()]);
  distribuer_({
    fiche: 'quitus', chantier: brut.chantier, adresses: adresses,
    sujet: sujet, texte: `Quitus — ${chantierBrut}\n\nLoué App`, fichier: fichier, nomPDF: nomPDF,
    faireBlob: pdfUnique,
  });
}


// ═══════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════
function traiterFicheCotes(data, brut) {
  const now = new Date();

  // Enregistrement Sheet — protégé contre les erreurs (données brutes, formules neutralisées)
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_COTES);
    if(sheet) {
      (brut.lignes||[]).forEach(l => {
        sheet.appendRow([brut.ref||'', brut.chantier||'', brut.batiment||'', brut.auteur||'', brut.date||'',
          l.logt||'', l.piece||'', l.haut||'', l.lep||'', l.lhf||'',
          l.long||'', l.prof||'', l.pend||'', l.plinthe||'', l.sol||'',
          brut.socle||'', brut.commentaires||'', now].map(cellule_));
      });
    }
  } catch(err) { console.error('Sheet cotes:', err.message); }

  // Email — toujours exécuté
  envoyerEmailCotes(data, now, brut);
}

function envoyerEmailCotes(data, horodatage, brut) {
  // Destinataire calculé par le serveur : le conducteur choisi, sinon Franck
  const emailCond = emailContact_(brut.conducteur);
  const destinataires = [emailCond || emailAdmin_()];

  console.log('Email cotes — conducteur:', brut.conducteur, '| email:', emailCond);

  // Lot 1 : PDF fabriqué par le modèle unique (modeles/cotes.js, copié dans Modeles.gs), le même que l'aperçu de la page
  const htmlPDF = modele_cotes(validerImages_(brut), esc_);

  const nomPDF = nomFichier_(`Cotes_${brut.chantier||'—'}_${brut.date||''}.pdf`);

  // Classement Drive
  let fichier = null;
  const blobPdf = HtmlService.createHtmlOutput(htmlPDF).getAs('application/pdf').setName(nomPDF);
  try {
    fichier = classerDocument_('cotes', blobPdf, brut.chantier, brut.date);
  } catch(err) { console.error('Drive cotes:', err.message); }

  distribuer_({
    fiche: 'cotes', chantier: brut.chantier, adresses: destinataires,
    sujet: `[Loué App] Prise de cotes — ${brut.chantier||'—'}`, fichier: fichier, nomPDF: nomPDF,
    texte: 'Bonjour,\n\nVeuillez trouver ci-joint la fiche de prise de cotes.\n\nLoué App',
    faireBlob: () => blobPdf,
  });
}


// ═══════════════════════════════════════════════════════════════
// FICHE FABRICATION
// ═══════════════════════════════════════════════════════════════
// Lot 16 : contexte = ce que le serveur sait de la fiche (numéro, compte). Réglage « Séries d'atelier » ÉTEINT (ou absent) :
// tout se passe exactement comme avant ce lot. Allumé : numéro automatique pour tout compte actif (Series.gs).
function traiterFicheFabrication(data, brut, contexte) {
  if (seriesAllume_()) return serTraiterFiche_(data, brut, contexte);
  delete brut.typeSerie; delete data.typeSerie;   // éteint : la fiche part EXACTEMENT comme avant (pas de ligne « Type »)
  delete brut.tempsPrevu; delete data.tempsPrevu; // … ni de « Temps prévu » (lot 17)
  fabEnregistrerEtEnvoyer_(data, brut);
}
// La ligne de l'onglet Fabrication, puis le PDF, son rangement et les mails. Rend le fichier rangé dans Drive (ou null).
// options (lot 16, facultatif) : { adresses } = les destinataires décidés par le lot des séries ;
//   { mention } = une phrase ajoutée au mail (la copie du conducteur du chantier, à vérifier) ;
//   { avantRangement } = fonction appelée quand le PDF est prêt, juste avant son rangement dans Drive et les mails.
function fabEnregistrerEtEnvoyer_(data, brut, options) {
  const now = new Date();

  // Enregistrement Sheet — protégé contre les erreurs (données brutes, formules neutralisées)
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_FABRICATION);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_FABRICATION);
      const h = ['N° Série','Chantier','Auteur','Chef Atelier','Conducteur','Date','Délai','Zone','Réf. chantier','Nb Blocs','Commentaires','Horodatage'];
      sheet.appendRow(h);
      sheet.getRange(1,1,1,h.length).setBackground('#1A2B4A').setFontColor('white').setFontWeight('bold');
    }
    // Lot 6 : précision libre du délai, ajoutée EN FIN de ligne (les colonnes existantes ne bougent pas)
    if (!sheet.getRange(1,13).getValue()) {
      sheet.getRange(1,13).setValue('Précision délai').setBackground('#1A2B4A').setFontColor('white').setFontWeight('bold');
    }
    sheet.appendRow([brut.serie||'',brut.chantier||'',brut.auteur||'',brut.chefAtelier||'',brut.conducteur||'',
      brut.date||'',brut.delai||'',brut.zone||'',brut.refChantier||'',(brut.blocs||[]).length,brut.commentaires||'',now,
      brut.delaiPrecision||''].map(cellule_));
  } catch(err) { console.error('Sheet fabrication:', err.message); }

  // Photos uniquement dans le PDF — pas de stockage Drive séparé
  return envoyerEmailFabrication(data, now, brut, options);
}

function envoyerEmailFabrication(data, horodatage, brut, options) {
  // Destinataires calculés par le serveur : chef d'atelier (colonne G = O) + conducteur choisi
  const contacts = getContactsRaw();
  const chefRow  = contacts.find(r=>String(r[6]).toUpperCase()==='O');
  const emailChef = chefRow ? chefRow[2] : null;
  const emailCond = emailContact_(brut.conducteur);
  let destinataires = [...new Set([emailChef,emailCond].filter(Boolean))];
  if (!destinataires.length) destinataires.push(emailAdmin_());
  if (options && Array.isArray(options.adresses) && options.adresses.length) destinataires = options.adresses;   // lot 16

  // Lot 1 : PDF fabriqué par le modèle unique (modeles/fabrication.js, copié dans Modeles.gs), le même que l'aperçu de la page
  const nomPDF = nomFichier_(`Fab_${brut.chantier||'—'}${brut.serie?'_S'+brut.serie:''}_${brut.date||''}.pdf`);
  const blobPdf = pdfDuModele_(modele_fabrication, validerImages_(brut), nomPDF);
  if (options && typeof options.avantRangement === 'function') options.avantRangement();   // lot 16 : à partir d'ici, rien ne sera refait

  // Classement automatique (lot 1.5 : dossier « fabrication » de dossiers.json, 07 - ATELIER par défaut)
  let fichier = null;
  try {
    fichier = classerDocument_('fabrication', blobPdf, brut.chantier, brut.date, brut.serie ? 'S' + brut.serie : '');
  } catch(err) { console.error('Drive fabrication:', err.message); }

  const chantier = data.chantier||'—';
  const ligne = (titre, valeur) => `<tr><td style="color:#6A6460;padding:3px 14px 3px 0">${titre}</td><td>${valeur}</td></tr>`;
  const delaiHtml = `<strong style="color:#9A5600">${data.delai||'—'}</strong>` + (data.delaiPrecision ? ` — ${data.delaiPrecision}` : '');
  // Lot 16 (v11.8) : la phrase du lot des séries, quand la fiche vient d'un compte qui n'est ni conducteur ni admin
  const mention = options && options.mention ? String(options.mention) : '';
  const mentionHtml = mention ? '<p style="padding:8px 10px;background:#FFF6E0;border-left:4px solid #9A5600">' + esc_(mention) + '</p>' : '';
  const corps = `<div style="font-family:Arial,sans-serif;font-size:13px">
    <p>Bonjour,</p>
    <p>Veuillez trouver <strong>en pièce jointe</strong> la fiche de fabrication PDF.</p>
    ${mentionHtml}
    <table style="font-size:12px;border-collapse:collapse;margin:12px 0">
      ${ligne('Chantier', '<strong>' + chantier + '</strong>')}
      ${data.serie ? ligne('N° Série', '<strong>' + data.serie + '</strong>') : ''}
      ${data.typeSerie ? ligne('Type', data.typeSerie) : ''}
      ${data.tempsPrevu ? ligne('Temps prévu', data.tempsPrevu + ' h') : ''}
      ${ligne('Rédigé par', data.auteur||'—')}
      ${ligne('Date', data.date||'—')}
      ${ligne('Délai', delaiHtml)}
    </table>
    <p style="color:#6A6460;font-size:11px;margin-top:16px">Loué App · ${Utilities.formatDate(horodatage,'Europe/Paris','dd/MM/yyyy HH:mm')}</p>
  </div>`;

  // Lot 0 : chaque envoi est protégé (un échec de mail ne fait plus échouer toute la fiche)
  distribuer_({
    fiche: 'fabrication', chantier: brut.chantier, adresses: destinataires,
    sujet: `[Loué App] Fiche fabrication — ${brut.serie?'Série '+brut.serie+' — ':''}${brut.chantier||'—'}`,
    html: corps, fichier: fichier, nomPDF: nomPDF,
    texte: `Bonjour,\n\nFiche de fabrication en pièce jointe — ${brut.chantier||'—'}${brut.serie?' — Série '+brut.serie:''}.\n\n${mention ? mention + '\n\n' : ''}Loué App`,
    faireBlob: () => blobPdf,
  });
  return fichier;
}


// ═══════════════════════════════════════════════════════════════
// UTILITAIRES DRIVE
// ═══════════════════════════════════════════════════════════════

// Trouve ou crée un sous-dossier
function trouverOuCreerSousDossier(parent, nom) {
  const existing = parent.getFoldersByName(nom);
  while (existing.hasNext()) {
    const d = existing.next();
    if (!d.isTrashed()) return d;   // un dossier à la corbeille ne compte pas
  }
  return parent.createFolder(nom);
}

function getContactsRaw() {
  const sc = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_CONTACTS);
  return sc ? sc.getDataRange().getValues().slice(1).filter(r=>r[0]) : [];
}

// ══════════════════════════════════════════════════════════
// DEMANDE D'ABSENCE
// ══════════════════════════════════════════════════════════
function traiterAbsence(data, brut, contexte) {
  // Lot 14 : la ligne « Adresses de la direction » de l'onglet « Réglages » donne 1 à 3 adresses : la demande part à la
  // direction seule, avec ses deux boutons (Absences.gs). Sinon : tout ce qui suit, exactement comme avant — et si la ligne
  // existe mais ne donne aucune adresse, Franck est prévenu (une fois par jour au plus). Une panne de lecture : comme avant.
  let reglage = { installe: false, adresses: [] };
  try { reglage = absReglage_(); } catch (err) { console.error('Réglage de la direction illisible :', err.message); }
  if (reglage.adresses.length) return absTraiter_(brut, contexte || {}, reglage.adresses);
  if (reglage.installe) { try { absAlerterReglage_(reglage); } catch (err) { console.error('Alerte du réglage de la direction :', err.message); } }
  // 1. Sheet « Absences » — mêmes colonnes qu'avant ; protégé contre les erreurs (données brutes, formules neutralisées)
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_ABSENCES);
    if(!sheet) {
      sheet = ss.insertSheet(SHEET_ABSENCES);
      sheet.appendRow(['Horodatage','Demandeur','Date dépôt','Date absence','Durée','Imputation','Motif','Précisions','Email perso']);
      sheet.getRange(1,1,1,9).setFontWeight('bold').setBackground('#1A2B4A').setFontColor('white');
    }
    sheet.appendRow([new Date(), brut.nom||'', brut.dateDepot||'', brut.dateAbsence||'', brut.duree||'',
      brut.imputation||'', brut.motif||'', brut.precisions||'', brut.emailPerso||''].map(cellule_));
  } catch(err) { console.error('Sheet absences:', err.message); }

  // 2. PDF — Lot 1 : modèle unique (modeles/absence.js, copié dans Modeles.gs), le même que l'aperçu de la page
  const htmlPDF = modele_absence(validerImages_(brut), esc_);
  const nomFichier = nomFichier_('Absence_' + String(brut.nom||'').replace(/ /g,'_') + '_' + String(brut.dateAbsence||'').replace(/\//g,'-') + '.pdf');
  const blob = HtmlService.createHtmlOutput(htmlPDF).getAs('application/pdf').setName(nomFichier);   // fabriqué une seule fois

  // 3. Drive (lot 1.5) : ADMINISTRATIF/ABSENCES à la racine (hors chantier), nommé avec la date de la demande et le salarié.
  //    Un mail reporté reprend ce PDF ; il n'est jamais mis à la corbeille (il n'est pas dans _MAILS EN ATTENTE).
  //    Si le rangement échoue (fichier null), on retombe sur l'ancien comportement (PDF temporaire dans _MAILS EN ATTENTE).
  const fichier = classerDocument_('absence', blob, '', brut.dateDepot, brut.nom);

  // 4. Destinataires calculés par le serveur seul : contacts colonne H = O, plus l'email perso
  //    (une adresse inconnue du Sheet est traitée comme « adresse libre » : contenu imposé, plafonds, journal).
  //    La liste « destinataires » envoyée par les anciennes pages (la même, calculée dans la page) est ignorée.
  const notifies = getContactsRaw().filter(r=>String(r[7]).toUpperCase()==='O').map(r=>r[2]);
  const destinataires = [...notifies, brut.emailPerso].filter(Boolean);
  if(!destinataires.length) destinataires.push(emailAdmin_());

  const sujet = `[Loué App] Demande d'absence — ${brut.nom||'?'} — ${brut.dateAbsence||'?'}`;
  const corps = `Bonjour,\n\nVeuillez trouver ci-joint la demande d'absence de ${brut.nom||'?'}.\n\nDate : ${brut.dateAbsence||'?'}\nDurée : ${brut.duree||'?'}\nMotif : ${brut.motif||'?'}\n\nLoué App`;

  distribuer_({
    fiche: 'absence', chantier: '', adresses: destinataires,
    sujet: sujet, texte: corps, fichier: fichier, nomPDF: nomFichier,
    faireBlob: () => blob,
  });
}

// ══════════════════════════════════════════════════════════
// RÉCEPTION SUPPORT
// ══════════════════════════════════════════════════════════
function traiterReceptionSupport(data, brut, contexte) {
  // Lot 15 : le relevé des huisseries banche est une réception support (même dossier, même onglet), avec son propre PDF
  if (brut.lot === 'huisseries') return traiterReleveHuisseries_(brut, contexte);
  const pts   = Array.isArray(brut.points) ? brut.points.filter(p => p) : [];
  const nbOk  = pts.filter(p=>p.state==='ok').length;
  const nbNok = pts.filter(p=>p.state==='nok').length;
  const nbSo  = pts.filter(p=>p.state==='so').length;

  // 1. Sheet — mêmes colonnes qu'avant ; protégé contre les erreurs (données brutes, formules neutralisées)
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const SHEET_REC = 'Réceptions Support';
    let sheet = ss.getSheetByName(SHEET_REC);
    if(!sheet) {
      sheet = ss.insertSheet(SHEET_REC);
      sheet.appendRow(['Horodatage','Chantier','Précision','Signataire','Date','Lot','Nb OK','Nb NOK','Nb SO','Observations']);
      sheet.getRange(1,1,1,10).setFontWeight('bold').setBackground('#0D7A6B').setFontColor('white');
    }
    sheet.appendRow([new Date(), brut.chantier||'', brut.precision||'', brut.signataire||'',
      brut.date||'', brut.lotLabel||'', nbOk, nbNok, nbSo, brut.observations||''].map(cellule_));
  } catch(err) { console.error('Sheet réception support:', err.message); }

  // 2. PDF — Lot 1 : modèle unique (modeles/reception.js, copié dans Modeles.gs), le même que l'aperçu de la page
  const nomFichier = nomFichier_(`Reception_${String(brut.chantier||'').replace(/ /g,'_')}_${String(brut.lotLabel||'').replace(/ /g,'_')}.pdf`);
  const blobPDF = pdfDuModele_(modele_reception, validerImages_(brut), nomFichier);   // fabriqué une seule fois

  // 3. Drive (sous-dossier « Réceptions Support » du chantier)
  const fichier = classerDocument_('reception-support', blobPDF, brut.chantier, brut.date, brut.lotLabel);

  // 4. Destinataires choisis dans la page (+ « destinataire supplémentaire » des pages d'avant la refonte)
  //    et copie au conducteur du chantier calculée par le serveur (sinon Franck) — contrôlés par distribuer_
  const destinataires = (Array.isArray(brut.destinataires) ? brut.destinataires : [])
    .concat(brut.destSupp ? [brut.destSupp] : [])
    .concat([emailConducteurChantier_(brut.chantier) || emailAdmin_()]);

  const sujet = `[Loué App] Réception Support — ${brut.chantier||'?'} — ${brut.lotLabel||'?'}`;
  const corps = `Bonjour,\n\nVeuillez trouver ci-joint la fiche de réception support.\n\nChantier : ${brut.chantier||'?'}\nLot : ${brut.lotLabel||'?'}\nBilan : ${nbOk} conforme(s) / ${nbNok} non conforme(s)\n\nLoué App`;

  distribuer_({
    fiche: 'reception-support', chantier: brut.chantier, adresses: destinataires,
    sujet: sujet, texte: corps, fichier: fichier, nomPDF: nomFichier,
    faireBlob: () => blobPDF,
  });
}

// ══════════════════════════════════════════════════════════
// RÉCEPTION SUPPORT — RELEVÉ DES HUISSERIES BANCHE (lot 15)
// Les règles de l'avis (conforme / non conforme) et le PDF sont dans modeles/huisseries.js (copié dans Modeles.gs) :
// la page et le serveur calculent avec les MÊMES fonctions. Les données du téléphone sont bornées par hb_normaliser.
// contexte (donné par recevoirFiche_) : essaiAvant ('sans-photos' : le PDF complet ne passe pas → il part SANS ses
// photos, gardées dans Drive ; 'pdf-erreur' : il a échoué une fois → un essai complet de plus), marquer() (marque
// d'étape dans l'onglet Envois), dossierPhotos, debut. Le traitement remplit photosGardees et note.
// ORDRE : PDF → rangement dans Drive → marque « rangé » → mails → ligne du Sheet → photos gardées à part.
// Rien de définitif (ligne du Sheet, déplacement des photos) n'est fait tant que la fiche peut encore être retraitée.
// ══════════════════════════════════════════════════════════
const RELEVE_PDF_LENT_MS = 150000;   // un PDF complet qui échoue après 2 min 30 : pas de second essai complet (limite de Google : 6 min)
function traiterReleveHuisseries_(brut, contexte) {
  contexte = contexte || {};
  const marquer = typeof contexte.marquer === 'function' ? contexte.marquer : () => {};
  const debut = contexte.debut || Date.now();
  const d = validerImages_(brut);
  const b = hb_bilan(d);
  const LOT = 'Huisseries banche';
  // En-tête : seuls des textes sont lus (hb_texte : un objet envoyé à la place d'un texte donne un texte vide)
  const chantier = hb_texte(brut.chantier, 200).trim(), precision = hb_texte(brut.precision, 80).trim();
  const signataire = hb_texte(brut.signataire, 100).trim(), date = hb_texte(brut.date, 20).trim();
  const obs = hb_texte(brut.observations, 5000).trim();
  const nbPhotos = b.n.huisseries.concat(b.n.remarques).reduce((s, x) => s + x.photos.length, 0);

  // 1. PDF d'abord (c'est l'étape lourde : si elle échoue, rien n'est encore écrit, et le nouvel essai ne double rien).
  // Sans photo : le PDF complet, un échec est renvoyé au téléphone, qui réessaiera (comme les autres fiches).
  // Avec photos : premier échec → nouvel essai complet (panne passagère ?) ; second échec, échec très long, ou
  // exécution coupée pendant le PDF → le PDF part SANS ses photos.
  const nomFichier = nomFichier_('Reception_' + chantier.replace(/ /g, '_') + '_Huisseries_banche.pdf');
  const faire = o => pdfDuModele_((x, e) => modele_huisseries(x, e, o), d, nomFichier);
  let blobPDF = null;
  if (!(nbPhotos && contexte.essaiAvant === 'sans-photos')) {
    marquer(ETAPE_PDF);
    try { blobPDF = faire({}); }
    catch (err) {
      if (!nbPhotos) throw err;
      const lent = Date.now() - debut > RELEVE_PDF_LENT_MS, second = contexte.essaiAvant === 'pdf-erreur';
      if (!second || lent) throw new Error((second || lent ? PDF_SANS_PHOTOS : PDF_A_REFAIRE) + (err && err.message));
      console.error('Relevé des huisseries : PDF complet impossible une seconde fois (' + err.message + ') → sans les photos');
    }
  }
  const sansPhotos = !blobPDF;
  if (sansPhotos) {
    contexte.photosGardees = true;   // les photos ne sont pas dans le PDF : leur dossier ne part jamais à la corbeille
    blobPDF = faire({ sansPhotos: nbPhotos });
  }

  // 2. Drive (même dossier que les réceptions support), puis la marque : à partir d'ici, une exécution coupée n'est pas refaite
  const fichier = classerDocument_('reception-support', blobPDF, chantier, date, 'HUISSERIES BANCHE' + (precision ? ' ' + precision : ''));
  if (fichier) marquer(ETAPE_RANGE + (sansPhotos ? ' — PDF sans ses ' + nbPhotos + ' photo(s)' : ''));

  // 3. Destinataires choisis dans la page et copie au conducteur du chantier (sinon Franck) — contrôlés par distribuer_
  // L'objet commence comme celui des autres réceptions support (les purges des mails envoyés le reconnaissent)
  const sujet = '[Loué App] Réception Support — ' + (chantier || '?') + ' — ' + LOT + (precision ? ' — ' + precision : '');
  const reprises = b.reprises.map(r => '- ' + r.ou + ' : ' + r.quoi).join('\n');
  const corps = 'Bonjour,\n\nVeuillez trouver ci-joint le relevé des huisseries banche (réception support).\n\n'
    + 'Chantier : ' + (chantier || '?') + (precision ? '\nLocalisation : ' + precision : '') + '\n'
    + hb_verdict(b) + '\n' + hb_compte(b) + '\n'
    + (reprises ? '\nReprises à effectuer :\n' + reprises + '\n' : '')
    + (sansPhotos ? '\nLes photos n’ont pas pu être mises dans le PDF : elles sont gardées à part dans le Drive.\n' : '')
    + '\nLoué App';
  let echec = null;
  try {
    distribuer_({
      fiche: 'reception-support', chantier: chantier,
      adresses: (Array.isArray(brut.destinataires) ? brut.destinataires : []).concat([emailConducteurChantier_(chantier) || emailAdmin_()]),
      sujet: sujet, texte: corps, fichier: fichier, nomPDF: nomFichier,
      faireBlob: () => blobPDF,
    });
  } catch (err) { echec = err; }
  // La fiche est close si tout est parti, ou si une partie des mails est partie (le serveur la note « traité (incomplet) »).
  // Sinon le téléphone la renverra : rien de définitif n'est fait, et le prochain essai part directement sans photos.
  const close = !echec || mailsPartis_() > 0;
  if (!close) {
    if (sansPhotos && !echec.occupe && !echec.refusDefinitif) throw new Error(PDF_SANS_PHOTOS + echec.message);
    throw echec;
  }

  // 4. Sheet — onglet des réceptions support, mêmes colonnes (Nb OK / Nb NOK : huisseries conformes / non conformes)
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const SHEET_REC = 'Réceptions Support';
    let sheet = ss.getSheetByName(SHEET_REC);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_REC);
      sheet.appendRow(['Horodatage','Chantier','Précision','Signataire','Date','Lot','Nb OK','Nb NOK','Nb SO','Observations']);
      sheet.getRange(1,1,1,10).setFontWeight('bold').setBackground('#0D7A6B').setFontColor('white');
    }
    sheet.appendRow([new Date(), chantier, precision, signataire, date, LOT, b.ok, b.nok, 0,
      '[' + hb_compte(b) + ']' + (obs ? ' ' + obs : '')].map(cellule_));
  } catch (err) { console.error('Sheet relevé des huisseries :', err.message); }

  // 5. Photos gardées à part (PDF parti sans elles) : rangées à côté du PDF, et dit à trois endroits
  if (sansPhotos) garderPhotosDuReleve_(contexte, fichier, chantier, nbPhotos);

  if (echec) throw echec;   // mails partis en partie : recevoirFiche_ note « traité (incomplet) » et prévient Franck
}

// Le PDF d'un relevé est parti sans ses photos : leur dossier est rangé à côté du PDF (sinon il reste dans
// « _PHOTOS EN COURS », vidé au bout de 7 jours), et l'endroit est écrit dans l'onglet Envois (contexte.note), dans
// le Journal et dans un mail d'alerte (un seul par jour : c'est pourquoi l'onglet Envois et le Journal le disent à chaque fois).
function garderPhotosDuReleve_(contexte, fichier, chantier, nbPhotos) {
  let deplace = false;
  try {
    if (fichier && contexte.dossierPhotos) { contexte.dossierPhotos.moveTo(fichier.getParents().next()); deplace = true; }
  } catch (err) { console.error('Relevé des huisseries : dossier des photos pas déplacé :', err.message); }
  let ou;
  if (deplace) {
    let nom = String(contexte.id || '');
    try { nom = 'PHOTOS - ' + fichier.getName().replace(/\.pdf$/i, ''); contexte.dossierPhotos.setName(nom); }
    catch (err) { try { nom = contexte.dossierPhotos.getName(); } catch (e) {} }
    ou = 'le dossier « ' + nom + ' », à côté du PDF dans le Drive du chantier';
  } else if (contexte.dossierPhotos) {
    // Resté dans « _PHOTOS EN COURS » : ce dossier est nettoyé au bout de 7 jours (corbeille), il faut le dire
    ou = 'le dossier « _PHOTOS EN COURS » du Drive, sous le numéro ' + String(contexte.id || '?')
      + ' (à déplacer au plus vite : ce dossier est vidé automatiquement au bout de 7 jours)';
  } else {
    ou = 'aucun dossier du Drive : le serveur ne les a pas gardées (les redemander à la personne qui a fait le relevé)';
  }
  contexte.note = 'PDF sans ses ' + nbPhotos + ' photo(s) ; elles sont dans ' + ou;
  journal_({ fiche: 'reception-support', chantier: chantier }, '', 'photos à part', contexte.note);
  try {
    alerte_('Le relevé d’huisseries du chantier « ' + chantier.slice(0, 80) + ' » est parti SANS ses ' + nbPhotos
      + ' photo(s) : Google n’a pas réussi à fabriquer le PDF avec elles. Les photos sont dans ' + ou
      + '. Pour la suite : moins d’huisseries par relevé.', 'relevephotos');
  } catch (err) { console.error('Relevé des huisseries : alerte pas partie :', err.message); }
}

// ══════════════════════════════════════════════════════════
// ATTESTATION
// ══════════════════════════════════════════════════════════
function traiterAttestation(data, brut) {
  // 1. Sheet — mêmes colonnes qu'avant ; protégé contre les erreurs (données brutes, formules neutralisées)
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const SHEET_ATT = 'Attestations';
    let sheet = ss.getSheetByName(SHEET_ATT);
    if(!sheet){
      sheet = ss.insertSheet(SHEET_ATT);
      sheet.appendRow(['Horodatage','Type','Chantier','Précision','Signataire','Date','Référence','Objet/DAS N°']);
      sheet.getRange(1,1,1,8).setFontWeight('bold').setBackground('#6B3FA0').setFontColor('white');
    }
    const objetOuDas = brut.typeAttest==='das' ? (brut.dasNumero||'') : String(brut.objet||'').substring(0,100);
    sheet.appendRow([new Date(), brut.typeLabel||'', brut.chantier||'', brut.precision||'',
      brut.signataire||'', brut.date||'', brut.ref||'', objetOuDas].map(cellule_));
  } catch(err) { console.error('Sheet attestation:', err.message); }

  // 2. PDF — Lot 1 : modèle unique (modeles/attestation.js, copié dans Modeles.gs), le même que l'aperçu de la page.
  // La qualité du signataire vient TOUJOURS de l'onglet Contacts (colonne B), jamais de la page.
  const d = validerImages_(brut);
  const ligneSig = getContactsRaw().find(r => String(r[0]).trim().toLowerCase() === String(brut.signataire||'').trim().toLowerCase());
  d.qualite = ligneSig ? String(ligneSig[1]||'') : '';
  const nomFichier = nomFichier_(`Attestation_${String(brut.typeLabel||'').replace(/ /g,'_')}_${String(brut.chantier||'').replace(/ /g,'_')}.pdf`);
  const blob = pdfDuModele_(modele_attestation, d, nomFichier);   // fabriqué une seule fois (contrôlé : R1)
  const fichier = classerDocument_('attestation', blob, brut.chantier, brut.date, brut.typeLabel);

  // 3. Mail au conducteur du chantier, calculé par le serveur (sinon Franck) — contrôlé par distribuer_
  const destinataires = [emailConducteurChantier_(brut.chantier) || emailAdmin_()];
  const sujet=`[Loué App] Attestation — ${brut.typeLabel||''} — ${brut.chantier||'?'}`;
  const corps=`Bonjour,\n\nVeuillez trouver ci-joint l'attestation.\n\nType : ${brut.typeLabel||'?'}\nChantier : ${brut.chantier||'?'}\nSignataire : ${brut.signataire||'?'}\n\nLoué App`;
  distribuer_({
    fiche: 'attestation', chantier: brut.chantier, adresses: destinataires,
    sujet: sujet, texte: corps, fichier: fichier, nomPDF: nomFichier,
    faireBlob: () => blob,
  });
}

// ████ Dossiers.gs ████
// ══════════════════════════════════════════════════════════
// RANGEMENT DRIVE (lot 1.5)
// - Un seul endroit pour les noms de dossiers : le fichier « dossiers.json » à la racine du Drive de l'appli
//   (créé automatiquement avec les valeurs ci-dessous ; Franck peut le modifier, il est relu au bout de 10 min).
// - Le dossier de chaque chantier est retenu dans l'onglet « Dossiers chantiers » (nom du chantier → identifiant Drive).
//   Plus de recherche « approximative » silencieuse : une ressemblance n'est utilisée que si elle est unique,
//   et elle est notée « à vérifier » dans cet onglet.
// - Migration des documents déjà produits par l'appli : planMigration() (ne déplace rien) puis executerMigration().
// ══════════════════════════════════════════════════════════
const SHEET_DOSSIERS = 'Dossiers chantiers';
const SHEET_MIGRATION = 'Migration (lot 1)';
const NOM_FICHIER_DOSSIERS = 'dossiers.json';
const DOSSIER_A_CLASSER = '_À CLASSER';   // lot 2 : documents d'un chantier inconnu (commence par « _ » : jamais pris pour un chantier)

const DOSSIERS_DEFAUT = {
  version: 1,
  aide: 'Noms des dossiers utilisés par Loué App (et plus tard par les skills). Séparateur « / ». ' +
        'Modifier seulement les noms entre guillemets à droite, puis attendre 10 minutes.',
  // Dans le dossier de chaque chantier
  documents: {
    'cotes':               '05 - CHANTIER/PRISE DE COTES',
    'fabrication':         '07 - ATELIER',
    'note':                '05 - CHANTIER/COMPTE RENDU',
    'quitus':              '05 - CHANTIER/OPR - RESERVES - QUITUS',
    'attestation':         '05 - CHANTIER/OPR - RESERVES - QUITUS',
    'reception-support':   '05 - CHANTIER/OPR - RESERVES - QUITUS',
    'bordereau-orga':      '05 - CHANTIER/ORGANIGRAMME',
    'bordereau-materiaux': '05 - CHANTIER/BORDEREAUX MATERIAUX',
    'photos':              '05 - CHANTIER/PHOTOS CHANTIER',
    'signalement':         '05 - CHANTIER/SIGNALEMENTS',
    'carnet':              'CARNET',
    'plans':               'Plans',   // ancien dossier des plans : plus lu ni créé par l'appli (lot 4b) ; sert à listerPartagesPlans()
  },
  // À la racine du Drive de l'appli (hors chantier)
  hors_chantier: {
    'absence': 'ADMINISTRATIF/ABSENCES',
  },
  // Début du nom des fichiers : « <INTITULÉ> <CHANTIER> <AAAA-MM-JJ>[_Vn].pdf »
  intitules: {
    'cotes': 'PRISE DE COTES', 'fabrication': 'FICHE FABRICATION', 'note': 'COMPTE RENDU',
    'quitus': 'QUITUS', 'attestation': 'ATTESTATION', 'reception-support': 'RECEPTION SUPPORT',
    'bordereau-orga': 'BORDEREAU ORGANIGRAMME', 'bordereau-materiaux': 'BORDEREAU MATERIAUX', 'absence': 'ABSENCE',
    'signalement': 'SIGNALEMENT',
  },
};

// Dossiers de la racine qui ne sont pas des chantiers
function estDossierTechnique_(dossier) {
  const nom = String(dossier.getName()).trim().toLowerCase();
  if (nom.charAt(0) === '_' || nom === 'dossier base' || nom === 'administratif') return true;
  try { return dossier.getId() === drivePlanningId_(); } catch (e) { return false; }
}

// ── dossiers.json : lu dans Drive (créé s'il manque), gardé 10 min en cache ──
function dossiers_() {
  const cache = CacheService.getScriptCache();
  const enCache = cache.get('dossiers.json');
  // Le cache est commun à tous les déploiements du projet : un ancien serveur encore en service peut y avoir rangé une
  // configuration SANS les clés ajoutées depuis (lot 7 : « signalement »). On complète donc toujours par les valeurs par défaut.
  if (enCache) {
    try {
      const c = JSON.parse(enCache);
      return { version: c.version || 1,
        documents: Object.assign({}, DOSSIERS_DEFAUT.documents, c.documents || {}),
        hors_chantier: Object.assign({}, DOSSIERS_DEFAUT.hors_chantier, c.hors_chantier || {}),
        intitules: Object.assign({}, DOSSIERS_DEFAUT.intitules, c.intitules || {}) };
    } catch (e) {}
  }
  let conf = DOSSIERS_DEFAUT;
  try {
    const racine = DriveApp.getFolderById(driveRootId_());
    const fichier = fichierDossiers_(racine);
    if (fichier) {
      const lu = JSON.parse(fichier.getBlob().getDataAsString());
      // Valeurs du fichier par-dessus les valeurs par défaut : une clé oubliée ne casse rien
      conf = {
        version: lu.version || 1,
        documents: cheminsSurs_(DOSSIERS_DEFAUT.documents, lu.documents),
        hors_chantier: cheminsSurs_(DOSSIERS_DEFAUT.hors_chantier, lu.hors_chantier),
        intitules: cheminsSurs_(DOSSIERS_DEFAUT.intitules, lu.intitules),
      };
    } else {
      racine.createFile(NOM_FICHIER_DOSSIERS, JSON.stringify(DOSSIERS_DEFAUT, null, 2), 'application/json');
    }
  } catch (err) {
    // Fichier illisible (virgule oubliée…) : on range avec les valeurs par défaut et on prévient Franck
    console.error('dossiers.json :', err.message);
    alerte_('Le fichier dossiers.json du Drive de l’appli est illisible (' + err.message +
      '). Les documents sont rangés avec les noms par défaut en attendant. Lancez verifierConfig() pour le détail.', 'dossiers');
  }
  try { cache.put('dossiers.json', JSON.stringify(conf), 600); } catch (e) {}
  return conf;
}

// dossiers.json de la racine (un fichier mis à la corbeille ne compte pas)
function fichierDossiers_(racine) {
  const it = racine.getFilesByName(NOM_FICHIER_DOSSIERS);
  while (it.hasNext()) { const f = it.next(); if (!f.isTrashed()) return f; }
  return null;
}
// Valeurs de Franck par-dessus les valeurs par défaut ; un nom vide ou contenant « .. » garde la valeur par défaut
function cheminsSurs_(defaut, lu) {
  const r = Object.assign({}, defaut);
  Object.keys(lu || {}).forEach(k => {
    const v = String(lu[k] == null ? '' : lu[k]).trim();
    if (v && v.split('/').every(m => m.trim() !== '..')) r[k] = v;
  });
  return r;
}

// Sous-dossier « A/B/C » (créé s'il manque quand creer = true)
function dossierParChemin_(parent, chemin, creer) {
  let d = parent;
  const morceaux = String(chemin || '').split('/').map(s => s.trim()).filter(Boolean);
  for (let i = 0; i < morceaux.length; i++) {
    const it = d.getFoldersByName(morceaux[i]);
    let trouve = null;
    while (it.hasNext()) { const x = it.next(); if (!x.isTrashed()) { trouve = x; break; } }
    if (!trouve) {
      if (!creer) return null;
      trouve = d.createFolder(morceaux[i]);
    }
    d = trouve;
  }
  return d;
}

// ── Dossier d'un chantier ──
function lignesDossiers_() {
  return feuille_(SHEET_DOSSIERS, ['Chantier', 'Dossier Drive', 'Identifiant du dossier', 'Trouvé par', 'À vérifier'])
    .getDataRange().getValues();
}
function cleChantier_(nom) { return String(nom || '').trim().toLowerCase(); }
function noterDossierChantier_(chantier, dossier, trouvePar) {
  const sh = feuille_(SHEET_DOSSIERS, ['Chantier', 'Dossier Drive', 'Identifiant du dossier', 'Trouvé par', 'À vérifier']);
  sh.appendRow([cellule_(String(chantier).trim()), cellule_(dossier.getName()), dossier.getId(), trouvePar,
    trouvePar === 'ressemblance' ? 'OUI — vérifiez que c’est le bon dossier' : '']);
}
// Ressemblance : le nom du dossier contient celui du chantier (ou l'inverse). Utilisée seulement si UNIQUE.
function ressemblances_(racine, nom) {
  const cle = cleChantier_(nom), trouves = [];
  const it = racine.getFolders();
  while (it.hasNext()) {
    const f = it.next();
    if (f.isTrashed() || estDossierTechnique_(f)) continue;
    const n = cleChantier_(f.getName());
    if (n && (n.indexOf(cle) > -1 || cle.indexOf(n) > -1)) trouves.push(f);
  }
  return trouves;
}
// creer = false : lecture seule (tuile Chantiers) ; renvoie null si rien
function dossierChantier_(chantierNom, creer) {
  const nom = String(chantierNom || '').trim() || 'DIVERS';
  const racine = DriveApp.getFolderById(driveRootId_());
  // 1. Onglet « Dossiers chantiers »
  const lignes = lignesDossiers_();
  for (let i = 1; i < lignes.length; i++) {
    if (cleChantier_(lignes[i][0]) !== cleChantier_(nom) || !lignes[i][2]) continue;
    try { const d = DriveApp.getFolderById(String(lignes[i][2])); if (!d.isTrashed()) return d; } catch (e) {}
  }
  // 2. Dossier portant exactement le nom du chantier
  const exacts = racine.getFoldersByName(nom);
  while (exacts.hasNext()) {
    const d = exacts.next();
    if (!d.isTrashed() && !estDossierTechnique_(d)) { if (creer) noterDossierChantier_(nom, d, 'nom exact'); return d; }
  }
  // 3. Une seule ressemblance : utilisée, mais notée « à vérifier »
  const proches = ressemblances_(racine, nom);
  if (proches.length === 1) { if (creer) noterDossierChantier_(nom, proches[0], 'ressemblance'); return proches[0]; }
  if (!creer) return null;
  // 4. Nouveau dossier (plusieurs ressemblances : on ne devine pas)
  // (plus de sous-dossier « Plans » créé d'office : les plans passent par le carnet, lot 4b)
  const d = racine.createFolder(nom);
  noterDossierChantier_(nom, d, proches.length ? 'créé (plusieurs dossiers ressemblants)' : 'créé');
  return d;
}

// ── Nom des fichiers : « <INTITULÉ> <CHANTIER>[ <complément>] <AAAA-MM-JJ>[_Vn].pdf » ──
function dateIso_(texte) {
  const m = String(texte || '').match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/);
  if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  const iso = String(texte || '').match(/(\d{4})-(\d{2})-(\d{2})/);
  return iso ? iso[0] : jour_();
}
function nomDocument_(type, chantier, complement, dateTexte) {
  const intitule = dossiers_().intitules[type] || String(type).toUpperCase();
  // Lot 2 (9a) : le « nom court » de l'onglet Chantiers (colonne F) s'il est rempli, sinon le nom du chantier
  const ligne = chantier ? ligneChantier_(chantier) : null;
  const court = ligne && ligne.length > 5 ? String(ligne[5] || '').trim() : '';
  const morceaux = [intitule, court || String(chantier || '').trim(), String(complement || '').trim(), dateIso_(dateTexte)].filter(Boolean);
  return nomFichier_(morceaux.join(' ').replace(/[\\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' '));
}
// Ne jamais écraser : « _V2 », « _V3 »… si le nom existe déjà dans le dossier
function nomLibre_(dossier, base) {
  let nom = base + '.pdf';
  for (let n = 2; dossier.getFilesByName(nom).hasNext() && n < 100; n++) nom = base + '_V' + n + '.pdf';
  return nom;
}

// ── Classement d'un document produit par l'appli ──
// type : clé de DOSSIERS_DEFAUT.documents (ou hors_chantier) ; blob : le PDF ; complement : série, précision…
// Renvoie le fichier créé (ou null : le classement ne doit jamais faire échouer l'envoi des mails)
function classerDocument_(type, blob, chantier, dateTexte, complement) {
  try {
    const conf = dossiers_();
    let dossier;
    if (conf.hors_chantier[type]) {
      dossier = dossierParChemin_(DriveApp.getFolderById(driveRootId_()), conf.hors_chantier[type], true);
    } else if (String(chantier || '').trim() && !ligneChantier_(chantier) && !dossierChantier_(chantier, false)) {
      // Lot 2 : nom absent de l'onglet Chantiers et sans dossier existant (faute de frappe, chantier pas encore saisi) :
      // aucun dossier de chantier n'est créé ; le PDF attend dans « _À CLASSER » et Franck est prévenu
      dossier = dossierParChemin_(DriveApp.getFolderById(driveRootId_()), DOSSIER_A_CLASSER, true);
      alerte_('Un document « ' + type + ' » a été fait pour le chantier « ' + String(chantier).slice(0, 80) + ' », absent de l’onglet Chantiers. '
        + 'Il est rangé dans le dossier « ' + DOSSIER_A_CLASSER + ' » du Drive : déplacez-le (et ajoutez le chantier à l’onglet s’il est nouveau). '
        + 'Les mails sont partis normalement.', 'aclasser');
    } else {
      dossier = dossierParChemin_(dossierChantier_(chantier, true), conf.documents[type] || 'Divers', true);
    }
    const nom = nomLibre_(dossier, nomDocument_(type, conf.hors_chantier[type] ? '' : chantier, complement, dateTexte));
    return dossier.createFile(blob.copyBlob().setName(nom));
  } catch (err) {
    console.error('classerDocument_ (' + type + ') :', err.message);
    alerte_('Un document « ' + type + ' » (chantier « ' + String(chantier || '—') + ' ») n’a pas pu être rangé dans Drive (' +
      err.message + '). Le mail part quand même ; le PDF est en pièce jointe.', 'rangement');
    return null;
  }
}

// ══════════════════════════════════════════════════════════
// MIGRATION des documents déjà produits par l'appli (anciens sous-dossiers → nouveaux)
// Seuls ces dossiers sont concernés ; Plans, QT/Tableau, CCTP, Sécurité, Accès ne bougent pas (lot 4).
// Les fichiers gardent leur nom et leur lien (déplacement, pas copie) ; rien n'est jamais écrasé ni supprimé.
// ══════════════════════════════════════════════════════════
const ANCIENS_DOSSIERS = [
  { nom: 'Fiches',               regles: [[/^cotes[_ ]/i, 'cotes'], [/^fab[_ ]/i, 'fabrication']] },
  { nom: 'Note/Réunion/Réunion', regles: [[/^note[_ ]/i, 'note']] },
  { nom: 'Quitus',               regles: [[/^quitus/i, 'quitus'], [/^bordereau[_ ]orga/i, 'bordereau-orga'], [/^bordereau[_ ]mat/i, 'bordereau-materiaux']] },
  { nom: 'Bordereaux',           regles: [[/^bordereau[_ ]orga/i, 'bordereau-orga'], [/^bordereau[_ ]mat/i, 'bordereau-materiaux']] },
  { nom: 'Réceptions Support',   regles: [[/^r[ée]ception[_ ]/i, 'reception-support']] },
  { nom: 'Attestations',         regles: [[/^attestation[_ ]/i, 'attestation']] },
];
const ENTETES_MIGRATION = ['Dossier chantier', 'Ancien dossier', 'Fichier', 'Identifiant du fichier', 'Type', 'Nouveau dossier', 'Action', 'État', 'Date'];

// 1) Liste ce qui serait déplacé, SANS RIEN DÉPLACER, dans l'onglet « Migration (lot 1) ».
//    Remplit aussi « Dossiers chantiers » pour les chantiers du Sheet. Peut être relancée sans risque.
function planMigration() {
  const deja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_MIGRATION);
  if (deja && deja.getLastRow() > 1 && deja.getRange(2, 8, deja.getLastRow() - 1, 1).getValues().some(l => l[0] === 'déplacé')) {
    const m = 'Des documents ont déjà été déplacés : l’onglet « ' + SHEET_MIGRATION + ' » sert au retour arrière (annulerMigration). ' +
      'Pour refaire un plan, renommez d’abord cet onglet (par exemple « Migration (lot 1) faite »).';
    Logger.log(m); return m;
  }
  const debut = Date.now();
  const conf = dossiers_();
  const racine = DriveApp.getFolderById(driveRootId_());
  const lignes = [];
  let aTrier = 0, aDeplacer = 0, coupe = false;

  const it = racine.getFolders();
  while (it.hasNext()) {
    if (Date.now() - debut > DUREE_MAX_MS) { coupe = true; break; }
    const chantier = it.next();
    if (chantier.isTrashed() || estDossierTechnique_(chantier)) continue;
    ANCIENS_DOSSIERS.forEach(ancien => {
      const sous = chantier.getFoldersByName(ancien.nom);
      while (sous.hasNext()) {
        const dossier = sous.next();
        if (dossier.isTrashed()) continue;
        const fichiers = dossier.getFiles();
        while (fichiers.hasNext()) {
          const f = fichiers.next();
          if (f.isTrashed()) continue;
          const regle = ancien.regles.find(r => r[0].test(f.getName()));
          const type = regle ? regle[1] : '';
          if (type) aDeplacer++; else aTrier++;
          lignes.push([chantier.getName(), ancien.nom, f.getName(), f.getId(), type,
            type ? conf.documents[type] : '', type ? 'DÉPLACER' : 'À TRIER À LA MAIN', '', '']);
        }
      }
    });
  }
  const sh = feuille_(SHEET_MIGRATION, ENTETES_MIGRATION);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, ENTETES_MIGRATION.length).clearContent();
  if (lignes.length) sh.getRange(2, 1, lignes.length, ENTETES_MIGRATION.length).setValues(lignes.map(l => l.map(cellule_)));

  // Dossier retenu pour chaque chantier du Sheet (sans rien créer)
  const dejaNotes = {};
  lignesDossiers_().slice(1).forEach(l => { if (l[2]) dejaNotes[cleChantier_(l[0])] = true; });
  const shC = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_CHANTIERS);
  const sansDossier = [];
  (shC ? shC.getDataRange().getValues().slice(1) : []).forEach(l => {
    const nom = String(l[0] || '').trim();
    if (!nom || dejaNotes[cleChantier_(nom)]) return;
    const exacts = racine.getFoldersByName(nom);
    let exact = null;
    while (exacts.hasNext() && !exact) { const d = exacts.next(); if (!d.isTrashed() && !estDossierTechnique_(d)) exact = d; }
    if (exact) { noterDossierChantier_(nom, exact, 'nom exact'); return; }
    const proches = ressemblances_(racine, nom);
    if (proches.length === 1) noterDossierChantier_(nom, proches[0], 'ressemblance');
    else sansDossier.push(nom + (proches.length ? ' (' + proches.length + ' dossiers ressemblants)' : ''));
  });

  const bilan = [
    'Plan de migration écrit dans l’onglet « ' + SHEET_MIGRATION + ' » (rien n’a été déplacé).',
    aDeplacer + ' document(s) à déplacer, ' + aTrier + ' à trier à la main (ils restent où ils sont).',
    'Vérifiez l’onglet « ' + SHEET_DOSSIERS + ' » : les lignes « À vérifier » doivent désigner le bon dossier (sinon corrigez l’identifiant ou supprimez la ligne).',
    sansDossier.length ? 'Chantiers sans dossier retenu (un dossier au nom exact sera créé au premier document ; s’il existe déjà sous un autre nom, ajoutez une ligne dans « ' + SHEET_DOSSIERS + ' » avec son identifiant) : ' + sansDossier.join(', ') : 'Tous les chantiers du Sheet ont un dossier.',
    'Pour ne pas déplacer un document : remplacez « DÉPLACER » par « IGNORER » dans la colonne Action.',
    coupe ? '⚠ Arrêt avant la limite de temps de Google : relancez planMigration().' : 'Ensuite : executerMigration().',
  ].join('\n');
  Logger.log(bilan);
  return bilan;
}

// Une seule migration à la fois, SANS prendre le verrou du script : les fiches continuent d'arriver pendant ce temps
function prendreMigration_() {
  const props = PropertiesService.getScriptProperties();
  const depuis = Number(props.getProperty('MIGRATION_EN_COURS') || 0);
  if (depuis && Date.now() - depuis < 7 * 60 * 1000) return false;   // au-delà de 7 min : exécution morte, on reprend
  props.setProperty('MIGRATION_EN_COURS', String(Date.now()));
  return true;
}
function rendreMigration_() { PropertiesService.getScriptProperties().deleteProperty('MIGRATION_EN_COURS'); }

// 2) Déplace les documents marqués « DÉPLACER » (et pas encore faits). Relancer tant qu'il en reste.
function executerMigration() {
  if (!prendreMigration_()) { Logger.log('Une migration est déjà en cours : relancez dans quelques minutes.'); return 'occupé'; }
  try {
    const debut = Date.now();
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_MIGRATION);
    if (!sh || sh.getLastRow() < 2) { Logger.log('Lancez d’abord planMigration().'); return 'pas de plan'; }
    const racine = DriveApp.getFolderById(driveRootId_());
    const lignes = sh.getRange(2, 1, sh.getLastRow() - 1, ENTETES_MIGRATION.length).getValues();
    let faits = 0, problemes = 0, restants = 0;
    for (let i = 0; i < lignes.length; i++) {
      const l = lignes[i];
      if (String(l[6]).trim().toUpperCase() !== 'DÉPLACER' || l[7]) continue;
      if (Date.now() - debut > DUREE_MAX_MS) { restants++; continue; }
      let etat;
      try {
        const f = DriveApp.getFileById(String(l[3]));
        // Toujours dans l'ancien dossier ? (sinon quelqu'un l'a déjà rangé : on n'y touche pas)
        const parents = f.getParents();
        let ancien = null;
        while (parents.hasNext()) { const p = parents.next(); if (p.getName() === l[1]) ancien = p; }
        if (f.isTrashed()) etat = 'à la corbeille : ignoré';
        else if (!ancien) etat = 'plus dans « ' + l[1] + ' » : ignoré';
        else {
          const chantier = ancien.getParents().hasNext() ? ancien.getParents().next() : racine;
          const dest = dossierParChemin_(chantier, String(l[5]), true);
          f.moveTo(dest);   // même fichier, même lien ; Drive accepte deux fichiers du même nom : rien n'est écrasé
          etat = 'déplacé';
          faits++;
        }
      } catch (err) { etat = 'erreur : ' + err.message; problemes++; }
      sh.getRange(i + 2, 8, 1, 2).setValues([[etat, new Date()]]);
    }
    const bilan = faits + ' document(s) déplacé(s), ' + problemes + ' erreur(s).' +
      (restants ? ' Il en reste ' + restants + ' : relancez executerMigration().' : ' Migration terminée.') +
      ' Les anciens dossiers vides restent en place (rien n’est supprimé).';
    Logger.log(bilan);
    return bilan;
  } finally { rendreMigration_(); }
}

// 3) RETOUR ARRIÈRE : remet dans leur ancien dossier les documents marqués « déplacé » (relancer tant qu'il en reste).
//    Les nouveaux dossiers vides restent (rien n'est supprimé). La ligne passe à « remis en place ».
function annulerMigration() {
  if (!prendreMigration_()) { Logger.log('Une migration est déjà en cours : relancez dans quelques minutes.'); return 'occupé'; }
  try {
    const debut = Date.now();
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_MIGRATION);
    if (!sh || sh.getLastRow() < 2) { Logger.log('Aucune migration à annuler.'); return 'rien'; }
    const lignes = sh.getRange(2, 1, sh.getLastRow() - 1, ENTETES_MIGRATION.length).getValues();
    let remis = 0, problemes = 0, restants = 0;
    for (let i = 0; i < lignes.length; i++) {
      const l = lignes[i];
      if (l[7] !== 'déplacé') continue;
      if (Date.now() - debut > DUREE_MAX_MS) { restants++; continue; }
      let etat;
      try {
        const f = DriveApp.getFileById(String(l[3]));
        // Le dossier chantier est celui qui contient le nouveau dossier actuel du fichier
        let dossier = f.getParents().next();
        const profondeur = String(l[5]).split('/').map(x => x.trim()).filter(Boolean).length;
        for (let n = 0; n < profondeur; n++) dossier = dossier.getParents().next();
        f.moveTo(trouverOuCreerAncien_(dossier, String(l[1])));
        etat = 'remis en place'; remis++;
      } catch (err) { etat = 'déplacé (retour impossible : ' + err.message + ')'; problemes++; }
      sh.getRange(i + 2, 8, 1, 2).setValues([[etat, new Date()]]);
    }
    const bilan = remis + ' document(s) remis dans leur ancien dossier, ' + problemes + ' erreur(s).' +
      (restants ? ' Il en reste ' + restants + ' : relancez annulerMigration().' : ' Retour arrière terminé.');
    Logger.log(bilan);
    return bilan;
  } finally { rendreMigration_(); }
}
// Ancien dossier (son nom peut contenir « / », ex. « Note/Réunion/Réunion » : ce n'est PAS un chemin)
function trouverOuCreerAncien_(chantier, nom) {
  const it = chantier.getFoldersByName(nom);
  while (it.hasNext()) { const d = it.next(); if (!d.isTrashed()) return d; }
  return chantier.createFolder(nom);
}

// Contrôle pour verifierConfig()
function verifierDossiers_() {
  try {
    CacheService.getScriptCache().remove('dossiers.json');
    const racine = DriveApp.getFolderById(driveRootId_());
    const f = fichierDossiers_(racine);
    if (!f) { dossiers_(); return '✅ dossiers.json créé avec les noms par défaut'; }
    JSON.parse(f.getBlob().getDataAsString());
    const aVerifier = lignesDossiers_().slice(1).filter(l => String(l[4] || '').indexOf('OUI') === 0).length;
    return '✅ dossiers.json lisible' + (aVerifier ? ' — ⚠ ' + aVerifier + ' dossier(s) chantier « à vérifier » (onglet ' + SHEET_DOSSIERS + ')' : '');
  } catch (err) {
    return '❌ dossiers.json illisible : ' + err.message + ' (vérifiez les guillemets et les virgules)';
  }
}

// ████ Signalements.gs ████
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
// LOT 7 — SIGNALEMENTS (casse / manquant / à recommander)
//
// Un signalement arrive comme une fiche (actions « photo » puis « fiche », type « signalement ») : numéro unique,
// photos, onglet Envois, tout cela est commun (Api.gs). Ce fichier ajoute :
//   - validerSignalement_ : refus DÉFINITIF des données invalides, avant tout traitement ;
//   - traiterSignalement  : une ligne dans l'onglet « Signalements » (écrite EN PREMIER, jamais deux fois),
//                           un PDF (informations + photos) rangé dans le dossier du chantier, le mail ;
//   - listerSignalements_ / changerStatutSignalement_ : le suivi, selon le rôle ;
//   - installerLot7Test / installerLot7Production.
// Décisions : D7-1 à D7-3 (DECISIONS.md), plan : docs/lot7-plan.md.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
const SHEET_SIGNALEMENTS = 'Signalements';
const SIG_TYPES    = ['Casse', 'Manquant', 'À recommander'];
const SIG_URGENCES = ['Bloquant', 'Cette semaine', 'Pas urgent'];
const SIG_STATUTS  = ['À traiter', 'Commandé', 'Livré', 'Clos'];
const SIG_ROLES_SUIVI = ['Conducteur', 'Admin', 'Atelier'];   // voient tous les signalements et changent le statut
const SIG_MAX_LEGENDE = 80;
const SIG_MAX_PHOTOS = 3, SIG_MAX_REPERE = 120, SIG_MAX_COMMENTAIRE = 2000, SIG_MAX_CHANTIER = 150, SIG_MAX_LISTE = 100;
const SIG_ENTETES = ['Numéro', 'Reçu le', 'Chantier', 'Auteur (identifiant)', 'Auteur', 'Type', 'Urgence', 'Repère', 'Commentaire', 'Photos',
  'Atelier prévenu', 'Remarque', 'Statut', 'Statut modifié par l’appli le', 'Statut modifié par l’appli par', 'Mail à la réception', 'Saisi le'];
const COL_S = { id: 1, recu: 2, chantier: 3, auteurId: 4, auteur: 5, type: 6, urgence: 7, repere: 8, commentaire: 9, photos: 10,
  atelier: 11, remarque: 12, statut: 13, modifLe: 14, modifPar: 15, mail: 16, saisi: 17 };

// ── Contrôle des données : '' si tout va bien, sinon la raison du refus (code DONNEES_INVALIDES, définitif) ──
// photosJointes : vrai quand le serveur a déjà remplacé les références des photos par leurs images (2e passage)
function validerSignalement_(d, photosJointes) {
  d = d || {};
  const texte = v => (typeof v === 'string' ? v.trim() : '');
  // Caractères de contrôle et séparateurs de ligne Unicode (la page les remplace par une espace avant l'envoi)
  const CONTROLE = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/, CONTROLE_SAUF_LIGNES = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u2028\u2029]/;
  if (typeof d.date !== 'string' || !/^\d{2}\/\d{2}\/\d{4}$/.test(d.date)) return 'Date invalide';
  if (typeof d.heure !== 'string' || !/^\d{2}h\d{2}$/.test(d.heure)) return 'Heure invalide';
  if (SIG_TYPES.indexOf(d.type_signalement) < 0) return 'Type de signalement inconnu';
  if (SIG_URGENCES.indexOf(d.urgence) < 0) return 'Urgence inconnue';
  const chantier = texte(d.chantier);
  if (!chantier) return 'Chantier manquant';
  if (chantier.length > SIG_MAX_CHANTIER) return 'Nom de chantier trop long';
  if (CONTROLE.test(chantier)) return 'Nom de chantier invalide';
  if (d.repere != null && typeof d.repere !== 'string') return 'Repère invalide';
  if (d.commentaire != null && typeof d.commentaire !== 'string') return 'Commentaire invalide';
  if (CONTROLE.test(texte(d.repere))) return 'Repère invalide';
  if (CONTROLE_SAUF_LIGNES.test(texte(d.commentaire))) return 'Commentaire invalide';
  if (texte(d.repere).length > SIG_MAX_REPERE) return 'Repère trop long (' + SIG_MAX_REPERE + ' caractères au plus)';
  if (texte(d.commentaire).length > SIG_MAX_COMMENTAIRE) return 'Commentaire trop long (' + SIG_MAX_COMMENTAIRE + ' caractères au plus)';
  const photos = d.photosBase64 == null ? [] : d.photosBase64;
  if (!Array.isArray(photos)) return 'Photos invalides';
  if (photos.length > SIG_MAX_PHOTOS) return SIG_MAX_PHOTOS + ' photos au plus pour un signalement';
  for (let i = 0; i < photos.length; i++) {
    const p = photos[i];
    if (!p || typeof p !== 'object' || Array.isArray(p)) return 'Photo invalide';
    if (p.label != null && (typeof p.label !== 'string' || p.label.length > SIG_MAX_LEGENDE || CONTROLE.test(p.label))) return 'Légende de photo invalide';
    // À la réception : seulement une référence à une photo déposée par l'action « photo » (jamais une image glissée dans la fiche)
    if (!photosJointes && (!idValide_(p.photoRef) || Object.keys(p).some(k => k !== 'photoRef' && k !== 'label'))) return 'Photo invalide';
  }
  // v11.13 : « Où et quoi exactement » et les photos sont facultatifs (demande de Franck du 14/12/2026) : chantier, type et urgence suffisent
  if (d.atelier != null && d.atelier !== true && d.atelier !== false) return 'Case « atelier » invalide';
  return '';
}

// ── Onglet ──
function feuilleSignalements_() {
  const existait = !!SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SIGNALEMENTS);
  const sh = feuille_(SHEET_SIGNALEMENTS, SIG_ENTETES);
  if (!existait) preparerOngletSignalements_(sh);
  return sh;
}
// Liste déroulante des statuts, et colonnes de texte en « texte brut » : sans cela Sheets transformerait un repère
// « 1/2 » en date ou un identifiant « 0123 » en nombre (et le poseur ne retrouverait plus « les siens »)
function preparerOngletSignalements_(sh) {
  const lignes = Math.max(1, sh.getMaxRows() - 1);
  [COL_S.id, COL_S.chantier, COL_S.auteurId, COL_S.auteur, COL_S.repere, COL_S.commentaire, COL_S.remarque, COL_S.saisi]
    .forEach(c => sh.getRange(2, c, lignes, 1).setNumberFormat('@'));
  sh.getRange(2, COL_S.statut, lignes, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(SIG_STATUTS).setAllowInvalid(true).build());
}
// Ligne d'un signalement d'après son numéro (colonne A), ou 0. Jamais par position : Franck peut trier l'onglet.
function chercherSignalement_(sh, id) {
  const derniere = sh.getLastRow();
  if (derniere < 2) return 0;
  const ids = sh.getRange(2, COL_S.id, derniere - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return i + 2;
  return 0;
}
function statutLu_(v) { const s = String(v || '').trim(); return SIG_STATUTS.indexOf(s) > -1 ? s : SIG_STATUTS[0]; }

// Adresses de TOUS les chefs d'atelier (onglet Contacts, colonne G « ChefAtelier » = O), sans doublon
function chefsAtelier_() {
  const vues = {}, res = [];
  getContactsRaw().filter(r => String(r[6] || '').trim().toUpperCase() === 'O').forEach(r => {
    decouperAdresses_(r[2]).forEach(a => { const c = a.toLowerCase(); if (!vues[c]) { vues[c] = true; res.push(a); } });
  });
  return res;
}

// ── Traitement d'un signalement reçu (appelé par traiterFiche_) ──
// contexte : { id (numéro de la fiche), auteurId (identifiant VÉRIFIÉ par le jeton, '' si sans compte), auteurNom }
// Ordre : la ligne d'abord (un PDF ou un mail en panne ne fait jamais perdre le signalement), puis PDF, rangement, mail.
// Rappelé après une panne, il retrouve la ligne par son numéro et ne la réécrit pas.
function traiterSignalement(data, brut, contexte) {
  if (!contexte || !contexte.id) throw new Error('Signalement refusé : numéro de fiche absent (page trop ancienne)');
  const refus = validerSignalement_(brut, true);
  if (refus) throw new Error(refus);
  const texte = v => (typeof v === 'string' ? v.trim() : '');
  const chantier = texte(brut.chantier), type = brut.type_signalement, urgence = brut.urgence;
  const repere = texte(brut.repere), commentaire = texte(brut.commentaire);
  const photos = Array.isArray(brut.photosBase64) ? brut.photosBase64 : [];
  const atelier = brut.atelier === true;
  const saisi = (texte(brut.date) + ' ' + texte(brut.heure)).trim().slice(0, 30);
  const auteurNom = contexte.auteurNom || 'sans compte';

  // Toutes les lectures du Sheet AVANT le PDF et le mail
  const chefs = atelier ? chefsAtelier_() : [];
  const remarque = atelier && !chefs.length ? 'aucun chef d’atelier dans l’onglet Contacts (colonne ChefAtelier = O)' : '';
  const conducteur = emailConducteurChantier_(chantier) || emailAdmin_();

  // 1. La ligne, une seule fois (onglet créé sous verrou s'il manque)
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(15000)) throw new Error('Serveur occupé (onglet Signalements)');
  let sh, dejaTraite = false;
  try {
    sh = feuilleSignalements_();
    const existante = chercherSignalement_(sh, contexte.id);
    // Nouvel essai après une coupure : si le mail de ce signalement est déjà parti (ou reporté), on ne refait ni PDF ni mail
    if (existante) dejaTraite = String(sh.getRange(existante, COL_S.mail).getValue()) !== 'en cours';
    else {
      const ligne = [];
      for (let c = 1; c <= SIG_ENTETES.length; c++) ligne.push('');
      ligne[COL_S.id - 1] = contexte.id; ligne[COL_S.recu - 1] = new Date(); ligne[COL_S.chantier - 1] = chantier;
      ligne[COL_S.auteurId - 1] = contexte.auteurId || ''; ligne[COL_S.auteur - 1] = auteurNom;
      ligne[COL_S.type - 1] = type; ligne[COL_S.urgence - 1] = urgence; ligne[COL_S.repere - 1] = repere; ligne[COL_S.commentaire - 1] = commentaire;
      ligne[COL_S.photos - 1] = photos.length; ligne[COL_S.atelier - 1] = atelier ? 'Oui' : 'Non'; ligne[COL_S.remarque - 1] = remarque;
      ligne[COL_S.statut - 1] = SIG_STATUTS[0]; ligne[COL_S.mail - 1] = 'en cours'; ligne[COL_S.saisi - 1] = saisi;
      sh.appendRow(ligne.map(cellule_));
    }
  } finally { verrou.releaseLock(); }
  if (dejaTraite) return;

  // 2. Le PDF (informations + photos), rangé dans le dossier du chantier
  const heure = texte(brut.heure).replace(/[^0-9]/g, 'h').replace(/h+$/, '');
  const nomPDF = nomFichier_('Signalement_' + type + '_' + chantier + '_' + texte(brut.date).replace(/\//g, '-') + '.pdf');
  const pourPdf = Object.assign(validerImages_(brut), { type: type, auteur: auteurNom, chantier: chantier, repere: repere, commentaire: commentaire, atelier: atelier });
  const blob = pdfDuModele_(modele_signalement, pourPdf, nomPDF);
  const fichier = classerDocument_('signalement', blob, chantier, brut.date, (type + ' ' + heure).trim());

  // 3. Le mail : conducteur du chantier (sinon Franck), et les chefs d'atelier si la case est cochée
  const corps = [
    'Signalement — ' + type + ' — ' + urgence,
    'Chantier : ' + chantier,
    repere ? 'Repère : ' + repere : '',
    commentaire ? 'Commentaire : ' + commentaire : '',
    'Signalé par : ' + auteurNom + (saisi ? ', le ' + texte(brut.date) + ' à ' + texte(brut.heure) : ''),
    'Photos : ' + (photos.length ? photos.length + ' (dans le PDF joint)' : 'aucune'),
    'Atelier prévenu : ' + (atelier ? 'oui' : 'non'),
    '',
    'Suivi : appli Loué, tuile « Signalements ».',
    '',
    'Loué App',
  ].filter((l, i, t) => l !== '' || (i > 0 && t[i - 1] !== '')).join('\n');
  distribuer_({
    fiche: 'signalement', chantier: chantier, adresses: [conducteur].concat(chefs),
    sujet: '[Loué App] Signalement — ' + type + ' — ' + chantier, texte: corps,
    fichier: fichier, nomPDF: nomPDF, faireBlob: () => blob,
  });

  // 4. Ce qui s'est passé pour le mail, noté sur la ligne (retrouvée par son numéro)
  const n = k => (RAPPORT_ && RAPPORT_[k] ? RAPPORT_[k].length : 0);
  const mail = n('envoyé') && n('reporté') ? 'envoyé et reporté' : n('reporté') ? 'reporté' : n('envoyé') ? 'envoyé' : 'aucun';
  try {
    const ligne = chercherSignalement_(sh, contexte.id);
    if (ligne) sh.getRange(ligne, COL_S.mail).setValue(mail);
  } catch (e) { console.error('traiterSignalement (colonne Mail) :', e.message); }
}

// ── Suivi : lecture ──
// Qui voit quoi : Conducteur, Admin, Atelier → tous ; Poseur → les siens (identifiant vérifié à l'envoi).
// Le filtre par rôle passe AVANT tout autre ; aucun total n'est rendu.
function listerSignalements_(compte, corps) {
  const voitTout = SIG_ROLES_SUIVI.indexOf(compte.role) > -1;
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SIGNALEMENTS);
  const derniere = sh ? sh.getLastRow() : 0;
  const lignes = derniere > 1 ? sh.getRange(2, 1, derniere - 1, SIG_ENTETES.length).getValues() : [];
  const chantier = typeof corps.chantier === 'string' ? corps.chantier.trim().toLowerCase().slice(0, SIG_MAX_CHANTIER) : '';
  const tout = corps.tout === true;
  const date = v => (v instanceof Date ? texteDate_(v.getTime()) : String(v || ''));
  const res = [];
  for (let i = lignes.length - 1; i >= 0 && res.length < SIG_MAX_LISTE; i--) {   // les plus récents d'abord
    const r = lignes[i];
    const id = String(r[COL_S.id - 1] || '');
    if (!id) continue;
    const mien = !!compte.id && String(r[COL_S.auteurId - 1] || '') === compte.id;
    if (!voitTout && !mien) continue;
    if (chantier && String(r[COL_S.chantier - 1] || '').trim().toLowerCase() !== chantier) continue;
    const statut = statutLu_(r[COL_S.statut - 1]);
    if (!tout && statut === 'Clos') continue;
    res.push({ id: id, recu: date(r[COL_S.recu - 1]), saisi: String(r[COL_S.saisi - 1] || ''), chantier: String(r[COL_S.chantier - 1] || ''),
      auteur: String(r[COL_S.auteur - 1] || ''), type: String(r[COL_S.type - 1] || ''), urgence: String(r[COL_S.urgence - 1] || ''),
      repere: String(r[COL_S.repere - 1] || ''), commentaire: String(r[COL_S.commentaire - 1] || ''), photos: Number(r[COL_S.photos - 1]) || 0,
      atelier: String(r[COL_S.atelier - 1] || '') === 'Oui', statut: statut,
      mailReporte: /reporté/.test(String(r[COL_S.mail - 1] || '')),
      modifLe: date(r[COL_S.modifLe - 1]), modifPar: String(r[COL_S.modifPar - 1] || ''), mien: mien });
  }
  return avecJeton_({ ok: true, code: 'OK', message: res.length + ' signalement(s)',
    data: { signalements: res, peutChanger: voitTout, statuts: SIG_STATUTS, plein: res.length >= SIG_MAX_LISTE } }, compte);
}

// ── Suivi : changement de statut (Conducteur, Admin, Atelier) ──
// Même réponse pour « inconnu » et « interdit » : on n'apprend pas qu'un numéro existe.
function changerStatutSignalement_(compte, corps) {
  const REFUS = { ok: false, code: 'INTERDIT', message: 'Signalement introuvable, ou vous ne pouvez pas changer son statut.' };
  if (SIG_ROLES_SUIVI.indexOf(compte.role) < 0) return avecJeton_(REFUS, compte);
  if (typeof corps.statut !== 'string' || SIG_STATUTS.indexOf(corps.statut) < 0) return avecJeton_({ ok: false, code: 'DONNEES_INVALIDES', message: 'Statut inconnu' }, compte);
  if (typeof corps.id !== 'string' || !idValide_(corps.id)) return avecJeton_(REFUS, compte);
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SIGNALEMENTS);
  if (!sh) return avecJeton_(REFUS, compte);
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(15000)) return avecJeton_({ ok: false, code: 'SERVEUR_OCCUPE', message: 'Serveur occupé : réessayez dans un instant.' }, compte);
  try {
    const ligne = chercherSignalement_(sh, corps.id);   // cherché sous verrou, par son numéro
    if (!ligne) return avecJeton_(REFUS, compte);
    const maintenant = new Date();
    sh.getRange(ligne, COL_S.statut, 1, 3).setValues([[corps.statut, maintenant, cellule_(compte.nom || compte.id)]]);
    return avecJeton_({ ok: true, code: 'OK', message: 'Statut enregistré : ' + corps.statut,
      data: { id: corps.id, statut: corps.statut, modifLe: texteDate_(maintenant.getTime()), modifPar: compte.nom || compte.id } }, compte);
  } finally { verrou.releaseLock(); }
}

// ── Installation du lot 7 (une fonction par environnement ; relançable sans danger) ──
function etapesLot7_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const regleStatut = sh => {
    try { return sh.getRange(2, COL_S.statut).getDataValidation(); } catch (e) { return null; }
  };
  return [
    { nom: 'Onglet « ' + SHEET_SIGNALEMENTS + ' » (titres et liste déroulante des statuts)',
      fait: () => {
        const sh = ss.getSheetByName(SHEET_SIGNALEMENTS);
        if (!sh) return false;
        const titres = sh.getRange(1, 1, 1, SIG_ENTETES.length).getValues()[0];
        return SIG_ENTETES.every((t, i) => String(titres[i]) === t) && !!regleStatut(sh);
      },
      action: () => {
        const sh = ss.getSheetByName(SHEET_SIGNALEMENTS);
        if (!sh) { feuilleSignalements_(); return 'onglet créé'; }   // titres, liste des statuts, colonnes de texte en texte brut
        // Onglet déjà là (créé par un premier signalement, ou par quelqu'un) : jamais rien réécrire par-dessus des données
        const titres = sh.getRange(1, 1, 1, SIG_ENTETES.length).getValues()[0];
        if (!SIG_ENTETES.every((t, i) => String(titres[i]) === t)) {
          if (sh.getLastRow() > 1 || titres.some(t => String(t).trim() !== '')) throw new Error('un onglet « ' + SHEET_SIGNALEMENTS + ' » existe déjà avec d’autres titres : le renommer, puis relancer');
          sh.getRange(1, 1, 1, SIG_ENTETES.length).setValues([SIG_ENTETES]);
        }
        preparerOngletSignalements_(sh);
        return 'onglet prêt';
      } },
  ];
}
// Informations utiles à Franck (jamais bloquantes) : chantiers en cours sans conducteur, chefs d'atelier
function infosLot7_() {
  const sans = lignesChantiers_().filter(r => String(r[2] || '').trim() === STATUTS_CHANTIER[1] && !emailContact_(r[3])).map(r => String(r[0]));
  const chefs = chefsAtelier_().length;
  return [
    sans.length ? 'ℹ ' + sans.length + ' chantier(s) « ' + STATUTS_CHANTIER[1] + ' » sans conducteur connu (onglet Chantiers, colonne D vide ou nom absent de Contacts) : leurs signalements arriveront à Franck'
                : 'ℹ Tous les chantiers « ' + STATUTS_CHANTIER[1] + ' » ont un conducteur connu.',
    chefs ? 'ℹ Chef(s) d’atelier (Contacts, ChefAtelier = O) : ' + chefs + ' adresse(s).'
          : 'ℹ Aucun chef d’atelier dans Contacts (colonne ChefAtelier = O) : la case « Prévenir l’atelier » n’enverra de mail à personne.',
  ].join('\n');
}
function installerLot7_(attendu) {
  const r = installer_('Lot 7', attendu, etapesLot7_());
  let infos = '';
  if (r.ok) { try { infos = '\n' + infosLot7_(); } catch (e) { infos = '\n(informations indisponibles : ' + e.message + ')'; } Logger.log(infos); }
  return r.texte + infos;
}
function installerLot7Test() { return installerLot7_('TEST'); }
function installerLot7Production() { return installerLot7_('PRODUCTION'); }

// ████ Notes.gs ████
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
// LOT 3 — NOTES DE CHANTIER : la liste des choses à faire d'un chantier (façon « Google Keep ») ; aucun mail
//
// Un élément = une ligne de texte et une case à cocher. Pas de suppression : un élément coché passe dans
// « Éléments terminés », d'où on peut le décocher. À l'écran : ni auteur, ni date. Le Sheet garde qui a fait quoi
// et quand (onglet « Notes historique »), comme filet de sécurité.
//
// Un nouvel élément et chaque geste arrivent comme une fiche (action « fiche ») : numéro unique, renvoi automatique,
// onglet Envois, tout cela est commun (Api.gs). Deux types de fiche :
//   « note-chantier » : un nouvel élément { chantier, texte } ;
//   « note-action »   : un geste { note, geste: modifier | fait | defaire, texte? } sur un élément existant.
// Ce fichier ajoute :
//   - refusNote_          : contrôle des données ET des droits, AVANT de réserver un numéro (refus définitif) ;
//   - traiterNoteChantier / traiterNoteAction : l'écriture, sous verrou, ligne retrouvée par son numéro ;
//   - listerNotes_, notesNouvelles_, marquerNotesVues_ : les lectures (droits vérifiés ici) ;
//   - installerLot3Test / installerLot3Production.
// Droits : lire, ajouter, modifier, cocher, décocher = toute personne qui a accès au chantier ;
//          vue « Tous chantiers » = conducteurs et admin.
// Plan : docs/lot3-plan.md (chapitre 14). Décisions : D3-… (DECISIONS.md).
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
const SHEET_NOTES = 'Notes';
const SHEET_NOTES_HISTO = 'Notes historique';
const SHEET_NOTES_VUES = 'Notes vues';
const NOTE_GESTES = ['modifier', 'fait', 'defaire'];
const NOTE_MAX_TEXTE = 2000, NOTE_MAX_CHANTIER = 150;
const NOTE_MAX_A_FAIRE = 300, NOTE_MAX_TERMINES = 300, NOTE_MAX_TOUS = 300;
const NOTE_ENTETES = ['Numéro', 'Chantier', 'Texte', 'Fait', 'Créé le', 'Créé par', 'Texte modifié le', 'Texte modifié par (identifiant)', 'Coché le', 'Coché par'];
const COL_N = { id: 1, chantier: 2, texte: 3, fait: 4, cree: 5, creePar: 6, texteLe: 7, texteParId: 8, cocheLe: 9, cochePar: 10 };
const NOTE_COLONNES_TEXTE = [COL_N.id, COL_N.chantier, COL_N.texte, COL_N.creePar, COL_N.texteParId, COL_N.cochePar];
const NOTE_HISTO_ENTETES = ['Le', 'Numéro', 'Chantier', 'Geste', 'Ancien texte', 'Nouveau texte', 'Par', 'Par (identifiant)'];
const NOTE_HISTO_TEXTE = [2, 3, 4, 5, 6, 7, 8];
const NOTE_VUES_ENTETES = ['Identifiant', 'Chantier', 'Vue le'];
const NOTE_REFUS_DROIT = 'Cet élément n’existe pas, ou ce chantier ne fait pas partie de vos chantiers.';

// ── Petits outils ──
function noteTexte_(v) { return typeof v === 'string' ? v.trim() : ''; }
// Texte d'un élément : une seule ligne. Un retour à la ligne ou une tabulation devient une espace (jamais un refus :
// une dictée ou un collage ne doit pas faire perdre l'élément).
function noteLigne_(v) { return typeof v === 'string' ? v.replace(/[\r\n\t\u2028\u2029]+/g, ' ').replace(/ {2,}/g, ' ').trim() : ''; }
// Erreurs que recevoirFiche_ ne signale PAS à Franck par mail : « occupé » (le téléphone réessaie) et « refus » (définitif)
function noteOccupe_() { return Object.assign(new Error('Serveur occupé, nouvel essai automatique'), { occupe: true }); }
function noteRefus_(message) { return Object.assign(new Error(message), { refusDefinitif: true }); }
function noteChef_(compte) { return !!compte && ROLES_TOUS_CHANTIERS.indexOf(compte.role) > -1; }
function noteMs_(v) { return v instanceof Date ? v.getTime() : 0; }
function noteQui_(compte) { return (compte.nom || compte.id) + ' (' + compte.id + ')'; }
// Nom du chantier tel qu'il est écrit dans l'onglet Chantiers ('' s'il n'y est pas)
function noteChantierConnu_(nom) { const l = ligneChantier_(nom); return l ? String(l[0]).trim() : ''; }
// Accès au chantier : conducteurs et admin partout, les autres seulement si la case du chantier est cochée
function notePeutLire_(compte, chantier) { return !!compte && !!compte.id && !!chantier && peutLireChantier_(compte, chantier); }

// ── Onglets ──
// Colonnes de texte en « texte brut » : Sheets ne transforme pas « 1/2 » en date ni « 0123 » en nombre
function noteFormats_(sh, colonnesTexte) {
  const lignes = Math.max(1, sh.getMaxRows() - 1);
  colonnesTexte.forEach(c => sh.getRange(2, c, lignes, 1).setNumberFormat('@'));
}
function noteFeuille_(nom, entetes, colonnesTexte) {
  const existait = !!SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nom);
  const sh = feuille_(nom, entetes);
  if (!existait) noteFormats_(sh, colonnesTexte);
  return sh;
}
// Un onglet du même nom mais aux autres titres (première version du lot, restée sur la copie TEST) n'est JAMAIS lu ni
// écrit : le téléphone réessaiera, et l'installation dira quoi faire.
function noteTitresBons_(sh, entetes) {
  if (sh.getLastColumn() < entetes.length) return false;   // onglet plus étroit que prévu : pas les bons titres (et pas de lecture hors limites)
  const titres = sh.getRange(1, 1, 1, entetes.length).getValues()[0];
  return entetes.every((t, i) => String(titres[i]) === t);
}
// Titres changés (un titre de colonne renommé à la main, ou la première version restée sur la copie TEST) : rien n'est lu ni
// écrit, les téléphones gardent tout et réessaient, et Franck est prévenu par mail (une fois par jour) : sans cela, toutes
// les listes seraient bloquées sans que personne le sache.
function noteOngletVerifie_(sh, entetes) {
  if (noteTitresBons_(sh, entetes)) return sh;
  alerte_('Les listes « Notes » des chantiers sont bloquées : la ligne de titres de l’onglet « ' + sh.getName() + ' » n’est plus celle attendue ('
    + entetes.join(' | ') + '). Remettez ces titres, ou renommez l’onglet puis lancez installerLot3Production. Rien n’est perdu : les téléphones gardent tout et réessaient.', 'notes');
  throw Object.assign(new Error('Les onglets des notes ne sont pas à jour sur le serveur (titres changés, ou installation du lot 3 à faire).'), { occupe: true });
}
function feuilleNotes_() { return noteOngletVerifie_(noteFeuille_(SHEET_NOTES, NOTE_ENTETES, NOTE_COLONNES_TEXTE), NOTE_ENTETES); }
function feuilleNotesHisto_() { return noteOngletVerifie_(noteFeuille_(SHEET_NOTES_HISTO, NOTE_HISTO_ENTETES, NOTE_HISTO_TEXTE), NOTE_HISTO_ENTETES); }
function feuilleNotesVues_() { return noteFeuille_(SHEET_NOTES_VUES, NOTE_VUES_ENTETES, [1, 2]); }
// Nouvelle ligne en bas de l'onglet, colonnes de texte mises en « texte brut » AVANT l'écriture (au-delà des lignes
// formatées à l'installation, Sheets transformerait « 12/11 » en date). À appeler sous verrou.
function noteAjouterLigne_(sh, valeurs, colonnesTexte) {
  const ligne = sh.getLastRow() + 1;
  if (ligne > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 50);
  // colonnes voisines regroupées : une seule demande à Sheets par groupe
  for (let i = 0; i < colonnesTexte.length; i++) {
    let n = 1;
    while (i + n < colonnesTexte.length && colonnesTexte[i + n] === colonnesTexte[i] + n) n++;
    sh.getRange(ligne, colonnesTexte[i], 1, n).setNumberFormat('@');
    i += n - 1;
  }
  sh.getRange(ligne, 1, 1, valeurs.length).setValues([valeurs.map(cellule_)]);
  return ligne;
}
// Le filet de sécurité : une ligne par geste (qui, quand, quoi). Jamais lu par l'appli. À appeler sous verrou.
function noteHistorique_(id, chantier, geste, ancien, nouveau, compte) {
  noteAjouterLigne_(feuilleNotesHisto_(), [new Date(), id, chantier, geste, ancien, nouveau, compte.nom || compte.id, compte.id], NOTE_HISTO_TEXTE);
}

// Toutes les lignes de l'onglet Notes (sans les titres), de la plus ancienne à la plus récente d'après « Créé le »
// (jamais d'après leur position : Franck peut trier l'onglet) ; [] si l'onglet n'existe pas encore
function lignesNotes_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NOTES);
  if (sh) noteOngletVerifie_(sh, NOTE_ENTETES);
  const derniere = sh ? sh.getLastRow() : 0;
  const lignes = derniere > 1 ? sh.getRange(2, 1, derniere - 1, NOTE_ENTETES.length).getValues() : [];
  return lignes.filter(r => String(r[COL_N.id - 1] || '')).map((r, i) => ({ r: r, i: i, t: noteMs_(r[COL_N.cree - 1]) }))
    .sort((a, b) => (a.t - b.t) || (a.i - b.i)).map(x => x.r);
}
// Ligne d'un élément d'après son numéro (colonne A), ou 0. Jamais par position : Franck peut trier l'onglet.
function chercherNote_(sh, id) {
  const derniere = sh ? sh.getLastRow() : 0;
  if (derniere < 2) return 0;
  const ids = sh.getRange(2, COL_N.id, derniere - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return i + 2;
  return 0;
}
function noteLue_(id) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NOTES);
  if (sh) noteOngletVerifie_(sh, NOTE_ENTETES);
  const ligne = chercherNote_(sh, id);
  return ligne ? { sh: sh, ligne: ligne, r: sh.getRange(ligne, 1, 1, NOTE_ENTETES.length).getValues()[0] } : null;
}
function noteFaite_(r) { return String(r[COL_N.fait - 1] || '') === 'Oui'; }

// ── Contrôle AVANT tout traitement : null si tout va bien, sinon { code, message } ──
// DONNEES_INVALIDES = refus définitif (la fiche reste dans le téléphone, marquée « à vérifier ») ;
// CONNEXION_REQUISE = la fiche attend dans le téléphone que la personne se reconnecte (jamais d'élément sans auteur).
function refusNote_(d, compte) {
  d = d || {};
  const refus = m => ({ code: 'DONNEES_INVALIDES', message: m });
  const CONTROLE = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/;   // après nettoyage des retours à la ligne : plus aucun caractère invisible
  if (!compte || !compte.id) return { code: 'CONNEXION_REQUISE', message: 'Connectez-vous depuis l’accueil : c’est gardé dans le téléphone et partira ensuite.' };
  if (d.texte != null && typeof d.texte !== 'string') return refus('Texte invalide');
  const texte = noteLigne_(d.texte);
  if (texte.length > NOTE_MAX_TEXTE) return refus('Texte trop long (' + NOTE_MAX_TEXTE + ' caractères au plus)');
  if (CONTROLE.test(texte)) return refus('Texte invalide');

  if (d.type === 'note-chantier') {
    const chantier = noteTexte_(d.chantier);
    if (!chantier || chantier.length > NOTE_MAX_CHANTIER || CONTROLE.test(chantier)) return refus('Chantier manquant ou invalide');
    if (!texte) return refus('Élément vide : écrivez un texte');
    // Même réponse pour « chantier inconnu » et « chantier interdit » : on n'apprend pas qu'un chantier existe
    const connu = noteChantierConnu_(chantier);
    if (!connu || !notePeutLire_(compte, connu)) return refus('Ce chantier ne fait pas partie de vos chantiers : l’élément n’est pas enregistré. Voyez avec le bureau.');
    return null;
  }

  if (d.type === 'note-action') {
    if (NOTE_GESTES.indexOf(d.geste) < 0) return refus('Geste inconnu');
    if (typeof d.note !== 'string' || !idValide_(d.note)) return refus('Numéro d’élément invalide');
    const n = noteLue_(d.note);
    if (!n || !notePeutLire_(compte, String(n.r[COL_N.chantier - 1]))) return refus(NOTE_REFUS_DROIT);
    if (d.geste === 'modifier' && !texte) return refus('Le texte ne peut pas être vide (un élément ne se supprime pas : cochez-le)');
    return null;
  }
  return refus('Type de fiche inconnu');
}

// ── Nouvel élément (appelé par traiterFiche_) ──
// contexte : { id (numéro de la fiche = numéro de l'élément), compte (profil vérifié par le jeton) }
function traiterNoteChantier(data, brut, contexte) {
  if (!contexte || !contexte.id) throw new Error('Élément refusé : numéro de fiche absent (page trop ancienne)');
  const compte = contexte.compte;
  const refus = refusNote_(brut, compte);
  if (refus) throw noteRefus_(refus.message);
  const chantier = noteChantierConnu_(brut.chantier), texte = noteLigne_(brut.texte);
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(15000)) throw noteOccupe_();
  try {
    const sh = feuilleNotes_();
    feuilleNotesHisto_();   // vérifié AVANT d'écrire : jamais un élément sans sa ligne d'historique
    if (chercherNote_(sh, contexte.id)) return;   // déjà écrit (nouvel essai après une coupure) : rien à refaire
    const maintenant = new Date(), ligne = [];
    for (let c = 1; c <= NOTE_ENTETES.length; c++) ligne.push('');
    ligne[COL_N.id - 1] = contexte.id; ligne[COL_N.chantier - 1] = chantier; ligne[COL_N.texte - 1] = texte;
    ligne[COL_N.cree - 1] = maintenant; ligne[COL_N.creePar - 1] = noteQui_(compte);
    ligne[COL_N.texteLe - 1] = maintenant; ligne[COL_N.texteParId - 1] = compte.id;
    // L'historique d'abord : si une panne coupe entre les deux écritures, le nouvel essai refait le tout
    // (une ligne d'historique en double vaut mieux qu'un élément sans trace de son auteur)
    noteHistorique_(contexte.id, chantier, 'création', '', texte, compte);
    noteAjouterLigne_(sh, ligne, NOTE_COLONNES_TEXTE);
  } finally { verrou.releaseLock(); }
}

// ── Geste sur un élément (appelé par traiterFiche_) : modifier le texte, cocher, décocher ──
// Deux personnes modifient le même élément : la dernière modification reçue l'emporte (heure du serveur) ;
// l'historique garde les deux textes. Un geste répété ne change rien.
function traiterNoteAction(data, brut, contexte) {
  const compte = contexte && contexte.compte;
  const refus = refusNote_(brut, compte);
  if (refus) throw noteRefus_(refus.message);
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(15000)) throw noteOccupe_();
  try {
    feuilleNotesHisto_();   // vérifié AVANT d'écrire : jamais un geste sans sa ligne d'historique
    const n = noteLue_(brut.note);   // relu sous verrou
    if (!n) throw noteRefus_(NOTE_REFUS_DROIT);
    const r = n.r, maintenant = new Date(), chantier = String(r[COL_N.chantier - 1] || '');
    const ecrire = (col, valeurs) => n.sh.getRange(n.ligne, col, 1, valeurs.length).setValues([valeurs.map(cellule_)]);
    if (brut.geste === 'modifier') {
      const texte = noteLigne_(brut.texte), ancien = String(r[COL_N.texte - 1] || '');
      if (texte === ancien) return;
      // « vu » = le texte que le téléphone avait sous les yeux. S'il n'est plus le texte actuel, quelqu'un d'autre l'a changé
      // entre-temps : la modification reçue l'emporte quand même, et l'historique le dit (rien à l'écran).
      const enMemeTemps = typeof brut.vu === 'string' && noteLigne_(brut.vu) !== ancien && String(r[COL_N.texteParId - 1] || '') !== compte.id;
      noteHistorique_(brut.note, chantier, enMemeTemps ? 'modification en même temps' : 'modification', ancien, texte, compte);   // l'historique d'abord
      ecrire(COL_N.texte, [texte]);
      ecrire(COL_N.texteLe, [maintenant, compte.id]);
    } else if (brut.geste === 'fait') {
      if (noteFaite_(r)) return;
      noteHistorique_(brut.note, chantier, 'coché', '', '', compte);
      ecrire(COL_N.fait, ['Oui']);
      ecrire(COL_N.cocheLe, [maintenant, noteQui_(compte)]);
    } else {
      if (!noteFaite_(r)) return;
      noteHistorique_(brut.note, chantier, 'décoché', '', '', compte);
      ecrire(COL_N.fait, ['']);
      ecrire(COL_N.cocheLe, ['', '']);
    }
  } finally { verrou.releaseLock(); }
}

// ── Notes vues (chiffre rouge « nouveau » de l'accueil) ──
// Dernière visite de chaque chantier par ce compte : { cléDuChantier: millisecondes }
function notesVues_(id) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NOTES_VUES);
  const res = {};
  if (!sh || sh.getLastRow() < 2) return res;
  sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues().forEach(r => {
    if (String(r[0]) === id) res[cleChantier_(r[1])] = Math.max(res[cleChantier_(r[1])] || 0, noteMs_(r[2]));
  });
  return res;
}
// « Nouveau » pour ce compte : un élément À FAIRE dont le texte a été écrit ou modifié par quelqu'un d'autre
// après sa dernière visite du chantier
function noteNouvelle_(r, compte, vues) {
  if (noteFaite_(r) || String(r[COL_N.texteParId - 1] || '') === compte.id) return false;
  return noteMs_(r[COL_N.texteLe - 1]) > (vues[cleChantier_(r[COL_N.chantier - 1])] || 0);
}
// Action « notesVues » { chantier, jusqua } : envoyée par la page APRÈS l'affichage de la liste, avec l'heure du serveur
// de cette liste (jamais celle du téléphone). La visite ne recule jamais et ne dépasse jamais l'heure du serveur.
// Avec { tous: true } (conducteurs et admin, depuis la vue « Tous chantiers ») : tous les chantiers qui ont des éléments.
function marquerNotesVues_(compte, corps) {
  const REFUS = { ok: false, code: 'INTERDIT', message: 'Ce chantier ne fait pas partie de vos chantiers : voyez avec le bureau.' };
  let chantiers;
  if (corps.tous === true) {
    if (!noteChef_(compte)) return avecJeton_(REFUS, compte);
    const vus = {};
    lignesNotes_().forEach(r => { const n = String(r[COL_N.chantier - 1] || '').trim(); if (n) vus[cleChantier_(n)] = n; });
    chantiers = Object.keys(vus).map(k => vus[k]);
  } else {
    const chantier = noteChantierConnu_(typeof corps.chantier === 'string' ? corps.chantier.trim().slice(0, NOTE_MAX_CHANTIER) : '');
    if (!chantier || !notePeutLire_(compte, chantier)) return avecJeton_(REFUS, compte);
    chantiers = [chantier];
  }
  const maintenant = Date.now();
  const jusqua = typeof corps.jusqua === 'number' && isFinite(corps.jusqua) && corps.jusqua > 0 ? Math.min(corps.jusqua, maintenant) : maintenant;
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(5000)) return avecJeton_({ ok: false, code: 'SERVEUR_OCCUPE', message: 'Serveur occupé' }, compte);
  try {
    const sh = feuilleNotesVues_(), derniere = sh.getLastRow();
    const lignes = derniere > 1 ? sh.getRange(2, 1, derniere - 1, 3).getValues() : [];
    const nouvelles = [];
    chantiers.forEach(chantier => {
      for (let i = 0; i < lignes.length; i++) {
        if (String(lignes[i][0]) !== compte.id || cleChantier_(lignes[i][1]) !== cleChantier_(chantier)) continue;
        if (noteMs_(lignes[i][2]) < jusqua) sh.getRange(i + 2, 3).setValue(new Date(jusqua));
        return;
      }
      nouvelles.push([cellule_(compte.id), cellule_(chantier), new Date(jusqua)]);
    });
    // Les nouvelles lignes en UNE écriture (50 chantiers d'un coup ne tiennent pas le verrou du script 20 secondes)
    if (nouvelles.length) {
      const debut = sh.getLastRow() + 1, manque = debut + nouvelles.length - 1 - sh.getMaxRows();
      if (manque > 0) sh.insertRowsAfter(sh.getMaxRows(), manque + 50);
      sh.getRange(debut, 1, nouvelles.length, 2).setNumberFormat('@');
      sh.getRange(debut, 1, nouvelles.length, 3).setValues(nouvelles);
    }
  } finally { verrou.releaseLock(); }
  return avecJeton_({ ok: true, code: 'OK', message: 'Visite notée' }, compte);
}

// ── Lecture ──
// Ce que l'appli reçoit d'un élément : son numéro, son texte, s'il est fait, s'il est nouveau. Ni auteur, ni date.
function noteObjet_(r, compte, vues, avecChantier, avecDate) {
  const o = { id: String(r[COL_N.id - 1]), texte: String(r[COL_N.texte - 1] || ''), fait: noteFaite_(r), nouveau: noteNouvelle_(r, compte, vues) };
  if (avecChantier) o.chantier = String(r[COL_N.chantier - 1] || '');
  if (avecDate) o.cree = noteMs_(r[COL_N.cree - 1]);   // lot 13 : la date de l'élément, pour « Mes notes »
  return o;
}
// Lot 13 — l'identifiant du compte qui a CRÉÉ l'élément : le serveur écrit « Nom (identifiant) » à la création (noteQui_),
// l'identifiant est donc toujours la dernière parenthèse. Jamais lu dans ce que dit le téléphone.
function noteAuteurId_(r) {
  const m = /\(([^()\s]+)\)\s*$/.exec(String(r[COL_N.creePar - 1] || ''));
  return m ? normaliserId_(m[1]) : '';
}
// corps : { chantier?, recherche?, nouveau?, termines?, miennes? }.
// Lot 13 — miennes: true (sans chantier) : « Mes notes », pour tout compte : les éléments que CE compte a créés, sur les
// chantiers qu'il peut encore lire et qui ne sont pas « Terminé », le plus récent en haut, avec le chantier et la date ;
// les éléments terminés sont rendus aussi.
// Avec un chantier (accès au chantier) : ses éléments à faire (dans l'ordre où ils ont été ajoutés), puis ses éléments terminés
// (les derniers cochés en haut). Sans chantier : vue « Tous chantiers », réservée aux conducteurs et à l'admin ;
// les éléments terminés n'y sont rendus que sur demande (termines: true).
// Les filtres sont appliqués ICI, avant les plafonds : la recherche porte sur tous les éléments.
function listerNotes_(compte, corps) {
  const REFUS = { ok: false, code: 'INTERDIT', message: 'Ce chantier ne fait pas partie de vos chantiers : voyez avec le bureau.' };
  const demande = typeof corps.chantier === 'string' ? corps.chantier.trim().slice(0, NOTE_MAX_CHANTIER) : '';
  let chantier = '';
  if (demande) {
    chantier = noteChantierConnu_(demande);
    if (!chantier || !notePeutLire_(compte, chantier)) return avecJeton_(REFUS, compte);
  } else if (corps.miennes !== true && !noteChef_(compte)) {
    return avecJeton_({ ok: false, code: 'INTERDIT', message: 'La vue « Tous chantiers » est réservée aux conducteurs : ouvrez les notes depuis un chantier.' }, compte);
  }
  const minus = v => String(v || '').toLowerCase();
  const recherche = typeof corps.recherche === 'string' ? minus(corps.recherche.trim().slice(0, 100)) : '';
  const miennes = !demande && corps.miennes === true;
  const nouveau = corps.nouveau === true, avecTermines = !!demande || corps.termines === true || miennes;
  let lisibles = null;
  if (miennes) {
    lisibles = {};
    chantiersVisibles_(compte).forEach(c => { if (String(c.statut || '').trim() !== 'Terminé') lisibles[cleChantier_(c.nom)] = true; });
  }
  const heure = Date.now();   // heure du serveur de cette liste : la page la renvoie dans « notesVues »
  const vues = notesVues_(compte.id), lignes = lignesNotes_();
  const maxAFaire = demande ? NOTE_MAX_A_FAIRE : NOTE_MAX_TOUS, aFaire = [], termines = [];
  let plein = false;
  for (let i = lignes.length - 1; i >= 0; i--) {   // du plus récent au plus ancien : au-delà du plafond, ce sont les plus anciens qui manquent
    const r = lignes[i];
    if (demande && cleChantier_(r[COL_N.chantier - 1]) !== cleChantier_(chantier)) continue;
    if (miennes && (noteAuteurId_(r) !== compte.id || !lisibles[cleChantier_(r[COL_N.chantier - 1])])) continue;
    if (recherche && minus(r[COL_N.texte - 1]).indexOf(recherche) < 0 && minus(r[COL_N.chantier - 1]).indexOf(recherche) < 0) continue;
    if (nouveau && !noteNouvelle_(r, compte, vues)) continue;
    if (noteFaite_(r)) { if (avecTermines) termines.push(r); continue; }
    if (aFaire.length < maxAFaire) aFaire.push(noteObjet_(r, compte, vues, !demande, miennes)); else plein = true;
  }
  // La liste d'un chantier s'affiche comme une liste dictée : le plus ancien en haut, le dernier ajouté en bas.
  // « Mes notes » : le plus récent en haut (ce qu'on vient d'écrire est sous les yeux).
  if (!miennes) aFaire.reverse();
  // Éléments terminés : les derniers cochés en haut ; le nombre total est rendu même au-delà du plafond
  termines.sort((a, b) => noteMs_(b[COL_N.cocheLe - 1]) - noteMs_(a[COL_N.cocheLe - 1]));
  return avecJeton_({ ok: true, code: 'OK', message: aFaire.length + ' élément(s) à faire',
    data: { aFaire: aFaire, termines: termines.slice(0, NOTE_MAX_TERMINES).map(r => noteObjet_(r, compte, vues, !demande, miennes)), nbTermines: termines.length,
      chantier: chantier, heure: heure, plein: plein, miennes: miennes } }, compte);
}
// Nombre d'éléments nouveaux par chantier visible (chiffres rouges de l'accueil)
function notesNouvelles_(compte) {
  const visibles = {};   // les chantiers que l'accueil montre à ce compte (un poseur ne voit pas un chantier « Terminé »)
  chantiersVisibles_(compte).forEach(c => { visibles[cleChantier_(c.nom)] = true; });
  const vues = notesVues_(compte.id), parChantier = {};
  let total = 0;
  lignesNotes_().forEach(r => {
    if (!visibles[cleChantier_(r[COL_N.chantier - 1])] || !noteNouvelle_(r, compte, vues)) return;
    const nom = String(r[COL_N.chantier - 1]).trim();
    parChantier[nom] = (parChantier[nom] || 0) + 1; total++;
  });
  return avecJeton_({ ok: true, code: 'OK', message: total + ' élément(s) nouveau(x)', data: { parChantier: parChantier, total: total } }, compte);
}

// ── Installation du lot 3 (une fonction par environnement ; relançable sans danger) ──
function etapesLot3_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const etape = (nom, entetes, colonnesTexte) => ({
    nom: 'Onglet « ' + nom + ' »',
    fait: () => { const sh = ss.getSheetByName(nom); return !!sh && noteTitresBons_(sh, entetes); },
    action: () => {
      const sh = ss.getSheetByName(nom);
      if (!sh) { noteFeuille_(nom, entetes, colonnesTexte); return 'onglet créé'; }
      // Onglet déjà là : jamais rien réécrire par-dessus des données
      const titres = sh.getRange(1, 1, 1, Math.max(entetes.length, sh.getLastColumn())).getValues()[0];
      if (sh.getLastRow() > 1 || titres.some(t => String(t).trim() !== '')) throw new Error('un onglet « ' + nom + ' » existe déjà avec d’autres titres : le renommer, puis relancer');
      sh.getRange(1, 1, 1, entetes.length).setValues([entetes]);
      noteFormats_(sh, colonnesTexte);
      return 'onglet prêt';
    } });
  return [
    etape(SHEET_NOTES, NOTE_ENTETES, NOTE_COLONNES_TEXTE),
    etape(SHEET_NOTES_HISTO, NOTE_HISTO_ENTETES, NOTE_HISTO_TEXTE),
    etape(SHEET_NOTES_VUES, NOTE_VUES_ENTETES, [1, 2]),
  ];
}
function installerLot3_(attendu) { return installer_('Lot 3', attendu, etapesLot3_()).texte; }
function installerLot3Test() { return installerLot3_('TEST'); }
function installerLot3Production() { return installerLot3_('PRODUCTION'); }

// ████ Demandes.gs ████
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
// LOT 10a-1 — « À COMMANDER » : le petit matériel des poseurs (quincaillerie, visserie, consommables, outillage)
//
// Une demande = UN article, rattaché à AUCUN chantier : « À commander » ou « Outil en panne », quoi, quantité.
// Elle arrive comme une fiche (action « fiche », type « demande ») et suit le chemin des notes de chantier (Api.gs) :
// compte obligatoire, attente dans le téléphone tant qu'on n'est pas connecté, contrôle du téléphone partagé, pas de PDF,
// pas de mail à l'envoi, pas de recherche de photos, renvoi sans doublon (onglet « Envois »).
//
// Onglet « Demandes » : Date · Poseur · Type · Quoi · Quantité · Commandé (case) · Récapitulatif du · Compte · N° de fiche.
//   - « Récapitulatif du » VIDE = la demande n'est pas encore partie dans un mail ;
//   - une ligne se retrouve par son N° de fiche, jamais par sa position (Franck peut trier l'onglet) ;
//   - titres changés : rien n'est lu ni écrit, les téléphones gardent tout et réessaient, Franck reçoit un mail (un par jour).
//
// LE RÉCAPITULATIF (demRecapituler_), lancé par le réveil des 10 minutes à la fin de traiterComptes (Comptes.gs), sous le
// verrou que traiterComptes tient déjà (il n'est ni repris ni rendu ici) et dans son propre try/catch :
//   - du lundi au vendredi, au premier passage après DEMANDES_HEURE_LIMITE (heure de Paris, calculée ici, jamais avec le
//     fuseau du projet) : toutes les lignes au « Récapitulatif du » vide partent dans UN mail à Franck, puis la date est
//     écrite sur ces lignes, puis la marque « passage du jour fait » est posée (propriété DEMANDES_PASSAGE) ;
//   - aucune demande : aucun mail, mais la marque est posée ;
//   - mail en échec (quota épuisé, panne) : la marque n'est PAS posée, nouvel essai au passage suivant, jusqu'à
//     DEMANDES_FIN_ESSAIS ; après, on abandonne pour ce jour (marque posée, lignes laissées vides, propriété
//     DEMANDES_REPORT) : elles partent en tête du récapitulatif suivant, sous « Demandes non envoyées hier ».
// La réponse donnée au téléphone se lit sur cette MARQUE (pas sur l'horloge) : avant le passage du jour, la demande part
// aujourd'hui ; après, dans le récapitulatif suivant, dont le jour est nommé.
//
// LOT 10a-2 — L'ONGLET « ARTICLES » (facultatif) : une colonne, un article par ligne, tenu par Franck. Le serveur donne
// cette liste avec « Mes demandes » (action « demandes »), donc aux comptes connectés seulement ; le téléphone la garde et
// s'en sert pour ses propositions pendant la frappe. Onglet vide, absent, très long ou illisible : tout marche.
//
// Plan : docs/lot10-plan.md. Décisions : D10-… (DECISIONS.md).
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
const SHEET_DEMANDES = 'Demandes';
const DEM_ENTETES = ['Date', 'Poseur', 'Type', 'Quoi', 'Quantité', 'Commandé', 'Récapitulatif du', 'Compte', 'N° de fiche'];
const COL_DEM = { date: 1, poseur: 2, type: 3, quoi: 4, quantite: 5, commande: 6, recap: 7, compte: 8, fiche: 9 };
// Tout ce qui est du texte reste du texte (« 12/11 » ne devient pas une date, « 0403 » ne perd pas son zéro)
const DEM_COLONNES_TEXTE = [COL_DEM.poseur, COL_DEM.type, COL_DEM.quoi, COL_DEM.quantite, COL_DEM.recap, COL_DEM.compte, COL_DEM.fiche];
const DEM_SORTES = { commander: 'À commander', panne: 'Outil en panne' };   // ce que le téléphone envoie → ce qui est écrit
const DEM_MAX_QUOI = 80, DEM_MAX_QUANTITE = 30;
const DEM_MAX_LISTE = 300;           // « Mes demandes » : lignes rendues au plus
const DEM_NOMS_JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const DEM_PROP_PASSAGE = 'DEMANDES_PASSAGE';   // « aaaa-mm-jj » du dernier jour dont le passage est fait
const DEM_PROP_ENVOI = 'DEMANDES_ENVOI';       // { jour, ms } : le mail de ce jour-là est parti à cet instant (même si les dates n'ont pas pu être écrites)
const DEM_PROP_URGENTS = 'DEMANDES_URGENTS'; // v11.13 : { jour, n } : demandes urgentes envoyées tout de suite ce jour-là
const DEM_NOMS = { commander: 'Quincaillerie', panne: 'Outils' };   // v11.13 : les noms montrés (l'onglet garde DEM_SORTES)
const DEM_PROP_REPORT = 'DEMANDES_REPORT';    // { jour, ms } : récapitulatif abandonné ce jour-là, à cet instant
// Lot 10a-2 : la liste d'articles que Franck propose à tous (facultative)
// v11.11 — L'INTERRUPTEUR (demande de Franck du 11/12/2026) : une ligne de l'onglet « Réglages », case DÉCOCHÉE à l'installation.
// Éteint : la tuile « À commander » est cachée aux gars, et une demande qui arriverait quand même attend dans le téléphone.
const DEM_REGLAGE = 'À commander (petit matériel)';
const DEM_ETEINT = 'Quincaillerie et Outils ne sont pas encore en service : la demande est gardée dans le téléphone';
let DEM_ALLUME_LU_ = null;   // lu une fois par exécution
const SHEET_ARTICLES = 'Articles';
const ART_TITRE = 'Article';         // titre de la colonne A (posé par l'installation ; la liste marche aussi sans lui)
const ART_MAX = 500;                 // articles donnés au téléphone, au plus (les 500 premiers)
const ART_MAX_LIGNES = 2000;         // lignes lues dans l'onglet, au plus (un onglet très long ne ralentit pas la réponse)

// ── L'heure de Paris, calculée par le code (été comme hiver) ──
// { jour: « aaaa-mm-jj », minutes: depuis minuit, semaine: 1 (lundi) … 7 (dimanche) } de l'instant « ms »
function demHeure_(ms) {
  const m = Utilities.formatDate(new Date(ms), 'Europe/Paris', 'yyyy-MM-dd HH:mm').match(/^(\d{4}-\d{2}-\d{2}) (\d{2}):(\d{2})$/);
  if (!m) throw new Error('heure de Paris illisible');
  return { jour: m[1], minutes: Number(m[2]) * 60 + Number(m[3]), semaine: demSemaine_(m[1]) };
}
// Calculs sur un jour « aaaa-mm-jj » (un simple calendrier : aucun fuseau horaire n'entre ici)
function demDateDuJour_(jour, plus) { const p = String(jour).split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2] + (plus || 0))); }
function demSemaine_(jour) { const n = demDateDuJour_(jour).getUTCDay(); return n === 0 ? 7 : n; }
function demJourPlus_(jour, n) { return demDateDuJour_(jour, n).toISOString().slice(0, 10); }
function demCourt_(jour) { return String(jour).slice(8, 10) + '/' + String(jour).slice(5, 7); }                    // « 23/11 »
function demLong_(jour) { return demCourt_(jour) + '/' + String(jour).slice(0, 4); }                              // « 23/11/2026 »
function demNomJour_(jour) { return DEM_NOMS_JOURS[demDateDuJour_(jour).getUTCDay()] + ' ' + demCourt_(jour); }   // « lundi 23/11 »
function demMinutes_(hhmm) { const p = String(hhmm).split(':'); return Number(p[0]) * 60 + Number(p[1]); }
function demHeureTexte_(hhmm) { const p = String(hhmm).split(':'); return Number(p[0]) + ' h ' + p[1]; }           // « 15 h 45 »
function demEstDate_(v) { return Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime()); }
function demMs_(v) { return demEstDate_(v) ? v.getTime() : 0; }

// ── Lecture des cellules ──
// Case « Commandé » : une vraie case cochée, ou (colonne refaite à la main, sans case) un « oui », un « x »…
function demCommande_(v) { return v === true || /^(true|vrai|oui|o|x|ok|✓|✔)$/i.test(String(v === undefined || v === null ? '' : v).trim()); }
// « Récapitulatif du » : « jj/mm/aaaa » ('' : pas encore parti). Une date (cellule remise au format date) est relue de même.
function demRecapTexte_(v) {
  if (demEstDate_(v)) return Utilities.formatDate(v, 'Europe/Paris', 'dd/MM/yyyy');
  return String(v === undefined || v === null ? '' : v).trim();
}
function demSorte_(type) { return String(type) === DEM_SORTES.panne ? 'panne' : 'commander'; }
// v11.13 : « urgent jj/mm/aaaa » dans « Récapitulatif du » = partie tout de suite au bureau ce jour-là → « jj/mm/aaaa », sinon ''
function demUrgentDu_(v) { const m = /^urgent (\d{2}\/\d{2}\/\d{4})$/.exec(demRecapTexte_(v)); return m ? m[1] : ''; }

// ── Onglet ──
function demFormats_(sh) {
  noteFormats_(sh, DEM_COLONNES_TEXTE);
  try { sh.getRange(2, COL_DEM.date, Math.max(1, sh.getMaxRows() - 1), 1).setNumberFormat('dd/MM/yyyy HH:mm'); } catch (e) {}
}
// Titres changés (colonne déplacée, titre renommé) : le serveur ne devine rien. Rien n'est lu ni écrit, les téléphones
// gardent leurs demandes et réessaient, et Franck est prévenu par mail (une fois par jour au plus).
function demOngletVerifie_(sh) {
  if (noteTitresBons_(sh, DEM_ENTETES)) return sh;
  let fonction = 'installerLot10Production';
  try { if (environnementReel_().env === 'TEST') fonction = 'installerLot10Test'; } catch (e) {}
  alerte_('Les demandes « À commander » des poseurs sont bloquées : la ligne de titres de l’onglet « ' + SHEET_DEMANDES + ' » n’est plus celle attendue ('
    + DEM_ENTETES.join(' | ') + '). Remets ces titres, dans cet ordre ; ou renomme l’onglet, puis lance ' + fonction + ' (un onglet neuf sera créé). '
    + 'Rien n’est perdu : les demandes attendent dans les téléphones et repartent une fois les titres remis (si un téléphone affiche « à vérifier », le poseur touche « Réessayer »). Tant que ce n’est pas réparé, le récapitulatif de '
    + demHeureTexte_(DEMANDES_HEURE_LIMITE) + ' ne part pas.', 'demandes');
  throw Object.assign(new Error('L’onglet des demandes n’est pas à jour sur le serveur (titres changés, ou installation du lot 10 à faire) : le bureau est prévenu.'), { occupe: true });
}
// Pour ÉCRIRE : l'onglet est créé s'il manque, vérifié dans tous les cas
function demFeuille_() {
  const existait = !!SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_DEMANDES);
  const sh = feuille_(SHEET_DEMANDES, DEM_ENTETES);
  if (!existait) demFormats_(sh);
  return demOngletVerifie_(sh);
}
// Pour LIRE : jamais créé (null s'il n'existe pas encore), vérifié s'il existe
function demFeuilleLue_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_DEMANDES);
  return sh ? demOngletVerifie_(sh) : null;
}
// Les lignes de l'onglet (sans les titres) qui portent un N° de fiche : [{ r: valeurs, ligne: numéro dans l'onglet }]
function demLignes_(sh) {
  const derniere = sh ? sh.getLastRow() : 0;
  const valeurs = derniere > 1 ? sh.getRange(2, 1, derniere - 1, DEM_ENTETES.length).getValues() : [];
  return valeurs.map((r, i) => ({ r: r, ligne: i + 2 })).filter(x => String(x.r[COL_DEM.fiche - 1] || '') !== '');
}
// Ligne d'une demande d'après son N° de fiche, ou 0
function demChercher_(sh, idFiche) {
  const derniere = sh ? sh.getLastRow() : 0;
  if (derniere < 2) return 0;
  const ids = sh.getRange(2, COL_DEM.fiche, derniere - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(idFiche)) return i + 2;
  return 0;
}
// Demandes de ce compte arrivées AUJOURD'HUI (jour de Paris), sans compter la fiche « sauf » (un renvoi de la même)
function demNombreDuJour_(sh, idCompte, sauf) {
  const maintenant = maintenant_(), aujourdhui = demHeure_(maintenant).jour;
  return demLignes_(sh).filter(x => {
    const r = x.r, t = demMs_(r[COL_DEM.date - 1]);
    if (String(r[COL_DEM.compte - 1]) !== idCompte || String(r[COL_DEM.fiche - 1]) === String(sauf || '')) return false;
    return t > maintenant - 36 * 3600 * 1000 && demHeure_(t).jour === aujourdhui;
  }).length;
}

// ── Quand part le prochain récapitulatif ? (lu sur la MARQUE du jour, pas sur l'horloge) ──
// { aujourdhui: vrai/faux, jour: « lundi 23/11 », texte: la phrase affichée par le téléphone }
function demProchain_() {
  const t = demHeure_(maintenant_());
  const fait = propriete_(DEM_PROP_PASSAGE) === t.jour;
  // Jour ouvré, passage du jour pas encore fait, et encore temps de l'envoyer : elle part aujourd'hui
  if (t.semaine <= 5 && !fait && t.minutes < demMinutes_(DEMANDES_FIN_ESSAIS)) {
    return { aujourdhui: true, jour: demNomJour_(t.jour),
      texte: '✓ Elle part dans le récapitulatif d’aujourd’hui (vers ' + demHeureTexte_(DEMANDES_HEURE_LIMITE) + ').' };
  }
  let suivant = demJourPlus_(t.jour, 1);
  while (demSemaine_(suivant) > 5) suivant = demJourPlus_(suivant, 1);   // samedi, dimanche : lundi
  const nom = demNomJour_(suivant);
  return { aujourdhui: false, jour: nom,
    texte: fait ? '✓ Le récapitulatif d’aujourd’hui est déjà parti : elle sera dans celui de ' + nom + '.'
                : '✓ Elle sera dans le récapitulatif de ' + nom + '.' };
}
// Où en est une demande déjà écrite (renvoi par le téléphone après une réponse perdue)
function demEtatLigne_(r) {
  const recap = demRecapTexte_(r[COL_DEM.recap - 1]);
  if (!recap) return demProchain_();
  const urgent = demUrgentDu_(recap);
  if (urgent) return { aujourdhui: false, jour: '', texte: '✓ Demande déjà reçue : partie tout de suite au bureau (urgent) le ' + urgent.slice(0, 5) + '.' };
  return { aujourdhui: false, jour: '', texte: '✓ Demande déjà reçue : elle est dans le récapitulatif du ' + recap.slice(0, 5) + '.' };
}
// Appelée par Api.gs pour une fiche « demande » déjà traitée (réponse « déjà reçue ») : jamais d'erreur
function demEtatFiche_(idFiche) {
  try {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_DEMANDES);
    if (!sh || !noteTitresBons_(sh, DEM_ENTETES)) return null;
    const ligne = demChercher_(sh, idFiche);
    return ligne ? demEtatLigne_(sh.getRange(ligne, 1, 1, DEM_ENTETES.length).getValues()[0]) : null;
  } catch (e) { return null; }
}

// Les lignes de l'onglet « Réglages » qui portent le libellé de l'interrupteur : [{ ligne, coche }]
function demReglageLignes_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_REGLAGES), l = [];
  if (!sh || sh.getLastRow() < 2) return l;
  const net = x => String(x === null || x === undefined ? '' : x).replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
  sh.getRange(2, 1, Math.min(50, sh.getLastRow() - 1), 2).getValues().forEach((r, i) => { if (net(r[0]) === net(DEM_REGLAGE)) l.push({ ligne: i + 2, coche: r[1] === true }); });
  return l;
}
// Vrai seulement si la case de la ligne « À commander (petit matériel) » est cochée. Ligne absente, en double, ou case qui
// contient autre chose : ÉTEINT. Une panne de lecture du Sheet remonte (le téléphone réessaie).
function demAllume_() {
  if (DEM_ALLUME_LU_ !== null) return DEM_ALLUME_LU_;
  const l = demReglageLignes_();
  DEM_ALLUME_LU_ = l.length === 1 && l[0].coche === true;
  return DEM_ALLUME_LU_;
}
// Pour l'accueil (action « moi ») : { allume } ; illisible : null (inconnu : le téléphone garde ce qu'il savait — v11.13).
function demPourAccueil_() {
  try { return { allume: demAllume_() }; } catch (err) { console.error('demPourAccueil_ :', err.message); return { allume: null }; }
}

// ── Contrôle AVANT tout traitement : null si tout va bien, sinon { code, message } ──
// DONNEES_INVALIDES = refus définitif (la demande reste dans le téléphone, marquée « à vérifier ») ;
// CONNEXION_REQUISE = elle attend dans le téléphone que la personne se connecte (jamais de demande sans nom).
// Peut lever une erreur « occupé » (onglet aux titres changés) : le téléphone garde la demande et réessaie.
function refusDemande_(d, compte, idFiche) {
  // v11.11 : interrupteur éteint → rien n'est noté ; le téléphone GARDE la demande et réessaie (elle partira quand ce sera allumé)
  // « attend » (relecture du 11/12) : ce n'est pas une panne — le téléphone ne compte pas cet essai, la demande attend sans limite
  if (!demAllume_()) throw Object.assign(new Error(DEM_ETEINT), { occupe: true, attend: true });
  d = d || {};
  const refus = m => ({ code: 'DONNEES_INVALIDES', message: m });
  const CONTROLE = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/;
  if (!compte || !compte.id) return { code: 'CONNEXION_REQUISE', message: 'Connectez-vous depuis l’accueil : c’est gardé dans le téléphone et partira ensuite.' };
  if (!Object.prototype.hasOwnProperty.call(DEM_SORTES, d.sorte)) return refus('Choix manquant : « Quincaillerie » ou « Outils »');
  if (d.urgent !== undefined && d.urgent !== null && d.urgent !== true && d.urgent !== false) return refus('Case « urgent » invalide');
  if (typeof d.quoi !== 'string') return refus('« Quoi ? » manquant');
  if (d.quantite !== undefined && d.quantite !== null && typeof d.quantite !== 'string') return refus('Quantité invalide');
  const quoi = noteLigne_(d.quoi), quantite = noteLigne_(d.quantite || '');
  if (!quoi) return refus('« Quoi ? » est vide : écris ce qu’il faut');
  if (quoi.length > DEM_MAX_QUOI) return refus('« Quoi ? » trop long (' + DEM_MAX_QUOI + ' caractères au plus)');
  if (quantite.length > DEM_MAX_QUANTITE) return refus('Quantité trop longue (' + DEM_MAX_QUANTITE + ' caractères au plus)');
  if (CONTROLE.test(quoi) || CONTROLE.test(quantite)) return refus('Texte invalide');
  const sh = demFeuilleLue_();
  if (sh && demNombreDuJour_(sh, compte.id, idFiche) >= DEMANDES_MAX_PAR_JOUR) {
    return refus(DEMANDES_MAX_PAR_JOUR + ' demandes par jour au plus : pour le reste, appelle le bureau (ou touche « Réessayer » demain)');
  }
  return null;
}

// ── Réception d'une demande (appelée par traiterFiche_) ──
// contexte : { id (numéro de la fiche), compte (profil vérifié par le jeton) }. Rend { recap } : quand elle partira.
function traiterDemande(data, brut, contexte) {
  if (!contexte || !contexte.id) throw new Error('Demande refusée : numéro de fiche absent (page trop ancienne)');
  const compte = contexte.compte;
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(15000)) throw noteOccupe_();
  try {
    const sh = demFeuille_();
    const deja = demChercher_(sh, contexte.id);   // déjà écrite (nouvel essai après une coupure) : rien à refaire, la case n'est pas touchée
    if (deja) return { recap: demEtatLigne_(sh.getRange(deja, 1, 1, DEM_ENTETES.length).getValues()[0]) };
    const refus = refusDemande_(brut, compte, contexte.id);   // recontrôlé sous verrou (deux demandes au même instant)
    if (refus) throw noteRefus_(refus.message);
    const ligne = [];
    for (let c = 1; c <= DEM_ENTETES.length; c++) ligne.push('');
    ligne[COL_DEM.date - 1] = new Date(maintenant_());
    ligne[COL_DEM.poseur - 1] = compte.nom || compte.id;
    ligne[COL_DEM.type - 1] = DEM_SORTES[brut.sorte];
    ligne[COL_DEM.quoi - 1] = noteLigne_(brut.quoi);
    ligne[COL_DEM.quantite - 1] = noteLigne_(brut.quantite || '');
    ligne[COL_DEM.compte - 1] = compte.id;
    ligne[COL_DEM.fiche - 1] = contexte.id;
    const numero = noteAjouterLigne_(sh, ligne, DEM_COLONNES_TEXTE);   // textes passés par cellule_ (jamais une formule)
    // La case « Commandé », posée sur CETTE ligne seulement. Si elle ne peut pas l'être, la demande est notée quand même
    // (la lecture accepte une cellule sans case).
    try { sh.getRange(numero, COL_DEM.commande).insertCheckboxes(); } catch (e) { console.error('case Commandé :', e.message); }
    // L'écriture est POUSSÉE dans le Sheet avant de rendre le verrou : sans cela, la demande suivante (un autre téléphone,
    // au même instant) pourrait lire « dernière ligne » avant que celle-ci y soit, et s'écrire par-dessus.
    SpreadsheetApp.flush();
    // La demande est notée : si le calcul du prochain récapitulatif échoue, elle n'est pas refusée pour autant
    let recap = null;
    try { recap = demProchain_(); } catch (e) { console.error('prochain récapitulatif :', e.message); }
    // v11.13 : « urgent » → le mail part ICI, sous le verrou (le récapitulatif, qui prend le même verrou, ne peut pas la prendre en même temps)
    if (brut.urgent === true) {
      try { recap = demEnvoyerUrgent_(sh, numero, ligne, recap); }
      catch (e) { console.error('demande urgente :', e && e.message ? e.message : e); }
    }
    return { recap: recap };
  } finally { verrou.releaseLock(); }
}

// v11.13 — une demande « urgent » part TOUT DE SUITE au bureau, un mail pour elle seule. À APPELER SOUS LE VERROU de
// traiterDemande. Ordre : le mail, puis le compte du jour, puis la marque « urgent jj/mm/aaaa » dans « Récapitulatif du » (le
// récapitulatif ne la répète pas, sauf « pour mémoire »). Coupé entre le mail et la marque : elle repart à 15 h 45 (un double,
// accepté). Pas de mail (plafond du jour, réserve de quota, panne) : elle attend le récapitulatif, et le téléphone le dit.
// Rend la réponse { aujourdhui, jour, texte } montrée au téléphone. Un renvoi du même téléphone (même n° de fiche) ne passe
// jamais ici : traiterDemande le reconnaît avant.
function demEnvoyerUrgent_(sh, numero, ligne, recap) {
  const props = PropertiesService.getScriptProperties(), t = demHeure_(maintenant_());
  let du = null;
  try { du = JSON.parse(props.getProperty(DEM_PROP_URGENTS) || 'null'); } catch (e) {}
  const deja = du && du.jour === t.jour ? (Number(du.n) || 0) : 0;
  const attendre = pourquoi => {
    let base = recap;
    if (!base) { try { base = demProchain_(); } catch (e) { base = null; } }
    const brut = base ? base.texte.replace(/^✓ /, '') : 'Elle partira dans le prochain récapitulatif.';
    const suite = brut.charAt(0).toLowerCase() + brut.slice(1);
    return { aujourdhui: base ? base.aujourdhui : false, jour: base ? base.jour : '',
      texte: '⚠ Pas envoyée tout de suite (' + pourquoi + ') : ' + suite + ' Si c’est bloquant, appelle le bureau.' };
  };
  if (deja >= DEMANDES_URGENT_MAX_JOUR) return attendre('déjà ' + DEMANDES_URGENT_MAX_JOUR + ' demandes urgentes aujourd’hui');
  let reste = 0;
  try { reste = MailApp.getRemainingDailyQuota(); } catch (e) { reste = 0; }
  if (reste < DEMANDES_URGENT_RESERVE) return attendre('les mails du jour sont presque épuisés');
  const nom = DEM_NOMS[demSorte_(ligne[COL_DEM.type - 1])];
  const poseur = String(ligne[COL_DEM.poseur - 1] || ''), quoi = String(ligne[COL_DEM.quoi - 1] || ''), quantite = String(ligne[COL_DEM.quantite - 1] || '');
  const sujet = 'Urgent — ' + nom + ' : ' + quoi + (quantite ? ' (' + quantite + ')' : '') + ' — ' + poseur;
  const pied = 'Elle est notée dans l’onglet « ' + SHEET_DEMANDES + ' » et ne sera pas répétée dans le récapitulatif de '
    + demHeureTexte_(DEMANDES_HEURE_LIMITE) + ' (sauf « pour mémoire »). Quand c’est commandé : coche la case « Commandé ».';
  const texte = nom.toUpperCase() + ' — URGENT\n  ' + [poseur, quoi, quantite].filter(Boolean).join(' — ') + '\n\n' + pied + '\n\nLoué App';
  const echec = mailBureau_(sujet, texte, '');
  if (echec) {
    journal_({ fiche: 'demande urgente' }, emailAdmin_(), 'reporté', echec + ' : elle partira dans le récapitulatif');
    return attendre('le mail n’a pas pu partir');
  }
  props.setProperty(DEM_PROP_URGENTS, JSON.stringify({ jour: t.jour, n: deja + 1 }));
  try { sh.getRange(numero, COL_DEM.recap).setNumberFormat('@').setValue('urgent ' + demLong_(t.jour)); SpreadsheetApp.flush(); }
  catch (e) { console.error('marque « urgent » :', e && e.message ? e.message : e); }
  journal_({ fiche: 'demande urgente' }, emailAdmin_(), 'envoyé', nom + ' : ' + quoi);
  return { aujourdhui: true, jour: demNomJour_(t.jour), texte: '✓ Partie tout de suite au bureau (urgent).' };
}

// ── « Mes demandes » : celles du compte, 90 jours, les plus récentes d'abord ──
// v11.13 : avecPoseur → le nom du poseur en plus (« Suivi des demandes » des conducteurs)
// v11.13 (essais de Franck du 15/12) : la case « Commandé » cochée ou décochée depuis « Suivi des demandes ».
// Conducteur ou admin seulement. La ligne est retrouvée par son N° de fiche, sous verrou (l'onglet peut avoir été trié).
// C'est la même case que celle de l'onglet « Demandes » : rien d'autre n'est écrit.
function cocherDemande_(compte, corps) {
  const REFUS = { ok: false, code: 'INTERDIT', message: 'Demande introuvable, ou tu ne peux pas la cocher.' };
  if (!compte.conducteur) return avecJeton_(REFUS, compte);
  if (typeof corps.commande !== 'boolean') return avecJeton_({ ok: false, code: 'DONNEES_INVALIDES', message: 'Case « Commandé » illisible' }, compte);
  if (typeof corps.id !== 'string' || !idValide_(corps.id)) return avecJeton_(REFUS, compte);
  let sh;
  try { sh = demFeuilleLue_(); }
  catch (err) { if (err && err.occupe) return avecJeton_({ ok: false, code: 'SERVEUR_OCCUPE', message: err.message }, compte); throw err; }
  if (!sh) return avecJeton_(REFUS, compte);
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(15000)) return avecJeton_({ ok: false, code: 'SERVEUR_OCCUPE', message: 'Serveur occupé : réessaie dans un instant.' }, compte);
  try {
    const ligne = demChercher_(sh, corps.id);
    if (!ligne) return avecJeton_(REFUS, compte);
    const cellule = sh.getRange(ligne, COL_DEM.commande);
    // Une ligne tapée à la main n'a pas toujours sa case : elle est posée d'abord (sinon « FAUX » s'écrirait en texte).
    // Une autre règle posée à la main sur la cellule (liste OUI / NON…) : rien n'est écrit, Franck coche dans le Sheet.
    let regle = null;
    try { regle = cellule.getDataValidation(); } catch (e) { regle = null; }
    if (!regle) { try { cellule.insertCheckboxes(); } catch (e) { console.error('case Commandé :', e.message); } }
    else {
      let caseACocher = true;
      try { caseACocher = regle.getCriteriaType() === SpreadsheetApp.DataValidationCriteria.CHECKBOX; } catch (e) { caseACocher = true; }
      if (!caseACocher) return avecJeton_({ ok: false, code: 'DONNEES_INVALIDES', message: 'La cellule « Commandé » de cette ligne n’est pas une case à cocher : coche-la dans l’onglet « Demandes ».' }, compte);
    }
    cellule.setValue(corps.commande);
    SpreadsheetApp.flush();
    const r = sh.getRange(ligne, 1, 1, DEM_ENTETES.length).getValues()[0];
    // L'onglet trié à la main pendant ces quelques instants : la ligne écrite n'est plus celle de la demande
    if (String(r[COL_DEM.fiche - 1]) !== corps.id) return avecJeton_({ ok: false, code: 'SERVEUR_OCCUPE', message: 'L’onglet « Demandes » a bougé pendant l’écriture : vérifie la case « Commandé » dans le Sheet.' }, compte);
    return avecJeton_({ ok: true, code: 'OK', message: corps.commande ? 'Noté « Commandé »' : 'Remis « à commander »', data: demObjet_(r, true) }, compte);
  } finally { verrou.releaseLock(); }
}
function demObjet_(r, avecPoseur) {
  const recap = demRecapTexte_(r[COL_DEM.recap - 1]), commande = demCommande_(r[COL_DEM.commande - 1]), urgent = demUrgentDu_(recap);
  return { id: String(r[COL_DEM.fiche - 1]), date: demMs_(r[COL_DEM.date - 1]), sorte: demSorte_(r[COL_DEM.type - 1]), type: String(r[COL_DEM.type - 1] || ''),
    quoi: String(r[COL_DEM.quoi - 1] || ''), quantite: String(r[COL_DEM.quantite - 1] || ''),
    etat: commande ? 'commande' : (recap ? 'recap' : 'attente'),
    etatTexte: commande ? '✓ Commandé' : (urgent ? 'partie en urgence le ' + urgent.slice(0, 5) : recap ? 'récapitulatif du ' + recap.slice(0, 5) : 'partira dans le prochain récapitulatif'),
    poseur: avecPoseur ? String(r[COL_DEM.poseur - 1] || '') : undefined };
}
function listerDemandes_(compte, corps) {
  // v11.11 : interrupteur éteint → une liste vide, et « allume: false » (la page le dit)
  if (!demAllume_()) return avecJeton_({ ok: true, code: 'OK', message: DEM_ETEINT, data: { allume: false, demandes: [], plein: false, heure: maintenant_() } }, compte);
  let sh;
  try { sh = demFeuilleLue_(); }
  catch (err) { if (err && err.occupe) return avecJeton_({ ok: false, code: 'SERVEUR_OCCUPE', message: err.message }, compte); throw err; }
  const maintenant = maintenant_(), limite = maintenant - DEMANDES_JOURS_LISTE * 24 * 3600 * 1000;
  // v11.13 : « tous » (page « Suivi des demandes ») : les demandes de TOUS les comptes, pour un conducteur ou un admin seulement
  const tous = !!(corps && corps.tous === true && compte.conducteur);
  const miennes = demLignes_(sh).map(x => x.r)
    .filter(r => (tous || String(r[COL_DEM.compte - 1]) === compte.id) && demMs_(r[COL_DEM.date - 1]) >= limite)
    .map((r, i) => ({ r: r, i: i })).sort((a, b) => (demMs_(b.r[COL_DEM.date - 1]) - demMs_(a.r[COL_DEM.date - 1])) || (b.i - a.i)).map(x => x.r);
  const prochain = demProchain_();
  const data = { allume: true, demandes: miennes.slice(0, DEM_MAX_LISTE).map(r => demObjet_(r, tous)), plein: miennes.length > DEM_MAX_LISTE, tous: tous,
    prochain: { aujourdhui: prochain.aujourdhui, jour: prochain.jour }, heure: maintenant };
  // Lot 10a-2 : la liste « Articles ». Le téléphone dit quelle liste il garde déjà (corps.articles : son empreinte, '' s'il
  // n'en a pas) ; elle n'est renvoyée que si elle a changé. Une page d'avant le lot 10a-2 ne dit rien : rien de plus pour elle.
  if (!tous && corps && typeof corps.articles === 'string') {
    const articles = demArticles_();
    if (articles) {
      data.articlesEmpreinte = articles.empreinte;
      if (articles.empreinte !== corps.articles) data.articles = articles.liste;
    }
  }
  return avecJeton_({ ok: true, code: 'OK', message: miennes.length + ' demande(s)', data: data }, compte);
}

// ── Lot 10a-2 : la liste « Articles » ──
// Deux textes sont « le même article » s'ils ne diffèrent que par les majuscules, les accents, « x » ou « × », les espaces.
// (La même règle que dans le téléphone : commun/commander.js, D.cle.)
function demCleArticle_(t) {
  return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/×/g, 'x').replace(/œ/g, 'oe').replace(/æ/g, 'ae')
    .replace(/(\d)\s*x\s*(?=\d)/g, '$1x').replace(/\s+/g, ' ').trim();
}
// Empreinte courte de la liste : le téléphone ne la retélécharge que si elle a changé
function demEmpreinte_(liste) {
  const t = liste.join('\n');
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return liste.length + '-' + h.toString(36);
}
// { liste: [textes], empreinte, trop: vrai si l'onglet a plus d'articles que ce qui est donné } ; onglet absent ou vide :
// liste vide ; onglet illisible : null (le téléphone garde alors la liste qu'il a déjà).
// Un article par ligne, colonne A, lu tel qu'il est AFFICHÉ dans le Sheet (« 4×40 » reste « 4×40 ») ; une seule ligne de
// texte, DEM_MAX_QUOI caractères au plus (le reste est coupé) ; doublons retirés ; une première ligne « Article » est un titre.
function demArticles_() {
  try {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_ARTICLES);
    const derniere = sh ? sh.getLastRow() : 0, lues = Math.min(derniere, ART_MAX_LIGNES);
    const valeurs = lues > 0 ? sh.getRange(1, 1, lues, 1).getDisplayValues() : [];
    const vus = {}, liste = [];
    let trop = derniere > lues;
    for (let i = 0; i < valeurs.length; i++) {
      const texte = noteLigne_(String(valeurs[i][0] === undefined || valeurs[i][0] === null ? '' : valeurs[i][0]))
        .replace(/[\u0000-\u001f\u007f-\u009f]/g, '').slice(0, DEM_MAX_QUOI).trim();
      const cle = demCleArticle_(texte);
      if (!cle || vus[cle]) continue;
      if (i === 0 && /^articles?$/.test(cle)) continue;                                        // la ligne de titre
      if (/^#(REF!|N\/A|NAME\?|VALUE!|DIV\/0!|ERROR!|NUM!|NULL!)$/.test(texte)) continue;   // une formule en erreur n'est pas un article
      if (liste.length >= ART_MAX) { trop = true; break; }
      vus[cle] = true;
      liste.push(texte);
    }
    return { liste: liste, empreinte: demEmpreinte_(liste), trop: trop };
  } catch (err) {
    console.error('onglet « ' + SHEET_ARTICLES + ' » :', err && err.message ? err.message : err);
    return null;
  }
}

// ── Le récapitulatif ──
// Le mail : { sujet, texte, html }. lignes : [{ r }] au « Récapitulatif du » vide ; report : { jour, ms } ou null.
// v11.13 : urgentes = les demandes déjà parties en urgence ce jour-là, rappelées « pour mémoire » à la fin (non comptées).
function demMail_(lignes, jour, report, urgentes) {
  const anciennes = report ? lignes.filter(x => demMs_(x.r[COL_DEM.date - 1]) <= report.ms) : [];
  const duJour = lignes.filter(x => anciennes.indexOf(x) < 0);
  const parPoseur = l => l.slice().sort((a, b) => String(a.r[COL_DEM.poseur - 1]).localeCompare(String(b.r[COL_DEM.poseur - 1]))
    || (demMs_(a.r[COL_DEM.date - 1]) - demMs_(b.r[COL_DEM.date - 1])) || (a.ligne - b.ligne));
  const champs = x => [String(x.r[COL_DEM.poseur - 1] || ''), String(x.r[COL_DEM.quoi - 1] || ''),
    String(x.r[COL_DEM.quantite - 1] || '') + (demCommande_(x.r[COL_DEM.commande - 1]) ? (x.r[COL_DEM.quantite - 1] ? ' ' : '') + '(déjà commandé)' : '')];
  const texte = [], html = [];
  const cellule = 'style="padding:3px 14px 3px 0;vertical-align:top"';
  const partie = (titre, l, retrait) => {
    if (!l.length) return;
    texte.push(retrait + titre);
    html.push('<tr><td colspan="3" style="padding:10px 0 3px"><b>' + esc_(titre) + '</b></td></tr>');
    parPoseur(l).forEach(x => {
      const c = champs(x);
      texte.push(retrait + '  ' + c.filter(Boolean).join(' — '));
      html.push('<tr><td ' + cellule + '>' + esc_(c[0]) + '</td><td ' + cellule + '>' + esc_(c[1]) + '</td><td ' + cellule + '>' + esc_(c[2]) + '</td></tr>');
    });
  };
  const deuxParties = (l, retrait) => {
    partie('QUINCAILLERIE', l.filter(x => demSorte_(x.r[COL_DEM.type - 1]) === 'commander'), retrait);
    partie('OUTILS', l.filter(x => demSorte_(x.r[COL_DEM.type - 1]) === 'panne'), retrait);
  };
  if (anciennes.length) {
    const titre = 'DEMANDES NON ENVOYÉES ' + (report.jour === demJourPlus_(jour, -1) ? 'HIER' : 'DU ' + demCourt_(report.jour));
    texte.push(titre);
    html.push('<tr><td colspan="3" style="padding:10px 0 0;color:#B32E2E"><b>' + esc_(titre) + '</b></td></tr>');
    deuxParties(anciennes, '  ');
    if (duJour.length) { texte.push(''); texte.push('DEMANDES DU JOUR'); html.push('<tr><td colspan="3" style="padding:14px 0 0;color:#1A2B4A"><b>DEMANDES DU JOUR</b></td></tr>'); }
    deuxParties(duJour, duJour.length ? '  ' : '');
  } else deuxParties(duJour, '');
  if (urgentes && urgentes.length) {
    const titre = 'DÉJÀ ENVOYÉES EN URGENCE AUJOURD’HUI (pour mémoire)';
    texte.push(''); texte.push(titre);
    html.push('<tr><td colspan="3" style="padding:14px 0 0;color:#555"><b>' + esc_(titre) + '</b></td></tr>');
    deuxParties(urgentes, '  ');
  }
  const n = lignes.length;
  const pied = 'Quand c’est commandé : coche la case « Commandé » de l’onglet « ' + SHEET_DEMANDES + ' » du Sheet. Le poseur voit alors « ✓ Commandé » dans son téléphone.';
  return { sujet: 'À commander — ' + demNomJour_(jour) + ' (' + n + (n > 1 ? ' demandes' : ' demande') + ')',
    texte: texte.join('\n') + '\n\n' + pied + '\n\nLoué App',
    html: '<table style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">' + html.join('') + '</table>'
      + '<p style="font-family:Arial,sans-serif;font-size:13px;color:#555">' + esc_(pied) + '<br><br>Loué App</p>' };
}
// Écrit la date du récapitulatif sur les demandes parties. Les lignes sont RETROUVÉES par leur N° de fiche juste avant
// l'écriture (l'onglet a pu être trié pendant l'envoi du mail), et seules les cellules encore vides sont écrites.
function demMarquer_(sh, fiches, date) {
  const voulues = {};
  fiches.forEach(f => { voulues[f] = true; });
  demLignes_(sh).forEach(x => {
    if (!voulues[String(x.r[COL_DEM.fiche - 1])] || demRecapTexte_(x.r[COL_DEM.recap - 1])) return;
    sh.getRange(x.ligne, COL_DEM.recap).setNumberFormat('@').setValue(date);
  });
}
// À APPELER SOUS LE VERROU DU SCRIPT (traiterComptes le tient déjà). Rend un mot qui dit ce qui s'est passé.
function demRecapituler_() {
  const maintenant = maintenant_(), t = demHeure_(maintenant);
  if (t.semaine > 5) return 'week-end';
  if (t.minutes < demMinutes_(DEMANDES_HEURE_LIMITE)) return 'avant l’heure';
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty(DEM_PROP_PASSAGE) === t.jour) return 'déjà fait';
  const tropTard = t.minutes >= demMinutes_(DEMANDES_FIN_ESSAIS);
  let sh = null, lignes = [], urgentes = [], illisible = '';
  try {
    sh = demFeuilleLue_();
    const toutes = demLignes_(sh);
    lignes = toutes.filter(x => !demRecapTexte_(x.r[COL_DEM.recap - 1]));
    urgentes = toutes.filter(x => demUrgentDu_(x.r[COL_DEM.recap - 1]) === demLong_(t.jour) && !demCommande_(x.r[COL_DEM.commande - 1]));
  }
  catch (err) { illisible = String(err && err.message ? err.message : err); }
  // Trop tard pour commander aujourd'hui : on abandonne pour ce jour. Les lignes restent vides : elles partiront en tête
  // du récapitulatif suivant (« Demandes non envoyées hier »).
  const abandonner = pourquoi => {
    props.setProperty(DEM_PROP_REPORT, JSON.stringify({ jour: t.jour, ms: maintenant }));
    props.setProperty(DEM_PROP_PASSAGE, t.jour);
    journal_({ fiche: 'récapitulatif « À commander »' }, emailAdmin_(), 'reporté', 'pas parti avant ' + demHeureTexte_(DEMANDES_FIN_ESSAIS)
      + ' (' + pourquoi + ') : ses demandes seront en tête du récapitulatif suivant');
    return 'abandonné';
  };
  if (illisible) return tropTard ? abandonner('onglet « ' + SHEET_DEMANDES + ' » illisible') : 'onglet illisible';
  // Le mail d'aujourd'hui est DÉJÀ parti, mais la date n'a pas pu être écrite sur ses lignes (panne entre les deux) :
  // on refait seulement l'écriture, sans renvoyer de mail. Seules les demandes arrivées avant l'envoi sont datées ;
  // celles arrivées depuis partiront dans le récapitulatif suivant.
  let envoi = null;
  try { envoi = JSON.parse(props.getProperty(DEM_PROP_ENVOI) || 'null'); } catch (e) {}
  if (envoi && envoi.jour === t.jour && Number(envoi.ms) > 0) {
    const parties = lignes.filter(x => demMs_(x.r[COL_DEM.date - 1]) <= Number(envoi.ms));
    demMarquer_(sh, parties.map(x => String(x.r[COL_DEM.fiche - 1])), demLong_(t.jour));
    SpreadsheetApp.flush();
    props.deleteProperty(DEM_PROP_REPORT);
    props.setProperty(DEM_PROP_PASSAGE, t.jour);
    return 'dates écrites (' + parties.length + '), mail déjà parti';
  }
  if (!lignes.length) {   // aucune demande : aucun mail, mais le passage du jour est fait
    props.deleteProperty(DEM_PROP_REPORT);
    props.setProperty(DEM_PROP_PASSAGE, t.jour);
    return 'rien';
  }
  if (tropTard) return abandonner(lignes.length + ' demande(s) en attente');
  let report = null;
  try { report = JSON.parse(props.getProperty(DEM_PROP_REPORT) || 'null'); } catch (e) {}
  if (!report || typeof report.jour !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(report.jour) || !(Number(report.ms) > 0)) report = null;
  const mail = demMail_(lignes, t.jour, report, urgentes);
  const echec = mailBureau_(mail.sujet, mail.texte, mail.html);
  if (echec) return 'mail non parti (' + echec + ')';   // la marque n'est PAS posée : nouvel essai au passage suivant
  // Le mail est parti. On le note tout de suite (une panne pendant l'écriture des dates ne le fera pas repartir : le passage
  // suivant ne refera que l'écriture), puis la date sur les lignes, POUSSÉE dans le Sheet, et enfin la marque du jour.
  props.setProperty(DEM_PROP_ENVOI, JSON.stringify({ jour: t.jour, ms: maintenant }));
  demMarquer_(sh, lignes.map(x => String(x.r[COL_DEM.fiche - 1])), demLong_(t.jour));
  SpreadsheetApp.flush();
  props.deleteProperty(DEM_PROP_REPORT);
  props.setProperty(DEM_PROP_PASSAGE, t.jour);
  return 'envoyé (' + lignes.length + ')';
}

// ── Contrôles du lot 10, ajoutés à verifierConfig() ──
function verifierDemandes_() {
  const lignes = [];
  const regl = demReglageLignes_();
  lignes.push(regl.length === 1 ? (regl[0].coche ? '✅ « À commander » : ALLUMÉ (Quincaillerie et Outils marchent pour tous les comptes)' : '➖ « À commander » : éteint (case décochée dans l’onglet « ' + SHEET_REGLAGES + ' » : la tuile est cachée aux gars)')
    : (regl.length ? '❌ « À commander » : l’onglet « ' + SHEET_REGLAGES + ' » contient plusieurs lignes « ' + DEM_REGLAGE + ' » : n’en garder qu’une (éteint en attendant)'
      : '➖ « À commander » : éteint (la ligne « ' + DEM_REGLAGE + ' » manque dans l’onglet « ' + SHEET_REGLAGES + ' » : lancer installerLot10Test ou installerLot10Production)'));
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_DEMANDES);
  const bon = !!sh && noteTitresBons_(sh, DEM_ENTETES);
  lignes.push((bon ? '✅ ' : '❌ ') + 'Onglet « ' + SHEET_DEMANDES + ' » (sinon lancer installerLot10Test ou installerLot10Production)');
  let attente = '';
  try { if (bon) attente = ' ; demandes en attente du prochain : ' + demLignes_(sh).filter(x => !demRecapTexte_(x.r[COL_DEM.recap - 1])).length; } catch (e) {}
  const passage = propriete_(DEM_PROP_PASSAGE);
  lignes.push('Récapitulatif « À commander » : du lundi au vendredi, au premier passage du réveil des 10 minutes (traiterComptes) après '
    + demHeureTexte_(DEMANDES_HEURE_LIMITE) + ' ; dernier passage fait : ' + (/^\d{4}-\d{2}-\d{2}$/.test(passage) ? demLong_(passage) : 'jamais') + attente);
  let report = null;
  try { report = JSON.parse(propriete_(DEM_PROP_REPORT) || 'null'); } catch (e) {}
  if (report && /^\d{4}-\d{2}-\d{2}$/.test(String(report.jour))) lignes.push('⚠ Le récapitulatif du ' + demLong_(report.jour) + ' n’a pas pu partir : ses demandes seront en tête du suivant');
  // Lot 10a-2 : la liste « Articles » (facultative : son absence n'est pas une erreur)
  if (!SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_ARTICLES)) {
    lignes.push('➖ Onglet « ' + SHEET_ARTICLES + ' » : absent (facultatif ; installerLot10Test ou installerLot10Production le crée, vide)');
  } else {
    const articles = demArticles_();
    lignes.push(!articles ? '❌ Onglet « ' + SHEET_ARTICLES + ' » : illisible (les téléphones gardent la liste qu’ils ont déjà)'
      : '✅ Onglet « ' + SHEET_ARTICLES + ' » : ' + articles.liste.length + ' article(s) proposé(s) aux poseurs pendant la frappe'
        + (articles.trop ? ' — ⚠ liste trop longue : seuls les ' + ART_MAX + ' premiers articles (lus dans les ' + ART_MAX_LIGNES + ' premières lignes) sont proposés' : ''));
  }
  return lignes.join('\n');
}

// ── Installation du lot 10 (une fonction par environnement ; relançable sans danger) ──
function etapesLot10_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return [{
    nom: 'Onglet « ' + SHEET_DEMANDES + ' »',
    fait: () => { const sh = ss.getSheetByName(SHEET_DEMANDES); return !!sh && noteTitresBons_(sh, DEM_ENTETES); },
    action: () => {
      const sh = ss.getSheetByName(SHEET_DEMANDES);
      if (!sh) { demFormats_(feuille_(SHEET_DEMANDES, DEM_ENTETES)); return 'onglet créé'; }
      // Onglet déjà là : jamais rien réécrire par-dessus des données
      const titres = sh.getRange(1, 1, 1, Math.max(DEM_ENTETES.length, sh.getLastColumn())).getValues()[0];
      if (sh.getLastRow() > 1 || titres.some(t => String(t === undefined || t === null ? '' : t).trim() !== '')) throw new Error('un onglet « ' + SHEET_DEMANDES + ' » existe déjà avec d’autres titres : le renommer, puis relancer');
      sh.getRange(1, 1, 1, DEM_ENTETES.length).setValues([DEM_ENTETES]);
      demFormats_(sh);
      return 'onglet prêt';
    } },
  // Lot 10a-2 : la liste d'articles proposés à tous. Créé VIDE (un titre, rien d'autre) ; s'il existe déjà, il n'est jamais touché.
  { nom: 'Onglet « ' + SHEET_ARTICLES + ' » (facultatif : ta liste d’articles proposés pendant la frappe)',
    fait: () => !!ss.getSheetByName(SHEET_ARTICLES),
    action: () => {
      const sh = feuille_(SHEET_ARTICLES, [ART_TITRE]);
      // colonne au format texte (« 12/11 » ne devient pas une date), assez large pour lire un article
      try { sh.getRange(2, 1, Math.max(1, sh.getMaxRows() - 1), 1).setNumberFormat('@'); sh.setColumnWidth(1, 360); } catch (e) {}
      return 'onglet créé, vide : un article par ligne, dans la colonne A';
    } },
  // v11.11 : l'interrupteur, case DÉCOCHÉE (jamais touchée ensuite)
  { nom: 'Onglet « ' + SHEET_REGLAGES + ' » : ligne « ' + DEM_REGLAGE + ' » (case décochée)',
    fait: () => demReglageLignes_().length === 1,
    action: () => {
      if (demReglageLignes_().length) throw new Error('l’onglet « ' + SHEET_REGLAGES + ' » contient plusieurs lignes « ' + DEM_REGLAGE + ' » : n’en garder qu’une');
      const sh = feuille_(SHEET_REGLAGES, REGLAGES_ENTETES), ligne = sh.getLastRow() + 1;
      sh.getRange(ligne, 1).setValue(DEM_REGLAGE);
      sh.getRange(ligne, 2).insertCheckboxes();
      sh.getRange(ligne, 3).setValue('Décochée : Quincaillerie et Outils sont « pas encore en service » (Matériaux du chantier marche toujours). Cochée : ils marchent pour tous les comptes');
      DEM_ALLUME_LU_ = null;
      return 'ligne ajoutée (case décochée)';
    } },
  // Le récapitulatif est lancé par le réveil des 10 minutes. Sur TEST, les réveils ne sont posés que pendant les essais
  // (les 90 minutes par jour sont partagées avec la production).
  { nom: 'Réveil des 10 minutes (traiterComptes), qui lance le récapitulatif', seulement: 'PRODUCTION',
    fait: () => ScriptApp.getProjectTriggers().some(d => d.getHandlerFunction() === 'traiterComptes'),
    action: () => installerDeclencheurs() }];
}
function installerLot10_(attendu) {
  const r = installer_('Lot 10', attendu, etapesLot10_());
  let infos = '';
  if (r.ok) {
    infos = '\n« À commander » arrive ÉTEINT : pour le montrer aux gars, coche la case de la ligne « ' + DEM_REGLAGE + ' » dans l’onglet « ' + SHEET_REGLAGES + ' ».'
      + '\nRécapitulatif « À commander » : du lundi au vendredi, au premier passage après ' + demHeureTexte_(DEMANDES_HEURE_LIMITE)
      + ' (heure de Paris), un mail à l’adresse du bureau. Aucun mail s’il n’y a aucune demande.'
      + '\nOnglet « ' + SHEET_ARTICLES + ' » : facultatif. Un article par ligne dans la colonne A (' + ART_MAX + ' au plus, ' + DEM_MAX_QUOI
      + ' caractères au plus) : ils sont proposés aux poseurs pendant la frappe. Vide, tout marche quand même.'
      + (attendu === 'TEST' ? '\nCopie TEST : pour recevoir ce mail, pose les réveils le temps de l’essai (installerDeclencheurs), puis retire-les (retirerDeclencheurs).' : '');
    Logger.log(infos);
  }
  return r.texte + infos;
}
function installerLot10Test() { return installerLot10_('TEST'); }
function installerLot10Production() { return installerLot10_('PRODUCTION'); }

// ████ PointVendredi.gs ████
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
// LOT 10b — LE POINT DU VENDREDI : un mail par semaine à Franck (et à lui seul), sans pièce jointe
//
//   1. les signalements de la semaine (créés depuis le mail précédent ; depuis 7 jours la première fois) et leur état ;
//   2. le rappel des signalements « Bloquant » restés « À traiter » depuis VENDREDI_RAPPEL_JOURS jours ou plus ;
//   3. le point de santé, avec ce que le serveur sait déjà : mails reportés encore en attente (onglet « Mails en attente »),
//      place du compte (dernier chiffre de l'onglet « Stockage »), fiches arrivées au bureau mais en erreur ou en attente
//      de leurs photos (onglet « Envois »).
// Le mail part TOUJOURS, même s'il n'y a rien à signaler : s'il n'arrive pas un vendredi, quelque chose ne tourne plus.
// Ce fichier ne fait que LIRE les onglets : il n'écrit dans aucun (sauf une ligne au Journal en cas d'abandon).
//
// MÊME MÉCANIQUE QUE LE RÉCAPITULATIF « À COMMANDER » (Demandes.gs) : venPasser_ est lancée par le réveil des 10 minutes,
// à la fin de traiterComptes (Comptes.gs), sous le verrou que traiterComptes tient déjà (ni repris ni rendu ici), dans son
// propre try/catch : les comptes, le récapitulatif des demandes et ce mail ne se gênent pas.
//   - le vendredi (jour et heure de Paris, calculés par demHeure_, jamais avec le fuseau du projet), au premier passage
//     après VENDREDI_HEURE ;
//   - mail en échec (quota épuisé, panne) : nouvel essai à chaque passage jusqu'à VENDREDI_FIN_ESSAIS, puis abandon pour
//     cette semaine, avec une ligne au Journal (pas de mail le samedi) ;
//   - une seule propriété du script, VENDREDI_POINT : { actif, fait: « aaaa-mm-jj » du vendredi réglé (mail parti ou
//     abandonné), envoi: instant du dernier mail PARTI, echec: raison du dernier essai raté }.
// Coût quand il n'y a rien à faire : du samedi au jeudi et le vendredi avant l'heure, RIEN (pas même une lecture de
// mémoire) ; le vendredi après l'heure, une lecture de mémoire par passage ; le Sheet n'est lu que pour fabriquer le mail.
//
// MISE EN SERVICE : le mail ne part pas tant que demarrerPointDuVendredi() n'a pas été lancée (arreterPointDuVendredi()
// l'arrête). essaiPointDuVendredi() fabrique le mail à la demande, sans toucher à la marque de la semaine.
//
// Plan : docs/lot10-plan.md, chapitre 6. Décisions : D10-43 et suivantes (DECISIONS.md).
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
const VEN_PROP = 'VENDREDI_POINT';
const VEN_MAX_LIGNES = 60;          // lignes de signalements écrites dans le mail, au plus (le reste est compté)
const VEN_MAX_ENVOIS = 3000;        // dernières lignes de l'onglet « Envois » lues, au plus
const VEN_JOURS_ENVOIS = 30;        // une fiche « en erreur » ou « en attente de photos » est citée pendant 30 jours
const VEN_MAX_FICHES = 8;           // fiches citées une par une dans le point de santé, au plus
const VEN_JOUR_MS = 24 * 3600 * 1000;

// ── La marque de la semaine (une seule propriété) ──
function venEtat_() {
  let e = null;
  try { e = JSON.parse(PropertiesService.getScriptProperties().getProperty(VEN_PROP) || 'null'); } catch (err) {}
  return e && typeof e === 'object' && !Array.isArray(e) ? e : {};
}
function venEcrire_(e) { PropertiesService.getScriptProperties().setProperty(VEN_PROP, JSON.stringify(e)); }

// ── Petits outils d'écriture ──
function venEstDate_(v) { return Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime()); }
function venMs_(v) { return venEstDate_(v) ? v.getTime() : 0; }
// « 18/11 à 9 h 12 » (heure de Paris)
function venQuand_(ms) {
  const m = Utilities.formatDate(new Date(ms), 'Europe/Paris', 'dd/MM HH:mm').match(/^(\d{2}\/\d{2}) (\d{2}):(\d{2})$/);
  return m ? m[1] + ' à ' + Number(m[2]) + ' h ' + m[3] : '';
}
function venJourCourt_(ms) { return Utilities.formatDate(new Date(ms), 'Europe/Paris', 'dd/MM'); }
function venPluriel_(n, un, plusieurs) { return n + ' ' + (n > 1 ? plusieurs : un); }
function venTexte_(v) { return String(v === undefined || v === null ? '' : v).replace(/\s+/g, ' ').trim(); }

// ── 1 et 2. Les signalements (lecture seule de l'onglet « Signalements ») ──
// → { semaine: [{ chantier, type, urgence, auteur, statut, recu }], rappels: [{ …, jours }] }
// Lève une erreur (texte court) si l'onglet est absent, si ses titres ont changé, ou s'il est illisible.
function venSignalements_(depuis, maintenant) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SIGNALEMENTS);
  if (!sh) throw new Error('onglet « ' + SHEET_SIGNALEMENTS + ' » absent');
  // Titres changés ou colonnes déplacées : on ne devine rien (un état lu dans la mauvaise colonne serait un mail faux)
  if (!noteTitresBons_(sh, SIG_ENTETES)) throw new Error('les titres de l’onglet « ' + SHEET_SIGNALEMENTS + ' » ont changé');
  const derniere = sh.getLastRow();
  const lignes = derniere > 1 ? sh.getRange(2, 1, derniere - 1, SIG_ENTETES.length).getValues() : [];
  const limiteRappel = maintenant - VENDREDI_RAPPEL_JOURS * VEN_JOUR_MS;
  const semaine = [], rappels = [];
  lignes.forEach(r => {
    if (String(r[COL_S.id - 1] || '') === '') return;
    const recu = venMs_(r[COL_S.recu - 1]);
    if (!recu) return;   // sans date de réception lisible, impossible de dire de quelle semaine il est
    const s = { chantier: venTexte_(r[COL_S.chantier - 1]), type: venTexte_(r[COL_S.type - 1]), urgence: venTexte_(r[COL_S.urgence - 1]),
      auteur: venTexte_(r[COL_S.auteur - 1]), statut: statutLu_(r[COL_S.statut - 1]), recu: recu };
    if (recu > depuis && recu <= maintenant) semaine.push(s);
    if (s.urgence === SIG_URGENCES[0] && s.statut === SIG_STATUTS[0] && recu <= limiteRappel) {
      rappels.push(Object.assign({ jours: Math.floor((maintenant - recu) / VEN_JOUR_MS) }, s));
    }
  });
  semaine.sort((a, b) => a.chantier.localeCompare(b.chantier) || (a.recu - b.recu));
  rappels.sort((a, b) => a.recu - b.recu);   // le plus ancien d'abord
  return { semaine: semaine, rappels: rappels };
}

// ── 3. Le point de santé : trois lectures indépendantes. Chacune rend { texte, alerte: vrai s'il y a quelque chose à regarder } ──
// Mails reportés encore en attente. Onglet absent : aucun mail n'a jamais été reporté.
function venMailsEnAttente_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_ATTENTE);
  const derniere = sh ? sh.getLastRow() : 0;
  if (derniere < 2) return { texte: 'rien à signaler', alerte: false };
  const lignes = sh.getRange(2, 1, derniere - 1, 11).getValues().filter(r => String(r[10]) === 'en attente');
  if (!lignes.length) return { texte: 'rien à signaler', alerte: false };
  const dates = lignes.map(r => venMs_(r[0])).filter(Boolean);
  return { texte: venPluriel_(lignes.length, 'mail', 'mails') + (dates.length ? ' (le plus ancien : ' + venQuand_(Math.min.apply(null, dates)) + ')' : '')
    + ' — voir l’onglet « ' + SHEET_ATTENTE + ' »', alerte: true };
}
// Place du compte : le dernier chiffre écrit par la mesure de la nuit dans l'onglet « Stockage » (rien n'est remesuré ici)
function venPlace_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_STOCKAGE);
  if (!sh) return { texte: 'pas encore mesurée (onglet « ' + SHEET_STOCKAGE + ' » absent)', alerte: false };
  const v = sh.getRange(STK_R.place, 1, 2, 2).getValues();   // lignes « Place utilisée » et « Mesurée le », colonnes A et B
  if (String(v[0][0]) !== STK_RESUME[STK_R.place - 1] || String(v[1][0]) !== STK_RESUME[STK_R.date - 1]) throw new Error('les titres de l’onglet « ' + SHEET_STOCKAGE + ' » ont changé');
  const place = venTexte_(v[0][1]);
  if (!place) return { texte: 'pas encore mesurée', alerte: false };
  const date = venEstDate_(v[1][1]) ? Utilities.formatDate(v[1][1], 'Europe/Paris', 'dd/MM/yyyy') : venTexte_(v[1][1]);
  const pourcent = place.match(/\((\d+)\s*%\)/);
  return { texte: place + (date ? ', mesurée le ' + date : ''), alerte: !!pourcent && Number(pourcent[1]) >= STK_SEUIL_ALERTE };
}
// Fiches arrivées au bureau mais pas traitées : statut « erreur » ou « en attente de photos » dans l'onglet « Envois »
// (les deux statuts écrits par recevoirFiche_, Api.gs), reçues depuis VEN_JOURS_ENVOIS jours au plus.
function venFiches_(maintenant) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_ENVOIS);
  const derniere = sh ? sh.getLastRow() : 0;
  if (derniere < 2) return { texte: 'rien à signaler', alerte: false, lignes: [] };
  const n = Math.min(derniere - 1, VEN_MAX_ENVOIS);
  const limite = maintenant - VEN_JOURS_ENVOIS * VEN_JOUR_MS;
  const fiches = sh.getRange(derniere - n + 1, 1, n, 5).getValues()
    .map(r => ({ recu: venMs_(r[1]), type: venTexte_(r[2]), chantier: venTexte_(r[3]), statut: String(r[4]) }))
    .filter(f => (f.statut === 'erreur' || f.statut === 'en attente de photos') && f.recu >= limite)
    .sort((a, b) => a.recu - b.recu);
  if (!fiches.length) return { texte: 'rien à signaler', alerte: false, lignes: [] };
  const erreurs = fiches.filter(f => f.statut === 'erreur').length, photos = fiches.length - erreurs;
  const morceaux = [];
  if (erreurs) morceaux.push(erreurs + ' en erreur');
  if (photos) morceaux.push(photos + ' en attente de ' + (photos > 1 ? 'leurs' : 'ses') + ' photos');
  return { texte: morceaux.join(', ') + ' (la plus ancienne : ' + venQuand_(fiches[0].recu) + ') — voir l’onglet « ' + SHEET_ENVOIS + ' »', alerte: true,
    lignes: fiches.slice(0, VEN_MAX_FICHES).map(f => [LIBELLES_FICHES[f.type] || f.type || 'fiche', f.chantier, f.statut === 'erreur' ? 'en erreur' : 'en attente de ses photos', 'reçue le ' + venQuand_(f.recu)]),
    autres: Math.max(0, fiches.length - VEN_MAX_FICHES) };
}

// ── Le mail : { sujet, texte, html } ──
// Chaque partie est lue à part : un onglet illisible ou absent ne fait jamais échouer le mail, sa partie dit
// « indisponible » et les autres sont remplies. Tous les textes venus du Sheet sont échappés dans le HTML (esc_).
function venMail_(maintenant, depuis, essai) {
  const jour = demHeure_(maintenant).jour;
  const partie = lecture => { try { return lecture(); } catch (err) { return { indisponible: String(err && err.message ? err.message : err).slice(0, 150) }; } };
  const sig = partie(() => venSignalements_(depuis, maintenant));
  const mails = partie(venMailsEnAttente_), place = partie(venPlace_), fiches = partie(() => venFiches_(maintenant));
  const indispo = p => 'indisponible (' + p.indisponible + ')';

  const texte = [], html = [];
  const cel = 'style="padding:3px 14px 3px 0;vertical-align:top"';
  const titre = t => { texte.push(''); texte.push(t); html.push('<h3 style="font-family:Arial,sans-serif;font-size:15px;color:#1A2B4A;margin:18px 0 6px">' + esc_(t) + '</h3>'); };
  const phrase = t => { texte.push('  ' + t); html.push('<p style="font-family:Arial,sans-serif;font-size:14px;margin:0 0 4px">' + esc_(t) + '</p>'); };
  const tableau = (entetes, lignes) => {
    lignes.forEach(l => texte.push('  ' + l.filter(Boolean).join(' — ')));
    html.push('<table style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px"><tr>'
      + entetes.map(e => '<th ' + cel + ' align="left">' + esc_(e) + '</th>').join('') + '</tr>'
      + lignes.map(l => '<tr>' + l.map(c => '<td ' + cel + '>' + esc_(c) + '</td>').join('') + '</tr>').join('') + '</table>');
  };

  // 1. Signalements de la semaine
  const nSemaine = sig.indisponible ? 0 : sig.semaine.length;
  titre('SIGNALEMENTS DE LA SEMAINE (depuis le ' + venQuand_(depuis) + ')' + (sig.indisponible ? '' : ' : ' + nSemaine));
  if (sig.indisponible) phrase(indispo(sig));
  else if (!nSemaine) phrase('rien à signaler');
  else {
    tableau(['Chantier', 'Type', 'Urgence', 'Signalé par', 'État'], sig.semaine.slice(0, VEN_MAX_LIGNES).map(s => [s.chantier, s.type, s.urgence, s.auteur, s.statut]));
    if (nSemaine > VEN_MAX_LIGNES) phrase('… et ' + (nSemaine - VEN_MAX_LIGNES) + ' autre(s) : voir l’onglet « ' + SHEET_SIGNALEMENTS + ' »');
  }
  // 2. Rappel : « Bloquant » restés « À traiter »
  const nRappels = sig.indisponible ? 0 : sig.rappels.length;
  titre('RAPPEL — « ' + SIG_URGENCES[0].toUpperCase() + ' » RESTÉS « ' + SIG_STATUTS[0].toUpperCase() + ' » DEPUIS ' + VENDREDI_RAPPEL_JOURS + ' JOURS OU PLUS' + (sig.indisponible ? '' : ' : ' + nRappels));
  if (sig.indisponible) phrase(indispo(sig));
  else if (!nRappels) phrase('rien à signaler');
  else {
    tableau(['Chantier', 'Type', 'Signalé par', 'Signalé le', 'Depuis'], sig.rappels.slice(0, VEN_MAX_LIGNES).map(s => [s.chantier, s.type, s.auteur, 'le ' + venJourCourt_(s.recu), s.jours + ' jours']));
    if (nRappels > VEN_MAX_LIGNES) phrase('… et ' + (nRappels - VEN_MAX_LIGNES) + ' autre(s) : voir l’onglet « ' + SHEET_SIGNALEMENTS + ' »');
  }
  // 3. Point de santé
  titre('POINT DE SANTÉ');
  const sante = [['Mails reportés encore en attente', mails], ['Place du compte Google', place], ['Fiches arrivées au bureau mais pas traitées', fiches]];
  texte.push.apply(texte, sante.map(l => '  ' + l[0] + ' : ' + (l[1].indisponible ? indispo(l[1]) : l[1].texte)));
  html.push('<table style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">'
    + sante.map(l => '<tr><td ' + cel + '>' + esc_(l[0]) + '</td><td ' + cel + '>' + (l[1].alerte || l[1].indisponible ? '<b>' : '')
      + esc_(l[1].indisponible ? indispo(l[1]) : l[1].texte) + (l[1].alerte || l[1].indisponible ? '</b>' : '') + '</td></tr>').join('') + '</table>');
  if (!fiches.indisponible && fiches.lignes && fiches.lignes.length) {
    tableau(['Fiche', 'Chantier', 'État', 'Reçue'], fiches.lignes);
    if (fiches.autres) phrase('… et ' + fiches.autres + ' autre(s)');
  }

  // L'objet dit l'essentiel : « Point du vendredi 20/11 — 4 signalements, rien d'autre à signaler »
  const aRegarder = sante.some(l => l[1].alerte || l[1].indisponible) || !!sig.indisponible;
  const morceaux = [];
  if (nSemaine) morceaux.push(venPluriel_(nSemaine, 'signalement', 'signalements'));
  if (nRappels) morceaux.push(venPluriel_(nRappels, 'bloquant', 'bloquants') + ' en retard');
  if (aRegarder) morceaux.push('santé à regarder');
  else morceaux.push(morceaux.length ? 'rien d’autre à signaler' : 'rien à signaler');
  const entete = 'Point du vendredi ' + demLong_(jour);
  const pied = 'Ce mail part tous les vendredis vers ' + demHeureTexte_(VENDREDI_HEURE) + ', même quand il n’y a rien à signaler : s’il n’arrive pas, quelque chose ne tourne plus.';
  return { sujet: (essai ? '[ESSAI] ' : '') + 'Point du vendredi ' + demCourt_(jour) + ' — ' + morceaux.join(', '),
    texte: entete + '\n' + texte.join('\n') + '\n\n' + pied + '\n\nLoué App',
    html: '<p style="font-family:Arial,sans-serif;font-size:16px;margin:0"><b>' + esc_(entete) + '</b></p>' + html.join('')
      + '<p style="font-family:Arial,sans-serif;font-size:13px;color:#555;margin-top:18px">' + esc_(pied) + '<br><br>Loué App</p>' };
}

// ── Le passage du réveil des 10 minutes. À APPELER SOUS LE VERROU DU SCRIPT (traiterComptes le tient déjà). ──
// Rend un mot qui dit ce qui s'est passé.
function venPasser_() {
  const maintenant = maintenant_(), t = demHeure_(maintenant);
  if (t.semaine !== 5) return 'pas vendredi';
  if (t.minutes < demMinutes_(VENDREDI_HEURE)) return 'avant l’heure';
  const e = venEtat_();   // la seule lecture de mémoire ; le Sheet n'est pas encore lu
  if (!e.actif) return 'pas en service';
  if (e.fait === t.jour) return 'déjà fait';
  // Trop tard (mail en échec tout l'après-midi, ou réveil en panne) : abandon pour cette semaine, pas de mail le samedi
  if (t.minutes >= demMinutes_(VENDREDI_FIN_ESSAIS)) {
    const raison = e.echec ? ' (' + e.echec + ')' : '';
    e.fait = t.jour; delete e.echec;
    venEcrire_(e);
    journal_({ fiche: 'point du vendredi' }, emailAdmin_(), 'abandonné', 'pas parti avant ' + demHeureTexte_(VENDREDI_FIN_ESSAIS) + raison + ' : pas de point cette semaine');
    return 'abandonné';
  }
  // Signalements « de la semaine » : depuis le dernier mail PARTI (une semaine abandonnée n'en fait perdre aucun) ;
  // la première fois, ou si cette date est illisible ou dans le futur : depuis 7 jours
  const depuis = Number(e.envoi) > 0 && Number(e.envoi) < maintenant ? Number(e.envoi) : maintenant - 7 * VEN_JOUR_MS;
  const mail = venMail_(maintenant, depuis, false);
  const echec = mailBureau_(mail.sujet, mail.texte, mail.html);
  if (echec) {   // la marque n'est PAS posée : nouvel essai au passage suivant
    if (e.echec !== echec) { e.echec = echec; venEcrire_(e); }
    return 'mail non parti (' + echec + ')';
  }
  e.fait = t.jour; e.envoi = maintenant; delete e.echec;
  venEcrire_(e);
  return 'envoyé';
}

// ── Mise en service et arrêt (à lancer dans l'éditeur : choisir la fonction, puis ▶ Exécuter) ──
function demarrerPointDuVendredi() {
  const e = venEtat_();
  const deja = !!e.actif;
  e.actif = true;
  venEcrire_(e);
  const reveil = ScriptApp.getProjectTriggers().some(d => d.getHandlerFunction() === 'traiterComptes');
  const m = (deja ? 'Le point du vendredi était déjà en service' : '✅ Point du vendredi mis en service') + ' : un mail à ' + emailAdmin_() + ', le vendredi, au premier passage du réveil des 10 minutes après '
    + demHeureTexte_(VENDREDI_HEURE) + ' (heure de Paris), même s’il n’y a rien à signaler. Pour l’arrêter : arreterPointDuVendredi.'
    + (reveil ? '' : '\n⚠ Le réveil des 10 minutes (traiterComptes) n’est pas posé ici : sans lui, le mail ne partira pas (installerDeclencheurs ; sur la copie TEST, seulement le temps d’un essai).');
  Logger.log(m); return m;
}
function arreterPointDuVendredi() {
  const e = venEtat_();
  e.actif = false;
  venEcrire_(e);
  const m = '✅ Point du vendredi arrêté : plus aucun mail le vendredi. Pour le remettre : demarrerPointDuVendredi.';
  Logger.log(m); return m;
}

// ── Essai à la demande (éditeur : choisir essaiPointDuVendredi, puis ▶) ──
// Fabrique le mail tel qu'il partirait MAINTENANT et l'envoie à Franck seul (l'adresse du bureau), avec « [ESSAI] » dans
// l'objet. Ne touche pas à la marque de la semaine : le vrai mail du vendredi part quand même, avec les mêmes signalements.
// Marche sur la copie TEST comme en production (aucune donnée n'est modifiée) ; refusé si l'environnement est incohérent.
function essaiPointDuVendredi() {
  const ou = environnementReel_();
  if (ou.env === 'INCOHERENT') {
    const refus = '❌ Refusé : la propriété ENVIRONNEMENT et le nom du Sheet « ' + ou.sheet + ' » ne disent pas la même chose. Rien n’a été envoyé.';
    Logger.log(refus); return refus;
  }
  const maintenant = maintenant_(), e = venEtat_();
  const depuis = Number(e.envoi) > 0 && Number(e.envoi) < maintenant ? Number(e.envoi) : maintenant - 7 * VEN_JOUR_MS;
  const mail = venMail_(maintenant, depuis, true);
  const echec = mailBureau_(mail.sujet, mail.texte, mail.html);
  const m = (echec ? '❌ Essai du point du vendredi : le mail n’est pas parti (' + echec + ').'
    : '✅ Essai du point du vendredi (' + ou.env + ') : mail envoyé à ' + emailAdmin_() + ' seulement, objet « ' + mail.sujet + ' ». Le vrai mail du vendredi n’est pas touché.')
    + '\n\n' + mail.texte;
  Logger.log(m);
  journal_({ fiche: 'point du vendredi' }, emailAdmin_(), echec ? 'essai raté' : 'essai', echec || 'mail d’essai envoyé à la demande (essaiPointDuVendredi)');
  return m;
}

// ── Contrôles du lot 10b, ajoutés à verifierConfig() ──
function verifierVendredi_() {
  const e = venEtat_(), lignes = [];
  lignes.push((e.actif ? '✅ ' : '⚠ ') + 'Point du vendredi : ' + (e.actif ? 'en service' : 'PAS en service (lancer demarrerPointDuVendredi)') + ' — le vendredi, au premier passage du réveil des 10 minutes (traiterComptes) après '
    + demHeureTexte_(VENDREDI_HEURE) + ' ; dernier mail parti : ' + (Number(e.envoi) > 0 ? venQuand_(Number(e.envoi)) : 'jamais'));
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(e.fait || '')) && !(Number(e.envoi) > 0 && demHeure_(Number(e.envoi)).jour === e.fait)) {
    lignes.push('⚠ Le point du vendredi ' + demLong_(e.fait) + ' n’a pas pu partir (abandonné à ' + demHeureTexte_(VENDREDI_FIN_ESSAIS) + ' : voir l’onglet Journal)');
  }
  if (e.echec) lignes.push('⚠ Dernier essai raté du point du vendredi : ' + e.echec);
  return lignes.join('\n');
}

// ████ ComptesRendus.gs ████
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
// LOT 8 — COMPTES RENDUS : l'onglet « Comptes rendus », une ligne par note de réunion reçue
//
// Un compte rendu se désigne par sa DATE DE RÉUNION (« compte rendu du 06/11/2026 ») : il n'a pas de numéro
// (décision de Franck du 16/11/2026).
//   - la ligne est écrite EN UNE FOIS, à la réception de la note, sous verrou ;
//   - une note renvoyée par le téléphone (réponse perdue, PDF raté au premier essai) n'est jamais notée deux fois :
//     la ligne est cherchée par le numéro de fiche créé par le téléphone ;
//   - l'ordre des comptes rendus d'un chantier est l'ordre d'ARRIVÉE au serveur (colonne « Reçu le ») ;
//   - rattachement au chantier : par son N° (onglet Chantiers, colonne E) quand il est rempli, sinon par son nom
//     (minuscules, espaces retirés). Un chantier renommé garde donc sa suite s'il a un N° ;
//   - onglet aux titres changés ou illisible : rien n'y est lu ni écrit, la note part quand même (PDF et mails normaux),
//     Franck est prévenu une fois par jour. Un onglet de suivi ne bloque jamais l'envoi d'une note.
// Plan : docs/lot8-plan.md. Décisions : D8-… (DECISIONS.md).
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
const SHEET_CR = 'Comptes rendus';
const CR_ENTETES = ['Numéro de fiche', 'Chantier', 'N° du chantier', 'Date de la réunion', 'Objet',
  'Rédigé par', 'Compte qui a envoyé', 'Nom du PDF', 'Reçu le', 'Remarque de l’appli'];
const COL_CR = { fiche: 1, chantier: 2, numChantier: 3, date: 4, objet: 5, auteur: 6, compte: 7, pdf: 8, recu: 9, remarque: 10 };
// Tout ce qui est du texte saisi reste du texte (une date « 12/11 » ou un numéro « 0403 » ne sont pas transformés)
const CR_COLONNES_TEXTE = [COL_CR.fiche, COL_CR.chantier, COL_CR.numChantier, COL_CR.date, COL_CR.objet, COL_CR.auteur, COL_CR.compte, COL_CR.pdf, COL_CR.remarque];

// ── Petits outils ──
function crOccupe_(message) { return Object.assign(new Error(message || 'Serveur occupé, nouvel essai automatique'), { occupe: true }); }
// Texte d'une ligne : ni retour à la ligne, ni caractère invisible
function crLigne_(v, max) {
  return typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, max) : '';
}
// Clé d'un nom de chantier : minuscules, espaces retirés
function crCleNom_(nom) { return String(nom || '').toLowerCase().replace(/\s+/g, ''); }
function crCleNumero_(n) { return String(n === undefined || n === null ? '' : n).trim().toLowerCase().replace(/\s+/g, ''); }
// Date « jj/mm/aaaa » → nombre comparable (aaaammjj), 0 si illisible
function crJour_(texte) {
  const m = String(texte || '').match(/^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/);
  return m ? Number(m[3]) * 10000 + Number(m[2]) * 100 + Number(m[1]) : 0;
}

// Heure (millisecondes) d’une cellule de date, 0 si ce n’en est pas une
function crMs_(v) { return Object.prototype.toString.call(v) === "[object Date]" && !isNaN(v.getTime()) ? v.getTime() : 0; }

// ── Onglet : créé s'il n'existe pas, VÉRIFIÉ avant toute lecture et toute écriture ──
function crTitresBons_(sh) {
  if (sh.getLastColumn() < CR_ENTETES.length) return false;
  const titres = sh.getRange(1, 1, 1, CR_ENTETES.length).getValues()[0];
  return CR_ENTETES.every((t, i) => String(titres[i]) === t);
}
function crFormats_(sh) {
  const lignes = Math.max(1, sh.getMaxRows() - 1);
  CR_COLONNES_TEXTE.forEach(c => sh.getRange(2, c, lignes, 1).setNumberFormat('@'));
}
// Titres changés à la main : rien n'est lu ni écrit, et la fonction rend null (la note partira sans être notée).
// Franck reçoit un mail, une fois par jour, qui nomme la fonction d'installation de CET environnement.
function crFeuille_() {
  const existait = !!SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_CR);
  const sh = feuille_(SHEET_CR, CR_ENTETES);
  if (!existait) crFormats_(sh);
  if (crTitresBons_(sh)) return sh;
  let fonction = 'installerLot8Production';
  try { if (environnementReel_().env === 'TEST') fonction = 'installerLot8Test'; } catch (e) {}
  alerte_('Les notes de réunion ne sont plus notées dans l’onglet « ' + SHEET_CR + ' » : sa ligne de titres n’est plus celle attendue ('
    + CR_ENTETES.join(' | ') + '). Remettez ces titres, ou renommez l’onglet puis lancez ' + fonction + '. '
    + 'Les notes sont envoyées normalement (PDF et mails) ; seule la ligne de l’onglet manque.', 'comptesrendus');
  return null;
}
// Ligne d'une note d'après son numéro de fiche (colonne A), ou 0. Jamais par position : Franck peut trier l'onglet.
function crChercher_(sh, idFiche) {
  const derniere = sh.getLastRow();
  if (derniere < 2) return 0;
  const ids = sh.getRange(2, COL_CR.fiche, derniere - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(idFiche)) return i + 2;
  return 0;
}
// Le chantier d'une note, tel que le bureau le connaît : { nom ('' : hors liste), numero (N° du chantier, colonne E) }
function crChantier_(nom) {
  const l = ligneChantier_(nom);
  return { nom: l ? String(l[0]).trim() : '',
    numero: l && l.length > 4 ? String(l[4] === undefined || l[4] === null ? '' : l[4]).trim() : '' };
}
// La dernière ligne ARRIVÉE pour ce chantier (la plus récente en « Reçu le » ; à égalité, la plus basse de l'onglet), ou null.
// lignes : les valeurs de l'onglet sans la ligne de titres ; sauf : numéro de fiche à ne pas compter (la note elle-même).
function crDerniereLigne_(lignes, chantier, sauf) {
  const cleNum = crCleNumero_(chantier.numero), cleNom = crCleNom_(chantier.nom);
  let meilleure = null, quand = -1;
  lignes.forEach(r => {
    if (!String(r[COL_CR.fiche - 1]) || String(r[COL_CR.fiche - 1]) === String(sauf || '')) return;
    const numLigne = crCleNumero_(r[COL_CR.numChantier - 1]);
    // même N° de chantier (quand les deux sont remplis), sinon même nom
    const meme = cleNum && numLigne ? numLigne === cleNum : crCleNom_(r[COL_CR.chantier - 1]) === cleNom;
    if (!meme) return;
    const t = crMs_(r[COL_CR.recu - 1]);
    if (t >= quand) { quand = t; meilleure = r; }
  });
  return meilleure;
}

// ── Noter la note dans l'onglet (à appeler AVANT de fabriquer le PDF) ──
// idFiche : numéro de fiche créé par le téléphone ; brut : données de la note ; qui : texte « compte qui a envoyé ».
// Rend { horsListe, sansOnglet, dejaLa }. Lève « occupé » si le verrou n'est pas disponible (passager : le téléphone
// réessaie). Onglet illisible : pas d'erreur, la note part sans être notée.
function crEnregistrer_(idFiche, brut, qui) {
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(15000)) throw crOccupe_();
  try {
    let sh = null;
    try { sh = crFeuille_(); } catch (e) { console.error('crEnregistrer_ :', e.message); }
    if (!sh) return { horsListe: false, sansOnglet: true, dejaLa: false };
    // Note renvoyée par le téléphone : sa ligne existe déjà, aucune ligne n'est ajoutée
    if (crChercher_(sh, idFiche)) return { horsListe: false, sansOnglet: false, dejaLa: true };
    const chantier = crChantier_(brut.chantier);
    let remarque = '';
    if (!chantier.nom) {
      remarque = 'chantier hors liste';
    } else {
      // L'ordre est celui de l'arrivée : une note restée sans réseau peut porter une date plus ancienne que la précédente
      const derniere = sh.getLastRow();
      const avant = crDerniereLigne_(derniere > 1 ? sh.getRange(2, 1, derniere - 1, CR_ENTETES.length).getValues() : [], chantier, idFiche);
      const dateAvant = avant ? String(avant[COL_CR.date - 1] || '') : '';
      if (crJour_(brut.date) && crJour_(dateAvant) && crJour_(brut.date) < crJour_(dateAvant)) remarque = 'reçu après le compte rendu du ' + dateAvant;
    }
    const ligne = [];
    for (let c = 0; c < CR_ENTETES.length; c++) ligne.push('');
    ligne[COL_CR.fiche - 1] = String(idFiche);
    ligne[COL_CR.chantier - 1] = chantier.nom || crLigne_(brut.chantier, 150);
    ligne[COL_CR.numChantier - 1] = chantier.numero;
    ligne[COL_CR.date - 1] = crLigne_(brut.date, 20);
    ligne[COL_CR.objet - 1] = crLigne_(brut.objet, 300);
    ligne[COL_CR.auteur - 1] = crLigne_(brut.auteur, 150);
    ligne[COL_CR.compte - 1] = String(qui || 'sans compte');
    ligne[COL_CR.recu - 1] = new Date();
    ligne[COL_CR.remarque - 1] = remarque;
    // Lot 8d : le texte de la note va en colonne K, SI cette colonne est installée (sinon rien ne change : lot 8)
    const avecTexte = recapAvecTexte_(sh);
    if (avecTexte) ligne.push(recapTexte_(brut));
    // La ligne entière en une écriture (colonnes de texte en « texte brut » avant d'écrire)
    noteAjouterLigne_(sh, ligne, avecTexte ? CR_COLONNES_TEXTE.concat([COL_CR_TEXTE]) : CR_COLONNES_TEXTE);
    // Écriture poussée dans le Sheet AVANT de rendre le verrou : la note suivante du même chantier doit lire cette ligne
    // (sans cela, Google peut la garder en attente jusqu'à la fin de la fabrication du PDF)
    SpreadsheetApp.flush();
    // Lot 8d : le récapitulatif du chantier sera refait au prochain passage de 10 minutes (jamais pendant l'envoi)
    if (avecTexte) recapDemander_(chantier);
    return { horsListe: !chantier.nom, sansOnglet: false, dejaLa: false };
  } finally { verrou.releaseLock(); }
}
// Nom du PDF rangé dans Drive, noté après le rangement (la ligne est retrouvée par le numéro de fiche).
// Un échec ici ne fait jamais échouer la note : le PDF est rangé et les mails partent.
function crNoterPdf_(idFiche, nom) {
  try {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_CR);
    if (!sh || !crTitresBons_(sh)) return;
    const ligne = crChercher_(sh, idFiche);
    if (ligne) sh.getRange(ligne, COL_CR.pdf).setValue(cellule_(String(nom || '')));
  } catch (e) { console.error('crNoterPdf_ :', e.message); }
}

// ── Installation du lot 8 (une fonction par environnement ; relançable sans danger) ──
function etapesLot8_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return [{
    nom: 'Onglet « ' + SHEET_CR + ' »',
    fait: () => { const sh = ss.getSheetByName(SHEET_CR); return !!sh && crTitresBons_(sh); },
    action: () => {
      const sh = ss.getSheetByName(SHEET_CR);
      if (!sh) { feuille_(SHEET_CR, CR_ENTETES); crFormats_(ss.getSheetByName(SHEET_CR)); return 'onglet créé'; }
      // Onglet déjà là : jamais rien réécrire par-dessus des données (un onglet d'un essai précédent, avec d'autres
      // titres, se renomme à la main : l'installation en crée alors un neuf)
      const titres = sh.getRange(1, 1, 1, Math.max(CR_ENTETES.length, sh.getLastColumn())).getValues()[0];
      if (sh.getLastRow() > 1 || titres.some(t => String(t).trim() !== '')) throw new Error('un onglet « ' + SHEET_CR + ' » existe déjà avec d’autres titres : le renommer, puis relancer');
      sh.getRange(1, 1, 1, CR_ENTETES.length).setValues([CR_ENTETES]);
      crFormats_(sh);
      return 'onglet prêt';
    } }];
}
function installerLot8_(attendu) { return installer_('Lot 8', attendu, etapesLot8_()).texte; }
function installerLot8Test() { return installerLot8_('TEST'); }
function installerLot8Production() { return installerLot8_('PRODUCTION'); }

// ████ Recapitulatif.gs ████
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
// LOT 8d — RÉCAPITULATIF DES NOTES DE RÉUNION, par chantier
//
// Demande de Franck (19/11/2026) : pour chaque chantier, un seul document qui reprend toutes les notes de réunion,
// la date et le texte, sans les photos, la plus récente en haut.
//   - le TEXTE de chaque note est gardé dans l'onglet « Comptes rendus », colonne K « Texte de la note ». Cette colonne
//     est posée par installerLot8dTest / installerLot8dProduction. TANT QU'ELLE N'EXISTE PAS, RIEN NE CHANGE : le serveur
//     se comporte comme celui du lot 8 (ni texte gardé, ni récapitulatif) ;
//   - le fichier « RÉCAPITULATIF DES NOTES - <chantier>.pdf » est REFAIT dans le dossier des notes du chantier
//     (05 - CHANTIER/COMPTE RENDU), dans les 10 minutes, par le passage qui existe déjà (traiterComptes). L'envoi d'une
//     note n'est donc jamais ralenti ni bloqué par le récapitulatif ; un échec est retenté au passage suivant ;
//   - l'ancien fichier part à la corbeille de Drive (il y reste 30 jours) : c'est le seul fichier que le serveur remplace ;
//   - l'appli lit la même liste par l'action « recapNotes » (réservée aux comptes qui ont accès au chantier).
// Plan : docs/lot8d-plan.md. Décisions : D8d-… (DECISIONS.md).
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
const CR_TITRE_TEXTE = 'Texte de la note';
const COL_CR_TEXTE = 11;                     // colonne K, juste après les 10 colonnes du lot 8
const RECAP_TEXTE_MAX = 20000;               // caractères gardés par note dans l'onglet (une cellule en accepte 50 000)
const RECAP_PROP = 'RECAP_A_REFAIRE';        // propriété du script : les chantiers dont le fichier est à refaire
const RECAP_PREFIXE = 'RÉCAPITULATIF DES NOTES - ';
const RECAP_MAX_PAR_PASSAGE = 4;             // fichiers refaits par passage de 10 minutes, au plus
const RECAP_BUDGET_MS = 60000;               // et jamais plus d'une minute par passage
const RECAP_ESSAIS_ALERTE = 6;               // un fichier raté 6 fois de suite (une heure) : Franck est prévenu
const RECAP_ESSAIS_MAX = 30;                 // raté 30 fois : on n'insiste plus (la prochaine note le redemandera)
const RECAP_NOTES_MAX = 300;                 // notes d'un chantier reprises, au plus (les plus récentes)
const RECAP_REFUS = 'Ce chantier n’est pas dans votre liste.';

// ── L'onglet a-t-il la colonne du texte ? (non : le lot 8d n'est pas installé, rien ne change) ──
function recapAvecTexte_(sh) {
  return !!sh && sh.getLastColumn() >= COL_CR_TEXTE && String(sh.getRange(1, COL_CR_TEXTE).getValue()) === CR_TITRE_TEXTE;
}
// Le texte d'une note, tel qu'il est gardé : les retours à la ligne restent, les caractères invisibles partent
function recapTexte_(brut) {
  const saisi = typeof brut.remarques === 'string' ? brut.remarques : (typeof brut.commentaires === 'string' ? brut.commentaires : '');
  const propre = saisi.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ').replace(/[ \t]+\n/g, '\n').trim();
  return propre.length > RECAP_TEXTE_MAX ? propre.slice(0, RECAP_TEXTE_MAX) + '\n[… texte coupé : la suite est dans le PDF de la note]' : propre;
}

// ── La liste d'attente : { clé du chantier : { nom, n (nombre de demandes), essais } } ──
function recapAttente_() {
  try {
    const lu = JSON.parse(PropertiesService.getScriptProperties().getProperty(RECAP_PROP) || '{}');
    return lu && typeof lu === 'object' && !Array.isArray(lu) ? lu : {};
  } catch (e) { return {}; }
}
function recapEcrireAttente_(attente) {
  const props = PropertiesService.getScriptProperties();
  if (Object.keys(attente).length) props.setProperty(RECAP_PROP, JSON.stringify(attente));
  else props.deleteProperty(RECAP_PROP);
}
// Le chantier vu par le récapitulatif : { nom, numero, cleNum, cleNom } (nom vide : hors liste).
// cleNum n'est rempli que si ce N° est porté par UNE SEULE ligne de l'onglet Chantiers. Deux chantiers de même N° (deux
// lots d'une même opération) ne partagent donc jamais leurs notes : chacun est suivi par son NOM EXACT, celui sur
// lequel les droits d'accès sont vérifiés (cleChantier_, comme peutLireChantier_). Après relecture indépendante (B1).
function recapNumeroLigne_(r) { return crCleNumero_(r.length > 4 ? r[4] : ''); }
function recapChantier_(nom) {
  const c = crChantier_(nom);
  if (!c.nom) return { nom: '', numero: '', cleNum: '', cleNom: '' };
  const num = crCleNumero_(c.numero);
  const memes = num ? lignesChantiers_().filter(r => recapNumeroLigne_(r) === num).length : 0;
  return { nom: c.nom, numero: c.numero, cleNum: memes === 1 ? num : '', cleNom: cleChantier_(c.nom) };
}
// Le chantier d'une entrée de la liste d'attente : retrouvé par son N° s'il a été renommé entre la note et le passage
function recapChantierEntree_(entree) {
  const c = recapChantier_(entree.nom);
  if (c.nom || !entree.numero) return c;
  const num = crCleNumero_(entree.numero);
  const lignes = lignesChantiers_().filter(r => recapNumeroLigne_(r) === num);
  return lignes.length === 1 ? recapChantier_(String(lignes[0][0]).trim()) : c;
}
function recapCle_(chantier) { return chantier.cleNum ? 'n:' + chantier.cleNum : 'c:' + chantier.cleNom; }
// À appeler SOUS VERROU (crEnregistrer_ le tient) : le fichier de ce chantier sera refait au prochain passage.
// Ne lève jamais d'erreur : une note ne doit pas échouer à cause du récapitulatif.
function recapDemander_(chantierNote) {
  try {
    const chantier = chantierNote && chantierNote.nom ? recapChantier_(chantierNote.nom) : null;
    if (!chantier || !chantier.nom) return;
    const attente = recapAttente_(), cle = recapCle_(chantier), avant = attente[cle] || {};
    // Les essais ratés ne repartent pas de zéro à chaque note : sinon, sur un chantier actif en panne, l'alerte ne partirait jamais
    attente[cle] = { nom: chantier.nom.slice(0, 100), numero: chantier.cleNum ? String(chantier.numero).slice(0, 30) : '',
      n: Number(avant.n || 0) + 1, essais: Number(avant.essais || 0) };
    // Une propriété du script contient 9 000 caractères au plus : au-delà de 8 000 (des dizaines de chantiers en attente,
    // jamais vu), ce chantier n'est pas noté ; sa prochaine note le redemandera
    if (JSON.stringify(attente).length > 8000) return;
    recapEcrireAttente_(attente);
  } catch (e) { console.error('recapDemander_ :', e.message); }
}

// ── Les notes d'un chantier, la plus récente en haut ──
// Rend [{ date, objet, auteur, texte, sansTexte, pdf }] ; chantier : { nom, numero, cleNum, cleNom } (recapChantier_).
function recapNotes_(sh, chantier) {
  const derniere = sh.getLastRow();
  if (derniere < 2) return [];
  const avecTexte = recapAvecTexte_(sh);
  const lignes = sh.getRange(2, 1, derniere - 1, avecTexte ? COL_CR_TEXTE : CR_ENTETES.length).getValues();
  // (un texte qui commence par « - », « = », « + » ou « @ » est écrit avec une apostrophe devant, pour ne jamais devenir
  // une formule : cellule_. Sheets ne la rend pas à la lecture ; si elle est là quand même, elle est retirée.)
  const lu = v => String(v === undefined || v === null ? '' : v).replace(/^'(?=[=+@-])/, '');
  const notes = [];
  lignes.forEach((r, i) => {
    if (!String(r[COL_CR.fiche - 1])) return;
    const numLigne = crCleNumero_(r[COL_CR.numChantier - 1]);
    // même N° de chantier quand ce N° est celui d'un seul chantier et que la ligne en porte un ; sinon même nom EXACT
    const meme = chantier.cleNum && numLigne ? numLigne === chantier.cleNum : cleChantier_(r[COL_CR.chantier - 1]) === chantier.cleNom;
    if (!meme) return;
    const texte = avecTexte ? lu(r[COL_CR_TEXTE - 1]) : '';
    notes.push({ date: String(r[COL_CR.date - 1] || ''), objet: lu(r[COL_CR.objet - 1]), auteur: lu(r[COL_CR.auteur - 1]),
      texte: texte, sansTexte: !texte, pdf: String(r[COL_CR.pdf - 1] || ''), jour: crJour_(r[COL_CR.date - 1]), recu: crMs_(r[COL_CR.recu - 1]), rang: i });
  });
  // date de réunion la plus récente d'abord ; même jour : la dernière arrivée d'abord ; sinon la plus basse de l'onglet
  notes.sort((a, b) => (b.jour - a.jour) || (b.recu - a.recu) || (b.rang - a.rang));
  return notes.slice(0, RECAP_NOTES_MAX).map(n => ({ date: n.date, objet: n.objet, auteur: n.auteur, texte: n.texte, sansTexte: n.sansTexte, pdf: n.pdf }));
}

// ── Le document (tableaux et styles en ligne seulement : le convertisseur PDF de Google ne connaît ni flex ni grid) ──
function recapNomFichier_(nomChantier) {
  return nomFichier_((RECAP_PREFIXE + String(nomChantier || '').trim()).replace(/[\\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ')) + '.pdf';
}
function recapHtml_(nomChantier, notes, quand) {
  const TEXTE = 'white-space:pre-wrap;word-break:break-word;overflow-wrap:break-word;';
  const blocs = notes.map(n => {
    const titre = 'Réunion du ' + esc_(n.date || '—') + (n.objet ? ' — ' + esc_(n.objet) : '');
    const corps = n.sansTexte
      ? '<div style="font-size:10px;color:#6A6460;font-style:italic">Texte dans le PDF de la note' + (n.pdf ? ' (' + esc_(n.pdf) + ')' : '') + '.</div>'
      : '<div style="font-size:11px;line-height:1.6;' + TEXTE + '">' + esc_(n.texte) + '</div>';
    return '<div style="margin-bottom:10px;padding:8px 10px;border:1px solid #D8D4CE;border-left:4px solid #0D7A6B;border-radius:4px">'
      + '<div style="font-size:11.5px;font-weight:800;color:#1A2B4A;' + TEXTE + '">' + titre + '</div>'
      + (n.auteur ? '<div style="font-size:9px;color:#6A6460;margin-bottom:5px">Rédigé par ' + esc_(n.auteur) + '</div>' : '<div style="margin-bottom:5px"></div>')
      + corps + '</div>';
  }).join('');
  return '<html><head><meta charset="utf-8"><style>@page{size:A4;margin:1.5cm}body{font-family:Arial,sans-serif;font-size:10px;margin:0}*{box-sizing:border-box}</style></head><body>'
    + '<table style="width:100%;border-collapse:collapse;margin-bottom:12px;border-bottom:3px solid #0D7A6B"><tr>'
    + '<td style="vertical-align:middle;padding:0 0 10px">'
    + '<div style="font-weight:800;font-size:15px;color:#1A2B4A">' + esc_(NOM_ENTREPRISE) + '</div>'
    + '<div style="font-weight:800;font-size:14px;color:#0D7A6B;margin-top:4px">RÉCAPITULATIF DES NOTES DE RÉUNION</div>'
    + '<div style="font-size:12px;font-weight:800;color:#141210;margin-top:4px;' + TEXTE + '">' + esc_(nomChantier) + '</div>'
    + '<div style="font-size:9px;color:#6A6460;margin-top:4px">' + notes.length + (notes.length > 1 ? ' notes' : ' note') + ', la plus récente en haut — mis à jour le '
    + esc_(quand) + '. Les photos sont dans le PDF de chaque note.</div>'
    + '</td></tr></table>'
    + blocs
    + '</body></html>';
}

// ── Refaire le fichier d'un chantier ──
// entree : { nom, numero } (liste d'attente). Rend 'fait', ou 'rien' (chantier sorti de la liste, aucune note).
// Lève une erreur si le fichier n'a pas pu être fait.
function recapRefaire_(entree) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_CR);
  if (!sh || !crTitresBons_(sh)) throw new Error('onglet « ' + SHEET_CR + ' » illisible');
  if (!recapAvecTexte_(sh)) return 'rien';
  const chantier = recapChantierEntree_(entree);
  if (!chantier.nom) return 'rien';
  const notes = recapNotes_(sh, chantier);
  if (!notes.length) return 'rien';
  const nom = recapNomFichier_(chantier.nom);
  const quand = Utilities.formatDate(new Date(), 'Europe/Paris', 'dd/MM/yyyy') + ' à ' + Utilities.formatDate(new Date(), 'Europe/Paris', 'HH:mm').replace(':', ' h ');
  // Le PDF est fabriqué AVANT de toucher à l'ancien : si la fabrication échoue, l'ancien reste en place
  const blob = HtmlService.createHtmlOutput(recapHtml_(chantier.nom, notes, quand)).getAs('application/pdf').setName(nom);
  const dossier = dossierParChemin_(dossierChantier_(chantier.nom, true), dossiers_().documents['note'] || 'Divers', true);
  // Les anciens récapitulatifs de ce dossier (même nom, ou ancien nom d'un chantier renommé) : reconnus à leur nom, qui
  // commence par « RÉCAPITULATIF DES NOTES - » et finit par « .pdf ». Aucun autre fichier n'est jamais touché.
  const anciens = [], it = dossier.getFiles();
  while (it.hasNext()) {
    const f = it.next(), n = String(f.getName());
    if (!f.isTrashed() && n.indexOf(RECAP_PREFIXE) === 0 && /\.pdf$/i.test(n)) anciens.push(f);
  }
  // Ancien à la corbeille PUIS nouveau créé : jamais deux fichiers du même nom (Drive pour ordinateur en ferait un « (1) »)
  anciens.forEach(f => f.setTrashed(true));
  try {
    dossier.createFile(blob);
  } catch (e) {
    anciens.forEach(f => { try { f.setTrashed(false); } catch (x) {} });   // le nouveau n'est pas là : l'ancien revient
    throw e;
  }
  return 'fait';
}

// ── Le passage (appelé par traiterComptes toutes les 10 minutes, APRÈS qu'il a rendu son verrou) ──
// Rend le nombre de chantiers traités. Ne lève jamais d'erreur.
function recapPassage_() {
  try {
    const props = PropertiesService.getScriptProperties();
    if (!props.getProperty(RECAP_PROP)) return 0;           // rien en attente : une seule lecture, et c'est tout
    // Un seul passage à la fois (traiterComptes peut être lancé deux fois de suite : minuterie, et case cochée dans le
    // Sheet) : sans cela, deux passages feraient deux fichiers du même nom. La marque tombe seule au bout de 6 minutes.
    const cache = cacheScript_();
    if (cache.get('recap:passage')) return 0;
    cache.put('recap:passage', '1', 360);
    const debut = Date.now();
    let traites = 0;
    const cles = Object.keys(recapAttente_());
    for (let i = 0; i < cles.length; i++) {
      if (traites >= RECAP_MAX_PAR_PASSAGE || Date.now() - debut > RECAP_BUDGET_MS) break;
      const entree = recapAttente_()[cles[i]];
      if (!entree) continue;
      let erreur = '';
      try { recapRefaire_(entree); } catch (e) { erreur = String(e && e.message || e); console.error('recapRefaire_ (' + entree.nom + ') :', erreur); }
      recapSolder_(cles[i], entree, erreur);
      traites++;
    }
    cache.remove('recap:passage');
    return traites;
  } catch (e) { console.error('recapPassage_ :', e.message); try { cacheScript_().remove('recap:passage'); } catch (x) {} return 0; }
}
// Retire le chantier de la liste d'attente (fichier fait), ou compte un essai raté. Sous verrou, très court.
function recapSolder_(cle, traitee, erreur) {
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(10000)) return;                        // occupé : le chantier reste en attente, il sera refait (sans dommage)
  try {
    const attente = recapAttente_(), e = attente[cle];
    if (!e) return;
    if (!erreur) {
      // Une note du même chantier est arrivée pendant la fabrication : le fichier est déjà en retard, on le garde en attente
      if (Number(e.n) === Number(traitee.n)) delete attente[cle]; else e.essais = 0;
    } else {
      e.essais = Number(e.essais || 0) + 1;
      if (e.essais === RECAP_ESSAIS_ALERTE) {
        alerte_('Le récapitulatif des notes du chantier « ' + e.nom + ' » n’a pas pu être refait (' + erreur.slice(0, 200) + '). '
          + 'L’appli réessaie toutes les 10 minutes. Les notes elles-mêmes sont bien envoyées et rangées : seul le fichier « '
          + RECAP_PREFIXE + '… » du dossier du chantier est en retard.', 'recap');
      }
      if (e.essais >= RECAP_ESSAIS_MAX) delete attente[cle];
    }
    recapEcrireAttente_(attente);
  } finally { verrou.releaseLock(); }
}

// ── Lecture par l'appli (action « recapNotes ») : les notes d'un chantier, pour un compte qui y a accès ──
// Chantier inconnu et chantier interdit reçoivent la même réponse (on ne dit pas quels chantiers existent).
function recapLire_(compte, corps) {
  const demande = typeof corps.chantier === 'string' ? corps.chantier.trim().slice(0, NOTE_MAX_CHANTIER) : '';
  const nom = demande ? noteChantierConnu_(demande) : '';
  if (!nom || !notePeutLire_(compte, nom)) return avecJeton_({ ok: false, code: 'INTERDIT', message: RECAP_REFUS }, compte);
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_CR);
  // Onglet absent (aucune note encore) ou titres changés : une liste vide, jamais une erreur pour le poseur
  const lisible = !!sh && crTitresBons_(sh);
  const notes = lisible ? recapNotes_(sh, recapChantier_(nom)) : [];
  return avecJeton_({ ok: true, code: 'OK', message: notes.length + ' note(s)',
    data: { chantier: nom, notes: notes.map(n => ({ date: n.date, objet: n.objet, auteur: n.auteur, texte: n.texte, sansTexte: n.sansTexte })),
      heure: Date.now() } }, compte);
}

// ── Installation du lot 8d (une fonction par environnement ; relançable sans danger) ──
function etapesLot8d_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return etapesLot8_().concat([{
    nom: 'Colonne « ' + CR_TITRE_TEXTE + ' » de l’onglet « ' + SHEET_CR + ' »',
    fait: () => recapAvecTexte_(ss.getSheetByName(SHEET_CR)),
    action: () => {
      const sh = ss.getSheetByName(SHEET_CR);
      if (!sh || !crTitresBons_(sh)) throw new Error('l’onglet « ' + SHEET_CR + ' » n’a pas les titres du lot 8 : corriger d’abord');
      // Jamais rien réécrire par-dessus des données : la colonne K doit être libre (ou déjà à nous)
      if (sh.getMaxColumns && sh.getMaxColumns() < COL_CR_TEXTE) sh.insertColumnsAfter(sh.getMaxColumns(), COL_CR_TEXTE - sh.getMaxColumns());
      const lignes = Math.max(1, sh.getLastRow());
      const occupee = sh.getLastColumn() >= COL_CR_TEXTE
        && sh.getRange(1, COL_CR_TEXTE, lignes, 1).getValues().some(r => String(r[0]).trim() !== '');
      if (occupee) throw new Error('la colonne K de l’onglet « ' + SHEET_CR + ' » contient déjà autre chose : la vider ou la déplacer, puis relancer');
      sh.getRange(1, COL_CR_TEXTE).setValue(CR_TITRE_TEXTE).setFontWeight('bold');
      sh.getRange(2, COL_CR_TEXTE, Math.max(1, sh.getMaxRows() - 1), 1).setNumberFormat('@');
      // Un long texte ne doit pas faire des lignes de 40 cm de haut dans le Sheet : il est coupé à l'affichage, pas dans la cellule
      try { sh.getRange(1, COL_CR_TEXTE, sh.getMaxRows(), 1).setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP); } catch (e) {}
      return 'colonne ajoutée';
    } }]);
}
function installerLot8d_(attendu) { return installer_('Lot 8d', attendu, etapesLot8d_()).texte; }
function installerLot8dTest() { return installerLot8d_('TEST'); }
function installerLot8dProduction() { return installerLot8d_('PRODUCTION'); }

// ████ Reglages.gs ████
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
// LOT 12a — RÉGLAGES : « Tous les comptes ouvrent tous les chantiers »
//
// Décision de Franck (19/11/2026) : tout gars qui a un compte peut ouvrir tous les chantiers (carnet, documents, notes,
// récapitulatif, fiches). Sans compte : rien, comme avant. C'est un RÉGLAGE allumé / éteint, pour pouvoir revenir en arrière.
//   - le réglage est UNE CASE À COCHER de l'onglet « Réglages » (posé par installerLot12Test / installerLot12Production) ;
//   - il est LIVRÉ ÉTEINT : sans onglet, sans la ligne, ou case décochée, tout se passe exactement comme avant ce lot ;
//   - il est lu à chaque requête : cocher ou décocher agit tout de suite, sans rien redéployer ;
//   - tout ce qui n'est pas « une seule ligne à ce nom, case cochée » vaut ÉTEINT (un texte « oui », deux lignes, un
//     onglet absent) : dans le doute, l'appli reste fermée. À savoir : Google Sheets transforme « VRAI » ou « TRUE »
//     tapés à la main en case cochée : cela allume le réglage, comme cocher la case (qui peut écrire dans le Sheet
//     peut de toute façon cocher) ;
//   - il n'est lu qu'à DEUX endroits : chantiersVisibles_ et peutLireChantier_ (Comptes.gs). Toutes les lectures par
//     chantier (documents, notes, carnet, récapitulatif) passent par ces deux fonctions ;
//   - les cases de l'onglet « Accès chantiers » sont GARDÉES : éteindre le réglage leur rend leur effet, telles quelles.
// Ce que le réglage ne change pas : conducteurs et admin (tout, comme avant), comptes inactifs et sans compte (rien),
// signalements (droits par rôle, pas par chantier).
// Plan : docs/lot12-plan.md. Décisions : D12-… (DECISIONS.md).
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
const SHEET_REGLAGES = 'Réglages';
const REGLAGES_ENTETES = ['Réglage', 'Allumé', 'État (écrit par l’appli)'];
const REGLAGE_TOUS = 'Tous les comptes ouvrent tous les chantiers';
const REGLAGE_PROP_VU = 'REGLAGE_TOUS_VU';     // ce que le dernier passage a vu : « 1|<heure> » ou « 0|<heure> »
const ACCES_TITRE_REMARQUE = 'Remarque (appli)';
const ACCES_SANS_EFFET = ACCES_TITRE_REMARQUE + ' — CASES SANS EFFET SUR LES ACCÈS : le réglage « ' + REGLAGE_TOUS + ' » est allumé (onglet ' + SHEET_REGLAGES + ')';

let REGLAGE_TOUS_LU_ = null;   // lu une fois par requête (remis à zéro par routerV5_ et par traiterComptes)

// La ligne du réglage dans l'onglet : { sh, ligne (numéro), coche (vrai seulement si la case est cochée) }, ou null
function reglageLigne_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_REGLAGES);
  if (!sh || sh.getLastRow() < 2) return null;
  const lignes = sh.getRange(2, 1, Math.min(50, sh.getLastRow() - 1), 2).getValues();
  const trouvees = [];
  lignes.forEach((r, i) => { if (String(r[0]).trim() === REGLAGE_TOUS) trouvees.push({ sh: sh, ligne: i + 2, coche: r[1] === true }); });
  return trouvees.length === 1 ? trouvees[0] : null;
}
// Vrai si le réglage est allumé. Un contenu douteux (texte, ligne en double, onglet absent) vaut ÉTEINT.
// Une PANNE de lecture du Sheet, elle, n'est pas avalée : elle remonte, et le téléphone reçoit « erreur du serveur »
// (toujours fermé) au lieu de « ce chantier n'est pas à vous » — sur ce refus-là, il effacerait les plans et les
// listes qu'il garde pour le hors réseau (après relecture indépendante, I5).
function tousChantiersOuverts_() {
  if (REGLAGE_TOUS_LU_ !== null) return REGLAGE_TOUS_LU_;
  const l = reglageLigne_();
  REGLAGE_TOUS_LU_ = !!l && l.coche === true;
  return REGLAGE_TOUS_LU_;
}

// ── Le passage de 10 minutes écrit ce que l'appli a compris, pour que Franck le voie (appelé par traiterComptes, sous son verrou) ──
function reglagesEtat_() {
  try {
    REGLAGE_TOUS_LU_ = null;
    const l = reglageLigne_();
    if (!l) return;
    const allume = l.coche === true;
    const props = PropertiesService.getScriptProperties();
    const vu = String(props.getProperty(REGLAGE_PROP_VU) || '').split('|');
    if (vu[0] === (allume ? '1' : '0')) return;                       // rien n'a changé : rien n'est écrit
    const quand = maintenant_();
    props.setProperty(REGLAGE_PROP_VU, (allume ? '1' : '0') + '|' + quand);
    l.sh.getRange(l.ligne, 3).setValue(allume
      ? 'Allumé depuis le ' + texteDate_(quand) + ' : tout compte actif ouvre tous les chantiers'
      : (vu[0] === '1' ? 'Éteint depuis le ' + texteDate_(quand) : 'Éteint') + ' : chacun voit les chantiers cochés dans « ' + SHEET_ACCES + ' »');
    // Dans l'onglet des cases : dire qu'elles sont sans effet, pour que Franck ne coche pas pour rien
    const acces = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_ACCES);
    if (acces && acces.getLastColumn() >= 2) acces.getRange(1, 2).setValue(allume ? ACCES_SANS_EFFET : ACCES_TITRE_REMARQUE);
  } catch (e) { console.error('reglagesEtat_ :', e.message); }
}

// ── Installation du lot 12 (une fonction par environnement ; relançable sans danger) ──
function etapesLot12_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return [{
    nom: 'Onglet « ' + SHEET_REGLAGES + ' » et sa ligne « ' + REGLAGE_TOUS + ' » (case décochée)',
    fait: () => !!reglageLigne_(),
    action: () => {
      const existait = !!ss.getSheetByName(SHEET_REGLAGES);
      const sh = feuille_(SHEET_REGLAGES, REGLAGES_ENTETES);
      // Jamais deux lignes du même réglage : une ligne en double vaut « éteint », elle est signalée, pas corrigée
      if (sh.getLastRow() >= 2 && sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().some(r => String(r[0]).trim() === REGLAGE_TOUS)) {
        throw new Error('l’onglet « ' + SHEET_REGLAGES + ' » contient plusieurs lignes « ' + REGLAGE_TOUS + ' » : n’en garder qu’une');
      }
      const ligne = sh.getLastRow() + 1;
      sh.getRange(ligne, 1).setValue(REGLAGE_TOUS);
      sh.getRange(ligne, 2).insertCheckboxes();
      sh.getRange(ligne, 3).setValue('Éteint');
      try { sh.setColumnWidth(1, 380); sh.setColumnWidth(3, 520); } catch (e) {}
      return existait ? 'ligne ajoutée (éteinte)' : 'onglet créé, réglage éteint';
    } }];
}
function installerLot12_(attendu) { return installer_('Lot 12', attendu, etapesLot12_()).texte; }
function installerLot12Test() { return installerLot12_('TEST'); }
function installerLot12Production() { return installerLot12_('PRODUCTION'); }

// ████ Absences.gs ████
// ═══════════════════════════════════════════════════════════════════════════════
// LOT 14 — LA DEMANDE D'ABSENCE : RÉPONSE DE LA DIRECTION, ÉTAT POUR LE POSEUR, LIEN AVEC LE PLANNING
//
// Règles de Franck (19/11/2026) : le mail part UNIQUEMENT à la direction, avec deux boutons « Accepter » et « Refuser » ;
// un clic ouvre une page de confirmation (absence-reponse.html), on y confirme : deux clics en tout. Lien unique, à usage
// unique, valable quelques jours, sans connexion à l'appli. ACCEPTÉE : un mail au conducteur de travaux pour information, et
// l'absence s'inscrit toute seule dans le planning (lu ici par le programme de publication du planning, lot 11) avec son
// appellation — sauf maladie et accident : « Absent ». REFUSÉE : rien. Le poseur voit l'état de sa demande dans l'appli.
// LE MOTIF N'EST VISIBLE QUE PAR LA DIRECTION.
//
//   - les adresses de la direction (1 à 3) sont dans l'onglet « Réglages » du Sheet, ligne « Adresses de la direction »
//     (décision de Franck du 20/11/2026), posée par installerLot14Test / installerLot14Production. Sans cette ligne : tout
//     comme avant, sans rien dire. Ligne présente mais case vide (ou illisible) : la demande part COMME AVANT (elle n'est
//     jamais bloquée) et Franck reçoit une alerte, une fois par jour au plus ;
//   - le motif et les précisions ne sont écrits NULLE PART ailleurs que dans le mail à la direction et son PDF : ni dans le
//     Sheet, ni dans Drive, ni dans l'onglet « Mails en attente », ni dans le Journal, ni dans une alerte ;
//   - si le mail à la direction ne peut pas partir, la demande n'est PAS reçue : le téléphone la garde et la renvoie
//     (même numéro : aucun doublon). Tant que ce mail n'est pas parti (colonne « Mail à la direction » vide), le poseur ne
//     voit pas la demande « En attente » ; une fois parti, il ne repart jamais une seconde fois ;
//   - le mail envoyé à la direction est MIS À LA CORBEILLE de Gmail juste après l'envoi (décision de Franck du 20/11/2026),
//     pour que le motif ne reste pas lisible dans « Messages envoyés » du compte de Loué. Google vide la corbeille au bout de
//     30 jours. Le mail part par un brouillon envoyé aussitôt : Gmail rend LE message envoyé, et c'est exactement celui-là qui
//     est jeté (par son identifiant) — aucune recherche, donc jamais un mail reçu ni un autre mail. Un message qui est aussi
//     dans la boîte de réception (la direction = le compte lui-même) est gardé. Si le jeter échoue, nouvel essai à chaque
//     passage de 10 minutes ; au bout de 24 h, Franck est prévenu ;
//   - le lien est SIGNÉ avec la clé secrète du serveur (numéro de la demande + date limite) : rien de secret n'est écrit dans
//     le Sheet, lire le Sheet ne permet pas de fabriquer un lien. Usage unique : dès qu'une réponse est enregistrée, le lien
//     ne fait plus que la redire ;
//   - l'onglet « Absences suivi » (aucun motif) tient l'état de chaque demande ; c'est lui que le planning vient LIRE.
// Plan : docs/lot14-plan.md. Décisions : D14-… (DECISIONS.md).
// ═══════════════════════════════════════════════════════════════════════════════
const SHEET_ABS_SUIVI = 'Absences suivi';
const ABS_ENTETES = ['Numéro', 'Reçue le', 'Compte', 'Demandeur', 'Date d’absence', 'Du', 'Au', 'Durée', 'Appellation (planning)', 'État', 'Décidée le', 'Mail au conducteur', 'Mail à la direction', 'Copie dans Gmail'];
const COL_AB = { numero: 1, recue: 2, compte: 3, demandeur: 4, texte: 5, du: 6, au: 7, duree: 8, libelle: 9, etat: 10, decidee: 11, mail: 12, direction: 13, corbeille: 14 };
const ABS_REGLAGE = 'Adresses de la direction (demandes d’absence)';   // une ligne de l'onglet « Réglages » (lot 12)
const ABS_CORBEILLE_A_FAIRE = 'à mettre à la corbeille ';           // suivi de « <heure de l'envoi (ms)> <identifiants Gmail, séparés par des virgules> »
const ABS_CORBEILLE_DELAI_MS = 24 * 3600 * 1000;                    // après 24 h sans y arriver, Franck est prévenu
const ABS_MAX_PAR_JOUR = 5;                        // demandes par compte et par jour (chacune envoie 1 à 3 mails avec un PDF)
const ABS_MAIL_EN_COURS = 'envoi en cours ';       // suivi de l'heure (ms) : un mail au conducteur est en train de partir
const ABS_PROP_ADRESSE = 'ADRESSE_APPLI';           // (facultatif) adresse des pages de l'appli, pour les liens du mail
const ABS_ADRESSE_DEFAUT = 'https://chantiersloue.github.io/chantier-pro/';
const ABS_ADRESSE_TEST = 'https://loue-essai.github.io/chantier-pro/';   // la copie d'essai (copie TEST), sans réglage
const ABS_LIEN_JOURS = 7;                           // durée de vie d'un lien
const ABS_DIRECTION_MAX = 3;
const ABS_ETATS = { attente: 'En attente', acceptee: 'Acceptée', refusee: 'Refusée', sansReponse: 'Sans réponse' };
const ABS_RESERVE = '(réservé à la direction)';
const ABS_MAIL_A_ENVOYER = 'à envoyer';
// Les appellations écrites dans le planning (décision de Franck du 20/11/2026) ; tout le reste est « Absent »
const ABS_APPELLATIONS = ['Absent', 'Congés', 'École', 'Formation', 'RTT', 'Récupération'];
// Mots de santé : l'appellation est toujours « Absent », quoi qu'il soit coché par ailleurs
// Comparés par le DÉBUT du mot, sans accents : « accident » vaut pour « accidenté », « malad » pour « maladie(s) », « hospit » pour « hospitalisé »…
const ABS_SANTE = ['medic', 'medec', 'malad', 'accident', 'arret', 'hopit', 'hospit', 'operat', 'opere', 'chirurg', 'sante', 'soin', 'bless',
  'depress', 'grossess', 'enceinte', 'maternit', 'covid', 'grippe', 'cancer', 'handicap', 'psy', 'kine', 'dentist', 'infirmi', 'urgence', 'convalescen', 'therap', 'traitement'];
// … et ces sigles, comparés en entier : accident du travail, maladie professionnelle, affection de longue durée
const ABS_SANTE_SIGLES = ['at', 'mp', 'ald'];

// ── Le réglage : la ligne « Adresses de la direction » de l'onglet « Réglages » ──
// { installe, adresses (1 à 3), ignorees (textes qui ne sont pas des adresses, ou au-delà de 3), probleme, sh, ligne }
//   installe = la ligne existe (lot 14 installé). Deux lignes de ce nom : aucune adresse (on ne devine pas), problème dit.
function absReglage_() {
  const r = { installe: false, adresses: [], ignorees: 0, probleme: '', sh: null, ligne: 0 };
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_REGLAGES);
  if (!sh || sh.getLastRow() < 2) return r;
  const lignes = sh.getRange(2, 1, Math.min(50, sh.getLastRow() - 1), 2).getValues(), trouvees = [];
  const nomNet = t => absNorm_(String(t).replace(/[’‘`´]/g, "'"));
  lignes.forEach((l, i) => { if (nomNet(l[0]).indexOf('adresses de la direction') === 0) trouvees.push(i); });
  if (!trouvees.length) return r;
  r.installe = true; r.sh = sh; r.ligne = trouvees[0] + 2;
  if (trouvees.length > 1) { r.probleme = 'la ligne « ' + ABS_REGLAGE + ' » est écrite deux fois'; return r; }
  const morceaux = String(lignes[trouvees[0]][1] === null || lignes[trouvees[0]][1] === undefined ? '' : lignes[trouvees[0]][1]).split(/[,;\s]+/).map(x => x.trim()).filter(Boolean);
  const vues = {};
  morceaux.forEach(a => {
    if (!estEmail_(a)) { r.ignorees++; return; }
    const c = a.toLowerCase();
    if (vues[c]) return;
    vues[c] = true;
    if (r.adresses.length < ABS_DIRECTION_MAX) r.adresses.push(a); else r.ignorees++;
  });
  if (!r.adresses.length) r.probleme = morceaux.length ? 'aucune adresse lisible dans la case' : 'la case est vide';
  return r;
}
function absDirection_() { return absReglage_().adresses; }
// Ce que l'appli a compris, écrit en colonne C de la ligne (par le passage de 10 minutes, seulement quand ça change)
function absTexteReglage_(r) {
  if (r.adresses.length) return 'Allumé : ' + r.adresses.length + ' adresse(s) lue(s)' + (r.ignorees ? ' (' + r.ignorees + ' texte(s) ignoré(s))' : '')
    + ' — la direction reçoit seule les demandes d’absence, avec les boutons Accepter / Refuser';
  return 'Éteint (' + (r.probleme || 'case vide') + ') : les demandes d’absence partent comme avant, et Franck reçoit une alerte';
}
function absEtatReglage_() {
  try {
    const r = absReglage_();
    if (!r.installe) return;
    const texte = absTexteReglage_(r), c = r.sh.getRange(r.ligne, 3);
    if (String(c.getValue()) !== texte) c.setValue(texte);
  } catch (e) { console.error('absEtatReglage_ :', e.message); }
}
function absAdresseAppli_() {
  const p = String(propriete_(ABS_PROP_ADRESSE)).trim();
  if (/^https:\/\/[A-Za-z0-9.-]+\/[A-Za-z0-9._~\/-]*$/.test(p)) return p.slice(-1) === '/' ? p : p + '/';
  let test = false;
  try { test = environnementReel_().env === 'TEST'; } catch (e) {}
  return test ? ABS_ADRESSE_TEST : ABS_ADRESSE_DEFAUT;
}
// La ligne de l'onglet « Réglages » est vide (ou illisible) : la demande part comme avant, Franck est prévenu (sans détail)
function absAlerterReglage_(r) {
  alerte_('Une demande d’absence vient de partir COMME AVANT le lot 14 (aux personnes prévenues des absences, motif compris) : '
    + 'dans l’onglet « ' + SHEET_REGLAGES + ' », la ligne « ' + ABS_REGLAGE + ' » ne donne aucune adresse (' + r.probleme + '). '
    + 'Écrire 1 à ' + ABS_DIRECTION_MAX + ' adresses en colonne B, séparées par une virgule, pour que la direction reçoive seule les demandes.', 'absence');
}

// ── Textes et dates ──
function absNorm_(v) { return String(v === undefined || v === null ? '' : v).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }
// L'appellation écrite dans le planning et dans le mail au conducteur. Dans le doute : « Absent ».
function absLibelle_(motif, imputation) {
  const m = absNorm_(motif), mots = m.split(/[^a-z0-9]+/).filter(Boolean);
  if (mots.some(x => ABS_SANTE_SIGLES.indexOf(x) > -1 || ABS_SANTE.some(p => x.indexOf(p) === 0))) return 'Absent';
  if (mots.indexOf('ecole') > -1) return 'École';
  if (mots.indexOf('formation') > -1) return 'Formation';
  if (mots.indexOf('rtt') > -1) return 'RTT';
  if (mots.some(x => x === 'recuperation' || x === 'recup')) return 'Récupération';
  if (mots.some(x => x === 'conge' || x === 'conges')) return 'Congés';
  // le motif ne dit rien : les heures imputées (Congés payés d'abord, puis Repos compensateur)
  const i = absNorm_(imputation);
  if (i.indexOf('conges payes') > -1) return 'Congés';
  if (i.indexOf('repos compensateur') > -1) return 'Récupération';
  return 'Absent';
}
// « 30/11/2026 », « Du 30/11/2026 au 04/12/2026 », « Semaine 49 (du lundi 30/11/2026 au vendredi 04/12/2026) » → { du, au } en
// AAAA-MM-JJ ; { du: '', au: '' } si ce n'est pas lisible (l'absence sera à inscrire à la main dans le planning)
function absDates_(texte) {
  const trouvees = [];
  String(texte || '').replace(/(\d{1,2})\/(\d{1,2})\/(\d{4})/g, (tout, j, m, a) => {
    const d = new Date(Date.UTC(+a, +m - 1, +j));
    trouvees.push(d.getUTCFullYear() === +a && d.getUTCMonth() === +m - 1 && d.getUTCDate() === +j ? d.toISOString().slice(0, 10) : null);
    return tout;
  });
  if (!trouvees.length || trouvees.length > 2 || trouvees.indexOf(null) > -1) return { du: '', au: '' };
  const du = trouvees[0], au = trouvees[trouvees.length - 1];
  if (au < du || (new Date(au) - new Date(du)) / 86400000 > 366) return { du: '', au: '' };
  return { du: du, au: au };
}
function absIso_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime())) return Utilities.formatDate(v, 'Europe/Paris', 'yyyy-MM-dd');
  const t = String(v === undefined || v === null ? '' : v).trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : '';
}
function absMs_(v) { return Object.prototype.toString.call(v) === '[object Date]' ? v.getTime() : (Number(v) || 0); }
function absQuand_(ms) { return ms ? Utilities.formatDate(new Date(ms), 'Europe/Paris', 'dd/MM/yyyy') + ' à ' + Utilities.formatDate(new Date(ms), 'Europe/Paris', 'HH:mm') : ''; }

// ── L'onglet de suivi ──
function absFeuille_() {
  const sh = feuille_(SHEET_ABS_SUIVI, ABS_ENTETES);
  return sh;
}
// Ligne d'une demande (par son numéro), ou 0
function absChercher_(sh, id) {
  const n = sh.getLastRow() - 1;
  if (n < 1) return 0;
  const v = sh.getRange(2, COL_AB.numero, n, 1).getValues();
  for (let i = v.length - 1; i >= 0; i--) if (String(v[i][0]) === String(id)) return i + 2;
  return 0;
}

// ── Le lien signé ──
function absSignature_(id, limite) { return signer_('absence|' + id + '|' + limite); }
function absLien_(id, limite, choix) {
  let test = false;
  try { test = environnementReel_().env === 'TEST'; } catch (e) {}
  return absAdresseAppli_() + 'absence-reponse.html?n=' + encodeURIComponent(id) + '&e=' + limite + '&s=' + absSignature_(id, limite)
    + '&c=' + (choix === 'refuser' ? 'refuser' : 'accepter') + '&env1=' + (test ? 'test' : 'prod');   // le serveur de cette page seulement (commun/config.js)
}
// { ok, id, expire } : la signature est vérifiée AVANT toute lecture du Sheet
function absVerifierLien_(corps) {
  const id = String(corps && corps.n || ''), limite = String(corps && corps.e || ''), s = String(corps && corps.s || '');
  if (!idValide_(id) || !/^\d{12,14}$/.test(limite) || s.length < 20 || s.length > 80) return { ok: false };
  if (!egaux_(s, absSignature_(id, limite))) return { ok: false };
  return { ok: true, id: id, expire: maintenant_() > Number(limite) };
}

// ══════════════════════════════════════════════════════════
// LA DEMANDE ARRIVE (appelée par traiterAbsence quand la ligne « Adresses de la direction » donne au moins une adresse)
// ══════════════════════════════════════════════════════════
function absTraiter_(brut, contexte, direction) {
  // Une fiche de l'ancien format (sans numéro, pendant la période de transition) reçoit un numéro du serveur
  const id = contexte && idValide_(contexte.id) ? String(contexte.id) : 'abs-' + Utilities.getUuid();
  const dates = absDates_(brut.dateAbsence), libelle = absLibelle_(brut.motif, brut.imputation);
  const compte = contexte && contexte.auteurId ? String(contexte.auteurId) : '';
  // Colonnes C à I. Écrites en « texte brut » : « 30/11/2026 » ne devient pas une date de tableur, le compte « 007 » reste « 007 ».
  const contenu = [compte, brut.nom || '', brut.dateAbsence || '', dates.du, dates.au, brut.duree || '', libelle].map(cellule_);

  // 1. La ligne de suivi (aucun motif), sous verrou. Retrouvée par son numéro si le téléphone renvoie la demande.
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(10000)) absReessayer_('le serveur est occupé', true);
  let sh, ligne;
  try {
    sh = absFeuille_();
    ligne = absChercher_(sh, id);
    if (ligne) {
      const r = sh.getRange(ligne, 1, 1, ABS_ENTETES.length).getValues()[0];
      if (String(r[COL_AB.etat - 1]) !== ABS_ETATS.attente) return;      // déjà décidée : rien à refaire, la demande est « reçue »
      if (String(r[COL_AB.direction - 1])) return;                       // le mail à la direction est déjà parti : jamais deux fois
      // Le mail n'est pas encore parti : la ligne reprend le contenu reçu maintenant (elle dira ce que dira le mail)
      absEcrireTexte_(sh, ligne, COL_AB.compte, contenu);
    } else {
      if (compte && absDuJour_(sh, compte) >= ABS_MAX_PAR_JOUR) {
        const e = new Error('Déjà ' + ABS_MAX_PAR_JOUR + ' demandes d’absence aujourd’hui : voyez avec le bureau.'); e.refusDefinitif = true; throw e;
      }
      ligne = sh.getLastRow() + 1;
      if (sh.getMaxRows() < ligne) sh.insertRowsAfter(sh.getMaxRows(), 50);
      absEcrireTexte_(sh, ligne, COL_AB.numero, [id]);
      sh.getRange(ligne, COL_AB.recue).setValue(new Date(maintenant_()));
      absEcrireTexte_(sh, ligne, COL_AB.compte, contenu.concat([ABS_ETATS.attente]));
      // L'onglet « Absences » d'avant, sans le motif, les précisions ni l'imputation (écrit ici, une seule fois par demande)
      try {
        const ancien = feuille_(SHEET_ABSENCES, ['Horodatage', 'Demandeur', 'Date dépôt', 'Date absence', 'Durée', 'Imputation', 'Motif', 'Précisions', 'Email perso']);
        const l = ancien.getLastRow() + 1;
        if (ancien.getMaxRows() < l) ancien.insertRowsAfter(ancien.getMaxRows(), 50);
        ancien.getRange(l, 1).setValue(new Date(maintenant_()));
        absEcrireTexte_(ancien, l, 2, [brut.nom || '', brut.dateDepot || '', brut.dateAbsence || '', brut.duree || '', ABS_RESERVE, ABS_RESERVE, ABS_RESERVE, ''].map(cellule_));
      } catch (err) { console.error('Sheet absences:', err.message); }
    }
  } finally { verrou.releaseLock(); }

  // 2. Le PDF (avec le motif) : fabriqué une fois, joint au mail. Il n'est PAS rangé dans Drive.
  const htmlPDF = modele_absence(validerImages_(brut), esc_);
  const nomFichier = nomFichier_('Absence_' + String(brut.nom || '').replace(/ /g, '_') + '_' + String(brut.dateAbsence || '').replace(/\//g, '-') + '.pdf');
  const pdf = HtmlService.createHtmlOutput(htmlPDF).getAs('application/pdf').setName(nomFichier);

  // 3. Le mail à la direction, et à elle seule. S'il ne peut pas partir du tout, la demande reste dans le téléphone.
  let quota = 0;
  try { quota = MailApp.getRemainingDailyQuota(); } catch (e) {}
  if (quota < direction.length) absReessayer_('le quota de mails du jour est atteint');
  const limite = maintenant_() + ABS_LIEN_JOURS * 86400000;
  const m = absMailDirection_(brut, absLien_(id, limite, 'accepter'), absLien_(id, limite, 'refuser'), limite);
  let partis = 0, erreur = '';
  const envoyes = [];
  direction.forEach(adresse => {
    let brouillon = null;
    try {
      // Un brouillon envoyé aussitôt : Gmail rend LE message envoyé (son identifiant sert à le mettre à la corbeille, lui seul)
      brouillon = GmailApp.createDraft(adresse, m.sujet, m.texte, { htmlBody: m.html, attachments: [pdf.copyBlob().setName(nomFichier)], name: NOM_ENTREPRISE });
      const message = brouillon.send();
      brouillon = null;
      partis++; noter_('envoyé', adresse);
      try { envoyes.push(String(message.getId())); } catch (e) { envoyes.push(''); }
    } catch (err) {
      erreur = err.message; console.error('Mail à la direction échoué :', err.message);
      // le brouillon (qui contient le motif) ne reste jamais dans « Brouillons »
      if (brouillon) { try { brouillon.deleteDraft(); } catch (e) { console.error('Brouillon non supprimé :', e.message); } }
    }
  });
  if (!partis) absReessayer_('le mail à la direction n’a pas pu partir (' + erreur + ')');
  // Noté AUSSITÔT : à partir d'ici le poseur voit « En attente », et ce mail ne repartira jamais (même si le téléphone renvoie la demande)
  sh.getRange(ligne, COL_AB.direction).setNumberFormat('@').setValue('envoyé le ' + absQuand_(maintenant_()));
  // Le mail envoyé (avec le motif) sort de « Messages envoyés » : à la corbeille de Gmail, tout de suite si Gmail le trouve déjà,
  // sinon au passage de 10 minutes (la date limite du lien sert à recalculer sa signature, qui n'est jamais écrite dans le Sheet)
  sh.getRange(ligne, COL_AB.corbeille).setNumberFormat('@').setValue(ABS_CORBEILLE_A_FAIRE + maintenant_() + ' ' + envoyes.join(','));
  try { absCorbeille_(sh, ligne); } catch (err) { console.error('Corbeille Gmail :', err.message); }
  // Une adresse sur plusieurs a échoué : la direction est prévenue par l'autre ; Franck l'apprend, sans aucun détail de la demande
  if (partis < direction.length) alerte_('Une demande d’absence est partie à ' + partis + ' adresse(s) de la direction sur ' + direction.length + ' (' + erreur + '). Vérifier la ligne « ' + ABS_REGLAGE + ' » de l’onglet « ' + SHEET_REGLAGES + ' ».', 'absenceenvoi');
}
function absEcrireTexte_(sh, ligne, colonne, valeurs) { sh.getRange(ligne, colonne, 1, valeurs.length).setNumberFormat('@').setValues([valeurs]); }
// Combien de demandes ce compte a déjà faites aujourd'hui
function absDuJour_(sh, compte) {
  const n = sh.getLastRow() - 1;
  if (n < 1) return 0;
  const jour = t => Utilities.formatDate(new Date(t), 'Europe/Paris', 'yyyy-MM-dd'), aujourdhui = jour(maintenant_());
  return sh.getRange(2, 1, n, COL_AB.compte).getValues().filter(r => String(r[COL_AB.compte - 1]) === compte && absMs_(r[COL_AB.recue - 1]) && jour(absMs_(r[COL_AB.recue - 1])) === aujourdhui).length;
}
// « Le téléphone réessaiera » : la fiche reste dans la file du téléphone. Franck est prévenu (une alerte par jour au plus, sans
// aucun détail de la demande), sauf pour un simple « serveur occupé ».
function absReessayer_(raison, sansAlerte) {
  if (!sansAlerte) alerte_('Une demande d’absence n’a pas pu partir vers la direction (' + raison + '). Elle est gardée dans le téléphone du salarié et repartira toute seule ; '
    + 'si cela dure, vérifier le quota de mails du jour et la ligne « ' + ABS_REGLAGE + ' » de l’onglet « ' + SHEET_REGLAGES + ' ».', 'absenceenvoi');
  const e = new Error('Demande gardée dans le téléphone : ' + raison + '. Nouvel essai automatique.'); e.occupe = true; throw e;
}

// Le mail à la direction : texte brut (liens écrits en entier) et version mise en forme avec deux gros boutons, faits en
// tableau (la seule façon d'avoir de vrais boutons dans Outlook)
function absMailDirection_(brut, lienOui, lienNon, limite) {
  const nom = brut.nom || '?', jusquau = Utilities.formatDate(new Date(limite), 'Europe/Paris', 'dd/MM/yyyy');
  const lignes = [['Salarié', nom], ['Date', brut.dateAbsence || '?'], ['Durée', brut.duree || '?'], ['Heures imputées sur', brut.imputation || '—'],
    ['Motif', brut.motif || '?'], ['Précisions', brut.precisions || '—'], ['Demande déposée le', brut.dateDepot || '?']];
  const sujet = '[Loué App] Demande d\'absence — ' + nom + ' — ' + (brut.dateAbsence || '?');
  const texte = 'Bonjour,\n\nDemande d\'absence de ' + nom + '.\n\n' + lignes.slice(1).map(l => l[0] + ' : ' + l[1]).join('\n')
    + '\n\nPour ACCEPTER, ouvrez ce lien puis confirmez :\n' + lienOui + '\n\nPour REFUSER, ouvrez ce lien puis confirmez :\n' + lienNon
    + '\n\nLiens valables jusqu\'au ' + jusquau + ', pour une seule réponse. La demande signée est en pièce jointe.\n\nLoué App';
  const bouton = (lien, libelle, couleur) => '<td bgcolor="' + couleur + '" style="background:' + couleur + ';padding:16px 30px;border-radius:8px">'
    + '<a href="' + esc_(lien) + '" style="font-family:Arial,Helvetica,sans-serif;font-size:19px;font-weight:bold;color:#ffffff;text-decoration:none">' + libelle + '</a></td>';
  const html = '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#1A2B4A;line-height:1.5">'
    + '<p>Bonjour,</p><p>Demande d\'absence de <b>' + esc_(nom) + '</b>.</p>'
    + '<table cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 20px">'
    + lignes.slice(1).map(l => '<tr><td style="padding:3px 16px 3px 0;color:#555555;vertical-align:top">' + esc_(l[0]) + '</td><td style="padding:3px 0"><b>' + esc_(l[1]).replace(/\n/g, '<br>') + '</b></td></tr>').join('')
    + '</table>'
    + '<table cellpadding="0" cellspacing="0" border="0"><tr>' + bouton(lienOui, '✅ Accepter', '#1E7B34') + '<td width="18">&nbsp;</td>' + bouton(lienNon, '❌ Refuser', '#B3261E') + '</tr></table>'
    + '<p style="font-size:13px;color:#555555;margin-top:18px">Un clic ouvre une page qui rappelle la demande : vous y confirmez votre réponse. '
    + 'Liens valables jusqu\'au ' + jusquau + ', pour une seule réponse. La demande signée est en pièce jointe.</p>'
    + '<p style="font-size:12px;color:#777777">Si les boutons ne s\'affichent pas — Accepter : <a href="' + esc_(lienOui) + '">' + esc_(lienOui) + '</a><br>Refuser : <a href="' + esc_(lienNon) + '">' + esc_(lienNon) + '</a></p>'
    + '<p>Loué App</p></div>';
  return { sujet: sujet, texte: texte, html: html };
}

// ══════════════════════════════════════════════════════════
// LA DIRECTION RÉPOND (page absence-reponse.html — sans compte : c'est le lien signé qui fait foi)
// ══════════════════════════════════════════════════════════
const ABS_REFUS_LIEN = { ok: false, code: 'LIEN_INVALIDE', message: 'Ce lien n’est pas valable. Ouvrez-le depuis le mail de la demande.' };
function absResume_(r, expire) {
  const etat = String(r[COL_AB.etat - 1]);
  return { demandeur: String(r[COL_AB.demandeur - 1]), dateAbsence: String(r[COL_AB.texte - 1]), duree: String(r[COL_AB.duree - 1]),
    etat: etat, decideeLe: absQuand_(absMs_(r[COL_AB.decidee - 1])), expire: etat === ABS_ETATS.attente && !!expire };
}
// Rappelle la demande (qui, quelles dates, quelle durée) : jamais le motif. Ne modifie rien.
function absVoir_(corps) {
  const lien = absVerifierLien_(corps);
  if (!lien.ok) return ABS_REFUS_LIEN;
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_ABS_SUIVI), ligne = sh ? absChercher_(sh, lien.id) : 0;
  if (!ligne) return ABS_REFUS_LIEN;
  return { ok: true, code: 'OK', message: '', data: absResume_(sh.getRange(ligne, 1, 1, ABS_ENTETES.length).getValues()[0], lien.expire) };
}
// Enregistre la réponse. Usage unique : une demande déjà décidée ne change plus ; on redit seulement la réponse donnée.
function absDecider_(corps) {
  const lien = absVerifierLien_(corps);
  if (!lien.ok) return ABS_REFUS_LIEN;
  const choix = corps.choix === 'accepter' ? ABS_ETATS.acceptee : corps.choix === 'refuser' ? ABS_ETATS.refusee : '';
  if (!choix) return { ok: false, code: 'DONNEES_INVALIDES', message: 'Réponse inconnue.' };
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(10000)) return { ok: false, code: 'SERVEUR_OCCUPE', message: 'Le serveur est occupé : appuyez de nouveau dans un instant.' };
  let sh, ligne, r;
  try {
    sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_ABS_SUIVI);
    ligne = sh ? absChercher_(sh, lien.id) : 0;
    if (!ligne) return ABS_REFUS_LIEN;
    r = sh.getRange(ligne, 1, 1, ABS_ENTETES.length).getValues()[0];
    if (String(r[COL_AB.etat - 1]) !== ABS_ETATS.attente) return { ok: true, code: 'DEJA_DECIDE', message: 'Une réponse a déjà été donnée.', data: absResume_(r, false) };
    if (lien.expire) return { ok: false, code: 'LIEN_EXPIRE', message: 'Ce lien a expiré (' + ABS_LIEN_JOURS + ' jours). Le salarié doit refaire sa demande.', data: absResume_(r, true) };
    const quand = new Date(maintenant_());
    r[COL_AB.etat - 1] = choix; r[COL_AB.decidee - 1] = quand; r[COL_AB.mail - 1] = choix === ABS_ETATS.acceptee ? ABS_MAIL_A_ENVOYER : '';
    sh.getRange(ligne, COL_AB.etat, 1, 3).setValues([[choix, quand, r[COL_AB.mail - 1]]]);
    SpreadsheetApp.flush();
  } finally { verrou.releaseLock(); }
  // Acceptée : le conducteur est prévenu (hors du verrou ; s'il ne part pas, le passage de 10 minutes le renverra)
  if (choix === ABS_ETATS.acceptee) { try { absMailConducteur_(sh, ligne); } catch (err) { console.error('Mail au conducteur :', err.message); } }
  return { ok: true, code: 'OK', message: 'Réponse enregistrée.', data: absResume_(r, false) };
}

// ── Le mail au conducteur de travaux (pour information) : qui, quand, quelle durée, l'appellation du planning. JAMAIS le motif. ──
function absConducteurs_() {
  const vues = {}, liste = [];
  getContactsRaw().filter(r => String(r[5]).toUpperCase() === 'O').forEach(r => decouperAdresses_(r[2]).forEach(a => { if (!vues[a.toLowerCase()]) { vues[a.toLowerCase()] = true; liste.push(a); } }));
  if (!liste.length) decouperAdresses_(emailAdmin_()).forEach(a => liste.push(a));
  return liste;
}
// Rend true si le mail est parti (ou n'a plus à partir). Jamais deux fois : avant d'envoyer, la ligne est marquée « envoi en
// cours » sous le verrou ; un second passage qui arrive pendant l'envoi ne fait rien.
function absMailConducteur_(sh, ligne) {
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(5000)) return false;
  let r, a;
  try {
    r = sh.getRange(ligne, 1, 1, ABS_ENTETES.length).getValues()[0];
    const marque = String(r[COL_AB.mail - 1]), enCours = marque.indexOf(ABS_MAIL_EN_COURS) === 0;
    if (String(r[COL_AB.etat - 1]) !== ABS_ETATS.acceptee) return true;
    if (enCours && maintenant_() - (Number(marque.slice(ABS_MAIL_EN_COURS.length)) || 0) < 15 * 60000) return false;   // un autre passage l'envoie
    if (!enCours && marque !== ABS_MAIL_A_ENVOYER) return true;
    a = absConducteurs_();
    if (!a.length) { sh.getRange(ligne, COL_AB.mail).setValue('aucune adresse de conducteur'); return true; }
    let quota = 0;
    try { quota = MailApp.getRemainingDailyQuota(); } catch (e) {}
    if (quota < a.length) { if (enCours) sh.getRange(ligne, COL_AB.mail).setValue(ABS_MAIL_A_ENVOYER); return false; }
    sh.getRange(ligne, COL_AB.mail).setValue(ABS_MAIL_EN_COURS + maintenant_());
    SpreadsheetApp.flush();
  } finally { verrou.releaseLock(); }
  const nom = String(r[COL_AB.demandeur - 1]) || '?', quand = String(r[COL_AB.texte - 1]) || '?';
  try {
    GmailApp.sendEmail(a.join(', '), '[Loué App] Absence acceptée — ' + nom + ' — ' + quand,
      'Bonjour,\n\nLa direction a accepté une demande d\'absence.\n\nSalarié : ' + nom + '\nDate : ' + quand + '\nDurée : ' + (String(r[COL_AB.duree - 1]) || '?')
      + '\nDans le planning : ' + String(r[COL_AB.libelle - 1]) + '\n\nElle s\'inscrit toute seule dans le planning (dans la nuit, ou à la prochaine publication).\n\nLoué App',
      { name: NOM_ENTREPRISE });
  } catch (err) { sh.getRange(ligne, COL_AB.mail).setValue(ABS_MAIL_A_ENVOYER); throw err; }
  sh.getRange(ligne, COL_AB.mail).setValue('envoyé le ' + absQuand_(maintenant_()));
  return true;
}
// Toutes les 10 minutes (traiterComptes) : les mails au conducteur qui n'ont pas pu partir. Ne lève jamais d'erreur.
function absPassage_() {
  absEtatReglage_();
  try { absPassageCorbeille_(); } catch (e) { console.error('absPassageCorbeille_ :', e.message); }
  try {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_ABS_SUIVI);
    const n = sh ? sh.getLastRow() - 1 : 0;
    let restent = 0, partis = 0;
    if (n > 0) sh.getRange(2, COL_AB.mail, n, 1).getValues().forEach((l, i) => {
      if (String(l[0]) !== ABS_MAIL_A_ENVOYER && String(l[0]).indexOf(ABS_MAIL_EN_COURS) !== 0) return;
      let fait = false;
      if (partis < 5) { try { fait = absMailConducteur_(sh, i + 2); } catch (err) { console.error('absPassage_ :', err.message); } }
      if (fait) partis++; else restent++;
    });
    return partis + ' parti(s), ' + restent + ' en attente';
  } catch (e) { console.error('absPassage_ :', e.message); return 'erreur : ' + e.message; }
}

// ══════════════════════════════════════════════════════════
// LE POSEUR VOIT L'ÉTAT DE SES DEMANDES (action « absencesMiennes », avec son compte)
// ══════════════════════════════════════════════════════════
function absMiennes_(compte) {
  // direction : le réglage est allumé (la page cache alors le champ « e-mail personnel ») ; suivi : il y a quelque chose à
  // montrer (réglage allumé, ou demandes déjà faites avant qu'il soit retiré : leurs liens marchent encore)
  const direction = absReglage_().adresses.length > 0;
  const rep = demandes => ({ ok: true, code: 'OK', message: '', data: { suivi: direction || demandes.length > 0, direction: direction, demandes: demandes, jours: ABS_LIEN_JOURS } });
  if (!compte || !compte.id) return rep([]);
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_ABS_SUIVI), n = sh ? sh.getLastRow() - 1 : 0;
  if (n < 1) return rep([]);
  const moi = String(compte.id), limite = maintenant_() - ABS_LIEN_JOURS * 86400000;
  // Une demande dont le mail à la direction n'est pas encore parti n'est pas montrée : le téléphone l'affiche lui-même (« ⏳ »)
  const demandes = sh.getRange(2, 1, n, ABS_ENTETES.length).getValues().filter(r => String(r[COL_AB.compte - 1]) === moi && String(r[COL_AB.direction - 1])).map(r => {
    const recue = absMs_(r[COL_AB.recue - 1]);
    let etat = String(r[COL_AB.etat - 1]);
    if (etat === ABS_ETATS.attente && recue && recue < limite) etat = ABS_ETATS.sansReponse;      // le lien de la direction a expiré
    if ([ABS_ETATS.attente, ABS_ETATS.acceptee, ABS_ETATS.refusee, ABS_ETATS.sansReponse].indexOf(etat) < 0) etat = ABS_ETATS.attente;
    return { id: String(r[COL_AB.numero - 1]), recueLe: recue, dateAbsence: String(r[COL_AB.texte - 1]), duree: String(r[COL_AB.duree - 1]), etat: etat,
      decideeLe: absQuand_(absMs_(r[COL_AB.decidee - 1])) };
  });
  return rep(demandes.sort((a, b) => b.recueLe - a.recueLe).slice(0, 15));
}

// ══════════════════════════════════════════════════════════
// LE MAIL DE LA DIRECTION À LA CORBEILLE DE GMAIL (décision de Franck du 20/11/2026)
// ══════════════════════════════════════════════════════════
// Rend true quand il n'y a plus rien à faire pour cette ligne. Ne touche QUE les messages dont l'identifiant a été rendu par
// Gmail à l'envoi (colonne N) : jamais un mail reçu, jamais un autre mail. Garde un message qui est aussi dans la boîte de
// réception (adresse de la direction = celle du compte : le jeter le supprimerait de la boîte de la direction).
function absCorbeille_(sh, ligne) {
  const r = sh.getRange(ligne, 1, 1, ABS_ENTETES.length).getValues()[0];
  const marque = String(r[COL_AB.corbeille - 1]);
  if (marque.indexOf(ABS_CORBEILLE_A_FAIRE) !== 0) return true;
  const p = marque.slice(ABS_CORBEILLE_A_FAIRE.length).trim().split(' ');
  const envoye = Number(p[0]) || 0, ids = String(p[1] || '').split(',').filter(Boolean), id = String(r[COL_AB.numero - 1]);
  const quand = absQuand_(maintenant_());
  const ecrire = t => sh.getRange(ligne, COL_AB.corbeille).setNumberFormat('@').setValue(t);
  if (!envoye || !ids.length || ids.length !== String(p[1] || '').split(',').length) {
    ecrire('identifiant du mail inconnu : à supprimer à la main dans « Messages envoyés » (le ' + quand + ')');
    alerte_(absTexteCorbeille_(id), 'absencecorbeille');
    return true;
  }
  let jetes = 0, gardes = 0;
  const restent = [];
  ids.forEach(mid => {
    try {
      const m = GmailApp.getMessageById(mid);
      if (m.isInTrash()) { jetes++; return; }
      if (m.isInInbox()) { gardes++; return; }
      m.moveToTrash(); jetes++;
    } catch (err) { console.error('Corbeille Gmail :', err.message); restent.push(mid); }
  });
  if (!restent.length) {
    ecrire(jetes ? 'à la corbeille le ' + quand + (gardes ? ' (' + gardes + ' gardé(s) : aussi dans la boîte de réception du compte)' : '')
      : 'gardé : ce mail est aussi dans la boîte de réception du compte (le ' + quand + ')');
    return true;
  }
  // Pas (tout) fait : nouvel essai au passage suivant ; 24 h après l'envoi, on abandonne et Franck est prévenu (sans détail)
  if (maintenant_() - envoye > ABS_CORBEILLE_DELAI_MS) {
    ecrire('pas mis à la corbeille : à supprimer à la main dans « Messages envoyés » (le ' + quand + ')');
    alerte_(absTexteCorbeille_(id), 'absencecorbeille');
    return true;
  }
  if (restent.length !== ids.length) ecrire(ABS_CORBEILLE_A_FAIRE + envoye + ' ' + restent.join(','));
  return false;
}
function absTexteCorbeille_(id) {
  return 'Le mail envoyé à la direction pour une demande d’absence n’a pas pu être mis à la corbeille. Ouvrir Gmail avec le compte de Loué, '
    + '« Messages envoyés », et supprimer le mail « [Loué App] Demande d’absence — … » (numéro ' + id + ' dans l’onglet « ' + SHEET_ABS_SUIVI + ' »).';
}
// Toutes les 10 minutes : relit la colonne N (une lecture) ; au plus 10 lignes traitées par passage
function absPassageCorbeille_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_ABS_SUIVI), n = sh ? sh.getLastRow() - 1 : 0;
  if (n < 1 || sh.getLastColumn() < COL_AB.corbeille) return 'rien';
  let restent = 0, faits = 0;
  sh.getRange(2, COL_AB.corbeille, n, 1).getValues().forEach((l, i) => {
    if (String(l[0]).indexOf(ABS_CORBEILLE_A_FAIRE) !== 0) return;
    let fait = false;
    if (faits + restent < 10) { try { fait = absCorbeille_(sh, i + 2); } catch (err) { console.error('absPassageCorbeille_ :', err.message); } }
    if (fait) faits++; else restent++;
  });
  return faits + ' fait(s), ' + restent + ' en attente';
}

// ══════════════════════════════════════════════════════════
// INSTALLATION DU LOT 14 (une fonction par environnement ; relançable sans danger)
// ══════════════════════════════════════════════════════════
// La ligne « Adresses de la direction » de l'onglet « Réglages ». En PRODUCTION la case est laissée VIDE : Franck y écrit les
// vraies adresses lui-même avant d'allumer. Sur la copie TEST, elle reçoit l'adresse de Franck (celle des alertes), pour
// les essais : aucune adresse n'est jamais écrite dans le programme.
function etapesLot14_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return [{
    nom: 'Onglet « ' + SHEET_REGLAGES + ' » : ligne « ' + ABS_REGLAGE + ' »',
    fait: () => absReglage_().installe,
    action: () => {
      const sh = feuille_(SHEET_REGLAGES, REGLAGES_ENTETES);
      let test = false;
      try { test = environnementReel_().env === 'TEST'; } catch (e) {}
      const ligne = sh.getLastRow() + 1;
      sh.getRange(ligne, 1).setValue(ABS_REGLAGE);
      sh.getRange(ligne, 2).setNumberFormat('@').setValue(test ? String(emailAdmin_() || '') : '');
      sh.getRange(ligne, 3).setValue(absTexteReglage_(absReglage_()));
      let compte = '';
      try { compte = String(Session.getEffectiveUser().getEmail() || '').toLowerCase(); } catch (e) {}
      const memeAdresse = test && String(emailAdmin_() || '').toLowerCase() === compte;
      return !test ? 'ligne ajoutée, case VIDE : y écrire les adresses de la direction avant d’allumer'
        : 'ligne ajoutée, avec l’adresse de Franck (copie TEST : essais)' + (memeAdresse
          ? ' — ⚠ c’est l’adresse du compte lui-même : le mail serait gardé, la corbeille ne serait pas essayée. Ajouter dans la case, après une virgule, une autre adresse à Franck (Outlook)' : '');
    } }];
}
function installerLot14_(attendu) { return installer_('Lot 14', attendu, etapesLot14_()).texte; }
function installerLot14Test() { return installerLot14_('TEST'); }
function installerLot14Production() { return installerLot14_('PRODUCTION'); }

// ████ Planifies.gs ████
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
// LOT 12 (plan : lot 11.1d) — LES CHANTIERS DU PLANNING, MIS TOUT SEULS EN FAVORIS
//
// Règles de Franck (19/11/2026) : un chantier où un gars est planifié arrive tout seul dans « Mes chantiers » de son
// appli. Le planning ne donne AUCUN accès et ne retire jamais rien. Un favori retiré par le gars ne revient qu'après une
// coupure (une semaine publiée sans lui sur ce chantier, puis une nouvelle planification). Plafond : 4 favoris nouveaux
// au plus par gars et par semaine ; au-delà, rien n'est ajouté pour ce gars et Franck reçoit un mail.
//
//   - ÉTEINT tant que la propriété du script PLANNING_SHEET_ID n'existe pas (le Sheet « Planning Loué » est le lot 11.1) :
//     sans elle, ce fichier ne lit rien, n'écrit rien, et ne coûte rien ;
//   - SENS UNIQUE : le serveur de l'appli LIT le planning ; il n'y écrit jamais (une seule fonction l'ouvre : planifLire_,
//     et elle ne fait que lire ; un test le vérifie). Le planning n'écrit jamais dans le Sheet de l'appli ;
//   - ce qu'il lit : l'onglet « APPLI » du planning, tenu par le programme de publication du planning (compte de Loué) :
//     une ligne « SEMAINE » par semaine publiée, une ligne « PLANIFIE » par gars et par chantier de cette semaine ;
//   - il ne s'y fie pas : le compte doit exister et être actif dans l'onglet Utilisateurs, le numéro doit être celui d'UN
//     SEUL chantier non « Terminé » de l'onglet Chantiers (comparé en entier : « 90 » ne vaut pas pour « 901 ») ;
//   - ce qu'il écrit : l'onglet « Planifiés » du Sheet de l'appli (une ligne par gars et par chantier : début de la série,
//     dernière semaine planifiée), et en colonne H ce que Franck doit regarder (« à voir ») ;
//   - quand : toutes les 30 minutes au plus (dans le passage de 10 minutes qui existe déjà), en quelques secondes ; si le
//     planning n'a pas changé depuis la dernière lecture, une seule cellule est lue. Une fois par jour, tout est relu ;
//   - le téléphone reçoit, avec la liste des chantiers, « planifie : <lundi du début de la série> ». C'est lui qui tient
//     les étoiles (commun/favoris.js) : une série qu'il ne connaît pas encore met une étoile, une fois.
// Plan : docs/lot11-1-plan.md (chapitre 13) et docs/lot12-plan.md. Décisions : D12-… (DECISIONS.md).
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
const SHEET_PLANIFIES = 'Planifiés';
const PLANIF_ENTETES = ['Compte', 'N° du chantier', 'Chantier', 'Série commencée le (lundi)', 'Dernière semaine planifiée (lundi)', 'Mis à jour le',
  '', 'À voir (écrit par l’appli)'];
const COL_PL = { compte: 1, numero: 2, chantier: 3, debut: 4, derniere: 5, maj: 6, aVoir: 8 };
const PLANIF_PROP_ID = 'PLANNING_SHEET_ID';     // identifiant du Sheet « Planning Loué » (jamais dans le dépôt)
const PLANIF_PROP_ETAT = 'PLANIF_ETAT';         // { dernier, jour, marque, semaines: { lundi: publié le }, alertes: { compte|lundi: 1 } }
const PLANIF_ONGLET = 'APPLI';                  // l'onglet du planning lu par l'appli
const PLANIF_INTERVALLE_MS = 30 * 60 * 1000;    // une lecture du planning toutes les 30 minutes au plus
const PLANIF_PLAFOND = 4;                       // favoris nouveaux par gars et par semaine
const PLANIF_LIGNES_MAX = 3000;                 // lignes lues dans l'onglet du planning, au plus
// Semaines traitées : de la semaine passée à 4 semaines devant. Les semaines plus anciennes ne donnent plus de favori (à la mise
// en service, tout l'historique du planning ne tombe pas d'un coup dans les téléphones) ; elles servent encore à reconnaître
// une coupure.
const PLANIF_SEMAINES_AVANT = 1, PLANIF_SEMAINES_APRES = 4;
const PLANIF_VISIBLE_JOURS = 56;                // une série terminée depuis plus de 8 semaines n'est plus envoyée au téléphone
const PLANIF_A_VOIR_MAX = 100;

let PLANIFIES_LUS_ = null;   // onglet Planifiés lu une fois par requête (remis à zéro par routerV5_ et par traiterComptes)

// ── Dates : un lundi s'écrit « AAAA-MM-JJ » (comparable comme un texte, sans problème au passage d'année) ──
function planifIso_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime())) return Utilities.formatDate(v, 'Europe/Paris', 'yyyy-MM-dd');
  const t = String(v === undefined || v === null ? '' : v).trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : '';
}
function planifDecaler_(iso, jours) {
  const p = iso.split('-').map(Number);
  return new Date(Date.UTC(p[0], p[1] - 1, p[2] + jours)).toISOString().slice(0, 10);
}
function planifAujourdhui_() { return Utilities.formatDate(new Date(maintenant_()), 'Europe/Paris', 'yyyy-MM-dd'); }
function planifEnCours_(r) { return String(r[2] || '').trim() !== 'Terminé'; }

// ── L'état gardé d'un passage à l'autre ──
function planifEtat_() {
  let e = {};
  try { e = JSON.parse(PropertiesService.getScriptProperties().getProperty(PLANIF_PROP_ETAT) || '{}') || {}; } catch (x) { e = {}; }
  if (typeof e !== 'object' || Array.isArray(e)) e = {};
  if (!e.semaines || typeof e.semaines !== 'object') e.semaines = {};
  if (!e.alertes || typeof e.alertes !== 'object') e.alertes = {};
  return e;
}
function planifEcrireEtat_(e) {
  // On ne garde que les semaines et les alertes des 12 dernières semaines (la propriété reste petite)
  const limite = planifDecaler_(planifAujourdhui_(), -84);
  Object.keys(e.semaines).forEach(l => { if (l < limite) delete e.semaines[l]; });
  Object.keys(e.alertes).forEach(k => { if (String(k).split('|')[1] < limite) delete e.alertes[k]; });
  PropertiesService.getScriptProperties().setProperty(PLANIF_PROP_ETAT, JSON.stringify(e));
}

// ── LA SEULE FONCTION QUI OUVRE LE PLANNING. Elle ne fait que lire. ──
// Rend null si le planning n'a pas changé depuis « marqueConnue » (une seule cellule lue), sinon { marque, lignes }.
function planifLire_(id, marqueConnue) {
  const sh = SpreadsheetApp.openById(id).getSheetByName(PLANIF_ONGLET);
  if (!sh) throw new Error('onglet « ' + PLANIF_ONGLET + ' » absent du planning');
  const marque = String(sh.getRange(1, 8).getValue());           // H1 : changée par le planning à chaque publication
  if (marque && marqueConnue && marque === marqueConnue) return null;
  const n = Math.min(PLANIF_LIGNES_MAX, sh.getLastRow() - 1);
  return { marque: marque, lignes: n > 0 ? sh.getRange(2, 1, n, 5).getValues() : [] };
}

// ── Le passage (appelé par traiterComptes toutes les 10 minutes, APRÈS qu'il a rendu son verrou). Ne lève jamais d'erreur. ──
function planifPassage_() {
  try {
    const id = PropertiesService.getScriptProperties().getProperty(PLANIF_PROP_ID);
    if (!id) return 'éteint';
    const tropTot = (e, m) => !!e.dernier && m >= e.dernier && m - e.dernier < PLANIF_INTERVALLE_MS;
    if (tropTot(planifEtat_(), maintenant_())) return 'trop tôt';   // regard rapide, sans verrou
    const verrou = LockService.getScriptLock();
    if (!verrou.tryLock(5000)) return 'occupé';
    try {
      // L'état est RELU sous le verrou : deux passages rapprochés (minuterie, et case cochée dans le Sheet) ne traitent
      // jamais deux fois la même chose, et n'envoient jamais le mail d'alerte en double
      const etat = planifEtat_(), m = maintenant_();
      if (tropTot(etat, m)) return 'trop tôt';
      return planifTraiter_(String(id), etat, m);
    } finally { verrou.releaseLock(); }
  } catch (e) { console.error('planifPassage_ :', e.message); return 'erreur : ' + e.message; }
}

function planifTraiter_(id, etat, m) {
  const aujourdhui = planifAujourdhui_();
  const force = etat.jour !== aujourdhui;                         // une fois par jour : tout est relu, même si rien n'a changé
  etat.dernier = m;
  let lu;
  try { lu = planifLire_(id, force ? '' : etat.marque); }
  catch (e) { planifEcrireEtat_(etat); console.error('planifLire_ :', e.message); return 'planning illisible : ' + e.message; }
  if (!lu) { planifEcrireEtat_(etat); return 'inchangé'; }
  // À partir d'ici, une panne (Sheet de l'appli indisponible) ne doit pas faire relire le planning toutes les 10 minutes :
  // l'heure de ce passage est enregistrée tout de suite ; ce qui a été lu (semaines, marque) ne l'est qu'une fois TOUT écrit.
  planifEcrireEtat_(etat);

  // 1. Ce que dit le planning : semaines publiées, et qui est planifié où
  const publiees = {}, planifs = {};
  lu.lignes.forEach(r => {
    const sorte = String(r[0] || '').trim().toUpperCase(), lundi = planifIso_(r[1]);
    if (!lundi) return;
    // « Publié le » : seulement comparé à lui-même d'une lecture à l'autre (une date de Sheets est prise à la milliseconde)
    if (sorte === 'SEMAINE') {
      publiees[lundi] = Object.prototype.toString.call(r[4]) === '[object Date]' ? String(r[4].getTime()) : String(r[4] === undefined || r[4] === null ? '' : r[4]);
      return;
    }
    if (sorte !== 'PLANIFIE') return;
    const compte = normaliserId_(r[2]), numero = crCleNumero_(r[3]);
    if (!compte || !numero) return;
    planifs[lundi] = planifs[lundi] || {};
    planifs[lundi][compte] = planifs[lundi][compte] || {};
    planifs[lundi][compte][numero] = true;
  });
  const debutFenetre = planifDecaler_(aujourdhui, -7 * PLANIF_SEMAINES_AVANT - 6), finFenetre = planifDecaler_(aujourdhui, 7 * PLANIF_SEMAINES_APRES);
  const aTraiter = Object.keys(publiees).filter(l => l >= debutFenetre && l <= finFenetre && (force || etat.semaines[l] !== publiees[l])).sort();
  // Toutes les semaines publiées connues (déjà lues, ou dans le planning) : elles servent à reconnaître une coupure
  const connues = {};
  Object.keys(etat.semaines).forEach(l => { connues[l] = true; });
  Object.keys(publiees).forEach(l => { connues[l] = true; });
  const coupure = (derniere, lundi) => Object.keys(connues).some(x => x > derniere && x < lundi);

  // 2. Ce que le bureau sait : chantiers (un numéro = un seul chantier NON TERMINÉ) et comptes actifs
  const parNumero = {};
  lignesChantiers_().forEach(r => { const n = crCleNumero_(r.length > 4 ? r[4] : ''); if (n && planifEnCours_(r)) (parNumero[n] = parNumero[n] || []).push(r); });
  const chantierDe = n => { const l = parNumero[n]; return l && l.length === 1 ? String(l[0][0]).trim() : ''; };
  UTILISATEURS_ = null;
  const u = utilisateurs_();

  // 3. L'onglet Planifiés tel qu'il est
  const sh = feuille_(SHEET_PLANIFIES, PLANIF_ENTETES);
  const derniereLigne = sh.getLastRow();
  const existantes = derniereLigne > 1 ? sh.getRange(2, 1, derniereLigne - 1, COL_PL.derniere).getValues() : [];
  const entrees = {};
  let derniereSerie = 1;                                           // dernière ligne qui porte une série (la colonne H, « à voir », ne compte pas)
  existantes.forEach((r, i) => {
    const compte = normaliserId_(r[COL_PL.compte - 1]), numero = crCleNumero_(r[COL_PL.numero - 1]);
    if (String(r[COL_PL.compte - 1] || '').trim() !== '' || String(r[COL_PL.numero - 1] || '').trim() !== '') derniereSerie = i + 2;
    if (compte && numero) entrees[compte + '|' + numero] = { ligne: i + 2, debut: planifIso_(r[COL_PL.debut - 1]), derniere: planifIso_(r[COL_PL.derniere - 1]) };
  });

  // 4. Semaine par semaine, de la plus ancienne à la plus récente
  const aVoir = [], modifiees = {}, nouvelles = [], depassements = [], semainesLues = {};
  const voir = t => { if (aVoir.indexOf(t) < 0 && aVoir.length < PLANIF_A_VOIR_MAX) aVoir.push(t); };
  aTraiter.forEach(lundi => {
    const comptes = planifs[lundi] || {};
    Object.keys(comptes).sort().forEach(compte => {
      if (!compteUtilisable_(u, compte)) { voir('Semaine du ' + lundi + ' : le compte « ' + compte + ' » est inconnu ou inactif dans l’onglet Utilisateurs (ignoré)'); return; }
      const nouveaux = [];
      Object.keys(comptes[compte]).sort().forEach(numero => {
        if (!chantierDe(numero)) { voir('Semaine du ' + lundi + ' : le numéro « ' + numero + ' » n’est pas celui d’un seul chantier en cours (ignoré)'); return; }
        const cle = compte + '|' + numero, e = entrees[cle];
        if (!e || !e.derniere) { nouveaux.push(numero); return; }
        if (lundi <= e.derniere) return;                             // semaine déjà comptée
        if (coupure(e.derniere, lundi)) { nouveaux.push(numero); return; }
        e.derniere = lundi; modifiees[cle] = true;                   // la série continue
      });
      if (nouveaux.length > PLANIF_PLAFOND) {
        // Trop de chantiers nouveaux d'un coup (collage raté, mauvaise ligne) : rien n'est ajouté pour ce gars cette semaine-là
        voir('Semaine du ' + lundi + ' : ' + nouveaux.length + ' chantiers nouveaux pour « ' + compte + ' » (plus de ' + PLANIF_PLAFOND + ') : aucun n’est ajouté');
        if (!etat.alertes[compte + '|' + lundi]) depassements.push({ marque: compte + '|' + lundi, nom: u.parId[compte].nom || compte, lundi: lundi, nombre: nouveaux.length });
        return;
      }
      nouveaux.forEach(numero => {
        const cle = compte + '|' + numero;
        if (entrees[cle]) { entrees[cle].debut = lundi; entrees[cle].derniere = lundi; modifiees[cle] = true; }
        else { entrees[cle] = { ligne: 0, debut: lundi, derniere: lundi }; nouvelles.push(cle); }
      });
    });
    semainesLues[lundi] = publiees[lundi];
  });

  // 5. Écritures : les lignes changées, les lignes nouvelles (à la suite des séries, sans trou), la liste « à voir »
  const quand = new Date(m);
  Object.keys(modifiees).forEach(cle => {
    const e = entrees[cle];
    if (!e.ligne) return;                                            // créée pendant ce passage : écrite avec les nouvelles
    sh.getRange(e.ligne, COL_PL.debut, 1, 2).setNumberFormat('@');
    sh.getRange(e.ligne, COL_PL.debut, 1, 3).setValues([[e.debut, e.derniere, quand]]);
  });
  if (nouvelles.length) {
    const premiere = derniereSerie + 1, besoin = premiere + nouvelles.length - 1;
    if (sh.getMaxRows() < besoin) sh.insertRowsAfter(sh.getMaxRows(), besoin - sh.getMaxRows());
    sh.getRange(premiere, COL_PL.compte, nouvelles.length, COL_PL.derniere).setNumberFormat('@');
    sh.getRange(premiere, COL_PL.compte, nouvelles.length, COL_PL.maj).setValues(nouvelles.map(cle => {
      const p = cle.split('|'), e = entrees[cle];
      return [p[0], p[1], chantierDe(p[1]), e.debut, e.derniere, quand].map(cellule_);
    }));
  }
  const hauteur = Math.max(1, sh.getLastRow() - 1, PLANIF_A_VOIR_MAX);
  if (sh.getMaxRows() < hauteur + 1) sh.insertRowsAfter(sh.getMaxRows(), hauteur + 1 - sh.getMaxRows());
  sh.getRange(2, COL_PL.aVoir, hauteur, 1).clearContent();
  if (aVoir.length) sh.getRange(2, COL_PL.aVoir, aVoir.length, 1).setValues(aVoir.map(t => [cellule_(t)]));

  // 6. Tout est écrit : UN SEUL mail d'alerte pour tous les dépassements de ce passage (jamais un mail par gars et par
  //    semaine d'un coup : un collage raté viderait le quota de mails de la journée), puis l'état
  if (depassements.length && planifAlerter_(depassements)) depassements.forEach(d => { etat.alertes[d.marque] = 1; });
  Object.keys(semainesLues).forEach(l => { etat.semaines[l] = semainesLues[l]; });
  etat.marque = lu.marque; etat.jour = aujourdhui;
  planifEcrireEtat_(etat);
  PLANIFIES_LUS_ = null;
  return 'lu : ' + aTraiter.length + ' semaine(s), ' + nouvelles.length + ' nouvelle(s) série(s), ' + Object.keys(modifiees).length + ' prolongée(s)';
}

// Le mail d'alerte du plafond, à Franck seul : un seul mail, qui liste les dépassements (20 lignes au plus ; le reste est en
// colonne H). Rend vrai s'il est parti (sinon il sera retenté au prochain passage complet).
function planifAlerter_(depassements) {
  try {
    if (MailApp.getRemainingDailyQuota() < 1) return false;
    const lignes = depassements.slice(0, 20).map(d => '- semaine du ' + d.lundi.split('-').reverse().join('/') + ' : ' + d.nom + ', ' + d.nombre + ' chantiers nouveaux');
    const sujet = depassements.length === 1 ? '[Loué App] Planning : trop de chantiers nouveaux pour ' + depassements[0].nom
      : '[Loué App] Planning : trop de chantiers nouveaux (' + depassements.length + ' cas)';
    GmailApp.sendEmail(emailAdmin_(), sujet,
      'Dans le planning, ces personnes sont planifiées sur plus de ' + PLANIF_PLAFOND + ' chantiers nouveaux pour elles dans la même semaine :\n\n'
      + lignes.join('\n') + (depassements.length > 20 ? '\n… et ' + (depassements.length - 20) + ' autre(s)' : '') + '\n\n'
      + 'Aucun de ces chantiers n’a été ajouté à leur « Mes chantiers » pour ces semaines-là (collage raté ? mauvaise ligne ?).\n'
      + 'S’il s’agit d’une erreur : corrige le planning et publie-le de nouveau. Sinon : chacun peut mettre lui-même ses étoiles dans l’appli (« Tous les chantiers »).\n'
      + 'Ce mail n’est envoyé qu’une fois par personne et par semaine. Le détail est en colonne H de l’onglet « ' + SHEET_PLANIFIES + ' ».\n\nLoué App',
      { name: NOM_ENTREPRISE });
    return true;
  } catch (e) { console.error('planifAlerter_ :', e.message); return false; }
}

// ── Pour le téléphone : les séries du compte, { numéro du chantier : lundi du début de la série } ──
// Éteint (pas de propriété) ou onglet absent : {} sans rien lire de plus.
function planifiesDuCompte_(id) {
  try {
    if (PLANIFIES_LUS_ === null) {
      PLANIFIES_LUS_ = [];
      if (PropertiesService.getScriptProperties().getProperty(PLANIF_PROP_ID)) {
        const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_PLANIFIES);
        if (sh && sh.getLastRow() > 1) PLANIFIES_LUS_ = sh.getRange(2, 1, sh.getLastRow() - 1, COL_PL.derniere).getValues();
      }
    }
    const limite = planifDecaler_(planifAujourdhui_(), -PLANIF_VISIBLE_JOURS), res = {};
    PLANIFIES_LUS_.forEach(r => {
      if (normaliserId_(r[COL_PL.compte - 1]) !== id) return;
      const numero = crCleNumero_(r[COL_PL.numero - 1]), debut = planifIso_(r[COL_PL.debut - 1]), derniere = planifIso_(r[COL_PL.derniere - 1]);
      if (numero && debut && derniere >= limite) res[numero] = debut;
    });
    return res;
  } catch (e) { console.error('planifiesDuCompte_ :', e.message); return {}; }
}
// Ajoute « planifie » aux chantiers rendus à un compte (objets de chantierObjet_) : au seul chantier NON TERMINÉ qui porte ce
// numéro. Un numéro porté par deux chantiers en cours ne désigne personne : rien n'est ajouté.
function planifMarquer_(compte, chantiers) {
  if (!compte || !compte.id || !chantiers.length) return chantiers;
  const series = planifiesDuCompte_(compte.id);
  if (!Object.keys(series).length) return chantiers;
  const enCours = c => String(c.statut || '').trim() !== 'Terminé';
  const vus = {};
  chantiers.forEach(c => { const n = crCleNumero_(c.numero); if (n && enCours(c)) vus[n] = (vus[n] || 0) + 1; });
  chantiers.forEach(c => { const n = crCleNumero_(c.numero); if (n && enCours(c) && vus[n] === 1 && series[n]) c.planifie = series[n]; });
  return chantiers;
}

// ── Installation (lot 12) : l'onglet Planifiés est créé par le premier passage ; rien à installer tant que le planning n'existe pas ──

// ████ Series.gs ████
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

// ████ SeriesSkill.gs ████
// ══════════════════════════════════════════════════════════
// SÉRIES D'ATELIER — un numéro demandé par un skill du PC (action « serieSkill ») — contrat : docs/contrat-series.md
//
// ÉTEINT PAR DÉFAUT. Tant que la propriété du script SERIES_CLE_SKILL n'existe pas, cette action répond « pas en service »,
// quoi qu'on lui envoie. C'est Franck qui l'allume (genererCleSkill) et qui l'éteint (eteindreCleSkill), dans l'éditeur.
//
// CE QUE ÇA FAIT : la même chose que l'écran « Nouvelle série » d'un conducteur (un chantier, un type, une semaine → un numéro),
// demandée par le programme outils/serie_skill.py du PC de Franck, sans compte de l'appli. Aucun mail, aucun PDF, aucun fichier.
//
// LES GARDE-FOUS
//   - la clé : 48 caractères tirés au hasard, montrés par genererCleSkill dans le journal d'exécution (il reste lisible quelques
//     jours dans « Exécutions » de l'éditeur, pour le compte Google de l'appli seulement). Le serveur n'en garde qu'une empreinte
//     (signée avec la clé secrète du serveur) : lire les propriétés du script ne donne pas la clé. Changer la clé secrète du
//     serveur (changerCle) éteint la demande par un skill ;
//   - une clé fausse reçoit la MÊME réponse que « pas en service » (on ne sait pas, de l'extérieur, si c'est allumé) ; la
//     première de la journée est notée au Journal et Franck reçoit un mail (un par jour au plus) ;
//   - le chantier doit être écrit comme dans l'onglet Chantiers, le type doit être dans la liste, la semaine s'écrit AAAA-Sxx ;
//   - un repère est obligatoire (c'est lui qui distingue deux séries du même chantier, du même type et de la même semaine) ;
//   - SKILL_MAX_PAR_JOUR numéros par jour au plus (compté sous le verrou, dans serInscrire_) ;
//   - la même demande (même identifiant) rend le même numéro : relancer ne crée pas de doublon. Si cette série a été ANNULÉE
//     entre-temps, la demande est refusée (jamais un numéro annulé rendu comme bon) ;
//   - la réponse donne les « voisines » : les autres séries non annulées du même chantier, du même type et de la même semaine.
// ══════════════════════════════════════════════════════════
const SKILL_PROP = 'SERIES_CLE_SKILL';
const SKILL_MAX_PAR_JOUR = 30;
const SKILL_PROP_REFUS = 'SKILL_CLE_REFUSEE';   // le dernier jour où une clé fausse a été notée (une seule propriété, réécrite)
const SKILL_COMPTE = '(skill)';             // « Demandée par » du journal des séries ; les parenthèses : jamais l'identifiant d'un compte
const SKILL_AUTEUR = 'Skill du PC';
const SKILL_REFUS = { ok: false, code: 'INDISPONIBLE', message: 'La demande de numéro par un skill n’est pas en service.' };

function skillEmpreinte_(cle) { return signer_('serieSkill|' + String(cle)); }
function skillAllume_() { return !!String(propriete_(SKILL_PROP) || '').trim(); }

// Une clé fausse alors que c'est allumé : la première de la journée est notée et signalée, les suivantes ne font rien
// (pas de ligne par essai : quelqu'un qui insiste ne remplit pas le Journal). Le jour est écrit AVANT la ligne et le mail.
function skillCleRefusee_() {
  try {
    const props = PropertiesService.getScriptProperties(), jour = jour_();
    if (props.getProperty(SKILL_PROP_REFUS) === jour) return;
    props.setProperty(SKILL_PROP_REFUS, jour);
    journal_({ fiche: 'Série (skill)' }, '', 'refusé', 'Demande de numéro de série par un skill : clé refusée');
    alerte_('Une demande de numéro de série « par un skill » est arrivée avec une clé fausse.\n\n'
      + 'Si c’est toi (fichier _prive/serie-skill.json mal recopié) : lance eteindreCleSkill puis genererCleSkill, et recopie la nouvelle clé.\n'
      + 'Si ce n’est pas toi : rien n’a été créé. Pour fermer cette porte, lance eteindreCleSkill dans l’éditeur Apps Script.', 'serieskill');
  } catch (err) { console.error('skillCleRefusee_ :', err && err.message); }
}

// Le nom du chantier tel qu'il est écrit dans l'onglet Chantiers ('' s'il n'y est pas) ; majuscules et espaces en trop ignorés
function skillChantier_(texte) {
  const net = v => String(v === null || v === undefined ? '' : v).replace(/\s+/g, ' ').trim();
  const voulu = net(texte).toLowerCase();
  if (!voulu) return '';
  const lignes = lignesChantiers_();
  for (let i = 0; i < lignes.length; i++) if (net(lignes[i][0]).toLowerCase() === voulu) return net(lignes[i][0]).slice(0, 120);
  return '';
}

function serSkill_(corps) {
  const refus = (code, message) => ({ ok: false, code: code, message: message });
  const attendue = String(propriete_(SKILL_PROP) || '').trim();
  if (!attendue) return SKILL_REFUS;
  const cle = String(corps.cle === null || corps.cle === undefined ? '' : corps.cle);
  let bonne = false;
  // (une panne ici — clé secrète du serveur absente — rend la même réponse que « pas en service » : rien ne dit « allumé »)
  try { bonne = /^[0-9a-f]{48}$/.test(cle) && egaux_(skillEmpreinte_(cle), attendue); } catch (err) { console.error('serSkill_ :', err && err.message); return SKILL_REFUS; }
  if (!bonne) { skillCleRefusee_(); return SKILL_REFUS; }
  if (!seriesAllume_()) return refus('INDISPONIBLE', 'Les séries d’atelier ne sont pas en service.');
  const id = String(corps.id || '');
  if (!/^sk-[0-9a-f]{40}$/.test(id)) return refus('DONNEES_INVALIDES', 'Demande illisible (identifiant).');
  const chantier = skillChantier_(corps.chantier), type = serTypeConnu_(corps.type);
  if (!chantier) return refus('CHANTIER_INCONNU', 'Chantier inconnu : il doit être écrit exactement comme dans l’appli (onglet Chantiers).');
  if (!type) return refus('TYPE_INCONNU', 'Type de série inconnu : il doit être pris dans la liste de l’écran « Nouvelle série ».');
  if (!serLundiDeCode_(corps.semaine)) return refus('DONNEES_INVALIDES', 'La semaine souhaitée s’écrit AAAA-Sxx (exemple : 2027-S05).');
  const semaine = String(corps.semaine).trim();
  const repere = String(corps.repere === null || corps.repere === undefined ? '' : corps.repere).replace(/\s+/g, ' ').trim().slice(0, 80);
  if (!repere) return refus('DONNEES_INVALIDES', 'Il faut un repère (bâtiment, niveau…) : c’est lui qui distingue deux séries du même chantier.');
  let r;
  try {
    r = serInscrire_(id, { chantier: chantier, type: type, semaine: semaine, demandeePar: SKILL_COMPTE, auteur: SKILL_AUTEUR,
      resume: 'Série demandée par un skill — ' + repere, precision: repere, heuresFiche: corps.heures, quantites: corps.quantites, maxParJour: SKILL_MAX_PAR_JOUR }, 'bureau');
  } catch (err) {
    if (err && err.plafond) return refus('PLAFOND', 'Déjà ' + SKILL_MAX_PAR_JOUR + ' séries demandées par un skill aujourd’hui : la suite demain, ou par l’écran « Nouvelle série ».');
    if (err && err.occupe) return refus('SERVEUR_OCCUPE', 'Serveur occupé : relance dans un instant (pas de doublon).');
    throw err;
  }
  const s = r.serie;
  if (!r.nouveau) {
    // Une demande déjà servie : le même numéro, SAUF si la série n'est plus bonne (annulée) ou si l'identifiant est celui d'autre chose
    if (s.demandeePar !== SKILL_COMPTE || s.chantier !== chantier || s.type !== type) return refus('DONNEES_INVALIDES', 'Demande illisible (identifiant déjà pris).');
    if (s.etat !== SER_ETAT.validee) return refus('SERIE_ANNULEE', 'La série ' + s.numero + ' de cette demande a été annulée dans l’appli. Pour en créer une nouvelle, change le repère.');
  }
  let registre = true;
  try { serRegistreSynchroniser_(id); } catch (err) { registre = false; console.error('Registre des séries :', err.message); }
  // Les autres séries non annulées du même chantier, du même type et de la même semaine (un doublon possible : à montrer à Franck)
  let voisines = [];
  try {
    voisines = serLignes_(serJournal_()).map((l, i) => serObjet_(l, i + 2))
      .filter(x => x.ref !== id && x.etat === SER_ETAT.validee && x.chantier === s.chantier && x.type === s.type && x.semaine === s.semaine && x.numero)
      .map(x => x.numero).slice(-10);
  } catch (err) { console.error('serSkill_, voisines :', err && err.message); }
  return { ok: true, code: 'OK', message: 'Série ' + s.numero, data: { numero: s.numero, chantier: s.chantier, type: s.type, semaine: s.semaine,
    registre: registre, deja: !r.nouveau, voisines: voisines } };
}

// ── À LANCER À LA MAIN dans l'éditeur Apps Script ──
// Allume la demande par un skill et montre la clé dans le journal d'exécution. Refuse s'il existe déjà une clé (elle ne serait plus
// bonne sur le PC) : pour en changer, eteindreCleSkill d'abord.
function genererCleSkill() {
  const props = PropertiesService.getScriptProperties();
  if (String(props.getProperty(SKILL_PROP) || '').trim()) {
    const m = 'Refusé : une clé existe déjà (la demande par un skill est allumée). Pour en changer : lancer eteindreCleSkill, puis de nouveau genererCleSkill.';
    Logger.log(m); return m;
  }
  const cle = aleatoire_(48);
  props.setProperty(SKILL_PROP, skillEmpreinte_(cle));
  const texte = 'Demande de numéro de série par un skill : ALLUMÉE sur ce serveur (' + environnementReel_().env + ').\n'
    + 'La clé (à recopier dans le fichier _prive/serie-skill.json du PC, et nulle part ailleurs) :\n' + cle + '\n'
    + 'Elle n’est pas gardée par le serveur ; ce journal d’exécution, lui, reste lisible quelques jours dans « Exécutions ».\n'
    + 'Pour éteindre : lancer eteindreCleSkill.';
  Logger.log(texte);
  return texte;
}
function eteindreCleSkill() {
  PropertiesService.getScriptProperties().deleteProperty(SKILL_PROP);
  const texte = 'Demande de numéro de série par un skill : ÉTEINTE (la clé ne marche plus).';
  Logger.log(texte);
  return texte;
}
// Une ligne pour verifierConfig (la clé n'est jamais affichée)
function verifierSkill_() {
  try {
    const refusee = String(propriete_(SKILL_PROP_REFUS) || '');
    return '➖ Numéro de série demandé par un skill : ' + (skillAllume_() ? 'ALLUMÉ (une clé existe ; eteindreCleSkill pour éteindre)' : 'éteint (genererCleSkill pour allumer)')
      + (refusee ? ' ; dernière clé fausse reçue le ' + refusee : '');
  }
  catch (e) { return '❌ Numéro de série demandé par un skill : contrôle impossible (' + String(e && e.message).slice(0, 200) + ')'; }
}

// ████ Atelier.gs ████
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
// LOT 17 — LA VUE « ATELIER » D'UN CHANTIER (action « atelier ») : LECTURE SEULE, pour les poseurs
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
// Les séries d'atelier du chantier, lues dans le registre (onglet SÉRIES du planning, ouvert par serRegistreOuvrir_ de
// Series.gs : la seule fonction qui ouvre le planning). RIEN n'est écrit, nulle part.
// Ne rend QUE : numéro, type, état, semaines prévues, date « faite le ». JAMAIS l'opérateur, le temps, un montant, le demandeur.
// Même contrôle d'accès que le carnet du chantier. Réglage des séries éteint : refusé.
// Plan : docs/lot17-plan.md. Aucun nom réel ni identifiant ici : le dépôt est public.
const SER_ATELIER_JOURS = 30;                // une série faite reste visible 30 jours après « Faite le »
const SER_ATELIER_MAX = 200;
const SER_ATELIER_SEMAINES = 4;              // semaines prévues rendues par série (les prochaines)
const SER_ATELIER_ETATS = { aFaire: 'à faire', planifiee: 'planifiée', enCours: 'en cours', prete: 'prête à charger' };

// Les clés sous lesquelles un chantier peut être écrit dans le registre (tapé à la main, collé…) : son nom, « numéro nom »,
// « nom numéro », et son numéro seul. UNE CLÉ N'EST GARDÉE QUE SI ELLE NE PEUT DÉSIGNER QU'UN SEUL CHANTIER (relecture du
// 09/12/2026) : dans le doute, la série n'est montrée à personne plutôt qu'aux gars d'un autre chantier.
//   - deux chantiers dont les noms ne diffèrent que par un accent, un tiret ou une ponctuation (« CLOS ST-JEAN », « Clos St Jean ») :
//     aucune clé, la vue reste vide pour les deux ;
//   - une clé composée (« 2 DUPONT », « DUPONT 2 ») n'est pas gardée si un autre chantier porte ce nom, ou la même clé composée ;
//   - le numéro seul : seulement si aucun autre chantier n'a ce numéro, ni ce nom.
function serClesChantier_(chantier) {
  const nom = serCle_(chantier), cles = {};
  if (!nom) return cles;
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_CHANTIERS);
  const tous = (sh ? sh.getDataRange().getValues().slice(1) : []).map(r => ({ nom: serCle_(r[0]), numero: serCle_(r[4]) })).filter(x => x.nom);
  const memes = tous.filter(x => x.nom === nom);
  if (memes.length !== 1) return cles;                 // inconnu, ou deux chantiers écrits presque pareil : rien n'est montré
  cles[nom] = true;
  const numero = memes[0].numero;
  if (!numero) return cles;
  const noms = {}, composees = {};
  tous.forEach(x => {
    noms[x.nom] = true;
    if (x.numero) [x.numero + ' ' + x.nom, x.nom + ' ' + x.numero].forEach(k => { composees[k] = (composees[k] || 0) + 1; });
  });
  [numero + ' ' + nom, nom + ' ' + numero].forEach(k => { if (!noms[k] && composees[k] === 1) cles[k] = true; });
  if (tous.filter(x => x.numero === numero).length === 1 && !noms[numero] && !composees[numero]) cles[numero] = true;
  return cles;
}
// Une date du registre (une vraie date, « 03/12/2026 » ou « 2026-12-03 ») → « AAAA-MM-JJ », ou ''
function serDateRegistre_(v) {
  if (serMs_(v)) return Utilities.formatDate(new Date(serMs_(v)), 'Europe/Paris', 'yyyy-MM-dd');
  const x = String(v === null || v === undefined ? '' : v).trim();
  let m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(x);
  if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  m = /^(\d{4})-(\d{2})-(\d{2})/.exec(x);
  return m ? m[1] + '-' + m[2] + '-' + m[3] : '';
}
// lignes : les lignes de SÉRIES (sans les titres) ; cles : serClesChantier_ ; aujourdhui : « AAAA-MM-JJ ». Fonction pure.
function serAtelierSeries_(lignes, cles, aujourdhui) {
  const E = SER_ATELIER_ETATS, ordre = [E.prete, E.enCours, E.planifiee, E.aFaire];
  const semaineIci = serCodeSemaine_(aujourdhui), limite = serDecaler_(aujourdhui, -SER_ATELIER_JOURS);
  const cel = (r, c) => (r[c - 1] === null || r[c - 1] === undefined ? '' : r[c - 1]);
  const series = [];
  (lignes || []).forEach(r => {
    const numero = String(cel(r, SER_C.numero)).trim();
    if (!numero || !cles[serCle_(cel(r, SER_C.chantier))]) return;
    const lu = serCle_(cel(r, SER_C.etat));
    const etat = lu === 'a planifier' ? E.aFaire : lu === 'planifiee' ? E.planifiee : lu === 'en cours' ? E.enCours : lu === 'faite' ? E.prete : '';
    if (!etat) return;   // « à valider », « annulée », un état inconnu : pas montré
    let faiteLe = '', semaines = [];
    if (etat === E.prete) {
      faiteLe = serDateRegistre_(cel(r, SER_C.faiteLe));
      if (faiteLe && faiteLe < limite) return;   // faite depuis plus de 30 jours
    } else if (etat !== E.aFaire) {
      semaines = String(cel(r, SER_C.semaines)).split('|').map(x => x.trim()).filter(x => /^\d{4}-S\d{2}$/.test(x) && x >= semaineIci).sort().slice(0, SER_ATELIER_SEMAINES);
    }
    series.push({ numero: numero.slice(0, 20), type: String(cel(r, SER_C.type)).trim().slice(0, 80), etat: etat, semaines: semaines,
      faiteLe: faiteLe ? faiteLe.slice(8, 10) + '/' + faiteLe.slice(5, 7) + '/' + faiteLe.slice(0, 4) : '' });
  });
  const rang = s => ordre.indexOf(s.etat);
  series.sort((a, b) => rang(a) - rang(b) || ((a.semaines[0] || '9') < (b.semaines[0] || '9') ? -1 : (a.semaines[0] || '9') > (b.semaines[0] || '9') ? 1 : 0)
    || (a.numero < b.numero ? -1 : a.numero > b.numero ? 1 : 0));
  return series.slice(0, SER_ATELIER_MAX);
}
function serAtelier_(compte, corps) {
  const refus = (code, message) => avecJeton_({ ok: false, code: code, message: message }, compte);
  if (!seriesAllume_()) return refus('INDISPONIBLE', 'Les séries d’atelier ne sont pas en service.');
  const demande = typeof corps.chantier === 'string' ? corps.chantier.trim().slice(0, NOTE_MAX_CHANTIER) : '';
  const chantier = demande ? noteChantierConnu_(demande) : '';
  if (!chantier || !notePeutLire_(compte, chantier)) return refus('INTERDIT', CARNET_REFUS);
  let lignes;
  try {
    const sh = serRegistreOuvrir_().sh, n = sh.getLastRow() - 1, large = Math.min(SER_C.nb, sh.getMaxColumns());
    lignes = n > 0 ? sh.getRange(2, 1, n, large).getValues() : [];
  } catch (err) {
    console.error('serAtelier_ :', err.message);
    return refus('PLANNING', 'Le planning de l’atelier ne répond pas pour le moment. Réessayez plus tard.');
  }
  const aujourdhui = serAujourdhui_();
  return avecJeton_({ ok: true, code: 'OK', message: 'Atelier', data: { chantier: chantier, series: serAtelierSeries_(lignes, serClesChantier_(chantier), aujourdhui),
    semaine: serCodeSemaine_(aujourdhui), heure: maintenant_() } }, compte);
}

// ████ Carnet.gs ████
// ═══════════════════════════════════════════════════════════════════════════
//  Carnet.gs — Lot 4 : carnet de chantier (plans et documents en pages-images)
//
//  Lu par la page carnet.html (commun/carnet.js). Mesuré sur la copie TEST le 13/11/2026 : docs/lot4-etape0.md.
//
//  Ce que le programme de dépôt écrit dans le dossier de chaque chantier (clé « carnet » de dossiers.json) :
//    CARNET/carnet.json                      la liste des documents (lue ici, jamais écrite par le serveur)
//    CARNET/<dossier du document>/…          les images : aperçu léger, aperçu net, et des PAQUETS de tuiles voisines
//  Un paquet est un fichier où les tuiles sont mises bout à bout ; carnet.json dit où commence chaque tuile.
//  Le serveur lit un paquet en entier avec DriveApp (aucune nouvelle autorisation) et n'en rend que les tuiles demandées.
//
//  Règles :
//   - droit vérifié à chaque demande (accès au chantier, comme les notes) ; même réponse pour « inconnu » et « interdit » ;
//   - ce fichier (le carnet) ne supprime RIEN et n'écrit rien dans le carnet. Seul le lot 5 (Purges.gs) met des dossiers
//     du carnet à la CORBEILLE de Drive, et seulement sur une case cochée par Franck dans l'onglet « Purges » : les anciens
//     indices que plus aucun document montré ne désigne, ou le carnet d'un chantier terminé. Jamais de suppression définitive ;
//   - aucun identifiant Drive ne part vers les téléphones ; un nom de fichier reçu n'est jamais utilisé : seuls les noms
//     écrits dans carnet.json le sont.
// ═══════════════════════════════════════════════════════════════════════════

const CARNET_FICHIER = 'carnet.json';
const CARNET_MAX_LECTURE = 300 * 1024;    // octets d'images par réponse, en lecture (une barre de réseau)
const CARNET_MAX_MASSE = 1500 * 1024;     // … et pour « Tout télécharger » (Wi-Fi)
const CARNET_MAX_TUILES = 64;             // tuiles demandées en une fois
const CARNET_CACHE_IDS_S = 21600;         // identifiants Drive gardés 6 h (le maximum du cache)
const CARNET_CACHE_LISTE_S = 600;         // liste gardée 10 min : un document déposé apparaît au plus tard 10 min après
const CARNET_CACHE_MAX = 30000;           // caractères par morceau (une valeur du cache ne dépasse pas 100 Ko, accents compris)
const CARNET_CACHE_MORCEAUX = 30;         // jusqu'à 900 000 caractères de liste ; au-delà, elle est relue à chaque demande
const CARNET_NOM_SUR = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/;   // noms des fichiers d'images : jamais un chemin
const CARNET_REFUS = 'Ce chantier ne fait pas partie de vos chantiers : voyez avec le bureau.';

function carnetErreur_(code, message) { return Object.assign(new Error(message), { carnet: code }); }

// Le chantier demandé et son dossier CARNET (null : pas encore de carnet). Refus : chantier inconnu ou interdit.
function carnetChantier_(compte, corps) {
  const demande = typeof corps.chantier === 'string' ? corps.chantier.trim().slice(0, NOTE_MAX_CHANTIER) : '';
  const chantier = demande ? noteChantierConnu_(demande) : '';
  if (!chantier || !notePeutLire_(compte, chantier)) return null;
  const dossier = dossierChantier_(chantier, false);
  return { chantier: chantier, dossier: dossier ? dossier.getName() : '', carnet: dossier ? dossierParChemin_(dossier, dossiers_().documents.carnet, false) : null };
}

// La liste carnet.json du dossier CARNET : { liste, maj, doublon }. Deux fichiers de ce nom (Drive pour ordinateur en
// fabrique parfois) : le plus récent est pris, et « doublon » le signale.
function carnetListe_(carnet) {
  const cache = cacheScript_(), cle = 'carnet:liste:1:' + carnet.getId();
  const nombreGarde = Number(cache.get(cle + ':n')) || 0;
  if (nombreGarde > 0 && nombreGarde <= CARNET_CACHE_MORCEAUX) {
    const cles = []; for (let i = 0; i < nombreGarde; i++) cles.push(cle + ':' + i);
    const morceaux = cache.getAll(cles);
    if (cles.every(k => typeof morceaux[k] === 'string')) { try { return JSON.parse(cles.map(k => morceaux[k]).join('')); } catch (e) {} }
  }
  const it = carnet.getFilesByName(CARNET_FICHIER);
  let fichier = null, nombre = 0;
  while (it.hasNext()) {
    const f = it.next();
    if (f.isTrashed()) continue;
    nombre++;
    if (!fichier || f.getLastUpdated().getTime() > fichier.getLastUpdated().getTime()) fichier = f;
  }
  if (!fichier) {
    const sous = carnet.getFolders();
    while (sous.hasNext()) { if (!sous.next().isTrashed()) throw carnetErreur_('CARNET_ARRIVE', 'La liste du carnet est en cours d’arrivée : réessayez dans quelques minutes.'); }
    return { liste: { documents: [] }, maj: 0, doublon: false };
  }
  let liste;
  try { liste = JSON.parse(fichier.getBlob().getDataAsString('UTF-8')); } catch (e) { throw carnetErreur_('CARNET_ARRIVE', 'La liste du carnet est en cours d’arrivée : réessayez dans quelques minutes.'); }
  if (!liste || !Array.isArray(liste.documents)) throw carnetErreur_('CARNET_ARRIVE', 'La liste du carnet est en cours d’arrivée : réessayez dans quelques minutes.');
  const rendu = { liste: liste, maj: fichier.getLastUpdated().getTime(), doublon: nombre > 1 };
  // gardée par morceaux (une valeur du cache ne dépasse pas 100 Ko ; la liste d'un chantier riche en grands plans, si)
  const texte = JSON.stringify(rendu), parts = Math.ceil(texte.length / CARNET_CACHE_MAX);
  if (parts <= CARNET_CACHE_MORCEAUX) {
    const valeurs = {};
    for (let i = 0; i < parts; i++) valeurs[cle + ':' + i] = texte.slice(i * CARNET_CACHE_MAX, (i + 1) * CARNET_CACHE_MAX);
    valeurs[cle + ':n'] = String(parts);
    try { cache.putAll(valeurs, CARNET_CACHE_LISTE_S); } catch (e) {}
  }
  return rendu;
}

// Les documents montrés : jamais un document retiré, et pour chaque code seulement le DERNIER déposé (dernier indice)
function carnetDocuments_(liste, chantier, dossier) {
  // le programme de dépôt écrit le nom du chantier, ou à défaut celui de son dossier : les deux sont acceptés
  if (liste.chantier && cleChantier_(liste.chantier) !== cleChantier_(chantier) && cleChantier_(liste.chantier) !== cleChantier_(dossier)) throw carnetErreur_('CARNET_ARRIVE', 'Le carnet de ce dossier appartient à un autre chantier : prévenez le bureau.');
  const parCode = {}, ordre = [];
  liste.documents.forEach(d => {
    if (!d || d.retire === true || typeof d.id !== 'string' || !CARNET_NOM_SUR.test(d.id) || typeof d.dossier !== 'string' || !Array.isArray(d.pages)) return;
    if (/[\/\\]/.test(d.dossier) || !d.dossier.trim()) return;
    const code = String(d.code || d.id);
    if (!parCode[code]) ordre.push(code);
    parCode[code] = d;
  });
  return ordre.map(c => parCode[c]);
}

// Action « carnet » : la liste des documents du chantier ET leur description (pages, niveaux, paquets), en une demande
function carnetLister_(compte, corps) {
  const debut = Date.now(), ou = carnetChantier_(compte, corps);
  if (!ou) return avecJeton_({ ok: false, code: 'INTERDIT', message: CARNET_REFUS }, compte);
  try {
    const lu = ou.carnet ? carnetListe_(ou.carnet) : { liste: { documents: [] }, maj: 0, doublon: false };
    // « empreinte » : change dès qu'un document est redéposé sous le même identifiant (le téléphone efface alors ce qu'il en gardait)
    const empreinte = d => String(d.depose || [d.poids, d.pages.length, d.pages[0] && d.pages[0].leger && d.pages[0].leger.o, d.pages[0] && d.pages[0].net && d.pages[0].net.o, d.date].join('-'));
    const docs = carnetDocuments_(lu.liste, ou.chantier, ou.dossier).map(d => ({ id: d.id, code: String(d.code || ''), indice: String(d.indice || ''),
      intitule: String(d.intitule || ''), date: String(d.date || ''), poids: Number(d.poids) || 0, empreinte: empreinte(d), pages: d.pages }));
    return avecJeton_({ ok: true, code: 'OK', message: docs.length + ' document(s)',
      data: { chantier: ou.chantier, documents: docs, maj: lu.maj, heure: Date.now(), ms: Date.now() - debut } }, compte);
  } catch (e) {
    if (e && e.carnet) return avecJeton_({ ok: false, code: e.carnet, message: e.message }, compte);
    throw e;
  }
}

// Un fichier d'images du document, retrouvé par son nom (écrit dans carnet.json) puis par son identifiant gardé en cache.
// La clé du cache change avec la date de carnet.json : un nouveau dépôt ne sert jamais un ancien fichier.
function carnetFichier_(carnet, maj, doc, nom, taille) {
  if (typeof nom !== 'string' || !CARNET_NOM_SUR.test(nom)) throw carnetErreur_('CARNET_ARRIVE', 'Ce document est incomplet : prévenez le bureau.');
  const cache = cacheScript_(), cle = 'carnet:f:1:' + carnet.getId() + ':' + maj + ':' + doc.id + ':' + nom;
  const bon = f => !!f && !f.isTrashed() && (!taille || f.getSize() === taille);
  const id = cache.get(cle);
  if (id) { try { const f = DriveApp.getFileById(id); if (bon(f)) return f; } catch (e) {} cache.remove(cle); }
  const dossiers = carnet.getFoldersByName(doc.dossier);
  while (dossiers.hasNext()) {
    const d = dossiers.next();
    if (d.isTrashed()) continue;
    const it = d.getFilesByName(nom);
    while (it.hasNext()) { const f = it.next(); if (bon(f)) { cache.put(cle, f.getId(), CARNET_CACHE_IDS_S); return f; } }
  }
  throw carnetErreur_('CARNET_ARRIVE', 'Ce document est en cours d’arrivée : réessayez dans quelques minutes.');
}

// Action « carnetTuiles » : { chantier, doc, page (à partir de 1), quoi: 'leger' | 'net' | 'tuiles', niveau, tuiles: [[colonne, ligne], …], masse }
// Rend les images en base64. Pour les tuiles : autant que le plafond le permet (au moins une), le reste dans « reste ».
function carnetTuiles_(compte, corps) {
  const debut = Date.now(), ou = carnetChantier_(compte, corps);
  if (!ou || !ou.carnet) return avecJeton_({ ok: false, code: 'INTERDIT', message: CARNET_REFUS }, compte);
  try {
    const lu = carnetListe_(ou.carnet);
    const doc = carnetDocuments_(lu.liste, ou.chantier, ou.dossier).filter(d => d.id === corps.doc)[0];
    const page = doc && doc.pages[Number(corps.page) - 1];
    if (!page) return avecJeton_({ ok: false, code: 'CARNET_INCONNU', message: 'Ce document n’est plus au carnet : rouvrez la liste.' }, compte);
    const rendre = (images, reste, lus) => avecJeton_({ ok: true, code: 'OK', message: images.length + ' image(s)',
      data: { images: images, reste: reste, maj: lu.maj, ms: Date.now() - debut, octetsLus: lus } }, compte);
    if (corps.quoi === 'leger' || corps.quoi === 'net') {
      const im = page[corps.quoi];
      if (!im || !im.f) return avecJeton_({ ok: false, code: 'CARNET_INCONNU', message: 'Image absente : rouvrez la liste.' }, compte);
      const octets = carnetFichier_(ou.carnet, lu.maj, doc, im.f, Number(im.o) || 0).getBlob().getBytes();
      return rendre([{ quoi: corps.quoi, b64: Utilities.base64Encode(octets) }], [], octets.length);
    }
    const niveau = (Array.isArray(page.niveaux) ? page.niveaux : []).filter(n => n && n.z === Number(corps.niveau))[0];
    const voulues = Array.isArray(corps.tuiles) ? corps.tuiles.slice(0, CARNET_MAX_TUILES) : [];
    if (corps.quoi !== 'tuiles' || !niveau || !voulues.length) return avecJeton_({ ok: false, code: 'CARNET_INCONNU', message: 'Demande incomprise : rouvrez la liste.' }, compte);
    // Où est chaque tuile : « colonne,ligne » → [paquet, début, longueur]
    const ou2 = {};
    (niveau.paquets || []).forEach((p, i) => (p.tuiles || []).forEach(t => { ou2[t[0] + ',' + t[1]] = [i, Number(t[2]), Number(t[3])]; }));
    const plafond = corps.masse === true ? CARNET_MAX_MASSE : CARNET_MAX_LECTURE;
    const ouverts = {}, images = [], reste = [];
    let total = 0, lus = 0;
    voulues.forEach(v => {
      const cle = Array.isArray(v) ? Number(v[0]) + ',' + Number(v[1]) : '', place = ou2[cle];
      if (!place) return;                                              // tuile inconnue : ignorée
      if (images.length && total + place[2] > plafond) { reste.push([Number(v[0]), Number(v[1])]); return; }
      if (!ouverts[place[0]]) {
        const p = niveau.paquets[place[0]];
        ouverts[place[0]] = carnetFichier_(ou.carnet, lu.maj, doc, p.f, Number(p.o) || 0).getBlob().getBytes();
        lus += ouverts[place[0]].length;
      }
      const octets = ouverts[place[0]];
      if (!(place[1] >= 0) || !(place[2] > 0) || place[1] + place[2] > octets.length) throw carnetErreur_('CARNET_ARRIVE', 'Ce document est incomplet : prévenez le bureau.');
      images.push({ c: Number(v[0]), l: Number(v[1]), b64: Utilities.base64Encode(octets.slice(place[1], place[1] + place[2])) });
      total += place[2];
    });
    return rendre(images, reste, lus);
  } catch (e) {
    if (e && e.carnet) return avecJeton_({ ok: false, code: e.carnet, message: e.message }, compte);
    throw e;
  }
}

// ████ Stockage.gs ████
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
// LOT 5 — STOCKAGE : où en est la place du compte Google (15 Go pour Drive, Gmail et Photos ensemble), ce que pèse
// chaque chantier, et les alertes par mail avant que ce soit plein. La purge est dans Purges.gs.
//
// Tout se passe dans le Sheet (onglet « Stockage ») : aucune page de l'appli ne change.
//   mesurerStockage()          lancée chaque nuit : commence un tour de mesure, ou continue celui qui est en cours ;
//   poursuivreMesureStockage() une heure plus tard : ne fait quelque chose QUE si le tour n'est pas fini.
// Chaque passage s'arrête proprement au bout de 4 minutes et note où il en est (propriété STOCKAGE_SUITE).
//
// Règles :
//   - LECTURE SEULE dans Drive : la mesure ne crée, ne déplace et ne supprime rien (pas même dossiers.json) ;
//   - elle ne prend jamais le verrou du script (celui des fiches) : elle a le sien (propriété STOCKAGE_EN_COURS) ;
//   - les titres de l'onglet sont contrôlés avant toute écriture : un onglet modifié à la main → arrêt et mail ;
//   - les lignes sont retrouvées par leur clé (dernière colonne), jamais par leur position : Franck peut trier ;
//   - les fichiers à la corbeille ne sont pas comptés dans les chantiers ;
//   - le mail d'alerte de place n'utilise pas alerte_ (une fois par jour, marque posée avant l'envoi) : ici la marque
//     d'un seuil n'est posée qu'APRÈS l'envoi réussi du mail.
// Plan : docs/lot5-plan.md. Décisions : D5-… (DECISIONS.md).
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
const SHEET_STOCKAGE = 'Stockage';
// Seuils d'alerte, en % de la place du compte (décisions de Franck du 14/11/2026)
const STK_SEUIL_ALERTE = 80;                // alerte : il est temps de purger
const STK_SEUIL_CRITIQUE = 95;              // critique : à 100 %, plus aucun mail ne part ni n'arrive
const STK_RAPPEL_ALERTE_JOURS = 30;         // 80 % : un mail au franchissement, puis un par mois au plus tant que la place reste au-dessus
const STK_RAPPEL_CRITIQUE_JOURS = 7;        // 95 % : un mail au franchissement (toujours), puis un rappel par semaine
const STK_RETOUR_CRITIQUE = 2;              // le niveau « 95 % » n'est quitté qu'en dessous de 93 % (95 − 2) : pas de mail à chaque oscillation
// Objectif de Franck : tenir 35 à 40 chantiers en cours. Pour dire combien de chantiers tiennent encore avant l'alerte,
// chaque nouveau chantier est compté au poids moyen d'un chantier en cours AUJOURD'HUI, multiplié par cette marge :
// un chantier en cours est en moyenne à mi-parcours, il pèsera plus lourd à sa clôture (calcul volontairement prudent).
const STK_MARGE_FIN_DE_CHANTIER = 1.5;
const STK_DUREE_MAX_MS = 4 * 60 * 1000;     // un passage s'arrête au bout de 4 minutes (limite de Google : 6)
const STK_VERROU_MS = 7 * 60 * 1000;        // au-delà, l'exécution précédente est morte : on reprend
const STK_LIMITE_DEFAUT = 15 * 1024 * 1024 * 1024;
const STK_MO = 1024 * 1024, STK_GO = 1024 * 1024 * 1024;
const STK_NOMS_MAX = 300;                   // longueur des listes de noms écrites dans une cellule

// Haut de l'onglet : colonne A = ces titres (contrôlés), colonne B = les valeurs écrites par le serveur
const STK_RESUME = ['Stockage du compte Google', 'Place utilisée', 'Mesurée le', 'D’où vient ce chiffre', 'Dont Drive',
  'Dont Gmail et Photos', 'Dont corbeille de Drive', 'Dossiers de l’appli', 'Chantiers en cours', 'Poids moyen d’un chantier en cours',
  'Place pour d’autres chantiers', 'À savoir'];
const STK_R = { etat: 1, place: 2, date: 3, source: 4, drive: 5, gmail: 6, corbeille: 7, appli: 8, enCours: 9, moyenne: 10, marge: 11, rappel: 12 };
const STK_RAPPEL = 'Les fiches envoyées par mail restent aussi dans « Messages envoyés » de Gmail, qui compte dans les 15 Go : '
  + 'la purge de Drive ne libère pas cette part (pour elle : ligne « Mails envoyés de plus de 3 mois » de l’onglet « Purges »). '
  + 'Un fichier mis à la corbeille compte encore 30 jours.';
const STK_LIGNE_TITRES = 14;                // la ligne de titres du tableau des chantiers
const STK_ENTETES = ['Chantier', 'Statut', 'Date « Terminé »', 'Poids total (Mo)', 'dont carnet (Mo)', 'dont fiches (Mo)', 'dont photos (Mo)',
  'dont autres (Mo)', 'Fichiers', 'Dernier dépôt au carnet', 'Anciens indices (nombre)', 'Anciens indices (Mo)', 'Mesuré le', 'Purge',
  'Clé (ne pas modifier)'];
const COL_K = { nom: 1, statut: 2, termine: 3, total: 4, carnet: 5, fiches: 6, photos: 7, autres: 8, fichiers: 9, depot: 10,
  indices: 11, indicesMo: 12, mesure: 13, purge: 14, cle: 15 };
const STK_CLE_TECHNIQUES = 'special:techniques', STK_CLE_ORPHELINS = 'special:orphelins',
  STK_CLE_SANS_DOSSIER = 'special:sans-dossier', STK_CLE_RESTE = 'special:reste';

// ── Petits outils ──
// Temps réel écoulé (limite des 4 minutes) : remplacée dans les tests pour simuler un passage coupé
function chronoMs_() { return Date.now(); }
// Une date, d'où qu'elle vienne (les dates lues dans le Sheet ne passent pas toujours le test « instanceof Date »)
function stkEstDate_(v) { return Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime()); }
function stkNfc_(v) { const s = String(v == null ? '' : v); return s.normalize ? s.normalize('NFC') : s; }
function stkJour_(ms) { return Utilities.formatDate(new Date(ms), 'Europe/Paris', 'dd/MM/yyyy'); }
function stkMo_(octets) { return Math.round((Number(octets) || 0) / STK_MO * 10) / 10; }
function stkGoTexte_(octets) { return String(Math.round((Number(octets) || 0) / STK_GO * 100) / 100).replace('.', ',') + ' Go'; }
function stkCourt_(noms) {
  const t = noms.join(', ');
  return t.length > STK_NOMS_MAX ? t.slice(0, STK_NOMS_MAX) + '…' : t;
}
// Date « Terminé » d'un chantier : millisecondes, ou null (vide), ou NaN (illisible)
function stkDateMs_(v) {
  if (v === '' || v == null) return null;
  if (stkEstDate_(v)) return v.getTime();
  const m = String(v).trim().match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
  if (!m) return NaN;
  const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return d.getMonth() === Number(m[2]) - 1 ? d.getTime() : NaN;
}

// Mail à Franck (adresse d'administration). Rend true seulement si le mail est parti.
function stkMail_(sujet, texte) {
  try {
    if (MailApp.getRemainingDailyQuota() < 1) return false;
    GmailApp.sendEmail(emailAdmin_(), sujet, texte + '\n\nLoué App', { name: NOM_ENTREPRISE });
    return true;
  } catch (e) { console.error('stkMail_ :', e.message); return false; }
}
// Un onglet du lot 5 dont les titres ont été changés : rien n'est lu ni écrit, et Franck est prévenu (un mail par jour
// au plus ; la marque du jour n'est posée que si le mail est parti)
let STK_PLACE_ = null;   // la place du compte lue par l'exécution en cours (pour le mail ci-dessous)
function stkAlerteOnglet_(nom) {
  const props = PropertiesService.getScriptProperties(), cle = 'ALERTE_STOCKAGE_' + jour_();
  if (props.getProperty(cle)) return;
  let place = '';
  try { const p = STK_PLACE_ || placeCompte_(); place = 'Place du compte Google en ce moment : ' + stkPlaceTexte_(p) + ' (les alertes de place, elles, continuent de partir).\n\n'; } catch (e) {}
  if (stkMail_('[Loué App] Onglet « ' + nom + ' » modifié — suivi du stockage arrêté',
    'Les titres de l’onglet « ' + nom + ' » du Sheet ne sont plus ceux attendus : le serveur n’y lit et n’y écrit plus rien '
    + '(ni détail par chantier, ni purge) tant que ce n’est pas réparé.\n\n' + place
    + 'Pour réparer : renomme cet onglet (par exemple « ' + nom + ' ancien »), puis lance installerLot5Production '
    + '(ou installerLot5Test sur la copie TEST) dans l’éditeur Apps Script : un onglet neuf sera créé.\n'
    + 'Rien n’est perdu dans Drive : aucune mise à la corbeille n’est faite pendant ce temps.')) props.setProperty(cle, '1');
}
function stkOngletModifie_(nom) {
  stkAlerteOnglet_(nom);
  return Object.assign(new Error('Les titres de l’onglet « ' + nom + ' » ont été modifiés : rien n’est lu ni écrit (renommer l’onglet, puis relancer l’installation du lot 5).'), { ongletModifie: true });
}
// Des lignes en plus au bas d'un onglet, si la ligne voulue dépasse sa taille
function stkAssurerLignes_(sh, derniere) {
  const manque = derniere - sh.getMaxRows();
  if (manque > 0) sh.insertRowsAfter(sh.getMaxRows(), manque + 50);
}

// ── Onglet « Stockage » ──
function stkTitresBons_(sh) {
  if (sh.getLastRow() < STK_LIGNE_TITRES || sh.getLastColumn() < STK_ENTETES.length) return false;
  const a = sh.getRange(1, 1, STK_RESUME.length, 1).getValues();
  if (!STK_RESUME.every((t, i) => String(a[i][0]) === t)) return false;
  const titres = sh.getRange(STK_LIGNE_TITRES, 1, 1, STK_ENTETES.length).getValues()[0];
  return STK_ENTETES.every((t, i) => String(titres[i]) === t);
}
function stkCreerOnglet_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().insertSheet(SHEET_STOCKAGE);
  sh.getRange(1, 1, STK_RESUME.length, 1).setValues(STK_RESUME.map(t => [t])).setFontWeight('bold');
  sh.getRange(STK_R.etat, 2).setValue('Pas encore de mesure : la première se fait dans la nuit (ou lance mesurerStockage).');
  sh.getRange(STK_R.rappel, 2).setValue(STK_RAPPEL);
  sh.getRange(STK_LIGNE_TITRES, 1, 1, STK_ENTETES.length).setValues([STK_ENTETES]).setFontWeight('bold').setBackground('#1A2B4A').setFontColor('white');
  const lignes = Math.max(1, sh.getMaxRows() - STK_LIGNE_TITRES);
  [COL_K.nom, COL_K.statut, COL_K.purge, COL_K.cle].forEach(c => sh.getRange(STK_LIGNE_TITRES + 1, c, lignes, 1).setNumberFormat('@'));
  [COL_K.termine, COL_K.depot, COL_K.mesure].forEach(c => sh.getRange(STK_LIGNE_TITRES + 1, c, lignes, 1).setNumberFormat('dd/MM/yyyy'));
  try { sh.setColumnWidth(1, 260); sh.setColumnWidth(2, 420); } catch (e) {}
  stkAvertir_(sh.getRange(1, 1, sh.getMaxRows(), STK_ENTETES.length), 'Onglet rempli par Loué App : ne rien modifier (le tri est permis).');
  return sh;
}
// Avertissement à la modification (Franck est propriétaire du Sheet : une protection ne l'arrête pas, elle le prévient)
function stkAvertir_(plage, texte) {
  try { plage.protect().setDescription(texte).setWarningOnly(true); } catch (e) { console.error('stkAvertir_ :', e.message); }
}
// L'onglet, créé s'il manque, vérifié dans tous les cas
function feuilleStockage_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_STOCKAGE) || stkCreerOnglet_();
  if (!stkTitresBons_(sh)) throw stkOngletModifie_(SHEET_STOCKAGE);
  return sh;
}
// Ligne d'une clé dans le tableau (0 si absente). Relu à chaque écriture : l'onglet peut avoir été trié entre-temps.
function stkLigne_(sh, cle) {
  const derniere = sh.getLastRow();
  if (derniere <= STK_LIGNE_TITRES) return 0;
  const cles = sh.getRange(STK_LIGNE_TITRES + 1, COL_K.cle, derniere - STK_LIGNE_TITRES, 1).getValues();
  for (let i = 0; i < cles.length; i++) if (String(cles[i][0]) === cle) return STK_LIGNE_TITRES + 1 + i;
  return 0;
}
// Écrit (ou réécrit) la ligne d'une clé ; valeurs : les colonnes 1 à 14
function stkEcrireLigne_(sh, cle, valeurs) {
  let ligne = stkLigne_(sh, cle);
  if (!ligne) { ligne = Math.max(sh.getLastRow(), STK_LIGNE_TITRES) + 1; stkAssurerLignes_(sh, ligne); }
  sh.getRange(ligne, 1, 1, STK_ENTETES.length).setValues([valeurs.concat([cle]).map(cellule_)]);
}

// ── La place du compte : deux sources ──
// Le service avancé Drive (s'il est activé dans l'éditeur) donne le total du compte, la part de Drive et celle de la
// corbeille. Sinon DriveApp, dont la documentation dit seulement « octets stockés dans Drive ».
function placeCompte_() {
  let erreur = '';
  if (typeof Drive !== 'undefined' && Drive && Drive.About && typeof Drive.About.get === 'function') {
    try {
      // API Drive version 3 (celle que l'éditeur propose). Une autre version, ou une réponse sans chiffre : repli sur DriveApp.
      const q = (Drive.About.get({ fields: 'storageQuota' }) || {}).storageQuota || {};
      const utilise = Number(q.usage), limite = Number(q.limit), drive = Number(q.usageInDrive), corbeille = Number(q.usageInDriveTrash);
      if (q.usage !== undefined && isFinite(utilise) && utilise >= 0) {
        return stkPlace_('service avancé Drive', utilise, limite, isFinite(drive) ? drive : null, isFinite(corbeille) ? corbeille : null);
      }
      erreur = 'réponse sans chiffre';
    } catch (e) { erreur = e.message; }
  }
  const p = stkPlace_('DriveApp', Number(DriveApp.getStorageUsed()), Number(DriveApp.getStorageLimit()), null, null);
  p.erreurAvance = erreur;
  return p;
}
function stkPlace_(source, utilise, limite, drive, corbeille) {
  const lim = isFinite(limite) && limite > 0 ? limite : STK_LIMITE_DEFAUT;
  return { source: source, utilise: utilise, limite: lim, pourcent: utilise / lim * 100, drive: drive, corbeille: corbeille, erreurAvance: '' };
}
function stkPlaceTexte_(place) {
  return stkGoTexte_(place.utilise) + ' sur ' + stkGoTexte_(place.limite) + ' (' + Math.floor(place.pourcent) + ' %)';
}

// ── Alertes de place : 80 % (alerte) et 95 % (critique) ──
// État gardé dans la propriété STOCKAGE_ALERTES : { niveau (dernier seuil prévenu), dernierAlerte, dernierCritique (dates des derniers mails) }.
// 80 % : un mail au franchissement, puis un par mois au plus tant que la place reste au-dessus (jamais deux mails « 80 % » en
// moins de 30 jours, même si la place passe et repasse le seuil). 95 % : toujours au franchissement, puis un rappel par semaine.
// La marque n'est écrite qu'APRÈS l'envoi réussi : un mail qui n'est pas parti repartira au passage suivant.
function stkAlertes_(place) {
  const props = PropertiesService.getScriptProperties();
  let e = {};
  try { e = JSON.parse(props.getProperty('STOCKAGE_ALERTES') || '{}') || {}; } catch (x) { e = {}; }
  const maintenant = maintenant_(), JOUR = 24 * 3600 * 1000;
  let niveau = Number(e.niveau) || 0, dernierAlerte = Number(e.dernierAlerte) || 0, dernierCritique = Number(e.dernierCritique) || 0;
  const seuil = place.pourcent >= STK_SEUIL_CRITIQUE ? STK_SEUIL_CRITIQUE : place.pourcent >= STK_SEUIL_ALERTE ? STK_SEUIL_ALERTE : 0;
  const critique = seuil === STK_SEUIL_CRITIQUE;
  let ecrire = false, envoye = false;
  // la place est redescendue : le seuil pourra prévenir de nouveau (pour 95 % : seulement une fois repassé sous 93 %)
  if (seuil < niveau && !(niveau === STK_SEUIL_CRITIQUE && place.pourcent >= STK_SEUIL_CRITIQUE - STK_RETOUR_CRITIQUE)) { niveau = seuil; ecrire = true; }
  const franchi = seuil > niveau;
  const attendu = critique ? maintenant - dernierCritique >= STK_RAPPEL_CRITIQUE_JOURS * JOUR
    : !dernierAlerte || maintenant - dernierAlerte >= STK_RAPPEL_ALERTE_JOURS * JOUR;
  const rappel = !franchi && attendu;
  const aEnvoyer = seuil > 0 && (franchi ? (critique || attendu) : attendu);
  if (aEnvoyer && stkMail_(stkSujetAlerte_(seuil, place), stkTexteAlerte_(seuil, place, rappel))) {
    niveau = seuil; envoye = true; ecrire = true;
    dernierAlerte = maintenant;                 // un mail « 95 % » vaut aussi pour « 80 % »
    if (critique) dernierCritique = maintenant;
  }
  if (ecrire) props.setProperty('STOCKAGE_ALERTES', JSON.stringify({ niveau: niveau, dernierAlerte: dernierAlerte, dernierCritique: dernierCritique }));
  return { seuil: seuil, envoye: envoye, niveau: niveau };
}
function stkSujetAlerte_(seuil, place) {
  return seuil === STK_SEUIL_CRITIQUE ? '[Loué App] URGENT — place Google presque pleine (' + Math.floor(place.pourcent) + ' %)'
    : '[Loué App] Place Google : ' + Math.floor(place.pourcent) + ' % utilisés';
}
function stkTexteAlerte_(seuil, place, rappel) {
  const lignes = [(rappel ? 'Rappel : la' : 'La') + ' place du compte Google de l’appli est utilisée à ' + Math.floor(place.pourcent) + ' % : ' + stkPlaceTexte_(place) + '.',
    'Ce chiffre vient de : ' + place.source + '. Le détail par chantier est dans l’onglet « ' + SHEET_STOCKAGE + ' » du Sheet.', ''];
  if (seuil === STK_SEUIL_CRITIQUE) lignes.push('À 100 %, plus aucun fichier ne peut être créé dans Drive et PLUS AUCUN MAIL NE PART NI N’ARRIVE : les fiches des poseurs '
    + 'resteraient dans leurs téléphones (elles ne sont pas perdues), mais plus rien n’arriverait au bureau, pas même ce mail.', '');
  lignes.push('Pour libérer de la place :',
    '1. onglet « Purges » du Sheet : coche « Mettre à la corbeille » sur les lignes où c’est possible (anciens indices du carnet, chantiers terminés) ;',
    '2. un fichier mis à la corbeille compte encore 30 jours : si la place presse, ouvre la corbeille de Drive et supprime-y les fichiers voulus, un par un '
      + '(pas « Vider la corbeille », qui supprimerait aussi les purges encore annulables) ;',
    '3. Gmail compte aussi : même onglet, ligne « Mails envoyés de plus de 3 mois » (les PDF restent dans Drive et dans le dossier du chantier sur le PC) ;',
    '', 'Mode d’emploi : docs/lot5-procedure.md.');
  lignes.push(seuil === STK_SEUIL_CRITIQUE ? 'Tu recevras un rappel par semaine tant que la place reste au-dessus de ' + STK_SEUIL_CRITIQUE + ' %.'
    : 'Alerte à ' + STK_SEUIL_ALERTE + ' % : tu recevras ce mail une fois par mois au plus tant que la place reste au-dessus ; à ' + STK_SEUIL_CRITIQUE + ' %, un mail urgent part toujours.');
  return lignes.join('\n');
}

// Statut d'un chantier tel qu'il est écrit dans la liste (« terminé », « TERMINÉ » → « Terminé ») ; un autre texte est rendu tel quel
function stkStatut_(v) {
  const s = stkNfc_(v).trim(), bas = s.toLowerCase();
  for (let i = 0; i < STATUTS_CHANTIER.length; i++) if (STATUTS_CHANTIER[i].toLowerCase() === bas) return STATUTS_CHANTIER[i];
  return s;
}
// ── Date « Terminé » de l'onglet Chantiers : posée quand le statut passe à « Terminé », effacée s'il change ──
// Seule la cellule de la date est écrite, jamais le reste de la ligne. Sur un chantier « Terminé », une date déjà saisie
// (par Franck) n'est jamais remplacée. Sur un chantier qui n'est PAS « Terminé », une date est effacée, même saisie à la main.
function stkDatesTermine_() {
  const rendu = { colonne: false, posees: 0, effacees: 0 };
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_CHANTIERS);
  const COL = 10, TITRE = ENTETES_CHANTIERS_9A[5];   // colonne J : « Date « Terminé » »
  if (!sh || sh.getLastRow() < 2 || sh.getLastColumn() < COL) return rendu;
  if (String(sh.getRange(1, COL).getValue()).trim() !== TITRE) return rendu;   // colonne absente ou déplacée : on n'écrit rien
  rendu.colonne = true;
  const lignes = sh.getRange(2, 1, sh.getLastRow() - 1, COL).getValues();
  lignes.forEach((r, i) => {
    const nom = String(r[0] || '').trim();
    if (!nom) return;
    const termine = stkStatut_(r[2]) === STATUTS_CHANTIER[2], vide = r[COL - 1] === '' || r[COL - 1] == null;
    if (termine !== vide) return;   // « Terminé » avec sa date, ou autre statut sans date : rien à faire
    // relu juste avant d'écrire : si l'onglet a été trié entre-temps, on ne touche pas la ligne d'un autre chantier
    if (String(sh.getRange(i + 2, 1).getValue()).trim() !== nom) return;
    if (termine) { sh.getRange(i + 2, COL).setValue(new Date(maintenant_())); rendu.posees++; }
    else { sh.getRange(i + 2, COL).setValue(''); rendu.effacees++; }
  });
  return rendu;
}

// ── Ce que le serveur sait des chantiers et de leurs dossiers (lecture seule) ──
// { cléDuChantier: { nom, cle, statut, termine (ms, null ou NaN), lignes (nombre de lignes de ce nom) } }
function stkChantiers_() {
  const parCle = {};
  lignesChantiers_().forEach(r => {
    const nom = String(r[0]).trim(), cle = cleChantier_(nom);
    if (parCle[cle]) { parCle[cle].lignes++; return; }
    parCle[cle] = { nom: nom, cle: cle, statut: stkStatut_(r[2]), termine: stkDateMs_(r.length > 9 ? r[9] : ''), lignes: 1 };
  });
  return parCle;
}
// Lignes de l'onglet « Dossiers chantiers » (jamais créé ici) : [{ chantier, cle, id, trouvePar, aVerifier }]
function stkLignesDossiers_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_DOSSIERS);
  return (sh ? sh.getDataRange().getValues().slice(1) : []).map(l => ({ chantier: String(l[0] || '').trim(), cle: cleChantier_(l[0]),
    id: String(l[2] || '').trim(), trouvePar: String(l[3] || '').trim(), aVerifier: String(l[4] || '').trim() })).filter(l => l.cle);
}
// Noms des dossiers : ceux de dossiers.json s'il existe, sinon les noms par défaut (sans créer le fichier : lecture seule)
function stkConf_() {
  try { if (fichierDossiers_(DriveApp.getFolderById(driveRootId_()))) return dossiers_(); } catch (e) { console.error('stkConf_ :', e.message); }
  return DOSSIERS_DEFAUT;
}
// Sous-dossiers d'un chantier, par sorte : { carnet, photos, fiches: [chemins] } (chemins « A/B », accents en forme composée)
function stkCategories_() {
  const d = stkConf_().documents;
  const propre = c => String(c || '').split('/').map(x => x.trim()).filter(Boolean).map(stkNfc_).join('/');
  const fiches = [];
  ['cotes', 'fabrication', 'note', 'quitus', 'attestation', 'reception-support', 'bordereau-orga', 'bordereau-materiaux', 'signalement'].forEach(k => {
    const c = propre(d[k]);
    if (c && fiches.indexOf(c) < 0) fiches.push(c);
  });
  return { carnet: propre(d.carnet), photos: propre(d.photos), fiches: fiches };
}
function stkCategorie_(chemin, cats) {
  const sous = p => !!p && (chemin === p || chemin.indexOf(p + '/') === 0);
  if (sous(cats.carnet)) return 'carnet';
  if (sous(cats.photos)) return 'photos';
  return cats.fiches.some(sous) ? 'fiches' : 'autres';
}

// Ce que contient un dossier, tout compris : poids et nombre de fichiers par sorte. Fichiers à la corbeille non comptés.
// avecListe : rend aussi la liste des fiches et des photos (identifiant, chemin depuis le dossier, taille).
// depasse() : limite de temps ; « complet » passe à false si elle est atteinte avant la fin. LECTURE SEULE.
// autres : { identifiant de dossier: chantier } (onglet « Dossiers chantiers »). Un sous-dossier qui est le dossier d'un
// chantier n'est PAS parcouru (il est mesuré à part) : il est rendu dans « etrangers », et bloque la purge de celui-ci.
function stkInventaire_(dossier, cats, depasse, avecListe, autres) {
  const r = { complet: true, octets: { carnet: 0, fiches: 0, photos: 0, autres: 0 }, nb: { carnet: 0, fiches: 0, photos: 0, autres: 0 },
    total: 0, fichiers: 0, liste: [], etrangers: [] };
  const pile = [{ d: dossier, chemin: '' }];
  while (pile.length) {
    if (depasse()) { r.complet = false; break; }
    const x = pile.pop(), cat = stkCategorie_(x.chemin, cats), prefixe = x.chemin ? x.chemin + '/' : '';
    const fichiers = x.d.getFiles();
    while (fichiers.hasNext()) {
      const f = fichiers.next();
      if (f.isTrashed()) continue;
      const taille = Number(f.getSize()) || 0;
      r.octets[cat] += taille; r.nb[cat]++; r.total += taille; r.fichiers++;
      if (avecListe && (cat === 'fiches' || cat === 'photos')) r.liste.push({ id: f.getId(), nom: f.getName(), chemin: prefixe + stkNfc_(f.getName()), taille: taille });
    }
    const sous = x.d.getFolders();
    while (sous.hasNext()) {
      const d = sous.next();
      if (d.isTrashed()) continue;
      if (autres && autres[d.getId()]) { r.etrangers.push({ nom: autres[d.getId()], chemin: prefixe + stkNfc_(d.getName()) }); continue; }
      pile.push({ d: d, chemin: prefixe + stkNfc_(d.getName()) });
    }
  }
  return r;
}

// Ce qu'il y a à mesurer : les dossiers de chantier (onglet « Dossiers chantiers », ou dossier de la racine qui porte
// exactement le nom d'un chantier), les dossiers techniques et les dossiers de la racine rattachés à aucun chantier.
// Toujours dans le même ordre (par identifiant), pour la reprise.
function stkUnites_() {
  const racine = DriveApp.getFolderById(driveRootId_());
  const chantiers = stkChantiers_(), parId = {}, avecDossier = {};
  stkLignesDossiers_().forEach(l => {
    if (!l.id) return;
    let u = parId[l.id];
    if (!u) {
      let d = null;
      try { d = DriveApp.getFolderById(l.id); if (d.isTrashed()) d = null; } catch (e) { d = null; }
      if (!d) return;
      u = parId[l.id] = { id: l.id, type: 'chantier', dossier: d, noms: [], cles: [] };
    }
    if (u.cles.indexOf(l.cle) < 0) { u.cles.push(l.cle); u.noms.push(chantiers[l.cle] ? chantiers[l.cle].nom : l.chantier); }
    avecDossier[l.cle] = true;
  });
  const it = racine.getFolders();
  while (it.hasNext()) {
    const d = it.next(), id = d.getId();
    if (d.isTrashed() || parId[id]) continue;
    if (estDossierTechnique_(d)) { parId[id] = { id: id, type: 'technique', dossier: d, noms: [d.getName()], cles: [] }; continue; }
    const c = chantiers[cleChantier_(d.getName())];
    if (c && !avecDossier[c.cle]) { parId[id] = { id: id, type: 'chantier', dossier: d, noms: [c.nom], cles: [c.cle] }; avecDossier[c.cle] = true; }
    else parId[id] = { id: id, type: 'orphelin', dossier: d, noms: [d.getName()], cles: [] };
  }
  return { racine: racine, chantiers: chantiers, unites: Object.keys(parId).sort().map(id => parId[id]),
    sansDossier: Object.keys(chantiers).filter(k => !avecDossier[k]).map(k => chantiers[k].nom).sort() };
}

// ── Verrou de la mesure : une propriété datée, jamais le verrou du script ──
function stkPrendre_() {
  const props = PropertiesService.getScriptProperties(), depuis = Number(props.getProperty('STOCKAGE_EN_COURS') || 0);
  if (depuis && Math.abs(Date.now() - depuis) < STK_VERROU_MS) return false;
  props.setProperty('STOCKAGE_EN_COURS', String(Date.now()));
  return true;
}
function stkRendre_() { PropertiesService.getScriptProperties().deleteProperty('STOCKAGE_EN_COURS'); }

// ── La mesure ──
function mesurerStockage() { return stkPasse_(true); }
// Second passage de la nuit : ne fait quelque chose que si un tour est en cours
function poursuivreMesureStockage() { return stkPasse_(false); }

function stkSuite_() {
  try { const s = JSON.parse(PropertiesService.getScriptProperties().getProperty('STOCKAGE_SUITE') || 'null'); return s && typeof s === 'object' ? s : null; }
  catch (e) { return null; }
}
function stkPasse_(peutCommencer) {
  if (!peutCommencer && !stkSuite_()) return 'Rien à poursuivre : aucun tour de mesure en cours.';
  if (!stkPrendre_()) return 'Une mesure est déjà en cours : rien n’a été fait.';
  let message;
  try { message = stkMesurer_(); }
  catch (e) {
    message = 'Mesure arrêtée : ' + (e && e.message ? e.message : e);
    console.error('mesurerStockage :', message);
  } finally { stkRendre_(); }
  Logger.log(message);
  return message;
}

function stkMesurer_() {
  const debut = chronoMs_(), depasse = () => chronoMs_() - debut > STK_DUREE_MAX_MS;
  const props = PropertiesService.getScriptProperties();
  // 1. La place du compte (lue à chaque passage) et les alertes, AVANT tout contrôle d'onglet : un onglet modifié à la
  //    main arrête le détail par chantier, jamais l'alerte de place
  const place = STK_PLACE_ = placeCompte_(), maintenant = maintenant_();
  const alerte = stkAlertes_(place);
  const sh = feuilleStockage_();          // titres contrôlés avant toute écriture
  try { feuillePurges_(); feuillePurgesDetail_(); }
  catch (e) {
    // L'onglet Stockage, lui, est bon : son état reste juste (place, alerte), et il dit pourquoi le détail s'arrête
    if (e && e.ongletModifie) sh.getRange(1, 2, 4, 1).setValues([[stkEtat_(place, alerte, '') + ' ⚠ Détail par chantier arrêté : ' + e.message], [stkPlaceTexte_(place)],
      [new Date(maintenant)], [stkSource_(place)]].map(l => l.map(cellule_)));
    throw e;
  }
  const dates = stkDatesTermine_();
  // 2. Le tour : commencé ici, ou repris
  const liste = stkUnites_();
  let suite = stkSuite_();
  if (!suite) {
    suite = { debut: maintenant, apres: '', faits: 0, octets: 0, fichiers: 0, incomplets: 0, octetsRacine: 0,
      tech: { octets: 0, fichiers: 0, noms: [] }, orph: { octets: 0, fichiers: 0, noms: [] }, racine: false,
      enCours: { n: 0, octets: 0 } };   // chantiers « En cours » mesurés en entier pendant ce tour
  }
  const cats = stkCategories_(), ctx = prgContexte_(liste.chantiers, cats);
  const date = new Date(maintenant);
  let fini = true, faitsCePassage = 0;
  // Les fichiers posés directement à la racine (dossiers.json…) : comptés avec les dossiers techniques
  if (!suite.racine) {
    const it = liste.racine.getFiles();
    while (it.hasNext()) { const f = it.next(); if (!f.isTrashed()) { const t = Number(f.getSize()) || 0; suite.tech.octets += t; suite.tech.fichiers++; suite.octetsRacine += t; suite.fichiers++; } }
    suite.racine = true;
  }
  for (let i = 0; i < liste.unites.length; i++) {
    const u = liste.unites[i];
    if (suite.apres && u.id <= suite.apres) continue;      // déjà mesuré lors d'un passage précédent
    if (depasse()) { fini = false; break; }
    const inv = stkInventaire_(u.dossier, cats, depasse, u.type === 'chantier', ctx.idsDossiers);
    // Limite de temps au milieu d'un dossier : il sera refait en entier au passage suivant. S'il est le premier du passage,
    // il ne tiendra jamais dans un passage : ce qui a été vu est écrit, et la ligne dit que la mesure est incomplète.
    if (!inv.complet && faitsCePassage) { fini = false; break; }
    if (!inv.complet) suite.incomplets++;
    if (u.type === 'chantier') {
      const c = u.cles.length === 1 ? liste.chantiers[u.cles[0]] : null;
      if (c && c.statut === STATUTS_CHANTIER[1] && inv.complet && suite.enCours) { suite.enCours.n++; suite.enCours.octets += inv.total; }
      // Propositions de purge de ce chantier (Purges.gs) : seulement pour un dossier porté par un seul chantier
      let p = { indices: '', indicesMo: '', depot: '', texte: u.cles.length > 1 ? 'dossier porté par plusieurs chantiers : aucune purge proposée' : '' };
      if (u.cles.length === 1) {
        try { p = prgProposerChantier_(u, inv, ctx, depasse); }
        catch (e) { if (e && e.ongletModifie) throw e; p.texte = 'propositions non calculées : ' + e.message; }
      }
      if (inv.etrangers.length) p.texte = ['⚠ contient le dossier d’un autre chantier (« ' + inv.etrangers[0].nom + ' », dans « ' + inv.etrangers[0].chemin + ' ») : sors-le de là', p.texte].filter(Boolean).join(' ; ');
      stkEcrireLigne_(sh, 'chantier:' + u.id, [
        u.noms.join(' + ') + (inv.complet ? '' : ' — ⚠ mesure incomplète (dossier trop gros pour un passage)'),
        c ? c.statut : '', c && c.termine && !isNaN(c.termine) ? new Date(c.termine) : '',
        stkMo_(inv.total), stkMo_(inv.octets.carnet), stkMo_(inv.octets.fiches), stkMo_(inv.octets.photos), stkMo_(inv.octets.autres),
        inv.fichiers, p.depot, p.indices, p.indicesMo, date, p.texte]);
    } else {
      const s = u.type === 'technique' ? suite.tech : suite.orph;
      s.octets += inv.total; s.fichiers += inv.fichiers;
      if (stkCourt_(s.noms).length < STK_NOMS_MAX) s.noms.push(u.noms[0]);
    }
    // La ligne est écrite AVANT de noter où l'on en est : rien n'est perdu ni compté deux fois si l'exécution est coupée
    suite.apres = u.id; suite.faits++; suite.octets += inv.total; suite.fichiers += inv.fichiers; faitsCePassage++;
    props.setProperty('STOCKAGE_SUITE', JSON.stringify(suite));
  }
  // 3. Fin de tour : lignes d'ensemble, et « Reste du compte » (jamais avant un tour complet, jamais négatif)
  let appli, moyenne = null, marge = null;
  if (fini) {
    const special = (cle, nom, s) => stkEcrireLigne_(sh, cle, [nom, '', '', stkMo_(s.octets), '', '', '', stkMo_(s.octets), s.fichiers, '', '', '', date, '']);
    special(STK_CLE_TECHNIQUES, 'Dossiers techniques' + (suite.tech.noms.length ? ' (' + stkCourt_(suite.tech.noms) + ', fichiers de la racine)' : ' (fichiers de la racine)'), suite.tech);
    special(STK_CLE_ORPHELINS, 'Dossiers de la racine rattachés à aucun chantier' + (suite.orph.noms.length ? ' (' + suite.orph.noms.length + ') : ' + stkCourt_(suite.orph.noms) : ' : aucun'), suite.orph);
    stkEcrireLigne_(sh, STK_CLE_SANS_DOSSIER, ['Chantiers sans dossier' + (liste.sansDossier.length ? ' (' + liste.sansDossier.length + ') : ' + stkCourt_(liste.sansDossier) : ' : aucun'),
      '', '', '', '', '', '', '', '', '', '', '', date, '']);
    const total = suite.octets + (Number(suite.octetsRacine) || 0);   // tout ce qui a été mesuré dans le Drive de l'appli
    const reste = Math.max(0, place.utilise - total);
    stkEcrireLigne_(sh, STK_CLE_RESTE, [(place.source === 'DriveApp' ? 'Reste vu par DriveApp (corbeille et autres fichiers de Drive ; Gmail et Photos seulement si DriveApp les compte)'
      : 'Reste du compte (Gmail, Photos, corbeille, autres fichiers)') + (suite.incomplets ? ' — approximatif : ' + suite.incomplets + ' dossier(s) mesuré(s) en partie' : ''),
      '', '', stkMo_(reste), '', '', '', stkMo_(reste), '', '', '', '', date, '']);
    stkLignesDisparues_(sh, liste.unites);
    // La ligne « Mails envoyés de plus de 3 mois » de l'onglet Purges (Gmail compte dans les 15 Go) : jamais bloquante
    try { prgProposerMails_(ctx, depasse); } catch (e) { if (e && e.ongletModifie) throw e; console.error('prgProposerMails_ :', e && e.message); }
    appli = stkGoTexte_(total) + ' dans ' + suite.fichiers + ' fichier(s) — tour complet du ' + stkJour_(maintenant)
      + (suite.incomplets ? ' (⚠ ' + suite.incomplets + ' dossier(s) trop gros, mesuré(s) en partie)' : '');
    // Suivi de l'objectif (35 à 40 chantiers en cours) : rien si les données manquent (aucun chantier en cours mesuré, ou mesure en partie)
    const ec = suite.enCours;
    if (ec && ec.n > 0 && ec.octets > 0 && !suite.incomplets) {
      const poids = ec.octets / ec.n, prudent = poids * STK_MARGE_FIN_DE_CHANTIER;
      moyenne = String(stkMo_(poids)).replace('.', ',') + ' Mo (moyenne de ' + ec.n + ' chantier(s) en cours, mesuré(s) le ' + stkJour_(maintenant) + ')';
      // place qui reste avant le seuil d'alerte, divisée par le poids prudent d'un chantier (arrondi vers le bas)
      const libre = place.limite * STK_SEUIL_ALERTE / 100 - place.utilise;
      marge = libre <= 0 ? 'Le seuil de ' + STK_SEUIL_ALERTE + ' % est atteint : plus de place pour un chantier de plus sans purge.'
        : 'À ce rythme, place pour environ ' + Math.floor(libre / prudent) + ' chantier(s) en cours de plus avant ' + STK_SEUIL_ALERTE
          + ' % (calcul prudent : chaque nouveau chantier compté ' + String(stkMo_(prudent)).replace('.', ',') + ' Mo).';
    }
    props.deleteProperty('STOCKAGE_SUITE');
  } else {
    appli = 'Mesure en cours : ' + suite.faits + ' dossier(s) sur ' + liste.unites.length + ' (la suite au prochain passage)';
    props.setProperty('STOCKAGE_SUITE', JSON.stringify(suite));
  }
  // 4. Le haut de l'onglet
  const pct = Math.floor(place.pourcent);
  const etat = stkEtat_(place, alerte, fini ? '' : 'Mesure en cours : ' + suite.faits + ' dossier(s) sur ' + liste.unites.length);
  const source = stkSource_(place);
  const inconnu = 'non connu sans le service avancé Drive';
  const enCours = Object.keys(liste.chantiers).filter(k => liste.chantiers[k].statut === STATUTS_CHANTIER[1]).length;
  // Tour pas fini : le poids moyen et la place pour d'autres chantiers restent ceux du dernier tour complet
  const avant = fini ? null : sh.getRange(STK_R.moyenne, 2, 2, 1).getValues();
  sh.getRange(1, 2, STK_RESUME.length, 1).setValues([[etat], [stkPlaceTexte_(place)], [date], [source],
    [place.drive == null ? inconnu : stkGoTexte_(place.drive)],
    [place.drive == null ? inconnu : stkGoTexte_(Math.max(0, place.utilise - place.drive))],
    [place.corbeille == null ? inconnu : stkGoTexte_(place.corbeille)],
    [appli], [enCours], [fini ? (moyenne || '') : avant[0][0]], [fini ? (marge || '') : avant[1][0]], [STK_RAPPEL]].map(l => l.map(cellule_)));
  return (fini ? 'Tour de mesure terminé' : 'À suivre') + ' : ' + suite.faits + ' dossier(s) mesuré(s) sur ' + liste.unites.length + ', place utilisée ' + pct + ' % (' + place.source + ').'
    + (alerte.envoye ? ' Mail d’alerte envoyé (seuil ' + alerte.seuil + ' %).' : '')
    + (dates.posees || dates.effacees ? ' Dates « Terminé » : ' + dates.posees + ' posée(s), ' + dates.effacees + ' effacée(s).' : '');
}

// La phrase d'état du haut de l'onglet. tour : « Mesure en cours : n dossier(s) sur m », ou '' si le tour est fini.
// Au-dessus d'un seuil, l'alerte passe toujours en premier, même pendant un tour de plusieurs nuits.
function stkEtat_(place, alerte, tour) {
  const pct = Math.floor(place.pourcent);
  if (alerte.seuil === STK_SEUIL_CRITIQUE) return 'URGENT : ' + pct + ' % — à 100 %, plus aucun mail ne part ni n’arrive. Libère de la place (onglet « Purges »).' + (tour ? ' ' + tour + '.' : '');
  if (alerte.seuil) return 'Attention : ' + pct + ' % (alerte à ' + STK_SEUIL_ALERTE + ' %) — il est temps de purger (onglet « Purges »).' + (tour ? ' ' + tour + '.' : '');
  return tour ? tour + ' — place utilisée : ' + pct + ' % (alerte à ' + STK_SEUIL_ALERTE + ' %)' : 'Tout va bien : ' + pct + ' % (alerte à ' + STK_SEUIL_ALERTE + ' %)';
}
function stkSource_(place) {
  return place.source !== 'DriveApp' ? 'Service avancé Drive : total du compte (Drive, Gmail et Photos)'
    : 'DriveApp : Google ne garantit pas que ce chiffre compte Gmail et Photos — à comparer avec one.google.com/storage'
      + (place.erreurAvance ? ' (service avancé Drive en panne : ' + place.erreurAvance + ')' : ' (service avancé Drive non activé)');
}

// Fin de tour : la ligne d'un dossier de chantier qui n'existe plus (mis à la corbeille, sorti de la racine) le dit
function stkLignesDisparues_(sh, unites) {
  const derniere = sh.getLastRow();
  if (derniere <= STK_LIGNE_TITRES) return;
  const presents = {};
  unites.forEach(u => { presents['chantier:' + u.id] = true; });
  const n = derniere - STK_LIGNE_TITRES;
  const cles = sh.getRange(STK_LIGNE_TITRES + 1, COL_K.cle, n, 1).getValues(), textes = sh.getRange(STK_LIGNE_TITRES + 1, COL_K.purge, n, 1).getValues();
  const DISPARU = 'dossier disparu de Drive (corbeille, ou déplacé) : chiffres de l’ancienne mesure';
  cles.forEach((c, i) => {
    const cle = String(c[0]);
    if (/^chantier:/.test(cle) && !presents[cle] && String(textes[i][0]) !== DISPARU) sh.getRange(STK_LIGNE_TITRES + 1 + i, COL_K.purge).setValue(DISPARU);
  });
}

// Contrôles du lot 5, ajoutés à verifierConfig()
function verifierStockage_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), lignes = [];
  const ok = (cond, texte) => lignes.push((cond ? '✅ ' : '❌ ') + texte);
  const sh = ss.getSheetByName(SHEET_STOCKAGE), p = ss.getSheetByName(SHEET_PURGES), d = ss.getSheetByName(SHEET_PURGES_DETAIL);
  ok(!!sh && stkTitresBons_(sh), 'Onglet « ' + SHEET_STOCKAGE + ' » (sinon lancer installerLot5Test ou installerLot5Production)');
  ok(!!p && noteTitresBons_(p, PRG_ENTETES), 'Onglet « ' + SHEET_PURGES + ' »');
  ok(!!d && noteTitresBons_(d, PRG_DETAIL_ENTETES), 'Onglet « ' + SHEET_PURGES_DETAIL + ' »');
  const ch = ss.getSheetByName(SHEET_CHANTIERS);
  ok(!!ch && ch.getLastColumn() >= 10 && String(ch.getRange(1, 10).getValue()).trim() === ENTETES_CHANTIERS_9A[5],
    'Onglet Chantiers : colonne J « ' + ENTETES_CHANTIERS_9A[5] + ' » (sans elle, aucune purge de chantier terminé n’est proposée)');
  try {
    const place = placeCompte_();
    lignes.push('Place du compte : ' + stkPlaceTexte_(place) + ' — source : ' + place.source
      + (place.source === 'DriveApp' ? ' (service avancé Drive non activé : chiffre à comparer avec one.google.com/storage)' : ''));
  } catch (e) { ok(false, 'Place du compte illisible : ' + e.message); }
  lignes.push((prgGmailPresent_() ? '✅ ' : '➖ ') + 'Service avancé Gmail (ligne « ' + PRG_QUOI.mails + ' » de l’onglet Purges)' + (prgGmailPresent_() ? '' : ' : absent, cette ligne ne sera pas proposée (éditeur → Services → Gmail API)'));
  const suite = stkSuite_();
  if (suite) lignes.push('Mesure du stockage : un tour est en cours (' + suite.faits + ' dossier(s) faits)');
  return lignes.join('\n');
}

// ████ Purges.gs ████
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
// LOT 5 — PURGES : libérer la place des chantiers terminés et des anciens indices du carnet, sans rien perdre.
// Les fiches sont d'abord recopiées dans le dossier du chantier sur le PC (que MEGA sauvegarde). La mesure et les alertes sont dans Stockage.gs.
//
// CE QUE CE FICHIER NE FAIT JAMAIS :
//   - aucune suppression définitive : il met à la CORBEILLE de Drive (30 jours), rien d'autre ;
//   - aucune mise à la corbeille sans une case cochée par Franck dans l'onglet « Purges » ;
//   - jamais le dossier d'un chantier, jamais le relevé releve-pc.json, jamais un fichier hors des dossiers de l'appli ;
//   - il ne prend jamais le verrou du script (celui des fiches) : une purge ne retarde jamais une fiche.
//
// Deux sortes de lignes dans l'onglet « Purges », proposées par la mesure de la nuit (prgProposerChantier_) :
//   « Anciens indices du carnet » : les dossiers de documents que carnet.json connaît et qu'AUCUN document montré dans
//       l'appli ne désigne (même fonction que le carnet des téléphones : carnetDocuments_) ;
//   « Chantier terminé » : fiches et photos (fichier par fichier, comparées une à une au relevé releve-pc.json du
//       programme du PC), puis le carnet (dossier de chaque document, carnet.json en dernier).
// traiterPurges() (toutes les 30 minutes) traite les cases : elle sort tout de suite s'il n'y a rien à faire ; sinon
// elle REVÉRIFIE tout, écrit chaque élément « à faire » dans « Purges détail » AVANT de le mettre à la corbeille,
// puis le marque « fait ». La case « Annuler » (25 jours) sort de la corbeille exactement ce que la ligne y a mis.
// Chaque ligne a une clé fixe (dernière colonne) : le serveur la retrouve par sa clé, même si Franck trie l'onglet,
// et n'efface ni ne déplace jamais une ligne.
// Plan : docs/lot5-plan.md (chapitre 4). Décisions : D5-… (DECISIONS.md).
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
const SHEET_PURGES = 'Purges';
const SHEET_PURGES_DETAIL = 'Purges détail';
const PRG_RELEVE = 'releve-pc.json';        // relevé de présence écrit par le programme du PC (seul nom accepté)
// Durée de conservation dans Drive après la clôture : un chantier « Terminé » n'est proposé à la purge qu'au bout de ce
// nombre de jours (décision de Franck du 14/11/2026 ; à changer ici, et nulle part ailleurs, s'il veut une autre durée)
const PRG_JOURS_APRES_TERMINE = 30;
// Le relevé releve-pc.json est refait par la recopie automatique du PC (toutes les heures), donc au moins une fois par jour :
const PRG_RELEVE_PROPOSITION_JOURS = 7;     // âge maximal du relevé pour PROPOSER la purge d'un chantier terminé
const PRG_RELEVE_PURGE_HEURES = 48;         // … et au moment où la case est traitée
const PRG_FICHIER_A_VOIR = 'CHANTIERPRO - A VOIR.txt';   // sur le PC : le fichier où la recopie automatique dit ce qui ne va pas
const PRG_ANNULATION_JOURS = 25;            // la case « Annuler » sert 25 jours
const PRG_CORBEILLE_JOURS = 30;             // Drive vide sa corbeille au bout de 30 jours : la place est libérée à ce moment-là
const PRG_PAQUET = 10;                      // fichiers (ou dossiers du carnet) journalisés puis mis à la corbeille par paquet
const PRG_MAX_MINUTES_JOUR = 30;            // temps passé à purger, par jour, toutes exécutions confondues (quota de 90 min de déclencheurs)
const PRG_DEPOT_RECENT_H = 24;              // un dossier du carnet modifié depuis moins de 24 h n'est pas touché (dépôt en cours ?)
const PRG_VERROU_MS = 7 * 60 * 1000;
const PRG_JOUR_MS = 24 * 3600 * 1000;
const PRG_QUOI = { indices: 'Anciens indices du carnet', termine: 'Chantier terminé', mails: 'Mails envoyés de plus de 3 mois' };
const PRG_COURT = { indices: 'anciens indices', termine: 'chantier terminé', mails: 'mails envoyés' };
const PRG_ETAT = { propose: 'Proposé', impossible: 'Impossible', enCours: 'En cours', fait: 'Fait', mail: 'Fait (mail à envoyer)',
  annulation: 'Annulation en cours', annule: 'Annulé' };
const PRG_ENTETES = ['Chantier', 'Quoi', 'Poids (Mo)', 'Fichiers', 'Possible ?', 'Pourquoi (ou ce qui manque)', 'Mettre à la corbeille', 'État', 'Message',
  'Mis à la corbeille le', 'Fichiers mis à la corbeille', 'Place libérée le', 'Annuler', 'Annulation possible jusqu’au', 'Mise à jour le', 'Clé (ne pas modifier)'];
const COL_P = { chantier: 1, quoi: 2, poids: 3, fichiers: 4, possible: 5, pourquoi: 6, corbeille: 7, etat: 8, message: 9, faitLe: 10, nbFaits: 11,
  libere: 12, annuler: 13, jusquau: 14, maj: 15, cle: 16 };
const PRG_COLONNES_TEXTE = [COL_P.chantier, COL_P.quoi, COL_P.possible, COL_P.pourquoi, COL_P.etat, COL_P.message, COL_P.cle];
const PRG_COLONNES_DATE = [COL_P.faitLe, COL_P.libere, COL_P.jusquau, COL_P.maj];
const PRG_DETAIL_ENTETES = ['Clé de la ligne', 'Type', 'Identifiant', 'Chemin', 'Taille (octets)', 'Fichiers', 'Noté le', 'État', 'Mis à jour le'];
const COL_D = { cle: 1, type: 2, id: 3, chemin: 4, taille: 5, fichiers: 6, note: 7, etat: 8, maj: 9 };
const PRG_RECOPIE = 'vérifie que la recopie automatique tourne sur le PC (fichier « ' + PRG_FICHIER_A_VOIR + ' »)';
const PRG_AVANT_DE_COCHER = 'Avant de cocher : vérifie sur le PC que MEGA a fini de sauvegarder le dossier du chantier. Le relevé devra avoir moins de '
  + PRG_RELEVE_PURGE_HEURES + ' heures au moment du traitement. Après la mise à la corbeille, la place n’est rendue que ' + PRG_CORBEILLE_JOURS + ' jours plus tard.';

// ── Onglets (titres contrôlés avant toute lecture et toute écriture) ──
function prgFeuille_(nom, entetes, colonnesTexte, colonnesDate, avertir) {
  const existait = !!SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nom);
  const sh = noteFeuille_(nom, entetes, colonnesTexte);
  if (!existait) {
    const lignes = Math.max(1, sh.getMaxRows() - 1);
    colonnesDate.forEach(c => sh.getRange(2, c, lignes, 1).setNumberFormat('dd/MM/yyyy HH:mm'));
    avertir.forEach(x => stkAvertir_(sh.getRange(1, x[0], sh.getMaxRows(), x[1]), 'Colonnes remplies par Loué App : ne pas les modifier (seules les cases se cochent ; le tri est permis).'));
  }
  if (!noteTitresBons_(sh, entetes)) throw stkOngletModifie_(nom);
  return sh;
}
function feuillePurges_() {
  // avertissement sur tout sauf les deux colonnes de cases
  return prgFeuille_(SHEET_PURGES, PRG_ENTETES, PRG_COLONNES_TEXTE, PRG_COLONNES_DATE,
    [[1, COL_P.corbeille - 1], [COL_P.etat, COL_P.annuler - COL_P.etat], [COL_P.jusquau, COL_P.cle - COL_P.jusquau + 1]]);
}
function feuillePurgesDetail_() {
  return prgFeuille_(SHEET_PURGES_DETAIL, PRG_DETAIL_ENTETES, [COL_D.cle, COL_D.type, COL_D.id, COL_D.chemin, COL_D.etat], [COL_D.note, COL_D.maj],
    [[1, PRG_DETAIL_ENTETES.length]]);
}
// Toutes les lignes de l'onglet Purges : [{ ligne, r }] (lignes sans clé ignorées)
function prgLignes_(sh) {
  const derniere = sh.getLastRow();
  if (derniere < 2) return [];
  return sh.getRange(2, 1, derniere - 1, PRG_ENTETES.length).getValues().map((r, i) => ({ ligne: i + 2, r: r })).filter(x => String(x.r[COL_P.cle - 1] || ''));
}
// Ligne d'une clé (0 si absente). Relu avant chaque écriture : Franck peut avoir trié l'onglet entre-temps.
function prgLigne_(sh, cle) {
  const derniere = sh.getLastRow();
  if (derniere < 2) return 0;
  const cles = sh.getRange(2, COL_P.cle, derniere - 1, 1).getValues();
  for (let i = 0; i < cles.length; i++) if (String(cles[i][0]) === cle) return i + 2;
  return 0;
}
// Écrit des cellules de la ligne d'une clé : { numéroDeColonne: valeur }. Rien d'autre n'est touché sur la ligne.
// siLibre : ne rien écrire si la ligne est entre-temps passée « En cours », « Annulation en cours » ou « Fait » (la mesure
// de la nuit et le traitement des cases peuvent se croiser).
function prgEcrire_(sh, cle, cellules, siLibre) {
  const ligne = prgLigne_(sh, cle);
  if (!ligne) return false;
  if (siLibre) { const e = sh.getRange(ligne, COL_P.etat).getValue(); if (prgEstFait_(e) || prgEstOccupe_(e)) return false; }
  cellules[COL_P.maj] = new Date(maintenant_());
  Object.keys(cellules).forEach(c => sh.getRange(ligne, Number(c)).setValue(cellule_(cellules[c])));
  return true;
}
// Clé d'une ligne : nature | chantier | identifiant du dossier | numéro (1, puis 2 quand une purge faite est suivie d'une autre)
function prgCleBase_(nature, c, idDossier) { return nature + '|' + c.cle + '|' + idDossier; }
function prgLireCle_(cle) {
  const m = String(cle).split('|');
  if (m.length < 4 || !PRG_QUOI[m[0]] || !/^\d+$/.test(m[m.length - 1])) return null;
  return { nature: m[0], chantier: m.slice(1, m.length - 2).join('|'), dossier: m[m.length - 2], n: Number(m[m.length - 1]) };
}
function prgEstFait_(etat) { return /^fait/i.test(String(etat)); }
function prgEstOccupe_(etat) { return /^(en cours|annulation en cours)/i.test(String(etat)); }

// ── Ce que le serveur sait, lu une fois par exécution ──
function prgEnvironnement_() {
  const ou = environnementReel_();
  if (ou.env === 'INCOHERENT') return 'environnement incohérent (la propriété ENVIRONNEMENT et le nom du Sheet ne disent pas la même chose) : aucune purge';
  let nom;
  try { nom = DriveApp.getFolderById(driveRootId_()).getName(); } catch (e) { return 'dossier racine du Drive introuvable : aucune purge'; }
  // La copie TEST et la production sont dans le même compte : la racine doit être celle de CET environnement
  if (ou.env === 'TEST' && !/TEST/i.test(nom)) return 'ce serveur est la copie TEST, mais son dossier racine ne s’appelle pas « … TEST … » : aucune purge';
  if (ou.env === 'PRODUCTION' && /TEST/i.test(nom)) return 'ce serveur est la production, mais son dossier racine s’appelle « … TEST … » : aucune purge';
  return '';
}
function prgContexte_(chantiers, cats) {
  let planning = '';
  try { planning = drivePlanningId_(); } catch (e) {}
  const lignesDossiers = stkLignesDossiers_(), idsDossiers = {};
  lignesDossiers.forEach(l => { if (l.id && !idsDossiers[l.id]) idsDossiers[l.id] = l.chantier; });   // identifiant de dossier → chantier
  return { racineId: driveRootId_(), planningId: planning, chantiers: chantiers || stkChantiers_(), lignesDossiers: lignesDossiers, idsDossiers: idsDossiers,
    cats: cats || stkCategories_(), carnetChemin: stkConf_().documents.carnet, env: prgEnvironnement_(), sousRacine: {} };
}

// Vrai si TOUS les dossiers qui contiennent l'élément mènent au dossier « cible » (jamais vrai pour la cible elle-même)
function prgDescendDe_(el, cibleId, cache) {
  const monter = (x, niveau) => {
    if (niveau > 25) return false;
    const it = x.getParents();
    let n = 0, bon = true;
    while (it.hasNext()) {
      const p = it.next(), id = p.getId();
      n++;
      if (id === cibleId) continue;
      if (cache[id] === undefined) { cache[id] = false; cache[id] = monter(p, niveau + 1); }
      if (!cache[id]) bon = false;
    }
    return n > 0 && bon;
  };
  return el.getId() !== cibleId && monter(el, 0);
}

// §4.1 — Le dossier du chantier : une ligne explicite de « Dossiers chantiers », sans « À vérifier », dont l'identifiant
// n'est porté par aucun autre chantier ; jamais par ressemblance de nom ; et bien dans le Drive de cet environnement.
function prgDossierSur_(c, ctx) {
  const non = raison => ({ ok: false, raison: raison });
  if (ctx.env) return non(ctx.env);
  if (!c || !c.lignes) return non('chantier absent de l’onglet Chantiers');
  if (c.lignes > 1) return non('deux lignes portent ce nom dans l’onglet Chantiers : corrige-le');
  const lignes = ctx.lignesDossiers.filter(l => l.cle === c.cle && l.id);
  if (!lignes.length) return non('le dossier de ce chantier n’est pas noté dans l’onglet « ' + SHEET_DOSSIERS + ' » (il n’est jamais pris par ressemblance de nom) : ajoute-y une ligne avec son identifiant');
  const ids = lignes.map(l => l.id).filter((x, i, t) => t.indexOf(x) === i);
  if (ids.length > 1) return non('plusieurs dossiers sont notés pour ce chantier dans « ' + SHEET_DOSSIERS + ' » : n’en garde qu’un');
  if (lignes.some(l => l.aVerifier)) return non('la ligne de ce chantier dans « ' + SHEET_DOSSIERS + ' » porte la mention « À vérifier » : vérifie que c’est le bon dossier, puis efface cette mention');
  const autres = ctx.lignesDossiers.filter(l => l.id === ids[0] && l.cle !== c.cle);
  if (autres.length) return non('le même dossier est noté pour un autre chantier (« ' + autres[0].chantier + ' ») dans « ' + SHEET_DOSSIERS + ' »');
  let d;
  try { d = DriveApp.getFolderById(ids[0]); } catch (e) { return non('le dossier noté dans « ' + SHEET_DOSSIERS + ' » est introuvable dans Drive'); }
  if (d.isTrashed()) return non('le dossier du chantier est à la corbeille');
  if (ids[0] === ctx.racineId || ids[0] === ctx.planningId || estDossierTechnique_(d)) return non('le dossier noté dans « ' + SHEET_DOSSIERS + ' » n’est pas un dossier de chantier');
  if (!prgDescendDe_(d, ctx.racineId, ctx.sousRacine)) return non('le dossier du chantier n’est pas dans le Drive de cet environnement');
  const dessus = prgChantierAuDessus_(d, ctx);
  if (dessus) return non('le dossier de ce chantier est rangé dans le dossier d’un autre chantier (« ' + dessus + ' ») : sors-le de là');
  return { ok: true, dossier: d, id: ids[0] };
}
// Le dossier est-il rangé, à n'importe quelle profondeur, dans le dossier d'un autre chantier ? Rend le nom de ce chantier, ou ''.
function prgChantierAuDessus_(dossier, ctx) {
  let niveau = [dossier];
  for (let n = 0; n < 25 && niveau.length; n++) {
    const suivants = [];
    for (let i = 0; i < niveau.length; i++) {
      const it = niveau[i].getParents();
      while (it.hasNext()) {
        const p = it.next(), id = p.getId();
        if (id === ctx.racineId) continue;
        if (ctx.idsDossiers[id]) return ctx.idsDossiers[id];
        suivants.push(p);
      }
    }
    niveau = suivants;
  }
  return '';
}

// §4.3-1 — « Terminé » depuis au moins PRG_JOURS_APRES_TERMINE jours : '' si c'est le cas, sinon ce qui manque
function prgTermineDepuis_(c) {
  if (!c || c.statut !== STATUTS_CHANTIER[2]) return 'le chantier n’est pas au statut « Terminé »';
  if (c.termine === null) return 'pas de date « Terminé » dans l’onglet Chantiers (elle se pose toute seule à la prochaine mesure, puis il faut attendre ' + PRG_JOURS_APRES_TERMINE + ' jours)';
  if (isNaN(c.termine)) return 'date « Terminé » illisible dans l’onglet Chantiers : écris-la sous la forme 31/12/2026';
  const maintenant = maintenant_();
  if (c.termine > maintenant) return 'date « Terminé » dans le futur (' + stkJour_(c.termine) + ') : elle est ignorée, corrige-la';
  const possible = c.termine + PRG_JOURS_APRES_TERMINE * PRG_JOUR_MS;
  if (possible > maintenant) return 'terminé depuis le ' + stkJour_(c.termine) + ' : purge possible à partir du ' + stkJour_(possible) + ' (' + PRG_JOURS_APRES_TERMINE + ' jours après la clôture)';
  return '';
}

// §4.3-2 — Le relevé releve-pc.json : ce qui est dans le dossier du chantier sur le PC (format : docs/contrat-skills.md) à la racine du dossier du chantier.
// ageMaxMs : âge maximal du relevé, en millisecondes. Rend { ok, raison, lignes: { '/chemin': [tailles] }, date }.
function prgReleve_(dossier, c, ageMaxMs) {
  const non = raison => ({ ok: false, raison: raison });
  const relancer = ' : ' + PRG_RECOPIE + ', puis attends la prochaine mesure';
  const it = dossier.getFilesByName(PRG_RELEVE), trouves = [];
  while (it.hasNext()) { const f = it.next(); if (!f.isTrashed()) trouves.push(f); }
  if (!trouves.length) return non('pas de relevé « ' + PRG_RELEVE + ' » dans le dossier du chantier' + relancer);
  if (trouves.length > 1) return non('deux relevés « ' + PRG_RELEVE + ' » dans le dossier du chantier : supprime le plus ancien' + relancer);
  let lu;
  try { lu = JSON.parse(trouves[0].getBlob().getDataAsString('UTF-8')); } catch (e) { return non('relevé « ' + PRG_RELEVE + ' » illisible' + relancer); }
  if (!lu || typeof lu !== 'object' || Number(lu.version) !== 1 || !Array.isArray(lu.fichiers)) return non('relevé « ' + PRG_RELEVE + ' » d’un format inconnu' + relancer);
  if (typeof lu.chantier !== 'string' || cleChantier_(stkNfc_(lu.chantier)) !== cleChantier_(stkNfc_(c.nom))) {
    return non('le relevé « ' + PRG_RELEVE + ' » est celui d’un autre chantier (« ' + String(lu.chantier).slice(0, 80) + ' ») : rien n’est proposé');
  }
  const date = typeof lu.releve_le === 'string' ? Date.parse(lu.releve_le) : NaN;
  if (isNaN(date)) return non('date du relevé illisible' + relancer);
  const maintenant = maintenant_();
  if (date > maintenant + 3600 * 1000) return non('relevé daté du futur (' + stkJour_(date) + ') : vérifie l’horloge du PC' + relancer);
  const limite = ageMaxMs >= 3 * PRG_JOUR_MS ? Math.round(ageMaxMs / PRG_JOUR_MS) + ' jours' : Math.round(ageMaxMs / 3600000) + ' heures';
  if (maintenant - date > ageMaxMs) return non('relevé du ' + texteDate_(date) + ' : il a plus de ' + limite + relancer);
  const lignes = {};
  for (let i = 0; i < lu.fichiers.length; i++) {
    const f = lu.fichiers[i];
    if (!f || typeof f.chemin !== 'string' || typeof f.taille !== 'number' || !(f.taille >= 0)) return non('relevé « ' + PRG_RELEVE + ' » mal rempli (ligne ' + (i + 1) + ')' + relancer);
    const cle = '/' + stkNfc_(f.chemin);   // accents comparés sans tenir compte de leur codage
    (lignes[cle] = lignes[cle] || []).push(f.taille);
  }
  return { ok: true, raison: '', lignes: lignes, date: date };
}
// §4.3-3 — Chaque fiche du Drive correspond à UNE ligne distincte du relevé : même chemin, même taille.
function prgComparer_(liste, releve) {
  const reste = {}, vus = {}, r = { absents: [], tailles: [], doublons: [] };
  Object.keys(releve.lignes).forEach(k => { reste[k] = releve.lignes[k].slice(); });
  liste.forEach(f => {
    const cle = '/' + f.chemin;
    if (vus[cle]) { if (r.doublons.indexOf(f.chemin) < 0) r.doublons.push(f.chemin); }
    vus[cle] = true;
    const t = reste[cle];
    if (!t) { r.absents.push(f.chemin); return; }
    const i = t.indexOf(f.taille);
    if (i < 0) { r.tailles.push(f.chemin); return; }
    t.splice(i, 1);   // une ligne du relevé ne sert qu'une fois
  });
  return r;
}
// §4.3-4 — Envois en attente ou abandonnés pour ce chantier (onglet « Mails en attente », lu seulement)
function prgEnvoisEnAttente_(c) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_ATTENTE);
  if (!sh || sh.getLastRow() < 2) return 0;
  return sh.getRange(2, 1, sh.getLastRow() - 1, 11).getValues()
    .filter(r => cleChantier_(r[2]) === c.cle && (r[10] === 'en attente' || r[10] === 'abandonné')).length;
}

// §4.2 — Le carnet d'un chantier, vu PAR DOSSIER de document, avec la même lecture que celle des téléphones.
// Rend { existe, erreur, dossier, id, maj, json, manquants: [documents montrés sans dossier], anciens: [dossiers que plus aucun document montré ne désigne],
//        tous: [dossiers connus de carnet.json], laisses: [textes] }.
// Un dossier inconnu de carnet.json (dépôt en cours, posé à la main), mal décrit, ou en double : jamais rendu.
function prgCarnet_(dossierChantier, c, ctx) {
  const r = { existe: false, erreur: '', dossier: null, id: '', maj: 0, json: null, anciens: [], tous: [], laisses: [], manquants: [] };
  const carnets = sousDossiersParChemin_(dossierChantier, ctx.carnetChemin);
  if (!carnets.length) return r;
  r.existe = true;
  if (carnets.length > 1) { r.erreur = 'deux dossiers « ' + ctx.carnetChemin + ' » dans ce chantier : le carnet n’est pas touché'; return r; }
  r.dossier = carnets[0]; r.id = r.dossier.getId();
  cacheScript_().remove('carnet:liste:1:' + r.id + ':n');   // jamais la liste gardée 10 minutes : relue dans Drive
  let lu, montres;
  try { lu = carnetListe_(r.dossier); montres = carnetDocuments_(lu.liste, c.nom, dossierChantier.getName()); }
  catch (e) { if (!e || !e.carnet) throw e; r.erreur = 'carnet : ' + e.message; return r; }
  if (lu.doublon) { r.erreur = 'deux listes « ' + CARNET_FICHIER + ' » dans le carnet : supprime la plus ancienne'; return r; }
  r.maj = lu.maj;
  const fichiers = r.dossier.getFilesByName(CARNET_FICHIER);
  while (fichiers.hasNext()) { const f = fichiers.next(); if (!f.isTrashed()) r.json = f; }
  const large = s => stkNfc_(s).trim().toLowerCase();
  const montresParNom = {}, connus = {}, douteux = {};
  montres.forEach(d => { montresParNom['/' + large(d.dossier)] = true; });
  lu.liste.documents.forEach(d => {
    if (!d || typeof d.dossier !== 'string') return;
    const bon = typeof d.id === 'string' && CARNET_NOM_SUR.test(d.id) && Array.isArray(d.pages) && !/[\/\\]/.test(d.dossier) && !!d.dossier.trim();
    if (bon) connus['/' + stkNfc_(d.dossier)] = true; else douteux['/' + large(d.dossier)] = true;
  });
  const sous = [], compte = {};
  const it = r.dossier.getFolders();
  while (it.hasNext()) {
    const d = it.next();
    if (d.isTrashed()) continue;
    const nom = stkNfc_(d.getName());
    sous.push({ id: d.getId(), nom: nom, api: d });
    compte['/' + large(nom)] = (compte['/' + large(nom)] || 0) + 1;
  }
  sous.forEach(x => {
    const cle = '/' + large(x.nom);
    if (compte[cle] > 1) r.laisses.push('« ' + x.nom + ' » (deux dossiers de ce nom)');
    else if (douteux[cle]) r.laisses.push('« ' + x.nom + ' » (mal décrit dans la liste du carnet)');
    else if (!connus['/' + x.nom]) r.laisses.push('« ' + x.nom + ' » (inconnu de la liste du carnet : dépôt en cours ?)');
    else if (prgRecent_(x.api)) r.laisses.push('« ' + x.nom + ' » (modifié depuis moins de ' + PRG_DEPOT_RECENT_H + ' heures : dépôt en cours ?)');
    else { r.tous.push(x); if (!montresParNom[cle]) r.anciens.push(x); }
  });
  // Les documents MONTRÉS dans l'appli dont le dossier d'images manque ou est à la corbeille
  montres.forEach(d => { if (!compte['/' + large(d.dossier)]) r.manquants.push({ id: String(d.id), dossier: stkNfc_(d.dossier) }); });
  return r;
}
function prgElementsCarnet_(dossiers, ctx, depasse, r) {
  const aucun = { carnet: '', photos: '', fiches: [] };
  dossiers.forEach(x => {
    const p = stkInventaire_(x.api, aucun, depasse, false, ctx.idsDossiers);
    if (!p.complet && r.raisons.indexOf(PRG_TROP_GROS) < 0) r.raisons.push(PRG_TROP_GROS);
    if (p.etrangers.length) r.raisons.push(prgEtrangers_(p.etrangers));
    r.items.push({ type: 'dossier', id: x.id, chemin: ctx.cats.carnet + '/' + x.nom, taille: p.total, fichiers: p.fichiers });
    r.octets += p.total; r.nb += p.fichiers;
  });
}
const PRG_TROP_GROS = 'dossier trop gros pour être lu en un passage : rien n’est proposé';
function prgLaisses_(car) {
  return car.laisses.length ? car.laisses.length + ' dossier(s) du carnet laissé(s) en place : ' + stkCourt_(car.laisses) : '';
}

// Un dossier de document du carnet touché depuis moins de 24 heures (lui-même ou l'un de ses fichiers) : un dépôt est
// peut-être en cours de synchronisation, il n'est ni proposé ni mis à la corbeille
function prgRecent_(dossier) {
  const limite = maintenant_() - PRG_DEPOT_RECENT_H * 3600 * 1000;
  try {
    if (dossier.getLastUpdated().getTime() > limite) return true;
    const it = dossier.getFiles();
    while (it.hasNext()) { const f = it.next(); if (!f.isTrashed() && f.getLastUpdated().getTime() > limite) return true; }
  } catch (e) { return true; }   // date illisible : dans le doute, on n'y touche pas
  return false;
}

// Garde appelée juste avant CHAQUE mise à la corbeille : '' si elle est permise, sinon la raison du refus
function prgGarde_(dossierChantier, ctx, carnet) {
  const cache = {}, idChantier = dossierChantier.getId(), idCarnet = carnet ? carnet.getId() : '';
  let sousRacine = null;   // la remontée « dossier du chantier → racine » n'est faite qu'une fois par exécution
  return (api, item) => {
    const id = api.getId();
    if (id === idChantier || id === ctx.racineId || id === ctx.planningId || id === idCarnet) return 'dossier protégé';
    if (api.getName() === PRG_RELEVE) return 'le relevé n’est jamais mis à la corbeille';
    if (api.isTrashed()) return 'déjà à la corbeille';
    if (item.type === 'fichier' && Number(api.getSize()) !== item.taille) return 'taille changée depuis la comparaison';
    if (item.type === 'dossier' || item.liste) {
      // un dossier de document, et la liste du carnet, sont directement dans le dossier du carnet
      const it = api.getParents();
      let n = 0, bon = true;
      while (it.hasNext()) { n++; if (it.next().getId() !== idCarnet) bon = false; }
      if (!idCarnet || !n || !bon) return 'hors du dossier du carnet';
    }
    if (item.type === 'dossier' && prgRecent_(api)) return 'modifié depuis moins de ' + PRG_DEPOT_RECENT_H + ' heures (dépôt en cours ?)';
    if (item.liste) {
      // carnet.json en dernier, et seulement s'il ne reste plus aucun dossier dans le carnet
      const it = carnet.getFolders();
      while (it.hasNext()) if (!it.next().isTrashed()) return 'des dossiers du carnet sont restés en place : la liste est gardée';
    }
    if (!prgDescendDe_(api, idChantier, cache)) return 'hors du dossier du chantier';
    // « descend de la racine de cet environnement » (la copie TEST et la production sont dans le même compte)
    if (sousRacine === null) sousRacine = !ctx.env && prgDescendDe_(dossierChantier, ctx.racineId, ctx.sousRacine);
    if (!sousRacine) return 'hors du Drive de cet environnement';
    return '';
  };
}
function prgEtrangers_(etrangers) {
  return 'le dossier d’un autre chantier (« ' + etrangers[0].nom + ' ») est rangé dans ce dossier (« ' + etrangers[0].chemin + ' ») : sors-le de là ; rien n’est proposé tant qu’il y est';
}

// ── Les deux examens. Chacun rend { possible, raisons, infos, items, octets, nb, dossierId, garde, carnet } ──
// items : ce qui serait mis à la corbeille, dans l'ordre. LECTURE SEULE.
function prgExaminerIndices_(c, ctx, depasse, dossierMesure) {
  const r = { possible: false, raisons: [], infos: [], items: [], octets: 0, nb: 0, dossierId: '', garde: null, carnet: null };
  const ident = prgDossierSur_(c, ctx);
  if (!ident.ok) r.raisons.push(ident.raison); else r.dossierId = ident.id;
  const dossier = ident.ok ? ident.dossier : dossierMesure;
  if (!dossier) return r;
  const car = r.carnet = prgCarnet_(dossier, c, ctx);
  if (car.erreur) { r.raisons.push(car.erreur); return r; }
  prgElementsCarnet_(car.anciens, ctx, depasse, r);
  if (prgLaisses_(car)) r.infos.push(prgLaisses_(car));
  if (!r.items.length && !r.raisons.length) r.raisons.push('aucun ancien indice à mettre à la corbeille');
  if (ident.ok) r.garde = prgGarde_(ident.dossier, ctx, car.dossier);
  r.possible = ident.ok && !r.raisons.length && r.items.length > 0;
  return r;
}
function prgExaminerTermine_(c, ctx, ageReleveMs, depasse, inv, dossierMesure) {
  const r = { possible: false, raisons: [], infos: [], items: [], octets: 0, nb: 0, dossierId: '', garde: null, carnet: null };
  const quand = prgTermineDepuis_(c);
  if (quand) r.raisons.push(quand);
  const ident = prgDossierSur_(c, ctx);
  if (!ident.ok) { r.raisons.push(ident.raison); return r; }   // sans dossier sûr, rien d'autre n'est lu
  r.dossierId = ident.id;
  const attente = prgEnvoisEnAttente_(c);
  if (attente) r.raisons.push(attente + ' envoi(s) en attente ou abandonné(s) pour ce chantier (onglet « ' + SHEET_ATTENTE + ' ») : attends qu’ils partent, ou règle-les');
  const releve = prgReleve_(ident.dossier, c, ageReleveMs);
  if (!releve.ok) r.raisons.push(releve.raison);
  if (!inv || !dossierMesure || dossierMesure.getId() !== ident.id) inv = stkInventaire_(ident.dossier, ctx.cats, depasse, true, ctx.idsDossiers);
  if (!inv.complet) r.raisons.push(PRG_TROP_GROS);
  // Le dossier d'un AUTRE chantier rangé quelque part dans celui-ci : ses fiches ne sont jamais lues comme celles de ce
  // chantier (le parcours n'y descend pas), et la purge est bloquée tant qu'il y est
  if (inv.etrangers && inv.etrangers.length) r.raisons.push(prgEtrangers_(inv.etrangers));
  if (releve.ok) {
    const cmp = prgComparer_(inv.liste, releve), exemples = t => stkCourt_(t.slice(0, 3).map(x => '« ' + x + ' »')) + (t.length > 3 ? '…' : '');
    if (cmp.doublons.length) r.raisons.push('deux fichiers de même nom dans un dossier du Drive (' + exemples(cmp.doublons) + ') : renomme-en un, puis attends la prochaine recopie du PC et la prochaine mesure');
    if (cmp.absents.length) r.raisons.push(cmp.absents.length + ' fiche(s) ou photo(s) absente(s) du relevé (' + exemples(cmp.absents) + ') : ' + PRG_RECOPIE + ', puis attends la prochaine mesure');
    if (cmp.tailles.length) r.raisons.push(cmp.tailles.length + ' fichier(s) dont la taille n’est pas celle du relevé (' + exemples(cmp.tailles) + ') : ' + PRG_RECOPIE + ', puis attends la prochaine mesure');
  }
  // Fiches et photos : fichier par fichier, seulement ceux qui viennent d'être comparés. Les dossiers restent en place.
  inv.liste.forEach(f => { r.items.push({ type: 'fichier', id: f.id, chemin: f.chemin, taille: f.taille, fichiers: 1 }); r.octets += f.taille; r.nb++; });
  // Le carnet : le dossier de chaque document, puis carnet.json en dernier
  const car = r.carnet = prgCarnet_(ident.dossier, c, ctx);
  if (car.erreur) r.raisons.push(car.erreur);
  else if (car.existe) {
    prgElementsCarnet_(car.tous, ctx, depasse, r);
    if (prgLaisses_(car)) r.infos.push(prgLaisses_(car) + ' ; la liste « ' + CARNET_FICHIER + ' » est gardée');
    else if (car.json) {
      const t = Number(car.json.getSize()) || 0;
      r.items.push({ type: 'fichier', id: car.json.getId(), chemin: ctx.cats.carnet + '/' + CARNET_FICHIER, taille: t, fichiers: 1, liste: true });
      r.octets += t; r.nb++;
    }
  }
  if (inv.nb.autres) r.infos.push(inv.nb.autres + ' fichier(s) hors des dossiers de l’appli (relevé compris) : laissé(s) en place');
  if (!r.items.length && !r.raisons.length) r.raisons.push('rien à mettre à la corbeille : ni fiche, ni photo, ni carnet dans ce dossier');
  r.garde = prgGarde_(ident.dossier, ctx, car.dossier);
  r.possible = !r.raisons.length && r.items.length > 0;
  return r;
}
function prgExaminer_(nature, c, ctx, ageReleveMs, depasse, inv, dossierMesure) {
  return nature === 'termine' ? prgExaminerTermine_(c, ctx, ageReleveMs, depasse, inv, dossierMesure) : prgExaminerIndices_(c, ctx, depasse, dossierMesure);
}
function prgPourquoi_(nature, exam) {
  const phrase = t => t.charAt(0).toUpperCase() + t.slice(1);
  if (exam.possible && exam.pourquoi) return exam.pourquoi;
  if (exam.possible) {
    return ['Possible : ' + exam.nb + ' fichier(s) partiraient à la corbeille.'].concat(exam.infos.map(x => phrase(x) + '.'))
      .concat(nature === 'termine' ? [PRG_AVANT_DE_COCHER] : ['Ces indices ne sont plus montrés dans l’appli ; les PDF d’origine sont dans le dossier du chantier sur le PC.']).join(' ');
  }
  return exam.raisons.concat(exam.infos).map(x => phrase(x) + '.').join(' ');
}

// ── Propositions : appelée par la mesure de la nuit pour chaque dossier porté par UN chantier ──
// Rend ce que l'onglet « Stockage » affiche : { indices, indicesMo, depot, texte }.
function prgProposerChantier_(u, inv, ctx, depasse) {
  const sh = feuillePurges_();
  const c = ctx.chantiers[u.cles[0]] || { nom: u.noms[0], cle: u.cles[0], statut: '', termine: null, lignes: 0 };
  const rendu = { indices: '', indicesMo: '', depot: '', texte: '' }, textes = [];
  const exI = prgExaminerIndices_(c, ctx, depasse, u.dossier);
  const carnetLu = exI.carnet && exI.carnet.existe && !exI.carnet.erreur;
  if (carnetLu) {
    rendu.depot = exI.carnet.maj ? new Date(exI.carnet.maj) : '';
    rendu.indices = exI.items.length; rendu.indicesMo = stkMo_(exI.octets);
  }
  textes.push(prgProposer_(sh, 'indices', c, u.id, exI, exI.items.length > 0));
  // Un document MONTRÉ dans l'appli dont le dossier d'images manque ou est à la corbeille (un ancien indice purgé redevient
  // le document montré quand le nouvel indice est retiré) : dit dans Stockage, et sur la ou les lignes « Fait » qui ont mis
  // ce dossier à la corbeille (retrouvées par le journal) — jamais sur une ligne « Proposé », où « Annuler » ne ferait rien
  if (carnetLu && exI.carnet.manquants.length) {
    const ids = stkCourt_(exI.carnet.manquants.map(x => x.id)), chemins = {}, cles = {};
    exI.carnet.manquants.forEach(x => { chemins['/' + ctx.cats.carnet + '/' + x.dossier] = true; });
    const shD = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_PURGES_DETAIL);
    if (shD) prgDetail_(shD).forEach(x => { if (String(x.r[COL_D.etat - 1]) === 'fait' && chemins['/' + x.r[COL_D.chemin - 1]]) cles['/' + x.r[COL_D.cle - 1]] = true; });
    const faites = prgLignes_(sh).filter(x => cles['/' + x.r[COL_P.cle - 1]] && prgEstFait_(x.r[COL_P.etat - 1]));
    const lesquelles = faites.map(x => '« ' + x.r[COL_P.quoi - 1] + ' »' + (stkEstDate_(x.r[COL_P.faitLe - 1]) ? ' mise à la corbeille le ' + stkJour_(x.r[COL_P.faitLe - 1].getTime()) : ''));
    textes.unshift('⚠ ' + exI.carnet.manquants.length + ' document(s) du carnet montré(s) dans l’appli sans leurs images (' + ids + ') : '
      + (faites.length ? 'coche « Annuler » sur la ligne ' + lesquelles.join(', ou ') + ' de ce chantier (onglet « ' + SHEET_PURGES + ' »), ou redépose le document'
        : 'redépose le document (aucune purge annulable ne contient ses images)'));
    const alerte = '⚠ Cette purge a emporté les images d’un document que l’appli montre de nouveau (' + ids + ') : coche « Annuler » sur CETTE ligne, ou redépose le document.';
    faites.forEach(x => {
      const message = String(x.r[COL_P.message - 1] || '');
      if (message.indexOf(alerte) > -1) return;
      const m = {};
      m[COL_P.message] = alerte + ' ' + message;
      prgEcrire_(sh, String(x.r[COL_P.cle - 1]), m);
    });
  }
  const termine = c.statut === STATUTS_CHANTIER[2];
  const active = prgActive_(prgLignes_(sh), prgCleBase_('termine', c, u.id));
  if (termine || (active && !prgEstFait_(active.r[COL_P.etat - 1]))) {
    textes.push(prgProposer_(sh, 'termine', c, u.id, prgExaminerTermine_(c, ctx, PRG_RELEVE_PROPOSITION_JOURS * PRG_JOUR_MS, depasse, inv, u.dossier), termine));
  }
  rendu.texte = textes.filter(Boolean).join(' ; ');
  return rendu;
}
// La ligne en service d'une base de clé : celle du plus grand numéro
function prgActive_(lignes, base) {
  let active = null;
  lignes.forEach(x => {
    const cle = String(x.r[COL_P.cle - 1]);
    if (cle.indexOf(base + '|') !== 0) return;
    const n = Number(cle.slice(base.length + 1));
    if (n > 0 && (!active || n > active.n)) active = { ligne: x.ligne, r: x.r, n: n, cle: cle };
  });
  return active;
}
// Plus grand numéro déjà utilisé pour cette base dans le journal « Purges détail » (une ligne « Fait » supprimée de l'onglet
// Purges ne doit jamais faire réutiliser sa clé : le journal de l'ancienne purge se mélangerait à la nouvelle)
function prgNumeroJournal_(base) {
  const shD = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_PURGES_DETAIL);
  let max = 0;
  if (!shD || shD.getLastRow() < 2) return max;
  shD.getRange(2, COL_D.cle, shD.getLastRow() - 1, 1).getValues().forEach(v => {
    const cle = String(v[0]);
    if (cle.indexOf(base + '|') !== 0) return;
    const n = Number(cle.slice(base.length + 1));
    if (n > max) max = n;
  });
  return max;
}
// Écrit la proposition : une nouvelle ligne si la base n'en a pas (ou si la précédente est « Fait » et qu'il y a de nouveau
// quelque chose), sinon ses cellules de proposition sont mises à jour. Les cases, les dates d'une purge faite, les lignes
// en cours : jamais touchées. creer : faut-il une ligne s'il n'y en a pas ?
function prgProposer_(sh, nature, c, idDossier, exam, creer) {
  const base = prgCleBase_(nature, c, idDossier), active = prgActive_(prgLignes_(sh), base);
  const etat = active ? String(active.r[COL_P.etat - 1]) : '', court = PRG_COURT[nature];
  if (active && prgEstOccupe_(etat)) return court + ' : purge en cours';
  const fait = active && prgEstFait_(etat);
  const quand = fait && stkEstDate_(active.r[COL_P.faitLe - 1]) ? ' le ' + stkJour_(active.r[COL_P.faitLe - 1].getTime()) : '';
  if (fait && !exam.items.length) return court + ' : mis à la corbeille' + quand;
  if (!active && !creer) return '';
  const cellules = {};
  cellules[COL_P.chantier] = c.nom; cellules[COL_P.quoi] = PRG_QUOI[nature];
  cellules[COL_P.poids] = stkMo_(exam.octets); cellules[COL_P.fichiers] = exam.nb;
  cellules[COL_P.possible] = exam.possible ? 'oui' : 'non'; cellules[COL_P.pourquoi] = prgPourquoi_(nature, exam);
  cellules[COL_P.etat] = exam.possible ? PRG_ETAT.propose : PRG_ETAT.impossible;
  if (!active || fait) {
    const cle = base + '|' + (Math.max(active ? active.n : 0, prgNumeroJournal_(base)) + 1), ligne = sh.getLastRow() + 1;
    stkAssurerLignes_(sh, ligne);
    PRG_COLONNES_TEXTE.forEach(col => sh.getRange(ligne, col).setNumberFormat('@'));
    sh.getRange(ligne, COL_P.corbeille).insertCheckboxes(); sh.getRange(ligne, COL_P.annuler).insertCheckboxes();
    const valeurs = PRG_ENTETES.map((t, i) => cellules[i + 1] === undefined ? '' : cellules[i + 1]);
    valeurs[COL_P.corbeille - 1] = false; valeurs[COL_P.annuler - 1] = false;
    valeurs[COL_P.maj - 1] = new Date(maintenant_()); valeurs[COL_P.cle - 1] = cle;
    sh.getRange(ligne, 1, 1, PRG_ENTETES.length).setValues([valeurs.map(cellule_)]);
  } else if (!prgEcrire_(sh, active.cle, cellules, true)) return court + ' : purge en cours';   // l'état a changé entre la lecture et l'écriture
  return court + (exam.possible ? ' : purge possible (onglet « ' + SHEET_PURGES + ' »)' : ' : purge impossible pour l’instant (onglet « ' + SHEET_PURGES + ' »)');
}

// ── Journal « Purges détail » ──
function prgElement_(type, id) { return type === 'mail' ? prgMailElement_(id) : type === 'dossier' ? DriveApp.getFolderById(id) : DriveApp.getFileById(id); }
// Les mots de la ligne et du mail, selon que la purge porte sur Drive ou sur les mails envoyés
function prgMots_(cle, texte) {
  const k = prgLireCle_(cle);
  if (!k || k.nature !== 'mails') return texte;
  return texte.replace(/fichier\(s\) ou dossier\(s\)/g, 'mail(s)').replace(/fichier\(s\)/g, 'mail(s)').replace(/corbeille de Drive/g, 'corbeille de Gmail')
    .replace(/ ; ils sont dans le dossier du chantier sur le PC/g, ' ; leurs PDF sont dans le dossier du chantier sur le PC');
}
function prgDetail_(shD) {
  const derniere = shD.getLastRow();
  return derniere < 2 ? [] : shD.getRange(2, 1, derniere - 1, PRG_DETAIL_ENTETES.length).getValues().map((r, i) => ({ ligne: i + 2, r: r }));
}
function prgEcrireDetail_(shD, ligne, etat) { shD.getRange(ligne, COL_D.etat, 1, 2).setValues([[cellule_(etat), new Date(maintenant_())]]); }
// Ce que la ligne a réellement mis à la corbeille (d'après le journal) ; « autres » : refusés ou en échec ;
// « premier » : la date de la PLUS ANCIENNE mise à la corbeille de cette purge (0 s'il n'y en a pas). Google supprime
// chaque fichier, chaque mail, 30 jours après SA mise à la corbeille : c'est cette date qui fixe les délais de la ligne.
function prgTotaux_(shD, cle) {
  const t = { elements: 0, fichiers: 0, octets: 0, autres: 0, premier: 0 };
  prgDetail_(shD).forEach(x => {
    if (String(x.r[COL_D.cle - 1]) !== cle) return;
    const etat = String(x.r[COL_D.etat - 1]);
    if (etat === 'fait') {
      t.elements++; t.fichiers += Number(x.r[COL_D.fichiers - 1]) || 0; t.octets += Number(x.r[COL_D.taille - 1]) || 0;
      const note = x.r[COL_D.note - 1];
      if (stkEstDate_(note) && (!t.premier || note.getTime() < t.premier)) t.premier = note.getTime();
    } else if (/^(refusé|échec)/.test(etat)) t.autres++;
  });
  return t;
}
// Le journal d'ABORD : chaque paquet est écrit « à faire » (et réellement enregistré : flush) avant sa première mise à la
// corbeille ; puis chaque fichier ou dossier est marqué « fait », « refusé : … » ou « échec : … ». Le temps est regardé
// avant CHAQUE mise à la corbeille : ce qui reste du paquet est alors marqué « non fait ». Rend false si le temps a manqué.
function prgExecuter_(shD, cle, items, garde, depasse) {
  for (let i = 0; i < items.length; i += PRG_PAQUET) {
    if (depasse()) return false;
    const paquet = items.slice(i, i + PRG_PAQUET), date = new Date(maintenant_());
    const debut = shD.getLastRow() + 1;
    stkAssurerLignes_(shD, debut + paquet.length - 1);
    shD.getRange(debut, 1, paquet.length, COL_D.chemin).setNumberFormat('@');
    shD.getRange(debut, 1, paquet.length, PRG_DETAIL_ENTETES.length)
      .setValues(paquet.map(x => [cle, x.type, x.id, x.chemin, x.taille, x.fichiers, date, 'à faire', date].map(cellule_)));
    SpreadsheetApp.flush();
    let coupe = false;
    const etats = paquet.map(x => {
      if (coupe || depasse()) { coupe = true; return 'non fait (temps écoulé)'; }
      try {
        const api = prgElement_(x.type, x.id), refus = garde(api, x);
        if (refus) return 'refusé : ' + refus;
        api.setTrashed(true);      // la corbeille de Drive, jamais une suppression définitive
        return 'fait';
      } catch (e) { return 'échec : ' + (e && e.message ? e.message : e); }
    });
    prgMarquer_(shD, cle, debut, paquet, etats);
    SpreadsheetApp.flush();
    if (coupe) return false;
  }
  return true;
}
// Marque un paquet. Ses lignes sont en principe là où elles viennent d'être écrites ; si l'onglet a bougé entre-temps,
// chaque ligne est retrouvée par sa clé et son identifiant.
function prgMarquer_(shD, cle, debut, paquet, etats) {
  const date = new Date(maintenant_());
  const ids = shD.getRange(debut, COL_D.id, paquet.length, 1).getValues();
  if (paquet.every((x, i) => String(ids[i][0]) === x.id)) {
    shD.getRange(debut, COL_D.etat, paquet.length, 2).setValues(etats.map(e => [cellule_(e), date]));
    return;
  }
  const lignes = prgDetail_(shD);
  paquet.forEach((x, i) => {
    const l = lignes.filter(y => String(y.r[COL_D.cle - 1]) === cle && String(y.r[COL_D.id - 1]) === x.id && String(y.r[COL_D.etat - 1]) === 'à faire')[0];
    if (l) prgEcrireDetail_(shD, l.ligne, etats[i]);
  });
}
// Reprise après une exécution coupée : une ligne restée « à faire » dit si son fichier est parti à la corbeille ou non.
// Appelée à CHAQUE traitement d'une clé, quel que soit l'état affiché par la ligne.
function prgReprendre_(shD, cle) {
  prgDetail_(shD).forEach(x => {
    if (String(x.r[COL_D.cle - 1]) !== cle || String(x.r[COL_D.etat - 1]) !== 'à faire') return;
    let etat;
    try { etat = prgElement_(String(x.r[COL_D.type - 1]), String(x.r[COL_D.id - 1])).isTrashed() ? 'fait' : 'non fait (exécution coupée)'; }
    catch (e) { etat = 'introuvable (exécution coupée)'; }
    prgEcrireDetail_(shD, x.ligne, etat);
  });
}
// Avant une nouvelle purge sur la même clé (après une annulation) : les lignes « remis » de l'annulation précédente sont
// rangées, pour que le bilan de la prochaine annulation ne compte que ses propres lignes
function prgRanger_(shD, cle) {
  prgDetail_(shD).forEach(x => {
    const etat = String(x.r[COL_D.etat - 1]);
    if (String(x.r[COL_D.cle - 1]) === cle && /^(remis|non remis)/.test(etat) && etat.indexOf(PRG_AVANT) < 0) prgEcrireDetail_(shD, x.ligne, etat + PRG_AVANT);
  });
}
const PRG_AVANT = ' — purge précédente';

// ── Verrou de la purge : une propriété datée, JAMAIS le verrou du script (celui des fiches) ──
function prgPrendre_() {
  const props = PropertiesService.getScriptProperties(), depuis = Number(props.getProperty('PURGE_EN_COURS') || 0);
  if (depuis && Math.abs(Date.now() - depuis) < PRG_VERROU_MS) return false;   // au-delà de 7 min : exécution morte, on reprend
  props.setProperty('PURGE_EN_COURS', String(Date.now()));
  return true;
}
function prgRendre_() { PropertiesService.getScriptProperties().deleteProperty('PURGE_EN_COURS'); }
// ── Plafond par jour du temps passé à purger (les 90 minutes de déclencheurs du compte servent aussi aux fiches) ──
// Propriété PURGE_TEMPS : { jour, ms }. Rend les millisecondes encore permises aujourd'hui.
function prgBudget_() {
  let t = {};
  try { t = JSON.parse(PropertiesService.getScriptProperties().getProperty('PURGE_TEMPS') || '{}') || {}; } catch (e) { t = {}; }
  return PRG_MAX_MINUTES_JOUR * 60 * 1000 - (t.jour === jour_() ? Number(t.ms) || 0 : 0);
}
function prgCompter_(ms) {
  const utilise = PRG_MAX_MINUTES_JOUR * 60 * 1000 - prgBudget_() + Math.max(0, ms);
  PropertiesService.getScriptProperties().setProperty('PURGE_TEMPS', JSON.stringify({ jour: jour_(), ms: utilise }));
}
const PRG_SUITE_DEMAIN = 'Temps de purge du jour épuisé (' + PRG_MAX_MINUTES_JOUR + ' minutes par jour, pour ne jamais gêner l’envoi des fiches) : la suite demain, toute seule.';

// ── Le traitement des cases (déclencheur dédié, toutes les 30 minutes) ──
function traiterPurges() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_PURGES);
  if (!sh || sh.getLastRow() < 2) return 'rien';
  if (!noteTitresBons_(sh, PRG_ENTETES)) { stkAlerteOnglet_(SHEET_PURGES); return 'onglet modifié'; }
  // Rien à faire (aucune case cochée, aucune purge à reprendre, aucun mail à renvoyer) : on sort tout de suite
  const lignes = prgLignes_(sh);
  const aFaire = lignes.filter(x => x.r[COL_P.corbeille - 1] === true || x.r[COL_P.annuler - 1] === true
    || prgEstOccupe_(x.r[COL_P.etat - 1]) || String(x.r[COL_P.etat - 1]) === PRG_ETAT.mail);
  if (!aFaire.length) return 'rien';
  if (!prgPrendre_()) return 'occupé';
  const debut = chronoMs_();
  let traitees = 0;
  try {
    let shD;
    try { shD = feuillePurgesDetail_(); } catch (e) { return 'onglet modifié'; }   // sans journal, aucune mise à la corbeille
    // Une clé présente deux fois (ligne copiée-collée) : aucune de ses lignes n'est traitée, elles le disent
    const compte = {}, cles = [];
    lignes.forEach(x => { const k = '/' + x.r[COL_P.cle - 1]; compte[k] = (compte[k] || 0) + 1; });
    aFaire.forEach(x => {
      const cle = String(x.r[COL_P.cle - 1]);
      if (compte['/' + cle] > 1) { prgDoublon_(sh, x.ligne, cle); traitees++; }
      else if (cles.indexOf(cle) < 0) cles.push(cle);
    });
    const ctx = prgContexte_(), budget = prgBudget_();
    const depasse = () => chronoMs_() - debut > STK_DUREE_MAX_MS;
    const temps = { depasse: depasse, depassePurge: () => depasse() || chronoMs_() - debut > budget, epuise: () => chronoMs_() - debut > budget };
    for (let i = 0; i < cles.length; i++) {
      if (depasse()) break;
      try { prgTraiterLigne_(sh, shD, cles[i], ctx, temps); }
      catch (e) {
        console.error('traiterPurges :', e && e.message);
        prgArreter_(sh, shD, cles[i], 'Erreur le ' + texteDate_(maintenant_()) + ' : ' + (e && e.message ? e.message : e) + '.');
      }
      traitees++;
    }
  } finally { prgCompter_(chronoMs_() - debut); prgRendre_(); }
  return traitees + ' ligne(s) traitée(s)';
}
// Une ligne dont la clé existe en double : cases décochées, message. Écrit par numéro de ligne, après avoir relu la clé.
function prgDoublon_(sh, ligne, cle) {
  if (String(sh.getRange(ligne, COL_P.cle).getValue()) !== cle) return;
  const message = 'Cette ligne existe en double (copier-coller ?) : rien n’est fait sur aucune des deux. Supprime la copie, puis recoche.';
  if (sh.getRange(ligne, COL_P.corbeille).getValue() === true) sh.getRange(ligne, COL_P.corbeille).setValue(false);
  if (sh.getRange(ligne, COL_P.annuler).getValue() === true) sh.getRange(ligne, COL_P.annuler).setValue(false);
  if (String(sh.getRange(ligne, COL_P.message).getValue()) !== message) sh.getRange(ligne, COL_P.message).setValue(message);
}

function prgTraiterLigne_(sh, shD, cle, ctx, temps) {
  if (!prgLigne_(sh, cle)) return;
  prgReprendre_(shD, cle);   // toujours : un journal resté « à faire » est tranché d'après l'état réel des fichiers
  const lire = () => { const l = prgLigne_(sh, cle); return l ? sh.getRange(l, 1, 1, PRG_ENTETES.length).getValues()[0] : null; };
  let r = lire();
  if (!r) return;
  const k = prgLireCle_(cle), c = !k ? null : k.nature === 'mails' ? PRG_MAILS_C : ctx.chantiers[k.chantier];
  const corbeille = r[COL_P.corbeille - 1] === true, annuler = r[COL_P.annuler - 1] === true, etat = String(r[COL_P.etat - 1]);
  const enCours = /^en cours/i.test(etat), annulation = /^annulation en cours/i.test(etat);
  let fait = prgEstFait_(etat);
  const dire = (message, autres) => { const m = autres || {}; m[COL_P.message] = message; prgEcrire_(sh, cle, m); };
  const decocher = () => { const m = {}; m[COL_P.corbeille] = false; m[COL_P.annuler] = false; return m; };
  // Le journal dit que des fichiers sont à la corbeille alors que la ligne ne dit ni « En cours » ni « Fait » (état
  // écrasé pendant une purge) : la ligne est remise en ordre, pour que « Annuler » marche
  if (!fait && !enCours && !annulation && prgTotaux_(shD, cle).elements > 0) {
    prgFinir_(sh, shD, cle, 'Ligne remise en ordre : une purge avait commencé sur cette ligne.');
    return;
  }
  // La ligne affichée ne correspond plus à sa clé (tri d'une partie des colonnes) : jamais de purge ni d'annulation « à l'aveugle »
  if (!k || cleChantier_(r[COL_P.chantier - 1]) !== k.chantier || String(r[COL_P.quoi - 1]).trim() !== PRG_QUOI[k.nature]) {
    if (enCours) { prgFinir_(sh, shD, cle, 'Arrêtée : la ligne ne correspondait plus à sa clé (onglet trié en partie ?).'); return; }
    const m = decocher();
    if (k) { m[COL_P.chantier] = c ? c.nom : k.chantier; m[COL_P.quoi] = PRG_QUOI[k.nature]; }
    if (!fait && !annulation) { m[COL_P.etat] = PRG_ETAT.impossible; m[COL_P.possible] = 'non'; }
    dire('Cette ligne avait été mélangée (tri d’une partie des colonnes ?) : le chantier affiché n’était plus celui de sa clé. Rien n’a été fait. '
      + 'Le chantier et « Quoi » sont remis ; attends la prochaine mesure avant de recocher.', m);
    return;
  }
  if (corbeille && annuler && !enCours && !annulation) {
    dire('Les deux cases étaient cochées : rien n’a été fait, et elles ont été décochées. Coches-en une seule.', decocher());
    return;
  }
  // « Annuler » cochée pendant une purge en plusieurs passages : la purge s'arrête là, puis ce qui est parti est annulé
  if (annuler && enCours) {
    fait = prgFinir_(sh, shD, cle, 'Purge arrêtée : « Annuler » a été cochée.', true);
    if (!fait) { const m = {}; m[COL_P.annuler] = false; prgEcrire_(sh, cle, m); return; }
    r = lire();
    if (r) prgAnnuler_(sh, shD, cle, r, false, temps.depasse);
    return;
  }
  if (annulation || annuler) {
    if (!fait && !annulation) { dire('Rien à annuler sur cette ligne : rien n’a été mis à la corbeille.', decocher()); return; }
    prgAnnuler_(sh, shD, cle, r, annulation, temps.depasse);
    return;
  }
  if (corbeille || enCours) {
    if (fait) { dire('Déjà fait : rien de plus n’a été mis à la corbeille. S’il reste des fichiers, une nouvelle ligne sera proposée à la prochaine mesure.', decocher()); return; }
    // La case n'agit que sur une ligne « Proposé » : ce que tu as lu à l'écran est ce qui est fait
    if (!enCours && etat !== PRG_ETAT.propose) {
      dire('Cette ligne n’est pas « ' + PRG_ETAT.propose + ' » : rien n’a été fait, la case est décochée. Attends la prochaine mesure (cette nuit) ; si elle dit « Possible ? oui », recoche.', decocher());
      return;
    }
    if (temps.epuise()) { if (String(r[COL_P.message - 1]) !== PRG_SUITE_DEMAIN) dire(PRG_SUITE_DEMAIN); return; }
    prgPurger_(sh, shD, cle, k, c, enCours, corbeille, ctx, temps);
    return;
  }
  if (etat === PRG_ETAT.mail) prgMailPurge_(sh, shD, cle);   // le mail d'une purge faite n'était pas parti : nouvel essai
}

// Une case « Mettre à la corbeille » : tout est REVÉRIFIÉ, puis journal, puis corbeille
function prgPurger_(sh, shD, cle, k, c, enCours, cochee, ctx, temps) {
  if (k.nature === 'mails') { prgPurgerMails_(sh, shD, cle, enCours, cochee, ctx, temps); return; }
  if (enCours && !cochee) { prgFinir_(sh, shD, cle, 'Arrêtée : la case a été décochée pendant la purge.'); return; }
  let refus = '', exam = null;
  if (!c) refus = 'Ce chantier n’est plus dans l’onglet Chantiers.';
  else {
    exam = prgExaminer_(k.nature, c, ctx, PRG_RELEVE_PURGE_HEURES * 3600 * 1000, temps.depasse, null, null);
    if (exam.dossierId && exam.dossierId !== k.dossier) refus = 'Le dossier du chantier n’est plus celui de cette ligne.';
    else if (!exam.possible) refus = prgPourquoi_(k.nature, exam);
  }
  if (refus) {
    if (enCours) { prgFinir_(sh, shD, cle, 'Arrêtée avant la fin : ' + refus); return; }
    const cellules = {};
    cellules[COL_P.corbeille] = false; cellules[COL_P.possible] = 'non'; cellules[COL_P.pourquoi] = refus; cellules[COL_P.etat] = PRG_ETAT.impossible;
    cellules[COL_P.message] = 'Refusé le ' + texteDate_(maintenant_()) + ' : les conditions ne sont plus réunies. Rien n’a été mis à la corbeille.';
    prgEcrire_(sh, cle, cellules);
    return;
  }
  if (!enCours) prgRanger_(shD, cle);
  const cellules = {};
  cellules[COL_P.etat] = PRG_ETAT.enCours; cellules[COL_P.message] = 'Mise à la corbeille en cours depuis le ' + texteDate_(maintenant_()) + '.';
  prgEcrire_(sh, cle, cellules);
  SpreadsheetApp.flush();
  const fini = prgExecuter_(shD, cle, exam.items, exam.garde, temps.depassePurge);
  if (exam.carnet && exam.carnet.id) cacheScript_().remove('carnet:liste:1:' + exam.carnet.id + ':n');   // les téléphones relisent le carnet
  if (!fini) { prgEnCours_(sh, shD, cle, temps.epuise() ? PRG_SUITE_DEMAIN : 'En cours : la suite au prochain passage (30 minutes au plus).'); return; }
  prgFinir_(sh, shD, cle, '');
}
// Une purge qui continuera à un autre passage (ou un autre jour) : la ligne le dit, avec les vrais délais, comptés depuis
// la PREMIÈRE mise à la corbeille de cette purge
function prgEnCours_(sh, shD, cle, message) {
  const t = prgTotaux_(shD, cle), m = {};
  m[COL_P.message] = message;
  if (t.premier) {
    m[COL_P.libere] = new Date(t.premier + PRG_CORBEILLE_JOURS * PRG_JOUR_MS); m[COL_P.jusquau] = new Date(t.premier + PRG_ANNULATION_JOURS * PRG_JOUR_MS);
    m[COL_P.message] = prgMots_(cle, message + ' Déjà ' + t.fichiers + ' fichier(s) à la corbeille, depuis le ' + stkJour_(t.premier) + ' : pour tout annuler, coche « Annuler » avant le '
      + stkJour_(t.premier + PRG_ANNULATION_JOURS * PRG_JOUR_MS) + ' (les délais se comptent depuis les premières mises à la corbeille).');
  }
  prgEcrire_(sh, cle, m);
}
// Fin d'une purge (complète, ou arrêtée) : la ligne dit ce qui a été fait d'après le journal, et le mail part.
// sansMail : la purge est arrêtée pour être annulée aussitôt. Rend true si quelque chose est à la corbeille.
function prgFinir_(sh, shD, cle, remarque, sansMail) {
  const t = prgTotaux_(shD, cle), maintenant = maintenant_(), cellules = {};
  cellules[COL_P.corbeille] = false;
  if (!t.elements) {
    cellules[COL_P.etat] = PRG_ETAT.impossible;
    cellules[COL_P.message] = prgMots_(cle, [remarque, 'Rien n’a été mis à la corbeille' + (t.autres ? ' (' + t.autres + ' fichier(s) ou dossier(s) refusé(s) ou en échec : voir « ' + SHEET_PURGES_DETAIL + ' »).' : '.')].filter(Boolean).join(' '));
    prgEcrire_(sh, cle, cellules);
    return false;
  }
  cellules[COL_P.etat] = sansMail ? PRG_ETAT.fait : PRG_ETAT.mail;
  // Les délais se comptent depuis la PLUS ANCIENNE mise à la corbeille de cette purge (elle a pu s'étaler sur plusieurs jours)
  const depuis = t.premier || maintenant, etale = stkJour_(depuis) !== stkJour_(maintenant);
  cellules[COL_P.faitLe] = new Date(depuis); cellules[COL_P.nbFaits] = t.fichiers;
  cellules[COL_P.libere] = new Date(depuis + PRG_CORBEILLE_JOURS * PRG_JOUR_MS);
  cellules[COL_P.jusquau] = new Date(depuis + PRG_ANNULATION_JOURS * PRG_JOUR_MS);
  cellules[COL_P.message] = prgMots_(cle, [remarque, t.fichiers + ' fichier(s) à la corbeille (' + String(stkMo_(t.octets)).replace('.', ',') + ' Mo)'
    + (t.autres ? ' ; ' + t.autres + ' fichier(s) ou dossier(s) laissé(s) en place (voir « ' + SHEET_PURGES_DETAIL + ' »)' : '') + '.'
    + (etale ? ' Purge commencée le ' + stkJour_(depuis) + ', finie le ' + stkJour_(maintenant) + ' : les délais se comptent depuis le début.' : '')
    + ' Pour annuler : coche « Annuler » avant le ' + stkJour_(depuis + PRG_ANNULATION_JOURS * PRG_JOUR_MS) + '.'].filter(Boolean).join(' '));
  prgEcrire_(sh, cle, cellules);   // si la ligne a été supprimée entre-temps, le mail part quand même
  if (!sansMail) prgMailPurge_(sh, shD, cle);
  return true;
}
// Un mail à Franck à chaque mise à la corbeille ; s'il ne part pas, la ligne reste « Fait (mail à envoyer) » et il repartira.
// Le chantier et la sorte de purge viennent de la CLÉ (jamais du texte affiché, que Franck peut avoir trié ou modifié) ;
// le mail part même si la ligne a disparu de l'onglet.
function prgMailPurge_(sh, shD, cle) {
  const ligne = prgLigne_(sh, cle), v = ligne ? sh.getRange(ligne, 1, 1, PRG_ENTETES.length).getValues()[0] : null;
  const t = prgTotaux_(shD, cle), k = prgLireCle_(cle), maintenant = maintenant_();
  const connu = k ? stkChantiers_()[k.chantier] : null;
  const chantier = connu ? connu.nom : (k ? k.chantier : cle), quoi = k ? PRG_QUOI[k.nature] : '';
  const jour = (cellule, defaut) => stkJour_(v && stkEstDate_(cellule) ? cellule.getTime() : defaut);
  const faitLe = jour(v && v[COL_P.faitLe - 1], maintenant), libere = jour(v && v[COL_P.libere - 1], maintenant + PRG_CORBEILLE_JOURS * PRG_JOUR_MS);
  const jusquau = jour(v && v[COL_P.jusquau - 1], maintenant + PRG_ANNULATION_JOURS * PRG_JOUR_MS);
  const mails = !!k && k.nature === 'mails';
  const texte = prgMots_(cle, ['Tu as coché « Mettre à la corbeille » dans l’onglet « ' + SHEET_PURGES + ' » du Sheet.', '',
    mails ? 'Compte Gmail de l’appli' : 'Chantier : ' + chantier, 'Quoi : ' + quoi,
    'Mis à la corbeille de Drive le ' + faitLe + ' : ' + t.fichiers + ' fichier(s), ' + String(stkMo_(t.octets)).replace('.', ',') + ' Mo'
      + (t.autres ? ' (' + t.autres + ' fichier(s) ou dossier(s) laissé(s) en place : voir l’onglet « ' + SHEET_PURGES_DETAIL + ' »)' : '') + '.', '',
    'Rien n’est supprimé définitivement : tout est dans la corbeille de Drive, et la liste exacte est dans l’onglet « ' + SHEET_PURGES_DETAIL + ' ».',
    'La place sera vraiment libérée le ' + libere + ' (la corbeille compte dans les 15 Go pendant ' + PRG_CORBEILLE_JOURS + ' jours).', '',
    v ? 'POUR ANNULER : dans l’onglet « ' + SHEET_PURGES + ' », coche la case « Annuler » de cette ligne avant le ' + jusquau + '. Tout ressort de la corbeille dans la demi-heure.'
      : 'ATTENTION : la ligne de cette purge n’est plus dans l’onglet « ' + SHEET_PURGES + ' » (supprimée ?) : la case « Annuler » n’existe donc plus. Pour annuler, restaure les fichiers à la main dans la corbeille de Drive.',
    'Jusqu’au ' + libere + ', c’est aussi possible à la main dans la corbeille de Drive.', '',
    mails ? 'Ce sont des mails de fiches de chantier : les PDF de ces fiches sont rangés dans le Drive et recopiés dans le dossier du chantier sur le PC '
        + '(pour chaque mail, le PDF a été retrouvé dans le dossier Drive du chantier avant la mise à la corbeille). ' + PRG_MAILS_JAMAIS_VISES
      : 'Si MEGA n’avait pas fini de sauvegarder le dossier du chantier sur le PC, annule, laisse MEGA finir, puis recommence.'].join('\n'));
  const parti = stkMail_('[Loué App] Mise à la corbeille — ' + chantier + ' — ' + quoi, texte);
  if (v) { const cellules = {}; cellules[COL_P.etat] = parti ? PRG_ETAT.fait : PRG_ETAT.mail; prgEcrire_(sh, cle, cellules); }
}
// Une erreur inattendue pendant le traitement d'une ligne : la ligne le dit, les cases sont décochées (pas de nouvel essai
// toutes les 30 minutes), et ce qui est déjà parti à la corbeille reste annulable
function prgArreter_(sh, shD, cle, message) {
  try {
    const ligne = prgLigne_(sh, cle);
    if (!ligne) return;
    const r = sh.getRange(ligne, 1, 1, PRG_ENTETES.length).getValues()[0], etat = String(r[COL_P.etat - 1]);
    if (/^en cours/i.test(etat)) { prgReprendre_(shD, cle); prgFinir_(sh, shD, cle, message); return; }
    const cellules = {};
    cellules[COL_P.corbeille] = false; cellules[COL_P.annuler] = false; cellules[COL_P.message] = message + ' Les cases ont été décochées.';
    if (/^annulation en cours/i.test(etat)) cellules[COL_P.etat] = PRG_ETAT.fait;   // ce qui n'est pas revenu reste annulable
    prgEcrire_(sh, cle, cellules);
  } catch (e) { console.error('prgArreter_ :', e && e.message); }
}

// La case « Annuler » : sort de la corbeille exactement ce que la ligne y a mis, et dit ce qui n'a pas pu revenir
function prgAnnuler_(sh, shD, cle, r, reprise, depasse) {
  const maintenant = maintenant_(), faitLe = r[COL_P.faitLe - 1];
  if (!reprise && stkEstDate_(faitLe) && maintenant > faitLe.getTime() + PRG_ANNULATION_JOURS * PRG_JOUR_MS) {
    const cellules = {};
    cellules[COL_P.annuler] = false;
    cellules[COL_P.message] = 'Annulation refusée : le délai de ' + PRG_ANNULATION_JOURS + ' jours est passé (purge du ' + stkJour_(faitLe.getTime()) + '). Jusqu’au '
      + stkJour_(faitLe.getTime() + PRG_CORBEILLE_JOURS * PRG_JOUR_MS) + ', c’est encore possible à la main dans la corbeille de Drive (liste dans « ' + SHEET_PURGES_DETAIL + ' »).';
    cellules[COL_P.message] = prgMots_(cle, cellules[COL_P.message]);
    prgEcrire_(sh, cle, cellules);
    return;
  }
  if (!reprise) { const c = {}; c[COL_P.etat] = PRG_ETAT.annulation; c[COL_P.message] = 'Annulation en cours depuis le ' + texteDate_(maintenant) + '.'; prgEcrire_(sh, cle, c); SpreadsheetApp.flush(); }
  // Dans l'ordre inverse de la purge : la liste du carnet d'abord, puis les dossiers, puis les fiches
  const lignes = prgDetail_(shD).filter(x => String(x.r[COL_D.cle - 1]) === cle && String(x.r[COL_D.etat - 1]) === 'fait').reverse();
  let coupe = false;
  for (let i = 0; i < lignes.length; i++) {
    if (depasse()) { coupe = true; break; }
    const x = lignes[i];
    let etat;
    try {
      const api = prgElement_(String(x.r[COL_D.type - 1]), String(x.r[COL_D.id - 1]));
      if (api.isTrashed()) api.setTrashed(false);
      etat = api.isTrashed() ? 'non remis (encore à la corbeille)' : 'remis';
    } catch (e) { etat = 'non remis (introuvable : corbeille vidée ?)'; }
    prgEcrireDetail_(shD, x.ligne, etat);
    if (i % PRG_PAQUET === PRG_PAQUET - 1) SpreadsheetApp.flush();
  }
  if (coupe) { const m = {}; m[COL_P.message] = 'Annulation en cours : la suite au prochain passage (30 minutes au plus).'; prgEcrire_(sh, cle, m); return; }
  // Bilan de CETTE annulation d'après le journal (les lignes d'une annulation précédente sont rangées à part)
  let remis = 0, perdus = 0;
  prgDetail_(shD).forEach(x => {
    const etat = String(x.r[COL_D.etat - 1]);
    if (String(x.r[COL_D.cle - 1]) !== cle || etat.indexOf(PRG_AVANT) > -1) return;
    const n = Number(x.r[COL_D.fichiers - 1]) || 1;
    if (etat === 'remis') remis += n; else if (/^non remis/.test(etat)) perdus += n;
  });
  const k = prgLireCle_(cle);
  try { if (k) { const d = DriveApp.getFolderById(k.dossier); sousDossiersParChemin_(d, stkConf_().documents.carnet).forEach(x => cacheScript_().remove('carnet:liste:1:' + x.getId() + ':n')); } } catch (e) {}
  const cellules = {};
  cellules[COL_P.annuler] = false; cellules[COL_P.corbeille] = false; cellules[COL_P.etat] = PRG_ETAT.annule;
  cellules[COL_P.faitLe] = ''; cellules[COL_P.nbFaits] = ''; cellules[COL_P.libere] = ''; cellules[COL_P.jusquau] = '';
  cellules[COL_P.message] = 'Annulé le ' + texteDate_(maintenant_()) + ' : ' + remis + ' fichier(s) remis en place.'
    + (perdus ? ' ⚠ ' + perdus + ' fichier(s) n’ont PAS pu revenir (corbeille vidée à la main entre-temps ?) : voir « ' + SHEET_PURGES_DETAIL + ' » ; ils sont dans le dossier du chantier sur le PC.' : '')
    + ' La ligne sera proposée de nouveau à la prochaine mesure.';
  cellules[COL_P.message] = prgMots_(cle, cellules[COL_P.message]);
  prgEcrire_(sh, cle, cellules);
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
// MAILS ENVOYÉS DE PLUS DE 3 MOIS (décision de Franck du 16/11/2026) — une seule ligne de l'onglet « Purges »
//
// Chaque fiche part par mail avec son PDF, et Gmail garde une copie dans « Messages envoyés », qui compte dans les 15 Go.
// Cette ligne propose de mettre à la CORBEILLE DE GMAIL (vidée par Google au bout de 30 jours) les mails des FICHES DE
// CHANTIER que l'appli a envoyés il y a plus de 90 jours. Même case, même journal écrit avant, même annulation de 25 jours.
//
// Quels mails, et seulement ceux-là (chaque mail est lu une fois, juste avant le journal et la corbeille) :
//   - dans « Messages envoyés », envoyé PAR CE COMPTE sous le nom de l'entreprise (c'est ainsi que l'appli envoie) ;
//   - objet « [Loué App] <fiche> — … » où <fiche> est dans la liste FERMÉE PRG_MAILS_FICHES (les fiches de chantier) ;
//     un transfert ou une réponse commence par « TR: », « RE: »… : jamais touché ; une demande d'absence : jamais ;
//   - l'objet nomme un chantier de l'onglet Chantiers dont le dossier Drive est sûr (mêmes règles que pour une purge), ET le
//     PDF de la fiche est retrouvé dans ce dossier (un fichier de la même taille que la pièce jointe) : une fiche d'un
//     chantier inconnu (rangée dans « _À CLASSER ») ou dont le rangement a échoué n'est donc jamais visée — son PDF
//     n'existe peut-être que dans le mail. Dans le doute, le mail n'est PAS visé ;
//   - avec au moins une pièce jointe ; de plus de 90 jours ;
//   - jamais un brouillon, un mail suivi (étoile), « Important », portant un libellé, présent dans la boîte de réception,
//     ni un mail dont ce compte est lui-même destinataire (c'est aussi un mail REÇU).
// Mail par mail, jamais par fil de discussion : une réponse reçue dans le même fil n'est jamais touchée.
// Les mails « Loué Menuiserie — … » envoyés aux adresses tapées à la main ne sont pas visés.
//
// Copie TEST : elle est dans le MÊME compte Google que la production, et rien ne distingue un mail de l'une d'un mail de
// l'autre. Sur la copie TEST, seuls les mails dont l'objet contient « CHANTIER TEST AUTO » (le chantier d'essai, qui
// n'existe pas en production) sont visés ; l'âge peut y être réduit par la propriété PURGE_MAILS_JOURS_TEST (ignorée ailleurs).
// Service utilisé : le service avancé Gmail (à activer dans l'éditeur s'il ne l'est pas : verifierConfig le dit), qui sait
// agir mail par mail et sortir un mail de la corbeille. Seulement Messages.list, get, trash et untrash.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
const PRG_MAILS_JOURS = 90;                          // « plus de 3 mois »
const PRG_MAILS_OBJET = '[Loué App] ';               // début de l'objet de tous les mails de fiches envoyés par l'appli
// LISTE FERMÉE des fiches de chantier dont le mail peut être visé : le texte qui suit « [Loué App] » dans l'objet.
// Un nouveau type de fiche n'y entre que sur décision (un test échoue s'il manque ici ET dans PRG_MAILS_JAMAIS).
const PRG_MAILS_FICHES = ['Note de réunion', 'Bordereau Organigramme', 'Bordereau Matériaux', 'Quitus', 'Prise de cotes', 'Fiche fabrication',
  'Réception Support', 'Attestation', 'Signalement'];
const PRG_MAILS_JAMAIS = ["Demande d'absence"];      // PDF rangé hors chantier, jamais recopié sur le PC : jamais visé
const PRG_MAILS_CHANTIER_TEST = 'CHANTIER TEST AUTO';
const PRG_MAILS_C = { nom: '(tout le compte)', cle: '(tout le compte)' }, PRG_MAILS_ID = 'envoyes';
const PRG_MAILS_MAX_LISTE = 2000;                    // mails comptés au plus pour la proposition (au-delà : « plus de 2000 »)
const PRG_MAILS_ECHANTILLON = 30;                    // mails lus pour estimer le nombre et le poids
const PRG_MAILS_PAR_PASSAGE = 200;                   // mails lus (une seule lecture chacun) par passage
const PRG_MAILS_JAMAIS_VISES = 'Jamais visés : les demandes d’absence, les fiches d’un chantier inconnu ou mal rangées, les mails aux adresses tapées à la main, '
  + 'les mails reçus, transférés, suivis (étoile), « Important » ou portant un libellé.';

function prgGmailPresent_() { return typeof Gmail !== 'undefined' && !!Gmail && !!Gmail.Users && !!Gmail.Users.Messages; }
function prgMailsCompte_() { return String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase(); }
// Adresse sans son « +quelquechose » (franck+contact1@… arrive dans la boîte de franck@…)
function prgAdresseNue_(a) { return String(a || '').trim().toLowerCase().replace(/\+[^@]*@/, '@'); }
function prgMailsRegles_(depasse) {
  const test = environnementReel_().env === 'TEST';
  let jours = PRG_MAILS_JOURS;
  if (test) { const j = Number(propriete_('PURGE_MAILS_JOURS_TEST')); if (j >= 1) jours = j; }
  return { test: test, jours: jours, limite: maintenant_() - jours * PRG_JOUR_MS, compte: prgMailsCompte_(), depasse: depasse || (() => false),
    dossiers: {}, tailles: {} };   // par chantier, pour cette exécution : son dossier sûr, et les tailles de ses fiches dans Drive
}
// La recherche Gmail : large filet, chaque mail est ensuite lu et passé à la règle (prgMailRefus_)
function prgMailsRequete_(regles) {
  const avant = Utilities.formatDate(new Date(regles.limite), 'Europe/Paris', 'yyyy/MM/dd');
  return 'in:sent has:attachment subject:"' + PRG_MAILS_OBJET.trim() + '" before:' + avant + ' -in:inbox -is:starred'
    + ' -to:' + regles.compte + ' -cc:' + regles.compte + ' -bcc:' + regles.compte
    + (regles.test ? ' subject:"' + PRG_MAILS_CHANTIER_TEST + '"' : '');
}
// Identifiants des mails trouvés (max au plus) ; « plus » : il y en a davantage
function prgMailsListe_(regles, max) {
  const ids = [];
  let jeton = null, plus = false;
  do {
    const o = { q: prgMailsRequete_(regles), maxResults: Math.min(500, max - ids.length) };
    if (jeton) o.pageToken = jeton;
    const rep = Gmail.Users.Messages.list('me', o) || {};
    (rep.messages || []).forEach(m => { if (ids.length < max) ids.push(String(m.id)); });
    jeton = rep.nextPageToken || null;
    if (jeton && ids.length >= max) plus = true;
  } while (jeton && ids.length < max);
  return { ids: ids, plus: plus };
}
// Un mail, lu dans Gmail : { id, labels, taille, date, de, a, objet, pj: [tailles des pièces jointes] }
function prgMailLu_(id) {
  const m = Gmail.Users.Messages.get('me', id, { format: 'full' }) || {};
  const entetes = {}, pj = [];
  ((m.payload && m.payload.headers) || []).forEach(h => { const n = String(h.name || '').toLowerCase(); entetes[n] = (entetes[n] ? entetes[n] + ', ' : '') + String(h.value || ''); });
  const parcourir = p => { if (!p) return; if (String(p.filename || '') !== '') pj.push(Number(p.body && p.body.size) || 0); (p.parts || []).forEach(parcourir); };
  parcourir(m.payload);
  return { id: String(id), labels: m.labelIds || [], taille: Number(m.sizeEstimate) || 0, date: Number(m.internalDate) || 0,
    de: entetes.from || '', a: [entetes.to, entetes.cc, entetes.bcc].filter(Boolean).join(', '), objet: entetes.subject || '', pj: pj };
}
// Le type de fiche et le chantier nommés par l'objet « [Loué App] <fiche> — … — <chantier> — … » ; null si ce n'est pas sûr
function prgMailFiche_(objet, ctx) {
  if (objet.indexOf(PRG_MAILS_OBJET) !== 0) return null;
  const reste = objet.slice(PRG_MAILS_OBJET.length);
  const fiche = PRG_MAILS_FICHES.filter(f => reste.indexOf(f + ' — ') === 0)[0];
  if (!fiche) return { fiche: '', jamais: PRG_MAILS_JAMAIS.some(f => reste.indexOf(f) === 0) };
  const morceaux = reste.slice(fiche.length).split(' — ').map(x => x.trim()).filter(Boolean);
  let c = null;
  for (let i = 0; i < morceaux.length && !c; i++) c = ctx.chantiers[cleChantier_(morceaux[i])] || null;
  return { fiche: fiche, chantier: c };
}
// '' si ce mail peut aller à la corbeille, sinon la raison. C'est LA règle : tout ce qui n'est pas sûr est refusé.
// avecDrive : vérifier aussi que le PDF de la fiche est dans le dossier Drive du chantier (lecture du dossier, une fois par chantier).
function prgMailRefus_(m, regles, ctx, avecDrive) {
  const a = l => m.labels.indexOf(l) > -1;
  if (!a('SENT')) return 'pas dans les messages envoyés';
  if (a('TRASH')) return 'déjà à la corbeille';
  if (a('DRAFT')) return 'brouillon';
  if (a('INBOX')) return 'aussi dans la boîte de réception (mail reçu)';
  if (a('STARRED')) return 'mail suivi (étoile)';
  if (a('SPAM')) return 'indésirable';
  if (a('IMPORTANT')) return 'marqué « Important »';
  // tout autre libellé (créé par l'utilisateur, ou inconnu) : le mail compte pour quelqu'un, il n'est pas visé
  const autres = m.labels.filter(l => l !== 'SENT' && !/^CATEGORY_/.test(l));
  if (autres.length) return 'porte un libellé';
  if (!regles.compte || m.de.toLowerCase().indexOf(regles.compte) < 0) return 'pas envoyé par ce compte';
  if (m.de.indexOf(NOM_ENTREPRISE) < 0) return 'pas envoyé par l’appli (nom de l’expéditeur)';
  const f = prgMailFiche_(m.objet, ctx);
  if (!f) return 'objet qui ne commence pas par « ' + PRG_MAILS_OBJET.trim() + ' »';
  if (!f.fiche) return f.jamais ? 'demande d’absence : jamais visée' : 'pas une fiche de chantier de la liste';
  if (regles.test && m.objet.indexOf(PRG_MAILS_CHANTIER_TEST) < 0) return 'copie TEST : seuls les mails du chantier d’essai sont visés';
  if (!m.pj.length) return 'sans pièce jointe';
  if (!(m.date > 0) || m.date > regles.limite) return 'envoyé depuis moins de ' + regles.jours + ' jours';
  const destinataires = (m.a.match(/[^\s<>,;"]+@[^\s<>,;"]+/g) || []).map(prgAdresseNue_);
  if (!destinataires.length) return 'destinataires illisibles';
  if (destinataires.indexOf(prgAdresseNue_(regles.compte)) > -1) return 'ce compte est lui-même destinataire (mail reçu)';
  if (!f.chantier) return 'chantier inconnu de l’onglet Chantiers (fiche rangée dans « ' + DOSSIER_A_CLASSER + ' » ?)';
  const cle = f.chantier.cle;
  if (!regles.dossiers[cle]) regles.dossiers[cle] = prgDossierSur_(f.chantier, ctx);
  if (!regles.dossiers[cle].ok) return 'dossier Drive du chantier non sûr';
  if (!avecDrive) return '';
  if (!regles.tailles[cle]) {
    const inv = stkInventaire_(regles.dossiers[cle].dossier, ctx.cats, regles.depasse, true, ctx.idsDossiers), t = { complet: inv.complet };
    inv.liste.forEach(x => { t['/' + x.taille] = true; });
    regles.tailles[cle] = t;
  }
  if (!regles.tailles[cle].complet) return 'dossier Drive du chantier pas lu en entier';
  if (!m.pj.some(t => t > 0 && regles.tailles[cle]['/' + t])) return 'PDF de la fiche introuvable dans le dossier Drive du chantier (rangement échoué, ou chantier déjà purgé)';
  return '';
}
// Un mail vu comme un fichier de Drive par la reprise et l'annulation
function prgMailElement_(id) {
  return { getId: () => id,
    isTrashed: () => (Gmail.Users.Messages.get('me', id, { format: 'minimal' }).labelIds || []).indexOf('TRASH') > -1,
    setTrashed: v => { if (v) Gmail.Users.Messages.trash('me', id); else Gmail.Users.Messages.untrash('me', id); } };   // corbeille de Gmail, rien d'autre
}
// Pourquoi la ligne ne peut rien faire sur ce serveur ('' si elle le peut)
function prgMailsBloque_(ctx) {
  if (ctx.env) return ctx.env;
  if (!prgGmailPresent_()) return 'le service avancé Gmail n’est pas activé sur ce serveur : dans l’éditeur Apps Script, « Services » (le +) → « Gmail API » → Ajouter (à faire une fois)';
  if (!prgMailsCompte_()) return 'adresse du compte illisible : aucun mail n’est visé';
  return '';
}
// La proposition (mesure de la nuit) : compte et estime sur un échantillon, sans lire les dossiers de Drive. LECTURE SEULE.
function prgExaminerMails_(ctx, depasse) {
  const r = { possible: false, raisons: [], infos: [], items: [], octets: 0, nb: 0, dossierId: PRG_MAILS_ID, garde: null, carnet: null, pourquoi: '' };
  const bloque = prgMailsBloque_(ctx);
  if (bloque) { r.raisons.push(bloque); return r; }
  const regles = prgMailsRegles_(depasse), liste = prgMailsListe_(regles, PRG_MAILS_MAX_LISTE);
  let bons = 0, octets = 0, lus = 0;
  for (let i = 0; i < liste.ids.length && lus < PRG_MAILS_ECHANTILLON && !depasse(); i++) {
    const m = prgMailLu_(liste.ids[i]);
    lus++;
    if (!prgMailRefus_(m, regles, ctx, false)) { bons++; octets += m.taille; }
  }
  const nombre = lus ? Math.round(liste.ids.length * bons / lus) : 0;
  r.nb = nombre; r.octets = bons ? Math.round(octets / bons * nombre) : 0;
  for (let i = 0; i < nombre; i++) r.items.push(null);   // seul le nombre compte pour une proposition
  if (!nombre) { r.raisons.push('aucun mail de fiche de chantier de plus de ' + regles.jours + ' jours à mettre à la corbeille'); return r; }
  r.possible = true;
  r.pourquoi = 'Possible : au plus ' + (liste.plus ? 'plus de ' : 'environ ') + nombre + ' mail(s) de fiches de chantier envoyé(s) par l’appli avant le ' + stkJour_(regles.limite)
    + ' (environ ' + String(stkMo_(r.octets)).replace('.', ',') + ' Mo, estimation). Un mail ne part que si le PDF de sa fiche est retrouvé dans le dossier Drive de son chantier : '
    + 'les PDF de ces fiches sont rangés dans le Drive et recopiés dans le dossier du chantier sur le PC. ' + PRG_MAILS_JAMAIS_VISES
    + (regles.test ? ' Sur la copie TEST : seulement les mails du chantier d’essai.' : '')
    + ' Avant de cocher : vérifie que tu n’as plus besoin de retrouver ces mails dans Gmail, et purge les mails AVANT de purger un chantier terminé (après, ses mails ne sont plus visés). '
    + 'Après la mise à la corbeille, Gmail ne rend la place que ' + PRG_CORBEILLE_JOURS + ' jours plus tard.';
  return r;
}
// Appelée par la mesure de la nuit, à la fin d'un tour : la ligne n'est créée que s'il y a quelque chose à gagner
function prgProposerMails_(ctx, depasse) {
  const sh = feuillePurges_();
  const exam = prgExaminerMails_(ctx, depasse);
  return prgProposer_(sh, 'mails', PRG_MAILS_C, PRG_MAILS_ID, exam, exam.possible);
}
// Un passage sur des mails : chacun est LU UNE FOIS, passé à la règle ; seuls ceux qui passent sont écrits « à faire » au
// journal (identifiant, date, début de l'objet — rien d'un mail non visé), puis mis à la corbeille, puis marqués.
// Rend { coupe (temps écoulé), refuses (mails lus et non visés) }.
function prgExecuterMails_(shD, cle, ids, regles, ctx, depasse) {
  const rendu = { coupe: false, refuses: 0 };
  for (let i = 0; i < ids.length && !rendu.coupe; i += PRG_PAQUET) {
    const vises = [];
    for (let j = i; j < Math.min(ids.length, i + PRG_PAQUET); j++) {
      if (depasse()) { rendu.coupe = true; break; }
      let m = null, refus;
      try { m = prgMailLu_(ids[j]); refus = prgMailRefus_(m, regles, ctx, true); } catch (e) { refus = 'illisible'; }
      if (refus) rendu.refuses++;
      else vises.push({ type: 'mail', id: m.id, chemin: texteDate_(m.date) + ' — ' + m.objet.slice(0, 80), taille: m.taille, fichiers: 1 });
    }
    if (!vises.length) continue;
    const date = new Date(maintenant_()), debut = shD.getLastRow() + 1;
    stkAssurerLignes_(shD, debut + vises.length - 1);
    shD.getRange(debut, 1, vises.length, COL_D.chemin).setNumberFormat('@');
    shD.getRange(debut, 1, vises.length, PRG_DETAIL_ENTETES.length)
      .setValues(vises.map(x => [cle, x.type, x.id, x.chemin, x.taille, x.fichiers, date, 'à faire', date].map(cellule_)));
    SpreadsheetApp.flush();   // le journal d'abord
    const etats = vises.map(x => {
      if (rendu.coupe || depasse()) { rendu.coupe = true; return 'non fait (temps écoulé)'; }
      try { prgMailElement_(x.id).setTrashed(true); return 'fait'; }
      catch (e) { return 'échec : ' + (e && e.message ? e.message : e); }
    });
    prgMarquer_(shD, cle, debut, vises, etats);
    SpreadsheetApp.flush();
  }
  return rendu;
}
// La case « Mettre à la corbeille » de la ligne des mails : par passages de PRG_MAILS_PAR_PASSAGE mails lus
function prgPurgerMails_(sh, shD, cle, enCours, cochee, ctx, temps) {
  const props = PropertiesService.getScriptProperties();
  if (enCours && !cochee) { props.deleteProperty('PURGE_MAILS_SAUT'); prgFinir_(sh, shD, cle, 'Arrêtée : la case a été décochée pendant la purge.'); return; }
  const refuser = raison => {
    props.deleteProperty('PURGE_MAILS_SAUT');
    if (enCours) { prgFinir_(sh, shD, cle, 'Arrêtée avant la fin : ' + raison); return; }
    const c = {};
    c[COL_P.corbeille] = false; c[COL_P.possible] = 'non'; c[COL_P.pourquoi] = raison; c[COL_P.etat] = PRG_ETAT.impossible;
    c[COL_P.message] = 'Refusé le ' + texteDate_(maintenant_()) + ' : les conditions ne sont plus réunies. Rien n’a été mis à la corbeille.';
    prgEcrire_(sh, cle, c);
  };
  const bloque = prgMailsBloque_(ctx);
  if (bloque) { refuser(bloque.charAt(0).toUpperCase() + bloque.slice(1) + '.'); return; }
  if (!enCours) { prgRanger_(shD, cle); props.deleteProperty('PURGE_MAILS_SAUT'); }
  // Les mails lus et non visés restent dans la recherche : « saut » dit combien en passer au passage suivant
  const saut = Math.max(0, Number(props.getProperty('PURGE_MAILS_SAUT')) || 0);
  const regles = prgMailsRegles_(temps.depasse), liste = prgMailsListe_(regles, saut + PRG_MAILS_PAR_PASSAGE + 1);
  const ids = liste.ids.slice(saut, saut + PRG_MAILS_PAR_PASSAGE), encore = liste.plus || liste.ids.length > saut + PRG_MAILS_PAR_PASSAGE;
  if (!enCours && !ids.length) { refuser('Aucun mail de fiche de chantier de plus de ' + regles.jours + ' jours à mettre à la corbeille.'); return; }
  const c = {};
  c[COL_P.etat] = PRG_ETAT.enCours; c[COL_P.message] = 'Mise à la corbeille en cours depuis le ' + texteDate_(maintenant_()) + '.';
  prgEcrire_(sh, cle, c);
  SpreadsheetApp.flush();
  const r = prgExecuterMails_(shD, cle, ids, regles, ctx, temps.depassePurge);
  if (r.coupe || encore) {
    props.setProperty('PURGE_MAILS_SAUT', String(saut + r.refuses));
    prgEnCours_(sh, shD, cle, temps.epuise() ? PRG_SUITE_DEMAIN : 'En cours : la suite au prochain passage (30 minutes au plus).');
    return;
  }
  props.deleteProperty('PURGE_MAILS_SAUT');
  prgFinir_(sh, shD, cle, '');
}

// ── Installation du lot 5 (une fonction par environnement ; relançable sans danger) ──
function etapesLot5_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const etape = (nom, bons, creer) => ({
    nom: 'Onglet « ' + nom + ' »',
    fait: () => { const sh = ss.getSheetByName(nom); return !!sh && bons(sh); },
    action: () => {
      // Onglet déjà là avec d'autres titres : jamais rien réécrire par-dessus
      if (ss.getSheetByName(nom)) throw new Error('un onglet « ' + nom + ' » existe déjà avec d’autres titres : le renommer, puis relancer');
      creer();
      return 'onglet créé';
    } });
  return [
    etape(SHEET_STOCKAGE, stkTitresBons_, stkCreerOnglet_),
    etape(SHEET_PURGES, sh => noteTitresBons_(sh, PRG_ENTETES), feuillePurges_),
    etape(SHEET_PURGES_DETAIL, sh => noteTitresBons_(sh, PRG_DETAIL_ENTETES), feuillePurgesDetail_),
    // Sur TEST, les déclencheurs ne sont posés que pendant les essais (quota partagé avec la production)
    { nom: 'Déclencheurs ' + DECLENCHEURS.join(', ') + ' (installerDeclencheurs)', seulement: 'PRODUCTION',
      fait: () => { const p = ScriptApp.getProjectTriggers().map(t => t.getHandlerFunction()); return DECLENCHEURS.every(d => p.indexOf(d) > -1); },
      action: () => installerDeclencheurs() },
  ];
}
// Informations utiles à Franck (jamais bloquantes)
function infosLot5_() {
  const place = placeCompte_();
  return ['Place du compte : ' + stkPlaceTexte_(place) + ' — chiffre lu par : ' + place.source + '.',
    place.source === 'DriveApp' ? 'Service avancé Drive : non activé. Compare ce chiffre avec celui de one.google.com/storage : s’ils diffèrent, active-le (docs/lot5-procedure.md).'
      : 'Service avancé Drive : activé (total du compte, part de Drive et de la corbeille).',
    'Première mesure : dans la nuit, ou tout de suite en lançant mesurerStockage (à relancer tant que le journal dit « À suivre »).',
    'Service avancé Gmail (pour la ligne « ' + PRG_QUOI.mails + ' ») : ' + (prgGmailPresent_() ? 'présent.' : 'ABSENT — dans l’éditeur : « Services » (le +) → « Gmail API » → Ajouter.'),
    'Rien n’est jamais mis à la corbeille sans une case cochée dans l’onglet « ' + SHEET_PURGES + ' ».'].join('\n');
}
function installerLot5_(attendu) {
  const r = installer_('Lot 5', attendu, etapesLot5_());
  let infos = '';
  if (r.ok) { try { infos = '\n' + infosLot5_(); } catch (e) { infos = '\n(informations indisponibles : ' + e.message + ')'; } Logger.log(infos); }
  return r.texte + infos;
}
function installerLot5Test() { return installerLot5_('TEST'); }
function installerLot5Production() { return installerLot5_('PRODUCTION'); }

// ████ Admin.gs ████
// ═══════════════════════════════════════════════════════════════
// Loué App — Admin.gs : tâches à lancer dans l'éditeur (déclencheurs, vérification, partages, copie TEST)
// Les fichiers .gs du projet partagent les mêmes constantes et fonctions.
// ═══════════════════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════
// TÂCHES À LANCER DANS L'ÉDITEUR (choisir la fonction en haut, puis ▶ Exécuter)
// ══════════════════════════════════════════════════════════

// Renvoie les mails de l'onglet « Mails en attente » (lancé automatiquement toutes les 2 h)
function renvoyerMailsEnAttente() {
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(20000)) return;
  try {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_ATTENTE);
    if (sh && sh.getLastRow() > 1) {
      const valeurs = sh.getRange(2, 1, sh.getLastRow() - 1, 14).getValues();
      const envoyesCePassage = [];
      valeurs.forEach((r, i) => {
        if (r[10] !== 'en attente') return;
        const email = r[3], bcc = r[4];
        const besoin = 1 + (bcc ? decouperAdresses_(bcc).length || 1 : 0);
        const pourAdmin = !bcc && String(email).toLowerCase() === String(emailAdmin_()).toLowerCase();
        const reste = MailApp.getRemainingDailyQuota();
        if (reste < besoin || (!pourAdmin && reste - besoin < RESERVE_ADMIN)) return;  // on retentera plus tard
        const essais = Number(r[11] || 0) + 1;
        try {
          const blob = DriveApp.getFileById(r[8]).getBlob().setName(r[9] || 'document.pdf');
          const opts = { attachments: [blob], name: NOM_ENTREPRISE };
          if (r[7]) opts.htmlBody = r[7];
          if (bcc)  opts.bcc = bcc;
          GmailApp.sendEmail(email, r[5], r[6], opts);
          r[10] = 'envoyé';
          envoyesCePassage.push(r[8]);
          journal_({ fiche: r[1], chantier: r[2] }, email, 'envoyé', 'mail reporté, envoyé au ' + essais + 'e essai');
        } catch (err) {
          r[10] = essais >= MAX_ESSAIS_ATTENTE ? 'abandonné' : 'en attente';
          if (r[10] === 'abandonné') alerte_('Mail abandonné après ' + essais + ' essais : ' + email + ' (' + err.message + '). Le PDF est conservé.', 'abandon');
        }
        r[11] = essais;
        r[12] = new Date();
        sh.getRange(i + 2, 11, 1, 3).setValues([[r[10], r[11], r[12]]]);
      });
      // PDF temporaires (absences) envoyés pendant ce passage : à la corbeille si plus aucun mail ne les attend
      // (ceux des mails abandonnés sont gardés)
      const bloques = valeurs.filter(r => r[10] !== 'envoyé').map(r => r[8]);
      const vus = {};
      envoyesCePassage.forEach(id => {
        if (!id || vus[id] || bloques.indexOf(id) > -1) return;
        vus[id] = true;
        try {
          const f = DriveApp.getFileById(id);
          const parents = f.getParents();
          if (!f.isTrashed() && parents.hasNext() && parents.next().getName() === '_MAILS EN ATTENTE') f.setTrashed(true);
        } catch (e) {}
      });
    }
    // Photos de fiches jamais terminées : à la corbeille au bout de 7 jours
    try {
      const enCours = dossierPhotosEnCours_(false);
      if (enCours) {
        const limite = Date.now() - 7 * 24 * 3600 * 1000;
        const it = enCours.getFolders();
        while (it.hasNext()) { const d = it.next(); if (d.getDateCreated().getTime() < limite) d.setTrashed(true); }
      }
    } catch (e) { console.error('nettoyage photos :', e.message); }
    // Nettoyage des compteurs des jours passés
    const props = PropertiesService.getScriptProperties();
    const aujourdhui = jour_();
    props.getKeys().forEach(k => {
      if (/^(LIBRES|PHOTOS|ALERTE_[A-Z]+)_\d{4}-\d{2}-\d{2}$/.test(k) && k.slice(-10) < aujourdhui) props.deleteProperty(k);
    });
  } finally {
    verrou.releaseLock();
  }
}

// À lancer après le déploiement (le relancer ne crée pas de doublon : chaque déclencheur est supprimé puis recréé)
//  - renvoyerMailsEnAttente toutes les 2 h (lot 0)
//  - traiterComptes toutes les 10 min, et surModificationSheet à chaque modification du Sheet (lot 2 : cases
//    « Réinitialiser » et « Déconnecter », onglet « Accès chantiers ») ; lot 10 : traiterComptes lance aussi, après les
//    comptes, le récapitulatif « À commander » (du lundi au vendredi, au premier passage après 15 h 45) ; lot 10b : puis le
//    point du vendredi (le vendredi, au premier passage après 14 h, une fois mis en service par demarrerPointDuVendredi)
//  - mesurerStockage chaque nuit vers 2 h, poursuivreMesureStockage une heure plus tard (ne fait quelque chose que si le
//    tour de mesure n'est pas fini), traiterPurges toutes les 30 min (sort tout de suite s'il n'y a rien à faire) (lot 5)
const DECLENCHEURS = ['renvoyerMailsEnAttente', 'traiterComptes', 'surModificationSheet', 'mesurerStockage', 'poursuivreMesureStockage', 'traiterPurges'];
function installerDeclencheurs() {
  ScriptApp.getProjectTriggers()
    .filter(t => DECLENCHEURS.indexOf(t.getHandlerFunction()) > -1)
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('renvoyerMailsEnAttente').timeBased().everyHours(2).create();
  ScriptApp.newTrigger('traiterComptes').timeBased().everyMinutes(10).create();
  ScriptApp.newTrigger('surModificationSheet').forSpreadsheet(SpreadsheetApp.getActiveSpreadsheet()).onEdit().create();
  ScriptApp.newTrigger('mesurerStockage').timeBased().atHour(2).nearMinute(0).everyDays(1).create();
  ScriptApp.newTrigger('poursuivreMesureStockage').timeBased().atHour(3).nearMinute(15).everyDays(1).create();
  ScriptApp.newTrigger('traiterPurges').timeBased().everyMinutes(30).create();
  const m = 'Déclencheurs installés : renvoyerMailsEnAttente (2 h), traiterComptes (10 min), surModificationSheet (à chaque modification), '
    + 'mesurerStockage (chaque nuit vers 2 h), poursuivreMesureStockage (vers 3 h), traiterPurges (30 min).';
  Logger.log(m); return m;
}

// Retire les déclencheurs de l'appli (à lancer sur la copie TEST après les essais : les 90 min de déclencheurs par jour
// sont partagées par tout le compte Google, production comprise)
function retirerDeclencheurs() {
  let n = 0;
  ScriptApp.getProjectTriggers().filter(t => DECLENCHEURS.indexOf(t.getHandlerFunction()) > -1)
    .forEach(t => { ScriptApp.deleteTrigger(t); n++; });
  const m = n + ' déclencheur(s) retiré(s). (installerDeclencheurs pour les remettre.)';
  Logger.log(m); return m;
}

// Google laisse maintenant cocher les droits UN PAR UN sur son écran d'autorisation (« granular OAuth consent », 2025) : s'il en
// manque un, le programme tourne quand même et n'échoue qu'à la ligne qui en a besoin (« Vous n'êtes pas autorisé à appeler… »),
// sans rien redemander. Lancée À LA MAIN dans l'éditeur, cette fonction fait revenir l'écran quand un droit manque (l'exécution
// s'arrête là : c'est voulu, il n'y a donc PAS de try/catch autour) ; quand tout est donné, elle ne fait rien.
// Elle n'agit que sur le projet où elle est lancée. Ne jamais l'appeler depuis un réveil ou depuis l'appli (personne pour répondre).
function redemanderAutorisations() {
  if (typeof ScriptApp.requireAllScopes !== 'function' || !ScriptApp.AuthMode) return 'Autorisations Google : ce Google ne sait pas les contrôler (rien n’est redemandé)';
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  return 'Autorisations Google : toutes données';
}

// À lancer après chaque modification des Propriétés du script : vérifie que tout est en place
function verifierConfig() {
  const droits = redemanderAutorisations();   // d'abord : un droit manquant fait revenir l'écran d'autorisation de Google
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const lignes = ['Loué App API ' + VERSION_API, '✅ ' + droits];
  const ok = (cond, texte) => lignes.push((cond ? '✅ ' : '❌ ') + texte);
  try { ok(true, 'Dossier racine : ' + DriveApp.getFolderById(driveRootId_()).getName()); }
  catch (e) { ok(false, 'DRIVE_ROOT_ID : ' + e.message); }
  try { ok(true, 'Dossier Planning : ' + DriveApp.getFolderById(drivePlanningId_()).getName()); }
  catch (e) { ok(false, 'DRIVE_PLANNING_ID : ' + e.message); }
  ok(estEmail_(emailAdmin_()), 'Adresse de Franck (alertes, copies) : ' + emailAdmin_());
  [SHEET_CONTACTS, SHEET_CONTACT_NOTES, SHEET_CHANTIERS].forEach(n => ok(!!ss.getSheetByName(n), 'Onglet « ' + n + ' »'));
  lignes.push(verifierDossiers_());   // lot 1.5 : fichier des noms de dossiers
  // Lot 7 : onglet des signalements (créé par installerLot7Test / installerLot7Production)
  ok(!!ss.getSheetByName(SHEET_SIGNALEMENTS), 'Onglet « ' + SHEET_SIGNALEMENTS + ' » (sinon lancer installerLot7Test ou installerLot7Production)');
  // Lot 1 R2 : onglet des matériaux proposés par le bordereau matériaux (créé vide, avec ses titres)
  if (!ss.getSheetByName(SHEET_MAT_BORDEREAU)) {
    feuille_(SHEET_MAT_BORDEREAU, ['Type', 'Matériau', 'Quantité']);
    lignes.push('✅ Onglet « ' + SHEET_MAT_BORDEREAU + ' » créé (vide) : une ligne par matériau — A le type, B le matériau, C la quantité');
  } else ok(true, 'Onglet « ' + SHEET_MAT_BORDEREAU + ' »');
  const presents = ScriptApp.getProjectTriggers().map(t => t.getHandlerFunction());
  // Sur la copie TEST, les déclencheurs ne sont posés que pendant les essais (quota partagé avec la production) :
  // leur absence n'y est pas une erreur
  const surTest = environnementReel_().env === 'TEST';
  DECLENCHEURS.forEach(d => {
    if (presents.indexOf(d) > -1) ok(true, 'Déclencheur ' + d + (surTest ? ' (copie TEST : à retirer après les essais, retirerDeclencheurs)' : ''));
    else if (surTest) lignes.push('➖ Déclencheur ' + d + ' : absent (normal sur la copie TEST hors essais)');
    else ok(false, 'Déclencheur ' + d + ' (sinon lancer installerDeclencheurs)');
  });
  lignes.push(verifierComptes_());    // lot 2 : comptes, clé, partage du Sheet, transition
  lignes.push(verifierStockage_());   // lot 5 : onglets Stockage et Purges, place du compte
  lignes.push(verifierDemandes_());   // lot 10 : onglet Demandes, récapitulatif « À commander »
  lignes.push(verifierVendredi_());   // lot 10b : le point du vendredi
  lignes.push(verifierSeries_());     // lot 16 : le réglage, la propriété PLANNING_SHEET_ID, le registre du planning
  lignes.push(verifierSkill_());      // un numéro de série demandé par un skill : allumé ou éteint (la clé n'est jamais affichée)
  // Outillage : les outils d'essai (porte de service et sa clé) ne doivent exister que sur la copie TEST
  const ou = environnementReel_(), porte = typeof outilTest_ === 'function', cleOutils = !!propriete_('CLE_OUTILS_TEST');
  if (ou.env === 'INCOHERENT') ok(false, 'Environnement incohérent : la propriété ENVIRONNEMENT et le nom du Sheet « ' + ou.sheet + ' » ne disent pas la même chose');
  if (ou.env !== 'TEST' && porte) ok(false, 'Ce serveur contient les OUTILS D’ESSAI (porte de service) : il ne doit tourner que sur la copie TEST. Recoller le Code.gs de production');
  if (ou.env !== 'TEST' && cleOutils) ok(false, 'La propriété CLE_OUTILS_TEST ne doit exister que sur la copie TEST : la supprimer ici');
  // Un déclencheur des outils d'essai resté en place (son code n'existe plus après un envoi « sans porte ») échouerait en boucle
  const restes = presents.filter(d => /^outilTest/.test(d));
  if (restes.length) ok(false, 'Déclencheur d’essai resté en place (' + restes.join(', ') + ') : le supprimer (éditeur → icône réveil « Déclencheurs » → ⋮ → Supprimer)');
  if (ou.env === 'TEST' && (porte || cleOutils)) lignes.push('Outils d’essai (copie TEST) : porte ' + (porte ? 'présente' : 'absente') + ', clé ' + (cleOutils ? 'présente' : 'absente'));
  // Lot 5b : le réglage du mail unique (propriété MAIL_UNIQUE), lu à chaque fiche — aucun déploiement à refaire pour le changer
  const mailUnique = modeMailUnique_(), mailUniqueTape = String(propriete_('MAIL_UNIQUE')).trim();
  if (mailUnique === 'non' && mailUniqueTape && mailUniqueTape.toLowerCase() !== 'non') {
    ok(false, 'Mail unique (propriété MAIL_UNIQUE) : valeur « ' + mailUniqueTape + ' » inconnue, lue comme « non » (valeurs possibles : non, cache, conducteur)');
  } else {
    ok(true, 'Mail unique (propriété MAIL_UNIQUE) : ' + {
      non: 'non — un mail par adresse connue, comme avant le lot 5b',
      cache: 'cache — un seul mail par fiche pour les adresses connues, « À » vide, tout le monde en copie cachée',
      conducteur: 'conducteur — un seul mail par fiche pour les adresses connues, « À » = le conducteur du chantier s’il est destinataire, les autres en copie cachée',
    }[mailUnique]);
  }
  // Lot 14 : les demandes d'absence (ligne « Adresses de la direction » de l'onglet Réglages). Les adresses ne sont pas affichées.
  const absR = absReglage_();
  if (!absR.installe) lignes.push('• Absences (lot 14) : pas installé — les demandes partent comme avant');
  else if (!absR.adresses.length) ok(false, 'Absences (onglet ' + SHEET_REGLAGES + ', ligne « ' + ABS_REGLAGE + ' ») : éteint, ' + absR.probleme + ' — les demandes partent comme avant, avec une alerte à Franck');
  else ok(true, 'Absences (onglet ' + SHEET_REGLAGES + ', ligne « ' + ABS_REGLAGE + ' ») : allumé — ' + absR.adresses.length + ' adresse(s) de la direction'
    + (absR.ignorees ? ', ' + absR.ignorees + ' texte(s) ignoré(s)' : '') + ' ; boutons du mail vers ' + absAdresseAppli_());
  lignes.push("Destinataires de mails encore possibles aujourd'hui : " + MailApp.getRemainingDailyQuota());
  Logger.log(lignes.join('\n'));
  return lignes.join('\n');
}


// ══════════════════════════════════════════════════════════
// ESSAI DU MAIL UNIQUE (lot 5b : essais E1, E4 et E5 de docs/lot5b-procedure.md) — copie TEST SEULEMENT
// Envoie UN mail sans « À », avec en copie cachée les adresses de la propriété du script ESSAI_MAIL_UNIQUE (2 à 5 adresses
// de Franck, séparées par une virgule), par la commande même du serveur (GmailApp.sendEmail), et lit le quota avant et après.
// Aucune adresse n'est écrite dans le code. Hors de la copie TEST, la fonction ne fait rien.
// ══════════════════════════════════════════════════════════
function essaiMailUnique() {
  const fin = lignes => { const t = lignes.join('\n'); Logger.log(t); return t; };
  const ou = environnementReel_();
  if (ou.env !== 'TEST') return fin(['Essai refusé : cette fonction tourne seulement sur la copie TEST (ici : ' + ou.env + ', Sheet « ' + ou.sheet + ' »). Aucun mail envoyé.']);
  const adresses = decouperAdresses_(propriete_('ESSAI_MAIL_UNIQUE'));
  if (adresses.length < 2 || adresses.length > 5) {
    return fin(['Essai non lancé : la propriété du script ESSAI_MAIL_UNIQUE doit contenir 2 à 5 adresses à toi, séparées par une virgule ('
      + adresses.length + ' adresse(s) lue(s)). Aucun mail envoyé.']);
  }
  const lignes = ['Essai du mail unique (' + VERSION_API + ') — un mail sans « À », en copie cachée à : ' + adresses.join(', ')];
  let avant = -1, apres = -1;
  try { avant = MailApp.getRemainingDailyQuota(); } catch (e) {}
  // Quota du jour trop bas : l'essai ne dirait rien (Google refuserait pour une autre raison que le « À » vide)
  if (avant >= 0 && avant < adresses.length + RESERVE_ADMIN) {
    return fin(['Essai non lancé : il ne reste que ' + avant + ' destinataire(s) de mail possible(s) aujourd’hui (il en faut au moins '
      + (adresses.length + RESERVE_ADMIN) + '). Ce n’est pas un refus de Google : refais l’essai demain. Aucun mail envoyé.']);
  }
  try {
    const pdf = HtmlService.createHtmlOutput('<p>Essai du mail unique — Loué App</p>').getAs('application/pdf').setName('essai-mail-unique.pdf');
    GmailApp.sendEmail('', '[Loué App] Essai du mail unique',
      'Bonjour,\n\nCeci est un essai de Loué App : un mail sans destinataire visible, envoyé en copie cachée.\n'
      + 'Merci de noter s’il est arrivé dans la boîte de réception ou dans les indésirables.\n\nLoué App',
      { bcc: adresses.join(', '), attachments: [pdf], name: NOM_ENTREPRISE });
  } catch (err) {
    lignes.push('E1 : ❌ Google a refusé le mail (« ' + err.message + ' ») : laisser MAIL_UNIQUE à « non » et envoyer cette ligne à Claude.');
    return fin(lignes);
  }
  lignes.push('E1 : ✅ Google a accepté un mail sans « À ». Regarder maintenant les boîtes (E2) : boîte de réception ou indésirables ?');
  try { apres = MailApp.getRemainingDailyQuota(); } catch (e) {}
  const compte = avant - apres;
  lignes.push('E4 : ' + (compte === adresses.length ? '✅' : '⚠') + ' quota : ' + avant + ' avant, ' + apres + ' après → Google a compté '
    + compte + ' destinataire(s) (attendu : ' + adresses.length + ').');
  return fin(lignes);
}


// ══════════════════════════════════════════════════════════
// ESSAI DE MISE EN PAGE DES PHOTOS (lot 1, retouche R1) — à lancer sur TEST, AUCUN mail envoyé
// Fabrique 3 PDF d'essai à la racine du Drive de l'appli (« _ESSAI MISE EN PAGE … ») et écrit dans le journal,
// pour chacun : le format de page réel du PDF de Google, le nombre de pages obtenu et le nombre prévu.
// Si une ligne dit « refait », le contrôle automatique a dû corriger : envoyer le journal à Claude.
// ══════════════════════════════════════════════════════════
const ESSAI_PHOTO_JPEG = '/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAAGAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDEooor9dPyQ//Z';
const ESSAI_CROQUIS_PNG = 'iVBORw0KGgoAAAANSUhEUgAAACIAAAAVCAIAAACsWquAAAAAZUlEQVR4nL3NOw7AIAwEUQ7h+1/VKYIERJbjzy5TTPuGXGmIiKq+J7UYqnQwPMxgGJLNwDGPAWL/DEQKMX0swXSwNFOTKkwBqzMpqcXEMQATwWCMLyEZB8MzJsZiPhKR2bHJXOgBFDn9wGtZlnUAAAAASUVORK5CYII=';
function essaiMiseEnPage() {
  const racine = DriveApp.getFolderById(driveRootId_());
  const photo = label => ({ data: ESSAI_PHOTO_JPEG, mimeType: 'image/jpeg', label: label || '' });
  const croquis = { data: ESSAI_CROQUIS_PNG, mimeType: 'image/png', label: 'Croquis' };
  const ligne = (i, n) => ({ repere: 'R' + i, qte: 2, long: 2040, larg: 830, haut: 40, section: '40x40', materiau: 'Médium', finition: 'BLANC', quincaillerie: 'Paumelles', observations: n });
  const cas = [
    ['fabrication', modele_fabrication, { chantier: 'ESSAI MISE EN PAGE', date: '01/01/2026', auteur: 'Essai', chefAtelier: 'Essai', conducteur: 'Essai', delai: 'Essai',
      blocs: [{ id: 1, type: 'divers', rows: [ligne(1, 'photo en page 1'), ligne(2, 'croquis en page 2')] }], photosBase64: [photo('Photo : toute la place sous le tableau'), croquis] }],
    ['quitus', modele_quitus, { chantier: 'ESSAI MISE EN PAGE', date: '01/01/2026', heure: '12h00', intervenant: 'Essai', solde: 'OUI',
      description: 'Essai : 1 photo en page 1 sous les signatures, 2 photos sur la page 2.', photosBase64: [photo('1'), photo('2'), photo('3')] }],
    ['bordereau', modele_bordereau, { type: 'bordereau-materiaux', chantier: 'ESSAI MISE EN PAGE', date: '01/01/2026', heure: '12h00', soussigne: 'Essai', preneur: 'Essai',
      entreprise: 'Essai', typeDoc: 'Kit', nombre: '1', listeMateriaux: '2 × Vis\n1 × Mousse', photosBase64: [photo('Photo en page 1')] }],
  ];
  const lignes = ['Essai de mise en page (' + VERSION_API + ')'];
  cas.forEach(([nom, modele, d]) => {
    const html = modele(d, esc_);
    const brut = HtmlService.createHtmlOutput(html).getAs('application/pdf');
    const info = infoPdf_(brut);
    const prevues = pagesPrevues_(html);
    const blob = pdfDuModele_(modele, d, '_ESSAI MISE EN PAGE ' + nom + '.pdf');
    const refait = info.pages && info.pages > prevues;
    const anciens = racine.getFilesByName(blob.getName());
    while (anciens.hasNext()) anciens.next().setTrashed(true);
    racine.createFile(blob);
    lignes.push((refait ? '⚠ ' : '✅ ') + nom + ' : format ' + (info.l ? info.l + ' × ' + info.h + ' mm' : 'illisible')
      + ', ' + (info.pages || '?') + ' page(s) pour ' + prevues + ' prévue(s)' + (refait ? ' → contrôle : PDF refait (voir le journal d’exécution)' : ''));
  });
  lignes.push('PDF à ouvrir à la racine du Drive de l’appli : « _ESSAI MISE EN PAGE … » (à supprimer ensuite).');
  Logger.log(lignes.join('\n'));
  return lignes.join('\n');
}


// ══════════════════════════════════════════════════════════
// PARTAGES PAR LIEN (lot 0) — TEST d'abord, puis réel avec l'accord de Franck
// 1. listerPartages()   : remplit l'onglet « Partages (lot 0) » (relancer tant que le journal dit « À suivre »)
// 2. Franck télécharge l'onglet en CSV dans _prive/ (sauvegarde)
// 3. retirerPartages()  : passe en « accès limité » ce qui est marqué « à retirer »
// 4. remettrePartages() : en cas de problème, remet les partages d'origine
// ══════════════════════════════════════════════════════════
const DUREE_MAX_MS = 4.5 * 60 * 1000;   // on s'arrête avant la limite de 6 min ; il suffit de relancer

function listerPartages() {
  const debut = Date.now();
  const props = PropertiesService.getScriptProperties();
  const rootId = driveRootId_(), planningId = drivePlanningId_();
  let phase = props.getProperty('PARTAGES_PHASE') || '';
  const sh = feuille_(SHEET_PARTAGES, ['Type','Nom','Chemin','ID',"Accès d'origine","Permission d'origine",'Décision','État']);
  if (!phase || phase === 'terminé') {
    if (sh.getLastRow() > 1) {
      const etats = sh.getRange(2, 8, sh.getLastRow() - 1, 1).getValues().map(r => String(r[0]));
      if (etats.some(e => /^(retiré|remis)/.test(e))) {
        const msg = "Refusé : l'onglet « " + SHEET_PARTAGES + " » sert au retour arrière (des partages ont déjà été retirés). "
          + "Pour refaire une liste, renommer d'abord cet onglet (exemple : « Partages (lot 0) ancien »).";
        Logger.log(msg);
        return msg;
      }
      sh.getRange(2, 1, sh.getLastRow() - 1, 8).clearContent();
    }
    phase = 'fichiers';
    props.deleteProperty('PARTAGES_JETON');
  }
  const requete = "(visibility = 'anyoneWithLink' or visibility = 'anyoneCanFind') and trashed = false";
  const cache = {};
  const lignes = [];
  let total = 0;
  while (phase !== 'terminé') {
    const jeton = props.getProperty('PARTAGES_JETON');
    const it = jeton
      ? (phase === 'fichiers' ? DriveApp.continueFileIterator(jeton) : DriveApp.continueFolderIterator(jeton))
      : (phase === 'fichiers' ? DriveApp.searchFiles(requete) : DriveApp.searchFolders(requete));
    while (it.hasNext() && Date.now() - debut < DUREE_MAX_MS) {
      const el = it.next();
      const chemin = cheminDansAppli_(el, rootId, planningId, cache);
      if (!chemin) continue;  // fichier hors de l'appli : on n'y touche pas
      const morceaux = chemin.split(' › ');
      // Lot 5c : le planning n'est plus gardé partagé (il est envoyé par le serveur aux seuls comptes de l'appli)
      const garder = morceaux[0] === 'RACINE' && SOUS_DOSSIERS_PARTAGES.indexOf(morceaux[2]) > -1;
      lignes.push([phase === 'fichiers' ? 'fichier' : 'dossier', el.getName(), chemin, el.getId(),
        String(el.getSharingAccess()), String(el.getSharingPermission()),
        garder ? 'garder' : 'à retirer', ''].map(cellule_));
    }
    // Les lignes sont écrites AVANT d'enregistrer où l'on en est : rien n'est perdu si l'exécution est coupée
    if (lignes.length) { sh.getRange(sh.getLastRow() + 1, 1, lignes.length, 8).setValues(lignes); total += lignes.length; lignes.length = 0; }
    if (it.hasNext()) {
      props.setProperty('PARTAGES_JETON', it.getContinuationToken());
      props.setProperty('PARTAGES_PHASE', phase);
      break;
    }
    props.deleteProperty('PARTAGES_JETON');
    phase = phase === 'fichiers' ? 'dossiers' : 'terminé';
    props.setProperty('PARTAGES_PHASE', phase);
  }
  const msg = phase === 'terminé'
    ? 'Liste terminée (' + (sh.getLastRow() - 1) + " élément(s)). Télécharger l'onglet en CSV dans _prive/, puis lancer retirerPartages()."
    : 'À suivre : ' + total + ' élément(s) ajouté(s). Relancer listerPartages() pour continuer.';
  Logger.log(msg);
  return msg;
}

// Chemin d'un fichier ou dossier depuis la racine de l'appli ("RACINE/…" ou "PLANNING/…"), ou '' s'il est ailleurs
function cheminDansAppli_(el, rootId, planningId, cache) {
  const id0 = el.getId();
  const SEP = ' › ';   // et non « / », qui apparaît dans certains noms de chantiers
  if (id0 === rootId) return 'RACINE';
  if (id0 === planningId) return 'PLANNING';
  const noms = [el.getName()];
  const traverses = [];   // dossiers parcourus, pour remplir le cache
  let parents = el.getParents();
  let base = '';
  for (let niveau = 0; niveau < 12 && parents.hasNext(); niveau++) {
    const p = parents.next();
    const id = p.getId();
    if (cache[id] !== undefined) { base = cache[id]; break; }
    if (id === rootId)     { base = 'RACINE';   break; }
    if (id === planningId) { base = 'PLANNING'; break; }
    traverses.push(id);
    noms.push(p.getName());
    parents = p.getParents();
  }
  // Le cache retient, pour chaque dossier traversé, son chemin complet (ou '' s'il est hors de l'appli)
  for (let k = 0; k < traverses.length; k++) {
    cache[traverses[k]] = base ? base + SEP + noms.slice(k + 1).reverse().join(SEP) : '';
  }
  return base ? base + SEP + noms.reverse().join(SEP) : '';
}

function retirerPartages() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('PARTAGES_PHASE') !== 'terminé') {
    Logger.log("La liste n'est pas terminée : lancer d'abord listerPartages() jusqu'à « Liste terminée ».");
    return;
  }
  return modifierPartages_(r => r[7] === '' || String(r[7]).indexOf('remis') === 0 || String(r[7]).indexOf('erreur') === 0,
    el => {
      // Un fichier rendu privé par son dossier (partage hérité) n'a plus rien à retirer
      if (String(el.getSharingAccess()) === 'PRIVATE') return 'déjà privé (dossier parent)';
      el.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
    }, 'retiré le ');
}

function remettrePartages() {
  return modifierPartages_(r => String(r[7]).indexOf('retiré') === 0,
    (el, r) => el.setSharing(DriveApp.Access[r[4]], DriveApp.Permission[r[5]]), 'remis le ');
}

// Secours : si l'onglet a été perdu et réimporté depuis la sauvegarde CSV (colonne État vide),
// remet le partage d'origine de TOUTES les lignes « à retirer », quel que soit leur état.
function remettreDepuisSauvegarde() {
  return modifierPartages_(r => String(r[7]).indexOf('remis') !== 0,
    (el, r) => el.setSharing(DriveApp.Access[r[4]], DriveApp.Permission[r[5]]), 'remis le ');
}

function modifierPartages_(aTraiter, action, texteEtat) {
  const debut = Date.now();
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_PARTAGES);
  if (!sh || sh.getLastRow() < 2) { Logger.log('Onglet « ' + SHEET_PARTAGES + ' » vide.'); return; }
  const valeurs = sh.getRange(2, 1, sh.getLastRow() - 1, 8).getValues();
  let faits = 0, restants = 0;
  // Les dossiers d'abord : leurs fichiers perdent alors le partage hérité
  const ordre = valeurs.map((r, i) => i).sort((a, b) => (valeurs[a][0] === 'dossier' ? 0 : 1) - (valeurs[b][0] === 'dossier' ? 0 : 1));
  ordre.forEach(i => {
    const r = valeurs[i];
    if (r[6] !== 'à retirer' || !aTraiter(r)) return;
    if (Date.now() - debut > DUREE_MAX_MS) { restants++; return; }
    try {
      const el = r[0] === 'dossier' ? DriveApp.getFolderById(r[3]) : DriveApp.getFileById(r[3]);
      const note = action(el, r);
      sh.getRange(i + 2, 8).setValue(texteEtat + Utilities.formatDate(new Date(), 'Europe/Paris', 'dd/MM/yyyy HH:mm')
        + (note ? ' — ' + note : ''));
      faits++;
    } catch (err) {
      sh.getRange(i + 2, 8).setValue('erreur : ' + err.message);
    }
  });
  const msg = faits + ' élément(s) traité(s).' + (restants ? ' ' + restants + ' restant(s) : relancer la même fonction.' : ' Terminé.');
  Logger.log(msg);
  return msg;
}


// ══════════════════════════════════════════════════════════
// PARTAGES PAR LIEN RESTÉS DANS LES DOSSIERS « Plans » (lot 4b) — LECTURE SEULE
// Jusqu'au lot 4b, ouvrir la tuile « Plans » mettait chaque fichier du dossier Plans d'un chantier en partage
// « toute personne disposant du lien ». La tuile est retirée et l'appli ne pose plus ces partages, mais ceux
// déjà posés restent : c'est Franck qui décide de les retirer (à la main dans Drive).
// listerPartagesPlans() écrit dans l'onglet « Partages Plans » les fichiers et dossiers encore partagés.
// Elle ne modifie RIEN dans le Drive (aucun partage changé, rien de supprimé, rien de déplacé).
// Si le journal dit « À suivre », la relancer : elle reprend où elle s'était arrêtée.
// ══════════════════════════════════════════════════════════
const SHEET_PARTAGES_PLANS = 'Partages Plans';
const ENTETES_PARTAGES_PLANS = ['Chantier', 'Chemin', 'Nom', 'Élément', 'Type de partage', 'Modifié le', 'Identifiant'];
const TEXTES_PARTAGE = {
  ANYONE_WITH_LINK: 'toute personne disposant du lien', ANYONE: 'public (trouvable sur Internet)',
  DOMAIN_WITH_LINK: 'toute personne du domaine disposant du lien', DOMAIN: 'toute personne du domaine',
};
const TEXTES_DROIT = { VIEW: 'lecture', COMMENT: 'commentaire', EDIT: 'modification' };

function listerPartagesPlans() {
  const debut = Date.now();
  const tempsDepasse = () => Date.now() - debut > DUREE_MAX_MS;
  const props = PropertiesService.getScriptProperties();
  const sh = feuille_(SHEET_PARTAGES_PLANS, ENTETES_PARTAGES_PLANS);
  let suite = null;
  try { suite = JSON.parse(props.getProperty('PARTAGES_PLANS_SUITE') || 'null'); } catch (e) {}
  // Une reprise n'est suivie que si elle est récente ET si l'onglet contient exactement ce qu'elle y avait écrit :
  // sinon (relance des jours plus tard, onglet supprimé ou modifié entre-temps) la liste serait annoncée « terminée »
  // alors qu'il y manquerait les premiers chantiers. Dans le doute, on repart de zéro.
  if (suite && (!(Date.now() - Number(suite.debut) < 3600000) || Math.max(0, sh.getLastRow() - 1) !== Number(suite.lignes))) suite = null;
  if (!suite) {
    // Nouvelle liste : l'ancienne est effacée (cet onglet n'est qu'un état des lieux, il ne sert à aucun retour arrière)
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, ENTETES_PARTAGES_PLANS.length).clearContent();
    suite = { apres: '', chantiers: 0, sansPlans: 0, incomplets: 0, partages: 0, lignes: 0, debut: Date.now() };
  }
  const chantiers = dossiersChantiersConnus_();
  // Nom du dossier Plans : celui de dossiers.json s'il existe (sinon le nom par défaut, sans créer le fichier : lecture seule)
  const cheminPlans = fichierDossiers_(DriveApp.getFolderById(driveRootId_())) ? dossiers_().documents.plans : DOSSIERS_DEFAUT.documents.plans;
  const cheminsPlans = [cheminPlans, DOSSIERS_DEFAUT.documents.plans, 'Plans'].filter((c, i, t) => c && t.indexOf(c) === i);
  let fini = true, faitsCePassage = 0;
  for (let i = 0; i < chantiers.length; i++) {
    const ch = chantiers[i];
    if (suite.apres && ch.id <= suite.apres) continue;   // déjà fait lors d'un passage précédent
    if (tempsDepasse()) { fini = false; break; }
    const lignes = [];
    // 4 : le dossier du chantier lui-même, s'il est partagé (tout ce qu'il contient l'est alors aussi)
    partageDe_(ch.dossier, ch.nom, '', 'dossier du chantier', lignes);
    const plans = [];
    cheminsPlans.forEach(c => sousDossiersParChemin_(ch.dossier, c).forEach(d => { if (!plans.some(x => x.getId() === d.getId())) plans.push(d); }));
    let complet = true;
    for (let k = 0; k < plans.length && complet; k++) complet = partagesDuDossier_(plans[k], ch.nom, plans[k].getName(), lignes, tempsDepasse);
    // Limite de temps au milieu d'un chantier : il sera refait en entier au passage suivant. S'il est le premier
    // du passage, il ne tiendra jamais dans un passage : ce qui a été vu est écrit, avec une ligne « liste incomplète »
    if (!complet && faitsCePassage) { fini = false; break; }
    suite.partages += lignes.length;
    if (!complet) { lignes.push([ch.nom, '', '⚠ liste incomplète pour ce chantier (trop d’éléments pour un seul passage)', '', '', '', '']); suite.incomplets++; }
    // Les lignes sont écrites AVANT de noter où l'on en est : rien n'est perdu si l'exécution est coupée
    if (lignes.length) sh.getRange(sh.getLastRow() + 1, 1, lignes.length, ENTETES_PARTAGES_PLANS.length).setValues(lignes.map(l => l.map(cellule_)));
    suite.apres = ch.id; suite.chantiers++; faitsCePassage++; suite.lignes += lignes.length;
    if (!plans.length) suite.sansPlans++;
    props.setProperty('PARTAGES_PLANS_SUITE', JSON.stringify(suite));
  }
  const n = suite.partages;   // les éléments partagés (les lignes « ⚠ liste incomplète » ne comptent pas)
  let msg;
  if (!fini) {
    msg = 'À suivre : ' + suite.chantiers + ' dossier(s) de chantier parcouru(s) sur ' + chantiers.length + ', ' + n
      + ' ligne(s) dans l’onglet « ' + SHEET_PARTAGES_PLANS + ' ». Relancer listerPartagesPlans() pour continuer.';
  } else {
    props.deleteProperty('PARTAGES_PLANS_SUITE');
    msg = ['Liste terminée : ' + n + ' ligne(s) dans l’onglet « ' + SHEET_PARTAGES_PLANS + ' » (fichiers et dossiers encore partagés par lien dans les dossiers « ' + cheminPlans + ' » des chantiers).',
      suite.chantiers + ' dossier(s) de chantier parcouru(s), dont ' + suite.sansPlans + ' sans dossier « ' + cheminPlans + ' ».',
      suite.incomplets ? '⚠ ' + suite.incomplets + ' chantier(s) avec une liste incomplète (voir les lignes ⚠ de l’onglet).' : '',
      'Rien n’a été modifié dans le Drive : c’est vous qui décidez de retirer ces partages (dans Drive : clic droit → Partager → « Accès limité »).',
      'Un élément peut être partagé seulement parce que le dossier qui le contient l’est : commencez par les dossiers, du plus haut au plus bas, puis relancez cette liste pour voir ce qui reste.',
      'Les raccourcis ne sont pas suivis : seul le partage du raccourci est lu, pas celui du fichier qu’il désigne.',
    ].filter(Boolean).join('\n');
  }
  Logger.log(msg);
  return msg;
}

// Dossiers de chantier connus : ceux de l'onglet « Dossiers chantiers » et les sous-dossiers de la racine
// (hors dossiers techniques et corbeille), sans doublon, toujours dans le même ordre (par identifiant) pour la reprise
function dossiersChantiersConnus_() {
  const parId = {};
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_DOSSIERS);   // lu seulement : jamais créé ici
  (sh ? sh.getDataRange().getValues().slice(1) : []).forEach(l => {
    const id = String(l[2] || '').trim();
    if (!id || parId[id]) return;
    try { const d = DriveApp.getFolderById(id); if (!d.isTrashed()) parId[id] = { id: id, nom: String(l[0] || d.getName()), dossier: d }; } catch (e) {}
  });
  const it = DriveApp.getFolderById(driveRootId_()).getFolders();
  while (it.hasNext()) {
    const d = it.next();
    if (d.isTrashed() || estDossierTechnique_(d) || parId[d.getId()]) continue;
    parId[d.getId()] = { id: d.getId(), nom: d.getName(), dossier: d };
  }
  return Object.keys(parId).sort().map(id => parId[id]);
}

// Tous les sous-dossiers « A/B » d'un dossier (Drive accepte plusieurs dossiers du même nom : aucun n'est oublié)
function sousDossiersParChemin_(parent, chemin) {
  const morceaux = String(chemin || '').split('/').map(x => x.trim()).filter(Boolean);
  if (!morceaux.length) return [];
  let niveau = [parent];
  morceaux.forEach(nom => {
    const suivants = [];
    niveau.forEach(d => { const it = d.getFoldersByName(nom); while (it.hasNext()) { const x = it.next(); if (!x.isTrashed()) suivants.push(x); } });
    niveau = suivants;
  });
  return niveau;
}

// Ajoute à « lignes » l'élément (dossier ou fichier) s'il est partagé ; LECTURE SEULE.
function partageDe_(el, chantier, chemin, type, lignes) {
  let acces, droit = '';
  try { acces = String(el.getSharingAccess()); droit = String(el.getSharingPermission()); }
  catch (e) { acces = 'ILLISIBLE'; droit = e.message; }
  if (acces === 'PRIVATE') return;
  const texte = acces === 'ILLISIBLE' ? 'partage illisible (' + droit + ') : à regarder dans Drive'
    : (TEXTES_PARTAGE[acces] || acces) + (TEXTES_DROIT[droit] ? ' — ' + TEXTES_DROIT[droit] : '');
  let date = '';
  try { date = Utilities.formatDate(el.getLastUpdated(), 'Europe/Paris', 'dd/MM/yyyy'); } catch (e) {}
  lignes.push([chantier, chemin, el.getName(), type, texte, date, el.getId()]);
}
// Ajoute à « lignes » le dossier (s'il est partagé), ses fichiers partagés, puis ses sous-dossiers ; LECTURE SEULE.
// Renvoie false si la limite de temps est atteinte avant la fin.
function partagesDuDossier_(dossier, chantier, chemin, lignes, tempsDepasse) {
  const SEP = ' › ';   // comme l'onglet du lot 0 (« / » apparaît dans certains noms)
  const noter = (el, type) => partageDe_(el, chantier, chemin, type, lignes);
  noter(dossier, 'dossier');
  const fichiers = dossier.getFiles();
  while (fichiers.hasNext()) {
    if (tempsDepasse()) return false;
    const f = fichiers.next();
    if (!f.isTrashed()) noter(f, 'fichier');
  }
  const sous = dossier.getFolders();
  while (sous.hasNext()) {
    if (tempsDepasse()) return false;
    const d = sous.next();
    if (!d.isTrashed() && !partagesDuDossier_(d, chantier, chemin + SEP + d.getName(), lignes, tempsDepasse)) return false;
  }
  return true;
}


// ══════════════════════════════════════════════════════════
// COPIE TEST UNIQUEMENT — remplace les vraies adresses par des variantes de celle de Franck
// (franck+contact1@…, qui arrivent dans sa boîte), pour qu'aucun essai n'écrive à un vrai conducteur ou client.
// Refuse de tourner si le Sheet ne s'appelle pas « … TEST … » ou si la propriété ENVIRONNEMENT ≠ TEST.
// ══════════════════════════════════════════════════════════
function anonymiserCopieTest() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (propriete_('ENVIRONNEMENT') !== 'TEST' || !/TEST/i.test(ss.getName())) {
    const msg = 'Refusé : à lancer seulement sur la copie TEST (Sheet nommé « … TEST … » et propriété ENVIRONNEMENT = TEST).';
    Logger.log(msg);
    return msg;
  }
  const admin = emailAdmin_();
  const at = admin.indexOf('@');
  const variante = n => admin.slice(0, at) + '+' + n + admin.slice(at);
  let n = 0;
  [[SHEET_CONTACTS, 3], [SHEET_CONTACT_NOTES, 2]].forEach(([nom, col]) => {
    const sh = ss.getSheetByName(nom);
    if (!sh || sh.getLastRow() < 2) return;
    const plage = sh.getRange(2, col, sh.getLastRow() - 1, 1);
    plage.setValues(plage.getValues().map(r => [r[0] ? variante('contact' + (++n)) : '']));
  });
  const msg = n + ' adresse(s) remplacée(s) par des variantes de ' + admin + '.';
  Logger.log(msg);
  return msg;
}

// ████ Installation.gs ████
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
// INSTALLATION D'UN LOT EN UNE SEULE FONCTION (outillage, décision O-4)
//
// Au lieu de lancer 5 fonctions une par une, Franck lance UNE fonction par lot :
//   installerLotNTest()        sur la copie TEST
//   installerLotNProduction()  en production
// Chacune refuse de tourner dans le mauvais environnement.
//
// Une installation est une liste d'ÉTAPES. Chaque étape a deux parties :
//   fait()   → répond à « est-ce déjà fait ? » en LISANT l'état réel (propriété, onglet, déclencheur…)
//   action() → fait le travail ; lancée SEULEMENT si fait() répond non
// Conséquences : on peut relancer l'installation sans danger (rien de déjà fait n'est rejoué ni réécrit),
// et elle s'arrête à la première erreur (les étapes suivantes ne sont pas lancées).
// Le bilan est écrit dans le journal de l'éditeur et dans l'onglet « Installation » (50 dernières lignes).
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
const SHEET_INSTALLATION = 'Installation';
const INSTALLATION_LIGNES_GARDEES = 50;

// Où sommes-nous ? TEST = propriété ENVIRONNEMENT à TEST ET Sheet nommé « … TEST … ».
// PRODUCTION = ni l'un ni l'autre. Un seul des deux : INCOHÉRENT, on ne touche à rien.
function environnementReel_() {
  const nom = SpreadsheetApp.getActiveSpreadsheet().getName();
  const propTest = propriete_('ENVIRONNEMENT') === 'TEST', nomTest = /TEST/i.test(nom);
  return { sheet: nom, env: propTest && nomTest ? 'TEST' : (!propTest && !nomTest ? 'PRODUCTION' : 'INCOHERENT') };
}

// lot : texte (« Lot 7 »). attendu : 'TEST' ou 'PRODUCTION' (ignoré en contrôle seul).
// etapes : [{ nom, fait: () => vrai/faux, action: () => texte, seulement: 'TEST' | 'PRODUCTION' (facultatif) }]
// options.controleSeul : pose seulement les questions « déjà fait ? », ne lance AUCUNE action.
function installer_(lot, attendu, etapes, options) {
  options = options || {};
  const ou = environnementReel_();
  const mode = options.controleSeul ? 'contrôle seul' : 'installation';
  const lignes = [lot + ' — ' + mode + ' — environnement : ' + ou.env + ' — Sheet « ' + ou.sheet + ' » — serveur ' + VERSION_API];
  const finir = (reussi) => {
    const texte = lignes.join('\n');
    Logger.log(texte);
    try { ecrireBilanInstallation_(lot, ou.env, mode, lignes); }
    catch (e) { Logger.log('(bilan non écrit dans l’onglet « ' + SHEET_INSTALLATION + ' » : ' + e.message + ')'); }
    return { ok: reussi, texte: texte, lignes: lignes };
  };

  if (ou.env === 'INCOHERENT') {
    lignes.push('❌ Refusé : la propriété ENVIRONNEMENT et le nom du Sheet ne disent pas la même chose (TEST = propriété ENVIRONNEMENT à TEST ET Sheet nommé « … TEST … »). Rien n’a été fait.');
    return finir(false);
  }
  if (!options.controleSeul && ou.env !== attendu) {
    lignes.push('❌ Refusé : cette fonction est prévue pour ' + attendu + ', et ce projet est ' + ou.env + '. Rien n’a été fait.');
    return finir(false);
  }

  let aFaire = 0;
  for (let i = 0; i < etapes.length; i++) {
    const e = etapes[i], n = (i + 1) + '/' + etapes.length + ' ' + e.nom;
    if (e.seulement && e.seulement !== ou.env) { lignes.push('➖ ' + n + ' : non concerné sur ' + ou.env); continue; }
    try {
      if (e.fait()) { lignes.push('✅ ' + n + ' : déjà fait'); continue; }
      if (options.controleSeul) { lignes.push('⬜ ' + n + ' : à faire'); aFaire++; continue; }
      if (typeof e.action !== 'function') throw new Error('pas d’action automatique pour cette étape');
      const retour = e.action();
      if (!e.fait()) throw new Error('l’action a tourné mais l’étape n’est toujours pas faite' + (retour ? ' (' + String(retour).slice(0, 200) + ')' : ''));
      lignes.push('✅ ' + n + ' : fait' + (retour ? ' — ' + String(retour).split('\n')[0].slice(0, 200) : ''));
    } catch (err) {
      lignes.push('❌ ' + n + ' : ' + (err && err.message ? err.message : err));
      const reste = etapes.length - i - 1;
      lignes.push('⛔ Arrêt à cette étape' + (reste ? ' : les ' + reste + ' étape(s) suivante(s) n’ont PAS été lancées.' : '.') + ' Envoyer ce bilan à Claude.');
      return finir(false);
    }
  }
  lignes.push(options.controleSeul
    ? (aFaire ? 'Contrôle terminé : ' + aFaire + ' étape(s) à faire. Rien n’a été modifié.' : 'Contrôle terminé : tout est en place. Rien n’a été modifié.')
    : '✅ ' + lot + ' : installation terminée.');
  return finir(true);
}

// Onglet « Installation » : Date, Lot, Environnement, Mode, Ligne — on ne garde que les 50 dernières lignes
function ecrireBilanInstallation_(lot, env, mode, lignes) {
  const sh = feuille_(SHEET_INSTALLATION, ['Date', 'Lot', 'Environnement', 'Mode', 'Bilan']);
  const date = new Date();
  // Écrit juste sous la dernière ligne remplie (appendRow se placerait sous des lignes vidées plus bas)
  const debut = sh.getLastRow() + 1, manque = debut + lignes.length - 1 - sh.getMaxRows();
  if (manque > 0) sh.insertRowsAfter(sh.getMaxRows(), manque);
  if (lignes.length) sh.getRange(debut, 1, lignes.length, 5).setValues(lignes.map(l => [date, lot, env, mode, l]));
  const derniere = sh.getLastRow(), enTrop = derniere - 1 - INSTALLATION_LIGNES_GARDEES;
  if (enTrop > 0) {
    const gardees = sh.getRange(2 + enTrop, 1, INSTALLATION_LIGNES_GARDEES, 5).getValues();
    sh.getRange(2, 1, derniere - 1, 5).clearContent();
    sh.getRange(2, 1, INSTALLATION_LIGNES_GARDEES, 5).setValues(gardees);
  }
}

// ── Lot 2 : CONTRÔLE SEUL ────────────────────────────────────────────────────────────────────────────────
// Le lot 2 a été installé à la main (procédure du lot 2). Cette fonction ne réinstalle rien : elle vérifie
// seulement que chaque étape est en place, et n'écrit rien d'autre que son bilan. Elle ne lance jamais
// preparerOngletsLot2, installerDeclencheurs ni mesurerHachage.
function etapesLot2_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return [
    { nom: 'Clé des jetons (genererCle)', fait: () => !!propriete_('CLE_JETON') },
    { nom: 'Onglets « ' + SHEET_UTILISATEURS + ' » et « ' + SHEET_ACCES + ' » (preparerOngletsLot2)',
      fait: () => !!ss.getSheetByName(SHEET_UTILISATEURS) && !!ss.getSheetByName(SHEET_ACCES) },
    // Sur TEST, les déclencheurs ne sont posés que pendant les essais (quota partagé avec la production)
    { nom: 'Déclencheurs ' + DECLENCHEURS.join(', ') + ' (installerDeclencheurs)', seulement: 'PRODUCTION',
      fait: () => { const p = ScriptApp.getProjectTriggers().map(t => t.getHandlerFunction()); return DECLENCHEURS.every(d => p.indexOf(d) > -1); } },
    { nom: 'Propriété HACHAGE_ITERATIONS (mesurerHachage)', fait: () => !!propriete_('HACHAGE_ITERATIONS') },
  ];
}
function controlerInstallationLot2() {
  return installer_('Lot 2', null, etapesLot2_(), { controleSeul: true }).texte;
}

// ████ Modeles.gs ████
// ═══════════════════════════════════════════════════════════════
// FICHIER GÉNÉRÉ AUTOMATIQUEMENT — NE PAS MODIFIER À LA MAIN
// Copie des modèles de PDF du dossier modeles/ (node outils/construire.js).
// Pour changer un PDF : modifier modeles/<document>.js, relancer la commande, recoller ce fichier.
// ═══════════════════════════════════════════════════════════════

// ── modeles/absence.js ──
// ═══════════════════════════════════════════════════════════════
// MODÈLE UNIQUE du PDF « Demande d'absence »
// Utilisé tel quel par la page (aperçu, impression sur PC) ET par le serveur (PDF envoyé par mail) :
// apps-script/Modeles.gs est une COPIE générée par « node outils/construire.js » — ne jamais la modifier à la main.
// Règles : tableaux et styles en ligne seulement (le convertisseur PDF de Google ne connaît ni flex ni grid),
// pas de backticks imbriqués, tout texte saisi passe par esc().
// d : données de la fiche (textes bruts ; images déjà contrôlées) ; esc : fonction d'échappement
// ═══════════════════════════════════════════════════════════════
function modele_absence(d, esc) {
  var CASE = 'padding:7px 10px;border:1px solid #D8D4CE;';
  var ETIQ = CASE + 'font-weight:700;background:#FAFAF8;font-size:9px;color:#6A6460;text-transform:uppercase;width:38%';
  var TEXTE = 'white-space:pre-wrap;word-break:break-word;overflow-wrap:break-word;';
  var depot = d.dateDepot || '';
  function ligne(titre, valeur, gras) {
    return '<tr><td style="' + ETIQ + '">' + titre + '</td><td style="' + CASE + 'font-size:12px;' + TEXTE + (gras ? 'font-weight:700' : '') + '">'
      + esc(valeur || '—') + '</td></tr>';
  }
  // Case à cocher dessinée par un tableau (le convertisseur PDF ne connaît pas flex)
  function caseACocher(texte) {
    return '<td style="width:16px;height:16px;border:1.5px solid #333333"></td><td style="padding:0 24px 0 8px;font-size:12px">' + texte + '</td>';
  }
  function zoneSignature(titre, contenu, legende, hauteur) {
    return '<td style="width:50%;padding-right:8px;vertical-align:top">'
      + '<div style="font-size:9px;font-weight:700;text-transform:uppercase;color:#6A6460;margin-bottom:4px">' + titre + '</div>'
      + '<div style="border:1px solid #D8D4CE;border-radius:4px;height:' + hauteur + 'px;background:#FAFAF8;text-align:center;padding:4px">' + contenu + '</div>'
      + '<div style="font-size:9px;color:#6A6460;margin-top:3px">' + legende + '</div></td><td style="width:50%"></td>';
  }
  var signature = d.signature ? '<img src="' + d.signature + '" style="max-width:100%;max-height:72px;">' : '';

  return '<html><head><meta charset="utf-8"><style>@page{size:A4;margin:1.5cm}body{font-family:Arial,sans-serif;font-size:10px;margin:0}*{box-sizing:border-box}</style></head><body>'
    + '<table style="width:100%;border-collapse:collapse;margin-bottom:16px;border-bottom:3px solid #B87A00"><tr>'
    + '<td style="vertical-align:middle;width:45%;padding-bottom:10px"><div style="font-weight:800;font-size:16px;color:#1A2B4A">Loué Menuiserie</div>'
    + '<div style="font-size:9px;color:#6A6460">Menuiserie · Charpente · Agencement</div></td>'
    + '<td style="text-align:center;vertical-align:middle;padding-bottom:10px"><div style="font-weight:800;font-size:14px;color:#B87A00">DEMANDE D’ABSENCE</div>'
    + '<div style="font-size:10px;color:#6A6460;margin-top:3px">Déposée le ' + esc(depot || '—') + '</div></td>'
    + '</tr></table>'
    + '<table style="width:100%;border-collapse:collapse;margin-bottom:12px">'
    + ligne('Demandeur', d.nom, true)
    + ligne('Date d’absence', d.dateAbsence)
    + ligne('Durée', d.duree)
    + ligne('Imputation', d.imputation)
    + ligne('Motif', d.motif)
    + (d.precisions ? ligne('Précisions', d.precisions) : '')
    + '</table>'
    + '<div style="padding:8px 12px;background:#FFF3CC;border:1px solid #B87A00;border-radius:4px;font-size:10px;color:#8A5B00;margin-bottom:14px">'
    + 'Les absences seront prises sur votre compteur selon l’imputation choisie.<br>'
    + 'Acceptation selon l’accord de la Direction (voir coupon réponse ci-dessous).</div>'
    + '<table style="width:100%;border-collapse:collapse;margin-bottom:16px;page-break-inside:avoid"><tr>'
    + zoneSignature('Signature du demandeur', signature, 'Fait le ' + esc(depot || '—') + ' à St Mathurin', 80)
    + '</tr></table>'
    + '<div style="border-top:2px dashed #D8D4CE;margin-bottom:14px"></div>'
    + '<div style="page-break-inside:avoid">'
    + '<div style="text-align:center;font-weight:800;font-size:13px;color:#1A2B4A;margin-bottom:14px;letter-spacing:.5px">COUPON RÉPONSE DE LA DIRECTION</div>'
    + '<table style="border-collapse:collapse;margin-bottom:12px"><tr>' + caseACocher('Demande acceptée') + caseACocher('Demande refusée') + '</tr></table>'
    + '<div style="font-size:12px;margin-bottom:16px">Motif du refus : ______________________________________________________</div>'
    + '<table style="width:100%;border-collapse:collapse"><tr>'
    + zoneSignature('Signature de la Direction', '', 'Fait le ________________ à St Mathurin', 70)
    + '</tr></table></div>'
    + '</body></html>';
}

// ── modeles/attestation.js ──
// ═══════════════════════════════════════════════════════════════
// MODÈLE UNIQUE du PDF « Attestation » (mise en œuvre, levée d'observations, contrôle DAS, autre)
// Utilisé tel quel par la page (aperçu, impression sur PC) ET par le serveur (PDF envoyé par mail) :
// apps-script/Modeles.gs est une COPIE générée par « node outils/construire.js » — ne jamais la modifier à la main.
// Règles : tableaux et styles en ligne seulement (le convertisseur PDF de Google ne connaît ni flex ni grid),
// pas de backticks imbriqués, tout texte saisi passe par esc().
// d : données de la fiche (textes bruts ; images déjà contrôlées) ; esc : fonction d'échappement
// d.qualite (fonction du signataire) : calculée par la page pour l'aperçu, par le serveur pour le PDF envoyé.
// ═══════════════════════════════════════════════════════════════
function modele_attestation(d, esc) {
  var type = d.typeAttest || '';
  var titres = {
    'mise-oeuvre': 'Attestation de mise en œuvre',
    'levee-obs': 'Attestation de levée d’observations',
    'das': 'Attestation de contrôle — Bloc porte DAS',
  };
  var titre = titres[type] || d.typeLabel || 'Attestation';
  var couleur = { 'mise-oeuvre': '#1A6B3B', 'levee-obs': '#B32E2E', 'das': '#1A2B4A', 'autre': '#6B3FA0' }[type] || '#6B3FA0';
  var chantier = (d.chantier || '—') + (d.precision ? ' — ' + d.precision : '');
  var photos = (d.photos || []).filter(function (p) { return p && p.data; });
  var CASE = 'padding:6px 8px;border:1px solid #D8D4CE;';
  var ETIQ = CASE + 'background:#FAFAF8;font-size:9px;font-weight:700;text-transform:uppercase;color:#6A6460;width:35%';

  function ligne(etiquette, valeur, gras) {
    return '<tr><td style="' + ETIQ + '">' + etiquette + '</td><td style="' + CASE + (gras ? 'font-weight:700;' : '') + '">' + esc(valeur || '—') + '</td></tr>';
  }

  // ── Corps : points de contrôle DAS, ou objet de l'attestation ──
  var corps = '';
  if (type === 'das') {
    var points = d.dasPoints || [];
    var nb = function (s) { return points.filter(function (p) { return p && p.state === s; }).length; };
    var lignes = points.map(function (p, i) {
      var s = p.state;
      var cl = s === 'ok' ? '#196B3B' : s === 'nc' ? '#B32E2E' : s === 'so' ? '#888888' : '#999999';
      var lb = s === 'ok' ? '✓ OK' : s === 'nc' ? '✗ N.C.' : s === 'so' ? '— S.O.' : '—';
      return '<tr style="background:' + (i % 2 === 0 ? 'white' : '#FAFAF8') + '">'
        + '<td style="' + CASE + 'font-size:10px">' + esc(p.label || '') + '</td>'
        + '<td style="' + CASE + 'font-size:10px;font-weight:700;color:' + cl + ';text-align:center;width:25%">' + lb + '</td></tr>';
    }).join('');
    var nc = nb('nc');
    corps = '<table style="width:100%;border-collapse:collapse;margin-bottom:10px">'
      + ligne('N° Bloc porte', d.dasNumero, true) + ligne('Étage / Niveau', d.dasEtage)
      + ligne('Localisation', d.dasLocalisation) + ligne('Asservissement(s)', d.asservissements)
      + '</table>'
      + '<table style="width:100%;border-collapse:collapse;margin-bottom:10px"><thead><tr>'
      + '<th style="padding:6px 8px;background:#1A2B4A;color:white;font-size:9px;text-align:left">Point de contrôle</th>'
      + '<th style="padding:6px 8px;background:#1A2B4A;color:white;font-size:9px;text-align:center;width:25%">Résultat</th>'
      + '</tr></thead><tbody>' + lignes + '</tbody></table>'
      + '<div style="padding:7px 10px;background:' + (nc ? '#FAE8E8' : '#E1F2E9') + ';border:1px solid ' + (nc ? '#B32E2E' : '#196B3B')
      + ';border-radius:4px;font-size:10px;font-weight:700;color:' + (nc ? '#B32E2E' : '#196B3B') + ';margin-bottom:10px">'
      + 'Bilan : ' + nb('ok') + ' conforme(s) · ' + nc + ' non conforme(s) · ' + nb('so') + ' sans objet</div>';
  } else {
    corps = '<div style="padding:10px 12px;background:#F7F5F1;border:1px solid #D8D4CE;border-radius:4px;margin-bottom:12px">'
      + '<div style="font-size:8px;font-weight:700;text-transform:uppercase;color:#6A6460;margin-bottom:4px">Objet</div>'
      + '<div style="font-size:11px;line-height:1.7;white-space:pre-wrap;word-break:break-word;overflow-wrap:break-word">' + esc(d.objet || '—') + '</div></div>';
  }

  var qualite = d.qualite ? ', en qualité de ' + esc(d.qualite) : '';

  // ── Photos (modeles/mise-en-page.js) : la 1re sous la signature, dans toute la place restante de la page 1,
  // les autres en pleine page (deux par page si elles y gardent leur taille). Hauteur du contenu mesurée dans Chrome :
  // 87,9 mm + 4,94 par ligne d'objet ; contrôle DAS 129,9 + 7,2 par point ; référence 3,7 ; chantier long 4,2 par ligne.
  var estime;
  if (type === 'das') {
    estime = 129.9;
    (d.dasPoints || []).forEach(function (p) { estime += 7.17 + 3.5 * (mep_lignes(p && p.label, 120, 10) - 1); });
    estime += 3.5 * (mep_lignes(d.dasLocalisation, 110, 10) + mep_lignes(d.asservissements, 110, 10) - 2);
  } else estime = 87.9 + 4.94 * mep_lignes(d.objet || '—', 168, 11);
  estime += (d.ref ? 3.7 : 0) + 4.2 * (mep_lignes(chantier, 110, 10) - 1)
    + 5 * (mep_lignes('Je soussigné ' + (d.signataire || '') + (d.qualite ? ', en qualité de ' + d.qualite : '') + ', certifie que :', 175, 12) - 1);
  var zone = mep_zone(d, 210, 297, 15);
  var photosHtml = mep_photos(photos, { largeur: zone.largeur, hauteur: zone.hauteur, reste: mep_reste(zone, estime), estime: estime, esc: esc });
  return '<html><head><meta charset="utf-8"><style>@page{size:A4;margin:1.5cm}body{font-family:Arial,sans-serif;font-size:10px;margin:0;color:#1A1A1A}*{box-sizing:border-box}</style></head><body>'
    + '<div style="border-bottom:3px solid ' + couleur + ';padding-bottom:10px;margin-bottom:14px">'
    + '<table style="width:100%;border-collapse:collapse"><tr>'
    + '<td style="vertical-align:top"><div style="font-weight:800;font-size:16px;color:#1A2B4A">Loué Menuiserie</div>'
    + '<div style="font-size:9px;color:#6A6460">Menuiserie · Charpente · Agencement</div></td>'
    + '<td style="text-align:right;vertical-align:top;white-space:nowrap">'
    + '<div style="font-size:8px;font-weight:700;text-transform:uppercase;color:#6A6460;letter-spacing:.4px">Date</div>'
    + '<div style="font-size:17px;font-weight:800;color:#1A1A1A">' + esc(d.date || '—') + '</div>'
    + (d.ref ? '<div style="font-size:9px;color:#6A6460;margin-top:4px">Réf : ' + esc(d.ref) + '</div>' : '')
    + '</td></tr></table>'
    + '<div style="text-align:center;font-weight:900;font-size:22px;color:' + couleur + ';letter-spacing:.5px;line-height:1.15;margin-top:12px">' + esc(titre.toUpperCase()) + '</div>'
    + '</div>'
    + '<table style="width:100%;border-collapse:collapse;margin-bottom:12px">'
    + ligne('Chantier', chantier, true)
    + '</table>'
    + '<div style="margin:0 0 12px;font-size:12px;line-height:1.55">Je soussigné <strong>' + esc(d.signataire || '—') + '</strong>' + qualite + ', certifie que&nbsp;:</div>'
    + corps
    + '<table style="width:100%;border-collapse:collapse;margin-top:14px;page-break-inside:avoid"><tr>'
    + '<td style="width:50%;padding-right:8px;vertical-align:top">'
    + '<div style="font-size:9px;font-weight:700;text-transform:uppercase;color:#6A6460;margin-bottom:4px">Signature</div>'
    + '<div style="border:1px solid #D8D4CE;border-radius:4px;height:80px;background:#FAFAF8;text-align:center;padding:4px">'
    + (d.signature ? '<img src="' + d.signature + '" style="max-width:100%;max-height:72px;">' : '') + '</div>'
    + '<div style="font-size:9px;color:#6A6460;margin-top:3px">' + esc(d.signataire || '') + ' — ' + esc(d.date || '') + '</div>'
    + '</td><td style="width:50%"></td></tr></table>'
    + photosHtml
    + '</body></html>';
}

// ── modeles/bordereau.js ──
// ═══════════════════════════════════════════════════════════════
// MODÈLE UNIQUE du PDF « Bordereau de remise » (organigramme ou matériaux)
// Utilisé tel quel par la page (aperçu, impression sur PC) ET par le serveur (PDF envoyé par mail) :
// apps-script/Modeles.gs est une COPIE générée par « node outils/construire.js » — ne jamais la modifier à la main.
// Règles : tableaux et styles en ligne seulement, pas de backticks imbriqués, tout texte saisi passe par esc().
// d : données de la fiche (d.type = 'bordereau-orga' ou 'bordereau-materiaux') ; esc : fonction d'échappement
// ═══════════════════════════════════════════════════════════════
function modele_bordereau(d, esc) {
  var orga = d.type === 'bordereau-orga';
  var titre = orga ? 'BORDEREAU DE REMISE — ORGANIGRAMME' : 'BORDEREAU DE REMISE — MATÉRIAUX';
  function signature(titreSig, src) {
    return '<td style="width:50%;padding:0 4px;vertical-align:top">'
      + '<div style="font-size:9px;font-weight:700;text-transform:uppercase;color:#6A6460;margin-bottom:4px">' + titreSig + '</div>'
      + '<div style="border:1px solid #D8D4CE;border-radius:4px;height:80px;background:#FAFAF8;text-align:center;padding:4px">'
      + (src ? '<img src="' + src + '" style="max-width:100%;max-height:72px;">' : '') + '</div></td>';
  }
  var mention = orga
    ? '<div style="margin-top:12px;padding:10px 12px;background:#FFF0F0;border:1.5px solid #EFC0C0;border-radius:5px;font-size:10px;color:#B32E2E;line-height:1.7">'
      + '<strong>Le preneur est informé qu’en cas de perte d’un passe général, l’ensemble de l’organigramme est à refaire. Les frais sont supportés par le preneur de la clé.</strong><br>'
      + 'En cas de perte d’une clé, un forfait de refabrication de <strong>100 € HT</strong> sera facturé au preneur en plus du prix de la clé ou du cylindre complet.</div>'
    : '';
  var preneur = '<strong>' + esc(d.preneur || '—') + '</strong>' + (d.fonction ? ' (' + esc(d.fonction) + ')' : '') + (d.entreprise ? ' — ' + esc(d.entreprise) : '');
  var commentaires = d.commentaires ? '<br><span style="color:#6A6460;word-break:break-word;white-space:pre-wrap">' + esc(d.commentaires) + '</span>' : '';
  // Matériaux remis (bordereau matériaux, lot 1 R2) : proposés d'après le Type (onglet « Matériaux bordereau »), modifiables
  var liste = !orga && d.listeMateriaux ? String(d.listeMateriaux).replace(/\s+$/, '') : '';
  // Numéros / repères des clés (organigramme, 10.13) : facultatif
  var reperes = orga && d.reperesCles ? String(d.reperesCles).trim() : '';
  var reperesHtml = reperes ? '<br>Numéros / repères : <span style="font-weight:700;word-break:break-word">' + esc(reperes) + '</span>' : '';
  // 10.13 (essais de Franck du 15/12) : matériaux sans « Quoi » ni « Combien » : la liste est la ligne en gras (même aspect)
  var listeSeule = !!(liste && !d.typeDoc);
  var principal = listeSeule ? '<strong style="word-break:break-word;white-space:pre-wrap">' + esc(liste) + '</strong>'
    : '<strong>' + esc(d.nombre || '—') + ' × ' + esc(d.typeDoc || '—') + '</strong>';
  var listeHtml = liste && !listeSeule ? '<br><span style="font-weight:700">Matériaux remis :</span><br><span style="word-break:break-word;white-space:pre-wrap">' + esc(liste) + '</span>' : '';
  // Matériaux : « Remis à » et l'entreprise sont facultatifs ; sans eux, la phrase ne nomme personne
  var aQui = orga || d.preneur ? 'déclare par la présente avoir remis en main propre à ' + preneur + ' :<br>'
    : d.entreprise ? 'déclare par la présente avoir remis à <strong>' + esc(d.entreprise) + '</strong> :<br>' : 'déclare par la présente avoir remis :<br>';

  // ── Photos (modeles/mise-en-page.js) : la 1re sous les signatures, dans toute la place restante de la page 1,
  // les autres en pleine page (deux par page si elles y gardent leur taille). Hauteur du contenu mesurée dans Chrome :
  // 72,4 mm ; mention de l'organigramme 22,5 ; chaque ligne de commentaire ou de matériau 5,5 ; ligne du preneur ou
  // du type trop longue : 5,5 par ligne en plus ; chantier long dans l'en-tête : 3 par ligne en plus.
  var estime = 72.4 + (orga ? 22.5 : 0) + 5.53 * ((d.commentaires ? mep_lignes(d.commentaires, 168, 11) : 0) + (liste ? (listeSeule ? mep_lignes(liste, 168, 11) - 1 : 1 + mep_lignes(liste, 168, 11)) : 0) + (reperes ? mep_lignes('Numéros / repères : ' + reperes, 168, 11) : 0))
    + 5.53 * (mep_lignes('déclare par la présente avoir remis en main propre à ' + (d.preneur || '—') + ' (' + (d.fonction || '') + ') — ' + (d.entreprise || '') + ' :', 168, 11) - 1)
    + 5.53 * (listeSeule ? 0 : mep_lignes((d.nombre || '—') + ' × ' + (d.typeDoc || '—'), 168, 11) - 1)
    + 5.53 * (mep_lignes('Je soussigné(e) ' + (d.soussigne || '—') + ', Entreprise Loué Menuiserie,', 168, 11) - 1)
    + 3 * (mep_lignes('Chantier : ' + (d.chantier || '—'), 70, 10) - 1);
  var zone = mep_zone(d, 210, 297, 15);
  var photosHtml = mep_photos(d.photosBase64, { largeur: zone.largeur, hauteur: zone.hauteur, reste: mep_reste(zone, estime), estime: estime, esc: esc });

  return '<html><head><meta charset="utf-8"><style>@page{size:A4;margin:1.5cm}body{font-family:Arial,sans-serif;font-size:10px;margin:0}*{box-sizing:border-box}</style></head><body>'
    + '<table style="width:100%;border-collapse:collapse;margin-bottom:14px;border-bottom:3px solid #7A4200;padding-bottom:10px"><tr>'
    + '<td style="vertical-align:middle;width:40%"><div style="font-weight:800;font-size:16px;color:#1A2B4A">Loué Menuiserie</div>'
    + '<div style="font-size:9px;color:#6A6460">Menuiserie · Charpente · Agencement</div></td>'
    + '<td style="vertical-align:middle;text-align:center;width:40%"><div style="font-weight:800;font-size:13px;color:#7A4200">' + titre + '</div>'
    + '<div style="font-size:10px;color:#6A6460;margin-top:4px">Chantier : <b>' + esc(d.chantier || '—') + '</b></div>'
    + '<div style="font-size:10px;color:#6A6460">Le ' + esc(d.date || '—') + ' à ' + esc(d.heure || '—') + '</div></td>'
    + '<td style="vertical-align:middle;text-align:right;width:20%"><div style="font-size:9px;color:#6A6460">Rédigé par</div>'
    + '<div style="font-size:10px;font-weight:700">' + esc(d.soussigne || '—') + '</div></td>'
    + '</tr></table>'
    + '<div style="padding:10px 12px;background:#FDF0D6;border:1.5px solid #C8860A;border-radius:5px;margin-bottom:10px;font-size:11px;line-height:1.9">'
    + 'Je soussigné(e) <strong>' + esc(d.soussigne || '—') + '</strong>, Entreprise Loué Menuiserie,<br>'
    + aQui
    + principal + reperesHtml + listeHtml + commentaires
    + '</div>'
    + '<table style="width:100%;border-collapse:collapse;margin-top:14px;page-break-inside:avoid"><tr>'
    + signature('Signature Entreprise Loué', d.sigLoue) + signature('Signature Preneur', d.sigPreneur)
    + '</tr></table>'
    + mention
    + photosHtml
    + '</body></html>';
}

// ── modeles/cotes.js ──
// ═══════════════════════════════════════════════════════════════
// MODÈLE UNIQUE du PDF « Prise de cotes — façades et placards »
// Utilisé tel quel par la page (aperçu, impression sur PC) ET par le serveur (PDF envoyé par mail) :
// apps-script/Modeles.gs est une COPIE générée par « node outils/construire.js » — ne jamais la modifier à la main.
// Règles : tableaux et styles en ligne seulement, pas de backticks imbriqués, tout texte saisi passe par esc().
// ═══════════════════════════════════════════════════════════════
function modele_cotes(d, esc) {
  var socle = d.socle === 'OUI';
  var c = 'padding:5px 4px;border:1px solid #ddd;text-align:center';
  var lignes = (d.lignes || []).map(function (l, i) {
    return '<tr style="background:' + (i % 2 === 0 ? '#F7F5F1' : 'white') + '">'
      + '<td style="padding:5px 4px;border:1px solid #ddd;font-weight:700">' + esc(l.logt || '—') + '</td>'
      + '<td style="padding:5px 4px;border:1px solid #ddd">' + esc(l.piece || '—') + '</td>'
      + '<td style="' + c + ';font-weight:700">' + esc(l.haut || '—') + '</td>'
      + '<td style="' + c + '">' + esc(l.lep || '—') + '</td>'
      + '<td style="' + c + '">' + esc(l.lhf || '—') + '</td>'
      + '<td style="' + c + ';font-weight:700">' + esc(l.long || '—') + '</td>'
      + '<td style="' + c + '">' + esc(l.prof || '—') + '</td>'
      + '<td style="' + c + '">' + esc(l.pend || '—') + '</td>'
      + '<td style="' + c + ';color:#7A4200">' + esc(l.plinthe || '—') + '</td>'
      + '<td style="' + c + ';color:#1454A0;font-weight:600">' + esc(l.sol || '—') + '</td>'
      + (socle ? '<td style="' + c + ';background:#FAE8E8;font-weight:700;color:#B32E2E">OUI</td>' : '')
      + '</tr>';
  }).join('');
  var th = function (titre, sous, gauche) {
    return '<th style="background:#1A2B4A;color:white;padding:5px 4px;font-size:9px;text-align:' + (gauche ? 'left' : 'center') + '">' + titre
      + (sous ? '<br><span style="font-weight:400;font-size:7px">' + sous + '</span>' : '') + '</th>';
  };
  // Rappel des réglages généraux (plinthe générale, type de sol) sous le titre
  var reglages = [];
  if (d.plinthMode === 'gen') reglages.push('Plinthe générale : <b>' + esc(d.plinthGen || '—') + (d.plinthGen && d.plinthGen !== 'Non posée' ? ' mm' : '') + '</b>');
  if (d.plinthMode === 'att') reglages.push('Plinthe : <b>hauteurs variables</b> (voir chaque ligne)');
  if (d.solMode) reglages.push('Hauteur de façade sur : <b>' + esc(d.solMode) + '</b>');
  var batiment = d.batiment && d.batiment !== '—' ? ' &nbsp;|&nbsp; Bâtiment : <b>' + esc(d.batiment) + '</b>' : '';

  return '<html><head><meta charset="utf-8"><style>@page{size:landscape;margin:1cm}body{font-family:Arial,sans-serif;font-size:10px;margin:0}</style></head><body>'
    + '<table style="width:100%;border-collapse:collapse;margin-bottom:10px;border-bottom:3px solid #1A2B4A;padding-bottom:8px"><tr>'
    + '<td style="border:none"><div style="font-weight:800;font-size:14px;color:#1A2B4A">Loué Menuiserie</div><div style="font-size:9px;color:#999">Menuiserie · Charpente · Agencement</div></td>'
    + '<td style="border:none;text-align:center"><div style="font-weight:800;font-size:12px;color:#1A2B4A">PRISE DE COTES — FAÇADES &amp; PLACARDS</div>'
    + '<div style="font-size:10px;color:#666;margin-top:3px">Chantier : <b>' + esc(d.chantier || '—') + '</b>' + batiment
    + ' &nbsp;|&nbsp; Par : <b>' + esc(d.auteur || '—') + '</b> &nbsp;|&nbsp; Date : <b>' + esc(d.date || '—') + '</b></div>'
    + (reglages.length ? '<div style="font-size:10px;color:#666;margin-top:3px">' + reglages.join(' &nbsp;|&nbsp; ') + '</div>' : '')
    + '</td>'
    + '<td style="border:none;text-align:right"><span style="background:' + (socle ? '#B32E2E' : '#2A5A3A') + ';color:white;padding:6px 14px;border-radius:4px;font-weight:700;font-size:13px">'
    + (socle ? 'SOCLE POSÉ' : 'PAS DE SOCLE') + '</span></td>'
    + '</tr></table>'
    + '<table style="width:100%;border-collapse:collapse"><thead><tr>'
    + th('N°', '', true) + th('Pièce', '', true) + th('Hauteur', 'Façade') + th('Larg. entre', 'Plinthes') + th('Larg. haut', 'Façade')
    + th('Longueur', 'Amén.') + th('Prof.', 'Amén.') + th('Côté', 'Penderie') + th('Haut.', 'Plinthe') + th('Sol', '')
    + (socle ? '<th style="background:#B32E2E;color:white;padding:5px 4px;font-size:9px">Socle</th>' : '')
    + '</tr></thead><tbody>' + lignes + '</tbody></table>'
    + (d.commentaires ? '<div style="margin-top:10px;padding:8px;border:1px solid #ccc;white-space:pre-wrap"><b>Commentaires :</b> ' + esc(d.commentaires) + '</div>' : '')
    + '</body></html>';
}

// ── modeles/fabrication.js ──
// ═══════════════════════════════════════════════════════════════
// MODÈLE UNIQUE du PDF « Fiche de fabrication »
// Utilisé tel quel par la page (aperçu, impression sur PC) ET par le serveur (PDF envoyé par mail) :
// apps-script/Modeles.gs est une COPIE générée par « node outils/construire.js » — ne jamais la modifier à la main.
// Règles : tableaux et styles en ligne seulement, pas de backticks imbriqués, tout texte saisi passe par esc().
// Seule exception : les commentaires mis en forme (gras, couleur, taille), filtrés par une liste blanche ci-dessous.
// ═══════════════════════════════════════════════════════════════
// LE Pd D'UNE HUISSERIE (sa profondeur, en mm) — règle de Loué donnée par Franck le 09/12/2026. Sert à la page (le Pd calculé
// s'affiche en gris dans la case « Section »), au PDF, et au serveur (quantités par Pd pour la prévision de charge).
//   - la case « Section » de la ligne, quand elle est remplie, fait foi ;
//   - sinon, d'après le support et son épaisseur : cloison 72 → 90, 84 → 100, 100 → 115, 50 → 68 ; feuillure ou tunnel → 68 ;
//     SAD 200 → 68, SAD 180 → 90 ; doublage N → N + 8 ;
//   - rien de lisible : null (jamais un chiffre deviné).
function fabricationPd(r) {
  function nb(x) {
    var t = String(x === null || x === undefined ? '' : x).trim().replace(/\s*mm$/i, '').replace(',', '.');
    return /^\d{1,3}(\.\d{1,2})?$/.test(t) && Number(t) > 0 ? Number(t) : null;
  }
  if (!r || typeof r !== 'object') return null;
  var section = nb(r.section);
  if (section !== null) return section;
  // Une Section à deux nombres (« 90x57 », « 57x90 ») : le Pd est LE PLUS GRAND (Franck, 09/12/2026 : le Pd fait 68 ou plus,
  // l'épaisseur 57-58). Deux nombres trop proches pour décider (ou tous les deux du même côté de 68) : rien, la ligne est signalée.
  var ecrite = String(r.section === null || r.section === undefined ? '' : r.section).trim();
  var deux = /^(\d{2,3}(?:[.,]\d{1,2})?)\s*[x×*\/]\s*(\d{2,3}(?:[.,]\d{1,2})?)\s*(?:mm)?$/i.exec(ecrite);
  if (deux) {
    var n1 = Number(deux[1].replace(',', '.')), n2 = Number(deux[2].replace(',', '.')), grand = Math.max(n1, n2), petit = Math.min(n1, n2);
    return grand >= 68 && petit < 68 && grand - petit >= 5 ? grand : null;
  }
  // une Section écrite mais illisible (« 0 », du texte) : pas de calcul à sa place, la ligne est signalée
  if (ecrite !== '') return null;
  var s = String(r.support === null || r.support === undefined ? '' : r.support).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  // « SAD 180 », « cloison 72 » tapés dans la case du support : lus seulement s'il n'y a QU'UN nombre (« doublage 100+13 » ou
  // « SAD 180/200 » ne sont pas devinés)
  var ep = nb(r.epSupport), m = /^[a-z .]+ (\d{2,3})\s*(mm)?$/.exec(s), nombres = s.match(/\d+/g) || [];
  if (ep === null && m && nombres.length === 1) ep = Number(m[1]);
  if (/^(feuillure|tunnel)/.test(s)) return 68;
  if (/^sad/.test(s)) return ep === 200 ? 68 : (ep === 180 ? 90 : null);
  if (/^cloison/.test(s)) return ep === 72 ? 90 : (ep === 84 ? 100 : (ep === 100 ? 115 : (ep === 50 ? 68 : null)));
  if (/^doublage/.test(s)) return ep !== null && ep >= 10 && ep <= 300 ? ep + 8 : null;
  return null;
}
function modele_fabrication(d, esc) {
  // ── Commentaires : on ne garde que gras, italique, souligné, retours à la ligne, couleur et taille ──
  function nettoyerRiche(html) {
    if (typeof html !== 'string') return '';
    return html.split(/(<[^>]*>)/).map(function (morceau) {
      if (morceau.charAt(0) !== '<') return morceau.replace(/</g, '&lt;').replace(/>/g, '&gt;');
      var m = morceau.match(/^<\s*(\/?)\s*([a-zA-Z]+)([^>]*)>$/);
      if (!m) return '';
      var ferme = m[1] === '/', balise = m[2].toLowerCase(), attributs = m[3];
      if (['b', 'strong', 'i', 'em', 'u', 'div', 'p'].indexOf(balise) > -1) return ferme ? '</' + balise + '>' : '<' + balise + '>';
      if (balise === 'br') return ferme ? '' : '<br>';
      if (balise === 'span' || balise === 'font') {
        if (ferme) return '</span>';
        var styles = [];
        var style = (attributs.match(/style\s*=\s*"([^"]*)"/i) || [])[1] || '';
        style.split(';').forEach(function (decl) {
          var i = decl.indexOf(':');
          if (i < 0) return;
          var prop = decl.slice(0, i).trim().toLowerCase(), val = decl.slice(i + 1).trim();
          if (prop === 'color' && /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\))$/i.test(val)) styles.push('color:' + val);
          if (prop === 'font-weight' && /^(bold|bolder|[1-9]00)$/i.test(val)) styles.push('font-weight:' + val);
          if (prop === 'font-size' && /^\d+(\.\d+)?(em|px|%)$/i.test(val)) styles.push('font-size:' + val);
        });
        var couleur = (attributs.match(/color\s*=\s*"?(#[0-9a-f]{3,8})"?/i) || [])[1];
        if (balise === 'font' && couleur) styles.push('color:' + couleur);
        return styles.length ? '<span style="' + styles.join(';') + '">' : '<span>';
      }
      return '';
    }).join('');
  }
  function v(x) { return esc(x === undefined || x === null || x === '' ? '—' : String(x)); }
  var etiquette = 'font-size:7.5px;font-weight:700;text-transform:uppercase;color:#6A6460;margin-bottom:2px';

  // ── En-tête : cartouche de gauche ──
  var serieCell = d.serie
    ? '<div style="font-size:13px;font-weight:800;color:#1A2B4A">' + esc(d.serie) + '</div>'
    : '<div style="width:90px;height:22px;border:1.5px solid #1A2B4A;border-radius:3px;margin-top:2px"></div>';
  var precision = d.delaiPrecision
    ? '<div style="font-size:9.5px;font-weight:600;color:#7A4200;margin-top:2px;white-space:pre-wrap">' + esc(d.delaiPrecision) + '</div>' : '';
  var gauche = '<tr><td style="padding:5px 8px;border-bottom:1px solid #E1DCD6;border-right:1px solid #E1DCD6;width:50%">'
    + '<div style="' + etiquette + '">N° Série</div>' + serieCell + '</td>'
    + '<td style="padding:5px 8px;border-bottom:1px solid #E1DCD6;width:50%"><div style="' + etiquette + '">Date</div>'
    + '<div style="font-size:11px;font-weight:600">' + v(d.date) + '</div></td></tr>'
    + '<tr><td colspan="2" style="padding:5px 8px;border-bottom:1px solid #E1DCD6"><div style="' + etiquette + '">Chantier</div>'
    + '<div style="font-size:12px;font-weight:800;color:#1A2B4A">' + v(d.chantier) + (d.refChantier ? ' / ' + esc(d.refChantier) : '') + '</div></td></tr>'
    + '<tr><td style="padding:5px 8px;border-right:1px solid #E1DCD6;width:50%;vertical-align:top"><div style="' + etiquette + '">Responsable</div>'
    + '<div style="font-size:11px;font-weight:600">' + v(d.auteur) + '</div></td>'
    + '<td style="padding:5px 8px;width:50%;vertical-align:top"><div style="' + etiquette + '">Délai</div>'
    + '<div style="font-size:11px;font-weight:700;color:#9A5600">' + v(d.delai) + '</div>' + precision + '</td></tr>'
    + (d.zone ? '<tr><td colspan="2" style="padding:5px 8px;border-top:1px solid #E1DCD6"><div style="' + etiquette + '">Zone</div>'
      + '<div style="font-size:10px">' + esc(d.zone) + '</div></td></tr>' : '');

  var tempsRows = '';
  for (var t = 0; t < 6; t++) {
    tempsRows += '<tr><td style="padding:5px;border:1px solid #E1DCD6;min-width:65px;height:20px"></td>'
      + '<td style="padding:5px;border:1px solid #E1DCD6;width:52px;height:20px"></td>'
      + '<td style="padding:5px;border:1px solid #E1DCD6;width:52px;height:20px"></td></tr>';
  }
  var thTemps = 'padding:4px 5px;background:#1A2B4A;color:white;font-size:8px';
  var enTete = '<table style="width:100%;border-collapse:collapse;margin-bottom:10px;border-bottom:3px solid #1A2B4A;padding-bottom:8px"><tr>'
    + '<td style="width:340px;vertical-align:top;padding-right:12px"><table style="width:100%;border-collapse:collapse;border:1.5px solid #D8D4CE">' + gauche + '</table></td>'
    + '<td style="vertical-align:top;padding:0 12px">'
    + '<div style="font-weight:800;font-size:15px;color:#1A2B4A">Loué Menuiserie</div>'
    + '<div style="font-size:9px;color:#6A6460;margin-bottom:6px">Menuiserie · Charpente · Agencement</div>'
    + '<div style="font-weight:800;font-size:13px;color:#1A2B4A">FICHE DE FABRICATION</div>'
    + '<div style="margin-top:6px;font-size:10px;color:#6A6460">Chef d’atelier : <b style="color:#141210">' + v(d.chefAtelier) + '</b>'
    + ' &nbsp;·&nbsp; Conducteur : <b style="color:#141210">' + v(d.conducteur) + '</b></div>'
    // Lot 16 : le type de série ; lot 17 : le temps prévu (lignes absentes si la fiche n'en a pas)
    + (d.typeSerie ? '<div style="margin-top:3px;font-size:10px;color:#6A6460">Type : <b style="color:#141210">' + esc(d.typeSerie) + '</b></div>' : '')
    + (d.tempsPrevu ? '<div style="margin-top:3px;font-size:10px;color:#6A6460">Temps prévu : <b style="color:#141210">' + esc(d.tempsPrevu) + ' h</b></div>' : '')
    + '</td>'
    + '<td style="width:185px;vertical-align:top"><div style="font-size:8px;font-weight:700;text-transform:uppercase;color:#6A6460;margin-bottom:3px">Opérateurs / Temps</div>'
    + '<table style="width:100%;border-collapse:collapse;border:1.5px solid #D8D4CE;font-size:9px"><tr>'
    + '<th style="' + thTemps + ';text-align:left">Opérateur</th><th style="' + thTemps + '">Objectif</th><th style="' + thTemps + '">Réalisé</th></tr>'
    + tempsRows + '</table></td>'
    + '</tr></table>';


  // ── Blocs « Divers » et « Bloc porte » (les blocs photo sont regroupés à la fin) ──
  var LIBELLES_PORTE = { complet: 'Bloc porte complet', vantail: 'Vantail seul', huisserie: 'Huisserie seule', chassis: 'Châssis' };
  function tableauDivers(b) {
    var c = 'padding:4px 6px;border:1px solid #E1DCD6;font-size:10px';
    var trs = b.rows.map(function (r, i) {
      return '<tr style="background:' + (i % 2 === 0 ? '#F7F5F1' : 'white') + '">'
        + '<td style="' + c + ';font-weight:700">' + v(r.repere) + '</td>'
        + '<td style="' + c + ';text-align:center;font-weight:700">' + v(r.qte) + '</td>'
        + '<td style="' + c + ';text-align:center">' + v(r.long) + '</td>'
        + '<td style="' + c + ';text-align:center">' + v(r.larg) + '</td>'
        + '<td style="' + c + ';text-align:center">' + v(r.haut) + '</td>'
        + '<td style="' + c + ';text-align:center">' + v(r.section) + '</td>'
        + '<td style="' + c + '">' + v(r.materiau) + '</td>'
        + '<td style="' + c + '">' + v(r.finition) + '</td>'
        + '<td style="' + c + '">' + v(r.quincaillerie) + '</td>'
        + '<td style="' + c + ';font-size:9px">' + esc(r.observations || '') + '</td></tr>';
    }).join('');
    function th(fond, texte, attr) { return '<th ' + (attr || '') + ' style="padding:5px 6px;background:' + fond + ';color:white;font-size:9px">' + texte + '</th>'; }
    return '<table style="width:100%;border-collapse:collapse"><thead><tr>'
      + th('#1A2B4A', 'Rep.', 'rowspan="2"') + th('#1A2B4A', 'Qté', 'rowspan="2"') + th('#203A6D', 'DIMENSIONS (mm)', 'colspan="3"')
      + th('#203A6D', 'Section', 'rowspan="2"') + th('#2A5A3A', 'Matériau', 'rowspan="2"') + th('#6B3FA0', 'Finition', 'rowspan="2"')
      + th('#6B3FA0', 'Quincaillerie', 'rowspan="2"') + th('#1A2B4A', 'Observations', 'rowspan="2"')
      + '</tr><tr>' + th('#2A4A8A', 'Long.') + th('#2A4A8A', 'Larg.') + th('#2A4A8A', 'Ép.') + '</tr></thead><tbody>' + trs + '</tbody></table>';
  }
  // La case « Section (Pd) » : ce qui est écrit sur la ligne ; sinon le Pd calculé d'après le support, marqué « calc. »
  function pdTexte(r) {
    if (r.section !== undefined && r.section !== null && String(r.section).trim() !== '') return v(r.section);
    var pd = fabricationPd(r);
    return pd === null ? v('') : esc(String(pd).replace('.', ',')) + ' <span style="font-size:7.5px;color:#888">calc.</span>';
  }
  // Un bloc « Châssis » : les cotes, le nombre de vitrages par châssis (il sert à la prévision de charge), le support
  function tableauChassis(b) {
    var c = 'padding:4px 5px;border:1px solid #E1DCD6;font-size:9.5px', centre = c + ';text-align:center';
    var s1 = 'padding:4px 5px;background:#2A4A8A;color:white;font-size:8.5px', s2 = 'padding:4px 5px;background:#3A7A4A;color:white;font-size:8.5px';
    var trs = b.rows.map(function (r, i) {
      return '<tr style="background:' + (i % 2 === 0 ? '#F7F5F1' : 'white') + '">'
        + '<td style="' + c + ';font-weight:700">' + v(r.repere) + '</td>'
        + '<td style="' + centre + ';font-weight:700">' + v(r.qt || r.qte) + '</td>'
        + '<td style="' + centre + '">' + v(r.haut) + '</td><td style="' + centre + '">' + v(r.larg) + '</td><td style="' + centre + ';font-weight:700">' + v(r.vitrages) + '</td>'
        + '<td style="' + c + '">' + v(r.support) + '</td><td style="' + centre + '">' + v(r.epSupport) + '</td><td style="' + centre + '">' + pdTexte(r) + '</td>'
        + '<td style="' + c + ';font-size:9px">' + esc(r.observations || '') + '</td></tr>';
    }).join('');
    return '<table style="width:100%;border-collapse:collapse"><thead><tr>'
      + '<th style="padding:5px;background:#7A4200;color:white;font-size:9px;text-align:left">Rep.</th>'
      + '<th style="padding:5px;background:#7A4200;color:white;font-size:9px">QT</th>'
      + '<th style="' + s1 + '">Haut.</th><th style="' + s1 + '">Larg.</th><th style="' + s1 + '">Vitrages</th>'
      + '<th style="' + s2 + '">Support</th><th style="' + s2 + '">Ép.</th><th style="' + s2 + '">Section (Pd)</th>'
      + '<th style="padding:5px;background:#4A2A7A;color:white;font-size:9px">Observations</th>'
      + '</tr></thead><tbody>' + trs + '</tbody></table>';
  }
  function tableauPorte(b) {
    var isV = b.porteType === 'vantail' || b.porteType === 'complet';
    var isH = b.porteType === 'huisserie' || b.porteType === 'complet';
    var isHS = b.porteType === 'huisserie';   // huisserie seule : cotes du vantail à recevoir + talon
    var sv = 'padding:4px 5px;background:#2A4A8A;color:white;font-size:8.5px';
    var sh = 'padding:4px 5px;background:#3A7A4A;color:white;font-size:8.5px';
    var sc = 'padding:4px 5px;background:#4A2A7A;color:white;font-size:8.5px';
    var c = 'padding:4px 5px;border:1px solid #E1DCD6;font-size:9.5px';
    var th1 = (isV ? '<th colspan="5" style="padding:5px;background:#203A6D;color:white;font-size:9px">VANTAIL</th>' : '')
      + (isH ? '<th colspan="' + (isHS ? 9 : 6) + '" style="padding:5px;background:#2A5A3A;color:white;font-size:9px">HUISSERIE</th>' : '')
      + '<th colspan="3" style="padding:5px;background:#4A2A7A;color:white;font-size:9px">FERRAGE / SERRURE</th>';
    var th2 = (isV ? '<th style="' + sv + '">Haut.</th><th style="' + sv + '">Larg.</th><th style="' + sv + '">Sens</th><th style="' + sv + '">Nature</th><th style="' + sv + '">Vitrages / oculus</th>' : '')
      + (isHS ? '<th style="' + sh + '">Haut. vantail</th><th style="' + sh + '">Larg. vantail</th><th style="' + sh + '">Talon</th>' : '')
      + (isH ? '<th style="' + sh + '">Support</th><th style="' + sh + '">Ép.</th><th style="' + sh + '">Section (Pd)</th><th style="' + sh + '">Sens</th><th style="' + sh + '">Feuillure</th><th style="' + sh + '">Rainure</th>' : '')
      + '<th style="' + sc + '">Ferrage</th><th style="' + sc + '">QT</th><th style="' + sc + '">Serrure</th>';
    var trs = b.rows.map(function (r, i) {
      var centre = c + ';text-align:center';
      return '<tr style="background:' + (i % 2 === 0 ? '#F7F5F1' : 'white') + '">'
        + '<td style="' + c + ';font-weight:700">' + v(r.repere) + '</td>'
        + '<td style="' + centre + ';font-weight:700">' + v(r.qt || r.qte) + '</td>'
        + (isV ? '<td style="' + centre + '">' + v(r.haut) + '</td><td style="' + centre + '">' + v(r.larg) + '</td><td style="' + c + '">' + v(r.sens) + '</td><td style="' + c + '">' + v(r.nature) + '</td><td style="' + centre + '">' + v(r.vitrages) + '</td>' : '')
        + (isHS ? '<td style="' + centre + '">' + v(r.hautVantail) + '</td><td style="' + centre + '">' + v(r.largVantail) + '</td><td style="' + centre + '">' + v(r.talon) + '</td>' : '')
        + (isH ? '<td style="' + c + '">' + v(r.support) + '</td><td style="' + centre + '">' + v(r.epSupport) + '</td><td style="' + centre + '">' + pdTexte(r) + '</td><td style="' + c + '">' + v(r.sensH || r.sens)
          + '</td><td style="' + c + '">' + v(r.feuillure) + '</td><td style="' + centre + '">' + v(r.rainure) + '</td>' : '')
        + '<td style="' + c + '">' + v(r.ferrageType) + '</td><td style="' + centre + '">' + v(r.ferrageQt) + '</td><td style="' + c + '">' + v(r.serrure) + '</td>'
        + '</tr>';
    }).join('');
    return '<table style="width:100%;border-collapse:collapse"><thead><tr>'
      + '<th rowspan="2" style="padding:5px;background:#7A4200;color:white;font-size:9px;text-align:left">Rep.</th>'
      + '<th rowspan="2" style="padding:5px;background:#7A4200;color:white;font-size:9px">QT</th>'
      + th1 + '</tr><tr>' + th2 + '</tr></thead><tbody>' + trs + '</tbody></table>';
  }
  var blocsHtml = (d.blocs || []).map(function (b) {
    if (b.type === 'photo') return '';
    var porte = b.type === 'porte';
    var label = porte ? (LIBELLES_PORTE[b.porteType] || 'Bloc porte') : 'Divers';
    var clr = porte ? '#7A4200' : '#1A2B4A', clrBg = porte ? '#FDF0D6' : '#EBF1FA';
    var rows = b.rows || [];
    var inner = rows.length ? (porte ? (b.porteType === 'chassis' ? tableauChassis(b) : tableauPorte(b)) : tableauDivers(b)) : '<div style="padding:8px;color:#999;font-size:10px;font-style:italic">Bloc vide</div>';
    return '<div style="margin-bottom:12px;border:1.5px solid ' + clr + ';border-radius:5px;overflow:hidden;page-break-inside:avoid">'
      + '<div style="background:' + clrBg + ';padding:6px 10px;border-bottom:1px solid ' + clr + '">'
      + '<span style="font-weight:700;font-size:10px;color:' + clr + ';text-transform:uppercase;letter-spacing:.4px">' + label + ' — Bloc ' + esc(b.id) + '</span></div>'
      + '<div>' + inner + '</div></div>';
  }).join('');

  var commentaires = nettoyerRiche(d.commentaires);
  var commentaireSection = commentaires.replace(/<[^>]*>|&nbsp;|\s/g, '')
    ? '<div style="margin-top:10px;padding:8px 10px;background:#F7F5F1;border:1px solid #D8D4CE;border-radius:4px">'
      + '<div style="font-size:8.5px;font-weight:700;text-transform:uppercase;color:#6A6460;margin-bottom:3px">Commentaires</div>'
      + '<div style="font-size:10px;line-height:1.5">' + commentaires + '</div></div>'
    : '';

  // ── Photos et croquis (modeles/mise-en-page.js) : la 1re photo sous les blocs, en page 1, dans toute la place
  // restante ; chaque croquis sur une page entière ; les autres photos en pleine page (ou deux par page) ──
  // Hauteur estimée du contenu de la page 1 (mm), mesurée dans Chrome : en-tête 44 (tableau des temps), ou le cartouche
  // de gauche + 4 s'il est plus haut (31,2 ; chantier : 4,5 par ligne en plus ; zone 8,8 + 2,9 par ligne en plus ;
  // précision du délai 3,5 + 3,1 par ligne en plus) ; bloc 26 (porte 25,7) + 5,3 par ligne en plus ; bloc vide 17,2 ;
  // commentaires 8,2 + 1,5 × la taille de la police par ligne (4 mm en taille normale, 5,6 « agrandi »).
  // Les blocs ne se coupent pas d'une page à l'autre.
  var cartouche = 31.2 + 4.5 * (mep_lignes(String(d.chantier || '—') + (d.refChantier ? ' / ' + d.refChantier : ''), 68, 12) - 1)
    + (d.zone ? 8.8 + 2.9 * (mep_lignes(d.zone, 84, 10) - 1) : 0)
    + (d.delaiPrecision ? 3.5 + 3.1 * (mep_lignes(d.delaiPrecision, 40, 10) - 1) : 0);
  var estime = Math.max(44, cartouche + 4);
  (d.blocs || []).forEach(function (b) {
    if (b.type === 'photo') return;
    var rows = b.rows || [];
    if (!rows.length) { estime += 17.2; return; }
    estime += (b.type === 'porte' ? 25.7 : 26.2) + 5.3 * (rows.length - 1);
    rows.forEach(function (r) {   // texte long dans une case : lignes en plus
      var plusLong = 0;
      Object.keys(r).forEach(function (k) { if (typeof r[k] === 'string' || typeof r[k] === 'number') plusLong = Math.max(plusLong, String(r[k]).length); });
      if (plusLong > 40) estime += 3.4 * Math.ceil((plusLong - 40) / 40);
    });
  });
  if (commentaireSection) {
    estime += 8.2;
    // Le champ éditable du téléphone écrit « Ligne 1<div>Ligne 2</div><div><br></div>… » : chaque <div>/<p> ouvre une
    // ligne, un <br> seul dans un bloc est une ligne vide (comptée : elle prend sa place à l'écran)
    String(commentaires).replace(/<br\s*\/?>\s*(<\/div>|<\/p>)/gi, '$1').replace(/<(div|p)\b[^>]*>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p)>/gi, '').replace(/^\n/, '').replace(/\n+$/, '').split('\n').forEach(function (ligne) {
      var tailles = [10];   // taille de police la plus grande de la ligne (px), « agrandi » = 1,4 em
      (ligne.match(/font-size:\s*[\d.]+(em|px|%)/gi) || []).forEach(function (t) {
        var n = parseFloat(t.replace(/font-size:\s*/i, ''));
        tailles.push(/em/i.test(t) ? n * 10 : /%/.test(t) ? n / 10 : n);
      });
      var px = Math.min(40, Math.max.apply(null, tailles));
      estime += mep_lignes(mep_texteBrut(ligne), 260, px) * px * 1.5 * MEP_PX_MM;
    });
  }
  var zone = mep_zone(d, 297, 210, 10);
  var photosSection = mep_photos(d.photosBase64, { largeur: zone.largeur, hauteur: zone.hauteur, reste: mep_reste(zone, estime), estime: estime, esc: esc,
    pagesContenu: mep_pages(zone, estime), croquisParLegende: true });

  return '<html><head><meta charset="utf-8"><style>@page{size:landscape;margin:1cm}body{font-family:Arial,sans-serif;font-size:10px;margin:0}*{box-sizing:border-box}</style></head><body>'
    + enTete + blocsHtml + commentaireSection + photosSection
    + '</body></html>';
}

// ── modeles/huisseries.js ──
// ═══════════════════════════════════════════════════════════════
// MODÈLE UNIQUE du PDF « Réception support — relevé des huisseries banche » (lot 15)
// ET RÈGLES DE L'AVIS (conforme / non conforme), écrites une seule fois.
// Utilisé tel quel par la page (avis en direct, aperçu, impression) ET par le serveur (PDF, mail, Sheet) :
// apps-script/Modeles.gs est une COPIE générée par « node outils/construire.js » — ne jamais la modifier à la main.
// Règles : tableaux et styles en ligne seulement (le convertisseur PDF de Google ne connaît ni flex ni grid),
// pas de backticks imbriqués, tout texte saisi passe par esc().
// Toutes les cotes sont des millimètres entiers.
// ═══════════════════════════════════════════════════════════════
var HB_MAX_HUISSERIES = 25;   // huisseries par relevé
var HB_MAX_REMARQUES = 10;    // remarques libres par relevé
var HB_MAX_PORTES = 6;        // types de porte par relevé
var HB_MAX_PHOTOS = 3;        // photos par huisserie et par remarque
var HB_PHOTO_L_MM = 56;       // boîte d'une photo dans le PDF
var HB_PHOTO_H_MM = 62;

// Une cote saisie → millimètres entiers, ou null. « 934 », « 934,4 » → 934 ; une cote tapée en mètres comme l'affiche
// le télémètre (« 0,934 », « 2.045 ») → 934, 2045.
function hb_nombre(v) {
  if (typeof v !== 'string' && typeof v !== 'number') return null;
  var s = String(v).replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  var n = Number(s);
  if (s.indexOf('.') > -1 && n < 20) n = n * 1000;
  n = Math.round(n);
  return n > 0 && n <= 99999 ? n : null;
}
// Un faux aplomb en mm (une décimale au plus), ou null
function hb_ecartMm(v) {
  if (typeof v !== 'string' && typeof v !== 'number') return null;
  var s = String(v).replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  var n = Math.round(Number(s) * 10) / 10;
  return n >= 0 && n <= 500 ? n : null;
}
// Un texte saisi : seuls une chaîne ou un nombre sont lus (un objet envoyé à la place d'un texte donne un texte vide)
function hb_texte(v, max) {
  return (typeof v === 'string' ? v : typeof v === 'number' && isFinite(v) ? String(v) : '').slice(0, max);
}
function hb_objets(v, max) {
  return (Array.isArray(v) ? v : []).filter(function (x) { return x && typeof x === 'object'; }).slice(0, max);
}

// Données d'un relevé, bornées et mises en forme : ni la page ni le serveur ne lisent autre chose
// apercu (page seulement) : une photo peut être donnée par son adresse « blob: » au lieu de son contenu
function hb_normaliser(d, apercu) {
  d = d || {};
  var photos = function (l) {
    return hb_objets(l, 50).filter(function (p) {
      return (typeof p.data === 'string' && p.data) || (apercu && typeof p.url === 'string' && p.url.indexOf('blob:') === 0);
    }).slice(0, HB_MAX_PHOTOS);
  };
  var portes = hb_objets(d.portes, HB_MAX_PORTES).map(function (p, i) {
    return { id: hb_texte(p.id, 20) || 'p' + (i + 1), nom: hb_texte(p.nom, 60).trim(),
      theo: hb_nombre(p.theo), min: hb_nombre(p.min), max: hb_nombre(p.max),
      hTheo: hb_nombre(p.hTheo), hMin: hb_nombre(p.hMin), hMax: hb_nombre(p.hMax) };
  });
  var huisseries = hb_objets(d.huisseries, HB_MAX_HUISSERIES).map(function (h) {
    // largeur, hauteurAvis (saisie rapide) : ce que celui qui mesure a jugé sur place, sans forcément taper de cote
    return { repere: hb_texte(h.repere, 60).trim(), porte: hb_texte(h.porte, 20),
      largeur: h.largeur === 'ok' || h.largeur === 'nok' ? h.largeur : '',
      hauteurAvis: h.hauteurAvis === 'ok' || h.hauteurAvis === 'nok' ? h.hauteurAvis : '',
      haut: hb_nombre(h.haut), milieu: hb_nombre(h.milieu), pied: hb_nombre(h.pied), hauteur: hb_nombre(h.hauteur),
      aplomb: h.aplomb === 'ok' || h.aplomb === 'nok' ? h.aplomb : '',
      aplombMm: hb_ecartMm(h.aplombMm), aplombNote: hb_texte(h.aplombNote, 200).trim(),
      force: h.force === 'ok' || h.force === 'nok' ? h.force : '', note: hb_texte(h.note, 500).trim(),
      photos: photos(h.photos) };
  });
  var remarques = hb_objets(d.remarques, HB_MAX_REMARQUES).map(function (r) {
    return { lieu: hb_texte(r.lieu, 100).trim(), texte: hb_texte(r.texte, 1500).trim(), reserve: r.reserve !== false, photos: photos(r.photos) };
  }).filter(function (r) { return r.lieu || r.texte || r.photos.length; });
  return { portes: portes, huisseries: huisseries, remarques: remarques };
}

// Le type de porte d'une huisserie (le premier si le sien n'existe plus ; un type vide s'il n'y en a aucun)
function hb_porte(portes, id) {
  for (var i = 0; i < portes.length; i++) if (portes[i].id === id) return portes[i];
  return portes[0] || { id: '', nom: '', theo: null, min: null, max: null, hTheo: null, hMin: null, hMax: null };
}
function hb_liste(a) {
  return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1];
}
function hb_fr(n) { return String(n).replace('.', ','); }
function hb_signe(n) { return (n > 0 ? '+' : '') + n; }

// L'avis d'une huisserie (h et p déjà passés par hb_normaliser) :
// { etat: 'ok' | 'nok' | '', auto (l'état calculé), corrige (l'état a été forcé à l'inverse du calcul),
//   motifs: [textes], ecarts: [haut, milieu, pied] par rapport à la cote théorique (null si inconnue),
//   ecartH, hors: { haut, milieu, pied, hauteur } }
function hb_evaluer(h, p) {
  var est = function (x) { return typeof x === 'number'; };
  var motifs = [], ecarts = [], hors = { haut: false, milieu: false, pied: false, hauteur: false };
  var trop = [], pasAssez = [], donnees = [];
  [['haut', 'en haut'], ['milieu', 'au milieu'], ['pied', 'en pied']].forEach(function (c) {
    var v = h[c[0]];
    ecarts.push(est(v) && est(p.theo) ? v - p.theo : null);
    if (!est(v)) return;
    donnees.push([c[0], c[1] + ' (' + v + ')']);
    if (est(p.max) && v > p.max) { hors[c[0]] = true; trop.push(c[1] + ' (' + v + ')'); }
    else if (est(p.min) && v < p.min) { hors[c[0]] = true; pasAssez.push(c[1] + ' (' + v + ')'); }
  });
  if (trop.length) motifs.push('trop de jeu ' + hb_liste(trop));
  if (pasAssez.length) motifs.push('pas assez de jeu ' + hb_liste(pasAssez));
  // Saisie rapide : largeur jugée « non conforme » sur place. Si une cote hors plage le dit déjà, rien à ajouter ;
  // sinon (pas de plage saisie, ou cote dans la plage) l'avis de celui qui a mesuré l'emporte, avec la cote donnée
  if (h.largeur === 'nok' && !trop.length && !pasAssez.length) {
    donnees.forEach(function (x) { hors[x[0]] = true; });
    motifs.push('largeur non conforme ' + (donnees.length ? hb_liste(donnees.map(function (x) { return x[1]; })) : '(cote non précisée)'));
  }
  if (est(h.hauteur)) {
    if (est(p.hMax) && h.hauteur > p.hMax) { hors.hauteur = true; motifs.push('traverse trop haute (' + h.hauteur + ')'); }
    else if (est(p.hMin) && h.hauteur < p.hMin) { hors.hauteur = true; motifs.push('traverse trop basse (' + h.hauteur + ')'); }
  }
  if (h.hauteurAvis === 'nok' && !hors.hauteur) {
    if (est(h.hauteur)) hors.hauteur = true;
    motifs.push('hauteur non conforme (' + (est(h.hauteur) ? h.hauteur : 'cote non précisée') + ')');
  }
  if (h.aplomb === 'nok') {
    motifs.push('faux aplomb' + (est(h.aplombMm) && h.aplombMm > 0 ? ' de ' + hb_fr(h.aplombMm) + ' mm' : '') + (h.aplombNote ? ' (' + h.aplombNote + ')' : ''));
  }
  // « Conforme » ne se dit JAMAIS par défaut. Pour le dire, il faut la LARGEUR : soit jugée « conforme » sur place
  // (saisie rapide, sans cote), soit les TROIS largeurs relevées avec une plage admise complète (le mini ET le maxi).
  // Et, si une plage de hauteur est saisie pour ce type de porte, la HAUTEUR : jugée « conforme » sur place, ou relevée
  // (avec son mini ET son maxi). L'aplomb n'est pas exigé (règle confirmée par Franck le 04/12/2026) : « Bon » ne suffit
  // jamais à lui seul, « Pas bon » rend non conforme. Une cote hors plage ou un « non conforme » jugé sur place rend
  // non conforme même si le reste manque. Sinon : « non évaluée », avec ce qui manque.
  var nbLargeurs = (est(h.haut) ? 1 : 0) + (est(h.milieu) ? 1 : 0) + (est(h.pied) ? 1 : 0);
  var plageH = est(p.hMin) || est(p.hMax);
  var manque = h.largeur === 'ok' ? ''
    : !nbLargeurs ? 'largeur non contrôlée'
    : nbLargeurs < 3 ? 'cotes de largeur incomplètes'
    : !est(p.min) && !est(p.max) ? 'aucune plage admise saisie pour ce type de porte'
    : !(est(p.min) && est(p.max)) ? 'plage admise incomplète : il faut le mini et le maxi'
    : '';
  if (!manque && plageH && h.hauteurAvis !== 'ok') {
    manque = !est(h.hauteur) ? 'hauteur non contrôlée'
      : !(est(p.hMin) && est(p.hMax)) ? 'plage de hauteur incomplète : il faut le mini et le maxi' : '';
  }
  var auto = motifs.length ? 'nok' : manque ? '' : 'ok';
  var etat = h.force || auto;
  return { etat: etat, auto: auto, corrige: !!h.force && h.force !== auto, motifs: motifs, ecarts: ecarts,
    manque: etat ? '' : manque, ecartH: est(h.hauteur) && est(p.hTheo) ? h.hauteur - p.hTheo : null, hors: hors };
}
// L'avis en une phrase (tableau du PDF, carte de la page)
function hb_avis(h, e) {
  var t = e.etat === 'ok' ? 'Conforme' : e.etat === 'nok' ? 'Non conforme' : 'Non évaluée' + (e.manque ? ' (' + e.manque + ')' : '');
  if (e.etat === 'nok' && e.motifs.length) t += ' : ' + e.motifs.join(' ; ');
  if (e.etat === 'ok' && e.motifs.length) t += ' malgré : ' + e.motifs.join(' ; ');
  if (e.corrige) t += ' (avis corrigé à la main)';
  if (h.note) t += ' — ' + h.note;
  return t;
}
// Le nom d'une huisserie : son repère (ou son rang) et son type de porte
function hb_nom(h, i, p) {
  return (h.repere || 'Huisserie ' + (i + 1)) + (p.nom ? ' — ' + p.nom : '');
}
function hb_cotes(h) {
  var c = function (v) { return typeof v === 'number' ? String(v) : '—'; };
  return typeof h.haut === 'number' || typeof h.milieu === 'number' || typeof h.pied === 'number' ? c(h.haut) + ' / ' + c(h.milieu) + ' / ' + c(h.pied) : '';
}
// La reprise à demander pour une huisserie non conforme (texte prêt à recopier dans le formulaire du gros œuvre)
function hb_reprise(h, p, e) {
  var est = function (x) { return typeof x === 'number'; };
  var t = [];
  var cotes = hb_cotes(h);
  // Les trois cotes : « 934 / 940 / 936 mm (haut / milieu / pied) » ; une ou deux seulement : « 940 mm au milieu »
  var donnees = [['haut', 'en haut'], ['milieu', 'au milieu'], ['pied', 'en pied']].filter(function (c) { return est(h[c[0]]); });
  if (cotes) {
    t.push('Fond de feuillure ' + (donnees.length === 3 ? cotes + ' mm (haut / milieu / pied)'
      : hb_liste(donnees.map(function (c) { return h[c[0]] + ' mm ' + c[1]; })))
      + (est(p.min) && est(p.max) ? ', admis de ' + p.min + ' à ' + p.max + ' mm' : est(p.max) ? ', admis jusqu’à ' + p.max + ' mm' : est(p.min) ? ', admis à partir de ' + p.min + ' mm' : ''));
  }
  if (est(h.hauteur) && e.hors.hauteur) {
    t.push('Hauteur sous traverse ' + h.hauteur + ' mm au-dessus du trait de niveau'
      + (est(p.hMin) && est(p.hMax) ? ', admis de ' + p.hMin + ' à ' + p.hMax + ' mm' : ''));
  }
  var texte = t.join('. ');
  if (e.motifs.length) texte += (texte ? ' : ' : '') + e.motifs.join(' ; ');
  if (h.note) texte += (texte ? '. ' : '') + h.note;
  return texte || 'Non conforme';
}

// Le bilan d'un relevé : { n (données normalisées), lignes: [{ h, p, e, nom }], ok, nok, non, reserves,
//   verdict: 'avec' | 'sans' | 'incomplet' | 'remarques' (aucune huisserie, des remarques sans réserve) | 'vide',
//   reprises: [{ ou, quoi }] }
function hb_bilan(d, apercu) {
  var n = hb_normaliser(d, apercu);
  var lignes = n.huisseries.map(function (h, i) {
    var p = hb_porte(n.portes, h.porte);
    return { h: h, p: p, e: hb_evaluer(h, p), nom: hb_nom(h, i, p) };
  });
  var compte = function (s) { return lignes.filter(function (l) { return l.e.etat === s; }).length; };
  var reserves = n.remarques.filter(function (r) { return r.reserve; });
  var reprises = lignes.filter(function (l) { return l.e.etat === 'nok'; }).map(function (l) { return { ou: l.nom, quoi: hb_reprise(l.h, l.p, l.e) }; })
    .concat(reserves.map(function (r) { return { ou: r.lieu || 'Général', quoi: r.texte || 'Voir photos' }; }));
  var nok = compte('nok'), non = compte('');
  return { n: n, lignes: lignes, ok: compte('ok'), nok: nok, non: non, reserves: reserves.length, reprises: reprises,
    verdict: nok || reserves.length ? 'avec' : !lignes.length ? (n.remarques.length ? 'remarques' : 'vide') : non ? 'incomplet' : 'sans' };
}
function hb_verdict(b) {
  return b.verdict === 'avec' ? 'SUPPORTS RÉCEPTIONNÉS AVEC RÉSERVES' : b.verdict === 'sans' ? 'SUPPORTS RÉCEPTIONNÉS SANS RÉSERVE'
    : b.verdict === 'incomplet' ? 'RELEVÉ INCOMPLET : PAS DE RÉSERVE SUR CE QUI A ÉTÉ RELEVÉ'
    : b.verdict === 'remarques' ? 'AUCUNE HUISSERIE RELEVÉE : REMARQUES SEULEMENT' : 'AUCUN RELEVÉ';
}
function hb_compte(b) {
  return b.lignes.length + ' huisserie(s) : ' + b.ok + ' conforme(s) · ' + b.nok + ' non conforme(s)'
    + (b.non ? ' · ' + b.non + ' non évaluée(s)' : '') + (b.reserves ? ' · ' + b.reserves + ' autre(s) réserve(s)' : '');
}
// Les plages d'un type de porte, en une phrase (PDF)
function hb_plages(p) {
  var est = function (x) { return typeof x === 'number'; };
  var t = [];
  if (est(p.theo) || est(p.min) || est(p.max)) {
    t.push('fond de feuillure' + (est(p.theo) ? ' théorique ' + p.theo + ' mm' : '')
      + (est(p.min) && est(p.max) ? ', admis de ' + p.min + ' à ' + p.max + ' mm' : est(p.max) ? ', admis jusqu’à ' + p.max + ' mm' : est(p.min) ? ', admis à partir de ' + p.min + ' mm' : ''));
  }
  if (est(p.hTheo) || est(p.hMin) || est(p.hMax)) {
    t.push('hauteur sous traverse' + (est(p.hTheo) ? ' théorique ' + p.hTheo + ' mm' : '')
      + (est(p.hMin) && est(p.hMax) ? ', admis de ' + p.hMin + ' à ' + p.hMax + ' mm' : est(p.hMax) ? ', admis jusqu’à ' + p.hMax + ' mm' : est(p.hMin) ? ', admis à partir de ' + p.hMin + ' mm' : ''));
  }
  return t.join(' ; ');
}

// d : données de la fiche (textes bruts ; images déjà contrôlées) ; esc : fonction d'échappement ;
// o (facultatif) : { apercu: true } → aperçu de la page (photos par leur adresse « blob: », sans les recopier en mémoire) ;
//                  { sansPhotos: N } → le serveur n'a pas pu fabriquer le PDF avec ses N photos : il le dit à leur place
function modele_huisseries(d, esc, o) {
  d = d || {}; o = o || {};
  // En-tête : seuls une chaîne ou un nombre sont lus (jamais un objet envoyé à la place d'un texte)
  var T = { chantier: hb_texte(d.chantier, 200).trim(), precision: hb_texte(d.precision, 80).trim(), signataire: hb_texte(d.signataire, 100).trim(),
    date: hb_texte(d.date, 20).trim(), observations: hb_texte(d.observations, 5000).trim(), signature: typeof d.signature === 'string' ? d.signature : '' };
  var b = hb_bilan(d, !!o.apercu), n = b.n;
  var est = function (x) { return typeof x === 'number'; };
  var ROUGE = '#B32E2E', VERT = '#196B3B', GRIS = '#6A6460';
  var CASE = 'padding:4px 5px;border:1px solid #D8D4CE;';
  var ETIQ = 'padding:6px 8px;border:1px solid #D8D4CE;background:#FAFAF8;font-size:9px;color:#6A6460;font-weight:700;text-transform:uppercase;width:28%';
  var TEXTE = 'white-space:pre-wrap;word-break:break-word;overflow-wrap:break-word;';
  var TH = 'padding:5px;background:#1A2B4A;color:white;font-size:8px;text-align:center;';
  var avecPorte = n.portes.length > 1;
  var avecEcarts = b.lignes.some(function (l) { return l.e.ecarts.some(est); });
  var aCotes = function (h) { return est(h.haut) || est(h.milieu) || est(h.pied); };
  var avecCotes = b.lignes.some(function (l) { return aCotes(l.h); });
  var avecHauteur = b.lignes.some(function (l) { return est(l.h.hauteur) || l.h.hauteurAvis; });
  var avecAplomb = b.lignes.some(function (l) { return l.h.aplomb; });

  var cote = function (v, hors) {
    return '<td style="' + CASE + 'font-size:10px;text-align:center' + (hors ? ';color:' + ROUGE + ';font-weight:700' : '') + '">' + (est(v) ? v : '—') + '</td>';
  };
  // Un avis donné sur place, sans cote (saisie rapide) : jamais de cote inventée, le mot seulement
  var juge = function (avis, colonnes) {
    return '<td' + (colonnes > 1 ? ' colspan="' + colonnes + '"' : '') + ' style="' + CASE + 'font-size:9px;text-align:center'
      + (avis === 'ok' ? ';color:' + VERT + ';font-weight:700' : avis === 'nok' ? ';color:' + ROUGE + ';font-weight:700' : '') + '">'
      + (avis === 'ok' ? 'Conforme' : avis === 'nok' ? 'Non conforme' : '—') + '</td>';
  };
  var lignes = b.lignes.map(function (l, i) {
    var h = l.h, e = l.e;
    var couleur = e.etat === 'ok' ? VERT : e.etat === 'nok' ? ROUGE : '#888888';
    return '<tr style="background:' + (i % 2 === 0 ? 'white' : '#FAFAF8') + '">'
      + '<td style="' + CASE + 'font-size:9px;text-align:center;color:' + GRIS + '">' + (i + 1) + '</td>'
      + '<td style="' + CASE + 'font-size:10px;font-weight:700;' + TEXTE + '">' + esc(h.repere || '—') + '</td>'
      + (avecPorte ? '<td style="' + CASE + 'font-size:9px;' + TEXTE + '">' + esc(l.p.nom || '—') + '</td>' : '')
      + (aCotes(h) ? cote(h.haut, e.hors.haut) + cote(h.milieu, e.hors.milieu) + cote(h.pied, e.hors.pied) : juge(h.largeur, avecCotes ? 3 : 1))
      + (avecEcarts ? '<td style="' + CASE + 'font-size:9px;text-align:center;color:' + GRIS + '">'
        + (e.ecarts.some(est) ? e.ecarts.map(function (x) { return est(x) ? hb_signe(x) : '—'; }).join(' &nbsp;') : '—') + '</td>' : '')
      + (!avecHauteur ? '' : !est(h.hauteur) ? juge(h.hauteurAvis, 1)
        : '<td style="' + CASE + 'font-size:10px;text-align:center' + (e.hors.hauteur ? ';color:' + ROUGE + ';font-weight:700' : '') + '">'
        + h.hauteur + (est(e.ecartH) ? ' <span style="font-size:8px;font-weight:400;color:' + GRIS + '">(' + hb_signe(e.ecartH) + ')</span>' : '') + '</td>')
      + (avecAplomb ? '<td style="' + CASE + 'font-size:9px;text-align:center' + (h.aplomb === 'nok' ? ';color:' + ROUGE + ';font-weight:700' : '') + '">'
        + (h.aplomb === 'ok' ? 'Bon' : h.aplomb === 'nok' ? 'Pas bon' + (est(h.aplombMm) && h.aplombMm > 0 ? '<br>' + esc(hb_fr(h.aplombMm)) + ' mm' : '') : '—') + '</td>' : '')
      + '<td style="' + CASE + 'font-size:9px;font-weight:700;color:' + couleur + ';' + TEXTE + '">' + esc(hb_avis(h, e)) + '</td></tr>';
  }).join('');

  var types = n.portes.map(function (p) {
    var plages = hb_plages(p);
    return p.nom || plages ? '<div style="margin-bottom:2px"><strong>' + esc(p.nom || 'Porte') + '</strong>' + (plages ? ' : ' + esc(plages) + '.' : '') + '</div>' : '';
  }).join('');

  var reprises = b.reprises.map(function (r, i) {
    return '<tr style="background:' + (i % 2 === 0 ? 'white' : '#FAFAF8') + '">'
      + '<td style="' + CASE + 'font-size:10px;font-weight:700;width:28%;' + TEXTE + '">' + esc(r.ou) + '</td>'
      + '<td style="' + CASE + 'font-size:10px;' + TEXTE + '">' + esc(r.quoi) + '</td></tr>';
  }).join('');
  var simples = n.remarques.filter(function (r) { return !r.reserve && (r.lieu || r.texte); }).map(function (r) {
    return '<tr><td style="' + CASE + 'font-size:10px;font-weight:700;width:28%;' + TEXTE + '">' + esc(r.lieu || 'Général') + '</td>'
      + '<td style="' + CASE + 'font-size:10px;' + TEXTE + '">' + esc(r.texte) + '</td></tr>';
  }).join('');

  // Photos : un bloc insécable par huisserie ou par remarque, jusqu'à 3 photos côte à côte
  var image = function (p) {
    var t = mep_ajuster(p, HB_PHOTO_L_MM, HB_PHOTO_H_MM);
    var style = t ? 'width:' + t.l + 'mm;max-width:100%;height:auto' : 'max-width:100%;max-height:' + HB_PHOTO_H_MM + 'mm;width:auto;height:auto';
    var m = p.mimeType || p.mime, mime = typeof m === 'string' && /^image\/(jpeg|png|webp|gif)$/.test(m) ? m : 'image/jpeg';
    var src = typeof p.data === 'string' && p.data ? 'data:' + mime + ';base64,' + p.data : esc(p.url);
    return '<img src="' + src + '" style="' + style + ';display:block;margin:0 auto;border:1px solid #ddd">';
  };
  var bloc = function (titre, photos) {
    if (!photos.length) return '';
    var cellules = '';
    for (var i = 0; i < HB_MAX_PHOTOS; i++) {
      cellules += '<td style="width:33.33%;vertical-align:top;text-align:center;padding:1mm">' + (photos[i] ? image(photos[i]) : '') + '</td>';
    }
    return '<table data-hb="photos" style="width:100%;border-collapse:collapse;page-break-inside:avoid;margin-top:4mm">'
      + '<tr><td colspan="3" style="font-size:10px;font-weight:700;color:#1A2B4A;border-bottom:1px solid #D8D4CE;padding:0 0 2px 0">' + titre + '</td></tr>'
      + '<tr>' + cellules + '</tr></table>';
  };
  var photosHtml = '';
  if (o.sansPhotos) {
    photosHtml = '<div data-hb="sans-photos" style="margin-top:8mm;padding:7px 10px;background:#FFF6E0;border:1px solid #C98A00;border-radius:4px;font-size:10px">'
      + '<strong>Photos non jointes.</strong> Les ' + Number(o.sansPhotos) + ' photo(s) de ce relevé n’ont pas pu être mises dans ce document (trop lourd à fabriquer). '
      + 'Elles sont gardées à part dans le Drive de Loué Menuiserie : demandez-les au conducteur de travaux.</div>';
  } else {
    var photosHuisseries = b.lignes.map(function (l) {
      var cotes = hb_cotes(l.h);
      var titre = esc(l.nom) + (cotes ? ' : ' + cotes + ' mm' : '')
        + (est(l.h.hauteur) ? ' · hauteur ' + l.h.hauteur : '') + (l.h.aplomb === 'nok' ? ' · faux aplomb' : '');
      return bloc(titre, l.h.photos);
    }).join('');
    var photosRemarques = n.remarques.map(function (r) {
      var court = r.texte.length > 90 ? r.texte.slice(0, 90) + '…' : r.texte;
      return bloc(esc(r.lieu || 'Remarque') + (court ? ' : ' + esc(court) : ''), r.photos);
    }).join('');
    if (photosHuisseries || photosRemarques) {
      photosHtml = '<div style="font-weight:800;font-size:12px;color:#0D7A6B;border-bottom:2px solid #0D7A6B;padding-bottom:3px;margin-top:8mm">Photos justificatives</div>'
        + photosHuisseries + photosRemarques;
    }
  }

  var couleurBilan = b.verdict === 'avec' ? ROUGE : b.verdict === 'sans' ? VERT : GRIS;
  var fondBilan = b.verdict === 'avec' ? '#FAE8E8' : b.verdict === 'sans' ? '#E1F2E9' : '#F7F5F1';

  return '<html><head><meta charset="utf-8"><style>@page{size:A4;margin:1.5cm}body{font-family:Arial,sans-serif;font-size:10px;margin:0}*{box-sizing:border-box}</style></head><body>'
    + '<table style="width:100%;border-collapse:collapse;margin-bottom:12px;border-bottom:3px solid #0D7A6B"><tr>'
    + '<td style="vertical-align:middle;width:34%;padding-bottom:10px"><div style="font-weight:800;font-size:16px;color:#1A2B4A">Loué Menuiserie</div>'
    + '<div style="font-size:9px;color:#6A6460">Menuiserie · Charpente · Agencement</div></td>'
    + '<td style="text-align:center;vertical-align:middle;padding-bottom:10px"><div style="font-weight:800;font-size:14px;color:#0D7A6B">RÉCEPTION SUPPORT</div>'
    + '<div style="font-size:11px;font-weight:700;color:#1A2B4A;margin-top:2px">Relevé des huisseries banche</div></td>'
    + '<td style="text-align:right;vertical-align:middle;font-size:10px;color:#6A6460;padding-bottom:10px;width:24%">'
    + '<div>' + esc(T.date || '—') + '</div><div style="font-weight:700">' + esc(T.signataire || '—') + '</div></td>'
    + '</tr></table>'
    + '<table style="width:100%;border-collapse:collapse;margin-bottom:8px">'
    + '<tr><td style="' + ETIQ + '">Chantier</td><td style="padding:6px 8px;border:1px solid #D8D4CE;font-weight:700">' + esc(T.chantier || '—') + '</td></tr>'
    + (T.precision ? '<tr><td style="' + ETIQ + '">Localisation</td><td style="padding:6px 8px;border:1px solid #D8D4CE;font-weight:700">' + esc(T.precision) + '</td></tr>' : '')
    + '<tr><td style="' + ETIQ + '">Relevé</td><td style="padding:6px 8px;border:1px solid #D8D4CE">le ' + esc(T.date || '—') + ' par ' + esc(T.signataire || '—') + ' (Loué Menuiserie)</td></tr>'
    + '</table>'
    + (types ? '<div style="font-size:10px;margin-bottom:4px">' + types + '</div>' : '')
    + (b.lignes.length ? '<div style="font-size:9px;color:#6A6460;margin-bottom:6px">Contrôle : largeur entre montants en fond de feuillure, en haut, au milieu et en pied'
      + (avecHauteur ? ' ; hauteur du trait de niveau au dessous de la traverse haute' : '') + '. « Conforme » : dans les cotes admises pour le type de porte'
      + (avecCotes || b.lignes.some(function (l) { return est(l.h.hauteur); }) ? ' ; les cotes relevées sont écrites, en mm' : '')
      + (avecEcarts ? ' ; écarts par rapport à la cote théorique' : '') + '.</div>'
      + '<table data-hb="tableau" style="width:100%;border-collapse:collapse;margin-bottom:8px"><thead><tr>'
      + '<th style="' + TH + 'width:5%">N°</th><th style="' + TH + 'text-align:left;width:14%">Localisation</th>'
      + (avecPorte ? '<th style="' + TH + 'text-align:left;width:13%">Porte</th>' : '')
      + (avecCotes ? '<th style="' + TH + 'width:7%">Haut</th><th style="' + TH + 'width:7%">Milieu</th><th style="' + TH + 'width:7%">Pied</th>'
        : '<th style="' + TH + 'width:14%">Largeur</th>')
      + (avecEcarts ? '<th style="' + TH + 'width:11%">Écarts</th>' : '')
      + (avecHauteur ? '<th style="' + TH + 'width:10%">Hauteur</th>' : '')
      + (avecAplomb ? '<th style="' + TH + 'width:9%">Aplomb</th>' : '')
      + '<th style="' + TH + 'text-align:left">Avis</th>'
      + '</tr></thead><tbody>' + lignes + '</tbody></table>' : '')
    + '<div data-hb="bilan" style="padding:7px 10px;background:' + fondBilan + ';border:1px solid ' + couleurBilan + ';border-radius:4px;font-size:10px;color:' + couleurBilan + ';font-weight:700;margin-bottom:8px">'
    + hb_verdict(b) + '<div style="font-weight:400;margin-top:2px">' + hb_compte(b) + '</div></div>'
    + (reprises ? '<div style="font-size:10px;font-weight:700;text-transform:uppercase;color:' + ROUGE + ';margin-bottom:3px">Reprises à effectuer</div>'
      + '<table data-hb="reprises" style="width:100%;border-collapse:collapse;margin-bottom:8px"><thead><tr>'
      + '<th style="' + TH + 'text-align:left;width:28%">Repère / emplacement</th><th style="' + TH + 'text-align:left">Reprise à effectuer</th>'
      + '</tr></thead><tbody>' + reprises + '</tbody></table>' : '')
    + (simples ? '<div style="font-size:10px;font-weight:700;text-transform:uppercase;color:' + GRIS + ';margin-bottom:3px">Remarques</div>'
      + '<table style="width:100%;border-collapse:collapse;margin-bottom:8px"><tbody>' + simples + '</tbody></table>' : '')
    + (T.observations ? '<div style="padding:7px 10px;background:#F7F5F1;border:1px solid #D8D4CE;border-radius:4px;font-size:10px;margin-bottom:8px;' + TEXTE + '"><strong>Observations :</strong> ' + esc(T.observations) + '</div>' : '')
    + '<table style="width:100%;border-collapse:collapse;page-break-inside:avoid"><tr>'
    + '<td style="width:50%;padding-right:8px;vertical-align:top">'
    + '<div style="font-size:9px;font-weight:700;text-transform:uppercase;color:#6A6460;margin-bottom:4px">Signature</div>'
    + '<div style="border:1px solid #D8D4CE;border-radius:4px;height:80px;background:#FAFAF8;text-align:center;padding:4px">'
    + (T.signature ? '<img src="' + T.signature + '" style="max-width:100%;max-height:72px;">' : '') + '</div>'
    + '<div style="font-size:9px;color:#6A6460;margin-top:3px">' + esc(T.signataire || '') + ' — ' + esc(T.date || '') + '</div>'
    + '</td><td style="width:50%"></td></tr></table>'
    + photosHtml
    + '</body></html>';
}

// ── modeles/mise-en-page.js ──
// ═══════════════════════════════════════════════════════════════
// MISE EN PAGE COMMUNE des photos et croquis dans les PDF (retouche R1 du lot 1)
// Utilisée par tous les modèles de modeles/ : par la page (aperçu, impression sur PC) ET par le serveur
// (apps-script/Modeles.gs en est une COPIE générée par « node outils/construire.js »).
// Le PDF du serveur est fabriqué sans JavaScript : tout est calculé ici, en millimètres.
// Règles :
//  1. la première photo se place sous le contenu de la page 1 et prend toute la place restante
//     (s'il reste trop peu de place, elle part sur une page à elle) ;
//  2. un croquis (image PNG dessinée dans l'appli) a toujours une page entière ;
//  3. les autres photos : une par page, ou deux si elles y gardent presque leur taille (90 % de leurs côtés).
// Les tailles sont calculées à partir de la taille réelle de l'image (lue dans ses premiers octets) :
// une petite image est AGRANDIE (max-width / max-height ne le font jamais).
// ═══════════════════════════════════════════════════════════════
var MEP_PX_MM = 25.4 / 96;          // 1 pixel CSS = 0,2646 mm
var MEP_LEGENDE_MM = 6;             // place d'une légende sous la photo
var MEP_ECART_MM = 4;               // espace entre deux photos d'une même page
var MEP_MIN_PAGE1_MM = 60;          // en dessous, la première photo ne reste pas en page 1
var MEP_PAIRE = 0.8;                // deux photos par page seulement si chacune garde 80 % de sa surface seule (90 % de ses côtés)
var MEP_MARGE_PAGE_MM = 8;          // place gardée libre sur une page de photos (moteur PDF de Google pas mesuré)

// Largeur et hauteur (pixels) d'une image en base64, lues dans ses premiers octets ; null si inconnues
function mep_taille(p) {
  if (p && p.mepTaille !== undefined) return p.mepTaille;   // déjà lue (une photo est mesurée plusieurs fois)
  var t = mep_lireTaille(p);
  try { if (p) p.mepTaille = t; } catch (e) {}
  return t;
}
function mep_lireTaille(p) {
  var b64 = p && typeof p.data === 'string' ? p.data.replace(/\s/g, '') : '';
  if (!b64) return null;
  var ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  // Décode seulement le début (un JPEG produit par l'appli a sa taille dans les 1 000 premiers octets)
  function octets(n) {
    var sortie = [], tampon = 0, bits = 0, fin = Math.min(b64.length, Math.ceil(n / 3) * 4);
    for (var i = 0; i < fin; i++) {
      var c = b64.charAt(i);
      if (c === '=') break;
      var v = ALPHA.indexOf(c);
      if (v < 0) return sortie;
      tampon = (tampon << 6) | v; bits += 6;
      if (bits >= 8) { bits -= 8; sortie.push((tampon >> bits) & 255); }
    }
    return sortie;
  }
  var o = octets(24);
  if (o.length >= 24 && o[0] === 0x89 && o[1] === 0x50 && o[2] === 0x4E && o[3] === 0x47) {   // PNG : bloc IHDR
    var w = ((o[16] << 24) | (o[17] << 16) | (o[18] << 8) | o[19]) >>> 0;
    var h = ((o[20] << 24) | (o[21] << 16) | (o[22] << 8) | o[23]) >>> 0;
    return w && h ? { w: w, h: h } : null;
  }
  if (o.length >= 4 && o[0] === 0xFF && o[1] === 0xD8) {                                       // JPEG : marqueur SOF
    o = octets(65536);
    var i = 2;
    while (i + 9 < o.length) {
      if (o[i] !== 0xFF) { i++; continue; }
      var m = o[i + 1];
      if (m === 0xFF) { i++; continue; }
      if (m === 0xD8 || m === 0x01 || (m >= 0xD0 && m <= 0xD7)) { i += 2; continue; }
      var long = (o[i + 2] << 8) | o[i + 3];
      if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) {
        var hj = (o[i + 5] << 8) | o[i + 6], wj = (o[i + 7] << 8) | o[i + 8];
        return wj && hj ? { w: wj, h: hj } : null;
      }
      if (m === 0xDA || long < 2) return null;   // début de l'image sans taille trouvée
      i += 2 + long;
    }
  }
  return null;
}

// Croquis = image PNG (croquis dessiné dans l'appli ; les photos sont toujours en JPEG) ou photo dont la légende
// contient « croquis » (photo d'un croquis sur papier)
// (la légende ne compte que pour la fiche de fabrication : option croquisParLegende de mep_photos)
function mep_estCroquis(p, parLegende) {
  return !!(p && (p.croquis === true || /png/i.test(p.mimeType || p.mime || '') || (parLegende && /croquis/i.test(p.label || ''))));
}

// Taille (mm) d'une image qui tient dans une boîte l * h en gardant ses proportions ; null si taille inconnue
function mep_ajuster(p, l, h) {
  var t = mep_taille(p);
  if (!t) return null;
  var r = Math.min(l / t.w, h / t.h);
  return { l: Math.floor(t.w * r * 10) / 10, h: Math.floor(t.h * r * 10) / 10 };
}

// Balise <img> d'une photo qui tient dans une boîte l * h (mm), avec sa légende.
// Seule la LARGEUR est imposée (hauteur automatique) : les proportions sont toujours gardées, et
// max-width:100% évite tout débordement dans l'aperçu d'un petit écran.
function mep_image(p, l, h, esc) {
  var src = 'data:' + (p.mimeType || p.mime || 'image/jpeg') + ';base64,' + p.data;
  var t = mep_ajuster(p, l, h);
  var style = t ? 'width:' + t.l + 'mm;max-width:100%;height:auto'
                : 'max-width:100%;max-height:' + Math.floor(h) + 'mm;width:auto;height:auto';
  return '<img src="' + src + '" style="' + style + ';display:block;margin:0 auto;border:1px solid #ddd">'
    + (p.label ? '<div style="font-size:9px;color:#666;margin-top:2px;text-align:center">' + esc(p.label) + '</div>' : '');
}

// Surface (mm²) qu'occupe une photo dans une boîte : sert à décider si deux photos partagent une page
function mep_surface(p, l, h) {
  var t = mep_ajuster(p, l, h);
  return t ? t.l * t.h : 0;
}

// Tout le bloc « photos » d'un document.
// photos : [{ data, mimeType, label, croquis? }] ; o : {
//   largeur, hauteur : zone utile d'une page (mm, sans les marges),
//   reste            : place libre (mm) sous le contenu de la page 1 (0 ou moins = la page 1 est pleine),
//   estime           : hauteur estimée du contenu de la page 1 (mm), notée dans le document (contrôles),
//   esc              : fonction d'échappement,
//   titre(i, n)      : (facultatif) titre affiché en haut de chaque page de photos,
//   page1Titre       : (facultatif) titre au-dessus de la photo de la page 1,
//   pagesContenu     : (facultatif) nombre de pages estimé du contenu (contrôle du serveur), 1 par défaut,
//   croquisParLegende: (facultatif) une photo dont la légende contient « croquis » est un croquis }
function mep_photos(photos, o) {
  photos = (photos || []).filter(function (p) { return p && p.data; });
  if (!photos.length) return '';
  var esc = o.esc, L = o.largeur, H = o.hauteur;
  var titreH = o.titre ? 9 : 0;                         // hauteur du titre d'une page de photos
  // Repère invisible pour le contrôle du serveur : nombre de pages du contenu avant les photos
  var html = '<div data-mep-contenu="' + Math.max(1, Math.round(o.pagesContenu || 1)) + '" style="display:none"></div>';
  var reste = photos.slice();
  var croquis = function (p) { return mep_estCroquis(p, o.croquisParLegende); };

  // 1. Première photo (pas un croquis) sous le contenu de la page 1
  var place = (o.reste || 0) - (o.page1Titre ? 9 : 0) - 3;
  var premiere = -1;
  for (var i = 0; i < reste.length; i++) if (!croquis(reste[i])) { premiere = i; break; }
  if (premiere > -1 && place >= MEP_MIN_PAGE1_MM) {
    var p0 = reste.splice(premiere, 1)[0];
    var h0 = place - (p0.label ? MEP_LEGENDE_MM : 0);
    html += '<div data-mep="page1" data-estime="' + Math.round(o.estime || 0) + '" style="margin-top:3mm;page-break-inside:avoid">' + (o.page1Titre || '') + mep_image(p0, L, h0, esc) + '</div>';
  }

  // 2 et 3. Pages de photos : croquis seul, photos par une ou par deux
  var hPage = H - titreH - MEP_MARGE_PAGE_MM;
  var pages = [];
  while (reste.length) {
    var a = reste.shift();
    var hA = hPage - (a.label ? MEP_LEGENDE_MM : 0);
    if (!croquis(a) && reste.length && !croquis(reste[0])) {
      var b = reste[0];
      // Deux photos : l'une sous l'autre (page debout) ou côte à côte (page couchée)
      var debout = H >= L;
      var lD = debout ? L : (L - MEP_ECART_MM) / 2;
      var hD = debout ? (hPage - MEP_ECART_MM) / 2 : hPage;
      var hDa = hD - (a.label ? MEP_LEGENDE_MM : 0), hDb = hD - (b.label ? MEP_LEGENDE_MM : 0);
      var seuleA = mep_surface(a, L, hA), seuleB = mep_surface(b, L, hPage - (b.label ? MEP_LEGENDE_MM : 0));
      if (seuleA && seuleB && mep_surface(a, lD, hDa) >= MEP_PAIRE * seuleA && mep_surface(b, lD, hDb) >= MEP_PAIRE * seuleB) {
        reste.shift();
        pages.push(debout
          ? mep_image(a, lD, hDa, esc) + '<div style="height:' + MEP_ECART_MM + 'mm"></div>' + mep_image(b, lD, hDb, esc)
          : '<table style="width:100%;border-collapse:collapse"><tr>'
            + '<td style="width:50%;vertical-align:top;text-align:center;padding:0">' + mep_image(a, lD, hDa, esc) + '</td>'
            + '<td style="width:50%;vertical-align:top;text-align:center;padding:0">' + mep_image(b, lD, hDb, esc) + '</td></tr></table>');
        continue;
      }
    }
    pages.push(mep_image(a, L, hA, esc));
  }
  pages.forEach(function (contenu, n) {
    html += '<div data-mep="photos" style="page-break-before:always;page-break-inside:avoid">'
      + (o.titre ? o.titre(n, pages.length) : '') + contenu + '</div>';
  });
  return html;
}

// Nombre de lignes d'un texte dans une largeur (mm) pour une taille de police (px) — estimation prudente (Arial)
function mep_lignes(texte, largeurMm, policePx) {
  var parLigne = Math.max(1, Math.floor(largeurMm / (policePx * MEP_PX_MM * 0.56)));
  return String(texte === undefined || texte === null ? '' : texte).split('\n').reduce(function (n, l) {
    return n + Math.max(1, Math.ceil(l.length / parLigne));
  }, 0);
}
// Hauteur (mm) d'un texte : lignes × police × interligne
function mep_hauteurTexte(texte, largeurMm, policePx, interligne) {
  return mep_lignes(texte, largeurMm, policePx) * policePx * (interligne || 1.2) * MEP_PX_MM;
}

// Zone utile d'une page (mm) : format prévu par le modèle, ou format réel du PDF mesuré par le serveur
// (d._mepFormat = { l, h } en mm) quand le premier PDF a débordé ; d._mepSansPage1 : photo de la page 1 interdite.
function mep_zone(d, l, h, marge) {
  var f = d && d._mepFormat;
  var paysage = l > h;
  if (f && f.l > 50 && f.h > 50) { l = paysage ? Math.max(f.l, f.h) : Math.min(f.l, f.h); h = paysage ? Math.min(f.l, f.h) : Math.max(f.l, f.h); }
  // d._mepMargeEnPlus : le serveur a trouvé une page de trop → pages de photos un peu moins hautes
  var enPlus = d && d._mepMargeEnPlus > 0 ? Math.min(40, Number(d._mepMargeEnPlus)) : 0;
  // hauteurContenu : sans la marge en plus (sert seulement à compter les pages du contenu)
  return { largeur: l - 2 * marge, hauteur: h - 2 * marge - enPlus, hauteurContenu: h - 2 * marge, sansPage1: !!(d && d._mepSansPage1) };
}
// Nombre de pages estimé d'un contenu (contrôle du serveur)
function mep_pages(zone, estime) { return Math.max(1, Math.ceil((estime || 0) / (zone.hauteurContenu || zone.hauteur))); }
// Place libre sous un contenu estimé (marge de sécurité de 6 mm), 0 si le contenu ne tient pas sur la page 1
function mep_reste(zone, estime) {
  if (zone.sansPage1) return 0;
  var reste = zone.hauteur - estime - 6;
  return reste > 0 ? reste : 0;
}
// Texte d'un champ mis en forme (commentaires de la fabrication) : retours à la ligne gardés, balises retirées
function mep_texteBrut(html) {
  return String(html || '').replace(/<br\s*\/?>|<\/(div|p)>/gi, '\n').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ')
    .replace(/&[a-z]+;|&#\d+;/gi, 'x').replace(/\n+$/, '');
}

// ── modeles/note.js ──
// ═══════════════════════════════════════════════════════════════
// MODÈLE UNIQUE du PDF « Note de réunion »
// Utilisé tel quel par la page (aperçu, impression sur PC) ET par le serveur (PDF envoyé par mail) :
// apps-script/Modeles.gs est une COPIE générée par « node outils/construire.js » — ne jamais la modifier à la main.
// Règles : tableaux et styles en ligne seulement (le convertisseur PDF de Google ne connaît ni flex ni grid),
// pas de backticks imbriqués, tout texte saisi passe par esc().
// d : données de la fiche (textes bruts ; images déjà contrôlées) ; esc : fonction d'échappement
// ═══════════════════════════════════════════════════════════════
function modele_note(d, esc) {
  var TEXTE = 'white-space:pre-wrap;word-break:break-word;overflow-wrap:break-word;';
  var ETIQ = 'font-size:7.5px;font-weight:700;text-transform:uppercase;color:#6A6460;margin-bottom:2px';


  var commentaires = d.commentaires
    ? '<div style="padding:10px 12px;background:#F0F5F4;border:1.5px solid #0D7A6B;border-radius:5px;margin-bottom:10px">'
      + '<div style="font-size:8px;font-weight:700;text-transform:uppercase;color:#0D7A6B;margin-bottom:6px;letter-spacing:.5px">Notes &amp; commentaires</div>'
      + '<div style="font-size:11px;line-height:1.7;' + TEXTE + '">' + esc(d.commentaires) + '</div></div>'
    : '';

  // ── Photos (modeles/mise-en-page.js) : la 1re sous les notes si elles tiennent sur la page 1, dans toute la place
  // restante ; les autres en pleine page (deux par page si elles y gardent leur taille). Hauteur mesurée dans Chrome :
  // en-tête 36 mm (chantier long : 4,5 par ligne en plus, rédacteur : 3,2 ; objet long : 4,2) ; notes 12,5 + 4,94 par ligne.
  var estime = 36 + Math.max(4.5 * (mep_lignes(d.chantier || '—', 35, 12) - 1) + 3.2 * (mep_lignes(d.auteur || '—', 39, 11) - 1),
    4.2 * (d.objet ? mep_lignes(d.objet, 100, 11) - 1 : 0))
    + (d.commentaires ? 12.5 + 4.94 * mep_lignes(d.commentaires, 168, 11) : 0);
  var zone = mep_zone(d, 210, 297, 15);
  var photosHtml = mep_photos(d.photosBase64, { largeur: zone.largeur, hauteur: zone.hauteur, reste: mep_reste(zone, estime), estime: estime, esc: esc,
    pagesContenu: mep_pages(zone, estime) });

  return '<html><head><meta charset="utf-8"><style>@page{size:A4;margin:1.5cm}body{font-family:Arial,sans-serif;font-size:10px;margin:0}*{box-sizing:border-box}</style></head><body>'
    + '<table style="width:100%;border-collapse:collapse;margin-bottom:12px;border-bottom:3px solid #0D7A6B"><tr>'
    + '<td style="width:175px;vertical-align:top;padding-bottom:10px">'
    + '<table style="width:100%;border-collapse:collapse;border:1.5px solid #D8D4CE">'
    + '<tr><td style="padding:5px 8px;border-bottom:1px solid #E1DCD6"><div style="' + ETIQ + '">Date</div>'
    + '<div style="font-size:12px;font-weight:700">' + esc(d.date || '—') + '</div></td></tr>'
    + '<tr><td style="padding:5px 8px;border-bottom:1px solid #E1DCD6"><div style="' + ETIQ + '">Chantier</div>'
    + '<div style="font-size:12px;font-weight:800;color:#1A2B4A;word-break:break-word">' + esc(d.chantier || '—') + '</div></td></tr>'
    + '<tr><td style="padding:5px 8px"><div style="' + ETIQ + '">Rédigé par</div>'
    + '<div style="font-size:11px;font-weight:600">' + esc(d.auteur || '—') + '</div></td></tr>'
    + '</table></td>'
    + '<td style="vertical-align:middle;padding:0 16px 10px;text-align:center">'
    + '<div style="font-weight:800;font-size:15px;color:#1A2B4A">Loué Menuiserie</div>'
    + '<div style="font-size:9px;color:#6A6460;margin-bottom:8px">Menuiserie · Charpente · Agencement</div>'
    + '<div style="font-weight:800;font-size:14px;color:#0D7A6B">NOTE DE RÉUNION</div>'
    + (d.objet ? '<div style="margin-top:5px;font-size:11px;font-weight:600;color:#141210;' + TEXTE + '">' + esc(d.objet) + '</div>' : '')
    + '</td></tr></table>'
    + commentaires
    + photosHtml
    + '</body></html>';
}

// ── modeles/quitus.js ──
// ═══════════════════════════════════════════════════════════════
// MODÈLE UNIQUE du PDF « Quitus »
// Utilisé tel quel par la page (aperçu, impression sur PC) ET par le serveur (PDF envoyé par mail) :
// apps-script/Modeles.gs est une COPIE générée par « node outils/construire.js » — ne jamais la modifier à la main.
// Règles : tableaux et styles en ligne seulement (le convertisseur PDF de Google ne connaît ni flex ni grid),
// pas de backticks imbriqués, tout texte saisi passe par esc().
// d : données de la fiche (textes bruts ; images déjà contrôlées) ; esc : fonction d'échappement
// ═══════════════════════════════════════════════════════════════
function modele_quitus(d, esc) {
  var chantier = (d.chantier || '—') + (d.precision ? ' — ' + d.precision : '');
  var solde = d.solde || '—';
  var couleur = solde === 'OUI' ? '#196B3B' : solde === 'NON' ? '#B32E2E' : '#6A6460';
  var fond = solde === 'OUI' ? '#E1F2E9' : solde === 'NON' ? '#FAE8E8' : '#F2F0EC';
  function signature(titre, src) {
    return '<td style="width:50%;padding:0 4px;vertical-align:top">'
      + '<div style="font-size:9px;font-weight:700;text-transform:uppercase;color:#6A6460;margin-bottom:4px">' + titre + '</div>'
      + '<div style="border:1px solid #D8D4CE;border-radius:4px;height:80px;background:#FAFAF8;text-align:center;padding:4px">'
      + (src ? '<img src="' + src + '" style="max-width:100%;max-height:72px;">' : '') + '</div></td>';
  }
  var description = d.description
    ? '<div style="padding:10px 12px;background:#F7F5F1;border:1px solid #D8D4CE;border-radius:5px;margin-bottom:10px">'
      + '<div style="font-size:8px;font-weight:700;text-transform:uppercase;color:#6A6460;margin-bottom:5px">Description de l’intervention</div>'
      + '<div style="font-size:11px;line-height:1.7;white-space:pre-wrap;word-break:break-word;overflow-wrap:break-word">' + esc(d.description) + '</div></div>'
    : '';

  // ── Photos (modeles/mise-en-page.js) : la 1re sous les signatures, dans toute la place restante de la page 1,
  // les autres en pleine page (deux par page si elles y gardent leur taille). Hauteur du contenu mesurée dans Chrome :
  // 66,4 mm sans description ; description 12,2 + 5 mm par ligne ; chantier long : 4,2 mm par ligne en plus.
  var estime = 66.4 + (d.description ? 12.2 + 4.95 * mep_lignes(d.description, 168, 11) : 0)
    + 4.2 * (mep_lignes(chantier, 70, 11) - 1);
  var zone = mep_zone(d, 210, 297, 15);
  var photosHtml = mep_photos(d.photosBase64, { largeur: zone.largeur, hauteur: zone.hauteur, reste: mep_reste(zone, estime), estime: estime, esc: esc });

  return '<html><head><meta charset="utf-8"><style>@page{size:A4;margin:1.5cm}body{font-family:Arial,sans-serif;font-size:10px;margin:0}*{box-sizing:border-box}</style></head><body>'
    + '<table style="width:100%;border-collapse:collapse;margin-bottom:14px;border-bottom:3px solid #196B3B;padding-bottom:10px"><tr>'
    + '<td style="vertical-align:middle;width:40%"><div style="font-weight:800;font-size:16px;color:#1A2B4A">Loué Menuiserie</div>'
    + '<div style="font-size:9px;color:#6A6460">Menuiserie · Charpente · Agencement</div></td>'
    + '<td style="vertical-align:middle;text-align:center;width:40%"><div style="font-weight:800;font-size:15px;color:#196B3B">QUITUS</div>'
    + '<div style="font-size:11px;color:#6A6460;margin-top:4px">Chantier : <b>' + esc(chantier) + '</b></div>'
    + '<div style="font-size:11px;color:#6A6460">Le ' + esc(d.date || '—') + ' à ' + esc(d.heure || '—') + '</div></td>'
    + '<td style="vertical-align:middle;text-align:right;width:20%"><div style="font-size:9px;color:#6A6460">Client</div>'
    + '<div style="font-size:10px;font-weight:700">' + esc(d.intervenant || '—') + '</div></td>'
    + '</tr></table>'
    + '<div style="padding:10px 12px;background:#E1F2E9;border:1.5px solid #196B3B;border-radius:5px;margin-bottom:10px;font-size:11px"><strong>Client :</strong> ' + esc(d.intervenant || '—') + '</div>'
    + description
    + '<table style="border-collapse:collapse;margin-bottom:12px"><tr><td style="padding:8px 14px;background:' + fond + ';border:1.5px solid ' + couleur + ';border-radius:8px">'
    + '<span style="font-size:11px;font-weight:700;color:' + couleur + '">SOLDÉ : ' + esc(solde) + '</span></td></tr></table>'
    + '<table style="width:100%;border-collapse:collapse;margin-top:14px;page-break-inside:avoid"><tr>'
    + signature('Signature Entreprise Loué', d.sigLoue) + signature('Signature Client', d.sigIntervenant)
    + '</tr></table>'
    + photosHtml
    + '</body></html>';
}

// ── modeles/reception.js ──
// ═══════════════════════════════════════════════════════════════
// MODÈLE UNIQUE du PDF « Réception support »
// Utilisé tel quel par la page (aperçu, impression sur PC) ET par le serveur (PDF envoyé par mail) :
// apps-script/Modeles.gs est une COPIE générée par « node outils/construire.js » — ne jamais la modifier à la main.
// Règles : tableaux et styles en ligne seulement (le convertisseur PDF de Google ne connaît ni flex ni grid),
// pas de backticks imbriqués, tout texte saisi passe par esc().
// d : données de la fiche (textes bruts ; images déjà contrôlées) ; esc : fonction d'échappement
// ═══════════════════════════════════════════════════════════════
function modele_reception(d, esc) {
  var points = (d.points || []).filter(function (p) { return p; });
  var nb = function (s) { return points.filter(function (p) { return p.state === s; }).length; };
  var nbOk = nb('ok'), nbNok = nb('nok'), nbSo = nb('so');
  var conf = nbNok > 0 ? '#B32E2E' : '#196B3B';
  var CASE = 'padding:6px 8px;border:1px solid #D8D4CE;';
  var ETIQ = CASE + 'background:#FAFAF8;font-size:9px;color:#6A6460;font-weight:700;text-transform:uppercase;width:35%';
  var TEXTE = 'white-space:pre-wrap;word-break:break-word;overflow-wrap:break-word;';

  var lignes = points.map(function (p, i) {
    var s = p.state;
    var sc = s === 'ok' ? '#196B3B' : s === 'nok' ? '#B32E2E' : s === 'so' ? '#888888' : '#999999';
    var sl = s === 'ok' ? '✓ Conforme' : s === 'nok' ? '✗ Non conforme' : s === 'so' ? '— Sans objet' : 'Non évalué';
    return '<tr style="background:' + (i % 2 === 0 ? 'white' : '#FAFAF8') + '">'
      + '<td style="' + CASE + 'font-size:11px">' + esc(p.label || '') + '</td>'
      + '<td style="' + CASE + 'font-size:10px;font-weight:700;color:' + sc + ';text-align:center">' + sl + '</td>'
      + '<td style="' + CASE + 'font-size:10px;color:#6A6460;' + TEXTE + '">' + esc(p.comment || '') + '</td></tr>';
  }).join('');

  // Photos de chaque point (modeles/mise-en-page.js) : pages à part, titre du point en haut de chaque page,
  // chaque photo en pleine page (deux par page si elles y gardent leur taille)
  var zone = mep_zone(d, 210, 297, 15);
  // Pages du contenu (contrôle du serveur) : estimation basse (en-tête et signature 60 mm, 7 mm par point)
  var pagesContenu = mep_pages(zone, 60 + 7 * points.length);
  var photosHtml = points.map(function (p, n) {
    var titre = function (n, total) {
      return '<div style="font-weight:700;font-size:11px;color:#0D7A6B;border-bottom:2px solid #0D7A6B;padding-bottom:4px;margin-bottom:2mm;height:7mm;overflow:hidden">'
        + 'Photos — ' + esc(p.label || '') + (total > 1 ? ' (' + (n + 1) + '/' + total + ')' : '') + '</div>';
    };
    return mep_photos(p.photos, { largeur: zone.largeur, hauteur: zone.hauteur, reste: 0, esc: esc, titre: titre, pagesContenu: pagesContenu });
  }).join('');

  return '<html><head><meta charset="utf-8"><style>@page{size:A4;margin:1.5cm}body{font-family:Arial,sans-serif;font-size:10px;margin:0}*{box-sizing:border-box}</style></head><body>'
    + '<table style="width:100%;border-collapse:collapse;margin-bottom:14px;border-bottom:3px solid #0D7A6B"><tr>'
    + '<td style="vertical-align:middle;width:40%;padding-bottom:10px"><div style="font-weight:800;font-size:16px;color:#1A2B4A">Loué Menuiserie</div>'
    + '<div style="font-size:9px;color:#6A6460">Menuiserie · Charpente · Agencement</div></td>'
    + '<td style="text-align:center;vertical-align:middle;padding-bottom:10px"><div style="font-weight:800;font-size:14px;color:#0D7A6B">RÉCEPTION SUPPORT</div>'
    + '<div style="font-size:10px;color:#6A6460;margin-top:2px">' + esc(d.lotLabel || '') + '</div></td>'
    + '<td style="text-align:right;vertical-align:middle;font-size:10px;color:#6A6460;padding-bottom:10px">'
    + '<div>' + esc(d.date || '—') + '</div><div style="font-weight:700">' + esc(d.signataire || '—') + '</div></td>'
    + '</tr></table>'
    + '<table style="width:100%;border-collapse:collapse;margin-bottom:10px">'
    + '<tr><td style="' + ETIQ + '">Chantier</td><td style="' + CASE + 'font-weight:700">' + esc(d.chantier || '—')
    + (d.precision ? ' — <span style="font-weight:400;color:#6A6460">' + esc(d.precision) + '</span>' : '') + '</td></tr>'
    + '<tr><td style="' + ETIQ + '">Lot contrôlé</td><td style="' + CASE + '">' + esc(d.lotLabel || '—') + '</td></tr>'
    + '</table>'
    + '<table style="width:100%;border-collapse:collapse;margin-bottom:10px"><thead><tr>'
    + '<th style="padding:6px 8px;background:#1A2B4A;color:white;font-size:9px;text-align:left;width:38%">Point de contrôle</th>'
    + '<th style="padding:6px 8px;background:#1A2B4A;color:white;font-size:9px;text-align:center;width:22%">Résultat</th>'
    + '<th style="padding:6px 8px;background:#1A2B4A;color:white;font-size:9px;text-align:left">Commentaire</th>'
    + '</tr></thead><tbody>' + lignes + '</tbody></table>'
    + '<div style="padding:7px 10px;background:' + (nbNok > 0 ? '#FAE8E8' : '#E1F2E9') + ';border:1px solid ' + conf + ';border-radius:4px;font-size:10px;color:' + conf + ';font-weight:700;margin-bottom:10px">'
    + 'Bilan : ' + nbOk + ' conforme(s) · ' + nbNok + ' non conforme(s) · ' + nbSo + ' sans objet</div>'
    + (d.observations ? '<div style="padding:7px 10px;background:#F7F5F1;border:1px solid #D8D4CE;border-radius:4px;font-size:10px;margin-bottom:10px;' + TEXTE + '"><strong>Observations :</strong> ' + esc(d.observations) + '</div>' : '')
    + '<table style="width:100%;border-collapse:collapse;page-break-inside:avoid"><tr>'
    + '<td style="width:50%;padding-right:8px;vertical-align:top">'
    + '<div style="font-size:9px;font-weight:700;text-transform:uppercase;color:#6A6460;margin-bottom:4px">Signature</div>'
    + '<div style="border:1px solid #D8D4CE;border-radius:4px;height:80px;background:#FAFAF8;text-align:center;padding:4px">'
    + (d.signature ? '<img src="' + d.signature + '" style="max-width:100%;max-height:72px;">' : '') + '</div>'
    + '<div style="font-size:9px;color:#6A6460;margin-top:3px">' + esc(d.signataire || '') + ' — ' + esc(d.date || '') + '</div>'
    + '</td><td style="width:50%"></td></tr></table>'
    + photosHtml
    + '</body></html>';
}

// ── modeles/signalement.js ──
// ═══════════════════════════════════════════════════════════════
// MODÈLE du PDF « Signalement » (casse / manquant / à recommander) — lot 7
// Utilisé par le serveur (PDF joint au mail et rangé dans le dossier du chantier) :
// apps-script/Modeles.gs est une COPIE générée par « node outils/construire.js » — ne jamais la modifier à la main.
// Règles : tableaux et styles en ligne seulement (le convertisseur PDF de Google ne connaît ni flex ni grid),
// pas de backticks imbriqués, tout texte saisi passe par esc().
// d : données du signalement (textes bruts ; images déjà contrôlées), plus d.auteur (nom donné par le serveur) ;
// esc : fonction d'échappement
// ═══════════════════════════════════════════════════════════════
function modele_signalement(d, esc) {
  var urgent = d.urgence === 'Bloquant';
  var couleur = urgent ? '#B32E2E' : '#1A2B4A';
  var fond = urgent ? '#FAE8E8' : '#E8EDF5';
  function bloc(titre, texte) {
    if (!texte) return '';
    return '<div style="padding:10px 12px;background:#F7F5F1;border:1px solid #D8D4CE;border-radius:5px;margin-bottom:10px">'
      + '<div style="font-size:8px;font-weight:700;text-transform:uppercase;color:#6A6460;margin-bottom:5px">' + titre + '</div>'
      + '<div style="font-size:11px;line-height:1.7;white-space:pre-wrap;word-break:break-word;overflow-wrap:break-word">' + esc(texte) + '</div></div>';
  }
  // ── Photos (modeles/mise-en-page.js) : la 1re dans la place restante de la page 1, les autres en pleine page.
  // Hauteur du contenu estimée comme le quitus : en-tête et bandeaux 62 mm ; chaque bloc de texte 12,2 mm + 5 mm par ligne.
  var estime = 62
    + (d.repere ? 12.2 + 4.95 * mep_lignes(d.repere, 168, 11) : 0)
    + (d.commentaire ? 12.2 + 4.95 * mep_lignes(d.commentaire, 168, 11) : 0)
    + 4.2 * (mep_lignes(d.chantier || '—', 70, 11) - 1);
  var zone = mep_zone(d, 210, 297, 15);
  var photosHtml = mep_photos(d.photosBase64, { largeur: zone.largeur, hauteur: zone.hauteur, reste: mep_reste(zone, estime), estime: estime, esc: esc });

  return '<html><head><meta charset="utf-8"><style>@page{size:A4;margin:1.5cm}body{font-family:Arial,sans-serif;font-size:10px;margin:0}*{box-sizing:border-box}</style></head><body>'
    + '<table style="width:100%;border-collapse:collapse;margin-bottom:14px;border-bottom:3px solid ' + couleur + ';padding-bottom:10px"><tr>'
    + '<td style="vertical-align:middle;width:40%"><div style="font-weight:800;font-size:16px;color:#1A2B4A">Loué Menuiserie</div>'
    + '<div style="font-size:9px;color:#6A6460">Menuiserie · Charpente · Agencement</div></td>'
    + '<td style="vertical-align:middle;text-align:center;width:40%"><div style="font-weight:800;font-size:15px;color:' + couleur + '">SIGNALEMENT</div>'
    + '<div style="font-size:11px;color:#6A6460;margin-top:4px">Chantier : <b>' + esc(d.chantier || '—') + '</b></div>'
    + '<div style="font-size:11px;color:#6A6460">Le ' + esc(d.date || '—') + ' à ' + esc(d.heure || '—') + '</div></td>'
    + '<td style="vertical-align:middle;text-align:right;width:20%"><div style="font-size:9px;color:#6A6460">Signalé par</div>'
    + '<div style="font-size:10px;font-weight:700">' + esc(d.auteur || '—') + '</div></td>'
    + '</tr></table>'
    + '<table style="width:100%;border-collapse:collapse;margin-bottom:12px"><tr>'
    + '<td style="padding:10px 14px;background:#E8EDF5;border:1.5px solid #1A2B4A;border-radius:8px;width:50%">'
    + '<div style="font-size:8px;font-weight:700;text-transform:uppercase;color:#6A6460">Type</div>'
    + '<div style="font-size:14px;font-weight:800;color:#1A2B4A">' + esc(d.type || '—') + '</div></td>'
    + '<td style="width:8px"></td>'
    + '<td style="padding:10px 14px;background:' + fond + ';border:1.5px solid ' + couleur + ';border-radius:8px;width:50%">'
    + '<div style="font-size:8px;font-weight:700;text-transform:uppercase;color:#6A6460">Urgence</div>'
    + '<div style="font-size:14px;font-weight:800;color:' + couleur + '">' + esc(d.urgence || '—') + '</div></td>'
    + '</tr></table>'
    + bloc('Repère', d.repere)
    + bloc('Commentaire', d.commentaire)
    + '<div style="font-size:10px;color:#6A6460;margin-bottom:6px">Atelier prévenu : <b>' + (d.atelier === true ? 'oui' : 'non') + '</b></div>'
    + photosHtml
    + '</body></html>';
}

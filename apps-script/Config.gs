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

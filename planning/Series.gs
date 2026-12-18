// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — LES SÉRIES D'ATELIER (lot 16)
//
// Ce fichier est recopié dans les DEUX programmes du planning (outils/construire-planning.js), après Regles.gs (et avant
// Commandes.gs et Fournisseurs.gs, le suivi des commandes du lot 16 C, qui s'appuient sur lui) :
//   - le programme du planning (menu, saisie) ;
//   - le programme de publication (passage de nuit).
// Il contient les règles (« sr…_ » : des calculs, testés sans Google) et les gestes sur le Sheet (« srg…_ »).
//
// CE QUI EST DANS LE SHEET « Planning Loué » :
//   - SÉRIES : le registre, une ligne par série. L'APPLI y écrit la ligne, le numéro et le lien du PDF. Ce programme y écrit
//     l'état, « Prévu », « Faite le » et la colonne technique « Semaines prévues ». Franck y écrit le reste.
//   - SÉRIES FAITES : une formule (les séries faites depuis plus de 7 jours). ANCIENNES SÉRIES : l'historique, importé une fois.
//   - RÉGLAGES ATELIER : l'environnement (garde-fou TEST / PRODUCTION), le préfixe unique des séries (« B ») et son compteur,
//     les types.
//   - dans chaque onglet de semaine, À DROITE du planning (colonnes J et suivantes : ni imprimées ni publiées) : « À planifier »
//     et « Séries de la semaine », par formule.
// LES NUMÉROS (décision de Franck du 09/12/2026) : UNE seule lettre pour toutes les séries, « B », puis 4 chiffres, sans tiret :
// B0001, B0002… Le TYPE de la série (huisseries, mobilier, gaines…) reste une information à part : il ne change plus le numéro.
// Saisie courte : « b12 » ou « B12 » → B0012. Les anciens numéros (ANCIENNES SÉRIES) restent tels quels : aucun ne commence par B.
// RÈGLES : seule l'appli donne un numéro ; AUCUN programme ne déplace ni ne supprime une ligne de SÉRIES (une ligne ancienne
// est masquée) ; l'état n'est écrit qu'ici, par UN SEUL calcul (srCalculer_), toujours le même.
// Aucun nom réel, aucun identifiant dans ce fichier : le dépôt est public. Plan : docs/lot16-plan.md.
// ═══════════════════════════════════════════════════════════════════════════════
const SR_VERSION = 'Séries d’atelier 1.0';
// « comparer » (planning 1.9) : le résultat du menu « Comparer prévu / réalisé » (planning/Comparer.gs) ; son nom est ici pour que le
// rangement des onglets le connaisse aussi dans le programme de publication
const SR_ONGLETS = { series: 'SÉRIES', faites: 'SÉRIES FAITES', anciennes: 'ANCIENNES SÉRIES', reglages: 'RÉGLAGES ATELIER', comparer: 'PRÉVU-RÉALISÉ' };
// Les colonnes de SÉRIES. Les mêmes numéros sont écrits dans le serveur de l'appli (apps-script/Series.gs) : un test les compare.
// PLANNING 1.9 (demande de Franck du 10/12/2026) — SÉRIES EST UN ONGLET DE SUIVI : le chef d'atelier n'y remplit que les colonnes
// sur fond BLANC (SR_BLANCHES) ; les autres, grisées, sont écrites par l'appli ou par ce programme (le délai et les heures se
// changent dans PRÉVISION ATELIER). Les titres gardent leur DÉBUT : le serveur de l'appli reconnaît l'onglet à « Chantier »,
// « État », « Faite le », « Réf. », « Semaines prévues » (apps-script/Series.gs, SER_C_REPERES). « Matériaux » ne sert plus : la
// colonne reste à sa place (les numéros de colonnes sont partagés avec le serveur), elle est seulement cachée.
const SR_ECRIT = ' (écrit par le programme)';
const SR_TITRES = ['N°' + SR_ECRIT, 'Chantier' + SR_ECRIT, 'Type' + SR_ECRIT, 'Semaine souhaitée (écrit par le programme : se change dans PRÉVISION ATELIER)', 'État' + SR_ECRIT,
  'Prévu' + SR_ECRIT, 'Opérateur', 'Temps réalisé (heures)', 'Matériaux (ne sert plus)',
  'Portes commandées', 'Vitrage commandé', 'PDF' + SR_ECRIT, 'Demandée par' + SR_ECRIT, 'Validée par' + SR_ECRIT, 'Faite le', 'Remarque', 'Réf. (ne pas modifier)', 'Semaines prévues (ne pas modifier)'];
// Les titres posés jusqu'au planning 1.8 : un onglet déjà installé est remis aux nouveaux titres, case par case, seulement là où
// le titre est encore celui-là (un titre changé à la main n'est jamais remplacé).
const SR_TITRES_AVANT = ['N°', 'Chantier', 'Type', 'Semaine souhaitée', 'État', 'Prévu (écrit par le programme)', 'Opérateur', 'Temps', 'Matériaux (montant)',
  'Commande portes', 'Commande vitrage', 'PDF', 'Demandée par', 'Validée par', 'Faite le', 'Remarque', 'Réf. (ne pas modifier)', 'Semaines prévues (ne pas modifier)'];
const SR_BLANCHES = [7, 8, 10, 11, 15, 16, 29, 30];      // opérateur, temps réalisé, les deux cases de commande, « Faite le », remarque, les deux types à commander
// PLANNING 1.9 — QUATRE COLONNES DE PLUS, tout à droite (posées par « Installer les séries d'atelier » et « Vérifier l'atelier ») :
// le rappel des commandes de la série (écrit par le programme : il était dans les deux cases de commande, devenues des cases à
// cocher) et le type de portes / de vitrage à commander (choisi dans l'onglet À COMMANDER). Lues seulement si elles portent
// leurs titres : une autre colonne à cette place n'est jamais prise pour elles.
const SR_X = { suiviPortes: 27, suiviVitrage: 28, typePortes: 29, typeVitrage: 30, nb: 30 };
const SR_X_TITRES = ['Suivi commande portes (écrit par le programme)', 'Suivi commande vitrage (écrit par le programme)', 'Type de portes à commander', 'Type de vitrage à commander'];
// (planning 1.15, demande de Franck du 15/12/2026) AE : LA QUANTITÉ TAPÉE dans « Qté ✎ » de PRÉVISION ATELIER (un nombre seul). Elle
// REMPLACE à l'écran la quantité lue dans « Quantités » (la fiche de fab), sans l'effacer : la vider remet celle de la fiche. Elle ne
// sert à AUCUN calcul (sans épaisseur, pas d'heures) : les heures restent celles de la fiche ou celles tapées dans « Heures ✎ ».
// Lue seulement si elle porte son titre ; posée par « Vérifier l'atelier », juste à droite des quatre colonnes du suivi.
// (planning 1.16, réponse de Franck du 15/12/2026) AF : LES HEURES TAPÉES dans « Heures ✎ », de la même façon : elles COMPTENT (elles
// l'emportent sur la fiche et sur le calcul), sans rien effacer ; vidées, les heures de la fiche (ou le calcul) reviennent.
const SR_Q = { qte: 31, heures: 32, cdt: 33, nb: 33 };      // (planning 1.18) AG : le conducteur tapé dans « Cdt ✎ »
const SR_Q_TITRE = 'Quantité (tapée dans le planning)';
const SR_Q_TITRE_HEURES = 'Heures (tapées dans le planning)';
const SR_Q_TITRE_CDT = 'Conducteur (tapé dans le planning)';
const SR_Q_TITRES = [SR_Q_TITRE, SR_Q_TITRE_HEURES, SR_Q_TITRE_CDT];
// (planning 1.31) AH : la colonne technique du rangement de SÉRIES (comme « Ordre » dans COMMANDES). L'appli n'y lit et n'y écrit rien.
const SR_O = { ordre: 34 };
const SR_ORDRE_TITRE = 'Ordre (ne pas modifier)';
// (planning 1.32) LA SUITE D'UNE SÉRIE FAITE : colonne AI de SÉRIES, et la ligne 12 des réglages (colonnes M et N de RÉGLAGES ATELIER)
const SR_U = { suite: 35 };
const SR_SUITE_TITRE = 'Suite (demandée une fois)';
const SR_SUITE_MOTS = { aDemander: 'à demander', serie: 'série prévue', commande: 'commande', rien: 'rien' };
const SR_SUITE_REGLAGE = { lig: 12, col: 13, debut: 'Suite d’une série faite', titre: 'Suite d’une série faite : type → type suivant (plusieurs : séparés par ;)', defaut: 'Gaines techniques → Vantaux GT' };
const SR_FOND_PROGRAMME = '#EFEFEF';
const SR_PROTECTION_SUIVI = 'Séries : colonne écrite par le programme ou par l’appli (rien à y taper)';
const SR_C = { numero: 1, chantier: 2, type: 3, semaine: 4, etat: 5, prevu: 6, operateur: 7, temps: 8, materiaux: 9, cdePortes: 10, cdeVitrage: 11,
  pdf: 12, demandee: 13, validee: 14, faiteLe: 15, remarque: 16, ref: 17, semaines: 18, nb: 18 };
// Lot 17 — la prévision de charge : sept colonnes de plus (la septième, « Reste à placer », depuis le lot 19), À LA FIN (les 18 premières sont partagées avec le serveur de l'appli).
// L'appli n'écrit que les deux premières (heures de la fiche, quantités) ; les quatre dernières sont écrites par le programme.
// (planning 1.7) 26 = « Précision » : le bâtiment, l'étage, la zone de la fiche de fab, écrit par l'appli à la création de la ligne,
// corrigeable à la main ; montré dans « Désignation » de PRÉVISION ATELIER pour distinguer les séries d'un même chantier.
const SR_P = { heuresFiche: 19, quantites: 20, calcul: 21, heures: 22, jours: 23, places: 24, reste: 25, precision: 26, nb: 26 };
const SR_P_TITRES = ['Heures prévues (fiche de fab)', 'Quantités par Pd, vitrages et oculus (forfait) : « 8x90 + 4x68 + 6v + 2o »', 'Calcul des heures (fiche ou forfait ; vide : automatique)',
  'Heures (prévision, écrit par le programme)', 'Jours (prévision, écrit par le programme)', 'Jours placés (écrit par le programme)',
  'Reste à placer, en jours (écrit par le programme)', 'Précision (bâtiment, étage, zone)'];
const SR_ETATS = { aValider: 'à valider', aPlanifier: 'à planifier', planifiee: 'planifiée', enCours: 'en cours', faite: 'faite', annulee: 'annulée' };
const SR_MASQUER_JOURS = 7;       // une série faite depuis 7 jours : sa ligne est masquée (elle se lit dans SÉRIES FAITES)
const SR_LIGNES_MAX = 5000;       // lignes lues dans SÉRIES, au plus
// RÉGLAGES ATELIER : B2 = l'environnement ; B3 = le lien « Nouvelle série » ; ligne 6 : A, B, C = LE préfixe des séries (« B »),
// son libellé et le dernier numéro donné (écrit par l'appli) ; à partir de la ligne 6 : E et G = les types (type, abréviation pour
// le planning). La colonne F reste vide : elle portait un préfixe par type, il n'y en a plus.
const SR_R = { ligEnv: 2, ligLien: 3, ligServeur: 4, colValeur: 2, ligTitres: 5, lig1: 6, max: 60, colPrefixe: 1, colLibelle: 2, colDernier: 3, colType: 5, colOrdre: 6, colAbrev: 7, colTitre: 10, nbCol: 7, nbLu: 10 };
// (planning 1.11) Colonne F : l'ORDRE du type dans PRÉVISION ATELIER (un nombre ; vide = l'ordre de la liste). Colonne J : le TITRE
// écrit dans la case d'un gars au-dessus des séries de ce type (« Huisseries », « Préparation »…). Vide : srTitreDefaut_.
// (planning 1.11) une série tapée dans PRÉVISION ATELIER attend son numéro : étiquette « ⏳a3f9 » à la place du numéro, référence « PLN-… »
const SR_ATTENTE = '⏳', SR_REF_PLANNING = 'PLN-';
const SR_SERVEUR_MIN = [11, 12];         // la version du serveur de l'appli qui sait lire « Faite le » en 9e colonne
const SR_ESSAI_ONGLET = 'ESSAI (à supprimer)';
const SR_TITRE_DEFAUT = 'Préparation';
const SR_TITRES_PROPRES = ['Huisseries', 'Gaines techniques', 'Vantaux GT'];      // ces types gardent leur nom pour titre
const SR_R_TITRES = { ordre: 'Ordre dans la prévision (1, 2, 3…)', titre: 'Titre écrit dans la semaine' };
const SR_PREFIXE = 'B';           // la seule lettre des numéros de série
// Les types proposés à Franck (08/12/2026), avec leur abréviation pour le planning : il les change lui-même dans RÉGLAGES ATELIER.
const SR_TYPES_DEFAUT = [['Huisseries', 'Huiss.'], ['Mobilier', 'Mob.'], ['Portes intérieures / blocs-portes', 'Portes'],
  ['Portes vitrées', 'P. vitr.'], ['Châssis vitrés', 'Châssis'], ['Gaines techniques', 'Gaines'], ['Ébrasements', 'Ébras.'],
  ['Plinthes', 'Plinthes'], ['Étagères', 'Étag.'], ['Aménagement de placard', 'Placard'], ['Socles', 'Socles'],
  ['Habillages / tablettes', 'Habill.'], ['Trappes', 'Trappes'], ['Menuiseries extérieures', 'Men. ext.'], ['Divers atelier', 'Divers']];
// JUSQU'À LA VERSION 1.5 (planning 1.6 : ces zones sont RETIRÉES par pagNettoyerSemaine_, tout est dans l'onglet PRÉVISION ATELIER).
// Dans un onglet de semaine : J1 = titre, J2:O2 = en-têtes, J3 et N3 = les deux formules « À planifier » (4 colonnes + heures et jours) ;
// Q1, Q2:V2, Q3 = « Séries de la semaine » (6 colonnes) ; W et X = les deux cases de commande (lot 16 C) ; Z à AD = la charge de
// l'atelier (lot 17, écrite par le programme). Les colonnes I, P et Y restent vides. Les lignes 1 à 3 ne sont jamais supprimées.
const SR_S = { colAPlanifier: 10, nbAPlanifier: 6, colSemaine: 17, nbSemaine: 6, colCharge: 26, nbCharge: 5, ligTitre: 1, ligEntetes: 2, ligFormule: 3, lignesMiseEnForme: 300 };
const SR_ADRESSES = { PRODUCTION: 'https://chantiersloue.github.io/chantier-pro/', TEST: 'https://loue-essai.github.io/chantier-pro/' };
const SR_GRIS = '#9E9E9E', SR_FOND_ALERTE = '#F8D7DA';

// ══════════════════════════════════════════════════════════
// LES RÈGLES (aucun service de Google)
// ══════════════════════════════════════════════════════════
// Les types (lignes [type, abréviation, ordre, titre]) : un type écrit deux fois ne compte qu'une fois
function srTypes_(lignes) {
  const vus = {}, liste = [];
  (lignes || []).forEach(l => {
    const type = plTexte_(l[0]);
    if (!type || vus[plNorm_(type)]) return;
    vus[plNorm_(type)] = true;
    const ordre = /^\d{1,4}([.,]\d+)?$/.test(plTexte_(l[2])) ? Number(plTexte_(l[2]).replace(',', '.')) : null;
    liste.push({ type: type, abrev: plTexte_(l[1]), ordre: ordre, titre: plTexte_(l[3]), rang: liste.length });
  });
  return liste;
}
// (planning 1.11) LE TITRE écrit dans la case d'un gars au-dessus d'une série de ce type : celui de RÉGLAGES ATELIER (colonne J) ;
// sinon le type lui-même pour Huisseries, Gaines techniques et Vantaux GT, et « Préparation » pour tous les autres.
function srTitreDefaut_(type) {
  const propre = SR_TITRES_PROPRES.filter(x => plNorm_(x) === plNorm_(type))[0];
  return propre || SR_TITRE_DEFAUT;
}
function srTitre_(type, types) {
  const t = (types || []).filter(x => plNorm_(x.type) === plNorm_(type))[0];
  return t && t.titre ? t.titre : srTitreDefaut_(type);
}
// Tous les titres que le programme peut écrire (sans doublon) : ceux des types, et les titres par défaut
function srTitres_(types) {
  const vus = {}, liste = [];
  (types || []).map(x => srTitre_(x.type, types)).concat(SR_TITRES_PROPRES).concat([SR_TITRE_DEFAUT]).forEach(x => { if (x && !vus[plNorm_(x)]) { vus[plNorm_(x)] = true; liste.push(x); } });
  return liste;
}
// Le rang d'un type dans PRÉVISION ATELIER : son ordre (colonne F) s'il est écrit, sinon sa place dans la liste, après les types
// qui ont un ordre ; un type qui n'est pas dans la liste : tout en bas.
function srRangType_(type, types) {
  const t = (types || []).filter(x => plNorm_(x.type) === plNorm_(type))[0];
  if (!t) return 20000;
  return t.ordre !== null && t.ordre !== undefined ? t.ordre : 10000 + (t.rang || 0);
}
// « B0012 » (au moins 4 chiffres ; au-delà de 9999, le numéro s'allonge : B10000)
function srNumero_(rang) { const n = String(rang); return SR_PREFIXE + (n.length < 4 ? '0000'.slice(n.length) + n : n); }
// Le numéro de série écrit EN TÊTE d'un texte (« b12 », « B12 », « B0012 », « b-12 », suivi ou non d'autre chose) : { numero, reste },
// ou null. Collé seulement : « B 12 étagères » n'est pas un numéro. Une autre lettre que B n'en est pas un non plus.
const SR_NUMERO_RE = new RegExp('^' + SR_PREFIXE + '-?0*(\\d{1,6})(?![0-9A-Za-zÀ-ÿ])\\s*(.*)$', 'i');
function srLireNumero_(texte) {
  const m = SR_NUMERO_RE.exec(plTexte_(texte));
  if (!m || Number(m[1]) < 1) return null;
  return { numero: srNumero_(Number(m[1])), reste: plTexte_(m[2]) };
}
// (planning 1.12) L'ÉTIQUETTE D'UNE SÉRIE TAPÉE DANS LE PLANNING : « ⏳ » et quatre caractères (0-9, a-f), par exemple « ⏳a3f9 ». Elle
// vient TOUJOURS de la référence de la ligne (« PLN-a3f9… ») : elle se retrouve donc même quand la case « N° » a reçu le numéro, ou
// a été retouchée à la main. Elle sert de numéro provisoire : une série peut être placée avant d'avoir son numéro.
const SR_ETIQUETTE_RE = new RegExp('^' + SR_ATTENTE + '[0-9a-f]{4}$'), SR_ETIQUETTE_TETE_RE = new RegExp('^' + SR_ATTENTE + '[0-9a-f]{4}(?![0-9A-Za-zÀ-ÿ])');
function srLireAttente_(texte) { const t = plTexte_(texte); return SR_ETIQUETTE_RE.test(t) ? t : ''; }
// (planning 1.17, demande de Franck du 15/12/2026) UNE SÉRIE PRÉVUE : notée dans le planning SANS demander de numéro. Sa case « N° »
// porte « prévue a3f9 » (au lieu de « ⏳a3f9 ») : le serveur de l'appli ne numérote que les « ⏳ », il ne la touche donc jamais. Son
// étiquette reste celle de sa référence (« ⏳a3f9 ») : ses jours placés sont gardés sous cette étiquette, comme ceux d'une « ⏳ », et ne
// bougent pas quand elle est lancée (« ok » : sa case « N° » devient « ⏳a3f9 », puis le serveur lui donne son numéro).
const SR_PREVUE = 'prévue', SR_PREVUE_RE = /^pr[ée]vue\s+([0-9a-f]{4})$/i;
function srEstPrevue_(texte) { return SR_PREVUE_RE.test(plTexte_(texte)); }
function srTextePrevue_(etiquette) { return SR_PREVUE + ' ' + plTexte_(etiquette).slice(SR_ATTENTE.length); }
// L'étiquette que montre une case « N° » (de SÉRIES ou de la grille) : « ⏳a3f9 » → « ⏳a3f9 » ; « prévue a3f9 » → « ⏳a3f9 » ; sinon ''
function srEtiquetteDeNumero_(texte) {
  const t = plTexte_(texte), m = SR_PREVUE_RE.exec(t);
  return m ? srLireAttente_(SR_ATTENTE + m[1].toLowerCase()) : srLireAttente_(t);
}
// (planning 1.13) Sa ligne dans une case de semaine, tant qu'elle attend son numéro : « ⏳a3f9 LES LILAS — Bât. A »
function srTexteAttente_(serie) {
  const d = plTexte_(serie.precision).replace(/\s+/g, ' ');
  return (plTexte_(serie.numero) + ' ' + plTexte_(serie.chantier).replace(/\s+/g, ' ').slice(0, 30) + (d ? ' — ' + d.slice(0, 40) : '')).trim();
}
function srEtiquetteDeRef_(ref) {
  const t = plTexte_(ref);
  if (t.indexOf(SR_REF_PLANNING) !== 0) return '';
  return srLireAttente_(SR_ATTENTE + t.slice(SR_REF_PLANNING.length).replace(/-/g, '').slice(0, 4).toLowerCase());
}
// Les étiquettes du registre : { '⏳a3f9': { numero, attente, ouverte, ligne } }.
//   numero  = le numéro de la série si elle l'a reçu (« B0015 »), sinon l'étiquette elle-même ;
//   attente = vrai tant que le numéro n'est pas arrivé ; ouverte = ni faite, ni annulée.
// La même référence sur deux lignes (une ligne recopiée à la main) : la ligne OUVERTE l'emporte, puis la ligne NUMÉROTÉE, puis la
// première (relecture du 12/12 : un original annulé ne doit pas emporter les jours de sa copie qui attend encore).
// x.doubles : le nombre de lignes qui portent cette référence (plus d'une : « Vérifier l'atelier » le dit).
function srEtiquettes_(lignes) {
  const o = {}, fermes = [plNorm_(SR_ETATS.faite), plNorm_(SR_ETATS.annulee)];
  (lignes || []).forEach((r, i) => {
    const etq = srEtiquetteDeRef_(r[SR_C.ref - 1]);
    if (!etq) return;
    const lu = srLireNumero_(r[SR_C.numero - 1]), numerotee = !!lu && !lu.reste;
    const prevue = !numerotee && srEstPrevue_(r[SR_C.numero - 1]);      // (planning 1.17) une série prévue : lue comme une « ⏳ »
    if (!numerotee && !prevue && plTexte_(r[SR_C.numero - 1]).indexOf(SR_ATTENTE) !== 0) return;      // ni numéro, ni étiquette : la ligne n'est pas lue
    const x = { numero: numerotee ? lu.numero : etq, attente: !numerotee, prevue: prevue, ouverte: fermes.indexOf(plNorm_(r[SR_C.etat - 1])) < 0, ligne: i + 2, doubles: 1 };
    const rang = y => (y.ouverte ? 2 : 0) + (y.attente ? 0 : 1);
    if (!o[etq]) o[etq] = x;
    else { x.doubles = o[etq].doubles + 1; if (rang(x) > rang(o[etq])) o[etq] = x; else o[etq].doubles = x.doubles; }
  });
  return o;
}
// La série du registre écrite en tête d'une ligne de tâche, ou null. registre = { 'B0012': { numero, chantier, type } }
// (planning 1.12) … ou désignée par son étiquette « ⏳a3f9 » (un placement gardé avant le numéro) : la fiche rendue porte le numéro
// de la série s'il est arrivé, sinon l'étiquette.
function srSerieDe_(ligne, registre) {
  const lu = srLireNumero_(ligne);
  if (lu) return registre && registre[lu.numero] ? registre[lu.numero] : null;
  const m = registre ? SR_ETIQUETTE_TETE_RE.exec(plTexte_(ligne)) : null;
  return m && registre[m[0]] ? registre[m[0]] : null;
}
// L'abréviation d'un type pour le planning : celle de RÉGLAGES ATELIER, sinon le type lui-même, coupé
function srAbrev_(type, types) {
  const t = (types || []).filter(x => plNorm_(x.type) === plNorm_(type))[0];
  if (t && t.abrev) return t.abrev;
  const texte = plTexte_(type);
  return texte.length > 9 ? texte.slice(0, 8) + '.' : texte;
}
// Le texte COURT d'une série dans une case : « B0012 Huiss. 901 » (le numéro du chantier s'il est dans la liste du planning,
// sinon le début de son nom). Court, pour ne pas faire rétrécir l'affiche A3.
function srTexteCase_(serie, types, index) {
  const nom = plNorm_(serie.chantier);
  let chantier = '';
  if (nom && index && index.parNumero) Object.keys(index.parNumero).forEach(k => { const c = index.parNumero[k]; if (!chantier && !c.double && plNorm_(c.nom) === nom) chantier = c.numero; });
  if (!chantier) chantier = plTexte_(serie.chantier).slice(0, 14);
  return [serie.numero, srAbrev_(serie.type, types), chantier].filter(Boolean).join(' ');
}
// Une case d'atelier après la frappe : une ligne qui est SEULEMENT un numéro du registre (« b12 ») devient son texte court ;
// tout le reste est gardé tel quel (une ligne « B12 finir les bâtis » reste comme elle est : elle compte quand même).
function srCompleterAtelier_(valeur, registre, types, index) {
  return plMorceaux_(valeur).map(l => {
    const lu = srLireNumero_(l);
    return lu && !lu.reste && registre && registre[lu.numero] ? srTexteCase_(registre[lu.numero], types, index) : l;
  }).join('\n');
}
// Où sont placées les séries : semaines = [{ lundi, atelier: [{ nom, jours[5] }] }] → { 'B0012': [{ jour, nom }] }, triés par jour
function srPlacements_(semaines, registre) {
  const p = {};
  (semaines || []).forEach(s => (s.atelier || []).forEach(g => (g.jours || []).forEach((valeur, i) => {
    const vus = {};
    plMorceaux_(valeur).forEach(l => {
      const serie = srSerieDe_(l, registre);
      if (!serie || vus[serie.numero]) return;
      vus[serie.numero] = true;
      (p[serie.numero] = p[serie.numero] || []).push({ jour: plDecaler_(s.lundi, i), nom: plTexte_(g.nom) });
    });
  })));
  Object.keys(p).forEach(k => p[k].sort((a, b) => (a.jour < b.jour ? -1 : a.jour > b.jour ? 1 : plNorm_(a.nom).localeCompare(plNorm_(b.nom)))));
  return p;
}
// « Thomas R. : lun. 23/11, mar. 24/11 ; Paul M. : mer. 25/11 »
function srPrevu_(placements) {
  const parNom = {}, ordre = [];
  (placements || []).forEach(x => { if (!parNom[x.nom]) { parNom[x.nom] = []; ordre.push(x.nom); } parNom[x.nom].push(x.jour); });
  const jour = iso => PL_JOURS[(plDate_(iso).getUTCDay() + 6) % 7].slice(0, 3).toLowerCase() + '. ' + plJjmm_(iso);
  return ordre.map(n => (n || '?') + ' : ' + parNom[n].map(jour).join(', ')).join(' ; ');
}
// Un jour lu dans une cellule (une date, « 23/11/2026 » ou « 2026-11-23 ») → « 2026-11-23 » ; '' sinon
function srIso_(v) {
  if (v instanceof Date || (v && typeof v.getFullYear === 'function')) return isNaN(v.getTime()) ? '' : v.getFullYear() + '-' + plDeux_(v.getMonth() + 1) + '-' + plDeux_(v.getDate());
  const t = plTexte_(v), m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t);
  const iso = m ? m[3] + '-' + plDeux_(Number(m[2])) + '-' + plDeux_(Number(m[1])) : t.slice(0, 10);
  return plEstIso_(iso) ? iso : '';
}
// Les semaines d'une ligne (« |2026-S48|2026-S49| ») → ['2026-S48', '2026-S49']
function srCodes_(texte) { return plTexte_(texte).split('|').map(plTexte_).filter(c => /^\d{4}-S\d{2}$/.test(c)); }
// LE CALCUL DES ÉTATS (le seul). lignes = les lignes de SÉRIES (sans les titres, 18 colonnes) ; placements = srPlacements_ ;
// aujourdhui = « AAAA-MM-JJ » ; premiereSemaine = le code de la plus ancienne semaine relue (les semaines d'avant sont gardées telles quelles).
// Rend { ecritures: [{ ligne (numéro dans l'onglet), col, valeur }], remarques: [texte], masquer: [numéros de ligne] }.
//   numéro dans une case d'aujourd'hui ou d'un jour passé → « en cours » (jamais de retour en arrière) ;
//   numéro dans une case d'un jour à venir → « planifiée » ; dans aucune case, jamais commencée → « à planifier » ;
//   « faite » et « annulée » (choisies par Franck), « à valider » (écrit par l'appli) : jamais touchées ; « faite » reçoit sa date.
//   PLANNING 1.9 : « Faite le » REMPLI (une date) sur une série ouverte → elle passe « faite » : c'est le geste du chef d'atelier.
function srCalculer_(lignes, placements, aujourdhui, premiereSemaine, sansFaiteLe) {
  const ecritures = [], remarques = [], masquer = [], vus = {};
  const limite = plDecaler_(aujourdhui, -SR_MASQUER_JOURS);
  (lignes || []).forEach((r, i) => {
    const ligne = i + 2, cel = c => r[c - 1];
    const ecrire = (col, valeur) => { if (plTexte_(cel(col)) !== plTexte_(valeur)) ecritures.push({ ligne: ligne, col: col, valeur: valeur }); };
    const etat = plNorm_(cel(SR_C.etat)), est = e => etat === plNorm_(e);
    const lu = srLireNumero_(cel(SR_C.numero));
    if (!r.some(x => plTexte_(x) !== '')) return;
    if (!lu || lu.reste) {
      // (planning 1.11) une série tapée dans PRÉVISION ATELIER, qui attend son numéro : ce n'est pas une faute
      if ((plTexte_(cel(SR_C.numero)).indexOf(SR_ATTENTE) === 0 || srEstPrevue_(cel(SR_C.numero))) && plTexte_(cel(SR_C.ref)).indexOf(SR_REF_PLANNING) === 0) return;      // (1.17 : ou prévue)
      if (plTexte_(cel(SR_C.numero))) remarques.push('SÉRIES, ligne ' + ligne + ' : « ' + plTexte_(cel(SR_C.numero)).slice(0, 20) + ' » n’est pas un numéro de série.');
      else if (etat && !est(SR_ETATS.aValider) && !est(SR_ETATS.annulee)) remarques.push('SÉRIES, ligne ' + ligne + ' : état « ' + plTexte_(cel(SR_C.etat)) + ' » sans numéro. Seule l’appli donne un numéro (écran « Nouvelle série »).');
      return;
    }
    if (vus[lu.numero]) remarques.push('SÉRIES : le numéro ' + lu.numero + ' est écrit deux fois (lignes ' + vus[lu.numero] + ' et ' + ligne + ').');
    else vus[lu.numero] = ligne;
    if (est(SR_ETATS.faite)) {
      const le = srIso_(cel(SR_C.faiteLe));
      if (!le) ecritures.push({ ligne: ligne, col: SR_C.faiteLe, valeur: aujourdhui, date: true });
      else if (le <= limite) masquer.push(ligne);
      return;
    }
    if (est(SR_ETATS.annulee) || est(SR_ETATS.aValider)) return;
    // planning 1.9 : la date « Faite le » fait foi. Un texte qui n'est pas une date ne ferme rien : il est signalé.
    const faiteLe = srIso_(cel(SR_C.faiteLe));
    // sansFaiteLe : l'onglet n'a pas encore ses colonnes du planning 1.9 (« Vérifier l'atelier » pas encore lancé) : rien n'est fermé ainsi.
    if (faiteLe && !sansFaiteLe) {
      ecrire(SR_C.etat, SR_ETATS.faite);
      remarques.push('SÉRIES, ' + lu.numero + ' : passée à « faite » parce que « Faite le » est rempli (' + faiteLe.slice(8, 10) + '/' + faiteLe.slice(5, 7) + '/' + faiteLe.slice(0, 4)
        + '). Si elle n’est pas finie, efface cette date.');
      if (faiteLe <= limite) masquer.push(ligne);
      return;
    }
    if (!faiteLe && plTexte_(cel(SR_C.faiteLe))) remarques.push('SÉRIES, ligne ' + ligne + ' (' + lu.numero + ') : « Faite le » n’est pas une date lisible (attendu : 08/12/2026). La série reste ouverte.');
    const p = (placements && placements[lu.numero]) || [];
    const commencee = est(SR_ETATS.enCours) || p.some(x => x.jour <= aujourdhui);
    const nouvel = commencee ? SR_ETATS.enCours : (p.length ? SR_ETATS.planifiee : SR_ETATS.aPlanifier);
    ecrire(SR_C.etat, nouvel);
    const anciennes = srCodes_(cel(SR_C.semaines)).filter(c => premiereSemaine && c < premiereSemaine);
    const codes = anciennes.concat(p.map(x => plNomOnglet_(plLundi_(x.jour)))).filter((c, k, t) => t.indexOf(c) === k).sort();
    ecrire(SR_C.semaines, codes.length ? '|' + codes.join('|') + '|' : '');
    // « Prévu » : ce qui est placé dans les semaines relues ; une série commencée dont il ne reste rien à venir garde son dernier texte
    if (p.length) ecrire(SR_C.prevu, srPrevu_(p));
    else if (!commencee) ecrire(SR_C.prevu, '');
  });
  return { ecritures: ecritures, remarques: remarques, masquer: masquer };
}
// La formule de l'onglet SÉRIES FAITES. Écrite avec « ; » (Sheet en français) ; srgFormule_ la repose avec « , » si le Sheet est
// réglé sur une langue qui le demande. (Jusqu'à la version 1.5, cette fonction donnait aussi les formules des zones à droite
// des semaines ; le paramètre est gardé pour les appels existants.)
function srFormules_(nomOnglet) {
  const s = "'" + SR_ONGLETS.series + "'!", col = n => String.fromCharCode(64 + n), plage = (a, b) => s + col(a) + '2:' + col(b);
  return {
    faites: '=IFERROR(FILTER(' + plage(SR_C.numero, SR_C.remarque) + ';' + plage(SR_C.etat, SR_C.etat) + '="' + SR_ETATS.faite + '";'
      + plage(SR_C.faiteLe, SR_C.faiteLe) + '<>"";' + plage(SR_C.faiteLe, SR_C.faiteLe) + '<=TODAY()-' + SR_MASQUER_JOURS + ');"(aucune série faite depuis plus de ' + SR_MASQUER_JOURS + ' jours)")',
  };
}
// Les groupes de lignes qui se suivent : [4, 5, 6, 9] → [[4, 3], [9, 1]] (première ligne, nombre)
function srGroupes_(lignes) {
  const g = [];
  (lignes || []).slice().sort((a, b) => a - b).forEach(l => { const d = g[g.length - 1]; if (d && d[0] + d[1] === l) d[1]++; else g.push([l, 1]); });
  return g;
}

// ══════════════════════════════════════════════════════════
// LES GESTES SUR LE SHEET (ss = le classeur « Planning Loué »)
// ══════════════════════════════════════════════════════════
// Les séries OUVERTES du registre (ni faites, ni annulées) : { 'B0012': true }. À la frappe, seul un numéro ouvert est lu comme
// une série (plSerieConnue_) : « B2 » redevient un simple texte dès que la série B0002 est finie.
function srOuvertes_(lignes) {
  const o = {}, fermes = [plNorm_(SR_ETATS.faite), plNorm_(SR_ETATS.annulee)];
  (lignes || []).forEach(r => { const lu = srLireNumero_(r[SR_C.numero - 1]); if (lu && !lu.reste && fermes.indexOf(plNorm_(r[SR_C.etat - 1])) < 0) o[lu.numero] = true; });
  // (planning 1.12) … et les étiquettes des séries tapées dans le planning : celle qui attend son numéro, comme celle qui l'a reçu
  const etq = srEtiquettes_(lignes);
  Object.keys(etq).forEach(e => { if (etq[e].ouverte) o[e] = true; });
  return o;
}
// ══════════════════════════════════════════════════════════
// (planning 1.11) LA PLACE DE « Faite le » DANS SÉRIES : la 15e colonne (jusqu'au planning 1.10), ou la 9e, juste avant les cases
// de commande, échangée avec l'ancienne colonne « Matériaux » (qui ne sert plus, cachée). UNE SEULE FONCTION le sait :
// srDisposer_ lit la ligne des titres et règle SR_C.faiteLe et SR_C.materiaux ; tout le reste du programme passe par SR_C.
// Elle est appelée par toute lecture du registre (srgRegistre_), et en tête des traitements qui n'en font pas.
// ══════════════════════════════════════════════════════════
// (relecture du 11/12/2026) Les colonnes 9 à 15 ne sont sûres que dans deux ordres : l'ancien (« Matériaux » en 9, « Faite le »
// en 15) et le nouveau (l'inverse). Un déplacement arrêté en route (« moitie » : le premier des deux déplacements fait, pas le
// second) décale d'un cran les colonnes 10 à 15 : SR_DISPO.bloque passe à vrai, srgRegistre_ rend null (comme si les séries
// n'étaient pas installées : rien n'est lu ni écrit), et « Vérifier l'atelier » finit le déplacement.
const SR_DISPO = { bloque: false };
const SR_RESTER = 'Laisser « Faite le » en 15e colonne (efface cette case pour la redéplacer)';
function srEtatColonnes_(titres) {
  const cle = i => plNorm_((titres || [])[i - 1]), f = i => cle(i).indexOf('faite le') === 0, m = i => cle(i).indexOf('materiaux') === 0;
  if (f(9) && m(15)) return 'neuve';
  if (f(15) && m(9)) return 'ancienne';
  if ((f(9) && m(10)) || (m(9) && f(10))) return 'moitie';
  // ni l'un ni l'autre : un onglet qui porte ces deux titres ailleurs entre la 9e et la 16e colonne est dans un ordre inconnu
  let aF = false, aM = false;
  for (let i = 9; i <= 16; i++) { if (f(i)) aF = true; if (m(i)) aM = true; }
  return aF && aM ? 'inconnu' : 'autre';
}
function srDisposer_(titres) {
  const etat = srEtatColonnes_(titres), neuve = etat === 'ancienne' ? false : plNorm_((titres || [])[8]).indexOf('faite le') === 0;
  SR_DISPO.bloque = etat === 'moitie' || etat === 'inconnu';
  SR_C.faiteLe = neuve ? 9 : 15; SR_C.materiaux = neuve ? 15 : 9;
  return neuve;
}
// Après un échange : « Faite le » est montrée, « Matériaux » cachée (dit en clair : rien ne garantit que l'état « caché » suive la
// colonne), et l'onglet des séries faites, qui montre les mêmes colonnes, reprend ses titres et le format de la date.
function srgApresEchange_(ss, sh) {
  try { sh.showColumns(SR_C.faiteLe); sh.hideColumns(SR_C.materiaux); } catch (err) { console.error('séries, colonnes cachées :', err && err.message); }
  try {
    const fa = ss.getSheetByName(SR_ONGLETS.faites);
    if (fa) {
      fa.getRange(1, 1, 1, SR_C.remarque).setValues([srEntetes_().slice(0, SR_C.remarque)]);
      const nb = Math.max(1, fa.getMaxRows() - 1);
      fa.getRange(2, SR_C.materiaux, nb, 1).setNumberFormat('@');
      fa.getRange(2, SR_C.faiteLe, nb, 1).setNumberFormat('dd/MM/yyyy');
    }
  } catch (err) { console.error('séries faites, titres :', err && err.message); }
}
function srgDisposition_(ss) {
  const sh = ss.getSheetByName(SR_ONGLETS.series);
  if (!sh || sh.getLastRow() < 1) return srDisposer_([]);
  return srDisposer_(sh.getRange(1, 1, 1, 15).getValues()[0]);
}
function srColFaite_() { return SR_C.faiteLe; }
// Les colonnes à remplir à la main (fond blanc), et les titres, dans la disposition du moment
function srBlanches_() { return SR_BLANCHES.map(c => (c === 15 ? SR_C.faiteLe : c)); }
function srEntetes_(base) { const t = (base || SR_TITRES).slice(); if (SR_C.faiteLe === 9) { const x = t[8]; t[8] = t[14]; t[14] = x; } return t; }
// La version du serveur de l'appli, signée par lui dans RÉGLAGES ATELIER (case B4) : suffit-elle ? (11.12 ou plus)
function srVersionSuffit_(texte) {
  const m = /^v?(\d+)\.(\d+)/.exec(plTexte_(texte));
  return !!m && (Number(m[1]) > SR_SERVEUR_MIN[0] || (Number(m[1]) === SR_SERVEUR_MIN[0] && Number(m[2]) >= SR_SERVEUR_MIN[1]));
}
// Le déplacement d'une colonne fait-il bien ce que le programme croit ? Essayé sur un onglet de brouillon (créé puis supprimé),
// jamais sur des données : la 15e colonne avant la 9e, puis la 10e derrière la 15e.
function srgEssaiDeplacement_(ss) {
  let t = ss.getSheetByName(SR_ESSAI_ONGLET);
  if (t) ss.deleteSheet(t);
  t = ss.insertSheet(SR_ESSAI_ONGLET, ss.getSheets().length);
  try {
    const n = 18, avant = []; for (let i = 1; i <= n; i++) avant.push(i);
    t.getRange(1, 1, 1, n).setValues([avant]);
    t.moveColumns(t.getRange(1, 15, 1, 1), 9);
    t.moveColumns(t.getRange(1, 10, 1, 1), 16);
    SpreadsheetApp.flush();
    const lu = t.getRange(1, 1, 1, n).getValues()[0].map(Number);
    return JSON.stringify(lu) === JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8, 15, 10, 11, 12, 13, 14, 9, 16, 17, 18]);
  } finally { try { ss.deleteSheet(t); } catch (err) { console.error('onglet d’essai :', err && err.message); } }
}
// L'ÉCHANGE des colonnes 9 et 15 de SÉRIES, par deux déplacements de colonne entière (jamais par recopie : les valeurs, les formats,
// les cases à cocher et les formules des autres onglets suivent). sens : 'aller' (« Faite le » en 9e) ou 'retour' (comme avant).
// Avant : le déplacement est essayé sur un brouillon, puis l'onglet est copié (copie cachée, jamais supprimée par le programme).
// Après : les titres sont relus ; s'ils ne sont pas où ils doivent être, c'est dit, avec le nom de la copie.
// Rend { fait, deja, attend, texte }. L'appelant tient le verrou du document.
function srgEchanger_(ss, aujourdhui, sens) {
  const sh = ss.getSheetByName(SR_ONGLETS.series);
  if (!sh) return { fait: false, texte: '' };
  const aller = sens !== 'retour', large = SR_C.nb;
  let titres = sh.getRange(1, 1, 1, large).getValues()[0], neuve = srDisposer_(titres);
  const stop = '⚠⚠ Onglet ' + SR_ONGLETS.series + ' : le déplacement de « Faite le » s’est arrêté en route, ses colonnes ne sont pas dans un ordre connu. Le programme ne lit plus et n’écrit plus cet onglet '
    + 'tant que ce n’est pas réparé. Relance « Vérifier l’atelier » ; si ce message revient, NE TOUCHE À RIEN dans ' + SR_ONGLETS.series + ' et dis-le à Claude (l’onglet d’avant est entier dans la copie cachée « ' + SR_ONGLETS.series + ' copie … »).';
  if (srEtatColonnes_(titres) === 'moitie') {
    // un échange arrêté après le premier déplacement : le second seul reste à faire (la 10e colonne passe derrière la 15e)
    try { sh.moveColumns(sh.getRange(1, 10, 1, 1), 16); SpreadsheetApp.flush(); } catch (err) { console.error('fin du déplacement :', err && err.message); }
    titres = sh.getRange(1, 1, 1, large).getValues()[0]; neuve = srDisposer_(titres);
    if (SR_DISPO.bloque) return { fait: false, texte: stop };
    srgApresEchange_(ss, sh);
    return { fait: true, texte: '✅ Onglet ' + SR_ONGLETS.series + ' : le déplacement de « Faite le », resté à moitié fait, est terminé : elle est en ' + (neuve ? '9e' : '15e') + ' colonne.' };
  }
  if (SR_DISPO.bloque) return { fait: false, texte: stop };
  if (neuve === aller) return { fait: false, deja: true, texte: '' };
  const cle = i => plNorm_(titres[i - 1]);
  const enPlace = aller ? (cle(15).indexOf('faite le') === 0 && cle(9).indexOf('materiaux') === 0) : (cle(9).indexOf('faite le') === 0 && cle(15).indexOf('materiaux') === 0);
  if (!enPlace) return { fait: false, texte: '⚠ Onglet ' + SR_ONGLETS.series + ' : les colonnes 9 et 15 ne portent pas les titres attendus (« Matériaux… » et « Faite le ») : « Faite le » n’est pas déplacée.' };
  if (sh.getMaxColumns() < 16) return { fait: false, texte: '⚠ Onglet ' + SR_ONGLETS.series + ' : il n’a pas assez de colonnes, « Faite le » n’est pas déplacée.' };
  if (aller) {
    // le serveur de l'appli et le programme de publication doivent déjà savoir lire les deux dispositions
    const re = ss.getSheetByName(SR_ONGLETS.reglages), serveur = re ? plTexte_(re.getRange(SR_R.ligServeur, SR_R.colValeur).getValue()) : '';
    // (relecture du 11/12/2026) après un retour arrière, l'échange n'est pas refait tout seul : la marque posée en C4 le retient
    if (re && plTexte_(re.getRange(SR_R.ligServeur, SR_R.colValeur + 1).getValue())) return { fait: false, attend: true, texte: '• « Faite le » reste en 15e colonne de ' + SR_ONGLETS.series
      + ' : tu l’y as remise (retour arrière). Pour la redéplacer : efface la case C' + SR_R.ligServeur + ' de ' + SR_ONGLETS.reglages + ', puis relance « Vérifier l’atelier ».' };
    if (!srVersionSuffit_(serveur)) return { fait: false, attend: true, texte: '• « Faite le » reste en 15e colonne de ' + SR_ONGLETS.series + ' pour l’instant : le serveur de l’appli n’a pas encore signé sa version '
      + SR_SERVEUR_MIN.join('.') + ' (ou plus) dans ' + SR_ONGLETS.reglages + ' (case B' + SR_R.ligServeur + (serveur ? ' : « ' + serveur.slice(0, 20) + ' »' : ' : vide') + '). Il la signe à son passage des 10 minutes, une fois le nouveau serveur envoyé. '
      + 'Relance « Vérifier l’atelier » ensuite : la colonne sera déplacée juste avant les cases de commande.' };
    const pub = typeof pagVersionPublication_ === 'function' ? pagVersionPublication_(ss) : '';
    if (pub) return { fait: false, attend: true, texte: '• « Faite le » reste en 15e colonne de ' + SR_ONGLETS.series + ' pour l’instant : le programme de publication doit d’abord être en « ' + PL_VERSION + ' » (voir la ligne sur la publication).' };
  }
  let essai = false;
  try { essai = srgEssaiDeplacement_(ss); } catch (err) { console.error('essai du déplacement :', err && err.message); essai = false; }
  if (!essai) return { fait: false, texte: '⚠ « Faite le » n’est pas déplacée dans ' + SR_ONGLETS.series + ' : l’essai du déplacement d’une colonne (fait sur un onglet de brouillon, pas sur tes données) n’a pas donné '
    + 'le résultat attendu. Rien n’est changé. Dis-le à Claude.' };
  // la copie de sauvegarde
  let nom = '', k = 1;
  do { nom = SR_ONGLETS.series + ' copie ' + aujourdhui + (k > 1 ? ' n°' + k : ''); k++; } while (ss.getSheetByName(nom) && k < 30);
  const copie = sh.copyTo(ss);
  copie.setName(nom);
  try { copie.hideSheet(); } catch (err) { console.error('copie de SÉRIES :', err && err.message); }
  sh.moveColumns(sh.getRange(1, 15, 1, 1), 9);       // la 15e passe devant la 9e : 9 → 10, 10 → 11 … 14 → 15
  // le second déplacement ne doit pas manquer : entre les deux, les colonnes 10 à 15 sont décalées d'un cran. Deux essais.
  let second = false;
  for (let essai2 = 0; essai2 < 2 && !second; essai2++) {
    try { sh.moveColumns(sh.getRange(1, 10, 1, 1), 16); second = true; }      // l'ancienne 9e (maintenant 10e) passe derrière la 15e
    catch (err) { console.error('second déplacement de colonne :', err && err.message); }
  }
  SpreadsheetApp.flush();
  const relus = sh.getRange(1, 1, 1, large).getValues()[0];
  const attendu = titres.slice(); attendu[8] = titres[14]; attendu[14] = titres[8];
  srDisposer_(relus);
  if (JSON.stringify(relus.map(plTexte_)) !== JSON.stringify(attendu.map(plTexte_))) {
    SR_DISPO.bloque = true;
    return { fait: false, texte: '⚠⚠ Onglet ' + SR_ONGLETS.series + ' : après le déplacement de « Faite le », les titres ne sont pas où ils devraient être. Relance « Vérifier l’atelier » (il finit un déplacement arrêté en route) ; '
      + 'si ce message revient, NE TOUCHE À RIEN dans cet onglet et dis-le à Claude : l’onglet d’avant est gardé en entier dans la copie cachée « ' + nom + ' ».' };
  }
  srgApresEchange_(ss, sh);
  // un retour arrière tient : la marque posée dans RÉGLAGES ATELIER retient « Vérifier l'atelier » de refaire l'échange
  if (!aller) { try { const re2 = ss.getSheetByName(SR_ONGLETS.reglages); if (re2) re2.getRange(SR_R.ligServeur, SR_R.colValeur + 1).setValue(SR_RESTER); } catch (err) { console.error('marque du retour arrière :', err && err.message); } }
  return { fait: true, copie: nom, texte: aller
    ? '✅ Onglet ' + SR_ONGLETS.series + ' : « Faite le » est maintenant juste avant les cases de commande (9e colonne). L’onglet d’avant est gardé dans la copie cachée « ' + nom + ' » (à supprimer quand tu veux).'
    : '✅ Onglet ' + SR_ONGLETS.series + ' : « Faite le » est revenue à sa place d’avant (15e colonne). L’onglet d’avant est gardé dans la copie cachée « ' + nom + ' ». '
      + 'Elle y restera : « Vérifier l’atelier » ne la redéplacera que si tu effaces la case C' + SR_R.ligServeur + ' de ' + SR_ONGLETS.reglages + '.' };
}
// Le registre : null si l'onglet SÉRIES n'existe pas (lot pas installé : rien ne change dans le planning)
function srgRegistre_(ss) {
  const sh = ss.getSheetByName(SR_ONGLETS.series);
  if (!sh) return null;
  // (planning 1.9, mesure du 10/12/2026) UNE SEULE LECTURE : les titres et les lignes ensemble. Avant : sept allers-retours avec
  // Google par lecture du registre, et il est relu trois ou quatre fois par frappe dans PRÉVISION ATELIER.
  // lot 17 : les colonnes de la prévision sont lues avec les autres (un onglet plus étroit : ses lignes sont complétées par des vides)
  const tout = sh.getDataRange().getValues(), titres = tout[0] || [];
  srDisposer_(titres);      // (planning 1.11) « Faite le » en 9e ou en 15e colonne : SR_C le sait pour toute la suite
  if (SR_DISPO.bloque) return null;      // colonnes dans un ordre inconnu (déplacement arrêté en route) : rien n'est lu ni écrit
  const lignes = tout.slice(1, 1 + SR_LIGNES_MAX).map(r => { const l = r.slice(0, SR_X.nb); while (l.length < SR_X.nb) l.push(''); return l; });
  // planning 1.7 : la 26e colonne n'est la « Précision » que si elle en porte le titre (une autre colonne à cette place n'est jamais montrée)
  const aPrecision = plNorm_(titres[SR_P.precision - 1]).indexOf('precision') === 0;
  if (!aPrecision) lignes.forEach(r => { r[SR_P.precision - 1] = ''; });
  // planning 1.9 : les quatre colonnes de droite ne sont lues que si elles portent leurs titres
  const aSuivi = SR_X_TITRES.every((x, i) => plTexte_(titres[SR_X.suiviPortes - 1 + i]) === x);
  if (!aSuivi) lignes.forEach(r => { for (let k = SR_X.suiviPortes; k <= SR_X.nb; k++) r[k - 1] = ''; });
  // (planning 1.15) la quantité tapée : à part (les lignes gardent leurs 30 colonnes), dans le même ordre que les lignes
  const aQte = aSuivi && plTexte_(titres[SR_Q.qte - 1]) === SR_Q_TITRE, aHeures = aQte && plTexte_(titres[SR_Q.heures - 1]) === SR_Q_TITRE_HEURES;
  const qtes = tout.slice(1, 1 + SR_LIGNES_MAX).map(r => (aQte ? r[SR_Q.qte - 1] : ''));
  const heuresTapees = tout.slice(1, 1 + SR_LIGNES_MAX).map(r => (aHeures ? r[SR_Q.heures - 1] : ''));
  // (planning 1.18) le conducteur tapé dans « Cdt ✎ » (colonne AG) : il passe avant celui de l'appli, sans l'effacer
  const aCdt = aHeures && plTexte_(titres[SR_Q.cdt - 1]) === SR_Q_TITRE_CDT;
  const cdts = tout.slice(1, 1 + SR_LIGNES_MAX).map(r => (aCdt ? plTexte_(r[SR_Q.cdt - 1]) : ''));
  // (planning 1.32) la suite d'une série faite (colonne AI), lue seulement si elle porte son titre
  const aSuite = plTexte_(titres[SR_U.suite - 1]) === SR_SUITE_TITRE;
  const suites = tout.slice(1, 1 + SR_LIGNES_MAX).map(r => (aSuite ? plTexte_(r[SR_U.suite - 1]) : ''));
  const parNumero = {};
  lignes.forEach(r => {
    const lu = srLireNumero_(r[SR_C.numero - 1]);
    if (lu && !lu.reste && !parNumero[lu.numero]) parNumero[lu.numero] = { numero: lu.numero, chantier: plTexte_(r[SR_C.chantier - 1]), type: plTexte_(r[SR_C.type - 1]), precision: plTexte_(r[SR_P.precision - 1]) };
  });
  // (planning 1.12) les séries tapées dans le planning se retrouvent aussi par leur étiquette : celle qui a reçu son numéro renvoie
  // à sa fiche (la même) ; celle qui attend a une fiche à part, dont le « numéro » est l'étiquette
  const etiquettes = srEtiquettes_(lignes);
  Object.keys(etiquettes).forEach(e => {
    const x = etiquettes[e], r = lignes[x.ligne - 2];
    if (!x.attente) { if (parNumero[x.numero]) parNumero[e] = parNumero[x.numero]; }
    else parNumero[e] = { numero: e, chantier: plTexte_(r[SR_C.chantier - 1]), type: plTexte_(r[SR_C.type - 1]), precision: plTexte_(r[SR_P.precision - 1]), attente: true };
  });
  return { sh: sh, lignes: lignes, parNumero: parNumero, etiquettes: etiquettes, aSuivi: aSuivi, aPrecision: aPrecision, aQte: aQte, qtes: qtes, aHeures: aHeures, heuresTapees: heuresTapees, aCdt: aCdt, cdts: cdts, aSuite: aSuite, suites: suites, semaines: srSemainesLues_(lignes) };
}
// (planning 1.25, demande de Franck du 17/12/2026) LA DÉSIGNATION SE LIT DANS LA CASE « TYPE » DE SÉRIES : « Huisseries — Bât. A ».
// La VALEUR de la case reste le type seul (« Huisseries ») : l'appli, les calculs et les listes lisent toujours ce mot-là. La
// désignation (colonne « Précision ») est AFFICHÉE par le format de la case, comme l'alerte dans « État » de COMMANDES.
const SR_DESIGNATION_MAX = 60;
function srFormatType_(precision) {
  const t = plTexte_(plTexte_(precision).replace(/["\\\s]+/g, ' ').slice(0, SR_DESIGNATION_MAX));
  return t ? '@" — ' + t + '"' : '@';
}
// Remet les formats de la colonne « Type » d'accord avec « Précision ». Un appel pour les lire ; s'il y a un écart, « Précision » est
// relue à l'instant (une ligne a pu bouger), puis la colonne est écrite en une fois. Rend le nombre de cases changées.
function srgDesignations_(reg) {
  const n = reg.lignes.length;
  if (!reg.aPrecision || !n) return 0;
  const plage = reg.sh.getRange(2, SR_C.type, n, 1), avant = plage.getNumberFormats().map(x => x[0]);
  // sans désignation, un format qui n'est pas celui du programme est laissé tel quel
  const vouloir = precisions => precisions.map((p, i) => { const f = srFormatType_(p); return f !== '@' || String(avant[i]).indexOf('@" — ') === 0 ? f : avant[i]; });
  const ecarts = v => v.filter((f, i) => f !== avant[i]).length;
  if (!ecarts(vouloir(reg.lignes.map(r => r[SR_P.precision - 1])))) return 0;
  const voulus = vouloir(reg.sh.getRange(2, SR_P.precision, n, 1).getValues().map(x => x[0])), nb = ecarts(voulus);
  if (nb) plage.setNumberFormats(voulus.map(f => [f]));
  return nb;
}
// (planning 1.12) LA SEMAINE SOUHAITÉE EST LUE PAREIL PARTOUT : « 2026-S51 ». Une case tapée à la main dans SÉRIES (« 51 », « s51 »,
// « 2027-s51 », une date) est comprise comme dans PRÉVISION ATELIER et dans COMMANDES (cdSemaine_ : l'année d'un numéro seul est
// celle de la semaine la plus proche ; écrite en entier, elle est gardée). Les lignes lues sont corrigées EN MÉMOIRE (tout le
// programme lit donc la même chose) ; le calcul réécrit ensuite la case. Une case illisible vaut « sans délai », et c'est dit.
// Rend { aCorriger: [{ ligne, valeur, brut }], illisibles: [{ ligne, brut }] }.
const SR_SEMAINE_RE = /^\d{4}-S\d{2}$/;
function srSemainesLues_(lignes) {
  const o = { aCorriger: [], illisibles: [] };
  let reference = '';
  (lignes || []).forEach((r, i) => {
    const brut = r[SR_C.semaine - 1];
    if (brut === '' || brut === null || brut === undefined) return;
    if (typeof brut === 'string' && SR_SEMAINE_RE.test(brut) && plLundiDeNom_(brut)) return;
    if (typeof cdSemaine_ !== 'function') return;
    reference = reference || Utilities.formatDate(new Date(), 'Europe/Paris', 'yyyy-MM-dd');
    const s = cdSemaine_(typeof brut === 'number' ? String(brut) : brut, reference), montre = (srIso_(brut) || plTexte_(brut)).slice(0, 30);
    if (s.erreur || !s.code || s.estimee) { if (plTexte_(brut) !== '') o.illisibles.push({ ligne: i + 2, brut: montre }); r[SR_C.semaine - 1] = ''; return; }
    r[SR_C.semaine - 1] = s.code;
    o.aCorriger.push({ ligne: i + 2, valeur: s.code, brut: montre });
  });
  return o;
}
// Les réglages : { env, types, problemes } ; sans l'onglet, les valeurs proposées
function srgReglages_(ss) { return plMemo_('srReglages', () => srgReglagesLus_(ss)); }      // (une seule lecture par frappe dans PRÉVISION ATELIER)
function srgReglagesLus_(ss) {
  const sh = ss.getSheetByName(SR_ONGLETS.reglages);
  if (!sh || sh.getLastRow() < SR_R.lig1) return { env: '', types: srTypes_(SR_TYPES_DEFAUT), problemes: [] };
  const nbLignes = Math.min(SR_R.max, sh.getLastRow() - SR_R.lig1 + 1);
  let v;
  try { v = sh.getRange(SR_R.lig1, 1, nbLignes, SR_R.nbLu).getValues(); }
  catch (err) { v = sh.getRange(SR_R.lig1, 1, nbLignes, SR_R.nbCol).getValues(); }      // un onglet de moins de 10 colonnes
  const prefixe = plTexte_(v[0][SR_R.colPrefixe - 1]), problemes = [];
  if (prefixe.toUpperCase() !== SR_PREFIXE) problemes.push('le préfixe des séries (case A' + SR_R.lig1 + ') doit être « ' + SR_PREFIXE + ' » ; il vaut « ' + prefixe.slice(0, 10) + ' »');
  return { env: plTexte_(sh.getRange(SR_R.ligEnv, SR_R.colValeur).getValue()).toUpperCase(),
    types: srTypes_(v.map(r => [r[SR_R.colType - 1], r[SR_R.colAbrev - 1], r[SR_R.colOrdre - 1], r[SR_R.colTitre - 1]])), problemes: problemes };
}
// (planning 1.11) RÉGLAGES ATELIER, les deux colonnes des types : « Ordre dans la prévision » (F) et « Titre écrit dans la semaine »
// (J). Posées une fois (repère : leur titre) ; les titres proposés sont écrits pour les types déjà listés, jamais par-dessus
// une valeur. Les titres sont ajoutés à la liste des tâches de l'atelier (LISTES), pour que les semaines les reconnaissent.
function srgTypesReglages_(ss) {
  const faits = [], re = ss.getSheetByName(SR_ONGLETS.reglages);
  if (!re || re.getLastRow() < SR_R.ligTitres) return faits;
  if (re.getMaxColumns() < SR_R.colTitre) re.insertColumnsAfter(re.getMaxColumns(), SR_R.colTitre - re.getMaxColumns());
  const entete = p => p.setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
  const types = re.getRange(SR_R.lig1, SR_R.colType, SR_R.max, 1).getValues().map(r => plTexte_(r[0]));
  if (plTexte_(re.getRange(SR_R.ligTitres, SR_R.colOrdre).getValue()) !== SR_R_TITRES.ordre) {
    // la colonne F portait un préfixe par type jusqu'au lot 16 : ce qui n'est pas un nombre y est effacé (plus rien ne le lit)
    const f = re.getRange(SR_R.lig1, SR_R.colOrdre, SR_R.max, 1), v = f.getValues();
    if (v.some(r => plTexte_(r[0]) && !/^\d{1,4}([.,]\d+)?$/.test(plTexte_(r[0])))) f.setValues(v.map(r => [/^\d{1,4}([.,]\d+)?$/.test(plTexte_(r[0])) ? r[0] : '']));
    entete(re.getRange(SR_R.ligTitres, SR_R.colOrdre).setValue(SR_R_TITRES.ordre));
    try { re.setColumnWidth(SR_R.colOrdre, 210); } catch (err) { /* largeur par défaut */ }
    faits.push('✅ ' + SR_ONGLETS.reglages + ' : colonne « ' + SR_R_TITRES.ordre + ' » (F). Écris 1, 2, 3… devant les types pour choisir leur ordre dans ' + (typeof PA_ONGLETS === 'undefined' ? 'la prévision' : 'PRÉVISION ATELIER') + ' ; vide : l’ordre de la liste.');
  }
  if (plTexte_(re.getRange(SR_R.ligTitres, SR_R.colTitre).getValue()) !== SR_R_TITRES.titre) {
    const z = re.getRange(SR_R.lig1, SR_R.colTitre, SR_R.max, 1), v = z.getValues();
    z.setNumberFormat('@').setValues(v.map((r, i) => [plTexte_(r[0]) || (types[i] ? srTitreDefaut_(types[i]) : '')]));
    entete(re.getRange(SR_R.ligTitres, SR_R.colTitre).setValue(SR_R_TITRES.titre));
    try { re.setColumnWidth(SR_R.colTitre, 210); } catch (err) { /* largeur par défaut */ }
    faits.push('✅ ' + SR_ONGLETS.reglages + ' : colonne « ' + SR_R_TITRES.titre + ' » (J) : le mot écrit dans la case d’un gars au-dessus des séries de ce type (« '
      + SR_TITRES_PROPRES.join(' », « ') + ' » pour ces types, « ' + SR_TITRE_DEFAUT + ' » pour les autres). Tu peux le changer type par type.');
  }
  // les titres dans la liste des tâches de l'atelier (rien si tous y sont déjà)
  if (typeof plgAjouterTaches_ === 'function') {
    const titres = srTitres_(srgReglagesLus_(ss).types), n = plgAjouterTaches_(ss, titres);
    if (n) faits.push('✅ ' + PL_ONGLETS.listes + ' : ' + n + ' tâche(s) ajoutée(s) à la liste des tâches de l’atelier (les titres des séries).');
  }
  return faits;
}
// Les valeurs d'un onglet de semaine, en UNE lecture (deux avant : le nombre de lignes, puis les valeurs) ; null s'il est trop court.
function plgValeursSemaine_(sh) {
  const v = sh.getDataRange().getValues();
  if (v.length < PL_S.lig1) return null;
  return v.map(r => { const l = r.slice(0, PL_S.nbCol); while (l.length < PL_S.nbCol) l.push(''); return l; });
}
// Les semaines relues par le calcul : de la semaine PRÉCÉDENTE à la dernière créée. Un onglet illisible est sauté (et dit).
function srgSemaines_(ss, aujourdhui, remarques) {
  const depuis = plDecaler_(plLundi_(aujourdhui), -7), semaines = [];
  ss.getSheets().forEach(sh => {
    const lundi = plLundiDeNom_(sh.getName());
    if (!lundi || lundi < depuis) return;
    // (planning 1.9) pendant une frappe dans PRÉVISION ATELIER, une semaine qui n'a pas été écrite n'est lue qu'une fois
    const valeurs = plMemo_('semaine:' + sh.getName(), () => plgValeursSemaine_(sh));
    const s = valeurs ? plLireSemaine_(valeurs) : null;
    if (!s) { if (remarques) remarques.push('L’onglet « ' + sh.getName() + ' » n’est pas lisible : ses séries ne sont pas comptées (menu → Vérifier la semaine).'); return; }
    semaines.push(s);
  });
  return { semaines: semaines.sort((a, b) => (a.lundi < b.lundi ? -1 : 1)), premiere: plNomOnglet_(depuis) };
}
// Le calcul des états, écrit dans SÉRIES. options.masquer : masque aussi les lignes faites depuis 7 jours (commande et passage de nuit).
// Rend { ecrites, remarques }, ou null si le lot n'est pas installé. N'écrit que les cellules qui changent.
function srgCalculer_(ss, aujourdhui, options) {
  const remarques = [];
  // Planning 1.6 : les placements gardés dont la semaine vient d'être créée y sont versés D'ABORD (programme du planning seulement :
  // le programme de publication n'écrit jamais dans les cases d'une semaine)
  let verses = 0;
  // options.sansAtelier : le verrou du document n'a pas pu être pris (une saisie est en cours dans PRÉVISION ATELIER) : les états
  // sont calculés, mais rien n'est versé, PLACEMENTS À VENIR n'est pas réécrit et la grille n'est pas redessinée ici (elle est
  // marquée « à redessiner en entier » : le dessin suivant le fera).
  const sansAtelier = !!(options && options.sansAtelier);
  // options.memoireLue (planning 1.9, passage des 10 minutes du programme de publication) : PLACEMENTS À VENIR est LU, jamais
  // réécrit — une saisie du planning peut y écrire au même instant ; la grille, elle, est redessinée.
  const memoireLue = sansAtelier || !!(options && options.memoireLue);
  if (typeof pagVerser_ === 'function' && !sansAtelier) {
    try { verses = pagVerser_(ss, aujourdhui, options && options.reg).verses; if (verses) remarques.push(verses + ' placement(s) gardé(s) écrit(s) dans leur semaine, qui vient d’être créée.'); }
    catch (err) { console.error('placements à venir, versement :', err && err.message); remarques.push('Les placements gardés n’ont pas pu être écrits dans leur semaine (' + String(err && err.message).slice(0, 100) + ').'); }
  }
  // options.reg (planning 1.9) : le registre que la saisie vient de lire (rien n'a écrit dans SÉRIES depuis) n'est pas relu
  const reg = (options && options.reg) || srgRegistre_(ss);
  if (!reg) return null;
  const lues = srgSemaines_(ss, aujourdhui, remarques);
  // (planning 1.13) LE NUMÉRO EST ARRIVÉ : dans les semaines lues, « ⏳a3f9 … » devient la ligne de la série (« B0200 Pl. LES LILAS »).
  // Programme du planning seulement : le programme de publication n'écrit jamais dans une semaine.
  if (typeof pagSemainesAttente_ === 'function' && !memoireLue) {
    try { const n = pagSemainesAttente_(ss, reg, lues, aujourdhui);
      if (n.remplacees) remarques.push(n.remplacees + ' case(s) : le numéro arrivé remplace « ⏳ » dans les semaines.');
      if (n.retirees) remarques.push(n.retirees + ' case(s) : une série annulée avant son numéro est retirée des semaines.'); }
    catch (err) { console.error('numéros arrivés, semaines :', err && err.message); remarques.push('Le numéro arrivé n’a pas pu remplacer « ⏳ » dans les semaines (' + String(err && err.message).slice(0, 100) + ') : menu « Vérifier l’atelier ».'); }
  }
  // Planning 1.6 : les semaines pas encore créées, fabriquées d'après PLACEMENTS À VENIR (null : la prévision d'atelier n'est pas installée)
  let aVenir = null, panne = '';      // panne (planning 1.12) : pourquoi la grille ne sera pas redessinée, s'il y a lieu
  if (typeof pagAVenir_ === 'function') {
    try { aVenir = pagAVenir_(ss, reg, lues, aujourdhui, remarques, memoireLue); }
    catch (err) { panne = 'les placements à venir n’ont pas pu être lus (' + String(err && err.message).slice(0, 100) + ')'; console.error('placements à venir :', err && err.message); remarques.push('Les placements des semaines à venir n’ont pas pu être lus (' + String(err && err.message).slice(0, 100) + ') : ils ne sont pas comptés cette fois.'); }
  }
  const placements = srPlacements_(lues.semaines, reg.parNumero);
  // Planning 1.6 : une série annulée ou faite encore écrite dans une case à venir est signalée (témoin de PRÉVISION ATELIER, « Vérifier l'atelier »)
  if (aVenir && typeof paFermeesPlacees_ === 'function') paFermeesPlacees_(reg.lignes, placements, aujourdhui).forEach(x => { aVenir.ecarts.push(x); remarques.push(x + '.'); });
  const r = srCalculer_(reg.lignes, placements, aujourdhui, lues.premiere, !reg.aSuivi);
  // (planning 1.12) la semaine souhaitée tapée à la main dans SÉRIES est réécrite au bon format ; une case illisible est dite
  if (reg.semaines) {
    const numeroDe = l => plTexte_((reg.lignes[l - 2] || [])[SR_C.numero - 1]) || 'ligne ' + l, loin = plNomOnglet_(plDecaler_(plLundi_(aujourdhui), 7 * CD_FENETRE.apres));
    reg.semaines.aCorriger.slice(0, 50).forEach(x => {
      r.ecritures.push({ ligne: x.ligne, col: SR_C.semaine, valeur: x.valeur, texte: true });
      remarques.push('Série ' + numeroDe(x.ligne) + ' : délai « ' + x.brut + ' » réécrit « ' + x.valeur + ' »' + (x.valeur > loin ? ' — c’est dans plus de ' + CD_FENETRE.apres + ' semaines : vérifie l’année (pour la changer, retape le numéro de la semaine seul)' : '') + '.');
    });
    reg.semaines.illisibles.slice(0, 10).forEach(x => remarques.push('⚠ Série ' + numeroDe(x.ligne) + ' : délai illisible « ' + x.brut + ' » (attendu : 51, S51, 2026-S51 ou une date) : elle est rangée « sans délai ».'));
  }
  let ecrites = 0;
  if (r.ecritures.length) {
    // Juste avant d'écrire : les lignes sont-elles toujours à leur place (quelqu'un a pu trier, l'appli a pu ajouter une ligne) ?
    const n = reg.lignes.length, maintenant = reg.sh.getRange(2, 1, n, SR_C.nb).getValues();
    const meme = l => plTexte_(maintenant[l - 2][SR_C.numero - 1]) === plTexte_(reg.lignes[l - 2][SR_C.numero - 1]) && plTexte_(maintenant[l - 2][SR_C.ref - 1]) === plTexte_(reg.lignes[l - 2][SR_C.ref - 1]);
    if (!r.ecritures.every(e => meme(e.ligne))) { remarques.push('Le registre a bougé pendant le calcul : rien n’a été écrit cette fois, le prochain calcul rattrapera.');
      return { ecrites: 0, remarques: remarques.concat(r.remarques), pasDessine: 'une ligne a été ajoutée dans ' + SR_ONGLETS.series + ' pendant le calcul' }; }
    r.ecritures.forEach(e => {
      const c = reg.sh.getRange(e.ligne, e.col);
      if (e.date) { const p = e.valeur.split('-').map(Number); c.setNumberFormat('dd/MM/yyyy').setValue(new Date(p[0], p[1] - 1, p[2])); }
      else if (e.texte) c.setNumberFormat('@').setValue(e.valeur);
      else c.setValue(e.valeur);
      ecrites++;
    });
  }
  // (planning 1.25) la désignation affichée dans « Type ». Pas pendant la frappe d'une initiale (options.reg) : elle n'y change rien.
  if (!(options && options.reg)) { try { srgDesignations_(reg); } catch (err) { console.error('séries, désignation dans « Type » :', err && err.message); } }
  // Lot 17 : la prévision de charge, APRÈS les états. Elle ne peut pas les empêcher : une panne est notée, rien de plus.
  let prevision = null;
  if (typeof pvgCalculer_ === 'function') {
    try { prevision = pvgCalculer_(ss, reg, lues, placements, r.ecritures); prevision.remarques.forEach(x => remarques.push(x)); }
    catch (err) { panne = panne || 'la prévision de charge n’a pas pu être calculée (' + String(err && err.message).slice(0, 100) + ')'; console.error('prévision de charge :', err && err.message); remarques.push('La prévision de charge n’a pas pu être calculée (' + String(err && err.message).slice(0, 100) + ').'); }
  }
  if (options && options.masquer && reg.lignes.length) {
    reg.sh.showRows(2, reg.lignes.length);
    srGroupes_(r.masquer).forEach(g => reg.sh.hideRows(g[0], g[1]));
  }
  // Planning 1.6 : l'onglet PRÉVISION ATELIER est redessiné EN DERNIER, d'après ce qui vient d'être lu et calculé. Une panne est notée.
  let dessin = null;
  if (aVenir && sansAtelier) {
    try { aVenir.mem.sh.getRange(1, PA_M.colAttente).setNumberFormat('@').setValue('1'); } catch (err) { console.error('prévision atelier, marque :', err && err.message); }
  } else if (aVenir && prevision && typeof pagDessiner_ === 'function') {
    try { dessin = pagDessiner_(ss, aujourdhui, { reg: reg, lues: lues, prevision: prevision, aVenir: aVenir }, options); }
    catch (err) { panne = panne || 'le dessin de la grille a échoué (' + String(err && err.message).slice(0, 100) + ')'; console.error('prévision atelier, dessin :', err && err.message); remarques.push('L’onglet ' + 'PRÉVISION ATELIER' + ' n’a pas pu être redessiné (' + String(err && err.message).slice(0, 100) + ').'); }
  }
  // (planning 1.12) POURQUOI LA GRILLE N'A PAS ÉTÉ REDESSINÉE ('' : elle l'a été, ou la prévision d'atelier n'est pas installée).
  // Le programme de publication s'en sert pour réessayer et pour le dire ; « Vérifier l'atelier » le dit en tête de son message.
  let pasDessine = '';
  if (typeof pagDessiner_ === 'function' && !(dessin && !dessin.attend)) {
    if (dessin && dessin.attend) pasDessine = 'la grille est encore dans la disposition d’avant : dans le planning, menu « Vérifier l’atelier »';
    else if (sansAtelier) pasDessine = 'une saisie était en cours dans le planning';
    else if (panne) pasDessine = panne;
    else if (aVenir && prevision) pasDessine = 'l’onglet ' + 'PRÉVISION ATELIER' + ' n’a pas pu être lu';
    else if (!aVenir && ss.getSheetByName('PRÉVISION ATELIER')) pasDessine = 'l’onglet ' + PA_ONGLETS.memoire + ' manque (dans le planning, menu « Vérifier l’atelier »)';
  }
  return { ecrites: ecrites, masquees: r.masquer.length, remarques: remarques.concat(r.remarques), prevision: prevision, verses: verses,
    ecarts: aVenir ? aVenir.ecarts : [], dessin: dessin ? dessin.ecrit : null, pasDessine: pasDessine, attend: !!(dessin && dessin.attend) };
}
// Écrire une formule. Un Sheet réglé sur une langue à virgule décimale attend « ; » entre les valeurs d'une formule (cas de
// Loué) ; sinon la cellule affiche « #ERROR! » : la formule est alors reposée avec « , ».
function srgFormule_(cellule, formule) {
  cellule.setFormula(formule);
  try {
    SpreadsheetApp.flush();
    if (String(cellule.getDisplayValues()[0][0]) === '#ERROR!') cellule.setFormula(formule.replace(/;/g, ','));
  } catch (err) { console.error('srgFormule_ :', err && err.message); }
}
// Installer les séries (une seule fois) : crée ce qui manque, ne remplace JAMAIS un onglet qui existe. Rend les lignes du bilan.
function srgInstaller_(ss) {
  srgDisposition_(ss);
  const faits = [], f = srFormules_('');
  const env = /TEST/i.test(ss.getName()) ? 'TEST' : 'PRODUCTION';
  let se = ss.getSheetByName(SR_ONGLETS.series);
  if (!se) {
    se = ss.insertSheet(SR_ONGLETS.series, ss.getSheets().length);
    se.getRange(1, 1, 1, SR_C.nb).setValues([SR_TITRES]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE).setWrap(true);
    se.setFrozenRows(1); se.setFrozenColumns(1);
    try {
      const n = Math.max(1, se.getMaxRows() - 1), col = c => String.fromCharCode(64 + c), zone = se.getRange(2, 1, n, SR_C.nb);
      // texte brut partout (« 2026-S48 », un n° de commande) sauf « Faite le » (une date) et « Matériaux » (un montant)
      se.getRange(2, 1, n, SR_C.materiaux - 1).setNumberFormat('@');
      se.getRange(2, SR_C.cdePortes, n, SR_C.faiteLe - SR_C.cdePortes).setNumberFormat('@');
      se.getRange(2, SR_C.faiteLe, n, 1).setNumberFormat('dd/MM/yyyy');
      se.getRange(2, SR_C.remarque, n, SR_C.nb - SR_C.remarque + 1).setNumberFormat('@');
      // La liste des états : un avertissement seulement (« à valider » est écrit par l'appli)
      se.getRange(2, SR_C.etat, n, 1).setDataValidation(SpreadsheetApp.newDataValidation()
        .requireValueInList([SR_ETATS.aPlanifier, SR_ETATS.planifiee, SR_ETATS.enCours, SR_ETATS.faite, SR_ETATS.annulee, SR_ETATS.aValider], true).setAllowInvalid(true).build());
      const e = '$' + col(SR_C.etat) + '2', a = '$' + col(SR_C.numero) + '2';
      const regle = (formule, fn) => fn(SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(formule)).setRanges([zone]).build();
      se.setConditionalFormatRules([
        regle('=(' + a + '="")*(' + e + '<>"")*(' + e + '<>"' + SR_ETATS.aValider + '")*(' + e + '<>"' + SR_ETATS.annulee + '")', x => x.setBackground(SR_FOND_ALERTE)),
        regle('=' + e + '="' + SR_ETATS.faite + '"', x => x.setFontColor(SR_GRIS)),
        regle('=' + e + '="' + SR_ETATS.annulee + '"', x => x.setFontColor(SR_GRIS).setStrikethrough(true)),
        regle('=' + e + '="' + SR_ETATS.aValider + '"', x => x.setItalic(true)),
      ]);
      [[SR_C.numero, 80], [SR_C.chantier, 200], [SR_C.type, 170], [SR_C.semaine, 90], [SR_C.etat, 100], [SR_C.prevu, 260], [SR_C.pdf, 70], [SR_C.remarque, 220]].forEach(x => se.setColumnWidth(x[0], x[1]));
      // Les colonnes écrites par les programmes : avertissement seulement (personne n'est bloqué)
      se.getRange(1, SR_C.ref, se.getMaxRows(), 2).protect().setDescription('Séries : colonnes techniques, écrites par les programmes').setWarningOnly(true);
      se.getRange(1, SR_C.numero, se.getMaxRows(), 1).protect().setDescription('Séries : le numéro est donné par l’appli').setWarningOnly(true);
    } catch (err) { faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : présentation incomplète (' + err.message + ').'); }
    faits.push('✅ Onglet ' + SR_ONGLETS.series + ' créé (le registre : l’appli y écrira les séries).');
  } else faits.push('• Onglet ' + SR_ONGLETS.series + ' : il existait déjà, pas touché.');
  let fa = ss.getSheetByName(SR_ONGLETS.faites);
  if (!fa) {
    fa = ss.insertSheet(SR_ONGLETS.faites, ss.getSheets().length);
    fa.getRange(1, 1, 1, SR_C.remarque).setValues([srEntetes_().slice(0, SR_C.remarque)]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
    fa.setFrozenRows(1);
    try { fa.getRange(2, SR_C.faiteLe, Math.max(1, fa.getMaxRows() - 1), 1).setNumberFormat('dd/MM/yyyy'); } catch (err) {}
    srgFormule_(fa.getRange(2, 1), f.faites);
    faits.push('✅ Onglet ' + SR_ONGLETS.faites + ' créé (une formule : rien à y écrire).');
  } else faits.push('• Onglet ' + SR_ONGLETS.faites + ' : il existait déjà, pas touché.');
  let re = ss.getSheetByName(SR_ONGLETS.reglages);
  if (!re) {
    re = ss.insertSheet(SR_ONGLETS.reglages, ss.getSheets().length);
    re.getRange(1, 1).setValue('RÉGLAGES ATELIER').setFontWeight('bold').setFontSize(14);
    re.getRange(SR_R.ligEnv, 1, 1, 3).setValues([['Environnement', env, 'Ne pas modifier : l’appli refuse d’écrire dans un planning qui n’est pas le sien (TEST ou PRODUCTION).']]);
    re.getRange(SR_R.ligLien, 1, 1, 3).setValues([['Nouvelle série', SR_ADRESSES[env] + 'series.html?nouvelle=1', 'Clique sur le lien : l’appli s’ouvre et donne le numéro.']]);
    const titres = ['', '', '', '', '', '', ''];
    titres[SR_R.colPrefixe - 1] = 'Préfixe des séries (ne pas modifier)'; titres[SR_R.colLibelle - 1] = 'Séries'; titres[SR_R.colDernier - 1] = 'Dernier numéro donné (écrit par l’appli)';
    titres[SR_R.colType - 1] = 'Type de série'; titres[SR_R.colAbrev - 1] = 'Abréviation (planning)';
    re.getRange(SR_R.ligTitres, 1, 1, SR_R.nbCol).setValues([titres]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
    re.getRange(SR_R.lig1, 1, SR_R.max, SR_R.nbCol).setNumberFormat('@');
    re.getRange(SR_R.lig1, SR_R.colPrefixe, 1, 3).setValues([[SR_PREFIXE, 'Toutes les séries (B0001, B0002…)', '0']]);
    re.getRange(SR_R.lig1, SR_R.colType, SR_TYPES_DEFAUT.length, 3).setValues(SR_TYPES_DEFAUT.map(x => [x[0], '', x[1]]));
    try { [[1, 150], [2, 330], [3, 300], [SR_R.colType, 260], [SR_R.colAbrev, 170]].forEach(x => re.setColumnWidth(x[0], x[1])); } catch (err) {}
    faits.push('✅ Onglet ' + SR_ONGLETS.reglages + ' créé : environnement « ' + env + ' » (d’après le nom du Sheet), numéros « ' + SR_PREFIXE + '0001 » et suivants, ' + SR_TYPES_DEFAUT.length + ' types à relire.');
  } else faits.push('• Onglet ' + SR_ONGLETS.reglages + ' : il existait déjà, pas touché.');
  // Planning 1.6 : les zones à droite des semaines (versions 1.0 à 1.5) sont retirées ; l'onglet PRÉVISION ATELIER les remplace
  let nettoyees = 0;
  if (typeof pagNettoyerSemaine_ === 'function') ss.getSheets().forEach(sh => { try { if (pagNettoyerSemaine_(sh)) nettoyees++; } catch (err) { console.error('srgInstaller_, zones :', err && err.message); } });
  if (nettoyees) faits.push('✅ Les anciennes zones à droite du planning sont retirées de ' + nettoyees + ' semaine(s) : tout est dans l’onglet PRÉVISION ATELIER.');
  if (typeof pagInstaller_ === 'function') pagInstaller_(ss).forEach(x => faits.push(x));
  // Lot 17 : les colonnes et les réglages de la prévision de charge (ajoutés s'ils manquent, jamais remplacés)
  if (typeof pvgInstaller_ === 'function') pvgInstaller_(ss).forEach(x => faits.push(x));
  // Planning 1.9 : l'onglet de suivi (titres, colonnes grisées, avertissements, « Matériaux » cachée)
  srgSuivi_(ss).forEach(x => faits.push(x));
  if (!ss.getSheetByName(SR_ONGLETS.anciennes)) faits.push('• Onglet ' + SR_ONGLETS.anciennes + ' : pas encore là (l’historique s’importe à la main, voir la procédure).');
  return faits;
}
// ══════════════════════════════════════════════════════════
// PLANNING 1.31 (demande de Franck du 18/12/2026) — RANGER SÉRIES : les séries FAITES descendent sous les séries pas encore faites,
// la dernière faite juste sous la dernière série pas encore faite (les faites de la plus récente à la plus ancienne ; sans date : en bas).
// Les autres lignes (à planifier, planifiées, en cours, annulées, en attente) gardent l'ordre où elles sont. Lignes vides : tout en bas.
//
// C'est le SEUL geste qui déplace des lignes de SÉRIES, et il n'est lancé qu'aux moments calmes (la nuit, « Vérifier l'atelier »).
// POURQUOI C'EST POSSIBLE (vérifié le 18/12/2026) : personne ne retrouve une série par sa ligne. Le serveur de l'appli la retrouve par
// sa référence et relit la ligne avant d'écrire (serRegistreEcrire_) ; le planning la retrouve par son numéro et relit la ligne.
// CE QUI RESTE (dit à Franck, qui a choisi « la nuit et Vérifier l'atelier ») : si l'appli ou quelqu'un écrit dans SÉRIES à la seconde
// du tri, une case peut tomber sur une autre série ; le serveur le voit juste après et envoie l'alerte « le registre a bougé ».
// CE QUI EST FAIT POUR RÉDUIRE CE RISQUE : pas de tri tant qu'une série « ⏳ » attend son numéro (le serveur va écrire sur sa ligne) ;
// SÉRIES est relu juste avant le tri (une case changée, une ligne ajoutée : rien n'est trié cette fois).
// Comment : comme COMMANDES. Le rang voulu de chaque ligne est écrit dans la colonne technique « Ordre » (AH), puis GOOGLE trie les
// lignes entières sur cette colonne : chaque ligne garde toutes ses cases (cases à cocher, « sans », notes, couleurs, colonnes de suivi).
// Les lignes masquées sont remontrées avant le tri (le masquage tient à la place, pas à la série) : le calcul qui suit les remasque.
// ══════════════════════════════════════════════════════════
// Une ligne de SÉRIES sans rien de ce qui fait une série (ni numéro, ni chantier, ni type, ni état, ni référence)
function srLigneVide_(r) { return ![SR_C.numero, SR_C.chantier, SR_C.type, SR_C.etat, SR_C.ref].some(c => plTexte_(r[c - 1])); }
// lignes = SÉRIES sans les titres. Fonction pure. Rend { ordre: [les lignes remplies, dans l'ordre voulu (0 = la première ligne de
// données)], cles: [le rang de chaque ligne, '' pour une ligne vide], deplacees: le nombre de lignes qui changent de place }.
function srOrdre_(lignes) {
  const remplies = [];
  (lignes || []).forEach((r, i) => {
    if (srLigneVide_(r)) return;
    const faite = plNorm_(r[SR_C.etat - 1]) === plNorm_(SR_ETATS.faite);
    remplies.push({ i: i, groupe: faite ? 2 : 1, le: faite ? srIso_(r[SR_C.faiteLe - 1]) : '' });
  });
  const voulu = remplies.slice().sort((a, b) => a.groupe - b.groupe || (a.groupe === 2 && a.le !== b.le ? (a.le < b.le ? 1 : -1) : a.i - b.i));
  const cles = (lignes || []).map(() => '');
  voulu.forEach((x, k) => { cles[x.i] = k + 1; });
  return { ordre: voulu.map(x => x.i), cles: cles, deplacees: voulu.filter((x, k) => x.i !== k).length };
}
function srBrut_(v) { return v && typeof v.getTime === 'function' ? 'd' + v.getTime() : typeof v + ':' + String(v); }
// Rend null (pas installé), ou { rangees: le nombre de lignes déplacées, pourquoi: '' ou la raison pour laquelle rien n'a bougé }.
function srgRanger_(ss) {
  const sh = ss.getSheetByName(SR_ONGLETS.series);
  if (!sh) return null;
  srgDisposition_(ss);
  if (SR_DISPO.bloque) return { rangees: 0, pourquoi: 'les colonnes de ' + SR_ONGLETS.series + ' ne sont pas dans un ordre connu' };
  if (sh.getMaxColumns() < SR_O.ordre || plTexte_(sh.getRange(1, SR_O.ordre).getValue()) !== SR_ORDRE_TITRE) return { rangees: 0, pourquoi: 'la colonne « Ordre » n’est pas posée dans ' + SR_ONGLETS.series + ' (lance « Vérifier l’atelier »)' };
  const n = sh.getLastRow() - 1;
  if (n < 1) return { rangees: 0, pourquoi: '' };
  if (n > SR_LIGNES_MAX) return { rangees: 0, pourquoi: SR_ONGLETS.series + ' a plus de ' + SR_LIGNES_MAX + ' lignes : rien n’est rangé' };
  const large = sh.getMaxColumns(), lire = () => sh.getRange(2, 1, n, large).getValues();
  const lignes = lire(), o = srOrdre_(lignes);
  if (!o.deplacees) return { rangees: 0, pourquoi: '' };
  // un filtre posé à la main : Google ne trierait que ce qu'il montre
  let filtre = false;
  try { filtre = typeof sh.getFilter === 'function' && !!sh.getFilter(); } catch (err) { filtre = false; }
  if (filtre) return { rangees: 0, pourquoi: 'un filtre est posé sur ' + SR_ONGLETS.series + ' : retire-le (menu Données → Supprimer le filtre), le rangement se fera au passage suivant' };
  // une série tapée dans le planning attend son numéro : le serveur de l'appli va écrire sur sa ligne dans les dix minutes
  const attente = lignes.filter(r => plTexte_(r[SR_C.numero - 1]).indexOf(SR_ATTENTE) === 0 && plNorm_(r[SR_C.etat - 1]) !== plNorm_(SR_ETATS.annulee)).length;
  if (attente) return { rangees: 0, pourquoi: attente + ' série(s) « ' + SR_ATTENTE + ' » sans numéro pour l’instant : ' + SR_ONGLETS.series + ' sera rangé dès que le numéro sera arrivé (au passage suivant)' };
  sh.getRange(2, SR_O.ordre, n, 1).setNumberFormat('0').setValues(o.cles.map(k => [k]));
  try { SpreadsheetApp.flush(); } catch (err) { /* le tri lira ce qui est écrit */ }
  const signature = r => JSON.stringify(r.map((v, k) => (k === SR_O.ordre - 1 ? '' : srBrut_(v)))), avant = lire();
  if (sh.getLastRow() - 1 !== n || avant.some((r, i) => signature(r) !== signature(lignes[i]))) return { rangees: 0, pourquoi: SR_ONGLETS.series + ' a bougé pendant le rangement : rien n’a été déplacé, le prochain passage rattrapera' };
  try { sh.showRows(2, n); } catch (err) { console.error('srgRanger_, lignes masquées :', err && err.message); }
  try { sh.getRange(2, 1, n, large).sort({ column: SR_O.ordre, ascending: true }); }
  catch (err) { return { rangees: 0, pourquoi: 'Google a refusé le tri de ' + SR_ONGLETS.series + ' (' + String(err && err.message).slice(0, 100) + ') : rien n’a été déplacé. Des cellules fusionnées dans l’onglet empêchent un tri' }; }
  try { SpreadsheetApp.flush(); } catch (err) { /* relu tel quel */ }
  const apres = lire(), ok = o.ordre.every((i, k) => apres[k] && signature(apres[k]) === signature(lignes[i])) && apres.slice(o.ordre.length).every(srLigneVide_);
  return { rangees: o.deplacees, pourquoi: ok ? '' : '⚠ après le rangement, ' + SR_ONGLETS.series + ' n’est pas dans l’ordre attendu : regarde l’onglet (aucune ligne n’est supprimée par ce programme ; l’historique des versions de Google permet de revenir en arrière)' };
}
// Dans le planning : sous le verrou des créations (une série tapée sur « ➕ » n'est jamais écrite pendant le tri)
function srgRangerSeul_(ss) {
  let verrou = null;
  try { verrou = LockService.getScriptLock(); if (!verrou.tryLock(5000)) verrou = null; } catch (err) { verrou = null; }
  if (!verrou) return ss.getSheetByName(SR_ONGLETS.series) ? { rangees: 0, pourquoi: 'une série est en train d’être créée ; le prochain passage rattrapera' } : null;
  try { return srgRanger_(ss); } finally { try { verrou.releaseLock(); } catch (err) { /* déjà rendu */ } }
}
// PLANNING 1.9 — SÉRIES, ONGLET DE SUIVI (appelée par « Installer les séries d'atelier » et par « Vérifier l'atelier » ; peut être
// relancée : elle ne refait que ce qui manque). Aucune valeur n'est touchée, aucune colonne n'est déplacée ni supprimée.
//   1. les titres d'avant sont remis aux nouveaux (seulement une case qui porte encore le titre posé par le programme) ;
//   2. les colonnes écrites par le programme ou par l'appli sont grisées, celles à remplir restent blanches ;
//   3. un AVERTISSEMENT (jamais un blocage) sur les colonnes grisées ;
//   4. la colonne « Matériaux » est cachée.
// Rend les lignes du bilan ([] si tout y était déjà).
// (planning 1.24) La largeur d'une colonne ajoutée : seulement si elle a encore celle que Google donne à une colonne neuve (100).
// Un titre effacé par erreur, puis remis par « Vérifier l'atelier », ne touche pas à la largeur réglée par Franck.
function srLargeur_(sh, colonne, largeur) { if (sh.getColumnWidth(colonne) === 100) sh.setColumnWidth(colonne, largeur); }
function srgSuivi_(ss) {
  const se = ss.getSheetByName(SR_ONGLETS.series), faits = [];
  if (!se) return faits;
  // 0. les quatre colonnes de droite : seulement à la suite de « Précision », et seulement sur des cases de titre vides
  try {
    if (se.getMaxColumns() >= SR_P.precision && plNorm_(se.getRange(1, SR_P.precision).getValue()).indexOf('precision') === 0) {
      if (se.getMaxColumns() < SR_X.nb) se.insertColumnsAfter(se.getMaxColumns(), SR_X.nb - se.getMaxColumns());
      const lus = se.getRange(1, SR_X.suiviPortes, 1, SR_X_TITRES.length).getValues()[0].map(plTexte_);
      if (lus.every(x => !x)) {
        se.getRange(1, SR_X.suiviPortes, 1, SR_X_TITRES.length).setValues([SR_X_TITRES]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE).setWrap(true);
        se.getRange(2, SR_X.suiviPortes, Math.max(1, se.getMaxRows() - 1), SR_X_TITRES.length).setNumberFormat('@');
        try { for (let k = SR_X.suiviPortes; k <= SR_X.nb; k++) srLargeur_(se, k, 190); } catch (err) { /* largeur par défaut */ }
        faits.push('✅ Onglet ' + SR_ONGLETS.series + ' : quatre colonnes ajoutées tout à droite (le suivi des commandes de portes et de vitrage, écrit par le programme ; le type de portes et de vitrage à commander).');
      } else if (lus.some((x, i) => x !== SR_X_TITRES[i])) faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : les colonnes AA à AD portent déjà autre chose. Vide leurs titres (ligne 1), puis relance « Vérifier l’atelier » : '
        + 'sans elles, les cases à cocher des commandes ne sont pas posées.');
    }
  } catch (err) { faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : les colonnes du suivi des commandes n’ont pas pu être ajoutées (' + String(err && err.message).slice(0, 80) + ').'); }
  // 0 bis (planning 1.15 et 1.16). Les colonnes AE « Quantité » et AF « Heures (tapées dans le planning) » : chacune seulement à la
  // suite de la précédente (AE après les quatre colonnes du suivi, AF après AE), et seulement sur une case de titre vide. Fond blanc
  // (elles peuvent aussi se taper ici), aucun avertissement.
  try {
    const avant = [SR_X_TITRES[SR_X_TITRES.length - 1]].concat(SR_Q_TITRES);
    [[SR_Q.qte, 'AE', 'la quantité tapée dans « Qté ✎ »', '0', 'la quantité'], [SR_Q.heures, 'AF', 'les heures tapées dans « Heures ✎ »', '0.##', 'les heures'],
      [SR_Q.cdt, 'AG', 'le conducteur tapé dans « Cdt ✎ »', '@', 'le conducteur']].forEach((x, i) => {
      if (se.getMaxColumns() < x[0] - 1 || plTexte_(se.getRange(1, x[0] - 1).getValue()) !== avant[i]) return;
      if (se.getMaxColumns() < x[0]) se.insertColumnsAfter(se.getMaxColumns(), x[0] - se.getMaxColumns());
      const lu = plTexte_(se.getRange(1, x[0]).getValue());
      if (!lu) {
        se.getRange(1, x[0]).setValue(SR_Q_TITRES[i]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE).setWrap(true);
        se.getRange(2, x[0], Math.max(1, se.getMaxRows() - 1), 1).setNumberFormat(x[3]).setBackground('#FFFFFF');
        try { srLargeur_(se, x[0], 150); } catch (err) { /* largeur par défaut */ }
        faits.push('✅ Onglet ' + SR_ONGLETS.series + ' : colonne ' + x[1] + ' « ' + SR_Q_TITRES[i] + ' » ajoutée tout à droite (' + x[2] + ' de ' + 'PRÉVISION ATELIER' + ').');
      } else if (lu !== SR_Q_TITRES[i]) faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : la colonne ' + x[1] + ' porte déjà autre chose. Vide son titre (ligne 1), puis relance « Vérifier l’atelier » : '
        + 'sans elle, ' + x[4] + ' ne se tape pas dans ' + 'PRÉVISION ATELIER' + '.');
    });
  } catch (err) { faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : les colonnes de la quantité, des heures et du conducteur tapés n’ont pas pu être ajoutées (' + String(err && err.message).slice(0, 80) + ').'); }
  // 0 ter (planning 1.31). La colonne AH « Ordre (ne pas modifier) » : seulement à la suite de AG, et seulement sur une case de titre vide.
  try {
    if (se.getMaxColumns() >= SR_Q.cdt && plTexte_(se.getRange(1, SR_Q.cdt).getValue()) === SR_Q_TITRE_CDT) {
      if (se.getMaxColumns() < SR_O.ordre) se.insertColumnsAfter(se.getMaxColumns(), SR_O.ordre - se.getMaxColumns());
      const lu = plTexte_(se.getRange(1, SR_O.ordre).getValue());
      // prise seulement si TOUTE la colonne est vide (des notes tapées là, sans titre, seraient remplacées par 1, 2, 3…)
      const libre = !lu && se.getRange(1, SR_O.ordre, se.getMaxRows(), 1).getValues().every(r => r[0] === '' || r[0] === null || r[0] === undefined);
      if (libre) {
        se.getRange(1, SR_O.ordre).setValue(SR_ORDRE_TITRE).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE).setWrap(true);
        se.getRange(2, SR_O.ordre, Math.max(1, se.getMaxRows() - 1), 1).setNumberFormat('0');
        try { srLargeur_(se, SR_O.ordre, 70); } catch (err) { /* largeur par défaut */ }
        faits.push('✅ Onglet ' + SR_ONGLETS.series + ' : colonne AH « ' + SR_ORDRE_TITRE + ' » ajoutée tout à droite (elle sert à ranger les séries faites sous les autres, la nuit et à « Vérifier l’atelier »).');
      } else if (lu !== SR_ORDRE_TITRE) faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : la colonne AH contient déjà autre chose' + (lu ? ' (« ' + lu.slice(0, 40) + ' »)' : '') + ' : le programme n’y touche pas. Déplace ce contenu dans une colonne plus à droite pour que TOUTE la colonne AH soit vide (titre et cases), puis relance « Vérifier l’atelier » : sans elle, les séries faites ne sont pas rangées sous les autres.');
    }
  } catch (err) { faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : la colonne « Ordre » n’a pas pu être ajoutée (' + String(err && err.message).slice(0, 80) + ').'); }
  // 0 quater (planning 1.32). La colonne AI « Suite (demandée une fois) » : seulement à la suite de AH, et seulement si TOUTE la colonne est vide.
  try {
    if (se.getMaxColumns() >= SR_O.ordre && plTexte_(se.getRange(1, SR_O.ordre).getValue()) === SR_ORDRE_TITRE) {
      if (se.getMaxColumns() < SR_U.suite) se.insertColumnsAfter(se.getMaxColumns(), SR_U.suite - se.getMaxColumns());
      const lu = plTexte_(se.getRange(1, SR_U.suite).getValue());
      const libre = !lu && se.getRange(1, SR_U.suite, se.getMaxRows(), 1).getValues().every(r => r[0] === '' || r[0] === null || r[0] === undefined);
      if (libre) {
        se.getRange(1, SR_U.suite).setValue(SR_SUITE_TITRE).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE).setWrap(true);
        se.getRange(2, SR_U.suite, Math.max(1, se.getMaxRows() - 1), 1).setNumberFormat('@');
        try { srLargeur_(se, SR_U.suite, 200); } catch (err) { /* largeur par défaut */ }
        faits.push('✅ Onglet ' + SR_ONGLETS.series + ' : colonne AI « ' + SR_SUITE_TITRE + ' » ajoutée tout à droite (ta réponse pour la suite d’une série faite ; une case remplie n’est jamais redemandée).');
      } else if (lu !== SR_SUITE_TITRE) faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : la colonne AI contient déjà autre chose' + (lu ? ' (« ' + lu.slice(0, 40) + ' »)' : '') + ' : le programme n’y touche pas. Déplace ce contenu dans une colonne plus à droite pour que TOUTE la colonne AI soit vide (titre et cases), puis relance « Vérifier l’atelier » : sans elle, la suite d’une série faite n’est pas proposée.');
    }
  } catch (err) { faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : la colonne « Suite » n’a pas pu être ajoutée (' + String(err && err.message).slice(0, 80) + ').'); }
  // … et son réglage, ligne 12 des réglages de RÉGLAGES ATELIER (colonnes M et N), seulement si les deux cases sont vides
  try {
    const re = ss.getSheetByName(SR_ONGLETS.reglages), R = SR_SUITE_REGLAGE;
    if (re && re.getMaxColumns() >= R.col + 1 && re.getMaxRows() >= R.lig && plTexte_(re.getRange(SR_R.ligTitres, R.col).getValue())) {
      const la = re.getRange(R.lig, R.col, 1, 2).getValues()[0].map(plTexte_);
      if (!la[0] && !la[1]) {
        re.getRange(R.lig, R.col, 1, 2).setValues([[R.titre, R.defaut]]);
        faits.push('✅ ' + SR_ONGLETS.reglages + ' : réglage « ' + R.debut + ' » ajouté (ligne ' + R.lig + ', colonnes M et N) = ' + R.defaut + '.');
      } else if (plNorm_(la[0]).indexOf(plNorm_(R.debut)) !== 0) faits.push('⚠ ' + SR_ONGLETS.reglages + ' : la ligne ' + R.lig + ' (colonnes M et N) est déjà occupée (« ' + (la[0] || la[1]).slice(0, 30) + ' ») : le réglage « ' + R.debut + ' » n’y est pas posé. Libère cette ligne, puis relance « Vérifier l’atelier » : sans lui, aucune suite n’est proposée.');
    }
  } catch (err) { faits.push('⚠ ' + SR_ONGLETS.reglages + ' : le réglage « ' + SR_SUITE_REGLAGE.debut + ' » n’a pas pu être ajouté (' + String(err && err.message).slice(0, 80) + ').'); }
  let titres = 0;
  try {
    const lus = se.getRange(1, 1, 1, SR_C.nb).getValues()[0];
    const avantT = srEntetes_(SR_TITRES_AVANT);
    srEntetes_().forEach((t, i) => { if (t !== avantT[i] && plTexte_(lus[i]) === avantT[i]) { se.getRange(1, i + 1).setValue(t); titres++; } });
  } catch (err) { faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : les titres n’ont pas pu être mis à jour (' + String(err && err.message).slice(0, 80) + ').'); }
  if (titres) faits.push('✅ Onglet ' + SR_ONGLETS.series + ' : ' + titres + ' titre(s) mis à jour (« écrit par le programme », « Temps réalisé (heures) », « Portes commandées », « Vitrage commandé », « Matériaux (ne sert plus) »).');
  let deja = false;
  try { deja = se.getProtections(SpreadsheetApp.ProtectionType.RANGE).some(p => p.getDescription() === SR_PROTECTION_SUIVI); } catch (err) { deja = false; }
  if (deja) return faits;
  try {
    const large = Math.min(SR_X.nb, se.getMaxColumns()), n = Math.max(1, se.getMaxRows() - 1), grises = [];
    for (let c = 1; c <= large; c++) if (srBlanches_().indexOf(c) < 0) grises.push(c);
    srGroupes_(grises).forEach(g => se.getRange(2, g[0], n, g[1]).setBackground(SR_FOND_PROGRAMME));
    srGroupes_(srBlanches_().filter(c => c <= large)).forEach(g => se.getRange(2, g[0], n, g[1]).setBackground('#FFFFFF'));
    try { se.hideColumns(SR_C.materiaux); } catch (err) { console.error('srgSuivi_, colonne cachée :', err && err.message); }
    // un seul avertissement par groupe de colonnes qui n'en a pas déjà un (le numéro, les colonnes techniques et la prévision en ont un)
    srGroupes_(grises.filter(c => c !== SR_C.numero && c !== SR_C.ref && c !== SR_C.semaines && !(c >= SR_P.heures && c <= SR_P.reste)))
      .forEach(g => se.getRange(1, g[0], se.getMaxRows(), g[1]).protect().setDescription(SR_PROTECTION_SUIVI).setWarningOnly(true));
    faits.push('✅ Onglet ' + SR_ONGLETS.series + ' : c’est maintenant un onglet de SUIVI. Les colonnes à remplir sont sur fond blanc (opérateur, temps réalisé, commandes, « Faite le », remarque) ; '
      + 'les autres sont grisées, avec un avertissement si on y tape. La colonne « Matériaux » est cachée (elle ne sert plus).');
  } catch (err) { faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : la présentation du suivi est incomplète (' + String(err && err.message).slice(0, 80) + ').'); }
  return faits;
}
// ══════════════════════════════════════════════════════════
// PLANNING 1.32 (demande de Franck du 18/12/2026) — LA SUITE D'UNE SÉRIE FAITE (« Gaines techniques » → « Vantaux GT »)
// Quand FRANCK note faite une série dont le type a une suite (réglage de la ligne 12), la colonne AI de SÉRIES reçoit
// « à demander : Vantaux GT ». La question est montrée en haut de À COMMANDER (Commandes.gs) ; la réponse est écrite ici :
// « série prévue : Vantaux GT (18/12/2026) », « commande : … », « rien : … ». UNE CASE AI REMPLIE N'EST JAMAIS REDEMANDÉE.
// Jamais la nuit, jamais à « Vérifier l'atelier », jamais quand l'appli écrit : seuls les gestes de Franck appellent srgSuitesGeste_.
// ══════════════════════════════════════════════════════════
// Ce que dit une case AI : null (vide), ou { quoi: 'aDemander' | 'serie' | 'commande' | 'rien' | 'autre', vers (le type suivant), le (ISO) }
function srSuiteLue_(texte) {
  const t = plTexte_(texte);
  if (!t) return null;
  const x = /^(.+?)\s*:\s*(.+?)(?:\s*\((\d{2})\/(\d{2})\/(\d{4})\))?$/.exec(t);
  const quoi = x ? Object.keys(SR_SUITE_MOTS).filter(k => plNorm_(SR_SUITE_MOTS[k]) === plNorm_(x[1]))[0] : '';
  return quoi ? { quoi: quoi, vers: plTexte_(x[2]), le: x[3] ? x[5] + '-' + x[4] + '-' + x[3] : '' } : { quoi: 'autre', vers: '', le: '' };
}
function srSuiteTexte_(quoi, vers, iso) { return SR_SUITE_MOTS[quoi] + ' : ' + vers + (iso ? ' (' + iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) + ')' : ''); }
// Le réglage lu : « Gaines techniques → Vantaux GT ; Autre type → Type suivant ». types = les noms de la liste des types.
// Rend { regles: [{ de, vers, inconnu }], problemes }. inconnu : le type suivant n'est pas dans la liste (rien n'est inventé).
function srSuitesRegles_(texte, types) {
  const regles = [], problemes = [], nom = t => (types || []).filter(y => plNorm_(y) === plNorm_(t))[0] || '';
  String(texte === null || texte === undefined ? '' : texte).split(/[;\n]/).map(plTexte_).filter(Boolean).forEach(m => {
    const x = /^(.+?)\s*(?:→|=>|->|>)\s*(.+)$/.exec(m);
    if (!x) { problemes.push('« ' + m.slice(0, 40) + ' » n’est pas lisible (attendu : ' + SR_SUITE_REGLAGE.defaut + ')'); return; }
    const de = nom(x[1]), vers = nom(x[2]);
    if (/\(\d{2}\/\d{2}\/\d{4}\)\s*$/.test(plTexte_(x[2]))) { problemes.push('le type suivant « ' + plTexte_(x[2]).slice(0, 40) + ' » ne peut pas finir par une date entre parenthèses'); return; }
    if (!de) { problemes.push('le type « ' + plTexte_(x[1]).slice(0, 40) + ' » n’est pas dans la liste des types (colonne E)'); return; }
    if (regles.some(r => plNorm_(r.de) === plNorm_(de))) { problemes.push('le type « ' + de + ' » est écrit deux fois : seule la première règle compte'); return; }
    if (vers && plNorm_(vers) === plNorm_(de)) { problemes.push('« ' + de + ' » ne peut pas être sa propre suite'); return; }
    if (!vers) problemes.push('le type suivant « ' + plTexte_(x[2]).slice(0, 40) + ' » n’est pas dans la liste des types (colonne E) : ajoute-le, sinon la suite de « ' + de + ' » n’est pas proposée');
    regles.push({ de: de, vers: vers || plTexte_(x[2]).slice(0, 60), inconnu: !vers });
  });
  return { regles: regles, problemes: problemes };
}
function srgSuitesRegles_(ss) {
  const vide = { regles: [], problemes: [], pose: false }, R = SR_SUITE_REGLAGE;
  const sh = ss.getSheetByName(SR_ONGLETS.reglages);
  if (!sh || sh.getMaxColumns() < R.col + 1 || sh.getMaxRows() < R.lig) return vide;
  const v = sh.getRange(R.lig, R.col, 1, 2).getValues()[0];
  if (plNorm_(v[0]).indexOf(plNorm_(R.debut)) !== 0) return vide;
  const r = srSuitesRegles_(v[1], srgReglages_(ss).types.map(x => x.type));
  return { regles: r.regles, problemes: r.problemes.map(p => 'réglage « ' + R.debut + ' » (ligne ' + R.lig + ', colonne N) : ' + p), pose: true };
}
// UN GESTE DE FRANCK vient de toucher « Faite » sur ces lignes de SÉRIES (numéros de ligne du Sheet). Chaque ligne est relue.
//   faite, type avec une suite, case AI vide      → « à demander : Vantaux GT » (la question est posée, une seule fois) ;
//   plus faite, case AI encore « à demander »      → la case est vidée (la question n'a plus lieu d'être ; rien n'avait été créé).
// Une case AI qui porte une réponse n'est jamais touchée. Rend les messages à dire.
function srgSuitesGeste_(ss, sh, lignes) {
  const messages = [];
  if (!sh || !lignes || !lignes.length) return messages;
  if (sh.getMaxColumns() < SR_U.suite || plTexte_(sh.getRange(1, SR_U.suite).getValue()) !== SR_SUITE_TITRE) {
    // la colonne « Suite » n'est pas encore posée (« Vérifier l'atelier » pas lancé depuis le recollage) : le dire, plutôt que de se taire
    const de = plNorm_(SR_SUITE_REGLAGE.defaut.split('→')[0]), nb = Math.min(sh.getMaxColumns(), Math.max(SR_C.faiteLe, SR_C.etat, SR_C.type));
    const une = lignes.filter(l => l >= 2).slice(0, 50).some(l => {
      const r = sh.getRange(l, 1, 1, nb).getValues()[0];
      return plNorm_(r[SR_C.type - 1]) === de && (plNorm_(r[SR_C.etat - 1]) === plNorm_(SR_ETATS.faite) || !!srIso_(r[SR_C.faiteLe - 1]));
    });
    if (une) messages.push('La suite d’une série faite n’est pas encore en service : lance le menu Planning Loué → Vérifier l’atelier, puis efface et retape « Faite ».');
    return messages;
  }
  const regles = srgSuitesRegles_(ss).regles;
  lignes.filter((l, k, t) => l >= 2 && t.indexOf(l) === k).slice(0, 50).forEach(l => {
    const r = sh.getRange(l, 1, 1, SR_U.suite).getValues()[0], lu = srLireNumero_(r[SR_C.numero - 1]);
    if (!lu || lu.reste) return;
    const etat = plNorm_(r[SR_C.etat - 1]), cellule = plTexte_(r[SR_U.suite - 1]), s = srSuiteLue_(cellule);
    if (etat === plNorm_(SR_ETATS.annulee) || etat === plNorm_(SR_ETATS.aValider)) return;
    const faite = etat === plNorm_(SR_ETATS.faite) || !!srIso_(r[SR_C.faiteLe - 1]);
    if (!faite) {
      if (s && s.quoi === 'aDemander') { sh.getRange(l, SR_U.suite).setValue(''); messages.push(lu.numero + ' n’est plus faite : la question de sa suite est retirée.'); }
      return;
    }
    if (cellule) return;                                    // déjà demandée, ou déjà répondue : jamais deux fois
    const regle = regles.filter(x => plNorm_(x.de) === plNorm_(r[SR_C.type - 1]))[0];
    if (!regle) return;
    if (regle.inconnu) { messages.push(lu.numero + ' est faite. Sa suite « ' + regle.vers + ' » n’est pas proposée : ce type n’est pas dans la liste des types de ' + SR_ONGLETS.reglages + ' (colonne E). Ajoute-le, puis efface et retape « Faite ».'); return; }
    sh.getRange(l, SR_U.suite).setNumberFormat('@').setValue(srSuiteTexte_('aDemander', regle.vers, ''));
    messages.push(lu.numero + ' est faite : que fait-on de la suite « ' + regle.vers + ' » ? Réponds dans l’onglet À COMMANDER, tout en haut (SUITES À DONNER).');
  });
  return messages;
}
// Les suites d'après le registre lu : { ouvertes: [{ numero, chantier, type, precision, vers, qte, cdt, semaine, faiteLe }], reponses: { numéro: srSuiteLue_ } }.
// null si la colonne AI n'est pas posée (rien n'est alors montré ni retiré dans À COMMANDER).
function srSuitesVues_(reg) {
  if (!reg || !reg.aSuite) return null;
  const ouvertes = [], reponses = {};
  reg.lignes.forEach((r, i) => {
    const s = srSuiteLue_(reg.suites[i]), lu = s ? srLireNumero_(r[SR_C.numero - 1]) : null;
    if (!lu || lu.reste) return;
    if (s.quoi !== 'aDemander') { if (!reponses[lu.numero]) reponses[lu.numero] = s; return; }
    if (plNorm_(r[SR_C.etat - 1]) === plNorm_(SR_ETATS.annulee) || ouvertes.some(x => x.numero === lu.numero)) return;
    // la quantité : celle qui est tapée (colonne AE), sinon celle de la fiche (les vitrages et les oculus ne sont pas des pièces)
    let qte = typeof paQteTapee_ === 'function' ? paQteTapee_((reg.qtes || [])[i]) : '';
    if (!qte && typeof pvQuantites_ === 'function') { let n = 0; pvQuantites_(r[SR_P.quantites - 1]).morceaux.forEach(m => { if (!m.vitrages && !m.oculus && m.quantite) n += m.quantite; }); qte = n >= 1 && n <= 9999 && Math.round(n) === n ? n : ''; }
    ouvertes.push({ numero: lu.numero, chantier: plTexte_(r[SR_C.chantier - 1]), type: plTexte_(r[SR_C.type - 1]), precision: plTexte_(r[SR_P.precision - 1]), vers: s.vers, qte: qte || '',
      cdt: plTexte_((reg.cdts || [])[i]), semaine: plTexte_(r[SR_C.semaine - 1]), faiteLe: srIso_(r[SR_C.faiteLe - 1]) || '' });
  });
  return { ouvertes: ouvertes, reponses: reponses };
}

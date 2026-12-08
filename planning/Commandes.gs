// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — LE SUIVI UNIQUE DES COMMANDES, toutes familles (lot 16 C1)
//
// Ce fichier est recopié dans les DEUX programmes du planning (outils/construire-planning.js), après Series.gs et avant
// Fournisseurs.gs. Il contient les règles (« cd…_ » : des calculs, testés sans Google) et les gestes sur le Sheet (« cdg…_ »).
//
// CE QUI EST DANS LE SHEET « Planning Loué » :
//   - COMMANDES : le suivi, une ligne par commande, toutes familles (portes, vitrage, panneaux, bois, quincaillerie…). Ce
//     programme y complète la frappe (« H12 » → « H-0012 », le chantier, le besoin, « a » → la date du jour, « 2 » → « 2027-S02 »)
//     et y écrit DEUX colonnes en MOTS FIXES : l'état (où en est la commande) et l'alerte (ce qui ne va pas, en rouge).
//   - À COMMANDER (les séries sans commande partie, et les bons prêts pas partis), CDE À RECEVOIR, CDE REÇUES : des formules.
//   - RÉGLAGES ATELIER : colonnes H et I, deux cases à cocher par type (ce type demande une commande de portes, de vitrage) ;
//     colonne K, la liste des familles ; M et N, le réglage de l'alerte « à envoyer » ; P, la liste des chantiers (une formule).
//   - SÉRIES, colonnes « Commande portes » et « Commande vitrage » : un simple RAPPEL court, écrit seulement si la case est
//     vide ou porte déjà un texte du programme (il commence par « ▸ » ou « ⚠ »). Ce que Franck y tape n'est jamais effacé.
// RÈGLES : AUCUN programme ne déplace ni ne supprime une ligne de COMMANDES (une ligne ancienne est masquée) ; aucune date
// n'est effacée par un calcul ; l'état et l'alerte ne sont écrits que par UN SEUL calcul (cdCalculer_), rejoué en entier.
// Sans l'onglet COMMANDES (reconnu à sa ligne de titres exacte), rien de tout cela ne tourne.
// RIEN N'EST ENVOYÉ À PERSONNE par ce programme. Aucun nom réel, aucun identifiant ici : le dépôt est public.
// Plan : docs/lot16c-plan.md.
// ═══════════════════════════════════════════════════════════════════════════════
const CD_VERSION = 'Commandes d’atelier 2.1';
const CD_ONGLETS = { commandes: 'COMMANDES', aCommander: 'À COMMANDER', recevoir: 'CDE À RECEVOIR', recues: 'CDE REÇUES', fournisseurs: 'FOURNISSEURS' };
const CD_TITRES = ['Commandée le', 'Fournisseur', 'Famille', 'Chantier', 'Série(s)', 'Résumé', 'N° devis', 'N° cde fournisseur', 'ARC reçu le', 'Livraison (ARC)', 'Besoin',
  'État', 'Alerte', 'Reçu', 'Reçue le', 'N° BL', 'Reliquat', 'Bon', 'Annulée', 'Remarque', 'Réf.', 'Séries (ne pas modifier)', 'Signal (ne pas modifier)'];
// Les colonnes de COMMANDES ; « calcul » : la case (ligne 1) où est notée l'heure du dernier calcul.
// « Réf. » et « Signal » sont réservées aux commandes venues d'un skill ou d'une demande de prix (lots C3 et C4).
const CD_C = { commandeeLe: 1, fournisseur: 2, famille: 3, chantier: 4, series: 5, resume: 6, devis: 7, numero: 8, arcLe: 9, livraison: 10, besoin: 11, etat: 12, alerte: 13,
  recu: 14, recueLe: 15, bl: 16, reliquat: 17, bon: 18, annulee: 19, remarque: 20, ref: 21, cles: 22, signal: 23, nb: 23, installe: 24, calcul: 26 };
// (X1, colonne 24 : « Installé le … », écrit quand l'installation est allée au bout ; Y1 et Z1 : l'heure du dernier calcul)
// Les familles proposées (Franck change la liste dans RÉGLAGES ATELIER). « Portes » et « Vitrage » gardent ces deux noms :
// ce sont eux qui relient une commande à une série.
const CD_FAMILLES_DEFAUT = ['Portes', 'Vitrage', 'Panneaux et chants', 'Bois massif', 'Quincaillerie', 'Machines et consommables', 'Divers'];
const CD_FAM = { portes: 'Portes', vitrage: 'Vitrage' };
// Les états : des MOTS FIXES (les couleurs et les formules des listes les comparent tels quels). Un seul, le premier vrai.
const CD_ETATS = { annulee: 'annulée', recue: 'reçue', partielle: 'reçue partiellement', arc: 'ARC reçu', commandee: 'commandée', aCommander: 'à commander' };
// Les alertes : des MOTS FIXES aussi. Une seule est montrée, la plus grave ; réglée, la suivante apparaît.
const CD_ALERTES = { semaine: 'semaine à vérifier', remplacee: 'remplacée : à annuler', retard: 'en retard', arcModifie: 'ARC modifié', arcManquant: 'ARC manquant',
  apresBesoin: 'après le besoin', aEnvoyer: 'à envoyer',
  // lot 17, les délais habituels des fournisseurs : sans ARC, la semaine estimée est passée ; elle tombe après le besoin ;
  // l'ARC annonce plus d'une semaine de plus que d'habitude (rien de bloquant : cela se voit, c'est tout)
  habituelDepasse: 'délai habituel dépassé', estimeeApres: 'estimée après le besoin', plusLong: 'plus long que d’habitude' };
const CD_ESTIMEE = ' ?';           // écrit après une semaine de livraison ESTIMÉE d'après le délai habituel (« 2027-S03 ? ») : pas un ARC
const CD_TOLERANCE_SEMAINES = 1;   // un ARC à une semaine de plus que d'habitude n'est pas signalé
const CD_SANS = 'sans';            // tapé dans « Commande portes » de SÉRIES : rien à commander pour cette série
const CD_SANS_RELIQUAT = ['0', 'ras', 'non', '-', '—', 'aucun', 'rien', 'neant'];   // dans « Reliquat » : il ne manque rien
const CD_ARC_JOURS = 5;            // jours du lundi au vendredi après la commande ; au-delà, sans ARC : « ARC manquant »
const CD_ENVOI_SEMAINES = 4;       // un bon prêt, pas parti : « à envoyer » quand le besoin est dans moins de 4 semaines (réglable)
const CD_MASQUER_JOURS = 15;       // une commande reçue (ou annulée) depuis 15 jours : sa ligne est masquée, jamais supprimée
const CD_LIGNES_MAX = 5000;        // lignes lues dans COMMANDES, au plus ; « Vérifier l'atelier » prévient à 4 000
// La semaine tapée en court (« 2 ») : l'année est celle qui met la semaine entre 8 semaines avant et 43 semaines après la commande
// (52 semaines en tout : une seule année possible). Une semaine écrite en entier est acceptée jusqu'à 78 semaines après.
const CD_FENETRE = { avant: 8, apres: 43, apresEcrit: 78 };
// RÉGLAGES ATELIER : H, I = les deux cases à cocher des types ; K = les familles ; M, N = le réglage ; P = les chantiers (formule)
const CD_R = { colPortes: 8, colVitrage: 9, colFamille: 11, colReglage: 13, colValeur: 14, colChantiers: 16 };
// Les règles posées à l'installation, d'après le nom du type (sans accent, en minuscules) : [portes, vitrage]. Franck les corrige.
const CD_REGLES_DEFAUT = { 'huisseries': [true, false], 'portes interieures / blocs-portes': [true, false], 'portes vitrees': [true, true], 'chassis vitres': [false, true] };
// Les onglets de listes : ligne 1 = l'heure du dernier calcul, ligne 2 = le titre, ligne 3 = les en-têtes, ligne 4 = la formule
const CD_L = { ligInfo: 1, ligTitre: 2, ligEntetes: 3, ligFormule: 4, colVitrage: 8, colBons: 15, lignesMiseEnForme: 500 };
const CD_MARQUE = '▸', CD_ALERTE = '⚠';

// ══════════════════════════════════════════════════════════
// LES RÈGLES (aucun service de Google)
// ══════════════════════════════════════════════════════════
// Une case cochée (ou « oui », « x » tapé à la place de la case)
function cdVrai_(v) { return v === true || /^(true|vrai|oui|x)$/i.test(plTexte_(v)); }
// Les numéros de série d'une case : « H12 h13, A-0044 » → { numeros: ['H-0012', 'H-0013', 'A-0044'], illisibles: [] }
function cdSeries_(texte) {
  const numeros = [], illisibles = [];
  plTexte_(texte).split(/[\s,;+\/]+/).forEach(m => {
    if (!m) return;
    const lu = srLireNumero_(m);
    if (lu && !lu.reste) { if (numeros.indexOf(lu.numero) < 0) numeros.push(lu.numero); }
    else illisibles.push(m);
  });
  return { numeros: numeros, illisibles: illisibles };
}
// La colonne technique : « |H-0012|H-0013| » (une formule y cherche « |H-0012| » sans confondre avec « H-00123 »)
function cdCles_(numeros) { return numeros && numeros.length ? '|' + numeros.join('|') + '|' : ''; }
// La famille telle qu'elle est écrite dans la liste (« portes », « porte » → « Portes ») ; une autre est gardée telle quelle
function cdFamille_(v, familles) {
  const t = plNorm_(v), sing = x => x.replace(/s$/, '');
  if (!t) return '';
  const liste = (familles && familles.length ? familles : CD_FAMILLES_DEFAUT).concat([CD_FAM.portes, CD_FAM.vitrage]);
  for (let i = 0; i < liste.length; i++) if (sing(plNorm_(liste[i])) === sing(t)) return plTexte_(liste[i]);
  return plTexte_(v);
}
// La famille est-elle dans la liste ?
function cdFamilleConnue_(v, familles) {
  const t = plNorm_(v);
  return (familles && familles.length ? familles : CD_FAMILLES_DEFAUT).concat([CD_FAM.portes, CD_FAM.vitrage]).some(f => plNorm_(f) === t);
}
// Les règles par type : lignes [type, case portes, case vitrage] → { 'huisseries': { portes: true, vitrage: false } }
function cdRegles_(lignes) {
  const r = {};
  (lignes || []).forEach(l => { const t = plNorm_(l[0]); if (t && !r[t]) r[t] = { portes: cdVrai_(l[1]), vitrage: cdVrai_(l[2]) }; });
  return r;
}
// Les chantiers du planning ([{ numero, nom }], onglet LISTES) : pour écrire « N° NOM ». Un nom ou un numéro en double ne sert pas.
function cdChantiers_(chantiers) {
  const index = plIndex_(chantiers, []), parNom = {}, parNumero = {};
  Object.keys(index.parNumero).forEach(k => {
    const c = index.parNumero[k], n = plNorm_(c.nom);
    if (c.double) return;
    parNumero[k] = c.libelle;
    parNom[n] = n in parNom ? '' : c.libelle;
  });
  return { parNom: parNom, parNumero: parNumero };
}
// Nombre de semaines entre la semaine d'un jour et un lundi (négatif : avant)
function cdSemainesEntre_(jour, lundi) { return Math.round((plDate_(lundi) - plDate_(plLundi_(jour))) / (7 * 86400000)); }
// Une semaine lue dans une case (livraison, besoin). reference = le jour de la commande (« AAAA-MM-JJ »).
// Rend { code: '2027-S02' }, { code: '' } pour une case vide, ou { erreur: true } : semaine impossible ou incohérente (JAMAIS devinée).
//   « 2 », « S2 », « s02 » → l'année est déduite de la date de commande ; « 2027-S02 » → gardée ; une date → sa semaine.
function cdSemaine_(valeur, reference) {
  // Lot 17 : une semaine suivie de « ? » est une ESTIMATION (délai habituel du fournisseur, ou prévision tapée par Franck) :
  // { code, estimee: true }. Elle ne vaut jamais un ARC.
  if (typeof valeur === 'string' && /\?\s*$/.test(valeur)) {
    const r = cdSemaine_(valeur.replace(/\s*\?\s*$/, '').replace(/^[≈~]\s*/, ''), reference);
    return r.erreur || !r.code ? { erreur: true } : { code: r.code, estimee: true };
  }
  const jour = srIso_(valeur);
  if (jour) return { code: plNomOnglet_(plLundi_(jour)) };
  const t = plTexte_(valeur);
  if (!t) return { code: '' };
  let m = /^(\d{4})\s*-?\s*S\s*(\d{1,2})$/i.exec(t);
  if (m) {
    const code = m[1] + '-S' + plDeux_(Number(m[2])), lundi = plLundiDeNom_(code);
    if (!lundi) return { erreur: true };
    const ecart = cdSemainesEntre_(reference, lundi);
    // écrite en entier, elle n'est jamais « trop ancienne » (une ligne en retard vieillit) ; seulement « trop loin devant »
    return ecart > CD_FENETRE.apresEcrit ? { erreur: true } : { code: code };
  }
  m = /^S?\s*(\d{1,2})$/i.exec(t);
  if (!m) return { erreur: true };
  const annee = plSemaine_(reference).annee;
  let choix = '';
  [annee - 1, annee, annee + 1].forEach(a => {
    const code = a + '-S' + plDeux_(Number(m[1])), lundi = plLundiDeNom_(code);
    if (!lundi || choix) return;
    const ecart = cdSemainesEntre_(reference, lundi);
    if (ecart >= -CD_FENETRE.avant && ecart <= CD_FENETRE.apres) choix = code;
  });
  return choix ? { code: choix } : { erreur: true };
}
// Un jour lu dans une case : une date, « 08/12/2026 », ou « a » (aujourd'hui).
// Rend { iso: '2026-12-08', ecrire: true si la case doit être réécrite }, { iso: '' } pour une case vide, ou { erreur: true }.
function cdJour_(valeur, aujourdhui) {
  const iso = srIso_(valeur);
  if (iso) return { iso: iso };
  const t = plNorm_(valeur);
  if (!t) return { iso: '' };
  if (t === 'a' || t === 'auj' || t === 'aujourd’hui' || t === 'aujourd\'hui') return { iso: aujourdhui, ecrire: true };
  return { erreur: true };
}
// Les jours du lundi au vendredi passés APRÈS « du », jusqu'à « au » compris (les jours fériés ne sont pas retirés)
function cdJoursOuvres_(du, au) {
  if (!du || !au || au <= du) return 0;
  if ((plDate_(au) - plDate_(du)) / 86400000 > 21) return 99;
  let n = 0, j = du;
  while (j < au) { j = plDecaler_(j, 1); if ((plDate_(j).getUTCDay() + 6) % 7 < 5) n++; }
  return n;
}
// « Reliquat » dit-il qu'il manque encore quelque chose ? (« 0 », « RAS », « non », « - » : il ne manque rien)
function cdReliquat_(v) { const t = v === true || v === false ? '' : plNorm_(v); return !!t && CD_SANS_RELIQUAT.indexOf(t) < 0; }
// La colonne technique « Signal » (écrite par les lots C3 et C4) : « remplacee », « arc:2027-S05 », séparés par « | »
function cdSignal_(texte) {
  const s = { remplacee: false, arc: '' };
  plTexte_(texte).split('|').forEach(m => {
    const t = plTexte_(m);
    if (plNorm_(t) === 'remplacee') s.remplacee = true;
    else if (/^arc:\d{4}-S\d{2}$/i.test(t)) s.arc = t.slice(4).toUpperCase();
  });
  return s;
}
// L'ÉTAT d'une commande : le premier vrai, dans cet ordre.
// c = { annulee, recu, reliquat, arcLe, livraisonRemplie, commandeeLe }
function cdEtat_(c) {
  if (c.annulee) return CD_ETATS.annulee;
  if (c.recu) return CD_ETATS.recue;                       // la case cochée fait foi
  if (c.reliquat) return CD_ETATS.partielle;
  if (c.arcLe || c.livraisonRemplie) return CD_ETATS.arc;
  if (c.commandeeLe) return CD_ETATS.commandee;
  return CD_ETATS.aCommander;
}
// L'ALERTE d'une commande : la plus grave, dans cet ordre ; '' quand tout va bien. Une commande reçue ou annulée n'en a plus.
// c = { semaine: cdSemaine_ (livraison ; estimee : d'après le délai habituel), besoin: cdSemaine_, signal: cdSignal_, commandeeLe,
//       habituelle: la semaine que donnerait le délai habituel du fournisseur, ou '' } ; delai = semaines avant le besoin
// Lot 17 : une semaine ESTIMÉE ne vaut jamais un ARC. Passée, elle donne « délai habituel dépassé » — AVANT « ARC manquant »,
// sinon elle ne se verrait jamais (une commande sans ARC a « ARC manquant » au bout de 5 jours).
function cdAlerte_(c, etat, aujourdhui, delai) {
  const E = CD_ETATS, A = CD_ALERTES;
  if (etat === E.annulee || etat === E.recue) return '';
  if (c.semaine.erreur || c.besoin.erreur) return A.semaine;
  if (c.signal.remplacee) return A.remplacee;
  const estimee = c.semaine.estimee ? c.semaine.code : '', reelle = c.semaine.estimee ? '' : c.semaine.code;
  const passee = code => plDecaler_(plLundiDeNom_(code), 4) < aujourdhui;   // le vendredi est passé
  if (reelle && passee(reelle)) return A.retard;
  if (estimee && passee(estimee)) return A.habituelDepasse;
  if (c.signal.arc && c.signal.arc !== reelle) return A.arcModifie;
  if (etat === E.commandee && cdJoursOuvres_(c.commandeeLe, aujourdhui) >= CD_ARC_JOURS) return A.arcManquant;
  if (reelle && c.besoin.code && reelle > c.besoin.code) return A.apresBesoin;
  if (estimee && c.besoin.code && estimee > c.besoin.code) return A.estimeeApres;
  if (etat === E.aCommander && c.besoin.code && cdSemainesEntre_(aujourdhui, plLundiDeNom_(c.besoin.code)) < delai) return A.aEnvoyer;
  if (reelle && c.habituelle && cdSemainesEntre_(plLundiDeNom_(c.habituelle), plLundiDeNom_(reelle)) > CD_TOLERANCE_SEMAINES) return A.plusLong;
  return '';
}
// Un texte écrit par le programme dans « Commande portes / vitrage » de SÉRIES (il commence par ▸ ou ⚠)
function cdEstAffichage_(texte) { const t = plTexte_(texte); return t.charAt(0) === CD_MARQUE || t.charAt(0) === CD_ALERTE; }
// Le rappel court des commandes d'une série pour une famille. commandes = [{ etat, alerte, code }] (les annulées n'y sont pas) ;
// prochaine = la semaine où la série est placée ('' : pas placée) ; finie = série faite ou annulée (plus de ⚠).
// On montre la commande la plus inquiétante. ⚠ : la série est placée alors que la commande n'est pas partie, pas confirmée,
// en retard, ou annoncée APRÈS la semaine où la série est placée.
function cdAffichage_(commandes, prochaine, finie) {
  if (!commandes || !commandes.length) return '';
  const E = CD_ETATS, A = CD_ALERTES, court = code => (code ? ' S' + code.slice(-2) : '');
  const alerte = a => commandes.filter(c => c.alerte === a), de = e => commandes.filter(c => c.etat === e);
  // (une semaine estimée ne compte pas : elle ne retire jamais le « ⚠ » d'une commande que le fournisseur n'a pas confirmée)
  const dernier = l => l.filter(c => !c.estimee).map(c => c.code).filter(Boolean).sort().pop() || '';
  let texte, grave = true;
  if (alerte(A.semaine).length) texte = A.semaine;
  else if (alerte(A.arcManquant).length) texte = A.arcManquant;
  else if (alerte(A.retard).length) texte = A.retard + court(alerte(A.retard).map(c => c.code).filter(Boolean).sort()[0]);
  else if (alerte(A.habituelDepasse).length) texte = A.habituelDepasse;
  else if (alerte(A.arcModifie).length) texte = A.arcModifie;
  else if (de(E.aCommander).length) texte = 'bon prêt, pas parti';
  else if (de(E.commandee).length) { const d = de(E.commandee).filter(c => c.estimee).map(c => c.code).sort().pop() || ''; texte = E.commandee + (d ? ' ≈' + court(d) + CD_ESTIMEE : ''); }
  else if (de(E.arc).length) { const d = dernier(de(E.arc)); texte = E.arc + court(d); grave = !d || d > prochaine; }
  else if (de(E.partielle).length) { const d = dernier(de(E.partielle)); texte = 'reçue en partie' + court(d); grave = !d || d > prochaine; }
  else { texte = E.recue; grave = false; }
  return (grave && prochaine && !finie ? CD_ALERTE : CD_MARQUE) + ' ' + texte;
}
// LE CALCUL (le seul), rejoué en entier à chaque fois. lignes = COMMANDES sans les titres (23 colonnes) ; series = SÉRIES sans
// les titres (18 colonnes) ; regles = cdRegles_ ; aujourdhui = « AAAA-MM-JJ » ;
// listes = { chantiers: cdChantiers_, familles: [noms], fournisseurs: frIndex_ ou null, delaiEnvoi: semaines }.
// Rend { ecritures: [{ ligne, col, valeur, date }] (dans COMMANDES), affichages: [{ ligne, col, valeur, avant }] (dans SÉRIES),
//        remarques, masquer: [lignes], aCommander: { Portes: [numéros], Vitrage: [numéros] }, bilan }.
// Une date n'est écrite que si sa case est vide (ou porte « a ») ; aucune n'est effacée.
function cdCalculer_(lignes, series, regles, aujourdhui, listes) {
  const ecritures = [], affichages = [], remarques = [], masquer = [], E = CD_ETATS, A = CD_ALERTES, L = listes || {};
  const chantiers = L.chantiers || { parNom: {}, parNumero: {} }, familles = L.familles && L.familles.length ? L.familles : CD_FAMILLES_DEFAUT;
  const fournisseurs = L.fournisseurs && L.fournisseurs.nb ? L.fournisseurs : null, delai = L.delaiEnvoi > 0 ? L.delaiEnvoi : CD_ENVOI_SEMAINES;
  const bilan = { nb: 0, derniere: 1, bons: 0, aRecevoir: 0, recues: 0, alertes: {}, fournisseursInconnus: [], famillesInconnues: [] };   // derniere = la dernière ligne remplie
  Object.keys(A).forEach(k => { bilan.alertes[A[k]] = []; });
  const registre = {}, ordre = [];
  (series || []).forEach((r, i) => {
    const lu = srLireNumero_(r[SR_C.numero - 1]);
    if (!lu || lu.reste || registre[lu.numero]) return;
    const placees = srCodes_(r[SR_C.semaines - 1]).slice().sort(), souhaitee = plTexte_(r[SR_C.semaine - 1]);
    registre[lu.numero] = { ligne: i + 2, r: r, chantier: plTexte_(r[SR_C.chantier - 1]), type: plTexte_(r[SR_C.type - 1]), cde: {},
      besoin: placees[0] || (/^\d{4}-S\d{2}$/.test(souhaitee) && plLundiDeNom_(souhaitee) ? souhaitee : '') };   // la première semaine placée, sinon la semaine souhaitée
    registre[lu.numero].cde[CD_FAM.portes] = []; registre[lu.numero].cde[CD_FAM.vitrage] = [];
    ordre.push(lu.numero);
  });
  const limite = plDecaler_(aujourdhui, -CD_MASQUER_JOURS);
  const aTexte = [CD_C.commandeeLe, CD_C.fournisseur, CD_C.famille, CD_C.chantier, CD_C.series, CD_C.resume, CD_C.devis, CD_C.numero, CD_C.arcLe, CD_C.livraison, CD_C.besoin,
    CD_C.recueLe, CD_C.bl, CD_C.reliquat, CD_C.bon, CD_C.remarque, CD_C.ref];
  const noter = (liste, nom) => { if (liste.indexOf(nom) < 0) liste.push(nom); };
  (lignes || []).forEach((r, i) => {
    const ligne = i + 2, cel = c => r[c - 1], texte = c => plTexte_(cel(c)), ou = 'COMMANDES, ligne ' + ligne + ' : ';
    const ecrire = (col, valeur, date) => ecritures.push({ ligne: ligne, col: col, valeur: valeur, date: !!date });
    const recu = cdVrai_(cel(CD_C.recu)), annulee = cdVrai_(cel(CD_C.annulee));
    if (!recu && !annulee && !aTexte.some(c => texte(c))) {   // une ligne vide (ou vidée) : plus rien du programme
      [CD_C.etat, CD_C.alerte, CD_C.cles, CD_C.signal].forEach(c => { if (texte(c)) ecrire(c, ''); });
      return;
    }
    bilan.nb++; bilan.derniere = ligne;
    // 1. Les séries : « H12 » → « H-0012 »
    const s = cdSeries_(cel(CD_C.series)), propre = s.numeros.concat(s.illisibles).join(' ');
    if (propre !== texte(CD_C.series)) ecrire(CD_C.series, propre);
    if (cdCles_(s.numeros) !== texte(CD_C.cles)) ecrire(CD_C.cles, cdCles_(s.numeros));
    if (s.illisibles.length) remarques.push(ou + '« ' + s.illisibles.join(' ').slice(0, 30) + ' » n’est pas un numéro de série (attendu : H12, ou H12 H13 pour plusieurs séries).');
    const connues = s.numeros.filter(n => registre[n]), inconnues = s.numeros.filter(n => !registre[n]);
    if (inconnues.length) remarques.push(ou + 'la série ' + inconnues.join(', ') + ' n’est pas dans le registre SÉRIES.');
    // 2. Le chantier, écrit « N° NOM » : celui de la série ; sans série, un numéro tapé seul est complété
    if (connues.length) {
      const noms = connues.map(n => registre[n].chantier).filter((c, k, t) => c && t.indexOf(c) === k).map(c => chantiers.parNom[plNorm_(c)] || c).join(' + ');
      if (noms && noms !== texte(CD_C.chantier)) ecrire(CD_C.chantier, noms);
    } else {
      const complet = chantiers.parNumero[plNorm_(cel(CD_C.chantier))];
      if (complet && complet !== texte(CD_C.chantier)) ecrire(CD_C.chantier, complet);
    }
    // 3. Le fournisseur, écrit comme dans FOURNISSEURS ; la famille, d'après le fournisseur (s'il n'en a qu'une) ou d'après le type des séries
    const f = fournisseurs && texte(CD_C.fournisseur) ? fournisseurs.parNom[plNorm_(cel(CD_C.fournisseur))] : null;
    if (f && f.nom !== texte(CD_C.fournisseur)) ecrire(CD_C.fournisseur, f.nom);
    if (fournisseurs && texte(CD_C.fournisseur) && !f) noter(bilan.fournisseursInconnus, texte(CD_C.fournisseur).slice(0, 40));
    let famille = cdFamille_(cel(CD_C.famille), familles);
    if (!famille && f && f.familles.length === 1) famille = cdFamille_(f.familles[0], familles);
    if (!famille && connues.length) {
      let p = false, v = false;
      connues.forEach(n => { const g = regles && regles[plNorm_(registre[n].type)]; if (g) { p = p || g.portes; v = v || g.vitrage; } });
      if (p !== v) famille = p ? CD_FAM.portes : CD_FAM.vitrage;
    }
    if (famille !== texte(CD_C.famille)) ecrire(CD_C.famille, famille);
    if (famille && !cdFamilleConnue_(famille, familles)) noter(bilan.famillesInconnues, famille.slice(0, 40));
    if (!famille && s.numeros.length) remarques.push(ou + 'la famille est à choisir (Portes, Vitrage…). Sans famille, la série reste dans « à commander ».');
    // 4. Les dates : « a » = aujourd'hui ; « Reçue le » se met seule quand « Reçu » est coché ; aucune n'est effacée
    const lireJour = (col, nom) => {
      const j = cdJour_(cel(col), aujourdhui);
      if (j.erreur) { remarques.push(ou + 'la date « ' + nom + ' » n’est pas lisible (attendu : 08/12/2026, ou « a » pour aujourd’hui).'); return ''; }
      if (j.ecrire) ecrire(col, j.iso, true);
      return j.iso;
    };
    const commandeeLe = lireJour(CD_C.commandeeLe, 'Commandée le'), arcLe = lireJour(CD_C.arcLe, 'ARC reçu le');
    let recueLe = lireJour(CD_C.recueLe, 'Reçue le');
    if (recu && !recueLe && !texte(CD_C.recueLe)) { recueLe = aujourdhui; ecrire(CD_C.recueLe, aujourdhui, true); }
    // 5. La semaine de livraison : « 2 » → « 2027-S02 » ; incohérente → laissée telle quelle, et signalée
    const lue = cdSemaine_(cel(CD_C.livraison), commandeeLe || aujourdhui);
    // Lot 17 : le délai habituel du fournisseur pour cette famille → la semaine où la commande devrait arriver. Elle est PROPOSÉE
    // dans la case seulement si la case est vide (commande partie, ni reçue ni annulée), suivie de « ? ». Modifiable : une case
    // remplie n'est jamais remplacée ; vidée, elle est proposée de nouveau.
    const habituel = f && commandeeLe && typeof frDelaiPour_ === 'function' ? frDelaiPour_(f, famille) : null;
    const habituelle = habituel ? plNomOnglet_(plDecaler_(plLundi_(commandeeLe), Math.ceil(habituel) * 7)) : '';
    const sem = !lue.erreur && !lue.code && habituelle && !recu && !annulee ? { code: habituelle, estimee: true } : lue;
    const semEcrite = sem.erreur ? '' : (sem.code ? sem.code + (sem.estimee ? CD_ESTIMEE : '') : '');
    if (!sem.erreur && semEcrite !== texte(CD_C.livraison)) ecrire(CD_C.livraison, semEcrite);
    // 6. Le besoin : celui de la série (la plus proche, s'il y en a plusieurs) ; sans série, ce que Franck a tapé
    const besoins = connues.map(n => registre[n].besoin).filter(Boolean).sort();
    let besoin = besoins.length ? { code: besoins[0] } : cdSemaine_(cel(CD_C.besoin), commandeeLe || aujourdhui);
    if (!besoin.erreur && besoin.code !== texte(CD_C.besoin)) ecrire(CD_C.besoin, besoin.code);
    // 7. L'état et l'alerte, en mots fixes
    const etat = cdEtat_({ annulee: annulee, recu: recu, reliquat: cdReliquat_(cel(CD_C.reliquat)), arcLe: arcLe || !!texte(CD_C.arcLe), livraisonRemplie: !!texte(CD_C.livraison) && !sem.estimee, commandeeLe: commandeeLe });
    const alerte = cdAlerte_({ semaine: sem, besoin: besoin, signal: cdSignal_(cel(CD_C.signal)), commandeeLe: commandeeLe, habituelle: habituelle }, etat, aujourdhui, delai);
    if (etat !== texte(CD_C.etat)) ecrire(CD_C.etat, etat);
    if (alerte !== texte(CD_C.alerte)) ecrire(CD_C.alerte, alerte);
    if ((etat === E.recue && recueLe && recueLe <= limite) || (etat === E.annulee && (!commandeeLe || commandeeLe <= limite))) masquer.push(ligne);
    if (etat === E.aCommander) bilan.bons++;
    else if (etat === E.recue) bilan.recues++;
    else if (etat !== E.annulee) bilan.aRecevoir++;
    if (alerte) bilan.alertes[alerte].push((texte(CD_C.fournisseur) ? texte(CD_C.fournisseur).slice(0, 25) + ', ' : '') + 'ligne ' + ligne);
    if (!commandeeLe && !texte(CD_C.commandeeLe) && texte(CD_C.numero) && etat !== E.annulee && etat !== E.recue)
      remarques.push(ou + 'un n° de commande du fournisseur, mais pas de date « Commandée le » (tape « a » pour aujourd’hui).');
    if (!annulee && (famille === CD_FAM.portes || famille === CD_FAM.vitrage)) connues.forEach(n => registre[n].cde[famille].push({ etat: etat, alerte: alerte, code: sem.code || '', estimee: !!sem.estimee }));
  });
  // Les séries : le rappel court de leurs commandes, et ce qu'il reste à commander (le même calcul que la formule de À COMMANDER :
  // une série en sort seulement quand une commande RÉELLEMENT PARTIE — ni annulée, ni encore « à commander » — porte son numéro)
  const courante = plNomOnglet_(plLundi_(aujourdhui)), aCommander = {}, inconnus = {};
  aCommander[CD_FAM.portes] = []; aCommander[CD_FAM.vitrage] = [];
  const norm = e => plNorm_(e);
  ordre.forEach(n => {
    const x = registre[n], etat = norm(x.r[SR_C.etat - 1]);
    const active = etat !== norm(SR_ETATS.aValider) && etat !== norm(SR_ETATS.faite) && etat !== norm(SR_ETATS.annulee);
    const codes = srCodes_(x.r[SR_C.semaines - 1]), avenir = codes.filter(c => c >= courante);
    const prochaine = avenir.length ? avenir[0] : (codes.length ? codes[codes.length - 1] : '');
    const g = regles && regles[norm(x.type)];
    if (active && !g && x.type) inconnus[x.type] = true;
    [[CD_FAM.portes, SR_C.cdePortes, 'portes'], [CD_FAM.vitrage, SR_C.cdeVitrage, 'vitrage']].forEach(o => {
      const brut = x.r[o[1] - 1], actuel = plTexte_(brut), voulu = cdAffichage_(x.cde[o[0]], prochaine, !active);
      if ((!actuel || cdEstAffichage_(actuel)) && voulu !== actuel) affichages.push({ ligne: x.ligne, col: o[1], valeur: voulu, avant: actuel });
      const parties = x.cde[o[0]].filter(c => c.etat !== E.aCommander).length;
      if (active && g && g[o[2]] && !parties && String(brut === null || brut === undefined ? '' : brut).toLowerCase() !== CD_SANS) aCommander[o[0]].push(n);
    });
  });
  Object.keys(inconnus).forEach(t => remarques.push('Le type « ' + t.slice(0, 40) + ' » (onglet SÉRIES) n’est pas dans la liste de RÉGLAGES ATELIER : aucune commande ne sera proposée pour ses séries.'));
  return { ecritures: ecritures, affichages: affichages, remarques: remarques, masquer: masquer, aCommander: aCommander, bilan: bilan };
}
// Les formules des listes. Écrites avec « ; » (Sheet en français) ; srgFormule_ les repose avec « , » si le Sheet le demande.
// Ni { } ni QUERY (ils dépendent de la langue du Sheet). IFNA et non IFERROR : « (aucune) » quand la liste est vide, mais une
// vraie erreur (#REF!, #NAME?) reste visible.
function cdFormules_() {
  const col = n => String.fromCharCode(64 + n);
  const s = (a, b) => "'" + SR_ONGLETS.series + "'!" + col(a) + '2:' + col(b || a);
  const c = (a, b) => "'" + CD_ONGLETS.commandes + "'!" + col(a) + '2:' + col(b || a);
  const cFixe = a => "'" + CD_ONGLETS.commandes + "'!$" + col(a) + '$2:$' + col(a);
  const regl = a => "'" + SR_ONGLETS.reglages + "'!$" + col(a) + '$' + SR_R.lig1 + ':$' + col(a) + '$' + (SR_R.lig1 + SR_R.max - 1);
  const li = a => "'" + PL_ONGLETS.listes + "'!" + col(a) + PL_L.lig1 + ':' + col(a);
  const etat = c(CD_C.etat), E = CD_ETATS;
  // Une série est « à commander » : elle a un numéro ; elle n'est ni à valider, ni faite, ni annulée ; son type a la case cochée ;
  // sa case de SÉRIES ne dit pas « sans » ; aucune ligne de COMMANDES réellement partie ne porte son numéro pour cette famille.
  const aCommander = (famille, colRegle, colCase) => '=IFNA(CHOOSECOLS(SORT(FILTER(' + s(1, SR_C.remarque) + ';' + s(SR_C.numero) + '<>"";'
    + [SR_ETATS.aValider, SR_ETATS.faite, SR_ETATS.annulee].map(e => s(SR_C.etat) + '<>"' + e + '"').join(';') + ';'
    + 'COUNTIFS(' + regl(SR_R.colType) + ';' + s(SR_C.type) + ';' + regl(colRegle) + ';TRUE)>0;'
    + s(colCase) + '<>"' + CD_SANS + '";'
    + 'COUNTIFS(' + cFixe(CD_C.cles) + ';"*|"&' + s(SR_C.numero) + '&"|*";' + cFixe(CD_C.famille) + ';"' + famille + '";' + cFixe(CD_C.etat) + ';"<>' + E.annulee + '";'
    + cFixe(CD_C.etat) + ';"<>' + E.aCommander + '")=0);'
    + SR_C.semaine + ';TRUE);' + [SR_C.numero, SR_C.chantier, SR_C.type, SR_C.semaine, SR_C.prevu, SR_C.remarque].join(';') + ');"(aucune)")';
  const liste = (conditions, tri, croissant, colonnes) => '=IFNA(CHOOSECOLS(SORT(FILTER(' + c(1, CD_C.ref) + ';' + conditions.join(';') + ');' + tri + ';' + (croissant ? 'TRUE' : 'FALSE') + ');'
    + colonnes.join(';') + ');"(aucune)")';
  return {
    portes: aCommander(CD_FAM.portes, CD_R.colPortes, SR_C.cdePortes),
    vitrage: aCommander(CD_FAM.vitrage, CD_R.colVitrage, SR_C.cdeVitrage),
    // les bons prêts, pas partis (toutes familles) : les plus pressés en haut
    bons: liste([etat + '="' + E.aCommander + '"'], CD_C.besoin, true, [CD_C.besoin, CD_C.fournisseur, CD_C.famille, CD_C.chantier, CD_C.series, CD_C.resume, CD_C.bon, CD_C.alerte]),
    // les commandes parties, pas encore reçues en entier, triées par semaine de livraison (celles qui n'ont pas de semaine sont en bas)
    recevoir: liste([etat + '<>""', etat + '<>"' + E.recue + '"', etat + '<>"' + E.annulee + '"', etat + '<>"' + E.aCommander + '"'], CD_C.livraison, true,
      [CD_C.livraison, CD_C.besoin, CD_C.fournisseur, CD_C.famille, CD_C.chantier, CD_C.series, CD_C.resume, CD_C.numero, CD_C.commandeeLe, CD_C.etat, CD_C.alerte, CD_C.reliquat]),
    // les commandes reçues, la plus récente en haut
    recues: liste([etat + '="' + E.recue + '"'], CD_C.recueLe, false,
      [CD_C.recueLe, CD_C.fournisseur, CD_C.famille, CD_C.chantier, CD_C.series, CD_C.resume, CD_C.numero, CD_C.commandeeLe, CD_C.bl, CD_C.bon, CD_C.remarque]),
    calcul: '="Dernier calcul des états : "&\'' + CD_ONGLETS.commandes + '\'!' + col(CD_C.calcul) + '1',
    // la liste de choix des chantiers (« N° NOM »), dans RÉGLAGES ATELIER : les chantiers de l'onglet LISTES
    chantiers: '=IFNA(FILTER(' + li(PL_L.colNumero) + '&" "&' + li(PL_L.colNom) + ';' + li(PL_L.colNumero) + '<>"";' + li(PL_L.colNom) + '<>"");"")',
    // dans un onglet de semaine, à droite de « Séries de la semaine » : les deux cases de commande des mêmes séries, dans le même ordre
    semaine: nomOnglet => '=IFERROR(FILTER(' + s(SR_C.cdePortes, SR_C.cdeVitrage) + ';ISNUMBER(SEARCH("|' + nomOnglet + '|";' + s(SR_C.semaines) + ')));"")',
  };
}
// Les onglets de listes : où est chaque formule, avec son titre et ses en-têtes. dates = les colonnes (dans la liste) qui sont
// des jours ; rouge = la colonne (dans la liste) qui, remplie, met la ligne en rouge.
function cdListes_() {
  const f = cdFormules_(), serie = ['N°', 'Chantier', 'Type', 'Souhaitée', 'Prévu', 'Remarque'];
  return [
    { onglet: CD_ONGLETS.aCommander, quoi: 'ce qui n’est pas encore parti', listes: [
      { col: 1, famille: CD_FAM.portes, titre: 'PORTES À COMMANDER (en rouge : la série est déjà placée dans le planning)', entetes: serie, formule: f.portes, dates: [], rouge: 5 },
      { col: CD_L.colVitrage, famille: CD_FAM.vitrage, titre: 'VITRAGES À COMMANDER', entetes: serie, formule: f.vitrage, dates: [], rouge: 5 },
      { col: CD_L.colBons, titre: 'BONS PRÊTS, PAS PARTIS (toutes familles ; les plus pressés en haut)', entetes: ['Besoin', 'Fournisseur', 'Famille', 'Chantier', 'Série(s)', 'Résumé', 'Bon', 'Alerte'],
        formule: f.bons, compte: 'bons', dates: [], rouge: 8 }] },
    { onglet: CD_ONGLETS.recevoir, quoi: 'les commandes parties, pas encore reçues, triées par semaine de livraison', listes: [
      { col: 1, titre: 'COMMANDES À RECEVOIR (triées par semaine de livraison)',
        entetes: ['Livraison (ARC)', 'Besoin', 'Fournisseur', 'Famille', 'Chantier', 'Série(s)', 'Résumé', 'N° cde fournisseur', 'Commandée le', 'État', 'Alerte', 'Reliquat'],
        formule: f.recevoir, compte: 'aRecevoir', dates: [9], rouge: 11 }] },
    { onglet: CD_ONGLETS.recues, quoi: 'l’archive des commandes reçues', listes: [
      { col: 1, titre: 'COMMANDES REÇUES (la plus récente en haut)',
        entetes: ['Reçue le', 'Fournisseur', 'Famille', 'Chantier', 'Série(s)', 'Résumé', 'N° cde fournisseur', 'Commandée le', 'N° BL', 'Bon', 'Remarque'],
        formule: f.recues, compte: 'recues', dates: [1, 8] }] },
  ];
}
// « 2026-12-08 » → « 08/12/2026 »
function cdJjmmaaaa_(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4); }

// ══════════════════════════════════════════════════════════
// LES GESTES SUR LE SHEET (ss = le classeur « Planning Loué »)
// ══════════════════════════════════════════════════════════
// L'onglet COMMANDES, reconnu à sa ligne de titres EXACTE ; null sinon (pas installé, ou un autre onglet du même nom)
function cdgOnglet_(ss) {
  const sh = ss.getSheetByName(CD_ONGLETS.commandes);
  if (!sh) return null;
  try {
    const t = sh.getRange(1, 1, 1, CD_C.nb).getValues()[0];
    return CD_TITRES.every((x, i) => plTexte_(t[i]) === x) ? sh : null;
  } catch (err) { return null; }
}
function cdgLire_(sh) {
  const n = Math.min(CD_LIGNES_MAX, Math.max(0, sh.getLastRow() - 1));
  return n ? sh.getRange(2, 1, n, CD_C.nb).getValues() : [];
}
// Les règles par type, lues dans RÉGLAGES ATELIER (colonnes E, H et I)
function cdgRegles_(ss) {
  const sh = ss.getSheetByName(SR_ONGLETS.reglages);
  if (!sh || sh.getLastRow() < SR_R.lig1) return {};
  const n = Math.min(SR_R.max, sh.getLastRow() - SR_R.lig1 + 1);
  const v = sh.getRange(SR_R.lig1, SR_R.colType, n, CD_R.colVitrage - SR_R.colType + 1).getValues();
  return cdRegles_(v.map(r => [r[0], r[CD_R.colPortes - SR_R.colType], r[CD_R.colVitrage - SR_R.colType]]));
}
// Les listes dont le calcul a besoin : les chantiers (onglet LISTES), les familles et le délai (RÉGLAGES ATELIER), les fournisseurs
function cdgListes_(ss) {
  const L = { chantiers: cdChantiers_([]), familles: CD_FAMILLES_DEFAUT.slice(), fournisseurs: null, delaiEnvoi: CD_ENVOI_SEMAINES };
  try {
    const li = ss.getSheetByName(PL_ONGLETS.listes);
    if (li && li.getLastRow() >= PL_L.lig1) L.chantiers = cdChantiers_(li.getRange(PL_L.lig1, 1, Math.min(PL_L.max, li.getLastRow() - PL_L.lig1 + 1), PL_L.colNom).getValues()
      .map(r => ({ numero: plTexte_(r[PL_L.colNumero - 1]), nom: plTexte_(r[PL_L.colNom - 1]) })));
  } catch (err) { console.error('cdgListes_, chantiers :', err && err.message); }
  try {
    const re = ss.getSheetByName(SR_ONGLETS.reglages);
    if (re && re.getLastRow() >= SR_R.lig1) {
      const v = re.getRange(SR_R.lig1, CD_R.colFamille, Math.min(SR_R.max, re.getLastRow() - SR_R.lig1 + 1), CD_R.colValeur - CD_R.colFamille + 1).getValues();
      const familles = v.map(r => plTexte_(r[0])).filter((f, k, t) => f && t.indexOf(f) === k), n = Number(String(v[0][CD_R.colValeur - CD_R.colFamille]).replace(',', '.'));
      if (familles.length) L.familles = familles;
      if (n >= 1 && n <= 52) L.delaiEnvoi = Math.round(n);
    }
  } catch (err) { console.error('cdgListes_, réglages :', err && err.message); }
  try { if (typeof frgLire_ === 'function') L.fournisseurs = frgLire_(ss, L.familles); } catch (err) { console.error('cdgListes_, fournisseurs :', err && err.message); }
  return L;
}
// Le calcul, écrit dans COMMANDES et dans les deux cases de SÉRIES. options.masquer : masque aussi les lignes reçues ou annulées
// depuis 15 jours. Rend { ecrites, masquees, remarques, aCommander, bilan, listes }, ou null si les commandes ne sont pas installées.
// N'écrit que les cellules qui changent. Relit juste avant d'écrire : une LIGNE dont une case a changé depuis la lecture
// (quelqu'un a tapé, une ligne a été insérée ou supprimée) n'est pas écrite du tout — ce que Franck vient de taper n'est jamais
// remplacé par un calcul parti avant. Un second passage, tout de suite, rattrape ces lignes.
function cdgCalculer_(ss, aujourdhui, options) {
  let r = cdgCalculerUneFois_(ss, aujourdhui, options);
  if (r && r.sautees) { const r2 = cdgCalculerUneFois_(ss, aujourdhui, options); if (r2) { r2.ecrites += r.ecrites; r = r2; } }
  if (r && r.sautees) r.remarques.push('COMMANDES a bougé pendant le calcul : ' + r.sautees + ' ligne(s) n’ont pas été écrites cette fois, le prochain calcul rattrapera.');
  return r;
}
// La valeur d'une case, pour savoir si elle a changé entre deux lectures
function cdgBrut_(v) { return v && typeof v.getTime === 'function' ? 'd' + v.getTime() : typeof v + ':' + String(v); }
function cdgCalculerUneFois_(ss, aujourdhui, options) {
  const sh = cdgOnglet_(ss);
  if (!sh) return null;
  const reg = srgRegistre_(ss);
  if (!reg) return null;
  const listes = cdgListes_(ss);
  const lignes = cdgLire_(sh), r = cdCalculer_(lignes, reg.lignes, cdgRegles_(ss), aujourdhui, listes), remarques = r.remarques.slice();
  let ecrites = 0, sautees = 0;
  if (r.ecritures.length) {
    const maintenant = cdgLire_(sh), changee = {};
    r.ecritures.forEach(e => {
      if (changee[e.ligne] !== undefined) return;
      const avant = lignes[e.ligne - 2], la = maintenant[e.ligne - 2];
      changee[e.ligne] = !la || avant.some((v, k) => cdgBrut_(v) !== cdgBrut_(la[k]));
      if (changee[e.ligne]) sautees++;
    });
    r.ecritures.forEach(e => {
      if (changee[e.ligne]) return;
      // un texte qui commencerait comme une formule n'est jamais réécrit par le programme (il reste tel que tapé)
      if (!e.date && /^[=+\-@]/.test(String(e.valeur))) return;
      const c = sh.getRange(e.ligne, e.col);
      if (e.date) { const p = e.valeur.split('-').map(Number); c.setNumberFormat('dd/MM/yyyy').setValue(new Date(p[0], p[1] - 1, p[2])); }
      else c.setNumberFormat('@').setValue(e.valeur);
      ecrites++;
    });
  }
  if (r.affichages.length && !sautees) {
    const n = reg.lignes.length, maintenant = reg.sh.getRange(2, 1, n, SR_C.cdeVitrage).getValues();
    const meme = a => plTexte_(maintenant[a.ligne - 2][SR_C.numero - 1]) === plTexte_(reg.lignes[a.ligne - 2][SR_C.numero - 1]) && plTexte_(maintenant[a.ligne - 2][a.col - 1]) === a.avant;
    if (!r.affichages.every(meme)) remarques.push('SÉRIES a bougé pendant le calcul : le rappel des commandes n’a pas été écrit cette fois, le prochain calcul rattrapera.');
    else r.affichages.forEach(a => { reg.sh.getRange(a.ligne, a.col).setNumberFormat('@').setValue(a.valeur); ecrites++; });
  }
  try {
    const heure = Utilities.formatDate(new Date(), 'Europe/Paris', 'HH') + ' h ' + Utilities.formatDate(new Date(), 'Europe/Paris', 'mm');
    sh.getRange(1, CD_C.calcul - 1, 1, 2).setValues([['Dernier calcul', cdJjmmaaaa_(aujourdhui) + ' à ' + heure]]);
  } catch (err) { console.error('cdgCalculer_, heure du calcul :', err && err.message); }
  if (options && options.masquer && lignes.length && !sautees) {   // jamais d'après une lecture périmée
    sh.showRows(2, lignes.length);
    srGroupes_(r.masquer).forEach(g => sh.hideRows(g[0], g[1]));
  }
  return { ecrites: ecrites, sautees: sautees, masquees: sautees ? 0 : r.masquer.length, remarques: remarques, aCommander: r.aCommander, bilan: r.bilan, listes: listes };
}
// Une frappe dans COMMANDES. Le décochage DIRECT de « Reçu » — UNE seule case, qui était cochée juste avant (ancien = la valeur
// d'avant la frappe, donnée par Google pour une case seule) — efface « Reçue le » : c'est le seul cas où une date est effacée.
// Puis le calcul complet, sous le verrou du classeur : deux frappes rapprochées se calculent l'une après l'autre.
function cdgSurEdition_(ss, plage, aujourdhui, ancien) {
  const sh = cdgOnglet_(ss);
  if (!sh) {
    const fautif = cdgTitreFautif_(ss);
    if (fautif) { try { ss.toast(fautif, 'Commandes : plus rien n’est calculé', 20); } catch (err) { /* pas de message possible ici */ } }
    return 'pas installé';
  }
  const l1 = plage.getRow(), nl = plage.getNumRows();
  if (l1 + nl - 1 < 2) return 'titres';
  let verrou = null;
  try { verrou = LockService.getDocumentLock(); if (!verrou.tryLock(15000)) verrou = null; } catch (err) { verrou = null; }
  try {
    if (plage.getColumn() === CD_C.recu && plage.getNumColumns() === 1 && nl === 1 && l1 >= 2 && cdVrai_(ancien)) {
      const v = sh.getRange(l1, CD_C.recu, 1, 2).getValues()[0];   // « Reçue le » est juste à droite de « Reçu »
      if (!cdVrai_(v[0]) && plTexte_(v[1])) sh.getRange(l1, CD_C.recueLe).clearContent();
    }
    cdgCalculer_(ss, aujourdhui);
  } finally { if (verrou) { try { verrou.releaseLock(); } catch (err) { /* déjà rendu */ } } }
  return 'fait';
}
// Un onglet COMMANDES dont la ligne de titres a été changée : dit QUELLE case, et ce qu'elle doit contenir. '' si tout va bien
// (ou s'il n'y a pas d'onglet de ce nom).
function cdgTitreFautif_(ss) {
  const sh = ss.getSheetByName(CD_ONGLETS.commandes);
  if (!sh) return '';
  try {
    const t = sh.getRange(1, 1, 1, CD_C.nb).getValues()[0], k = CD_TITRES.findIndex((x, i) => plTexte_(t[i]) !== x);
    return k < 0 ? '' : 'Onglet ' + CD_ONGLETS.commandes + ', case ' + String.fromCharCode(65 + k) + '1 : le titre doit être « ' + CD_TITRES[k] + ' » (il y a « ' + plTexte_(t[k]).slice(0, 30)
      + ' »). Remets ce titre : tant qu’il est changé, les commandes ne sont plus calculées.';
  } catch (err) { return ''; }
}
// À l'ouverture du Sheet : le calcul, une fois par jour (les alertes « en retard », « ARC manquant », « à envoyer » changent avec
// les jours ; si le passage de nuit n'a pas tourné, l'ouverture rattrape)
function cdgOuverture_(ss, aujourdhui) {
  const sh = cdgOnglet_(ss);
  if (!sh) return 'pas installé';
  if (plTexte_(sh.getRange(1, CD_C.calcul).getValue()).slice(0, 10) === cdJjmmaaaa_(aujourdhui)) return 'déjà fait';
  cdgCalculer_(ss, aujourdhui);
  return 'fait';
}
// Toutes les lignes de COMMANDES redeviennent visibles (jusqu'au prochain passage de nuit ou « Vérifier l'atelier »)
function cdgAfficherTout_(ss) {
  const sh = cdgOnglet_(ss);
  if (!sh) return false;
  sh.showRows(2, Math.max(1, sh.getMaxRows() - 1));
  return true;
}
// Une formule, pour la comparer à celle que le programme a posée : Google peut la rendre avec « , » au lieu de « ; », et sans
// les apostrophes autour d'un nom d'onglet simple ('COMMANDES'!A2 → COMMANDES!A2)
function cdgFormuleNormale_(t) { return String(t).replace(/'/g, '').replace(/[;,]/g, ';').replace(/\s+/g, ' ').trim(); }
// La formule d'une règle de mise en forme (pour ne pas poser deux fois la même)
function cdgFormuleRegle_(regle) {
  try {
    if (regle && regle.formule !== undefined) return String(regle.formule);
    const c = regle.getBooleanCondition();
    return c ? String(c.getCriteriaValues()[0] || '') : '';
  } catch (err) { return ''; }
}
// Dans un onglet de semaine : les deux colonnes « Cde portes / Cde vitrage », à droite de « Séries de la semaine ».
// Posées si elles manquent ou ont été abîmées, et seulement si les commandes sont installées. Rend true si quelque chose a été posé.
function cdgPoserSemaine_(ss, sh) {
  const nom = sh.getName();
  if (!plLundiDeNom_(nom) || !cdgOnglet_(ss)) return false;
  const col = SR_S.colSemaine + SR_S.nbSemaine, voulue = cdFormules_().semaine(nom), normal = cdgFormuleNormale_;
  if (normal(sh.getRange(SR_S.ligFormule, col).getFormula()) === normal(voulue)) return false;
  const premiere = !sh.getRange(SR_S.ligEntetes, col).getValue();
  sh.getRange(SR_S.ligEntetes, col, 1, 2).setValues([['Cde portes', 'Cde vitrage']]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
  srgFormule_(sh.getRange(SR_S.ligFormule, col), voulue);
  if (premiere) {
    try {
      const zone = sh.getRange(SR_S.ligFormule, col, SR_S.lignesMiseEnForme, 2);
      sh.setColumnWidth(col, 150); sh.setColumnWidth(col + 1, 150);
      zone.setWrap(false);
      // « ⚠ » en tête : en rouge. Écrite sans séparateur de valeurs : elle vaut dans toutes les langues du Sheet.
      const alerte = SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=LEFT(' + String.fromCharCode(64 + col) + SR_S.ligFormule + ')="' + CD_ALERTE + '"')
        .setFontColor(PL_ROUGE).setBold(true).setRanges([zone]).build();
      sh.setConditionalFormatRules(sh.getConditionalFormatRules().concat([alerte]));
    } catch (err) { console.error('cdgPoserSemaine_, présentation :', err && err.message); }
  }
  return true;
}
// Un onglet de listes : créé s'il manque (titres, formules, mises en forme). Un onglet qui existe n'est jamais touché ici.
function cdgCreerListes_(ss, o, index) {
  const sh = ss.insertSheet(o.onglet, index), f = cdFormules_(), col = n => String.fromCharCode(64 + n);
  sh.getRange(CD_L.ligInfo, 1).setFormula(f.calcul).setFontStyle('italic');
  const regles = [];
  o.listes.forEach(l => {
    sh.getRange(CD_L.ligTitre, l.col).setValue(l.titre).setFontWeight('bold');
    sh.getRange(CD_L.ligEntetes, l.col, 1, l.entetes.length).setValues([l.entetes]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
    srgFormule_(sh.getRange(CD_L.ligFormule, l.col), l.formule);
    try {
      const n = CD_L.lignesMiseEnForme, zone = sh.getRange(CD_L.ligFormule, l.col, n, l.entetes.length);
      zone.setWrap(false);
      (l.dates || []).forEach(d => sh.getRange(CD_L.ligFormule, l.col + d - 1, n, 1).setNumberFormat('dd/MM/yyyy'));
      if (l.rouge) regles.push(SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$' + col(l.col + l.rouge - 1) + CD_L.ligFormule + '<>""').setFontColor(PL_ROUGE).setBold(true).setRanges([zone]).build());
      l.entetes.forEach((t, k) => sh.setColumnWidth(l.col + k, /Chantier|Fournisseur|Remarque|Prévu|Type|Résumé/.test(t) ? 190 : 110));
    } catch (err) { console.error('cdgCreerListes_, présentation :', err && err.message); }
  });
  try {
    if (regles.length) sh.setConditionalFormatRules(regles);
    sh.setFrozenRows(CD_L.ligEntetes);
    sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).protect().setDescription('Commandes d’atelier : liste remplie par formule (rien à y écrire)').setWarningOnly(true);
  } catch (err) { console.error('cdgCreerListes_, protection :', err && err.message); }
  return sh;
}
// Les listes de choix de COMMANDES (famille, chantier, fournisseur) : des AVERTISSEMENTS seulement, rien n'est jamais refusé
function cdgValidations_(ss, co) {
  const n = Math.max(1, co.getMaxRows() - 1), re = ss.getSheetByName(SR_ONGLETS.reglages), fo = ss.getSheetByName(CD_ONGLETS.fournisseurs);
  const choix = plage => SpreadsheetApp.newDataValidation().requireValueInRange(plage, true).setAllowInvalid(true).build();
  if (re) {
    co.getRange(2, CD_C.famille, n, 1).setDataValidation(choix(re.getRange(SR_R.lig1, CD_R.colFamille, SR_R.max, 1)));
    co.getRange(2, CD_C.chantier, n, 1).setDataValidation(choix(re.getRange(SR_R.lig1, CD_R.colChantiers, PL_L.max, 1)));
  }
  if (fo && typeof FR_C !== 'undefined' && frgOnglet_(ss)) co.getRange(2, CD_C.fournisseur, n, 1).setDataValidation(choix(fo.getRange(2, FR_C.nom, FR_LIGNES_MAX, 1)));
}
// Installer le suivi des commandes (une seule fois) : crée ce qui manque, ne remplace JAMAIS un onglet qui existe.
// Un onglet « COMMANDES » qui a d'autres titres n'est pas celui du programme : on s'arrête sans rien faire.
// Rend { faits: les lignes du bilan, cree: COMMANDES vient d'être créé, premiere: c'est la première installation allée au bout,
// aCommander: les séries sans commande }.
function cdgInstaller_(ss, aujourdhui) {
  const faits = [], se = ss.getSheetByName(SR_ONGLETS.series), re = ss.getSheetByName(SR_ONGLETS.reglages);
  const rien = t => ({ faits: [t], cree: false, premiere: false, aCommander: null });
  if (!se || !re) return rien('⚠ Les séries d’atelier ne sont pas installées : lance d’abord « Installer les séries d’atelier ». Rien n’a été fait.');
  let co = ss.getSheetByName(CD_ONGLETS.commandes), cree = false;
  if (co && !cdgOnglet_(ss)) return rien('⚠ Un onglet « ' + CD_ONGLETS.commandes + ' » existe déjà, mais sa ligne de titres n’est pas celle du programme. ' + cdgTitreFautif_(ss)
    + ' Si c’est un autre onglet que le suivi des commandes : renomme-le (par exemple « ' + CD_ONGLETS.commandes + ' ancien »), puis relance cette commande. Rien n’a été fait.');
  const col = c => String.fromCharCode(64 + c), entete = plage => plage.setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
  // 1. RÉGLAGES ATELIER : les règles par type (deux cases à cocher à droite de la liste des types), posées une seule fois
  if (!plTexte_(re.getRange(SR_R.ligTitres, CD_R.colPortes).getValue())) {
    entete(re.getRange(SR_R.ligTitres, CD_R.colPortes, 1, 2).setValues([['Commande de portes', 'Commande de vitrage']]));
    const zone = re.getRange(SR_R.lig1, CD_R.colPortes, SR_R.max, 2), types = re.getRange(SR_R.lig1, SR_R.colType, SR_R.max, 1).getValues();
    let n = 0;
    zone.insertCheckboxes();
    zone.setValues(types.map(t => { const d = CD_REGLES_DEFAUT[plNorm_(t[0])]; if (d) n++; return d ? d.slice() : [false, false]; }));
    try { re.setColumnWidth(CD_R.colPortes, 160); re.setColumnWidth(CD_R.colVitrage, 160); } catch (err) {}
    faits.push('✅ ' + SR_ONGLETS.reglages + ' : deux colonnes de cases à cocher (commande de portes, de vitrage), ' + n + ' type(s) cochés au départ. À relire.');
  } else faits.push('• ' + SR_ONGLETS.reglages + ' : les cases des commandes existaient déjà, pas touchées.');
  // 2. RÉGLAGES ATELIER : les familles, le réglage de l'alerte « à envoyer », la liste des chantiers (une formule)
  if (!plTexte_(re.getRange(SR_R.ligTitres, CD_R.colFamille).getValue())) {
    entete(re.getRange(SR_R.ligTitres, CD_R.colFamille).setValue('Familles de commandes'));
    re.getRange(SR_R.lig1, CD_R.colFamille, CD_FAMILLES_DEFAUT.length, 1).setNumberFormat('@').setValues(CD_FAMILLES_DEFAUT.map(f => [f]));
    entete(re.getRange(SR_R.ligTitres, CD_R.colReglage, 1, 2).setValues([['Réglage des commandes', 'Valeur']]));
    re.getRange(SR_R.lig1, CD_R.colReglage, 1, 2).setValues([['Bon prêt, pas parti : alerte « à envoyer » quand le besoin est dans moins de … semaines', CD_ENVOI_SEMAINES]]);
    entete(re.getRange(SR_R.ligTitres, CD_R.colChantiers).setValue('Chantiers (liste de choix de COMMANDES ; une formule : ne rien écrire)'));
    srgFormule_(re.getRange(SR_R.lig1, CD_R.colChantiers), cdFormules_().chantiers);
    try { [[CD_R.colFamille, 210], [CD_R.colReglage, 420], [CD_R.colChantiers, 300]].forEach(x => re.setColumnWidth(x[0], x[1])); } catch (err) {}
    faits.push('✅ ' + SR_ONGLETS.reglages + ' : ' + CD_FAMILLES_DEFAUT.length + ' familles de commandes (colonne ' + col(CD_R.colFamille) + '), le délai de l’alerte « à envoyer » (' + CD_ENVOI_SEMAINES
      + ' semaines, case ' + col(CD_R.colValeur) + SR_R.lig1 + ') et la liste des chantiers. « ' + CD_FAM.portes + ' » et « ' + CD_FAM.vitrage + ' » doivent garder ces noms.');
  } else faits.push('• ' + SR_ONGLETS.reglages + ' : les familles de commandes existaient déjà, pas touchées.');
  // 3. COMMANDES : le suivi
  if (!co) {
    co = ss.insertSheet(CD_ONGLETS.commandes, ss.getSheets().length);
    cree = true;
    co.getRange(1, 1, 1, CD_C.nb).setValues([CD_TITRES]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE).setWrap(true);
    co.setFrozenRows(1);
    try {
      const n = Math.max(1, co.getMaxRows() - 1), zone = co.getRange(2, 1, n, CD_C.ref), e = '$' + col(CD_C.etat) + '2', a = '$' + col(CD_C.alerte) + '2';
      // texte brut partout (un n° de commande, « 2027-S02 ») sauf les trois dates et les deux cases à cocher
      [[1, CD_C.recu - 1], [CD_C.recu + 1, CD_C.annulee - 1], [CD_C.annulee + 1, CD_C.nb]].forEach(x => co.getRange(2, x[0], n, x[1] - x[0] + 1).setNumberFormat('@'));
      [CD_C.commandeeLe, CD_C.arcLe, CD_C.recueLe].forEach(c => co.getRange(2, c, n, 1).setNumberFormat('dd/MM/yyyy'));
      [CD_C.recu, CD_C.annulee].forEach(c => co.getRange(2, c, n, 1).insertCheckboxes());
      const regle = (formule, fn, plage) => fn(SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(formule)).setRanges([plage || zone]).build();
      co.setConditionalFormatRules([
        regle('=' + e + '="' + CD_ETATS.annulee + '"', x => x.setFontColor(SR_GRIS).setStrikethrough(true)),
        regle('=' + e + '="' + CD_ETATS.recue + '"', x => x.setFontColor(SR_GRIS)),
        regle('=' + a + '<>""', x => x.setFontColor(PL_ROUGE).setBold(true), co.getRange(2, CD_C.alerte, n, 1)),   // l'alerte : en rouge gras
        regle('=' + a + '<>""', x => x.setFontColor(PL_ROUGE)),                                                   // et toute sa ligne en rouge
      ]);
      [[CD_C.fournisseur, 170], [CD_C.famille, 130], [CD_C.chantier, 200], [CD_C.series, 120], [CD_C.resume, 220], [CD_C.numero, 130], [CD_C.livraison, 100], [CD_C.besoin, 90],
        [CD_C.etat, 150], [CD_C.alerte, 150], [CD_C.reliquat, 150], [CD_C.bon, 180], [CD_C.remarque, 220], [CD_C.ref, 170], [CD_C.calcul, 170]].forEach(x => co.setColumnWidth(x[0], x[1]));
      co.getRange(1, CD_C.etat, co.getMaxRows(), 2).protect().setDescription('Commandes : état et alerte, écrits par le programme').setWarningOnly(true);
      co.getRange(1, CD_C.ref, co.getMaxRows(), CD_C.nb - CD_C.ref + 1).protect().setDescription('Commandes : colonnes techniques, écrites par le programme').setWarningOnly(true);
    } catch (err) { faits.push('⚠ Onglet ' + CD_ONGLETS.commandes + ' : présentation incomplète (' + err.message + ').'); }
    faits.push('✅ Onglet ' + CD_ONGLETS.commandes + ' créé (le suivi unique, toutes familles : une ligne par commande).');
  } else faits.push('• Onglet ' + CD_ONGLETS.commandes + ' : il existait déjà, pas touché.');
  // 4. Les trois onglets de listes : À COMMANDER juste avant COMMANDES, les deux autres après
  cdListes_().forEach(o => {
    if (ss.getSheetByName(o.onglet)) { faits.push('• Onglet ' + o.onglet + ' : il existait déjà, pas touché.'); return; }
    const place = ss.getSheets().map(x => x.getName()).indexOf(CD_ONGLETS.commandes);
    cdgCreerListes_(ss, o, o.onglet === CD_ONGLETS.aCommander && place > -1 ? place : ss.getSheets().length);
    faits.push('✅ Onglet ' + o.onglet + ' créé (' + o.quoi + ' ; des formules : rien à y écrire).');
  });
  // 5. FOURNISSEURS (lot 16 C2), puis les listes de choix de COMMANDES. Posées tant que l'installation n'est pas allée au bout
  //    (case X1 vide) : une installation coupée en route se rattrape en la relançant.
  try { if (typeof frgInstaller_ === 'function') frgInstaller_(ss).forEach(x => faits.push(x)); }
  catch (err) { faits.push('⚠ Onglet ' + CD_ONGLETS.fournisseurs + ' : il n’a pas pu être créé (' + err.message + ').'); }
  let finie = false;
  try { finie = !!plTexte_(co.getRange(1, CD_C.installe).getValue()); } catch (err) { finie = false; }
  if (!finie) { try { cdgValidations_(ss, co); } catch (err) { faits.push('⚠ Onglet ' + CD_ONGLETS.commandes + ' : les listes de choix n’ont pas pu être posées (' + err.message + ').'); } }
  // 6. Dans SÉRIES : « ⚠ » en rouge dans les deux cases de commande (une seule fois)
  try {
    const regles = se.getConditionalFormatRules();
    if (!regles.some(r => cdgFormuleRegle_(r).indexOf(CD_ALERTE) > -1)) {
      const zone = se.getRange(2, SR_C.cdePortes, Math.max(1, se.getMaxRows() - 1), 2);
      se.setConditionalFormatRules(regles.concat([SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=LEFT(' + col(SR_C.cdePortes) + '2)="' + CD_ALERTE + '"')
        .setFontColor(PL_ROUGE).setBold(true).setRanges([zone]).build()]));
    }
  } catch (err) { faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : la couleur du « ⚠ » n’a pas pu être posée (' + err.message + ').'); }
  // 7. Les semaines déjà créées, puis un premier calcul
  let posees = 0;
  ss.getSheets().forEach(sh => { try { if (cdgPoserSemaine_(ss, sh)) posees++; } catch (err) { console.error('cdgInstaller_, semaine :', err && err.message); } });
  if (posees) faits.push('✅ « Cde portes » et « Cde vitrage » posées à droite de ' + posees + ' semaine(s).');
  const r = cdgCalculer_(ss, aujourdhui);
  if (r) faits.push('• Premier calcul fait : à commander — ' + cdResume_(r.aCommander) + '.');
  // 8. L'installation est allée au bout : c'est noté (la relance ne repose plus rien, et ne repose plus la question du premier jour)
  if (!finie) { try { co.getRange(1, CD_C.installe).setValue('Installé le ' + cdJjmmaaaa_(aujourdhui)); } catch (err) { console.error('cdgInstaller_, marque :', err && err.message); } }
  return { faits: faits, cree: cree, premiere: !finie, aCommander: r ? r.aCommander : null };
}
// La reprise du premier jour : les séries en cours qui sortiraient toutes dans À COMMANDER reçoivent « sans » dans leur case
// (seulement une case VIDE). Franck efface ensuite « sans » sur les quelques séries réellement à commander. Rend le nombre de cases.
function cdgMarquerSans_(ss, aujourdhui) {
  const r = cdgCalculer_(ss, aujourdhui), reg = srgRegistre_(ss);
  if (!r || !reg) return 0;
  let n = 0;
  [[CD_FAM.portes, SR_C.cdePortes], [CD_FAM.vitrage, SR_C.cdeVitrage]].forEach(o => {
    const voulus = {};
    r.aCommander[o[0]].forEach(x => { voulus[x] = true; });
    reg.lignes.forEach((l, i) => {
      const lu = srLireNumero_(l[SR_C.numero - 1]);
      if (!lu || lu.reste || !voulus[lu.numero] || plTexte_(l[o[1] - 1])) return;
      reg.sh.getRange(i + 2, o[1]).setNumberFormat('@').setValue(CD_SANS);
      voulus[lu.numero] = false; n++;
    });
  });
  cdgCalculer_(ss, aujourdhui);
  return n;
}
// « portes : H-0016, H-0017 ; vitrages : aucune »
function cdResume_(aCommander) {
  const liste = l => (l && l.length ? l.slice(0, 15).join(', ') + (l.length > 15 ? '… (' + l.length + ')' : '') : 'aucune');
  return 'portes : ' + liste(aCommander[CD_FAM.portes]) + ' ; vitrages : ' + liste(aCommander[CD_FAM.vitrage]);
}
// Vérifier l'atelier, côté commandes : refait le calcul, masque les lignes anciennes, repose une formule effacée ou cassée,
// compare ce que À COMMANDER affiche à son propre calcul, et dit ce qui est à regarder. Rend null si rien n'est installé.
function cdgVerifier_(ss, aujourdhui) {
  if (!cdgOnglet_(ss)) {
    const restes = [CD_ONGLETS.commandes, CD_ONGLETS.aCommander, CD_ONGLETS.recevoir, CD_ONGLETS.recues].filter(n => ss.getSheetByName(n));
    const fautif = cdgTitreFautif_(ss);
    return restes.length ? { ecrites: 0, masquees: 0, resume: '', remarques: [fautif || 'Onglet ' + CD_ONGLETS.commandes + ' introuvable : les commandes d’atelier ne sont plus calculées. '
      + 'Menu Planning Loué → Installer les commandes d’atelier.'] } : null;
  }
  let posees = 0;
  ss.getSheets().forEach(sh => { try { if (cdgPoserSemaine_(ss, sh)) posees++; } catch (err) { console.error('cdgVerifier_, semaine :', err && err.message); } });
  const r = cdgCalculer_(ss, aujourdhui, { masquer: true });
  if (!r) return null;
  const remarques = r.remarques.slice(), normal = cdgFormuleNormale_, A = CD_ALERTES, b = r.bilan;
  const dire = (alerte, texte) => { const l = b.alertes[alerte]; if (l.length) remarques.push(l.length + ' commande(s) ' + texte + ' : ' + l.slice(0, 10).join(' ; ') + (l.length > 10 ? '…' : '') + '.'); };
  dire(A.semaine, 'avec une semaine à vérifier (écris-la en entier, par exemple 2027-S02)');
  dire(A.remplacee, 'remplacée(s) par un nouveau bon : coche « Annulée »');
  dire(A.retard, 'en retard');
  dire(A.arcModifie, 'dont l’ARC a changé (la remarque dit la nouvelle semaine)');
  dire(A.arcManquant, 'sans ARC depuis ' + CD_ARC_JOURS + ' jours');
  dire(A.habituelDepasse, 'sans ARC, au-delà du délai habituel du fournisseur');
  dire(A.plusLong, 'dont l’ARC annonce plus long que d’habitude');
  dire(A.apresBesoin, 'annoncée(s) après le besoin');
  dire(A.aEnvoyer, 'prête(s) mais pas partie(s), alors que le besoin approche');
  if (b.fournisseursInconnus.length) remarques.push('COMMANDES : fournisseur(s) absent(s) de l’onglet ' + CD_ONGLETS.fournisseurs + ' : ' + b.fournisseursInconnus.slice(0, 10).join(', ') + '.');
  if (b.famillesInconnues.length) remarques.push('COMMANDES : famille(s) absente(s) de la liste de ' + SR_ONGLETS.reglages + ' : ' + b.famillesInconnues.slice(0, 10).join(', ') + '.');
  if (b.derniere - 1 >= CD_LIGNES_MAX * 0.8) remarques.push('COMMANDES approche de sa limite (' + (b.derniere - 1) + ' lignes sur ' + CD_LIGNES_MAX + ' lues) : fais l’archive de l’année (guide du planning, « Archiver les commandes »).');
  // FOURNISSEURS : ce qui est à corriger (doublon, famille inconnue…)
  if (!ss.getSheetByName(CD_ONGLETS.fournisseurs)) remarques.push('Onglet ' + CD_ONGLETS.fournisseurs + ' introuvable : menu Planning Loué → Installer les commandes d’atelier (le recrée, sans rien toucher d’autre).');
  else if (r.listes.fournisseurs) r.listes.fournisseurs.problemes.slice(0, 10).forEach(p => remarques.push(p));
  else remarques.push('Onglet ' + CD_ONGLETS.fournisseurs + ' : sa ligne de titres a été changée ; il n’est plus lu (les titres sont dans le guide du planning).');
  // La liste de choix des chantiers (RÉGLAGES ATELIER) : sa formule est remise si elle a été effacée
  try {
    const re = ss.getSheetByName(SR_ONGLETS.reglages), voulue = cdFormules_().chantiers;
    if (re && plTexte_(re.getRange(SR_R.ligTitres, CD_R.colChantiers).getValue()) && normal(re.getRange(SR_R.lig1, CD_R.colChantiers).getFormula()) !== normal(voulue)) {
      srgFormule_(re.getRange(SR_R.lig1, CD_R.colChantiers), voulue);
      remarques.push(SR_ONGLETS.reglages + ' : la formule de la liste des chantiers avait été effacée ; elle est remise.');
    }
  } catch (err) { console.error('cdgVerifier_, chantiers :', err && err.message); }
  try { SpreadsheetApp.flush(); } catch (err) { /* les listes seront lues telles qu'elles sont */ }
  cdListes_().forEach(o => {
    const sh = ss.getSheetByName(o.onglet);
    if (!sh) { remarques.push('Onglet ' + o.onglet + ' introuvable : menu Planning Loué → Installer les commandes d’atelier (le recrée, sans rien toucher d’autre).'); return; }
    o.listes.forEach(l => {
      const c = sh.getRange(CD_L.ligFormule, l.col);
      if (normal(c.getFormula()) !== normal(l.formule)) {
        srgFormule_(c, l.formule);
        remarques.push('Onglet ' + o.onglet + ' : une formule avait été effacée ou cassée ; elle est remise (ne rien écrire dans cet onglet).');
      }
      // Ce que la liste affiche, comparé au calcul du programme : une formule que Google calculerait mal ne passe pas inaperçue
      const n = Math.max(1, sh.getLastRow() - CD_L.ligFormule + 1), vues = sh.getRange(CD_L.ligFormule, l.col, n, 1).getDisplayValues().map(x => plTexte_(x[0])).filter(Boolean);
      if (vues.length && vues[0].charAt(0) === '=') return;                 // formule pas encore calculée
      if (vues.length && vues[0].charAt(0) === '#') { remarques.push('Onglet ' + o.onglet + ' : une formule affiche une erreur (' + vues[0].slice(0, 12) + ').'
        + (l.famille ? ' D’après le calcul, à commander : ' + (r.aCommander[l.famille].join(', ') || 'aucune') + '.' : '')); return; }
      if (!l.famille) {
        // une liste de commandes : le NOMBRE de lignes affichées doit être celui du calcul (une ligne compte dès qu'une de ses cases est remplie)
        const bloc = sh.getRange(CD_L.ligFormule, l.col, n, l.entetes.length).getDisplayValues(), nb = bloc.filter(x => x.some(y => plTexte_(y)) && plTexte_(x[0]) !== '(aucune)').length;
        if (r.sautees === 0 && nb !== b[l.compte]) remarques.push('Onglet ' + o.onglet + ' (' + l.titre.split(' (')[0].toLowerCase() + ') : ' + nb + ' ligne(s) affichée(s), ' + b[l.compte]
          + ' d’après le calcul. La formule ne donne pas la bonne liste : copie cette ligne à Claude.');
        return;
      }
      const voulues = r.aCommander[l.famille].slice().sort(), nom = o.onglet + ' (' + l.famille.toLowerCase() + ')';
      if (vues.filter(v => v !== '(aucune)').sort().join('|') !== voulues.join('|')) remarques.push(nom + ' n’affiche pas la même liste que le calcul. D’après le calcul, à commander : ' + (voulues.join(', ') || 'aucune') + '.');
    });
  });
  return { ecrites: r.ecrites, masquees: r.masquees, posees: posees, remarques: remarques, resume: 'Commandes : ' + b.nb + ' ligne(s), ' + r.ecrites + ' cellule(s) mise(s) à jour, ' + r.masquees
    + ' ligne(s) ancienne(s) masquée(s). À commander — ' + cdResume_(r.aCommander) + ' ; bons prêts, pas partis : ' + b.bons + '.' };
}

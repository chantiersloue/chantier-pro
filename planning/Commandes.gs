// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — LE SUIVI UNIQUE DES COMMANDES, toutes familles (lot 16 C1)
//
// Ce fichier est recopié dans les DEUX programmes du planning (outils/construire-planning.js), après Series.gs et avant
// Fournisseurs.gs. Il contient les règles (« cd…_ » : des calculs, testés sans Google) et les gestes sur le Sheet (« cdg…_ »).
//
// CE QUI EST DANS LE SHEET « Planning Loué » :
//   - COMMANDES : le suivi, une ligne par commande, toutes familles (portes, vitrage, panneaux, bois, quincaillerie…). Ce
//     programme y complète la frappe (« b12 » → « B0012 », le chantier, le besoin, « a » → la date du jour, « 2 » → « 2027-S02 »)
//     et y écrit DEUX colonnes en MOTS FIXES : l'état (où en est la commande) et l'alerte (ce qui ne va pas, en rouge).
//   - À COMMANDER : les séries sans commande partie (deux listes ÉCRITES PAR LE PROGRAMME depuis le planning 1.9 : une case à
//     cocher « Commandée » crée la ligne dans COMMANDES) et les bons prêts pas partis (écrits par le programme aussi
//     depuis le planning 1.26 : ligne « ➕ », case « Commandée »). CDE REÇUES : l'historique
//     des commandes reçues (une formule). L'onglet CDE À RECEVOIR est supprimé au planning 1.9 : tout se suit dans COMMANDES.
//   - RÉGLAGES ATELIER : colonnes H et I, deux cases à cocher par type (ce type demande une commande de portes, de vitrage) ;
//     colonne K, la liste des familles ; M et N, le réglage de l'alerte « à envoyer » ; P, la liste des chantiers (une formule).
//   - SÉRIES, colonnes « Portes commandées » et « Vitrage commandé » (planning 1.9) : une CASE À COCHER pour les séries dont le
//     type demande une commande. Cochée : la ligne est créée dans COMMANDES. La case suit ensuite COMMANDES (cochée = une
//     commande réellement partie porte le numéro de la série). « sans » : rien à commander. Un autre texte tapé là n'est
//     jamais effacé. Le RAPPEL court (« ▸ commandée », « ⚠ ARC manquant ») est écrit dans deux colonnes de suivi, à droite.
// RÈGLES : aucun programme ne SUPPRIME une ligne de COMMANDES (une ligne ancienne est masquée) ; aucune date n'est effacée par
// un calcul ; l'état et l'alerte ne sont écrits que par UN SEUL calcul (cdCalculer_), rejoué en entier. Les lignes ne sont
// DÉPLACÉES que par le rangement (cdgRanger_ : les reçues sous les commandes en cours), lancé seulement aux moments calmes
// — la nuit, « Vérifier l'atelier », le menu « Ranger les commandes » —, jamais pendant une frappe, par un tri de Google sur
// une colonne technique « Ordre », contrôlé avant et après : aucune ligne n'est perdue ni écrasée.
// Sans l'onglet COMMANDES (reconnu à sa ligne de titres exacte), rien de tout cela ne tourne.
// RIEN N'EST ENVOYÉ À PERSONNE par ce programme. Aucun nom réel, aucun identifiant ici : le dépôt est public.
// Plan : docs/lot16c-plan.md.
// ═══════════════════════════════════════════════════════════════════════════════
const CD_VERSION = 'Commandes d’atelier 3.0';
const CD_ONGLETS = { commandes: 'COMMANDES', aCommander: 'À COMMANDER', recues: 'CDE REÇUES', fournisseurs: 'FOURNISSEURS' };
const CD_RECEVOIR_ANCIEN = 'CDE À RECEVOIR';      // la liste par formule des versions 1.0 à 1.8 : supprimée au planning 1.9
const CD_TITRES = ['Commandée le', 'Fournisseur', 'Famille', 'Chantier', 'Série(s)', 'Résumé', 'N° devis', 'N° cde fournisseur', 'ARC reçu le', 'Livraison (ARC)', 'Besoin',
  'État', 'Alerte', 'Reçu', 'Reçue le', 'N° BL', 'Reliquat', 'Bon', 'Annulée', 'Remarque', 'Réf.', 'Séries (ne pas modifier)', 'Signal (ne pas modifier)'];
// Les colonnes de COMMANDES ; « calcul » : la case (ligne 1) où est notée l'heure du dernier calcul.
// « Réf. » et « Signal » sont réservées aux commandes venues d'un skill ou d'une demande de prix (lots C3 et C4).
const CD_C = { commandeeLe: 1, fournisseur: 2, famille: 3, chantier: 4, series: 5, resume: 6, devis: 7, numero: 8, arcLe: 9, livraison: 10, besoin: 11, etat: 12, alerte: 13,
  recu: 14, recueLe: 15, bl: 16, reliquat: 17, bon: 18, annulee: 19, remarque: 20, ref: 21, cles: 22, signal: 23, nb: 23, installe: 24, calcul: 26, ordre: 27 };
// (AA, colonne 27 : « Ordre », la colonne technique du rangement — planning 1.9)
const CD_ORDRE_TITRE = 'Ordre (ne pas modifier)';
// Les cases qu'on remplit dans une ligne de commande : une ligne qui n'en a aucune (et ni « Reçu » ni « Annulée ») est VIDE
const CD_SAISIE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 15, 16, 17, 18, 20, 21];
const CD_SIGNAL_CASE = 'case';     // dans « Signal » : la ligne a été créée par une case à cocher (elle peut être retirée tant que rien n'y est tapé)
const CD_AUCUNE = '(aucune)';
// (planning 1.27) la case « N° BL » d'une commande reçue dont le BL manque : orange pâle (celui de la fenêtre de fabrication)
const CD_FOND_SANS_BL = '#FFDDB5';
// (planning 1.29) dans À COMMANDER, une série FAITE dont la commande n'est pas partie : « faite le JJ/MM » en remarque
const CD_A_FAITE = 'faite';
// (planning 1.30, demande de Franck du 18/12/2026) les couleurs des lignes de PORTES et VITRAGES À COMMANDER : un texte foncé sur un fond pâle.
// VERT : la série est faite ; BLEU : placée dans la grille, pas encore faite ; NOIR (sans fond) : pas placée ; VIOLET : une saisie libre.
const CD_VERT = '#38761D', CD_BLEU = '#1155CC', CD_VIOLET = '#674EA7', CD_FOND_DE = { '#38761d': '#D9EAD3', '#1155cc': '#CFE2F3', '#674ea7': '#D9D2E9' };
const CD_AILLEURS = 'rangée ailleurs dans cet onglet';      // une ligne grisée dont la commande est toujours à commander
const CD_LEGENDE = 'vert : série faite ; bleu : placée, pas encore faite ; noir : pas placée ; violet : saisie libre';
// (planning 1.32) LE BLOC « SUITES À DONNER », au-dessus des listes : une ligne par série faite dont la suite attend une réponse
const CD_S = { cols: 11, serie: 0, commande: 1, rien: 2, quoi: 3, suite: 4, remarque: 5, numero: 10 };
const CD_SUITES_DEBUT = 'SUITES À DONNER';
const CD_SUITES_TITRE = CD_SUITES_DEBUT + ' — une série est faite : coche ce que tu fais de sa suite (une seule case par ligne)';
const CD_SUITES_ENTETES = ['Créer la série', 'Créer la commande', 'Rien', 'Série faite', 'Suite', 'Remarque', '', '', '', '', 'N°'];
const CD_ORANGE = '#B45F06', CD_ORANGE_FOND = '#FCE5CD', CD_S_VIDE = '—';      // CD_S_VIDE : le « N° » d'une ligne « (aucune) »
const CD_FOND_PARTIELLE = '#FCE5CD';      // une commande reçue en partie (reliquat) : en orange, elle reste dans les commandes en cours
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
// (planning 1.13, réponse de Franck du 14/12/2026) L'ALERTE SE LIT DANS « ÉTAT », en mots courts : « commandée — ⚠ ARC manquant ».
// La VALEUR de la case reste le mot fixe de l'état (« commandée ») : les listes, les couleurs, le point du lundi et les skills la
// comparent telle quelle. Les mots de l'alerte sont AFFICHÉS par le format de la case (@" — ⚠ ARC manquant"), jamais écrits dedans.
const CD_ALERTES_COURTES = { 'après le besoin': 'livraison après le besoin', 'estimée après le besoin': 'livraison estimée après le besoin' };
function cdFormatEtat_(alerte) {
  if (!alerte) return '@';
  const mots = String(CD_ALERTES_COURTES[alerte] || alerte).replace(/"/g, '');
  return '@" — ⚠ ' + mots + '"';
}
const CD_ESTIMEE = ' ?';           // écrit après une semaine de livraison ESTIMÉE d'après le délai habituel (« 2027-S03 ? ») : pas un ARC
const CD_TOLERANCE_SEMAINES = 1;   // un ARC à une semaine de plus que d'habitude n'est pas signalé
const CD_SANS = 'sans';            // tapé dans « Commande portes » de SÉRIES : rien à commander pour cette série
const CD_SANS_RELIQUAT = ['0', 'ras', 'non', '-', '—', 'aucun', 'rien', 'neant'];   // dans « Reliquat » : il ne manque rien
const CD_ARC_JOURS = 5;            // jours du lundi au vendredi après la commande ; au-delà, sans ARC : « ARC manquant »
const CD_ENVOI_SEMAINES = 4;       // un bon prêt, pas parti : « à envoyer » quand le besoin est dans moins de 4 semaines (réglable)
const CD_MASQUER_JOURS = 15;       // une commande annulée depuis 15 jours : sa ligne est masquée, jamais supprimée
const CD_MASQUER_RECUES_JOURS = 90; // une commande reçue depuis 3 mois : masquée dans COMMANDES (elle reste dans CDE REÇUES, l'historique)
const CD_LIGNES_MAX = 5000;        // lignes lues dans COMMANDES, au plus ; « Vérifier l'atelier » prévient à 4 000
// La semaine tapée en court (« 2 ») : l'année est celle qui met la semaine entre 8 semaines avant et 43 semaines après la commande
// (52 semaines en tout : une seule année possible). Une semaine écrite en entier est acceptée jusqu'à 78 semaines après.
const CD_FENETRE = { avant: 8, apres: 43, apresEcrit: 78 };
// RÉGLAGES ATELIER : H, I = les deux cases à cocher des types ; K = les familles ; M, N = le réglage ; P = les chantiers (formule)
// (planning 1.9) U, V = les listes de choix « type de portes à commander », « type de vitrage à commander »
const CD_R = { colPortes: 8, colVitrage: 9, colFamille: 11, colReglage: 13, colValeur: 14, colChantiers: 16, colTypesPortes: 21, colTypesVitrage: 22 };
const CD_TYPES_TITRES = ['Types de portes à commander (liste de choix)', 'Types de vitrage à commander (liste de choix)'];
const CD_TYPES_PORTES_DEFAUT = ['Alvéolaire', 'Distribution', 'Palière + communs'];
// Les règles posées à l'installation, d'après le nom du type (sans accent, en minuscules) : [portes, vitrage]. Franck les corrige.
const CD_REGLES_DEFAUT = { 'huisseries': [true, false], 'portes interieures / blocs-portes': [true, false], 'portes vitrees': [true, true], 'chassis vitres': [false, true] };
// Les onglets de listes : ligne 1 = l'heure du dernier calcul, ligne 2 = le titre, ligne 3 = les en-têtes, ligne 4 = la formule
const CD_L = { ligInfo: 1, ligTitre: 2, ligEntetes: 3, ligFormule: 4, lignesMiseEnForme: 500 };
// Les deux listes de À COMMANDER écrites par le programme (planning 1.9) : six colonnes, dans cet ordre
const CD_A = { cols: 6, commandee: 0, sans: 1, numero: 2, chantier: 3, type: 4, remarque: 5, max: 300 };
const CD_A_COMMANDEE = 'Commandée';
const CD_A_FAIT = '✓';             // devant la remarque d'une ligne de À COMMANDER qui n'est plus à commander (elle reste en place, grisée, jusqu'à la nuit)
const CD_GESTES_MAX = 20;          // cases de commande prises en une seule frappe (sélection cochée d'un coup, collage)
const CD_PROTECTION_LISTE = 'Commandes d’atelier : liste remplie par formule (rien à y écrire)';
const CD_MARQUE = '▸', CD_ALERTE = '⚠';

// ══════════════════════════════════════════════════════════
// LES RÈGLES (aucun service de Google)
// ══════════════════════════════════════════════════════════
// Une case cochée (ou « oui », « x » tapé à la place de la case)
function cdVrai_(v) { return v === true || /^(true|vrai|oui|x)$/i.test(plTexte_(v)); }
// Les numéros de série d'une case : « b12 B13, B0044 » → { numeros: ['B0012', 'B0013', 'B0044'], illisibles: [], propre, douteux }
// (planning 1.25, demande de Franck du 17/12/2026) Tout ce qui n'est pas un numéro B est un ANCIEN NUMÉRO, d'avant l'appli
// (« illisibles » : sans lien avec SÉRIES) : il est gardé tel que tapé (« 24/113 » reste entier) et n'est pas une faute.
//   propre = le texte à écrire dans la case : seuls les numéros B y sont mis au propre ;
//   douteux = ce qui ressemble à un numéro B mal tapé (« B12x », « B 12 ») : signalé, sinon le lien avec la série manquerait sans un mot.
function cdSeries_(texte) {
  const brut = plTexte_(texte), numeros = [], illisibles = [], lire = m => { const lu = srLireNumero_(m); return lu && !lu.reste ? lu.numero : ''; };
  brut.split(/[\s,;+]+/).forEach(bloc => {
    const mots = bloc.split('/').filter(Boolean);
    if (!mots.some(lire)) { if (bloc) illisibles.push(bloc); return; }
    mots.forEach(m => { const n = lire(m); if (!n) illisibles.push(m); else if (numeros.indexOf(n) < 0) numeros.push(n); });
  });
  const propre = !illisibles.length ? numeros.join(' ') : (!numeros.length ? brut : brut.replace(/[^\s,;+\/]+/g, m => lire(m) || m));
  const douteux = illisibles.filter(m => /^B-?\d/i.test(m)).concat((brut.match(/(?:^|[\s,;+\/])B\s+\d+/gi) || []).map(m => m.replace(/^[\s,;+\/]+/, '')));
  return { numeros: numeros, illisibles: illisibles, propre: propre, douteux: douteux };
}
// La colonne technique : « |B0012|B0013| » (une formule y cherche « |B0012| » sans confondre avec « B00123 »)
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
// Planning 1.9 : un RELIQUAT rempli garde la commande « reçue partiellement », même « Reçu » coché : elle reste dans les
// commandes en cours jusqu'à ce que le reliquat soit effacé (ou remplacé par « ras », « 0 »).
function cdEtat_(c) {
  if (c.annulee) return CD_ETATS.annulee;
  if (c.reliquat) return CD_ETATS.partielle;
  if (c.recu) return CD_ETATS.recue;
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
// Une ligne de COMMANDES vide (ou vidée) : ni « Reçu », ni « Annulée », aucune case de saisie remplie
function cdVide_(r) { return !cdVrai_(r[CD_C.recu - 1]) && !cdVrai_(r[CD_C.annulee - 1]) && !CD_SAISIE.some(k => plTexte_(r[k - 1])); }
// L'ORDRE VOULU DES LIGNES DE COMMANDES (planning 1.9 ; planning 1.31, demande de Franck du 18/12/2026), de haut en bas :
//   1. les commandes PASSÉES pas encore reçues (« commandée », « ARC reçu », reçue en partie), de la plus ancienne « Commandée le » à la
//      plus récente : la dernière commande passée est juste au-dessus des commandes pas encore passées (sans date lisible : en tête) ;
//   2. les commandes PAS ENCORE PASSÉES (« à commander »), dans l'ordre où elles sont ;
//   3. les commandes REÇUES, la plus récente d'abord ;
//   4. les annulées ; les lignes vides tout en bas.
// (planning 1.27) Une commande reçue descend même sans N° BL (sa case est alors orange) ; avec un reliquat, elle reste avec les
// commandes passées. lignes = COMMANDES sans les titres.
// Rend { ordre: [les lignes remplies, dans l'ordre voulu (0 = la première ligne de données)], cles: [le rang de chaque ligne,
// '' pour une ligne vide], deplacees: le nombre de lignes qui changent de place }.
function cdOrdre_(lignes) {
  const remplies = [];
  (lignes || []).forEach((r, i) => {
    if (cdVide_(r)) return;
    const annulee = cdVrai_(r[CD_C.annulee - 1]), recue = !annulee && cdVrai_(r[CD_C.recu - 1]) && !cdReliquat_(r[CD_C.reliquat - 1]);
    // passée : le même sens que cdEtat_ (une date de commande LISIBLE, un ARC, une livraison annoncée, une réception en partie)
    const passee = !annulee && !recue && (cdVrai_(r[CD_C.recu - 1]) || !!srIso_(r[CD_C.commandeeLe - 1]) || [CD_C.arcLe, CD_C.livraison].some(c => plTexte_(r[c - 1])) || cdReliquat_(r[CD_C.reliquat - 1]));
    remplies.push({ i: i, groupe: annulee ? 4 : (recue ? 3 : (passee ? 1 : 2)), le: recue ? srIso_(r[CD_C.recueLe - 1]) : (passee ? srIso_(r[CD_C.commandeeLe - 1]) : '') });
  });
  const voulu = remplies.slice().sort((a, b) => a.groupe - b.groupe
    || (a.groupe === 1 && a.le !== b.le ? (a.le < b.le ? -1 : 1) : 0) || (a.groupe === 3 && a.le !== b.le ? (a.le < b.le ? 1 : -1) : 0) || a.i - b.i);
  const cles = (lignes || []).map(() => '');
  voulu.forEach((x, k) => { cles[x.i] = k + 1; });
  return { ordre: voulu.map(x => x.i), cles: cles, deplacees: voulu.filter((x, k) => x.i !== k).length };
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
// Rend { ecritures: [{ ligne, col, valeur, date }] (dans COMMANDES), affichages: [{ ligne, col, valeur, avant }] (dans SÉRIES :
//        le rappel, colonnes de suivi), cases: [{ ligne, col, voulue: true | false | '' (pas de case), avant }] (dans SÉRIES :
//        les deux cases à cocher), remarques, masquer: [lignes], aCommander: { Portes: [numéros], Vitrage: [numéros] },
//        details: { Portes: [{ numero, chantier, type, remarque, placee }], Vitrage: […] } (les lignes de À COMMANDER), bilan }.
// listes.suivi (planning 1.9) : SÉRIES a ses colonnes de suivi ; sans elles, rien n'est écrit dans SÉRIES.
// Une date n'est écrite que si sa case est vide (ou porte « a ») ; aucune n'est effacée.
function cdCalculer_(lignes, series, regles, aujourdhui, listes) {
  const ecritures = [], affichages = [], cases = [], remarques = [], masquer = [], E = CD_ETATS, A = CD_ALERTES, L = listes || {};
  const chantiers = L.chantiers || { parNom: {}, parNumero: {} }, familles = L.familles && L.familles.length ? L.familles : CD_FAMILLES_DEFAUT;
  const fournisseurs = L.fournisseurs && L.fournisseurs.nb ? L.fournisseurs : null, delai = L.delaiEnvoi > 0 ? L.delaiEnvoi : CD_ENVOI_SEMAINES;
  const bilan = { nb: 0, derniere: 1, bons: 0, aRecevoir: 0, recues: 0, alertes: {}, fournisseursInconnus: [], famillesInconnues: [] };   // derniere = la dernière ligne remplie
  const bons = [], suivi = {};         // (planning 1.26) les lignes « à commander », telles que le calcul les laisse ; et, pour chaque ligne, ce qu'elle est
  const formats = {}, etats = {};      // (planning 1.13) ligne → format de la case « État » (l'alerte en mots courts), et l'état donné
  Object.keys(A).forEach(k => { bilan.alertes[A[k]] = []; });
  const registre = {}, ordre = [];
  (series || []).forEach((r, i) => {
    const lu = srLireNumero_(r[SR_C.numero - 1]);
    if (!lu || lu.reste || registre[lu.numero]) return;
    const placees = srCodes_(r[SR_C.semaines - 1]).slice().sort(), souhaitee = plTexte_(r[SR_C.semaine - 1]);
    registre[lu.numero] = { ligne: i + 2, r: r, chantier: plTexte_(r[SR_C.chantier - 1]), type: plTexte_(r[SR_C.type - 1]), cde: {}, souhaitee: souhaitee,
      besoin: placees[0] || (/^\d{4}-S\d{2}$/.test(souhaitee) && plLundiDeNom_(souhaitee) ? souhaitee : '') };   // la première semaine placée, sinon la semaine souhaitée
    // (planning 1.29) une série FAITE : sa semaine de fabrication est passée, elle ne dit plus quand ses portes doivent arriver.
    // Le « Besoin » de sa commande est alors ce que Franck tape (sinon : toujours « livraison après le besoin »).
    if (plNorm_(r[SR_C.etat - 1]) === plNorm_(SR_ETATS.faite)) registre[lu.numero].besoin = '';
    registre[lu.numero].cde[CD_FAM.portes] = []; registre[lu.numero].cde[CD_FAM.vitrage] = [];
    ordre.push(lu.numero);
  });
  const limite = plDecaler_(aujourdhui, -CD_MASQUER_JOURS), limiteRecues = plDecaler_(aujourdhui, -CD_MASQUER_RECUES_JOURS);
  const noter = (liste, nom) => { if (liste.indexOf(nom) < 0) liste.push(nom); };
  (lignes || []).forEach((r, i) => {
    const ligne = i + 2, cel = c => r[c - 1], texte = c => plTexte_(cel(c)), ou = 'COMMANDES, ligne ' + ligne + ' : ', debut = ecritures.length;
    const ecrire = (col, valeur, date) => ecritures.push({ ligne: ligne, col: col, valeur: valeur, date: !!date });
    const recu = cdVrai_(cel(CD_C.recu)), annulee = cdVrai_(cel(CD_C.annulee));
    if (cdVide_(r)) {   // une ligne vide (ou vidée) : plus rien du programme
      [CD_C.etat, CD_C.alerte, CD_C.cles, CD_C.signal].forEach(c => { if (texte(c)) ecrire(c, ''); });
      return;
    }
    bilan.nb++; bilan.derniere = ligne;
    // 1. Les séries : « b12 » → « B0012 »
    const s = cdSeries_(cel(CD_C.series));
    if (s.propre !== texte(CD_C.series)) ecrire(CD_C.series, s.propre);
    if (cdCles_(s.numeros) !== texte(CD_C.cles)) ecrire(CD_C.cles, cdCles_(s.numeros));
    if (s.douteux.length) remarques.push(ou + '« ' + s.douteux.join(' ').slice(0, 30) + ' » ressemble à un numéro B mal écrit (attendu : B12, collé ; B12 B13 pour plusieurs séries).');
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
    formats[ligne] = cdFormatEtat_(alerte); etats[ligne] = etat;
    // (planning 1.26) la ligne après ce calcul (un texte qui commence comme une formule n'est pas réécrit : il reste tel quel)
    const apres = r.slice();
    ecritures.slice(debut).forEach(e => { if (!e.date && !/^[=+\-@]/.test(String(e.valeur))) apres[e.col - 1] = e.valeur; });
    const vu = cdBonVu_(apres);
    suivi[ligne] = { cle: cdBonCle_(vu), etat: etat, famille: famille, libre: cdLibreCle_(cdLibreVu_(vu)) };
    if (etat === E.aCommander) bons.push({ ligne: ligne, v: vu, famille: famille, numeros: s.numeros });
    if ((etat === E.recue && recueLe && recueLe <= limiteRecues) || (etat === E.annulee && (!commandeeLe || commandeeLe <= limite))) masquer.push(ligne);
    if (etat === E.aCommander) bilan.bons++;
    else if (etat === E.recue) bilan.recues++;
    else if (etat !== E.annulee) bilan.aRecevoir++;
    if (alerte) bilan.alertes[alerte].push((texte(CD_C.fournisseur) ? texte(CD_C.fournisseur).slice(0, 25) + ', ' : '') + 'ligne ' + ligne);
    if (!commandeeLe && !texte(CD_C.commandeeLe) && texte(CD_C.numero) && etat !== E.annulee && etat !== E.recue)
      remarques.push(ou + 'un n° de commande du fournisseur, mais pas de date « Commandée le » (tape « a » pour aujourd’hui).');
    if (!annulee && (famille === CD_FAM.portes || famille === CD_FAM.vitrage)) connues.forEach(n => registre[n].cde[famille].push({ etat: etat, alerte: alerte, code: sem.code || '', estimee: !!sem.estimee }));
  });
  // Les séries : le rappel court de leurs commandes (colonnes de suivi), la case à cocher de chaque famille, et ce qu'il reste à
  // commander : une série en sort seulement quand une commande RÉELLEMENT PARTIE — ni annulée, ni encore « à commander » — porte
  // son numéro, ou quand sa case dit « sans ».
  // (planning 1.29, demande de Franck du 18/12/2026) UNE SÉRIE FAITE Y RESTE AUSSI : les portes sont souvent commandées des mois
  // après la fabrication des huisseries. Seules les séries annulées et « à valider » n'y sont jamais. Une série faite depuis
  // longtemps (masquée dans SÉRIES, sortie de PRÉVISION ATELIER) est toujours lue ici : le calcul lit toutes les lignes de SÉRIES.
  const courante = plNomOnglet_(plLundi_(aujourdhui)), aCommander = {}, details = {}, inconnus = {}, raisons = {};
  aCommander[CD_FAM.portes] = []; aCommander[CD_FAM.vitrage] = []; details[CD_FAM.portes] = []; details[CD_FAM.vitrage] = [];
  raisons[CD_FAM.portes] = {}; raisons[CD_FAM.vitrage] = {};      // pourquoi une série n'est plus à commander : « commandée » ou « sans »
  const norm = e => plNorm_(e);
  ordre.forEach(n => {
    const x = registre[n], etat = norm(x.r[SR_C.etat - 1]);
    const faite = etat === norm(SR_ETATS.faite), active = !faite && etat !== norm(SR_ETATS.aValider) && etat !== norm(SR_ETATS.annulee);
    const suivie = active || faite;        // sa commande est suivie : la case de SÉRIES et la liste de À COMMANDER
    const codes = srCodes_(x.r[SR_C.semaines - 1]), avenir = codes.filter(c => c >= courante);
    const prochaine = avenir.length ? avenir[0] : (codes.length ? codes[codes.length - 1] : '');
    const g = regles && regles[norm(x.type)];
    if (suivie && !g && x.type) inconnus[x.type] = true;
    [[CD_FAM.portes, SR_C.cdePortes, 'portes', SR_X.suiviPortes, SR_X.typePortes], [CD_FAM.vitrage, SR_C.cdeVitrage, 'vitrage', SR_X.suiviVitrage, SR_X.typeVitrage]].forEach(o => {
      const brut = x.r[o[1] - 1], estCase = brut === true || brut === false, actuel = estCase ? '' : plTexte_(brut);
      const sans = actuel.toLowerCase() === CD_SANS, ancien = cdEstAffichage_(actuel);       // ancien : un rappel d'avant le planning 1.9
      const parties = x.cde[o[0]].filter(c => c.etat !== E.aCommander).length, demande = !!(g && g[o[2]]);
      if (L.suivi) {
        const voulu = cdAffichage_(x.cde[o[0]], prochaine, !active), ecrit = plTexte_(x.r[o[3] - 1]);
        if (voulu !== ecrit) affichages.push({ ligne: x.ligne, col: o[3], valeur: voulu, avant: ecrit });
        // La case : jamais sur « sans » ni sur un texte tapé par Franck. Série active ou faite dont le type demande cette commande
        // (ou qui en a déjà une) : une case, cochée si une commande est réellement partie. Sinon : pas de case (une série annulée
        // garde la sienne).
        let voulue = null;
        if (estCase || !actuel || ancien) {
          if (suivie && (demande || x.cde[o[0]].length)) voulue = parties > 0;
          else if (active || ancien) voulue = '';
        }
        // orpheline : une case COCHÉE sans commande. Le calcul ordinaire ne la décoche JAMAIS (c'est peut-être le clic que le
        // programme n'a pas encore pris) ; seuls les moments calmes la décochent, en le disant.
        if (voulue !== null && (voulue === '' ? (estCase || actuel !== '') : brut !== voulue)) cases.push({ ligne: x.ligne, col: o[1], voulue: voulue, avant: brut,
          orpheline: brut === true && voulue === false, faite: faite, numero: n, famille: o[0] });
      }
      if (suivie && demande && (sans || parties)) raisons[o[0]][n] = sans ? CD_SANS : E.commandee;
      if (suivie && demande && !parties && !sans) {
        aCommander[o[0]].push(n);
        const precision = plTexte_(x.r[SR_P.precision - 1]), le = faite ? srIso_(x.r[SR_C.faiteLe - 1]) : '';
        // une série faite : « faite le 15/12 » devant sa remarque (la fabrication est finie, il ne manque que la commande)
        const finie = faite ? CD_A_FAITE + (le ? ' le ' + le.slice(8, 10) + '/' + le.slice(5, 7) + (le.slice(0, 4) !== String(aujourdhui).slice(0, 4) ? '/' + le.slice(0, 4) : '') : '') : '';
        details[o[0]].push({ numero: n, chantier: [x.chantier, x.type + (precision ? ' — ' + precision : '')].filter(Boolean).join(' — '), type: plTexte_(x.r[o[4] - 1]),
          remarque: [finie, plTexte_(x.r[SR_C.remarque - 1])].filter(Boolean).join(' — '), faite: faite, placee: codes.length > 0, tri: (faite ? '1 ' : '0 ') + (/^\d{4}-S\d{2}$/.test(x.souhaitee) ? x.souhaitee : '9999-S99') + ' ' + n });      // les séries faites après les autres
      }
    });
  });
  [CD_FAM.portes, CD_FAM.vitrage].forEach(f => details[f].sort((a, b) => (a.tri < b.tri ? -1 : a.tri > b.tri ? 1 : 0)));
  // (planning 1.30) LES SAISIES LIBRES RANGÉES DANS LEUR FAMILLE : une ligne « à commander » de famille Portes ou Vitrage va dans la liste de
  // sa famille (libres) ; les autres familles restent dans AUTRES À COMMANDER (autres). PAS DE DOUBLON : si elle porte le numéro d'une
  // série qui est déjà dans cette liste, elle n'a pas de ligne à elle (cocher « Commandée » sur la série date cette ligne : cdgCase_).
  // La ligne de la série le dit dans sa remarque (« saisie libre : COMMANDES, ligne 4 ») : Franck sait qu'aucune ligne ne sera créée.
  const libres = {}, autres = [], tenues = {};
  libres[CD_FAM.portes] = []; libres[CD_FAM.vitrage] = [];
  bons.forEach(b => {
    if (!libres[b.famille]) { autres.push(b); return; }
    const listees = b.numeros.filter(n => aCommander[b.famille].indexOf(n) > -1);
    if (listees.length) { listees.forEach(n => { const k = b.famille + '|' + n; (tenues[k] = tenues[k] || []).push(b.ligne); }); return; }
    libres[b.famille].push({ ligne: b.ligne, v: cdLibreVu_(b.v), tri: b.v[CD_B.besoin - 1] });
  });
  [CD_FAM.portes, CD_FAM.vitrage].forEach(f => details[f].forEach(x => {
    const l = tenues[f + '|' + x.numero];
    if (l) x.remarque = [x.remarque, 'saisie libre : ' + CD_ONGLETS.commandes + ', ligne ' + l.join(', ')].filter(Boolean).join(' — ');
  }));
  Object.keys(inconnus).forEach(t => remarques.push('Le type « ' + t.slice(0, 40) + ' » (onglet SÉRIES) n’est pas dans la liste de RÉGLAGES ATELIER : aucune commande ne sera proposée pour ses séries.'));
  return { ecritures: ecritures, affichages: affichages, cases: cases, remarques: remarques, masquer: masquer, aCommander: aCommander, details: details, raisons: raisons, numeros: ordre, bilan: bilan, formats: formats, etats: etats, bons: bons, suivi: suivi, libres: libres, autres: autres };
}
// Les formules des listes. Écrites avec « ; » (Sheet en français) ; srgFormule_ les repose avec « , » si le Sheet le demande.
// Ni { } ni QUERY (ils dépendent de la langue du Sheet). IFNA et non IFERROR : « (aucune) » quand la liste est vide, mais une
// vraie erreur (#REF!, #NAME?) reste visible.
// Planning 1.8 : CHOOSECOLS est appliqué AU TABLEAU, avant FILTER, jamais à son résultat. Essayé chez Google le 10/12/2026 :
// quand FILTER ne trouve rien (#N/A), SORT rend #N/A (IFNA écrit « (aucune) »), mais CHOOSECOLS rend #VALUE!, qu'IFNA
// laisse passer : toutes les listes VIDES affichaient « #VALUE! ». La colonne du tri doit donc être une des colonnes montrées.
function cdFormules_() {
  const col = n => String.fromCharCode(64 + n);
  const c = (a, b) => "'" + CD_ONGLETS.commandes + "'!" + col(a) + '2:' + col(b || a);
  const li = a => "'" + PL_ONGLETS.listes + "'!" + col(a) + PL_L.lig1 + ':' + col(a);
  const etat = c(CD_C.etat), E = CD_ETATS;
  const rang = (colonnes, tri) => { const k = colonnes.indexOf(tri) + 1; if (!k) throw new Error('cdFormules_ : la colonne du tri doit être une des colonnes montrées'); return k; };
  const liste = (conditions, tri, croissant, colonnes) => '=IFNA(SORT(FILTER(CHOOSECOLS(' + c(1, CD_C.ref) + ';' + colonnes.join(';') + ');' + conditions.join(';') + ');'
    + rang(colonnes, tri) + ';' + (croissant ? 'TRUE' : 'FALSE') + ');"(aucune)")';
  return {
    // les bons prêts, pas partis (toutes familles) : les plus pressés en haut
    bons: liste([etat + '="' + E.aCommander + '"'], CD_C.besoin, true, [CD_C.besoin, CD_C.fournisseur, CD_C.famille, CD_C.chantier, CD_C.series, CD_C.resume, CD_C.bon, CD_C.alerte]),
    // les commandes reçues, la plus récente en haut
    recues: liste([etat + '="' + E.recue + '"'], CD_C.recueLe, false,
      [CD_C.recueLe, CD_C.fournisseur, CD_C.famille, CD_C.chantier, CD_C.series, CD_C.resume, CD_C.numero, CD_C.commandeeLe, CD_C.bl, CD_C.bon, CD_C.remarque]),
    calcul: '="Dernier calcul des états : "&\'' + CD_ONGLETS.commandes + '\'!' + col(CD_C.calcul) + '1',
    // la liste de choix des chantiers (« N° NOM »), dans RÉGLAGES ATELIER : les chantiers de l'onglet LISTES
    chantiers: '=IFNA(FILTER(' + li(PL_L.colNumero) + '&" "&' + li(PL_L.colNom) + ';' + li(PL_L.colNumero) + '<>"";' + li(PL_L.colNom) + '<>"");"")',
  };
}
// Les onglets de listes : où est chaque formule, avec son titre et ses en-têtes. dates = les colonnes (dans la liste) qui sont
// des jours ; rouge = la colonne (dans la liste) qui, remplie, met la ligne en rouge.
function cdListes_() {
  const f = cdFormules_(), serie = t => [CD_A_COMMANDEE, 'Rien à commander', 'N°', 'Chantier — désignation', t, 'Remarque'];
  return [
    { onglet: CD_ONGLETS.aCommander, quoi: 'ce qui n’est pas encore parti', listes: [
      // planning 1.9 et 1.26 : trois listes ÉCRITES PAR LE PROGRAMME (programme: true) ; planning 1.28 : l'une sous l'autre, dans cet ordre.
      // debut = ce qui fait reconnaître le titre ; la 5e colonne des en-têtes fait reconnaître la ligne d'en-têtes
      { famille: CD_FAM.portes, debut: 'PORTES À COMMANDER', titre: 'PORTES À COMMANDER — coche « Commandée » : la commande est notée dans COMMANDES (' + CD_LEGENDE + ')',
        entetes: serie('Type de portes ✎'), programme: true, colTypes: CD_R.colTypesPortes, colCase: SR_C.cdePortes, colType: SR_X.typePortes },
      { famille: CD_FAM.vitrage, debut: 'VITRAGES À COMMANDER', titre: 'VITRAGES À COMMANDER (' + CD_LEGENDE + ')', entetes: serie('Type de vitrage ✎'), programme: true, colTypes: CD_R.colTypesVitrage,
        colCase: SR_C.cdeVitrage, colType: SR_X.typeVitrage },
      { debut: 'AUTRES À COMMANDER', titre: 'AUTRES À COMMANDER — les saisies libres des autres familles : quincaillerie, panneaux, bois… (les plus pressées en haut ; en rouge : une alerte)',
        entetes: [CD_A_COMMANDEE, 'Besoin', 'Famille', 'Chantier', 'Résumé', 'Remarque', 'Fournisseur', 'Série(s)', 'Alerte', 'Bon', 'Ligne'], programme: true }] },
    { onglet: CD_ONGLETS.recues, quoi: 'l’historique des commandes reçues', listes: [
      { col: 1, titre: 'COMMANDES REÇUES (la plus récente en haut)',
        entetes: ['Reçue le', 'Fournisseur', 'Famille', 'Chantier', 'Série(s)', 'Résumé', 'N° cde fournisseur', 'Commandée le', 'N° BL', 'Bon', 'Remarque'],
        formule: f.recues, compte: 'recues', dates: [1, 8] }] },
  ];
}
// La lettre d'une colonne (27 → « AA »)
function cdCol_(n) { let s = ''; for (let k = n; k > 0; k = Math.floor((k - 1) / 26)) s = String.fromCharCode(65 + (k - 1) % 26) + s; return s; }
// « 2026-12-08 » → « 08/12/2026 »
function cdJjmmaaaa_(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4); }

// ══════════════════════════════════════════════════════════
// LES GESTES SUR LE SHEET (ss = le classeur « Planning Loué »)
// ══════════════════════════════════════════════════════════
// L'onglet COMMANDES, reconnu à sa ligne de titres EXACTE ; null sinon (pas installé, ou un autre onglet du même nom)
// PLANNING 1.11 (demande de Franck du 11/12/2026) — LA VUE DE COMMANDES, ALLÉGÉE. « N° devis », « Alerte » et « Bon » sont
// CACHÉES, jamais supprimées : les skills remplissent « N° devis » et « Bon », le calcul et le point du lundi lisent « Alerte ».
// (planning 1.25) « Besoin » est REMONTRÉE, étroite : elle est déjà juste avant « État ». Sans série, c'est Franck qui la tape. Aucune colonne ne change de numéro. « Alerte » cachée, « Reçu » se retrouve juste après « État » : élargie, en couleur.
// Le retard se voit dans « État » : la ligne en rouge, la case « État » en rouge gras — pour les deux alertes de retard seulement
// (les autres alertes restent dans la colonne cachée et dans le point du lundi).
const CD_CACHEES = [CD_C.devis, CD_C.alerte, CD_C.bon];
const CD_LARGEUR_BESOIN = 80;
// La note posée sur le titre « Besoin » : elle dit comment la remplir, et elle retient que la colonne a déjà été remontrée (si
// Franck la recache ensuite, elle le reste)
const CD_NOTE_BESOIN = 'Sans série : tape la semaine (« 3 » → 2027-S03). Avec une série B… : écrite par le programme.';
const CD_RETARDS = [CD_ALERTES.retard, CD_ALERTES.habituelDepasse];
const CD_FOND_RECU = '#D9EAD3', CD_FOND_RECU_TITRE = '#93C47D', CD_LARGEUR_RECU = 90, CD_LARGEUR_ETAT = 300;
// La formule des deux règles « en retard » (une somme de comparaisons : aucun séparateur d'arguments, qui change avec la langue du Sheet)
function cdFormuleRetard_() { const a = '$' + cdCol_(CD_C.alerte) + '2'; return '=' + CD_RETARDS.map(x => '(' + a + '="' + x + '")').join('+'); }
// Les règles de couleur de COMMANDES pour les alertes : la ligne en rouge, la case « État » en rouge gras
function cdgReglesRetard_(co) {
  const n = Math.max(1, co.getMaxRows() - 1), regle = () => SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(cdFormuleRetard_());
  return [regle().setFontColor(PL_ROUGE).setBold(true).setRanges([co.getRange(2, CD_C.etat, n, 1)]).build(),
    regle().setFontColor(PL_ROUGE).setRanges([co.getRange(2, 1, n, CD_C.ref)]).build()];
}
// (planning 1.27) « N° BL » vide sur une commande reçue (un produit plutôt que ET() : aucun séparateur, qui change avec la langue du Sheet)
function cdFormuleSansBl_() { return '=($' + cdCol_(CD_C.etat) + '2="' + CD_ETATS.recue + '")*($' + cdCol_(CD_C.bl) + '2="")'; }
// La vue : colonnes cachées, « Reçu » large et en couleur. Rend rien ; lève une erreur si Google refuse.
function cdgVue_(co) {
  CD_CACHEES.forEach(c => co.hideColumns(c));
  co.setColumnWidth(CD_C.recu, CD_LARGEUR_RECU);
  // (planning 1.13) « État » porte aussi l'alerte en mots courts (« ARC reçu — ⚠ livraison après le besoin ») : plus large
  if (co.getColumnWidth(CD_C.etat) < CD_LARGEUR_ETAT) co.setColumnWidth(CD_C.etat, CD_LARGEUR_ETAT);
  co.getRange(2, CD_C.recu, Math.max(1, co.getMaxRows() - 1), 1).setBackground(CD_FOND_RECU);
  co.getRange(1, CD_C.recu).setBackground(CD_FOND_RECU_TITRE).setFontWeight('bold');
}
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
  listes.suivi = !!reg.aSuivi;
  const lignes = cdgLire_(sh), r = cdCalculer_(lignes, reg.lignes, cdgRegles_(ss), aujourdhui, listes), remarques = r.remarques.slice();
  // (planning 1.32) les suites à donner, lues dans la colonne AI de SÉRIES (null : colonne pas posée, le bloc n'est pas touché)
  r.suites = srSuitesVues_(reg);
  if (r.suites && options && options.suiteDecocher) r.suites.decocher = options.suiteDecocher;
  if (!reg.aSuivi) remarques.push('Onglet ' + SR_ONGLETS.series + ' : les colonnes du planning 1.9 (suivi des commandes) ne sont pas posées. Lance « Vérifier l’atelier » : '
    + 'd’ici là, les cases à cocher des commandes ne sont pas mises à jour.');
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
  // (planning 1.13) l'alerte affichée dans « État » : un seul appel pour lire les formats, un seul pour les écrire s'ils ont changé.
  // Une ligne qui a bougé pendant le calcul garde son format : le calcul suivant le refera.
  if (!sautees && r.bilan.derniere >= 2) {
    try {
      const n = r.bilan.derniere - 1, plage = sh.getRange(2, CD_C.etat, n, 1), avant = plage.getNumberFormats();
      // (relecture du 14/12) une ligne insérée ou déplacée pendant le calcul : la colonne « État » relue n'est plus celle que le
      // calcul vient de donner ; rien n'est écrit, le calcul suivant le fera
      const maintenant = plage.getValues(), bouge = maintenant.some((l, i) => plTexte_(l[0]) !== (r.etats[i + 2] || ''));
      if (bouge) throw new Error('COMMANDES a bougé pendant le calcul');
      const voulus = avant.map((f, i) => [r.formats[i + 2] || (plTexte_(lignes[i] && lignes[i][CD_C.etat - 1]) ? '@' : f[0])]);
      if (voulus.some((v, i) => v[0] !== avant[i][0])) plage.setNumberFormats(voulus);
    } catch (err) { console.error('commandes, alertes dans État :', err && err.message); }
  }
  if ((r.affichages.length || r.cases.length) && !sautees) {
    const n = reg.lignes.length, maintenant = reg.sh.getRange(2, 1, n, SR_X.suiviVitrage).getValues();
    const memeSerie = a => plTexte_(maintenant[a.ligne - 2][SR_C.numero - 1]) === plTexte_(reg.lignes[a.ligne - 2][SR_C.numero - 1]);
    const meme = a => memeSerie(a) && plTexte_(maintenant[a.ligne - 2][a.col - 1]) === a.avant;
    if (!r.affichages.every(meme)) remarques.push('SÉRIES a bougé pendant le calcul : le rappel des commandes n’a pas été écrit cette fois, le prochain calcul rattrapera.');
    else r.affichages.forEach(a => { reg.sh.getRange(a.ligne, a.col).setNumberFormat('@').setValue(a.valeur); ecrites++; });
    // Planning 1.9 : les cases à cocher. Une case qui a changé depuis la lecture (Franck vient de la cocher) n'est pas touchée.
    // … ni une frappe dans COMMANDES (options.decocher : une commande vient d'être annulée ou effacée, sa case doit suivre)
    const calme = !!(options && options.masquer), decocher = calme || !!(options && options.decocher);
    r.cases.forEach(a => {
      if (!memeSerie(a) || cdgBrut_(maintenant[a.ligne - 2][a.col - 1]) !== cdgBrut_(a.avant)) return;
      if (a.orpheline) {
        // (1.29) sur une série faite : seulement aux moments calmes, où c'est dit (jamais sans un mot, à une frappe dans COMMANDES)
        if (!decocher || (a.faite && !calme)) return;
        if (calme) remarques.push(SR_ONGLETS.series + ', ' + a.numero + ' : la case « ' + (a.famille === CD_FAM.vitrage ? 'Vitrage commandé' : 'Portes commandées') + ' » était cochée, sans commande dans '
          + CD_ONGLETS.commandes + ' : elle est décochée. Recoche-la pour créer la commande.');
      }
      const p = reg.sh.getRange(a.ligne, a.col);
      if (a.voulue === '') { p.clearDataValidations(); p.clearContent(); }
      else {
        if (a.avant !== true && a.avant !== false) { p.clearContent(); p.setNumberFormat('General'); p.insertCheckboxes(); }
        p.setValue(a.voulue);
      }
      ecrites++;
    });
  }
  // Planning 1.9 : les deux listes de À COMMANDER (écrites seulement si elles changent)
  if (!sautees) { try { const a = cdgACommander_(ss, r, !!(options && options.masquer)); if (a) ecrites += a.ecrites; } catch (err) { console.error('cdgCalculer_, À COMMANDER :', err && err.message); } }
  try {
    const heure = Utilities.formatDate(new Date(), 'Europe/Paris', 'HH') + ' h ' + Utilities.formatDate(new Date(), 'Europe/Paris', 'mm');
    sh.getRange(1, CD_C.calcul - 1, 1, 2).setValues([['Dernier calcul', cdJjmmaaaa_(aujourdhui) + ' à ' + heure]]);
  } catch (err) { console.error('cdgCalculer_, heure du calcul :', err && err.message); }
  if (options && options.masquer && lignes.length && !sautees) {   // jamais d'après une lecture périmée
    sh.showRows(2, lignes.length);
    srGroupes_(r.masquer).forEach(g => sh.hideRows(g[0], g[1]));
  }
  // Planning 1.6 : le signal « matériel » de l'onglet PRÉVISION ATELIER suit les deux cases de commande qui viennent d'être écrites
  if (typeof pagAlertes_ === 'function') { try { pagAlertes_(ss); } catch (err) { console.error('cdgCalculer_, prévision atelier :', err && err.message); } }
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
    cdgCalculer_(ss, aujourdhui, { decocher: true });
  } finally { if (verrou) { try { verrou.releaseLock(); } catch (err) { /* déjà rendu */ } } }
  return 'fait';
}
// ── PLANNING 1.9 : COMMANDER PAR UNE CASE À COCHER ──────────────────────────────────────────────
function cdgSousVerrou_(fn) {
  let verrou = null;
  try { verrou = LockService.getDocumentLock(); if (!verrou.tryLock(15000)) verrou = null; } catch (err) { verrou = null; }
  try { return fn(); } finally { if (verrou) { try { verrou.releaseLock(); } catch (err) { /* déjà rendu */ } } }
}
function cdgDire_(ss, texte) { if (texte) { try { ss.toast(texte, 'Commandes', 15); } catch (err) { /* pas de message possible ici */ } } }
// La case « commandée » d'une série, pour une famille (« Portes », « Vitrage »), vient d'être cochée ou décochée — dans SÉRIES
// ou dans À COMMANDER. COMMANDES est relu à l'instant. RIEN N'EST ENVOYÉ À PERSONNE : seule une ligne du Sheet est écrite.
//   COCHÉE : une commande réellement partie existe déjà → rien. Un seul bon prêt (« à commander ») → il reçoit la date du jour.
//            Sinon une ligne est écrite sur la première ligne LIBRE sous la dernière ligne remplie (jamais d'insertion) :
//            « Commandée le » = aujourd'hui, la famille, la série, le résumé (le type à commander et la précision de la série).
//            Le chantier, le besoin et la livraison estimée sont ensuite écrits par le calcul, comme pour une ligne tapée.
//   DÉCOCHÉE : la ligne est VIDÉE (jamais supprimée) seulement si elle vient d'une case, ne porte que cette série, et que rien
//            n'y a été tapé (fournisseur, n°, ARC, livraison, réception, bon, remarque, un autre résumé). Sinon : un avertissement, rien ne change.
// Rend { fait: '' | 'datée' | 'créée' | 'retirée' | 'date retirée', ligne, message }.
function cdgCase_(ss, numero, famille, cochee, aujourdhui) {
  const sh = cdgOnglet_(ss), reg = srgRegistre_(ss), E = CD_ETATS, quoi = famille === CD_FAM.vitrage ? 'de vitrage' : 'de portes';
  if (!sh || !reg) return { fait: '', message: 'Les commandes d’atelier ne sont pas installées : rien n’a été fait.' };
  const lignes = cdgLire_(sh), siennes = [], sansFamille = [];
  let derniere = -1;
  lignes.forEach((r, i) => {
    if (cdVide_(r)) return;
    derniere = i;
    if (cdVrai_(r[CD_C.annulee - 1])) return;
    const s = cdSeries_(r[CD_C.series - 1]);
    if (s.numeros.indexOf(numero) < 0) return;
    if (!plTexte_(r[CD_C.famille - 1])) { sansFamille.push(i + 2); return; }
    if (plNorm_(r[CD_C.famille - 1]) !== plNorm_(famille)) return;
    const etat = plTexte_(r[CD_C.etat - 1]) || (plTexte_(r[CD_C.commandeeLe - 1]) ? E.commandee : E.aCommander);
    siennes.push({ ligne: i + 2, r: r, s: s, partie: etat !== E.aCommander });
  });
  const parties = siennes.filter(x => x.partie), jour = () => { const p = aujourdhui.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
  const frais = ligne => sh.getRange(ligne, 1, 1, CD_C.nb).getValues()[0];
  const meme = x => frais(x.ligne).every((v, k) => cdgBrut_(v) === cdgBrut_(x.r[k]));
  // le résumé que le programme écrit : le type à commander et la précision de la série (bâtiment, étage, zone)
  const serie = reg.lignes.filter(r => { const lu = srLireNumero_(r[SR_C.numero - 1]); return lu && !lu.reste && lu.numero === numero; })[0] || [];
  const resume = [plTexte_(serie[(famille === CD_FAM.vitrage ? SR_X.typeVitrage : SR_X.typePortes) - 1]), plTexte_(serie[SR_P.precision - 1])].filter(Boolean).join(' — ');
  if (cochee) {
    if (parties.length) return { fait: '', ligne: parties[0].ligne, message: numero + ' : la commande ' + quoi + ' existe déjà (COMMANDES, ligne ' + parties[0].ligne + ').' };
    if (siennes.length > 1) return { fait: '', message: numero + ' : plusieurs bons prêts portent cette série (COMMANDES, lignes ' + siennes.map(x => x.ligne).join(', ')
      + '). Tape « a » dans « Commandée le » sur celui qui part : rien n’a été créé.' };
    if (siennes.length === 1) {
      if (!meme(siennes[0])) return { fait: '', message: 'COMMANDES a bougé pendant ton geste : recoche la case.' };
      sh.getRange(siennes[0].ligne, CD_C.commandeeLe).setNumberFormat('dd/MM/yyyy').setValue(jour());
      return { fait: 'datée', ligne: siennes[0].ligne, message: numero + ' : le bon prêt de la ligne ' + siennes[0].ligne + ' de COMMANDES est daté d’aujourd’hui (commande ' + quoi + ').' };
    }
    if (sansFamille.length) return { fait: '', message: numero + ' : la ligne ' + sansFamille[0] + ' de COMMANDES porte déjà cette série, sans famille. Choisis-y la famille (« ' + famille + ' ») : rien n’a été créé.' };
    if (lignes.length >= CD_LIGNES_MAX) return { fait: '', message: 'COMMANDES est plein (' + CD_LIGNES_MAX + ' lignes) : fais l’archive de l’année avant de créer une commande.' };
    const ligne = derniere + 3;      // la ligne juste sous la dernière ligne remplie
    if (ligne > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 20);
    // (planning 1.26) la place est prise sous le verrou des créations : un « ok » de la ligne « ➕ » ne peut pas viser la même ligne
    const prise = cdgSousVerrouCreation_(() => {
      if (!cdVide_(frais(ligne))) return false;
      sh.getRange(ligne, CD_C.commandeeLe).setNumberFormat('dd/MM/yyyy').setValue(jour());
      sh.getRange(ligne, CD_C.famille).setNumberFormat('@').setValue(famille);
      SpreadsheetApp.flush();
      return true;
    });
    if (!prise) return { fait: '', message: 'COMMANDES a bougé pendant ton geste : recoche la case.' };
    sh.getRange(ligne, CD_C.series).setNumberFormat('@').setValue(numero);
    if (resume && !/^[=+\-@]/.test(resume)) sh.getRange(ligne, CD_C.resume).setNumberFormat('@').setValue(resume);
    sh.getRange(ligne, CD_C.signal).setNumberFormat('@').setValue(CD_SIGNAL_CASE);
    return { fait: 'créée', ligne: ligne, message: numero + ' : commande ' + quoi + ' créée, ligne ' + ligne + ' de COMMANDES, datée d’aujourd’hui. Il reste à y choisir le fournisseur et à taper le n° de commande.' };
  }
  if (!parties.length) return { fait: '', message: '' };
  const x = parties[0], aTaper = [CD_C.fournisseur, CD_C.devis, CD_C.numero, CD_C.arcLe, CD_C.livraison, CD_C.recueLe, CD_C.bl, CD_C.reliquat, CD_C.bon, CD_C.remarque, CD_C.ref];
  const retirable = parties.length === 1 && plTexte_(x.r[CD_C.signal - 1]).split('|').map(plTexte_).indexOf(CD_SIGNAL_CASE) > -1 && x.s.numeros.length === 1 && !x.s.illisibles.length
    && !cdVrai_(x.r[CD_C.recu - 1]) && !aTaper.some(k => plTexte_(x.r[k - 1])) && (!plTexte_(x.r[CD_C.resume - 1]) || plTexte_(x.r[CD_C.resume - 1]) === resume);
  // la case de la série suit (le geste vient peut-être de À COMMANDER) : le calcul ordinaire ne décoche jamais une case
  // (relecture 1.30) celle de CHAQUE série que la commande porte (« B12 B13 ») : aucune ne doit rester cochée sans commande
  const decocherLaSerie = () => {
    [numero].concat(x.s.numeros.filter(n => n !== numero)).forEach(n => {
      try {
        const i = reg.lignes.findIndex(r => { const lu = srLireNumero_(r[SR_C.numero - 1]); return lu && !lu.reste && lu.numero === n; });
        const p = i < 0 ? null : reg.sh.getRange(i + 2, famille === CD_FAM.vitrage ? SR_C.cdeVitrage : SR_C.cdePortes), lu = p ? srLireNumero_(reg.sh.getRange(i + 2, SR_C.numero).getValue()) : null;
        if (p && lu && !lu.reste && lu.numero === n && p.getValue() === true) p.setValue(false);
      } catch (err) { console.error('cdgCase_, case de la série :', err && err.message); }
    });
  };
  // (planning 1.30) la commande est une SAISIE LIBRE que la case a seulement datée (pas de doublon : la série tient lieu de ligne) :
  // décochée le jour même, rien de complété depuis → seule la date est retirée, la saisie libre est de nouveau à commander
  if (!retirable && parties.length === 1 && plTexte_(x.r[CD_C.signal - 1]).split('|').map(plTexte_).indexOf(CD_SIGNAL_CASE) < 0 && cdgDateeIntacte_(ss, aujourdhui)(x.r)) {
    if (!meme(x)) return { fait: '', message: 'COMMANDES a bougé pendant ton geste : décoche de nouveau la case.' };
    sh.getRange(x.ligne, CD_C.commandeeLe).clearContent();
    if (plTexte_(x.r[CD_C.livraison - 1])) sh.getRange(x.ligne, CD_C.livraison).clearContent();
    decocherLaSerie();
    return { fait: 'date retirée', ligne: x.ligne, message: numero + ' : « Commandée le » est retirée (COMMANDES, ligne ' + x.ligne + ') : la commande ' + quoi + ' est de nouveau à commander.' };
  }
  if (!retirable) return { fait: '', ligne: x.ligne, message: numero + ' : la commande ' + quoi + ' (COMMANDES, ligne ' + x.ligne + ') a déjà été remplie : elle n’est pas retirée, et la case reste cochée. '
    + 'Pour l’annuler, coche « Annulée » sur sa ligne.' };
  if (!meme(x)) return { fait: '', message: 'COMMANDES a bougé pendant ton geste : décoche de nouveau la case.' };
  [CD_C.commandeeLe, CD_C.famille, CD_C.chantier, CD_C.series, CD_C.resume, CD_C.besoin, CD_C.etat, CD_C.alerte, CD_C.cles, CD_C.signal].forEach(k => sh.getRange(x.ligne, k).clearContent());
  decocherLaSerie();
  return { fait: 'retirée', ligne: x.ligne, message: numero + ' : la commande ' + quoi + ' (COMMANDES, ligne ' + x.ligne + ') est retirée : rien n’y avait été tapé.' };
}
// Écrit une case de la ligne d'une série dans SÉRIES (« sans », le type à commander). La ligne est retrouvée par le numéro, relu
// juste avant d'écrire. Un texte qui commencerait comme une formule n'est jamais écrit. Rend vrai si la case a été écrite.
// Ce qu'une case de commande de SÉRIES porte comme texte tapé à la main (ni une case à cocher, ni « sans », ni un ancien rappel), et la remarque de la série
function cdgTexteDeLaCase_(ss, numero, col) {
  const reg = srgRegistre_(ss);
  const r = reg ? reg.lignes.filter(l => { const lu = srLireNumero_(l[SR_C.numero - 1]); return lu && !lu.reste && lu.numero === numero; })[0] : null;
  const x = r ? r[col - 1] : '', t = x === true || x === false ? '' : plTexte_(x);
  return { texte: t.toLowerCase() === CD_SANS || cdEstAffichage_(t) ? '' : t, remarque: r ? plTexte_(r[SR_C.remarque - 1]) : '' };
}
function cdgEcrireSerie_(ss, numero, col, valeur) {
  const reg = srgRegistre_(ss), texte = plTexte_(valeur);
  if (!reg || !reg.aSuivi || /^[=+\-@]/.test(texte)) return false;
  const i = reg.lignes.findIndex(r => { const lu = srLireNumero_(r[SR_C.numero - 1]); return lu && !lu.reste && lu.numero === numero; });
  if (i < 0) return false;
  const lu = srLireNumero_(reg.sh.getRange(i + 2, SR_C.numero).getValue());
  if (!lu || lu.reste || lu.numero !== numero) return false;
  const p = reg.sh.getRange(i + 2, col);
  if (col === SR_C.cdePortes || col === SR_C.cdeVitrage) p.clearDataValidations();      // « sans » remplace la case à cocher
  p.setNumberFormat('@').setValue(texte);
  return true;
}
// L'état des commandes, calculé SANS RIEN ÉCRIRE : au moment d'un clic, ce qui est encore à commander, et pourquoi une série ne l'est plus
function cdgEtat_(ss, aujourdhui) {
  const sh = cdgOnglet_(ss), reg = sh ? srgRegistre_(ss) : null;
  if (!reg) return null;
  const listes = cdgListes_(ss);
  listes.suivi = !!reg.aSuivi;
  return cdCalculer_(cdgLire_(sh), reg.lignes, cdgRegles_(ss), aujourdhui, listes);
}
// Des cases de commande cochées ou décochées dans SÉRIES (colonnes « Portes commandées » et « Vitrage commandé » seulement : une
// case, ou plusieurs d'un coup — sélection cochée à la barre d'espace, collage). valeur = ce que Google dit avoir été tapé
// quand UNE seule case est touchée (« TRUE » / « FALSE ») : il passe AVANT ce que la case contient maintenant, car un calcul
// parti juste avant a pu la remettre comme elle était.
// (planning 1.31) Les lignes de SÉRIES peuvent changer de place (le rangement des moments calmes) : le numéro de chaque ligne
// touchée est lu AVANT l'attente du verrou, et la série est retrouvée par ce numéro APRÈS (« Vérifier l'atelier » a pu ranger
// SÉRIES pendant l'attente). Une série qui n'est pas retrouvée : rien n'est fait, et c'est dit.
// Un texte tapé dans une de ces cases (« sans », une note) : la case à cocher est retirée de dessous, le texte reste.
// « sans » effacé : la saisie libre annulée aujourd'hui avec ce « sans » (« Rien à commander ») redevient à commander.
function cdgSurCaseSeries_(ss, plage, aujourdhui, valeur) {
  const sh = plage.getSheet(), l1 = Math.max(2, plage.getRow()), nl = Math.min(200, plage.getRow() + plage.getNumRows() - l1);
  const c1 = Math.max(plage.getColumn(), SR_C.cdePortes), c2 = Math.min(plage.getColumn() + plage.getNumColumns() - 1, SR_C.cdeVitrage);
  const vus = nl >= 1 && c2 >= c1 ? sh.getRange(l1, SR_C.numero, nl, 1).getValues().map(r => plTexte_(r[0])) : [];
  return cdgSousVerrou_(() => {
    const messages = [];
    let fait = 'calcul', gestes = 0, trop = 0;
    if (vus.length) {
      const seule = plage.getNumRows() === 1 && plage.getNumColumns() === 1;
      const dit = seule && valeur !== undefined && valeur !== null ? String(valeur).toUpperCase() : '';
      const tous = sh.getRange(2, SR_C.numero, Math.max(1, sh.getLastRow() - 1), 1).getValues().map(r => plTexte_(r[0]));
      const v = sh.getRange(l1, c1, nl, c2 - c1 + 1).getValues();
      vus.forEach((vu, i) => {
        let ligne = l1 + i, cases = v[i];
        if ((tous[ligne - 2] || '') !== vu) {      // la ligne ne porte plus la même série : SÉRIES a été rangé pendant l'attente
          if (!vu) return;
          const ou = [];
          tous.forEach((n, k) => { if (n === vu) ou.push(k + 2); });
          if (ou.length !== 1) { messages.push(vu + ' : sa ligne a changé de place dans SÉRIES pendant ta frappe et n’a pas été retrouvée : rien n’est fait. Regarde sa case, et recommence.'); return; }
          ligne = ou[0];
          cases = sh.getRange(ligne, c1, 1, c2 - c1 + 1).getValues()[0];
        }
        const lu = srLireNumero_(vu);
        cases.forEach((x, k) => {
          const col = c1 + k, p = sh.getRange(ligne, col), famille = col === SR_C.cdeVitrage ? CD_FAM.vitrage : CD_FAM.portes;
          const cochee = dit === 'TRUE' ? true : (dit === 'FALSE' ? false : x);
          if (cochee !== true && cochee !== false) {
            if (plTexte_(x)) p.clearDataValidations();
            else if (lu && !lu.reste) cdgRetablirLibres_(ss, lu.numero, famille, aujourdhui, messages);      // « sans » effacé
            return;
          }
          if (!lu || lu.reste) return;
          if (gestes >= CD_GESTES_MAX) { if (x === true) { p.setValue(false); trop++; } return; }
          gestes++;
          const r = cdgCase_(ss, lu.numero, famille, cochee, aujourdhui);
          if (r.message) messages.push(r.message);
          if (r.fait) fait = r.fait; else if (fait === 'calcul') fait = 'rien';
          // rien n'a été créé et aucune commande n'existe : la case ne doit pas rester cochée
          if (cochee && !r.fait && !r.ligne && x === true) p.setValue(false);
          if (cochee === false) cdgRetablirLibres_(ss, lu.numero, famille, aujourdhui, messages);
        });
      });
    }
    if (trop) messages.push(trop + ' case(s) n’ont pas été prises (pas plus de ' + CD_GESTES_MAX + ' à la fois) : elles sont décochées, recoche-les.');
    cdgCalculer_(ss, aujourdhui);
    cdgDire_(ss, messages.join('\n'));
    return fait;
  });
}
// (planning 1.31, demande de Franck du 18/12/2026) « RIEN À COMMANDER » SUR UNE SÉRIE QUI A UNE SAISIE LIBRE : la saisie libre est
// annulée avec elle (« Annulée » cochée dans COMMANDES ; rien n'est supprimé). Seulement une saisie libre qui ne porte QUE cette
// série : annuler « B12 B13 » ferait perdre la commande de B0013 (c'est dit). La ligne garde, dans la colonne technique « Signal »,
// de quoi revenir en arrière le jour même : « sans:AAAA-MM-JJ:B0012:empreinte » (l'empreinte dit ce que la ligne contenait).
const CD_SIGNAL_SANS = 'sans:';
// Sans « Chantier » ni « Besoin » : sur une saisie libre qui porte une série, c'est le calcul qui les écrit (la série placée entre-temps
// ne doit pas faire dire « changée depuis »). Avec « Reçu ».
function cdEmpreinte_(r) {
  const t = JSON.stringify(CD_SAISIE.filter(c => c !== CD_C.chantier && c !== CD_C.besoin).concat([CD_C.recu]).map(c => cdgBrut_(r[c - 1])));
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
// bons = cdCalculer_().bons (les saisies libres pas parties). Rend le nombre de saisies libres annulées.
function cdgAnnulerLibres_(ss, numero, famille, bons, aujourdhui, messages) {
  const siennes = bons.filter(b => b.famille === famille && (b.numeros || []).indexOf(numero) > -1);
  if (!siennes.length) return 0;
  const co = cdgOnglet_(ss), lignes = co ? cdgLire_(co) : [];
  const ouverte = x => !plTexte_(x[CD_C.commandeeLe - 1]) && !cdVrai_(x[CD_C.recu - 1]) && !cdVrai_(x[CD_C.annulee - 1]);
  let faites = 0;
  siennes.forEach(b => {
    if ((b.numeros || []).length > 1) {
      messages.push(numero + ' : sa saisie libre porte aussi d’autres séries (' + b.numeros.join(', ') + ' — COMMANDES, ligne ' + b.ligne + ') : elle n’est pas annulée. Si elle ne sert plus, coche « Annulée » sur sa ligne dans COMMANDES.');
      return;
    }
    const r = lignes[b.ligne - 2], frais = r && co ? co.getRange(b.ligne, 1, 1, CD_C.nb).getValues()[0] : null;
    // la case « Série(s) » porte autre chose que ce seul numéro (un ancien numéro, un numéro mal tapé : « B12 B13x ») : pas annulée
    if (frais && cdSeries_(frais[CD_C.series - 1]).illisibles.length) {
      messages.push(numero + ' : sa saisie libre porte aussi autre chose dans « Série(s) » (« ' + plTexte_(frais[CD_C.series - 1]) + ' » — COMMANDES, ligne ' + b.ligne + ') : elle n’est pas annulée. Si elle ne sert plus, coche « Annulée » sur sa ligne dans COMMANDES.');
      return;
    }
    if (!frais || !ouverte(frais) || frais.some((v, c) => cdgBrut_(v) !== cdgBrut_(r[c])) || plNorm_(frais[CD_C.famille - 1]) !== plNorm_(famille)
      || cdSeries_(frais[CD_C.series - 1]).numeros.join(',') !== numero) {
      messages.push(numero + ' : sa saisie libre (COMMANDES, ligne ' + b.ligne + ') vient de changer : elle n’est pas annulée. Si elle ne sert plus, coche « Annulée » sur sa ligne dans COMMANDES.');
      return;
    }
    const marque = CD_SIGNAL_SANS + [aujourdhui, numero, cdEmpreinte_(frais)].join(':');
    const signal = plTexte_(frais[CD_C.signal - 1]).split('|').map(plTexte_).filter(m => m && m.indexOf(CD_SIGNAL_SANS) !== 0).concat([marque]).join('|');
    co.getRange(b.ligne, CD_C.signal).setNumberFormat('@').setValue(signal);
    co.getRange(b.ligne, CD_C.annulee).setValue(true);
    faites++;
    messages.push(numero + ' : sa saisie libre est annulée aussi (COMMANDES, ligne ' + b.ligne + ' : « Annulée » est cochée). Pour revenir en arrière aujourd’hui : décoche « Rien à commander » sur la ligne de la série, ou efface « sans » dans SÉRIES.');
  });
  return faites;
}
// « Rien à commander » décochée le jour même sur la série : sa saisie libre annulée avec elle redevient « à commander », si la ligne
// n'a pas été changée depuis (son empreinte). Sinon rien n'est écrit, et le message dit où le faire. Rend le nombre de lignes remises.
function cdgRetablirLibres_(ss, numero, famille, aujourdhui, messages) {
  const co = cdgOnglet_(ss), lignes = co ? cdgLire_(co) : [];
  let faites = 0;
  lignes.forEach((r, i) => {
    const marques = plTexte_(r[CD_C.signal - 1]).split('|').map(plTexte_).filter(Boolean), m = marques.filter(x => x.indexOf(CD_SIGNAL_SANS) === 0)[0];
    if (!m || !cdVrai_(r[CD_C.annulee - 1])) return;
    const p = m.slice(CD_SIGNAL_SANS.length).split(':'), ligne = i + 2;      // jour, numéro, empreinte
    if (p[1] !== numero || plNorm_(r[CD_C.famille - 1]) !== plNorm_(famille)) return;
    const ailleurs = 'Pour la remettre à commander : décoche « Annulée » sur sa ligne dans COMMANDES.';
    if (p[0] !== aujourdhui) { messages.push(numero + ' : sa saisie libre (COMMANDES, ligne ' + ligne + ') a été annulée un autre jour : elle reste annulée. ' + ailleurs); return; }
    const frais = co.getRange(ligne, 1, 1, CD_C.nb).getValues()[0];
    if (frais.some((v, c) => cdgBrut_(v) !== cdgBrut_(r[c])) || cdEmpreinte_(frais) !== p[2]) {
      messages.push(numero + ' : sa saisie libre (COMMANDES, ligne ' + ligne + ') a été changée depuis : elle reste annulée. ' + ailleurs);
      return;
    }
    co.getRange(ligne, CD_C.annulee).setValue(false);
    try { co.showRows(ligne, 1); } catch (err) { /* déjà visible */ }      // masquée avec les annulées : elle se revoit tout de suite
    co.getRange(ligne, CD_C.signal).setNumberFormat('@').setValue(marques.filter(x => x !== m).join('|'));
    faites++;
    messages.push(numero + ' : sa saisie libre est de nouveau à commander (COMMANDES, ligne ' + ligne + ' : « Annulée » est décochée).');
  });
  return faites;
}
// Les cases cochées de À COMMANDER sur une série ENCORE à commander : la commande est créée (« Commandée »), ou « sans » est
// écrit dans SÉRIES (« Rien à commander »). Ce sont les cases que l'utilisateur vient de cocher : celle de cette frappe, et
// celles qu'une frappe précédente n'a pas eu le temps de prendre (le calcul ne les décoche jamais). etat = cdgEtat_ ; page = cdgLirePage_.
// Une case dont le geste n'a rien donné est décochée, et le message dit pourquoi. Rend le dernier geste fait ('' : aucun).
function cdgCochesACommander_(ss, sh, page, etat, aujourdhui, messages) {
  let fait = '', gestes = 0;
  cdListes_()[0].listes.filter(x => x.famille).forEach((liste, k) => page.v.slice(page.listes[k].debut, page.listes[k].fin).forEach((v, i) => {
    const lu = cdLibreLu_(v) ? null : srLireNumero_(v[CD_A.numero]), ligne = page.listes[k].debut + i + 1;      // (1.30) une saisie libre : cdgCochesBons_
    if (!lu || lu.reste || (v[CD_A.commandee] !== true && v[CD_A.sans] !== true) || etat.aCommander[liste.famille].indexOf(lu.numero) < 0) return;
    if (gestes >= CD_GESTES_MAX) return;       // les suivantes restent cochées : elles seront prises à la frappe suivante
    gestes++;
    if (v[CD_A.commandee] === true) {
      const r = cdgCase_(ss, lu.numero, liste.famille, true, aujourdhui);
      if (r.message) messages.push(r.message);
      if (r.fait) fait = r.fait; else if (!r.ligne) sh.getRange(ligne, 1 + CD_A.commandee).setValue(false);
      return;
    }
    // (planning 1.29) un texte tapé à la main dans la case de SÉRIES (« commandé en mai ») n'est pas perdu : il passe dans la remarque de la série
    const la = cdgTexteDeLaCase_(ss, lu.numero, liste.colCase);
    if (la.texte && la.remarque.indexOf(la.texte) < 0 && !cdgEcrireSerie_(ss, lu.numero, SR_C.remarque, [la.remarque, la.texte].filter(Boolean).join(' — '))) {
      messages.push(lu.numero + ' : sa case de ' + SR_ONGLETS.series + ' porte un texte (« ' + la.texte.slice(0, 40) + ' ») qui n’a pas pu être recopié dans sa remarque : rien n’est changé. Remplace-le toi-même par « ' + CD_SANS + ' » dans ' + SR_ONGLETS.series + '.');
      sh.getRange(ligne, 1 + CD_A.sans).setValue(false);
      return;
    }
    const ok = cdgEcrireSerie_(ss, lu.numero, liste.colCase, CD_SANS);
    if (ok && la.texte) messages.push(lu.numero + ' : le texte de sa case (« ' + la.texte.slice(0, 40) + ' ») est gardé dans la remarque de la série.');
    messages.push(ok ? lu.numero + ' : marquée « ' + CD_SANS + ' » (rien à commander en ' + liste.famille.toLowerCase() + '). Pour revenir en arrière : décoche « Rien à commander » sur sa ligne (demain : efface « ' + CD_SANS + ' » dans ' + SR_ONGLETS.series + ').'
      : lu.numero + ' : la case n’a pas pu être écrite dans ' + SR_ONGLETS.series + ' (lance « Vérifier l’atelier »).');
    // (planning 1.31) la saisie libre qui porte cette série est annulée avec elle, et c'est dit
    if (ok) cdgAnnulerLibres_(ss, lu.numero, liste.famille, etat.bons || [], aujourdhui, messages);
    if (ok) fait = 'sans'; else sh.getRange(ligne, 1 + CD_A.sans).setValue(false);
  }));
  return fait;
}
// Une frappe dans À COMMANDER. Pendant la journée, une série ou une commande partie reste sur sa ligne, grisée ; mais une liste qui
// s'allonge fait DESCENDRE celles du dessous (planning 1.28). Le geste est donc reconnu par ce que la ligne MONTRE (la série, la
// commande), lu tout de suite, avant d'attendre le verrou — jamais par son numéro de ligne après l'attente. Si la case ne contient
// déjà plus ce que Google dit avoir été tapé, rien n'est fait, et le message demande de refaire le geste.
// Les gestes pris : « Commandée » cochée → la commande est créée ou datée ; décochée sur une ligne grisée → elle est retirée si rien
// n'a été complété ; « Rien à commander » cochée → « sans » dans SÉRIES ; décochée → « sans » est retiré ; le type à commander → il
// est écrit dans SÉRIES ; la ligne « ➕ » → cdgSurPlus_. Puis le calcul redessine les listes (toute autre frappe est remise en état).
function cdgSurEditionACommander_(ss, plage, aujourdhui, valeur, ancien) {
  const sh = plage.getSheet(), l = plage.getRow(), c = plage.getColumn(), nl = plage.getNumRows(), seule = nl === 1 && plage.getNumColumns() === 1;
  const page = cdgLirePage_(sh);
  if (!page) {
    if (plTexte_(sh.getRange(CD_L.ligEntetes, 1).getValue()) === CD_A_COMMANDEE) {
      cdgDire_(ss, 'Cet onglet a encore les trois listes côte à côte : lance le menu Planning Loué → Vérifier l’atelier, qui les met l’une sous l’autre. D’ici là, rien n’est pris ici.');
      return 'ancienne disposition';
    }
    return cdgSousVerrou_(() => { cdgCalculer_(ss, aujourdhui); return 'calcul'; });
  }
  // (planning 1.32) une frappe dans le bloc « SUITES À DONNER » (au-dessus du titre de PORTES)
  // Seule une case d'une ligne de question, qui dit bien ce qui a été tapé, est une réponse. Tout le reste (un geste des listes dont
  // la ligne vient de descendre parce que le bloc est arrivé, plusieurs cases d'un coup) suit le chemin des listes, qui rattrape les cases.
  const dansBloc = page.titres[0] > 1 && l - 1 < page.titres[0];
  if (dansBloc && cdSuiteGeste_(page, plage, valeur)) return cdgSurSuite_(ss, sh, page, plage, aujourdhui, valeur);
  const dit = seule && valeur !== undefined && valeur !== null ? plTexte_(valeur) : null, lire = (i, k) => plTexte_((page.v[i] || [])[k]);
  const conforme = dit === null || c > CD_B.cols || dit.toUpperCase() === lire(l - 1, c - 1).toUpperCase(), plus = page.plus;
  if (plus > -1 && nl === 1) {
    if (l === plus + 1) return cdgSurPlus_(ss, sh, page, plage, aujourdhui, valeur, ancien);
    // la ligne « ➕ » est descendue entre la frappe et sa lecture : ce qui a été tapé est bien sur elle
    if (!conforme && c === 1 && plNorm_(dit) === 'ok' && plNorm_(lire(plus, 0)) === 'ok') return cdgSurPlus_(ss, sh, page, plage, aujourdhui, valeur, ancien);
    if (!conforme && c > 1 && dit && lire(plus, c - 1) === dit) return 'brouillon';
    if (l > plus + 1) { if (c === 1 && plNorm_(dit) === 'ok') cdgDire_(ss, CD_PLUS_SEULE); return 'sous les listes'; }
  }
  // le geste, d'après ce que la ligne montre maintenant
  const ou = page.saine ? page.listes.findIndex(s => l - 1 >= s.debut && l - 1 < s.fin) : -1, v = page.v[l - 1] || [], liste = ou > -1 && ou < 2 ? cdListes_()[0].listes[ou] : null;
  // (planning 1.30) une saisie libre rangée dans PORTES ou VITRAGES : ses gestes sont ceux d'une commande, pas ceux d'une série
  const libre = liste && nl === 1 ? cdLibreLu_(v) : null;
  const lu = seule && liste && conforme && !libre ? srLireNumero_(v[CD_A.numero]) : null, numero = lu && !lu.reste ? lu.numero : '', k = c - 1, vue = ou === 2 && nl === 1 ? cdBonLu_(v) : null;
  return cdgSousVerrou_(() => {
    const messages = [], etat = cdgEtat_(ss, aujourdhui);
    let fait = 'calcul', retiree = false;
    if (etat && numero) {
      const raison = (etat.raisons[liste.famille] || {})[numero] || '', quoi = liste.famille === CD_FAM.vitrage ? 'vitrage' : 'portes';
      if (k === CD_A.type && etat.aCommander[liste.famille].indexOf(numero) > -1) {
        const ok = cdgEcrireSerie_(ss, numero, liste.colType, v[k]);
        fait = ok ? 'type' : 'rien';
        messages.push(ok ? numero + ' : type de ' + quoi + ' à commander ' + (plTexte_(v[k]) ? 'noté (« ' + plTexte_(v[k]).slice(0, 40) + ' »).' : 'effacé.')
          : numero + ' : ce type n’a pas pu être noté (un texte ne peut pas commencer par =, +, - ou @).');
      } else if (k === CD_A.commandee && v[k] === false && raison === CD_ETATS.commandee) {
        const r = cdgCase_(ss, numero, liste.famille, false, aujourdhui);
        if (r.message) messages.push(r.message);
        fait = r.fait || 'rien';
      } else if (k === CD_A.sans && v[k] === false && raison === CD_SANS) {
        const ok = cdgEcrireSerie_(ss, numero, liste.colCase, '');
        fait = ok ? 'sans retiré' : 'rien';
        if (ok) messages.push(numero + ' : « ' + CD_SANS + ' » retiré : la série est de nouveau à commander (' + quoi + ').');
        if (ok) cdgRetablirLibres_(ss, numero, liste.famille, aujourdhui, messages);      // (1.31) sa saisie libre annulée avec elle revient
      }
    }
    if (vue && conforme && seule && k === CD_B.commandee && vue.grise && v[0] === false) { retiree = cdgDecocherBon_(ss, vue, aujourdhui, messages); fait = retiree ? 'date retirée' : 'rien'; }
    // un texte tapé dans « AUTRES À COMMANDER » (le fournisseur, par réflexe) est retiré par le calcul : dire où l'écrire
    if (libre && conforme && seule && k === CD_A.commandee && libre.grise && v[0] === false) { retiree = cdgDecocherBon_(ss, libre, aujourdhui, messages, cdFormeLibre_(liste.famille)); fait = retiree ? 'date retirée' : 'rien'; }
    if (libre && conforme && seule && k === CD_A.sans && libre.grise && v[1] === false) messages.push('Pour la remettre à commander : décoche « Annulée » sur sa ligne dans COMMANDES (ligne ' + libre.ligne + ').');
    if ((vue && conforme && c > 1) || (libre && conforme && c > 2)) messages.push('Cette liste est une copie : complète la commande dans l’onglet COMMANDES, ligne ' + (vue || libre).ligne + '.');
    else if (ou === 2 && seule && conforme && dit && dit !== 'TRUE' && dit !== 'FALSE') messages.push(CD_PLUS_SEULE);
    // les cases cochées, relues sous le verrou (une structure abîmée est d'abord remise en ordre, les cases cochées y restent)
    let la = cdgLirePage_(sh);
    if (la && !la.saine) { cdgCalculer_(ss, aujourdhui); la = cdgLirePage_(sh); }
    if (la && la.saine) {
      const touche = s => l - 1 < s.fin && l + nl - 2 >= s.debut, partout = !conforme || !page.saine;
      if (etat && (partout || !touche(page.listes[2]) || touche(page.listes[1]))) { const x = cdgCochesACommander_(ss, sh, la, etat, aujourdhui, messages); if (x) fait = x; }
      if (partout || !touche(page.listes[2]) || touche(page.listes[1])) [0, 1].forEach(n => { const x = cdgCochesBons_(ss, sh, la, aujourdhui, messages, n); if (x) fait = x; });
      if (partout || touche(page.listes[2])) { const x = cdgCochesBons_(ss, sh, la, aujourdhui, messages); if (x) fait = x; }
    }
    // la case ne dit déjà plus ce qui a été tapé (un calcul parti juste avant) et rien n'a été pris : le dire, plutôt que de se taire
    if (!conforme && fait === 'calcul') messages.push('La liste était en cours de mise à jour : ' + (dit.toUpperCase() === 'TRUE' ? 'recoche la case.' : 'refais ton geste.'));
    // (1.32) plusieurs cases du bloc « SUITES À DONNER » changées d'un coup : aucune n'est prise, celles des questions ouvertes sont décochées
    const plusieurs = dansBloc && !seule && c <= CD_S.rien + 1 && !!page.suites;
    if (plusieurs) messages.push(CD_SUITES_DEBUT + ' : coche une seule case à la fois. Rien n’est fait.');
    const options = {};
    if (retiree) options.decocher = true;
    if (plusieurs) options.suiteDecocher = '*';
    cdgCalculer_(ss, aujourdhui, options);
    cdgDire_(ss, messages.join('\n'));
    return fait;
  });
}

// ══════════════════════════════════════════════════════════
// PLANNING 1.28 (demande de Franck du 17/12/2026) — À COMMANDER EN UNE SEULE COLONNE, DE HAUT EN BAS (colonnes A à K)
//   ligne 1 : le dernier calcul ; puis PORTES À COMMANDER, VITRAGES À COMMANDER, AUTRES À COMMANDER (les bons prêts, pas partis),
//   chacune avec son titre, ses en-têtes et au moins une ligne (« (aucune) » si elle est vide) ; une ligne blanche entre deux listes ;
//   la ligne « ➕ » juste sous la dernière ligne de AUTRES. Ce qui est sous la ligne « ➕ » n'est jamais touché.
// LA RÈGLE QUI PROTÈGE LA SAISIE EN COURS : une liste qui s'allonge ou se raccourcit INSÈRE ou RETIRE des lignes entières du Sheet.
// La ligne « ➕ » descend ou remonte donc avec tout ce qui y est tapé : elle n'est ni recopiée ni réécrite (sauf son signe).
// Rien n'est repéré par un numéro de ligne gardé en mémoire : la page est relue, et relue encore juste avant d'écrire.
// ══════════════════════════════════════════════════════════
// v = l'onglet lu depuis la ligne 1 (onze colonnes). Rend null si ce n'est pas cette disposition ; sinon { titres, entetes,
// listes: [{ debut, fin }] (fin non comprise), plus, saine }, en rangs dans v (0 = ligne 1). saine : tout est à sa place.
function cdPage_(v) {
  const L = cdListes_()[0].listes, t = (i, k) => plTexte_((v[i] || [])[k]);
  const cherche = fn => { for (let i = 1; i < v.length; i++) if (fn(i)) return i; return -1; };
  const titres = L.map(l => cherche(i => t(i, 0).indexOf(l.debut) === 0));
  const entetes = L.map(l => cherche(i => t(i, 4) === l.entetes[4] && (t(i, 0) === l.entetes[0] || t(i, 3) === l.entetes[3])));
  if ([titres[1], titres[2], entetes[1], entetes[2]].every(i => i < 0)) return null;
  // la ligne « ➕ » : à son signe (ou « ok »), et à « ◂ ok sur ➕ » si le signe a été effacé ; à défaut, une saisie sans signe
  const bas = Math.max(titres[2], entetes[2], 0), saisie = i => CD_PLUS_CASES.some(k => t(i, k));
  let plus = -1, note = 0;
  for (let i = bas + 1; i < v.length; i++) {
    const signe = [CD_PLUS, CD_PLUS_ATTENTE].indexOf(t(i, 0)) > -1 || plNorm_(t(i, 0)) === 'ok', aide = t(i, CD_B.alerte) === CD_PLUS_AIDE;
    const n = (aide ? 4 : 0) + (signe ? 2 : 0) + (saisie(i) ? 1 : 0) - (cdBonLu_(v[i]) ? 4 : 0);
    if ((aide || signe) && n > note) { plus = i; note = n; }
  }
  // (relecture) … seulement juste sous la dernière ligne de la liste : plus bas, c'est une note de l'utilisateur
  let fin = Math.max(bas, titres[1], entetes[1]);
  for (let i = fin + 1; i < v.length; i++) if (cdBonLu_(v[i]) || t(i, CD_B.besoin) === CD_AUCUNE || (!bas && (srLireNumero_(t(i, CD_A.numero)) || t(i, CD_A.numero) === CD_AUCUNE))) fin = i;
  if (plus < 0 && fin + 1 < v.length && !t(fin + 1, 0) && saisie(fin + 1)) plus = fin + 1;
  // suite : la première ligne sous les listes et la ligne « ➕ » (vidée, elle compte encore) ; rien n'y est jamais touché
  const vide = i => i < v.length && v[i].every(x => !plTexte_(x));
  const suites = cdSuitesBloc_(v, titres[0]);      // (1.32) le bloc « SUITES À DONNER », s'il est là
  return { titres: titres, entetes: entetes, suites: suites, plus: plus, suite: plus > -1 ? plus + 1 : fin + (vide(fin + 1) ? 2 : 1), listes: entetes.map((e, k) => ({ debut: e + 1, fin: k < 2 ? titres[k + 1] : plus })),
    saine: (titres[0] === 1 || !!suites) && entetes.every((e, k) => e === titres[k] + 1) && titres[1] >= entetes[0] + 2 && titres[2] >= entetes[1] + 2 && plus > entetes[2] };
}
function cdgLirePage_(sh) {
  if (sh.getMaxColumns() < CD_B.cols) return null;
  const v = sh.getRange(1, 1, Math.max(1, sh.getLastRow()), CD_B.cols).getValues(), p = cdPage_(v);
  return p ? Object.assign(p, { v: v }) : null;
}
// Ce qui ne doit pas avoir bougé entre la lecture et l'écriture : tout, sauf ce que Franck est en train de taper sur la ligne « ➕ »
function cdPageCle_(page) { return JSON.stringify(page.v.slice(0, page.plus < 0 ? undefined : page.plus).map(l => l.map(cdgBrut_))) + page.plus; }

// LES LIGNES VOULUES d'une liste de séries. vues = les lignes affichées ; liste = les séries à commander ; raison = pourquoi une série
// ne l'est plus. PENDANT LA JOURNÉE (compact faux), une série qui n'est plus à commander reste sur sa ligne, grisée, avec « ✓ … » ;
// une nouvelle s'ajoute en bas ; une case que l'utilisateur vient de cocher reste cochée (son geste la prendra).
// AUX MOMENTS CALMES (compact vrai : la nuit, « Vérifier l'atelier », « Ranger les commandes ») : refaite, triée, sans les grisées.
function cdSeriesVoulues_(vues, liste, raison, connues, compact) {
  const neuve = x => ({ v: [false, false, x.numero, x.chantier, x.type, x.remarque], c: x.faite ? CD_VERT : (x.placee ? CD_BLEU : '#000000') });
  // une ligne grisée (« ✓ … ») : ses cases cochées disent un état passé, pas un clic à prendre
  const grise = l => plTexte_(l[CD_A.remarque]).charAt(0) === CD_A_FAIT, voulues = [];
  if (compact) {
    const coche = {};
    vues.forEach(l => { const lu = srLireNumero_(l[CD_A.numero]); if (lu && !lu.reste && !coche[lu.numero] && !grise(l)) coche[lu.numero] = [l[CD_A.commandee] === true, l[CD_A.sans] === true]; });
    return liste.map(x => { const y = neuve(x), c = coche[x.numero]; if (c) { y.v[CD_A.commandee] = c[0]; y.v[CD_A.sans] = c[1]; } return y; });
  }
  const aFaire = {}, vus = {};
  liste.forEach(x => { aFaire[x.numero] = x; });
  // i = le rang de la ligne dans vues : une ligne déjà affichée garde sa place (cdLignesVoulues_)
  vues.forEach((l, i) => {
    const lu = srLireNumero_(l[CD_A.numero]);
    if (!lu || lu.reste || vus[lu.numero]) return;
    vus[lu.numero] = true;
    const x = aFaire[lu.numero];
    if (x) { const y = neuve(x); y.i = i; if (!grise(l)) { y.v[CD_A.commandee] = l[CD_A.commandee] === true; y.v[CD_A.sans] = l[CD_A.sans] === true; } voulues.push(y); return; }
    // un numéro qui n'est pas dans SÉRIES (une frappe par erreur dans la liste) : la ligne reste en place, et le dit
    const pourquoi = raison[lu.numero] || (connues[lu.numero] ? '' : 'série inconnue');
    voulues.push({ i: i, v: [pourquoi === CD_ETATS.commandee, pourquoi === CD_SANS, lu.numero, plTexte_(l[CD_A.chantier]), plTexte_(l[CD_A.type]),
      CD_A_FAIT + ' ' + (pourquoi === CD_SANS ? 'rien à commander' : (pourquoi || 'plus à commander'))], c: SR_GRIS });
  });
  liste.forEach(x => { if (!vus[x.numero]) voulues.push(neuve(x)); });
  return voulues;
}
// Les lignes d'une des trois listes (k = 0, 1, 2), sur onze cases : [{ v, c: la couleur du texte, cases: combien de cases à cocher }].
// Jamais vide : « (aucune) ». r = cdCalculer_().
function cdLignesVoulues_(k, vues, r, compact) {
  const l = cdListes_()[0].listes[k];
  let lignes;
  if (l.famille) {
    const connues = {}, lus = vues.map(cdLibreLu_), rangS = [], rangB = [], vide = new Array(CD_B.cols - CD_A.cols).fill('');
    (r.numeros || []).forEach(n => { connues[n] = true; });
    lus.forEach((x, i) => (x ? rangB : rangS).push(i));
    const S = cdSeriesVoulues_(rangS.map(i => vues[i]), (r.details || {})[l.famille] || [], (r.raisons || {})[l.famille] || {}, connues, compact)
      .map(x => ({ v: x.v.concat(vide), c: x.c, cases: 2, i: x.i === undefined ? -1 : rangS[x.i] }));
    // (planning 1.30) les saisies libres de la famille, en violet, après les séries. Elles sont reconnues à leur « Ligne » (colonne K).
    const B = cdBonsVoulus_(rangB.map(i => lus[i]), (r.libres || {})[l.famille] || [], r.suivi || {}, compact, cdFormeLibre_(l.famille))
      .map((x, j) => ({ v: x.v, c: x.gris ? SR_GRIS : CD_VIOLET, cases: 2, libre: true, i: !compact && j < rangB.length ? rangB[j] : -1 }));
    // (planning 1.31, demande de Franck du 18/12/2026) AUX MOMENTS CALMES, de haut en bas : les saisies libres (violet), les séries
    // faites (vert), les séries placées (bleu), les séries pas placées (noir) ; dans chaque groupe, l'ordre d'avant.
    // Dans la journée, une ligne affichée ne change pas de place : les nouvelles (séries, puis saisies libres) s'ajoutent en bas.
    const rang = x => (x.c === CD_VERT ? 0 : (x.c === CD_BLEU ? 1 : 2));
    lignes = compact ? B.concat([0, 1, 2].reduce((l, g) => l.concat(S.filter(x => rang(x) === g)), []))
      : S.concat(B).filter(x => x.i > -1).sort((a, b) => a.i - b.i).concat(S.filter(x => x.i < 0), B.filter(x => x.i < 0));
  } else {
    // en rouge : le bon a une alerte (« à envoyer »…)
    lignes = cdBonsVoulus_(vues.map(cdBonLu_).filter(Boolean), r.autres || r.bons || [], r.suivi || {}, compact).map(x => ({ v: x.v, c: x.gris ? SR_GRIS : (x.v[CD_B.alerte] ? PL_ROUGE : '#000000'), cases: 1 }));
  }
  return lignes.length ? lignes.slice(0, CD_A.max) : [cdAucune_(k)];
}
function cdAucune_(k) { const v = new Array(CD_B.cols).fill(''); v[k < 2 ? CD_A.numero : CD_B.besoin] = CD_AUCUNE; return { v: v, c: '#000000', cases: 0 }; }
function cdBlanche_() { return { v: new Array(CD_B.cols).fill(''), c: null, cases: 0 }; }

// Les trois listes, écrites d'après le calcul (seulement ce qui change). Rend { ecrites }, ou null si l'onglet n'a pas (encore) cette
// disposition, ou si une commande est en train d'être créée (son propre calcul dessinera la page).
// Sous le verrou des créations : la ligne « ➕ » ne bouge donc jamais pendant qu'un « ok » la lit et la vide.
function cdgACommander_(ss, r, compact) {
  const sh = ss.getSheetByName(CD_ONGLETS.aCommander);
  return sh ? cdgSousVerrouDessin_(seul => cdgDessiner_(ss, sh, r || {}, compact, seul)) : null;
}
// Le programme de publication est à part (Google ne lui donne pas de verrou du document) et tient déjà son propre verrou : fn(false)
function cdgSousVerrouDessin_(fn) {
  let doc = null;
  try { doc = LockService.getDocumentLock(); } catch (err) { doc = null; }
  return doc ? cdgSousVerrouCreation_(() => fn(true)) : fn(false);
}
// Le passage des 10 minutes n'a pas le même verrou que le planning : il ne déplace aucune ligne tant que la ligne « ➕ » est occupée
// (une saisie, un « ok » en route). Les calculs du planning et la nuit le font.
function cdSaisieEnCours_(page) {
  const v = page.plus > -1 ? page.v[page.plus] : null, signe = v ? plTexte_(v[0]) : '';
  return !!v && (signe === CD_PLUS_ATTENTE || plNorm_(signe) === 'ok' || CD_PLUS_CASES.some(k => plTexte_(v[k])));
}
function cdgDessiner_(ss, sh, r, compact, seul) {
  let page = cdgLirePage_(sh), signeFait = false;
  // (planning 1.32) les questions « SUITES À DONNER », au-dessus des listes : écrites d'abord, puis la page est relue. Comme pour
  // les listes, le passage des 10 minutes ne déplace aucune ligne tant que la ligne « ➕ » est occupée.
  if (page && (seul || compact || !cdSaisieEnCours_(page))) {
    try { if (cdgSuites_(ss, sh, page, r, compact)) { SpreadsheetApp.flush(); page = cdgLirePage_(sh); } }
    catch (err) { console.error('À COMMANDER, suites à donner :', err && err.message); page = cdgLirePage_(sh); }
  }
  for (let essai = 0; essai < 3 && page; essai++) {
    if (!signeFait && page.plus > -1) {
      const signe = plTexte_(page.v[page.plus][0]);
      if (!seul && !compact && cdSaisieEnCours_(page)) return null;
      if (signe !== CD_PLUS && (compact || (signe !== CD_PLUS_ATTENTE && plNorm_(signe) !== 'ok'))) sh.getRange(page.plus + 1, 1).setValue(CD_PLUS);
      if (plTexte_(page.v[page.plus][CD_B.alerte]) !== CD_PLUS_AIDE) sh.getRange(page.plus + 1, 1 + CD_B.alerte).setValue(CD_PLUS_AIDE);
      signeFait = true;
    }
    const plan = page.saine ? cdgPlan_(sh, page, r, compact) : null;
    if (plan && !plan.some(s => s.change)) return { ecrites: 0 };
    const relue = cdgLirePage_(sh);
    if (!relue || (!seul && !compact && cdSaisieEnCours_(relue))) return null;
    if (cdPageCle_(relue) !== cdPageCle_(page)) { page = relue; continue; }      // quelqu'un vient d'y toucher : on recompte
    if (!plan) {
      // un titre effacé, une ligne supprimée ou insérée au mauvais endroit : la page est refaite en entier, avec la saisie en cours
      const m = cdModele_(relue);
      cdgEcrirePage_(ss, sh, [0, 1, 2].map(k => cdLignesVoulues_(k, k < 2 ? m.series[k] : m.bons, r, true)), m.plus, relue.suite, CD_B.cols);
      SpreadsheetApp.flush();
      // (1.32) la page refaite commence à la ligne 2 : le bloc des suites, s'il y en a, est reposé au-dessus
      try { const p2 = cdgLirePage_(sh); if (p2 && cdgSuites_(ss, sh, p2, r, true)) SpreadsheetApp.flush(); } catch (err) { console.error('À COMMANDER, suites à donner :', err && err.message); }
      return { ecrites: 1 };
    }
    // de bas en haut : ce qui s'insère dans une liste ne change pas la place de celles du dessus
    let ecrites = 0;
    [2, 1, 0].forEach(k => { if (plan[k].change) ecrites += cdgAppliquer_(ss, sh, k, page.listes[k].debut, plan[k], compact); });
    if (compact) cdgPresenter_(ss, sh);
    SpreadsheetApp.flush();      // avant de rendre le verrou : un « ok » qui attend doit lire la page telle qu'elle est
    return { ecrites: ecrites };
  }
  return page ? { ecrites: 0 } : null;                                           // elle bouge sans arrêt : le prochain calcul rattrapera
}
// Pour chaque liste : les lignes affichées (avant), les lignes voulues, et s'il y a quelque chose à écrire
function cdgPlan_(sh, page, r, compact) {
  let couleurs = null;
  try { couleurs = sh.getRange(1, CD_A.numero + 1, page.v.length, 1).getFontColors(); } catch (err) { couleurs = null; }
  return page.listes.map((s, k) => {
    const avant = page.v.slice(s.debut, s.fin).map((v, i) => ({ v: v, c: couleurs ? couleurs[s.debut + i][0] : null })), lignes = cdLignesVoulues_(k, avant.map(x => x.v), r, compact);
    const sep = k < 2 ? 1 : 0, voulues = sep ? lignes.concat([cdBlanche_()]) : lignes;      // sep : la ligne blanche entre deux listes
    return { avant: avant, voulues: voulues, sep: sep, change: !!compact || voulues.length !== avant.length || voulues.some((y, i) => !cdMeme_(avant[i], y)) };
  });
}
// La couleur du texte dit ce qu'est la ligne (vert, bleu, violet ; rouge : une alerte dans AUTRES ; gris : plus à commander) : elle est comparée aussi.
// Une couleur d'avant la 1.30 (l'orange) se lit « autre » : la ligne est alors réécrite.
function cdTeinte_(c) {
  const t = String(c || '').toLowerCase(), noms = {};
  noms[PL_ROUGE.toLowerCase()] = 'rouge'; noms[SR_GRIS.toLowerCase()] = 'gris'; noms[CD_VERT.toLowerCase()] = 'vert'; noms[CD_BLEU.toLowerCase()] = 'bleu'; noms[CD_VIOLET.toLowerCase()] = 'violet';
  return noms[t] || (!t || t === '#000000' || t === '#000' || t === 'black' ? 'noir' : 'autre');
}
function cdMeme_(avant, y) {
  return !!avant && y.v.every((v, k) => (typeof v === 'boolean' ? avant.v[k] === v : typeof avant.v[k] !== 'boolean' && plTexte_(avant.v[k]) === plTexte_(v)))
    && (!avant.c || !y.c || cdTeinte_(avant.c) === cdTeinte_(y.c));
}
// Une liste : des lignes du Sheet sont insérées ou retirées À SA FIN s'il en manque ou s'il y en a trop, puis la bande qui change est écrite
function cdgAppliquer_(ss, sh, k, debut, plan, tout) {
  const avant = plan.avant.slice(), voulues = plan.voulues.slice(), ecart = voulues.length - avant.length, fin = avant.length - plan.sep;
  if (ecart > 0) { sh.insertRowsBefore(debut + fin + 1, ecart); avant.splice.apply(avant, [fin, 0].concat(new Array(ecart).fill(null))); }
  else if (ecart < 0) {
    const de = voulues.length - plan.sep, trop = -ecart, nc = sh.getLastColumn();
    // une note écrite à droite de ces lignes (après la colonne K) : elles sont vidées, pas retirées
    const libre = nc <= CD_B.cols || sh.getRange(debut + de + 1, CD_B.cols + 1, trop, nc - CD_B.cols).getValues().every(l => l.every(x => !plTexte_(x)));
    if (libre) { sh.deleteRows(debut + de + 1, trop); avant.splice(de, trop); }
    else while (voulues.length < avant.length) voulues.push(cdBlanche_());
  }
  const change = voulues.map((y, i) => !!tout || !cdMeme_(avant[i], y)), a = change.indexOf(true), b = change.lastIndexOf(true);
  if (a < 0) return 1;
  const bande = voulues.slice(a, b + 1);
  const habiller = !!tout || bande.some((y, i) => !avant[a + i] || y.cases !== [0, 1].filter(c => typeof avant[a + i].v[c] === 'boolean').length);
  cdgEcrireBande_(ss, sh, k, debut + a + 1, bande, habiller);
  return bande.length;
}
// Des lignes qui se suivent, dans la liste k. habiller : repose aussi les cases à cocher, la liste de choix et la présentation (une ligne
// insérée par Google copie l'allure de sa voisine : le vert et les listes de choix de la ligne « ➕ », par exemple)
function cdgEcrireBande_(ss, sh, k, ligne, bande, habiller) {
  const zone = sh.getRange(ligne, 1, bande.length, CD_B.cols), l = cdListes_()[0].listes[k], avec = bande.filter(y => y.cases).length;
  if (habiller) {
    zone.clearDataValidations();
    zone.setBackground(null); zone.setFontWeight('normal'); zone.setHorizontalAlignment(null); zone.setNumberFormat('@');
    // les lignes avec des cases à cocher sont toujours en haut de la bande
    if (avec) {
      const cases = sh.getRange(ligne, 1, avec, l.famille ? 2 : 1);
      cases.setNumberFormat('General'); cases.insertCheckboxes();
      const re = l.famille ? ss.getSheetByName(SR_ONGLETS.reglages) : null;
      if (re && re.getMaxColumns() >= l.colTypes) sh.getRange(ligne, 1 + CD_A.type, avec, 1)
        .setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(re.getRange(SR_R.lig1, l.colTypes, SR_R.max, 1), true).setAllowInvalid(true).build());
      // (1.30) une saisie libre n'a pas de type à choisir
      if (re) bande.forEach((y, i) => { if (y.libre) sh.getRange(ligne + i, 1 + CD_A.type).clearDataValidations(); });
    }
  }
  zone.setValues(bande.map(y => y.v.map(cdgSur_)));
  zone.setFontColors(bande.map(y => y.v.map(() => y.c || '#000000')));
  zone.setBackgrounds(bande.map(y => y.v.map(() => CD_FOND_DE[String(y.c || '').toLowerCase()] || null)));      // (1.30) le fond pâle de la couleur
}
// Ce que la page contient, rangé par nature (pour la refaire) : { series: [portes, vitrages], bons, plus, dessous (les lignes sous « ➕ ») }
function cdModele_(page) {
  const m = { series: [[], []], bons: [], plus: page.plus > -1 ? page.v[page.plus] : null, dessous: page.v.slice(page.suite) };
  let k = 0;
  page.v.slice(0, page.plus > -1 ? page.plus : page.suite).forEach((v, i) => {
    const t = [0, 1, 2].filter(n => i > 0 && (page.titres[n] === i || page.entetes[n] === i))[0];
    if (t !== undefined) { k = t; return; }
    if (!i || (page.titres[0] > 1 && i < page.titres[0])) return;      // (1.32) le bloc « SUITES À DONNER » n'est pas une liste
    // (1.30) une saisie libre rangée dans PORTES ou VITRAGES reste une ligne de sa liste
    if (k < 2 && cdLibreLu_(v)) m.series[k].push(v); else if (cdBonLu_(v)) m.bons.push(v); else if (k < 2 && srLireNumero_(v[CD_A.numero])) m.series[k].push(v);
  });
  return m;
}
// La page entière, en une seule écriture des valeurs (coupée avant, l'ancienne est intacte ; coupée après, « Vérifier l'atelier » remet
// l'allure). lignes = les trois listes (cdLignesVoulues_) ; plus = la saisie en cours, ou null ; derniere = la dernière ligne à refaire :
// ce qui est dessous n'est ni lu ni réécrit, il descend s'il faut de la place ; large = le nombre de colonnes à refaire.
function cdgEcrirePage_(ss, sh, lignes, plus, derniere, large) {
  const page = [], blocs = [], ajouter = v => page.push(v.map(cdgSur_).concat(new Array(large - v.length).fill('')));
  cdListes_()[0].listes.forEach((l, k) => {
    if (k) ajouter([]);
    ajouter([l.titre]); ajouter(l.entetes);
    blocs.push(page.length);
    lignes[k].forEach(y => ajouter(y.v));
  });
  ajouter(new Array(CD_B.cols).fill('').map((x, k) => (!k ? CD_PLUS : k === CD_B.alerte ? CD_PLUS_AIDE : plus && CD_PLUS_CASES.indexOf(k) > -1 ? plTexte_(plus[k]) : '')));
  const haut = Math.max(page.length, derniere - 1);
  if (sh.getLastRow() > derniere && haut > derniere - 1) sh.insertRowsBefore(derniere + 1, haut - derniere + 1);
  if (haut + 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), haut + 1 - sh.getMaxRows());
  while (page.length < haut) ajouter([]);
  const zone = sh.getRange(2, 1, haut, large);
  zone.clearDataValidations(); zone.clearNote();
  zone.setBackground(null); zone.setFontColor('#000000'); zone.setFontWeight('normal'); zone.setHorizontalAlignment(null);
  zone.setNumberFormats(page.map(v => v.map(x => (typeof x === 'boolean' ? 'General' : '@'))));
  zone.setValues(page);
  lignes.forEach((l, k) => cdgEcrireBande_(ss, sh, k, 2 + blocs[k], l, true));
  cdgPresenter_(ss, sh);
}
// Les titres, les en-têtes et la ligne « ➕ » : remis en état (aucune liste n'est touchée, ni ce qui est tapé sur la ligne « ➕ »)
function cdgPresenter_(ss, sh) {
  const page = cdgLirePage_(sh);
  if (!page || !page.saine) return;
  cdListes_()[0].listes.forEach((l, k) => {
    const titre = sh.getRange(page.titres[k] + 1, 1);
    if (plTexte_(page.v[page.titres[k]][0]) !== l.titre) titre.setValue(l.titre);
    titre.setFontWeight('bold');
    const p = sh.getRange(page.entetes[k] + 1, 1, 1, l.entetes.length);
    if (l.entetes.some((t, i) => plTexte_(page.v[page.entetes[k]][i]) !== t)) p.setValues([l.entetes]);
    p.setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
    if (l.famille) { sh.getRange(page.entetes[k] + 1, 1 + CD_A.sans).setNote('Sur une série : « sans » est écrit dans ' + SR_ONGLETS.series + '. Sur une saisie libre (en violet) : la commande est annulée dans ' + CD_ONGLETS.commandes + '.'); return; }
    sh.getRange(page.entetes[k] + 1, 1 + CD_B.commandee).setNote('Coche le jour où tu passes la commande : « Commandée le » = aujourd’hui dans ' + CD_ONGLETS.commandes + '. Décochée le jour même, la date est retirée si rien n’a été complété.');
    sh.getRange(page.entetes[k] + 1, 1 + CD_B.ligne).setNote('La ligne de cette commande dans l’onglet ' + CD_ONGLETS.commandes + '.');
  });
  cdgPoserPlus_(ss, sh, page.plus + 1);
}

// ══════════════════════════════════════════════════════════
// PLANNING 1.26 (demande de Franck du 17/12/2026) — LES BONS PRÊTS, PAS PARTIS : « AUTRES À COMMANDER » (planning 1.28)
//   - une ligne « ➕ » : Franck y tape un « à commander » libre, puis « ok » sur le signe ; elle est sous la dernière ligne (1.28) ;
//   - une case « Commandée » par ligne : elle date la ligne de COMMANDES d'aujourd'hui ;
//   - « Ligne » (K) : le numéro de la ligne dans COMMANDES.
// COMMANDES reste la seule source : cette liste n'en est qu'une copie. Les colonnes A à F tombent sous celles des séries.
// La ligne « ➕ » est un BROUILLON : aucun calcul n'y écrit, sauf son signe.
// ══════════════════════════════════════════════════════════
const CD_B = { cols: 11, commandee: 0, besoin: 1, famille: 2, chantier: 3, resume: 4, remarque: 5, fournisseur: 6, series: 7, alerte: 8, bon: 9, ligne: 10 };
const CD_PLUS = '➕', CD_PLUS_ATTENTE = '⏳', CD_PLUS_AIDE = '◂ ok sur ' + CD_PLUS;
const CD_PLUS_CASES = [CD_B.besoin, CD_B.famille, CD_B.chantier, CD_B.resume, CD_B.remarque, CD_B.fournisseur, CD_B.series];
const CD_PLUS_NOTE = 'Remplis la ligne (Famille et Résumé obligatoires), puis tape ok ici : la ligne est créée dans COMMANDES, sans « Commandée le ». Famille Portes ou Vitrage : elle va dans sa liste, en violet ; sinon elle s’ajoute juste au-dessus. Les listes sont triées chaque nuit.';
const CD_PLUS_SEULE = 'Écris sur la ligne « ➕ », sous la liste : elle seule crée une commande.';
const CD_PLUS_FOND = '#E2F0D9', CD_B_FOND_PROGRAMME = '#F3F3F3';
const CD_PLUS_MS = { verrou: 12000, calcul: 15000 };      // Google coupe une frappe à 30 secondes
// Les colonnes de COMMANDES montrées dans la liste, dans l'ordre de CD_B (de « Besoin » à « Bon »)
const CD_B_SOURCES = [CD_C.besoin, CD_C.famille, CD_C.chantier, CD_C.resume, CD_C.remarque, CD_C.fournisseur, CD_C.series, CD_C.alerte, CD_C.bon];
// La disposition d'AVANT le planning 1.28 : les trois listes côte à côte (A à F, H à M, O à V), et, en 1.26 et 1.27, la ligne « ➕ »
// (ligne 4) et les colonnes N, W et X. ordre = où était chaque case de CD_B, à partir de la colonne N.
const CD_AVANT = { vitrage: 8, bons: 14, formule: 15, cols: 24, ordre: [0, 1, 3, 4, 6, 9, 2, 5, 8, 7, 10],
  entetes: ['Besoin', 'Fournisseur', 'Famille', 'Chantier', 'Série(s)', 'Résumé', 'Bon', 'Alerte'], titre: 'BONS PRÊTS, PAS PARTIS (toutes familles ; les plus pressés en haut)',
  titres: ['PORTES À COMMANDER — coche « Commandée » : la ligne est créée dans COMMANDES (en rouge : la série est déjà placée)', 'VITRAGES À COMMANDER'], rouge: '=$V4<>""' };

// ── les règles (aucun service de Google) ──
// Ce que la liste montre d'une ligne de COMMANDES (neuf textes)
function cdBonVu_(r) { return CD_B_SOURCES.map(c => plTexte_(r[c - 1])); }
// Ce qui fait qu'une commande est « la même » après une retouche ou un déplacement : famille, chantier, série(s), résumé
function cdBonCle_(v) { return [CD_B.famille, CD_B.chantier, CD_B.series, CD_B.resume].map(k => plNorm_(v[k - 1])).join('|'); }
// Deux contenus identiques (l'alerte, calculée, ne compte pas)
function cdBonPareil_(a, b) { return a.every((x, k) => k === CD_B.alerte - 1 || x === b[k]); }
// Une ligne de la liste, telle que lue dans l'onglet. grise : elle n'est plus à commander (« ✓ 12 » dans « Ligne »)
function cdBonLu_(l) {
  const m = /^(✓ )?(\d+)$/.exec(plTexte_(l[CD_B.ligne]));
  if (!m) return null;
  const v = l.slice(1, CD_B.ligne).map(plTexte_), grise = !!m[1];
  // une ligne grisée dit son état devant la remarque (« ✓ commandée — porte à gauche ») : la remarque d'origine est retrouvée
  if (grise) { const r = /^✓ [^—]+?(?: — ([\s\S]*))?$/.exec(v[CD_B.remarque - 1]); if (r) v[CD_B.remarque - 1] = r[1] || ''; }
  return { coche: l[CD_B.commandee] === true, v: v, ligne: Number(m[2]), grise: grise };
}
// LA LISTE VOULUE. vues = les lignes affichées (cdBonLu_) ; bons = [{ ligne, v }] (à commander) ; suivi = { ligne : { cle, etat } }
// de toutes les lignes de COMMANDES. compact : refaite et triée (la nuit, « Vérifier l'atelier »). Sinon les lignes NE CHANGENT PAS
// DE PLACE : une commande partie reste, grisée ; une nouvelle s'ajoute en bas. Une case cochée pas encore prise est gardée, mais
// seulement si la ligne montre toujours exactement la même commande.
// Rend [{ v: [les onze cases], gris }]
function cdBonsVoulus_(vues, bons, suivi, compact, forme) {
  const F = forme || cdFormeAutres_(), pris = {}, donne = vues.map(() => null), libres = () => bons.filter(b => !pris[b.ligne]);
  const prendre = (i, b) => { if (b && !pris[b.ligne]) { pris[b.ligne] = true; donne[i] = b; } };
  const cases = (b, coche, sans) => ({ v: F.ligne(b, coche, sans), gris: false });
  vues.forEach((x, i) => prendre(i, bons.filter(b => b.ligne === x.ligne && F.cle(b.v) === F.cle(x.v))[0]));                  // la même, à sa ligne
  vues.forEach((x, i) => {                                                                                                  // la même, déplacée dans COMMANDES
    if (donne[i]) return;
    const cle = F.cle(x.v), l = libres().filter(b => F.cle(b.v) === cle);
    if (l.length === 1 && vues.filter((y, k) => !donne[k] && F.cle(y.v) === cle).length === 1) prendre(i, l[0]);
  });
  if (!compact) vues.forEach((x, i) => { if (!donne[i] && !x.grise) prendre(i, libres().filter(b => b.ligne === x.ligne)[0]); });       // retouchée dans COMMANDES
  const intacte = i => !vues[i].grise && F.pareil(vues[i].v, donne[i].v), coche = i => vues[i].coche && intacte(i), sans = i => !!vues[i].sans && intacte(i);
  // les plus pressés en haut ; sans « Besoin », en bas (comme la formule d'avant)
  const besoin = b => (b.tri !== undefined ? b.tri : b.v[0]) || '~';
  const trier = l => l.slice().sort((a, b) => { const x = besoin(a), y = besoin(b); return x < y ? -1 : x > y ? 1 : a.ligne - b.ligne; });
  if (compact) {
    const cochees = {};
    vues.forEach((x, i) => { if (donne[i] && (coche(i) || sans(i))) cochees[donne[i].ligne] = [coche(i), sans(i)]; });
    return trier(bons).map(b => cases(b, !!cochees[b.ligne] && cochees[b.ligne][0], !!cochees[b.ligne] && cochees[b.ligne][1]));
  }
  return vues.map((x, i) => {
    if (donne[i]) return cases(donne[i], coche(i), sans(i));
    // elle n'est plus à commander : son état est lu à sa ligne ou, si COMMANDES a été triée, à la seule ligne qui porte la même commande
    const cle = F.cle(x.v), partie = l => !!suivi[l] && F.cleSuivi(suivi[l]) === cle && suivi[l].etat !== CD_ETATS.aCommander;
    const ailleurs = partie(x.ligne) ? [x.ligne] : Object.keys(suivi).filter(partie), ligne = ailleurs.length === 1 ? Number(ailleurs[0]) : 0;
    // (relecture 1.30) toujours « à commander », mais plus dans cette liste (sa famille a changé, ou sa série la montre maintenant)
    const ailleurs2 = !ligne && !!suivi[x.ligne] && suivi[x.ligne].etat === CD_ETATS.aCommander && F.encore(suivi[x.ligne], x.v);
    return { v: F.grise(x, ligne ? suivi[ligne].etat : '', ligne || x.ligne, ailleurs2 ? CD_AILLEURS : ''), gris: true };
  }).concat(trier(libres()).map(b => cases(b, false, false)));
}
// LES DEUX FORMES D'UNE SAISIE LIBRE DANS L'ONGLET (planning 1.30). Chacune dit : cle (ce qui fait que c'est « la même » commande),
// pareil (deux contenus identiques), vu (ce que la liste montrerait d'une ligne de COMMANDES ; null si elle n'a rien à faire dans cette
// liste), cleSuivi (la clé gardée par le calcul), encore (la ligne de COMMANDES porte toujours cette commande, famille mise à part), ligne (les onze cases d'une ligne à commander), grise (celles d'une ligne qui ne l'est plus).
// Dans AUTRES À COMMANDER : les neuf textes de la commande, de « Besoin » à « Bon ».
function cdFormeAutres_() {
  const sansFamille = c => String(c).split('|').slice(1).join('|');
  return { cle: cdBonCle_, pareil: cdBonPareil_, vu: r => cdBonVu_(r), cleSuivi: s => s.cle, encore: (s, v) => sansFamille(s.cle) === sansFamille(cdBonCle_(v)), ligne: (b, coche) => [coche].concat(b.v, [String(b.ligne)]),
    grise: (x, etat, ligne, texte) => {
      const v = x.v.slice(), remarque = v[CD_B.remarque - 1];
      v[CD_B.alerte - 1] = '';
      v[CD_B.remarque - 1] = CD_A_FAIT + ' ' + (etat || texte || 'plus à commander') + (remarque ? ' — ' + remarque : '');
      return [!!etat && etat !== CD_ETATS.annulee].concat(v, [CD_A_FAIT + ' ' + ligne]);
    } };
}
// Dans PORTES ou VITRAGES À COMMANDER : trois textes seulement, sous les colonnes des séries — le numéro (« Série(s) » de la commande :
// un ancien numéro, ou B…), « chantier — résumé », et la remarque (précédée du besoin : « besoin S50 — … »). Le reste se lit dans COMMANDES.
function cdLibreVu_(v) {
  const besoin = v[CD_B.besoin - 1], court = /^\d{4}-S\d{2}$/.test(besoin) ? 'S' + besoin.slice(-2) : besoin;
  return [v[CD_B.series - 1], [v[CD_B.chantier - 1], v[CD_B.resume - 1]].filter(Boolean).join(' — '), [besoin ? 'besoin ' + court : '', v[CD_B.remarque - 1]].filter(Boolean).join(' — ')];
}
function cdLibreCle_(v) { return plNorm_(v[0]) + '|' + plNorm_(v[1]); }
function cdFormeLibre_(famille) {
  const vide = ['', '', '', ''];
  return { cle: cdLibreCle_, pareil: (a, b) => a.every((x, k) => x === b[k]), cleSuivi: s => (s.famille === famille ? s.libre : null), encore: (s, v) => s.libre === cdLibreCle_(v),
    vu: r => (plNorm_(r[CD_C.famille - 1]) === plNorm_(famille) ? cdLibreVu_(cdBonVu_(r)) : null),
    ligne: (b, coche, sans) => [coche, !!sans, b.v[0], b.v[1], '', b.v[2]].concat(vide, [String(b.ligne)]),
    grise: (x, etat, ligne, texte) => [!!etat && etat !== CD_ETATS.annulee, etat === CD_ETATS.annulee, x.v[0], x.v[1], '', CD_A_FAIT + ' ' + (etat || texte || 'plus à commander') + (x.v[2] ? ' — ' + x.v[2] : '')].concat(vide, [CD_A_FAIT + ' ' + ligne]) };
}
// Une saisie libre, telle que lue dans PORTES ou VITRAGES À COMMANDER : sa « Ligne » en colonne K, et deux cases à cocher (une ligne de
// AUTRES À COMMANDER a du texte en B : ce n'en est pas une). sans : « Rien à commander » est cochée.
function cdLibreLu_(l) {
  const m = /^(✓ )?(\d+)$/.exec(plTexte_(l[CD_B.ligne]));
  if (!m || typeof l[CD_A.sans] !== 'boolean') return null;
  const grise = !!m[1];
  let remarque = plTexte_(l[CD_A.remarque]);
  if (grise) { const r = /^✓ [^—]+?(?: — ([\s\S]*))?$/.exec(remarque); if (r) remarque = r[1] || ''; }
  return { coche: l[CD_A.commandee] === true, sans: l[CD_A.sans] === true, v: [plTexte_(l[CD_A.numero]), plTexte_(l[CD_A.chantier]), remarque], ligne: Number(m[2]), grise: grise };
}

// ── les gestes sur le Sheet ──
// Un texte qui commencerait comme une formule est écrit comme un texte (apostrophe devant, que Google n'affiche pas)
function cdgSur_(v) { return typeof v === 'string' && /^[=+\-@]/.test(v) ? '\'' + v : v; }
// L'allure de la ligne « ➕ » (l = sa ligne) et ses listes de choix. Ne touche jamais à ce qui y est tapé.
function cdgPoserPlus_(ss, sh, l) {
  const re = ss.getSheetByName(SR_ONGLETS.reglages), fo = ss.getSheetByName(CD_ONGLETS.fournisseurs), textes = [CD_PLUS_AIDE, '', ''];
  const choix = plage => SpreadsheetApp.newDataValidation().requireValueInRange(plage, true).setAllowInvalid(true).build();
  const ligne = sh.getRange(l, 1, 1, CD_B.cols), signe = sh.getRange(l, 1), aide = sh.getRange(l, 1 + CD_B.alerte, 1, textes.length);
  ligne.clearDataValidations();      // (une case collée par-dessus a pu retirer ou changer la liste de choix)
  ligne.setNumberFormat('@').setWrap(false); ligne.setFontColor('#000000').setFontWeight('normal').setBackground(CD_PLUS_FOND);
  if (!plTexte_(signe.getValue())) signe.setValue(CD_PLUS);
  signe.setNote(CD_PLUS_NOTE).setFontWeight('bold').setHorizontalAlignment('center');
  if (aide.getValues()[0].some((v, k) => plTexte_(v) !== textes[k])) aide.setValues([textes]);
  aide.setBackground(CD_B_FOND_PROGRAMME).setFontColor('#666666');
  if (re) {
    sh.getRange(l, 1 + CD_B.famille).setDataValidation(choix(re.getRange(SR_R.lig1, CD_R.colFamille, SR_R.max, 1)));
    sh.getRange(l, 1 + CD_B.chantier).setDataValidation(choix(re.getRange(SR_R.lig1, CD_R.colChantiers, PL_L.max, 1)));
  }
  if (fo && typeof FR_C !== 'undefined' && frgOnglet_(ss)) sh.getRange(l, 1 + CD_B.fournisseur).setDataValidation(choix(fo.getRange(2, FR_C.nom, FR_LIGNES_MAX, 1)));
}
// LA DISPOSITION D'AVANT, lue et rangée comme la nouvelle : { series: [portes, vitrages], bons, plus, ecrits (la liste de la 1.26), formule, v }
function cdgLireAvant_(sh) {
  if (sh.getMaxColumns() < CD_AVANT.cols) sh.insertColumnsAfter(sh.getMaxColumns(), CD_AVANT.cols - sh.getMaxColumns());
  const v = sh.getRange(1, 1, Math.max(CD_L.ligFormule, sh.getLastRow()), CD_AVANT.cols).getValues(), t = (l, c) => plTexte_(v[l - 1][c - 1]), b = CD_AVANT.bons;
  // reconnue à « Commandée » en N3, ou à « Remarque » et « Ligne » en W3 et X3 (un titre effacé par erreur)
  const ecrits = t(CD_L.ligEntetes, b) === CD_A_COMMANDEE || (t(CD_L.ligEntetes, b + 9) === 'Remarque' && t(CD_L.ligEntetes, b + 10) === 'Ligne');
  const lignes = v.slice(CD_L.ligFormule - 1), serie = c => lignes.map(l => l.slice(c - 1, c - 1 + CD_A.cols)).filter(l => srLireNumero_(l[CD_A.numero]));
  const droite = ecrits ? lignes.map(l => CD_AVANT.ordre.map(k => l[b - 1 + k])) : [], formule = !!sh.getRange(CD_L.ligFormule, CD_AVANT.formule).getFormula();
  if (formule && droite.length) droite[0][CD_B.besoin] = '';                       // une formule restée là n'est pas une saisie
  // la ligne « ➕ » : à son signe ou à son aide (une ligne a pu être insérée au-dessus), sinon la première
  const signe = droite.findIndex(l => !cdBonLu_(l) && ([CD_PLUS, CD_PLUS_ATTENTE].indexOf(plTexte_(l[0])) > -1 || plNorm_(l[0]) === 'ok' || plTexte_(l[CD_B.bon]) === CD_PLUS_AIDE)), plus = droite[Math.max(0, signe)];
  return { series: [serie(1), serie(CD_AVANT.vitrage)], bons: droite.filter(cdBonLu_), plus: plus && !cdBonLu_(plus) ? plus : null, ecrits: ecrits, formule: formule, v: v };
}
// DE CÔTE À CÔTE (toutes les versions d'avant) À L'UNE SOUS L'AUTRE : « Vérifier l'atelier », « Installer… ». Les cases cochées pas encore
// prises et la saisie de la ligne « ➕ » suivent. Les largeurs des colonnes ne sont pas touchées. Le calcul qui suit complète les listes.
// Déjà fait : rien (les titres et la ligne « ➕ » sont remis en état par le calcul des moments calmes). Rend la ligne du bilan, ou ''.
function cdgConvertirACommander_(ss) {
  const sh = ss.getSheetByName(CD_ONGLETS.aCommander), ou = 'Onglet ' + CD_ONGLETS.aCommander + ' : ';
  if (!sh) return '';
  if (cdgLirePage_(sh)) return '';
  if (plTexte_(sh.getRange(CD_L.ligTitre, 1).getValue()).indexOf('PORTES À COMMANDER') !== 0 && plTexte_(sh.getRange(CD_L.ligEntetes, 1).getValue()) !== CD_A_COMMANDEE)
    return '⚠ ' + ou + 'il ne ressemble pas à la liste du programme ; il est laissé tel quel. Renomme-le, puis relance « Installer les commandes d’atelier » : un onglet neuf sera créé.';
  return cdgSousVerrouDessin_(() => {
    const m = cdgLireAvant_(sh), occupees = [];
    // ce que Franck a pu écrire à la main dans les colonnes que les versions d'avant laissaient libres (G, et N, W, X avant la 1.26)
    // (sans « VITRAGES À COMMANDER » en H2, c'est notre page abîmée par un ancien programme recollé sans le menu de retour : elle est refaite)
    if (plTexte_(m.v[CD_L.ligTitre - 1][CD_AVANT.vitrage - 1]).indexOf('VITRAGES') === 0) [7].concat(m.ecrits ? [] : [14, 23, 24]).forEach(c => m.v.slice(1).forEach((l, i) => { if (plTexte_(l[c - 1])) occupees.push(cdCol_(c) + (i + 2)); }));
    if (occupees.length) return '⚠ ' + ou + 'les trois listes ne sont pas mises l’une sous l’autre, car ces cases sont déjà remplies : ' + occupees.slice(0, 5).join(', ') + '. Déplace ce que tu y as écrit, puis relance « Vérifier l’atelier ».';
    if (m.formule && !m.ecrits && /^#/.test(plTexte_(sh.getRange(CD_L.ligFormule, CD_AVANT.formule).getDisplayValues()[0][0])))
      return '⚠ ' + ou + 'du texte tapé à la main bloque la liste « BONS PRÊTS, PAS PARTIS » ; rien n’est changé. Efface-le, puis relance « Vérifier l’atelier ».';
    const bloc = (l, k) => (l.length ? l.map(x => ({ v: x.concat(new Array(CD_B.cols - x.length).fill('')).map((y, i) => (i < (k < 2 ? 2 : 1) ? y === true : plTexte_(y))), c: '#000000', cases: k < 2 ? 2 : 1 })) : [cdAucune_(k)]);
    try { sh.getProtections(SpreadsheetApp.ProtectionType.RANGE).forEach(p => { if (p.getDescription() === CD_PROTECTION_LISTE) p.remove(); }); } catch (err) { console.error('À COMMANDER, protection :', err && err.message); }
    // le rouge des alertes est maintenant écrit ligne par ligne : la règle de couleur des anciennes colonnes est retirée
    try { sh.setConditionalFormatRules(sh.getConditionalFormatRules().filter(r => cdgFormuleNormale_(cdgFormuleRegle_(r)) !== CD_AVANT.rouge)); } catch (err) { console.error('À COMMANDER, couleurs :', err && err.message); }
    try { sh.setFrozenRows(CD_L.ligInfo); } catch (err) { console.error('À COMMANDER, lignes figées :', err && err.message); }
    // l'écriture en dernier : coupé avant, tout est à refaire et se refait ; coupé pendant, le calcul qui suit remet l'allure
    cdgEcrirePage_(ss, sh, [bloc(m.series[0], 0), bloc(m.series[1], 1), bloc(m.bons, 2)], m.plus, sh.getLastRow(), CD_AVANT.cols);
    return '✅ ' + ou + 'les trois listes sont maintenant l’une sous l’autre, à partir de la colonne A : les portes, les vitrages, puis « AUTRES À COMMANDER » avec la ligne « ' + CD_PLUS + ' » à la fin. Tes largeurs de colonnes n’ont pas changé.';
  }) || '⚠ ' + ou + 'une commande est en train d’être créée : rien n’est changé. Relance « Vérifier l’atelier » dans une minute.';
}
// LE RETOUR ARRIÈRE (menu « Remettre À COMMANDER comme avant ») : les trois listes de nouveau côte à côte, et les bons prêts par la
// formule du planning 1.25. C'est ce que comprennent la 1.25, la 1.26 et la 1.27. COMMANDES et les largeurs ne sont pas touchés.
// Une saisie en cours sur la ligne « ➕ » bloque le geste : elle ne doit pas être perdue. Coupé, il se relance. Rend { fait, message }.
function cdgDispositionAvant_(ss) {
  const sh = ss.getSheetByName(CD_ONGLETS.aCommander), non = message => ({ fait: false, message: message + ' Rien n’a été changé.' });
  if (!sh || (!cdgLirePage_(sh) && plTexte_(sh.getRange(CD_L.ligEntetes, 1).getValue()) !== CD_A_COMMANDEE)) return non('L’onglet ' + CD_ONGLETS.aCommander + ' n’est pas reconnu.');
  return cdgSousVerrouDessin_(() => {
    // (1.32) le bloc « SUITES À DONNER » est retiré d'abord : la disposition d'avant ne le connaît pas (les questions restent dans SÉRIES)
    try { const p0 = cdgLirePage_(sh); if (p0 && p0.suites && cdgSuites_(ss, sh, p0, { suites: { ouvertes: [], reponses: {} } }, true)) SpreadsheetApp.flush(); } catch (err) { console.error('À COMMANDER, suites à donner :', err && err.message); }
    const la = cdgLirePage_(sh), m = la ? cdModele_(la) : cdgLireAvant_(sh), voulue = cdFormules_().bons, L = cdListes_()[0].listes, large = CD_AVANT.cols;
    if (sh.getMaxColumns() < large) sh.insertColumnsAfter(sh.getMaxColumns(), large - sh.getMaxColumns());
    const formule = sh.getRange(CD_L.ligFormule, CD_AVANT.formule), regles = sh.getConditionalFormatRules(), rouge = regles.some(r => cdgFormuleNormale_(cdgFormuleRegle_(r)) === CD_AVANT.rouge);
    if (!la && !m.ecrits && rouge && cdgFormuleNormale_(formule.getFormula()) === cdgFormuleNormale_(voulue)) return non('Les trois listes sont déjà côte à côte, avec la formule.');
    if (m.plus && CD_PLUS_CASES.some(k => plTexte_(m.plus[k]))) return non('La ligne « ' + CD_PLUS + ' » contient une saisie : tape ok pour la créer, ou vide-la, puis relance ce menu.');
    // (1.30) les saisies libres rangées dans PORTES / VITRAGES ne sont pas recopiées : la formule des bons prêts les montre toutes
    const rangees = la ? m.series.map(s => s.map(cdLibreLu_).filter(Boolean)) : [[], []];
    if (la) m.series = m.series.map(s => s.filter(x => !cdLibreLu_(x)));
    const attente = m.bons.map(cdBonLu_).filter(x => x && x.coche && !x.grise).map(x => x.v[CD_B.resume - 1]).concat(rangees[0].concat(rangees[1]).filter(x => (x.coche || x.sans) && !x.grise).map(x => x.v[1]));
    if (attente.length) return non('Une case vient d’être cochée et n’est pas encore prise (' + attente[0].slice(0, 40) + '). Décoche-la ou attends la fin du calcul, puis relance ce menu.');
    if ((m.dessous || []).some(l => l.some(x => plTexte_(x)))) return non('Il y a du texte sous la ligne « ' + CD_PLUS + ' » : déplace-le ou efface-le, puis relance ce menu.');
    const nc = la ? sh.getLastColumn() : 0, aCote = [];
    if (nc > CD_B.cols) sh.getRange(2, CD_B.cols + 1, Math.max(1, sh.getLastRow() - 1), nc - CD_B.cols).getValues().forEach((l, i) => l.forEach((x, k) => { if (plTexte_(x) && CD_B.cols + 1 + k <= large) aCote.push(cdCol_(CD_B.cols + 1 + k) + (i + 2)); }));
    if (aCote.length) return non('Ces cases, à droite des listes, sont remplies : ' + aCote.slice(0, 5).join(', ') + '. Déplace ce que tu y as écrit, puis relance ce menu.');
    const haut = Math.max(3, sh.getLastRow() - 1, m.series[0].length + 2, m.series[1].length + 2), grille = Array.from({ length: haut }, () => new Array(large).fill(''));
    if (haut + 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), haut + 1 - sh.getMaxRows());
    const poser = (l, c, textes) => textes.forEach((x, k) => { grille[l - 2][c - 1 + k] = cdgSur_(x); }), cols = [1, CD_AVANT.vitrage];
    cols.forEach((c, k) => {
      poser(CD_L.ligTitre, c, [CD_AVANT.titres[k]]); poser(CD_L.ligEntetes, c, L[k].entetes);
      if (!m.series[k].length) poser(CD_L.ligFormule, c + CD_A.numero, [CD_AUCUNE]);
      m.series[k].forEach((x, i) => poser(CD_L.ligFormule + i, c, x.slice(0, CD_A.cols).map((y, j) => (j < 2 ? y === true : plTexte_(y)))));
    });
    poser(CD_L.ligTitre, CD_AVANT.formule, [CD_AVANT.titre]); poser(CD_L.ligEntetes, CD_AVANT.formule, CD_AVANT.entetes);
    const zone = sh.getRange(2, 1, haut, large);
    zone.clearDataValidations(); zone.clearNote();
    zone.setBackground(null); zone.setFontColor('#000000'); zone.setFontWeight('normal'); zone.setHorizontalAlignment(null); zone.setNumberFormat('General');
    zone.setValues(grille);
    srgFormule_(formule, voulue);
    const re = ss.getSheetByName(SR_ONGLETS.reglages);
    cols.forEach((c, k) => {
      const n = m.series[k].length;
      if (!n) return;
      sh.getRange(CD_L.ligFormule, c + CD_A.numero, n, CD_A.cols - CD_A.numero).setNumberFormat('@');
      sh.getRange(CD_L.ligFormule, c, n, 2).insertCheckboxes();
      if (re && re.getMaxColumns() >= L[k].colTypes) sh.getRange(CD_L.ligFormule, c + CD_A.type, n, 1)
        .setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(re.getRange(SR_R.lig1, L[k].colTypes, SR_R.max, 1), true).setAllowInvalid(true).build());
      sh.getRange(CD_L.ligFormule, c, n, CD_A.cols).setFontColors(m.series[k].map(x => new Array(CD_A.cols).fill(plTexte_(x[CD_A.remarque]).charAt(0) === CD_A_FAIT ? SR_GRIS : '#000000')));
    });
    cols.concat([CD_AVANT.formule]).forEach((c, k) => {
      sh.getRange(CD_L.ligTitre, c).setFontWeight('bold');
      sh.getRange(CD_L.ligEntetes, c, 1, k < 2 ? CD_A.cols : CD_AVANT.entetes.length).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
    });
    sh.setFrozenRows(CD_L.ligEntetes);
    // la règle de couleur en dernier : elle dit que le retour est allé au bout
    if (!rouge) sh.setConditionalFormatRules(regles.concat([SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(CD_AVANT.rouge).setFontColor(PL_ROUGE).setBold(true)
      .setRanges([sh.getRange(CD_L.ligFormule, CD_AVANT.formule, Math.min(CD_L.lignesMiseEnForme, sh.getMaxRows() - CD_L.ligFormule + 1), CD_AVANT.entetes.length)]).build()]));
    SpreadsheetApp.flush();
    return { fait: true, message: 'Les trois listes sont de nouveau côte à côte, et « BONS PRÊTS, PAS PARTIS » est une formule, sans ligne « ' + CD_PLUS + ' » ni case « Commandée ». Tes largeurs et ' + CD_ONGLETS.commandes
      + ' n’ont pas changé.\n\nRecolle maintenant les deux programmes de la version voulue (1.25, 1.26 ou 1.27). Ne lance pas « Vérifier l’atelier » avant : ce programme-ci remettrait les listes l’une sous l’autre.' };
  }) || non('Une commande est en train d’être créée : relance ce menu dans une minute.');
}

// (relecture) UN VERROU À PART pour CRÉER une ligne dans COMMANDES (celui du script, comme pour le « ok » de PRÉVISION ATELIER) : une
// création n'attend jamais la fin d'un calcul, qui dure plusieurs secondes ; deux créations, ou une création et le rangement, ne se
// croisent pas. Rend null si le verrou n'a pas pu être pris (rien n'a été fait).
function cdgSousVerrouCreation_(fn) {
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(CD_PLUS_MS.verrou)) return null;
  try { return fn(); } finally { try { verrou.releaseLock(); } catch (err) { /* déjà rendu */ } }
}
function cdgRangerSeul_(ss) {
  if (!cdgOnglet_(ss)) return null;
  return cdgSousVerrouCreation_(() => cdgRanger_(ss)) || { rangees: 0, pourquoi: 'une commande est en train d’être créée ; le prochain passage rattrapera' };
}

// ── la ligne « ➕ » ──
// Une commande libre, écrite dans COMMANDES SANS « Commandée le », sur la première ligne libre sous la dernière ligne remplie (jamais
// d'insertion au milieu, aucune ligne écrasée : la ligne est relue juste avant). v = les onze cases de la ligne « ➕ ».
// Le calcul complète ensuite, comme pour une ligne tapée dans COMMANDES. Rend { ok, ligne, message }.
function cdgCreerLibre_(ss, v, aujourdhui, reprise) {
  const t = k => plTexte_(v[k]), non = message => ({ ok: false, ligne: 0, message: message });
  if (!CD_PLUS_CASES.some(t)) return non('La ligne « ' + CD_PLUS + ' » est vide : rien n’a été créé.');
  const manque = [[CD_B.famille, 'la Famille'], [CD_B.resume, 'le Résumé']].filter(x => !t(x[0])).map(x => x[1]);
  if (manque.length) return non('Rien n’a été créé : il manque ' + manque.join(' et ') + '. Complète la ligne « ' + CD_PLUS + ' », puis retape ok.');
  const sh = cdgOnglet_(ss);
  if (!sh) return non('Rien n’a été créé : ' + (cdgTitreFautif_(ss) || 'l’onglet ' + CD_ONGLETS.commandes + ' est introuvable.'));
  const lignes = cdgLire_(sh);
  let derniere = -1;
  lignes.forEach((r, i) => { if (!cdVide_(r)) derniere = i; });
  if (derniere + 1 >= CD_LIGNES_MAX) return non('COMMANDES est plein (' + CD_LIGNES_MAX + ' lignes) : fais l’archive de l’année avant de créer une commande.');
  // (relecture) reprise : le « ok » d'avant a été coupé par Google (« ⏳ » était resté). S'il avait déjà créé la ligne, on prévient une fois
  const d = derniere < 0 ? null : lignes[derniere];
  if (reprise && d && !plTexte_(d[CD_C.commandeeLe - 1]) && plNorm_(d[CD_C.resume - 1]) === plNorm_(v[CD_B.resume]) && plNorm_(d[CD_C.remarque - 1]) === plNorm_(v[CD_B.remarque]))
    return non('Attention : cette commande semble déjà créée (COMMANDES, ligne ' + (derniere + 2) + '). Si c’est elle, vide la ligne « ' + CD_PLUS + ' ». Sinon, retape ok.');
  const ligne = derniere + 3;
  if (ligne > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 20);
  if (!cdVide_(sh.getRange(ligne, 1, 1, CD_C.nb).getValues()[0])) return non('COMMANDES a bougé pendant ton « ok » : rien n’a été créé. Retape ok.');
  const semaine = cdSemaine_(v[CD_B.besoin], aujourdhui), besoin = semaine.erreur ? t(CD_B.besoin) : semaine.code;
  // Fournisseur, Famille, Chantier, Série(s), Résumé se suivent dans COMMANDES, dans cet ordre : une seule écriture
  sh.getRange(ligne, CD_C.fournisseur, 1, 5).setNumberFormat('@').setValues([[CD_B.fournisseur, CD_B.famille, CD_B.chantier, CD_B.series, CD_B.resume].map(k => cdgSur_(t(k)))]);
  if (besoin) sh.getRange(ligne, CD_C.besoin).setNumberFormat('@').setValue(cdgSur_(besoin));
  if (t(CD_B.remarque)) sh.getRange(ligne, CD_C.remarque).setNumberFormat('@').setValue(cdgSur_(t(CD_B.remarque)));
  const rappels = [];
  // (relecture) le programme de publication (la boîte des commandes) n'a pas le même verrou : la ligne est relue, un mélange se verrait
  SpreadsheetApp.flush();
  const la = sh.getRange(ligne, 1, 1, CD_C.nb).getValues()[0], miennes = [CD_C.fournisseur, CD_C.famille, CD_C.chantier, CD_C.series, CD_C.resume, CD_C.besoin, CD_C.remarque];
  if (plTexte_(la[CD_C.resume - 1]) !== t(CD_B.resume) || CD_SAISIE.some(c => miennes.indexOf(c) < 0 && plTexte_(la[c - 1]))) rappels.push('⚠ Une autre commande vient d’arriver sur la même ligne : vérifie la ligne ' + ligne + ' de COMMANDES.');
  if (!t(CD_B.chantier) && !cdSeries_(v[CD_B.series]).numeros.length) rappels.push('Sans chantier : ajoute-le dans COMMANDES si besoin.');
  // (relecture 1.30) pas de doublon : si la série est dans la liste de cette famille, la saisie n'aura pas de ligne à elle
  if ([CD_FAM.portes, CD_FAM.vitrage].some(f => plNorm_(f) === plNorm_(t(CD_B.famille))) && cdSeries_(v[CD_B.series]).numeros.length)
    rappels.push('Si la série ' + cdSeries_(v[CD_B.series]).numeros.join(', ') + ' est déjà dans la liste, cette saisie n’a pas de ligne à elle : la ligne de la série le dit dans sa remarque.');
  if (semaine.erreur) rappels.push('« Besoin » (« ' + t(CD_B.besoin).slice(0, 20) + ' ») n’est pas une semaine lisible : corrige-le dans COMMANDES (par exemple 3).');
  return { ok: true, ligne: ligne, message: 'Créée dans COMMANDES, ligne ' + ligne + ' : ' + t(CD_B.famille) + ', ' + t(CD_B.resume).slice(0, 60) + '.' + (rappels.length ? '\n' + rappels.join('\n') : '') };
}
// Une frappe sur la ligne « ➕ ». Sans « ok » sur le signe : rien à calculer, le brouillon reste. Avec « ok » :
//   1. « ⏳ » tout de suite ; 2. la ligne est créée dans COMMANDES, sous un verrou à part (elle n'attend pas un calcul en cours) ; 3. SEULEMENT ENSUITE la ligne « ➕ » est vidée, case
//   par case : ce qui a été retapé entre-temps pour la saisie suivante reste ; 4. le calcul, qui ajoute la commande dans la liste.
// La ligne est relue SOUS le verrou : deux « ok » rapprochés ne créent pas deux fois la même commande. Si elle a changé depuis le « ok »
// (retapée trop tôt), rien n'est créé, et c'est dit. valeur, ancien = ce que Google dit avoir été tapé sur le signe, et ce qui y était.
function cdgSurPlus_(ss, sh, page, plage, aujourdhui, valeur, ancien) {
  if (plage.getColumn() > 1) return 'brouillon';
  // (planning 1.28) la ligne « ➕ » descend quand une liste s'allonge : elle est cherchée à chaque fois, jamais supposée à sa place
  const lire = () => { const p = cdgLirePage_(sh); return p && p.plus > -1 ? { l: p.plus + 1, v: p.v[p.plus] } : null; };
  const signer = x => { const la = lire(); if (la) sh.getRange(la.l, 1).setValue(x); };
  const t0 = new Date().getTime(), avant = page.v[page.plus];
  // (un calcul a pu remettre le signe juste après la frappe : la valeur donnée par Google compte aussi)
  if (plNorm_(avant[0]) !== 'ok' && !(plage.getNumColumns() === 1 && plNorm_(valeur) === 'ok')) { signer(CD_PLUS); return 'brouillon'; }
  const refuser = (message, fait) => { signer(CD_PLUS); cdgDire_(ss, message); return fait; };
  let verrou = null, r = null;
  try {
    sh.getRange(page.plus + 1, 1).setValue(CD_PLUS_ATTENTE);
    SpreadsheetApp.flush();
    verrou = LockService.getScriptLock();
    if (!verrou.tryLock(CD_PLUS_MS.verrou)) { verrou = null; return refuser('Une autre création est en cours : ton « ok » n’est pas pris, rien n’a été créé. Retape-le.', 'occupé'); }
    const la = lire();
    if (!la) { cdgDire_(ss, 'La ligne « ' + CD_PLUS + ' » n’est plus là : elle est remise au prochain calcul. Rien n’a été créé.'); return 'refus'; }
    const v = la.v;
    if (CD_PLUS_CASES.some(k => plTexte_(v[k])) && CD_PLUS_CASES.some(k => cdgBrut_(v[k]) !== cdgBrut_(avant[k])))
      return refuser('La ligne « ' + CD_PLUS + ' » a changé juste après ton « ok » : rien n’a été créé. Vérifie-la, puis retape ok.', 'refus');
    r = cdgCreerLibre_(ss, v, aujourdhui, plTexte_(ancien) === CD_PLUS_ATTENTE);
    if (!r.ok) return refuser(r.message, 'refus');
    SpreadsheetApp.flush();
    const ici = lire();
    if (!ici) throw new Error('la ligne n’est plus là');
    CD_PLUS_CASES.filter(k => plTexte_(v[k]) && cdgBrut_(ici.v[k]) === cdgBrut_(v[k])).forEach(k => sh.getRange(ici.l, 1 + k).clearContent());
    sh.getRange(ici.l, 1).setValue(CD_PLUS);
    SpreadsheetApp.flush();
    cdgDire_(ss, r.message);
  } catch (err) {
    console.error('À COMMANDER, ok :', err && err.message);
    const raison = String(err && err.message).slice(0, 80);
    try { signer(CD_PLUS); } catch (e2) { /* le calcul suivant le remettra */ }
    cdgDire_(ss, r && r.ok ? r.message + '\nLa ligne « ' + CD_PLUS + ' » n’a pas pu être vidée (' + raison + ') : vide-la à la main, ne retape pas ok.'
      : 'Ton « ok » n’a pas abouti (' + raison + '). Regarde la dernière ligne de COMMANDES avant de le retaper.');
    return 'erreur';
  } finally { if (verrou) { try { verrou.releaseLock(); } catch (err) { /* déjà rendu */ } } }
  if (new Date().getTime() - t0 > CD_PLUS_MS.calcul) { cdgDire_(ss, r.message + '\nElle apparaîtra dans la liste au prochain calcul.'); return 'créée'; }
  cdgSousVerrou_(() => cdgCalculer_(ss, aujourdhui));
  return 'créée';
}

// ── la case « Commandée » ──
// La ligne de COMMANDES d'une ligne de la liste : celle du numéro affiché si elle porte TOUJOURS exactement le même contenu ; sinon la
// seule ligne qui le porte ; sinon 0 (rien ne sera écrit). ouverte = ce que la ligne doit être (à commander, ou datée d'aujourd'hui)
// (planning 1.30, relecture) affichees = les numéros de « Ligne » de TOUTES les lignes de la liste qui montrent la même chose que celle-ci.
// Une saisie libre rangée dans PORTES / VITRAGES ne montre que trois textes : deux commandes différentes (deux fournisseurs) peuvent s'y
// ressembler. Si COMMANDES porte plusieurs lignes pareilles, la ligne affichée n'est crue que si ces lignes sont exactement celles que
// la liste affiche ; sinon COMMANDES a bougé depuis l'affichage (une ligne insérée, un tri) : rien n'est écrit.
function cdLigneDuBon_(lignes, vue, ouverte, forme, affichees) {
  const F = forme || cdFormeAutres_();
  const bonne = r => { if (!r || cdVide_(r) || !ouverte(r)) return false; const v = F.vu(r); return !!v && F.pareil(v, vue.v); };
  const la = lignes[vue.ligne - 2];
  if (bonne(la) && affichees) {
    const toutes = []; lignes.forEach((r, i) => { if (bonne(r)) toutes.push(i + 2); });
    if (toutes.length > 1 && toutes.join(',') !== affichees.slice().sort((a, b) => a - b).join(',')) return 0;
  }
  if (bonne(la)) return vue.ligne;
  // (relecture) la même commande est toujours à sa ligne, mais datée, ou complétée : surtout ne pas se rabattre sur sa jumelle
  if (la && !cdVide_(la)) { const v = F.vu(la); if (v && F.cle(v) === F.cle(vue.v)) return 0; }
  const l = []; lignes.forEach((r, i) => { if (bonne(r)) l.push(i + 2); });
  return l.length === 1 ? l[0] : 0;
}
// Les cases cochées sur des commandes encore à commander (celle de cette frappe, et celles qu'une frappe précédente n'a pas prises), dans
// la liste k (2 : AUTRES ; 0 et 1, planning 1.30 : les saisies libres de PORTES et de VITRAGES).
//   « Commandée » : « Commandée le » = aujourd'hui dans COMMANDES ; « Rien à commander » (saisie libre de PORTES / VITRAGES) : « Annulée »
//   est cochée dans COMMANDES. C'est la SEULE case écrite. Rend '' (rien), 'datée' ou 'annulée'.
function cdgCochesBons_(ss, sh, page, aujourdhui, messages, k) {
  const n = k === undefined ? 2 : k, L = cdListes_()[0].listes[n], F = n < 2 ? cdFormeLibre_(L.famille) : cdFormeAutres_(), lire = n < 2 ? cdLibreLu_ : cdBonLu_, debut = page.listes[n].debut;
  const toutes = page.v.slice(debut, page.listes[n].fin).map((l, i) => ({ i: i, x: lire(l) })).filter(y => y.x && !y.x.grise);
  const vues = toutes.filter(y => y.x.coche || y.x.sans).slice(0, CD_GESTES_MAX), co = vues.length ? cdgOnglet_(ss) : null;
  if (!co) return '';
  const lignes = cdgLire_(co), p = aujourdhui.split('-').map(Number);
  const ouverte = r => !plTexte_(r[CD_C.commandeeLe - 1]) && !cdVrai_(r[CD_C.recu - 1]) && !cdVrai_(r[CD_C.annulee - 1]);
  let fait = '';
  vues.forEach(y => {
    const quoi = (n < 2 ? [L.famille, y.x.v[1] || y.x.v[0]] : [y.x.v[CD_B.famille - 1], y.x.v[CD_B.chantier - 1], y.x.v[CD_B.resume - 1]]).filter(Boolean).join(', ').slice(0, 90);
    const pareilles = n < 2 ? toutes.filter(z => F.pareil(z.x.v, y.x.v)).map(z => z.x.ligne) : null;
    const ligne = cdLigneDuBon_(lignes, y.x, ouverte, F, pareilles), frais = ligne ? co.getRange(ligne, 1, 1, CD_C.nb).getValues()[0] : null;
    if (!frais || frais.some((v, c) => cdgBrut_(v) !== cdgBrut_(lignes[ligne - 2][c]))) {
      if (y.x.coche) sh.getRange(debut + y.i + 1, 1 + CD_B.commandee).setValue(false);
      if (y.x.sans) sh.getRange(debut + y.i + 1, 1 + CD_A.sans).setValue(false);
      messages.push(quoi + ' : COMMANDES a changé depuis l’affichage de cette ligne. Rien n’a été ' + (y.x.coche ? 'daté' : 'annulé') + ' ; la liste est remise à jour, recoche la case.');
      return;
    }
    if (!y.x.coche) {
      // « Rien à commander » sur une saisie libre : la commande est annulée (jamais supprimée)
      co.getRange(ligne, CD_C.annulee).setValue(true);
      lignes[ligne - 2][CD_C.annulee - 1] = true;
      fait = fait || 'annulée';
      messages.push(quoi + ' : annulée (COMMANDES, ligne ' + ligne + '). Pour revenir en arrière : décoche « Annulée » sur sa ligne dans COMMANDES (menu « Afficher toutes les commandes » si elle est masquée).');
      return;
    }
    const jour = new Date(p[0], p[1] - 1, p[2]);
    co.getRange(ligne, CD_C.commandeeLe).setNumberFormat('dd/MM/yyyy').setValue(jour);
    lignes[ligne - 2][CD_C.commandeeLe - 1] = jour;
    fait = 'datée';
    messages.push(quoi + ' : commandée aujourd’hui (COMMANDES, ligne ' + ligne + '). Il reste à y compléter ' + (plTexte_(frais[CD_C.fournisseur - 1]) ? '' : 'le fournisseur et ') + 'le n° de commande.');
  });
  return fait;
}
// Une ligne grisée décochée : la date est retirée si elle est d'aujourd'hui et que rien n'a été complété depuis (la livraison ESTIMÉE
// par le programme part avec elle). Sinon rien ne change, et le message dit quoi faire. Rend vrai si la date a été retirée.
// Une commande DATÉE D'AUJOURD'HUI à laquelle rien n'a été ajouté depuis (ni n°, ni ARC, ni réception ; la livraison est vide, ou celle
// que le programme a ESTIMÉE) : sa date peut être retirée. Rend la fonction qui le dit d'une ligne de COMMANDES.
function cdgDateeIntacte_(ss, aujourdhui) {
  const listes = cdgListes_(ss) || {}, t = (r, c) => plTexte_(r[c - 1]);
  const estimee = r => {
    const f = listes.fournisseurs && t(r, CD_C.fournisseur) ? listes.fournisseurs.parNom[plNorm_(r[CD_C.fournisseur - 1])] : null, d = f && typeof frDelaiPour_ === 'function' ? frDelaiPour_(f, t(r, CD_C.famille)) : null;
    return d ? plNomOnglet_(plDecaler_(plLundi_(aujourdhui), Math.ceil(d) * 7)) + CD_ESTIMEE : '';
  };
  return r => srIso_(r[CD_C.commandeeLe - 1]) === aujourdhui && !cdVrai_(r[CD_C.recu - 1]) && !cdVrai_(r[CD_C.annulee - 1])
    && ![CD_C.numero, CD_C.arcLe, CD_C.recueLe, CD_C.bl, CD_C.reliquat].some(c => t(r, c)) && (!t(r, CD_C.livraison) || t(r, CD_C.livraison) === plTexte_(estimee(r)));
}
function cdgDecocherBon_(ss, vue, aujourdhui, messages, forme) {
  const co = cdgOnglet_(ss), lignes = co ? cdgLire_(co) : [], t = (r, c) => plTexte_(r[c - 1]), intacte = co ? cdgDateeIntacte_(ss, aujourdhui) : () => false;
  const ligne = co ? cdLigneDuBon_(lignes, vue, intacte, forme) : 0, frais = ligne ? co.getRange(ligne, 1, 1, CD_C.nb).getValues()[0] : null;
  if (!frais || frais.some((v, k) => cdgBrut_(v) !== cdgBrut_(lignes[ligne - 2][k]))) {
    messages.push('La date n’est pas retirée : la ligne a été complétée ou changée dans COMMANDES, ou la commande n’est pas d’aujourd’hui. Pour revenir en arrière, efface « Commandée le » sur sa ligne dans COMMANDES.');
    return false;
  }
  co.getRange(ligne, CD_C.commandeeLe).clearContent();
  if (t(frais, CD_C.livraison)) co.getRange(ligne, CD_C.livraison).clearContent();
  messages.push('« Commandée le » est retirée (COMMANDES, ligne ' + ligne + ') : la commande est de nouveau à commander.');
  return true;
}
// PLANNING 1.9 — RANGER COMMANDES (l'ordre : cdOrdre_ ; planning 1.31 : les commandes passées en haut, de la plus ancienne à la plus
// récente, puis celles à commander, les reçues, les annulées). C'est le SEUL geste qui déplace des lignes de COMMANDES, et il n'est lancé qu'aux moments calmes (la nuit, « Vérifier
// l'atelier », le menu « Ranger les commandes ») : un tri pendant une frappe ferait atterrir le texte sur une autre commande.
// Comment : le rang voulu de chaque ligne (cdOrdre_) est écrit dans la colonne technique « Ordre », puis GOOGLE trie les lignes
// entières sur cette colonne (un seul geste : chaque ligne garde toutes ses cases). Avant le tri, COMMANDES est relu : si une
// case a changé, rien n'est trié cette fois. Après le tri, les lignes sont recomptées et comparées. Rien n'est jamais supprimé.
// Rend null (pas installé), ou { rangees: le nombre de lignes déplacées, pourquoi: '' ou la raison pour laquelle rien n'a bougé }.
function cdgRanger_(ss) {
  const sh = cdgOnglet_(ss);
  if (!sh) return null;
  if (sh.getMaxColumns() < CD_C.ordre || plTexte_(sh.getRange(1, CD_C.ordre).getValue()) !== CD_ORDRE_TITRE) return { rangees: 0, pourquoi: 'la colonne « Ordre » n’est pas posée (lance « Vérifier l’atelier »)' };
  const lignes = cdgLire_(sh), o = cdOrdre_(lignes), n = lignes.length;
  if (!n || !o.deplacees) return { rangees: 0, pourquoi: '' };
  sh.getRange(2, CD_C.ordre, n, 1).setNumberFormat('0').setValues(o.cles.map(k => [k]));
  try { SpreadsheetApp.flush(); } catch (err) { /* le tri lira ce qui est écrit */ }
  const signature = r => JSON.stringify(r.map(cdgBrut_)), avant = cdgLire_(sh);
  if (avant.length !== n || avant.some((r, i) => signature(r) !== signature(lignes[i]))) return { rangees: 0, pourquoi: 'COMMANDES a bougé pendant le rangement : rien n’a été déplacé, le prochain passage rattrapera' };
  // les lignes masquées sont remontrées AVANT le tri : le masquage tient à la place, pas à la commande (le calcul le refait juste après)
  try { sh.showRows(2, n); } catch (err) { console.error('cdgRanger_, lignes masquées :', err && err.message); }
  sh.getRange(2, 1, n, sh.getMaxColumns()).sort({ column: CD_C.ordre, ascending: true });
  try { SpreadsheetApp.flush(); } catch (err) { /* relu tel quel */ }
  const apres = cdgLire_(sh), ok = o.ordre.every((i, k) => apres[k] && signature(apres[k]) === signature(lignes[i])) && apres.slice(o.ordre.length).every(cdVide_);
  return { rangees: o.deplacees, pourquoi: ok ? '' : '⚠ après le rangement, COMMANDES n’est pas dans l’ordre attendu : regarde l’onglet (aucune ligne n’est supprimée par ce programme ; l’historique des versions de Google permet de revenir en arrière)' };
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
// Un onglet de listes : créé s'il manque (titres, formules, mises en forme). Un onglet qui existe n'est jamais touché ici.
function cdgCreerListes_(ss, o, index) {
  const sh = ss.insertSheet(o.onglet, index), f = cdFormules_(), col = n => String.fromCharCode(64 + n);
  sh.getRange(CD_L.ligInfo, 1).setFormula(f.calcul).setFontStyle('italic');
  // (planning 1.28) À COMMANDER : les trois listes du programme, vides ; le calcul les remplit. Les largeurs ne sont posées qu'ici
  if (o.onglet === CD_ONGLETS.aCommander) {
    cdgEcrirePage_(ss, sh, [0, 1, 2].map(k => [cdAucune_(k)]), null, 1, CD_B.cols);
    try { [110, 120, 130, 300, 220, 220, 160, 110, 110, 150, 60].forEach((x, k) => sh.setColumnWidth(k + 1, x)); sh.setFrozenRows(CD_L.ligInfo); } catch (err) { console.error('cdgCreerListes_, À COMMANDER :', err && err.message); }
    return sh;
  }
  const regles = [];
  o.listes.forEach(l => {
    sh.getRange(CD_L.ligTitre, l.col).setValue(l.titre).setFontWeight('bold');
    sh.getRange(CD_L.ligEntetes, l.col, 1, l.entetes.length).setValues([l.entetes]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
    if (l.formule) srgFormule_(sh.getRange(CD_L.ligFormule, l.col), l.formule);
    try {
      const n = CD_L.lignesMiseEnForme, zone = sh.getRange(CD_L.ligFormule, l.col, n, l.entetes.length);
      zone.setWrap(false);
      (l.dates || []).forEach(d => sh.getRange(CD_L.ligFormule, l.col + d - 1, n, 1).setNumberFormat('dd/MM/yyyy'));
      if (l.rouge) regles.push(SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$' + col(l.col + l.rouge - 1) + CD_L.ligFormule + '<>""').setFontColor(PL_ROUGE).setBold(true).setRanges([zone]).build());
      l.entetes.forEach((t, k) => sh.setColumnWidth(l.col + k, /Chantier —/.test(t) ? 300 : (/Chantier|Fournisseur|Remarque|Prévu|Type|Résumé/.test(t) ? 190 : 110)));
    } catch (err) { console.error('cdgCreerListes_, présentation :', err && err.message); }
  });
  try {
    if (regles.length) sh.setConditionalFormatRules(regles);
    sh.setFrozenRows(CD_L.ligEntetes);
    // un onglet dont toutes les listes sont des formules : rien à y écrire (À COMMANDER, lui, a ses cases à cocher)
    if (o.listes.every(l => l.formule)) sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).protect().setDescription(CD_PROTECTION_LISTE).setWarningOnly(true);
  } catch (err) { console.error('cdgCreerListes_, protection :', err && err.message); }
  return sh;
}
// PLANNING 1.9 — CE QUE LES VERSIONS D'AVANT N'AVAIENT PAS (appelée par « Installer les commandes d'atelier » et par « Vérifier
// l'atelier » ; peut être relancée : elle ne refait que ce qui manque). Rend les lignes du bilan ([] si tout y était).
//   1. COMMANDES : la colonne technique « Ordre » ; les commandes reçues en partie sur fond orange.
//   2. SÉRIES : fond gris là où il n'y a pas de case à cocher ; le « ⚠ » du suivi en rouge.
//   3. RÉGLAGES ATELIER : les deux listes de choix (type de portes, type de vitrage à commander).
//   4. À COMMANDER : les deux listes par formule deviennent des listes écrites par le programme (avec leurs cases à cocher).
//      (planning 1.26) La troisième, les bons prêts, aussi. (planning 1.28) Les trois sont mises l'une sous l'autre (cdgConvertirACommander_).
//   5. CDE À RECEVOIR : supprimé (c'était une liste par formule ; tout se suit dans COMMANDES).
function cdgNeuf_(ss) {
  const faits = [], co = cdgOnglet_(ss), se = ss.getSheetByName(SR_ONGLETS.series), re = ss.getSheetByName(SR_ONGLETS.reglages);
  if (!co || !se || !re) return faits;
  const essai = (quoi, fn) => { try { fn(); } catch (err) { faits.push('⚠ ' + quoi + ' : pas pu être fait (' + String(err && err.message).slice(0, 100) + ').'); } };
  const regle = formule => SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(formule);
  essai('COMMANDES, colonne « Ordre »', () => {
    if (co.getMaxColumns() < CD_C.ordre) co.insertColumnsAfter(co.getMaxColumns(), CD_C.ordre - co.getMaxColumns());
    if (plTexte_(co.getRange(1, CD_C.ordre).getValue())) return;
    co.getRange(1, CD_C.ordre).setValue(CD_ORDRE_TITRE).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
    co.getRange(2, CD_C.ordre, Math.max(1, co.getMaxRows() - 1), 1).setNumberFormat('0');
    faits.push('✅ Onglet ' + CD_ONGLETS.commandes + ' : colonne technique « Ordre » ajoutée tout à droite (elle sert à ranger les commandes reçues sous les commandes en cours).');
  });
  essai('COMMANDES, couleur des commandes reçues en partie', () => {
    const regles = co.getConditionalFormatRules();
    if (regles.some(r => cdgFormuleRegle_(r).indexOf(CD_ETATS.partielle) > -1)) return;
    co.setConditionalFormatRules(regles.concat([regle('=$' + cdCol_(CD_C.etat) + '2="' + CD_ETATS.partielle + '"').setBackground(CD_FOND_PARTIELLE)
      .setRanges([co.getRange(2, 1, Math.max(1, co.getMaxRows() - 1), CD_C.ref)]).build()]));
    faits.push('✅ Onglet ' + CD_ONGLETS.commandes + ' : une commande reçue en partie (reliquat rempli) est sur fond orange.');
  });
  essai('COMMANDES, « N° BL » à remplir (planning 1.27)', () => {
    const regles = co.getConditionalFormatRules(), voulue = cdgFormuleNormale_(cdFormuleSansBl_());
    if (regles.some(r => cdgFormuleNormale_(cdgFormuleRegle_(r)) === voulue)) return;
    co.setConditionalFormatRules(regles.concat([regle(cdFormuleSansBl_()).setBackground(CD_FOND_SANS_BL).setRanges([co.getRange(2, CD_C.bl, Math.max(1, co.getMaxRows() - 1), 1)]).build()]));
    faits.push('✅ Onglet ' + CD_ONGLETS.commandes + ' : sur une commande reçue, la case « N° BL » est en orange pâle tant qu’elle est vide.');
  });
  essai('COMMANDES, vue allégée (planning 1.11)', () => {
    const regles = co.getConditionalFormatRules(), retard = cdgFormuleNormale_(cdFormuleRetard_());
    if (regles.some(r => cdgFormuleNormale_(cdgFormuleRegle_(r)) === retard)) return;      // déjà fait : une colonne remontrée à la main le reste
    // les deux règles d'avant (« toute alerte » : la case « Alerte » en rouge gras, la ligne en rouge) sont remplacées
    const avant = cdgFormuleNormale_('=$' + cdCol_(CD_C.alerte) + '2<>""');
    co.setConditionalFormatRules(regles.filter(r => cdgFormuleNormale_(cdgFormuleRegle_(r)) !== avant).concat(cdgReglesRetard_(co)));
    cdgVue_(co);
    faits.push('✅ Onglet ' + CD_ONGLETS.commandes + ' : vue allégée. Les colonnes « N° devis », « Alerte » et « Bon » sont cachées (elles servent toujours aux calculs et aux skills : '
      + 'clic droit sur les lettres des colonnes voisines → « Afficher » pour les revoir) ; « Reçu » est juste après « État », en vert ; une commande en retard a sa ligne en rouge et son état en rouge gras.');
  });
  essai('COMMANDES, colonne « Besoin » (planning 1.25)', () => {
    const titre = co.getRange(1, CD_C.besoin), note = String(titre.getNote() || '');
    if (note.indexOf(CD_NOTE_BESOIN) > -1) return;
    const cachee = co.isColumnHiddenByUser(CD_C.besoin);
    if (cachee) { co.showColumns(CD_C.besoin); co.setColumnWidth(CD_C.besoin, CD_LARGEUR_BESOIN); }      // déjà visible : sa largeur est celle de Franck
    titre.setNote((note ? note + '\n' : '') + CD_NOTE_BESOIN);
    if (cachee) faits.push('✅ Onglet ' + CD_ONGLETS.commandes + ' : la colonne « Besoin » est de nouveau visible, juste avant « État ». Pour une ligne sans série, tape la semaine (« 3 ») ; '
      + 'avec une série, le programme l’écrit.');
  });
  essai('SÉRIES, couleurs des cases de commande', () => {
    const regles = se.getConditionalFormatRules(), n = Math.max(1, se.getMaxRows() - 1), ajout = [], a = cdCol_(SR_C.cdePortes), x = cdCol_(SR_X.suiviPortes);
    if (!regles.some(r => cdgFormuleRegle_(r).indexOf('ISLOGICAL') > -1))
      ajout.push(regle('=NOT(ISLOGICAL(' + a + '2))').setBackground(SR_FOND_PROGRAMME).setRanges([se.getRange(2, SR_C.cdePortes, n, 2)]).build());
    if (se.getMaxColumns() >= SR_X.suiviVitrage && !regles.some(r => cdgFormuleRegle_(r).indexOf('LEFT(' + x + '2)') > -1))
      ajout.push(regle('=LEFT(' + x + '2)="' + CD_ALERTE + '"').setFontColor(PL_ROUGE).setBold(true).setRanges([se.getRange(2, SR_X.suiviPortes, n, 2)]).build());
    // la règle d'avant (« ⚠ » en rouge dans les deux cases de commande) ne sert plus : ces cases sont des cases à cocher
    const gardees = regles.filter(r => cdgFormuleRegle_(r).indexOf('LEFT(' + a + '2)') < 0);
    if (ajout.length || gardees.length !== regles.length) se.setConditionalFormatRules(gardees.concat(ajout));
  });
  essai('RÉGLAGES ATELIER, listes des types à commander', () => {
    if (re.getMaxColumns() < CD_R.colTypesVitrage) re.insertColumnsAfter(re.getMaxColumns(), CD_R.colTypesVitrage - re.getMaxColumns());
    if (re.getRange(SR_R.ligTitres, CD_R.colTypesPortes, 1, 2).getValues()[0].some(v => plTexte_(v))) return;
    re.getRange(SR_R.ligTitres, CD_R.colTypesPortes, 1, 2).setValues([CD_TYPES_TITRES]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
    re.getRange(SR_R.lig1, CD_R.colTypesPortes, SR_R.max, 2).setNumberFormat('@');
    re.getRange(SR_R.lig1, CD_R.colTypesPortes, CD_TYPES_PORTES_DEFAUT.length, 1).setValues(CD_TYPES_PORTES_DEFAUT.map(x => [x]));
    try { re.setColumnWidth(CD_R.colTypesPortes, 260); re.setColumnWidth(CD_R.colTypesVitrage, 260); } catch (err) { /* largeur par défaut */ }
    faits.push('✅ ' + SR_ONGLETS.reglages + ' : deux listes de choix, colonnes ' + cdCol_(CD_R.colTypesPortes) + ' et ' + cdCol_(CD_R.colTypesVitrage) + ' (types de portes et de vitrage à commander). '
      + CD_TYPES_PORTES_DEFAUT.length + ' types de portes au départ ; la liste des vitrages est vide : à compléter.');
  });
  essai('À COMMANDER', () => { const x = cdgConvertirACommander_(ss); if (x) faits.push(x); });
  essai('CDE À RECEVOIR', () => { const x = cdgRetirerRecevoir_(ss); if (x) faits.push(x); });
  // (planning 1.33) en dernier : la règle des lignes pâles doit rester APRÈS les règles d'alerte de COMMANDES (elles passent avant elle)
  essai('Une ligne sur deux sur fond pâle', () => { cdgBandes_(ss).forEach(x => faits.push(x)); });
  return faits;
}

// ══════════════════════════════════════════════════════════
// PLANNING 1.33 (demande de Franck du 21/12/2026) — LISIBILITÉ : UNE LIGNE SUR DEUX SUR FOND PÂLE
//   CDE REÇUES, FOURNISSEURS, et dans COMMANDES les commandes reçues (celles qui sont grisées).
// Une RÈGLE de mise en forme conditionnelle par onglet, d'après le NUMÉRO de la ligne (les lignes impaires : 3, 5, 7…) : elle suit
// toute seule une liste qui s'allonge, se raccourcit ou se retrie, et rien n'est écrit dans les cases (ni contenu, ni largeur, ni
// couleur de case). Écarté : les « couleurs en alternance » de Google (impossibles à limiter aux commandes reçues, et une deuxième
// pose est refusée par Google) ; un fond écrit ligne par ligne (il ne suivrait pas un tri fait à la main dans FOURNISSEURS).
// Dans COMMANDES la règle est la DERNIÈRE de la liste : une règle d'alerte posée avant elle garde sa couleur (« N° BL » à remplir).
// La colonne « Reçu » (fond vert, écrit dans les cases) est laissée hors de la règle : une règle passerait devant ce vert.
// La formule est un produit, pas ET() : aucun séparateur, qui change avec la langue du Sheet.
// ══════════════════════════════════════════════════════════
const CD_FOND_BANDE = '#F3F3F3';      // gris très clair
function cdFormuleBande_(condition) { return '=(' + condition + ')*ISODD(ROW())'; }
// Les plages d'une règle, en [ligne, colonne, lignes, colonnes] (une règle lue dans le Sheet, ou la règle du faux Google des tests)
function cdgPlagesRegle_(regle) {
  try {
    if (regle && regle.plages !== undefined) return regle.plages.map(x => x.slice());
    return regle.getRanges().map(x => [x.getRow(), x.getColumn(), x.getNumRows(), x.getNumColumns()]);
  } catch (err) { return null; }
}
// La règle est posée si elle manque ; si ses plages ne couvrent plus l'onglet (des lignes ajoutées en bas), elle est reposée.
// Les autres règles de l'onglet ne sont ni retirées ni changées. Rend 'posée', 'étendue' ou ''.
function cdgBande_(sh, formule, plages) {
  const regles = sh.getConditionalFormatRules(), voulue = cdgFormuleNormale_(formule), est = x => cdgFormuleNormale_(cdgFormuleRegle_(x)) === voulue;
  const la = regles.filter(est), cle = l => JSON.stringify(l);
  const voulues = plages.map(x => [x.getRow(), x.getColumn(), x.getNumRows(), x.getNumColumns()]);
  if (la.length === 1 && cle(cdgPlagesRegle_(la[0])) === cle(voulues) && est(regles[regles.length - 1])) return '';
  const neuve = SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(formule).setBackground(CD_FOND_BANDE).setRanges(plages).build();
  sh.setConditionalFormatRules(regles.filter(x => !est(x)).concat([neuve]));
  return la.length ? 'étendue' : 'posée';
}
// Les trois onglets. Un onglet absent, ou qui n'est pas celui du programme, n'est pas touché. Rend les lignes du bilan.
function cdgBandes_(ss) {
  const faits = [], dit = (nom, quoi) => { faits.push('✅ Onglet ' + nom + ' : une ligne sur deux ' + quoi + 'est sur fond gris très clair, pour mieux suivre une ligne des yeux.'); };
  const co = cdgOnglet_(ss);
  if (co) {
    const n = Math.max(1, co.getMaxRows() - 1), plages = [];
    if (CD_C.recu > 1) plages.push(co.getRange(2, 1, n, CD_C.recu - 1));
    if (CD_C.ref > CD_C.recu) plages.push(co.getRange(2, CD_C.recu + 1, n, CD_C.ref - CD_C.recu));
    if (cdgBande_(co, cdFormuleBande_('$' + cdCol_(CD_C.etat) + '2="' + CD_ETATS.recue + '"'), plages) === 'posée') dit(CD_ONGLETS.commandes, 'des commandes reçues (les lignes grisées) ');
  }
  const re = ss.getSheetByName(CD_ONGLETS.recues), liste = cdListes_().filter(o => o.onglet === CD_ONGLETS.recues)[0];
  if (re && liste && liste.listes.length === 1 && plTexte_(re.getRange(CD_L.ligEntetes, liste.listes[0].col).getValue()) === liste.listes[0].entetes[0]) {
    const l = liste.listes[0], n = Math.max(1, re.getMaxRows() - CD_L.ligFormule + 1);
    if (cdgBande_(re, cdFormuleBande_('$' + cdCol_(l.col) + CD_L.ligFormule + '<>""'), [re.getRange(CD_L.ligFormule, l.col, n, l.entetes.length)]) === 'posée') dit(CD_ONGLETS.recues, '');
  }
  const fo = typeof frgOnglet_ === 'function' ? frgOnglet_(ss) : null;
  if (fo) {
    const n = Math.max(1, fo.getMaxRows() - 1);
    if (cdgBande_(fo, cdFormuleBande_('$' + cdCol_(FR_C.nom) + '2<>""'), [fo.getRange(2, 1, n, FR_C.nb)]) === 'posée') dit(CD_ONGLETS.fournisseurs, '');
  }
  return faits;
}
// CDE À RECEVOIR : supprimé, seulement s'il est bien la liste par formule du programme (son titre et sa formule sont là)
function cdgRetirerRecevoir_(ss) {
  const sh = ss.getSheetByName(CD_RECEVOIR_ANCIEN);
  if (!sh) return '';
  if (plTexte_(sh.getRange(CD_L.ligTitre, 1).getValue()).indexOf('COMMANDES À RECEVOIR') !== 0 || !plTexte_(sh.getRange(CD_L.ligFormule, 1).getFormula()))
    return '• Onglet ' + CD_RECEVOIR_ANCIEN + ' : il ne ressemble plus à la liste du programme (titre ou formule changés) ; il n’est pas supprimé. Supprime-le toi-même s’il ne sert plus.';
  ss.deleteSheet(sh);
  return '✅ Onglet ' + CD_RECEVOIR_ANCIEN + ' supprimé (c’était une liste par formule : les commandes en cours se suivent dans ' + CD_ONGLETS.commandes + ', en haut de l’onglet).';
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
      const n = Math.max(1, co.getMaxRows() - 1), zone = co.getRange(2, 1, n, CD_C.ref), e = '$' + col(CD_C.etat) + '2';
      // texte brut partout (un n° de commande, « 2027-S02 ») sauf les trois dates et les deux cases à cocher
      [[1, CD_C.recu - 1], [CD_C.recu + 1, CD_C.annulee - 1], [CD_C.annulee + 1, CD_C.nb]].forEach(x => co.getRange(2, x[0], n, x[1] - x[0] + 1).setNumberFormat('@'));
      [CD_C.commandeeLe, CD_C.arcLe, CD_C.recueLe].forEach(c => co.getRange(2, c, n, 1).setNumberFormat('dd/MM/yyyy'));
      [CD_C.recu, CD_C.annulee].forEach(c => co.getRange(2, c, n, 1).insertCheckboxes());
      const regle = (formule, fn, plage) => fn(SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(formule)).setRanges([plage || zone]).build();
      co.setConditionalFormatRules([
        regle('=' + e + '="' + CD_ETATS.annulee + '"', x => x.setFontColor(SR_GRIS).setStrikethrough(true)),
        regle('=' + e + '="' + CD_ETATS.recue + '"', x => x.setFontColor(SR_GRIS)),
      ].concat(cdgReglesRetard_(co)));      // (planning 1.11) le retard : la case « État » en rouge gras, la ligne en rouge
      [[CD_C.fournisseur, 170], [CD_C.famille, 130], [CD_C.chantier, 200], [CD_C.series, 120], [CD_C.resume, 220], [CD_C.numero, 130], [CD_C.livraison, 100], [CD_C.besoin, CD_LARGEUR_BESOIN],
        [CD_C.etat, 150], [CD_C.alerte, 150], [CD_C.reliquat, 150], [CD_C.bon, 180], [CD_C.remarque, 220], [CD_C.ref, 170], [CD_C.calcul, 170]].forEach(x => co.setColumnWidth(x[0], x[1]));
      co.getRange(1, CD_C.etat, co.getMaxRows(), 2).protect().setDescription('Commandes : état et alerte, écrits par le programme').setWarningOnly(true);
      cdgVue_(co);      // (planning 1.11) trois colonnes cachées, « Reçu » large et en couleur
      co.getRange(1, CD_C.ref, co.getMaxRows(), CD_C.nb - CD_C.ref + 1).protect().setDescription('Commandes : colonnes techniques, écrites par le programme').setWarningOnly(true);
    } catch (err) { faits.push('⚠ Onglet ' + CD_ONGLETS.commandes + ' : présentation incomplète (' + err.message + ').'); }
    faits.push('✅ Onglet ' + CD_ONGLETS.commandes + ' créé (le suivi unique, toutes familles : une ligne par commande).');
  } else faits.push('• Onglet ' + CD_ONGLETS.commandes + ' : il existait déjà, pas touché.');
  // 4. Les trois onglets de listes : À COMMANDER juste avant COMMANDES, les deux autres après
  cdListes_().forEach(o => {
    if (ss.getSheetByName(o.onglet)) { faits.push('• Onglet ' + o.onglet + ' : il existait déjà, pas touché.'); return; }
    const place = ss.getSheets().map(x => x.getName()).indexOf(CD_ONGLETS.commandes);
    cdgCreerListes_(ss, o, o.onglet === CD_ONGLETS.aCommander && place > -1 ? place : ss.getSheets().length);
    faits.push('✅ Onglet ' + o.onglet + ' créé (' + o.quoi + (o.listes.every(l => l.formule) ? ' ; des formules : rien à y écrire' : '') + ').');
  });
  // 5. FOURNISSEURS (lot 16 C2), puis les listes de choix de COMMANDES. Posées tant que l'installation n'est pas allée au bout
  //    (case X1 vide) : une installation coupée en route se rattrape en la relançant.
  try { if (typeof frgInstaller_ === 'function') frgInstaller_(ss).forEach(x => faits.push(x)); }
  catch (err) { faits.push('⚠ Onglet ' + CD_ONGLETS.fournisseurs + ' : il n’a pas pu être créé (' + err.message + ').'); }
  let finie = false;
  try { finie = !!plTexte_(co.getRange(1, CD_C.installe).getValue()); } catch (err) { finie = false; }
  if (!finie) { try { cdgValidations_(ss, co); } catch (err) { faits.push('⚠ Onglet ' + CD_ONGLETS.commandes + ' : les listes de choix n’ont pas pu être posées (' + err.message + ').'); } }
  // 6. Planning 1.9 : la colonne « Ordre », les couleurs, les listes des types à commander, l'ancien onglet CDE À RECEVOIR
  cdgNeuf_(ss).forEach(x => faits.push(x));
  // la liste de choix des fournisseurs de la ligne « ➕ » : l'onglet FOURNISSEURS vient d'être créé
  const ac = ss.getSheetByName(CD_ONGLETS.aCommander);
  if (ac) cdgSousVerrouDessin_(() => cdgPresenter_(ss, ac));
  // 7. Les semaines déjà créées, puis un premier calcul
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
      if (!lu || lu.reste || !voulus[lu.numero] || (l[o[1] - 1] !== false && plTexte_(l[o[1] - 1]))) return;      // une case décochée compte comme une case vide
      const p = reg.sh.getRange(i + 2, o[1]);
      p.clearDataValidations(); p.setNumberFormat('@').setValue(CD_SANS);
      voulus[lu.numero] = false; n++;
    });
  });
  cdgCalculer_(ss, aujourdhui);
  return n;
}
// « portes : B0016, B0017 ; vitrages : aucune »
function cdResume_(aCommander) {
  const liste = l => (l && l.length ? l.slice(0, 15).join(', ') + (l.length > 15 ? '… (' + l.length + ')' : '') : 'aucune');
  return 'portes : ' + liste(aCommander[CD_FAM.portes]) + ' ; vitrages : ' + liste(aCommander[CD_FAM.vitrage]);
}
// Vérifier l'atelier, côté commandes : refait le calcul, masque les lignes anciennes, repose une formule effacée ou cassée,
// compare ce que À COMMANDER affiche à son propre calcul, et dit ce qui est à regarder. Rend null si rien n'est installé.
function cdgVerifier_(ss, aujourdhui) {
  if (!cdgOnglet_(ss)) {
    const restes = [CD_ONGLETS.commandes, CD_ONGLETS.aCommander, CD_ONGLETS.recues].filter(n => ss.getSheetByName(n));
    const fautif = cdgTitreFautif_(ss);
    return restes.length ? { ecrites: 0, masquees: 0, resume: '', remarques: [fautif || 'Onglet ' + CD_ONGLETS.commandes + ' introuvable : les commandes d’atelier ne sont plus calculées. '
      + 'Menu Planning Loué → Installer les commandes d’atelier.'] } : null;
  }
  // planning 1.9 : ce qui manque est posé, puis les commandes reçues sont rangées sous les commandes en cours, AVANT le calcul
  let neuf = [], rangement = null;
  try { neuf = cdgNeuf_(ss); } catch (err) { neuf = ['⚠ Commandes : la mise à jour du planning 1.9 n’a pas pu être posée (' + String(err && err.message).slice(0, 100) + ').']; }
  try { rangement = cdgRangerSeul_(ss); } catch (err) { rangement = { rangees: 0, pourquoi: '⚠ le rangement de COMMANDES a échoué (' + String(err && err.message).slice(0, 100) + ')' }; }
  const r = cdgCalculer_(ss, aujourdhui, { masquer: true });
  if (!r) return null;
  const remarques = neuf.concat(r.remarques), normal = cdgFormuleNormale_, A = CD_ALERTES, b = r.bilan;
  if (rangement && rangement.pourquoi) remarques.push('Rangement de COMMANDES : ' + rangement.pourquoi + '.');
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
      if (l.programme) return;      // écrite par le calcul qui vient de tourner
      const c = sh.getRange(CD_L.ligFormule, l.col);
      if (normal(c.getFormula()) !== normal(l.formule)) {
        srgFormule_(c, l.formule);
        remarques.push('Onglet ' + o.onglet + ' : une formule avait été effacée ou cassée ; elle est remise (ne rien écrire dans cet onglet).');
      }
      // Ce que la liste affiche, comparé au calcul du programme : une formule que Google calculerait mal ne passe pas inaperçue
      const n = Math.max(1, sh.getLastRow() - CD_L.ligFormule + 1), vues = sh.getRange(CD_L.ligFormule, l.col, n, 1).getDisplayValues().map(x => plTexte_(x[0])).filter(Boolean);
      if (vues.length && vues[0].charAt(0) === '=') return;                 // formule pas encore calculée
      if (vues.length && vues[0].charAt(0) === '#') { remarques.push('Onglet ' + o.onglet + ' : une formule affiche une erreur (' + vues[0].slice(0, 12) + ').'); return; }
      if (!l.famille) {
        // une liste de commandes : le NOMBRE de lignes affichées doit être celui du calcul (une ligne compte dès qu'une de ses cases est remplie)
        const bloc = sh.getRange(CD_L.ligFormule, l.col, n, l.entetes.length).getDisplayValues(), nb = bloc.filter(x => x.some(y => plTexte_(y)) && plTexte_(x[0]) !== '(aucune)').length;
        if (r.sautees === 0 && nb !== b[l.compte]) remarques.push('Onglet ' + o.onglet + ' (' + l.titre.split(' (')[0].toLowerCase() + ') : ' + nb + ' ligne(s) affichée(s), ' + b[l.compte]
          + ' d’après le calcul. La formule ne donne pas la bonne liste : copie cette ligne à Claude.');
        return;
      }
    });
  });
  return { ecrites: r.ecrites, masquees: r.masquees, posees: 0, remarques: remarques, resume: 'Commandes : ' + b.nb + ' ligne(s), ' + r.ecrites + ' cellule(s) mise(s) à jour, ' + r.masquees
    + ' ligne(s) ancienne(s) masquée(s)' + (rangement && rangement.rangees && !rangement.pourquoi ? ', ' + rangement.rangees + ' ligne(s) rangée(s) (les commandes passées en haut, puis celles à commander, les reçues, les annulées)' : '')
    + '. À commander — ' + cdResume_(r.aCommander) + ' ; bons prêts, pas partis : ' + b.bons + '.' };
}
// ══════════════════════════════════════════════════════════
// PLANNING 1.32 (demande de Franck du 18/12/2026) — « SUITES À DONNER », EN HAUT DE À COMMANDER
// Une frappe ne peut pas ouvrir de fenêtre Oui / Non (règle de Google) : la question est une LIGNE, avec trois cases.
//   ligne 2 : le titre ; ligne 3 : les en-têtes ; puis une ligne par question ; puis une ligne blanche ; puis PORTES À COMMANDER.
// Le bloc n'existe que s'il y a une question : ses lignes entières sont insérées ou retirées, tout le reste descend ou remonte
// (la ligne « ➕ » avec ce qui y est tapé). La source est la colonne AI de SÉRIES (Series.gs) : ce bloc n'en est qu'une copie.
// PENDANT LA JOURNÉE une ligne répondue reste, grisée, avec « ✓ … » ; AUX MOMENTS CALMES elle s'en va.
// ══════════════════════════════════════════════════════════
// v = l'onglet lu depuis la ligne 1 ; t0 = le rang du titre de PORTES. Rend { debut, fin } (les lignes de questions, fin non comprise), ou null.
function cdSuitesBloc_(v, t0) {
  const t = (i, k) => plTexte_((v[i] || [])[k]);
  if (t0 < 5 || t(1, 0).indexOf(CD_SUITES_DEBUT) !== 0 || t(2, CD_S.suite) !== CD_SUITES_ENTETES[CD_S.suite] || t(2, CD_S.numero) !== CD_SUITES_ENTETES[CD_S.numero]) return null;
  if (!(v[t0 - 1] || []).every(x => x === '' || x === null || x === undefined)) return null;
  for (let i = 3; i < t0 - 1; i++) if (!t(i, CD_S.numero)) return null;
  return { debut: 3, fin: t0 - 1 };
}
function cdSuiteLigne_(x) {
  const v = new Array(CD_S.cols).fill('');
  v[CD_S.serie] = false; v[CD_S.commande] = false; v[CD_S.rien] = false;
  v[CD_S.quoi] = x.numero + ' — ' + x.chantier + (x.precision ? ' — ' + x.precision : '') + ' (' + x.type + ')';
  v[CD_S.suite] = x.vers + (x.qte ? ' — qté ' + x.qte : '');
  v[CD_S.remarque] = x.faiteLe ? 'faite le ' + plJjmm_(x.faiteLe) : 'faite';
  v[CD_S.numero] = x.numero;
  return { v: v, c: CD_ORANGE, cases: 3 };
}
function cdSuiteVide_() { const v = new Array(CD_S.cols).fill(''); v[CD_S.quoi] = CD_AUCUNE; v[CD_S.numero] = CD_S_VIDE; return { v: v, c: '#000000', cases: 0 }; }
// Les lignes voulues. avant = les lignes affichées ; suites = srSuitesVues_ (+ decocher : le numéro dont le geste vient d'être traité).
// Pendant la journée, une case que Franck vient de cocher reste cochée (son geste la prendra) et rien ne change de place.
function cdSuitesVoulues_(avant, suites, compact) {
  const ouvertes = {};
  suites.ouvertes.forEach(x => { ouvertes[x.numero] = x; });
  if (compact) return suites.ouvertes.map(cdSuiteLigne_);
  const lignes = [], vues = {}, dit = { serie: 'série prévue créée', commande: 'ligne à commander créée (dans ' + CD_ONGLETS.commandes + ')', rien: 'rien à faire', autre: 'déjà répondu' };
  (avant || []).forEach(a => {
    const numero = plTexte_(a[CD_S.numero]);
    if (!numero || numero === CD_S_VIDE || vues[numero]) return;
    vues[numero] = true;
    if (ouvertes[numero]) {
      const y = cdSuiteLigne_(ouvertes[numero]);
      if (suites.decocher !== numero && suites.decocher !== '*') [CD_S.serie, CD_S.commande, CD_S.rien].forEach(k => { if (a[k] === true) y.v[k] = true; });
      lignes.push(y); return;
    }
    const s = suites.reponses[numero], v = new Array(CD_S.cols).fill('');
    v[CD_S.serie] = !!s && s.quoi === 'serie'; v[CD_S.commande] = !!s && s.quoi === 'commande'; v[CD_S.rien] = !!s && s.quoi === 'rien';
    v[CD_S.quoi] = plTexte_(a[CD_S.quoi]); v[CD_S.suite] = plTexte_(a[CD_S.suite]); v[CD_S.numero] = numero;
    v[CD_S.remarque] = '✓ ' + (s ? dit[s.quoi] || dit.autre : 'plus à demander');
    lignes.push({ v: v, c: SR_GRIS, cases: 3 });
  });
  suites.ouvertes.forEach(x => { if (!vues[x.numero]) lignes.push(cdSuiteLigne_(x)); });
  return lignes;
}
// Le bloc est mis d'accord avec SÉRIES. page = la page lue à l'instant. Rend vrai si quelque chose a été écrit (la page est à relire).
// Un bloc abîmé (un titre effacé, une ligne glissée dedans) n'est pas touché ici : la page entière est refaite, puis il est reposé.
function cdgSuites_(ss, sh, page, r, compact) {
  if (!page || !r || !r.suites) return false;
  const t0 = page.titres[0];
  if (t0 < 1 || (t0 > 1 && !page.suites)) return false;
  const avant = page.suites ? page.v.slice(page.suites.debut, page.suites.fin) : [], voulues = cdSuitesVoulues_(avant, r.suites, compact);
  // juste avant d'insérer ou de retirer des lignes : la colonne A, de la ligne 2 au titre de PORTES, est-elle encore celle qui a été lue ?
  // (un autre calcul — la publication n'a pas le même verrou — a pu retirer ou poser le bloc entre-temps : on ne touche alors à rien)
  const tel = () => sh.getRange(2, 1, t0, 1).getValues().every((x, i) => cdgBrut_(x[0]) === cdgBrut_((page.v[i + 1] || [])[0]));
  const nc = sh.getLastColumn(), aDroite = (ligne, n) => nc > CD_S.cols && sh.getRange(ligne, CD_S.cols + 1, n, nc - CD_S.cols).getValues().some(l => l.some(x => plTexte_(x)));
  if (!voulues.length) {
    if (!page.suites) return false;
    // plus aucune question : le bloc entier s'en va (titre, en-têtes, lignes, ligne blanche) — sauf si une note est écrite à sa droite
    if (!aDroite(2, t0 - 1)) { if (!tel()) return false; sh.deleteRows(2, t0 - 1); return true; }
    voulues.push(cdSuiteVide_());
  }
  let couleurs = [];
  if (avant.length) { try { couleurs = sh.getRange(page.suites.debut + 1, 1 + CD_S.quoi, avant.length, 1).getFontColors().map(x => x[0]); } catch (err) { couleurs = []; } }
  if (page.suites && !compact && voulues.length === avant.length && plTexte_(page.v[1][0]) === CD_SUITES_TITRE
    && voulues.every((y, i) => cdMeme_({ v: avant[i], c: couleurs[i] || null }, y))) return false;
  if (!tel()) return false;
  if (!page.suites) sh.insertRowsBefore(2, voulues.length + 3);
  else if (voulues.length > avant.length) sh.insertRowsBefore(page.suites.fin + 1, voulues.length - avant.length);      // juste au-dessus de la ligne blanche
  else if (voulues.length < avant.length) {
    const de = page.suites.debut + 1 + voulues.length, trop = avant.length - voulues.length;
    if (!aDroite(de, trop)) sh.deleteRows(de, trop); else while (voulues.length < avant.length) voulues.push(cdSuiteVide_());
  }
  const n = voulues.length, zone = sh.getRange(2, 1, n + 3, CD_S.cols), vide = new Array(CD_S.cols).fill('');
  const lignes = [[CD_SUITES_TITRE].concat(vide.slice(1)), CD_SUITES_ENTETES.slice()].concat(voulues.map(y => y.v.map(cdgSur_))).concat([vide.slice()]);
  zone.clearDataValidations(); zone.clearNote();
  zone.setBackground(null); zone.setFontColor('#000000'); zone.setFontWeight('normal'); zone.setHorizontalAlignment(null);
  zone.setNumberFormats(lignes.map(v => v.map(x => (typeof x === 'boolean' ? 'General' : '@'))));
  // les lignes à cases sont toujours en haut (les lignes « (aucune) » sont ajoutées à la fin)
  const avec = voulues.filter(y => y.cases).length;
  if (avec) sh.getRange(4, 1, avec, 3).insertCheckboxes();
  zone.setValues(lignes);
  sh.getRange(2, 1).setFontWeight('bold');
  sh.getRange(3, 1, 1, CD_S.cols).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
  const corps = sh.getRange(4, 1, n, CD_S.cols);
  corps.setFontColors(voulues.map(y => y.v.map(() => y.c || '#000000')));
  corps.setBackgrounds(voulues.map(y => y.v.map(() => (y.c === CD_ORANGE ? CD_ORANGE_FOND : null))));
  sh.getRange(3, 1 + CD_S.serie).setNote('Une série PRÉVUE (sans numéro, pas placée) est créée dans ' + SR_ONGLETS.series + ', dans le type de la colonne « Suite », avec le chantier, la désignation, le conducteur, la quantité et le délai de la série faite. Tu la places et tu la lances (ok dans sa case « N° ») quand tu veux.');
  sh.getRange(3, 1 + CD_S.commande).setNote('Une ligne « à commander » est créée dans ' + CD_ONGLETS.commandes + ' (famille ' + CD_FAM.portes + ', sans « Commandée le »). Elle apparaît plus bas, en violet, dans PORTES À COMMANDER (ou dans la remarque de la série faite, si celle-ci est déjà dans cette liste).');
  sh.getRange(3, 1 + CD_S.rien).setNote('Rien n’est créé : tu t’en occupes autrement. Décochée le jour même (tant que la ligne grisée est là), la question revient.');
  return true;
}
// La frappe est-elle une réponse ? Une seule case (A, B ou C) d'une ligne de question, qui dit bien ce qui a été tapé.
function cdSuiteGeste_(page, plage, valeur) {
  if (plage.getNumRows() !== 1 || plage.getNumColumns() !== 1 || !page.suites) return false;
  const l = plage.getRow(), k = plage.getColumn() - 1, v = page.v[l - 1] || [], numero = plTexte_(v[CD_S.numero]);
  if (l - 1 < page.suites.debut || l - 1 >= page.suites.fin || k > CD_S.rien || typeof v[k] !== 'boolean' || !numero || numero === CD_S_VIDE) return false;
  return valeur === undefined || valeur === null || plTexte_(valeur).toUpperCase() === String(v[k]).toUpperCase();
}
// Les cases cochées des trois listes, relues et prises (l'appelant tient le verrou du document). Rend ce qui a été fait, ou ''.
function cdgRattraperCoches_(ss, sh, aujourdhui, messages) {
  let fait = '', la = cdgLirePage_(sh);
  if (la && !la.saine) { cdgCalculer_(ss, aujourdhui); la = cdgLirePage_(sh); }
  if (!la || !la.saine) return fait;
  const etat = cdgEtat_(ss, aujourdhui);
  if (etat) { const x = cdgCochesACommander_(ss, sh, la, etat, aujourdhui, messages); if (x) fait = x; }
  [0, 1].forEach(n => { const x = cdgCochesBons_(ss, sh, la, aujourdhui, messages, n); if (x) fait = x; });
  const x = cdgCochesBons_(ss, sh, la, aujourdhui, messages);
  return x || fait;
}
// Une frappe dans le bloc. Seule une case (A, B ou C) d'une ligne de question est un geste ; le reste est remis par le calcul.
function cdgSurSuite_(ss, sh, page, plage, aujourdhui, valeur) {
  const l = plage.getRow(), k = plage.getColumn() - 1, seule = plage.getNumRows() === 1 && plage.getNumColumns() === 1;
  const b = page.suites, v = page.v[l - 1] || [], surLigne = !!b && l - 1 >= b.debut && l - 1 < b.fin && typeof v[k] === 'boolean' && k <= CD_S.rien;
  const numero = seule && surLigne ? plTexte_(v[CD_S.numero]) : '';
  const dit = seule && valeur !== undefined && valeur !== null ? plTexte_(valeur).toUpperCase() : null, conforme = dit === null || dit === String(v[k]).toUpperCase();
  return cdgSousVerrou_(() => {
    let message = '', fait = 'calcul';
    if (numero && numero !== CD_S_VIDE) {
      if (!conforme) message = 'La liste était en cours de mise à jour : refais ton geste.';
      else {
        let x = null;
        try { x = cdgSousVerrouCreation_(() => cdgRepondreSuite_(ss, numero, ['serie', 'commande', 'rien'][k], v[k] === true, aujourdhui)); }
        catch (err) { console.error('À COMMANDER, suite à donner :', err && err.message); x = { fait: 'erreur', message: 'La réponse n’a pas pu être prise (' + String(err && err.message).slice(0, 80) + ') : vérifie ' + SR_ONGLETS.series + ' et ' + CD_ONGLETS.commandes + ' avant de recocher.' }; }
        if (!x) message = 'Une série ou une commande est en train d’être créée : rien n’a été fait. Refais ton geste dans une minute.';
        else { message = x.message; fait = x.fait; }
        if (x && x.fait === 'rien') {
          const m = [], pris = cdgRattraperCoches_(ss, sh, aujourdhui, m);
          if (pris) { fait = pris; message = m.join('\n'); } else message = 'La liste était en cours de mise à jour : refais ton geste.';
        }
      }
    }
    try { cdgCalculer_(ss, aujourdhui, numero ? { suiteDecocher: numero } : undefined); } catch (err) { console.error('À COMMANDER, suite à donner, calcul :', err && err.message); }
    cdgDire_(ss, message);
    return fait;
  });
}
// La réponse de Franck pour la série « numero » : quoi = 'serie' | 'commande' | 'rien' ; coche = la case vient d'être cochée (sinon décochée).
// SÉRIES est relu à l'instant, la série retrouvée par son numéro. L'appelant tient le verrou du SCRIPT (celui des créations et du
// rangement de SÉRIES : aucune ligne ne change de place pendant ce temps). On CRÉE d'abord, on note la réponse ensuite : coupé entre
// les deux, la question reste posée et un deuxième geste ne crée rien en double (la série prévue est refusée, la commande est reconnue).
function cdgRepondreSuite_(ss, numero, quoi, coche, aujourdhui) {
  const reg = srgRegistre_(ss), non = m => ({ fait: 'refus', message: m });
  if (!reg || !reg.aSuite) return non('La colonne « ' + SR_SUITE_TITRE + ' » n’est pas posée dans ' + SR_ONGLETS.series + ' : lance « Vérifier l’atelier ». Rien n’est fait.');
  // la ligne de la série : celle qui porte la question si le numéro est écrit deux fois dans SÉRIES
  const meme = r => { const lu = srLireNumero_(r[SR_C.numero - 1]); return !!lu && !lu.reste && lu.numero === numero; };
  let i = reg.lignes.findIndex((r, k) => meme(r) && (srSuiteLue_(reg.suites[k]) || {}).quoi === 'aDemander');
  if (i < 0) i = reg.lignes.findIndex(meme);
  if (i < 0) return non(numero + ' n’est plus dans ' + SR_ONGLETS.series + ' : rien n’est fait.');
  // la réponse est écrite sur la ligne relue à l'instant : si elle ne porte plus ce numéro (un rangement est passé), rien n'est écrit
  const s = srSuiteLue_(reg.suites[i]), noter = t => {
    const lu = srLireNumero_(reg.sh.getRange(i + 2, SR_C.numero).getValue());
    if (!lu || lu.numero !== numero) throw new Error(SR_ONGLETS.series + ' a bougé pendant la réponse');
    reg.sh.getRange(i + 2, SR_U.suite).setNumberFormat('@').setValue(t);
  };
  if (!coche) {
    if (s && s.quoi === 'rien' && quoi === 'rien' && s.le === aujourdhui) { noter(srSuiteTexte_('aDemander', s.vers, '')); return { fait: 'rouverte', message: numero + ' : la question de la suite « ' + s.vers + ' » est de nouveau posée.' }; }
    if (s && s.quoi === 'rien' && quoi === 'rien') return non(numero + ' : « Rien » a été répondu un autre jour. Pour reposer la question : dans ' + SR_ONGLETS.series + ', colonne « ' + SR_SUITE_TITRE + ' », écris « ' + srSuiteTexte_('aDemander', s.vers, '') + ' » (la question revient ici dans les 10 minutes).');
    if (s && s.quoi === 'serie' && quoi === 'serie') return non(numero + ' : la série prévue « ' + s.vers + ' » est déjà créée. Pour l’annuler : efface sa case « N° » dans PRÉVISION ATELIER.');
    if (s && s.quoi === 'commande' && quoi === 'commande') return non(numero + ' : la commande « ' + s.vers + ' » est déjà créée. Pour l’annuler : coche « Annulée » sur sa ligne, dans ' + CD_ONGLETS.commandes + '.');
    return { fait: 'rien', message: '' };
  }
  if (!s || s.quoi !== 'aDemander') return non(numero + ' : la suite a déjà sa réponse (« ' + (plTexte_(reg.suites[i]) || 'case vide') + ' » dans ' + SR_ONGLETS.series + '). Rien n’est créé.');
  const x = srSuitesVues_(reg).ouvertes.filter(o => o.numero === numero)[0];
  if (!x) return non(numero + ' est annulée : rien n’est créé.');
  if (quoi === 'rien') { noter(srSuiteTexte_('rien', s.vers, aujourdhui)); return { fait: 'rien noté', message: numero + ' : rien à faire pour « ' + s.vers + ' », c’est noté. Pour revenir en arrière aujourd’hui : décoche la case, tant que la ligne grisée est là.' }; }
  if (!plTexte_(x.chantier)) return non(numero + ' n’a pas de chantier dans ' + SR_ONGLETS.series + ' : écris-le, puis recoche. Rien n’est créé.');
  // le type suivant doit être dans la liste des types : rien n'est inventé
  const type = srgReglages_(ss).types.filter(t => plNorm_(t.type) === plNorm_(s.vers))[0];
  if (quoi === 'serie') {
    if (!type) return non('Le type « ' + s.vers + ' » n’est pas dans la liste des types de ' + SR_ONGLETS.reglages + ' (colonne E) : ajoute-le, puis recoche. Rien n’est créé.');
    if (typeof pagCreerSerie_ !== 'function') return non('Ce geste se fait dans le planning : rien n’est créé.');
    const b = new Array(Math.max(PA_G.colCdt, PA_G.colChantier, PA_G.colType, PA_G.colDesignation, PA_G.colDelai, PA_G.colQte, PA_G.colHeures)).fill('');
    b[PA_G.colChantier - 1] = x.chantier; b[PA_G.colType - 1] = type.type; b[PA_G.colDesignation - 1] = x.precision;
    b[PA_G.colDelai - 1] = /^\d{4}-S\d{2}$/.test(x.semaine) ? x.semaine : ''; b[PA_G.colQte - 1] = x.qte; b[PA_G.colCdt - 1] = x.cdt;
    const c = pagCreerSerie_(ss, b, aujourdhui, { prevue: true, chantierExact: true });
    if (!c.ok) return non('Série « ' + type.type + ' » pas créée : ' + c.message + ' La question reste posée (coche « Rien » si cette série existe déjà).');
    noter(srSuiteTexte_('serie', type.type, aujourdhui));
    try { if (typeof pagMarquer_ === 'function') pagMarquer_(ss); } catch (err) { /* la grille sera refaite au passage suivant */ }
    return { fait: 'série créée', message: c.message + ' Elle arrive dans PRÉVISION ATELIER dans les 10 minutes, ou à ta prochaine frappe dans la grille.'
      + (plTexte_(x.semaine) && !/^\d{4}-S\d{2}$/.test(x.semaine) ? ' Elle n’a pas de délai : celui de ' + numero + ' n’est pas lisible.' : '') };
  }
  // la ligne « à commander » : une saisie libre de la famille Portes, qui porte le numéro de la série faite
  const v = new Array(CD_B.cols).fill(''), co = cdgOnglet_(ss);
  v[CD_B.famille] = CD_FAM.portes; v[CD_B.chantier] = x.chantier; v[CD_B.series] = numero;
  v[CD_B.resume] = s.vers + (x.precision ? ' — ' + x.precision : '') + (x.qte ? ' — qté ' + x.qte : '');
  const deja = co ? cdgLire_(co).findIndex(l => !plTexte_(l[CD_C.commandeeLe - 1]) && !cdVrai_(l[CD_C.annulee - 1]) && plNorm_(l[CD_C.famille - 1]) === plNorm_(CD_FAM.portes)
    && plNorm_(l[CD_C.resume - 1]) === plNorm_(v[CD_B.resume]) && cdSeries_(l[CD_C.series - 1]).numeros.indexOf(numero) > -1) : -1;
  if (deja > -1) { noter(srSuiteTexte_('commande', s.vers, aujourdhui)); return { fait: 'commande déjà là', message: numero + ' : cette ligne à commander existe déjà (' + CD_ONGLETS.commandes + ', ligne ' + (deja + 2) + '). Rien n’est créé en double.' }; }
  const c = cdgCreerLibre_(ss, v, aujourdhui);
  if (!c.ok) return non(c.message + ' La question reste posée.');
  noter(srSuiteTexte_('commande', s.vers, aujourdhui));
  return { fait: 'commande créée', message: c.message };
}

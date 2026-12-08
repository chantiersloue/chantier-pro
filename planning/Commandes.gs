// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — LES COMMANDES D'ATELIER, RELIÉES AUX SÉRIES (lot 16 C)
//
// Ce fichier est recopié dans les DEUX programmes du planning (outils/construire-planning.js), après Series.gs.
// Il contient les règles (« cd…_ » : des calculs, testés sans Google) et les gestes sur le Sheet (« cdg…_ »).
//
// CE QUI EST DANS LE SHEET « Planning Loué » :
//   - COMMANDES : le registre, une ligne par commande. C'est LE SEUL onglet où l'on écrit. Ce programme y complète la frappe
//     (« H12 » → « H-0012 », le chantier, l'objet, les dates, la semaine de l'ARC) et y écrit l'état, en MOTS FIXES.
//   - CDE EN ATTENTE (ce qu'il reste à commander), CDE À RECEVOIR (trié par semaine de livraison), CDE REÇUES : des formules.
//   - RÉGLAGES ATELIER, colonnes H et I : deux cases à cocher par type (ce type demande une commande de portes, de vitrage).
//   - SÉRIES, colonnes « Commande portes » et « Commande vitrage » : un simple AFFICHAGE court, écrit seulement si la case est
//     vide ou porte déjà un texte du programme (il commence par « ▸ » ou « ⚠ »). Ce que Franck y tape n'est jamais effacé.
// RÈGLES : AUCUN programme ne déplace ni ne supprime une ligne de COMMANDES (une ligne ancienne est masquée) ; aucune date
// n'est effacée par un calcul ; l'état n'est écrit que par UN SEUL calcul (cdCalculer_), rejoué en entier à chaque fois.
// Sans l'onglet COMMANDES (reconnu à sa ligne de titres exacte), rien de tout cela ne tourne.
// Aucun nom réel, aucun identifiant dans ce fichier : le dépôt est public. Plan : docs/lot16c-plan.md.
// ═══════════════════════════════════════════════════════════════════════════════
const CD_VERSION = 'Commandes d’atelier 1.0';
const CD_ONGLETS = { commandes: 'COMMANDES', attente: 'CDE EN ATTENTE', recevoir: 'CDE À RECEVOIR', recues: 'CDE REÇUES' };
const CD_TITRES = ['N° série(s)', 'Chantier', 'Objet', 'Fournisseur', 'N° de commande', 'Commandée le', 'Livraison (ARC)', 'Reçu', 'Reçue le', 'N° BL', 'Annulée', 'Remarque',
  'État (écrit par le programme)', 'Séries (ne pas modifier)'];
// Les colonnes de COMMANDES ; « calcul » : la case (ligne 1) où est notée l'heure du dernier calcul
const CD_C = { series: 1, chantier: 2, objet: 3, fournisseur: 4, numero: 5, commandeeLe: 6, livraison: 7, recu: 8, recueLe: 9, bl: 10, annulee: 11, remarque: 12, etat: 13, cles: 14, nb: 14, calcul: 16 };
const CD_OBJETS = { portes: 'Portes', vitrage: 'Vitrage', autre: 'Autre' };
// Les états : des MOTS FIXES (les couleurs et les formules des listes les comparent tels quels)
const CD_ETATS = { commandee: 'commandée', attendue: 'attendue', arc: 'ARC manquant', retard: 'en retard', recue: 'reçue', annulee: 'annulée', semaine: 'semaine à vérifier' };
const CD_SANS = 'sans';            // tapé dans « Commande portes » de SÉRIES : rien à commander pour cette série
const CD_ARC_JOURS = 5;            // jours du lundi au vendredi après la commande ; au-delà, sans semaine de livraison : « ARC manquant »
const CD_MASQUER_JOURS = 15;       // une commande reçue (ou annulée) depuis 15 jours : sa ligne est masquée, jamais supprimée
const CD_LIGNES_MAX = 3000;        // lignes lues dans COMMANDES, au plus
// La semaine tapée en court (« 2 ») : l'année est celle qui met la livraison entre 8 semaines avant et 43 semaines après la commande
// (52 semaines en tout : une seule année possible). Une semaine écrite en entier est acceptée jusqu'à 78 semaines après.
const CD_FENETRE = { avant: 8, apres: 43, apresEcrit: 78 };
const CD_R = { colPortes: 8, colVitrage: 9 };   // RÉGLAGES ATELIER : les deux cases à cocher, à droite des types
// Les règles posées à l'installation, d'après le nom du type (sans accent, en minuscules) : [portes, vitrage]. Franck les corrige.
const CD_REGLES_DEFAUT = { 'huisseries': [true, false], 'portes interieures / blocs-portes': [true, false], 'portes vitrees': [true, true], 'chassis vitres': [false, true] };
// Les onglets de listes : ligne 1 = l'heure du dernier calcul, ligne 2 = le titre, ligne 3 = les en-têtes, ligne 4 = la formule
const CD_L = { ligInfo: 1, ligTitre: 2, ligEntetes: 3, ligFormule: 4, colVitrage: 8, lignesMiseEnForme: 500 };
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
// L'objet tel qu'il doit être écrit : « portes » → « Portes » ; un autre texte est gardé tel quel
function cdObjet_(v) {
  const t = plNorm_(v);
  if (t === 'porte' || t === 'portes') return CD_OBJETS.portes;
  if (t === 'vitrage' || t === 'vitrages' || t === 'vitre' || t === 'vitres') return CD_OBJETS.vitrage;
  if (t === 'autre' || t === 'autres') return CD_OBJETS.autre;
  return plTexte_(v);
}
// Les règles par type : lignes [type, case portes, case vitrage] → { 'huisseries': { portes: true, vitrage: false } }
function cdRegles_(lignes) {
  const r = {};
  (lignes || []).forEach(l => { const t = plNorm_(l[0]); if (t && !r[t]) r[t] = { portes: cdVrai_(l[1]), vitrage: cdVrai_(l[2]) }; });
  return r;
}
// Nombre de semaines entre la semaine d'un jour et un lundi (négatif : avant)
function cdSemainesEntre_(jour, lundi) { return Math.round((plDate_(lundi) - plDate_(plLundi_(jour))) / (7 * 86400000)); }
// La semaine de livraison lue dans une case. reference = le jour de la commande (« AAAA-MM-JJ »).
// Rend { code: '2027-S02' }, { code: '' } pour une case vide, ou { erreur: true } : semaine impossible ou incohérente (JAMAIS devinée).
//   « 2 », « S2 », « s02 » → l'année est déduite de la date de commande ; « 2027-S02 » → gardée ; une date → sa semaine.
function cdSemaine_(valeur, reference) {
  const jour = srIso_(valeur);
  if (jour) return { code: plNomOnglet_(plLundi_(jour)) };
  const t = plTexte_(valeur);
  if (!t) return { code: '' };
  let m = /^(\d{4})\s*-?\s*S\s*(\d{1,2})$/i.exec(t);
  if (m) {
    const code = m[1] + '-S' + plDeux_(Number(m[2])), lundi = plLundiDeNom_(code);
    if (!lundi) return { erreur: true };
    const ecart = cdSemainesEntre_(reference, lundi);
    return ecart < -CD_FENETRE.avant || ecart > CD_FENETRE.apresEcrit ? { erreur: true } : { code: code };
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
// Les jours du lundi au vendredi passés APRÈS « du », jusqu'à « au » compris (les jours fériés ne sont pas retirés)
function cdJoursOuvres_(du, au) {
  if (!du || !au || au <= du) return 0;
  if ((plDate_(au) - plDate_(du)) / 86400000 > 21) return 99;
  let n = 0, j = du;
  while (j < au) { j = plDecaler_(j, 1); if ((plDate_(j).getUTCDay() + 6) % 7 < 5) n++; }
  return n;
}
// L'état d'une commande. c = { annulee, recu, semaine: cdSemaine_, commandeeLe }
function cdEtat_(c, aujourdhui) {
  if (c.annulee) return CD_ETATS.annulee;
  if (c.recu) return CD_ETATS.recue;                       // la case cochée fait foi
  if (c.semaine.erreur) return CD_ETATS.semaine;
  if (c.semaine.code) return plDecaler_(plLundiDeNom_(c.semaine.code), 4) < aujourdhui ? CD_ETATS.retard : CD_ETATS.attendue;   // le vendredi est passé
  if (c.commandeeLe && cdJoursOuvres_(c.commandeeLe, aujourdhui) >= CD_ARC_JOURS) return CD_ETATS.arc;
  return CD_ETATS.commandee;
}
// Un texte écrit par le programme dans « Commande portes / vitrage » de SÉRIES (il commence par ▸ ou ⚠)
function cdEstAffichage_(texte) { const t = plTexte_(texte); return t.charAt(0) === CD_MARQUE || t.charAt(0) === CD_ALERTE; }
// L'affichage court des commandes d'une série pour un objet. commandes = [{ etat, code }] (les annulées n'y sont pas) ;
// prochaine = la semaine où la série est placée ('' : pas placée) ; finie = série faite ou annulée (plus d'alerte).
// On montre la commande la plus inquiétante. ⚠ : la série est placée AVANT la semaine de livraison, ou placée alors que la
// commande est en retard, sans ARC, ou avec une semaine à vérifier.
function cdAffichage_(commandes, prochaine, finie) {
  if (!commandes || !commandes.length) return '';
  const E = CD_ETATS, de = e => commandes.filter(c => c.etat === e), court = code => (code ? ' S' + code.slice(-2) : '');
  const codes = l => l.map(c => c.code).filter(Boolean).sort();
  let texte, alerte = true;
  if (de(E.semaine).length) texte = E.semaine;
  else if (de(E.arc).length) texte = E.arc;
  else if (de(E.retard).length) texte = E.retard + court(codes(de(E.retard))[0]);
  else if (de(E.commandee).length) texte = E.commandee;
  else if (de(E.attendue).length) { const dernier = codes(de(E.attendue)).pop() || ''; texte = E.attendue + court(dernier); alerte = !!prochaine && dernier > prochaine; }
  else { texte = E.recue; alerte = false; }
  return (alerte && prochaine && !finie ? CD_ALERTE : CD_MARQUE) + ' ' + texte;
}
// LE CALCUL (le seul), rejoué en entier à chaque fois. lignes = COMMANDES sans les titres (14 colonnes) ; series = SÉRIES sans
// les titres (18 colonnes) ; regles = cdRegles_ ; aujourdhui = « AAAA-MM-JJ ».
// Rend { ecritures: [{ ligne, col, valeur, date }] (dans COMMANDES), affichages: [{ ligne, col, valeur, avant }] (dans SÉRIES),
//        remarques, masquer: [lignes], aCommander: { Portes: [numéros], Vitrage: [numéros] }, bilan }.
// Une date n'est écrite que si sa case est vide ; aucune n'est effacée.
function cdCalculer_(lignes, series, regles, aujourdhui) {
  const ecritures = [], affichages = [], remarques = [], masquer = [], E = CD_ETATS;
  const bilan = { retard: [], arc: [], semaine: [], nb: 0 };
  const registre = {}, ordre = [];
  (series || []).forEach((r, i) => {
    const lu = srLireNumero_(r[SR_C.numero - 1]);
    if (!lu || lu.reste || registre[lu.numero]) return;
    registre[lu.numero] = { ligne: i + 2, r: r, chantier: plTexte_(r[SR_C.chantier - 1]), type: plTexte_(r[SR_C.type - 1]), cde: {} };
    registre[lu.numero].cde[CD_OBJETS.portes] = []; registre[lu.numero].cde[CD_OBJETS.vitrage] = [];
    ordre.push(lu.numero);
  });
  const limite = plDecaler_(aujourdhui, -CD_MASQUER_JOURS);
  const aTexte = [CD_C.series, CD_C.chantier, CD_C.objet, CD_C.fournisseur, CD_C.numero, CD_C.commandeeLe, CD_C.livraison, CD_C.recueLe, CD_C.bl, CD_C.remarque];
  (lignes || []).forEach((r, i) => {
    const ligne = i + 2, cel = c => r[c - 1], texte = c => plTexte_(cel(c)), ou = 'COMMANDES, ligne ' + ligne + ' : ';
    const ecrire = (col, valeur, date) => ecritures.push({ ligne: ligne, col: col, valeur: valeur, date: !!date });
    const recu = cdVrai_(cel(CD_C.recu)), annulee = cdVrai_(cel(CD_C.annulee));
    if (!recu && !annulee && !aTexte.some(c => texte(c))) {   // une ligne vide (ou vidée) : ni état ni numéros
      if (texte(CD_C.etat)) ecrire(CD_C.etat, '');
      if (texte(CD_C.cles)) ecrire(CD_C.cles, '');
      return;
    }
    bilan.nb++;
    // 1. Les séries : « H12 » → « H-0012 » ; le chantier est celui de la série
    const s = cdSeries_(cel(CD_C.series)), propre = s.numeros.concat(s.illisibles).join(' ');
    if (propre !== texte(CD_C.series)) ecrire(CD_C.series, propre);
    if (cdCles_(s.numeros) !== texte(CD_C.cles)) ecrire(CD_C.cles, cdCles_(s.numeros));
    if (s.illisibles.length) remarques.push(ou + '« ' + s.illisibles.join(' ').slice(0, 30) + ' » n’est pas un numéro de série (attendu : H12, ou H12 H13 pour plusieurs séries).');
    const connues = s.numeros.filter(n => registre[n]), inconnues = s.numeros.filter(n => !registre[n]);
    if (inconnues.length) remarques.push(ou + 'la série ' + inconnues.join(', ') + ' n’est pas dans le registre SÉRIES.');
    if (connues.length) {
      const noms = connues.map(n => registre[n].chantier).filter((c, k, t) => c && t.indexOf(c) === k).join(' + ');
      if (noms && noms !== texte(CD_C.chantier)) ecrire(CD_C.chantier, noms);
    }
    // 2. L'objet : proposé quand le type des séries ne demande qu'une sorte de commande
    let objet = cdObjet_(cel(CD_C.objet));
    if (!objet && connues.length) {
      let p = false, v = false;
      connues.forEach(n => { const g = regles && regles[plNorm_(registre[n].type)]; if (g) { p = p || g.portes; v = v || g.vitrage; } });
      if (p !== v) objet = p ? CD_OBJETS.portes : CD_OBJETS.vitrage;
    }
    if (objet !== texte(CD_C.objet)) ecrire(CD_C.objet, objet);
    if (!objet && s.numeros.length) remarques.push(ou + 'l’objet est à choisir (Portes, Vitrage ou Autre). Sans objet, la série reste dans « à commander ».');
    // 3. Les dates : écrites seulement si la case est vide
    let commandeeLe = srIso_(cel(CD_C.commandeeLe)), recueLe = srIso_(cel(CD_C.recueLe));
    if (!commandeeLe && texte(CD_C.commandeeLe)) remarques.push(ou + 'la date « Commandée le » n’est pas lisible (attendu : 08/12/2026).');
    else if (!commandeeLe && texte(CD_C.numero)) { commandeeLe = aujourdhui; ecrire(CD_C.commandeeLe, aujourdhui, true); }
    if (recu && !recueLe && !texte(CD_C.recueLe)) { recueLe = aujourdhui; ecrire(CD_C.recueLe, aujourdhui, true); }
    // 4. La semaine de livraison : « 2 » → « 2027-S02 » ; incohérente → laissée telle quelle, et signalée
    const sem = cdSemaine_(cel(CD_C.livraison), commandeeLe || aujourdhui);
    if (!sem.erreur && sem.code !== texte(CD_C.livraison)) ecrire(CD_C.livraison, sem.code);
    // 5. L'état, en mots fixes
    const etat = cdEtat_({ annulee: annulee, recu: recu, semaine: sem, commandeeLe: commandeeLe }, aujourdhui);
    if (etat !== texte(CD_C.etat)) ecrire(CD_C.etat, etat);
    if ((etat === E.recue && recueLe && recueLe <= limite) || (etat === E.annulee && commandeeLe && commandeeLe <= limite)) masquer.push(ligne);
    const nom = (texte(CD_C.numero) ? 'n° ' + texte(CD_C.numero).slice(0, 20) : 'ligne ' + ligne) + (sem.code ? ' (S' + sem.code.slice(-2) + ')' : '');
    if (etat === E.retard) bilan.retard.push(nom); else if (etat === E.arc) bilan.arc.push(nom); else if (etat === E.semaine) bilan.semaine.push('ligne ' + ligne);
    if (!annulee && (objet === CD_OBJETS.portes || objet === CD_OBJETS.vitrage)) connues.forEach(n => registre[n].cde[objet].push({ etat: etat, code: sem.code || '' }));
  });
  // Les séries : l'affichage court de leurs commandes, et ce qu'il reste à commander (le même calcul que la formule de CDE EN ATTENTE)
  const courante = plNomOnglet_(plLundi_(aujourdhui)), aCommander = {}, inconnus = {};
  aCommander[CD_OBJETS.portes] = []; aCommander[CD_OBJETS.vitrage] = [];
  const norm = e => plNorm_(e);
  ordre.forEach(n => {
    const x = registre[n], etat = norm(x.r[SR_C.etat - 1]);
    const active = etat !== norm(SR_ETATS.aValider) && etat !== norm(SR_ETATS.faite) && etat !== norm(SR_ETATS.annulee);
    const codes = srCodes_(x.r[SR_C.semaines - 1]), avenir = codes.filter(c => c >= courante);
    const prochaine = avenir.length ? avenir[0] : (codes.length ? codes[codes.length - 1] : '');
    const g = regles && regles[norm(x.type)];
    if (active && !g && x.type) inconnus[x.type] = true;
    [[CD_OBJETS.portes, SR_C.cdePortes, 'portes'], [CD_OBJETS.vitrage, SR_C.cdeVitrage, 'vitrage']].forEach(o => {
      const brut = x.r[o[1] - 1], actuel = plTexte_(brut), voulu = cdAffichage_(x.cde[o[0]], prochaine, !active);
      if ((!actuel || cdEstAffichage_(actuel)) && voulu !== actuel) affichages.push({ ligne: x.ligne, col: o[1], valeur: voulu, avant: actuel });
      if (active && g && g[o[2]] && !x.cde[o[0]].length && String(brut === null || brut === undefined ? '' : brut).toLowerCase() !== CD_SANS) aCommander[o[0]].push(n);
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
  const etat = c(CD_C.etat), E = CD_ETATS;
  // Une série est « à commander » : elle a un numéro ; elle n'est ni à valider, ni faite, ni annulée ; son type a la case cochée ;
  // sa case de SÉRIES ne dit pas « sans » ; aucune ligne de COMMANDES non annulée ne porte son numéro pour cet objet.
  const aCommander = (objet, colRegle, colCase) => '=IFNA(CHOOSECOLS(SORT(FILTER(' + s(1, SR_C.remarque) + ';' + s(SR_C.numero) + '<>"";'
    + [SR_ETATS.aValider, SR_ETATS.faite, SR_ETATS.annulee].map(e => s(SR_C.etat) + '<>"' + e + '"').join(';') + ';'
    + 'COUNTIFS(' + regl(SR_R.colType) + ';' + s(SR_C.type) + ';' + regl(colRegle) + ';TRUE)>0;'
    + s(colCase) + '<>"' + CD_SANS + '";'
    + 'COUNTIFS(' + cFixe(CD_C.cles) + ';"*|"&' + s(SR_C.numero) + '&"|*";' + cFixe(CD_C.objet) + ';"' + objet + '";' + cFixe(CD_C.etat) + ';"<>' + E.annulee + '")=0);'
    + SR_C.semaine + ';TRUE);' + [SR_C.numero, SR_C.chantier, SR_C.type, SR_C.semaine, SR_C.prevu, SR_C.remarque].join(';') + ');"(aucune)")';
  return {
    portes: aCommander(CD_OBJETS.portes, CD_R.colPortes, SR_C.cdePortes),
    vitrage: aCommander(CD_OBJETS.vitrage, CD_R.colVitrage, SR_C.cdeVitrage),
    // les commandes ni reçues ni annulées, triées par semaine de livraison (celles qui n'ont pas de semaine sont en bas)
    recevoir: '=IFNA(CHOOSECOLS(SORT(FILTER(' + c(1, CD_C.etat) + ';' + etat + '<>"";' + etat + '<>"' + E.recue + '";' + etat + '<>"' + E.annulee + '");' + CD_C.livraison + ';TRUE);'
      + [CD_C.series, CD_C.chantier, CD_C.objet, CD_C.fournisseur, CD_C.numero, CD_C.commandeeLe, CD_C.livraison, CD_C.etat, CD_C.remarque].join(';') + ');"(aucune)")',
    // les commandes reçues, la plus récente en haut
    recues: '=IFNA(CHOOSECOLS(SORT(FILTER(' + c(1, CD_C.etat) + ';' + etat + '="' + E.recue + '");' + CD_C.recueLe + ';FALSE);'
      + [CD_C.series, CD_C.chantier, CD_C.objet, CD_C.fournisseur, CD_C.numero, CD_C.commandeeLe, CD_C.livraison, CD_C.recueLe, CD_C.bl, CD_C.remarque].join(';') + ');"(aucune)")',
    calcul: '="Dernier calcul des états : "&\'' + CD_ONGLETS.commandes + '\'!' + col(CD_C.calcul) + '1',
    // dans un onglet de semaine, à droite de « Séries de la semaine » : les deux cases de commande des mêmes séries, dans le même ordre
    semaine: nomOnglet => '=IFERROR(FILTER(' + s(SR_C.cdePortes, SR_C.cdeVitrage) + ';ISNUMBER(SEARCH("|' + nomOnglet + '|";' + s(SR_C.semaines) + ')));"")',
  };
}
// Les onglets de listes : où est chaque formule, avec son titre et ses en-têtes. dates = les colonnes (dans la liste) qui sont des jours.
function cdListes_() {
  const f = cdFormules_(), serie = ['N°', 'Chantier', 'Type', 'Souhaitée', 'Prévu', 'Remarque'];
  return [
    { onglet: CD_ONGLETS.attente, quoi: 'ce qu’il reste à commander', listes: [
      { col: 1, objet: CD_OBJETS.portes, titre: 'PORTES À COMMANDER (en rouge : la série est déjà placée dans le planning)', entetes: serie, formule: f.portes, dates: [], rouge: 5 },
      { col: CD_L.colVitrage, objet: CD_OBJETS.vitrage, titre: 'VITRAGES À COMMANDER', entetes: serie, formule: f.vitrage, dates: [], rouge: 5 }] },
    { onglet: CD_ONGLETS.recevoir, quoi: 'les commandes pas encore reçues, triées par semaine de livraison', listes: [
      { col: 1, titre: 'COMMANDES À RECEVOIR (triées par semaine de livraison)', entetes: ['N° série(s)', 'Chantier', 'Objet', 'Fournisseur', 'N° de commande', 'Commandée le', 'Livraison (ARC)', 'État', 'Remarque'],
        formule: f.recevoir, dates: [6], etat: 8 }] },
    { onglet: CD_ONGLETS.recues, quoi: 'l’archive des commandes reçues', listes: [
      { col: 1, titre: 'COMMANDES REÇUES (la plus récente en haut)', entetes: ['N° série(s)', 'Chantier', 'Objet', 'Fournisseur', 'N° de commande', 'Commandée le', 'Livraison (ARC)', 'Reçue le', 'N° BL', 'Remarque'],
        formule: f.recues, dates: [6, 8] }] },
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
// Le calcul, écrit dans COMMANDES et dans les deux cases de SÉRIES. options.masquer : masque aussi les lignes reçues ou annulées
// depuis 15 jours. Rend { ecrites, masquees, remarques, aCommander, bilan }, ou null si les commandes ne sont pas installées.
// N'écrit que les cellules qui changent ; relit juste avant d'écrire (quelqu'un a pu taper pendant le calcul).
function cdgCalculer_(ss, aujourdhui, options) {
  const sh = cdgOnglet_(ss);
  if (!sh) return null;
  const reg = srgRegistre_(ss);
  if (!reg) return null;
  const lignes = cdgLire_(sh), r = cdCalculer_(lignes, reg.lignes, cdgRegles_(ss), aujourdhui), remarques = r.remarques.slice();
  let ecrites = 0, bouge = false;
  if (r.ecritures.length) {
    const maintenant = cdgLire_(sh), cle = l => (l ? [CD_C.series, CD_C.fournisseur, CD_C.numero, CD_C.livraison].map(c => plTexte_(l[c - 1])).join('¦') : '?');
    bouge = !r.ecritures.every(e => cle(maintenant[e.ligne - 2]) === cle(lignes[e.ligne - 2]));
    if (bouge) remarques.push('COMMANDES a bougé pendant le calcul : rien n’a été écrit cette fois, le prochain calcul rattrapera.');
    else r.ecritures.forEach(e => {
      const c = sh.getRange(e.ligne, e.col);
      if (e.date) { const p = e.valeur.split('-').map(Number); c.setNumberFormat('dd/MM/yyyy').setValue(new Date(p[0], p[1] - 1, p[2])); }
      else c.setNumberFormat('@').setValue(e.valeur);
      ecrites++;
    });
  }
  if (r.affichages.length && !bouge) {
    const n = reg.lignes.length, maintenant = reg.sh.getRange(2, 1, n, SR_C.cdeVitrage).getValues();
    const meme = a => plTexte_(maintenant[a.ligne - 2][SR_C.numero - 1]) === plTexte_(reg.lignes[a.ligne - 2][SR_C.numero - 1]) && plTexte_(maintenant[a.ligne - 2][a.col - 1]) === a.avant;
    if (!r.affichages.every(meme)) remarques.push('SÉRIES a bougé pendant le calcul : le rappel des commandes n’a pas été écrit cette fois, le prochain calcul rattrapera.');
    else r.affichages.forEach(a => { reg.sh.getRange(a.ligne, a.col).setNumberFormat('@').setValue(a.valeur); ecrites++; });
  }
  try {
    const heure = Utilities.formatDate(new Date(), 'Europe/Paris', 'HH') + ' h ' + Utilities.formatDate(new Date(), 'Europe/Paris', 'mm');
    sh.getRange(1, CD_C.calcul - 1, 1, 2).setValues([['Dernier calcul', cdJjmmaaaa_(aujourdhui) + ' à ' + heure]]);
  } catch (err) { console.error('cdgCalculer_, heure du calcul :', err && err.message); }
  if (options && options.masquer && lignes.length) {
    sh.showRows(2, lignes.length);
    srGroupes_(r.masquer).forEach(g => sh.hideRows(g[0], g[1]));
  }
  return { ecrites: ecrites, masquees: r.masquer.length, remarques: remarques, aCommander: r.aCommander, bilan: r.bilan };
}
// Une frappe dans COMMANDES. Un décochage DIRECT de « Reçu » (la frappe ne touche que cette colonne) efface « Reçue le » :
// c'est le seul cas où une date est effacée. Puis le calcul complet.
function cdgSurEdition_(ss, plage, aujourdhui) {
  const sh = cdgOnglet_(ss);
  if (!sh) return 'pas installé';
  const l1 = plage.getRow(), nl = plage.getNumRows();
  if (l1 + nl - 1 < 2) return 'titres';
  if (plage.getColumn() === CD_C.recu && plage.getNumColumns() === 1 && nl <= 300) {
    const d = Math.max(2, l1), v = sh.getRange(d, CD_C.recu, l1 + nl - d, 2).getValues();
    v.forEach((r, i) => { if (!cdVrai_(r[0]) && plTexte_(r[1])) sh.getRange(d + i, CD_C.recueLe).clearContent(); });
  }
  cdgCalculer_(ss, aujourdhui);
  return 'fait';
}
// À l'ouverture du Sheet : le calcul, une fois par jour (les états « en retard » et « ARC manquant » changent avec les jours ;
// si le passage de nuit n'a pas tourné, l'ouverture rattrape)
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
  const col = SR_S.colSemaine + SR_S.nbSemaine, voulue = cdFormules_().semaine(nom), normal = t => String(t).replace(/[;,]/g, ';');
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
      const n = CD_L.lignesMiseEnForme, zone = sh.getRange(CD_L.ligFormule, l.col, n, l.entetes.length), regle = (formule, fn) => fn(SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(formule)).setRanges([zone]).build();
      zone.setWrap(false);
      (l.dates || []).forEach(d => sh.getRange(CD_L.ligFormule, l.col + d - 1, n, 1).setNumberFormat('dd/MM/yyyy'));
      if (l.rouge) regles.push(regle('=$' + col(l.col + l.rouge - 1) + CD_L.ligFormule + '<>""', x => x.setFontColor(PL_ROUGE).setBold(true)));
      if (l.etat) {
        const e = '$' + col(l.col + l.etat - 1) + CD_L.ligFormule;
        regles.push(regle('=(' + e + '="' + CD_ETATS.retard + '")+(' + e + '="' + CD_ETATS.arc + '")+(' + e + '="' + CD_ETATS.semaine + '")', x => x.setFontColor(PL_ROUGE).setBold(true)));
      }
      l.entetes.forEach((t, k) => sh.setColumnWidth(l.col + k, /Chantier|Fournisseur|Remarque|Prévu|Type/.test(t) ? 190 : 110));
    } catch (err) { console.error('cdgCreerListes_, présentation :', err && err.message); }
  });
  try {
    if (regles.length) sh.setConditionalFormatRules(regles);
    sh.setFrozenRows(CD_L.ligEntetes);
    sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).protect().setDescription('Commandes d’atelier : liste remplie par formule (rien à y écrire)').setWarningOnly(true);
  } catch (err) { console.error('cdgCreerListes_, protection :', err && err.message); }
  return sh;
}
// Installer les commandes d'atelier (une seule fois) : crée ce qui manque, ne remplace JAMAIS un onglet qui existe.
// Un onglet « COMMANDES » qui a d'autres titres n'est pas celui du programme : on s'arrête sans rien faire. Rend les lignes du bilan.
function cdgInstaller_(ss, aujourdhui) {
  const faits = [], se = ss.getSheetByName(SR_ONGLETS.series), re = ss.getSheetByName(SR_ONGLETS.reglages);
  if (!se || !re) return ['⚠ Les séries d’atelier ne sont pas installées : lance d’abord « Installer les séries d’atelier ». Rien n’a été fait.'];
  let co = ss.getSheetByName(CD_ONGLETS.commandes);
  if (co && !cdgOnglet_(ss)) return ['⚠ Un onglet « ' + CD_ONGLETS.commandes + ' » existe déjà, mais ce n’est pas celui du programme (ses titres sont différents). '
    + 'Renomme-le (par exemple « ' + CD_ONGLETS.commandes + ' ancien »), puis relance cette commande. Rien n’a été fait.'];
  const col = c => String.fromCharCode(64 + c);
  // 1. COMMANDES : le registre
  if (!co) {
    co = ss.insertSheet(CD_ONGLETS.commandes, ss.getSheets().length);
    co.getRange(1, 1, 1, CD_C.nb).setValues([CD_TITRES]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE).setWrap(true);
    co.setFrozenRows(1);
    try {
      const n = Math.max(1, co.getMaxRows() - 1), zone = co.getRange(2, 1, n, CD_C.etat), e = '$' + col(CD_C.etat) + '2';
      // texte brut partout (un n° de commande, « 2027-S02 ») sauf les deux dates et les deux cases à cocher
      co.getRange(2, 1, n, CD_C.numero).setNumberFormat('@');
      [CD_C.livraison, CD_C.bl].forEach(c => co.getRange(2, c, n, 1).setNumberFormat('@'));
      co.getRange(2, CD_C.remarque, n, CD_C.nb - CD_C.remarque + 1).setNumberFormat('@');
      [CD_C.commandeeLe, CD_C.recueLe].forEach(c => co.getRange(2, c, n, 1).setNumberFormat('dd/MM/yyyy'));
      [CD_C.recu, CD_C.annulee].forEach(c => co.getRange(2, c, n, 1).insertCheckboxes());
      // L'objet : une liste, en avertissement seulement (rien n'est refusé)
      co.getRange(2, CD_C.objet, n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList([CD_OBJETS.portes, CD_OBJETS.vitrage, CD_OBJETS.autre], true).setAllowInvalid(true).build());
      const regle = (formule, fn) => fn(SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(formule)).setRanges([zone]).build();
      co.setConditionalFormatRules([
        regle('=' + e + '="' + CD_ETATS.retard + '"', x => x.setFontColor(PL_ROUGE).setBold(true)),
        regle('=(' + e + '="' + CD_ETATS.arc + '")+(' + e + '="' + CD_ETATS.semaine + '")', x => x.setBackground(SR_FOND_ALERTE)),
        regle('=' + e + '="' + CD_ETATS.recue + '"', x => x.setFontColor(SR_GRIS)),
        regle('=' + e + '="' + CD_ETATS.annulee + '"', x => x.setFontColor(SR_GRIS).setStrikethrough(true)),
      ]);
      [[CD_C.series, 120], [CD_C.chantier, 200], [CD_C.objet, 80], [CD_C.fournisseur, 170], [CD_C.numero, 120], [CD_C.livraison, 100], [CD_C.remarque, 220], [CD_C.etat, 140], [CD_C.calcul, 170]].forEach(x => co.setColumnWidth(x[0], x[1]));
      co.getRange(1, CD_C.etat, co.getMaxRows(), 2).protect().setDescription('Commandes : colonnes écrites par le programme').setWarningOnly(true);
    } catch (err) { faits.push('⚠ Onglet ' + CD_ONGLETS.commandes + ' : présentation incomplète (' + err.message + ').'); }
    faits.push('✅ Onglet ' + CD_ONGLETS.commandes + ' créé (le registre : c’est le seul onglet où tu écris).');
  } else faits.push('• Onglet ' + CD_ONGLETS.commandes + ' : il existait déjà, pas touché.');
  // 2. Les règles par type : deux cases à cocher à droite de la liste des types (posées une seule fois)
  if (!plTexte_(re.getRange(SR_R.ligTitres, CD_R.colPortes).getValue())) {
    re.getRange(SR_R.ligTitres, CD_R.colPortes, 1, 2).setValues([['Commande de portes', 'Commande de vitrage']]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
    const zone = re.getRange(SR_R.lig1, CD_R.colPortes, SR_R.max, 2), types = re.getRange(SR_R.lig1, SR_R.colType, SR_R.max, 1).getValues();
    let n = 0;
    zone.insertCheckboxes();
    zone.setValues(types.map(t => { const d = CD_REGLES_DEFAUT[plNorm_(t[0])]; if (d) n++; return d ? d.slice() : [false, false]; }));
    try { re.setColumnWidth(CD_R.colPortes, 160); re.setColumnWidth(CD_R.colVitrage, 160); } catch (err) {}
    faits.push('✅ ' + SR_ONGLETS.reglages + ' : deux colonnes de cases à cocher (commande de portes, de vitrage), ' + n + ' type(s) cochés au départ. À relire.');
  } else faits.push('• ' + SR_ONGLETS.reglages + ' : les cases des commandes existaient déjà, pas touchées.');
  // 3. Les trois onglets de listes : CDE EN ATTENTE juste avant COMMANDES, les deux autres après
  cdListes_().forEach(o => {
    if (ss.getSheetByName(o.onglet)) { faits.push('• Onglet ' + o.onglet + ' : il existait déjà, pas touché.'); return; }
    const place = ss.getSheets().map(x => x.getName()).indexOf(CD_ONGLETS.commandes);
    cdgCreerListes_(ss, o, o.onglet === CD_ONGLETS.attente && place > -1 ? place : ss.getSheets().length);
    faits.push('✅ Onglet ' + o.onglet + ' créé (' + o.quoi + ' ; des formules : rien à y écrire).');
  });
  // 4. Dans SÉRIES : « ⚠ » en rouge dans les deux cases de commande (une seule fois)
  try {
    const regles = se.getConditionalFormatRules();
    if (!regles.some(r => cdgFormuleRegle_(r).indexOf(CD_ALERTE) > -1)) {
      const zone = se.getRange(2, SR_C.cdePortes, Math.max(1, se.getMaxRows() - 1), 2);
      se.setConditionalFormatRules(regles.concat([SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=LEFT(' + col(SR_C.cdePortes) + '2)="' + CD_ALERTE + '"')
        .setFontColor(PL_ROUGE).setBold(true).setRanges([zone]).build()]));
    }
  } catch (err) { faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : la couleur du « ⚠ » n’a pas pu être posée (' + err.message + ').'); }
  // 5. Les semaines déjà créées, puis un premier calcul
  let posees = 0;
  ss.getSheets().forEach(sh => { try { if (cdgPoserSemaine_(ss, sh)) posees++; } catch (err) { console.error('cdgInstaller_, semaine :', err && err.message); } });
  if (posees) faits.push('✅ « Cde portes » et « Cde vitrage » posées à droite de ' + posees + ' semaine(s).');
  const r = cdgCalculer_(ss, aujourdhui);
  if (r) faits.push('• Premier calcul fait : à commander — ' + cdResume_(r.aCommander) + '.');
  return faits;
}
// « portes : H-0016, H-0017 ; vitrages : aucune »
function cdResume_(aCommander) {
  const liste = l => (l && l.length ? l.slice(0, 15).join(', ') + (l.length > 15 ? '… (' + l.length + ')' : '') : 'aucune');
  return 'portes : ' + liste(aCommander[CD_OBJETS.portes]) + ' ; vitrages : ' + liste(aCommander[CD_OBJETS.vitrage]);
}
// Vérifier l'atelier, côté commandes : refait le calcul, masque les lignes anciennes, repose une formule effacée ou cassée,
// compare ce que CDE EN ATTENTE affiche à son propre calcul, et dit ce qui est à regarder. Rend null si rien n'est installé.
function cdgVerifier_(ss, aujourdhui) {
  if (!cdgOnglet_(ss)) {
    const restes = [CD_ONGLETS.commandes, CD_ONGLETS.attente, CD_ONGLETS.recevoir, CD_ONGLETS.recues].filter(n => ss.getSheetByName(n));
    return restes.length ? { ecrites: 0, masquees: 0, resume: '', remarques: ['Onglet ' + CD_ONGLETS.commandes + ' introuvable (ou sa ligne de titres a été changée) : les commandes d’atelier ne sont plus calculées. '
      + 'Menu Planning Loué → Installer les commandes d’atelier.'] } : null;
  }
  let posees = 0;
  ss.getSheets().forEach(sh => { try { if (cdgPoserSemaine_(ss, sh)) posees++; } catch (err) { console.error('cdgVerifier_, semaine :', err && err.message); } });
  const r = cdgCalculer_(ss, aujourdhui, { masquer: true });
  if (!r) return null;
  const remarques = r.remarques.slice(), normal = t => String(t).replace(/[;,]/g, ';');
  if (r.bilan.retard.length) remarques.push(r.bilan.retard.length + ' commande(s) en retard : ' + r.bilan.retard.slice(0, 10).join(', ') + '.');
  if (r.bilan.arc.length) remarques.push(r.bilan.arc.length + ' commande(s) sans ARC depuis ' + CD_ARC_JOURS + ' jours : ' + r.bilan.arc.slice(0, 10).join(', ') + '.');
  if (r.bilan.semaine.length) remarques.push('COMMANDES : semaine de livraison à vérifier (' + r.bilan.semaine.slice(0, 10).join(', ') + '). Écris-la en entier, par exemple 2027-S02.');
  cdListes_().forEach(o => {
    const sh = ss.getSheetByName(o.onglet);
    if (!sh) { remarques.push('Onglet ' + o.onglet + ' introuvable : menu Planning Loué → Installer les commandes d’atelier (le recrée, sans rien toucher d’autre).'); return; }
    o.listes.forEach(l => {
      const c = sh.getRange(CD_L.ligFormule, l.col);
      if (normal(c.getFormula()) !== normal(l.formule)) {
        srgFormule_(c, l.formule);
        remarques.push('Onglet ' + o.onglet + ' : une formule avait été effacée ou cassée ; elle est remise (ne rien écrire dans cet onglet).');
      }
      if (!l.objet) return;
      // Ce que la liste affiche, comparé au calcul du programme : une formule que Google calculerait mal ne passe pas inaperçue
      const n = Math.max(1, sh.getLastRow() - CD_L.ligFormule + 1), vues = sh.getRange(CD_L.ligFormule, l.col, n, 1).getDisplayValues().map(x => plTexte_(x[0])).filter(Boolean);
      const voulues = r.aCommander[l.objet].slice().sort(), nom = o.onglet + ' (' + l.objet.toLowerCase() + ')';
      if (vues.length && vues[0].charAt(0) === '=') return;                 // formule pas encore calculée
      if (vues.length && vues[0].charAt(0) === '#') remarques.push(nom + ' : la formule affiche une erreur (' + vues[0].slice(0, 12) + '). D’après le calcul, à commander : ' + (voulues.join(', ') || 'aucune') + '.');
      else if (vues.filter(v => v !== '(aucune)').sort().join('|') !== voulues.join('|')) remarques.push(nom + ' n’affiche pas la même liste que le calcul. D’après le calcul, à commander : ' + (voulues.join(', ') || 'aucune') + '.');
    });
  });
  return { ecrites: r.ecrites, masquees: r.masquees, posees: posees, remarques: remarques, resume: 'Commandes : ' + r.bilan.nb + ' ligne(s), ' + r.ecrites + ' cellule(s) mise(s) à jour, ' + r.masquees
    + ' ligne(s) ancienne(s) masquée(s). À commander — ' + cdResume_(r.aCommander) + '.' };
}

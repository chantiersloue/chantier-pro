// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — LA PRÉVISION DE CHARGE DE L'ATELIER (lot 17)
//
// Une AIDE pour étaler le planning, pas un juge : rien n'est bloqué, rien n'est mis en rouge. Ce sont Franck et le chef
// d'atelier qui placent les jours ; le programme compte.
//   - pour chaque série (onglet SÉRIES, colonnes 19 à 24) : des heures prévues et un nombre de jours. Deux façons de calculer,
//     au choix par série (colonne « Calcul des heures ») :
//       « fiche »   : les heures prévues de la fiche de fabrication (colonne 19) ;
//       « forfait » : le nombre d'huisseries de chaque ÉPAISSEUR (Pd, lue sur la fiche de fab : « 8x75 + 4x98 ») × le temps
//                     moyen d'une huisserie de cette épaisseur ; les châssis à part (« 2 ch ») ;
//       vide        : la fiche si elle a des heures, sinon le forfait ;
//   - à droite de chaque semaine, la zone « CHARGE DE L'ATELIER » : pour chaque gars et pour l'atelier, ce qui est prévu,
//     comparé aux jours disponibles (les absences écrites dans le planning sont retirées).
// Il n'y a PAS de temps fixe par série (décision de Franck du 09/12/2026) : seulement un temps moyen par huisserie, selon son
// épaisseur, par tranches réglables. Les réglages (heures par jour, tranches et leurs heures, ligne « châssis ») sont dans
// l'onglet RÉGLAGES ATELIER. Aucun temps n'est écrit dans ce fichier (le dépôt est public) : tant qu'une tranche n'a pas ses
// heures, elle ne calcule rien (une case reste vide plutôt qu'inventée).
// Les fonctions « pv…_ » sont des règles (aucun service de Google) ; les fonctions « pvg…_ » touchent au Sheet.
// ═══════════════════════════════════════════════════════════════════════════════
const PV_VERSION = 'Prévision de charge 1.1';
const PV_HEURES_JOUR = 7;                  // valeur de départ, réglable (RÉGLAGES ATELIER)
// Dans RÉGLAGES ATELIER : deux lignes de réglage sous celle des commandes (colonnes 13 et 14), et la table des temps par
// épaisseur (colonnes 18 et 19 : R et S)
const PV_R = { colReglage: 13, colValeur: 14, ligHeures: 7, ligPoint: 8, ligDestinataires: 9, ligPentecote: 10, colTranche: 18, colHeures: 19, colFin: 19, max: 40 };
const PV_REGLAGE_HEURES = 'Prévision de charge : heures de travail par jour';
const PV_REGLAGE_POINT = 'Point atelier du lundi (mail à 7 h) : oui ou non';
// Décision de Franck du 09/12/2026 : ceux qui reçoivent le point du lundi sont un réglage du Sheet (comme « Adresses de la
// direction » dans l'appli), plus une propriété du programme. Aucune adresse n'est écrite dans le code.
const PV_REGLAGE_PENTECOTE = 'Lundi de Pentecôte travaillé : oui ou non';      // « Placer une série » : non = sauté comme un férié
const PV_REGLAGE_DESTINATAIRES = 'Point atelier du lundi : adresses qui le reçoivent (séparées par des virgules)';
const PV_DESTINATAIRES_MAX = 5;
const PV_FORFAITS_TITRES = ['Épaisseur de l’huisserie (Pd) : jusqu’à … mm', 'Heures par huisserie'];
// Les tranches proposées (les bornes seulement), la ligne du reste et la ligne « vitrage » — SANS heures : c'est Franck qui donne ses temps.
// « vitrage » = les heures PAR VITRAGE d'un châssis ou d'une porte vitrée (règle de Loué, Franck, 09/12/2026 : heures = quantité ×
// vitrages × cette valeur ; elles s'ajoutent à celles des huisseries de la même série). L'ancien nom de la ligne, « châssis », est encore lu.
const PV_AU_DELA = 'et plus', PV_VITRAGE = 'vitrage', PV_OCULUS = 'oculus';
const PV_FORFAITS_DEFAUT = [['75', ''], ['98', ''], ['128', ''], [PV_AU_DELA, ''], [PV_VITRAGE, ''], [PV_OCULUS, '']];
const PV_MODES = { fiche: 'fiche', forfait: 'forfait' };
const PV_CHARGE_TITRES = ['Gars', 'Prévu (h)', 'Prévu (j)', 'Disponible (j)', 'Reste (j)'];
const PV_ANCIENNES_MAX = 8;                // semaines plus anciennes relues, au plus (séries commencées depuis longtemps)

// ══════════════════════════════════════════════════════════
// LES RÈGLES (aucun service de Google)
// ══════════════════════════════════════════════════════════
function pvDixieme_(n) { return Math.round(n * 10) / 10; }
function pvCentieme_(n) { return Math.round(n * 100) / 100; }
function pvFr_(n) { return String(n).replace('.', ','); }
// Un nombre lu dans une case : 7, « 7,5 », « 7.5 h » → le nombre ; une case vide ou illisible → null
function pvNombre_(v) {
  if (typeof v === 'number') return isFinite(v) && v >= 0 ? v : null;
  const t = plTexte_(v).replace(/\s*(h|heures?)\.?$/i, '').replace(',', '.');
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null;
}
// Les temps par épaisseur. lignes = [tranche, heures par huisserie] : la tranche est une borne en mm (« 75 » : jusqu'à 75 mm compris),
// « et plus » (tout ce qui dépasse la dernière borne) ou « châssis ».
// Rend { tranches: [{ max, heures (nombre ou null) }] par borne croissante, auDela: { heures } ou null, chassis: { heures } ou null, problemes }.
// Une borne écrite deux fois : la première ligne sert.
function pvForfaits_(lignes) {
  const tranches = [], problemes = [];
  let auDela = null, vitrage = null, oculus = null;
  (lignes || []).forEach(l => {
    const brut = plTexte_(l[0]), heures = plTexte_(l[1]);
    if (!brut && !heures) return;
    const cle = plNorm_(brut).replace(/\s*mm$/, ''), h = pvNombre_(l[1]), max = pvNombre_(cle);
    const nom = max !== null ? 'jusqu’à ' + pvFr_(max) : brut.slice(0, 20);
    if (heures && (h === null || h <= 0)) problemes.push('temps par épaisseur : les heures de la ligne « ' + nom + ' » ne sont pas lisibles (« ' + heures.slice(0, 12) + ' »)');
    const f = { heures: h !== null && h > 0 ? h : null };
    if (/^(et plus|au-dela|au dela|plus|\+)$/.test(cle)) { if (auDela) problemes.push('temps par épaisseur : la ligne « ' + PV_AU_DELA + ' » est écrite deux fois (seule la première sert)'); else auDela = f; }
    // (relecture du 09/12) une ancienne ligne « châssis » (heures PAR CHÂSSIS) n'est jamais lue comme des heures par vitrage
    else if (/^(chassis|ch)$/.test(cle)) problemes.push('temps par épaisseur : la ligne « ' + brut.slice(0, 20) + ' » n’est plus lue : les châssis et les portes vitrées se comptent par vitrage, sur une ligne « ' + PV_VITRAGE + ' »');
    else if (/^(vitrages?|par vitrage|heures par vitrage)$/.test(cle)) { if (vitrage) problemes.push('temps par épaisseur : la ligne « ' + PV_VITRAGE + ' » est écrite deux fois (seule la première sert)'); else vitrage = f; }
    else if (/^(oculus|par oculus|heures par oculus)$/.test(cle)) { if (oculus) problemes.push('temps par épaisseur : la ligne « ' + PV_OCULUS + ' » est écrite deux fois (seule la première sert)'); else oculus = f; }
    else if (max !== null && max > 0) {
      if (tranches.some(x => x.max === max)) problemes.push('temps par épaisseur : la tranche « ' + nom + ' » est écrite deux fois (seule la première sert)');
      else tranches.push({ max: max, heures: f.heures });
    } else problemes.push('temps par épaisseur : la ligne « ' + brut.slice(0, 20) + ' » n’est pas lisible (une épaisseur en mm, « ' + PV_AU_DELA + ' », « ' + PV_VITRAGE + ' » ou « ' + PV_OCULUS + ' »)');
  });
  tranches.sort((a, b) => a.max - b.max);
  return { tranches: tranches, auDela: auDela, vitrage: vitrage, oculus: oculus, problemes: problemes };
}
// Les quantités d'une série, écrites par l'appli d'après la fiche de fab (ou tapées) : « 8x75 + 4x98 + 2 ch » = 8 huisseries de
// 75 mm, 4 de 98 mm, 2 châssis. Aussi « 8 x 75 », « 8×75 », « 2 châssis » ; « 3x? » = 3 huisseries dont l'épaisseur manque.
// Rend { morceaux: [{ quantite, epaisseur (nombre ; null : inconnue), chassis }], illisible: le premier morceau non lu, ou '' }.
function pvQuantites_(texte) {
  const morceaux = [];
  let illisible = '';
  String(texte === null || texte === undefined ? '' : texte).split(/\+|;|\n|\s+et\s+/i).map(plTexte_).filter(Boolean).forEach(m => {
    const nombre = v => Number(String(v).replace(',', '.'));
    let x = /^(\d+)\s*(?:ch|ch[aâ]ssis)\.?$/i.exec(m);
    if (x && nombre(x[1]) > 0) { morceaux.push({ quantite: nombre(x[1]), epaisseur: null, chassis: true }); return; }
    x = /^(\d+)\s*[x×*]\s*(\d+(?:[.,]\d+)?|\?)\s*(?:mm)?$/i.exec(m);
    if (x && nombre(x[1]) > 0 && (x[2] === '?' || nombre(x[2]) > 0)) { morceaux.push({ quantite: nombre(x[1]), epaisseur: x[2] === '?' ? null : nombre(x[2]), chassis: false }); return; }
    // « 6v », « 6 vitrages » : 6 vitrages en tout (châssis et portes vitrées) ; « ?v » : le nombre de vitrages manque
    x = /^(\d+|\?)\s*(?:v|vitrages?)\.?$/i.exec(m);
    if (x && (x[1] === '?' || nombre(x[1]) > 0)) { morceaux.push({ quantite: x[1] === '?' ? null : nombre(x[1]), epaisseur: null, chassis: false, vitrages: true }); return; }
    // « 2o », « 2 oculus » : 2 oculus en tout (portes à oculus) ; « ?o » : le nombre d'oculus manque
    x = /^(\d+|\?)\s*(?:o|oculus)\.?$/i.exec(m);
    if (x && (x[1] === '?' || nombre(x[1]) > 0)) { morceaux.push({ quantite: x[1] === '?' ? null : nombre(x[1]), epaisseur: null, chassis: false, oculus: true }); return; }
    x = /^(\d+)$/.exec(m);
    if (x && nombre(x[1]) > 0) { morceaux.push({ quantite: nombre(x[1]), epaisseur: null, chassis: false }); return; }   // « 12 » : l'épaisseur manque
    illisible = illisible || m;
  });
  return { morceaux: morceaux, illisible: illisible };
}
// La tranche d'une épaisseur : la première dont la borne est au moins l'épaisseur ; au-delà de la dernière borne, la ligne « et plus »
function pvTranche_(epaisseur, forfaits) {
  const t = forfaits.tranches.filter(x => epaisseur <= x.max)[0];
  if (t) return { heures: t.heures, nom: 'jusqu’à ' + pvFr_(t.max) + ' mm' };
  return forfaits.auDela ? { heures: forfaits.auDela.heures, nom: PV_AU_DELA } : null;
}
// LES HEURES PRÉVUES D'UNE SÉRIE. s = { heuresFiche, quantites, calcul } (tels que lus dans SÉRIES).
// Rend { heures: nombre ou null, source: 'fiche' | 'forfait' | '', pourquoi: la raison quand rien n'est calculable }.
// Jamais de chiffre inventé ni de somme partielle : une épaisseur qui manque, une tranche sans heures → null, et la raison.
function pvHeures_(s, forfaits) {
  const mode = plNorm_(s.calcul), fiche = pvNombre_(s.heuresFiche), aFiche = plTexte_(s.heuresFiche) !== '', aQuantites = plTexte_(s.quantites) !== '';
  const rien = pourquoi => ({ heures: null, source: '', pourquoi: pourquoi });
  const parFiche = () => (fiche !== null && fiche > 0 ? { heures: fiche, source: PV_MODES.fiche, pourquoi: '' }
    : rien(aFiche ? 'heures de la fiche illisibles' : 'pas d’heures sur la fiche'));
  const parForfait = () => {
    if (!aQuantites) return rien('pas de quantité');
    const q = pvQuantites_(s.quantites);
    if (q.illisible || !q.morceaux.length) return rien('quantité « ' + (q.illisible || plTexte_(s.quantites)).slice(0, 20) + ' » illisible (attendu : « 8x75 + 4x98 »)');
    let total = 0, pourquoi = '';
    q.morceaux.forEach(m => {
      if (m.vitrages) {
        if (m.quantite === null) pourquoi = pourquoi || 'nombre de vitrages manquant (châssis ou porte vitrée) : attendu « 6v »';
        else if (!forfaits.vitrage) pourquoi = pourquoi || 'pas de ligne « ' + PV_VITRAGE + ' » dans les temps par épaisseur';
        else if (forfaits.vitrage.heures === null) pourquoi = pourquoi || 'la ligne « ' + PV_VITRAGE + ' » n’a pas encore ses heures';
        else total += m.quantite * forfaits.vitrage.heures;
        return;
      }
      if (m.oculus) {
        if (m.quantite === null) pourquoi = pourquoi || 'nombre d’oculus manquant (porte à oculus) : attendu « 2o »';
        else if (!forfaits.oculus) pourquoi = pourquoi || 'pas de ligne « ' + PV_OCULUS + ' » dans les temps par épaisseur';
        else if (forfaits.oculus.heures === null) pourquoi = pourquoi || 'la ligne « ' + PV_OCULUS + ' » n’a pas encore ses heures';
        else total += m.quantite * forfaits.oculus.heures;
        return;
      }
      // « 2 ch » (ancienne écriture) : des châssis sans leur nombre de vitrages — jamais de chiffre inventé
      if (m.chassis) { pourquoi = pourquoi || 'nombre de vitrages manquant pour ' + m.quantite + ' châssis (écris le total des vitrages : « 6v »)'; return; }
      if (m.epaisseur === null) { pourquoi = pourquoi || 'épaisseur manquante pour ' + m.quantite + ' huisserie(s) (attendu : « ' + m.quantite + 'x75 »)'; return; }
      const t = pvTranche_(m.epaisseur, forfaits);
      if (!t) pourquoi = pourquoi || 'pas de tranche pour l’épaisseur ' + pvFr_(m.epaisseur) + ' mm';
      else if (t.heures === null) pourquoi = pourquoi || 'la tranche « ' + t.nom + ' » n’a pas encore ses heures';
      else total += m.quantite * t.heures;
    });
    return pourquoi ? rien(pourquoi) : { heures: pvCentieme_(total), source: PV_MODES.forfait, pourquoi: '' };
  };
  if (mode === PV_MODES.fiche) return parFiche();
  if (mode === PV_MODES.forfait) return parForfait();
  const a = parFiche();
  if (a.heures !== null) return a;
  const b = parForfait();
  if (b.heures !== null) return b;
  if (mode) return rien('calcul « ' + plTexte_(s.calcul).slice(0, 15) + ' » inconnu (fiche ou forfait)');
  return rien(aQuantites ? b.pourquoi : (aFiche ? a.pourquoi : ''));
}
// Des heures → des jours, au demi-jour supérieur (16 h à 7 h par jour → 2,5 j)
function pvJours_(heures, heuresJour) { return Math.ceil(heures / heuresJour * 2 - 1e-9) / 2; }
// Ce que contient UNE case de l'atelier : { absence: part de la journée (0 à 1), series: [numéros], autre: vrai s'il y a autre chose }
function pvCase_(valeur, registre) {
  let absence = 0, autre = false;
  const series = [], lignes = plMorceaux_(valeur);
  lignes.forEach((m, i) => {
    const p = plPart_(m);
    if (plEstAbsence_(p.texte)) { absence += p.quarts ? p.quarts / 4 : 1; return; }
    const s = srSerieDe_(m, registre);
    if (s) { if (series.indexOf(s.numero) < 0) series.push(s.numero); return; }
    // (lot 19, critique du plan) Le TITRE d'un bloc — une ligne de texte juste au-dessus d'une ligne de série (« Huisseries »
    // puis « B0012 Huiss. 901 », ce que donne la frappe « hui b12 ») — n'est pas un autre travail : la journée est celle de la série.
    // Un chantier (une ligne qui commence par un chiffre) reste, lui, un autre travail.
    // Un texte qui porte une part de journée (« ½ rangement ») reste un autre travail.
    if (!p.quarts && !/^\d/.test(plTexte_(m)) && lignes[i + 1] !== undefined && srSerieDe_(lignes[i + 1], registre)) return;
    autre = true;
  });
  return { absence: Math.min(1, absence), series: series, autre: autre };
}
// LA CHARGE. semaines = [{ lundi, atelier: [{ nom, jours[5] }] }] : toutes les semaines où les séries sont placées ;
// heuresDe = { 'B0012': heures prévues (nombre) ou null } ; registre = { numéro: série } ; heuresJour.
// Règles :
//   - la journée d'un gars, moins son absence, est partagée à parts égales entre ce qui est écrit dans sa case
//     (chaque série, et « autre chose » s'il y en a) ;
//   - les heures d'une série sont réparties sur toutes ses parts de case, au prorata ;
//   - une série sans heures prévues, ou autre chose qu'une série, compte pour le temps de sa part de journée.
// Rend { poids: { numéro: jours placés }, parSemaine: { lundi: { gars: [{ nom, heures, jours, dispo, reste }], total: {…, sansHeures } } } }.
function pvCharge_(semaines, heuresDe, registre, heuresJour) {
  const poids = {}, parSemaine = {};
  const lues = (semaines || []).map(s => ({ lundi: s.lundi, gars: (s.atelier || []).map(g => ({ nom: plTexte_(g.nom), cases: (g.jours || []).map(v => pvCase_(v, registre)) })) }));
  lues.forEach(s => s.gars.forEach(g => g.cases.forEach(c => {
    const n = c.series.length + (c.autre ? 1 : 0);
    c.part = n && c.absence < 1 ? (1 - c.absence) / n : 0;
    c.series.forEach(num => { poids[num] = (poids[num] || 0) + c.part; });
  })));
  lues.forEach(s => {
    const total = { heures: 0, dispo: 0, sansHeures: 0 };
    const gars = s.gars.map(g => {
      let heures = 0, absence = 0;
      g.cases.forEach(c => {
        absence += c.absence;
        if (c.autre) heures += c.part * heuresJour;
        c.series.forEach(num => {
          const h = heuresDe ? heuresDe[num] : null;
          if (typeof h === 'number' && h > 0 && poids[num] > 0) heures += h * c.part / poids[num];
          else { heures += c.part * heuresJour; total.sansHeures += c.part; }
        });
      });
      const dispo = PL_JOURS.length - absence;
      total.heures += heures; total.dispo += dispo;
      return { nom: g.nom, heures: pvDixieme_(heures), jours: pvDixieme_(heures / heuresJour), dispo: pvCentieme_(dispo), reste: pvDixieme_(dispo - heures / heuresJour) };
    });
    parSemaine[s.lundi] = { gars: gars, total: { heures: pvDixieme_(total.heures), jours: pvDixieme_(total.heures / heuresJour), dispo: pvCentieme_(total.dispo),
      reste: pvDixieme_(total.dispo - total.heures / heuresJour), sansHeures: pvCentieme_(total.sansHeures) } };
  });
  Object.keys(poids).forEach(k => { poids[k] = pvCentieme_(poids[k]); });
  return { poids: poids, parSemaine: parSemaine };
}
// Ce qui reste à placer pour une semaine (« 2026-S48 ») : les séries « à planifier » souhaitées pour cette semaine ou avant.
// series = [{ numero, etat, semaine, heures (nombre ou null) }] → { nb, heures, sans (séries sans heures prévues) }
function pvAPlanifier_(series, code, heuresJour) {
  const r = { nb: 0, heures: 0, sans: 0, partielles: [] };
  const aPlanifier = plNorm_(SR_ETATS.aPlanifier), placees = [plNorm_(SR_ETATS.planifiee), plNorm_(SR_ETATS.enCours)];
  (series || []).forEach(s => {
    if (!s.numero || !plTexte_(s.semaine) || plTexte_(s.semaine) > code) return;
    const etat = plNorm_(s.etat);
    if (etat === aPlanifier) { r.nb++; if (typeof s.heures === 'number') r.heures += s.heures; else r.sans++; return; }
    // (Franck, 09/12/2026) une série placée EN PARTIE reste « à planifier » pour son reste, jusqu'à ce qu'elle soit placée en entier
    if (placees.indexOf(etat) > -1 && typeof s.reste === 'number' && s.reste > 0.01) {
      r.nb++; r.heures += s.reste * (heuresJour || PV_HEURES_JOUR); r.partielles.push({ numero: s.numero, reste: s.reste });
    }
  });
  r.heures = pvDixieme_(r.heures);
  return r;
}
// Le tableau écrit à droite d'une semaine (5 colonnes). charge = pvCharge_(…).parSemaine[lundi] ; aPlanifier = pvAPlanifier_(…).
function pvBloc_(charge, aPlanifier, heuresJour) {
  const b = [['CHARGE DE L’ATELIER — prévision (journée de ' + pvFr_(heuresJour) + ' h). Une aide pour étaler : rien n’est bloqué.', '', '', '', ''], PV_CHARGE_TITRES.slice()];
  charge.gars.forEach(g => b.push([g.nom, g.heures, g.jours, g.dispo, g.reste]));
  b.push(['Atelier (total)', charge.total.heures, charge.total.jours, charge.total.dispo, charge.total.reste]);
  b.push(['', '', '', '', '']);
  b.push(['À planifier (souhaitées pour cette semaine ou avant) : ' + aPlanifier.nb + ' série(s)', aPlanifier.heures, aPlanifier.heures ? pvJours_(aPlanifier.heures, heuresJour) : 0, '', '']);
  if (aPlanifier.sans) b.push(['… dont ' + aPlanifier.sans + ' sans heures prévues (pas comptées)', '', '', '', '']);
  // lot 19 : une série placée en partie reste « à planifier » pour son reste (compté ci-dessus) ; le détail est ici
  const partielles = aPlanifier.partielles || [];
  if (partielles.length) b.push(['… dont ' + partielles.length + ' placée(s) en partie : ' + partielles.slice(0, 8).map(x => x.numero + ' reste ' + pvFr_(x.reste) + ' j').join(' ; ')
    + (partielles.length > 8 ? ' ; …' : ''), '', '', '', '']);
  if (charge.total.sansHeures) b.push([pvFr_(charge.total.sansHeures) + ' jour(s) placé(s) pour des séries sans heures prévues : comptés une journée entière', '', '', '', '']);
  return b;
}
// Deux valeurs de cellule sont-elles les mêmes ? (un nombre relu de Google peut différer d'un cheveu)
function pvMeme_(a, b) {
  const na = typeof a === 'number', nb = typeof b === 'number';
  if (na && nb) return Math.abs(a - b) < 0.005;
  if (na !== nb) return false;
  return plTexte_(a) === plTexte_(b);
}

// ══════════════════════════════════════════════════════════
// LES GESTES SUR LE SHEET
// ══════════════════════════════════════════════════════════
// Les réglages lus dans RÉGLAGES ATELIER : { heuresJour, point (le point du lundi est-il allumé), forfaits, problemes }.
// Sans l'onglet, ou avant l'installation : 7 h par jour, aucun forfait, point éteint.
function pvgReglages_(ss) {
  const r = { heuresJour: PV_HEURES_JOUR, point: false, destinataires: pvAdresses_(''), pentecoteTravaille: false, forfaits: pvForfaits_([]), problemes: [] };
  const sh = ss.getSheetByName(SR_ONGLETS.reglages);
  if (!sh || sh.getLastRow() < SR_R.lig1 || sh.getMaxColumns() < PV_R.colFin) return r;
  const nb = Math.min(PV_R.max, sh.getLastRow() - SR_R.lig1 + 1);
  const v = sh.getRange(SR_R.lig1, PV_R.colReglage, nb, PV_R.colFin - PV_R.colReglage + 1).getValues();
  const reglage = lig => (v[lig - SR_R.lig1] || [])[PV_R.colValeur - PV_R.colReglage];
  const h = pvNombre_(reglage(PV_R.ligHeures));
  if (h !== null && h >= 1 && h <= 12) r.heuresJour = h;
  else if (plTexte_(reglage(PV_R.ligHeures))) r.problemes.push('RÉGLAGES ATELIER : « heures de travail par jour » n’est pas lisible (' + plTexte_(reglage(PV_R.ligHeures)).slice(0, 12) + ') : ' + PV_HEURES_JOUR + ' h sont comptées.');
  r.point = pvOui_(reglage(PV_R.ligPoint));
  r.destinataires = pvAdresses_(reglage(PV_R.ligDestinataires));
  r.pentecoteTravaille = pvOui_(reglage(PV_R.ligPentecote));
  r.forfaits = pvForfaits_(v.map(l => [l[PV_R.colTranche - PV_R.colReglage], l[PV_R.colHeures - PV_R.colReglage]]));
  r.forfaits.problemes.forEach(p => r.problemes.push('RÉGLAGES ATELIER, ' + p + '.'));
  return r;
}
// Les adresses d'une case : { adresses (bien formées, sans doublon, 5 au plus), refusees (le nombre de morceaux illisibles ou en trop) }
function pvAdresses_(v) {
  const vues = {}, adresses = [];
  let refusees = 0;
  String(v === null || v === undefined ? '' : v).split(/[,;\n]+/).map(x => x.trim()).filter(Boolean).forEach(x => {
    if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(x)) { refusees++; return; }
    const cle = x.toLowerCase();
    if (vues[cle]) return;
    vues[cle] = true;
    if (adresses.length >= PV_DESTINATAIRES_MAX) { refusees++; return; }
    adresses.push(x);
  });
  return { adresses: adresses, refusees: refusees };
}
function pvOui_(v) { return v === true || /^(true|vrai|oui|o|x|1)$/i.test(plTexte_(v)); }
// Le calcul de la prévision, lancé APRÈS le calcul des états (il ne peut pas l'empêcher : srgCalculer_ le protège).
// reg = srgRegistre_ ; lues = srgSemaines_ ; placements = srPlacements_ ; ecrituresEtats = ce que le calcul des états vient d'écrire.
// Écrit dans SÉRIES les colonnes « Heures », « Jours », « Jours placés » (seulement les cellules qui changent) et, à droite
// de chaque semaine relue, la zone de charge (seulement si elle change). Rend { ecrites, zones, remarques }.
function pvgCalculer_(ss, reg, lues, placements, ecrituresEtats) {
  const regl = pvgReglages_(ss), hpj = regl.heuresJour, remarques = regl.problemes.slice();
  const lignes = reg.lignes.map(r => r.slice());
  (ecrituresEtats || []).forEach(e => { if (!e.date && lignes[e.ligne - 2]) lignes[e.ligne - 2][e.col - 1] = e.valeur; });
  const cel = (r, c) => r[c - 1];
  const heuresDe = {}, series = [], voulues = [], anciennes = {}, finies = [];
  lignes.forEach((r, i) => {
    const etat = plNorm_(cel(r, SR_C.etat)), lu = srLireNumero_(cel(r, SR_C.numero)), numero = lu && !lu.reste ? lu.numero : '';
    const finie = etat === plNorm_(SR_ETATS.faite) || etat === plNorm_(SR_ETATS.annulee);
    if (!r.some(x => plTexte_(x) !== '')) return;
    if (finie) {      // une série faite ou annulée garde ce qui est écrit ; ses heures servent encore si elle est placée cette semaine
      const h = pvNombre_(cel(r, SR_P.heures));
      if (numero && heuresDe[numero] === undefined) heuresDe[numero] = h !== null && h > 0 ? h : null;
      finies.push(i + 2);
      return;
    }
    const p = pvHeures_({ heuresFiche: cel(r, SR_P.heuresFiche), quantites: cel(r, SR_P.quantites), calcul: cel(r, SR_P.calcul), type: cel(r, SR_C.type) }, regl.forfaits);
    const heures = p.heures === null ? null : pvDixieme_(p.heures);
    if (numero && heuresDe[numero] === undefined) heuresDe[numero] = heures;
    const serie = { numero: numero, etat: cel(r, SR_C.etat), semaine: cel(r, SR_C.semaine), heures: heures, places: 0, reste: null };
    series.push(serie);
    voulues.push({ ligne: i + 2, numero: numero, serie: serie, pourquoi: heures === null ? p.pourquoi : '', heures: heures === null ? (p.pourquoi ? '? ' + p.pourquoi : '') : heures, jours: heures === null ? '' : pvJours_(heures, hpj) });
    // une série placée dans les semaines relues, commencée plus tôt : ses semaines plus anciennes comptent dans la répartition
    if (numero && placements && placements[numero]) srCodes_(cel(r, SR_C.semaines)).forEach(c => { if (c < lues.premiere) anciennes[c] = true; });
  });
  const vieilles = Object.keys(anciennes).sort().slice(-PV_ANCIENNES_MAX).map(code => {
    const sh = ss.getSheetByName(code), nb = sh ? sh.getLastRow() : 0;
    return nb >= PL_S.lig1 ? plLireSemaine_(sh.getRange(1, 1, nb, PL_S.nbCol).getValues()) : null;
  }).filter(Boolean);
  const charge = pvCharge_(vieilles.concat(lues.semaines), heuresDe, reg.parNumero, hpj);
  // 1. SÉRIES : heures, jours, jours placés
  //    Écrites EN UN SEUL BLOC (les trois colonnes, toutes les lignes) dès qu'une cellule change : un changement de forfait peut
  //    toucher tout le registre, et une écriture case par case ne tiendrait pas dans le temps d'une frappe.
  // La colonne « Reste à placer » n'est écrite que si elle porte SON titre (posé par l'installation) : une colonne que Franck
  // aurait ajoutée lui-même à cet endroit n'est jamais écrasée.
  let avecReste = false;
  try { avecReste = reg.sh.getMaxColumns() >= SR_P.nb && plTexte_(reg.sh.getRange(1, SR_P.reste).getValue()) === SR_P_TITRES[SR_P.reste - SR_P.heuresFiche]; } catch (err) { avecReste = false; }
  const largeur = avecReste ? 4 : 3;
  const bloc = reg.lignes.map(r => [cel(r, SR_P.heures), cel(r, SR_P.jours), cel(r, SR_P.places), cel(r, SR_P.reste)].slice(0, largeur));
  let ecrites = 0;
  voulues.forEach(x => {
    const places = x.numero && charge.poids[x.numero] ? charge.poids[x.numero] : '';
    // lot 19 : le reste à placer = jours prévus − jours placés, jamais sous zéro ; vide si la série n'a pas de jours prévus
    const reste = x.jours === '' ? '' : Math.max(0, pvCentieme_(x.jours - (places === '' ? 0 : places)));
    x.serie.places = places === '' ? 0 : places; x.serie.reste = reste === '' || places === '' ? null : reste;      // « placée en partie » : au moins une case, et un reste
    [x.heures, x.jours, places, reste].slice(0, largeur).forEach((v, k) => { if (!pvMeme_(bloc[x.ligne - 2][k], v)) { bloc[x.ligne - 2][k] = v; ecrites++; } });
  });
  const sansHeures = voulues.filter(x => x.numero && x.pourquoi);
  sansHeures.slice(0, 8).forEach(x => remarques.push('Série ' + x.numero + ' : sans heures prévues (' + x.pourquoi + ').'));
  if (sansHeures.length > 8) remarques.push('… et ' + (sansHeures.length - 8) + ' autre(s) série(s) sans heures prévues (onglet ' + SR_ONGLETS.series + ', colonne des heures).');
  // une série faite ou annulée n'a plus de reste à placer (ses heures et ses jours, eux, restent tels qu'ils étaient)
  if (avecReste) finies.forEach(l => { if (bloc[l - 2] && !pvMeme_(bloc[l - 2][3], '')) { bloc[l - 2][3] = ''; ecrites++; } });
  if (ecrites) {
    const n = reg.lignes.length, maintenant = reg.sh.getRange(2, 1, n, SR_C.ref).getValues();
    const meme = (r, i) => plTexte_(maintenant[i][SR_C.numero - 1]) === plTexte_(lignes[i][SR_C.numero - 1]) && plTexte_(maintenant[i][SR_C.ref - 1]) === plTexte_(lignes[i][SR_C.ref - 1]);
    if (!reg.lignes.every(meme)) { ecrites = 0; remarques.push('Le registre a bougé pendant le calcul de la prévision : rien n’a été écrit cette fois, le prochain calcul rattrapera.'); }
    else {
      const manque = SR_P.heures + largeur - 1 - reg.sh.getMaxColumns();
      if (manque > 0) reg.sh.insertColumnsAfter(reg.sh.getMaxColumns(), manque);
      reg.sh.getRange(2, SR_P.heures, n, largeur).setValues(bloc);
    }
  }
  // 2. La zone de charge de chaque semaine relue
  let zones = 0;
  lues.semaines.forEach(s => {
    if (!s.feuille || !charge.parSemaine[s.lundi]) return;
    try { if (pvgEcrireZone_(s.feuille, s.zoneCharge, pvBloc_(charge.parSemaine[s.lundi], pvAPlanifier_(series, plNomOnglet_(s.lundi), hpj), hpj))) zones++; }
    catch (err) { console.error('prévision, zone de ' + plNomOnglet_(s.lundi) + ' :', err && err.message); remarques.push('La charge de la semaine ' + plNomOnglet_(s.lundi) + ' n’a pas pu être écrite (' + String(err && err.message).slice(0, 80) + ').'); }
  });
  return { ecrites: ecrites, zones: zones, remarques: remarques };
}
// Écrire la zone de charge d'un onglet de semaine, SEULEMENT si elle change. ancienne = ce qui y était (lu avec la semaine),
// ou null si l'onglet n'a pas encore ces colonnes. Rend true si quelque chose a été écrit.
function pvgEcrireZone_(sh, ancienne, bloc) {
  const col = SR_S.colCharge, nbCol = SR_S.nbCharge, vide = l => !l || l.every(x => plTexte_(x) === '');
  let avant = (ancienne || []).map(l => l.slice(0, nbCol));
  while (avant.length && vide(avant[avant.length - 1])) avant.pop();
  const neuf = bloc.map(l => l.slice());
  while (neuf.length < avant.length) neuf.push(['', '', '', '', '']);
  const pareil = avant.length === neuf.length && neuf.every((l, i) => l.every((x, k) => pvMeme_(x, avant[i][k])));
  if (pareil) return false;
  const manque = col + nbCol - 1 - sh.getMaxColumns();
  if (manque > 0) sh.insertColumnsAfter(sh.getMaxColumns(), manque);
  sh.getRange(SR_S.ligTitre, col, neuf.length, nbCol).setValues(neuf);
  if (!avant.length) {
    try {
      sh.getRange(SR_S.ligTitre, col).setFontWeight('bold');
      sh.getRange(SR_S.ligEntetes, col, 1, nbCol).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
      sh.setColumnWidth(col, 190); sh.setColumnWidth(col - 1, 30);
      for (let c = col + 1; c < col + nbCol; c++) sh.setColumnWidth(c, 105);
    } catch (err) { console.error('prévision, présentation :', err && err.message); }
  }
  return true;
}
// Installer la prévision (appelée par « Installer les séries d'atelier » ; peut être relancée) : ajoute ce qui manque,
// ne remplace JAMAIS une case déjà remplie. Rend les lignes du bilan.
function pvgInstaller_(ss) {
  const faits = [];
  const se = ss.getSheetByName(SR_ONGLETS.series), re = ss.getSheetByName(SR_ONGLETS.reglages);
  if (se && !plTexte_(se.getRange(1, SR_P.heuresFiche).getValue())) {
    const manque = SR_P.nb - se.getMaxColumns();
    if (manque > 0) se.insertColumnsAfter(se.getMaxColumns(), manque);
    se.getRange(1, SR_P.heuresFiche, 1, SR_P_TITRES.length).setValues([SR_P_TITRES]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE).setWrap(true);
    try {
      const n = Math.max(1, se.getMaxRows() - 1);
      se.getRange(2, SR_P.heuresFiche, n, 1).setNumberFormat('0.##');
      se.getRange(2, SR_P.quantites, n, 2).setNumberFormat('@');
      se.getRange(2, SR_P.heures, n, 4).setNumberFormat('0.##');
      se.getRange(2, SR_P.calcul, n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList([PV_MODES.fiche, PV_MODES.forfait], true).setAllowInvalid(true).build());
      [[SR_P.heuresFiche, 110], [SR_P.quantites, 150], [SR_P.calcul, 110], [SR_P.heures, 110], [SR_P.jours, 100], [SR_P.places, 100], [SR_P.reste, 100]].forEach(x => se.setColumnWidth(x[0], x[1]));
      se.getRange(1, SR_P.heures, se.getMaxRows(), 4).protect().setDescription('Séries : prévision de charge, écrite par le programme').setWarningOnly(true);
    } catch (err) { faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : présentation de la prévision incomplète (' + err.message + ').'); }
    faits.push('✅ Onglet ' + SR_ONGLETS.series + ' : les sept colonnes de la prévision de charge sont ajoutées à droite (heures de la fiche, quantités, calcul ; heures, jours, jours placés, reste à placer).');
  } else if (se) {
    // lot 19 : un onglet installé avant reçoit sa septième colonne (« Reste à placer ») si la place est libre ; rien d'autre n'est touché
    const titreReste = SR_P_TITRES[SR_P.reste - SR_P.heuresFiche], lu = se.getMaxColumns() >= SR_P.nb ? plTexte_(se.getRange(1, SR_P.reste).getValue()) : '';
    if (!lu) {
      const manque = SR_P.nb - se.getMaxColumns();
      if (manque > 0) se.insertColumnsAfter(se.getMaxColumns(), manque);
      se.getRange(1, SR_P.reste).setValue(titreReste).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE).setWrap(true);
      try { se.getRange(2, SR_P.reste, Math.max(1, se.getMaxRows() - 1), 1).setNumberFormat('0.##'); se.setColumnWidth(SR_P.reste, 100); } catch (err) { /* présentation seulement */ }
      faits.push('✅ Onglet ' + SR_ONGLETS.series + ' : la colonne « Reste à placer » est ajoutée à droite de « Jours placés ».');
    } else if (lu !== titreReste) {
      faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : la colonne à droite de « Jours placés » est déjà occupée (« ' + lu.slice(0, 30) + ' ») : le « Reste à placer » n’y est pas écrit. Déplace cette colonne plus à droite, puis relance l’installation.');
    } else faits.push('• Onglet ' + SR_ONGLETS.series + ' : les colonnes de la prévision y sont déjà.');
    // le titre des quantités suit la règle du jour (par Pd et par vitrage), s'il est encore celui du programme
    const tq = plTexte_(se.getRange(1, SR_P.quantites).getValue()), titreQ = SR_P_TITRES[SR_P.quantites - SR_P.heuresFiche];
    if (/^Quantités/.test(tq) && tq !== titreQ) se.getRange(1, SR_P.quantites).setValue(titreQ);
  }
  if (re) {
    const manque = PV_R.colFin - re.getMaxColumns();
    if (manque > 0) re.insertColumnsAfter(re.getMaxColumns(), manque);
    const titre = (lig, c, n, valeurs) => re.getRange(lig, c, 1, n).setValues([valeurs]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
    if (!plTexte_(re.getRange(SR_R.ligTitres, PV_R.colReglage).getValue())) titre(SR_R.ligTitres, PV_R.colReglage, 2, ['Réglage', 'Valeur']);
    const poses = [];
    [[PV_R.ligHeures, PV_REGLAGE_HEURES, PV_HEURES_JOUR], [PV_R.ligPoint, PV_REGLAGE_POINT, 'non'], [PV_R.ligDestinataires, PV_REGLAGE_DESTINATAIRES, ''],
      [PV_R.ligPentecote, PV_REGLAGE_PENTECOTE, 'non']].forEach(x => {
      if (plTexte_(re.getRange(x[0], PV_R.colReglage).getValue())) return;
      re.getRange(x[0], PV_R.colReglage, 1, 2).setValues([[x[1], x[2]]]);
      poses.push('« ' + x[1] + ' »' + (x[2] === '' ? ' (vide)' : ' = ' + x[2]));
    });
    if (poses.length) faits.push('✅ ' + SR_ONGLETS.reglages + ' : ' + poses.length + ' réglage(s) ajouté(s) : ' + poses.join(' ; ') + '.');
    if (!plTexte_(re.getRange(SR_R.ligTitres, PV_R.colTranche).getValue())) {
      titre(SR_R.ligTitres, PV_R.colTranche, PV_FORFAITS_TITRES.length, PV_FORFAITS_TITRES);
      re.getRange(SR_R.lig1, PV_R.colTranche, PV_R.max, 2).setNumberFormat('@');
      re.getRange(SR_R.lig1, PV_R.colTranche, PV_FORFAITS_DEFAUT.length, 2).setValues(PV_FORFAITS_DEFAUT);
      try { [[PV_R.colTranche, 300], [PV_R.colHeures, 160], [PV_R.colReglage, 420]].forEach(x => re.setColumnWidth(x[0], x[1])); } catch (err) {}
      faits.push('✅ ' + SR_ONGLETS.reglages + ' : la table des temps par épaisseur d’huisserie est posée (colonnes R et S) : trois tranches, « ' + PV_AU_DELA + ' », « ' + PV_VITRAGE + ' » et « ' + PV_OCULUS + ' », SANS heures. À toi d’écrire tes temps dans la colonne S (et de changer les tranches si tu veux).');
    } else {
      // une table posée avant les règles « par vitrage » et « par oculus » reçoit ces lignes, sans heures, sur les premières lignes libres
      const table = re.getRange(SR_R.lig1, PV_R.colTranche, PV_R.max, 2).getValues(), ajoutees = [];
      [[PV_VITRAGE, /^(vitrages?|par vitrage|heures par vitrage)$/], [PV_OCULUS, /^(oculus|par oculus|heures par oculus)$/]].forEach(x => {
        if (table.some(l => x[1].test(plNorm_(l[0])))) return;
        let libre = -1;
        table.forEach((l, i) => { if (libre < 0 && !plTexte_(l[0]) && !plTexte_(l[1])) libre = i; });
        if (libre < 0) return;
        re.getRange(SR_R.lig1 + libre, PV_R.colTranche, 1, 2).setValues([[x[0], '']]);
        table[libre] = [x[0], '']; ajoutees.push('« ' + x[0] + ' »');
      });
      if (ajoutees.length) faits.push('✅ ' + SR_ONGLETS.reglages + ' : ligne(s) ' + ajoutees.join(' et ') + ' ajoutée(s) à la table des temps, SANS heures (châssis et portes vitrées : par vitrage ; portes à oculus : par oculus). À toi d’y écrire tes heures.');
      else faits.push('• ' + SR_ONGLETS.reglages + ' : la table des temps par épaisseur y est déjà.');
    }
  }
  return faits;
}

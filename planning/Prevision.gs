// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — LA PRÉVISION DE CHARGE DE L'ATELIER (lot 17)
//
// Une AIDE pour étaler le planning, pas un juge : rien n'est bloqué, rien n'est mis en rouge. Ce sont Franck et le chef
// d'atelier qui placent les jours ; le programme compte.
//   - pour chaque série (onglet SÉRIES, colonnes 19 à 24) : des heures prévues et un nombre de jours. Deux façons de calculer,
//     au choix par série (colonne « Calcul des heures ») :
//       « fiche »   : les heures prévues de la fiche de fabrication (colonne 19) ;
//       « forfait » : des quantités × des temps forfaitaires réglables (« 12 hsn + 4 hlc ») ;
//       vide        : la fiche si elle a des heures, sinon le forfait ;
//   - à droite de chaque semaine, la zone « CHARGE DE L'ATELIER » : pour chaque gars et pour l'atelier, ce qui est prévu,
//     comparé aux jours disponibles (les absences écrites dans le planning sont retirées).
// Les réglages (heures par jour, temps forfaitaires) sont dans l'onglet RÉGLAGES ATELIER. Aucun temps n'est écrit dans ce
// fichier : tant qu'un forfait n'a pas ses heures, il ne calcule rien (une case reste vide plutôt qu'inventée).
// Les fonctions « pv…_ » sont des règles (aucun service de Google) ; les fonctions « pvg…_ » touchent au Sheet.
// ═══════════════════════════════════════════════════════════════════════════════
const PV_VERSION = 'Prévision de charge 1.0';
const PV_HEURES_JOUR = 7;                  // valeur de départ, réglable (RÉGLAGES ATELIER)
// Dans RÉGLAGES ATELIER : deux lignes de réglage sous celle des commandes (colonnes 13 et 14), et la table des forfaits (18 à 21)
const PV_R = { colReglage: 13, colValeur: 14, ligHeures: 7, ligPoint: 8, colCode: 18, colTache: 19, colHeures: 20, colType: 21, max: 40 };
const PV_REGLAGE_HEURES = 'Prévision de charge : heures de travail par jour';
const PV_REGLAGE_POINT = 'Point atelier du lundi (mail à 7 h) : oui ou non';
const PV_FORFAITS_TITRES = ['Code', 'Tâche (temps forfaitaire)', 'Heures par unité', 'Type de série (pour une quantité donnée sans code)'];
// Deux lignes d'exemple, SANS heures : c'est Franck qui donne ses temps
const PV_FORFAITS_DEFAUT = [['hsn', 'Huisserie sapin du Nord', '', 'Huisseries'], ['hlc', 'Huisserie lamellé-collé', '', '']];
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
function pvCode_(t) { return plNorm_(t).replace(/[^a-z0-9]/g, ''); }
// Les temps forfaitaires. lignes = [code, tâche, heures par unité, type de série].
// Rend { liste, parCode: { hsn: { code, tache, heures (nombre ou null), type } }, parType: { huisseries: forfait }, problemes }.
// Un code écrit deux fois : la première ligne sert. Le forfait « d'un type » est celui qui nomme ce type ; si DEUX forfaits
// nomment le même type, une quantité sans code est ambiguë : parType vaut null, et rien n'est calculé (jamais deviné).
function pvForfaits_(lignes) {
  const liste = [], parCode = {}, parType = {}, problemes = [];
  (lignes || []).forEach(l => {
    const brut = plTexte_(l[0]), tache = plTexte_(l[1]), heures = plTexte_(l[2]), type = plTexte_(l[3]);
    if (!brut && !tache && !heures && !type) return;
    const code = pvCode_(brut);
    if (!/^[a-z][a-z0-9]{0,11}$/.test(code)) { problemes.push('temps forfaitaires : le code « ' + brut.slice(0, 20) + ' » n’est pas lisible (des lettres, sans espace : « hsn »)'); return; }
    if (parCode[code]) { problemes.push('temps forfaitaires : le code « ' + code + ' » est écrit deux fois (seule la première ligne sert)'); return; }
    const h = pvNombre_(l[2]);
    if (heures && (h === null || h <= 0)) problemes.push('temps forfaitaires : les heures de « ' + code + ' » ne sont pas lisibles (« ' + heures.slice(0, 12) + ' »)');
    const f = { code: code, tache: tache, heures: h !== null && h > 0 ? h : null, type: type };
    parCode[code] = f;
    liste.push(f);
    if (type) parType[plNorm_(type)] = parType[plNorm_(type)] === undefined ? f : null;
  });
  return { liste: liste, parCode: parCode, parType: parType, problemes: problemes };
}
// Les quantités tapées : « 12 », « 12 hsn + 4 hlc », « 12hsn ; 4 hlc », « 12 x hsn ».
// Rend { morceaux: [{ quantite, code ('' : sans code) }], illisible: le premier morceau qui n'a pas pu être lu, ou '' }.
function pvQuantites_(texte) {
  const morceaux = [];
  let illisible = '';
  String(texte === null || texte === undefined ? '' : texte).split(/\+|;|\n|\s+et\s+/i).map(plTexte_).filter(Boolean).forEach(m => {
    const x = /^(\d+(?:[.,]\d+)?)\s*(?:(?:x\s+|[×*]\s*))?([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ0-9]*)?$/.exec(m);
    if (!x || Number(x[1].replace(',', '.')) <= 0) { illisible = illisible || m; return; }
    morceaux.push({ quantite: Number(x[1].replace(',', '.')), code: pvCode_(x[2] || '') });
  });
  return { morceaux: morceaux, illisible: illisible };
}
// LES HEURES PRÉVUES D'UNE SÉRIE. s = { heuresFiche, quantites, calcul, type } (tels que lus dans SÉRIES).
// Rend { heures: nombre ou null, source: 'fiche' | 'forfait' | '', pourquoi: la raison quand rien n'est calculable }.
// Jamais de chiffre inventé : un code inconnu, un forfait sans heures → null, et la raison.
function pvHeures_(s, forfaits) {
  const mode = plNorm_(s.calcul), fiche = pvNombre_(s.heuresFiche), aFiche = plTexte_(s.heuresFiche) !== '', aQuantites = plTexte_(s.quantites) !== '';
  const rien = pourquoi => ({ heures: null, source: '', pourquoi: pourquoi });
  const parFiche = () => (fiche !== null && fiche > 0 ? { heures: fiche, source: PV_MODES.fiche, pourquoi: '' }
    : rien(aFiche ? 'heures de la fiche illisibles' : 'pas d’heures sur la fiche'));
  const parForfait = () => {
    if (!aQuantites) return rien('pas de quantité');
    const q = pvQuantites_(s.quantites);
    if (q.illisible || !q.morceaux.length) return rien('quantité « ' + (q.illisible || plTexte_(s.quantites)).slice(0, 20) + ' » illisible');
    let total = 0, pourquoi = '';
    q.morceaux.forEach(m => {
      const f = m.code ? forfaits.parCode[m.code] : forfaits.parType[plNorm_(s.type)];
      if (f === null) pourquoi = pourquoi || 'plusieurs forfaits pour le type « ' + plTexte_(s.type).slice(0, 30) + ' » : écris le code (« 12 hsn »)';
      else if (!f) pourquoi = pourquoi || (m.code ? 'code « ' + m.code + ' » inconnu' : 'pas de forfait pour le type « ' + plTexte_(s.type).slice(0, 30) + ' » : écris le code (« 12 hsn »)');
      else if (f.heures === null) pourquoi = pourquoi || 'le forfait « ' + f.code + ' » n’a pas encore ses heures';
      else total += m.quantite * f.heures;
    });
    return pourquoi ? rien(pourquoi) : { heures: total, source: PV_MODES.forfait, pourquoi: '' };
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
  const series = [];
  plMorceaux_(valeur).forEach(m => {
    const p = plPart_(m);
    if (plEstAbsence_(p.texte)) { absence += p.quarts ? p.quarts / 4 : 1; return; }
    const s = srSerieDe_(m, registre);
    if (s) { if (series.indexOf(s.numero) < 0) series.push(s.numero); }
    else autre = true;
  });
  return { absence: Math.min(1, absence), series: series, autre: autre };
}
// LA CHARGE. semaines = [{ lundi, atelier: [{ nom, jours[5] }] }] : toutes les semaines où les séries sont placées ;
// heuresDe = { 'H-0012': heures prévues (nombre) ou null } ; registre = { numéro: série } ; heuresJour.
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
function pvAPlanifier_(series, code) {
  const r = { nb: 0, heures: 0, sans: 0 };
  (series || []).forEach(s => {
    if (!s.numero || plNorm_(s.etat) !== plNorm_(SR_ETATS.aPlanifier) || !plTexte_(s.semaine) || plTexte_(s.semaine) > code) return;
    r.nb++;
    if (typeof s.heures === 'number') r.heures += s.heures; else r.sans++;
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
  const r = { heuresJour: PV_HEURES_JOUR, point: false, forfaits: pvForfaits_([]), problemes: [] };
  const sh = ss.getSheetByName(SR_ONGLETS.reglages);
  if (!sh || sh.getLastRow() < SR_R.lig1 || sh.getMaxColumns() < PV_R.colType) return r;
  const nb = Math.min(PV_R.max, sh.getLastRow() - SR_R.lig1 + 1);
  const v = sh.getRange(SR_R.lig1, PV_R.colReglage, nb, PV_R.colType - PV_R.colReglage + 1).getValues();
  const reglage = lig => (v[lig - SR_R.lig1] || [])[PV_R.colValeur - PV_R.colReglage];
  const h = pvNombre_(reglage(PV_R.ligHeures));
  if (h !== null && h >= 1 && h <= 12) r.heuresJour = h;
  else if (plTexte_(reglage(PV_R.ligHeures))) r.problemes.push('RÉGLAGES ATELIER : « heures de travail par jour » n’est pas lisible (' + plTexte_(reglage(PV_R.ligHeures)).slice(0, 12) + ') : ' + PV_HEURES_JOUR + ' h sont comptées.');
  r.point = pvOui_(reglage(PV_R.ligPoint));
  r.forfaits = pvForfaits_(v.map(l => l.slice(PV_R.colCode - PV_R.colReglage)));
  r.forfaits.problemes.forEach(p => r.problemes.push('RÉGLAGES ATELIER, ' + p + '.'));
  return r;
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
  const heuresDe = {}, series = [], voulues = [], anciennes = {};
  lignes.forEach((r, i) => {
    const etat = plNorm_(cel(r, SR_C.etat)), lu = srLireNumero_(cel(r, SR_C.numero)), numero = lu && !lu.reste ? lu.numero : '';
    const finie = etat === plNorm_(SR_ETATS.faite) || etat === plNorm_(SR_ETATS.annulee);
    if (!r.some(x => plTexte_(x) !== '')) return;
    if (finie) {      // une série faite ou annulée garde ce qui est écrit ; ses heures servent encore si elle est placée cette semaine
      const h = pvNombre_(cel(r, SR_P.heures));
      if (numero && heuresDe[numero] === undefined) heuresDe[numero] = h !== null && h > 0 ? h : null;
      return;
    }
    const p = pvHeures_({ heuresFiche: cel(r, SR_P.heuresFiche), quantites: cel(r, SR_P.quantites), calcul: cel(r, SR_P.calcul), type: cel(r, SR_C.type) }, regl.forfaits);
    const heures = p.heures === null ? null : pvDixieme_(p.heures);
    if (numero && heuresDe[numero] === undefined) heuresDe[numero] = heures;
    series.push({ numero: numero, etat: cel(r, SR_C.etat), semaine: cel(r, SR_C.semaine), heures: heures });
    voulues.push({ ligne: i + 2, numero: numero, heures: heures === null ? (p.pourquoi ? '? ' + p.pourquoi : '') : heures, jours: heures === null ? '' : pvJours_(heures, hpj) });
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
  const bloc = reg.lignes.map(r => [cel(r, SR_P.heures), cel(r, SR_P.jours), cel(r, SR_P.places)]);
  let ecrites = 0;
  voulues.forEach(x => {
    const places = x.numero && charge.poids[x.numero] ? charge.poids[x.numero] : '';
    [x.heures, x.jours, places].forEach((v, k) => { if (!pvMeme_(bloc[x.ligne - 2][k], v)) { bloc[x.ligne - 2][k] = v; ecrites++; } });
  });
  if (ecrites) {
    const n = reg.lignes.length, maintenant = reg.sh.getRange(2, 1, n, SR_C.ref).getValues();
    const meme = (r, i) => plTexte_(maintenant[i][SR_C.numero - 1]) === plTexte_(lignes[i][SR_C.numero - 1]) && plTexte_(maintenant[i][SR_C.ref - 1]) === plTexte_(lignes[i][SR_C.ref - 1]);
    if (!reg.lignes.every(meme)) { ecrites = 0; remarques.push('Le registre a bougé pendant le calcul de la prévision : rien n’a été écrit cette fois, le prochain calcul rattrapera.'); }
    else {
      const manque = SR_P.nb - reg.sh.getMaxColumns();
      if (manque > 0) reg.sh.insertColumnsAfter(reg.sh.getMaxColumns(), manque);
      reg.sh.getRange(2, SR_P.heures, n, 3).setValues(bloc);
    }
  }
  // 2. La zone de charge de chaque semaine relue
  let zones = 0;
  lues.semaines.forEach(s => {
    if (!s.feuille || !charge.parSemaine[s.lundi]) return;
    try { if (pvgEcrireZone_(s.feuille, s.zoneCharge, pvBloc_(charge.parSemaine[s.lundi], pvAPlanifier_(series, plNomOnglet_(s.lundi)), hpj))) zones++; }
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
      se.getRange(2, SR_P.heures, n, 3).setNumberFormat('0.##');
      se.getRange(2, SR_P.calcul, n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList([PV_MODES.fiche, PV_MODES.forfait], true).setAllowInvalid(true).build());
      [[SR_P.heuresFiche, 110], [SR_P.quantites, 150], [SR_P.calcul, 110], [SR_P.heures, 110], [SR_P.jours, 100], [SR_P.places, 100]].forEach(x => se.setColumnWidth(x[0], x[1]));
      se.getRange(1, SR_P.heures, se.getMaxRows(), 3).protect().setDescription('Séries : prévision de charge, écrite par le programme').setWarningOnly(true);
    } catch (err) { faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : présentation de la prévision incomplète (' + err.message + ').'); }
    faits.push('✅ Onglet ' + SR_ONGLETS.series + ' : les six colonnes de la prévision de charge sont ajoutées à droite (heures de la fiche, quantités, calcul ; heures, jours, jours placés).');
  } else if (se) faits.push('• Onglet ' + SR_ONGLETS.series + ' : les colonnes de la prévision y sont déjà.');
  if (re) {
    const manque = PV_R.colType - re.getMaxColumns();
    if (manque > 0) re.insertColumnsAfter(re.getMaxColumns(), manque);
    const titre = (lig, c, n, valeurs) => re.getRange(lig, c, 1, n).setValues([valeurs]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
    if (!plTexte_(re.getRange(SR_R.ligTitres, PV_R.colReglage).getValue())) titre(SR_R.ligTitres, PV_R.colReglage, 2, ['Réglage', 'Valeur']);
    let poses = 0;
    [[PV_R.ligHeures, PV_REGLAGE_HEURES, PV_HEURES_JOUR], [PV_R.ligPoint, PV_REGLAGE_POINT, 'non']].forEach(x => {
      if (plTexte_(re.getRange(x[0], PV_R.colReglage).getValue())) return;
      re.getRange(x[0], PV_R.colReglage, 1, 2).setValues([[x[1], x[2]]]);
      poses++;
    });
    if (poses) faits.push('✅ ' + SR_ONGLETS.reglages + ' : ' + poses + ' réglage(s) ajouté(s) (heures de travail par jour : ' + PV_HEURES_JOUR + ' ; point atelier du lundi : non).');
    if (!plTexte_(re.getRange(SR_R.ligTitres, PV_R.colCode).getValue())) {
      titre(SR_R.ligTitres, PV_R.colCode, PV_FORFAITS_TITRES.length, PV_FORFAITS_TITRES);
      re.getRange(SR_R.lig1, PV_R.colCode, PV_R.max, 2).setNumberFormat('@');
      re.getRange(SR_R.lig1, PV_R.colType, PV_R.max, 1).setNumberFormat('@');
      re.getRange(SR_R.lig1, PV_R.colCode, PV_FORFAITS_DEFAUT.length, 4).setValues(PV_FORFAITS_DEFAUT);
      try { [[PV_R.colCode, 80], [PV_R.colTache, 260], [PV_R.colHeures, 130], [PV_R.colType, 300], [PV_R.colReglage, 420]].forEach(x => re.setColumnWidth(x[0], x[1])); } catch (err) {}
      faits.push('✅ ' + SR_ONGLETS.reglages + ' : la table des temps forfaitaires est posée (colonnes R à U), avec deux lignes d’exemple SANS heures : à toi de donner tes temps.');
    } else faits.push('• ' + SR_ONGLETS.reglages + ' : la table des temps forfaitaires y est déjà.');
  }
  return faits;
}

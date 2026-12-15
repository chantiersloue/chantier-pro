// ============================================================
// PLANNING LOUÉ — COMPARER PRÉVU / RÉALISÉ (planning 1.10)
// ============================================================
// À LA DEMANDE SEULEMENT (menu « Comparer prévu / réalisé… ») : rien ici n'est lancé par une minuterie ni par un autre calcul.
// Le menu relit les séries FAITES (« Faite le » rempli) qui ont un « Temps réalisé (heures) », sur une période choisie, et
// propose une nouvelle valeur pour chaque ligne des temps par épaisseur de RÉGLAGES ATELIER (tranches, vitrage, oculus).
//
// LA MÉTHODE (celle de Franck, 11/12/2026 — décision D20-60 ; elle remplace celle de la 1.9, qui ne gardait que les séries
// d'une seule épaisseur et perdait la plupart des palières) :
//   - pour chaque série : prévu = somme (quantité × valeur ACTUELLE de sa ligne) ; rapport = réalisé ÷ prévu ;
//   - pour chaque ligne : la moyenne de ces rapports, pondérée par les heures prévues de la ligne dans chaque série ;
//   - valeur proposée = valeur actuelle × ce rapport.
//   Si toutes les lignes d'un calcul sont appliquées, le total prévu des séries comptées devient égal à leur total réalisé.
//   Le calcul PART des valeurs actuelles : la répartition entre deux lignes toujours faites ensemble ne se corrige pas, et il
//   faut parfois plusieurs tours (appliquer, relancer le menu) pour que les valeurs ne bougent plus. Le résultat le dit, et
//   montre à côté la mesure directe des séries qui n'ont QUE cette ligne (heures ÷ quantité), qui ne dépend d'aucun réglage.
//   - une ligne SANS valeur actuelle ne peut pas entrer dans ce calcul : elle est mesurée sur les séries qui n'ont qu'elle ;
//     pour « vitrage » et « oculus », une série mélangée donne en plus une ESTIMATION (son temps, moins ses autres lignes à
//     leur valeur actuelle, divisé par ses vitrages). Une série mélangée dont une TRANCHE n'a pas de valeur est écartée.
//   - le temps réalisé est le TOTAL de la série, tous gars confondus. La colonne « Opérateur » n'est JAMAIS lue ici.
// Rien n'est changé dans RÉGLAGES ATELIER sans que Franck coche la case « Appliquer » d'une ligne du résultat.
//
// Ce fichier n'est que dans le programme du planning (pas dans celui de la publication). Le nom de l'onglet du résultat est
// dans Series.gs (SR_ONGLETS.comparer), pour que le rangement des onglets le connaisse dans les deux programmes.

const PC_TITRE = 'Comparer prévu / réalisé';
const PC_MOIS = 6;                                   // la période proposée : les 6 derniers mois
const PC_SEUIL = { series: 5, unites: 30 };          // en dessous : « échantillon trop petit »
const PC_MAX_HEURES = 50;                            // une valeur par huisserie au-delà n'est jamais appliquée (faute de frappe)
const PC_NUMEROS_MAX = 40;                           // numéros de séries écrits par raison, au plus
const PC_ECART_DIRECT = 0.10;                        // au-delà de 10 % entre la valeur proposée et la mesure directe : prévenu
const PC_FORMAT = 'v2';                              // la forme de la case de contrôle (un résultat de la 1.9 est refusé proprement)
// L'onglet du résultat : ligne 1 = le titre, 2 = le mode d'emploi, 3 = le résumé, 5 = les en-têtes, 6 et suivantes = les lignes
const PC_L = { ligTitre: 1, ligAide: 2, ligResume: 3, ligEntetes: 5, lig1: 6,
  colLibelle: 1, colActuelle: 2, colProposee: 3, colEcart: 4, colSeries: 5, colSeules: 6, colUnites: 7, colMinMax: 8, colAvert: 9, colCase: 10, colResultat: 11, colCle: 12, nbCol: 12 };
const PC_ENTETES = ['Ligne de RÉGLAGES ATELIER', 'Valeur actuelle (h)', 'Valeur proposée (h)', 'Écart', 'Séries comptées', 'Dont séries de cette seule ligne (leur mesure)',
  'Huisseries (ou vitrages) comptés', 'Mini – maxi par série (h)', 'Avertissement', 'Appliquer', 'Résultat', 'Contrôle (ne pas modifier)'];
const PC_FAIT = 'fait';                              // en tête de la case de contrôle : la ligne a déjà été appliquée

// ══════════════════════════════════════════════════════════
// LES RÈGLES (aucun service de Google)
// ══════════════════════════════════════════════════════════
function pcFr_(iso) { return iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : ''; }
// La période. texte = ce que Franck a tapé : rien (les 6 derniers mois), une date (« 01/06/2026 » : depuis ce jour) ou deux
// (« 01/06/2026 - 30/09/2026 »). Rend { debut, fin (« AAAA-MM-JJ », compris), erreur }.
function pcPeriode_(texte, aujourdhui) {
  const t = plTexte_(texte);
  if (!t) {
    let a = Number(aujourdhui.slice(0, 4)), m = Number(aujourdhui.slice(5, 7)) - PC_MOIS;
    if (m < 1) { m += 12; a -= 1; }
    const dernier = new Date(Date.UTC(a, m, 0)).getUTCDate();       // le dernier jour de ce mois-là (31/08 − 6 mois = 28/02)
    return { debut: a + '-' + plDeux_(m) + '-' + plDeux_(Math.min(Number(aujourdhui.slice(8, 10)), dernier)), fin: aujourdhui, erreur: '' };
  }
  const dates = t.match(/\d{1,2}\/\d{1,2}\/\d{4}/g) || [];
  const reste = t.replace(/\d{1,2}\/\d{1,2}\/\d{4}/g, '').replace(/[-–→]/g, ' ').split(/\s+/).filter(m => m && !/^(du|au|à|a|depuis|le)$/i.test(m)).join(' ');
  const iso = dates.map(srIso_);
  if (!dates.length || dates.length > 2 || reste || iso.some(x => !x)) return { debut: '', fin: '', erreur: '« ' + t.slice(0, 30) + ' » n’est pas une date (exemple : 01/06/2026, ou 01/06/2026 - 30/09/2026).' };
  const debut = iso[0], fin = iso[1] || aujourdhui;
  if (debut > fin) return { debut: '', fin: '', erreur: 'La date de début (' + pcFr_(debut) + ') est après la date de fin (' + pcFr_(fin) + ').' };
  return { debut: debut, fin: fin, erreur: '' };
}
// Les lignes des temps par épaisseur, dans l'ordre : [{ cle, libelle, actuelle (nombre ou null) }]
function pcLignes_(forfaits) {
  const l = forfaits.tranches.map(t => ({ cle: 't' + t.max, libelle: 'jusqu’à ' + pvFr_(t.max) + ' mm', actuelle: t.heures }));
  if (forfaits.auDela) l.push({ cle: 'plus', libelle: PV_AU_DELA, actuelle: forfaits.auDela.heures });
  if (forfaits.vitrage) l.push({ cle: 'vitrage', libelle: PV_VITRAGE + ' (par vitrage)', actuelle: forfaits.vitrage.heures });
  if (forfaits.oculus) l.push({ cle: 'oculus', libelle: PV_OCULUS + ' (par oculus)', actuelle: forfaits.oculus.heures });
  return l;
}
// La clé de la tranche d'une épaisseur (comme pvTranche_) : 't75', 'plus', ou '' (hors des tranches)
function pcCleTranche_(epaisseur, forfaits) {
  const t = forfaits.tranches.filter(x => epaisseur <= x.max)[0];
  return t ? 't' + t.max : (forfaits.auDela ? 'plus' : '');
}
// La ligne (indice dans « lignes », depuis 0) du tableau des temps par épaisseur qui porte cette clé, ou -1. Elle est retrouvée
// avec pvForfaits_ lui-même (une ligne à la fois) : les mêmes écritures sont reconnues, et la première ligne d'un doublon sert.
function pcLigneReglage_(lignes, cle) {
  for (let i = 0; i < (lignes || []).length; i++) {
    const f = pvForfaits_([lignes[i]]);
    const c = f.tranches.length ? 't' + f.tranches[0].max : (f.auDela ? 'plus' : (f.vitrage ? 'vitrage' : (f.oculus ? 'oculus' : '')));
    if (c && c === cle) return i;
  }
  return -1;
}
// Les bornes des tranches, en une ligne (« 75,98,128+ ») : si Franck ajoute, retire ou déplace une tranche après le calcul, une
// valeur mesurée pour « jusqu'à 75 mm » ne vaut plus pour la même plage d'épaisseurs, et la case « Appliquer » refuse.
function pcBornes_(forfaits) { return forfaits.tranches.map(x => x.max).join(',') + (forfaits.auDela ? '+' : ''); }
// La case de contrôle d'une ligne du résultat : « jour du calcul | clé | valeur proposée | valeur actuelle au moment du calcul | bornes | forme »
function pcCle_(jour, cle, proposee, actuelle, bornes) { return [jour, cle, proposee, actuelle === null || actuelle === undefined ? '' : actuelle, bornes || '', PC_FORMAT].join('|'); }
function pcCleLue_(texte) {
  const p = plTexte_(texte).split('|');
  if (p.length !== 6 || p[5] !== PC_FORMAT) return null;
  const proposee = p[2] === '' ? null : Number(p[2]), actuelle = p[3] === '' ? null : Number(p[3]);
  if (proposee === null || !isFinite(proposee) || (actuelle !== null && !isFinite(actuelle))) return null;
  return { fait: p[0] === PC_FAIT, jour: p[0], cle: p[1], proposee: proposee, actuelle: actuelle, bornes: p[4] };
}

// LE CALCUL (le seul). lignes = les lignes de SÉRIES (sans les titres) ; forfaits = pvForfaits_ ; periode = { debut, fin }.
// Rend { lignes: [{ cle, libelle, actuelle, proposee, ecart (%), series, seules, directe (h, ou null), unites, min, max (heures par unité, sans
//          numéro), avertissements, estimation, applicable, pourquoiPas }],
//        prises (séries comptées), ecartees: [{ raison, numeros }], horsPeriode, avecPrevu, totalRealise, totalActuel }.
// La colonne « Opérateur » n'est pas lue : le résultat ne dit jamais qui a fait quoi.
function pcComparer_(lignes, forfaits, periode) {
  const ecartees = {}, ordreRaisons = [], vus = {};
  const ecarter = (raison, numero) => { if (!ecartees[raison]) { ecartees[raison] = []; ordreRaisons.push(raison); } ecartees[raison].push(numero || '(sans numéro)'); };
  const defs = pcLignes_(forfaits), actuelles = {}, libelles = {};
  defs.forEach(l => { actuelles[l.cle] = l.actuelle !== null && l.actuelle !== undefined && l.actuelle > 0 ? l.actuelle : null; libelles[l.cle] = l.libelle; });
  const series = [];                                                // [{ numero, temps, parts: { clé : quantité } }]
  let horsPeriode = 0;
  (lignes || []).forEach(r => {
    const lu = srLireNumero_(r[SR_C.numero - 1]), numero = lu && !lu.reste ? lu.numero : plTexte_(r[SR_C.numero - 1]);
    const etat = plNorm_(r[SR_C.etat - 1]), faiteTexte = plTexte_(r[SR_C.faiteLe - 1]);
    if (etat === plNorm_(SR_ETATS.annulee)) return;
    if (!faiteTexte && !(r[SR_C.faiteLe - 1] instanceof Date)) {
      if (etat === plNorm_(SR_ETATS.faite)) ecarter('état « faite » sans date dans « Faite le »', numero);
      return;                                                       // une série pas faite n'est pas concernée
    }
    const faiteLe = srIso_(r[SR_C.faiteLe - 1]);
    if (!faiteLe) { ecarter('date « Faite le » illisible (attendu : 08/12/2026)', numero); return; }
    if (faiteLe < periode.debut || faiteLe > periode.fin) { horsPeriode++; return; }
    if (!numero) { ecarter('série sans numéro', ''); return; }
    if (vus[numero]) { ecarter('numéro écrit deux fois dans SÉRIES (la seconde ligne n’est pas comptée)', numero); return; }
    vus[numero] = true;
    const tempsTexte = plTexte_(r[SR_C.temps - 1]), temps = pvNombre_(r[SR_C.temps - 1]);
    if (!tempsTexte) { ecarter('pas de temps réalisé', numero); return; }
    if (temps === null || temps <= 0) { ecarter('temps réalisé illisible (attendu : un nombre d’heures, « 12,5 »)', numero); return; }
    const quantites = plTexte_(r[SR_P.quantites - 1]);
    if (!quantites) { ecarter('pas de quantité (série sans épaisseur : Divers, Plinthes…)', numero); return; }
    const q = pvQuantites_(quantites);
    if (q.illisible || !q.morceaux.length) { ecarter('quantité illisible (attendu : « 8x75 + 4x98 »)', numero); return; }
    let probleme = '';
    const parts = {};
    const ajouter = (cle, n) => { if (n > 0) parts[cle] = (parts[cle] || 0) + n; };
    q.morceaux.forEach(m => {
      if (m.vitrages) { if (m.quantite === null) probleme = probleme || 'nombre de vitrages manquant (« ?v »)'; else ajouter('vitrage', m.quantite); return; }
      if (m.oculus) { if (m.quantite === null) probleme = probleme || 'nombre d’oculus manquant (« ?o »)'; else ajouter('oculus', m.quantite); return; }
      if (m.chassis) { probleme = probleme || 'châssis sans nombre de vitrages (« 2 ch »)'; return; }
      if (m.epaisseur === null) { probleme = probleme || 'épaisseur manquante (« 3x? », « 12 »)'; return; }
      const cle = pcCleTranche_(m.epaisseur, forfaits);
      if (!cle) { probleme = probleme || 'épaisseur au-delà de la dernière tranche (pas de ligne « ' + PV_AU_DELA + ' »)'; return; }
      ajouter(cle, m.quantite);
    });
    if (probleme) { ecarter(probleme, numero); return; }
    if (parts.vitrage && !forfaits.vitrage) { ecarter('pas de ligne « ' + PV_VITRAGE + ' » dans RÉGLAGES ATELIER', numero); return; }
    if (parts.oculus && !forfaits.oculus) { ecarter('pas de ligne « ' + PV_OCULUS + ' » dans RÉGLAGES ATELIER', numero); return; }
    if (!Object.keys(parts).length) { ecarter('quantité nulle', numero); return; }
    series.push({ numero: numero, temps: temps, parts: parts });
  });
  // Trois sortes de séries : celles dont TOUTES les lignes ont une valeur actuelle (la méthode des rapports) ; celles qui n'ont
  // qu'une ligne, sans valeur (mesure directe) ; les vitrages ou oculus sans valeur, mélangés à des lignes qui en ont une (le reste).
  const avecPrevu = [], directes = {}, restes = {};
  series.forEach(s => {
    const cles = Object.keys(s.parts), sans = cles.filter(c => actuelles[c] === null);
    if (!sans.length) {
      s.prevu = cles.reduce((t, c) => t + s.parts[c] * actuelles[c], 0);
      s.rapport = s.temps / s.prevu;
      avecPrevu.push(s);
      return;
    }
    if (cles.length === 1) { (directes[cles[0]] = directes[cles[0]] || []).push({ numero: s.numero, unites: s.parts[cles[0]], heures: s.temps }); return; }
    if (sans.length === 1 && (sans[0] === 'vitrage' || sans[0] === 'oculus')) {
      const connu = cles.filter(c => c !== sans[0]).reduce((t, c) => t + s.parts[c] * actuelles[c], 0);
      (restes[sans[0]] = restes[sans[0]] || []).push({ numero: s.numero, unites: s.parts[sans[0]], heures: s.temps - connu });
      return;
    }
    ecarter('série mélangée dont une ligne n’a pas de valeur actuelle dans RÉGLAGES ATELIER (' + sans.map(c => libelles[c]).join(', ') + ')', s.numero);
  });
  const unite = cle => (cle === 'vitrage' ? 'vitrage(s)' : (cle === 'oculus' ? 'oculus' : 'huisserie(s)'));
  const petitEchantillon = (nb, unites) => nb < PC_SEUIL.series || unites < PC_SEUIL.unites;
  const resultat = defs.map(l => {
    const a = actuelles[l.cle];
    const o = { cle: l.cle, libelle: l.libelle, actuelle: l.actuelle, proposee: null, ecart: null, series: 0, seules: 0, directe: null, unites: 0, min: null, max: null,
      avertissements: [], estimation: false, applicable: false, pourquoiPas: '' };
    let brute = null, petit = false;
    if (a !== null) {
      // LA MÉTHODE DES RAPPORTS
      const part = avecPrevu.filter(s => s.parts[l.cle]);
      const seules = part.filter(s => Object.keys(s.parts).length === 1), unitesSeules = seules.reduce((t, s) => t + s.parts[l.cle], 0);
      o.series = part.length; o.seules = seules.length; o.unites = part.reduce((t, s) => t + s.parts[l.cle], 0);
      if (!part.length) { o.pourquoiPas = 'aucune série à compter sur la période'; return o; }
      const poids = part.reduce((t, s) => t + s.parts[l.cle] * a, 0), rapport = part.reduce((t, s) => t + s.parts[l.cle] * a * s.rapport, 0) / poids;
      brute = a * rapport;
      if (seules.length) o.directe = pvCentieme_(seules.reduce((t, s) => t + s.temps, 0) / unitesSeules);
      petit = petitEchantillon(part.length, o.unites);
      const parSerie = part.map(s => ({ numero: s.numero, rapport: s.rapport })).sort((x, y) => x.rapport - y.rapport);
      // (relecture du 10/12 au soir) sans numéro de série : « la série la plus lente » se lirait, avec la colonne Opérateur de SÉRIES, « le gars le plus lent »
      o.min = pvCentieme_(a * parSerie[0].rapport); o.max = pvCentieme_(a * parSerie[parSerie.length - 1].rapport);
      if (petit) o.avertissements.push('⚠ échantillon trop petit (' + part.length + ' série(s), ' + pvFr_(o.unites) + ' ' + unite(l.cle) + ') : valeur peu sûre');
      if (!seules.length) o.avertissements.push('jamais vue seule : la répartition avec les autres lignes vient des valeurs actuelles');
      else if (!petitEchantillon(seules.length, unitesSeules) && Math.abs(brute - o.directe) > PC_ECART_DIRECT * o.directe) {
        o.avertissements.push('⚠ les ' + seules.length + ' séries de cette seule ligne donnent ' + pvFr_(o.directe) + ' h : la valeur proposée s’en écarte (une autre ligne du même calcul est sans doute fausse ; corrige-la d’abord)');
      }
      // une série très loin des autres (souvent une faute de frappe dans son temps réalisé) : c'est le seul cas où un numéro est écrit
      // comparée à la MÉDIANE des séries (une faute de frappe tire la moyenne à elle, et ferait nommer les séries justes)
      const milieu = parSerie.length % 2 ? parSerie[(parSerie.length - 1) / 2].rapport : (parSerie[parSerie.length / 2 - 1].rapport + parSerie[parSerie.length / 2].rapport) / 2;
      const loin = parSerie.filter(x => parSerie.length > 1 && (x.rapport > 2 * milieu || x.rapport < milieu / 2));
      if (loin.length) o.avertissements.push('⚠ à vérifier (faute de frappe ?) : ' + loin.slice(0, 4).map(x => x.numero + ' (réalisé = ' + pvFr_(pvCentieme_(x.rapport)) + ' × le prévu)').join(', ') + (loin.length > 4 ? '…' : ''));
    } else {
      // PAS DE VALEUR ACTUELLE : la mesure directe, et pour vitrage / oculus l'estimation par le reste
      const d = directes[l.cle] || [], e = restes[l.cle] || [];
      let m = d.concat(e), u = m.reduce((t, x) => t + x.unites, 0), h = m.reduce((t, x) => t + x.heures, 0);
      o.series = m.length; o.seules = d.length; o.unites = u; o.estimation = e.length > 0;
      if (!m.length) { o.pourquoiPas = 'pas de valeur actuelle, et aucune série ne permet de la mesurer : tape une première valeur dans RÉGLAGES ATELIER'; return o; }
      if (d.length) {
        const ud = d.reduce((t, x) => t + x.unites, 0), v = d.map(x => x.heures / x.unites).sort((x, y) => x - y);
        o.directe = pvCentieme_(d.reduce((t, x) => t + x.heures, 0) / ud);
        o.min = pvCentieme_(v[0]); o.max = pvCentieme_(v[v.length - 1]);
      }
      brute = u > 0 ? h / u : null;
      // (relecture du 11/12) des séries mélangées plus rapides que prévu rendent le total nul ou négatif : la mesure directe seule est gardée
      if (!(brute > 0) && d.length && e.length) {
        m = d; u = d.reduce((t, x) => t + x.unites, 0); h = d.reduce((t, x) => t + x.heures, 0); brute = u > 0 ? h / u : null;
        o.series = m.length; o.unites = u; o.estimation = false;
        o.avertissements.push((e.length > 1 ? 'les ' + e.length + ' séries mélangées ne sont pas comptées' : 'la série mélangée n’est pas comptée') + ' : temps restant nul ou négatif');
      }
      if (brute === null || !(brute > 0)) { o.pourquoiPas = 'le temps restant est nul ou négatif : pas d’estimation possible'; return o; }
      petit = petitEchantillon(m.length, u);
      o.avertissements.push('pas de valeur actuelle : mesurée sur les séries (heures ÷ quantité)');
      if (petit) o.avertissements.push('⚠ échantillon trop petit (' + m.length + ' série(s), ' + pvFr_(u) + ' ' + unite(l.cle) + ') : valeur peu sûre');
      if (o.estimation) o.avertissements.push('estimation : le temps des autres lignes de la série est retiré d’après leur valeur actuelle');
    }
    o.proposee = pvCentieme_(brute);
    if (!(o.proposee > 0)) { o.proposee = null; o.pourquoiPas = 'valeur nulle'; return o; }
    if (a !== null) {
      o.ecart = Math.round((o.proposee - a) / a * 100);
      // une valeur très loin du réglage actuel (souvent UNE série avec une faute de frappe dans son temps) : dit en clair, la case reste
      if (o.proposee > 2 * a || o.proposee < a / 2) o.avertissements.push('⚠ très loin de la valeur actuelle : vérifie les temps réalisés des séries comptées avant d’appliquer');
    }
    if (o.proposee > PC_MAX_HEURES) o.pourquoiPas = 'valeur au-delà de ' + PC_MAX_HEURES + ' h : jamais appliquée (vérifie les temps réalisés)';
    else if (a !== null && pvCentieme_(a) === o.proposee) o.pourquoiPas = 'c’est déjà la valeur actuelle';
    else if (o.estimation && petit) o.pourquoiPas = 'estimation sur un échantillon trop petit : pas de case (tape la valeur toi-même si tu la retiens)';
    else o.applicable = true;
    return o;
  });
  const sansPrevu = {};
  Object.keys(directes).forEach(c => directes[c].forEach(x => { sansPrevu[x.numero] = true; }));
  Object.keys(restes).forEach(c => restes[c].forEach(x => { sansPrevu[x.numero] = true; }));
  return { lignes: resultat, bornes: pcBornes_(forfaits), prises: avecPrevu.length + Object.keys(sansPrevu).length, avecPrevu: avecPrevu.length,
    ecartees: ordreRaisons.map(r => ({ raison: r, numeros: ecartees[r] })), horsPeriode: horsPeriode,
    totalRealise: pvDixieme_(avecPrevu.reduce((t, s) => t + s.temps, 0)), totalActuel: pvDixieme_(avecPrevu.reduce((t, s) => t + s.prevu, 0)) };
}
// Le tableau à écrire dans l'onglet du résultat. Rend { valeurs (PC_L.nbCol colonnes), cases: [numéros de ligne avec une case], gras: [numéros de ligne] }.
function pcTableau_(r, periode, aujourdhui) {
  const vide = () => { const l = []; for (let i = 0; i < PC_L.nbCol; i++) l.push(''); return l; };
  const ligne = (...v) => { const l = vide(); v.forEach((x, i) => { l[i] = x; }); return l; };
  const nb = v => (v === null || v === undefined ? '' : pvFr_(v));
  const ecartees = r.ecartees.reduce((s, x) => s + x.numeros.length, 0);
  const valeurs = [
    ligne('COMPARER PRÉVU / RÉALISÉ — séries faites du ' + pcFr_(periode.debut) + ' au ' + pcFr_(periode.fin) + ' — calculé le ' + pcFr_(aujourdhui)),
    ligne('Cet onglet est refait par le menu « ' + PC_TITRE + '… » : n’y écris rien. Valeur proposée = valeur actuelle × (réalisé ÷ prévu) des séries où la ligne apparaît. '
      + 'Pour l’écrire dans RÉGLAGES ATELIER, coche la case « Appliquer » de sa ligne (le jour du calcul seulement) : rien n’est changé sans ton clic. '
      + 'Les lignes d’un même calcul vont ensemble : applique celles que tu retiens, puis relance le menu ; il faut parfois plusieurs tours pour que les valeurs ne bougent plus.'),
    ligne(r.prises + ' série(s) comptée(s), ' + ecartees + ' écartée(s), ' + r.horsPeriode + ' faite(s) hors de la période. '
      + (r.avecPrevu ? 'Temps réalisé des ' + r.avecPrevu + ' série(s) qui ont un temps prévu : ' + nb(r.totalRealise) + ' h ; avec les valeurs actuelles des réglages, elles comptent ' + nb(r.totalActuel) + ' h. ' : '')
      + 'Le temps réalisé est le total de la série, tous gars confondus.'),
    vide(), PC_ENTETES.slice()];
  const cases = [];
  r.lignes.forEach(l => {
    const o = vide();
    o[PC_L.colLibelle - 1] = l.libelle; o[PC_L.colActuelle - 1] = nb(l.actuelle); o[PC_L.colProposee - 1] = nb(l.proposee);
    o[PC_L.colEcart - 1] = l.ecart === null ? '' : (l.ecart > 0 ? '+' : '') + l.ecart + ' %';
    o[PC_L.colSeries - 1] = l.series; o[PC_L.colSeules - 1] = l.seules + (l.directe === null ? '' : ' (' + nb(l.directe) + ' h)'); o[PC_L.colUnites - 1] = l.unites;
    o[PC_L.colMinMax - 1] = l.min === null ? '' : nb(l.min) + ' – ' + nb(l.max);
    o[PC_L.colAvert - 1] = l.avertissements.join(' ; ');
    if (l.applicable) { o[PC_L.colCase - 1] = false; cases.push(valeurs.length + 1); o[PC_L.colCle - 1] = pcCle_(aujourdhui, l.cle, l.proposee, l.actuelle, r.bornes); }
    else o[PC_L.colResultat - 1] = l.pourquoiPas ? 'Pas de case : ' + l.pourquoiPas + '.' : '';
    valeurs.push(o);
  });
  valeurs.push(vide());
  const titreEcartees = valeurs.length + 1;
  valeurs.push(ligne('SÉRIES ÉCARTÉES (' + ecartees + ') — corrige-les dans SÉRIES, puis relance le menu'));
  if (!r.ecartees.length) valeurs.push(ligne('(aucune)'));
  r.ecartees.forEach(x => valeurs.push(ligne(x.numeros.length + ' — ' + x.raison + ' : ' + x.numeros.slice(0, PC_NUMEROS_MAX).join(', ') + (x.numeros.length > PC_NUMEROS_MAX ? '… (et ' + (x.numeros.length - PC_NUMEROS_MAX) + ' autres)' : ''))));
  return { valeurs: valeurs, cases: cases, gras: [PC_L.ligTitre, PC_L.ligEntetes, titreEcartees] };
}

// ══════════════════════════════════════════════════════════
// LES GESTES (services de Google)
// ══════════════════════════════════════════════════════════
// Le tableau des temps par épaisseur de RÉGLAGES ATELIER, tel qu'il est écrit : { sh, lignes: [[tranche, heures]] } ou null
function pcgTable_(ss) {
  const sh = ss.getSheetByName(SR_ONGLETS.reglages);
  if (!sh || sh.getLastRow() < SR_R.lig1 || sh.getMaxColumns() < PV_R.colFin) return null;
  const nb = Math.min(PV_R.max, sh.getLastRow() - SR_R.lig1 + 1);
  return { sh: sh, lignes: sh.getRange(SR_R.lig1, PV_R.colTranche, nb, 2).getValues() };
}
// LE MENU. Rend { ok, message }.
function pcgComparer_(ss, ui) {
  const dire = m => { ui.alert(PC_TITRE, m, ui.ButtonSet.OK); return { ok: false, message: m }; };
  const aujourdhui = plgAujourdhui_();
  const reg = srgRegistre_(ss), table = pcgTable_(ss);
  if (!reg) return dire('Les séries d’atelier ne sont pas installées dans ce planning.');
  if (!table) return dire('Les temps par épaisseur ne sont pas installés dans RÉGLAGES ATELIER : lance d’abord le menu « Vérifier l’atelier ».');
  const defaut = pcPeriode_('', aujourdhui);
  const rep = ui.prompt(PC_TITRE, 'Depuis quelle date ? (exemple : 01/06/2026)\n\nLaisse vide pour les ' + PC_MOIS + ' derniers mois (depuis le ' + pcFr_(defaut.debut) + ').\n'
    + 'Pour une période fermée : 01/06/2026 - 30/09/2026.\n\nSont comptées : les séries dont « Faite le » est dans la période et qui ont un « Temps réalisé (heures) ».', ui.ButtonSet.OK_CANCEL);
  if (rep.getSelectedButton() !== ui.Button.OK) return { ok: false, message: 'annulé' };
  const periode = pcPeriode_(rep.getResponseText(), aujourdhui);
  if (periode.erreur) return dire(periode.erreur);
  const forfaits = pvForfaits_(table.lignes);
  if (!pcLignes_(forfaits).length) return dire('Le tableau des temps par épaisseur de RÉGLAGES ATELIER est vide : il n’y a aucune ligne à comparer.');
  const r = pcComparer_(reg.lignes, forfaits, periode), t = pcTableau_(r, periode, aujourdhui);
  // l'onglet du résultat : créé au besoin, vidé, réécrit en entier
  let sh = ss.getSheetByName(SR_ONGLETS.comparer);
  if (!sh) sh = ss.insertSheet(SR_ONGLETS.comparer, ss.getSheets().length);
  const haut = Math.max(sh.getLastRow(), t.valeurs.length, PC_L.lig1), zone = sh.getRange(1, 1, haut, PC_L.nbCol);
  zone.clearDataValidations(); zone.clearContent();
  sh.getRange(1, 1, t.valeurs.length, PC_L.nbCol).setNumberFormat('@').setValues(t.valeurs);
  t.cases.forEach(l => sh.getRange(l, PC_L.colCase).setNumberFormat('General').insertCheckboxes().setValue(false));
  try {
    zone.setFontWeight('normal').setBackground(null).setFontColor('#000000');
    t.gras.forEach(l => sh.getRange(l, 1, 1, PC_L.nbCol).setFontWeight('bold'));
    sh.getRange(PC_L.ligEntetes, 1, 1, PC_L.nbCol).setBackground('#D9D9D9').setWrap(true);
    sh.getRange(PC_L.lig1, PC_L.colAvert, Math.max(1, t.valeurs.length - PC_L.lig1 + 1), 1).setWrap(true);
    sh.getRange(PC_L.ligEntetes, PC_L.colCle, haut - PC_L.ligEntetes + 1, 1).setFontColor('#999999');
    [[PC_L.colLibelle, 210], [PC_L.colActuelle, 100], [PC_L.colProposee, 100], [PC_L.colEcart, 70], [PC_L.colSeries, 80], [PC_L.colSeules, 150], [PC_L.colUnites, 110], [PC_L.colMinMax, 150],
      [PC_L.colAvert, 460], [PC_L.colCase, 80], [PC_L.colResultat, 420], [PC_L.colCle, 170]].forEach(x => sh.setColumnWidth(x[0], x[1]));
    sh.setFrozenRows(PC_L.ligEntetes);
  } catch (err) { console.error('comparer, présentation :', err && err.message); }
  try { if (sh.isSheetHidden()) sh.showSheet(); sh.activate(); } catch (err) { /* l'onglet reste où il est */ }
  const ecartees = r.ecartees.reduce((s, x) => s + x.numeros.length, 0);
  const message = r.prises + ' série(s) comptée(s), ' + ecartees + ' écartée(s), sur la période du ' + pcFr_(periode.debut) + ' au ' + pcFr_(periode.fin) + '.\n\n'
    + 'Le résultat est dans l’onglet ' + SR_ONGLETS.comparer + ' : ' + t.cases.length + ' ligne(s) ont une case « Appliquer ».\n'
    + 'Rien n’est changé dans RÉGLAGES ATELIER tant que tu ne coches pas une case.\n'
    + 'Le calcul part des valeurs actuelles : après avoir appliqué, relance le menu (il faut parfois plusieurs tours).'
    + (forfaits.problemes.length ? '\n\n⚠ ' + forfaits.problemes.slice(0, 3).join(' ; ') + '.' : '');
  ui.alert(PC_TITRE, message, ui.ButtonSet.OK);
  return { ok: true, message: message, resultat: r };
}
// UNE FRAPPE DANS L'ONGLET DU RÉSULTAT : seule une case « Appliquer » cochée fait quelque chose. Lancée par une saisie, cette
// fonction ne peut pas ouvrir de fenêtre : ce qu'elle a fait (ou refusé) est écrit sur la ligne, colonne « Résultat ».
// Rend { appliquees, refusees }.
function pcgSurEdition_(ss, sh, plage) {
  const bilan = { appliquees: 0, refusees: 0 };
  const c1 = plage.getColumn(), c2 = c1 + plage.getNumColumns() - 1;
  const l1 = Math.max(plage.getRow(), PC_L.lig1), l2 = Math.min(plage.getRow() + plage.getNumRows() - 1, sh.getLastRow());
  if (c1 > PC_L.colCase || c2 < PC_L.colCase || l2 < l1) return bilan;
  const aujourdhui = plgAujourdhui_();
  let verrou = null;
  try { verrou = LockService.getDocumentLock(); if (!verrou.tryLock(5000)) verrou = null; } catch (err) { verrou = null; }
  try {
    // toutes les cases de la plage sont relues (plusieurs cochées d'un coup : barre d'espace, collage)
    const v = sh.getRange(l1, 1, l2 - l1 + 1, PC_L.nbCol).getValues();
    v.forEach((r, i) => {
      const ligne = l1 + i, cle = pcCleLue_(r[PC_L.colCle - 1]);
      if (r[PC_L.colCase - 1] !== true || (cle && cle.fait)) return;      // pas cochée, ou déjà appliquée : rien
      const refuser = m => { bilan.refusees++; sh.getRange(ligne, PC_L.colCase).setValue(false); sh.getRange(ligne, PC_L.colResultat).setValue('⚠ Pas appliquée : ' + m); };
      if (!verrou) return refuser('quelqu’un d’autre lance une commande. Recoche dans une minute.');
      if (!cle) return refuser('cette ligne n’est pas lisible. Relance le menu « ' + PC_TITRE + '… ».');
      if (cle.jour !== aujourdhui) return refuser('ce résultat date du ' + pcFr_(cle.jour) + '. Relance le menu « ' + PC_TITRE + '… », puis coche.');
      if (!(cle.proposee > 0) || cle.proposee > PC_MAX_HEURES) return refuser('la valeur n’est pas un nombre d’heures plausible.');
      const table = pcgTable_(ss);
      if (!table) return refuser('le tableau des temps par épaisseur est introuvable dans RÉGLAGES ATELIER.');
      const forfaits = pvForfaits_(table.lignes), attendu = pcLignes_(forfaits).filter(x => x.cle === cle.cle)[0], i2 = pcLigneReglage_(table.lignes, cle.cle);
      if (!attendu || i2 < 0) return refuser('cette ligne n’existe plus dans RÉGLAGES ATELIER. Relance le menu.');
      if (pcBornes_(forfaits) !== cle.bornes) return refuser('les tranches d’épaisseur de RÉGLAGES ATELIER ont changé depuis le calcul. Relance le menu.');
      // la ligne du résultat a-t-elle été triée, déplacée ou retapée ? son libellé doit être celui de la clé
      if (plTexte_(r[PC_L.colLibelle - 1]) !== attendu.libelle) return refuser('la ligne ne correspond plus à son contrôle (onglet trié ou modifié). Relance le menu.');
      const actuelle = attendu.actuelle;
      if ((actuelle === null) !== (cle.actuelle === null) || (actuelle !== null && Math.abs(actuelle - cle.actuelle) > 1e-9)) {
        return refuser('la valeur de RÉGLAGES ATELIER a changé depuis le calcul (' + (actuelle === null ? 'vide' : pvFr_(actuelle)) + '). Relance le menu.');
      }
      table.sh.getRange(SR_R.lig1 + i2, PV_R.colHeures).setValue(pvFr_(cle.proposee));
      sh.getRange(ligne, PC_L.colCle).setValue(pcCle_(PC_FAIT, cle.cle, cle.proposee, cle.actuelle, cle.bornes));
      sh.getRange(ligne, PC_L.colResultat).setValue('✓ Appliquée le ' + pcFr_(aujourdhui) + ' : ' + pvFr_(cle.proposee) + ' h (avant : ' + (cle.actuelle === null ? 'vide' : pvFr_(cle.actuelle))
        + '). Pour revenir en arrière : retape l’ancienne valeur dans RÉGLAGES ATELIER.');
      bilan.appliquees++;
    });
  } finally { if (verrou) { try { verrou.releaseLock(); } catch (err) { /* déjà rendu */ } } }
  // UN SEUL recalcul, après toutes les écritures (une écriture du programme ne relance rien toute seule) : les séries ouvertes
  // reprennent leurs heures prévues avec les nouvelles valeurs. Coupé par Google : la frappe suivante dans le planning le refait.
  if (bilan.appliquees) {
    try { plgCalculerSeries_(ss, aujourdhui); } catch (err) { console.error('comparer, recalcul :', err && err.message); }
    try { ss.toast(bilan.appliquees + ' valeur(s) écrite(s) dans RÉGLAGES ATELIER ; les séries ouvertes sont recalculées. Relance le menu pour le tour suivant.', PC_TITRE, 10); } catch (err) { /* pas de message possible ici */ }
  }
  return bilan;
}

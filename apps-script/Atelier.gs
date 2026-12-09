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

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
const SR_ONGLETS = { series: 'SÉRIES', faites: 'SÉRIES FAITES', anciennes: 'ANCIENNES SÉRIES', reglages: 'RÉGLAGES ATELIER' };
// Les colonnes de SÉRIES. Les mêmes numéros sont écrits dans le serveur de l'appli (apps-script/Series.gs) : un test les compare.
const SR_TITRES = ['N°', 'Chantier', 'Type', 'Semaine souhaitée', 'État', 'Prévu (écrit par le programme)', 'Opérateur', 'Temps', 'Matériaux (montant)',
  'Commande portes', 'Commande vitrage', 'PDF', 'Demandée par', 'Validée par', 'Faite le', 'Remarque', 'Réf. (ne pas modifier)', 'Semaines prévues (ne pas modifier)'];
const SR_C = { numero: 1, chantier: 2, type: 3, semaine: 4, etat: 5, prevu: 6, operateur: 7, temps: 8, materiaux: 9, cdePortes: 10, cdeVitrage: 11,
  pdf: 12, demandee: 13, validee: 14, faiteLe: 15, remarque: 16, ref: 17, semaines: 18, nb: 18 };
// Lot 17 — la prévision de charge : sept colonnes de plus (la septième, « Reste à placer », depuis le lot 19), À LA FIN (les 18 premières sont partagées avec le serveur de l'appli).
// L'appli n'écrit que les deux premières (heures de la fiche, quantités) ; les quatre dernières sont écrites par le programme.
const SR_P = { heuresFiche: 19, quantites: 20, calcul: 21, heures: 22, jours: 23, places: 24, reste: 25, nb: 25 };
const SR_P_TITRES = ['Heures prévues (fiche de fab)', 'Quantités par Pd, vitrages et oculus (forfait) : « 8x90 + 4x68 + 6v + 2o »', 'Calcul des heures (fiche ou forfait ; vide : automatique)',
  'Heures (prévision, écrit par le programme)', 'Jours (prévision, écrit par le programme)', 'Jours placés (écrit par le programme)',
  'Reste à placer, en jours (écrit par le programme)'];
const SR_ETATS = { aValider: 'à valider', aPlanifier: 'à planifier', planifiee: 'planifiée', enCours: 'en cours', faite: 'faite', annulee: 'annulée' };
const SR_MASQUER_JOURS = 7;       // une série faite depuis 7 jours : sa ligne est masquée (elle se lit dans SÉRIES FAITES)
const SR_LIGNES_MAX = 5000;       // lignes lues dans SÉRIES, au plus
// RÉGLAGES ATELIER : B2 = l'environnement ; B3 = le lien « Nouvelle série » ; ligne 6 : A, B, C = LE préfixe des séries (« B »),
// son libellé et le dernier numéro donné (écrit par l'appli) ; à partir de la ligne 6 : E et G = les types (type, abréviation pour
// le planning). La colonne F reste vide : elle portait un préfixe par type, il n'y en a plus.
const SR_R = { ligEnv: 2, ligLien: 3, colValeur: 2, ligTitres: 5, lig1: 6, max: 60, colPrefixe: 1, colLibelle: 2, colDernier: 3, colType: 5, colAbrev: 7, nbCol: 7 };
const SR_PREFIXE = 'B';           // la seule lettre des numéros de série
// Les types proposés à Franck (08/12/2026), avec leur abréviation pour le planning : il les change lui-même dans RÉGLAGES ATELIER.
const SR_TYPES_DEFAUT = [['Huisseries', 'Huiss.'], ['Mobilier', 'Mob.'], ['Portes intérieures / blocs-portes', 'Portes'],
  ['Portes vitrées', 'P. vitr.'], ['Châssis vitrés', 'Châssis'], ['Gaines techniques', 'Gaines'], ['Ébrasements', 'Ébras.'],
  ['Plinthes', 'Plinthes'], ['Étagères', 'Étag.'], ['Aménagement de placard', 'Placard'], ['Socles', 'Socles'],
  ['Habillages / tablettes', 'Habill.'], ['Trappes', 'Trappes'], ['Menuiseries extérieures', 'Men. ext.'], ['Divers atelier', 'Divers']];
// Dans un onglet de semaine : J1 = titre, J2:O2 = en-têtes, J3 et N3 = les deux formules « À planifier » (4 colonnes + heures et jours) ;
// Q1, Q2:V2, Q3 = « Séries de la semaine » (6 colonnes) ; W et X = les deux cases de commande (lot 16 C) ; Z à AD = la charge de
// l'atelier (lot 17, écrite par le programme). Les colonnes I, P et Y restent vides. Les lignes 1 à 3 ne sont jamais supprimées.
const SR_S = { colAPlanifier: 10, nbAPlanifier: 6, colSemaine: 17, nbSemaine: 6, colCharge: 26, nbCharge: 5, ligTitre: 1, ligEntetes: 2, ligFormule: 3, lignesMiseEnForme: 300 };
const SR_ADRESSES = { PRODUCTION: 'https://chantiersloue.github.io/chantier-pro/', TEST: 'https://loue-essai.github.io/chantier-pro/' };
const SR_GRIS = '#9E9E9E', SR_FOND_ALERTE = '#F8D7DA';

// ══════════════════════════════════════════════════════════
// LES RÈGLES (aucun service de Google)
// ══════════════════════════════════════════════════════════
// Les types (lignes [type, abréviation]) : un type écrit deux fois ne compte qu'une fois
function srTypes_(lignes) {
  const vus = {}, liste = [];
  (lignes || []).forEach(l => {
    const type = plTexte_(l[0]);
    if (!type || vus[plNorm_(type)]) return;
    vus[plNorm_(type)] = true;
    liste.push({ type: type, abrev: plTexte_(l[1]) });
  });
  return liste;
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
// La série du registre écrite en tête d'une ligne de tâche, ou null. registre = { 'B0012': { numero, chantier, type } }
function srSerieDe_(ligne, registre) {
  const lu = srLireNumero_(ligne);
  return lu && registre && registre[lu.numero] ? registre[lu.numero] : null;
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
function srCalculer_(lignes, placements, aujourdhui, premiereSemaine) {
  const ecritures = [], remarques = [], masquer = [], vus = {};
  const limite = plDecaler_(aujourdhui, -SR_MASQUER_JOURS);
  (lignes || []).forEach((r, i) => {
    const ligne = i + 2, cel = c => r[c - 1];
    const ecrire = (col, valeur) => { if (plTexte_(cel(col)) !== plTexte_(valeur)) ecritures.push({ ligne: ligne, col: col, valeur: valeur }); };
    const etat = plNorm_(cel(SR_C.etat)), est = e => etat === plNorm_(e);
    const lu = srLireNumero_(cel(SR_C.numero));
    if (!r.some(x => plTexte_(x) !== '')) return;
    if (!lu || lu.reste) {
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
// Les deux formules d'un onglet de semaine (« 2026-S48 »). Écrites avec « ; » (Sheet en français) ; srgFormule_ les repose
// avec « , » si le Sheet est réglé sur une langue qui le demande.
function srFormules_(nomOnglet) {
  const s = "'" + SR_ONGLETS.series + "'!", col = n => String.fromCharCode(64 + n), plage = (a, b) => s + col(a) + '2:' + col(b);
  // « à planifier », OU placée EN PARTIE (« planifiée » ou « en cours », avec des jours prévus pas encore tous placés : Franck, 09/12/2026) ;
  // souhaitée pour cette semaine ou avant. Écrit sans nombre à virgule (« *100>1 ») : la formule vaut dans toutes les langues du Sheet.
  const etat = v => '(' + plage(SR_C.etat, SR_C.etat) + '="' + v + '")';
  const enPartie = '(' + etat(SR_ETATS.planifiee) + '+' + etat(SR_ETATS.enCours) + ')*((' + plage(SR_P.jours, SR_P.jours) + '-' + plage(SR_P.places, SR_P.places) + ')*100>1)';
  const cond = '(' + etat(SR_ETATS.aPlanifier) + '+' + enPartie + ')>0;' + plage(SR_C.semaine, SR_C.semaine) + '<="' + nomOnglet + '"';
  const filtre = (a, b) => 'FILTER(' + plage(a, b) + ';' + cond + ')';
  return {
    // les séries validées, pas encore placées, souhaitées pour cette semaine OU AVANT (un retard reste visible), les plus anciennes en haut ;
    // à semaine égale, dans l'ordre des numéros (les deux formules trient de la même façon : leurs lignes restent face à face)
    aPlanifier: '=IFNA(SORT(' + filtre(SR_C.numero, SR_C.semaine) + ';' + SR_C.semaine + ';TRUE;' + SR_C.numero + ';TRUE);"(aucune)")',
    // lot 17 : leurs heures prévues ; lot 19 : leur RESTE à placer, en jours (colonnes écrites par le programme), dans le même ordre
    aPlanifierHeures: '=IFNA(SORT(' + filtre(SR_P.heures, SR_P.heures) + ';' + filtre(SR_C.semaine, SR_C.semaine) + ';TRUE;' + filtre(SR_C.numero, SR_C.numero) + ';TRUE);"")',
    aPlanifierReste: '=IFNA(SORT(' + filtre(SR_P.reste, SR_P.reste) + ';' + filtre(SR_C.semaine, SR_C.semaine) + ';TRUE;' + filtre(SR_C.numero, SR_C.numero) + ';TRUE);"")',
    // les séries placées dans cette semaine (colonne technique « Semaines prévues »), avec leur état
    semaine: '=IFERROR(FILTER(' + plage(SR_C.numero, SR_C.prevu) + ';ISNUMBER(SEARCH("|' + nomOnglet + '|";' + plage(SR_C.semaines, SR_C.semaines) + ')));"(aucune)")',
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
  return o;
}
// Le registre : null si l'onglet SÉRIES n'existe pas (lot pas installé : rien ne change dans le planning)
function srgRegistre_(ss) {
  const sh = ss.getSheetByName(SR_ONGLETS.series);
  if (!sh) return null;
  const n = Math.min(SR_LIGNES_MAX, Math.max(0, sh.getLastRow() - 1));
  // lot 17 : les colonnes de la prévision sont lues avec les autres (un onglet plus étroit : ses lignes sont complétées par des vides)
  const large = Math.min(SR_P.nb, Math.max(SR_C.nb, sh.getMaxColumns()));
  const lignes = n ? sh.getRange(2, 1, n, large).getValues().map(r => { const l = r.slice(); while (l.length < SR_P.nb) l.push(''); return l; }) : [];
  const parNumero = {};
  lignes.forEach(r => {
    const lu = srLireNumero_(r[SR_C.numero - 1]);
    if (lu && !lu.reste && !parNumero[lu.numero]) parNumero[lu.numero] = { numero: lu.numero, chantier: plTexte_(r[SR_C.chantier - 1]), type: plTexte_(r[SR_C.type - 1]) };
  });
  return { sh: sh, lignes: lignes, parNumero: parNumero };
}
// Les réglages : { env, types, problemes } ; sans l'onglet, les valeurs proposées
function srgReglages_(ss) {
  const sh = ss.getSheetByName(SR_ONGLETS.reglages);
  if (!sh || sh.getLastRow() < SR_R.lig1) return { env: '', types: srTypes_(SR_TYPES_DEFAUT), problemes: [] };
  const v = sh.getRange(SR_R.lig1, 1, Math.min(SR_R.max, sh.getLastRow() - SR_R.lig1 + 1), SR_R.nbCol).getValues();
  const prefixe = plTexte_(v[0][SR_R.colPrefixe - 1]), problemes = [];
  if (prefixe.toUpperCase() !== SR_PREFIXE) problemes.push('le préfixe des séries (case A' + SR_R.lig1 + ') doit être « ' + SR_PREFIXE + ' » ; il vaut « ' + prefixe.slice(0, 10) + ' »');
  return { env: plTexte_(sh.getRange(SR_R.ligEnv, SR_R.colValeur).getValue()).toUpperCase(),
    types: srTypes_(v.map(r => [r[SR_R.colType - 1], r[SR_R.colAbrev - 1]])), problemes: problemes };
}
// Les semaines relues par le calcul : de la semaine PRÉCÉDENTE à la dernière créée. Un onglet illisible est sauté (et dit).
function srgSemaines_(ss, aujourdhui, remarques) {
  const depuis = plDecaler_(plLundi_(aujourdhui), -7), semaines = [];
  ss.getSheets().forEach(sh => {
    const lundi = plLundiDeNom_(sh.getName());
    if (!lundi || lundi < depuis) return;
    const nb = sh.getLastRow();
    // lot 17 : la zone de charge (à droite) est lue du même coup, pour n'être réécrite que si elle change
    const fin = SR_S.colCharge + SR_S.nbCharge - 1, large = Math.max(PL_S.nbCol, Math.min(fin, sh.getMaxColumns()));
    const valeurs = nb >= PL_S.lig1 ? sh.getRange(1, 1, nb, large).getValues() : null;
    const s = valeurs ? plLireSemaine_(valeurs) : null;
    if (s) {
      Object.defineProperty(s, 'feuille', { value: sh, enumerable: false });
      Object.defineProperty(s, 'zoneCharge', { value: large >= fin ? valeurs.map(r => r.slice(SR_S.colCharge - 1, fin)) : null, enumerable: false });
    }
    if (!s) { if (remarques) remarques.push('L’onglet « ' + sh.getName() + ' » n’est pas lisible : ses séries ne sont pas comptées (menu → Vérifier la semaine).'); return; }
    semaines.push(s);
  });
  return { semaines: semaines.sort((a, b) => (a.lundi < b.lundi ? -1 : 1)), premiere: plNomOnglet_(depuis) };
}
// Le calcul des états, écrit dans SÉRIES. options.masquer : masque aussi les lignes faites depuis 7 jours (commande et passage de nuit).
// Rend { ecrites, remarques }, ou null si le lot n'est pas installé. N'écrit que les cellules qui changent.
function srgCalculer_(ss, aujourdhui, options) {
  const reg = srgRegistre_(ss);
  if (!reg) return null;
  const remarques = [], lues = srgSemaines_(ss, aujourdhui, remarques);
  const placements = srPlacements_(lues.semaines, reg.parNumero);
  const r = srCalculer_(reg.lignes, placements, aujourdhui, lues.premiere);
  let ecrites = 0;
  if (r.ecritures.length) {
    // Juste avant d'écrire : les lignes sont-elles toujours à leur place (quelqu'un a pu trier, l'appli a pu ajouter une ligne) ?
    const n = reg.lignes.length, maintenant = reg.sh.getRange(2, 1, n, SR_C.nb).getValues();
    const meme = l => plTexte_(maintenant[l - 2][SR_C.numero - 1]) === plTexte_(reg.lignes[l - 2][SR_C.numero - 1]) && plTexte_(maintenant[l - 2][SR_C.ref - 1]) === plTexte_(reg.lignes[l - 2][SR_C.ref - 1]);
    if (!r.ecritures.every(e => meme(e.ligne))) { remarques.push('Le registre a bougé pendant le calcul : rien n’a été écrit cette fois, le prochain calcul rattrapera.'); return { ecrites: 0, remarques: remarques.concat(r.remarques) }; }
    r.ecritures.forEach(e => {
      const c = reg.sh.getRange(e.ligne, e.col);
      if (e.date) { const p = e.valeur.split('-').map(Number); c.setNumberFormat('dd/MM/yyyy').setValue(new Date(p[0], p[1] - 1, p[2])); }
      else c.setValue(e.valeur);
      ecrites++;
    });
  }
  // Lot 17 : la prévision de charge, APRÈS les états. Elle ne peut pas les empêcher : une panne est notée, rien de plus.
  let prevision = null;
  if (typeof pvgCalculer_ === 'function') {
    try { prevision = pvgCalculer_(ss, reg, lues, placements, r.ecritures); prevision.remarques.forEach(x => remarques.push(x)); }
    catch (err) { console.error('prévision de charge :', err && err.message); remarques.push('La prévision de charge n’a pas pu être calculée (' + String(err && err.message).slice(0, 100) + ').'); }
  }
  if (options && options.masquer && reg.lignes.length) {
    reg.sh.showRows(2, reg.lignes.length);
    srGroupes_(r.masquer).forEach(g => reg.sh.hideRows(g[0], g[1]));
  }
  return { ecrites: ecrites, masquees: r.masquer.length, remarques: remarques.concat(r.remarques), prevision: prevision };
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
// Les deux zones « À planifier » et « Séries de la semaine » d'un onglet de semaine. Posées si elles manquent ou si elles ont été
// abîmées ; jamais dans les 8 premières colonnes (le planning). Rend true si quelque chose a été (re)posé.
function srgPoserSemaine_(ss, sh) {
  if (!ss.getSheetByName(SR_ONGLETS.series)) return false;
  const nom = sh.getName();
  if (!plLundiDeNom_(nom)) return false;
  // Lot 16 C : à droite de « Séries de la semaine », les deux cases de commande (seulement si les commandes d'atelier sont installées)
  let commandes = false;
  try { commandes = cdgPoserSemaine_(ss, sh); } catch (err) { console.error('srgPoserSemaine_, commandes :', err && err.message); }
  const f = srFormules_(nom), a = SR_S.colAPlanifier, b = SR_S.colSemaine;
  const attendu = [[a, f.aPlanifier], [a + 4, f.aPlanifierHeures], [a + 5, f.aPlanifierReste], [b, f.semaine]];
  const normal = t => String(t).replace(/[;,]/g, ';');
  const enPlace = attendu.every(x => normal(sh.getRange(SR_S.ligFormule, x[0]).getFormula()) === normal(x[1]));
  if (enPlace) return commandes;
  const premiere = !sh.getRange(SR_S.ligEntetes, a).getValue();
  sh.getRange(SR_S.ligTitre, a).setValue('SÉRIES À PLANIFIER, en entier ou pour leur reste (souhaitées pour cette semaine ou avant — en rouge : en retard)').setFontWeight('bold');
  sh.getRange(SR_S.ligEntetes, a, 1, SR_S.nbAPlanifier).setValues([['N°', 'Chantier', 'Type', 'Souhaitée', 'Heures', 'Reste (j)']]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
  sh.getRange(SR_S.ligTitre, b).setValue('SÉRIES DE LA SEMAINE (en gris : faite)').setFontWeight('bold');
  sh.getRange(SR_S.ligEntetes, b, 1, SR_S.nbSemaine).setValues([['N°', 'Chantier', 'Type', 'Souhaitée', 'État', 'Prévu']]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
  srgFormule_(sh.getRange(SR_S.ligFormule, a), f.aPlanifier);
  srgFormule_(sh.getRange(SR_S.ligFormule, a + 4), f.aPlanifierHeures);
  srgFormule_(sh.getRange(SR_S.ligFormule, a + 5), f.aPlanifierReste);
  srgFormule_(sh.getRange(SR_S.ligFormule, b), f.semaine);
  if (premiere) {
    try {
      [a, a + 3, b, b + 3, b + 4].forEach(c => sh.setColumnWidth(c, 90));
      [a + 1, a + 2, b + 1, b + 2].forEach(c => sh.setColumnWidth(c, 170));
      [a + 4, a + 5].forEach(c => sh.setColumnWidth(c, 70));
      sh.setColumnWidth(b + 5, 260); sh.setColumnWidth(a - 1, 30); sh.setColumnWidth(b - 1, 30);
      const n = SR_S.lignesMiseEnForme, col = c => String.fromCharCode(64 + c);
      const zoneA = sh.getRange(SR_S.ligFormule, a, n, SR_S.nbAPlanifier), zoneB = sh.getRange(SR_S.ligFormule, b, n, SR_S.nbSemaine);
      zoneA.setWrap(false); zoneB.setWrap(false);
      // Mises en forme écrites sans séparateur de valeurs (« * » = ET) : elles valent dans toutes les langues du Sheet
      const retard = SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=($' + col(a + 3) + SR_S.ligFormule + '<>"")*($' + col(a + 3) + SR_S.ligFormule + '<"' + nom + '")')
        .setFontColor(PL_ROUGE).setBold(true).setRanges([zoneA]).build();
      const faite = SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$' + col(b + 4) + SR_S.ligFormule + '="' + SR_ETATS.faite + '"')
        .setFontColor(SR_GRIS).setRanges([zoneB]).build();
      sh.setConditionalFormatRules(sh.getConditionalFormatRules().concat([retard, faite]));
      // Avertissement seulement : personne n'est bloqué, mais Google prévient avant d'écrire sur les formules
      sh.getRange(SR_S.ligTitre, a, SR_S.ligFormule, b + SR_S.nbSemaine - a).protect().setDescription('Séries d’atelier : zone remplie par formule').setWarningOnly(true);
    } catch (err) { console.error('srgPoserSemaine_, présentation :', err && err.message); }
  }
  return true;
}
// Installer les séries (une seule fois) : crée ce qui manque, ne remplace JAMAIS un onglet qui existe. Rend les lignes du bilan.
function srgInstaller_(ss) {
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
    fa.getRange(1, 1, 1, SR_C.remarque).setValues([SR_TITRES.slice(0, SR_C.remarque)]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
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
  // Les deux zones de chaque semaine déjà créée
  let posees = 0;
  ss.getSheets().forEach(sh => { if (plLundiDeNom_(sh.getName()) && srgPoserSemaine_(ss, sh)) posees++; });
  faits.push(posees ? '✅ « À planifier » et « Séries de la semaine » posées à droite de ' + posees + ' semaine(s).' : '• Les semaines ont déjà leurs deux zones (ou il n’y a pas encore de semaine).');
  // Lot 17 : les colonnes et les réglages de la prévision de charge (ajoutés s'ils manquent, jamais remplacés)
  if (typeof pvgInstaller_ === 'function') pvgInstaller_(ss).forEach(x => faits.push(x));
  if (!ss.getSheetByName(SR_ONGLETS.anciennes)) faits.push('• Onglet ' + SR_ONGLETS.anciennes + ' : pas encore là (l’historique s’importe à la main, voir la procédure).');
  return faits;
}

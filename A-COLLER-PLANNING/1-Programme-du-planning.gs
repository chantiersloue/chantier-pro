/**
 * @OnlyCurrentDoc
 */
// PLANNING LOUÉ — programme du planning, à coller dans le Sheet « Planning Loué » (Extensions → Apps Script).
// NE PAS MODIFIER ICI : fichier fabriqué par outils/construire-planning.js — empreinte 3ebc1931a6

// ─────────────── Regles.gs ───────────────
// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — LES RÈGLES (lot 11.1)
//
// Ce fichier ne touche à AUCUN service de Google : seulement des calculs sur des textes et des tableaux. Il est recopié
// tel quel en tête des deux programmes du planning (outils/construire-planning.js) :
//   - le programme du planning, attaché au Sheet « Planning Loué » (Planning.gs) ;
//   - le programme de publication, à part, dans le compte de Loué (Publication.gs).
// Tout ce qui est ici est testé sans Google : tests/lot11-regles.test.js.
//
// LA FORME D'UNE SEMAINE (solution « une case par jour », jamais de cases collées : rien ne peut se dérégler) :
//   - un onglet par semaine, nommé « 2026-S48 » ;
//   - un gars de la pose = une ligne (une case par jour), plus une ligne fine « véhicule du jour » ;
//   - un gars de l'atelier = une ligne (une case par jour, jusqu'à 4 tâches l'une sous l'autre) ;
//   - un seul chantier dans la journée = il est seul dans la case ; une journée coupée = les chantiers l'un sous l'autre,
//     chacun précédé de sa part (¼, ½, ¾) : on tape « 901 + 903 », le programme écrit « ½ 901 LES TILLEULS » et
//     « ½ 903 LES LILAS » ;
//   - la colonne H (cachée) dit ce qu'est chaque ligne : c'est elle que lisent les programmes.
// Aucun nom réel, aucun identifiant dans ce fichier : le dépôt est public.
// ═══════════════════════════════════════════════════════════════════════════════
const PL_VERSION = 'Planning Loué 1.0';
const PL_JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'];
// Les « autres cas » (décision de Franck du 18/11/2026). « Absent » pour toute absence dont le motif ne se dit pas.
const PL_CAS = ['Absent', 'Congés', 'RTT', 'Récupération', 'École', 'Formation', 'Férié', 'Atelier', 'Bureau', 'SAV / divers'];
// Ceux qui ne sont PAS recopiés dans la semaine suivante (une absence d'une semaine n'est pas celle de la suivante)
const PL_CAS_NON_RECOPIES = ['Absent', 'Congés', 'RTT', 'Récupération', 'École', 'Formation', 'Férié'];
// Mots à ne jamais écrire dans le planning (santé) : la case passe en rouge. Un filet, pas une garantie.
const PL_MOTS_A_EVITER = ['arret', 'malade', 'maladie', 'accident', 'accidente', 'hopital', 'hospitalise', 'hospitalisation', 'medecin', 'medical',
  'operation', 'opere', 'chirurgie', 'blesse', 'blessure', 'depression', 'grossesse', 'enceinte', 'covid', 'grippe', 'cancer', 'handicap', 'psy', 'at', 'mp'];
const PL_ONGLETS = { listes: 'LISTES', salaries: 'SALARIÉS', affiche: 'AFFICHE A3', appli: 'APPLI', historique: 'HISTORIQUE', absences: 'ABSENCES' };
// Un onglet de semaine : lignes et colonnes fixes
const PL_S = { ligTitre: 1, ligPublier: 2, ligEntetes: 3, lig1: 4, colVehicule: 1, colNom: 2, colJour1: 3, colMarque: 8, nbCol: 8,
  colCase: 2, colEtat: 3 };   // ligne 2 : A2 = « Publier pour les gars », B2 = la case à cocher, C2 = l'état
// Ce que dit la colonne H de chaque ligne
const PL_M = { titre: 'T', pose: 'P', vehicule: 'V', atelier: 'A' };
const PL_MAX_POSE = 20, PL_MAX_ATELIER = 7;        // au-delà, l'affiche A3 n'est plus lisible
const PL_PARTS = { 1: '¼', 2: '½', 3: '¾' };       // en quarts de journée
const PL_SEPARATEUR_AFFICHE = ' / ';
const PL_RECOPIER_CHANTIERS = true;                // « Créer la semaine suivante » recopie les chantiers de chacun (pas les absences)

// ── Textes ──
function plTexte_(v) { return v === null || v === undefined ? '' : String(v).replace(/\r/g, '').replace(/[ \t ]+/g, ' ').trim(); }
// Pour comparer : sans majuscules ni accents
function plNorm_(v) { return plTexte_(v).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function plDeux_(n) { return (n < 10 ? '0' : '') + n; }
// Empreinte courte d'un texte (pour savoir si une semaine a changé depuis sa publication)
function plEmpreinte_(t) {
  let h = 5381;
  const s = String(t);
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36) + '-' + s.length.toString(36);
}

// ── Dates : un jour s'écrit « AAAA-MM-JJ » (comparable comme un texte, aucun piège de fuseau horaire) ──
function plEstIso_(t) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(t))) return false;
  const p = String(t).split('-').map(Number), d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  return d.getUTCFullYear() === p[0] && d.getUTCMonth() === p[1] - 1 && d.getUTCDate() === p[2];
}
function plDate_(iso) { const p = iso.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])); }
function plIso_(d) { return d.getUTCFullYear() + '-' + plDeux_(d.getUTCMonth() + 1) + '-' + plDeux_(d.getUTCDate()); }
function plDecaler_(iso, jours) { const d = plDate_(iso); d.setUTCDate(d.getUTCDate() + jours); return plIso_(d); }
// Le lundi de la semaine d'un jour
function plLundi_(iso) { const j = (plDate_(iso).getUTCDay() + 6) % 7; return plDecaler_(iso, -j); }
// Numéro de semaine (norme ISO 8601, celle des calendriers français) : { annee, semaine }. L'année est celle du JEUDI.
function plSemaine_(iso) {
  const jeudi = plDecaler_(plLundi_(iso), 3), annee = Number(jeudi.slice(0, 4));
  const premierLundi = plLundi_(annee + '-01-04');   // le 4 janvier est toujours dans la semaine 1
  return { annee: annee, semaine: 1 + Math.round((plDate_(plLundi_(iso)) - plDate_(premierLundi)) / (7 * 86400000)) };
}
// « 2026-S48 »
function plNomOnglet_(lundi) { const s = plSemaine_(lundi); return s.annee + '-S' + plDeux_(s.semaine); }
// Le lundi d'un onglet « 2026-S48 » ; '' si le nom n'est pas celui d'une semaine qui existe (2025 n'a pas de semaine 53)
function plLundiDeNom_(nom) {
  const m = /^(\d{4})-S(\d{2})$/.exec(plTexte_(nom));
  if (!m) return '';
  const annee = Number(m[1]), sem = Number(m[2]);
  if (sem < 1 || sem > 53) return '';
  const lundi = plDecaler_(plLundi_(annee + '-01-04'), (sem - 1) * 7), s = plSemaine_(lundi);
  return s.annee === annee && s.semaine === sem ? lundi : '';
}
function plJjmm_(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7); }
// « Semaine 48 — du 23 au 27/11/2026 » ; à cheval sur deux mois ou deux années, tout est écrit
function plTitre_(lundi) {
  const v = plDecaler_(lundi, 4), s = plSemaine_(lundi);
  const debut = lundi.slice(0, 4) !== v.slice(0, 4) ? plJjmm_(lundi) + '/' + lundi.slice(0, 4)
    : lundi.slice(5, 7) !== v.slice(5, 7) ? plJjmm_(lundi) : lundi.slice(8, 10);
  return 'Semaine ' + s.semaine + ' — du ' + debut + ' au ' + plJjmm_(v) + '/' + v.slice(0, 4);
}
// Nom du PDF publié : « Planning S48 du 23 au 27-11 » (pas de « / » dans un nom de fichier)
function plNomFichier_(lundi) {
  const v = plDecaler_(lundi, 4), s = plSemaine_(lundi), jm = iso => iso.slice(8, 10) + '-' + iso.slice(5, 7);
  return 'Planning S' + plDeux_(s.semaine) + ' du ' + (lundi.slice(5, 7) !== v.slice(5, 7) ? jm(lundi) : lundi.slice(8, 10)) + ' au ' + jm(v);
}
function plEntetes_(lundi) {
  return ['Véhicule', 'Nom'].concat(PL_JOURS.map((j, i) => j + ' ' + plJjmm_(plDecaler_(lundi, i))));
}

// ── Les listes ──
// chantiers = [{ numero, nom, court }] ; rend ce qu'il faut pour compléter une saisie
function plIndex_(chantiers, cas) {
  const parNumero = {}, libelles = [];
  (chantiers || []).forEach(c => {
    const numero = plTexte_(c.numero), nom = plTexte_(c.nom);
    if (!numero || !nom) return;
    const libelle = numero + ' ' + nom;
    // un numéro en double : aucun des deux ne sert à compléter (on ne devine pas)
    const deja = parNumero[plNorm_(numero)];
    if (deja) { deja.double = true; const i = libelles.indexOf(deja.libelle); if (i > -1) libelles.splice(i, 1); return; }
    parNumero[plNorm_(numero)] = { numero: numero, nom: nom, court: plTexte_(c.court), libelle: libelle };
    libelles.push(libelle);
  });
  return { parNumero: parNumero, libelles: libelles, cas: (cas || PL_CAS).slice() };
}
// Le numéro de chantier d'une ligne de texte : son PREMIER MOT, s'il est exactement un numéro connu (« 90 » ≠ « 901 »)
function plNumero_(ligne, index) {
  const mot = plNorm_(ligne).split(' ')[0] || '', c = index.parNumero[mot];
  return c && !c.double ? c.numero : '';
}
// Complète UN morceau : « 901 » → « 901 LES TILLEULS » ; « cong » → « Congés » ; sinon le texte, tel quel
function plCompleterMorceau_(texte, index) {
  const t = plTexte_(texte), n = plNorm_(t);
  if (!t) return '';
  // 1. exactement un numéro de la liste (seul, ou suivi de n'importe quoi : c'est le numéro qui compte)
  const c = index.parNumero[n.split(' ')[0]];
  if (c && !c.double && (n === plNorm_(c.numero) || plNorm_(c.libelle).indexOf(n) === 0)) return c.libelle;
  if (c && !c.double) return t;                                   // « 901 pose des plinthes » : gardé tel quel
  // 2. un « autre cas », écrit en entier ou par son début (3 lettres au moins), sans se soucier des accents
  const cas = index.cas.filter(x => plNorm_(x) === n);
  if (cas.length === 1) return cas[0];
  if (n.length >= 3) { const debut = index.cas.filter(x => plNorm_(x).indexOf(n) === 0); if (debut.length === 1) return debut[0]; }
  // 3. le seul chantier dont « N° NOM » commence par ce qui est tapé (2 caractères au moins)
  if (n.length >= 2) { const debut = index.libelles.filter(l => plNorm_(l).indexOf(n) === 0); if (debut.length === 1) return debut[0]; }
  return t;
}
// La part écrite en tête d'un morceau : « ½ », « 1/2 », « 3/4 »… → nombre de quarts (0 : pas de part écrite)
function plPart_(texte) {
  const t = plTexte_(texte);
  const m = /^(¼|½|¾|1\/4|1\/2|2\/4|3\/4)\s+(.+)$/.exec(t) || /^(¼|½|¾)(.+)$/.exec(t);
  if (!m) return { quarts: 0, texte: t };
  const q = { '¼': 1, '1/4': 1, '½': 2, '1/2': 2, '2/4': 2, '¾': 3, '3/4': 3 }[m[1]];
  return { quarts: q, texte: plTexte_(m[2]) };
}
// Les morceaux d'une case RANGÉE : un par ligne (c'est ainsi que le programme les écrit)
function plMorceaux_(valeur) {
  return String(valeur === null || valeur === undefined ? '' : valeur).replace(/\r/g, '').split('\n').map(plTexte_).filter(Boolean);
}
// Les morceaux d'une SAISIE : en plus des lignes, « + » et « ; » séparent deux chantiers. Avec précaution, pour ne jamais
// abîmer un texte (« 901 R+1 », un chantier « RÉSIDENCE A+B ») :
//   - une ligne qui est, en entier, un chantier ou un cas de la liste n'est jamais coupée ;
//   - « + » sépare s'il est entouré d'espaces (« 901 + 903 ») ; collé (« 901+903 »), seulement si CHAQUE morceau est un numéro connu ;
//   - « ; » sépare toujours.
function plDecouperSaisie_(valeur, index) {
  const connus = {};
  index.libelles.concat(index.cas).forEach(l => { connus[plNorm_(l)] = true; });
  const estNumero = p => { const c = index.parNumero[plNorm_(plPart_(p).texte)]; return !!c && !c.double; };
  const morceaux = [];
  plMorceaux_(valeur).forEach(ligne => {
    if (connus[plNorm_(plPart_(ligne).texte)]) { morceaux.push(ligne); return; }
    let pieces = ligne.split(/\s+\+\s+|\s*;\s*/).map(plTexte_).filter(Boolean);
    if (pieces.length === 1 && ligne.indexOf('+') > -1) {
      const serres = ligne.split('+').map(plTexte_).filter(Boolean);
      if (serres.length > 1 && serres.every(estNumero)) pieces = serres;
    }
    pieces.forEach(p => morceaux.push(p));
  });
  return morceaux;
}
// Ce que contient une case : { morceaux: [{ quarts, texte, numero }], probleme }
function plLireCase_(valeur, index) {
  const morceaux = plMorceaux_(valeur).map(m => { const p = plPart_(m); return { quarts: p.quarts, texte: p.texte, numero: plNumero_(p.texte, index) }; });
  const total = morceaux.reduce((s, m) => s + m.quarts, 0);
  let probleme = '';
  if (morceaux.length > 4) probleme = 'plus de 4 morceaux dans la journée';
  else if (total > 4) probleme = 'les parts dépassent la journée';
  else if (morceaux.length > 1 && morceaux.some(m => !m.quarts)) probleme = 'un morceau n’a pas sa part (¼, ½, ¾)';
  return { morceaux: morceaux, probleme: probleme };
}
// Ce qu'on écrit dans la case à partir de ce qui a été tapé. Ne refuse JAMAIS : au pire, le texte est rendu tel quel.
//   « 901 »            → « 901 LES TILLEULS »                       (un seul chantier : toute la case)
//   « 901 + 903 »      → « ½ 901 LES TILLEULS » / « ½ 903 LES LILAS »
//   « 1/4 901 + 903 »  → « ¼ 901 … » / « ¾ 903 … »                  (les parts manquantes se partagent le reste)
//   3 morceaux → ½ + ¼ + ¼ ; 4 morceaux → ¼ chacun
function plCompleter_(valeur, index) {
  const brut = plDecouperSaisie_(valeur, index);
  if (!brut.length) return '';
  const m = brut.map(x => { const p = plPart_(x); return { quarts: p.quarts, texte: plCompleterMorceau_(p.texte, index) }; }).filter(x => x.texte);
  if (!m.length) return '';
  if (m.length === 1) return (m[0].quarts ? PL_PARTS[m[0].quarts] + ' ' : '') + m[0].texte;
  if (m.length <= 4) {
    const donnes = m.reduce((s, x) => s + x.quarts, 0), sans = m.filter(x => !x.quarts);
    if (sans.length === m.length) {
      ({ 2: [2, 2], 3: [2, 1, 1], 4: [1, 1, 1, 1] })[m.length].forEach((q, i) => { m[i].quarts = q; });
    } else if (sans.length) {
      const reste = 4 - donnes;
      // le reste se partage en parts égales s'il tombe juste ; sinon rien n'est inventé
      if (reste >= sans.length && reste % sans.length === 0) sans.forEach(x => { x.quarts = reste / sans.length; });
    }
  }
  return m.map(x => (x.quarts && PL_PARTS[x.quarts] ? PL_PARTS[x.quarts] + ' ' : '') + x.texte).join('\n');
}
// Un mot à éviter dans une case ? Rend le mot trouvé, ou ''. Une ligne qui est un chantier de la liste n'est pas regardée
// (un chantier peut s'appeler « RÉSIDENCE DE L'HÔPITAL »).
function plMotAEviter_(valeur, index) {
  const libelles = {};
  index.libelles.forEach(l => { libelles[plNorm_(l)] = true; });
  let trouve = '';
  plMorceaux_(valeur).forEach(m => {
    const texte = plPart_(m).texte;
    if (trouve || libelles[plNorm_(texte)]) return;
    const mots = plNorm_(texte).split(/[^a-z0-9]+/).filter(Boolean);
    const mot = mots.filter(x => PL_MOTS_A_EVITER.indexOf(x) > -1)[0];
    if (mot) trouve = mot;
  });
  return trouve;
}

// ── Le modèle d'une semaine ──
// Lit le tableau de valeurs d'un onglet de semaine (toutes ses lignes, 8 colonnes au moins). Rend null s'il n'est pas lisible.
//   { lundi, publier, etat, pose: [{ nom, vehicule, jours[5], vehiculesJour[5] }], atelier: [{ nom, jours[5] }] }
function plLireSemaine_(valeurs) {
  const v = valeurs || [], cel = (l, c) => plTexte_((v[l - 1] || [])[c - 1]);
  const brut = (l, c) => { const x = (v[l - 1] || [])[c - 1]; return x === null || x === undefined ? '' : String(x).replace(/\r/g, '').trim(); };
  const lundi = cel(PL_S.ligTitre, PL_S.colMarque);
  if (!plEstIso_(lundi) || plLundi_(lundi) !== lundi) return null;
  const s = { lundi: lundi, publier: (v[PL_S.ligPublier - 1] || [])[PL_S.colCase - 1] === true, etat: cel(PL_S.ligPublier, PL_S.colEtat), pose: [], atelier: [] };
  const lignesDe = {};   // nom (sans majuscules ni accents) → numéro de sa ligne dans l'onglet ; 0 si le nom y est deux fois
  const jours = l => PL_JOURS.map((_, i) => brut(l, PL_S.colJour1 + i));
  for (let l = PL_S.lig1; l <= v.length; l++) {
    const marque = cel(l, PL_S.colMarque);
    if (marque === PL_M.pose || marque === PL_M.atelier) { const n = plNorm_(cel(l, PL_S.colNom)); if (n) lignesDe[n] = lignesDe[n] === undefined ? l : 0; }
    if (marque === PL_M.pose) s.pose.push({ nom: cel(l, PL_S.colNom), vehicule: cel(l, PL_S.colVehicule), jours: jours(l), vehiculesJour: ['', '', '', '', ''] });
    else if (marque === PL_M.vehicule && s.pose.length) s.pose[s.pose.length - 1].vehiculesJour = jours(l).map(plTexte_);
    else if (marque === PL_M.atelier) s.atelier.push({ nom: cel(l, PL_S.colNom), jours: jours(l) });
    // Une ligne qui contient quelque chose mais dont le repère (colonne H) manque ou est inconnu : l'onglet n'est PAS lisible.
    // On ne devine pas (une semaine lue à moitié serait publiée à moitié).
    else if (marque !== PL_M.titre && marque !== PL_M.vehicule && (v[l - 1] || []).slice(0, 7).some(x => plTexte_(x) !== '')) return null;
  }
  Object.defineProperty(s, 'lignesDe', { value: lignesDe, enumerable: false });   // à part : n'entre ni dans la grille ni dans l'empreinte
  return s;
}
// Pourquoi un onglet de semaine n'est pas lisible, en clair ('' s'il l'est) : pour le dire à Franck au lieu de « illisible »
function plPourquoiIllisible_(valeurs) {
  const v = valeurs || [], cel = (l, c) => plTexte_((v[l - 1] || [])[c - 1]);
  const lundi = cel(PL_S.ligTitre, PL_S.colMarque);
  if (!plEstIso_(lundi) || plLundi_(lundi) !== lundi) return 'la date de la semaine (colonne H, cachée, ligne 1) a été effacée ou changée';
  const connues = [PL_M.titre, PL_M.pose, PL_M.vehicule, PL_M.atelier];
  let reperes = 0;
  for (let l = PL_S.lig1; l <= v.length; l++) if (connues.indexOf(cel(l, PL_S.colMarque)) > -1) reperes++;
  if (!reperes && v.length >= PL_S.lig1) return 'les repères des lignes (colonne H, cachée) ont été effacés : restaure l’onglet par Fichier → Historique des versions';
  for (let l = PL_S.lig1; l <= v.length; l++) {
    if (connues.indexOf(cel(l, PL_S.colMarque)) > -1) continue;
    const texte = (v[l - 1] || []).slice(0, 7).map(plTexte_).filter(Boolean)[0];
    if (texte) return 'la ligne ' + l + ' (« ' + texte.slice(0, 30) + ' ») n’est pas une ligne du planning : efface-la (une note se met ailleurs ; un gars s’ajoute par le menu « Ajouter un gars »)';
  }
  return '';
}
// Le tableau de valeurs à écrire dans l'onglet, à partir du modèle (l'inverse de plLireSemaine_)
function plGrilleSemaine_(s) {
  const vide = () => ['', '', '', '', '', '', '', ''];
  const lignes = [], ligne = (a, b, jours, marque) => { const l = vide(); l[0] = a; l[1] = b; (jours || []).forEach((x, i) => { l[2 + i] = x; }); l[7] = marque; return l; };
  const titre = vide(); titre[0] = 'PLANNING LOUÉ'; titre[1] = plTitre_(s.lundi); titre[7] = s.lundi; lignes.push(titre);
  const pub = vide(); pub[0] = 'Publier pour les gars'; pub[1] = s.publier === true; pub[2] = s.etat || 'Pas encore publié'; pub[7] = PL_VERSION; lignes.push(pub);
  const ent = plEntetes_(s.lundi).concat(['']); lignes.push(ent);
  lignes.push(ligne('POSE', '', null, PL_M.titre));
  s.pose.forEach(g => {
    lignes.push(ligne(g.vehicule, g.nom, g.jours, PL_M.pose));
    lignes.push(ligne('', 'véhicule du jour', g.vehiculesJour, PL_M.vehicule));
  });
  lignes.push(ligne('ATELIER', '', null, PL_M.titre));
  s.atelier.forEach(g => { lignes.push(ligne('', g.nom, g.jours, PL_M.atelier)); });
  return lignes;
}
// Ordre alphabétique des gars, sans se soucier des accents ni des majuscules
function plTrier_(gars) { return gars.slice().sort((a, b) => plNorm_(a.nom).localeCompare(plNorm_(b.nom))); }   // tri stable : deux noms égaux gardent leur ordre

// La semaine SUIVANTE, à partir d'une semaine : mêmes gars, mêmes véhicules de la semaine ; les chantiers de chacun sont
// recopiés (on ne change que ce qui bouge), SAUF les absences, congés, école, formation et fériés ; le véhicule du jour
// (une exception) n'est pas recopié. La case « Publier » repart décochée.
// estSerie (lot 16, facultatif) : dit si une ligne de tâche d'atelier porte un numéro de série ; ces lignes-là ne sont pas
// recopiées (la série se replace à la main), les autres tâches de la case le sont.
function plSemaineSuivante_(s, index, estSerie) {
  const sansSeries = valeur => (typeof estSerie === 'function' ? plMorceaux_(valeur).filter(l => !estSerie(l)).join('\n') : valeur);
  const garder = valeur => {
    if (!PL_RECOPIER_CHANTIERS) return '';
    const lus = plLireCase_(valeur, index).morceaux;
    const interdits = PL_CAS_NON_RECOPIES.map(plNorm_);
    if (lus.some(m => interdits.indexOf(plNorm_(m.texte)) > -1)) return '';   // la journée entière est vidée : à ressaisir
    return plTexte_(valeur) ? String(valeur).replace(/\r/g, '').trim() : '';
  };
  return { lundi: plDecaler_(s.lundi, 7), publier: false, etat: '',
    pose: s.pose.map(g => ({ nom: g.nom, vehicule: g.vehicule, jours: g.jours.map(garder), vehiculesJour: ['', '', '', '', ''] })),
    atelier: s.atelier.map(g => ({ nom: g.nom, jours: g.jours.map(j => garder(sansSeries(j))) })) };
}
// Ajouter un gars (équipe : 'pose' ou 'atelier'), à sa place dans l'ordre alphabétique. Rend { ok, message, semaine }.
function plAjouterGars_(s, nom, equipe, vehicule) {
  const n = plTexte_(nom);
  if (!n) return { ok: false, message: 'Écris d’abord le nom du gars (prénom et initiale du nom).' };
  if (s.pose.concat(s.atelier).some(g => plNorm_(g.nom) === plNorm_(n))) return { ok: false, message: '« ' + n + ' » est déjà dans cette semaine.' };
  if (equipe === 'atelier') {
    if (s.atelier.length >= PL_MAX_ATELIER) return { ok: false, message: 'Déjà ' + PL_MAX_ATELIER + ' gars à l’atelier : l’affiche A3 ne serait plus lisible.' };
    s.atelier = plTrier_(s.atelier.concat([{ nom: n, jours: ['', '', '', '', ''] }]));
  } else {
    if (s.pose.length >= PL_MAX_POSE) return { ok: false, message: 'Déjà ' + PL_MAX_POSE + ' gars à la pose : l’affiche A3 ne serait plus lisible.' };
    s.pose = plTrier_(s.pose.concat([{ nom: n, vehicule: plTexte_(vehicule), jours: ['', '', '', '', ''], vehiculesJour: ['', '', '', '', ''] }]));
  }
  return { ok: true, message: '« ' + n + ' » est ajouté (' + (equipe === 'atelier' ? 'atelier' : 'pose') + ').', semaine: s };
}
// Retirer un gars. Rend { ok, message, semaine, avaitDesSaisies }.
function plRetirerGars_(s, nom) {
  const n = plNorm_(nom), dans = l => l.filter(g => plNorm_(g.nom) === n);
  const trouves = dans(s.pose).concat(dans(s.atelier));
  if (!trouves.length) return { ok: false, message: '« ' + plTexte_(nom) + ' » n’est pas dans cette semaine.' };
  const saisies = trouves.some(g => g.jours.some(j => plTexte_(j)));
  s.pose = s.pose.filter(g => plNorm_(g.nom) !== n);
  s.atelier = s.atelier.filter(g => plNorm_(g.nom) !== n);
  return { ok: true, message: '« ' + plTexte_(nom) + ' » est retiré de cette semaine.', semaine: s, avaitDesSaisies: saisies };
}
// Ce que « Vérifier la semaine » trouve : la semaine remise d'aplomb (saisies complétées, gars triés), et la liste des remarques
function plVerifier_(s, index) {
  const remarques = [], noms = {};
  const voir = (g, equipe) => {
    const cle = plNorm_(g.nom);
    if (!cle) remarques.push('Une ligne ' + equipe + ' n’a pas de nom.');
    else if (noms[cle]) remarques.push('« ' + g.nom + ' » est écrit deux fois.');
    noms[cle] = true;
    g.jours = g.jours.map((valeur, i) => {
      const propre = equipe === 'atelier' ? plMorceaux_(valeur).join('\n') : plCompleter_(valeur, index);
      const ou = (g.nom || '?') + ', ' + PL_JOURS[i].toLowerCase();
      const mot = plMotAEviter_(propre, index);
      if (mot) remarques.push(ou + ' : le mot « ' + mot + ' » ne doit pas être écrit dans le planning (écris « Absent »).');
      if (equipe === 'atelier') { if (plMorceaux_(propre).length > 4) remarques.push(ou + ' : plus de 4 tâches dans la journée.'); return propre; }
      const lu = plLireCase_(propre, index);
      if (lu.probleme) remarques.push(ou + ' : ' + lu.probleme + '.');
      lu.morceaux.forEach(m => { if (!m.numero && index.cas.map(plNorm_).indexOf(plNorm_(m.texte)) < 0) remarques.push(ou + ' : « ' + m.texte + ' » n’est pas dans la liste (accepté tel quel).'); });
      return propre;
    });
  };
  s.pose.forEach(g => voir(g, 'pose'));
  s.atelier.forEach(g => voir(g, 'atelier'));
  s.pose = plTrier_(s.pose); s.atelier = plTrier_(s.atelier);
  return { semaine: s, remarques: remarques };
}

// ── L'affiche compacte (une ligne par gars) : l'onglet « AFFICHE A3 », et le PDF publié pour les gars ──
// Le texte court d'une case : « 901 Tilleuls » ; journée coupée : « ½ 901 Tilleuls / ½ 903 Lilas »
function plTexteAffiche_(valeur, index) {
  return plLireCase_(valeur, index).morceaux.map(m => {
    const c = m.numero ? index.parNumero[plNorm_(m.numero)] : null;
    const texte = c && plNorm_(m.texte) === plNorm_(c.libelle) ? c.numero + ' ' + (c.court || c.nom) : m.texte;
    return (m.quarts && PL_PARTS[m.quarts] ? PL_PARTS[m.quarts] + ' ' : '') + texte;
  }).join(PL_SEPARATEUR_AFFICHE);
}
// Marque courte d'un véhicule : « Plateau 2 » → « Pla. » (4 lettres au plus)
function plMarqueVehicule_(v) { const t = plTexte_(v); return t.length <= 4 ? t : t.slice(0, 3) + '.'; }
// Le tableau de l'affiche : { titre, lignes: [[véhicule, nom, lundi…vendredi]], sortes: ['entete'|'section'|'pose'|'atelier'],
//   vehicules: [[véhicule du jour ×5] par ligne] (pour les couleurs), plusLong: longueur du plus long texte d'une case }
function plAffiche_(s, index) {
  const lignes = [plEntetes_(s.lundi)], sortes = ['entete'], vehicules = [null];
  let plusLong = 0;
  const pousser = (l, sorte, veh) => { lignes.push(l); sortes.push(sorte); vehicules.push(veh || null); l.slice(2).forEach(t => { plusLong = Math.max(plusLong, String(t).length); }); };
  if (s.pose.length) pousser(['POSE', '', '', '', '', '', ''], 'section');
  s.pose.forEach(g => {
    const duJour = g.vehiculesJour.map(v => plTexte_(v) || g.vehicule);
    pousser([g.vehicule, g.nom].concat(g.jours.map((j, i) => {
      const t = plTexteAffiche_(j, index);
      return t && plNorm_(duJour[i]) !== plNorm_(g.vehicule) ? t + ' [' + plMarqueVehicule_(duJour[i]) + ']' : t;
    })), 'pose', duJour);
  });
  if (s.atelier.length) pousser(['ATELIER', '', '', '', '', '', ''], 'section');
  s.atelier.forEach(g => pousser(['', g.nom].concat(g.jours.map(j => plMorceaux_(j).join(PL_SEPARATEUR_AFFICHE))), 'atelier'));
  return { titre: 'PLANNING LOUÉ — ' + plTitre_(s.lundi), lignes: lignes, sortes: sortes, vehicules: vehicules, plusLong: plusLong };
}
// Taille du texte et mesures de l'affiche sur une A3 en paysage (420 × 297 mm, marges de 8 mm) : le plus gros possible.
// Estimation (largeur moyenne d'une lettre = 0,5 × la taille) : à mesurer sur une vraie impression.
function plMesuresAffiche_(a) {
  const largeurUtile = 404, hauteurUtile = 281, mmParPoint = 0.3528;
  const nb = a.lignes.length + 1;                               // + la ligne de titre
  const colVehicule = 30, colNom = 38, colJour = (largeurUtile - colVehicule - colNom) / 5;
  const parHauteur = (hauteurUtile / nb) / (1.45 * mmParPoint);                          // une ligne de texte par gars
  const parLargeur = (colJour - 3) / (Math.max(8, a.plusLong) * 0.5 * mmParPoint);        // le plus long texte tient sur la ligne
  // sous 9 points, on préfère écrire sur deux lignes dans la case plutôt que de réduire encore
  let taille = Math.floor(Math.min(parHauteur, parLargeur, 24));
  let lignesParCase = 1;
  if (taille < 11) { taille = Math.floor(Math.min((hauteurUtile / nb) / (2 * 1.3 * mmParPoint), (colJour - 3) / (Math.max(8, a.plusLong / 2) * 0.5 * mmParPoint), 24)); lignesParCase = 2; }
  taille = Math.max(7, taille);
  const px = mm => Math.round(mm * 3.7795);                      // 96 points par pouce : ce que comptent les largeurs de Google Sheets
  return { taille: taille, lignesParCase: lignesParCase, hauteurLigne: px(hauteurUtile / nb), largeurs: [px(colVehicule), px(colNom)].concat(PL_JOURS.map(() => px(colJour))) };
}

// ── Ce que lit l'appli (onglet « APPLI ») : les semaines publiées et qui y est planifié sur quel chantier ──
// semaines = [{ semaine (modèle), publieLe (texte) }] ; comptes = { nom normalisé : identifiant du compte de l'appli }
// Rend les lignes à écrire sous la ligne de titres : ['SEMAINE', lundi, '', '', publié le] puis ['PLANIFIE', lundi, compte, numéro, publié le]
// Seule la POSE compte ; un compte donné à deux gars est ignoré (on ne devine pas) ; un numéro ne sort qu'une fois par gars et par semaine.
function plLignesAppli_(semaines, comptes, index) {
  const lignes = [];
  semaines.slice().sort((a, b) => (a.semaine.lundi < b.semaine.lundi ? -1 : 1)).forEach(x => {
    const s = x.semaine;
    lignes.push(['SEMAINE', s.lundi, '', '', x.publieLe || '']);
    s.pose.forEach(g => {
      const compte = plTexte_(comptes[plNorm_(g.nom)]);
      if (!compte) return;
      const vus = {};
      g.jours.forEach(j => plLireCase_(j, index).morceaux.forEach(m => {
        if (!m.numero || vus[m.numero]) return;
        vus[m.numero] = true;
        lignes.push(['PLANIFIE', s.lundi, compte, m.numero, x.publieLe || '']);
      }));
    });
  });
  return lignes;
}
// Les comptes de l'appli lus dans l'onglet SALARIÉS (lignes [nom, équipe, véhicule, compte]) : { nom normalisé : compte }.
// Un compte écrit sur deux lignes, ou deux lignes du même nom : ignorés tous les deux, et listés dans « problemes ».
function plComptes_(lignesSalaries) {
  const parNom = {}, parCompte = {}, problemes = [];
  (lignesSalaries || []).forEach(l => {
    const nom = plNorm_(l[0]), compte = plTexte_(l[3]);
    if (!nom || !compte) return;
    if (parNom[nom] !== undefined) { parNom[nom] = ''; problemes.push('« ' + plTexte_(l[0]) + ' » est écrit deux fois dans SALARIÉS'); return; }
    if (parCompte[compte.toLowerCase()]) { parNom[parCompte[compte.toLowerCase()]] = ''; parNom[nom] = ''; problemes.push('le compte « ' + compte + ' » est donné à deux gars'); return; }
    parNom[nom] = compte; parCompte[compte.toLowerCase()] = nom;
  });
  return { comptes: parNom, problemes: problemes };
}
// Le texte d'une semaine qui compte pour « a-t-elle changé depuis sa publication ? » (tout sauf la case et l'état)
function plContenu_(s) {
  return JSON.stringify([s.lundi, s.pose.map(g => [g.nom, g.vehicule, g.jours, g.vehiculesJour]), s.atelier.map(g => [g.nom, g.jours])]);
}
// Les lignes d'une semaine pour l'onglet HISTORIQUE : [lundi, équipe, nom, lundi…vendredi]
function plLignesHistorique_(s) {
  return s.pose.map(g => [s.lundi, 'Pose', g.nom].concat(g.jours.map(j => plMorceaux_(j).join(PL_SEPARATEUR_AFFICHE))))
    .concat(s.atelier.map(g => [s.lundi, 'Atelier', g.nom].concat(g.jours.map(j => plMorceaux_(j).join(PL_SEPARATEUR_AFFICHE)))));
}
// La liste des chantiers de l'appli → la liste du planning. lignes = celles de l'onglet Chantiers de l'appli (sans les titres) :
// colonne A = nom, C = statut, E = numéro, F = nom court. Seuls les chantiers NON « Terminé » qui ont un numéro ; triés par numéro.
// anciens = [{ numero, court }] : un « nom court » tapé à la main dans le planning est gardé (retrouvé par le numéro) ;
// à défaut, c'est le nom court de l'appli (colonne F) qui sert.
function plListeChantiers_(lignes, anciens) {
  const courts = {};
  (anciens || []).forEach(a => { if (plTexte_(a.numero) && plTexte_(a.court)) courts[plNorm_(a.numero)] = plTexte_(a.court); });
  const liste = [], vus = {};
  (lignes || []).forEach(r => {
    const nom = plTexte_(r[0]), statut = plTexte_(r[2]), numero = plTexte_(r[4]);
    if (!nom || !numero || statut === 'Terminé' || vus[plNorm_(numero)]) return;
    vus[plNorm_(numero)] = true;
    liste.push({ numero: numero, nom: nom, court: courts[plNorm_(numero)] || plTexte_(r[5]) });
  });
  const cle = c => { const n = parseFloat(c.numero.replace(',', '.')); return isNaN(n) ? Infinity : n; };
  return liste.sort((a, b) => cle(a) - cle(b) || a.numero.localeCompare(b.numero));
}

// ── L'onglet LISTES : lignes et colonnes fixes ──
//   A, B, C : les chantiers (N°, nom, nom court pour l'affiche) — A et B recopiés chaque nuit depuis l'appli, C tapé à la main
//   D       : la liste de saisie (« N° NOM » puis les autres cas), refaite par le programme
//   F, G    : les véhicules et leur couleur (code « #RRGGBB », pastel)
//   I       : les autres cas ; K : les tâches de l'atelier
//   M, N    : M1 « Liste des chantiers », N1 = son état (« à jour du … ») ; M2 « Mettre à jour maintenant », N2 = case à cocher
const PL_L = { lig1: 2, colNumero: 1, colNom: 2, colCourt: 3, colChoix: 4, colVehicule: 6, colCouleur: 7, colCas: 9, colTache: 11,
  colLibelle: 13, colEtat: 14, nbCol: 14, max: 600 };
const PL_L_TITRES = ['N°', 'Chantier', 'Nom court (affiche)', 'Liste de saisie (ne pas modifier)', '', 'Véhicule', 'Couleur (#RRGGBB)', '',
  'Autres cas', '', 'Tâches de l’atelier', '', 'Liste des chantiers', 'jamais mise à jour'];
// L'onglet SALARIÉS : A nom (prénom + initiale), B équipe (Pose / Atelier), C véhicule habituel, D compte de l'appli (verrouillée)
const PL_SAL_TITRES = ['Nom (prénom et initiale)', 'Équipe (Pose ou Atelier)', 'Véhicule habituel', 'Compte de l’appli (réservé à Franck)'];
const PL_COULEUR_DEFAUT = '#FFFFFF', PL_COULEUR_SECTION = '#1A4A8A', PL_COULEUR_ENTETE = '#E8EEF7', PL_COULEUR_FINE = '#F3F3F3', PL_ROUGE = '#CC0000';

// La liste de saisie (colonne D de LISTES) : tous les « N° NOM », puis les autres cas
function plChoix_(index) { return index.libelles.concat(index.cas); }
function plCouleurVehicule_(nom, vehicules) {
  const n = plNorm_(nom), v = (vehicules || []).filter(x => plNorm_(x.nom) === n)[0];
  return v && /^#[0-9a-fA-F]{6}$/.test(plTexte_(v.couleur)) ? plTexte_(v.couleur).toUpperCase() : PL_COULEUR_DEFAUT;
}
// Couleurs d'un onglet de semaine, pour ses lignes à partir de la ligne 4 et ses 7 colonnes visibles :
//   { fonds: [[…7]], textes: [[…7]] } — une case de pose prend la couleur du véhicule DU JOUR (ou, à défaut, de la semaine) ;
//   une case qui contient un mot à éviter est écrite en rouge.
function plStyles_(valeurs, vehicules, index) {
  const v = valeurs || [], fonds = [], textes = [];
  for (let l = PL_S.lig1; l <= v.length; l++) {
    const r = v[l - 1] || [], marque = plTexte_(r[PL_S.colMarque - 1]);
    const fond = [], texte = [];
    for (let c = 1; c <= 7; c++) { fond.push(PL_COULEUR_DEFAUT); texte.push('#000000'); }
    if (marque === PL_M.titre) { for (let c = 0; c < 7; c++) { fond[c] = PL_COULEUR_SECTION; texte[c] = '#FFFFFF'; } }
    else if (marque === PL_M.vehicule) { for (let c = 0; c < 7; c++) { fond[c] = PL_COULEUR_FINE; texte[c] = '#666666'; } }
    else if (marque === PL_M.pose) {
      const semaine = plTexte_(r[PL_S.colVehicule - 1]), suivante = v[l] || [];
      const aFine = plTexte_(suivante[PL_S.colMarque - 1]) === PL_M.vehicule;
      fond[0] = plCouleurVehicule_(semaine, vehicules); fond[1] = fond[0];
      for (let j = 0; j < 5; j++) {
        const duJour = aFine ? plTexte_(suivante[PL_S.colJour1 - 1 + j]) : '';
        fond[2 + j] = plCouleurVehicule_(duJour || semaine, vehicules);
        if (plMotAEviter_(r[PL_S.colJour1 - 1 + j], index)) texte[2 + j] = PL_ROUGE;
      }
    } else if (marque === PL_M.atelier) {
      for (let j = 0; j < 5; j++) if (plMotAEviter_(r[PL_S.colJour1 - 1 + j], index)) texte[2 + j] = PL_ROUGE;
    }
    fonds.push(fond); textes.push(texte);
  }
  return { fonds: fonds, textes: textes };
}
// Une date et une heure écrites pour Franck : « 20/11 à 16 h 10 » (d = objet Date, fuseau de Paris géré par l'appelant)
function plQuand_(jj, mm, hh, mi) { return plDeux_(jj) + '/' + plDeux_(mm) + ' à ' + hh + ' h ' + plDeux_(mi); }

// ── Lot 14 : une absence acceptée par la direction, inscrite dans une case ──
// Les jours ouvrés (lundi à vendredi) d'une absence, du … au … compris
function plJoursAbsence_(du, au) {
  const jours = [];
  if (!plEstIso_(du) || !plEstIso_(au) || au < du) return jours;
  for (let j = du, n = 0; j <= au && n < 400; j = plDecaler_(j, 1), n++) { const rang = (plDate_(j).getUTCDay() + 6) % 7; if (rang < 5) jours.push(j); }
  return jours;
}
// Ce que devient une case quand une absence s'y inscrit. duree : « Matin », « Après-midi », sinon la journée entière.
//   journée entière : la case devient l'appellation (« Congés ») ; ce qui y était écrit est rendu dans « avant » ;
//   demi-journée    : « ½ Congés » est ajouté, avant (matin) ou après (après-midi) ce qui est déjà écrit ; un chantier seul devient « ½ … ».
// Rend { valeur, change, avant }. Ne change rien si l'absence y est déjà.
function plAvecAbsence_(valeur, duree, libelle) {
  const d = plNorm_(duree), matin = d === 'matin', demi = matin || d === 'apres-midi' || d === 'apres midi';
  const lignes = plMorceaux_(valeur), avant = lignes.join(PL_SEPARATEUR_AFFICHE);
  const est = (l, t) => plNorm_(plPart_(l).texte) === plNorm_(t), quarts = l => plPart_(l).quarts;
  const rien = () => ({ valeur: lignes.join('\n'), change: false, avant: '' });
  // Un jour férié reste un jour férié
  if (lignes.length === 1 && est(lignes[0], 'Férié')) return rien();
  const rang = lignes.findIndex(l => est(l, libelle));
  if (!demi) {
    if (lignes.length === 1 && rang === 0 && !quarts(lignes[0])) return rien();          // déjà inscrite
    return { valeur: libelle, change: true, avant: avant };
  }
  const part = PL_PARTS[2] + ' ' + libelle;
  if (rang > -1) {
    if (lignes.length === 1 && !quarts(lignes[0])) return rien();                         // déjà absent toute la journée
    if (lignes.length > 1 && rang === (matin ? 0 : lignes.length - 1)) return rien();     // cette demi-journée y est déjà
    // l'AUTRE demi-journée y était déjà (deux demandes pour le même jour) : la journée entière devient l'absence
    return { valeur: libelle, change: true, avant: lignes.filter((l, i) => i !== rang).join(PL_SEPARATEUR_AFFICHE) };
  }
  if (!lignes.length) return { valeur: part, change: true, avant: '' };
  if (lignes.length === 1 && !quarts(lignes[0])) {                                        // un chantier seul : il garde l'autre demi-journée
    const autre = PL_PARTS[2] + ' ' + lignes[0];
    return { valeur: (matin ? [part, autre] : [autre, part]).join('\n'), change: true, avant: '' };
  }
  if (lignes.length === 2 && quarts(lignes[0]) === 2 && quarts(lignes[1]) === 2) {         // journée déjà coupée en deux : l'absence REMPLACE sa moitié
    return { valeur: (matin ? [part, lignes[1]] : [lignes[0], part]).join('\n'), change: true, avant: matin ? lignes[0] : lignes[1] };
  }
  // autre découpage (quarts, part seule…) : ajoutée ; « Vérifier la semaine » dira si les parts dépassent la journée
  return { valeur: (matin ? [part].concat(lignes) : lignes.concat([part])).join('\n'), change: true, avant: '' };
}

// ─────────────── Series.gs ───────────────
// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — LES SÉRIES D'ATELIER (lot 16)
//
// Ce fichier est recopié dans les DEUX programmes du planning (outils/construire-planning.js), après Regles.gs (et avant
// Commandes.gs, les commandes d'atelier du lot 16 C, qui s'appuie sur lui) :
//   - le programme du planning (menu, saisie) ;
//   - le programme de publication (passage de nuit).
// Il contient les règles (« sr…_ » : des calculs, testés sans Google) et les gestes sur le Sheet (« srg…_ »).
//
// CE QUI EST DANS LE SHEET « Planning Loué » :
//   - SÉRIES : le registre, une ligne par série. L'APPLI y écrit la ligne, le numéro et le lien du PDF. Ce programme y écrit
//     l'état, « Prévu », « Faite le » et la colonne technique « Semaines prévues ». Franck y écrit le reste.
//   - SÉRIES FAITES : une formule (les séries faites depuis plus de 7 jours). ANCIENNES SÉRIES : l'historique, importé une fois.
//   - RÉGLAGES ATELIER : l'environnement (garde-fou TEST / PRODUCTION), les préfixes, les types.
//   - dans chaque onglet de semaine, À DROITE du planning (colonnes J et suivantes : ni imprimées ni publiées) : « À planifier »
//     et « Séries de la semaine », par formule.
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
const SR_ETATS = { aValider: 'à valider', aPlanifier: 'à planifier', planifiee: 'planifiée', enCours: 'en cours', faite: 'faite', annulee: 'annulée' };
const SR_MASQUER_JOURS = 7;       // une série faite depuis 7 jours : sa ligne est masquée (elle se lit dans SÉRIES FAITES)
const SR_LIGNES_MAX = 5000;       // lignes lues dans SÉRIES, au plus
// RÉGLAGES ATELIER : B2 = l'environnement ; B3 = le lien « Nouvelle série » ; à partir de la ligne 6 : A, B, C = les préfixes
// (préfixe, séries, dernier numéro donné — écrit par l'appli) ; E, F, G = les types (type, préfixe, abréviation pour le planning)
const SR_R = { ligEnv: 2, ligLien: 3, colValeur: 2, ligTitres: 5, lig1: 6, max: 60, colPrefixe: 1, colLibelle: 2, colDernier: 3, colType: 5, colTypePrefixe: 6, colAbrev: 7, nbCol: 7 };
const SR_PREFIXE_DEFAUT = 'A';
const SR_PREFIXES_DEFAUT = [['H', 'Huisseries'], ['M', 'Mobilier'], ['A', 'Autres']];
// Les types proposés à Franck (08/12/2026) : il les change lui-même dans RÉGLAGES ATELIER. Un type inconnu donne « A ».
const SR_TYPES_DEFAUT = [['Huisseries', 'H', 'Huiss.'], ['Mobilier', 'M', 'Mob.'], ['Portes intérieures / blocs-portes', 'A', 'Portes'],
  ['Portes vitrées', 'A', 'P. vitr.'], ['Châssis vitrés', 'A', 'Châssis'], ['Gaines techniques', 'A', 'Gaines'], ['Ébrasements', 'A', 'Ébras.'],
  ['Plinthes', 'A', 'Plinthes'], ['Étagères', 'A', 'Étag.'], ['Aménagement de placard', 'A', 'Placard'], ['Socles', 'A', 'Socles'],
  ['Habillages / tablettes', 'A', 'Habill.'], ['Trappes', 'A', 'Trappes'], ['Menuiseries extérieures', 'A', 'Men. ext.'], ['Divers atelier', 'A', 'Divers']];
// Dans un onglet de semaine : J1 = titre, J2:M2 = en-têtes, J3 = la formule « À planifier » (4 colonnes) ;
// O1, O2:T2, O3 = « Séries de la semaine » (6 colonnes). La colonne I reste vide. Les lignes 1 à 3 ne sont jamais supprimées.
const SR_S = { colAPlanifier: 10, nbAPlanifier: 4, colSemaine: 15, nbSemaine: 6, ligTitre: 1, ligEntetes: 2, ligFormule: 3, lignesMiseEnForme: 300 };
const SR_ADRESSES = { PRODUCTION: 'https://chantiersloue.github.io/chantier-pro/', TEST: 'https://loue-essai.github.io/chantier-pro/' };
const SR_GRIS = '#9E9E9E', SR_FOND_ALERTE = '#F8D7DA';

// ══════════════════════════════════════════════════════════
// LES RÈGLES (aucun service de Google)
// ══════════════════════════════════════════════════════════
// Les préfixes lus dans RÉGLAGES ATELIER (lignes [préfixe, séries, …]) : 1 à 3 lettres, sans doublon. « A » existe toujours.
function srPrefixes_(lignes) {
  const liste = [], vus = {}, problemes = [];
  (lignes || []).forEach(l => {
    const brut = plTexte_(l[0]);
    if (!brut) return;
    const p = brut.toUpperCase();
    if (!/^[A-Z]{1,3}$/.test(p)) { problemes.push('le préfixe « ' + brut + ' » n’est pas lisible (1 à 3 lettres, sans accent)'); return; }
    if (vus[p]) { problemes.push('le préfixe « ' + p + ' » est écrit deux fois'); return; }
    vus[p] = true;
    liste.push({ prefixe: p, libelle: plTexte_(l[1]) });
  });
  if (!vus[SR_PREFIXE_DEFAUT]) liste.push({ prefixe: SR_PREFIXE_DEFAUT, libelle: 'Autres' });
  return { liste: liste, problemes: problemes };
}
// Les types (lignes [type, préfixe, abréviation]) : un préfixe inconnu donne « A » ; un type écrit deux fois ne compte qu'une fois
function srTypes_(lignes, prefixes) {
  const connus = {}, vus = {}, liste = [];
  (prefixes || []).forEach(p => { connus[p.prefixe] = true; });
  (lignes || []).forEach(l => {
    const type = plTexte_(l[0]);
    if (!type || vus[plNorm_(type)]) return;
    vus[plNorm_(type)] = true;
    const p = plTexte_(l[1]).toUpperCase();
    liste.push({ type: type, prefixe: connus[p] ? p : SR_PREFIXE_DEFAUT, abrev: plTexte_(l[2]) });
  });
  return liste;
}
// « H-0012 » (au moins 4 chiffres ; au-delà de 9999, le numéro s'allonge)
function srNumero_(prefixe, rang) { const n = String(rang); return prefixe + '-' + (n.length < 4 ? '0000'.slice(n.length) + n : n); }
// « H-0012 » → « H12 » : ce qui se tape et se lit dans une case du planning
function srCourt_(numero) { const m = /^([A-Z]{1,3})-0*(\d+)$/.exec(plTexte_(numero)); return m ? m[1] + m[2] : plTexte_(numero); }
// Le numéro de série écrit EN TÊTE d'un texte (« H12 », « h-12 », « H-0012 », suivi ou non d'autre chose) : { numero, reste }, ou null.
// Collé seulement : « A 12 étagères » n'est pas un numéro.
function srLireNumero_(texte) {
  const m = /^([A-Za-z]{1,3})-?0*(\d{1,6})(?![0-9A-Za-zÀ-ÿ])\s*(.*)$/.exec(plTexte_(texte));
  if (!m || Number(m[2]) < 1) return null;
  return { numero: srNumero_(m[1].toUpperCase(), Number(m[2])), reste: plTexte_(m[3]) };
}
// La série du registre écrite en tête d'une ligne de tâche, ou null. registre = { 'H-0012': { numero, chantier, type } }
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
// Le texte COURT d'une série dans une case : « H12 Huiss. 901 » (le numéro du chantier s'il est dans la liste du planning,
// sinon le début de son nom). Court, pour ne pas faire rétrécir l'affiche A3.
function srTexteCase_(serie, types, index) {
  const nom = plNorm_(serie.chantier);
  let chantier = '';
  if (nom && index && index.parNumero) Object.keys(index.parNumero).forEach(k => { const c = index.parNumero[k]; if (!chantier && !c.double && plNorm_(c.nom) === nom) chantier = c.numero; });
  if (!chantier) chantier = plTexte_(serie.chantier).slice(0, 14);
  return [srCourt_(serie.numero), srAbrev_(serie.type, types), chantier].filter(Boolean).join(' ');
}
// Une case d'atelier après la frappe : une ligne qui est SEULEMENT un numéro du registre (« H12 ») devient son texte court ;
// tout le reste est gardé tel quel (une ligne « H12 finir les bâtis » reste comme elle est : elle compte quand même).
function srCompleterAtelier_(valeur, registre, types, index) {
  return plMorceaux_(valeur).map(l => {
    const lu = srLireNumero_(l);
    return lu && !lu.reste && registre && registre[lu.numero] ? srTexteCase_(registre[lu.numero], types, index) : l;
  }).join('\n');
}
// Où sont placées les séries : semaines = [{ lundi, atelier: [{ nom, jours[5] }] }] → { 'H-0012': [{ jour, nom }] }, triés par jour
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
  return {
    // les séries validées, pas encore placées, souhaitées pour cette semaine OU AVANT (un retard reste visible), les plus anciennes en haut
    aPlanifier: '=IFERROR(SORT(FILTER(' + plage(SR_C.numero, SR_C.semaine) + ';' + plage(SR_C.etat, SR_C.etat) + '="' + SR_ETATS.aPlanifier + '";'
      + plage(SR_C.semaine, SR_C.semaine) + '<="' + nomOnglet + '");' + SR_C.semaine + ';TRUE);"(aucune)")',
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
// Le registre : null si l'onglet SÉRIES n'existe pas (lot pas installé : rien ne change dans le planning)
function srgRegistre_(ss) {
  const sh = ss.getSheetByName(SR_ONGLETS.series);
  if (!sh) return null;
  const n = Math.min(SR_LIGNES_MAX, Math.max(0, sh.getLastRow() - 1));
  const lignes = n ? sh.getRange(2, 1, n, SR_C.nb).getValues() : [];
  const parNumero = {};
  lignes.forEach(r => {
    const lu = srLireNumero_(r[SR_C.numero - 1]);
    if (lu && !lu.reste && !parNumero[lu.numero]) parNumero[lu.numero] = { numero: lu.numero, chantier: plTexte_(r[SR_C.chantier - 1]), type: plTexte_(r[SR_C.type - 1]) };
  });
  return { sh: sh, lignes: lignes, parNumero: parNumero };
}
// Les réglages : { env, prefixes, types, problemes } ; sans l'onglet, les valeurs proposées
function srgReglages_(ss) {
  const sh = ss.getSheetByName(SR_ONGLETS.reglages);
  if (!sh || sh.getLastRow() < SR_R.lig1) { const p = srPrefixes_(SR_PREFIXES_DEFAUT); return { env: '', prefixes: p.liste, types: srTypes_(SR_TYPES_DEFAUT, p.liste), problemes: [] }; }
  const v = sh.getRange(SR_R.lig1, 1, Math.min(SR_R.max, sh.getLastRow() - SR_R.lig1 + 1), SR_R.nbCol).getValues();
  const p = srPrefixes_(v.map(r => [r[SR_R.colPrefixe - 1], r[SR_R.colLibelle - 1]]));
  return { env: plTexte_(sh.getRange(SR_R.ligEnv, SR_R.colValeur).getValue()).toUpperCase(), prefixes: p.liste,
    types: srTypes_(v.map(r => [r[SR_R.colType - 1], r[SR_R.colTypePrefixe - 1], r[SR_R.colAbrev - 1]]), p.liste), problemes: p.problemes };
}
// Les semaines relues par le calcul : de la semaine PRÉCÉDENTE à la dernière créée. Un onglet illisible est sauté (et dit).
function srgSemaines_(ss, aujourdhui, remarques) {
  const depuis = plDecaler_(plLundi_(aujourdhui), -7), semaines = [];
  ss.getSheets().forEach(sh => {
    const lundi = plLundiDeNom_(sh.getName());
    if (!lundi || lundi < depuis) return;
    const nb = sh.getLastRow();
    const s = nb >= PL_S.lig1 ? plLireSemaine_(sh.getRange(1, 1, nb, PL_S.nbCol).getValues()) : null;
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
  const r = srCalculer_(reg.lignes, srPlacements_(lues.semaines, reg.parNumero), aujourdhui, lues.premiere);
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
  if (options && options.masquer && reg.lignes.length) {
    reg.sh.showRows(2, reg.lignes.length);
    srGroupes_(r.masquer).forEach(g => reg.sh.hideRows(g[0], g[1]));
  }
  return { ecrites: ecrites, masquees: r.masquer.length, remarques: remarques.concat(r.remarques) };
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
  const attendu = [[a, f.aPlanifier], [b, f.semaine]];
  const normal = t => String(t).replace(/[;,]/g, ';');
  const enPlace = attendu.every(x => normal(sh.getRange(SR_S.ligFormule, x[0]).getFormula()) === normal(x[1]));
  if (enPlace) return commandes;
  const premiere = !sh.getRange(SR_S.ligEntetes, a).getValue();
  sh.getRange(SR_S.ligTitre, a).setValue('SÉRIES À PLANIFIER (souhaitées pour cette semaine ou avant — en rouge : en retard)').setFontWeight('bold');
  sh.getRange(SR_S.ligEntetes, a, 1, SR_S.nbAPlanifier).setValues([['N°', 'Chantier', 'Type', 'Souhaitée']]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
  sh.getRange(SR_S.ligTitre, b).setValue('SÉRIES DE LA SEMAINE (en gris : faite)').setFontWeight('bold');
  sh.getRange(SR_S.ligEntetes, b, 1, SR_S.nbSemaine).setValues([['N°', 'Chantier', 'Type', 'Souhaitée', 'État', 'Prévu']]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
  srgFormule_(sh.getRange(SR_S.ligFormule, a), f.aPlanifier);
  srgFormule_(sh.getRange(SR_S.ligFormule, b), f.semaine);
  if (premiere) {
    try {
      [a, a + 3, b, b + 3, b + 4].forEach(c => sh.setColumnWidth(c, 90));
      [a + 1, a + 2, b + 1, b + 2].forEach(c => sh.setColumnWidth(c, 170));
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
    titres[SR_R.colPrefixe - 1] = 'Préfixe'; titres[SR_R.colLibelle - 1] = 'Séries'; titres[SR_R.colDernier - 1] = 'Dernier numéro donné (écrit par l’appli)';
    titres[SR_R.colType - 1] = 'Type de série'; titres[SR_R.colTypePrefixe - 1] = 'Préfixe'; titres[SR_R.colAbrev - 1] = 'Abréviation (planning)';
    re.getRange(SR_R.ligTitres, 1, 1, SR_R.nbCol).setValues([titres]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
    re.getRange(SR_R.lig1, 1, SR_R.max, SR_R.nbCol).setNumberFormat('@');
    re.getRange(SR_R.lig1, SR_R.colPrefixe, SR_PREFIXES_DEFAUT.length, 2).setValues(SR_PREFIXES_DEFAUT);
    re.getRange(SR_R.lig1, SR_R.colType, SR_TYPES_DEFAUT.length, 3).setValues(SR_TYPES_DEFAUT);
    try { [[1, 150], [2, 330], [3, 300], [SR_R.colType, 260], [SR_R.colAbrev, 170]].forEach(x => re.setColumnWidth(x[0], x[1])); } catch (err) {}
    faits.push('✅ Onglet ' + SR_ONGLETS.reglages + ' créé : environnement « ' + env + ' » (d’après le nom du Sheet), ' + SR_PREFIXES_DEFAUT.length + ' préfixes, ' + SR_TYPES_DEFAUT.length + ' types à relire.');
  } else faits.push('• Onglet ' + SR_ONGLETS.reglages + ' : il existait déjà, pas touché.');
  // Les deux zones de chaque semaine déjà créée
  let posees = 0;
  ss.getSheets().forEach(sh => { if (plLundiDeNom_(sh.getName()) && srgPoserSemaine_(ss, sh)) posees++; });
  faits.push(posees ? '✅ « À planifier » et « Séries de la semaine » posées à droite de ' + posees + ' semaine(s).' : '• Les semaines ont déjà leurs deux zones (ou il n’y a pas encore de semaine).');
  if (!ss.getSheetByName(SR_ONGLETS.anciennes)) faits.push('• Onglet ' + SR_ONGLETS.anciennes + ' : pas encore là (l’historique s’importe à la main, voir la procédure).');
  return faits;
}

// ─────────────── Commandes.gs ───────────────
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

// ─────────────── Affiche.gs ───────────────
// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — ÉCRIRE L'AFFICHE COMPACTE DANS UN ONGLET (lot 11.1)
//
// Partagé par les deux programmes : « Préparer l'affiche A3 » (programme du planning) et le PDF publié pour les gars
// (programme de publication). Une ligne par gars, le texte le plus gros possible, la case de la couleur du véhicule du jour.
// L'affiche n'est PAS reliée au planning par des formules : elle est refaite à chaque fois.
// ═══════════════════════════════════════════════════════════════════════════════

// sh : un onglet vide (ou à refaire) ; a : ce que rend plAffiche_ ; vehicules : [{ nom, couleur }]
function plEcrireAffiche_(sh, a, vehicules) {
  const m = plMesuresAffiche_(a), nbLignes = a.lignes.length + 1, nbCol = 7;
  sh.clear();
  // 1. Les valeurs : la ligne de titre, puis le tableau
  const titre = [a.titre, '', '', '', '', '', ''];
  sh.getRange(1, 1, nbLignes, nbCol).setNumberFormat('@').setValues([titre].concat(a.lignes));
  // 2. Les couleurs
  const fonds = [], textes = [], gras = [];
  for (let i = 0; i < nbLignes; i++) {
    const sorte = i === 0 ? 'titre' : a.sortes[i - 1], veh = i === 0 ? null : a.vehicules[i - 1];
    const fond = [], texte = [], g = [];
    for (let c = 0; c < nbCol; c++) {
      let f = PL_COULEUR_DEFAUT, t = '#000000', b = 'normal';
      if (sorte === 'titre') { b = 'bold'; }
      else if (sorte === 'entete') { f = PL_COULEUR_ENTETE; b = 'bold'; }
      else if (sorte === 'section') { f = PL_COULEUR_SECTION; t = '#FFFFFF'; b = 'bold'; }
      else if (sorte === 'pose') {
        if (c < 2) { f = plCouleurVehicule_(a.lignes[i - 1][0], vehicules); b = c === 1 ? 'bold' : 'normal'; }
        else f = plCouleurVehicule_(veh ? veh[c - 2] : '', vehicules);
      } else if (sorte === 'atelier' && c === 1) b = 'bold';
      fond.push(f); texte.push(t); g.push(b);
    }
    fonds.push(fond); textes.push(texte); gras.push(g);
  }
  const tout = sh.getRange(1, 1, nbLignes, nbCol);
  tout.setBackgrounds(fonds).setFontColors(textes).setFontWeights(gras)
    .setFontFamily('Arial').setFontSize(m.taille).setVerticalAlignment('middle').setWrap(m.lignesParCase > 1)
    .setBorder(true, true, true, true, true, true, '#666666', null);
  sh.getRange(1, 1, 1, nbCol).setFontSize(Math.min(26, m.taille + 4)).setBorder(false, false, true, false, false, false);
  // 3. Les mesures : tout tient sur la feuille
  m.largeurs.forEach((l, i) => sh.setColumnWidth(i + 1, l));
  sh.setRowHeights(1, nbLignes, m.hauteurLigne);
  sh.setFrozenRows(2);
  return { lignes: nbLignes, colonnes: nbCol, taille: m.taille };
}

// L'adresse qui ouvre le PDF d'UN onglet. ATTENTION : cette adresse d'export n'est décrite sur aucune page officielle de
// Google ; elle marche aujourd'hui, elle peut changer. Repli garanti : Fichier → Imprimer → « Feuille active ».
//   papier : 'A3' ou 'A4' ; toujours en paysage, ajusté à la page, sans quadrillage ni numéro de page
function plAdresseExport_(idClasseur, idOnglet, papier) {
  return 'https://docs.google.com/spreadsheets/d/' + idClasseur + '/export?format=pdf&gid=' + idOnglet
    + '&size=' + (papier === 'A3' ? 'A3' : 'A4') + '&portrait=false&scale=4&gridlines=false&printtitle=false&sheetnames=false'
    + '&pagenum=UNDEFINED&fzr=false&horizontal_alignment=CENTER&vertical_alignment=TOP'
    + '&top_margin=0.3&bottom_margin=0.3&left_margin=0.3&right_margin=0.3';
}

// ─────────────── Planning.gs ───────────────
// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — LE PROGRAMME DU PLANNING (lot 11.1a et 11.1b)
//
// Il est ATTACHÉ au Google Sheets « Planning Loué » (Extensions → Apps Script) et NE TOUCHE QUE CE SHEET : aucun autre
// fichier, aucun mail, aucun accès à l'appli. Toute personne qui peut modifier le Sheet peut modifier ce programme
// (règle de Google) : c'est pour cela qu'il n'a aucun droit ailleurs. Ce qui sort du Sheet (le PDF des gars, la liste des
// chantiers) est fait par un AUTRE programme, celui de publication (Publication.gs), que seul le compte de Loué peut modifier.
//
// Ce qu'il fait : le menu « Planning Loué » ; la saisie complétée (« 901 » → « 901 LES TILLEULS », « 901 + 903 » → deux
// demi-journées) ; les couleurs par véhicule ; « Créer la semaine suivante » ; « Ajouter / Retirer un gars » ; « Vérifier la
// semaine » ; « Préparer l'affiche A3 ». Il ne refuse jamais une saisie.
// Les règles (calculs) sont dans Regles.gs, testées sans Google.
// ═══════════════════════════════════════════════════════════════════════════════

// ── Le menu ──
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Planning Loué')
    .addItem('Créer la semaine suivante', 'menuSemaineSuivante')
    .addItem('Ajouter un gars…', 'menuAjouterGars')
    .addItem('Retirer un gars…', 'menuRetirerGars')
    .addSeparator()
    .addItem('Vérifier la semaine', 'menuVerifier')
    .addItem('Préparer l’affiche A3', 'menuAffiche')
    .addItem('Vérifier l’atelier (séries, commandes)', 'menuVerifierAtelier')
    .addItem('Afficher toutes les commandes', 'menuAfficherCommandes')
    .addSeparator()
    .addItem('Installer le planning (une seule fois)', 'menuInstaller')
    .addItem('Installer les séries d’atelier (une seule fois)', 'menuInstallerSeries')
    .addItem('Installer les commandes d’atelier (une seule fois)', 'menuInstallerCommandes')
    .addItem('À propos', 'menuAPropos')
    .addToUi();
  // Lot 16 C : à l'ouverture, le calcul des commandes, une fois par jour (« en retard », « ARC manquant » changent avec les jours)
  try { cdgOuverture_(SpreadsheetApp.getActiveSpreadsheet(), plgAujourdhui_()); } catch (err) { console.error('onOpen, commandes :', err && err.message); }
}

// ── À chaque saisie dans une semaine : compléter, colorer. Ne lève jamais d'erreur, ne refuse jamais rien. ──
function onEdit(e) {
  try {
    if (!e || !e.range) return;
    const sh = e.range.getSheet(), ss = e.source || SpreadsheetApp.getActiveSpreadsheet();
    // Lot 16 : un état changé à la main dans SÉRIES (« faite ») → le calcul des états (la date « Faite le » se met seule)
    if (sh.getName() === SR_ONGLETS.series) { plgSurEditionSeries_(ss, e.range); return; }
    // Lot 16 C : une frappe dans COMMANDES → la ligne est complétée, les états sont recalculés
    if (sh.getName() === CD_ONGLETS.commandes) { cdgSurEdition_(ss, e.range, plgAujourdhui_()); return; }
    if (!plLundiDeNom_(sh.getName())) return;
    plgSurEdition_(ss, sh, e.range);
  } catch (err) { console.error('onEdit :', err && err.message); }
}
function plgSurEdition_(ss, sh, plage) {
  const l1 = plage.getRow(), c1 = plage.getColumn(), l2 = l1 + plage.getNumRows() - 1, c2 = c1 + plage.getNumColumns() - 1;
  if (l2 < PL_S.lig1 || c1 > PL_S.colJour1 + 4) return 'hors du tableau';
  const listes = plgListes_(ss);
  const nb = sh.getLastRow();
  if (nb < PL_S.lig1) return 'vide';
  const valeurs = sh.getRange(1, 1, nb, PL_S.nbCol).getValues();
  // 1. Les cases de POSE modifiées sont complétées (un gros collage n'est pas traité ici : « Vérifier la semaine » le rattrape)
  if ((l2 - l1 + 1) * (c2 - c1 + 1) <= 300) {
    for (let l = Math.max(l1, PL_S.lig1); l <= Math.min(l2, nb); l++) {
      if (plTexte_(valeurs[l - 1][PL_S.colMarque - 1]) !== PL_M.pose) continue;
      for (let c = Math.max(c1, PL_S.colJour1); c <= Math.min(c2, PL_S.colJour1 + 4); c++) {
        const avant = valeurs[l - 1][c - 1], propre = plCompleter_(avant, listes.index);
        if (propre !== String(avant === null || avant === undefined ? '' : avant)) { sh.getRange(l, c).setNumberFormat('@').setValue(propre); valeurs[l - 1][c - 1] = propre; }
      }
    }
  }
  // 2. Lot 16 : les cases d'ATELIER modifiées. « H12 » (un numéro du registre, seul sur sa ligne) devient son texte court ;
  //    puis le calcul des états relit les semaines (un collage, un effacement, une frappe sautée sont rattrapés de la même façon).
  //    Sans l'onglet SÉRIES (lot pas installé), rien de tout cela ne se fait.
  let atelier = false;
  for (let l = Math.max(l1, PL_S.lig1); l <= Math.min(l2, nb) && !atelier; l++) atelier = plTexte_(valeurs[l - 1][PL_S.colMarque - 1]) === PL_M.atelier && c2 >= PL_S.colJour1;
  if (atelier) {
    try {
      const reg = srgRegistre_(ss);
      if (reg) {
        if ((l2 - l1 + 1) * (c2 - c1 + 1) <= 300) {
          const types = srgReglages_(ss).types;
          for (let l = Math.max(l1, PL_S.lig1); l <= Math.min(l2, nb); l++) {
            if (plTexte_(valeurs[l - 1][PL_S.colMarque - 1]) !== PL_M.atelier) continue;
            for (let c = Math.max(c1, PL_S.colJour1); c <= Math.min(c2, PL_S.colJour1 + 4); c++) {
              const avant = valeurs[l - 1][c - 1], texte = String(avant === null || avant === undefined ? '' : avant);
              if (!srLireNumero_(plMorceaux_(texte)[0] || '') && texte.indexOf('\n') < 0) continue;   // rien qui ressemble à un numéro : la case n'est pas touchée
              const propre = srCompleterAtelier_(texte, reg.parNumero, types, listes.index);
              if (propre !== plMorceaux_(texte).join('\n')) { sh.getRange(l, c).setNumberFormat('@').setValue(propre); valeurs[l - 1][c - 1] = propre; }
            }
          }
        }
        srgCalculer_(ss, plgAujourdhui_());
        cdgCalculer_(ss, plgAujourdhui_());   // lot 16 C : une série placée avant sa livraison → « ⚠ »
      }
    } catch (err) { console.error('séries :', err && err.message); }
  }
  // 3. Les couleurs de tout le tableau (véhicule du jour, mots à éviter en rouge)
  plgColorer_(sh, valeurs, listes);
  return 'fait';
}
// Lot 16 : une frappe dans l'onglet SÉRIES. Seule la colonne « État » relance le calcul (le reste est à Franck).
function plgSurEditionSeries_(ss, plage) {
  const c1 = plage.getColumn(), c2 = c1 + plage.getNumColumns() - 1;
  if (plage.getRow() + plage.getNumRows() - 1 < 2 || c1 > SR_C.etat || c2 < SR_C.etat) return 'hors de la colonne État';
  srgCalculer_(ss, plgAujourdhui_());
  try { cdgCalculer_(ss, plgAujourdhui_()); } catch (err) { console.error('commandes :', err && err.message); }
  return 'fait';
}
function plgColorer_(sh, valeurs, listes) {
  const st = plStyles_(valeurs, listes.vehicules, listes.index);
  if (!st.fonds.length) return;
  sh.getRange(PL_S.lig1, 1, st.fonds.length, 7).setBackgrounds(st.fonds).setFontColors(st.textes);
}

// ── Lire les listes (onglet LISTES) ──
function plgListes_(ss) {
  const sh = ss.getSheetByName(PL_ONGLETS.listes);
  if (!sh) throw new Error('l’onglet « ' + PL_ONGLETS.listes + ' » est absent : menu Planning Loué → Installer le planning');
  const n = Math.min(PL_L.max, Math.max(0, sh.getLastRow() - PL_L.lig1 + 1));
  const v = n ? sh.getRange(PL_L.lig1, 1, n, PL_L.nbCol).getValues() : [];
  const chantiers = v.map(r => ({ numero: plTexte_(r[PL_L.colNumero - 1]), nom: plTexte_(r[PL_L.colNom - 1]), court: plTexte_(r[PL_L.colCourt - 1]) })).filter(c => c.numero);
  const vehicules = v.map(r => ({ nom: plTexte_(r[PL_L.colVehicule - 1]), couleur: plTexte_(r[PL_L.colCouleur - 1]) })).filter(x => x.nom);
  const casLus = v.map(r => plTexte_(r[PL_L.colCas - 1])).filter(Boolean);
  const cas = casLus.length ? casLus : PL_CAS;
  return { chantiers: chantiers, vehicules: vehicules, cas: cas, index: plIndex_(chantiers, cas) };
}
// Refaire la liste de saisie (colonne D) d'après les chantiers et les autres cas
function plgRefaireChoix_(ss, listes) {
  const sh = ss.getSheetByName(PL_ONGLETS.listes), choix = plChoix_(listes.index).slice(0, PL_L.max);
  sh.getRange(PL_L.lig1, PL_L.colChoix, PL_L.max, 1).clearContent();
  if (choix.length) sh.getRange(PL_L.lig1, PL_L.colChoix, choix.length, 1).setNumberFormat('@').setValues(choix.map(c => [c]));
}

// ── Écrire une semaine dans son onglet (valeurs, puis présentation). L'onglet est entièrement refait. ──
function plgEcrireSemaine_(ss, sh, s, listes) {
  const grille = plGrilleSemaine_(s), nb = grille.length;
  const ancien = sh.getLastRow();
  if (sh.getMaxRows() < nb + 5) sh.insertRowsAfter(sh.getMaxRows(), nb + 5 - sh.getMaxRows());
  if (ancien > nb) sh.getRange(nb + 1, 1, ancien - nb, PL_S.nbCol).clearContent().clearDataValidations().setBackground(PL_COULEUR_DEFAUT);
  const tout = sh.getRange(1, 1, nb, PL_S.nbCol);
  // Format « texte brut » sur les lignes des gars : « 901 » reste « 901 », « 1/4 » ne devient pas une date
  sh.getRange(PL_S.ligEntetes, 1, nb - PL_S.ligEntetes + 1, PL_S.nbCol).setNumberFormat('@');
  tout.clearDataValidations().setValues(grille);
  // La case « Publier » (une vraie case à cocher) et l'état
  sh.getRange(PL_S.ligPublier, PL_S.colCase).insertCheckboxes().setValue(s.publier === true);
  // Présentation
  tout.setFontFamily('Arial').setFontSize(10).setVerticalAlignment('middle').setWrap(true).setFontWeight('normal');
  sh.getRange(PL_S.ligTitre, 1, 1, 7).setFontSize(14).setFontWeight('bold');
  sh.getRange(PL_S.ligEntetes, 1, 1, 7).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE).setHorizontalAlignment('center');
  const listeChoix = ss.getSheetByName(PL_ONGLETS.listes).getRange(PL_L.lig1, PL_L.colChoix, PL_L.max, 1);
  const listeVehicules = ss.getSheetByName(PL_ONGLETS.listes).getRange(PL_L.lig1, PL_L.colVehicule, 60, 1);
  // Listes de choix réglées sur « afficher un avertissement » : la saisie libre est TOUJOURS acceptée
  const regleChoix = SpreadsheetApp.newDataValidation().requireValueInRange(listeChoix, true).setAllowInvalid(true).build();
  const regleVehicule = SpreadsheetApp.newDataValidation().requireValueInRange(listeVehicules, true).setAllowInvalid(true).build();
  for (let l = PL_S.lig1; l <= nb; l++) {
    const marque = grille[l - 1][PL_S.colMarque - 1];
    if (marque === PL_M.pose) {
      sh.setRowHeight(l, 46);
      sh.getRange(l, PL_S.colJour1, 1, 5).setDataValidation(regleChoix).setFontSize(11).setFontWeight('bold').setHorizontalAlignment('center');
      sh.getRange(l, PL_S.colVehicule).setDataValidation(regleVehicule);
      sh.getRange(l, PL_S.colNom).setFontWeight('bold');
    } else if (marque === PL_M.vehicule) {
      sh.setRowHeight(l, 20);
      sh.getRange(l, 1, 1, 7).setFontSize(8).setFontStyle('italic');
      sh.getRange(l, PL_S.colJour1, 1, 5).setDataValidation(regleVehicule).setHorizontalAlignment('center');
    } else if (marque === PL_M.atelier) {
      sh.setRowHeight(l, 62);
      sh.getRange(l, PL_S.colNom).setFontWeight('bold');
    } else if (marque === PL_M.titre) {
      sh.setRowHeight(l, 24);
      sh.getRange(l, 1, 1, 7).setFontWeight('bold');
    }
  }
  sh.setColumnWidth(1, 110); sh.setColumnWidth(2, 130);
  for (let c = PL_S.colJour1; c < PL_S.colJour1 + 5; c++) sh.setColumnWidth(c, 190);
  sh.hideColumns(PL_S.colMarque);
  sh.setFrozenRows(PL_S.ligEntetes); sh.setFrozenColumns(2);
  plgColorer_(sh, grille, listes);
  // Lot 16 : « À planifier » et « Séries de la semaine », à droite (colonnes J et suivantes), si le registre existe
  try { srgPoserSemaine_(ss, sh); } catch (err) { console.error('séries, zones de la semaine :', err && err.message); }
}
// Lire la semaine d'un onglet ; lève une erreur claire s'il n'est pas lisible
function plgLireSemaine_(sh) {
  const nb = sh.getLastRow();
  const valeurs = nb >= 1 ? sh.getRange(1, 1, nb, PL_S.nbCol).getValues() : [];
  const s = nb >= PL_S.lig1 ? plLireSemaine_(valeurs) : null;
  if (!s) throw new Error('l’onglet « ' + sh.getName() + ' » n’est pas lisible : ' + (plPourquoiIllisible_(valeurs) || 'il est vide') + '. En dernier recours : Fichier → Historique des versions.');
  if (plNomOnglet_(s.lundi) !== sh.getName()) throw new Error('l’onglet « ' + sh.getName() + ' » ne porte pas le nom de sa semaine (' + plNomOnglet_(s.lundi) + ').');
  return s;
}
// La semaine sur laquelle on travaille : l'onglet actif si c'est une semaine, sinon la plus récente
function plgSemaineActive_(ss) {
  const actif = ss.getActiveSheet();
  if (actif && plLundiDeNom_(actif.getName())) return actif;
  const semaines = plgOngletsSemaine_(ss);
  if (!semaines.length) throw new Error('aucune semaine dans ce classeur : menu Planning Loué → Installer le planning');
  return semaines[semaines.length - 1].sh;
}
// Les onglets de semaine, du plus ancien au plus récent : [{ sh, lundi }]
function plgOngletsSemaine_(ss) {
  return ss.getSheets().map(sh => ({ sh: sh, lundi: plLundiDeNom_(sh.getName()) })).filter(x => x.lundi).sort((a, b) => (a.lundi < b.lundi ? -1 : 1));
}

// ── Outils des commandes ──
// Une commande du menu : sous verrou (deux personnes en même temps ne se marchent pas dessus), erreur dite en clair
function plgCommande_(nom, fonction) {
  const ui = SpreadsheetApp.getUi();
  const verrou = LockService.getDocumentLock();
  if (!verrou.tryLock(10000)) { ui.alert(nom, 'Quelqu’un d’autre lance une commande en ce moment. Réessaie dans une minute.', ui.ButtonSet.OK); return null; }
  try { return fonction(SpreadsheetApp.getActiveSpreadsheet(), ui); }
  catch (err) { ui.alert(nom, 'Pas fait : ' + (err && err.message ? err.message : err), ui.ButtonSet.OK); return null; }
  finally { verrou.releaseLock(); }
}
function plgAujourdhui_() { return Utilities.formatDate(new Date(), 'Europe/Paris', 'yyyy-MM-dd'); }

// ── Créer la semaine suivante ──
function menuSemaineSuivante() {
  return plgCommande_('Créer la semaine suivante', (ss, ui) => {
    const r = plgCreerSuivante_(ss);
    ui.alert('Créer la semaine suivante', r.message, ui.ButtonSet.OK);
    return r;
  });
}
function plgCreerSuivante_(ss) {
  const depuis = plgSemaineActive_(ss), s = plgLireSemaine_(depuis), listes = plgListes_(ss);
  // Lot 16 : une tâche d'atelier qui porte un numéro de série n'est PAS recopiée (elle se replace à la main)
  const reg = srgRegistre_(ss);
  const suivante = plSemaineSuivante_(s, listes.index, reg ? ligne => !!srSerieDe_(ligne, reg.parNumero) : null), nom = plNomOnglet_(suivante.lundi);
  const deja = ss.getSheetByName(nom);
  if (deja) { ss.setActiveSheet(deja); return { ok: false, message: 'La semaine ' + nom + ' existe déjà : je te l’ai ouverte. Rien n’a été modifié.' }; }
  const sh = ss.insertSheet(nom, depuis.getIndex());
  plgEcrireSemaine_(ss, sh, suivante, listes);
  ss.setActiveSheet(sh);
  return { ok: true, nom: nom, message: 'La semaine ' + nom + ' (' + plTitre_(suivante.lundi) + ') est créée, avec les mêmes gars, les mêmes véhicules et les chantiers de chacun. '
    + 'Les absences, congés, école, formation et fériés n’ont pas été recopiés : à ressaisir.'
    + (reg ? ' Les séries d’atelier (H12…) non plus : celles qui continuent se replacent à la main.' : '') };
}

// ── Ajouter / retirer un gars : dans la semaine ouverte ET dans les semaines suivantes déjà créées ──
function menuAjouterGars() {
  return plgCommande_('Ajouter un gars', (ss, ui) => {
    const rep = ui.prompt('Ajouter un gars', 'Son prénom et l’initiale de son nom (exemple : Kévin L.) :', ui.ButtonSet.OK_CANCEL);
    if (rep.getSelectedButton() !== ui.Button.OK) return null;
    const equipe = ui.alert('Ajouter un gars', '« ' + plTexte_(rep.getResponseText()) + ' » : est-il à la POSE ?\n\nOui = pose. Non = atelier.', ui.ButtonSet.YES_NO_CANCEL);
    if (equipe !== ui.Button.YES && equipe !== ui.Button.NO) return null;
    const r = plgAjouter_(ss, rep.getResponseText(), equipe === ui.Button.NO ? 'atelier' : 'pose');
    ui.alert('Ajouter un gars', r.message, ui.ButtonSet.OK);
    return r;
  });
}
function plgAjouter_(ss, nom, equipe) {
  const depuis = plgSemaineActive_(ss), lundi = plLundiDeNom_(depuis.getName()), listes = plgListes_(ss);
  const vehicule = plgVehiculeHabituel_(ss, nom);
  let faites = 0, premier = null;
  plgOngletsSemaine_(ss).filter(x => x.lundi >= lundi).forEach(x => {
    const r = plAjouterGars_(plgLireSemaine_(x.sh), nom, equipe, vehicule);
    if (!premier) premier = r;
    if (r.ok) { plgEcrireSemaine_(ss, x.sh, r.semaine, listes); faites++; }
  });
  if (!faites) return { ok: false, message: premier ? premier.message : 'Rien à faire.' };
  plgNoterSalarie_(ss, nom, equipe, vehicule);
  return { ok: true, semaines: faites, message: premier.ok ? premier.message + (faites > 1 ? ' Fait aussi dans les ' + (faites - 1) + ' semaine(s) suivante(s).' : '')
    : 'Il y était déjà dans cette semaine ; ajouté dans ' + faites + ' semaine(s) suivante(s).' };
}
function menuRetirerGars() {
  return plgCommande_('Retirer un gars', (ss, ui) => {
    const rep = ui.prompt('Retirer un gars', 'Son nom, écrit comme dans le planning (exemple : Kévin L.) :', ui.ButtonSet.OK_CANCEL);
    if (rep.getSelectedButton() !== ui.Button.OK) return null;
    const nom = rep.getResponseText();
    const essai = plgRetirer_(ss, nom, true);
    if (!essai.ok) { ui.alert('Retirer un gars', essai.message, ui.ButtonSet.OK); return essai; }
    const texte = '« ' + plTexte_(nom) + ' » sera retiré de ' + essai.semaines + ' semaine(s) (celle-ci et les suivantes).'
      + (essai.avaitDesSaisies ? '\n\n⚠ Ce qui est écrit sur ses lignes sera effacé.' : '') + '\n\nLes semaines passées ne changent pas. Continuer ?';
    if (ui.alert('Retirer un gars', texte, ui.ButtonSet.YES_NO) !== ui.Button.YES) return null;
    const r = plgRetirer_(ss, nom, false);
    ui.alert('Retirer un gars', r.message, ui.ButtonSet.OK);
    return r;
  });
}
// aBlanc : ne rien écrire, dire seulement ce qui serait fait
function plgRetirer_(ss, nom, aBlanc) {
  const depuis = plgSemaineActive_(ss), lundi = plLundiDeNom_(depuis.getName()), listes = plgListes_(ss);
  let faites = 0, saisies = false;
  plgOngletsSemaine_(ss).filter(x => x.lundi >= lundi).forEach(x => {
    const r = plRetirerGars_(plgLireSemaine_(x.sh), nom);
    if (!r.ok) return;
    faites++; saisies = saisies || r.avaitDesSaisies;
    if (!aBlanc) plgEcrireSemaine_(ss, x.sh, r.semaine, listes);
  });
  if (!faites) return { ok: false, message: '« ' + plTexte_(nom) + ' » n’est ni dans cette semaine ni dans les suivantes. Vérifie l’orthographe.' };
  return { ok: true, semaines: faites, avaitDesSaisies: saisies, message: '« ' + plTexte_(nom) + ' » est retiré de ' + faites + ' semaine(s).' };
}
// Le véhicule habituel d'un gars, lu dans SALARIÉS ('' s'il n'y est pas)
function plgVehiculeHabituel_(ss, nom) {
  const sh = ss.getSheetByName(PL_ONGLETS.salaries);
  if (!sh || sh.getLastRow() < 2) return '';
  const l = sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues().filter(r => plNorm_(r[0]) === plNorm_(nom))[0];
  return l ? plTexte_(l[2]) : '';
}
// Un nouveau gars est noté dans SALARIÉS (sans compte de l'appli : cette colonne est réservée à Franck)
function plgNoterSalarie_(ss, nom, equipe, vehicule) {
  const sh = ss.getSheetByName(PL_ONGLETS.salaries);
  if (!sh) return;
  const n = sh.getLastRow();
  const deja = n >= 2 && sh.getRange(2, 1, n - 1, 1).getValues().some(r => plNorm_(r[0]) === plNorm_(nom));
  if (deja) return;
  sh.getRange(Math.max(2, n + 1), 1, 1, 3).setNumberFormat('@').setValues([[plTexte_(nom), equipe === 'atelier' ? 'Atelier' : 'Pose', plTexte_(vehicule)]]);
}

// ── Vérifier la semaine : remettre d'aplomb, et dire ce qui est à regarder. Ne bloque jamais la saisie. ──
function menuVerifier() {
  return plgCommande_('Vérifier la semaine', (ss, ui) => {
    const r = plgVerifier_(ss);
    const texte = r.remarques.length
      ? r.remarques.slice(0, 25).join('\n') + (r.remarques.length > 25 ? '\n… et ' + (r.remarques.length - 25) + ' autre(s).' : '')
      : 'Rien à signaler.';
    ui.alert('Vérifier la semaine ' + r.nom, 'La semaine a été remise d’aplomb (saisies complétées, couleurs, ordre alphabétique).\n\n' + texte, ui.ButtonSet.OK);
    return r;
  });
}
function plgVerifier_(ss) {
  const sh = plgSemaineActive_(ss), listes = plgListes_(ss);
  plgRefaireChoix_(ss, listes);
  const r = plVerifier_(plgLireSemaine_(sh), listes.index);
  plgEcrireSemaine_(ss, sh, r.semaine, listes);
  const v = listes.vehicules.map(x => plNorm_(x.nom));
  r.semaine.pose.forEach(g => { if (plTexte_(g.vehicule) && v.indexOf(plNorm_(g.vehicule)) < 0) r.remarques.push(g.nom + ' : le véhicule « ' + g.vehicule + ' » n’est pas dans la liste (pas de couleur).'); });
  return { nom: sh.getName(), remarques: r.remarques };
}

// ── Préparer l'affiche A3 : un onglet d'impression à part, refait à chaque fois ──
function menuAffiche() {
  return plgCommande_('Préparer l’affiche A3', (ss, ui) => {
    const r = plgAffiche_(ss);
    ui.alert('Affiche A3 de la semaine ' + r.nom, 'L’onglet « ' + PL_ONGLETS.affiche + ' » est prêt (texte en ' + r.taille + ' points).\n\n'
      + 'Pour l’imprimer : clique sur le lien « Ouvrir le PDF de l’affiche », en haut à droite de cet onglet, puis imprime en A3.\n'
      + 'Si le lien ne marche pas : Fichier → Imprimer → « Feuille active », papier A3, paysage, « Ajuster à la page ».\n\n'
      + 'À refaire après chaque changement du planning.', ui.ButtonSet.OK);
    return r;
  });
}
function plgAffiche_(ss) {
  const depuis = plgSemaineActive_(ss), listes = plgListes_(ss);
  const a = plAffiche_(plgLireSemaine_(depuis), listes.index);
  let sh = ss.getSheetByName(PL_ONGLETS.affiche);
  if (!sh) sh = ss.insertSheet(PL_ONGLETS.affiche, ss.getSheets().length);
  const ecrit = plEcrireAffiche_(sh, a, listes.vehicules);
  // Le lien est écrit HORS de la zone imprimée (colonne I), avec la semaine préparée et l'heure
  const adresse = plAdresseExport_(ss.getId(), sh.getSheetId(), 'A3');
  sh.getRange(1, 9).setFormula('=HYPERLINK("' + adresse + '&range=A1:G' + ecrit.lignes + '";"Ouvrir le PDF de l’affiche")');
  sh.getRange(2, 9).setValue('Semaine ' + depuis.getName() + ', préparée le ' + Utilities.formatDate(new Date(), 'Europe/Paris', 'dd/MM') + ' à ' + Utilities.formatDate(new Date(), 'Europe/Paris', 'HH:mm'));
  sh.setColumnWidth(9, 260);
  ss.setActiveSheet(sh);
  return { nom: depuis.getName(), taille: ecrit.taille, lignes: ecrit.lignes };
}

// ── Installer le planning (une seule fois) : crée ce qui manque, ne remplace JAMAIS un onglet qui existe ──
function menuInstaller() {
  return plgCommande_('Installer le planning', (ss, ui) => {
    const r = plgInstaller_(ss);
    ui.alert('Installer le planning', r.join('\n'), ui.ButtonSet.OK);
    return r;
  });
}
function plgInstaller_(ss) {
  const faits = [];
  let li = ss.getSheetByName(PL_ONGLETS.listes);
  if (!li) {
    li = ss.insertSheet(PL_ONGLETS.listes, ss.getSheets().length);
    li.getRange(1, 1, 1, PL_L.nbCol).setValues([PL_L_TITRES]).setFontWeight('bold');
    li.getRange(PL_L.lig1, PL_L.colCas, PL_CAS.length, 1).setValues(PL_CAS.map(c => [c]));
    li.getRange(PL_L.lig1, PL_L.colLibelle).setValue('Mettre à jour maintenant');
    li.getRange(PL_L.lig1, PL_L.colEtat).insertCheckboxes();
    li.getRange(PL_L.lig1, PL_L.colNumero, PL_L.max, 4).setNumberFormat('@');
    li.setFrozenRows(1);
    faits.push('✅ Onglet ' + PL_ONGLETS.listes + ' créé (à remplir : véhicules et couleurs ; la liste des chantiers arrivera toute seule de l’appli).');
  } else faits.push('• Onglet ' + PL_ONGLETS.listes + ' : il existait déjà, pas touché.');
  let sal = ss.getSheetByName(PL_ONGLETS.salaries);
  if (!sal) {
    sal = ss.insertSheet(PL_ONGLETS.salaries, ss.getSheets().length);
    sal.getRange(1, 1, 1, PL_SAL_TITRES.length).setValues([PL_SAL_TITRES]).setFontWeight('bold');
    sal.getRange(2, 1, 200, 4).setNumberFormat('@');
    sal.setFrozenRows(1);
    // La colonne « Compte de l'appli » : seule la personne qui installe (Franck) et le propriétaire du Sheet peuvent la modifier
    try {
      const p = sal.getRange(1, 4, sal.getMaxRows(), 1).protect().setDescription('Compte de l’appli : réservé à Franck');
      p.removeEditors(p.getEditors());
      if (p.canDomainEdit()) p.setDomainEdit(false);
      faits.push('✅ Onglet ' + PL_ONGLETS.salaries + ' créé ; la colonne « Compte de l’appli » est verrouillée (toi et le propriétaire du Sheet).');
    } catch (err) { faits.push('⚠ Onglet ' + PL_ONGLETS.salaries + ' créé, mais la colonne « Compte de l’appli » n’a pas pu être verrouillée (' + err.message + ') : à faire à la main (Données → Protéger des feuilles et des plages).'); }
  } else faits.push('• Onglet ' + PL_ONGLETS.salaries + ' : il existait déjà, pas touché.');
  if (!plgOngletsSemaine_(ss).length) {
    const lundi = plLundi_(plgAujourdhui_()), nom = plNomOnglet_(lundi);
    const sh = ss.insertSheet(nom, 0);
    plgEcrireSemaine_(ss, sh, { lundi: lundi, publier: false, etat: '', pose: [], atelier: [] }, plgListes_(ss));
    ss.setActiveSheet(sh);
    faits.push('✅ Première semaine créée : ' + nom + ' (vide). Ajoute les gars par le menu « Ajouter un gars… ».');
  } else faits.push('• Il y a déjà des semaines : aucune n’a été créée.');
  return faits;
}
// ── Lot 16 : les séries d'atelier ──
function menuInstallerSeries() {
  return plgCommande_('Installer les séries d’atelier', (ss, ui) => {
    const r = srgInstaller_(ss);
    ui.alert('Installer les séries d’atelier', r.join('\n'), ui.ButtonSet.OK);
    return r;
  });
}
// ── Lot 16 C : les commandes d'atelier ──
function menuInstallerCommandes() {
  return plgCommande_('Installer les commandes d’atelier', (ss, ui) => {
    const r = cdgInstaller_(ss, plgAujourdhui_());
    ui.alert('Installer les commandes d’atelier', r.join('\n'), ui.ButtonSet.OK);
    return r;
  });
}
function menuAfficherCommandes() {
  return plgCommande_('Afficher toutes les commandes', (ss, ui) => {
    const fait = cdgAfficherTout_(ss);
    ui.alert('Afficher toutes les commandes', fait ? 'Toutes les lignes de l’onglet ' + CD_ONGLETS.commandes + ' sont visibles. Les commandes reçues ou annulées depuis plus de ' + CD_MASQUER_JOURS
      + ' jours seront masquées de nouveau au prochain passage de nuit (ou à « Vérifier l’atelier »).' : 'Les commandes d’atelier ne sont pas installées : menu Planning Loué → Installer les commandes d’atelier.', ui.ButtonSet.OK);
    return fait;
  });
}
// Vérifier l'atelier : repose les deux zones des semaines si elles ont été abîmées, refait le calcul des états, masque les
// séries faites depuis 7 jours, et dit ce qui est à regarder. Ne bloque jamais rien. Lot 16 C : fait de même pour les commandes.
function menuVerifierAtelier() {
  return plgCommande_('Vérifier l’atelier', (ss, ui) => {
    const r = plgVerifierAtelier_(ss);
    ui.alert('Vérifier l’atelier', r.message, ui.ButtonSet.OK);
    return r;
  });
}
function plgVerifierAtelier_(ss) {
  if (!ss.getSheetByName(SR_ONGLETS.series)) return { ok: false, remarques: [], message: 'Les séries d’atelier ne sont pas installées : menu Planning Loué → Installer les séries d’atelier.' };
  let posees = 0;
  ss.getSheets().forEach(sh => { if (plLundiDeNom_(sh.getName()) && srgPoserSemaine_(ss, sh)) posees++; });
  const reglages = srgReglages_(ss);
  const r = srgCalculer_(ss, plgAujourdhui_(), { masquer: true });
  const remarques = reglages.problemes.map(p => 'RÉGLAGES ATELIER : ' + p + '.').concat(r.remarques);
  if (['TEST', 'PRODUCTION'].indexOf(reglages.env) < 0) remarques.unshift('RÉGLAGES ATELIER : la case « Environnement » doit contenir TEST ou PRODUCTION (sinon l’appli n’écrit plus dans le registre).');
  // L'onglet des séries faites : sa formule est remise si elle a été effacée ou cassée (« #REF! » après une colonne supprimée dans SÉRIES)
  const fa = ss.getSheetByName(SR_ONGLETS.faites);
  if (!fa) remarques.push('Onglet ' + SR_ONGLETS.faites + ' introuvable : menu Planning Loué → Installer les séries d’atelier (le recrée, sans rien toucher d’autre).');
  else {
    const voulue = srFormules_('').faites, normal = t => String(t).replace(/[;,]/g, ';');
    if (normal(fa.getRange(2, 1).getFormula()) !== normal(voulue)) {
      srgFormule_(fa.getRange(2, 1), voulue);
      remarques.push('Onglet ' + SR_ONGLETS.faites + ' : sa formule avait été effacée ou cassée ; elle est remise (case A2 : ne rien écrire dans cet onglet).');
    }
  }
  // Lot 16 C : les commandes (après les séries : leur rappel « ⚠ » lit les semaines que le calcul des séries vient d'écrire)
  let commandes = null;
  try { commandes = cdgVerifier_(ss, plgAujourdhui_()); }
  catch (err) { remarques.push('Commandes d’atelier : le contrôle n’a pas pu se faire (' + String(err && err.message).slice(0, 120) + ').'); }
  if (commandes) commandes.remarques.forEach(x => remarques.push(x));
  return { ok: true, remarques: remarques, ecrites: r.ecrites, posees: posees, commandes: commandes,
    message: 'États recalculés (' + r.ecrites + ' cellule(s) mise(s) à jour), ' + r.masquees + ' série(s) faite(s) depuis plus de ' + SR_MASQUER_JOURS + ' jours masquée(s)'
      + (posees ? ', zones reposées dans ' + posees + ' semaine(s)' : '') + '.\n' + (commandes && commandes.resume ? commandes.resume + '\n' : '') + '\n'
      + (remarques.length ? remarques.slice(0, 25).join('\n') + (remarques.length > 25 ? '\n… et ' + (remarques.length - 25) + ' autre(s).' : '') : 'Rien à signaler.') };
}
function menuAPropos() {
  const ui = SpreadsheetApp.getUi();
  ui.alert('Planning Loué', PL_VERSION + ' — ' + SR_VERSION + ' — ' + CD_VERSION + '\n\nCe programme ne touche que ce Sheet. Le PDF des gars et la liste des chantiers sont faits par le programme de publication, '
    + 'dans le compte de Loué.\n\nMode d’emploi : docs/guide-planning.md.', ui.ButtonSet.OK);
}

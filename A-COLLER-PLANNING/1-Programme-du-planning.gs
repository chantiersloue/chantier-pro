/**
 * @OnlyCurrentDoc
 */
// PLANNING LOUÉ — programme du planning, à coller dans le Sheet « Planning Loué » (Extensions → Apps Script).
// NE PAS MODIFIER ICI : fichier fabriqué par outils/construire-planning.js — empreinte f20c70c959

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
// LA FORME D'UNE SEMAINE (solution « une case par jour » : rien ne peut se dérégler) :
//   - un onglet par semaine, nommé « 2026-S48 » ;
//   - un gars de la pose = une ligne (une case par jour), plus une ligne fine « véhicule du jour » ;
//   - un gars de l'atelier = une ligne (une case par jour) : la TÂCHE, et dessous son chantier ; jusqu'à 4 tâches l'une sous l'autre ;
//   - un seul chantier dans la journée = il est seul dans la case ; plusieurs = les chantiers l'un sous l'autre (4 au plus),
//     SANS part devant (décision de Franck du 08/12/2026) : on tape « 901 + 903 », le programme écrit « 901 LES TILLEULS » et,
//     dessous, « 903 LES LILAS ». Seule une demi-journée d'ABSENCE garde sa part (« ½ Congés ») ;
//   - la couleur d'une ligne est celle du véhicule de la semaine du gars (l'équipe), jamais celle du chantier ;
//   - la colonne H (cachée) dit ce qu'est chaque ligne : c'est elle que lisent les programmes.
// Aucun nom réel, aucun identifiant dans ce fichier : le dépôt est public.
// ═══════════════════════════════════════════════════════════════════════════════
const PL_VERSION = 'Planning Loué 1.2';
const PL_JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'];
// Les « autres cas » (décision de Franck du 18/11/2026). « Absent » pour toute absence dont le motif ne se dit pas.
const PL_CAS = ['Absent', 'Congés', 'RTT', 'Récupération', 'École', 'Formation', 'Férié', 'Atelier', 'Bureau', 'SAV / divers'];
// Ceux qui ne sont PAS recopiés dans la semaine suivante (une absence d'une semaine n'est pas celle de la suivante)
const PL_CAS_NON_RECOPIES = ['Absent', 'Congés', 'RTT', 'Récupération', 'École', 'Formation', 'Férié'];
// Les tâches de l'atelier quand la colonne K de LISTES est vide (la vraie liste est dans le Sheet, pas ici)
const PL_TACHES = ['Huisseries', 'Préparation', 'Gaines techniques', 'Vantaux GT'];
// Mots à ne jamais écrire dans le planning (santé) : la case passe en rouge. Un filet, pas une garantie.
const PL_MOTS_A_EVITER = ['arret', 'malade', 'maladie', 'accident', 'accidente', 'hopital', 'hospitalise', 'hospitalisation', 'medecin', 'medical',
  'operation', 'opere', 'chirurgie', 'blesse', 'blessure', 'depression', 'grossesse', 'enceinte', 'covid', 'grippe', 'cancer', 'handicap', 'psy', 'at', 'mp'];
const PL_ONGLETS = { listes: 'LISTES', salaries: 'SALARIÉS', affiche: 'AFFICHE A3', appli: 'APPLI', historique: 'HISTORIQUE', absences: 'ABSENCES' };
// Un onglet de semaine : lignes et colonnes fixes
const PL_S = { ligTitre: 1, ligPublier: 2, ligEntetes: 3, lig1: 4, colVehicule: 1, colNom: 2, colJour1: 3, colMarque: 8, nbCol: 8,
  colTitre: 3,                                        // ligne 1 : le titre de la semaine, centré au-dessus des cinq jours (C1 à G1)
  colCase: 2, colEtat: 3,                             // ligne 2 : A2 = « Publier pour les gars », B2 = la case à cocher, C2 = l'état
  colVerifLibelle: 5, colVerif: 6, colVerifEtat: 7 }; // ligne 2 : E2 = « Vérifier la semaine », F2 = la case à cocher, G2 = le résultat
// Ce que dit la colonne H de chaque ligne
const PL_M = { titre: 'T', pose: 'P', vehicule: 'V', atelier: 'A' };
const PL_MAX_POSE = 20, PL_MAX_ATELIER = 7;        // au-delà, l'affiche A3 n'est plus lisible
const PL_PARTS = { 1: '¼', 2: '½', 3: '¾' };       // en quarts de journée ; écrites seulement devant une ABSENCE (« ½ Congés »)
const PL_LARGEURS = [110, 140, 230, 230, 230, 230, 230];   // largeurs de départ des 7 colonnes (ensuite, celles que Franck règle sont gardées)
const PL_LARGEURS_1_0 = [110, 130, 190, 190, 190, 190, 190];   // celles que posait le programme 1.0 : un onglet resté ainsi prend les nouvelles
const PL_TAILLES = { pose: 11, atelier: 10, numero: 8 };   // taille du texte des cases ; le numéro du chantier est écrit plus petit que son nom
const PL_SEPARATEUR_AFFICHE = ' / ';                // entre deux chantiers écrits sur UNE ligne (historique, messages) ; plus sur l'affiche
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
// chantiers = [{ numero, nom, court }] ; taches = les tâches de l'atelier ; rend ce qu'il faut pour compléter une saisie
function plIndex_(chantiers, cas, taches) {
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
  // les tâches de l'atelier (LISTES, colonne K), sans doublon ; la liste par défaut si la colonne est vide
  const vues = {}, listeTaches = [];
  (taches && taches.length ? taches : PL_TACHES).forEach(t => { const x = plTexte_(t); if (x && !vues[plNorm_(x)]) { vues[plNorm_(x)] = true; listeTaches.push(x); } });
  return { parNumero: parNumero, libelles: libelles, cas: (cas || PL_CAS).slice(), taches: listeTaches };
}
// Le chantier de la liste dont un mot est exactement le numéro (« 90 » ≠ « 901 »), ou null. Un numéro en double ne désigne personne.
function plChantier_(mot, index) {
  const cle = plNorm_(mot), c = cle && Object.prototype.hasOwnProperty.call(index.parNumero, cle) ? index.parNumero[cle] : null;
  return c && !c.double ? c : null;
}
// Le numéro de chantier d'une ligne de texte : son PREMIER MOT, s'il est exactement un numéro connu
function plNumero_(ligne, index) {
  const c = plChantier_(plNorm_(ligne).split(' ')[0] || '', index);
  return c ? c.numero : '';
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
// Une absence (congés, école, férié…) : la seule ligne qui garde sa part écrite (« ½ Congés » = une demi-journée d'absence)
function plEstAbsence_(texte) { return PL_CAS_NON_RECOPIES.map(plNorm_).indexOf(plNorm_(texte)) > -1; }
// La part à écrire devant une ligne de case (« ½ »), ou ''. Devant un CHANTIER de la liste, ou un lieu de travail de la liste
// (« Atelier », « Bureau »…), la part n'est plus écrite (décision de Franck du 08/12/2026) : une part tapée, ou restée d'une
// ancienne semaine, est retirée. Elle est gardée devant une absence (« ½ Congés » = une demi-journée d'absence) et devant un
// texte libre (« ½ journée chez le client ») : le programme ne retire jamais un morceau d'un texte qu'il ne connaît pas.
function plPartDevant_(quarts, texte, index) {
  if (!quarts || !PL_PARTS[quarts]) return '';
  const connu = !!plNumero_(texte, index) || index.cas.map(plNorm_).indexOf(plNorm_(texte)) > -1;
  return plEstAbsence_(texte) || !connu ? PL_PARTS[quarts] + ' ' : '';
}
function plAvecPart_(quarts, texte, index) { return plPartDevant_(quarts, texte, index) + texte; }
// Les morceaux d'une case RANGÉE : un par ligne (c'est ainsi que le programme les écrit)
function plMorceaux_(valeur) {
  return String(valeur === null || valeur === undefined ? '' : valeur).replace(/\r/g, '').split('\n').map(plTexte_).filter(Boolean);
}
// Les morceaux d'une SAISIE : en plus des lignes, « + » et « ; » séparent deux chantiers. Avec précaution, pour ne jamais
// abîmer un texte (« 901 R+1 », un chantier « RÉSIDENCE A+B ») :
//   - une ligne qui est, en entier, un chantier, un cas ou une tâche de la liste n'est jamais coupée ; une ligne qui COMMENCE
//     par une tâche de la liste contenant « + » ou « ; » (« Portes + bâtis 405 ») non plus ;
//   - « + » sépare s'il est entouré d'espaces (« 901 + 903 ») ; collé (« 901+903 »), seulement si CHAQUE morceau est un numéro connu ;
//   - « ; » sépare toujours.
function plDecouperSaisie_(valeur, index) {
  const connus = {};
  index.libelles.concat(index.cas).concat(index.taches || []).forEach(l => { connus[plNorm_(l)] = true; });
  const tachesCoupables = (index.taches || []).filter(t => /[+;]/.test(t)).map(plNorm_);
  const estNumero = p => !!plChantier_(plPart_(p).texte, index);
  const morceaux = [];
  plMorceaux_(valeur).forEach(ligne => {
    const n = plNorm_(plPart_(ligne).texte);
    if (connus[n] || tachesCoupables.some(t => n.indexOf(t + ' ') === 0)) { morceaux.push(ligne); return; }
    let pieces = ligne.split(/\s+\+\s+|\s*;\s*/).map(plTexte_).filter(Boolean);
    if (pieces.length === 1 && ligne.indexOf('+') > -1) {
      const serres = ligne.split('+').map(plTexte_).filter(Boolean);
      if (serres.length > 1 && serres.every(estNumero)) pieces = serres;
    }
    pieces.forEach(p => morceaux.push(p));
  });
  return morceaux;
}
// Ce que contient une case : { morceaux: [{ quarts, texte, numero }], probleme }. Une part écrite devant (« ½ ») est lue et mise
// de côté : les anciennes semaines restent lisibles.
function plLireCase_(valeur, index) {
  const morceaux = plMorceaux_(valeur).map(m => { const p = plPart_(m); return { quarts: p.quarts, texte: p.texte, numero: plNumero_(p.texte, index) }; });
  return { morceaux: morceaux, probleme: morceaux.length > 4 ? 'plus de 4 chantiers dans la journée' : '' };
}
// Ce qu'on écrit dans la case à partir de ce qui a été tapé. Ne refuse JAMAIS : au pire, le texte est rendu tel quel.
//   « 901 »            → « 901 LES TILLEULS »                       (un seul chantier : toute la case)
//   « 901 + 903 »      → « 901 LES TILLEULS » et, dessous, « 903 LES LILAS »   (jusqu'à 4, sans part devant)
//   « 1/2 cong + 901 » → « ½ Congés » et, dessous, « 901 LES TILLEULS »        (seule une absence garde sa part)
function plCompleter_(valeur, index) {
  return plDecouperSaisie_(valeur, index).map(x => { const p = plPart_(x), t = plCompleterMorceau_(p.texte, index); return t ? plAvecPart_(p.quarts, t, index) : ''; })
    .filter(Boolean).join('\n');
}

// ── L'atelier : la tâche, et dessous son chantier (décision de Franck du 08/12/2026) ──
// La tâche écrite au DÉBUT d'un texte : { tache, reste, exacte }, ou null. Elle est reconnue écrite en entier (exacte), ou par
// son début (3 lettres au moins) s'il ne désigne qu'UNE tâche de la liste : « hui 405 » → Huisseries, reste « 405 ».
function plTacheEnTete_(texte, taches) {
  const mots = plTexte_(texte).split(' ').filter(Boolean);
  for (let k = mots.length; k >= 1; k--) {
    const debut = plNorm_(mots.slice(0, k).join(' ')), reste = mots.slice(k).join(' ');
    const exact = (taches || []).filter(t => plNorm_(t) === debut);
    if (exact.length) return { tache: exact[0], reste: reste, exacte: true };
    if (debut.length >= 3) { const d = (taches || []).filter(t => plNorm_(t).indexOf(debut) === 0); if (d.length === 1) return { tache: d[0], reste: reste, exacte: false }; }
  }
  return null;
}
// Ce qu'on écrit dans une case de l'ATELIER à partir de ce qui a été tapé. Ne refuse JAMAIS.
//   « hui 405 »            → « Huisseries » et, dessous, « 405 UPAD »
//   « hui 405 + prep 406 » → les deux blocs tâche + chantier, l'un sous l'autre
//   une case déjà rangée est rendue telle quelle ; un texte qui n'est ni une tâche ni un chantier est gardé tel quel.
// Pour ne jamais abîmer un texte libre : un « autre cas » écrit en entier (« Formation », « SAV / divers ») gagne sur un début
// de tâche ; une tâche ABRÉGÉE n'est reconnue que seule, ou suivie de chantiers de la liste (« pré du haut » reste tel quel) ;
// une tâche écrite EN ENTIER ouvre toujours son bloc (« Préparation du camion » → la tâche, et dessous « du camion »).
function plCompleterAtelier_(valeur, index) {
  const lignes = [], cas = index.cas.map(plNorm_);
  const chantiers = texte => { const l = plMorceaux_(plCompleter_(texte, index)); return l.length && l.every(x => !!plNumero_(x, index)) ? l : null; };
  plDecouperSaisie_(valeur, index).forEach(x => {
    const p = plPart_(x), t = p.texte;
    if (!t) return;
    if (plNumero_(t, index)) { lignes.push(plCompleterMorceau_(t, index)); return; }               // une ligne de chantier
    const tete = cas.indexOf(plNorm_(t)) > -1 ? null : plTacheEnTete_(t, index.taches);
    if (tete && !tete.reste) { lignes.push(tete.tache); return; }                                    // la tâche, seule
    const suite = tete ? chantiers(tete.reste) : null;
    if (tete && suite) { lignes.push(tete.tache); suite.forEach(l => lignes.push(l)); return; }      // la tâche, et dessous son ou ses chantiers
    if (tete && tete.exacte) { lignes.push(tete.tache); lignes.push(tete.reste); return; }           // la tâche, et dessous un texte libre
    lignes.push(plAvecPart_(p.quarts, plCompleterMorceau_(t, index), index));                        // un autre cas, ou un texte libre
  });
  return lignes.filter(Boolean).join('\n');
}
// Les blocs d'une case de l'atelier RANGÉE : [{ tache, chantier }]. Sous une tâche de la liste se range la ligne qui la suit
// (son chantier, ou un texte libre) ; un chantier sans tâche, un « autre cas » (Congés, Absent…) ou un texte libre restent seuls.
function plBlocsAtelier_(valeur, index) {
  const blocs = [], cas = index.cas.map(plNorm_), taches = (index.taches || []).map(plNorm_);
  plMorceaux_(valeur).forEach(l => {
    const t = plPart_(l).texte, dernier = blocs[blocs.length - 1], ouvert = !!dernier && dernier.ouvert;
    if (plNumero_(t, index)) { if (ouvert) { dernier.chantier = l; dernier.ouvert = false; } else blocs.push({ tache: '', chantier: l, ouvert: false }); }
    else if (taches.indexOf(plNorm_(t)) > -1) blocs.push({ tache: l, chantier: '', ouvert: true });
    else if (ouvert && cas.indexOf(plNorm_(t)) < 0) { dernier.chantier = l; dernier.ouvert = false; }
    else blocs.push({ tache: l, chantier: '', ouvert: false });
  });
  return blocs.map(b => ({ tache: b.tache, chantier: b.chantier }));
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
// La case du lundi (colonne H cachée, ligne 1) telle que Google la rend : le texte « 2026-12-07 », ou une DATE quand la case
// n'était pas au format texte (défaut des onglets créés avant le 08/12/2026 : Google convertit « 2026-12-07 » en date).
// enIso(date) = le jour de cette date dans le fuseau du Sheet. Remet le texte dans le tableau lu ; rend true s'il y avait une date.
function plRemettreLundi_(valeurs, enIso) {
  const l = (valeurs || [])[PL_S.ligTitre - 1], x = l ? l[PL_S.colMarque - 1] : null;
  if (!x || typeof x.getTime !== 'function' || isNaN(x.getTime())) return false;
  l[PL_S.colMarque - 1] = String(enIso(x));
  return true;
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
  const titre = vide(); titre[0] = 'PLANNING LOUÉ'; titre[PL_S.colTitre - 1] = plTitre_(s.lundi); titre[7] = s.lundi; lignes.push(titre);
  const pub = vide(); pub[0] = 'Publier pour les gars'; pub[1] = s.publier === true; pub[2] = s.etat || 'Pas encore publié';
  pub[PL_S.colVerifLibelle - 1] = 'Vérifier la semaine ➜'; pub[PL_S.colVerif - 1] = false; pub[7] = PL_VERSION; lignes.push(pub);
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
// Les cases recopiées sont rangées comme « Vérifier la semaine » les rangerait (une ancienne semaine : « ½ » retirés).
function plSemaineSuivante_(s, index, estSerie) {
  const sansSeries = valeur => (typeof estSerie === 'function' ? plMorceaux_(valeur).filter(l => !estSerie(l)).join('\n') : valeur);
  const garder = (valeur, atelier) => {
    if (!PL_RECOPIER_CHANTIERS) return '';
    const lus = plLireCase_(valeur, index).morceaux;
    const interdits = PL_CAS_NON_RECOPIES.map(plNorm_);
    if (lus.some(m => interdits.indexOf(plNorm_(m.texte)) > -1)) return '';   // la journée entière est vidée : à ressaisir
    return atelier ? plCompleterAtelier_(valeur, index) : plCompleter_(valeur, index);
  };
  return { lundi: plDecaler_(s.lundi, 7), publier: false, etat: '',
    pose: s.pose.map(g => ({ nom: g.nom, vehicule: g.vehicule, jours: g.jours.map(j => garder(j, false)), vehiculesJour: ['', '', '', '', ''] })),
    atelier: s.atelier.map(g => ({ nom: g.nom, jours: g.jours.map(j => garder(sansSeries(j), true)) })) };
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
      const propre = equipe === 'atelier' ? plCompleterAtelier_(valeur, index) : plCompleter_(valeur, index);
      const ou = (g.nom || '?') + ', ' + PL_JOURS[i].toLowerCase();
      const mot = plMotAEviter_(propre, index);
      if (mot) remarques.push(ou + ' : le mot « ' + mot + ' » ne doit pas être écrit dans le planning (écris « Absent »).');
      if (equipe === 'atelier') { if (plBlocsAtelier_(propre, index).length > 4) remarques.push(ou + ' : plus de 4 tâches dans la journée.'); return propre; }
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
// Le résultat d'une vérification, écrit à côté de la case « Vérifier la semaine » (quand = « 08/12 à 14:05 »)
function plResumeVerif_(remarques, quand) {
  const n = (remarques || []).length;
  if (!n) return '✅ Rien à signaler (' + quand + ')';
  return '⚠ ' + n + ' remarque' + (n > 1 ? 's' : '') + ' (' + quand + ') : passe la souris ici pour ' + (n > 1 ? 'les' : 'la') + ' lire';
}

// ── L'affiche compacte (une ligne par gars) : l'onglet « AFFICHE A3 », et le PDF publié pour les gars ──
// Le texte court d'UNE ligne de case : « 901 LES TILLEULS » → « 901 Tilleuls » (le nom court de LISTES) ; sinon le texte, tel quel
function plCourt_(texte, index) {
  const numero = plNumero_(texte, index), c = numero ? index.parNumero[plNorm_(numero)] : null;
  return c && plNorm_(texte) === plNorm_(c.libelle) ? c.numero + ' ' + (c.court || c.nom) : plTexte_(texte);
}
// Le texte court d'une case de la pose : « 901 Tilleuls » ; plusieurs chantiers : l'un SOUS l'autre, une ligne chacun
// (demande de Franck du 08/12/2026 : jamais côte à côte)
function plTexteAffiche_(valeur, index) {
  return plLireCase_(valeur, index).morceaux.map(m => plPartDevant_(m.quarts, m.texte, index) + plCourt_(m.texte, index)).join('\n');
}
// Le texte court d'une case de l'atelier : la tâche et, DESSOUS, son chantier, comme dans le planning ; plusieurs tâches :
// l'une sous l'autre
function plTexteAfficheAtelier_(valeur, index) {
  const court = l => { const p = plPart_(l); return plPartDevant_(p.quarts, p.texte, index) + plCourt_(p.texte, index); };
  const lignes = [];
  plBlocsAtelier_(valeur, index).forEach(b => { if (b.tache) lignes.push(court(b.tache)); if (b.chantier) lignes.push(court(b.chantier)); });
  return lignes.join('\n');
}
// Marque courte d'un véhicule : « Plateau 2 » → « Pla. » (4 lettres au plus)
function plMarqueVehicule_(v) { const t = plTexte_(v); return t.length <= 4 ? t : t.slice(0, 3) + '.'; }
// Le tableau de l'affiche : { titre, lignes: [[véhicule, nom, lundi…vendredi]], sortes: ['entete'|'section'|'pose'|'atelier'],
//   plusLong: longueur de la plus longue ligne de texte d'une case }. Une case peut avoir plusieurs lignes (séparées par \n).
//   La couleur d'une ligne de pose est celle du véhicule de la semaine (première colonne) ; un jour où le gars change de
//   véhicule est marqué « [Pla.] » au bout de la première ligne de sa case.
function plAffiche_(s, index) {
  const lignes = [plEntetes_(s.lundi)], sortes = ['entete'];
  let plusLong = 0;
  const pousser = (l, sorte) => { lignes.push(l); sortes.push(sorte); l.slice(2).forEach(t => String(t).split('\n').forEach(x => { plusLong = Math.max(plusLong, x.length); })); };
  if (s.pose.length) pousser(['POSE', '', '', '', '', '', ''], 'section');
  s.pose.forEach(g => {
    const duJour = g.vehiculesJour.map(v => plTexte_(v) || g.vehicule);
    pousser([g.vehicule, g.nom].concat(g.jours.map((j, i) => {
      const t = plTexteAffiche_(j, index);
      if (!t || plNorm_(duJour[i]) === plNorm_(g.vehicule)) return t;
      const l = t.split('\n');
      l[0] += ' [' + plMarqueVehicule_(duJour[i]) + ']';
      return l.join('\n');
    })), 'pose');
  });
  if (s.atelier.length) pousser(['ATELIER', '', '', '', '', '', ''], 'section');
  s.atelier.forEach(g => pousser(['', g.nom].concat(g.jours.map(j => plTexteAfficheAtelier_(j, index))), 'atelier'));
  return { titre: 'PLANNING LOUÉ — ' + plTitre_(s.lundi), lignes: lignes, sortes: sortes, plusLong: plusLong };
}
// Largeur estimée d'un texte en gras (Arial), en nombre de fois la taille du texte : une capitale est plus large qu'une minuscule
function plLargeurTexte_(t) {
  let w = 0;
  String(t === null || t === undefined ? '' : t).split('').forEach(c => {
    if (c === ' ') w += 0.28;
    else if (/[MWmw]/.test(c)) w += 0.9;
    else if (/[iIjlftr.,;:'’!|\/()\[\]-]/.test(c)) w += 0.36;
    else if (/[A-ZÀ-Þ]/.test(c)) w += 0.72;
    else w += 0.58;
  });
  return w;
}
// Taille du texte et mesures de l'affiche sur une A3 en paysage (420 × 297 mm, marges de 8 mm) : le plus gros possible.
// Les colonnes « Véhicule » et « Nom » prennent la largeur de leur texte le plus long (un nom ne passe pas à la ligne), les
// cinq jours se partagent le reste.
// Chaque ligne du tableau a la hauteur de sa case la plus remplie (deux chantiers l'un sous l'autre = deux lignes de texte) ;
// si tout ne tient pas, c'est la taille du texte qui baisse (7 points au moins). Tant que le texte reste à 11 points ou plus,
// aucun chantier n'est coupé en deux lignes ; en dessous, on préfère le laisser passer à la ligne plutôt que réduire encore.
// Estimation (largeur des lettres, voir plLargeurTexte_) : à mesurer sur une vraie impression.
// Rend { taille, lignesParCase, largeurs et hauteurs (points d'écran de Google Sheets), largeursMm et hauteursMm } ; la
// première hauteur est celle de la ligne de titre.
function plMesuresAffiche_(a) {
  const largeurUtile = 404, hauteurUtile = 281, mmParPoint = 0.3528;
  const texteDe = t => String(t === null || t === undefined ? '' : t);
  // Les largeurs des 7 colonnes (en mm) à une taille donnée : le véhicule et le nom à leur mesure, dans des limites
  const plusLarge = c => { let w = 0; a.lignes.forEach((l, i) => { if (a.sortes[i] !== 'section') texteDe(l[c]).split('\n').forEach(x => { w = Math.max(w, plLargeurTexte_(x)); }); }); return w; };
  const largeVehicule = plusLarge(0), largeNom = plusLarge(1);
  const colonnes = taille => {
    const mesure = (w, mini, maxi) => Math.min(maxi, Math.max(mini, Math.ceil(w * taille * mmParPoint + 3.5)));
    const v = mesure(largeVehicule, 20, 48), n = mesure(largeNom, 26, 60);
    return [v, n].concat(PL_JOURS.map(() => (largeurUtile - v - n) / 5));
  };
  // Le nombre de lignes de texte de chaque ligne du tableau, à une taille donnée. retourJours faux : rend null si le texte
  // d'un jour devait passer à la ligne (un véhicule ou un nom plus long que la limite de sa colonne, lui, le peut toujours).
  const lignesDe = (taille, retourJours) => {
    const cols = colonnes(taille);
    let coupe = false;
    const n = a.lignes.map((l, i) => {
      if (a.sortes[i] !== 'pose' && a.sortes[i] !== 'atelier') return 1;
      let max = 1;
      l.forEach((t, c) => {
        const place = (cols[c] - 3) / (taille * mmParPoint);
        let k = 0;
        texteDe(t).split('\n').forEach(x => {
          const w = plLargeurTexte_(x);
          const tours = w <= place ? 1 : Math.ceil(w * 1.15 / place);
          if (tours > 1 && c >= 2) coupe = true;
          k += tours;
        });
        max = Math.max(max, k);
      });
      return max;
    });
    return coupe && !retourJours ? null : n;
  };
  const hauteurs = (taille, n) => [1.5 * Math.min(26, taille + 4) * mmParPoint].concat(n.map(k => (1.2 * k + 0.3) * taille * mmParPoint));
  const somme = h => h.reduce((s, x) => s + x, 0);
  const chercher = retourJours => {
    for (let t = 24; t >= 7; t--) { const n = lignesDe(t, retourJours); if (n && somme(hauteurs(t, n)) <= hauteurUtile) return t; }
    return 0;
  };
  let taille = chercher(false);
  if (taille < 11) taille = chercher(true) || 7;
  const n = lignesDe(taille, true), cols = colonnes(taille);
  let h = hauteurs(taille, n);
  const facteur = Math.max(1, hauteurUtile / somme(h));          // la feuille est remplie : la place qui reste est partagée
  h = h.map(x => x * facteur);
  const px = mm => Math.round(mm * 3.7795);                      // 96 points par pouce : ce que comptent les mesures de Google Sheets
  return { taille: taille, lignesParCase: Math.max.apply(null, n.concat([1])), largeurs: cols.map(px), hauteurs: h.map(px), largeursMm: cols, hauteursMm: h };
}
// Les morceaux d'une case de l'AFFICHE (voir plRuns_) : tout est en gras, pour se lire de loin, sauf le numéro du chantier,
// petit et maigre (demande de Franck du 08/12/2026 : les noms des chantiers en gras, le numéro reste petit)
function plRunsAffiche_(texte, index, petit) {
  const t = texte === null || texte === undefined ? '' : String(texte), runs = [];
  let pos = 0;
  plRuns_(t, index, petit, false, true).sort((x, y) => x.debut - y.debut).forEach(x => {
    if (x.debut < pos) return;
    if (x.debut > pos) runs.push({ debut: pos, fin: x.debut, gras: true });
    runs.push(x); pos = x.fin;
  });
  if (t.length > pos) runs.push({ debut: pos, fin: t.length, gras: true });
  return runs;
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
//   I       : les autres cas ; K : les tâches de l'atelier (Huisseries, Préparation…), proposées dans les cases de l'atelier
//   M, N    : M1 « Liste des chantiers », N1 = son état (« à jour du … ») ; M2 « Mettre à jour maintenant », N2 = case à cocher
const PL_L = { lig1: 2, colNumero: 1, colNom: 2, colCourt: 3, colChoix: 4, colVehicule: 6, colCouleur: 7, colCas: 9, colTache: 11,
  colLibelle: 13, colEtat: 14, nbCol: 14, max: 600 };
const PL_L_TITRES = ['N°', 'Chantier', 'Nom court (affiche)', 'Liste de saisie (ne pas modifier)', '', 'Véhicule', 'Couleur (#RRGGBB)', '',
  'Autres cas', '', 'Tâches de l’atelier', '', 'Liste des chantiers', 'jamais mise à jour'];
// L'onglet SALARIÉS : A nom (prénom + initiale), B équipe (Pose / Atelier), C véhicule habituel, D compte de l'appli (verrouillée)
const PL_SAL_TITRES = ['Nom (prénom et initiale)', 'Équipe (Pose ou Atelier)', 'Véhicule habituel', 'Compte de l’appli (réservé à Franck)'];
const PL_COULEUR_DEFAUT = '#FFFFFF', PL_COULEUR_SECTION = '#1A4A8A', PL_COULEUR_ENTETE = '#E8EEF7', PL_COULEUR_CHANGEMENT = '#B7B7B7', PL_ROUGE = '#CC0000';

// La liste de saisie (colonne D de LISTES) : tous les « N° NOM », puis les autres cas
function plChoix_(index) { return index.libelles.concat(index.cas); }
function plCouleurVehicule_(nom, vehicules) {
  const n = plNorm_(nom), v = (vehicules || []).filter(x => plNorm_(x.nom) === n)[0];
  return v && /^#[0-9a-fA-F]{6}$/.test(plTexte_(v.couleur)) ? plTexte_(v.couleur).toUpperCase() : PL_COULEUR_DEFAUT;
}
// Couleurs d'un onglet de semaine, pour ses lignes à partir de la ligne 4 et ses 7 colonnes visibles : { fonds: [[…7]], textes: [[…7]] }.
// Décision de Franck du 08/12/2026 : la couleur est celle de l'ÉQUIPE (le véhicule), jamais celle du chantier.
//   - toute la ligne d'un gars de la pose (véhicule, nom, les cinq jours) ET sa ligne « véhicule du jour » prennent la couleur
//     de son véhicule de la semaine : deux gars du même véhicule ont la même couleur ;
//   - une case « véhicule du jour » REMPLIE est grisée : on voit tout de suite qu'il change de véhicule ce jour-là ;
//   - une case qui contient un mot à éviter est écrite en rouge.
function plStyles_(valeurs, vehicules, index) {
  const v = valeurs || [], fonds = [], textes = [];
  let couleurGars = PL_COULEUR_DEFAUT;                 // la couleur du dernier gars de la pose lu (pour sa ligne « véhicule du jour »)
  for (let l = PL_S.lig1; l <= v.length; l++) {
    const r = v[l - 1] || [], marque = plTexte_(r[PL_S.colMarque - 1]);
    const fond = [], texte = [];
    for (let c = 1; c <= 7; c++) { fond.push(PL_COULEUR_DEFAUT); texte.push('#000000'); }
    if (marque === PL_M.pose) {
      couleurGars = plCouleurVehicule_(r[PL_S.colVehicule - 1], vehicules);
      for (let c = 0; c < 7; c++) fond[c] = couleurGars;
      for (let j = 0; j < 5; j++) if (plMotAEviter_(r[PL_S.colJour1 - 1 + j], index)) texte[2 + j] = PL_ROUGE;
    } else if (marque === PL_M.vehicule) {
      for (let c = 0; c < 7; c++) { fond[c] = couleurGars; texte[c] = '#555555'; }
      for (let j = 0; j < 5; j++) if (plTexte_(r[PL_S.colJour1 - 1 + j])) { fond[2 + j] = PL_COULEUR_CHANGEMENT; texte[2 + j] = '#000000'; }
    } else {
      couleurGars = PL_COULEUR_DEFAUT;
      if (marque === PL_M.titre) { for (let c = 0; c < 7; c++) { fond[c] = PL_COULEUR_SECTION; texte[c] = '#FFFFFF'; } }
      else if (marque === PL_M.atelier) { for (let j = 0; j < 5; j++) if (plMotAEviter_(r[PL_S.colJour1 - 1 + j], index)) texte[2 + j] = PL_ROUGE; }
    }
    fonds.push(fond); textes.push(texte);
  }
  return { fonds: fonds, textes: textes };
}
// Les morceaux d'un texte de case à écrire autrement que le reste : [{ debut, fin, taille, gras }] (positions dans le texte).
//   - le NUMÉRO du chantier est écrit plus petit que son nom (demande de Franck du 08/12/2026) : petit = sa taille ;
//   - tachesEnGras (atelier, dans le planning) : la ligne d'une tâche de la liste est en gras, les autres ne le sont pas.
// Le texte est lu ligne par ligne, et morceau par morceau sur l'affiche (séparés par « / »).
//   - dans le planning, seul le PREMIER MOT de la ligne peut être un numéro (« Livraison 12 portes » : le 12 n'est pas un chantier) ;
//   - partout (vrai, sur l'affiche) : le premier numéro connu du morceau (« Huisseries 405 Upad », « [Pla.] 901 Tilleuls »).
function plRuns_(texte, index, petit, tachesEnGras, partout) {
  const t = texte === null || texte === undefined ? '' : String(texte), runs = [], taches = (index.taches || []).map(plNorm_);
  const voir = (morceau, position) => {
    let numero = null;
    if (partout) { const mots = /\S+/g; let m = null; while (!numero && (m = mots.exec(morceau))) if (plChantier_(m[0], index)) numero = { index: m.index, mot: m[0] }; }
    else { const m = /^(\s*(?:(?:¼|½|¾|1\/4|1\/2|2\/4|3\/4)\s+|[¼½¾])?)(\S+)/.exec(morceau); if (m && plChantier_(m[2], index)) numero = { index: m[1].length, mot: m[2] }; }
    if (numero) runs.push({ debut: position + numero.index, fin: position + numero.index + numero.mot.length, taille: petit, gras: false });
    else if (tachesEnGras && taches.indexOf(plNorm_(morceau)) > -1) runs.push({ debut: position, fin: position + morceau.length, gras: true });
  };
  const coupe = /\n| \/ /g;
  let debut = 0, x = null;
  while ((x = coupe.exec(t))) { voir(t.slice(debut, x.index), debut); debut = x.index + x[0].length; }
  voir(t.slice(debut), debut);
  return runs.filter(r => r.fin > r.debut);
}
// La hauteur d'une ligne d'un onglet de semaine (en points d'écran), d'après ce qui y est écrit : la case la plus remplie
// décide. La ligne « véhicule du jour » est fine ; celle d'un gars est haute (demande de Franck du 08/12/2026).
// largeurs : les largeurs des cinq colonnes des jours (facultatif) ; dans une colonne étroite, un texte prend plus de lignes.
function plHauteur_(marque, ligne, largeurs) {
  if (marque === PL_M.vehicule) return 18;
  if (marque === PL_M.titre) return 24;
  const atelier = marque === PL_M.atelier, lettres = atelier ? 30 : 26;   // lettres qui tiennent sur une ligne d'une colonne de 230
  let n = 1;
  for (let j = 0; j < 5; j++) {
    const depart = PL_LARGEURS[PL_S.colJour1 - 1 + j], large = Number((largeurs || [])[j]) > 0 ? Number(largeurs[j]) : depart;
    const parLigne = Math.max(6, Math.round(lettres * large / depart));
    n = Math.max(n, plMorceaux_((ligne || [])[PL_S.colJour1 - 1 + j]).reduce((s, l) => s + Math.max(1, Math.ceil(l.length / parLigne)), 0));
  }
  return atelier ? Math.max(62, 10 + 16 * n) : Math.max(52, 12 + 18 * n);
}
// ── L'affiche en page à imprimer (planning 1.2) ──
// Le texte d'une case en HTML : les sauts de ligne gardés, le numéro du chantier dans <span class="n"> (petit et maigre)
function plHtmlCase_(texte, index) {
  const t = texte === null || texte === undefined ? '' : String(texte), brut = x => plHtml_(x).replace(/\n/g, '<br>');
  let html = '', pos = 0;
  plRuns_(t, index, 1, false, true).sort((x, y) => x.debut - y.debut).forEach(x => {
    if (x.debut < pos) return;
    html += brut(t.slice(pos, x.debut)) + '<span class="n">' + brut(t.slice(x.debut, x.fin)) + '</span>';
    pos = x.fin;
  });
  return html + brut(t.slice(pos));
}
// Le tableau de l'affiche en HTML, aux mesures d'une A3 en paysage (en millimètres) : mêmes lignes, mêmes couleurs et même
// taille de texte que l'onglet « AFFICHE A3 ». Les hauteurs font ensemble 277 mm : une feuille, moins 4 mm pour les traits
// (même quand l'affiche est trop chargée pour la taille mini : c'est alors le texte qui est réduit à l'impression).
function plHtmlAffiche_(a, vehicules, index) {
  const m = plMesuresAffiche_(a), mm = x => (Math.round(x * 100) / 100) + 'mm', reduit = 277 / m.hauteursMm.reduce((s, x) => s + x, 0);
  const lignes = ['<tr style="height:' + mm(m.hauteursMm[0] * reduit) + '"><td colspan="7" class="t">' + plHtml_(a.titre) + '</td></tr>'];
  a.lignes.forEach((l, i) => {
    const sorte = a.sortes[i], gars = sorte === 'pose' || sorte === 'atelier';
    const fond = sorte === 'pose' ? plCouleurVehicule_(l[0], vehicules) : '';
    const cases = sorte === 'section' ? '<td colspan="7">' + plHtml_(l[0]) + '</td>'
      : l.map((t, c) => '<td' + (gars && c === 0 ? ' class="v"' : '') + '>' + (gars && c >= 2 ? plHtmlCase_(t, index) : plHtml_(t)) + '</td>').join('');
    lignes.push('<tr class="' + sorte + '" style="height:' + mm(m.hauteursMm[i + 1] * reduit) + (fond ? ';background:' + fond : '') + '">' + cases + '</tr>');
  });
  const cols = m.largeursMm.map(x => '<col style="width:' + mm(x) + '">').join('');
  return '<table id="affiche" style="font-size:' + m.taille + 'pt"><colgroup>' + cols + '</colgroup>' + lignes.join('') + '</table>';
}
// La mise en page de l'affiche imprimée. « @page » demande au navigateur une feuille A3 en paysage ; à l'écran l'affiche est
// rangée hors de la vue (elle doit exister à ses vraies mesures pour être mesurée), à l'impression on ne voit qu'elle.
const PL_STYLE_AFFICHE = '<style>@page{size:A3 landscape;margin:8mm}html,body{margin:0;padding:0}'
  + '#affiche{border-collapse:collapse;table-layout:fixed;width:404mm;font-family:Arial,Helvetica,sans-serif;line-height:1.2;color:#000;-webkit-print-color-adjust:exact;print-color-adjust:exact}'
  + '#affiche td{border:0.25mm solid #666;padding:0 1.5mm;vertical-align:middle;font-weight:bold;overflow-wrap:anywhere}'
  + '#affiche td.v{font-weight:normal}#affiche .n{font-size:70%;font-weight:normal}'
  + '#affiche td.t{text-align:center;font-size:1.2em;border:none;border-bottom:0.25mm solid #666}'
  + '#affiche tr.entete td{background:#E8EEF7;text-align:center}#affiche tr.section td{background:#1A4A8A;color:#fff}'
  + '@media screen{#zone{position:absolute;left:-30000px;top:0;width:404mm}}'
  + '@media print{.ecran{display:none!important}#zone{position:static}}</style>';
// Ce que fait la fenêtre : « ajuster » réduit le texte, par demi-point, tant que l'affiche dépasse la hauteur d'une feuille
// (281 mm) ; « imprimer » ouvre la fenêtre d'impression du navigateur ; après l'impression, la petite fenêtre se ferme.
const PL_SCRIPT_AFFICHE = 'function ajuster(){var t=document.getElementById("affiche");if(!t)return;var max=281*96/25.4,s=parseFloat(t.style.fontSize)||10,n=0;'
  + 'while(t.offsetHeight>max&&s>5&&n<80){s-=0.5;t.style.fontSize=s+"pt";n++;}}'
  + 'function imprimer(){try{ajuster();window.print();}catch(e){}}'
  + 'window.onafterprint=function(){try{google.script.host.close();}catch(e){}};';

// ── La fenêtre de « Affiche A3 » : les remarques de la vérification, le bouton qui imprime, et le PDF en secours ──
function plHtml_(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
// affiche : le tableau de plHtmlAffiche_. Sans remarque, la fenêtre d'impression du navigateur s'ouvre toute seule (A3,
// paysage) : il reste à cliquer « Imprimer ». Avec des remarques, rien ne s'ouvre tout seul : elles sont à lire d'abord, et
// le bouton « Imprimer l'affiche » est dessous. Le lien du PDF reste là, en secours.
// Sans « affiche » (ancien appel) : sans remarque le PDF s'ouvre tout seul, si le navigateur le permet.
function plFenetreAffiche_(nom, adresse, remarques, affiche) {
  const r = remarques || [];
  const liste = r.slice(0, 25).map(x => '<li>' + plHtml_(x) + '</li>').join('');
  const haut = r.length
    ? '<p><b>Semaine ' + plHtml_(nom) + ' vérifiée. À regarder avant d’imprimer :</b></p><ul>' + liste + '</ul>' + (r.length > 25 ? '<p>… et ' + (r.length - 25) + ' autre(s).</p>' : '')
    : '<p><b>Semaine ' + plHtml_(nom) + ' vérifiée : rien à signaler.</b></p>';
  const fermer = 'onclick="setTimeout(function(){google.script.host.close();},800)"';
  const gros = 'display:inline-block;padding:12px 22px;background:#1A4A8A;color:#FFFFFF;font-weight:bold;font-size:15px;text-decoration:none;border:none;border-radius:6px;cursor:pointer';
  const pdf = '<a href="' + plHtml_(adresse) + '" target="_blank" ' + fermer + ' ';
  if (!affiche) {
    const bouton = '<p>' + pdf + 'style="' + gros + '">Ouvrir le PDF A3</a></p>';
    const bas = '<p style="color:#666666;font-size:12px">L’affiche est dans l’onglet « ' + plHtml_(PL_ONGLETS.affiche) + ' ». Si le PDF ne s’ouvre pas : Fichier → Imprimer → « Feuille active », papier A3, paysage, « Ajuster à la page ».</p>';
    const seul = r.length ? '' : '<script>try{var w=window.open(' + JSON.stringify(String(adresse)).replace(/</g, '\\u003c') + ',"_blank");if(w){google.script.host.close();}}catch(e){}</script>';
    return '<div style="font-family:Arial,sans-serif;font-size:14px">' + haut + bouton + bas + '</div>' + seul;
  }
  const boutons = '<p><button type="button" onclick="imprimer()" style="' + gros + '">Imprimer l’affiche (A3 paysage)</button></p>'
    + '<p style="font-size:13px">Dans la fenêtre d’impression : choisis l’imprimante, vérifie <b>A3</b> et <b>Paysage</b>, puis clique <b>Imprimer</b>. '
    + 'Si les couleurs manquent : « Plus de paramètres » → coche « Graphiques d’arrière-plan ».</p>';
  const bas = '<p style="color:#666666;font-size:12px">Si rien ne s’ouvre, ou si la feuille sort mal : ' + pdf + '>ouvre le PDF A3</a> et imprime-le. '
    + 'L’affiche est aussi dans l’onglet « ' + plHtml_(PL_ONGLETS.affiche) + ' ».</p>';
  const seul = r.length ? '' : 'setTimeout(imprimer,400);';
  return PL_STYLE_AFFICHE + '<div class="ecran" style="font-family:Arial,sans-serif;font-size:14px">' + haut + boutons + bas + '</div>'
    + '<div id="zone">' + affiche + '</div><script>' + PL_SCRIPT_AFFICHE + seul + '</script>';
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
//   demi-journée    : « ½ Congés » est ajouté, avant (matin) ou après (après-midi) ce qui est déjà écrit. Depuis le 08/12/2026
//                     les chantiers n'ont plus de part devant : c'est l'absence, seule, qui dit « demi-journée ». Rien n'est
//                     retiré de la case (sans part, deux lignes ne disent plus laquelle est celle du matin) : Franck corrige ;
//   atelier         : pareil (le paramètre est gardé pour les appels existants).
// Rend { valeur, change, avant }. Ne change rien si l'absence y est déjà.
function plAvecAbsence_(valeur, duree, libelle, atelier) {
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
  // un chantier seul (il garde l'autre demi-journée), ou plusieurs lignes : l'absence est ajoutée, avant ou après ; rien n'est retiré
  return { valeur: (matin ? [part].concat(lignes) : lignes.concat([part])).join('\n'), change: true, avant: '' };
}

// ─────────────── Series.gs ───────────────
// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — LES SÉRIES D'ATELIER (lot 16)
//
// Ce fichier est recopié dans les DEUX programmes du planning (outils/construire-planning.js), après Regles.gs :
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
  const f = srFormules_(nom), a = SR_S.colAPlanifier, b = SR_S.colSemaine;
  const attendu = [[a, f.aPlanifier], [b, f.semaine]];
  const normal = t => String(t).replace(/[;,]/g, ';');
  const enPlace = attendu.every(x => normal(sh.getRange(SR_S.ligFormule, x[0]).getFormula()) === normal(x[1]));
  if (enPlace) return false;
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

// ─────────────── Affiche.gs ───────────────
// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — ÉCRIRE L'AFFICHE COMPACTE DANS UN ONGLET (lot 11.1)
//
// Partagé par les deux programmes : « Préparer l'affiche A3 » (programme du planning) et le PDF publié pour les gars
// (programme de publication). Une ligne par gars, le texte le plus gros possible, la ligne de la couleur du véhicule du gars,
// les chantiers en gras et l'un sous l'autre, le numéro du chantier plus petit que son nom.
// L'affiche n'est PAS reliée au planning par des formules : elle est refaite à chaque fois.
// ═══════════════════════════════════════════════════════════════════════════════

// sh : un onglet vide (ou à refaire) ; a : ce que rend plAffiche_ ; vehicules : [{ nom, couleur }] ; index : les listes (pour
// écrire le numéro du chantier plus petit que son nom)
function plEcrireAffiche_(sh, a, vehicules, index) {
  const m = plMesuresAffiche_(a), nbLignes = a.lignes.length + 1, nbCol = 7;
  sh.clear();
  // 1. Les valeurs : la ligne de titre, puis le tableau
  const titre = [a.titre, '', '', '', '', '', ''];
  sh.getRange(1, 1, nbLignes, nbCol).setNumberFormat('@').setValues([titre].concat(a.lignes));
  // 2. Les couleurs : toute la ligne d'un gars de la pose a la couleur de son véhicule de la semaine (l'équipe, pas le chantier)
  const fonds = [], textes = [], gras = [];
  for (let i = 0; i < nbLignes; i++) {
    const sorte = i === 0 ? 'titre' : a.sortes[i - 1];
    const fond = [], texte = [], g = [];
    for (let c = 0; c < nbCol; c++) {
      let f = PL_COULEUR_DEFAUT, t = '#000000', b = 'normal';
      if (sorte === 'titre') { b = 'bold'; }
      else if (sorte === 'entete') { f = PL_COULEUR_ENTETE; b = 'bold'; }
      else if (sorte === 'section') { f = PL_COULEUR_SECTION; t = '#FFFFFF'; b = 'bold'; }
      else if (sorte === 'pose') { f = plCouleurVehicule_(a.lignes[i - 1][0], vehicules); b = c === 0 ? 'normal' : 'bold'; }   // le nom et les chantiers en gras
      else if (sorte === 'atelier') b = 'bold';
      fond.push(f); texte.push(t); g.push(b);
    }
    fonds.push(fond); textes.push(texte); gras.push(g);
  }
  const tout = sh.getRange(1, 1, nbLignes, nbCol);
  tout.setBackgrounds(fonds).setFontColors(textes).setFontWeights(gras)
    .setFontFamily('Arial').setFontSize(m.taille).setVerticalAlignment('middle').setWrap(true)
    .setBorder(true, true, true, true, true, true, '#666666', null);
  // Le titre (la semaine et ses dates) : centré sur toute la largeur de l'affiche
  sh.getRange(1, 1, 1, nbCol).merge().setHorizontalAlignment('center').setFontSize(Math.min(26, m.taille + 4)).setBorder(false, false, true, false, false, false);
  // 3. Les chantiers en gras, leur numéro plus petit et maigre (en dernier : un réglage de taille posé après l'effacerait)
  if (index && a.lignes.length) {
    const petit = Math.max(6, Math.round(m.taille * 0.7));
    plEcrireRiches_(sh, 2, 3, a.lignes.map(l => l.slice(2)), a.lignes.map((l, i) => l.slice(2).map(t => (a.sortes[i] === 'pose' || a.sortes[i] === 'atelier' ? plRunsAffiche_(t, index, petit) : []))));
  }
  // 4. Les mesures : tout tient sur la feuille ; une ligne est d'autant plus haute que sa case la plus remplie a de lignes
  m.largeurs.forEach((l, i) => sh.setColumnWidth(i + 1, l));
  m.hauteurs.forEach((h, i) => sh.setRowHeight(i + 1, h));
  sh.setFrozenRows(2);
  return { lignes: nbLignes, colonnes: nbCol, taille: m.taille };
}
// Un texte de case avec des morceaux écrits autrement (runs = [{ debut, fin, taille, gras }], voir plRuns_)
function plRiche_(texte, runs) {
  const t = String(texte === null || texte === undefined ? '' : texte);
  const b = SpreadsheetApp.newRichTextValue().setText(t);
  (runs || []).forEach(r => {
    if (!(r.debut >= 0 && r.fin <= t.length && r.fin > r.debut)) return;
    let style = SpreadsheetApp.newTextStyle();
    if (r.taille) style = style.setFontSize(r.taille);
    if (r.gras === true || r.gras === false) style = style.setBold(r.gras);
    b.setTextStyle(r.debut, r.fin, style.build());
  });
  return b.build();
}
// Écrit un bloc de cases (textes = [[…]]) à partir de (ligne, colonne), chacune avec ses morceaux (runs, de mêmes mesures)
function plEcrireRiches_(sh, ligne, colonne, textes, runs) {
  if (!textes.length || !textes[0].length) return;
  sh.getRange(ligne, colonne, textes.length, textes[0].length)
    .setRichTextValues(textes.map((l, i) => l.map((t, j) => plRiche_(t, ((runs || [])[i] || [])[j]))));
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
// Ce qu'il fait : le menu « Planning Loué » ; la saisie complétée (« 901 » → « 901 LES TILLEULS », « 901 + 903 » → les deux
// chantiers l'un sous l'autre ; à l'atelier « hui 405 » → la tâche et, dessous, le chantier) ; les couleurs par véhicule ;
// « Créer la semaine suivante » ; « Ajouter / Retirer un gars » ; « Vérifier la semaine » (menu, ou case à cocher en haut de la
// semaine) ; « Affiche A3 » (vérifie, prépare l'affiche, ouvre le PDF). Il ne refuse jamais une saisie.
// Les règles (calculs) sont dans Regles.gs, testées sans Google.
// ═══════════════════════════════════════════════════════════════════════════════

// ── Le menu ──
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Planning Loué')
    .addItem('Vérifier la semaine', 'menuVerifier')
    .addItem('Affiche A3 : vérifier, préparer, imprimer', 'menuAffiche')
    .addItem('Vérifier l’atelier (séries)', 'menuVerifierAtelier')
    .addSeparator()
    .addItem('Créer la semaine suivante', 'menuSemaineSuivante')
    .addItem('Ajouter un gars…', 'menuAjouterGars')
    .addItem('Retirer un gars…', 'menuRetirerGars')
    .addSeparator()
    .addItem('Installer le planning (une seule fois)', 'menuInstaller')
    .addItem('Installer les séries d’atelier (une seule fois)', 'menuInstallerSeries')
    .addItem('À propos', 'menuAPropos')
    .addToUi();
}

// ── À chaque saisie dans une semaine : compléter, colorer. Ne lève jamais d'erreur, ne refuse jamais rien. ──
function onEdit(e) {
  try {
    if (!e || !e.range) return;
    const sh = e.range.getSheet(), ss = e.source || SpreadsheetApp.getActiveSpreadsheet();
    // Lot 16 : un état changé à la main dans SÉRIES (« faite ») → le calcul des états (la date « Faite le » se met seule)
    if (sh.getName() === SR_ONGLETS.series) { plgSurEditionSeries_(ss, e.range); return; }
    if (!plLundiDeNom_(sh.getName())) return;
    // La case « Vérifier la semaine » (ligne 2) : cochée, elle lance la vérification, qui la décoche
    if (e.range.getRow() === PL_S.ligPublier && e.range.getColumn() === PL_S.colVerif && e.range.getNumRows() === 1 && e.range.getNumColumns() === 1) {
      const cochee = e.range.getValue();
      if (cochee === true || String(cochee).toUpperCase() === 'TRUE') plgSurCaseVerifier_(ss, sh);
      return;
    }
    plgSurEdition_(ss, sh, e.range);
  } catch (err) { console.error('onEdit :', err && err.message); }
}
// La case « Vérifier la semaine » vient d'être cochée. Lancée par une saisie, cette fonction ne peut pas ouvrir de fenêtre
// (règle de Google) : le résultat est écrit à côté de la case, et la liste complète dans la note de cette case-là.
function plgSurCaseVerifier_(ss, sh) {
  const dire = t => { sh.getRange(PL_S.ligPublier, PL_S.colVerif).setValue(false); sh.getRange(PL_S.ligPublier, PL_S.colVerifEtat).setValue(t).setNote(t); };
  const verrou = LockService.getDocumentLock();
  if (!verrou.tryLock(5000)) { dire('Quelqu’un d’autre lance une commande : recoche dans une minute.'); return 'occupé'; }
  try { plgVerifier_(ss, sh); return 'fait'; }
  catch (err) { dire('⚠ Pas vérifiée : ' + (err && err.message ? err.message : err)); return 'erreur'; }
  finally { verrou.releaseLock(); }
}
function plgSurEdition_(ss, sh, plage) {
  const l1 = plage.getRow(), c1 = plage.getColumn(), l2 = l1 + plage.getNumRows() - 1, c2 = c1 + plage.getNumColumns() - 1;
  if (l2 < PL_S.lig1 || c1 > PL_S.colJour1 + 4) return 'hors du tableau';
  const listes = plgListes_(ss);
  const nb = sh.getLastRow();
  if (nb < PL_S.lig1) return 'vide';
  const valeurs = sh.getRange(1, 1, nb, PL_S.nbCol).getValues();
  // 1. Les cases modifiées de la pose et de l'atelier sont complétées, puis réécrites avec le numéro du chantier en petit
  //    (un gros collage n'est pas traité ici : « Vérifier la semaine » le rattrape)
  const la = Math.max(l1, PL_S.lig1), lb = Math.min(l2, nb), ca = Math.max(c1, PL_S.colJour1), cb = Math.min(c2, PL_S.colJour1 + 4);
  if (lb >= la && cb >= ca && (l2 - l1 + 1) * (c2 - c1 + 1) <= 300) {
    let largeurs = null;
    for (let l = la; l <= lb; l++) {
      const marque = plTexte_(valeurs[l - 1][PL_S.colMarque - 1]);
      if (marque !== PL_M.pose && marque !== PL_M.atelier) continue;
      for (let c = ca; c <= cb; c++) valeurs[l - 1][c - 1] = marque === PL_M.pose ? plCompleter_(valeurs[l - 1][c - 1], listes.index) : plCompleterAtelier_(valeurs[l - 1][c - 1], listes.index);
      plgEcrireRiches_(sh, valeurs, listes.index, l, l, ca, cb);
      largeurs = largeurs || plgLargeursJours_(sh);
      sh.setRowHeight(l, plHauteur_(marque, valeurs[l - 1], largeurs));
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
              if (propre !== plMorceaux_(texte).join('\n')) {
                valeurs[l - 1][c - 1] = propre;
                plgEcrireRiches_(sh, valeurs, listes.index, l, l, c, c);          // planning 1.1 : la case garde ses numéros en petit
                sh.setRowHeight(l, plHauteur_(PL_M.atelier, valeurs[l - 1], plgLargeursJours_(sh)));
              }
            }
          }
        }
        srgCalculer_(ss, plgAujourdhui_());
      }
    } catch (err) { console.error('séries :', err && err.message); }
  }
  // 3. Les couleurs de tout le tableau (le véhicule de chacun, les changements de véhicule en gris, les mots à éviter en rouge)
  plgColorer_(sh, valeurs, listes);
  return 'fait';
}
// Écrit les cases des jours des lignes l1 à l2 (colonnes c1 à c2, les cinq jours par défaut) : le numéro du chantier en petit
// et, à l'atelier, la tâche en gras. Les lignes qui ne sont ni de la pose ni de l'atelier sont réécrites telles quelles.
function plgEcrireRiches_(sh, valeurs, index, l1, l2, c1, c2) {
  const ca = c1 || PL_S.colJour1, cb = c2 || PL_S.colJour1 + 4, textes = [], runs = [];
  for (let l = l1; l <= l2; l++) {
    const r = valeurs[l - 1] || [], marque = plTexte_(r[PL_S.colMarque - 1]), lt = [], lr = [];
    for (let c = ca; c <= cb; c++) {
      const t = r[c - 1] === null || r[c - 1] === undefined ? '' : String(r[c - 1]);
      lt.push(t);
      lr.push(marque === PL_M.pose || marque === PL_M.atelier ? plRuns_(t, index, PL_TAILLES.numero, marque === PL_M.atelier) : []);
    }
    textes.push(lt); runs.push(lr);
  }
  if (!textes.length) return;
  sh.getRange(l1, ca, textes.length, cb - ca + 1).setNumberFormat('@');
  plEcrireRiches_(sh, l1, ca, textes, runs);
}
// Lot 16 : une frappe dans l'onglet SÉRIES. Seule la colonne « État » relance le calcul (le reste est à Franck).
function plgSurEditionSeries_(ss, plage) {
  const c1 = plage.getColumn(), c2 = c1 + plage.getNumColumns() - 1;
  if (plage.getRow() + plage.getNumRows() - 1 < 2 || c1 > SR_C.etat || c2 < SR_C.etat) return 'hors de la colonne État';
  srgCalculer_(ss, plgAujourdhui_());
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
  const taches = v.map(r => plTexte_(r[PL_L.colTache - 1])).filter(Boolean);
  return { chantiers: chantiers, vehicules: vehicules, cas: cas, index: plIndex_(chantiers, cas, taches), tachesVides: !taches.length };
}
// Refaire la liste de saisie (colonne D) d'après les chantiers et les autres cas
function plgRefaireChoix_(ss, listes) {
  const sh = ss.getSheetByName(PL_ONGLETS.listes), choix = plChoix_(listes.index).slice(0, PL_L.max);
  sh.getRange(PL_L.lig1, PL_L.colChoix, PL_L.max, 1).clearContent();
  if (choix.length) sh.getRange(PL_L.lig1, PL_L.colChoix, choix.length, 1).setNumberFormat('@').setValues(choix.map(c => [c]));
}

// ── Écrire une semaine dans son onglet (valeurs, puis présentation). L'onglet est entièrement refait. ──
// largeurs : les largeurs des 7 colonnes, données SEULEMENT pour un onglet neuf (première semaine, « Semaine suivante »). Sans
// elles, les largeurs de l'onglet ne sont pas touchées : celles que Franck règle à la main sont gardées (demande du 08/12/2026).
function plgEcrireSemaine_(ss, sh, s, listes, largeurs) {
  const grille = plGrilleSemaine_(s), nb = grille.length;
  const ancien = sh.getLastRow();
  if (sh.getMaxRows() < nb + 5) sh.insertRowsAfter(sh.getMaxRows(), nb + 5 - sh.getMaxRows());
  if (ancien > nb) sh.getRange(nb + 1, 1, ancien - nb, PL_S.nbCol).clearContent().clearDataValidations().setBackground(PL_COULEUR_DEFAUT);
  const tout = sh.getRange(1, 1, nb, PL_S.nbCol);
  // Format « texte brut » PARTOUT, sauf les deux cases à cocher (« Publier », « Vérifier »), et AVANT d'écrire : « 901 » reste
  // « 901 », « 1/4 » ne devient pas une date, et surtout la date du lundi (colonne H cachée, ligne 1, « 2026-12-07 ») reste un
  // texte. Sans cela, Google en fait une date, et l'onglet n'est plus lisible (défaut trouvé sur le Sheet TEST le 08/12/2026).
  sh.getRange(PL_S.ligTitre, 1, 1, PL_S.nbCol).setNumberFormat('@');
  for (let c = 1; c <= PL_S.nbCol; c++) if (c !== PL_S.colCase && c !== PL_S.colVerif) sh.getRange(PL_S.ligPublier, c).setNumberFormat('@');
  // Les deux cases à cocher sont remises au format automatique : dans un onglet écrit par la version 1.0, la case « Vérifier »
  // était au format texte, et une case à cocher au format texte risque de rendre le texte « TRUE » au lieu de « coché »
  sh.getRange(PL_S.ligPublier, PL_S.colCase).setNumberFormat('General');
  sh.getRange(PL_S.ligPublier, PL_S.colVerif).setNumberFormat('General');
  sh.getRange(PL_S.ligEntetes, 1, nb - PL_S.ligEntetes + 1, PL_S.nbCol).setNumberFormat('@');
  tout.clearDataValidations().setValues(grille);
  // Les deux vraies cases à cocher de la ligne 2 : « Publier pour les gars » et « Vérifier la semaine » (toujours décochée ici)
  sh.getRange(PL_S.ligPublier, PL_S.colCase).insertCheckboxes().setValue(s.publier === true);
  sh.getRange(PL_S.ligPublier, PL_S.colVerif).insertCheckboxes().setValue(false);
  sh.getRange(PL_S.ligPublier, PL_S.colVerifEtat).clearNote();
  // Présentation
  tout.setFontFamily('Arial').setFontSize(10).setVerticalAlignment('middle').setHorizontalAlignment('left').setWrap(true).setFontWeight('normal').setFontStyle('normal');
  // Ligne 1 : « PLANNING LOUÉ », puis la semaine et ses dates, centrées au-dessus des cinq jours (C1 à G1 réunies : la seule
  // réunion de cases de l'onglet, sur une ligne que les programmes ne lisent pas)
  sh.getRange(PL_S.ligTitre, 1, 1, 7).setFontSize(14).setFontWeight('bold');
  sh.getRange(PL_S.ligTitre, PL_S.colTitre, 1, 5).merge().setHorizontalAlignment('center');
  // Ligne 2 : l'état de la publication tient sur C2 et D2 réunies et passe à la ligne, pour se lire en entier (« ⚠ Modifié depuis
  // la publication… Recoche Publier ») ; la ligne a la hauteur de deux lignes de texte
  sh.getRange(PL_S.ligPublier, PL_S.colEtat, 1, 2).merge();
  sh.setRowHeight(PL_S.ligPublier, 36);
  sh.getRange(PL_S.ligPublier, PL_S.colVerifLibelle).setHorizontalAlignment('right').setFontWeight('bold');
  sh.getRange(PL_S.ligEntetes, 1, 1, 7).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE).setHorizontalAlignment('center');
  const li = ss.getSheetByName(PL_ONGLETS.listes);
  const listeChoix = li.getRange(PL_L.lig1, PL_L.colChoix, PL_L.max, 1);
  const listeVehicules = li.getRange(PL_L.lig1, PL_L.colVehicule, 60, 1);
  const listeTaches = li.getRange(PL_L.lig1, PL_L.colTache, 60, 1);
  // Listes de choix réglées sur « afficher un avertissement » : la saisie libre est TOUJOURS acceptée
  const regleChoix = SpreadsheetApp.newDataValidation().requireValueInRange(listeChoix, true).setAllowInvalid(true).build();
  const regleVehicule = SpreadsheetApp.newDataValidation().requireValueInRange(listeVehicules, true).setAllowInvalid(true).build();
  const regleTache = SpreadsheetApp.newDataValidation().requireValueInRange(listeTaches, true).setAllowInvalid(true).build();
  if (largeurs) largeurs.slice(0, 7).forEach((x, i) => { if (x > 0) sh.setColumnWidth(i + 1, x); });
  const largeursJours = plgLargeursJours_(sh);
  for (let l = PL_S.lig1; l <= nb; l++) {
    const marque = grille[l - 1][PL_S.colMarque - 1];
    sh.setRowHeight(l, plHauteur_(marque, grille[l - 1], largeursJours));
    if (marque === PL_M.pose) {
      sh.getRange(l, PL_S.colJour1, 1, 5).setDataValidation(regleChoix).setFontSize(PL_TAILLES.pose).setFontWeight('bold').setHorizontalAlignment('center');
      sh.getRange(l, PL_S.colVehicule).setDataValidation(regleVehicule);
      sh.getRange(l, PL_S.colNom).setFontWeight('bold');
    } else if (marque === PL_M.vehicule) {
      sh.getRange(l, 1, 1, 7).setFontSize(8).setFontStyle('italic');
      sh.getRange(l, PL_S.colJour1, 1, 5).setDataValidation(regleVehicule).setHorizontalAlignment('center');
    } else if (marque === PL_M.atelier) {
      sh.getRange(l, PL_S.colJour1, 1, 5).setDataValidation(regleTache).setFontSize(PL_TAILLES.atelier).setHorizontalAlignment('center');
      sh.getRange(l, PL_S.colNom).setFontWeight('bold');
    } else if (marque === PL_M.titre) {
      sh.getRange(l, 1, 1, 7).setFontWeight('bold');
    }
  }
  sh.hideColumns(PL_S.colMarque);
  sh.setFrozenRows(PL_S.ligEntetes); sh.setFrozenColumns(2);
  plgColorer_(sh, grille, listes);
  // En dernier (un réglage de taille posé après l'effacerait) : le numéro du chantier en petit, la tâche de l'atelier en gras
  if (nb >= PL_S.lig1) plgEcrireRiches_(sh, grille, listes.index, PL_S.lig1, nb);
  // Lot 16 : « À planifier » et « Séries de la semaine », à droite (colonnes J et suivantes), si le registre existe
  try { srgPoserSemaine_(ss, sh); } catch (err) { console.error('séries, zones de la semaine :', err && err.message); }
}
// Les largeurs des 7 colonnes d'un onglet de semaine (celles que Franck a réglées), pour les redonner à la semaine suivante
function plgLargeurs_(sh) {
  try { return PL_LARGEURS.map((x, i) => sh.getColumnWidth(i + 1) || x); } catch (err) { return PL_LARGEURS.slice(); }
}
// Les largeurs des cinq colonnes des jours (pour la hauteur des lignes) ; null si Google ne les donne pas
function plgLargeursJours_(sh) {
  try { return [0, 1, 2, 3, 4].map(j => sh.getColumnWidth(PL_S.colJour1 + j)); } catch (err) { return null; }
}
// La liste des tâches de l'atelier (LISTES, colonne K) : vide, elle reçoit la liste de départ (un Sheet installé avant la
// version 1.1 n'a pas cette colonne). Une liste déjà remplie n'est jamais touchée.
function plgTachesParDefaut_(ss) {
  const li = ss.getSheetByName(PL_ONGLETS.listes);
  if (!li) return false;
  if (li.getRange(PL_L.lig1, PL_L.colTache, 60, 1).getValues().some(x => plTexte_(x[0]))) return false;
  if (!plTexte_(li.getRange(1, PL_L.colTache).getValue())) li.getRange(1, PL_L.colTache).setValue(PL_L_TITRES[PL_L.colTache - 1]).setFontWeight('bold');
  li.getRange(PL_L.lig1, PL_L.colTache, PL_TACHES.length, 1).setValues(PL_TACHES.map(t => [t]));
  return true;
}
// « 08/12 à 14 h 05 », à l'heure de Paris
function plgQuand_() {
  const d = new Date(), f = x => Utilities.formatDate(d, 'Europe/Paris', x);
  return f('dd/MM') + ' à ' + Number(f('HH')) + ' h ' + f('mm');
}
// Le jour d'une date lue dans le Sheet, dans le fuseau du Sheet (« Europe/Paris » si Google ne le donne pas)
function plgIsoDuSheet_(sh, date) {
  let fuseau = 'Europe/Paris';
  try { fuseau = sh.getParent().getSpreadsheetTimeZone() || fuseau; } catch (err) { /* fuseau par défaut */ }
  return Utilities.formatDate(date, fuseau, 'yyyy-MM-dd');
}
// Lire la semaine d'un onglet ; lève une erreur claire s'il n'est pas lisible
function plgLireSemaine_(sh) {
  const nb = sh.getLastRow();
  const valeurs = nb >= 1 ? sh.getRange(1, 1, nb, PL_S.nbCol).getValues() : [];
  // Un onglet créé avant la correction du 08/12/2026 : sa date du lundi est rendue comme une DATE. Elle est relue comme le texte
  // attendu, et la case est réparée (format texte) pour la suite.
  if (plRemettreLundi_(valeurs, d => plgIsoDuSheet_(sh, d))) {
    try { sh.getRange(PL_S.ligTitre, PL_S.colMarque).setNumberFormat('@').setValue(valeurs[PL_S.ligTitre - 1][PL_S.colMarque - 1]); }
    catch (err) { console.error('plgLireSemaine_, réparation de la date du lundi :', err && err.message); }
  }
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
  plgEcrireSemaine_(ss, sh, suivante, listes, plgLargeurs_(depuis));   // mêmes largeurs de colonnes que la semaine d'où l'on part
  ss.setActiveSheet(sh);
  return { ok: true, nom: nom, message: 'La semaine ' + nom + ' (' + plTitre_(suivante.lundi) + ') est créée, avec les mêmes gars, les mêmes véhicules, les chantiers de chacun et les mêmes largeurs de colonnes. '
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
// onglet : la semaine à vérifier (sinon celle qui est ouverte). Le résultat est aussi écrit à côté de la case « Vérifier la semaine ».
function plgVerifier_(ss, onglet) {
  const sh = onglet || plgSemaineActive_(ss);
  plgTachesParDefaut_(ss);
  const listes = plgListes_(ss);
  plgRefaireChoix_(ss, listes);
  const r = plVerifier_(plgLireSemaine_(sh), listes.index);
  // Un onglet resté aux largeurs que posait le programme 1.0 (jamais réglées à la main) prend les nouvelles, plus larges ;
  // dès qu'une largeur a été réglée à la main, aucune n'est touchée
  const anciennes = plgLargeurs_(sh).every((x, i) => x === PL_LARGEURS_1_0[i]);
  plgEcrireSemaine_(ss, sh, r.semaine, listes, anciennes ? PL_LARGEURS : null);
  const v = listes.vehicules.map(x => plNorm_(x.nom));
  r.semaine.pose.forEach(g => { if (plTexte_(g.vehicule) && v.indexOf(plNorm_(g.vehicule)) < 0) r.remarques.push(g.nom + ' : le véhicule « ' + g.vehicule + ' » n’est pas dans la liste (pas de couleur).'); });
  const resultat = sh.getRange(PL_S.ligPublier, PL_S.colVerifEtat);
  resultat.setValue(plResumeVerif_(r.remarques, plgQuand_()));
  if (r.remarques.length) resultat.setNote(r.remarques.slice(0, 40).join('\n'));
  return { nom: sh.getName(), remarques: r.remarques };
}

// ── Affiche A3, en un geste (menu, ou raccourci clavier d'une macro) : la semaine est vérifiée, l'affiche refaite dans un onglet
//    à part, et une fenêtre montre les remarques et ouvre le PDF ──
function menuAffiche() {
  return plgCommande_('Affiche A3', (ss, ui) => {
    const sh = plgSemainePourAffiche_(ss);
    const v = plgVerifier_(ss, sh);
    const r = plgAffiche_(ss, sh);
    plgMontrerAffiche_(ui, r, v.remarques);
    return { nom: r.nom, taille: r.taille, lignes: r.lignes, remarques: v.remarques };
  });
}
// La semaine de l'affiche : l'onglet ouvert si c'est une semaine ; si c'est l'onglet de l'affiche, la semaine qu'il montre
function plgSemainePourAffiche_(ss) {
  const actif = ss.getActiveSheet();
  if (actif && actif.getName() === PL_ONGLETS.affiche) {
    const m = /(\d{4}-S\d{2})/.exec(plTexte_(actif.getRange(2, 9).getValue())), sh = m && plLundiDeNom_(m[1]) ? ss.getSheetByName(m[1]) : null;
    if (sh) return sh;
  }
  return plgSemaineActive_(ss);
}
// La fenêtre de fin : les remarques de la vérification et le bouton du PDF. Si elle ne peut pas s'ouvrir, un simple message.
function plgMontrerAffiche_(ui, r, remarques) {
  const titre = 'Affiche A3 — semaine ' + r.nom;
  try {
    ui.showModalDialog(HtmlService.createHtmlOutput(plFenetreAffiche_(r.nom, r.adresse, remarques, r.html)).setWidth(560).setHeight(remarques.length ? 480 : 300), titre);
  } catch (err) {
    console.error('plgMontrerAffiche_ :', err && err.message);
    ui.alert(titre, (remarques.length ? 'À regarder avant d’imprimer :\n' + remarques.slice(0, 25).join('\n') + '\n\n' : 'Semaine vérifiée : rien à signaler.\n\n')
      + 'L’onglet « ' + PL_ONGLETS.affiche + ' » est prêt. Pour l’imprimer : clique sur le lien « Ouvrir le PDF de l’affiche », en haut à droite de cet onglet.\n'
      + 'Si le lien ne marche pas : Fichier → Imprimer → « Feuille active », papier A3, paysage, « Ajuster à la page ».', ui.ButtonSet.OK);
  }
}
// Refait l'onglet de l'affiche pour une semaine (celle qui est ouverte, si « onglet » n'est pas donné)
function plgAffiche_(ss, onglet) {
  const depuis = onglet || plgSemaineActive_(ss), listes = plgListes_(ss);
  const a = plAffiche_(plgLireSemaine_(depuis), listes.index);
  let sh = ss.getSheetByName(PL_ONGLETS.affiche);
  if (!sh) sh = ss.insertSheet(PL_ONGLETS.affiche, ss.getSheets().length);
  const ecrit = plEcrireAffiche_(sh, a, listes.vehicules, listes.index);
  // Le lien est écrit HORS de la zone imprimée (colonne I), avec la semaine préparée et l'heure
  const adresse = plAdresseExport_(ss.getId(), sh.getSheetId(), 'A3') + '&range=A1:G' + ecrit.lignes;
  sh.getRange(1, 9).setFormula('=HYPERLINK("' + adresse + '";"Ouvrir le PDF de l’affiche")');
  sh.getRange(2, 9).setValue('Semaine ' + depuis.getName() + ', préparée le ' + Utilities.formatDate(new Date(), 'Europe/Paris', 'dd/MM') + ' à ' + Utilities.formatDate(new Date(), 'Europe/Paris', 'HH:mm'));
  sh.setColumnWidth(9, 260);
  ss.setActiveSheet(sh);
  // html : la même affiche en page à imprimer directement depuis le navigateur (A3 paysage)
  return { nom: depuis.getName(), taille: ecrit.taille, lignes: ecrit.lignes, adresse: adresse, html: plHtmlAffiche_(a, listes.vehicules, listes.index) };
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
    li.getRange(PL_L.lig1, PL_L.colTache, PL_TACHES.length, 1).setValues(PL_TACHES.map(t => [t]));
    li.getRange(PL_L.lig1, PL_L.colLibelle).setValue('Mettre à jour maintenant');
    li.getRange(PL_L.lig1, PL_L.colEtat).insertCheckboxes();
    li.getRange(PL_L.lig1, PL_L.colNumero, PL_L.max, 4).setNumberFormat('@');
    li.setFrozenRows(1);
    faits.push('✅ Onglet ' + PL_ONGLETS.listes + ' créé (à remplir : véhicules et couleurs, tâches de l’atelier ; la liste des chantiers arrivera toute seule de l’appli).');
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
    plgEcrireSemaine_(ss, sh, { lundi: lundi, publier: false, etat: '', pose: [], atelier: [] }, plgListes_(ss), PL_LARGEURS.slice());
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
// Vérifier l'atelier : repose les deux zones des semaines si elles ont été abîmées, refait le calcul des états, masque les
// séries faites depuis 7 jours, et dit ce qui est à regarder. Ne bloque jamais rien.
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
  return { ok: true, remarques: remarques, ecrites: r.ecrites, posees: posees,
    message: 'États recalculés (' + r.ecrites + ' cellule(s) mise(s) à jour), ' + r.masquees + ' série(s) faite(s) depuis plus de ' + SR_MASQUER_JOURS + ' jours masquée(s)'
      + (posees ? ', zones reposées dans ' + posees + ' semaine(s)' : '') + '.\n\n'
      + (remarques.length ? remarques.slice(0, 25).join('\n') + (remarques.length > 25 ? '\n… et ' + (remarques.length - 25) + ' autre(s).' : '') : 'Rien à signaler.') };
}
function menuAPropos() {
  const ui = SpreadsheetApp.getUi();
  ui.alert('Planning Loué', PL_VERSION + ' — ' + SR_VERSION + '\n\nCe programme ne touche que ce Sheet. Le PDF des gars et la liste des chantiers sont faits par le programme de publication, '
    + 'dans le compte de Loué.\n\nMode d’emploi : docs/guide-planning.md.', ui.ButtonSet.OK);
}

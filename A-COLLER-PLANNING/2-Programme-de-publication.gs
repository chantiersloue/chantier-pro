// PLANNING LOUÉ — programme de publication, à coller dans un projet Apps Script À PART (script.google.com), dans le compte de Loué.
// NE PAS MODIFIER ICI : fichier fabriqué par outils/construire-planning.js — empreinte 133f612159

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
const CD_VERSION = 'Commandes d’atelier 2.0';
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
  apresBesoin: 'après le besoin', aEnvoyer: 'à envoyer' };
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
// c = { semaine: cdSemaine_ (livraison), besoin: cdSemaine_, signal: cdSignal_, commandeeLe } ; delai = semaines avant le besoin
function cdAlerte_(c, etat, aujourdhui, delai) {
  const E = CD_ETATS, A = CD_ALERTES;
  if (etat === E.annulee || etat === E.recue) return '';
  if (c.semaine.erreur || c.besoin.erreur) return A.semaine;
  if (c.signal.remplacee) return A.remplacee;
  if (c.semaine.code && plDecaler_(plLundiDeNom_(c.semaine.code), 4) < aujourdhui) return A.retard;   // le vendredi est passé
  if (c.signal.arc && c.signal.arc !== c.semaine.code) return A.arcModifie;
  if (etat === E.commandee && cdJoursOuvres_(c.commandeeLe, aujourdhui) >= CD_ARC_JOURS) return A.arcManquant;
  if (c.semaine.code && c.besoin.code && c.semaine.code > c.besoin.code) return A.apresBesoin;
  if (etat === E.aCommander && c.besoin.code && cdSemainesEntre_(aujourdhui, plLundiDeNom_(c.besoin.code)) < delai) return A.aEnvoyer;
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
  const dernier = l => l.map(c => c.code).filter(Boolean).sort().pop() || '';
  let texte, grave = true;
  if (alerte(A.semaine).length) texte = A.semaine;
  else if (alerte(A.arcManquant).length) texte = A.arcManquant;
  else if (alerte(A.retard).length) texte = A.retard + court(alerte(A.retard).map(c => c.code).filter(Boolean).sort()[0]);
  else if (alerte(A.arcModifie).length) texte = A.arcModifie;
  else if (de(E.aCommander).length) texte = 'bon prêt, pas parti';
  else if (de(E.commandee).length) texte = E.commandee;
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
    const sem = cdSemaine_(cel(CD_C.livraison), commandeeLe || aujourdhui);
    if (!sem.erreur && sem.code !== texte(CD_C.livraison)) ecrire(CD_C.livraison, sem.code);
    // 6. Le besoin : celui de la série (la plus proche, s'il y en a plusieurs) ; sans série, ce que Franck a tapé
    const besoins = connues.map(n => registre[n].besoin).filter(Boolean).sort();
    let besoin = besoins.length ? { code: besoins[0] } : cdSemaine_(cel(CD_C.besoin), commandeeLe || aujourdhui);
    if (!besoin.erreur && besoin.code !== texte(CD_C.besoin)) ecrire(CD_C.besoin, besoin.code);
    // 7. L'état et l'alerte, en mots fixes
    const etat = cdEtat_({ annulee: annulee, recu: recu, reliquat: cdReliquat_(cel(CD_C.reliquat)), arcLe: arcLe || !!texte(CD_C.arcLe), livraisonRemplie: !!texte(CD_C.livraison), commandeeLe: commandeeLe });
    const alerte = cdAlerte_({ semaine: sem, besoin: besoin, signal: cdSignal_(cel(CD_C.signal)), commandeeLe: commandeeLe }, etat, aujourdhui, delai);
    if (etat !== texte(CD_C.etat)) ecrire(CD_C.etat, etat);
    if (alerte !== texte(CD_C.alerte)) ecrire(CD_C.alerte, alerte);
    if ((etat === E.recue && recueLe && recueLe <= limite) || (etat === E.annulee && (!commandeeLe || commandeeLe <= limite))) masquer.push(ligne);
    if (etat === E.aCommander) bilan.bons++;
    else if (etat === E.recue) bilan.recues++;
    else if (etat !== E.annulee) bilan.aRecevoir++;
    if (alerte) bilan.alertes[alerte].push((texte(CD_C.fournisseur) ? texte(CD_C.fournisseur).slice(0, 25) + ', ' : '') + 'ligne ' + ligne);
    if (!commandeeLe && !texte(CD_C.commandeeLe) && texte(CD_C.numero) && etat !== E.annulee && etat !== E.recue)
      remarques.push(ou + 'un n° de commande du fournisseur, mais pas de date « Commandée le » (tape « a » pour aujourd’hui).');
    if (!annulee && (famille === CD_FAM.portes || famille === CD_FAM.vitrage)) connues.forEach(n => registre[n].cde[famille].push({ etat: etat, alerte: alerte, code: sem.code || '' }));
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

// ─────────────── Fournisseurs.gs ───────────────
// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — L'ONGLET « FOURNISSEURS » (lot 16 C2)
//
// Ce fichier est recopié dans les DEUX programmes du planning (outils/construire-planning.js), après Commandes.gs.
// L'onglet FOURNISSEURS est rempli À LA MAIN par Franck (fournisseur, familles, contacts, adresse mail, téléphone, mode de
// commande, délai habituel, « à consulter pour les demandes de prix »). Ce programme le LIT seulement :
//   - il sert de liste de choix à la colonne « Fournisseur » de COMMANDES (un nom hors liste est accepté, et signalé) ;
//   - quand un fournisseur n'a qu'une famille, la famille de la commande se remplit seule ;
//   - « Vérifier l'atelier » dit ce qui est à corriger (un nom écrit deux fois, une famille inconnue, une adresse mal écrite).
// RIEN N'EST ENVOYÉ À PERSONNE par ce programme : les adresses ne servent qu'à être lues par Franck.
// LES COORDONNÉES DES FOURNISSEURS SONT DES DONNÉES RÉELLES : elles ne sont que dans le Sheet, JAMAIS dans ce dépôt (public),
// ni dans les tests (qui n'utilisent que des noms inventés).
// ═══════════════════════════════════════════════════════════════════════════════
const FR_VERSION = 'Fournisseurs 1.0';
const FR_TITRES = ['Fournisseur', 'Famille(s)', 'Contact(s)', 'Adresse mail', 'Téléphone', 'Mode de commande', 'Délai habituel (semaines)', 'À consulter', 'Remarque'];
const FR_C = { nom: 1, familles: 2, contacts: 3, mail: 4, tel: 5, mode: 6, delai: 7, consulter: 8, remarque: 9, nb: 9 };
const FR_MODES = ['bon joint', 'texte du mail', 'site', 'devis signé'];
const FR_LIGNES_MAX = 500;         // lignes lues dans FOURNISSEURS, au plus

// ── Les règles (aucun service de Google) ──
// Les familles d'une case : « Panneaux et chants, Bois massif » → ['Panneaux et chants', 'Bois massif'] (séparées par une virgule,
// un point-virgule ou un retour à la ligne ; « et » ne sépare pas : « Panneaux et chants » est UNE famille)
function frFamilles_(texte) {
  return String(texte === null || texte === undefined ? '' : texte).split(/[,;\n]+/).map(plTexte_).filter((f, k, t) => f && t.indexOf(f) === k);
}
// Une adresse mail a-t-elle la forme d'une adresse ? (plusieurs adresses : séparées par une virgule, un point-virgule ou un espace)
function frMailsMalEcrits_(texte) {
  return plTexte_(texte).split(/[\s,;]+/).filter(a => a && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(a));
}
// L'index des fournisseurs. lignes = FOURNISSEURS sans les titres (9 colonnes) ; familles = la liste de RÉGLAGES ATELIER.
// Rend { parNom: { 'fournisseur a': { nom, familles: [...], consulter, ligne } }, nb, problemes: [textes pour Franck] }.
// Un nom écrit deux fois : la PREMIÈRE ligne sert, la seconde est signalée.
function frIndex_(lignes, familles) {
  const parNom = {}, problemes = [];
  let nb = 0;
  (lignes || []).forEach((r, i) => {
    const ligne = i + 2, nom = plTexte_(r[FR_C.nom - 1]), ou = 'FOURNISSEURS, ligne ' + ligne + ' : ';
    if (!nom) {
      if (r.slice(1, FR_C.nb).some(v => v !== false && plTexte_(v))) problemes.push(ou + 'des renseignements, mais pas de nom de fournisseur.');
      return;
    }
    const cle = plNorm_(nom);
    if (parNom[cle]) { problemes.push(ou + '« ' + nom.slice(0, 40) + ' » est déjà écrit ligne ' + parNom[cle].ligne + ' (seule la première ligne sert).'); return; }
    const lues = frFamilles_(r[FR_C.familles - 1]).map(f => cdFamille_(f, familles));
    lues.filter(f => !cdFamilleConnue_(f, familles)).forEach(f => problemes.push(ou + 'la famille « ' + f.slice(0, 40) + ' » n’est pas dans la liste de RÉGLAGES ATELIER (plusieurs familles : séparées par une virgule).'));
    const mode = plTexte_(r[FR_C.mode - 1]);
    if (mode && FR_MODES.indexOf(plNorm_(mode)) < 0) problemes.push(ou + 'le mode de commande « ' + mode.slice(0, 30) + ' » n’est pas dans la liste (' + FR_MODES.join(', ') + ').');
    if (frMailsMalEcrits_(r[FR_C.mail - 1]).length) problemes.push(ou + 'l’adresse mail semble mal écrite.');
    parNom[cle] = { nom: nom, familles: lues, consulter: cdVrai_(r[FR_C.consulter - 1]), ligne: ligne };
    nb++;
  });
  return { parNom: parNom, nb: nb, problemes: problemes };
}

// ── Les gestes sur le Sheet ──
// L'onglet FOURNISSEURS, reconnu à sa ligne de titres EXACTE ; null sinon
function frgOnglet_(ss) {
  const sh = ss.getSheetByName(CD_ONGLETS.fournisseurs);
  if (!sh) return null;
  try {
    const t = sh.getRange(1, 1, 1, FR_C.nb).getValues()[0];
    return FR_TITRES.every((x, i) => plTexte_(t[i]) === x) ? sh : null;
  } catch (err) { return null; }
}
// L'index lu dans le Sheet ; null si l'onglet n'est pas là (ou n'est pas celui du programme)
function frgLire_(ss, familles) {
  const sh = frgOnglet_(ss);
  if (!sh) return null;
  const n = Math.min(FR_LIGNES_MAX, Math.max(0, sh.getLastRow() - 1));
  return frIndex_(n ? sh.getRange(2, 1, n, FR_C.nb).getValues() : [], familles);
}
// Créer l'onglet FOURNISSEURS s'il manque (vide : Franck y colle ses fournisseurs). Un onglet qui existe n'est jamais touché.
// Rend les lignes du bilan.
function frgInstaller_(ss) {
  const nom = CD_ONGLETS.fournisseurs;
  if (ss.getSheetByName(nom)) return [frgOnglet_(ss) ? '• Onglet ' + nom + ' : il existait déjà, pas touché.'
    : '⚠ Un onglet « ' + nom + ' » existe déjà, mais ses titres ne sont pas ceux du programme : il n’est pas lu. Renomme-le, puis relance cette commande.'];
  const sh = ss.insertSheet(nom, ss.getSheets().length), faits = [];
  sh.getRange(1, 1, 1, FR_C.nb).setValues([FR_TITRES]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE).setWrap(true);
  sh.setFrozenRows(1);
  try {
    const n = Math.max(1, sh.getMaxRows() - 1);
    // texte brut partout : un téléphone garde son zéro de tête, une adresse reste une adresse
    sh.getRange(2, 1, n, FR_C.consulter - 1).setNumberFormat('@');                       // pas la case à cocher « À consulter »
    sh.getRange(2, FR_C.remarque, n, 1).setNumberFormat('@');
    sh.getRange(2, FR_C.consulter, n, 1).insertCheckboxes();
    sh.getRange(2, FR_C.mode, n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(FR_MODES, true).setAllowInvalid(true).build());
    [[FR_C.nom, 200], [FR_C.familles, 220], [FR_C.contacts, 200], [FR_C.mail, 240], [FR_C.tel, 130], [FR_C.mode, 130], [FR_C.delai, 110], [FR_C.consulter, 100], [FR_C.remarque, 260]]
      .forEach(x => sh.setColumnWidth(x[0], x[1]));
  } catch (err) { faits.push('⚠ Onglet ' + nom + ' : présentation incomplète (' + err.message + ').'); }
  faits.push('✅ Onglet ' + nom + ' créé, vide : colle-y tes fournisseurs (en « valeurs seulement » : Ctrl+Maj+V).');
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

// ─────────────── Boite.gs ───────────────
// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — LA BOÎTE DES COMMANDES (lot 16 C3)
//
// Ce fichier n'est recopié que dans le PROGRAMME DE PUBLICATION (outils/construire-planning.js). Le contrat est dans
// docs/contrat-commandes.md : un skill écrit un petit fichier à côté d'un bon de commande ou d'un ARC, dans le dossier du
// chantier ; le programme du PC (outils/appli_pc.py) en contrôle la forme et le recopie dans une « boîte » du Drive ;
// ICI, toutes les 10 minutes, la boîte est lue, la commande ou l'ARC est inscrit dans l'onglet COMMANDES, le fichier est
// rangé dans le dossier « traités », et le résultat est écrit dans un fichier « retour » que le programme du PC relit.
//
// RÈGLES :
//   - ÉTEINTE tant que les deux propriétés du script (BOITE_COMMANDES_ID, BOITE_TRAITES_ID) sont vides ;
//   - une case déjà remplie n'est JAMAIS écrasée : une différence est dite dans le retour, jamais appliquée ;
//   - rien n'est deviné : un ARC dont la commande n'est pas trouvée (ou trouvée deux fois) n'est pas inscrit ;
//   - aucune ligne de COMMANDES n'est déplacée ni supprimée ; une ligne nouvelle s'écrit sous la dernière ligne remplie ;
//   - un texte venu d'un fichier n'est jamais écrit comme une formule ;
//   - dans Drive, rien n'est supprimé pour de bon : un fichier traité est RANGÉ dans « traités », et mis à la corbeille au
//     bout de 12 mois ;
//   - TEST et production ne se mélangent pas : le retour dit de quel planning il vient (case « Environnement » de RÉGLAGES ATELIER) ;
//   - rien n'est envoyé à personne ; une panne ici n'empêche jamais la publication du planning (l'appel est protégé).
// Les fonctions « bt…_ » sont des règles (aucun service de Google) ; les fonctions « btg…_ » touchent au Sheet ou au Drive.
// Aucun identifiant ici : le dépôt est public.
// ═══════════════════════════════════════════════════════════════════════════════
const BT_VERSION = 'Boîte des commandes 1.0';
const BT_PROP = { boite: 'BOITE_COMMANDES_ID', traites: 'BOITE_TRAITES_ID', etat: 'BOITE_ETAT' };
const BT_CONTRAT = 1;                    // la version du contrat lue dans les fichiers
const BT_PAR_PASSAGE = 10;               // fichiers traités par passage, au plus (le reste attend le passage suivant)
const BT_TEMPS_MAX = 90 * 1000;          // … et pas plus de 90 secondes : après, les fichiers restants attendent
const BT_ENVS = ['TEST', 'PRODUCTION'];  // la case « Environnement » de RÉGLAGES ATELIER
const BT_LUS_MAX = 200;                  // fichiers regardés dans la boîte par passage, au plus
const BT_OCTETS_MAX = 100 * 1024;
const BT_ESSAIS_MAX = 3;                 // un fichier qui échoue 3 fois (Sheet qui bouge, panne) est rangé comme « refusé »
const BT_RETOUR = 'CHANTIERPRO - retour commandes.json';
const BT_RETOUR_JOURS = 30;              // un résultat reste 30 jours dans le retour (le programme du PC en montre 7)
const BT_RETOUR_MAX = 300;
const BT_TRAITES_JOURS = 365;            // un fichier rangé depuis plus de 12 mois est mis à la corbeille
const BT_PURGE_MAX = 50;                 // … 50 par jour au plus
const BT_NOM = /^(\d+) - CHANTIERPRO - (commande|arc) (.+)\.json$/i;       // le nom donné par le programme du PC
const BT_REF = /^[A-Za-z0-9][A-Za-z0-9-]{2,39}$/;
const BT_ESTIMATION = /\?\s*$/;          // « 2027-S03 ? » dans « Livraison (ARC) » : une estimation du programme, pas un ARC
const BT_R = { inscrit: 'inscrit', complete: 'complété', deja: 'déjà inscrit', refuse: 'refusé' };

// ══════════════════════════════════════════════════════════
// LES RÈGLES (aucun service de Google)
// ══════════════════════════════════════════════════════════
// Un texte venu d'un fichier : une seule ligne, sans espaces en trop, coupé à « max » caractères
function btTexte_(v, max) {
  const t = plTexte_(typeof v === 'string' || typeof v === 'number' ? String(v).replace(/[\r\n\t]+/g, ' ') : '');
  return max && t.length > max ? t.slice(0, max) : t;
}
// Ce qui est écrit dans une case : un texte qui commencerait comme une formule (« = », « + », « - », « @ ») reçoit une
// apostrophe devant, que Google n'affiche pas (c'est sa façon de dire « ceci est du texte »)
function btSur_(t) { return /^[=+\-@]/.test(String(t)) ? '\'' + t : t; }
// Ce qui est relu dans une case, sans cette apostrophe
function btNu_(v) { return plTexte_(v).replace(/^'(?=[=+@\-])/, ''); }
// Le nom d'un fichier de la boîte : « 901 - CHANTIERPRO - commande PORTES-B0012-1.json » → { chantier, sorte, cle }, ou null
function btNom_(nom) {
  const m = BT_NOM.exec(plTexte_(nom));
  return m ? { chantier: m[1], sorte: m[2].toLowerCase(), cle: plTexte_(m[3]) } : null;
}
// Le nom d'un fichier joint (jamais un chemin)
function btFichier_(v) { return btTexte_(v, 200).split(/[\\\/]/).pop().slice(0, 120); }
// Les numéros de série d'un fichier (une liste, ou un texte) → { numeros, illisibles }. La lecture d'un numéro (« b12 » → la
// série n° 12) est celle de cdSeries_ / srLireNumero_ (Commandes.gs, Series.gs) : aucune règle de numéro n'est écrite ici.
function btSeries_(v) { return cdSeries_(Array.isArray(v) ? v.map(x => btTexte_(x, 20)).join(' ') : btTexte_(v, 200)); }
// LIRE UN FICHIER. Rend { f: la commande ou l'ARC, mis au propre } ou { refus: le motif }. La forme est contrôlée ICI aussi
// (le programme du PC l'a déjà fait, mais on ne fait pas confiance à un fichier arrivé par un autre chemin).
function btLire_(texte, nom) {
  const n = btNom_(nom);
  if (!n) return { refus: 'nom de fichier non reconnu' };
  let o = null;
  try { o = JSON.parse(String(texte).replace(/^﻿/, '')); } catch (err) { return { refus: 'fichier illisible (ce n’est pas du JSON)' }; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return { refus: 'fichier illisible (un objet JSON est attendu)' };
  if (Number(o.contrat) !== BT_CONTRAT) return { refus: '« contrat » doit valoir ' + BT_CONTRAT };
  if (plNorm_(o.sorte) !== n.sorte) return { refus: '« sorte » (' + btTexte_(o.sorte, 15) + ') ne va pas avec le nom du fichier (' + n.sorte + ')' };
  const chantier = btTexte_(o.chantier, 12);
  if (chantier !== n.chantier) return { refus: 'le chantier écrit dans le fichier (« ' + chantier + ' ») n’est pas celui du dossier (« ' + n.chantier + ' »)' };
  const ref = btTexte_(o.ref, 60);
  if (ref && !BT_REF.test(ref)) return { refus: 'référence mal formée (3 à 40 lettres sans accent, chiffres ou tirets)' };
  if (ref && plNorm_(ref) !== plNorm_(n.cle)) return { refus: 'la référence du fichier (« ' + ref + ' ») n’est pas celle de son nom (« ' + n.cle.slice(0, 40) + ' »)' };
  let fautif = '';
  const jour = (cle, obligatoire) => {
    const t = btTexte_(o[cle], 12);
    if (!t) { if (obligatoire) fautif = fautif || '« ' + cle + ' » manque'; return ''; }
    if (!plEstIso_(t)) { fautif = fautif || '« ' + cle + ' » n’est pas une date AAAA-MM-JJ'; return ''; }
    return t;
  };
  const s = btSeries_(o.series);
  const f = { sorte: n.sorte, chantier: chantier, ref: ref, fournisseur: btTexte_(o.fournisseur, 60), series: s.numeros, seriesIllisibles: s.illisibles };
  if (n.sorte === 'commande') {
    if (!ref) return { refus: '« ref » manque' };
    f.famille = btTexte_(o.famille, 40); f.resume = btTexte_(o.resume, 120); f.devis = btTexte_(o.devis, 40); f.bon = btFichier_(o.bon);
    f.prepareeLe = jour('preparee_le', true); f.commandeeLe = jour('commandee_le', false);
    f.remplace = btTexte_(o.remplace, 60);
    if (!f.famille) fautif = fautif || '« famille » manque';
    if (!f.fournisseur) fautif = fautif || '« fournisseur » manque';
    if (!f.resume) fautif = fautif || '« resume » manque';
    if (f.remplace && !BT_REF.test(f.remplace)) fautif = fautif || '« remplace » n’est pas une référence';
    if (f.remplace && plNorm_(f.remplace) === plNorm_(ref)) fautif = fautif || 'une commande ne peut pas se remplacer elle-même';
  } else {
    f.arcLe = jour('arc_recu_le', true);
    f.numero = btTexte_(o.numero_commande, 40); f.ecarts = btTexte_(o.ecarts, 200); f.arc = btFichier_(o.arc);
    f.semaine = btTexte_(o.semaine_livraison, 12).toUpperCase();
    if (f.semaine && (!/^\d{4}-S\d{2}$/.test(f.semaine) || !plLundiDeNom_(f.semaine))) fautif = fautif || '« semaine_livraison » n’est pas une semaine AAAA-Sxx';
  }
  return fautif ? { refus: fautif } : { f: f };
}
// Le numéro de chantier écrit en tête d'une case (« 901 LES TILLEULS » → « 901 »)
function btNumeroDe_(v) { const m = /^\s*(\d+)(?=\s|$)/.exec(btNu_(v)); return m ? m[1] : ''; }
// Une ligne de COMMANDES est-elle du chantier « numero » ? Par sa référence (« 901/… »), par le numéro en tête de sa case
// « Chantier », ou par le nom du chantier dans la liste du planning (libelle = « 901 LES TILLEULS »).
function btDuChantier_(r, numero, libelle) {
  const ref = btNu_(r[CD_C.ref - 1]), ch = btNu_(r[CD_C.chantier - 1]);
  if (ref.indexOf(numero + '/') === 0) return true;
  if (btNumeroDe_(ch) === numero) return true;
  const nom = libelle ? plNorm_(libelle.replace(/^\s*\d+\s*/, '')) : '';
  return !!nom && plNorm_(ch) === nom;
}
// Une ligne où rien n'est écrit (ni texte, ni case cochée)
function btLigneVide_(r) { return !r || !r.some(v => v === true || (v !== false && plTexte_(v) !== '')); }
// « a ; b » : ajoute un texte à une remarque, sauf s'il y est déjà
function btAjouter_(actuel, ajout) {
  const a = btNu_(actuel);
  if (!ajout || plNorm_(a).indexOf(plNorm_(ajout)) > -1) return a;
  return a ? a + ' ; ' + ajout : ajout;
}
// La colonne technique « Signal » : « remplacee|arc:2027-S05 »
function btSignal_(actuel, ajout) {
  const s = cdSignal_(actuel);
  if (ajout.remplacee) s.remplacee = true;
  if (ajout.arc) s.arc = ajout.arc;
  return [s.remplacee ? 'remplacee' : '', s.arc ? 'arc:' + s.arc : ''].filter(Boolean).join('|');
}
function btMemesSeries_(a, b) { return a.length === b.length && a.every(x => b.indexOf(x) > -1); }
// INSCRIRE UNE COMMANDE. f = btLire_(…).f ; lignes = COMMANDES sans les titres ; listes = cdgListes_ ; aujourdhui.
// Rend { resultat, message, ligne, ecritures: [{ ligne, col, valeur, date }] } : rien n'est écrit ici.
function btCommande_(f, lignes, listes, aujourdhui) {
  const L = listes || {}, chantiers = L.chantiers || { parNom: {}, parNumero: {} }, familles = L.familles || CD_FAMILLES_DEFAUT;
  const libelle = chantiers.parNumero[f.chantier] || '', famille = cdFamille_(f.famille, familles), refComplete = f.chantier + '/' + f.ref;
  const ecritures = [], notes = [], differences = [];
  const texte = (r, c) => btNu_(r[c - 1]), coche = (r, c) => cdVrai_(r[c - 1]);
  const ouverte = r => !coche(r, CD_C.recu) && !coche(r, CD_C.annulee);
  let cible = -1, mode = 'nouvelle';
  lignes.forEach((r, i) => { if (cible < 0 && plNorm_(texte(r, CD_C.ref)) === plNorm_(refComplete)) { cible = i; mode = 'connue'; } });
  if (cible < 0) {
    // une commande que Franck a déjà tapée à la main : même chantier, même famille, mêmes séries, pas de « Réf. »
    const candidats = [];
    lignes.forEach((r, i) => {
      if (btLigneVide_(r) || texte(r, CD_C.ref) || !ouverte(r) || !btDuChantier_(r, f.chantier, libelle)) return;
      if (plNorm_(cdFamille_(r[CD_C.famille - 1], familles)) !== plNorm_(famille)) return;
      const s = cdSeries_(r[CD_C.series - 1]).numeros;
      if (!btMemesSeries_(s, f.series)) return;
      if (!f.series.length && plNorm_(texte(r, CD_C.fournisseur)) !== plNorm_(f.fournisseur)) return;   // sans série : le même fournisseur aussi
      candidats.push(i);
    });
    if (candidats.length === 1) { cible = candidats[0]; mode = 'rattachee'; }
    else if (candidats.length > 1) notes.push(candidats.length + ' lignes tapées à la main pouvaient correspondre (lignes ' + candidats.map(i => i + 2).join(', ') + ') : une ligne a été ajoutée, vérifie qu’il n’y a pas de doublon');
  }
  let ligne;
  if (cible < 0) {
    let derniere = 0;
    lignes.forEach((r, i) => { if (!btLigneVide_(r)) derniere = i + 1; });
    ligne = derniere + 2;
  } else ligne = cible + 2;
  const r = cible < 0 ? [] : lignes[cible];
  const poser = (col, valeur, nom, date) => {
    if (!valeur) return;
    const actuel = cible < 0 ? '' : (date ? srIso_(r[col - 1]) || texte(r, col) : texte(r, col));
    if (!actuel) ecritures.push({ ligne: ligne, col: col, valeur: valeur, date: !!date });
    else if (nom && plNorm_(actuel) !== plNorm_(valeur)) differences.push('« ' + nom + ' » : le fichier dit « ' + String(valeur).slice(0, 40) + ' », la ligne dit « ' + actuel.slice(0, 40) + ' »');
  };
  poser(CD_C.fournisseur, f.fournisseur, 'Fournisseur');
  poser(CD_C.famille, famille, 'Famille');
  poser(CD_C.chantier, libelle || f.chantier, '');
  poser(CD_C.series, f.series.join(' '), mode === 'connue' ? 'Série(s)' : '');
  poser(CD_C.resume, f.resume, 'Résumé');
  poser(CD_C.devis, f.devis, 'N° devis');
  poser(CD_C.bon, f.bon, 'Bon');
  poser(CD_C.commandeeLe, f.commandeeLe, 'Commandée le', true);
  if (mode !== 'connue') ecritures.push({ ligne: ligne, col: CD_C.ref, valeur: refComplete });
  // Annule et remplace : l'ancienne commande est signalée ; c'est Franck qui coche « Annulée »
  if (f.remplace) {
    const ancienne = lignes.findIndex(x => plNorm_(texte(x, CD_C.ref)) === plNorm_(f.chantier + '/' + f.remplace));
    if (ancienne < 0) notes.push('la commande à remplacer (« ' + f.remplace + ' ») n’est pas dans COMMANDES');
    else {
      const x = lignes[ancienne], signal = btSignal_(x[CD_C.signal - 1], { remplacee: true }), remarque = btAjouter_(x[CD_C.remarque - 1], 'remplacée par ' + f.ref);
      if (signal !== texte(x, CD_C.signal)) ecritures.push({ ligne: ancienne + 2, col: CD_C.signal, valeur: signal });
      if (remarque !== texte(x, CD_C.remarque)) ecritures.push({ ligne: ancienne + 2, col: CD_C.remarque, valeur: remarque });
      notes.push('la commande ' + f.remplace + ' (ligne ' + (ancienne + 2) + ') est marquée « remplacée : à annuler » : coche « Annulée » toi-même');
    }
  }
  if (!libelle) notes.push('le chantier n° ' + f.chantier + ' n’est pas dans la liste du planning : son numéro est écrit seul');
  if (!cdFamilleConnue_(famille, familles)) notes.push('la famille « ' + famille + ' » n’est pas dans la liste de RÉGLAGES ATELIER');
  if (L.fournisseurs && L.fournisseurs.nb && !L.fournisseurs.parNom[plNorm_(f.fournisseur)]) notes.push('le fournisseur « ' + f.fournisseur + ' » n’est pas dans l’onglet FOURNISSEURS');
  if (f.seriesIllisibles.length) notes.push('série(s) illisible(s), laissée(s) de côté : ' + f.seriesIllisibles.join(' ').slice(0, 40));
  differences.forEach(d => notes.push(d + ' : la ligne n’est pas changée'));
  const ecrit = ecritures.some(e => e.ligne === ligne);
  const quoi = mode === 'nouvelle' ? 'commande ajoutée ligne ' + ligne + ', à l’état « à commander »' + (f.commandeeLe ? ' (commandée le ' + cdJjmmaaaa_(f.commandeeLe) + ')' : '')
    : mode === 'rattachee' ? 'rattachée à la ligne ' + ligne + ', tapée à la main : seules ses cases vides sont remplies'
      : ecrit ? 'ligne ' + ligne + ' complétée (cases vides seulement)' : 'déjà inscrite ligne ' + ligne + ' : rien à changer';
  return { resultat: mode === 'connue' ? (ecrit ? BT_R.complete : BT_R.deja) : BT_R.inscrit, message: [quoi].concat(notes).join(' ; '), ligne: ligne, ecritures: ecritures };
}
// INSCRIRE UN ARC. La ligne est cherchée dans le même chantier : par la référence, sinon par le n° de commande du fournisseur,
// sinon par le fournisseur et la série s'il n'y a qu'UNE ligne possible (ni reçue, ni annulée). Sinon : rien, et on le dit.
function btArc_(f, lignes, listes, aujourdhui) {
  const L = listes || {}, chantiers = L.chantiers || { parNom: {}, parNumero: {} }, libelle = chantiers.parNumero[f.chantier] || '';
  const texte = (r, c) => btNu_(r[c - 1]), coche = (r, c) => cdVrai_(r[c - 1]);
  const refuser = motif => ({ resultat: BT_R.refuse, message: motif + '. Rien n’est inscrit : recopie l’ARC à la main dans sa ligne.', ligne: 0, ecritures: [] });
  const duChantier = [];
  lignes.forEach((r, i) => { if (!btLigneVide_(r) && btDuChantier_(r, f.chantier, libelle)) duChantier.push(i); });
  let trouvees = f.ref ? duChantier.filter(i => plNorm_(texte(lignes[i], CD_C.ref)) === plNorm_(f.chantier + '/' + f.ref)) : [], par = 'sa référence';
  if (!trouvees.length && f.numero) { trouvees = duChantier.filter(i => plNorm_(texte(lignes[i], CD_C.numero)) === plNorm_(f.numero)); par = 'son n° de commande'; }
  if (!trouvees.length && f.fournisseur && f.series.length) {
    trouvees = duChantier.filter(i => {
      const r = lignes[i];
      return !coche(r, CD_C.recu) && !coche(r, CD_C.annulee) && plNorm_(texte(r, CD_C.fournisseur)) === plNorm_(f.fournisseur)
        && cdSeries_(r[CD_C.series - 1]).numeros.some(n => f.series.indexOf(n) > -1);
    });
    par = 'son fournisseur et sa série';
  }
  if (!trouvees.length) return refuser('la commande de cet ARC n’a pas été trouvée dans COMMANDES (chantier ' + f.chantier + ')');
  if (trouvees.length > 1) return refuser('plusieurs lignes peuvent être la commande de cet ARC (lignes ' + trouvees.map(i => i + 2).join(', ') + ')');
  const i = trouvees[0], r = lignes[i], ligne = i + 2, ecritures = [], notes = [];
  const quand = 'ARC du ' + cdJjmmaaaa_(f.arcLe);
  const arcLe = srIso_(r[CD_C.arcLe - 1]);
  if (!arcLe && !texte(r, CD_C.arcLe)) ecritures.push({ ligne: ligne, col: CD_C.arcLe, valeur: f.arcLe, date: true });
  else if (arcLe !== f.arcLe) notes.push('« ARC reçu le » : le fichier dit ' + cdJjmmaaaa_(f.arcLe) + ', la ligne dit autre chose : pas changée');
  if (f.numero) {
    if (!texte(r, CD_C.numero)) ecritures.push({ ligne: ligne, col: CD_C.numero, valeur: f.numero });
    else if (plNorm_(texte(r, CD_C.numero)) !== plNorm_(f.numero)) notes.push('« N° cde fournisseur » : le fichier dit « ' + f.numero + ' », la ligne dit « ' + texte(r, CD_C.numero).slice(0, 40) + ' » : pas changée');
  }
  let remarque = btNu_(r[CD_C.remarque - 1]);
  if (f.semaine) {
    const actuelle = texte(r, CD_C.livraison);
    if (!actuelle || BT_ESTIMATION.test(actuelle)) ecritures.push({ ligne: ligne, col: CD_C.livraison, valeur: f.semaine });   // vide, ou une simple estimation du programme
    else {
      const lue = cdSemaine_(r[CD_C.livraison - 1], srIso_(r[CD_C.commandeeLe - 1]) || aujourdhui);
      if (lue.erreur || lue.code !== f.semaine) {
        remarque = btAjouter_(remarque, quand + ' : livraison annoncée ' + f.semaine);
        notes.push('la semaine de livraison écrite (« ' + actuelle.slice(0, 20) + ' ») n’est pas remplacée : alerte « ' + CD_ALERTES.arcModifie + ' », l’ARC annonce ' + f.semaine + ' — corrige la case toi-même');
      }
    }
    const signal = btSignal_(r[CD_C.signal - 1], { arc: f.semaine });
    if (signal !== texte(r, CD_C.signal)) ecritures.push({ ligne: ligne, col: CD_C.signal, valeur: signal });
  }
  if (f.ecarts) remarque = btAjouter_(remarque, 'ARC : ' + f.ecarts);
  if (remarque !== btNu_(r[CD_C.remarque - 1])) ecritures.push({ ligne: ligne, col: CD_C.remarque, valeur: remarque });
  if (f.seriesIllisibles.length) notes.push('série(s) illisible(s) dans le fichier : ' + f.seriesIllisibles.join(' ').slice(0, 40));
  const quoi = ecritures.length ? 'ARC inscrit ligne ' + ligne + ' (commande retrouvée par ' + par + ')' : 'ARC déjà inscrit ligne ' + ligne + ' : rien à changer';
  return { resultat: ecritures.length ? BT_R.inscrit : BT_R.deja, message: [quoi].concat(notes).join(' ; '), ligne: ligne, ecritures: ecritures };
}
// L'ordre de traitement : les commandes avant les ARC (un ARC arrivé avec sa commande la trouve), puis par nom
function btOrdre_(a, b) {
  const na = btNom_(a.nom), nb = btNom_(b.nom), ra = na && na.sorte === 'commande' ? 0 : 1, rb = nb && nb.sorte === 'commande' ? 0 : 1;
  return ra !== rb ? ra - rb : (a.nom < b.nom ? -1 : a.nom > b.nom ? 1 : 0);
}
// Le fichier « retour » : les résultats gardés (30 jours, 300 au plus), les plus récents à la fin
function btRetour_(ancien, env, nouveaux, aujourdhui, quand) {
  const limite = plDecaler_(aujourdhui, -BT_RETOUR_JOURS);
  const gardes = ancien && ancien.planning === env && Array.isArray(ancien.resultats) ? ancien.resultats.filter(x => x && typeof x.le === 'string' && x.le >= limite) : [];
  return { contrat: BT_CONTRAT, planning: env, ecrit_le: quand, resultats: gardes.concat(nouveaux).slice(-BT_RETOUR_MAX) };
}

// ══════════════════════════════════════════════════════════
// LES GESTES (Drive, Sheet)
// ══════════════════════════════════════════════════════════
function btgProp_(nom) { return String(PropertiesService.getScriptProperties().getProperty(nom) || '').trim(); }
function btgEtat_() {
  let e = null;
  try { e = JSON.parse(btgProp_(BT_PROP.etat) || '{}'); } catch (err) { e = null; }
  if (!e || typeof e !== 'object') e = {};
  if (!e.essais || typeof e.essais !== 'object') e.essais = {};      // essais ratés, par identifiant de fichier
  if (!e.faits || typeof e.faits !== 'object') e.faits = {};        // fichiers inscrits mais pas encore rangés
  return e;
}
// Écrire le plan d'une inscription. Relit COMMANDES juste avant (une ligne visée qui a changé depuis la lecture : rien n'est
// écrit, le fichier attend le passage suivant) et juste après. Rend true si c'est écrit.
function btgEcrire_(sh, lignes, plan) {
  if (!plan.ecritures.length) return true;
  const maintenant = cdgLire_(sh), visees = plan.ecritures.map(e => e.ligne).filter((l, k, t) => t.indexOf(l) === k);
  const meme = l => {
    const avant = lignes[l - 2], la = maintenant[l - 2];
    if (!avant) return btLigneVide_(la);                                   // une ligne nouvelle : toujours libre ?
    return !!la && avant.every((v, k) => cdgBrut_(v) === cdgBrut_(la[k]));
  };
  if (!visees.every(meme)) return false;
  const derniere = Math.max.apply(null, visees);
  if (derniere > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), derniere - sh.getMaxRows() + 20);
  plan.ecritures.forEach(e => {
    const c = sh.getRange(e.ligne, e.col);
    if (e.date) { const p = e.valeur.split('-').map(Number); c.setNumberFormat('dd/MM/yyyy').setValue(new Date(p[0], p[1] - 1, p[2])); }
    else c.setNumberFormat('@').setValue(btSur_(e.valeur));
  });
  // relue juste après : ce qui devait être écrit y est-il ?
  try {
    SpreadsheetApp.flush();
    const apres = cdgLire_(sh);
    const bon = plan.ecritures.every(e => { const v = (apres[e.ligne - 2] || [])[e.col - 1]; return e.date ? srIso_(v) === e.valeur : btNu_(v) === plTexte_(e.valeur); });
    if (!bon) plan.message += ' ; ⚠ la relecture ne retrouve pas tout ce qui a été écrit : regarde la ligne ' + plan.ligne;
  } catch (err) { console.error('boîte, relecture :', err && err.message); }
  return true;
}
// LE PASSAGE (appelé toutes les 10 minutes par le programme de publication, dans un bloc protégé).
// ss = le classeur du planning ; aujourdhui = « AAAA-MM-JJ » ; maintenant = l'instant (millisecondes).
// Rend '' quand il n'y a rien à dire (boîte éteinte, ou vide), sinon une phrase pour le bilan du passage.
function btgPassage_(ss, aujourdhui, maintenant) {
  const idBoite = btgProp_(BT_PROP.boite), idTraites = btgProp_(BT_PROP.traites);
  if (!idBoite || !idTraites) return '';                                    // éteinte
  if (idBoite === idTraites) return '⚠ la boîte et « traités » sont le même dossier : rien n’est lu';
  const debut = Date.now(), boite = DriveApp.getFolderById(idBoite), traites = DriveApp.getFolderById(idTraites);
  const etat = btgEtat_(), etatAvant = JSON.stringify(etat);
  const garder = () => { const t = JSON.stringify(etat); if (t !== etatAvant) PropertiesService.getScriptProperties().setProperty(BT_PROP.etat, t); };
  // 1. Ce qu'il y a dans la boîte
  const fichiers = [], presents = {}, it = boite.getFiles();
  let vus = 0, retour = null;
  while (it.hasNext() && vus < BT_LUS_MAX) {
    const x = it.next(), nom = String(x.getName());
    vus++;
    if (x.isTrashed()) continue;
    if (nom === BT_RETOUR) { retour = retour || x; continue; }
    if (!/\.json$/i.test(nom)) continue;                                    // une copie en cours (« .partiel »), autre chose
    const id = String(x.getId()), modifie = x.getLastUpdated().getTime();
    presents[id] = true;
    // déjà inscrit à un passage d'avant, mais resté dans la boîte (le rangement avait échoué) : on réessaie de le ranger, sans le relire
    if (etat.faits[id] === modifie) { try { x.moveTo(traites); delete etat.faits[id]; } catch (err) { console.error('boîte, rangement de ' + nom + ' :', err && err.message); } continue; }
    fichiers.push({ api: x, nom: nom, id: id, modifie: modifie });
  }
  if (!it.hasNext()) [etat.faits, etat.essais].forEach(m => Object.keys(m).forEach(id => { if (!presents[id]) delete m[id]; }));   // la mémoire ne garde que ce qui est encore là
  let purges = 0;
  if (etat.purge !== aujourdhui) { purges = btgPurger_(traites, maintenant); etat.purge = aujourdhui; }
  const purge = purges ? purges + ' ancien(s) fichier(s) de « traités » mis à la corbeille' : '';
  if (!fichiers.length) { garder(); return purge; }
  // 2. Est-ce bien la boîte de CE planning ?
  const attendent = fichiers.length + ' fichier(s) attendent dans la boîte';
  const sh = cdgOnglet_(ss);
  if (!sh) { garder(); return '⚠ ' + attendent + ', mais l’onglet COMMANDES n’est pas installé dans ce planning : rien n’est lu'; }
  const env = srgReglages_(ss).env;
  if (BT_ENVS.indexOf(env) < 0) { garder(); return '⚠ ' + attendent + ', mais la case « Environnement » de RÉGLAGES ATELIER ne dit ni TEST ni PRODUCTION : rien n’est lu'; }
  let ancien = null;
  if (retour) { try { ancien = JSON.parse(retour.getBlob().getDataAsString('UTF-8')); } catch (err) { ancien = null; } }
  if (ancien && BT_ENVS.indexOf(ancien.planning) > -1 && ancien.planning !== env) {
    garder();
    return '⚠ cette boîte sert déjà au planning de ' + ancien.planning + ' (son fichier « retour » le dit) et ce planning est celui de ' + env + ' : rien n’est lu';
  }
  // 3. Les fichiers, un par un : les commandes avant les ARC, 10 au plus, et pas plus de 90 secondes
  fichiers.sort(btOrdre_);
  const listes = cdgListes_(ss), resultats = [], compte = {}, dejaVus = {};
  let ecrit = false, attente = 0;
  fichiers.slice(0, BT_PAR_PASSAGE).forEach(x => {
    if (Date.now() - debut > BT_TEMPS_MAX) { attente++; return; }
    const n = btNom_(x.nom) || { chantier: '', sorte: '', cle: '' };
    let plan = null;
    try {
      if (x.api.getSize() > BT_OCTETS_MAX) plan = { resultat: BT_R.refuse, message: 'fichier trop gros (plus de 100 Ko)', ecritures: [] };
      else {
        const texte = x.api.getBlob().getDataAsString('UTF-8'), cle = plNorm_(x.nom), lu = btLire_(texte, x.nom);
        if (lu.refus) plan = { resultat: BT_R.refuse, message: lu.refus, ecritures: [] };
        else if (lu.f.sorte === 'commande' && dejaVus[cle] !== undefined) {
          // deux fichiers « commande » de même référence dans le même chantier : le second n'est jamais inscrit
          plan = dejaVus[cle] === texte ? { resultat: BT_R.deja, message: 'le même fichier était deux fois dans la boîte : inscrit une seule fois', ecritures: [] }
            : { resultat: BT_R.refuse, message: 'un autre fichier « commande » porte la même référence dans ce chantier : le second n’est pas inscrit', ecritures: [] };
        } else {
          const lignes = cdgLire_(sh);
          plan = lu.f.sorte === 'commande' ? btCommande_(lu.f, lignes, listes, aujourdhui) : btArc_(lu.f, lignes, listes, aujourdhui);
          if (!btgEcrire_(sh, lignes, plan)) plan = null;                   // COMMANDES a bougé : au passage suivant
          else { if (plan.ecritures.length) ecrit = true; if (lu.f.sorte === 'commande') dejaVus[cle] = texte; }
        }
      }
    } catch (err) { console.error('boîte, ' + x.nom + ' :', err && err.message); plan = null; }
    if (!plan) {
      etat.essais[x.id] = (etat.essais[x.id] || 0) + 1;
      if (etat.essais[x.id] < BT_ESSAIS_MAX) { attente++; return; }
      plan = { resultat: BT_R.refuse, message: 'n’a pas pu être inscrit après ' + BT_ESSAIS_MAX + ' essais (le Sheet bougeait, ou une panne) : recopie-le à la main', ecritures: [] };
    }
    delete etat.essais[x.id];
    try { x.api.moveTo(traites); }
    catch (err) {
      console.error('boîte, rangement de ' + x.nom + ' :', err && err.message);
      etat.faits[x.id] = x.modifie;                                         // il ne sera pas relu : seulement rangé, dès que possible
      plan.message += ' ; ⚠ le fichier n’a pas pu être rangé dans « traités » (ce sera refait au prochain passage)';
    }
    compte[plan.resultat] = (compte[plan.resultat] || 0) + 1;
    resultats.push({ fichier: x.nom.replace(/^\d+ - /, ''), chantier: n.chantier, sorte: n.sorte, ref: n.cle, resultat: plan.resultat, message: plan.message, le: aujourdhui });
  });
  // 4. Le calcul des états et des alertes, tout de suite (le même que celui du planning), le « retour », la mémoire
  if (ecrit) { try { cdgCalculer_(ss, aujourdhui); } catch (err) { console.error('boîte, calcul :', err && err.message); } }
  let retourRate = '';
  if (resultats.length) { try { btgEcrireRetour_(boite, env, ancien, retour, resultats, aujourdhui, maintenant); } catch (err) { console.error('boîte, retour :', err && err.message); retourRate = ' ; ⚠ le fichier « retour » n’a pas pu être écrit'; } }
  garder();
  const reste = fichiers.length - Math.min(fichiers.length, BT_PAR_PASSAGE) + attente;
  return [resultats.length + ' fichier(s) traité(s)' + (resultats.length ? ' (' + Object.keys(compte).map(k => compte[k] + ' ' + k).join(', ') + ')' : '') + (reste ? ', ' + reste + ' en attente du prochain passage' : '') + retourRate, purge].filter(Boolean).join(' ; ');
}
// Le fichier « retour » de la boîte : créé s'il manque, complété sinon
function btgEcrireRetour_(boite, env, ancien, fichier, resultats, aujourdhui, maintenant) {
  const quand = Utilities.formatDate(new Date(maintenant), 'Europe/Paris', 'yyyy-MM-dd HH:mm');
  if (!fichier) { const it = boite.getFilesByName(BT_RETOUR); if (it.hasNext()) { fichier = it.next(); try { ancien = JSON.parse(fichier.getBlob().getDataAsString('UTF-8')); } catch (err) { ancien = null; } } }
  const texte = JSON.stringify(btRetour_(ancien, env, resultats, aujourdhui, quand), null, 1);
  if (fichier) fichier.setContent(texte);
  else boite.createFile(BT_RETOUR, texte, 'application/json');
}
// Les fichiers rangés depuis plus de 12 mois : à la corbeille (récupérables 30 jours), 50 par jour au plus
function btgPurger_(traites, maintenant) {
  const limite = maintenant - BT_TRAITES_JOURS * 86400000, it = traites.getFiles();
  let n = 0, vus = 0;
  while (it.hasNext() && n < BT_PURGE_MAX && vus < 1000) {
    const x = it.next();
    vus++;
    try { if (/\.json$/i.test(String(x.getName())) && !x.isTrashed() && x.getLastUpdated().getTime() < limite) { x.setTrashed(true); n++; } }
    catch (err) { console.error('boîte, purge :', err && err.message); }
  }
  return n;
}
// Des lignes pour « verifierPublication » : où en est la boîte. ouvrir() rend le classeur du planning. Ne modifie rien.
function btgVerifier_(ouvrir) {
  const idBoite = btgProp_(BT_PROP.boite), idTraites = btgProp_(BT_PROP.traites);
  if (!idBoite && !idTraites) return '• Boîte des commandes : éteinte (' + BT_PROP.boite + ' et ' + BT_PROP.traites + ' ne sont pas réglées) — facultatif';
  if (!idBoite || !idTraites) return '❌ Boîte des commandes : il faut les DEUX propriétés ' + BT_PROP.boite + ' et ' + BT_PROP.traites + ' (une seule est réglée) : elle reste éteinte';
  if (idBoite === idTraites) return '❌ Boîte des commandes : la boîte et « traités » sont le même dossier : rien n’est lu';
  try {
    const boite = DriveApp.getFolderById(idBoite), traites = DriveApp.getFolderById(idTraites), lignes = [];
    lignes.push('✅ Boîte des commandes : « ' + boite.getName() + ' », fichiers traités rangés dans « ' + traites.getName() + ' »');
    const ss = ouvrir ? ouvrir() : null, env = ss ? srgReglages_(ss).env : '';
    if (ss && !cdgOnglet_(ss)) lignes.push('❌ Boîte des commandes : l’onglet COMMANDES n’est pas installé dans ce planning : rien ne sera inscrit');
    if (ss && BT_ENVS.indexOf(env) < 0) lignes.push('❌ Boîte des commandes : la case « Environnement » de RÉGLAGES ATELIER ne dit ni TEST ni PRODUCTION : rien ne sera lu');
    const it = boite.getFilesByName(BT_RETOUR);
    let ancien = null;
    if (it.hasNext()) { try { ancien = JSON.parse(it.next().getBlob().getDataAsString('UTF-8')); } catch (err) { ancien = null; } }
    if (ancien && env && BT_ENVS.indexOf(ancien.planning) > -1 && ancien.planning !== env) lignes.push('❌ Boîte des commandes : cette boîte sert déjà au planning de ' + ancien.planning + ', et ce planning est celui de ' + env + ' : rien ne sera lu');
    else if (BT_ENVS.indexOf(env) > -1) lignes.push('• Boîte des commandes : planning de ' + env + (ancien && ancien.ecrit_le ? ' ; dernier « retour » écrit le ' + String(ancien.ecrit_le).slice(0, 16) : ' ; aucun « retour » écrit pour l’instant'));
    return lignes.join('\n');
  } catch (err) { return '❌ Boîte des commandes : ' + String(err && err.message ? err.message : err).slice(0, 140); }
}

// ─────────────── Publication.gs ───────────────
// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — LE PROGRAMME DE PUBLICATION (lot 11.1c)
//
// Un programme À PART (script.google.com, dans le compte Google de Loué), invisible depuis le Sheet du planning : seul le
// compte de Loué peut le modifier. C'est lui, et lui seul, qui fait sortir quelque chose du planning :
//   - toutes les 10 minutes (passagePublication) : pour chaque semaine où « Publier » est coché, il fabrique le PDF de
//     l'affiche compacte et le dépose dans le dossier « Planning » de l'appli ; il écrit « Publié le … », décoche la case,
//     et tient l'onglet « APPLI » (ce que lit l'appli pour mettre les chantiers en favoris) ; il prévient si une semaine
//     publiée a été modifiée depuis ;
//   - chaque nuit (passageDeNuit) : il recopie la liste des chantiers depuis le Sheet de l'appli (LECTURE SEULE), retire les
//     PDF des semaines terminées, range les semaines de plus de deux mois dans « HISTORIQUE » et efface l'historique de
//     plus de 12 mois ;
//   - lot 14 : chaque nuit, et toujours juste avant de publier, il LIT dans le Sheet de l'appli les demandes d'absence
//     ACCEPTÉES par la direction (onglet « Absences suivi » : aucun motif n'y est écrit) et les inscrit dans les semaines,
//     avec leur appellation (Congés, École, Formation, sinon « Absent »). Le journal est dans l'onglet « ABSENCES ».
// Dans Drive, il ne supprime jamais rien pour de bon (corbeille), et ne met à la corbeille que les fichiers qu'il a
// LUI-MÊME déposés (il garde leurs identifiants). Dans le planning, deux choses sont effacées pour de bon, exprès : l'onglet
// d'une semaine de plus de deux mois, une fois ses lignes recopiées et relues dans HISTORIQUE ; et les lignes de plus de
// 12 mois de HISTORIQUE et du journal ABSENCES. Il n'écrit JAMAIS dans le Sheet de l'appli. Il n'envoie aucun mail.
//   - lot 16 C3 : toutes les 10 minutes aussi, il lit la « boîte des commandes » (Boite.gs) : les fichiers déposés par le
//     programme du PC y deviennent des lignes de l'onglet COMMANDES, puis sont rangés dans « traités » (corbeille à 12 mois).
//
// Réglages (Propriétés du script, jamais dans le dépôt) :
//   PLANNING_ID          : identifiant du Sheet « Planning Loué »
//   APPLI_SHEET_ID       : identifiant du Sheet de l'appli (lu seulement : onglet Chantiers)
//   DOSSIER_PLANNING_ID  : identifiant du dossier Drive « Planning » de l'appli (où vont les PDF)
//   DOSSIER_SAUVEGARDE_ID: (facultatif) un AUTRE dossier, où une copie de chaque PDF publié est gardée
//   BOITE_COMMANDES_ID   : (facultatif, lot 16 C3) le dossier « boîte » où le programme du PC dépose les fichiers « commande » et « arc »
//   BOITE_TRAITES_ID     : (facultatif, lot 16 C3) le dossier où ces fichiers sont rangés une fois lus. Les DEUX vides : la boîte est éteinte
// Les règles (calculs) sont dans Regles.gs ; l'écriture de l'affiche dans Affiche.gs.
// ═══════════════════════════════════════════════════════════════════════════════
const PUB_PROP = { planning: 'PLANNING_ID', appli: 'APPLI_SHEET_ID', dossier: 'DOSSIER_PLANNING_ID', sauvegarde: 'DOSSIER_SAUVEGARDE_ID', etat: 'PUB_ETAT' };
const PUB_SEMAINES_DEVANT = 5;            // on publie de la semaine en cours à 5 semaines devant
const PUB_ESSAIS_MAX = 3;                 // après 3 échecs, la case est décochée (pas d'essai sans fin)
const PUB_GARDER_JOURS = 63;              // une semaine reste deux mois dans le Sheet, puis va dans HISTORIQUE
const PUB_HISTORIQUE_JOURS = 365;         // l'historique est effacé au bout de 12 mois (données personnelles)
const PUB_APPLI_JOURS = 70;               // lignes gardées dans l'onglet APPLI (l'appli y reconnaît les coupures)
const PUB_APPLI_TITRES = ['Sorte', 'Lundi', 'Compte', 'N° du chantier', 'Publié le', '', 'À voir (écrit par le programme)', ''];
const PUB_HISTO_TITRES = ['Lundi', 'Équipe', 'Nom'].concat(PL_JOURS);
// Lot 14 : l'onglet de l'appli où sont les demandes d'absence et leur état (lu seulement), et le journal tenu dans le planning
const PUB_ABS_APPLI = 'Absences suivi';
const PUB_ABS_COL = { numero: 0, compte: 2, demandeur: 3, du: 5, au: 6, duree: 7, libelle: 8, etat: 9, decidee: 10 };
const PUB_ABS_JAMAIS_VUE_JOURS = 14;      // une demande acceptée depuis plus longtemps, absente du journal, n'est pas inscrite toute seule
const PUB_ABS_ACCEPTEE = 'Acceptée';
const PUB_ABS_TITRES = ['Numéro', 'Nom (planning)', 'Du', 'Au', 'Durée', 'Appellation', 'Résultat', 'Jours inscrits', 'Ce qui était écrit', 'Vue le'];
const PUB_ABS_GARDER_JOURS = 365;
var PUB_HORLOGE_ = null;                  // remplacée dans les tests

function pubMaintenant_() { return typeof PUB_HORLOGE_ === 'function' ? PUB_HORLOGE_() : Date.now(); }
function pubAujourdhui_() { return Utilities.formatDate(new Date(pubMaintenant_()), 'Europe/Paris', 'yyyy-MM-dd'); }
// « 20/11 à 16 h 10 »
function pubQuand_() {
  const d = new Date(pubMaintenant_()), f = x => Utilities.formatDate(d, 'Europe/Paris', x);
  return f('dd/MM') + ' à ' + Number(f('HH')) + ' h ' + f('mm');
}
function pubProp_(nom) { return String(PropertiesService.getScriptProperties().getProperty(nom) || '').trim(); }
// L'état gardé d'un passage à l'autre : { semaines: { lundi: { fichier, empreinte, publieLe } }, echecs: { lundi: n }, nuit: 'AAAA-MM-JJ' }
function pubEtat_() {
  let e = {};
  try { e = JSON.parse(PropertiesService.getScriptProperties().getProperty(PUB_PROP.etat) || '{}') || {}; } catch (x) { e = {}; }
  e.semaines = e.semaines || {}; e.echecs = e.echecs || {};
  return e;
}
function pubGarderEtat_(e) { PropertiesService.getScriptProperties().setProperty(PUB_PROP.etat, JSON.stringify(e)); }
function pubMessage_(err) { return String(err && err.message ? err.message : err).slice(0, 140); }
function pubOngletsSemaine_(ss) {
  return ss.getSheets().map(sh => ({ sh: sh, lundi: plLundiDeNom_(sh.getName()) })).filter(x => x.lundi).sort((a, b) => (a.lundi < b.lundi ? -1 : 1));
}
function pubLireOnglet_(sh) {
  const nb = sh.getLastRow();
  return nb >= PL_S.lig1 ? plLireSemaine_(pubValeursSemaine_(sh, nb)) : null;
}
// Les valeurs d'un onglet de semaine. La date du lundi (colonne H, ligne 1) rendue comme une DATE par Google (un onglet créé
// avant la correction du 08/12/2026) est relue comme le texte attendu, dans le fuseau du Sheet.
function pubValeursSemaine_(sh, nb) {
  const valeurs = sh.getRange(1, 1, nb, PL_S.nbCol).getValues();
  plRemettreLundi_(valeurs, d => {
    let fuseau = 'Europe/Paris';
    try { fuseau = sh.getParent().getSpreadsheetTimeZone() || fuseau; } catch (err) { /* fuseau par défaut */ }
    return Utilities.formatDate(d, fuseau, 'yyyy-MM-dd');
  });
  return valeurs;
}
// Les listes du planning (chantiers, véhicules, autres cas)
function pubListes_(ss) {
  const sh = ss.getSheetByName(PL_ONGLETS.listes);
  if (!sh) throw new Error('onglet ' + PL_ONGLETS.listes + ' absent du planning');
  const n = Math.min(PL_L.max, Math.max(0, sh.getLastRow() - PL_L.lig1 + 1));
  const v = n ? sh.getRange(PL_L.lig1, 1, n, PL_L.nbCol).getValues() : [];
  const chantiers = v.map(r => ({ numero: plTexte_(r[PL_L.colNumero - 1]), nom: plTexte_(r[PL_L.colNom - 1]), court: plTexte_(r[PL_L.colCourt - 1]) })).filter(c => c.numero);
  const vehicules = v.map(r => ({ nom: plTexte_(r[PL_L.colVehicule - 1]), couleur: plTexte_(r[PL_L.colCouleur - 1]) })).filter(x => x.nom);
  const casLus = v.map(r => plTexte_(r[PL_L.colCas - 1])).filter(Boolean), cas = casLus.length ? casLus : PL_CAS;
  const taches = v.map(r => plTexte_(r[PL_L.colTache - 1])).filter(Boolean);
  return { sh: sh, chantiers: chantiers, vehicules: vehicules, cas: cas, index: plIndex_(chantiers, cas, taches),
    demande: n ? v[0][PL_L.colEtat - 1] === true : false };
}

// ══════════════════════════════════════════════════════════
// TOUTES LES 10 MINUTES
// ══════════════════════════════════════════════════════════
function passagePublication() {
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(1000)) return 'occupé';
  try { return pubPassage_(); }
  finally { verrou.releaseLock(); }
}
function pubPassage_() {
  const id = pubProp_(PUB_PROP.planning);
  if (!id) return 'pas réglé';
  const ss = SpreadsheetApp.openById(id), etat = pubEtat_();
  const lundiCourant = plLundi_(pubAujourdhui_()), dernier = plDecaler_(lundiCourant, PUB_SEMAINES_DEVANT * 7);
  let listes = null, absencesVues = false;
  const bilan = [];
  pubOngletsSemaine_(ss).forEach(x => {
    const ligne = x.sh.getRange(PL_S.ligPublier, PL_S.colCase, 1, 2).getValues()[0];
    const coche = ligne[0] === true, connue = etat.semaines[x.lundi];
    if (!coche && !connue) return;                           // rien de demandé, jamais publiée : l'onglet n'est même pas lu
    // Cochée trop loin devant : on le dit (une case qui reste cochée sans un mot ferait croire que ça va venir)
    if (coche && x.lundi > dernier) {
      x.sh.getRange(PL_S.ligPublier, PL_S.colCase).setValue(false);
      x.sh.getRange(PL_S.ligPublier, PL_S.colEtat).setValue('⚠ Trop tôt : on ne publie que de la semaine en cours à ' + PUB_SEMAINES_DEVANT + ' semaines devant.');
      bilan.push(x.sh.getName() + ' : trop loin'); return;
    }
    if (coche) listes = listes || pubListes_(ss);            // LISTES n'est lu que s'il y a quelque chose à publier
    // Lot 14 : avant de publier, les absences acceptées sont inscrites (une fois par passage) : le PDF les montre
    if (coche && !absencesVues) { absencesVues = true; try { pubAbsences_(ss); } catch (err) { console.error('Absences :', pubMessage_(err)); } }
    if (coche) bilan.push(x.sh.getName() + ' : ' + pubPublier_(ss, x, etat, listes, lundiCourant));
    else if (x.lundi >= lundiCourant) pubSurveiller_(x, etat, plTexte_(ligne[1]));
  });
  // La liste des chantiers, demandée « maintenant » par la case de l'onglet LISTES
  const shListes = ss.getSheetByName(PL_ONGLETS.listes);
  const li = shListes ? { sh: shListes, demande: listes ? listes.demande : shListes.getRange(PL_L.lig1, PL_L.colEtat).getValue() === true } : null;
  if (li && li.demande) {
    let r = '';
    try { r = pubListe_(ss); } catch (err) { r = '⚠ ' + pubMessage_(err); }      // l'échec est écrit dans la case d'état de la liste
    bilan.push('liste : ' + r);
    li.sh.getRange(PL_L.lig1, PL_L.colEtat).setValue(false);
  }
  // Lot 16 C3 : la boîte des commandes (Boite.gs), éteinte tant que ses deux propriétés sont vides. Une panne de la boîte ne
  // touche pas à la publication : elle est seulement dite dans le bilan du passage.
  try { const b = typeof btgPassage_ === 'function' ? btgPassage_(ss, pubAujourdhui_(), pubMaintenant_()) : ''; if (b) bilan.push('boîte : ' + b); }
  catch (err) { console.error('Boîte des commandes :', pubMessage_(err)); bilan.push('boîte : ⚠ ' + pubMessage_(err)); }
  pubGarderEtat_(etat);
  return bilan.length ? bilan.join(' ; ') : 'rien à faire';
}

// Publier UNE semaine. Rend 'publiée', ou la raison pour laquelle elle ne l'est pas. Ne lève jamais d'erreur.
function pubPublier_(ss, x, etat, listes, lundiCourant) {
  const sh = x.sh;
  const dire = t => { sh.getRange(PL_S.ligPublier, PL_S.colEtat).setValue(t); };
  const decocher = () => { sh.getRange(PL_S.ligPublier, PL_S.colCase).setValue(false); };
  if (x.lundi < lundiCourant) { decocher(); dire('⚠ Semaine passée : elle n’est pas publiée.'); return 'semaine passée'; }
  let s = null, valeurs = [];
  try { const nb = sh.getLastRow(); valeurs = nb >= 1 ? pubValeursSemaine_(sh, nb) : []; s = nb >= PL_S.lig1 ? plLireSemaine_(valeurs) : null; } catch (err) { s = null; }
  if (!s || s.lundi !== x.lundi) {
    decocher(); dire('⚠ Onglet illisible, pas publié : ' + (plPourquoiIllisible_(valeurs) || 'il ne porte pas le nom de sa semaine') + '.');
    return 'illisible';
  }
  try {
    const nom = plNomFichier_(s.lundi);
    // Ce qui est publié est lu comme « Vérifier la semaine » le lirait (une saisie collée, pas encore complétée) ; l'onglet n'est pas modifié
    const lu = { lundi: s.lundi, pose: s.pose.map(g => ({ nom: g.nom, vehicule: g.vehicule, vehiculesJour: g.vehiculesJour, jours: g.jours.map(j => plCompleter_(j, listes.index)) })),
      atelier: s.atelier.map(g => ({ nom: g.nom, jours: g.jours.map(j => plCompleterAtelier_(j, listes.index)) })) };
    const pdf = pubPdf_(plAffiche_(lu, listes.index), listes.vehicules, nom, listes.index);
    const nouveau = DriveApp.getFolderById(pubProp_(PUB_PROP.dossier)).createFile(pdf);
    const ancien = etat.semaines[s.lundi] ? etat.semaines[s.lundi].fichier : '';
    const quand = pubQuand_();
    etat.semaines[s.lundi] = { fichier: nouveau.getId(), empreinte: plEmpreinte_(plContenu_(s)), publieLe: quand };
    delete etat.echecs[s.lundi];
    pubGarderEtat_(etat);                                    // noté tout de suite : ce fichier est à nous
    if (ancien && ancien !== nouveau.getId()) pubCorbeille_(ancien);
    pubEcrireAppli_(ss, lu, quand, listes);
    pubSauvegarde_(pdf, nom);
    decocher(); dire('Publié le ' + quand);
    return 'publiée';
  } catch (err) {
    const n = (etat.echecs[x.lundi] || 0) + 1;
    console.error('Publication de ' + sh.getName() + ' :', pubMessage_(err));
    if (n >= PUB_ESSAIS_MAX) {
      delete etat.echecs[x.lundi]; decocher();
      dire('⚠ Publication impossible (' + pubMessage_(err) + '). Dépose le PDF à la main (voir le guide), ou recoche « Publier » plus tard.');
    } else {
      etat.echecs[x.lundi] = n;
      dire('⚠ Pas encore publié (' + pubMessage_(err) + ') : nouvel essai dans 10 minutes.');
    }
    return 'échec';
  }
}
// Une semaine publiée a-t-elle changé depuis ? La case d'état le dit (les gars voient encore l'ancienne version).
function pubSurveiller_(x, etat, etatAffiche) {
  let s = null;
  try { s = pubLireOnglet_(x.sh); } catch (err) { return; }
  if (!s) return;
  const connue = etat.semaines[x.lundi], change = plEmpreinte_(plContenu_(s)) !== connue.empreinte, signale = etatAffiche.indexOf('⚠ Modifié') === 0;
  if (change && !signale) x.sh.getRange(PL_S.ligPublier, PL_S.colEtat).setValue('⚠ Modifié depuis la publication du ' + connue.publieLe + ' : les gars voient encore l’ancienne version. Recoche « Publier ».');
  if (!change && signale) x.sh.getRange(PL_S.ligPublier, PL_S.colEtat).setValue('Publié le ' + connue.publieLe);
}
// Le PDF de l'affiche compacte : écrite dans un classeur provisoire (mis à la corbeille ensuite), exportée en A4 paysage.
// D'abord par l'adresse d'export (non garantie par Google) ; si elle échoue, par la méthode officielle (getAs), moins bien cadrée.
function pubPdf_(affiche, vehicules, nom, index) {
  const tmp = SpreadsheetApp.create('Planning (provisoire) ' + nom);
  try {
    const sh = tmp.getSheets()[0];
    plEcrireAffiche_(sh, affiche, vehicules, index);
    SpreadsheetApp.flush();
    let pdf = null;
    try {
      const rep = UrlFetchApp.fetch(plAdresseExport_(tmp.getId(), sh.getSheetId(), 'A4'),
        { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
      if (rep.getResponseCode() === 200 && String(rep.getBlob().getContentType()).indexOf('pdf') > -1) pdf = rep.getBlob();
    } catch (err) { console.error('Export par adresse refusé :', pubMessage_(err)); }
    if (!pdf) pdf = DriveApp.getFileById(tmp.getId()).getAs('application/pdf');
    return pdf.setName(nom + '.pdf');
  } finally {
    try { DriveApp.getFileById(tmp.getId()).setTrashed(true); } catch (err) { console.error('Classeur provisoire non retiré :', pubMessage_(err)); }
  }
}
function pubCorbeille_(idFichier) {
  try { DriveApp.getFileById(idFichier).setTrashed(true); return true; }
  catch (err) { console.error('Ancien PDF non retiré :', pubMessage_(err)); return false; }
}
// Une copie du PDF dans un AUTRE dossier (facultatif) ; jamais dans le dossier « Planning » : elle serait montrée aux gars
function pubSauvegarde_(pdf, nom) {
  const id = pubProp_(PUB_PROP.sauvegarde);
  if (!id || id === pubProp_(PUB_PROP.dossier)) return;
  try { DriveApp.getFolderById(id).createFile(pdf.copyBlob().setName(nom + ' (publié le ' + pubAujourdhui_() + ').pdf')); }
  catch (err) { console.error('Copie de sauvegarde non faite :', pubMessage_(err)); }
}

// ── L'onglet APPLI : lu par l'appli (jamais par les gars). Ligne 1 = titres ; H1 = une marque qui change à chaque publication. ──
function pubIso_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime())) return Utilities.formatDate(v, 'Europe/Paris', 'yyyy-MM-dd');
  return plTexte_(v);
}
function pubEcrireAppli_(ss, s, quand, listes) {
  let sh = ss.getSheetByName(PL_ONGLETS.appli);
  if (!sh) sh = ss.insertSheet(PL_ONGLETS.appli, ss.getSheets().length);
  const salaries = ss.getSheetByName(PL_ONGLETS.salaries);
  const lignesSal = salaries && salaries.getLastRow() >= 2 ? salaries.getRange(2, 1, salaries.getLastRow() - 1, 4).getValues() : [];
  const c = plComptes_(lignesSal);
  const n = Math.max(0, sh.getLastRow() - 1), limite = plDecaler_(pubAujourdhui_(), -PUB_APPLI_JOURS);
  const gardees = (n ? sh.getRange(2, 1, n, 5).getValues() : [])
    .map(r => [plTexte_(r[0]), pubIso_(r[1]), plTexte_(r[2]), plTexte_(r[3]), plTexte_(r[4])])
    .filter(r => (r[0] === 'SEMAINE' || r[0] === 'PLANIFIE') && plEstIso_(r[1]) && r[1] !== s.lundi && r[1] >= limite);
  const lignes = gardees.concat(plLignesAppli_([{ semaine: s, publieLe: quand }], c.comptes, listes.index))
    .sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : (a[0] === 'SEMAINE' ? -1 : b[0] === 'SEMAINE' ? 1 : 0)));
  const titres = PUB_APPLI_TITRES.slice(); titres[7] = String(pubMaintenant_());
  if (n) sh.getRange(2, 1, n, 5).clearContent();
  sh.getRange(1, 1, Math.max(2, lignes.length + 1), 5).setNumberFormat('@');
  sh.getRange(1, 1, 1, 8).setValues([titres]);
  if (lignes.length) sh.getRange(2, 1, lignes.length, 5).setValues(lignes);
  // « À voir » : ce que le programme n'a pas pu rattacher (colonne G, sous le titre)
  sh.getRange(2, 7, 30, 1).clearContent();
  if (c.problemes.length) sh.getRange(2, 7, Math.min(30, c.problemes.length), 1).setValues(c.problemes.slice(0, 30).map(p => [p]));
  return lignes.length;
}

// ══════════════════════════════════════════════════════════
// CHAQUE NUIT
// ══════════════════════════════════════════════════════════
function passageDeNuit() {
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(30000)) return 'occupé';
  try { return pubNuit_(); }
  finally { verrou.releaseLock(); }
}
function pubNuit_() {
  const id = pubProp_(PUB_PROP.planning);
  if (!id) return 'pas réglé';
  const ss = SpreadsheetApp.openById(id), etat = pubEtat_(), aujourdhui = pubAujourdhui_(), lundiCourant = plLundi_(aujourdhui);
  const bilan = [];
  // Chaque étape est indépendante : une panne de l'une n'empêche pas les autres
  const etape = (nom, f) => { try { bilan.push(nom + ' : ' + f()); } catch (err) { console.error(nom + ' :', pubMessage_(err)); bilan.push(nom + ' : ⚠ ' + pubMessage_(err)); } };
  etape('liste des chantiers', () => pubListe_(ss));
  etape('absences', () => pubAbsences_(ss));
  etape('PDF des semaines terminées', () => pubRetirerTerminees_(etat, lundiCourant));
  etape('historique', () => pubRanger_(ss, etat, aujourdhui));
  etape('journal des absences', () => pubPurgerAbsences_(ss, aujourdhui));
  // Lot 16 : le calcul des états des séries d'atelier (le même que dans le planning), et le masquage des séries faites depuis 7 jours
  etape('séries d’atelier', () => { const r = srgCalculer_(ss, aujourdhui, { masquer: true }); return r ? r.ecrites + ' cellule(s), ' + r.masquees + ' masquée(s)' + (r.remarques.length ? ', ' + r.remarques.length + ' remarque(s)' : '') : 'pas installées'; });
  // Lot 16 C : le suivi des commandes (alertes « en retard », « ARC manquant », « à envoyer » ; masquage des lignes reçues depuis 15 jours)
  etape('commandes d’atelier', () => { const r = cdgCalculer_(ss, aujourdhui, { masquer: true }); return r ? r.ecrites + ' cellule(s), ' + r.masquees + ' masquée(s)' + (r.remarques.length ? ', ' + r.remarques.length + ' remarque(s)' : '') : 'pas installées'; });
  etat.nuit = aujourdhui;
  pubGarderEtat_(etat);
  return bilan.join(' ; ');
}

// SEULE fonction qui ouvre le Sheet de l'appli, et elle ne fait que LIRE (un test le vérifie) : les lignes d'un onglet, sans
// sa ligne de titres. facultatif : un onglet absent rend une liste vide au lieu d'une erreur.
function pubLireAppli_(onglet, nbCol, facultatif) {
  const id = pubProp_(PUB_PROP.appli);
  if (!id) throw new Error('réglage ' + PUB_PROP.appli + ' absent');
  const sh = SpreadsheetApp.openById(id).getSheetByName(onglet);
  if (!sh) { if (facultatif) return []; throw new Error('onglet ' + onglet + ' absent du Sheet de l’appli'); }
  const n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2, 1, n, nbCol).getValues() : [];
}
// La liste des chantiers : recopiée depuis l'onglet Chantiers du Sheet de l'appli
function pubLireChantiersAppli_() { return pubLireAppli_('Chantiers', 6, false); }
function pubListe_(ss) {
  const li = ss.getSheetByName(PL_ONGLETS.listes);
  if (!li) throw new Error('onglet ' + PL_ONGLETS.listes + ' absent du planning');
  const dire = t => { li.getRange(1, PL_L.colEtat).setValue(t); };
  try {
    const n = Math.min(PL_L.max, Math.max(0, li.getLastRow() - PL_L.lig1 + 1));
    const anciens = (n ? li.getRange(PL_L.lig1, PL_L.colNumero, n, 3).getValues() : []).map(r => ({ numero: r[0], nom: r[1], court: r[2] })).filter(a => plTexte_(a.numero));
    const liste = plListeChantiers_(pubLireChantiersAppli_(), anciens).slice(0, PL_L.max);
    // Une liste vide alors qu'il y en avait une : c'est une panne de lecture, pas une vraie liste. L'ancienne est gardée.
    if (!liste.length && anciens.length) throw new Error('la liste lue dans l’appli est vide');
    const casLus = (n ? li.getRange(PL_L.lig1, PL_L.colCas, n, 1).getValues() : []).map(r => plTexte_(r[0])).filter(Boolean);
    const choix = plChoix_(plIndex_(liste, casLus.length ? casLus : PL_CAS)).slice(0, PL_L.max);
    // La nouvelle liste est écrite PAR-DESSUS l'ancienne, puis ce qui dépasse est effacé : une panne au milieu ne laisse
    // jamais la liste vide (et les « noms courts » tapés à la main, repris dans la nouvelle liste, ne sont pas perdus)
    li.getRange(PL_L.lig1, PL_L.colNumero, PL_L.max, 4).setNumberFormat('@');
    if (liste.length) li.getRange(PL_L.lig1, PL_L.colNumero, liste.length, 3).setValues(liste.map(c => [c.numero, c.nom, c.court]));
    if (liste.length < PL_L.max) li.getRange(PL_L.lig1 + liste.length, PL_L.colNumero, PL_L.max - liste.length, 3).clearContent();
    if (choix.length) li.getRange(PL_L.lig1, PL_L.colChoix, choix.length, 1).setValues(choix.map(c => [c]));
    if (choix.length < PL_L.max) li.getRange(PL_L.lig1 + choix.length, PL_L.colChoix, PL_L.max - choix.length, 1).clearContent();
    dire('à jour du ' + pubQuand_() + ' (' + liste.length + ' chantiers)');
    return liste.length + ' chantiers';
  } catch (err) {
    dire('⚠ pas mise à jour le ' + pubQuand_() + ' (' + pubMessage_(err) + ') : l’ancienne liste est gardée');
    throw err;
  }
}
// Le lundi, les PDF des semaines terminées sortent du dossier « Planning » (corbeille). Seulement ceux que ce programme a déposés.
function pubRetirerTerminees_(etat, lundiCourant) {
  let n = 0;
  Object.keys(etat.semaines).forEach(lundi => {
    const e = etat.semaines[lundi];
    if (lundi >= lundiCourant || !e.fichier) return;
    if (pubCorbeille_(e.fichier)) { e.fichier = ''; n++; }
  });
  // l'état d'une semaine vieille de plus de 3 mois ne sert plus
  Object.keys(etat.semaines).forEach(lundi => { if (lundi < plDecaler_(lundiCourant, -91) && !etat.semaines[lundi].fichier) delete etat.semaines[lundi]; });
  return n + ' retiré(s)';
}
// Les semaines de plus de deux mois vont dans HISTORIQUE (une ligne par gars), puis leur onglet est supprimé ; l'historique
// de plus de 12 mois est effacé. Une semaine n'est supprimée QUE si ses lignes sont bien écrites dans l'historique.
function pubRanger_(ss, etat, aujourdhui) {
  const limite = plDecaler_(aujourdhui, -PUB_GARDER_JOURS), vieux = pubOngletsSemaine_(ss).filter(x => x.lundi < limite);
  let histo = ss.getSheetByName(PL_ONGLETS.historique);
  let rangees = 0, effacees = 0;
  // au plus 4 semaines par nuit (le passage reste court)
  vieux.slice(0, 4).forEach(x => {
    const s = pubLireOnglet_(x.sh);
    if (!s || s.lundi !== x.lundi) return;                                // illisible : laissée en place, à voir par Franck
    if (!histo) { histo = ss.insertSheet(PL_ONGLETS.historique, ss.getSheets().length); histo.getRange(1, 1, 1, PUB_HISTO_TITRES.length).setValues([PUB_HISTO_TITRES]); }
    const lignes = plLignesHistorique_(s);
    if (lignes.length) {
      const debut = Math.max(2, histo.getLastRow() + 1);
      if (histo.getMaxRows() < debut + lignes.length) histo.insertRowsAfter(histo.getMaxRows(), debut + lignes.length - histo.getMaxRows() + 50);
      histo.getRange(debut, 1, lignes.length, PUB_HISTO_TITRES.length).setNumberFormat('@').setValues(lignes);
      SpreadsheetApp.flush();
      const relu = histo.getRange(debut, 1, lignes.length, 3).getValues();
      if (plTexte_(relu[0][0]) !== s.lundi || plTexte_(relu[lignes.length - 1][2]) !== plTexte_(lignes[lignes.length - 1][2])) throw new Error('l’historique n’a pas pu être écrit : la semaine ' + x.sh.getName() + ' est gardée');
    }
    ss.deleteSheet(x.sh);
    rangees++;
  });
  // Effacer l'historique de plus de 12 mois (les lignes sont dans l'ordre des dates : les plus vieilles en haut)
  if (histo && histo.getLastRow() >= 2) {
    const fin = plDecaler_(aujourdhui, -PUB_HISTORIQUE_JOURS);
    const dates = histo.getRange(2, 1, histo.getLastRow() - 1, 1).getValues();
    while (effacees < dates.length && plEstIso_(pubIso_(dates[effacees][0])) && pubIso_(dates[effacees][0]) < fin) effacees++;
    if (effacees) histo.deleteRows(2, effacees);
  }
  return rangees + ' semaine(s) rangée(s), ' + effacees + ' ligne(s) de plus de 12 mois effacée(s)';
}

// ══════════════════════════════════════════════════════════
// INSTALLATION ET VÉRIFICATION (à lancer à la main dans l'éditeur, par le compte de Loué)
// ══════════════════════════════════════════════════════════
// Vérifie les réglages SANS rien modifier, et dit ce qui manque
function verifierPublication() {
  const lignes = [PL_VERSION + ' — programme de publication'];
  const voir = (nom, f) => { try { lignes.push('✅ ' + nom + ' : ' + f()); } catch (err) { lignes.push('❌ ' + nom + ' : ' + pubMessage_(err)); } };
  voir('Planning (' + PUB_PROP.planning + ')', () => { const ss = SpreadsheetApp.openById(pubProp_(PUB_PROP.planning)); return '« ' + ss.getName() + ' », ' + pubOngletsSemaine_(ss).length + ' semaine(s)'; });
  voir('Sheet de l’appli (' + PUB_PROP.appli + '), lu seulement', () => pubLireChantiersAppli_().length + ' ligne(s) dans l’onglet Chantiers');
  voir('Dossier « Planning » de l’appli (' + PUB_PROP.dossier + ')', () => '« ' + DriveApp.getFolderById(pubProp_(PUB_PROP.dossier)).getName() + ' »');
  const sauv = pubProp_(PUB_PROP.sauvegarde);
  if (!sauv) lignes.push('• Copie de sauvegarde (' + PUB_PROP.sauvegarde + ') : pas réglée (facultatif)');
  else if (sauv === pubProp_(PUB_PROP.dossier)) lignes.push('❌ Copie de sauvegarde : c’est le même dossier que « Planning » (les copies seraient montrées aux gars) : elle n’est pas faite');
  else voir('Copie de sauvegarde (' + PUB_PROP.sauvegarde + ')', () => '« ' + DriveApp.getFolderById(sauv).getName() + ' »');
  try { if (typeof btgVerifier_ === 'function') lignes.push(btgVerifier_(() => SpreadsheetApp.openById(pubProp_(PUB_PROP.planning)))); } catch (err) { lignes.push('❌ Boîte des commandes : ' + pubMessage_(err)); }
  const poses = ScriptApp.getProjectTriggers().map(t => t.getHandlerFunction());
  ['passagePublication', 'passageDeNuit'].forEach(f => lignes.push((poses.indexOf(f) > -1 ? '✅' : '❌') + ' Minuterie ' + f + (poses.indexOf(f) > -1 ? ' : posée' : ' : absente (lance installerPublication)')));
  const e = pubEtat_();
  lignes.push('Semaines publiées connues : ' + (Object.keys(e.semaines).sort().join(', ') || 'aucune') + ' ; dernier passage de nuit : ' + (e.nuit || 'jamais'));
  Logger.log(lignes.join('\n'));
  return lignes.join('\n');
}
// Pose les deux minuteries (une seule fois chacune). Ne publie rien.
function installerPublication() {
  const poses = ScriptApp.getProjectTriggers().map(t => t.getHandlerFunction());
  if (poses.indexOf('passagePublication') < 0) ScriptApp.newTrigger('passagePublication').timeBased().everyMinutes(10).create();
  if (poses.indexOf('passageDeNuit') < 0) ScriptApp.newTrigger('passageDeNuit').timeBased().atHour(3).everyDays(1).create();
  return verifierPublication();
}
// Retire les minuteries (retour arrière : plus rien ne tourne)
function arreterPublication() {
  let n = 0;
  ScriptApp.getProjectTriggers().forEach(t => { if (['passagePublication', 'passageDeNuit'].indexOf(t.getHandlerFunction()) > -1) { ScriptApp.deleteTrigger(t); n++; } });
  return n + ' minuterie(s) retirée(s)';
}

// ══════════════════════════════════════════════════════════
// LOT 14 — LES ABSENCES ACCEPTÉES, INSCRITES DANS LE PLANNING
// ══════════════════════════════════════════════════════════
// Lit (lecture seule) les demandes d'absence de l'appli ; pour chaque demande ACCEPTÉE, écrit l'appellation dans les cases du
// gars (retrouvé par son compte de l'appli, colonne D de SALARIÉS), jour par jour, dans les semaines qui existent. Un jour
// inscrit ne l'est jamais deux fois : ce que Franck corrige ensuite à la main n'est pas réécrit. Une semaine pas encore créée :
// l'absence attend. Tout est noté dans l'onglet ABSENCES (une ligne par demande). Seule la case du jour est écrite.
function pubAbsences_(ss) {
  const demandes = pubLireAppli_(PUB_ABS_APPLI, 12, true).filter(r => plTexte_(r[PUB_ABS_COL.etat]) === PUB_ABS_ACCEPTEE && plTexte_(r[PUB_ABS_COL.numero]));
  if (!demandes.length) return 'aucune';
  // Le journal : une ligne par demande, retrouvée par son numéro
  let journal = ss.getSheetByName(PL_ONGLETS.absences);
  if (!journal) {
    journal = ss.insertSheet(PL_ONGLETS.absences, ss.getSheets().length);
    journal.getRange(1, 1, 1, PUB_ABS_TITRES.length).setValues([PUB_ABS_TITRES]);
    // Ce journal dit ce qui est déjà inscrit : l'effacer ferait réinscrire les absences. Google prévient avant toute modification.
    try { journal.protect().setDescription('Journal des absences : écrit par le programme, ne pas modifier').setWarningOnly(true); } catch (err) { console.error('Journal non protégé :', pubMessage_(err)); }
  }
  const nbJournal = Math.max(0, journal.getLastRow() - 1);
  const lignesJournal = nbJournal ? journal.getRange(2, 1, nbJournal, PUB_ABS_TITRES.length).getValues() : [];
  const connues = {};
  lignesJournal.forEach((l, i) => { connues[plTexte_(l[0])] = { ligne: i + 2, valeurs: l.map(plTexte_) }; });
  // Qui est qui : compte de l'appli → nom du planning
  const sal = ss.getSheetByName(PL_ONGLETS.salaries);
  const comptes = plComptes_(sal && sal.getLastRow() >= 2 ? sal.getRange(2, 1, sal.getLastRow() - 1, 4).getValues() : []).comptes;
  const nomDe = {};
  Object.keys(comptes).forEach(nom => { if (comptes[nom]) nomDe[comptes[nom].toLowerCase()] = nom; });
  const semaines = {};   // lundi → { sh, s } (lu une fois par passage)
  const semaine = lundi => {
    if (semaines[lundi] === undefined) { const sh = ss.getSheetByName(plNomOnglet_(lundi)); let s = null; try { s = sh ? pubLireOnglet_(sh) : null; } catch (err) { s = null; } semaines[lundi] = sh && s && s.lundi === lundi ? { sh: sh, s: s } : null; }
    return semaines[lundi];
  };
  const limite = plDecaler_(pubAujourdhui_(), -7), ancienne = plDecaler_(pubAujourdhui_(), -PUB_ABS_JAMAIS_VUE_JOURS);
  let inscrits = 0, aLaMain = 0;
  demandes.forEach(r => {
    const id = plTexte_(r[PUB_ABS_COL.numero]), du = pubIso_(r[PUB_ABS_COL.du]), au = pubIso_(r[PUB_ABS_COL.au]);
    const duree = plTexte_(r[PUB_ABS_COL.duree]), compte = plTexte_(r[PUB_ABS_COL.compte]).toLowerCase();
    const libelle = PL_CAS.indexOf(plTexte_(r[PUB_ABS_COL.libelle])) > -1 ? plTexte_(r[PUB_ABS_COL.libelle]) : 'Absent';
    const connue = connues[id];
    const dejaInscrits = connue ? connue.valeurs[7].split(/[ ,]+/).filter(plEstIso_) : [];
    if (connue && connue.valeurs[6].indexOf('inscrite') === 0 && connue.valeurs[6].indexOf('en attente') < 0) return;   // entièrement inscrite
    if (plEstIso_(au) && au < limite && !dejaInscrits.length) return;                                                    // absence passée : on n'y revient pas
    const nom = nomDe[compte] || '';
    let resultat = '', ecrits = connue ? connue.valeurs[8] : '';
    const jours = plJoursAbsence_(du, au), faits = dejaInscrits.slice();
    const decidee = pubIso_(r[PUB_ABS_COL.decidee]).slice(0, 10);
    if (!plEstIso_(du) || !plEstIso_(au) || au < du) resultat = '⚠ à inscrire à la main : dates illisibles';
    else if (!jours.length) resultat = 'inscrite : 0 jour(s) (aucun jour du lundi au vendredi dans la période)';
    // Acceptée depuis longtemps et absente du journal (journal effacé ? programme arrêté ?) : rien n'est écrit tout seul
    else if (!connue && plEstIso_(decidee) && decidee < ancienne) resultat = '⚠ à inscrire à la main : acceptée depuis plus de ' + PUB_ABS_JAMAIS_VUE_JOURS + ' jours et jamais vue par ce programme';
    else if (!nom) resultat = '⚠ à inscrire à la main : aucun gars du planning n’a ce compte de l’appli (onglet SALARIÉS, colonne D)';
    else {
      let enAttente = 0, absent = 0;
      jours.forEach(jour => {
        if (faits.indexOf(jour) > -1) return;
        const lundi = plLundi_(jour);
        let x = semaine(lundi);
        if (!x) { enAttente++; return; }
        if (!x.s.lignesDe[nom]) { absent++; return; }
        // JUSTE AVANT D'ÉCRIRE, la ligne est relue : quelqu'un a pu ajouter un gars ou trier la semaine depuis la lecture.
        // Si ce n'est plus la ligne de ce gars, la semaine est relue une fois ; sinon le jour attend le passage suivant.
        const relire = l => { const v = x.sh.getRange(l, 1, 1, PL_S.nbCol).getValues()[0], m = plTexte_(v[PL_S.colMarque - 1]);
          return plNorm_(v[PL_S.colNom - 1]) === nom && (m === PL_M.pose || m === PL_M.atelier) ? v : null; };
        let ligne = x.s.lignesDe[nom], valeursLigne = relire(ligne);
        if (!valeursLigne) {
          semaines[lundi] = undefined; x = semaine(lundi);
          ligne = x ? x.s.lignesDe[nom] : 0; valeursLigne = ligne ? relire(ligne) : null;
          if (!valeursLigne) { enAttente++; return; }
        }
        const col = PL_S.colJour1 + (plDate_(jour).getUTCDay() + 6) % 7;
        const a = plAvecAbsence_(valeursLigne[col - 1], duree, libelle, plTexte_(valeursLigne[PL_S.colMarque - 1]) === PL_M.atelier);
        if (a.change) { x.sh.getRange(ligne, col).setNumberFormat('@').setValue(a.valeur); if (a.avant) ecrits += (ecrits ? ' ; ' : '') + plJjmm_(jour) + ' : ' + a.avant; }
        faits.push(jour); inscrits++;
      });
      resultat = (faits.length ? 'inscrite : ' + faits.length + ' jour(s)' : 'pas encore inscrite')
        + (enAttente ? ' ; ' + enAttente + ' jour(s) en attente (semaine pas encore créée ou illisible)' : '')
        + (absent ? ' ; ⚠ ' + absent + ' jour(s) à inscrire à la main : le gars n’est pas dans la semaine' : '');
      if (!faits.length && !enAttente && !absent) resultat = 'inscrite : 0 jour(s)';
    }
    if (resultat.indexOf('à inscrire à la main') > -1) aLaMain++;
    const ligneJournal = [id, nom ? pubNomAffiche_(semaines, nom) || plTexte_(r[PUB_ABS_COL.demandeur]) : plTexte_(r[PUB_ABS_COL.demandeur]), du, au, duree, libelle, resultat,
      faits.sort().join(' '), ecrits.slice(0, 500), pubQuand_()];
    if (connue) { if (connue.valeurs[6] !== resultat || connue.valeurs[7] !== ligneJournal[7]) journal.getRange(connue.ligne, 1, 1, PUB_ABS_TITRES.length).setNumberFormat('@').setValues([ligneJournal]); }
    else {
      const debut = Math.max(2, journal.getLastRow() + 1);
      if (journal.getMaxRows() < debut + 1) journal.insertRowsAfter(journal.getMaxRows(), 50);
      journal.getRange(debut, 1, 1, PUB_ABS_TITRES.length).setNumberFormat('@').setValues([ligneJournal]);
      connues[id] = { ligne: debut, valeurs: ligneJournal };
    }
  });
  return inscrits + ' jour(s) inscrit(s)' + (aLaMain ? ', ' + aLaMain + ' demande(s) à inscrire à la main (onglet ' + PL_ONGLETS.absences + ')' : '');
}
// Le journal ABSENCES ne garde pas une absence finie depuis plus de 12 mois (données personnelles, comme HISTORIQUE)
function pubPurgerAbsences_(ss, aujourdhui) {
  const journal = ss.getSheetByName(PL_ONGLETS.absences);
  if (!journal || journal.getLastRow() < 2) return '0 ligne effacée';
  const fin = plDecaler_(aujourdhui, -PUB_ABS_GARDER_JOURS), v = journal.getRange(2, 1, journal.getLastRow() - 1, 4).getValues();
  let n = 0;
  for (let i = v.length - 1; i >= 0; i--) { const au = pubIso_(v[i][3]); if (plEstIso_(au) && au < fin) { journal.deleteRows(i + 2, 1); n++; } }
  return n + ' ligne(s) de plus de 12 mois effacée(s)';
}
// Le nom du gars tel qu'il est écrit dans le planning (avec ses majuscules), s'il est dans une semaine déjà lue
function pubNomAffiche_(semaines, nomNormalise) {
  let trouve = '';
  Object.keys(semaines).forEach(l => { const x = semaines[l]; if (!x || trouve) return; x.s.pose.concat(x.s.atelier).forEach(g => { if (!trouve && plNorm_(g.nom) === nomNormalise) trouve = g.nom; }); });
  return trouve;
}

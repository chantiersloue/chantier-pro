// PLANNING LOUÉ — programme de publication, à coller dans un projet Apps Script À PART (script.google.com), dans le compte de Loué.
// NE PAS MODIFIER ICI : fichier fabriqué par outils/construire-planning.js — empreinte 56098fd303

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
const PL_VERSION = 'Planning Loué 1.35';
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
const PL_MAX_POSE = 20, PL_MAX_ATELIER = 8;        // au-delà, l'affiche A3 n'est plus lisible
const PL_PARTS = { 1: '¼', 2: '½', 3: '¾' };       // en quarts de journée ; écrites seulement devant une ABSENCE (« ½ Congés »)
const PL_LARGEURS = [110, 140, 230, 230, 230, 230, 230];   // largeurs de départ des 7 colonnes (ensuite, celles que Franck règle sont gardées)
const PL_LARGEURS_1_0 = [110, 130, 190, 190, 190, 190, 190];   // celles que posait le programme 1.0 : un onglet resté ainsi prend les nouvelles
// taille du texte des cases ; le numéro du chantier est écrit plus petit que son nom ; planning 1.5 : le véhicule de la semaine
// (colonne de gauche) est écrit à la taille des numéros de chantier (demande de Franck du 09/12/2026)
const PL_TAILLES = { pose: 11, atelier: 10, numero: 8, vehicule: 8 };
// L'affiche (planning 1.4) : UNE taille pour toutes les cases normales — à la pose, la taille de base (celle des prénoms : deux
// chantiers tiennent dans la case) ; à l'atelier, celle qui fait tenir « lignesAtelier » lignes (la tâche et deux chantiers), sans
// descendre sous « sansCoupe » points. Aucune case n'est écrite sous « mini » points ; sous « alerte » points, « Vérifier » dit
// que la case est trop chargée ; sous « sansCoupe » points, une ligne trop longue passe à la ligne. « pied » : la taille du
// véhicule du jour, écrit en bas de la case, par rapport à la taille de base (la même sur toute l'affiche).
// « numero » : la taille du numéro d'un chantier par rapport au texte de sa case ; planning 1.5 : le véhicule de la semaine
// (colonne de gauche) est écrit à cette même proportion de la taille de base.
const PL_AFFICHE = { mini: 7, alerte: 7, sansCoupe: 9, lignesAtelier: 3, pied: 0.65, numero: 0.7 };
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
  const parNumero = {}, libelles = [], doubles = [];
  (chantiers || []).forEach(c => {
    const numero = plTexte_(c.numero), nom = plTexte_(c.nom);
    if (!numero || !nom) return;
    const libelle = numero + ' ' + nom;
    // un numéro en double : aucun des deux ne sert à compléter (on ne devine pas)
    const deja = parNumero[plNorm_(numero)];
    if (deja) { if (!deja.double) doubles.push(deja.libelle); doubles.push(libelle); deja.double = true; const i = libelles.indexOf(deja.libelle); if (i > -1) libelles.splice(i, 1); return; }
    parNumero[plNorm_(numero)] = { numero: numero, nom: nom, court: plTexte_(c.court), libelle: libelle };
    libelles.push(libelle);
  });
  // les tâches de l'atelier (LISTES, colonne K), sans doublon ; la liste par défaut si la colonne est vide
  const vues = {}, listeTaches = [];
  (taches && taches.length ? taches : PL_TACHES).forEach(t => { const x = plTexte_(t); if (x && !vues[plNorm_(x)]) { vues[plNorm_(x)] = true; listeTaches.push(x); } });
  return { parNumero: parNumero, libelles: libelles, doubles: doubles, cas: (cas || PL_CAS).slice(), taches: listeTaches };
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
// (planning 1.9) Une ligne de TITRE dans une case d'atelier : du texte, sans part de journée, qui n'est ni une absence ni un
// chantier (une ligne de chantier commence par un chiffre). Écrite juste au-dessus d'une série, c'est le titre de son bloc.
// Une ligne de CHANTIER (elle commence par un chiffre, avec ou sans part de journée devant : « ½ 901 LES TILLEULS »)
function plEstChantier_(ligne) { return /^\d/.test(plTexte_(plPart_(ligne).texte)); }
function plEstTitre_(ligne) { const p = plPart_(ligne); return !!plTexte_(ligne) && !p.quarts && !plEstAbsence_(p.texte) && !/^\d/.test(plTexte_(ligne)); }
// (planning 1.9) LA MÉMOIRE D'UNE EXÉCUTION : pendant une frappe dans PRÉVISION ATELIER, ce qui ne change pas (les réglages, les
// absences, une semaine pas touchée) n'est lu qu'une fois. Éteinte partout ailleurs (PL_MEMO vaut null) : chaque lecture est faite.
let PL_MEMO = null;
function plMemo_(cle, lire) {
  if (!PL_MEMO) return lire();
  if (!(cle in PL_MEMO)) PL_MEMO[cle] = lire();
  return PL_MEMO[cle];
}
// Planning 1.4 — une case où le gars n'est PAS LÀ de la journée : elle ne contient que des absences (« Congés », « ½ RTT »…).
// Elle est écrite sur fond gris foncé, dans le planning et sur l'affiche. Une demi-journée d'absence AVEC un chantier ou un
// autre texte (« ½ Congés » + « 901 LES TILLEULS ») n'en est pas une : le gars travaille ce jour-là, la case garde sa couleur.
function plToutAbsence_(valeur) { const m = plMorceaux_(valeur); return m.length > 0 && m.every(x => plEstAbsence_(plPart_(x).texte)); }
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
//   - « ; » sépare toujours ;
//   - une espace sépare seulement si TOUS les mots du morceau sont des numéros de la liste (« 418 384 »).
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
    // planning 1.3 : « 418 384 » — des numéros de la liste séparés par une espace, et rien d'autre — sont deux chantiers
    pieces.forEach(p => { const mots = p.split(' ').filter(Boolean); if (mots.length > 1 && mots.every(estNumero)) mots.forEach(x => morceaux.push(x)); else morceaux.push(p); });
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
// Planning 1.3 — ajouter ou retirer un chantier dans une case déjà remplie, sans la retaper :
//   « +384 » (ou « + 384 401 ») ajoute ces chantiers sous ceux de la case ; « -384 » les retire.
// avant : ce que la case contenait (donné par Google à la frappe d'UNE case). Rend le nouveau contenu de la case, ou null si ce
// n'est pas une telle saisie : un seul mot qui n'est pas un numéro connu suffit (« - voir avec Paul » reste un texte libre).
function plAjouterRetirer_(saisie, avant, index) {
  const m = /^([+-])\s*(\S.*)$/.exec(plTexte_(saisie));
  if (!m) return null;
  const mots = m[2].split(/[\s;+]+/).map(x => (m[1] === '-' ? x.replace(/^-+/, '') : x)).filter(Boolean);
  const cibles = mots.map(x => { const c = plChantier_(x, index), s = c ? '' : plSerieConnue_(x, index); return c ? { cle: plNorm_(c.numero), ligne: c.libelle } : (s ? { cle: plNorm_(s), ligne: s } : null); });
  if (!cibles.length || cibles.some(c => !c)) return null;
  const cleDe = l => { const x = plPart_(l).texte, n = plNumero_(x, index), s = n || typeof srLireNumero_ !== 'function' ? null : srLireNumero_(x); return plNorm_(n || (s ? s.numero : '')); };
  let lignes = plMorceaux_(avant);
  if (m[1] === '+') cibles.forEach(c => { if (!lignes.some(l => cleDe(l) === c.cle)) lignes.push(c.ligne); });
  else lignes = lignes.filter(l => !cibles.some(c => cleDe(l) === c.cle));
  return lignes.join('\n');
}
// Un mot qui est, à lui seul, un numéro de série (« b12 », « B0012 ») : rend le numéro entier, ou ''. Sans les séries (lot 16), jamais.
function plSerieSeule_(mot) {
  if (typeof srLireNumero_ !== 'function') return '';
  const s = srLireNumero_(plTexte_(mot));
  return s && !s.reste ? s.numero : '';
}
// Un numéro de série ACCEPTÉ À LA FRAPPE (relecture du 09/12/2026). Quand la liste des séries OUVERTES du registre est connue
// (index.series = { 'B0012': true } : ni faites, ni annulées), le numéro doit y être : « b99 » inconnu, ou « B2 » d'une série
// finie, restent du texte. Sans cette liste (lot 16 pas installé, essais), tout numéro bien écrit est accepté, comme avant.
function plSerieConnue_(mot, index) { const s = plSerieSeule_(mot); return s && index && index.series && !index.series[s] ? '' : s; }
// Les mots de lieu : juste après l'un d'eux, « B2 » est un bâtiment, jamais une série (« hui 901 bât. B2 »)
const PL_MOTS_LIEU = ['bât', 'bat', 'bâtiment', 'batiment', 'bloc', 'cage', 'hall', 'aile', 'tranche', 'niveau', 'étage', 'zone'];
function plEstMotDeLieu_(mot) { const x = plNorm_(String(mot || '').replace(/[.,;:]+$/, '')); return !!x && PL_MOTS_LIEU.some(m => plNorm_(m) === x); }
// « +999 » ou « -999 » tapé dans une case REMPLIE alors que le numéro n'est pas dans la liste (faute de frappe) : la case garde
// ce qu'elle contenait, et on le dit — jamais « +999 » à la place des chantiers. À l'atelier, « +hui 903 » ajoute ce bloc sous
// ce que la case contenait. Rend { valeur, message }, ou null (un texte libre, « - voir avec Paul », reste un texte libre).
function plSigneInconnu_(saisie, avant, atelier, index) {
  const m = /^([+-])\s*(\S.*)$/.exec(plTexte_(saisie)), lignes = plMorceaux_(avant);
  if (!m || !lignes.length) return null;
  const mots = m[2].split(/[\s;+]+/).map(x => (m[1] === '-' ? x.replace(/^-+/, '') : x)).filter(Boolean);
  const numero = x => /^(\d{1,6}|b-?\d{1,6})$/i.test(x);
  if (mots.length && mots.every(numero)) {
    const inconnus = mots.filter(x => !plChantier_(x, index) && !plSerieConnue_(x, index));
    return inconnus.length ? { valeur: lignes.join('\n'), message: '« ' + inconnus.join(' », « ') + ' » n’est pas dans la liste : la case n’a pas été changée.' } : null;
  }
  return atelier && m[1] === '+' ? { valeur: lignes.join('\n') + '\n' + m[2], message: '' } : null;
}
// Une ligne de case qui commence par un numéro de série (« B0012 Huiss. 901 »)
function plEstLigneSerie_(ligne) { return (typeof srLireNumero_ === 'function' && !!srLireNumero_(plTexte_(ligne))) || plEstLigneAttente_(ligne); }
// (planning 1.13) LA LIGNE D'UNE SÉRIE QUI ATTEND SON NUMÉRO, écrite par le programme : « ⏳a3f9 LES LILAS — Bât. A ». Elle est
// toujours lue comme UNE série (celle de l'étiquette), jamais découpée : « — B2 » n'y est jamais la série B2, « 901 » jamais un chantier.
const PL_ATTENTE_RE = /^⏳[0-9a-f]{4}(?![0-9A-Za-zÀ-ÿ])/;
function plEstLigneAttente_(ligne) { return PL_ATTENTE_RE.test(plTexte_(plPart_(ligne).texte)); }
function plMajuscule_(texte) { const x = plTexte_(texte); return x.charAt(0).toUpperCase() + x.slice(1); }

// ── L'atelier : la tâche, et dessous son chantier (décision de Franck du 08/12/2026) ──
// La tâche écrite au DÉBUT d'un texte : { tache, reste, exacte }, ou null. Elle est reconnue écrite en entier (exacte), ou par
// son début (2 lettres au moins) s'il ne désigne qu'UNE tâche de la liste : « hui 405 » → Huisseries, reste « 405 » ; ou par ses
// initiales (planning 1.3 : « gt » → Gaines techniques), pour une tâche de plusieurs mots, si elles ne désignent qu'UNE tâche.
function plTacheEnTete_(texte, taches) {
  const mots = plTexte_(texte).split(' ').filter(Boolean);
  for (let k = mots.length; k >= 1; k--) {
    const debut = plNorm_(mots.slice(0, k).join(' ')), reste = mots.slice(k).join(' ');
    const exact = (taches || []).filter(t => plNorm_(t) === debut);
    if (exact.length) return { tache: exact[0], reste: reste, exacte: true };
    if (debut.length >= 2) { const d = (taches || []).filter(t => plNorm_(t).indexOf(debut) === 0); if (d.length === 1) return { tache: d[0], reste: reste, exacte: false }; }
    if (k === 1 && debut.length >= 2) {
      const ini = (taches || []).filter(t => { const x = plNorm_(t).split(' ').filter(Boolean); return x.length >= 2 && x.map(y => y.charAt(0)).join('') === debut; });
      if (ini.length === 1) return { tache: ini[0], reste: reste, exacte: false };
    }
  }
  return null;
}
// Un mot ABRÉGÉ qui désigne PLUSIEURS tâches de la liste (leur début, ou leurs initiales) : rend ces tâches, sinon []. Un tel
// mot n'est ni une tâche de la liste, ni une tâche hors liste : la ligne reste telle quelle et « Vérifier » le signale
// (réponse de Franck du 09/12/2026 : seul un mot qui n'est le début d'AUCUNE tâche devient une tâche hors liste).
function plTachesAmbigues_(mot, taches) {
  const debut = plNorm_(String(mot || '').replace(/[.,;:]+$/, '')), liste = taches || [];
  if (debut.length < 2 || liste.some(t => plNorm_(t) === debut)) return [];
  const d = liste.filter(t => plNorm_(t).indexOf(debut) === 0);
  if (d.length) return d.length > 1 ? d : [];
  const ini = liste.filter(t => { const x = plNorm_(t).split(' ').filter(Boolean); return x.length >= 2 && x.map(y => y.charAt(0)).join('') === debut; });
  return ini.length > 1 ? ini : [];
}
// Planning 1.3 — une ligne tapée à l'atelier avec PLUSIEURS tâches et PLUSIEURS chantiers : « hui 403 418 gt 432 » →
// Huisseries / 403 OPALE / 418 BELLE ÉPOQUE / Gaines techniques / 432 TERRE NEUVE. Chaque mot de tâche ouvre un bloc, les
// numéros qui le suivent lui appartiennent ; un numéro de série (« b12 ») est accepté comme un chantier. Des mots qui ne sont
// pas une tâche de la liste, suivis de numéros, sont une tâche HORS LISTE, écrite avec une majuscule (« gaines spéciales 432 »).
// Rend les lignes de la case, ou null si la ligne n'est pas de cette forme (elle est alors traitée comme avant). Pour ne
// jamais abîmer un texte libre : la ligne doit FINIR par un numéro ou par une tâche de la liste (« Livraison 901 portes »
// reste tel quel), et une tâche abrégée n'est reconnue que seule ou suivie d'un numéro (« pré du haut » reste tel quel).
function plSaisieAtelier_(texte, index) {
  const mots = plTexte_(texte).split(' ').filter(Boolean), lignes = [], cas = index.cas.map(plNorm_);
  // un numéro de chantier ou de série, à lui seul ; la virgule ou le point-virgule collés derrière sont tolérés (« 901, 903 »)
  // (la série : seulement si elle est ouverte dans le registre, et jamais juste après un mot de lieu — « bât. B2 » est un bâtiment)
  const numero = k => { const x = mots[k]; if (x === undefined) return ''; const net = x.replace(/[,;]+$/, ''), c = plChantier_(net, index);
    return c ? c.libelle : (k > 0 && plEstMotDeLieu_(mots[k - 1]) ? '' : plSerieConnue_(net, index)); };
  if (!mots.length || cas.indexOf(plNorm_(texte)) > -1) return null;
  if (plSerieSeule_(mots[0]) && mots.slice(1).some((x, k) => !numero(k + 1))) return null;        // « B0012 Huiss. 901 » : une ligne de série déjà rangée
  let i = 0;
  while (i < mots.length) {
    const n = numero(i);
    if (n) { lignes.push(n); i++; continue; }
    const tete = plTacheEnTete_(mots.slice(i).join(' '), index.taches);
    if (tete) {
      const k = mots.length - i - (tete.reste ? tete.reste.split(' ').length : 0);
      if (tete.exacte || i + k >= mots.length || numero(i + k)) { lignes.push(tete.tache); i += k; continue; }
    }
    const libres = [];
    while (i < mots.length && !numero(i)) { libres.push(mots[i]); i++; }
    if (i >= mots.length) return null;                                                     // un texte libre au bout : rien n'est découpé
    if (plTachesAmbigues_(libres[0], index.taches).length) return null;                    // « pré 920 » : Préparation ou Prémontage ? rien n'est deviné
    const complet = plCompleterMorceau_(libres.join(' '), index);
    lignes.push(cas.indexOf(plNorm_(complet)) > -1 ? complet : plMajuscule_(libres.join(' ')));
  }
  return lignes;
}
// Ce qu'on écrit dans une case de l'ATELIER à partir de ce qui a été tapé. Ne refuse JAMAIS.
//   « hui 405 »            → « Huisseries » et, dessous, « 405 UPAD »
//   « hui 405 + prep 406 » → les deux blocs tâche + chantier, l'un sous l'autre
//   « hui 403 418 gt 432 » → Huisseries, ses deux chantiers, puis Gaines techniques et le sien (planning 1.3, voir plSaisieAtelier_)
//   une case déjà rangée est rendue telle quelle ; un texte qui n'est ni une tâche ni un chantier est gardé tel quel.
// Pour ne jamais abîmer un texte libre : un « autre cas » écrit en entier (« Formation », « SAV / divers ») gagne sur un début
// de tâche ; une tâche ABRÉGÉE n'est reconnue que seule, ou suivie de chantiers de la liste (« pré du haut » reste tel quel) ;
// une tâche écrite EN ENTIER ouvre toujours son bloc (« Préparation du camion » → la tâche, et dessous « du camion »).
function plCompleterAtelier_(valeur, index) {
  // (planning 1.13) une ligne « ⏳… » écrite par le programme passe telle quelle ; le reste de la case est rangé comme avant
  const m = plMorceaux_(valeur);
  if (!m.some(plEstLigneAttente_)) return plCompleterAtelierSans_(valeur, index);
  const sortie = [];
  let paquet = [];
  const vider = () => { if (paquet.length) { const r = plCompleterAtelierSans_(paquet.join('\n'), index); if (r) sortie.push(r); } paquet = []; };
  m.forEach(l => { if (plEstLigneAttente_(l)) { vider(); sortie.push(l); } else paquet.push(l); });
  vider();
  return sortie.join('\n');
}
function plCompleterAtelierSans_(valeur, index) {
  const lignes = [], cas = index.cas.map(plNorm_);
  const chantiers = texte => { const l = plMorceaux_(plCompleter_(texte, index)); return l.length && l.every(x => !!plNumero_(x, index)) ? l : null; };
  plDecouperSaisie_(valeur, index).forEach(x => {
    const p = plPart_(x), t = p.texte;
    if (!t) return;
    const blocs = p.quarts ? null : plSaisieAtelier_(t, index);                                      // planning 1.3 : plusieurs tâches, plusieurs chantiers
    if (blocs) { blocs.forEach(l => lignes.push(l)); return; }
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
// Les blocs d'une case de l'atelier RANGÉE (planning 1.3) : { blocs: [{ tache, lignes, horsListe, cas }], sortes }.
//   - une TÂCHE ouvre un bloc ; toutes les lignes de chantier (ou de série) qui la suivent lui appartiennent ;
//   - une ligne qui n'est ni un chantier, ni une série, ni un « autre cas » (Congés, Absent…) et qui n'est pas dans la liste des
//     tâches est une tâche HORS LISTE : même présentation que les autres (demande de Franck du 09/12/2026) ; seule exception,
//     gardée de la version 1.2 : la ligne écrite juste sous une tâche de la liste encore sans chantier est son texte libre
//     (« Préparation » puis « du camion ») ;
//   - un chantier sans tâche, un « autre cas », un texte précédé d'une part (« ½ journée de rangement ») restent seuls.
// sortes : pour chaque ligne de la case, 'tache', 'chantier', 'cas' ou 'texte' (ce qui s'écrit en gras : les tâches).
function plAtelierDetail_(valeur, index) {
  const blocs = [], sortes = [], cas = index.cas.map(plNorm_), taches = (index.taches || []).map(plNorm_);
  plMorceaux_(valeur).forEach(l => {
    const p = plPart_(l), t = p.texte, dernier = blocs[blocs.length - 1], ouvert = !!dernier && dernier.ouvert;
    if (plNumero_(t, index) || plEstLigneSerie_(t)) {
      if (ouvert) dernier.lignes.push(l); else blocs.push({ tache: '', lignes: [l], ouvert: false });
      sortes.push('chantier');
    } else if (cas.indexOf(plNorm_(t)) > -1) { blocs.push({ tache: l, lignes: [], ouvert: false, cas: true }); sortes.push('cas'); }
    else if (taches.indexOf(plNorm_(t)) > -1) { blocs.push({ tache: l, lignes: [], ouvert: true }); sortes.push('tache'); }
    else if (ouvert && !dernier.horsListe && !dernier.lignes.length) { dernier.lignes.push(l); dernier.ouvert = false; sortes.push('texte'); }
    else if (p.quarts) { blocs.push({ tache: l, lignes: [], ouvert: false }); sortes.push('texte'); }
    else { blocs.push({ tache: l, lignes: [], ouvert: true, horsListe: true }); sortes.push('tache'); }
  });
  return { blocs: blocs, sortes: sortes };
}
// Les blocs, en court : [{ tache, chantier }] ; « chantier » porte toutes les lignes du bloc, l'une sous l'autre
function plBlocsAtelier_(valeur, index) {
  return plAtelierDetail_(valeur, index).blocs.map(b => ({ tache: b.tache, chantier: b.lignes.join('\n') }));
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
// ── (planning 1.34, demande de Franck du 21/12/2026) L'ORDRE DES GARS DE LA POSE : PAR VÉHICULE ──
// Les véhicules dans l'ordre de leur NUMÉRO (« N°2 » avant « N°10 » : l'ordre des nombres, pas celui des lettres) ; un véhicule
// sans numéro vient après, par ordre alphabétique ; les gars sans véhicule sont à la fin. Dans un véhicule : le ou les chefs
// d'équipe d'abord, puis les autres, par ordre alphabétique. Le véhicule compté est celui de la SEMAINE (colonne A), jamais le
// « véhicule du jour ». chefs = { nom sans majuscules ni accents : true } (SALARIÉS, colonne H) ; absent : personne n'est chef.
// Chaque gars est un bloc (son nom, son véhicule, ses cinq jours, ses véhicules du jour) : rien ne passe d'un gars à un autre.
// La partie ATELIER garde plTrier_.
const PL_SAL_CHEF = { col: 8, titre: 'Chef d’équipe (pose)', repere: 'chef' };
function plNumeroVehicule_(vehicule) {
  const t = plTexte_(vehicule), m = /N\s*[°ºo]\s*(\d+)/i.exec(t) || /(\d+)/.exec(t);
  return m ? Number(m[1]) : null;
}
function plTrierPose_(gars, chefs) {
  const cle = g => {
    const v = plTexte_(g.vehicule), n = plNumeroVehicule_(v), nom = plNorm_(g.nom);
    // (relecture du 21/12) « N°1 », « N° 1 » et « N°01 » sont le même véhicule : sans espaces, sans zéros devant les nombres
    const groupe = plNorm_(v).replace(/\s+/g, '').replace(/\d+/g, d => String(Number(d)));
    return { rang: !v ? 2 : (n === null ? 1 : 0), n: n === null ? 0 : n, v: groupe, chef: chefs && chefs[nom] === true ? 0 : 1, nom: nom };
  };
  return (gars || []).map((g, i) => ({ g: g, i: i, c: cle(g) }))
    .sort((a, b) => a.c.rang - b.c.rang || a.c.n - b.c.n || a.c.v.localeCompare(b.c.v) || a.c.chef - b.c.chef || a.c.nom.localeCompare(b.c.nom) || a.i - b.i)
    .map(x => x.g);
}
// Une semaine publiée et pas changée depuis (« Publié le … », case « Publier » décochée) : ses gars ne sont PAS rangés par
// « Vérifier la semaine » (choix de Franck du 21/12 : la ranger la marquerait « Modifié depuis la publication »).
// ── (planning 1.35) LE PLATEAU EN GRAS ROUGE (demande de Franck du 21/12/2026) ──
// Le véhicule dont le nom contient ce mot (« N°11 PLATEAU ») : on voit tout de suite qui l'a. Reconnu au MOT, pas au numéro.
//   - dans les onglets de semaine : une RÈGLE DE COULEUR de Google (« le texte contient PLATEAU » → gras rouge), posée sur la
//     colonne A des gars de la pose et sur leurs lignes « véhicule du jour ». Rien n'est écrit dans les cases : une semaine
//     publiée ne passe pas « Modifié ». La condition est celle de Google, sans formule : aucun séparateur d'arguments, qui
//     change avec la langue du Sheet ;
//   - dans le PDF publié et l'affiche A3 (refaits à chaque fois) : le gras rouge est écrit avec le reste de la mise en forme.
const PL_PLATEAU = 'PLATEAU';
function plEstPlateau_(vehicule) { return plNorm_(vehicule).indexOf(plNorm_(PL_PLATEAU)) >= 0; }
// Les plages de la règle d'un onglet de semaine, d'après ses valeurs (lignes depuis la 1re) : [[ligne, colonne, lignes, colonnes]].
// D'abord la colonne A, du premier au dernier gars de la pose (sur une ligne « véhicule du jour », la colonne A est vide) ;
// puis les cinq jours de chaque ligne « véhicule du jour ». Les cases des chantiers et l'atelier n'y sont jamais : un chantier
// ou une tâche qui porterait le mot « plateau » reste écrit normalement.
function plPlagesPlateau_(valeurs) {
  const v = valeurs || [], jours = [];
  let premier = 0, dernier = 0;
  for (let l = PL_S.lig1; l <= v.length; l++) {
    const m = plTexte_((v[l - 1] || [])[PL_S.colMarque - 1]);
    if (m === PL_M.pose) { if (!premier) premier = l; dernier = l; }
    else if (m === PL_M.vehicule) jours.push([l, PL_S.colJour1, 1, 5]);
  }
  return (premier ? [[premier, PL_S.colVehicule, dernier - premier + 1, 1]] : []).concat(jours);
}
function plEstPubliee_(s) { return !!s && s.publier !== true && plTexte_(s.etat).indexOf('Publié le') === 0; }
// (relecture du 21/12) LA CLÉ DE CHAQUE LIGNE d'un onglet de semaine, à partir de la première ligne du tableau (PL_S.lig1) :
// « P|nom|1 » (un gars de la pose), « vj|P|nom|1 » (sa ligne « véhicule du jour »), « A|nom|1 » (atelier), « T|texte|1 » (un
// titre) ; '' : une ligne sans repère. Le dernier chiffre distingue deux lignes de la même clé (un nom écrit deux fois).
// Sert à remettre sur son gars une NOTE posée à la main, quand les lignes changent de place.
function plClesLignes_(lignes) {
  const vus = {}, cles = [];
  let dernier = '';
  (lignes || []).forEach(l => {
    const m = plTexte_((l || [])[PL_S.colMarque - 1]);
    let base = '';
    if (m === PL_M.pose || m === PL_M.atelier) { base = m + '|' + plNorm_((l || [])[PL_S.colNom - 1]); dernier = m === PL_M.pose ? base : ''; }
    else if (m === PL_M.vehicule) { base = dernier ? 'vj|' + dernier : ''; dernier = ''; }
    else { if (m === PL_M.titre) base = m + '|' + plNorm_((l || [])[0]); dernier = ''; }
    if (!base) { cles.push(''); return; }
    vus[base] = (vus[base] || 0) + 1;
    cles.push(base + '|' + vus[base]);
  });
  return cles;
}

// La semaine SUIVANTE, à partir d'une semaine : mêmes gars, mêmes véhicules de la semaine ; les chantiers de chacun sont
// recopiés (on ne change que ce qui bouge), SAUF les absences, congés, école, formation et fériés ; le véhicule du jour
// (une exception) n'est pas recopié. La case « Publier » repart décochée.
// estSerie (lot 16, facultatif) : dit si une ligne de tâche d'atelier porte un numéro de série ; ces lignes-là ne sont pas
// recopiées (la série se replace à la main), les autres tâches de la case le sont.
// (planning 1.9) Le TITRE d'une série (« Huisseries », la ligne de texte juste au-dessus d'elle) part avec elle : il ne reste
// plus seul dans la semaine suivante. Une tâche tapée seule (sans série dessous) est recopiée comme avant.
// Les cases recopiées sont rangées comme « Vérifier la semaine » les rangerait (une ancienne semaine : « ½ » retirés).
function plSemaineSuivante_(s, index, estSerie) {
  // Les séries ne sont jamais recopiées. Leur TITRE (le mot de la tâche, juste au-dessus) part avec elles seulement si c'est une
  // tâche de la liste et si, sous ses séries, il n'y a pas un chantier : « Huisseries / B0012 … / 901 LES TILLEULS » garde son
  // titre, « SAV Dupont / B0012 … » garde « SAV Dupont » (relecture du 10/12/2026).
  const sansSeries = valeur => {
    if (typeof estSerie !== 'function') return valeur;
    // (planning 1.11) les titres que le programme écrit au-dessus d'une série (« Préparation »…) partent aussi, même hors de la liste
    const l = plMorceaux_(valeur), taches = ((index && index.taches) || []).concat(typeof SR_TITRE_DEFAUT === 'undefined' ? [] : SR_TITRES_PROPRES.concat([SR_TITRE_DEFAUT])).map(plNorm_);
    const garder = l.map(x => !estSerie(x));
    l.forEach((x, i) => {
      if (!garder[i] || !plEstTitre_(x) || taches.indexOf(plNorm_(x)) < 0 || l[i + 1] === undefined || !estSerie(l[i + 1])) return;
      let k = i + 1;
      while (k < l.length && estSerie(l[k])) k++;
      if (k >= l.length || !plEstChantier_(l[k])) garder[i] = false;
    });
    return l.filter((x, i) => garder[i]).join('\n');
  };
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
// Ajouter un gars (équipe : 'pose' ou 'atelier'), à sa place : dans son véhicule à la pose (planning 1.34 ; chefs : voir
// plTrierPose_), dans l'ordre alphabétique à l'atelier. Rend { ok, message, semaine }.
function plAjouterGars_(s, nom, equipe, vehicule, chefs) {
  const n = plTexte_(nom);
  if (!n) return { ok: false, message: 'Écris d’abord le nom du gars (prénom et initiale du nom).' };
  if (s.pose.concat(s.atelier).some(g => plNorm_(g.nom) === plNorm_(n))) return { ok: false, message: '« ' + n + ' » est déjà dans cette semaine.' };
  if (equipe === 'atelier') {
    if (s.atelier.length >= PL_MAX_ATELIER) return { ok: false, message: 'Déjà ' + PL_MAX_ATELIER + ' gars à l’atelier : l’affiche A3 ne serait plus lisible.' };
    s.atelier = plTrier_(s.atelier.concat([{ nom: n, jours: ['', '', '', '', ''] }]));
  } else {
    if (s.pose.length >= PL_MAX_POSE) return { ok: false, message: 'Déjà ' + PL_MAX_POSE + ' gars à la pose : l’affiche A3 ne serait plus lisible.' };
    s.pose = plTrierPose_(s.pose.concat([{ nom: n, vehicule: plTexte_(vehicule), jours: ['', '', '', '', ''], vehiculesJour: ['', '', '', '', ''] }]), chefs);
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
// ══ PLANNING 1.10 — LE RENFORT À L'ATELIER ══
// Un gars (un poseur, un intérimaire) vient à l'atelier pour quelques semaines. La marque est écrite par le menu « Renfort à
// l'atelier… » dans SALARIÉS (colonne G) : « 2027-S02 à 2027-S03 », ou « 2027-S02 à 2027-S03, puis pose » pour un poseur.
// SANS MARQUE, RIEN NE CHANGE : un gars de l'atelier y reste, semaine après semaine, comme avant.
function plRenfortLire_(texte) {
  const t = plTexte_(texte), m = t.match(/(\d{4}-S\d{2})\s*(?:à|a|au|-|–|→)\s*(\d{4}-S\d{2})/i);
  if (!m) return null;
  const de = m[1].toUpperCase(), a = m[2].toUpperCase();      // (relecture du 11/12) une marque tapée à la main en minuscules se compare comme les autres
  if (de > a) return null;
  return { de: de, a: a, pose: /pose/i.test(t.slice(m.index + m[0].length)) };
}
function plRenfortEcrire_(r) { return r && r.de && r.a && r.de <= r.a ? r.de + ' à ' + r.a + (r.pose ? ', puis pose' : '') : ''; }
function plRenfortActif_(r, lundi) { const code = plNomOnglet_(lundi); return !!r && r.de <= code && code <= r.a; }
// Ce qui est tapé dans le menu : « 3 » (la semaine 3 seule), « 3 à 5 », « S3 à S5 », « 2027-S03 à 2027-S05 » ; « 0 » ou « fin » :
// terminer le renfort. semaine(texte) rend le code de la semaine (« 2027-S03 ») ou ''. Rend { de, a }, { fin: true } ou { erreur }.
function plRenfortSaisie_(texte, semaine) {
  const t = plTexte_(texte);
  if (!t) return { erreur: 'aucune semaine n’est écrite' };
  if (/^(0|fin|terminer|stop)$/i.test(t)) return { fin: true };
  const m = t.match(/^(.+?)\s+(?:à|a|au)\s+(.+)$/i) || t.match(/^(.+?)\s*[–→]\s*(.+)$/);
  const de = semaine(m ? m[1] : t), a = semaine(m ? m[2] : t);
  if (!de || !a) return { erreur: '« ' + t.slice(0, 30) + ' » n’est pas une semaine, ni deux semaines (attendu : 3, ou 3 à 5)' };
  if (de > a) return { erreur: 'la première semaine (' + de + ') est après la dernière (' + a + ')' };
  return { de: de, a: a };
}
// UNE SEMAINE MISE D'ACCORD AVEC LES RENFORTS. renforts = [{ nom, de, a, pose, vehicule }].
//   Semaine DANS le renfort : le gars a sa ligne à l'atelier (sa ligne de pose, vide ou « Atelier », est retirée).
//   Semaine APRÈS le renfort : sa ligne d'atelier est retirée ; « puis pose » : il retrouve une ligne de pose (son véhicule habituel).
//   Semaine AVANT le renfort : rien — sauf si elle était dans l'ANCIEN renfort (r.ancien = { de, a } : un renfort raccourci ou déplacé) :
//   elle est alors défaite comme une semaine d'après (relecture du 11/12 : sinon le gars y restait à l'atelier pour toujours).
// JAMAIS une ligne qui porte quelque chose n'est effacée : elle est laissée, et c'est dit (remarques). Seule exception, creation :
// la semaine vient d'être recopiée de la précédente — ce que ses lignes portent n'est qu'une recopie, pas une saisie de Franck.
// Rend { semaine, faits: [texte], remarques: [texte] }.
function plAppliquerRenforts_(s, renforts, creation, chefs) {
  const code = plNomOnglet_(s.lundi), faits = [], remarques = [], cinq = () => ['', '', '', '', ''];
  const libre = g => g.jours.every(x => { const t = plNorm_(x); return !t || t === 'atelier'; });
  (renforts || []).forEach(r => {
    const n = plNorm_(r.nom);
    if (!n || !r.de || !r.a) return;
    const avant = code < r.de;
    if (avant && !(r.ancien && r.ancien.de <= code && code <= r.ancien.a)) return;
    const aPose = s.pose.filter(g => plNorm_(g.nom) === n)[0], aAtelier = s.atelier.filter(g => plNorm_(g.nom) === n)[0];
    if (!avant && code <= r.a) {
      if (aAtelier) return;
      if (aPose && !creation && !libre(aPose)) { remarques.push(code + ' : la ligne de pose de ' + aPose.nom + ' n’est pas vide ; il n’est pas passé à l’atelier cette semaine-là (vide ses cases, puis relance le menu)'); return; }
      if (s.atelier.length >= PL_MAX_ATELIER) { remarques.push(code + ' : déjà ' + PL_MAX_ATELIER + ' gars à l’atelier ; ' + plTexte_(r.nom) + ' n’a pas été ajouté'); return; }
      if (aPose) s.pose = s.pose.filter(g => g !== aPose);
      s.atelier = plTrier_(s.atelier.concat([{ nom: aPose ? aPose.nom : plTexte_(r.nom), jours: cinq() }]));
      faits.push(code + ' : ' + (aPose ? aPose.nom + ' passe de la pose à l’atelier' : plTexte_(r.nom) + ' est ajouté à l’atelier'));
    } else {
      if (!aAtelier) return;
      if (!creation && aAtelier.jours.some(x => plTexte_(x))) { remarques.push(code + ' : la ligne d’atelier de ' + aAtelier.nom + ' n’est pas vide ; elle est laissée (retire d’abord ce qui y est écrit, puis relance le menu)'); return; }
      // (relecture du 11/12) la pose est pleine : il est laissé à l'atelier, et c'est dit (avant, il disparaissait du planning)
      if (r.pose && !aPose && s.pose.length >= PL_MAX_POSE) { remarques.push(code + ' : la pose a déjà ' + PL_MAX_POSE + ' gars ; ' + aAtelier.nom + ' est laissé à l’atelier (libère une ligne de pose, puis relance le menu)'); return; }
      s.atelier = s.atelier.filter(g => g !== aAtelier);
      const retour = !!r.pose && !aPose;
      if (retour) s.pose = plTrierPose_(s.pose.concat([{ nom: aAtelier.nom, vehicule: plTexte_(r.vehicule), jours: cinq(), vehiculesJour: cinq() }]), chefs);
      faits.push(code + ' : ' + aAtelier.nom + (retour ? ' revient à la pose' : (avant ? ' n’est plus à l’atelier (avant son renfort)' : ' n’est plus à l’atelier (renfort terminé)')));
    }
  });
  return { semaine: s, faits: faits, remarques: remarques };
}
// Ce que « Vérifier la semaine » trouve : la semaine remise d'aplomb (saisies complétées, gars triés), et la liste des remarques
function plVerifier_(s, index) {
  const remarques = [], noms = {}, hors = {}, horsListe = [];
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
      if (equipe === 'atelier') {
        const blocs = plAtelierDetail_(propre, index).blocs;
        if (blocs.length > 4) remarques.push(ou + ' : plus de 4 tâches dans la journée.');
        blocs.forEach(b => {
          if (!b.horsListe) return;
          // un mot qui est le début de plusieurs tâches : signalé, jamais proposé comme tâche à ajouter
          const mot1 = plTexte_(b.tache).split(' ')[0], plusieurs = plTachesAmbigues_(mot1, index.taches);
          if (plusieurs.length) { remarques.push(ou + ' : « ' + mot1 + ' » est le début de plusieurs tâches (' + plusieurs.join(', ') + ') : écris un mot plus long.'); return; }
          if (!hors[plNorm_(b.tache)]) { hors[plNorm_(b.tache)] = true; horsListe.push({ tache: plTexte_(b.tache), ou: ou }); }
        });
        return propre;
      }
      const lu = plLireCase_(propre, index);
      if (lu.probleme) remarques.push(ou + ' : ' + lu.probleme + '.');
      lu.morceaux.forEach(m => { if (!m.numero && index.cas.map(plNorm_).indexOf(plNorm_(m.texte)) < 0) remarques.push(ou + ' : « ' + m.texte + ' » n’est pas dans la liste (accepté tel quel).'); });
      return propre;
    });
  };
  s.pose.forEach(g => voir(g, 'pose'));
  s.atelier.forEach(g => voir(g, 'atelier'));
  // (planning 1.34) la pose : par véhicule, le chef d'équipe en premier. Une semaine publiée et pas changée depuis garde son ordre.
  const rangee = plTrierPose_(s.pose, index && index.chefs);
  if (!plEstPubliee_(s)) s.pose = rangee;
  else if (!(index && index.semainePassee) && rangee.some((g, i) => g !== s.pose[i])) remarques.push('Les gars de la pose ne sont pas rangés par véhicule : cette semaine est publiée, et la ranger la marquerait « Modifié ». '
    + 'Pour la ranger : coche « Publier », puis relance tout de suite « Vérifier la semaine ».');
  s.atelier = plTrier_(s.atelier);
  // Planning 1.3 : une tâche de l'atelier qui n'est pas dans la liste est acceptée et présentée comme les autres ; « Vérifier »
  // la signale une fois et propose de l'ajouter (menu « Vérifier la semaine »)
  horsListe.forEach(h => remarques.push('Atelier : la tâche « ' + h.tache + ' » (' + h.ou + ') n’est pas dans la liste des tâches. Pour l’ajouter : menu « Vérifier la semaine » (il le propose), ou écris-la dans l’onglet '
    + PL_ONGLETS.listes + ', colonne K.'));
  // … et une case vraiment trop chargée pour l'affiche (son texte y serait écrit trop petit pour être lu)
  try {
    const a = plAffiche_(s, index);
    plMesuresAffiche_(a).chargees.forEach(x => remarques.push((a.lignes[x.ligne][1] || '?') + ', ' + PL_JOURS[x.colonne - 2].toLowerCase() + ' : case trop chargée pour l’affiche (le texte y serait trop petit pour être lu) : allège-la.'));
  } catch (err) {}
  return { semaine: s, remarques: remarques, horsListe: horsListe.map(h => h.tache) };
}
// Planning 1.3 — LE BINÔME : les gars de la pose qui ont le même véhicule forment une équipe. Ce qui vient d'être écrit dans la
// case d'un gars (ligne, colonne de la feuille) se recopie dans la case du même jour de ses équipiers :
//   - si leur case est VIDE ; planning 1.4 : les chantiers ET le texte libre (un client, « SAV », « essai »…), mais JAMAIS une
//     absence (Absent, Congés, RTT, Récupération, École, Formation, Férié) : celle d'un gars n'est pas celle de son équipier ;
//   - si leur case a été remplie ainsi et n'a pas été changée à la main depuis, elle SUIT : nouveau texte, ou case vidée si
//     celle du premier est vidée ; si le premier n'a plus rien à recopier (« Congés »), l'équipier garde ce qu'il a.
// Le véhicule compté est celui du JOUR quand la ligne « véhicule du jour » en porte un, sinon celui de la semaine.
// etat = { 'nom|jour': 'nom du premier|empreinte du texte recopié' } : la mémoire de ce qui a été recopié (modifiée ici).
// valeurs : toutes les lignes de la feuille (modifiées ici). Rend les cases écrites : [{ ligne, colonne, valeur, avant, cle }]
// (avant : ce que la case contenait ; cle : sa place dans la mémoire — pour que celui qui écrit puisse relire la case d'abord).
// gardees(ligne, colonne) : les cases tapées ou collées dans le MÊME geste — elles ne sont jamais écrites (relecture du 09/12).
function plBinome_(valeurs, ligne, colonne, index, etat, gardees) {
  const ecrits = [], j = colonne - PL_S.colJour1, r = valeurs[ligne - 1] || [];
  if (plTexte_(r[PL_S.colMarque - 1]) !== PL_M.pose || j < 0 || j > 4) return ecrits;
  const nomDe = l => plNorm_(valeurs[l - 1][PL_S.colNom - 1]);
  const vehiculeDe = l => { const d = valeurs[l] || []; return plNorm_((plTexte_(d[PL_S.colMarque - 1]) === PL_M.vehicule ? plTexte_(d[colonne - 1]) : '') || valeurs[l - 1][PL_S.colVehicule - 1]); };
  const chantiers = v => plMorceaux_(v).filter(x => !plEstAbsence_(plPart_(x).texte)).map(x => (plNumero_(plPart_(x).texte, index) ? plPart_(x).texte : x)).join('\n');
  const source = nomDe(ligne), vehicule = vehiculeDe(ligne), cle = n => n + '|' + j;
  if (source) delete etat[cle(source)];                    // tapée à la main : cette case ne suit plus personne
  if (!source || !vehicule) return ecrits;
  const copie = chantiers(r[colonne - 1]), vide = plTexte_(r[colonne - 1]) === '';
  for (let l = PL_S.lig1; l <= valeurs.length; l++) {
    if (l === ligne || plTexte_((valeurs[l - 1] || [])[PL_S.colMarque - 1]) !== PL_M.pose) continue;
    const nom = nomDe(l);
    if (!nom || nom === source || vehiculeDe(l) !== vehicule) continue;
    if (gardees && gardees(l, colonne)) continue;
    const actuel = plMorceaux_(valeurs[l - 1][colonne - 1]).join('\n'), note = etat[cle(nom)];
    const suit = !!note && note === source + '|' + plEmpreinte_(actuel);
    if (note && !suit && note.split('|')[0] === source) delete etat[cle(nom)];              // changée à la main entre-temps
    let valeur = null;
    if (!actuel && copie) valeur = copie;
    else if (suit && (copie || vide) && actuel !== copie) valeur = copie;
    if (valeur === null) continue;
    valeurs[l - 1][colonne - 1] = valeur;
    if (valeur) etat[cle(nom)] = source + '|' + plEmpreinte_(valeur); else delete etat[cle(nom)];
    ecrits.push({ ligne: l, colonne: colonne, valeur: valeur, avant: actuel, cle: cle(nom) });
  }
  return ecrits;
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
  plBlocsAtelier_(valeur, index).forEach(b => { if (b.tache) lignes.push(court(b.tache)); plMorceaux_(b.chantier).forEach(l => lignes.push(court(l))); });
  return lignes.join('\n');
}
// La même case, CONDENSÉE (réponse de Franck du 09/12/2026) : quand elle ne tient pas à 7 points, chaque bloc s'écrit sur UNE
// ligne, avec le NOM COURT des chantiers : « Huisseries : 403 Opale, 418 Belle Époque » ; à la pose : les chantiers à la suite.
function plTexteAfficheCondense_(valeur, index, atelier) {
  const court = l => { const p = plPart_(l); return plPartDevant_(p.quarts, p.texte, index) + plCourt_(p.texte, index); };
  if (!atelier) return plLireCase_(valeur, index).morceaux.map(m => plPartDevant_(m.quarts, m.texte, index) + plCourt_(m.texte, index)).join(', ');
  return plBlocsAtelier_(valeur, index).map(b => { const ch = plMorceaux_(b.chantier).map(court).join(', '); return b.tache ? court(b.tache) + (ch ? ' : ' + ch : '') : ch; })
    .filter(Boolean).join('\n');
}
// Remplace dans l'affiche les cases qui demanderaient moins de 7 points par leur texte condensé, quand il se lit plus gros.
// condenses : pour chaque ligne du tableau, le texte condensé de chaque case ('' = rien à condenser). Rend l'affiche (modifiée).
function plCondenserAffiche_(a, condenses) {
  const faits = [];
  plMesuresAffiche_(a).chargees.forEach(x => {
    const texte = (condenses[x.ligne] || [])[x.colonne];
    if (!texte || texte === a.lignes[x.ligne][x.colonne]) return;
    faits.push({ ligne: x.ligne, colonne: x.colonne, avant: a.lignes[x.ligne][x.colonne], taille: x.taille });
    a.lignes[x.ligne][x.colonne] = texte;
  });
  if (!faits.length) return a;
  const encore = {};
  plMesuresAffiche_(a).chargees.forEach(x => { encore[x.ligne + ':' + x.colonne] = x.taille; });
  faits.forEach(f => { const t = encore[f.ligne + ':' + f.colonne]; if (t !== undefined && t <= f.taille) a.lignes[f.ligne][f.colonne] = f.avant; });   // pas mieux : comme avant
  return a;
}
// Le tableau de l'affiche : { titre, lignes: [[véhicule, nom, lundi…vendredi]], sortes: ['entete'|'section'|'pose'|'atelier'],
//   plusLong: longueur de la plus longue ligne de texte d'une case }. Une case peut avoir plusieurs lignes (séparées par \n).
//   La couleur d'une ligne de pose est celle du véhicule de la semaine (première colonne) ; un jour où le gars change de
//   véhicule, cette case prend la couleur de ce véhicule (même règle que dans le planning, voir plCouleurJour_) et, planning
//   1.4, le nom de ce véhicule est écrit EN PETIT, SEUL SUR LA DERNIÈRE LIGNE de la case (« pieds » dit quelles cases en ont
//   un), comme sous la case dans le planning ; « absences » dit quelles cases ne contiennent que des absences (gris foncé).
function plAffiche_(s, index) {
  const lignes = [plEntetes_(s.lundi)], sortes = ['entete'], duJour = [[]], condenses = [[]], pieds = [[]], absences = [[]];
  let plusLong = 0;
  const pousser = (l, sorte, autres, serre, bas, absents) => { lignes.push(l); sortes.push(sorte); duJour.push(autres || []); condenses.push(serre || []); pieds.push(bas || []); absences.push(absents || []); l.slice(2).forEach(t => String(t).split('\n').forEach(x => { plusLong = Math.max(plusLong, x.length); })); };
  if (s.pose.length) pousser(['POSE', '', '', '', '', '', ''], 'section');
  s.pose.forEach(g => {
    const ceJour = PL_JOURS.map((x, i) => plTexte_((g.vehiculesJour || [])[i]) || g.vehicule);
    const absents = g.jours.map(plToutAbsence_);
    // le véhicule du jour, en bas de la case : seulement s'il y a quelque chose d'écrit, et pas un jour d'absence
    const bas = g.jours.map((j, i) => !!plTexteAffiche_(j, index) && !absents[i] && plNorm_(ceJour[i]) !== plNorm_(g.vehicule));
    const avecPied = (t, i) => (bas[i] ? t + '\n' + ceJour[i] : t);
    pousser([g.vehicule, g.nom].concat(g.jours.map((j, i) => avecPied(plTexteAffiche_(j, index), i))), 'pose',
      ceJour.map(x => (plNorm_(x) === plNorm_(g.vehicule) ? '' : x)),
      ['', ''].concat(g.jours.map((j, i) => avecPied(plTexteAfficheCondense_(j, index, false), i))), bas, absents);
  });
  if (s.atelier.length) pousser(['ATELIER', '', '', '', '', '', ''], 'section');
  s.atelier.forEach(g => pousser(['', g.nom].concat(g.jours.map(j => plTexteAfficheAtelier_(j, index))), 'atelier', null, ['', ''].concat(g.jours.map(j => plTexteAfficheCondense_(j, index, true))), null, g.jours.map(plToutAbsence_)));
  // duJour : pour chaque ligne du tableau, les cinq jours ; le véhicule du jour quand il n'est PAS celui de la semaine ('' sinon).
  // deLaSemaine : les véhicules de la semaine des gars (pour la couleur de ces cases, voir plCouleurJour_).
  // … et une case qui ne tiendrait pas à 7 points est condensée sur une ligne (réponse de Franck du 09/12/2026)
  return plCondenserAffiche_({ titre: 'PLANNING LOUÉ — ' + plTitre_(s.lundi), lignes: lignes, sortes: sortes, plusLong: plusLong, duJour: duJour, pieds: pieds, absences: absences,
    deLaSemaine: s.pose.map(g => plNorm_(g.vehicule)).filter(Boolean) }, condenses);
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
// Taille du texte et mesures de l'affiche sur une A3 en paysage (420 × 297 mm, marges de 8 mm) — planning 1.3.
// Les colonnes « Véhicule » et « Nom » prennent la largeur de leur texte le plus long, les cinq jours se partagent le reste.
// LA HAUTEUR NE DÉPEND PLUS DE CE QUI EST ÉCRIT (demande de Franck du 09/12/2026) : toutes les lignes des gars ont la même
// hauteur, celle de DEUX lignes de texte ; la taille de base est la plus grande qui fait tenir toutes les lignes sur la feuille,
// et la feuille est toujours remplie exactement. C'est la taille du texte qui s'adapte, CASE PAR CASE (pose et atelier) :
//   - planning 1.4 (demande de Franck du 09/12/2026) : UNE taille pour toutes les cases normales. À la pose : la taille de
//     base (celle des prénoms), pour un chantier comme pour deux. À l'atelier : celle d'une case de trois lignes (la tâche et
//     deux chantiers), pour une, deux ou trois lignes. Plus petit seulement quand la case ne tient pas, dans cette case seulement ;
//   - le véhicule du jour (dernière ligne d'une case de « pieds ») est écrit à 0,65 fois la taille de BASE, partout le même :
//     un chantier et son véhicule du jour tiennent à la taille normale ;
//   - une ligne trop longue pour sa colonne réduit le texte de SA case ; sous 9 points, elle passe plutôt à la ligne ;
//   - jamais sous 7 points ; une case qui demanderait moins est d'abord CONDENSÉE sur une ligne (plCondenserAffiche_) ; si cela
//     ne suffit pas, elle est rendue dans « chargees » (« Vérifier » la signale) et écrite à 7 points.
// Estimation (largeur des lettres, voir plLargeurTexte_) : à mesurer sur une vraie impression.
// Rend { taille (de base), tailles (une par case : [ligne][colonne]), chargees: [{ ligne, colonne, taille }], lignesParCase,
//   largeurs et hauteurs (points d'écran de Google Sheets), largeursMm et hauteursMm } ; la première hauteur est celle du titre.
function plMesuresAffiche_(a) {
  const largeurUtile = 404, hauteurUtile = 281, mmParPoint = 0.3528;
  const texteDe = t => String(t === null || t === undefined ? '' : t);
  const estGars = i => a.sortes[i] === 'pose' || a.sortes[i] === 'atelier';
  // Les largeurs des 7 colonnes (en mm) à une taille donnée : le véhicule et le nom à leur mesure, dans des limites
  // (planning 1.5 : le véhicule d'un gars est écrit petit ; le titre « Véhicule » de la colonne garde la taille de base)
  const plusLarge = (c, petit) => { let w = 0; a.lignes.forEach((l, i) => { if (a.sortes[i] !== 'section') texteDe(l[c]).split('\n').forEach(x => { w = Math.max(w, plLargeurTexte_(x) * (petit && estGars(i) ? petit : 1)); }); }); return w; };
  const petitDe = taille => Math.max(5, Math.round(taille * PL_AFFICHE.numero));      // la taille du véhicule (en points entiers)
  const largeNom = plusLarge(1);
  const colonnes = taille => {
    const mesure = (w, mini, maxi) => Math.min(maxi, Math.max(mini, Math.ceil(w * taille * mmParPoint + 3.5)));
    const v = mesure(plusLarge(0, petitDe(taille) / taille), 20, 48), n = mesure(largeNom, 26, 60);
    return [v, n].concat(PL_JOURS.map(() => (largeurUtile - v - n) / 5));
  };
  // Les hauteurs (en mm) à une taille donnée : le titre ; une ligne de texte pour les jours et les sections ; DEUX pour un gars
  const hauteurs = taille => [1.5 * Math.min(26, taille + 4) * mmParPoint].concat(a.lignes.map((l, i) => ((estGars(i) ? 2 : 1) * 1.2 + 0.3) * taille * mmParPoint));
  const somme = h => h.reduce((s, x) => s + x, 0);
  let taille = 7;
  for (let t = 24; t >= 7; t--) if (somme(hauteurs(t)) <= hauteurUtile) { taille = t; break; }
  const brut = hauteurs(taille), facteur = hauteurUtile / somme(brut), h = brut.map(x => x * facteur), cols = colonnes(taille);
  // La taille du texte de chaque case
  const tailles = [], chargees = [], taillePied = Math.max(6, Math.round(taille * PL_AFFICHE.pied)), tailleVehicule = petitDe(taille);
  let lignesParCase = 1;
  a.lignes.forEach((l, i) => {
    if (!estGars(i)) { tailles.push(l.map(() => taille)); return; }
    const haut = h[i + 1] / mmParPoint - 2;                              // la place en hauteur, en points
    tailles.push(l.map((t, c) => {
      const lignes = texteDe(t).split('\n').filter(x => plTexte_(x));
      if (c === 0) return tailleVehicule;                               // le véhicule de la semaine : petit
      if (c < 2 || !lignes.length) return taille;
      const place = (cols[c] - 3) / mmParPoint;
      // le véhicule du jour, sur la dernière ligne : petit, à sa taille à lui ; il prend sa hauteur sur celle de la case
      const large = lignes.length > 1 && ((a.pieds || [])[i] || [])[c - 2] ? plLargeurTexte_(lignes.pop()) * taillePied : 0;
      const pied = large ? 1.2 * taillePied * (large <= place ? 1 : Math.ceil(large * 1.15 / place)) : 0;
      const larges = lignes.map(plLargeurTexte_), k = lignes.length;
      lignesParCase = Math.max(lignesParCase, k);
      // la taille normale de la case : à la pose, la taille de base ; à l'atelier, celle qui fait tenir trois lignes
      const plafond = a.sortes[i] === 'atelier' ? Math.min(taille, Math.max(PL_AFFICHE.sansCoupe, Math.floor(haut / (1.2 * PL_AFFICHE.lignesAtelier)))) : taille;
      const enLignes = (w, x) => (w * x <= place ? 1 : Math.ceil(w * x * 1.15 / place));
      // 1. sans couper aucune ligne
      let s = Math.min(plafond, Math.floor((haut - pied) / (1.2 * k)), Math.floor(place / Math.max.apply(null, larges.concat([0.01]))));
      // 2. trop petit : on laisse les lignes trop longues passer à la ligne, et on prend la plus grande taille qui tient
      if (s < PL_AFFICHE.sansCoupe) {
        for (let x = Math.min(plafond, PL_AFFICHE.sansCoupe); x > s; x--) {
          const n = larges.reduce((nb, w) => nb + enLignes(w, x), 0);
          if (n * 1.2 * x + pied <= haut) { s = x; break; }
        }
      }
      if (s < PL_AFFICHE.alerte) chargees.push({ ligne: i, colonne: c, taille: Math.max(0, s) });
      return Math.max(PL_AFFICHE.mini, s);
    }));
  });
  const px = mm => Math.round(mm * 3.7795);                      // 96 points par pouce : ce que comptent les mesures de Google Sheets
  return { taille: taille, tailles: tailles, taillePied: taillePied, chargees: chargees, lignesParCase: lignesParCase, largeurs: cols.map(px), hauteurs: h.map(px), largeursMm: cols, hauteursMm: h };
}
// Les morceaux d'une case de l'AFFICHE (voir plRuns_) : tout est en gras, pour se lire de loin, sauf le numéro du chantier,
// petit et maigre (demande de Franck du 08/12/2026 : les noms des chantiers en gras, le numéro reste petit)
// Planning 1.4 — taillePied (facultatif) : la DERNIÈRE ligne est le véhicule du jour, écrite maigre, à cette taille.
function plRunsAffiche_(texte, index, petit, taillePied) {
  const tout = texte === null || texte === undefined ? '' : String(texte), runs = [];
  const coupe = taillePied ? tout.lastIndexOf('\n') : -1, t = coupe < 0 ? tout : tout.slice(0, coupe);
  let pos = 0;
  plRuns_(t, index, petit, false, true).sort((x, y) => x.debut - y.debut).forEach(x => {
    if (x.debut < pos) return;
    if (x.debut > pos) runs.push({ debut: pos, fin: x.debut, gras: true });
    runs.push(x); pos = x.fin;
  });
  if (t.length > pos) runs.push({ debut: pos, fin: t.length, gras: true });
  // (planning 1.35) le véhicule du jour est le plateau : en gras rouge
  if (coupe >= 0) runs.push(plEstPlateau_(tout.slice(coupe + 1)) ? { debut: coupe + 1, fin: tout.length, taille: taillePied, gras: true, couleur: PL_ROUGE }
    : { debut: coupe + 1, fin: tout.length, taille: taillePied, gras: false });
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
// (planning 1.21) LE N° ÉCRIT AU DÉBUT DU NOM : « 901-LES LILAS » → { numero: '901', nom: 'LES LILAS' }. 3 ou 4 chiffres suivis d'un
// tiret (« 12-14 rue des Pins » n'a pas de N°). numeroEcrit (colonne N°) l'emporte ; le même N° en tête du nom est retiré du nom.
function plDecoupeChantier_(nom, numeroEcrit) {
  const t = plTexte_(nom), num = plTexte_(numeroEcrit), m = /^(\d{3,4})\s*[-\u2010-\u2015]\s*(\S.*)$/.exec(t);
  if (!m || (num && plNorm_(num) !== m[1] && num.replace(/^0+/, '') !== m[1].replace(/^0+/, ''))) return { numero: num, nom: t };
  return { numero: num || m[1], nom: m[2] };
}
// La clé d'un N° : « 0501 » et 501 sont le même chantier
function plCleNumero_(n) { return plNorm_(n).replace(/^0+(?=\d)/, ''); }
// Deux noms qui peuvent être le même chantier : pareils à la ponctuation près, ou l'un contient l'autre (« LILAS » et « LES LILAS — VILLE »)
function plMemeNom_(a, b) {
  const net = x => ' ' + plNorm_(x).replace(/[^a-z0-9]+/g, ' ').trim() + ' ', x = net(a), y = net(b);
  return !!x.trim() && !!y.trim() && (x.indexOf(y) > -1 || y.indexOf(x) > -1);
}
// (planning 1.21) CE QUI EST DÉJÀ DANS LISTES N'EST JAMAIS RENOMMÉ NI EFFACÉ (les séries, les commandes et les semaines portent ces noms) :
// les chantiers de l'appli qui n'y sont pas sont AJOUTÉS ; un chantier ne sort que s'il est « Terminé » dans l'appli. Un nom ou un nom
// court vide est complété. Rien de lisible dans l'appli : liste vide, l'appelant garde l'ancienne.
// bilan (facultatif) reçoit { lisibles, sansNumero, illisibles: [noms], doubles: ['100 X'], partis: [N°], inconnus: [N°],
// differents: ['901 : …'], sansLien: ['901 X' : déjà dans LISTES sous ce nom, mais sans N° ou avec un autre] }.
function plListeChantiers_(lignes, anciens, bilan) {
  const b = bilan || {}, appli = {}, liste = [], dejaLa = {}, vus = {}, orphelins = [];
  Object.assign(b, { lisibles: 0, sansNumero: 0, illisibles: [], doubles: [], partis: [], inconnus: [], differents: [], sansLien: [] });
  const lus = (lignes || []).map(r => { const d = plDecoupeChantier_(r[0], r[4]);
    return { numero: d.numero, nom: d.nom, cle: plCleNumero_(d.numero), termine: plTexte_(r[2]) === 'Terminé', conducteur: plTexte_(r[3]), court: plTexte_(r[5]), colonne: !!plTexte_(r[4]) }; }).filter(x => x.nom);
  lus.forEach(x => {
    if (x.cle) (appli[x.cle] = appli[x.cle] || []).push(x);
    if (x.termine) return;
    if (!x.colonne) b.sansNumero++;
    if (x.cle) b.lisibles++; else b.illisibles.push(x.nom);
  });
  if (!b.lisibles) return [];
  (anciens || []).forEach(a => {
    const numero = plTexte_(a.numero), nom = plTexte_(a.nom), k = plCleNumero_(numero), tous = (k && appli[k]) || [], actifs = tous.filter(x => !x.termine);
    if (!numero && !nom) return;
    // deux chantiers du même N° dans l'appli, dont un « Terminé » : c'est le nom qui dit lequel sort
    const proches = tous.length > 1 ? tous.filter(y => plMemeNom_(y.nom, nom)) : [];
    if (tous.length && (!actifs.length || (proches.length && proches.every(y => y.termine)))) { b.partis.push(numero); return; }
    if (!tous.length && nom) orphelins.push({ numero: numero, nom: plDecoupeChantier_(nom, numero).nom });
    if (k) dejaLa[k] = (dejaLa[k] || 0) + 1;
    const x = actifs.length === 1 ? actifs[0] : actifs.filter(y => plMemeNom_(y.nom, nom))[0] || (nom ? null : actifs[0]) || null;
    if (numero && !tous.length) b.inconnus.push(numero);
    if (x && nom && !plMemeNom_(x.nom, plDecoupeChantier_(nom, numero).nom)) b.differents.push(numero + ' : « ' + nom + ' » ici, « ' + x.nom + ' » dans l’appli');
    liste.push({ numero: numero, nom: nom || (x ? x.nom : ''), court: plTexte_(a.court) || (x ? x.court : ''), conducteur: x ? x.conducteur : '' });
  });
  lus.forEach(x => {
    if (!x.cle || x.termine) return;
    if (vus[x.cle] || dejaLa[x.cle]) {
      if (appli[x.cle].filter(y => !y.termine).length > 1 && !liste.some(y => plCleNumero_(y.numero) === x.cle && plMemeNom_(y.nom, x.nom))) b.doubles.push(x.numero + ' ' + x.nom);
      return;
    }
    // déjà dans LISTES sous ce nom, sans N° (ou avec un N° que l'appli ne connaît pas) : pas ajouté une deuxième fois, mais dit
    if (orphelins.some(o => (o.numero ? plNorm_(o.nom) === plNorm_(x.nom) : plMemeNom_(plDecoupeChantier_(o.nom, '').nom, x.nom)))) { b.sansLien.push(x.numero + ' ' + x.nom); return; }
    vus[x.cle] = 1;
    // planning 1.6 : le conducteur du chantier (colonne D de l'appli), pour l'onglet PRÉVISION ATELIER
    liste.push({ numero: x.numero, nom: x.nom, court: x.court, conducteur: x.conducteur });
  });
  const cle = c => { const n = parseFloat(c.numero.replace(',', '.')); return isNaN(n) ? Infinity : n; };
  return liste.sort((a, b) => { const x = cle(a), y = cle(b); return (x === y ? 0 : x - y) || a.numero.localeCompare(b.numero); });
}

// ── L'onglet LISTES : lignes et colonnes fixes ──
//   A, B, C : les chantiers (N°, nom, nom court pour l'affiche) — A et B recopiés chaque nuit depuis l'appli, C tapé à la main
//   D       : la liste de saisie (« N° NOM » puis les autres cas), refaite par le programme
//   F, G    : les véhicules et leur couleur (code « #RRGGBB », pastel)
//   I       : les autres cas ; K : les tâches de l'atelier (Huisseries, Préparation…), proposées dans les cases de l'atelier
//   M, N    : M1 « Liste des chantiers », N1 = son état (« à jour du … ») ; M2 « Mettre à jour maintenant », N2 = case à cocher
const PL_L = { lig1: 2, colNumero: 1, colNom: 2, colCourt: 3, colChoix: 4, colVehicule: 6, colCouleur: 7, colCas: 9, colTache: 11,
  colLibelle: 13, colEtat: 14, nbCol: 14, max: 600,
  colConducteur: 16 };      // planning 1.6 : colonne P, écrite À PART par le programme de publication (elle n'est pas dans nbCol)
const PL_L_TITRES = ['N°', 'Chantier', 'Nom court (affiche)', 'Liste de saisie (ne pas modifier)', '', 'Véhicule', 'Couleur (#RRGGBB)', '',
  'Autres cas', '', 'Tâches de l’atelier', '', 'Liste des chantiers', 'jamais mise à jour'];
// L'onglet SALARIÉS : A nom (prénom + initiale), B équipe (Pose / Atelier), C véhicule habituel, D compte de l'appli (verrouillée)
const PL_SAL_TITRES = ['Nom (prénom et initiale)', 'Équipe (Pose ou Atelier)', 'Véhicule habituel', 'Compte de l’appli (réservé à Franck)'];
// (planning 1.10) SALARIÉS, colonnes E à G : l'initiale et la couleur FIXES de chaque gars de l'atelier, et son renfort (écrit par le
// menu « Renfort à l'atelier… »). Posées par « Vérifier l'atelier », seulement sur trois colonnes vides. reperes : le début de chaque titre.
const PL_SAL_A = { colCode: 5, colCouleur: 6, colRenfort: 7, titres: ['Initiales à l’atelier', 'Couleur à l’atelier (1 à 8)', 'Renfort à l’atelier (écrit par le menu)'],
  reperes: ['initiales', 'couleur', 'renfort'] };
const PL_COULEUR_DEFAUT = '#FFFFFF', PL_COULEUR_SECTION = '#1A4A8A', PL_COULEUR_ENTETE = '#E8EEF7', PL_ROUGE = '#CC0000';
// Planning 1.4 — deux gris qui se distinguent d'un coup d'œil, à l'écran et imprimés : GRIS CLAIR, le jour où le gars prend un
// véhicule qui n'est le véhicule de la semaine de personne ; GRIS FONCÉ (texte blanc), le jour où il n'est pas là (absence).
const PL_COULEUR_CHANGEMENT = '#D9D9D9', PL_COULEUR_ABSENCE = '#666666', PL_TEXTE_ABSENCE = '#FFFFFF';

// La liste de saisie (colonne D de LISTES) : tous les « N° NOM », puis les autres cas
// (1.21 : et les chantiers de même N° : ils se choisissent dans la liste, mais leur N° seul ne complète rien)
function plChoix_(index) { return index.libelles.concat(index.doubles || []).concat(index.cas); }
function plCouleurVehicule_(nom, vehicules) {
  const n = plNorm_(nom), v = (vehicules || []).filter(x => plNorm_(x.nom) === n)[0];
  return v && /^#[0-9a-fA-F]{6}$/.test(plTexte_(v.couleur)) ? plTexte_(v.couleur).toUpperCase() : PL_COULEUR_DEFAUT;
}
// Couleurs d'un onglet de semaine, pour ses lignes à partir de la ligne 4 et ses 7 colonnes visibles : { fonds: [[…7]], textes: [[…7]] }.
// Décision de Franck du 08/12/2026 : la couleur est celle de l'ÉQUIPE (le véhicule), jamais celle du chantier.
//   - toute la ligne d'un gars de la pose (véhicule, nom, les cinq jours) ET sa ligne « véhicule du jour » prennent la couleur
//     de son véhicule de la semaine : deux gars du même véhicule ont la même couleur ;
//   - planning 1.3 (demande de Franck du 09/12/2026, remplace « la case véhicule du jour remplie est grisée ») : le jour où
//     « véhicule du jour » porte un AUTRE véhicule que celui de la semaine, la case de ce jour ET la case « véhicule du jour »
//     du dessous prennent la couleur de CE véhicule s'il est le véhicule de la semaine d'un gars de la semaine (on voit avec
//     qui il monte) ; s'il n'est le véhicule de la semaine de personne (camion pris ponctuellement), elles sont gris clair ;
//   - planning 1.4 : une case qui ne contient que des absences (Absent, Congés, RTT, Récupération, École, Formation, Férié) est
//     gris foncé, texte blanc, à la pose comme à l'atelier, quelle que soit la couleur du véhicule (voir plToutAbsence_) ;
//   - une case qui contient un mot à éviter est écrite en rouge.
function plStyles_(valeurs, vehicules, index) {
  const v = valeurs || [], fonds = [], textes = [];
  const marqueDe = l => plTexte_((v[l - 1] || [])[PL_S.colMarque - 1]);
  const deLaSemaine = [];                              // les véhicules de la semaine de tous les gars de la pose
  for (let l = PL_S.lig1; l <= v.length; l++) if (marqueDe(l) === PL_M.pose) { const x = plNorm_((v[l - 1] || [])[PL_S.colVehicule - 1]); if (x) deLaSemaine.push(x); }
  let couleurGars = PL_COULEUR_DEFAUT;                 // la couleur du dernier gars de la pose lu (pour sa ligne « véhicule du jour »)
  let joursGars = [];                                  // … et, pour chacun de ses cinq jours, la couleur du véhicule du jour ('' : pas de changement)
  for (let l = PL_S.lig1; l <= v.length; l++) {
    const r = v[l - 1] || [], marque = marqueDe(l);
    const fond = [], texte = [];
    for (let c = 1; c <= 7; c++) { fond.push(PL_COULEUR_DEFAUT); texte.push('#000000'); }
    if (marque === PL_M.pose) {
      couleurGars = plCouleurVehicule_(r[PL_S.colVehicule - 1], vehicules);
      const dessous = marqueDe(l + 1) === PL_M.vehicule ? v[l] || [] : [];
      joursGars = PL_JOURS.map((x, j) => { const duJour = plTexte_(dessous[PL_S.colJour1 - 1 + j]); return duJour && plNorm_(duJour) !== plNorm_(r[PL_S.colVehicule - 1]) ? plCouleurJour_(duJour, deLaSemaine, vehicules) : ''; });
      for (let c = 0; c < 7; c++) fond[c] = couleurGars;
      for (let j = 0; j < 5; j++) {
        if (joursGars[j]) fond[2 + j] = joursGars[j];
        if (plToutAbsence_(r[PL_S.colJour1 - 1 + j])) { fond[2 + j] = PL_COULEUR_ABSENCE; texte[2 + j] = PL_TEXTE_ABSENCE; }
        else if (plMotAEviter_(r[PL_S.colJour1 - 1 + j], index)) texte[2 + j] = PL_ROUGE;
      }
    } else if (marque === PL_M.vehicule) {
      for (let c = 0; c < 7; c++) { fond[c] = couleurGars; texte[c] = '#555555'; }
      for (let j = 0; j < 5; j++) if (joursGars[j]) { fond[2 + j] = joursGars[j]; texte[2 + j] = '#000000'; }
      joursGars = [];
    } else {
      couleurGars = PL_COULEUR_DEFAUT; joursGars = [];
      if (marque === PL_M.titre) { for (let c = 0; c < 7; c++) { fond[c] = PL_COULEUR_SECTION; texte[c] = '#FFFFFF'; } }
      else if (marque === PL_M.atelier) {
        for (let j = 0; j < 5; j++) {
          if (plToutAbsence_(r[PL_S.colJour1 - 1 + j])) { fond[2 + j] = PL_COULEUR_ABSENCE; texte[2 + j] = PL_TEXTE_ABSENCE; }
          else if (plMotAEviter_(r[PL_S.colJour1 - 1 + j], index)) texte[2 + j] = PL_ROUGE;
        }
      }
    }
    fonds.push(fond); textes.push(texte);
  }
  return { fonds: fonds, textes: textes };
}
// La couleur de la case d'un jour où un gars change de véhicule : celle de ce véhicule s'il est le véhicule de la semaine d'un
// gars de la semaine (deLaSemaine : leurs noms, sans majuscules ni accents) ; sinon gris clair (camion pris ponctuellement)
function plCouleurJour_(vehiculeDuJour, deLaSemaine, vehicules) {
  return (deLaSemaine || []).indexOf(plNorm_(vehiculeDuJour)) > -1 ? plCouleurVehicule_(vehiculeDuJour, vehicules) : PL_COULEUR_CHANGEMENT;
}
// Les morceaux d'un texte de case à écrire autrement que le reste : [{ debut, fin, taille, gras }] (positions dans le texte).
//   - le NUMÉRO du chantier est écrit plus petit que son nom (demande de Franck du 08/12/2026) : petit = sa taille ;
//   - tachesEnGras (atelier, dans le planning) : la ligne d'une tâche est en gras — de la liste ou hors liste, même présentation
//     (planning 1.3, voir plAtelierDetail_) ; les chantiers, les « autres cas » et les textes libres ne le sont pas.
// Le texte est lu ligne par ligne, et morceau par morceau sur l'affiche (séparés par « / »).
//   - dans le planning, seul le PREMIER MOT de la ligne peut être un numéro (« Livraison 12 portes » : le 12 n'est pas un chantier) ;
//   - partout (vrai, sur l'affiche) : le premier numéro connu du morceau (« Huisseries 405 Upad », « [Pla.] 901 Tilleuls »).
function plRuns_(texte, index, petit, tachesEnGras, partout) {
  const t = texte === null || texte === undefined ? '' : String(texte), runs = [];
  const sortes = tachesEnGras ? plAtelierDetail_(t, index).sortes : null;
  let rang = 0;
  const voir = (morceau, position) => {
    const sorte = sortes && plTexte_(morceau) ? sortes[rang++] : '';
    let numero = null;
    if (partout) { const mots = /\S+/g; let m = null; while (!numero && (m = mots.exec(morceau))) if (plChantier_(m[0], index)) numero = { index: m.index, mot: m[0] }; }
    else { const m = /^(\s*(?:(?:¼|½|¾|1\/4|1\/2|2\/4|3\/4)\s+|[¼½¾])?)(\S+)/.exec(morceau); if (m && plChantier_(m[2], index)) numero = { index: m[1].length, mot: m[2] }; }
    if (numero) runs.push({ debut: position + numero.index, fin: position + numero.index + numero.mot.length, taille: petit, gras: false });
    else if (sorte === 'tache') runs.push({ debut: position, fin: position + morceau.length, gras: true });
  };
  const coupe = sortes ? /\n/g : /\n| \/ /g;             // dans une case de l'atelier, une ligne est un tout (« SAV / divers »)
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
// Le texte d'une case en HTML : les sauts de ligne gardés, le numéro du chantier dans <span class="n"> (petit et maigre).
// Planning 1.4 — pied (vrai) : la dernière ligne est le véhicule du jour, dans <div class="p"> (petit, maigre, en bas), à la
// même taille dans toutes les cases : c'est le reste de la case qui porte sa taille à elle (rapport, en « em »).
// (planning 1.35) le plateau, dans l'affiche imprimée : en gras rouge (colonne du véhicule, et véhicule du jour en bas de la case)
const PL_STYLE_PLATEAU = ' style="color:#CC0000;font-weight:bold"';
function plHtmlCase_(texte, index, pied, rapport) {
  const tout = texte === null || texte === undefined ? '' : String(texte), brut = x => plHtml_(x).replace(/\n/g, '<br>');
  const coupe = pied ? tout.lastIndexOf('\n') : -1;
  if (coupe >= 0) {
    const corps = plHtmlCase_(tout.slice(0, coupe), index);
    return (rapport && rapport !== 1 ? '<div style="font-size:' + rapport + 'em">' + corps + '</div>' : corps) + '<div class="p"' + (plEstPlateau_(tout.slice(coupe + 1)) ? PL_STYLE_PLATEAU : '') + '>' + plHtml_(tout.slice(coupe + 1)) + '</div>';
  }
  const t = tout;
  let html = '', pos = 0;
  plRuns_(t, index, 1, false, true).sort((x, y) => x.debut - y.debut).forEach(x => {
    if (x.debut < pos) return;
    html += brut(t.slice(pos, x.debut)) + '<span class="n">' + brut(t.slice(x.debut, x.fin)) + '</span>';
    pos = x.fin;
  });
  return html + brut(t.slice(pos));
}
// Le tableau de l'affiche en HTML, aux mesures d'une A3 en paysage (en millimètres) : mêmes lignes, mêmes couleurs et même
// taille de texte que l'onglet « AFFICHE A3 ». Les hauteurs font ensemble 277 mm : une feuille, moins 4 mm pour les traits.
// Planning 1.3 : chaque case d'un gars porte SA taille de texte (en « em », par rapport à la taille de base) et est centrée.
function plHtmlAffiche_(a, vehicules, index) {
  const m = plMesuresAffiche_(a), mm = x => (Math.round(x * 100) / 100) + 'mm', reduit = 277 / m.hauteursMm.reduce((s, x) => s + x, 0);
  const lignes = ['<tr style="height:' + mm(m.hauteursMm[0] * reduit) + '"><td colspan="7" class="t">' + plHtml_(a.titre) + '</td></tr>'];
  a.lignes.forEach((l, i) => {
    const sorte = a.sortes[i], gars = sorte === 'pose' || sorte === 'atelier';
    const fond = sorte === 'pose' ? plCouleurVehicule_(l[0], vehicules) : '';
    const cases = sorte === 'section' ? '<td colspan="7">' + plHtml_(l[0]) + '</td>'
      : l.map((t, c) => {
        const jour = gars && c >= 2, rapport = jour ? Math.round(m.tailles[i][c] / m.taille * 100) / 100 : 1;
        const autre = sorte === 'pose' && jour ? ((a.duJour || [])[i] || [])[c - 2] : '', styles = [];
        const absent = jour && ((a.absences || [])[i] || [])[c - 2], pied = jour && !!((a.pieds || [])[i] || [])[c - 2] && String(t).indexOf('\n') > -1;
        if (rapport !== 1 && !pied) styles.push('font-size:' + rapport + 'em');
        if (absent) styles.push('background:' + PL_COULEUR_ABSENCE, 'color:' + PL_TEXTE_ABSENCE);          // il n'est pas là : gris foncé
        else if (autre) styles.push('background:' + plCouleurJour_(autre, a.deLaSemaine, vehicules));   // le jour où il change de véhicule
        const attributs = gars && c === 0 ? ' class="v"' + (sorte === 'pose' && plEstPlateau_(t) ? PL_STYLE_PLATEAU : '') : (jour ? ' class="j"' + (styles.length ? ' style="' + styles.join(';') + '"' : '') : '');
        return '<td' + attributs + '>' + (jour ? plHtmlCase_(t, index, pied, rapport) : plHtml_(t)) + '</td>';
      }).join('');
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
  + '#affiche td.v{font-weight:normal;font-size:70%}#affiche td.j{text-align:center}#affiche .n{font-size:70%;font-weight:normal;white-space:nowrap}#affiche .p{font-size:65%;font-weight:normal;line-height:1.2}'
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
// « comparer » (planning 1.9) : le résultat du menu « Comparer prévu / réalisé » (planning/Comparer.gs) ; son nom est ici pour que le
// rangement des onglets le connaisse aussi dans le programme de publication
const SR_ONGLETS = { series: 'SÉRIES', faites: 'SÉRIES FAITES', anciennes: 'ANCIENNES SÉRIES', reglages: 'RÉGLAGES ATELIER', comparer: 'PRÉVU-RÉALISÉ' };
// Les colonnes de SÉRIES. Les mêmes numéros sont écrits dans le serveur de l'appli (apps-script/Series.gs) : un test les compare.
// PLANNING 1.9 (demande de Franck du 10/12/2026) — SÉRIES EST UN ONGLET DE SUIVI : le chef d'atelier n'y remplit que les colonnes
// sur fond BLANC (SR_BLANCHES) ; les autres, grisées, sont écrites par l'appli ou par ce programme (le délai et les heures se
// changent dans PRÉVISION ATELIER). Les titres gardent leur DÉBUT : le serveur de l'appli reconnaît l'onglet à « Chantier »,
// « État », « Faite le », « Réf. », « Semaines prévues » (apps-script/Series.gs, SER_C_REPERES). « Matériaux » ne sert plus : la
// colonne reste à sa place (les numéros de colonnes sont partagés avec le serveur), elle est seulement cachée.
const SR_ECRIT = ' (écrit par le programme)';
const SR_TITRES = ['N°' + SR_ECRIT, 'Chantier' + SR_ECRIT, 'Type' + SR_ECRIT, 'Semaine souhaitée (écrit par le programme : se change dans PRÉVISION ATELIER)', 'État' + SR_ECRIT,
  'Prévu' + SR_ECRIT, 'Opérateur', 'Temps réalisé (heures)', 'Matériaux (ne sert plus)',
  'Portes commandées', 'Vitrage commandé', 'PDF' + SR_ECRIT, 'Demandée par' + SR_ECRIT, 'Validée par' + SR_ECRIT, 'Faite le', 'Remarque', 'Réf. (ne pas modifier)', 'Semaines prévues (ne pas modifier)'];
// Les titres posés jusqu'au planning 1.8 : un onglet déjà installé est remis aux nouveaux titres, case par case, seulement là où
// le titre est encore celui-là (un titre changé à la main n'est jamais remplacé).
const SR_TITRES_AVANT = ['N°', 'Chantier', 'Type', 'Semaine souhaitée', 'État', 'Prévu (écrit par le programme)', 'Opérateur', 'Temps', 'Matériaux (montant)',
  'Commande portes', 'Commande vitrage', 'PDF', 'Demandée par', 'Validée par', 'Faite le', 'Remarque', 'Réf. (ne pas modifier)', 'Semaines prévues (ne pas modifier)'];
const SR_BLANCHES = [7, 8, 10, 11, 15, 16, 29, 30];      // opérateur, temps réalisé, les deux cases de commande, « Faite le », remarque, les deux types à commander
// PLANNING 1.9 — QUATRE COLONNES DE PLUS, tout à droite (posées par « Installer les séries d'atelier » et « Vérifier l'atelier ») :
// le rappel des commandes de la série (écrit par le programme : il était dans les deux cases de commande, devenues des cases à
// cocher) et le type de portes / de vitrage à commander (choisi dans l'onglet À COMMANDER). Lues seulement si elles portent
// leurs titres : une autre colonne à cette place n'est jamais prise pour elles.
const SR_X = { suiviPortes: 27, suiviVitrage: 28, typePortes: 29, typeVitrage: 30, nb: 30 };
const SR_X_TITRES = ['Suivi commande portes (écrit par le programme)', 'Suivi commande vitrage (écrit par le programme)', 'Type de portes à commander', 'Type de vitrage à commander'];
// (planning 1.15, demande de Franck du 15/12/2026) AE : LA QUANTITÉ TAPÉE dans « Qté ✎ » de PRÉVISION ATELIER (un nombre seul). Elle
// REMPLACE à l'écran la quantité lue dans « Quantités » (la fiche de fab), sans l'effacer : la vider remet celle de la fiche. Elle ne
// sert à AUCUN calcul (sans épaisseur, pas d'heures) : les heures restent celles de la fiche ou celles tapées dans « Heures ✎ ».
// Lue seulement si elle porte son titre ; posée par « Vérifier l'atelier », juste à droite des quatre colonnes du suivi.
// (planning 1.16, réponse de Franck du 15/12/2026) AF : LES HEURES TAPÉES dans « Heures ✎ », de la même façon : elles COMPTENT (elles
// l'emportent sur la fiche et sur le calcul), sans rien effacer ; vidées, les heures de la fiche (ou le calcul) reviennent.
const SR_Q = { qte: 31, heures: 32, cdt: 33, nb: 33 };      // (planning 1.18) AG : le conducteur tapé dans « Cdt ✎ »
const SR_Q_TITRE = 'Quantité (tapée dans le planning)';
const SR_Q_TITRE_HEURES = 'Heures (tapées dans le planning)';
const SR_Q_TITRE_CDT = 'Conducteur (tapé dans le planning)';
const SR_Q_TITRES = [SR_Q_TITRE, SR_Q_TITRE_HEURES, SR_Q_TITRE_CDT];
// (planning 1.31) AH : la colonne technique du rangement de SÉRIES (comme « Ordre » dans COMMANDES). L'appli n'y lit et n'y écrit rien.
const SR_O = { ordre: 34 };
const SR_ORDRE_TITRE = 'Ordre (ne pas modifier)';
// (planning 1.32) LA SUITE D'UNE SÉRIE FAITE : colonne AI de SÉRIES, et la ligne 12 des réglages (colonnes M et N de RÉGLAGES ATELIER)
const SR_U = { suite: 35 };
const SR_SUITE_TITRE = 'Suite (demandée une fois)';
const SR_SUITE_MOTS = { aDemander: 'à demander', serie: 'série prévue', commande: 'commande', rien: 'rien' };
const SR_SUITE_REGLAGE = { lig: 12, col: 13, debut: 'Suite d’une série faite', titre: 'Suite d’une série faite : type → type suivant (plusieurs : séparés par ;)', defaut: 'Gaines techniques → Vantaux GT' };
const SR_FOND_PROGRAMME = '#EFEFEF';
const SR_PROTECTION_SUIVI = 'Séries : colonne écrite par le programme ou par l’appli (rien à y taper)';
const SR_C = { numero: 1, chantier: 2, type: 3, semaine: 4, etat: 5, prevu: 6, operateur: 7, temps: 8, materiaux: 9, cdePortes: 10, cdeVitrage: 11,
  pdf: 12, demandee: 13, validee: 14, faiteLe: 15, remarque: 16, ref: 17, semaines: 18, nb: 18 };
// Lot 17 — la prévision de charge : sept colonnes de plus (la septième, « Reste à placer », depuis le lot 19), À LA FIN (les 18 premières sont partagées avec le serveur de l'appli).
// L'appli n'écrit que les deux premières (heures de la fiche, quantités) ; les quatre dernières sont écrites par le programme.
// (planning 1.7) 26 = « Précision » : le bâtiment, l'étage, la zone de la fiche de fab, écrit par l'appli à la création de la ligne,
// corrigeable à la main ; montré dans « Désignation » de PRÉVISION ATELIER pour distinguer les séries d'un même chantier.
const SR_P = { heuresFiche: 19, quantites: 20, calcul: 21, heures: 22, jours: 23, places: 24, reste: 25, precision: 26, nb: 26 };
const SR_P_TITRES = ['Heures prévues (fiche de fab)', 'Quantités par Pd, vitrages et oculus (forfait) : « 8x90 + 4x68 + 6v + 2o »', 'Calcul des heures (fiche ou forfait ; vide : automatique)',
  'Heures (prévision, écrit par le programme)', 'Jours (prévision, écrit par le programme)', 'Jours placés (écrit par le programme)',
  'Reste à placer, en jours (écrit par le programme)', 'Précision (bâtiment, étage, zone)'];
const SR_ETATS = { aValider: 'à valider', aPlanifier: 'à planifier', planifiee: 'planifiée', enCours: 'en cours', faite: 'faite', annulee: 'annulée' };
const SR_MASQUER_JOURS = 7;       // une série faite depuis 7 jours : sa ligne est masquée (elle se lit dans SÉRIES FAITES)
const SR_LIGNES_MAX = 5000;       // lignes lues dans SÉRIES, au plus
// RÉGLAGES ATELIER : B2 = l'environnement ; B3 = le lien « Nouvelle série » ; ligne 6 : A, B, C = LE préfixe des séries (« B »),
// son libellé et le dernier numéro donné (écrit par l'appli) ; à partir de la ligne 6 : E et G = les types (type, abréviation pour
// le planning). La colonne F reste vide : elle portait un préfixe par type, il n'y en a plus.
const SR_R = { ligEnv: 2, ligLien: 3, ligServeur: 4, colValeur: 2, ligTitres: 5, lig1: 6, max: 60, colPrefixe: 1, colLibelle: 2, colDernier: 3, colType: 5, colOrdre: 6, colAbrev: 7, colTitre: 10, nbCol: 7, nbLu: 10 };
// (planning 1.11) Colonne F : l'ORDRE du type dans PRÉVISION ATELIER (un nombre ; vide = l'ordre de la liste). Colonne J : le TITRE
// écrit dans la case d'un gars au-dessus des séries de ce type (« Huisseries », « Préparation »…). Vide : srTitreDefaut_.
// (planning 1.11) une série tapée dans PRÉVISION ATELIER attend son numéro : étiquette « ⏳a3f9 » à la place du numéro, référence « PLN-… »
const SR_ATTENTE = '⏳', SR_REF_PLANNING = 'PLN-';
const SR_SERVEUR_MIN = [11, 12];         // la version du serveur de l'appli qui sait lire « Faite le » en 9e colonne
const SR_ESSAI_ONGLET = 'ESSAI (à supprimer)';
const SR_TITRE_DEFAUT = 'Préparation';
const SR_TITRES_PROPRES = ['Huisseries', 'Gaines techniques', 'Vantaux GT'];      // ces types gardent leur nom pour titre
const SR_R_TITRES = { ordre: 'Ordre dans la prévision (1, 2, 3…)', titre: 'Titre écrit dans la semaine' };
const SR_PREFIXE = 'B';           // la seule lettre des numéros de série
// Les types proposés à Franck (08/12/2026), avec leur abréviation pour le planning : il les change lui-même dans RÉGLAGES ATELIER.
const SR_TYPES_DEFAUT = [['Huisseries', 'Huiss.'], ['Mobilier', 'Mob.'], ['Portes intérieures / blocs-portes', 'Portes'],
  ['Portes vitrées', 'P. vitr.'], ['Châssis vitrés', 'Châssis'], ['Gaines techniques', 'Gaines'], ['Ébrasements', 'Ébras.'],
  ['Plinthes', 'Plinthes'], ['Étagères', 'Étag.'], ['Aménagement de placard', 'Placard'], ['Socles', 'Socles'],
  ['Habillages / tablettes', 'Habill.'], ['Trappes', 'Trappes'], ['Menuiseries extérieures', 'Men. ext.'], ['Divers atelier', 'Divers']];
// JUSQU'À LA VERSION 1.5 (planning 1.6 : ces zones sont RETIRÉES par pagNettoyerSemaine_, tout est dans l'onglet PRÉVISION ATELIER).
// Dans un onglet de semaine : J1 = titre, J2:O2 = en-têtes, J3 et N3 = les deux formules « À planifier » (4 colonnes + heures et jours) ;
// Q1, Q2:V2, Q3 = « Séries de la semaine » (6 colonnes) ; W et X = les deux cases de commande (lot 16 C) ; Z à AD = la charge de
// l'atelier (lot 17, écrite par le programme). Les colonnes I, P et Y restent vides. Les lignes 1 à 3 ne sont jamais supprimées.
const SR_S = { colAPlanifier: 10, nbAPlanifier: 6, colSemaine: 17, nbSemaine: 6, colCharge: 26, nbCharge: 5, ligTitre: 1, ligEntetes: 2, ligFormule: 3, lignesMiseEnForme: 300 };
const SR_ADRESSES = { PRODUCTION: 'https://chantiersloue.github.io/chantier-pro/', TEST: 'https://loue-essai.github.io/chantier-pro/' };
const SR_GRIS = '#9E9E9E', SR_FOND_ALERTE = '#F8D7DA';

// ══════════════════════════════════════════════════════════
// LES RÈGLES (aucun service de Google)
// ══════════════════════════════════════════════════════════
// Les types (lignes [type, abréviation, ordre, titre]) : un type écrit deux fois ne compte qu'une fois
function srTypes_(lignes) {
  const vus = {}, liste = [];
  (lignes || []).forEach(l => {
    const type = plTexte_(l[0]);
    if (!type || vus[plNorm_(type)]) return;
    vus[plNorm_(type)] = true;
    const ordre = /^\d{1,4}([.,]\d+)?$/.test(plTexte_(l[2])) ? Number(plTexte_(l[2]).replace(',', '.')) : null;
    liste.push({ type: type, abrev: plTexte_(l[1]), ordre: ordre, titre: plTexte_(l[3]), rang: liste.length });
  });
  return liste;
}
// (planning 1.11) LE TITRE écrit dans la case d'un gars au-dessus d'une série de ce type : celui de RÉGLAGES ATELIER (colonne J) ;
// sinon le type lui-même pour Huisseries, Gaines techniques et Vantaux GT, et « Préparation » pour tous les autres.
function srTitreDefaut_(type) {
  const propre = SR_TITRES_PROPRES.filter(x => plNorm_(x) === plNorm_(type))[0];
  return propre || SR_TITRE_DEFAUT;
}
function srTitre_(type, types) {
  const t = (types || []).filter(x => plNorm_(x.type) === plNorm_(type))[0];
  return t && t.titre ? t.titre : srTitreDefaut_(type);
}
// Tous les titres que le programme peut écrire (sans doublon) : ceux des types, et les titres par défaut
function srTitres_(types) {
  const vus = {}, liste = [];
  (types || []).map(x => srTitre_(x.type, types)).concat(SR_TITRES_PROPRES).concat([SR_TITRE_DEFAUT]).forEach(x => { if (x && !vus[plNorm_(x)]) { vus[plNorm_(x)] = true; liste.push(x); } });
  return liste;
}
// Le rang d'un type dans PRÉVISION ATELIER : son ordre (colonne F) s'il est écrit, sinon sa place dans la liste, après les types
// qui ont un ordre ; un type qui n'est pas dans la liste : tout en bas.
function srRangType_(type, types) {
  const t = (types || []).filter(x => plNorm_(x.type) === plNorm_(type))[0];
  if (!t) return 20000;
  return t.ordre !== null && t.ordre !== undefined ? t.ordre : 10000 + (t.rang || 0);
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
// (planning 1.12) L'ÉTIQUETTE D'UNE SÉRIE TAPÉE DANS LE PLANNING : « ⏳ » et quatre caractères (0-9, a-f), par exemple « ⏳a3f9 ». Elle
// vient TOUJOURS de la référence de la ligne (« PLN-a3f9… ») : elle se retrouve donc même quand la case « N° » a reçu le numéro, ou
// a été retouchée à la main. Elle sert de numéro provisoire : une série peut être placée avant d'avoir son numéro.
const SR_ETIQUETTE_RE = new RegExp('^' + SR_ATTENTE + '[0-9a-f]{4}$'), SR_ETIQUETTE_TETE_RE = new RegExp('^' + SR_ATTENTE + '[0-9a-f]{4}(?![0-9A-Za-zÀ-ÿ])');
function srLireAttente_(texte) { const t = plTexte_(texte); return SR_ETIQUETTE_RE.test(t) ? t : ''; }
// (planning 1.17, demande de Franck du 15/12/2026) UNE SÉRIE PRÉVUE : notée dans le planning SANS demander de numéro. Sa case « N° »
// porte « prévue a3f9 » (au lieu de « ⏳a3f9 ») : le serveur de l'appli ne numérote que les « ⏳ », il ne la touche donc jamais. Son
// étiquette reste celle de sa référence (« ⏳a3f9 ») : ses jours placés sont gardés sous cette étiquette, comme ceux d'une « ⏳ », et ne
// bougent pas quand elle est lancée (« ok » : sa case « N° » devient « ⏳a3f9 », puis le serveur lui donne son numéro).
const SR_PREVUE = 'prévue', SR_PREVUE_RE = /^pr[ée]vue\s+([0-9a-f]{4})$/i;
function srEstPrevue_(texte) { return SR_PREVUE_RE.test(plTexte_(texte)); }
function srTextePrevue_(etiquette) { return SR_PREVUE + ' ' + plTexte_(etiquette).slice(SR_ATTENTE.length); }
// L'étiquette que montre une case « N° » (de SÉRIES ou de la grille) : « ⏳a3f9 » → « ⏳a3f9 » ; « prévue a3f9 » → « ⏳a3f9 » ; sinon ''
function srEtiquetteDeNumero_(texte) {
  const t = plTexte_(texte), m = SR_PREVUE_RE.exec(t);
  return m ? srLireAttente_(SR_ATTENTE + m[1].toLowerCase()) : srLireAttente_(t);
}
// (planning 1.13) Sa ligne dans une case de semaine, tant qu'elle attend son numéro : « ⏳a3f9 LES LILAS — Bât. A »
function srTexteAttente_(serie) {
  const d = plTexte_(serie.precision).replace(/\s+/g, ' ');
  return (plTexte_(serie.numero) + ' ' + plTexte_(serie.chantier).replace(/\s+/g, ' ').slice(0, 30) + (d ? ' — ' + d.slice(0, 40) : '')).trim();
}
function srEtiquetteDeRef_(ref) {
  const t = plTexte_(ref);
  if (t.indexOf(SR_REF_PLANNING) !== 0) return '';
  return srLireAttente_(SR_ATTENTE + t.slice(SR_REF_PLANNING.length).replace(/-/g, '').slice(0, 4).toLowerCase());
}
// Les étiquettes du registre : { '⏳a3f9': { numero, attente, ouverte, ligne } }.
//   numero  = le numéro de la série si elle l'a reçu (« B0015 »), sinon l'étiquette elle-même ;
//   attente = vrai tant que le numéro n'est pas arrivé ; ouverte = ni faite, ni annulée.
// La même référence sur deux lignes (une ligne recopiée à la main) : la ligne OUVERTE l'emporte, puis la ligne NUMÉROTÉE, puis la
// première (relecture du 12/12 : un original annulé ne doit pas emporter les jours de sa copie qui attend encore).
// x.doubles : le nombre de lignes qui portent cette référence (plus d'une : « Vérifier l'atelier » le dit).
function srEtiquettes_(lignes) {
  const o = {}, fermes = [plNorm_(SR_ETATS.faite), plNorm_(SR_ETATS.annulee)];
  (lignes || []).forEach((r, i) => {
    const etq = srEtiquetteDeRef_(r[SR_C.ref - 1]);
    if (!etq) return;
    const lu = srLireNumero_(r[SR_C.numero - 1]), numerotee = !!lu && !lu.reste;
    const prevue = !numerotee && srEstPrevue_(r[SR_C.numero - 1]);      // (planning 1.17) une série prévue : lue comme une « ⏳ »
    if (!numerotee && !prevue && plTexte_(r[SR_C.numero - 1]).indexOf(SR_ATTENTE) !== 0) return;      // ni numéro, ni étiquette : la ligne n'est pas lue
    const x = { numero: numerotee ? lu.numero : etq, attente: !numerotee, prevue: prevue, ouverte: fermes.indexOf(plNorm_(r[SR_C.etat - 1])) < 0, ligne: i + 2, doubles: 1 };
    const rang = y => (y.ouverte ? 2 : 0) + (y.attente ? 0 : 1);
    if (!o[etq]) o[etq] = x;
    else { x.doubles = o[etq].doubles + 1; if (rang(x) > rang(o[etq])) o[etq] = x; else o[etq].doubles = x.doubles; }
  });
  return o;
}
// La série du registre écrite en tête d'une ligne de tâche, ou null. registre = { 'B0012': { numero, chantier, type } }
// (planning 1.12) … ou désignée par son étiquette « ⏳a3f9 » (un placement gardé avant le numéro) : la fiche rendue porte le numéro
// de la série s'il est arrivé, sinon l'étiquette.
function srSerieDe_(ligne, registre) {
  const lu = srLireNumero_(ligne);
  if (lu) return registre && registre[lu.numero] ? registre[lu.numero] : null;
  const m = registre ? SR_ETIQUETTE_TETE_RE.exec(plTexte_(ligne)) : null;
  return m && registre[m[0]] ? registre[m[0]] : null;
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
//   PLANNING 1.9 : « Faite le » REMPLI (une date) sur une série ouverte → elle passe « faite » : c'est le geste du chef d'atelier.
function srCalculer_(lignes, placements, aujourdhui, premiereSemaine, sansFaiteLe) {
  const ecritures = [], remarques = [], masquer = [], vus = {};
  const limite = plDecaler_(aujourdhui, -SR_MASQUER_JOURS);
  (lignes || []).forEach((r, i) => {
    const ligne = i + 2, cel = c => r[c - 1];
    const ecrire = (col, valeur) => { if (plTexte_(cel(col)) !== plTexte_(valeur)) ecritures.push({ ligne: ligne, col: col, valeur: valeur }); };
    const etat = plNorm_(cel(SR_C.etat)), est = e => etat === plNorm_(e);
    const lu = srLireNumero_(cel(SR_C.numero));
    if (!r.some(x => plTexte_(x) !== '')) return;
    if (!lu || lu.reste) {
      // (planning 1.11) une série tapée dans PRÉVISION ATELIER, qui attend son numéro : ce n'est pas une faute
      if ((plTexte_(cel(SR_C.numero)).indexOf(SR_ATTENTE) === 0 || srEstPrevue_(cel(SR_C.numero))) && plTexte_(cel(SR_C.ref)).indexOf(SR_REF_PLANNING) === 0) return;      // (1.17 : ou prévue)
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
    // planning 1.9 : la date « Faite le » fait foi. Un texte qui n'est pas une date ne ferme rien : il est signalé.
    const faiteLe = srIso_(cel(SR_C.faiteLe));
    // sansFaiteLe : l'onglet n'a pas encore ses colonnes du planning 1.9 (« Vérifier l'atelier » pas encore lancé) : rien n'est fermé ainsi.
    if (faiteLe && !sansFaiteLe) {
      ecrire(SR_C.etat, SR_ETATS.faite);
      remarques.push('SÉRIES, ' + lu.numero + ' : passée à « faite » parce que « Faite le » est rempli (' + faiteLe.slice(8, 10) + '/' + faiteLe.slice(5, 7) + '/' + faiteLe.slice(0, 4)
        + '). Si elle n’est pas finie, efface cette date.');
      if (faiteLe <= limite) masquer.push(ligne);
      return;
    }
    if (!faiteLe && plTexte_(cel(SR_C.faiteLe))) remarques.push('SÉRIES, ligne ' + ligne + ' (' + lu.numero + ') : « Faite le » n’est pas une date lisible (attendu : 08/12/2026). La série reste ouverte.');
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
// La formule de l'onglet SÉRIES FAITES. Écrite avec « ; » (Sheet en français) ; srgFormule_ la repose avec « , » si le Sheet est
// réglé sur une langue qui le demande. (Jusqu'à la version 1.5, cette fonction donnait aussi les formules des zones à droite
// des semaines ; le paramètre est gardé pour les appels existants.)
function srFormules_(nomOnglet) {
  const s = "'" + SR_ONGLETS.series + "'!", col = n => String.fromCharCode(64 + n), plage = (a, b) => s + col(a) + '2:' + col(b);
  return {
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
  // (planning 1.12) … et les étiquettes des séries tapées dans le planning : celle qui attend son numéro, comme celle qui l'a reçu
  const etq = srEtiquettes_(lignes);
  Object.keys(etq).forEach(e => { if (etq[e].ouverte) o[e] = true; });
  return o;
}
// ══════════════════════════════════════════════════════════
// (planning 1.11) LA PLACE DE « Faite le » DANS SÉRIES : la 15e colonne (jusqu'au planning 1.10), ou la 9e, juste avant les cases
// de commande, échangée avec l'ancienne colonne « Matériaux » (qui ne sert plus, cachée). UNE SEULE FONCTION le sait :
// srDisposer_ lit la ligne des titres et règle SR_C.faiteLe et SR_C.materiaux ; tout le reste du programme passe par SR_C.
// Elle est appelée par toute lecture du registre (srgRegistre_), et en tête des traitements qui n'en font pas.
// ══════════════════════════════════════════════════════════
// (relecture du 11/12/2026) Les colonnes 9 à 15 ne sont sûres que dans deux ordres : l'ancien (« Matériaux » en 9, « Faite le »
// en 15) et le nouveau (l'inverse). Un déplacement arrêté en route (« moitie » : le premier des deux déplacements fait, pas le
// second) décale d'un cran les colonnes 10 à 15 : SR_DISPO.bloque passe à vrai, srgRegistre_ rend null (comme si les séries
// n'étaient pas installées : rien n'est lu ni écrit), et « Vérifier l'atelier » finit le déplacement.
const SR_DISPO = { bloque: false };
const SR_RESTER = 'Laisser « Faite le » en 15e colonne (efface cette case pour la redéplacer)';
function srEtatColonnes_(titres) {
  const cle = i => plNorm_((titres || [])[i - 1]), f = i => cle(i).indexOf('faite le') === 0, m = i => cle(i).indexOf('materiaux') === 0;
  if (f(9) && m(15)) return 'neuve';
  if (f(15) && m(9)) return 'ancienne';
  if ((f(9) && m(10)) || (m(9) && f(10))) return 'moitie';
  // ni l'un ni l'autre : un onglet qui porte ces deux titres ailleurs entre la 9e et la 16e colonne est dans un ordre inconnu
  let aF = false, aM = false;
  for (let i = 9; i <= 16; i++) { if (f(i)) aF = true; if (m(i)) aM = true; }
  return aF && aM ? 'inconnu' : 'autre';
}
function srDisposer_(titres) {
  const etat = srEtatColonnes_(titres), neuve = etat === 'ancienne' ? false : plNorm_((titres || [])[8]).indexOf('faite le') === 0;
  SR_DISPO.bloque = etat === 'moitie' || etat === 'inconnu';
  SR_C.faiteLe = neuve ? 9 : 15; SR_C.materiaux = neuve ? 15 : 9;
  return neuve;
}
// Après un échange : « Faite le » est montrée, « Matériaux » cachée (dit en clair : rien ne garantit que l'état « caché » suive la
// colonne), et l'onglet des séries faites, qui montre les mêmes colonnes, reprend ses titres et le format de la date.
function srgApresEchange_(ss, sh) {
  try { sh.showColumns(SR_C.faiteLe); sh.hideColumns(SR_C.materiaux); } catch (err) { console.error('séries, colonnes cachées :', err && err.message); }
  try {
    const fa = ss.getSheetByName(SR_ONGLETS.faites);
    if (fa) {
      fa.getRange(1, 1, 1, SR_C.remarque).setValues([srEntetes_().slice(0, SR_C.remarque)]);
      const nb = Math.max(1, fa.getMaxRows() - 1);
      fa.getRange(2, SR_C.materiaux, nb, 1).setNumberFormat('@');
      fa.getRange(2, SR_C.faiteLe, nb, 1).setNumberFormat('dd/MM/yyyy');
    }
  } catch (err) { console.error('séries faites, titres :', err && err.message); }
}
function srgDisposition_(ss) {
  const sh = ss.getSheetByName(SR_ONGLETS.series);
  if (!sh || sh.getLastRow() < 1) return srDisposer_([]);
  return srDisposer_(sh.getRange(1, 1, 1, 15).getValues()[0]);
}
function srColFaite_() { return SR_C.faiteLe; }
// Les colonnes à remplir à la main (fond blanc), et les titres, dans la disposition du moment
function srBlanches_() { return SR_BLANCHES.map(c => (c === 15 ? SR_C.faiteLe : c)); }
function srEntetes_(base) { const t = (base || SR_TITRES).slice(); if (SR_C.faiteLe === 9) { const x = t[8]; t[8] = t[14]; t[14] = x; } return t; }
// La version du serveur de l'appli, signée par lui dans RÉGLAGES ATELIER (case B4) : suffit-elle ? (11.12 ou plus)
function srVersionSuffit_(texte) {
  const m = /^v?(\d+)\.(\d+)/.exec(plTexte_(texte));
  return !!m && (Number(m[1]) > SR_SERVEUR_MIN[0] || (Number(m[1]) === SR_SERVEUR_MIN[0] && Number(m[2]) >= SR_SERVEUR_MIN[1]));
}
// Le déplacement d'une colonne fait-il bien ce que le programme croit ? Essayé sur un onglet de brouillon (créé puis supprimé),
// jamais sur des données : la 15e colonne avant la 9e, puis la 10e derrière la 15e.
function srgEssaiDeplacement_(ss) {
  let t = ss.getSheetByName(SR_ESSAI_ONGLET);
  if (t) ss.deleteSheet(t);
  t = ss.insertSheet(SR_ESSAI_ONGLET, ss.getSheets().length);
  try {
    const n = 18, avant = []; for (let i = 1; i <= n; i++) avant.push(i);
    t.getRange(1, 1, 1, n).setValues([avant]);
    t.moveColumns(t.getRange(1, 15, 1, 1), 9);
    t.moveColumns(t.getRange(1, 10, 1, 1), 16);
    SpreadsheetApp.flush();
    const lu = t.getRange(1, 1, 1, n).getValues()[0].map(Number);
    return JSON.stringify(lu) === JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8, 15, 10, 11, 12, 13, 14, 9, 16, 17, 18]);
  } finally { try { ss.deleteSheet(t); } catch (err) { console.error('onglet d’essai :', err && err.message); } }
}
// L'ÉCHANGE des colonnes 9 et 15 de SÉRIES, par deux déplacements de colonne entière (jamais par recopie : les valeurs, les formats,
// les cases à cocher et les formules des autres onglets suivent). sens : 'aller' (« Faite le » en 9e) ou 'retour' (comme avant).
// Avant : le déplacement est essayé sur un brouillon, puis l'onglet est copié (copie cachée, jamais supprimée par le programme).
// Après : les titres sont relus ; s'ils ne sont pas où ils doivent être, c'est dit, avec le nom de la copie.
// Rend { fait, deja, attend, texte }. L'appelant tient le verrou du document.
function srgEchanger_(ss, aujourdhui, sens) {
  const sh = ss.getSheetByName(SR_ONGLETS.series);
  if (!sh) return { fait: false, texte: '' };
  const aller = sens !== 'retour', large = SR_C.nb;
  let titres = sh.getRange(1, 1, 1, large).getValues()[0], neuve = srDisposer_(titres);
  const stop = '⚠⚠ Onglet ' + SR_ONGLETS.series + ' : le déplacement de « Faite le » s’est arrêté en route, ses colonnes ne sont pas dans un ordre connu. Le programme ne lit plus et n’écrit plus cet onglet '
    + 'tant que ce n’est pas réparé. Relance « Vérifier l’atelier » ; si ce message revient, NE TOUCHE À RIEN dans ' + SR_ONGLETS.series + ' et dis-le à Claude (l’onglet d’avant est entier dans la copie cachée « ' + SR_ONGLETS.series + ' copie … »).';
  if (srEtatColonnes_(titres) === 'moitie') {
    // un échange arrêté après le premier déplacement : le second seul reste à faire (la 10e colonne passe derrière la 15e)
    try { sh.moveColumns(sh.getRange(1, 10, 1, 1), 16); SpreadsheetApp.flush(); } catch (err) { console.error('fin du déplacement :', err && err.message); }
    titres = sh.getRange(1, 1, 1, large).getValues()[0]; neuve = srDisposer_(titres);
    if (SR_DISPO.bloque) return { fait: false, texte: stop };
    srgApresEchange_(ss, sh);
    return { fait: true, texte: '✅ Onglet ' + SR_ONGLETS.series + ' : le déplacement de « Faite le », resté à moitié fait, est terminé : elle est en ' + (neuve ? '9e' : '15e') + ' colonne.' };
  }
  if (SR_DISPO.bloque) return { fait: false, texte: stop };
  if (neuve === aller) return { fait: false, deja: true, texte: '' };
  const cle = i => plNorm_(titres[i - 1]);
  const enPlace = aller ? (cle(15).indexOf('faite le') === 0 && cle(9).indexOf('materiaux') === 0) : (cle(9).indexOf('faite le') === 0 && cle(15).indexOf('materiaux') === 0);
  if (!enPlace) return { fait: false, texte: '⚠ Onglet ' + SR_ONGLETS.series + ' : les colonnes 9 et 15 ne portent pas les titres attendus (« Matériaux… » et « Faite le ») : « Faite le » n’est pas déplacée.' };
  if (sh.getMaxColumns() < 16) return { fait: false, texte: '⚠ Onglet ' + SR_ONGLETS.series + ' : il n’a pas assez de colonnes, « Faite le » n’est pas déplacée.' };
  if (aller) {
    // le serveur de l'appli et le programme de publication doivent déjà savoir lire les deux dispositions
    const re = ss.getSheetByName(SR_ONGLETS.reglages), serveur = re ? plTexte_(re.getRange(SR_R.ligServeur, SR_R.colValeur).getValue()) : '';
    // (relecture du 11/12/2026) après un retour arrière, l'échange n'est pas refait tout seul : la marque posée en C4 le retient
    if (re && plTexte_(re.getRange(SR_R.ligServeur, SR_R.colValeur + 1).getValue())) return { fait: false, attend: true, texte: '• « Faite le » reste en 15e colonne de ' + SR_ONGLETS.series
      + ' : tu l’y as remise (retour arrière). Pour la redéplacer : efface la case C' + SR_R.ligServeur + ' de ' + SR_ONGLETS.reglages + ', puis relance « Vérifier l’atelier ».' };
    if (!srVersionSuffit_(serveur)) return { fait: false, attend: true, texte: '• « Faite le » reste en 15e colonne de ' + SR_ONGLETS.series + ' pour l’instant : le serveur de l’appli n’a pas encore signé sa version '
      + SR_SERVEUR_MIN.join('.') + ' (ou plus) dans ' + SR_ONGLETS.reglages + ' (case B' + SR_R.ligServeur + (serveur ? ' : « ' + serveur.slice(0, 20) + ' »' : ' : vide') + '). Il la signe à son passage des 10 minutes, une fois le nouveau serveur envoyé. '
      + 'Relance « Vérifier l’atelier » ensuite : la colonne sera déplacée juste avant les cases de commande.' };
    const pub = typeof pagVersionPublication_ === 'function' ? pagVersionPublication_(ss) : '';
    if (pub) return { fait: false, attend: true, texte: '• « Faite le » reste en 15e colonne de ' + SR_ONGLETS.series + ' pour l’instant : le programme de publication doit d’abord être en « ' + PL_VERSION + ' » (voir la ligne sur la publication).' };
  }
  let essai = false;
  try { essai = srgEssaiDeplacement_(ss); } catch (err) { console.error('essai du déplacement :', err && err.message); essai = false; }
  if (!essai) return { fait: false, texte: '⚠ « Faite le » n’est pas déplacée dans ' + SR_ONGLETS.series + ' : l’essai du déplacement d’une colonne (fait sur un onglet de brouillon, pas sur tes données) n’a pas donné '
    + 'le résultat attendu. Rien n’est changé. Dis-le à Claude.' };
  // la copie de sauvegarde
  let nom = '', k = 1;
  do { nom = SR_ONGLETS.series + ' copie ' + aujourdhui + (k > 1 ? ' n°' + k : ''); k++; } while (ss.getSheetByName(nom) && k < 30);
  const copie = sh.copyTo(ss);
  copie.setName(nom);
  try { copie.hideSheet(); } catch (err) { console.error('copie de SÉRIES :', err && err.message); }
  sh.moveColumns(sh.getRange(1, 15, 1, 1), 9);       // la 15e passe devant la 9e : 9 → 10, 10 → 11 … 14 → 15
  // le second déplacement ne doit pas manquer : entre les deux, les colonnes 10 à 15 sont décalées d'un cran. Deux essais.
  let second = false;
  for (let essai2 = 0; essai2 < 2 && !second; essai2++) {
    try { sh.moveColumns(sh.getRange(1, 10, 1, 1), 16); second = true; }      // l'ancienne 9e (maintenant 10e) passe derrière la 15e
    catch (err) { console.error('second déplacement de colonne :', err && err.message); }
  }
  SpreadsheetApp.flush();
  const relus = sh.getRange(1, 1, 1, large).getValues()[0];
  const attendu = titres.slice(); attendu[8] = titres[14]; attendu[14] = titres[8];
  srDisposer_(relus);
  if (JSON.stringify(relus.map(plTexte_)) !== JSON.stringify(attendu.map(plTexte_))) {
    SR_DISPO.bloque = true;
    return { fait: false, texte: '⚠⚠ Onglet ' + SR_ONGLETS.series + ' : après le déplacement de « Faite le », les titres ne sont pas où ils devraient être. Relance « Vérifier l’atelier » (il finit un déplacement arrêté en route) ; '
      + 'si ce message revient, NE TOUCHE À RIEN dans cet onglet et dis-le à Claude : l’onglet d’avant est gardé en entier dans la copie cachée « ' + nom + ' ».' };
  }
  srgApresEchange_(ss, sh);
  // un retour arrière tient : la marque posée dans RÉGLAGES ATELIER retient « Vérifier l'atelier » de refaire l'échange
  if (!aller) { try { const re2 = ss.getSheetByName(SR_ONGLETS.reglages); if (re2) re2.getRange(SR_R.ligServeur, SR_R.colValeur + 1).setValue(SR_RESTER); } catch (err) { console.error('marque du retour arrière :', err && err.message); } }
  return { fait: true, copie: nom, texte: aller
    ? '✅ Onglet ' + SR_ONGLETS.series + ' : « Faite le » est maintenant juste avant les cases de commande (9e colonne). L’onglet d’avant est gardé dans la copie cachée « ' + nom + ' » (à supprimer quand tu veux).'
    : '✅ Onglet ' + SR_ONGLETS.series + ' : « Faite le » est revenue à sa place d’avant (15e colonne). L’onglet d’avant est gardé dans la copie cachée « ' + nom + ' ». '
      + 'Elle y restera : « Vérifier l’atelier » ne la redéplacera que si tu effaces la case C' + SR_R.ligServeur + ' de ' + SR_ONGLETS.reglages + '.' };
}
// Le registre : null si l'onglet SÉRIES n'existe pas (lot pas installé : rien ne change dans le planning)
function srgRegistre_(ss) {
  const sh = ss.getSheetByName(SR_ONGLETS.series);
  if (!sh) return null;
  // (planning 1.9, mesure du 10/12/2026) UNE SEULE LECTURE : les titres et les lignes ensemble. Avant : sept allers-retours avec
  // Google par lecture du registre, et il est relu trois ou quatre fois par frappe dans PRÉVISION ATELIER.
  // lot 17 : les colonnes de la prévision sont lues avec les autres (un onglet plus étroit : ses lignes sont complétées par des vides)
  const tout = sh.getDataRange().getValues(), titres = tout[0] || [];
  srDisposer_(titres);      // (planning 1.11) « Faite le » en 9e ou en 15e colonne : SR_C le sait pour toute la suite
  if (SR_DISPO.bloque) return null;      // colonnes dans un ordre inconnu (déplacement arrêté en route) : rien n'est lu ni écrit
  const lignes = tout.slice(1, 1 + SR_LIGNES_MAX).map(r => { const l = r.slice(0, SR_X.nb); while (l.length < SR_X.nb) l.push(''); return l; });
  // planning 1.7 : la 26e colonne n'est la « Précision » que si elle en porte le titre (une autre colonne à cette place n'est jamais montrée)
  const aPrecision = plNorm_(titres[SR_P.precision - 1]).indexOf('precision') === 0;
  if (!aPrecision) lignes.forEach(r => { r[SR_P.precision - 1] = ''; });
  // planning 1.9 : les quatre colonnes de droite ne sont lues que si elles portent leurs titres
  const aSuivi = SR_X_TITRES.every((x, i) => plTexte_(titres[SR_X.suiviPortes - 1 + i]) === x);
  if (!aSuivi) lignes.forEach(r => { for (let k = SR_X.suiviPortes; k <= SR_X.nb; k++) r[k - 1] = ''; });
  // (planning 1.15) la quantité tapée : à part (les lignes gardent leurs 30 colonnes), dans le même ordre que les lignes
  const aQte = aSuivi && plTexte_(titres[SR_Q.qte - 1]) === SR_Q_TITRE, aHeures = aQte && plTexte_(titres[SR_Q.heures - 1]) === SR_Q_TITRE_HEURES;
  const qtes = tout.slice(1, 1 + SR_LIGNES_MAX).map(r => (aQte ? r[SR_Q.qte - 1] : ''));
  const heuresTapees = tout.slice(1, 1 + SR_LIGNES_MAX).map(r => (aHeures ? r[SR_Q.heures - 1] : ''));
  // (planning 1.18) le conducteur tapé dans « Cdt ✎ » (colonne AG) : il passe avant celui de l'appli, sans l'effacer
  const aCdt = aHeures && plTexte_(titres[SR_Q.cdt - 1]) === SR_Q_TITRE_CDT;
  const cdts = tout.slice(1, 1 + SR_LIGNES_MAX).map(r => (aCdt ? plTexte_(r[SR_Q.cdt - 1]) : ''));
  // (planning 1.32) la suite d'une série faite (colonne AI), lue seulement si elle porte son titre
  const aSuite = plTexte_(titres[SR_U.suite - 1]) === SR_SUITE_TITRE;
  const suites = tout.slice(1, 1 + SR_LIGNES_MAX).map(r => (aSuite ? plTexte_(r[SR_U.suite - 1]) : ''));
  const parNumero = {};
  lignes.forEach(r => {
    const lu = srLireNumero_(r[SR_C.numero - 1]);
    if (lu && !lu.reste && !parNumero[lu.numero]) parNumero[lu.numero] = { numero: lu.numero, chantier: plTexte_(r[SR_C.chantier - 1]), type: plTexte_(r[SR_C.type - 1]), precision: plTexte_(r[SR_P.precision - 1]) };
  });
  // (planning 1.12) les séries tapées dans le planning se retrouvent aussi par leur étiquette : celle qui a reçu son numéro renvoie
  // à sa fiche (la même) ; celle qui attend a une fiche à part, dont le « numéro » est l'étiquette
  const etiquettes = srEtiquettes_(lignes);
  Object.keys(etiquettes).forEach(e => {
    const x = etiquettes[e], r = lignes[x.ligne - 2];
    if (!x.attente) { if (parNumero[x.numero]) parNumero[e] = parNumero[x.numero]; }
    else parNumero[e] = { numero: e, chantier: plTexte_(r[SR_C.chantier - 1]), type: plTexte_(r[SR_C.type - 1]), precision: plTexte_(r[SR_P.precision - 1]), attente: true };
  });
  return { sh: sh, lignes: lignes, parNumero: parNumero, etiquettes: etiquettes, aSuivi: aSuivi, aPrecision: aPrecision, aQte: aQte, qtes: qtes, aHeures: aHeures, heuresTapees: heuresTapees, aCdt: aCdt, cdts: cdts, aSuite: aSuite, suites: suites, semaines: srSemainesLues_(lignes) };
}
// (planning 1.25, demande de Franck du 17/12/2026) LA DÉSIGNATION SE LIT DANS LA CASE « TYPE » DE SÉRIES : « Huisseries — Bât. A ».
// La VALEUR de la case reste le type seul (« Huisseries ») : l'appli, les calculs et les listes lisent toujours ce mot-là. La
// désignation (colonne « Précision ») est AFFICHÉE par le format de la case, comme l'alerte dans « État » de COMMANDES.
const SR_DESIGNATION_MAX = 60;
function srFormatType_(precision) {
  const t = plTexte_(plTexte_(precision).replace(/["\\\s]+/g, ' ').slice(0, SR_DESIGNATION_MAX));
  return t ? '@" — ' + t + '"' : '@';
}
// Remet les formats de la colonne « Type » d'accord avec « Précision ». Un appel pour les lire ; s'il y a un écart, « Précision » est
// relue à l'instant (une ligne a pu bouger), puis la colonne est écrite en une fois. Rend le nombre de cases changées.
function srgDesignations_(reg) {
  const n = reg.lignes.length;
  if (!reg.aPrecision || !n) return 0;
  const plage = reg.sh.getRange(2, SR_C.type, n, 1), avant = plage.getNumberFormats().map(x => x[0]);
  // sans désignation, un format qui n'est pas celui du programme est laissé tel quel
  const vouloir = precisions => precisions.map((p, i) => { const f = srFormatType_(p); return f !== '@' || String(avant[i]).indexOf('@" — ') === 0 ? f : avant[i]; });
  const ecarts = v => v.filter((f, i) => f !== avant[i]).length;
  if (!ecarts(vouloir(reg.lignes.map(r => r[SR_P.precision - 1])))) return 0;
  const voulus = vouloir(reg.sh.getRange(2, SR_P.precision, n, 1).getValues().map(x => x[0])), nb = ecarts(voulus);
  if (nb) plage.setNumberFormats(voulus.map(f => [f]));
  return nb;
}
// (planning 1.12) LA SEMAINE SOUHAITÉE EST LUE PAREIL PARTOUT : « 2026-S51 ». Une case tapée à la main dans SÉRIES (« 51 », « s51 »,
// « 2027-s51 », une date) est comprise comme dans PRÉVISION ATELIER et dans COMMANDES (cdSemaine_ : l'année d'un numéro seul est
// celle de la semaine la plus proche ; écrite en entier, elle est gardée). Les lignes lues sont corrigées EN MÉMOIRE (tout le
// programme lit donc la même chose) ; le calcul réécrit ensuite la case. Une case illisible vaut « sans délai », et c'est dit.
// Rend { aCorriger: [{ ligne, valeur, brut }], illisibles: [{ ligne, brut }] }.
const SR_SEMAINE_RE = /^\d{4}-S\d{2}$/;
function srSemainesLues_(lignes) {
  const o = { aCorriger: [], illisibles: [] };
  let reference = '';
  (lignes || []).forEach((r, i) => {
    const brut = r[SR_C.semaine - 1];
    if (brut === '' || brut === null || brut === undefined) return;
    if (typeof brut === 'string' && SR_SEMAINE_RE.test(brut) && plLundiDeNom_(brut)) return;
    if (typeof cdSemaine_ !== 'function') return;
    reference = reference || Utilities.formatDate(new Date(), 'Europe/Paris', 'yyyy-MM-dd');
    const s = cdSemaine_(typeof brut === 'number' ? String(brut) : brut, reference), montre = (srIso_(brut) || plTexte_(brut)).slice(0, 30);
    if (s.erreur || !s.code || s.estimee) { if (plTexte_(brut) !== '') o.illisibles.push({ ligne: i + 2, brut: montre }); r[SR_C.semaine - 1] = ''; return; }
    r[SR_C.semaine - 1] = s.code;
    o.aCorriger.push({ ligne: i + 2, valeur: s.code, brut: montre });
  });
  return o;
}
// Les réglages : { env, types, problemes } ; sans l'onglet, les valeurs proposées
function srgReglages_(ss) { return plMemo_('srReglages', () => srgReglagesLus_(ss)); }      // (une seule lecture par frappe dans PRÉVISION ATELIER)
function srgReglagesLus_(ss) {
  const sh = ss.getSheetByName(SR_ONGLETS.reglages);
  if (!sh || sh.getLastRow() < SR_R.lig1) return { env: '', types: srTypes_(SR_TYPES_DEFAUT), problemes: [] };
  const nbLignes = Math.min(SR_R.max, sh.getLastRow() - SR_R.lig1 + 1);
  let v;
  try { v = sh.getRange(SR_R.lig1, 1, nbLignes, SR_R.nbLu).getValues(); }
  catch (err) { v = sh.getRange(SR_R.lig1, 1, nbLignes, SR_R.nbCol).getValues(); }      // un onglet de moins de 10 colonnes
  const prefixe = plTexte_(v[0][SR_R.colPrefixe - 1]), problemes = [];
  if (prefixe.toUpperCase() !== SR_PREFIXE) problemes.push('le préfixe des séries (case A' + SR_R.lig1 + ') doit être « ' + SR_PREFIXE + ' » ; il vaut « ' + prefixe.slice(0, 10) + ' »');
  return { env: plTexte_(sh.getRange(SR_R.ligEnv, SR_R.colValeur).getValue()).toUpperCase(),
    types: srTypes_(v.map(r => [r[SR_R.colType - 1], r[SR_R.colAbrev - 1], r[SR_R.colOrdre - 1], r[SR_R.colTitre - 1]])), problemes: problemes };
}
// (planning 1.11) RÉGLAGES ATELIER, les deux colonnes des types : « Ordre dans la prévision » (F) et « Titre écrit dans la semaine »
// (J). Posées une fois (repère : leur titre) ; les titres proposés sont écrits pour les types déjà listés, jamais par-dessus
// une valeur. Les titres sont ajoutés à la liste des tâches de l'atelier (LISTES), pour que les semaines les reconnaissent.
function srgTypesReglages_(ss) {
  const faits = [], re = ss.getSheetByName(SR_ONGLETS.reglages);
  if (!re || re.getLastRow() < SR_R.ligTitres) return faits;
  if (re.getMaxColumns() < SR_R.colTitre) re.insertColumnsAfter(re.getMaxColumns(), SR_R.colTitre - re.getMaxColumns());
  const entete = p => p.setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
  const types = re.getRange(SR_R.lig1, SR_R.colType, SR_R.max, 1).getValues().map(r => plTexte_(r[0]));
  if (plTexte_(re.getRange(SR_R.ligTitres, SR_R.colOrdre).getValue()) !== SR_R_TITRES.ordre) {
    // la colonne F portait un préfixe par type jusqu'au lot 16 : ce qui n'est pas un nombre y est effacé (plus rien ne le lit)
    const f = re.getRange(SR_R.lig1, SR_R.colOrdre, SR_R.max, 1), v = f.getValues();
    if (v.some(r => plTexte_(r[0]) && !/^\d{1,4}([.,]\d+)?$/.test(plTexte_(r[0])))) f.setValues(v.map(r => [/^\d{1,4}([.,]\d+)?$/.test(plTexte_(r[0])) ? r[0] : '']));
    entete(re.getRange(SR_R.ligTitres, SR_R.colOrdre).setValue(SR_R_TITRES.ordre));
    try { re.setColumnWidth(SR_R.colOrdre, 210); } catch (err) { /* largeur par défaut */ }
    faits.push('✅ ' + SR_ONGLETS.reglages + ' : colonne « ' + SR_R_TITRES.ordre + ' » (F). Écris 1, 2, 3… devant les types pour choisir leur ordre dans ' + (typeof PA_ONGLETS === 'undefined' ? 'la prévision' : 'PRÉVISION ATELIER') + ' ; vide : l’ordre de la liste.');
  }
  if (plTexte_(re.getRange(SR_R.ligTitres, SR_R.colTitre).getValue()) !== SR_R_TITRES.titre) {
    const z = re.getRange(SR_R.lig1, SR_R.colTitre, SR_R.max, 1), v = z.getValues();
    z.setNumberFormat('@').setValues(v.map((r, i) => [plTexte_(r[0]) || (types[i] ? srTitreDefaut_(types[i]) : '')]));
    entete(re.getRange(SR_R.ligTitres, SR_R.colTitre).setValue(SR_R_TITRES.titre));
    try { re.setColumnWidth(SR_R.colTitre, 210); } catch (err) { /* largeur par défaut */ }
    faits.push('✅ ' + SR_ONGLETS.reglages + ' : colonne « ' + SR_R_TITRES.titre + ' » (J) : le mot écrit dans la case d’un gars au-dessus des séries de ce type (« '
      + SR_TITRES_PROPRES.join(' », « ') + ' » pour ces types, « ' + SR_TITRE_DEFAUT + ' » pour les autres). Tu peux le changer type par type.');
  }
  // les titres dans la liste des tâches de l'atelier (rien si tous y sont déjà)
  if (typeof plgAjouterTaches_ === 'function') {
    const titres = srTitres_(srgReglagesLus_(ss).types), n = plgAjouterTaches_(ss, titres);
    if (n) faits.push('✅ ' + PL_ONGLETS.listes + ' : ' + n + ' tâche(s) ajoutée(s) à la liste des tâches de l’atelier (les titres des séries).');
  }
  return faits;
}
// Les valeurs d'un onglet de semaine, en UNE lecture (deux avant : le nombre de lignes, puis les valeurs) ; null s'il est trop court.
function plgValeursSemaine_(sh) {
  const v = sh.getDataRange().getValues();
  if (v.length < PL_S.lig1) return null;
  return v.map(r => { const l = r.slice(0, PL_S.nbCol); while (l.length < PL_S.nbCol) l.push(''); return l; });
}
// Les semaines relues par le calcul : de la semaine PRÉCÉDENTE à la dernière créée. Un onglet illisible est sauté (et dit).
function srgSemaines_(ss, aujourdhui, remarques) {
  const depuis = plDecaler_(plLundi_(aujourdhui), -7), semaines = [];
  ss.getSheets().forEach(sh => {
    const lundi = plLundiDeNom_(sh.getName());
    if (!lundi || lundi < depuis) return;
    // (planning 1.9) pendant une frappe dans PRÉVISION ATELIER, une semaine qui n'a pas été écrite n'est lue qu'une fois
    const valeurs = plMemo_('semaine:' + sh.getName(), () => plgValeursSemaine_(sh));
    const s = valeurs ? plLireSemaine_(valeurs) : null;
    if (!s) { if (remarques) remarques.push('L’onglet « ' + sh.getName() + ' » n’est pas lisible : ses séries ne sont pas comptées (menu → Vérifier la semaine).'); return; }
    semaines.push(s);
  });
  return { semaines: semaines.sort((a, b) => (a.lundi < b.lundi ? -1 : 1)), premiere: plNomOnglet_(depuis) };
}
// Le calcul des états, écrit dans SÉRIES. options.masquer : masque aussi les lignes faites depuis 7 jours (commande et passage de nuit).
// Rend { ecrites, remarques }, ou null si le lot n'est pas installé. N'écrit que les cellules qui changent.
function srgCalculer_(ss, aujourdhui, options) {
  const remarques = [];
  // Planning 1.6 : les placements gardés dont la semaine vient d'être créée y sont versés D'ABORD (programme du planning seulement :
  // le programme de publication n'écrit jamais dans les cases d'une semaine)
  let verses = 0;
  // options.sansAtelier : le verrou du document n'a pas pu être pris (une saisie est en cours dans PRÉVISION ATELIER) : les états
  // sont calculés, mais rien n'est versé, PLACEMENTS À VENIR n'est pas réécrit et la grille n'est pas redessinée ici (elle est
  // marquée « à redessiner en entier » : le dessin suivant le fera).
  const sansAtelier = !!(options && options.sansAtelier);
  // options.memoireLue (planning 1.9, passage des 10 minutes du programme de publication) : PLACEMENTS À VENIR est LU, jamais
  // réécrit — une saisie du planning peut y écrire au même instant ; la grille, elle, est redessinée.
  const memoireLue = sansAtelier || !!(options && options.memoireLue);
  if (typeof pagVerser_ === 'function' && !sansAtelier) {
    try { verses = pagVerser_(ss, aujourdhui, options && options.reg).verses; if (verses) remarques.push(verses + ' placement(s) gardé(s) écrit(s) dans leur semaine, qui vient d’être créée.'); }
    catch (err) { console.error('placements à venir, versement :', err && err.message); remarques.push('Les placements gardés n’ont pas pu être écrits dans leur semaine (' + String(err && err.message).slice(0, 100) + ').'); }
  }
  // options.reg (planning 1.9) : le registre que la saisie vient de lire (rien n'a écrit dans SÉRIES depuis) n'est pas relu
  const reg = (options && options.reg) || srgRegistre_(ss);
  if (!reg) return null;
  const lues = srgSemaines_(ss, aujourdhui, remarques);
  // (planning 1.13) LE NUMÉRO EST ARRIVÉ : dans les semaines lues, « ⏳a3f9 … » devient la ligne de la série (« B0200 Pl. LES LILAS »).
  // Programme du planning seulement : le programme de publication n'écrit jamais dans une semaine.
  if (typeof pagSemainesAttente_ === 'function' && !memoireLue) {
    try { const n = pagSemainesAttente_(ss, reg, lues, aujourdhui);
      if (n.remplacees) remarques.push(n.remplacees + ' case(s) : le numéro arrivé remplace « ⏳ » dans les semaines.');
      if (n.retirees) remarques.push(n.retirees + ' case(s) : une série annulée avant son numéro est retirée des semaines.'); }
    catch (err) { console.error('numéros arrivés, semaines :', err && err.message); remarques.push('Le numéro arrivé n’a pas pu remplacer « ⏳ » dans les semaines (' + String(err && err.message).slice(0, 100) + ') : menu « Vérifier l’atelier ».'); }
  }
  // Planning 1.6 : les semaines pas encore créées, fabriquées d'après PLACEMENTS À VENIR (null : la prévision d'atelier n'est pas installée)
  let aVenir = null, panne = '';      // panne (planning 1.12) : pourquoi la grille ne sera pas redessinée, s'il y a lieu
  if (typeof pagAVenir_ === 'function') {
    try { aVenir = pagAVenir_(ss, reg, lues, aujourdhui, remarques, memoireLue); }
    catch (err) { panne = 'les placements à venir n’ont pas pu être lus (' + String(err && err.message).slice(0, 100) + ')'; console.error('placements à venir :', err && err.message); remarques.push('Les placements des semaines à venir n’ont pas pu être lus (' + String(err && err.message).slice(0, 100) + ') : ils ne sont pas comptés cette fois.'); }
  }
  const placements = srPlacements_(lues.semaines, reg.parNumero);
  // Planning 1.6 : une série annulée ou faite encore écrite dans une case à venir est signalée (témoin de PRÉVISION ATELIER, « Vérifier l'atelier »)
  if (aVenir && typeof paFermeesPlacees_ === 'function') paFermeesPlacees_(reg.lignes, placements, aujourdhui).forEach(x => { aVenir.ecarts.push(x); remarques.push(x + '.'); });
  const r = srCalculer_(reg.lignes, placements, aujourdhui, lues.premiere, !reg.aSuivi);
  // (planning 1.12) la semaine souhaitée tapée à la main dans SÉRIES est réécrite au bon format ; une case illisible est dite
  if (reg.semaines) {
    const numeroDe = l => plTexte_((reg.lignes[l - 2] || [])[SR_C.numero - 1]) || 'ligne ' + l, loin = plNomOnglet_(plDecaler_(plLundi_(aujourdhui), 7 * CD_FENETRE.apres));
    reg.semaines.aCorriger.slice(0, 50).forEach(x => {
      r.ecritures.push({ ligne: x.ligne, col: SR_C.semaine, valeur: x.valeur, texte: true });
      remarques.push('Série ' + numeroDe(x.ligne) + ' : délai « ' + x.brut + ' » réécrit « ' + x.valeur + ' »' + (x.valeur > loin ? ' — c’est dans plus de ' + CD_FENETRE.apres + ' semaines : vérifie l’année (pour la changer, retape le numéro de la semaine seul)' : '') + '.');
    });
    reg.semaines.illisibles.slice(0, 10).forEach(x => remarques.push('⚠ Série ' + numeroDe(x.ligne) + ' : délai illisible « ' + x.brut + ' » (attendu : 51, S51, 2026-S51 ou une date) : elle est rangée « sans délai ».'));
  }
  let ecrites = 0;
  if (r.ecritures.length) {
    // Juste avant d'écrire : les lignes sont-elles toujours à leur place (quelqu'un a pu trier, l'appli a pu ajouter une ligne) ?
    const n = reg.lignes.length, maintenant = reg.sh.getRange(2, 1, n, SR_C.nb).getValues();
    const meme = l => plTexte_(maintenant[l - 2][SR_C.numero - 1]) === plTexte_(reg.lignes[l - 2][SR_C.numero - 1]) && plTexte_(maintenant[l - 2][SR_C.ref - 1]) === plTexte_(reg.lignes[l - 2][SR_C.ref - 1]);
    if (!r.ecritures.every(e => meme(e.ligne))) { remarques.push('Le registre a bougé pendant le calcul : rien n’a été écrit cette fois, le prochain calcul rattrapera.');
      return { ecrites: 0, remarques: remarques.concat(r.remarques), pasDessine: 'une ligne a été ajoutée dans ' + SR_ONGLETS.series + ' pendant le calcul' }; }
    r.ecritures.forEach(e => {
      const c = reg.sh.getRange(e.ligne, e.col);
      if (e.date) { const p = e.valeur.split('-').map(Number); c.setNumberFormat('dd/MM/yyyy').setValue(new Date(p[0], p[1] - 1, p[2])); }
      else if (e.texte) c.setNumberFormat('@').setValue(e.valeur);
      else c.setValue(e.valeur);
      ecrites++;
    });
  }
  // (planning 1.25) la désignation affichée dans « Type ». Pas pendant la frappe d'une initiale (options.reg) : elle n'y change rien.
  if (!(options && options.reg)) { try { srgDesignations_(reg); } catch (err) { console.error('séries, désignation dans « Type » :', err && err.message); } }
  // Lot 17 : la prévision de charge, APRÈS les états. Elle ne peut pas les empêcher : une panne est notée, rien de plus.
  let prevision = null;
  if (typeof pvgCalculer_ === 'function') {
    try { prevision = pvgCalculer_(ss, reg, lues, placements, r.ecritures); prevision.remarques.forEach(x => remarques.push(x)); }
    catch (err) { panne = panne || 'la prévision de charge n’a pas pu être calculée (' + String(err && err.message).slice(0, 100) + ')'; console.error('prévision de charge :', err && err.message); remarques.push('La prévision de charge n’a pas pu être calculée (' + String(err && err.message).slice(0, 100) + ').'); }
  }
  if (options && options.masquer && reg.lignes.length) {
    reg.sh.showRows(2, reg.lignes.length);
    srGroupes_(r.masquer).forEach(g => reg.sh.hideRows(g[0], g[1]));
  }
  // Planning 1.6 : l'onglet PRÉVISION ATELIER est redessiné EN DERNIER, d'après ce qui vient d'être lu et calculé. Une panne est notée.
  let dessin = null;
  if (aVenir && sansAtelier) {
    try { aVenir.mem.sh.getRange(1, PA_M.colAttente).setNumberFormat('@').setValue('1'); } catch (err) { console.error('prévision atelier, marque :', err && err.message); }
  } else if (aVenir && prevision && typeof pagDessiner_ === 'function') {
    try { dessin = pagDessiner_(ss, aujourdhui, { reg: reg, lues: lues, prevision: prevision, aVenir: aVenir }, options); }
    catch (err) { panne = panne || 'le dessin de la grille a échoué (' + String(err && err.message).slice(0, 100) + ')'; console.error('prévision atelier, dessin :', err && err.message); remarques.push('L’onglet ' + 'PRÉVISION ATELIER' + ' n’a pas pu être redessiné (' + String(err && err.message).slice(0, 100) + ').'); }
  }
  // (planning 1.12) POURQUOI LA GRILLE N'A PAS ÉTÉ REDESSINÉE ('' : elle l'a été, ou la prévision d'atelier n'est pas installée).
  // Le programme de publication s'en sert pour réessayer et pour le dire ; « Vérifier l'atelier » le dit en tête de son message.
  let pasDessine = '';
  if (typeof pagDessiner_ === 'function' && !(dessin && !dessin.attend)) {
    if (dessin && dessin.attend) pasDessine = 'la grille est encore dans la disposition d’avant : dans le planning, menu « Vérifier l’atelier »';
    else if (sansAtelier) pasDessine = 'une saisie était en cours dans le planning';
    else if (panne) pasDessine = panne;
    else if (aVenir && prevision) pasDessine = 'l’onglet ' + 'PRÉVISION ATELIER' + ' n’a pas pu être lu';
    else if (!aVenir && ss.getSheetByName('PRÉVISION ATELIER')) pasDessine = 'l’onglet ' + PA_ONGLETS.memoire + ' manque (dans le planning, menu « Vérifier l’atelier »)';
  }
  return { ecrites: ecrites, masquees: r.masquer.length, remarques: remarques.concat(r.remarques), prevision: prevision, verses: verses,
    ecarts: aVenir ? aVenir.ecarts : [], dessin: dessin ? dessin.ecrit : null, pasDessine: pasDessine, attend: !!(dessin && dessin.attend) };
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
// Installer les séries (une seule fois) : crée ce qui manque, ne remplace JAMAIS un onglet qui existe. Rend les lignes du bilan.
function srgInstaller_(ss) {
  srgDisposition_(ss);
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
    fa.getRange(1, 1, 1, SR_C.remarque).setValues([srEntetes_().slice(0, SR_C.remarque)]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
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
  // Planning 1.6 : les zones à droite des semaines (versions 1.0 à 1.5) sont retirées ; l'onglet PRÉVISION ATELIER les remplace
  let nettoyees = 0;
  if (typeof pagNettoyerSemaine_ === 'function') ss.getSheets().forEach(sh => { try { if (pagNettoyerSemaine_(sh)) nettoyees++; } catch (err) { console.error('srgInstaller_, zones :', err && err.message); } });
  if (nettoyees) faits.push('✅ Les anciennes zones à droite du planning sont retirées de ' + nettoyees + ' semaine(s) : tout est dans l’onglet PRÉVISION ATELIER.');
  if (typeof pagInstaller_ === 'function') pagInstaller_(ss).forEach(x => faits.push(x));
  // Lot 17 : les colonnes et les réglages de la prévision de charge (ajoutés s'ils manquent, jamais remplacés)
  if (typeof pvgInstaller_ === 'function') pvgInstaller_(ss).forEach(x => faits.push(x));
  // Planning 1.9 : l'onglet de suivi (titres, colonnes grisées, avertissements, « Matériaux » cachée)
  srgSuivi_(ss).forEach(x => faits.push(x));
  if (!ss.getSheetByName(SR_ONGLETS.anciennes)) faits.push('• Onglet ' + SR_ONGLETS.anciennes + ' : pas encore là (l’historique s’importe à la main, voir la procédure).');
  return faits;
}
// ══════════════════════════════════════════════════════════
// PLANNING 1.31 (demande de Franck du 18/12/2026) — RANGER SÉRIES : les séries FAITES descendent sous les séries pas encore faites,
// la dernière faite juste sous la dernière série pas encore faite (les faites de la plus récente à la plus ancienne ; sans date : en bas).
// Les autres lignes (à planifier, planifiées, en cours, annulées, en attente) gardent l'ordre où elles sont. Lignes vides : tout en bas.
//
// C'est le SEUL geste qui déplace des lignes de SÉRIES, et il n'est lancé qu'aux moments calmes (la nuit, « Vérifier l'atelier »).
// POURQUOI C'EST POSSIBLE (vérifié le 18/12/2026) : personne ne retrouve une série par sa ligne. Le serveur de l'appli la retrouve par
// sa référence et relit la ligne avant d'écrire (serRegistreEcrire_) ; le planning la retrouve par son numéro et relit la ligne.
// CE QUI RESTE (dit à Franck, qui a choisi « la nuit et Vérifier l'atelier ») : si l'appli ou quelqu'un écrit dans SÉRIES à la seconde
// du tri, une case peut tomber sur une autre série ; le serveur le voit juste après et envoie l'alerte « le registre a bougé ».
// CE QUI EST FAIT POUR RÉDUIRE CE RISQUE : pas de tri tant qu'une série « ⏳ » attend son numéro (le serveur va écrire sur sa ligne) ;
// SÉRIES est relu juste avant le tri (une case changée, une ligne ajoutée : rien n'est trié cette fois).
// Comment : comme COMMANDES. Le rang voulu de chaque ligne est écrit dans la colonne technique « Ordre » (AH), puis GOOGLE trie les
// lignes entières sur cette colonne : chaque ligne garde toutes ses cases (cases à cocher, « sans », notes, couleurs, colonnes de suivi).
// Les lignes masquées sont remontrées avant le tri (le masquage tient à la place, pas à la série) : le calcul qui suit les remasque.
// ══════════════════════════════════════════════════════════
// Une ligne de SÉRIES sans rien de ce qui fait une série (ni numéro, ni chantier, ni type, ni état, ni référence)
function srLigneVide_(r) { return ![SR_C.numero, SR_C.chantier, SR_C.type, SR_C.etat, SR_C.ref].some(c => plTexte_(r[c - 1])); }
// lignes = SÉRIES sans les titres. Fonction pure. Rend { ordre: [les lignes remplies, dans l'ordre voulu (0 = la première ligne de
// données)], cles: [le rang de chaque ligne, '' pour une ligne vide], deplacees: le nombre de lignes qui changent de place }.
function srOrdre_(lignes) {
  const remplies = [];
  (lignes || []).forEach((r, i) => {
    if (srLigneVide_(r)) return;
    const faite = plNorm_(r[SR_C.etat - 1]) === plNorm_(SR_ETATS.faite);
    remplies.push({ i: i, groupe: faite ? 2 : 1, le: faite ? srIso_(r[SR_C.faiteLe - 1]) : '' });
  });
  const voulu = remplies.slice().sort((a, b) => a.groupe - b.groupe || (a.groupe === 2 && a.le !== b.le ? (a.le < b.le ? 1 : -1) : a.i - b.i));
  const cles = (lignes || []).map(() => '');
  voulu.forEach((x, k) => { cles[x.i] = k + 1; });
  return { ordre: voulu.map(x => x.i), cles: cles, deplacees: voulu.filter((x, k) => x.i !== k).length };
}
function srBrut_(v) { return v && typeof v.getTime === 'function' ? 'd' + v.getTime() : typeof v + ':' + String(v); }
// Rend null (pas installé), ou { rangees: le nombre de lignes déplacées, pourquoi: '' ou la raison pour laquelle rien n'a bougé }.
function srgRanger_(ss) {
  const sh = ss.getSheetByName(SR_ONGLETS.series);
  if (!sh) return null;
  srgDisposition_(ss);
  if (SR_DISPO.bloque) return { rangees: 0, pourquoi: 'les colonnes de ' + SR_ONGLETS.series + ' ne sont pas dans un ordre connu' };
  if (sh.getMaxColumns() < SR_O.ordre || plTexte_(sh.getRange(1, SR_O.ordre).getValue()) !== SR_ORDRE_TITRE) return { rangees: 0, pourquoi: 'la colonne « Ordre » n’est pas posée dans ' + SR_ONGLETS.series + ' (lance « Vérifier l’atelier »)' };
  const n = sh.getLastRow() - 1;
  if (n < 1) return { rangees: 0, pourquoi: '' };
  if (n > SR_LIGNES_MAX) return { rangees: 0, pourquoi: SR_ONGLETS.series + ' a plus de ' + SR_LIGNES_MAX + ' lignes : rien n’est rangé' };
  const large = sh.getMaxColumns(), lire = () => sh.getRange(2, 1, n, large).getValues();
  const lignes = lire(), o = srOrdre_(lignes);
  if (!o.deplacees) return { rangees: 0, pourquoi: '' };
  // un filtre posé à la main : Google ne trierait que ce qu'il montre
  let filtre = false;
  try { filtre = typeof sh.getFilter === 'function' && !!sh.getFilter(); } catch (err) { filtre = false; }
  if (filtre) return { rangees: 0, pourquoi: 'un filtre est posé sur ' + SR_ONGLETS.series + ' : retire-le (menu Données → Supprimer le filtre), le rangement se fera au passage suivant' };
  // une série tapée dans le planning attend son numéro : le serveur de l'appli va écrire sur sa ligne dans les dix minutes
  const attente = lignes.filter(r => plTexte_(r[SR_C.numero - 1]).indexOf(SR_ATTENTE) === 0 && plNorm_(r[SR_C.etat - 1]) !== plNorm_(SR_ETATS.annulee)).length;
  if (attente) return { rangees: 0, pourquoi: attente + ' série(s) « ' + SR_ATTENTE + ' » sans numéro pour l’instant : ' + SR_ONGLETS.series + ' sera rangé dès que le numéro sera arrivé (au passage suivant)' };
  sh.getRange(2, SR_O.ordre, n, 1).setNumberFormat('0').setValues(o.cles.map(k => [k]));
  try { SpreadsheetApp.flush(); } catch (err) { /* le tri lira ce qui est écrit */ }
  const signature = r => JSON.stringify(r.map((v, k) => (k === SR_O.ordre - 1 ? '' : srBrut_(v)))), avant = lire();
  if (sh.getLastRow() - 1 !== n || avant.some((r, i) => signature(r) !== signature(lignes[i]))) return { rangees: 0, pourquoi: SR_ONGLETS.series + ' a bougé pendant le rangement : rien n’a été déplacé, le prochain passage rattrapera' };
  try { sh.showRows(2, n); } catch (err) { console.error('srgRanger_, lignes masquées :', err && err.message); }
  try { sh.getRange(2, 1, n, large).sort({ column: SR_O.ordre, ascending: true }); }
  catch (err) { return { rangees: 0, pourquoi: 'Google a refusé le tri de ' + SR_ONGLETS.series + ' (' + String(err && err.message).slice(0, 100) + ') : rien n’a été déplacé. Des cellules fusionnées dans l’onglet empêchent un tri' }; }
  try { SpreadsheetApp.flush(); } catch (err) { /* relu tel quel */ }
  const apres = lire(), ok = o.ordre.every((i, k) => apres[k] && signature(apres[k]) === signature(lignes[i])) && apres.slice(o.ordre.length).every(srLigneVide_);
  return { rangees: o.deplacees, pourquoi: ok ? '' : '⚠ après le rangement, ' + SR_ONGLETS.series + ' n’est pas dans l’ordre attendu : regarde l’onglet (aucune ligne n’est supprimée par ce programme ; l’historique des versions de Google permet de revenir en arrière)' };
}
// Dans le planning : sous le verrou des créations (une série tapée sur « ➕ » n'est jamais écrite pendant le tri)
function srgRangerSeul_(ss) {
  let verrou = null;
  try { verrou = LockService.getScriptLock(); if (!verrou.tryLock(5000)) verrou = null; } catch (err) { verrou = null; }
  if (!verrou) return ss.getSheetByName(SR_ONGLETS.series) ? { rangees: 0, pourquoi: 'une série est en train d’être créée ; le prochain passage rattrapera' } : null;
  try { return srgRanger_(ss); } finally { try { verrou.releaseLock(); } catch (err) { /* déjà rendu */ } }
}
// PLANNING 1.9 — SÉRIES, ONGLET DE SUIVI (appelée par « Installer les séries d'atelier » et par « Vérifier l'atelier » ; peut être
// relancée : elle ne refait que ce qui manque). Aucune valeur n'est touchée, aucune colonne n'est déplacée ni supprimée.
//   1. les titres d'avant sont remis aux nouveaux (seulement une case qui porte encore le titre posé par le programme) ;
//   2. les colonnes écrites par le programme ou par l'appli sont grisées, celles à remplir restent blanches ;
//   3. un AVERTISSEMENT (jamais un blocage) sur les colonnes grisées ;
//   4. la colonne « Matériaux » est cachée.
// Rend les lignes du bilan ([] si tout y était déjà).
// (planning 1.24) La largeur d'une colonne ajoutée : seulement si elle a encore celle que Google donne à une colonne neuve (100).
// Un titre effacé par erreur, puis remis par « Vérifier l'atelier », ne touche pas à la largeur réglée par Franck.
function srLargeur_(sh, colonne, largeur) { if (sh.getColumnWidth(colonne) === 100) sh.setColumnWidth(colonne, largeur); }
function srgSuivi_(ss) {
  const se = ss.getSheetByName(SR_ONGLETS.series), faits = [];
  if (!se) return faits;
  // 0. les quatre colonnes de droite : seulement à la suite de « Précision », et seulement sur des cases de titre vides
  try {
    if (se.getMaxColumns() >= SR_P.precision && plNorm_(se.getRange(1, SR_P.precision).getValue()).indexOf('precision') === 0) {
      if (se.getMaxColumns() < SR_X.nb) se.insertColumnsAfter(se.getMaxColumns(), SR_X.nb - se.getMaxColumns());
      const lus = se.getRange(1, SR_X.suiviPortes, 1, SR_X_TITRES.length).getValues()[0].map(plTexte_);
      if (lus.every(x => !x)) {
        se.getRange(1, SR_X.suiviPortes, 1, SR_X_TITRES.length).setValues([SR_X_TITRES]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE).setWrap(true);
        se.getRange(2, SR_X.suiviPortes, Math.max(1, se.getMaxRows() - 1), SR_X_TITRES.length).setNumberFormat('@');
        try { for (let k = SR_X.suiviPortes; k <= SR_X.nb; k++) srLargeur_(se, k, 190); } catch (err) { /* largeur par défaut */ }
        faits.push('✅ Onglet ' + SR_ONGLETS.series + ' : quatre colonnes ajoutées tout à droite (le suivi des commandes de portes et de vitrage, écrit par le programme ; le type de portes et de vitrage à commander).');
      } else if (lus.some((x, i) => x !== SR_X_TITRES[i])) faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : les colonnes AA à AD portent déjà autre chose. Vide leurs titres (ligne 1), puis relance « Vérifier l’atelier » : '
        + 'sans elles, les cases à cocher des commandes ne sont pas posées.');
    }
  } catch (err) { faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : les colonnes du suivi des commandes n’ont pas pu être ajoutées (' + String(err && err.message).slice(0, 80) + ').'); }
  // 0 bis (planning 1.15 et 1.16). Les colonnes AE « Quantité » et AF « Heures (tapées dans le planning) » : chacune seulement à la
  // suite de la précédente (AE après les quatre colonnes du suivi, AF après AE), et seulement sur une case de titre vide. Fond blanc
  // (elles peuvent aussi se taper ici), aucun avertissement.
  try {
    const avant = [SR_X_TITRES[SR_X_TITRES.length - 1]].concat(SR_Q_TITRES);
    [[SR_Q.qte, 'AE', 'la quantité tapée dans « Qté ✎ »', '0', 'la quantité'], [SR_Q.heures, 'AF', 'les heures tapées dans « Heures ✎ »', '0.##', 'les heures'],
      [SR_Q.cdt, 'AG', 'le conducteur tapé dans « Cdt ✎ »', '@', 'le conducteur']].forEach((x, i) => {
      if (se.getMaxColumns() < x[0] - 1 || plTexte_(se.getRange(1, x[0] - 1).getValue()) !== avant[i]) return;
      if (se.getMaxColumns() < x[0]) se.insertColumnsAfter(se.getMaxColumns(), x[0] - se.getMaxColumns());
      const lu = plTexte_(se.getRange(1, x[0]).getValue());
      if (!lu) {
        se.getRange(1, x[0]).setValue(SR_Q_TITRES[i]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE).setWrap(true);
        se.getRange(2, x[0], Math.max(1, se.getMaxRows() - 1), 1).setNumberFormat(x[3]).setBackground('#FFFFFF');
        try { srLargeur_(se, x[0], 150); } catch (err) { /* largeur par défaut */ }
        faits.push('✅ Onglet ' + SR_ONGLETS.series + ' : colonne ' + x[1] + ' « ' + SR_Q_TITRES[i] + ' » ajoutée tout à droite (' + x[2] + ' de ' + 'PRÉVISION ATELIER' + ').');
      } else if (lu !== SR_Q_TITRES[i]) faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : la colonne ' + x[1] + ' porte déjà autre chose. Vide son titre (ligne 1), puis relance « Vérifier l’atelier » : '
        + 'sans elle, ' + x[4] + ' ne se tape pas dans ' + 'PRÉVISION ATELIER' + '.');
    });
  } catch (err) { faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : les colonnes de la quantité, des heures et du conducteur tapés n’ont pas pu être ajoutées (' + String(err && err.message).slice(0, 80) + ').'); }
  // 0 ter (planning 1.31). La colonne AH « Ordre (ne pas modifier) » : seulement à la suite de AG, et seulement sur une case de titre vide.
  try {
    if (se.getMaxColumns() >= SR_Q.cdt && plTexte_(se.getRange(1, SR_Q.cdt).getValue()) === SR_Q_TITRE_CDT) {
      if (se.getMaxColumns() < SR_O.ordre) se.insertColumnsAfter(se.getMaxColumns(), SR_O.ordre - se.getMaxColumns());
      const lu = plTexte_(se.getRange(1, SR_O.ordre).getValue());
      // prise seulement si TOUTE la colonne est vide (des notes tapées là, sans titre, seraient remplacées par 1, 2, 3…)
      const libre = !lu && se.getRange(1, SR_O.ordre, se.getMaxRows(), 1).getValues().every(r => r[0] === '' || r[0] === null || r[0] === undefined);
      if (libre) {
        se.getRange(1, SR_O.ordre).setValue(SR_ORDRE_TITRE).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE).setWrap(true);
        se.getRange(2, SR_O.ordre, Math.max(1, se.getMaxRows() - 1), 1).setNumberFormat('0');
        try { srLargeur_(se, SR_O.ordre, 70); } catch (err) { /* largeur par défaut */ }
        faits.push('✅ Onglet ' + SR_ONGLETS.series + ' : colonne AH « ' + SR_ORDRE_TITRE + ' » ajoutée tout à droite (elle sert à ranger les séries faites sous les autres, la nuit et à « Vérifier l’atelier »).');
      } else if (lu !== SR_ORDRE_TITRE) faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : la colonne AH contient déjà autre chose' + (lu ? ' (« ' + lu.slice(0, 40) + ' »)' : '') + ' : le programme n’y touche pas. Déplace ce contenu dans une colonne plus à droite pour que TOUTE la colonne AH soit vide (titre et cases), puis relance « Vérifier l’atelier » : sans elle, les séries faites ne sont pas rangées sous les autres.');
    }
  } catch (err) { faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : la colonne « Ordre » n’a pas pu être ajoutée (' + String(err && err.message).slice(0, 80) + ').'); }
  // 0 quater (planning 1.32). La colonne AI « Suite (demandée une fois) » : seulement à la suite de AH, et seulement si TOUTE la colonne est vide.
  try {
    if (se.getMaxColumns() >= SR_O.ordre && plTexte_(se.getRange(1, SR_O.ordre).getValue()) === SR_ORDRE_TITRE) {
      if (se.getMaxColumns() < SR_U.suite) se.insertColumnsAfter(se.getMaxColumns(), SR_U.suite - se.getMaxColumns());
      const lu = plTexte_(se.getRange(1, SR_U.suite).getValue());
      const libre = !lu && se.getRange(1, SR_U.suite, se.getMaxRows(), 1).getValues().every(r => r[0] === '' || r[0] === null || r[0] === undefined);
      if (libre) {
        se.getRange(1, SR_U.suite).setValue(SR_SUITE_TITRE).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE).setWrap(true);
        se.getRange(2, SR_U.suite, Math.max(1, se.getMaxRows() - 1), 1).setNumberFormat('@');
        try { srLargeur_(se, SR_U.suite, 200); } catch (err) { /* largeur par défaut */ }
        faits.push('✅ Onglet ' + SR_ONGLETS.series + ' : colonne AI « ' + SR_SUITE_TITRE + ' » ajoutée tout à droite (ta réponse pour la suite d’une série faite ; une case remplie n’est jamais redemandée).');
      } else if (lu !== SR_SUITE_TITRE) faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : la colonne AI contient déjà autre chose' + (lu ? ' (« ' + lu.slice(0, 40) + ' »)' : '') + ' : le programme n’y touche pas. Déplace ce contenu dans une colonne plus à droite pour que TOUTE la colonne AI soit vide (titre et cases), puis relance « Vérifier l’atelier » : sans elle, la suite d’une série faite n’est pas proposée.');
    }
  } catch (err) { faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : la colonne « Suite » n’a pas pu être ajoutée (' + String(err && err.message).slice(0, 80) + ').'); }
  // … et son réglage, ligne 12 des réglages de RÉGLAGES ATELIER (colonnes M et N), seulement si les deux cases sont vides
  try {
    const re = ss.getSheetByName(SR_ONGLETS.reglages), R = SR_SUITE_REGLAGE;
    if (re && re.getMaxColumns() >= R.col + 1 && re.getMaxRows() >= R.lig && plTexte_(re.getRange(SR_R.ligTitres, R.col).getValue())) {
      const la = re.getRange(R.lig, R.col, 1, 2).getValues()[0].map(plTexte_);
      if (!la[0] && !la[1]) {
        re.getRange(R.lig, R.col, 1, 2).setValues([[R.titre, R.defaut]]);
        faits.push('✅ ' + SR_ONGLETS.reglages + ' : réglage « ' + R.debut + ' » ajouté (ligne ' + R.lig + ', colonnes M et N) = ' + R.defaut + '.');
      } else if (plNorm_(la[0]).indexOf(plNorm_(R.debut)) !== 0) faits.push('⚠ ' + SR_ONGLETS.reglages + ' : la ligne ' + R.lig + ' (colonnes M et N) est déjà occupée (« ' + (la[0] || la[1]).slice(0, 30) + ' ») : le réglage « ' + R.debut + ' » n’y est pas posé. Libère cette ligne, puis relance « Vérifier l’atelier » : sans lui, aucune suite n’est proposée.');
    }
  } catch (err) { faits.push('⚠ ' + SR_ONGLETS.reglages + ' : le réglage « ' + SR_SUITE_REGLAGE.debut + ' » n’a pas pu être ajouté (' + String(err && err.message).slice(0, 80) + ').'); }
  let titres = 0;
  try {
    const lus = se.getRange(1, 1, 1, SR_C.nb).getValues()[0];
    const avantT = srEntetes_(SR_TITRES_AVANT);
    srEntetes_().forEach((t, i) => { if (t !== avantT[i] && plTexte_(lus[i]) === avantT[i]) { se.getRange(1, i + 1).setValue(t); titres++; } });
  } catch (err) { faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : les titres n’ont pas pu être mis à jour (' + String(err && err.message).slice(0, 80) + ').'); }
  if (titres) faits.push('✅ Onglet ' + SR_ONGLETS.series + ' : ' + titres + ' titre(s) mis à jour (« écrit par le programme », « Temps réalisé (heures) », « Portes commandées », « Vitrage commandé », « Matériaux (ne sert plus) »).');
  let deja = false;
  try { deja = se.getProtections(SpreadsheetApp.ProtectionType.RANGE).some(p => p.getDescription() === SR_PROTECTION_SUIVI); } catch (err) { deja = false; }
  if (deja) return faits;
  try {
    const large = Math.min(SR_X.nb, se.getMaxColumns()), n = Math.max(1, se.getMaxRows() - 1), grises = [];
    for (let c = 1; c <= large; c++) if (srBlanches_().indexOf(c) < 0) grises.push(c);
    srGroupes_(grises).forEach(g => se.getRange(2, g[0], n, g[1]).setBackground(SR_FOND_PROGRAMME));
    srGroupes_(srBlanches_().filter(c => c <= large)).forEach(g => se.getRange(2, g[0], n, g[1]).setBackground('#FFFFFF'));
    try { se.hideColumns(SR_C.materiaux); } catch (err) { console.error('srgSuivi_, colonne cachée :', err && err.message); }
    // un seul avertissement par groupe de colonnes qui n'en a pas déjà un (le numéro, les colonnes techniques et la prévision en ont un)
    srGroupes_(grises.filter(c => c !== SR_C.numero && c !== SR_C.ref && c !== SR_C.semaines && !(c >= SR_P.heures && c <= SR_P.reste)))
      .forEach(g => se.getRange(1, g[0], se.getMaxRows(), g[1]).protect().setDescription(SR_PROTECTION_SUIVI).setWarningOnly(true));
    faits.push('✅ Onglet ' + SR_ONGLETS.series + ' : c’est maintenant un onglet de SUIVI. Les colonnes à remplir sont sur fond blanc (opérateur, temps réalisé, commandes, « Faite le », remarque) ; '
      + 'les autres sont grisées, avec un avertissement si on y tape. La colonne « Matériaux » est cachée (elle ne sert plus).');
  } catch (err) { faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : la présentation du suivi est incomplète (' + String(err && err.message).slice(0, 80) + ').'); }
  return faits;
}
// ══════════════════════════════════════════════════════════
// PLANNING 1.32 (demande de Franck du 18/12/2026) — LA SUITE D'UNE SÉRIE FAITE (« Gaines techniques » → « Vantaux GT »)
// Quand FRANCK note faite une série dont le type a une suite (réglage de la ligne 12), la colonne AI de SÉRIES reçoit
// « à demander : Vantaux GT ». La question est montrée en haut de À COMMANDER (Commandes.gs) ; la réponse est écrite ici :
// « série prévue : Vantaux GT (18/12/2026) », « commande : … », « rien : … ». UNE CASE AI REMPLIE N'EST JAMAIS REDEMANDÉE.
// Jamais la nuit, jamais à « Vérifier l'atelier », jamais quand l'appli écrit : seuls les gestes de Franck appellent srgSuitesGeste_.
// ══════════════════════════════════════════════════════════
// Ce que dit une case AI : null (vide), ou { quoi: 'aDemander' | 'serie' | 'commande' | 'rien' | 'autre', vers (le type suivant), le (ISO) }
function srSuiteLue_(texte) {
  const t = plTexte_(texte);
  if (!t) return null;
  const x = /^(.+?)\s*:\s*(.+?)(?:\s*\((\d{2})\/(\d{2})\/(\d{4})\))?$/.exec(t);
  const quoi = x ? Object.keys(SR_SUITE_MOTS).filter(k => plNorm_(SR_SUITE_MOTS[k]) === plNorm_(x[1]))[0] : '';
  return quoi ? { quoi: quoi, vers: plTexte_(x[2]), le: x[3] ? x[5] + '-' + x[4] + '-' + x[3] : '' } : { quoi: 'autre', vers: '', le: '' };
}
function srSuiteTexte_(quoi, vers, iso) { return SR_SUITE_MOTS[quoi] + ' : ' + vers + (iso ? ' (' + iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) + ')' : ''); }
// Le réglage lu : « Gaines techniques → Vantaux GT ; Autre type → Type suivant ». types = les noms de la liste des types.
// Rend { regles: [{ de, vers, inconnu }], problemes }. inconnu : le type suivant n'est pas dans la liste (rien n'est inventé).
function srSuitesRegles_(texte, types) {
  const regles = [], problemes = [], nom = t => (types || []).filter(y => plNorm_(y) === plNorm_(t))[0] || '';
  String(texte === null || texte === undefined ? '' : texte).split(/[;\n]/).map(plTexte_).filter(Boolean).forEach(m => {
    const x = /^(.+?)\s*(?:→|=>|->|>)\s*(.+)$/.exec(m);
    if (!x) { problemes.push('« ' + m.slice(0, 40) + ' » n’est pas lisible (attendu : ' + SR_SUITE_REGLAGE.defaut + ')'); return; }
    const de = nom(x[1]), vers = nom(x[2]);
    if (/\(\d{2}\/\d{2}\/\d{4}\)\s*$/.test(plTexte_(x[2]))) { problemes.push('le type suivant « ' + plTexte_(x[2]).slice(0, 40) + ' » ne peut pas finir par une date entre parenthèses'); return; }
    if (!de) { problemes.push('le type « ' + plTexte_(x[1]).slice(0, 40) + ' » n’est pas dans la liste des types (colonne E)'); return; }
    if (regles.some(r => plNorm_(r.de) === plNorm_(de))) { problemes.push('le type « ' + de + ' » est écrit deux fois : seule la première règle compte'); return; }
    if (vers && plNorm_(vers) === plNorm_(de)) { problemes.push('« ' + de + ' » ne peut pas être sa propre suite'); return; }
    if (!vers) problemes.push('le type suivant « ' + plTexte_(x[2]).slice(0, 40) + ' » n’est pas dans la liste des types (colonne E) : ajoute-le, sinon la suite de « ' + de + ' » n’est pas proposée');
    regles.push({ de: de, vers: vers || plTexte_(x[2]).slice(0, 60), inconnu: !vers });
  });
  return { regles: regles, problemes: problemes };
}
function srgSuitesRegles_(ss) {
  const vide = { regles: [], problemes: [], pose: false }, R = SR_SUITE_REGLAGE;
  const sh = ss.getSheetByName(SR_ONGLETS.reglages);
  if (!sh || sh.getMaxColumns() < R.col + 1 || sh.getMaxRows() < R.lig) return vide;
  const v = sh.getRange(R.lig, R.col, 1, 2).getValues()[0];
  if (plNorm_(v[0]).indexOf(plNorm_(R.debut)) !== 0) return vide;
  const r = srSuitesRegles_(v[1], srgReglages_(ss).types.map(x => x.type));
  return { regles: r.regles, problemes: r.problemes.map(p => 'réglage « ' + R.debut + ' » (ligne ' + R.lig + ', colonne N) : ' + p), pose: true };
}
// UN GESTE DE FRANCK vient de toucher « Faite » sur ces lignes de SÉRIES (numéros de ligne du Sheet). Chaque ligne est relue.
//   faite, type avec une suite, case AI vide      → « à demander : Vantaux GT » (la question est posée, une seule fois) ;
//   plus faite, case AI encore « à demander »      → la case est vidée (la question n'a plus lieu d'être ; rien n'avait été créé).
// Une case AI qui porte une réponse n'est jamais touchée. Rend les messages à dire.
function srgSuitesGeste_(ss, sh, lignes) {
  const messages = [];
  if (!sh || !lignes || !lignes.length) return messages;
  if (sh.getMaxColumns() < SR_U.suite || plTexte_(sh.getRange(1, SR_U.suite).getValue()) !== SR_SUITE_TITRE) {
    // la colonne « Suite » n'est pas encore posée (« Vérifier l'atelier » pas lancé depuis le recollage) : le dire, plutôt que de se taire
    const de = plNorm_(SR_SUITE_REGLAGE.defaut.split('→')[0]), nb = Math.min(sh.getMaxColumns(), Math.max(SR_C.faiteLe, SR_C.etat, SR_C.type));
    const une = lignes.filter(l => l >= 2).slice(0, 50).some(l => {
      const r = sh.getRange(l, 1, 1, nb).getValues()[0];
      return plNorm_(r[SR_C.type - 1]) === de && (plNorm_(r[SR_C.etat - 1]) === plNorm_(SR_ETATS.faite) || !!srIso_(r[SR_C.faiteLe - 1]));
    });
    if (une) messages.push('La suite d’une série faite n’est pas encore en service : lance le menu Planning Loué → Vérifier l’atelier, puis efface et retape « Faite ».');
    return messages;
  }
  const regles = srgSuitesRegles_(ss).regles;
  lignes.filter((l, k, t) => l >= 2 && t.indexOf(l) === k).slice(0, 50).forEach(l => {
    const r = sh.getRange(l, 1, 1, SR_U.suite).getValues()[0], lu = srLireNumero_(r[SR_C.numero - 1]);
    if (!lu || lu.reste) return;
    const etat = plNorm_(r[SR_C.etat - 1]), cellule = plTexte_(r[SR_U.suite - 1]), s = srSuiteLue_(cellule);
    if (etat === plNorm_(SR_ETATS.annulee) || etat === plNorm_(SR_ETATS.aValider)) return;
    const faite = etat === plNorm_(SR_ETATS.faite) || !!srIso_(r[SR_C.faiteLe - 1]);
    if (!faite) {
      if (s && s.quoi === 'aDemander') { sh.getRange(l, SR_U.suite).setValue(''); messages.push(lu.numero + ' n’est plus faite : la question de sa suite est retirée.'); }
      return;
    }
    if (cellule) return;                                    // déjà demandée, ou déjà répondue : jamais deux fois
    const regle = regles.filter(x => plNorm_(x.de) === plNorm_(r[SR_C.type - 1]))[0];
    if (!regle) return;
    if (regle.inconnu) { messages.push(lu.numero + ' est faite. Sa suite « ' + regle.vers + ' » n’est pas proposée : ce type n’est pas dans la liste des types de ' + SR_ONGLETS.reglages + ' (colonne E). Ajoute-le, puis efface et retape « Faite ».'); return; }
    sh.getRange(l, SR_U.suite).setNumberFormat('@').setValue(srSuiteTexte_('aDemander', regle.vers, ''));
    messages.push(lu.numero + ' est faite : que fait-on de la suite « ' + regle.vers + ' » ? Réponds dans l’onglet À COMMANDER, tout en haut (SUITES À DONNER).');
  });
  return messages;
}
// Les suites d'après le registre lu : { ouvertes: [{ numero, chantier, type, precision, vers, qte, cdt, semaine, faiteLe }], reponses: { numéro: srSuiteLue_ } }.
// null si la colonne AI n'est pas posée (rien n'est alors montré ni retiré dans À COMMANDER).
function srSuitesVues_(reg) {
  if (!reg || !reg.aSuite) return null;
  const ouvertes = [], reponses = {};
  reg.lignes.forEach((r, i) => {
    const s = srSuiteLue_(reg.suites[i]), lu = s ? srLireNumero_(r[SR_C.numero - 1]) : null;
    if (!lu || lu.reste) return;
    if (s.quoi !== 'aDemander') { if (!reponses[lu.numero]) reponses[lu.numero] = s; return; }
    if (plNorm_(r[SR_C.etat - 1]) === plNorm_(SR_ETATS.annulee) || ouvertes.some(x => x.numero === lu.numero)) return;
    // la quantité : celle qui est tapée (colonne AE), sinon celle de la fiche (les vitrages et les oculus ne sont pas des pièces)
    let qte = typeof paQteTapee_ === 'function' ? paQteTapee_((reg.qtes || [])[i]) : '';
    if (!qte && typeof pvQuantites_ === 'function') { let n = 0; pvQuantites_(r[SR_P.quantites - 1]).morceaux.forEach(m => { if (!m.vitrages && !m.oculus && m.quantite) n += m.quantite; }); qte = n >= 1 && n <= 9999 && Math.round(n) === n ? n : ''; }
    ouvertes.push({ numero: lu.numero, chantier: plTexte_(r[SR_C.chantier - 1]), type: plTexte_(r[SR_C.type - 1]), precision: plTexte_(r[SR_P.precision - 1]), vers: s.vers, qte: qte || '',
      cdt: plTexte_((reg.cdts || [])[i]), semaine: plTexte_(r[SR_C.semaine - 1]), faiteLe: srIso_(r[SR_C.faiteLe - 1]) || '' });
  });
  return { ouvertes: ouvertes, reponses: reponses };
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
const FR_VERSION = 'Fournisseurs 1.1';
const FR_TITRES = ['Fournisseur', 'Famille(s)', 'Contact(s)', 'Adresse mail', 'Téléphone', 'Mode de commande', 'Délai habituel (semaines)', 'À consulter', 'Remarque'];
const FR_C = { nom: 1, familles: 2, contacts: 3, mail: 4, tel: 5, mode: 6, delai: 7, consulter: 8, remarque: 9, nb: 9 };
const FR_MODES = ['bon joint', 'texte du mail', 'site', 'devis signé'];
// (planning 1.20) les DEUX côtés sont comparés sans accents, sans majuscules et sans espaces insécables : avant, « devis signé » tapé
// perdait son accent, pas celui de la liste — il était toujours refusé
function frModeConnu_(mode) {
  const net = v => plNorm_(String(v === null || v === undefined ? '' : v).replace(/[\u00a0\u2007\u202f]/g, ' '));
  return FR_MODES.some(m => net(m) === net(mode));
}
const FR_LIGNES_MAX = 500;         // lignes lues dans FOURNISSEURS, au plus

// ── Les règles (aucun service de Google) ──
// Les familles d'une case : « Panneaux et chants, Bois massif » → ['Panneaux et chants', 'Bois massif'] (séparées par une virgule,
// un point-virgule ou un retour à la ligne ; « et » ne sépare pas : « Panneaux et chants » est UNE famille)
function frFamilles_(texte) {
  return String(texte === null || texte === undefined ? '' : texte).split(/[,;\n]+/).map(plTexte_).filter((f, k, t) => f && t.indexOf(f) === k);
}
// Lot 17 — LE DÉLAI HABITUEL (colonne « Délai habituel (semaines) ») : un nombre de semaines (« 6 », « 6,5 »), ou un délai par
// famille, en semaines entières (« Portes 6, Vitrage 3 »). Rend { defaut: nombre ou null, parFamille: { portes: 6 }, probleme }.
// « Portes 6,5 » est ambigu (la virgule sépare les familles) : rien n'est retenu, et c'est dit.
function frDelais_(texte) {
  const r = { defaut: null, parFamille: {}, probleme: '' }, bon = n => n > 0 && n <= 60;
  if (typeof texte === 'number') { if (bon(texte)) r.defaut = texte; else if (texte) r.probleme = String(texte); return r; }
  const t = plTexte_(texte);
  if (!t) return r;
  if (/^\d+([.,]\d+)?$/.test(t)) { const n = Number(t.replace(',', '.')); if (bon(n)) r.defaut = n; else r.probleme = t; return r; }
  t.split(/[,;\n]+/).map(plTexte_).filter(Boolean).forEach(m => {
    const x = /^([^\d]*[A-Za-zÀ-ÿ][^\d:=]*?)\s*[:=]?\s*(\d{1,2})$/.exec(m);
    if (!x || !bon(Number(x[2])) || r.parFamille[plNorm_(x[1])] !== undefined) { r.probleme = r.probleme || m; return; }
    r.parFamille[plNorm_(x[1])] = Number(x[2]);
  });
  if (r.probleme) r.parFamille = {};
  return r;
}
// Le délai habituel d'un fournisseur de l'index pour une famille : celui de la famille, sinon le délai général ; null si rien
function frDelaiPour_(f, famille) {
  const d = f && f.delais;
  if (!d) return null;
  const k = plNorm_(famille);
  return k && d.parFamille[k] !== undefined ? d.parFamille[k] : d.defaut;
}
// Une adresse mail a-t-elle la forme d'une adresse ? (plusieurs adresses : séparées par une virgule, un point-virgule ou un espace)
function frMailsMalEcrits_(texte) {
  return plTexte_(texte).split(/[\s,;]+/).filter(a => a && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(a));
}
// L'index des fournisseurs. lignes = FOURNISSEURS sans les titres (9 colonnes) ; familles = la liste de RÉGLAGES ATELIER.
// Rend { parNom: { 'fournisseur a': { nom, familles: [...], consulter, ligne, delais: frDelais_ } }, nb, problemes: [textes pour Franck] }.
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
    if (mode && !frModeConnu_(mode)) problemes.push(ou + 'le mode de commande « ' + mode.slice(0, 30) + ' » n’est pas dans la liste (' + FR_MODES.join(', ') + ').');
    if (frMailsMalEcrits_(r[FR_C.mail - 1]).length) problemes.push(ou + 'l’adresse mail semble mal écrite.');
    const delais = frDelais_(r[FR_C.delai - 1]);
    if (delais.probleme) problemes.push(ou + 'le délai habituel « ' + delais.probleme.slice(0, 25) + ' » n’est pas lisible (un nombre de semaines, ou par famille : « Portes 6, Vitrage 3 »).');
    Object.keys(delais.parFamille).forEach(k => { if (!cdFamilleConnue_(cdFamille_(k, familles), familles)) problemes.push(ou + 'délai habituel : la famille « ' + k.slice(0, 30) + ' » n’est pas dans la liste de RÉGLAGES ATELIER.'); });
    parNom[cle] = { nom: nom, familles: lues, consulter: cdVrai_(r[FR_C.consulter - 1]), ligne: ligne, delais: delais };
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

// ─────────────── Prevision.gs ───────────────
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
const PV_R = { colReglage: 13, colValeur: 14, ligHeures: 7, ligPoint: 8, ligDestinataires: 9, ligPentecote: 10, ligVendredi: 11, colTranche: 18, colHeures: 19, colFin: 19, max: 40 };
const PV_REGLAGE_HEURES = 'Prévision de charge : heures de travail par jour';
const PV_REGLAGE_POINT = 'Point atelier du lundi (mail à 7 h) : oui ou non';
// Décision de Franck du 09/12/2026 : ceux qui reçoivent le point du lundi sont un réglage du Sheet (comme « Adresses de la
// direction » dans l'appli), plus une propriété du programme. Aucune adresse n'est écrite dans le code.
// (planning 1.7) « non » : le vendredi n'est pas un jour de fabrication (compté comme un jour non travaillé : pas dans les jours
// disponibles, sauté par « Placer une série », refusé dans PRÉVISION ATELIER). Ligne absente (avant l'installation) : comme avant, « oui ».
const PV_REGLAGE_VENDREDI = 'Fabrication à l’atelier le vendredi : oui ou non';
const PS_VENDREDI = 'Vendredi sans fabrication';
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
// LES HEURES PRÉVUES D'UNE SÉRIE. s = { heuresFiche, quantites, calcul, heuresTapees } (tels que lus dans SÉRIES).
// (planning 1.16) les heures tapées dans « Heures ✎ » (colonne AF) l'emportent sur tout le reste ; vides, rien ne change.
// Rend { heures: nombre ou null, source: 'fiche' | 'forfait' | '', pourquoi: la raison quand rien n'est calculable }.
// Jamais de chiffre inventé ni de somme partielle : une épaisseur qui manque, une tranche sans heures → null, et la raison.
function pvHeures_(s, forfaits) {
  const mode = plNorm_(s.calcul), fiche = pvNombre_(s.heuresFiche), aFiche = plTexte_(s.heuresFiche) !== '', aQuantites = plTexte_(s.quantites) !== '';
  const rien = pourquoi => ({ heures: null, source: '', pourquoi: pourquoi });
  const tapees = s.heuresTapees instanceof Date ? null : pvNombre_(s.heuresTapees);
  if (tapees !== null && tapees > 0) return { heures: tapees, source: 'tapées', pourquoi: '' };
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
// ── Les jours (planning 1.6 : venus de Placer.gs, pour servir aux deux programmes) ──
const PS_JOURS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'];
function psJourSemaine_(iso) { return (plDate_(iso).getUTCDay() + 6) % 7; }                 // 0 = lundi
function psJour_(iso) { return PS_JOURS[psJourSemaine_(iso)] + ' ' + iso.slice(8, 10) + '/' + iso.slice(5, 7); }
// Le dimanche de Pâques d'une année (calcul de Meeus, calendrier grégorien)
function psPaques_(annee) {
  const a = annee % 19, b = Math.floor(annee / 100), c = annee % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mois = Math.floor((h + l - 7 * m + 114) / 31), jour = ((h + l - 7 * m + 114) % 31) + 1;
  return annee + '-' + plDeux_(mois) + '-' + plDeux_(jour);
}
// Le nom du jour férié (France métropolitaine), ou ''. o.pentecoteTravaille (réglage de Franck) : le lundi de Pentecôte n'est pas férié.
// o.vendrediFerme (réglage de Franck, planning 1.7) : un vendredi est rendu comme un jour non travaillé (« Vendredi sans fabrication »).
function psFerie_(iso, o) {
  const annee = Number(iso.slice(0, 4)), paques = psPaques_(annee), f = {};
  [['01-01', 'Jour de l’an'], ['05-01', 'Fête du travail'], ['05-08', '8 mai'], ['07-14', '14 juillet'], ['08-15', 'Assomption'],
    ['11-01', 'Toussaint'], ['11-11', '11 novembre'], ['12-25', 'Noël']].forEach(x => { f[annee + '-' + x[0]] = x[1]; });
  f[plDecaler_(paques, 1)] = 'Lundi de Pâques'; f[plDecaler_(paques, 39)] = 'Ascension';
  if (!(o && o.pentecoteTravaille === true)) f[plDecaler_(paques, 50)] = 'Lundi de Pentecôte';
  return f[iso] || (o && o.vendrediFerme === true && psJourSemaine_(iso) === 4 ? PS_VENDREDI : '');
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
// (planning 1.11 : cette règle sert aussi à « Placer une série » ; elle était dans PrevisionAtelier.gs)
// AJOUTER une série dans une case d'atelier. tache = le titre du bloc (« Huisseries ») ou '' ; ligneSerie = « B0012 Huiss. 901 ».
// Mêmes règles que « Placer une série » : la case vide reçoit le bloc ; une case qui ne contient que le titre resté seul reçoit la
// série dessous ; après une demi-absence, le bloc est écrit dessous ; sinon AU-DESSUS (ce qui y était ne devient pas son titre).
// Une case qui contient déjà la série n'est pas touchée.
function paAjouter_(avant, tache, ligneSerie, numero, registre) {
  const lignes = plMorceaux_(avant);
  // (planning 1.13) déjà là, y compris sous son étiquette « ⏳ » (le registre dit à quelle série elle renvoie)
  if (lignes.some(l => { const s = srSerieDe_(l, registre), lu = srLireNumero_(l); return (!!s && s.numero === numero) || (!!lu && lu.numero === numero); })) return lignes.join('\n');
  const bloc = tache ? [tache, ligneSerie] : [ligneSerie];
  if (!lignes.length) return bloc.join('\n');
  // (planning 1.11) le même titre est déjà dans la case, avec ses séries : la série se range dessous, le titre n'est écrit qu'une fois
  if (tache) {
    const i = lignes.findIndex((l, k) => plNorm_(l) === plNorm_(tache) && plEstTitre_(l) && !srSerieDe_(l, registre) && lignes[k + 1] !== undefined && !!srSerieDe_(lignes[k + 1], registre));
    if (i > -1) {
      let k = i + 1;
      while (k < lignes.length && srSerieDe_(lignes[k], registre)) k++;
      lignes.splice(k, 0, ligneSerie);
      return lignes.join('\n');
    }
  }
  if (tache && lignes.length === 1 && plNorm_(lignes[0]) === plNorm_(tache)) return bloc.join('\n');
  const c = pvCase_(avant, registre);
  return (c.series.length || c.autre ? bloc.concat(lignes) : lignes.concat(bloc)).join('\n');
}
// LA CHARGE. semaines = [{ lundi, atelier: [{ nom, jours[5] }] }] : toutes les semaines où les séries sont placées ;
// heuresDe = { 'B0012': heures prévues (nombre) ou null } ; registre = { numéro: série } ; heuresJour.
// Règles :
//   - la journée d'un gars, moins son absence, est partagée à parts égales entre ce qui est écrit dans sa case
//     (chaque série, et « autre chose » s'il y en a) ;
//   - les heures d'une série sont réparties sur toutes ses parts de case, au prorata ; (planning 1.6) une case ne compte jamais
//     plus que sa part de journée : une série de 3 jours placée sur UN jour charge le gars d'un jour, les 2 autres restent « à placer » ;
//   - une série sans heures prévues, ou autre chose qu'une série, compte pour le temps de sa part de journée.
//   - (planning 1.6) ferie = iso → nom du jour férié ou '' : un jour férié compte comme une absence, même s'il n'est pas tapé
//     dans la case (personne n'est disponible ; une série écrite ce jour-là ne compte pas dans ses jours placés).
// Rend { poids: { numéro: jours placés }, parSemaine: { lundi: { gars: [{ nom, heures, jours, dispo, reste }], total: {…, sansHeures } } } }.
function pvCharge_(semaines, heuresDe, registre, heuresJour, ferie) {
  const poids = {}, parSemaine = {};
  const lues = (semaines || []).map(s => ({ lundi: s.lundi, gars: (s.atelier || []).map(g => ({ nom: plTexte_(g.nom), cases: (g.jours || []).map((v, j) => {
    const c = pvCase_(v, registre), f = ferie ? ferie(plDecaler_(s.lundi, j)) : '';
    // un vendredi sans fabrication (réglage, planning 1.7) : pas un jour disponible ; ce qui y est DÉJÀ écrit reste compté (« 5/4 » se voit)
    if (f === PS_VENDREDI) c.ferme = true;
    else if (f) c.absence = 1;
    return c;
  }) })) }));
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
        absence += c.ferme ? 1 : c.absence;
        if (c.autre) heures += c.part * heuresJour;
        c.series.forEach(num => {
          const h = heuresDe ? heuresDe[num] : null;
          if (typeof h === 'number' && h > 0 && poids[num] > 0) heures += Math.min(h * c.part / poids[num], c.part * heuresJour);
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
function pvgReglages_(ss) { return plMemo_('pvReglages', () => pvgReglagesLus_(ss)); }      // (une seule lecture par frappe dans PRÉVISION ATELIER)
function pvgReglagesLus_(ss) {
  const r = { heuresJour: PV_HEURES_JOUR, point: false, destinataires: pvAdresses_(''), pentecoteTravaille: false, vendrediFerme: false, forfaits: pvForfaits_([]), problemes: [] };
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
  // le vendredi : fermé seulement si la ligne du réglage existe (installée, avec SON libellé) et ne dit pas « oui »
  const libelleV = plTexte_((v[PV_R.ligVendredi - SR_R.lig1] || [])[0]), valeurV = plTexte_(reglage(PV_R.ligVendredi));
  if (plNorm_(libelleV) === plNorm_(PV_REGLAGE_VENDREDI)) {
    r.vendrediFerme = !pvOui_(reglage(PV_R.ligVendredi));
    if (valeurV && r.vendrediFerme && !/^(false|faux|non|n|0)$/i.test(valeurV)) r.problemes.push('RÉGLAGES ATELIER : « Fabrication à l’atelier le vendredi » n’est pas lisible (' + valeurV.slice(0, 12)
      + ') : écris oui ou non. En attendant, le vendredi n’est pas compté comme un jour de fabrication.');
  } else if (libelleV) r.problemes.push('RÉGLAGES ATELIER : la ligne ' + PV_R.ligVendredi + ' (colonne M) porte autre chose que le réglage « ' + PV_REGLAGE_VENDREDI
    + ' » : il n’est pas lu, le vendredi est compté comme un jour de fabrication. Libère cette ligne, puis relance « Installer les séries d’atelier ».');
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
    const p = pvHeures_({ heuresFiche: cel(r, SR_P.heuresFiche), quantites: cel(r, SR_P.quantites), calcul: cel(r, SR_P.calcul), type: cel(r, SR_C.type),
      heuresTapees: (reg.heuresTapees || [])[i] }, regl.forfaits);
    const heures = p.heures === null ? null : pvDixieme_(p.heures);
    if (numero && heuresDe[numero] === undefined) heuresDe[numero] = heures;
    // (planning 1.12) une série tapée dans le planning, placée avant son numéro : ses heures comptent dans la charge, sous son étiquette
    if (!numero && reg.etiquettes) { const e = srEtiquetteDeRef_(cel(r, SR_C.ref)); if (e && reg.etiquettes[e] && reg.etiquettes[e].attente && reg.etiquettes[e].ligne === i + 2) heuresDe[e] = heures; }
    // planning 1.6 : jours, quantités et signal « matériel » (le « ⚠ » des deux cases de commande) servent à l'onglet PRÉVISION ATELIER
    const alerte = c => typeof CD_ALERTE !== 'undefined' && plTexte_(cel(r, c)).charAt(0) === CD_ALERTE;
    const serie = { numero: numero, etat: cel(r, SR_C.etat), semaine: cel(r, SR_C.semaine), heures: heures, jours: heures === null ? '' : pvJours_(heures, hpj), places: 0, reste: null,
      quantites: cel(r, SR_P.quantites), materiel: alerte(SR_X.suiviPortes) || alerte(SR_X.suiviVitrage) };      // planning 1.9 : le rappel est dans les colonnes de suivi
    series.push(serie);
    voulues.push({ ligne: i + 2, numero: numero, serie: serie, pourquoi: heures === null ? p.pourquoi : '', heures: heures === null ? (p.pourquoi ? '? ' + p.pourquoi : '') : heures, jours: heures === null ? '' : pvJours_(heures, hpj) });
    // une série placée dans les semaines relues, commencée plus tôt : ses semaines plus anciennes comptent dans la répartition
    if (numero && placements && placements[numero]) srCodes_(cel(r, SR_C.semaines)).forEach(c => { if (c < lues.premiere) anciennes[c] = true; });
  });
  const vieilles = Object.keys(anciennes).sort().slice(-PV_ANCIENNES_MAX).map(code => {
    const sh = ss.getSheetByName(code), nb = sh ? sh.getLastRow() : 0;
    return nb >= PL_S.lig1 ? plLireSemaine_(sh.getRange(1, 1, nb, PL_S.nbCol).getValues()) : null;
  }).filter(Boolean);
  const ferie = iso => psFerie_(iso, { pentecoteTravaille: regl.pentecoteTravaille === true, vendrediFerme: regl.vendrediFerme === true });
  const charge = pvCharge_(vieilles.concat(lues.semaines), heuresDe, reg.parNumero, hpj, ferie);
  // 1. SÉRIES : heures, jours, jours placés
  //    Écrites EN UN SEUL BLOC (les trois colonnes, toutes les lignes) dès qu'une cellule change : un changement de forfait peut
  //    toucher tout le registre, et une écriture case par case ne tiendrait pas dans le temps d'une frappe.
  // La colonne « Reste à placer » n'est écrite que si elle porte SON titre (posé par l'installation) : une colonne que Franck
  // aurait ajoutée lui-même à cet endroit n'est jamais écrasée.
  let avecReste = false;
  try { avecReste = reg.sh.getMaxColumns() >= SR_P.reste && plTexte_(reg.sh.getRange(1, SR_P.reste).getValue()) === SR_P_TITRES[SR_P.reste - SR_P.heuresFiche]; } catch (err) { avecReste = false; }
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
  // (planning 1.6 : la charge n'est plus écrite à droite de chaque semaine ; elle est rendue, et dessinée dans PRÉVISION ATELIER)
  return { ecrites: ecrites, remarques: remarques, series: series, charge: charge, heuresJour: hpj };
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
      se.getRange(2, SR_P.precision, n, 1).setNumberFormat('@'); srLargeur_(se, SR_P.precision, 220);
      se.getRange(2, SR_P.calcul, n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList([PV_MODES.fiche, PV_MODES.forfait], true).setAllowInvalid(true).build());
      [[SR_P.heuresFiche, 110], [SR_P.quantites, 150], [SR_P.calcul, 110], [SR_P.heures, 110], [SR_P.jours, 100], [SR_P.places, 100], [SR_P.reste, 100]].forEach(x => srLargeur_(se, x[0], x[1]));
      se.getRange(1, SR_P.heures, se.getMaxRows(), 4).protect().setDescription('Séries : prévision de charge, écrite par le programme').setWarningOnly(true);
    } catch (err) { faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : présentation de la prévision incomplète (' + err.message + ').'); }
    faits.push('✅ Onglet ' + SR_ONGLETS.series + ' : les huit colonnes de la prévision de charge sont ajoutées à droite (heures de la fiche, quantités, calcul ; heures, jours, jours placés, reste à placer ; précision).');
  } else if (se) {
    // lot 19 : un onglet installé avant reçoit sa septième colonne (« Reste à placer ») si la place est libre ; rien d'autre n'est touché
    const titreReste = SR_P_TITRES[SR_P.reste - SR_P.heuresFiche], lu = se.getMaxColumns() >= SR_P.reste ? plTexte_(se.getRange(1, SR_P.reste).getValue()) : '';
    if (!lu) {
      const manque = SR_P.reste - se.getMaxColumns();
      if (manque > 0) se.insertColumnsAfter(se.getMaxColumns(), manque);
      se.getRange(1, SR_P.reste).setValue(titreReste).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE).setWrap(true);
      try { se.getRange(2, SR_P.reste, Math.max(1, se.getMaxRows() - 1), 1).setNumberFormat('0.##'); srLargeur_(se, SR_P.reste, 100); } catch (err) { /* présentation seulement */ }
      faits.push('✅ Onglet ' + SR_ONGLETS.series + ' : la colonne « Reste à placer » est ajoutée à droite de « Jours placés ».');
    } else if (lu !== titreReste) {
      faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : la colonne à droite de « Jours placés » est déjà occupée (« ' + lu.slice(0, 30) + ' ») : le « Reste à placer » n’y est pas écrit. Déplace cette colonne plus à droite, puis relance l’installation.');
    } else faits.push('• Onglet ' + SR_ONGLETS.series + ' : les colonnes de la prévision y sont déjà.');
    // planning 1.7 : la huitième colonne, « Précision », si la place est libre
    const titreP = SR_P_TITRES[SR_P.precision - SR_P.heuresFiche], luP = se.getMaxColumns() >= SR_P.precision ? plTexte_(se.getRange(1, SR_P.precision).getValue()) : '';
    if (!luP) {
      const manqueP = SR_P.precision - se.getMaxColumns();
      if (manqueP > 0) se.insertColumnsAfter(se.getMaxColumns(), manqueP);
      se.getRange(1, SR_P.precision).setValue(titreP).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE).setWrap(true);
      try { se.getRange(2, SR_P.precision, Math.max(1, se.getMaxRows() - 1), 1).setNumberFormat('@'); srLargeur_(se, SR_P.precision, 220); } catch (err) { /* présentation seulement */ }
      faits.push('✅ Onglet ' + SR_ONGLETS.series + ' : la colonne « Précision (bâtiment, étage, zone) » est ajoutée à droite de « Reste à placer » (l’appli la remplit pour les nouvelles fiches ; tape-la pour les séries déjà là).');
    } else if (luP !== titreP) {
      faits.push('⚠ Onglet ' + SR_ONGLETS.series + ' : la colonne à droite de « Reste à placer » est déjà occupée (« ' + luP.slice(0, 30) + ' ») : la « Précision » n’y est pas écrite. Déplace cette colonne plus à droite, puis relance l’installation.');
    }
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
      [PV_R.ligPentecote, PV_REGLAGE_PENTECOTE, 'non'], [PV_R.ligVendredi, PV_REGLAGE_VENDREDI, 'non']].forEach(x => {
      const dejaLa = plTexte_(re.getRange(x[0], PV_R.colReglage).getValue());
      if (dejaLa && x[0] === PV_R.ligVendredi && plNorm_(dejaLa) !== plNorm_(x[1])) faits.push('⚠ ' + SR_ONGLETS.reglages + ' : la ligne ' + x[0] + ' (colonne M) est déjà occupée (« ' + dejaLa.slice(0, 30)
        + ' ») : le réglage « ' + x[1] + ' » n’y est pas posé. Libère cette ligne, puis relance l’installation.');
      if (dejaLa) return;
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

// ─────────────── PrevisionAtelier.gs ───────────────
// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — lot 20 : L'ONGLET « PRÉVISION ATELIER » (demande de Franck du 09/12/2026, planning 1.6)
//
// UN SEUL ONGLET pour piloter l'atelier, à la place des trois zones qui étaient à droite des semaines :
//   - une ligne par série à faire (à planifier, planifiée, en cours), triée par délai ;
//   - une colonne par jour ouvré des 24 prochaines semaines ; dans la case d'un jour, l'initiale du ou des gars qui font la série ;
//   - en haut, la charge de chaque gars et de l'atelier, semaine par semaine (jours prévus / jours disponibles).
// LES DEUX VUES DISENT TOUJOURS LA MÊME CHOSE, parce qu'il n'y a jamais deux copies :
//   - une semaine DÉJÀ CRÉÉE : son onglet fait foi. Une saisie dans PRÉVISION ATELIER est exécutée tout de suite dans la case du
//     gars (comme « Placer une série »), puis l'onglet est redessiné d'après les semaines ;
//   - une semaine PAS ENCORE CRÉÉE : le placement est gardé dans l'onglet technique « PLACEMENTS À VENIR » (une ligne = une série,
//     un jour, un gars). À la création de la semaine, il est versé dans la case du gars et retiré de cet onglet.
// PRÉVISION ATELIER n'est donc qu'un DESSIN, refait en entier après chaque changement de l'atelier : il peut être trié, collé,
// abîmé sans que rien soit perdu.
// Les fonctions « pa…_ » sont des règles (aucun service de Google, testées seules) ; les fonctions « pag…_ » touchent au Sheet.
// Ce fichier est recopié dans les DEUX programmes : le passage de nuit redessine l'onglet (la fenêtre avance chaque lundi) et
// compte les placements à venir. Il n'appelle AUCUNE fonction de Planning.gs. Tout ce qui écrit dans une semaine (la saisie,
// le versement) est dans PrevisionSaisie.gs, qui n'est que dans le programme du planning.
// Aucun nom réel, aucun temps dans ce fichier : le dépôt est public. Plan : docs/prevision-atelier-plan.md.
// ═══════════════════════════════════════════════════════════════════════════════
const PA_VERSION = 'Prévision atelier 1.0';
const PA_ONGLETS = { prevision: 'PRÉVISION ATELIER', memoire: 'PLACEMENTS À VENIR' };
const PA_SEMAINES = 24;                  // nombre de semaines dessinées, à partir de la semaine en cours (16 jusqu'au planning 1.8)
const PA_MAX = { cases: 400, ecritures: 60, series: 300, memoire: 3000, morceaux: 60 };   // ecritures : cases de semaines déjà créées écrites par UNE saisie (30 s au plus)
// La grille. Lignes 1 à 4 : titre, semaines, dates, jours. Puis la charge (une ligne par gars, le total, le reste à placer),
// la ligne des titres, et une ligne par série. B2 = le lundi de la première semaine ; C2 = l'empreinte des couleurs.
// (planning 1.11) deux colonnes de plus à gauche : « Type » (avant « Désignation », qui ne garde que la précision) et « Faite ✎ ».
const PA_G = { ligTitre: 1, ligSemaines: 2, ligDates: 3, ligJours: 4, ligCharge: 5, colCdt: 1, colChantier: 2, colType: 3, colDesignation: 4, colDelai: 5, colQte: 6,
  colNumero: 7, colGars: 8, colHeures: 9, colJours: 10, colReste: 11, colFaite: 12, nbGauche: 12, colJour1: 13, colLundi: 2, colEmpreinte: 3 };
// (planning 1.12) PLUS DE COLONNE « Alerte » : l'alerte d'une ligne est la NOTE de sa case « N° » (elle se lit en passant la souris),
// et cette case est orange. Les colonnes de chiffres sont plus étroites et écrites plus petit : plus de semaines à l'écran.
// « Reste (j) » s'appelle « Reste » : c'est aussi à ce titre que le programme reconnaît la disposition d'aujourd'hui.
// « ✎ » : les colonnes qui se tapent ICI (conducteur, désignation, délai, quantité, heures, faite) ; elles sont sur fond blanc, les autres sont grisées
const PA_TITRES = ['Cdt ✎', 'Chantier', 'Type', 'Désignation ✎', 'Délai ✎', 'Qté ✎', 'N°', 'Gars', 'Heures ✎', 'Jours', 'Reste', 'Faite ✎'];
const PA_MODIFIABLES = [1, 4, 5, 6, 9, 12];      // (planning 1.18) « Cdt ✎ » aussi      // (planning 1.15) « Qté ✎ » aussi
const PA_LARGEURS = [40, 130, 100, 150, 42, 36, 56, 54, 46, 32, 34, 42];      // 1 098 points en 1.11, 756 ici : environ 13 jours de plus à l'écran
const PA_PETITES = [[1, 1], [6, 1], [8, 5]];      // [colonne, nombre de colonnes] écrites en taille 8 : Cdt, Qté, puis Gars à Faite
const PA_FAITE_JOURS = 15;               // une série faite reste dans la grille, grisée, 15 jours après la date de « Faite le »
// La ligne « ➕ » (le brouillon d'une nouvelle série) et les lignes qui attendent leur numéro
const PA_BROUILLON = '➕', PA_ATTENTE = '⏳', PA_REF_PLANNING = 'PLN-', PA_ATTENTE_MAX = 20;
const PA_BROUILLON_SAISIE = [2, 3, 4, 5, 6, 9];      // chantier, type, désignation, délai, quantité (1.15), heures : ce qui se tape sur la ligne « ➕ »
const PA_BROUILLON_BLANCHES = [1, 2, 3, 4, 5, 6, 7, 9];      // (planning 1.18) « Cdt » aussi (« ➕ P »)      // (planning 1.17) la Qté aussi // … et la case « N° », où l'on tape « ok »
const PA_BROUILLON_AIDE = 'Nouvelle série : remplis le chantier et le type (désignation, délai, quantité, heures si tu les as), puis tape ok dans « N° ». Pour la noter sans demander de numéro : tape prévue (ou p) au lieu de ok. Le conducteur se tape dans cette case (« ➕ P »).';
const PA_ATTENTE_AIDE = '⏳ attend son numéro (10 à 20 minutes ; plus vite : bouton de la page Séries de l’appli). Elle se place déjà : tape les initiales dans ses jours ; son conducteur, sa désignation, son délai, sa quantité et ses heures se modifient ici. Pour annuler : efface son « ⏳ » dans N°.';
const PA_PREVUE_AIDE = 'Série prévue : notée sans numéro, gardée aussi longtemps qu’il faut. Elle se modifie (conducteur, désignation, délai, quantité, heures) et se place comme les autres. Pour la lancer : tape ok dans « N° » (elle recevra son numéro). Pour l’annuler : efface « N° ».';
// (planning 1.17) les colonnes qui se tapent sur une ligne sans numéro (« ⏳ » ou « prévue ») : désignation, délai, quantité, heures
const PA_SANS_NUMERO_MODIFIABLES = [1, 4, 5, 6, 9];      // (planning 1.18) le conducteur aussi
const PA_MOTS_PREVUE = ['prevue', 'prevu', 'p'];
const PA_PREVUES_MAX = 40;            // (critique du plan 1.17) au plus 40 séries prévues à la fois
// (critique du plan) Sheets peut compléter « p » tout seul (« prévue a3f9 », déjà tapé plus haut) : tout ce qui commence par « p » compte
function paMotPrevue_(v) { const m = plNorm_(v); return PA_MOTS_PREVUE.indexOf(m) > -1 || /^prev/.test(m); }      // ce qui se tape dans « N° » de la ligne « ➕ » pour noter une série prévue (comparé sans accent ni majuscule)
const PA_REFUS_SERVEUR = 'Numéro refusé';      // le début de ce que le serveur écrit dans « Remarque » quand il ne peut pas numéroter
const PA_PRECISION_MAX = 80;             // la précision montrée dans la grille (au-delà : elle se change dans SÉRIES)
const PA_TRAIT = '#666666';              // le trait à gauche de chaque lundi
const PA_LARGEUR_JOUR = 26;
// (planning 1.10) une case de jour de plus de 4 caractères (« +Ba+Be » : deux gars, des initiales à deux lettres) : la colonne de CE jour
// seulement est élargie, juste ce qu'il faut (6 points + 7 par caractère, 100 au plus) ; elle revient à 26 quand la case est vidée
const PA_JOUR_LARGE = { caracteres: 4, base: 6, parCaractere: 7, max: 100 };
// PLACEMENTS À VENIR : une ligne = une série, un jour, un gars. Trois cases techniques en ligne 1 : F1 = la version du programme
// de publication (écrite chaque nuit) ; G1 = le jour où le programme du planning a vu pour la première fois F1 sans cette version ;
// H1 = depuis quand des cases de la grille sont « en attente » (heure en millisecondes ; « 1 » = grille à redessiner en entier).
const PA_M = { colNumero: 1, colJour: 2, colGars: 3, colProbleme: 4, nbCol: 4, colVersion: 6, colVu: 7, colAttente: 8, colPanne: 9 };      // colPanne (planning 1.12) : la dernière panne du programme de publication
const PA_ATTENTE_MS = 60000;             // une case restée « en attente » plus d'une minute est remise à ce que disent les semaines
const PA_M_TITRES = ['N° de série', 'Jour (AAAA-MM-JJ)', 'Gars (comme dans la semaine)', 'Problème (écrit par le programme)'];
// une couleur par gars (planning 1.9 : le jaune pâle est passé en dernier, pour ne pas être confondu avec la semaine du délai)
// (planning 1.10) 8 couleurs, une par NUMÉRO de gars (SALARIÉS, colonne « Couleur à l'atelier ») : bleu, vert, orange, violet, rose,
// turquoise — les six premières sont bien séparées —, puis olive et brun clair pour un 7e et un 8e gars. Plus de jaune : c'est le délai.
const PA_COULEURS = ['#BDD7EE', '#C6E0B4', '#F8CBAD', '#D9C3E8', '#F7A8C4', '#8FD9D0', '#D6D6A8', '#CDB79E'];
// delai : un jaune d'or soutenu (planning 1.9 ; « #FFF2CC » ne se voyait pas) — il se voit à l'écran, et en gris moyen sur une
// impression en noir et blanc ; il n'est posé que sur les cases VIDES de la semaine du délai (une initiale garde la couleur du gars)
// fenetre (planning 1.11) : un orange pâle, sur les jours encore nécessaires avant la semaine du délai ; faite : gris moyen
const PA_FOND = { ferie: '#E0E0E0', delai: '#FFD400', fenetre: '#FFDDB5', faite: '#B7B7B7', enCours: '#1F4E79', blanc: '#FFFFFF', inconnu: '#DDDDDD', programme: '#F3F3F3', alerte: '#F6A543' };
// (planning 1.22, demande de Franck du 16/12/2026) UNE LIGNE DE TITRE PAR TYPE (« HUISSERIES », « GAINES TECHNIQUES »…), sans rien dans
// les jours. (planning 1.23) 30 % plus haute (16 → 21 points d'écran), son texte un peu plus grand (9 → 11). Sa case « N° » porte un signe (écrit de la couleur du fond : il ne se voit pas) : c'est à lui que les programmes la
// reconnaissent, jamais à son texte. Ce n'est ni un numéro ni une étiquette : elle ne compte nulle part comme une série.
const PA_TITRE_SIGNE = '▾', PA_TITRE_FOND = '#DCE3EC', PA_HAUTEURS = { ligne: 21, titre: 21 }, PA_TAILLES = { ligne: 9, titre: 11 };
function paTitreType_(type) { return plTexte_(type).toUpperCase() || 'SANS TYPE'; }
function paEstTitre_(ligne) { return plTexte_((ligne || [])[PA_G.colNumero - 1]) === PA_TITRE_SIGNE; }
// Le titre que doit porter la ligne i (à partir de 0) d'une photo de la grille : celui de la série qui la suit ; '' s'il n'y en a pas
function paTitreVoulu_(v, i) {
  const r = (v || [])[i + 1] || [], n = plTexte_(r[PA_G.colNumero - 1]), lu = srLireNumero_(n);
  return (lu && !lu.reste) || srEtiquetteDeNumero_(n) ? paTitreType_(r[PA_G.colType - 1]) : '';
}
const PA_TEXTE = { noir: '#000000', blanc: '#FFFFFF', gris: '#888888', faite: '#434343' };
const PA_LETTRES = ['L', 'M', 'M', 'J', 'V'];
const PA_ALERTES = { delai: 'après délai', materiel: 'matériel', sansHeures: 'sans heures', retard: 'délai passé', fenetre: 'en retard sur le délai', nonVerse: 'non versé', sansDelai: 'sans délai' };
// (planning 1.17, demande de Franck du 15/12/2026) LA COULEUR DE LA CASE « N° » : celle de l'alerte la plus grave (dans l'ordre de
// cette liste) ; toutes les alertes restent écrites dans la note de la case. La légende est écrite en haut de la grille.
const PA_ALERTE_COULEURS = [
  { mots: [PA_ALERTES.delai, PA_ALERTES.retard, PA_ALERTES.fenetre], couleur: '#F6A543', legende: 'en retard' },
  { mots: [PA_ALERTES.materiel], couleur: '#EA9999', legende: 'matériel' },
  { mots: [PA_ALERTES.sansDelai], couleur: '#D5C4F0', legende: 'sans délai' },
  { mots: [PA_ALERTES.sansHeures], couleur: '#6FA8DC', legende: 'sans heures' },
  { mots: [PA_ALERTES.nonVerse], couleur: '#CCCCCC', legende: 'non versé' }];
const PA_FOND_PREVUE = '#D9EAD3';         // (planning 1.17) la case « N° » d'une série prévue (sans numéro)
// la légende : [ligne, colonne, texte, fond] (lignes 3 et 4, à gauche des jours : des cases que rien d'autre n'utilise)
const PA_LEGENDE = [[3, 2, 'Couleur de la case N° :', ''], [3, 3, 'en retard', '#F6A543'], [3, 4, 'matériel (commande)', '#EA9999'], [3, 7, 'prévue', PA_FOND_PREVUE],
  [4, 3, 'sans délai', '#D5C4F0'], [4, 4, 'sans heures', '#6FA8DC'], [4, 7, 'non versé', '#CCCCCC']];
function paCouleurAlerte_(alertes) {
  const liste = Array.isArray(alertes) ? alertes : plTexte_(alertes).replace(CD_ALERTE, '').split('·').map(plTexte_).filter(Boolean);
  for (let k = 0; k < PA_ALERTE_COULEURS.length; k++) if (PA_ALERTE_COULEURS[k].mots.some(m => liste.indexOf(m) > -1)) return PA_ALERTE_COULEURS[k].couleur;
  return liste.length ? PA_FOND.alerte : '';
}
const PA_ETATS_OUVERTS = ['à planifier', 'planifiée', 'en cours'];
const PA_TITRE = 'PRÉVISION ATELIER — tape l’initiale d’un gars dans la case d’un jour (« B+T » pour deux) ; efface pour retirer. Les colonnes « ✎ » se changent ici. Jaune : la semaine du délai ; orange pâle : les jours encore nécessaires avant.';
const PA_RIEN = 'Rien à signaler.';

// ══════════════════════════════════════════════════════════
// LES RÈGLES (aucun service de Google)
// ══════════════════════════════════════════════════════════
// Les initiales des gars : la plus courte écriture qui les distingue. « Bastien T. » → B ; « Thomas R. » et « Tom V. » → TH et TO ;
// deux « Thomas » → la première lettre du prénom puis celle du nom (TR, TB). Rend [{ nom, code }], dans l'ordre reçu.
function paCodes_(noms) {
  const liste = (noms || []).map(plTexte_).filter(Boolean);
  const bases = liste.map(n => {
    const mots = plNorm_(n).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
    return { p: (mots[0] || '?').toUpperCase(), s: mots.slice(1).join('').toUpperCase() };
  });
  const codes = liste.map((nom, i) => {
    const b = bases[i], memes = bases.filter((x, k) => k !== i && x.p === b.p);
    let code = '';
    if (memes.length) {
      for (let n = 1; n <= b.s.length && !code; n++) { const c = b.s.slice(0, n); if (!memes.some(x => x.s.slice(0, n) === c)) code = b.p.charAt(0) + c; }
      if (!code) code = b.p + b.s;
    } else {
      for (let n = 1; n <= b.p.length && !code; n++) { const c = b.p.slice(0, n); if (!bases.some((x, k) => k !== i && x.p.slice(0, n) === c)) code = c; }
      if (!code) code = b.p;
    }
    return code;
  });
  // deux codes identiques malgré tout (« TR » pour Tristan et pour Thomas R.) : le second reçoit un chiffre
  const vus = {};
  return liste.map((nom, i) => {
    let code = codes[i];
    for (let n = 2; vus[code]; n++) code = codes[i] + n;
    vus[code] = true;
    return { nom: nom, code: code };
  });
}
// (planning 1.10) LES INITIALES ET LES COULEURS FIXES. noms = les gars affichés, dans l'ordre ; fiche = { nom sans majuscules :
// { code, numero } } (onglet SALARIÉS, colonnes « Initiales à l'atelier » et « Couleur à l'atelier »).
//   - une initiale écrite dans la fiche est gardée telle qu'elle est écrite (« Ba », « Be ») ; deux gars avec la même : le premier la garde ;
//   - un gars sans initiale reçoit la plus courte écriture qui le distingue des autres ET qui n'est pas déjà prise : l'arrivée d'un
//     « Bruno » ne change plus le « B » de Bastien ;
//   - une couleur (1 à 8) écrite dans la fiche est gardée ; sans numéro, ou numéro déjà porté par un gars affiché : la première libre ;
//   - l'initiale et la couleur d'un gars de la fiche qui n'est pas affiché (reparti) ne sont pas données à un autre.
// Rend [{ nom, code, couleur, numero, fixe: { code, numero } (vrai : la valeur vient de la fiche) }].
function paGarsFixes_(noms, fiche) {
  const liste = [], f = fiche || {}, N = PA_COULEURS.length;
  (noms || []).map(plTexte_).filter(Boolean).forEach(n => { if (!liste.some(x => plNorm_(x) === plNorm_(n))) liste.push(n); });
  const codes = {}, pris = {}, numeros = {}, tenus = {}, fixe = {};
  liste.forEach(n => {
    const k = plNorm_(n), x = f[k] || {}, c = plTexte_(x.code).replace(/[^0-9A-Za-zÀ-ÿ]/g, '').slice(0, 4), num = Math.round(Number(plTexte_(x.numero)));
    fixe[k] = { code: false, numero: false };
    if (c && !pris[plNorm_(c)]) { pris[plNorm_(c)] = true; codes[k] = c; fixe[k].code = true; }
    if (plTexte_(x.numero) && num >= 1 && num <= N && !tenus[num]) { tenus[num] = true; numeros[k] = num; fixe[k].numero = true; }
  });
  // (relecture du 11/12) l'initiale et la couleur d'un gars NOTÉ dans la fiche mais pas affiché (un intérimaire reparti) restent les
  // siennes : un nouveau ne les reçoit pas — sinon, au retour du premier, l'initiale et la couleur du second changeaient toutes seules
  const gardes = {}, numerosGardes = {};
  Object.keys(f).forEach(k => {
    if (fixe[k]) return;
    const x = f[k] || {}, c = plTexte_(x.code).replace(/[^0-9A-Za-zÀ-ÿ]/g, '').slice(0, 4), num = Math.round(Number(plTexte_(x.numero)));
    if (c) gardes[plNorm_(c)] = true;
    if (plTexte_(x.numero) && num >= 1 && num <= N) numerosGardes[num] = true;
  });
  const auto = {};
  paCodes_(liste).forEach(g => { auto[plNorm_(g.nom)] = g.code; });
  liste.forEach((n, i) => {
    const k = plNorm_(n);
    if (!codes[k]) {
      // la plus courte écriture d'abord ; prise ou gardée : une lettre de plus du prénom (« A » → « Al » → « Alb »), puis un chiffre
      const base = auto[k] || '?', prenom = (plNorm_(n).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean)[0] || '').toUpperCase();
      const occupe = c => pris[plNorm_(c)] || gardes[plNorm_(c)];
      let c = base;
      for (let l = base.length + 1; occupe(c) && prenom.indexOf(base) === 0 && l <= Math.min(4, prenom.length); l++) c = prenom.slice(0, l);
      for (let x = 2; occupe(c); x++) c = base + x;
      pris[plNorm_(c)] = true;
      codes[k] = c.charAt(0) + c.slice(1).toLowerCase();      // écrite comme Franck l'écrit : « Ba », « Be » (une seule lettre : « B »)
    }
    if (!numeros[k]) {
      let num = 1; while (num <= N && (tenus[num] || numerosGardes[num])) num++;
      if (num > N) { num = 1; while (num <= N && tenus[num]) num++; }      // toutes gardées par des gars repartis : la première libre à l'écran
      if (num > N) num = (i % N) + 1;
      tenus[num] = true; numeros[k] = num;
    }
  });
  return liste.map(n => { const k = plNorm_(n); return { nom: n, code: codes[k], couleur: PA_COULEURS[numeros[k] - 1], numero: numeros[k], fixe: fixe[k] }; });
}
// Le gars désigné par un mot tapé : son initiale exacte, sinon le début de son nom s'il ne désigne qu'un gars. Rend le nom, ou ''.
function paGarsDe_(mot, gars) {
  const t = plNorm_(mot);
  if (!t) return '';
  const exact = (gars || []).filter(g => plNorm_(g.code) === t);
  if (exact.length === 1) return exact[0].nom;
  const debut = (gars || []).filter(g => plNorm_(g.nom).indexOf(t) === 0);
  return debut.length === 1 ? debut[0].nom : '';
}
// Ce qui est tapé dans la case d'un jour : « B », « b+t », « Bastien, Thomas », « T½ » → { noms: [noms des gars], inconnus: [mots] }
function paLireSaisie_(texte, gars) {
  const noms = [], inconnus = [];
  plTexte_(texte).replace(/[½⅓⅔¼¾~·]/g, ' ').split(/[+,;\/&\s]+/).filter(Boolean).forEach(mot => {
    const nom = paGarsDe_(mot, gars);
    if (!nom) inconnus.push(mot);
    else if (noms.indexOf(nom) < 0) noms.push(nom);
  });
  return { noms: noms, inconnus: inconnus };
}
// L'ACCUSÉ DE RÉCEPTION d'une frappe (planning 1.9) : ce qu'une case montre dès qu'elle est tapée, avant d'être écrite dans la
// semaine — l'initiale en majuscule (en gris) sur la couleur du gars. gars = [{ nom, code, couleur }].
// Rend { texte, fond }, ou null si ce qui est tapé n'est pas lisible (la saisie sera refusée, et dite).
function paAccuse_(texte, gars) {
  const lu = paLireSaisie_(texte, gars);
  if (lu.inconnus.length) return null;
  if (!lu.noms.length) return { texte: '', fond: PA_FOND.blanc };
  const de = nom => (gars || []).filter(g => plNorm_(g.nom) === plNorm_(nom))[0];
  return { texte: (lu.noms.length > 1 ? '+' : '') + lu.noms.map(n => de(n).code).join('+'), fond: de(lu.noms[0]).couleur || PA_FOND.inconnu };
}
// (planning 1.10) LES COLONNES DE JOURS PLUS LARGES QUE LES AUTRES. valeurs = la grille ; lig1 = la ligne de la première série.
// Rend [[colonne, largeur]], pour les seules colonnes dont une case de série dépasse PA_JOUR_LARGE.caracteres.
function paJoursLarges_(valeurs, lig1) {
  const larges = [], nbCol = valeurs && valeurs.length ? valeurs[0].length : 0;
  for (let k = PA_G.nbGauche; k < nbCol; k++) {
    let n = 0;
    for (let i = Math.max(0, lig1 - 1); i < valeurs.length; i++) { const l = plTexte_(valeurs[i][k]).length; if (l > n) n = l; }
    if (n > PA_JOUR_LARGE.caracteres) larges.push([k + 1, Math.min(PA_JOUR_LARGE.max, PA_JOUR_LARGE.base + PA_JOUR_LARGE.parCaractere * n)]);
  }
  return larges;
}
// (planning 1.24, demande de Franck du 16/12/2026) UNE LARGEUR RÉGLÉE À LA MAIN N'EST JAMAIS CHANGÉE. Le programme n'élargit un jour que
// s'il est trop étroit pour son contenu ; il retient la largeur d'avant, et la remet quand la case est vidée — sauf si Franck a
// changé la largeur entre-temps : la sienne reste.
// Ce qui est retenu, à la suite de l'empreinte des couleurs : « 14:41:41:26 » = colonne : largeur demandée par le contenu : largeur
// posée par le programme (0 : rien posé, la colonne était assez large) : largeur d'avant. (Jusqu'au planning 1.23 : « 14:41 ».)
function paLargesTexte_(etat) { return Object.keys(etat || {}).map(Number).sort((a, b) => a - b).map(c => [c, etat[c].besoin, etat[c].posee, etat[c].avant].join(':')).join(','); }
function paLargesLire_(texte) {
  const o = {};
  plTexte_(texte).split(',').forEach(x => {
    const m = x.match(/^(\d+):(\d+)(?::(\d+):(\d+))?$/);
    if (m) o[Number(m[1])] = m[3] === undefined ? { besoin: Number(m[2]), posee: Number(m[2]), avant: PA_LARGEUR_JOUR } : { besoin: Number(m[2]), posee: Number(m[3]), avant: Number(m[4]) };
  });
  return o;
}
// larges = paJoursLarges_ ; avant = ce qui était retenu ; largeurDe = colonne → sa largeur du moment (demandée seulement quand le besoin
// d'une colonne change). Rend { etat (à retenir), regler: [[colonne, largeur]] }.
function paLargeurs_(larges, avant, largeurDe, nbCol) {
  const etat = {}, regler = [], voulues = {};
  (larges || []).forEach(x => { voulues[x[0]] = x[1]; });
  Object.keys(voulues).map(Number).forEach(c => {
    const besoin = voulues[c], a = (avant || {})[c];
    if (a && a.besoin === besoin) { etat[c] = a; return; }
    const la = largeurDe(c), base = a && a.posee && la === a.posee ? a.avant : la;      // la largeur de Franck (ou celle d'origine)
    if (base >= besoin) { etat[c] = { besoin: besoin, posee: 0, avant: 0 }; if (la !== base) regler.push([c, base]); }
    else { etat[c] = { besoin: besoin, posee: besoin, avant: base }; if (la !== besoin) regler.push([c, besoin]); }
  });
  Object.keys(avant || {}).map(Number).forEach(c => {
    const a = avant[c];
    if (voulues[c] || !a.posee || c > nbCol) return;
    if (largeurDe(c) === a.posee) regler.push([c, a.avant]);
  });
  return { etat: etat, regler: regler };
}
// Les gars tels que la grille les montre (les lignes de la charge : l'initiale en A, le nom en B), avec leur couleur — sans rien
// relire d'autre. tete = les colonnes de gauche de la grille ; entetes = l'indice de la ligne des titres.
function paGarsEcrits_(tete, entetes, fonds) {
  const gars = [];
  for (let i = PA_G.ligCharge - 1; i < entetes; i++) {
    const code = plTexte_((tete[i] || [])[0]), nom = plTexte_((tete[i] || [])[1]);
    if (!code || !nom) break;
    // (planning 1.10) la couleur d'un gars est FIXE : c'est celle de sa case, dans la grille (fonds = les fonds de la colonne A, à
    // partir de la première ligne de la charge) ; sans cette lecture, la couleur de son rang, comme avant
    const f = fonds && fonds[gars.length] ? String(fonds[gars.length]).toUpperCase() : '';
    gars.push({ nom: nom, code: code, couleur: /^#[0-9A-F]{6}$/.test(f) && f !== '#FFFFFF' ? f : PA_COULEURS[gars.length % PA_COULEURS.length] });
  }
  return gars;
}
// Où sont placées les séries : semaines = [{ lundi, atelier: [{ nom, jours[5] }] }] → { 'B0012': [{ jour, nom }] }, triés par jour.
// (planning 1.9 : la part de journée « ½ » n'est plus montrée dans la grille ; la charge, elle, partage toujours la journée.)
function paPlacements_(semaines, registre) {
  const p = {};
  (semaines || []).forEach(s => (s.atelier || []).forEach(g => (g.jours || []).forEach((valeur, i) => {
    pvCase_(valeur, registre).series.forEach(num => { (p[num] = p[num] || []).push({ jour: plDecaler_(s.lundi, i), nom: plTexte_(g.nom) }); });
  })));
  Object.keys(p).forEach(k => p[k].sort((a, b) => (a.jour < b.jour ? -1 : a.jour > b.jour ? 1 : plNorm_(a.nom).localeCompare(plNorm_(b.nom)))));
  return p;
}
// Les lignes de PLACEMENTS À VENIR, triées et contrôlées. lignes = [[numéro, jour, gars, problème]] ; ouvertes = { 'B0012': true } ;
// lundiCourant = le lundi de la semaine en cours. Rend { entrees: [{ numero, jour, nom, probleme }], illisibles: [ligne brute],
// retirees: [texte] }. Une ligne illisible est GARDÉE telle quelle (jamais utilisée) ; une ligne d'une série fermée ou d'une
// semaine passée est retirée, et c'est dit.
// (planning 1.12) Le « numéro » d'une ligne peut être l'ÉTIQUETTE d'une série tapée dans le planning (« ⏳a3f9 »), placée avant
// d'avoir son numéro. etiquettes = srEtiquettes_(…) : l'entrée rendue porte alors le numéro de la série s'il est arrivé (sinon
// l'étiquette), et garde l'étiquette d'origine (« etiquette ») — c'est elle qui reste écrite dans l'onglet.
function paMemoire_(lignes, ouvertes, lundiCourant, etiquettes) {
  const entrees = [], illisibles = [], retirees = [], vus = {};
  (lignes || []).forEach(r => {
    const brut = [0, 1, 2, 3].map(k => plTexte_(r[k]));
    if (!brut[0] && !brut[1] && !brut[2]) return;
    const lu = srLireNumero_(brut[0]), etq = lu ? '' : srLireAttente_(brut[0]), jour = srIso_(r[1]) || brut[1], nom = brut[2];
    if ((!lu && !etq) || (lu && lu.reste) || !plEstIso_(jour) || psJourSemaine_(jour) > 4 || !nom) { illisibles.push([brut[0], brut[1], brut[2], 'ligne illisible : jamais utilisée']); return; }
    const numero = lu ? lu.numero : (etiquettes && etiquettes[etq] ? etiquettes[etq].numero : etq);
    const cle = numero + '|' + jour + '|' + plNorm_(nom);
    if (vus[cle]) return;
    vus[cle] = true;
    if (!ouvertes || !ouvertes[numero]) { retirees.push((etq && numero === etq ? 'série ' + etq + ' (sans numéro)' : numero) + ', ' + nom + ', ' + psJour_(jour) + ' : la série est faite, annulée ou inconnue'); return; }
    if (lundiCourant && plLundi_(jour) < lundiCourant && !etq) { retirees.push(numero + ', ' + nom + ', ' + psJour_(jour) + ' : la semaine est passée sans avoir été créée'); return; }
    // (un programme de publication resté en 1.11 a pu marquer « illisible » une ligne à étiquette : elle ne l'est pas)
    const e = { numero: numero, jour: jour, nom: nom, probleme: etq && /^ligne illisible/.test(brut[3]) ? '' : brut[3] };
    if (etq) e.etiquette = etq;
    entrees.push(e);
  });
  entrees.sort((a, b) => (a.jour < b.jour ? -1 : a.jour > b.jour ? 1 : a.numero < b.numero ? -1 : a.numero > b.numero ? 1 : plNorm_(a.nom).localeCompare(plNorm_(b.nom))));
  return { entrees: entrees, illisibles: illisibles, retirees: retirees };
}
// Les semaines PAS ENCORE CRÉÉES, fabriquées d'après les placements gardés : elles ont la même forme qu'une semaine lue
// (plLireSemaine_), pour que les états, la charge et « Placer une série » les comptent sans rien changer.
//   o = { entrees, lundis: [les lundis à fabriquer], gars: [noms de l'atelier, ceux de la dernière semaine créée], ferie: iso → nom ou '',
//         absences: paAbsences_(…) }
// Un jour férié porte « Férié » (personne n'est disponible) ; une absence acceptée porte son appellation (« Congés », « ½ Congés »),
// comme elle sera écrite dans la semaine. Les séries d'un gars, un jour : une ligne par numéro, sous l'absence.
function paSemainesAVenir_(o) {
  const lundis = (o.lundis || []).slice();
  (o.entrees || []).forEach(e => { const l = plLundi_(e.jour); if (lundis.indexOf(l) < 0) lundis.push(l); });
  return lundis.sort().map(lundi => {
    const noms = (o.garsDe ? o.garsDe(lundi) : (o.gars || [])).slice();      // (planning 1.10) garsDe : les gars de CETTE semaine (renforts)
    (o.entrees || []).forEach(e => { if (plLundi_(e.jour) === lundi && !noms.some(n => plNorm_(n) === plNorm_(e.nom))) noms.push(e.nom); });
    const s = { lundi: lundi, virtuelle: true, atelier: noms.map(nom => ({ nom: nom, jours: PL_JOURS.map((x, j) => {
      const jour = plDecaler_(lundi, j);
      const ferme = o.ferie ? o.ferie(jour) : '';
      if (ferme && ferme !== PS_VENDREDI) return 'Férié';      // un vendredi sans fabrication : ce qui y est déjà gardé reste compté
      const absence = o.absences && o.absences[plNorm_(nom)] ? o.absences[plNorm_(nom)][jour] : '';
      return (absence ? [absence] : []).concat((o.entrees || []).filter(e => e.jour === jour && plNorm_(e.nom) === plNorm_(nom)).map(e => e.numero)).join('\n');
    }) })) };
    const lignesDe = {};
    noms.forEach((n, k) => { lignesDe[plNorm_(n)] = k + 1; });
    Object.defineProperty(s, 'lignesDe', { value: lignesDe, enumerable: false });
    return s;
  });
}
// Les absences ACCEPTÉES (onglet ABSENCES, le journal du programme de publication : numéro, nom, du, au, durée, appellation…)
// → { nom sans majuscules : { 'AAAA-MM-JJ': « Congés » ou « ½ Congés » } }. Elles servent aux semaines pas encore créées.
function paAbsences_(lignes) {
  const o = {};
  (lignes || []).forEach(r => {
    const nom = plNorm_(r[1]), du = srIso_(r[2]), au = srIso_(r[3]), d = plNorm_(r[4]), libelle = plTexte_(r[5]) || 'Absent';
    if (!nom || !du || !au) return;
    const demi = d === 'matin' || d === 'apres-midi' || d === 'apres midi';
    plJoursAbsence_(du, au).forEach(jour => { o[nom] = o[nom] || {}; if (!o[nom][jour] || !demi) o[nom][jour] = (demi ? PL_PARTS[2] + ' ' : '') + libelle; });
  });
  return o;
}
// RETIRER une série d'une case d'atelier : ses lignes, et son TITRE — la ligne juste au-dessus, si elle est exactement la tâche
// de la série — quand il ne sert plus : ni autre série, ni chantier écrit dessous. Un autre texte (« SAV Dupont », la tâche d'un
// autre type) n'est jamais retiré. Tout le reste de la case est gardé tel quel.
function paRetirer_(avant, tache, numero, registre, titres) {
  const lignes = plMorceaux_(avant);
  // (planning 1.13) sa ligne, même écrite sous son étiquette « ⏳ » ; une ligne qui commence par son numéro (« B0012 finir les bâtis ») aussi
  const estElle = l => { const s = srSerieDe_(l, registre); if (s) return s.numero === numero; const lu = srLireNumero_(l); return !!lu && lu.numero === numero; }, estSerie = l => !!srSerieDe_(l, registre);
  const garder = lignes.map(l => !estElle(l));
  lignes.forEach((l, i) => {
    if (!estElle(l) || i === 0 || estElle(lignes[i - 1])) return;      // la première de ses lignes : y a-t-il son titre au-dessus ?
    const titre = lignes[i - 1];
    // (planning 1.11) son titre : la tâche de la série, ou un autre titre écrit par le programme (le type a pu changer depuis)
    if (!plEstTitre_(titre) || estSerie(titre) || (plNorm_(titre) !== plNorm_(tache) && (titres || []).map(plNorm_).indexOf(plNorm_(titre)) < 0)) return;
    let k = i;
    while (k < lignes.length && estElle(lignes[k])) k++;
    const suivante = lignes[k];
    // le titre sert encore à une autre série, ou à un chantier écrit dessous (« Huisseries / B0012 … / 901 LES TILLEULS »)
    if (suivante === undefined || !(estSerie(suivante) || plEstChantier_(suivante))) garder[i - 1] = false;
  });
  return lignes.filter((l, i) => garder[i]).join('\n');
}
// (planning 1.9) LES TITRES RESTÉS SEULS APRÈS UNE RECOPIE. Jusqu'au planning 1.8, « Créer la semaine suivante » retirait les
// séries d'une case mais y laissait leur titre (« Huisseries » seul). Un titre de la case est un RESTE si, dans la MÊME case de la
// semaine d'avant, il était le titre d'une série (ou y était lui-même un reste), et s'il n'a plus ni série ni chantier dessous.
// Une tâche tapée seule à la main n'a pas ce passé — sauf si elle est tapée au même endroit, avec le même mot : c'est pourquoi ce
// nettoyage n'est fait qu'UNE fois par planning (pagNettoyerTitres_), et seulement pour les mots de la liste des tâches.
//   avant = la même case, la semaine d'avant ; herites = les titres trouvés en reste dans cette case-là pendant ce nettoyage ;
//   taches = la liste des tâches (sans elle : tout titre).
// Rend { texte, retires: [titres] }.
function paTitresRecopies_(valeur, avant, registre, herites, taches) {
  const connues = taches ? taches.map(plNorm_) : null;
  const estSerie = l => !!srSerieDe_(l, registre), titre = l => plEstTitre_(l) && !estSerie(l) && (!connues || connues.indexOf(plNorm_(l)) > -1);
  const la = plMorceaux_(avant), passes = (herites || []).map(plNorm_);
  la.forEach((l, i) => { if (titre(l) && la[i + 1] !== undefined && estSerie(la[i + 1])) passes.push(plNorm_(l)); });
  const lignes = plMorceaux_(valeur), retires = [];
  const garder = lignes.map((l, i) => {
    if (!titre(l)) return true;
    const suivante = lignes[i + 1];
    if (suivante !== undefined && (estSerie(suivante) || plEstChantier_(suivante))) return true;      // il sert encore
    const k = passes.indexOf(plNorm_(l));
    if (k < 0) return true;
    passes.splice(k, 1); retires.push(plTexte_(l));
    return false;
  });
  return { texte: lignes.filter((l, i) => garder[i]).join('\n'), retires: retires };
}
// (planning 1.11) UN SEUL TITRE POUR PLUSIEURS SÉRIES : « Huisseries / B0006 … / Huisseries / B0005 … » devient « Huisseries / B0006 … /
// B0005 … ». Seuls les blocs faits d'un titre du programme (titres) et de séries sont regroupés : rien d'autre ne bouge, aucune
// ligne n'est perdue. Rend le texte (le même s'il n'y a rien à regrouper).
function paRegrouper_(valeur, registre, titres) {
  const connus = (titres || []).map(plNorm_), lignes = plMorceaux_(valeur), estSerie = l => !!srSerieDe_(l, registre);
  const estTitre = l => plEstTitre_(l) && !estSerie(l) && connus.indexOf(plNorm_(l)) > -1;
  const premier = {}, sortie = [];
  let i = 0;
  while (i < lignes.length) {
    if (!estTitre(lignes[i]) || !estSerie(lignes[i + 1] === undefined ? '' : lignes[i + 1])) { sortie.push(lignes[i]); i++; continue; }
    let k = i + 1;
    while (k < lignes.length && estSerie(lignes[k])) k++;
    const cle = plNorm_(lignes[i]), bloc = lignes.slice(i + 1, k);
    if (premier[cle]) { const p = premier[cle]; sortie.splice.apply(sortie, [p.fin, 0].concat(bloc)); Object.keys(premier).forEach(c => { if (premier[c].fin >= p.fin && c !== cle) premier[c].fin += bloc.length; }); p.fin += bloc.length; }
    else { sortie.push(lignes[i]); bloc.forEach(l => sortie.push(l)); premier[cle] = { fin: sortie.length }; }
    i = k;
  }
  return sortie.join('\n');
}
// (planning 1.11) LES TITRES RESTÉS SEULS dans une case : un titre du programme (titres) qui n'a plus rien dessous — fin de la case,
// ou un autre titre du programme juste après. « Préparation / SAV Dupont » (un texte dessous) n'est pas un titre seul.
// Rien ne distingue un reste d'un mot tapé seul à la main : le programme les LISTE, et ne les retire que sur accord.
// Rend { texte (sans eux), retires: [titres] }.
function paTitresSeuls_(valeur, registre, titres) {
  const connus = (titres || []).map(plNorm_), lignes = plMorceaux_(valeur), estSerie = l => !!srSerieDe_(l, registre);
  const estTitre = l => l !== undefined && plEstTitre_(l) && !estSerie(l) && connus.indexOf(plNorm_(l)) > -1;
  const retires = [];
  const garder = lignes.map((l, i) => { if (estTitre(l) && (lignes[i + 1] === undefined || estTitre(lignes[i + 1]))) { retires.push(plTexte_(l)); return false; } return true; });
  return { texte: lignes.filter((l, i) => garder[i]).join('\n'), retires: retires };
}
// « Désignation » et « Délai » tels que la grille les montre (les mêmes textes servent à savoir si la grille est à jour)
function paDesignation_(type, precision) { return plTexte_(type) + (plTexte_(precision) ? ' — ' + plTexte_(precision).slice(0, PA_PRECISION_MAX) : ''); }
// (planning 1.10) LA PRÉCISION TAPÉE dans la colonne « Désignation » : la case montre « Huisseries — Bât. B, 2e étage ». Ce qui est
// tapé après le type (et son tiret) est la précision ; tapé sans le type, tout le texte est la précision ; le type seul, ou une
// case vidée : plus de précision. Le TYPE, lui, ne se change jamais ici (il vient de la fiche).
function paPrecisionTapee_(type, texte) {
  let t = plTexte_(texte).replace(/\s+/g, ' ');
  const ty = plTexte_(type);
  if (ty && plNorm_(t.slice(0, ty.length)) === plNorm_(ty)) {
    const reste = t.slice(ty.length);
    if (!plTexte_(reste) || /^\s*[—–\-:,·]/.test(reste)) t = reste.replace(/^[\s—–\-:,·]+/, '');
  }
  return plTexte_(t).slice(0, 200);
}
// (planning 1.12) « S51 » pour la semaine 51 la plus proche (celle que donnerait « 51 » tapé aujourd'hui) ; sinon l'année se voit :
// « 27-S51 ». Un texte qui n'est pas une semaine est montré tel quel (coupé). aujourdhui absent : toujours la forme courte.
function paDelaiCourt_(delai, aujourdhui) {
  const d = plTexte_(delai);
  if (!d) return '';
  if (!/^\d{4}-S\d{2}$/.test(d)) return d.slice(0, 9);
  if (aujourdhui && typeof cdSemaine_ === 'function') { const s = cdSemaine_(d.slice(6), aujourdhui); if (s.erreur || s.code !== d) return d.slice(2); }
  return 'S' + d.slice(6);
}
// LA GRILLE, entière. Rien n'est lu ni écrit ici.
//   o = { aujourdhui, nbSemaines, heuresJour, gars: [{ nom, code, couleur }], ferie: iso → nom ou '',
//         series: [{ numero, chantier, type, precision, delai (« 2026-S51 »), cdt, qte, heures, jours, reste, materiel, nonVerse, faite (AAAA-MM-JJ ou '') }],
//         types: ceux de RÉGLAGES ATELIER (le tri), enAttente: paEnAttente_(…), brouillon: true pour dessiner la ligne « ➕ »,
//         placements: paPlacements_(…), charge: pvCharge_(…).parSemaine, ecarts: [texte] }
// Rend { valeurs, fonds, couleurs, gras (quatre tableaux de même taille), nbCol, ligEntetes, lig1, lundi0, numeros: [le numéro de chaque ligne
// sous les titres ; '' pour une ligne qui n'est pas une série numérotée], ligBrouillon (0 s'il n'y en a pas), titres: [les lignes de titre des types] }.
function paGrille_(o) {
  const N = o.nbSemaines || PA_SEMAINES, nbCol = PA_G.nbGauche + 5 * N, lundi0 = plLundi_(o.aujourdhui);
  const lundis = [];
  for (let k = 0; k < N; k++) lundis.push(plDecaler_(lundi0, 7 * k));
  const gars = o.gars || [], parNom = {};
  gars.forEach(g => { parNom[plNorm_(g.nom)] = g; });
  const valeurs = [], fonds = [], couleurs = [], gras = [], notes = [];      // notes : une par ligne, celle de la case « N° »
  const ligne = () => { const i = valeurs.length; notes.push(''); valeurs.push(new Array(nbCol).fill('')); fonds.push(new Array(nbCol).fill(PA_FOND.blanc));
    couleurs.push(new Array(nbCol).fill(PA_TEXTE.noir)); gras.push(new Array(nbCol).fill('normal')); return i; };
  const col = (k, j) => PA_G.colJour1 - 1 + 5 * k + j;      // indice (à partir de 0) de la colonne d'un jour
  const ferie = iso => !!(o.ferie && o.ferie(iso));
  // 1 à 4 : le titre, les semaines, les dates, les jours
  const t = ligne(), s = ligne(), d = ligne(), l = ligne();
  valeurs[t][0] = PA_TITRE; gras[t][0] = 'bold';
  // le témoin, en tête des jours : ce que les deux vues ne disent pas pareil (« Vérifier l'atelier » donne le détail)
  const ecarts = o.ecarts || [];
  valeurs[t][PA_G.colJour1 - 1] = ecarts.length ? CD_ALERTE + ' ' + ecarts.length + ' écart(s) : ' + ecarts.slice(0, 3).join(' ; ') + (ecarts.length > 3 ? ' ; … (menu « Vérifier l’atelier »)' : '') : PA_RIEN;
  if (ecarts.length) { couleurs[t][PA_G.colJour1 - 1] = PL_ROUGE; gras[t][PA_G.colJour1 - 1] = 'bold'; }
  PA_LEGENDE.forEach(x => { valeurs[x[0] - 1][x[1] - 1] = x[2]; if (x[3]) fonds[x[0] - 1][x[1] - 1] = x[3]; else couleurs[x[0] - 1][x[1] - 1] = PA_TEXTE.gris; });
  valeurs[s][0] = 'Premier lundi (ne pas modifier) :'; valeurs[s][PA_G.colLundi - 1] = lundi0; couleurs[s][0] = PA_TEXTE.gris; couleurs[s][PA_G.colLundi - 1] = PA_TEXTE.gris;
  couleurs[s][PA_G.colEmpreinte - 1] = PA_TEXTE.gris;
  lundis.forEach((lundi, k) => {
    valeurs[s][col(k, 0)] = 'S' + plNomOnglet_(lundi).slice(6) + ' · ' + plJjmm_(lundi);
    for (let j = 0; j < 5; j++) {
      const jour = plDecaler_(lundi, j), c = col(k, j);
      valeurs[d][c] = jour.slice(8, 10); valeurs[l][c] = PA_LETTRES[j];
      [s, d, l].forEach(x => { fonds[x][c] = k === 0 ? PA_FOND.enCours : PL_COULEUR_ENTETE; couleurs[x][c] = k === 0 ? PA_TEXTE.blanc : PA_TEXTE.noir; gras[x][c] = 'bold'; });
      if (ferie(jour)) { fonds[d][c] = PA_FOND.ferie; fonds[l][c] = PA_FOND.ferie; couleurs[d][c] = PA_TEXTE.noir; couleurs[l][c] = PA_TEXTE.noir; }
    }
  });
  // la charge : une ligne par gars, l'atelier, le reste à placer
  const ecrireCharge = (i, k, c) => {
    if (!c) return;
    valeurs[i][col(k, 0)] = pvFr_(c.jours) + '/' + pvFr_(c.dispo);
    if (c.jours > c.dispo + 0.01) { couleurs[i][col(k, 0)] = PL_ROUGE; gras[i][col(k, 0)] = 'bold'; }
  };
  gars.forEach(g => {
    const i = ligne();
    valeurs[i][0] = g.code; valeurs[i][1] = g.nom; fonds[i][0] = g.couleur || PA_FOND.blanc; gras[i][0] = 'bold';
    lundis.forEach((lundi, k) => { const c = o.charge && o.charge[lundi]; ecrireCharge(i, k, c ? c.gars.filter(x => plNorm_(x.nom) === plNorm_(g.nom))[0] : null); });
  });
  const tot = ligne();
  valeurs[tot][1] = 'Atelier : jours prévus / jours disponibles (absences, fériés et jours sans fabrication retirés)'; gras[tot][1] = 'bold';
  lundis.forEach((lundi, k) => { const c = o.charge && o.charge[lundi]; ecrireCharge(tot, k, c ? c.total : null); gras[tot][col(k, 0)] = 'bold'; });
  // (planning 1.11) LE TRI : d'abord par TYPE (l'ordre réglé dans RÉGLAGES ATELIER, sinon celui de la liste), puis par délai dans
  // chaque type (sans délai : en bas du type), puis par numéro. (planning 1.27, demande de Franck du 17/12/2026) LES SÉRIES FAITES sont en bas de leur type, après les séries à faire
  // et les séries sans numéro. o.enPlace : celles qui viennent d'être notées faites restent à leur place jusqu'au prochain rangement.
  const enBas = x => !!plTexte_(x.faite) && !(o.enPlace && o.enPlace[x.numero]);
  const rangDe = x => (typeof srRangType_ === 'function' ? srRangType_(x.type, o.types) : 0);
  const series = (o.series || []).filter(x => x.numero)
    .sort((a, b) => {
      const ra = rangDe(a), rb = rangDe(b), ta = plNorm_(a.type), tb = plNorm_(b.type), da = plTexte_(a.delai) || '9999', db = plTexte_(b.delai) || '9999';
      return ra !== rb ? ra - rb : ta !== tb ? (ta < tb ? -1 : 1) : enBas(a) !== enBas(b) ? (enBas(a) ? 1 : -1) : da < db ? -1 : da > db ? 1 : (a.numero < b.numero ? -1 : a.numero > b.numero ? 1 : 0);
    })
    .slice(0, PA_MAX.series);
  // (planning 1.18, demande de Franck du 15/12/2026) « Jours » et « Reste » d'une série sans numéro : comme pour une série numérotée
  // — jours = heures ÷ heures par jour (au demi-jour), reste = jours − jours placés (comptés comme dans la charge, sinon un par case)
  const joursSansNumero = x => {
    const h = pvNombre_(x.heures);
    if (h === null || h <= 0 || !o.heuresJour) return { jours: '', reste: '' };
    const jours = pvJours_(h, o.heuresJour), poids = o.poids && typeof o.poids[x.etiquette] === 'number' ? o.poids[x.etiquette] : ((o.placements && o.placements[x.etiquette]) || []).length;
    return { jours: jours, reste: Math.max(0, pvCentieme_(jours - poids)) };
  };
  const rst = ligne();
  valeurs[rst][1] = 'Reste à placer, en jours (séries dont le délai tombe dans la semaine ou avant)';
  lundis.forEach((lundi, k) => {
    const code = plNomOnglet_(lundi);
    let total = 0;
    series.forEach(x => { if (!x.faite && plTexte_(x.delai) && plTexte_(x.delai) <= code && typeof x.reste === 'number') total += x.reste; });
    // (planning 1.17, critique du plan) les séries sans numéro (« ⏳ » et prévues) aussi : leurs heures moins leurs jours déjà placés
    (o.enAttente || []).forEach(x => {
      const d = plTexte_(x.delai), js = joursSansNumero(x);
      if (!d || d > code || js.reste === '') return;
      total += js.reste;
    });
    valeurs[rst][col(k, 0)] = total ? pvFr_(pvDixieme_(total)) : '';
  });
  // les titres
  const e = ligne();
  PA_TITRES.forEach((x, c) => { valeurs[e][c] = x; });
  for (let c = 0; c < nbCol; c++) { fonds[e][c] = PL_COULEUR_ENTETE; gras[e][c] = 'bold'; }
  // (planning 1.9, réponse de Franck du 10/12 au soir) le même gars sur deux séries le même jour : c'est courant à l'atelier. Les deux
  // lignes s'affichent normalement : ni alerte, ni rouge, ni « ½ ». La charge, elle, compte toujours une case au plus une journée.
  // une ligne par série
  const codeCourant = plNomOnglet_(lundi0), numeros = [], titres = [];
  const titrer = texte => {
    const i = ligne();
    numeros.push(''); titres.push(i + 1);
    fonds[i].fill(PA_TITRE_FOND);
    valeurs[i][PA_G.colChantier - 1] = texte; gras[i][PA_G.colChantier - 1] = 'bold';
    valeurs[i][PA_G.colNumero - 1] = PA_TITRE_SIGNE; couleurs[i][PA_G.colNumero - 1] = PA_TITRE_FOND;
  };
  const dessinerSerie = x => {
    const i = ligne(), delai = plTexte_(x.delai), places = (o.placements && o.placements[x.numero]) || [], faite = plTexte_(x.faite);
    numeros.push(x.numero);
    const codeDe = nom => { const g = parNom[plNorm_(nom)]; return g ? g.code : plTexte_(nom).slice(0, 3); };
    const codes = [];
    places.forEach(p => { const c = codeDe(p.nom); if (codes.indexOf(c) < 0) codes.push(c); });
    const apres = !!delai && places.some(p => plNomOnglet_(plLundi_(p.jour)) > delai);
    const sansReste = x.reste === null || x.reste === undefined;
    // (planning 1.11) LA FENÊTRE DE FABRICATION : les jours encore nécessaires (le reste à placer, pour un gars), comptés à rebours
    // depuis le vendredi de la semaine qui PRÉCÈDE le délai ; les fériés, les jours sans fabrication, les jours déjà placés pour
    // cette série et les jours passés sont sautés. Pas assez de jours d'ici là : « en retard sur le délai ».
    const fenetre = {};
    let fenetreCourte = false;
    if (!faite && delai && typeof x.reste === 'number' && x.reste > 0.01) {
      const besoin = Math.ceil(x.reste - 1e-9), lundiDelai = plLundiDeNom_(delai), pris = {};
      places.forEach(p => { pris[p.jour] = true; });
      if (lundiDelai) {
        let trouves = 0;
        for (let jour = plDecaler_(lundiDelai, -3); jour >= o.aujourdhui && trouves < besoin; jour = plDecaler_(jour, -1)) {
          if ((plDate_(jour).getUTCDay() + 6) % 7 > 4 || ferie(jour) || pris[jour]) continue;
          fenetre[jour] = true; trouves++;
        }
        fenetreCourte = trouves < besoin;
      }
    }
    const alertes = [];
    if (!faite) {
      if (apres) alertes.push(PA_ALERTES.delai);
      else if (delai && delai < codeCourant && (sansReste || x.reste > 0.01)) alertes.push(PA_ALERTES.retard);
      else if (fenetreCourte) alertes.push(PA_ALERTES.fenetre);
      if (!delai) alertes.push(PA_ALERTES.sansDelai);            // sans semaine souhaitée : en bas de son type (le tri), et c'est dit
      if (x.materiel) alertes.push(PA_ALERTES.materiel);
      if (x.nonVerse) alertes.push(PA_ALERTES.nonVerse);
      if (x.heures === null || x.heures === undefined || x.heures === '') alertes.push(PA_ALERTES.sansHeures);
    }
    // (planning 1.11) « Type » a sa colonne ; « Désignation » ne garde que la précision de la fiche (bâtiment, étage, zone)
    const gauche = [plTexte_(x.cdt), plTexte_(x.chantier), plTexte_(x.type), plTexte_(x.precision).slice(0, PA_PRECISION_MAX), paDelaiCourt_(delai, o.aujourdhui), x.qte || '', x.numero, codes.join(', '),
      x.heures === null || x.heures === undefined ? '' : x.heures, x.jours === null || x.jours === undefined ? '' : x.jours,
      faite || sansReste ? '' : x.reste, faite ? plJjmm_(faite) : ''];
    // à gauche : fond blanc pour ce qui se tape ici (✎), gris pour ce qui est écrit par le programme ; une série FAITE : toute la ligne en gris moyen
    gauche.forEach((v, c) => { valeurs[i][c] = v; if (faite) { fonds[i][c] = PA_FOND.faite; couleurs[i][c] = PA_TEXTE.faite; } else if (PA_MODIFIABLES.indexOf(c + 1) < 0) fonds[i][c] = PA_FOND.programme; });
    gras[i][PA_G.colNumero - 1] = 'bold';
    // (planning 1.12) l'alerte : la note de la case « N° », sur fond orange
    if (alertes.length) { notes[i] = CD_ALERTE + ' ' + alertes.join(' · '); fonds[i][PA_G.colNumero - 1] = paCouleurAlerte_(alertes); }
    lundis.forEach((lundi, k) => {
      const code = plNomOnglet_(lundi);
      for (let j = 0; j < 5; j++) {
        const jour = plDecaler_(lundi, j), c = col(k, j), ici = places.filter(p => p.jour === jour);
        if (ici.length) {
          // deux gars : « +B+T ». Le « + » de tête évite que la saisie semi-automatique de Sheets propose « B+T » à qui tape « B »
          valeurs[i][c] = (ici.length > 1 ? '+' : '') + ici.map(p => codeDe(p.nom)).join('+');
          const g = parNom[plNorm_(ici[0].nom)];
          fonds[i][c] = faite ? PA_FOND.faite : (g && g.couleur ? g.couleur : PA_FOND.inconnu);
          if (faite) couleurs[i][c] = PA_TEXTE.faite;
          else if (delai && code > delai) { couleurs[i][c] = PL_ROUGE; gras[i][c] = 'bold'; }
        } else if (faite) fonds[i][c] = PA_FOND.faite;
        else if (ferie(jour)) fonds[i][c] = PA_FOND.ferie;
        else if (delai && code === delai) fonds[i][c] = PA_FOND.delai;
        else if (fenetre[jour]) fonds[i][c] = PA_FOND.fenetre;
      }
    });
  };
  // (planning 1.11) LES SÉRIES TAPÉES DANS LE PLANNING, qui attendent leur numéro (le serveur de l'appli le donne à son passage)
  const dessinerAttente = x => {
    const i = ligne(), etq = plTexte_(x.etiquette), delaiA = plTexte_(x.delai);
    // (planning 1.12) elle se place avant son numéro : ses jours sont lus sous son étiquette
    const placesA = srLireAttente_(etq) ? ((o.placements && o.placements[etq]) || []) : [], codeA = nom => { const g = parNom[plNorm_(nom)]; return g ? g.code : plTexte_(nom).slice(0, 3); }, codesA = [];
    placesA.forEach(p => { const c = codeA(p.nom); if (codesA.indexOf(c) < 0) codesA.push(c); });
    numeros.push(srLireAttente_(etq));
    const jsA = joursSansNumero(x);
    [plTexte_(x.cdt), plTexte_(x.chantier), plTexte_(x.type), plTexte_(x.precision).slice(0, PA_PRECISION_MAX), paDelaiCourt_(x.delai, o.aujourdhui), x.qte || '', x.prevue ? srTextePrevue_(etq) : etq, codesA.join(', '),
      x.heures === null || x.heures === undefined ? '' : x.heures, jsA.jours, jsA.reste, ''
    ].forEach((v, c) => { valeurs[i][c] = v; fonds[i][c] = PA_SANS_NUMERO_MODIFIABLES.indexOf(c + 1) > -1 ? PA_FOND.blanc : PA_FOND.programme; });      // (1.17) ✎ en blanc
    gras[i][PA_G.colNumero - 1] = 'bold';
    // (relecture du 11/12/2026) un refus du serveur, ou une attente de plus d'un jour, se lit ici, sans attendre « Vérifier l'atelier »
    // (planning 1.12 : dans la note de la case « N° », orange quand quelque chose ne va pas)
    if (x.prevue) { notes[i] = PA_PREVUE_AIDE; fonds[i][PA_G.colNumero - 1] = PA_FOND_PREVUE; }
    else notes[i] = x.refus ? '⚠ ' + x.refus + ' Corrige-la dans ' + SR_ONGLETS.series + ' (le numéro viendra au passage suivant) ; pour l’annuler, efface son « ⏳ » dans N° (ses jours placés sont alors retirés).'
        : (x.depuis && o.aujourdhui && x.depuis < o.aujourdhui ? '⚠ attend son numéro depuis le ' + x.depuis.slice(8, 10) + '/' + x.depuis.slice(5, 7) + ' : essaie le bouton « Numéroter… » de la page Séries de l’appli. Pour annuler : efface son « ⏳ » dans N°.' : PA_ATTENTE_AIDE);
    if (!x.prevue && (x.refus || (x.depuis && o.aujourdhui && x.depuis < o.aujourdhui))) fonds[i][PA_G.colNumero - 1] = PA_FOND.alerte;
    lundis.forEach((lundi, k) => {
      const code = plNomOnglet_(lundi);
      for (let j = 0; j < 5; j++) {
        const jour = plDecaler_(lundi, j), c = col(k, j), ici = placesA.filter(p => p.jour === jour);
        if (ici.length) {
          valeurs[i][c] = (ici.length > 1 ? '+' : '') + ici.map(p => codeA(p.nom)).join('+');
          const g = parNom[plNorm_(ici[0].nom)];
          fonds[i][c] = g && g.couleur ? g.couleur : PA_FOND.inconnu;
          if (delaiA && code > delaiA) { couleurs[i][c] = PL_ROUGE; gras[i][c] = 'bold'; }
        } else if (ferie(jour)) fonds[i][c] = PA_FOND.ferie;
        else if (delaiA && code === delaiA) fonds[i][c] = PA_FOND.delai;
      }
    });
  };
  // (planning 1.23, demande de Franck du 16/12/2026) LES SÉRIES SANS NUMÉRO (« ⏳ » et prévues) sont dans le groupe de LEUR type, après
  // les séries numérotées de ce type, par délai (sans délai : en bas), puis dans l'ordre de SÉRIES
  const delaiDe = x => plTexte_(x.delai) || '9999';
  const toutes = series.map((x, k) => ({ x: x, groupe: enBas(x) ? 2 : 0, rang: k })).concat((o.enAttente || []).map((x, k) => ({ x: x, sans: 1, groupe: 1, rang: k })));
  toutes.sort((a, b) => {
    const ra = rangDe(a.x), rb = rangDe(b.x), ta = plNorm_(a.x.type), tb = plNorm_(b.x.type);
    if (ra !== rb) return ra - rb;
    if (ta !== tb) return ta < tb ? -1 : 1;
    if (a.groupe !== b.groupe) return a.groupe - b.groupe;
    const da = a.sans ? delaiDe(a.x) : '', db = b.sans ? delaiDe(b.x) : '';      // (les numérotées sont déjà triées : leur rang suffit)
    return da < db ? -1 : da > db ? 1 : a.rang - b.rang;
  });
  let typeAvant = null;
  toutes.forEach(e => {
    if (plNorm_(e.x.type) !== typeAvant) { typeAvant = plNorm_(e.x.type); titrer(paTitreType_(e.x.type)); }
    if (e.sans) dessinerAttente(e.x); else dessinerSerie(e.x);
  });
  // … et LA LIGNE « ➕ » : le brouillon d'une nouvelle série. Ce que Franck y a tapé est remis tel quel par pagDessiner_.
  let ligBrouillon = 0;
  if (o.brouillon) {
    const i = ligne();
    numeros.push('');
    ligBrouillon = i + 1;
    for (let c = 0; c < PA_G.nbGauche; c++) fonds[i][c] = PA_BROUILLON_BLANCHES.indexOf(c + 1) > -1 ? PA_FOND.blanc : PA_FOND.programme;
    valeurs[i][PA_G.colCdt - 1] = PA_BROUILLON; gras[i][PA_G.colCdt - 1] = 'bold';
    notes[i] = PA_BROUILLON_AIDE;
  }
  return { valeurs: valeurs, fonds: fonds, couleurs: couleurs, gras: gras, notes: notes, nbCol: nbCol, ligEntetes: e + 1, lig1: e + 2, lundi0: lundi0, numeros: numeros, ligBrouillon: ligBrouillon, titres: titres };
}
// (planning 1.11) Les lignes de SÉRIES qui attendent leur numéro : créées par le planning (« Réf. » qui commence par « PLN- »), leur
// case « N° » porte une étiquette « ⏳a3f9 ». Une ligne annulée n'attend plus. Rend [{ etiquette, ref, chantier, type, precision, delai, heures, ligne }].
// (planning 1.16) tapees : les heures tapées (colonne AF, reg.heuresTapees), dans l'ordre des lignes ; elles l'emportent sur la fiche
function paEnAttente_(lignes, tapees, qtes, cdts) {
  const liste = [], etq = srEtiquettes_(lignes);
  (lignes || []).forEach((r, i) => {
    const n = plTexte_(r[SR_C.numero - 1]), ref = plTexte_(r[SR_C.ref - 1]);
    const prevue = srEstPrevue_(n);      // (planning 1.17) une série prévue est lue avec celles qui attendent, avec son drapeau
    if ((n.indexOf(PA_ATTENTE) !== 0 && !prevue) || ref.indexOf(PA_REF_PLANNING) !== 0 || plNorm_(r[SR_C.etat - 1]) === plNorm_(SR_ETATS.annulee)) return;
    // (relecture du 12/12) une ligne recopiée à la main : une seule ligne « ⏳ » par étiquette, celle que garde le registre
    const e = srEtiquetteDeRef_(ref);
    if (e && etq[e] && etq[e].ligne !== i + 2) return;
    const m = /(\d{2})\/(\d{2})\/(\d{4})/.exec(plTexte_(r[SR_C.demandee - 1]));
    liste.push({ etiquette: srEtiquetteDeRef_(ref) || srEtiquetteDeNumero_(n) || n, prevue: prevue, ref: ref, chantier: plTexte_(r[SR_C.chantier - 1]), type: plTexte_(r[SR_C.type - 1]), precision: plTexte_(r[SR_P.precision - 1]),
      delai: plTexte_(r[SR_C.semaine - 1]), heures: (h => (h !== null && h > 0 ? h : pvNombre_(r[SR_P.heuresFiche - 1])))(pvNombre_((tapees || [])[i])), ligne: i + 2, depuis: m ? m[3] + '-' + m[2] + '-' + m[1] : '',
      qte: (q => (typeof q === 'number' && q > 0 ? q : ''))(paQteTapee_((qtes || [])[i])),      // (planning 1.17) la Qté tapée (colonne AE)
      cdtTape: plTexte_((cdts || [])[i]),      // (planning 1.18) le conducteur tapé (colonne AG)
      refus: (rq => { const k = rq.indexOf(PA_REFUS_SERVEUR); return k < 0 ? '' : rq.slice(k).split(' — ')[0].slice(0, 140); })(plTexte_(r[SR_C.remarque - 1])) });
  });
  return liste;
}
// (planning 1.15) « Qté ✎ » : ce qui est tapé → un nombre entier de 1 à 9999 ; '' si la case est vidée ; null si ce n'est pas un nombre seul
function paQteTapee_(v) {
  if (v === null || v === undefined || (typeof v === 'string' && plTexte_(v) === '')) return '';
  if (typeof v === 'number') return v >= 1 && v <= 9999 && Math.round(v) === v ? v : null;
  if (Object.prototype.toString.call(v) === '[object Date]') return null;
  const t = plTexte_(v);
  return /^\d{1,4}$/.test(t) && Number(t) >= 1 ? Number(t) : null;
}
// (planning 1.11) « Faite ✎ » : ce qui est tapé → une date (AAAA-MM-JJ) ; '' si la case est vidée ; null si ce n'est pas lisible.
// « x », « a », « ok », « oui », « fait » = aujourd'hui ; « 12/12 » = le 12 décembre de l'année (de l'an dernier si ce serait dans plus d'un mois).
function paFaiteTapee_(v, aujourdhui) {
  if (v instanceof Date || (v && typeof v.getFullYear === 'function')) return srIso_(v) || null;
  const brut = plTexte_(v);
  if (!brut) return '';
  if (!/\d/.test(brut) && ['x', 'a', 'ok', 'oui', 'fait', 'faite', 'auj', 'aujourdhui'].indexOf(plNorm_(brut).replace(/[^a-z]/g, '')) > -1) return aujourdhui;
  const m = /^(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{2}|\d{4}))?$/.exec(brut);
  if (m) {
    const an = m[3] ? Number(m[3].length === 2 ? '20' + m[3] : m[3]) : Number(aujourdhui.slice(0, 4));
    const de = a => a + '-' + plDeux_(Number(m[2])) + '-' + plDeux_(Number(m[1]));
    let iso = de(an);
    if (!m[3] && plEstIso_(iso) && iso > plDecaler_(aujourdhui, 31)) iso = de(an - 1);
    return plEstIso_(iso) ? iso : null;
  }
  return srIso_(brut) || null;
}
// L'alerte d'une ligne, avec ou sans le signal « matériel » (il change quand COMMANDES change, entre deux dessins)
function paAlerteMateriel_(texte, materiel) {
  const parts = plTexte_(texte).replace(CD_ALERTE, '').split('·').map(plTexte_).filter(x => x && x !== PA_ALERTES.materiel);
  if (materiel) { const i = [PA_ALERTES.delai, PA_ALERTES.retard, PA_ALERTES.fenetre, PA_ALERTES.sansDelai].filter(a => parts.indexOf(a) > -1).length; parts.splice(i, 0, PA_ALERTES.materiel); }
  return parts.length ? CD_ALERTE + ' ' + parts.join(' · ') : '';
}
// Les cases d'une saisie, désignées par ce qu'elles DISENT (la série, le jour) et non par leur place dans la grille :
// cellules = [{ ligne, colonne, texte }] → [{ numero, jour, texte }] (ce qui n'est pas une case de jour d'une ligne de série est ignoré)
function paCases_(cellules, lig1, numeros, lundi0, nbSemaines) {
  const N = nbSemaines || PA_SEMAINES, cases = [];
  (cellules || []).forEach(c => {
    const numero = (numeros || [])[c.ligne - lig1], pos = c.colonne - PA_G.colJour1;
    if (!numero || c.ligne < lig1 || pos < 0 || pos >= 5 * N) return;
    cases.push({ numero: numero, jour: plDecaler_(lundi0, 7 * Math.floor(pos / 5) + (pos % 5)), texte: c.texte });
  });
  return cases;
}
// Plusieurs saisies → une seule liste de cases : pour une même case (série, jour), la DERNIÈRE frappe compte.
function paFusion_(listes) {
  const o = {}, ordre = [];
  (listes || []).forEach(cases => (cases || []).forEach(c => { const k = c.numero + '|' + c.jour; if (!(k in o)) ordre.push(k); o[k] = c; }));
  return ordre.map(k => o[k]);
}
// CE QUE DEMANDE UNE SAISIE dans la grille, sans rien écrire.
//   o = { cases: [{ numero, jour, texte }] (ou cellules: [{ ligne, colonne, texte }], lig1, numeros, lundi0, nbSemaines), gars, aujourdhui, ferie, placements, absent: (nom, jour) → vrai }
// Pour chaque case de jour d'une ligne de série : les gars voulus (ce qui est tapé) comparés aux gars placés (les semaines et
// les placements gardés). Rend { ops: [{ numero, jour, ajouter: [noms], retirer: [noms] }], refus: [texte], aujourdhui: vrai si une série est placée le jour même }.
// Jamais dans le passé (une série passée « en cours » ne revient pas en arrière) ; jamais un jour férié ni un jour d'absence entière.
function paDemande_(o) {
  const ops = [], refus = [];
  let leJourMeme = false;
  (o.cases || paCases_(o.cellules, o.lig1, o.numeros, o.lundi0, o.nbSemaines)).forEach(c => {
    const numero = c.numero, jour = c.jour;
    const lu = paLireSaisie_(c.texte, o.gars);
    if (lu.inconnus.length) { refus.push(numero + ', ' + psJour_(jour) + ' : « ' + lu.inconnus.join(' ').slice(0, 20) + ' » n’est pas l’initiale d’un gars de l’atelier'
      + ((o.gars || []).length ? ' (' + o.gars.slice(0, 8).map(g => g.code + ' = ' + g.nom).join(', ') + ')' : ' (aucun gars d’atelier connu : crée d’abord la semaine en cours)')); return; }
    const places = ((o.placements && o.placements[numero]) || []).filter(p => p.jour === jour).map(p => p.nom);
    const dans = (liste, nom) => liste.some(x => plNorm_(x) === plNorm_(nom));
    let ajouter = lu.noms.filter(n => !dans(places, n));
    const retirer = places.filter(n => !dans(lu.noms, n));
    if (!ajouter.length && !retirer.length) return;
    if (jour < o.aujourdhui) { refus.push(numero + ', ' + psJour_(jour) + ' : ce jour est passé (il se corrige dans l’onglet de sa semaine)'); return; }
    if (ajouter.length && o.ferie && o.ferie(jour)) { refus.push(numero + ', ' + psJour_(jour) + ' : jour non travaillé (' + o.ferie(jour) + ')'); return; }
    if (o.absent) ajouter = ajouter.filter(n => { const lib = o.absent(n, jour); if (!lib) return true; refus.push(numero + ', ' + psJour_(jour) + ' : ' + paPhraseAbsent_(n, lib)); return false; });
    if (!ajouter.length && !retirer.length) return;
    if (ajouter.length && jour === o.aujourdhui && !srLireAttente_(numero)) leJourMeme = true;
    ops.push({ numero: numero, jour: jour, ajouter: ajouter, retirer: retirer });
  });
  return { ops: ops, refus: refus, aujourdhui: leJourMeme };
}
// Les séries FERMÉES encore écrites dans une case : annulée (l'appli peut annuler une série numérotée) dans une case d'aujourd'hui
// ou à venir, faite dans une case à venir. Rien n'est retiré tout seul : c'est signalé, la case se corrige à la main.
//   lignes = les lignes de SÉRIES ; placements = srPlacements_(…). Rend [texte].
// (planning 1.12) « Vérifier l'atelier » propose de les retirer (fenêtre Oui / Non) : paFermeesCases_ en rend le détail.
function paFermeesCases_(lignes, placements, aujourdhui) {
  const liste = [], vus = {};
  (lignes || []).forEach(r => {
    const lu = srLireNumero_(r[SR_C.numero - 1]), etat = plNorm_(r[SR_C.etat - 1]);
    if (!lu || lu.reste || vus[lu.numero]) return;
    vus[lu.numero] = true;
    const annulee = etat === plNorm_(SR_ETATS.annulee), faite = etat === plNorm_(SR_ETATS.faite);
    if (!annulee && !faite) return;
    const ou = ((placements || {})[lu.numero] || []).filter(p => (annulee ? p.jour >= aujourdhui : p.jour > aujourdhui));
    if (ou.length) liste.push({ numero: lu.numero, etat: annulee ? 'annulée' : 'faite', cases: ou.map(p => ({ jour: p.jour, nom: p.nom })) });
  });
  return liste;
}
function paFermeesPlacees_(lignes, placements, aujourdhui) {
  return paFermeesCases_(lignes, placements, aujourdhui).map(x => x.numero + ' est ' + x.etat + ' mais encore écrite dans ' + x.cases.length + ' case(s) (' + x.cases[0].nom + ' ' + psJour_(x.cases[0].jour)
    + (x.cases.length > 1 ? '…' : '') + ') : menu « Vérifier l’atelier » pour les retirer');
}

// ══════════════════════════════════════════════════════════
// LES GESTES SUR LE SHEET (ss = le classeur « Planning Loué »)
// ══════════════════════════════════════════════════════════
// Le premier lundi écrit dans la grille (case B2). Sheets a pu en faire une date : il est relu dans les deux cas.
function pagLundiEcrit_(v) { return srIso_(v) || plTexte_(v); }
function pagFerie_(ss) {
  let pentecote = false, vendrediFerme = false;
  try { const r = pvgReglages_(ss); pentecote = r.pentecoteTravaille === true; vendrediFerme = r.vendrediFerme === true; } catch (err) { pentecote = false; vendrediFerme = false; }
  return iso => psFerie_(iso, { pentecoteTravaille: pentecote, vendrediFerme: vendrediFerme });
}
// PLACEMENTS À VENIR, tel qu'il est : { sh, lignes } ; null si l'onglet n'existe pas (prévision pas installée : rien ne change)
function pagMemoireLire_(ss) {
  const sh = ss.getSheetByName(PA_ONGLETS.memoire);
  if (!sh) return null;
  // une seule lecture (la ligne des titres est lue avec le reste, puis laissée de côté)
  const lignes = sh.getDataRange().getValues().slice(1, 1 + PA_MAX.memoire).map(r => { const l = r.slice(0, PA_M.nbCol); while (l.length < PA_M.nbCol) l.push(''); return l; });
  return { sh: sh, lignes: lignes };
}
// Réécrire PLACEMENTS À VENIR, seulement s'il change. entrees = [{ numero, jour, nom, probleme }] ; illisibles = lignes brutes gardées
function pagMemoireEcrire_(mem, entrees, illisibles) {
  // (planning 1.12) un placement gardé sous une étiquette « ⏳ » reste écrit sous cette étiquette (le numéro s'y retrouve par le registre)
  const voulu = (entrees || []).map(e => [e.etiquette || e.numero, e.jour, e.nom, plTexte_(e.probleme)]).concat(illisibles || []);
  const avant = mem.lignes.map(r => [0, 1, 2, 3].map(k => (k === 1 ? (srIso_(r[1]) || plTexte_(r[1])) : plTexte_(r[k])))).filter(r => r.some(Boolean));
  if (JSON.stringify(avant) === JSON.stringify(voulu)) return false;
  if (voulu.length) mem.sh.getRange(2, 1, voulu.length, PA_M.nbCol).setNumberFormat('@').setValues(voulu);
  if (mem.lignes.length > voulu.length) mem.sh.getRange(2 + voulu.length, 1, mem.lignes.length - voulu.length, PA_M.nbCol).clearContent();
  mem.lignes = voulu;
  return true;
}
// Les lundis des onglets de semaine qui existent : { '2026-12-14': true }
function pagOngletsSemaine_(ss) {
  return plMemo_('onglets', () => {
    const o = {};
    ss.getSheets().forEach(sh => { const l = plLundiDeNom_(sh.getName()); if (l) o[l] = true; });
    return o;
  });
}
// Les absences acceptées, lues dans l'onglet ABSENCES (le journal) ; {} s'il n'existe pas
// (planning 1.19) avec celles du CALENDRIER DES ABSENCES (l'onglet compilé, caché) : le calendrier d'abord, les absences acceptées
// ensuite — une absence acceptée pour toute la journée l'emporte
function pagAbsences_(ss) { return plMemo_('absences', () => pagAbsencesLues_(ss)); }
function pagAbsencesLues_(ss) { return paAbsences_(pagLignesCalendrier_(ss).concat(pagLignesAbsences_(ss))); }
function pagLignesAbsences_(ss) {
  try {
    const sh = ss.getSheetByName(PL_ONGLETS.absences), n = sh ? Math.max(0, sh.getLastRow() - 1) : 0;
    return n ? sh.getRange(2, 1, Math.min(n, 2000), 6).getValues() : [];
  } catch (err) { console.error('prévision atelier, absences :', err && err.message); return []; }
}
function pagLignesCalendrier_(ss) {
  try {
    const sh = typeof CA_LU !== 'undefined' ? ss.getSheetByName(CA_LU) : null, n = sh ? Math.max(0, sh.getLastRow() - 1) : 0;
    return n ? sh.getRange(2, 1, Math.min(n, 6000), 6).getValues() : [];
  } catch (err) { console.error('prévision atelier, calendrier des absences :', err && err.message); return []; }
}
// (planning 1.19) LES FILES DES SAISIES (initiales et cases de gauche) : connues des deux programmes, pour que tout dessin de la grille
// laisse en place une case de gauche qui attend son tour (planning/PrevisionSaisie.gs les remplit). (planning 1.21 bis) Le programme de
// PUBLICATION, lui, est un projet à part : il n'a pas de « propriétés du document » (Google rend null) et ne voit donc pas la file.
// Rien n'est perdu : la saisie reste en file, et le planning l'écrit et la remet dans sa case à son passage (pagRemettreGauche_).
const PA_FILE = { prefixe: 'PA_FILE_', dureeMs: 45000, tourMs: 16000, vivanteMs: 16000, taille: 8000, limiteMs: 21000, commandesMs: 23000, departMs: 12000 };
const PA_FILE_G = 'PA_GAUCHE_';
function pagFileGLire_(lundi0, maintenant) {
  try {
    const store = PropertiesService.getDocumentProperties();
    if (!store) return null;      // le programme de publication : pas de file à lire, et ce n'est pas une panne
    const tout = store.getProperties(), bonnes = [], perimees = [];
    const val = v => (v && typeof v === 'object' && typeof v.d === 'number' ? new Date(v.d) : v);
    Object.keys(tout).filter(k => k.indexOf(PA_FILE_G) === 0).forEach(k => {
      let e = null;
      try { e = JSON.parse(tout[k]); } catch (err) { e = null; }
      if (!e || !Array.isArray(e.cellules) || !e.rect || e.lundi0 !== lundi0 || !(maintenant - Number(e.t) < PA_FILE.dureeMs)) { perimees.push(k); return; }
      bonnes.push({ cle: k, t: Number(e.t), rect: e.rect, cellules: e.cellules.map(c => ({ numero: plTexte_(c[0]), colonne: Number(c[1]), valeur: val(c[2]) })).filter(c => c.numero && c.colonne) });
    });
    perimees.forEach(k => { try { store.deleteProperty(k); } catch (err) { /* au passage suivant */ } });
    return bonnes.sort((a, b) => (a.t !== b.t ? a.t - b.t : (a.cle < b.cle ? -1 : 1)));
  } catch (err) { console.error('prévision atelier, file de gauche (lecture) :', err && err.message); return null; }
}
// les cases de gauche en file : { « numéro|colonne » : vrai } (le dessin ne les réécrit pas tant qu'elles attendent)
function pagFileGCases_(lundi0) {
  const o = {};
  (pagFileGLire_(lundi0, new Date().getTime()) || []).forEach(e => e.cellules.forEach(c => { o[c.numero + '|' + c.colonne] = true; }));
  return o;
}
// (planning 1.19) le CALENDRIER DES ABSENCES (planning/Calendrier.gs, programme du planning) : ses onglets d'année et l'onglet compilé
// sont connus des deux programmes (le programme de publication lit les absences compilées et range les onglets)
const CA_PREFIXE = 'CALENDRIER ';
const CA_LU = 'CALENDRIER (lu par le programme)';
function caAnneeDeNom_(nom) {
  const m = /^CALENDRIER (\d{4})-(\d{4})$/.exec(String(nom || ''));
  return m && Number(m[2]) === Number(m[1]) + 1 ? Number(m[1]) : 0;
}
// (planning 1.19) ce qui se dit d'un gars absent : « Paul M. est en formation ce jour-là » (l'absence lue dans la case ou le calendrier)
function paPhraseAbsent_(nom, libelle) {
  const p = plNorm_(plPart_(plTexte_(libelle)).texte);
  const phrases = { formation: 'est en formation', ecole: 'est à l’école', conges: 'est en congés', rtt: 'est en RTT', recuperation: 'est en récupération', ferie: 'ne travaille pas (férié)' };
  return nom + ' ' + (phrases[p] || 'est absent') + ' ce jour-là';
}
// L'absence d'une case de semaine (« Formation », « ½ Congés »), ou ''
function paAbsenceDeCase_(valeur) { const l = plMorceaux_(valeur).filter(x => plEstAbsence_(plPart_(x).texte))[0]; return l ? plPart_(l).texte : ''; }
// Appelée par le calcul des états (srgCalculer_), juste après la lecture des semaines : ajoute à « lues » les semaines pas encore
// créées, fabriquées d'après PLACEMENTS À VENIR. UNE SEMAINE N'EST FABRIQUÉE QUE SI son onglet n'existe pas ET qu'elle est APRÈS la
// semaine en cours (un placement gardé ne fait jamais passer une série « en cours »). Tout autre placement gardé (son onglet
// existe, ou c'est la semaine en cours) ATTEND : il n'est compté nulle part, il est signalé, et le programme du planning le versera.
// Rend { mem, entrees, enAttente, garsAVenir, lundi0, existe, absences, ecarts }, ou null si la prévision n'est pas installée.
function pagAVenir_(ss, reg, lues, aujourdhui, remarques, lectureSeule) {
  const mem = pagMemoireLire_(ss);
  if (!mem) return null;
  const lundi0 = plLundi_(aujourdhui), existe = pagOngletsSemaine_(ss), net = paMemoire_(mem.lignes, srOuvertes_(reg.lignes), lundi0, reg.etiquettes), ecarts = [];
  // Le programme de publication SIGNE son passage (case F1) : « Vérifier l'atelier » contrôle qu'il est à la même version que le
  // programme du planning. Un programme de publication resté à l'ancienne version ne compterait pas les placements à venir.
  if (typeof pubNuit_ === 'function') pagSigner_(ss, aujourdhui, mem.sh);
  net.retirees.slice(0, 8).forEach(x => remarques.push(PA_ONGLETS.memoire + ' : placement retiré — ' + x + '.'));
  if (net.retirees.length > 8) remarques.push(PA_ONGLETS.memoire + ' : … et ' + (net.retirees.length - 8) + ' autre(s) placement(s) retiré(s).');
  if (net.illisibles.length) { remarques.push(PA_ONGLETS.memoire + ' : ' + net.illisibles.length + ' ligne(s) illisible(s), jamais utilisée(s) (à corriger ou à effacer).'); ecarts.push(net.illisibles.length + ' ligne(s) illisible(s) dans ' + PA_ONGLETS.memoire); }
  // (relecture du 12/12) une même référence « PLN- » sur plusieurs lignes de SÉRIES (une ligne recopiée à la main) : c'est dit
  Object.keys(reg.etiquettes || {}).forEach(e => { const x = reg.etiquettes[e]; if (x.doubles > 1) remarques.push(SR_ONGLETS.series + ' : la série ' + (x.attente ? e : x.numero + ' (' + e + ')')
    + ' a sa référence sur ' + x.doubles + ' lignes (une ligne recopiée ?) : seule la ligne ' + x.ligne + ' compte ; annule les autres.'); });
  const fabriquee = e => !existe[plLundi_(e.jour)] && plLundi_(e.jour) > lundi0;
  const enAttente = net.entrees.filter(e => !fabriquee(e)), aVenir = net.entrees.filter(fabriquee);
  // (planning 1.12) UNE SÉRIE TAPÉE DANS LE PLANNING, PLACÉE AVANT SON NUMÉRO dans une semaine DÉJÀ CRÉÉE : rien n'est écrit dans la
  // semaine tant que le numéro n'est pas là (une case de semaine ne porte jamais de texte provisoire), mais ses jours COMPTENT tout
  // de suite : ils sont ajoutés ici, EN MÉMOIRE seulement, à ce qui a été lu dans la case du gars (états, charge, grille). Le
  // programme du planning les écrira dans la semaine dès que le numéro sera arrivé (pagVerser_). La semaine lue est copiée avant
  // d'être complétée : ce qui a été lu dans le Sheet n'est jamais modifié.
  const copiees = {};
  enAttente.forEach(e => {
    const lundi = plLundi_(e.jour);
    if (!e.etiquette || e.probleme || !existe[lundi]) return;      // (un jour déjà passé reste compté : il sera écrit avec le numéro)
    let k = -1;
    lues.semaines.forEach((s, i) => { if (!s.virtuelle && s.lundi === lundi) k = i; });
    if (k < 0) return;
    if (!copiees[lundi]) {
      lues.semaines = lues.semaines.slice();
      lues.semaines[k] = Object.assign({}, lues.semaines[k], { atelier: lues.semaines[k].atelier.map(g => Object.assign({}, g, { jours: (g.jours || []).slice() })) });
      copiees[lundi] = true;
    }
    const g = lues.semaines[k].atelier.filter(x => plNorm_(x.nom) === plNorm_(e.nom))[0];
    if (!g) { e.pasLa = true; return; }
    const j = psJourSemaine_(e.jour), avant = plTexte_(g.jours[j]);
    if (!plMorceaux_(avant).some(l => { const s = srSerieDe_(l, reg.parNumero); return !!s && s.numero === e.numero; })) g.jours[j] = avant ? avant + '\n' + e.numero : e.numero;
    e.compte = true;
  });
  enAttente.forEach(e => {
    if (e.compte && !srLireNumero_(e.numero)) return;
    if (e.compte) {      // (relecture du 12/12) le numéro est arrivé : la semaine ne porte pas encore ce jour — une semaine publiée maintenant ne l'aurait pas
      const dit = e.numero + ' ' + e.nom + ' ' + psJour_(e.jour) + ' : pas encore écrit dans sa semaine (le numéro vient d’arriver ; ouvre PRÉVISION ATELIER ou menu « Vérifier l’atelier » avant de publier)';
      ecarts.push(dit); if (ecarts.length <= 12) remarques.push(PA_ONGLETS.memoire + ' : ' + dit + '.'); return;
    }
    if (e.pasLa) { const dit = e.numero + ' ' + e.nom + ' ' + psJour_(e.jour) + ' : ' + e.nom + ' n’est pas dans l’atelier de cette semaine (à replacer ou à effacer)'; ecarts.push(dit); if (ecarts.length <= 12) remarques.push(PA_ONGLETS.memoire + ' : ' + dit + '.'); return; }
    const quoi = e.numero + ' ' + e.nom + ' ' + psJour_(e.jour) + ' : ' + (existe[plLundi_(e.jour)] ? 'pas encore versé dans sa semaine' + (e.probleme ? ' (' + e.probleme + ')' : '') : 'la semaine en cours n’est pas créée');
    ecarts.push(quoi);
    if (ecarts.length <= 12) remarques.push(PA_ONGLETS.memoire + ' : ' + quoi + '.');
  });
  // (lectureSeule : le verrou du document n'a pas pu être pris — une saisie est en cours ailleurs — : rien n'est réécrit ici)
  if (!lectureSeule) { try { pagMemoireEcrire_(mem, net.entrees, net.illisibles); } catch (err) { console.error('placements à venir, écriture :', err && err.message); } }
  // les gars de l'atelier pour les semaines à venir : ceux de la dernière semaine créée
  const reelles = lues.semaines.filter(s => !s.virtuelle), derniere = reelles.length ? reelles[reelles.length - 1] : null;
  // (aucune semaine créée depuis la semaine dernière — un retour de congés — : ceux du dernier onglet de semaine, quel que soit son âge)
  const garsAVenir = derniere ? derniere.atelier.map(g => plTexte_(g.nom)).filter(Boolean) : pagAtelierAncien_(ss, existe);
  // (planning 1.10) LES RENFORTS (SALARIÉS, colonne G) : un gars en renfort n'est à l'atelier que les semaines de son renfort. Une
  // semaine pas encore créée a donc SES gars : ceux de la dernière semaine créée, moins ceux dont le renfort est fini, plus ceux dont
  // le renfort couvre cette semaine-là. Sans marque de renfort, rien ne change.
  const sal = pagSalaries_(ss), renforts = pagRenforts_(sal), renfortDe = {};
  renforts.forEach(r => { renfortDe[plNorm_(r.nom)] = r; });
  const garsDe = lundi => {
    const code = plNomOnglet_(lundi), noms = garsAVenir.filter(n => { const r = renfortDe[plNorm_(n)]; return !r || code <= r.a; });
    renforts.forEach(r => { if (r.de <= code && code <= r.a && !noms.some(n => plNorm_(n) === plNorm_(r.nom))) noms.push(r.nom); });
    return noms;
  };
  if (derniere) derniere.atelier.forEach(g => { const r = renfortDe[plNorm_(g.nom)], code = plNomOnglet_(derniere.lundi); if (r && code > r.a) remarques.push('Renfort : ' + g.nom + ' est encore à l’atelier dans la semaine ' + code
    + ' alors que son renfort s’arrête à ' + r.a + ' (menu « Renfort à l’atelier… » pour le prolonger ou le terminer ; pour le garder à l’atelier, efface sa case « Renfort » dans ' + PL_ONGLETS.salaries + ').'); });
  const partis = {};
  aVenir.forEach(e => { const la = garsDe(plLundi_(e.jour)); if (la.length && !la.some(n => plNorm_(n) === plNorm_(e.nom))) partis[e.nom] = (partis[e.nom] || 0) + 1; });
  Object.keys(partis).forEach(nom => { const rf = renfortDe[plNorm_(nom)], quoi = nom + (rf ? ' n’est en renfort à l’atelier que de ' + rf.de + ' à ' + rf.a : ' n’est plus dans l’atelier de la dernière semaine créée')
    + ' : ' + partis[nom] + ' placement(s) gardé(s) à son nom' + (rf ? ' en dehors de ces semaines' : ''); ecarts.push(quoi); remarques.push(PA_ONGLETS.memoire + ' : ' + quoi + ' (à replacer ou à effacer).'); });
  const lundis = [];
  for (let k = 1; k < PA_SEMAINES; k++) { const l = plDecaler_(lundi0, 7 * k); if (!existe[l]) lundis.push(l); }
  // un placement gardé plus loin que les semaines affichées (« Placer une série », par exemple) : sa semaine est fabriquée aussi, pour qu'il
  // soit compté dans les jours placés ; il se verra dans la grille quand la fenêtre l'atteindra
  const auDela = {};
  aVenir.forEach(e => { const l = plLundi_(e.jour); if (lundis.indexOf(l) < 0) { lundis.push(l); auDela[l] = true; } });
  if (Object.keys(auDela).length) remarques.push(PA_ONGLETS.memoire + ' : des placements sont gardés pour ' + Object.keys(auDela).length + ' semaine(s) plus lointaine(s) que les ' + PA_SEMAINES + ' affichées ; ils sont comptés, et se verront quand leur semaine entrera dans l’onglet.');
  const absences = pagAbsences_(ss);
  // une série gardée un jour d'absence entière du gars : elle ne compte pas (comme dans une semaine), et c'est signalé
  aVenir.forEach(e => { const a = absences[plNorm_(e.nom)] ? absences[plNorm_(e.nom)][e.jour] : ''; if (a && !plPart_(a).quarts) { const quoi = e.numero + ' ' + e.nom + ' ' + psJour_(e.jour) + ' : ' + e.nom + ' est absent (' + a + ')'; ecarts.push(quoi); remarques.push(PA_ONGLETS.memoire + ' : ' + quoi + '.'); } });
  const virtuelles = paSemainesAVenir_({ entrees: aVenir, lundis: lundis, gars: garsAVenir, garsDe: garsDe, ferie: pagFerie_(ss), absences: absences });
  lues.semaines = lues.semaines.concat(virtuelles).sort((a, b) => (a.lundi < b.lundi ? -1 : 1));
  return { mem: mem, entrees: net.entrees, enAttente: enAttente, garsAVenir: garsAVenir, garsDe: garsDe, renforts: renforts, fiche: sal.parNom, lundi0: lundi0, existe: existe, absences: absences, ecarts: ecarts };
}
// Le programme de publication signe sa version (case F1 de PLACEMENTS À VENIR) : à chaque calcul de nuit, et à « verifierPublication »
// (lancée à la main juste après avoir recollé le programme : pas besoin d'attendre la nuit). Rend false si l'onglet n'existe pas.
function pagSigner_(ss, aujourdhui, feuille) {
  try {
    const sh = feuille || ss.getSheetByName(PA_ONGLETS.memoire);
    if (!sh) return false;
    const v = PL_VERSION + ' — ' + aujourdhui, c = sh.getRange(1, PA_M.colVersion);
    if (plTexte_(c.getValue()) !== v) c.setNumberFormat('@').setValue(v);
    return true;
  } catch (err) { console.error('placements à venir, signature :', err && err.message); return false; }
}
// Les gars de l'atelier du DERNIER onglet de semaine qui existe (même ancien) ; [] s'il n'y en a aucun ou s'il est illisible
function pagAtelierAncien_(ss, existe) {
  const lundis = Object.keys(existe || {}).sort();
  if (!lundis.length) return [];
  try {
    const sh = ss.getSheetByName(plNomOnglet_(lundis[lundis.length - 1])), nb = sh ? sh.getLastRow() : 0;
    const s = nb >= PL_S.lig1 ? plLireSemaine_(sh.getRange(1, 1, nb, PL_S.nbCol).getValues()) : null;
    return s ? s.atelier.map(g => plTexte_(g.nom)).filter(Boolean) : [];
  } catch (err) { console.error('prévision atelier, dernière semaine :', err && err.message); return []; }
}
// Le témoin de la grille (programme du planning) : le programme de publication est-il en retard d'une version ?
// version = F1, vu = G1. Rend { phrase ('' si tout va bien), vu (ce que G1 doit contenir) }. F1 vide le jour même : on attend la nuit.
function paRetardPublication_(version, vu, aujourdhui) {
  const v = plTexte_(version), d = plTexte_(vu);
  if (v.indexOf(PL_VERSION + ' ') === 0) return { phrase: '', vu: '' };
  if (v) return { phrase: 'le programme de publication est en « ' + v.split(' — ')[0] + ' », pas en « ' + PL_VERSION + ' » : recolle le fichier 2-Programme-de-publication', vu: d || aujourdhui };
  if (plEstIso_(d) && d < aujourdhui) return { phrase: 'le programme de publication n’a fait aucun passage de nuit en « ' + PL_VERSION + ' » (pas recollé, ou ses déclencheurs sont arrêtés)', vu: d };
  return { phrase: '', vu: plEstIso_(d) ? d : aujourdhui };
}
// (planning 1.12) La dernière fois que le programme de publication n'a pas pu mettre la grille à jour tout seul ('' : jamais, ou réparé depuis)
function pagPannePublication_(ss) {
  try { const sh = ss.getSheetByName(PA_ONGLETS.memoire); return sh && sh.getMaxColumns() >= PA_M.colPanne ? plTexte_(sh.getRange(1, PA_M.colPanne).getValue()) : ''; }
  catch (err) { return ''; }
}
// Le programme de publication est-il à la même version ? '' si oui ; sinon la phrase à dire (appelée par « Vérifier l'atelier »).
function pagVersionPublication_(ss) {
  const sh = ss.getSheetByName(PA_ONGLETS.memoire);
  if (!sh) return '';
  const v = plTexte_(sh.getRange(1, PA_M.colVersion).getValue());
  if (v.indexOf(PL_VERSION + ' ') === 0) return '';
  return v ? '⚠ Le programme de publication est en « ' + v.split(' — ')[0] + ' », pas en « ' + PL_VERSION + ' » : recolle le fichier 2-Programme-de-publication. Tant qu’il est en retard, son calcul de '
      + 'nuit ne compte pas les placements des semaines pas encore créées (ils ne sont pas perdus : le prochain calcul fait ici les remet).'
    : '• Le programme de publication n’a pas encore signé sa version « ' + PL_VERSION + ' » dans le planning (case F1 de l’onglet ' + PA_ONGLETS.memoire + '). '
      + 'Si tu viens de le recoller : dans le projet de publication, lance « verifierPublication » (il signe tout de suite), puis relance « Vérifier l’atelier ». '
      + 'Sinon il signera à son passage de cette nuit. S’il n’a pas été recollé, son calcul de nuit ne compte pas les placements des semaines pas encore créées.';
}
// (planning 1.10) L'ONGLET SALARIÉS, POUR L'ATELIER : l'initiale et la couleur fixes de chacun, son renfort, son véhicule habituel.
// Les colonnes E à G ne sont LUES que si leurs titres sont ceux du programme (posés par « Vérifier l'atelier ») : sinon tout reste
// comme avant (initiales calculées, couleurs dans l'ordre). Lu par les deux programmes ; écrit par les menus du planning seulement.
// Rend { installe, parNom: { nom sans majuscules : { nom, ligne, vehicule, code, numero, renfort: { de, a, pose } ou null } } }.
function pagSalaries_(ss) { return plMemo_('salaries', () => pagSalariesLus_(ss)); }
function pagSalariesLus_(ss) {
  const o = { installe: false, parNom: {} };
  let sh = null;
  try { sh = ss.getSheetByName(PL_ONGLETS.salaries); } catch (err) { sh = null; }
  if (!sh) return o;
  const A = PL_SAL_A, n = sh.getLastRow(), large = Math.min(sh.getMaxColumns(), A.colRenfort);
  if (n < 1 || large < 3) return o;
  const v = sh.getRange(1, 1, n, large).getValues();
  o.installe = large >= A.colRenfort && A.reperes.every((r, k) => plNorm_(v[0][A.colCode - 1 + k]).indexOf(r) === 0);
  for (let i = 1; i < n; i++) {
    const nom = plTexte_(v[i][0]), k = plNorm_(nom);
    if (!k || o.parNom[k]) continue;
    o.parNom[k] = { nom: nom, ligne: i + 1, vehicule: plTexte_(v[i][2]), code: o.installe ? plTexte_(v[i][A.colCode - 1]) : '', numero: o.installe ? plTexte_(v[i][A.colCouleur - 1]) : '',
      renfort: o.installe ? plRenfortLire_(v[i][A.colRenfort - 1]) : null };
  }
  return o;
}
function pagRenforts_(sal) {
  const p = (sal && sal.parNom) || {};
  return Object.keys(p).map(k => p[k]).filter(x => x.renfort).map(x => ({ nom: x.nom, de: x.renfort.de, a: x.renfort.a, pose: x.renfort.pose, vehicule: x.vehicule }));
}
// Les gars de la grille, avec leur initiale et leur couleur : ceux des semaines créées de la fenêtre, les plus récents d'abord
// (planning 1.10 : l'initiale et la couleur sont celles de SALARIÉS quand elles y sont écrites ; un renfort prévu dans les semaines
// affichées a sa ligne de charge, même si aucune de ses semaines n'est encore créée)
function pagGars_(lues, aVenir) {
  const noms = [], ajouter = n => { const t = plTexte_(n); if (t && !noms.some(x => plNorm_(x) === plNorm_(t))) noms.push(t); };
  ((aVenir && aVenir.garsAVenir) || []).forEach(ajouter);
  const lundi0 = aVenir ? aVenir.lundi0 : '';
  lues.semaines.filter(s => !s.virtuelle && s.lundi >= lundi0).slice().reverse().forEach(s => (s.atelier || []).forEach(g => ajouter(g.nom)));
  if (aVenir && aVenir.renforts && lundi0) {
    const debut = plNomOnglet_(lundi0), fin = plNomOnglet_(plDecaler_(lundi0, 7 * (PA_SEMAINES - 1)));
    aVenir.renforts.forEach(r => { if (r.a >= debut && r.de <= fin) ajouter(r.nom); });
  }
  return paGarsFixes_(noms, aVenir && aVenir.fiche).map(g => ({ nom: g.nom, code: g.code, couleur: g.couleur }));
}
// Le conducteur de chaque chantier (onglet LISTES, colonne « Conducteur », recopiée de l'appli chaque nuit) : { nom du chantier : prénom }
function pagConducteurs_(ss) {
  const o = {};
  try {
    const sh = ss.getSheetByName(PL_ONGLETS.listes);
    if (!sh || sh.getMaxColumns() < PL_L.colConducteur) return o;
    const n = Math.min(PL_L.max, Math.max(0, sh.getLastRow() - PL_L.lig1 + 1));
    if (!n) return o;
    const ab = sh.getRange(PL_L.lig1, PL_L.colNumero, n, 2).getValues(), noms = ab.map(r => [r[1]]), nums = ab.map(r => [r[0]]), cdt = sh.getRange(PL_L.lig1, PL_L.colConducteur, n, 1).getValues();
    noms.forEach((r, i) => { const nom = plNorm_(r[0]), c = plTexte_(cdt[i][0]); if (nom && c && !o[nom]) o[nom] = c.split(/\s+/)[0]; });
    // (planning 1.21) et par N° (« #901 ») : une série venue de l'appli porte le nom de l'appli (« 901-… »), pas celui de LISTES.
    // Un N° porté par deux lignes de LISTES ne sert pas.
    const vus = {};
    nums.forEach((r, i) => { const k = plCleNumero_(r[0]), c = plTexte_(cdt[i][0]); if (!k) return; if (vus[k]) { delete o['#' + k]; return; } vus[k] = true; if (c) o['#' + k] = c.split(/\s+/)[0]; });
  } catch (err) { console.error('prévision atelier, conducteurs :', err && err.message); }
  return o;
}
// Le conducteur du chantier d'une série : par son nom entier, puis par le N° du début (« 901-… », « 901 … »), puis par le nom sans ce N°
function paConducteurDe_(carte, chantier) {
  const n = plNorm_(chantier), m = /^(\d{3,4})(?:\s*[-‐-―]\s*|\s+)(\S.*)$/.exec(n);
  return carte[n] || (m && (carte['#' + plCleNumero_(m[1])] || carte[m[2]])) || '';
}
// (planning 1.18) LA LIGNE « ➕ » porte son signe dans « Cdt » : « ➕ », ou « ➕ P » quand un conducteur y est tapé
// (relecture 1.18) LA LIGNE « ➕ » dans une photo de l'onglet (valeurs, première ligne des séries lig1) : celle dont la case « Cdt »
// commence par « ➕ » ; sinon — sa case « Cdt » vient d'être tapée ou recopiée par-dessus — la ligne juste sous la dernière série
// (la dernière case « N° » remplie), si sa case « N° » est vide. Rend son numéro de ligne (1, 2…), ou 0.
function paLigneBrouillon_(v, lig1) {
  let b = -1, dernier = lig1 - 2;
  for (let i = Math.max(0, lig1 - 1); i < (v || []).length; i++) { if (paEstBrouillon_((v[i] || [])[PA_G.colCdt - 1])) b = i; if (plTexte_((v[i] || [])[PA_G.colNumero - 1])) dernier = i; }
  if (b > -1) return b + 1;
  const i = dernier + 1;
  return lig1 >= 1 && i >= lig1 - 1 && i < v.length && !plTexte_((v[i] || [])[PA_G.colNumero - 1]) ? i + 1 : 0;
}
function paEstBrouillon_(v) { return typeof v === 'string' && plTexte_(v).indexOf(PA_BROUILLON) === 0; }
function paCdtBrouillon_(v) { return paEstBrouillon_(v) ? plTexte_(plTexte_(v).slice(PA_BROUILLON.length)) : ''; }
function paTexteBrouillon_(cdt) { const c = paCdtPropre_(cdt); return c ? PA_BROUILLON + ' ' + c : PA_BROUILLON; }
// (relecture 1.18) un conducteur : du texte, sans rien en tête qui ferait une formule (= + - @), 20 caractères au plus
function paCdtPropre_(v) { return typeof v === 'string' || typeof v === 'number' ? plTexte_(String(v)).replace(/^[=+\-@\s]+/, '').slice(0, 20) : ''; }
// la première ligne des séries (celle sous les titres), lue dans l'onglet ; 0 si les titres n'y sont pas
function paLig1_(sh) {
  const n = Math.min(sh.getLastRow(), 120);
  if (n < PA_G.ligCharge) return 0;
  const v = sh.getRange(1, 1, n, PA_TITRES.length).getValues();
  for (let i = PA_G.ligCharge - 1; i < n; i++) if (PA_TITRES.every((x, k) => plTexte_(v[i][k]) === x)) return i + 2;
  return 0;
}
// (planning 1.27) LES SÉRIES FAITES QUI RESTENT À LEUR PLACE pour l'instant : une série notée faite ne descend pas aussitôt, sinon les
// lignes bougeraient sous les doigts de celui qui en note plusieurs de suite, et le « x » suivant irait à une autre série. numeros = la
// colonne « N° » de la grille affichée ; faites = { numéro: vrai }. Celles qui n'ont plus, sous elles et dans leur type, que des séries
// faites sont déjà en bas : elles n'y sont pas. Rend { numéro: vrai }.
function paFaitesEnPlace_(numeros, faites) {
  const enPlace = {};
  let bas = true;
  for (let i = (numeros || []).length - 1; i >= 0; i--) {
    const t = plTexte_(numeros[i]), lu = srLireNumero_(t), n = lu && !lu.reste ? lu.numero : '';
    if (!t || t === PA_TITRE_SIGNE) bas = true;      // la ligne « ➕ », ou le titre d'un type : au-dessus commence un autre groupe
    else if (!n || !faites[n]) bas = false;
    else if (!bas) enPlace[n] = true;
  }
  return enPlace;
}
// DESSINER la grille (seulement ce qui change). c = { reg, lues, prevision: ce que rend pvgCalculer_, aVenir: ce que rend pagAVenir_ }.
// Rend { ecrit, complet, laissees } ou null si l'onglet n'existe pas. options.force : tout réécrire (« Vérifier l'atelier ») ;
// options.saisie = { l1, c1, l2, c2 }, ou une liste de rectangles : ce qui vient d'être tapé (les autres cases de jours qui diffèrent sont laissées).
// options.cases = [{ numero, jour }] : les cases que ce passage vient d'écrire, désignées par la série et le jour (leur ligne a pu changer).
function pagDessiner_(ss, aujourdhui, c, options) {
  const sh = ss.getSheetByName(PA_ONGLETS.prevision);
  if (!sh || !c || !c.reg || !c.prevision || !c.aVenir) return null;
  const cdt = pagConducteurs_(ss), gars = pagGars_(c.lues, c.aVenir), ouverts = PA_ETATS_OUVERTS.map(plNorm_);
  const attente = {};
  c.aVenir.enAttente.forEach(e => { attente[e.numero] = true; });
  const ligneReg = {}, qteTapee = {}, cdtTape = {}, colFaite = srColFaite_(c.reg);
  c.reg.lignes.forEach((r, i) => {
    const lu = srLireNumero_(r[SR_C.numero - 1]);
    if (lu && !lu.reste && !ligneReg[lu.numero]) { ligneReg[lu.numero] = r; qteTapee[lu.numero] = paQteTapee_((c.reg.qtes || [])[i]); cdtTape[lu.numero] = plTexte_((c.reg.cdts || [])[i]); }
  });
  // (planning 1.15) la quantité tapée dans « Qté ✎ » l'emporte sur celle de la fiche (« Quantités »), sans l'effacer
  const quantite = (q, numero) => { if (qteTapee[numero]) return qteTapee[numero]; let n = 0; pvQuantites_(q).morceaux.forEach(m => { if (!m.vitrages && !m.oculus && m.quantite) n += m.quantite; }); return n || ''; };
  const series = (c.prevision.series || []).filter(s => s.numero && ouverts.indexOf(plNorm_(s.etat)) > -1).map(s => {
    const r = c.reg.parNumero[s.numero] || {};
    return { numero: s.numero, chantier: r.chantier, type: r.type, precision: r.precision, delai: plTexte_(s.semaine), cdt: cdtTape[s.numero] || paConducteurDe_(cdt, r.chantier), qte: quantite(s.quantites, s.numero), heures: s.heures,
      jours: s.jours === '' ? null : s.jours, reste: s.reste === null || s.reste === undefined ? (typeof s.jours === 'number' ? s.jours : null) : s.reste,
      materiel: !!s.materiel, nonVerse: !!attente[s.numero], faite: srIso_((ligneReg[s.numero] || [])[colFaite - 1]) };
  });
  // (planning 1.11) UNE SÉRIE FAITE reste dans la grille, grisée, PA_FAITE_JOURS jours après la date de « Faite le » (une série annulée : jamais)
  const dejaLa = {}, limite = plDecaler_(aujourdhui, -PA_FAITE_JOURS);
  series.forEach(s => { dejaLa[s.numero] = true; });
  Object.keys(ligneReg).forEach(numero => {
    const r = ligneReg[numero], iso = srIso_(r[colFaite - 1]);
    if (dejaLa[numero] || !iso || iso < limite || plNorm_(r[SR_C.etat - 1]) === plNorm_(SR_ETATS.annulee)) return;
    const chantier = plTexte_(r[SR_C.chantier - 1]);
    series.push({ numero: numero, chantier: chantier, type: plTexte_(r[SR_C.type - 1]), precision: plTexte_(r[SR_P.precision - 1]), delai: plTexte_(r[SR_C.semaine - 1]), cdt: cdtTape[numero] || paConducteurDe_(cdt, chantier),
      qte: quantite(r[SR_P.quantites - 1], numero), heures: pvNombre_(r[SR_P.heures - 1]), jours: pvNombre_(r[SR_P.jours - 1]), reste: null, materiel: false, nonVerse: false, faite: iso });
  });
  let types = [];
  try { types = srgReglages_(ss).types; } catch (err) { types = []; }
  // Les trois cases techniques de PLACEMENTS À VENIR (F1 version de la publication, G1 vu le, H1 cases en attente depuis)
  let tech = ['', '', ''], memSh = null;
  try { memSh = c.aVenir.mem.sh; tech = memSh.getRange(1, PA_M.colVersion, 1, 3).getValues()[0].map(plTexte_); } catch (err) { memSh = null; tech = ['', '', '']; }
  const poser = (col, v) => { try { if (memSh) memSh.getRange(1, col).setNumberFormat('@').setValue(v); } catch (err) { console.error('prévision atelier, case technique :', err && err.message); } };
  // Le témoin dit aussi (programme du planning seulement) qu'un seul des deux programmes a été recollé
  const ecarts = c.aVenir.ecarts.slice();
  if (memSh && typeof pubNuit_ !== 'function') {
    const pub = paRetardPublication_(tech[0], tech[1], aujourdhui);
    if (pub.phrase) ecarts.unshift(pub.phrase);
    if (pub.vu !== tech[1]) poser(PA_M.colVu, pub.vu);
  }
  // (planning 1.11) LA GRILLE EST-ELLE ENCORE DANS LA DISPOSITION D'AVANT (11 colonnes à gauche) ? Le programme de publication ATTEND :
  // c'est le programme du planning qui la refait (présentation comprise), à son premier dessin.
  if (typeof pubNuit_ === 'function' && pagAncienne_(sh)) return { ecrit: false, attend: true };
  // (planning 1.27) les séries faites descendent en bas de leur type aux moments calmes : la nuit et « Vérifier l'atelier » (options.masquer)
  const faites = {};
  series.forEach(s => { if (s.faite) faites[s.numero] = true; });
  let enPlace = {};
  if (Object.keys(faites).length && !(options && options.masquer) && sh.getLastRow() > PA_G.ligCharge)
    enPlace = paFaitesEnPlace_(sh.getRange(1, PA_G.colNumero, sh.getLastRow(), 1).getValues().map(r => r[0]), faites);
  const g = paGrille_({ enPlace: enPlace, aujourdhui: aujourdhui, nbSemaines: PA_SEMAINES, heuresJour: c.prevision.heuresJour, gars: gars, ferie: pagFerie_(ss), series: series, types: types, enAttente: paEnAttente_(c.reg.lignes, c.reg.heuresTapees, c.reg.qtes, c.reg.cdts).map(x => Object.assign(x, { cdt: x.cdtTape || cdt[plNorm_(x.chantier)] || '' })), brouillon: true,
    placements: paPlacements_(c.lues.semaines, c.reg.parNumero), charge: c.prevision.charge ? c.prevision.charge.parSemaine : {}, poids: c.prevision.charge ? c.prevision.charge.poids : {}, ecarts: ecarts });
  const avantLignes = sh.getLastRow(), manque = g.nbCol - sh.getMaxColumns();
  let nb = g.valeurs.length;
  // (planning 1.9) un onglet créé pour moins de semaines : les colonnes ajoutées reçoivent la présentation des autres, et tout est réécrit
  let etendu = false;
  if (manque > 0) {
    const premiere = sh.getMaxColumns() + 1;
    sh.insertColumnsAfter(sh.getMaxColumns(), manque);
    try { pagEtendre_(sh, premiere, manque); } catch (err) { console.error('prévision atelier, colonnes ajoutées :', err && err.message); }
    etendu = true;
  }
  if (sh.getMaxRows() < nb + 20) sh.insertRowsAfter(sh.getMaxRows(), nb + 50 - sh.getMaxRows());
  const lus = Math.max(avantLignes, 1), avant = sh.getRange(1, 1, lus, g.nbCol).getValues();
  const texte = v => (typeof v === 'number' ? String(pvCentieme_(v)) : (typeof v === 'string' ? plTexte_(v) : (srIso_(v) || plTexte_(v))));
  const force = !!(options && options.force);
  const ancienne = avantLignes >= PA_G.ligCharge && !paDisposition_(avant);
  // (planning 1.24) une VRAIE grille d'avant (planning 1.11) se reconnaît à sa 13e colonne, « Alerte » ; sinon (titre abîmé, colonne
  // insérée par erreur) les largeurs ne sont pas touchées
  const migree = ancienne && avant.some((r, i) => i >= PA_G.ligCharge - 1 && plTexte_(r[PA_G.nbGauche]) === 'Alerte');
  if (ancienne) { try { pagPresenter_(sh, true, migree); } catch (err) { console.error('prévision atelier, nouvelle disposition :', err && err.message); } }
  // la ligne « ➕ » : ce que Franck y a tapé (chantier, type, désignation, délai, heures) est remis tel quel, où que soit la ligne
  let brouillonAvant = -1;
  const reprendreBrouillon = ligne => {
    PA_BROUILLON_SAISIE.forEach(col => { const v = ligne[col - 1]; g.valeurs[g.ligBrouillon - 1][col - 1] = v === null || v === undefined ? '' : v; });
    const a = ligne[PA_G.colCdt - 1];
    g.valeurs[g.ligBrouillon - 1][PA_G.colCdt - 1] = paTexteBrouillon_(paEstBrouillon_(a) ? paCdtBrouillon_(a) : (typeof a === 'string' ? a : ''));      // (planning 1.18)
  };
  if (g.ligBrouillon && !ancienne) {
    let b = -1;
    const titresAvant = avant.findIndex((r, i) => i >= PA_G.ligCharge - 1 && PA_TITRES.every((x, k) => texte((r || [])[k]) === x));
    if (titresAvant > -1) b = paLigneBrouillon_(avant, titresAvant + 2) - 1;
    if (b > -1) { reprendreBrouillon(avant[b]); brouillonAvant = b; }
  }
  // options.saisie : un rectangle, ou plusieurs (planning 1.9 : plusieurs saisies en file sont écrites en un seul passage)
  const rects = options && options.saisie ? (Array.isArray(options.saisie) ? options.saisie.slice() : [options.saisie]) : null;
  // les cases écrites par ce passage sont désignées par la série et le jour : leur place est celle de la grille d'AUJOURD'HUI (une
  // série arrivée pendant l'attente a pu décaler les lignes) — sans cela, la case écrite serait prise pour une saisie en attente
  if (rects && options.cases) {
    const ligneDe = {};
    for (let i = g.lig1 - 1; i < nb; i++) { const n = texte(g.valeurs[i][PA_G.colNumero - 1]); if (n) ligneDe[srEtiquetteDeNumero_(n) || n] = i + 1; }      // (relecture 1.17 : « prévue a3f9 » → son étiquette)
    options.cases.forEach(x => {
      const d = Math.round((Date.parse(x.jour) - Date.parse(g.lundi0)) / 86400000), l = ligneDe[x.numero];
      if (!l || !(d >= 0) || d % 7 > 4 || d >= 7 * PA_SEMAINES) return;
      const col = PA_G.colJour1 + 5 * Math.floor(d / 7) + d % 7;
      rects.push({ l1: l, c1: col, l2: l, c2: col });
    });
  }
  // LES LIGNES SONT-ELLES LES MÊMES ? (même nombre, même premier lundi, même numéro de série sur chaque ligne)
  const memesLignes = avant.length === nb && texte(avant[PA_G.ligSemaines - 1][PA_G.colLundi - 1]) === g.lundi0
    && g.valeurs.every((r, i) => texte(r[PA_G.colNumero - 1]) === texte(avant[i][PA_G.colNumero - 1]));
  // Mêmes lignes : seules les cases qui changent sont écrites, par morceaux. Pendant une SAISIE (options.saisie), une case de jour
  // qui diffère AILLEURS est une autre saisie, tapée pendant que celle-ci était traitée : elle est LAISSÉE telle qu'elle est tapée,
  // avec l'allure d'une saisie reçue (l'initiale grise sur la couleur du gars). Son propre passage, ou le suivant, l'écrira.
  // UNE CASE N'ATTEND PAS POUR TOUJOURS (relecture du 10/12/2026) : le témoin de la ligne 1 dit combien de cases attendent ; la case
  // technique H1 retient depuis quand ; au-delà d'une minute, le dessin suivant remet TOUTE la grille à ce que disent les semaines
  // (rien n'est perdu pour autant : une saisie en file est écrite d'après ce qui a été tapé, pas d'après la grille).
  const dansSaisie = (i, k) => rects.some(r => i + 1 >= r.l1 && i + 1 <= r.l2 && k + 1 >= r.c1 && k + 1 <= r.c2);
  const attendues = [];
  if (memesLignes && !force && rects) {
    // (une ligne de titre n'attend rien : ce qui y est tapé est retiré)
    for (let i = g.lig1 - 1; i < nb; i++) if (g.titres.indexOf(i + 1) < 0) for (let k = PA_G.colJour1 - 1; k < g.nbCol; k++) if (!dansSaisie(i, k) && texte(g.valeurs[i][k]) !== texte(avant[i][k])) attendues.push([i, k]);
  }
  // (planning 1.19) LES SAISIES DE GAUCHE EN FILE (Qté, heures, délai…, pas encore écrites dans SÉRIES) : la case garde ce qui a été
  // tapé, en gris, jusqu'à ce que son tour vienne — retrouvée par sa SÉRIE (la ligne a pu bouger), jamais par sa place
  if (!force) {      // (relecture) tout dessin, pas seulement celui d'une saisie
    let enFile = {};
    try { enFile = pagFileGCases_(g.lundi0); } catch (err) { enFile = {}; }
    if (Object.keys(enFile).length) {
      const cle = v => { const lu = srLireNumero_(v); return lu && !lu.reste ? lu.numero : srEtiquetteDeNumero_(v); };
      const ligneAvant = {};
      for (let i = PA_G.ligCharge; i < avant.length; i++) { const n = cle(avant[i][PA_G.colNumero - 1]); if (n && ligneAvant[n] === undefined) ligneAvant[n] = i; }
      for (let i = g.lig1 - 1; i < nb; i++) {
        const n = cle(g.valeurs[i][PA_G.colNumero - 1]), ia = n ? ligneAvant[n] : undefined;
        if (ia === undefined) continue;
        for (let k = 0; k < PA_G.nbGauche; k++) if (enFile[n + '|' + (k + 1)] && !dansSaisie(i, k)) { g.valeurs[i][k] = avant[ia][k]; g.couleurs[i][k] = PA_TEXTE.gris; }
      }
    }
  }
  // (relecture du 10/12/2026) la minute ne court que si ce sont LES MÊMES cases qui attendent : pendant une longue série de
  // frappes, les cases en attente changent à chaque passage, et rien n'est remis à zéro sous les doigts de Franck.
  let laissees = attendues.length, expire = false;
  const marqueAvant = String(tech[2] || ''), depuis = Number(marqueAvant.split('|')[0]) || 0, signatureAvant = marqueAvant.split('|')[1] || '', maintenant = new Date().getTime();
  const signature = laissees ? plEmpreinte_(JSON.stringify(attendues.map(x => [texte(g.valeurs[x[0]][PA_G.colNumero - 1]), x[1], texte(avant[x[0]][x[1]])]))) : '';
  if (rects && depuis && (depuis === 1 || (laissees && signature === signatureAvant && maintenant - depuis > PA_ATTENTE_MS))) { expire = true; laissees = 0; }
  const tout = force || expire || etendu || ancienne;
  if (laissees && !tout) {
    attendues.forEach(x => {
      const i = x[0], k = x[1], a = paAccuse_(avant[i][k], gars);
      g.valeurs[i][k] = avant[i][k]; g.fonds[i][k] = a ? a.fond : PA_FOND.blanc; g.couleurs[i][k] = PA_TEXTE.gris; g.gras[i][k] = 'normal';
    });
    const phrase = '⏳ ' + laissees + ' case(s) en attente : une initiale grise est reçue, pas encore écrite (si elle le reste, retape-la).', k0 = PA_G.colJour1 - 1, l0 = PA_G.ligTitre - 1;
    g.valeurs[l0][k0] = g.valeurs[l0][k0] === PA_RIEN ? phrase : g.valeurs[l0][k0] + ' — ' + phrase;
  } else laissees = 0;
  const marque = laissees ? (depuis > 1 && signature === signatureAvant ? marqueAvant : maintenant + '|' + signature) : '';
  if (memSh && marque !== tech[2]) poser(PA_M.colAttente, marque);
  // l'empreinte des couleurs, APRÈS les cases en attente (elles font partie de ce qui est dessiné)
  const empreinte = plEmpreinte_(JSON.stringify([g.fonds, g.couleurs, g.gras]));
  // (planning 1.12) les NOTES de la colonne « N° » (les alertes) ont leur propre empreinte, après « N » : elles ne sont réécrites que
  // le jour où elles changent (une frappe ordinaire ne coûte pas un appel de plus)
  const empNotes = plEmpreinte_(JSON.stringify(g.notes));
  // (planning 1.10) à sa suite, après « L » : les colonnes de jours élargies. La grille retient ainsi ses largeurs : rien n'est relu, et
  // une largeur n'est réglée que le jour où elle doit changer (une frappe ordinaire ne coûte pas un appel de plus)
  const largeurs = paLargeurs_(paJoursLarges_(g.valeurs, g.lig1), migree ? {} : paLargesLire_(plTexte_((avant[PA_G.ligSemaines - 1] || [])[PA_G.colEmpreinte - 1]).split(' L')[1] || ''),
    col => { try { return Number(sh.getColumnWidth(col)) || PA_LARGEUR_JOUR; } catch (err) { return PA_LARGEUR_JOUR; } }, g.nbCol), largesTexte = paLargesTexte_(largeurs.etat);
  g.valeurs[PA_G.ligSemaines - 1][PA_G.colEmpreinte - 1] = empreinte + ' N' + empNotes + (largesTexte ? ' L' + largesTexte : '');
  const empAvant = plTexte_((avant[PA_G.ligSemaines - 1] || [])[PA_G.colEmpreinte - 1]).split(' L')[0].split(' N');
  let morceaux = [];      // [ligne, colonne, lignes de valeurs]
  if (memesLignes && !tout) {
    // (planning 1.9) MOINS D'ÉCRITURES : deux morceaux d'une même ligne séparés par des cases que personne ne tape (au-dessus des
    // séries, ou à gauche hors « ✎ ») sont écrits d'un coup ; tout ce qui est au-dessus des séries est écrit en un seul rectangle.
    const sure = (i, k) => i < g.lig1 - 1 || (k < PA_G.nbGauche && PA_MODIFIABLES.indexOf(k + 1) < 0);
    for (let i = 0; i < nb; i++) {
      let debut = -1, fin = -1;
      for (let k = 0; k < g.nbCol; k++) {
        if (texte(g.valeurs[i][k]) !== texte(avant[i][k])) { if (debut < 0) debut = k; fin = k; }
        else if (debut >= 0 && !sure(i, k)) { morceaux.push([i + 1, debut + 1, [g.valeurs[i].slice(debut, fin + 1)]]); debut = -1; }
      }
      if (debut >= 0) morceaux.push([i + 1, debut + 1, [g.valeurs[i].slice(debut, fin + 1)]]);
    }
    const haut = morceaux.filter(m => m[0] < g.lig1);
    if (haut.length > 1) {
      const la = Math.min.apply(null, haut.map(m => m[0])), lb = Math.max.apply(null, haut.map(m => m[0]));
      const ca = Math.min.apply(null, haut.map(m => m[1])), cb = Math.max.apply(null, haut.map(m => m[1] + m[2][0].length - 1));
      morceaux = [[la, ca, g.valeurs.slice(la - 1, lb).map(r => r.slice(ca - 1, cb))]].concat(morceaux.filter(m => m[0] >= g.lig1));
    }
  }
  // Lignes différentes (une série est arrivée ou partie, la semaine a changé) : TOUT est écrit, en UNE fois — une saisie en attente
  // voit soit toute l'ancienne grille, soit toute la nouvelle, jamais un mélange (pagSurEdition_ la refuse alors).
  // options.entier (planning 1.24) : le dessin qui suit un « ok » (la ligne montrée en gris doit perdre ses listes de choix, son gris…)
  const complet = tout || !memesLignes || morceaux.length > PA_MAX.morceaux || !!(options && options.entier);
  // une case de jour dont le TEXTE est réécrit (une initiale grise jamais écrite, remise à vide), ou une grille remise en entier :
  // les couleurs sont refaites aussi, même si l'empreinte dit qu'elles n'ont pas changé (l'accusé de réception les a changées)
  const joursChanges = morceaux.some(m => m[0] >= g.lig1 && m[1] + m[2][0].length - 1 >= PA_G.colJour1);
  const memeFormes = !force && !etendu && !expire && !ancienne && memesLignes && !joursChanges && empAvant[0] === empreinte;
  const memesNotes = !force && !etendu && !expire && !ancienne && memesLignes && empAvant[1] === empNotes;
  // les lignes d'une saisie dans les jours : leur présentation est TOUJOURS remise (la poignée de recopie et le copier-coller
  // emportent la couleur, le gras et les traits de la case d'origine ; l'accusé de réception a grisé l'initiale)
  const dansJours = (rects || []).filter(r => r.c2 >= PA_G.colJour1 && r.l2 >= PA_G.ligSemaines);
  const bande = dansJours.length ? { l1: Math.max(PA_G.ligSemaines, Math.min.apply(null, dansJours.map(r => r.l1))), l2: Math.min(nb, Math.max.apply(null, dansJours.map(r => r.l2))) } : null;
  // (planning 1.22) les cases de gauche d'une saisie : l'accusé de réception les a écrites en gris (et la poignée a pu emporter une
  // couleur, une ligne de titre comprise) ; leur allure est remise, même si l'empreinte dit que rien n'a changé
  const aGauche = memeFormes ? (rects || []).map(r => ({ l1: Math.max(r.l1, g.lig1), l2: Math.min(r.l2, nb), c1: r.c1, c2: Math.min(r.c2, PA_G.nbGauche) })).filter(r => r.l2 >= r.l1 && r.c2 >= r.c1) : [];
  if (!complet && !morceaux.length && memeFormes && !bande && !aGauche.length) return { ecrit: false, grille: g, laissees: laissees };
  // (planning 1.19) une réécriture complète relit la ligne « ➕ » juste avant d'écrire : une case tapée pendant ce passage (la ligne
  // « ➕ » n'attend plus le verrou) n'est pas effacée. (planning 1.24) Toutes les cases de gauche sont relues : une série créée PENDANT ce
  // passage (« ok » n'attend plus le verrou non plus) est gardée dans la grille telle qu'elle y est montrée, en gris ; et si la ligne
  // « ➕ » est déjà à sa place, elle n'est pas réécrite du tout.
  let plusIntacte = false, derniere = avantLignes;
  if (complet && g.ligBrouillon && !ancienne && brouillonAvant > -1) {
    try {
      const frais = sh.getRange(1, 1, Math.min(sh.getMaxRows(), Math.max(nb, avantLignes) + PA_ARRIVEES), PA_G.nbGauche).getValues();
      frais.forEach((r, i) => { if (r.some(v => v !== '')) derniere = Math.max(derniere, i + 1); });
      if (pagArrivees_(ss, g, frais, c.reg)) nb = g.valeurs.length;
      let b = -1;
      for (let i = PA_G.ligCharge; i < frais.length; i++) if (paEstBrouillon_(frais[i][PA_G.colCdt - 1])) b = i;
      const lue = b > -1 ? frais[b] : frais[brouillonAvant];
      reprendreBrouillon(lue);
      // (des cases de cette ligne où rien ne se tape portent quelque chose : elle est réécrite, pour les remettre à blanc)
      const ailleurs = lue.some((v, k) => k + 1 !== PA_G.colCdt && k + 1 !== PA_G.colNumero && PA_BROUILLON_SAISIE.indexOf(k + 1) < 0 && texte(v) !== '') || (avant[b] || []).slice(PA_G.nbGauche).some(v => texte(v) !== '');
      plusIntacte = !tout && b === g.ligBrouillon - 1 && b === nb - 1 && !ailleurs;
      // un « ok » est en route (« ⏳ ») : ce qui est déjà tapé juste en dessous, pour la série suivante, reste (pagMontrerCreee_ le reprend)
      if (plusIntacte && texte(lue[PA_G.colNumero - 1]) === PA_ATTENTE) derniere = nb;
      // un « ok » qui était déjà là au début de ce passage : sa frappe l'a lu depuis longtemps, il s'en va. Un « ⏳ » reste (relecture) :
      // la série est en train d'être créée, l'effacer ferait retaper « ok »
      else if (plusIntacte && texte(lue[PA_G.colNumero - 1]) && texte((avant[b] || [])[PA_G.colNumero - 1]) === texte(lue[PA_G.colNumero - 1])) sh.getRange(b + 1, PA_G.colNumero).clearContent();
    } catch (err) { console.error('prévision atelier, ligne ➕ :', err && err.message); }
  }
  const zone = sh.getRange(1, 1, nb, g.nbCol), nbJours = g.nbCol - PA_G.nbGauche;
  // (planning 1.10) LA LARGEUR DES JOURS : seules les colonnes dont le contenu vient de changer de longueur sont réglées. (planning 1.24)
  // Plus rien n'est remis de force, même par « Vérifier l'atelier » : une largeur réglée à la main reste. Réglées AVANT d'écrire la
  // grille (qui les retient) : un passage coupé entre les deux ne laisse pas une colonne trop étroite pour toujours.
  largeurs.regler.forEach(x => { try { sh.setColumnWidth(x[0], x[1]); } catch (err) { console.error('prévision atelier, largeur des jours :', err && err.message); } });
  // « Vérifier l'atelier » (force) : les cases des jours redeviennent du texte brut (un collage avec son format aurait pu en faire des formules)
  if (force) {
    try { sh.getRange(1, PA_G.colJour1, sh.getMaxRows(), nbJours).setNumberFormat('@'); sh.getRange(1, PA_G.colFaite, sh.getMaxRows(), 1).setNumberFormat('@'); }
    catch (err) { console.error('prévision atelier, format :', err && err.message); }
  }
  if (complet && plusIntacte) sh.getRange(1, 1, nb - 1, g.nbCol).setValues(g.valeurs.slice(0, nb - 1));
  else if (complet) zone.setValues(g.valeurs);
  else morceaux.forEach(m => sh.getRange(m[0], m[1], m[2].length, m[2][0].length).setValues(m[2]));
  // (planning 1.12) les alertes : les notes de la colonne « N° » (une ligne partie perd la sienne)
  if (!memesNotes) {
    try { const h = Math.max(nb, derniere); sh.getRange(1, PA_G.colNumero, h, 1).setNotes(Array.from({ length: h }, (_, i) => [g.notes[i] || ''])); }
    catch (err) { console.error('prévision atelier, notes :', err && err.message); }
  }
  if (!memeFormes) { zone.setBackgrounds(g.fonds); zone.setFontColors(g.couleurs); zone.setFontWeights(g.gras); }
  else if (bande && bande.l2 >= bande.l1) {
    const coupe = t => t.slice(bande.l1 - 1, bande.l2).map(r => r.slice(PA_G.nbGauche));
    sh.getRange(bande.l1, PA_G.colJour1, bande.l2 - bande.l1 + 1, nbJours).setBackgrounds(coupe(g.fonds)).setFontColors(coupe(g.couleurs)).setFontWeights(coupe(g.gras));
  }
  aGauche.forEach(r => {
    const coupe = t => t.slice(r.l1 - 1, r.l2).map(x => x.slice(r.c1 - 1, r.c2)), zoneG = sh.getRange(r.l1, r.c1, r.l2 - r.l1 + 1, r.c2 - r.c1 + 1);
    zoneG.setFontColors(coupe(g.couleurs));
    if (r.l2 > r.l1) zoneG.setBackgrounds(coupe(g.fonds)).setFontWeights(coupe(g.gras));
  });
  if (derniere > nb) sh.getRange(nb + 1, 1, derniere - nb, g.nbCol).clearContent().setBackground(PA_FOND.blanc).setFontColor(PA_TEXTE.noir).setFontWeight('normal');
  // (planning 1.12) LA LIGNE « ➕ » a ses listes de choix (chantier, type) : reposées quand la ligne change de place
  if (g.ligBrouillon && complet) { try { pagChoixBrouillon_(ss, sh, g.ligBrouillon, g.titres); } catch (err) { console.error('prévision atelier, listes de choix :', err && err.message); } }
  // (planning 1.22) LA HAUTEUR DES LIGNES DE TITRE : réglée seulement quand elles changent de place (une série arrivée ou partie), donc
  // jamais par une frappe ordinaire. « Vérifier l'atelier » (force) remet toutes les hauteurs.
  if (complet) { try { pagHauteurs_(sh, g, avant, force || ancienne); } catch (err) { console.error('prévision atelier, hauteur des titres :', err && err.message); } }
  // la charge se lit à gauche, les initiales au centre : l'alignement suit le nombre de gars (seulement quand tout est réécrit)
  if (complet) {
    try {
      sh.getRange(PA_G.ligCharge, PA_G.colJour1, Math.max(1, g.lig1 - PA_G.ligCharge), nbJours).setHorizontalAlignment('left');
      sh.getRange(g.lig1, PA_G.colJour1, Math.max(1, sh.getMaxRows() - g.lig1 + 1), nbJours).setHorizontalAlignment('center');
    } catch (err) { console.error('prévision atelier, alignement :', err && err.message); }
  }
  // (planning 1.9) LES TRAITS entre les semaines : remis sur les lignes de la saisie ; partout à « Vérifier l'atelier »
  try { if (force || etendu || ancienne) pagTraits_(sh); else if (bande && bande.l2 >= bande.l1) pagTraits_(sh, bande.l1, bande.l2); }
  catch (err) { console.error('prévision atelier, traits :', err && err.message); }
  // les lignes figées suivent le nombre de gars (les titres restent à l'écran) ; jamais plus de 18 lignes figées (planning 1.10 :
  // 14 jusque-là — avec 8 gars à l'atelier, les titres sont à la ligne 15)
  try { const gel = g.ligEntetes <= 18 ? g.ligEntetes : PA_G.ligJours; if (sh.getFrozenRows() !== gel) sh.setFrozenRows(gel); } catch (err) { console.error('prévision atelier, lignes figées :', err && err.message); }
  return { ecrit: true, grille: g, complet: complet, laissees: laissees };
}
// (planning 1.24) LES SÉRIES ARRIVÉES PENDANT CE PASSAGE. « ok » écrit dans SÉRIES et montre la série (en gris, à la place de la ligne
// « ➕ ») sans attendre le verrou : un dessin commencé AVANT ne la connaît pas, et l'effacerait jusqu'au dessin suivant. Juste avant
// d'écrire, les cases de gauche sont relues (frais) : une étiquette que ce passage ne connaît pas, et que SÉRIES connaît bien
// (relu à cet instant, seulement dans ce cas), garde sa ligne ; une série « prévue » lancée entre-temps garde son « ⏳ ».
// g (la grille à écrire) est complétée sur place. Rend le nombre de lignes ajoutées ou changées.
const PA_ARRIVEES = 12;                  // au plus : les lignes ajoutées sous la grille pendant un passage
function pagArrivees_(ss, g, frais, reg) {
  const N = PA_G.colNumero - 1, ici = {}, connues = (reg && reg.etiquettes) || {}, nouvelles = [], lancees = [];
  for (let i = g.lig1 - 1; i < g.valeurs.length; i++) { const e = srEtiquetteDeNumero_(g.valeurs[i][N]); if (e) ici[e] = i; }
  for (let i = PA_G.ligCharge; i < frais.length; i++) {
    const e = srEtiquetteDeNumero_(frais[i][N]);
    if (!e) continue;
    if (ici[e] === undefined) { if (!connues[e] && !nouvelles.some(x => x.e === e)) nouvelles.push({ e: e, i: i }); }
    else if (srEstPrevue_(g.valeurs[ici[e]][N]) && !srEstPrevue_(frais[i][N])) lancees.push(e);
  }
  if (!nouvelles.length && !lancees.length) return 0;
  const reg2 = srgRegistre_(ss), etq = (reg2 && reg2.etiquettes) || {};
  let n = 0;
  lancees.forEach(e => {
    if (!etq[e] || etq[e].prevue || !etq[e].attente) return;
    const i = ici[e]; n++;
    g.valeurs[i][N] = e; g.notes[i] = PA_ATTENTE_AIDE; g.fonds[i][N] = PA_FOND.programme;
    for (let k = 0; k < PA_G.nbGauche; k++) g.couleurs[i][k] = PA_TEXTE.gris;
  });
  const inserer = (valeurs, fond, couleur) => {
    const i = g.ligBrouillon - 1, v = new Array(g.nbCol).fill('');
    valeurs.forEach((x, k) => { v[k] = x === null || x === undefined ? '' : x; });
    g.valeurs.splice(i, 0, v); g.fonds.splice(i, 0, new Array(g.nbCol).fill(fond)); g.couleurs.splice(i, 0, new Array(g.nbCol).fill(couleur)); g.gras.splice(i, 0, new Array(g.nbCol).fill('normal'));
    g.notes.splice(i, 0, ''); g.numeros.splice(g.numeros.length - 1, 0, ''); g.ligBrouillon++; n++;
    return i;
  };
  nouvelles.forEach(x => {
    if (!etq[x.e] || !etq[x.e].attente || !etq[x.e].ouverte) return;
    const t = frais[x.i - 1], titre = paEstTitre_(t) ? plTexte_(t[PA_G.colChantier - 1]) : '';
    if (titre && !g.titres.some(l => plTexte_(g.valeurs[l - 1][PA_G.colChantier - 1]) === titre)) {
      const i = inserer(t, PA_TITRE_FOND, PA_TEXTE.noir);
      g.titres.push(i + 1); g.gras[i][PA_G.colChantier - 1] = 'bold'; g.couleurs[i][N] = PA_TITRE_FOND;
    }
    const i = inserer(frais[x.i], PA_FOND.blanc, PA_TEXTE.gris), prevue = srEstPrevue_(frais[x.i][N]);
    for (let k = 0; k < PA_G.nbGauche; k++) if (PA_SANS_NUMERO_MODIFIABLES.indexOf(k + 1) < 0) g.fonds[i][k] = PA_FOND.programme;
    g.notes[i] = prevue ? PA_PREVUE_AIDE : PA_ATTENTE_AIDE; if (prevue) g.fonds[i][N] = PA_FOND_PREVUE;
    g.numeros[g.numeros.length - 2] = x.e;
  });
  return n;
}
// PLANNING 1.9 — LA GRILLE DIT-ELLE BIEN LES SÉRIES OUVERTES DU REGISTRE ? Une série créée (ou annulée) par l'appli n'est pas une
// frappe : rien ne relance le calcul. Cette comparaison, peu coûteuse (deux lectures), est faite à l'ouverture du Sheet et à
// chaque passage des 10 minutes du programme de publication ; si elle dit non, le calcul est relancé et la grille redessinée.
// Rend { ok, signature (du registre : pour ne pas réessayer sans fin le même registre), manquantes: [numéros] }, ou null si la
// prévision n'est pas installée.
function pagAJour_(ss) {
  const sh = ss.getSheetByName(PA_ONGLETS.prevision), reg = srgRegistre_(ss);
  if (!sh || !reg) return null;
  const ouverts = PA_ETATS_OUVERTS.map(plNorm_), voulues = {}, vus = {}, colFaite = srColFaite_(reg);
  let aFermer = 0;
  // (planning 1.11) la grille montre aussi le type, la série faite depuis moins de PA_FAITE_JOURS jours, et les lignes qui attendent leur numéro
  const aujourdhui = Utilities.formatDate(new Date(), 'Europe/Paris', 'yyyy-MM-dd'), limite = plDecaler_(aujourdhui, -PA_FAITE_JOURS);
  const cle = (r, faite) => [plTexte_(r[SR_C.chantier - 1]), plTexte_(r[SR_C.type - 1]), plTexte_(r[SR_P.precision - 1]).slice(0, PA_PRECISION_MAX), paDelaiCourt_(r[SR_C.semaine - 1], aujourdhui), faite ? plJjmm_(faite) : ''].join('|');
  reg.lignes.forEach(r => {
    const lu = srLireNumero_(r[SR_C.numero - 1]);
    if (!lu || lu.reste || vus[lu.numero]) return;
    vus[lu.numero] = true;
    const faite = srIso_(r[colFaite - 1]), etat = plNorm_(r[SR_C.etat - 1]);
    if (ouverts.indexOf(etat) < 0) { if (faite && limite && faite >= limite && etat !== plNorm_(SR_ETATS.annulee)) voulues[lu.numero] = cle(r, faite); return; }
    if (faite) aFermer++;            // « Faite le » rempli, état pas encore « faite » : le calcul doit passer
    voulues[lu.numero] = cle(r, faite);
  });
  paEnAttente_(reg.lignes, reg.heuresTapees, reg.qtes).forEach(x => { if (!voulues[x.etiquette]) voulues[x.etiquette] = cle(reg.lignes[x.ligne - 2], '') + (x.prevue ? '|prévue' : ''); });
  const nb = sh.getLastRow(), grille = nb >= PA_G.ligCharge ? sh.getRange(1, 1, nb, PA_G.nbGauche).getValues() : [];
  const entetes = grille.findIndex((r, i) => i >= PA_G.ligCharge - 1 && PA_TITRES.every((x, k) => plTexte_(r[k]) === x));
  const vues = {};
  for (let i = entetes + 1; entetes >= 0 && i < grille.length; i++) {
    const lu = srLireNumero_(grille[i][PA_G.colNumero - 1]), n = plTexte_(grille[i][PA_G.colNumero - 1]);
    const k = lu && !lu.reste ? lu.numero : srEtiquetteDeNumero_(n);      // (planning 1.17 : « prévue a3f9 » aussi)
    if (k) vues[k] = [PA_G.colChantier, PA_G.colType, PA_G.colDesignation, PA_G.colDelai, PA_G.colFaite].map(c => plTexte_(grille[i][c - 1])).join('|') + (srEstPrevue_(n) ? '|prévue' : '');
  }
  const cles = Object.keys(voulues).sort();
  // (planning 1.24) un « ok » a créé sa série sans pouvoir ranger la grille (pagMarquer_) : elle est à refaire
  const me = ss.getSheetByName(PA_ONGLETS.memoire), marquee = !!me && me.getMaxColumns() >= PA_M.colAttente && plTexte_(me.getRange(1, PA_M.colAttente).getValue()) === '1';
  const ok = entetes >= 0 && !aFermer && !marquee && cles.length === Object.keys(vues).length && cles.every(k => vues[k] === voulues[k]);
  return { ok: ok, signature: plEmpreinte_(JSON.stringify(cles.map(k => [k, voulues[k]])) + '|' + aFermer + (marquee ? '|1' : '')), manquantes: cles.filter(k => vues[k] === undefined) };
}
// (planning 1.11) La ligne des titres de la grille est-elle celle d'aujourd'hui ? (valeurs = la grille, ou sa partie gauche)
function paDisposition_(valeurs) {
  const t = v => (typeof v === 'string' ? plTexte_(v) : plTexte_(v));
  return (valeurs || []).some((r, i) => i >= PA_G.ligCharge - 1 && PA_TITRES.every((x, k) => t((r || [])[k]) === x));
}
// … lue dans l'onglet (une petite lecture : les colonnes de gauche). Un onglet vide n'est pas « ancien ».
function pagAncienne_(sh) {
  const nb = sh.getLastRow();
  if (nb < PA_G.ligCharge) return false;
  return !paDisposition_(sh.getRange(1, 1, nb, Math.min(PA_G.nbGauche, sh.getMaxColumns())).getValues());
}
// Le signal « matériel » de chaque ligne, relu dans SÉRIES après le calcul des commandes (appelée par cdgCalculer_) : seule
// l'alerte de la ligne (planning 1.12 : la note de sa case « N° », et son fond orange) est réécrite, et seulement si elle change.
function pagAlertes_(ss) {
  const sh = ss.getSheetByName(PA_ONGLETS.prevision), se = ss.getSheetByName(SR_ONGLETS.series);
  if (!sh || !se) return null;
  const nb = sh.getLastRow(), n = Math.max(0, se.getLastRow() - 1);
  if (nb < PA_G.ligCharge || !n) return { ecrites: 0 };
  const grille = sh.getRange(1, PA_G.colNumero, nb, PA_G.colFaite - PA_G.colNumero + 1).getValues(), notes = sh.getRange(1, PA_G.colNumero, nb, 1).getNotes();
  const entetes = grille.findIndex((r, i) => i >= PA_G.ligCharge - 1 && plTexte_(r[0]) === PA_TITRES[PA_G.colNumero - 1]);
  if (entetes < 0) return { ecrites: 0 };
  const materiel = {};
  // planning 1.9 : le rappel des commandes est dans les deux colonnes de suivi, à droite (les cases de commande sont des cases à cocher)
  const reg = srgRegistre_(ss);
  (reg ? reg.lignes : []).forEach(r => {
    const lu = srLireNumero_(r[SR_C.numero - 1]);
    if (lu && !lu.reste && materiel[lu.numero] === undefined) materiel[lu.numero] = plTexte_(r[SR_X.suiviPortes - 1]).charAt(0) === CD_ALERTE || plTexte_(r[SR_X.suiviVitrage - 1]).charAt(0) === CD_ALERTE;
  });
  let ecrites = 0;
  for (let i = entetes + 1; i < nb; i++) {
    const lu = srLireNumero_(grille[i][0]);
    if (!lu || lu.reste || plTexte_(grille[i][PA_G.colFaite - PA_G.colNumero])) continue;      // (une série faite n'a plus d'alerte)
    const note = plTexte_((notes[i] || [])[0]), voulu = paAlerteMateriel_(note, !!materiel[lu.numero]);
    if (voulu !== note) { sh.getRange(i + 1, PA_G.colNumero).setNote(voulu).setBackground(voulu ? paCouleurAlerte_(voulu) : PA_FOND.programme); ecrites++; }
  }
  // (relecture du 12/12) les notes ne sont plus celles du dernier dessin : l'empreinte des notes (après « N » en C2) est oubliée,
  // le dessin suivant les réécrit toutes
  if (ecrites) {
    const c2 = sh.getRange(PA_G.ligSemaines, PA_G.colEmpreinte), v = plTexte_(c2.getValue()), k = v.indexOf(' N');
    if (k > -1) { const l = v.indexOf(' L', k); c2.setValue(v.slice(0, k) + ' N-' + (l > -1 ? v.slice(l) : '')); }
  }
  return { ecrites: ecrites };
}
const PA_PROTECTION_ZONES = 'Séries d’atelier : zone remplie par formule';      // la description de l'avertissement posé par les versions 1.0 à 1.5
// PLANNING 1.6 : les zones « SÉRIES À PLANIFIER », « SÉRIES DE LA SEMAINE », « Cde portes / Cde vitrage » et « CHARGE DE L'ATELIER »,
// que les versions 1.0 à 1.5 posaient à droite du planning de chaque semaine, sont RETIRÉES : tout est dans l'onglet PRÉVISION
// ATELIER. Une zone n'est effacée que si elle porte encore SON titre ; ses colonnes sont alors vidées sur TOUTE leur hauteur
// (une note écrite plus bas dans ces colonnes part avec). Ce qui est écrit dans d'autres colonnes reste. Les mises en forme et la
// protection posées avec les zones partent aussi. Rend true si quelque chose a été retiré.
function pagNettoyerSemaine_(sh) {
  if (!plLundiDeNom_(sh.getName())) return false;
  const max = sh.getMaxColumns(), fin = Math.min(max, SR_S.colCharge + SR_S.nbCharge - 1);
  if (fin < SR_S.colAPlanifier) return false;
  const tete = sh.getRange(SR_S.ligTitre, 1, 2, fin).getValues(), t = (l, c) => plTexte_((tete[l - 1] || [])[c - 1]);
  const zones = [];
  if (t(1, SR_S.colAPlanifier).indexOf('SÉRIES À PLANIFIER') === 0) zones.push([SR_S.colAPlanifier, SR_S.nbAPlanifier]);
  if (t(1, SR_S.colSemaine).indexOf('SÉRIES DE LA SEMAINE') === 0) zones.push([SR_S.colSemaine, SR_S.nbSemaine]);
  if (t(2, SR_S.colSemaine + SR_S.nbSemaine) === 'Cde portes') zones.push([SR_S.colSemaine + SR_S.nbSemaine, 2]);
  if (t(1, SR_S.colCharge).indexOf('CHARGE DE L’ATELIER') === 0) zones.push([SR_S.colCharge, SR_S.nbCharge]);
  if (!zones.length) return false;
  const lignes = sh.getMaxRows();
  zones.forEach(z => { const nb = Math.min(z[1], max - z[0] + 1); if (nb > 0) sh.getRange(1, z[0], lignes, nb).clear(); });
  // les mises en forme conditionnelles posées avec les zones (toutes leurs plages sont à droite du planning)
  try {
    const regles = sh.getConditionalFormatRules(), gardees = regles.filter(r => !r.getRanges().every(p => p.getColumn() >= SR_S.colAPlanifier));
    if (gardees.length !== regles.length) sh.setConditionalFormatRules(gardees);
  } catch (err) { console.error('pagNettoyerSemaine_, mises en forme :', err && err.message); }
  // l'avertissement « zone remplie par formule »
  try { sh.getProtections(SpreadsheetApp.ProtectionType.RANGE).forEach(p => { if (p.getDescription() === PA_PROTECTION_ZONES) p.remove(); }); }
  catch (err) { console.error('pagNettoyerSemaine_, protection :', err && err.message); }
  return true;
}
// Créer les deux onglets s'ils manquent (appelée par « Vérifier l'atelier » et par « Installer les séries d'atelier »).
// Un onglet qui existe n'est jamais remplacé. Rend les lignes du bilan.
function pagInstaller_(ss) {
  const faits = [];
  let me = ss.getSheetByName(PA_ONGLETS.memoire);
  if (!me) {
    me = ss.insertSheet(PA_ONGLETS.memoire, ss.getSheets().length);
    me.getRange(1, 1, 1, PA_M.nbCol).setValues([PA_M_TITRES]).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE);
    try {
      me.setFrozenRows(1);
      me.getRange(2, 1, Math.max(1, me.getMaxRows() - 1), PA_M.nbCol).setNumberFormat('@');
      [[1, 110], [2, 150], [3, 220], [4, 380]].forEach(x => me.setColumnWidth(x[0], x[1]));
      me.protect().setDescription('Placements à venir : écrit par le programme (les semaines pas encore créées)').setWarningOnly(true);
    } catch (err) { console.error('placements à venir, présentation :', err && err.message); }
    faits.push('✅ Onglet ' + PA_ONGLETS.memoire + ' créé (technique : les placements des semaines pas encore créées).');
  }
  let sh = ss.getSheetByName(PA_ONGLETS.prevision);
  if (!sh) {
    sh = ss.insertSheet(PA_ONGLETS.prevision, ss.getSheets().length);
    try { pagPresenter_(sh); } catch (err) { faits.push('⚠ Onglet ' + PA_ONGLETS.prevision + ' : présentation incomplète (' + String(err && err.message).slice(0, 80) + ').'); }
    faits.push('✅ Onglet ' + PA_ONGLETS.prevision + ' créé : les séries à faire, jour par jour, et la charge de l’atelier.');
  }
  return faits;
}
// (planning 1.12) LES LISTES DE CHOIX DE LA LIGNE « ➕ » : le chantier (onglet LISTES) et le type (RÉGLAGES ATELIER), avec
// la saisie prédictive de Sheets. Un texte hors liste reste accepté (un SAV, un travail ponctuel) : Sheets le marque d'un coin rouge.
// (planning 1.14, demande de Franck du 15/12/2026) le chantier est proposé AVEC SON NUMÉRO (« 395 CAP WEST — TALMONT », comme dans
// les semaines) : taper « 395 » le trouve. La liste est reprise de LISTES à chaque dessin complet de la grille (« Vérifier l'atelier »,
// une série qui arrive ou part) ; le type suit son onglet tout seul. Les autres lignes de ces deux colonnes n'ont aucune liste.
function pagChoixBrouillon_(ss, sh, ligne, titres) {
  sh.getRange(PA_G.ligCharge, PA_G.colChantier, Math.max(1, sh.getMaxRows() - PA_G.ligCharge + 1), 2).clearDataValidations();
  const li = ss.getSheetByName(PL_ONGLETS.listes), re = ss.getSheetByName(SR_ONGLETS.reglages);
  const choix = plage => SpreadsheetApp.newDataValidation().requireValueInRange(plage, true).setAllowInvalid(true).build();
  if (li) {
    // Sheets n'accepte pas plus de 500 choix dans une liste tapée
    const n = Math.min(PL_L.max, Math.max(0, li.getLastRow() - PL_L.lig1 + 1));
    const lus = (n ? li.getRange(PL_L.lig1, PL_L.colNumero, n, 3).getValues() : []).map(r => ({ numero: r[0], nom: r[1], court: r[2] }));
    const libelles = plIndex_(lus, [], []).libelles.slice(0, 500);
    if (libelles.length) sh.getRange(ligne, PA_G.colChantier).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(libelles, true).setAllowInvalid(true).build());
  }
  if (re) sh.getRange(ligne, PA_G.colType).setDataValidation(choix(re.getRange(SR_R.lig1, SR_R.colType, SR_R.max, 1)));
  // (planning 1.18) « Cdt ✎ » : la liste des conducteurs (ceux des chantiers, colonne « Conducteur » de LISTES), sur les lignes des séries
  // seulement (les lignes de la charge portent les gars, la ligne « ➕ » son signe). Un texte hors liste reste accepté.
  const lig1 = paLig1_(sh);
  sh.getRange(PA_G.ligCharge, PA_G.colCdt, Math.max(1, sh.getMaxRows() - PA_G.ligCharge + 1), 1).clearDataValidations();
  const noms = [];
  const parChantier = pagConducteurs_(ss);
  Object.keys(parChantier).forEach(k => { const c = parChantier[k]; if (c && noms.indexOf(c) < 0) noms.push(c); });
  noms.sort();
  if (lig1 && ligne > lig1 && noms.length) sh.getRange(lig1, PA_G.colCdt, ligne - lig1, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(noms.slice(0, 500), true).setAllowInvalid(true).build());
  // (planning 1.22) … sauf sur les lignes de titre des types
  if (lig1 && ligne > lig1 && noms.length && (titres || []).length) sh.getRangeList(titres.map(l => paColonneA1_(PA_G.colCdt) + l)).clearDataValidations();
  return true;
}
// (planning 1.22) les lignes de titre : leur hauteur et la taille de leur texte ; une ligne qui n'en est plus une reprend celles des
// autres. avant = la grille d'avant.
function pagHauteurs_(sh, g, avant, toutes) {
  const etaient = [];
  (avant || []).forEach((r, i) => { if (paEstTitre_(r)) etaient.push(i + 1); });
  const n = Math.max(g.valeurs.length, (avant || []).length) - g.lig1 + 1, partis = etaient.filter(l => l >= g.lig1 && g.titres.indexOf(l) < 0), poses = g.titres.filter(l => toutes || etaient.indexOf(l) < 0);
  const noms = lignes => sh.getRangeList(lignes.map(l => paColonneA1_(PA_G.colChantier) + l));
  if (toutes) { sh.setRowHeights(g.lig1, n, PA_HAUTEURS.ligne); sh.getRange(g.lig1, PA_G.colChantier, n, 1).setFontSize(PA_TAILLES.ligne); }
  else if (partis.length) { partis.forEach(l => sh.setRowHeights(l, 1, PA_HAUTEURS.ligne)); noms(partis).setFontSize(PA_TAILLES.ligne); }
  if (poses.length) { poses.forEach(l => sh.setRowHeightsForced(l, 1, PA_HAUTEURS.titre)); noms(poses).setFontSize(PA_TAILLES.titre); }
}
// La présentation fixe de la grille (largeurs, colonnes figées, texte brut dans les cases des jours, traits entre les semaines)
function pagPresenter_(sh, migration, migree) {
  const nbCol = PA_G.nbGauche + 5 * PA_SEMAINES, lignes = 400;
  if (sh.getMaxColumns() < nbCol) sh.insertColumnsAfter(sh.getMaxColumns(), nbCol - sh.getMaxColumns());
  // (planning 1.12) une grille d'avant avait une colonne de plus à gauche : ce qui dépasse à droite des semaines est retiré (cet
  // onglet n'est qu'un dessin : rien ne s'y garde)
  // (planning 1.24) les largeurs : seulement pour un onglet qui vient d'être créé, ou une vraie grille d'avant (ses colonnes changent de
  // rôle). Une ligne de titres abîmée, remise par « Vérifier l'atelier », ne touche aucune largeur.
  const poserLargeurs = !migration || !!migree;
  if (migration && sh.getMaxColumns() > nbCol) sh.deleteColumns(nbCol + 1, sh.getMaxColumns() - nbCol);
  if (sh.getMaxRows() < lignes) sh.insertRowsAfter(sh.getMaxRows(), lignes - sh.getMaxRows());
  if (poserLargeurs) {
    PA_LARGEURS.forEach((l, i) => sh.setColumnWidth(i + 1, l));
    sh.setColumnWidths(PA_G.colJour1, 5 * PA_SEMAINES, PA_LARGEUR_JOUR);
  }
  sh.setFrozenColumns(PA_G.nbGauche);                    // (Franck peut en figer moins : le programme n'y revient pas)
  const tout = sh.getRange(1, 1, lignes, nbCol), jours = sh.getRange(1, PA_G.colJour1, lignes, 5 * PA_SEMAINES);
  tout.setFontSize(9).setVerticalAlignment('middle').setWrap(false);
  PA_PETITES.forEach(x => sh.getRange(1, x[0], lignes, x[1]).setFontSize(8));
  // texte brut : « B+T » ou « +B » ne sont jamais lus comme une formule
  jours.setNumberFormat('@').setHorizontalAlignment('center');
  sh.getRange(PA_G.ligTitre, 1, PA_G.ligJours, PA_G.nbGauche).setNumberFormat('@');      // le premier lundi (B2) reste un texte, jamais une date
  // (planning 1.11) « Faite ✎ » : du texte brut (« 12/12 » ou « x » restent ce qui est tapé) ; à gauche, aucun trait, tout aligné à gauche
  sh.getRange(1, PA_G.colFaite, lignes, 1).setNumberFormat('@');
  if (migration) {
    // une grille dessinée par une version d'avant : ses deux premières colonnes de jours deviennent des colonnes de gauche
    sh.getRange(1, 1, lignes, PA_G.nbGauche).setHorizontalAlignment('left').setBorder(false, false, false, false, false, false);
    sh.getRange(PA_G.ligCharge, PA_G.colType, lignes - PA_G.ligCharge + 1, 2).setNumberFormat('@');
  }
  sh.getRange(PA_G.ligTitre, PA_G.colJour1, 2, 5 * PA_SEMAINES).setHorizontalAlignment('left');
  sh.getRange(PA_G.ligCharge, PA_G.colJour1, 30, 5 * PA_SEMAINES).setHorizontalAlignment('left');
  pagTraits_(sh);
  return true;
}
// (planning 1.9) LES TRAITS DE LA GRILLE : un trait à gauche de chaque lundi, aucun autre trait entre les jours. La poignée de
// recopie et le copier-coller emportent le trait de la case d'origine : il est effacé puis remis, des lignes l1 à l2 (toutes les
// lignes sans l1). Deux écritures, quel que soit le nombre de semaines.
function pagTraits_(sh, l1, l2) {
  const max = sh.getMaxRows(), a = Math.max(PA_G.ligSemaines, l1 || PA_G.ligSemaines), b = Math.min(max, l2 || max);
  if (b < a) return false;
  // (la grille n'a aucun trait horizontal : ceux du haut et du bas de la bande, venus d'un copier-coller, partent aussi)
  sh.getRange(a, PA_G.colJour1, b - a + 1, 5 * PA_SEMAINES).setBorder(a > PA_G.ligSemaines ? false : null, null, b < max ? false : null, false, false, b > a ? false : null);
  const lundis = [];
  for (let k = 0; k < PA_SEMAINES; k++) { const c = paColonneA1_(PA_G.colJour1 + 5 * k); lundis.push(c + a + ':' + c + b); }
  sh.getRangeList(lundis).setBorder(null, true, null, null, null, null, PA_TRAIT, SpreadsheetApp.BorderStyle.SOLID);
  return true;
}
// Les lettres d'une colonne (12 → « L », 27 → « AA ») : une adresse s'écrit sans rien demander à Google
function paColonneA1_(colonne) {
  let c = colonne, s = '';
  while (c > 0) { s = String.fromCharCode(65 + (c - 1) % 26) + s; c = Math.floor((c - 1) / 26); }
  return s;
}
// (planning 1.9) Des colonnes de semaines ajoutées à un onglet qui existe (il a été créé pour moins de semaines) : la même
// présentation que les autres (largeur, texte brut, petite taille), puis les traits de toute la grille.
function pagEtendre_(sh, premiere, nb) {
  const lignes = sh.getMaxRows();
  sh.setColumnWidths(premiere, nb, PA_LARGEUR_JOUR);
  sh.getRange(1, premiere, lignes, nb).setFontSize(9).setVerticalAlignment('middle').setWrap(false).setNumberFormat('@').setHorizontalAlignment('center');
  sh.getRange(PA_G.ligTitre, premiere, 2, nb).setHorizontalAlignment('left');
  return true;
}
// Tout ce qu'il faut pour comprendre une saisie : le registre, les semaines (créées et à venir), les placements, les gars
function pagLire_(ss, aujourdhui) {
  const reg = srgRegistre_(ss);
  if (!reg) return null;
  const remarques = [], lues = srgSemaines_(ss, aujourdhui, remarques), aVenir = pagAVenir_(ss, reg, lues, aujourdhui, remarques);
  if (!aVenir) return null;
  // absent(nom, jour) : une absence entière, lue dans la case de la semaine (créée ou fabriquée) — (planning 1.19) ou dans le calendrier
  // des absences / les absences acceptées (une case déjà remplie n'a pas pu la recevoir) ; rend son appellation (« Formation »), ou ''
  const absent = (nom, jour) => {
    const s = lues.semaines.filter(x => x.lundi === plLundi_(jour))[0], g = s ? s.atelier.filter(x => plNorm_(x.nom) === plNorm_(nom))[0] : null;
    if (g && pvCase_(g.jours[psJourSemaine_(jour)], reg.parNumero).absence >= 1 && !psFerie_(jour, {})) return paAbsenceDeCase_(g.jours[psJourSemaine_(jour)]) || 'Absent';
    const a = (pagAbsences_(ss)[plNorm_(nom)] || {})[jour] || '';
    return a && !plPart_(a).quarts ? a : '';
  };
  return { reg: reg, lues: lues, aVenir: aVenir, gars: pagGars_(lues, aVenir), placements: paPlacements_(lues.semaines, reg.parNumero), ferie: pagFerie_(ss), absent: absent, remarques: remarques };
}

// ─────────────── Point.gs ───────────────
// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — LE POINT ATELIER (lot 17)
//
// Une courte liste de ce qui DEMANDE UNE ACTION à l'atelier, tirée de ce qui est écrit dans SÉRIES et dans COMMANDES :
//   - les anciennes fiches restées « à valider » (l'étape de validation n'existe plus depuis le planning 1.6 : elles s'annulent dans l'appli) ;
//   - les séries à planifier, avec leurs heures et leurs jours (la prévision de charge) ;
//   - les commandes en retard (semaine de livraison passée, ou délai habituel dépassé sans ARC) ;
//   - les ARC manquants ;
//   - les arrivages de la semaine ;
//   - les séries placées avant l'arrivée de leur matériel.
// Rien n'est inventé : une semaine de livraison ESTIMÉE (terminée par « ? ») est dite « incertaine », une série sans heures
// est dite « heures non prévues ». Ce fichier ne fait que LIRE et composer un texte : il n'écrit rien dans le Sheet et
// n'envoie rien. L'aperçu est dans le menu du planning ; l'envoi du lundi est fait par le programme de publication.
// ═══════════════════════════════════════════════════════════════════════════════
const PT_VERSION = 'Point atelier 1.1';   // 1.1 : la précision de la série (bâtiment, étage, zone) est dite
const PT_PRECISION_MAX = 60;
const PT_MAX = 15;                 // lignes montrées par rubrique, au plus ; le reste est compté (« … et 4 autres »)
const PT_RUBRIQUES = [['fiches', 'ANCIENNES FICHES « À VALIDER » (à annuler dans l’appli, page Séries)'], ['aPlanifier', 'SÉRIES À PLANIFIER'], ['retards', 'COMMANDES EN RETARD'], ['arc', 'ARC MANQUANTS'],
  ['apres', 'LIVRAISONS APRÈS LE BESOIN'],
  ['arrivages', 'ARRIVAGES DE LA SEMAINE'], ['materiel', 'SÉRIES PLACÉES AVANT L’ARRIVÉE DE LEUR MATÉRIEL']];

// ══════════════════════════════════════════════════════════
// LES RÈGLES (aucun appel à Google : elles se testent seules)
// ══════════════════════════════════════════════════════════
// « 2026-S50 » → « S50 »
function ptCourt_(code) { return code ? 'S' + String(code).slice(-2) : ''; }
// La semaine écrite dans « Livraison (ARC) » par le calcul des commandes : « 2026-S50 » ou « 2026-S50 ? » (estimée)
function ptLivraison_(v) {
  const m = /^(\d{4}-S\d{2})(\s*\?)?$/.exec(plTexte_(v));
  return m ? { code: m[1], estimee: !!m[2] } : { code: '', estimee: false };
}
// LE POINT (le seul calcul). series = les lignes de SÉRIES (sans les titres, 24 colonnes) ; commandes = les lignes de COMMANDES
// (sans les titres, 23 colonnes ; [] si les commandes ne sont pas installées) ; aujourdhui = « AAAA-MM-JJ » ;
// options.aCommander = { Portes: [numéros], Vitrage: [numéros] } : les séries dont rien n'est encore commandé (cdCalculer_).
// Rend { semaine, rubriques: { fiches: [textes], aPlanifier, retards, arc, arrivages, materiel }, heures: { total, sans },
//        autres: { 'à envoyer': 2 … } (les autres alertes de COMMANDES, seulement comptées), nb }.
function ptPoint_(series, commandes, aujourdhui, options) {
  const o = options || {}, courante = plNomOnglet_(plLundi_(aujourdhui)), S = SR_ETATS, E = CD_ETATS, A = CD_ALERTES;
  const cel = (r, c) => r[c - 1], t = (r, c) => plTexte_(cel(r, c)), est = (v, mot) => plNorm_(v) === plNorm_(mot);
  const joindre = morceaux => morceaux.filter(Boolean).join(' — ');
  const R = { fiches: [], aPlanifier: [], retards: [], arc: [], apres: [], arrivages: [], materiel: [] }, heures = { total: 0, sans: 0 }, autres = {};
  const semaineValide = c => /^\d{4}-S\d{2}$/.test(c) && !!plLundiDeNom_(c);
  const sans = { portes: {}, vitrage: {} };
  ((o.aCommander && o.aCommander[CD_FAM.portes]) || []).forEach(n => { sans.portes[n] = true; });
  ((o.aCommander && o.aCommander[CD_FAM.vitrage]) || []).forEach(n => { sans.vitrage[n] = true; });

  // ── Les séries ──
  const aPlanifier = [];
  (series || []).forEach(r => {
    if (!r.some(x => plTexte_(x) !== '')) return;
    const etat = cel(r, SR_C.etat), lu = srLireNumero_(cel(r, SR_C.numero)), numero = lu && !lu.reste ? lu.numero : '';
    const souhaitee = t(r, SR_C.semaine), codeSouhaitee = semaineValide(souhaitee) ? souhaitee : '';
    if (est(etat, S.aValider)) {
      R.fiches.push(joindre([t(r, SR_C.chantier) || '(chantier non écrit)', t(r, SR_C.type), codeSouhaitee ? 'souhaitée ' + ptCourt_(codeSouhaitee) : '',
        t(r, SR_C.demandee) ? 'demandée par ' + t(r, SR_C.demandee).slice(0, 30) : '']));
      return;
    }
    if (!numero) return;
    // (planning 1.9) la précision de la fiche (bâtiment, étage, zone) : ce qui distingue deux séries du même chantier
    const precision = t(r, SR_P.precision).slice(0, PT_PRECISION_MAX);
    if (est(etat, S.aPlanifier)) {
      const h = pvNombre_(cel(r, SR_P.heures)), j = pvNombre_(cel(r, SR_P.jours)), brut = t(r, SR_P.heures);
      let prevu;
      if (h !== null && h > 0) { prevu = pvFr_(h) + ' h' + (j !== null && j > 0 ? ' (' + pvFr_(j) + ' j)' : ''); heures.total = pvDixieme_(heures.total + h); }
      else { prevu = brut.charAt(0) === '?' ? 'heures non calculées (' + brut.replace(/^\?\s*/, '').slice(0, 70) + ')' : 'heures non prévues'; heures.sans++; }
      const quand = codeSouhaitee ? 'souhaitée ' + ptCourt_(codeSouhaitee) + (codeSouhaitee < courante ? ' (dépassée)' : '') : 'sans semaine souhaitée';
      aPlanifier.push({ cle: (codeSouhaitee || '9999-S99') + ' ' + numero, texte: joindre([numero, t(r, SR_C.chantier), t(r, SR_C.type), precision, quand]) + ' : ' + prevu });
      return;
    }
    if (est(etat, S.planifiee) || est(etat, S.enCours)) {
      const codes = srCodes_(cel(r, SR_C.semaines)), avenir = codes.filter(c => c >= courante);
      const placee = avenir.length ? avenir[0] : (codes.length ? codes[codes.length - 1] : '');
      const soucis = [];
      [['portes', SR_X.suiviPortes], ['vitrage', SR_X.suiviVitrage]].forEach(f => {      // planning 1.9 : le rappel est dans les colonnes de suivi
        const ecrit = t(r, f[1]);
        if (ecrit.charAt(0) === CD_ALERTE) soucis.push(f[0] + ' : ' + ecrit.slice(1).trim());
        else if (!ecrit && sans[f[0]][numero]) soucis.push(f[0] + ' : rien de commandé');
      });
      if (soucis.length) R.materiel.push(joindre([numero, t(r, SR_C.chantier), precision, est(etat, S.enCours) ? 'en cours' : (placee ? 'placée ' + ptCourt_(placee) : 'placée')]) + ' — ' + soucis.join(' ; '));
    }
  });
  aPlanifier.sort((a, b) => (a.cle < b.cle ? -1 : a.cle > b.cle ? 1 : 0)).forEach(x => R.aPlanifier.push(x.texte));

  // ── Les commandes ──
  (commandes || []).forEach((r, i) => {
    const etat = t(r, CD_C.etat), alerte = t(r, CD_C.alerte);
    if (!etat || etat === E.annulee || etat === E.recue) return;
    const nom = joindre([t(r, CD_C.fournisseur).slice(0, 30), t(r, CD_C.chantier).slice(0, 40), t(r, CD_C.resume).slice(0, 40)]) + ' (ligne ' + (i + 2) + ')';
    const liv = ptLivraison_(cel(r, CD_C.livraison));
    if (alerte === A.retard) R.retards.push(nom + ' : attendue ' + (ptCourt_(liv.code) || '(semaine illisible)') + ', pas reçue');
    else if (alerte === A.habituelDepasse) R.retards.push(nom + ' : estimée ' + (ptCourt_(liv.code) || '?') + ' d’après le délai habituel, toujours sans ARC — incertain');
    else if (alerte === A.arcManquant) { const le = srIso_(cel(r, CD_C.commandeeLe)); R.arc.push(nom + (le ? ' : commandée le ' + plJjmm_(le) : '') + ', pas d’ARC'); }
    // (planning 1.13) une livraison annoncée (ou estimée) après la semaine du besoin : listée, comme les retards
    else if (alerte === A.apresBesoin || alerte === A.estimeeApres) {
      const besoin = ptLivraison_(cel(r, CD_C.besoin));
      R.apres.push(nom + ' : livraison ' + (ptCourt_(liv.code) || '?') + (alerte === A.estimeeApres ? ' (estimée, pas d’ARC)' : '') + ', besoin ' + (ptCourt_(besoin.code) || '?'));
    }
    else if (alerte) autres[alerte] = (autres[alerte] || 0) + 1;
    if (etat !== E.aCommander && liv.code === courante) {
      R.arrivages.push(nom + (etat === E.partielle ? ' : reliquat attendu' : '') + (liv.estimee ? ' — incertain : semaine estimée, pas d’ARC' : ''));
    }
  });
  let nb = 0;
  Object.keys(R).forEach(k => { nb += R[k].length; });
  return { semaine: courante, rubriques: R, heures: heures, autres: autres, nb: nb };
}
// Le texte du point. point = ptPoint_ ; options = { aujourdhui, lien (adresse du Sheet), max (lignes par rubrique), notes: [textes] }.
// Rend { objet, corps }. Une rubrique vide n'est pas écrite ; s'il n'y a rien du tout, une seule phrase le dit.
function ptTexte_(point, options) {
  const o = options || {}, max = o.max > 0 ? o.max : PT_MAX, lundi = plLundiDeNom_(point.semaine), lignes = [];
  const semaine = 'semaine ' + Number(point.semaine.slice(-2));
  lignes.push('Point atelier — ' + semaine + (lundi ? ' (lundi ' + plJjmm_(lundi) + ')' : ''));
  lignes.push('');
  let rubriques = 0;
  PT_RUBRIQUES.forEach(x => {
    const l = point.rubriques[x[0]] || [];
    if (!l.length) return;
    rubriques++;
    let titre = x[1] + ' (' + l.length + ')';
    if (x[0] === 'aPlanifier') {
      const h = point.heures || { total: 0, sans: 0 };
      titre += ' — ' + (h.total > 0 ? pvFr_(h.total) + ' h prévues' : 'aucune heure prévue') + (h.sans ? ', ' + h.sans + ' série(s) sans heures' : '');
    }
    lignes.push(titre);
    l.slice(0, max).forEach(texte => lignes.push('- ' + texte));
    if (l.length > max) lignes.push('… et ' + (l.length - max) + ' autre(s) : voir le Sheet');
    lignes.push('');
  });
  if (!rubriques) { lignes.push('Rien à signaler : aucune série à planifier, aucune commande en retard, aucun ARC manquant, aucun arrivage annoncé cette semaine.'); lignes.push(''); }
  const autres = Object.keys(point.autres || {}).sort().map(a => a + ' (' + point.autres[a] + ')');
  if (autres.length) { lignes.push('Autres alertes dans l’onglet COMMANDES : ' + autres.join(', ') + '.'); lignes.push(''); }
  (o.notes || []).filter(Boolean).forEach(n => lignes.push(n));
  if (o.lien) lignes.push('Le planning : ' + o.lien);
  const objet = 'Point atelier ' + ptCourt_(point.semaine) + ' : ' + (point.nb ? point.nb + ' ligne(s) à voir' : 'rien à signaler');
  return { objet: objet, corps: lignes.join('\n') };
}

// ══════════════════════════════════════════════════════════
// LA LECTURE DU SHEET (ss = le classeur « Planning Loué ») — rien n'est écrit
// ══════════════════════════════════════════════════════════
// Rend le point (ptPoint_) avec, en plus, notes: [textes] (ce qui rend le point incertain) ; null si les séries ne sont pas installées.
function ptgPoint_(ss, aujourdhui) {
  const reg = srgRegistre_(ss);
  if (!reg) return null;
  const notes = [], sh = cdgOnglet_(ss);
  let commandes = [], aCommander = null;
  if (!sh) notes.push('Les commandes d’atelier ne sont pas installées dans ce Sheet : seules les séries sont lues.');
  else {
    commandes = cdgLire_(sh);
    // ce qu'il reste à commander : le même calcul que le suivi des commandes, rejoué en mémoire (rien n'est écrit)
    try { aCommander = cdCalculer_(commandes, reg.lignes, cdgRegles_(ss), aujourdhui, cdgListes_(ss)).aCommander; }
    catch (err) { console.error('point atelier, à commander :', err && err.message); notes.push('La liste « à commander » n’a pas pu être relue : les séries sans commande ne sont pas signalées cette fois.'); }
    // le suivi des commandes note l'heure de son dernier calcul : s'il ne date pas d'aujourd'hui, les alertes peuvent être en retard
    try {
      const calcul = plTexte_(sh.getRange(1, CD_C.calcul).getValue());
      if (calcul.indexOf(cdJjmmaaaa_(aujourdhui)) !== 0) notes.push('Attention : le dernier calcul des commandes date du ' + (calcul || '(jamais)') + '. Les alertes ci-dessus peuvent être en retard : ouvre le Sheet pour les recalculer.');
    } catch (err) { console.error('point atelier, heure du calcul :', err && err.message); }
  }
  const p = ptPoint_(reg.lignes, commandes, aujourdhui, { aCommander: aCommander });
  p.notes = notes;
  return p;
}

// ─────────────── Onglets.gs ───────────────
// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — LE RANGEMENT DES ONGLETS ET L'ONGLET « ACCUEIL » (planning 1.3)
//
// Demande de Franck du 09/12/2026. Chaque nuit (programme de publication), à chaque nouvelle semaine créée, et par le menu :
//   - l'ORDRE des onglets : ACCUEIL, la semaine en cours, la semaine suivante, SÉRIES (avec « à planifier »), COMMANDES,
//     À COMMANDER, AFFICHE A3, puis le reste (les semaines plus lointaines, la semaine dernière, les autres listes de
//     l'atelier, les onglets que Franck a créés lui-même) ;
//   - les onglets MASQUÉS (ce fichier ne supprime rien) : les semaines passées depuis plus d'une semaine, et les onglets techniques ;
//   - une COULEUR d'onglet par famille (planning : bleu ; atelier et commandes : orange ; technique : gris) ;
//   - l'onglet ACCUEIL : un lien vers chaque onglet important.
// Règles de prudence :
//   - ce rangement ne supprime rien (le passage de nuit du lot 11, lui, recopie dans l'historique les semaines de plus de
//     deux mois, puis retire leur onglet : c'est dit sur la page d'accueil) ; et rien n'est jamais RÉAFFICHÉ tout seul (un onglet masqué à la main le reste) : seul le
//     menu « Afficher les onglets cachés » réaffiche ;
//   - un onglet que le programme ne connaît pas (créé par Franck) n'est ni masqué ni coloré : il est seulement rangé après
//     les autres ;
//   - seuls des onglets VISIBLES sont déplacés, et le moins possible (ceux qui sont déjà dans le bon ordre entre eux ne
//     bougent pas) ; un onglet qui va être masqué est d'abord envoyé derrière les autres : les masqués restent au fond ;
//   - l'onglet ouvert par celui qui lance la commande n'est pas masqué sous ses yeux, et il reste ouvert ;
//   - tout est fait onglet par onglet : une panne sur l'un n'empêche pas les autres, et elle est dite ;
//   - relancé sans changement, le rangement n'écrit rien.
// Les fonctions « og…_ » sont des règles (aucun service de Google) ; les fonctions « ogg…_ » touchent au Sheet.
// Ce fichier est dans les DEUX programmes (planning et publication).
// ═══════════════════════════════════════════════════════════════════════════════
const OG_VERSION = 'Onglets 1.1';
const OG_ACCUEIL = 'ACCUEIL';
const OG_COULEURS = { planning: '#3D85C6', atelier: '#E69138', technique: '#999999' };   // bleu, orange, gris
// L'onglet ACCUEIL : le titre, une ligne d'aide, puis une ligne par onglet (le lien, et à quoi il sert) ; la référence (C1)
// dit au programme si la page est à jour (elle n'est réécrite que si quelque chose a changé)
// Sous les liens (réponse de Franck du 09/12/2026) : les onglets techniques, cachés chaque nuit, avec une CASE À COCHER chacun
// (colonne C) : la cocher affiche l'onglet et l'ouvre — un lien ne peut pas ouvrir un onglet caché.
const OG_A = { ligTitre: 1, ligAide: 2, lig1: 4, colLien: 1, colQuoi: 2, colRef: 3, colCase: 3, max: 40 };
const OG_TECH_TITRE = 'ONGLETS TECHNIQUES (cachés chaque nuit) — coche la case pour afficher et ouvrir l’onglet';
const OG_TITRE = 'PLANNING LOUÉ — ACCUEIL';
const OG_AIDE = 'Clique sur un nom pour aller à l’onglet. Cette page est refaite par le programme : n’y écris rien.';
const OG_PIED = 'Les anciennes semaines et les onglets techniques sont cachés : menu « Planning Loué » → « Afficher les onglets cachés ». '
  + 'Une semaine de plus de deux mois est recopiée dans l’onglet ' + PL_ONGLETS.historique + ', puis son onglet est retiré.';

// ══════════════════════════════════════════════════════════
// LES RÈGLES (aucun service de Google)
// ══════════════════════════════════════════════════════════
// Les onglets que le programme connaît, par leur nom (pris dans les constantes des autres fichiers, jamais réécrits ici)
function ogConnus_() {
  const pl = typeof PL_ONGLETS !== 'undefined' ? PL_ONGLETS : {}, sr = typeof SR_ONGLETS !== 'undefined' ? SR_ONGLETS : {}, cd = typeof CD_ONGLETS !== 'undefined' ? CD_ONGLETS : {};
  const pa = typeof PA_ONGLETS !== 'undefined' ? PA_ONGLETS : {};      // planning 1.6 : PRÉVISION ATELIER en tête, PLACEMENTS À VENIR technique
  const liste = l => l.filter(Boolean);
  return { accueil: OG_ACCUEIL,
    // après les deux semaines, dans cet ordre (« À PLANIFIER / SÉRIES » de la demande : c'est l'onglet SÉRIES)
    tete: liste([pa.prevision, sr.series, cd.commandes, cd.aCommander, pl.affiche]),
    // puis, après les autres semaines visibles
    suite: liste([cd.recues, cd.fournisseurs, sr.faites, sr.anciennes]),
    planning: liste([OG_ACCUEIL, pl.affiche]),
    atelier: liste([pa.prevision, sr.series, sr.faites, sr.anciennes, cd.commandes, cd.aCommander, cd.recues, cd.fournisseurs]),
    technique: liste([pl.listes, pl.salaries, pl.appli, pl.absences, pl.historique, sr.reglages, pa.memoire, sr.comparer, typeof CA_LU !== 'undefined' ? CA_LU : '']),
    quoiTechnique: liste([[pl.listes, 'Les chantiers, les tâches, les véhicules, les noms courts'], [pl.salaries, 'Les gars, leur équipe, leur véhicule habituel'],
      [sr.reglages, 'Les types de séries, les réglages des commandes, les temps de la prévision, le point du lundi'], [pl.absences, 'Les absences acceptées (écrites par l’appli)'],
      [pl.historique, 'Les anciennes semaines'], [pl.appli, 'Ce que lit l’appli (ne pas modifier)'],
      [pa.memoire, 'Les placements d’atelier des semaines pas encore créées (écrit par le programme)'],
      [sr.comparer, 'Le dernier résultat du menu « Comparer prévu / réalisé » (refait par le menu)'],
      [typeof CA_LU !== 'undefined' ? CA_LU : '', 'Le calendrier des absences, tel que le programme le lit (refait à chaque saisie)']].map(x => (x[0] ? x : null))),
    quoi: liste([[pa.prevision, 'Les séries à faire, jour par jour, et la charge de l’atelier'], [sr.series, 'Les séries d’atelier : à planifier, planifiées, en cours'], [cd.commandes, 'Le suivi de toutes les commandes'],
      [cd.aCommander, 'Ce qui reste à commander'], [pl.affiche, 'L’affiche de la semaine, à imprimer'],
      [cd.recues, 'Les commandes reçues'], [cd.fournisseurs, 'Les fournisseurs et leurs délais habituels'], [sr.faites, 'Les séries terminées'],
      [sr.anciennes, 'L’historique des séries d’avant l’appli']].map(x => (x[0] ? x : null))) };
}
// La famille d'un onglet : 'planning' (une semaine, l'affiche, l'accueil), 'atelier', 'technique', ou '' (onglet inconnu)
function ogFamille_(nom, connus) {
  const k = connus || ogConnus_();
  if (plLundiDeNom_(nom) || k.planning.indexOf(nom) > -1) return 'planning';
  if (typeof caAnneeDeNom_ === 'function' && caAnneeDeNom_(nom)) return 'planning';      // (planning 1.19) le calendrier des absences
  if (k.atelier.indexOf(nom) > -1) return 'atelier';
  if (k.technique.indexOf(nom) > -1) return 'technique';
  return '';
}
// LE PLAN DE RANGEMENT. onglets = [{ nom, cache }] dans l'ordre actuel ; aujourdhui = « AAAA-MM-JJ ».
// Rend { ordre: tous les noms dans l'ordre voulu (les affichés, puis ceux à masquer, puis les déjà masqués), visibles: ceux
//        qui restent affichés (dans l'ordre voulu), masquer: ceux qu'il faut masquer (affichés aujourd'hui, dans leur ordre
//        actuel), couleurs: { nom: couleur }, courante, suivante, derniere: noms ou '' }.
// Masqués : les onglets techniques, et les semaines dont le lundi est AVANT celui de la semaine dernière (la semaine
// dernière reste affichée). Un onglet déjà masqué (par le programme ou à la main) reste masqué.
function ogPlan_(onglets, aujourdhui) {
  const k = ogConnus_(), courant = plLundi_(aujourdhui), suivant = plDecaler_(courant, 7), dernier = plDecaler_(courant, -7);
  const lignes = (onglets || []).map((o, i) => {
    const nom = String(o.nom), lundi = plLundiDeNom_(nom), famille = ogFamille_(nom, k);
    let rang = 40, cle = '';
    if (nom === k.accueil) rang = 0;
    else if (lundi && lundi === courant) rang = 1;
    else if (lundi && lundi === suivant) rang = 2;
    else if (k.tete.indexOf(nom) > -1) rang = 3 + k.tete.indexOf(nom);
    else if (lundi && lundi > suivant) { rang = 10; cle = lundi; }
    else if (lundi && lundi === dernier) rang = 11;
    else if (typeof caAnneeDeNom_ === 'function' && caAnneeDeNom_(nom)) { rang = 12; cle = nom; }      // (planning 1.19) après les semaines
    else if (k.suite.indexOf(nom) > -1) rang = 20 + k.suite.indexOf(nom);
    return { nom: nom, i: i, lundi: lundi, famille: famille, cache: !!o.cache, aMasquer: famille === 'technique' || (!!lundi && lundi < dernier), rang: rang, cle: cle };
  });
  const visibles = lignes.filter(l => !l.cache && !l.aMasquer).sort((a, b) => a.rang - b.rang || (a.cle < b.cle ? -1 : a.cle > b.cle ? 1 : 0) || a.i - b.i);
  const derriere = lignes.filter(l => l.aMasquer && !l.cache).concat(lignes.filter(l => l.cache));
  const couleurs = {};
  lignes.forEach(l => { if (l.famille) couleurs[l.nom] = OG_COULEURS[l.famille]; });
  const nomDe = lundi => { const l = visibles.filter(x => x.lundi === lundi)[0]; return l ? l.nom : ''; };
  return { ordre: visibles.concat(derriere).map(l => l.nom), visibles: visibles.map(l => l.nom), masquer: lignes.filter(l => l.aMasquer && !l.cache).map(l => l.nom),
    couleurs: couleurs, courante: nomDe(courant), suivante: nomDe(suivant), derniere: nomDe(dernier) };
}
// LES DÉPLACEMENTS à faire pour que les onglets « cibles » se suivent dans cet ordre, en bougeant le moins d'onglets possible :
// la plus longue suite d'onglets déjà rangés entre eux ne bouge pas. ordre = tous les noms, dans l'ordre actuel.
// Rend [{ nom, position }], à faire dans l'ordre : position = la place d'arrivée de l'onglet (la première est 1) parmi TOUS
// les onglets, masqués compris, au moment de ce déplacement. Un onglet qui n'est pas dans « cibles » n'est jamais déplacé.
function ogDeplacements_(ordre, cibles) {
  const liste = (ordre || []).slice(), rang = {};
  (cibles || []).forEach((n, i) => { rang[n] = i; });
  const cur = liste.filter(n => rang[n] !== undefined), lon = cur.map(() => 1), prec = cur.map(() => -1);
  let fin = -1;
  cur.forEach((n, i) => {
    for (let k = 0; k < i; k++) if (rang[cur[k]] < rang[n] && lon[k] + 1 > lon[i]) { lon[i] = lon[k] + 1; prec[i] = k; }
    if (fin < 0 || lon[i] > lon[fin]) fin = i;
  });
  const fixes = {};
  for (let i = fin; i > -1; i = prec[i]) fixes[cur[i]] = true;
  const gestes = [];
  (cibles || []).forEach((nom, k) => {
    if (fixes[nom] || liste.indexOf(nom) < 0) return;
    liste.splice(liste.indexOf(nom), 1);
    const place = k === 0 ? 0 : liste.indexOf(cibles[k - 1]) + 1;      // juste après celui qui doit le précéder
    liste.splice(place, 0, nom);
    gestes.push({ nom: nom, position: place + 1 });
  });
  return gestes;
}
// Les lignes de l'onglet ACCUEIL : [{ onglet, texte (le lien), quoi (à quoi sert l'onglet) }], dans l'ordre des onglets.
// Seulement les onglets affichés que le programme connaît (un lien vers un onglet masqué ne mènerait nulle part).
function ogAccueil_(plan) {
  const k = ogConnus_(), quoi = {};
  k.quoi.forEach(x => { quoi[x[0]] = x[1]; });
  const lignes = [];
  plan.visibles.forEach(nom => {
    if (nom === k.accueil) return;
    const lundi = plLundiDeNom_(nom);
    if (lundi) {
      const devant = nom === plan.courante ? 'Semaine en cours : ' : nom === plan.suivante ? 'Semaine suivante : ' : nom === plan.derniere ? 'Semaine dernière : ' : 'Semaine ';
      lignes.push({ onglet: nom, texte: devant + nom, quoi: plTitre_(lundi) });
    } else if (quoi[nom]) lignes.push({ onglet: nom, texte: nom, quoi: quoi[nom] });
  });
  return lignes;
}
// La seconde partie de la page d'accueil : les onglets techniques qui existent — [{ onglet, quoi }]
function ogTechniques_(existe) { return ogConnus_().quoiTechnique.filter(x => existe(x[0])).map(x => ({ onglet: x[0], quoi: x[1] })); }
// Le bilan d'un rangement, en une ligne (journal du passage de nuit)
function ogTexte_(r) {
  if (!r) return 'pas fait';
  const morceaux = [];
  if (r.accueil) morceaux.push('accueil ' + r.accueil);
  if (r.deplaces) morceaux.push(r.deplaces + ' déplacé(s)');
  if (r.masques) morceaux.push(r.masques + ' masqué(s)');
  if (r.colores) morceaux.push(r.colores + ' coloré(s)');
  if (r.remarques && r.remarques.length) morceaux.push('⚠ ' + r.remarques.join(' ; '));
  return morceaux.length ? morceaux.join(', ') : 'rien à changer';
}

// ══════════════════════════════════════════════════════════
// DANS LE SHEET
// ══════════════════════════════════════════════════════════
function oggErreur_(err) { return String(err && err.message ? err.message : err).slice(0, 120); }
function oggCache_(sh) { try { return !!sh.isSheetHidden(); } catch (err) { return false; } }
// La couleur actuelle d'un onglet, « #rrggbb » en minuscules ; '' s'il n'en a pas (ou si elle ne peut pas être lue)
function oggCouleur_(sh) {
  try {
    const c = sh.getTabColorObject();
    if (!c) return '';
    const t = String(c.asRgbColor().asHexString()).toLowerCase();
    return '#' + t.slice(-6);
  } catch (err) { return ''; }
}
// L'onglet ACCUEIL, créé en première position (une seule fois). La présentation n'est posée qu'à la création.
function oggCreerAccueil_(ss) {
  const sh = ss.insertSheet(OG_ACCUEIL, 0);
  try {
    sh.setColumnWidth(OG_A.colLien, 320);
    sh.setColumnWidth(OG_A.colQuoi, 460);
    sh.setColumnWidth(OG_A.colRef, 110);
    sh.getRange(OG_A.ligTitre, 1).setFontSize(18).setFontWeight('bold');
    sh.getRange(OG_A.lig1, OG_A.colLien, OG_A.max, 1).setFontSize(14);
    sh.getRange(OG_A.lig1, OG_A.colLien, OG_A.max, 2).setVerticalAlignment('middle');
    sh.setRowHeights(OG_A.lig1, OG_A.max, 34);
    sh.getRange(OG_A.ligTitre, OG_A.colRef).setFontColor('#B7B7B7').setFontSize(8);
    sh.setHiddenGridlines(true);
    sh.getRange(1, 1, sh.getMaxRows(), OG_A.colRef).protect().setDescription('Accueil : page refaite par le programme').setWarningOnly(true);
  } catch (err) { console.error('oggCreerAccueil_, présentation :', oggErreur_(err)); }
  return sh;
}
// L'onglet ACCUEIL est-il celui du programme ? Oui s'il est vide, s'il porte son titre, ou sa référence. Un onglet du même nom
// rempli par quelqu'un d'autre n'est JAMAIS vidé (relecture du 09/12/2026).
function oggAccueilAMoi_(sh) {
  if (sh.getLastRow() === 0) return true;
  return plTexte_(sh.getRange(OG_A.ligTitre, 1).getValue()) === plTexte_(OG_TITRE) || /^réf\. /.test(plTexte_(sh.getRange(OG_A.ligTitre, OG_A.colRef).getValue()));
}
// Écrit l'onglet ACCUEIL s'il n'est pas à jour. Rend '' (rien à changer), 'écrit', ou 'sans liens' (les liens n'ont pas pu
// être posés : les noms sont écrits quand même, et ce sera réessayé au prochain rangement).
// Un lien « #gid=… » est celui que Google Sheets écrit lui-même (Insertion → Lien → « Feuilles de ce classeur ») : il reste
// bon dans une copie du classeur, et ne contient pas l'adresse du classeur.
function oggEcrireAccueil_(ss, plan, parNom) {
  const sh = ss.getSheetByName(OG_ACCUEIL);
  if (!sh || !oggAccueilAMoi_(sh)) return '';
  const lignes = ogAccueil_(plan).slice(0, OG_A.max).filter(l => !!parNom[l.onglet]).map(l => ({ texte: l.texte, quoi: l.quoi, gid: parNom[l.onglet].getSheetId() }));
  const tech = ogTechniques_(n => !!parNom[n]);
  const ref = 'réf. ' + plEmpreinte_(OG_VERSION + JSON.stringify(lignes) + JSON.stringify(tech));
  if (plTexte_(sh.getRange(OG_A.ligTitre, OG_A.colRef).getValue()) === ref) return '';
  const haut = Math.max(sh.getLastRow(), OG_A.lig1);
  try { sh.getRange(OG_A.lig1, OG_A.colCase, haut, 1).removeCheckboxes(); } catch (err) { /* aucune case à retirer */ }
  sh.getRange(1, 1, haut, OG_A.colRef).clearContent();
  sh.getRange(OG_A.ligTitre, 1).setValue(OG_TITRE);
  sh.getRange(OG_A.ligAide, 1).setValue(OG_AIDE);
  let liens = true;
  if (lignes.length) {
    const plage = sh.getRange(OG_A.lig1, OG_A.colLien, lignes.length, 1);
    try { plage.setRichTextValues(lignes.map(l => [SpreadsheetApp.newRichTextValue().setText(l.texte).setLinkUrl('#gid=' + l.gid).build()])); }
    catch (err) { liens = false; console.error('oggEcrireAccueil_, liens :', oggErreur_(err)); plage.setValues(lignes.map(l => [l.texte])); }
    sh.getRange(OG_A.lig1, OG_A.colQuoi, lignes.length, 1).setValues(lignes.map(l => [l.quoi]));
  }
  let suite = OG_A.lig1 + lignes.length + 1;
  if (tech.length) {
    sh.getRange(suite, 1).setValue(OG_TECH_TITRE);
    sh.getRange(suite + 1, 1, tech.length, 2).setValues(tech.map(x => [x.onglet, x.quoi]));
    try { sh.getRange(suite + 1, OG_A.colCase, tech.length, 1).insertCheckboxes(); }
    catch (err) { console.error('oggEcrireAccueil_, cases :', oggErreur_(err)); }
    suite += tech.length + 2;
  }
  sh.getRange(suite, 1).setValue(OG_PIED);
  if (liens) sh.getRange(OG_A.ligTitre, OG_A.colRef).setValue(ref);
  return liens ? 'écrit' : 'sans liens';
}
// Une case cochée dans la partie « onglets techniques » de l'ACCUEIL (une saisie : aucune fenêtre possible) : l'onglet est
// affiché et ouvert, la case est décochée. Il sera caché de nouveau au passage de nuit. Rend 'ouvert', 'refusé' ou ''.
function oggSurEdition_(ss, sh, plage) {
  if (plage.getNumRows() !== 1 || plage.getNumColumns() !== 1 || plage.getColumn() !== OG_A.colCase || plage.getRow() < OG_A.lig1) return '';
  const v = plage.getValue();
  if (!(v === true || String(v).toUpperCase() === 'TRUE')) return '';
  const nom = plTexte_(sh.getRange(plage.getRow(), 1).getValue());
  plage.setValue(false);
  const cible = ogConnus_().technique.indexOf(nom) > -1 ? ss.getSheetByName(nom) : null;
  if (!cible) return '';
  try { cible.showSheet(); cible.activate(); return 'ouvert'; }
  catch (err) { console.error('oggSurEdition_ :', oggErreur_(err)); return 'refusé'; }
}
// LE RANGEMENT. options.actif = le nom de l'onglet ouvert par celui qui lance la commande (il n'est pas masqué, et il reste
// ouvert) ; rien à donner depuis une minuterie. Rend { ok, deplaces, masques, colores, accueil, remarques }.
// Ne supprime rien, ne réaffiche rien. Relancé sans changement : aucune écriture.
function oggRanger_(ss, aujourdhui, options) {
  const o = options || {}, r = { ok: true, deplaces: 0, masques: 0, colores: 0, accueil: '', remarques: [] };
  let feuilles = ss.getSheets(), active = false;
  if (!feuilles.some(sh => !!plLundiDeNom_(sh.getName()))) { r.ok = false; r.remarques.push('aucune semaine dans ce classeur : rien n’est rangé'); return r; }
  // 1. L'onglet ACCUEIL, s'il manque
  if (!ss.getSheetByName(OG_ACCUEIL)) {
    try { oggCreerAccueil_(ss); r.accueil = 'créé'; active = true; feuilles = ss.getSheets(); }
    catch (err) { r.remarques.push('onglet ' + OG_ACCUEIL + ' pas créé (' + oggErreur_(err) + ')'); }
  } else if (!oggAccueilAMoi_(ss.getSheetByName(OG_ACCUEIL))) {
    r.remarques.push('un onglet ' + OG_ACCUEIL + ' existait déjà, avec autre chose dedans : il n’est pas touché (renomme-le pour avoir la page de liens)');
  }
  const etat = feuilles.map(sh => ({ nom: sh.getName(), cache: oggCache_(sh) })), plan = ogPlan_(etat, aujourdhui), parNom = {};
  feuilles.forEach(sh => { parNom[sh.getName()] = sh; });
  // 2. Les couleurs (seulement celles qui ne sont pas déjà bonnes)
  Object.keys(plan.couleurs).forEach(nom => {
    try { if (oggCouleur_(parNom[nom]) !== plan.couleurs[nom].toLowerCase()) { parNom[nom].setTabColor(plan.couleurs[nom]); r.colores++; } }
    catch (err) { r.remarques.push('couleur de « ' + nom + ' » pas posée (' + oggErreur_(err) + ')'); }
  });
  // 3. L'ordre, AVANT de masquer : les onglets affichés qui le restent, puis ceux qui vont être masqués (ils partent au fond).
  //    « moveActiveSheet(position) » : la place d'arrivée, la première est 1, tous les onglets comptés (documentation de
  //    Google : la position ne dépasse pas le nombre d'onglets). Les places sont calculées d'avance : au premier refus, on
  //    s'arrête de déplacer (rien n'est abîmé), et l'ordre est repris au rangement suivant.
  const cibles = plan.visibles.concat(plan.masquer);
  let panne = false;
  ogDeplacements_(etat.map(e => e.nom), cibles).forEach(d => {
    if (panne) return;
    try {
      parNom[d.nom].activate();
      active = true;
      ss.moveActiveSheet(d.position);
      r.deplaces++;
    } catch (err) { panne = true; r.remarques.push('« ' + d.nom + ' » pas déplacé (' + oggErreur_(err) + ') : l’ordre sera repris au prochain rangement'); }
  });
  // 4. Masquer (jamais l'onglet ouvert, jamais le dernier onglet affiché)
  let affiches = etat.filter(e => !e.cache).length;
  plan.masquer.forEach(nom => {
    if (o.actif && nom === o.actif) { r.remarques.push('« ' + nom + ' » reste affiché : c’est l’onglet ouvert (il sera caché au prochain rangement)'); return; }
    if (affiches <= 1) { r.remarques.push('« ' + nom + ' » reste affiché : c’est le dernier onglet visible'); return; }
    try { parNom[nom].hideSheet(); affiches--; r.masques++; }
    catch (err) { r.remarques.push('« ' + nom + ' » pas masqué (' + oggErreur_(err) + ')'); }
  });
  // 5. Celui qui a lancé la commande retrouve son onglet
  if (active && o.actif && parNom[o.actif]) { try { parNom[o.actif].activate(); } catch (err) {} }
  // 6. La page d'accueil
  try {
    const e = oggEcrireAccueil_(ss, plan, parNom);
    if (e && !r.accueil) r.accueil = 'mis à jour';
    if (e === 'sans liens') r.remarques.push('onglet ' + OG_ACCUEIL + ' : les liens n’ont pas pu être posés (les noms sont écrits)');
  } catch (err) { r.remarques.push('onglet ' + OG_ACCUEIL + ' pas mis à jour (' + oggErreur_(err) + ')'); }
  // 7. Contrôle : les onglets que le programme range sont-ils dans l'ordre voulu ? (un onglet masqué à la main n'est pas regardé)
  try {
    const obtenus = ss.getSheets().map(sh => sh.getName()).filter(n => cibles.indexOf(n) > -1);
    if (!panne && JSON.stringify(obtenus) !== JSON.stringify(cibles)) r.remarques.push('l’ordre voulu n’est pas obtenu en entier (rien n’est perdu : à reprendre à la main, ou au prochain rangement)');
  } catch (err) {}
  return r;
}
// Les onglets masqués : { technique: [noms], autres: [noms] (anciennes semaines, onglets masqués à la main) }
function oggCaches_(ss) {
  const k = ogConnus_(), c = { technique: [], autres: [] };
  ss.getSheets().forEach(sh => { if (oggCache_(sh)) (k.technique.indexOf(sh.getName()) > -1 ? c.technique : c.autres).push(sh.getName()); });
  return c;
}
// Réaffiche les onglets masqués : les techniques seulement, ou tous (tout = vrai). Rend { montres: [noms], pannes: [textes] }.
function oggAfficher_(ss, tout) {
  const k = ogConnus_(), r = { montres: [], pannes: [] };
  ss.getSheets().forEach(sh => {
    let nom = '';
    try {
      nom = sh.getName();
      if (!oggCache_(sh) || (!tout && k.technique.indexOf(nom) < 0)) return;
      sh.showSheet();
      r.montres.push(nom);
    } catch (err) { r.pannes.push('« ' + nom + ' » pas réaffiché (' + oggErreur_(err) + ')'); }
  });
  return r;
}

// ── Les deux commandes du menu (programme du planning seulement : elles passent par plgCommande_) ──
function menuRangerOnglets() {
  const titre = 'Ranger les onglets';
  return plgCommande_(titre, (ss, ui) => {
    const actif = ss.getActiveSheet();
    const r = oggRanger_(ss, plgAujourdhui_(), { actif: actif ? actif.getName() : '' });
    const lignes = [];
    if (!r.ok) lignes.push('Pas fait : ' + r.remarques.join(' ; ') + '.');
    else {
      lignes.push(r.deplaces || r.masques || r.colores || r.accueil ? 'Fait : ' + ogTexte_({ accueil: r.accueil, deplaces: r.deplaces, masques: r.masques, colores: r.colores }) + '.' : 'Tout était déjà rangé : rien n’a été changé.');
      r.remarques.forEach(x => lignes.push('⚠ ' + x + '.'));
      lignes.push('');
      lignes.push('Ordre : ' + OG_ACCUEIL + ', la semaine en cours, la semaine suivante, puis l’atelier et les commandes. Les anciennes semaines et les onglets techniques sont cachés : menu « Afficher les onglets cachés ».');
    }
    ui.alert(titre, lignes.join('\n'), ui.ButtonSet.OK);
    return r;
  });
}
function menuAfficherOngletsCaches() {
  const titre = 'Afficher les onglets cachés';
  return plgCommande_(titre, (ss, ui) => {
    const c = oggCaches_(ss);
    if (!c.technique.length && !c.autres.length) { ui.alert(titre, 'Aucun onglet n’est caché.', ui.ButtonSet.OK); return null; }
    let tout = !c.technique.length;
    if (c.technique.length && c.autres.length) {
      const rep = ui.alert(titre, 'OUI : seulement les onglets techniques (' + c.technique.join(', ') + ').\n\nNON : tous les onglets cachés, c’est-à-dire aussi les ' + c.autres.length + ' autre(s) (anciennes semaines…).', ui.ButtonSet.YES_NO_CANCEL);
      if (rep !== ui.Button.YES && rep !== ui.Button.NO) return null;
      tout = rep === ui.Button.NO;
    }
    const r = oggAfficher_(ss, tout);
    const lignes = [r.montres.length + ' onglet(s) réaffiché(s), tout à droite : ' + r.montres.join(', ') + '.'];
    r.pannes.forEach(x => lignes.push('⚠ ' + x + '.'));
    lignes.push('');
    lignes.push('Ils seront cachés de nouveau cette nuit, ou tout de suite par le menu « Ranger les onglets ».');
    ui.alert(titre, lignes.join('\n'), ui.ButtonSet.OK);
    return r;
  });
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
      else if (sorte === 'pose') {
        f = plCouleurVehicule_(a.lignes[i - 1][0], vehicules); b = c === 0 ? 'normal' : 'bold';   // le nom et les chantiers en gras
        // planning 1.3 : le jour où il change de véhicule, la case a la couleur de CE véhicule (gris s'il n'est à personne)
        const autre = c >= 2 ? ((a.duJour || [])[i - 1] || [])[c - 2] : '';
        if (autre) f = plCouleurJour_(autre, a.deLaSemaine, vehicules);
        // planning 1.35 : le véhicule de la semaine est le plateau : son nom en gras rouge
        if (c === 0 && plEstPlateau_(a.lignes[i - 1][0])) { t = PL_ROUGE; b = 'bold'; }
      }
      else if (sorte === 'atelier') b = 'bold';
      // planning 1.4 : le jour où le gars n'est pas là (la case ne contient que des absences) : gris foncé, texte blanc
      if ((sorte === 'pose' || sorte === 'atelier') && c >= 2 && ((a.absences || [])[i - 1] || [])[c - 2]) { f = PL_COULEUR_ABSENCE; t = PL_TEXTE_ABSENCE; }
      fond.push(f); texte.push(t); g.push(b);
    }
    fonds.push(fond); textes.push(texte); gras.push(g);
  }
  const tout = sh.getRange(1, 1, nbLignes, nbCol);
  tout.setBackgrounds(fonds).setFontColors(textes).setFontWeights(gras)
    .setFontFamily('Arial').setFontSize(m.taille).setVerticalAlignment('middle').setWrap(true)
    .setBorder(true, true, true, true, true, true, '#666666', null);
  // Chaque case d'un gars a SA taille de texte (planning 1.4 : la même pour toutes les cases normales ; plus petit seulement
  // dans une case qui ne tient pas) et son texte est centré ; la hauteur des lignes ne dépend pas de ce qui est écrit
  if (a.lignes.length) {
    sh.getRange(2, 1, a.lignes.length, nbCol).setFontSizes(m.tailles);
    sh.getRange(2, 3, a.lignes.length, 5).setHorizontalAlignment('center');
  }
  // Le titre (la semaine et ses dates) : centré sur toute la largeur de l'affiche
  sh.getRange(1, 1, 1, nbCol).merge().setHorizontalAlignment('center').setFontSize(Math.min(26, m.taille + 4)).setBorder(false, false, true, false, false, false);
  // 3. Les chantiers en gras, leur numéro plus petit et maigre (en dernier : un réglage de taille posé après l'effacerait)
  if (index && a.lignes.length) {
    const petit = (i, c) => Math.max(5, Math.round(m.tailles[i][c] * PL_AFFICHE.numero));   // le numéro : 70 % de la taille de SA case
    // planning 1.4 : le véhicule du jour, sur la dernière ligne de la case, petit et maigre, à la même taille partout
    const pied = (i, c) => (((a.pieds || [])[i] || [])[c] ? m.taillePied : 0);
    plEcrireRiches_(sh, 2, 3, a.lignes.map(l => l.slice(2)), a.lignes.map((l, i) => l.slice(2).map((t, c) => (a.sortes[i] === 'pose' || a.sortes[i] === 'atelier' ? plRunsAffiche_(t, index, petit(i, c + 2), pied(i, c)) : []))));
  }
  // 4. Les mesures : tout tient sur la feuille ; toutes les lignes des gars ont la même hauteur (deux lignes de texte)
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
    if (r.couleur) style = style.setForegroundColor(r.couleur);          // planning 1.35 : le plateau en rouge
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
// « 2027-S03 ? » dans « Livraison (ARC) » : une estimation du programme, pas un ARC. Un autre texte fini par « ? » (« voir avec
// Paul ? ») n'en est pas une : il n'est jamais remplacé (relecture du 09/12/2026).
const BT_ESTIMATION = /^\d{4}-S\d{2}\s*\?\s*$/;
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
  // (planning 1.31) la marque « sans:… » (« Rien à commander » a annulé cette saisie libre) est gardée telle quelle
  const sans = plTexte_(actuel).split('|').map(plTexte_).filter(m => m.indexOf('sans:') === 0);
  return [s.remplacee ? 'remplacee' : '', s.arc ? 'arc:' + s.arc : ''].concat(sans).filter(Boolean).join('|');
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
// 12 mois de HISTORIQUE et du journal ABSENCES. Il n'écrit JAMAIS dans le Sheet de l'appli.
//   - lot 17 : le lundi à 7 h, il envoie UN mail, le « point atelier » (Point.gs), à UNE seule adresse — celle du réglage
//     de RÉGLAGES ATELIER (case « adresses qui le reçoivent ») — et seulement si « Point atelier du lundi » vaut « oui » dans RÉGLAGES ATELIER. C'est le seul mail
//     de ce programme : aucun autre destinataire, aucune pièce jointe.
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
// Lot 17 — le point atelier : la propriété de l'adresse, l'heure (de Paris) à partir de laquelle il part le lundi, le nombre de
// jours de rattrapage (lundi, mardi, mercredi : au-delà, il attend le lundi suivant), et les essais par jour
const PUB_POINT = { heure: 7, jours: 3, essaisParJour: 3 };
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
    const sortie = {};
    try { r = pubListe_(ss, sortie); } catch (err) { r = '⚠ ' + pubMessage_(err); }      // l'échec est écrit dans la case d'état de la liste
    bilan.push('liste : ' + r);
    li.sh.getRange(PL_L.lig1, PL_L.colEtat).setValue(false);
    // (planning 1.20) les conducteurs ont changé : la grille de PRÉVISION ATELIER les montre tout de suite (colonne Cdt)
    if (sortie.conducteurs && sortie.conducteurs.change) pubMontrerConducteurs_(ss);
  }
  // Lot 16 C3 : la boîte des commandes (Boite.gs), éteinte tant que ses deux propriétés sont vides. Une panne de la boîte ne
  // touche pas à la publication : elle est seulement dite dans le bilan du passage.
  try { const b = typeof btgPassage_ === 'function' ? btgPassage_(ss, pubAujourdhui_(), pubMaintenant_()) : ''; if (b) bilan.push('boîte : ' + b); }
  catch (err) { console.error('Boîte des commandes :', pubMessage_(err)); bilan.push('boîte : ⚠ ' + pubMessage_(err)); }
  // Planning 1.9 : une série créée (ou annulée) par l'appli apparaît toute seule dans PRÉVISION ATELIER. Une panne ici ne touche
  // pas à la publication : elle est seulement dite dans le bilan du passage.
  try { const a = pubAtelier_(ss, etat); if (a) bilan.push('atelier : ' + a); }
  catch (err) { console.error('Atelier :', pubMessage_(err)); bilan.push('atelier : ⚠ ' + pubMessage_(err)); }
  pubGarderEtat_(etat);
  // Lot 17 : le point atelier du lundi. Une étape À PART, après que l'état des publications est gardé : elle ne peut ni
  // empêcher une publication, ni la faire oublier.
  const point = pubPoint_(ss, etat, false);
  if (point) bilan.push(point);
  return bilan.length ? bilan.join(' ; ') : 'rien à faire';
}

// PLANNING 1.9 — LE REGISTRE A-T-IL CHANGÉ SANS FRAPPE ? L'appli écrit dans SÉRIES (une série créée, annulée) sans que personne
// tape dans le Sheet : rien ne relançait le calcul avant la nuit. À chaque passage, pagAJour_ compare (deux lectures) les séries
// ouvertes du registre à ce que montre PRÉVISION ATELIER. Si la grille n'est pas à jour, le calcul des états et des commandes est
// relancé, et la grille redessinée. PLACEMENTS À VENIR est seulement LU (une saisie du planning peut y écrire au même instant).
// PLANNING 1.12 — LE DESSIN EST CONTRÔLÉ. Avant, la signature du registre était retenue AVANT le calcul : si la grille n'était
// pas redessinée (une ligne ajoutée au même instant, une panne), ce registre-là n'était plus jamais réessayé, sans un mot. Maintenant
// la comparaison est refaite APRÈS le dessin ; si la grille ne dit toujours pas le registre, le passage suivant réessaie —
// PUB_ATELIER_ESSAIS fois au plus pour un même registre (les déclencheurs d'un compte gratuit n'ont que 90 minutes par jour) —, et
// la raison est gardée : dans l'état (« verifierPublication » la montre) et dans la case I1 de PLACEMENTS À VENIR (« Vérifier
// l'atelier » la montre).
// Rend '' quand il n'y a rien à faire.
const PUB_ATELIER_ESSAIS = 3;
function pubAtelier_(ss, etat) {
  if (typeof pagAJour_ !== 'function') return '';
  const a = pagAJour_(ss);
  const reparee = () => { delete etat.atelier; delete etat.atelierEssais; if (etat.atelierPanne) { delete etat.atelierPanne; pubAtelierDire_(ss, ''); } };
  if (!a || a.ok) { reparee(); return ''; }
  const essais = etat.atelier === a.signature ? (etat.atelierEssais || 1) : 0;
  if (essais >= PUB_ATELIER_ESSAIS) return '';
  etat.atelier = a.signature; etat.atelierEssais = essais + 1;
  const aujourdhui = pubAujourdhui_(), r = srgCalculer_(ss, aujourdhui, { memoireLue: true });
  try { cdgCalculer_(ss, aujourdhui); } catch (err) { console.error('Atelier, commandes :', pubMessage_(err)); }
  if (!r) return 'pas installé';
  let b = null;
  try { SpreadsheetApp.flush(); b = pagAJour_(ss); } catch (err) { console.error('Atelier, contrôle :', pubMessage_(err)); }
  if (b && b.ok) { reparee(); return 'prévision redessinée' + (a.manquantes.length ? ' (' + a.manquantes.length + ' série(s) arrivée(s) : ' + a.manquantes.slice(0, 5).join(', ') + ')' : ''); }
  // (relecture du 12/12) SÉRIES a changé pendant le dessin (une série ajoutée par l'appli au même moment) : ce n'est pas une panne,
  // le passage suivant refait la grille sans compter d'essai
  if (b && b.signature && b.signature !== a.signature) { delete etat.atelier; delete etat.atelierEssais; return 'prévision redessinée ; ' + SR_ONGLETS.series + ' a changé pendant le dessin : le passage suivant la refait'; }
  const raison = r.pasDessine || (b && b.manquantes.length ? b.manquantes.length + ' série(s) toujours absente(s) après le dessin (' + b.manquantes.slice(0, 5).join(', ') + ')'
    : 'après le dessin, la grille ne dit toujours pas la même chose que ' + SR_ONGLETS.series);
  const panne = Utilities.formatDate(new Date(pubMaintenant_()), 'Europe/Paris', 'dd/MM HH:mm') + ' — ' + raison + ' (essai ' + (essais + 1) + ' sur ' + PUB_ATELIER_ESSAIS + ')';
  etat.atelierPanne = panne;
  pubAtelierDire_(ss, panne);
  if (!r.attend) console.error('Atelier, grille pas à jour :', panne);      // (la disposition d'avant : attendu juste après un collage, pas une panne)
  return '⚠ grille pas à jour : ' + raison;
}
function pubMontrerConducteurs_(ss) {
  try { if (typeof srgCalculer_ === 'function') { const r = srgCalculer_(ss, pubAujourdhui_(), { memoireLue: true }); return !(r && r.pasDessine); } return true; }
  catch (err) { console.error('Atelier, conducteurs :', pubMessage_(err)); return false; }
}
function pubAtelierDire_(ss, texte) {
  try {
    const sh = ss.getSheetByName(PA_ONGLETS.memoire);
    if (!sh) return;
    if (sh.getMaxColumns() < PA_M.colPanne) { if (!texte) return; sh.insertColumnsAfter(sh.getMaxColumns(), PA_M.colPanne - sh.getMaxColumns()); }
    sh.getRange(1, PA_M.colPanne).setNumberFormat('@').setValue(texte);
  } catch (err) { console.error('Atelier, panne à noter :', pubMessage_(err)); }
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
// LOT 17 — LE POINT ATELIER DU LUNDI (le seul mail de ce programme)
// ══════════════════════════════════════════════════════════
// Ceux qui le reçoivent : la case « adresses qui le reçoivent » de RÉGLAGES ATELIER (1 à 5 adresses, séparées par des virgules ;
// décision de Franck du 09/12/2026). Elles ne sont jamais écrites dans le journal ni dans le code. Une case vide : rien ne part.
function pubPointAdresses_(ss) { const d = pvgReglages_(ss).destinataires || { adresses: [], refusees: 0 }; return d; }
// Décide s'il faut envoyer le point, et l'envoie. Rend '' (rien à faire) ou un mot pour le bilan. Ne lève jamais d'erreur.
//   - il part le lundi à partir de 7 h (heure de Paris), au premier passage ; si le programme n'a pas tourné, il est rattrapé
//     jusqu'au mercredi ; UNE seule fois par semaine (etat.point.semaine) ;
//   - l'essai est noté et GARDÉ avant l'envoi, « parti » est gardé juste après : une panne au milieu ne le fait pas repartir
//     toutes les 10 minutes (3 essais par jour, au plus) ;
//   - force (la fonction envoyerPointAtelier, lancée à la main) : envoie tout de suite, sans regarder ni le jour, ni le réglage,
//     ni les essais ; l'objet commence par « [ESSAI] » et la semaine n'est pas marquée comme faite.
function pubPoint_(ss, etat, force) {
  const p = etat.point = etat.point || {};
  try {
    if (typeof ptgPoint_ !== 'function' || typeof pvgReglages_ !== 'function') return '';
    const aujourdhui = pubAujourdhui_(), lundi = plLundi_(aujourdhui), code = plNomOnglet_(lundi);
    if (!force) {
      if (p.semaine === code) return '';
      const rang = Math.round((plDate_(aujourdhui) - plDate_(lundi)) / 86400000);            // 0 = lundi
      const heure = Number(Utilities.formatDate(new Date(pubMaintenant_()), 'Europe/Paris', 'HH'));
      if (rang >= PUB_POINT.jours || (rang === 0 && heure < PUB_POINT.heure)) return '';
      if (p.essaisLe === aujourdhui && p.essais >= PUB_POINT.essaisParJour) return '';
      if (!pvgReglages_(ss).point) return '';
    }
    const adresses = pubPointAdresses_(ss).adresses;
    if (!adresses.length) {
      const dit = '⚠ pas envoyé : la case des adresses du point du lundi (onglet ' + SR_ONGLETS.reglages + ') est vide ou illisible';
      if (p.dernier !== dit) { p.dernier = dit; pubGarderEtat_(etat); }
      return 'point atelier : adresse absente';
    }
    const point = ptgPoint_(ss, aujourdhui);
    if (!point) return force ? 'point atelier : les séries d’atelier ne sont pas installées' : '';
    const notes = point.notes.slice();
    if (etat.nuit !== aujourdhui) notes.push('Attention : le passage de la nuit n’a pas tourné aujourd’hui (dernier : ' + (etat.nuit || 'jamais') + '). Les états des séries peuvent dater.');
    notes.push('Pour ne plus recevoir ce point : onglet RÉGLAGES ATELIER, « Point atelier du lundi » → non.');
    const m = ptTexte_(point, { lien: ss.getUrl(), notes: notes });
    if (!force) { p.essais = p.essaisLe === aujourdhui ? (p.essais || 0) + 1 : 1; p.essaisLe = aujourdhui; pubGarderEtat_(etat); }
    MailApp.sendEmail({ to: adresses.join(','), subject: (force ? '[ESSAI] ' : '') + m.objet, body: m.corps });
    if (!force) p.semaine = code;
    p.dernier = (force ? 'essai envoyé le ' : 'envoyé le ') + pubQuand_();
    pubGarderEtat_(etat);
    return 'point atelier : ' + (force ? 'essai envoyé' : 'envoyé');
  } catch (err) {
    console.error('Point atelier :', pubMessage_(err));
    try { p.dernier = '⚠ pas envoyé le ' + pubQuand_() + ' (' + pubMessage_(err) + ')'; pubGarderEtat_(etat); } catch (x) { /* l'état sera gardé au prochain passage */ }
    return 'point atelier : ⚠ ' + pubMessage_(err);
  }
}
// À lancer À LA MAIN dans l'éditeur : envoie le point tout de suite, à l'adresse du réglage (pour l'essayer sans attendre lundi).
function envoyerPointAtelier() {
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(30000)) return 'occupé';
  try {
    const id = pubProp_(PUB_PROP.planning);
    if (!id) return 'pas réglé';
    const r = pubPoint_(SpreadsheetApp.openById(id), pubEtat_(), true) || 'point atelier : pas disponible dans ce programme';
    Logger.log(r);
    return r;
  } finally { verrou.releaseLock(); }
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
  // Planning 1.31 : la nuit, les séries faites sont d'abord rangées sous les autres (le calcul qui suit remasque les lignes)
  etape('rangement des séries', () => { const x = typeof srgRanger_ === 'function' ? srgRanger_(ss) : null; return !x ? 'pas installées' : (x.pourquoi || x.rangees + ' ligne(s) déplacée(s)'); });
  etape('séries d’atelier', () => { const r = srgCalculer_(ss, aujourdhui, { masquer: true }); return r ? r.ecrites + ' cellule(s), ' + r.masquees + ' masquée(s)' + (r.remarques.length ? ', ' + r.remarques.length + ' remarque(s)' : '') : 'pas installées'; });
  // Lot 16 C : le suivi des commandes (alertes « en retard », « ARC manquant », « à envoyer » ; masquage des lignes anciennes)
  // Planning 1.9 : la nuit, les commandes reçues sont d'abord rangées sous les commandes en cours
  etape('rangement des commandes', () => { const x = cdgRanger_(ss); return !x ? 'pas installées' : (x.pourquoi || x.rangees + ' ligne(s) déplacée(s)'); });
  etape('commandes d’atelier', () => { const r = cdgCalculer_(ss, aujourdhui, { masquer: true }); return r ? r.ecrites + ' cellule(s), ' + r.masquees + ' masquée(s)' + (r.remarques.length ? ', ' + r.remarques.length + ' remarque(s)' : '') : 'pas installées'; });
  // Planning 1.3 : l'ordre des onglets, les onglets masqués (jamais supprimés), les couleurs, la page d'accueil
  etape('onglets', () => (typeof oggRanger_ === 'function' ? ogTexte_(oggRanger_(ss, aujourdhui)) : 'pas installé'));
  etat.nuit = aujourdhui;
  pubGarderEtat_(etat);
  return bilan.join(' ; ');
}

// SEULE fonction qui ouvre le Sheet de l'appli, et elle ne fait que LIRE (un test le vérifie) : les lignes d'un onglet, sans
// sa ligne de titres. facultatif : un onglet absent rend une liste vide au lieu d'une erreur.
// infos (facultatif) : reçoit { classeur, titres, affiches } — le nom du classeur lu, ses titres, et les valeurs telles qu'affichées
function pubLireAppli_(onglet, nbCol, facultatif, infos) {
  const id = pubProp_(PUB_PROP.appli);
  if (!id) throw new Error('réglage ' + PUB_PROP.appli + ' absent');
  const classeur = SpreadsheetApp.openById(id), sh = classeur.getSheetByName(onglet);
  if (!sh) { if (facultatif) return []; throw new Error('onglet ' + onglet + ' absent du Sheet de l’appli'); }
  const n = sh.getLastRow() - 1;
  if (infos) {
    infos.classeur = classeur.getName();
    infos.titres = sh.getRange(1, 1, 1, nbCol).getValues()[0].map(plTexte_);
    infos.affiches = n > 0 ? sh.getRange(2, 1, n, nbCol).getDisplayValues() : [];
  }
  return n > 0 ? sh.getRange(2, 1, n, nbCol).getValues() : [];
}
// La liste des chantiers : recopiée depuis l'onglet Chantiers du Sheet de l'appli.
// (planning 1.20) Le conducteur (4e colonne) : si la valeur lue est vide alors que la case affiche un nom, c'est l'affichage qui sert.
function pubLireChantiersAppli_(infos) {
  const i = infos || {}, lignes = pubLireAppli_('Chantiers', 6, false, i);
  return lignes.map((r, k) => { if (plTexte_(r[3])) return r; const x = r.slice(); const a = plTexte_((i.affiches[k] || [])[3]);
    x[3] = /^#|^(chargement|loading)/i.test(a) ? '' : a; return x; });
}
// (planning 1.20) LES CONDUCTEURS, colonne P de LISTES : une étape À PART, qui ne dépend plus de l'écriture de la liste. Chaque ligne de
// LISTES est retrouvée par le N° du chantier (à défaut son nom) ; ce qui est écrit est RELU. Rien n'est effacé si aucun conducteur
// n'est lu (anciens = { « N°|nom » : conducteur } d'avant la réécriture de la liste : chacun est remis en face de SON chantier). Rend { lus, ecrits, change, probleme } : « probleme » dit à Franck ce qui bloque (avant, une panne ici ne se voyait nulle part).
function pubCleLigne_(r) { return plCleNumero_(r[0]) + '|' + plNorm_(r[1]); }      // une ligne de LISTES : son N° et son nom
function pubConducteurs_(ss, lignesAppli, infos, anciens) {
  const li = ss.getSheetByName(PL_ONGLETS.listes), r = { lus: 0, ecrits: 0, change: false, probleme: '' };
  const ou = 'l’onglet Chantiers (4e colonne' + (infos && infos.titres && infos.titres[3] ? ' « ' + infos.titres[3].slice(0, 25) + ' »' : '') + ') du classeur « ' + ((infos && infos.classeur) || '?') + ' »';
  // (planning 1.21) le N° vient de sa colonne, à défaut du début du nom (« 901-… ») : sa colonne vide écartait tous les chantiers.
  // Un chantier « Terminé » ne donne pas son conducteur à un autre.
  const tous = (lignesAppli || []).map(l => { const d = plDecoupeChantier_(l[0], l[4]); return { cle: plCleNumero_(d.numero), nom: d.nom, cdt: plTexte_(l[3]), termine: plTexte_(l[2]) === 'Terminé' }; }).filter(x => x.nom);
  const actifs = tous.filter(x => !x.termine);
  r.lus = actifs.filter(x => x.cdt).length;
  // Le conducteur d'une ligne de LISTES : par le N° ; deux chantiers du même N° : le nom tranche (sauf s'ils ont le même conducteur) ;
  // dans le doute, aucun. N° inconnu de l'appli : par le nom exact.
  const trouver = (numero, nom) => {
    const k = plCleNumero_(numero), net = plDecoupeChantier_(nom, numero).nom, memes = k ? actifs.filter(x => x.cle === k) : [];
    const proches = k ? tous.filter(x => x.cle === k && plMemeNom_(x.nom, net)) : [];
    if (proches.length && proches.every(x => x.termine)) return '';      // cette ligne est le chantier « Terminé », pas son voisin de N°
    if (memes.length === 1) return memes[0].cdt;
    if (memes.length) {
      const exacts = memes.filter(x => plNorm_(x.nom) === plNorm_(net)), l = exacts.length ? exacts : memes.filter(x => plMemeNom_(x.nom, net)), q = l.length ? l : memes;
      return q.every(x => x.cdt === q[0].cdt) ? q[0].cdt : '';
    }
    const n = actifs.filter(x => x.cdt && plNorm_(x.nom) === plNorm_(net));
    return n.length && n.every(x => x.cdt === n[0].cdt) ? n[0].cdt : '';
  };
  if (!r.lus) r.probleme = 'aucun conducteur lu dans ' + ou;
  if (!r.lus && !anciens) return r;
  try {
    const n = Math.min(PL_L.max, Math.max(0, li.getLastRow() - PL_L.lig1 + 1)), P = PL_L.colConducteur;
    if (!n) { r.probleme = r.probleme || 'LISTES n’a aucun chantier'; return r; }
    if (li.getMaxColumns() < P) li.insertColumnsAfter(li.getMaxColumns(), P - li.getMaxColumns());
    const chantiers = li.getRange(PL_L.lig1, PL_L.colNumero, n, 2).getValues(), avant = li.getRange(PL_L.lig1, P, n, 1).getValues();
    // rien trouvé dans l'appli : le conducteur déjà écrit en face de CE chantier reste (jamais effacé)
    let trouves = 0;
    const voulus = chantiers.map((c, i) => {
      const t = r.lus ? trouver(c[0], c[1]) : '';
      if (t) { trouves++; return t; }
      return plTexte_(c[0]) || plTexte_(c[1]) ? (anciens ? anciens[pubCleLigne_(c)] || '' : plTexte_(avant[i][0])) : '';
    });
    r.ecrits = voulus.filter(Boolean).length;
    if (!r.ecrits && !r.lus) return r;
    if (r.lus && !trouves) r.probleme = r.lus + ' conducteur(s) lu(s) dans ' + ou + ', mais aucun ne correspond à un chantier de LISTES (N° ou nom)';
    if (!r.ecrits) return r;
    r.change = voulus.some((v, i) => v !== plTexte_(avant[i][0]));
    li.getRange(1, P).setValue('Conducteur (écrit par le programme)');
    if (r.change) {
      li.getRange(PL_L.lig1, P, n, 1).setValues(voulus.map(v => [v]));
      SpreadsheetApp.flush();
      const relus = li.getRange(PL_L.lig1, P, n, 1).getValues().filter((x, i) => voulus[i] && plTexte_(x[0]) === voulus[i]).length;
      if (relus !== r.ecrits) r.probleme = 'colonne P de LISTES : ' + relus + ' conducteur(s) relu(s) sur ' + r.ecrits + ' écrit(s)';
    }
  } catch (err) { r.change = false; r.probleme = 'colonne P de LISTES pas écrite : ' + pubMessage_(err); }
  return r;
}
// Ce que la case N1 de LISTES dit en plus : ce qui est sorti, et ce qui demande un regard
function pubBilan_(b) {
  const bref = t => t.slice(0, 8).join(', ') + (t.length > 8 ? '… (' + t.length + ')' : '');
  return [['sortis (« Terminé » dans l’appli)', b.partis], ['gardés, mais absents de l’appli', b.inconnus], ['⚠ N° en double dans l’appli, pas ajoutés', b.doubles], ['⚠ déjà dans LISTES sans leur N° (colonne A à corriger)', b.sansLien], ['⚠ chantiers de l’appli sans N° lisible, pas ajoutés', b.illisibles]]
    .map(x => (x[1] && x[1].length ? ' ; ' + x[0] + ' : ' + bref(x[1]) : '')).join('');
}
function pubListe_(ss, sortie) {
  const li = ss.getSheetByName(PL_ONGLETS.listes);
  if (!li) throw new Error('onglet ' + PL_ONGLETS.listes + ' absent du planning');
  const dire = t => { li.getRange(1, PL_L.colEtat).setValue(t); };
  const infos = {}, bilan = {};
  let lus = null, cdtAvant = null;
  // les conducteurs, même si l'écriture de la liste a échoué ; une panne ici ne touche pas la liste, mais elle est DITE (case N1)
  const conducteurs = () => {
    if (!lus) return '';
    const c = pubConducteurs_(ss, lus, infos, cdtAvant || undefined);
    if (sortie) sortie.conducteurs = c;
    if (c.probleme) console.error('liste des chantiers, conducteurs :', c.probleme);
    return c.probleme ? ' ; ⚠ conducteurs : ' + c.probleme : '';
  };
  try {
    const n = Math.min(PL_L.max, Math.max(0, li.getLastRow() - PL_L.lig1 + 1));
    const anciens = (n ? li.getRange(PL_L.lig1, PL_L.colNumero, n, 3).getValues() : []).map(r => ({ numero: r[0], nom: r[1], court: r[2] })).filter(a => plTexte_(a.numero) || plTexte_(a.nom));
    // l'ancien couple chantier → conducteur, relevé AVANT de réécrire la liste (un chantier ajouté décale toutes les lignes)
    if (n && li.getMaxColumns() >= PL_L.colConducteur) {
      const p = li.getRange(PL_L.lig1, PL_L.colConducteur, n, 1).getValues();
      cdtAvant = {};
      li.getRange(PL_L.lig1, PL_L.colNumero, n, 2).getValues().forEach((x, i) => { const k = pubCleLigne_(x), c = plTexte_(p[i][0]); if (c && !cdtAvant[k]) cdtAvant[k] = c; });
    }
    const liste = plListeChantiers_((lus = pubLireChantiersAppli_(infos)), anciens, bilan).slice(0, PL_L.max);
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
    const suite = conducteurs();
    dire('à jour du ' + pubQuand_() + ' (' + liste.length + ' chantiers)' + pubBilan_(bilan) + suite);
    return liste.length + ' chantiers';
  } catch (err) {
    const suite = conducteurs();
    dire('⚠ pas mise à jour le ' + pubQuand_() + ' (' + pubMessage_(err) + ') : l’ancienne liste est gardée' + suite);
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
// Google laisse maintenant cocher les droits UN PAR UN sur son écran d'autorisation (« granular OAuth consent », 2025) : s'il en
// manque un, le programme tourne quand même et n'échoue qu'à la ligne qui en a besoin (« Vous n'êtes pas autorisé à appeler… »),
// sans rien redemander. Lancée À LA MAIN dans l'éditeur, cette fonction fait revenir l'écran quand un droit manque (l'exécution
// s'arrête là : c'est voulu, il n'y a donc PAS de try/catch autour) ; quand tout est donné, elle ne fait rien.
// Elle n'agit que sur le projet où elle est lancée. Ne jamais l'appeler depuis un réveil ou depuis l'appli (personne pour répondre).
function redemanderAutorisations() {
  if (typeof ScriptApp.requireAllScopes !== 'function' || !ScriptApp.AuthMode) return 'Autorisations Google : ce Google ne sait pas les contrôler (rien n’est redemandé)';
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  return 'Autorisations Google : toutes données';
}
// Vérifie les réglages et dit ce qui manque. N'écrit que dans le planning : les conducteurs (LISTES, colonne P ; planning 1.20) et UNE
// case technique, la version de ce programme
// (planning 1.6 : le programme du planning sait ainsi, sans attendre la nuit, que les deux programmes ont été recollés).
function verifierPublication() {
  const droits = redemanderAutorisations();   // d'abord : un droit manquant (envoyer des mails…) fait revenir l'écran de Google
  const lignes = [PL_VERSION + ' — programme de publication', '✅ ' + droits];
  const voir = (nom, f) => { try { const r = String(f()); lignes.push(r.indexOf('⚠⚠ ') === 0 ? '❌ ' + nom + ' : ' + r.slice(3) : '✅ ' + nom + ' : ' + r); } catch (err) { lignes.push('❌ ' + nom + ' : ' + pubMessage_(err)); } };
  voir('Planning (' + PUB_PROP.planning + ')', () => { const ss = SpreadsheetApp.openById(pubProp_(PUB_PROP.planning)); return '« ' + ss.getName() + ' », ' + pubOngletsSemaine_(ss).length + ' semaine(s)'; });
  voir('Version signée dans le planning', () => (pagSigner_(SpreadsheetApp.openById(pubProp_(PUB_PROP.planning)), pubAujourdhui_()) ? '« ' + PL_VERSION + ' »'
    : 'pas encore possible : l’onglet ' + PA_ONGLETS.memoire + ' n’existe pas. Dans le planning, menu « Vérifier l’atelier », puis relance ce contrôle'));
  voir('Sheet de l’appli (' + PUB_PROP.appli + '), lu seulement', () => { const i = {}; return pubLireChantiersAppli_(i).length + ' ligne(s) dans l’onglet Chantiers du classeur « ' + i.classeur + ' »'; });
  // (planning 1.21) le N° sert aussi au SERVEUR : sans lui, la semaine publiée n'ajoute aucun chantier à « Mes chantiers » des gars
  try {
    const b = {}, li = SpreadsheetApp.openById(pubProp_(PUB_PROP.planning)).getSheetByName(PL_ONGLETS.listes), n = li ? Math.min(PL_L.max, Math.max(0, li.getLastRow() - PL_L.lig1 + 1)) : 0;
    plListeChantiers_(pubLireChantiersAppli_(), (n ? li.getRange(PL_L.lig1, PL_L.colNumero, n, 3).getValues() : []).map(r => ({ numero: r[0], nom: r[1], court: r[2] })), b);
    if (b.sansNumero) lignes.push('⚠ N° des chantiers : la colonne E de l’onglet Chantiers est vide sur ' + b.sansNumero + ' chantier(s). Le planning lit le N° au début du nom, mais l’appli, elle, a besoin de la colonne E.');
    if (b.illisibles.length) lignes.push('⚠ Chantiers de l’appli sans N° lisible (ni colonne E, ni « 901-NOM ») : ' + b.illisibles.slice(0, 10).join(', ') + (b.illisibles.length > 10 ? '… (' + b.illisibles.length + ')' : ''));
    if (b.doubles.length) lignes.push('⚠ N° en double dans l’onglet Chantiers, absents de LISTES : ' + b.doubles.slice(0, 8).join(', '));
    if (b.sansLien.length) lignes.push('⚠ Chantiers déjà dans LISTES, mais sans leur N° (écris-le en colonne A) : ' + b.sansLien.slice(0, 10).join(', '));
    if (b.differents.length) lignes.push('• Même N°, noms différents (LISTES n’est pas changé ; à regarder) : ' + b.differents.slice(0, 10).join(' ; ') + (b.differents.length > 10 ? '… (' + b.differents.length + ')' : ''));
  } catch (err) { /* déjà dit plus haut : Sheet de l'appli */ }
  // (planning 1.20) les conducteurs : recopiés ICI aussi, avec le compte de ce qui est lu et écrit, ou la raison exacte
  // (sous le verrou du passage des 10 minutes : jamais deux calculs en même temps)
  voir('Conducteurs (LISTES, colonne P)', () => {
    const verrou = LockService.getScriptLock();
    if (!verrou.tryLock(20000)) throw new Error('un passage du programme est en cours : relance ce contrôle dans une minute');
    let c = null, montre = true;
    try {
      const ss = SpreadsheetApp.openById(pubProp_(PUB_PROP.planning)), i = {};
      c = pubConducteurs_(ss, pubLireChantiersAppli_(i), i);
      if (c.change) montre = pubMontrerConducteurs_(ss);
    } finally { verrou.releaseLock(); }
    if (c.probleme) return '⚠⚠ ' + c.probleme;      // en entier (un message d'erreur est coupé à 140 caractères)
    return c.lus + ' lu(s) dans Chantiers, ' + c.ecrits + ' chantier(s) de LISTES avec un conducteur' + (c.change ? ' (colonne P remplie à l’instant' + (montre ? ')' : ' ; dans le planning, lance « Vérifier l’atelier » pour les voir dans la grille)') : ' (déjà à jour)');
  });
  voir('Dossier « Planning » de l’appli (' + PUB_PROP.dossier + ')', () => '« ' + DriveApp.getFolderById(pubProp_(PUB_PROP.dossier)).getName() + ' »');
  const sauv = pubProp_(PUB_PROP.sauvegarde);
  if (!sauv) lignes.push('• Copie de sauvegarde (' + PUB_PROP.sauvegarde + ') : pas réglée (facultatif)');
  else if (sauv === pubProp_(PUB_PROP.dossier)) lignes.push('❌ Copie de sauvegarde : c’est le même dossier que « Planning » (les copies seraient montrées aux gars) : elle n’est pas faite');
  else voir('Copie de sauvegarde (' + PUB_PROP.sauvegarde + ')', () => '« ' + DriveApp.getFolderById(sauv).getName() + ' »');
  try { if (typeof btgVerifier_ === 'function') lignes.push(btgVerifier_(() => SpreadsheetApp.openById(pubProp_(PUB_PROP.planning)))); } catch (err) { lignes.push('❌ Boîte des commandes : ' + pubMessage_(err)); }
  const poses = ScriptApp.getProjectTriggers().map(t => t.getHandlerFunction());
  ['passagePublication', 'passageDeNuit'].forEach(f => lignes.push((poses.indexOf(f) > -1 ? '✅' : '❌') + ' Minuterie ' + f + (poses.indexOf(f) > -1 ? ' : posée' : ' : absente (lance installerPublication)')));
  // Lot 17 : le point atelier du lundi (l'adresse n'est jamais affichée)
  if (typeof ptgPoint_ === 'function') voir('Point atelier du lundi', () => {
    const regl = pvgReglages_(SpreadsheetApp.openById(pubProp_(PUB_PROP.planning))), allume = regl.point, d = regl.destinataires || { adresses: [], refusees: 0 }, p = pubEtat_().point || {};
    return (allume ? 'allumé' : 'éteint (onglet RÉGLAGES ATELIER)') + ' ; adresses (onglet RÉGLAGES ATELIER) : ' + (d.adresses.length ? d.adresses.length + ' réglée(s)' : 'AUCUNE lisible : rien ne partira')
      + (d.refusees ? ', ' + d.refusees + ' illisible(s) ou en trop (' + PV_DESTINATAIRES_MAX + ' au plus)' : '')
      + ' ; dernier : ' + (p.dernier || 'jamais envoyé') + ' ; mails encore possibles aujourd’hui : ' + MailApp.getRemainingDailyQuota();
  });
  // (planning 1.12) la grille de PRÉVISION ATELIER dit-elle toutes les séries de SÉRIES ? et la dernière panne du dessin
  if (typeof pagAJour_ === 'function') voir('Grille de la prévision d’atelier', () => {
    const a = pagAJour_(SpreadsheetApp.openById(pubProp_(PUB_PROP.planning))), p = pubEtat_().atelierPanne;
    return (!a ? 'pas installée' : (a.ok ? 'à jour avec ' + SR_ONGLETS.series : 'PAS à jour' + (a.manquantes.length ? ' : ' + a.manquantes.length + ' série(s) absente(s) (' + a.manquantes.slice(0, 8).join(', ') + ')' : '')
      + ' — le prochain passage la refait')) + (p ? ' ; dernière panne : ' + p : '');
  });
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

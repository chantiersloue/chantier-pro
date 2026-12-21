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

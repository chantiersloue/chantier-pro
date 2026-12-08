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
const PL_VERSION = 'Planning Loué 1.1';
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
// Le texte court d'une case de la pose : « 901 Tilleuls » ; plusieurs chantiers : « 901 Tilleuls / 903 Lilas »
function plTexteAffiche_(valeur, index) {
  return plLireCase_(valeur, index).morceaux.map(m => plPartDevant_(m.quarts, m.texte, index) + plCourt_(m.texte, index)).join(PL_SEPARATEUR_AFFICHE);
}
// Le texte court d'une case de l'atelier : « Huisseries 405 Upad / Préparation 406 Lilas »
function plTexteAfficheAtelier_(valeur, index) {
  const court = l => { const p = plPart_(l); return plPartDevant_(p.quarts, p.texte, index) + plCourt_(p.texte, index); };
  return plBlocsAtelier_(valeur, index).map(b => [b.tache ? court(b.tache) : '', b.chantier ? court(b.chantier) : ''].filter(Boolean).join(' ')).join(PL_SEPARATEUR_AFFICHE);
}
// Marque courte d'un véhicule : « Plateau 2 » → « Pla. » (4 lettres au plus)
function plMarqueVehicule_(v) { const t = plTexte_(v); return t.length <= 4 ? t : t.slice(0, 3) + '.'; }
// Le tableau de l'affiche : { titre, lignes: [[véhicule, nom, lundi…vendredi]], sortes: ['entete'|'section'|'pose'|'atelier'],
//   plusLong: longueur du plus long texte d'une case }. La couleur d'une ligne de pose est celle du véhicule de la semaine
//   (première colonne) ; un jour où le gars change de véhicule est marqué « [Pla.] » dans sa case.
function plAffiche_(s, index) {
  const lignes = [plEntetes_(s.lundi)], sortes = ['entete'];
  let plusLong = 0;
  const pousser = (l, sorte) => { lignes.push(l); sortes.push(sorte); l.slice(2).forEach(t => { plusLong = Math.max(plusLong, String(t).length); }); };
  if (s.pose.length) pousser(['POSE', '', '', '', '', '', ''], 'section');
  s.pose.forEach(g => {
    const duJour = g.vehiculesJour.map(v => plTexte_(v) || g.vehicule);
    pousser([g.vehicule, g.nom].concat(g.jours.map((j, i) => {
      const t = plTexteAffiche_(j, index);
      return t && plNorm_(duJour[i]) !== plNorm_(g.vehicule) ? t + ' [' + plMarqueVehicule_(duJour[i]) + ']' : t;
    })), 'pose');
  });
  if (s.atelier.length) pousser(['ATELIER', '', '', '', '', '', ''], 'section');
  s.atelier.forEach(g => pousser(['', g.nom].concat(g.jours.map(j => plTexteAfficheAtelier_(j, index))), 'atelier'));
  return { titre: 'PLANNING LOUÉ — ' + plTitre_(s.lundi), lignes: lignes, sortes: sortes, plusLong: plusLong };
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
// ── La fenêtre de « Affiche A3 » : les remarques de la vérification, et le bouton qui ouvre le PDF ──
function plHtml_(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
// Sans remarque, le PDF s'ouvre tout seul (si le navigateur le permet) et la fenêtre se ferme ; sinon le bouton reste là.
// Avec des remarques, rien ne s'ouvre tout seul : elles sont à lire d'abord.
function plFenetreAffiche_(nom, adresse, remarques) {
  const r = remarques || [];
  const liste = r.slice(0, 25).map(x => '<li>' + plHtml_(x) + '</li>').join('');
  const haut = r.length
    ? '<p><b>Semaine ' + plHtml_(nom) + ' vérifiée. À regarder avant d’imprimer :</b></p><ul>' + liste + '</ul>' + (r.length > 25 ? '<p>… et ' + (r.length - 25) + ' autre(s).</p>' : '')
    : '<p><b>Semaine ' + plHtml_(nom) + ' vérifiée : rien à signaler.</b></p>';
  const bouton = '<p><a href="' + plHtml_(adresse) + '" target="_blank" onclick="setTimeout(function(){google.script.host.close();},800)" '
    + 'style="display:inline-block;padding:12px 22px;background:#1A4A8A;color:#FFFFFF;font-weight:bold;text-decoration:none;border-radius:6px">Ouvrir le PDF A3</a></p>';
  const bas = '<p style="color:#666666;font-size:12px">L’affiche est dans l’onglet « ' + plHtml_(PL_ONGLETS.affiche) + ' ». Si le PDF ne s’ouvre pas : Fichier → Imprimer → « Feuille active », papier A3, paysage, « Ajuster à la page ».</p>';
  const seul = r.length ? '' : '<script>try{var w=window.open(' + JSON.stringify(String(adresse)).replace(/</g, '\\u003c') + ',"_blank");if(w){google.script.host.close();}}catch(e){}</script>';
  return '<div style="font-family:Arial,sans-serif;font-size:14px">' + haut + bouton + bas + '</div>' + seul;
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

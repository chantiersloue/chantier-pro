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

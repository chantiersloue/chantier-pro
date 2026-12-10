// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — lot 20 : L'ONGLET « PRÉVISION ATELIER » (demande de Franck du 09/12/2026, planning 1.6)
//
// UN SEUL ONGLET pour piloter l'atelier, à la place des trois zones qui étaient à droite des semaines :
//   - une ligne par série à faire (à planifier, planifiée, en cours), triée par délai ;
//   - une colonne par jour ouvré des 16 prochaines semaines ; dans la case d'un jour, l'initiale du ou des gars qui font la série ;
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
// le versement, la reprise) est dans PrevisionSaisie.gs, qui n'est que dans le programme du planning.
// Aucun nom réel, aucun temps dans ce fichier : le dépôt est public. Plan : docs/prevision-atelier-plan.md.
// ═══════════════════════════════════════════════════════════════════════════════
const PA_VERSION = 'Prévision atelier 1.0';
const PA_ONGLETS = { prevision: 'PRÉVISION ATELIER', memoire: 'PLACEMENTS À VENIR' };
const PA_SEMAINES = 16;                  // nombre de semaines dessinées, à partir de la semaine en cours
const PA_MAX = { cases: 400, ecritures: 60, series: 300, memoire: 3000, morceaux: 60 };   // ecritures : cases de semaines déjà créées écrites par UNE saisie (30 s au plus)
// La grille. Lignes 1 à 4 : titre, semaines, dates, jours. Puis la charge (une ligne par gars, le total, le reste à placer),
// la ligne des titres, et une ligne par série. B2 = le lundi de la première semaine ; C2 = l'empreinte des couleurs.
const PA_G = { ligTitre: 1, ligSemaines: 2, ligDates: 3, ligJours: 4, ligCharge: 5, colCdt: 1, colChantier: 2, colType: 3, colDelai: 4, colQte: 5, colNumero: 6,
  colGars: 7, colHeures: 8, colJours: 9, colReste: 10, colAlerte: 11, nbGauche: 11, colJour1: 12, colLundi: 2, colEmpreinte: 3 };
// (planning 1.9) « ✎ » : les deux colonnes qui se tapent ICI (délai, heures) ; elles sont sur fond blanc, les autres sont grisées
const PA_TITRES = ['Cdt', 'Chantier', 'Désignation', 'Délai ✎', 'Qté', 'N°', 'Gars', 'Heures ✎', 'Jours', 'Reste (j)', 'Alerte'];
const PA_MODIFIABLES = [4, 8];
const PA_LARGEURS = [60, 150, 230, 42, 38, 54, 46, 48, 42, 52, 120];
const PA_LARGEUR_DESIGNATION_AVANT = 90, PA_PRECISION_MAX = 80;      // la largeur posée par le planning 1.6 ; la précision montrée
const PA_LARGEUR_JOUR = 26;
// PLACEMENTS À VENIR : une ligne = une série, un jour, un gars. Trois cases techniques en ligne 1 : F1 = la version du programme
// de publication (écrite chaque nuit) ; G1 = le jour où le programme du planning a vu pour la première fois F1 sans cette version ;
// H1 = depuis quand des cases de la grille sont « en attente » (heure en millisecondes ; « 1 » = grille à redessiner en entier).
const PA_M = { colNumero: 1, colJour: 2, colGars: 3, colProbleme: 4, nbCol: 4, colVersion: 6, colVu: 7, colAttente: 8 };
const PA_ATTENTE_MS = 60000;             // une case restée « en attente » plus d'une minute est remise à ce que disent les semaines
const PA_M_TITRES = ['N° de série', 'Jour (AAAA-MM-JJ)', 'Gars (comme dans la semaine)', 'Problème (écrit par le programme)'];
const PA_COULEURS = ['#BDD7EE', '#C6E0B4', '#F8CBAD', '#FFE699', '#D9C3E8', '#B4E5E0', '#F4B6C2', '#D6D6A8'];   // une couleur par gars
const PA_FOND = { ferie: '#E0E0E0', delai: '#FFF2CC', enCours: '#1F4E79', blanc: '#FFFFFF', inconnu: '#DDDDDD', programme: '#F3F3F3' };
const PA_TEXTE = { noir: '#000000', blanc: '#FFFFFF', gris: '#888888' };
const PA_LETTRES = ['L', 'M', 'M', 'J', 'V'];
const PA_ALERTES = { delai: 'après délai', materiel: 'matériel', sansHeures: 'sans heures', retard: 'délai passé', nonVerse: 'non versé', sansDelai: 'sans délai' };
const PA_ETATS_OUVERTS = ['à planifier', 'planifiée', 'en cours'];
const PA_TITRE = 'PRÉVISION ATELIER — tape l’initiale d’un gars dans la case d’un jour (« B+T » pour deux) ; efface pour retirer. Le délai et les heures (✎) se changent ici.';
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
// La part de journée, écrite après l'initiale quand le gars partage sa journée (« T½ ») ; '' pour une journée entière
function paFraction_(part) {
  if (!(part < 0.99)) return '';
  const proches = [[0.5, '½'], [1 / 3, '⅓'], [0.25, '¼'], [0.75, '¾'], [2 / 3, '⅔']].filter(x => Math.abs(part - x[0]) < 0.02)[0];
  return proches ? proches[1] : '~';
}
// Où sont placées les séries, avec la part de journée de chaque case (la même que celle de la charge, pvCase_) :
// semaines = [{ lundi, atelier: [{ nom, jours[5] }] }] → { 'B0012': [{ jour, nom, part }] }, triés par jour
function paPlacements_(semaines, registre) {
  const p = {};
  (semaines || []).forEach(s => (s.atelier || []).forEach(g => (g.jours || []).forEach((valeur, i) => {
    const c = pvCase_(valeur, registre), n = c.series.length + (c.autre ? 1 : 0);
    const part = n && c.absence < 1 ? (1 - c.absence) / n : 0;
    c.series.forEach(num => { (p[num] = p[num] || []).push({ jour: plDecaler_(s.lundi, i), nom: plTexte_(g.nom), part: pvCentieme_(part) }); });
  })));
  Object.keys(p).forEach(k => p[k].sort((a, b) => (a.jour < b.jour ? -1 : a.jour > b.jour ? 1 : plNorm_(a.nom).localeCompare(plNorm_(b.nom)))));
  return p;
}
// Les lignes de PLACEMENTS À VENIR, triées et contrôlées. lignes = [[numéro, jour, gars, problème]] ; ouvertes = { 'B0012': true } ;
// lundiCourant = le lundi de la semaine en cours. Rend { entrees: [{ numero, jour, nom, probleme }], illisibles: [ligne brute],
// retirees: [texte] }. Une ligne illisible est GARDÉE telle quelle (jamais utilisée) ; une ligne d'une série fermée ou d'une
// semaine passée est retirée, et c'est dit.
function paMemoire_(lignes, ouvertes, lundiCourant) {
  const entrees = [], illisibles = [], retirees = [], vus = {};
  (lignes || []).forEach(r => {
    const brut = [0, 1, 2, 3].map(k => plTexte_(r[k]));
    if (!brut[0] && !brut[1] && !brut[2]) return;
    const lu = srLireNumero_(brut[0]), jour = srIso_(r[1]) || brut[1], nom = brut[2];
    if (!lu || lu.reste || !plEstIso_(jour) || psJourSemaine_(jour) > 4 || !nom) { illisibles.push([brut[0], brut[1], brut[2], 'ligne illisible : jamais utilisée']); return; }
    const cle = lu.numero + '|' + jour + '|' + plNorm_(nom);
    if (vus[cle]) return;
    vus[cle] = true;
    if (!ouvertes || !ouvertes[lu.numero]) { retirees.push(lu.numero + ', ' + nom + ', ' + psJour_(jour) + ' : la série est faite, annulée ou inconnue'); return; }
    if (lundiCourant && plLundi_(jour) < lundiCourant) { retirees.push(lu.numero + ', ' + nom + ', ' + psJour_(jour) + ' : la semaine est passée sans avoir été créée'); return; }
    entrees.push({ numero: lu.numero, jour: jour, nom: nom, probleme: brut[3] });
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
    const noms = (o.gars || []).slice();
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
// AJOUTER une série dans une case d'atelier. tache = le titre du bloc (« Huisseries ») ou '' ; ligneSerie = « B0012 Huiss. 901 ».
// Mêmes règles que « Placer une série » : la case vide reçoit le bloc ; une case qui ne contient que le titre resté seul reçoit la
// série dessous ; après une demi-absence, le bloc est écrit dessous ; sinon AU-DESSUS (ce qui y était ne devient pas son titre).
// Une case qui contient déjà la série n'est pas touchée.
function paAjouter_(avant, tache, ligneSerie, numero, registre) {
  const lignes = plMorceaux_(avant);
  if (lignes.some(l => { const lu = srLireNumero_(l); return !!lu && lu.numero === numero; })) return lignes.join('\n');
  const bloc = tache ? [tache, ligneSerie] : [ligneSerie];
  if (!lignes.length) return bloc.join('\n');
  if (tache && lignes.length === 1 && plNorm_(lignes[0]) === plNorm_(tache)) return bloc.join('\n');
  const c = pvCase_(avant, registre);
  return (c.series.length || c.autre ? bloc.concat(lignes) : lignes.concat(bloc)).join('\n');
}
// RETIRER une série d'une case d'atelier : ses lignes, et son titre (la ligne juste au-dessus) si c'est bien la tâche de la
// série et qu'il ne sert plus à une autre série. Tout le reste de la case est gardé tel quel.
function paRetirer_(avant, tache, numero, registre) {
  const lignes = plMorceaux_(avant);
  const estElle = l => { const lu = srLireNumero_(l); return !!lu && lu.numero === numero; };
  const garder = lignes.map(() => true);
  lignes.forEach((l, i) => {
    if (!estElle(l)) return;
    garder[i] = false;
    if (tache && i > 0 && plNorm_(lignes[i - 1]) === plNorm_(tache)) {
      const suivante = lignes[i + 1];
      if (suivante === undefined || estElle(suivante) || !srSerieDe_(suivante, registre)) garder[i - 1] = false;
    }
  });
  return lignes.filter((l, i) => garder[i]).join('\n');
}
// « Désignation » et « Délai » tels que la grille les montre (les mêmes textes servent à savoir si la grille est à jour)
function paDesignation_(type, precision) { return plTexte_(type) + (plTexte_(precision) ? ' — ' + plTexte_(precision).slice(0, PA_PRECISION_MAX) : ''); }
function paDelaiCourt_(delai) { const d = plTexte_(delai); return d ? 'S' + d.slice(6) : ''; }
// LA GRILLE, entière. Rien n'est lu ni écrit ici.
//   o = { aujourdhui, nbSemaines, heuresJour, gars: [{ nom, code, couleur }], ferie: iso → nom ou '',
//         series: [{ numero, chantier, type, delai (« 2026-S51 »), cdt, qte, heures, jours, reste, materiel, nonVerse }],
//         placements: paPlacements_(…), charge: pvCharge_(…).parSemaine, ecarts: [texte] }
// Rend { valeurs, fonds, couleurs, gras (quatre tableaux de même taille), nbCol, ligEntetes, lig1, lundi0, numeros: [le numéro de chaque ligne de série] }.
function paGrille_(o) {
  const N = o.nbSemaines || PA_SEMAINES, nbCol = PA_G.nbGauche + 5 * N, lundi0 = plLundi_(o.aujourdhui);
  const lundis = [];
  for (let k = 0; k < N; k++) lundis.push(plDecaler_(lundi0, 7 * k));
  const gars = o.gars || [], parNom = {};
  gars.forEach(g => { parNom[plNorm_(g.nom)] = g; });
  const valeurs = [], fonds = [], couleurs = [], gras = [];
  const ligne = () => { const i = valeurs.length; valeurs.push(new Array(nbCol).fill('')); fonds.push(new Array(nbCol).fill(PA_FOND.blanc));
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
  const series = (o.series || []).filter(x => x.numero)
    .sort((a, b) => { const da = plTexte_(a.delai) || '9999', db = plTexte_(b.delai) || '9999'; return da < db ? -1 : da > db ? 1 : (a.numero < b.numero ? -1 : a.numero > b.numero ? 1 : 0); })
    .slice(0, PA_MAX.series);
  const rst = ligne();
  valeurs[rst][1] = 'Reste à placer, en jours (séries dont le délai tombe dans la semaine ou avant)';
  lundis.forEach((lundi, k) => {
    const code = plNomOnglet_(lundi);
    let total = 0;
    series.forEach(x => { if (plTexte_(x.delai) && plTexte_(x.delai) <= code && typeof x.reste === 'number') total += x.reste; });
    valeurs[rst][col(k, 0)] = total ? pvFr_(pvDixieme_(total)) : '';
  });
  // les titres
  const e = ligne();
  PA_TITRES.forEach((x, c) => { valeurs[e][c] = x; });
  for (let c = 0; c < nbCol; c++) { fonds[e][c] = PL_COULEUR_ENTETE; gras[e][c] = 'bold'; }
  // une ligne par série
  const codeCourant = plNomOnglet_(lundi0), numeros = [];
  series.forEach(x => {
    const i = ligne(), delai = plTexte_(x.delai), places = (o.placements && o.placements[x.numero]) || [];
    numeros.push(x.numero);
    const codeDe = nom => { const g = parNom[plNorm_(nom)]; return g ? g.code : plTexte_(nom).slice(0, 3); };
    const codes = [];
    places.forEach(p => { const c = codeDe(p.nom); if (codes.indexOf(c) < 0) codes.push(c); });
    const apres = !!delai && places.some(p => plNomOnglet_(plLundi_(p.jour)) > delai);
    const alertes = [];
    if (apres) alertes.push(PA_ALERTES.delai);
    else if (delai && delai < codeCourant && (x.reste === null || x.reste === undefined || x.reste > 0.01)) alertes.push(PA_ALERTES.retard);
    if (!delai) alertes.push(PA_ALERTES.sansDelai);            // sans semaine souhaitée : en bas de la liste (le tri), et c'est dit
    if (x.materiel) alertes.push(PA_ALERTES.materiel);
    if (x.nonVerse) alertes.push(PA_ALERTES.nonVerse);
    if (x.heures === null || x.heures === undefined || x.heures === '') alertes.push(PA_ALERTES.sansHeures);
    // « Désignation » : le type et la précision de la fiche (bâtiment, étage, zone) — ce qui distingue les séries d'un même chantier
    const designation = paDesignation_(x.type, x.precision);
    const gauche = [plTexte_(x.cdt), plTexte_(x.chantier), designation, paDelaiCourt_(delai), x.qte || '', x.numero, codes.join(', '),
      x.heures === null || x.heures === undefined ? '' : x.heures, x.jours === null || x.jours === undefined ? '' : x.jours,
      x.reste === null || x.reste === undefined ? '' : x.reste, alertes.length ? CD_ALERTE + ' ' + alertes.join(' · ') : ''];
    // (planning 1.9) à gauche : fond blanc pour ce qui se tape ici (délai, heures), gris pour ce qui est écrit par le programme
    gauche.forEach((v, c) => { valeurs[i][c] = v; if (PA_MODIFIABLES.indexOf(c + 1) < 0) fonds[i][c] = PA_FOND.programme; });
    gras[i][PA_G.colNumero - 1] = 'bold';
    if (alertes.length) { couleurs[i][PA_G.colAlerte - 1] = PL_ROUGE; }
    lundis.forEach((lundi, k) => {
      const code = plNomOnglet_(lundi);
      for (let j = 0; j < 5; j++) {
        const jour = plDecaler_(lundi, j), c = col(k, j), ici = places.filter(p => p.jour === jour);
        if (ici.length) {
          // deux gars : « +B+T ». Le « + » de tête évite que la saisie semi-automatique de Sheets propose « B+T » à qui tape « B »
          valeurs[i][c] = (ici.length > 1 ? '+' : '') + ici.map(p => codeDe(p.nom) + paFraction_(p.part)).join('+');
          const g = parNom[plNorm_(ici[0].nom)];
          fonds[i][c] = g && g.couleur ? g.couleur : PA_FOND.inconnu;
          if (delai && code > delai) { couleurs[i][c] = PL_ROUGE; gras[i][c] = 'bold'; }
        } else if (ferie(jour)) fonds[i][c] = PA_FOND.ferie;
        else if (delai && code === delai) fonds[i][c] = PA_FOND.delai;
      }
    });
  });
  return { valeurs: valeurs, fonds: fonds, couleurs: couleurs, gras: gras, nbCol: nbCol, ligEntetes: e + 1, lig1: e + 2, lundi0: lundi0, numeros: numeros };
}
// L'alerte d'une ligne, avec ou sans le signal « matériel » (il change quand COMMANDES change, entre deux dessins)
function paAlerteMateriel_(texte, materiel) {
  const parts = plTexte_(texte).replace(CD_ALERTE, '').split('·').map(plTexte_).filter(x => x && x !== PA_ALERTES.materiel);
  if (materiel) { const i = parts.indexOf(PA_ALERTES.delai) > -1 || parts.indexOf(PA_ALERTES.retard) > -1 || parts.indexOf(PA_ALERTES.sansDelai) > -1 ? 1 : 0; parts.splice(i, 0, PA_ALERTES.materiel); }
  return parts.length ? CD_ALERTE + ' ' + parts.join(' · ') : '';
}
// CE QUE DEMANDE UNE SAISIE dans la grille, sans rien écrire.
//   o = { cellules: [{ ligne, colonne, texte }], lig1, numeros, lundi0, nbSemaines, gars, aujourdhui, ferie, placements, absent: (nom, jour) → vrai }
// Pour chaque case de jour d'une ligne de série : les gars voulus (ce qui est tapé) comparés aux gars placés (les semaines et
// les placements gardés). Rend { ops: [{ numero, jour, ajouter: [noms], retirer: [noms] }], refus: [texte], aujourdhui: vrai si une série est placée le jour même }.
// Jamais dans le passé (une série passée « en cours » ne revient pas en arrière) ; jamais un jour férié ni un jour d'absence entière.
function paDemande_(o) {
  const ops = [], refus = [], N = o.nbSemaines || PA_SEMAINES;
  let leJourMeme = false;
  (o.cellules || []).forEach(c => {
    const numero = (o.numeros || [])[c.ligne - o.lig1], pos = c.colonne - PA_G.colJour1;
    if (!numero || c.ligne < o.lig1 || pos < 0 || pos >= 5 * N) return;
    const jour = plDecaler_(o.lundi0, 7 * Math.floor(pos / 5) + (pos % 5));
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
    if (o.absent) ajouter = ajouter.filter(n => { if (!o.absent(n, jour)) return true; refus.push(numero + ', ' + psJour_(jour) + ' : ' + n + ' est absent ce jour-là'); return false; });
    if (!ajouter.length && !retirer.length) return;
    if (ajouter.length && jour === o.aujourdhui) leJourMeme = true;
    ops.push({ numero: numero, jour: jour, ajouter: ajouter, retirer: retirer });
  });
  return { ops: ops, refus: refus, aujourdhui: leJourMeme };
}
// Les séries FERMÉES encore écrites dans une case : annulée (l'appli peut annuler une série numérotée) dans une case d'aujourd'hui
// ou à venir, faite dans une case à venir. Rien n'est retiré tout seul : c'est signalé, la case se corrige à la main.
//   lignes = les lignes de SÉRIES ; placements = srPlacements_(…). Rend [texte].
function paFermeesPlacees_(lignes, placements, aujourdhui) {
  const dits = [];
  (lignes || []).forEach(r => {
    const lu = srLireNumero_(r[SR_C.numero - 1]), etat = plNorm_(r[SR_C.etat - 1]);
    if (!lu || lu.reste) return;
    const annulee = etat === plNorm_(SR_ETATS.annulee), faite = etat === plNorm_(SR_ETATS.faite);
    if (!annulee && !faite) return;
    const ou = ((placements || {})[lu.numero] || []).filter(p => (annulee ? p.jour >= aujourdhui : p.jour > aujourdhui));
    if (!ou.length) return;
    dits.push(lu.numero + ' est ' + (annulee ? 'annulée' : 'faite') + ' mais encore écrite dans ' + ou.length + ' case(s) (' + ou[0].nom + ' ' + psJour_(ou[0].jour) + (ou.length > 1 ? '…' : '') + ') : à retirer à la main');
  });
  return dits;
}
// Une liste collée pour la REPRISE (« n° de série, gars, jour », une ligne par jour) → les mêmes opérations qu'une saisie.
//   lignes = [[numéro, gars, jour]] ; gars = [{ nom, code }] ; ouvertes = { numéro: true }
function paReprise_(lignes, gars, ouvertes, aujourdhui, ferie) {
  const ops = [], refus = [], vus = {};
  let sansNumero = 0;
  (lignes || []).forEach((r, i) => {
    const brut = [0, 1, 2].map(k => plTexte_(r[k]));
    if (!brut[0] && !brut[1] && !brut[2]) return;
    if (!brut[0]) { sansNumero++; return; }
    const lu = srLireNumero_(brut[0]), nom = paGarsDe_(brut[1], gars), jour = srIso_(r[2]), ou = 'ligne ' + (i + 2);
    if (!lu || lu.reste) { if (!/^n°|^numero|^serie/.test(plNorm_(brut[0]))) refus.push(ou + ' : « ' + brut[0].slice(0, 20) + ' » n’est pas un numéro de série'); return; }
    if (!ouvertes || !ouvertes[lu.numero]) { refus.push(ou + ' : la série ' + lu.numero + ' n’est pas ouverte dans ' + SR_ONGLETS.series); return; }
    if (!nom) { refus.push(ou + ' : « ' + brut[1].slice(0, 20) + ' » n’est pas un gars de l’atelier'); return; }
    if (!jour || psJourSemaine_(jour) > 4) { refus.push(ou + ' : « ' + brut[2].slice(0, 20) + ' » n’est pas un jour ouvré (exemple : 14/01/2027)'); return; }
    if (jour < aujourdhui) { refus.push(ou + ' : ' + psJour_(jour) + ' est passé'); return; }
    if (ferie && ferie(jour)) { refus.push(ou + ' : ' + psJour_(jour) + ' n’est pas travaillé (' + ferie(jour) + ')'); return; }
    const cle = lu.numero + '|' + jour;
    if (!vus[cle]) { vus[cle] = { numero: lu.numero, jour: jour, ajouter: [], retirer: [] }; ops.push(vus[cle]); }
    if (vus[cle].ajouter.indexOf(nom) < 0) vus[cle].ajouter.push(nom);
  });
  if (sansNumero) refus.push(sansNumero + ' ligne(s) sans numéro de série (colonne A vide) : pas reprise(s)');
  return { ops: ops, refus: refus };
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
  const n = Math.min(PA_MAX.memoire, Math.max(0, sh.getLastRow() - 1));
  return { sh: sh, lignes: n ? sh.getRange(2, 1, n, PA_M.nbCol).getValues() : [] };
}
// Réécrire PLACEMENTS À VENIR, seulement s'il change. entrees = [{ numero, jour, nom, probleme }] ; illisibles = lignes brutes gardées
function pagMemoireEcrire_(mem, entrees, illisibles) {
  const voulu = (entrees || []).map(e => [e.numero, e.jour, e.nom, plTexte_(e.probleme)]).concat(illisibles || []);
  const avant = mem.lignes.map(r => [0, 1, 2, 3].map(k => (k === 1 ? (srIso_(r[1]) || plTexte_(r[1])) : plTexte_(r[k])))).filter(r => r.some(Boolean));
  if (JSON.stringify(avant) === JSON.stringify(voulu)) return false;
  if (voulu.length) mem.sh.getRange(2, 1, voulu.length, PA_M.nbCol).setNumberFormat('@').setValues(voulu);
  if (mem.lignes.length > voulu.length) mem.sh.getRange(2 + voulu.length, 1, mem.lignes.length - voulu.length, PA_M.nbCol).clearContent();
  mem.lignes = voulu;
  return true;
}
// Les lundis des onglets de semaine qui existent : { '2026-12-14': true }
function pagOngletsSemaine_(ss) {
  const o = {};
  ss.getSheets().forEach(sh => { const l = plLundiDeNom_(sh.getName()); if (l) o[l] = true; });
  return o;
}
// Les absences acceptées, lues dans l'onglet ABSENCES (le journal) ; {} s'il n'existe pas
function pagAbsences_(ss) {
  try {
    const sh = ss.getSheetByName(PL_ONGLETS.absences), n = sh ? Math.max(0, sh.getLastRow() - 1) : 0;
    return n ? paAbsences_(sh.getRange(2, 1, Math.min(n, 2000), 6).getValues()) : {};
  } catch (err) { console.error('prévision atelier, absences :', err && err.message); return {}; }
}
// Appelée par le calcul des états (srgCalculer_), juste après la lecture des semaines : ajoute à « lues » les semaines pas encore
// créées, fabriquées d'après PLACEMENTS À VENIR. UNE SEMAINE N'EST FABRIQUÉE QUE SI son onglet n'existe pas ET qu'elle est APRÈS la
// semaine en cours (un placement gardé ne fait jamais passer une série « en cours »). Tout autre placement gardé (son onglet
// existe, ou c'est la semaine en cours) ATTEND : il n'est compté nulle part, il est signalé, et le programme du planning le versera.
// Rend { mem, entrees, enAttente, garsAVenir, lundi0, existe, absences, ecarts }, ou null si la prévision n'est pas installée.
function pagAVenir_(ss, reg, lues, aujourdhui, remarques, lectureSeule) {
  const mem = pagMemoireLire_(ss);
  if (!mem) return null;
  const lundi0 = plLundi_(aujourdhui), existe = pagOngletsSemaine_(ss), net = paMemoire_(mem.lignes, srOuvertes_(reg.lignes), lundi0), ecarts = [];
  // Le programme de publication SIGNE son passage (case F1) : « Vérifier l'atelier » contrôle qu'il est à la même version que le
  // programme du planning. Un programme de publication resté à l'ancienne version ne compterait pas les placements à venir.
  if (typeof pubNuit_ === 'function') pagSigner_(ss, aujourdhui, mem.sh);
  net.retirees.slice(0, 8).forEach(x => remarques.push(PA_ONGLETS.memoire + ' : placement retiré — ' + x + '.'));
  if (net.retirees.length > 8) remarques.push(PA_ONGLETS.memoire + ' : … et ' + (net.retirees.length - 8) + ' autre(s) placement(s) retiré(s).');
  if (net.illisibles.length) { remarques.push(PA_ONGLETS.memoire + ' : ' + net.illisibles.length + ' ligne(s) illisible(s), jamais utilisée(s) (à corriger ou à effacer).'); ecarts.push(net.illisibles.length + ' ligne(s) illisible(s) dans ' + PA_ONGLETS.memoire); }
  const fabriquee = e => !existe[plLundi_(e.jour)] && plLundi_(e.jour) > lundi0;
  const enAttente = net.entrees.filter(e => !fabriquee(e)), aVenir = net.entrees.filter(fabriquee);
  enAttente.forEach(e => {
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
  const partis = {};
  aVenir.forEach(e => { if (garsAVenir.length && !garsAVenir.some(n => plNorm_(n) === plNorm_(e.nom))) partis[e.nom] = (partis[e.nom] || 0) + 1; });
  Object.keys(partis).forEach(nom => { const quoi = nom + ' n’est plus dans l’atelier de la dernière semaine créée : ' + partis[nom] + ' placement(s) gardé(s) à son nom'; ecarts.push(quoi); remarques.push(PA_ONGLETS.memoire + ' : ' + quoi + ' (à replacer ou à effacer).'); });
  const lundis = [];
  for (let k = 1; k < PA_SEMAINES; k++) { const l = plDecaler_(lundi0, 7 * k); if (!existe[l]) lundis.push(l); }
  // un placement gardé plus loin que les semaines affichées (une reprise, par exemple) : sa semaine est fabriquée aussi, pour qu'il
  // soit compté dans les jours placés ; il se verra dans la grille quand la fenêtre l'atteindra
  const auDela = {};
  aVenir.forEach(e => { const l = plLundi_(e.jour); if (lundis.indexOf(l) < 0) { lundis.push(l); auDela[l] = true; } });
  if (Object.keys(auDela).length) remarques.push(PA_ONGLETS.memoire + ' : des placements sont gardés pour ' + Object.keys(auDela).length + ' semaine(s) plus lointaine(s) que les ' + PA_SEMAINES + ' affichées ; ils sont comptés, et se verront quand leur semaine entrera dans l’onglet.');
  const absences = pagAbsences_(ss);
  // une série gardée un jour d'absence entière du gars : elle ne compte pas (comme dans une semaine), et c'est signalé
  aVenir.forEach(e => { const a = absences[plNorm_(e.nom)] ? absences[plNorm_(e.nom)][e.jour] : ''; if (a && !plPart_(a).quarts) { const quoi = e.numero + ' ' + e.nom + ' ' + psJour_(e.jour) + ' : ' + e.nom + ' est absent (' + a + ')'; ecarts.push(quoi); remarques.push(PA_ONGLETS.memoire + ' : ' + quoi + '.'); } });
  const virtuelles = paSemainesAVenir_({ entrees: aVenir, lundis: lundis, gars: garsAVenir, ferie: pagFerie_(ss), absences: absences });
  lues.semaines = lues.semaines.concat(virtuelles).sort((a, b) => (a.lundi < b.lundi ? -1 : 1));
  return { mem: mem, entrees: net.entrees, enAttente: enAttente, garsAVenir: garsAVenir, lundi0: lundi0, existe: existe, absences: absences, ecarts: ecarts };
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
// Les gars de la grille, avec leur initiale et leur couleur : ceux des semaines créées de la fenêtre, les plus récents d'abord
function pagGars_(lues, aVenir) {
  const noms = [], ajouter = n => { const t = plTexte_(n); if (t && !noms.some(x => plNorm_(x) === plNorm_(t))) noms.push(t); };
  ((aVenir && aVenir.garsAVenir) || []).forEach(ajouter);
  const lundi0 = aVenir ? aVenir.lundi0 : '';
  lues.semaines.filter(s => !s.virtuelle && s.lundi >= lundi0).slice().reverse().forEach(s => (s.atelier || []).forEach(g => ajouter(g.nom)));
  return paCodes_(noms).map((g, i) => ({ nom: g.nom, code: g.code, couleur: PA_COULEURS[i % PA_COULEURS.length] }));
}
// Le conducteur de chaque chantier (onglet LISTES, colonne « Conducteur », recopiée de l'appli chaque nuit) : { nom du chantier : prénom }
function pagConducteurs_(ss) {
  const o = {};
  try {
    const sh = ss.getSheetByName(PL_ONGLETS.listes);
    if (!sh || sh.getMaxColumns() < PL_L.colConducteur) return o;
    const n = Math.min(PL_L.max, Math.max(0, sh.getLastRow() - PL_L.lig1 + 1));
    if (!n) return o;
    const noms = sh.getRange(PL_L.lig1, PL_L.colNom, n, 1).getValues(), cdt = sh.getRange(PL_L.lig1, PL_L.colConducteur, n, 1).getValues();
    noms.forEach((r, i) => { const nom = plNorm_(r[0]), c = plTexte_(cdt[i][0]); if (nom && c && !o[nom]) o[nom] = c.split(/\s+/)[0]; });
  } catch (err) { console.error('prévision atelier, conducteurs :', err && err.message); }
  return o;
}
// DESSINER la grille (seulement ce qui change). c = { reg, lues, prevision: ce que rend pvgCalculer_, aVenir: ce que rend pagAVenir_ }.
// Rend { ecrit, complet, laissees } ou null si l'onglet n'existe pas. options.force : tout réécrire (« Vérifier l'atelier ») ;
// options.saisie = { l1, c1, l2, c2 } : le rectangle qui vient d'être tapé (les autres cases de jours qui diffèrent sont laissées).
function pagDessiner_(ss, aujourdhui, c, options) {
  const sh = ss.getSheetByName(PA_ONGLETS.prevision);
  if (!sh || !c || !c.reg || !c.prevision || !c.aVenir) return null;
  const cdt = pagConducteurs_(ss), gars = pagGars_(c.lues, c.aVenir), ouverts = PA_ETATS_OUVERTS.map(plNorm_);
  const attente = {};
  c.aVenir.enAttente.forEach(e => { attente[e.numero] = true; });
  const series = (c.prevision.series || []).filter(s => s.numero && ouverts.indexOf(plNorm_(s.etat)) > -1).map(s => {
    const r = c.reg.parNumero[s.numero] || {};
    let qte = 0;
    pvQuantites_(s.quantites).morceaux.forEach(m => { if (!m.vitrages && !m.oculus && m.quantite) qte += m.quantite; });
    return { numero: s.numero, chantier: r.chantier, type: r.type, precision: r.precision, delai: plTexte_(s.semaine), cdt: cdt[plNorm_(r.chantier)] || '', qte: qte || '', heures: s.heures,
      jours: s.jours === '' ? null : s.jours, reste: s.reste === null || s.reste === undefined ? (typeof s.jours === 'number' ? s.jours : null) : s.reste,
      materiel: !!s.materiel, nonVerse: !!attente[s.numero] };
  });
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
  const g = paGrille_({ aujourdhui: aujourdhui, nbSemaines: PA_SEMAINES, heuresJour: c.prevision.heuresJour, gars: gars, ferie: pagFerie_(ss), series: series,
    placements: paPlacements_(c.lues.semaines, c.reg.parNumero), charge: c.prevision.charge ? c.prevision.charge.parSemaine : {}, ecarts: ecarts });
  const empreinte = plEmpreinte_(JSON.stringify([g.fonds, g.couleurs, g.gras]));
  g.valeurs[PA_G.ligSemaines - 1][PA_G.colEmpreinte - 1] = empreinte;
  const nb = g.valeurs.length, avantLignes = sh.getLastRow(), manque = g.nbCol - sh.getMaxColumns();
  if (manque > 0) sh.insertColumnsAfter(sh.getMaxColumns(), manque);
  if (sh.getMaxRows() < nb + 20) sh.insertRowsAfter(sh.getMaxRows(), nb + 50 - sh.getMaxRows());
  const lus = Math.max(avantLignes, 1), avant = sh.getRange(1, 1, lus, g.nbCol).getValues();
  const texte = v => (typeof v === 'number' ? String(pvCentieme_(v)) : (typeof v === 'string' ? plTexte_(v) : (srIso_(v) || plTexte_(v))));
  const force = !!(options && options.force), saisie = options && options.saisie ? options.saisie : null;
  // LES LIGNES SONT-ELLES LES MÊMES ? (même nombre, même premier lundi, même numéro de série sur chaque ligne)
  const memesLignes = avant.length === nb && texte(avant[PA_G.ligSemaines - 1][PA_G.colLundi - 1]) === g.lundi0
    && g.valeurs.every((r, i) => texte(r[PA_G.colNumero - 1]) === texte(avant[i][PA_G.colNumero - 1]));
  // Mêmes lignes : seules les cases qui changent sont écrites, par morceaux. Pendant une SAISIE (options.saisie = le rectangle
  // tapé), une case de jour qui diffère AILLEURS est une autre saisie, tapée pendant que celle-ci était traitée : elle est LAISSÉE
  // (sa propre saisie arrive juste après). Une initiale sans couleur est donc une saisie pas encore prise.
  // UNE CASE N'ATTEND PAS POUR TOUJOURS (relecture du 10/12/2026) : une case glissée ailleurs, une frappe refusée par le verrou ne
  // reçoivent jamais leur propre saisie. Le témoin de la ligne 1 dit combien de cases attendent ; la case technique H1 retient depuis
  // quand ; au-delà d'une minute, le dessin suivant remet TOUTE la grille à ce que disent les semaines.
  const morceaux = [];
  const enAttente = (i, k) => !!saisie && i >= g.lig1 - 1 && k >= PA_G.colJour1 - 1 && !(i + 1 >= saisie.l1 && i + 1 <= saisie.l2 && k + 1 >= saisie.c1 && k + 1 <= saisie.c2)
    && texte(g.valeurs[i][k]) !== texte(avant[i][k]);
  let laissees = 0, expire = false;
  if (memesLignes && !force && saisie) { for (let i = g.lig1 - 1; i < nb; i++) for (let k = PA_G.colJour1 - 1; k < g.nbCol; k++) if (enAttente(i, k)) laissees++; }
  const depuis = Number(tech[2]) || 0, maintenant = new Date().getTime();
  if (saisie && depuis && (depuis === 1 || (laissees && maintenant - depuis > PA_ATTENTE_MS))) { expire = true; laissees = 0; }
  if (laissees) {
    const phrase = '⏳ ' + laissees + ' case(s) en attente : une initiale sans couleur n’est pas prise (retape-la).', k0 = PA_G.colJour1 - 1, l0 = PA_G.ligTitre - 1;
    g.valeurs[l0][k0] = g.valeurs[l0][k0] === PA_RIEN ? phrase : g.valeurs[l0][k0] + ' — ' + phrase;
  }
  const marque = laissees ? String(depuis > 1 ? depuis : maintenant) : '';
  if (memSh && marque !== tech[2]) poser(PA_M.colAttente, marque);
  const tout = force || expire;
  if (memesLignes && !tout) {
    for (let i = 0; i < nb; i++) {
      let debut = -1;
      for (let k = 0; k <= g.nbCol; k++) {
        let diff = k < g.nbCol && texte(g.valeurs[i][k]) !== texte(avant[i][k]);
        if (diff && enAttente(i, k)) diff = false;
        if (diff && debut < 0) debut = k;
        if (!diff && debut >= 0) { morceaux.push([i + 1, debut + 1, g.valeurs[i].slice(debut, k)]); debut = -1; }
      }
    }
  }
  // Lignes différentes (une série est arrivée ou partie, la semaine a changé) : TOUT est écrit, en UNE fois — une saisie en attente
  // voit soit toute l'ancienne grille, soit toute la nouvelle, jamais un mélange (pagSurEdition_ la refuse alors).
  const complet = tout || !memesLignes || morceaux.length > PA_MAX.morceaux;
  const memeFormes = !force && avant.length === nb && plTexte_((avant[PA_G.ligSemaines - 1] || [])[PA_G.colEmpreinte - 1]) === empreinte;
  if (!complet && !morceaux.length && memeFormes) return { ecrit: false, grille: g, laissees: laissees };
  const zone = sh.getRange(1, 1, nb, g.nbCol), nbJours = g.nbCol - PA_G.nbGauche;
  // « Vérifier l'atelier » (force) : les cases des jours redeviennent du texte brut (un collage avec son format aurait pu en faire des formules)
  // un onglet créé par le planning 1.6 : « Désignation » est élargie une fois (une largeur réglée à la main n'est jamais touchée)
  if (force) { try { if (sh.getColumnWidth(3) === PA_LARGEUR_DESIGNATION_AVANT) sh.setColumnWidth(3, PA_LARGEURS[2]); sh.getRange(1, PA_G.colJour1, sh.getMaxRows(), nbJours).setNumberFormat('@'); } catch (err) { console.error('prévision atelier, format :', err && err.message); } }
  if (complet) zone.setValues(g.valeurs);
  else morceaux.forEach(m => sh.getRange(m[0], m[1], 1, m[2].length).setValues([m[2]]));
  if (!memeFormes) { zone.setBackgrounds(g.fonds); zone.setFontColors(g.couleurs); zone.setFontWeights(g.gras); }
  if (avantLignes > nb) sh.getRange(nb + 1, 1, avantLignes - nb, g.nbCol).clearContent().setBackground(PA_FOND.blanc).setFontColor(PA_TEXTE.noir).setFontWeight('normal');
  // la charge se lit à gauche, les initiales au centre : l'alignement suit le nombre de gars (seulement quand tout est réécrit)
  if (complet) {
    try {
      sh.getRange(PA_G.ligCharge, PA_G.colJour1, Math.max(1, g.lig1 - PA_G.ligCharge), nbJours).setHorizontalAlignment('left');
      sh.getRange(g.lig1, PA_G.colJour1, Math.max(1, sh.getMaxRows() - g.lig1 + 1), nbJours).setHorizontalAlignment('center');
    } catch (err) { console.error('prévision atelier, alignement :', err && err.message); }
  }
  // les lignes figées suivent le nombre de gars (les titres restent à l'écran) ; jamais plus de 14 lignes figées
  try { const gel = g.ligEntetes <= 14 ? g.ligEntetes : PA_G.ligJours; if (sh.getFrozenRows() !== gel) sh.setFrozenRows(gel); } catch (err) { console.error('prévision atelier, lignes figées :', err && err.message); }
  return { ecrit: true, grille: g, complet: complet, laissees: laissees };
}
// PLANNING 1.9 — LA GRILLE DIT-ELLE BIEN LES SÉRIES OUVERTES DU REGISTRE ? Une série créée (ou annulée) par l'appli n'est pas une
// frappe : rien ne relance le calcul. Cette comparaison, peu coûteuse (deux lectures), est faite à l'ouverture du Sheet et à
// chaque passage des 10 minutes du programme de publication ; si elle dit non, le calcul est relancé et la grille redessinée.
// Rend { ok, signature (du registre : pour ne pas réessayer sans fin le même registre), manquantes: [numéros] }, ou null si la
// prévision n'est pas installée.
function pagAJour_(ss) {
  const sh = ss.getSheetByName(PA_ONGLETS.prevision), reg = srgRegistre_(ss);
  if (!sh || !reg) return null;
  const ouverts = PA_ETATS_OUVERTS.map(plNorm_), voulues = {}, vus = {};
  let aFermer = 0;
  reg.lignes.forEach(r => {
    const lu = srLireNumero_(r[SR_C.numero - 1]);
    if (!lu || lu.reste || vus[lu.numero]) return;
    vus[lu.numero] = true;
    if (ouverts.indexOf(plNorm_(r[SR_C.etat - 1])) < 0) return;
    if (srIso_(r[SR_C.faiteLe - 1])) aFermer++;            // « Faite le » rempli, état pas encore « faite » : le calcul doit passer
    voulues[lu.numero] = [plTexte_(r[SR_C.chantier - 1]), paDesignation_(r[SR_C.type - 1], r[SR_P.precision - 1]), paDelaiCourt_(r[SR_C.semaine - 1])].join('|');
  });
  const nb = sh.getLastRow(), grille = nb >= PA_G.ligCharge ? sh.getRange(1, 1, nb, PA_G.colNumero).getValues() : [];
  const entetes = grille.findIndex((r, i) => i >= PA_G.ligCharge - 1 && plTexte_(r[PA_G.colNumero - 1]) === PA_TITRES[PA_G.colNumero - 1]);
  const vues = {};
  for (let i = entetes + 1; entetes >= 0 && i < grille.length; i++) {
    const lu = srLireNumero_(grille[i][PA_G.colNumero - 1]);
    if (lu && !lu.reste) vues[lu.numero] = [plTexte_(grille[i][PA_G.colChantier - 1]), plTexte_(grille[i][PA_G.colType - 1]), plTexte_(grille[i][PA_G.colDelai - 1])].join('|');
  }
  const cles = Object.keys(voulues).sort();
  const ok = entetes >= 0 && !aFermer && cles.length === Object.keys(vues).length && cles.every(k => vues[k] === voulues[k]);
  return { ok: ok, signature: plEmpreinte_(JSON.stringify(cles.map(k => [k, voulues[k]])) + '|' + aFermer), manquantes: cles.filter(k => vues[k] === undefined) };
}
// Le signal « matériel » de chaque ligne, relu dans SÉRIES après le calcul des commandes (appelée par cdgCalculer_) : seule la
// colonne « Alerte » est réécrite, et seulement si elle change.
function pagAlertes_(ss) {
  const sh = ss.getSheetByName(PA_ONGLETS.prevision), se = ss.getSheetByName(SR_ONGLETS.series);
  if (!sh || !se) return null;
  const nb = sh.getLastRow(), n = Math.max(0, se.getLastRow() - 1);
  if (nb < PA_G.ligCharge || !n) return { ecrites: 0 };
  const grille = sh.getRange(1, PA_G.colNumero, nb, PA_G.colAlerte - PA_G.colNumero + 1).getValues();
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
  const k = PA_G.colAlerte - PA_G.colNumero;
  for (let i = entetes + 1; i < nb; i++) {
    const lu = srLireNumero_(grille[i][0]);
    if (!lu || lu.reste) continue;
    const voulu = paAlerteMateriel_(grille[i][k], !!materiel[lu.numero]);
    if (voulu !== plTexte_(grille[i][k])) { sh.getRange(i + 1, PA_G.colAlerte).setValue(voulu).setFontColor(voulu ? PL_ROUGE : PA_TEXTE.noir); ecrites++; }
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
// La présentation fixe de la grille (largeurs, colonnes figées, texte brut dans les cases des jours, traits entre les semaines)
function pagPresenter_(sh) {
  const nbCol = PA_G.nbGauche + 5 * PA_SEMAINES, lignes = 400;
  if (sh.getMaxColumns() < nbCol) sh.insertColumnsAfter(sh.getMaxColumns(), nbCol - sh.getMaxColumns());
  if (sh.getMaxRows() < lignes) sh.insertRowsAfter(sh.getMaxRows(), lignes - sh.getMaxRows());
  PA_LARGEURS.forEach((l, i) => sh.setColumnWidth(i + 1, l));
  for (let c = PA_G.colJour1; c <= nbCol; c++) sh.setColumnWidth(c, PA_LARGEUR_JOUR);
  sh.setFrozenColumns(PA_G.nbGauche);                    // (Franck peut en figer moins : le programme n'y revient pas)
  const tout = sh.getRange(1, 1, lignes, nbCol), jours = sh.getRange(1, PA_G.colJour1, lignes, 5 * PA_SEMAINES);
  tout.setFontSize(9).setVerticalAlignment('middle').setWrap(false);
  // texte brut : « B+T » ou « +B » ne sont jamais lus comme une formule
  jours.setNumberFormat('@').setHorizontalAlignment('center');
  sh.getRange(PA_G.ligTitre, 1, PA_G.ligJours, PA_G.nbGauche).setNumberFormat('@');      // le premier lundi (B2) reste un texte, jamais une date
  sh.getRange(PA_G.ligTitre, PA_G.colJour1, 2, 5 * PA_SEMAINES).setHorizontalAlignment('left');
  sh.getRange(PA_G.ligCharge, PA_G.colJour1, 30, 5 * PA_SEMAINES).setHorizontalAlignment('left');
  // un trait à gauche de chaque lundi
  for (let k = 0; k < PA_SEMAINES; k++) sh.getRange(PA_G.ligSemaines, PA_G.colJour1 + 5 * k, lignes - 1, 1).setBorder(null, true, null, null, null, null, '#666666', SpreadsheetApp.BorderStyle.SOLID);
  return true;
}
// Tout ce qu'il faut pour comprendre une saisie : le registre, les semaines (créées et à venir), les placements, les gars
function pagLire_(ss, aujourdhui) {
  const reg = srgRegistre_(ss);
  if (!reg) return null;
  const remarques = [], lues = srgSemaines_(ss, aujourdhui, remarques), aVenir = pagAVenir_(ss, reg, lues, aujourdhui, remarques);
  if (!aVenir) return null;
  // absent(nom, jour) : une absence entière, lue dans la case de la semaine (créée ou fabriquée)
  const absent = (nom, jour) => {
    const s = lues.semaines.filter(x => x.lundi === plLundi_(jour))[0], g = s ? s.atelier.filter(x => plNorm_(x.nom) === plNorm_(nom))[0] : null;
    return !!g && pvCase_(g.jours[psJourSemaine_(jour)], reg.parNumero).absence >= 1 && !psFerie_(jour, {});
  };
  return { reg: reg, lues: lues, aVenir: aVenir, gars: pagGars_(lues, aVenir), placements: paPlacements_(lues.semaines, reg.parNumero), ferie: pagFerie_(ss), absent: absent, remarques: remarques };
}

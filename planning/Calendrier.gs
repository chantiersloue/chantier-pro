// ══════════════════════════════════════════════════════════
// PLANNING 1.19 — LE CALENDRIER DES ABSENCES CONNUES D'AVANCE (demande de Franck du 15/12/2026)
// ══════════════════════════════════════════════════════════
// Formation, école des apprentis, congés posés, RTT… : ce ne sont PAS des demandes d'absence à valider dans l'appli. Le conducteur
// de travaux les tape d'avance, une ANNÉE SCOLAIRE par onglet (« CALENDRIER 2026-2027 » : du lundi de la semaine du 1er septembre
// au vendredi qui précède celui de l'année suivante — jamais deux onglets pour le même jour), une ligne par gars, une colonne par
// jour ouvré. Un code court par case : F, E, C, R, Rc, A ; « ½F » (ou « 1/2 F », « F/2 ») pour une demi-journée.
// Après chaque frappe dans le calendrier, il est COMPILÉ dans l'onglet caché « CALENDRIER (lu par le programme) », au format du
// journal ABSENCES (gars, du, au, durée, appellation) : la prévision le lit avec les absences acceptées dans l'appli (celles-ci
// l'emportent). Une frappe dans PRÉVISION ATELIER ne relit jamais le calendrier lui-même.
// Les cases des SEMAINES : à la création d'une semaine (« Créer la semaine suivante »), l'absence du calendrier remplace le
// chantier recopié (une demi-journée s'ajoute en tête) ; dans une semaine qui existe déjà, elle n'est écrite que dans une case
// vide — une case déjà remplie n'est jamais écrasée : c'est dit.

const CA_G = { ligTitre: 1, ligSemaines: 2, ligDates: 3, lig1: 4, colNom: 1, colEquipe: 2, colJour1: 3 };
const CA_CODES = [
  { code: 'F', libelle: 'Formation', phrase: 'en formation', fond: '#CFE2F3' },
  { code: 'E', libelle: 'École', phrase: 'à l’école', fond: '#D9EAD3' },
  { code: 'C', libelle: 'Congés', phrase: 'en congés', fond: '#FCE5CD' },
  { code: 'R', libelle: 'RTT', phrase: 'en RTT', fond: '#EAD1DC' },
  { code: 'Rc', libelle: 'Récupération', phrase: 'en récupération', fond: '#D9D2E9' },
  { code: 'A', libelle: 'Absent', phrase: 'absent', fond: '#F4CCCC' }];
const CA_JOURS = ['lu', 'ma', 'me', 'je', 've'];
const CA_LU_TITRES = ['Source', 'Gars', 'Du', 'Au', 'Durée', 'Absence', 'Empreinte du calendrier (écrite par le programme)'];
const CA_FOND = { blanc: '#FFFFFF', gris: '#E0E0E0', tete: '#F3F3F3' };
const CA_FRAPPE = 'CA_DERNIERE_FRAPPE', CA_A_REFAIRE = 'CA_CHARGE_A_REFAIRE';
const CA_LARGEURS = { nom: 120, equipe: 60, jour: 34 };
const CA_GARDER_MOIS = 12;      // un onglet d'année terminée depuis plus de 12 mois est signalé (données personnelles)

// ── LES RÈGLES (aucun service de Google) ──
function caNomOnglet_(annee) { return CA_PREFIXE + annee + '-' + (annee + 1); }
// Les jours d'une année scolaire : du lundi de la semaine du 1er septembre au vendredi avant celui de l'année suivante
function caBornes_(annee) {
  const lundi = plLundi_(annee + '-09-01'), fin = plDecaler_(plLundi_((annee + 1) + '-09-01'), -3);
  return { annee: annee, nom: caNomOnglet_(annee), lundi: lundi, fin: fin, jours: plJoursAbsence_(lundi, fin) };
}
// L'année scolaire d'un jour (2026 pour le 15/12/2026 comme pour le 31/08/2026, lundi de la semaine du 1er septembre)
function caAnneeDe_(iso) { const y = Number(String(iso).slice(0, 4)); return iso >= plLundi_(y + '-09-01') ? y : y - 1; }
function caEtiquette_(jour) { return CA_JOURS[(plDate_(jour).getUTCDay() + 6) % 7] + ' ' + jour.slice(8, 10) + '/' + jour.slice(5, 7); }
function caSemaine_(jour) { return (plDate_(jour).getUTCDay() + 6) % 7 === 0 ? plNomOnglet_(jour).replace(/^\d{4}-/, '') : ''; }
// Un code tapé → null (case vide), { inconnu, texte }, ou { code, libelle, phrase, fond, demi, propre } (« propre » : comme il s'écrit)
function caCode_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]') return { inconnu: true, texte: 'une date (tape ½F, pas 1/2 seul)' };
  const brut = v === null || v === undefined ? '' : String(v);
  let s = plTexte_(brut).replace(/\s+/g, '');
  if (!s) return null;
  let demi = false;
  if (/^(½|1\/2)/.test(s)) { demi = true; s = s.replace(/^(½|1\/2)/, ''); }
  else if (/\/2$/.test(s)) { demi = true; s = s.replace(/\/2$/, ''); }
  const n = plNorm_(s);
  const autres = { recup: 4, conge: 2, absence: 5 };
  const c = CA_CODES.filter(x => plNorm_(x.code) === n || plNorm_(x.libelle) === n)[0] || (autres[n] !== undefined ? CA_CODES[autres[n]] : null);
  if (!c) return { inconnu: true, texte: plTexte_(brut).slice(0, 30) };
  return { code: c.code, libelle: c.libelle, phrase: c.phrase, fond: c.fond, demi: demi, propre: (demi ? '½' : '') + c.code };
}
// Le texte d'une absence dans une case de semaine : « Formation », « ½ Formation »
function caTexte_(a) { return (a.demi ? PL_PARTS[2] + ' ' : '') + a.libelle; }
// LIRE un onglet d'année (toutes ses valeurs) → { entrees: [{ nom, jour, libelle, demi }], inconnus: [{ nom, jour, texte }], noms, erreur }
function caLire_(valeurs, annee) {
  const b = caBornes_(annee), v = valeurs || [], entrees = [], inconnus = [], noms = [];
  const dates = v[CA_G.ligDates - 1] || [];
  // les dates de la ligne 3 désignent les colonnes : une colonne insérée ou supprimée décalerait tout — rien n'est lu alors
  if (b.jours.some((j, k) => plTexte_(dates[CA_G.colJour1 - 1 + k]) !== caEtiquette_(j))) {
    return { entrees: entrees, inconnus: inconnus, noms: noms, illisible: true, erreur: 'les dates de la ligne 3 ne sont plus à leur place (une colonne insérée ou supprimée ?). Annule ta dernière action (Ctrl+Z), ou supprime la colonne en trop. En attendant, ses absences déjà prises en compte restent comptées, et tes nouvelles saisies dans cet onglet ne le sont pas' };
  }
  for (let i = CA_G.lig1 - 1; i < v.length; i++) {
    const nom = plTexte_(v[i][CA_G.colNom - 1]);
    if (!nom) continue;
    noms.push(nom);
    b.jours.forEach((jour, k) => {
      const c = caCode_(v[i][CA_G.colJour1 - 1 + k]);
      if (!c) return;
      if (c.inconnu) inconnus.push({ nom: nom, jour: jour, texte: c.texte });
      else entrees.push({ nom: nom, jour: jour, libelle: c.libelle, demi: c.demi });
    });
  }
  return { entrees: entrees, inconnus: inconnus, noms: noms, erreur: '' };
}
// COMPILER : des jours → des périodes (jours ouvrés qui se suivent, même absence), au format du journal ABSENCES
function caCompiles_(entrees) {
  const cle = e => plNorm_(e.nom) + '|' + e.jour;
  const t = (entrees || []).slice().sort((a, b) => (cle(a) < cle(b) ? -1 : cle(a) > cle(b) ? 1 : 0));
  const suivant = j => plDecaler_(j, plDate_(j).getUTCDay() === 5 ? 3 : 1), lignes = [];
  let cur = null;
  t.forEach(e => {
    const meme = cur && plNorm_(cur.nom) === plNorm_(e.nom);
    if (meme && cur.au === e.jour) return;      // le même jour deux fois : le premier compte
    if (meme && cur.libelle === e.libelle && cur.demi === e.demi && suivant(cur.au) === e.jour) { cur.au = e.jour; return; }
    cur = { nom: e.nom, du: e.jour, au: e.jour, libelle: e.libelle, demi: e.demi };
    lignes.push(cur);
  });
  return lignes.map(x => ['calendrier', x.nom, x.du, x.au, x.demi ? 'matin' : 'journée', x.libelle]);
}
// Des lignes compilées → { « nom|jour » : { nom, jour, libelle, demi } }
function caCarte_(lignes) {
  const m = {};
  (lignes || []).forEach(r => {
    const nom = plTexte_(r[1]), du = srIso_(r[2]) || plTexte_(r[2]), au = srIso_(r[3]) || plTexte_(r[3]), d = plNorm_(r[4]), lib = plTexte_(r[5]);
    if (!nom || !lib) return;
    const demi = d === 'matin' || d === 'apres-midi' || d === 'apres midi';
    plJoursAbsence_(du, au).forEach(j => { m[plNorm_(nom) + '|' + j] = { nom: nom, jour: j, libelle: lib, demi: demi }; });
  });
  return m;
}
// CE QUE DEVIENT LA CASE d'une semaine DÉJÀ CRÉÉE quand le calendrier change ce jour-là. avant / apres : { libelle, demi } ou null ;
// acceptee : une absence acceptée dans l'appli ce jour-là ('' sinon). Rend { valeur, change, signal } — signal : la phrase à dire
// quand la case n'est pas touchée alors qu'elle devrait l'être. Une case remplie n'est JAMAIS écrasée.
function caCase_(valeur, avant, apres, acceptee) {
  const lignes = plMorceaux_(valeur), texte = lignes.join('\n');
  const tA = avant ? caTexte_(avant) : '', tN = apres ? caTexte_(apres) : '';
  const seule = x => lignes.length === 1 && plNorm_(lignes[0]) === plNorm_(x), dedans = x => lignes.some(l => plNorm_(l) === plNorm_(x));
  const rien = signal => ({ valeur: texte, change: false, signal: signal || '' });
  if (seule('Férié')) return rien();
  if (tN) {
    if (dedans(tN)) return rien();
    if (!lignes.length || (tA && seule(tA) && !acceptee)) return { valeur: tN, change: true, signal: '' };
    return rien('la case contient déjà « ' + lignes.join(' / ').slice(0, 60) + ' » : « ' + tN + ' » n’y est pas écrit (à voir à la main)');
  }
  if (tA && seule(tA) && !acceptee) return { valeur: '', change: true, signal: '' };
  if (tA && dedans(tA)) return rien('« ' + tA + ' » a été retiré du calendrier mais reste dans la case' + (acceptee ? ' (absence acceptée dans l’appli ce jour-là)' : '') + ' : à retirer à la main si besoin');
  return rien();
}
// Le fond d'une case de jour sans code : gris un jour férié ; gris aussi un vendredi sans fabrication, pour l'atelier
function caFondBase_(jour, equipe, ferie) {
  const f = ferie ? ferie(jour) : '';
  if (f && f !== PS_VENDREDI) return CA_FOND.gris;
  if (f === PS_VENDREDI && plNorm_(equipe) === 'atelier') return CA_FOND.gris;
  return CA_FOND.blanc;
}
function caAide_(annee) {
  return 'CALENDRIER DES ABSENCES ' + annee + '-' + (annee + 1) + ' — les absences connues d’avance, tapées ici une fois : F Formation · E École · C Congés · R RTT · Rc Récupération · A Absent ; '
    + '½F pour une demi-journée (ou 1/2 F, F/2). La poignée de recopie marche. Jours gris : fériés (et vendredis sans fabrication, pour l’atelier). '
    + 'Une demande d’absence acceptée dans l’appli n’a pas à être tapée ici. N’insère pas de colonne.';
}

// ── AVEC LE SHEET ──
// Les lignes compilées, lues pour la prévision (pagAbsencesLues_) : [['calendrier', nom, du, au, durée, absence], …]
function cagLuLire_(ss) {
  const sh = ss.getSheetByName(CA_LU), o = { sh: sh, lignes: [], signature: '' };
  if (!sh) return o;
  const n = sh.getLastRow();
  if (n < 1) return o;
  const v = sh.getRange(1, 1, Math.min(n, 6000), 8).getValues();
  o.signature = plTexte_(v[0][7]);
  o.lignes = v.slice(1).filter(r => plTexte_(r[1])).map(r => r.slice(0, 6).map(c => (Object.prototype.toString.call(c) === '[object Date]' ? srIso_(c) : plTexte_(String(c)))));
  return o;
}
function cagLuEcrire_(ss, sh, lignes, signature) {
  if (!sh) {
    // (relecture) l'onglet créé devient actif : celui où travaille Franck le redevient
    let actif = null;
    try { actif = ss.getActiveSheet(); } catch (err) { actif = null; }
    sh = ss.insertSheet(CA_LU);
    try { sh.hideSheet(); } catch (err) { /* il sera caché par « Ranger les onglets » */ }
    try { if (actif) ss.setActiveSheet(actif); } catch (err) { /* rien */ }
  }
  const n = sh.getLastRow();
  if (n > 1) sh.getRange(2, 1, n - 1, 6).clearContent();
  sh.getRange(1, 1, 1, 8).setNumberFormat('@').setValues([CA_LU_TITRES.concat([signature])]);
  if (lignes.length) {
    if (sh.getMaxRows() < lignes.length + 1) sh.insertRowsAfter(sh.getMaxRows(), lignes.length + 1 - sh.getMaxRows());
    sh.getRange(2, 1, lignes.length, 6).setNumberFormat('@').setValues(lignes);
  }
  return sh;
}
// L'ordre des lignes compilées (pour comparer avant / après)
function caTrier_(lignes) {
  const cle = r => plNorm_(r[1]) + '|' + r[2] + '|' + r[3];
  return (lignes || []).slice().sort((a, b) => (cle(a) < cle(b) ? -1 : cle(a) > cle(b) ? 1 : 0));
}
// COMPILER tous les onglets d'année (la grille de la prévision va au-delà du 31 août). Rend { ancien, nouveau, change, lignes,
// signature, lu, inconnus, remarques, onglets, noms } — ancien / nouveau : les cartes avant / après. N'ÉCRIT RIEN : l'onglet compilé
// est écrit par cagAppliquer_, APRÈS les semaines (une exécution coupée en route recommence la fois suivante, rien n'est oublié).
// (relecture) Un onglet d'année ILLISIBLE (colonne insérée) garde ses absences déjà compilées : rien n'est retiré des semaines.
function cagCompiler_(ss) {
  const onglets = ss.getSheets().map(sh => ({ sh: sh, annee: caAnneeDeNom_(sh.getName()) })).filter(x => x.annee).sort((a, b) => a.annee - b.annee);
  const lu = cagLuLire_(ss), vide = { ancien: caCarte_(lu.lignes), nouveau: caCarte_(lu.lignes), change: false, lignes: lu.lignes, signature: lu.signature, lu: lu, inconnus: [], remarques: [], onglets: 0, noms: [] };
  if (!onglets.length && !lu.sh) return vide;
  const entrees = [], inconnus = [], remarques = [], brut = [], noms = [], gardees = [];
  onglets.forEach(x => {
    const n = x.sh.getLastRow(), m = x.sh.getLastColumn();
    const v = n >= 1 && m >= 1 ? x.sh.getRange(1, 1, n, m).getValues() : [];
    brut.push([x.annee, v.slice(CA_G.ligDates - 1).map(r => r.map(c => plTexte_(String(c))))]);
    const l = caLire_(v, x.annee);
    if (l.erreur) remarques.push('⚠ Onglet ' + x.sh.getName() + ' : ' + l.erreur + '.');
    if (l.illisible) { const b = caBornes_(x.annee); lu.lignes.filter(r => r[2] >= b.lundi && r[2] <= b.fin).forEach(r => gardees.push(r)); }
    l.entrees.forEach(e => entrees.push(e));
    l.inconnus.forEach(e => inconnus.push(e));
    l.noms.forEach(e => noms.push(e));
  });
  const signature = plEmpreinte_(JSON.stringify(brut)), lignes = caTrier_(caCompiles_(entrees).concat(gardees));
  const change = JSON.stringify(lignes) !== JSON.stringify(caTrier_(lu.lignes));
  return { ancien: caCarte_(lu.lignes), nouveau: caCarte_(lignes), change: change, lignes: lignes, signature: signature, lu: lu, inconnus: inconnus, remarques: remarques, onglets: onglets.length, noms: noms };
}
// ÉCRIRE dans les SEMAINES DÉJÀ CRÉÉES ce qui a changé dans le calendrier, à partir d'aujourd'hui (les jours passés ne bougent pas).
// Rend { ecrits, retires, signaux: [phrases], publiees: [onglets publiés modifiés] }.
function cagEcrireSemaines_(ss, ancien, nouveau, aujourdhui) {
  const res = { ecrits: 0, retires: 0, signaux: [], publiees: [] };
  const pareil = (a, b) => !!a && !!b && a.libelle === b.libelle && a.demi === b.demi, parLundi = {};
  const cles = {};
  Object.keys(ancien || {}).concat(Object.keys(nouveau || {})).forEach(k => { cles[k] = true; });
  Object.keys(cles).forEach(k => {
    const a = ancien[k], b = nouveau[k], x = a || b;
    if (pareil(a, b) || x.jour < aujourdhui) return;
    (parLundi[plLundi_(x.jour)] = parLundi[plLundi_(x.jour)] || []).push(k);
  });
  const lundis = Object.keys(parLundi).sort().filter(l => !!ss.getSheetByName(plNomOnglet_(l)));
  if (!lundis.length) return res;
  const listes = plgListes_(ss), acceptees = paAbsences_(pagLignesAbsences_(ss));
  lundis.forEach(lundi => {
    const sh = ss.getSheetByName(plNomOnglet_(lundi)), valeurs = sh.getRange(1, 1, sh.getLastRow(), PL_S.nbCol).getValues();
    let s = null;
    try { s = plLireSemaine_(valeurs); } catch (err) { s = null; }
    if (!s || s.lundi !== lundi) { res.signaux.push(sh.getName() + ' : semaine illisible, rien n’y est écrit'); return; }
    const lignes = {};
    parLundi[lundi].sort().forEach(k => {
      const a = ancien[k], b = nouveau[k], x = a || b, l = s.lignesDe[plNorm_(x.nom)];
      if (!l) { if (b) res.signaux.push(x.nom + ', ' + psJour_(x.jour) + ' : ' + (l === 0 ? 'son nom est deux fois dans la semaine' : 'il n’est pas dans la semaine ' + sh.getName()) + ' (« ' + caTexte_(b) + ' » pas écrit)'); return; }
      const col = PL_S.colJour1 + psJourSemaine_(x.jour), acc = acceptees[plNorm_(x.nom)] ? acceptees[plNorm_(x.nom)][x.jour] || '' : '';
      const r = caCase_(valeurs[l - 1][col - 1], a, b, acc);
      if (r.signal) res.signaux.push(x.nom + ', ' + psJour_(x.jour) + ' : ' + r.signal);
      if (!r.change) return;
      // juste avant d'écrire, la case est relue (le programme de publication écrit aussi les absences acceptées)
      const relue = sh.getRange(l, col).getValue();
      if (plMorceaux_(relue).join('\n') !== plMorceaux_(valeurs[l - 1][col - 1]).join('\n')) { res.signaux.push(x.nom + ', ' + psJour_(x.jour) + ' : la case vient de changer, rien n’y est écrit'); return; }
      valeurs[l - 1][col - 1] = r.valeur;
      plgEcrireRiches_(sh, valeurs, listes.index, l, l, col, col);
      lignes[l] = true;
      if (b) res.ecrits++; else res.retires++;
    });
    if (Object.keys(lignes).length) {
      const largeurs = plgLargeursJours_(sh);
      Object.keys(lignes).forEach(l => { const r = valeurs[Number(l) - 1]; try { sh.setRowHeight(Number(l), plHauteur_(plTexte_(r[PL_S.colMarque - 1]), r, largeurs)); } catch (err) { /* présentation seulement */ } });
      try { plgColorer_(sh, valeurs, listes); } catch (err) { console.error('calendrier, couleurs :', err && err.message); }
      if (s.publier) res.publiees.push(sh.getName());
    }
  });
  return res;
}
// UNE SEMAINE QUI VIENT D'ÊTRE CRÉÉE (« Créer la semaine suivante ») : les absences du calendrier y sont écrites AVANT que les
// placements de l'atelier soient versés. Une journée entière remplace le chantier recopié ; une demi-journée s'ajoute en tête.
function cagPoserSemaine_(ss, sh, listes) {
  const res = { ecrits: 0 }, c = cagAppliquer_(ss, plgAujourdhui_(), false);      // (relecture) les semaines déjà créées d'abord
  if (!Object.keys(c.nouveau).length) return res;
  const valeurs = sh.getRange(1, 1, sh.getLastRow(), PL_S.nbCol).getValues(), s = plLireSemaine_(valeurs), lignes = {};
  s.pose.concat(s.atelier).forEach(g => {
    const l = s.lignesDe[plNorm_(g.nom)];
    if (!l) return;
    const atelier = plTexte_(valeurs[l - 1][PL_S.colMarque - 1]) === PL_M.atelier;
    PL_JOURS.forEach((x, j) => {
      const jour = plDecaler_(s.lundi, j), a = c.nouveau[plNorm_(g.nom) + '|' + jour];
      if (!a) return;
      const col = PL_S.colJour1 + j, r = plAvecAbsence_(valeurs[l - 1][col - 1], a.demi ? 'matin' : 'journée', a.libelle, atelier);
      if (!r.change) return;
      valeurs[l - 1][col - 1] = r.valeur;
      plgEcrireRiches_(sh, valeurs, listes.index, l, l, col, col);
      lignes[l] = true; res.ecrits++;
    });
  });
  if (res.ecrits) {
    const largeurs = plgLargeursJours_(sh);
    Object.keys(lignes).forEach(l => { const r = valeurs[Number(l) - 1]; try { sh.setRowHeight(Number(l), plHauteur_(plTexte_(r[PL_S.colMarque - 1]), r, largeurs)); } catch (err) { /* présentation seulement */ } });
    try { plgColorer_(sh, valeurs, listes); } catch (err) { console.error('calendrier, couleurs :', err && err.message); }
  }
  return res;
}
// Les gars et leur équipe : SALARIÉS (tous), l'équipe lue dans la dernière semaine créée (jusqu'à la semaine prochaine)
function cagGars_(ss, aujourdhui) {
  const sal = pagSalaries_(ss), noms = Object.keys(sal.parNom).map(k => sal.parNom[k].nom), equipe = {};
  const max = plDecaler_(plLundi_(aujourdhui), 7), lundis = Object.keys(pagOngletsSemaine_(ss)).filter(l => l <= max).sort();
  if (lundis.length) {
    try {
      const s = plgLireSemaine_(ss.getSheetByName(plNomOnglet_(lundis[lundis.length - 1])));
      s.pose.forEach(g => { equipe[plNorm_(g.nom)] = 'Pose'; });
      s.atelier.forEach(g => { equipe[plNorm_(g.nom)] = 'Atelier'; });
      s.pose.concat(s.atelier).forEach(g => { if (!noms.some(n => plNorm_(n) === plNorm_(g.nom))) noms.push(g.nom); });
    } catch (err) { console.error('calendrier, équipes :', err && err.message); }
  }
  return { noms: noms, equipe: equipe, connus: sal.parNom };
}
// LA PRÉSENTATION d'un onglet d'année : titres, dates, fonds (codes et jours gris), liste de choix, largeurs, lignes figées
function cagPresenter_(ss, sh, annee) {
  const b = caBornes_(annee), nbJ = b.jours.length, nbCol = CA_G.colJour1 - 1 + nbJ;
  if (sh.getMaxColumns() < nbCol) sh.insertColumnsAfter(sh.getMaxColumns(), nbCol - sh.getMaxColumns());
  const n = Math.max(sh.getLastRow(), CA_G.ligDates);
  sh.getRange(1, 1, n, nbCol).setNumberFormat('@');
  sh.getRange(CA_G.ligTitre, 1).setValue(caAide_(annee));
  sh.getRange(CA_G.ligSemaines, 1, 2, nbCol).setValues([['Gars', 'Équipe'].concat(b.jours.map(caSemaine_)), ['', ''].concat(b.jours.map(caEtiquette_))]);
  sh.getRange(1, 1, CA_G.ligDates, nbCol).setBackground(CA_FOND.tete).setFontWeight('bold');
  if (n >= CA_G.lig1) {
    const ferie = pagFerie_(ss), v = sh.getRange(CA_G.lig1, 1, n - CA_G.lig1 + 1, nbCol).getValues();
    sh.getRange(CA_G.lig1, CA_G.colJour1, v.length, nbJ).setBackgrounds(v.map(r => b.jours.map((j, k) => { const c = caCode_(r[CA_G.colJour1 - 1 + k]); return c && !c.inconnu ? c.fond : caFondBase_(j, r[CA_G.colEquipe - 1], ferie); })));
    const liste = CA_CODES.map(c => c.code).concat(CA_CODES.map(c => '½' + c.code));
    sh.getRange(CA_G.lig1, CA_G.colJour1, v.length, nbJ).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(liste, true).setAllowInvalid(true).build());
  }
  try {
    sh.setColumnWidth(CA_G.colNom, CA_LARGEURS.nom); sh.setColumnWidth(CA_G.colEquipe, CA_LARGEURS.equipe);
    sh.setColumnWidths(CA_G.colJour1, nbJ, CA_LARGEURS.jour);
    sh.getRange(CA_G.ligSemaines, CA_G.colJour1, n - CA_G.ligSemaines + 1, nbJ).setHorizontalAlignment('center');
    if (sh.getFrozenRows() !== CA_G.ligDates) sh.setFrozenRows(CA_G.ligDates);
    sh.setFrozenColumns(CA_G.colEquipe);
  } catch (err) { console.error('calendrier, présentation :', err && err.message); }
}
// CRÉER OU COMPLÉTER l'onglet d'une année : les gars de SALARIÉS qui manquent sont ajoutés en bas (rien n'est jamais retiré) ; un nom
// qui n'est plus dans SALARIÉS est signalé (note sur son nom). Rend { sh, cree, ajoutes: [noms], orphelins: [noms] }.
function cagCompleter_(ss, annee, aujourdhui) {
  const nom = caNomOnglet_(annee), gars = cagGars_(ss, aujourdhui);
  let sh = ss.getSheetByName(nom), cree = false;
  if (!sh) { sh = ss.insertSheet(nom); cree = true; }
  // (relecture) des dates décalées (une colonne insérée) ne sont JAMAIS réécrites à leur place : les codes tomberaient sur d'autres jours
  else if (sh.getLastRow() >= CA_G.ligDates && caLire_(sh.getRange(1, 1, CA_G.ligDates, Math.max(1, sh.getLastColumn())).getValues(), annee).illisible) {
    throw new Error('dans l’onglet ' + nom + ', les dates de la ligne 3 ne sont plus à leur place (une colonne insérée ou supprimée ?). Annule ta dernière action (Ctrl+Z), ou supprime la colonne en trop, puis relance ce menu. Rien n’a été modifié');
  }
  const n = sh.getLastRow(), deja = n >= CA_G.lig1 ? sh.getRange(CA_G.lig1, 1, n - CA_G.lig1 + 1, 2).getValues() : [];
  const ajoutes = gars.noms.filter(x => !deja.some(r => plNorm_(r[0]) === plNorm_(x)));
  const debut = Math.max(n + 1, CA_G.lig1);
  if (ajoutes.length) {
    if (sh.getMaxRows() < debut + ajoutes.length) sh.insertRowsAfter(sh.getMaxRows(), debut + ajoutes.length - sh.getMaxRows());
    sh.getRange(debut, 1, ajoutes.length, 2).setNumberFormat('@').setValues(ajoutes.map(x => [x, gars.equipe[plNorm_(x)] || '']));
  }
  // une équipe vide est complétée ; un nom inconnu de SALARIÉS est signalé
  const orphelins = [];
  deja.forEach((r, i) => {
    const k = plNorm_(r[0]);
    if (!k) return;
    if (!plTexte_(r[1]) && gars.equipe[k]) sh.getRange(CA_G.lig1 + i, CA_G.colEquipe).setValue(gars.equipe[k]);
    const connu = !!gars.connus[k] || gars.noms.some(x => plNorm_(x) === k);
    if (!connu) orphelins.push(plTexte_(r[0]));
    try { sh.getRange(CA_G.lig1 + i, CA_G.colNom).setNote(connu ? '' : 'Ce nom n’est plus dans SALARIÉS ni dans la dernière semaine. S’il a été renommé, renomme-le ici aussi : ses dates ne comptent que sous le nom écrit dans les semaines.'); }
    catch (err) { /* note seulement */ }
  });
  cagPresenter_(ss, sh, annee);
  return { sh: sh, cree: cree, ajoutes: ajoutes, orphelins: orphelins };
}
// LE MENU « Calendrier des absences » (suivante : l'année scolaire suivante)
function cagMenu_(ss, ui, suivante) {
  const aujourdhui = plgAujourdhui_(), annee = caAnneeDe_(aujourdhui) + (suivante ? 1 : 0), nom = caNomOnglet_(annee);
  if (suivante && ss.getSheetByName(nom)) {
    ss.setActiveSheet(ss.getSheetByName(nom));
    ui.alert('Calendrier des absences', 'L’onglet ' + nom + ' existe déjà : je te l’ai ouvert. Rien n’a été modifié.', ui.ButtonSet.OK);
    return { ok: true, deja: true };
  }
  const x = cagCompleter_(ss, annee, aujourdhui), r = cagAppliquer_(ss, aujourdhui, true);
  try { if (typeof oggRanger_ === 'function') oggRanger_(ss, aujourdhui, { actif: nom }); } catch (err) { console.error('calendrier, onglets :', err && err.message); }
  ss.setActiveSheet(x.sh);
  const lignes = [(x.cree ? 'L’onglet ' + nom + ' est créé' : 'L’onglet ' + nom + ' est à jour') + (x.ajoutes.length ? ', avec ' + x.ajoutes.length + ' gars ajouté(s) : ' + x.ajoutes.join(', ') : '') + '.']
    .concat(x.orphelins.length ? ['⚠ Plus dans SALARIÉS : ' + x.orphelins.join(', ') + ' (leurs dates sont gardées ; s’ils ont été renommés, renomme-les ici aussi).'] : [])
    .concat(r.lignes);
  if (x.cree) lignes.push('Tape les absences connues d’avance : F Formation, E École, C Congés, R RTT, Rc Récupération, A Absent ; ½F pour une demi-journée.'
    + (suivante ? ' Les dates de l’année d’avant ne sont pas recopiées (elles changent chaque année).' : ''));
  ui.alert('Calendrier des absences', lignes.join('\n\n'), ui.ButtonSet.OK);
  return { ok: true, cree: x.cree, ajoutes: x.ajoutes, orphelins: x.orphelins };
}
// COMPILER, ÉCRIRE DANS LES SEMAINES, et (recalcul) refaire la charge de PRÉVISION ATELIER. Sous le verrou de celui qui appelle.
// Rend { change, ecrits, retires, lignes: [phrases à dire] }.
function cagAppliquer_(ss, aujourdhui, recalcul) {
  const c = cagCompiler_(ss), w = c.change ? cagEcrireSemaines_(ss, c.ancien, c.nouveau, aujourdhui) : { ecrits: 0, retires: 0, signaux: [], publiees: [] };
  if ((c.change || c.lu.signature !== c.signature) && (c.onglets || c.lu.sh)) cagLuEcrire_(ss, c.lu.sh, c.lignes, c.signature);
  // (relecture) une charge restée à refaire (dernière frappe d'une rafale sans verrou) est refaite aussi
  let aRefaire = false;
  try { aRefaire = PropertiesService.getDocumentProperties().getProperty(CA_A_REFAIRE) === '1'; } catch (err) { aRefaire = false; }
  if ((c.change || aRefaire) && recalcul && ss.getSheetByName(SR_ONGLETS.series)) {
    try { srgCalculer_(ss, aujourdhui); PropertiesService.getDocumentProperties().deleteProperty(CA_A_REFAIRE); } catch (err) { console.error('calendrier, recalcul :', err && err.message); }
  }
  const lignes = c.remarques.slice();
  if (c.inconnus.length) lignes.push('⚠ Pas un code (pas compté) : ' + c.inconnus.slice(0, 4).map(i => '« ' + i.texte + ' » (' + i.nom + ', ' + psJour_(i.jour) + ')').join(' ; ')
    + (c.inconnus.length > 4 ? ' ; … (' + c.inconnus.length + ' en tout)' : '') + '. Codes : F, E, C, R, Rc, A, ou ½F pour une demi-journée.');
  if (w.ecrits || w.retires) lignes.push('Semaines déjà créées : ' + w.ecrits + ' jour(s) écrit(s)' + (w.retires ? ', ' + w.retires + ' retiré(s)' : '') + '.');
  if (w.signaux.length) lignes.push('⚠ ' + w.signaux.slice(0, 4).join(' ;\n⚠ ') + (w.signaux.length > 4 ? ' ;\n… (' + w.signaux.length + ' en tout)' : '') + '.');
  if (w.publiees.length) lignes.push('Semaine déjà publiée modifiée (' + w.publiees.join(', ') + ') : recoche « Publier » pour l’envoyer aux gars.');
  return { change: c.change, ecrits: w.ecrits, retires: w.retires, lignes: lignes, nouveau: c.nouveau };
}
// UNE FRAPPE DANS UN ONGLET D'ANNÉE (onEdit) : les codes sont écrits proprement et colorés tout de suite ; puis, sous le verrou, la
// compilation et l'écriture dans les semaines. La charge de PRÉVISION ATELIER (7 à 8 secondes) n'est refaite que par la DERNIÈRE
// frappe d'une rafale (celle d'avant la laisse à faire). Rend un mot qui dit ce qui s'est passé (pour les tests).
function cagSurEdition_(ss, sh, plage) {
  const annee = caAnneeDeNom_(sh.getName());
  if (!annee) return '';
  const dire = m => { try { ss.toast(m, 'Calendrier des absences', 10); } catch (err) { /* rien */ } };
  const aujourdhui = plgAujourdhui_(), b = caBornes_(annee), props = PropertiesService.getDocumentProperties();
  const marque = new Date().getTime() + '_' + Math.floor(Math.random() * 1000000);
  try { props.setProperty(CA_FRAPPE, marque); } catch (err) { /* la charge sera refaite à la frappe suivante */ }
  // 1. LES CODES DE LA SAISIE (avant le verrou : l'affichage suit tout de suite)
  const l1 = plage.getRow(), c1 = plage.getColumn(), lA = Math.max(l1, CA_G.lig1), lB = l1 + plage.getNumRows() - 1;
  const cA = Math.max(c1, CA_G.colJour1), cB = Math.min(c1 + plage.getNumColumns() - 1, CA_G.colJour1 + b.jours.length - 1);
  if (lB >= lA && cB >= cA) {
    try {
      const zone = sh.getRange(lA, cA, lB - lA + 1, cB - cA + 1), v = zone.getValues(), eq = sh.getRange(lA, CA_G.colEquipe, lB - lA + 1, 1).getValues(), ferie = pagFerie_(ss);
      let propre = false;
      const fonds = v.map((r, i) => r.map((x, k) => {
        const jour = b.jours[cA - CA_G.colJour1 + k], c = caCode_(x);
        if (c && !c.inconnu && c.propre !== x) { r[k] = c.propre; propre = true; }
        return c && !c.inconnu ? c.fond : caFondBase_(jour, eq[i][0], ferie);
      }));
      if (propre) zone.setValues(v);
      zone.setBackgrounds(fonds);
    } catch (err) { console.error('calendrier, codes :', err && err.message); }
  }
  // 2. SOUS LE VERROU
  const verrou = LockService.getDocumentLock();
  if (!verrou.tryLock(8000)) {      // (relecture) 8 s au plus : il reste le temps de compiler, d'écrire et de refaire la charge
    try { props.setProperty(CA_A_REFAIRE, '1'); } catch (err) { /* rien */ }
    dire('Le planning est occupé : ta saisie est gardée dans le calendrier ; elle sera prise en compte à ta prochaine saisie ici, ou avec « Vérifier l’atelier ».');
    return 'occupé';
  }
  try {
    const r = cagAppliquer_(ss, aujourdhui, false);
    let gauche = null;
    try { gauche = typeof pagViderFileG_ === 'function' ? pagViderFileG_(ss, aujourdhui) : null; } catch (err) { console.error('calendrier, saisies de la prévision en attente :', err && err.message); }
    let derniere = true, aRefaire = r.change || !!(gauche && gauche.lourd);
    try { derniere = props.getProperty(CA_FRAPPE) === marque; aRefaire = aRefaire || props.getProperty(CA_A_REFAIRE) === '1'; } catch (err) { /* rien */ }
    let recalcule = false;
    if (aRefaire && (derniere || (gauche && gauche.lourd)) && ss.getSheetByName(SR_ONGLETS.series)) {
      // (planning 1.22) les rectangles des saisies de la prévision écrites ici : leur gris « reçue » s'en va avec ce dessin
      try { srgCalculer_(ss, aujourdhui, gauche && gauche.lourd ? { saisie: gauche.rects } : undefined); recalcule = true; props.deleteProperty(CA_A_REFAIRE); } catch (err) { console.error('calendrier, recalcul :', err && err.message); }
    } else if (aRefaire) { try { props.setProperty(CA_A_REFAIRE, '1'); } catch (err) { /* rien */ } }
    const lignes = r.lignes.slice();
    if (gauche && gauche.refus.length) lignes.push(PA_ONGLETS.prevision + ', pas pris : ' + gauche.refus.slice(0, 3).join(' ; ') + '.');
    if (r.change && !lignes.length) lignes.push('Calendrier pris en compte' + (recalcule ? ' (la charge de ' + PA_ONGLETS.prevision + ' est refaite).' : '.'));
    if (lignes.length) dire(lignes.join('\n'));
    return recalcule ? 'recalculé' : (r.change ? 'compilé' : 'rien');
  } finally { verrou.releaseLock(); }
}
// « Vérifier l'atelier » et l'ouverture du Sheet : le calendrier est recompilé ; un onglet d'année terminée depuis plus de 12 mois
// est signalé (il n'est jamais supprimé par le programme). Rend [phrases].
function cagVerifier_(ss, aujourdhui) {
  const r = cagAppliquer_(ss, aujourdhui, false), lignes = r.lignes.map(x => (/^⚠/.test(x) ? x : '• ' + x));
  const limite = plDecaler_(aujourdhui, -Math.round(CA_GARDER_MOIS * 30.5));
  ss.getSheets().forEach(sh => {
    const a = caAnneeDeNom_(sh.getName());
    if (a && caBornes_(a).fin < limite) lignes.push('⚠ L’onglet ' + sh.getName() + ' est terminé depuis plus de ' + CA_GARDER_MOIS + ' mois : supprime-le (données personnelles), clic droit sur l’onglet → Supprimer.');
  });
  return { change: r.change, lignes: lignes };
}

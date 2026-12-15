// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — lot 19 : PLACER UNE SÉRIE DEPUIS LA CHARGE (demande de Franck du 09/12/2026)
// Menu « Planning Loué » → « Placer une série… » : une série, un gars de l'atelier, un jour de début. Le programme calcule
// d'abord SANS RIEN ÉCRIRE, montre les jours qu'il va remplir, et n'écrit qu'après le « Oui ».
// LES CASES DU PLANNING RESTENT LA SEULE VÉRITÉ pour une semaine créée. Le reste à placer d'une série est toujours recalculé
// d'après les cases (jours prévus − jours placés), comme la charge ; ce qui est écrit ici se corrige à la main.
// Règles :
//   - le nombre de jours = le « Reste à placer » de la série (colonne de SÉRIES), recalculé juste avant ;
//   - dans la case : la tâche puis la série, comme la frappe « hui b12 » (« Huisseries » / « B0012 Huiss. 901 ») quand le type de
//     la série est une tâche de la liste ; sinon la ligne de la série seule. Dans une case déjà occupée (solution B), la série est
//     écrite AU-DESSUS de ce qui y était : un texte déjà là ne devient jamais le titre de la série (il reste un autre travail) ;
//   - sautés : samedi, dimanche, jours fériés (calendrier français, calculé ; le lundi de Pentecôte selon le réglage
//     « Lundi de Pentecôte travaillé » de RÉGLAGES ATELIER), et toute case qui porte une absence entière ;
//   - une demi-absence : la série est ajoutée, elle compte pour la part de journée qui reste ;
//   - une case déjà occupée par un autre travail : sautée (solution A), ou la série y est ajoutée comme un bloc de plus
//     (solution B : la journée est partagée à parts égales, pour les autres séries de la case aussi) — au choix à chaque fois ;
//   - une case qui contient déjà cette série n'est ni réécrite ni recomptée (elle est déjà dans les jours placés) ;
//   - la semaine suivante est utilisée si son onglet existe ; sinon (planning 1.6) le jour est GARDÉ dans l'onglet technique
//     « PLACEMENTS À VENIR » et sera écrit dans la semaine à sa création. La commande ne crée pas de semaine ;
//   - lancée depuis l'onglet PRÉVISION ATELIER : la série est celle de la ligne, le premier jour celui de la case ; si plusieurs
//     cases de jours sont sélectionnées, ce sont ces jours-là qui sont remplis (PrevisionSaisie.gs) ;
//   - jamais dans le passé ; 30 cases et 16 semaines au plus ; chaque case est relue juste avant d'être écrite.
// Les fonctions « ps…_ » sont des règles (aucun service de Google) ; les fonctions « psg…_ » touchent au Sheet.
// Ce fichier n'est QUE dans le programme du planning.
// ═══════════════════════════════════════════════════════════════════════════════
const PS_VERSION = 'Placer une série 1.0';
const PS_MAX = { cases: 30, semaines: 16, blocs: 3, jours: 120 };   // blocs : au-delà, une case n'est plus lisible sur l'affiche

// ══════════════════════════════════════════════════════════
// LES RÈGLES (aucun service de Google)
// ══════════════════════════════════════════════════════════
// (planning 1.6 : psJourSemaine_, psJour_, psPaques_ et psFerie_ sont dans Prevision.gs, commun aux deux programmes)
// Le gars tapé : son nom entier, ou son début s'il ne désigne qu'un gars de l'atelier → { nom } ou { erreur }
function psGars_(saisie, noms) {
  const t = plNorm_(saisie), liste = (noms || []).filter(Boolean);
  if (!t) return { erreur: 'aucun nom' };
  const exact = liste.filter(n => plNorm_(n) === t);
  if (exact.length === 1) return { nom: exact[0] };
  const debut = liste.filter(n => plNorm_(n).indexOf(t) === 0);
  if (debut.length === 1) return { nom: debut[0] };
  return { erreur: debut.length > 1 ? '« ' + plTexte_(saisie) + ' » désigne plusieurs gars (' + debut.join(', ') + ') : écris un nom plus long'
    : '« ' + plTexte_(saisie).slice(0, 30) + ' » n’est pas un gars de l’atelier (' + liste.join(', ') + ')' };
}
// Le jour de début : vide = le prochain jour ouvré APRÈS aujourd'hui ; « 24/11 » (l'année : celle qui vient) ; « 24/11/2026 ».
// Jamais dans le passé. → { iso } ou { erreur }
function psDate_(saisie, aujourdhui, o) {
  const t = plTexte_(saisie);
  if (!t) { let d = plDecaler_(aujourdhui, 1); while (psJourSemaine_(d) > 4 || psFerie_(d, o)) d = plDecaler_(d, 1); return { iso: d }; }
  const m = /^(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{4}|\d{2}))?$/.exec(t);
  if (!m) return { erreur: '« ' + t.slice(0, 20) + ' » n’est pas une date (exemple : 24/11)' };
  const jour = Number(m[1]), mois = Number(m[2]);
  let annee = m[3] ? Number(m[3].length === 2 ? '20' + m[3] : m[3]) : Number(aujourdhui.slice(0, 4));
  const iso = a => a + '-' + plDeux_(mois) + '-' + plDeux_(jour);
  const vraie = x => plEstIso_(x) && plIso_(plDate_(x)) === x;
  if (!vraie(iso(annee))) return { erreur: '« ' + t + ' » n’est pas une date du calendrier' };
  // « 05/01 » tapé en novembre : janvier prochain ; « 18/11 » tapé le 19/11 : c'est hier, pas l'an prochain
  if (!m[3] && iso(annee) < aujourdhui && (plDate_(aujourdhui) - plDate_(iso(annee))) / 86400000 > 180) annee++;
  const d = iso(annee);
  if (!vraie(d)) return { erreur: '« ' + t + ' » n’est pas une date du calendrier' };
  if (d < aujourdhui) return { erreur: 'le ' + t + ' est déjà passé : la commande ne place rien dans le passé' };
  if (psJourSemaine_(d) > 4) return { erreur: 'le ' + t + ' est un ' + (psJourSemaine_(d) === 5 ? 'samedi' : 'dimanche') };
  if (psFerie_(d, o) === PS_VENDREDI) return { erreur: 'le ' + t + ' est un vendredi : pas de fabrication le vendredi (réglage « ' + PV_REGLAGE_VENDREDI + ' » de RÉGLAGES ATELIER)' };
  return { iso: d };
}
// LE PLACEMENT, sans rien écrire.
//   o = { numero, jours (le reste à placer, > 0), gars, debut (iso), mode ('sauter' ou 'ajouter'),
//         semaines: { lundi: semaine lue (plLireSemaine_), ou { illisible: true } ; absente : pas de clé }, registre }
// Rend { cases: [{ lundi, jour, ligne, colonne, avant, partage, part }], sautes: { absences, feries, occupees }, deja, reste, arret }.
// La part d'une case est celle que comptera la charge (pvCase_) : (1 − absence) ÷ nombre de blocs de la case.
function psPlan_(o) {
  const cases = [], sautes = { absences: [], feries: [], occupees: [] }, vues = {};
  let reste = o.jours, jour = o.debut, arret = '', deja = 0, n = 0;
  for (; n < PS_MAX.jours && reste > 0.01; n++, jour = plDecaler_(jour, 1)) {
    const j = psJourSemaine_(jour);
    if (j > 4) continue;
    const lundi = plDecaler_(jour, -j), nom = plNomOnglet_(lundi), s = o.semaines[lundi];
    if (!vues[lundi] && Object.keys(vues).length >= PS_MAX.semaines) { arret = 'la commande ne va pas au-delà de ' + PS_MAX.semaines + ' semaines'; break; }
    vues[lundi] = true;
    if (!s) { arret = 'la semaine ' + nom + ' n’existe pas encore : crée-la (menu « Créer la semaine suivante »), puis relance la commande'; break; }
    if (s.illisible) { arret = 'l’onglet ' + nom + ' n’est pas lisible (menu « Vérifier la semaine »)'; break; }
    const g = (s.atelier || []).filter(x => plNorm_(x.nom) === plNorm_(o.gars)), ligne = s.lignesDe ? s.lignesDe[plNorm_(o.gars)] : 0;
    if (g.length !== 1 || !ligne) { arret = o.gars + (g.length > 1 || (g.length === 1 && ligne === 0) ? ' est écrit deux fois dans' : ' n’est pas dans l’atelier de') + ' la semaine ' + nom; break; }
    const ferme = psFerie_(jour, o);
    if (ferme === PS_VENDREDI) continue;                       // un vendredi sans fabrication (réglage) : sauté sans le dire, c'est la règle de chaque semaine
    if (ferme) { sautes.feries.push(jour); continue; }
    const avant = g[0].jours[j], c = pvCase_(avant, o.registre);
    if (c.absence >= 1) { sautes.absences.push(jour); continue; }
    // (planning 1.19) une absence du calendrier (ou acceptée) pas encore écrite dans la case — case déjà remplie : jamais écrasée
    const abs = o.absences && o.absences[plNorm_(o.gars)] ? o.absences[plNorm_(o.gars)][jour] : '';
    if (abs && abs.indexOf(PL_PARTS[2]) !== 0) { sautes.absences.push(jour); continue; }
    if (c.series.indexOf(o.numero) > -1) { deja++; continue; }                              // déjà comptée dans les jours placés
    const blocs = c.series.length + (c.autre ? 1 : 0);
    if (blocs && (o.mode !== 'ajouter' || blocs >= PS_MAX.blocs)) { sautes.occupees.push(jour); continue; }
    if (cases.length >= PS_MAX.cases) { arret = 'la commande n’écrit pas plus de ' + PS_MAX.cases + ' cases à la fois'; break; }
    const part = (1 - c.absence) / (blocs + 1);
    cases.push({ lundi: lundi, jour: jour, ligne: ligne, colonne: PL_S.colJour1 + j, avant: plMorceaux_(avant).join('\n'), partage: blocs > 0, part: pvCentieme_(part) });
    reste -= part;
  }
  if (!arret && reste > 0.01) arret = 'aucun jour libre trouvé dans les ' + PS_MAX.jours + ' jours qui suivent';
  return { cases: cases, sautes: sautes, deja: deja, reste: reste > 0.01 ? pvCentieme_(reste) : 0, arret: arret };
}
// Un plan, en clair : « mar. 24/11, mer. 25/11 (partagée), jeu. 26/11 — 3 case(s) »
function psTextePlan_(plan) {
  if (!plan.cases.length) return 'aucune case';
  return plan.cases.map(c => psJour_(c.jour) + (c.partage ? ' (partagée)' : '')).join(', ') + ' — ' + plan.cases.length + ' case(s)';
}
// Ce que le plan saute ou laisse, en clair (une ligne par raison ; '' s'il n'y a rien à dire)
function psTexteSautes_(plan) {
  const l = [], liste = t => t.slice(0, 8).map(psJour_).join(', ') + (t.length > 8 ? '…' : '');
  if (plan.sautes.feries.length) l.push('Férié(s) sauté(s) : ' + liste(plan.sautes.feries) + '.');
  if (plan.sautes.absences.length) l.push('Absence(s) sautée(s) : ' + liste(plan.sautes.absences) + '.');
  if (plan.sautes.occupees.length) l.push('Case(s) occupée(s) laissée(s) : ' + liste(plan.sautes.occupees) + '.');
  if (plan.deja) l.push('La série est déjà dans ' + plan.deja + ' case(s) de ce gars : elles ne sont pas touchées.');
  if (plan.arret) l.push('Arrêt : ' + plan.arret + '. Il restera ' + pvFr_(plan.reste) + ' jour(s) à placer.');
  return l.join('\n');
}

// ══════════════════════════════════════════════════════════
// DANS LE SHEET
// ══════════════════════════════════════════════════════════
// (la commande du menu, menuPlacerSerie, est dans Planning.gs avec les autres)
// Ce que dit l'endroit où se trouve le curseur : { numero } sur une ligne de SÉRIES ; { gars, jour } sur la case d'un gars de l'atelier
function psgCurseur_(ss) {
  const r = {};
  try {
    // planning 1.6 : depuis PRÉVISION ATELIER, la ligne donne la série et la case donne le jour (ou les jours sélectionnés)
    if (typeof pagCurseur_ === 'function' && ss.getActiveSheet().getName() === PA_ONGLETS.prevision) return pagCurseur_(ss);
    const sh = ss.getActiveSheet(), cel = sh.getActiveCell(), l = cel.getRow(), c = cel.getColumn(), lundi = plLundiDeNom_(sh.getName());
    if (sh.getName() === SR_ONGLETS.series && l >= 2) { const lu = srLireNumero_(sh.getRange(l, SR_C.numero).getValue()); if (lu && !lu.reste) r.numero = lu.numero; }
    else if (lundi && l >= PL_S.lig1 && c >= PL_S.colJour1 && c <= PL_S.colJour1 + 4 && plTexte_(sh.getRange(l, PL_S.colMarque).getValue()) === PL_M.atelier) {
      r.gars = plTexte_(sh.getRange(l, PL_S.colNom).getValue()); r.jour = plDecaler_(lundi, c - PL_S.colJour1);
    }
  } catch (err) { /* pas de curseur lisible : la commande pose ses questions */ }
  return r;
}
// Les semaines à partir d'un lundi : { lundi: semaine lue | { illisible: true } } (16 au plus). aVenir = { lundi: semaine pas
// encore créée, fabriquée d'après PLACEMENTS À VENIR } (planning 1.6) ; sans elle, on s'arrête au premier onglet qui manque.
function psgSemaines_(ss, lundi, aVenir) {
  const o = {};
  for (let i = 0, l = lundi; i < PS_MAX.semaines; i++, l = plDecaler_(l, 7)) {
    const sh = ss.getSheetByName(plNomOnglet_(l));
    if (sh) { try { o[l] = plgLireSemaine_(sh); } catch (err) { o[l] = { illisible: true }; } continue; }
    if (!aVenir || !aVenir[l]) break;
    o[l] = aVenir[l];
  }
  return o;
}
function psgPlacer_(ss, ui) {
  const T = 'Placer une série', dire = m => { ui.alert(T, m, ui.ButtonSet.OK); return { ok: false, message: m }; };
  const aujourdhui = plgAujourdhui_();
  if (!srgRegistre_(ss)) return dire('Les séries d’atelier ne sont pas installées dans ce planning.');
  // 1. Le calcul habituel d'abord : le reste à placer est celui des cases, à l'instant
  const calcul = srgCalculer_(ss, aujourdhui);
  if (calcul && calcul.remarques.some(x => /a bougé/.test(x))) return dire('Le registre des séries vient de bouger : relance la commande dans un instant.');
  const reg = srgRegistre_(ss), listes = plgListes_(ss), curseur = psgCurseur_(ss);
  // planning 1.6 : plusieurs cases de jours sélectionnées dans la ligne d'une série de PRÉVISION ATELIER → ces jours-là
  if (curseur.jours && typeof pagPlacerSelection_ === 'function') return pagPlacerSelection_(ss, ui, curseur);
  const reglages = pvgReglages_(ss), feries = { pentecoteTravaille: reglages.pentecoteTravaille === true, vendrediFerme: reglages.vendrediFerme === true };
  const cel = (r, c) => r[c - 1];
  // Le reste à placer est recalculé ici (jours prévus − jours placés) : la colonne « Reste à placer » n'est qu'un affichage
  const lireSeries = registre => registre.lignes.map(r => ({ r: r, lu: srLireNumero_(cel(r, SR_C.numero)) })).filter(x => x.lu && !x.lu.reste).map(x => {
    const jours = pvNombre_(cel(x.r, SR_P.jours)), places = pvNombre_(cel(x.r, SR_P.places)) || 0;
    return { numero: x.lu.numero, chantier: plTexte_(cel(x.r, SR_C.chantier)), type: plTexte_(cel(x.r, SR_C.type)), etat: plNorm_(cel(x.r, SR_C.etat)), etatEcrit: plTexte_(cel(x.r, SR_C.etat)),
      jours: jours, places: places, reste: jours === null ? null : Math.max(0, pvCentieme_(jours - places)), pourquoi: plTexte_(cel(x.r, SR_P.heures)) };
  });
  const ouvertes = lireSeries(reg);
  const fermes = [SR_ETATS.faite, SR_ETATS.annulee, SR_ETATS.aValider].map(plNorm_);
  // 2. La série
  let numero = curseur.numero || '';
  if (!numero) {
    const aPlacer = ouvertes.filter(s => fermes.indexOf(s.etat) < 0 && (s.reste === null || s.reste > 0)).slice(0, 12)
      .map(s => s.numero + ' ' + s.chantier.slice(0, 22) + (s.reste === null ? ' (sans jours prévus)' : ' (reste ' + pvFr_(s.reste) + ' j)'));
    const rep = ui.prompt(T, 'Quelle série ? Son numéro (exemple : b12).' + (aPlacer.length ? '\n\nÀ placer :\n' + aPlacer.join('\n') : ''), ui.ButtonSet.OK_CANCEL);
    if (rep.getSelectedButton() !== ui.Button.OK) return null;
    const lu = srLireNumero_(rep.getResponseText());
    if (!lu || lu.reste) return dire('« ' + plTexte_(rep.getResponseText()).slice(0, 20) + ' » n’est pas un numéro de série (exemple : b12).');
    numero = lu.numero;
  }
  const serie = ouvertes.filter(s => s.numero === numero)[0];
  if (!serie) return dire('La série ' + numero + ' n’est pas dans l’onglet ' + SR_ONGLETS.series + '.');
  if (fermes.indexOf(serie.etat) > -1) return dire('La série ' + numero + ' est « ' + serie.etatEcrit + ' » : elle ne se place pas.');
  let jours = serie.reste;
  if (serie.jours === null) {
    // sans heures prévues, pas de jours : Franck donne le nombre de jours pour cette fois (rien n'est mémorisé)
    const rep = ui.prompt(T, 'La série ' + numero + ' n’a pas de jours prévus' + (/^\?/.test(serie.pourquoi) ? ' (' + serie.pourquoi.slice(2, 90) + ')' : '')
      + '.\n\nCombien de jours veux-tu placer cette fois ? (exemple : 2 ou 2,5)', ui.ButtonSet.OK_CANCEL);
    if (rep.getSelectedButton() !== ui.Button.OK) return null;
    jours = pvNombre_(rep.getResponseText());
    if (jours === null || jours <= 0 || jours > PS_MAX.cases) return dire('« ' + plTexte_(rep.getResponseText()).slice(0, 12) + ' » n’est pas un nombre de jours (entre 0,5 et ' + PS_MAX.cases + ').');
  } else if (!(jours > 0)) {
    return dire('La série ' + numero + ' est déjà placée en entier (' + pvFr_(serie.places) + ' jour(s) placé(s) pour ' + pvFr_(serie.jours) + ' prévu(s)).\n\nPour ajouter des jours, écris-les dans les cases à la main.');
  }
  // 3. Le jour de début, puis le gars (connus tous les deux si le curseur est sur la case d'un gars de l'atelier)
  const passee = !!curseur.jour && curseur.jour < aujourdhui;      // une case passée : le gars est gardé, le jour est demandé
  let debut = passee ? '' : (curseur.jour || '');
  if (!debut) {
    const rep = ui.prompt(T, (passee ? 'La case choisie (' + psJour_(curseur.jour) + ') est déjà passée : la commande ne place rien dans le passé.\n\n' : '')
      + 'À partir de quel jour ? (exemple : 24/11 — vide : le prochain jour ouvré)', ui.ButtonSet.OK_CANCEL);
    if (rep.getSelectedButton() !== ui.Button.OK) return null;
    const d = psDate_(rep.getResponseText(), aujourdhui, feries);
    if (d.erreur) return dire('Pas fait : ' + d.erreur + '.');
    debut = d.iso;
  }
  // planning 1.6 : les semaines pas encore créées (après la semaine en cours) sont fabriquées d'après PLACEMENTS À VENIR
  const lu = typeof pagLire_ === 'function' ? pagLire_(ss, aujourdhui) : null, aVenir = {};
  if (lu) lu.lues.semaines.forEach(s => { if (s.virtuelle) aVenir[s.lundi] = s; });
  const semaines = psgSemaines_(ss, plLundi_(debut), aVenir), premiere = semaines[plLundi_(debut)];
  if (!premiere) return dire('La semaine ' + plNomOnglet_(plLundi_(debut)) + ' n’existe pas encore : crée-la (menu « Créer la semaine suivante »), puis relance la commande.');
  if (premiere.illisible) return dire('L’onglet ' + plNomOnglet_(plLundi_(debut)) + ' n’est pas lisible : menu « Vérifier la semaine ».');
  const noms = premiere.atelier.map(g => g.nom);
  let gars = curseur.gars || '';
  if (!gars) {
    const rep = ui.prompt(T, 'Pour quel gars de l’atelier ? Son nom ou son début.\n\n' + noms.join(', '), ui.ButtonSet.OK_CANCEL);
    if (rep.getSelectedButton() !== ui.Button.OK) return null;
    gars = rep.getResponseText();
  }
  const trouve = psGars_(gars, noms);
  if (trouve.erreur) return dire('Pas fait : ' + trouve.erreur + '.');
  gars = trouve.nom;
  // 4. Le calcul, sans rien écrire : la solution A (sauter les cases occupées) et, si des cases sont occupées, la solution B (ajouter)
  const base = { numero: numero, jours: jours, gars: gars, debut: debut, semaines: semaines, registre: reg.parNumero, pentecoteTravaille: feries.pentecoteTravaille, vendrediFerme: feries.vendrediFerme,
    absences: typeof pagAbsences_ === 'function' ? pagAbsences_(ss) : null };
  const a = psPlan_(Object.assign({ mode: 'sauter' }, base)), b = a.sautes.occupees.length ? psPlan_(Object.assign({ mode: 'ajouter' }, base)) : null;
  const tete = 'Série ' + numero + ' ' + serie.chantier.slice(0, 30) + ' — ' + gars + ' — ' + pvFr_(jours) + ' jour(s) à placer'
    + (serie.places ? ' (déjà ' + pvFr_(serie.places) + ' jour(s) placé(s))' : '') + '.';
  const avis = (debut === aujourdhui ? '\n\nAttention : la série commence aujourd’hui, elle passera « en cours ».' : '')
    + '\n\nUne semaine déjà publiée passera « modifiée » : à republier.';
  let plan = a;
  if (!a.cases.length && !(b && b.cases.length)) return dire(tete + '\n\nRien à écrire.\n' + psTexteSautes_(a));
  if (b && b.cases.length) {
    const choix = ui.alert(T, tete + '\n\nDes cases sont déjà occupées. Deux solutions :\n\n'
      + 'OUI = SAUTER les cases occupées :\n' + psTextePlan_(a) + (psTexteSautes_(a) ? '\n' + psTexteSautes_(a) : '') + '\n\n'
      + 'NON = AJOUTER la série dans les cases occupées (journée partagée : les autres séries de ces cases comptent alors pour moins) :\n'
      + psTextePlan_(b) + (psTexteSautes_(b) ? '\n' + psTexteSautes_(b) : '') + avis + '\n\nAnnuler = ne rien écrire.', ui.ButtonSet.YES_NO_CANCEL);
    if (choix !== ui.Button.YES && choix !== ui.Button.NO) return null;
    plan = choix === ui.Button.NO ? b : a;
  } else if (ui.alert(T, tete + '\n\n' + psTextePlan_(a) + (psTexteSautes_(a) ? '\n' + psTexteSautes_(a) : '') + avis + '\n\nÉcrire ces cases ?', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return null;
  // 5. L'écriture, onglet par onglet. Google ne garde PAS le verrou des commandes pendant qu'une fenêtre est ouverte : il est
  //    repris ici, puis la série, chaque ligne et chaque case sont RELUES juste avant d'écrire (le programme de publication, ou
  //    quelqu'un d'autre, a pu écrire entre-temps) : une case qui a changé est laissée, et dite.
  if (!LockService.getDocumentLock().tryLock(10000)) return dire('Quelqu’un d’autre écrit en ce moment : rien n’a été écrit. Relance la commande dans une minute.');
  const regRelu = srgRegistre_(ss), relue = regRelu ? lireSeries(regRelu).filter(s => s.numero === numero)[0] : null;
  if (!relue || fermes.indexOf(relue.etat) > -1) return dire('La série ' + numero + ' a changé pendant la commande : rien n’a été écrit.');
  const types = srgReglages_(ss).types, ligneSerie = srTexteCase_(regRelu.parNumero[numero], types, listes.index);
  // (planning 1.11) le titre au-dessus : celui du type de la série (RÉGLAGES ATELIER), écrit une seule fois par case
  const tache = srTitre_(relue.type, types);
  const parOnglet = {}, laissees = [], aGarder = [];
  let ecrites = 0;
  plan.cases.forEach(c => { (parOnglet[c.lundi] = parOnglet[c.lundi] || []).push(c); });
  Object.keys(parOnglet).sort().forEach(lundi => {
    const sh = ss.getSheetByName(plNomOnglet_(lundi));
    if (!sh) { parOnglet[lundi].forEach(c => { if (aVenir[lundi]) aGarder.push(c); else laissees.push(c.jour); }); return; }
    const valeurs = sh.getRange(1, 1, sh.getLastRow(), PL_S.nbCol).getValues(), largeurs = plgLargeursJours_(sh), lignes = {};
    parOnglet[lundi].forEach(c => {
      const r = valeurs[c.ligne - 1] || [];
      const memeLigne = plTexte_(r[PL_S.colMarque - 1]) === PL_M.atelier && plNorm_(r[PL_S.colNom - 1]) === plNorm_(gars);
      if (!memeLigne || plMorceaux_(r[c.colonne - 1]).join('\n') !== c.avant) { laissees.push(c.jour); return; }
      // case partagée : la série AU-DESSUS (ce qui y était ne devient pas son titre) ; après une demi-absence : en dessous ;
      // sous son titre s'il est déjà dans la case avec d'autres séries (les mêmes règles que la frappe dans la prévision)
      r[c.colonne - 1] = paAjouter_(c.avant, tache, ligneSerie, numero, regRelu.parNumero);
      plgEcrireRiches_(sh, valeurs, listes.index, c.ligne, c.ligne, c.colonne, c.colonne);
      lignes[c.ligne] = true; ecrites++;
    });
    Object.keys(lignes).forEach(l => { try { sh.setRowHeight(Number(l), plHauteur_(PL_M.atelier, valeurs[Number(l) - 1], largeurs)); } catch (err) { /* présentation seulement */ } });
    try { plgColorer_(sh, valeurs, listes); } catch (err) { console.error('placer une série, couleurs :', err && err.message); }
  });
  // planning 1.6 : les jours des semaines pas encore créées sont gardés dans PLACEMENTS À VENIR (versés à la création de la semaine)
  let gardes = 0;
  const refusGardes = [];
  if (aGarder.length) {
    try {
      const ctx = pagLire_(ss, aujourdhui);
      const x = ctx ? pagAppliquer_(ss, aGarder.map(c => ({ numero: numero, jour: c.jour, ajouter: [gars], retirer: [] })), ctx, { sansLimite: true }) : { faits: 0, refus: ['la prévision d’atelier n’est plus installée'] };
      gardes = x.faits; x.refus.forEach(m => refusGardes.push(m));
    } catch (err) { console.error('placer une série, placements à venir :', err && err.message); refusGardes.push(String(err && err.message).slice(0, 100)); }
  }
  // 6. Le même recalcul qu'après une frappe : états des séries, prévision de charge, commandes
  try { srgCalculer_(ss, aujourdhui); } catch (err) { console.error('placer une série, séries :', err && err.message); }
  try { if (typeof cdgCalculer_ === 'function') cdgCalculer_(ss, aujourdhui); } catch (err) { console.error('placer une série, commandes :', err && err.message); }
  const message = ecrites + ' case(s) écrite(s) pour la série ' + numero + ' (' + gars + ').'
    + (gardes ? '\n' + gardes + ' jour(s) gardé(s) pour des semaines pas encore créées : ils y seront écrits à leur création (onglet ' + PA_ONGLETS.prevision + ').' : '')
    + (refusGardes.length ? '\n\n⚠ Pas gardé : ' + refusGardes.slice(0, 6).join(' ; ') + '.' : '')
    + (laissees.length ? '\n\n⚠ ' + laissees.length + ' case(s) laissée(s) : elles ont changé pendant la commande (' + laissees.map(psJour_).join(', ') + '). Relance la commande.' : '')
    + (plan.arret ? '\n\n' + plan.arret.charAt(0).toUpperCase() + plan.arret.slice(1) + '.' : '')
    + '\n\nLe reste à placer se lit dans l’onglet ' + SR_ONGLETS.series + ' (dernière colonne). Pour annuler : efface les cases à la main, puis menu « Vérifier l’atelier ».';
  ui.alert(T, message, ui.ButtonSet.OK);
  return { ok: true, numero: numero, gars: gars, ecrites: ecrites, gardes: gardes, laissees: laissees, arret: plan.arret, message: message };
}

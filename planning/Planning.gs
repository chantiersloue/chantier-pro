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
    .addItem('Vérifier l’atelier (séries, commandes)', 'menuVerifierAtelier')
    .addItem('Afficher toutes les commandes', 'menuAfficherCommandes')
    .addItem('Ranger les commandes (les passées en haut, les reçues en bas)', 'menuRangerCommandes')
    .addItem('Point atelier : aperçu', 'menuPointAtelier')
    .addItem('Placer une série…', 'menuPlacerSerie')
    .addItem('Comparer prévu / réalisé…', 'menuComparer')
    .addSeparator()
    .addItem('Créer la semaine suivante', 'menuSemaineSuivante')
    .addItem('Ajouter un gars…', 'menuAjouterGars')
    .addItem('Retirer un gars…', 'menuRetirerGars')
    .addItem('Renfort à l’atelier…', 'menuRenfortAtelier')
    .addItem('Calendrier des absences (créer ou compléter)', 'menuCalendrier')
    .addItem('Calendrier : ajouter l’année suivante', 'menuCalendrierSuivant')
    .addSeparator()
    .addItem('Ranger les onglets', 'menuRangerOnglets')
    .addItem('Afficher les onglets cachés', 'menuAfficherOngletsCaches')
    .addSeparator()
    .addItem('Installer le planning (une seule fois)', 'menuInstaller')
    .addItem('Installer les séries d’atelier (une seule fois)', 'menuInstallerSeries')
    .addItem('Installer les commandes d’atelier (une seule fois)', 'menuInstallerCommandes')
    .addItem('Remettre À COMMANDER comme avant (listes côte à côte)', 'menuDispositionAvant')
    .addItem('À propos', 'menuAPropos')
    .addToUi();
  // Lot 16 C : à l'ouverture, le calcul des commandes, une fois par jour (« en retard », « ARC manquant » changent avec les jours)
  try { cdgOuverture_(SpreadsheetApp.getActiveSpreadsheet(), plgAujourdhui_()); } catch (err) { console.error('onOpen, commandes :', err && err.message); }
  // Planning 1.6 : si PRÉVISION ATELIER est resté sur une semaine passée (le passage de nuit n'a pas eu lieu), il est redessiné
  try { if (typeof pagOuverture_ === 'function') pagOuverture_(SpreadsheetApp.getActiveSpreadsheet(), plgAujourdhui_()); } catch (err) { console.error('onOpen, prévision atelier :', err && err.message); }
  // Planning 1.19 : le calendrier des absences est recompilé (une saisie qui n'avait pas eu le verrou est rattrapée)
  try { plgOuvertureCalendrier_(SpreadsheetApp.getActiveSpreadsheet(), plgAujourdhui_()); } catch (err) { console.error('onOpen, calendrier :', err && err.message); }
}
function plgOuvertureCalendrier_(ss, aujourdhui) {
  if (typeof caAnneeDeNom_ !== 'function' || !ss.getSheets().some(sh => caAnneeDeNom_(sh.getName()))) return '';
  const verrou = LockService.getDocumentLock();
  if (!verrou.tryLock(5000)) return 'occupé';
  try { return cagAppliquer_(ss, aujourdhui, true).change ? 'compilé' : 'à jour'; } finally { verrou.releaseLock(); }
}
// ── Planning 1.19 : le calendrier des absences connues d'avance (planning/Calendrier.gs) ──
function menuCalendrier() { return plgCommande_('Calendrier des absences', (ss, ui) => cagMenu_(ss, ui, false)); }
function menuCalendrierSuivant() { return plgCommande_('Calendrier des absences', (ss, ui) => cagMenu_(ss, ui, true)); }

// ── À chaque saisie dans une semaine : compléter, colorer. Ne lève jamais d'erreur, ne refuse jamais rien. ──
function onEdit(e) {
  try {
    if (!e || !e.range) return;
    const sh = e.range.getSheet(), ss = e.source || SpreadsheetApp.getActiveSpreadsheet();
    // Lot 16 : un état changé à la main dans SÉRIES (« faite ») → le calcul des états (la date « Faite le » se met seule)
    if (sh.getName() === SR_ONGLETS.series) { plgSurEditionSeries_(ss, e.range, e.value); return; }
    // Lot 16 C : une frappe dans COMMANDES → la ligne est complétée, les états et les alertes sont recalculés
    if (sh.getName() === CD_ONGLETS.commandes) { cdgSurEdition_(ss, e.range, plgAujourdhui_(), e.oldValue); return; }
    // Planning 1.9 : une case cochée dans À COMMANDER (« Commandée », « Rien à commander »), ou le type à commander
    if (sh.getName() === CD_ONGLETS.aCommander) { cdgSurEditionACommander_(ss, e.range, plgAujourdhui_(), e.value, e.oldValue); return; }
    // Lot 17 : un réglage de la prévision changé (heures par jour, temps par épaisseur) → tout est recompté
    if (sh.getName() === SR_ONGLETS.reglages) { plgSurEditionReglages_(ss, e.range); return; }
    // Planning 1.9 : une case « Appliquer » cochée dans le résultat de « Comparer prévu / réalisé » → la valeur est écrite dans les réglages
    if (typeof pcgSurEdition_ === 'function' && sh.getName() === SR_ONGLETS.comparer) { pcgSurEdition_(ss, sh, e.range); return; }
    // Planning 1.3 : une case cochée dans l'ACCUEIL affiche et ouvre un onglet technique caché
    if (typeof OG_ACCUEIL !== 'undefined' && sh.getName() === OG_ACCUEIL) { oggSurEdition_(ss, sh, e.range); return; }
    // Planning 1.6 : une initiale tapée (ou effacée) dans PRÉVISION ATELIER → la série est placée (ou retirée) chez ce gars, ce jour-là
    if (typeof PA_ONGLETS !== 'undefined' && sh.getName() === PA_ONGLETS.prevision) { pagSurEdition_(ss, sh, e.range, e.value, e.oldValue); return; }
    // Planning 1.19 : une absence tapée dans le calendrier des absences (onglet « CALENDRIER 2026-2027 »)
    if (typeof caAnneeDeNom_ === 'function' && caAnneeDeNom_(sh.getName())) { cagSurEdition_(ss, sh, e.range); return; }
    if (!plLundiDeNom_(sh.getName())) return;
    // La case « Vérifier la semaine » (ligne 2) : cochée, elle lance la vérification, qui la décoche
    if (e.range.getRow() === PL_S.ligPublier && e.range.getColumn() === PL_S.colVerif && e.range.getNumRows() === 1 && e.range.getNumColumns() === 1) {
      const cochee = e.range.getValue();
      if (cochee === true || String(cochee).toUpperCase() === 'TRUE') plgSurCaseVerifier_(ss, sh);
      return;
    }
    plgSurEdition_(ss, sh, e.range, e.oldValue);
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
// avant : ce que la case contenait (donné par Google quand UNE seule case est tapée ; sinon rien)
// (planning 1.34, relecture du 21/12) LA FRAPPE EST TRAITÉE SOUS LE VERROU DU DOCUMENT. Depuis que « Vérifier la semaine » range
// les gars par véhicule, les lignes d'une semaine peuvent changer de place : une frappe qui aurait lu l'onglet AVANT le rangement
// et écrit APRÈS aurait complété la case d'un autre gars. Sous le verrou (celui des menus et de la case « Vérifier »), la frappe
// attend la fin du rangement, puis relit l'onglet. Le verrou est rendu avant le calcul des séries (qui prend le sien). S'il n'est
// pas obtenu en 8 secondes, la frappe est traitée comme avant, sans verrou : elle n'est jamais perdue.
function plgSurEdition_(ss, sh, plage, avant) {
  let verrou = null, tenu = false;
  try { verrou = LockService.getDocumentLock(); tenu = !!verrou && verrou.tryLock(8000) === true; } catch (err) { tenu = false; }
  const lacher = () => { if (tenu) { tenu = false; try { verrou.releaseLock(); } catch (err) { /* déjà rendu */ } } };
  try { return plgSurEditionCorps_(ss, sh, plage, avant, lacher); }
  finally { lacher(); }
}
function plgSurEditionCorps_(ss, sh, plage, avant, lacher) {
  const l1 = plage.getRow(), c1 = plage.getColumn(), l2 = l1 + plage.getNumRows() - 1, c2 = c1 + plage.getNumColumns() - 1;
  if (l2 < PL_S.lig1 || c1 > PL_S.colJour1 + 4) return 'hors du tableau';
  const listes = plgListes_(ss);
  const nb = sh.getLastRow();
  if (nb < PL_S.lig1) return 'vide';
  const valeurs = sh.getRange(1, 1, nb, PL_S.nbCol).getValues();
  // Une case d'ATELIER est-elle touchée ? Le registre des séries est alors lu UNE fois : à la frappe, « b12 » n'est lu comme une
  // série que si elle est OUVERTE dans SÉRIES (relecture du 09/12/2026 : « B2 » d'un bâtiment, « b99 » qui n'existe pas).
  let atelier = false, reg = null;
  for (let l = Math.max(l1, PL_S.lig1); l <= Math.min(l2, nb) && !atelier; l++) atelier = plTexte_(valeurs[l - 1][PL_S.colMarque - 1]) === PL_M.atelier && c2 >= PL_S.colJour1;
  if (atelier) { try { reg = srgRegistre_(ss); if (reg) listes.index.series = srOuvertes_(reg.lignes); } catch (err) { console.error('séries :', err && err.message); } }
  // 1. Les cases modifiées de la pose et de l'atelier sont complétées, puis réécrites avec le numéro du chantier en petit
  //    (un gros collage n'est pas traité ici : « Vérifier la semaine » le rattrape)
  const la = Math.max(l1, PL_S.lig1), lb = Math.min(l2, nb), ca = Math.max(c1, PL_S.colJour1), cb = Math.min(c2, PL_S.colJour1 + 4);
  if (lb >= la && cb >= ca && (l2 - l1 + 1) * (c2 - c1 + 1) <= 300) {
    let largeurs = null;
    const seule = l1 === l2 && c1 === c2, etat = plgBinomeEtat_(sh), etatAvant = JSON.stringify(etat), suiveurs = {};
    for (let l = la; l <= lb; l++) {
      const marque = plTexte_(valeurs[l - 1][PL_S.colMarque - 1]);
      if (marque !== PL_M.pose && marque !== PL_M.atelier) continue;
      for (let c = ca; c <= cb; c++) {
        let v = valeurs[l - 1][c - 1];
        // planning 1.3 : « +384 » ajoute un chantier à ce que la case contenait, « -384 » le retire (une case à la fois)
        if (seule) {
          const signe = plgSigne_(plage, v);
          let r = signe ? plAjouterRetirer_(signe, avant, listes.index) : null;
          // un numéro hors liste (« +999 ») : la case garde ce qu'elle contenait, et on le dit ; à l'atelier, « +hui 903 » s'ajoute dessous
          if (signe && r === null) {
            const x = plSigneInconnu_(signe, avant, marque === PL_M.atelier, listes.index);
            if (x) { r = x.valeur; if (x.message) { try { ss.toast(x.message, 'Planning', 10); } catch (err) { /* pas de message possible ici */ } } }
          }
          if (r !== null) v = r;
        }
        valeurs[l - 1][c - 1] = marque === PL_M.pose ? plCompleter_(v, listes.index) : plCompleterAtelier_(v, listes.index);
      }
      plgEcrireRiches_(sh, valeurs, listes.index, l, l, ca, cb);
      largeurs = largeurs || plgLargeursJours_(sh);
      sh.setRowHeight(l, plHauteur_(marque, valeurs[l - 1], largeurs));
      // planning 1.3 : le binôme — les chantiers tapés se recopient chez les équipiers (même véhicule) dont la case est vide
      if (marque === PL_M.pose) {
        // (relecture du 09/12/2026) Une case tapée ou collée dans le même geste n'est jamais écrite ; et la case de l'équipier est
        // RELUE juste avant d'être écrite : si quelqu'un vient d'y taper (« Congés »), elle n'est pas touchée et ne suit plus.
        const gardees = (x, y) => x >= la && x <= lb && y >= ca && y <= cb;
        for (let c = ca; c <= cb; c++) plBinome_(valeurs, l, c, listes.index, etat, gardees).forEach(x => {
          const frais = sh.getRange(x.ligne, x.colonne).getValue();
          if (plMorceaux_(frais).join('\n') !== x.avant) { valeurs[x.ligne - 1][x.colonne - 1] = frais; delete etat[x.cle]; return; }
          suiveurs[x.ligne] = true; plgEcrireRiches_(sh, valeurs, listes.index, x.ligne, x.ligne, x.colonne, x.colonne);
        });
      }
    }
    Object.keys(suiveurs).forEach(l => sh.setRowHeight(Number(l), plHauteur_(PL_M.pose, valeurs[Number(l) - 1], largeurs)));
    if (JSON.stringify(etat) !== etatAvant) plgBinomeGarder_(sh, etat);
  }
  // 2. Lot 16 : les cases d'ATELIER modifiées. « b12 » (un numéro du registre, seul sur sa ligne) devient son texte court ;
  //    puis le calcul des états relit les semaines (un collage, un effacement, une frappe sautée sont rattrapés de la même façon).
  //    Sans l'onglet SÉRIES (lot pas installé), rien de tout cela ne se fait.
  if (atelier) {
    if (typeof lacher === 'function') lacher();        // (planning 1.34) le calcul des séries et des commandes prend son propre verrou
    try {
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
        plgCalculerSeries_(ss, plgAujourdhui_());
        cdgCalculer_(ss, plgAujourdhui_());   // lot 16 C : une série placée avant sa livraison → « ⚠ »
      }
    } catch (err) { console.error('séries :', err && err.message); }
  }
  // 3. Les couleurs de tout le tableau (le véhicule de chacun, les changements de véhicule en gris, les mots à éviter en rouge)
  plgColorer_(sh, valeurs, listes);
  return 'fait';
}
// Planning 1.3 — ce qui a été tapé, si cela commence par « + » ou « - » (sinon ''). Selon le format de la case, Google peut
// avoir lu « +384 » comme une formule (« =+384 ») : c'est alors la formule qui est relue. Si Google n'a gardé que le nombre
// (384, le « + » perdu), rien ne le distingue d'un « 384 » tapé : la case est remplacée (à vérifier sur le vrai Sheet).
function plgSigne_(plage, valeur) {
  let t = plTexte_(valeur);
  try { const f = plTexte_(plage.getFormula()); if (/^=\s*[+-]/.test(f)) t = plTexte_(f.slice(1)); } catch (err) {}
  return /^[+-]/.test(t) ? t : '';
}
// Planning 1.3 — la mémoire du binôme d'une semaine (quelle case a été recopiée de qui) : la NOTE de la case H1 de la feuille
// (colonne H, cachée). Le programme du planning ne sort pas du Sheet : ni propriété du script, ni autre service. Sans cette
// note (effacée, illisible), le binôme ne fait que remplir les cases vides : rien n'est perdu.
const PL_BINOME_NOTE = 'Mémoire du binôme (écrite par le programme, ne pas modifier)\n';
function plgBinomeEtat_(sh) {
  try {
    const note = String(sh.getRange(PL_S.ligTitre, PL_S.colMarque).getNote() || ''), i = note.indexOf('{');
    const e = i < 0 ? {} : JSON.parse(note.slice(i));
    return e && typeof e === 'object' ? e : {};
  } catch (err) { return {}; }
}
function plgBinomeGarder_(sh, etat) {
  try { const texte = JSON.stringify(etat); sh.getRange(PL_S.ligTitre, PL_S.colMarque).setNote(texte === '{}' ? '' : PL_BINOME_NOTE + texte); }
  catch (err) { console.error('binôme :', err && err.message); }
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
// Planning 1.6 : le calcul des états verse les placements gardés et redessine PRÉVISION ATELIER ; lancé par une frappe (dans une
// semaine, dans SÉRIES, dans les réglages) ou à l'ouverture, il se fait donc SOUS LE VERROU du document. Verrou pas obtenu en
// 15 secondes (une saisie est en cours dans PRÉVISION ATELIER) : les états sont calculés quand même, sans rien verser ni dessiner.
function plgCalculerSeries_(ss, aujourdhui, options) {
  let verrou = null;
  try { verrou = LockService.getDocumentLock(); if (!verrou.tryLock(15000)) verrou = null; } catch (err) { verrou = null; }
  try { return srgCalculer_(ss, aujourdhui, verrou ? options : Object.assign({}, options || {}, { sansAtelier: true })); }
  finally { if (verrou) { try { verrou.releaseLock(); } catch (err) { /* déjà rendu */ } } }
}
// Lot 16 : une frappe dans l'onglet SÉRIES. Seule la colonne « État » relance le calcul (le reste est à Franck).
function plgSurEditionSeries_(ss, plage, valeur) {
  srgDisposition_(ss);      // (planning 1.11) « Faite le » en 9e ou en 15e colonne
  if (SR_DISPO.bloque) return;      // colonnes dans un ordre inconnu : rien n'est écrit (« Vérifier l'atelier » répare)
  const c1 = plage.getColumn(), c2 = c1 + plage.getNumColumns() - 1, l1 = plage.getRow(), l2 = l1 + plage.getNumRows() - 1;
  // l'état (lot 16) ; le type, la semaine souhaitée, les heures de la fiche, les quantités, le mode de calcul (lot 17 : la prévision)
  // … la précision (planning 1.7 : elle est montrée dans « Désignation » de PRÉVISION ATELIER) … et « Faite le » (planning 1.9)
  const suivi = (c1 <= SR_C.etat && c2 >= SR_C.type) || (c1 <= SR_P.calcul && c2 >= SR_P.heuresFiche) || (c1 <= SR_P.precision && c2 >= SR_P.precision)
    || (c1 <= SR_C.faiteLe && c2 >= SR_C.faiteLe);
  // Planning 1.9 : UNE case de commande cochée ou décochée → la ligne de COMMANDES est créée (ou retirée si rien n'y est tapé)
  // … ou PLUSIEURS d'un coup (sélection cochée à la barre d'espace, collage) : chacune est prise. valeur = ce que Google dit avoir été tapé (une case seule).
  if (l2 >= 2 && c1 >= SR_C.cdePortes && c2 <= SR_C.cdeVitrage) return cdgSurCaseSeries_(ss, plage, plgAujourdhui_(), valeur);
  // … « sans » tapé ou effacé, un collage sur ces deux colonnes, le type à commander : les commandes sont recalculées (À COMMANDER suit)
  if (l2 >= 2 && !suivi && ((c1 <= SR_C.cdeVitrage && c2 >= SR_C.cdePortes) || (c1 <= SR_X.nb && c2 >= SR_X.typePortes))) {
    try { cdgCalculer_(ss, plgAujourdhui_()); } catch (err) { console.error('commandes :', err && err.message); }
    return 'commandes';
  }
  if (l2 < 2 || !suivi) return 'hors des colonnes suivies';
  // Planning 1.9 : « Faite le » rempli → la série passe « faite » (c'est le calcul qui le fait). Le geste inverse : « Faite le »
  // EFFACÉ (cette colonne seule) sur une série « faite » → elle est ROUVERTE (« à planifier » ; le calcul retrouve ensuite son état).
  if (c1 === SR_C.faiteLe && c2 === SR_C.faiteLe && l2 - l1 < 50) {
    try {
      const sh = plage.getSheet(), d = Math.max(l1, 2), v = sh.getRange(d, SR_C.etat, l2 - d + 1, SR_C.faiteLe - SR_C.etat + 1).getValues();
      v.forEach((r, i) => { const le = r[SR_C.faiteLe - SR_C.etat]; if (plNorm_(r[0]) === plNorm_(SR_ETATS.faite) && !(le instanceof Date) && plTexte_(le) === '') sh.getRange(d + i, SR_C.etat).setValue(SR_ETATS.aPlanifier); });
    } catch (err) { console.error('séries, « Faite le » effacé :', err && err.message); }
  }
  // … et l'ÉTAT d'une série remis à la main sur un état ouvert alors que « Faite le » est rempli (cette colonne seule) : la date
  // est effacée, sinon le calcul refermerait la série aussitôt.
  if (c1 === SR_C.etat && c2 === SR_C.etat && l2 - l1 < 50) {
    try {
      const sh = plage.getSheet(), d = Math.max(l1, 2), v = sh.getRange(d, SR_C.etat, l2 - d + 1, SR_C.faiteLe - SR_C.etat + 1).getValues();
      const ouverts = [SR_ETATS.aPlanifier, SR_ETATS.planifiee, SR_ETATS.enCours].map(plNorm_);
      v.forEach((r, i) => { if (ouverts.indexOf(plNorm_(r[0])) > -1 && srIso_(r[SR_C.faiteLe - SR_C.etat])) sh.getRange(d + i, SR_C.faiteLe).clearContent(); });
    } catch (err) { console.error('séries, état rouvert :', err && err.message); }
  }
  // (planning 1.32) FRANCK vient de noter une série faite (ou de la rouvrir) : la question de sa suite est posée une fois (ou retirée)
  let suites = [];
  if ((c1 <= SR_C.faiteLe && c2 >= SR_C.faiteLe) || (c1 <= SR_C.etat && c2 >= SR_C.etat)) {
    try {
      if (l2 - l1 >= 50) {
        if (srgSuitesRegles_(ss).regles.length) suites.push('Plus de 50 lignes changées d’un coup : la suite des séries faites n’est pas proposée. Pour l’avoir, efface et retape « Faite le » sur la série.');
      } else { const touchees = []; for (let l = Math.max(l1, 2); l <= l2; l++) touchees.push(l); SpreadsheetApp.flush(); suites = srgSuitesGeste_(ss, plage.getSheet(), touchees); }
    } catch (err) { console.error('séries, suite d’une série faite :', err && err.message); }
  }
  plgCalculerSeries_(ss, plgAujourdhui_());
  try { cdgCalculer_(ss, plgAujourdhui_()); } catch (err) { console.error('commandes :', err && err.message); }
  if (suites.length) cdgDire_(ss, suites.join('\n'));
  return 'fait';
}
// Lot 17 : une frappe dans les réglages de la prévision (colonnes M à U de RÉGLAGES ATELIER, sous les titres)
function plgSurEditionReglages_(ss, plage) {
  const c1 = plage.getColumn(), c2 = c1 + plage.getNumColumns() - 1;
  // Planning 1.9 : une case « ce type demande une commande » cochée ou décochée → les cases de SÉRIES et À COMMANDER suivent
  if (plage.getRow() + plage.getNumRows() - 1 >= SR_R.lig1 && c1 <= CD_R.colVitrage && c2 >= CD_R.colPortes) {
    try { cdgCalculer_(ss, plgAujourdhui_()); } catch (err) { console.error('réglages, commandes :', err && err.message); }
    return 'commandes';
  }
  // Planning 1.11 : la liste des types (le type, son ordre dans la prévision, son abréviation) → la grille est redessinée
  if (plage.getRow() + plage.getNumRows() - 1 >= SR_R.lig1 && c1 <= SR_R.colAbrev && c2 >= SR_R.colType) { plgCalculerSeries_(ss, plgAujourdhui_()); return 'types'; }
  if (typeof PV_R === 'undefined' || plage.getRow() + plage.getNumRows() - 1 < SR_R.lig1 || c1 > PV_R.colFin || c2 < PV_R.colReglage) return 'hors des réglages de la prévision';
  plgCalculerSeries_(ss, plgAujourdhui_());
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

// ── (planning 1.34) Les notes des cases d'une semaine suivent leur gars ──
// Lues AVANT la réécriture de l'onglet (colonnes A à G, à partir de la première ligne du tableau) ; null s'il n'y en a aucune
// (le cas courant : rien de plus n'est lu ni écrit). La note de G2 (le résultat de « Vérifier ») et celle de H1 (la mémoire du
// binôme) sont hors de cette zone.
function plgNotesLues_(sh) {
  const n = sh.getLastRow();
  if (n < PL_S.lig1) return null;
  const nb = n - PL_S.lig1 + 1, notes = sh.getRange(PL_S.lig1, 1, nb, 7).getNotes();
  if (!notes.some(l => l.some(x => x))) return null;
  return { nb: nb, notes: notes, cles: plClesLignes_(sh.getRange(PL_S.lig1, 1, nb, PL_S.nbCol).getValues()) };
}
// Remises APRÈS : chaque ligne retrouve les notes de la ligne qui portait la même clé (le même gars, sa ligne « véhicule du
// jour », le même titre). Une ligne qui n'existe plus (un gars retiré) perd les siennes, comme ses cases. Écrites en une seule
// fois, et seulement si quelque chose a changé de place.
function plgNotesRemises_(sh, grille, avant) {
  const apres = plClesLignes_(grille.slice(PL_S.lig1 - 1)), nb = Math.max(avant.nb, apres.length), parCle = {}, vide = () => ['', '', '', '', '', '', ''];
  avant.cles.forEach((c, i) => { if (c) parCle[c] = avant.notes[i]; });
  const neuves = Array.from({ length: nb }, (_, i) => (apres[i] && parCle[apres[i]] ? parCle[apres[i]].slice() : vide()));
  const anciennes = Array.from({ length: nb }, (_, i) => (avant.notes[i] ? avant.notes[i].slice() : vide()));
  if (JSON.stringify(neuves) === JSON.stringify(anciennes)) return;
  if (sh.getMaxRows() < PL_S.lig1 + nb - 1) return;
  sh.getRange(PL_S.lig1, 1, nb, 7).setNotes(neuves);
}
// ── Écrire une semaine dans son onglet (valeurs, puis présentation). L'onglet est entièrement refait. ──
// largeurs : les largeurs des 7 colonnes, données SEULEMENT pour un onglet neuf (première semaine, « Semaine suivante »). Sans
// elles, les largeurs de l'onglet ne sont pas touchées : celles que Franck règle à la main sont gardées (demande du 08/12/2026).
function plgEcrireSemaine_(ss, sh, s, listes, largeurs) {
  const grille = plGrilleSemaine_(s), nb = grille.length;
  // (planning 1.34, relecture du 21/12) les NOTES posées à la main sur les cases d'un gars sont lues avant, pour le suivre
  let notesAvant = null;
  try { notesAvant = plgNotesLues_(sh); } catch (err) { console.error('notes de la semaine (lecture) :', err && err.message); }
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
  try { if (notesAvant) plgNotesRemises_(sh, grille, notesAvant); } catch (err) { console.error('notes de la semaine (écriture) :', err && err.message); }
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
      sh.getRange(l, PL_S.colVehicule).setDataValidation(regleVehicule).setFontSize(PL_TAILLES.vehicule);   // planning 1.5 : le véhicule en petit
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
  // (planning 1.35) le plateau en gras rouge : la règle de couleur suit les lignes de la semaine telle qu'elle vient d'être écrite
  try { plgPlateau_(sh, grille); } catch (err) { console.error('le plateau en rouge :', err && err.message); }
  // (planning 1.6 : plus rien n'est posé à droite du planning ; les séries et la charge sont dans l'onglet PRÉVISION ATELIER)
}
// ── (planning 1.35) Le plateau en gras rouge dans un onglet de semaine (voir PL_PLATEAU dans Regles.gs) ──
// Une règle de couleur est « la nôtre » quand sa condition porte le mot (quelle que soit la sorte de condition)
function plgEstReglePlateau_(regle) {
  try { const c = regle.getBooleanCondition(); return !!c && plNorm_((c.getCriteriaValues() || [])[0]) === plNorm_(PL_PLATEAU); } catch (err) { return false; }
}
// Pose, refait ou retire la règle d'UN onglet. valeurs : celles de l'onglet (lignes depuis la 1re), relues ici si absentes.
// La règle est la PREMIÈRE de l'onglet (elle passe devant une règle que Franck aurait ajoutée). Si elle est déjà la bonne,
// rien n'est écrit. Rend '' (rien à faire), 'posée', 'refaite' ou 'retirée' (plus aucun gars de la pose).
function plgPlateau_(sh, valeurs) {
  const n = sh.getLastRow();
  const v = valeurs || (n >= PL_S.lig1 ? sh.getRange(1, 1, n, PL_S.nbCol).getValues() : []);
  const voulues = plPlagesPlateau_(v), regles = sh.getConditionalFormatRules(), la = regles.filter(plgEstReglePlateau_), autres = regles.filter(x => !plgEstReglePlateau_(x));
  const cle = l => JSON.stringify(l.map(x => x.join(':')).sort());
  const lues = x => { try { return x.getRanges().map(y => [y.getRow(), y.getColumn(), y.getNumRows(), y.getNumColumns()]); } catch (err) { return null; } };
  if (!voulues.length) { if (la.length) { sh.setConditionalFormatRules(autres); return 'retirée'; } return ''; }
  if (la.length === 1 && regles[0] === la[0]) { const l = lues(la[0]); if (l && cle(l) === cle(voulues)) return ''; }
  const neuve = SpreadsheetApp.newConditionalFormatRule().whenTextContains(PL_PLATEAU).setFontColor(PL_ROUGE).setBold(true)
    .setRanges(voulues.map(x => sh.getRange(x[0], x[1], x[2], x[3]))).build();
  sh.setConditionalFormatRules([neuve].concat(autres));
  return la.length ? 'refaite' : 'posée';
}
// AU MENU « VÉRIFIER L'ATELIER » : la règle est posée sur TOUTES les semaines existantes (les nouvelles la reçoivent à leur
// création, et chaque semaine écrite par le programme la retrouve à jour). Rien n'est écrit dans les cases.
//   - une semaine PASSÉE qui a déjà la règle n'est pas relue (une seule lecture par onglet : ses lignes ne bougent plus) ;
//   - la semaine en cours et les suivantes sont relues : la règle y est remise sur les bonnes lignes si elles ont bougé.
// Rend le nombre d'onglets où la règle a été posée ou refaite.
function plgPlateauPartout_(ss, aujourdhui) {
  const courant = plLundi_(aujourdhui);
  let faites = 0;
  plgOngletsSemaine_(ss).forEach(x => {
    try {
      if (x.lundi < courant && x.sh.getConditionalFormatRules().some(plgEstReglePlateau_)) return;
      if (plgPlateau_(x.sh)) faites++;
    } catch (err) { console.error('le plateau en rouge, ' + x.sh.getName() + ' :', err && err.message); }
  });
  return faites;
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
// (planning 1.11) À LANCER DANS L'ÉDITEUR, seulement pour un retour arrière : « Faite le » revient en 15e colonne de SÉRIES (avant de
// remettre un serveur d'avant la v11.12). Une copie de l'onglet est gardée. Le résultat est écrit dans le journal d'exécution.
function remettreFaiteLeEnColonne15() {
  const verrou = LockService.getDocumentLock();
  if (!verrou.tryLock(20000)) { Logger.log('Le planning est occupé : relance dans une minute.'); return 'occupé'; }
  try {
    const r = srgEchanger_(SpreadsheetApp.getActiveSpreadsheet(), plgAujourdhui_(), 'retour');
    const texte = r.texte || (r.deja ? '« Faite le » est déjà en 15e colonne : rien à faire.' : 'Rien de fait.');
    Logger.log(texte);
    return texte;
  } finally { verrou.releaseLock(); }
}
function plgAujourdhui_() { return Utilities.formatDate(new Date(), 'Europe/Paris', 'yyyy-MM-dd'); }

// ── Lot 19 : placer une série depuis la charge (planning/Placer.gs) ──
function menuPlacerSerie() { return plgCommande_('Placer une série', (ss, ui) => psgPlacer_(ss, ui)); }
// ── Planning 1.9 : comparer prévu / réalisé (planning/Comparer.gs) — à la demande seulement ──
function menuComparer() { return plgCommande_(PC_TITRE, (ss, ui) => pcgComparer_(ss, ui)); }
// ── Planning 1.6 : le même recalcul partout où une semaine change sans frappe (semaine créée, gars ajouté ou retiré) ──
// États des séries (et versement des placements gardés), prévision, dessin de PRÉVISION ATELIER, puis commandes. Jamais bloquant.
function plgRecalculerAtelier_(ss) {
  let r = null;
  try { r = srgCalculer_(ss, plgAujourdhui_()); } catch (err) { console.error('recalcul de l’atelier, séries :', err && err.message); }
  try { if (r && typeof cdgCalculer_ === 'function') cdgCalculer_(ss, plgAujourdhui_()); } catch (err) { console.error('recalcul de l’atelier, commandes :', err && err.message); }
  return r;
}
// ── Lot 17 : l'aperçu du point atelier (le même texte que le mail du lundi ; rien n'est envoyé, rien n'est écrit) ──
function menuPointAtelier() {
  return plgCommande_('Point atelier : aperçu', (ss, ui) => {
    const p = typeof ptgPoint_ === 'function' ? ptgPoint_(ss, plgAujourdhui_()) : null;
    if (!p) { ui.alert('Point atelier : aperçu', 'Les séries d’atelier ne sont pas installées dans ce Sheet.', ui.ButtonSet.OK); return null; }
    const allume = typeof pvgReglages_ === 'function' && pvgReglages_(ss).point;
    const pied = allume ? 'Le mail du lundi à 7 h est ALLUMÉ (onglet RÉGLAGES ATELIER).' : 'Le mail du lundi à 7 h est ÉTEINT (onglet RÉGLAGES ATELIER, « Point atelier du lundi » → oui pour l’allumer).';
    const m = ptTexte_(p, { max: 8, notes: p.notes.concat([pied]) });
    ui.alert(m.objet, m.corps, ui.ButtonSet.OK);
    return m;
  });
}

// ── Créer la semaine suivante ──
function menuSemaineSuivante() {
  return plgCommande_('Créer la semaine suivante', (ss, ui) => {
    const r = plgCreerSuivante_(ss);
    // Planning 1.3 : la nouvelle semaine prend sa place dans les onglets (jamais bloquant)
    if (r && r.ok && typeof oggRanger_ === 'function') { try { oggRanger_(ss, plgAujourdhui_(), { actif: r.nom }); } catch (err) { console.error('menuSemaineSuivante, onglets :', err && err.message); } }
    ui.alert('Créer la semaine suivante', r.message, ui.ButtonSet.OK);
    return r;
  });
}
function plgCreerSuivante_(ss) {
  const depuis = plgSemaineActive_(ss), s = plgLireSemaine_(depuis), listes = plgListes_(ss);
  // Lot 16 : une tâche d'atelier qui porte un numéro de série n'est PAS recopiée (elle se replace à la main)
  const reg = srgRegistre_(ss);
  // (relecture du 11/12/2026) les titres réglés type par type (RÉGLAGES ATELIER, colonne J) partent aussi avec leur série
  let indexTitres = listes.index;
  try { if (reg) indexTitres = Object.assign({}, listes.index, { taches: ((listes.index && listes.index.taches) || []).concat(srTitres_(srgReglages_(ss).types)) }); }
  catch (err) { console.error('titres des types :', err && err.message); }
  // (planning 1.13) une ligne « ⏳… » (série qui attend son numéro) n'est jamais recopiée non plus, même si sa ligne de SÉRIES a disparu
  const suivante = plSemaineSuivante_(s, indexTitres, reg ? ligne => !!srSerieDe_(ligne, reg.parNumero) || plEstLigneAttente_(ligne) : null), nom = plNomOnglet_(suivante.lundi);
  // planning 1.10 : les renforts à l'atelier (SALARIÉS, colonne G) — celui dont le renfort commence y entre, celui dont il est fini en sort
  let renfort = { faits: [], remarques: [] };
  const chefs = plgChefs_(ss);                                               // (planning 1.34) le chef d'équipe de chaque véhicule (SALARIÉS, colonne H)
  try { if (typeof pagSalaries_ === 'function') renfort = plAppliquerRenforts_(suivante, pagRenforts_(pagSalaries_(ss)), true, chefs); } catch (err) { console.error('créer la semaine suivante, renforts :', err && err.message); }
  suivante.pose = plTrierPose_(suivante.pose, chefs);                        // la pose par véhicule, le chef d'équipe en premier
  const deja = ss.getSheetByName(nom);
  if (deja) { try { if (deja.isSheetHidden()) deja.showSheet(); } catch (err) {} ss.setActiveSheet(deja); return { ok: false, message: 'La semaine ' + nom + ' existe déjà : je te l’ai ouverte. Rien n’a été modifié.' }; }
  // (planning 1.34) la colonne « Chef d'équipe » est posée si elle manque ; une panne ici n'empêche jamais de créer la semaine
  let chef = '';
  try { chef = plgInstallerChef_(ss); } catch (err) { console.error('créer la semaine suivante, chef d’équipe :', err && err.message); }
  const sh = ss.insertSheet(nom, depuis.getIndex());
  plgEcrireSemaine_(ss, sh, suivante, listes, plgLargeurs_(depuis));   // mêmes largeurs de colonnes que la semaine d'où l'on part
  // Planning 1.19 : les absences du calendrier, AVANT le versement des placements de l'atelier (une série n'est jamais versée un jour d'absence)
  let calendrier = { ecrits: 0 };
  try { if (typeof cagPoserSemaine_ === 'function') calendrier = cagPoserSemaine_(ss, sh, listes); } catch (err) { console.error('créer la semaine suivante, calendrier :', err && err.message); }
  ss.setActiveSheet(sh);
  // Planning 1.6 : les placements gardés pour cette semaine (PRÉVISION ATELIER) y sont écrits tout de suite, puis tout est recompté
  const calcul = reg ? plgRecalculerAtelier_(ss) : null, verses = calcul && calcul.verses ? calcul.verses : 0;
  const nonVerses = calcul ? (calcul.ecarts || []).filter(x => x.indexOf('pas encore versé') > -1) : [];
  return { ok: true, nom: nom, verses: verses, message: 'La semaine ' + nom + ' (' + plTitre_(suivante.lundi) + ') est créée, avec les mêmes gars' + (renfort.faits.length ? ' (sauf le renfort à l’atelier : ' + renfort.faits.map(x => x.replace(/^\S+ : /, '')).join(' ; ') + ')' : '')
    + ', les mêmes véhicules, les chantiers de chacun et les mêmes largeurs de colonnes. Les gars de la pose sont rangés par véhicule. '
    + (calendrier.ecrits ? 'Les absences du calendrier sont écrites (' + calendrier.ecrits + ' jour(s)) ; les autres absences n’ont pas été recopiées : à ressaisir.'
      : 'Les absences, congés, école, formation et fériés n’ont pas été recopiés : à ressaisir.')
    + (reg ? ' Les séries d’atelier de la semaine d’avant (B0012…) non plus.' : '')
    + (renfort.remarques.length ? '\n\n⚠ Renfort à l’atelier : ' + renfort.remarques.map(x => x.replace(/^\S+ : /, '')).join(' ; ') + '.' : '')
    + (verses ? '\n\n' + verses + ' placement(s) prévu(s) dans l’onglet PRÉVISION ATELIER ont été écrits dans les cases de l’atelier.' : '')
    + (nonVerses.length ? '\n\n⚠ Pas écrit(s) : ' + nonVerses.slice(0, 8).join(' ; ') + '.' : '')
    + (chef ? '\n\n' + chef : '') };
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
  const vehicule = plgVehiculeHabituel_(ss, nom), chefs = plgChefs_(ss);
  let faites = 0, premier = null;
  plgOngletsSemaine_(ss).filter(x => x.lundi >= lundi).forEach(x => {
    const r = plAjouterGars_(plgLireSemaine_(x.sh), nom, equipe, vehicule, chefs);
    if (!premier) premier = r;
    if (r.ok) { plgEcrireSemaine_(ss, x.sh, r.semaine, listes); faites++; }
  });
  if (!faites) return { ok: false, message: premier ? premier.message : 'Rien à faire.' };
  plgNoterSalarie_(ss, nom, equipe, vehicule);
  let chef = '';                                                             // (planning 1.34) sa case « Chef d'équipe »
  try { chef = plgInstallerChef_(ss); } catch (err) { console.error('ajouter un gars, chef d’équipe :', err && err.message); }
  // planning 1.10 : ajouté à l'atelier par ce menu, il y est pour de bon (une ancienne marque de renfort est effacée) ; son initiale et sa couleur sont fixées
  if (equipe === 'atelier') { try { plgMarquerRenfort_(ss, nom, null); plgFixerAtelier_(ss); } catch (err) { console.error('ajouter un gars, initiales :', err && err.message); } }
  if (equipe === 'atelier') plgRecalculerAtelier_(ss);      // planning 1.6 : PRÉVISION ATELIER suit
  return { ok: true, semaines: faites, message: (premier.ok ? premier.message + (faites > 1 ? ' Fait aussi dans les ' + (faites - 1) + ' semaine(s) suivante(s).' : '')
    : 'Il y était déjà dans cette semaine ; ajouté dans ' + faites + ' semaine(s) suivante(s).') + (chef ? '\n\n' + chef : '') };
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
  if (!aBlanc) plgRecalculerAtelier_(ss);      // planning 1.6 : PRÉVISION ATELIER suit (ses placements gardés pour plus tard sont signalés)
  // (relecture du 11/12) retiré à la main alors que son renfort court encore : la marque le ramènerait à « Créer la semaine suivante » — c'est dit
  let note = '';
  try {
    const f = typeof pagSalaries_ === 'function' ? pagSalaries_(ss).parNom[plNorm_(nom)] : null;
    if (f && f.renfort && f.renfort.a >= plNomOnglet_(plLundi_(plgAujourdhui_()))) note = '\n\n⚠ Son renfort à l’atelier est toujours noté (' + plRenfortEcrire_(f.renfort) + ') : pour le terminer, menu « Renfort à l’atelier… », son nom, puis « 0 ».';
  } catch (err) { console.error('retirer un gars, renfort :', err && err.message); }
  return { ok: true, semaines: faites, avaitDesSaisies: saisies, message: '« ' + plTexte_(nom) + ' » est retiré de ' + faites + ' semaine(s).' + note };
}
// ── Planning 1.10 : SALARIÉS, colonnes E à G (l'initiale et la couleur fixes de l'atelier, le renfort) ──
// Les titres sont posés seulement si les trois colonnes sont VIDES ; si elles portent autre chose, rien n'est écrit, et c'est dit.
// La colonne D (« Compte de l'appli », verrouillée) n'est jamais touchée.
function plgSalariesAtelier_(ss) {
  const sh = ss.getSheetByName(PL_ONGLETS.salaries);
  if (!sh) return { ok: false, message: '⚠ Onglet ' + PL_ONGLETS.salaries + ' introuvable : les initiales et les couleurs de l’atelier ne peuvent pas y être fixées.' };
  const A = PL_SAL_A, nb = A.titres.length;
  if (sh.getMaxColumns() < A.colRenfort) sh.insertColumnsAfter(sh.getMaxColumns(), A.colRenfort - sh.getMaxColumns());
  const n = Math.max(1, sh.getLastRow()), v = sh.getRange(1, A.colCode, n, nb).getValues();
  if (A.reperes.every((r, k) => plNorm_(v[0][k]).indexOf(r) === 0)) return { ok: true, sh: sh, cree: false };
  const occupe = v.map(r => r.map(plTexte_).filter(Boolean)[0]).filter(Boolean)[0];
  if (occupe) return { ok: false, message: '⚠ Onglet ' + PL_ONGLETS.salaries + ' : les colonnes E à G portent déjà autre chose (« ' + occupe.slice(0, 30) + ' »). Les initiales et les couleurs fixes de l’atelier, et le renfort, '
    + 'ne sont pas installés : libère ces trois colonnes, puis relance « Vérifier l’atelier ».' };
  sh.getRange(1, A.colCode, 1, nb).setValues([A.titres]).setFontWeight('bold');
  const lignes = Math.max(1, Math.min(sh.getMaxRows() - 1, Math.max(200, n)));
  sh.getRange(2, A.colCode, lignes, 1).setNumberFormat('@');
  sh.getRange(2, A.colRenfort, lignes, 1).setNumberFormat('@');
  return { ok: true, sh: sh, cree: true };
}
// L'initiale et la couleur des gars affichés dans PRÉVISION ATELIER sont écrites dans SALARIÉS quand leur case est VIDE (une case
// remplie n'est jamais réécrite). Appelée par les menus seulement (« Vérifier l'atelier », « Ajouter un gars », « Renfort à
// l'atelier ») : jamais pendant une frappe, jamais la nuit. Rend les lignes à dire.
function plgFixerAtelier_(ss) {
  const dits = [];
  if (typeof pagLire_ !== 'function' || !ss.getSheetByName(PA_ONGLETS.prevision)) return dits;
  const inst = plgSalariesAtelier_(ss);
  if (!inst.ok) return [inst.message];
  if (inst.cree) dits.push('✅ Onglet ' + PL_ONGLETS.salaries + ' : colonnes « Initiales à l’atelier », « Couleur à l’atelier (1 à 8) » et « Renfort à l’atelier » ajoutées (E à G).');
  const lu = pagLire_(ss, plgAujourdhui_());
  if (!lu) return dits;
  const sh = inst.sh, A = PL_SAL_A, fiche = lu.aVenir.fiche || {}, gars = paGarsFixes_(lu.gars.map(g => g.nom), fiche), fixes = [];
  gars.forEach(g => {
    if (g.fixe.code && g.fixe.numero) return;
    const f = fiche[plNorm_(g.nom)];
    let ligne = f ? f.ligne : 0;
    if (!ligne) { ligne = Math.max(2, sh.getLastRow() + 1); sh.getRange(ligne, 1, 1, 3).setNumberFormat('@').setValues([[g.nom, 'Atelier', '']]); }
    const codeEcrit = f ? plTexte_(f.code) : '', numeroEcrit = f ? plTexte_(f.numero) : '';
    if (!g.fixe.code && !codeEcrit) sh.getRange(ligne, A.colCode).setNumberFormat('@').setValue(g.code);
    if (!g.fixe.numero && !numeroEcrit) sh.getRange(ligne, A.colCouleur).setValue(g.numero);
    if ((!g.fixe.code && !codeEcrit) || (!g.fixe.numero && !numeroEcrit)) fixes.push(g.nom + ' (' + g.code + ', couleur ' + g.numero + ')');
    if (!g.fixe.code && codeEcrit) dits.push('⚠ ' + PL_ONGLETS.salaries + ' : l’initiale « ' + codeEcrit + ' » de ' + g.nom + ' est déjà celle d’un autre gars de l’atelier (ou n’est pas lisible) : il est affiché « ' + g.code + ' ». Corrige sa case, colonne E.');
    if (!g.fixe.numero && numeroEcrit) dits.push('⚠ ' + PL_ONGLETS.salaries + ' : la couleur « ' + numeroEcrit + ' » de ' + g.nom + ' est déjà celle d’un autre gars de l’atelier (ou n’est pas un numéro de 1 à ' + PA_COULEURS.length + ') : il a la couleur ' + g.numero + '. Corrige sa case, colonne F.');
  });
  if (fixes.length) dits.push('✅ ' + PL_ONGLETS.salaries + ' : initiale et couleur fixées pour ' + fixes.join(', ') + '. Tu peux les changer (colonnes E et F), puis relancer « Vérifier l’atelier ».');
  return dits;
}
// La marque de renfort d'un gars (colonne G) : écrite, ou effacée (renfort = null). Le gars est noté dans SALARIÉS s'il n'y est pas.
function plgMarquerRenfort_(ss, nom, renfort) {
  const inst = plgSalariesAtelier_(ss);
  if (!inst.ok) return inst;
  const sh = inst.sh, n = sh.getLastRow(), noms = n >= 2 ? sh.getRange(2, 1, n - 1, 1).getValues() : [];
  let ligne = noms.findIndex(r => plNorm_(r[0]) === plNorm_(nom)) + 2;
  if (ligne < 2) {
    if (!renfort) return { ok: true };
    ligne = Math.max(2, n + 1);
    sh.getRange(ligne, 1, 1, 3).setNumberFormat('@').setValues([[plTexte_(nom), 'Atelier', '']]);
  }
  const texte = plRenfortEcrire_(renfort);
  if (!texte && !plTexte_(sh.getRange(ligne, PL_SAL_A.colRenfort).getValue())) return { ok: true };
  sh.getRange(ligne, PL_SAL_A.colRenfort).setNumberFormat('@').setValue(texte);
  return { ok: true };
}
// ── Planning 1.10 : RENFORT À L'ATELIER — un gars (un poseur, un intérimaire) à l'atelier pour quelques semaines ──
function menuRenfortAtelier() {
  return plgCommande_('Renfort à l’atelier', (ss, ui) => {
    const titre = 'Renfort à l’atelier';
    const rep = ui.prompt(titre, 'Qui vient en renfort à l’atelier ?\n\nSon nom comme dans le planning (un poseur), ou le nom d’un intérimaire (exemple : Kévin L.) :', ui.ButtonSet.OK_CANCEL);
    if (rep.getSelectedButton() !== ui.Button.OK) return null;
    const qui = plgRenfortQui_(ss, rep.getResponseText());
    if (qui.erreur) { ui.alert(titre, qui.erreur, ui.ButtonSet.OK); return qui; }
    if (!qui.connu && ui.alert(titre, '« ' + qui.nom + ' » n’est pas dans le planning.\n\nC’est un NOUVEAU gars (un intérimaire) ?\n\nOui = je le crée. Non = j’arrête (vérifie l’orthographe du nom).', ui.ButtonSet.YES_NO) !== ui.Button.YES) return null;
    const actuel = qui.renfort ? 'Renfort actuel de ' + qui.nom + ' : ' + plRenfortEcrire_(qui.renfort) + '.\n\n' : '';
    const sem = ui.prompt(titre, actuel + qui.nom + ' : de quelle semaine à quelle semaine ?\n\nExemples : « 3 » (la semaine 3 seule) ; « 3 à 5 ». Pour terminer son renfort : « 0 ».', ui.ButtonSet.OK_CANCEL);
    if (sem.getSelectedButton() !== ui.Button.OK) return null;
    const r = plgRenfort_(ss, qui, sem.getResponseText());
    ui.alert(titre, r.message, ui.ButtonSet.OK);
    return r;
  });
}
// Qui est désigné : un gars du planning (semaine en cours et suivantes) ou de SALARIÉS, par son nom ou par le début de son nom ;
// sinon un nouveau gars. Rend { nom, connu, pose (il a une ligne de pose : il y reviendra), renfort (sa marque actuelle), vehicule }, ou { erreur }.
function plgRenfortQui_(ss, saisie) {
  const t = plTexte_(saisie);
  if (!t) return { erreur: 'Écris d’abord le nom du gars.' };
  const lundi0 = plLundi_(plgAujourdhui_()), semaines = plgOngletsSemaine_(ss).filter(x => x.lundi >= lundi0).map(x => plgLireSemaine_(x.sh));
  const sal = pagSalaries_(ss), noms = [], ajouter = n => { const x = plTexte_(n); if (x && !noms.some(y => plNorm_(y) === plNorm_(x))) noms.push(x); };
  semaines.forEach(s => s.pose.concat(s.atelier).forEach(g => ajouter(g.nom)));
  Object.keys(sal.parNom).forEach(k => ajouter(sal.parNom[k].nom));
  const exact = noms.filter(n => plNorm_(n) === plNorm_(t)), debut = noms.filter(n => plNorm_(n).indexOf(plNorm_(t)) === 0);
  if (!exact.length && debut.length > 1) return { erreur: '« ' + t.slice(0, 30) + ' » désigne plusieurs gars (' + debut.join(', ') + ') : écris un nom plus long.' };
  const nom = exact[0] || debut[0] || t, fiche = sal.parNom[plNorm_(nom)] || null;
  const aLaPose = semaines.some(s => s.pose.some(g => plNorm_(g.nom) === plNorm_(nom))), aLAtelier = semaines.some(s => s.atelier.some(g => plNorm_(g.nom) === plNorm_(nom)));
  const renfort = fiche ? fiche.renfort : null;
  // (relecture du 11/12) un gars qui a une ligne à l'atelier SANS marque de renfort est un gars de l'atelier : le menu ne le prend jamais
  // pour un renfort (une faute de nom l'aurait retiré de l'atelier à la fin du « renfort »)
  if (!renfort && aLAtelier) return { erreur: nom + ' est déjà à l’atelier dans le planning, sans renfort noté : c’est un gars de l’atelier, rien n’est changé.\n\n'
    + 'Le renfort sert à y amener un poseur ou un intérimaire pour quelques semaines. Pour retirer ' + nom + ' de l’atelier : menu « Retirer un gars… ».' };
  // … et un gars qui a une ligne de pose y revient toujours, même si une vieille marque (un ancien intérimaire) ne le disait pas
  return { nom: nom, connu: !!(exact.length || debut.length), pose: aLaPose || !!(renfort && renfort.pose), renfort: renfort, vehicule: fiche ? fiche.vehicule : '' };
}
// Le renfort est noté (SALARIÉS, colonne G) et les semaines déjà créées, à partir de la semaine en cours, sont mises d'accord.
// Les semaines passées ne changent jamais ; les semaines pas encore créées suivront à « Créer la semaine suivante ».
function plgRenfort_(ss, qui, saisie) {
  if (!qui || qui.erreur) return { ok: false, message: 'Pas fait : ' + (qui ? qui.erreur : 'aucun gars n’est désigné') };
  const aujourdhui = plgAujourdhui_(), lundi0 = plLundi_(aujourdhui), courante = plNomOnglet_(lundi0);
  const lu = plRenfortSaisie_(saisie, x => { const s = cdSemaine_(plTexte_(x), aujourdhui); return s && !s.erreur && s.code && !s.estimee ? s.code : ''; });
  if (lu.erreur) return { ok: false, message: 'Pas fait : ' + lu.erreur + '.' };
  let marque = null, encore = '';
  if (lu.fin) {
    if (!qui.renfort) return { ok: false, message: 'Pas fait : ' + qui.nom + ' n’a pas de renfort en cours, il n’y a rien à terminer.' };
    // TERMINER : le renfort s'arrête à la fin de la semaine dernière — ou, si sa ligne d'atelier porte encore quelque chose dans une
    // semaine déjà créée, à la fin de la DERNIÈRE de ces semaines-là (rien n'est jamais effacé, et aucune ligne ne reste sans marque)
    let fin = plNomOnglet_(plDecaler_(lundi0, -7));
    plgOngletsSemaine_(ss).filter(x => x.lundi >= lundi0).forEach(x => {
      const g = plgLireSemaine_(x.sh).atelier.filter(y => plNorm_(y.nom) === plNorm_(qui.nom))[0], code = plNomOnglet_(x.lundi);
      if (g && g.jours.some(v => plTexte_(v)) && code > fin && code <= qui.renfort.a) { fin = code; encore = code; }
    });
    marque = { de: qui.renfort.de, a: fin, pose: !!qui.pose };
  } else {
    if (lu.a < courante) return { ok: false, message: 'Pas fait : la semaine ' + lu.a + ' est déjà passée (nous sommes en ' + courante + ').' };
    marque = { de: lu.de, a: lu.a, pose: !!qui.pose };
  }
  const inst = plgSalariesAtelier_(ss);
  if (!inst.ok) return { ok: false, message: inst.message };
  const listes = plgListes_(ss), faits = [], remarques = [], onglets = plgOngletsSemaine_(ss).filter(x => x.lundi >= lundi0), chefs = plgChefs_(ss);
  let vehicule = plTexte_(qui.vehicule);
  onglets.forEach(x => { if (vehicule) return; const g = plgLireSemaine_(x.sh).pose.filter(y => plNorm_(y.nom) === plNorm_(qui.nom))[0]; if (g) vehicule = plTexte_(g.vehicule); });
  onglets.forEach(x => {
    const r = plAppliquerRenforts_(plgLireSemaine_(x.sh), [{ nom: qui.nom, de: marque.de, a: marque.a, pose: marque.pose, vehicule: vehicule,
      ancien: qui.renfort ? { de: qui.renfort.de, a: qui.renfort.a } : null }], false, chefs);     // un renfort raccourci ou déplacé : les semaines qui n'y sont plus sont défaites
    if (r.faits.length) plgEcrireSemaine_(ss, x.sh, r.semaine, listes);
    r.faits.forEach(f => faits.push(f)); r.remarques.forEach(f => remarques.push(f));
  });
  plgNoterSalarie_(ss, qui.nom, marque.pose ? 'pose' : 'atelier', vehicule);
  plgMarquerRenfort_(ss, qui.nom, marque.de <= marque.a ? marque : null);
  try { plgFixerAtelier_(ss).forEach(x => { if (x.indexOf('⚠') === 0) remarques.push(x.replace(/^⚠\s*/, '')); }); } catch (err) { console.error('renfort à l’atelier, initiales :', err && err.message); }
  plgRecalculerAtelier_(ss);
  const tete = lu.fin ? (encore ? 'Le renfort de ' + qui.nom + ' s’arrête à la fin de la semaine ' + encore + ' : sa ligne d’atelier porte encore quelque chose jusque-là (retire-le et relance « 0 » pour l’arrêter plus tôt).'
    : 'Le renfort de ' + qui.nom + ' est terminé.') : qui.nom + ' est en renfort à l’atelier ' + (marque.de === marque.a ? 'la semaine ' + marque.de : 'de ' + marque.de + ' à ' + marque.a) + (marque.pose ? ', puis il revient à la pose' : '') + '.';
  return { ok: true, marque: marque, faits: faits, remarques: remarques, message: tete
    + (faits.length ? '\n\nDans les semaines déjà créées :\n• ' + faits.join('\n• ') : '\n\nAucune semaine déjà créée n’a changé.')
    + (remarques.length ? '\n\n⚠ À regarder :\n• ' + remarques.join('\n• ') : '')
    + (lu.fin ? '' : '\n\nLes semaines pas encore créées suivront toutes seules, à « Créer la semaine suivante ». Il ne compte dans la charge de l’atelier que ces semaines-là.'
      + (marque.pose ? ' Pendant son renfort, il n’a plus de ligne de pose : il ne reçoit pas de chantier dans l’appli ces semaines-là.' : '')) };
}
// ── Planning 1.34 : SALARIÉS, colonne H « Chef d'équipe (pose) » ──
// Les chefs d'équipe : { nom sans majuscules ni accents : true }. La case est cochée, ou porte « x », « oui » ou « chef ».
// Sans la colonne (son titre ne commence pas par « Chef »), personne n'est chef : ordre alphabétique dans chaque véhicule.
function plgChefs_(ss) {
  const chefs = {};
  try {
    const sh = ss.getSheetByName(PL_ONGLETS.salaries), C = PL_SAL_CHEF;
    if (!sh || sh.getMaxColumns() < C.col || sh.getLastRow() < 2) return chefs;
    const v = sh.getRange(1, 1, sh.getLastRow(), C.col).getValues();
    if (plNorm_(v[0][C.col - 1]).indexOf(C.repere) !== 0) return chefs;
    for (let i = 1; i < v.length; i++) {
      const nom = plNorm_(v[i][0]), x = v[i][C.col - 1];
      if (nom && (x === true || /^(x|oui|o|vrai|true|chef)$/i.test(plTexte_(x)))) chefs[nom] = true;
    }
  } catch (err) { console.error('chefs d’équipe :', err && err.message); }
  return chefs;
}
// La colonne H est posée si elle est VIDE (titre, et une case à cocher en face de chaque gars) ; ensuite, un gars ajouté reçoit
// sa case. Une case n'est posée que sur une case VIDE d'une ligne qui porte un nom : rien n'est jamais réécrit, et la dernière
// ligne remplie de l'onglet ne change pas. Si la colonne porte autre chose, rien n'est écrit, et c'est dit. La colonne D
// (« Compte de l'appli ») n'est jamais touchée. Appelée par les menus et la case « Vérifier la semaine », jamais par une frappe
// dans une case du planning, jamais la nuit. Rend la ligne à dire ('' : rien à dire).
function plgInstallerChef_(ss) {
  const sh = ss.getSheetByName(PL_ONGLETS.salaries), C = PL_SAL_CHEF;
  if (!sh) return '';
  if (sh.getMaxColumns() < C.col) sh.insertColumnsAfter(sh.getMaxColumns(), C.col - sh.getMaxColumns());
  const n = Math.max(1, sh.getLastRow()), noms = sh.getRange(1, 1, n, 1).getValues(), v = sh.getRange(1, C.col, n, 1).getValues();
  const installee = plNorm_(v[0][0]).indexOf(C.repere) === 0;
  if (!installee) {
    // des cases à cocher déjà là, sans titre : elles sont adoptées (seul le titre est écrit)
    const occupe = v.filter(l => typeof l[0] !== 'boolean').map(l => plTexte_(l[0])).filter(Boolean)[0];
    if (occupe) return '⚠ Onglet ' + PL_ONGLETS.salaries + ' : la colonne H porte déjà autre chose (« ' + occupe.slice(0, 30) + ' »). La case « Chef d’équipe » n’y est pas installée : '
      + 'dans chaque véhicule, les gars sont rangés par ordre alphabétique. Libère la colonne H, puis relance « Vérifier la semaine ».';
    // format automatique : une colonne ajoutée à droite d'une colonne au format texte en hérite, et une case à cocher au format
    // texte afficherait « FALSE » (la colonne ne porte que des cases à cocher ou rien : aucun texte ne change)
    try { sh.getRange(1, C.col, sh.getMaxRows(), 1).setNumberFormat('General'); } catch (err) { console.error('chef d’équipe, format :', err && err.message); }
    sh.getRange(1, C.col).setValue(C.titre).setFontWeight('bold');
  }
  // une case à cocher sur chaque case VIDE en face d'un nom (par suites de lignes voisines)
  let debut = 0;
  const poser = fin => { if (debut) sh.getRange(debut, C.col, fin - debut + 1, 1).insertCheckboxes(); debut = 0; };
  for (let i = 1; i < n; i++) {
    const libre = plTexte_(noms[i][0]) && v[i][0] === '';
    if (libre && !debut) debut = i + 1;
    if (!libre) poser(i);
  }
  poser(n);
  return installee ? '' : '✅ Onglet ' + PL_ONGLETS.salaries + ' : colonne H « ' + C.titre + ' » ajoutée. Coche le chef d’équipe de chaque véhicule, puis relance « Vérifier la semaine » : il passera en tête de son véhicule.';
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
    ui.alert('Vérifier la semaine ' + r.nom, 'La semaine a été remise d’aplomb (saisies complétées, couleurs, ordre des gars).\n\n' + texte, ui.ButtonSet.OK);
    // planning 1.3 : les tâches de l'atelier qui ne sont pas dans la liste — proposer de les y ajouter
    if (r.horsListe.length) {
      const liste = r.horsListe.slice(0, 15).map(x => '• ' + x).join('\n');
      const oui = ui.alert('Tâches de l’atelier hors liste', 'Ces tâches sont écrites dans la semaine, mais ne sont pas dans la liste des tâches (onglet ' + PL_ONGLETS.listes + ', colonne K) :\n' + liste
        + '\n\nLes ajouter à la liste ? Elles seront alors reconnues par leur début (3 lettres) ou par leurs initiales.', ui.ButtonSet.YES_NO) === ui.Button.YES;
      if (oui) { r.ajoutees = plgAjouterTaches_(ss, r.horsListe); ui.alert('Tâches de l’atelier', r.ajoutees + ' tâche(s) ajoutée(s) à la liste.', ui.ButtonSet.OK); }
    }
    return r;
  });
}
// onglet : la semaine à vérifier (sinon celle qui est ouverte). Le résultat est aussi écrit à côté de la case « Vérifier la semaine ».
function plgVerifier_(ss, onglet) {
  const sh = onglet || plgSemaineActive_(ss);
  plgTachesParDefaut_(ss);
  const listes = plgListes_(ss);
  plgRefaireChoix_(ss, listes);
  // (planning 1.34) le chef d'équipe de chaque véhicule : SALARIÉS, colonne H (posée ici si elle manque)
  let chef = '';
  const lue = plgLireSemaine_(sh);                       // lue d'abord : un onglet illisible arrête tout ici, avant d'écrire dans SALARIÉS
  try { chef = plgInstallerChef_(ss); } catch (err) { console.error('vérifier la semaine, chef d’équipe :', err && err.message); }
  // une semaine PASSÉE et publiée ne se republie pas : la remarque « pas rangée » ne lui est pas faite
  const r = plVerifier_(lue, Object.assign({}, listes.index, { chefs: plgChefs_(ss), semainePassee: lue.lundi < plLundi_(plgAujourdhui_()) }));
  if (chef) r.remarques.push(chef);
  // Un onglet resté aux largeurs que posait le programme 1.0 (jamais réglées à la main) prend les nouvelles, plus larges ;
  // dès qu'une largeur a été réglée à la main, aucune n'est touchée
  const anciennes = plgLargeurs_(sh).every((x, i) => x === PL_LARGEURS_1_0[i]);
  plgEcrireSemaine_(ss, sh, r.semaine, listes, anciennes ? PL_LARGEURS : null);
  const v = listes.vehicules.map(x => plNorm_(x.nom));
  r.semaine.pose.forEach(g => { if (plTexte_(g.vehicule) && v.indexOf(plNorm_(g.vehicule)) < 0) r.remarques.push(g.nom + ' : le véhicule « ' + g.vehicule + ' » n’est pas dans la liste (pas de couleur).'); });
  const resultat = sh.getRange(PL_S.ligPublier, PL_S.colVerifEtat);
  resultat.setValue(plResumeVerif_(r.remarques, plgQuand_()));
  if (r.remarques.length) resultat.setNote(r.remarques.slice(0, 40).join('\n'));
  return { nom: sh.getName(), remarques: r.remarques, horsListe: r.horsListe || [] };
}
// Planning 1.3 — ajoute des tâches à la liste des tâches de l'atelier (LISTES, colonne K), sous la dernière ; jamais de doublon.
// Rend le nombre de tâches ajoutées.
function plgAjouterTaches_(ss, taches) {
  const li = ss.getSheetByName(PL_ONGLETS.listes);
  if (!li) return 0;
  const n = Math.max(1, Math.min(PL_L.max, li.getLastRow() - PL_L.lig1 + 1));
  const v = li.getRange(PL_L.lig1, PL_L.colTache, n, 1).getValues().map(x => plTexte_(x[0])), deja = {}, nouvelles = [];
  let dernier = 0;
  v.forEach((x, i) => { if (x) { deja[plNorm_(x)] = true; dernier = i + 1; } });
  (taches || []).forEach(x => { const tache = plTexte_(x); if (tache && !deja[plNorm_(tache)]) { deja[plNorm_(tache)] = true; nouvelles.push([tache]); } });
  if (!nouvelles.length) return 0;
  li.getRange(PL_L.lig1 + dernier, PL_L.colTache, nouvelles.length, 1).setNumberFormat('@').setValues(nouvelles);
  return nouvelles.length;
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
// Le nom de l'onglet ouvert (à lire AVANT de créer un onglet : Google ouvre tout onglet qu'il crée)
function plgActif_(ss) { try { const a = ss.getActiveSheet(); return a ? a.getName() : ''; } catch (err) { return ''; } }
// Planning 1.8 : une commande qui vient de CRÉER un onglet (PRÉVISION ATELIER, PLACEMENTS À VENIR…) range tout de suite les
// onglets : le nouvel onglet va à sa place, l'onglet technique est caché, sans attendre la nuit ni « Ranger les onglets ».
// bilan = les lignes de la commande ; actif = l'onglet ouvert avant elle (il le reste). Rend les lignes à ajouter au bilan.
function plgRangerApresCreation_(ss, actif, bilan) {
  if (typeof oggRanger_ !== 'function' || !bilan.some(x => /^✅ Onglet .* créé/.test(x))) return [];
  try {
    const r = oggRanger_(ss, plgAujourdhui_(), { actif: actif || '' });
    if (!r.ok) return [];                                  // aucune semaine dans le classeur : rien à ranger
    return ['✅ Onglets rangés : ' + ogTexte_({ accueil: r.accueil, deplaces: r.deplaces, masques: r.masques, colores: r.colores }) + '.']
      .concat(r.remarques.map(x => '⚠ Rangement des onglets : ' + x + '.'));
  } catch (err) { return ['⚠ Les onglets n’ont pas pu être rangés (' + String(err && err.message).slice(0, 100) + ') : menu « Ranger les onglets ».']; }
}
// ── Lot 16 : les séries d'atelier ──
function menuInstallerSeries() {
  return plgCommande_('Installer les séries d’atelier', (ss, ui) => {
    const actif = plgActif_(ss), r = srgInstaller_(ss);
    plgRangerApresCreation_(ss, actif, r).forEach(x => r.push(x));
    ui.alert('Installer les séries d’atelier', r.join('\n'), ui.ButtonSet.OK);
    return r;
  });
}
// ── Lot 16 C : les commandes d'atelier ──
function menuInstallerCommandes() {
  return plgCommande_('Installer les commandes d’atelier', (ss, ui) => {
    const r = cdgInstaller_(ss, plgAujourdhui_()), faits = r.faits.slice();
    // La reprise du premier jour : sans cela, toutes les séries déjà en cours sortiraient dans « À COMMANDER »
    // (posée une fois, à la première installation allée au bout : une installation coupée en route la repose à la relance)
    const n = r.premiere && r.aCommander ? r.aCommander[CD_FAM.portes].concat(r.aCommander[CD_FAM.vitrage]).filter((x, k, t) => t.indexOf(x) === k).length : 0;
    if (n) {
      const oui = ui.alert('Installer les commandes d’atelier', n + ' série(s) en cours n’ont pas de ligne de commande (' + cdResume_(r.aCommander) + ').\n\n'
        + 'Les marquer « ' + CD_SANS + ' » (rien à commander) ? Tu effaceras ensuite « ' + CD_SANS + ' » sur les quelques séries réellement à commander '
        + '(onglet ' + SR_ONGLETS.series + ', colonnes « Portes commandées » et « Vitrage commandé »).\n\nNon : elles restent toutes dans l’onglet ' + CD_ONGLETS.aCommander + '.', ui.ButtonSet.YES_NO) === ui.Button.YES;
      faits.push(oui ? '✅ ' + cdgMarquerSans_(ss, plgAujourdhui_()) + ' case(s) marquée(s) « ' + CD_SANS + ' » dans ' + SR_ONGLETS.series + '.' : '• Les séries en cours sont laissées dans ' + CD_ONGLETS.aCommander + '.');
    }
    ui.alert('Installer les commandes d’atelier', faits.join('\n'), ui.ButtonSet.OK);
    return faits;
  });
}
function menuAfficherCommandes() {
  return plgCommande_('Afficher toutes les commandes', (ss, ui) => {
    const fait = cdgAfficherTout_(ss);
    ui.alert('Afficher toutes les commandes', fait ? 'Toutes les lignes de l’onglet ' + CD_ONGLETS.commandes + ' sont visibles. Les commandes reçues depuis plus de ' + CD_MASQUER_RECUES_JOURS + ' jours et les annulées depuis plus de ' + CD_MASQUER_JOURS
      + ' jours seront masquées de nouveau au prochain passage de nuit (ou à « Vérifier l’atelier »).' : 'Les commandes d’atelier ne sont pas installées : menu Planning Loué → Installer les commandes d’atelier.', ui.ButtonSet.OK);
    return fait;
  });
}
// Planning 1.9 et 1.31 : ranger COMMANDES (l'ordre : cdOrdre_), puis le calcul
function menuRangerCommandes() {
  return plgCommande_('Ranger les commandes', (ss, ui) => {
    const r = cdgSousVerrou_(() => { const x = cdgRangerSeul_(ss); if (x) cdgCalculer_(ss, plgAujourdhui_(), { masquer: true }); return x; });
    ui.alert('Ranger les commandes', !r ? 'Les commandes d’atelier ne sont pas installées : menu Planning Loué → Installer les commandes d’atelier.'
      : r.pourquoi ? 'Rien n’a été rangé : ' + r.pourquoi + '.'
      : r.rangees ? r.rangees + ' ligne(s) déplacée(s) : en haut les commandes passées pas encore reçues (la plus ancienne d’abord), puis celles à commander, puis les reçues (la plus récente d’abord), puis les annulées. Aucune ligne n’est supprimée.'
      : 'Tout est déjà rangé : les commandes passées en haut, puis celles à commander, les reçues, les annulées.', ui.ButtonSet.OK);
    return r;
  });
}
// Planning 1.28 : le retour arrière de À COMMANDER (les trois listes côte à côte), sans supprimer l'onglet
function menuDispositionAvant() {
  return plgCommande_('Remettre À COMMANDER comme avant', (ss, ui) => {
    const titre = 'À COMMANDER : revenir aux listes côte à côte';
    if (ui.alert(titre, 'Les trois listes seront remises côte à côte, et « BONS PRÊTS, PAS PARTIS » redeviendra une formule (sans ligne « ➕ » ni case « Commandée »). ' + CD_ONGLETS.commandes
      + ' n’est pas touché.\n\nÀ faire seulement pour revenir au planning 1.25, 1.26 ou 1.27. Continuer ?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return 'annulé';
    const r = cdgDispositionAvant_(ss);
    ui.alert(titre, r.message, ui.ButtonSet.OK);
    return r;
  });
}
// Vérifier l'atelier : refait le calcul des états, masque les séries faites depuis 7 jours, et dit ce qui est à regarder. Ne bloque
// jamais rien. Lot 16 C : fait de même pour les commandes. Planning 1.6 : crée l'onglet PRÉVISION ATELIER s'il manque, retire les
// anciennes zones à droite des semaines, redessine la prévision EN ENTIER et liste les écarts entre les deux vues.
function menuVerifierAtelier() {
  return plgCommande_('Vérifier l’atelier', (ss, ui) => {
    const r = plgVerifierAtelier_(ss);
    ui.alert('Vérifier l’atelier', r.message, ui.ButtonSet.OK);
    // (planning 1.11) les titres de tâche restés seuls dans les semaines à venir : retirés seulement sur accord (rien ne distingue
    // un reste d'un mot tapé seul à la main)
    if (r.titresSeuls && r.titresSeuls.length && typeof pagTitresSemaines_ === 'function') {
      const oui = ui.alert('Titres de tâche seuls', r.titresSeuls.length + ' titre(s) de tâche sans rien dessous, à partir d’aujourd’hui :\n' + pagTexteTitresSeuls_(r.titresSeuls)
        + '.\n\nLes retirer des semaines ? (Oui : ils sont effacés, le reste des cases ne bouge pas. Non : rien n’est touché.)', ui.ButtonSet.YES_NO) === ui.Button.YES;
      if (oui) {
        const x = pagTitresSemaines_(ss, plgAujourdhui_(), true);
        r.titresRetires = x.retires;
        ui.alert('Titres de tâche seuls', x.retires + ' titre(s) retiré(s).', ui.ButtonSet.OK);
      }
    }
    // (planning 1.12) une série faite (ou annulée) encore écrite dans des cases à venir : retirée de ces cases seulement sur accord
    if (r.fermees && r.fermees.length && typeof pagFermees_ === 'function') {
      const oui = ui.alert('Séries faites ou annulées encore placées', 'Ces séries sont fermées, mais encore écrites dans des cases à venir :\n' + pagTexteFermees_(r.fermees)
        + '\n\nLes retirer de ces cases ? (Oui : la série est retirée de ces cases-là, le reste de chaque case ne bouge pas, les jours passés non plus. Non : rien n’est touché.)', ui.ButtonSet.YES_NO) === ui.Button.YES;
      if (oui) {
        const x = pagFermees_(ss, plgAujourdhui_(), true);
        r.fermeesRetirees = x.retirees;
        try { srgCalculer_(ss, plgAujourdhui_(), { force: true }); } catch (err) { console.error('vérifier l’atelier, après le retrait :', err && err.message); }
        ui.alert('Séries faites ou annulées encore placées', x.retirees + ' case(s) corrigée(s).' + (x.refus.length ? '\nPas fait : ' + x.refus.slice(0, 5).join(' ; ') + '.' : ''), ui.ButtonSet.OK);
      }
    }
    return r;
  });
}
function plgVerifierAtelier_(ss) {
  if (!ss.getSheetByName(SR_ONGLETS.series)) return { ok: false, remarques: [], message: 'Les séries d’atelier ne sont pas installées : menu Planning Loué → Installer les séries d’atelier.' };
  let posees = 0;
  const installe = [], actif = plgActif_(ss);
  // planning 1.11 : « Faite le » passe juste avant les cases de commande (échange des colonnes 9 et 15 de SÉRIES), quand le serveur
  // de l'appli et le programme de publication savent la lire aux deux places
  try { const e = srgEchanger_(ss, plgAujourdhui_(), 'aller'); if (e && e.texte) installe.push(e.texte); }
  catch (err) { installe.push('⚠ Onglet ' + SR_ONGLETS.series + ' : « Faite le » n’a pas pu être déplacée (' + String(err && err.message).slice(0, 120) + ').'); }
  // (relecture du 11/12/2026) un déplacement arrêté en route : on s'arrête là, rien d'autre n'est lu ni écrit dans SÉRIES
  srgDisposition_(ss);
  if (SR_DISPO.bloque) return { ok: false, remarques: installe, message: (installe.length ? installe.join('\n') + '\n\n' : '') + 'Onglet ' + SR_ONGLETS.series + ' : ses colonnes ne sont pas dans un ordre connu. '
    + 'Rien d’autre n’a été vérifié. Relance « Vérifier l’atelier » ; si ce message revient, ne touche à rien dans ' + SR_ONGLETS.series + ' et dis-le à Claude.' };
  // … et les séries tapées dans PRÉVISION ATELIER qui attendent leur numéro
  try {
    const reg0 = srgRegistre_(ss), toutes = reg0 && typeof paEnAttente_ === 'function' ? paEnAttente_(reg0.lignes) : [], attente = toutes.filter(x => !x.prevue);
    // (planning 1.17) les séries prévues n'attendent rien : elles sont seulement comptées
    const prevues = toutes.length - attente.length;
    if (prevues) installe.push('• ' + prevues + ' série(s) prévue(s) dans ' + PA_ONGLETS.prevision + ' (sans numéro : ok dans leur case « N° » pour les lancer).');
    if (attente.length) {
      const hier = plDecaler_(plgAujourdhui_(), -1), vieilles = attente.filter(x => x.depuis && x.depuis < hier).length;
      installe.push((vieilles ? '⚠ ' : '• ') + attente.length + ' série(s) tapée(s) dans ' + PA_ONGLETS.prevision + ' attendent leur numéro'
        + (vieilles ? ', dont ' + vieilles + ' depuis plus d’un jour : le serveur de l’appli passe-t-il (toutes les 10 minutes) ? Les séries sont-elles allumées dans Réglages ? Essaie le bouton « Numéroter… » de la page « Séries » de l’appli.'
          : ' (le serveur de l’appli le donne en 10 minutes ; la grille le montre au passage suivant).'));
    }
  } catch (err) { console.error('vérifier l’atelier, séries en attente :', err && err.message); }
  if (typeof pagNettoyerSemaine_ === 'function') ss.getSheets().forEach(sh => { try { if (pagNettoyerSemaine_(sh)) posees++; } catch (err) { console.error('vérifier l’atelier, zones :', err && err.message); } });
  // (planning 1.35) le plateau en gras rouge : la règle de couleur est posée sur toutes les semaines qui ne l'ont pas
  try {
    const n = plgPlateauPartout_(ss, plgAujourdhui_());
    if (n) installe.push('✅ Semaines : le véhicule dont le nom contient « ' + PL_PLATEAU + ' » est écrit en gras rouge (règle de couleur posée dans ' + n + ' onglet(s) ; rien n’est écrit dans les cases).');
  } catch (err) { console.error('vérifier l’atelier, le plateau en rouge :', err && err.message); }
  if (typeof pagInstaller_ === 'function') { try { pagInstaller_(ss).forEach(x => installe.push(x)); } catch (err) { installe.push('⚠ La prévision d’atelier n’a pas pu être installée (' + String(err && err.message).slice(0, 100) + ').'); } }
  plgRangerApresCreation_(ss, actif, installe).forEach(x => installe.push(x));
  // planning 1.9 : les titres de tâche restés seuls dans les semaines après une recopie (« Huisseries » sans sa série) sont retirés
  if (typeof pagNettoyerTitres_ === 'function') {
    try { pagNettoyerTitres_(ss, plgAujourdhui_()).forEach(x => installe.push(x)); }
    catch (err) { installe.push('⚠ Les titres de tâche restés seuls dans les semaines n’ont pas pu être retirés (' + String(err && err.message).slice(0, 100) + ').'); }
  }
  // planning 1.11 : RÉGLAGES ATELIER, l'ordre et le titre de chaque type ; les titres des semaines regroupés, les titres seuls listés
  let titresSeuls = [];
  try { srgTypesReglages_(ss).forEach(x => installe.push(x)); } catch (err) { installe.push('⚠ ' + SR_ONGLETS.reglages + ' : les colonnes « Ordre » et « Titre » des types n’ont pas pu être posées (' + String(err && err.message).slice(0, 100) + ').'); }
  if (typeof pagTitresSemaines_ === 'function') {
    try {
      const x = pagTitresSemaines_(ss, plgAujourdhui_(), false);
      titresSeuls = x.seuls;
      if (x.regroupees) installe.push('✅ ' + x.regroupees + ' case(s) des semaines à venir : le même titre de tâche était écrit deux fois, ses séries sont regroupées sous un seul.');
    } catch (err) { installe.push('⚠ Les titres de tâche des semaines n’ont pas pu être contrôlés (' + String(err && err.message).slice(0, 100) + ').'); }
  }
  // planning 1.9 : l'onglet SÉRIES en onglet de suivi (titres, colonnes grisées ; ne refait que ce qui manque)
  try { srgSuivi_(ss).forEach(x => installe.push(x)); } catch (err) { installe.push('⚠ Onglet ' + SR_ONGLETS.series + ' : la présentation du suivi n’a pas pu être posée (' + String(err && err.message).slice(0, 100) + ').'); }
  // planning 1.10 : l'initiale et la couleur fixes de chaque gars de l'atelier (SALARIÉS, colonnes E et F) — écrites ici, jamais pendant une frappe
  try { plgFixerAtelier_(ss).forEach(x => installe.push(x)); } catch (err) { installe.push('⚠ Les initiales et les couleurs de l’atelier n’ont pas pu être fixées dans ' + PL_ONGLETS.salaries + ' (' + String(err && err.message).slice(0, 100) + ').'); }
  // planning 1.19 : le calendrier des absences recompilé (et écrit dans les semaines déjà créées) avant le calcul
  try { if (typeof cagVerifier_ === 'function') cagVerifier_(ss, plgAujourdhui_()).lignes.forEach(x => installe.push(x)); }
  catch (err) { installe.push('⚠ Le calendrier des absences n’a pas pu être relu (' + String(err && err.message).slice(0, 100) + ').'); }
  // planning 1.31 : les séries faites descendent sous les autres, AVANT le calcul (qui remasque les lignes et redessine la grille)
  try {
    const x = srgRangerSeul_(ss);
    if (x && x.pourquoi) installe.push('Rangement de ' + SR_ONGLETS.series + ' : ' + x.pourquoi + '.');
    else if (x && x.rangees) installe.push('✅ Onglet ' + SR_ONGLETS.series + ' : ' + x.rangees + ' ligne(s) rangée(s) (les séries faites sous les autres, la plus récente en haut). Aucune ligne n’est supprimée.');
  } catch (err) { installe.push('⚠ Le rangement de ' + SR_ONGLETS.series + ' a échoué (' + String(err && err.message).slice(0, 100) + ').'); }
  const reglages = srgReglages_(ss);
  const r = srgCalculer_(ss, plgAujourdhui_(), { masquer: true, force: true });
  const remarques = installe.concat(reglages.problemes.map(p => 'RÉGLAGES ATELIER : ' + p + '.')).concat(srgSuitesRegles_(ss).problemes.map(p => 'RÉGLAGES ATELIER : ' + p + '.')).concat(r.remarques);
  // (planning 1.12) LA GRILLE DIT-ELLE TOUTES LES SÉRIES DE SÉRIES ? Contrôlé après le dessin, et dit EN TÊTE du message (les
  // remarques au-delà de la 25e ne sont pas affichées) ; puis la dernière panne du programme de publication, s'il y en a une.
  let fermees = [];
  try {
    const a = typeof pagAJour_ === 'function' ? pagAJour_(ss) : null;
    if (a && !a.ok) remarques.unshift('⚠ ' + PA_ONGLETS.prevision + ' ne dit pas la même chose que ' + SR_ONGLETS.series + (a.manquantes.length ? ' : ' + a.manquantes.length + ' série(s) n’y sont pas (' + a.manquantes.slice(0, 8).join(', ') + ')' : '')
      + '. Relance « Vérifier l’atelier » ; si ce message revient, copie-le à Claude.');
    if (r.pasDessine) remarques.unshift('⚠ ' + PA_ONGLETS.prevision + ' n’a pas été redessiné : ' + r.pasDessine + '. Copie ce message à Claude.');
    const panne = typeof pagPannePublication_ === 'function' ? pagPannePublication_(ss) : '';
    if (panne) remarques.unshift('⚠ Le programme de publication n’a pas pu mettre la grille à jour tout seul (' + panne + '). Elle vient d’être refaite ici ; si ce message revient, copie-le à Claude.');
    if (typeof pagFermees_ === 'function') fermees = pagFermees_(ss, plgAujourdhui_(), false).liste;
  } catch (err) { console.error('vérifier l’atelier, contrôle de la grille :', err && err.message); }
  // le programme de publication doit être à la même version (sinon son calcul de nuit ignore les placements des semaines à venir)
  if (typeof pagVersionPublication_ === 'function') { const v = pagVersionPublication_(ss); if (v) remarques.push(v); }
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
  return { ok: true, remarques: remarques, ecrites: r.ecrites, posees: posees, commandes: commandes, titresSeuls: titresSeuls, fermees: fermees,
    message: 'États recalculés (' + r.ecrites + ' cellule(s) mise(s) à jour), ' + r.masquees + ' série(s) faite(s) depuis plus de ' + SR_MASQUER_JOURS + ' jours masquée(s)'
      + (posees ? ', anciennes zones retirées de ' + posees + ' semaine(s)' : '') + '.\n' + (commandes && commandes.resume ? commandes.resume + '\n' : '') + '\n'
      + (remarques.length ? remarques.slice(0, 25).join('\n') + (remarques.length > 25 ? '\n… et ' + (remarques.length - 25) + ' autre(s).' : '') : 'Rien à signaler.') };
}
function menuAPropos() {
  const ui = SpreadsheetApp.getUi();
  ui.alert('Planning Loué', PL_VERSION + ' — ' + SR_VERSION + ' — ' + CD_VERSION + ' — ' + FR_VERSION + (typeof PV_VERSION === 'undefined' ? '' : ' — ' + PV_VERSION) + (typeof PA_VERSION === 'undefined' ? '' : ' — ' + PA_VERSION) + '\n\nCe programme ne touche que ce Sheet. Le PDF des gars et la liste des chantiers sont faits par le programme de publication, '
    + 'dans le compte de Loué.\n\nMode d’emploi : docs/guide-planning.md.', ui.ButtonSet.OK);
}

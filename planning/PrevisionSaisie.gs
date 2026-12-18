// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — lot 20 : PRÉVISION ATELIER, LA SAISIE (programme du planning seulement)
//
// Tout ce qui ÉCRIT dans une semaine à partir de PRÉVISION ATELIER : la frappe d'une initiale, le versement des placements gardés
// quand leur semaine est créée, « Placer une série » sur des jours sélectionnés.
// Les règles et le dessin sont dans PrevisionAtelier.gs (commun aux deux programmes). Ce fichier s'appuie sur Planning.gs
// (plgEcrireRiches_, plgColorer_, plgListes_…) : il n'entre PAS dans le programme de publication.
//
// LA CASE D'UN GARS, quand une série y arrive ou en part (les mêmes règles partout : frappe, versement, « Placer ») :
//   - ajout dans une case vide : « Huisseries » puis « B0012 Huiss. 901 » (planning 1.11 : le titre est celui du TYPE de la série,
//     réglé dans RÉGLAGES ATELIER — « Préparation » pour la plupart) ; dans une case qui ne contient QUE ce titre resté seul : la
//     série se glisse dessous ; dans une case qui porte déjà ce titre avec ses séries : dessous aussi, le titre n'est écrit qu'une fois ;
//     après une demi-absence : dessous ; dans une case occupée : AU-DESSUS, comme un bloc de plus (la journée est partagée) ;
//     au-delà de 3 travaux dans la case : refusé à la frappe (jamais au versement : un placement gardé n'est pas perdu) ;
//   - retrait : toutes les lignes qui commencent par le numéro de la série (« B0012 finir les bâtis » aussi), et le titre juste
//     au-dessus s'il est exactement la tâche de la série et qu'aucune autre série ni aucun chantier ne le suit. Le reste de la
//     case ne bouge pas.
// ═══════════════════════════════════════════════════════════════════════════════

// Le titre du bloc d'une série dans une case (comme la frappe « hui b12 ») et sa ligne (« B0012 Huiss. 901 »)
function pagTexteSerie_(numero, reg, types, listes) {
  const serie = reg.parNumero[numero];
  if (!serie) return null;
  // (planning 1.13) une série qui attend son numéro : « ⏳a3f9 LES LILAS — Bât. A » sous le titre de son type
  if (serie.attente) return { tache: srTitre_(serie.type, types), ligne: srTexteAttente_(serie) };
  return { tache: srTitre_(serie.type, types), ligne: srTexteCase_(serie, types, listes.index) };
}
// EXÉCUTER des opérations dans UN onglet de semaine. ops = [{ numero, jour, ajouter, retirer }].
// Chaque case est lue à l'instant, écrite avec ses numéros en petit ; les hauteurs et les couleurs sont refaites.
// Rend { faits, echecs: [{ numero, jour, nom, raison }] }. o.sansLimite : pas de limite de travaux par case (versement).
function pagAppliquerSemaine_(ss, sh, ops, o) {
  const echecs = [], echec = (op, nom, raison) => echecs.push({ numero: op.numero, jour: op.jour, nom: nom, raison: raison });
  const tous = op => op.ajouter.concat(op.retirer);
  if (!sh) { ops.forEach(op => tous(op).forEach(n => echec(op, n, 'l’onglet de la semaine a disparu'))); return { faits: 0, echecs: echecs }; }
  const nb = sh.getLastRow(), valeurs = nb >= PL_S.lig1 ? sh.getRange(1, 1, nb, PL_S.nbCol).getValues() : [];
  const s = valeurs.length ? plLireSemaine_(valeurs) : null;
  if (!s || plNomOnglet_(s.lundi) !== sh.getName()) { ops.forEach(op => tous(op).forEach(n => echec(op, n, 'l’onglet ' + sh.getName() + ' n’est pas lisible (menu « Vérifier la semaine »)'))); return { faits: 0, echecs: echecs }; }
  const touchees = {}, titres = srTitres_(o.types);
  let faits = 0;
  // la ligne d'un gars de l'ATELIER : son numéro ; 0 s'il est écrit deux fois ; -1 s'il n'y est pas
  const ligneDe = nom => { const l = s.lignesDe[plNorm_(nom)]; return l === 0 ? 0 : (l && plTexte_(valeurs[l - 1][PL_S.colMarque - 1]) === PL_M.atelier ? l : -1); };
  ops.forEach(op => {
    const j = psJourSemaine_(op.jour), col = PL_S.colJour1 + j, t = pagTexteSerie_(op.numero, o.reg, o.types, o.listes);
    if (j > 4 || plDecaler_(s.lundi, j) !== op.jour || !t) { tous(op).forEach(n => echec(op, n, 'jour ou série introuvable')); return; }
    // (planning 1.9) les cases sont écrites à la fin, les voisines d'une même ligne en une seule écriture
    const ecrire = (l, neuf) => { valeurs[l - 1][col - 1] = neuf; (touchees[l] = touchees[l] || []).push(col); faits++; };
    op.retirer.forEach(nom => {
      const l = ligneDe(nom);
      if (l < 1) return;
      const avant = plMorceaux_(valeurs[l - 1][col - 1]).join('\n'), neuf = paRetirer_(avant, t.tache, op.numero, o.reg.parNumero, titres);
      if (neuf !== avant) ecrire(l, neuf);
    });
    op.ajouter.forEach(nom => {
      const l = ligneDe(nom);
      if (l < 1) { echec(op, nom, l === 0 ? nom + ' est écrit deux fois dans la semaine ' + sh.getName() : nom + ' n’est pas dans l’atelier de la semaine ' + sh.getName()); return; }
      const avant = plMorceaux_(valeurs[l - 1][col - 1]).join('\n'), c = pvCase_(avant, o.reg.parNumero);
      if (c.series.indexOf(op.numero) > -1) return;                       // déjà là : rien à faire (le versement peut être rejoué)
      if (c.absence >= 1) { echec(op, nom, paPhraseAbsent_(nom, paAbsenceDeCase_(avant) || 'Absent')); return; }
      if (!o.sansLimite && c.series.length + (c.autre ? 1 : 0) >= PS_MAX.blocs) { echec(op, nom, 'la case de ' + nom + ' contient déjà ' + PS_MAX.blocs + ' travaux'); return; }
      ecrire(l, paAjouter_(avant, t.tache, t.ligne, op.numero, o.reg.parNumero));
    });
  });
  if (faits) pagEcrireCases_(sh, valeurs, o.listes, touchees);
  return { faits: faits, echecs: echecs };
}
// Écrire dans un onglet de semaine les cases touchées (touchees = { ligne: [colonnes] }) : les cases voisines d'une même ligne en
// une seule écriture, puis les hauteurs et les couleurs.
function pagEcrireCases_(sh, valeurs, listes, touchees) {
  const lignes = Object.keys(touchees).map(Number).sort((a, b) => a - b);
  lignes.forEach(l => {
    const cols = touchees[l].slice().sort((a, b) => a - b).filter((c, i, t) => i === 0 || c !== t[i - 1]);
    let debut = cols[0];
    cols.forEach((c, i) => { if (i + 1 >= cols.length || cols[i + 1] !== c + 1) { plgEcrireRiches_(sh, valeurs, listes.index, l, l, debut, c); debut = cols[i + 1]; } });
  });
  if (!lignes.length) return;
  const largeurs = plgLargeursJours_(sh);
  lignes.forEach(l => { try { sh.setRowHeight(l, plHauteur_(PL_M.atelier, valeurs[l - 1], largeurs)); } catch (err) { /* présentation seulement */ } });
  try { plgColorer_(sh, valeurs, listes); } catch (err) { console.error('prévision atelier, couleurs :', err && err.message); }
  // (planning 1.9) cette semaine vient d'être écrite : sa lecture gardée pour la durée de la frappe n'est plus bonne
  if (PL_MEMO) delete PL_MEMO['semaine:' + sh.getName()];
}
// (planning 1.9) « Vérifier l'atelier » : LES TITRES RESTÉS SEULS après une recopie (paTitresRecopies_) sont retirés des semaines
// à partir d'aujourd'hui. Les semaines sont prises dans l'ordre : un reste recopié de semaine en semaine est suivi jusqu'au bout.
// Rien d'autre n'est touché dans la case. Rend les lignes du bilan.
// UNE SEULE FOIS PAR PLANNING (relecture du 10/12/2026) : le planning 1.9 ne laisse plus de titre seul, et rien ne distingue un
// reste d'une tâche retapée à la main au même endroit. Le nettoyage fait, c'est noté dans les propriétés du document.
const PA_TITRES_FAIT = 'PA_TITRES_NETTOYES';
function pagNettoyerTitres_(ss, aujourdhui) {
  const bilan = [], reg = srgRegistre_(ss);
  if (!reg) return bilan;
  let carnet = null;
  try { carnet = PropertiesService.getDocumentProperties(); if (carnet.getProperty(PA_TITRES_FAIT)) return bilan; }
  catch (err) { carnet = null; console.error('prévision atelier, titres (déjà fait ?) :', err && err.message); }
  const lundi0 = plLundi_(aujourdhui), feuilles = {}, lues = {}, herites = {};
  ss.getSheets().forEach(sh => { const l = plLundiDeNom_(sh.getName()); if (l && l >= plDecaler_(lundi0, -7)) feuilles[l] = sh; });
  const lire = l => {
    if (!(l in lues)) {
      const sh = feuilles[l], nb = sh ? sh.getLastRow() : 0, v = nb >= PL_S.lig1 ? sh.getRange(1, 1, nb, PL_S.nbCol).getValues() : null, s = v ? plLireSemaine_(v) : null;
      lues[l] = s && plNomOnglet_(s.lundi) === sh.getName() ? { v: v, s: s } : null;
    }
    return lues[l];
  };
  const listes = plgListes_(ss), taches = (listes.index && listes.index.taches) || [];
  Object.keys(feuilles).sort().filter(l => l >= lundi0).forEach(lundi => {
    const veille = plDecaler_(lundi, -7), avant = lire(veille), ici = lire(lundi);
    if (!avant || !ici) return;
    const touchees = {}, dits = [];
    ici.s.atelier.forEach(g => {
      const n = plNorm_(g.nom), l = ici.s.lignesDe[n], la = avant.s.lignesDe[n];
      if (!l || !la || plTexte_(ici.v[l - 1][PL_S.colMarque - 1]) !== PL_M.atelier || plTexte_(avant.v[la - 1][PL_S.colMarque - 1]) !== PL_M.atelier) return;
      for (let j = 0; j < 5; j++) {
        const jour = plDecaler_(lundi, j), col = PL_S.colJour1 + j, cle = n + '|' + j;
        const r = paTitresRecopies_(ici.v[l - 1][col - 1], avant.v[la - 1][col - 1], reg.parNumero, (herites[veille] || {})[cle], taches);
        if (!r.retires.length) continue;
        (herites[lundi] = herites[lundi] || {})[cle] = r.retires;      // (un jour passé n'est pas corrigé, mais son reste est suivi dans la semaine d'après)
        if (jour < aujourdhui) continue;
        ici.v[l - 1][col - 1] = r.texte;
        (touchees[l] = touchees[l] || []).push(col);
        dits.push(plTexte_(g.nom) + ' ' + psJour_(jour));
      }
    });
    if (!dits.length) return;
    pagEcrireCases_(feuilles[lundi], ici.v, listes, touchees);
    bilan.push('✅ Semaine ' + feuilles[lundi].getName() + ' : ' + dits.length + ' titre(s) de tâche resté(s) seul(s) après la recopie de la semaine, retiré(s) (' + dits.slice(0, 6).join(', ') + (dits.length > 6 ? '…' : '') + ').');
  });
  try { if (carnet) carnet.setProperty(PA_TITRES_FAIT, aujourdhui); } catch (err) { console.error('prévision atelier, titres (noter) :', err && err.message); }
  if (bilan.length) bilan.push('ℹ Ce nettoyage n’est fait qu’une fois. Un mot de tâche encore seul dans une case (sa série a été déplacée depuis, ou tu l’as tapé) n’est pas touché : efface-le à la main s’il ne sert plus.');
  return bilan;
}
// (planning 1.11) LES TITRES DES SEMAINES, à partir d'aujourd'hui, dans les lignes de l'atelier :
//   - deux blocs du même titre dans une case sont REGROUPÉS (toujours : aucune ligne n'est perdue) ;
//   - les titres restés SEULS (paTitresSeuls_) sont listés ; retirés seulement si retirer vaut true (Franck a dit oui).
// Rend { regroupees, seuls: [{ onglet, nom, jour, titre }], retires }.
function pagTitresSemaines_(ss, aujourdhui, retirer) {
  const r = { regroupees: 0, seuls: [], retires: 0 }, reg = srgRegistre_(ss);
  if (!reg) return r;
  const lundi0 = plLundi_(aujourdhui), listes = plgListes_(ss), titres = srTitres_(srgReglages_(ss).types);
  ss.getSheets().forEach(sh => {
    const lundi = plLundiDeNom_(sh.getName());
    if (!lundi || lundi < lundi0) return;
    const nb = sh.getLastRow(), v = nb >= PL_S.lig1 ? sh.getRange(1, 1, nb, PL_S.nbCol).getValues() : null, s = v ? plLireSemaine_(v) : null;
    if (!s || plNomOnglet_(s.lundi) !== sh.getName()) return;
    const touchees = {};
    s.atelier.forEach(g => {
      const l = s.lignesDe[plNorm_(g.nom)];
      if (!l || plTexte_(v[l - 1][PL_S.colMarque - 1]) !== PL_M.atelier) return;
      for (let j = 0; j < 5; j++) {
        const jour = plDecaler_(lundi, j), col = PL_S.colJour1 + j;
        if (jour < aujourdhui) continue;
        const avant = plMorceaux_(v[l - 1][col - 1]).join('\n');
        if (!avant) continue;
        let texte = paRegrouper_(avant, reg.parNumero, titres);
        if (texte !== avant) r.regroupees++;
        const x = paTitresSeuls_(texte, reg.parNumero, titres);
        x.retires.forEach(titre => r.seuls.push({ onglet: sh.getName(), nom: plTexte_(g.nom), jour: jour, titre: titre }));
        if (retirer && x.retires.length) { texte = x.texte; r.retires += x.retires.length; }
        if (texte !== avant) { v[l - 1][col - 1] = texte; (touchees[l] = touchees[l] || []).push(col); }
      }
    });
    if (Object.keys(touchees).length) pagEcrireCases_(sh, v, listes, touchees);
  });
  return r;
}
// (planning 1.12) LES SÉRIES FAITES OU ANNULÉES ENCORE ÉCRITES DANS DES CASES À VENIR (une série faite plus tôt que prévu garde ses
// jours placés). « Vérifier l'atelier » les liste ; retirer vaut true (Franck a dit oui) : la série est retirée de ces cases-là, avec
// son titre s'il reste seul ; le reste de chaque case ne bouge pas, les jours passés non plus.
// Rend { liste: [{ numero, etat, cases: [{ jour, nom }] }], retirees, refus: [texte] }. L'appelant tient le verrou du document.
function pagFermees_(ss, aujourdhui, retirer) {
  const r = { liste: [], retirees: 0, refus: [] }, ctx = pagLire_(ss, aujourdhui);
  if (!ctx) return r;
  r.liste = paFermeesCases_(ctx.reg.lignes, srPlacements_(ctx.lues.semaines.filter(s => !s.virtuelle), ctx.reg.parNumero), aujourdhui);
  if (!retirer || !r.liste.length) return r;
  const ops = [];
  r.liste.forEach(x => x.cases.forEach(c => ops.push({ numero: x.numero, jour: c.jour, ajouter: [], retirer: [c.nom] })));
  const x = pagAppliquer_(ss, ops, ctx, { sansLimite: true });
  r.retirees = x.faits; r.refus = x.refus;
  return r;
}
function pagTexteFermees_(liste) {
  return liste.slice(0, 10).map(x => '• ' + x.numero + ' (' + x.etat + ') : ' + x.cases.length + ' case(s) — ' + x.cases.slice(0, 4).map(c => c.nom + ' ' + psJour_(c.jour)).join(', ') + (x.cases.length > 4 ? '…' : '')).join('\n')
    + (liste.length > 10 ? '\n… et ' + (liste.length - 10) + ' autre(s) série(s)' : '');
}
function pagTexteTitresSeuls_(seuls) {
  return seuls.slice(0, 12).map(x => x.nom + ' ' + psJour_(x.jour) + ' (« ' + x.titre + ' »)').join(', ') + (seuls.length > 12 ? '… et ' + (seuls.length - 12) + ' autre(s)' : '');
}
// EXÉCUTER des opérations, où qu'elles tombent : dans l'onglet de la semaine s'il existe, sinon dans PLACEMENTS À VENIR.
// ctx = pagLire_(…). Rend { faits, refus: [texte] }. o.sansLimite : menus (6 minutes) — pas de limite de cases ni de travaux par case.
function pagAppliquer_(ss, ops, ctx, o) {
  const refus = [], parOnglet = {}, aGarder = [], aOter = [], av = ctx.aVenir, sansLimite = !!(o && o.sansLimite);
  const dans = (liste, nom) => liste.some(x => plNorm_(x) === plNorm_(nom)), ou = op => op.numero + ', ' + psJour_(op.jour);
  let faits = 0, ecritures = 0;
  (ops || []).forEach(op => {
    const lundi = plLundi_(op.jour);
    // (planning 1.13, réponse de Franck du 14/12) une série qui attend son numéro s'écrit aussi dans la semaine : « ⏳a3f9 … »
    if (av.existe[lundi]) {
      (parOnglet[lundi] = parOnglet[lundi] || []).push(op); ecritures += op.ajouter.length + op.retirer.length;
      // … et un jour retiré à une série dont le numéro vient d'arriver, pas encore écrit dans sa semaine : il est retiré de la mémoire aussi
      if (op.retirer.length && (av.entrees || []).some(e => e.numero === op.numero && e.jour === op.jour && dans(op.retirer, e.nom))) aOter.push(op);
      return;
    }
    if (!av.existe[lundi] && lundi <= av.lundi0) { refus.push(ou(op) + ' : la semaine ' + plNomOnglet_(lundi) + ' n’est pas créée (menu « Créer la semaine suivante »)'); return; }
    aGarder.push(op);
  });
  // 1. les semaines déjà créées (une frappe n'a que 30 secondes : pas plus de 60 cases à la fois)
  if (!sansLimite && ecritures > PA_MAX.ecritures) {
    refus.push(ecritures + ' cases de semaines déjà créées à la fois, c’est trop (' + PA_MAX.ecritures + ' au plus) : fais-le en plusieurs fois, ou avec le menu « Placer une série »');
  } else if (Object.keys(parOnglet).length) {
    const listes = plgListes_(ss), types = srgReglages_(ss).types;
    Object.keys(parOnglet).sort().forEach(lundi => {
      const r = pagAppliquerSemaine_(ss, ss.getSheetByName(plNomOnglet_(lundi)), parOnglet[lundi], { reg: ctx.reg, types: types, listes: listes, sansLimite: sansLimite });
      faits += r.faits;
      r.echecs.forEach(e => refus.push(e.numero + ', ' + psJour_(e.jour) + ' : ' + e.raison));
    });
  }
  // 2. les semaines pas encore créées : PLACEMENTS À VENIR, RELU à l'instant (le passage de nuit a pu y écrire), écrit en un bloc
  if (aGarder.length || aOter.length) {
    const mem = pagMemoireLire_(ss), ouvertes = srOuvertes_(ctx.reg.lignes);
    if (!mem) { aGarder.forEach(op => refus.push(ou(op) + ' : l’onglet ' + PA_ONGLETS.memoire + ' a disparu (menu « Vérifier l’atelier »)')); return { faits: faits, refus: refus }; }
    const net = paMemoire_(mem.lignes, ouvertes, av.lundi0, ctx.reg.etiquettes);
    let entrees = net.entrees, change = false;
    aOter.forEach(op => { const n = entrees.length; entrees = entrees.filter(e => !(e.numero === op.numero && e.jour === op.jour && dans(op.retirer, e.nom))); if (entrees.length !== n) { change = true; faits += n - entrees.length; } });
    aGarder.forEach(op => {
      const n = entrees.length;
      entrees = entrees.filter(e => !(e.numero === op.numero && e.jour === op.jour && dans(op.retirer, e.nom)));
      if (entrees.length !== n) { change = true; faits += n - entrees.length; }
      op.ajouter.forEach(nom => {
        // (planning 1.10) les gars de CETTE semaine-là : un renfort n'est à l'atelier que les semaines de son renfort
        // (planning 1.12) une semaine déjà créée (série placée avant son numéro) : les gars de l'atelier de CETTE semaine, lus dans son onglet
        const reelle = av.existe[plLundi_(op.jour)] && ctx.lues ? ctx.lues.semaines.filter(s => !s.virtuelle && s.lundi === plLundi_(op.jour))[0] : null;
        const la = reelle ? reelle.atelier.map(g => plTexte_(g.nom)).filter(Boolean) : (av.garsDe ? av.garsDe(plLundi_(op.jour)) : av.garsAVenir);
        if (reelle && !dans(la, nom)) { refus.push(ou(op) + ' : ' + nom + ' n’est pas dans l’atelier de la semaine ' + plNomOnglet_(plLundi_(op.jour))); return; }
        if (la.length && !dans(la, nom)) {
          const rf = (av.renforts || []).filter(x => plNorm_(x.nom) === plNorm_(nom))[0];
          refus.push(ou(op) + ' : ' + nom + (rf ? ' n’est en renfort à l’atelier que de ' + rf.de + ' à ' + rf.a : ' n’est pas dans l’atelier de la dernière semaine créée')); return;
        }
        const a = av.absences[plNorm_(nom)] ? av.absences[plNorm_(nom)][op.jour] : '';
        if (a && !plPart_(a).quarts) { refus.push(ou(op) + ' : ' + paPhraseAbsent_(nom, a)); return; }
        if (entrees.some(e => e.numero === op.numero && e.jour === op.jour && plNorm_(e.nom) === plNorm_(nom))) return;
        const neuve = { numero: op.numero, jour: op.jour, nom: nom, probleme: '' };
        if (srLireAttente_(op.numero)) neuve.etiquette = op.numero;
        entrees.push(neuve); change = true; faits++;
      });
    });
    if (change) pagMemoireEcrire_(mem, paMemoire_(entrees.map(e => [e.etiquette || e.numero, e.jour, e.nom, e.probleme]), ouvertes, av.lundi0, ctx.reg.etiquettes).entrees, net.illisibles);
  }
  return { faits: faits, refus: refus };
}
// VERSER dans leur semaine les placements gardés dont l'onglet existe maintenant (appelée au début de chaque calcul des états du
// programme du planning, donc aussi à « Créer la semaine suivante » et à « Vérifier l'atelier »). Rejouable : une case qui porte
// déjà la série est sautée ; la case est écrite AVANT que la ligne soit retirée de PLACEMENTS À VENIR. Un placement qui ne peut
// pas être versé (le gars n'est plus dans l'atelier de la semaine, il est absent, le jour est déjà passé) y reste, avec la raison.
// La semaine EN COURS sans onglet : ses placements attendent (ils ne sont comptés nulle part) jusqu'à ce qu'elle soit créée.
function pagVerser_(ss, aujourdhui, regLu) {
  const r = { verses: 0, echecs: [] };
  const mem = pagMemoireLire_(ss);
  if (!mem || !mem.lignes.length) return r;
  const reg = regLu || srgRegistre_(ss);      // regLu : le registre que la saisie vient de lire (pas relu)
  if (!reg) return r;
  const lundi0 = plLundi_(aujourdhui), net = paMemoire_(mem.lignes, srOuvertes_(reg.lignes), lundi0, reg.etiquettes), existe = pagOngletsSemaine_(ss);
  // (planning 1.12) une série qui attend encore son numéro n'est jamais écrite dans une semaine : ses jours restent ici
  const numerotee = e => !!srLireNumero_(e.numero);
  // JAMAIS DANS UN JOUR PASSÉ (relecture du 10/12/2026) : une semaine créée après coup ne reçoit que les jours d'aujourd'hui et
  // d'après ; un placement gardé pour un jour déjà passé reste ici, signalé, jusqu'au lundi suivant (une série ne passe pas « en
  // cours » toute seule pour un jour qui n'a peut-être pas été travaillé).
  const PASSE = 'jour passé : pas écrit dans la semaine';
  // (relecture du 12/12) SAUF un jour placé avant le numéro (gardé sous étiquette) : Franck l'a placé quand ce jour était à venir,
  // dans une semaine déjà créée ; il est écrit à l'arrivée du numéro, même si ce jour est passé entre-temps. Une semaine passée
  // qui n'a jamais été créée ne peut pas le recevoir : il est retiré, et c'est dit.
  const garde = e => !!e.etiquette;
  const perdus = net.entrees.filter(e => garde(e) && numerotee(e) && !existe[plLundi_(e.jour)] && plLundi_(e.jour) < lundi0);
  perdus.forEach(e => r.echecs.push(e.numero + ', ' + e.nom + ', ' + psJour_(e.jour) + ' : la semaine est passée sans avoir été créée (placement retiré)'));
  const aVerser = net.entrees.filter(e => existe[plLundi_(e.jour)] && (e.jour >= aujourdhui || garde(e)));      // (1.13 : avec ou sans numéro)
  const passes = net.entrees.filter(e => existe[plLundi_(e.jour)] && e.jour < aujourdhui && !garde(e));
  if (perdus.length && !aVerser.length && !passes.some(e => e.probleme !== PASSE)) { pagMemoireEcrire_(mem, net.entrees.filter(e => perdus.indexOf(e) < 0), net.illisibles); return r; }
  if (!aVerser.length && !passes.some(e => e.probleme !== PASSE)) return r;
  const listes = plgListes_(ss), types = srgReglages_(ss).types, parOnglet = {}, problemes = {}, cle = e => e.numero + '|' + e.jour + '|' + plNorm_(e.nom);
  aVerser.forEach(e => { const l = plLundi_(e.jour); (parOnglet[l] = parOnglet[l] || []).push({ numero: e.numero, jour: e.jour, ajouter: [e.nom], retirer: [] }); });
  Object.keys(parOnglet).sort().forEach(lundi => {
    const x = pagAppliquerSemaine_(ss, ss.getSheetByName(plNomOnglet_(lundi)), parOnglet[lundi], { reg: reg, types: types, listes: listes, sansLimite: true });
    x.echecs.forEach(e => { problemes[cle(e)] = e.raison; r.echecs.push(e.numero + ', ' + e.nom + ', ' + psJour_(e.jour) + ' : ' + e.raison); });
  });
  passes.forEach(e => { problemes[cle(e)] = PASSE; });
  const restent = net.entrees.filter(e => perdus.indexOf(e) < 0 && (!existe[plLundi_(e.jour)] || problemes[cle(e)])).map(e => ({ numero: e.numero, etiquette: e.etiquette, jour: e.jour, nom: e.nom, probleme: problemes[cle(e)] || '' }));
  r.verses = aVerser.length - r.echecs.length;
  pagMemoireEcrire_(pagMemoireLire_(ss) || mem, restent, net.illisibles);
  return r;
}
// (planning 1.13) LES LIGNES « ⏳ » DES SEMAINES, tenues à jour par le programme du planning (jamais par la publication).
// Dans les semaines lues (lues = srgSemaines_ : depuis la semaine dernière) :
//   - une série qui a reçu son NUMÉRO : sa ligne « ⏳a3f9 LES LILAS — Bât. A » devient « B0200 Pl. LES LILAS ». Ce que Franck a pu
//     ajouter au bout de la ligne est gardé (« … finir chants » → « B0200 Pl. LES LILAS finir chants »). Si la série est déjà dans
//     la case sous son numéro, la ligne « ⏳ » part, et son titre aussi s'il ne sert plus ;
//   - une série ANNULÉE (ou faite) avant son numéro : sa ligne et son titre partent des jours à partir d'aujourd'hui (les jours
//     passés restent : c'est ce qui a été fait).
// seule = une étiquette : seulement celle-là (l'annulation, juste après). Rien d'autre de la case ne change.
// Rend { remplacees, retirees } (des cases).
function pagSemainesAttente_(ss, reg, lues, aujourdhui, seule) {
  const et = reg.etiquettes || {}, r0 = { remplacees: 0, retirees: 0 };
  const sorte = l => {
    const m = PL_ATTENTE_RE.exec(plTexte_(l)), x = m ? et[m[0]] : null;
    if (!x || (seule && m[0] !== seule)) return null;
    if (!x.attente && reg.parNumero[x.numero]) return { e: m[0], numero: x.numero };
    if (x.attente && !x.ouverte) return { e: m[0], fermee: true };
    return null;
  };
  const lundis = [];
  (lues.semaines || []).forEach(s => { if (!s.virtuelle && (s.atelier || []).some(g => (g.jours || []).some(v => plMorceaux_(v).some(sorte)))) lundis.push(s.lundi); });
  if (!lundis.length) return r0;
  const listes = plgListes_(ss), types = srgReglages_(ss).types, titres = srTitres_(types).map(plNorm_);
  const estSerie = l => !!srSerieDe_(l, reg.parNumero) || plEstLigneAttente_(l);
  lundis.forEach(lundi => {
    const sh = ss.getSheetByName(plNomOnglet_(lundi)), nb = sh ? sh.getLastRow() : 0;
    if (nb < PL_S.lig1) return;
    const valeurs = sh.getRange(1, 1, nb, PL_S.nbCol).getValues(), touchees = {};
    for (let l = PL_S.lig1; l <= nb; l++) {
      if (plTexte_(valeurs[l - 1][PL_S.colMarque - 1]) !== PL_M.atelier) continue;
      for (let j = 0; j < 5; j++) {
        const col = PL_S.colJour1 + j, lignes = plMorceaux_(valeurs[l - 1][col - 1]), jour = plDecaler_(lundi, j);
        if (!lignes.some(sorte)) continue;
        const deja = {};
        lignes.forEach(x => { if (!plEstLigneAttente_(x)) { const s = srSerieDe_(x, reg.parNumero); if (s) deja[s.numero] = true; } });
        const garder = lignes.map(() => true), neuves = lignes.slice();
        let change = false, retire = false;
        lignes.forEach((x, i) => {
          const s = sorte(x);
          if (!s) return;
          if (s.fermee) { if (jour >= aujourdhui) { garder[i] = false; change = retire = true; } return; }
          if (deja[s.numero]) { garder[i] = false; change = true; return; }
          deja[s.numero] = true;
          // ce que Franck a ajouté au bout de la ligne est gardé
          const serie = reg.parNumero[s.numero], texte = plTexte_(x), attendu = srTexteAttente_({ numero: s.e, chantier: serie.chantier, precision: serie.precision });
          const reste = texte.indexOf(attendu) === 0 ? texte.slice(attendu.length).trim() : '';
          neuves[i] = srTexteCase_(serie, types, listes.index) + (reste ? ' ' + reste : '');
          change = true;
        });
        if (!change) continue;
        // un titre qui ne sert plus (la ligne « ⏳ » qu'il coiffait est partie, et rien d'autre de son bloc ne reste dessous)
        lignes.forEach((x, i) => {
          if (garder[i] || i === 0 || !garder[i - 1]) return;
          const titre = lignes[i - 1];
          if (!plEstTitre_(titre) || estSerie(titre) || titres.indexOf(plNorm_(titre)) < 0) return;
          let k = i;
          while (k < lignes.length && !garder[k]) k++;
          const suivante = lignes[k];
          if (suivante === undefined || !(estSerie(suivante) || plEstChantier_(suivante))) garder[i - 1] = false;
        });
        valeurs[l - 1][col - 1] = neuves.filter((x, i) => garder[i]).join('\n');
        (touchees[l] = touchees[l] || []).push(col);
        if (retire) r0.retirees++; else r0.remplacees++;
      }
    }
    if (Object.keys(touchees).length) pagEcrireCases_(sh, valeurs, listes, touchees);
  });
  return r0;
}
// À l'ouverture du Sheet : si la grille est restée sur une semaine passée (le passage de nuit n'a pas eu lieu), elle est redessinée
function pagOuverture_(ss, aujourdhui) {
  const sh = ss.getSheetByName(PA_ONGLETS.prevision);
  if (!sh || sh.getLastRow() < PA_G.ligSemaines) return 'pas installé';
  // planning 1.9 : … ou si le registre a changé sans frappe (une série créée ou annulée par l'appli)
  if (pagLundiEcrit_(sh.getRange(PA_G.ligSemaines, PA_G.colLundi).getValue()) === plLundi_(aujourdhui)) {
    const a = pagAJour_(ss);
    if (!a || a.ok) return 'à jour';
  }
  plgCalculerSeries_(ss, aujourdhui);
  try { if (typeof cdgCalculer_ === 'function') cdgCalculer_(ss, aujourdhui); } catch (err) { console.error('prévision atelier, ouverture, commandes :', err && err.message); }
  return 'redessiné';
}
// PLANNING 1.9 — PILOTER DEPUIS LA GRILLE : le DÉLAI et les HEURES d'une série se tapent dans PRÉVISION ATELIER et sont écrits
// dans SÉRIES (la grille n'est qu'un dessin : elle est refaite juste après, d'après SÉRIES).
//   Précision (planning 1.10, colonne « Désignation ») : ce qui suit le type → la colonne « Précision » de SÉRIES ; vidée → plus de
//            précision. Le serveur n'écrit la précision que dans une case vide : une précision changée ici n'est jamais écrasée.
//   Délai : « 51 », « S51 », « 2026-S51 » ou une date → la semaine, écrite en entier ; effacé → plus de délai (« ⚠ sans délai », en bas).
//   Heures (planning 1.16) : un nombre → il COMPTE (écrit dans la colonne AF « Heures (tapées dans le planning) ») ; effacé → les
//            heures de la fiche, ou le calcul, reviennent (la fiche n'est jamais touchée).
//   Faite (planning 1.11) : « x » ou une date → « Faite le » de SÉRIES (la série passe « faite », sa ligne se grise et reste 15 jours) ;
//            effacé → la série est rouverte (« à planifier » ; le calcul retrouve ensuite son état).
// cellules = [{ numero, colonne (de la grille), valeur }]. Rend { faits, refus: [texte] }. La ligne de SÉRIES est relue avant d'être écrite.
function pagSaisieGauche_(ss, cellules, aujourdhui) {
  const reg = srgRegistre_(ss), refus = [], faites = [], touchees = [];      // touchees (1.32) : les lignes de SÉRIES dont « Faite » vient de changer
  let faits = 0;
  if (!reg) return { faits: 0, refus: ['le registre ' + SR_ONGLETS.series + ' est introuvable'] };
  const ligneDe = {};
  reg.lignes.forEach((r, i) => { const lu = srLireNumero_(r[SR_C.numero - 1]); if (lu && !lu.reste && !ligneDe[lu.numero]) ligneDe[lu.numero] = i + 2; });
  const vide = v => !(v instanceof Date) && plTexte_(v) === '';
  const court = v => plTexte_(v instanceof Date ? srIso_(v) : v).slice(0, 20);
  // (planning 1.17) une série sans numéro (« ⏳ » ou « prévue ») : sa ligne est celle de sa RÉFÉRENCE (« PLN-… »), jamais sa place ; si
  // le numéro arrive pendant la frappe, c'est la même ligne : la saisie y est écrite.
  const etqs = srEtiquettes_(reg.lignes);
  (cellules || []).forEach(x => {
    const sansNumero = !!srLireAttente_(x.numero), ligne = sansNumero ? (etqs[x.numero] && etqs[x.numero].ouverte ? etqs[x.numero].ligne : 0) : ligneDe[x.numero];
    if (!ligne) { refus.push(x.numero + ' : cette série n’est plus dans le registre'); return; }
    if (sansNumero) {
      const a = reg.sh.getRange(ligne, 1, 1, SR_C.ref).getValues()[0];
      if (srEtiquetteDeRef_(a[SR_C.ref - 1]) !== x.numero || plNorm_(a[SR_C.etat - 1]) === plNorm_(SR_ETATS.annulee)) { refus.push(x.numero + ' : le registre a bougé, retape ta saisie'); return; }
      if (PA_SANS_NUMERO_MODIFIABLES.indexOf(x.colonne) < 0) { refus.push(x.numero + ' : cette colonne ne se tape pas sur une série sans numéro'); return; }
    } else {
    const lu = srLireNumero_(reg.sh.getRange(ligne, SR_C.numero).getValue());
    if (!lu || lu.reste || lu.numero !== x.numero) { refus.push(x.numero + ' : le registre a bougé, retape ta saisie'); return; }
    }
    const poser = (col, v, format) => { const p = reg.sh.getRange(ligne, col); if (format) p.setNumberFormat(format); p.setValue(v); };
    if (x.colonne === PA_G.colDelai) {
      if (vide(x.valeur)) { poser(SR_C.semaine, '', '@'); faits++; return; }
      const s = cdSemaine_(typeof x.valeur === 'number' ? String(x.valeur) : x.valeur, aujourdhui);
      if (s.erreur || !s.code || s.estimee) { refus.push(x.numero + ' : « ' + court(x.valeur) + ' » n’est pas une semaine (attendu : 51, S51, 2026-S51 ou une date)'); return; }
      poser(SR_C.semaine, s.code, '@'); faits++;
    } else if (x.colonne === PA_G.colHeures) {
      if (!reg.aHeures) { refus.push(x.numero + ' : la colonne « ' + SR_Q_TITRE_HEURES + ' » n’est pas installée dans ' + SR_ONGLETS.series + ' (menu « Vérifier l’atelier »)'); return; }
      if (vide(x.valeur)) { reg.sh.getRange(ligne, SR_Q.heures).clearContent(); faits++; return; }
      const n = x.valeur instanceof Date ? null : pvNombre_(x.valeur);
      if (n === null || n <= 0 || n > 5000) { refus.push(x.numero + ' : « ' + court(x.valeur) + ' » n’est pas un nombre d’heures (attendu : 12 ou 7,5)'); return; }
      poser(SR_Q.heures, n); faits++;
    } else if (x.colonne === PA_G.colCdt) {
      // (planning 1.18) le conducteur, dans la colonne AG (celui de l'appli n'est jamais touché) ; vidé → celui de l'appli revient
      if (!reg.aCdt) { refus.push(x.numero + ' : la colonne « ' + SR_Q_TITRE_CDT + ' » n’est pas installée dans ' + SR_ONGLETS.series + ' (menu « Vérifier l’atelier »)'); return; }
      if (vide(x.valeur)) { reg.sh.getRange(ligne, SR_Q.cdt).clearContent(); faits++; return; }
      const cd = paCdtPropre_(x.valeur);
      if (!cd) { refus.push(x.numero + ' : « ' + court(x.valeur) + ' » n’est pas un prénom (attendu : Franck, ou F)'); return; }
      poser(SR_Q.cdt, cd, '@'); faits++;
    } else if (x.colonne === PA_G.colQte) {
      // (planning 1.15) un nombre seul, dans la colonne AE (la quantité de la fiche, « Quantités », n'est jamais touchée) ; vidée → celle de la fiche
      if (!reg.aQte) { refus.push(x.numero + ' : la colonne « ' + SR_Q_TITRE + ' » n’est pas installée dans ' + SR_ONGLETS.series + ' (menu « Vérifier l’atelier »)'); return; }
      const q = paQteTapee_(x.valeur);
      if (q === null) { refus.push(x.numero + ' : « ' + court(x.valeur) + ' » n’est pas une quantité (attendu : un nombre seul, 28)'); return; }
      if (q === '') { reg.sh.getRange(ligne, SR_Q.qte).clearContent(); faits++; return; }
      poser(SR_Q.qte, q, '0'); faits++;
    } else if (x.colonne === PA_G.colFaite) {
      const iso = paFaiteTapee_(x.valeur, aujourdhui), colF = srColFaite_(reg);
      if (iso === null) { refus.push(x.numero + ' : « ' + court(x.valeur) + ' » n’est pas une date (attendu : x pour aujourd’hui, ou 12/12)'); return; }
      if (iso > aujourdhui) { refus.push(x.numero + ' : le ' + plJjmm_(iso) + ' n’est pas encore passé (une série ne peut pas être faite dans le futur)'); return; }
      if (iso === '') {
        reg.sh.getRange(ligne, colF).clearContent();
        if (plNorm_(reg.sh.getRange(ligne, SR_C.etat).getValue()) === plNorm_(SR_ETATS.faite)) poser(SR_C.etat, SR_ETATS.aPlanifier);
        touchees.push(ligne); faits++; return;
      }
      const p = iso.split('-').map(Number);
      poser(colF, new Date(p[0], p[1] - 1, p[2]), 'dd/MM/yyyy'); faits++; faites.push(x.numero); touchees.push(ligne);
    } else if (x.colonne === PA_G.colDesignation) {
      if (reg.sh.getMaxColumns() < SR_P.precision || plNorm_(reg.sh.getRange(1, SR_P.precision).getValue()).indexOf('precision') !== 0) { refus.push(x.numero + ' : la colonne « Précision » n’est pas installée dans ' + SR_ONGLETS.series + ' (menu « Installer les séries d’atelier »)'); return; }
      if (Object.prototype.toString.call(x.valeur) === '[object Date]') { refus.push(x.numero + ' : la précision a été lue comme une date ; écris-la en toutes lettres (exemple : Bât. B, 2e étage)'); return; }
      // (relecture du 11/12) la grille ne montre que le début d'une précision très longue : la retaper ici en perdrait la fin
      if (!vide(x.valeur) && plTexte_(reg.sh.getRange(ligne, SR_P.precision).getValue()).length > PA_PRECISION_MAX) { refus.push(x.numero + ' : sa précision est plus longue que ce que la grille montre ; change-la dans l’onglet '
        + SR_ONGLETS.series + ', colonne « Précision »'); return; }
      poser(SR_P.precision, paPrecisionTapee_(reg.sh.getRange(ligne, SR_C.type).getValue(), x.valeur), '@'); faits++;
    }
  });
  // (planning 1.32) la suite d'une série que Franck vient de noter faite (ou de rouvrir) : demandée une fois, en haut de À COMMANDER
  let suites = [];
  if (touchees.length) { try { SpreadsheetApp.flush(); suites = srgSuitesGeste_(ss, reg.sh, touchees); } catch (err) { console.error('prévision atelier, suite d’une série faite :', err && err.message); } }
  return { faits: faits, refus: refus, faites: faites, suites: suites };
}
// ══════════════════════════════════════════════════════════
// (planning 1.11) UNE NOUVELLE SÉRIE TAPÉE DANS LA GRILLE. La ligne « ➕ » est un BROUILLON : rien n'est créé tant que « ok » n'est
// pas tapé dans sa colonne « N° ». À ce moment, UNE ligne est ajoutée dans SÉRIES (jamais deux pour un « ok »), avec une
// référence « PLN-… » et une étiquette « ⏳… » à la place du numéro. Le planning ne donne JAMAIS de numéro : le serveur de l'appli
// le donne à son passage (10 minutes au plus), ou tout de suite par le bouton de la page Séries.
//   b : les cases de gauche de la ligne « ➕ ». Rend { ok, message, etiquette, serie }. L'appelant tient le verrou du SCRIPT (planning 1.24 : pagOk_).
// ══════════════════════════════════════════════════════════
function pagCreerSerie_(ss, b, aujourdhui, o) {
  const prevue = !!(o && o.prevue);
  const refus = m => ({ ok: false, message: m });
  const reg = srgRegistre_(ss);
  if (!reg) return refus('le registre ' + SR_ONGLETS.series + ' est introuvable.');
  if (reg.sh.getMaxColumns() < SR_P.precision || !reg.aPrecision) return refus('les colonnes de la prévision ne sont pas installées dans ' + SR_ONGLETS.series + ' (menu « Installer les séries d’atelier »).');
  const brutChantier = plTexte_(b[PA_G.colChantier - 1]), brutType = plTexte_(b[PA_G.colType - 1]);
  if (!brutChantier || !brutType) return refus('remplis au moins le chantier et le type sur la ligne « ' + PA_BROUILLON + ' », puis retape ok.');
  // le nom exact de la liste : celui qui est tapé, ou le seul qui le contient
  const choisir = (brut, liste, quoi) => {
    const cle = plNorm_(brut), exacts = liste.filter(x => x.cles.some(c => c === cle));
    if (exacts.length) return { valeur: exacts[0].valeur };
    const proches = liste.filter(x => x.cles.some(c => c.indexOf(cle) > -1));
    if (proches.length === 1) return { valeur: proches[0].valeur };
    return { plusieurs: proches.length > 1, erreur: proches.length ? '« ' + brut.slice(0, 30) + ' » correspond à plusieurs ' + quoi + ' (' + proches.slice(0, 3).map(x => x.valeur).join(', ') + (proches.length > 3 ? '…' : '') + ') : écris-le plus précisément.'
      : '« ' + brut.slice(0, 30) + ' » n’est pas dans la liste des ' + quoi + '.' };
  };
  const chantiersListe = plgListes_(ss).chantiers.filter(c => c.nom);
  // (planning 1.14, demande de Franck du 15/12/2026) LE NUMÉRO DU CHANTIER, comme dans les semaines : « 395 » seul, ou « 395 » suivi
  // de n'importe quel texte (« 395 CAP WEST — TALMONT », choisi dans la liste) désigne le chantier 395. Un numéro seul qui n'est pas
  // dans la liste est refusé (une faute de frappe, pas un SAV) ; un numéro en double dans LISTES aussi (lequel ?).
  const exact = !!(o && o.chantierExact);      // (1.32) le nom vient de SÉRIES : il n'est ni deviné ni lu comme un numéro
  const tapeNum = exact ? null : /^(\d+)(?:\s|$)/.exec(brutChantier.trim()), parNumero = tapeNum ? chantiersListe.filter(c => plNorm_(c.numero) === plNorm_(tapeNum[1])) : [];
  if (parNumero.length > 1) return refus('le numéro de chantier ' + tapeNum[1] + ' est en double dans l’onglet ' + PL_ONGLETS.listes + ' : écris le nom du chantier.');
  if (tapeNum && !parNumero.length && /^\d+$/.test(brutChantier.trim())) return refus('le chantier n° ' + tapeNum[1] + ' n’est pas dans la liste des chantiers (onglet ' + PL_ONGLETS.listes + ').');
  let chantier = parNumero.length === 1 ? { valeur: parNumero[0].nom }
    : choisir(brutChantier, chantiersListe.map(c => ({ valeur: c.nom, cles: [plNorm_(c.nom), plNorm_(c.court), plNorm_(c.numero + ' ' + c.nom)].filter(Boolean) })), 'chantiers (onglet ' + PL_ONGLETS.listes + ')');
  if (exact && !chantiersListe.some(c => plNorm_(c.nom) === plNorm_(brutChantier))) chantier = { erreur: 'hors liste' };
  // (planning 1.12) UN CHANTIER HORS LISTE (un SAV, un travail ponctuel) est accepté tel qu'il est tapé, sans numéro de chantier : un
  // petit avertissement, pas de refus. Seul un texte qui correspond à PLUSIEURS chantiers de la liste est refusé (lequel ?).
  let horsListe = false;
  if (chantier.erreur) {
    if (chantier.plusieurs) return refus(chantier.erreur);
    chantier = { valeur: brutChantier.replace(/\s+/g, ' ').replace(/^[=+\s]+/, '').slice(0, 60) }; horsListe = true;
    if (!chantier.valeur) return refus('le chantier n’est pas lisible.');
  }
  const type = choisir(brutType, srgReglages_(ss).types.map(x => ({ valeur: x.type, cles: [plNorm_(x.type)] })), 'types de série (onglet ' + SR_ONGLETS.reglages + ')');
  if (type.erreur) return refus(type.erreur);
  const vide = v => !(v instanceof Date) && plTexte_(v) === '';
  let semaine = '';
  const delai = b[PA_G.colDelai - 1];
  if (!vide(delai)) {
    const s = cdSemaine_(typeof delai === 'number' ? String(delai) : delai, aujourdhui);
    if (s.erreur || !s.code || s.estimee) return refus('le délai n’est pas une semaine (attendu : 51, S51, 2026-S51 ou une date).');
    semaine = s.code;
  }
  let heures = '';
  const h = b[PA_G.colHeures - 1];
  if (!vide(h)) {
    const nb = h instanceof Date ? null : pvNombre_(h);
    if (nb === null || nb <= 0 || nb > 5000) return refus('les heures ne sont pas un nombre (attendu : 12 ou 7,5).');
    heures = nb;
  }
  // (planning 1.15) la quantité : un nombre seul, écrit dans la colonne AE de SÉRIES (seulement si elle est installée)
  const qte = paQteTapee_(b[PA_G.colQte - 1]);
  if (qte === null) return refus('la quantité n’est pas un nombre seul (attendu : 28).');
  if (qte !== '' && !reg.aQte) return refus('la colonne « ' + SR_Q_TITRE + ' » n’est pas installée dans ' + SR_ONGLETS.series + ' (menu « Vérifier l’atelier »), ou efface la quantité.');
  // (planning 1.16) les heures aussi vont dans la colonne AF : les effacer ensuite dans la grille les retire vraiment
  if (heures !== '' && !reg.aHeures) return refus('la colonne « ' + SR_Q_TITRE_HEURES + ' » n’est pas installée dans ' + SR_ONGLETS.series + ' (menu « Vérifier l’atelier »), ou efface les heures.');
  // (planning 1.18) le conducteur tapé sur la ligne « ➕ » (« ➕ P »), écrit dans la colonne AG de SÉRIES
  const cdtB = paEstBrouillon_(b[PA_G.colCdt - 1]) ? paCdtBrouillon_(b[PA_G.colCdt - 1]) : paCdtPropre_(b[PA_G.colCdt - 1]);
  if (cdtB && !reg.aCdt) return refus('la colonne « ' + SR_Q_TITRE_CDT + ' » n’est pas installée dans ' + SR_ONGLETS.series + ' (menu « Vérifier l’atelier »), ou efface le conducteur.');
  const precision = paPrecisionTapee_(type.valeur, b[PA_G.colDesignation - 1]).slice(0, PA_PRECISION_MAX);
  const attente = paEnAttente_(reg.lignes);
  // (planning 1.17) une série prévue ne demande pas de numéro : elle ne compte pas dans le plafond des séries en attente
  if (prevue && attente.filter(x => x.prevue).length >= PA_PREVUES_MAX) return refus(PA_PREVUES_MAX + ' séries sont déjà prévues : lance ou annule celles qui ne servent plus.');
  if (!prevue && attente.filter(x => !x.prevue).length >= PA_ATTENTE_MAX) return refus(PA_ATTENTE_MAX + ' séries attendent déjà leur numéro : attends qu’elles l’aient reçu (10 minutes), ou regarde si le serveur de l’appli passe bien.');
  if (attente.some(x => plNorm_(x.chantier) === plNorm_(chantier.valeur) && plNorm_(x.type) === plNorm_(type.valeur) && plNorm_(x.precision) === plNorm_(precision)))
    return refus('la même série (même chantier, même type, même désignation) est déjà plus haut dans la grille (prévue, ou qui attend son numéro).');
  // (relecture du 12/12) l'étiquette ne doit être portée par AUCUNE autre ligne « PLN- » de SÉRIES (même numérotée, faite ou
  // annulée : ses placements iraient à cette autre série), ni par un placement gardé. 8 tirages ; après, la création est refusée.
  const prises = srEtiquettes_(reg.lignes), memoire = pagMemoireLire_(ss), dejaGardee = e => !!memoire && memoire.lignes.some(r => plTexte_(r[PA_M.colNumero - 1]) === e);
  const libre = e => !!srLireAttente_(e) && !prises[e] && !attente.some(x => x.etiquette === e) && !dejaGardee(e);
  let uuid = '', etiquette = '';
  for (let k = 0; k < 8 && !libre(etiquette); k++) { uuid = Utilities.getUuid(); etiquette = SR_ATTENTE + uuid.replace(/-/g, '').slice(0, 4).toLowerCase(); }
  if (!libre(etiquette)) return refus('aucune étiquette libre n’a pu être tirée (essaie encore une fois).');
  const l = new Array(Math.min(cdtB ? SR_Q.cdt : (heures !== '' ? SR_Q.heures : (qte !== '' ? SR_Q.qte : SR_X.nb)), reg.sh.getMaxColumns())).fill('');
  const p = aujourdhui.split('-');
  l[SR_C.numero - 1] = prevue ? srTextePrevue_(etiquette) : etiquette; l[SR_C.chantier - 1] = chantier.valeur; l[SR_C.type - 1] = type.valeur; l[SR_C.semaine - 1] = semaine;
  l[SR_C.demandee - 1] = 'Planning (tapée le ' + p[2] + '/' + p[1] + '/' + p[0] + ')'; l[SR_C.ref - 1] = SR_REF_PLANNING + uuid;
  if (heures !== '') l[SR_Q.heures - 1] = heures;
  l[SR_P.precision - 1] = precision;
  if (qte !== '') l[SR_Q.qte - 1] = qte;
  if (cdtB) l[SR_Q.cdt - 1] = cdtB;
  // (relecture du 11/12/2026) rien de ce qui est ajouté ne peut être pris pour une formule
  for (let k = 0; k < l.length; k++) if (typeof l[k] === 'string') l[k] = l[k].replace(/^[=+\s]+/, '');
  reg.sh.appendRow(l);      // (une opération entière chez Google : la ligne ne peut pas tomber sur celle que l'appli ajoute au même moment)
  SpreadsheetApp.flush();
  return { ok: true, etiquette: etiquette, prevue: prevue, serie: { chantier: chantier.valeur, type: type.valeur, precision: precision, semaine: semaine, heures: heures, qte: qte, cdt: cdtB }, message: (prevue ? 'Série prévue notée (sans numéro) : ' : 'Série ajoutée : ') + chantier.valeur + ' — ' + type.valeur + (precision ? ' — ' + precision : '')
    + (prevue ? '. Elle reste prévue tant que tu ne la lances pas : ok dans sa case « N° ».' : '. Son numéro arrive tout seul, en 10 à 20 minutes (plus vite : page « Séries » de l’appli, bouton « Numéroter… »).')
    + (horsListe ? ' ℹ « ' + chantier.valeur + ' » n’est pas dans la liste des chantiers : gardé tel quel, sans numéro de chantier.' : ''), horsListe: horsListe };
}
// (planning 1.17) LANCER UNE SÉRIE PRÉVUE (« ok » dans sa case « N° ») : sa case « N° » de SÉRIES devient son étiquette « ⏳a3f9 » ; le
// serveur de l'appli lui donne son numéro à son passage. Même étiquette : ses jours placés ne bougent pas. Rend { ok, message }.
function pagLancerPrevue_(ss, etiquette, aujourdhui) {
  const reg = srgRegistre_(ss), toutes = reg ? paEnAttente_(reg.lignes) : [], x = toutes.filter(a => a.etiquette === etiquette && a.prevue)[0];
  if (!x) return { ok: false, message: 'Cette série n’est plus prévue (elle est déjà lancée, ou annulée) : rien n’a changé.' };
  const lu = reg.sh.getRange(x.ligne, 1, 1, SR_C.ref).getValues()[0];
  if (!srEstPrevue_(lu[SR_C.numero - 1]) || plTexte_(lu[SR_C.ref - 1]) !== x.ref) return { ok: false, message: 'Cette série n’est plus prévue : rien n’a changé.' };
  if (!x.chantier || !x.type) return { ok: false, message: 'Série pas lancée : son chantier ou son type est vide dans ' + SR_ONGLETS.series + '.' };
  if (!srgReglages_(ss).types.some(t => plNorm_(t.type) === plNorm_(x.type))) return { ok: false, message: 'Série pas lancée : le type « ' + x.type + ' » n’est plus dans la liste des types (onglet ' + SR_ONGLETS.reglages + ').' };
  if (toutes.filter(a => !a.prevue).length >= PA_ATTENTE_MAX) return { ok: false, message: 'Série pas lancée : ' + PA_ATTENTE_MAX + ' séries attendent déjà leur numéro. Attends qu’elles l’aient reçu (10 minutes), puis retape ok.' };
  const p = aujourdhui.split('-');
  reg.sh.getRange(x.ligne, SR_C.demandee).setValue('Planning (lancée le ' + p[2] + '/' + p[1] + '/' + p[0] + ')');
  reg.sh.getRange(x.ligne, SR_C.numero).setNumberFormat('@').setValue(etiquette);
  SpreadsheetApp.flush();
  return { ok: true, message: 'Série lancée : ' + x.chantier + ' — ' + x.type + (x.precision ? ' — ' + x.precision : '') + '. Son numéro arrive tout seul, en 10 à 20 minutes ; ses jours placés restent.' };
}
// Annuler une série qui attend encore son numéro (son étiquette « ⏳ » a été effacée dans la colonne N° de la grille) : sa ligne de SÉRIES passe « annulée »
// (jamais supprimée). Si le numéro vient d'arriver, rien n'est annulé ici. Rend { ok, message }.
function pagAnnulerAttente_(ss, etiquette, aujourdhui) {
  const reg = srgRegistre_(ss), x = reg ? paEnAttente_(reg.lignes).filter(a => a.etiquette === etiquette)[0] : null;
  if (!x) return { ok: false, message: 'Cette série n’attend plus son numéro (elle vient de le recevoir, ou elle est déjà annulée) : pour l’annuler, passe par la page « Séries » de l’appli.' };
  const lu = reg.sh.getRange(x.ligne, 1, 1, SR_C.ref).getValues()[0];
  if (srLireNumero_(lu[SR_C.numero - 1]) || plTexte_(lu[SR_C.ref - 1]) !== x.ref)
    return { ok: false, message: 'Cette série vient de recevoir son numéro : pour l’annuler, passe par la page « Séries » de l’appli.' };
  const aElle = (srEtiquettes_(reg.lignes)[etiquette] || {}).ligne === x.ligne;      // (une copie numérotée garde les jours)
  // (planning 1.13) notée annulée TOUT DE SUITE après le contrôle du numéro (relecture du 14/12 : le serveur peut numéroter pendant
  // un long travail) ; ses jours à venir sont retirés ENSUITE : dans les semaines (sa ligne « ⏳ » et son titre s'il ne sert plus) ;
  // ceux de PLACEMENTS À VENIR partent au calcul qui suit (une série annulée n'y garde rien). Les jours passés restent écrits.
  reg.sh.getRange(x.ligne, SR_C.etat).setValue(SR_ETATS.annulee);
  const p = aujourdhui.split('-'), rem = plTexte_(reg.sh.getRange(x.ligne, SR_C.remarque).getValue()), mot = 'Annulée avant son numéro, dans ' + PA_ONGLETS.prevision + ' (' + p[2] + '/' + p[1] + ')';
  reg.sh.getRange(x.ligne, SR_C.remarque).setValue(rem ? rem + ' — ' + mot : mot);
  let jours = 0;
  if (aElle) {
    try {
      const mem = pagMemoireLire_(ss);
      jours = mem ? mem.lignes.filter(r => plTexte_(r[PA_M.colNumero - 1]) === etiquette && (srIso_(r[PA_M.colJour - 1]) || plTexte_(r[PA_M.colJour - 1])) >= aujourdhui).length : 0;
      const reg2 = srgRegistre_(ss);
      if (reg2) jours += pagSemainesAttente_(ss, reg2, srgSemaines_(ss, aujourdhui), aujourdhui, etiquette).retirees;
    } catch (err) { console.error('annulation, jours placés :', err && err.message); }
  }
  return { ok: true, jours: jours, message: 'Série annulée (elle n’aura pas de numéro) : ' + x.chantier + ' — ' + x.type + (x.precision ? ' — ' + x.precision : '') + '.'
    + (jours ? ' Ses jours placés à venir (' + jours + ') sont retirés.' : '') };
}
// UNE FRAPPE DANS PRÉVISION ATELIER (appelée par onEdit ; ne lève jamais d'erreur, n'ouvre jamais de fenêtre).
// tapee = ce que Google dit avoir été tapé quand UNE seule case est touchée (sinon rien).
// LA PHOTO D'ABORD : ce qui a été tapé, le numéro de série de chaque ligne et le lundi de la grille sont lus AVANT d'attendre le
// verrou. Un autre redessin peut passer pendant l'attente (une frappe juste avant) : la saisie est exécutée d'après la photo,
// jamais d'après une grille redessinée entre-temps.
// PLANNING 1.9 — VITE, ET SANS RIEN PERDRE (une frappe dans les jours) :
//   1. la photo est traduite tout de suite en « telle série, tel jour, tel texte » (plus en « telle ligne, telle colonne ») ;
//   2. L'ACCUSÉ DE RÉCEPTION : l'initiale passe en majuscule, en gris, sur la couleur du gars — avant d'attendre son tour ;
//   3. LA FILE : la saisie est notée dans les propriétés du document. Le passage qui a le verrou écrit TOUTES les saisies en file,
//      en une fois ; celles qui attendaient derrière trouvent leur saisie déjà écrite et s'arrêtent là. Une saisie qui n'a pas pu
//      avoir le verrou reste en file : le passage en cours l'écrit avant de rendre la main, sinon la prochaine frappe (dans les
//      45 secondes : plus tard, elle n'est plus jamais rejouée — Franck a pu corriger la semaine à la main entre-temps) ;
//   4. ce qui ne change pas pendant une frappe (réglages, absences, semaines pas touchées) n'est lu qu'une fois (plMemo_), et les
//      commandes ne sont recalculées que par la dernière saisie d'une rafale.
// Si les propriétés du document ne répondent pas, rien n'est cassé : la frappe est traitée seule, comme avant.
function pagSurEdition_(ss, sh, plage, tapee, effacee) {
  const dire = m => { try { ss.toast(m, PA_ONGLETS.prevision, 12); } catch (err) { /* pas de message possible ici */ } };
  const memoAvant = PL_MEMO;
  let verrou = null, cle = '', cleG = '', enCours = [], ecrites = 0, commandesFaites = false;
  const t0 = new Date().getTime();
  PL_MEMO = {};
  try {
    const l1 = plage.getRow(), c1 = plage.getColumn(), nl = plage.getNumRows(), nc = plage.getNumColumns();
    const aujourdhui = plgAujourdhui_(), rect = { l1: l1, c1: c1, l2: l1 + nl - 1, c2: c1 + nc - 1 };
    // le redessin d'après une saisie : son rectangle est remis au propre ; les autres cases de jours tapées entre-temps sont laissées
    const refaire = () => { srgCalculer_(ss, aujourdhui, { saisie: rect }); };
    const commandes = () => { try { if (typeof cdgCalculer_ === 'function') cdgCalculer_(ss, aujourdhui); } catch (err) { console.error('prévision atelier, commandes :', err && err.message); } };
    const numeroDe = r => { const lu = srLireNumero_((r || [])[PA_G.colNumero - 1]); return lu && !lu.reste ? lu.numero : plTexte_((r || [])[PA_G.colNumero - 1]); };
    const gauche = n => (n >= 1 ? sh.getRange(1, 1, n, PA_G.nbGauche).getValues() : []);
    const memes = (a, b) => a.length === b.length && pagLundiEcrit_((a[PA_G.ligSemaines - 1] || [])[PA_G.colLundi - 1]) === pagLundiEcrit_((b[PA_G.ligSemaines - 1] || [])[PA_G.colLundi - 1])
      && a.every((r, i) => numeroDe(r) === numeroDe(b[i]));
    const tete = gauche(sh.getLastRow());
    const saisie = nl * nc <= PA_MAX.cases ? plage.getValues() : null;
    const lundi0 = pagLundiEcrit_((tete[PA_G.ligSemaines - 1] || [])[PA_G.colLundi - 1]);
    // (planning 1.11) la ligne des titres en entier : une grille restée dans la disposition d'avant n'est pas lue, elle est refaite
    const entetes = tete.findIndex((r, i) => i >= PA_G.ligCharge - 1 && PA_TITRES.every((x, k) => plTexte_(r[k]) === x));
    const lig1 = entetes + 2, grilleOk = plEstIso_(lundi0) && lundi0 === plLundi_(aujourdhui) && entetes >= 0;
    const dansJours = grilleOk && l1 + nl - 1 >= lig1 && c1 + nc - 1 >= PA_G.colJour1;
    const seule = nl === 1 && nc === 1 && tapee !== undefined && tapee !== null;
    // (planning 1.22) UNE FRAPPE SUR LA LIGNE DE TITRE D'UN TYPE : rien n'est pris, rien n'est calculé, le titre est remis (plus bas)
    const surTitre = grilleOk && nl === 1 && l1 >= lig1 && (paEstTitre_(tete[l1 - 1]) || (nc === 1 && c1 === PA_G.colNumero && plTexte_(effacee) === PA_TITRE_SIGNE));
    // ── UNE SAISIE DANS LES JOURS : la photo est contrôlée et traduite AVANT d'attendre le verrou ──
    let colonnesOk = true, stable = true, entree = null;
    if (dansJours && saisie && !surTitre) {
      // LES COLONNES SONT-ELLES À LEUR PLACE ? Une colonne insérée ou supprimée décalerait tous les jours : la date écrite en tête de
      // chaque colonne tapée est comparée au jour calculé.
      colonnesOk = pagColonnesEnPlace_(sh, lundi0, c1, c1 + nc - 1);
      // LA PHOTO EST-ELLE NETTE ? Les lignes sont relues après la saisie : si un redessin est passé entre les deux lectures (une série
      // arrivée ou partie), ce qui a été lu ne serait plus sur la bonne ligne — rien n'est pris.
      stable = memes(tete, gauche(Math.max(1, sh.getLastRow())));
      // une seule case : si elle ne contient déjà plus ce qui a été tapé, l'onglet a été redessiné avant la photo
      if (colonnesOk && stable && !(seule && plTexte_(tapee) !== plTexte_(saisie[0][0]))) {
        const cellules = [];
        saisie.forEach((r, i) => r.forEach((v, k) => { if (l1 + i >= lig1 && c1 + k >= PA_G.colJour1) cellules.push({ ligne: l1 + i, colonne: c1 + k, texte: v instanceof Date ? '' : plTexte_(v) }); }));
        // (planning 1.12) une ligne « ⏳ » (série qui attend son numéro) se place aussi : son étiquette lui sert de numéro
        const numeros = tete.slice(lig1 - 1).map(r => { const lu = srLireNumero_(r[PA_G.colNumero - 1]); return lu && !lu.reste ? lu.numero : srEtiquetteDeNumero_(r[PA_G.colNumero - 1]); });
        entree = { t: new Date().getTime(), lundi0: lundi0, rect: rect, cases: paCases_(cellules, lig1, numeros, lundi0, PA_SEMAINES) };
        // (planning 1.10) la couleur de chaque gars est lue dans la grille (une petite lecture : la colonne A des lignes de la charge)
        let fondsGars = null;
        try { if (entetes >= PA_G.ligCharge) fondsGars = sh.getRange(PA_G.ligCharge, 1, entetes - PA_G.ligCharge + 1, 1).getBackgrounds().map(x => x[0]); } catch (err) { fondsGars = null; }
        pagAccuser_(sh, saisie, rect, lig1, numeros, paGarsEcrits_(tete, entetes, fondsGars), tete);
        cle = pagFileAjouter_(entree);
      }
    }
    // ── (planning 1.19) UNE SAISIE À GAUCHE : traitée, ou mise en file, AVANT d'attendre le verrou ──
    let entreeG = null;
    if (!dansJours && grilleOk && saisie && !surTitre && l1 >= lig1 && c1 + nc - 1 <= PA_G.nbGauche) {
      let ligneB0 = paLigneBrouillon_(tete, lig1);
      // (planning 1.24) un « ok » est en route sur la ligne « ➕ » : ce qui est déjà tapé pour la série SUIVANTE, juste en dessous, est
      // laissé en place ; la nouvelle ligne « ➕ » le reprend (pagMontrerCreee_). Pareil pour « Cdt » tapé juste avant « ok » (pagOk_ le lit).
      const enRoute = l => { const n = plNorm_((tete[l - 1] || [])[PA_G.colNumero - 1]); return n === PA_ATTENTE || n === 'ok' || (!!n && !!paMotPrevue_(n)); };
      const casesPlus = c1 === PA_G.colCdt ? nc === 1 : PA_BROUILLON_SAISIE.indexOf(c1) > -1 && PA_BROUILLON_SAISIE.indexOf(c1 + nc - 1) > -1;
      if (nl === 1 && casesPlus && ligneB0 && l1 > ligneB0 && l1 <= ligneB0 + 2 && enRoute(ligneB0)) { pagMesure_('brouillon', t0, {}); return 'brouillon'; }
      if (nl === 1 && nc === 1 && c1 === PA_G.colCdt && !ligneB0 && l1 === tete.length && enRoute(l1) && (effacee === undefined || paEstBrouillon_(effacee))) { pagMesure_('brouillon', t0, {}); return 'brouillon'; }
      if (!ligneB0 && nl === 1 && nc === 1 && c1 === PA_G.colCdt && !plTexte_((tete[l1 - 1] || [])[PA_G.colNumero - 1]) && (effacee === undefined || paEstBrouillon_(effacee))) ligneB0 = l1;
      if (ligneB0 && nl === 1 && l1 === ligneB0) {
        // LA LIGNE « ➕ » : rien n'est écrit dans SÉRIES avant « ok » — pas de verrou à attendre, pas de recalcul (le dessin d'une
        // autre frappe recopie ces cases telles qu'il les lit). « ok » / « prévue » dans « N° » : juste en dessous (pagOk_).
        if (nc === 1 && c1 === PA_G.colCdt) {
          const v = saisie[0][0], c = paEstBrouillon_(v) ? paCdtBrouillon_(v) : paCdtPropre_(v);
          sh.getRange(ligneB0, PA_G.colCdt).setValue(paTexteBrouillon_(c));
          pagMesure_('brouillon', t0, {});
          return 'brouillon';
        }
        let blanches = true;
        for (let c = c1; c < c1 + nc; c++) if (PA_BROUILLON_SAISIE.indexOf(c) < 0) blanches = false;
        if (blanches) { pagMesure_('brouillon', t0, {}); return 'brouillon'; }
      } else if (!ligneB0 || l1 + nl - 1 < ligneB0) {
        // LES LIGNES DES SÉRIES : chaque case est désignée par sa SÉRIE (jamais par sa ligne) ; la saisie est grisée tout de suite
        // (« reçue ») et mise en file ; celui qui tient le verrou écrit toute la file, puis UN seul recalcul pour plusieurs frappes
        const cellulesG = [];
        let toutes = true;
        saisie.forEach((r, i) => r.forEach((v, k) => {
          if (paEstTitre_(tete[l1 + i - 1])) return;      // (planning 1.22) la poignée passe par-dessus le titre d'un type : il est sauté
          const L = l1 + i, C = c1 + k, n = (tete[L - 1] || [])[PA_G.colNumero - 1], lu = srLireNumero_(n), etq = lu ? '' : srEtiquetteDeNumero_(n);
          if (lu && !lu.reste && PA_MODIFIABLES.indexOf(C) > -1) cellulesG.push({ numero: lu.numero, colonne: C, valeur: v });
          else if (etq && PA_SANS_NUMERO_MODIFIABLES.indexOf(C) > -1) cellulesG.push({ numero: etq, colonne: C, valeur: v });
          else toutes = false;
        }));
        const redessinee = seule && Object.prototype.toString.call(saisie[0][0]) !== '[object Date]' && plTexte_(tapee).replace(',', '.') !== plTexte_(saisie[0][0]).replace(',', '.');
        if (toutes && cellulesG.length && !redessinee) {
          entreeG = { t: new Date().getTime(), lundi0: lundi0, rect: rect, cellules: cellulesG };
          try { plage.setFontColor(PA_TEXTE.gris); SpreadsheetApp.flush(); } catch (err) { /* l'accusé n'est qu'un signe */ }
          cleG = pagFileGAjouter_(entreeG);
        }
      }
    }
    // ── (planning 1.24) « ok » (ou « prévue ») DANS « N° » : accusé tout de suite, série écrite dans SÉRIES sans attendre le verrou du
    // dessin, grille redessinée ensuite (pagOk_). Ce que Google dit avoir été TAPÉ compte, pas seulement ce que montre la case : un
    // dessin en cours (celui du « ok » d'avant) a pu la remettre à blanc, ou déplacer la ligne « ➕ », avant la photo.
    if (!dansJours && grilleOk && saisie && !surTitre && nl === 1 && nc === 1 && c1 === PA_G.colNumero && l1 >= lig1) {
      const vu = plNorm_(saisie[0][0]), tape = seule ? plNorm_(tapee) : vu, estMot = m => m === 'ok' || (!!m && paMotPrevue_(m)), videAvant = plTexte_(effacee) === '';
      let ligneP = paLigneBrouillon_(tete, lig1);
      const base = { aujourdhui: aujourdhui, t0: t0, rect: rect, dire: dire };
      if (ligneP && l1 === ligneP && vu === PA_ATTENTE) return 'déjà reçue';      // (« ok » tapé deux fois : le premier est en route)
      // (relecture) « Cdt » tapé juste avant « ok » a pris la place du signe « ➕ » : la dernière ligne, sans signe nulle part, est bien elle
      if (!ligneP && videAvant && estMot(vu) && l1 === tete.length && !tete.some((r, i) => i >= lig1 - 1 && paEstBrouillon_(r[PA_G.colCdt - 1]))) {
        ligneP = l1; tete[l1 - 1][PA_G.colCdt - 1] = paTexteBrouillon_(paCdtPropre_(tete[l1 - 1][PA_G.colCdt - 1])); base.signe = true;
      }
      // (relecture) la case tapée porte déjà une étiquette : ce « ok » a sans doute été pris par le passage d'avant. Il ne doit pas créer
      // la série SUIVANTE, en train d'être tapée sur la ligne « ➕ ».
      if (vu !== tape && estMot(tape) && videAvant && srEtiquetteDeNumero_(saisie[0][0])) {
        if (ligneP && plTexte_(tete[ligneP - 1][PA_G.colChantier - 1])) dire('Ton « ok » est tombé pendant le rangement de la grille. Si ta série est encore sur la ligne « ➕ », retape ok.');
        return 'déjà reçue';
      }
      const mot = l1 === ligneP && estMot(vu) ? vu : (vu !== tape && estMot(tape) && videAvant ? tape : '');
      if (ligneP && mot) return pagOk_(ss, sh, Object.assign(base, { ligne: ligneP, contenu: tete[ligneP - 1], prevue: mot !== 'ok' }));
      // « ok » dans le N° d'une série PRÉVUE : elle est reconnue par ce que Google dit avoir été remplacé (« prévue a3f9 »), jamais par sa place
      if (tape === 'ok' && srEstPrevue_(effacee)) return pagOk_(ss, sh, Object.assign(base, { ligne: vu === 'ok' ? l1 : 0, lancer: srEtiquetteDeNumero_(effacee) }));
    }
    const tVerrou = new Date().getTime();
    verrou = LockService.getDocumentLock();
    if (!verrou.tryLock(15000)) {
      verrou = null;
      if (surTitre) { dire('C’est la ligne de titre d’un type de séries : rien ne s’y écrit (elle sera remise au prochain dessin).'); return 'titre'; }
      // (relecture) le passage qui tenait le verrou a pu écrire cette saisie pendant l'attente : elle n'est plus en file, rien à dire
      if (cle) { const f = pagFileLire_(lundi0, new Date().getTime()); if (f && !f.some(e => e.cle === cle)) return 'déjà écrite'; }
      if (cleG) {
        const f = pagFileGLire_(lundi0, new Date().getTime());
        if (f && !f.some(e => e.cle === cleG)) return 'déjà écrite';
        dire('Plusieurs saisies à la fois : celle-ci est reçue (en gris), pas encore écrite. Elle le sera dans quelques secondes, avec la saisie en cours ; si elle reste grise plus d’une minute, retape-la.');
        return 'en file';
      }
      dire(cle ? 'Plusieurs saisies à la fois : celle-ci est reçue, pas encore écrite (initiale grise). Elle le sera dans quelques secondes, ou avec ta prochaine saisie dans cet onglet ; si elle reste grise plus d’une minute, retape-la.'
        : 'Trop de saisies à la fois, ou quelqu’un d’autre écrit : cette saisie n’est pas prise (même si son initiale est grise). Retape-la dans une minute.');
      return cle ? 'en file' : 'occupé';
    }
    if (!grilleOk) { srgCalculer_(ss, aujourdhui, { force: true }); dire('L’onglet vient d’être remis à jour (nouvelle semaine, ou onglet abîmé) : retape ta saisie.'); return 'redessiné'; }
    const attenteVerrou = new Date().getTime() - tVerrou;
    if (surTitre) {
      // les lignes ont pu bouger pendant l'attente : alors toute la grille est remise (la case tapée n'est plus sur le titre)
      // (relecture) la saisie touche la colonne « N° » : le signe vient peut-être d'être COLLÉ sur une série (il ne se voit pas). Rien ne
      // dit alors si la ligne est un titre ou une série : toute la grille est refaite d'après SÉRIES
      const voulu = paTitreVoulu_(tete, l1 - 1), surNumero = c1 <= PA_G.colNumero && c1 + nc - 1 >= PA_G.colNumero;
      if (surNumero || !voulu || !memes(tete, gauche(Math.max(1, sh.getLastRow())))) refaire();
      else pagRemettreTitre_(sh, l1, voulu, rect);
      dire('C’est la ligne de titre d’un type de séries : rien ne s’y écrit.');
      return 'titre';
    }
    // (planning 1.19) LA FILE DES SAISIES DE GAUCHE : toutes celles qui attendent sont écrites dans SÉRIES, puis UN seul recalcul ;
    // Qté et Cdt ne changent aucun calcul : sans recalcul du tout. Jusqu'à 3 tours tant qu'il reste du temps (30 s par frappe).
    const traiterGauche = premiere => {
      let liste = premiere, tours = 0;
      const bilanG = { faits: 0, refus: [], faites: [], suites: [], lourd: false };
      const m = { verrou: attenteVerrou, ecriture: 0, calcul: 0 };
      let dureeTour = 0;
      while (liste && liste.length && tours < 3) {
        // (relecture) pas de tour de plus s'il ne peut pas finir avant la coupure de Google (30 s) : la file attend la frappe suivante
        if (tours && (new Date().getTime() - t0) + dureeTour > PA_FILE.limiteMs) break;
        tours++;
        const debutTour = new Date().getTime();
        const cellules = [].concat.apply([], liste.map(e => e.cellules)), rects = liste.map(e => e.rect);
        let t1 = new Date().getTime();
        const fait = pagSaisieGauche_(ss, cellules, aujourdhui);
        pagFileRetirer_(liste.map(e => e.cle));
        m.ecriture += new Date().getTime() - t1; t1 = new Date().getTime();
        const lourd = fait.refus.length > 0 || cellules.some(x => !pagSaisieLegere_(x)) || liste.some(pagSurUnTitre_);
        if (lourd) { bilanG.lourd = true; srgCalculer_(ss, aujourdhui, { saisie: rects }); }
        else pagRemettreGauche_(sh, cellules);      // la valeur tapée, remise sur la ligne de SA série, sans le gris
        m.calcul += new Date().getTime() - t1;
        bilanG.faits += fait.faits; bilanG.refus = bilanG.refus.concat(fait.refus); bilanG.faites = bilanG.faites.concat(fait.faites || []); bilanG.suites = bilanG.suites.concat(fait.suites || []);
        const fin = new Date().getTime();
        dureeTour = fin - debutTour;
        if (fin - t0 > PA_FILE.tourMs) break;
        liste = pagFileGLire_(lundi0, fin);
      }
      if (bilanG.lourd && new Date().getTime() - t0 < PA_FILE.commandesMs) { commandes(); commandesFaites = true; }
      pagMesure_('gauche', t0, m);
      return bilanG;
    };
    const direGauche = b => {
      const sx = (b.suites || []).join(' ');      // (1.32) la question de la suite
      if (b.refus.length) dire('Pas pris : ' + b.refus.slice(0, 3).join(' ; ') + (b.refus.length > 3 ? ' ; … (' + b.refus.length + ' en tout)' : '') + '.' + (sx ? ' ' + sx : ''));
      else if (b.faites.length) {
        let ditS = false;
        try {
          const encore = pagFermees_(ss, aujourdhui, false).liste.filter(x => b.faites.indexOf(x.numero) > -1);
          ditS = !!encore.length;
          if (encore.length) dire((sx ? sx + ' ' : '') + encore.slice(0, 3).map(x => x.numero + ' est faite mais encore placée dans ' + x.cases.length + ' jour(s) à venir').join(' ; ') + ' : menu « Vérifier l’atelier » pour les retirer.');
        } catch (err) { console.error('prévision atelier, série faite encore placée :', err && err.message); }
        if (sx && !ditS) dire(sx);
      } else if (sx) dire(sx);
    };
    if (entreeG) {
      let liste = cleG ? pagFileGLire_(lundi0, new Date().getTime()) : null;
      if (cleG && liste && !liste.some(e => e.cle === cleG)) return 'déjà écrite';      // un passage qui avait le verrou l'a écrite
      if (!liste) liste = [Object.assign({ cle: cleG }, entreeG)];
      const b = traiterGauche(liste);
      direGauche(b);
      return { faits: b.faits, refus: b.refus, gauche: true, file: true };
    }
    if (!dansJours) {
      // APRÈS LE VERROU : les lignes sont-elles toujours celles de la photo ? (une autre saisie, traitée pendant l'attente, a pu
      // redessiner l'onglet avec une série en plus ou en moins : la saisie ne serait plus sur la bonne ligne)
      if (!memes(tete, gauche(Math.max(1, sh.getLastRow())))) { refaire(); dire('L’onglet a changé pendant ta saisie (une série est arrivée ou partie) : rien n’a été pris, retape ta saisie.'); return 'bougé'; }
      // (planning 1.11) LA LIGNE « ➕ » : ses cases blanches sont un brouillon (gardé tel quel, rien à calculer) ; « ok » dans sa
      // colonne « N° » crée la série. Tout le reste de cette ligne est remis comme avant.
      // (planning 1.18) la case « Cdt » de la ligne « ➕ » a pu être tapée ou recopiée par-dessus : la ligne est aussi reconnue à sa place
      let ligneB = paLigneBrouillon_(tete, lig1);
      if (!ligneB && nl === 1 && nc === 1 && c1 === PA_G.colCdt && l1 >= lig1 && !plTexte_((tete[l1 - 1] || [])[PA_G.colNumero - 1])
        && (effacee === undefined || paEstBrouillon_(effacee))) ligneB = l1;
      if (ligneB && nl === 1 && l1 === ligneB && c1 + nc - 1 <= PA_G.nbGauche) {
        // (planning 1.18) « Cdt » de la ligne « ➕ » : gardé dans la case, derrière le signe (« ➕ P ») ; repris par « ok »
        if (nc === 1 && c1 === PA_G.colCdt) {
          const v = saisie ? saisie[0][0] : '', c = paEstBrouillon_(v) ? paCdtBrouillon_(v) : paCdtPropre_(v);
          sh.getRange(ligneB, PA_G.colCdt).setValue(paTexteBrouillon_(c));
          return 'brouillon';
        }
        // (planning 1.24) « ok » / « prévue » dans « N° » : déjà traité plus haut, avant ce verrou (pagOk_)
        let blanches = true;
        for (let c = c1; c < c1 + nc; c++) if (PA_BROUILLON_SAISIE.indexOf(c) < 0) blanches = false;
        if (blanches) return 'brouillon';
        refaire(); return 'hors des jours';
      }
      // … et une série qui attend son numéro (« ⏳ ») : son étiquette effacée dans « N° » = elle est annulée ; rien d'autre ne s'y
      // tape (relecture du 11/12/2026 : pas le chantier — juste après « ok », cette ligne est à la place exacte du brouillon)
      if (nl === 1 && nc === 1 && l1 >= lig1 && saisie) {
        const vuN = plTexte_((tete[l1 - 1] || [])[PA_G.colNumero - 1]);
        let etiquette = srEtiquetteDeNumero_(vuN);
        // (relecture 1.17) « ok » collé, ou Google n'a pas dit ce que la case contenait : rien n'est lancé au hasard, et c'est dit
        if (c1 === PA_G.colNumero && plNorm_(saisie[0][0]) === 'ok' && effacee === undefined && ligneB > 0 && l1 < ligneB) {
          refaire(); dire('Rien n’a été lancé : tape ok à la main dans la case « N° » de la série prévue (sans copier-coller), une seule case à la fois.'); return 'ok sans ancienne valeur';
        }
        // l'étiquette vient d'être effacée dans « N° » (la photo est prise après la frappe) : la ligne est reconnue à l'étiquette que
        // Google dit avoir été effacée, sinon à ce qu'elle montre
        if (!etiquette && c1 === PA_G.colNumero && plTexte_(saisie[0][0]) === '' && ligneB > 0 && l1 < ligneB) {
          // (planning 1.12, critique du plan) jamais par sa PLACE (une ligne a pu recevoir son numéro depuis le dernier dessin) : par
          // l'étiquette que Google dit avoir été effacée, sinon par ce que la ligne montre — chantier, type ET désignation (deux
          // séries en attente n'ont jamais les trois pareils). Au moindre doute, rien n'est annulé.
          const regA = srgRegistre_(ss), att = regA ? paEnAttente_(regA.lignes) : [], r = tete[l1 - 1] || [], ancienne = srEtiquetteDeNumero_(effacee);
          const memes = att.filter(x => plTexte_(r[PA_G.colChantier - 1]) === x.chantier && plTexte_(r[PA_G.colType - 1]) === x.type && plTexte_(r[PA_G.colDesignation - 1]) === x.precision.slice(0, PA_PRECISION_MAX));
          if (ancienne) { if (att.some(x => x.etiquette === ancienne)) etiquette = ancienne; }
          else if (memes.length === 1) etiquette = memes[0].etiquette;
          // (relecture du 12/12) la ligne vient de recevoir son numéro : rien n'est annulé, et c'est dit
          const recue = ancienne && regA && regA.etiquettes && regA.etiquettes[ancienne] && !regA.etiquettes[ancienne].attente ? regA.etiquettes[ancienne].numero : '';
          if (!etiquette && recue) { refaire(); dire('Cette série vient de recevoir son numéro (' + recue + ') : rien n’est annulé. Pour l’annuler, passe par la page « Séries » de l’appli.'); return 'numero arrive'; }
        }
        if (etiquette.indexOf(PA_ATTENTE) === 0) {
          if (c1 === PA_G.colNumero && plTexte_(saisie[0][0]) === '') { const a = pagAnnulerAttente_(ss, etiquette, aujourdhui); refaire(); dire(a.message); return { annulee: a.ok ? etiquette : '' }; }
          // (planning 1.17, demande de Franck du 15/12/2026) désignation, délai, quantité et heures se tapent aussi sur une ligne sans numéro
          if (PA_SANS_NUMERO_MODIFIABLES.indexOf(c1) < 0) {
            refaire();
            dire(c1 === PA_G.colFaite ? 'Cette série n’a pas encore de numéro : « Faite » se tape quand elle l’a.'
              : c1 === PA_G.colNumero ? (srEstPrevue_(effacee) ? 'Dans « N° » d’une série prévue : tape ok pour la lancer, ou efface la case pour l’annuler.' : 'Cette série attend son numéro. Pour l’annuler : efface son « ⏳ » dans la colonne N°.')
              : 'Sur une série sans numéro, seuls le conducteur, la désignation, le délai, la quantité et les heures se tapent.');
            return 'sans numéro';
          }
        }
      }
      // planning 1.9 : à gauche des jours, le délai et les heures d'une série se tapent ici (le reste est redessiné tel qu'il était) ;
      // planning 1.10 : la précision aussi (colonne « Désignation »)
      const aGauche = [];
      if (saisie) saisie.forEach((r, i) => r.forEach((v, k) => {
        const L = l1 + i, C = c1 + k, lu = L >= lig1 ? srLireNumero_((tete[L - 1] || [])[PA_G.colNumero - 1]) : null;
        const etq = L >= lig1 && !lu ? srEtiquetteDeNumero_((tete[L - 1] || [])[PA_G.colNumero - 1]) : '';
        if (lu && !lu.reste && PA_MODIFIABLES.indexOf(C) > -1) aGauche.push({ numero: lu.numero, colonne: C, valeur: v });
        else if (etq && PA_SANS_NUMERO_MODIFIABLES.indexOf(C) > -1) aGauche.push({ numero: etq, colonne: C, valeur: v });      // (planning 1.17)
      }));
      if (!aGauche.length) { refaire(); return 'hors des jours'; }
      // une seule case : si elle ne contient déjà plus ce qui a été tapé, l'onglet a été redessiné avant la photo
      if (seule && !(saisie[0][0] instanceof Date) && plTexte_(tapee).replace(',', '.') !== plTexte_(saisie[0][0]).replace(',', '.')) {
        refaire(); dire('L’onglet a été redessiné pendant ta saisie : retape-la.'); return 'redessiné';
      }
      const fait = pagSaisieGauche_(ss, aGauche, aujourdhui);
      refaire();
      commandes();
      const sx = (fait.suites || []).join(' ');      // (1.32) la question de la suite
      if (fait.refus.length) dire('Pas pris : ' + fait.refus.slice(0, 3).join(' ; ') + (fait.refus.length > 3 ? ' ; … (' + fait.refus.length + ' en tout)' : '') + '.' + (sx ? ' ' + sx : ''));
      // (relecture du 12/12) une série notée faite et encore placée dans des jours à venir : c'est dit tout de suite (la fenêtre Oui / Non
      // qui les retire est dans « Vérifier l'atelier » : une frappe ne peut pas ouvrir de fenêtre)
      else if ((fait.faites || []).length) {
        let ditS = false;
        try {
          const encore = pagFermees_(ss, aujourdhui, false).liste.filter(x => fait.faites.indexOf(x.numero) > -1);
          ditS = !!encore.length;
          if (encore.length) dire((sx ? sx + ' ' : '') + encore.slice(0, 3).map(x => x.numero + ' est faite mais encore placée dans ' + x.cases.length + ' jour(s) à venir').join(' ; ') + ' : menu « Vérifier l’atelier » pour les retirer.');
        } catch (err) { console.error('prévision atelier, série faite encore placée :', err && err.message); }
        if (sx && !ditS) dire(sx);
      } else if (sx) dire(sx);
      return { faits: fait.faits, refus: fait.refus, gauche: true };
    }
    if (!colonnesOk) {
      srgCalculer_(ss, aujourdhui, { force: true });
      dire('Les colonnes de l’onglet avaient bougé (une colonne ajoutée ou retirée) : rien n’a été pris. L’onglet vient d’être redessiné : retape ta saisie.');
      return 'colonnes';
    }
    if (!saisie) { refaire(); dire('Trop de cases à la fois (' + PA_MAX.cases + ' au plus) : rien n’a été pris.'); return 'trop'; }
    if (!stable) { refaire(); dire('L’onglet a changé pendant ta saisie (une série est arrivée ou partie) : rien n’a été pris, retape ta saisie.'); return 'bougé'; }
    if (!entree) { refaire(); dire('L’onglet a été redessiné pendant ta saisie : retape-la.'); return 'redessiné'; }
    // (relecture du 10/12/2026 au soir) le verrou a été long à venir : il ne reste plus assez des 30 secondes de Google pour un tour
    // entier. La saisie reste en file (initiale grise) : la frappe suivante, ou le passage en cours d'un autre, l'écrira.
    if (cle && new Date().getTime() - t0 > PA_FILE.departMs) {
      dire('Plusieurs saisies à la fois : celle-ci est reçue, pas encore écrite (initiale grise). Elle le sera avec ta prochaine saisie dans cet onglet ; si elle reste grise plus d’une minute, retape-la.');
      return 'en file';
    }
    // ── LA FILE : toutes les saisies qui attendent, la plus ancienne d'abord (sans file : celle-ci seulement) ──
    const moi = { cle: cle, t: entree.t, rect: rect, cases: entree.cases };
    let liste = cle ? pagFileLire_(lundi0, new Date().getTime()) : null;
    if (liste && !liste.some(e => e.cle === cle)) return 'déjà écrite';      // un passage qui avait le verrou avant celui-ci l'a écrite
    if (!liste) liste = [moi];
    const bilan = { faits: 0, refus: [], saisies: 0 };
    let leJourMeme = false, reste = null;
    // JUSQU'À 3 TOURS (relecture du 10/12/2026) : une saisie arrivée en file pendant ce passage — son propre passage n'a pas eu le
    // verrou — est écrite ici, sans attendre une autre frappe, tant qu'il reste du temps (une frappe n'a que 30 secondes en tout).
    for (let tour = 0; tour < 3; tour++) {
      const debutTour = new Date().getTime();
      const ctx = pagLire_(ss, aujourdhui);
      if (!ctx) { pagFileRetirer_(liste.map(e => e.cle).concat([cle])); dire('La prévision d’atelier n’est pas installée : menu « Vérifier l’atelier ».'); return 'pas installé'; }
      // une série faite ou annulée pendant l'attente n'est plus écrite nulle part
      const ouvertes = srOuvertes_(ctx.reg.lignes);
      // (planning 1.12) une case tapée sur une ligne « ⏳ » dont le numéro est arrivé pendant l'attente est lue pour CETTE série
      const vraiNumero = n => (ctx.reg.etiquettes && ctx.reg.etiquettes[n] ? ctx.reg.etiquettes[n].numero : n);
      const casesDe = l => paFusion_(l.map(e => (e.cases || []).map(c => ({ numero: vraiNumero(c.numero), jour: c.jour, texte: c.texte }))));
      const demander = l => paDemande_({ cases: casesDe(l).filter(c => ouvertes[c.numero]), gars: ctx.gars, aujourdhui: aujourdhui, ferie: ctx.ferie, placements: ctx.placements, absent: ctx.absent });
      // pas plus de PA_MAX.ecritures cases de semaines déjà créées en un tour : les saisies les plus récentes attendent le tour suivant
      const ecrituresDe = ops => ops.reduce((n, op) => n + (ctx.aVenir.existe[plLundi_(op.jour)] ? op.ajouter.length + op.retirer.length : 0), 0);
      let k = liste.length, d = demander(liste);
      while (k > 1 && ecrituresDe(d.ops) > PA_MAX.ecritures) { k--; d = demander(liste.slice(0, k)); }
      const prises = liste.slice(0, k), rects = prises.map(e => e.rect), refus = d.refus.slice();
      const fermees = {};
      casesDe(prises).forEach(c => { if (!ouvertes[c.numero] && plTexte_(c.texte)) fermees[c.numero] = true; });
      Object.keys(fermees).forEach(n => refus.push(n + ' : cette série n’est plus à faire (faite ou annulée), rien n’est écrit'));
      if (tour === 0 && cle && !prises.some(e => e.cle === cle)) { prises.push(moi); rects.push(rect); refus.push('trop de cases à la fois : ta dernière saisie n’est pas prise, retape-la'); }
      enCours = prises.map(e => e.cle);
      const r = d.ops.length ? pagAppliquer_(ss, d.ops, ctx) : { faits: 0, refus: [] };
      // les saisies écrites sortent de la file AVANT le recalcul (ce qui est écrit dans les semaines n'est jamais rejoué plus tard)
      pagFileRetirer_(enCours);
      enCours = [];
      srgCalculer_(ss, aujourdhui, { saisie: rects, cases: casesDe(prises), reg: ctx.reg });
      ecrites += prises.length;
      bilan.faits += r.faits; bilan.saisies += prises.length; bilan.refus = bilan.refus.concat(refus, r.refus);
      if (d.aujourdhui && r.faits) leJourMeme = true;
      reste = cle ? pagFileLire_(lundi0, new Date().getTime()) : null;
      // (mesure du 10/12/2026) pas de tour de plus s'il ne peut pas finir à temps : Google coupe une frappe à 30 secondes, et un
      // tour coupé en route laisserait une semaine écrite sans que la grille soit recalculée. Un tour dure à peu près autant que le précédent.
      const fin = new Date().getTime();
      if (!reste || !reste.length || fin - t0 > PA_FILE.tourMs || (fin - t0) + (fin - debutTour) > PA_FILE.limiteMs) break;
      liste = reste;
    }
    // (planning 1.19) des saisies de gauche arrivées pendant ce passage attendent : elles sont écrites ici, s'il reste du temps
    // (relecture) seulement s'il reste le temps d'un recalcul (8 à 10 s) avant la coupure de Google
    if (new Date().getTime() - t0 < PA_FILE.limiteMs - 10000) { const fg = pagFileGLire_(lundi0, new Date().getTime()); if (fg && fg.length) direGauche(traiterGauche(fg)); }
    // les commandes ne sont recalculées que par la dernière saisie d'une rafale : pas tant qu'une saisie toute fraîche (son passage
    // est en route) attend encore dans la file
    const maintenant = new Date().getTime();
    // … ni quand il ne reste plus assez de temps avant la coupure de Google (elles seront recalculées par la saisie suivante,
    // par une case cochée dans SÉRIES, COMMANDES ou À COMMANDER, par le menu « Vérifier l’atelier », ou la nuit)
    const sautees = maintenant - t0 > PA_FILE.commandesMs;
    if (sautees) console.error('prévision atelier : commandes pas recalculées cette fois (frappe trop longue : ' + Math.round((maintenant - t0) / 1000) + ' s)');
    else if (!commandesFaites && !(reste || []).some(e => maintenant - e.t < PA_FILE.vivanteMs)) commandes();
    if (bilan.refus.length) dire('Pas pris : ' + bilan.refus.slice(0, 3).join(' ; ') + (bilan.refus.length > 3 ? ' ; … (' + bilan.refus.length + ' en tout)' : '') + '.');
    else if (leJourMeme) dire('Série placée aujourd’hui : elle passe « en cours ».');
    else if (sautees) dire('Saisie écrite. Elle a été longue : les alertes des commandes seront remises à jour à ta prochaine saisie.');
    return bilan;
  } catch (err) {
    console.error('prévision atelier, saisie :', err && err.message);
    pagFileRetirer_([cle, cleG].filter(Boolean).concat(enCours));      // une saisie dite « pas prise » n'est jamais écrite plus tard par une autre frappe
    dire(ecrites ? 'Une partie des saisies est écrite ; une autre n’a pas pu l’être (' + String(err && err.message).slice(0, 80) + ') : retape les initiales restées grises. Menu « Vérifier l’atelier ».'
      : 'Ta saisie n’a pas pu être prise (' + String(err && err.message).slice(0, 80) + '). Menu « Vérifier l’atelier ».');
    return 'erreur';
  }
  finally { if (verrou) verrou.releaseLock(); PL_MEMO = memoAvant; }
}
// ══════════════════════════════════════════════════════════
// (planning 1.24, demande de Franck du 16/12/2026) « OK » SANS ATTENDRE. Avant : rien ne se voyait tant que la série n'était pas écrite
// ET toute la grille redessinée (une dizaine de secondes, plus l'attente du verrou quand plusieurs « ok » se suivent). Maintenant :
//   1. L'ACCUSÉ : « ⏳ » dans N°, la ligne en gris ;
//   2. LA CRÉATION dans SÉRIES, tout de suite, sous un verrou À PART (celui du script), tenu une ou deux secondes : elle n'attend donc
//      jamais un dessin en cours. Dès cet instant la série est écrite pour de bon : il n'y a pas de file, rien ne peut se perdre. Une
//      ligne est AJOUTÉE (jamais déplacée) : c'est déjà ce que fait le serveur de l'appli, à tout moment, pendant les calculs ;
//   3. LA LIGNE montre sa vraie étiquette (« ⏳a3f9 »), et une ligne « ➕ » vide est prête juste en dessous pour la série suivante ;
//   4. LE DESSIN de la grille, sous le verrou du document, qui range la série dans le groupe de son type. Plusieurs « ok » de suite :
//      un dessin commencé après la création la montre déjà, les suivants ne refont rien.
//   o = { ligne, contenu (les cases de gauche de la ligne « ➕ »), prevue, lancer (l'étiquette d'une série prévue à lancer), aujourdhui, t0, rect, dire }
// ══════════════════════════════════════════════════════════
const PA_OK = { creationMs: 10000, dessinMs: 15000, cle: 'PA_DESSIN' };
function pagOk_(ss, sh, o) {
  const heure = () => new Date().getTime(), dire = o.dire, mesures = { accuse: 0, creation: 0, affichage: 0, verrou: 0, calcul: 0 };
  let verrou = null, fait = null, t = heure();
  const etape = nom => { const x = heure(); mesures[nom] = x - t; t = x; };
  // la ligne redevient ce qu'elle était (la série n'est pas créée, ou pas lancée) : ce qui est tapé sur la ligne « ➕ » y reste
  const rendre = () => { if (o.lancer) pagPoserNumero_(sh, o.ligne, o.lancer, srTextePrevue_(o.lancer), PA_TEXTE.noir); else pagRendreBrouillon_(sh); };
  try {
    if (o.ligne) {
      try {
        // (relecture) les lignes ont pu bouger depuis la photo : l'accusé n'est écrit que si c'est toujours la bonne ligne
        const r = sh.getRange(o.ligne, 1, 1, PA_G.nbGauche).getValues()[0], n = plNorm_(r[PA_G.colNumero - 1]);
        const libre = n === 'ok' || n === PA_ATTENTE || (!!n && !!paMotPrevue_(n));
        if (o.lancer ? libre || srEtiquetteDeNumero_(r[PA_G.colNumero - 1]) === o.lancer : (libre || !n) && (o.signe || paEstBrouillon_(r[PA_G.colCdt - 1]))) {
          if (o.signe) sh.getRange(o.ligne, PA_G.colCdt).setValue(o.contenu[PA_G.colCdt - 1]);
          sh.getRange(o.ligne, 1, 1, PA_G.nbGauche).setFontColor(PA_TEXTE.gris);
          sh.getRange(o.ligne, PA_G.colNumero).setValue(PA_ATTENTE);
          SpreadsheetApp.flush();
        }
      } catch (err) { /* l'accusé n'est qu'un signe */ }
    }
    mesures.accuse = heure() - o.t0; t = heure();
    verrou = LockService.getScriptLock();
    if (!verrou.tryLock(PA_OK.creationMs)) { verrou = null; rendre(); dire('Plusieurs « ok » à la fois : celui-ci n’est pas pris, rien n’a été créé. Retape-le.'); return 'occupé'; }
    fait = o.lancer ? pagLancerPrevue_(ss, o.lancer, o.aujourdhui) : pagCreerSerie_(ss, o.contenu, o.aujourdhui, { prevue: o.prevue });
    const ecrite = heure();
    etape('creation');
    if (!fait.ok) {
      rendre();
      dire(o.lancer ? fait.message : 'Série pas créée : ' + fait.message);
      if (o.lancer) {      // (relecture) déjà lancée, ou déjà numérotée : la grille est remise d'après SÉRIES
        verrou.releaseLock(); verrou = LockService.getDocumentLock();
        if (verrou.tryLock(5000)) srgCalculer_(ss, o.aujourdhui, { saisie: o.rect, entier: true }); else { verrou = null; pagMarquer_(ss); }
      }
      return o.lancer ? { lancee: '' } : { refus: [fait.message], brouillon: true };
    }
    const rendu = o.lancer ? { lancee: o.lancer } : { creee: fait.etiquette };
    const montrer = () => (o.lancer ? pagPoserNumero_(sh, o.ligne, o.lancer, o.lancer, PA_TEXTE.gris) : pagMontrerCreee_(sh, o.contenu, fait, o.aujourdhui));
    try { montrer(); } catch (err) { console.error('prévision atelier, ok, affichage :', err && err.message); }
    etape('affichage');
    verrou.releaseLock(); verrou = null;
    dire(fait.message);
    // ── LE DESSIN ──
    const plusTard = () => { pagMarquer_(ss); dire(fait.message + ' Sa ligne reste grise : la grille sera rangée dans les 10 minutes, ou à ta prochaine initiale.'); return rendu; };
    const doc = LockService.getDocumentLock();
    if (!doc.tryLock(15000)) return plusTard();
    verrou = doc;
    etape('verrou');
    let dernier = 0, store = null;
    try { store = PropertiesService.getDocumentProperties(); dernier = Number(store.getProperty(PA_OK.cle)) || 0; } catch (err) { dernier = 0; }
    // (relecture) sous le verrou : un dessin a pu remettre sur la ligne « ➕ » ce qui vient d'être créé ; il en est retiré
    if (!o.lancer) { try { montrer(); } catch (err) { console.error('prévision atelier, ok, affichage :', err && err.message); } }
    if (dernier > ecrite) return rendu;      // le dessin d'un autre « ok », commencé après cette création, l'a déjà rangée
    if (heure() - o.t0 > PA_OK.dessinMs) return plusTard();      // Google coupe une frappe à 30 secondes
    const debut = heure(), r = srgCalculer_(ss, o.aujourdhui, { saisie: o.rect, entier: true });
    if (r && !r.pasDessine) { try { if (store) store.setProperty(PA_OK.cle, String(debut)); } catch (err) { /* un dessin de plus, rien d'autre */ } }
    etape('calcul');
    return rendu;
  } catch (err) {
    const raison = String(err && err.message).slice(0, 80);
    console.error('prévision atelier, ok :', err && err.message);
    if (fait && fait.ok) { dire('La série est bien enregistrée dans ' + SR_ONGLETS.series + ', mais la grille n’a pas pu être redessinée (' + raison + '). Menu « Vérifier l’atelier ».'); return 'erreur'; }
    try { rendre(); } catch (e2) { /* le dessin suivant la remettra */ }
    dire('Ton « ok » n’a pas pu être pris (' + raison + '). Retape-le ; s’il est refusé encore, menu « Vérifier l’atelier ».');
    return 'erreur';
  }
  finally { if (verrou) { try { verrou.releaseLock(); } catch (err) { /* déjà rendu */ } } pagMesure_('ok', o.t0, mesures); }
}
// La grille n'est pas rangée : le passage des 10 minutes (pagAJour_) ou la prochaine initiale la refait
function pagMarquer_(ss) {
  try { const me = ss.getSheetByName(PA_ONGLETS.memoire); if (me) me.getRange(1, PA_M.colAttente).setNumberFormat('@').setValue('1'); }
  catch (err) { console.error('prévision atelier, marque :', err && err.message); }
}
// La ligne « ➕ » d'une photo des cases de gauche, par son signe seulement (la dernière) : sa ligne, ou 0
function pagLignePlus_(v) { let b = 0; (v || []).forEach((r, i) => { if (i >= PA_G.ligCharge && paEstBrouillon_(r[PA_G.colCdt - 1])) b = i + 1; }); return b; }
function pagGauche_(sh) { return sh.getRange(1, 1, Math.max(1, sh.getLastRow()), PA_G.nbGauche).getValues(); }
// « ok » refusé : ce qui est tapé sur la ligne « ➕ » reste, le « ⏳ » s'en va
function pagRendreBrouillon_(sh) {
  const l = pagLignePlus_(pagGauche_(sh));
  if (!l) return;
  sh.getRange(l, 1, 1, PA_G.nbGauche).setFontColor(PA_TEXTE.noir);
  sh.getRange(l, PA_G.colNumero).clearContent();
}
// La case « N° » d'une série prévue que l'on lance. Elle est retrouvée par son étiquette (un dessin a pu la remettre), sinon à la ligne
// de la frappe si elle porte encore le « ⏳ » de l'accusé. Rien d'autre n'est écrit nulle part.
function pagPoserNumero_(sh, ligne, etiquette, texte, couleur) {
  const v = pagGauche_(sh), n = r => (r || [])[PA_G.colNumero - 1], i = v.findIndex((r, k) => k >= PA_G.ligCharge && srEtiquetteDeNumero_(n(r)) === etiquette);
  const l = i > -1 ? i + 1 : (ligne && (plTexte_(n(v[ligne - 1])) === PA_ATTENTE || plNorm_(n(v[ligne - 1])) === 'ok') ? ligne : 0);
  if (!l) return false;
  sh.getRange(l, 1, 1, PA_G.nbGauche).setFontColor(couleur);
  sh.getRange(l, PA_G.colNumero).setValue(texte);
  SpreadsheetApp.flush();
  return true;
}
// LA SÉRIE QUI VIENT D'ÊTRE CRÉÉE, montrée sans calcul : sa ligne (en gris) prend la place de la ligne « ➕ », et une ligne « ➕ » vide
// est posée juste en dessous, avec ses listes de choix. Un type qui n'était pas encore dans la grille : sa ligne de titre aussi, pour
// que la ligne « ➕ » soit déjà à sa place définitive (le dessin ne la déplacera pas sous les doigts de Franck).
// (relecture) Rien de ce que Franck tape pendant ce temps n'est perdu : ce qu'il a déjà tapé en dessous, ou changé sur la ligne « ➕ »
// depuis « ok », passe sur la nouvelle ligne « ➕ ». La série est déjà dans la grille : la ligne « ➕ » est seulement vidée, si elle
// porte encore exactement ce qui vient d'être créé (sinon, un « ok » de plus, plus tard, la créerait une deuxième fois).
function pagMontrerCreee_(sh, contenu, fait, aujourdhui) {
  const v = pagGauche_(sh), N = PA_G.colNumero - 1, x = fait.serie, L = pagLignePlus_(v);
  const net = c => srIso_(c) || plTexte_(c), cdt = r => (paEstBrouillon_(r[PA_G.colCdt - 1]) ? paCdtBrouillon_(r[PA_G.colCdt - 1]) : paCdtPropre_(r[PA_G.colCdt - 1]));
  const cle = r => JSON.stringify(PA_BROUILLON_SAISIE.map(c => net(r[c - 1])).concat(cdt(r)));
  const vide = new Array(PA_G.nbGauche).fill(''); vide[PA_G.colCdt - 1] = PA_BROUILLON;
  if (v.some((r, i) => i >= PA_G.ligCharge && srEtiquetteDeNumero_(r[N]) === fait.etiquette)) {
    if (L && cle(v[L - 1]) === cle(contenu)) sh.getRange(L, 1, 1, PA_G.nbGauche).setValues([vide]).setFontColor(PA_TEXTE.noir);
    return 'déjà là';
  }
  if (!L) return 'pas de ligne';
  if ([PA_G.colChantier, PA_G.colType].some(c => net(v[L - 1][c - 1]) !== net(contenu[c - 1]))) {      // une autre série y est déjà tapée : on ne touche à rien (le dessin montrera la série créée)
    if (plTexte_(v[L - 1][N]) === PA_ATTENTE) { sh.getRange(L, 1, 1, PA_G.nbGauche).setFontColor(PA_TEXTE.noir); sh.getRange(L, PA_G.colNumero).clearContent(); }
    return 'autre';
  }
  const titre = paTitreType_(x.type), nouveau = !v.some((r, i) => i >= PA_G.ligCharge && paEstTitre_(r) && plTexte_(r[PA_G.colChantier - 1]) === titre);
  const plus = nouveau ? 2 : 1, large = PA_G.nbGauche + 5 * PA_SEMAINES;
  if (sh.getMaxRows() < L + 2) sh.insertRowsAfter(sh.getMaxRows(), 50);
  // ce qui a été tapé depuis « ok » : relu au dernier moment
  const frais = sh.getRange(L, 1, 3, PA_G.nbGauche).getValues(), suite = vide.slice();
  PA_BROUILLON_SAISIE.forEach(c => { if (net(frais[0][c - 1]) !== net(contenu[c - 1])) suite[c - 1] = frais[0][c - 1]; });
  let cdtSuite = cdt(frais[0]) !== cdt(contenu) ? cdt(frais[0]) : '';
  frais.slice(1).forEach(r => { PA_BROUILLON_SAISIE.forEach(c => { if (net(r[c - 1])) suite[c - 1] = r[c - 1]; }); if (cdt(r)) cdtSuite = cdt(r); });
  suite[PA_G.colCdt - 1] = paTexteBrouillon_(cdtSuite);
  sh.getRange(L, 1, 1, large).copyTo(sh.getRange(L + plus, 1, 1, large));
  sh.getRange(L + plus, 1, 1, PA_G.nbGauche).setValues([suite]).setFontColor(PA_TEXTE.noir);
  if (plus === 1 && frais[2].some(c => net(c))) sh.getRange(L + 2, 1, 1, PA_G.nbGauche).clearContent();
  const gauche = new Array(PA_G.nbGauche).fill('');
  [[PA_G.colCdt, x.cdt], [PA_G.colChantier, x.chantier], [PA_G.colType, x.type], [PA_G.colDesignation, x.precision], [PA_G.colDelai, paDelaiCourt_(x.semaine, aujourdhui)], [PA_G.colQte, x.qte], [PA_G.colHeures, x.heures],
    [PA_G.colNumero, fait.prevue ? srTextePrevue_(fait.etiquette) : fait.etiquette]].forEach(c => { gauche[c[0] - 1] = c[1]; });
  sh.getRange(L + plus - 1, 1, 1, PA_G.nbGauche).setValues([gauche]).setFontColor(PA_TEXTE.gris).setFontWeight('normal');
  if (nouveau) pagRemettreTitre_(sh, L, titre, { l1: L, l2: L, c1: 1, c2: large });
  SpreadsheetApp.flush();
  return 'montrée';
}
// L'ACCUSÉ DE RÉCEPTION (planning 1.9) : dès la frappe, avant d'attendre son tour, les cases tapées montrent l'initiale en
// majuscule, en GRIS, sur la couleur du gars (« reçue, pas encore écrite »). Le dessin d'après l'écriture la remet en noir.
// Rien n'est montré si une des cases n'est pas lisible ou n'est pas sur une ligne de série (la saisie sera refusée, et dite).
function pagAccuser_(sh, saisie, rect, lig1, numeros, gars, tete) {
  try {
    const la = Math.max(rect.l1, lig1), lb = Math.min(rect.l2, lig1 + numeros.length - 1);
    const ca = Math.max(rect.c1, PA_G.colJour1), cb = Math.min(rect.c2, PA_G.colJour1 + 5 * PA_SEMAINES - 1);
    if (lb < la || cb < ca || !gars.length) return false;
    const textes = [], fonds = [];
    let change = false;
    for (let l = la; l <= lb; l++) {
      const lt = [], lf = [], titre = paEstTitre_((tete || [])[l - 1]);      // (planning 1.22) la ligne de titre d'un type reste vide
      for (let c = ca; c <= cb; c++) {
        const v = saisie[l - rect.l1][c - rect.c1], a = titre ? { texte: '', fond: PA_TITRE_FOND } : numeros[l - lig1] && !(v instanceof Date) ? paAccuse_(v, gars) : null;
        if (!a) return false;
        lt.push(a.texte); lf.push(a.fond);
        if (a.texte !== String(v === null || v === undefined ? '' : v)) change = true;
      }
      textes.push(lt); fonds.push(lf);
    }
    const p = sh.getRange(la, ca, lb - la + 1, cb - ca + 1);
    if (change) p.setValues(textes);
    p.setBackgrounds(fonds).setFontColor(PA_TEXTE.gris).setFontWeight('normal');
    SpreadsheetApp.flush();
    return true;
  } catch (err) { console.error('prévision atelier, accusé de réception :', err && err.message); return false; }
}
// LA FILE DES SAISIES (planning 1.9), dans les propriétés du document : une propriété par saisie, « PA_FILE_<heure>_<hasard> ».
// Une saisie = { t (heure, en millisecondes), lundi0 (le premier lundi de la grille au moment de la frappe), rect, cases }.
// Tout est enveloppé : si les propriétés ne répondent pas, pagFileAjouter_ rend '' et pagFileLire_ rend null — la frappe est alors
// traitée seule. Une saisie trop grosse pour une propriété (un grand collage) n'entre pas en file : elle est traitée seule aussi.
// dureeMs : une saisie plus vieille n'est jamais rejouée (une frappe ne vit que 30 secondes ; au-delà, Franck a pu corriger la
// semaine à la main). tourMs : pas de tour de plus au-delà. vivanteMs : en dessous, le passage de la saisie est encore en route.
// limiteMs : un tour de plus n'est commencé que s'il doit finir avant. commandesMs : au-delà, le calcul des commandes est laissé à plus tard.
function pagFileAjouter_(entree) {
  try {
    const texte = JSON.stringify({ t: entree.t, lundi0: entree.lundi0, rect: entree.rect, cases: entree.cases.map(c => [c.numero, c.jour, c.texte]) });
    if (texte.length > PA_FILE.taille) return '';
    const cle = PA_FILE.prefixe + entree.t + '_' + Math.floor(Math.random() * 1000000);
    PropertiesService.getDocumentProperties().setProperty(cle, texte);
    return cle;
  } catch (err) { console.error('prévision atelier, file (ajout) :', err && err.message); return ''; }
}
// Les saisies en file, la plus ancienne d'abord : [{ cle, t, rect, cases }]. Celles d'une autre semaine, de plus de 45 secondes ou
// illisibles sont retirées (jamais écrites : la grille les remet alors à ce que disent les semaines). null si la file ne répond pas.
function pagFileLire_(lundi0, maintenant) {
  try {
    const store = PropertiesService.getDocumentProperties(), tout = store.getProperties(), bonnes = [], perimees = [];
    Object.keys(tout).filter(k => k.indexOf(PA_FILE.prefixe) === 0).forEach(k => {
      let e = null;
      try { e = JSON.parse(tout[k]); } catch (err) { e = null; }
      if (!e || !Array.isArray(e.cases) || !e.rect || e.lundi0 !== lundi0 || !(maintenant - Number(e.t) < PA_FILE.dureeMs)) { perimees.push(k); return; }
      bonnes.push({ cle: k, t: Number(e.t), rect: e.rect, cases: e.cases.map(c => ({ numero: plTexte_(c[0]), jour: plTexte_(c[1]), texte: plTexte_(c[2]) })).filter(c => c.numero && plEstIso_(c.jour)) });
    });
    perimees.forEach(k => { try { store.deleteProperty(k); } catch (err) { /* elle sera retirée au passage suivant */ } });
    return bonnes.sort((a, b) => (a.t !== b.t ? a.t - b.t : (a.cle < b.cle ? -1 : 1)));
  } catch (err) { console.error('prévision atelier, file (lecture) :', err && err.message); return null; }
}
// (planning 1.19) LA FILE DES SAISIES DE GAUCHE (Qté, heures, délai, désignation, Cdt, faite des lignes des séries), à côté de celle
// des initiales : une propriété par saisie, « PA_GAUCHE_<heure>_<hasard> » = { t, lundi0, rect, cellules: [[numéro, colonne, valeur]] }.
// Une date tapée (« 12/12 » que Sheets a lu comme une date) est gardée en date. Même durée de vie que les initiales.
const PA_SAISIES_LEGERES = [PA_G.colQte, PA_G.colCdt];      // elles ne changent aucun calcul : écrites sans recalcul
function pagFileGAjouter_(entree) {
  try {
    const val = v => (Object.prototype.toString.call(v) === '[object Date]' ? { d: v.getTime() } : v);
    const texte = JSON.stringify({ t: entree.t, lundi0: entree.lundi0, rect: entree.rect, cellules: entree.cellules.map(c => [c.numero, c.colonne, val(c.valeur)]) });
    if (texte.length > PA_FILE.taille) return '';
    const cle = PA_FILE_G + entree.t + '_' + Math.floor(Math.random() * 1000000);
    PropertiesService.getDocumentProperties().setProperty(cle, texte);
    return cle;
  } catch (err) { console.error('prévision atelier, file de gauche (ajout) :', err && err.message); return ''; }
}
// une saisie qui ne change aucun calcul : une quantité ou un conducteur TAPÉS (effacés, celui de la fiche ou de l'appli revient : il
// faut redessiner), tels qu'ils seront écrits (« =Paul » devient « Paul » : redessiné aussi)
function pagSaisieLegere_(x) {
  const v = x.valeur;
  if (PA_SAISIES_LEGERES.indexOf(x.colonne) < 0 || Object.prototype.toString.call(v) === '[object Date]' || v === null || v === undefined || plTexte_(String(v)) === '') return false;
  if (x.colonne === PA_G.colCdt) return typeof v === 'string' && paCdtPropre_(v) === plTexte_(v);
  return typeof v === 'number' || /^\d+([.,]\d+)?$/.test(plTexte_(String(v)));
}
// une saisie de gauche écrite sans recalcul : le gris de l'accusé est retiré (la couleur du texte de la colonne « Chantier » de la ligne)
// (relecture) la case est retrouvée par sa SÉRIE (la ligne a pu bouger, une « ⏳ » a pu recevoir son numéro : elle est alors laissée au
// dessin suivant), et la valeur tapée y est remise (un dessin a pu remettre l'ancienne entre-temps)
function pagRemettreGauche_(sh, cellules) {
  try {
    const n = sh.getLastRow();
    if (n < 1) return;
    const nums = sh.getRange(1, PA_G.colNumero, n, 1).getValues(), ligne = {};
    nums.forEach((r, i) => { const lu = srLireNumero_(r[0]), k = lu && !lu.reste ? lu.numero : srEtiquetteDeNumero_(r[0]); if (k && i + 1 >= PA_G.ligCharge && !ligne[k]) ligne[k] = i + 1; });
    cellules.forEach(c => {
      const l = ligne[c.numero];
      if (!l) return;
      const ref = sh.getRange(l, PA_G.colChantier, 1, 1).getFontColors()[0][0] || PA_TEXTE.noir;
      sh.getRange(l, c.colonne).setValue(c.colonne === PA_G.colCdt ? paCdtPropre_(c.valeur) : c.valeur).setFontColor(ref);
    });
  } catch (err) { console.error('prévision atelier, saisie de gauche :', err && err.message); }
}
// (planning 1.22) une saisie de gauche (poignée, collage) qui a couvert la ligne de titre d'un type : elle a moins de cases que son
// rectangle. La grille est alors redessinée, pour remettre le titre.
function pagSurUnTitre_(e) { return !!e.rect && e.cellules.length < (e.rect.l2 - e.rect.l1 + 1) * (e.rect.c2 - e.rect.c1 + 1); }
// (planning 1.22) LA LIGNE DE TITRE D'UN TYPE, REMISE COMME ELLE ÉTAIT après une frappe dessus : sans aucun calcul
function pagRemettreTitre_(sh, ligne, texte, rect) {
  const gauche = new Array(PA_G.nbGauche).fill(''), dansJours = rect.c2 >= PA_G.colJour1;
  gauche[PA_G.colChantier - 1] = texte; gauche[PA_G.colNumero - 1] = PA_TITRE_SIGNE;
  if (dansJours) { const c = Math.max(rect.c1, PA_G.colJour1); sh.getRange(ligne, c, 1, rect.c2 - c + 1).clearContent(); }
  sh.getRange(ligne, 1, 1, PA_G.nbGauche + 5 * PA_SEMAINES).setBackground(PA_TITRE_FOND).setFontColor(PA_TEXTE.noir).setFontWeight('normal');
  sh.getRange(ligne, 1, 1, PA_G.nbGauche).setValues([gauche]);
  sh.getRange(ligne, PA_G.colChantier).setFontWeight('bold').setFontSize(PA_TAILLES.titre);
  sh.getRange(ligne, PA_G.colNumero).setFontColor(PA_TITRE_FOND);
  if (dansJours) pagTraits_(sh, ligne, ligne);
}
// (relecture) LA FILE DE GAUCHE VIDÉE PAR UN AUTRE PASSAGE (une frappe dans le calendrier, qui tient le verrou) : sinon, une saisie
// mise en file pendant ce temps attendrait la frappe suivante dans la prévision. Rend { faits, refus, lourd, rects } ou null (rien en file).
function pagViderFileG_(ss, aujourdhui) {
  const sh = ss.getSheetByName(PA_ONGLETS.prevision);
  if (!sh || sh.getLastRow() < PA_G.ligSemaines) return null;
  const lundi0 = pagLundiEcrit_(sh.getRange(PA_G.ligSemaines, PA_G.colLundi).getValue()), liste = pagFileGLire_(lundi0, new Date().getTime());
  if (!liste || !liste.length) return null;
  const cellules = [].concat.apply([], liste.map(e => e.cellules)), fait = pagSaisieGauche_(ss, cellules, aujourdhui);
  pagFileRetirer_(liste.map(e => e.cle));
  const lourd = fait.refus.length > 0 || cellules.some(x => !pagSaisieLegere_(x)) || liste.some(pagSurUnTitre_);
  if (!lourd) pagRemettreGauche_(sh, cellules);
  return { faits: fait.faits, refus: fait.refus, lourd: lourd, rects: liste.map(e => e.rect) };
}
// (planning 1.19) LA MESURE : la durée de chaque étape d'une frappe, dans le journal des exécutions (Apps Script → Exécutions)
function pagMesure_(quoi, t0, m) {
  try { console.log('prévision atelier, frappe (' + quoi + ') : ' + (new Date().getTime() - t0) + ' ms en tout' + Object.keys(m || {}).map(k => ', ' + k + ' ' + m[k] + ' ms').join('')); } catch (err) { /* rien */ }
}
function pagFileRetirer_(cles) {
  (cles || []).filter(Boolean).forEach(k => { try { PropertiesService.getDocumentProperties().deleteProperty(k); } catch (err) { console.error('prévision atelier, file (retrait) :', err && err.message); } });
}
// Les colonnes de jours c1 à c2 portent-elles bien, en ligne 3, la date du jour que leur position désigne ?
function pagColonnesEnPlace_(sh, lundi0, c1, c2) {
  const cA = Math.max(c1, PA_G.colJour1), cB = Math.min(c2, PA_G.colJour1 + 5 * PA_SEMAINES - 1);
  if (cB < cA) return true;
  const dates = sh.getRange(PA_G.ligDates, cA, 1, cB - cA + 1).getValues()[0];
  return dates.every((v, i) => { const pos = cA + i - PA_G.colJour1, jour = plDecaler_(lundi0, 7 * Math.floor(pos / 5) + (pos % 5)); return Number(plTexte_(v)) === Number(jour.slice(8, 10)); });
}
// Où est le curseur dans PRÉVISION ATELIER : { numero, jour, jours: [les jours sélectionnés d'une même ligne de série] }
function pagCurseur_(ss) {
  const r = {};
  try {
    const sh = ss.getActiveSheet();
    if (sh.getName() !== PA_ONGLETS.prevision) return r;
    const plage = sh.getActiveRange() || sh.getActiveCell(), l = plage.getRow(), c1 = plage.getColumn(), nc = plage.getNumColumns();
    if (l < PA_G.ligCharge || plage.getNumRows() !== 1) return r;
    const lu = srLireNumero_(sh.getRange(l, PA_G.colNumero).getValue()), lundi0 = pagLundiEcrit_(sh.getRange(PA_G.ligSemaines, PA_G.colLundi).getValue());
    if (!lu || lu.reste) return r;
    r.numero = lu.numero;
    if (!plEstIso_(lundi0) || !pagColonnesEnPlace_(sh, lundi0, c1, c1 + nc - 1)) return r;      // colonnes décalées : seul le numéro de série est sûr
    const jours = [];
    for (let c = Math.max(c1, PA_G.colJour1); c < c1 + nc && c < PA_G.colJour1 + 5 * PA_SEMAINES; c++) { const pos = c - PA_G.colJour1; jours.push(plDecaler_(lundi0, 7 * Math.floor(pos / 5) + (pos % 5))); }
    if (jours.length) r.jour = jours[0];
    if (jours.length > 1) r.jours = jours;
  } catch (err) { /* pas de curseur lisible */ }
  return r;
}
// « Placer une série… » sur plusieurs cases de jours sélectionnées dans la ligne d'une série : le gars est demandé, ces jours-là
// sont remplis (fériés, absences et jours passés refusés, et dits).
function pagPlacerSelection_(ss, ui, curseur) {
  const T = 'Placer une série', aujourdhui = plgAujourdhui_();
  const ctx = pagLire_(ss, aujourdhui);
  if (!ctx) { ui.alert(T, 'La prévision d’atelier n’est pas installée : menu « Vérifier l’atelier ».', ui.ButtonSet.OK); return null; }
  const rep = ui.prompt(T, 'Série ' + curseur.numero + ' — ' + curseur.jours.length + ' jour(s) sélectionné(s), du ' + psJour_(curseur.jours[0]) + ' au ' + psJour_(curseur.jours[curseur.jours.length - 1])
    + '.\n\nPour quel gars de l’atelier ? Son initiale ou le début de son nom.\n\n' + ctx.gars.map(g => g.code + ' = ' + g.nom).join(', '), ui.ButtonSet.OK_CANCEL);
  if (rep.getSelectedButton() !== ui.Button.OK) return null;
  const nom = paGarsDe_(rep.getResponseText(), ctx.gars);
  if (!nom) { ui.alert(T, 'Pas fait : « ' + plTexte_(rep.getResponseText()).slice(0, 20) + ' » ne désigne pas un gars de l’atelier.', ui.ButtonSet.OK); return null; }
  const ops = [], refus = [];
  curseur.jours.forEach(jour => {
    if (jour < aujourdhui) { refus.push(psJour_(jour) + ' : jour passé'); return; }
    if (ctx.ferie(jour)) { refus.push(psJour_(jour) + ' : ' + (ctx.ferie(jour) === PS_VENDREDI ? 'pas de fabrication le vendredi' : 'férié')); return; }
    const lib = ctx.absent(nom, jour); if (lib) { refus.push(psJour_(jour) + ' : ' + paPhraseAbsent_(nom, lib)); return; }
    if (((ctx.placements[curseur.numero]) || []).some(p => p.jour === jour && plNorm_(p.nom) === plNorm_(nom))) return;
    ops.push({ numero: curseur.numero, jour: jour, ajouter: [nom], retirer: [] });
  });
  // Google ne garde pas le verrou des commandes pendant qu'une fenêtre est ouverte : il est repris ici
  if (!LockService.getDocumentLock().tryLock(10000)) { ui.alert(T, 'Quelqu’un d’autre écrit en ce moment : rien n’a été écrit. Relance la commande dans une minute.', ui.ButtonSet.OK); return null; }
  const r = ops.length ? pagAppliquer_(ss, ops, pagLire_(ss, aujourdhui) || ctx) : { faits: 0, refus: [] };
  srgCalculer_(ss, aujourdhui);
  try { if (typeof cdgCalculer_ === 'function') cdgCalculer_(ss, aujourdhui); } catch (err) { console.error('placer, commandes :', err && err.message); }
  const tous = refus.concat(r.refus), message = r.faits + ' jour(s) placé(s) pour la série ' + curseur.numero + ' (' + nom + ').'
    + (tous.length ? '\n\nPas pris :\n' + tous.slice(0, 12).join('\n') + (tous.length > 12 ? '\n…' : '') : '');
  ui.alert(T, message, ui.ButtonSet.OK);
  return { ok: true, faits: r.faits, refus: tous, message: message };
}

// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — LE PROGRAMME DU PLANNING (lot 11.1a et 11.1b)
//
// Il est ATTACHÉ au Google Sheets « Planning Loué » (Extensions → Apps Script) et NE TOUCHE QUE CE SHEET : aucun autre
// fichier, aucun mail, aucun accès à l'appli. Toute personne qui peut modifier le Sheet peut modifier ce programme
// (règle de Google) : c'est pour cela qu'il n'a aucun droit ailleurs. Ce qui sort du Sheet (le PDF des gars, la liste des
// chantiers) est fait par un AUTRE programme, celui de publication (Publication.gs), que seul le compte de Loué peut modifier.
//
// Ce qu'il fait : le menu « Planning Loué » ; la saisie complétée (« 901 » → « 901 LES TILLEULS », « 901 + 903 » → deux
// demi-journées) ; les couleurs par véhicule ; « Créer la semaine suivante » ; « Ajouter / Retirer un gars » ; « Vérifier la
// semaine » ; « Préparer l'affiche A3 ». Il ne refuse jamais une saisie.
// Les règles (calculs) sont dans Regles.gs, testées sans Google.
// ═══════════════════════════════════════════════════════════════════════════════

// ── Le menu ──
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Planning Loué')
    .addItem('Créer la semaine suivante', 'menuSemaineSuivante')
    .addItem('Ajouter un gars…', 'menuAjouterGars')
    .addItem('Retirer un gars…', 'menuRetirerGars')
    .addSeparator()
    .addItem('Vérifier la semaine', 'menuVerifier')
    .addItem('Préparer l’affiche A3', 'menuAffiche')
    .addItem('Vérifier l’atelier (séries, commandes)', 'menuVerifierAtelier')
    .addItem('Afficher toutes les commandes', 'menuAfficherCommandes')
    .addSeparator()
    .addItem('Installer le planning (une seule fois)', 'menuInstaller')
    .addItem('Installer les séries d’atelier (une seule fois)', 'menuInstallerSeries')
    .addItem('Installer les commandes d’atelier (une seule fois)', 'menuInstallerCommandes')
    .addItem('À propos', 'menuAPropos')
    .addToUi();
  // Lot 16 C : à l'ouverture, le calcul des commandes, une fois par jour (« en retard », « ARC manquant » changent avec les jours)
  try { cdgOuverture_(SpreadsheetApp.getActiveSpreadsheet(), plgAujourdhui_()); } catch (err) { console.error('onOpen, commandes :', err && err.message); }
}

// ── À chaque saisie dans une semaine : compléter, colorer. Ne lève jamais d'erreur, ne refuse jamais rien. ──
function onEdit(e) {
  try {
    if (!e || !e.range) return;
    const sh = e.range.getSheet(), ss = e.source || SpreadsheetApp.getActiveSpreadsheet();
    // Lot 16 : un état changé à la main dans SÉRIES (« faite ») → le calcul des états (la date « Faite le » se met seule)
    if (sh.getName() === SR_ONGLETS.series) { plgSurEditionSeries_(ss, e.range); return; }
    // Lot 16 C : une frappe dans COMMANDES → la ligne est complétée, les états et les alertes sont recalculés
    if (sh.getName() === CD_ONGLETS.commandes) { cdgSurEdition_(ss, e.range, plgAujourdhui_(), e.oldValue); return; }
    if (!plLundiDeNom_(sh.getName())) return;
    plgSurEdition_(ss, sh, e.range);
  } catch (err) { console.error('onEdit :', err && err.message); }
}
function plgSurEdition_(ss, sh, plage) {
  const l1 = plage.getRow(), c1 = plage.getColumn(), l2 = l1 + plage.getNumRows() - 1, c2 = c1 + plage.getNumColumns() - 1;
  if (l2 < PL_S.lig1 || c1 > PL_S.colJour1 + 4) return 'hors du tableau';
  const listes = plgListes_(ss);
  const nb = sh.getLastRow();
  if (nb < PL_S.lig1) return 'vide';
  const valeurs = sh.getRange(1, 1, nb, PL_S.nbCol).getValues();
  // 1. Les cases de POSE modifiées sont complétées (un gros collage n'est pas traité ici : « Vérifier la semaine » le rattrape)
  if ((l2 - l1 + 1) * (c2 - c1 + 1) <= 300) {
    for (let l = Math.max(l1, PL_S.lig1); l <= Math.min(l2, nb); l++) {
      if (plTexte_(valeurs[l - 1][PL_S.colMarque - 1]) !== PL_M.pose) continue;
      for (let c = Math.max(c1, PL_S.colJour1); c <= Math.min(c2, PL_S.colJour1 + 4); c++) {
        const avant = valeurs[l - 1][c - 1], propre = plCompleter_(avant, listes.index);
        if (propre !== String(avant === null || avant === undefined ? '' : avant)) { sh.getRange(l, c).setNumberFormat('@').setValue(propre); valeurs[l - 1][c - 1] = propre; }
      }
    }
  }
  // 2. Lot 16 : les cases d'ATELIER modifiées. « H12 » (un numéro du registre, seul sur sa ligne) devient son texte court ;
  //    puis le calcul des états relit les semaines (un collage, un effacement, une frappe sautée sont rattrapés de la même façon).
  //    Sans l'onglet SÉRIES (lot pas installé), rien de tout cela ne se fait.
  let atelier = false;
  for (let l = Math.max(l1, PL_S.lig1); l <= Math.min(l2, nb) && !atelier; l++) atelier = plTexte_(valeurs[l - 1][PL_S.colMarque - 1]) === PL_M.atelier && c2 >= PL_S.colJour1;
  if (atelier) {
    try {
      const reg = srgRegistre_(ss);
      if (reg) {
        if ((l2 - l1 + 1) * (c2 - c1 + 1) <= 300) {
          const types = srgReglages_(ss).types;
          for (let l = Math.max(l1, PL_S.lig1); l <= Math.min(l2, nb); l++) {
            if (plTexte_(valeurs[l - 1][PL_S.colMarque - 1]) !== PL_M.atelier) continue;
            for (let c = Math.max(c1, PL_S.colJour1); c <= Math.min(c2, PL_S.colJour1 + 4); c++) {
              const avant = valeurs[l - 1][c - 1], texte = String(avant === null || avant === undefined ? '' : avant);
              if (!srLireNumero_(plMorceaux_(texte)[0] || '') && texte.indexOf('\n') < 0) continue;   // rien qui ressemble à un numéro : la case n'est pas touchée
              const propre = srCompleterAtelier_(texte, reg.parNumero, types, listes.index);
              if (propre !== plMorceaux_(texte).join('\n')) { sh.getRange(l, c).setNumberFormat('@').setValue(propre); valeurs[l - 1][c - 1] = propre; }
            }
          }
        }
        srgCalculer_(ss, plgAujourdhui_());
        cdgCalculer_(ss, plgAujourdhui_());   // lot 16 C : une série placée avant sa livraison → « ⚠ »
      }
    } catch (err) { console.error('séries :', err && err.message); }
  }
  // 3. Les couleurs de tout le tableau (véhicule du jour, mots à éviter en rouge)
  plgColorer_(sh, valeurs, listes);
  return 'fait';
}
// Lot 16 : une frappe dans l'onglet SÉRIES. Seule la colonne « État » relance le calcul (le reste est à Franck).
function plgSurEditionSeries_(ss, plage) {
  const c1 = plage.getColumn(), c2 = c1 + plage.getNumColumns() - 1;
  if (plage.getRow() + plage.getNumRows() - 1 < 2 || c1 > SR_C.etat || c2 < SR_C.etat) return 'hors de la colonne État';
  srgCalculer_(ss, plgAujourdhui_());
  try { cdgCalculer_(ss, plgAujourdhui_()); } catch (err) { console.error('commandes :', err && err.message); }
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
  return { chantiers: chantiers, vehicules: vehicules, cas: cas, index: plIndex_(chantiers, cas) };
}
// Refaire la liste de saisie (colonne D) d'après les chantiers et les autres cas
function plgRefaireChoix_(ss, listes) {
  const sh = ss.getSheetByName(PL_ONGLETS.listes), choix = plChoix_(listes.index).slice(0, PL_L.max);
  sh.getRange(PL_L.lig1, PL_L.colChoix, PL_L.max, 1).clearContent();
  if (choix.length) sh.getRange(PL_L.lig1, PL_L.colChoix, choix.length, 1).setNumberFormat('@').setValues(choix.map(c => [c]));
}

// ── Écrire une semaine dans son onglet (valeurs, puis présentation). L'onglet est entièrement refait. ──
function plgEcrireSemaine_(ss, sh, s, listes) {
  const grille = plGrilleSemaine_(s), nb = grille.length;
  const ancien = sh.getLastRow();
  if (sh.getMaxRows() < nb + 5) sh.insertRowsAfter(sh.getMaxRows(), nb + 5 - sh.getMaxRows());
  if (ancien > nb) sh.getRange(nb + 1, 1, ancien - nb, PL_S.nbCol).clearContent().clearDataValidations().setBackground(PL_COULEUR_DEFAUT);
  const tout = sh.getRange(1, 1, nb, PL_S.nbCol);
  // Format « texte brut » PARTOUT, sauf la case à cocher « Publier », et AVANT d'écrire : « 901 » reste « 901 », « 1/4 » ne devient
  // pas une date, et surtout la date du lundi (colonne H cachée, ligne 1, « 2026-12-07 ») reste un texte. Sans cela, Google en
  // fait une date, et l'onglet n'est plus lisible (défaut trouvé sur le Sheet TEST le 08/12/2026).
  sh.getRange(PL_S.ligTitre, 1, 1, PL_S.nbCol).setNumberFormat('@');
  if (PL_S.colCase > 1) sh.getRange(PL_S.ligPublier, 1, 1, PL_S.colCase - 1).setNumberFormat('@');
  sh.getRange(PL_S.ligPublier, PL_S.colCase + 1, 1, PL_S.nbCol - PL_S.colCase).setNumberFormat('@');
  sh.getRange(PL_S.ligEntetes, 1, nb - PL_S.ligEntetes + 1, PL_S.nbCol).setNumberFormat('@');
  tout.clearDataValidations().setValues(grille);
  // La case « Publier » (une vraie case à cocher) et l'état
  sh.getRange(PL_S.ligPublier, PL_S.colCase).insertCheckboxes().setValue(s.publier === true);
  // Présentation
  tout.setFontFamily('Arial').setFontSize(10).setVerticalAlignment('middle').setWrap(true).setFontWeight('normal');
  sh.getRange(PL_S.ligTitre, 1, 1, 7).setFontSize(14).setFontWeight('bold');
  sh.getRange(PL_S.ligEntetes, 1, 1, 7).setFontWeight('bold').setBackground(PL_COULEUR_ENTETE).setHorizontalAlignment('center');
  const listeChoix = ss.getSheetByName(PL_ONGLETS.listes).getRange(PL_L.lig1, PL_L.colChoix, PL_L.max, 1);
  const listeVehicules = ss.getSheetByName(PL_ONGLETS.listes).getRange(PL_L.lig1, PL_L.colVehicule, 60, 1);
  // Listes de choix réglées sur « afficher un avertissement » : la saisie libre est TOUJOURS acceptée
  const regleChoix = SpreadsheetApp.newDataValidation().requireValueInRange(listeChoix, true).setAllowInvalid(true).build();
  const regleVehicule = SpreadsheetApp.newDataValidation().requireValueInRange(listeVehicules, true).setAllowInvalid(true).build();
  for (let l = PL_S.lig1; l <= nb; l++) {
    const marque = grille[l - 1][PL_S.colMarque - 1];
    if (marque === PL_M.pose) {
      sh.setRowHeight(l, 46);
      sh.getRange(l, PL_S.colJour1, 1, 5).setDataValidation(regleChoix).setFontSize(11).setFontWeight('bold').setHorizontalAlignment('center');
      sh.getRange(l, PL_S.colVehicule).setDataValidation(regleVehicule);
      sh.getRange(l, PL_S.colNom).setFontWeight('bold');
    } else if (marque === PL_M.vehicule) {
      sh.setRowHeight(l, 20);
      sh.getRange(l, 1, 1, 7).setFontSize(8).setFontStyle('italic');
      sh.getRange(l, PL_S.colJour1, 1, 5).setDataValidation(regleVehicule).setHorizontalAlignment('center');
    } else if (marque === PL_M.atelier) {
      sh.setRowHeight(l, 62);
      sh.getRange(l, PL_S.colNom).setFontWeight('bold');
    } else if (marque === PL_M.titre) {
      sh.setRowHeight(l, 24);
      sh.getRange(l, 1, 1, 7).setFontWeight('bold');
    }
  }
  sh.setColumnWidth(1, 110); sh.setColumnWidth(2, 130);
  for (let c = PL_S.colJour1; c < PL_S.colJour1 + 5; c++) sh.setColumnWidth(c, 190);
  sh.hideColumns(PL_S.colMarque);
  sh.setFrozenRows(PL_S.ligEntetes); sh.setFrozenColumns(2);
  plgColorer_(sh, grille, listes);
  // Lot 16 : « À planifier » et « Séries de la semaine », à droite (colonnes J et suivantes), si le registre existe
  try { srgPoserSemaine_(ss, sh); } catch (err) { console.error('séries, zones de la semaine :', err && err.message); }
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
function plgAujourdhui_() { return Utilities.formatDate(new Date(), 'Europe/Paris', 'yyyy-MM-dd'); }

// ── Créer la semaine suivante ──
function menuSemaineSuivante() {
  return plgCommande_('Créer la semaine suivante', (ss, ui) => {
    const r = plgCreerSuivante_(ss);
    ui.alert('Créer la semaine suivante', r.message, ui.ButtonSet.OK);
    return r;
  });
}
function plgCreerSuivante_(ss) {
  const depuis = plgSemaineActive_(ss), s = plgLireSemaine_(depuis), listes = plgListes_(ss);
  // Lot 16 : une tâche d'atelier qui porte un numéro de série n'est PAS recopiée (elle se replace à la main)
  const reg = srgRegistre_(ss);
  const suivante = plSemaineSuivante_(s, listes.index, reg ? ligne => !!srSerieDe_(ligne, reg.parNumero) : null), nom = plNomOnglet_(suivante.lundi);
  const deja = ss.getSheetByName(nom);
  if (deja) { ss.setActiveSheet(deja); return { ok: false, message: 'La semaine ' + nom + ' existe déjà : je te l’ai ouverte. Rien n’a été modifié.' }; }
  const sh = ss.insertSheet(nom, depuis.getIndex());
  plgEcrireSemaine_(ss, sh, suivante, listes);
  ss.setActiveSheet(sh);
  return { ok: true, nom: nom, message: 'La semaine ' + nom + ' (' + plTitre_(suivante.lundi) + ') est créée, avec les mêmes gars, les mêmes véhicules et les chantiers de chacun. '
    + 'Les absences, congés, école, formation et fériés n’ont pas été recopiés : à ressaisir.'
    + (reg ? ' Les séries d’atelier (H12…) non plus : celles qui continuent se replacent à la main.' : '') };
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
  const vehicule = plgVehiculeHabituel_(ss, nom);
  let faites = 0, premier = null;
  plgOngletsSemaine_(ss).filter(x => x.lundi >= lundi).forEach(x => {
    const r = plAjouterGars_(plgLireSemaine_(x.sh), nom, equipe, vehicule);
    if (!premier) premier = r;
    if (r.ok) { plgEcrireSemaine_(ss, x.sh, r.semaine, listes); faites++; }
  });
  if (!faites) return { ok: false, message: premier ? premier.message : 'Rien à faire.' };
  plgNoterSalarie_(ss, nom, equipe, vehicule);
  return { ok: true, semaines: faites, message: premier.ok ? premier.message + (faites > 1 ? ' Fait aussi dans les ' + (faites - 1) + ' semaine(s) suivante(s).' : '')
    : 'Il y était déjà dans cette semaine ; ajouté dans ' + faites + ' semaine(s) suivante(s).' };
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
  return { ok: true, semaines: faites, avaitDesSaisies: saisies, message: '« ' + plTexte_(nom) + ' » est retiré de ' + faites + ' semaine(s).' };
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
    ui.alert('Vérifier la semaine ' + r.nom, 'La semaine a été remise d’aplomb (saisies complétées, couleurs, ordre alphabétique).\n\n' + texte, ui.ButtonSet.OK);
    return r;
  });
}
function plgVerifier_(ss) {
  const sh = plgSemaineActive_(ss), listes = plgListes_(ss);
  plgRefaireChoix_(ss, listes);
  const r = plVerifier_(plgLireSemaine_(sh), listes.index);
  plgEcrireSemaine_(ss, sh, r.semaine, listes);
  const v = listes.vehicules.map(x => plNorm_(x.nom));
  r.semaine.pose.forEach(g => { if (plTexte_(g.vehicule) && v.indexOf(plNorm_(g.vehicule)) < 0) r.remarques.push(g.nom + ' : le véhicule « ' + g.vehicule + ' » n’est pas dans la liste (pas de couleur).'); });
  return { nom: sh.getName(), remarques: r.remarques };
}

// ── Préparer l'affiche A3 : un onglet d'impression à part, refait à chaque fois ──
function menuAffiche() {
  return plgCommande_('Préparer l’affiche A3', (ss, ui) => {
    const r = plgAffiche_(ss);
    ui.alert('Affiche A3 de la semaine ' + r.nom, 'L’onglet « ' + PL_ONGLETS.affiche + ' » est prêt (texte en ' + r.taille + ' points).\n\n'
      + 'Pour l’imprimer : clique sur le lien « Ouvrir le PDF de l’affiche », en haut à droite de cet onglet, puis imprime en A3.\n'
      + 'Si le lien ne marche pas : Fichier → Imprimer → « Feuille active », papier A3, paysage, « Ajuster à la page ».\n\n'
      + 'À refaire après chaque changement du planning.', ui.ButtonSet.OK);
    return r;
  });
}
function plgAffiche_(ss) {
  const depuis = plgSemaineActive_(ss), listes = plgListes_(ss);
  const a = plAffiche_(plgLireSemaine_(depuis), listes.index);
  let sh = ss.getSheetByName(PL_ONGLETS.affiche);
  if (!sh) sh = ss.insertSheet(PL_ONGLETS.affiche, ss.getSheets().length);
  const ecrit = plEcrireAffiche_(sh, a, listes.vehicules);
  // Le lien est écrit HORS de la zone imprimée (colonne I), avec la semaine préparée et l'heure
  const adresse = plAdresseExport_(ss.getId(), sh.getSheetId(), 'A3');
  sh.getRange(1, 9).setFormula('=HYPERLINK("' + adresse + '&range=A1:G' + ecrit.lignes + '";"Ouvrir le PDF de l’affiche")');
  sh.getRange(2, 9).setValue('Semaine ' + depuis.getName() + ', préparée le ' + Utilities.formatDate(new Date(), 'Europe/Paris', 'dd/MM') + ' à ' + Utilities.formatDate(new Date(), 'Europe/Paris', 'HH:mm'));
  sh.setColumnWidth(9, 260);
  ss.setActiveSheet(sh);
  return { nom: depuis.getName(), taille: ecrit.taille, lignes: ecrit.lignes };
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
    li.getRange(PL_L.lig1, PL_L.colLibelle).setValue('Mettre à jour maintenant');
    li.getRange(PL_L.lig1, PL_L.colEtat).insertCheckboxes();
    li.getRange(PL_L.lig1, PL_L.colNumero, PL_L.max, 4).setNumberFormat('@');
    li.setFrozenRows(1);
    faits.push('✅ Onglet ' + PL_ONGLETS.listes + ' créé (à remplir : véhicules et couleurs ; la liste des chantiers arrivera toute seule de l’appli).');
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
    plgEcrireSemaine_(ss, sh, { lundi: lundi, publier: false, etat: '', pose: [], atelier: [] }, plgListes_(ss));
    ss.setActiveSheet(sh);
    faits.push('✅ Première semaine créée : ' + nom + ' (vide). Ajoute les gars par le menu « Ajouter un gars… ».');
  } else faits.push('• Il y a déjà des semaines : aucune n’a été créée.');
  return faits;
}
// ── Lot 16 : les séries d'atelier ──
function menuInstallerSeries() {
  return plgCommande_('Installer les séries d’atelier', (ss, ui) => {
    const r = srgInstaller_(ss);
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
        + '(onglet ' + SR_ONGLETS.series + ', colonnes « Commande portes » et « Commande vitrage »).\n\nNon : elles restent toutes dans l’onglet ' + CD_ONGLETS.aCommander + '.', ui.ButtonSet.YES_NO) === ui.Button.YES;
      faits.push(oui ? '✅ ' + cdgMarquerSans_(ss, plgAujourdhui_()) + ' case(s) marquée(s) « ' + CD_SANS + ' » dans ' + SR_ONGLETS.series + '.' : '• Les séries en cours sont laissées dans ' + CD_ONGLETS.aCommander + '.');
    }
    ui.alert('Installer les commandes d’atelier', faits.join('\n'), ui.ButtonSet.OK);
    return faits;
  });
}
function menuAfficherCommandes() {
  return plgCommande_('Afficher toutes les commandes', (ss, ui) => {
    const fait = cdgAfficherTout_(ss);
    ui.alert('Afficher toutes les commandes', fait ? 'Toutes les lignes de l’onglet ' + CD_ONGLETS.commandes + ' sont visibles. Les commandes reçues ou annulées depuis plus de ' + CD_MASQUER_JOURS
      + ' jours seront masquées de nouveau au prochain passage de nuit (ou à « Vérifier l’atelier »).' : 'Les commandes d’atelier ne sont pas installées : menu Planning Loué → Installer les commandes d’atelier.', ui.ButtonSet.OK);
    return fait;
  });
}
// Vérifier l'atelier : repose les deux zones des semaines si elles ont été abîmées, refait le calcul des états, masque les
// séries faites depuis 7 jours, et dit ce qui est à regarder. Ne bloque jamais rien. Lot 16 C : fait de même pour les commandes.
function menuVerifierAtelier() {
  return plgCommande_('Vérifier l’atelier', (ss, ui) => {
    const r = plgVerifierAtelier_(ss);
    ui.alert('Vérifier l’atelier', r.message, ui.ButtonSet.OK);
    return r;
  });
}
function plgVerifierAtelier_(ss) {
  if (!ss.getSheetByName(SR_ONGLETS.series)) return { ok: false, remarques: [], message: 'Les séries d’atelier ne sont pas installées : menu Planning Loué → Installer les séries d’atelier.' };
  let posees = 0;
  ss.getSheets().forEach(sh => { if (plLundiDeNom_(sh.getName()) && srgPoserSemaine_(ss, sh)) posees++; });
  const reglages = srgReglages_(ss);
  const r = srgCalculer_(ss, plgAujourdhui_(), { masquer: true });
  const remarques = reglages.problemes.map(p => 'RÉGLAGES ATELIER : ' + p + '.').concat(r.remarques);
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
  return { ok: true, remarques: remarques, ecrites: r.ecrites, posees: posees, commandes: commandes,
    message: 'États recalculés (' + r.ecrites + ' cellule(s) mise(s) à jour), ' + r.masquees + ' série(s) faite(s) depuis plus de ' + SR_MASQUER_JOURS + ' jours masquée(s)'
      + (posees ? ', zones reposées dans ' + posees + ' semaine(s)' : '') + '.\n' + (commandes && commandes.resume ? commandes.resume + '\n' : '') + '\n'
      + (remarques.length ? remarques.slice(0, 25).join('\n') + (remarques.length > 25 ? '\n… et ' + (remarques.length - 25) + ' autre(s).' : '') : 'Rien à signaler.') };
}
function menuAPropos() {
  const ui = SpreadsheetApp.getUi();
  ui.alert('Planning Loué', PL_VERSION + ' — ' + SR_VERSION + ' — ' + CD_VERSION + ' — ' + FR_VERSION + '\n\nCe programme ne touche que ce Sheet. Le PDF des gars et la liste des chantiers sont faits par le programme de publication, '
    + 'dans le compte de Loué.\n\nMode d’emploi : docs/guide-planning.md.', ui.ButtonSet.OK);
}

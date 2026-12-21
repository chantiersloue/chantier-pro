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

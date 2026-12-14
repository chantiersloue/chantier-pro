// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — LE POINT ATELIER (lot 17)
//
// Une courte liste de ce qui DEMANDE UNE ACTION à l'atelier, tirée de ce qui est écrit dans SÉRIES et dans COMMANDES :
//   - les anciennes fiches restées « à valider » (l'étape de validation n'existe plus depuis le planning 1.6 : elles s'annulent dans l'appli) ;
//   - les séries à planifier, avec leurs heures et leurs jours (la prévision de charge) ;
//   - les commandes en retard (semaine de livraison passée, ou délai habituel dépassé sans ARC) ;
//   - les ARC manquants ;
//   - les arrivages de la semaine ;
//   - les séries placées avant l'arrivée de leur matériel.
// Rien n'est inventé : une semaine de livraison ESTIMÉE (terminée par « ? ») est dite « incertaine », une série sans heures
// est dite « heures non prévues ». Ce fichier ne fait que LIRE et composer un texte : il n'écrit rien dans le Sheet et
// n'envoie rien. L'aperçu est dans le menu du planning ; l'envoi du lundi est fait par le programme de publication.
// ═══════════════════════════════════════════════════════════════════════════════
const PT_VERSION = 'Point atelier 1.1';   // 1.1 : la précision de la série (bâtiment, étage, zone) est dite
const PT_PRECISION_MAX = 60;
const PT_MAX = 15;                 // lignes montrées par rubrique, au plus ; le reste est compté (« … et 4 autres »)
const PT_RUBRIQUES = [['fiches', 'ANCIENNES FICHES « À VALIDER » (à annuler dans l’appli, page Séries)'], ['aPlanifier', 'SÉRIES À PLANIFIER'], ['retards', 'COMMANDES EN RETARD'], ['arc', 'ARC MANQUANTS'],
  ['apres', 'LIVRAISONS APRÈS LE BESOIN'],
  ['arrivages', 'ARRIVAGES DE LA SEMAINE'], ['materiel', 'SÉRIES PLACÉES AVANT L’ARRIVÉE DE LEUR MATÉRIEL']];

// ══════════════════════════════════════════════════════════
// LES RÈGLES (aucun appel à Google : elles se testent seules)
// ══════════════════════════════════════════════════════════
// « 2026-S50 » → « S50 »
function ptCourt_(code) { return code ? 'S' + String(code).slice(-2) : ''; }
// La semaine écrite dans « Livraison (ARC) » par le calcul des commandes : « 2026-S50 » ou « 2026-S50 ? » (estimée)
function ptLivraison_(v) {
  const m = /^(\d{4}-S\d{2})(\s*\?)?$/.exec(plTexte_(v));
  return m ? { code: m[1], estimee: !!m[2] } : { code: '', estimee: false };
}
// LE POINT (le seul calcul). series = les lignes de SÉRIES (sans les titres, 24 colonnes) ; commandes = les lignes de COMMANDES
// (sans les titres, 23 colonnes ; [] si les commandes ne sont pas installées) ; aujourdhui = « AAAA-MM-JJ » ;
// options.aCommander = { Portes: [numéros], Vitrage: [numéros] } : les séries dont rien n'est encore commandé (cdCalculer_).
// Rend { semaine, rubriques: { fiches: [textes], aPlanifier, retards, arc, arrivages, materiel }, heures: { total, sans },
//        autres: { 'à envoyer': 2 … } (les autres alertes de COMMANDES, seulement comptées), nb }.
function ptPoint_(series, commandes, aujourdhui, options) {
  const o = options || {}, courante = plNomOnglet_(plLundi_(aujourdhui)), S = SR_ETATS, E = CD_ETATS, A = CD_ALERTES;
  const cel = (r, c) => r[c - 1], t = (r, c) => plTexte_(cel(r, c)), est = (v, mot) => plNorm_(v) === plNorm_(mot);
  const joindre = morceaux => morceaux.filter(Boolean).join(' — ');
  const R = { fiches: [], aPlanifier: [], retards: [], arc: [], apres: [], arrivages: [], materiel: [] }, heures = { total: 0, sans: 0 }, autres = {};
  const semaineValide = c => /^\d{4}-S\d{2}$/.test(c) && !!plLundiDeNom_(c);
  const sans = { portes: {}, vitrage: {} };
  ((o.aCommander && o.aCommander[CD_FAM.portes]) || []).forEach(n => { sans.portes[n] = true; });
  ((o.aCommander && o.aCommander[CD_FAM.vitrage]) || []).forEach(n => { sans.vitrage[n] = true; });

  // ── Les séries ──
  const aPlanifier = [];
  (series || []).forEach(r => {
    if (!r.some(x => plTexte_(x) !== '')) return;
    const etat = cel(r, SR_C.etat), lu = srLireNumero_(cel(r, SR_C.numero)), numero = lu && !lu.reste ? lu.numero : '';
    const souhaitee = t(r, SR_C.semaine), codeSouhaitee = semaineValide(souhaitee) ? souhaitee : '';
    if (est(etat, S.aValider)) {
      R.fiches.push(joindre([t(r, SR_C.chantier) || '(chantier non écrit)', t(r, SR_C.type), codeSouhaitee ? 'souhaitée ' + ptCourt_(codeSouhaitee) : '',
        t(r, SR_C.demandee) ? 'demandée par ' + t(r, SR_C.demandee).slice(0, 30) : '']));
      return;
    }
    if (!numero) return;
    // (planning 1.9) la précision de la fiche (bâtiment, étage, zone) : ce qui distingue deux séries du même chantier
    const precision = t(r, SR_P.precision).slice(0, PT_PRECISION_MAX);
    if (est(etat, S.aPlanifier)) {
      const h = pvNombre_(cel(r, SR_P.heures)), j = pvNombre_(cel(r, SR_P.jours)), brut = t(r, SR_P.heures);
      let prevu;
      if (h !== null && h > 0) { prevu = pvFr_(h) + ' h' + (j !== null && j > 0 ? ' (' + pvFr_(j) + ' j)' : ''); heures.total = pvDixieme_(heures.total + h); }
      else { prevu = brut.charAt(0) === '?' ? 'heures non calculées (' + brut.replace(/^\?\s*/, '').slice(0, 70) + ')' : 'heures non prévues'; heures.sans++; }
      const quand = codeSouhaitee ? 'souhaitée ' + ptCourt_(codeSouhaitee) + (codeSouhaitee < courante ? ' (dépassée)' : '') : 'sans semaine souhaitée';
      aPlanifier.push({ cle: (codeSouhaitee || '9999-S99') + ' ' + numero, texte: joindre([numero, t(r, SR_C.chantier), t(r, SR_C.type), precision, quand]) + ' : ' + prevu });
      return;
    }
    if (est(etat, S.planifiee) || est(etat, S.enCours)) {
      const codes = srCodes_(cel(r, SR_C.semaines)), avenir = codes.filter(c => c >= courante);
      const placee = avenir.length ? avenir[0] : (codes.length ? codes[codes.length - 1] : '');
      const soucis = [];
      [['portes', SR_X.suiviPortes], ['vitrage', SR_X.suiviVitrage]].forEach(f => {      // planning 1.9 : le rappel est dans les colonnes de suivi
        const ecrit = t(r, f[1]);
        if (ecrit.charAt(0) === CD_ALERTE) soucis.push(f[0] + ' : ' + ecrit.slice(1).trim());
        else if (!ecrit && sans[f[0]][numero]) soucis.push(f[0] + ' : rien de commandé');
      });
      if (soucis.length) R.materiel.push(joindre([numero, t(r, SR_C.chantier), precision, est(etat, S.enCours) ? 'en cours' : (placee ? 'placée ' + ptCourt_(placee) : 'placée')]) + ' — ' + soucis.join(' ; '));
    }
  });
  aPlanifier.sort((a, b) => (a.cle < b.cle ? -1 : a.cle > b.cle ? 1 : 0)).forEach(x => R.aPlanifier.push(x.texte));

  // ── Les commandes ──
  (commandes || []).forEach((r, i) => {
    const etat = t(r, CD_C.etat), alerte = t(r, CD_C.alerte);
    if (!etat || etat === E.annulee || etat === E.recue) return;
    const nom = joindre([t(r, CD_C.fournisseur).slice(0, 30), t(r, CD_C.chantier).slice(0, 40), t(r, CD_C.resume).slice(0, 40)]) + ' (ligne ' + (i + 2) + ')';
    const liv = ptLivraison_(cel(r, CD_C.livraison));
    if (alerte === A.retard) R.retards.push(nom + ' : attendue ' + (ptCourt_(liv.code) || '(semaine illisible)') + ', pas reçue');
    else if (alerte === A.habituelDepasse) R.retards.push(nom + ' : estimée ' + (ptCourt_(liv.code) || '?') + ' d’après le délai habituel, toujours sans ARC — incertain');
    else if (alerte === A.arcManquant) { const le = srIso_(cel(r, CD_C.commandeeLe)); R.arc.push(nom + (le ? ' : commandée le ' + plJjmm_(le) : '') + ', pas d’ARC'); }
    // (planning 1.13) une livraison annoncée (ou estimée) après la semaine du besoin : listée, comme les retards
    else if (alerte === A.apresBesoin || alerte === A.estimeeApres) {
      const besoin = ptLivraison_(cel(r, CD_C.besoin));
      R.apres.push(nom + ' : livraison ' + (ptCourt_(liv.code) || '?') + (alerte === A.estimeeApres ? ' (estimée, pas d’ARC)' : '') + ', besoin ' + (ptCourt_(besoin.code) || '?'));
    }
    else if (alerte) autres[alerte] = (autres[alerte] || 0) + 1;
    if (etat !== E.aCommander && liv.code === courante) {
      R.arrivages.push(nom + (etat === E.partielle ? ' : reliquat attendu' : '') + (liv.estimee ? ' — incertain : semaine estimée, pas d’ARC' : ''));
    }
  });
  let nb = 0;
  Object.keys(R).forEach(k => { nb += R[k].length; });
  return { semaine: courante, rubriques: R, heures: heures, autres: autres, nb: nb };
}
// Le texte du point. point = ptPoint_ ; options = { aujourdhui, lien (adresse du Sheet), max (lignes par rubrique), notes: [textes] }.
// Rend { objet, corps }. Une rubrique vide n'est pas écrite ; s'il n'y a rien du tout, une seule phrase le dit.
function ptTexte_(point, options) {
  const o = options || {}, max = o.max > 0 ? o.max : PT_MAX, lundi = plLundiDeNom_(point.semaine), lignes = [];
  const semaine = 'semaine ' + Number(point.semaine.slice(-2));
  lignes.push('Point atelier — ' + semaine + (lundi ? ' (lundi ' + plJjmm_(lundi) + ')' : ''));
  lignes.push('');
  let rubriques = 0;
  PT_RUBRIQUES.forEach(x => {
    const l = point.rubriques[x[0]] || [];
    if (!l.length) return;
    rubriques++;
    let titre = x[1] + ' (' + l.length + ')';
    if (x[0] === 'aPlanifier') {
      const h = point.heures || { total: 0, sans: 0 };
      titre += ' — ' + (h.total > 0 ? pvFr_(h.total) + ' h prévues' : 'aucune heure prévue') + (h.sans ? ', ' + h.sans + ' série(s) sans heures' : '');
    }
    lignes.push(titre);
    l.slice(0, max).forEach(texte => lignes.push('- ' + texte));
    if (l.length > max) lignes.push('… et ' + (l.length - max) + ' autre(s) : voir le Sheet');
    lignes.push('');
  });
  if (!rubriques) { lignes.push('Rien à signaler : aucune série à planifier, aucune commande en retard, aucun ARC manquant, aucun arrivage annoncé cette semaine.'); lignes.push(''); }
  const autres = Object.keys(point.autres || {}).sort().map(a => a + ' (' + point.autres[a] + ')');
  if (autres.length) { lignes.push('Autres alertes dans l’onglet COMMANDES : ' + autres.join(', ') + '.'); lignes.push(''); }
  (o.notes || []).filter(Boolean).forEach(n => lignes.push(n));
  if (o.lien) lignes.push('Le planning : ' + o.lien);
  const objet = 'Point atelier ' + ptCourt_(point.semaine) + ' : ' + (point.nb ? point.nb + ' ligne(s) à voir' : 'rien à signaler');
  return { objet: objet, corps: lignes.join('\n') };
}

// ══════════════════════════════════════════════════════════
// LA LECTURE DU SHEET (ss = le classeur « Planning Loué ») — rien n'est écrit
// ══════════════════════════════════════════════════════════
// Rend le point (ptPoint_) avec, en plus, notes: [textes] (ce qui rend le point incertain) ; null si les séries ne sont pas installées.
function ptgPoint_(ss, aujourdhui) {
  const reg = srgRegistre_(ss);
  if (!reg) return null;
  const notes = [], sh = cdgOnglet_(ss);
  let commandes = [], aCommander = null;
  if (!sh) notes.push('Les commandes d’atelier ne sont pas installées dans ce Sheet : seules les séries sont lues.');
  else {
    commandes = cdgLire_(sh);
    // ce qu'il reste à commander : le même calcul que le suivi des commandes, rejoué en mémoire (rien n'est écrit)
    try { aCommander = cdCalculer_(commandes, reg.lignes, cdgRegles_(ss), aujourdhui, cdgListes_(ss)).aCommander; }
    catch (err) { console.error('point atelier, à commander :', err && err.message); notes.push('La liste « à commander » n’a pas pu être relue : les séries sans commande ne sont pas signalées cette fois.'); }
    // le suivi des commandes note l'heure de son dernier calcul : s'il ne date pas d'aujourd'hui, les alertes peuvent être en retard
    try {
      const calcul = plTexte_(sh.getRange(1, CD_C.calcul).getValue());
      if (calcul.indexOf(cdJjmmaaaa_(aujourdhui)) !== 0) notes.push('Attention : le dernier calcul des commandes date du ' + (calcul || '(jamais)') + '. Les alertes ci-dessus peuvent être en retard : ouvre le Sheet pour les recalculer.');
    } catch (err) { console.error('point atelier, heure du calcul :', err && err.message); }
  }
  const p = ptPoint_(reg.lignes, commandes, aujourdhui, { aCommander: aCommander });
  p.notes = notes;
  return p;
}

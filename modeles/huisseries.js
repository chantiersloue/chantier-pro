// ═══════════════════════════════════════════════════════════════
// MODÈLE UNIQUE du PDF « Réception support — relevé des huisseries banche » (lot 15)
// ET RÈGLES DE L'AVIS (conforme / non conforme), écrites une seule fois.
// Utilisé tel quel par la page (avis en direct, aperçu, impression) ET par le serveur (PDF, mail, Sheet) :
// apps-script/Modeles.gs est une COPIE générée par « node outils/construire.js » — ne jamais la modifier à la main.
// Règles : tableaux et styles en ligne seulement (le convertisseur PDF de Google ne connaît ni flex ni grid),
// pas de backticks imbriqués, tout texte saisi passe par esc().
// Toutes les cotes sont des millimètres entiers.
// ═══════════════════════════════════════════════════════════════
var HB_MAX_HUISSERIES = 25;   // huisseries par relevé
var HB_MAX_REMARQUES = 10;    // remarques libres par relevé
var HB_MAX_PORTES = 6;        // types de porte par relevé
var HB_MAX_PHOTOS = 3;        // photos par huisserie et par remarque
var HB_PHOTO_L_MM = 56;       // boîte d'une photo dans le PDF
var HB_PHOTO_H_MM = 62;

// Une cote saisie → millimètres entiers, ou null. « 934 », « 934,4 » → 934 ; une cote tapée en mètres comme l'affiche
// le télémètre (« 0,934 », « 2.045 ») → 934, 2045.
function hb_nombre(v) {
  if (typeof v !== 'string' && typeof v !== 'number') return null;
  var s = String(v).replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  var n = Number(s);
  if (s.indexOf('.') > -1 && n < 20) n = n * 1000;
  n = Math.round(n);
  return n > 0 && n <= 99999 ? n : null;
}
// Un faux aplomb en mm (une décimale au plus), ou null
function hb_ecartMm(v) {
  if (typeof v !== 'string' && typeof v !== 'number') return null;
  var s = String(v).replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  var n = Math.round(Number(s) * 10) / 10;
  return n >= 0 && n <= 500 ? n : null;
}
// Un texte saisi : seuls une chaîne ou un nombre sont lus (un objet envoyé à la place d'un texte donne un texte vide)
function hb_texte(v, max) {
  return (typeof v === 'string' ? v : typeof v === 'number' && isFinite(v) ? String(v) : '').slice(0, max);
}
function hb_objets(v, max) {
  return (Array.isArray(v) ? v : []).filter(function (x) { return x && typeof x === 'object'; }).slice(0, max);
}

// Données d'un relevé, bornées et mises en forme : ni la page ni le serveur ne lisent autre chose
// apercu (page seulement) : une photo peut être donnée par son adresse « blob: » au lieu de son contenu
function hb_normaliser(d, apercu) {
  d = d || {};
  var photos = function (l) {
    return hb_objets(l, 50).filter(function (p) {
      return (typeof p.data === 'string' && p.data) || (apercu && typeof p.url === 'string' && p.url.indexOf('blob:') === 0);
    }).slice(0, HB_MAX_PHOTOS);
  };
  var portes = hb_objets(d.portes, HB_MAX_PORTES).map(function (p, i) {
    return { id: hb_texte(p.id, 20) || 'p' + (i + 1), nom: hb_texte(p.nom, 60).trim(),
      theo: hb_nombre(p.theo), min: hb_nombre(p.min), max: hb_nombre(p.max),
      hTheo: hb_nombre(p.hTheo), hMin: hb_nombre(p.hMin), hMax: hb_nombre(p.hMax) };
  });
  var huisseries = hb_objets(d.huisseries, HB_MAX_HUISSERIES).map(function (h) {
    // largeur, hauteurAvis (saisie rapide) : ce que celui qui mesure a jugé sur place, sans forcément taper de cote
    return { repere: hb_texte(h.repere, 60).trim(), porte: hb_texte(h.porte, 20),
      largeur: h.largeur === 'ok' || h.largeur === 'nok' ? h.largeur : '',
      hauteurAvis: h.hauteurAvis === 'ok' || h.hauteurAvis === 'nok' ? h.hauteurAvis : '',
      haut: hb_nombre(h.haut), milieu: hb_nombre(h.milieu), pied: hb_nombre(h.pied), hauteur: hb_nombre(h.hauteur),
      aplomb: h.aplomb === 'ok' || h.aplomb === 'nok' ? h.aplomb : '',
      aplombMm: hb_ecartMm(h.aplombMm), aplombNote: hb_texte(h.aplombNote, 200).trim(),
      force: h.force === 'ok' || h.force === 'nok' ? h.force : '', note: hb_texte(h.note, 500).trim(),
      photos: photos(h.photos) };
  });
  var remarques = hb_objets(d.remarques, HB_MAX_REMARQUES).map(function (r) {
    return { lieu: hb_texte(r.lieu, 100).trim(), texte: hb_texte(r.texte, 1500).trim(), reserve: r.reserve !== false, photos: photos(r.photos) };
  }).filter(function (r) { return r.lieu || r.texte || r.photos.length; });
  return { portes: portes, huisseries: huisseries, remarques: remarques };
}

// Le type de porte d'une huisserie (le premier si le sien n'existe plus ; un type vide s'il n'y en a aucun)
function hb_porte(portes, id) {
  for (var i = 0; i < portes.length; i++) if (portes[i].id === id) return portes[i];
  return portes[0] || { id: '', nom: '', theo: null, min: null, max: null, hTheo: null, hMin: null, hMax: null };
}
function hb_liste(a) {
  return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1];
}
function hb_fr(n) { return String(n).replace('.', ','); }
function hb_signe(n) { return (n > 0 ? '+' : '') + n; }

// L'avis d'une huisserie (h et p déjà passés par hb_normaliser) :
// { etat: 'ok' | 'nok' | '', auto (l'état calculé), corrige (l'état a été forcé à l'inverse du calcul),
//   motifs: [textes], ecarts: [haut, milieu, pied] par rapport à la cote théorique (null si inconnue),
//   ecartH, hors: { haut, milieu, pied, hauteur } }
function hb_evaluer(h, p) {
  var est = function (x) { return typeof x === 'number'; };
  var motifs = [], ecarts = [], hors = { haut: false, milieu: false, pied: false, hauteur: false };
  var trop = [], pasAssez = [], donnees = [];
  [['haut', 'en haut'], ['milieu', 'au milieu'], ['pied', 'en pied']].forEach(function (c) {
    var v = h[c[0]];
    ecarts.push(est(v) && est(p.theo) ? v - p.theo : null);
    if (!est(v)) return;
    donnees.push([c[0], c[1] + ' (' + v + ')']);
    if (est(p.max) && v > p.max) { hors[c[0]] = true; trop.push(c[1] + ' (' + v + ')'); }
    else if (est(p.min) && v < p.min) { hors[c[0]] = true; pasAssez.push(c[1] + ' (' + v + ')'); }
  });
  if (trop.length) motifs.push('trop de jeu ' + hb_liste(trop));
  if (pasAssez.length) motifs.push('pas assez de jeu ' + hb_liste(pasAssez));
  // Saisie rapide : largeur jugée « non conforme » sur place. Si une cote hors plage le dit déjà, rien à ajouter ;
  // sinon (pas de plage saisie, ou cote dans la plage) l'avis de celui qui a mesuré l'emporte, avec la cote donnée
  if (h.largeur === 'nok' && !trop.length && !pasAssez.length) {
    donnees.forEach(function (x) { hors[x[0]] = true; });
    motifs.push('largeur non conforme ' + (donnees.length ? hb_liste(donnees.map(function (x) { return x[1]; })) : '(cote non précisée)'));
  }
  if (est(h.hauteur)) {
    if (est(p.hMax) && h.hauteur > p.hMax) { hors.hauteur = true; motifs.push('traverse trop haute (' + h.hauteur + ')'); }
    else if (est(p.hMin) && h.hauteur < p.hMin) { hors.hauteur = true; motifs.push('traverse trop basse (' + h.hauteur + ')'); }
  }
  if (h.hauteurAvis === 'nok' && !hors.hauteur) {
    if (est(h.hauteur)) hors.hauteur = true;
    motifs.push('hauteur non conforme (' + (est(h.hauteur) ? h.hauteur : 'cote non précisée') + ')');
  }
  if (h.aplomb === 'nok') {
    motifs.push('faux aplomb' + (est(h.aplombMm) && h.aplombMm > 0 ? ' de ' + hb_fr(h.aplombMm) + ' mm' : '') + (h.aplombNote ? ' (' + h.aplombNote + ')' : ''));
  }
  // « Conforme » ne se dit JAMAIS par défaut. Pour le dire, il faut la LARGEUR : soit jugée « conforme » sur place
  // (saisie rapide, sans cote), soit les TROIS largeurs relevées avec une plage admise complète (le mini ET le maxi).
  // Et, si une plage de hauteur est saisie pour ce type de porte, la HAUTEUR : jugée « conforme » sur place, ou relevée
  // (avec son mini ET son maxi). L'aplomb n'est pas exigé (règle confirmée par Franck le 04/12/2026) : « Bon » ne suffit
  // jamais à lui seul, « Pas bon » rend non conforme. Une cote hors plage ou un « non conforme » jugé sur place rend
  // non conforme même si le reste manque. Sinon : « non évaluée », avec ce qui manque.
  var nbLargeurs = (est(h.haut) ? 1 : 0) + (est(h.milieu) ? 1 : 0) + (est(h.pied) ? 1 : 0);
  var plageH = est(p.hMin) || est(p.hMax);
  var manque = h.largeur === 'ok' ? ''
    : !nbLargeurs ? 'largeur non contrôlée'
    : nbLargeurs < 3 ? 'cotes de largeur incomplètes'
    : !est(p.min) && !est(p.max) ? 'aucune plage admise saisie pour ce type de porte'
    : !(est(p.min) && est(p.max)) ? 'plage admise incomplète : il faut le mini et le maxi'
    : '';
  if (!manque && plageH && h.hauteurAvis !== 'ok') {
    manque = !est(h.hauteur) ? 'hauteur non contrôlée'
      : !(est(p.hMin) && est(p.hMax)) ? 'plage de hauteur incomplète : il faut le mini et le maxi' : '';
  }
  var auto = motifs.length ? 'nok' : manque ? '' : 'ok';
  var etat = h.force || auto;
  return { etat: etat, auto: auto, corrige: !!h.force && h.force !== auto, motifs: motifs, ecarts: ecarts,
    manque: etat ? '' : manque, ecartH: est(h.hauteur) && est(p.hTheo) ? h.hauteur - p.hTheo : null, hors: hors };
}
// L'avis en une phrase (tableau du PDF, carte de la page)
function hb_avis(h, e) {
  var t = e.etat === 'ok' ? 'Conforme' : e.etat === 'nok' ? 'Non conforme' : 'Non évaluée' + (e.manque ? ' (' + e.manque + ')' : '');
  if (e.etat === 'nok' && e.motifs.length) t += ' : ' + e.motifs.join(' ; ');
  if (e.etat === 'ok' && e.motifs.length) t += ' malgré : ' + e.motifs.join(' ; ');
  if (e.corrige) t += ' (avis corrigé à la main)';
  if (h.note) t += ' — ' + h.note;
  return t;
}
// Le nom d'une huisserie : son repère (ou son rang) et son type de porte
function hb_nom(h, i, p) {
  return (h.repere || 'Huisserie ' + (i + 1)) + (p.nom ? ' — ' + p.nom : '');
}
function hb_cotes(h) {
  var c = function (v) { return typeof v === 'number' ? String(v) : '—'; };
  return typeof h.haut === 'number' || typeof h.milieu === 'number' || typeof h.pied === 'number' ? c(h.haut) + ' / ' + c(h.milieu) + ' / ' + c(h.pied) : '';
}
// La reprise à demander pour une huisserie non conforme (texte prêt à recopier dans le formulaire du gros œuvre)
function hb_reprise(h, p, e) {
  var est = function (x) { return typeof x === 'number'; };
  var t = [];
  var cotes = hb_cotes(h);
  // Les trois cotes : « 934 / 940 / 936 mm (haut / milieu / pied) » ; une ou deux seulement : « 940 mm au milieu »
  var donnees = [['haut', 'en haut'], ['milieu', 'au milieu'], ['pied', 'en pied']].filter(function (c) { return est(h[c[0]]); });
  if (cotes) {
    t.push('Fond de feuillure ' + (donnees.length === 3 ? cotes + ' mm (haut / milieu / pied)'
      : hb_liste(donnees.map(function (c) { return h[c[0]] + ' mm ' + c[1]; })))
      + (est(p.min) && est(p.max) ? ', admis de ' + p.min + ' à ' + p.max + ' mm' : est(p.max) ? ', admis jusqu’à ' + p.max + ' mm' : est(p.min) ? ', admis à partir de ' + p.min + ' mm' : ''));
  }
  if (est(h.hauteur) && e.hors.hauteur) {
    t.push('Hauteur sous traverse ' + h.hauteur + ' mm au-dessus du trait de niveau'
      + (est(p.hMin) && est(p.hMax) ? ', admis de ' + p.hMin + ' à ' + p.hMax + ' mm' : ''));
  }
  var texte = t.join('. ');
  if (e.motifs.length) texte += (texte ? ' : ' : '') + e.motifs.join(' ; ');
  if (h.note) texte += (texte ? '. ' : '') + h.note;
  return texte || 'Non conforme';
}

// Le bilan d'un relevé : { n (données normalisées), lignes: [{ h, p, e, nom }], ok, nok, non, reserves,
//   verdict: 'avec' | 'sans' | 'incomplet' | 'remarques' (aucune huisserie, des remarques sans réserve) | 'vide',
//   reprises: [{ ou, quoi }] }
function hb_bilan(d, apercu) {
  var n = hb_normaliser(d, apercu);
  var lignes = n.huisseries.map(function (h, i) {
    var p = hb_porte(n.portes, h.porte);
    return { h: h, p: p, e: hb_evaluer(h, p), nom: hb_nom(h, i, p) };
  });
  var compte = function (s) { return lignes.filter(function (l) { return l.e.etat === s; }).length; };
  var reserves = n.remarques.filter(function (r) { return r.reserve; });
  var reprises = lignes.filter(function (l) { return l.e.etat === 'nok'; }).map(function (l) { return { ou: l.nom, quoi: hb_reprise(l.h, l.p, l.e) }; })
    .concat(reserves.map(function (r) { return { ou: r.lieu || 'Général', quoi: r.texte || 'Voir photos' }; }));
  var nok = compte('nok'), non = compte('');
  return { n: n, lignes: lignes, ok: compte('ok'), nok: nok, non: non, reserves: reserves.length, reprises: reprises,
    verdict: nok || reserves.length ? 'avec' : !lignes.length ? (n.remarques.length ? 'remarques' : 'vide') : non ? 'incomplet' : 'sans' };
}
function hb_verdict(b) {
  return b.verdict === 'avec' ? 'SUPPORTS RÉCEPTIONNÉS AVEC RÉSERVES' : b.verdict === 'sans' ? 'SUPPORTS RÉCEPTIONNÉS SANS RÉSERVE'
    : b.verdict === 'incomplet' ? 'RELEVÉ INCOMPLET : PAS DE RÉSERVE SUR CE QUI A ÉTÉ RELEVÉ'
    : b.verdict === 'remarques' ? 'AUCUNE HUISSERIE RELEVÉE : REMARQUES SEULEMENT' : 'AUCUN RELEVÉ';
}
function hb_compte(b) {
  return b.lignes.length + ' huisserie(s) : ' + b.ok + ' conforme(s) · ' + b.nok + ' non conforme(s)'
    + (b.non ? ' · ' + b.non + ' non évaluée(s)' : '') + (b.reserves ? ' · ' + b.reserves + ' autre(s) réserve(s)' : '');
}
// Les plages d'un type de porte, en une phrase (PDF)
function hb_plages(p) {
  var est = function (x) { return typeof x === 'number'; };
  var t = [];
  if (est(p.theo) || est(p.min) || est(p.max)) {
    t.push('fond de feuillure' + (est(p.theo) ? ' théorique ' + p.theo + ' mm' : '')
      + (est(p.min) && est(p.max) ? ', admis de ' + p.min + ' à ' + p.max + ' mm' : est(p.max) ? ', admis jusqu’à ' + p.max + ' mm' : est(p.min) ? ', admis à partir de ' + p.min + ' mm' : ''));
  }
  if (est(p.hTheo) || est(p.hMin) || est(p.hMax)) {
    t.push('hauteur sous traverse' + (est(p.hTheo) ? ' théorique ' + p.hTheo + ' mm' : '')
      + (est(p.hMin) && est(p.hMax) ? ', admis de ' + p.hMin + ' à ' + p.hMax + ' mm' : est(p.hMax) ? ', admis jusqu’à ' + p.hMax + ' mm' : est(p.hMin) ? ', admis à partir de ' + p.hMin + ' mm' : ''));
  }
  return t.join(' ; ');
}

// d : données de la fiche (textes bruts ; images déjà contrôlées) ; esc : fonction d'échappement ;
// o (facultatif) : { apercu: true } → aperçu de la page (photos par leur adresse « blob: », sans les recopier en mémoire) ;
//                  { sansPhotos: N } → le serveur n'a pas pu fabriquer le PDF avec ses N photos : il le dit à leur place
function modele_huisseries(d, esc, o) {
  d = d || {}; o = o || {};
  // En-tête : seuls une chaîne ou un nombre sont lus (jamais un objet envoyé à la place d'un texte)
  var T = { chantier: hb_texte(d.chantier, 200).trim(), precision: hb_texte(d.precision, 80).trim(), signataire: hb_texte(d.signataire, 100).trim(),
    date: hb_texte(d.date, 20).trim(), observations: hb_texte(d.observations, 5000).trim(), signature: typeof d.signature === 'string' ? d.signature : '' };
  var b = hb_bilan(d, !!o.apercu), n = b.n;
  var est = function (x) { return typeof x === 'number'; };
  var ROUGE = '#B32E2E', VERT = '#196B3B', GRIS = '#6A6460';
  var CASE = 'padding:4px 5px;border:1px solid #D8D4CE;';
  var ETIQ = 'padding:6px 8px;border:1px solid #D8D4CE;background:#FAFAF8;font-size:9px;color:#6A6460;font-weight:700;text-transform:uppercase;width:28%';
  var TEXTE = 'white-space:pre-wrap;word-break:break-word;overflow-wrap:break-word;';
  var TH = 'padding:5px;background:#1A2B4A;color:white;font-size:8px;text-align:center;';
  var avecPorte = n.portes.length > 1;
  var avecEcarts = b.lignes.some(function (l) { return l.e.ecarts.some(est); });
  var aCotes = function (h) { return est(h.haut) || est(h.milieu) || est(h.pied); };
  var avecCotes = b.lignes.some(function (l) { return aCotes(l.h); });
  var avecHauteur = b.lignes.some(function (l) { return est(l.h.hauteur) || l.h.hauteurAvis; });
  var avecAplomb = b.lignes.some(function (l) { return l.h.aplomb; });

  var cote = function (v, hors) {
    return '<td style="' + CASE + 'font-size:10px;text-align:center' + (hors ? ';color:' + ROUGE + ';font-weight:700' : '') + '">' + (est(v) ? v : '—') + '</td>';
  };
  // Un avis donné sur place, sans cote (saisie rapide) : jamais de cote inventée, le mot seulement
  var juge = function (avis, colonnes) {
    return '<td' + (colonnes > 1 ? ' colspan="' + colonnes + '"' : '') + ' style="' + CASE + 'font-size:9px;text-align:center'
      + (avis === 'ok' ? ';color:' + VERT + ';font-weight:700' : avis === 'nok' ? ';color:' + ROUGE + ';font-weight:700' : '') + '">'
      + (avis === 'ok' ? 'Conforme' : avis === 'nok' ? 'Non conforme' : '—') + '</td>';
  };
  var lignes = b.lignes.map(function (l, i) {
    var h = l.h, e = l.e;
    var couleur = e.etat === 'ok' ? VERT : e.etat === 'nok' ? ROUGE : '#888888';
    return '<tr style="background:' + (i % 2 === 0 ? 'white' : '#FAFAF8') + '">'
      + '<td style="' + CASE + 'font-size:9px;text-align:center;color:' + GRIS + '">' + (i + 1) + '</td>'
      + '<td style="' + CASE + 'font-size:10px;font-weight:700;' + TEXTE + '">' + esc(h.repere || '—') + '</td>'
      + (avecPorte ? '<td style="' + CASE + 'font-size:9px;' + TEXTE + '">' + esc(l.p.nom || '—') + '</td>' : '')
      + (aCotes(h) ? cote(h.haut, e.hors.haut) + cote(h.milieu, e.hors.milieu) + cote(h.pied, e.hors.pied) : juge(h.largeur, avecCotes ? 3 : 1))
      + (avecEcarts ? '<td style="' + CASE + 'font-size:9px;text-align:center;color:' + GRIS + '">'
        + (e.ecarts.some(est) ? e.ecarts.map(function (x) { return est(x) ? hb_signe(x) : '—'; }).join(' &nbsp;') : '—') + '</td>' : '')
      + (!avecHauteur ? '' : !est(h.hauteur) ? juge(h.hauteurAvis, 1)
        : '<td style="' + CASE + 'font-size:10px;text-align:center' + (e.hors.hauteur ? ';color:' + ROUGE + ';font-weight:700' : '') + '">'
        + h.hauteur + (est(e.ecartH) ? ' <span style="font-size:8px;font-weight:400;color:' + GRIS + '">(' + hb_signe(e.ecartH) + ')</span>' : '') + '</td>')
      + (avecAplomb ? '<td style="' + CASE + 'font-size:9px;text-align:center' + (h.aplomb === 'nok' ? ';color:' + ROUGE + ';font-weight:700' : '') + '">'
        + (h.aplomb === 'ok' ? 'Bon' : h.aplomb === 'nok' ? 'Pas bon' + (est(h.aplombMm) && h.aplombMm > 0 ? '<br>' + esc(hb_fr(h.aplombMm)) + ' mm' : '') : '—') + '</td>' : '')
      + '<td style="' + CASE + 'font-size:9px;font-weight:700;color:' + couleur + ';' + TEXTE + '">' + esc(hb_avis(h, e)) + '</td></tr>';
  }).join('');

  var types = n.portes.map(function (p) {
    var plages = hb_plages(p);
    return p.nom || plages ? '<div style="margin-bottom:2px"><strong>' + esc(p.nom || 'Porte') + '</strong>' + (plages ? ' : ' + esc(plages) + '.' : '') + '</div>' : '';
  }).join('');

  var reprises = b.reprises.map(function (r, i) {
    return '<tr style="background:' + (i % 2 === 0 ? 'white' : '#FAFAF8') + '">'
      + '<td style="' + CASE + 'font-size:10px;font-weight:700;width:28%;' + TEXTE + '">' + esc(r.ou) + '</td>'
      + '<td style="' + CASE + 'font-size:10px;' + TEXTE + '">' + esc(r.quoi) + '</td></tr>';
  }).join('');
  var simples = n.remarques.filter(function (r) { return !r.reserve && (r.lieu || r.texte); }).map(function (r) {
    return '<tr><td style="' + CASE + 'font-size:10px;font-weight:700;width:28%;' + TEXTE + '">' + esc(r.lieu || 'Général') + '</td>'
      + '<td style="' + CASE + 'font-size:10px;' + TEXTE + '">' + esc(r.texte) + '</td></tr>';
  }).join('');

  // Photos : un bloc insécable par huisserie ou par remarque, jusqu'à 3 photos côte à côte
  var image = function (p) {
    var t = mep_ajuster(p, HB_PHOTO_L_MM, HB_PHOTO_H_MM);
    var style = t ? 'width:' + t.l + 'mm;max-width:100%;height:auto' : 'max-width:100%;max-height:' + HB_PHOTO_H_MM + 'mm;width:auto;height:auto';
    var m = p.mimeType || p.mime, mime = typeof m === 'string' && /^image\/(jpeg|png|webp|gif)$/.test(m) ? m : 'image/jpeg';
    var src = typeof p.data === 'string' && p.data ? 'data:' + mime + ';base64,' + p.data : esc(p.url);
    return '<img src="' + src + '" style="' + style + ';display:block;margin:0 auto;border:1px solid #ddd">';
  };
  var bloc = function (titre, photos) {
    if (!photos.length) return '';
    var cellules = '';
    for (var i = 0; i < HB_MAX_PHOTOS; i++) {
      cellules += '<td style="width:33.33%;vertical-align:top;text-align:center;padding:1mm">' + (photos[i] ? image(photos[i]) : '') + '</td>';
    }
    return '<table data-hb="photos" style="width:100%;border-collapse:collapse;page-break-inside:avoid;margin-top:4mm">'
      + '<tr><td colspan="3" style="font-size:10px;font-weight:700;color:#1A2B4A;border-bottom:1px solid #D8D4CE;padding:0 0 2px 0">' + titre + '</td></tr>'
      + '<tr>' + cellules + '</tr></table>';
  };
  var photosHtml = '';
  if (o.sansPhotos) {
    photosHtml = '<div data-hb="sans-photos" style="margin-top:8mm;padding:7px 10px;background:#FFF6E0;border:1px solid #C98A00;border-radius:4px;font-size:10px">'
      + '<strong>Photos non jointes.</strong> Les ' + Number(o.sansPhotos) + ' photo(s) de ce relevé n’ont pas pu être mises dans ce document (trop lourd à fabriquer). '
      + 'Elles sont gardées à part dans le Drive de Loué Menuiserie : demandez-les au conducteur de travaux.</div>';
  } else {
    var photosHuisseries = b.lignes.map(function (l) {
      var cotes = hb_cotes(l.h);
      var titre = esc(l.nom) + (cotes ? ' : ' + cotes + ' mm' : '')
        + (est(l.h.hauteur) ? ' · hauteur ' + l.h.hauteur : '') + (l.h.aplomb === 'nok' ? ' · faux aplomb' : '');
      return bloc(titre, l.h.photos);
    }).join('');
    var photosRemarques = n.remarques.map(function (r) {
      var court = r.texte.length > 90 ? r.texte.slice(0, 90) + '…' : r.texte;
      return bloc(esc(r.lieu || 'Remarque') + (court ? ' : ' + esc(court) : ''), r.photos);
    }).join('');
    if (photosHuisseries || photosRemarques) {
      photosHtml = '<div style="font-weight:800;font-size:12px;color:#0D7A6B;border-bottom:2px solid #0D7A6B;padding-bottom:3px;margin-top:8mm">Photos justificatives</div>'
        + photosHuisseries + photosRemarques;
    }
  }

  var couleurBilan = b.verdict === 'avec' ? ROUGE : b.verdict === 'sans' ? VERT : GRIS;
  var fondBilan = b.verdict === 'avec' ? '#FAE8E8' : b.verdict === 'sans' ? '#E1F2E9' : '#F7F5F1';

  return '<html><head><meta charset="utf-8"><style>@page{size:A4;margin:1.5cm}body{font-family:Arial,sans-serif;font-size:10px;margin:0}*{box-sizing:border-box}</style></head><body>'
    + '<table style="width:100%;border-collapse:collapse;margin-bottom:12px;border-bottom:3px solid #0D7A6B"><tr>'
    + '<td style="vertical-align:middle;width:34%;padding-bottom:10px"><div style="font-weight:800;font-size:16px;color:#1A2B4A">Loué Menuiserie</div>'
    + '<div style="font-size:9px;color:#6A6460">Menuiserie · Charpente · Agencement</div></td>'
    + '<td style="text-align:center;vertical-align:middle;padding-bottom:10px"><div style="font-weight:800;font-size:14px;color:#0D7A6B">RÉCEPTION SUPPORT</div>'
    + '<div style="font-size:11px;font-weight:700;color:#1A2B4A;margin-top:2px">Relevé des huisseries banche</div></td>'
    + '<td style="text-align:right;vertical-align:middle;font-size:10px;color:#6A6460;padding-bottom:10px;width:24%">'
    + '<div>' + esc(T.date || '—') + '</div><div style="font-weight:700">' + esc(T.signataire || '—') + '</div></td>'
    + '</tr></table>'
    + '<table style="width:100%;border-collapse:collapse;margin-bottom:8px">'
    + '<tr><td style="' + ETIQ + '">Chantier</td><td style="padding:6px 8px;border:1px solid #D8D4CE;font-weight:700">' + esc(T.chantier || '—') + '</td></tr>'
    + (T.precision ? '<tr><td style="' + ETIQ + '">Localisation</td><td style="padding:6px 8px;border:1px solid #D8D4CE;font-weight:700">' + esc(T.precision) + '</td></tr>' : '')
    + '<tr><td style="' + ETIQ + '">Relevé</td><td style="padding:6px 8px;border:1px solid #D8D4CE">le ' + esc(T.date || '—') + ' par ' + esc(T.signataire || '—') + ' (Loué Menuiserie)</td></tr>'
    + '</table>'
    + (types ? '<div style="font-size:10px;margin-bottom:4px">' + types + '</div>' : '')
    + (b.lignes.length ? '<div style="font-size:9px;color:#6A6460;margin-bottom:6px">Contrôle : largeur entre montants en fond de feuillure, en haut, au milieu et en pied'
      + (avecHauteur ? ' ; hauteur du trait de niveau au dessous de la traverse haute' : '') + '. « Conforme » : dans les cotes admises pour le type de porte'
      + (avecCotes || b.lignes.some(function (l) { return est(l.h.hauteur); }) ? ' ; les cotes relevées sont écrites, en mm' : '')
      + (avecEcarts ? ' ; écarts par rapport à la cote théorique' : '') + '.</div>'
      + '<table data-hb="tableau" style="width:100%;border-collapse:collapse;margin-bottom:8px"><thead><tr>'
      + '<th style="' + TH + 'width:5%">N°</th><th style="' + TH + 'text-align:left;width:14%">Localisation</th>'
      + (avecPorte ? '<th style="' + TH + 'text-align:left;width:13%">Porte</th>' : '')
      + (avecCotes ? '<th style="' + TH + 'width:7%">Haut</th><th style="' + TH + 'width:7%">Milieu</th><th style="' + TH + 'width:7%">Pied</th>'
        : '<th style="' + TH + 'width:14%">Largeur</th>')
      + (avecEcarts ? '<th style="' + TH + 'width:11%">Écarts</th>' : '')
      + (avecHauteur ? '<th style="' + TH + 'width:10%">Hauteur</th>' : '')
      + (avecAplomb ? '<th style="' + TH + 'width:9%">Aplomb</th>' : '')
      + '<th style="' + TH + 'text-align:left">Avis</th>'
      + '</tr></thead><tbody>' + lignes + '</tbody></table>' : '')
    + '<div data-hb="bilan" style="padding:7px 10px;background:' + fondBilan + ';border:1px solid ' + couleurBilan + ';border-radius:4px;font-size:10px;color:' + couleurBilan + ';font-weight:700;margin-bottom:8px">'
    + hb_verdict(b) + '<div style="font-weight:400;margin-top:2px">' + hb_compte(b) + '</div></div>'
    + (reprises ? '<div style="font-size:10px;font-weight:700;text-transform:uppercase;color:' + ROUGE + ';margin-bottom:3px">Reprises à effectuer</div>'
      + '<table data-hb="reprises" style="width:100%;border-collapse:collapse;margin-bottom:8px"><thead><tr>'
      + '<th style="' + TH + 'text-align:left;width:28%">Repère / emplacement</th><th style="' + TH + 'text-align:left">Reprise à effectuer</th>'
      + '</tr></thead><tbody>' + reprises + '</tbody></table>' : '')
    + (simples ? '<div style="font-size:10px;font-weight:700;text-transform:uppercase;color:' + GRIS + ';margin-bottom:3px">Remarques</div>'
      + '<table style="width:100%;border-collapse:collapse;margin-bottom:8px"><tbody>' + simples + '</tbody></table>' : '')
    + (T.observations ? '<div style="padding:7px 10px;background:#F7F5F1;border:1px solid #D8D4CE;border-radius:4px;font-size:10px;margin-bottom:8px;' + TEXTE + '"><strong>Observations :</strong> ' + esc(T.observations) + '</div>' : '')
    + '<table style="width:100%;border-collapse:collapse;page-break-inside:avoid"><tr>'
    + '<td style="width:50%;padding-right:8px;vertical-align:top">'
    + '<div style="font-size:9px;font-weight:700;text-transform:uppercase;color:#6A6460;margin-bottom:4px">Signature</div>'
    + '<div style="border:1px solid #D8D4CE;border-radius:4px;height:80px;background:#FAFAF8;text-align:center;padding:4px">'
    + (T.signature ? '<img src="' + T.signature + '" style="max-width:100%;max-height:72px;">' : '') + '</div>'
    + '<div style="font-size:9px;color:#6A6460;margin-top:3px">' + esc(T.signataire || '') + ' — ' + esc(T.date || '') + '</div>'
    + '</td><td style="width:50%"></td></tr></table>'
    + photosHtml
    + '</body></html>';
}

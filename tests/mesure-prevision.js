// MESURE de ce que coûtent les gestes de la prévision d'atelier sur un planning de taille réelle : node tests/mesure-prevision.js
// (ce n'est PAS un test automatique : il ne parle pas à Google, il compte, dans le faux Google, les allers-retours que chaque
// geste demanderait au vrai). Jeu d'essai : 60 séries ouvertes, 4 gars d'atelier, 8 poseurs, 24 semaines affichées, 10 semaines
// créées, 2 jours placés pour 40 séries. Tous les noms sont inventés.
//
// Ce qui est affiché pour chaque geste :
//   - « appels » : les lectures et écritures envoyées à Google (ce qui ne coûte rien — désigner une plage — n'est pas compté) ;
//   - « calcul » : le temps de calcul sur ce PC (chez Google, du même ordre) ;
//   - « estimé » : appels × 0,1 s + calcul. Le 0,1 s vient de l'essai de Franck du 10/12/2026 (planning 1.8 : environ
//     10 secondes pour une frappe qui faisait 115 appels). C'est un ORDRE DE GRANDEUR, pas une mesure : seul Google peut le dire.
// Limites de Google : 30 secondes pour ce qui part d'une frappe ou de l'ouverture (onEdit, onOpen), 6 minutes pour un menu ou
// pour le passage du programme de publication.
'use strict';
const path = require('path');
const { creerFaux, charger } = require('./faux-google-planning');

const COMMUNS = ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Prevision.gs', 'PrevisionAtelier.gs'];
const FICHIERS = COMMUNS.concat(['Affiche.gs', 'PrevisionSaisie.gs', 'Placer.gs', 'Planning.gs']);
const PUBLICATION = COMMUNS.concat(['Point.gs', 'Onglets.gs', 'Affiche.gs', 'Boite.gs', 'Publication.gs']);
const NB_SERIES = Number(process.env.SERIES) || 60, NB_SEMAINES = Number(process.env.SEMAINES) || 10, SECONDE_PAR_APPEL = 0.1;
// planning 1.10 : jusqu'à 8 gars d'atelier — « NB_GARS=6 node tests/mesure-prevision.js » (4 sans rien préciser)
const GARS = ['Paul M.', 'Thomas R.', 'Bruno K.', 'Luc D.', 'Marc V.', 'Noé P.', 'Oscar Q.', 'Hugo H.'].slice(0, Math.min(8, Math.max(1, +process.env.NB_GARS || 4)));
const POSEURS = ['Kévin L.', 'Marc A.', 'Rémi B.', 'Hugo C.', 'Yann D.', 'Loïc E.', 'Enzo F.', 'Noé G.'];
const CHANTIERS = [['901', 'LES TILLEULS'], ['903', 'LES LILAS'], ['905', 'LES CHÊNES'], ['907', 'LES ÉRABLES'], ['909', 'LES FRÊNES'], ['911', 'LES SAULES']];
const TYPES = ['Huisseries', 'Étagères', 'Plinthes', 'Divers'];
const iso = (depart, jours) => new Date(Date.parse(depart) + jours * 86400000).toISOString().slice(0, 10);

function installer() {
  const listes = [['N°', 'Chantier', 'Nom court (affiche)', 'Liste de saisie', '', 'Véhicule', 'Couleur', '', 'Autres cas', '', 'Tâches', '', 'Liste des chantiers', 'jamais mise à jour', '', 'Conducteur (écrit par le programme)']];
  CHANTIERS.forEach((c, i) => listes.push([c[0], c[1], '', '', '', 'Fourgon ' + (i + 1), '#FFE0B2', '', i ? 'Congés' : 'Absent', '', TYPES[i] || '', '', i ? '' : 'Mettre à jour maintenant', i ? '' : false, '', 'Franck Dupont']));
  const g = creerFaux({ classeurs: { PLANNING: { nom: 'Planning Loué', onglets: { 'LISTES': listes, 'SALARIÉS': [['Nom', 'Équipe', 'Véhicule habituel', 'Compte de l’appli']] } } }, actif: 'PLANNING' });
  g.onglet('PLANNING', 'LISTES').maxColonnes = 26; g.verrouScriptOccupe = false;
  const ctx = charger(g, FICHIERS), ss = g.classeurs.PLANNING.api;
  const semaine = lundi => ({ lundi: lundi, publier: false, etat: '',
    pose: POSEURS.map((nom, i) => ({ nom: nom, vehicule: 'Fourgon ' + (i % 6 + 1), jours: [1, 2, 3, 4, 5].map(() => CHANTIERS[i % 6].join(' ')), vehiculesJour: ['', '', '', '', ''] })),
    atelier: GARS.map(nom => ({ nom: nom, jours: ['', '', '', '', ''] })) });
  for (let k = 0; k < NB_SEMAINES; k++) {
    const lundi = iso('2026-11-16', 7 * k), sh = ss.insertSheet(ctx.plNomOnglet_(lundi), 0);
    ctx.plgEcrireSemaine_(ss, sh, semaine(lundi), ctx.plgListes_(ss));
  }
  ctx.srgInstaller_(ss);
  try { ctx.cdgInstaller_(ss, ctx.plgAujourdhui_()); } catch (err) { console.log('  (commandes pas installées : ' + err.message + ')'); }
  ss.getSheetByName('RÉGLAGES ATELIER').getRange(11, 14).setValue('oui');
  const series = g.onglet('PLANNING', 'SÉRIES');
  for (let i = 1; i <= NB_SERIES; i++) {
    const l = new Array(30).fill('');
    const c = CHANTIERS[i % 6], delai = ctx.plNomOnglet_(iso('2026-11-23', 7 * (i % 16)));
    [['B' + String(i).padStart(4, '0')], [c[1]], [TYPES[i % 4]], [delai], ['à planifier']].forEach((x, k) => { l[k] = x[0]; });
    l[12] = 'poseur01'; l[13] = 'cond01'; l[16] = 'ref-' + String(i).padStart(4, '0') + '-aaaa'; l[18] = 7 * (1 + i % 4); l[25] = 'BAT ' + 'ABCDE'.charAt(i % 5) + ' R+' + (i % 4);
    series.lignes.push(l);
  }
  const p = { g: g, ctx: ctx, ss: ss, G: ctx.lire('PA_G') };
  p.pa = () => g.onglet('PLANNING', 'PRÉVISION ATELIER');
  p.ligne = numero => p.pa().lignes.findIndex(x => x[p.G.colNumero - 1] === numero) + 1;
  p.col = jour => p.G.colJour1 + Math.floor((Date.parse(jour) - Date.parse(String(p.pa().lignes[1][1]))) / 86400000 / 7) * 5 + (new Date(jour).getUTCDay() + 6) % 7;
  p.frappe = (numero, jour, texte) => {
    const r = ss.getSheetByName('PRÉVISION ATELIER').getRange(p.ligne(numero), p.col(jour));
    r.setValue(texte); return ctx.onEdit({ range: r, source: ss, value: texte === '' ? undefined : texte });
  };
  p.gauche = (numero, colonne, valeur) => {
    const r = ss.getSheetByName('PRÉVISION ATELIER').getRange(p.ligne(numero), colonne);
    r.setValue(valeur); return ctx.onEdit({ range: r, source: ss, value: valeur === '' ? undefined : String(valeur) });
  };
  ctx.srgCalculer_(ss, ctx.plgAujourdhui_());
  // 40 séries placées deux jours chacune, réparties sur les semaines créées et après
  for (let i = 1; i <= Math.min(40, NB_SERIES); i++) {
    const numero = 'B' + String(i).padStart(4, '0'), semaineK = i % 14, code = 'ptbl'.charAt(i % 4);
    [1, 2].forEach(j => p.frappe(numero, iso('2026-11-23', 7 * semaineK + j), code));
  }
  return p;
}

const gratuits = /^(Sheet\.getRange|Sheet\.getName|Sheet\.getRangeList|Spreadsheet\.getSheetByName|Range\.(getA1Notation|getRow|getColumn|getNumRows|getNumColumns|getSheet))$/;
const lignes = [];
// PROFIL=1 : qui lit quoi (la fonction du programme d'où part chaque lecture ou écriture coûteuse)
let profil = null;
const surAppel = cle => { if (!profil || gratuits.test(cle)) return; const pile = String(new Error().stack).split('\n').slice(2, 12).map(l => (/at (\w+_) /.exec(l) || [])[1]).filter(Boolean);
  const k = cle.replace('Range.', '').replace('Sheet.', '') + ' ← ' + pile.slice(0, Number(process.env.PILE) || 3).join(' ← '); profil[k] = (profil[k] || 0) + 1; };
function mesurer(nom, limite, p, fn, g2) {
  p.g.appels = {}; if (g2) g2.appels = {};
  profil = process.env.PROFIL ? {} : null; p.g.surAppel = surAppel; if (g2) g2.surAppel = surAppel;
  p.g.journal.length = 0;
  const t0 = process.hrtime.bigint();
  let rendu;
  try { rendu = fn(); } catch (err) { rendu = 'ERREUR : ' + err.message; }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  const a = Object.assign({}, p.g.appels);
  if (g2) Object.keys(g2.appels).forEach(k => { a[k] = (a[k] || 0) + g2.appels[k]; });
  const cles = Object.keys(a).filter(k => !gratuits.test(k)), total = cles.reduce((s, k) => s + a[k], 0);
  const estime = total * SECONDE_PAR_APPEL + ms / 1000;
  const top = cles.sort((x, y) => a[y] - a[x]).slice(0, 5).map(k => a[k] + ' ' + k.replace('Range.', '').replace('Sheet.', 'onglet.')).join(', ');
  const pr = profil ? Object.keys(profil).sort((x, y) => profil[y] - profil[x]).slice(0, Number(process.env.PROFIL) > 1 ? Number(process.env.PROFIL) : 14).map(k => String(profil[k]).padStart(4) + ' ' + k) : [];
  profil = null;
  lignes.push({ profil: pr, nom: nom, appels: total, ms: ms, estime: estime, limite: limite, top: top, rendu: typeof rendu === 'string' ? rendu.slice(0, 60) : '' });
  return rendu;
}

console.log('Mesure de la prévision d’atelier — ' + NB_SERIES + ' séries ouvertes, ' + GARS.length + ' gars d’atelier, ' + POSEURS.length + ' poseurs, 24 semaines affichées, ' + NB_SEMAINES + ' semaines créées');
const t0 = Date.now();
const p = installer();
console.log('  (jeu d’essai fabriqué en ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s ; ' + p.pa().lignes.length + ' lignes × ' + p.pa().lignes[1].length + ' colonnes dans la grille)\n');
p.g.ui.reponses = [];

mesurer('Ouverture du Sheet (rien n’a changé)', 30, p, () => p.ctx.onOpen());
mesurer('Une initiale tapée (semaine déjà créée)', 30, p, () => p.frappe('B0045', '2026-11-25', 'p'));
mesurer('Une initiale tapée (semaine pas encore créée)', 30, p, () => p.frappe('B0046', '2027-03-10', 't'));
mesurer('Une initiale effacée', 30, p, () => p.frappe('B0045', '2026-11-25', ''));
mesurer('Quatre cases remplies d’un coup (poignée de recopie)', 30, p, () => {
  const r = p.ss.getSheetByName('PRÉVISION ATELIER').getRange(p.ligne('B0047'), p.col('2026-11-30'), 1, 4);
  r.setValues([['b', 'b', 'b', 'b']]); return p.ctx.onEdit({ range: r, source: p.ss });
});
p.g.appels = {};
mesurer('Un délai changé dans la grille', 30, p, () => p.gauche('B0048', p.G.colDelai, 'S02'));
mesurer('Des heures tapées dans la grille', 30, p, () => p.gauche('B0049', p.G.colHeures, 12));
// (planning 1.24) « ok » : combien d'appels à Google avant que Franck voie « ⏳ », avant que la série soit écrite dans SÉRIES, avant que sa ligne soit montrée
const ok = (nom, ligne, mot, avant) => {
  const sh = p.ss.getSheetByName('PRÉVISION ATELIER'), N = p.G.colNumero, nb = p.g.onglet('PLANNING', 'SÉRIES').lignes.length, vu = {};
  const l = ligne(), x = sh.getRange(l, N), lire = k => String(((p.pa().lignes[k - 1] || [])[N - 1]) || '');
  x.setValue(mot);
  mesurer(nom, 30, p, () => {
    const prec = p.g.surAppel; let n = 0;
    p.g.surAppel = cle => {
      const pose = (k, si) => { if (si && vu[k] === undefined) vu[k] = n; };
      pose('accuse', lire(l).indexOf('⏳') === 0); pose('ecrite', p.g.onglet('PLANNING', 'SÉRIES').lignes.length > nb || (avant && !p.g.onglet('PLANNING', 'SÉRIES').lignes.some(r => r[0] === avant)));
      pose('montree', p.pa().lignes.some(r => /^(⏳|prévue ).{4}/.test(String(r[N - 1] || '')) && String(r[N - 1]) !== avant));
      if (!gratuits.test(cle)) n++; prec(cle);
    };
    p.ctx.onEdit({ range: x, source: p.ss, value: mot, oldValue: avant });
    console.log('  ' + nom + ' : « ⏳ » visible après ' + vu.accuse + ' appels, série écrite après ' + vu.ecrite + ', sa ligne montrée après ' + vu.montree);
  });
};
const plus = () => p.pa().lignes.findIndex(r => String(r[0]).indexOf('➕') === 0) + 1;
const remplir = nom => [[p.G.colChantier, CHANTIERS[1][1]], [p.G.colType, TYPES[0]], [p.G.colDesignation, nom], [p.G.colDelai, 'S50'], [p.G.colHeures, 14]].forEach(c => { const r = p.ss.getSheetByName('PRÉVISION ATELIER').getRange(plus(), c[0]); r.setValue(c[1]); p.ctx.onEdit({ range: r, source: p.ss, value: String(c[1]) }); });
remplir('BAT X'); ok('« ok » sur la ligne « ➕ »', plus, 'ok');
remplir('BAT Y'); ok('« prévue » sur la ligne « ➕ »', plus, 'prévue');
const prevue = String((p.g.onglet('PLANNING', 'SÉRIES').lignes.filter(r => /^prévue/.test(String(r[0])))[0] || [])[0] || '');
ok('« ok » sur une série prévue', () => p.ligne(prevue), 'ok', prevue);
mesurer('Une frappe dans un onglet de semaine (atelier)', 30, p, () => {
  const sh = p.ss.getSheetByName('2026-S48'), l = p.g.onglet('PLANNING', '2026-S48').lignes.findIndex(x => x[1] === 'Luc D.' && x[7] === 'A') + 1;
  sh.getRange(l, 5).setValue('Rangement'); return p.ctx.onEdit({ range: sh.getRange(l, 5), source: p.ss, value: 'Rangement' });
});
p.g.ui.reponses = [{ bouton: 'OK' }];
mesurer('Menu « Vérifier l’atelier »', 360, p, () => { const r = p.ctx.menuVerifierAtelier(); return r && r.message ? 'fait' : String(r); });
// le lendemain : première ouverture du jour (les commandes sont recalculées), grille restée sur la veille
p.g.maintenant += 86400000;
mesurer('Ouverture du Sheet, la première du jour', 30, p, () => p.ctx.onOpen());
// lundi suivant : la grille est restée sur une semaine passée (le passage de nuit n'a pas eu lieu)
p.g.maintenant += 4 * 86400000;
mesurer('Ouverture du Sheet, grille restée sur la semaine passée', 30, p, () => p.ctx.onOpen());
// le programme de publication (un autre projet, le même classeur)
const g2 = creerFaux({ classeurs: {}, autonome: true }); g2.classeurs = p.g.classeurs; g2.maintenant = p.g.maintenant;
const pub = charger(g2, PUBLICATION);
const etat = { semaines: {}, echecs: {} };
mesurer('Passage des 10 minutes, partie atelier (rien n’a changé)', 360, p, () => String(pub.pubAtelier_(p.ss, etat) || 'rien à faire'), g2);
p.g.onglet('PLANNING', 'SÉRIES').lignes.push((() => { const l = new Array(30).fill(''); ['B0999', 'LES LILAS', 'Huisseries', '2027-S02', 'à planifier'].forEach((x, k) => { l[k] = x; }); l[16] = 'ref-0999-aaaa'; l[18] = 14; return l; })());
mesurer('Passage des 10 minutes, partie atelier (une série arrivée par l’appli)', 360, p, () => String(pub.pubAtelier_(p.ss, etat)), g2);

const largeur = Math.max.apply(null, lignes.map(l => l.nom.length));
console.log('  ' + 'Geste'.padEnd(largeur) + '  appels  calcul   estimé   limite');
lignes.forEach(l => {
  const drapeau = l.estime > l.limite ? '  ✗ DÉPASSE' : (l.limite === 30 && l.estime > 10 ? '  ⚠ pénible' : '');
  console.log('  ' + l.nom.padEnd(largeur) + '  ' + String(l.appels).padStart(6) + '  ' + (l.ms / 1000).toFixed(2).padStart(5) + ' s  ' + l.estime.toFixed(1).padStart(5) + ' s  ' + String(l.limite).padStart(4) + ' s' + drapeau);
  l.profil.forEach(x => console.log('        ' + x));
  if (process.env.DETAIL) console.log('      ' + l.top + (l.rendu ? '  → ' + l.rendu : ''));
});
const erreurs = p.g.journal.filter(x => x[0] === 'console').map(x => x[2]);
if (erreurs.length) console.log('\n  Erreurs notées pendant la dernière mesure : ' + erreurs.slice(0, 5).join(' | '));

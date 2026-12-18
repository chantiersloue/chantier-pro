// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — LA BOÎTE DES COMMANDES (lot 16 C3)
//
// Ce fichier n'est recopié que dans le PROGRAMME DE PUBLICATION (outils/construire-planning.js). Le contrat est dans
// docs/contrat-commandes.md : un skill écrit un petit fichier à côté d'un bon de commande ou d'un ARC, dans le dossier du
// chantier ; le programme du PC (outils/appli_pc.py) en contrôle la forme et le recopie dans une « boîte » du Drive ;
// ICI, toutes les 10 minutes, la boîte est lue, la commande ou l'ARC est inscrit dans l'onglet COMMANDES, le fichier est
// rangé dans le dossier « traités », et le résultat est écrit dans un fichier « retour » que le programme du PC relit.
//
// RÈGLES :
//   - ÉTEINTE tant que les deux propriétés du script (BOITE_COMMANDES_ID, BOITE_TRAITES_ID) sont vides ;
//   - une case déjà remplie n'est JAMAIS écrasée : une différence est dite dans le retour, jamais appliquée ;
//   - rien n'est deviné : un ARC dont la commande n'est pas trouvée (ou trouvée deux fois) n'est pas inscrit ;
//   - aucune ligne de COMMANDES n'est déplacée ni supprimée ; une ligne nouvelle s'écrit sous la dernière ligne remplie ;
//   - un texte venu d'un fichier n'est jamais écrit comme une formule ;
//   - dans Drive, rien n'est supprimé pour de bon : un fichier traité est RANGÉ dans « traités », et mis à la corbeille au
//     bout de 12 mois ;
//   - TEST et production ne se mélangent pas : le retour dit de quel planning il vient (case « Environnement » de RÉGLAGES ATELIER) ;
//   - rien n'est envoyé à personne ; une panne ici n'empêche jamais la publication du planning (l'appel est protégé).
// Les fonctions « bt…_ » sont des règles (aucun service de Google) ; les fonctions « btg…_ » touchent au Sheet ou au Drive.
// Aucun identifiant ici : le dépôt est public.
// ═══════════════════════════════════════════════════════════════════════════════
const BT_VERSION = 'Boîte des commandes 1.0';
const BT_PROP = { boite: 'BOITE_COMMANDES_ID', traites: 'BOITE_TRAITES_ID', etat: 'BOITE_ETAT' };
const BT_CONTRAT = 1;                    // la version du contrat lue dans les fichiers
const BT_PAR_PASSAGE = 10;               // fichiers traités par passage, au plus (le reste attend le passage suivant)
const BT_TEMPS_MAX = 90 * 1000;          // … et pas plus de 90 secondes : après, les fichiers restants attendent
const BT_ENVS = ['TEST', 'PRODUCTION'];  // la case « Environnement » de RÉGLAGES ATELIER
const BT_LUS_MAX = 200;                  // fichiers regardés dans la boîte par passage, au plus
const BT_OCTETS_MAX = 100 * 1024;
const BT_ESSAIS_MAX = 3;                 // un fichier qui échoue 3 fois (Sheet qui bouge, panne) est rangé comme « refusé »
const BT_RETOUR = 'CHANTIERPRO - retour commandes.json';
const BT_RETOUR_JOURS = 30;              // un résultat reste 30 jours dans le retour (le programme du PC en montre 7)
const BT_RETOUR_MAX = 300;
const BT_TRAITES_JOURS = 365;            // un fichier rangé depuis plus de 12 mois est mis à la corbeille
const BT_PURGE_MAX = 50;                 // … 50 par jour au plus
const BT_NOM = /^(\d+) - CHANTIERPRO - (commande|arc) (.+)\.json$/i;       // le nom donné par le programme du PC
const BT_REF = /^[A-Za-z0-9][A-Za-z0-9-]{2,39}$/;
// « 2027-S03 ? » dans « Livraison (ARC) » : une estimation du programme, pas un ARC. Un autre texte fini par « ? » (« voir avec
// Paul ? ») n'en est pas une : il n'est jamais remplacé (relecture du 09/12/2026).
const BT_ESTIMATION = /^\d{4}-S\d{2}\s*\?\s*$/;
const BT_R = { inscrit: 'inscrit', complete: 'complété', deja: 'déjà inscrit', refuse: 'refusé' };

// ══════════════════════════════════════════════════════════
// LES RÈGLES (aucun service de Google)
// ══════════════════════════════════════════════════════════
// Un texte venu d'un fichier : une seule ligne, sans espaces en trop, coupé à « max » caractères
function btTexte_(v, max) {
  const t = plTexte_(typeof v === 'string' || typeof v === 'number' ? String(v).replace(/[\r\n\t]+/g, ' ') : '');
  return max && t.length > max ? t.slice(0, max) : t;
}
// Ce qui est écrit dans une case : un texte qui commencerait comme une formule (« = », « + », « - », « @ ») reçoit une
// apostrophe devant, que Google n'affiche pas (c'est sa façon de dire « ceci est du texte »)
function btSur_(t) { return /^[=+\-@]/.test(String(t)) ? '\'' + t : t; }
// Ce qui est relu dans une case, sans cette apostrophe
function btNu_(v) { return plTexte_(v).replace(/^'(?=[=+@\-])/, ''); }
// Le nom d'un fichier de la boîte : « 901 - CHANTIERPRO - commande PORTES-B0012-1.json » → { chantier, sorte, cle }, ou null
function btNom_(nom) {
  const m = BT_NOM.exec(plTexte_(nom));
  return m ? { chantier: m[1], sorte: m[2].toLowerCase(), cle: plTexte_(m[3]) } : null;
}
// Le nom d'un fichier joint (jamais un chemin)
function btFichier_(v) { return btTexte_(v, 200).split(/[\\\/]/).pop().slice(0, 120); }
// Les numéros de série d'un fichier (une liste, ou un texte) → { numeros, illisibles }. La lecture d'un numéro (« b12 » → la
// série n° 12) est celle de cdSeries_ / srLireNumero_ (Commandes.gs, Series.gs) : aucune règle de numéro n'est écrite ici.
function btSeries_(v) { return cdSeries_(Array.isArray(v) ? v.map(x => btTexte_(x, 20)).join(' ') : btTexte_(v, 200)); }
// LIRE UN FICHIER. Rend { f: la commande ou l'ARC, mis au propre } ou { refus: le motif }. La forme est contrôlée ICI aussi
// (le programme du PC l'a déjà fait, mais on ne fait pas confiance à un fichier arrivé par un autre chemin).
function btLire_(texte, nom) {
  const n = btNom_(nom);
  if (!n) return { refus: 'nom de fichier non reconnu' };
  let o = null;
  try { o = JSON.parse(String(texte).replace(/^﻿/, '')); } catch (err) { return { refus: 'fichier illisible (ce n’est pas du JSON)' }; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return { refus: 'fichier illisible (un objet JSON est attendu)' };
  if (Number(o.contrat) !== BT_CONTRAT) return { refus: '« contrat » doit valoir ' + BT_CONTRAT };
  if (plNorm_(o.sorte) !== n.sorte) return { refus: '« sorte » (' + btTexte_(o.sorte, 15) + ') ne va pas avec le nom du fichier (' + n.sorte + ')' };
  const chantier = btTexte_(o.chantier, 12);
  if (chantier !== n.chantier) return { refus: 'le chantier écrit dans le fichier (« ' + chantier + ' ») n’est pas celui du dossier (« ' + n.chantier + ' »)' };
  const ref = btTexte_(o.ref, 60);
  if (ref && !BT_REF.test(ref)) return { refus: 'référence mal formée (3 à 40 lettres sans accent, chiffres ou tirets)' };
  if (ref && plNorm_(ref) !== plNorm_(n.cle)) return { refus: 'la référence du fichier (« ' + ref + ' ») n’est pas celle de son nom (« ' + n.cle.slice(0, 40) + ' »)' };
  let fautif = '';
  const jour = (cle, obligatoire) => {
    const t = btTexte_(o[cle], 12);
    if (!t) { if (obligatoire) fautif = fautif || '« ' + cle + ' » manque'; return ''; }
    if (!plEstIso_(t)) { fautif = fautif || '« ' + cle + ' » n’est pas une date AAAA-MM-JJ'; return ''; }
    return t;
  };
  const s = btSeries_(o.series);
  const f = { sorte: n.sorte, chantier: chantier, ref: ref, fournisseur: btTexte_(o.fournisseur, 60), series: s.numeros, seriesIllisibles: s.illisibles };
  if (n.sorte === 'commande') {
    if (!ref) return { refus: '« ref » manque' };
    f.famille = btTexte_(o.famille, 40); f.resume = btTexte_(o.resume, 120); f.devis = btTexte_(o.devis, 40); f.bon = btFichier_(o.bon);
    f.prepareeLe = jour('preparee_le', true); f.commandeeLe = jour('commandee_le', false);
    f.remplace = btTexte_(o.remplace, 60);
    if (!f.famille) fautif = fautif || '« famille » manque';
    if (!f.fournisseur) fautif = fautif || '« fournisseur » manque';
    if (!f.resume) fautif = fautif || '« resume » manque';
    if (f.remplace && !BT_REF.test(f.remplace)) fautif = fautif || '« remplace » n’est pas une référence';
    if (f.remplace && plNorm_(f.remplace) === plNorm_(ref)) fautif = fautif || 'une commande ne peut pas se remplacer elle-même';
  } else {
    f.arcLe = jour('arc_recu_le', true);
    f.numero = btTexte_(o.numero_commande, 40); f.ecarts = btTexte_(o.ecarts, 200); f.arc = btFichier_(o.arc);
    f.semaine = btTexte_(o.semaine_livraison, 12).toUpperCase();
    if (f.semaine && (!/^\d{4}-S\d{2}$/.test(f.semaine) || !plLundiDeNom_(f.semaine))) fautif = fautif || '« semaine_livraison » n’est pas une semaine AAAA-Sxx';
  }
  return fautif ? { refus: fautif } : { f: f };
}
// Le numéro de chantier écrit en tête d'une case (« 901 LES TILLEULS » → « 901 »)
function btNumeroDe_(v) { const m = /^\s*(\d+)(?=\s|$)/.exec(btNu_(v)); return m ? m[1] : ''; }
// Une ligne de COMMANDES est-elle du chantier « numero » ? Par sa référence (« 901/… »), par le numéro en tête de sa case
// « Chantier », ou par le nom du chantier dans la liste du planning (libelle = « 901 LES TILLEULS »).
function btDuChantier_(r, numero, libelle) {
  const ref = btNu_(r[CD_C.ref - 1]), ch = btNu_(r[CD_C.chantier - 1]);
  if (ref.indexOf(numero + '/') === 0) return true;
  if (btNumeroDe_(ch) === numero) return true;
  const nom = libelle ? plNorm_(libelle.replace(/^\s*\d+\s*/, '')) : '';
  return !!nom && plNorm_(ch) === nom;
}
// Une ligne où rien n'est écrit (ni texte, ni case cochée)
function btLigneVide_(r) { return !r || !r.some(v => v === true || (v !== false && plTexte_(v) !== '')); }
// « a ; b » : ajoute un texte à une remarque, sauf s'il y est déjà
function btAjouter_(actuel, ajout) {
  const a = btNu_(actuel);
  if (!ajout || plNorm_(a).indexOf(plNorm_(ajout)) > -1) return a;
  return a ? a + ' ; ' + ajout : ajout;
}
// La colonne technique « Signal » : « remplacee|arc:2027-S05 »
function btSignal_(actuel, ajout) {
  const s = cdSignal_(actuel);
  if (ajout.remplacee) s.remplacee = true;
  if (ajout.arc) s.arc = ajout.arc;
  // (planning 1.31) la marque « sans:… » (« Rien à commander » a annulé cette saisie libre) est gardée telle quelle
  const sans = plTexte_(actuel).split('|').map(plTexte_).filter(m => m.indexOf('sans:') === 0);
  return [s.remplacee ? 'remplacee' : '', s.arc ? 'arc:' + s.arc : ''].concat(sans).filter(Boolean).join('|');
}
function btMemesSeries_(a, b) { return a.length === b.length && a.every(x => b.indexOf(x) > -1); }
// INSCRIRE UNE COMMANDE. f = btLire_(…).f ; lignes = COMMANDES sans les titres ; listes = cdgListes_ ; aujourdhui.
// Rend { resultat, message, ligne, ecritures: [{ ligne, col, valeur, date }] } : rien n'est écrit ici.
function btCommande_(f, lignes, listes, aujourdhui) {
  const L = listes || {}, chantiers = L.chantiers || { parNom: {}, parNumero: {} }, familles = L.familles || CD_FAMILLES_DEFAUT;
  const libelle = chantiers.parNumero[f.chantier] || '', famille = cdFamille_(f.famille, familles), refComplete = f.chantier + '/' + f.ref;
  const ecritures = [], notes = [], differences = [];
  const texte = (r, c) => btNu_(r[c - 1]), coche = (r, c) => cdVrai_(r[c - 1]);
  const ouverte = r => !coche(r, CD_C.recu) && !coche(r, CD_C.annulee);
  let cible = -1, mode = 'nouvelle';
  lignes.forEach((r, i) => { if (cible < 0 && plNorm_(texte(r, CD_C.ref)) === plNorm_(refComplete)) { cible = i; mode = 'connue'; } });
  if (cible < 0) {
    // une commande que Franck a déjà tapée à la main : même chantier, même famille, mêmes séries, pas de « Réf. »
    const candidats = [];
    lignes.forEach((r, i) => {
      if (btLigneVide_(r) || texte(r, CD_C.ref) || !ouverte(r) || !btDuChantier_(r, f.chantier, libelle)) return;
      if (plNorm_(cdFamille_(r[CD_C.famille - 1], familles)) !== plNorm_(famille)) return;
      const s = cdSeries_(r[CD_C.series - 1]).numeros;
      if (!btMemesSeries_(s, f.series)) return;
      if (!f.series.length && plNorm_(texte(r, CD_C.fournisseur)) !== plNorm_(f.fournisseur)) return;   // sans série : le même fournisseur aussi
      candidats.push(i);
    });
    if (candidats.length === 1) { cible = candidats[0]; mode = 'rattachee'; }
    else if (candidats.length > 1) notes.push(candidats.length + ' lignes tapées à la main pouvaient correspondre (lignes ' + candidats.map(i => i + 2).join(', ') + ') : une ligne a été ajoutée, vérifie qu’il n’y a pas de doublon');
  }
  let ligne;
  if (cible < 0) {
    let derniere = 0;
    lignes.forEach((r, i) => { if (!btLigneVide_(r)) derniere = i + 1; });
    ligne = derniere + 2;
  } else ligne = cible + 2;
  const r = cible < 0 ? [] : lignes[cible];
  const poser = (col, valeur, nom, date) => {
    if (!valeur) return;
    const actuel = cible < 0 ? '' : (date ? srIso_(r[col - 1]) || texte(r, col) : texte(r, col));
    if (!actuel) ecritures.push({ ligne: ligne, col: col, valeur: valeur, date: !!date });
    else if (nom && plNorm_(actuel) !== plNorm_(valeur)) differences.push('« ' + nom + ' » : le fichier dit « ' + String(valeur).slice(0, 40) + ' », la ligne dit « ' + actuel.slice(0, 40) + ' »');
  };
  poser(CD_C.fournisseur, f.fournisseur, 'Fournisseur');
  poser(CD_C.famille, famille, 'Famille');
  poser(CD_C.chantier, libelle || f.chantier, '');
  poser(CD_C.series, f.series.join(' '), mode === 'connue' ? 'Série(s)' : '');
  poser(CD_C.resume, f.resume, 'Résumé');
  poser(CD_C.devis, f.devis, 'N° devis');
  poser(CD_C.bon, f.bon, 'Bon');
  poser(CD_C.commandeeLe, f.commandeeLe, 'Commandée le', true);
  if (mode !== 'connue') ecritures.push({ ligne: ligne, col: CD_C.ref, valeur: refComplete });
  // Annule et remplace : l'ancienne commande est signalée ; c'est Franck qui coche « Annulée »
  if (f.remplace) {
    const ancienne = lignes.findIndex(x => plNorm_(texte(x, CD_C.ref)) === plNorm_(f.chantier + '/' + f.remplace));
    if (ancienne < 0) notes.push('la commande à remplacer (« ' + f.remplace + ' ») n’est pas dans COMMANDES');
    else {
      const x = lignes[ancienne], signal = btSignal_(x[CD_C.signal - 1], { remplacee: true }), remarque = btAjouter_(x[CD_C.remarque - 1], 'remplacée par ' + f.ref);
      if (signal !== texte(x, CD_C.signal)) ecritures.push({ ligne: ancienne + 2, col: CD_C.signal, valeur: signal });
      if (remarque !== texte(x, CD_C.remarque)) ecritures.push({ ligne: ancienne + 2, col: CD_C.remarque, valeur: remarque });
      notes.push('la commande ' + f.remplace + ' (ligne ' + (ancienne + 2) + ') est marquée « remplacée : à annuler » : coche « Annulée » toi-même');
    }
  }
  if (!libelle) notes.push('le chantier n° ' + f.chantier + ' n’est pas dans la liste du planning : son numéro est écrit seul');
  if (!cdFamilleConnue_(famille, familles)) notes.push('la famille « ' + famille + ' » n’est pas dans la liste de RÉGLAGES ATELIER');
  if (L.fournisseurs && L.fournisseurs.nb && !L.fournisseurs.parNom[plNorm_(f.fournisseur)]) notes.push('le fournisseur « ' + f.fournisseur + ' » n’est pas dans l’onglet FOURNISSEURS');
  if (f.seriesIllisibles.length) notes.push('série(s) illisible(s), laissée(s) de côté : ' + f.seriesIllisibles.join(' ').slice(0, 40));
  differences.forEach(d => notes.push(d + ' : la ligne n’est pas changée'));
  const ecrit = ecritures.some(e => e.ligne === ligne);
  const quoi = mode === 'nouvelle' ? 'commande ajoutée ligne ' + ligne + ', à l’état « à commander »' + (f.commandeeLe ? ' (commandée le ' + cdJjmmaaaa_(f.commandeeLe) + ')' : '')
    : mode === 'rattachee' ? 'rattachée à la ligne ' + ligne + ', tapée à la main : seules ses cases vides sont remplies'
      : ecrit ? 'ligne ' + ligne + ' complétée (cases vides seulement)' : 'déjà inscrite ligne ' + ligne + ' : rien à changer';
  return { resultat: mode === 'connue' ? (ecrit ? BT_R.complete : BT_R.deja) : BT_R.inscrit, message: [quoi].concat(notes).join(' ; '), ligne: ligne, ecritures: ecritures };
}
// INSCRIRE UN ARC. La ligne est cherchée dans le même chantier : par la référence, sinon par le n° de commande du fournisseur,
// sinon par le fournisseur et la série s'il n'y a qu'UNE ligne possible (ni reçue, ni annulée). Sinon : rien, et on le dit.
function btArc_(f, lignes, listes, aujourdhui) {
  const L = listes || {}, chantiers = L.chantiers || { parNom: {}, parNumero: {} }, libelle = chantiers.parNumero[f.chantier] || '';
  const texte = (r, c) => btNu_(r[c - 1]), coche = (r, c) => cdVrai_(r[c - 1]);
  const refuser = motif => ({ resultat: BT_R.refuse, message: motif + '. Rien n’est inscrit : recopie l’ARC à la main dans sa ligne.', ligne: 0, ecritures: [] });
  const duChantier = [];
  lignes.forEach((r, i) => { if (!btLigneVide_(r) && btDuChantier_(r, f.chantier, libelle)) duChantier.push(i); });
  let trouvees = f.ref ? duChantier.filter(i => plNorm_(texte(lignes[i], CD_C.ref)) === plNorm_(f.chantier + '/' + f.ref)) : [], par = 'sa référence';
  if (!trouvees.length && f.numero) { trouvees = duChantier.filter(i => plNorm_(texte(lignes[i], CD_C.numero)) === plNorm_(f.numero)); par = 'son n° de commande'; }
  if (!trouvees.length && f.fournisseur && f.series.length) {
    trouvees = duChantier.filter(i => {
      const r = lignes[i];
      return !coche(r, CD_C.recu) && !coche(r, CD_C.annulee) && plNorm_(texte(r, CD_C.fournisseur)) === plNorm_(f.fournisseur)
        && cdSeries_(r[CD_C.series - 1]).numeros.some(n => f.series.indexOf(n) > -1);
    });
    par = 'son fournisseur et sa série';
  }
  if (!trouvees.length) return refuser('la commande de cet ARC n’a pas été trouvée dans COMMANDES (chantier ' + f.chantier + ')');
  if (trouvees.length > 1) return refuser('plusieurs lignes peuvent être la commande de cet ARC (lignes ' + trouvees.map(i => i + 2).join(', ') + ')');
  const i = trouvees[0], r = lignes[i], ligne = i + 2, ecritures = [], notes = [];
  const quand = 'ARC du ' + cdJjmmaaaa_(f.arcLe);
  const arcLe = srIso_(r[CD_C.arcLe - 1]);
  if (!arcLe && !texte(r, CD_C.arcLe)) ecritures.push({ ligne: ligne, col: CD_C.arcLe, valeur: f.arcLe, date: true });
  else if (arcLe !== f.arcLe) notes.push('« ARC reçu le » : le fichier dit ' + cdJjmmaaaa_(f.arcLe) + ', la ligne dit autre chose : pas changée');
  if (f.numero) {
    if (!texte(r, CD_C.numero)) ecritures.push({ ligne: ligne, col: CD_C.numero, valeur: f.numero });
    else if (plNorm_(texte(r, CD_C.numero)) !== plNorm_(f.numero)) notes.push('« N° cde fournisseur » : le fichier dit « ' + f.numero + ' », la ligne dit « ' + texte(r, CD_C.numero).slice(0, 40) + ' » : pas changée');
  }
  let remarque = btNu_(r[CD_C.remarque - 1]);
  if (f.semaine) {
    const actuelle = texte(r, CD_C.livraison);
    if (!actuelle || BT_ESTIMATION.test(actuelle)) ecritures.push({ ligne: ligne, col: CD_C.livraison, valeur: f.semaine });   // vide, ou une simple estimation du programme
    else {
      const lue = cdSemaine_(r[CD_C.livraison - 1], srIso_(r[CD_C.commandeeLe - 1]) || aujourdhui);
      if (lue.erreur || lue.code !== f.semaine) {
        remarque = btAjouter_(remarque, quand + ' : livraison annoncée ' + f.semaine);
        notes.push('la semaine de livraison écrite (« ' + actuelle.slice(0, 20) + ' ») n’est pas remplacée : alerte « ' + CD_ALERTES.arcModifie + ' », l’ARC annonce ' + f.semaine + ' — corrige la case toi-même');
      }
    }
    const signal = btSignal_(r[CD_C.signal - 1], { arc: f.semaine });
    if (signal !== texte(r, CD_C.signal)) ecritures.push({ ligne: ligne, col: CD_C.signal, valeur: signal });
  }
  if (f.ecarts) remarque = btAjouter_(remarque, 'ARC : ' + f.ecarts);
  if (remarque !== btNu_(r[CD_C.remarque - 1])) ecritures.push({ ligne: ligne, col: CD_C.remarque, valeur: remarque });
  if (f.seriesIllisibles.length) notes.push('série(s) illisible(s) dans le fichier : ' + f.seriesIllisibles.join(' ').slice(0, 40));
  const quoi = ecritures.length ? 'ARC inscrit ligne ' + ligne + ' (commande retrouvée par ' + par + ')' : 'ARC déjà inscrit ligne ' + ligne + ' : rien à changer';
  return { resultat: ecritures.length ? BT_R.inscrit : BT_R.deja, message: [quoi].concat(notes).join(' ; '), ligne: ligne, ecritures: ecritures };
}
// L'ordre de traitement : les commandes avant les ARC (un ARC arrivé avec sa commande la trouve), puis par nom
function btOrdre_(a, b) {
  const na = btNom_(a.nom), nb = btNom_(b.nom), ra = na && na.sorte === 'commande' ? 0 : 1, rb = nb && nb.sorte === 'commande' ? 0 : 1;
  return ra !== rb ? ra - rb : (a.nom < b.nom ? -1 : a.nom > b.nom ? 1 : 0);
}
// Le fichier « retour » : les résultats gardés (30 jours, 300 au plus), les plus récents à la fin
function btRetour_(ancien, env, nouveaux, aujourdhui, quand) {
  const limite = plDecaler_(aujourdhui, -BT_RETOUR_JOURS);
  const gardes = ancien && ancien.planning === env && Array.isArray(ancien.resultats) ? ancien.resultats.filter(x => x && typeof x.le === 'string' && x.le >= limite) : [];
  return { contrat: BT_CONTRAT, planning: env, ecrit_le: quand, resultats: gardes.concat(nouveaux).slice(-BT_RETOUR_MAX) };
}

// ══════════════════════════════════════════════════════════
// LES GESTES (Drive, Sheet)
// ══════════════════════════════════════════════════════════
function btgProp_(nom) { return String(PropertiesService.getScriptProperties().getProperty(nom) || '').trim(); }
function btgEtat_() {
  let e = null;
  try { e = JSON.parse(btgProp_(BT_PROP.etat) || '{}'); } catch (err) { e = null; }
  if (!e || typeof e !== 'object') e = {};
  if (!e.essais || typeof e.essais !== 'object') e.essais = {};      // essais ratés, par identifiant de fichier
  if (!e.faits || typeof e.faits !== 'object') e.faits = {};        // fichiers inscrits mais pas encore rangés
  return e;
}
// Écrire le plan d'une inscription. Relit COMMANDES juste avant (une ligne visée qui a changé depuis la lecture : rien n'est
// écrit, le fichier attend le passage suivant) et juste après. Rend true si c'est écrit.
function btgEcrire_(sh, lignes, plan) {
  if (!plan.ecritures.length) return true;
  const maintenant = cdgLire_(sh), visees = plan.ecritures.map(e => e.ligne).filter((l, k, t) => t.indexOf(l) === k);
  const meme = l => {
    const avant = lignes[l - 2], la = maintenant[l - 2];
    if (!avant) return btLigneVide_(la);                                   // une ligne nouvelle : toujours libre ?
    return !!la && avant.every((v, k) => cdgBrut_(v) === cdgBrut_(la[k]));
  };
  if (!visees.every(meme)) return false;
  const derniere = Math.max.apply(null, visees);
  if (derniere > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), derniere - sh.getMaxRows() + 20);
  plan.ecritures.forEach(e => {
    const c = sh.getRange(e.ligne, e.col);
    if (e.date) { const p = e.valeur.split('-').map(Number); c.setNumberFormat('dd/MM/yyyy').setValue(new Date(p[0], p[1] - 1, p[2])); }
    else c.setNumberFormat('@').setValue(btSur_(e.valeur));
  });
  // relue juste après : ce qui devait être écrit y est-il ?
  try {
    SpreadsheetApp.flush();
    const apres = cdgLire_(sh);
    const bon = plan.ecritures.every(e => { const v = (apres[e.ligne - 2] || [])[e.col - 1]; return e.date ? srIso_(v) === e.valeur : btNu_(v) === plTexte_(e.valeur); });
    if (!bon) plan.message += ' ; ⚠ la relecture ne retrouve pas tout ce qui a été écrit : regarde la ligne ' + plan.ligne;
  } catch (err) { console.error('boîte, relecture :', err && err.message); }
  return true;
}
// LE PASSAGE (appelé toutes les 10 minutes par le programme de publication, dans un bloc protégé).
// ss = le classeur du planning ; aujourdhui = « AAAA-MM-JJ » ; maintenant = l'instant (millisecondes).
// Rend '' quand il n'y a rien à dire (boîte éteinte, ou vide), sinon une phrase pour le bilan du passage.
function btgPassage_(ss, aujourdhui, maintenant) {
  const idBoite = btgProp_(BT_PROP.boite), idTraites = btgProp_(BT_PROP.traites);
  if (!idBoite || !idTraites) return '';                                    // éteinte
  if (idBoite === idTraites) return '⚠ la boîte et « traités » sont le même dossier : rien n’est lu';
  const debut = Date.now(), boite = DriveApp.getFolderById(idBoite), traites = DriveApp.getFolderById(idTraites);
  const etat = btgEtat_(), etatAvant = JSON.stringify(etat);
  const garder = () => { const t = JSON.stringify(etat); if (t !== etatAvant) PropertiesService.getScriptProperties().setProperty(BT_PROP.etat, t); };
  // 1. Ce qu'il y a dans la boîte
  const fichiers = [], presents = {}, it = boite.getFiles();
  let vus = 0, retour = null;
  while (it.hasNext() && vus < BT_LUS_MAX) {
    const x = it.next(), nom = String(x.getName());
    vus++;
    if (x.isTrashed()) continue;
    if (nom === BT_RETOUR) { retour = retour || x; continue; }
    if (!/\.json$/i.test(nom)) continue;                                    // une copie en cours (« .partiel »), autre chose
    const id = String(x.getId()), modifie = x.getLastUpdated().getTime();
    presents[id] = true;
    // déjà inscrit à un passage d'avant, mais resté dans la boîte (le rangement avait échoué) : on réessaie de le ranger, sans le relire
    if (etat.faits[id] === modifie) { try { x.moveTo(traites); delete etat.faits[id]; } catch (err) { console.error('boîte, rangement de ' + nom + ' :', err && err.message); } continue; }
    fichiers.push({ api: x, nom: nom, id: id, modifie: modifie });
  }
  if (!it.hasNext()) [etat.faits, etat.essais].forEach(m => Object.keys(m).forEach(id => { if (!presents[id]) delete m[id]; }));   // la mémoire ne garde que ce qui est encore là
  let purges = 0;
  if (etat.purge !== aujourdhui) { purges = btgPurger_(traites, maintenant); etat.purge = aujourdhui; }
  const purge = purges ? purges + ' ancien(s) fichier(s) de « traités » mis à la corbeille' : '';
  if (!fichiers.length) { garder(); return purge; }
  // 2. Est-ce bien la boîte de CE planning ?
  const attendent = fichiers.length + ' fichier(s) attendent dans la boîte';
  const sh = cdgOnglet_(ss);
  if (!sh) { garder(); return '⚠ ' + attendent + ', mais l’onglet COMMANDES n’est pas installé dans ce planning : rien n’est lu'; }
  const env = srgReglages_(ss).env;
  if (BT_ENVS.indexOf(env) < 0) { garder(); return '⚠ ' + attendent + ', mais la case « Environnement » de RÉGLAGES ATELIER ne dit ni TEST ni PRODUCTION : rien n’est lu'; }
  let ancien = null;
  if (retour) { try { ancien = JSON.parse(retour.getBlob().getDataAsString('UTF-8')); } catch (err) { ancien = null; } }
  if (ancien && BT_ENVS.indexOf(ancien.planning) > -1 && ancien.planning !== env) {
    garder();
    return '⚠ cette boîte sert déjà au planning de ' + ancien.planning + ' (son fichier « retour » le dit) et ce planning est celui de ' + env + ' : rien n’est lu';
  }
  // 3. Les fichiers, un par un : les commandes avant les ARC, 10 au plus, et pas plus de 90 secondes
  fichiers.sort(btOrdre_);
  const listes = cdgListes_(ss), resultats = [], compte = {}, dejaVus = {};
  let ecrit = false, attente = 0;
  fichiers.slice(0, BT_PAR_PASSAGE).forEach(x => {
    if (Date.now() - debut > BT_TEMPS_MAX) { attente++; return; }
    const n = btNom_(x.nom) || { chantier: '', sorte: '', cle: '' };
    let plan = null;
    try {
      if (x.api.getSize() > BT_OCTETS_MAX) plan = { resultat: BT_R.refuse, message: 'fichier trop gros (plus de 100 Ko)', ecritures: [] };
      else {
        const texte = x.api.getBlob().getDataAsString('UTF-8'), cle = plNorm_(x.nom), lu = btLire_(texte, x.nom);
        if (lu.refus) plan = { resultat: BT_R.refuse, message: lu.refus, ecritures: [] };
        else if (lu.f.sorte === 'commande' && dejaVus[cle] !== undefined) {
          // deux fichiers « commande » de même référence dans le même chantier : le second n'est jamais inscrit
          plan = dejaVus[cle] === texte ? { resultat: BT_R.deja, message: 'le même fichier était deux fois dans la boîte : inscrit une seule fois', ecritures: [] }
            : { resultat: BT_R.refuse, message: 'un autre fichier « commande » porte la même référence dans ce chantier : le second n’est pas inscrit', ecritures: [] };
        } else {
          const lignes = cdgLire_(sh);
          plan = lu.f.sorte === 'commande' ? btCommande_(lu.f, lignes, listes, aujourdhui) : btArc_(lu.f, lignes, listes, aujourdhui);
          if (!btgEcrire_(sh, lignes, plan)) plan = null;                   // COMMANDES a bougé : au passage suivant
          else { if (plan.ecritures.length) ecrit = true; if (lu.f.sorte === 'commande') dejaVus[cle] = texte; }
        }
      }
    } catch (err) { console.error('boîte, ' + x.nom + ' :', err && err.message); plan = null; }
    if (!plan) {
      etat.essais[x.id] = (etat.essais[x.id] || 0) + 1;
      if (etat.essais[x.id] < BT_ESSAIS_MAX) { attente++; return; }
      plan = { resultat: BT_R.refuse, message: 'n’a pas pu être inscrit après ' + BT_ESSAIS_MAX + ' essais (le Sheet bougeait, ou une panne) : recopie-le à la main', ecritures: [] };
    }
    delete etat.essais[x.id];
    try { x.api.moveTo(traites); }
    catch (err) {
      console.error('boîte, rangement de ' + x.nom + ' :', err && err.message);
      etat.faits[x.id] = x.modifie;                                         // il ne sera pas relu : seulement rangé, dès que possible
      plan.message += ' ; ⚠ le fichier n’a pas pu être rangé dans « traités » (ce sera refait au prochain passage)';
    }
    compte[plan.resultat] = (compte[plan.resultat] || 0) + 1;
    resultats.push({ fichier: x.nom.replace(/^\d+ - /, ''), chantier: n.chantier, sorte: n.sorte, ref: n.cle, resultat: plan.resultat, message: plan.message, le: aujourdhui });
  });
  // 4. Le calcul des états et des alertes, tout de suite (le même que celui du planning), le « retour », la mémoire
  if (ecrit) { try { cdgCalculer_(ss, aujourdhui); } catch (err) { console.error('boîte, calcul :', err && err.message); } }
  let retourRate = '';
  if (resultats.length) { try { btgEcrireRetour_(boite, env, ancien, retour, resultats, aujourdhui, maintenant); } catch (err) { console.error('boîte, retour :', err && err.message); retourRate = ' ; ⚠ le fichier « retour » n’a pas pu être écrit'; } }
  garder();
  const reste = fichiers.length - Math.min(fichiers.length, BT_PAR_PASSAGE) + attente;
  return [resultats.length + ' fichier(s) traité(s)' + (resultats.length ? ' (' + Object.keys(compte).map(k => compte[k] + ' ' + k).join(', ') + ')' : '') + (reste ? ', ' + reste + ' en attente du prochain passage' : '') + retourRate, purge].filter(Boolean).join(' ; ');
}
// Le fichier « retour » de la boîte : créé s'il manque, complété sinon
function btgEcrireRetour_(boite, env, ancien, fichier, resultats, aujourdhui, maintenant) {
  const quand = Utilities.formatDate(new Date(maintenant), 'Europe/Paris', 'yyyy-MM-dd HH:mm');
  if (!fichier) { const it = boite.getFilesByName(BT_RETOUR); if (it.hasNext()) { fichier = it.next(); try { ancien = JSON.parse(fichier.getBlob().getDataAsString('UTF-8')); } catch (err) { ancien = null; } } }
  const texte = JSON.stringify(btRetour_(ancien, env, resultats, aujourdhui, quand), null, 1);
  if (fichier) fichier.setContent(texte);
  else boite.createFile(BT_RETOUR, texte, 'application/json');
}
// Les fichiers rangés depuis plus de 12 mois : à la corbeille (récupérables 30 jours), 50 par jour au plus
function btgPurger_(traites, maintenant) {
  const limite = maintenant - BT_TRAITES_JOURS * 86400000, it = traites.getFiles();
  let n = 0, vus = 0;
  while (it.hasNext() && n < BT_PURGE_MAX && vus < 1000) {
    const x = it.next();
    vus++;
    try { if (/\.json$/i.test(String(x.getName())) && !x.isTrashed() && x.getLastUpdated().getTime() < limite) { x.setTrashed(true); n++; } }
    catch (err) { console.error('boîte, purge :', err && err.message); }
  }
  return n;
}
// Des lignes pour « verifierPublication » : où en est la boîte. ouvrir() rend le classeur du planning. Ne modifie rien.
function btgVerifier_(ouvrir) {
  const idBoite = btgProp_(BT_PROP.boite), idTraites = btgProp_(BT_PROP.traites);
  if (!idBoite && !idTraites) return '• Boîte des commandes : éteinte (' + BT_PROP.boite + ' et ' + BT_PROP.traites + ' ne sont pas réglées) — facultatif';
  if (!idBoite || !idTraites) return '❌ Boîte des commandes : il faut les DEUX propriétés ' + BT_PROP.boite + ' et ' + BT_PROP.traites + ' (une seule est réglée) : elle reste éteinte';
  if (idBoite === idTraites) return '❌ Boîte des commandes : la boîte et « traités » sont le même dossier : rien n’est lu';
  try {
    const boite = DriveApp.getFolderById(idBoite), traites = DriveApp.getFolderById(idTraites), lignes = [];
    lignes.push('✅ Boîte des commandes : « ' + boite.getName() + ' », fichiers traités rangés dans « ' + traites.getName() + ' »');
    const ss = ouvrir ? ouvrir() : null, env = ss ? srgReglages_(ss).env : '';
    if (ss && !cdgOnglet_(ss)) lignes.push('❌ Boîte des commandes : l’onglet COMMANDES n’est pas installé dans ce planning : rien ne sera inscrit');
    if (ss && BT_ENVS.indexOf(env) < 0) lignes.push('❌ Boîte des commandes : la case « Environnement » de RÉGLAGES ATELIER ne dit ni TEST ni PRODUCTION : rien ne sera lu');
    const it = boite.getFilesByName(BT_RETOUR);
    let ancien = null;
    if (it.hasNext()) { try { ancien = JSON.parse(it.next().getBlob().getDataAsString('UTF-8')); } catch (err) { ancien = null; } }
    if (ancien && env && BT_ENVS.indexOf(ancien.planning) > -1 && ancien.planning !== env) lignes.push('❌ Boîte des commandes : cette boîte sert déjà au planning de ' + ancien.planning + ', et ce planning est celui de ' + env + ' : rien ne sera lu');
    else if (BT_ENVS.indexOf(env) > -1) lignes.push('• Boîte des commandes : planning de ' + env + (ancien && ancien.ecrit_le ? ' ; dernier « retour » écrit le ' + String(ancien.ecrit_le).slice(0, 16) : ' ; aucun « retour » écrit pour l’instant'));
    return lignes.join('\n');
  } catch (err) { return '❌ Boîte des commandes : ' + String(err && err.message ? err.message : err).slice(0, 140); }
}

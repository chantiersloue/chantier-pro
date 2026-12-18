// ═══════════════════════════════════════════════════════════════════════════════
// PLANNING LOUÉ — LE PROGRAMME DE PUBLICATION (lot 11.1c)
//
// Un programme À PART (script.google.com, dans le compte Google de Loué), invisible depuis le Sheet du planning : seul le
// compte de Loué peut le modifier. C'est lui, et lui seul, qui fait sortir quelque chose du planning :
//   - toutes les 10 minutes (passagePublication) : pour chaque semaine où « Publier » est coché, il fabrique le PDF de
//     l'affiche compacte et le dépose dans le dossier « Planning » de l'appli ; il écrit « Publié le … », décoche la case,
//     et tient l'onglet « APPLI » (ce que lit l'appli pour mettre les chantiers en favoris) ; il prévient si une semaine
//     publiée a été modifiée depuis ;
//   - chaque nuit (passageDeNuit) : il recopie la liste des chantiers depuis le Sheet de l'appli (LECTURE SEULE), retire les
//     PDF des semaines terminées, range les semaines de plus de deux mois dans « HISTORIQUE » et efface l'historique de
//     plus de 12 mois ;
//   - lot 14 : chaque nuit, et toujours juste avant de publier, il LIT dans le Sheet de l'appli les demandes d'absence
//     ACCEPTÉES par la direction (onglet « Absences suivi » : aucun motif n'y est écrit) et les inscrit dans les semaines,
//     avec leur appellation (Congés, École, Formation, sinon « Absent »). Le journal est dans l'onglet « ABSENCES ».
// Dans Drive, il ne supprime jamais rien pour de bon (corbeille), et ne met à la corbeille que les fichiers qu'il a
// LUI-MÊME déposés (il garde leurs identifiants). Dans le planning, deux choses sont effacées pour de bon, exprès : l'onglet
// d'une semaine de plus de deux mois, une fois ses lignes recopiées et relues dans HISTORIQUE ; et les lignes de plus de
// 12 mois de HISTORIQUE et du journal ABSENCES. Il n'écrit JAMAIS dans le Sheet de l'appli.
//   - lot 17 : le lundi à 7 h, il envoie UN mail, le « point atelier » (Point.gs), à UNE seule adresse — celle du réglage
//     de RÉGLAGES ATELIER (case « adresses qui le reçoivent ») — et seulement si « Point atelier du lundi » vaut « oui » dans RÉGLAGES ATELIER. C'est le seul mail
//     de ce programme : aucun autre destinataire, aucune pièce jointe.
//   - lot 16 C3 : toutes les 10 minutes aussi, il lit la « boîte des commandes » (Boite.gs) : les fichiers déposés par le
//     programme du PC y deviennent des lignes de l'onglet COMMANDES, puis sont rangés dans « traités » (corbeille à 12 mois).
//
// Réglages (Propriétés du script, jamais dans le dépôt) :
//   PLANNING_ID          : identifiant du Sheet « Planning Loué »
//   APPLI_SHEET_ID       : identifiant du Sheet de l'appli (lu seulement : onglet Chantiers)
//   DOSSIER_PLANNING_ID  : identifiant du dossier Drive « Planning » de l'appli (où vont les PDF)
//   DOSSIER_SAUVEGARDE_ID: (facultatif) un AUTRE dossier, où une copie de chaque PDF publié est gardée
//   BOITE_COMMANDES_ID   : (facultatif, lot 16 C3) le dossier « boîte » où le programme du PC dépose les fichiers « commande » et « arc »
//   BOITE_TRAITES_ID     : (facultatif, lot 16 C3) le dossier où ces fichiers sont rangés une fois lus. Les DEUX vides : la boîte est éteinte
// Les règles (calculs) sont dans Regles.gs ; l'écriture de l'affiche dans Affiche.gs.
// ═══════════════════════════════════════════════════════════════════════════════
const PUB_PROP = { planning: 'PLANNING_ID', appli: 'APPLI_SHEET_ID', dossier: 'DOSSIER_PLANNING_ID', sauvegarde: 'DOSSIER_SAUVEGARDE_ID', etat: 'PUB_ETAT' };
const PUB_SEMAINES_DEVANT = 5;            // on publie de la semaine en cours à 5 semaines devant
const PUB_ESSAIS_MAX = 3;                 // après 3 échecs, la case est décochée (pas d'essai sans fin)
const PUB_GARDER_JOURS = 63;              // une semaine reste deux mois dans le Sheet, puis va dans HISTORIQUE
const PUB_HISTORIQUE_JOURS = 365;         // l'historique est effacé au bout de 12 mois (données personnelles)
const PUB_APPLI_JOURS = 70;               // lignes gardées dans l'onglet APPLI (l'appli y reconnaît les coupures)
const PUB_APPLI_TITRES = ['Sorte', 'Lundi', 'Compte', 'N° du chantier', 'Publié le', '', 'À voir (écrit par le programme)', ''];
const PUB_HISTO_TITRES = ['Lundi', 'Équipe', 'Nom'].concat(PL_JOURS);
// Lot 14 : l'onglet de l'appli où sont les demandes d'absence et leur état (lu seulement), et le journal tenu dans le planning
const PUB_ABS_APPLI = 'Absences suivi';
const PUB_ABS_COL = { numero: 0, compte: 2, demandeur: 3, du: 5, au: 6, duree: 7, libelle: 8, etat: 9, decidee: 10 };
const PUB_ABS_JAMAIS_VUE_JOURS = 14;      // une demande acceptée depuis plus longtemps, absente du journal, n'est pas inscrite toute seule
const PUB_ABS_ACCEPTEE = 'Acceptée';
const PUB_ABS_TITRES = ['Numéro', 'Nom (planning)', 'Du', 'Au', 'Durée', 'Appellation', 'Résultat', 'Jours inscrits', 'Ce qui était écrit', 'Vue le'];
const PUB_ABS_GARDER_JOURS = 365;
// Lot 17 — le point atelier : la propriété de l'adresse, l'heure (de Paris) à partir de laquelle il part le lundi, le nombre de
// jours de rattrapage (lundi, mardi, mercredi : au-delà, il attend le lundi suivant), et les essais par jour
const PUB_POINT = { heure: 7, jours: 3, essaisParJour: 3 };
var PUB_HORLOGE_ = null;                  // remplacée dans les tests

function pubMaintenant_() { return typeof PUB_HORLOGE_ === 'function' ? PUB_HORLOGE_() : Date.now(); }
function pubAujourdhui_() { return Utilities.formatDate(new Date(pubMaintenant_()), 'Europe/Paris', 'yyyy-MM-dd'); }
// « 20/11 à 16 h 10 »
function pubQuand_() {
  const d = new Date(pubMaintenant_()), f = x => Utilities.formatDate(d, 'Europe/Paris', x);
  return f('dd/MM') + ' à ' + Number(f('HH')) + ' h ' + f('mm');
}
function pubProp_(nom) { return String(PropertiesService.getScriptProperties().getProperty(nom) || '').trim(); }
// L'état gardé d'un passage à l'autre : { semaines: { lundi: { fichier, empreinte, publieLe } }, echecs: { lundi: n }, nuit: 'AAAA-MM-JJ' }
function pubEtat_() {
  let e = {};
  try { e = JSON.parse(PropertiesService.getScriptProperties().getProperty(PUB_PROP.etat) || '{}') || {}; } catch (x) { e = {}; }
  e.semaines = e.semaines || {}; e.echecs = e.echecs || {};
  return e;
}
function pubGarderEtat_(e) { PropertiesService.getScriptProperties().setProperty(PUB_PROP.etat, JSON.stringify(e)); }
function pubMessage_(err) { return String(err && err.message ? err.message : err).slice(0, 140); }
function pubOngletsSemaine_(ss) {
  return ss.getSheets().map(sh => ({ sh: sh, lundi: plLundiDeNom_(sh.getName()) })).filter(x => x.lundi).sort((a, b) => (a.lundi < b.lundi ? -1 : 1));
}
function pubLireOnglet_(sh) {
  const nb = sh.getLastRow();
  return nb >= PL_S.lig1 ? plLireSemaine_(pubValeursSemaine_(sh, nb)) : null;
}
// Les valeurs d'un onglet de semaine. La date du lundi (colonne H, ligne 1) rendue comme une DATE par Google (un onglet créé
// avant la correction du 08/12/2026) est relue comme le texte attendu, dans le fuseau du Sheet.
function pubValeursSemaine_(sh, nb) {
  const valeurs = sh.getRange(1, 1, nb, PL_S.nbCol).getValues();
  plRemettreLundi_(valeurs, d => {
    let fuseau = 'Europe/Paris';
    try { fuseau = sh.getParent().getSpreadsheetTimeZone() || fuseau; } catch (err) { /* fuseau par défaut */ }
    return Utilities.formatDate(d, fuseau, 'yyyy-MM-dd');
  });
  return valeurs;
}
// Les listes du planning (chantiers, véhicules, autres cas)
function pubListes_(ss) {
  const sh = ss.getSheetByName(PL_ONGLETS.listes);
  if (!sh) throw new Error('onglet ' + PL_ONGLETS.listes + ' absent du planning');
  const n = Math.min(PL_L.max, Math.max(0, sh.getLastRow() - PL_L.lig1 + 1));
  const v = n ? sh.getRange(PL_L.lig1, 1, n, PL_L.nbCol).getValues() : [];
  const chantiers = v.map(r => ({ numero: plTexte_(r[PL_L.colNumero - 1]), nom: plTexte_(r[PL_L.colNom - 1]), court: plTexte_(r[PL_L.colCourt - 1]) })).filter(c => c.numero);
  const vehicules = v.map(r => ({ nom: plTexte_(r[PL_L.colVehicule - 1]), couleur: plTexte_(r[PL_L.colCouleur - 1]) })).filter(x => x.nom);
  const casLus = v.map(r => plTexte_(r[PL_L.colCas - 1])).filter(Boolean), cas = casLus.length ? casLus : PL_CAS;
  const taches = v.map(r => plTexte_(r[PL_L.colTache - 1])).filter(Boolean);
  return { sh: sh, chantiers: chantiers, vehicules: vehicules, cas: cas, index: plIndex_(chantiers, cas, taches),
    demande: n ? v[0][PL_L.colEtat - 1] === true : false };
}

// ══════════════════════════════════════════════════════════
// TOUTES LES 10 MINUTES
// ══════════════════════════════════════════════════════════
function passagePublication() {
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(1000)) return 'occupé';
  try { return pubPassage_(); }
  finally { verrou.releaseLock(); }
}
function pubPassage_() {
  const id = pubProp_(PUB_PROP.planning);
  if (!id) return 'pas réglé';
  const ss = SpreadsheetApp.openById(id), etat = pubEtat_();
  const lundiCourant = plLundi_(pubAujourdhui_()), dernier = plDecaler_(lundiCourant, PUB_SEMAINES_DEVANT * 7);
  let listes = null, absencesVues = false;
  const bilan = [];
  pubOngletsSemaine_(ss).forEach(x => {
    const ligne = x.sh.getRange(PL_S.ligPublier, PL_S.colCase, 1, 2).getValues()[0];
    const coche = ligne[0] === true, connue = etat.semaines[x.lundi];
    if (!coche && !connue) return;                           // rien de demandé, jamais publiée : l'onglet n'est même pas lu
    // Cochée trop loin devant : on le dit (une case qui reste cochée sans un mot ferait croire que ça va venir)
    if (coche && x.lundi > dernier) {
      x.sh.getRange(PL_S.ligPublier, PL_S.colCase).setValue(false);
      x.sh.getRange(PL_S.ligPublier, PL_S.colEtat).setValue('⚠ Trop tôt : on ne publie que de la semaine en cours à ' + PUB_SEMAINES_DEVANT + ' semaines devant.');
      bilan.push(x.sh.getName() + ' : trop loin'); return;
    }
    if (coche) listes = listes || pubListes_(ss);            // LISTES n'est lu que s'il y a quelque chose à publier
    // Lot 14 : avant de publier, les absences acceptées sont inscrites (une fois par passage) : le PDF les montre
    if (coche && !absencesVues) { absencesVues = true; try { pubAbsences_(ss); } catch (err) { console.error('Absences :', pubMessage_(err)); } }
    if (coche) bilan.push(x.sh.getName() + ' : ' + pubPublier_(ss, x, etat, listes, lundiCourant));
    else if (x.lundi >= lundiCourant) pubSurveiller_(x, etat, plTexte_(ligne[1]));
  });
  // La liste des chantiers, demandée « maintenant » par la case de l'onglet LISTES
  const shListes = ss.getSheetByName(PL_ONGLETS.listes);
  const li = shListes ? { sh: shListes, demande: listes ? listes.demande : shListes.getRange(PL_L.lig1, PL_L.colEtat).getValue() === true } : null;
  if (li && li.demande) {
    let r = '';
    const sortie = {};
    try { r = pubListe_(ss, sortie); } catch (err) { r = '⚠ ' + pubMessage_(err); }      // l'échec est écrit dans la case d'état de la liste
    bilan.push('liste : ' + r);
    li.sh.getRange(PL_L.lig1, PL_L.colEtat).setValue(false);
    // (planning 1.20) les conducteurs ont changé : la grille de PRÉVISION ATELIER les montre tout de suite (colonne Cdt)
    if (sortie.conducteurs && sortie.conducteurs.change) pubMontrerConducteurs_(ss);
  }
  // Lot 16 C3 : la boîte des commandes (Boite.gs), éteinte tant que ses deux propriétés sont vides. Une panne de la boîte ne
  // touche pas à la publication : elle est seulement dite dans le bilan du passage.
  try { const b = typeof btgPassage_ === 'function' ? btgPassage_(ss, pubAujourdhui_(), pubMaintenant_()) : ''; if (b) bilan.push('boîte : ' + b); }
  catch (err) { console.error('Boîte des commandes :', pubMessage_(err)); bilan.push('boîte : ⚠ ' + pubMessage_(err)); }
  // Planning 1.9 : une série créée (ou annulée) par l'appli apparaît toute seule dans PRÉVISION ATELIER. Une panne ici ne touche
  // pas à la publication : elle est seulement dite dans le bilan du passage.
  try { const a = pubAtelier_(ss, etat); if (a) bilan.push('atelier : ' + a); }
  catch (err) { console.error('Atelier :', pubMessage_(err)); bilan.push('atelier : ⚠ ' + pubMessage_(err)); }
  pubGarderEtat_(etat);
  // Lot 17 : le point atelier du lundi. Une étape À PART, après que l'état des publications est gardé : elle ne peut ni
  // empêcher une publication, ni la faire oublier.
  const point = pubPoint_(ss, etat, false);
  if (point) bilan.push(point);
  return bilan.length ? bilan.join(' ; ') : 'rien à faire';
}

// PLANNING 1.9 — LE REGISTRE A-T-IL CHANGÉ SANS FRAPPE ? L'appli écrit dans SÉRIES (une série créée, annulée) sans que personne
// tape dans le Sheet : rien ne relançait le calcul avant la nuit. À chaque passage, pagAJour_ compare (deux lectures) les séries
// ouvertes du registre à ce que montre PRÉVISION ATELIER. Si la grille n'est pas à jour, le calcul des états et des commandes est
// relancé, et la grille redessinée. PLACEMENTS À VENIR est seulement LU (une saisie du planning peut y écrire au même instant).
// PLANNING 1.12 — LE DESSIN EST CONTRÔLÉ. Avant, la signature du registre était retenue AVANT le calcul : si la grille n'était
// pas redessinée (une ligne ajoutée au même instant, une panne), ce registre-là n'était plus jamais réessayé, sans un mot. Maintenant
// la comparaison est refaite APRÈS le dessin ; si la grille ne dit toujours pas le registre, le passage suivant réessaie —
// PUB_ATELIER_ESSAIS fois au plus pour un même registre (les déclencheurs d'un compte gratuit n'ont que 90 minutes par jour) —, et
// la raison est gardée : dans l'état (« verifierPublication » la montre) et dans la case I1 de PLACEMENTS À VENIR (« Vérifier
// l'atelier » la montre).
// Rend '' quand il n'y a rien à faire.
const PUB_ATELIER_ESSAIS = 3;
function pubAtelier_(ss, etat) {
  if (typeof pagAJour_ !== 'function') return '';
  const a = pagAJour_(ss);
  const reparee = () => { delete etat.atelier; delete etat.atelierEssais; if (etat.atelierPanne) { delete etat.atelierPanne; pubAtelierDire_(ss, ''); } };
  if (!a || a.ok) { reparee(); return ''; }
  const essais = etat.atelier === a.signature ? (etat.atelierEssais || 1) : 0;
  if (essais >= PUB_ATELIER_ESSAIS) return '';
  etat.atelier = a.signature; etat.atelierEssais = essais + 1;
  const aujourdhui = pubAujourdhui_(), r = srgCalculer_(ss, aujourdhui, { memoireLue: true });
  try { cdgCalculer_(ss, aujourdhui); } catch (err) { console.error('Atelier, commandes :', pubMessage_(err)); }
  if (!r) return 'pas installé';
  let b = null;
  try { SpreadsheetApp.flush(); b = pagAJour_(ss); } catch (err) { console.error('Atelier, contrôle :', pubMessage_(err)); }
  if (b && b.ok) { reparee(); return 'prévision redessinée' + (a.manquantes.length ? ' (' + a.manquantes.length + ' série(s) arrivée(s) : ' + a.manquantes.slice(0, 5).join(', ') + ')' : ''); }
  // (relecture du 12/12) SÉRIES a changé pendant le dessin (une série ajoutée par l'appli au même moment) : ce n'est pas une panne,
  // le passage suivant refait la grille sans compter d'essai
  if (b && b.signature && b.signature !== a.signature) { delete etat.atelier; delete etat.atelierEssais; return 'prévision redessinée ; ' + SR_ONGLETS.series + ' a changé pendant le dessin : le passage suivant la refait'; }
  const raison = r.pasDessine || (b && b.manquantes.length ? b.manquantes.length + ' série(s) toujours absente(s) après le dessin (' + b.manquantes.slice(0, 5).join(', ') + ')'
    : 'après le dessin, la grille ne dit toujours pas la même chose que ' + SR_ONGLETS.series);
  const panne = Utilities.formatDate(new Date(pubMaintenant_()), 'Europe/Paris', 'dd/MM HH:mm') + ' — ' + raison + ' (essai ' + (essais + 1) + ' sur ' + PUB_ATELIER_ESSAIS + ')';
  etat.atelierPanne = panne;
  pubAtelierDire_(ss, panne);
  if (!r.attend) console.error('Atelier, grille pas à jour :', panne);      // (la disposition d'avant : attendu juste après un collage, pas une panne)
  return '⚠ grille pas à jour : ' + raison;
}
function pubMontrerConducteurs_(ss) {
  try { if (typeof srgCalculer_ === 'function') { const r = srgCalculer_(ss, pubAujourdhui_(), { memoireLue: true }); return !(r && r.pasDessine); } return true; }
  catch (err) { console.error('Atelier, conducteurs :', pubMessage_(err)); return false; }
}
function pubAtelierDire_(ss, texte) {
  try {
    const sh = ss.getSheetByName(PA_ONGLETS.memoire);
    if (!sh) return;
    if (sh.getMaxColumns() < PA_M.colPanne) { if (!texte) return; sh.insertColumnsAfter(sh.getMaxColumns(), PA_M.colPanne - sh.getMaxColumns()); }
    sh.getRange(1, PA_M.colPanne).setNumberFormat('@').setValue(texte);
  } catch (err) { console.error('Atelier, panne à noter :', pubMessage_(err)); }
}

// Publier UNE semaine. Rend 'publiée', ou la raison pour laquelle elle ne l'est pas. Ne lève jamais d'erreur.
function pubPublier_(ss, x, etat, listes, lundiCourant) {
  const sh = x.sh;
  const dire = t => { sh.getRange(PL_S.ligPublier, PL_S.colEtat).setValue(t); };
  const decocher = () => { sh.getRange(PL_S.ligPublier, PL_S.colCase).setValue(false); };
  if (x.lundi < lundiCourant) { decocher(); dire('⚠ Semaine passée : elle n’est pas publiée.'); return 'semaine passée'; }
  let s = null, valeurs = [];
  try { const nb = sh.getLastRow(); valeurs = nb >= 1 ? pubValeursSemaine_(sh, nb) : []; s = nb >= PL_S.lig1 ? plLireSemaine_(valeurs) : null; } catch (err) { s = null; }
  if (!s || s.lundi !== x.lundi) {
    decocher(); dire('⚠ Onglet illisible, pas publié : ' + (plPourquoiIllisible_(valeurs) || 'il ne porte pas le nom de sa semaine') + '.');
    return 'illisible';
  }
  try {
    const nom = plNomFichier_(s.lundi);
    // Ce qui est publié est lu comme « Vérifier la semaine » le lirait (une saisie collée, pas encore complétée) ; l'onglet n'est pas modifié
    const lu = { lundi: s.lundi, pose: s.pose.map(g => ({ nom: g.nom, vehicule: g.vehicule, vehiculesJour: g.vehiculesJour, jours: g.jours.map(j => plCompleter_(j, listes.index)) })),
      atelier: s.atelier.map(g => ({ nom: g.nom, jours: g.jours.map(j => plCompleterAtelier_(j, listes.index)) })) };
    const pdf = pubPdf_(plAffiche_(lu, listes.index), listes.vehicules, nom, listes.index);
    const nouveau = DriveApp.getFolderById(pubProp_(PUB_PROP.dossier)).createFile(pdf);
    const ancien = etat.semaines[s.lundi] ? etat.semaines[s.lundi].fichier : '';
    const quand = pubQuand_();
    etat.semaines[s.lundi] = { fichier: nouveau.getId(), empreinte: plEmpreinte_(plContenu_(s)), publieLe: quand };
    delete etat.echecs[s.lundi];
    pubGarderEtat_(etat);                                    // noté tout de suite : ce fichier est à nous
    if (ancien && ancien !== nouveau.getId()) pubCorbeille_(ancien);
    pubEcrireAppli_(ss, lu, quand, listes);
    pubSauvegarde_(pdf, nom);
    decocher(); dire('Publié le ' + quand);
    return 'publiée';
  } catch (err) {
    const n = (etat.echecs[x.lundi] || 0) + 1;
    console.error('Publication de ' + sh.getName() + ' :', pubMessage_(err));
    if (n >= PUB_ESSAIS_MAX) {
      delete etat.echecs[x.lundi]; decocher();
      dire('⚠ Publication impossible (' + pubMessage_(err) + '). Dépose le PDF à la main (voir le guide), ou recoche « Publier » plus tard.');
    } else {
      etat.echecs[x.lundi] = n;
      dire('⚠ Pas encore publié (' + pubMessage_(err) + ') : nouvel essai dans 10 minutes.');
    }
    return 'échec';
  }
}
// Une semaine publiée a-t-elle changé depuis ? La case d'état le dit (les gars voient encore l'ancienne version).
function pubSurveiller_(x, etat, etatAffiche) {
  let s = null;
  try { s = pubLireOnglet_(x.sh); } catch (err) { return; }
  if (!s) return;
  const connue = etat.semaines[x.lundi], change = plEmpreinte_(plContenu_(s)) !== connue.empreinte, signale = etatAffiche.indexOf('⚠ Modifié') === 0;
  if (change && !signale) x.sh.getRange(PL_S.ligPublier, PL_S.colEtat).setValue('⚠ Modifié depuis la publication du ' + connue.publieLe + ' : les gars voient encore l’ancienne version. Recoche « Publier ».');
  if (!change && signale) x.sh.getRange(PL_S.ligPublier, PL_S.colEtat).setValue('Publié le ' + connue.publieLe);
}
// Le PDF de l'affiche compacte : écrite dans un classeur provisoire (mis à la corbeille ensuite), exportée en A4 paysage.
// D'abord par l'adresse d'export (non garantie par Google) ; si elle échoue, par la méthode officielle (getAs), moins bien cadrée.
function pubPdf_(affiche, vehicules, nom, index) {
  const tmp = SpreadsheetApp.create('Planning (provisoire) ' + nom);
  try {
    const sh = tmp.getSheets()[0];
    plEcrireAffiche_(sh, affiche, vehicules, index);
    SpreadsheetApp.flush();
    let pdf = null;
    try {
      const rep = UrlFetchApp.fetch(plAdresseExport_(tmp.getId(), sh.getSheetId(), 'A4'),
        { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
      if (rep.getResponseCode() === 200 && String(rep.getBlob().getContentType()).indexOf('pdf') > -1) pdf = rep.getBlob();
    } catch (err) { console.error('Export par adresse refusé :', pubMessage_(err)); }
    if (!pdf) pdf = DriveApp.getFileById(tmp.getId()).getAs('application/pdf');
    return pdf.setName(nom + '.pdf');
  } finally {
    try { DriveApp.getFileById(tmp.getId()).setTrashed(true); } catch (err) { console.error('Classeur provisoire non retiré :', pubMessage_(err)); }
  }
}
function pubCorbeille_(idFichier) {
  try { DriveApp.getFileById(idFichier).setTrashed(true); return true; }
  catch (err) { console.error('Ancien PDF non retiré :', pubMessage_(err)); return false; }
}
// Une copie du PDF dans un AUTRE dossier (facultatif) ; jamais dans le dossier « Planning » : elle serait montrée aux gars
function pubSauvegarde_(pdf, nom) {
  const id = pubProp_(PUB_PROP.sauvegarde);
  if (!id || id === pubProp_(PUB_PROP.dossier)) return;
  try { DriveApp.getFolderById(id).createFile(pdf.copyBlob().setName(nom + ' (publié le ' + pubAujourdhui_() + ').pdf')); }
  catch (err) { console.error('Copie de sauvegarde non faite :', pubMessage_(err)); }
}

// ── L'onglet APPLI : lu par l'appli (jamais par les gars). Ligne 1 = titres ; H1 = une marque qui change à chaque publication. ──
function pubIso_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime())) return Utilities.formatDate(v, 'Europe/Paris', 'yyyy-MM-dd');
  return plTexte_(v);
}
function pubEcrireAppli_(ss, s, quand, listes) {
  let sh = ss.getSheetByName(PL_ONGLETS.appli);
  if (!sh) sh = ss.insertSheet(PL_ONGLETS.appli, ss.getSheets().length);
  const salaries = ss.getSheetByName(PL_ONGLETS.salaries);
  const lignesSal = salaries && salaries.getLastRow() >= 2 ? salaries.getRange(2, 1, salaries.getLastRow() - 1, 4).getValues() : [];
  const c = plComptes_(lignesSal);
  const n = Math.max(0, sh.getLastRow() - 1), limite = plDecaler_(pubAujourdhui_(), -PUB_APPLI_JOURS);
  const gardees = (n ? sh.getRange(2, 1, n, 5).getValues() : [])
    .map(r => [plTexte_(r[0]), pubIso_(r[1]), plTexte_(r[2]), plTexte_(r[3]), plTexte_(r[4])])
    .filter(r => (r[0] === 'SEMAINE' || r[0] === 'PLANIFIE') && plEstIso_(r[1]) && r[1] !== s.lundi && r[1] >= limite);
  const lignes = gardees.concat(plLignesAppli_([{ semaine: s, publieLe: quand }], c.comptes, listes.index))
    .sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : (a[0] === 'SEMAINE' ? -1 : b[0] === 'SEMAINE' ? 1 : 0)));
  const titres = PUB_APPLI_TITRES.slice(); titres[7] = String(pubMaintenant_());
  if (n) sh.getRange(2, 1, n, 5).clearContent();
  sh.getRange(1, 1, Math.max(2, lignes.length + 1), 5).setNumberFormat('@');
  sh.getRange(1, 1, 1, 8).setValues([titres]);
  if (lignes.length) sh.getRange(2, 1, lignes.length, 5).setValues(lignes);
  // « À voir » : ce que le programme n'a pas pu rattacher (colonne G, sous le titre)
  sh.getRange(2, 7, 30, 1).clearContent();
  if (c.problemes.length) sh.getRange(2, 7, Math.min(30, c.problemes.length), 1).setValues(c.problemes.slice(0, 30).map(p => [p]));
  return lignes.length;
}

// ══════════════════════════════════════════════════════════
// LOT 17 — LE POINT ATELIER DU LUNDI (le seul mail de ce programme)
// ══════════════════════════════════════════════════════════
// Ceux qui le reçoivent : la case « adresses qui le reçoivent » de RÉGLAGES ATELIER (1 à 5 adresses, séparées par des virgules ;
// décision de Franck du 09/12/2026). Elles ne sont jamais écrites dans le journal ni dans le code. Une case vide : rien ne part.
function pubPointAdresses_(ss) { const d = pvgReglages_(ss).destinataires || { adresses: [], refusees: 0 }; return d; }
// Décide s'il faut envoyer le point, et l'envoie. Rend '' (rien à faire) ou un mot pour le bilan. Ne lève jamais d'erreur.
//   - il part le lundi à partir de 7 h (heure de Paris), au premier passage ; si le programme n'a pas tourné, il est rattrapé
//     jusqu'au mercredi ; UNE seule fois par semaine (etat.point.semaine) ;
//   - l'essai est noté et GARDÉ avant l'envoi, « parti » est gardé juste après : une panne au milieu ne le fait pas repartir
//     toutes les 10 minutes (3 essais par jour, au plus) ;
//   - force (la fonction envoyerPointAtelier, lancée à la main) : envoie tout de suite, sans regarder ni le jour, ni le réglage,
//     ni les essais ; l'objet commence par « [ESSAI] » et la semaine n'est pas marquée comme faite.
function pubPoint_(ss, etat, force) {
  const p = etat.point = etat.point || {};
  try {
    if (typeof ptgPoint_ !== 'function' || typeof pvgReglages_ !== 'function') return '';
    const aujourdhui = pubAujourdhui_(), lundi = plLundi_(aujourdhui), code = plNomOnglet_(lundi);
    if (!force) {
      if (p.semaine === code) return '';
      const rang = Math.round((plDate_(aujourdhui) - plDate_(lundi)) / 86400000);            // 0 = lundi
      const heure = Number(Utilities.formatDate(new Date(pubMaintenant_()), 'Europe/Paris', 'HH'));
      if (rang >= PUB_POINT.jours || (rang === 0 && heure < PUB_POINT.heure)) return '';
      if (p.essaisLe === aujourdhui && p.essais >= PUB_POINT.essaisParJour) return '';
      if (!pvgReglages_(ss).point) return '';
    }
    const adresses = pubPointAdresses_(ss).adresses;
    if (!adresses.length) {
      const dit = '⚠ pas envoyé : la case des adresses du point du lundi (onglet ' + SR_ONGLETS.reglages + ') est vide ou illisible';
      if (p.dernier !== dit) { p.dernier = dit; pubGarderEtat_(etat); }
      return 'point atelier : adresse absente';
    }
    const point = ptgPoint_(ss, aujourdhui);
    if (!point) return force ? 'point atelier : les séries d’atelier ne sont pas installées' : '';
    const notes = point.notes.slice();
    if (etat.nuit !== aujourdhui) notes.push('Attention : le passage de la nuit n’a pas tourné aujourd’hui (dernier : ' + (etat.nuit || 'jamais') + '). Les états des séries peuvent dater.');
    notes.push('Pour ne plus recevoir ce point : onglet RÉGLAGES ATELIER, « Point atelier du lundi » → non.');
    const m = ptTexte_(point, { lien: ss.getUrl(), notes: notes });
    if (!force) { p.essais = p.essaisLe === aujourdhui ? (p.essais || 0) + 1 : 1; p.essaisLe = aujourdhui; pubGarderEtat_(etat); }
    MailApp.sendEmail({ to: adresses.join(','), subject: (force ? '[ESSAI] ' : '') + m.objet, body: m.corps });
    if (!force) p.semaine = code;
    p.dernier = (force ? 'essai envoyé le ' : 'envoyé le ') + pubQuand_();
    pubGarderEtat_(etat);
    return 'point atelier : ' + (force ? 'essai envoyé' : 'envoyé');
  } catch (err) {
    console.error('Point atelier :', pubMessage_(err));
    try { p.dernier = '⚠ pas envoyé le ' + pubQuand_() + ' (' + pubMessage_(err) + ')'; pubGarderEtat_(etat); } catch (x) { /* l'état sera gardé au prochain passage */ }
    return 'point atelier : ⚠ ' + pubMessage_(err);
  }
}
// À lancer À LA MAIN dans l'éditeur : envoie le point tout de suite, à l'adresse du réglage (pour l'essayer sans attendre lundi).
function envoyerPointAtelier() {
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(30000)) return 'occupé';
  try {
    const id = pubProp_(PUB_PROP.planning);
    if (!id) return 'pas réglé';
    const r = pubPoint_(SpreadsheetApp.openById(id), pubEtat_(), true) || 'point atelier : pas disponible dans ce programme';
    Logger.log(r);
    return r;
  } finally { verrou.releaseLock(); }
}

// ══════════════════════════════════════════════════════════
// CHAQUE NUIT
// ══════════════════════════════════════════════════════════
function passageDeNuit() {
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(30000)) return 'occupé';
  try { return pubNuit_(); }
  finally { verrou.releaseLock(); }
}
function pubNuit_() {
  const id = pubProp_(PUB_PROP.planning);
  if (!id) return 'pas réglé';
  const ss = SpreadsheetApp.openById(id), etat = pubEtat_(), aujourdhui = pubAujourdhui_(), lundiCourant = plLundi_(aujourdhui);
  const bilan = [];
  // Chaque étape est indépendante : une panne de l'une n'empêche pas les autres
  const etape = (nom, f) => { try { bilan.push(nom + ' : ' + f()); } catch (err) { console.error(nom + ' :', pubMessage_(err)); bilan.push(nom + ' : ⚠ ' + pubMessage_(err)); } };
  etape('liste des chantiers', () => pubListe_(ss));
  etape('absences', () => pubAbsences_(ss));
  etape('PDF des semaines terminées', () => pubRetirerTerminees_(etat, lundiCourant));
  etape('historique', () => pubRanger_(ss, etat, aujourdhui));
  etape('journal des absences', () => pubPurgerAbsences_(ss, aujourdhui));
  // Lot 16 : le calcul des états des séries d'atelier (le même que dans le planning), et le masquage des séries faites depuis 7 jours
  // Planning 1.31 : la nuit, les séries faites sont d'abord rangées sous les autres (le calcul qui suit remasque les lignes)
  etape('rangement des séries', () => { const x = typeof srgRanger_ === 'function' ? srgRanger_(ss) : null; return !x ? 'pas installées' : (x.pourquoi || x.rangees + ' ligne(s) déplacée(s)'); });
  etape('séries d’atelier', () => { const r = srgCalculer_(ss, aujourdhui, { masquer: true }); return r ? r.ecrites + ' cellule(s), ' + r.masquees + ' masquée(s)' + (r.remarques.length ? ', ' + r.remarques.length + ' remarque(s)' : '') : 'pas installées'; });
  // Lot 16 C : le suivi des commandes (alertes « en retard », « ARC manquant », « à envoyer » ; masquage des lignes anciennes)
  // Planning 1.9 : la nuit, les commandes reçues sont d'abord rangées sous les commandes en cours
  etape('rangement des commandes', () => { const x = cdgRanger_(ss); return !x ? 'pas installées' : (x.pourquoi || x.rangees + ' ligne(s) déplacée(s)'); });
  etape('commandes d’atelier', () => { const r = cdgCalculer_(ss, aujourdhui, { masquer: true }); return r ? r.ecrites + ' cellule(s), ' + r.masquees + ' masquée(s)' + (r.remarques.length ? ', ' + r.remarques.length + ' remarque(s)' : '') : 'pas installées'; });
  // Planning 1.3 : l'ordre des onglets, les onglets masqués (jamais supprimés), les couleurs, la page d'accueil
  etape('onglets', () => (typeof oggRanger_ === 'function' ? ogTexte_(oggRanger_(ss, aujourdhui)) : 'pas installé'));
  etat.nuit = aujourdhui;
  pubGarderEtat_(etat);
  return bilan.join(' ; ');
}

// SEULE fonction qui ouvre le Sheet de l'appli, et elle ne fait que LIRE (un test le vérifie) : les lignes d'un onglet, sans
// sa ligne de titres. facultatif : un onglet absent rend une liste vide au lieu d'une erreur.
// infos (facultatif) : reçoit { classeur, titres, affiches } — le nom du classeur lu, ses titres, et les valeurs telles qu'affichées
function pubLireAppli_(onglet, nbCol, facultatif, infos) {
  const id = pubProp_(PUB_PROP.appli);
  if (!id) throw new Error('réglage ' + PUB_PROP.appli + ' absent');
  const classeur = SpreadsheetApp.openById(id), sh = classeur.getSheetByName(onglet);
  if (!sh) { if (facultatif) return []; throw new Error('onglet ' + onglet + ' absent du Sheet de l’appli'); }
  const n = sh.getLastRow() - 1;
  if (infos) {
    infos.classeur = classeur.getName();
    infos.titres = sh.getRange(1, 1, 1, nbCol).getValues()[0].map(plTexte_);
    infos.affiches = n > 0 ? sh.getRange(2, 1, n, nbCol).getDisplayValues() : [];
  }
  return n > 0 ? sh.getRange(2, 1, n, nbCol).getValues() : [];
}
// La liste des chantiers : recopiée depuis l'onglet Chantiers du Sheet de l'appli.
// (planning 1.20) Le conducteur (4e colonne) : si la valeur lue est vide alors que la case affiche un nom, c'est l'affichage qui sert.
function pubLireChantiersAppli_(infos) {
  const i = infos || {}, lignes = pubLireAppli_('Chantiers', 6, false, i);
  return lignes.map((r, k) => { if (plTexte_(r[3])) return r; const x = r.slice(); const a = plTexte_((i.affiches[k] || [])[3]);
    x[3] = /^#|^(chargement|loading)/i.test(a) ? '' : a; return x; });
}
// (planning 1.20) LES CONDUCTEURS, colonne P de LISTES : une étape À PART, qui ne dépend plus de l'écriture de la liste. Chaque ligne de
// LISTES est retrouvée par le N° du chantier (à défaut son nom) ; ce qui est écrit est RELU. Rien n'est effacé si aucun conducteur
// n'est lu (anciens = { « N°|nom » : conducteur } d'avant la réécriture de la liste : chacun est remis en face de SON chantier). Rend { lus, ecrits, change, probleme } : « probleme » dit à Franck ce qui bloque (avant, une panne ici ne se voyait nulle part).
function pubCleLigne_(r) { return plCleNumero_(r[0]) + '|' + plNorm_(r[1]); }      // une ligne de LISTES : son N° et son nom
function pubConducteurs_(ss, lignesAppli, infos, anciens) {
  const li = ss.getSheetByName(PL_ONGLETS.listes), r = { lus: 0, ecrits: 0, change: false, probleme: '' };
  const ou = 'l’onglet Chantiers (4e colonne' + (infos && infos.titres && infos.titres[3] ? ' « ' + infos.titres[3].slice(0, 25) + ' »' : '') + ') du classeur « ' + ((infos && infos.classeur) || '?') + ' »';
  // (planning 1.21) le N° vient de sa colonne, à défaut du début du nom (« 901-… ») : sa colonne vide écartait tous les chantiers.
  // Un chantier « Terminé » ne donne pas son conducteur à un autre.
  const tous = (lignesAppli || []).map(l => { const d = plDecoupeChantier_(l[0], l[4]); return { cle: plCleNumero_(d.numero), nom: d.nom, cdt: plTexte_(l[3]), termine: plTexte_(l[2]) === 'Terminé' }; }).filter(x => x.nom);
  const actifs = tous.filter(x => !x.termine);
  r.lus = actifs.filter(x => x.cdt).length;
  // Le conducteur d'une ligne de LISTES : par le N° ; deux chantiers du même N° : le nom tranche (sauf s'ils ont le même conducteur) ;
  // dans le doute, aucun. N° inconnu de l'appli : par le nom exact.
  const trouver = (numero, nom) => {
    const k = plCleNumero_(numero), net = plDecoupeChantier_(nom, numero).nom, memes = k ? actifs.filter(x => x.cle === k) : [];
    const proches = k ? tous.filter(x => x.cle === k && plMemeNom_(x.nom, net)) : [];
    if (proches.length && proches.every(x => x.termine)) return '';      // cette ligne est le chantier « Terminé », pas son voisin de N°
    if (memes.length === 1) return memes[0].cdt;
    if (memes.length) {
      const exacts = memes.filter(x => plNorm_(x.nom) === plNorm_(net)), l = exacts.length ? exacts : memes.filter(x => plMemeNom_(x.nom, net)), q = l.length ? l : memes;
      return q.every(x => x.cdt === q[0].cdt) ? q[0].cdt : '';
    }
    const n = actifs.filter(x => x.cdt && plNorm_(x.nom) === plNorm_(net));
    return n.length && n.every(x => x.cdt === n[0].cdt) ? n[0].cdt : '';
  };
  if (!r.lus) r.probleme = 'aucun conducteur lu dans ' + ou;
  if (!r.lus && !anciens) return r;
  try {
    const n = Math.min(PL_L.max, Math.max(0, li.getLastRow() - PL_L.lig1 + 1)), P = PL_L.colConducteur;
    if (!n) { r.probleme = r.probleme || 'LISTES n’a aucun chantier'; return r; }
    if (li.getMaxColumns() < P) li.insertColumnsAfter(li.getMaxColumns(), P - li.getMaxColumns());
    const chantiers = li.getRange(PL_L.lig1, PL_L.colNumero, n, 2).getValues(), avant = li.getRange(PL_L.lig1, P, n, 1).getValues();
    // rien trouvé dans l'appli : le conducteur déjà écrit en face de CE chantier reste (jamais effacé)
    let trouves = 0;
    const voulus = chantiers.map((c, i) => {
      const t = r.lus ? trouver(c[0], c[1]) : '';
      if (t) { trouves++; return t; }
      return plTexte_(c[0]) || plTexte_(c[1]) ? (anciens ? anciens[pubCleLigne_(c)] || '' : plTexte_(avant[i][0])) : '';
    });
    r.ecrits = voulus.filter(Boolean).length;
    if (!r.ecrits && !r.lus) return r;
    if (r.lus && !trouves) r.probleme = r.lus + ' conducteur(s) lu(s) dans ' + ou + ', mais aucun ne correspond à un chantier de LISTES (N° ou nom)';
    if (!r.ecrits) return r;
    r.change = voulus.some((v, i) => v !== plTexte_(avant[i][0]));
    li.getRange(1, P).setValue('Conducteur (écrit par le programme)');
    if (r.change) {
      li.getRange(PL_L.lig1, P, n, 1).setValues(voulus.map(v => [v]));
      SpreadsheetApp.flush();
      const relus = li.getRange(PL_L.lig1, P, n, 1).getValues().filter((x, i) => voulus[i] && plTexte_(x[0]) === voulus[i]).length;
      if (relus !== r.ecrits) r.probleme = 'colonne P de LISTES : ' + relus + ' conducteur(s) relu(s) sur ' + r.ecrits + ' écrit(s)';
    }
  } catch (err) { r.change = false; r.probleme = 'colonne P de LISTES pas écrite : ' + pubMessage_(err); }
  return r;
}
// Ce que la case N1 de LISTES dit en plus : ce qui est sorti, et ce qui demande un regard
function pubBilan_(b) {
  const bref = t => t.slice(0, 8).join(', ') + (t.length > 8 ? '… (' + t.length + ')' : '');
  return [['sortis (« Terminé » dans l’appli)', b.partis], ['gardés, mais absents de l’appli', b.inconnus], ['⚠ N° en double dans l’appli, pas ajoutés', b.doubles], ['⚠ déjà dans LISTES sans leur N° (colonne A à corriger)', b.sansLien], ['⚠ chantiers de l’appli sans N° lisible, pas ajoutés', b.illisibles]]
    .map(x => (x[1] && x[1].length ? ' ; ' + x[0] + ' : ' + bref(x[1]) : '')).join('');
}
function pubListe_(ss, sortie) {
  const li = ss.getSheetByName(PL_ONGLETS.listes);
  if (!li) throw new Error('onglet ' + PL_ONGLETS.listes + ' absent du planning');
  const dire = t => { li.getRange(1, PL_L.colEtat).setValue(t); };
  const infos = {}, bilan = {};
  let lus = null, cdtAvant = null;
  // les conducteurs, même si l'écriture de la liste a échoué ; une panne ici ne touche pas la liste, mais elle est DITE (case N1)
  const conducteurs = () => {
    if (!lus) return '';
    const c = pubConducteurs_(ss, lus, infos, cdtAvant || undefined);
    if (sortie) sortie.conducteurs = c;
    if (c.probleme) console.error('liste des chantiers, conducteurs :', c.probleme);
    return c.probleme ? ' ; ⚠ conducteurs : ' + c.probleme : '';
  };
  try {
    const n = Math.min(PL_L.max, Math.max(0, li.getLastRow() - PL_L.lig1 + 1));
    const anciens = (n ? li.getRange(PL_L.lig1, PL_L.colNumero, n, 3).getValues() : []).map(r => ({ numero: r[0], nom: r[1], court: r[2] })).filter(a => plTexte_(a.numero) || plTexte_(a.nom));
    // l'ancien couple chantier → conducteur, relevé AVANT de réécrire la liste (un chantier ajouté décale toutes les lignes)
    if (n && li.getMaxColumns() >= PL_L.colConducteur) {
      const p = li.getRange(PL_L.lig1, PL_L.colConducteur, n, 1).getValues();
      cdtAvant = {};
      li.getRange(PL_L.lig1, PL_L.colNumero, n, 2).getValues().forEach((x, i) => { const k = pubCleLigne_(x), c = plTexte_(p[i][0]); if (c && !cdtAvant[k]) cdtAvant[k] = c; });
    }
    const liste = plListeChantiers_((lus = pubLireChantiersAppli_(infos)), anciens, bilan).slice(0, PL_L.max);
    // Une liste vide alors qu'il y en avait une : c'est une panne de lecture, pas une vraie liste. L'ancienne est gardée.
    if (!liste.length && anciens.length) throw new Error('la liste lue dans l’appli est vide');
    const casLus = (n ? li.getRange(PL_L.lig1, PL_L.colCas, n, 1).getValues() : []).map(r => plTexte_(r[0])).filter(Boolean);
    const choix = plChoix_(plIndex_(liste, casLus.length ? casLus : PL_CAS)).slice(0, PL_L.max);
    // La nouvelle liste est écrite PAR-DESSUS l'ancienne, puis ce qui dépasse est effacé : une panne au milieu ne laisse
    // jamais la liste vide (et les « noms courts » tapés à la main, repris dans la nouvelle liste, ne sont pas perdus)
    li.getRange(PL_L.lig1, PL_L.colNumero, PL_L.max, 4).setNumberFormat('@');
    if (liste.length) li.getRange(PL_L.lig1, PL_L.colNumero, liste.length, 3).setValues(liste.map(c => [c.numero, c.nom, c.court]));
    if (liste.length < PL_L.max) li.getRange(PL_L.lig1 + liste.length, PL_L.colNumero, PL_L.max - liste.length, 3).clearContent();
    if (choix.length) li.getRange(PL_L.lig1, PL_L.colChoix, choix.length, 1).setValues(choix.map(c => [c]));
    if (choix.length < PL_L.max) li.getRange(PL_L.lig1 + choix.length, PL_L.colChoix, PL_L.max - choix.length, 1).clearContent();
    const suite = conducteurs();
    dire('à jour du ' + pubQuand_() + ' (' + liste.length + ' chantiers)' + pubBilan_(bilan) + suite);
    return liste.length + ' chantiers';
  } catch (err) {
    const suite = conducteurs();
    dire('⚠ pas mise à jour le ' + pubQuand_() + ' (' + pubMessage_(err) + ') : l’ancienne liste est gardée' + suite);
    throw err;
  }
}
// Le lundi, les PDF des semaines terminées sortent du dossier « Planning » (corbeille). Seulement ceux que ce programme a déposés.
function pubRetirerTerminees_(etat, lundiCourant) {
  let n = 0;
  Object.keys(etat.semaines).forEach(lundi => {
    const e = etat.semaines[lundi];
    if (lundi >= lundiCourant || !e.fichier) return;
    if (pubCorbeille_(e.fichier)) { e.fichier = ''; n++; }
  });
  // l'état d'une semaine vieille de plus de 3 mois ne sert plus
  Object.keys(etat.semaines).forEach(lundi => { if (lundi < plDecaler_(lundiCourant, -91) && !etat.semaines[lundi].fichier) delete etat.semaines[lundi]; });
  return n + ' retiré(s)';
}
// Les semaines de plus de deux mois vont dans HISTORIQUE (une ligne par gars), puis leur onglet est supprimé ; l'historique
// de plus de 12 mois est effacé. Une semaine n'est supprimée QUE si ses lignes sont bien écrites dans l'historique.
function pubRanger_(ss, etat, aujourdhui) {
  const limite = plDecaler_(aujourdhui, -PUB_GARDER_JOURS), vieux = pubOngletsSemaine_(ss).filter(x => x.lundi < limite);
  let histo = ss.getSheetByName(PL_ONGLETS.historique);
  let rangees = 0, effacees = 0;
  // au plus 4 semaines par nuit (le passage reste court)
  vieux.slice(0, 4).forEach(x => {
    const s = pubLireOnglet_(x.sh);
    if (!s || s.lundi !== x.lundi) return;                                // illisible : laissée en place, à voir par Franck
    if (!histo) { histo = ss.insertSheet(PL_ONGLETS.historique, ss.getSheets().length); histo.getRange(1, 1, 1, PUB_HISTO_TITRES.length).setValues([PUB_HISTO_TITRES]); }
    const lignes = plLignesHistorique_(s);
    if (lignes.length) {
      const debut = Math.max(2, histo.getLastRow() + 1);
      if (histo.getMaxRows() < debut + lignes.length) histo.insertRowsAfter(histo.getMaxRows(), debut + lignes.length - histo.getMaxRows() + 50);
      histo.getRange(debut, 1, lignes.length, PUB_HISTO_TITRES.length).setNumberFormat('@').setValues(lignes);
      SpreadsheetApp.flush();
      const relu = histo.getRange(debut, 1, lignes.length, 3).getValues();
      if (plTexte_(relu[0][0]) !== s.lundi || plTexte_(relu[lignes.length - 1][2]) !== plTexte_(lignes[lignes.length - 1][2])) throw new Error('l’historique n’a pas pu être écrit : la semaine ' + x.sh.getName() + ' est gardée');
    }
    ss.deleteSheet(x.sh);
    rangees++;
  });
  // Effacer l'historique de plus de 12 mois (les lignes sont dans l'ordre des dates : les plus vieilles en haut)
  if (histo && histo.getLastRow() >= 2) {
    const fin = plDecaler_(aujourdhui, -PUB_HISTORIQUE_JOURS);
    const dates = histo.getRange(2, 1, histo.getLastRow() - 1, 1).getValues();
    while (effacees < dates.length && plEstIso_(pubIso_(dates[effacees][0])) && pubIso_(dates[effacees][0]) < fin) effacees++;
    if (effacees) histo.deleteRows(2, effacees);
  }
  return rangees + ' semaine(s) rangée(s), ' + effacees + ' ligne(s) de plus de 12 mois effacée(s)';
}

// ══════════════════════════════════════════════════════════
// INSTALLATION ET VÉRIFICATION (à lancer à la main dans l'éditeur, par le compte de Loué)
// ══════════════════════════════════════════════════════════
// Google laisse maintenant cocher les droits UN PAR UN sur son écran d'autorisation (« granular OAuth consent », 2025) : s'il en
// manque un, le programme tourne quand même et n'échoue qu'à la ligne qui en a besoin (« Vous n'êtes pas autorisé à appeler… »),
// sans rien redemander. Lancée À LA MAIN dans l'éditeur, cette fonction fait revenir l'écran quand un droit manque (l'exécution
// s'arrête là : c'est voulu, il n'y a donc PAS de try/catch autour) ; quand tout est donné, elle ne fait rien.
// Elle n'agit que sur le projet où elle est lancée. Ne jamais l'appeler depuis un réveil ou depuis l'appli (personne pour répondre).
function redemanderAutorisations() {
  if (typeof ScriptApp.requireAllScopes !== 'function' || !ScriptApp.AuthMode) return 'Autorisations Google : ce Google ne sait pas les contrôler (rien n’est redemandé)';
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  return 'Autorisations Google : toutes données';
}
// Vérifie les réglages et dit ce qui manque. N'écrit que dans le planning : les conducteurs (LISTES, colonne P ; planning 1.20) et UNE
// case technique, la version de ce programme
// (planning 1.6 : le programme du planning sait ainsi, sans attendre la nuit, que les deux programmes ont été recollés).
function verifierPublication() {
  const droits = redemanderAutorisations();   // d'abord : un droit manquant (envoyer des mails…) fait revenir l'écran de Google
  const lignes = [PL_VERSION + ' — programme de publication', '✅ ' + droits];
  const voir = (nom, f) => { try { const r = String(f()); lignes.push(r.indexOf('⚠⚠ ') === 0 ? '❌ ' + nom + ' : ' + r.slice(3) : '✅ ' + nom + ' : ' + r); } catch (err) { lignes.push('❌ ' + nom + ' : ' + pubMessage_(err)); } };
  voir('Planning (' + PUB_PROP.planning + ')', () => { const ss = SpreadsheetApp.openById(pubProp_(PUB_PROP.planning)); return '« ' + ss.getName() + ' », ' + pubOngletsSemaine_(ss).length + ' semaine(s)'; });
  voir('Version signée dans le planning', () => (pagSigner_(SpreadsheetApp.openById(pubProp_(PUB_PROP.planning)), pubAujourdhui_()) ? '« ' + PL_VERSION + ' »'
    : 'pas encore possible : l’onglet ' + PA_ONGLETS.memoire + ' n’existe pas. Dans le planning, menu « Vérifier l’atelier », puis relance ce contrôle'));
  voir('Sheet de l’appli (' + PUB_PROP.appli + '), lu seulement', () => { const i = {}; return pubLireChantiersAppli_(i).length + ' ligne(s) dans l’onglet Chantiers du classeur « ' + i.classeur + ' »'; });
  // (planning 1.21) le N° sert aussi au SERVEUR : sans lui, la semaine publiée n'ajoute aucun chantier à « Mes chantiers » des gars
  try {
    const b = {}, li = SpreadsheetApp.openById(pubProp_(PUB_PROP.planning)).getSheetByName(PL_ONGLETS.listes), n = li ? Math.min(PL_L.max, Math.max(0, li.getLastRow() - PL_L.lig1 + 1)) : 0;
    plListeChantiers_(pubLireChantiersAppli_(), (n ? li.getRange(PL_L.lig1, PL_L.colNumero, n, 3).getValues() : []).map(r => ({ numero: r[0], nom: r[1], court: r[2] })), b);
    if (b.sansNumero) lignes.push('⚠ N° des chantiers : la colonne E de l’onglet Chantiers est vide sur ' + b.sansNumero + ' chantier(s). Le planning lit le N° au début du nom, mais l’appli, elle, a besoin de la colonne E.');
    if (b.illisibles.length) lignes.push('⚠ Chantiers de l’appli sans N° lisible (ni colonne E, ni « 901-NOM ») : ' + b.illisibles.slice(0, 10).join(', ') + (b.illisibles.length > 10 ? '… (' + b.illisibles.length + ')' : ''));
    if (b.doubles.length) lignes.push('⚠ N° en double dans l’onglet Chantiers, absents de LISTES : ' + b.doubles.slice(0, 8).join(', '));
    if (b.sansLien.length) lignes.push('⚠ Chantiers déjà dans LISTES, mais sans leur N° (écris-le en colonne A) : ' + b.sansLien.slice(0, 10).join(', '));
    if (b.differents.length) lignes.push('• Même N°, noms différents (LISTES n’est pas changé ; à regarder) : ' + b.differents.slice(0, 10).join(' ; ') + (b.differents.length > 10 ? '… (' + b.differents.length + ')' : ''));
  } catch (err) { /* déjà dit plus haut : Sheet de l'appli */ }
  // (planning 1.20) les conducteurs : recopiés ICI aussi, avec le compte de ce qui est lu et écrit, ou la raison exacte
  // (sous le verrou du passage des 10 minutes : jamais deux calculs en même temps)
  voir('Conducteurs (LISTES, colonne P)', () => {
    const verrou = LockService.getScriptLock();
    if (!verrou.tryLock(20000)) throw new Error('un passage du programme est en cours : relance ce contrôle dans une minute');
    let c = null, montre = true;
    try {
      const ss = SpreadsheetApp.openById(pubProp_(PUB_PROP.planning)), i = {};
      c = pubConducteurs_(ss, pubLireChantiersAppli_(i), i);
      if (c.change) montre = pubMontrerConducteurs_(ss);
    } finally { verrou.releaseLock(); }
    if (c.probleme) return '⚠⚠ ' + c.probleme;      // en entier (un message d'erreur est coupé à 140 caractères)
    return c.lus + ' lu(s) dans Chantiers, ' + c.ecrits + ' chantier(s) de LISTES avec un conducteur' + (c.change ? ' (colonne P remplie à l’instant' + (montre ? ')' : ' ; dans le planning, lance « Vérifier l’atelier » pour les voir dans la grille)') : ' (déjà à jour)');
  });
  voir('Dossier « Planning » de l’appli (' + PUB_PROP.dossier + ')', () => '« ' + DriveApp.getFolderById(pubProp_(PUB_PROP.dossier)).getName() + ' »');
  const sauv = pubProp_(PUB_PROP.sauvegarde);
  if (!sauv) lignes.push('• Copie de sauvegarde (' + PUB_PROP.sauvegarde + ') : pas réglée (facultatif)');
  else if (sauv === pubProp_(PUB_PROP.dossier)) lignes.push('❌ Copie de sauvegarde : c’est le même dossier que « Planning » (les copies seraient montrées aux gars) : elle n’est pas faite');
  else voir('Copie de sauvegarde (' + PUB_PROP.sauvegarde + ')', () => '« ' + DriveApp.getFolderById(sauv).getName() + ' »');
  try { if (typeof btgVerifier_ === 'function') lignes.push(btgVerifier_(() => SpreadsheetApp.openById(pubProp_(PUB_PROP.planning)))); } catch (err) { lignes.push('❌ Boîte des commandes : ' + pubMessage_(err)); }
  const poses = ScriptApp.getProjectTriggers().map(t => t.getHandlerFunction());
  ['passagePublication', 'passageDeNuit'].forEach(f => lignes.push((poses.indexOf(f) > -1 ? '✅' : '❌') + ' Minuterie ' + f + (poses.indexOf(f) > -1 ? ' : posée' : ' : absente (lance installerPublication)')));
  // Lot 17 : le point atelier du lundi (l'adresse n'est jamais affichée)
  if (typeof ptgPoint_ === 'function') voir('Point atelier du lundi', () => {
    const regl = pvgReglages_(SpreadsheetApp.openById(pubProp_(PUB_PROP.planning))), allume = regl.point, d = regl.destinataires || { adresses: [], refusees: 0 }, p = pubEtat_().point || {};
    return (allume ? 'allumé' : 'éteint (onglet RÉGLAGES ATELIER)') + ' ; adresses (onglet RÉGLAGES ATELIER) : ' + (d.adresses.length ? d.adresses.length + ' réglée(s)' : 'AUCUNE lisible : rien ne partira')
      + (d.refusees ? ', ' + d.refusees + ' illisible(s) ou en trop (' + PV_DESTINATAIRES_MAX + ' au plus)' : '')
      + ' ; dernier : ' + (p.dernier || 'jamais envoyé') + ' ; mails encore possibles aujourd’hui : ' + MailApp.getRemainingDailyQuota();
  });
  // (planning 1.12) la grille de PRÉVISION ATELIER dit-elle toutes les séries de SÉRIES ? et la dernière panne du dessin
  if (typeof pagAJour_ === 'function') voir('Grille de la prévision d’atelier', () => {
    const a = pagAJour_(SpreadsheetApp.openById(pubProp_(PUB_PROP.planning))), p = pubEtat_().atelierPanne;
    return (!a ? 'pas installée' : (a.ok ? 'à jour avec ' + SR_ONGLETS.series : 'PAS à jour' + (a.manquantes.length ? ' : ' + a.manquantes.length + ' série(s) absente(s) (' + a.manquantes.slice(0, 8).join(', ') + ')' : '')
      + ' — le prochain passage la refait')) + (p ? ' ; dernière panne : ' + p : '');
  });
  const e = pubEtat_();
  lignes.push('Semaines publiées connues : ' + (Object.keys(e.semaines).sort().join(', ') || 'aucune') + ' ; dernier passage de nuit : ' + (e.nuit || 'jamais'));
  Logger.log(lignes.join('\n'));
  return lignes.join('\n');
}
// Pose les deux minuteries (une seule fois chacune). Ne publie rien.
function installerPublication() {
  const poses = ScriptApp.getProjectTriggers().map(t => t.getHandlerFunction());
  if (poses.indexOf('passagePublication') < 0) ScriptApp.newTrigger('passagePublication').timeBased().everyMinutes(10).create();
  if (poses.indexOf('passageDeNuit') < 0) ScriptApp.newTrigger('passageDeNuit').timeBased().atHour(3).everyDays(1).create();
  return verifierPublication();
}
// Retire les minuteries (retour arrière : plus rien ne tourne)
function arreterPublication() {
  let n = 0;
  ScriptApp.getProjectTriggers().forEach(t => { if (['passagePublication', 'passageDeNuit'].indexOf(t.getHandlerFunction()) > -1) { ScriptApp.deleteTrigger(t); n++; } });
  return n + ' minuterie(s) retirée(s)';
}

// ══════════════════════════════════════════════════════════
// LOT 14 — LES ABSENCES ACCEPTÉES, INSCRITES DANS LE PLANNING
// ══════════════════════════════════════════════════════════
// Lit (lecture seule) les demandes d'absence de l'appli ; pour chaque demande ACCEPTÉE, écrit l'appellation dans les cases du
// gars (retrouvé par son compte de l'appli, colonne D de SALARIÉS), jour par jour, dans les semaines qui existent. Un jour
// inscrit ne l'est jamais deux fois : ce que Franck corrige ensuite à la main n'est pas réécrit. Une semaine pas encore créée :
// l'absence attend. Tout est noté dans l'onglet ABSENCES (une ligne par demande). Seule la case du jour est écrite.
function pubAbsences_(ss) {
  const demandes = pubLireAppli_(PUB_ABS_APPLI, 12, true).filter(r => plTexte_(r[PUB_ABS_COL.etat]) === PUB_ABS_ACCEPTEE && plTexte_(r[PUB_ABS_COL.numero]));
  if (!demandes.length) return 'aucune';
  // Le journal : une ligne par demande, retrouvée par son numéro
  let journal = ss.getSheetByName(PL_ONGLETS.absences);
  if (!journal) {
    journal = ss.insertSheet(PL_ONGLETS.absences, ss.getSheets().length);
    journal.getRange(1, 1, 1, PUB_ABS_TITRES.length).setValues([PUB_ABS_TITRES]);
    // Ce journal dit ce qui est déjà inscrit : l'effacer ferait réinscrire les absences. Google prévient avant toute modification.
    try { journal.protect().setDescription('Journal des absences : écrit par le programme, ne pas modifier').setWarningOnly(true); } catch (err) { console.error('Journal non protégé :', pubMessage_(err)); }
  }
  const nbJournal = Math.max(0, journal.getLastRow() - 1);
  const lignesJournal = nbJournal ? journal.getRange(2, 1, nbJournal, PUB_ABS_TITRES.length).getValues() : [];
  const connues = {};
  lignesJournal.forEach((l, i) => { connues[plTexte_(l[0])] = { ligne: i + 2, valeurs: l.map(plTexte_) }; });
  // Qui est qui : compte de l'appli → nom du planning
  const sal = ss.getSheetByName(PL_ONGLETS.salaries);
  const comptes = plComptes_(sal && sal.getLastRow() >= 2 ? sal.getRange(2, 1, sal.getLastRow() - 1, 4).getValues() : []).comptes;
  const nomDe = {};
  Object.keys(comptes).forEach(nom => { if (comptes[nom]) nomDe[comptes[nom].toLowerCase()] = nom; });
  const semaines = {};   // lundi → { sh, s } (lu une fois par passage)
  const semaine = lundi => {
    if (semaines[lundi] === undefined) { const sh = ss.getSheetByName(plNomOnglet_(lundi)); let s = null; try { s = sh ? pubLireOnglet_(sh) : null; } catch (err) { s = null; } semaines[lundi] = sh && s && s.lundi === lundi ? { sh: sh, s: s } : null; }
    return semaines[lundi];
  };
  const limite = plDecaler_(pubAujourdhui_(), -7), ancienne = plDecaler_(pubAujourdhui_(), -PUB_ABS_JAMAIS_VUE_JOURS);
  let inscrits = 0, aLaMain = 0;
  demandes.forEach(r => {
    const id = plTexte_(r[PUB_ABS_COL.numero]), du = pubIso_(r[PUB_ABS_COL.du]), au = pubIso_(r[PUB_ABS_COL.au]);
    const duree = plTexte_(r[PUB_ABS_COL.duree]), compte = plTexte_(r[PUB_ABS_COL.compte]).toLowerCase();
    const libelle = PL_CAS.indexOf(plTexte_(r[PUB_ABS_COL.libelle])) > -1 ? plTexte_(r[PUB_ABS_COL.libelle]) : 'Absent';
    const connue = connues[id];
    const dejaInscrits = connue ? connue.valeurs[7].split(/[ ,]+/).filter(plEstIso_) : [];
    if (connue && connue.valeurs[6].indexOf('inscrite') === 0 && connue.valeurs[6].indexOf('en attente') < 0) return;   // entièrement inscrite
    if (plEstIso_(au) && au < limite && !dejaInscrits.length) return;                                                    // absence passée : on n'y revient pas
    const nom = nomDe[compte] || '';
    let resultat = '', ecrits = connue ? connue.valeurs[8] : '';
    const jours = plJoursAbsence_(du, au), faits = dejaInscrits.slice();
    const decidee = pubIso_(r[PUB_ABS_COL.decidee]).slice(0, 10);
    if (!plEstIso_(du) || !plEstIso_(au) || au < du) resultat = '⚠ à inscrire à la main : dates illisibles';
    else if (!jours.length) resultat = 'inscrite : 0 jour(s) (aucun jour du lundi au vendredi dans la période)';
    // Acceptée depuis longtemps et absente du journal (journal effacé ? programme arrêté ?) : rien n'est écrit tout seul
    else if (!connue && plEstIso_(decidee) && decidee < ancienne) resultat = '⚠ à inscrire à la main : acceptée depuis plus de ' + PUB_ABS_JAMAIS_VUE_JOURS + ' jours et jamais vue par ce programme';
    else if (!nom) resultat = '⚠ à inscrire à la main : aucun gars du planning n’a ce compte de l’appli (onglet SALARIÉS, colonne D)';
    else {
      let enAttente = 0, absent = 0;
      jours.forEach(jour => {
        if (faits.indexOf(jour) > -1) return;
        const lundi = plLundi_(jour);
        let x = semaine(lundi);
        if (!x) { enAttente++; return; }
        if (!x.s.lignesDe[nom]) { absent++; return; }
        // JUSTE AVANT D'ÉCRIRE, la ligne est relue : quelqu'un a pu ajouter un gars ou trier la semaine depuis la lecture.
        // Si ce n'est plus la ligne de ce gars, la semaine est relue une fois ; sinon le jour attend le passage suivant.
        const relire = l => { const v = x.sh.getRange(l, 1, 1, PL_S.nbCol).getValues()[0], m = plTexte_(v[PL_S.colMarque - 1]);
          return plNorm_(v[PL_S.colNom - 1]) === nom && (m === PL_M.pose || m === PL_M.atelier) ? v : null; };
        let ligne = x.s.lignesDe[nom], valeursLigne = relire(ligne);
        if (!valeursLigne) {
          semaines[lundi] = undefined; x = semaine(lundi);
          ligne = x ? x.s.lignesDe[nom] : 0; valeursLigne = ligne ? relire(ligne) : null;
          if (!valeursLigne) { enAttente++; return; }
        }
        const col = PL_S.colJour1 + (plDate_(jour).getUTCDay() + 6) % 7;
        const a = plAvecAbsence_(valeursLigne[col - 1], duree, libelle, plTexte_(valeursLigne[PL_S.colMarque - 1]) === PL_M.atelier);
        if (a.change) { x.sh.getRange(ligne, col).setNumberFormat('@').setValue(a.valeur); if (a.avant) ecrits += (ecrits ? ' ; ' : '') + plJjmm_(jour) + ' : ' + a.avant; }
        faits.push(jour); inscrits++;
      });
      resultat = (faits.length ? 'inscrite : ' + faits.length + ' jour(s)' : 'pas encore inscrite')
        + (enAttente ? ' ; ' + enAttente + ' jour(s) en attente (semaine pas encore créée ou illisible)' : '')
        + (absent ? ' ; ⚠ ' + absent + ' jour(s) à inscrire à la main : le gars n’est pas dans la semaine' : '');
      if (!faits.length && !enAttente && !absent) resultat = 'inscrite : 0 jour(s)';
    }
    if (resultat.indexOf('à inscrire à la main') > -1) aLaMain++;
    const ligneJournal = [id, nom ? pubNomAffiche_(semaines, nom) || plTexte_(r[PUB_ABS_COL.demandeur]) : plTexte_(r[PUB_ABS_COL.demandeur]), du, au, duree, libelle, resultat,
      faits.sort().join(' '), ecrits.slice(0, 500), pubQuand_()];
    if (connue) { if (connue.valeurs[6] !== resultat || connue.valeurs[7] !== ligneJournal[7]) journal.getRange(connue.ligne, 1, 1, PUB_ABS_TITRES.length).setNumberFormat('@').setValues([ligneJournal]); }
    else {
      const debut = Math.max(2, journal.getLastRow() + 1);
      if (journal.getMaxRows() < debut + 1) journal.insertRowsAfter(journal.getMaxRows(), 50);
      journal.getRange(debut, 1, 1, PUB_ABS_TITRES.length).setNumberFormat('@').setValues([ligneJournal]);
      connues[id] = { ligne: debut, valeurs: ligneJournal };
    }
  });
  return inscrits + ' jour(s) inscrit(s)' + (aLaMain ? ', ' + aLaMain + ' demande(s) à inscrire à la main (onglet ' + PL_ONGLETS.absences + ')' : '');
}
// Le journal ABSENCES ne garde pas une absence finie depuis plus de 12 mois (données personnelles, comme HISTORIQUE)
function pubPurgerAbsences_(ss, aujourdhui) {
  const journal = ss.getSheetByName(PL_ONGLETS.absences);
  if (!journal || journal.getLastRow() < 2) return '0 ligne effacée';
  const fin = plDecaler_(aujourdhui, -PUB_ABS_GARDER_JOURS), v = journal.getRange(2, 1, journal.getLastRow() - 1, 4).getValues();
  let n = 0;
  for (let i = v.length - 1; i >= 0; i--) { const au = pubIso_(v[i][3]); if (plEstIso_(au) && au < fin) { journal.deleteRows(i + 2, 1); n++; } }
  return n + ' ligne(s) de plus de 12 mois effacée(s)';
}
// Le nom du gars tel qu'il est écrit dans le planning (avec ses majuscules), s'il est dans une semaine déjà lue
function pubNomAffiche_(semaines, nomNormalise) {
  let trouve = '';
  Object.keys(semaines).forEach(l => { const x = semaines[l]; if (!x || trouve) return; x.s.pose.concat(x.s.atelier).forEach(g => { if (!trouve && plNorm_(g.nom) === nomNormalise) trouve = g.nom; }); });
  return trouve;
}

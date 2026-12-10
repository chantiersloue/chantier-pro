// ═══════════════════════════════════════════════════════════════
// Loué App — Admin.gs : tâches à lancer dans l'éditeur (déclencheurs, vérification, partages, copie TEST)
// Les fichiers .gs du projet partagent les mêmes constantes et fonctions.
// ═══════════════════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════
// TÂCHES À LANCER DANS L'ÉDITEUR (choisir la fonction en haut, puis ▶ Exécuter)
// ══════════════════════════════════════════════════════════

// Renvoie les mails de l'onglet « Mails en attente » (lancé automatiquement toutes les 2 h)
function renvoyerMailsEnAttente() {
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(20000)) return;
  try {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_ATTENTE);
    if (sh && sh.getLastRow() > 1) {
      const valeurs = sh.getRange(2, 1, sh.getLastRow() - 1, 14).getValues();
      const envoyesCePassage = [];
      valeurs.forEach((r, i) => {
        if (r[10] !== 'en attente') return;
        const email = r[3], bcc = r[4];
        const besoin = 1 + (bcc ? decouperAdresses_(bcc).length || 1 : 0);
        const pourAdmin = !bcc && String(email).toLowerCase() === String(emailAdmin_()).toLowerCase();
        const reste = MailApp.getRemainingDailyQuota();
        if (reste < besoin || (!pourAdmin && reste - besoin < RESERVE_ADMIN)) return;  // on retentera plus tard
        const essais = Number(r[11] || 0) + 1;
        try {
          const blob = DriveApp.getFileById(r[8]).getBlob().setName(r[9] || 'document.pdf');
          const opts = { attachments: [blob], name: NOM_ENTREPRISE };
          if (r[7]) opts.htmlBody = r[7];
          if (bcc)  opts.bcc = bcc;
          GmailApp.sendEmail(email, r[5], r[6], opts);
          r[10] = 'envoyé';
          envoyesCePassage.push(r[8]);
          journal_({ fiche: r[1], chantier: r[2] }, email, 'envoyé', 'mail reporté, envoyé au ' + essais + 'e essai');
        } catch (err) {
          r[10] = essais >= MAX_ESSAIS_ATTENTE ? 'abandonné' : 'en attente';
          if (r[10] === 'abandonné') alerte_('Mail abandonné après ' + essais + ' essais : ' + email + ' (' + err.message + '). Le PDF est conservé.', 'abandon');
        }
        r[11] = essais;
        r[12] = new Date();
        sh.getRange(i + 2, 11, 1, 3).setValues([[r[10], r[11], r[12]]]);
      });
      // PDF temporaires (absences) envoyés pendant ce passage : à la corbeille si plus aucun mail ne les attend
      // (ceux des mails abandonnés sont gardés)
      const bloques = valeurs.filter(r => r[10] !== 'envoyé').map(r => r[8]);
      const vus = {};
      envoyesCePassage.forEach(id => {
        if (!id || vus[id] || bloques.indexOf(id) > -1) return;
        vus[id] = true;
        try {
          const f = DriveApp.getFileById(id);
          const parents = f.getParents();
          if (!f.isTrashed() && parents.hasNext() && parents.next().getName() === '_MAILS EN ATTENTE') f.setTrashed(true);
        } catch (e) {}
      });
    }
    // Photos de fiches jamais terminées : à la corbeille au bout de 7 jours
    try {
      const enCours = dossierPhotosEnCours_(false);
      if (enCours) {
        const limite = Date.now() - 7 * 24 * 3600 * 1000;
        const it = enCours.getFolders();
        while (it.hasNext()) { const d = it.next(); if (d.getDateCreated().getTime() < limite) d.setTrashed(true); }
      }
    } catch (e) { console.error('nettoyage photos :', e.message); }
    // Nettoyage des compteurs des jours passés
    const props = PropertiesService.getScriptProperties();
    const aujourdhui = jour_();
    props.getKeys().forEach(k => {
      if (/^(LIBRES|PHOTOS|ALERTE_[A-Z]+)_\d{4}-\d{2}-\d{2}$/.test(k) && k.slice(-10) < aujourdhui) props.deleteProperty(k);
    });
  } finally {
    verrou.releaseLock();
  }
}

// À lancer après le déploiement (le relancer ne crée pas de doublon : chaque déclencheur est supprimé puis recréé)
//  - renvoyerMailsEnAttente toutes les 2 h (lot 0)
//  - traiterComptes toutes les 10 min, et surModificationSheet à chaque modification du Sheet (lot 2 : cases
//    « Réinitialiser » et « Déconnecter », onglet « Accès chantiers ») ; lot 10 : traiterComptes lance aussi, après les
//    comptes, le récapitulatif « À commander » (du lundi au vendredi, au premier passage après 15 h 45) ; lot 10b : puis le
//    point du vendredi (le vendredi, au premier passage après 14 h, une fois mis en service par demarrerPointDuVendredi)
//  - mesurerStockage chaque nuit vers 2 h, poursuivreMesureStockage une heure plus tard (ne fait quelque chose que si le
//    tour de mesure n'est pas fini), traiterPurges toutes les 30 min (sort tout de suite s'il n'y a rien à faire) (lot 5)
const DECLENCHEURS = ['renvoyerMailsEnAttente', 'traiterComptes', 'surModificationSheet', 'mesurerStockage', 'poursuivreMesureStockage', 'traiterPurges'];
function installerDeclencheurs() {
  ScriptApp.getProjectTriggers()
    .filter(t => DECLENCHEURS.indexOf(t.getHandlerFunction()) > -1)
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('renvoyerMailsEnAttente').timeBased().everyHours(2).create();
  ScriptApp.newTrigger('traiterComptes').timeBased().everyMinutes(10).create();
  ScriptApp.newTrigger('surModificationSheet').forSpreadsheet(SpreadsheetApp.getActiveSpreadsheet()).onEdit().create();
  ScriptApp.newTrigger('mesurerStockage').timeBased().atHour(2).nearMinute(0).everyDays(1).create();
  ScriptApp.newTrigger('poursuivreMesureStockage').timeBased().atHour(3).nearMinute(15).everyDays(1).create();
  ScriptApp.newTrigger('traiterPurges').timeBased().everyMinutes(30).create();
  const m = 'Déclencheurs installés : renvoyerMailsEnAttente (2 h), traiterComptes (10 min), surModificationSheet (à chaque modification), '
    + 'mesurerStockage (chaque nuit vers 2 h), poursuivreMesureStockage (vers 3 h), traiterPurges (30 min).';
  Logger.log(m); return m;
}

// Retire les déclencheurs de l'appli (à lancer sur la copie TEST après les essais : les 90 min de déclencheurs par jour
// sont partagées par tout le compte Google, production comprise)
function retirerDeclencheurs() {
  let n = 0;
  ScriptApp.getProjectTriggers().filter(t => DECLENCHEURS.indexOf(t.getHandlerFunction()) > -1)
    .forEach(t => { ScriptApp.deleteTrigger(t); n++; });
  const m = n + ' déclencheur(s) retiré(s). (installerDeclencheurs pour les remettre.)';
  Logger.log(m); return m;
}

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

// À lancer après chaque modification des Propriétés du script : vérifie que tout est en place
function verifierConfig() {
  const droits = redemanderAutorisations();   // d'abord : un droit manquant fait revenir l'écran d'autorisation de Google
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const lignes = ['Loué App API ' + VERSION_API, '✅ ' + droits];
  const ok = (cond, texte) => lignes.push((cond ? '✅ ' : '❌ ') + texte);
  try { ok(true, 'Dossier racine : ' + DriveApp.getFolderById(driveRootId_()).getName()); }
  catch (e) { ok(false, 'DRIVE_ROOT_ID : ' + e.message); }
  try { ok(true, 'Dossier Planning : ' + DriveApp.getFolderById(drivePlanningId_()).getName()); }
  catch (e) { ok(false, 'DRIVE_PLANNING_ID : ' + e.message); }
  ok(estEmail_(emailAdmin_()), 'Adresse de Franck (alertes, copies) : ' + emailAdmin_());
  [SHEET_CONTACTS, SHEET_CONTACT_NOTES, SHEET_CHANTIERS].forEach(n => ok(!!ss.getSheetByName(n), 'Onglet « ' + n + ' »'));
  lignes.push(verifierDossiers_());   // lot 1.5 : fichier des noms de dossiers
  // Lot 7 : onglet des signalements (créé par installerLot7Test / installerLot7Production)
  ok(!!ss.getSheetByName(SHEET_SIGNALEMENTS), 'Onglet « ' + SHEET_SIGNALEMENTS + ' » (sinon lancer installerLot7Test ou installerLot7Production)');
  // Lot 1 R2 : onglet des matériaux proposés par le bordereau matériaux (créé vide, avec ses titres)
  if (!ss.getSheetByName(SHEET_MAT_BORDEREAU)) {
    feuille_(SHEET_MAT_BORDEREAU, ['Type', 'Matériau', 'Quantité']);
    lignes.push('✅ Onglet « ' + SHEET_MAT_BORDEREAU + ' » créé (vide) : une ligne par matériau — A le type, B le matériau, C la quantité');
  } else ok(true, 'Onglet « ' + SHEET_MAT_BORDEREAU + ' »');
  const presents = ScriptApp.getProjectTriggers().map(t => t.getHandlerFunction());
  // Sur la copie TEST, les déclencheurs ne sont posés que pendant les essais (quota partagé avec la production) :
  // leur absence n'y est pas une erreur
  const surTest = environnementReel_().env === 'TEST';
  DECLENCHEURS.forEach(d => {
    if (presents.indexOf(d) > -1) ok(true, 'Déclencheur ' + d + (surTest ? ' (copie TEST : à retirer après les essais, retirerDeclencheurs)' : ''));
    else if (surTest) lignes.push('➖ Déclencheur ' + d + ' : absent (normal sur la copie TEST hors essais)');
    else ok(false, 'Déclencheur ' + d + ' (sinon lancer installerDeclencheurs)');
  });
  lignes.push(verifierComptes_());    // lot 2 : comptes, clé, partage du Sheet, transition
  lignes.push(verifierStockage_());   // lot 5 : onglets Stockage et Purges, place du compte
  lignes.push(verifierDemandes_());   // lot 10 : onglet Demandes, récapitulatif « À commander »
  lignes.push(verifierVendredi_());   // lot 10b : le point du vendredi
  lignes.push(verifierSeries_());     // lot 16 : le réglage, la propriété PLANNING_SHEET_ID, le registre du planning
  lignes.push(verifierSkill_());      // un numéro de série demandé par un skill : allumé ou éteint (la clé n'est jamais affichée)
  // Outillage : les outils d'essai (porte de service et sa clé) ne doivent exister que sur la copie TEST
  const ou = environnementReel_(), porte = typeof outilTest_ === 'function', cleOutils = !!propriete_('CLE_OUTILS_TEST');
  if (ou.env === 'INCOHERENT') ok(false, 'Environnement incohérent : la propriété ENVIRONNEMENT et le nom du Sheet « ' + ou.sheet + ' » ne disent pas la même chose');
  if (ou.env !== 'TEST' && porte) ok(false, 'Ce serveur contient les OUTILS D’ESSAI (porte de service) : il ne doit tourner que sur la copie TEST. Recoller le Code.gs de production');
  if (ou.env !== 'TEST' && cleOutils) ok(false, 'La propriété CLE_OUTILS_TEST ne doit exister que sur la copie TEST : la supprimer ici');
  // Un déclencheur des outils d'essai resté en place (son code n'existe plus après un envoi « sans porte ») échouerait en boucle
  const restes = presents.filter(d => /^outilTest/.test(d));
  if (restes.length) ok(false, 'Déclencheur d’essai resté en place (' + restes.join(', ') + ') : le supprimer (éditeur → icône réveil « Déclencheurs » → ⋮ → Supprimer)');
  if (ou.env === 'TEST' && (porte || cleOutils)) lignes.push('Outils d’essai (copie TEST) : porte ' + (porte ? 'présente' : 'absente') + ', clé ' + (cleOutils ? 'présente' : 'absente'));
  // Lot 5b : le réglage du mail unique (propriété MAIL_UNIQUE), lu à chaque fiche — aucun déploiement à refaire pour le changer
  const mailUnique = modeMailUnique_(), mailUniqueTape = String(propriete_('MAIL_UNIQUE')).trim();
  if (mailUnique === 'non' && mailUniqueTape && mailUniqueTape.toLowerCase() !== 'non') {
    ok(false, 'Mail unique (propriété MAIL_UNIQUE) : valeur « ' + mailUniqueTape + ' » inconnue, lue comme « non » (valeurs possibles : non, cache, conducteur)');
  } else {
    ok(true, 'Mail unique (propriété MAIL_UNIQUE) : ' + {
      non: 'non — un mail par adresse connue, comme avant le lot 5b',
      cache: 'cache — un seul mail par fiche pour les adresses connues, « À » vide, tout le monde en copie cachée',
      conducteur: 'conducteur — un seul mail par fiche pour les adresses connues, « À » = le conducteur du chantier s’il est destinataire, les autres en copie cachée',
    }[mailUnique]);
  }
  // Lot 14 : les demandes d'absence (ligne « Adresses de la direction » de l'onglet Réglages). Les adresses ne sont pas affichées.
  const absR = absReglage_();
  if (!absR.installe) lignes.push('• Absences (lot 14) : pas installé — les demandes partent comme avant');
  else if (!absR.adresses.length) ok(false, 'Absences (onglet ' + SHEET_REGLAGES + ', ligne « ' + ABS_REGLAGE + ' ») : éteint, ' + absR.probleme + ' — les demandes partent comme avant, avec une alerte à Franck');
  else ok(true, 'Absences (onglet ' + SHEET_REGLAGES + ', ligne « ' + ABS_REGLAGE + ' ») : allumé — ' + absR.adresses.length + ' adresse(s) de la direction'
    + (absR.ignorees ? ', ' + absR.ignorees + ' texte(s) ignoré(s)' : '') + ' ; boutons du mail vers ' + absAdresseAppli_());
  lignes.push("Destinataires de mails encore possibles aujourd'hui : " + MailApp.getRemainingDailyQuota());
  Logger.log(lignes.join('\n'));
  return lignes.join('\n');
}


// ══════════════════════════════════════════════════════════
// ESSAI DU MAIL UNIQUE (lot 5b : essais E1, E4 et E5 de docs/lot5b-procedure.md) — copie TEST SEULEMENT
// Envoie UN mail sans « À », avec en copie cachée les adresses de la propriété du script ESSAI_MAIL_UNIQUE (2 à 5 adresses
// de Franck, séparées par une virgule), par la commande même du serveur (GmailApp.sendEmail), et lit le quota avant et après.
// Aucune adresse n'est écrite dans le code. Hors de la copie TEST, la fonction ne fait rien.
// ══════════════════════════════════════════════════════════
function essaiMailUnique() {
  const fin = lignes => { const t = lignes.join('\n'); Logger.log(t); return t; };
  const ou = environnementReel_();
  if (ou.env !== 'TEST') return fin(['Essai refusé : cette fonction tourne seulement sur la copie TEST (ici : ' + ou.env + ', Sheet « ' + ou.sheet + ' »). Aucun mail envoyé.']);
  const adresses = decouperAdresses_(propriete_('ESSAI_MAIL_UNIQUE'));
  if (adresses.length < 2 || adresses.length > 5) {
    return fin(['Essai non lancé : la propriété du script ESSAI_MAIL_UNIQUE doit contenir 2 à 5 adresses à toi, séparées par une virgule ('
      + adresses.length + ' adresse(s) lue(s)). Aucun mail envoyé.']);
  }
  const lignes = ['Essai du mail unique (' + VERSION_API + ') — un mail sans « À », en copie cachée à : ' + adresses.join(', ')];
  let avant = -1, apres = -1;
  try { avant = MailApp.getRemainingDailyQuota(); } catch (e) {}
  // Quota du jour trop bas : l'essai ne dirait rien (Google refuserait pour une autre raison que le « À » vide)
  if (avant >= 0 && avant < adresses.length + RESERVE_ADMIN) {
    return fin(['Essai non lancé : il ne reste que ' + avant + ' destinataire(s) de mail possible(s) aujourd’hui (il en faut au moins '
      + (adresses.length + RESERVE_ADMIN) + '). Ce n’est pas un refus de Google : refais l’essai demain. Aucun mail envoyé.']);
  }
  try {
    const pdf = HtmlService.createHtmlOutput('<p>Essai du mail unique — Loué App</p>').getAs('application/pdf').setName('essai-mail-unique.pdf');
    GmailApp.sendEmail('', '[Loué App] Essai du mail unique',
      'Bonjour,\n\nCeci est un essai de Loué App : un mail sans destinataire visible, envoyé en copie cachée.\n'
      + 'Merci de noter s’il est arrivé dans la boîte de réception ou dans les indésirables.\n\nLoué App',
      { bcc: adresses.join(', '), attachments: [pdf], name: NOM_ENTREPRISE });
  } catch (err) {
    lignes.push('E1 : ❌ Google a refusé le mail (« ' + err.message + ' ») : laisser MAIL_UNIQUE à « non » et envoyer cette ligne à Claude.');
    return fin(lignes);
  }
  lignes.push('E1 : ✅ Google a accepté un mail sans « À ». Regarder maintenant les boîtes (E2) : boîte de réception ou indésirables ?');
  try { apres = MailApp.getRemainingDailyQuota(); } catch (e) {}
  const compte = avant - apres;
  lignes.push('E4 : ' + (compte === adresses.length ? '✅' : '⚠') + ' quota : ' + avant + ' avant, ' + apres + ' après → Google a compté '
    + compte + ' destinataire(s) (attendu : ' + adresses.length + ').');
  return fin(lignes);
}


// ══════════════════════════════════════════════════════════
// ESSAI DE MISE EN PAGE DES PHOTOS (lot 1, retouche R1) — à lancer sur TEST, AUCUN mail envoyé
// Fabrique 3 PDF d'essai à la racine du Drive de l'appli (« _ESSAI MISE EN PAGE … ») et écrit dans le journal,
// pour chacun : le format de page réel du PDF de Google, le nombre de pages obtenu et le nombre prévu.
// Si une ligne dit « refait », le contrôle automatique a dû corriger : envoyer le journal à Claude.
// ══════════════════════════════════════════════════════════
const ESSAI_PHOTO_JPEG = '/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAAGAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDEooor9dPyQ//Z';
const ESSAI_CROQUIS_PNG = 'iVBORw0KGgoAAAANSUhEUgAAACIAAAAVCAIAAACsWquAAAAAZUlEQVR4nL3NOw7AIAwEUQ7h+1/VKYIERJbjzy5TTPuGXGmIiKq+J7UYqnQwPMxgGJLNwDGPAWL/DEQKMX0swXSwNFOTKkwBqzMpqcXEMQATwWCMLyEZB8MzJsZiPhKR2bHJXOgBFDn9wGtZlnUAAAAASUVORK5CYII=';
function essaiMiseEnPage() {
  const racine = DriveApp.getFolderById(driveRootId_());
  const photo = label => ({ data: ESSAI_PHOTO_JPEG, mimeType: 'image/jpeg', label: label || '' });
  const croquis = { data: ESSAI_CROQUIS_PNG, mimeType: 'image/png', label: 'Croquis' };
  const ligne = (i, n) => ({ repere: 'R' + i, qte: 2, long: 2040, larg: 830, haut: 40, section: '40x40', materiau: 'Médium', finition: 'BLANC', quincaillerie: 'Paumelles', observations: n });
  const cas = [
    ['fabrication', modele_fabrication, { chantier: 'ESSAI MISE EN PAGE', date: '01/01/2026', auteur: 'Essai', chefAtelier: 'Essai', conducteur: 'Essai', delai: 'Essai',
      blocs: [{ id: 1, type: 'divers', rows: [ligne(1, 'photo en page 1'), ligne(2, 'croquis en page 2')] }], photosBase64: [photo('Photo : toute la place sous le tableau'), croquis] }],
    ['quitus', modele_quitus, { chantier: 'ESSAI MISE EN PAGE', date: '01/01/2026', heure: '12h00', intervenant: 'Essai', solde: 'OUI',
      description: 'Essai : 1 photo en page 1 sous les signatures, 2 photos sur la page 2.', photosBase64: [photo('1'), photo('2'), photo('3')] }],
    ['bordereau', modele_bordereau, { type: 'bordereau-materiaux', chantier: 'ESSAI MISE EN PAGE', date: '01/01/2026', heure: '12h00', soussigne: 'Essai', preneur: 'Essai',
      entreprise: 'Essai', typeDoc: 'Kit', nombre: '1', listeMateriaux: '2 × Vis\n1 × Mousse', photosBase64: [photo('Photo en page 1')] }],
  ];
  const lignes = ['Essai de mise en page (' + VERSION_API + ')'];
  cas.forEach(([nom, modele, d]) => {
    const html = modele(d, esc_);
    const brut = HtmlService.createHtmlOutput(html).getAs('application/pdf');
    const info = infoPdf_(brut);
    const prevues = pagesPrevues_(html);
    const blob = pdfDuModele_(modele, d, '_ESSAI MISE EN PAGE ' + nom + '.pdf');
    const refait = info.pages && info.pages > prevues;
    const anciens = racine.getFilesByName(blob.getName());
    while (anciens.hasNext()) anciens.next().setTrashed(true);
    racine.createFile(blob);
    lignes.push((refait ? '⚠ ' : '✅ ') + nom + ' : format ' + (info.l ? info.l + ' × ' + info.h + ' mm' : 'illisible')
      + ', ' + (info.pages || '?') + ' page(s) pour ' + prevues + ' prévue(s)' + (refait ? ' → contrôle : PDF refait (voir le journal d’exécution)' : ''));
  });
  lignes.push('PDF à ouvrir à la racine du Drive de l’appli : « _ESSAI MISE EN PAGE … » (à supprimer ensuite).');
  Logger.log(lignes.join('\n'));
  return lignes.join('\n');
}


// ══════════════════════════════════════════════════════════
// PARTAGES PAR LIEN (lot 0) — TEST d'abord, puis réel avec l'accord de Franck
// 1. listerPartages()   : remplit l'onglet « Partages (lot 0) » (relancer tant que le journal dit « À suivre »)
// 2. Franck télécharge l'onglet en CSV dans _prive/ (sauvegarde)
// 3. retirerPartages()  : passe en « accès limité » ce qui est marqué « à retirer »
// 4. remettrePartages() : en cas de problème, remet les partages d'origine
// ══════════════════════════════════════════════════════════
const DUREE_MAX_MS = 4.5 * 60 * 1000;   // on s'arrête avant la limite de 6 min ; il suffit de relancer

function listerPartages() {
  const debut = Date.now();
  const props = PropertiesService.getScriptProperties();
  const rootId = driveRootId_(), planningId = drivePlanningId_();
  let phase = props.getProperty('PARTAGES_PHASE') || '';
  const sh = feuille_(SHEET_PARTAGES, ['Type','Nom','Chemin','ID',"Accès d'origine","Permission d'origine",'Décision','État']);
  if (!phase || phase === 'terminé') {
    if (sh.getLastRow() > 1) {
      const etats = sh.getRange(2, 8, sh.getLastRow() - 1, 1).getValues().map(r => String(r[0]));
      if (etats.some(e => /^(retiré|remis)/.test(e))) {
        const msg = "Refusé : l'onglet « " + SHEET_PARTAGES + " » sert au retour arrière (des partages ont déjà été retirés). "
          + "Pour refaire une liste, renommer d'abord cet onglet (exemple : « Partages (lot 0) ancien »).";
        Logger.log(msg);
        return msg;
      }
      sh.getRange(2, 1, sh.getLastRow() - 1, 8).clearContent();
    }
    phase = 'fichiers';
    props.deleteProperty('PARTAGES_JETON');
  }
  const requete = "(visibility = 'anyoneWithLink' or visibility = 'anyoneCanFind') and trashed = false";
  const cache = {};
  const lignes = [];
  let total = 0;
  while (phase !== 'terminé') {
    const jeton = props.getProperty('PARTAGES_JETON');
    const it = jeton
      ? (phase === 'fichiers' ? DriveApp.continueFileIterator(jeton) : DriveApp.continueFolderIterator(jeton))
      : (phase === 'fichiers' ? DriveApp.searchFiles(requete) : DriveApp.searchFolders(requete));
    while (it.hasNext() && Date.now() - debut < DUREE_MAX_MS) {
      const el = it.next();
      const chemin = cheminDansAppli_(el, rootId, planningId, cache);
      if (!chemin) continue;  // fichier hors de l'appli : on n'y touche pas
      const morceaux = chemin.split(' › ');
      // Lot 5c : le planning n'est plus gardé partagé (il est envoyé par le serveur aux seuls comptes de l'appli)
      const garder = morceaux[0] === 'RACINE' && SOUS_DOSSIERS_PARTAGES.indexOf(morceaux[2]) > -1;
      lignes.push([phase === 'fichiers' ? 'fichier' : 'dossier', el.getName(), chemin, el.getId(),
        String(el.getSharingAccess()), String(el.getSharingPermission()),
        garder ? 'garder' : 'à retirer', ''].map(cellule_));
    }
    // Les lignes sont écrites AVANT d'enregistrer où l'on en est : rien n'est perdu si l'exécution est coupée
    if (lignes.length) { sh.getRange(sh.getLastRow() + 1, 1, lignes.length, 8).setValues(lignes); total += lignes.length; lignes.length = 0; }
    if (it.hasNext()) {
      props.setProperty('PARTAGES_JETON', it.getContinuationToken());
      props.setProperty('PARTAGES_PHASE', phase);
      break;
    }
    props.deleteProperty('PARTAGES_JETON');
    phase = phase === 'fichiers' ? 'dossiers' : 'terminé';
    props.setProperty('PARTAGES_PHASE', phase);
  }
  const msg = phase === 'terminé'
    ? 'Liste terminée (' + (sh.getLastRow() - 1) + " élément(s)). Télécharger l'onglet en CSV dans _prive/, puis lancer retirerPartages()."
    : 'À suivre : ' + total + ' élément(s) ajouté(s). Relancer listerPartages() pour continuer.';
  Logger.log(msg);
  return msg;
}

// Chemin d'un fichier ou dossier depuis la racine de l'appli ("RACINE/…" ou "PLANNING/…"), ou '' s'il est ailleurs
function cheminDansAppli_(el, rootId, planningId, cache) {
  const id0 = el.getId();
  const SEP = ' › ';   // et non « / », qui apparaît dans certains noms de chantiers
  if (id0 === rootId) return 'RACINE';
  if (id0 === planningId) return 'PLANNING';
  const noms = [el.getName()];
  const traverses = [];   // dossiers parcourus, pour remplir le cache
  let parents = el.getParents();
  let base = '';
  for (let niveau = 0; niveau < 12 && parents.hasNext(); niveau++) {
    const p = parents.next();
    const id = p.getId();
    if (cache[id] !== undefined) { base = cache[id]; break; }
    if (id === rootId)     { base = 'RACINE';   break; }
    if (id === planningId) { base = 'PLANNING'; break; }
    traverses.push(id);
    noms.push(p.getName());
    parents = p.getParents();
  }
  // Le cache retient, pour chaque dossier traversé, son chemin complet (ou '' s'il est hors de l'appli)
  for (let k = 0; k < traverses.length; k++) {
    cache[traverses[k]] = base ? base + SEP + noms.slice(k + 1).reverse().join(SEP) : '';
  }
  return base ? base + SEP + noms.reverse().join(SEP) : '';
}

function retirerPartages() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('PARTAGES_PHASE') !== 'terminé') {
    Logger.log("La liste n'est pas terminée : lancer d'abord listerPartages() jusqu'à « Liste terminée ».");
    return;
  }
  return modifierPartages_(r => r[7] === '' || String(r[7]).indexOf('remis') === 0 || String(r[7]).indexOf('erreur') === 0,
    el => {
      // Un fichier rendu privé par son dossier (partage hérité) n'a plus rien à retirer
      if (String(el.getSharingAccess()) === 'PRIVATE') return 'déjà privé (dossier parent)';
      el.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
    }, 'retiré le ');
}

function remettrePartages() {
  return modifierPartages_(r => String(r[7]).indexOf('retiré') === 0,
    (el, r) => el.setSharing(DriveApp.Access[r[4]], DriveApp.Permission[r[5]]), 'remis le ');
}

// Secours : si l'onglet a été perdu et réimporté depuis la sauvegarde CSV (colonne État vide),
// remet le partage d'origine de TOUTES les lignes « à retirer », quel que soit leur état.
function remettreDepuisSauvegarde() {
  return modifierPartages_(r => String(r[7]).indexOf('remis') !== 0,
    (el, r) => el.setSharing(DriveApp.Access[r[4]], DriveApp.Permission[r[5]]), 'remis le ');
}

function modifierPartages_(aTraiter, action, texteEtat) {
  const debut = Date.now();
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_PARTAGES);
  if (!sh || sh.getLastRow() < 2) { Logger.log('Onglet « ' + SHEET_PARTAGES + ' » vide.'); return; }
  const valeurs = sh.getRange(2, 1, sh.getLastRow() - 1, 8).getValues();
  let faits = 0, restants = 0;
  // Les dossiers d'abord : leurs fichiers perdent alors le partage hérité
  const ordre = valeurs.map((r, i) => i).sort((a, b) => (valeurs[a][0] === 'dossier' ? 0 : 1) - (valeurs[b][0] === 'dossier' ? 0 : 1));
  ordre.forEach(i => {
    const r = valeurs[i];
    if (r[6] !== 'à retirer' || !aTraiter(r)) return;
    if (Date.now() - debut > DUREE_MAX_MS) { restants++; return; }
    try {
      const el = r[0] === 'dossier' ? DriveApp.getFolderById(r[3]) : DriveApp.getFileById(r[3]);
      const note = action(el, r);
      sh.getRange(i + 2, 8).setValue(texteEtat + Utilities.formatDate(new Date(), 'Europe/Paris', 'dd/MM/yyyy HH:mm')
        + (note ? ' — ' + note : ''));
      faits++;
    } catch (err) {
      sh.getRange(i + 2, 8).setValue('erreur : ' + err.message);
    }
  });
  const msg = faits + ' élément(s) traité(s).' + (restants ? ' ' + restants + ' restant(s) : relancer la même fonction.' : ' Terminé.');
  Logger.log(msg);
  return msg;
}


// ══════════════════════════════════════════════════════════
// PARTAGES PAR LIEN RESTÉS DANS LES DOSSIERS « Plans » (lot 4b) — LECTURE SEULE
// Jusqu'au lot 4b, ouvrir la tuile « Plans » mettait chaque fichier du dossier Plans d'un chantier en partage
// « toute personne disposant du lien ». La tuile est retirée et l'appli ne pose plus ces partages, mais ceux
// déjà posés restent : c'est Franck qui décide de les retirer (à la main dans Drive).
// listerPartagesPlans() écrit dans l'onglet « Partages Plans » les fichiers et dossiers encore partagés.
// Elle ne modifie RIEN dans le Drive (aucun partage changé, rien de supprimé, rien de déplacé).
// Si le journal dit « À suivre », la relancer : elle reprend où elle s'était arrêtée.
// ══════════════════════════════════════════════════════════
const SHEET_PARTAGES_PLANS = 'Partages Plans';
const ENTETES_PARTAGES_PLANS = ['Chantier', 'Chemin', 'Nom', 'Élément', 'Type de partage', 'Modifié le', 'Identifiant'];
const TEXTES_PARTAGE = {
  ANYONE_WITH_LINK: 'toute personne disposant du lien', ANYONE: 'public (trouvable sur Internet)',
  DOMAIN_WITH_LINK: 'toute personne du domaine disposant du lien', DOMAIN: 'toute personne du domaine',
};
const TEXTES_DROIT = { VIEW: 'lecture', COMMENT: 'commentaire', EDIT: 'modification' };

function listerPartagesPlans() {
  const debut = Date.now();
  const tempsDepasse = () => Date.now() - debut > DUREE_MAX_MS;
  const props = PropertiesService.getScriptProperties();
  const sh = feuille_(SHEET_PARTAGES_PLANS, ENTETES_PARTAGES_PLANS);
  let suite = null;
  try { suite = JSON.parse(props.getProperty('PARTAGES_PLANS_SUITE') || 'null'); } catch (e) {}
  // Une reprise n'est suivie que si elle est récente ET si l'onglet contient exactement ce qu'elle y avait écrit :
  // sinon (relance des jours plus tard, onglet supprimé ou modifié entre-temps) la liste serait annoncée « terminée »
  // alors qu'il y manquerait les premiers chantiers. Dans le doute, on repart de zéro.
  if (suite && (!(Date.now() - Number(suite.debut) < 3600000) || Math.max(0, sh.getLastRow() - 1) !== Number(suite.lignes))) suite = null;
  if (!suite) {
    // Nouvelle liste : l'ancienne est effacée (cet onglet n'est qu'un état des lieux, il ne sert à aucun retour arrière)
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, ENTETES_PARTAGES_PLANS.length).clearContent();
    suite = { apres: '', chantiers: 0, sansPlans: 0, incomplets: 0, partages: 0, lignes: 0, debut: Date.now() };
  }
  const chantiers = dossiersChantiersConnus_();
  // Nom du dossier Plans : celui de dossiers.json s'il existe (sinon le nom par défaut, sans créer le fichier : lecture seule)
  const cheminPlans = fichierDossiers_(DriveApp.getFolderById(driveRootId_())) ? dossiers_().documents.plans : DOSSIERS_DEFAUT.documents.plans;
  const cheminsPlans = [cheminPlans, DOSSIERS_DEFAUT.documents.plans, 'Plans'].filter((c, i, t) => c && t.indexOf(c) === i);
  let fini = true, faitsCePassage = 0;
  for (let i = 0; i < chantiers.length; i++) {
    const ch = chantiers[i];
    if (suite.apres && ch.id <= suite.apres) continue;   // déjà fait lors d'un passage précédent
    if (tempsDepasse()) { fini = false; break; }
    const lignes = [];
    // 4 : le dossier du chantier lui-même, s'il est partagé (tout ce qu'il contient l'est alors aussi)
    partageDe_(ch.dossier, ch.nom, '', 'dossier du chantier', lignes);
    const plans = [];
    cheminsPlans.forEach(c => sousDossiersParChemin_(ch.dossier, c).forEach(d => { if (!plans.some(x => x.getId() === d.getId())) plans.push(d); }));
    let complet = true;
    for (let k = 0; k < plans.length && complet; k++) complet = partagesDuDossier_(plans[k], ch.nom, plans[k].getName(), lignes, tempsDepasse);
    // Limite de temps au milieu d'un chantier : il sera refait en entier au passage suivant. S'il est le premier
    // du passage, il ne tiendra jamais dans un passage : ce qui a été vu est écrit, avec une ligne « liste incomplète »
    if (!complet && faitsCePassage) { fini = false; break; }
    suite.partages += lignes.length;
    if (!complet) { lignes.push([ch.nom, '', '⚠ liste incomplète pour ce chantier (trop d’éléments pour un seul passage)', '', '', '', '']); suite.incomplets++; }
    // Les lignes sont écrites AVANT de noter où l'on en est : rien n'est perdu si l'exécution est coupée
    if (lignes.length) sh.getRange(sh.getLastRow() + 1, 1, lignes.length, ENTETES_PARTAGES_PLANS.length).setValues(lignes.map(l => l.map(cellule_)));
    suite.apres = ch.id; suite.chantiers++; faitsCePassage++; suite.lignes += lignes.length;
    if (!plans.length) suite.sansPlans++;
    props.setProperty('PARTAGES_PLANS_SUITE', JSON.stringify(suite));
  }
  const n = suite.partages;   // les éléments partagés (les lignes « ⚠ liste incomplète » ne comptent pas)
  let msg;
  if (!fini) {
    msg = 'À suivre : ' + suite.chantiers + ' dossier(s) de chantier parcouru(s) sur ' + chantiers.length + ', ' + n
      + ' ligne(s) dans l’onglet « ' + SHEET_PARTAGES_PLANS + ' ». Relancer listerPartagesPlans() pour continuer.';
  } else {
    props.deleteProperty('PARTAGES_PLANS_SUITE');
    msg = ['Liste terminée : ' + n + ' ligne(s) dans l’onglet « ' + SHEET_PARTAGES_PLANS + ' » (fichiers et dossiers encore partagés par lien dans les dossiers « ' + cheminPlans + ' » des chantiers).',
      suite.chantiers + ' dossier(s) de chantier parcouru(s), dont ' + suite.sansPlans + ' sans dossier « ' + cheminPlans + ' ».',
      suite.incomplets ? '⚠ ' + suite.incomplets + ' chantier(s) avec une liste incomplète (voir les lignes ⚠ de l’onglet).' : '',
      'Rien n’a été modifié dans le Drive : c’est vous qui décidez de retirer ces partages (dans Drive : clic droit → Partager → « Accès limité »).',
      'Un élément peut être partagé seulement parce que le dossier qui le contient l’est : commencez par les dossiers, du plus haut au plus bas, puis relancez cette liste pour voir ce qui reste.',
      'Les raccourcis ne sont pas suivis : seul le partage du raccourci est lu, pas celui du fichier qu’il désigne.',
    ].filter(Boolean).join('\n');
  }
  Logger.log(msg);
  return msg;
}

// Dossiers de chantier connus : ceux de l'onglet « Dossiers chantiers » et les sous-dossiers de la racine
// (hors dossiers techniques et corbeille), sans doublon, toujours dans le même ordre (par identifiant) pour la reprise
function dossiersChantiersConnus_() {
  const parId = {};
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_DOSSIERS);   // lu seulement : jamais créé ici
  (sh ? sh.getDataRange().getValues().slice(1) : []).forEach(l => {
    const id = String(l[2] || '').trim();
    if (!id || parId[id]) return;
    try { const d = DriveApp.getFolderById(id); if (!d.isTrashed()) parId[id] = { id: id, nom: String(l[0] || d.getName()), dossier: d }; } catch (e) {}
  });
  const it = DriveApp.getFolderById(driveRootId_()).getFolders();
  while (it.hasNext()) {
    const d = it.next();
    if (d.isTrashed() || estDossierTechnique_(d) || parId[d.getId()]) continue;
    parId[d.getId()] = { id: d.getId(), nom: d.getName(), dossier: d };
  }
  return Object.keys(parId).sort().map(id => parId[id]);
}

// Tous les sous-dossiers « A/B » d'un dossier (Drive accepte plusieurs dossiers du même nom : aucun n'est oublié)
function sousDossiersParChemin_(parent, chemin) {
  const morceaux = String(chemin || '').split('/').map(x => x.trim()).filter(Boolean);
  if (!morceaux.length) return [];
  let niveau = [parent];
  morceaux.forEach(nom => {
    const suivants = [];
    niveau.forEach(d => { const it = d.getFoldersByName(nom); while (it.hasNext()) { const x = it.next(); if (!x.isTrashed()) suivants.push(x); } });
    niveau = suivants;
  });
  return niveau;
}

// Ajoute à « lignes » l'élément (dossier ou fichier) s'il est partagé ; LECTURE SEULE.
function partageDe_(el, chantier, chemin, type, lignes) {
  let acces, droit = '';
  try { acces = String(el.getSharingAccess()); droit = String(el.getSharingPermission()); }
  catch (e) { acces = 'ILLISIBLE'; droit = e.message; }
  if (acces === 'PRIVATE') return;
  const texte = acces === 'ILLISIBLE' ? 'partage illisible (' + droit + ') : à regarder dans Drive'
    : (TEXTES_PARTAGE[acces] || acces) + (TEXTES_DROIT[droit] ? ' — ' + TEXTES_DROIT[droit] : '');
  let date = '';
  try { date = Utilities.formatDate(el.getLastUpdated(), 'Europe/Paris', 'dd/MM/yyyy'); } catch (e) {}
  lignes.push([chantier, chemin, el.getName(), type, texte, date, el.getId()]);
}
// Ajoute à « lignes » le dossier (s'il est partagé), ses fichiers partagés, puis ses sous-dossiers ; LECTURE SEULE.
// Renvoie false si la limite de temps est atteinte avant la fin.
function partagesDuDossier_(dossier, chantier, chemin, lignes, tempsDepasse) {
  const SEP = ' › ';   // comme l'onglet du lot 0 (« / » apparaît dans certains noms)
  const noter = (el, type) => partageDe_(el, chantier, chemin, type, lignes);
  noter(dossier, 'dossier');
  const fichiers = dossier.getFiles();
  while (fichiers.hasNext()) {
    if (tempsDepasse()) return false;
    const f = fichiers.next();
    if (!f.isTrashed()) noter(f, 'fichier');
  }
  const sous = dossier.getFolders();
  while (sous.hasNext()) {
    if (tempsDepasse()) return false;
    const d = sous.next();
    if (!d.isTrashed() && !partagesDuDossier_(d, chantier, chemin + SEP + d.getName(), lignes, tempsDepasse)) return false;
  }
  return true;
}


// ══════════════════════════════════════════════════════════
// COPIE TEST UNIQUEMENT — remplace les vraies adresses par des variantes de celle de Franck
// (franck+contact1@…, qui arrivent dans sa boîte), pour qu'aucun essai n'écrive à un vrai conducteur ou client.
// Refuse de tourner si le Sheet ne s'appelle pas « … TEST … » ou si la propriété ENVIRONNEMENT ≠ TEST.
// ══════════════════════════════════════════════════════════
function anonymiserCopieTest() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (propriete_('ENVIRONNEMENT') !== 'TEST' || !/TEST/i.test(ss.getName())) {
    const msg = 'Refusé : à lancer seulement sur la copie TEST (Sheet nommé « … TEST … » et propriété ENVIRONNEMENT = TEST).';
    Logger.log(msg);
    return msg;
  }
  const admin = emailAdmin_();
  const at = admin.indexOf('@');
  const variante = n => admin.slice(0, at) + '+' + n + admin.slice(at);
  let n = 0;
  [[SHEET_CONTACTS, 3], [SHEET_CONTACT_NOTES, 2]].forEach(([nom, col]) => {
    const sh = ss.getSheetByName(nom);
    if (!sh || sh.getLastRow() < 2) return;
    const plage = sh.getRange(2, col, sh.getLastRow() - 1, 1);
    plage.setValues(plage.getValues().map(r => [r[0] ? variante('contact' + (++n)) : '']));
  });
  const msg = n + ' adresse(s) remplacée(s) par des variantes de ' + admin + '.';
  Logger.log(msg);
  return msg;
}

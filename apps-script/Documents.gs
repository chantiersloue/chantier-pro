// ═══════════════════════════════════════════════════════════════
// Loué App — Documents.gs : fabrication des PDF et envois par type de fiche
// Les fichiers .gs du projet partagent les mêmes constantes et fonctions.
// ═══════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
// PDF D'UN MODÈLE, CONTRÔLÉ (lot 1, retouche R1)
// Le modèle place les photos d'après une ESTIMATION de la hauteur du contenu (photo de la page 1) et la zone utile
// d'une page A4 (pages de photos). Le moteur PDF de Google n'est pas exactement celui de l'aperçu : on compte les pages
// du PDF obtenu. Une page de plus que prévu (photo rejetée, page blanche) → on refait le PDF UNE fois, avec le format
// de page réel, la photo de la page 1 sur une page à elle et des pages de photos moins hautes, et on garde celui des
// deux qui a le moins de pages. (Quelques secondes de plus, rarement ; aussi pour un texte de plusieurs pages.)
// ═══════════════════════════════════════════════════════════════
function pdfDuModele_(modele, d, nom) {
  const html = modele(d, esc_);
  const blob = HtmlService.createHtmlOutput(html).getAs('application/pdf').setName(nom);
  if (html.indexOf('data-mep=') < 0) return blob;   // pas de photo : rien à contrôler
  const info = infoPdf_(blob);
  if (!info.pages) { console.log('Mise en page : nombre de pages illisible dans le PDF de Google, contrôle impossible'); return blob; }
  const prevues = pagesPrevues_(html);
  if (info.pages <= prevues) return blob;
  const d2 = Object.assign({}, d, { _mepSansPage1: true, _mepMargeEnPlus: 10 });
  if (info.l && info.h) d2._mepFormat = { l: info.l, h: info.h };
  const html2 = modele(d2, esc_);
  const blob2 = HtmlService.createHtmlOutput(html2).getAs('application/pdf').setName(nom);
  const info2 = infoPdf_(blob2);
  // On compare les pages EN TROP (le PDF refait a normalement une page prévue de plus : la photo de la page 1
  // y a sa propre page) ; à égalité, le PDF refait est gardé (pages de photos moins hautes, format réel)
  const enTrop = info.pages - prevues, enTrop2 = info2.pages ? info2.pages - pagesPrevues_(html2) : Infinity;
  const garde2 = enTrop2 <= enTrop;
  console.log('Mise en page : ' + info.pages + ' pages pour ' + prevues + ' prévues (format ' + info.l + ' × ' + info.h + ' mm) ; '
    + 'refait : ' + (info2.pages || '?') + ' pages pour ' + pagesPrevues_(html2) + ' prévues → ' + (garde2 ? 'PDF refait gardé' : 'premier PDF gardé'));
  return garde2 ? blob2 : blob;
}
// Pages prévues : pages du contenu (estimées par le modèle) + une par saut de page des photos
function pagesPrevues_(html) {
  const contenu = Number((html.match(/data-mep-contenu="(\d+)"/) || [])[1] || 1);
  return contenu + (html.match(/page-break-before:always/g) || []).length;
}
// Nombre de pages et format (mm) d'un PDF, lus dans le fichier ; {} si illisible
function infoPdf_(blob) {
  let t = '';
  try { t = blob.getDataAsString('ISO-8859-1'); } catch (e) { return {}; }
  const pages = (t.match(/\/Type\s*\/Page(?![s\w])/g) || []).length;
  const m = t.match(/\/MediaBox\s*\[\s*([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s*\]/);
  const mm = x => Math.round(Number(x) * 25.4 / 72);
  return { pages: pages, l: m ? mm(m[3] - m[1]) : 0, h: m ? mm(m[4] - m[2]) : 0 };
}

// ═══════════════════════════════════════════════════════════════
// NOTE DE RÉUNION
// ═══════════════════════════════════════════════════════════════
// contexte (lot 8b) : { id (numéro de fiche créé par le téléphone), auteurId, auteurNom }. Absent pour une page d'avant le
// lot 1 (aucun numéro de fiche : la note part comme avant, sans numéro de compte rendu, car on ne saurait pas la reconnaître
// si elle était renvoyée).
function traiterNoteReunion(data, brut, contexte) {
  const now = new Date();
  // Lot 1 : PDF fabriqué par le modèle unique (modeles/note.js, copié dans Modeles.gs), le même que l'aperçu de la page
  const d = validerImages_(brut);
  if (!d.date) d.date = Utilities.formatDate(now, 'Europe/Paris', 'dd/MM/yyyy');

  // Lot 8 : la note est notée dans l'onglet « Comptes rendus » AVANT le PDF (une ligne, jamais deux fois la même fiche).
  // Serveur occupé (verrou) : rien n'est fabriqué ni envoyé, le téléphone garde la note et réessaie. Onglet illisible :
  // la note part quand même.
  const idFiche = contexte && contexte.id ? String(contexte.id) : '';
  const qui = contexte ? (contexte.auteurId ? (contexte.auteurNom || contexte.auteurId) + ' (' + contexte.auteurId + ')' : 'sans compte') : 'sans compte';
  if (idFiche) crEnregistrer_(idFiche, Object.assign({}, brut, { date: d.date }), qui);
  // Nouvelle page : « remarques » est le texte saisi, « commentaires » en est une copie lisible par un ancien serveur.
  // Ancienne page, ancienne fiche en attente : « commentaires » est le texte saisi.
  if (typeof brut.remarques === 'string') d.commentaires = brut.remarques;
  delete d.remarques;

  const nomPDF = nomFichier_(`Note_${brut.chantier||'—'}_${String(d.date).replace(/\//g,'-')}.pdf`);
  const blob   = pdfDuModele_(modele_note, d, nomPDF);   // fabriqué une seule fois (contrôlé : R1)

  // Classement Drive (lot 1.5 : dossier « note » de dossiers.json, 05 - CHANTIER/COMPTE RENDU par défaut)
  const fichier = classerDocument_('note', blob, brut.chantier, d.date);
  if (idFiche && fichier) crNoterPdf_(idFiche, fichier.getName());

  // Mail : textes échappés (data), le PDF en pièce jointe
  const chantier = data.chantier || '—', auteur = data.auteur || '—';
  const ligneObjet = data.objet ? '<tr><td style="color:#6A6460;padding:3px 14px 3px 0">Objet</td><td>' + data.objet + '</td></tr>' : '';
  const sujet = `[Loué App] Note de réunion — ${brut.chantier||'—'}${brut.objet?' — '+brut.objet:''}`;
  const corps = `<div style="font-family:Arial,sans-serif;font-size:13px">
    <p>Bonjour,</p>
    <p>Veuillez trouver <strong>en pièce jointe</strong> la note de réunion.</p>
    <table style="font-size:12px;border-collapse:collapse;margin:12px 0">
      <tr><td style="color:#6A6460;padding:3px 14px 3px 0">Chantier</td><td><strong>${chantier}</strong></td></tr>
      <tr><td style="color:#6A6460;padding:3px 14px 3px 0">Date</td><td>${esc_(d.date)}</td></tr>
      ${ligneObjet}
      <tr><td style="color:#6A6460;padding:3px 14px 3px 0">Rédigé par</td><td>${auteur}</td></tr>
    </table>
    <p style="color:#6A6460;font-size:11px;margin-top:16px">Loué App · ${Utilities.formatDate(now,'Europe/Paris','dd/MM/yyyy HH:mm')}</p>
  </div>`;

  // Destinataires choisis dans la page + copie au conducteur du chantier calculée par le serveur (sinon Franck) :
  // toujours au moins un destinataire, même chantier tapé à la main (comme le quitus, D1-13) — contrôlés par distribuer_
  // Lot 8 : toutes les adresses connues sont servies (lot 0). Le plafond de 10 adresses connues par note est tenu par la
  // page (« + Ajouter » refusé) : une note déjà en attente dans un téléphone garde donc tous ses destinataires.
  // Lot 5b : selon la propriété MAIL_UNIQUE, distribuer_ leur envoie un mail chacune (« non », le défaut) ou un seul mail
  // en copie cachée (« cache », « conducteur ») ; les adresses tapées à la main gardent toujours leur mail séparé.
  const adresses = (Array.isArray(brut.destinataires) ? brut.destinataires : []).concat([emailConducteurChantier_(brut.chantier) || emailAdmin_()]);
  distribuer_({
    fiche: 'note', chantier: brut.chantier, adresses: adresses,
    sujet: sujet, html: corps, fichier: fichier, nomPDF: nomPDF,
    texte: 'Bonjour,\n\nVeuillez trouver en pièce jointe la note de réunion — ' + (brut.chantier || '—') + '.\n\nLoué App',
    faireBlob: () => blob,
  });
}



// ═══════════════════════════════════════════════════════════════
// BORDEREAU (Organigramme ou Matériaux)
// ═══════════════════════════════════════════════════════════════
function traiterBordereau(data, brut) {
  const isOrga   = brut.type==='bordereau-orga';
  const nomPDF   = nomFichier_(`Bordereau_${isOrga?'Orga':'Mat'}_${brut.chantier||'—'}_${String(brut.date||'').replace(/\//g,'-')}.pdf`);
  // Lot 1 : PDF fabriqué par le modèle unique (modeles/bordereau.js, copié dans Modeles.gs), le même que l'aperçu de la page
  const blob = pdfDuModele_(modele_bordereau, validerImages_(brut), nomPDF);
  // Lot 0 : les bordereaux ont leur propre dossier (ils allaient par erreur dans « Quitus »)
  const fichier = classerDocument_(brut.type === 'bordereau-orga' ? 'bordereau-orga' : 'bordereau-materiaux', blob, brut.chantier, brut.date);
  const sujet = `[Loué App] ${isOrga?'Bordereau Organigramme':'Bordereau Matériaux'} — ${brut.chantier||'—'}`;
  // Copie au conducteur du chantier calculée par le serveur (sinon Franck) : toujours au moins un destinataire
  const adresses = (Array.isArray(brut.destinataires) ? brut.destinataires : []).concat([emailConducteurChantier_(brut.chantier) || emailAdmin_()]);
  distribuer_({
    fiche: brut.type, chantier: brut.chantier, adresses: adresses,
    sujet: sujet, texte: 'Bordereau — ' + (brut.chantier||'—') + '\n\nLoué App', fichier: fichier, nomPDF: nomPDF,
    faireBlob: () => blob,
  });
}

// ═══════════════════════════════════════════════════════════════
// QUITUS
// ═══════════════════════════════════════════════════════════════
function traiterQuitus(data, brut) {
  const chantierBrut    = (brut.chantier||'—') + (brut.precision ? ' — ' + brut.precision : '');
  const nomPDF   = nomFichier_(`Quitus_${chantierBrut}_${String(brut.date||'').replace(/\//g,'-')}.pdf`);
  // Lot 1 : PDF fabriqué par le modèle unique (modeles/quitus.js, copié dans Modeles.gs), le même que l'aperçu de la page
  const blob = pdfDuModele_(modele_quitus, validerImages_(brut), nomPDF);
  const fichier = classerDocument_('quitus', blob, brut.chantier, brut.date, brut.precision);
  const pdfUnique = () => blob;   // le même PDF sert au classement et aux mails
  const sujet = `[Loué App] Quitus — ${chantierBrut}`;
  // Copie au conducteur du chantier calculée par le serveur (sinon Franck) : toujours au moins un destinataire
  const adresses = (Array.isArray(brut.destinataires) ? brut.destinataires : []).concat([emailConducteurChantier_(brut.chantier) || emailAdmin_()]);
  distribuer_({
    fiche: 'quitus', chantier: brut.chantier, adresses: adresses,
    sujet: sujet, texte: `Quitus — ${chantierBrut}\n\nLoué App`, fichier: fichier, nomPDF: nomPDF,
    faireBlob: pdfUnique,
  });
}


// ═══════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════
function traiterFicheCotes(data, brut) {
  const now = new Date();

  // Enregistrement Sheet — protégé contre les erreurs (données brutes, formules neutralisées)
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_COTES);
    if(sheet) {
      (brut.lignes||[]).forEach(l => {
        sheet.appendRow([brut.ref||'', brut.chantier||'', brut.batiment||'', brut.auteur||'', brut.date||'',
          l.logt||'', l.piece||'', l.haut||'', l.lep||'', l.lhf||'',
          l.long||'', l.prof||'', l.pend||'', l.plinthe||'', l.sol||'',
          brut.socle||'', brut.commentaires||'', now].map(cellule_));
      });
    }
  } catch(err) { console.error('Sheet cotes:', err.message); }

  // Email — toujours exécuté
  envoyerEmailCotes(data, now, brut);
}

function envoyerEmailCotes(data, horodatage, brut) {
  // Destinataire calculé par le serveur : le conducteur choisi, sinon Franck
  const emailCond = emailContact_(brut.conducteur);
  const destinataires = [emailCond || emailAdmin_()];

  console.log('Email cotes — conducteur:', brut.conducteur, '| email:', emailCond);

  // Lot 1 : PDF fabriqué par le modèle unique (modeles/cotes.js, copié dans Modeles.gs), le même que l'aperçu de la page
  const htmlPDF = modele_cotes(validerImages_(brut), esc_);

  const nomPDF = nomFichier_(`Cotes_${brut.chantier||'—'}_${brut.date||''}.pdf`);

  // Classement Drive
  let fichier = null;
  const blobPdf = HtmlService.createHtmlOutput(htmlPDF).getAs('application/pdf').setName(nomPDF);
  try {
    fichier = classerDocument_('cotes', blobPdf, brut.chantier, brut.date);
  } catch(err) { console.error('Drive cotes:', err.message); }

  distribuer_({
    fiche: 'cotes', chantier: brut.chantier, adresses: destinataires,
    sujet: `[Loué App] Prise de cotes — ${brut.chantier||'—'}`, fichier: fichier, nomPDF: nomPDF,
    texte: 'Bonjour,\n\nVeuillez trouver ci-joint la fiche de prise de cotes.\n\nLoué App',
    faireBlob: () => blobPdf,
  });
}


// ═══════════════════════════════════════════════════════════════
// FICHE FABRICATION
// ═══════════════════════════════════════════════════════════════
// Lot 16 : contexte = ce que le serveur sait de la fiche (numéro, compte). Réglage « Séries d'atelier » ÉTEINT (ou absent) :
// tout se passe exactement comme avant ce lot. Allumé : numéro automatique pour tout compte actif (Series.gs).
function traiterFicheFabrication(data, brut, contexte) {
  if (seriesAllume_()) return serTraiterFiche_(data, brut, contexte);
  delete brut.typeSerie; delete data.typeSerie;   // éteint : la fiche part EXACTEMENT comme avant (pas de ligne « Type »)
  delete brut.tempsPrevu; delete data.tempsPrevu; // … ni de « Temps prévu » (lot 17)
  fabEnregistrerEtEnvoyer_(data, brut);
}
// La ligne de l'onglet Fabrication, puis le PDF, son rangement et les mails. Rend le fichier rangé dans Drive (ou null).
// options (lot 16, facultatif) : { adresses } = les destinataires décidés par le lot des séries ;
//   { mention } = une phrase ajoutée au mail (la copie du conducteur du chantier, à vérifier) ;
//   { avantRangement } = fonction appelée quand le PDF est prêt, juste avant son rangement dans Drive et les mails.
function fabEnregistrerEtEnvoyer_(data, brut, options) {
  const now = new Date();

  // Enregistrement Sheet — protégé contre les erreurs (données brutes, formules neutralisées)
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_FABRICATION);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_FABRICATION);
      const h = ['N° Série','Chantier','Auteur','Chef Atelier','Conducteur','Date','Délai','Zone','Réf. chantier','Nb Blocs','Commentaires','Horodatage'];
      sheet.appendRow(h);
      sheet.getRange(1,1,1,h.length).setBackground('#1A2B4A').setFontColor('white').setFontWeight('bold');
    }
    // Lot 6 : précision libre du délai, ajoutée EN FIN de ligne (les colonnes existantes ne bougent pas)
    if (!sheet.getRange(1,13).getValue()) {
      sheet.getRange(1,13).setValue('Précision délai').setBackground('#1A2B4A').setFontColor('white').setFontWeight('bold');
    }
    sheet.appendRow([brut.serie||'',brut.chantier||'',brut.auteur||'',brut.chefAtelier||'',brut.conducteur||'',
      brut.date||'',brut.delai||'',brut.zone||'',brut.refChantier||'',(brut.blocs||[]).length,brut.commentaires||'',now,
      brut.delaiPrecision||''].map(cellule_));
  } catch(err) { console.error('Sheet fabrication:', err.message); }

  // Photos uniquement dans le PDF — pas de stockage Drive séparé
  return envoyerEmailFabrication(data, now, brut, options);
}

function envoyerEmailFabrication(data, horodatage, brut, options) {
  // Destinataires calculés par le serveur : chef d'atelier (colonne G = O) + conducteur choisi
  const contacts = getContactsRaw();
  const chefRow  = contacts.find(r=>String(r[6]).toUpperCase()==='O');
  const emailChef = chefRow ? chefRow[2] : null;
  const emailCond = emailContact_(brut.conducteur);
  let destinataires = [...new Set([emailChef,emailCond].filter(Boolean))];
  if (!destinataires.length) destinataires.push(emailAdmin_());
  if (options && Array.isArray(options.adresses) && options.adresses.length) destinataires = options.adresses;   // lot 16

  // Lot 1 : PDF fabriqué par le modèle unique (modeles/fabrication.js, copié dans Modeles.gs), le même que l'aperçu de la page
  const nomPDF = nomFichier_(`Fab_${brut.chantier||'—'}${brut.serie?'_S'+brut.serie:''}_${brut.date||''}.pdf`);
  const blobPdf = pdfDuModele_(modele_fabrication, validerImages_(brut), nomPDF);
  if (options && typeof options.avantRangement === 'function') options.avantRangement();   // lot 16 : à partir d'ici, rien ne sera refait

  // Classement automatique (lot 1.5 : dossier « fabrication » de dossiers.json, 07 - ATELIER par défaut)
  let fichier = null;
  try {
    fichier = classerDocument_('fabrication', blobPdf, brut.chantier, brut.date, brut.serie ? 'S' + brut.serie : '');
  } catch(err) { console.error('Drive fabrication:', err.message); }

  const chantier = data.chantier||'—';
  const ligne = (titre, valeur) => `<tr><td style="color:#6A6460;padding:3px 14px 3px 0">${titre}</td><td>${valeur}</td></tr>`;
  const delaiHtml = `<strong style="color:#9A5600">${data.delai||'—'}</strong>` + (data.delaiPrecision ? ` — ${data.delaiPrecision}` : '');
  // Lot 16 (v11.8) : la phrase du lot des séries, quand la fiche vient d'un compte qui n'est ni conducteur ni admin
  const mention = options && options.mention ? String(options.mention) : '';
  const mentionHtml = mention ? '<p style="padding:8px 10px;background:#FFF6E0;border-left:4px solid #9A5600">' + esc_(mention) + '</p>' : '';
  const corps = `<div style="font-family:Arial,sans-serif;font-size:13px">
    <p>Bonjour,</p>
    <p>Veuillez trouver <strong>en pièce jointe</strong> la fiche de fabrication PDF.</p>
    ${mentionHtml}
    <table style="font-size:12px;border-collapse:collapse;margin:12px 0">
      ${ligne('Chantier', '<strong>' + chantier + '</strong>')}
      ${data.serie ? ligne('N° Série', '<strong>' + data.serie + '</strong>') : ''}
      ${data.typeSerie ? ligne('Type', data.typeSerie) : ''}
      ${data.tempsPrevu ? ligne('Temps prévu', data.tempsPrevu + ' h') : ''}
      ${ligne('Rédigé par', data.auteur||'—')}
      ${ligne('Date', data.date||'—')}
      ${ligne('Délai', delaiHtml)}
    </table>
    <p style="color:#6A6460;font-size:11px;margin-top:16px">Loué App · ${Utilities.formatDate(horodatage,'Europe/Paris','dd/MM/yyyy HH:mm')}</p>
  </div>`;

  // Lot 0 : chaque envoi est protégé (un échec de mail ne fait plus échouer toute la fiche)
  distribuer_({
    fiche: 'fabrication', chantier: brut.chantier, adresses: destinataires,
    sujet: `[Loué App] Fiche fabrication — ${brut.serie?'Série '+brut.serie+' — ':''}${brut.chantier||'—'}`,
    html: corps, fichier: fichier, nomPDF: nomPDF,
    texte: `Bonjour,\n\nFiche de fabrication en pièce jointe — ${brut.chantier||'—'}${brut.serie?' — Série '+brut.serie:''}.\n\n${mention ? mention + '\n\n' : ''}Loué App`,
    faireBlob: () => blobPdf,
  });
  return fichier;
}


// ═══════════════════════════════════════════════════════════════
// UTILITAIRES DRIVE
// ═══════════════════════════════════════════════════════════════

// Trouve ou crée un sous-dossier
function trouverOuCreerSousDossier(parent, nom) {
  const existing = parent.getFoldersByName(nom);
  while (existing.hasNext()) {
    const d = existing.next();
    if (!d.isTrashed()) return d;   // un dossier à la corbeille ne compte pas
  }
  return parent.createFolder(nom);
}

function getContactsRaw() {
  const sc = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_CONTACTS);
  return sc ? sc.getDataRange().getValues().slice(1).filter(r=>r[0]) : [];
}

// ══════════════════════════════════════════════════════════
// DEMANDE D'ABSENCE
// ══════════════════════════════════════════════════════════
function traiterAbsence(data, brut, contexte) {
  // Lot 14 : la ligne « Adresses de la direction » de l'onglet « Réglages » donne 1 à 3 adresses : la demande part à la
  // direction seule, avec ses deux boutons (Absences.gs). Sinon : tout ce qui suit, exactement comme avant — et si la ligne
  // existe mais ne donne aucune adresse, Franck est prévenu (une fois par jour au plus). Une panne de lecture : comme avant.
  let reglage = { installe: false, adresses: [] };
  try { reglage = absReglage_(); } catch (err) { console.error('Réglage de la direction illisible :', err.message); }
  if (reglage.adresses.length) return absTraiter_(brut, contexte || {}, reglage.adresses);
  if (reglage.installe) { try { absAlerterReglage_(reglage); } catch (err) { console.error('Alerte du réglage de la direction :', err.message); } }
  // 1. Sheet « Absences » — mêmes colonnes qu'avant ; protégé contre les erreurs (données brutes, formules neutralisées)
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_ABSENCES);
    if(!sheet) {
      sheet = ss.insertSheet(SHEET_ABSENCES);
      sheet.appendRow(['Horodatage','Demandeur','Date dépôt','Date absence','Durée','Imputation','Motif','Précisions','Email perso']);
      sheet.getRange(1,1,1,9).setFontWeight('bold').setBackground('#1A2B4A').setFontColor('white');
    }
    sheet.appendRow([new Date(), brut.nom||'', brut.dateDepot||'', brut.dateAbsence||'', brut.duree||'',
      brut.imputation||'', brut.motif||'', brut.precisions||'', brut.emailPerso||''].map(cellule_));
  } catch(err) { console.error('Sheet absences:', err.message); }

  // 2. PDF — Lot 1 : modèle unique (modeles/absence.js, copié dans Modeles.gs), le même que l'aperçu de la page
  const htmlPDF = modele_absence(validerImages_(brut), esc_);
  const nomFichier = nomFichier_('Absence_' + String(brut.nom||'').replace(/ /g,'_') + '_' + String(brut.dateAbsence||'').replace(/\//g,'-') + '.pdf');
  const blob = HtmlService.createHtmlOutput(htmlPDF).getAs('application/pdf').setName(nomFichier);   // fabriqué une seule fois

  // 3. Drive (lot 1.5) : ADMINISTRATIF/ABSENCES à la racine (hors chantier), nommé avec la date de la demande et le salarié.
  //    Un mail reporté reprend ce PDF ; il n'est jamais mis à la corbeille (il n'est pas dans _MAILS EN ATTENTE).
  //    Si le rangement échoue (fichier null), on retombe sur l'ancien comportement (PDF temporaire dans _MAILS EN ATTENTE).
  const fichier = classerDocument_('absence', blob, '', brut.dateDepot, brut.nom);

  // 4. Destinataires calculés par le serveur seul : contacts colonne H = O, plus l'email perso
  //    (une adresse inconnue du Sheet est traitée comme « adresse libre » : contenu imposé, plafonds, journal).
  //    La liste « destinataires » envoyée par les anciennes pages (la même, calculée dans la page) est ignorée.
  const notifies = getContactsRaw().filter(r=>String(r[7]).toUpperCase()==='O').map(r=>r[2]);
  const destinataires = [...notifies, brut.emailPerso].filter(Boolean);
  if(!destinataires.length) destinataires.push(emailAdmin_());

  const sujet = `[Loué App] Demande d'absence — ${brut.nom||'?'} — ${brut.dateAbsence||'?'}`;
  const corps = `Bonjour,\n\nVeuillez trouver ci-joint la demande d'absence de ${brut.nom||'?'}.\n\nDate : ${brut.dateAbsence||'?'}\nDurée : ${brut.duree||'?'}\nMotif : ${brut.motif||'?'}\n\nLoué App`;

  distribuer_({
    fiche: 'absence', chantier: '', adresses: destinataires,
    sujet: sujet, texte: corps, fichier: fichier, nomPDF: nomFichier,
    faireBlob: () => blob,
  });
}

// ══════════════════════════════════════════════════════════
// RÉCEPTION SUPPORT
// ══════════════════════════════════════════════════════════
function traiterReceptionSupport(data, brut, contexte) {
  // Lot 15 : le relevé des huisseries banche est une réception support (même dossier, même onglet), avec son propre PDF
  if (brut.lot === 'huisseries') return traiterReleveHuisseries_(brut, contexte);
  const pts   = Array.isArray(brut.points) ? brut.points.filter(p => p) : [];
  const nbOk  = pts.filter(p=>p.state==='ok').length;
  const nbNok = pts.filter(p=>p.state==='nok').length;
  const nbSo  = pts.filter(p=>p.state==='so').length;

  // 1. Sheet — mêmes colonnes qu'avant ; protégé contre les erreurs (données brutes, formules neutralisées)
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const SHEET_REC = 'Réceptions Support';
    let sheet = ss.getSheetByName(SHEET_REC);
    if(!sheet) {
      sheet = ss.insertSheet(SHEET_REC);
      sheet.appendRow(['Horodatage','Chantier','Précision','Signataire','Date','Lot','Nb OK','Nb NOK','Nb SO','Observations']);
      sheet.getRange(1,1,1,10).setFontWeight('bold').setBackground('#0D7A6B').setFontColor('white');
    }
    sheet.appendRow([new Date(), brut.chantier||'', brut.precision||'', brut.signataire||'',
      brut.date||'', brut.lotLabel||'', nbOk, nbNok, nbSo, brut.observations||''].map(cellule_));
  } catch(err) { console.error('Sheet réception support:', err.message); }

  // 2. PDF — Lot 1 : modèle unique (modeles/reception.js, copié dans Modeles.gs), le même que l'aperçu de la page
  const nomFichier = nomFichier_(`Reception_${String(brut.chantier||'').replace(/ /g,'_')}_${String(brut.lotLabel||'').replace(/ /g,'_')}.pdf`);
  const blobPDF = pdfDuModele_(modele_reception, validerImages_(brut), nomFichier);   // fabriqué une seule fois

  // 3. Drive (sous-dossier « Réceptions Support » du chantier)
  const fichier = classerDocument_('reception-support', blobPDF, brut.chantier, brut.date, brut.lotLabel);

  // 4. Destinataires choisis dans la page (+ « destinataire supplémentaire » des pages d'avant la refonte)
  //    et copie au conducteur du chantier calculée par le serveur (sinon Franck) — contrôlés par distribuer_
  const destinataires = (Array.isArray(brut.destinataires) ? brut.destinataires : [])
    .concat(brut.destSupp ? [brut.destSupp] : [])
    .concat([emailConducteurChantier_(brut.chantier) || emailAdmin_()]);

  const sujet = `[Loué App] Réception Support — ${brut.chantier||'?'} — ${brut.lotLabel||'?'}`;
  const corps = `Bonjour,\n\nVeuillez trouver ci-joint la fiche de réception support.\n\nChantier : ${brut.chantier||'?'}\nLot : ${brut.lotLabel||'?'}\nBilan : ${nbOk} conforme(s) / ${nbNok} non conforme(s)\n\nLoué App`;

  distribuer_({
    fiche: 'reception-support', chantier: brut.chantier, adresses: destinataires,
    sujet: sujet, texte: corps, fichier: fichier, nomPDF: nomFichier,
    faireBlob: () => blobPDF,
  });
}

// ══════════════════════════════════════════════════════════
// RÉCEPTION SUPPORT — RELEVÉ DES HUISSERIES BANCHE (lot 15)
// Les règles de l'avis (conforme / non conforme) et le PDF sont dans modeles/huisseries.js (copié dans Modeles.gs) :
// la page et le serveur calculent avec les MÊMES fonctions. Les données du téléphone sont bornées par hb_normaliser.
// contexte (donné par recevoirFiche_) : essaiAvant ('sans-photos' : le PDF complet ne passe pas → il part SANS ses
// photos, gardées dans Drive ; 'pdf-erreur' : il a échoué une fois → un essai complet de plus), marquer() (marque
// d'étape dans l'onglet Envois), dossierPhotos, debut. Le traitement remplit photosGardees et note.
// ORDRE : PDF → rangement dans Drive → marque « rangé » → mails → ligne du Sheet → photos gardées à part.
// Rien de définitif (ligne du Sheet, déplacement des photos) n'est fait tant que la fiche peut encore être retraitée.
// ══════════════════════════════════════════════════════════
const RELEVE_PDF_LENT_MS = 150000;   // un PDF complet qui échoue après 2 min 30 : pas de second essai complet (limite de Google : 6 min)
function traiterReleveHuisseries_(brut, contexte) {
  contexte = contexte || {};
  const marquer = typeof contexte.marquer === 'function' ? contexte.marquer : () => {};
  const debut = contexte.debut || Date.now();
  const d = validerImages_(brut);
  const b = hb_bilan(d);
  const LOT = 'Huisseries banche';
  // En-tête : seuls des textes sont lus (hb_texte : un objet envoyé à la place d'un texte donne un texte vide)
  const chantier = hb_texte(brut.chantier, 200).trim(), precision = hb_texte(brut.precision, 80).trim();
  const signataire = hb_texte(brut.signataire, 100).trim(), date = hb_texte(brut.date, 20).trim();
  const obs = hb_texte(brut.observations, 5000).trim();
  const nbPhotos = b.n.huisseries.concat(b.n.remarques).reduce((s, x) => s + x.photos.length, 0);

  // 1. PDF d'abord (c'est l'étape lourde : si elle échoue, rien n'est encore écrit, et le nouvel essai ne double rien).
  // Sans photo : le PDF complet, un échec est renvoyé au téléphone, qui réessaiera (comme les autres fiches).
  // Avec photos : premier échec → nouvel essai complet (panne passagère ?) ; second échec, échec très long, ou
  // exécution coupée pendant le PDF → le PDF part SANS ses photos.
  const nomFichier = nomFichier_('Reception_' + chantier.replace(/ /g, '_') + '_Huisseries_banche.pdf');
  const faire = o => pdfDuModele_((x, e) => modele_huisseries(x, e, o), d, nomFichier);
  let blobPDF = null;
  if (!(nbPhotos && contexte.essaiAvant === 'sans-photos')) {
    marquer(ETAPE_PDF);
    try { blobPDF = faire({}); }
    catch (err) {
      if (!nbPhotos) throw err;
      const lent = Date.now() - debut > RELEVE_PDF_LENT_MS, second = contexte.essaiAvant === 'pdf-erreur';
      if (!second || lent) throw new Error((second || lent ? PDF_SANS_PHOTOS : PDF_A_REFAIRE) + (err && err.message));
      console.error('Relevé des huisseries : PDF complet impossible une seconde fois (' + err.message + ') → sans les photos');
    }
  }
  const sansPhotos = !blobPDF;
  if (sansPhotos) {
    contexte.photosGardees = true;   // les photos ne sont pas dans le PDF : leur dossier ne part jamais à la corbeille
    blobPDF = faire({ sansPhotos: nbPhotos });
  }

  // 2. Drive (même dossier que les réceptions support), puis la marque : à partir d'ici, une exécution coupée n'est pas refaite
  const fichier = classerDocument_('reception-support', blobPDF, chantier, date, 'HUISSERIES BANCHE' + (precision ? ' ' + precision : ''));
  if (fichier) marquer(ETAPE_RANGE + (sansPhotos ? ' — PDF sans ses ' + nbPhotos + ' photo(s)' : ''));

  // 3. Destinataires choisis dans la page et copie au conducteur du chantier (sinon Franck) — contrôlés par distribuer_
  // L'objet commence comme celui des autres réceptions support (les purges des mails envoyés le reconnaissent)
  const sujet = '[Loué App] Réception Support — ' + (chantier || '?') + ' — ' + LOT + (precision ? ' — ' + precision : '');
  const reprises = b.reprises.map(r => '- ' + r.ou + ' : ' + r.quoi).join('\n');
  const corps = 'Bonjour,\n\nVeuillez trouver ci-joint le relevé des huisseries banche (réception support).\n\n'
    + 'Chantier : ' + (chantier || '?') + (precision ? '\nLocalisation : ' + precision : '') + '\n'
    + hb_verdict(b) + '\n' + hb_compte(b) + '\n'
    + (reprises ? '\nReprises à effectuer :\n' + reprises + '\n' : '')
    + (sansPhotos ? '\nLes photos n’ont pas pu être mises dans le PDF : elles sont gardées à part dans le Drive.\n' : '')
    + '\nLoué App';
  let echec = null;
  try {
    distribuer_({
      fiche: 'reception-support', chantier: chantier,
      adresses: (Array.isArray(brut.destinataires) ? brut.destinataires : []).concat([emailConducteurChantier_(chantier) || emailAdmin_()]),
      sujet: sujet, texte: corps, fichier: fichier, nomPDF: nomFichier,
      faireBlob: () => blobPDF,
    });
  } catch (err) { echec = err; }
  // La fiche est close si tout est parti, ou si une partie des mails est partie (le serveur la note « traité (incomplet) »).
  // Sinon le téléphone la renverra : rien de définitif n'est fait, et le prochain essai part directement sans photos.
  const close = !echec || mailsPartis_() > 0;
  if (!close) {
    if (sansPhotos && !echec.occupe && !echec.refusDefinitif) throw new Error(PDF_SANS_PHOTOS + echec.message);
    throw echec;
  }

  // 4. Sheet — onglet des réceptions support, mêmes colonnes (Nb OK / Nb NOK : huisseries conformes / non conformes)
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const SHEET_REC = 'Réceptions Support';
    let sheet = ss.getSheetByName(SHEET_REC);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_REC);
      sheet.appendRow(['Horodatage','Chantier','Précision','Signataire','Date','Lot','Nb OK','Nb NOK','Nb SO','Observations']);
      sheet.getRange(1,1,1,10).setFontWeight('bold').setBackground('#0D7A6B').setFontColor('white');
    }
    sheet.appendRow([new Date(), chantier, precision, signataire, date, LOT, b.ok, b.nok, 0,
      '[' + hb_compte(b) + ']' + (obs ? ' ' + obs : '')].map(cellule_));
  } catch (err) { console.error('Sheet relevé des huisseries :', err.message); }

  // 5. Photos gardées à part (PDF parti sans elles) : rangées à côté du PDF, et dit à trois endroits
  if (sansPhotos) garderPhotosDuReleve_(contexte, fichier, chantier, nbPhotos);

  if (echec) throw echec;   // mails partis en partie : recevoirFiche_ note « traité (incomplet) » et prévient Franck
}

// Le PDF d'un relevé est parti sans ses photos : leur dossier est rangé à côté du PDF (sinon il reste dans
// « _PHOTOS EN COURS », vidé au bout de 7 jours), et l'endroit est écrit dans l'onglet Envois (contexte.note), dans
// le Journal et dans un mail d'alerte (un seul par jour : c'est pourquoi l'onglet Envois et le Journal le disent à chaque fois).
function garderPhotosDuReleve_(contexte, fichier, chantier, nbPhotos) {
  let deplace = false;
  try {
    if (fichier && contexte.dossierPhotos) { contexte.dossierPhotos.moveTo(fichier.getParents().next()); deplace = true; }
  } catch (err) { console.error('Relevé des huisseries : dossier des photos pas déplacé :', err.message); }
  let ou;
  if (deplace) {
    let nom = String(contexte.id || '');
    try { nom = 'PHOTOS - ' + fichier.getName().replace(/\.pdf$/i, ''); contexte.dossierPhotos.setName(nom); }
    catch (err) { try { nom = contexte.dossierPhotos.getName(); } catch (e) {} }
    ou = 'le dossier « ' + nom + ' », à côté du PDF dans le Drive du chantier';
  } else if (contexte.dossierPhotos) {
    // Resté dans « _PHOTOS EN COURS » : ce dossier est nettoyé au bout de 7 jours (corbeille), il faut le dire
    ou = 'le dossier « _PHOTOS EN COURS » du Drive, sous le numéro ' + String(contexte.id || '?')
      + ' (à déplacer au plus vite : ce dossier est vidé automatiquement au bout de 7 jours)';
  } else {
    ou = 'aucun dossier du Drive : le serveur ne les a pas gardées (les redemander à la personne qui a fait le relevé)';
  }
  contexte.note = 'PDF sans ses ' + nbPhotos + ' photo(s) ; elles sont dans ' + ou;
  journal_({ fiche: 'reception-support', chantier: chantier }, '', 'photos à part', contexte.note);
  try {
    alerte_('Le relevé d’huisseries du chantier « ' + chantier.slice(0, 80) + ' » est parti SANS ses ' + nbPhotos
      + ' photo(s) : Google n’a pas réussi à fabriquer le PDF avec elles. Les photos sont dans ' + ou
      + '. Pour la suite : moins d’huisseries par relevé.', 'relevephotos');
  } catch (err) { console.error('Relevé des huisseries : alerte pas partie :', err.message); }
}

// ══════════════════════════════════════════════════════════
// ATTESTATION
// ══════════════════════════════════════════════════════════
function traiterAttestation(data, brut) {
  // 1. Sheet — mêmes colonnes qu'avant ; protégé contre les erreurs (données brutes, formules neutralisées)
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const SHEET_ATT = 'Attestations';
    let sheet = ss.getSheetByName(SHEET_ATT);
    if(!sheet){
      sheet = ss.insertSheet(SHEET_ATT);
      sheet.appendRow(['Horodatage','Type','Chantier','Précision','Signataire','Date','Référence','Objet/DAS N°']);
      sheet.getRange(1,1,1,8).setFontWeight('bold').setBackground('#6B3FA0').setFontColor('white');
    }
    const objetOuDas = brut.typeAttest==='das' ? (brut.dasNumero||'') : String(brut.objet||'').substring(0,100);
    sheet.appendRow([new Date(), brut.typeLabel||'', brut.chantier||'', brut.precision||'',
      brut.signataire||'', brut.date||'', brut.ref||'', objetOuDas].map(cellule_));
  } catch(err) { console.error('Sheet attestation:', err.message); }

  // 2. PDF — Lot 1 : modèle unique (modeles/attestation.js, copié dans Modeles.gs), le même que l'aperçu de la page.
  // La qualité du signataire vient TOUJOURS de l'onglet Contacts (colonne B), jamais de la page.
  const d = validerImages_(brut);
  const ligneSig = getContactsRaw().find(r => String(r[0]).trim().toLowerCase() === String(brut.signataire||'').trim().toLowerCase());
  d.qualite = ligneSig ? String(ligneSig[1]||'') : '';
  const nomFichier = nomFichier_(`Attestation_${String(brut.typeLabel||'').replace(/ /g,'_')}_${String(brut.chantier||'').replace(/ /g,'_')}.pdf`);
  const blob = pdfDuModele_(modele_attestation, d, nomFichier);   // fabriqué une seule fois (contrôlé : R1)
  const fichier = classerDocument_('attestation', blob, brut.chantier, brut.date, brut.typeLabel);

  // 3. Mail au conducteur du chantier, calculé par le serveur (sinon Franck) — contrôlé par distribuer_
  const destinataires = [emailConducteurChantier_(brut.chantier) || emailAdmin_()];
  const sujet=`[Loué App] Attestation — ${brut.typeLabel||''} — ${brut.chantier||'?'}`;
  const corps=`Bonjour,\n\nVeuillez trouver ci-joint l'attestation.\n\nType : ${brut.typeLabel||'?'}\nChantier : ${brut.chantier||'?'}\nSignataire : ${brut.signataire||'?'}\n\nLoué App`;
  distribuer_({
    fiche: 'attestation', chantier: brut.chantier, adresses: destinataires,
    sujet: sujet, texte: corps, fichier: fichier, nomPDF: nomFichier,
    faireBlob: () => blob,
  });
}

// ══════════════════════════════════════════════════════════
// SÉRIES D'ATELIER — un numéro demandé par un skill du PC (action « serieSkill ») — contrat : docs/contrat-series.md
//
// ÉTEINT PAR DÉFAUT. Tant que la propriété du script SERIES_CLE_SKILL n'existe pas, cette action répond « pas en service »,
// quoi qu'on lui envoie. C'est Franck qui l'allume (genererCleSkill) et qui l'éteint (eteindreCleSkill), dans l'éditeur.
//
// CE QUE ÇA FAIT : la même chose que l'écran « Nouvelle série » d'un conducteur (un chantier, un type, une semaine → un numéro),
// demandée par le programme outils/serie_skill.py du PC de Franck, sans compte de l'appli. Aucun mail, aucun PDF, aucun fichier.
//
// LES GARDE-FOUS
//   - la clé : 48 caractères tirés au hasard, montrés par genererCleSkill dans le journal d'exécution (il reste lisible quelques
//     jours dans « Exécutions » de l'éditeur, pour le compte Google de l'appli seulement). Le serveur n'en garde qu'une empreinte
//     (signée avec la clé secrète du serveur) : lire les propriétés du script ne donne pas la clé. Changer la clé secrète du
//     serveur (changerCle) éteint la demande par un skill ;
//   - une clé fausse reçoit la MÊME réponse que « pas en service » (on ne sait pas, de l'extérieur, si c'est allumé) ; la
//     première de la journée est notée au Journal et Franck reçoit un mail (un par jour au plus) ;
//   - le chantier doit être écrit comme dans l'onglet Chantiers, le type doit être dans la liste, la semaine s'écrit AAAA-Sxx ;
//   - un repère est obligatoire (c'est lui qui distingue deux séries du même chantier, du même type et de la même semaine) ;
//   - SKILL_MAX_PAR_JOUR numéros par jour au plus (compté sous le verrou, dans serInscrire_) ;
//   - la même demande (même identifiant) rend le même numéro : relancer ne crée pas de doublon. Si cette série a été ANNULÉE
//     entre-temps, la demande est refusée (jamais un numéro annulé rendu comme bon) ;
//   - la réponse donne les « voisines » : les autres séries non annulées du même chantier, du même type et de la même semaine.
// ══════════════════════════════════════════════════════════
const SKILL_PROP = 'SERIES_CLE_SKILL';
const SKILL_MAX_PAR_JOUR = 30;
const SKILL_PROP_REFUS = 'SKILL_CLE_REFUSEE';   // le dernier jour où une clé fausse a été notée (une seule propriété, réécrite)
const SKILL_COMPTE = '(skill)';             // « Demandée par » du journal des séries ; les parenthèses : jamais l'identifiant d'un compte
const SKILL_AUTEUR = 'Skill du PC';
const SKILL_REFUS = { ok: false, code: 'INDISPONIBLE', message: 'La demande de numéro par un skill n’est pas en service.' };

function skillEmpreinte_(cle) { return signer_('serieSkill|' + String(cle)); }
function skillAllume_() { return !!String(propriete_(SKILL_PROP) || '').trim(); }

// Une clé fausse alors que c'est allumé : la première de la journée est notée et signalée, les suivantes ne font rien
// (pas de ligne par essai : quelqu'un qui insiste ne remplit pas le Journal). Le jour est écrit AVANT la ligne et le mail.
function skillCleRefusee_() {
  try {
    const props = PropertiesService.getScriptProperties(), jour = jour_();
    if (props.getProperty(SKILL_PROP_REFUS) === jour) return;
    props.setProperty(SKILL_PROP_REFUS, jour);
    journal_({ fiche: 'Série (skill)' }, '', 'refusé', 'Demande de numéro de série par un skill : clé refusée');
    alerte_('Une demande de numéro de série « par un skill » est arrivée avec une clé fausse.\n\n'
      + 'Si c’est toi (fichier _prive/serie-skill.json mal recopié) : lance eteindreCleSkill puis genererCleSkill, et recopie la nouvelle clé.\n'
      + 'Si ce n’est pas toi : rien n’a été créé. Pour fermer cette porte, lance eteindreCleSkill dans l’éditeur Apps Script.', 'serieskill');
  } catch (err) { console.error('skillCleRefusee_ :', err && err.message); }
}

// Le nom du chantier tel qu'il est écrit dans l'onglet Chantiers ('' s'il n'y est pas) ; majuscules et espaces en trop ignorés
function skillChantier_(texte) {
  const net = v => String(v === null || v === undefined ? '' : v).replace(/\s+/g, ' ').trim();
  const voulu = net(texte).toLowerCase();
  if (!voulu) return '';
  const lignes = lignesChantiers_();
  for (let i = 0; i < lignes.length; i++) if (net(lignes[i][0]).toLowerCase() === voulu) return net(lignes[i][0]).slice(0, 120);
  return '';
}

function serSkill_(corps) {
  const refus = (code, message) => ({ ok: false, code: code, message: message });
  const attendue = String(propriete_(SKILL_PROP) || '').trim();
  if (!attendue) return SKILL_REFUS;
  const cle = String(corps.cle === null || corps.cle === undefined ? '' : corps.cle);
  let bonne = false;
  // (une panne ici — clé secrète du serveur absente — rend la même réponse que « pas en service » : rien ne dit « allumé »)
  try { bonne = /^[0-9a-f]{48}$/.test(cle) && egaux_(skillEmpreinte_(cle), attendue); } catch (err) { console.error('serSkill_ :', err && err.message); return SKILL_REFUS; }
  if (!bonne) { skillCleRefusee_(); return SKILL_REFUS; }
  if (!seriesAllume_()) return refus('INDISPONIBLE', 'Les séries d’atelier ne sont pas en service.');
  const id = String(corps.id || '');
  if (!/^sk-[0-9a-f]{40}$/.test(id)) return refus('DONNEES_INVALIDES', 'Demande illisible (identifiant).');
  const chantier = skillChantier_(corps.chantier), type = serTypeConnu_(corps.type);
  if (!chantier) return refus('CHANTIER_INCONNU', 'Chantier inconnu : il doit être écrit exactement comme dans l’appli (onglet Chantiers).');
  if (!type) return refus('TYPE_INCONNU', 'Type de série inconnu : il doit être pris dans la liste de l’écran « Nouvelle série ».');
  if (!serLundiDeCode_(corps.semaine)) return refus('DONNEES_INVALIDES', 'La semaine souhaitée s’écrit AAAA-Sxx (exemple : 2027-S05).');
  const semaine = String(corps.semaine).trim();
  const repere = String(corps.repere === null || corps.repere === undefined ? '' : corps.repere).replace(/\s+/g, ' ').trim().slice(0, 80);
  if (!repere) return refus('DONNEES_INVALIDES', 'Il faut un repère (bâtiment, niveau…) : c’est lui qui distingue deux séries du même chantier.');
  let r;
  try {
    r = serInscrire_(id, { chantier: chantier, type: type, semaine: semaine, demandeePar: SKILL_COMPTE, auteur: SKILL_AUTEUR,
      resume: 'Série demandée par un skill — ' + repere, precision: repere, heuresFiche: corps.heures, quantites: corps.quantites, maxParJour: SKILL_MAX_PAR_JOUR }, 'bureau');
  } catch (err) {
    if (err && err.plafond) return refus('PLAFOND', 'Déjà ' + SKILL_MAX_PAR_JOUR + ' séries demandées par un skill aujourd’hui : la suite demain, ou par l’écran « Nouvelle série ».');
    if (err && err.occupe) return refus('SERVEUR_OCCUPE', 'Serveur occupé : relance dans un instant (pas de doublon).');
    throw err;
  }
  const s = r.serie;
  if (!r.nouveau) {
    // Une demande déjà servie : le même numéro, SAUF si la série n'est plus bonne (annulée) ou si l'identifiant est celui d'autre chose
    if (s.demandeePar !== SKILL_COMPTE || s.chantier !== chantier || s.type !== type) return refus('DONNEES_INVALIDES', 'Demande illisible (identifiant déjà pris).');
    if (s.etat !== SER_ETAT.validee) return refus('SERIE_ANNULEE', 'La série ' + s.numero + ' de cette demande a été annulée dans l’appli. Pour en créer une nouvelle, change le repère.');
  }
  let registre = true;
  try { serRegistreSynchroniser_(id); } catch (err) { registre = false; console.error('Registre des séries :', err.message); }
  // Les autres séries non annulées du même chantier, du même type et de la même semaine (un doublon possible : à montrer à Franck)
  let voisines = [];
  try {
    voisines = serLignes_(serJournal_()).map((l, i) => serObjet_(l, i + 2))
      .filter(x => x.ref !== id && x.etat === SER_ETAT.validee && x.chantier === s.chantier && x.type === s.type && x.semaine === s.semaine && x.numero)
      .map(x => x.numero).slice(-10);
  } catch (err) { console.error('serSkill_, voisines :', err && err.message); }
  return { ok: true, code: 'OK', message: 'Série ' + s.numero, data: { numero: s.numero, chantier: s.chantier, type: s.type, semaine: s.semaine,
    registre: registre, deja: !r.nouveau, voisines: voisines } };
}

// ── À LANCER À LA MAIN dans l'éditeur Apps Script ──
// Allume la demande par un skill et montre la clé dans le journal d'exécution. Refuse s'il existe déjà une clé (elle ne serait plus
// bonne sur le PC) : pour en changer, eteindreCleSkill d'abord.
function genererCleSkill() {
  const props = PropertiesService.getScriptProperties();
  if (String(props.getProperty(SKILL_PROP) || '').trim()) {
    const m = 'Refusé : une clé existe déjà (la demande par un skill est allumée). Pour en changer : lancer eteindreCleSkill, puis de nouveau genererCleSkill.';
    Logger.log(m); return m;
  }
  const cle = aleatoire_(48);
  props.setProperty(SKILL_PROP, skillEmpreinte_(cle));
  const texte = 'Demande de numéro de série par un skill : ALLUMÉE sur ce serveur (' + environnementReel_().env + ').\n'
    + 'La clé (à recopier dans le fichier _prive/serie-skill.json du PC, et nulle part ailleurs) :\n' + cle + '\n'
    + 'Elle n’est pas gardée par le serveur ; ce journal d’exécution, lui, reste lisible quelques jours dans « Exécutions ».\n'
    + 'Pour éteindre : lancer eteindreCleSkill.';
  Logger.log(texte);
  return texte;
}
function eteindreCleSkill() {
  PropertiesService.getScriptProperties().deleteProperty(SKILL_PROP);
  const texte = 'Demande de numéro de série par un skill : ÉTEINTE (la clé ne marche plus).';
  Logger.log(texte);
  return texte;
}
// Une ligne pour verifierConfig (la clé n'est jamais affichée)
function verifierSkill_() {
  try {
    const refusee = String(propriete_(SKILL_PROP_REFUS) || '');
    return '➖ Numéro de série demandé par un skill : ' + (skillAllume_() ? 'ALLUMÉ (une clé existe ; eteindreCleSkill pour éteindre)' : 'éteint (genererCleSkill pour allumer)')
      + (refusee ? ' ; dernière clé fausse reçue le ' + refusee : '');
  }
  catch (e) { return '❌ Numéro de série demandé par un skill : contrôle impossible (' + String(e && e.message).slice(0, 200) + ')'; }
}

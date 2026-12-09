// Lot 15 — essais contre le VRAI serveur de la copie TEST, par la porte de service : node tests/reel-lot15.js [huisseries]
// (lancé par Claude, après un envoi « --avec-porte » de la branche du groupe A ; ce n'est PAS un test automatique de la série :
// il parle à Google. Ne jamais le lancer contre la production : il ne connaît que l'adresse de la copie TEST.)
// [huisseries] : nombre d'huisseries du grand relevé, 25 par défaut (3 photos chacune, donc 75 photos).
//
// Ce qu'il MESURE, et que le faux Google des autres tests ne peut pas prouver :
//   - le vrai Google fabrique le PDF d'un relevé avec ses photos et le range dans le dossier des réceptions du chantier d'essai ;
//   - combien de temps il met pour 75 photos (limite : 6 minutes par exécution), combien pèse le PDF, combien de pages ;
//   - si Google n'y arrive pas : le repli prévu fonctionne (PDF sans photos, photos gardées à côté, alerte), sans boucle sans fin ;
//   - un relevé renvoyé n'est pas traité deux fois.
// Garde-fous avant d'écrire quoi que ce soit : la porte répond, l'environnement est TEST, le serveur est celui de CETTE
// branche (empreinte), il reste au moins 10 mails possibles aujourd'hui, le Drive visé est celui de TEST, le chantier
// d'essai existe et son conducteur n'est pas une autre personne que Franck.
// Mails envoyés : 2 (un par relevé), à l'adresse de Franck, plus 1 alerte à Franck si le repli sert. Aucun autre destinataire.
// Ce qui reste après l'essai, dans la copie TEST seulement : 2 PDF « … HUISSERIES BANCHE … » (et, en cas de repli, un dossier
// « PHOTOS - … ») dans le Drive, 2 lignes dans l'onglet « Réceptions Support ». Rien n'est effacé par cet essai.
// Les photos sont fabriquées par tests/photos_essai.py (Python + Pillow) : aucune vraie photo de chantier.
// Aucun secret n'est affiché : la clé et les jetons de session restent dans _prive/.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const porte = require('../outils/porte.js');
const { deploiementTest } = require('../outils/envoyer-test.js');
const { assembler } = require('../outils/construire.js');

const URL_TEST = deploiementTest().url;
const CHANTIER = 'CHANTIER TEST AUTO';
const NB = Math.max(1, Math.min(25, Number(process.argv[2]) || 25));
const VERSION = (/VERSION_API = '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Config.gs'), 'utf8')) || [])[1];
let echecs = 0;
function verifier(nom, cond, detail) {
  if (!cond) echecs++;
  console.log((cond ? '  ✓ ' : '  ✗ ') + nom + (cond || detail === undefined ? '' : '\n      ' + String(detail).slice(0, 500)));
}
const pause = ms => new Promise(x => setTimeout(x, ms));
async function poster(corps, maxMs) {
  try {
    const r = await fetch(URL_TEST, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corps), signal: AbortSignal.timeout(maxMs || 180000) });
    const texte = await r.text();
    try { return porte.masquerJetons(JSON.parse(texte)); }
    catch (e) { return { ok: false, code: 'REPONSE_ILLISIBLE', message: 'réponse de Google qui n’est pas du JSON (exécution coupée ?) : ' + texte.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 160) }; }
  } catch (e) { return { ok: false, code: 'SANS_REPONSE', message: e.message }; }
}
const geste = (nom, donnees) => porte.appeler(nom, donnees || null, { maxMs: 150000 });
async function session(id) {
  const r = await geste('session', { id: id });
  if (!r.ok) throw new Error('session ' + id + ' : ' + r.message);
  return porte.lireSession().jeton;   // lu dans _prive/, jamais affiché
}
const graine = Date.now().toString(36);
const court = x => JSON.stringify(x).slice(0, 450);
const p2 = n => String(n).padStart(2, '0');
const AUJOURDHUI = (() => { const d = new Date(); return p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear(); })();
const ranger = async () => { try { await geste('fermerSessions'); await geste('retirerDeclencheurs'); } catch (x) {} };

// Un relevé de n huisseries (3 photos chacune) ; sur cinq : une en saisie rapide « conforme » (sans cote), une en saisie rapide « non conforme » (940 au milieu), une hors plage avec ses trois cotes
function releve(nom, n, idsPhotos) {
  return { type: 'reception-support', lot: 'huisseries', lotLabel: 'Huisseries banche', chantier: CHANTIER, precision: 'ESSAI AUTOMATIQUE ' + nom,
    signataire: 'ESSAI AUTOMATIQUE', date: AUJOURDHUI, observations: 'Essai automatique du lot 15', signature: '', destinataires: [],
    portes: [{ id: 'p1', nom: 'porte d’essai', theo: '933', min: '933', max: '937', hTheo: '', hMin: '', hMax: '' }],
    huisseries: Array.from({ length: n }, (_, i) => ({ repere: 'ESSAI-' + p2(i + 1), porte: 'p1', largeur: i % 5 === 0 ? 'ok' : i % 5 === 3 ? 'nok' : '', hauteurAvis: '',
      haut: i % 5 === 0 || i % 5 === 3 ? '' : '934', milieu: i % 5 === 0 ? '' : i % 5 >= 3 ? '940' : '935', pied: i % 5 === 0 || i % 5 === 3 ? '' : '936', hauteur: '',
      aplomb: '', aplombMm: '', aplombNote: '', force: '', note: '', photos: [0, 1, 2].map(k => ({ photoRef: idsPhotos[i * 3 + k] })) })),
    remarques: [] };
}
// Envoie les photos une par une (comme le téléphone), en réessayant si le serveur est occupé
async function envoyerPhotos(jeton, idFiche, fichiers, prefixe) {
  const ids = [];
  let octets = 0;
  const debut = Date.now();
  for (let i = 0; i < fichiers.length; i++) {
    const contenu = fs.readFileSync(fichiers[i]);
    const id = 'photo-auto-' + graine + '-' + prefixe + p2(i);
    octets += contenu.length;
    let r = null;
    for (let k = 0; k < 6; k++) {
      r = await poster({ action: 'photo', id: id, fiche: idFiche, mime: 'image/jpeg', data: contenu.toString('base64'), jeton: jeton, saisiPar: 'auto-poseur' }, 90000);
      if (r.ok || ['SERVEUR_OCCUPE', 'SANS_REPONSE', 'REPONSE_ILLISIBLE'].indexOf(r.code) < 0) break;
      await pause(4000);
    }
    if (!r.ok) throw new Error('photo ' + (i + 1) + ' refusée : ' + court(r));
    ids.push(id);
    if ((i + 1) % 15 === 0) console.log('    … ' + (i + 1) + ' photos envoyées');
  }
  return { ids: ids, octets: octets, secondes: Math.round((Date.now() - debut) / 1000) };
}
const envoyerFiche = (jeton, id, donnees) => poster({ action: 'fiche', id: id, jeton: jeton, saisiPar: 'auto-poseur', donnees: donnees }, 420000);

(async () => {
  console.log('Lot 15 — essais réels sur la copie TEST (' + new Date().toLocaleString('fr-FR') + ') — grand relevé : ' + NB + ' huisseries, ' + NB * 3 + ' photos');
  // ── Photos d'essai (fabriquées sur le PC) ──
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'loue-l15r-'));
  const fab = spawnSync('python', [path.join(__dirname, 'photos_essai.py'), dossier, String(NB * 3 + 3)], { encoding: 'utf8' });
  if (fab.status !== 0) throw new Error('photos d’essai non fabriquées (Python et Pillow sont nécessaires) : ' + String(fab.stderr || fab.stdout).slice(-300));
  console.log('    ' + String(fab.stdout).trim());
  const fichiers = fs.readdirSync(dossier).filter(n => /\.jpg$/.test(n)).sort().map(n => path.join(dossier, n));

  // ── Garde-fous ──
  const etat = await geste('etat');
  if (!etat.ok) throw new Error('la porte de service ne répond pas (' + (etat.code || '') + ') : envoyer d’abord le serveur « --avec-porte »');
  verifier('la porte répond, environnement TEST, serveur ' + etat.data.version + ' (empreinte ' + etat.data.empreinte + ')', etat.data.environnement === 'TEST' && etat.data.version === VERSION, court(etat.data));
  if (etat.data.environnement !== 'TEST' || etat.data.version !== VERSION) throw new Error('environnement ou version inattendus : essais annulés');
  if (etat.data.mailsPossibles < 10) throw new Error('moins de 10 mails possibles aujourd’hui (' + etat.data.mailsPossibles + ') : essais reportés');
  const attendue = assembler(true).empreinte;
  let suite = 0;
  for (let essai = 0; essai < 40 && suite < 6; essai++) {
    const e = await geste('etat');
    if (e.ok && e.data.empreinte === attendue) suite++;
    else { suite = 0; await pause(15000); }
  }
  verifier('le serveur de cette branche (empreinte ' + attendue + ') répond 6 fois de suite', suite >= 6, 'empreinte lue : ' + etat.data.empreinte);
  if (suite < 6) throw new Error('le serveur en ligne n’est pas celui de cette branche : refaire l’envoi « --avec-porte », ou attendre');
  const pc = await geste('preparerComptes'), ch = await geste('preparerChantier');
  verifier('comptes et chantier d’essai prêts', pc.ok && ch.ok, court([pc, ch]));
  if (!pc.ok || !ch.ok) throw new Error('préparatifs incomplets : aucun relevé d’essai n’est envoyé');
  const dest = (await geste('destinatairesEssai')).data;
  if (!dest.racineDriveNommeeTest) throw new Error('le dossier Drive de ce serveur ne s’appelle pas « … TEST … » : essais annulés');
  if (!dest.chantierEssaiPresent) throw new Error('le chantier d’essai est absent de la copie TEST : essais annulés');
  if (dest.conducteurChantierEssai === 'AUTRE PERSONNE') throw new Error('le chantier d’essai a pour conducteur une autre personne que Franck : essais annulés (elle recevrait un mail d’essai)');
  const avant = (await geste('lireReleves')).data || {};
  console.log('    avant l’essai : ' + JSON.stringify(avant));
  const jeton = await session('auto-poseur');

  // ── 1. Petit relevé : 1 huisserie, 3 photos ──
  const idA = 'fiche-auto-' + graine + '-ha';
  const pa = await envoyerPhotos(jeton, idA, fichiers.slice(0, 3), 'a');
  const ra = await envoyerFiche(jeton, idA, releve('A', 1, pa.ids));
  verifier('petit relevé (1 huisserie, 3 photos) enregistré, un mail', ra.ok && (ra.data || {}).envoyes === 1, court(ra));
  const apresA = (await geste('lireReleves')).data || {};
  verifier('VRAI GOOGLE : le PDF est rangé avec les réceptions du chantier d’essai, il contient les photos (' + Math.round((apresA.octets || 0) / 1024) + ' Ko, ' + apresA.pages + ' page(s))',
    apresA.fichiers === (avant.fichiers || 0) + 1 && apresA.octets > pa.octets * 0.5 && apresA.dossiersPhotos === (avant.dossiersPhotos || 0), court([avant, apresA, pa.octets]));
  if (!ra.ok) throw new Error('le petit relevé ne passe pas : le grand n’est pas tenté');

  // ── 2. Grand relevé : NB huisseries, 3 photos chacune ──
  const idB = 'fiche-auto-' + graine + '-hb';
  const pb = await envoyerPhotos(jeton, idB, fichiers.slice(3, 3 + NB * 3), 'b');
  verifier(NB * 3 + ' photos reçues une par une (' + Math.round(pb.octets / 1024) + ' Ko en tout, ' + pb.secondes + ' s, soit ' + (pb.secondes / (NB * 3)).toFixed(1) + ' s par photo)', pb.ids.length === NB * 3, court(pb));
  const debut = Date.now();
  let rb = await envoyerFiche(jeton, idB, releve('B', NB, pb.ids));
  const secondes = Math.round((Date.now() - debut) / 1000);
  let repli = false;
  if (rb.ok) {
    console.log('    MESURE : PDF de ' + NB * 3 + ' photos fabriqué, rangé et envoyé en ' + secondes + ' s (limite de Google : 360 s)');
  } else {
    // Google n'y est pas arrivé (ou a coupé l'exécution) : le téléphone réessaierait. On fait pareil, comme lui.
    console.log('    PREMIER ESSAI SANS SUCCÈS après ' + secondes + ' s : ' + court(rb));
    for (let k = 0; k < 12 && !rb.ok; k++) {
      await pause(60000);
      rb = await envoyerFiche(jeton, idB, releve('B', NB, pb.ids));
      console.log('    nouvel essai ' + (k + 1) + ' : ' + (rb.ok ? 'enregistré' : (rb.code || '') + ' ' + String(rb.message || '').slice(0, 100)));
    }
    repli = true;
  }
  verifier('grand relevé enregistré' + (repli ? ' APRÈS de nouveaux essais (pas de boucle sans fin)' : ' du premier coup') + ', un mail', rb.ok && ((rb.data || {}).envoyes === 1 || rb.code === 'DEJA_RECU'), court(rb));
  const apresB = (await geste('lireReleves')).data || {};
  const sansPhotos = apresB.dossiersPhotos > (avant.dossiersPhotos || 0);
  if (sansPhotos) {
    console.log('    ⚠ RÉSULTAT À RETENIR : Google n’a PAS réussi à fabriquer le PDF avec ses ' + NB * 3 + ' photos. Le relevé est parti SANS photos ;');
    console.log('      elles sont gardées dans un dossier « PHOTOS - … » à côté du PDF (' + apresB.photosGardees + ' fichier(s)). Refaire l’essai avec moins d’huisseries : node tests/reel-lot15.js 12');
    verifier('repli : le PDF sans photos est rangé, les ' + NB * 3 + ' photos sont gardées à côté', apresB.fichiers === apresA.fichiers + 1 && apresB.photosGardees >= NB * 3, court(apresB));
  } else {
    verifier('VRAI GOOGLE : le PDF complet est rangé (' + Math.round((apresB.octets || 0) / 1024) + ' Ko, ' + apresB.pages + ' pages), aucune photo laissée de côté',
      apresB.fichiers === apresA.fichiers + 1 && apresB.octets > pb.octets * 0.5, court([apresA, apresB, pb.octets]));
  }
  // ── 3. Le même relevé renvoyé (réponse perdue) : rien n'est refait ──
  const encore = await envoyerFiche(jeton, idB, releve('B', NB, pb.ids));
  const apresC = (await geste('lireReleves')).data || {};
  verifier('le même relevé renvoyé : « déjà reçu », aucun second PDF', encore.code === 'DEJA_RECU' && apresC.fichiers === apresB.fichiers, court([encore, apresC]));

  // ── Rangement ──
  const fin = await geste('fermerSessions');
  verifier('sessions d’essai fermées, comptes d’essai désactivés', fin.ok, court(fin));
  await geste('retirerDeclencheurs');
  const etatFin = (await geste('etat')).data;
  verifier('copie TEST en ordre : aucun déclencheur d’essai, transition intacte', !(etatFin.declencheurs || []).length && etatFin.transitionARetablir === false, court(etatFin));
  const partis = etat.data.mailsPossibles - etatFin.mailsPossibles;
  verifier('compteur de mails du compte : ' + partis + ' de moins (2 attendus, 3 avec l’alerte du repli)', partis >= 2 && partis <= 4, partis);
  try { fs.rmSync(dossier, { recursive: true, force: true }); } catch (e) {}
  console.log(echecs ? '\n' + echecs + ' vérification(s) en échec' : '\nTout est bon. À regarder à la main dans le Drive de TEST : les deux PDF « … HUISSERIES BANCHE … » (présentation, coupure des pages, netteté des photos).');
  if (echecs) process.exitCode = 1;
})().catch(async e => { console.log('\nARRÊT : ' + e.message); await ranger(); process.exitCode = 1; });

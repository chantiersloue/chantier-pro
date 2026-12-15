// Lot 15 — le relevé des huisseries banche dans un VRAI Chrome, en largeur téléphone :   node tests/lot15-page.test.js
// Demande playwright-cli (npm i -g @playwright/cli) et Python sur le PC ; sinon le test est sauté.
// Lance lui-même le site (http://127.0.0.1:8815) et le faux serveur (8816) : jamais la copie TEST, jamais la production
// (toute demande vers script.google.com est coupée et comptée). Les comptes sont ceux du faux serveur local.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const racine = path.join(__dirname, '..');
const outil = spawnSync('playwright-cli', ['--version'], { shell: true, encoding: 'utf8' });
const python = spawnSync('python', ['--version'], { shell: true, encoding: 'utf8' });
if (outil.status !== 0 || python.status !== 0) { console.log('Lot 15, page : playwright-cli ou Python absent, test sauté'); process.exit(0); }

const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'loue-l15-'));
const SITE = 'http://127.0.0.1:8815/', SERVEUR = 'http://127.0.0.1:8816', API = SERVEUR + '/exec';
const site = spawn('python', ['-m', 'http.server', '8815', '--bind', '127.0.0.1', '--directory', racine], { stdio: 'ignore' });
const faux = spawn('node', [path.join(__dirname, 'faux-serveur.js'), '8816'], { stdio: 'ignore' });

function scenario() {
  return `async page => {
  const BASE = ${JSON.stringify(SITE)}, SERVEUR = ${JSON.stringify(SERVEUR)}, q = 'api=${API}&sw=1', MDP = 'Essai-' + '2026';
  const HB = BASE + 'reception-huisseries.html?' + q;
  const CAPTURE = ${JSON.stringify(process.env.LOUE_CAPTURE || '')};   // LOUE_CAPTURE=chemin.png : garde une image de la carte en saisie rapide
  const ctx = page.context(), r = { versGoogle: 0 };
  await ctx.route(/script\\.google\\.com/, route => { r.versGoogle++; route.abort(); });
  await page.addInitScript(() => { window.__questions = []; window.confirm = m => { window.__questions.push(String(m)); return true; }; });
  const etat = () => page.evaluate(u => fetch(u + '/etat').then(x => x.json()), SERVEUR);
  const file = () => page.evaluate(() => LOUE.stockage.tout('file').then(l => l.filter(e => e.etat !== 'erreur').length));
  const attendreFileVide = async n => { for (let i = 0; i < (n || 60); i++) { await page.waitForTimeout(500); if (!(await file())) return true; } return false; };
  const message = () => page.evaluate(() => (document.getElementById('loue-message') || {}).textContent || '');
  const taper = async (champ, texte) => { await page.click('#huisseries-liste .carte [data-champ="' + champ + '"]'); await page.keyboard.type(texte); };
  // Ce que le poseur voit de la carte ouverte, des cartes repliées et du bilan
  const vue = () => page.evaluate(() => { const c = document.querySelector('#huisseries-liste .carte'), a = c && c.querySelector('.h-avis');
    return { avis: a ? a.textContent : '', classe: a ? a.className : '', rouges: c ? Array.from(c.querySelectorAll('.cote-input.hors')).map(e => e.dataset.champ) : [],
      valeurs: c ? ['haut', 'milieu', 'pied'].map(k => (c.querySelector('[data-champ="' + k + '"]') || { value: null }).value) : [],
      repere: c ? c.querySelector('[data-champ="repere"]').value : '', cases: c ? c.querySelectorAll('.cote-input').length : -1,
      choix: c ? Array.from(c.querySelectorAll('[data-largeur].active,[data-hauteur].active')).map(e => (e.dataset.largeur ? 'l:' + e.dataset.largeur : 'h:' + e.dataset.hauteur)) : [],
      corriger: c ? c.querySelectorAll('[data-force]').length : -1,
      repliees: Array.from(document.querySelectorAll('#huisseries-liste .h-resume')).map(b => b.textContent.replace(/\\s+/g, ' ').trim()),
      bilan: document.getElementById('bilan').textContent, bilanClasse: document.getElementById('bilan').className,
      actif: document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.champ || '' : '',
      largeur: document.documentElement.scrollWidth <= innerWidth }; });
  // De vraies photos (1600 × 1200, ou en hauteur), fabriquées dans la page puis données à la page comme le ferait la galerie
  const photos = (de, rang, n) => page.evaluate(async a => {
    const cible = (a[0] === 'h' ? huisseries : remarques)[a[1]], fichiers = [];
    for (let i = 0; i < a[2]; i++) {
      const c = document.createElement('canvas'), haute = i === 2; c.width = haute ? 1200 : 1600; c.height = haute ? 1600 : 1200;
      const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, c.width, c.height);
      g.addColorStop(0, '#8a8580'); g.addColorStop(1, '#d9d4cc'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
      for (let k = 0; k < 260; k++) { x.fillStyle = 'hsl(' + ((k * 37 + i * 11 + a[1] * 53) % 360) + ',35%,' + (30 + k % 50) + '%)'; x.fillRect((k * 97 + i * 31) % 1100, (k * 61 + a[1] * 17) % 1100, 20 + k % 90, 10 + k % 60); }
      x.fillStyle = '#111'; x.font = '150px sans-serif'; x.fillText('0.' + (934 + i), 150, 600);
      const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.92));
      fichiers.push(new File([b], 'photo' + i + '.jpg', { type: 'image/jpeg' }));
    }
    ciblePhoto = { de: a[0], ref: cible.id };
    await ajouterPhotos(fichiers);
  }, [de, rang, n]);
  const restaurer = async () => { const b = await page.$('.loue-brouillon [data-oui]'); if (b) { await b.click(); await page.waitForTimeout(2500); } return !!b; };
  const compte = () => page.evaluate(() => ({ huisseries: huisseries.length, remarques: remarques.length, photos: photos.length, portes: portes.map(p => p.nom + ' ' + p.theo + ' ' + p.min + ' ' + p.max),
    chantier: document.getElementById('meta-chantier').value, signataire: document.getElementById('meta-signataire').value,
    vignettes: Array.from(document.querySelectorAll('.vignette img')).filter(i => i.complete && i.naturalWidth > 0).length }));
  const apercu = async () => { await page.evaluate(() => ouvrirApercu()); await page.waitForTimeout(2500);
    const a = await page.evaluate(() => { const d = document.getElementById('apercu-cadre').contentDocument, im = Array.from(d.querySelectorAll('table[data-hb="photos"] img'));
      return { ouvert: document.getElementById('apercu').classList.contains('open'), lignes: d.querySelectorAll('table[data-hb="tableau"] tbody tr').length, blocs: d.querySelectorAll('table[data-hb="photos"]').length,
        images: im.length, chargees: im.filter(i => i.complete && i.naturalWidth > 0).length, parAdresse: im.filter(i => i.src.indexOf('blob:') === 0).length,
        largeurs: Array.from(new Set(im.map(i => i.style.width))).sort(), texte: d.body.innerText.replace(/\\s+/g, ' ').slice(0, 2500), octets: document.getElementById('apercu-cadre').srcdoc.length }; });
    await page.evaluate(() => fermerApercu()); return a; };

  // ── Téléphone remis à neuf, compte d'essai ──
  await ctx.setOffline(false);
  await page.goto(BASE + 'index.html?' + q);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
  await page.reload(); await page.waitForTimeout(1500);
  r.connexion = await page.evaluate(a => { LOUE.deconnecter(); return LOUE.connexion(a[0], a[1]).then(x => x.code); }, ['poseur1', MDP]);
  await page.evaluate(async () => { for (const e of await LOUE.stockage.tout('file')) await LOUE.abandonner(e.id);
    for (const c of ['reception-huisseries', 'reception-huisseries_mis_de_cote']) { try { await LOUE.stockage.supprimer('brouillons', c); } catch (e) {} } });

  // ── 1. On arrive depuis « Réception support », le chantier déjà choisi ──
  await page.goto(BASE + 'reception-support.html?' + q); await page.waitForTimeout(2000);
  await page.fill('#meta-chantier', 'CHANTIER TEST 1');
  r.bouton = await page.evaluate(() => { const b = document.getElementById('btn-huisseries'); return { texte: b.textContent, haut: Math.round(b.getBoundingClientRect().height), largeur: document.documentElement.scrollWidth <= innerWidth }; });
  await page.click('#btn-huisseries'); await page.waitForTimeout(2500);
  r.passage = await page.evaluate(() => ({ page: location.pathname.split('/').pop(), chantier: document.getElementById('meta-chantier').value, env: LOUE_CONFIG.env,
    titre: document.querySelector('.tb-name').textContent, largeur: document.documentElement.scrollWidth <= innerWidth, bilan: document.getElementById('bilan').textContent }));
  if (r.passage.env !== 'local') return JSON.stringify(r);   // sécurité : on ne continue jamais vers un vrai serveur

  // ── 2. Envoi refusé tant qu'il manque l'essentiel ──
  await page.click('#btn-envoyer'); await page.waitForTimeout(500);
  r.refus = await page.evaluate(() => document.getElementById('valBanner').textContent);
  await page.fill('#meta-signataire', 'Kévin ESSAI'); await page.fill('#meta-precision', 'Bât. B – R+1');

  // ── 3. Type de porte : la plage admise est proposée à partir de la cote théorique ──
  await page.fill('#portes-liste [data-champ="nom"]', 'palière BP 1.2');
  await page.click('#portes-liste [data-champ="theo"]'); await page.keyboard.type('933');
  r.plage = await page.evaluate(() => ['min', 'max'].map(c => document.querySelector('#portes-liste [data-champ="' + c + '"]').value));

  // ── 4. Première huisserie : l'avis se calcule pendant la frappe, le clavier ne se ferme pas ──
  await page.click('#btn-ajout-h'); await page.waitForTimeout(400);
  await page.keyboard.type('B101');   // le curseur est déjà dans « Localisation / repère »
  r.neuve = await vue();   // carte neuve : les boutons seulement, aucune case de cote
  // Le bouton « Saisir les 3 cotes » est retiré (08/12). L'appli calcule encore l'avis quand des cotes sont tapées sans jugement :
  // « Non conforme », une cote, puis un second appui sur « Non conforme » retire le choix et garde les cotes
  r.sansTroisCotes = await page.evaluate(() => ({ boutons: Array.from(document.querySelectorAll('#huisseries-liste .carte [data-largeur]')).map(e => e.dataset.largeur), texte: document.body.innerText.indexOf('3 cotes') }));
  await page.click('#huisseries-liste .carte [data-largeur="nok"]'); await page.waitForTimeout(300);
  await taper('haut', '93');
  await page.click('#huisseries-liste .carte [data-largeur="nok"]'); await page.waitForTimeout(300);   // second appui : le choix est retiré, la cote reste
  r.troisCotes = await vue();
  await page.click('#huisseries-liste .carte [data-champ="haut"]'); await page.keyboard.press('End');
  await page.keyboard.type('4'); r.pendant = await vue();   // 93 → 934, le curseur reste dans « Haut »
  await taper('milieu', '0,935'); await page.keyboard.press('Tab');   // tapé en mètres, comme sur l'écran du télémètre
  await page.keyboard.type('936');
  r.h1 = await vue();
  r.boutons = await page.evaluate(() => { const h = s => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().height) : 0; };
    return { ajout: h('#btn-ajout-h'), cote: h('#huisseries-liste .cote-input'), etat: h('#huisseries-liste .state-btn'), photo: h('#huisseries-liste .photo-btns .btn'), envoyer: h('#btn-envoyer') }; });

  // ── 5. Deuxième huisserie : la première se replie ; cote hors plage → non conforme, case rouge, bilan avec réserves ──
  await page.click('#btn-ajout-h'); await page.waitForTimeout(400);
  r.suivante = await vue();   // le repère « B102 » est proposé (pas de clavier), la carte est en saisie rapide (aucune case)
  await page.click('#huisseries-liste .carte [data-largeur="nok"]'); await page.waitForTimeout(300);
  await taper('haut', '934'); await taper('milieu', '940'); await taper('pied', '936');
  await page.click('#huisseries-liste .carte [data-largeur="nok"]'); await page.waitForTimeout(300);   // choix retiré : c'est l'appli qui calcule
  r.h2 = await vue();
  // Aplomb « pas bon » : la case des millimètres s'ouvre, le curseur y va
  const PAS_BON = '#huisseries-liste .carte .state-btn.nok[onclick*="choisirAplomb"]';
  await page.click(PAS_BON); await page.waitForTimeout(300);
  r.aplombActif = await page.evaluate(() => (document.activeElement.dataset || {}).champ || '');
  await page.keyboard.type('4'); r.aplomb = await vue();
  await page.click(PAS_BON); await page.waitForTimeout(300);   // second appui : on retire le choix
  r.sansAplomb = await vue();
  // Avis corrigé à la main, puis retour à l'avis calculé
  await page.evaluate(() => forcer(huisseries[1].id, 'ok')); r.force = await vue();
  await page.evaluate(() => forcer(huisseries[1].id, '')); r.calcule = await vue();
  // Relecture du 04/12 : un avis corrigé à la main ne survit ni à une cote qui change, ni à une plage qui change ;
  // demander l'avis que l'appli calcule déjà n'est pas une correction
  const correction = () => page.evaluate(() => ({ force: huisseries[1].force, message: (document.getElementById('loue-message') || {}).textContent || '',
    bouton: (document.querySelector('#huisseries-liste .carte [data-force].active') || { dataset: {} }).dataset.force,
    avis: document.querySelector('#huisseries-liste .carte .h-avis').textContent, actif: (document.activeElement.dataset || {}).champ || '' }));
  await page.evaluate(() => forcer(huisseries[1].id, 'ok'));
  r.corrige = await correction();
  await taper('pied', '5');   // 936 → 9365 : la cote a changé pendant la frappe
  r.retraitCote = await correction();
  await page.fill('#huisseries-liste .carte [data-champ="pied"]', '936');
  await page.evaluate(() => forcer(huisseries[1].id, 'ok'));
  await page.fill('#portes-liste [data-champ="max"]', '938');
  r.retraitPlage = await correction();
  await page.fill('#portes-liste [data-champ="max"]', '937');
  await page.evaluate(() => forcer(huisseries[1].id, 'nok'));   // déjà « non conforme » par le calcul
  r.memeAvis = await correction();
  // Aucune huisserie et une simple remarque : le bilan ne dit jamais « sans réserve »
  r.bilanRemarque = await page.evaluate(() => { afficherBilan(hb_bilan({ portes: [], huisseries: [], remarques: [{ lieu: 'Palier', texte: 'RAS', reserve: false }] }));
    const el = document.getElementById('bilan'), vu = { classe: el.className, texte: el.textContent, fond: getComputedStyle(el).backgroundColor }; afficherBilan(calcul()); return vu; });
  // Rouvrir la première : la deuxième se replie
  await page.click('#huisseries-liste .h-resume'); await page.waitForTimeout(400);
  r.rouverte = await vue();

  // Relecture du 04/12 : deux ajouts de photos en même temps sur la même huisserie → 3 photos au plus, et pas d'envoi pendant l'ajout
  r.concurrence = await page.evaluate(async () => {
    const fichier = async i => { const c = document.createElement('canvas'); c.width = 800; c.height = 600; const x = c.getContext('2d');
      x.fillStyle = 'hsl(' + i * 60 + ',40%,50%)'; x.fillRect(0, 0, 800, 600);
      const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.9)); return new File([b], 'c' + i + '.jpg', { type: 'image/jpeg' }); };
    const f = [await fichier(0), await fichier(1), await fichier(2), await fichier(3)];
    const id = huisseries[0].id;
    ciblePhoto = { de: 'h', ref: id };
    const a = ajouterPhotos([f[0], f[1]]), b = ajouterPhotos([f[2], f[3]]);
    const pendant = ajoutsEnCours;
    await envoyer();   // pendant l'ajout : refusé avec un message, rien ne part
    const msg = (document.getElementById('loue-message') || {}).textContent || '';
    const file = (await LOUE.stockage.tout('file')).length;
    await Promise.all([a, b]);
    const n = photos.filter(p => p.de === 'h' && p.ref === id).length;
    photos.filter(p => p.de === 'h' && p.ref === id).map(p => p.id).forEach(retirerPhoto);
    return { pendant: pendant, msg: msg, file: file, n: n, apres: ajoutsEnCours, reste: photos.length, huisseries: huisseries.length };
  });

  // ── 6. Photos : 3 par huisserie au plus, réduites à 640 points ──
  await photos('h', 1, 4); await page.waitForTimeout(300);
  r.troisMax = await message();
  r.photos = await page.evaluate(() => photos.map(p => [p.w, p.h, p.blob.size, p.de]));
  // ── 7. Une remarque libre avec une photo ──
  await page.click('#btn-ajout-r'); await page.waitForTimeout(300);
  await page.keyboard.type('Palier R+1');
  await page.fill('#remarques-liste textarea', 'Barre d’écartement tordue');
  await photos('r', 0, 1);
  r.avantBrouillon = await compte(); r.bilanPetit = (await vue()).bilan;

  // ── 8. Brouillon : la page rechargée propose de tout reprendre ──
  await page.waitForTimeout(1800);
  await page.goto(HB); await page.waitForTimeout(2500);
  r.bandeau = await page.evaluate(() => (document.querySelector('.loue-brouillon') || {}).textContent || '');
  r.restaure = await restaurer();
  r.apresBrouillon = await compte(); r.vueRestauree = await vue();

  // ── 9. Aperçu : le même document que le PDF, photos montrées par leur adresse dans le téléphone ──
  r.apercu = await apercu();

  // ── 10. Envoi ──
  await page.click('#btn-envoyer');
  r.partiPetit = await attendreFileVide(80); await page.waitForTimeout(1500);
  r.apresEnvoi = await compte();
  let e = await etat();
  r.serveurPetit = { receptions: e.receptions, sujets: e.mails.map(m => m.sujet).filter(s => /Huisseries banche/.test(s)), pdf: e.pdfs.filter(p => /Huisseries banche/.test(p.sujet)).slice(-1)[0],
    envois: e.envois.slice(1).filter(l => l[2] === 'reception-support').map(l => l[4]) };

  // ── 10 bis. Saisie rapide (04/12) : « Conforme » en un appui ; « Non conforme » : la cote relevée est obligatoire ──
  await page.click('#btn-ajout-h'); await page.waitForTimeout(400);
  await page.keyboard.type('A001');
  await page.click('#huisseries-liste .carte [data-largeur="ok"]'); await page.waitForTimeout(300);
  r.rapideOk = await vue();
  await page.click('#btn-ajout-h'); await page.waitForTimeout(400);
  r.rapideSuivante = await vue();
  await page.click('#huisseries-liste .carte [data-largeur="nok"]'); await page.waitForTimeout(300);
  r.rapideNok = await vue();
  await page.click('#btn-envoyer'); await page.waitForTimeout(500);
  r.rapideRefus = await page.evaluate(() => ({ texte: document.getElementById('valBanner').textContent, file: 0 }));
  r.rapideRefus.file = await file();
  await taper('milieu', '0,940'); await page.keyboard.press('Tab');
  r.rapideCote = await vue();
  await page.click('#huisseries-liste .carte [data-hauteur="nok"]'); await page.waitForTimeout(300);
  r.hauteurActif = await page.evaluate(() => (document.activeElement.dataset || {}).champ || '');
  await page.keyboard.type('1052'); r.rapideHauteur = await vue();
  if (CAPTURE) await page.locator('#huisseries-liste').screenshot({ path: CAPTURE });
  r.rapideBoutons = await page.evaluate(() => Array.from(document.querySelectorAll('#huisseries-liste .carte [data-largeur],#huisseries-liste .carte [data-hauteur]')).map(e => { const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; }));
  // Une troisième carte, seulement proposée (repère « A003 ») : restée vide, elle ne part pas
  await page.click('#btn-ajout-h'); await page.waitForTimeout(400);
  // « Conforme » après avoir tapé une cote : la page demande avant d'effacer
  r.effacer = await page.evaluate(() => { const h = huisseries[2]; choisirLargeur(h.id, 'nok'); h.haut = '950'; choisirLargeur(h.id, 'ok');
    const vu = { largeur: h.largeur, haut: h.haut, question: window.__questions.slice(-1)[0] }; choisirLargeur(h.id, 'ok'); return Object.assign(vu, { apres: h.largeur, vide: huisserieVide(h) }); });
  // Brouillon : les choix de la saisie rapide reviennent
  await page.evaluate(() => prevenir()); await page.waitForTimeout(1800);
  await page.goto(HB); await page.waitForTimeout(2500);
  r.rapideRestaure = await restaurer();
  r.rapideBrouillon = await page.evaluate(() => huisseries.map(h => [h.repere, h.repereAuto, h.largeur, h.haut, h.milieu, h.pied, h.hauteurAvis, h.hauteur]));
  r.rapideApercu = await apercu();
  await page.click('#btn-envoyer');
  r.partiRapide = await attendreFileVide(80); await page.waitForTimeout(1500);
  e = await etat();
  r.serveurRapide = { receptions: e.receptions.length, derniere: e.receptions.slice(-1)[0], pdf: e.pdfs.filter(p => /Huisseries banche/.test(p.sujet)).slice(-1)[0] };
  if (r.serveurRapide.pdf) r.serveurRapide.pdf.texte = r.serveurRapide.pdf.texte.slice(0, 1500);

  // ── 11. Relevé complet : 25 huisseries, 3 photos chacune (75 photos) ──
  await page.evaluate(() => { for (let i = 0; i < 25; i++) { ajouterHuisserie(); Object.assign(huisseries[i], { repere: 'B' + (101 + i), haut: '934', milieu: String(934 + i % 5), pied: '936' }); } afficherHuisseries(); prevenir(); });
  r.limite = await page.evaluate(() => ({ cache: document.getElementById('btn-ajout-h').hidden, info: document.getElementById('huisseries-info').textContent, n: huisseries.length }));
  const t0 = Date.now();
  for (let i = 0; i < 25; i++) await photos('h', i, 3);
  r.dureePhotos = Date.now() - t0;
  r.gros = await page.evaluate(() => ({ photos: photos.length, poids: poidsPhotos(), max: Math.max.apply(null, photos.map(p => p.blob.size)), cotes: Array.from(new Set(photos.map(p => Math.max(p.w, p.h)))) }));
  // Frappe dans une cote avec 75 photos à l'écran : pas de réaffichage, réponse immédiate
  r.frappe = await page.evaluate(() => { const el = document.querySelector('#huisseries-liste .carte [data-champ="haut"]'); el.focus();
    const t = performance.now(); for (let i = 0; i < 10; i++) { el.value = String(930 + i); el.dispatchEvent(new Event('input', { bubbles: true })); }
    const d = (performance.now() - t) / 10;
    el.value = '950'; el.dispatchEvent(new Event('input', { bubbles: true }));
    const avis = document.querySelector('#huisseries-liste .carte .h-avis').textContent, memeCase = el.isConnected && document.activeElement === el;
    el.value = '934'; el.dispatchEvent(new Event('input', { bubbles: true }));
    const t2 = performance.now(); afficherHuisseries(); return { parTouche: Math.round(d * 10) / 10, reaffichage: Math.round(performance.now() - t2), memeCase: memeCase, avis: avis }; });
  r.questionsAvant = await page.evaluate(() => window.__questions.length);
  // Brouillon avec 75 photos : rechargement, tout revient
  await page.evaluate(() => prevenir()); await page.waitForTimeout(3500);
  await page.goto(HB); await page.waitForTimeout(3000);
  r.restaureGros = await restaurer(); await page.waitForTimeout(1500);
  r.grosRestaure = await compte();
  const t1 = Date.now(); r.apercuGros = await apercu(); r.dureeApercu = Date.now() - t1 - 2500;
  await page.click('#btn-envoyer');
  r.partiGros = await attendreFileVide(240); await page.waitForTimeout(1500);
  e = await etat();
  r.serveurGros = { receptions: e.receptions.length, derniere: e.receptions.slice(-1)[0], pdf: e.pdfs.filter(p => /Huisseries banche/.test(p.sujet)).slice(-1)[0],
    envois: e.envois.slice(1).filter(l => l[2] === 'reception-support').map(l => l[4]) };
  if (r.serveurGros.pdf) r.serveurGros.pdf.texte = r.serveurGros.pdf.texte.slice(0, 400);

  // ── 12. Sans réseau : la page s'ouvre, le relevé est rangé dans le téléphone, il part au retour du réseau ──
  await ctx.setOffline(true);
  await page.goto(HB).catch(() => {}); await page.waitForTimeout(2500);
  r.horsReseau = await page.evaluate(() => ({ titre: (document.querySelector('.tb-name') || {}).textContent || '', info: (document.getElementById('listes-info') || {}).textContent || '',
    modele: typeof modele_huisseries, portes: typeof portes !== 'undefined' ? portes.length : -1 }));
  if (r.horsReseau.modele === 'function') {
    await restaurer();
    await page.fill('#meta-chantier', 'CHANTIER TEST 1'); await page.fill('#meta-signataire', 'Kévin ESSAI');
    await page.click('#portes-liste [data-champ="theo"]'); await page.keyboard.press('Control+a'); await page.keyboard.type('933');
    await page.click('#btn-ajout-h'); await page.waitForTimeout(300); await page.keyboard.type('C201');
    await page.click('#huisseries-liste .carte [data-largeur="ok"]'); await page.waitForTimeout(300);   // saisie rapide, sans réseau
    await page.click('#btn-envoyer'); await page.waitForTimeout(2500);
    r.horsReseau.refus = await page.evaluate(() => document.getElementById('valBanner').classList.contains('show') ? document.getElementById('valBanner').textContent : '');
    r.horsReseau.enFile = await file(); r.horsReseau.message = await message();
    await ctx.setOffline(false);
    await page.evaluate(() => LOUE.viderFile());
    r.horsReseau.parti = await attendreFileVide(60); await page.waitForTimeout(1000);
    r.horsReseau.receptions = (await etat()).receptions.length;
  }
  await ctx.setOffline(false);
  r.questions = await page.evaluate(() => window.__questions);
  return JSON.stringify(r);
}`;
}

function lancer() {
  const f = path.join(dossier, 'scenario.js');
  fs.writeFileSync(f, scenario());
  spawnSync('playwright-cli', ['-s=loue-l15', 'close'], { shell: true });
  spawnSync('playwright-cli', ['-s=loue-l15', 'open', '--browser=chrome', '--mobile', 'about:blank'], { shell: true, encoding: 'utf8' });
  const sortie = spawnSync('playwright-cli', ['-s=loue-l15'].concat(process.env.LOUE_DEBUG ? [] : ['--raw'], ['run-code', '--filename=' + f]), { shell: true, encoding: 'utf8', timeout: 900000 });
  if (process.env.LOUE_DEBUG) fs.writeFileSync(process.env.LOUE_DEBUG, JSON.stringify({ status: sortie.status, signal: sortie.signal, out: sortie.stdout, err: sortie.stderr }, null, 1));
  const ligne = (sortie.stdout || '').split(/\r?\n/).map(l => l.trim()).filter(l => /^"\{/.test(l)).pop();
  if (!ligne) throw new Error('scénario sans résultat : ' + String((sortie.error && sortie.error.message) || '') + ' ' + (sortie.stdout || sortie.stderr || '').slice(-900));
  return JSON.parse(JSON.parse(ligne));
}

let reussis = 0, echecs = 0;
function verifier(nom, cond, detail) {
  if (cond) { reussis++; console.log('  ✓ ' + nom); } else { echecs++; console.log('  ✗ ' + nom + '\n    ' + String(detail).slice(0, 1500)); }
}
const j = x => JSON.stringify(x);

setTimeout(() => {
  console.log('Lot 15 — relevé des huisseries banche (Chrome, largeur téléphone)');
  try {
    const r = lancer();
    if (process.env.LOUE_RESULTAT) fs.writeFileSync(process.env.LOUE_RESULTAT, JSON.stringify(r, null, 1));
    verifier('depuis « Réception support » : un bouton « Huisseries banche » (56 px au moins) ouvre le relevé, le chantier déjà rempli ; rien ne dépasse de l’écran',
      r.connexion === 'CONNECTE' && /Huisseries banche/.test(r.bouton.texte) && r.bouton.haut >= 56 && r.bouton.largeur && r.passage.page === 'reception-huisseries.html'
      && r.passage.chantier === 'CHANTIER TEST 1' && r.passage.env === 'local' && r.passage.largeur && /Aucune huisserie/.test(r.passage.bilan), j([r.connexion, r.bouton, r.passage]));
    verifier('envoi refusé tant qu’il manque le signataire et une huisserie', /signataire manquant/.test(r.refus) && /relevez au moins une huisserie/.test(r.refus), r.refus);
    verifier('type de porte : cote théorique 933 → plage proposée 933 à 937', j(r.plage) === j(['933', '937']), j(r.plage));
    verifier('carte neuve : « Conforme » et « Non conforme » seulement (plus de bouton « 3 cotes »), aucune case de cote',
      r.neuve.cases === 0 && r.neuve.corriger === 0 && /largeur non contrôlée/.test(r.neuve.avis) && j(r.sansTroisCotes.boutons) === j(['ok', 'nok']) && r.sansTroisCotes.texte === -1,
      j([r.neuve, r.sansTroisCotes]));
    verifier('« Non conforme » retiré après une cote : la cote reste dans ses trois cases, l’appli calcule (« Corriger l’avis » proposé)',
      r.troisCotes.cases === 3 && j(r.troisCotes.valeurs) === j(['93', '', '']) && j(r.troisCotes.choix) === j([]) && r.troisCotes.corriger === 3
      && /pas assez de jeu en haut \(93\)/.test(r.troisCotes.avis) && r.troisCotes.largeur, j(r.troisCotes));
    verifier('huisserie suivante : le repère d’après est proposé (B101 → B102) sans ouvrir le clavier, en saisie rapide (aucune case)',
      r.suivante.repere === 'B102' && r.suivante.actif !== 'repere' && r.suivante.cases === 0 && j(r.suivante.choix) === j([]), j(r.suivante));
    verifier('pendant la frappe : pas d’avis « conforme » trop tôt, et le curseur reste dans la case',
      /Non évaluée \(cotes de largeur incomplètes\)/.test(r.pendant.avis) && r.pendant.actif === 'haut', j(r.pendant));
    verifier('trois cotes dans la plage : « Conforme » ; « 0,935 » tapé en mètres devient 935', r.h1.avis === 'Conforme' && / ok$/.test(r.h1.classe) && j(r.h1.valeurs) === j(['934', '935', '936'])
      && /SANS RÉSERVE/.test(r.h1.bilan) && r.h1.largeur, j(r.h1));
    verifier('gros boutons (48 px au moins ; 56 pour ajouter et envoyer)', r.boutons.ajout >= 56 && r.boutons.cote >= 48 && r.boutons.etat >= 48 && r.boutons.photo >= 48 && r.boutons.envoyer >= 48, j(r.boutons));
    verifier('deuxième huisserie : la première se replie avec son résumé ; 940 hors plage → « Non conforme : trop de jeu au milieu (940) », case rouge, bilan avec réserves',
      r.h2.repliees.length === 1 && /B101/.test(r.h2.repliees[0]) && /934 \/ 935 \/ 936/.test(r.h2.repliees[0]) && /Conforme/.test(r.h2.repliees[0])
      && r.h2.avis === 'Non conforme : trop de jeu au milieu (940)' && j(r.h2.rouges) === j(['milieu']) && /AVEC RÉSERVES/.test(r.h2.bilan) && /1 conforme\(s\) · 1 non conforme\(s\)/.test(r.h2.bilan), j(r.h2));
    verifier('aplomb « pas bon » : la case des millimètres prend le curseur, l’avis le dit ; un second appui retire le choix',
      r.aplombActif === 'aplombMm' && /faux aplomb de 4 mm/.test(r.aplomb.avis) && !/aplomb/.test(r.sansAplomb.avis), j([r.aplombActif, r.aplomb.avis, r.sansAplomb.avis]));
    verifier('avis corrigé à la main : « Conforme malgré … (avis corrigé à la main) », puis retour à l’avis calculé',
      /^Conforme malgré : trop de jeu au milieu \(940\) \(avis corrigé à la main\)$/.test(r.force.avis) && /SANS RÉSERVE/.test(r.force.bilan) && r.calcule.avis === 'Non conforme : trop de jeu au milieu (940)', j([r.force, r.calcule.avis]));
    verifier('avis corrigé à la main retiré dès qu’une cote ou la plage change (avec un message, le curseur reste dans la case) ; demander l’avis déjà calculé n’est pas une correction',
      r.corrige.force === 'ok' && r.corrige.bouton === 'ok' && r.retraitCote.force === '' && r.retraitCote.bouton === '' && /corrigé à la main retiré/.test(r.retraitCote.message)
      && /^Non conforme/.test(r.retraitCote.avis) && !/corrigé/.test(r.retraitCote.avis) && r.retraitCote.actif === 'pied' && r.retraitPlage.force === '' && r.memeAvis.force === '' && r.memeAvis.bouton === '',
      j([r.corrige, r.retraitCote, r.retraitPlage, r.memeAvis]));
    verifier('aucune huisserie et une simple remarque : le bilan dit « remarques seulement », en gris, jamais « sans réserve »',
      /remarques/.test(r.bilanRemarque.classe) && /AUCUNE HUISSERIE RELEVÉE/.test(r.bilanRemarque.texte) && !/SANS RÉSERVE/.test(r.bilanRemarque.texte) && r.bilanRemarque.fond === 'rgb(239, 237, 232)', j(r.bilanRemarque));
    verifier('deux ajouts de photos en même temps : 3 photos au plus sur l’huisserie, et « Envoyer » attend la fin de l’ajout',
      r.concurrence.pendant === 2 && /encore en préparation/.test(r.concurrence.msg) && r.concurrence.file === 0 && r.concurrence.n === 3 && r.concurrence.apres === 0
      && r.concurrence.reste === 0 && r.concurrence.huisseries === 2, j(r.concurrence));
    verifier('toucher une carte repliée la rouvre, l’autre se replie', j(r.rouverte.valeurs) === j(['934', '935', '936']) && r.rouverte.repliees.length === 1 && /B102/.test(r.rouverte.repliees[0]) && /Non conforme/.test(r.rouverte.repliees[0]), j(r.rouverte));
    verifier('photos : 3 au plus par huisserie (la 4e est refusée avec un message), réduites à 640 points et à moins de 100 Ko',
      /3 photos au plus par huisserie/.test(r.troisMax) && r.photos.length === 3 && r.photos.every(p => Math.max(p[0], p[1]) === 640 && p[2] < 100000) && r.photos[2][1] === 640, j([r.troisMax, r.photos]));
    verifier('brouillon : la page rechargée propose de reprendre ; huisseries, type de porte, remarque et photos reviennent',
      /restaurer/i.test(r.bandeau) && r.restaure && j(r.apresBrouillon) === j(r.avantBrouillon) && r.apresBrouillon.huisseries === 2 && r.apresBrouillon.photos === 4
      && r.apresBrouillon.remarques === 1 && r.apresBrouillon.portes[0] === 'palière BP 1.2 933 933 937' && r.vueRestauree.bilan === r.bilanPetit, j([r.bandeau, r.avantBrouillon, r.apresBrouillon, r.vueRestauree.bilan]));
    verifier('aperçu : tableau de 2 lignes, 2 blocs de photos, 4 photos affichées par leur adresse (aucune recopie), à la taille du PDF',
      r.apercu.ouvert && r.apercu.lignes === 2 && r.apercu.blocs === 2 && r.apercu.images === 4 && r.apercu.chargees === 4 && r.apercu.parAdresse === 4
      && j(r.apercu.largeurs) === j(['46.5mm', '56mm']) && /Relevé des huisseries banche/.test(r.apercu.texte) && /Reprises à effectuer/i.test(r.apercu.texte) && r.apercu.octets < 60000, j(r.apercu));
    const p = r.serveurPetit;
    verifier('envoi : le relevé part (photos une par une puis la fiche), le serveur l’enregistre comme une réception support « Huisseries banche »',
      r.partiPetit && j(p.envois) === j(['traité']) && p.receptions.length === 1 && j(p.receptions[0].slice(0, 3)) === j(['CHANTIER TEST 1', 'Bât. B – R+1', 'Kévin ESSAI'])
      && j(p.receptions[0].slice(4, 8)) === j(['Huisseries banche', 1, 1, 0]) && /1 autre\(s\) réserve\(s\)/.test(p.receptions[0][8])
      && p.sujets.length >= 1 && /^\[Loué App\] Réception Support — CHANTIER TEST 1 — Huisseries banche/.test(p.sujets[0]) && p.pdf && p.pdf.images === 4 && /trop de jeu au milieu \(940\)/.test(p.pdf.texte), j(p));
    verifier('après l’envoi : huisseries, remarques et photos vidées ; chantier, signataire et type de porte gardés pour le niveau suivant',
      r.apresEnvoi.huisseries === 0 && r.apresEnvoi.remarques === 0 && r.apresEnvoi.photos === 0 && r.apresEnvoi.chantier === 'CHANTIER TEST 1'
      && r.apresEnvoi.signataire === 'Kévin ESSAI' && r.apresEnvoi.portes[0] === 'palière BP 1.2 933 933 937', j(r.apresEnvoi));
    console.log(' Saisie rapide');
    verifier('« Conforme » en un appui : aucune cote à taper, avis « Conforme », bilan sans réserve',
      r.rapideOk.cases === 0 && r.rapideOk.avis === 'Conforme' && j(r.rapideOk.choix) === j(['l:ok']) && /SANS RÉSERVE/.test(r.rapideOk.bilan) && r.rapideOk.corriger === 0 && r.rapideOk.largeur, j(r.rapideOk));
    verifier('huisserie suivante : repère « A002 » proposé, carte en saisie rapide (aucune case)', r.rapideSuivante.repere === 'A002' && r.rapideSuivante.cases === 0 && r.rapideSuivante.actif !== 'repere', j(r.rapideSuivante));
    verifier('« Non conforme » : les trois cases de position s’ouvrent ; sans cote, l’envoi est refusé et le dit',
      r.rapideNok.cases === 3 && j(r.rapideNok.choix) === j(['l:nok']) && /largeur non conforme \(cote non précisée\)/.test(r.rapideNok.avis) && /AVEC RÉSERVES/.test(r.rapideNok.bilan)
      && /huisserie 2 \(A002\) : largeur non conforme, tapez la cote relevée/.test(r.rapideRefus.texte) && r.rapideRefus.file === 0, j([r.rapideNok, r.rapideRefus]));
    verifier('la cote tapée dans la case de sa position (0,940 → 940) : « trop de jeu au milieu (940) », case rouge',
      r.rapideCote.avis === 'Non conforme : trop de jeu au milieu (940)' && j(r.rapideCote.valeurs) === j(['', '940', '']) && j(r.rapideCote.rouges) === j(['milieu']), j(r.rapideCote));
    verifier('hauteur « non conforme » : la case s’ouvre, le curseur y va, la cote est dans l’avis ; gros boutons (48 px au moins)',
      r.hauteurActif === 'hauteur' && /hauteur non conforme \(1052\)/.test(r.rapideHauteur.avis) && j(r.rapideHauteur.choix) === j(['l:nok', 'h:nok']) && r.rapideHauteur.largeur
      && r.rapideBoutons.length === 4 && r.rapideBoutons.every(b => b[0] >= 60 && b[1] >= 48), j([r.hauteurActif, r.rapideHauteur, r.rapideBoutons]));
    verifier('« Conforme » après une cote tapée : la page demande avant d’effacer ; un second appui retire le choix (carte de nouveau vide)',
      r.effacer.largeur === 'ok' && r.effacer.haut === '' && /efface les cotes/.test(r.effacer.question || '') && r.effacer.apres === '' && r.effacer.vide, j(r.effacer));
    verifier('brouillon : les choix de la saisie rapide reviennent après rechargement',
      r.rapideRestaure && j(r.rapideBrouillon) === j([['A001', false, 'ok', '', '', '', '', ''], ['A002', true, 'nok', '', '940', '', 'nok', '1052'], ['A003', true, '', '', '', '', '', '']]), j(r.rapideBrouillon));
    verifier('aperçu : 2 lignes (la carte seulement proposée ne part pas), « Conforme » sans cote inventée, la cote 940 à sa position',
      r.rapideApercu.lignes === 2 && /A001/.test(r.rapideApercu.texte) && !/A003/.test(r.rapideApercu.texte) && /Fond de feuillure 940 mm au milieu/.test(r.rapideApercu.texte)
      && /Hauteur sous traverse 1052 mm/.test(r.rapideApercu.texte) && !/93[4-6]/.test(r.rapideApercu.texte), j(r.rapideApercu));
    verifier('envoi : le serveur compte 1 conforme et 1 non conforme, le PDF dit la même chose',
      r.partiRapide && r.serveurRapide.receptions === 2 && j(r.serveurRapide.derniere.slice(4, 8)) === j(['Huisseries banche', 1, 1, 0]) && r.serveurRapide.pdf
      && /trop de jeu au milieu \(940\)/.test(r.serveurRapide.pdf.texte) && /hauteur non conforme \(1052\)/.test(r.serveurRapide.pdf.texte), j(r.serveurRapide));
    console.log(' Relevé complet : 25 huisseries, 75 photos');
    verifier('25 huisseries au plus : le bouton « Ajouter » disparaît, avec une explication', r.limite.n === 25 && r.limite.cache && /25 huisseries au plus/.test(r.limite.info), j(r.limite));
    verifier('75 photos : toutes acceptées, 640 points au plus, moins de 7,5 Mo en tout (' + (r.gros.poids / 1048576).toFixed(1) + ' Mo, la plus lourde ' + Math.round(r.gros.max / 1024) + ' Ko)',
      r.gros.photos === 75 && r.gros.poids < 7.5 * 1048576 && j(r.gros.cotes) === j([640]), j([r.gros, r.dureePhotos]));
    verifier('avec 75 photos à l’écran, taper une cote reste immédiat (' + r.frappe.parTouche + ' ms par touche, sans réafficher la carte)',
      r.frappe.parTouche < 50 && r.frappe.memeCase && /trop de jeu en haut \(950\)/.test(r.frappe.avis) && r.frappe.reaffichage < 400, j(r.frappe));
    verifier('brouillon avec 75 photos : tout revient après rechargement, les vignettes s’affichent',
      r.restaureGros && r.grosRestaure.huisseries === 25 && r.grosRestaure.photos === 75 && r.grosRestaure.vignettes >= 3, j(r.grosRestaure));
    verifier('aperçu avec 75 photos : 25 lignes, 25 blocs, 75 photos chargées, document léger (' + Math.round(r.apercuGros.octets / 1024) + ' Ko, ouvert en ' + r.dureeApercu + ' ms)',
      r.apercuGros.lignes === 25 && r.apercuGros.blocs === 25 && r.apercuGros.images === 75 && r.apercuGros.chargees === 75 && r.apercuGros.parAdresse === 75 && r.apercuGros.octets < 200000, j([r.apercuGros.lignes, r.apercuGros.blocs, r.apercuGros.images, r.apercuGros.chargees, r.apercuGros.octets, r.dureeApercu]));
    verifier('envoi du relevé complet : les 75 photos sont dans le PDF, une seule ligne de plus dans le Sheet',
      r.partiGros && r.serveurGros.receptions === 3 && j(r.serveurGros.derniere.slice(4, 8)) === j(['Huisseries banche', 20, 5, 0]) && r.serveurGros.pdf && r.serveurGros.pdf.images === 75
      && j(r.serveurGros.envois) === j(['traité', 'traité', 'traité']), j(r.serveurGros));
    console.log(' Sans réseau');
    verifier('sans réseau : la page s’ouvre quand même (gardée dans le téléphone), avec son modèle de PDF', r.horsReseau.titre === 'Huisseries banche' && r.horsReseau.modele === 'function' && r.horsReseau.portes >= 1, j(r.horsReseau));
    verifier('… le relevé est rangé dans le téléphone, puis part tout seul au retour du réseau', r.horsReseau.refus === '' && r.horsReseau.enFile === 1 && /rangé dans le téléphone/.test(r.horsReseau.message)
      && r.horsReseau.parti && r.horsReseau.receptions === 4, j(r.horsReseau));
    verifier('aucune demande vers le vrai serveur Google pendant tout le test', r.versGoogle === 0, r.versGoogle);
    verifier('questions posées : seulement celles attendues (huisseries sans avis… aucune ici)', r.questions.every(t => /sans avis|hors liste|n’est pas dans la liste|Supprimer|efface/.test(t)), j(r.questions));
  } catch (e) { echecs++; console.log('  ✗ ' + e.message); }
  spawnSync('playwright-cli', ['-s=loue-l15', 'close'], { shell: true });
  site.kill(); faux.kill();
  console.log(reussis + ' vérification(s) réussie(s)' + (echecs ? ', ' + echecs + ' ÉCHEC(S)' : ''));
  if (echecs) process.exitCode = 1;
}, 2500);

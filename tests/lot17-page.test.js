// Lot 17, côté appli — dans un VRAI Chrome, en largeur téléphone : la tuile « Atelier » d'un chantier, la page « Atelier »
// (états dits simplement, hors réseau, planning en panne, réseau lent, chantier retiré, autre compte, largeur PC), et le champ
// « Temps prévu (heures) » de la fiche de fabrication (écran, brouillon, aperçu, PDF, registre) :
//   node tests/lot17-page.test.js
// Demande playwright-cli (npm i -g @playwright/cli) et Python sur le PC ; sinon le test est sauté.
// Lance lui-même le site (http://127.0.0.1:8827) et le faux serveur (8828) : jamais la copie TEST, jamais la production.
// Les comptes et le mot de passe sont ceux du faux serveur local (tests/faux-serveur.js), jamais de vrais comptes.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const racine = path.join(__dirname, '..');
const outil = spawnSync('playwright-cli', ['--version'], { shell: true, encoding: 'utf8' });
const python = spawnSync('python', ['--version'], { shell: true, encoding: 'utf8' });
if (outil.status !== 0 || python.status !== 0) { console.log('Lot 17, page : playwright-cli ou Python absent, test sauté'); process.exit(0); }

const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'loue-l17-'));
const SITE = 'http://127.0.0.1:8827/', SERVEUR = 'http://127.0.0.1:8828', API = SERVEUR + '/exec';
const site = spawn('python', ['-m', 'http.server', '8827', '--bind', '127.0.0.1', '--directory', racine], { stdio: 'ignore' });
const faux = spawn('node', [path.join(__dirname, 'faux-serveur.js'), '8828'], { stdio: 'ignore' });

function scenario() {
  return `async page => {
  const BASE = ${JSON.stringify(SITE)}, SERVEUR = ${JSON.stringify(SERVEUR)}, q = 'api=${API}&sw=1', MDP = 'Essai-' + '2026';
  const ACCUEIL = BASE + 'index.html?' + q, FICHE = BASE + 'fiche-fabrication.html?' + q, ATELIER = BASE + 'atelier.html?' + q + '&chantier=' + encodeURIComponent('CHANTIER TEST 1');
  const ctx = page.context(), r = {};
  const connecter = id => page.evaluate(a => { LOUE.deconnecter(); return LOUE.connexion(a[0], a[1]).then(x => x.code); }, [id, MDP]);
  const etat = () => page.evaluate(u => fetch(u + '/etat').then(x => x.json()), SERVEUR);
  const reglage = m => page.evaluate(u => fetch(u).then(x => x.text()), SERVEUR + '/reglage?mode=' + m);
  const file = () => page.evaluate(() => LOUE.stockage.tout('file').then(l => l.filter(e => e.etat !== 'erreur').length));
  const attendreFileVide = async () => { for (let i = 0; i < 40; i++) { await page.waitForTimeout(500); if (!(await file())) return; } };
  const ouvrirChantier = () => page.evaluate(() => { ouvrirFiches({ nom: 'CHANTIER TEST 1', reference: 'LIEU 1' }); const t = document.getElementById('tuile-atelier'), b = t.getBoundingClientRect();
    return { cachee: t.hidden, haut: Math.round(b.height), texte: t.innerText.replace(/\\s+/g, ' ').trim(), largeur: document.documentElement.scrollWidth <= innerWidth,
      apresCarnet: !!(document.getElementById('tuile-carnet').compareDocumentPosition(t) & 4) }; });
  // Ce que montre la page « Atelier »
  const vue = () => page.evaluate(() => { const px = s => Array.from(document.querySelectorAll(s)).map(e => parseFloat(getComputedStyle(e).fontSize));
    const haut = s => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().height) : 0; };
    return { entete: document.getElementById('entete').textContent, info: document.getElementById('info').textContent,
      cartes: Array.from(document.querySelectorAll('#liste .at-carte')).map(c => c.innerText.replace(/\\s+/g, ' ').trim()),
      vide: ((document.querySelector('#liste .vide') || {}).innerText || '').replace(/\\s+/g, ' ').trim(),
      largeur: document.documentElement.scrollWidth <= innerWidth, tailleMin: Math.min.apply(null, px('.at-numero, .at-type, .at-etat').concat([99])),
      retour: haut('.topbar a[href="index.html"]'), actualiser: haut('#btn-actualiser'), boutons: document.querySelectorAll('.main button, .main input, .main select, .main textarea').length,
      secret: /SECRET|4321|12 h 30|lien\\.secret|77[.,]25|66x75|33x98/.test(document.body.innerText) }; });
  const garde = () => page.evaluate(() => Object.keys(localStorage).filter(k => /^loue_atelier_/.test(k)).map(k => { try { const g = JSON.parse(localStorage.getItem(k)); return [g.id, Object.keys(g.chantiers)]; } catch (e) { return ['illisible']; } }));

  await page.setViewportSize({ width: 375, height: 812 });
  await ctx.setOffline(false);
  await page.goto(ACCUEIL);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
  await page.reload(); await page.waitForTimeout(1500);
  r.connexion = await connecter('poseur1');
  await page.evaluate(async () => { for (const e of await LOUE.stockage.tout('file')) await LOUE.abandonner(e.id); });

  // 1. Réglage ÉTEINT : pas de tuile, la page le dit, la fiche n'a pas le champ
  await reglage('series&valeur=0');
  await page.goto(ACCUEIL); await page.waitForTimeout(2500);
  r.eteintTuile = await ouvrirChantier();
  await page.goto(ATELIER); await page.waitForTimeout(2500);
  r.eteintPage = await vue();
  await page.goto(FICHE); await page.waitForTimeout(2500);
  r.eteintFiche = await page.evaluate(() => getComputedStyle(document.getElementById('zone-temps-prevu')).display);

  // 2. Allumé : la tuile dans l'écran du chantier, la page et ses états
  await reglage('series&valeur=1');
  r.essai = JSON.parse(await reglage('atelier-essai'));
  await page.goto(ACCUEIL); await page.waitForTimeout(2500);
  r.tuile = await ouvrirChantier();
  await page.click('#tuile-atelier'); await page.waitForTimeout(2500);
  r.adresse = page.url();
  r.page = await vue();
  r.garde = await garde();

  // 3. Hors réseau : la dernière liste, avec « vue le … »
  await ctx.setOffline(true);
  await page.reload(); await page.waitForTimeout(2500);
  r.horsReseau = await vue();
  await ctx.setOffline(false);

  // 4. Le planning ne répond pas : la liste gardée reste, la raison est dite
  await reglage('planning-panne&valeur=1');
  await page.reload(); await page.waitForTimeout(2500);
  r.panne = await vue();
  await reglage('planning-panne&valeur=0');

  // 5. Réseau lent (6 secondes par réponse) : la liste gardée tout de suite, puis la liste à jour
  await reglage('lent');
  await page.reload(); await page.waitForTimeout(2000);
  r.lentPendant = await vue();
  await page.waitForTimeout(7000);
  r.lentApres = await vue();
  await reglage('normal');

  // 6. Le chantier est retiré au poseur : refus, et ce qui était gardé est effacé ; rendu : la liste revient
  await reglage('acces&id=poseur1&valeur=0');
  await page.reload(); await page.waitForTimeout(2500);
  r.interdit = await vue();
  r.gardeApresInterdit = await garde();
  await reglage('acces&id=poseur1&valeur=1');
  await page.reload(); await page.waitForTimeout(2500);
  r.revenu = await vue();

  // 7. Un autre compte sur le même téléphone : la liste gardée du premier est effacée à la déconnexion, et n'est jamais montrée à un autre
  const sauve = await page.evaluate(() => { const k = Object.keys(localStorage).filter(x => /^loue_atelier_/.test(x))[0]; return [k, localStorage.getItem(k)]; });
  r.autre = await connecter('conducteur1');
  r.gardeApresDeconnexion = await garde();
  await page.evaluate(a => localStorage.setItem(a[0], a[1]), sauve);   // comme si le ménage n'avait pas été fait
  await ctx.setOffline(true);
  await page.reload(); await page.waitForTimeout(2500);
  r.autreCompte = await vue();
  r.gardeAutreCompte = await garde();
  await ctx.setOffline(false);
  await page.reload(); await page.waitForTimeout(2500);
  r.conducteur = await vue();

  // 8. Largeur PC
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.reload(); await page.waitForTimeout(2500);
  r.pc = await vue();
  await page.setViewportSize({ width: 375, height: 812 });

  // 9. La fiche de fabrication : « Temps prévu (heures) ». D'abord chez un POSEUR : le champ est caché ; un brouillon qui
  //    contient un temps prévu (rangé avant le changement de règle, ou par un conducteur sur ce téléphone) ne casse rien, et rien n'en part
  await page.goto(FICHE); await page.waitForTimeout(1500);
  r.poseur = await connecter('poseur1');
  await page.goto(FICHE); await page.waitForTimeout(2500);
  r.fichePoseur = await page.evaluate(() => getComputedStyle(document.getElementById('zone-temps-prevu')).display);
  await page.fill('#meta-chantier', 'CHANTIER TEST 1'); await page.fill('#meta-auteur', 'Thomas TEST');
  await page.evaluate(() => { onChantierFabChange('CHANTIER TEST 1'); addBloc('porte', 'huisserie'); setDelaiType('semaine'); document.getElementById('delai-sem-val').value = '51';
    const c = document.getElementById('temps-prevu'); c.value = '7.5'; c.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForTimeout(1800);
  await page.reload(); await page.waitForTimeout(2500);
  r.bannierePoseur = await page.evaluate(() => !!document.querySelector('.loue-brouillon [data-oui]'));
  await page.evaluate(() => { const b = document.querySelector('.loue-brouillon [data-oui]'); if (b) b.click(); }); await page.waitForTimeout(1500);
  r.brouillonPoseur = await page.evaluate(() => ({ temps: document.getElementById('temps-prevu').value, zone: getComputedStyle(document.getElementById('zone-temps-prevu')).display,
    chantier: document.getElementById('meta-chantier').value, blocs: blocs.length }));
  r.apercuPoseur = await page.evaluate(async () => { blocs[0].rows[0].repere = 'H1'; blocs[0].rows[0].qt = '3'; blocs[0].rows[0].support = 'Cloison'; blocs[0].rows[0].epSupport = '72';
    await openPreview(); const t = document.getElementById('apercu-cadre').srcdoc; closePreview(); return /Temps prévu/.test(t); });
  await page.evaluate(() => { document.getElementById('delai-sem-val').value = '51'; document.getElementById('btn-envoyer').click(); });
  await page.waitForTimeout(1500);
  await attendreFileVide(); await page.waitForTimeout(500);
  let e = await etat();
  r.registrePoseur = e.registre17.slice(-1); r.pdfPoseur = (e.pdfs.slice(-1)[0] || { texte: '' }).texte;
  // Puis chez un CONDUCTEUR : écran, brouillon, aperçu, envoi, PDF, registre
  r.conducteurFiche = await connecter('conducteur1');
  await page.goto(FICHE); await page.waitForTimeout(2500);
  r.fiche = await page.evaluate(() => { const c = document.getElementById('temps-prevu');
    return { zone: getComputedStyle(document.getElementById('zone-temps-prevu')).display, haut: Math.round(c.getBoundingClientRect().height), type: c.type, mode: c.inputMode,
      etiquette: document.querySelector('label[for="temps-prevu"]').textContent, largeur: document.documentElement.scrollWidth <= innerWidth, valeur: c.value }; });
  // le compte change, page ouverte : le champ suit (caché dès qu'un poseur se connecte, montré à un conducteur)
  await connecter('poseur1'); await page.waitForTimeout(400);
  r.bascule = [await page.evaluate(() => getComputedStyle(document.getElementById('zone-temps-prevu')).display)];
  await connecter('conducteur1'); await page.waitForTimeout(400);
  r.bascule.push(await page.evaluate(() => getComputedStyle(document.getElementById('zone-temps-prevu')).display));
  await page.fill('#meta-chantier', 'CHANTIER TEST 1'); await page.fill('#meta-auteur', 'Thomas TEST');
  await page.evaluate(() => { onChantierFabChange('CHANTIER TEST 1'); addBloc('porte', 'huisserie'); setDelaiType('semaine'); document.getElementById('delai-sem-val').value = '51'; });
  await page.fill('#temps-prevu', '7.5');
  await page.waitForTimeout(1800);
  await page.reload(); await page.waitForTimeout(2500);
  r.banniere = await page.evaluate(() => !!document.querySelector('.loue-brouillon [data-oui]'));
  await page.evaluate(() => { const b = document.querySelector('.loue-brouillon [data-oui]'); if (b) b.click(); }); await page.waitForTimeout(1500);
  r.brouillon = await page.evaluate(() => ({ temps: document.getElementById('temps-prevu').value, chantier: document.getElementById('meta-chantier').value, blocs: blocs.length, lignes: blocs[0] ? blocs[0].rows.length : 0 }));
  r.apercu = await page.evaluate(async () => { blocs[0].rows[0].repere = 'H1'; blocs[0].rows[0].qt = '3'; blocs[0].rows[0].support = 'Cloison'; blocs[0].rows[0].epSupport = '72';
    await openPreview(); const t = document.getElementById('apercu-cadre').srcdoc; closePreview();
    return (/Temps prévu : <b[^>]*>([^<]*)<\\/b>/.exec(t) || [])[1] || ''; });
  await page.evaluate(() => { document.getElementById('delai-sem-val').value = '51'; document.getElementById('btn-envoyer').click(); });
  await page.waitForTimeout(1500);
  await attendreFileVide(); await page.waitForTimeout(500);
  r.apresEnvoi = await page.evaluate(() => document.getElementById('temps-prevu').value);
  e = await etat();
  r.registre17 = e.registre17.slice(-1); r.pdf = (e.pdfs.slice(-1)[0] || { texte: '' }).texte;
  // sans temps prévu : rien n'est imprimé
  await page.fill('#meta-chantier', 'CHANTIER TEST 1'); await page.fill('#meta-auteur', 'Thomas TEST');
  await page.evaluate(() => { onChantierFabChange('CHANTIER TEST 1'); setDelaiType('semaine'); document.getElementById('delai-sem-val').value = '51'; });
  r.apercuSans = await page.evaluate(async () => { await openPreview(); const t = document.getElementById('apercu-cadre').srcdoc; closePreview(); return /Temps prévu/.test(t); });
  await reglage('series&valeur=0');
  return JSON.stringify(r);
}`;
}

function lancer() {
  const f = path.join(dossier, 'scenario.js');
  fs.writeFileSync(f, scenario());
  spawnSync('playwright-cli', ['-s=loue-l17', 'close'], { shell: true });
  spawnSync('playwright-cli', ['-s=loue-l17', 'open', '--browser=chrome', '--mobile', 'about:blank'], { shell: true, encoding: 'utf8' });
  const sortie = spawnSync('playwright-cli', ['-s=loue-l17'].concat(process.env.LOUE_DEBUG ? [] : ['--raw'], ['run-code', '--filename=' + f]), { shell: true, encoding: 'utf8', timeout: 400000 });
  if (process.env.LOUE_DEBUG) fs.writeFileSync(process.env.LOUE_DEBUG, JSON.stringify({ status: sortie.status, signal: sortie.signal, out: sortie.stdout, err: sortie.stderr }, null, 1));
  const ligne = (sortie.stdout || '').split(/\r?\n/).map(l => l.trim()).filter(l => /^"\{/.test(l)).pop();
  if (!ligne) throw new Error('scénario sans résultat : ' + String((sortie.error && sortie.error.message) || '') + ' ' + (sortie.stdout || sortie.stderr || '').slice(-900));
  return JSON.parse(JSON.parse(ligne));
}

let reussis = 0, echecs = 0;
function verifier(nom, cond, detail) {
  if (cond) { reussis++; console.log('  ✓ ' + nom); } else { echecs++; console.log('  ✗ ' + nom + '\n    ' + String(detail).slice(0, 1500)); }
}
setTimeout(() => {
  try {
    console.log('Lot 17 — la vue « Atelier » et le temps prévu dans un vrai Chrome, largeur téléphone (service worker actif, faux serveur)');
    const r = lancer(), j = x => JSON.stringify(x);
    const sem = c => String(Number(String(c).slice(6)));
    console.log(' Réglage éteint');
    verifier('rien ne change : pas de tuile « Atelier » dans le chantier, la page dit qu’elle n’est pas en service, la fiche n’a pas le champ « Temps prévu »',
      r.connexion === 'CONNECTE' && r.eteintTuile.cachee === true && /n’est pas en service/.test(r.eteintPage.vide) && r.eteintPage.cartes.length === 0 && r.eteintFiche === 'none',
      j([r.connexion, r.eteintTuile, r.eteintPage, r.eteintFiche]));
    console.log(' La vue « Atelier »');
    verifier('allumé : la tuile « Atelier » est dans l’écran du chantier (après le carnet), haute de 48 px au moins, sans défilement horizontal',
      r.tuile.cachee === false && r.tuile.haut >= 48 && /^Atelier /.test(r.tuile.texte) && r.tuile.largeur && r.tuile.apresCarnet, j(r.tuile));
    verifier('la tuile ouvre atelier.html?chantier=… ; la page liste les séries du chantier, la prête en tête, avec l’état dit simplement',
      /atelier\.html\?chantier=CHANTIER%20TEST%201/.test(r.adresse) && r.page.entete === 'Atelier — CHANTIER TEST 1' && r.page.info === '4 séries.' && r.page.cartes.length === 4
      && /^Série B0101 Huisseries Prête à charger Faite le \d\d\/\d\d\/\d{4}$/.test(r.page.cartes[0])
      && r.page.cartes[1] === 'Série B0102 Huisseries En cours (semaine ' + sem(r.essai.semaine) + ')'
      && r.page.cartes[2] === 'Série B0107 Mobilier Planifiée semaine ' + sem(r.essai.suivante)
      && r.page.cartes[3] === 'Série B0103 Huisseries À faire', j([r.adresse, r.page, r.essai]));
    verifier('ni série annulée, ni série d’un autre chantier, ni série faite depuis plus de 30 jours ; jamais l’opérateur, le temps, un montant, le demandeur',
      !/B0104|B0105|B0106/.test(j(r.page.cartes)) && r.page.secret === false, j(r.page));
    verifier('lecture seule, d’une main : aucun champ ni bouton dans la liste, « ‹ Retour » et « ↻ Actualiser » en haut, texte de 17 px au moins, tient dans 375 px',
      r.page.boutons === 0 && r.page.retour >= 30 && r.page.actualiser >= 30 && r.page.tailleMin >= 17 && r.page.largeur, j(r.page));
    verifier('la liste est gardée dans le téléphone, pour le compte connecté et ce chantier',
      j(r.garde) === j([['poseur1', ['chantier test 1']]]), j(r.garde));
    console.log(' Réseau');
    verifier('hors réseau : la page s’ouvre quand même, avec la dernière liste et « Pas de réseau : liste vue le … »',
      r.horsReseau.cartes.length === 4 && /^Pas de réseau : liste vue le \d\d\/\d\d à \d\d h \d\d \(gardée dans le téléphone\)\.$/.test(r.horsReseau.info) && j(r.horsReseau.cartes) === j(r.page.cartes), j(r.horsReseau));
    verifier('le planning ne répond pas : la raison est dite, la dernière liste reste affichée avec « vue le … »',
      r.panne.cartes.length === 4 && /planning de l’atelier ne répond pas/.test(r.panne.info) && /Liste vue le \d\d\/\d\d à/.test(r.panne.info), j(r.panne));
    verifier('réseau lent : la liste gardée est là tout de suite (« Mise à jour… »), puis elle est à jour',
      /^Mise à jour… \(liste vue le /.test(r.lentPendant.info) && r.lentPendant.cartes.length === 4 && r.lentApres.info === '4 séries.' && r.lentApres.cartes.length === 4, j([r.lentPendant.info, r.lentApres.info]));
    console.log(' Les droits');
    verifier('chantier retiré au poseur : « Ce chantier n’est pas dans votre liste », plus rien d’affiché, la liste gardée est effacée ; rendu : elle revient',
      /n’est pas dans votre liste/.test(r.interdit.vide) && r.interdit.cartes.length === 0 && j(r.gardeApresInterdit) === j([['poseur1', []]]) && r.revenu.cartes.length === 4, j([r.interdit, r.gardeApresInterdit, r.revenu.cartes.length]));
    verifier('autre compte sur le même téléphone : la liste gardée est effacée à la déconnexion ; même remise à la main, elle n’est jamais montrée à un autre compte',
      r.autre === 'CONNECTE' && j(r.gardeApresDeconnexion) === j([]) && r.autreCompte.cartes.length === 0 && /Rien n’est gardé dans le téléphone/.test(r.autreCompte.vide) && j(r.gardeAutreCompte) === j([]),
      j([r.autre, r.gardeApresDeconnexion, r.autreCompte, r.gardeAutreCompte]));
    verifier('un conducteur voit la même liste ; largeur PC (1280 px) : pas de défilement horizontal',
      r.conducteur.cartes.length === 4 && r.pc.cartes.length === 4 && r.pc.largeur, j([r.conducteur, r.pc]));
    console.log(' Fiche de fabrication : « Temps prévu (heures) »');
    verifier('poseur : le champ « Temps prévu » est caché ; un brouillon qui en contient un se restaure sans rien casser (le champ reste caché), l’aperçu n’en parle pas',
      r.poseur === 'CONNECTE' && r.fichePoseur === 'none' && r.bannierePoseur === true && r.brouillonPoseur.zone === 'none' && r.brouillonPoseur.chantier === 'CHANTIER TEST 1'
      && r.brouillonPoseur.blocs === 1 && r.apercuPoseur === false, j([r.poseur, r.fichePoseur, r.bannierePoseur, r.brouillonPoseur, r.apercuPoseur]));
    verifier('poseur, à l’envoi : le serveur ne reçoit aucun temps prévu (PDF sans la ligne, colonne 19 vide) ; les quantités, elles, sont écrites ; la série a son numéro, « à planifier »',
      !/Temps prévu/.test(r.pdfPoseur) && r.registrePoseur.length === 1 && /^B\d{4}$/.test(r.registrePoseur[0][0]) && j(r.registrePoseur[0].slice(1)) === j(['à planifier', '', '3x90']), j([r.pdfPoseur.slice(0, 400), r.registrePoseur]));
    verifier('conducteur : le champ facultatif est là (nombre, clavier à chiffres), vide, haut de 44 px au moins, sans défilement horizontal ; il suit le compte connecté, page ouverte',
      r.conducteurFiche === 'CONNECTE' && r.fiche.zone !== 'none' && r.fiche.haut >= 44 && r.fiche.type === 'number' && r.fiche.mode === 'decimal' && /Temps prévu \(heures\)/.test(r.fiche.etiquette) && /facultatif/.test(r.fiche.etiquette)
      && r.fiche.largeur && r.fiche.valeur === '' && r.bascule[0] === 'none' && r.bascule[1] !== 'none', j([r.fiche, r.bascule]));
    verifier('le brouillon automatique garde le temps prévu (et le reste) : page rechargée, « Restaurer », tout revient',
      r.banniere === true && r.brouillon.temps === '7.5' && r.brouillon.chantier === 'CHANTIER TEST 1' && r.brouillon.blocs === 1 && r.brouillon.lignes === 1, j([r.banniere, r.brouillon]));
    verifier('l’aperçu de l’appli dit « Temps prévu : 7,5 h » ; sans temps tapé, il n’en parle pas ; après l’envoi, le champ est vidé',
      r.apercu === '7,5 h' && r.apercuSans === false && r.apresEnvoi === '', j([r.apercu, r.apercuSans, r.apresEnvoi]));
    verifier('le serveur : le PDF dit « Temps prévu : 7,5 h » ; la ligne du registre (numérotée, « à planifier ») porte 7,5 (heures) et « 3x90 » (Pd calculé : cloison de 72) dans ses colonnes 19 et 20',
      /Temps prévu : 7,5 h/.test(r.pdf) && r.registre17.length === 1 && /^B\d{4}$/.test(r.registre17[0][0]) && j(r.registre17[0].slice(1)) === j(['à planifier', 7.5, '3x90']), j([r.pdf.slice(0, 500), r.registre17]));
  } catch (e) { echecs++; console.log('  ✗ ' + e.message); }
  spawnSync('playwright-cli', ['-s=loue-l17', 'close'], { shell: true });
  site.kill(); faux.kill();
  fs.rmSync(dossier, { recursive: true, force: true });
  console.log(reussis + ' test(s) réussi(s)' + (echecs ? ' — DES TESTS ÉCHOUENT' : ''));
  if (echecs) process.exitCode = 1;
}, 2500);

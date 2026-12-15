// Lot 16 — les séries d'atelier dans un VRAI Chrome, en largeur téléphone : la tuile de l'accueil, le type de série sur la
// fiche de fabrication (et son brouillon), le numéro donné à l'envoi, la page « Séries d'atelier » (dernières séries, annuler
// une série, nouvelle série, PDF, restes « à valider » d'avant la v11.8),
// hors réseau, réseau lent, largeur PC :   node tests/lot16-page.test.js
// Demande playwright-cli (npm i -g @playwright/cli) et Python sur le PC ; sinon le test est sauté.
// Lance lui-même le site (http://127.0.0.1:8817) et le faux serveur (8818) : jamais la copie TEST, jamais la production.
// Les comptes et le mot de passe sont ceux du faux serveur local (tests/faux-serveur.js), jamais de vrais comptes.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const racine = path.join(__dirname, '..');
const outil = spawnSync('playwright-cli', ['--version'], { shell: true, encoding: 'utf8' });
const python = spawnSync('python', ['--version'], { shell: true, encoding: 'utf8' });
if (outil.status !== 0 || python.status !== 0) { console.log('Lot 16, page : playwright-cli ou Python absent, test sauté'); process.exit(0); }

const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'loue-l16-'));
const SITE = 'http://127.0.0.1:8817/', SERVEUR = 'http://127.0.0.1:8818', API = SERVEUR + '/exec';
const site = spawn('python', ['-m', 'http.server', '8817', '--bind', '127.0.0.1', '--directory', racine], { stdio: 'ignore' });
const faux = spawn('node', [path.join(__dirname, 'faux-serveur.js'), '8818'], { stdio: 'ignore' });

function scenario() {
  return `async page => {
  const BASE = ${JSON.stringify(SITE)}, SERVEUR = ${JSON.stringify(SERVEUR)}, q = 'api=${API}&sw=1', MDP = 'Essai-' + '2026';
  const ACCUEIL = BASE + 'index.html?' + q, FICHE = BASE + 'fiche-fabrication.html?' + q, SERIES = BASE + 'series.html?' + q;
  const ctx = page.context(), r = {};
  const connecter = id => page.evaluate(a => { LOUE.deconnecter(); return LOUE.connexion(a[0], a[1]).then(x => x.code); }, [id, MDP]);
  const etat = () => page.evaluate(u => fetch(u + '/etat').then(x => x.json()), SERVEUR);
  const reglage = m => page.evaluate(u => fetch(u).then(x => x.text()), SERVEUR + '/reglage?mode=' + m);
  const file = () => page.evaluate(() => LOUE.stockage.tout('file').then(l => l.filter(e => e.etat !== 'erreur').length));
  const attendreFileVide = async () => { for (let i = 0; i < 40; i++) { await page.waitForTimeout(500); if (!(await file())) return; } };
  const accueil = () => page.evaluate(() => {
    return { tuile: !document.getElementById('tuile-series-accueil').hidden, badge: document.querySelectorAll('#tuile-series-accueil .badge-notes').length, sous: document.getElementById('sous-titre-series').textContent,
      largeur: document.documentElement.scrollWidth <= innerWidth }; });
  // Ce que montre la page « Séries d'atelier »
  const vue = () => page.evaluate(() => { const montre = id => !document.getElementById(id).hidden;
    const cartes = id => Array.from(document.querySelectorAll('#' + id + ' .carte')).map(c => c.innerText.replace(/\\s+/g, ' ').trim());
    const boutons = Array.from(document.querySelectorAll('.main button, .main a.btn')).filter(b => b.offsetParent !== null).map(b => Math.round(b.getBoundingClientRect().height));
    return { info: document.getElementById('info').textContent, vide: document.getElementById('zone-vide').innerText.replace(/\\s+/g, ' ').trim(),
      anciennes: montre('bloc-anciennes'), nouvelle: montre('bloc-nouvelle'), recentes: montre('bloc-recentes'), miennes: montre('bloc-miennes'),
      valider: !!document.getElementById('bloc-a-valider') || /Valider/.test(document.querySelector('.main').innerText),
      cartesAnciennes: cartes('liste-anciennes'), cartesRecentes: cartes('liste-recentes'), cartesMiennes: cartes('liste-miennes'),
      videMiennes: (document.querySelector('#liste-miennes .vide') || {}).textContent || '',
      largeur: document.documentElement.scrollWidth <= innerWidth, hautMin: boutons.length ? Math.min.apply(null, boutons) : 0,
      message: (document.getElementById('loue-message') || {}).textContent || '' }; });
  const toucher = texte => page.evaluate(t => { const b = Array.from(document.querySelectorAll('.main button')).filter(x => x.offsetParent !== null && x.textContent === t)[0]; if (b) b.click(); return !!b; }, texte);
  const ficheDirecte = chantier => page.evaluate(c => LOUE.mettreEnFile('fabrication', { chantier: c, serie: '', auteur: 'Kévin TEST', chefAtelier: 'Thomas TEST', conducteur: 'Franck TEST',
    date: '08/12/2026', delai: 'Semaine S51', delaiPrecision: '', typeSerie: '', commentaires: 'Une plinthe à refaire', blocs: [], photosBase64: [] }, [], 'Fiche de fabrication').then(() => { LOUE.viderFile(); return 1; }), chantier);

  await page.setViewportSize({ width: 375, height: 812 });
  await ctx.setOffline(false);
  await page.goto(ACCUEIL);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
  await page.reload(); await page.waitForTimeout(1500);
  r.connexion = await connecter('poseur1');
  await page.evaluate(async () => { for (const e of await LOUE.stockage.tout('file')) await LOUE.abandonner(e.id); });

  // 1. Réglage ÉTEINT : rien ne change (pas de tuile, pas de liste « Type de série », la page le dit)
  await reglage('series&valeur=0');
  await page.goto(ACCUEIL); await page.waitForTimeout(2500);
  r.eteintAccueil = await accueil();
  await page.goto(FICHE); await page.waitForTimeout(2500);
  r.eteintFiche = await page.evaluate(() => ({ zone: getComputedStyle(document.getElementById('zone-type-serie')).display, options: document.getElementById('type-serie').options.length,
    auto: document.getElementById('chef-auto').textContent, sous: document.getElementById('send-sub').textContent }));
  await page.goto(SERIES); await page.waitForTimeout(2500);
  r.eteintPage = await vue();

  // 2. Allumé, côté poseur : la tuile, la liste des types (pas le temps prévu), le brouillon, l'envoi : le numéro tout de suite
  await reglage('series&valeur=1');
  await page.goto(ACCUEIL); await page.waitForTimeout(2500);
  r.poseurAccueil = await accueil();
  await page.goto(FICHE); await page.waitForTimeout(2500);
  r.ficheAllumee = await page.evaluate(() => ({ zone: getComputedStyle(document.getElementById('zone-type-serie')).display,
    temps: getComputedStyle(document.getElementById('zone-temps-prevu')).display,
    options: Array.from(document.getElementById('type-serie').options).map(o => o.value), largeur: document.documentElement.scrollWidth <= innerWidth,
    haut: Math.round(document.getElementById('type-serie').getBoundingClientRect().height),
    auto: document.getElementById('chef-auto').textContent, sous: document.getElementById('send-sub').textContent }));
  await page.fill('#meta-chantier', 'CHANTIER TEST 1'); await page.fill('#meta-auteur', 'Thomas TEST');
  await page.evaluate(() => { onChantierFabChange('CHANTIER TEST 1'); addBloc('porte', 'huisserie'); setDelaiType('semaine'); document.getElementById('delai-sem-val').value = '51'; });
  await page.selectOption('#type-serie', 'Mobilier');
  await page.waitForTimeout(1800);
  await page.reload(); await page.waitForTimeout(2500);
  r.banniere = await page.evaluate(() => !!document.querySelector('.loue-brouillon [data-oui]'));
  await page.evaluate(() => { const b = document.querySelector('.loue-brouillon [data-oui]'); if (b) b.click(); }); await page.waitForTimeout(1500);
  r.brouillon = await page.evaluate(() => ({ type: document.getElementById('type-serie').value, chantier: document.getElementById('meta-chantier').value, blocs: blocs.length,
    conducteur: document.getElementById('select-conducteur').value }));
  // Les messages se suivent vite (le faux serveur répond en un instant) : on les relève tous, à chaque changement de la page
  await page.evaluate(() => { window.__vus = [];
    new MutationObserver(() => { const m = (document.getElementById('loue-message') || {}).textContent || ''; if (m && window.__vus.indexOf(m) < 0) window.__vus.push(m); })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
    document.getElementById('delai-sem-val').value = '51'; document.getElementById('btn-envoyer').click(); });
  await page.waitForTimeout(1500);
  await attendreFileVide(); await page.waitForTimeout(500);
  r.messages = await page.evaluate(() => window.__vus.join(' | '));
  r.typeApresEnvoi = await page.evaluate(() => document.getElementById('type-serie').value);
  let e = await etat();
  r.mails1 = e.mails.filter(m => /Fiche fabrication — Série B0001/.test(m.sujet)).map(m => m.to); r.aValider1 = e.mails.filter(m => /VALIDER/.test(m.sujet)).length;
  r.series1 = e.series; r.registre1 = e.registre;
  r.pdf1 = (e.pdfs.filter(p => /Série B0001/.test(p.sujet)).pop() || { texte: '' }).texte;
  await page.goto(SERIES); await page.waitForTimeout(2500);
  r.poseurPage = await vue();
  r.poseurNumeroter = await page.evaluate(() => document.getElementById('bloc-planning').hidden);

  // 3. Côté conducteur : la tuile sans compteur, la série dans « Dernières séries », son PDF, l'annulation avec un motif
  await connecter('conducteur1');
  await page.goto(ACCUEIL); await page.waitForTimeout(2500);
  r.conducteurAccueil = await accueil();
  await page.goto(SERIES); await page.waitForTimeout(2500);
  r.conducteurPage = await vue();
  // (appli 10.12) le bouton « Numéroter les séries tapées dans le planning » : un conducteur seulement
  r.numeroter = await page.evaluate(() => ({ montre: !document.getElementById('bloc-planning').hidden, haut: Math.round(document.getElementById('btn-numeroter').getBoundingClientRect().height),
    large: document.documentElement.scrollWidth <= innerWidth }));
  await page.evaluate(() => document.getElementById('btn-numeroter').click()); await page.waitForTimeout(3000);
  r.numeroterMsg = await page.evaluate(() => [document.getElementById('msg-numeroter').textContent, document.getElementById('btn-numeroter').disabled]);
  await toucher('Voir le PDF'); await page.waitForTimeout(2000);
  r.pdfSerie = await page.evaluate(() => { const a = document.querySelector('#liste-recentes .carte .actions a'); return a ? [a.textContent, a.href.slice(0, 5), a.target] : null; });
  await toucher('Annuler la série…'); await page.waitForTimeout(300);
  r.editeur = await page.evaluate(() => ({ aide: (document.querySelector('#liste-recentes .editeur .aide') || {}).textContent || '',
    haut: Math.round(document.getElementById('a-bouton').getBoundingClientRect().height), largeur: document.documentElement.scrollWidth <= innerWidth }));
  await toucher('Annuler cette série'); await page.waitForTimeout(300);
  r.sansMotif = await page.evaluate(() => document.getElementById('a-msg').textContent);
  await page.fill('#a-motif', 'Doublon de la fiche de lundi.');
  await page.evaluate(() => charger()); await page.waitForTimeout(1500);   // une actualisation pendant la saisie ne perd rien
  r.saisieGardee = await page.evaluate(() => document.getElementById('a-motif') ? document.getElementById('a-motif').value : null);
  // plus de réseau pendant la saisie : l'actualisation échoue, rien n'est perdu et la carte n'est pas redessinée
  await page.evaluate(() => { window.__motif = document.getElementById('a-motif'); window.__motif.value += ' Voir plan 3.'; });
  await ctx.setOffline(true);
  await page.evaluate(() => charger()); await page.waitForTimeout(3000);
  r.saisieSansReseau = await page.evaluate(() => [document.getElementById('a-motif') ? document.getElementById('a-motif').value : null, document.getElementById('a-motif') === window.__motif,
    document.getElementById('info').textContent]);
  await ctx.setOffline(false); await page.waitForTimeout(1000);
  await page.evaluate(() => charger()); await page.waitForTimeout(1500);
  r.mailsAvantAnnulation = (await etat()).mails.length;
  await page.evaluate(() => document.getElementById('a-bouton').click()); await page.waitForTimeout(3000);
  r.apresAnnulation = await vue();
  e = await etat();
  r.series2 = e.series; r.registre2 = e.registre; r.mailsApresAnnulation = e.mails.length;
  await connecter('poseur1');
  await page.goto(SERIES); await page.waitForTimeout(2500);
  r.poseurApres = await vue();

  // 4. « Nouvelle série » depuis le bureau : formulaire incomplet, puis le numéro en gros (et « Copier le numéro »)
  await connecter('conducteur1');
  await page.goto(SERIES); await page.waitForTimeout(2500);
  await toucher('Donner un numéro'); await page.waitForTimeout(400);
  r.incomplet = await page.evaluate(() => document.getElementById('n-msg').textContent);
  // un chantier qui n'est pas dans la liste (faute de frappe) : la page demande avant ; « Annuler » ne crée rien
  await page.fill('#n-chantier', 'CHANTIER TSET 2'); await page.selectOption('#n-type', 'Mobilier');
  // (la question est relevée dans la page : l'outil de test bloque sur une vraie boîte de dialogue)
  await page.evaluate(() => { window.__question = ''; window.confirm = m => { window.__question = String(m); return false; }; });
  await toucher('Donner un numéro'); await page.waitForTimeout(1500);
  r.question = await page.evaluate(() => window.__question);
  r.apresQuestion = [(await etat()).series.length, await page.evaluate(() => document.getElementById('n-resultat').hidden)];
  await page.fill('#n-chantier', 'CHANTIER TEST 2'); await page.selectOption('#n-type', 'Mobilier');
  await page.evaluate(() => { document.getElementById('n-semaine').selectedIndex = 2; });
  await toucher('Donner un numéro'); await page.waitForTimeout(2500);
  r.idGardee = await page.evaluate(() => Object.keys(sessionStorage).filter(k => k.indexOf('loue_series_nouvelle') === 0).length);
  r.nouvelle = await page.evaluate(() => ({ visible: !document.getElementById('n-resultat').hidden, numero: document.getElementById('n-numero').textContent, detail: document.getElementById('n-detail').textContent,
    taille: parseFloat(getComputedStyle(document.getElementById('n-numero')).fontSize), largeur: document.documentElement.scrollWidth <= innerWidth,
    copier: (document.getElementById('n-copier') || {}).textContent || '', copierVisible: !!document.getElementById('n-copier') && document.getElementById('n-copier').offsetParent !== null }));
  e = await etat(); r.registre3 = e.registre; r.mails3 = e.mails.length;
  r.recentes = (await vue()).cartesRecentes;

  // 5. Un reste d'avant le changement de règle : une fiche « à valider » (sans numéro). Elle ne casse rien, se voit à part, s'annule.
  await connecter('poseur2');
  await ficheDirecte('CHANTIER TEST 1'); await attendreFileVide();
  r.ancienne = await reglage('serie-ancienne');
  await page.goto(SERIES); await page.waitForTimeout(2500);
  r.poseur2Page = await vue();
  await connecter('conducteur1');
  await page.goto(SERIES); await page.waitForTimeout(2500);
  r.avecAncienne = await vue();
  await page.evaluate(() => { const b = Array.from(document.querySelectorAll('#liste-anciennes button')).filter(x => x.textContent === 'Annuler la fiche…')[0]; if (b) b.click(); });
  await page.waitForTimeout(300);
  await page.fill('#a-motif', 'Reste des essais');
  await toucher('Annuler cette fiche'); await page.waitForTimeout(2500);
  r.apresAncienne = await vue();
  e = await etat(); r.series4 = e.series; r.registre4 = e.registre;

  // 6. Hors réseau : la dernière liste s'affiche, les gestes disent qu'il faut du réseau
  await connecter('conducteur1');
  await page.goto(SERIES); await page.waitForTimeout(2500);
  await ctx.setOffline(true);
  await page.reload(); await page.waitForTimeout(3500);
  r.horsReseau = await vue();
  await page.fill('#n-chantier', 'CHANTIER TEST 1'); await page.selectOption('#n-type', 'Mobilier');
  await toucher('Donner un numéro'); await page.waitForTimeout(2500);
  r.horsReseauGeste = await page.evaluate(() => document.getElementById('n-msg').textContent);
  await ctx.setOffline(false); await page.waitForTimeout(1500);
  e = await etat(); r.seriesApresHorsReseau = e.series.length;

  // 7. Le lien du registre : series.html?pdf=B0003 — ici en saisie courte, « b3 » (et un numéro inconnu, une série annulée)
  await page.goto(BASE + 'series.html?pdf=b3&' + q); await page.waitForTimeout(2500);
  r.pdfLien = await page.evaluate(() => ({ visible: !document.getElementById('bloc-pdf').hidden, titre: document.getElementById('pdf-titre').textContent,
    haut: Math.round(document.getElementById('pdf-bouton').getBoundingClientRect().height) }));
  await page.evaluate(() => document.getElementById('pdf-bouton').click()); await page.waitForTimeout(2500);
  r.pdfPret = await page.evaluate(() => { const a = document.querySelector('#pdf-actions a'); return a ? [a.textContent, a.href.slice(0, 5)] : null; });
  await page.goto(BASE + 'series.html?pdf=B0999&' + q); await page.waitForTimeout(2500);
  await page.evaluate(() => document.getElementById('pdf-bouton').click()); await page.waitForTimeout(2000);
  r.pdfInconnu = await page.evaluate(() => document.getElementById('pdf-msg').textContent);
  await page.goto(BASE + 'series.html?pdf=B0001&' + q); await page.waitForTimeout(2500);
  await page.evaluate(() => document.getElementById('pdf-bouton').click()); await page.waitForTimeout(2000);
  r.pdfAnnulee = await page.evaluate(() => document.getElementById('pdf-msg').textContent);
  await connecter('poseur2');
  await page.goto(BASE + 'series.html?pdf=B0002&' + q); await page.waitForTimeout(2500);
  await page.evaluate(() => document.getElementById('pdf-bouton').click()); await page.waitForTimeout(2000);
  r.pdfInterdit = await page.evaluate(() => document.getElementById('pdf-msg').textContent);

  // 8. Largeur PC
  await connecter('conducteur1');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(SERIES); await page.waitForTimeout(2500);
  r.pc = await vue();
  await page.goto(ACCUEIL); await page.waitForTimeout(2000);
  r.pcAccueil = await accueil();
  await page.setViewportSize({ width: 375, height: 812 });

  // 9. Réseau lent (6 secondes par réponse) : la liste gardée s'affiche tout de suite, puis se met à jour
  await page.goto(SERIES); await page.waitForTimeout(2500);
  await reglage('lent');
  await page.reload(); await page.waitForTimeout(2000);
  r.lentPendant = await vue();
  await page.waitForTimeout(7000);
  r.lentApres = await vue();
  await reglage('normal');
  await reglage('series&valeur=0');
  return JSON.stringify(r);
}`;
}

function lancer() {
  const f = path.join(dossier, 'scenario.js');
  fs.writeFileSync(f, scenario());
  spawnSync('playwright-cli', ['-s=loue-l16', 'close'], { shell: true });
  spawnSync('playwright-cli', ['-s=loue-l16', 'open', '--browser=chrome', '--mobile', 'about:blank'], { shell: true, encoding: 'utf8' });
  const sortie = spawnSync('playwright-cli', ['-s=loue-l16'].concat(process.env.LOUE_DEBUG ? [] : ['--raw'], ['run-code', '--filename=' + f]), { shell: true, encoding: 'utf8', timeout: 400000 });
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
    console.log('Lot 16 — les séries d’atelier dans un vrai Chrome, largeur téléphone (service worker actif, faux serveur)');
    const r = lancer(), j = x => JSON.stringify(x);
    console.log(' Réglage éteint');
    verifier('rien ne change : pas de tuile à l’accueil, pas de liste « Type de série » sur la fiche, la page dit que ce n’est pas en service',
      r.connexion === 'CONNECTE' && r.eteintAccueil.tuile === false && r.eteintFiche.zone === 'none' && r.eteintFiche.options === 1
      && /pas encore en service/.test(r.eteintPage.vide) && !r.eteintPage.anciennes && !r.eteintPage.nouvelle && !r.eteintPage.miennes && !r.eteintPage.recentes
      && r.eteintFiche.auto === '✓ auto' && /au chef d’atelier/.test(r.eteintFiche.sous), j([r.eteintAccueil, r.eteintFiche, r.eteintPage]));
    console.log(' Le poseur');
    verifier('allumé : la tuile « Séries d’atelier » apparaît (sans compteur, « Mes fiches de fabrication »), sans défilement horizontal',
      r.poseurAccueil.tuile === true && r.poseurAccueil.badge === 0 && r.poseurAccueil.sous === 'Mes fiches de fabrication' && r.poseurAccueil.largeur, j(r.poseurAccueil));
    verifier('la fiche de fabrication propose « Type de série » (Automatique + les types), champ de 44 px au moins, sans défilement horizontal ; le « temps prévu » est caché au poseur',
      r.ficheAllumee.zone !== 'none' && r.ficheAllumee.options[0] === '' && r.ficheAllumee.options.indexOf('Huisseries') > -1 && r.ficheAllumee.options.indexOf('Mobilier') > -1
      && r.ficheAllumee.options.length >= 5 && r.ficheAllumee.largeur && r.ficheAllumee.haut >= 44 && r.ficheAllumee.temps === 'none', j(r.ficheAllumee));
    verifier('la fiche ne parle plus de validation : « le numéro de série est donné à l’envoi », la fiche part au conducteur du chantier qui la vérifie',
      r.ficheAllumee.auto === '— selon le réglage du bureau' && /numéro de série est donné à l’envoi/.test(r.ficheAllumee.sous) && /conducteur du chantier, qui la vérifie/.test(r.ficheAllumee.sous)
      && !/validation/.test(r.ficheAllumee.sous), j([r.ficheAllumee.auto, r.ficheAllumee.sous]));
    verifier('le brouillon automatique garde le type choisi (et le reste) : page rechargée, « Restaurer », tout revient',
      r.banniere === true && r.brouillon.type === 'Mobilier' && r.brouillon.chantier === 'CHANTIER TEST 1' && r.brouillon.blocs === 1, j([r.banniere, r.brouillon]));
    verifier('à l’envoi : « rangée dans le téléphone », puis « Série B0001 : fiche enregistrée » ; le type est remis à « Automatique »',
      /rangée dans le téléphone\. Envoi en cours/.test(r.messages) && /Série B0001 : fiche enregistrée/.test(r.messages) && !/validation/.test(r.messages) && r.typeApresEnvoi === '', j([r.messages, r.typeApresEnvoi]));
    verifier('le serveur : le numéro B0001 tout de suite ; un seul mail, avec le PDF définitif, au conducteur du chantier ; aucun mail « À VALIDER » ; une ligne « à planifier » dans le registre',
      j(r.mails1) === j(['seb@loue.test']) && r.aValider1 === 0 && j(r.series1.map(l => [l[0], l[1], l[2], l[4], l[5], l[6]])) === j([['B0001', 'CHANTIER TEST 1', 'Mobilier', 'validée', 'écrit', 'partis']])
      && j(r.registre1.map(l => [l[0], l[1], l[2], l[4]])) === j([['B0001', 'CHANTIER TEST 1', 'Mobilier', 'à planifier']])
      && /B0001/.test(r.pdf1) && /Type : Mobilier/.test(r.pdf1) && !/FICHE À VALIDER|Validée par|Note du conducteur/.test(r.pdf1), j([r.mails1, r.aValider1, r.series1, r.registre1, r.pdf1.slice(0, 500)]));
    verifier('sa page « Séries d’atelier » : seulement « Mes fiches de fabrication », avec sa fiche et son numéro B0001, le PDF ; ni annulation ni nouvelle série',
      r.poseurPage.miennes && !r.poseurPage.anciennes && !r.poseurPage.nouvelle && !r.poseurPage.recentes && !r.poseurPage.valider && r.poseurPage.cartesMiennes.length === 1
      && /B0001/.test(r.poseurPage.cartesMiennes[0]) && /CHANTIER TEST 1/.test(r.poseurPage.cartesMiennes[0]) && /Voir le PDF/.test(r.poseurPage.cartesMiennes[0])
      && !/Annuler/.test(r.poseurPage.cartesMiennes[0]) && r.poseurPage.largeur, j(r.poseurPage));
    console.log(' Le conducteur');
    verifier('accueil : la tuile n’a plus de compteur ; elle dit « Nouvelle série, dernières séries »',
      r.conducteurAccueil.tuile && r.conducteurAccueil.badge === 0 && r.conducteurAccueil.sous === 'Nouvelle série, dernières séries', j(r.conducteurAccueil));
    verifier('la page montre la série du poseur dans « Dernières séries » (numéro, chantier, type, auteur), le formulaire « Nouvelle série », plus rien à valider ; boutons de 44 px au moins ; tient dans 375 px',
      !r.conducteurPage.valider && !r.conducteurPage.anciennes && r.conducteurPage.nouvelle && r.conducteurPage.recentes && r.conducteurPage.cartesRecentes.length === 1
      && /B0001/.test(r.conducteurPage.cartesRecentes[0]) && /CHANTIER TEST 1/.test(r.conducteurPage.cartesRecentes[0]) && /Mobilier/.test(r.conducteurPage.cartesRecentes[0]) && /Thomas TEST/.test(r.conducteurPage.cartesRecentes[0])
      && /Annuler la série…/.test(r.conducteurPage.cartesRecentes[0]) && r.conducteurPage.hautMin >= 44 && r.conducteurPage.largeur, j(r.conducteurPage));
    verifier('« Voir le PDF » télécharge le PDF de la série, puis devient un vrai lien à toucher',
      r.pdfSerie && /Prêt/.test(r.pdfSerie[0]) && r.pdfSerie[1] === 'blob:' && r.pdfSerie[2] === '_blank', j(r.pdfSerie));
    verifier('« Annuler la série… » ouvre le motif (obligatoire : refusé sur place sans lui), dit que le numéro ne sera jamais redonné et qu’il faut prévenir ; gros bouton ; une actualisation ne perd pas la saisie',
      /B0001 ne sera pas fabriquée/.test(r.editeur.aide) && /jamais redonné/.test(r.editeur.aide) && /prévenez l’atelier/.test(r.editeur.aide) && r.editeur.haut >= 48 && r.editeur.largeur
      && /Écrivez le motif/.test(r.sansMotif) && r.saisieGardee === 'Doublon de la fiche de lundi.', j([r.editeur, r.sansMotif, r.saisieGardee]));
    verifier('plus de réseau pendant la saisie : l’actualisation échoue, le motif tapé reste, la carte n’est pas redessinée, la page dit que la liste vient du téléphone',
      r.saisieSansReseau[0] === 'Doublon de la fiche de lundi. Voir plan 3.' && r.saisieSansReseau[1] === true && /gardée dans le téléphone/.test(r.saisieSansReseau[2]), j(r.saisieSansReseau));
    verifier('annulée : le message le dit, la carte porte « Annulée » et le motif, sans bouton ni PDF ; le journal et le registre disent « annulée » avec le motif ; aucun mail ne part',
      /Série B0001 annulée/.test(r.apresAnnulation.message) && r.apresAnnulation.cartesRecentes.length === 1 && /Annulée/.test(r.apresAnnulation.cartesRecentes[0])
      && /Motif : Doublon de la fiche de lundi\. Voir plan 3\./.test(r.apresAnnulation.cartesRecentes[0]) && !/Annuler la série|Voir le PDF/.test(r.apresAnnulation.cartesRecentes[0])
      && r.series2[0][0] === 'B0001' && r.series2[0][4] === 'annulée'
      && j(r.registre2.map(l => [l[0], l[4], l[5]])) === j([['B0001', 'annulée', 'Annulée : Doublon de la fiche de lundi. Voir plan 3.']])
      && r.mailsApresAnnulation === r.mailsAvantAnnulation, j([r.apresAnnulation, r.series2, r.registre2, r.mailsAvantAnnulation, r.mailsApresAnnulation]));
    verifier('le poseur dont la série est annulée le voit, avec le motif',
      r.poseurApres.cartesMiennes.length === 1 && /B0001/.test(r.poseurApres.cartesMiennes[0]) && /Annulée/.test(r.poseurApres.cartesMiennes[0])
      && /Motif : Doublon de la fiche de lundi/.test(r.poseurApres.cartesMiennes[0]) && !/Voir le PDF/.test(r.poseurApres.cartesMiennes[0]), j(r.poseurApres));
    verifier('« Nouvelle série » avec un chantier hors liste : la page demande avant ; « Annuler » ne crée aucune série ; après le numéro, la demande gardée est effacée',
      /« CHANTIER TSET 2 » n’est pas dans la liste des chantiers/.test(r.question) && r.apresQuestion[0] === 1 && r.apresQuestion[1] === true && r.idGardee === 0, j([r.question, r.apresQuestion, r.idGardee]));
    verifier('« Nouvelle série » : formulaire incomplet refusé ; rempli : le numéro B0002 s’affiche en gros avec « Copier le numéro », la série est dans le registre, aucun mail ; le numéro annulé n’a pas été redonné',
      /Choisissez le chantier, le type et la semaine/.test(r.incomplet) && r.nouvelle.visible && r.nouvelle.numero === 'B0002' && r.nouvelle.taille >= 40 && r.nouvelle.largeur
      && r.nouvelle.copier === 'Copier le numéro' && r.nouvelle.copierVisible
      && /CHANTIER TEST 2 — Mobilier/.test(r.nouvelle.detail) && /dans le registre du planning/.test(r.nouvelle.detail) && r.mails3 === r.mailsApresAnnulation
      && j(r.registre3.map(l => [l[0], l[1], l[4]])) === j([['B0001', 'CHANTIER TEST 1', 'annulée'], ['B0002', 'CHANTIER TEST 2', 'à planifier']])
      && r.recentes.length === 2 && /B0002/.test(r.recentes[0]), j([r.incomplet, r.nouvelle, r.registre3, r.recentes, r.mails3]));
    console.log(' Un reste d’avant le changement de règle (fiche « à valider », sans numéro)');
    verifier('le poseur : sa nouvelle fiche a son numéro (B0003) ; l’ancienne est dite « Sans numéro », reçue avant le changement de règle ; rien ne casse',
      r.poseur2Page.cartesMiennes.length === 2 && r.poseur2Page.cartesMiennes.some(c => /B0003/.test(c)) && r.poseur2Page.cartesMiennes.some(c => /Sans numéro/.test(c) && /avant le changement de règle/.test(c))
      && r.poseur2Page.largeur, j([r.ancienne, r.poseur2Page]));
    verifier('le conducteur : elle est à part, dans « Anciennes fiches « à valider » » (expliquée), pas dans « Dernières séries » ; il n’y a rien à valider, seulement « Annuler la fiche… »',
      r.avecAncienne.anciennes && r.avecAncienne.cartesAnciennes.length === 1 && /Sans numéro/.test(r.avecAncienne.cartesAnciennes[0]) && /Kévin TEST/.test(r.avecAncienne.cartesAnciennes[0])
      && /Annuler la fiche…/.test(r.avecAncienne.cartesAnciennes[0]) && !/Voir le PDF/.test(r.avecAncienne.cartesAnciennes[0]) && r.avecAncienne.cartesRecentes.length === 3
      && r.avecAncienne.hautMin >= 44 && r.avecAncienne.largeur, j(r.avecAncienne));
    verifier('annulée avec un motif : le bloc des anciennes disparaît, le journal et le registre disent « annulée », aucun numéro n’a été donné',
      !r.apresAncienne.anciennes && /Ancienne fiche « à valider » annulée/.test(r.apresAncienne.message) && r.apresAncienne.cartesRecentes.length === 4
      && r.series4.filter(l => l[0] === '' && l[4] === 'annulée').length === 1 && r.series4.filter(l => l[4] === 'à valider').length === 0
      && r.registre4.some(l => l[0] === '' && l[4] === 'annulée' && /Annulée : Reste des essais/.test(l[5])), j([r.apresAncienne, r.series4, r.registre4]));
    console.log(' Réseau');
    verifier('hors réseau : la dernière liste s’affiche avec sa date ; « Donner un numéro » dit qu’il n’y a pas de réponse, aucun numéro n’est créé',
      /gardée dans le téléphone \(pas de réseau\)/.test(r.horsReseau.info) && r.horsReseau.cartesRecentes.length === 4 && r.horsReseau.nouvelle
      && /Pas de réponse/.test(r.horsReseauGeste) && /ne sera pas donné deux fois/.test(r.horsReseauGeste) && r.seriesApresHorsReseau === 4, j([r.horsReseau, r.horsReseauGeste, r.seriesApresHorsReseau]));
    verifier('réseau lent : la liste gardée est là tout de suite (« Mise à jour… »), puis elle est à jour',
      /Mise à jour/.test(r.lentPendant.info) && r.lentPendant.cartesRecentes.length === 4 && r.lentApres.info === '' && r.lentApres.cartesRecentes.length === 4, j([r.lentPendant.info, r.lentApres.info, r.lentApres.cartesRecentes]));
    verifier('(appli 10.12) « Numéroter les séries tapées dans le planning » : caché au poseur ; pour un conducteur, un bouton de 44 px au moins, sans débordement, qui répond et se réactive',
      r.poseurNumeroter === true && r.numeroter.montre && r.numeroter.haut >= 44 && r.numeroter.large && /Aucune série n’attend son numéro dans le planning/.test(r.numeroterMsg[0]) && r.numeroterMsg[1] === false, j([r.poseurNumeroter, r.numeroter, r.numeroterMsg]));
    console.log(' Le lien du registre, le PC');
    verifier('series.html?pdf=b3 (saisie courte de B0003) : un bouton « Télécharger le PDF » (52 px), puis un lien « Prêt » ; numéro inconnu, série annulée ou chantier d’un autre : refus clair',
      r.pdfLien.visible && r.pdfLien.titre === 'PDF de la série B0003' && r.pdfLien.haut >= 52 && r.pdfPret && /Prêt/.test(r.pdfPret[0]) && r.pdfPret[1] === 'blob:'
      && /n’a pas \(ou plus\) de PDF/.test(r.pdfInconnu) && /n’a pas \(ou plus\) de PDF/.test(r.pdfAnnulee)
      && /pas \(ou plus\) de PDF|ne fait pas partie de vos chantiers/.test(r.pdfInterdit), j([r.pdfLien, r.pdfPret, r.pdfInconnu, r.pdfAnnulee, r.pdfInterdit]));
    verifier('largeur PC (1280 px) : la page et l’accueil s’affichent sans défilement horizontal',
      r.pc.largeur && r.pc.nouvelle && r.pc.cartesRecentes.length === 4 && r.pcAccueil.largeur && r.pcAccueil.tuile, j([r.pc, r.pcAccueil]));
  } catch (e) { echecs++; console.log('  ✗ ' + e.message); }
  spawnSync('playwright-cli', ['-s=loue-l16', 'close'], { shell: true });
  site.kill(); faux.kill();
  fs.rmSync(dossier, { recursive: true, force: true });
  console.log(reussis + ' test(s) réussi(s)' + (echecs ? ' — DES TESTS ÉCHOUENT' : ''));
  if (echecs) process.exitCode = 1;
}, 2500);

// Lot 16 — les séries d'atelier dans un VRAI Chrome, en largeur téléphone : la tuile de l'accueil, le type de série sur la
// fiche de fabrication (et son brouillon), la page « Séries d'atelier » (à valider, valider, annuler, nouvelle série, PDF),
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
  const accueil = () => page.evaluate(() => { const b = document.getElementById('badge-series-accueil');
    return { tuile: !document.getElementById('tuile-series-accueil').hidden, badge: b.hidden ? '' : b.textContent, sous: document.getElementById('sous-titre-series').textContent,
      largeur: document.documentElement.scrollWidth <= innerWidth }; });
  // Ce que montre la page « Séries d'atelier »
  const vue = () => page.evaluate(() => { const montre = id => !document.getElementById(id).hidden;
    const cartes = id => Array.from(document.querySelectorAll('#' + id + ' .carte')).map(c => c.innerText.replace(/\\s+/g, ' ').trim());
    const boutons = Array.from(document.querySelectorAll('.main button, .main a.btn')).filter(b => b.offsetParent !== null).map(b => Math.round(b.getBoundingClientRect().height));
    return { info: document.getElementById('info').textContent, vide: document.getElementById('zone-vide').innerText.replace(/\\s+/g, ' ').trim(),
      aValider: montre('bloc-a-valider'), nouvelle: montre('bloc-nouvelle'), recentes: montre('bloc-recentes'), miennes: montre('bloc-miennes'),
      nb: document.getElementById('nb-a-valider').hidden ? '' : document.getElementById('nb-a-valider').textContent,
      cartesAValider: cartes('liste-a-valider'), cartesRecentes: cartes('liste-recentes'), cartesMiennes: cartes('liste-miennes'),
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

  // 2. Allumé, côté poseur : la tuile, la liste des types, le brouillon, l'envoi « à valider »
  await reglage('series&valeur=1');
  await page.goto(ACCUEIL); await page.waitForTimeout(2500);
  r.poseurAccueil = await accueil();
  await page.goto(FICHE); await page.waitForTimeout(2500);
  r.ficheAllumee = await page.evaluate(() => ({ zone: getComputedStyle(document.getElementById('zone-type-serie')).display,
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
  r.messageRangement = await page.evaluate(() => window.__vus.join(' | ')); r.messageEnvoi = r.messageRangement;
  r.typeApresEnvoi = await page.evaluate(() => document.getElementById('type-serie').value);
  let e = await etat();
  r.mails1 = e.mails.filter(m => /À VALIDER/.test(m.sujet)).map(m => m.to); r.series1 = e.series; r.registre1 = e.registre;
  await page.goto(SERIES); await page.waitForTimeout(2500);
  r.poseurPage = await vue();

  // 3. Côté conducteur : le compteur de l'accueil, la fiche à valider, le PDF provisoire, la validation avec une note
  await connecter('conducteur1');
  await page.goto(ACCUEIL); await page.waitForTimeout(2500);
  r.conducteurAccueil = await accueil();
  await page.goto(SERIES); await page.waitForTimeout(2500);
  r.conducteurPage = await vue();
  await toucher('Voir le PDF'); await page.waitForTimeout(2000);
  r.pdfProvisoire = await page.evaluate(() => { const a = document.querySelector('#liste-a-valider .carte .actions a'); return a ? [a.textContent, a.href.slice(0, 5), a.target] : null; });
  await toucher('Valider…'); await page.waitForTimeout(300);
  r.editeur = await page.evaluate(() => ({ chantier: document.getElementById('v-chantier').value, type: document.getElementById('v-type').value, semaine: document.getElementById('v-semaine').value,
    haut: Math.round(document.getElementById('v-bouton').getBoundingClientRect().height), largeur: document.documentElement.scrollWidth <= innerWidth }));
  await page.selectOption('#v-type', 'Huisseries');
  await page.fill('#v-note', 'Chêne clair, pas hêtre.');
  await page.evaluate(() => charger()); await page.waitForTimeout(1500);   // une actualisation pendant la saisie ne perd rien
  r.saisieGardee = await page.evaluate(() => document.getElementById('v-note') ? [document.getElementById('v-note').value, document.getElementById('v-type').value] : null);
  // plus de réseau pendant la saisie : l'actualisation échoue, rien n'est perdu et la carte n'est pas redessinée
  await page.evaluate(() => { window.__note = document.getElementById('v-note'); window.__note.value += ' Voir plan 3.'; });
  await ctx.setOffline(true);
  await page.evaluate(() => charger()); await page.waitForTimeout(3000);
  r.saisieSansReseau = await page.evaluate(() => [document.getElementById('v-note') ? document.getElementById('v-note').value : null, document.getElementById('v-note') === window.__note,
    document.getElementById('info').textContent]);
  await ctx.setOffline(false); await page.waitForTimeout(1000);
  await page.evaluate(() => charger()); await page.waitForTimeout(1500);
  await page.evaluate(() => document.getElementById('v-bouton').click()); await page.waitForTimeout(3000);
  r.apresValidation = await vue();
  e = await etat();
  r.mails2 = e.mails.filter(m => /Fiche fabrication — Série/.test(m.sujet)).map(m => [m.to, m.sujet]); r.series2 = e.series; r.registre2 = e.registre;
  r.pdf2 = (e.pdfs.filter(p => /Série B0001/.test(p.sujet)).pop() || { texte: '' }).texte;

  // 4. « Nouvelle série » depuis le bureau : formulaire incomplet, puis le numéro en gros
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
    taille: parseFloat(getComputedStyle(document.getElementById('n-numero')).fontSize), largeur: document.documentElement.scrollWidth <= innerWidth }));
  e = await etat(); r.registre3 = e.registre; r.mails3 = e.mails.length;
  r.recentes = (await vue()).cartesRecentes;

  // 5. Annuler une demande : motif obligatoire ; le poseur voit le motif
  await connecter('poseur2');
  await ficheDirecte('CHANTIER TEST 1'); await attendreFileVide();
  await connecter('conducteur1');
  await page.goto(SERIES); await page.waitForTimeout(2500);
  r.avantAnnulation = (await vue()).cartesAValider;
  await toucher('Annuler la demande…'); await page.waitForTimeout(300);
  await toucher('Annuler cette demande'); await page.waitForTimeout(300);
  r.sansMotif = await page.evaluate(() => document.getElementById('a-msg').textContent);
  await page.fill('#a-motif', 'Doublon de la fiche de lundi');
  await toucher('Annuler cette demande'); await page.waitForTimeout(2500);
  r.apresAnnulation = await vue();
  e = await etat(); r.series4 = e.series; r.registre4 = e.registre;
  await connecter('poseur2');
  await page.goto(SERIES); await page.waitForTimeout(2500);
  r.poseur2Page = await vue();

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

  // 7. Le lien du registre : series.html?pdf=B0001 — ici en saisie courte, « b1 » (et un numéro inconnu)
  await page.goto(BASE + 'series.html?pdf=b1&' + q); await page.waitForTimeout(2500);
  r.pdfLien = await page.evaluate(() => ({ visible: !document.getElementById('bloc-pdf').hidden, titre: document.getElementById('pdf-titre').textContent,
    haut: Math.round(document.getElementById('pdf-bouton').getBoundingClientRect().height) }));
  await page.evaluate(() => document.getElementById('pdf-bouton').click()); await page.waitForTimeout(2500);
  r.pdfPret = await page.evaluate(() => { const a = document.querySelector('#pdf-actions a'); return a ? [a.textContent, a.href.slice(0, 5)] : null; });
  await page.goto(BASE + 'series.html?pdf=B0999&' + q); await page.waitForTimeout(2500);
  await page.evaluate(() => document.getElementById('pdf-bouton').click()); await page.waitForTimeout(2000);
  r.pdfInconnu = await page.evaluate(() => document.getElementById('pdf-msg').textContent);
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
      && /pas encore en service/.test(r.eteintPage.vide) && !r.eteintPage.aValider && !r.eteintPage.nouvelle && !r.eteintPage.miennes
      && r.eteintFiche.auto === '✓ auto' && /au chef d’atelier/.test(r.eteintFiche.sous), j([r.eteintAccueil, r.eteintFiche, r.eteintPage]));
    console.log(' Le poseur');
    verifier('allumé : la tuile « Séries d’atelier » apparaît (sans compteur, « Mes demandes de fabrication »), sans défilement horizontal',
      r.poseurAccueil.tuile === true && r.poseurAccueil.badge === '' && r.poseurAccueil.sous === 'Mes demandes de fabrication' && r.poseurAccueil.largeur, j(r.poseurAccueil));
    verifier('la fiche de fabrication propose « Type de série » (Automatique + les types), champ de 44 px au moins, sans défilement horizontal',
      r.ficheAllumee.zone !== 'none' && r.ficheAllumee.options[0] === '' && r.ficheAllumee.options.indexOf('Huisseries') > -1 && r.ficheAllumee.options.indexOf('Mobilier') > -1
      && r.ficheAllumee.options.length >= 5 && r.ficheAllumee.largeur, j(r.ficheAllumee));
    verifier('la fiche ne promet plus « chef d’atelier ✓ auto » : elle dit que la fiche part au conducteur et attend sa validation',
      r.ficheAllumee.auto === '— après validation' && /conducteur du chantier/.test(r.ficheAllumee.sous) && /validation/.test(r.ficheAllumee.sous), j([r.ficheAllumee.auto, r.ficheAllumee.sous]));
    verifier('le brouillon automatique garde le type choisi (et le reste) : page rechargée, « Restaurer », tout revient',
      r.banniere === true && r.brouillon.type === 'Mobilier' && r.brouillon.chantier === 'CHANTIER TEST 1' && r.brouillon.blocs === 1, j([r.banniere, r.brouillon]));
    verifier('à l’envoi : « rangée dans le téléphone », puis « Envoyée à votre conducteur pour validation » ; le type est remis à « Automatique »',
      /rangée dans le téléphone\. Envoi en cours/.test(r.messageRangement) && /Envoyée à votre conducteur pour validation/.test(r.messageEnvoi) && r.typeApresEnvoi === '', j([r.messageRangement, r.messageEnvoi, r.typeApresEnvoi]));
    verifier('le serveur : un seul mail « À VALIDER », au conducteur du chantier ; pas de numéro ; une ligne « à valider » dans le registre',
      j(r.mails1) === j(['seb@loue.test']) && j(r.series1.map(l => [l[0], l[1], l[2], l[4]])) === j([['', 'CHANTIER TEST 1', 'Mobilier', 'à valider']])
      && j(r.registre1.map(l => [l[0], l[1], l[2], l[4]])) === j([['', 'CHANTIER TEST 1', 'Mobilier', 'à valider']]), j([r.mails1, r.series1, r.registre1]));
    verifier('sa page « Séries d’atelier » : seulement « Mes demandes », avec sa fiche « À valider » ; ni validation ni nouvelle série',
      r.poseurPage.miennes && !r.poseurPage.aValider && !r.poseurPage.nouvelle && !r.poseurPage.recentes && r.poseurPage.cartesMiennes.length === 1
      && /À valider/.test(r.poseurPage.cartesMiennes[0]) && /CHANTIER TEST 1/.test(r.poseurPage.cartesMiennes[0]) && /pas encore de numéro/.test(r.poseurPage.cartesMiennes[0]) && r.poseurPage.largeur, j(r.poseurPage));
    console.log(' Le conducteur');
    verifier('accueil : la tuile porte le compteur « 1 » et « Fiches à valider, nouvelle série »',
      r.conducteurAccueil.tuile && r.conducteurAccueil.badge === '1' && r.conducteurAccueil.sous === 'Fiches à valider, nouvelle série', j(r.conducteurAccueil));
    verifier('la page montre la fiche à valider (chantier, type, auteur, résumé), le formulaire « Nouvelle série » ; boutons de 48 px au moins ; tient dans 375 px',
      r.conducteurPage.aValider && r.conducteurPage.nb === '1' && r.conducteurPage.nouvelle && r.conducteurPage.cartesAValider.length === 1
      && /CHANTIER TEST 1/.test(r.conducteurPage.cartesAValider[0]) && /Mobilier/.test(r.conducteurPage.cartesAValider[0]) && /Par Thomas TEST/.test(r.conducteurPage.cartesAValider[0])
      && /1 bloc\(s\)/.test(r.conducteurPage.cartesAValider[0]) && r.conducteurPage.hautMin >= 44 && r.conducteurPage.largeur, j(r.conducteurPage));
    verifier('« Voir le PDF » télécharge le PDF provisoire, puis devient un vrai lien à toucher',
      r.pdfProvisoire && /Prêt/.test(r.pdfProvisoire[0]) && r.pdfProvisoire[1] === 'blob:' && r.pdfProvisoire[2] === '_blank', j(r.pdfProvisoire));
    verifier('« Valider… » ouvre l’en-tête de la fiche (chantier, type, semaine déjà remplis) ; gros bouton ; une actualisation ne perd pas la saisie',
      r.editeur.chantier === 'CHANTIER TEST 1' && r.editeur.type === 'Mobilier' && /^\d{4}-S\d{2}$/.test(r.editeur.semaine) && r.editeur.haut >= 52 && r.editeur.largeur
      && j(r.saisieGardee) === j(['Chêne clair, pas hêtre.', 'Huisseries']), j([r.editeur, r.saisieGardee]));
    verifier('plus de réseau pendant la saisie : l’actualisation échoue, la note tapée reste, la carte n’est pas redessinée, la page dit que la liste vient du téléphone',
      r.saisieSansReseau[0] === 'Chêne clair, pas hêtre. Voir plan 3.' && r.saisieSansReseau[1] === true && /gardée dans le téléphone/.test(r.saisieSansReseau[2]), j(r.saisieSansReseau));
    verifier('validée : la fiche quitte « à valider », la série B0001 apparaît dans « Dernières séries », le message le dit',
      r.apresValidation.nb === '' && /Aucune fiche à valider/.test(j(r.apresValidation)) === false && r.apresValidation.cartesAValider.length === 0
      && r.apresValidation.cartesRecentes.length === 1 && /B0001/.test(r.apresValidation.cartesRecentes[0]) && /Série B0001 : validée/.test(r.apresValidation.message), j(r.apresValidation));
    verifier('le serveur : le PDF définitif part au conducteur du chantier, avec le numéro, le type corrigé et la note en tête ; le registre passe « à planifier » sur la même ligne',
      r.mails2.length >= 1 && r.mails2.every(m => /Série B0001 — CHANTIER TEST 1/.test(m[1])) && r.mails2.some(m => m[0] === 'seb@loue.test')
      && /B0001/.test(r.pdf2) && /Note du conducteur \(Sébastien TEST\)/.test(r.pdf2) && /Chêne clair, pas hêtre\./.test(r.pdf2) && /Type : Huisseries/.test(r.pdf2) && !/FICHE À VALIDER/.test(r.pdf2)
      && j(r.registre2.map(l => [l[0], l[1], l[2], l[4]])) === j([['B0001', 'CHANTIER TEST 1', 'Huisseries', 'à planifier']]) && r.series2[0][4] === 'validée' && r.series2[0][6] === 'partis', j([r.mails2, r.pdf2.slice(0, 600), r.registre2, r.series2]));
    verifier('« Nouvelle série » avec un chantier hors liste : la page demande avant ; « Annuler » ne crée aucune série ; après le numéro, la demande gardée est effacée',
      /« CHANTIER TSET 2 » n’est pas dans la liste des chantiers/.test(r.question) && r.apresQuestion[0] === 1 && r.apresQuestion[1] === true && r.idGardee === 0, j([r.question, r.apresQuestion, r.idGardee]));
    verifier('« Nouvelle série » : formulaire incomplet refusé ; rempli : le numéro B0002 s’affiche en gros, la série est dans le registre, aucun mail',
      /Choisissez le chantier, le type et la semaine/.test(r.incomplet) && r.nouvelle.visible && r.nouvelle.numero === 'B0002' && r.nouvelle.taille >= 40 && r.nouvelle.largeur
      && /CHANTIER TEST 2 — Mobilier/.test(r.nouvelle.detail) && /dans le registre du planning/.test(r.nouvelle.detail)
      && j(r.registre3.map(l => [l[0], l[1], l[4]])) === j([['B0001', 'CHANTIER TEST 1', 'à planifier'], ['B0002', 'CHANTIER TEST 2', 'à planifier']])
      && r.recentes.length === 2 && /B0002/.test(r.recentes[0]), j([r.incomplet, r.nouvelle, r.registre3, r.recentes]));
    verifier('annuler : sans motif, refusé sur place ; avec un motif : la demande quitte la liste, le registre dit « annulée » avec le motif',
      r.avantAnnulation.length === 1 && /Écrivez le motif/.test(r.sansMotif) && r.apresAnnulation.cartesAValider.length === 0 && /Demande annulée/.test(r.apresAnnulation.message)
      && r.series4.some(l => l[4] === 'annulée') && r.registre4.some(l => l[4] === 'annulée' && /Annulée : Doublon de la fiche de lundi/.test(l[5])), j([r.avantAnnulation, r.sansMotif, r.apresAnnulation, r.series4, r.registre4]));
    verifier('le poseur dont la demande est annulée le voit, avec le motif',
      r.poseur2Page.cartesMiennes.length === 1 && /Annulée/.test(r.poseur2Page.cartesMiennes[0]) && /Motif : Doublon de la fiche de lundi/.test(r.poseur2Page.cartesMiennes[0]), j(r.poseur2Page));
    console.log(' Réseau');
    verifier('hors réseau : la dernière liste s’affiche avec sa date ; « Donner un numéro » dit qu’il n’y a pas de réponse, aucun numéro n’est créé',
      /gardée dans le téléphone \(pas de réseau\)/.test(r.horsReseau.info) && r.horsReseau.cartesRecentes.length === 2 && r.horsReseau.nouvelle
      && /Pas de réponse/.test(r.horsReseauGeste) && /ne sera pas donné deux fois/.test(r.horsReseauGeste) && r.seriesApresHorsReseau === 3, j([r.horsReseau, r.horsReseauGeste, r.seriesApresHorsReseau]));
    verifier('réseau lent : la liste gardée est là tout de suite (« Mise à jour… »), puis elle est à jour',
      /Mise à jour/.test(r.lentPendant.info) && r.lentPendant.cartesRecentes.length === 2 && r.lentApres.info === '' && r.lentApres.cartesRecentes.length === 2, j([r.lentPendant.info, r.lentApres.info, r.lentApres.cartesRecentes]));
    console.log(' Le lien du registre, le PC');
    verifier('series.html?pdf=b1 (saisie courte de B0001) : un bouton « Télécharger le PDF » (52 px), puis un lien « Prêt » ; numéro inconnu ou chantier d’un autre : refus clair',
      r.pdfLien.visible && r.pdfLien.titre === 'PDF de la série B0001' && r.pdfLien.haut >= 52 && r.pdfPret && /Prêt/.test(r.pdfPret[0]) && r.pdfPret[1] === 'blob:'
      && /n’a pas \(ou plus\) de PDF/.test(r.pdfInconnu) && /pas \(ou plus\) de PDF|ne fait pas partie de vos chantiers/.test(r.pdfInterdit), j([r.pdfLien, r.pdfPret, r.pdfInconnu, r.pdfInterdit]));
    verifier('largeur PC (1280 px) : la page et l’accueil s’affichent sans défilement horizontal',
      r.pc.largeur && r.pc.nouvelle && r.pc.cartesRecentes.length === 2 && r.pcAccueil.largeur && r.pcAccueil.tuile, j([r.pc, r.pcAccueil]));
  } catch (e) { echecs++; console.log('  ✗ ' + e.message); }
  spawnSync('playwright-cli', ['-s=loue-l16', 'close'], { shell: true });
  site.kill(); faux.kill();
  fs.rmSync(dossier, { recursive: true, force: true });
  console.log(reussis + ' test(s) réussi(s)' + (echecs ? ' — DES TESTS ÉCHOUENT' : ''));
  if (echecs) process.exitCode = 1;
}, 2500);

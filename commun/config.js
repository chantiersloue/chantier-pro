// ═══════════════════════════════════════════════════════════════
// Loué App — configuration
// C'EST LE SEUL ENDROIT où l'adresse (URL) Apps Script est écrite.
// Après un NOUVEAU déploiement Apps Script : remplacer l'URL ci-dessous (c'est Claude qui le fait, avec
// « node outils/construire.js », puis une demande de fusion). Les téléphones redemandent toujours ce fichier
// au réseau d'abord : la nouvelle adresse leur arrive à l'ouverture suivante.
// ═══════════════════════════════════════════════════════════════
(function () {
  var URL_PRODUCTION = 'https://script.google.com/macros/s/AKfycbwz86op-qkw5r-p8xFtkpdxXJiwClYAIgCz17VLvUhFuzOl8pZxrcaKNW9MVp6Ig3okhQ/exec';
  // Copie de test (Sheet « ChantierPro TEST ») : s'active en ouvrant l'appli avec ?env=test, se coupe avec ?env=prod
  var URL_TEST = 'https://script.google.com/macros/s/AKfycby2f8c3dSG8ZNHNFOf3xFmd-75jytlBBK-Ji87YpqhDU8V8nMjYSB66VhnRGepRykMZTg/exec';

  var VERSION_APPLI = '10.13';   // 10.13 : accueil réorganisé (Notes, Fiches, À commander, Planning…), « À commander » = Quincaillerie, Outils, Matériaux du chantier, case « urgent », une carte « Bordereau » ; 10.12 : page Séries, bouton « Numéroter les séries tapées dans le planning » ; 10.11 : la tuile « À commander » est cachée tant que le bureau ne l'a pas allumée ; la page Séries montre le délai du planning ; 10.10 : « Précision » dans « Nouvelle série », le rôle Atelier voit le temps prévu ; 10.9 : plus de validation des fiches de fabrication (numéro tout de suite pour tout compte ; un conducteur annule une série), temps prévu caché aux poseurs ; 10.8 : lots 16 et 17, par-dessus le mail unique : séries d'atelier (tuile et page « Séries d'atelier », type de série sur la fiche de fabrication) et vue « Atelier » d'un chantier ; 10.7 : mail unique (lot 5b : textes « destinataires » au lieu de « mails »), par-dessus le groupe B ; 10.6 : groupe B : lots 10a-1 et 10a-2 (« À commander » : demandes de petit matériel, « Mes demandes », gros boutons des articles habituels, liste « Articles ») ; 10.5 : lot 14 (demande d'absence : « Mes demandes », page de réponse de la direction) et lot 15 (réception support : relevé des huisseries banche) ; 10.4 : lot 13 (tuile « Notes » : mes notes ; « Garder pour plus tard » et « Brouillons gardés ») ; 10.3 : lot 12 (accueil « Mes chantiers » / « Tous les chantiers », étoiles) ; 10.2 : lot 8d (récapitulatif des notes de réunion ; ce numéro avait servi aux essais du lot 8c, les points, retirés le 19/11/2026 avant toute mise en production) ; 10.1 : lot 8b (onglet « Comptes rendus », compteur de mails) ; 10.0 : lot 8a (annotation des photos qu'on peut rouvrir) ; 9.1 : lot 5c (planning envoyé par le serveur aux seuls comptes) ; 9.0 : lot 4a (carnet de chantier) ; 8.0 : lot 3 (notes de chantier) ; 7.0 : lot 7 (signalements) ; 6.0 : lot 2 (comptes)

  function lire(cle) { try { return localStorage.getItem(cle); } catch (e) { return null; } }
  function ecrire(cle, v) { try { if (v === null) localStorage.removeItem(cle); else localStorage.setItem(cle, v); } catch (e) {} }

  var demande = null;
  try { demande = new URLSearchParams(location.search).get('env'); } catch (e) {}
  if (demande === 'test') ecrire('loue_env', 'test');
  if (demande === 'prod') ecrire('loue_env', null);

  var enTest = lire('loue_env') === 'test';
  // Lot 14 : « ?env1=test » ou « ?env1=prod » choisit le serveur POUR CETTE PAGE SEULEMENT, sans rien retenir dans le
  // navigateur (les liens du mail d'une demande d'absence : ils ne doivent pas changer le mode de l'appli de celui qui clique)
  var unique = null;
  try { unique = new URLSearchParams(location.search).get('env1'); } catch (e) {}
  if (unique === 'test') enTest = true;
  if (unique === 'prod') enTest = false;
  window.LOUE_CONFIG = {
    env: enTest ? 'test' : 'prod',
    // Adresse volontairement invalide si le test n'est pas réglé : l'envoi échoue au lieu de partir ailleurs
    url: enTest ? (URL_TEST || 'https://url-test-non-reglee.invalid/') : URL_PRODUCTION,
    version: VERSION_APPLI,
  };

  // Développement uniquement (ordinateur, jamais GitHub Pages) : faux serveur local, ?api=http://127.0.0.1:8790/exec
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    var api = null;
    try { api = new URLSearchParams(location.search).get('api'); } catch (e) {}
    if (api && /^http:\/\/127\.0\.0\.1:\d+\/exec$/.test(api)) { try { sessionStorage.setItem('loue_api', api); } catch (e) {} }
    var locale = null;
    try { locale = sessionStorage.getItem('loue_api'); } catch (e) {}
    if (locale) { window.LOUE_CONFIG.env = 'local'; window.LOUE_CONFIG.url = locale; }
  }

  // Mode test : bandeau rouge permanent, pour ne jamais confondre avec la vraie appli
  if (window.LOUE_CONFIG.env !== 'prod') {
    document.addEventListener('DOMContentLoaded', function () {
      var b = document.createElement('div');
      b.textContent = window.LOUE_CONFIG.env === 'local'
        ? 'MODE LOCAL (développement) — faux serveur sur l’ordinateur'
        : URL_TEST
          ? 'MODE TEST — copie TEST — pour revenir : ajouter ?env=prod à l’adresse'
          : 'MODE TEST demandé mais aucune URL de test n’est réglée — rien ne sera envoyé';
      document.body.classList.add('loue-test');
      b.setAttribute('style', 'position:fixed;left:0;right:0;top:0;height:40px;overflow:hidden;z-index:9999;background:#B32E2E;color:#fff;' +
        'font:700 12px/1.25 sans-serif;padding:6px 10px;text-align:center;pointer-events:none');
      document.body.appendChild(b);
    });
  }
})();

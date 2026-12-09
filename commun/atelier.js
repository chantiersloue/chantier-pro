// ═══════════════════════════════════════════════════════════════
// Loué App — la vue « Atelier » d'un chantier (lot 17) : les séries d'atelier du chantier, EN LECTURE SEULE
// Nécessite commun/config.js et commun/api.js.
//
// Le serveur ne rend que : numéro, type, état (« à faire », « planifiée », « en cours », « prête à charger »), semaines
// prévues et date « faite le ». La dernière réponse reçue est gardée dans le téléphone, une par chantier, pour être
// réaffichée hors réseau avec « vu le … ». Elle est rangée À PART (sa propre case du téléphone, « loue_atelier_… » :
// ni la base des notes, ni celle du carnet), liée au compte : jamais montrée à quelqu'un d'autre, effacée à la déconnexion.
// ═══════════════════════════════════════════════════════════════
(function () {
  'use strict';
  var LOUE = window.LOUE = window.LOUE || {};
  var CONFIG = window.LOUE_CONFIG || {};
  var CLE = 'loue_atelier_' + (CONFIG.env || 'prod');
  var MAX_CHANTIERS = 40;   // au-delà, les chantiers vus il y a le plus longtemps sont oubliés
  var A = LOUE.atelier = {};

  function moi() { var c = LOUE.compte && LOUE.compte(); return c && c.profil ? c.profil.id : ''; }
  function cleChantier(nom) { return String(nom || '').trim().toLowerCase(); }

  // Ce qui est gardé : { id: le compte, chantiers: { 'chantier test 1': { date, donnees } } }. Rendu au seul compte qui l'a rangé.
  function garde() {
    var id = moi();
    if (!id) return null;
    try {
      var g = JSON.parse(localStorage.getItem(CLE) || 'null');
      return g && g.id === id && g.chantiers && typeof g.chantiers === 'object' ? g : null;
    } catch (e) { return null; }
  }
  function ranger(g) { try { localStorage.setItem(CLE, JSON.stringify(g)); return true; } catch (e) { return false; } }
  function garder(chantier, donnees) {
    var id = moi();
    if (!id) return;
    var g = garde() || { id: id, chantiers: {} };
    g.chantiers[cleChantier(chantier)] = { date: Date.now(), donnees: donnees };
    var cles = Object.keys(g.chantiers);
    if (cles.length > MAX_CHANTIERS) {
      cles.sort(function (a, b) { return g.chantiers[a].date - g.chantiers[b].date; });
      cles.slice(0, cles.length - MAX_CHANTIERS).forEach(function (k) { delete g.chantiers[k]; });
    }
    ranger(g);
  }
  function oublier(chantier) {
    var g = garde();
    if (g && g.chantiers[cleChantier(chantier)]) { delete g.chantiers[cleChantier(chantier)]; ranger(g); }
  }
  // Ménage : ce qu'un AUTRE compte a laissé (ou tout, si personne n'est connecté) est effacé
  A.nettoyerTelephone = function () {
    try {
      var brut = localStorage.getItem(CLE);
      if (brut === null) return;
      var g = null;
      try { g = JSON.parse(brut); } catch (e) { g = null; }
      var id = moi();
      if (!id || !g || g.id !== id) localStorage.removeItem(CLE);
    } catch (e) {}
  };
  if (LOUE.surEvenement) LOUE.surEvenement(function (ev) { if (ev.type === 'compte') A.nettoyerTelephone(); });
  A.nettoyerTelephone();

  // La dernière liste reçue par CE compte pour ce chantier : { donnees, date, depuisLeTelephone: true }, ou null
  A.garde = function (chantier) {
    var g = garde(), e = g ? g.chantiers[cleChantier(chantier)] : null;
    return e && e.donnees ? { donnees: e.donnees, date: e.date, depuisLeTelephone: true } : null;
  };

  // La liste du serveur : → { donnees: { chantier, series, semaine, heure }, date, depuisLeTelephone }.
  // Pas de réseau, ou le planning ne répond pas : la dernière liste gardée (avec err.pourquoi = la raison), sinon l'erreur.
  // Chantier interdit, ou séries d'atelier éteintes : ce qui était gardé pour ce chantier est effacé.
  A.lire = function (chantier) {
    if (!moi()) return Promise.reject(Object.assign(new Error('Connectez-vous pour voir l’atelier'), { connexion: true }));
    var qui = moi();
    return LOUE.appeler({ action: 'atelier', chantier: chantier || '' }, 20000).then(function (rep) {
      if (LOUE.estRefusDeConnexion(rep)) throw Object.assign(new Error(rep.message || 'Connexion nécessaire'), { connexion: true });
      if (!rep || !rep.ok) {
        var code = rep && rep.code;
        throw Object.assign(new Error(code === 'ACTION_INCONNUE' ? 'le serveur n’est pas encore à jour' : ((rep && rep.message) || 'Liste indisponible')), { serveur: true, code: code });
      }
      var d = rep.data || {};
      if (qui === moi()) garder(chantier, d);
      return { donnees: d, date: Date.now(), depuisLeTelephone: false };
    }).catch(function (err) {
      if (err && err.connexion) throw err;
      if (err && (err.code === 'INTERDIT' || err.code === 'INDISPONIBLE')) { if (qui === moi()) oublier(chantier); throw err; }
      var g = qui === moi() ? A.garde(chantier) : null;
      if (g) { g.pourquoi = err && err.serveur ? err.message : LOUE.messageClair(err); return g; }
      throw err;
    });
  };

  // « planifiée semaine 49 », « planifiée semaines 49 et 50 », « en cours », « prête à charger (faite le 03/12/2026) »…
  A.texteEtat = function (s) {
    var sem = (s && Array.isArray(s.semaines) ? s.semaines : []).map(function (c) { var m = /^\d{4}-S(\d{2})$/.exec(String(c)); return m ? String(Number(m[1])) : ''; }).filter(Boolean);
    var liste = sem.length > 1 ? 'semaines ' + sem.slice(0, -1).join(', ') + ' et ' + sem[sem.length - 1] : (sem.length ? 'semaine ' + sem[0] : '');
    var etat = String((s && s.etat) || '');
    if (etat === 'planifiée') return 'Planifiée' + (liste ? ' ' + liste : '');
    if (etat === 'en cours') return 'En cours' + (liste ? ' (' + liste + ')' : '');
    if (etat === 'prête à charger') return 'Prête à charger';
    if (etat === 'à faire') return 'À faire';
    return etat;
  };
})();

// Un faux Google pour les programmes du planning (lot 11.1) : plusieurs classeurs, des onglets, un Drive, une horloge.
// Aucun appel réseau : tout est en mémoire. Utilisé par tests/lot11-*.test.js.
//   const g = creerFaux({ classeurs: { PLANNING: { nom: 'Planning Loué', onglets: { 'LISTES': [[…]] } } }, actif: 'PLANNING',
//                         dossiers: { DOSSIER: 'Planning' }, proprietes: { … } });
//   const ctx = charger(g, ['Regles.gs', 'Series.gs', 'Commandes.gs', 'Fournisseurs.gs', 'Affiche.gs', 'Planning.gs']);
// Les méthodes de présentation (setFontSize, setBorder…) que le faux ne connaît pas sont acceptées et notées dans g.journal ;
// une méthode de LECTURE inconnue lève une erreur (pour ne pas laisser passer une faute de frappe).
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function creerFaux(options = {}) {
  let compteur = 0;
  const g = { appels: {}, proprietesDoc: {}, pendantVerrou: null, journal: [], classeurs: {}, fichiers: {}, dossiers: {}, proprietes: Object.assign({}, options.proprietes || {}), declencheurs: [],
    maintenant: options.maintenant || Date.UTC(2026, 10, 19, 15, 10), exports: [], exportCode: 200, exportErreur: null,
    ui: { reponses: [], alertes: [], menus: [], fenetres: [], fenetrePanne: false }, verrouOccupe: false, flush: 0, crees: [], mails: [], mailPanne: '', quotaMails: 100 };

  const tolerant = (cible, nom) => {
    const p = new Proxy(cible, { get(t, k) {
      // g.appels : le nombre d'appels au service par méthode (« Range.getValues » : 12) — sert à mesurer ce que coûte une frappe
      if (typeof k === 'string' && k in t && typeof t[k] === 'function') { g.appels[nom + '.' + k] = (g.appels[nom + '.' + k] || 0) + 1; if (g.surAppel) g.surAppel(nom + '.' + k); }
      if (k in t || typeof k !== 'string') return t[k];
      if (/^(set|clear|hide|show|auto|merge|break|activate|trim|remove|add|toast|protect|copy)/.test(k)) return (...a) => { g.journal.push([nom, k, a.length ? a[0] : undefined]); return p; };
      throw new Error('faux Google : ' + nom + '.' + k + '() n’existe pas dans le faux (tests/faux-google-planning.js)');
    } });
    return p;
  };
  const blob = (contenu, nom, mime) => {
    const b = { nom: nom || '', mime: mime || 'application/pdf',
      getName: () => b.nom, setName: n => { b.nom = n; return b; }, getContentType: () => b.mime,
      getDataAsString: () => String(contenu), copyBlob: () => blob(contenu, b.nom, b.mime), getBytes: () => Array.from(Buffer.from(String(contenu))) };
    return b;
  };

  // ── Un onglet ──
  function creerOnglet(classeur, nom, lignes) {
    const f = { nom: nom, id: 1000 + (++compteur), lignes: (lignes || []).map(l => l.slice()), maxLignes: 1000, maxColonnes: 26, fonds: {}, textes: {}, tailles: {}, formules: {},
      validations: [], protections: [], bordures: [], cachees: [], masquees: {}, regles: [], hauteurs: {}, largeurs: {}, ecritures: 0, cases: {}, affiches: {}, texteBrut: {}, riches: {}, notes: {}, fusions: [] };
    const cel = (r, c) => { const v = (f.lignes[r - 1] || [])[c - 1]; return v === undefined || v === null ? '' : v; };
    const ecrire = (r, c, v) => { f.ecritures++; while (f.lignes.length < r) f.lignes.push([]); f.lignes[r - 1][c - 1] = v; };
    const commeSheets = (r, c, v) => {
      // Hypothèse prudente (pas vérifiée chez Google) : « vrai » écrit dans une case au format texte devient le texte « TRUE »
      if (typeof v === 'boolean' && f.texteBrut[r + ':' + c]) return v ? 'TRUE' : 'FALSE';
      if (typeof v !== 'string' || f.texteBrut[r + ':' + c]) return v;
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v) || (x => (x ? [x[0], x[3], x[2], x[1]] : null))(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v));
      if (!m) return v;
      const a = Number(m[1]), mo = Number(m[2]), j = Number(m[3]), utc = new Date(Date.UTC(a, mo - 1, j));
      if (utc.getUTCMonth() !== mo - 1 || utc.getUTCDate() !== j) return v;                     // « 2026-02-31 » reste un texte
      return [1, 2].map(h => new Date(utc.getTime() - h * 3600000)).filter(d => formatDate(d, 'Europe/Paris', 'HH') === '00')[0] || v;   // minuit à Paris
    };
    // (planning 1.28) insérer (nb > 0) ou retirer (nb < 0) des lignes entières à partir de la ligne « de » : valeurs, couleurs, notes, listes de
    // choix et cases à cocher suivent, comme chez Google. Hypothèse PESSIMISTE : une ligne insérée copie toute l'allure de la ligne du dessous.
    const decaler = (de, nb) => {
      const n = Math.abs(nb), cartes = Object.keys(f).filter(k => f[k] && typeof f[k] === 'object' && !Array.isArray(f[k]) && k !== 'api' && Object.keys(f[k]).length && Object.keys(f[k]).every(x => /^\d+:\d+$/.test(x)));
      while (f.lignes.length < de - 1) f.lignes.push([]);
      if (nb > 0) f.lignes.splice(de - 1, 0, ...Array.from({ length: n }, () => [])); else f.lignes.splice(de - 1, n);
      cartes.forEach(nom => {
        const neuf = {};
        Object.keys(f[nom]).forEach(x => {
          const p = x.split(':').map(Number), v = f[nom][x];
          if (nb > 0) {
            neuf[(p[0] >= de ? p[0] + n : p[0]) + ':' + p[1]] = v;
            if (p[0] === de && nom !== 'formules' && nom !== 'notes' && nom !== 'affiches' && nom !== 'riches') for (let i = 0; i < n; i++) neuf[(de + i) + ':' + p[1]] = v;
          } else if (p[0] < de) neuf[x] = v; else if (p[0] >= de + n) neuf[(p[0] - n) + ':' + p[1]] = v;
        });
        f[nom] = neuf;
      });
      const val = [];
      f.validations.forEach(x => {
        const fin = x.r + x.nr - 1;
        if (nb > 0) {
          if (x.r > de) val.push(Object.assign({}, x, { r: x.r + n }));
          else if (fin >= de) val.push(Object.assign({}, x, { nr: x.nr + n }));      // la ligne insérée hérite de la liste de choix
          else val.push(x);
        } else {
          const a = x.r < de ? x.r : Math.max(de, x.r - n), reste = x.nr - Math.max(0, Math.min(fin, de + n - 1) - Math.max(x.r, de) + 1);
          if (reste > 0) val.push(Object.assign({}, x, { r: a, nr: reste }));
        }
      });
      f.validations = val;
      f.maxLignes = Math.max(f.maxLignes, f.lignes.length) + (nb > 0 ? n : -n);
      f.ecritures++;
    };
    const plage = (r, c, nr = 1, nc = 1) => {
      if (!(r >= 1 && c >= 1 && nr >= 1 && nc >= 1) || r + nr - 1 > Math.max(f.maxLignes, f.lignes.length)) throw new Error('Those rows are out of bounds.');
      if (c + nc - 1 > f.maxColonnes) throw new Error('Those columns are out of bounds.');
      const chaque = fn => { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) fn(r + i, c + j, i, j); };
      const matrice = (m, quoi) => { if (!Array.isArray(m) || m.length !== nr || m.some(l => !Array.isArray(l) || l.length !== nc)) throw new Error('The number of rows or columns in the data does not match the range (' + quoi + ' : attendu ' + nr + ' × ' + nc + ').'); };
      const p = tolerant({
        getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => cel(r + i, c + j))),
        // lot 16 C : f.affiches['ligne:colonne'] = ce que la cellule AFFICHE (le faux ne calcule pas les formules)
        getDisplayValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => { const k = (r + i) + ':' + (c + j); return k in f.affiches ? String(f.affiches[k]) : String(cel(r + i, c + j)); })),
        getValue: () => cel(r, c),
        // Comme le vrai Sheets : un texte en forme de date (« 2026-12-07 », « 07/12/2026 ») écrit dans une case qui n'est PAS au
        // format texte « @ » devient une date (minuit, heure du Sheet). C'est le défaut trouvé sur le Sheet TEST le 08/12/2026.
        setValues: m => { matrice(m, 'setValues'); chaque((l, k, i, j) => ecrire(l, k, commeSheets(l, k, m[i][j]))); return p; },
        setValue: v => { chaque((l, k) => ecrire(l, k, commeSheets(l, k, v))); return p; },
        setNumberFormat: fmt => { chaque((l, k) => { if (String(fmt).charAt(0) === '@') f.texteBrut[l + ':' + k] = true; else delete f.texteBrut[l + ':' + k]; f.formats = f.formats || {}; f.formats[l + ':' + k] = fmt; }); g.journal.push(['Range', 'setNumberFormat', fmt]); return p; },
        // (planning 1.13) les formats, case par case (« @ » = texte ; « @" — ⚠ ARC manquant" » = texte suivi de ces mots, affichés seulement)
        setNumberFormats: m => { matrice(m, 'setNumberFormats'); f.formats = f.formats || {}; chaque((l, k, i, j) => { const fmt = m[i][j]; if (String(fmt).charAt(0) === '@') f.texteBrut[l + ':' + k] = true; else delete f.texteBrut[l + ':' + k]; f.formats[l + ':' + k] = fmt; }); g.journal.push(['Range', 'setNumberFormats', nr]); return p; },
        getNumberFormats: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => { const k = (r + i) + ':' + (c + j); return (f.formats && f.formats[k]) || (f.texteBrut[k] ? '@' : '0.###############'); })),
        // Texte avec des morceaux écrits autrement (numéro du chantier en petit) : le texte est écrit, les morceaux sont gardés dans f.riches
        setRichTextValues: m => { matrice(m, 'setRichTextValues'); chaque((l, k, i, j) => { const x = m[i][j]; if (!x || typeof x.getText !== 'function') throw new Error('setRichTextValues attend des RichTextValue');
          ecrire(l, k, commeSheets(l, k, x.getText())); f.riches[l + ':' + k] = x.runs.slice(); f.liens = f.liens || {}; if (x.lien) f.liens[l + ':' + k] = x.lien; else delete f.liens[l + ':' + k]; }); return p; },
        setRichTextValue: x => { chaque((l, k) => { ecrire(l, k, commeSheets(l, k, x.getText())); f.riches[l + ':' + k] = x.runs.slice(); f.liens = f.liens || {}; if (x.lien) f.liens[l + ':' + k] = x.lien; else delete f.liens[l + ':' + k]; }); return p; },
        getNote: () => f.notes[r + ':' + c] || '',
        setNote: t => { chaque((l, k) => { if (t) f.notes[l + ':' + k] = String(t); else delete f.notes[l + ':' + k]; }); return p; },
        clearNote: () => { chaque((l, k) => { delete f.notes[l + ':' + k]; }); return p; },
        setNotes: m => { matrice(m, 'setNotes'); chaque((l, k, i, j) => { if (m[i][j]) f.notes[l + ':' + k] = String(m[i][j]); else delete f.notes[l + ':' + k]; }); return p; },
        getNotes: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => f.notes[(r + i) + ':' + (c + j)] || '')),
        merge: () => { f.fusions.push([r, c, nr, nc].join(':')); return p; },
        setFormula: t => { f.formules[r + ':' + c] = t; ecrire(r, c, t); return p; },
        getFormula: () => (cel(r, c) === f.formules[r + ':' + c] ? f.formules[r + ':' + c] : ''),   // lot 16 : une valeur écrite par-dessus efface la formule
        clearContent: () => { chaque((l, k) => { if (cel(l, k) !== '') ecrire(l, k, ''); }); return p; },
        // Lot 20 : effacer une plage, valeurs ET mises en forme (comme Range.clear() chez Google)
        clear: () => { chaque((l, k) => { if (cel(l, k) !== '') ecrire(l, k, ''); const c = l + ':' + k; delete f.formules[c]; delete f.fonds[c]; delete f.textes[c]; delete f.tailles[c]; delete f.riches[c]; if (f.gras) delete f.gras[c]; }); return p; },
        // Planning 1.9 : trier les lignes de la plage sur une colonne (croissant ; les cases vides en dernier, comme chez Google)
        sort: spec => { const col = (spec && typeof spec === 'object' ? spec.column : spec) - c, vide = v => v === '' || v === null || v === undefined;
          if (spec && typeof spec === 'object' && spec.ascending === false) throw new Error('faux Google : tri décroissant non géré');
          const blocs = Array.from({ length: nr }, (_, i) => ({ i: i, b: Array.from({ length: nc }, (_, j) => cel(r + i, c + j)) }));
          blocs.sort((x, y) => { const a = x.b[col], d = y.b[col]; if (vide(a) || vide(d)) return vide(a) === vide(d) ? x.i - y.i : (vide(a) ? 1 : -1); return a < d ? -1 : (a > d ? 1 : x.i - y.i); });
          blocs.forEach((x, i) => x.b.forEach((v, j) => { if (cel(r + i, c + j) !== v) ecrire(r + i, c + j, v); })); g.journal.push(['Range', 'sort', col + c]); return p; },
        // (planning 1.24) copier une plage sur une autre de même taille : valeurs, allure et listes de choix (comme Range.copyTo chez Google)
        copyTo: cible => {
          if (cible.getNumRows() !== nr || cible.getNumColumns() !== nc) throw new Error('faux Google : copyTo, plages de tailles différentes');
          const dl = cible.getRow() - r, dk = cible.getColumn() - c, v = Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => cel(r + i, c + j)));
          chaque((l, k, i, j) => { ecrire(l + dl, k + dk, v[i][j]); [f.fonds, f.textes, f.tailles, f.notes, f.texteBrut, f.gras || {}, f.formats || {}].forEach(o => { const a = l + ':' + k, b = (l + dl) + ':' + (k + dk); if (a in o) o[b] = o[a]; else delete o[b]; }); });
          f.validations.filter(x => x.nr === 1 && x.r >= r && x.r < r + nr && x.c >= c && x.c + x.nc <= c + nc).forEach(x => f.validations.push({ r: x.r + dl, c: x.c + dk, nr: x.nr, nc: x.nc, v: x.v }));
          return p; },
        insertCheckboxes: () => { chaque((l, k) => { f.cases[l + ':' + k] = true; if (typeof cel(l, k) !== 'boolean') ecrire(l, k, false); }); return p; },
        setDataValidation: v => { f.validations.push({ r, c, nr, nc, v }); return p; },
        clearDataValidations: () => { chaque((l, k) => { delete f.cases[l + ':' + k]; }); f.validations = f.validations.filter(x => x.r + x.nr - 1 < r || x.r > r + nr - 1 || x.c + x.nc - 1 < c || x.c > c + nc - 1); return p; },
        setBackgrounds: m => { matrice(m, 'setBackgrounds'); chaque((l, k, i, j) => { f.fonds[l + ':' + k] = m[i][j]; }); return p; },
        setBackground: v => { chaque((l, k) => { f.fonds[l + ':' + k] = v; }); return p; },
        // planning 1.10 : les fonds d'une plage (la couleur fixe de chaque gars, lue dans la grille) ; blanc quand rien n'est posé
        getBackgrounds: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => f.fonds[(r + i) + ':' + (c + j)] || '#ffffff')),
        // planning 1.9 : la couleur et le gras d'une plage entière (l'accusé de réception d'une frappe), les traits
        setFontColor: v => { chaque((l, k) => { f.textes[l + ':' + k] = v; }); return p; },
        setFontWeight: v => { f.gras = f.gras || {}; chaque((l, k) => { f.gras[l + ':' + k] = v; }); return p; },
        setBorder: (...a) => { f.bordures.push({ l1: r, c1: c, l2: r + nr - 1, c2: c + nc - 1, a: a }); return p; },
        getA1Notation: () => 'L' + r + 'C' + c + ':L' + (r + nr - 1) + 'C' + (c + nc - 1),
        getFontColors: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, k) => f.textes[(r + i) + ':' + (c + k)] || '#000000')),
        setFontColors: m => { matrice(m, 'setFontColors'); chaque((l, k, i, j) => { f.textes[l + ':' + k] = m[i][j]; }); return p; },
        setFontWeights: m => { matrice(m, 'setFontWeights'); f.gras = f.gras || {}; chaque((l, k, i, j) => { f.gras[l + ':' + k] = m[i][j]; }); return p; },
        setFontSize: n => { chaque((l, k) => { f.tailles[l + ':' + k] = n; }); return p; },
        setFontSizes: m => { matrice(m, 'setFontSizes'); chaque((l, k, i, j) => { f.tailles[l + ':' + k] = m[i][j]; }); return p; },
        protect: () => { const pr = { description: '', editeurs: ['franck@loue.test', 'chef@loue.test'], domaine: true, r, c, nr, nc };
          pr.api = { setDescription: d => { pr.description = d; return pr.api; }, getEditors: () => pr.editeurs.slice(), removeEditors: l => { pr.editeurs = pr.editeurs.filter(e => l.indexOf(e) < 0); return pr.api; },
            canDomainEdit: () => pr.domaine, setDomainEdit: b => { pr.domaine = b; return pr.api; }, setWarningOnly: () => pr.api,
            getDescription: () => pr.description, remove: () => { f.protections = f.protections.filter(x => x !== pr); } };
          f.protections.push(pr); return pr.api; },
        getRow: () => r, getColumn: () => c, getNumRows: () => nr, getNumColumns: () => nc, getSheet: () => f.api,
      }, 'Range');
      return p;
    };
    f.api = tolerant({
      getName: () => f.nom, getSheetId: () => f.id, getParent: () => classeur.api,
      setName: n => { if (classeur.onglets.some(o => o !== f && o.nom === n)) throw new Error('A sheet with the name "' + n + '" already exists.'); f.nom = n; return f.api; },
      getIndex: () => classeur.onglets.indexOf(f) + 1,
      getRange: (r, c, nr, nc) => { if (typeof r !== 'number') throw new Error('faux Google : getRange par adresse « ' + r + ' » non géré'); return plage(r, c, nr, nc); },
      getDataRange: () => {      // désigne une plage : ses mesures ne sont pas comptées dans g.appels
        const pleine = v => v !== '' && v !== undefined && v !== null;
        let nr = 0, nc = 0;
        for (let i = f.lignes.length; i > 0 && !nr; i--) if ((f.lignes[i - 1] || []).some(pleine)) nr = i;
        f.lignes.forEach(l => { for (let j = (l || []).length; j > nc; j--) if (pleine(l[j - 1])) { nc = j; break; } });
        return plage(1, 1, Math.max(1, nr), Math.max(1, nc));
      },
      getLastRow: () => { for (let i = f.lignes.length; i > 0; i--) if ((f.lignes[i - 1] || []).some(v => v !== '' && v !== undefined && v !== null)) return i; return 0; },
      getLastColumn: () => Math.max(0, ...f.lignes.map(l => { for (let j = (l || []).length; j > 0; j--) if (l[j - 1] !== '' && l[j - 1] !== undefined && l[j - 1] !== null) return j; return 0; })),
      getMaxRows: () => Math.max(f.maxLignes, f.lignes.length), getMaxColumns: () => f.maxColonnes,
      insertColumnsAfter: (apres, nb) => { f.maxColonnes += nb; return f.api; },
      deleteColumns: (debut, nb) => { f.ecritures++; f.lignes.forEach(l => { if (l) l.splice(debut - 1, nb); }); f.maxColonnes -= nb; return f.api; },
      insertRowsAfter: (apres, nb) => { f.maxLignes = Math.max(f.maxLignes, f.lignes.length) + nb; return f.api; },
      insertRowsBefore: (avant, nb) => { decaler(avant, nb); return f.api; },
      deleteRows: (debut, nb) => { decaler(debut, -nb); return f.api; },
      deleteRow: l => { f.ecritures++; f.lignes.splice(l - 1, 1); return f.api; },
      clear: () => { f.ecritures++; f.lignes = []; f.fonds = {}; f.textes = {}; f.tailles = {}; f.formules = {}; f.validations = []; f.cases = {}; f.riches = {}; f.notes = {}; f.fusions = []; return f.api; },
      hideColumns: c => { f.cachees.push(c); return f.api; },
      isColumnHiddenByUser: c => f.cachees.indexOf(c) > -1,
      showColumns: c => { f.cachees = f.cachees.filter(x => x !== c); return f.api; },
      // planning 1.11 : comme chez Google, la ligne est ajoutée sous la dernière ligne qui contient quelque chose
      appendRow: l => { let nb = 0; for (let i = f.lignes.length; i > 0 && !nb; i--) if ((f.lignes[i - 1] || []).some(v => v !== '' && v !== undefined && v !== null)) nb = i;
        f.lignes.length = nb; f.lignes.push(l.slice()); f.ecritures++; return f.api; },
      // … et moveColumns(plage, destination) : les colonnes de la plage sont insérées AVANT la colonne « destination », comptée
      // avant le déplacement (hypothèse tirée de la documentation de Google ; le programme la vérifie lui-même avant de s'en servir)
      moveColumns: (spec, dest) => {
        if (g.sansDeplacement) return f.api;      // (pour un test : un Google où le déplacement ne ferait rien)
        const c = spec.getColumn(), nc = spec.getNumColumns(), max = f.maxColonnes;
        if (dest < 1 || dest > max + 1) throw new Error('Those columns are out of bounds.');
        if (dest > c && dest < c + nc) throw new Error('faux Google : destination dans les colonnes déplacées');
        const reste = [], bloc = [];
        for (let k = 1; k <= max; k++) { if (k < c || k >= c + nc) reste.push(k); else bloc.push(k); }
        const devant = reste.filter(k => k < dest).length, ordre = reste.slice(0, devant).concat(bloc, reste.slice(devant)), nouvelle = {};
        ordre.forEach((ancienne, i) => { nouvelle[ancienne] = i + 1; });
        f.lignes = f.lignes.map(l => { const r = []; (l || []).forEach((v, i) => { if (v !== undefined && nouvelle[i + 1]) r[nouvelle[i + 1] - 1] = v; }); return Array.from(r, v => (v === undefined ? '' : v)); });
        Object.keys(f).forEach(k => {
          const m = f[k];
          if (!m || typeof m !== 'object' || Array.isArray(m)) return;
          const cles = Object.keys(m);
          if (!cles.length || !cles.every(x => /^\d+:\d+$/.test(x))) return;
          const neuf = {};
          cles.forEach(x => { const p = x.split(':'); neuf[p[0] + ':' + (nouvelle[Number(p[1])] || p[1])] = m[x]; });
          f[k] = neuf;
        });
        f.cachees = f.cachees.map(k => nouvelle[k] || k);
        const larg = {}; Object.keys(f.largeurs).forEach(k => { larg[nouvelle[k] || k] = f.largeurs[k]; }); f.largeurs = larg;
        f.ecritures++; g.journal.push(['Sheet', 'moveColumns', c, nc, dest]);
        return f.api;
      },
      // … et copyTo(classeur) : une copie de l'onglet (valeurs et mises en forme), nommée « Copie de … », ajoutée à la fin
      copyTo: cible => {
        const o = creerOnglet(classeur, 'Copie de ' + f.nom, f.lignes);
        ['fonds', 'textes', 'tailles', 'formules', 'texteBrut', 'cases', 'notes', 'largeurs'].forEach(k => { o[k] = Object.assign({}, f[k]); });
        o.cachees = f.cachees.slice(); o.maxColonnes = f.maxColonnes;
        classeur.onglets.push(o);
        return o.api;
      },
      // Lot 16 : lignes masquées (jamais supprimées) et mises en forme conditionnelles
      hideRows: (l, nb) => { for (let i = 0; i < (nb || 1); i++) f.masquees[l + i] = true; return f.api; },
      showRows: (l, nb) => { for (let i = 0; i < (nb || 1); i++) delete f.masquees[l + i]; return f.api; },
      getConditionalFormatRules: () => f.regles.slice(), setConditionalFormatRules: r => { f.regles = r.slice(); return f.api; },
      setColumnWidth: (c, l) => { f.largeurs[c] = l; return f.api; },
      setColumnWidths: (c, nb, l) => { for (let i = 0; i < nb; i++) f.largeurs[c + i] = l; return f.api; },
      getRangeList: liste => { const rl = tolerant({ setBorder: (...a) => { f.bordures.push({ liste: liste.slice(), a: a }); return rl; }, clearDataValidations: () => { f.sansListe = liste.slice(); return rl; }, setFontSize: n => { liste.forEach(x => { const m = /^([A-Z]+)(\d+)$/.exec(x); if (!m) throw new Error('RangeList.setFontSize : une case à la fois dans le faux (' + x + ')'); f.tailles[m[2] + ':' + m[1].split('').reduce((s, c) => s * 26 + c.charCodeAt(0) - 64, 0)] = n; }); return rl; } }, 'RangeList'); return rl; },
      getColumnWidth: c => f.largeurs[c] || 100,
      setRowHeight: (l, h) => { f.hauteurs[l] = h; return f.api; },
      setRowHeightsForced: (l, nb, h) => { for (let i = 0; i < nb; i++) f.hauteurs[l + i] = h; return f.api; },
      setRowHeights: (l, nb, h) => { for (let i = 0; i < nb; i++) f.hauteurs[l + i] = h; return f.api; },
      // Planning 1.3 (onglets) : un onglet masqué (jamais supprimé), la couleur de l'onglet, l'onglet actif. Comme chez Google :
      // masquer le seul onglet visible lève une erreur ; un onglet sans couleur rend null.
      hideSheet: () => { if (f.cache) return f.api; if (classeur.onglets.filter(o => !o.cache).length <= 1) throw new Error('You cannot hide all the sheets in a document.'); f.cache = true; f.masquages = (f.masquages || 0) + 1; return f.api; },
      showSheet: () => { f.cache = false; return f.api; },
      isSheetHidden: () => !!f.cache,
      getActiveCell: () => f.api.getRange(f.curseur ? f.curseur[0] : 1, f.curseur ? f.curseur[1] : 1),
      // Lot 20 : la sélection (f.selection = [ligne, colonne, lignes, colonnes] ; sinon la case du curseur), les lignes figées, les protections de plage
      getActiveRange: () => (f.selection ? f.api.getRange(f.selection[0], f.selection[1], f.selection[2], f.selection[3]) : f.api.getActiveCell()),
      getFrozenRows: () => f.figees || 0, setFrozenRows: n => { f.figees = n; return f.api; },
      getProtections: () => f.protections.map(pr => pr.api),
      setTabColor: c => { f.couleur = c || null; f.colorations = (f.colorations || 0) + 1; return f.api; },
      getTabColor: () => f.couleur || null,
      getTabColorObject: () => (f.couleur ? { asRgbColor: () => ({ asHexString: () => String(f.couleur).toLowerCase() }) } : null),
      activate: () => { classeur.actif = f; return f.api; },
    }, 'Sheet');
    return f;
  }

  // ── Un classeur ──
  function creerClasseur(id, nom, onglets) {
    const c = { id: id, nom: nom, onglets: [], ouvertures: 0, enPanne: false, actif: null };
    c.api = tolerant({
      getId: () => c.id, getName: () => c.nom, getUrl: () => 'https://docs.google.com/spreadsheets/d/' + c.id,
      getSheets: () => c.onglets.map(o => o.api),
      getSheetByName: n => { const o = c.onglets.filter(x => x.nom === n)[0]; return o ? o.api : null; },
      insertSheet: (n, index) => {
        if (c.onglets.some(o => o.nom === n)) throw new Error('A sheet with the name "' + n + '" already exists.');
        const o = creerOnglet(c, n, []);
        c.onglets.splice(typeof index === 'number' ? Math.max(0, Math.min(index, c.onglets.length)) : c.onglets.length, 0, o);
        c.actif = o;                                        // comme chez Google : l'onglet créé devient l'onglet ouvert
        return o.api;
      },
      deleteSheet: api => { const i = c.onglets.findIndex(o => o.api === api); if (i < 0) throw new Error('onglet inconnu'); if (c.onglets.length === 1) throw new Error('You can\'t remove all the sheets in a document.'); c.onglets.splice(i, 1); },
      getSpreadsheetTimeZone: () => 'Europe/Paris',
      getActiveSheet: () => (c.actif && c.onglets.indexOf(c.actif) > -1 ? c.actif.api : (c.onglets[0] ? c.onglets[0].api : null)),
      setActiveSheet: api => { c.actif = c.onglets.filter(o => o.api === api)[0] || null; return api; },
      // Planning 1.3 (onglets) : l'onglet actif va à la position donnée (la première est 1), comme chez Google
      moveActiveSheet: pos => { const o = c.actif && c.onglets.indexOf(c.actif) > -1 ? c.actif : c.onglets[0];
        if (!(pos >= 1 && pos <= c.onglets.length)) throw new Error('moveActiveSheet : position ' + pos + ' hors du classeur');
        c.onglets.splice(c.onglets.indexOf(o), 1); c.onglets.splice(pos - 1, 0, o); c.deplacements = (c.deplacements || 0) + 1; },
    }, 'Spreadsheet');
    Object.entries(onglets || {}).forEach(([n, l]) => c.onglets.push(creerOnglet(c, n, l)));
    g.classeurs[id] = c;
    return c;
  }
  Object.entries(options.classeurs || {}).forEach(([id, c]) => creerClasseur(id, c.nom || id, c.onglets));
  g.onglet = (idClasseur, nom) => g.classeurs[idClasseur].onglets.filter(o => o.nom === nom)[0] || null;
  g.noms = idClasseur => g.classeurs[idClasseur].onglets.map(o => o.nom);

  // ── Drive ──
  const fichierApi = f => ({ getId: () => f.id, getName: () => f.nom, setName: n => { f.nom = n; return fichierApi(f); },
    isTrashed: () => f.corbeille, setTrashed: v => { if (g.avantCorbeille) g.avantCorbeille(f); f.corbeille = !!v; return fichierApi(f); },
    getBlob: () => blob(f.contenu, f.nom, f.mime), getAs: mime => blob('PDF officiel de ' + f.nom, f.nom + '.pdf', mime),
    // Lot 16 C3 (la boîte des commandes) : taille, dates, déplacement, réécriture. g.avantDeplacement(f) peut lever une panne.
    getSize: () => Buffer.byteLength(String(f.contenu)), getLastUpdated: () => new Date(f.modifie === undefined ? g.maintenant : f.modifie),
    getDateCreated: () => new Date(f.cree === undefined ? g.maintenant : f.cree),
    moveTo: d => { if (g.avantDeplacement) g.avantDeplacement(f); const id = d.getId(); if (!g.dossiers[id]) throw new Error('Dossier introuvable'); f.dossier = id; return fichierApi(f); },
    setContent: t => { f.contenu = String(t); f.modifie = g.maintenant; return fichierApi(f); } });
  const iterateur = liste => { let i = 0; return { hasNext: () => i < liste.length, next: () => { if (i >= liste.length) throw new Error('Cannot retrieve the next object: iterator has reached the end.'); return fichierApi(liste[i++]); } }; };
  // Dépose un fichier dans un dossier (pour préparer un test) : g.deposer('BOITE', 'nom.json', 'texte', { modifie: instant })
  g.deposer = (idDossier, nom, contenu, plus) => { const f = Object.assign({ id: 'fichier' + (++compteur), nom: nom, contenu: String(contenu), mime: 'application/json', corbeille: false, dossier: idDossier, modifie: g.maintenant, cree: g.maintenant }, plus || {}); g.fichiers[f.id] = f; return f; };
  Object.entries(options.dossiers || {}).forEach(([id, nom]) => { g.dossiers[id] = { id: id, nom: nom, enPanne: false }; });
  g.fichiersDe = idDossier => Object.values(g.fichiers).filter(f => f.dossier === idDossier && !f.corbeille);
  const DriveApp = {
    getFolderById: id => { const d = g.dossiers[id]; if (!d || d.enPanne) throw new Error('Dossier introuvable'); return {
      getId: () => d.id, getName: () => d.nom,
      // createFile(blob), ou createFile(nom, contenu, mime) comme le vrai Drive
      createFile: (b, contenu, mime) => { if (typeof b === 'string') b = blob(contenu, b, mime || 'text/plain'); if (g.avantCreation) g.avantCreation(d, b);
        const f = { id: 'fichier' + (++compteur), nom: b.getName(), contenu: b.getDataAsString(), mime: b.getContentType(), corbeille: false, dossier: d.id, modifie: g.maintenant, cree: g.maintenant }; g.fichiers[f.id] = f; return fichierApi(f); },
      // Les fichiers d'un dossier (ceux de la corbeille compris, comme le vrai Drive : isTrashed() le dit)
      getFiles: () => iterateur(Object.values(g.fichiers).filter(f => f.dossier === d.id)),
      getFilesByName: nom => iterateur(Object.values(g.fichiers).filter(f => f.dossier === d.id && f.nom === nom)) }; },
    getFileById: id => { const f = g.fichiers[id]; if (!f) throw new Error('Fichier introuvable'); return fichierApi(f); },
  };

  // ── L'interface (menu, fenêtres) : les réponses sont préparées par le test dans g.ui.reponses ──
  const Button = { OK: 'OK', CANCEL: 'CANCEL', YES: 'YES', NO: 'NO', CLOSE: 'CLOSE' };
  const ui = { Button: Button, ButtonSet: { OK: 'OK', OK_CANCEL: 'OK_CANCEL', YES_NO: 'YES_NO', YES_NO_CANCEL: 'YES_NO_CANCEL' },
    alert: (titre, texte, boutons) => { const r = g.ui.reponses.length ? g.ui.reponses.shift() : (boutons === 'YES_NO' || boutons === 'YES_NO_CANCEL' ? Button.YES : Button.OK);
      g.ui.alertes.push({ titre: titre, texte: texte === undefined ? '' : String(texte) }); return typeof r === 'string' ? r : Button.OK; },
    prompt: (titre, texte) => { const r = g.ui.reponses.length ? g.ui.reponses.shift() : { bouton: Button.CANCEL, texte: '' };
      g.ui.alertes.push({ titre: titre, texte: String(texte || ''), question: true });
      return { getSelectedButton: () => (r.bouton || Button.OK), getResponseText: () => String(r.texte || '') }; },
    showModalDialog: (sortie, titre) => { if (g.ui.fenetrePanne) throw new Error('fenêtre refusée'); g.ui.fenetres.push({ titre: titre, html: sortie.html, largeur: sortie.largeur, hauteur: sortie.hauteur }); },
    createMenu: nom => { const m = { nom: nom, items: [] }; const api = { addItem: (t, f) => { m.items.push([t, f]); return api; }, addSeparator: () => api, addToUi: () => { g.ui.menus.push(m); } }; return api; } };

  // ── Le reste ──
  const paris = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const formatDate = (d, tz, f) => {
    if (tz !== 'Europe/Paris') throw new Error('faux Google : fuseau « ' + tz + ' » non géré');
    const p = {}; paris.formatToParts(d).forEach(x => { p[x.type] = x.value; });
    return f.replace('yyyy', p.year).replace('MM', p.month).replace('dd', p.day).replace('HH', p.hour).replace('mm', p.minute);
  };
  const validation = () => { const v = { plage: null, invalide: false }; const api = tolerant({ requireValueInRange: p => { v.plage = p; return api; }, requireValueInList: l => { v.liste = l.slice(); return api; }, setAllowInvalid: b => { v.invalide = b; return api; }, build: () => v }, 'DataValidationBuilder'); return api; };
  const richTexte = () => { const v = { texte: '', runs: [] }; const api = { setText: t => { if (typeof t !== 'string') throw new Error('setText attend un texte'); v.texte = t; return api; },
    setTextStyle: (debut, fin, style) => { if (!(debut >= 0 && fin <= v.texte.length && fin > debut)) throw new Error('setTextStyle : positions hors du texte (' + debut + ', ' + fin + ')'); v.runs.push(Object.assign({ debut: debut, fin: fin }, style)); return api; },
    // Planning 1.3 (onglets) : un lien sur tout le texte (« #gid=1234 » : un onglet du même classeur), gardé dans f.liens
    setLinkUrl: (a, b, u) => { v.lien = u === undefined ? a : u; return api; },
    build: () => ({ getText: () => v.texte, runs: v.runs.slice(), lien: v.lien || '', getLinkUrl: () => v.lien || null }) }; return api; };
  const styleTexte = () => { const s = {}; const api = { setFontSize: n => { s.taille = n; return api; }, setBold: b => { s.gras = b; return api; }, setForegroundColor: c => { s.couleur = c; return api; }, build: () => Object.assign({}, s) }; return api; };
  // g.pendantVerrou (planning 1.9) : une fonction, appelée une seule fois, qui joue ce qui se passe pendant qu'une frappe attend son tour
  const verrou = () => ({ tryLock: () => { if (g.pendantVerrou) { const fn = g.pendantVerrou; g.pendantVerrou = null; fn(); } return !g.verrouOccupe; }, releaseLock: () => {}, waitLock: () => {} });
  g.contexte = {
    SpreadsheetApp: {
      // options.autonome (planning 1.21 bis) : un projet Apps Script À PART (le programme de publication), attaché à aucun Sheet. Comme chez
      // Google : pas de classeur actif, pas de propriétés ni de verrou du document (null), pas de fenêtre possible
      getActiveSpreadsheet: () => (options.autonome ? null : g.classeurs[options.actif].api),
      openById: id => { const c = g.classeurs[id]; if (!c || c.enPanne) throw new Error('Document ' + id + ' is missing (perhaps it was deleted, or you don’t have read access?)'); c.ouvertures++; return c.api; },
      create: nom => { const id = 'classeur' + (++compteur); const c = creerClasseur(id, nom, { 'Feuille 1': [] }); g.crees.push(id);
        g.fichiers[id] = { id: id, nom: nom, contenu: '', mime: 'application/vnd.google-apps.spreadsheet', corbeille: false, dossier: '' }; return c.api; },
      flush: () => { g.flush++; }, getUi: () => { if (options.autonome) throw new Error('Cannot call SpreadsheetApp.getUi() from this context.'); return ui; }, newDataValidation: validation, newRichTextValue: richTexte, newTextStyle: styleTexte,
      // Lot 16 : une règle de mise en forme conditionnelle (la formule et les plages sont gardées pour les tests)
      BorderStyle: { SOLID: 'SOLID' }, ProtectionType: { RANGE: 'RANGE', SHEET: 'SHEET' },
      newConditionalFormatRule: () => { const r = { formule: '', plages: [] };
        Object.defineProperty(r, 'getRanges', { value: () => r.plages.map(x => ({ getRow: () => x[0], getColumn: () => x[1], getNumRows: () => x[2], getNumColumns: () => x[3] })), enumerable: false });
        const api = tolerant({ whenFormulaSatisfied: t => { r.formule = t; return api; }, build: () => r }, 'ConditionalFormatRuleBuilder');
        // (planning 1.35) « le texte contient » : la condition se relit comme sur Google ; le style est gardé hors du JSON de la règle
        api.whenTextContains = t => { Object.defineProperty(r, 'style', { value: {}, enumerable: false });
          Object.defineProperty(r, 'getBooleanCondition', { value: () => ({ getCriteriaType: () => 'TEXT_CONTAINS', getCriteriaValues: () => [t] }), enumerable: false });
          api.setFontColor = c => { r.style.couleur = c; return api; }; api.setBold = b => { r.style.gras = b; return api; }; return api; };
        api.setRanges = l => { r.plages = l.map(x => [x.getRow(), x.getColumn(), x.getNumRows(), x.getNumColumns()]); return api; }; return api; },
    },
    DriveApp: DriveApp,
    UrlFetchApp: { fetch: (url, o) => { g.exports.push({ url: url, entetes: (o && o.headers) || {} }); if (g.exportErreur) throw new Error(g.exportErreur);
      return { getResponseCode: () => g.exportCode, getBlob: () => blob('PDF exporté par adresse', 'export.pdf', g.exportCode === 200 ? 'application/pdf' : 'text/html') }; } },
    ScriptApp: { getOAuthToken: () => 'jeton-faux',
      getProjectTriggers: () => g.declencheurs.map(t => ({ getHandlerFunction: () => t.fonction, _t: t })),
      deleteTrigger: d => { g.declencheurs = g.declencheurs.filter(t => t !== d._t); },
      newTrigger: fn => { const t = { fonction: fn, regle: [] }; const b = { timeBased: () => b, everyMinutes: n => { t.regle.push('minutes:' + n); return b; }, atHour: h => { t.regle.push('heure:' + h); return b; },
        everyDays: n => { t.regle.push('jours:' + n); return b; }, create: () => { g.declencheurs.push(t); return t; } }; return b; } },
    MailApp: { sendEmail: m => { if (g.mailPanne) throw new Error(g.mailPanne); g.mails.push(m); }, getRemainingDailyQuota: () => g.quotaMails },
    PropertiesService: { getDocumentProperties: () => { if (options.autonome) return null; if (g.proprietesDocPanne) throw new Error(g.proprietesDocPanne); return { getProperties: () => Object.assign({}, g.proprietesDoc),
        getProperty: k => (k in g.proprietesDoc ? g.proprietesDoc[k] : null), setProperty: (k, v) => { g.proprietesDoc[k] = String(v); }, deleteProperty: k => { delete g.proprietesDoc[k]; } }; },
      getScriptProperties: () => ({ getProperty: k => (k in g.proprietes ? g.proprietes[k] : null), setProperty: (k, v) => { g.proprietes[k] = String(v); }, deleteProperty: k => { delete g.proprietes[k]; } }) },
    HtmlService: { createHtmlOutput: html => { const o = { html: String(html), largeur: 0, hauteur: 0, setWidth: n => { o.largeur = n; return o; }, setHeight: n => { o.hauteur = n; return o; } }; return o; } },
    // (planning 1.24) g.verrouScriptOccupe (vrai ou faux) : le verrou du SCRIPT, à part de celui du document ; absent : les deux n'en font qu'un, comme avant
    LockService: { getScriptLock: () => { const v = verrou(); return 'verrouScriptOccupe' in g ? Object.assign(v, { tryLock: () => { if (g.pendantVerrouScript) { const fn = g.pendantVerrouScript; g.pendantVerrouScript = null; fn(); } return !g.verrouScriptOccupe; } }) : v; }, getDocumentLock: options.autonome ? () => null : verrou },
    Utilities: { formatDate: formatDate, getUuid: () => { g.uuids = (g.uuids || 0) + 1; const h = ('0000000' + (g.uuids * 2654435761 % 4294967296).toString(16)).slice(-8); return h + '-0000-4000-8000-' + ('000000000000' + g.uuids).slice(-12); } },
    Session: { getScriptTimeZone: () => 'Europe/Paris' },
    Logger: { log: () => {} }, console: { log: () => {}, error: (...a) => { g.journal.push(['console', 'error', a.join(' ')]); } },
    Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(g.maintenant); } static now() { return g.maintenant; } },
  };
  return g;
}

// Charge des fichiers du dossier planning/ dans le faux Google ; rend le contexte (ses fonctions sont appelables)
function charger(g, fichiers, dossier) {
  const ctx = vm.createContext(g.contexte);
  (fichiers || []).forEach(f => {
    const chemin = path.isAbsolute(f) ? f : path.join(dossier || path.join(__dirname, '..', 'planning'), f);
    vm.runInContext(fs.readFileSync(chemin, 'utf8'), ctx, { filename: path.basename(chemin) });
  });
  // Les constantes déclarées par « const » ne sont pas des propriétés du contexte : on les lit par leur nom
  ctx.lire = nom => vm.runInContext(nom, ctx);
  return ctx;
}

module.exports = { creerFaux, charger };

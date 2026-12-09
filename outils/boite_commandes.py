# -*- coding: utf-8 -*-
"""Lot 16 C3 — LA BOÎTE DES COMMANDES, côté PC. Ce fichier ne se lance pas seul : outils/appli_pc.py l'appelle à chaque passage.

Le contrat est dans docs/contrat-commandes.md. Un skill écrit, dans le dossier d'un chantier du PC, sous « 04 - COMMANDE
FOURNISSEUR », un petit fichier « CHANTIERPRO - commande <réf>.json » ou « CHANTIERPRO - arc <réf>.json ». Ici :
  1. un fichier n'est lu que s'il n'a pas bougé depuis deux minutes et s'il pèse moins de 100 Ko ;
  2. sa FORME est contrôlée (le PC ne connaît pas le Sheet : il ne juge pas le fond) ;
  3. il est recopié dans la « boîte » du Drive sous le nom « <n° du chantier> - <nom du fichier> » ; un fichier dont le
     contenu a changé est recopié de nouveau ;
  4. rien n'est modifié, déplacé ni supprimé dans le dossier du chantier ;
  5. un fichier trouvé dans un dossier qui n'est pas un chantier suivi par l'appli n'est pas recopié : il est signalé ;
  6. le fichier « retour » écrit par le programme de publication du planning est relu : ce qui a été inscrit, ce qui a été
     refusé. Un retour qui ne vient pas du planning attendu (TEST / PRODUCTION) est refusé, et plus rien n'est envoyé.

La boîte est un dossier de la racine du Drive de l'appli, vu par « Google Drive pour ordinateur » comme un dossier du PC :
aucune clé, aucun mot de passe, aucune connexion à Internet depuis ce programme. TANT QUE CE DOSSIER N'EXISTE PAS, RIEN N'EST
FAIT (la fonction est éteinte). Dans la boîte, ce programme n'écrit que ses propres copies ; il n'y supprime rien.
Aucun chemin, aucun nom de chantier n'est écrit ici.
"""
import datetime
import hashlib
import json
import os
import re
import time
import unicodedata

BOITE_DEFAUT = "_BOITE COMMANDES"                  # à la racine du Drive ; le « _ » dit à l'appli que ce n'est pas un chantier
SOUS_DOSSIER = "04 - COMMANDE FOURNISSEUR"         # dans le dossier du chantier, sur le PC
RETOUR = "CHANTIERPRO - retour commandes.json"     # dans la boîte : écrit par le programme de publication du planning
MEMOIRE = "commandes-memoire.json"                 # dans _prive/ : ce qui a déjà été recopié (pour ne pas le refaire)
PARTIEL = ".partiel"                               # une copie en cours porte ce suffixe, jamais le nom final
OCTETS_MAX = 100 * 1024
REPOS = 120                                        # secondes : un fichier n'est lu que s'il n'a pas bougé depuis deux minutes
VISIBLE = 7                                        # jours : un résultat du « retour » reste sept jours dans « A VOIR »
EN_SOUFFRANCE = 24 * 3600                          # secondes : au-delà, un fichier resté dans la boîte est signalé
PROFONDEUR_MAX = 4                                 # sous-dossiers de « 04 - COMMANDE FOURNISSEUR » parcourus, au plus
ENVIRONNEMENTS = ("TEST", "PRODUCTION")
NOM = re.compile(r"^CHANTIERPRO - (commande|arc) (.+)\.json$", re.IGNORECASE)
NOM_BOITE = re.compile(r"^\d+ - CHANTIERPRO - (commande|arc) .+\.json$", re.IGNORECASE)
REF = re.compile(r"^[A-Za-z0-9][A-Za-z0-9-]{2,39}$")
NUMERO_DOSSIER = re.compile(r"^\s*(\d+)(?=[ \-]|$)")       # comme appli_pc : « 403 - x », « 403-x », « 403 x »
SUIVI = "Suivi des commandes"


def cle(texte):
    """Pour comparer deux noms sans tenir compte du codage des accents ni des majuscules (comme Windows)."""
    return unicodedata.normalize("NFC", str(texte)).casefold()


def trouver(dossier, nom):
    """Le nom réel, dans ce dossier, de l'élément qui s'appelle « nom » (ou None)."""
    voulu = cle(nom)
    try:
        for present in os.listdir(dossier):
            if cle(present) == voulu:
                return present
    except OSError:
        pass
    return None


def texte_de(valeur):
    """Une valeur du fichier, en texte sur une ligne ; vide si ce n'est ni un texte ni un nombre."""
    if isinstance(valeur, bool) or not isinstance(valeur, (str, int)):
        return ""
    return " ".join(str(valeur).split())


def jour_valide(texte):
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", texte):
        return False
    try:
        datetime.date.fromisoformat(texte)
    except ValueError:
        return False
    return True


def semaine_valide(texte):
    trouve = re.fullmatch(r"(\d{4})-[Ss](\d{2})", texte)
    if not trouve:
        return False
    try:
        datetime.date.fromisocalendar(int(trouve.group(1)), int(trouve.group(2)), 1)
    except ValueError:
        return False
    return True


def controler(octets, nom, numero):
    """Le contrôle de FORME d'un fichier du contrat (règle 2). Rend None s'il est bon, sinon le motif du refus.
    octets : le contenu du fichier ; nom : son nom ; numero : le n° du chantier, lu en tête du nom de son dossier."""
    trouve = NOM.match(unicodedata.normalize("NFC", nom))
    if not trouve:
        return "nom de fichier non reconnu"
    sorte, cle_du_nom = trouve.group(1).lower(), trouve.group(2).strip()
    try:
        objet = json.loads(octets.decode("utf-8-sig"))
    except UnicodeDecodeError:
        return "ce n'est pas du texte en UTF-8"
    except ValueError:
        return "fichier illisible (ce n'est pas du JSON)"
    if not isinstance(objet, dict):
        return "fichier illisible (un objet JSON est attendu)"
    if texte_de(objet.get("contrat")) != "1":
        return "« contrat » doit valoir 1"
    if cle(texte_de(objet.get("sorte"))) != sorte:
        return "« sorte » ne va pas avec le nom du fichier (%s)" % sorte
    chantier = texte_de(objet.get("chantier"))
    if chantier != str(numero):
        return "le chantier écrit dans le fichier (« %s ») n'est pas celui du dossier (« %s »)" % (chantier[:12], numero)
    ref = texte_de(objet.get("ref"))
    if sorte == "commande" and not ref:
        return "« ref » manque"
    if ref and not REF.match(ref):
        return "référence mal formée (3 à 40 lettres sans accent, chiffres ou tirets)"
    if ref and cle(ref) != cle(cle_du_nom):
        return "la référence du fichier (« %s ») n'est pas celle de son nom (« %s »)" % (ref, cle_du_nom[:40])

    def jour(nom_cle, obligatoire):
        valeur = texte_de(objet.get(nom_cle))
        if not valeur:
            return "« %s » manque" % nom_cle if obligatoire else None
        return None if jour_valide(valeur) else "« %s » n'est pas une date AAAA-MM-JJ" % nom_cle

    if sorte == "commande":
        for nom_cle in ("famille", "fournisseur", "resume"):
            if not texte_de(objet.get(nom_cle)):
                return "« %s » manque" % nom_cle
        defaut = jour("preparee_le", True) or jour("commandee_le", False)
        if defaut:
            return defaut
        remplace = texte_de(objet.get("remplace"))
        if remplace and not REF.match(remplace):
            return "« remplace » n'est pas une référence"
        if remplace and cle(remplace) == cle(ref):
            return "une commande ne peut pas se remplacer elle-même"
        return None
    defaut = jour("arc_recu_le", True)
    if defaut:
        return defaut
    semaine = texte_de(objet.get("semaine_livraison"))
    if semaine and not semaine_valide(semaine):
        return "« semaine_livraison » n'est pas une semaine AAAA-Sxx"
    return None


def fichiers_de_commande(dossier_chantier, sous_dossier=SOUS_DOSSIER):
    """Les fichiers du contrat d'un dossier de chantier : [(chemin relatif au dossier du chantier, chemin complet)], triés.
    Seul « 04 - COMMANDE FOURNISSEUR » (et ses sous-dossiers) est regardé."""
    reel = trouver(dossier_chantier, sous_dossier)
    if reel is None or not os.path.isdir(os.path.join(dossier_chantier, reel)):
        return []
    base, trouves = os.path.join(dossier_chantier, reel), []
    for racine, dossiers, fichiers in os.walk(base):
        profondeur = 0 if racine == base else os.path.relpath(racine, base).count(os.sep) + 1
        if profondeur >= PROFONDEUR_MAX:
            dossiers[:] = []
        dossiers.sort()
        for nom in sorted(fichiers):
            if NOM.match(unicodedata.normalize("NFC", nom)):
                chemin = os.path.join(racine, nom)
                trouves.append((os.path.relpath(chemin, dossier_chantier), chemin))
    return trouves


def lire_memoire(chemin):
    """{"version": 1, "copies": {"<n°>/<nom du fichier>": {"empreinte", "le", "fichier"}}}. Illisible ou absente : vide
    (au pire, des fichiers sont recopiés une fois de plus : le programme de publication répond « déjà inscrit »)."""
    try:
        with open(chemin, encoding="utf-8") as f:
            lu = json.load(f)
        if isinstance(lu, dict) and isinstance(lu.get("copies"), dict):
            lu["copies"] = {k: v for k, v in lu["copies"].items() if isinstance(v, dict)}
            return lu
    except (OSError, ValueError):
        pass
    return {"version": 1, "copies": {}}


def ecrire_memoire(chemin, memoire):
    temporaire = chemin + ".tmp"
    try:
        with open(temporaire, "w", encoding="utf-8", newline="\n") as f:
            json.dump(memoire, f, ensure_ascii=False, indent=2)
            f.write("\n")
        os.replace(temporaire, chemin)
    finally:
        if os.path.exists(temporaire):
            os.remove(temporaire)        # notre propre fichier temporaire


def deposer(octets, cible):
    """Écrit la copie sous un nom provisoire (« .partiel »), puis lui donne son nom : la boîte ne voit jamais une moitié de
    fichier. Si une copie du même fichier attendait encore dans la boîte, elle est remplacée par la nouvelle."""
    partiel = cible + PARTIEL
    try:
        with open(partiel, "wb") as f:
            f.write(octets)
            f.flush()
            os.fsync(f.fileno())
        for essai in range(6):
            try:
                os.replace(partiel, cible)
                return
            except PermissionError:      # Drive pour ordinateur est peut-être en train de lire le fichier
                if essai == 5:
                    raise
                time.sleep(0.5)
    finally:
        if os.path.exists(partiel):
            os.remove(partiel)           # notre propre copie provisoire


def jour_fr(iso):
    return "%s/%s" % (iso[8:10], iso[5:7]) if re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(iso)) else "?"


def lire_retour(boite, environnement, aujourdhui):
    """Le fichier « retour » de la boîte. Rend (etat, inscrits, refus) :
    etat = "absent" (pas encore de retour), "illisible", "autre" (il vient d'un autre planning : inscrits = le nom de ce
    planning), ou "bon" ; inscrits et refus : des lignes pour « A VOIR », sur les sept derniers jours."""
    chemin = os.path.join(boite, RETOUR)
    if not os.path.isfile(chemin):
        return "absent", [], []
    try:
        with open(chemin, encoding="utf-8-sig") as f:
            retour = json.load(f)
    except (OSError, ValueError):
        return "illisible", [], []
    if not isinstance(retour, dict) or retour.get("planning") not in ENVIRONNEMENTS or not isinstance(retour.get("resultats"), list):
        return "illisible", [], []
    if retour["planning"] != environnement:
        return "autre", retour["planning"], []
    limite = (datetime.date.fromisoformat(aujourdhui) - datetime.timedelta(days=VISIBLE)).isoformat()
    derniers = {}                                   # le dernier résultat de chaque fichier (les résultats sont dans l'ordre du temps)
    for r in retour["resultats"]:
        if isinstance(r, dict) and isinstance(r.get("le"), str) and r["le"] >= limite:
            derniers[(texte_de(r.get("chantier")), cle(texte_de(r.get("fichier"))))] = r
    inscrits, refus = [], []
    for r in sorted(derniers.values(), key=lambda x: (x["le"], texte_de(x.get("chantier")), texte_de(x.get("fichier")))):
        chantier, fichier = texte_de(r.get("chantier")) or "?", texte_de(r.get("fichier"))[:120]
        message = texte_de(r.get("message"))[:600]
        if texte_de(r.get("resultat")) == "refusé":
            refus.append("Chantier n° %s — PAS inscrit au suivi des commandes (le %s) : %s — %s" % (chantier, jour_fr(r["le"]), fichier, message))
        else:
            inscrits.append("%s — chantier n° %s — %s : %s" % (jour_fr(r["le"]), chantier, fichier, message))
    return "bon", inscrits, refus


def passage(chantiers_pc, racine, memoire, suivis, aujourdhui, environnement="PRODUCTION", boite=None, sous_dossier=None,
            ignorer=None, dire=print, horloge=time.time, repos=None):
    """UN passage de la boîte des commandes. N'écrit que dans la boîte (ses copies) et dans sa mémoire.
    chantiers_pc : le dossier qui contient les dossiers de chantier du PC ; racine : la racine du Drive de l'appli sur le PC ;
    memoire : le chemin de _prive/commandes-memoire.json ; suivis : les numéros des chantiers suivis par l'appli ;
    aujourdhui : « AAAA-MM-JJ » ; environnement : « TEST » ou « PRODUCTION » (le planning dont on attend le retour) ;
    ignorer(nom) : vrai pour un dossier que Franck a demandé de laisser de côté.
    Rend {"actif", "copies": [lignes], "attente", "erreurs", "a_voir": [lignes], "inscrits": [lignes] ou None (= ne pas
    toucher à la section de « A VOIR »)}."""
    bilan = {"actif": False, "copies": [], "attente": 0, "erreurs": 0, "a_voir": [], "inscrits": None}
    reel = trouver(racine, boite or BOITE_DEFAUT)
    if reel is None or not os.path.isdir(os.path.join(racine, reel)):
        return bilan                                 # ÉTEINT : la boîte n'existe pas
    bilan["actif"] = True
    boite = os.path.join(racine, reel)
    environnement = str(environnement or "").strip().upper()
    if environnement not in ENVIRONNEMENTS:
        bilan["a_voir"].append("%s — la clé « environnement » de _prive/depot.json doit valoir « TEST » ou « PRODUCTION » : "
                               "rien n'est envoyé ni lu." % SUIVI)
        return bilan
    # Le « retour » d'abord : s'il vient d'un autre planning, cette boîte n'est pas la nôtre → on n'y dépose rien
    etat, inscrits, refus = lire_retour(boite, environnement, aujourdhui)
    if etat == "autre":
        bilan["a_voir"].append("%s — le fichier « retour » de la boîte vient du planning de %s, alors que ce PC est réglé sur %s "
                               "(clé « environnement » de _prive/depot.json) : rien n'est envoyé ni lu. Vérifie que la boîte est la bonne."
                               % (SUIVI, inscrits, environnement))
        bilan["inscrits"] = []
        return bilan
    if etat == "bon":
        bilan["inscrits"] = inscrits
    elif etat == "absent":
        bilan["inscrits"] = []
    present = horloge()
    repos = REPOS if repos is None else repos
    connue, vues = lire_memoire(memoire), set()
    copies, complet, change = connue["copies"], True, False
    suivis = set(str(n) for n in suivis)
    try:
        noms = sorted(os.listdir(chantiers_pc))
    except OSError:
        noms, complet = [], False
    numeros = {}
    for nom in noms:
        trouve = NUMERO_DOSSIER.match(nom)
        if trouve and os.path.isdir(os.path.join(chantiers_pc, nom)):
            numeros.setdefault(trouve.group(1), []).append(nom)
    for nom in noms:
        dossier = os.path.join(chantiers_pc, nom)
        if not os.path.isdir(dossier) or (ignorer is not None and ignorer(nom)):
            continue
        trouves = fichiers_de_commande(dossier, sous_dossier or SOUS_DOSSIER)
        if not trouves:
            continue
        trouve = NUMERO_DOSSIER.match(nom)
        numero = trouve.group(1) if trouve else None
        if numero is None or numero not in suivis or len(numeros.get(numero, [])) != 1:
            bilan["a_voir"].append("Dossier « %s » — %d fichier(s) de commande (« %s »%s), mais ce dossier n'est pas un chantier suivi par "
                                   "l'appli : rien n'est envoyé au suivi des commandes."
                                   % (nom, len(trouves), trouves[0][0], "…" if len(trouves) > 1 else ""))
            continue
        qui = "Chantier n° %s (« %s »)" % (numero, nom)
        premiers = {}                                # dans ce chantier : nom du fichier → (empreinte, chemin relatif) du premier trouvé
        for relatif, chemin in trouves:
            nom_fichier = unicodedata.normalize("NFC", os.path.basename(chemin))
            repere = "%s/%s" % (numero, cle(nom_fichier))
            vues.add(repere)
            try:
                etat_fichier = os.stat(chemin)
                if present - etat_fichier.st_mtime < repos:
                    bilan["attente"] += 1            # encore en cours d'écriture, peut-être : au prochain passage, sans bruit
                    continue
                if etat_fichier.st_size > OCTETS_MAX:
                    bilan["a_voir"].append("%s — fichier de commande refusé : %s (il pèse plus de 100 Ko)" % (qui, relatif))
                    continue
                with open(chemin, "rb") as f:
                    octets = f.read(OCTETS_MAX + 1)
            except OSError as e:
                bilan["erreurs"] += 1
                bilan["a_voir"].append("%s — fichier de commande illisible, à réessayer au prochain passage : %s (%s)" % (qui, relatif, e))
                continue
            motif = controler(octets, nom_fichier, numero)
            if motif:
                bilan["a_voir"].append("%s — fichier de commande refusé : %s (%s)" % (qui, relatif, motif))
                continue
            empreinte = hashlib.sha256(octets).hexdigest()
            if repere in premiers:
                if premiers[repere][0] != empreinte:   # règle 8 : deux fichiers différents de même référence dans un chantier
                    bilan["a_voir"].append("%s — fichier de commande refusé : %s (un autre fichier porte la même référence dans ce "
                                           "chantier : « %s » ; gardes-en un seul)" % (qui, relatif, premiers[repere][1]))
                continue
            premiers[repere] = (empreinte, relatif)
            if copies.get(repere, {}).get("empreinte") == empreinte:
                continue                             # déjà recopié, et pas changé depuis
            try:
                deposer(octets, os.path.join(boite, "%s - %s" % (numero, nom_fichier)))
            except OSError as e:
                bilan["erreurs"] += 1
                bilan["a_voir"].append("%s — fichier de commande pas encore envoyé, à réessayer au prochain passage : %s (%s)" % (qui, relatif, e))
                continue
            copies[repere] = {"empreinte": empreinte, "le": aujourdhui, "fichier": relatif}
            change = True
            bilan["copies"].append("%s — %s" % (qui, relatif))
            dire("ENVOYÉ AU SUIVI DES COMMANDES : %s — %s" % (qui, relatif))
    if complet:
        for repere in [r for r in copies if r not in vues]:      # le fichier n'est plus dans le dossier du chantier : oublié
            del copies[repere]
            change = True
    if change:
        try:
            ecrire_memoire(memoire, connue)
        except OSError as e:
            bilan["erreurs"] += 1
            bilan["a_voir"].append("%s — la mémoire « _prive/%s » n'a pas pu être écrite (%s) : des fichiers seront envoyés une "
                                   "seconde fois, sans dommage." % (SUIVI, MEMOIRE, e))
    # Des fichiers restés dans la boîte depuis plus d'un jour : le programme de publication ne la lit pas
    try:
        vieux = [n for n in os.listdir(boite) if NOM_BOITE.match(unicodedata.normalize("NFC", n))
                 and present - os.stat(os.path.join(boite, n)).st_mtime > EN_SOUFFRANCE]
    except OSError:
        vieux = []
    if vieux:
        bilan["a_voir"].append("%s — %d fichier(s) attendent dans la boîte depuis plus d'un jour : le programme de publication du "
                               "planning ne les a pas lus (boîte pas encore allumée, ou programme arrêté)." % (SUIVI, len(vieux)))
    bilan["a_voir"].extend(refus)
    return bilan

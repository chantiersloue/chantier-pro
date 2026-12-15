# -*- coding: utf-8 -*-
"""DEMANDER UN NUMÉRO DE SÉRIE D'ATELIER DEPUIS LE PC (pour un skill) — contrat : docs/contrat-series.md, chapitre 6

ÉTEINT PAR DÉFAUT. Ce programme ne fait rien tant que le fichier _prive/serie-skill.json n'existe pas, et le serveur
refuse tant que sa propriété SERIES_CLE_SKILL n'existe pas. C'est Franck qui allume les deux (docs/contrat-series.md, chapitre 6).

Ce qu'il fait : il demande au serveur de l'appli de créer UNE série (comme l'écran « Nouvelle série ») et affiche le numéro reçu.
Il n'ouvre ni le Google Sheet ni le Drive, n'envoie aucun mail, n'écrit aucun fichier.

    python outils/serie_skill.py --chantier "901 LES TILLEULS" --type "Huisseries" --semaine 2027-S05 --repere "Bât. A niveaux 1 et 2"
    python outils/serie_skill.py ... --quantites "8x75 + 4x98" --heures 14
    python outils/serie_skill.py ... --essai        (montre ce qui serait demandé, sans rien envoyer)

Il affiche UNE ligne de JSON : {"ok": true, "numero": "B0012", "deja": false, "voisines": [], ...}
ou {"ok": false, "code": "...", "message": "..."}.
Code de sortie : 0 = numéro reçu ; 1 = refus ou panne ; 2 = commande mal écrite ; 3 = éteint (pas de fichier de réglage).

RELANCER NE CRÉE PAS DE DOUBLON : la même demande (même chantier, type, semaine et repère) rend le même numéro ("deja": true).
Le repère est donc OBLIGATOIRE : deux séries différentes du même chantier, du même type et de la même semaine ont deux repères différents.
"voisines" : les autres séries non annulées du même chantier, du même type et de la même semaine (à montrer à Franck : un doublon ?).

Le fichier _prive/serie-skill.json (jamais dans le dépôt, jamais affiché), à côté du dossier « outils » de CE dossier du dépôt :
    { "environnement": "TEST", "cle": "la clé donnée par genererCleSkill" }
« environnement » vaut "TEST" ou "PRODUCTION". L'adresse du serveur est lue dans commun/config.js (le seul endroit où elle est écrite).
"""
import argparse
import hashlib
import http.client
import json
import os
import re
import sys
import urllib.error
import urllib.request

DEPOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REGLAGES = os.path.join(DEPOT, "_prive", "serie-skill.json")
CONFIG = os.path.join(DEPOT, "commun", "config.js")
DELAI_S = 60
SORTIE_ETEINT = 3


def dire(objet, code):
    """Une seule ligne de JSON sur la sortie, puis le code de sortie. La clé n'y est jamais.
    Les accents sont écrits en \\uXXXX : la ligne se lit pareil quel que soit l'encodage de la console de Windows."""
    sys.stdout.write(json.dumps(objet, ensure_ascii=True) + "\n")
    return code


def adresse_du_serveur(environnement, chemin=CONFIG):
    """L'adresse écrite dans commun/config.js pour cet environnement ('' si elle est introuvable ou si le fichier manque)."""
    nom = "URL_TEST" if environnement == "TEST" else "URL_PRODUCTION"
    try:
        with open(chemin, encoding="utf-8") as f:
            trouve = re.search(r"var\s+" + nom + r"\s*=\s*'(https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/exec)'", f.read())
    except OSError:
        return ""
    return trouve.group(1) if trouve else ""


def net(texte):
    return re.sub(r"\s+", " ", str(texte or "")).strip()


def identifiant(environnement, chantier, type_serie, semaine, repere):
    """Le même identifiant pour la même demande : c'est lui qui empêche les doublons (le serveur rend alors le même numéro)."""
    cle = "|".join([environnement, net(chantier).lower(), net(type_serie).lower(), net(semaine).upper(), net(repere).lower()])
    return "sk-" + hashlib.sha256(cle.encode("utf-8")).hexdigest()[:40]


def lire_reglages(chemin=REGLAGES):
    """None si le fichier n'existe pas (éteint) ; ValueError s'il est mal écrit."""
    if not os.path.isfile(chemin):
        return None
    mal_ecrit = "_prive/serie-skill.json : il doit contenir { \"environnement\": \"TEST\" ou \"PRODUCTION\", \"cle\": \"la clé de 48 caractères donnée par genererCleSkill\" }"
    try:
        with open(chemin, encoding="utf-8-sig") as f:      # utf-8-sig : un fichier enregistré par le Bloc-notes de Windows se lit aussi
            r = json.load(f)
    except (OSError, ValueError):
        raise ValueError(mal_ecrit)
    if not isinstance(r, dict):
        raise ValueError(mal_ecrit)
    env = str(r.get("environnement", "")).strip().upper()
    cle = str(r.get("cle", "")).strip()
    if env not in ("TEST", "PRODUCTION") or not re.fullmatch(r"[0-9a-f]{48}", cle):
        raise ValueError(mal_ecrit)
    return {"environnement": env, "cle": cle}


def demander(adresse, corps, delai=DELAI_S):
    """Envoie la demande (comme l'appli : du texte JSON ; la redirection de Google est suivie, sans renvoyer le corps) et rend la réponse."""
    requete = urllib.request.Request(adresse, data=json.dumps(corps).encode("utf-8"), headers={"Content-Type": "text/plain;charset=utf-8"}, method="POST")
    with urllib.request.urlopen(requete, timeout=delai) as reponse:
        return json.loads(reponse.read().decode("utf-8"))


def principal(arguments=None):
    p = argparse.ArgumentParser(description="Demande un numéro de série d'atelier au serveur de l'appli (éteint par défaut).")
    p.add_argument("--chantier", required=True, help="le nom du chantier, exactement comme dans l'appli")
    p.add_argument("--type", required=True, help="le type de série, pris dans la liste de l'écran « Nouvelle série »")
    p.add_argument("--semaine", required=True, help="la semaine souhaitée, AAAA-Sxx")
    p.add_argument("--repere", required=True, help="ce qui distingue cette série des autres du même chantier (bâtiment, niveau…)")
    p.add_argument("--quantites", default="", help="« 8x75 + 4x98 + 2 ch » (facultatif)")
    p.add_argument("--heures", default="", help="heures prévues, seulement si elles sont connues (facultatif)")
    p.add_argument("--essai", action="store_true", help="montre la demande sans rien envoyer")
    p.add_argument("--reglages", default=REGLAGES, help=argparse.SUPPRESS)      # pour les tests : un autre fichier de réglages
    a = p.parse_args(arguments)

    if not re.fullmatch(r"\d{4}-S\d{2}", net(a.semaine).upper()):
        return dire({"ok": False, "code": "DONNEES_INVALIDES", "message": "La semaine s'écrit AAAA-Sxx (exemple : 2027-S05)."}, 1)
    if not net(a.repere):
        return dire({"ok": False, "code": "DONNEES_INVALIDES", "message": "Il faut un repère (bâtiment, niveau…) : c'est lui qui distingue deux séries du même chantier."}, 1)
    try:
        reglages = lire_reglages(a.reglages)
    except ValueError as e:
        return dire({"ok": False, "code": "REGLAGE", "message": str(e)}, 1)
    if reglages is None:
        return dire({"ok": False, "code": "ETEINT", "message": "La demande de numéro par un skill est éteinte (pas de fichier _prive/serie-skill.json). Franck crée la série par l'écran « Nouvelle série »."}, SORTIE_ETEINT)
    env = reglages["environnement"]
    adresse = adresse_du_serveur(env)
    if not adresse:
        return dire({"ok": False, "code": "REGLAGE", "message": "Adresse du serveur introuvable dans commun/config.js."}, 1)
    corps = {"action": "serieSkill", "id": identifiant(env, a.chantier, a.type, a.semaine, a.repere), "chantier": net(a.chantier), "type": net(a.type),
             "semaine": net(a.semaine).upper(), "repere": net(a.repere)[:80], "quantites": net(a.quantites)[:200], "heures": net(a.heures)}
    if a.essai:
        return dire({"ok": True, "essai": True, "environnement": env, "demande": corps}, 0)
    corps["cle"] = reglages["cle"]
    try:
        rep = demander(adresse, corps)
    except (urllib.error.URLError, http.client.HTTPException, TimeoutError, OSError, ValueError) as e:
        return dire({"ok": False, "code": "PANNE", "message": "Le serveur n'a pas répondu (%s). Relance la même commande : elle ne crée pas de doublon." % type(e).__name__}, 1)
    if not isinstance(rep, dict) or not rep.get("ok"):
        rep = rep if isinstance(rep, dict) else {}
        return dire({"ok": False, "code": str(rep.get("code", "REFUS")), "message": str(rep.get("message", "Demande refusée.")), "environnement": env}, 1)
    d = rep.get("data") if isinstance(rep.get("data"), dict) else {}
    voisines = [str(x) for x in d.get("voisines", [])] if isinstance(d.get("voisines"), list) else []
    return dire({"ok": True, "numero": str(d.get("numero", "")), "deja": bool(d.get("deja")), "voisines": voisines, "chantier": str(d.get("chantier", "")),
                 "type": str(d.get("type", "")), "semaine": str(d.get("semaine", "")), "registre": bool(d.get("registre")), "environnement": env}, 0)


if __name__ == "__main__":
    sys.exit(principal())

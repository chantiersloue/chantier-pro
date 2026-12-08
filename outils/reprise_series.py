# -*- coding: utf-8 -*-
"""Lot 16 — REPRISE DE L'HISTORIQUE : préparer le classeur Excel des fabrications pour l'onglet ANCIENNES SÉRIES.

    python outils/reprise_series.py --classeur "<chemin du classeur Excel>" --sortie "<chemin du nouveau fichier .xlsx>"
    python outils/reprise_series.py --classeur "<chemin du classeur Excel>" --verifier

Ce que fait le programme (sur le PC, une seule fois) :
    - il LIT le classeur des fabrications (il ne l'ouvre jamais en écriture, il ne le modifie jamais) ;
    - il écrit un NOUVEAU fichier, avec un seul onglet « ANCIENNES SÉRIES » : une ligne par série, les lignes vides retirées,
      les mêmes numéros qu'avant (aucune renumérotation), le type et le temps gardés ;
    - le classeur n'écrit pas l'année des semaines (« S 50 ») : le programme la retrouve d'après l'ordre des lignes
      (les plus récentes en haut) et l'écrit dans une colonne « Année (estimée) » ;
    - règle décidée par Franck (08/12/2026) : au-delà de 12 mois, LE NOM DE L'OPÉRATEUR N'EST PAS RECOPIÉ.
Ensuite, c'est Franck qui importe ce fichier dans le Sheet du planning (Fichier → Importer → « Insérer de nouvelles feuilles »).

Règles : rien n'est envoyé nulle part ; le fichier de sortie n'est jamais écrit dans le dépôt (il contient de vrais noms),
sauf dans son dossier _prive/ ; un fichier qui existe déjà n'est jamais écrasé.
Codes de sortie : 0 = fait ; 1 = --verifier a trouvé quelque chose à regarder ; 2 = refus (rien n'est écrit).
Aucun chemin, aucun nom de chantier, de salarié ou de fournisseur n'est écrit ici : tout est passé en argument.
"""
import argparse
import datetime
import os
import re
import sys
import unicodedata

# ── Réglages (faciles à modifier) ───────────────────────────────────────────
ONGLET_SORTIE = "ANCIENNES SÉRIES"
MOIS_AVEC_OPERATEUR = 12      # au-delà, le nom de l'opérateur n'est pas recopié
LIGNES_DE_TITRES_MAX = 10     # la ligne des titres est cherchée dans les 10 premières lignes
# Les colonnes reconnues, d'après leur titre (sans accent, en minuscules). L'ordre est celui du fichier de sortie.
COLONNES = [
    ("chantier", "Chantier", ("reference chantier", "chantier")),
    ("type", "Type", ("type fab", "type")),
    ("numero", "N° (ancien)", ("n° fab", "n fab", "no fab", "numero", "n°")),
    ("operateur", "Opérateur", ("operateur", "operateurs")),
    ("temps", "Temps (h)", ("temps",)),
    ("materiaux", "Matériaux", ("materiaux",)),
    ("portes", "Commande portes", ("cde porte", "cde portes", "commande porte")),
    ("vitrage", "Commande vitrage", ("cde vitrage", "commande vitrage")),
]
OBLIGATOIRES = ("chantier", "numero", "operateur")
SEMAINE = re.compile(r"^\s*[sS]\s*(\d{1,2})\s*$")


class Refus(Exception):
    """Une demande que le programme refuse : rien n'est écrit."""


def sans_accent(texte):
    texte = unicodedata.normalize("NFD", str(texte if texte is not None else ""))
    return "".join(c for c in texte if unicodedata.category(c) != "Mn").strip().lower()


def vide(valeur):
    return valeur is None or str(valeur).strip() == ""


def semaine_de(valeur):
    """« S 50 », « s50 » → 50 ; autre chose → None."""
    trouve = SEMAINE.match(str(valeur if valeur is not None else ""))
    if not trouve:
        return None
    numero = int(trouve.group(1))
    return numero if 1 <= numero <= 53 else None


def texte_libre(valeur):
    """Vrai pour une remarque écrite (ni vide, ni nombre, ni semaine) : c'est là qu'un nom pourrait se trouver."""
    if vide(valeur) or isinstance(valeur, (int, float)) or semaine_de(valeur) is not None:
        return False
    return not re.fullmatch(r"[\d\s.,]+", str(valeur))


def lundi(annee, semaine):
    """Le lundi de la semaine ISO ; une semaine 53 qui n'existe pas cette année-là est ramenée à 52."""
    try:
        return datetime.date.fromisocalendar(annee, semaine, 1)
    except ValueError:
        return datetime.date.fromisocalendar(annee, 52, 1)


def trouver_titres(lignes):
    """La ligne des titres et, pour chaque colonne reconnue, sa position. Les colonnes sans titre sont gardées à part."""
    for rang, ligne in enumerate(lignes[:LIGNES_DE_TITRES_MAX]):
        titres = [sans_accent(c).replace("�", "°") for c in ligne]
        positions = {}
        for cle, _, ecritures in COLONNES:
            for k, titre in enumerate(titres):
                if titre in ecritures and k not in positions.values():
                    positions[cle] = k
                    break
        if all(cle in positions for cle in OBLIGATOIRES):
            return rang, positions
    raise Refus("ligne des titres introuvable : il faut au moins les colonnes « reference chantier », « N° fab » et « operateur » "
                "dans les %d premières lignes" % LIGNES_DE_TITRES_MAX)


def colonne_des_semaines(lignes, debut, positions, largeur):
    """La colonne des semaines n'a pas de titre : c'est celle où l'on lit le plus souvent « S 12 »."""
    prises = set(positions.values())
    meilleur, compte = None, 0
    for k in range(largeur):
        if k in prises:
            continue
        n = sum(1 for ligne in lignes[debut:] if k < len(ligne) and semaine_de(ligne[k]) is not None)
        if n > compte:
            meilleur, compte = k, n
    if meilleur is None:
        raise Refus("colonne des semaines introuvable (aucune colonne sans titre ne contient des « S 12 »)")
    return meilleur


def lire(chemin):
    """Les lignes du premier onglet, en LECTURE SEULE (valeurs calculées, pas les formules)."""
    import openpyxl
    if not os.path.isfile(chemin):
        raise Refus("classeur introuvable : " + chemin)
    classeur = openpyxl.load_workbook(chemin, read_only=True, data_only=True)
    try:
        feuille = classeur[classeur.sheetnames[0]]
        return [list(ligne) for ligne in feuille.iter_rows(values_only=True)]
    finally:
        classeur.close()


def preparer(lignes, aujourdhui, annee_du_haut=None):
    """Les lignes à écrire, et le compte rendu. Ne lit ni n'écrit aucun fichier."""
    rang_titres, positions = trouver_titres(lignes)
    debut = rang_titres + 1
    largeur = max((len(ligne) for ligne in lignes), default=0)
    col_semaine = colonne_des_semaines(lignes, debut, positions, largeur)
    connues = set(positions.values()) | {col_semaine}
    # Les autres colonnes (sans titre) qui portent quelque chose : recopiées telles quelles, sous « Autre 1 », « Autre 2 »…
    autres = [k for k in range(largeur) if k not in connues
              and any(k < len(ligne) and not vide(ligne[k]) for ligne in lignes[debut:])]

    limite = aujourdhui - datetime.timedelta(days=round(MOIS_AVEC_OPERATEUR * 365.25 / 12))
    semaine_iso = aujourdhui.isocalendar()[1]
    annee = None
    haut = None
    precedente = None
    sorties, rapport = [], {
        "series": 0, "vides": 0, "sans_semaine": 0, "operateurs_retires": 0, "operateurs_gardes": 0,
        "autres_anciennes": [], "annees": {}, "doubles": [], "changements": 0,
    }
    vus = {}
    for rang, ligne in enumerate(lignes[debut:], start=debut + 1):
        cel = lambda k: ligne[k] if k is not None and k < len(ligne) else None   # noqa: E731
        if all(vide(c) for c in ligne):
            rapport["vides"] += 1
            continue
        semaine = semaine_de(cel(col_semaine))
        if semaine is None:
            # une ancienne partie du classeur écrit parfois la semaine une colonne plus à gauche
            for k in autres:
                semaine = semaine_de(cel(k))
                if semaine is not None:
                    break
        if semaine is not None:
            if annee is None:
                # la première semaine lue, tout en haut : cette année, sauf si elle est loin devant (classeur relu en janvier)
                annee = annee_du_haut if annee_du_haut else (aujourdhui.year - 1 if semaine - semaine_iso > 26 else aujourdhui.year)
                haut = annee
            elif semaine - precedente > 26:
                annee -= 1            # en descendant : de la semaine 1 à la semaine 51 = l'année d'avant
                rapport["changements"] += 1
            elif precedente - semaine > 26 and annee < haut:
                annee += 1            # une ligne mal rangée (une semaine 1 au milieu des 51) : on revient, jamais plus haut que la première ligne
            precedente = semaine
        else:
            rapport["sans_semaine"] += 1
        date = lundi(annee, precedente) if annee is not None and precedente is not None else None
        ancienne = date is not None and date < limite
        operateur = cel(positions.get("operateur"))
        if ancienne and not vide(operateur):
            operateur = None
            rapport["operateurs_retires"] += 1
        elif not vide(operateur):
            rapport["operateurs_gardes"] += 1
        if ancienne and any(texte_libre(cel(k)) for k in autres):
            rapport["autres_anciennes"].append(rang)
        numero = re.sub(r"\s+", " ", str(cel(positions["numero"]) or "")).strip()
        cle = numero.replace(" ", "").upper()
        if cle:
            if cle in vus:
                rapport["doubles"].append(numero)
            vus[cle] = True
        if annee is not None:
            rapport["annees"][annee] = rapport["annees"].get(annee, 0) + 1
        sortie = []
        for cle_col, _, _ in COLONNES:
            valeur = operateur if cle_col == "operateur" else (numero if cle_col == "numero" else cel(positions.get(cle_col)))
            sortie.append(valeur.strip() if isinstance(valeur, str) else valeur)
            if cle_col == "numero":
                sortie.append(("S %02d" % semaine) if semaine is not None else None)
                sortie.append(annee if semaine is not None else None)
        sortie.extend(cel(k) for k in autres)
        sorties.append(sortie)
        rapport["series"] += 1

    titres = []
    for cle_col, titre, _ in COLONNES:
        titres.append(titre)
        if cle_col == "numero":
            titres.extend(["Semaine", "Année (estimée)"])
    titres.extend("Autre %d" % (n + 1) for n in range(len(autres)))
    rapport["limite"] = limite
    return titres, sorties, rapport


def dans_le_depot(chemin):
    """Vrai si « chemin » est dans le dépôt, hors de son dossier _prive/ (le dépôt est public : aucun vrai nom n'y entre)."""
    depot = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    cible = os.path.abspath(chemin)
    try:
        relatif = os.path.relpath(cible, depot)
    except ValueError:      # un autre disque
        return False
    if relatif.startswith(".."):
        return False
    return relatif.replace("\\", "/").split("/")[0] != "_prive"


def ecrire(chemin, titres, sorties):
    import openpyxl
    from openpyxl.styles import Alignment, Font, PatternFill
    if os.path.exists(chemin):
        raise Refus("le fichier de sortie existe déjà (il n'est jamais écrasé) : " + chemin)
    if not chemin.lower().endswith(".xlsx"):
        raise Refus("le fichier de sortie doit se terminer par .xlsx")
    if dans_le_depot(chemin):
        raise Refus("le fichier de sortie contient de vrais noms : il ne s'écrit pas dans le dépôt (choisis un autre dossier, ou _prive/)")
    if not os.path.isdir(os.path.dirname(os.path.abspath(chemin))):
        raise Refus("dossier de sortie introuvable : " + os.path.dirname(os.path.abspath(chemin)))
    classeur = openpyxl.Workbook()
    feuille = classeur.active
    feuille.title = ONGLET_SORTIE
    feuille.append(titres)
    for ligne in sorties:
        feuille.append(ligne)
    normal, gras = Font(name="Arial", size=10), Font(name="Arial", size=10, bold=True)
    for cellule in feuille[1]:
        cellule.font = gras
        cellule.fill = PatternFill("solid", fgColor="DDDDDD")
        cellule.alignment = Alignment(vertical="center", wrap_text=True)
    for ligne in feuille.iter_rows(min_row=2):
        for cellule in ligne:
            cellule.font = normal
    for k, titre in enumerate(titres):
        feuille.column_dimensions[openpyxl.utils.get_column_letter(k + 1)].width = 34 if titre in ("Chantier", "Type") else 16
    feuille.freeze_panes = "A2"
    classeur.save(chemin)


def compte_rendu(rapport, ecrit):
    lignes = [
        "%d série(s) lue(s), %d ligne(s) vide(s) retirée(s)." % (rapport["series"], rapport["vides"]),
        "Opérateur : gardé sur %d ligne(s), NON recopié sur %d ligne(s) (semaines d'avant le %s : plus de %d mois)." % (
            rapport["operateurs_gardes"], rapport["operateurs_retires"], rapport["limite"].strftime("%d/%m/%Y"), MOIS_AVEC_OPERATEUR),
        "Années retrouvées (à vérifier d'un coup d'œil : le classeur commence-t-il bien cette année-là ?) : " + (
            ", ".join("%d : %d" % (a, rapport["annees"][a]) for a in sorted(rapport["annees"], reverse=True)) or "aucune"),
    ]
    if rapport["sans_semaine"]:
        lignes.append("%d ligne(s) sans semaine : elles prennent la date de la ligne du dessus." % rapport["sans_semaine"])
    if rapport["doubles"]:
        lignes.append("%d numéro(s) en double, laissés tels quels : %s" % (len(rapport["doubles"]), ", ".join(rapport["doubles"][:10])))
    if rapport["autres_anciennes"]:
        lignes.append("À RELIRE : %d ligne(s) de plus de %d mois portent une remarque dans une colonne sans titre (lignes %s du classeur) : "
                      "vérifie qu'aucun nom n'y est écrit." % (len(rapport["autres_anciennes"]), MOIS_AVEC_OPERATEUR,
                                                             ", ".join(str(n) for n in rapport["autres_anciennes"][:15])))
    lignes.append(("Fichier écrit : " + ecrit) if ecrit else "Rien n'est écrit (--verifier).")
    return "\n".join(lignes)


def main(arguments=None, aujourdhui=None):
    analyse = argparse.ArgumentParser(description="Lot 16 — préparer l'historique des séries pour l'onglet ANCIENNES SÉRIES.")
    analyse.add_argument("--classeur", required=True, help="le classeur Excel des fabrications (lu seulement)")
    analyse.add_argument("--sortie", help="le nouveau fichier .xlsx à écrire (hors du dépôt)")
    analyse.add_argument("--verifier", action="store_true", help="tout lire et tout compter, sans rien écrire")
    analyse.add_argument("--annee", type=int, help="l'année de la première ligne du classeur, si le programme se trompe")
    choix = analyse.parse_args(arguments)
    try:
        if not choix.verifier and not choix.sortie:
            raise Refus("il faut --sortie (le fichier à écrire) ou --verifier")
        if choix.sortie and os.path.abspath(choix.sortie) == os.path.abspath(choix.classeur):
            raise Refus("le fichier de sortie ne peut pas être le classeur lui-même")
        titres, sorties, rapport = preparer(lire(choix.classeur), aujourdhui or datetime.date.today(), choix.annee)
        if not sorties:
            raise Refus("aucune série trouvée sous la ligne des titres")
        if choix.verifier:
            print(compte_rendu(rapport, None))
            return 1 if (rapport["doubles"] or rapport["autres_anciennes"]) else 0
        ecrire(choix.sortie, titres, sorties)
        print(compte_rendu(rapport, choix.sortie))
        return 0
    except Refus as refus:
        print("REFUS : " + str(refus), file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())

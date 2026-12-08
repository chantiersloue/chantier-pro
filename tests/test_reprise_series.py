# -*- coding: utf-8 -*-
"""Tests de la reprise de l'historique des séries (outils/reprise_series.py).

    python -m unittest tests/test_reprise_series.py        (depuis la racine du dépôt)

Tout se passe dans un dossier temporaire, avec un classeur fabriqué ici (faux chantiers, faux prénoms) :
jamais le vrai classeur de l'atelier.
"""
import contextlib
import datetime
import hashlib
import io
import os
import shutil
import sys
import tempfile
import unittest

DEPOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(DEPOT, "outils"))

import openpyxl                 # noqa: E402
import reprise_series as rs     # noqa: E402

AUJOURDHUI = datetime.date(2026, 12, 8)      # semaine 50 de 2026

# Le classeur d'essai, écrit comme le vrai : un titre, la ligne des titres, une ligne vide, les plus récentes en haut,
# la colonne des semaines sans titre, pas d'année.
LIGNES = [
    ["FABRICATION EN COURS ATELIER", None, None, None, None, None, None, "S 50"],
    ["reference chantier", "type fab", "N° fab", None, None, "operateur", "temps", "materiaux", "cde porte", "cde vitrage"],
    [None] * 10,
    ["CHANTIER ESSAI 1 ", "tablette", "A9924", None, "S50", "Kévin TEST", 7, None, None, None],
    ["CHANTIER ESSAI 2", "huisserie", "A 9923", 0.75, "S 50", "Thomas TEST", 0.75, 120.5, "cde 12", None],
    [None] * 10,
    ["CHANTIER ESSAI 2", "huisserie", "A 9922", None, "S 28", "Thomas TEST", 6, None, None, None],
    ["CHANTIER ESSAI 3", "etageres", "A 9921", None, "s 2", "Kévin TEST", 2, None, None, "vitrage 3"],     # janvier 2026
    ["CHANTIER ESSAI 3", "etageres", "A 9920", None, " S 51", "Marc TEST", 4, None, None, None],           # mal rangée (une S 51 avant une S 1) : douteuse
    ["CHANTIER ESSAI 4", "medium", "A 9919", None, "S 1", "Marc TEST", 1, None, None, None, "à refaire"],  # janvier 2026
    ["CHANTIER ESSAI 4", "medium", "A 9918", None, "S 51", "Marc TEST", 1, None, None, None],              # décembre 2025 : moins de 12 mois
    ["CHANTIER ESSAI 5", "trappes", "A 9917", None, "S 49", "Thomas TEST", 3, None, None, None],           # 01/12/2025 : plus de 12 mois
    ["CHANTIER ESSAI 5", "trappes", "A 9916", None, None, "Thomas TEST", 3, None, None, None],             # sans semaine : comme au-dessus
    ["CHANTIER ESSAI 5", "trappes", "A 9915", None, "S 26", "Kévin TEST", 3, None, None, None],
    ["CHANTIER ESSAI 6", "huisseries", "A 9914", None, "S 3", "Kévin TEST", 5, None, None, None, "vu avec Kévin TEST"],   # 2025, ligne 15
    ["CHANTIER ESSAI 7", "portes", "A9914", None, "S 52", None, 5, None, None, None],                      # 2024, numéro en double
    ["CHANTIER ESSAI 7", "portes", "A 9913", None, "S 30", "Thomas TEST", 5, None, None, None],
    ["CHANTIER ESSAI 8", "portes", "P 2623", "S 16", None, "Thomas TEST", 2, None, None, None],            # ancienne écriture : semaine une colonne à gauche
]


def fabriquer(chemin, lignes=None):
    classeur = openpyxl.Workbook()
    feuille = classeur.active
    feuille.title = "FAB"
    for ligne in (lignes or LIGNES):
        feuille.append(ligne)
    classeur.save(chemin)


def empreinte(chemin):
    with open(chemin, "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()


class Reprise(unittest.TestCase):
    def setUp(self):
        self.dossier = tempfile.mkdtemp(prefix="loue-reprise-")
        self.classeur = os.path.join(self.dossier, "fab.xlsx")
        self.sortie = os.path.join(self.dossier, "anciennes.xlsx")
        fabriquer(self.classeur)

    def tearDown(self):
        shutil.rmtree(self.dossier, ignore_errors=True)

    def lancer(self, *arguments):
        sortie, erreurs = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(sortie), contextlib.redirect_stderr(erreurs):
            code = rs.main(list(arguments), aujourdhui=AUJOURDHUI)
        return code, sortie.getvalue(), erreurs.getvalue()

    def lire_sortie(self):
        classeur = openpyxl.load_workbook(self.sortie)
        self.assertEqual(classeur.sheetnames, ["ANCIENNES SÉRIES"])
        return [list(ligne) for ligne in classeur.active.iter_rows(values_only=True)]

    def test_fichier_ecrit(self):
        avant = empreinte(self.classeur)
        code, texte, _ = self.lancer("--classeur", self.classeur, "--sortie", self.sortie)
        self.assertEqual(code, 0, texte)
        self.assertEqual(empreinte(self.classeur), avant, "le classeur d'origine n'est jamais modifié")
        lignes = self.lire_sortie()
        self.assertEqual(lignes[0], ["Chantier", "Type", "N° (ancien)", "Semaine", "Année (estimée)", "Opérateur", "Temps (h)",
                                     "Matériaux", "Commande portes", "Commande vitrage", "Autre 1", "Autre 2"])
        self.assertEqual(len(lignes), 1 + 14, "une ligne par série, les lignes vides retirées")
        par_numero = {}
        for ligne in lignes[1:]:
            par_numero.setdefault(ligne[2], []).append(ligne)
        # les mêmes numéros, le chantier nettoyé de ses espaces, le type et le temps gardés
        self.assertEqual(par_numero["A9924"][0][:5], ["CHANTIER ESSAI 1", "tablette", "A9924", "S 50", 2026])
        self.assertEqual(par_numero["A 9923"][0][5:9], ["Thomas TEST", 0.75, 120.5, "cde 12"])
        self.assertEqual(par_numero["A 9923"][0][10], 0.75, "la colonne sans titre est recopiée telle quelle")
        # l'année retrouvée d'après l'ordre des lignes, même avec une ligne mal rangée
        annees = {numero: [l[4] for l in ls] for numero, ls in par_numero.items()}
        attendu = {"A9924": 2026, "A 9923": 2026, "A 9922": 2026, "A 9921": 2026, "A 9920": 2025, "A 9919": 2026, "A 9918": 2025,
                   "A 9917": 2025, "A 9915": 2025, "A 9914": 2025, "A9914": 2024, "A 9913": 2024, "P 2623": 2024}
        self.assertEqual({numero: a[0] for numero, a in annees.items() if numero != "A 9916"}, attendu)
        self.assertEqual(par_numero["P 2623"][0][3], "S 16", "la semaine écrite une colonne à gauche est retrouvée")

    def test_operateur_au_dela_de_12_mois(self):
        self.assertEqual(self.lancer("--classeur", self.classeur, "--sortie", self.sortie)[0], 0)
        lignes = {l[2]: l for l in self.lire_sortie()[1:]}
        # moins de 12 mois : le nom reste (semaine 51 de 2025 = 15/12/2025, après le 08/12/2025)
        for numero in ("A9924", "A 9923", "A 9922", "A 9921", "A 9919", "A 9918"):
            self.assertTrue(lignes[numero][5], numero)
        # plus de 12 mois, OU DANS LE DOUTE (A 9920 : mal rangée ; A 9916 : sans semaine) : le nom n'est pas recopié ; le type et le temps restent
        for numero in ("A 9920", "A 9917", "A 9916", "A 9915", "A 9914", "A 9913", "P 2623"):
            self.assertIsNone(lignes[numero][5], numero)
            self.assertTrue(lignes[numero][1], numero)
            self.assertIsNotNone(lignes[numero][6], numero)
        self.assertEqual(lignes["A 9916"][3:5], [None, None], "pas de semaine inventée sur une ligne qui n'en a pas")
        # les remarques des colonnes sans titre : gardées sur une ligne récente, pas recopiées sur une ancienne ; un nombre reste
        self.assertEqual([lignes["A 9919"][11], lignes["A 9914"][11], lignes["A 9923"][10]], ["à refaire", None, 0.75])

    def test_compte_rendu(self):
        code, texte, _ = self.lancer("--classeur", self.classeur, "--verifier")
        self.assertEqual(code, 1, "un numéro en double, une ligne mal rangée, une remarque ancienne : à regarder")
        self.assertFalse(os.path.exists(self.sortie), "--verifier n'écrit rien")
        self.assertIn("14 série(s) lue(s), 2 ligne(s) vide(s) retirée(s)", texte)
        self.assertIn("gardé sur 6 ligne(s), NON recopié sur 7 ligne(s)", texte)
        self.assertIn("avant le 08/12/2025", texte)
        self.assertIn("ligne 4 : S 50 → 2026 ; ligne 5 : S 50 → 2026 ; ligne 7 : S 28 → 2026", texte)
        self.assertIn("2026 : 5, 2025 : 4, 2024 : 3", texte)
        self.assertIn("1 ligne(s) sans semaine : dans le doute", texte)
        self.assertIn("1 ligne(s) dont la semaine ne suit pas l'ordre du classeur (lignes 9)", texte)
        self.assertIn("1 numéro(s) en double, laissés tels quels : A9914", texte)
        self.assertIn("1 ligne(s) portaient une remarque", texte)
        self.assertIn("lignes 15 du classeur", texte)
        self.assertNotIn("TEST", texte, "aucun nom dans le compte rendu")

    def test_annee_forcee_et_classeur_relu_en_janvier(self):
        titres, sorties, _ = rs.preparer(LIGNES, datetime.date(2027, 1, 5))
        self.assertEqual(sorties[0][4], 2026, "en janvier, une première ligne en semaine 50 est de l'année d'avant")
        titres, sorties, _ = rs.preparer(LIGNES, AUJOURDHUI, 2025)
        self.assertEqual([sorties[0][4], sorties[-1][4]], [2025, 2023])

    def test_classeur_qui_commence_l_annee_suivante(self):
        # lu en décembre (semaine 50), le classeur commence par des séries déjà prévues pour janvier : semaine 3 = l'année d'après
        titres = LIGNES[1]
        lignes = [titres, ["CHANTIER ESSAI 1", "portes", "A 1", None, "S 3", "Kévin TEST", 1], ["CHANTIER ESSAI 1", "portes", "A 2", None, "S 2", "Kévin TEST", 1],
                  ["CHANTIER ESSAI 1", "portes", "A 3", None, "S 50", "Kévin TEST", 1], ["CHANTIER ESSAI 1", "portes", "A 4", None, "S 49", "Kévin TEST", 1],
                  ["CHANTIER ESSAI 1", "portes", "A 5", None, "S 48", "Kévin TEST", 1]]
        _, sorties, rapport = rs.preparer(lignes, AUJOURDHUI)
        self.assertEqual([s[4] for s in sorties], [2027, 2027, 2026, 2026, 2026])
        self.assertEqual(rapport["premieres"][0], (2, 3, 2027))
        self.assertTrue(all(s[5] for s in sorties), "toutes à moins de 12 mois : le nom reste")

    def test_changement_d_annee_non_confirme(self):
        titres = LIGNES[1]
        # une seule ligne « S 52 » au milieu de semaines 10 à 6, sans suite : ligne douteuse, l'année des suivantes ne bouge pas
        lignes = [titres] + [["CHANTIER ESSAI 1", "portes", "A %d" % n, None, s, "Kévin TEST", 1] for n, s in enumerate(["S 10", "S 9", "S 52", "S 8", "S 7", "S 6"])]
        _, sorties, rapport = rs.preparer(lignes, datetime.date(2026, 3, 16))
        self.assertEqual([s[4] for s in sorties], [2026, 2026, 2025, 2026, 2026, 2026])
        self.assertEqual([bool(s[5]) for s in sorties], [True, True, False, True, True, True])
        self.assertEqual(rapport["douteuses"], [4])
        # la toute dernière ligne datée saute d'année : rien ne le confirme après elle, donc dans le doute
        lignes = [titres] + [["CHANTIER ESSAI 1", "portes", "A %d" % n, None, s, "Kévin TEST", 1] for n, s in enumerate(["S 10", "S 9", "S 51"])]
        _, sorties, rapport = rs.preparer(lignes, datetime.date(2026, 3, 16))
        self.assertEqual([[s[4], bool(s[5])] for s in sorties], [[2026, True], [2026, True], [2025, False]])

    def test_toute_colonne_operateur_porte_des_noms(self):
        titres = ["reference chantier", "type fab", "N° fab", "Opérateur(s)", "2e operateur", "temps", None]
        lignes = [titres,
                  ["CHANTIER ESSAI 1", "portes", "A 1", "Kévin TEST", "Marc TEST", 1, "S 50"],
                  ["CHANTIER ESSAI 1", "portes", "A 2", "Kévin TEST", "Marc TEST", 1, "S 49"],
                  ["CHANTIER ESSAI 1", "portes", "A 3", "Kévin TEST", "Marc TEST", 1, "S 30"],
                  ["CHANTIER ESSAI 1", "portes", "A 4", "Kévin TEST", "Marc TEST", 1, "S 20"],
                  ["CHANTIER ESSAI 1", "portes", "A 5", "Kévin TEST", "Marc TEST", 1, None]]
        en_tete, sorties, rapport = rs.preparer(lignes, datetime.date(2026, 12, 8), 2025)
        k_op, k_autre = en_tete.index("Opérateur"), en_tete.index("Autre 1")
        self.assertEqual([[s[k_op], s[k_autre]] for s in sorties],
                         [["Kévin TEST", "Marc TEST"], [None, None], [None, None], [None, None], [None, None]],
                         "semaine 50 de 2025 = le 08/12/2025, pile 12 mois : gardé ; avant, et sans semaine : les DEUX colonnes sont vidées")
        self.assertEqual(rapport["remarques_retirees"], [3, 4, 5, 6])

    def test_refus(self):
        base = ("--classeur", self.classeur)
        self.assertEqual(self.lancer(*base)[0], 2, "ni --sortie ni --verifier")
        self.assertEqual(self.lancer(*base, "--sortie", self.classeur)[0], 2, "jamais le classeur lui-même")
        self.assertEqual(self.lancer(*base, "--sortie", os.path.join(self.dossier, "anciennes.xls"))[0], 2)
        self.assertEqual(self.lancer(*base, "--sortie", os.path.join(self.dossier, "absent", "a.xlsx"))[0], 2)
        self.assertEqual(self.lancer("--classeur", os.path.join(self.dossier, "absent.xlsx"), "--verifier")[0], 2)
        # jamais dans le dépôt (il est public), sauf dans _prive/
        code, _, erreurs = self.lancer(*base, "--sortie", os.path.join(DEPOT, "docs", "anciennes-essai.xlsx"))
        self.assertEqual(code, 2)
        self.assertIn("ne s'écrit pas dans le dépôt", erreurs)
        self.assertFalse(os.path.exists(os.path.join(DEPOT, "docs", "anciennes-essai.xlsx")))
        self.assertFalse(rs.dans_le_depot(os.path.join(DEPOT, "_prive", "anciennes.xlsx")))
        self.assertTrue(rs.dans_le_depot(os.path.join(DEPOT, "anciennes.xlsx")))
        # jamais d'écrasement
        self.assertEqual(self.lancer(*base, "--sortie", self.sortie)[0], 0)
        avant = empreinte(self.sortie)
        code, _, erreurs = self.lancer(*base, "--sortie", self.sortie)
        self.assertEqual(code, 2)
        self.assertIn("existe déjà", erreurs)
        self.assertEqual(empreinte(self.sortie), avant)

    def test_classeur_sans_titres(self):
        autre = os.path.join(self.dossier, "autre.xlsx")
        fabriquer(autre, [["un", "deux"], ["trois", "quatre"]])
        code, _, erreurs = self.lancer("--classeur", autre, "--verifier")
        self.assertEqual(code, 2)
        self.assertIn("ligne des titres introuvable", erreurs)

    def test_aucun_nom_reel_dans_le_programme(self):
        with open(os.path.join(DEPOT, "outils", "reprise_series.py"), encoding="utf-8") as f:
            source = f.read()
        self.assertNotRegex(source, r"[A-Za-z]:[\\/]", "aucun chemin de disque dans le programme")
        self.assertNotIn("read_only=False", source)


if __name__ == "__main__":
    unittest.main()

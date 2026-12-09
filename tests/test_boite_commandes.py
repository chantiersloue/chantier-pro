# -*- coding: utf-8 -*-
"""Tests de la boîte des commandes côté PC (outils/boite_commandes.py, appelé par outils/appli_pc.py) — lot 16 C3.

    python -m unittest tests/test_boite_commandes.py        (depuis la racine du dépôt)

Tout se passe dans des dossiers temporaires : de faux dossiers de chantier du PC, un faux Drive, un faux dossier _prive.
Jamais le vrai Drive, jamais les vrais dossiers de chantier, aucun nom réel. Le contrat est dans docs/contrat-commandes.md.
"""
import datetime
import json
import os
import shutil
import sys
import tempfile
import unittest
from unittest import mock

DEPOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(DEPOT, "outils"))

import appli_pc as ap              # noqa: E402
import boite_commandes as bc       # noqa: E402

DRIVE_1 = "CHANTIER ESSAI UN"
PC_1, PC_2 = "901 - OPERATION ESSAI UN - VILLE", "902 - OPERATION ESSAI DEUX"
D04 = "04 - COMMANDE FOURNISSEUR"
NOM_C, NOM_A = "CHANTIERPRO - commande PORTES-B0012-1.json", "CHANTIERPRO - arc PORTES-B0012-1.json"
JEUDI = datetime.datetime(2026, 11, 19, 15, 10, tzinfo=datetime.timezone.utc)      # jeudi 19/11/2026, 16 h 10 à Paris
AUJ = "2026-11-19"


def commande(**plus):
    o = {"contrat": 1, "sorte": "commande", "ref": "PORTES-B0012-1", "chantier": "901", "famille": "Portes", "fournisseur": "FOURNISSEUR A",
         "series": ["B0012"], "resume": "12 portes pré-ferrées, 4 portes EI30", "devis": "", "bon": "901 - bon portes B12.xlsx",
         "preparee_le": "2026-11-18", "commandee_le": "", "remplace": ""}
    o.update(plus)
    return o


def arc(**plus):
    o = {"contrat": 1, "sorte": "arc", "ref": "PORTES-B0012-1", "chantier": "901", "fournisseur": "FOURNISSEUR A", "series": ["B0012"],
         "arc_recu_le": "2026-11-19", "numero_commande": "4500123", "semaine_livraison": "2027-S02",
         "ecarts": "2 portes en 830 au lieu de 930", "arc": "ARC 4500123.pdf"}
    o.update(plus)
    return o


def octets(objet):
    return objet if isinstance(objet, bytes) else json.dumps(objet, ensure_ascii=False, indent=1).encode("utf-8")


def photo(dossier):
    vu = {}
    for ici, sous, fichiers in os.walk(dossier):
        for n in sous:
            vu[os.path.relpath(os.path.join(ici, n), dossier).replace(os.sep, "/")] = "dossier"
        for n in fichiers:
            etat = os.stat(os.path.join(ici, n))
            vu[os.path.relpath(os.path.join(ici, n), dossier).replace(os.sep, "/")] = (etat.st_size, etat.st_mtime_ns)
    return vu


class Monde(unittest.TestCase):
    """Un faux PC : un faux Drive (un chantier suivi, le 901), de faux dossiers de chantier, un faux _prive ; l'environnement TEST."""

    def setUp(self):
        self.temp = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.temp, True)
        self.prive, self.racine, self.pc = (os.path.join(self.temp, n) for n in ("_prive", "drive", "chantiers"))
        self.boite = os.path.join(self.racine, bc.BOITE_DEFAUT)
        repos = mock.patch.object(ap, "REPOS", 0)      # les fichiers des tests viennent d'être créés (un test remet les deux minutes)
        repos.start()
        self.addCleanup(repos.stop)
        os.makedirs(self.prive)
        os.makedirs(os.path.join(self.racine, DRIVE_1))
        with open(os.path.join(self.racine, "dossiers.json"), "w", encoding="utf-8") as f:
            json.dump({"version": 1, "documents": {"cotes": "05 - CHANTIER/PRISE DE COTES"}}, f)
        for nom in (PC_1, PC_2, "0 - DOSSIER TYPE", "DOSSIER SANS NUMERO"):
            os.makedirs(os.path.join(self.pc, nom))
        self.reglages = {"racine": self.racine, "chantiers_pc": self.pc, "environnement": "TEST",
                         "chantiers": {"901": {"chantier": "Chantier Essai Un", "dossier_drive": DRIVE_1}}}
        self.lignes = []

    def allumer(self):
        os.makedirs(os.path.join(self.boite, "traités"))

    def poser(self, nom, objet, chantier=PC_1, sous=D04):
        chemin = os.path.join(self.pc, chantier, sous, nom)
        os.makedirs(os.path.dirname(chemin), exist_ok=True)
        with open(chemin, "wb") as f:
            f.write(octets(objet))
        return chemin

    def passer(self, **plus):
        return ap.passage(self.reglages, self.prive, dire=self.lignes.append, maintenant=plus.pop("maintenant", JEUDI), resume=False, **plus)

    def dans_la_boite(self):
        return sorted(n for n in os.listdir(self.boite) if os.path.isfile(os.path.join(self.boite, n)))

    def a_voir(self):
        return ap.lire_a_voir(self.pc)

    def points(self):
        return ap.points_a_voir(self.pc)[0]

    def inscrits(self):
        return ap.points_a_voir(self.pc, commandes=True)[0]

    def retour(self, resultats, planning="TEST"):
        with open(os.path.join(self.boite, bc.RETOUR), "w", encoding="utf-8") as f:
            json.dump({"contrat": 1, "planning": planning, "ecrit_le": "2026-11-19 16:10", "resultats": resultats}, f, ensure_ascii=False)


class Forme(unittest.TestCase):
    """Le contrôle de forme (règle 2 du contrat), sans aucun fichier."""

    def test_les_deux_fichiers_du_contrat_sont_bons(self):
        self.assertIsNone(bc.controler(octets(commande()), NOM_C, "901"))
        self.assertIsNone(bc.controler(octets(arc()), NOM_A, "901"))
        self.assertIsNone(bc.controler(b"\xef\xbb\xbf" + octets(commande(contrat="1", chantier=901, cle_inconnue=True)), NOM_C, "901"),
                          "la marque de début de fichier, un nombre à la place d'un texte et une clé inconnue sont tolérés")
        self.assertIsNone(bc.controler(octets(arc(ref="", semaine_livraison="", ecarts="")), "CHANTIERPRO - arc 4500123.json", "901"),
                          "un ARC sans référence porte le n° de commande du fournisseur dans son nom")

    def test_chaque_defaut_de_forme_a_son_motif(self):
        def refus(objet, nom=NOM_C, numero="901"):
            return bc.controler(octets(objet), nom, numero) or ""

        self.assertIn("pas du JSON", refus(b"{ pas du json"))
        self.assertIn("UTF-8", refus("résumé".encode("latin-1")))
        self.assertIn("objet JSON", refus(b"[1, 2]"))
        self.assertIn("« contrat »", refus(commande(contrat=2)))
        self.assertIn("« sorte »", refus(commande(sorte="arc")))
        self.assertIn("n'est pas celui du dossier", refus(commande(), numero="902"))
        self.assertIn("n'est pas celle de son nom", refus(commande(ref="PORTES-B0012-2")))
        self.assertIn("mal formée", refus(commande(ref="é!"), nom="CHANTIERPRO - commande é!.json"))
        self.assertIn("« ref » manque", refus(commande(ref="")))
        for nom_cle in ("famille", "fournisseur", "resume", "preparee_le"):
            self.assertIn("« %s » manque" % nom_cle, refus(commande(**{nom_cle: ""})))
        self.assertIn("AAAA-MM-JJ", refus(commande(preparee_le="18/11/2026")))
        self.assertIn("AAAA-MM-JJ", refus(commande(commandee_le="2026-02-31")))
        self.assertIn("« remplace »", refus(commande(remplace="a b")))
        self.assertIn("elle-même", refus(commande(remplace="PORTES-B0012-1")))
        self.assertIn("« arc_recu_le » manque", refus(arc(arc_recu_le=""), nom=NOM_A))
        self.assertIn("AAAA-Sxx", refus(arc(semaine_livraison="2027-S60"), nom=NOM_A))
        self.assertIn("AAAA-Sxx", refus(arc(semaine_livraison="semaine 2"), nom=NOM_A))
        self.assertIn("non reconnu", refus(commande(), nom="commande.json"))


class Boite(Monde):
    def test_eteint_tant_que_la_boite_n_existe_pas(self):
        self.poser(NOM_C, commande())
        avant = photo(self.racine), photo(os.path.join(self.pc, PC_1))
        bilan = self.passer(fiches=False, carnet=False)                              # seule la boîte pourrait écrire
        self.assertEqual((photo(self.racine), photo(os.path.join(self.pc, PC_1))), avant, "rien n'est écrit dans le Drive ni dans le chantier")
        self.assertEqual(bilan["commandes"], 0)
        self.assertFalse(os.path.exists(os.path.join(self.prive, bc.MEMOIRE)), "aucune mémoire n'est créée")
        self.assertNotIn("suivi des commandes", self.a_voir(), "« A VOIR » n'a pas de section pour les commandes")
        self.assertIsNone(self.inscrits())
        self.assertIn("Rien à signaler.", self.a_voir())

    def test_un_fichier_bon_est_recopie_dans_la_boite_sous_le_numero_du_chantier(self):
        self.allumer()
        source = self.poser(NOM_C, commande())
        chantier = photo(os.path.join(self.pc, PC_1))
        bilan = self.passer()
        self.assertEqual(self.dans_la_boite(), ["901 - " + NOM_C])
        with open(os.path.join(self.boite, "901 - " + NOM_C), "rb") as f, open(source, "rb") as g:
            self.assertEqual(f.read(), g.read(), "la copie est identique, octet pour octet")
        self.assertEqual(photo(os.path.join(self.pc, PC_1)), chantier, "rien n'est modifié dans le dossier du chantier")
        self.assertEqual((bilan["commandes"], bilan["rates"], bilan["a_voir"]), (1, 0, []))
        self.assertIn("ENVOYÉ AU SUIVI DES COMMANDES : Chantier n° 901", "\n".join(self.lignes))
        self.assertIn(ap.A_VOIR_COMMANDES, self.a_voir())
        self.assertIn("aucune commande, aucun ARC.", self.a_voir())
        self.assertEqual(self.inscrits(), [])
        self.assertEqual(sorted(os.listdir(self.prive)), [bc.MEMOIRE], "pas de fichier temporaire oublié")

    def test_un_fichier_deja_envoye_ne_repart_pas_sauf_si_son_contenu_change(self):
        self.allumer()
        source = self.poser(NOM_C, commande())
        self.poser(NOM_A, arc(), sous=os.path.join(D04, "PORTES", "ARC"))            # dans un sous-dossier : trouvé aussi
        self.poser(NOM_C.replace("B0012-1", "B0099-1"), commande(ref="PORTES-B0099-1"), sous="03 - PLANS")   # ailleurs : jamais regardé
        self.assertEqual(self.passer()["commandes"], 2)
        self.assertEqual(self.dans_la_boite(), ["901 - " + NOM_A, "901 - " + NOM_C])
        for nom in self.dans_la_boite():                                             # le programme de publication les a rangés
            os.replace(os.path.join(self.boite, nom), os.path.join(self.boite, "traités", nom))
        self.assertEqual(self.passer()["commandes"], 0)
        self.assertEqual(self.dans_la_boite(), [], "pas renvoyé : le contenu n'a pas changé")
        with open(source, "wb") as f:                                                # le skill réécrit le même fichier (une correction)
            f.write(octets(commande(devis="D-778")))
        self.assertEqual(self.passer()["commandes"], 1)
        self.assertEqual(self.dans_la_boite(), ["901 - " + NOM_C])
        self.assertEqual(sorted(os.listdir(os.path.join(self.boite, "traités"))), ["901 - " + NOM_A, "901 - " + NOM_C], "« traités » n'est pas touché")

    def test_un_fichier_qui_vient_de_bouger_attend_deux_minutes(self):
        self.allumer()
        self.poser(NOM_C, commande())
        with mock.patch.object(ap, "REPOS", 120):
            bilan = self.passer()
            self.assertEqual((self.dans_la_boite(), bilan["commandes"], bilan["a_voir"]), ([], 0, []), "pas envoyé, et sans bruit")
            plus_tard = __import__("time").time() + 200
            self.assertEqual(self.passer(horloge=lambda: plus_tard)["commandes"], 1)
        self.assertEqual(self.dans_la_boite(), ["901 - " + NOM_C])

    def test_un_fichier_mal_forme_ou_trop_gros_est_signale_tant_qu_il_n_est_pas_corrige(self):
        self.allumer()
        mauvais = self.poser(NOM_C, commande(chantier="902"))
        self.poser(NOM_A, b"{ pas du json")
        self.poser("CHANTIERPRO - commande GROS-1.json", octets(commande(ref="GROS-1")) + b" " * (101 * 1024))
        for _ in range(2):                                                           # « tant qu'il est là sans être corrigé »
            bilan = self.passer()
            self.assertEqual((self.dans_la_boite(), bilan["commandes"]), ([], 0))
            texte = "\n".join(self.points())
            self.assertIn("Chantier n° 901 (« %s ») — fichier de commande refusé : %s (le chantier écrit dans le fichier (« 902 ») "
                          "n'est pas celui du dossier (« 901 »))" % (PC_1, os.path.join(D04, NOM_C)), texte)
            self.assertIn("pas du JSON", texte)
            self.assertIn("plus de 100 Ko", texte)
            self.assertEqual(len(self.points()), 3)
        with open(mauvais, "wb") as f:
            f.write(octets(commande()))
        self.assertEqual(self.passer()["commandes"], 1)
        self.assertEqual(len(self.points()), 2, "le fichier corrigé n'est plus signalé")

    def test_un_dossier_qui_n_est_pas_un_chantier_suivi_est_signale_un_dossier_ignore_ne_l_est_pas(self):
        self.allumer()
        self.poser(NOM_C, commande(chantier="902"), chantier=PC_2)                   # un chantier que l'appli ne suit pas
        self.poser(NOM_C, commande(), chantier="DOSSIER SANS NUMERO")
        self.poser(NOM_C, commande(chantier="0"), chantier="0 - DOSSIER TYPE")
        self.reglages["ignorer"] = ["0"]
        bilan = self.passer()
        self.assertEqual((self.dans_la_boite(), bilan["commandes"]), ([], 0))
        texte = "\n".join(self.points())
        self.assertIn("Dossier « %s » — 1 fichier(s) de commande" % PC_2, texte)
        self.assertIn("Dossier « DOSSIER SANS NUMERO »", texte)
        self.assertIn("n'est pas un chantier suivi par l'appli", texte)
        self.assertNotIn("DOSSIER TYPE", texte)

    def test_deux_fichiers_de_meme_reference_dans_un_chantier_le_second_est_refuse(self):
        self.allumer()
        self.poser(NOM_C, commande())
        self.poser(NOM_C, commande(resume="une autre commande"), sous=os.path.join(D04, "REFAIT"))
        self.poser(NOM_C, commande(), sous=os.path.join(D04, "COPIE"))               # le même contenu, rangé deux fois : sans bruit
        bilan = self.passer()
        self.assertEqual((self.dans_la_boite(), bilan["commandes"]), (["901 - " + NOM_C], 1))
        with open(os.path.join(self.boite, "901 - " + NOM_C), encoding="utf-8") as f:
            self.assertEqual(json.load(f)["resume"], "12 portes pré-ferrées, 4 portes EI30")
        self.assertEqual(len(self.points()), 1)
        self.assertIn("un autre fichier porte la même référence dans ce chantier", self.points()[0])

    def test_le_retour_du_planning_ce_qui_est_inscrit_et_ce_qui_est_refuse_pendant_sept_jours(self):
        self.allumer()
        self.retour([
            {"fichier": NOM_C, "chantier": "901", "sorte": "commande", "ref": "PORTES-B0012-1", "resultat": "refusé", "message": "ancien refus, corrigé depuis", "le": "2026-11-16"},
            {"fichier": NOM_C, "chantier": "901", "sorte": "commande", "ref": "PORTES-B0012-1", "resultat": "inscrit", "message": "commande ajoutée ligne 7, à l’état « à commander »", "le": "2026-11-17"},
            {"fichier": NOM_A, "chantier": "901", "sorte": "arc", "ref": "PORTES-B0012-1", "resultat": "refusé", "message": "la commande de cet ARC n’a pas été trouvée dans COMMANDES (chantier 901).", "le": "2026-11-18"},
            {"fichier": "CHANTIERPRO - commande VIEUX-1.json", "chantier": "901", "resultat": "inscrit", "message": "trop vieux", "le": "2026-11-09"},
            "n'importe quoi",
        ])
        bilan = self.passer()
        self.assertEqual(self.inscrits(), ["17/11 — chantier n° 901 — %s : commande ajoutée ligne 7, à l’état « à commander »" % NOM_C])
        self.assertEqual(self.points(), ["Chantier n° 901 — PAS inscrit au suivi des commandes (le 18/11) : %s — la commande de cet ARC n’a pas "
                                         "été trouvée dans COMMANDES (chantier 901)." % NOM_A])
        self.assertEqual(bilan["rates"], 0, "un refus du planning n'est pas un défaut du programme")
        # huit jours plus tard : le refus n'est plus répété, la section est vide
        self.passer(maintenant=JEUDI + datetime.timedelta(days=8))
        self.assertEqual((self.points(), self.inscrits()), ([], []))

    def test_un_retour_d_un_autre_planning_est_refuse_et_rien_n_est_envoye(self):
        self.allumer()
        self.poser(NOM_C, commande())
        self.retour([{"fichier": NOM_C, "chantier": "901", "resultat": "inscrit", "message": "x", "le": AUJ}], planning="PRODUCTION")
        bilan = self.passer()
        self.assertEqual((self.dans_la_boite(), bilan["commandes"]), ([bc.RETOUR], 0), "rien n'est déposé dans la boîte d'un autre planning")
        self.assertEqual(self.inscrits(), [])
        self.assertIn("vient du planning de PRODUCTION, alors que ce PC est réglé sur TEST", self.points()[0])
        # sans la clé « environnement », le PC attend la PRODUCTION : le retour de TEST est refusé
        del self.reglages["environnement"]
        self.retour([], planning="TEST")
        self.passer()
        self.assertIn("vient du planning de TEST, alors que ce PC est réglé sur PRODUCTION", self.points()[0])
        self.reglages["environnement"] = "essai"
        self.passer()
        self.assertIn("doit valoir « TEST » ou « PRODUCTION »", self.points()[0])
        self.assertEqual(self.dans_la_boite(), [bc.RETOUR])

    def test_un_retour_illisible_ne_vide_pas_la_section_deja_ecrite(self):
        self.allumer()
        self.retour([{"fichier": NOM_C, "chantier": "901", "resultat": "inscrit", "message": "commande ajoutée ligne 7", "le": AUJ}])
        self.passer()
        self.assertEqual(len(self.inscrits()), 1)
        with open(os.path.join(self.boite, bc.RETOUR), "w", encoding="utf-8") as f:
            f.write("{ à moitié écrit")
        self.passer()
        self.assertEqual(len(self.inscrits()), 1, "la section est gardée telle quelle")
        self.assertEqual(self.points(), [])

    def test_des_fichiers_restes_plus_d_un_jour_dans_la_boite_sont_signales(self):
        self.allumer()
        self.poser(NOM_C, commande())
        self.passer()
        self.assertEqual(self.points(), [])
        demain = __import__("time").time() + 2 * 24 * 3600
        self.passer(horloge=lambda: demain)
        self.assertIn("1 fichier(s) attendent dans la boîte depuis plus d'un jour", "\n".join(self.points()))

    def test_une_panne_de_la_boite_n_arrete_pas_le_passage(self):
        self.allumer()
        self.poser(NOM_C, commande())
        with mock.patch.object(bc, "passage", side_effect=OSError("le Drive ne répond pas")):
            bilan = self.passer()
        self.assertEqual(bilan["rates"], 1)
        self.assertIn("Suivi des commandes — le passage n'a pas pu se faire (OSError : le Drive ne répond pas)", self.points()[0])
        # une copie impossible (la boîte refuse l'écriture) : signalée, réessayée au passage suivant
        with mock.patch.object(bc, "deposer", side_effect=PermissionError("accès refusé")):
            bilan = self.passer()
        self.assertEqual((bilan["rates"], bilan["commandes"], self.dans_la_boite()), (1, 0, []))
        self.assertIn("pas encore envoyé, à réessayer au prochain passage", self.points()[0])
        self.assertEqual(self.passer()["commandes"], 1)
        self.assertEqual(self.points(), [])

    def test_avec_un_seul_chantier_la_boite_n_est_pas_touchee(self):
        self.allumer()
        self.poser(NOM_C, commande())
        bilan = self.passer(seul="901")
        self.assertEqual((self.dans_la_boite(), bilan["commandes"]), ([], 0))

    def test_le_passage_automatique_envoie_les_fichiers_et_garde_la_section_quand_une_ligne_est_ajoutee(self):
        self.allumer()
        self.poser(NOM_C, commande())
        reglages = os.path.join(self.prive, "depot.json")
        with open(reglages, "w", encoding="utf-8") as f:
            json.dump(self.reglages, f, ensure_ascii=False)
        self.assertEqual(ap.passage_auto(reglages, maintenant=JEUDI), 0)
        self.assertEqual(self.dans_la_boite(), ["901 - " + NOM_C])
        self.assertEqual(self.inscrits(), [])
        ap.ajouter_a_voir(self.pc, "essai", JEUDI)                                   # un passage qui n'a pas pu se faire ajoute une ligne
        self.assertEqual(self.inscrits(), [], "la section des commandes est toujours là")
        self.assertEqual(len(self.points()), 1)


if __name__ == "__main__":
    unittest.main()

# -*- coding: utf-8 -*-
"""Aide de tests/lot16-series.test.js : lance outils/serie_skill.py contre un FAUX serveur local (127.0.0.1), qui se comporte
comme Google Apps Script : un POST reçoit une redirection 302, et c'est la seconde adresse, lue en GET, qui rend le JSON.
Rien ne part sur Internet.

    python tests/serie-skill-faux-serveur.py <scénario> <fichier de réglages>
    scénarios : ok (302 puis JSON) | html (une page d'erreur) | coupe (réponse coupée en route) | refus (JSON « ok: false »)

Affiche deux lignes : celle du programme, puis ce que le faux serveur a reçu (jamais la clé elle-même).
"""
import json
import os
import sys
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "outils"))
import serie_skill  # noqa: E402

scenario, reglages = sys.argv[1], sys.argv[2]
with open(reglages, encoding="utf-8-sig") as f:
    CLE = json.load(f)["cle"]
recu = {"posts": 0, "gets": 0, "cle_dans_le_corps_du_post": False, "cle_dans_la_seconde_demande": False, "corps_de_la_seconde_demande": 0, "action": ""}


class Faux(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_POST(self):
        corps = self.rfile.read(int(self.headers.get("Content-Length", "0"))).decode("utf-8")
        recu["posts"] += 1
        recu["cle_dans_le_corps_du_post"] = CLE in corps
        recu["action"] = json.loads(corps).get("action", "")
        if scenario == "html":
            page = b"<html><body>Erreur du service</body></html>"
            self.send_response(200); self.send_header("Content-Type", "text/html"); self.send_header("Content-Length", str(len(page))); self.end_headers(); self.wfile.write(page)
        elif scenario == "coupe":
            self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", "500"); self.end_headers(); self.wfile.write(b'{"ok": tr')
        else:
            self.send_response(302); self.send_header("Location", "/echo?id=1"); self.send_header("Content-Length", "0"); self.end_headers()

    def do_GET(self):
        recu["gets"] += 1
        recu["corps_de_la_seconde_demande"] = int(self.headers.get("Content-Length", "0") or 0)
        recu["cle_dans_la_seconde_demande"] = CLE in self.path or CLE in str(self.headers)
        rep = ({"ok": False, "code": "CHANTIER_INCONNU", "message": "Chantier inconnu."} if scenario == "refus" else
               {"ok": True, "code": "OK", "message": "Série B0042", "data": {"numero": "B0042", "chantier": "CHANTIER TEST 1", "type": "Huisseries", "semaine": "2026-S49",
                                                                               "registre": True, "deja": False, "voisines": ["B0040"]}})
        page = json.dumps(rep).encode("utf-8")
        self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(page))); self.end_headers(); self.wfile.write(page)


serveur = HTTPServer(("127.0.0.1", 0), Faux)
threading.Thread(target=serveur.serve_forever, daemon=True).start()
serie_skill.adresse_du_serveur = lambda environnement, chemin=None: "http://127.0.0.1:%d/exec" % serveur.server_address[1]
code = serie_skill.principal(["--chantier", "CHANTIER TEST 1", "--type", "Huisseries", "--semaine", "2026-S49", "--repere", "Bât. A", "--reglages", reglages])
serveur.shutdown()
recu["code_de_sortie"] = code
sys.stdout.write(json.dumps(recu) + "\n")

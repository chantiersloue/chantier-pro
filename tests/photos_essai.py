# -*- coding: utf-8 -*-
# Fabrique de VRAIES photos JPEG d'essai (640 points, comme celles que la page du relevé envoie), pour tests/reel-lot15.js.
# Usage : python tests/photos_essai.py <dossier de sortie> <nombre>      (demande la bibliothèque Pillow : pip install pillow)
# Les images sont fabriquées par le programme (taches de couleur, grain, un faux écran de télémètre) : aucune vraie photo.
# Leur poids (70 à 80 Ko, beaucoup de grain) est dans le haut de ce que donne un téléphone à cette taille.
import io
import os
import random
import sys

from PIL import Image, ImageDraw


def photo(i):
    haute = i % 3 == 2   # une photo sur trois tenue en hauteur
    w, h = (480, 640) if haute else (640, 480)
    rnd = random.Random(1000 + i)
    petit = Image.new('RGB', (w // 8, h // 8))
    petit.putdata([(rnd.randint(90, 200), rnd.randint(90, 190), rnd.randint(80, 180)) for _ in range((w // 8) * (h // 8))])
    im = petit.resize((w, h), Image.BICUBIC)
    grain = Image.effect_noise((w, h), 40).convert('RGB')
    im = Image.blend(im, grain, 0.5)
    d = ImageDraw.Draw(im)
    d.rectangle([w * 0.2, h * 0.3, w * 0.8, h * 0.7], fill=(40, 60, 45))
    d.text((w * 0.3, h * 0.45), '0.%d m  (photo %d)' % (934 + i % 7, i + 1), fill=(230, 240, 230))
    b = io.BytesIO()
    im.save(b, 'JPEG', quality=70)
    return b.getvalue()


if __name__ == '__main__':
    dossier, n = sys.argv[1], int(sys.argv[2])
    os.makedirs(dossier, exist_ok=True)
    total = 0
    for i in range(n):
        octets = photo(i)
        total += len(octets)
        with open(os.path.join(dossier, 'photo-%03d.jpg' % i), 'wb') as f:
            f.write(octets)
    print('%d photo(s), %d Ko en tout, %d Ko en moyenne' % (n, total // 1024, total // 1024 // max(1, n)))

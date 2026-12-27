#!/usr/bin/env python3
"""Cifras publicas de la web (camisetas y tiendas): UNA sola fuente y UNA sola definicion.

Fuente: scripts/price_index.json, la foto de D1 que hace gen_price_index.py --refresh.
Definicion: camisetas a la venta (page_stats.shirt_filter: sin bufandas, pantalones,
parches...) con precio y divisa conocida, y las tiendas que las venden.
  - /price-index ensena la cifra exacta (360,210 en 313 tiendas).
  - Portada, /why, idiomas y pie ensenan la misma redondeada hacia abajo
    (360,000+ en 300+ tiendas).
El total de productos de D1 (~438.000) NO se usa: incluye lo que no es camiseta.

sync() reescribe las cifras en los textos; lo llama gen_footer.py, que a su vez
va siempre detras de gen_price_index.py en refresh_seo_content.py.
"""
import glob
import json
import os
import re

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(REPO, "scripts", "price_index.json")

# «350,000», «350.000», «350 000» (espacio normal o duro): solo en los ficheros de abajo
SHIRTS_RE = re.compile(r"(?<![\d.,])\d{3}([.,\u00a0\u202f ])000(?![\d.,]\d)")
STORE_WORDS = (r"(?:specialist|stores?|tiendas|lojas|boutiques|negozi|specjalistycznych|sklep|gespecialiseerde|"
               r"winkels|speciaalzaken|Vintage-Fachshops|Fachshops|Fachgesch|Shops)")
STORES_RE = re.compile(r"(?<![\d.,])\d{3}(?=\+? " + STORE_WORDS + ")", re.I)


def figures():
    with open(DATA, encoding="utf-8") as f:
        d = json.load(f)
    shirts, stores = d["rows"]["all"][0], d["stores"]
    if shirts < 100000 or stores < 100:
        raise SystemExit(f"price_index.json: cifras raras ({shirts} camisetas, {stores} tiendas); no se toca nada")
    return {"shirts": shirts // 10000 * 10000, "stores": stores // 100 * 100, "date": d["date"]}


def sync():
    fig = figures()
    k, s = str(fig["shirts"] // 1000), str(fig["stores"])
    # camisetas: solo donde se habla del total del catalogo
    main = [os.path.join(REPO, "index.html"), os.path.join(REPO, "i18n.js"), os.path.join(REPO, "functions", "why.js")]
    main += sorted(glob.glob(os.path.join(REPO, "lang", "??.js")))
    stores = main + sorted(glob.glob(os.path.join(REPO, "lang", "seo-??.js")))
    changed = []
    for p in stores:
        t = orig = open(p, encoding="utf-8", newline="").read()
        if p in main:
            t = SHIRTS_RE.sub(lambda m: k + m.group(1) + "000", t)
        t = STORES_RE.sub(s, t)
        if t != orig:
            open(p, "w", encoding="utf-8", newline="").write(t)
            changed.append(os.path.relpath(p, REPO))
    return changed


if __name__ == "__main__":
    print(figures())
    print("Actualizados:", ", ".join(sync()) or "ninguno")

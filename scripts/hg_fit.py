#!/usr/bin/env python3
"""Holy Grails: mide cuanto ocupa la camiseta dentro de cada foto de _HG_POOL y lo guarda en _HG_FIT
(index.html), para que en el carrusel todas se vean igual de grandes y centradas. No toca _HG_POOL.
Una camiseta sin medida usa la medida por defecto (se ve bien, solo algo menos ajustada).

Uso, despues de anadir camisetas al pool:  python scripts/hg_fit.py   (necesita Pillow)
Cada medida es [alto de la foto, desplazamiento x, desplazamiento y, hasta donde llega la tela a la izquierda y a la
derecha en la zona del texto], en altos de camiseta. Las que ya tienen medida no se tocan.
"""
import io
import json
import os
import re
import time
import urllib.request

from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
MAX_W = 1.2   # ancho maximo de la camiseta, en altos (igual que --hg-w en styles.css)


def load(src):
    if not src.startswith(('http', '//')):
        return Image.open(os.path.join(ROOT, src))
    url = 'https:' + src if src.startswith('//') else src
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    return Image.open(io.BytesIO(urllib.request.urlopen(req, timeout=30).read()))


def fit(im):
    im = im.convert('RGBA')
    im.thumbnail((500, 500))
    flat = Image.new('RGB', im.size, (255, 255, 255))
    flat.paste(im, (0, 0), im)
    w, h = im.size
    # fondo = casi blanco; una fila o columna cuenta si tiene al menos un 1,5 % de camiseta
    px = flat.convert('L').point(lambda v: 1 if v < 232 else 0).load()
    rows = [y for y in range(h) if sum(px[x, y] for x in range(w)) > w * .015]
    cols = [x for x in range(w) if sum(px[x, y] for y in range(h)) > h * .015]
    if not rows or not cols:
        return None
    x0, x1, y0, y1 = cols[0] / h, (cols[-1] + 1) / h, rows[0] / h, (rows[-1] + 1) / h
    if y1 - y0 < .35:
        return None
    k = min(1 / (y1 - y0), MAX_W / (x1 - x0))
    dx, dy = (w / h / 2 - (x0 + x1) / 2) * k, (.5 - (y0 + y1) / 2) * k
    band = [y for y in range(h) if .6 < (y / h - .5) * k + dy + .5 < .9]
    xs = [(x / h - w / h / 2) * k + dx for x in range(w) if sum(px[x, y] for y in band) > 2]
    side = lambda v: round(min(.6, max(.28, v)), 2)
    left, right = (side(-xs[0]), side(xs[-1])) if xs else (.42, .42)
    return [round(k, 2), round(dx, 3), round(dy, 3), left, right]


def main():
    path = os.path.join(ROOT, 'index.html')
    html = open(path, encoding='utf-8', newline='').read()
    pool = json.loads(re.search(r'_HG_POOL\s*=\s*(\{.*?\});', html, re.S).group(1))
    m = re.search(r'(var _HG_FIT = )(\{.*?\})(;)', html)
    old, new = json.loads(m.group(2)), {}
    for items in pool.values():
        for it in items:
            if it['hg_id'] in old:
                new[it['hg_id']] = old[it['hg_id']]
                continue
            try:
                f = fit(load(it['img']))
                time.sleep(.3)
            except Exception as e:
                print('sin foto:', it['hg_id'], str(e)[:60])
                f = old.get(it['hg_id'])
            if f:
                new[it['hg_id']] = f
    out = html[:m.start(2)] + json.dumps(new, separators=(',', ':')) + html[m.end(2):]
    open(path, 'w', encoding='utf-8', newline='').write(out)
    print(len(new), 'camisetas medidas')


if __name__ == '__main__':
    main()

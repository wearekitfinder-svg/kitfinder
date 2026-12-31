#!/usr/bin/env python3
"""Holy Grails 3D: recorta cada camiseta de _HG_POOL y guarda images/hg3d/<hg_id>.webp (recorte en gris) para hg-3d.js.
No toca ni suaviza la foto. Las tiendas que no dejan leer su foto desde otra web llevan copia en images/hg3d/t_<hg_id>.webp.
Las que ya tienen recorte no se repiten. Uso: python scripts/hg_masks.py [carpeta_cache]   (Pillow, numpy, scipy, rembg)"""
import io, json, os, re, sys, urllib.request
import numpy as np
from PIL import Image, ImageOps
from scipy import ndimage as nd
from rembg import new_session, remove

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'images', 'hg3d')
# recorte malo a ojo: se quedan con la foto normal, sin 3D
SIN_3D = ('ss3',)
# fotos con sombra marcada: el recorte sale mejor directo de la foto
DIRECTO = ('2', 'ftf6', 'rs1', '10', 'rs5', 'rs4', 'rs6', 'rs7', 'rs9', 'var1', 'var6', 'ttj1', 'ttj2', 'ttj3', 'ttj4', 'ttj5', 'ttj6', 'fas1')
NO_CORS = ('magliecalciovintage.it', 'footballandvintageamsterdam.com', 'footballlegendskits.com')


def cutout(flat, sess):
    """Recorte: todo lo que no es el blanco del fondo, sin la sombra que traen algunas fotos."""
    f = flat.copy(); f.thumbnail((1000, 1000), Image.LANCZOS)
    a = np.asarray(f)
    w = np.pad(nd.uniform_filter(a.min(2).astype(float), 3) >= 252.5, 1, constant_values=True)
    lab, _ = nd.label(w)
    r = max(a.shape[:2])
    full = nd.binary_opening((lab != lab[0, 0])[1:-1, 1:-1], iterations=3)
    # el modelo ve mejor lo blanco sobre blanco si antes se oscurece la foto
    dark = Image.fromarray(((a / 255.) ** 7 * 255).astype('uint8'))
    ai = nd.binary_fill_holes(np.asarray(remove(dark, session=sess, only_mask=True).convert('L')) > 110) & full
    rest = full & ~ai
    seed = nd.distance_transform_edt(rest) > r * .02          # zona gruesa = camiseta; banda fina = sombra
    lab, n = nd.label(rest)
    big = np.zeros_like(rest)
    for i in np.unique(lab[seed]):
        c = lab == i
        h, w0 = c.shape
        esq = c[:5, :5].any() or c[:5, -5:].any() or c[-5:, :5].any() or c[-5:, -5:].any()
        lados = c[:3].any(0).sum() + c[:, :3].any(1).sum() + c[:, -3:].any(1).sum()
        if i and not esq and lados < r * .04:                 # si toca las esquinas es el fondo del estudio
            big |= c
    m = nd.binary_fill_holes(ai | big)
    lab, n = nd.label(m)
    if n > 1:
        s = nd.sum(m, lab, range(1, n + 1)); m = np.isin(lab, [i + 1 for i in range(n) if s[i] > .03 * s.max()])
    m = nd.gaussian_filter(m.astype(float), r * .0022)
    m = nd.gaussian_filter((m > .72).astype(float), r * .0012)
    return Image.fromarray((m * 255).astype('uint8'))


def cutout_direct(flat, sess):
    f = flat.copy(); f.thumbnail((1000, 1000), Image.LANCZOS)
    m = nd.binary_fill_holes(np.asarray(remove(f, session=sess, only_mask=True).convert('L')) > 130)
    lab, n = nd.label(m); m = lab == 1 + np.argmax(nd.sum(m, lab, range(1, n + 1)))
    m = nd.gaussian_filter((nd.gaussian_filter(m.astype(float), 2) > .6).astype(float), 1.2)
    return Image.fromarray((m * 255).astype('uint8'))


def main():
    cache = sys.argv[1] if len(sys.argv) > 1 else None
    html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    pool = json.loads(re.search(r'_HG_POOL\s*=\s*(\{.*?\});', html, re.S).group(1))
    os.makedirs(OUT, exist_ok=True)
    sess, n = None, 0
    for k, it in enumerate(x for v in pool.values() for x in v):
        dst = os.path.join(OUT, it['hg_id'] + '.webp')
        if it['hg_id'] in SIN_3D or os.path.exists(dst):
            continue
        u = 'https:' + it['img'] if it['img'].startswith('//') else it['img']
        try:
            c = cache and os.path.join(cache, str(k))
            if not u.startswith('http'): im = Image.open(os.path.join(ROOT, u))
            elif c and os.path.exists(c): im = Image.open(c)
            else: im = Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=30).read()))
            im = ImageOps.exif_transpose(im).convert('RGBA')
            flat = Image.new('RGB', im.size, (255, 255, 255)); flat.paste(im, (0, 0), im)
            mc = cache and os.path.join(cache, 'm_%d.png' % k)
            if mc and os.path.exists(mc): mask = Image.open(mc)
            else:
                sess = sess or new_session('isnet-general-use')
                mask = (cutout_direct if it['hg_id'] in DIRECTO else cutout)(flat, sess)
        except Exception as e:
            print('sin recorte', it['hg_id'], str(e)[:70]); continue
        mask.convert('L').save(dst, quality=80, method=6)
        if any(h in u for h in NO_CORS):
            flat.thumbnail((1600, 1600), Image.LANCZOS)
            flat.save(os.path.join(OUT, 't_' + it['hg_id'] + '.webp'), quality=90, method=6)
        n += 1
    print(n, 'recortes nuevos')


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""Holy Grails 3D: de cada foto saca el relieve de la tela (pliegues y arrugas) y el recorte de la camiseta.
Escribe images/hg3d/<hg_id>.webp: mosaico 2x2 en gris [normal x | normal y ; recorte | volumen], que usa el dibujo 3D.
Las fotos de tiendas que no dejan leerlas desde otra web se guardan en images/hg3d/t_<hg_id>.webp.
Uso: python scripts/hg_relief.py [carpeta_con_fotos_ya_bajadas]   (Pillow, numpy, scipy, rembg)"""
import io, json, os, re, sys, urllib.request
import numpy as np
from PIL import Image, ImageOps
from scipy import ndimage as nd
from scipy.fft import dctn, idctn
from rembg import new_session, remove

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'images', 'hg3d')
N = 480
# recorte malo a ojo: se quedan con la foto normal, sin 3D
SIN_3D = ('ss3',)
# fotos con sombra marcada: el recorte sale mejor directo de la foto
DIRECTO = ('2', 'ftf6', 'rs1', '10', 'rs5', 'rs4', 'rs6', 'rs7', 'rs9', 'var1', 'var6', 'ttj1', 'ttj2', 'ttj3', 'ttj4', 'ttj5', 'ttj6', 'fas1')
NO_CORS = ('magliecalciovintage.it', 'footballandvintageamsterdam.com', 'footballlegendskits.com')


def poisson(gx, gy):
    h, w = gx.shape
    div = np.zeros((h, w))
    div[:, :-1] += gx[:, :-1]; div[:, 1:] -= gx[:, :-1]
    div[:-1] += gy[:-1]; div[1:] -= gy[:-1]
    d = dctn(div, norm='ortho')
    den = 2 * np.cos(np.pi * np.arange(w) / w)[None] + 2 * np.cos(np.pi * np.arange(h) / h)[:, None] - 4
    den[0, 0] = 1
    d /= den
    d[0, 0] = 0
    return idctn(d, norm='ortho')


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


def relief(flat, mask):
    a = np.asarray(mask.resize((N, N), Image.LANCZOS)) / 255.
    rgb = np.asarray(flat.resize((N, N), Image.LANCZOS)) / 255.
    m = a > .5
    # sombreado sin estampado: los cambios bruscos de brillo o de color son dibujo, los suaves son pliegues
    L = nd.gaussian_filter(np.log(rgb.mean(2) + .16), 1.5)
    ch = rgb / (rgb.sum(2, keepdims=True) + .3)
    gx = np.zeros_like(L); gy = np.zeros_like(L)
    gx[:, :-1] = np.diff(L, axis=1); gy[:-1] = np.diff(L, axis=0)
    chg = sum(nd.gaussian_gradient_magnitude(ch[..., i], 1.6) for i in range(3))
    keep = np.exp(-(np.hypot(gx, gy) / .034) ** 4) * np.exp(-(chg / .008) ** 2)
    keep = nd.gaussian_filter(nd.minimum_filter(keep, 5), 1.2) * nd.binary_erosion(m, iterations=5)
    S = poisson(gx * keep, gy * keep)
    big = nd.gaussian_filter(m.astype(float), 24) + 1e-3
    S = nd.gaussian_filter(S, 1.7) - nd.gaussian_filter(S * m, 24) / big
    # se quita el grano: solo cuenta el relieve que supera el ruido de alrededor
    fine = S - nd.gaussian_filter(S, 3.2)
    S = S - fine * .6
    S = np.tanh(S / .16) * m
    d = nd.distance_transform_edt(m)
    vol = nd.gaussian_filter((1 - np.exp(-d / (N * .05))) * m, 5)
    hgt = S * 21 + vol * 13
    nx = -nd.gaussian_filter(hgt, 1., order=(0, 1)); ny = -nd.gaussian_filter(hgt, 1., order=(1, 0))
    enc = lambda v: np.clip(127.5 + np.tanh(v / 1.6) * 127, 0, 255)
    vol2 = nd.gaussian_filter(m.astype(float), 14)
    at = np.vstack([np.hstack([enc(nx), enc(ny)]), np.hstack([a * 255, np.clip(vol2 * vol * 255, 0, 255)])])
    return Image.fromarray(at.astype('uint8'))


def main():
    cache = sys.argv[1] if len(sys.argv) > 1 else None
    html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    pool = json.loads(re.search(r'_HG_POOL\s*=\s*(\{.*?\});', html, re.S).group(1))
    os.makedirs(OUT, exist_ok=True)
    sess = new_session('isnet-general-use'); ok = []
    for k, it in enumerate(x for v in pool.values() for x in v):
        u = it['img']; u = 'https:' + u if u.startswith('//') else u
        if it['hg_id'] in SIN_3D: continue
        try:
            c = cache and os.path.join(cache, str(k))
            if not u.startswith('http'): im = Image.open(os.path.join(ROOT, u))
            elif c and os.path.exists(c) and os.path.getsize(c): im = Image.open(c)
            else:
                b = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=30).read()
                if c: open(c, 'wb').write(b)
                im = Image.open(io.BytesIO(b))
            im = ImageOps.exif_transpose(im).convert('RGBA')
            flat = Image.new('RGB', im.size, (255, 255, 255)); flat.paste(im, (0, 0), im)
            mc = cache and os.path.join(cache, 'm_%d.png' % k)
            if mc and os.path.exists(mc): mask = Image.open(mc)
            else:
                mask = (cutout_direct if it['hg_id'] in DIRECTO else cutout)(flat, sess)
                if mc: mask.save(mc)
            at = relief(flat, mask)
        except Exception as e:
            print('sin relieve', it['hg_id'], str(e)[:70]); continue
        at.save(os.path.join(OUT, it['hg_id'] + '.webp'), quality=82, method=6)
        if any(h in u for h in NO_CORS):
            flat.thumbnail((1100, 1100), Image.LANCZOS); flat.save(os.path.join(OUT, 't_' + it['hg_id'] + '.webp'), quality=84, method=6)
        ok.append(it['hg_id'])
    print(len(ok), 'con relieve')


if __name__ == '__main__':
    main()

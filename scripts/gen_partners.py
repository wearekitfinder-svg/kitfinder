#!/usr/bin/env python3
"""Pagina /partners/ (socios de Kit Finder: intercambios de enlaces acordados).

Los socios viven en la lista PARTNERS de abajo: para anadir uno basta con
anadir UNA linea y volver a pasar este script (el pie comun lo pone el mismo script con
scripts/gen_footer.py; gen_sitemap.py ya incluye /partners).

Cada socio:
  slug  -> id corto; la frase se traduce con la clave i18n "partner_<slug>_desc"
           (i18n.js + lang/*.js). Si la clave no existe aun, se ve la frase en
           ingles de aqui, en todos los idiomas: nada se queda a medias.
  name  -> nombre tal cual (no se traduce)
  url   -> su web. Enlace normal, SIN nofollow/sponsored (intercambio acordado)
  desc  -> una frase en ingles
  logo  -> opcional: ruta de una imagen (p. ej. "/images/partners/x.png").
           Sin logo se muestra el nombre como marca.

Mismo aspecto que las paginas legales de la portada (About, Privacy...):
fondo de camisetas, tarjeta blanca, titulo en Bebas Neue y verde de la marca.

Uso, desde la raiz del repo:  python scripts/gen_partners.py
"""
import html
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_footer  # noqa: E402  (pie comun, cabecera de footer.css/js y versiones de i18n/analytics)

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(REPO, "partners", "index.html")
URL = "https://wearekitfinder.com/partners"

PARTNERS = [
    {"slug": "massilia", "name": "Massilia Shirt Club", "url": "https://massiliashirtclub.fr", "desc": "Authentic Olympique de Marseille shirts, from the 2000s to today. New drops every Sunday."},
    {"slug": "thosedays", "name": "Those Days", "url": "https://thosedays.com/?ref=kitfinder", "desc": "Marketplace for pre-loved football shirts from 100+ sellers."},
    {"slug": "kitcomps", "name": "KitComps", "url": "https://kitcomps.com", "desc": "Recorded sold prices for football shirts. Check what a shirt is really worth."},
]

TITLE = "Partners | Kit Finder"
DESC = "Football shirt sites Kit Finder works with and recommends: " + ", ".join(p["name"] for p in PARTNERS) + "."

e = html.escape


def card(p):
    logo = (f'<img class="kf-pt-logo" src="{e(p["logo"])}" alt="{e(p["name"])}" loading="lazy">'
            if p.get("logo") else f'<span class="kf-pt-mark">{e(p["name"])}</span>')
    host = p["url"].split("//", 1)[-1].split("?", 1)[0].rstrip("/")
    return "\n".join([
        '    <article class="kf-pt-card">',
        f'      <a class="kf-pt-head" href="{e(p["url"])}" target="_blank" rel="noopener">{logo}</a>',
        f'      <p class="kf-pt-desc" data-i18n="partner_{e(p["slug"])}_desc">{e(p["desc"])}</p>',
        f'      <a class="kf-pt-link" href="{e(p["url"])}" target="_blank" rel="noopener">'
        f'<span data-i18n="partners_visit">Visit site</span> · {e(host)} →</a>',
        '    </article>',
    ])


def page():
    ld = {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "name": "Partners",
        "url": URL,
        "isPartOf": {"@type": "WebSite", "name": "Kit Finder", "url": "https://wearekitfinder.com"},
        "mentions": [{"@type": "Organization", "name": p["name"], "url": p["url"]} for p in PARTNERS],
    }
    cards = "\n".join(card(p) for p in PARTNERS)
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>{e(TITLE)}</title>
<meta name="description" content="{e(DESC)}"/>
<link rel="canonical" href="{URL}"/>
<meta property="og:title" content="{e(TITLE)}"/>
<meta property="og:description" content="{e(DESC)}"/>
<meta property="og:url" content="{URL}"/>
<meta property="og:image" content="https://wearekitfinder.com/images/og-image.jpg"/>
<meta property="og:type" content="website"/>
<meta name="robots" content="index, follow"/>
<script type="application/ld+json">
{json.dumps(ld, ensure_ascii=False, indent=2)}
</script>
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&family=Bebas+Neue&display=swap" rel="stylesheet"/>
<link rel="icon" href="/images/favicon.png"/>
<style>
  *{{box-sizing:border-box}}
  body{{margin:0;font-family:'Outfit',sans-serif;color:#1e2530;background:#0a0f1e}}
  .kf-pt-page{{min-height:100vh;display:flex;flex-direction:column;align-items:center;padding:2rem 1rem 3rem;background:url(/images/bg-shirts-p3.jpg) center center/cover no-repeat}}
  .kf-pt-home{{display:block;margin:0 0 1.5rem}}
  .kf-pt-home img{{height:64px;display:block;filter:drop-shadow(0 2px 10px rgba(0,0,0,.4))}}
  .kf-pt-cardwrap{{background:rgba(255,255,255,.97);border-radius:16px;padding:2.5rem 2rem;max-width:750px;width:100%;box-shadow:0 8px 40px rgba(0,0,0,.25)}}
  .kf-pt-cardwrap h1{{font-family:"Bebas Neue",sans-serif;font-weight:400;font-size:32px;letter-spacing:1px;margin:0 0 .6rem;text-align:center}}
  .kf-pt-intro{{font-size:14px;line-height:1.7;text-align:center;color:#5a6472;margin:0 0 1.8rem}}
  .kf-pt-list{{display:grid;gap:14px}}
  .kf-pt-card{{border:1.5px solid #e2e6ea;border-radius:12px;padding:18px 20px;background:#fff;transition:border-color .15s}}
  .kf-pt-card:hover{{border-color:#1FAF6D}}
  .kf-pt-head{{display:inline-block;text-decoration:none;margin:0 0 .4rem}}
  .kf-pt-mark{{font-family:"Bebas Neue",sans-serif;font-size:26px;letter-spacing:1px;color:#1FAF6D;line-height:1.1}}
  .kf-pt-logo{{display:block;max-height:44px;max-width:220px}}
  .kf-pt-desc{{font-size:14px;line-height:1.7;margin:0 0 .6rem;color:#1e2530}}
  .kf-pt-link{{font-size:14px;font-weight:600;color:#1FAF6D;text-decoration:none}}
  .kf-pt-link:hover{{text-decoration:underline}}
  @media(max-width:560px){{.kf-pt-cardwrap{{padding:1.8rem 1.1rem}}.kf-pt-home img{{height:52px}}}}
</style>
<script src="/analytics.js?v=3" defer></script>
<script src="/i18n.js?v=20" defer></script>
</head>
<body>
<main class="kf-pt-page">
  <a class="kf-pt-home" href="/"><img src="/images/logo_kitfinder.png" alt="Kit Finder — Football Shirt Search Engine"/></a>
  <div class="kf-pt-cardwrap">
    <h1 data-i18n="partners_title">Partners</h1>
    <p class="kf-pt-intro" data-i18n="partners_intro">Football shirt sites we work with and recommend.</p>
    <div class="kf-pt-list">
{cards}
    </div>
  </div>
</main>
</body>
</html>
"""


def main():
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write(page())
    gen_footer.process(OUT, home=False)  # el pie comun, igual que en el resto de paginas
    print(f"partners/index.html: {len(PARTNERS)} socios.")


if __name__ == "__main__":
    main()

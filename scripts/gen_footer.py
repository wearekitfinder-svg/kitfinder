#!/usr/bin/env python3
"""Pie de pagina comun en todas las paginas publicas de la web.

Pie "gigante" (2026-12-27): titular + cifras + alta en La Grada, columnas Explore /
Company / Social, el logo de la lupa a todo el ancho (images/logo-kf.svg, cada letra
suelta: se separan al pasar el raton) y linea legal. Va en:
  index.html (sus 2 pies: portada y resultados), blog/, teams/, clubs/,
  national/, leagues/, shirt-checker/, partners/, price-index/ y whats-my-shirt-worth/.
  (los dos ultimos tambien lo piden desde su propio generador).
Las cifras salen de site_figures.py (foto de D1), nunca a mano.
Estilos en /footer.css y newsletter en /footer.js (misma lista que La Grada);
«Cookie settings» llama a window.kfCookieSettings de /analytics.js.

Idempotente: el pie va entre <!-- kf-footer:start --> y <!-- kf-footer:end -->
y se reescribe entero en cada ejecucion. Tambien pone /footer.css y /footer.js
en el <head> y fija la version de /analytics.js y /i18n.js.

Si se regeneran las paginas de /teams con gen_teams.py (kitfinder-automation),
hay que volver a pasar este script. Lo llama refresh_seo_content.py.

Uso, desde la raiz del repo:  python scripts/gen_footer.py
"""
import datetime
import glob
import os
import re

import site_figures

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOOTER_CSS_V = "9"
FOOTER_JS_V = "2"
ANALYTICS_V = "3"
I18N_V = "22"
DIRS = ["blog", "teams", "clubs", "national", "leagues", "shirt-checker", "partners", "price-index", "whats-my-shirt-worth"]

SOCIAL = [("Instagram", "https://www.instagram.com/wearekitfinder/"),
          ("TikTok", "https://www.tiktok.com/@wearekitfinder"),
          ("YouTube", "https://www.youtube.com/@KitFinder")]

# Logo: cada letra es una pieza de images/logo-kf.svg (800x425). id, centro x (el centro y es 150)
# y hacia donde se va: x, y en unidades del dibujo y giro en grados. No se salen de la barra negra.
LOGO = "/images/logo-kf.svg?v=1"
LETTERS = [("K", 289, -9, -5, -7), ("I", 335, 2, 7, 5), ("T", 378, 7, -7, -5), ("F", 456, -8, 6, 5),
           ("I2", 496, -1, -8, -3), ("N", 546, 1, 7, 4), ("D", 615, 4, -6, -6), ("E", 677, 6, 7, 6), ("R", 738, 6, -5, 6)]


def link(href, key, text, info=None):
    """En la portada About/Privacy/Terms/Affiliate/Contact se abren como hoy
    (showInfo, dentro de la misma pagina); en el resto, su URL."""
    onclick = f' onclick="showInfo(\'{info}\',event)"' if info else ""
    return f'<li><a href="{href}"{onclick} data-i18n="{key}">{text}</a></li>'

def explore_html():
    # Pie como la captura original de Miguel: EXPLORE solo con sus 4 enlaces.
    # Los directorios con conteos viven dentro de /clubs, /national,
    # /leagues y /teams, no en el pie (correccion 2026-12-20).
    return (
        '    <div>'
        '<h3 data-i18n="footer_explore">Explore</h3>'
        '<ul>'
        + link("/clubs", "footer_clubs", "Clubs")
        + link("/national", "footer_national", "National teams")
        + link("/leagues", "footer_leagues", "Leagues")
        + link("/teams", "footer_teams", "Teams")
        + '</ul></div>'
    )


def word_html():
    out = "".join(f'<use href="{LOGO}#l-{i}" style="transform-origin:{cx}px 150px;--x:{x}px;--y:{y}px;--r:{r}deg"/>'
                  for i, cx, x, y, r in LETTERS)
    return (f'<div class="kf-foot-word" aria-hidden="true"><svg class="kf-foot-w" viewBox="0 0 800 425">'
            f'<use class="b" href="{LOGO}#base"/>{out}</svg></div>')


def footer_html(home):
    info = (lambda name: name) if home else (lambda name: None)
    legal = lambda href, key, text, name: link(href, key, text, info(name))[4:-5]   # sin <li>
    privacy_onclick = ' onclick="showInfo(\'privacy\',event)"' if home else ""
    fig = site_figures.figures()
    social = "".join(f'<li><a href="{u}" target="_blank" rel="noopener noreferrer">{n}</a></li>' for n, u in SOCIAL)
    return "\n".join([
        '<!-- kf-footer:start -->',
        '<footer class="kf-foot">',
        '  <div class="kf-foot-in">',
        '    <div class="kf-foot-lead">',
        '      <p class="kf-foot-h"><span data-i18n="footer_big">Your next grail is one search</span> '
        '<em data-i18n="footer_big_em">away.</em></p>',
        f'      <p class="kf-foot-sub"><span data-i18n="footer_sub" data-i18n-vars="shirts={fig["shirts"]};stores={fig["stores"]}">'
        f'{fig["shirts"]:,}+ football shirts from {fig["stores"]}+ stores. Get the best stories in La Grada, our newsletter.</span> '
        '<a href="/blog" data-i18n="footer_read">Read La Grada</a></p>',
        '      <div class="kf-foot-nl">',
        '        <form novalidate><input type="email" name="email" autocomplete="email" placeholder="Your email" aria-label="Your email" '
        'data-i18n-attr="placeholder:footer_nl_ph;aria-label:footer_nl_ph"><button type="submit" data-i18n="footer_join">Join La Grada</button></form>',
        '        <p class="kf-foot-msg" role="status" hidden></p>',
        f'        <p><span data-i18n="footer_nl_accept">By subscribing you accept our</span> <a href="/privacy"{privacy_onclick} '
        'data-i18n="footer_nl_privacy">Privacy policy</a>.</p>',
        '      </div>',
        '    </div>',
        explore_html(),
        '    <div>',
        '      <h3 data-i18n="footer_company">Company</h3>',
        '      <ul>' + link("/about", "footer_about", "About", info("about")) + link("/why", "menu_why_kf", "Why Kit Finder?")
        + link("/price-index", "footer_price_index", "Price Index") + link("/partners", "footer_partners", "Partners")
        + link("/contact", "footer_contact", "Contact", info("contact")) + '</ul>',
        '    </div>',
        '    <div class="kf-foot-soc">',
        '      <h3 data-i18n="footer_social">Social</h3>',
        f'      <ul>{social}</ul>',
        '    </div>',
        '  </div>',
        '  <div class="kf-foot-end">',
        '  ' + word_html(),
        '  <div class="kf-foot-bar">',
        f'    <p class="kf-foot-legal"><span>© <span class="kf-foot-year">{datetime.date.today().year}</span> Kit Finder</span>'
        + legal("/privacy", "footer_privacy_short", "Privacy", "privacy")
        + legal("/terms", "footer_terms_short", "Terms", "terms")
        + legal("/affiliate", "footer_affiliate", "Affiliate disclosure", "affiliate")
        + '<button type="button" class="kf-foot-linkbtn" onclick="window.kfCookieSettings&&kfCookieSettings(event)" '
        'data-i18n="footer_cookie_settings">Cookie settings</button></p>',
        '    <p class="kf-foot-small"><span data-i18n="footer_aff_notice">Kit Finder may earn a commission if you buy '
        'through our links. This doesn’t change the price you pay.</span> '
        '<span data-i18n="footer_marks">All trademarks belong to their respective owners.</span></p>',
        '  </div>',
        '  </div>',
        '</footer>',
        '<!-- kf-footer:end -->',
    ])


HEAD = (f'<link rel="stylesheet" href="/footer.css?v={FOOTER_CSS_V}" id="kf-footer-css">\n'
        f'<script src="/footer.js?v={FOOTER_JS_V}" defer id="kf-footer-js"></script>')
MARK = re.compile(r"<!-- kf-footer:start -->.*?<!-- kf-footer:end -->", re.S)


def process(path, home):
    t = open(path, encoding="utf-8", newline="").read()
    nl = "\r\n" if "\r\n" in t else "\n"
    t = orig = t.replace("\r\n", "\n")
    block = footer_html(home)
    if MARK.search(t):
        t = MARK.sub(lambda m: block, t)
    elif home:
        # los 2 pies de la portada (dentro de #landingFooter y al final de resultados)
        t, n = re.subn(r"<footer>\s*<div class=\"footer-inner\">.*?</footer>", lambda m: block, t, flags=re.S)
        if n != 2:
            raise SystemExit(f"index.html: esperaba 2 pies, hay {n}")
    elif '<footer class="site-footer">' in t:   # blog
        t = re.sub(r'<footer class="site-footer">.*?</footer>', lambda m: block, t, count=1, flags=re.S)
    elif "</body>" in t:
        t = t.replace("</body>", block + "\n</body>", 1)
    else:
        print(f"  SKIP {path}: sin </body>")
        return False
    # head: footer.css + footer.js una sola vez. Si ya estan tal cual se dejan donde estan: moverlos al final
    # del <head> cambiaria el orden de la cascada respecto a los <style> propios de cada pagina.
    if HEAD not in t:
        t = re.sub(r'<link rel="stylesheet" href="/footer\.css[^"]*" id="kf-footer-css">\n?', "", t)
        t = re.sub(r'<script src="/footer\.js[^"]*" defer id="kf-footer-js"></script>\n?', "", t)
        t = t.replace("</head>", HEAD + "\n</head>", 1)
    # versiones de los scripts compartidos (cambian con este pie)
    t = re.sub(r'/analytics\.js(\?v=\d+)?"', f'/analytics.js?v={ANALYTICS_V}"', t)
    t = re.sub(r'/i18n\.js(\?v=\d+)?"', f'/i18n.js?v={I18N_V}"', t)
    if t != orig:
        open(path, "w", encoding="utf-8", newline="").write(t.replace("\n", nl))
        return True
    return False


def main():
    changed = site_figures.sync()   # portada, /why e idiomas, con la misma foto que /price-index
    if changed:
        print("Cifras actualizadas en:", ", ".join(changed))
        print("  -> sube I18N_V aqui y KF_LANG_VER en i18n.js para que los navegadores cojan los textos nuevos")
    pages = [os.path.join(REPO, "index.html")]
    for d in DIRS:
        pages += sorted(glob.glob(os.path.join(REPO, d, "**", "index.html"), recursive=True))
    changed = 0
    for p in pages:
        if process(p, home=os.path.dirname(p) == REPO):
            changed += 1
    print(f"{len(pages)} paginas revisadas, {changed} actualizadas.")


if __name__ == "__main__":
    main()

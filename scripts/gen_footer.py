#!/usr/bin/env python3
"""Pie de pagina comun en todas las paginas publicas de la web.

Pie "gigante" (2026-12-27): titular + cifras + alta en La Grada, columnas Explore /
Company / Social con el logo de la lupa debajo (images/logo-kf.svg por piezas: el raton
corta las letras y hace girar la pelota, ver footer.js) y linea legal. Va en:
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
import html
import os
import re
from urllib.parse import quote

import site_figures

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOOTER_CSS_V = "12"
FOOTER_JS_V = "5"
ANALYTICS_V = "3"
I18N_V = "25"
DIRS = ["blog", "teams", "clubs", "national", "leagues", "shirt-checker", "partners", "price-index", "whats-my-shirt-worth"]

# nombre, enlace y logo de un solo color (24x24). Sale en el pie y en la barra negra de la portada
SOCIAL = [
    ("Instagram", "https://www.instagram.com/wearekitfinder/",
     "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"),
    ("TikTok", "https://www.tiktok.com/@wearekitfinder",
     "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"),
    ("YouTube", "https://www.youtube.com/@KitFinder",
     "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"),
    ("X", "https://x.com/wearekitfinder",
     "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"),
    ("Email", "mailto:wearekitfinder@gmail.com",
     "M4 4h16a2 2 0 0 1 2 1.6v.5l-10 6.6L2 6.1v-.5A2 2 0 0 1 4 4zm-2 4.5V18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8.500l-9.450 6.230a1 1 0 0 1-1.100 0z"),
]

# Barra negra de la portada y de resultados: (clave i18n, texto en ingles, enlace, equipo).
# Los equipos son paginas que rozan la primera pagina de Google: revisar cada mes en Search
# Console (muchas impresiones y puesto 8-12) y cambiarlos aqui. {team}, {shirts} y {stores} se rellenan solos.
MARQUEE = [
    ("marquee_finder", "Football kit & jersey finder", None, None),
    ("marquee_original", "100% original vintage & retro football shirts", None, None),
    ("marquee_figures", "{shirts}+ shirts from {stores}+ stores", None, None),
    ("marquee_vintage_jerseys", "Vintage {team} jerseys", "/teams/kaizer-chiefs", "Kaizer Chiefs"),
    ("marquee_retro_shirts", "Retro {team} shirts", "/teams/southampton", "Southampton"),
    ("marquee_football_shirts", "{team} football shirts", "/teams/cd-tenerife", "Tenerife"),
    ("marquee_vintage_shirts", "Vintage {team} shirts", "/clubs/psg", "PSG"),
    ("marquee_retro_shirts", "Retro {team} shirts", "/teams/psv-eindhoven", "PSV"),
    ("marquee_shirts", "{team} shirts", "/teams/krc-genk", "KRC Genk"),
    ("marquee_worth", "What's my shirt worth?", "/whats-my-shirt-worth", None),
    ("marquee_nofakes", "No fakes, no replicas", None, None),
    ("marquee_free", "Free to use, always", None, None),
]

# Logo: cada letra es una pieza de images/logo-kf.svg (800x425): id, borde izquierdo y derecho
# (todas van de y=78 a y=222). footer.js usa esa caja para saber por donde la corta el raton.
LOGO = "/images/logo-kf.svg?v=2"
LETTERS = [("K", 262, 317.5), ("I", 326.5, 343.5), ("T", 353, 403.5), ("F", 433.5, 478.5), ("I2", 488, 505),
           ("N", 518.5, 574.5), ("D", 588, 641.5), ("E", 655, 700), ("R", 710.5, 766)]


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


def logo_html():
    out = "".join(f'<use class="kf-l" href="{LOGO}#l-{i}" data-x="{x0} {x1}"/>' for i, x0, x1 in LETTERS)
    return (f'<svg class="kf-foot-logo" viewBox="0 0 800 425" aria-hidden="true"><use href="{LOGO}#base"/>{out}'
            # la pelota gira al pasar por encima; el circulo transparente es la zona sensible
            f'<g transform="translate(133.7 129.3) scale(1 .972)"><use class="kf-ball" href="{LOGO}#ball"/>'
            f'<circle class="kf-ball-hit" r="112" fill="transparent"/></g></svg>')


def social_links(size):
    """Un enlace por red. email_off: que Cloudflare no cambie el mailto por /cdn-cgi/l/email-protection,
    que da 404 a Google y no funciona sin JavaScript."""
    out = []
    for n, u, d in SOCIAL:
        mail = u.startswith("mailto:")
        a = (f'<a href="{u}"' + ('' if mail else ' target="_blank" rel="noopener noreferrer"')
             + f' aria-label="{"Email Kit Finder" if mail else "Kit Finder on " + n}">'
             f'<svg viewBox="0 0 24 24" width="{size}" height="{size}" fill="currentColor" aria-hidden="true"><path d="{d}"/></svg></a>')
        out.append(f'<!--email_off-->{a}<!--/email_off-->' if mail else a)
    return out


def marquee_html():
    fig = site_figures.figures()
    out = []
    for key, text, href, team in MARQUEE:
        v = ""
        if team:
            text, v = text.replace("{team}", team), f' data-i18n-vars="team={quote(team)}"'
        elif "{shirts}" in text:
            text = text.replace("{shirts}", f'{fig["shirts"]:,}').replace("{stores}", str(fig["stores"]))
            v = f' data-i18n-vars="shirts={fig["shirts"]};stores={fig["stores"]}"'
        tag = f'a href="{href}"' if href else "span"
        out.append(f'\n          <{tag} data-i18n="{key}"{v}>{html.escape(text, quote=False)}</{tag.split()[0]}>')
    # app.js duplica .marquee-run para que la linea de la vuelta sin huecos
    return '\n        <div class="marquee-run">' + "".join(out) + "\n        </div>"


def footer_html(home):
    info = (lambda name: name) if home else (lambda name: None)
    legal = lambda href, key, text, name: link(href, key, text, info(name))[4:-5]   # sin <li>
    privacy_onclick = ' onclick="showInfo(\'privacy\',event)"' if home else ""
    fig = site_figures.figures()
    social = "".join(f"<li>{a}</li>" for a in social_links(28))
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
        '      ' + logo_html(),
        '    </div>',
        '  </div>',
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
    if home:   # las 2 barras negras (portada y resultados) llevan las mismas redes que el pie
        t, n = re.subn(r'(<div class="marquee-socials">).*?(\n    </div>)',
                       lambda m: m[1] + "".join("\n      " + a for a in social_links(16)) + m[2], t, flags=re.S)
        if n != 2:
            raise SystemExit(f"index.html: esperaba 2 barras negras, hay {n}")
        t = re.sub(r'(<div class="marquee-content">).*?(\n      </div>\n    </div>)', lambda m: m[1] + marquee_html() + m[2], t, flags=re.S)
    # head: footer.css + footer.js una sola vez. Si ya estan tal cual se dejan donde estan: moverlos al final
    # del <head> cambiaria el orden de la cascada respecto a los <style> propios de cada pagina.
    if HEAD not in t:
        t = re.sub(r'<link rel="stylesheet" href="/footer\.css[^"]*" id="kf-footer-css">\n?', "", t)
        t = re.sub(r'<script src="/footer\.js[^"]*" defer id="kf-footer-js"></script>\n?', "", t)
        t = t.replace("</head>", HEAD + "\n</head>", 1)
    # versiones de los scripts compartidos (cambian con este pie)
    t = re.sub(r'/analytics\.js(\?v=\d+)?"', f'/analytics.js?v={ANALYTICS_V}"', t)
    t = re.sub(r'(?<=")/?i18n\.js(\?v=\d+)?"', f'/i18n.js?v={I18N_V}"', t)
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

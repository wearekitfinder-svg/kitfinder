#!/usr/bin/env python3
"""Pagina /whats-my-shirt-worth/: precio tipico que piden hoy por una camiseta.

El calculo lo hace el buscador en vivo (/price-check, kitfinder-search/src/price_check.ts) y lo pinta
/whats-my-shirt-worth.js. El grafico por decadas sale de scripts/price_index.json, la misma foto de D1
que /price-index, para que las dos paginas digan siempre lo mismo.
  python scripts/gen_shirt_worth.py     (lo llama refresh_seo_content.py)
"""
import json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_footer
import gen_price_index

REPO = gen_price_index.REPO
OUT = os.path.join(REPO, "whats-my-shirt-worth", "index.html")
URL = "https://wearekitfinder.com/whats-my-shirt-worth"
TITLE = "What's My Football Shirt Worth? Free Price Check | Kit Finder"
DESC = ("Find out what your football shirt is worth. Pick the team and season to see the typical price "
        "shops are asking for it today. Free, no sign up.")
CHEAP, MID, DEAR = (31, 175, 109), (242, 194, 48), (224, 72, 62)   # verde barato -> rojo caro


def tone(t):
    """Color del degradado (0 = barato, 1 = caro), el mismo que la barra de precios."""
    a, b, k = (CHEAP, MID, t * 2) if t < .5 else (MID, DEAR, t * 2 - 1)
    return "#%02x%02x%02x" % tuple(round(x + (y - x) * k) for x, y in zip(a, b))


def decade_chart(decs):
    prices = [v[2] for _, v in decs]
    lo, hi = min(prices), max(prices)
    cols = "\n".join(
        f'      <li><b>€{m:,}</b><i style="--v:{m / hi:.3f};background:{tone((m - lo) / (hi - lo))}"></i><span>{nm}</span></li>'
        for nm, (_, _, m, _) in decs)
    return f'<ol class="sw-decades" id="swDecChart">\n{cols}\n    </ol>'


def page(D):
    decs = [(f"{k[1:]}0s", v) for k, v in sorted(D["rows"].items()) if k[0] == "d"]
    ld = {"@context": "https://schema.org", "@type": "WebApplication", "name": "What's my football shirt worth?",
          "url": URL, "description": DESC, "applicationCategory": "UtilitiesApplication", "operatingSystem": "Any",
          "isAccessibleForFree": True, "offers": {"@type": "Offer", "price": "0", "priceCurrency": "EUR"},
          "publisher": {"@type": "Organization", "name": "Kit Finder", "url": "https://wearekitfinder.com"}}
    chev = ('<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" '
            'aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>')
    cross = ('<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" '
             'stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>')
    types = "".join(f'<button type="button" data-value="{v}">{t}</button>' for v, t in (
        ("", "Any type"), ("Local", "Home"), ("Visitante", "Away"), ("Tercera", "Third"), ("Cuarta", "Fourth"),
        ("Portero", "Goalkeeper")))
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>{TITLE}</title>
<meta name="description" content="{DESC}"/>
<link rel="canonical" href="{URL}"/>
<meta property="og:title" content="{TITLE}"/>
<meta property="og:description" content="{DESC}"/>
<meta property="og:url" content="{URL}"/>
<meta property="og:image" content="https://wearekitfinder.com/images/og-image.jpg"/>
<meta property="og:type" content="website"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="robots" content="index, follow"/>
<script type="application/ld+json">
{json.dumps(ld, ensure_ascii=False, indent=1)}
</script>
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&family=Bebas+Neue&display=swap" rel="stylesheet"/>
<link rel="icon" href="/images/favicon.png"/>
<link rel="stylesheet" href="/whats-my-shirt-worth.css?v=7"/>
<script src="/analytics.js?v=3" defer></script>
<script src="/i18n.js?v=21" defer></script>
<script src="/currency.js?v=1" defer></script>
<script src="/team-leagues.js?v=1" defer></script>
<script src="/team-decades.js?v=1" defer></script>
<script src="/team-seasons.js?v=1" defer></script>
<script src="/shirt-photo.js?v=1" defer></script>
<script src="/whats-my-shirt-worth.js?v=8" defer></script>
</head>
<body>
<main class="sw-page">
  <a class="sw-home" href="/"><img src="/images/logo_kitfinder.png" alt="Kit Finder, football shirt search engine"/></a>
  <article class="sw-card">
    <h1>What's my football shirt worth?</h1>
    <form class="sw-form" id="swForm" novalidate>
      <div class="sw-field">
        <label for="swTeam">Team</label>
        <input class="sw-box" id="swTeam" type="text" placeholder="Type your club or country" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="swList" aria-autocomplete="list"/><button class="sw-x" id="swTeamX" type="button" aria-label="Clear team" hidden>{cross}</button>
        <ul class="sw-panel" id="swList" role="listbox" aria-label="Teams" hidden></ul>
      </div>
      <div class="sw-field">
        <span class="sw-label" id="swSeasonLabel">Season</span>
        <button class="sw-box" id="swSeason" type="button" aria-labelledby="swSeasonLabel swSeasonText" aria-expanded="false" aria-controls="swSeasonPanel"><span id="swSeasonText">Any season</span>{chev}</button><button class="sw-x" id="swSeasonX" type="button" aria-label="Clear season" hidden>{cross}</button>
        <div class="sw-panel sw-seasons" id="swSeasonPanel" hidden><div id="swDecades"></div><div id="swYears" hidden></div></div>
      </div>
      <div class="sw-field">
        <span class="sw-label" id="swTypeLabel">Type</span>
        <button class="sw-box" id="swType" type="button" aria-labelledby="swTypeLabel swTypeText" aria-expanded="false" aria-controls="swTypePanel"><span id="swTypeText">Any type</span>{chev}</button><button class="sw-x" id="swTypeX" type="button" aria-label="Clear type" hidden>{cross}</button>
        <div class="sw-panel" id="swTypePanel" hidden>{types}</div>
      </div>
      <button class="sw-btn" id="swBtn" type="submit">Check the price</button>
      <button class="sw-clear" id="swClear" type="button">Clear all</button>
    </form>
    <section class="sw-result" id="swResult" aria-live="polite" hidden>
      <div class="sw-main">
        <p class="sw-what" id="swWhat"></p>
        <div id="swPrice" hidden>
          <p class="sw-median" id="swMedian"></p>
          <p class="sw-note">Typical asking price. A sale can be lower.</p>
          <p class="sw-sub">Middle half of prices</p>
          <div class="sw-bar" id="swBar" role="img"><span id="swPin"><b id="swPinText"></b></span></div>
          <p class="sw-ends"><span><b id="swLow"></b> cheaper</span><span>pricier <b id="swHigh"></b></span></p>
          <p class="sw-sub">Based on <b id="swBase"></b></p>
        </div>
        <p id="swMsg"></p>
        <p class="sw-links" id="swLinks" hidden><a id="swSee" href="/shirt-checker">See these shirts for sale</a><a href="https://kitcomps.com" target="_blank" rel="noopener">Sold prices on KitComps</a></p>
      </div>
      <figure class="sw-photo" id="swPhoto" hidden><img id="swImg" alt=""/><figcaption id="swCap"></figcaption></figure>
    </section>
    <details class="sw-more"><summary><h2><span id="swDecTeam"></span>Typical price by decade</h2>{chev}</summary>
    {decade_chart(decs)}
    <p id="swDecNone" hidden></p>
    </details>
    <p class="sw-foot"><a href="/price-index">Prices by team</a></p>
    <details><summary>How we work it out{chev}</summary>
      <p>The price is the median of the same shirt in shops today, with at least 12 listings from 3 shops. Teams and seasons with fewer are not on the list. The bar leaves out the cheapest and the most expensive quarter. Kids', women's, signed and match worn shirts and remakes do not count.</p>
    </details>
  </article>
</main>
</body>
</html>
"""


def main():
    D = json.load(open(gen_price_index.DATA, encoding="utf-8"))
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write(page(D))
    gen_footer.process(OUT, home=False)
    print("whats-my-shirt-worth/index.html:", D["date"])


if __name__ == "__main__":
    main()

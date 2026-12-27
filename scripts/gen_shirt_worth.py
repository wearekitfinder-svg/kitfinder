#!/usr/bin/env python3
"""Pagina /whats-my-shirt-worth/: precio tipico que piden hoy por una camiseta.

El calculo lo hace el buscador en vivo (/price-check, kitfinder-search/src/price_check.ts) y lo pinta
/whats-my-shirt-worth.js. La tabla por decadas sale de scripts/price_index.json, la misma foto de D1
que /price-index, para que las dos paginas digan siempre lo mismo.
  python scripts/gen_shirt_worth.py     (lo llama refresh_seo_content.py)
"""
import datetime, json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_footer
import gen_price_index

REPO = gen_price_index.REPO
OUT = os.path.join(REPO, "whats-my-shirt-worth", "index.html")
URL = "https://wearekitfinder.com/whats-my-shirt-worth"
TITLE = "What's My Football Shirt Worth? Free Price Check | Kit Finder"
DESC = ("Find out what your football shirt is worth. Pick the team and season to see the typical price "
        "shops are asking for it today. Free, no sign up.")
FAQ = [
    ("How much is my football shirt worth?",
     "Pick the team and season above and you will see the typical price shops ask for that shirt today, plus the range "
     "the middle half fall in. Treat it as a guide: these are asking prices, so your shirt could sell for less."),
    ("Which football shirts are worth the most?",
     "It depends on the team, the season and the condition. On Kit Finder, shirts from the {top1} have the highest typical "
     "asking price (€{p1}), followed by the {top2} (€{p2}), counting decades with at least 1,000 shirts listed."),
    ("Does a name and number change the price?",
     "Often, yes. Original printing of a popular player can push a price up, and an unwanted or later print can push it "
     "down. Our figure mixes shirts with and without printing."),
    ("Can Kit Finder tell me if my shirt is original?",
     "No. We compare prices, we do not authenticate shirts. A remake or a copy is worth far less than an original, so "
     "check the labels and product code first."),
]


def page(D):
    R = D["rows"]
    d = datetime.date.fromisoformat(D["date"])
    decs = [(f"{k[1:]}0s", v) for k, v in sorted(R.items()) if k[0] == "d"]
    top = sorted((v for v in decs if v[1][0] >= 1000), key=lambda x: -x[1][2])
    faq_items = [(q, a.format(top1=top[0][0], p1=top[0][1][2], top2=top[1][0], p2=top[1][1][2])) for q, a in FAQ]
    ld = [{"@context": "https://schema.org", "@type": "WebApplication", "name": "What's my football shirt worth?",
           "url": URL, "description": DESC, "applicationCategory": "UtilitiesApplication", "operatingSystem": "Any",
           "isAccessibleForFree": True, "offers": {"@type": "Offer", "price": "0", "priceCurrency": "EUR"},
           "publisher": {"@type": "Organization", "name": "Kit Finder", "url": "https://wearekitfinder.com"}},
          {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
              {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq_items]}]
    faq = "\n".join(f"    <h3>{q}</h3>\n    <p>{a}</p>" for q, a in faq_items)
    sizes = "".join(f"<option>{s}</option>" for s in ("XXS", "XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"))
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
<style>
  *{{box-sizing:border-box}}
  body{{margin:0;font-family:'Outfit',sans-serif;color:#1e2530;background:#0a0f1e}}
  .sw-page{{min-height:100vh;display:flex;flex-direction:column;align-items:center;padding:2rem 1rem 3rem;background:url(/images/bg-shirts-p3.jpg) center center/cover no-repeat}}
  .sw-home{{display:block;margin:0 0 1.5rem}}
  .sw-home img{{height:64px;display:block;filter:drop-shadow(0 2px 10px rgba(0,0,0,.4))}}
  .sw-card{{background:rgba(255,255,255,.97);border-radius:16px;padding:2.5rem 2rem;max-width:750px;width:100%;box-shadow:0 8px 40px rgba(0,0,0,.25)}}
  .sw-card h1,.sw-card h2{{font-family:"Bebas Neue",sans-serif;font-weight:400;letter-spacing:1px}}
  .sw-card h1{{font-size:38px;line-height:1.1;margin:0 0 .5rem}}
  .sw-card h2{{font-size:25px;margin:2.2rem 0 .5rem}}
  .sw-card h3{{font-size:16px;font-weight:600;margin:1.2rem 0 .2rem}}
  .sw-card p,.sw-card li{{font-size:15px;line-height:1.7;color:#3a4350}}
  .sw-card h3+p{{margin-top:0}}
  .sw-card a{{color:#178a55}}
  .sw-form{{display:grid;grid-template-columns:2fr 1fr;gap:14px;margin:1.4rem 0 0}}
  .sw-form label{{display:block;font-size:13px;font-weight:600;margin:0 0 6px}}
  .sw-form input,.sw-form select{{width:100%;height:48px;padding:0 14px;font:400 16px 'Outfit',sans-serif;color:#1e2530;background:#fff;border:1.5px solid #ccd3da;border-radius:10px}}
  .sw-form input:focus-visible,.sw-form select:focus-visible{{outline:3px solid rgba(31,175,109,.35);border-color:#178a55}}
  .sw-team{{position:relative}}
  .sw-team ul{{position:absolute;z-index:5;left:0;right:0;top:100%;margin:4px 0 0;padding:4px;list-style:none;background:#fff;border:1px solid #ccd3da;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.14)}}
  .sw-team li{{display:flex;justify-content:space-between;gap:12px;padding:9px 10px;border-radius:7px;cursor:pointer;line-height:1.3;color:#1e2530}}
  .sw-team li:hover,.sw-team li[aria-selected=true]{{background:#e8f6ef}}
  .sw-team li.none{{color:#5a6472;cursor:default;background:none}}
  .sw-form .sw-hint{{grid-column:1/-1;margin:0;font-size:13px;line-height:1.5;color:#5a6472}}
  .sw-btn{{grid-column:1/-1;height:52px;border:0;border-radius:12px;background:#147a4b;color:#fff;font:700 17px 'Outfit',sans-serif;cursor:pointer}}
  .sw-btn:hover{{background:#0f653d}}
  .sw-btn:focus-visible,.sw-links a:focus-visible{{outline:3px solid #1e2530;outline-offset:2px}}
  .sw-btn:disabled{{opacity:.7;cursor:default}}
  .sw-result{{margin:1.4rem 0 0;padding:1.4rem;border:1px solid #d5e9df;border-radius:12px;background:#f3faf6}}
  .sw-result p{{margin:0}}
  .sw-what{{font-weight:600;color:#1e2530!important}}
  .sw-result .sw-median{{font:400 76px/1 "Bebas Neue",sans-serif;color:#147a4b;margin:.3rem 0 .1rem;font-variant-numeric:tabular-nums}}
  .sw-result dl{{display:flex;flex-wrap:wrap;gap:8px 32px;margin:.9rem 0}}
  .sw-result dt{{font-size:13px;color:#5a6472}}
  .sw-result dd{{margin:0;font-size:17px;font-weight:600;font-variant-numeric:tabular-nums}}
  .sw-links{{display:flex;flex-wrap:wrap;gap:8px 20px;margin-top:1rem;font-weight:600;font-size:15px}}
  .kf-pi-scroll{{overflow-x:auto}}
  .kf-pi-table{{border-collapse:collapse;width:100%;font-size:14px;font-variant-numeric:tabular-nums}}
  .kf-pi-table th,.kf-pi-table td{{text-align:right;padding:8px 6px;border-bottom:1px solid #e2e6ea;white-space:nowrap}}
  .kf-pi-table th:first-child{{text-align:left}}
  .kf-pi-table thead th{{color:#5a6472;font-weight:600}}
  [hidden]{{display:none!important}}
  @media(max-width:560px){{.sw-card{{padding:1.6rem 1rem}}.sw-home img{{height:52px}}.sw-card h1{{font-size:32px}}.sw-form{{grid-template-columns:1fr 1fr}}.sw-team{{grid-column:1/-1}}.sw-result .sw-median{{font-size:64px}}.sw-size{{grid-column:1/-1}}.kf-pi-table{{font-size:13px}}.kf-pi-table th,.kf-pi-table td{{padding:8px 4px}}}}
  @media(prefers-reduced-motion:reduce){{*{{scroll-behavior:auto!important}}}}
</style>
<script src="/analytics.js?v=3" defer></script>
<script src="/i18n.js?v=20" defer></script>
<script src="/currency.js?v=1" defer></script>
<script src="/whats-my-shirt-worth.js?v=1" defer></script>
</head>
<body>
<main class="sw-page">
  <a class="sw-home" href="/"><img src="/images/logo_kitfinder.png" alt="Kit Finder, football shirt search engine"/></a>
  <article class="sw-card">
    <h1>What's my football shirt worth?</h1>
    <p>Pick the team and season to see what shops are asking for that shirt today.</p>
    <form class="sw-form" id="swForm" novalidate>
      <div class="sw-team">
        <label for="swTeam">Team</label>
        <input id="swTeam" type="text" placeholder="Arsenal, Brazil, Parma…" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="swList" aria-autocomplete="list"/>
        <ul id="swList" role="listbox" aria-label="Teams" hidden></ul>
      </div>
      <div><label for="swSeason">Season</label><select id="swSeason"><option value="">Pick one</option></select></div>
      <div><label for="swType">Type</label><select id="swType"><option value="">Any type</option><option value="Local">Home</option><option value="Visitante">Away</option><option value="Tercera">Third</option><option value="Cuarta">Fourth</option><option value="Portero">Goalkeeper</option></select></div>
      <div class="sw-size"><label for="swSize">Size</label><select id="swSize"><option value="">Any adult size</option>{sizes}<option value="Woman">Women</option><option value="Kids">Kids</option></select></div>
      <p class="sw-hint">World Cup or Euros shirt? Pick the season that starts that year, so 2002/03 for World Cup 2002.</p>
      <button class="sw-btn" id="swBtn" type="submit">Check the price</button>
    </form>
    <section class="sw-result" id="swResult" aria-live="polite" hidden>
      <div id="swPrice" hidden>
        <p class="sw-what" id="swWhat"></p>
        <p class="sw-median" id="swMedian"></p>
        <p>Typical asking price. Yours could sell for less, above all if it is worn or damaged.</p>
        <dl><div><dt>Middle half of prices</dt><dd id="swRange"></dd></div><div><dt>Based on</dt><dd id="swBase"></dd></div></dl>
      </div>
      <p id="swMsg"></p>
      <p class="sw-links" id="swLinks" hidden><a id="swSee" href="/shirt-checker">See these shirts for sale</a><a href="https://kitcomps.com" target="_blank" rel="noopener">Check sold prices on KitComps</a></p>
    </section>
    <h2>How we work it out</h2>
    <ul>
      <li>We compare shirts of the same team and season that shops have for sale right now.</li>
      <li>The big number is the <b>median</b>: half of those shirts are listed for less, half for more. The range leaves out the cheapest quarter and the most expensive quarter.</li>
      <li>We leave out match worn and signed shirts, modern remakes, and prices that are clearly a mistake. Kids' and women's shirts only count if you pick them.</li>
      <li>If there are fewer than 12 shirts from 3 different shops, we do not give a price.</li>
      <li>These are <b>asking prices</b>, not sale prices. A shirt can sell for less, or not sell at all.</li>
    </ul>
    <h2>Typical prices by decade</h2>
    <p>Asking prices for shirts of every team on Kit Finder, {d.day} {d.strftime('%B %Y')}. See <a href="/price-index">the full price index</a> for prices by team.</p>
    {gen_price_index.table("Season", decs)}
    <h2>What moves the price</h2>
    <ul>
      <li><b>Condition.</b> Marks, pulls, faded sponsors and cracked printing bring it down. Tags still on bring it up.</li>
      <li><b>Size.</b> Kids' shirts are usually listed for less than adult ones.</li>
      <li><b>Season.</b> Shirts from a famous win or tournament are in higher demand.</li>
      <li><b>Original or remake.</b> Many classic shirts have been released again. A remake is not worth the price of an original.</li>
    </ul>
    <h2>Questions</h2>
{faq}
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

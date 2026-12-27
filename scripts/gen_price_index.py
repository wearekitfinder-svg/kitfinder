#!/usr/bin/env python3
"""Pagina /price-index/: precio mediano que piden las tiendas por decada y por equipo.

Datos: scripts/price_index.json (foto de D1, solo lectura). Mismo filtro de
camisetas y mismos cambios de divisa que las paginas de equipo (page_stats.py).
  python scripts/gen_price_index.py            regenera la pagina con el JSON guardado
  python scripts/gen_price_index.py --refresh  antes vuelve a pedir los datos a D1
"""
import datetime, html, json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_footer
import page_stats

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(REPO, "scripts", "price_index.json")
OUT = os.path.join(REPO, "price-index", "index.html")
URL = "https://wearekitfinder.com/price-index"
TITLE = "Vintage Football Shirt Price Index: Prices by Decade & Team | Kit Finder"
e = html.escape


def sql():
    rates = page_stats.rates_to_eur()
    eur = "price * CASE currency " + " ".join(f"WHEN '{c}' THEN {r}" for c, r in rates.items()) + " END"
    med = lambda cond, fn: f"CAST(ROUND({fn}(CASE WHEN {cond} THEN e END)) AS INT)"
    return (
        f"WITH t AS MATERIALIZED (SELECT store, team, season, {eur} AS e, is_shirt, {page_stats.name_words()} AS nm "
        f"FROM products WHERE price > 0 AND currency IN ({','.join(repr(c) for c in rates)})), "
        f"s AS MATERIALIZED (SELECT store, team, season, e FROM t WHERE {page_stats.shirt_filter()}), "
        "g AS (SELECT 'all' k, e FROM s UNION ALL SELECT 'd' || substr(season, 1, 3), e FROM s "
        "WHERE season GLOB '19[789][0-9]*' OR season GLOB '20[0-9][0-9]*' "
        "UNION ALL SELECT 't' || team, e FROM s WHERE team IN "
        "(SELECT team FROM s WHERE team != '' GROUP BY 1 ORDER BY COUNT(*) DESC LIMIT 30)), "
        "r AS (SELECT k, e, ROW_NUMBER() OVER (PARTITION BY k ORDER BY e) i, COUNT(*) OVER (PARTITION BY k) n FROM g) "
        f"SELECT k, n, {med('i = (n + 3) / 4', 'MAX')} q1, {med('i IN ((n + 1) / 2, (n + 2) / 2)', 'AVG')} median, "
        f"{med('i = (3 * n + 3) / 4', 'MAX')} q3, (SELECT COUNT(DISTINCT store) FROM s) stores FROM r GROUP BY k")


def refresh():
    rows = page_stats.d1(sql())
    stores = rows[0]["stores"]
    with open(DATA, "w", encoding="utf-8") as f:
        json.dump({"date": datetime.date.today().isoformat(), "stores": stores,
                   "rows": {r["k"]: [r["n"], r["q1"], r["median"], r["q3"]] for r in rows}},
                  f, ensure_ascii=False, indent=1)


def slug_url(team):
    s = team.lower().replace(" ", "-")
    for s in ({"tottenham-hotspur": "tottenham", "paris-saint-germain": "psg"}.get(s, s), s.replace("as-", ""), s.replace("ac-", "")):
        for base in ("clubs", "national", "teams"):
            if os.path.exists(os.path.join(REPO, base, s, "index.html")):
                return f"/{base}/{s}"
    return None


def table(head, rows):
    th = "".join(f"<th>{h}</th>" for h in (head, "Typical price", "Middle half", "Listings"))
    tr = "\n".join(f"<tr><th scope=\"row\">{nm}</th><td><b>€{m:,}</b></td><td>€{a:,} – €{b:,}</td><td>{n:,}</td></tr>"
                   for nm, (n, a, m, b) in rows)
    return f'<div class="kf-pi-scroll"><table class="kf-pi-table"><thead><tr>{th}</tr></thead><tbody>\n{tr}\n</tbody></table></div>'


def page(D):
    R = D["rows"]
    d = datetime.date.fromisoformat(D["date"])
    date = f"{d.day} {d.strftime('%B %Y')}"
    n, q1, m, q3 = R["all"]
    decs = [(f"{k[1:]}0s", v) for k, v in sorted(R.items()) if k[0] == "d"]
    teams = sorted(((k[1:], v) for k, v in R.items() if k[0] == "t"), key=lambda x: (-x[1][2], x[0]))
    link = lambda t: f'<a href="{slug_url(t)}">{e(t)}</a>' if slug_url(t) else e(t)
    n90, n10 = R["d199"][2], R["d201"][2]
    desc = (f"What do vintage football shirts cost? Typical asking prices by decade and team, from "
            f"{n:,} listings in {D['stores']} stores. 1990s shirts: €{n90}.")
    ld = {"@context": "https://schema.org", "@type": "Dataset", "name": "Kit Finder Vintage Football Shirt Price Index",
          "description": desc, "url": URL, "dateModified": D["date"], "isAccessibleForFree": True,
          "creator": {"@type": "Organization", "name": "Kit Finder", "url": "https://wearekitfinder.com"},
          "variableMeasured": "Median asking price in EUR"}
    out = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>{e(TITLE)}</title>
<meta name="description" content="{e(desc)}"/>
<link rel="canonical" href="{URL}"/>
<meta property="og:title" content="{e(TITLE)}"/>
<meta property="og:description" content="{e(desc)}"/>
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
  .kf-pi-page{{min-height:100vh;display:flex;flex-direction:column;align-items:center;padding:2rem 1rem 3rem;background:url(/images/bg-shirts-p3.jpg) center center/cover no-repeat}}
  .kf-pi-home{{display:block;margin:0 0 1.5rem}}
  .kf-pi-home img{{height:64px;display:block;filter:drop-shadow(0 2px 10px rgba(0,0,0,.4))}}
  .kf-pi-card{{background:rgba(255,255,255,.97);border-radius:16px;padding:2.5rem 2rem;max-width:750px;width:100%;box-shadow:0 8px 40px rgba(0,0,0,.25)}}
  .kf-pi-card h1,.kf-pi-card h2{{font-family:"Bebas Neue",sans-serif;font-weight:400;letter-spacing:1px}}
  .kf-pi-card h1{{font-size:34px;line-height:1.1;margin:0 0 .8rem}}
  .kf-pi-card h2{{font-size:25px;margin:2rem 0 .5rem}}
  .kf-pi-card p,.kf-pi-card li{{font-size:15px;line-height:1.7;color:#3a4350}}
  .kf-pi-card a{{color:#178a55}}
  .kf-pi-scroll{{overflow-x:auto}}
  .kf-pi-table{{border-collapse:collapse;width:100%;font-size:14px;font-variant-numeric:tabular-nums}}
  .kf-pi-table th,.kf-pi-table td{{text-align:right;padding:8px 6px;border-bottom:1px solid #e2e6ea;white-space:nowrap}}
  .kf-pi-table th:first-child{{text-align:left;white-space:normal}}
  .kf-pi-table thead th{{color:#5a6472;font-weight:600}}
  @media(max-width:560px){{.kf-pi-card{{padding:1.6rem 1rem}}.kf-pi-home img{{height:52px}}.kf-pi-table{{font-size:13px}}.kf-pi-table th,.kf-pi-table td{{padding:8px 4px}}}}
</style>
<script src="/analytics.js?v=3" defer></script>
<script src="/i18n.js?v=20" defer></script>
</head>
<body>
<main class="kf-pi-page">
  <a class="kf-pi-home" href="/"><img src="/images/logo_kitfinder.png" alt="Kit Finder — Football Shirt Search Engine"/></a>
  <article class="kf-pi-card">
    <h1>Vintage football shirt price index</h1>
    <p>The typical football shirt on Kit Finder is listed at <b>€{m}</b>. A shirt from the 1990s is typically listed at <b>€{n90}</b>, against €{n10} for one from the 2010s. These figures come from {n:,} shirts for sale in {D['stores']} stores on {date}.</p>
    <h2>Prices by decade</h2>
    {table("Season", decs)}
    <h2>Prices by team</h2>
    <p>The {len(teams)} teams with the most shirts listed, from highest to lowest typical price.</p>
    {table("Team", [(link(t), v) for t, v in teams])}
    <h2>How to read this</h2>
    <ul>
      <li><b>Typical price</b> is the median: half of the shirts are listed for less, half for more.</li>
      <li><b>Middle half</b> leaves out the cheapest quarter and the most expensive quarter.</li>
      <li>These are <b>asking prices</b>, not sale prices. A shirt can sell for less or not sell at all.</li>
      <li>The decade is the season in the listing. Some shops also sell modern remakes of old shirts, which can lower the older decades.</li>
      <li>Shirts of every condition and size count. Prices in other currencies are converted to euros.</li>
    </ul>
    <h2>Use these figures</h2>
    <p>You are welcome to quote this data. Please link to <a href="{URL}">wearekitfinder.com/price-index</a> as the source. To check a specific shirt, see <a href="/whats-my-shirt-worth">what your shirt is worth</a>, <a href="/">search Kit Finder</a> or browse <a href="/teams">every team A-Z</a>.</p>
  </article>
</main>
</body>
</html>
"""
    return out


def main():
    if "--refresh" in sys.argv:
        refresh()
    D = json.load(open(DATA, encoding="utf-8"))
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write(page(D))
    gen_footer.process(OUT, home=False)
    print("price-index/index.html:", D["date"])


if __name__ == "__main__":
    main()

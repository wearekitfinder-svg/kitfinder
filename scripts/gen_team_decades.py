#!/usr/bin/env python3
"""/team-decades.js: precio tipico por decada de cada equipo, para el grafico de /whats-my-shirt-worth.

Mismas camisetas que /price-check (kitfinder-search/src/price_check.ts): solo is_shirt = 1, sin nino,
mujer, firmadas, usadas en partido ni remakes, y minimo 12 anuncios de 3 tiendas por decada.
  python scripts/gen_team_decades.py     pide los datos a D1 (solo lectura) y reescribe el archivo
"""
import datetime, json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_price_index
import page_stats

OUT = os.path.join(page_stats.REPO, "team-decades.js")
DECADES = [197, 198, 199, 200, 201, 202]
SPECIAL = ["match worn", "match-worn", "match issue", "match-issue", "match prepared", "player issue", "player-issue",
           "worn by", "signed", "autograph", "framed", "remake", "reissue", "re-issue", "repro", "score draw",
           "youth", "kids", " girls", " years", "infant", "bambino", "enfant", "kinder"]


def sql():
    eur = "p.price * CASE p.currency " + " ".join(
        f"WHEN '{c}' THEN {r}" for c, r in page_stats.rates_to_eur().items()) + " END"
    special = " OR ".join(f"nm LIKE '%{w}%'" for w in SPECIAL)
    return (
        "WITH a AS MATERIALIZED (SELECT DISTINCT t.id, lower(j.value) k FROM teams t, "
        "json_each(json_insert(COALESCE(NULLIF(t.alias, ''), '[]'), '$[#]', t.nombre_canonico)) j), "
        f"p1 AS MATERIALIZED (SELECT lower(p.team) k, CAST(substr(TRIM(p.season), 1, 3) AS INT) d, p.store st, {eur} e, "
        "lower(p.name) nm, COALESCE(p.sizes, '') sz FROM products p WHERE p.is_shirt = 1 AND p.price > 0 AND p.team != '' "
        "AND (TRIM(p.season) GLOB '19[789][0-9]*' OR TRIM(p.season) GLOB '20[012][0-9]*')), "
        "s AS MATERIALIZED (SELECT a.id, d, st, e FROM p1 JOIN a ON a.k = p1.k WHERE e > 0 "
        "AND sz NOT LIKE '%\"Kids\"%' AND sz NOT LIKE '%\"Woman\"%' "
        f"AND NOT ({special}) AND NOT (nm LIKE '% boys%' AND nm NOT LIKE '%young boys%') "
        "AND NOT (nm LIKE '%junior%' AND nm NOT LIKE '%juniors%' AND nm NOT LIKE '%barranquilla%')), "
        "c AS (SELECT id, d, COUNT(*) n FROM s GROUP BY 1, 2 HAVING n >= 12 AND COUNT(DISTINCT st) >= 3), "
        "r AS (SELECT s.id, s.d, e, c.n, ROW_NUMBER() OVER (PARTITION BY s.id, s.d ORDER BY e) i "
        "FROM s JOIN c ON c.id = s.id AND c.d = s.d) "
        "SELECT id, d, CAST(ROUND(AVG(e)) AS INT) v FROM r WHERE i IN ((n + 1) / 2, (n + 2) / 2) GROUP BY 1, 2")


def write(rows, date):
    """rows: [(id, decada, precio)]. 0 = sin muestra suficiente."""
    teams = {}
    for i, d, v in rows:
        teams.setdefault(i, [0] * len(DECADES))[DECADES.index(d)] = v
    R = json.load(open(gen_price_index.DATA, encoding="utf-8"))["rows"]
    teams = {"all": [R[f"d{d}"][2] for d in DECADES], **dict(sorted(teams.items()))}
    body = ",\n".join(f"  {json.dumps(k)}: {json.dumps(v, separators=(',', ':'))}" for k, v in teams.items())
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write(f"/* Typical asking price in EUR by decade (1970s to 2020s) and team id. 0 = too few listed.\n"
                f"   {date}. Written by scripts/gen_team_decades.py, do not edit by hand. */\n"
                f"var KF_TEAM_DECADES = {{\n{body}\n}};\n")
    print("team-decades.js:", len(teams) - 1, "equipos")


if __name__ == "__main__":
    write([(r["id"], r["d"], r["v"]) for r in page_stats.d1(sql())], datetime.date.today().isoformat())

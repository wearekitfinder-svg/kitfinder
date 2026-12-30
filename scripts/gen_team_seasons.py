#!/usr/bin/env python3
"""/team-seasons.js: temporadas de cada equipo que SI tienen precio en /whats-my-shirt-worth.

La pagina solo ofrece esos equipos y temporadas (minimo 12 camisetas de 3 tiendas). Se pregunta al mismo
/price-check que usa la pagina, asi nunca dicen cosas distintas. Solo mira las decadas con muestra en
team-decades.js (una temporada no puede tener mas camisetas que su decada). Tarda unos minutos.
  python scripts/gen_team_seasons.py     (despues de gen_team_decades.py; lo llama refresh_seo_content.py)
"""
import datetime, json, os, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(REPO, "team-seasons.js")
API = "https://kitfinder-search.wearekitfinder.workers.dev/price-check?"
WORKERS = 10   # pocas a la vez: es la misma base de datos que usa el buscador


def enough(team, year):
    req = urllib.request.Request(API + urllib.parse.urlencode({"team": team, "season": year}),
                                 headers={"User-Agent": "Mozilla/5.0 (Kit Finder gen_team_seasons)"})
    for wait in (2, 5, 15, 40, 0):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)["enough"]
        except Exception as e:
            if not wait:
                sys.exit(f"Parado sin escribir nada: {team} {year}: {e}")
            time.sleep(wait)


def main():
    src = open(os.path.join(REPO, "team-decades.js"), encoding="utf-8").read()
    decades = json.loads(src[src.index("{"):src.rindex("}") + 1])
    today = datetime.date.today()
    last = today.year if today.month >= 6 else today.year - 1   # como lastYear en whats-my-shirt-worth.js
    jobs = [(t, 1970 + 10 * i + y) for t, v in decades.items() if t != "all"
            for i, price in enumerate(v) if price for y in range(10) if 1970 + 10 * i + y <= last]
    print(len(jobs), "temporadas por mirar", flush=True)
    found, done = {}, 0
    with ThreadPoolExecutor(WORKERS) as ex:
        for (t, y), ok in zip(jobs, ex.map(lambda j: enough(*j), jobs)):
            done += 1
            if ok:
                found.setdefault(t, []).append(y)
            if done % 1000 == 0:
                print(done, flush=True)
    if len(found) < 200:
        sys.exit(f"Parado sin escribir nada: solo {len(found)} equipos con precio, algo va mal")
    # Dos cifras por temporada (98 = 1998/99): el archivo pesa la mitad.
    body = ",\n".join(f'  {json.dumps(t)}: "{" ".join(f"{y % 100:02d}" for y in ys)}"' for t, ys in sorted(found.items()))
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write("/* Seasons with enough shirts listed (12 from 3 shops) for a typical price, by team id. 98 = 1998/99.\n"
                f"   {today.isoformat()}. Written by scripts/gen_team_seasons.py, do not edit by hand. */\n"
                f"var KF_TEAM_SEASONS = {{\n{body}\n}};\n")
    print("team-seasons.js:", len(found), "equipos,", sum(map(len, found.values())), "temporadas")


if __name__ == "__main__":
    main()

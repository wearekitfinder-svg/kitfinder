#!/usr/bin/env python3
"""/shirt-players.json: jugadores con al menos una camiseta a la venta, para la casilla Player de Advanced Search.

El jugador de cada camiseta lo pone kitfinder-automation (player_extract.py) en products.player; aqui solo se cuenta.
Formato: {"teams": [equipos], "players": [[nombre, camisetas, [indices de equipo, de mas a menos]], ...]}, de mas a
menos camisetas. La pagina lo descarga una vez, al abrir la casilla: no hay consultas a D1 por visita.
Al cambiarlo no hace falta subir ?v=: el servidor avisa si el archivo es nuevo.
  python scripts/gen_players.py     pide los datos a D1 (solo lectura) y reescribe el archivo
"""
import json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import page_stats

OUT = os.path.join(page_stats.REPO, "shirt-players.json")
SQL = "SELECT player, COALESCE(team, '') team, COUNT(*) n FROM products WHERE player IS NOT NULL AND player != '' GROUP BY 1, 2"


def build(rows):
    """rows: [(jugador, equipo o '', camisetas)]"""
    total, by_team, team_n = {}, {}, {}
    for player, team, n in rows:
        total[player] = total.get(player, 0) + n
        if team:
            by_team.setdefault(player, []).append((-n, team))
            team_n[team] = team_n.get(team, 0) + n
    teams = sorted(team_n, key=lambda t: (-team_n[t], t))
    pos = {t: i for i, t in enumerate(teams)}
    return {"teams": teams, "players": [[p, total[p], [pos[t] for _, t in sorted(by_team.get(p, []))]]
                                        for p in sorted(total, key=lambda p: (-total[p], p))]}


def write(rows):
    data = build(rows)
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write('{"teams": ' + json.dumps(data["teams"], ensure_ascii=False) + ',\n"players": [\n'
                + ",\n".join(json.dumps(p, ensure_ascii=False, separators=(",", ":")) for p in data["players"]) + "\n]}\n")
    print("shirt-players.json:", len(data["players"]), "jugadores")


if __name__ == "__main__":
    write([(r["player"], r["team"], r["n"]) for r in page_stats.d1(SQL)])

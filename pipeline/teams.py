"""Construye la tabla team_season: stats de equipo por temporada.

- FBref: stats estandar de equipo (posesion, goles, edad media...) para todas
  las ligas configuradas.
- Understat (solo Big 5): xG, xGA, PPDA, deep completions, puntos y xPts.

Uso:
    python teams.py --seasons 2022-2023 ... 2025-2026
    python teams.py --seasons AUTO
"""

import argparse
import datetime
import re
import sqlite3
from pathlib import Path

import pandas as pd

from fbref_ext import FBrefExt
from scrape import ALL_LEAGUES, DB_PATH, UNDERSTAT_LEAGUES, clean_col


TEAM_TOKEN_EXPAND = {
    "utd": "united",
    "wolves": "wolverhampton",
    "spurs": "tottenham",
}
TEAM_TOKEN_DROP = {"fc", "cf", "ac", "club", "de", "the", "afc", "cd", "ud", "sd", "rcd", "1"}


def team_tokens(name: str) -> frozenset:
    import unicodedata

    s = unicodedata.normalize("NFKD", str(name)).encode("ascii", "ignore").decode().lower()
    tokens = {TEAM_TOKEN_EXPAND.get(t, t) for t in re.findall(r"[a-z0-9]+", s)}
    return frozenset(tokens - TEAM_TOKEN_DROP)


def flatten_team(df: pd.DataFrame) -> pd.DataFrame:
    out = {}
    for col in df.columns:
        group, sub = (col if isinstance(col, tuple) else ("", col))
        name = clean_col("t", group if not str(group).startswith("Unnamed") else "", sub)
        out[name] = df[col]
    return pd.DataFrame(out, index=df.index)


def fbref_teams(leagues, seasons) -> pd.DataFrame:
    fb = FBrefExt(leagues=leagues, seasons=seasons)
    raw = fb.read_team_season_stats(stat_type="standard")
    flat = flatten_team(raw).reset_index()
    return flat


def understat_teams(leagues: list[str], seasons: list[str]) -> pd.DataFrame:
    import soccerdata as sd

    us = sd.Understat(leagues=leagues, seasons=seasons)
    m = us.read_team_match_stats().reset_index()
    rows = []
    for side in ("home", "away"):
        other = "away" if side == "home" else "home"
        part = m[[
            "league", "season", f"{side}_team",
            f"{side}_points", f"{side}_expected_points",
            f"{side}_goals", f"{other}_goals",
            f"{side}_xg", f"{other}_xg",
            f"{side}_np_xg", f"{side}_ppda", f"{side}_deep_completions",
        ]].copy()
        part.columns = [
            "league", "season", "team",
            "points", "xpts", "gf", "ga", "xg", "xga", "npxg", "ppda", "deep",
        ]
        rows.append(part)
    all_matches = pd.concat(rows, ignore_index=True)
    agg = (
        all_matches.groupby(["league", "season", "team"])
        .agg(
            matches=("points", "size"),
            points=("points", "sum"),
            xpts=("xpts", "sum"),
            gf=("gf", "sum"),
            ga=("ga", "sum"),
            xg_for=("xg", "sum"),
            xg_against=("xga", "sum"),
            npxg_for=("npxg", "sum"),
            ppda=("ppda", "mean"),
            deep_for=("deep", "sum"),
        )
        .reset_index()
    )
    return agg


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--leagues", nargs="+", default=["ALL"])
    ap.add_argument("--seasons", nargs="+", default=["AUTO"])
    ap.add_argument("--db", default=str(DB_PATH))
    args = ap.parse_args()

    if args.leagues == ["ALL"]:
        args.leagues = ALL_LEAGUES
    if args.seasons == ["AUTO"]:
        today = datetime.date.today()
        start = today.year if today.month >= 7 else today.year - 1
        args.seasons = [f"{start}-{start + 1}"]

    leagues = args.leagues[0] if len(args.leagues) == 1 else args.leagues
    print(f"Equipos: {args.leagues} | {args.seasons}", flush=True)

    df = fbref_teams(leagues, args.seasons)
    print(f"  FBref: {len(df)} equipos-temporada", flush=True)

    us_leagues = sorted(set(df["league"]) & set(UNDERSTAT_LEAGUES))
    if us_leagues:
        try:
            us = understat_teams(us_leagues, args.seasons)
            # los nombres de equipo difieren entre fuentes ("Manchester Utd" vs
            # "Manchester United"): cruce por tokens (subconjunto unico)
            us_cols = [c for c in us.columns if c not in ("league", "season", "team")]
            us_by_ls: dict = {}
            for rec in us.to_dict("records"):
                rec["tok"] = team_tokens(rec["team"])
                us_by_ls.setdefault((rec["league"], rec["season"]), []).append(rec)

            for c in us_cols:
                df[c] = None
            matched = 0
            for idx in df.index:
                cands = us_by_ls.get((df.at[idx, "league"], df.at[idx, "season"]), [])
                if not cands:
                    continue
                tok = team_tokens(df.at[idx, "team"])
                hits = [r for r in cands if r["tok"] <= tok or tok <= r["tok"]]
                if len(hits) == 1:
                    for c in us_cols:
                        df.at[idx, c] = hits[0][c]
                    matched += 1
            print(f"  Understat: {matched} equipos con xG/PPDA", flush=True)
        except Exception as exc:
            print(f"  AVISO: Understat equipos fallo ({exc})", flush=True)

    con = sqlite3.connect(args.db)
    try:
        existing = con.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='team_season'"
        ).fetchone()
        if existing:
            for league, season in df[["league", "season"]].drop_duplicates().itertuples(index=False):
                con.execute("DELETE FROM team_season WHERE league=? AND season=?", (league, season))
            con.commit()
            old = pd.read_sql("SELECT * FROM team_season", con)
            df = pd.concat([old, df], ignore_index=True)
        df.to_sql("team_season", con, if_exists="replace", index=False)
        con.execute("CREATE INDEX IF NOT EXISTS ix_ts_ls ON team_season(league, season)")
        con.commit()
    finally:
        con.close()
    print(f"OK: {len(df)} filas en team_season")


if __name__ == "__main__":
    main()

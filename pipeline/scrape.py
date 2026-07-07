"""Descarga estadisticas de jugadores por temporada desde FBref y las guarda en SQLite.

Uso:
    python scrape.py                                # Big 5, temporada 2025-2026
    python scrape.py --seasons 2024-2025 2025-2026  # varias temporadas
    python scrape.py --leagues "ENG-Premier League" # una liga concreta

Las ligas disponibles son las que soporta soccerdata para FBref. Se pueden
anadir mas ligas creando C:/Users/<user>/soccerdata/config/league_dict.json
(ver docs de soccerdata).
"""

import argparse
import re
import sqlite3
import sys
import unicodedata
from pathlib import Path

import pandas as pd

from fbref_ext import FBrefExt

DB_PATH = Path(__file__).resolve().parent.parent / "data" / "scouter.db"

# Ligas de temporada cruzada (ago-may). MLS va aparte (ano natural):
#   python scrape.py --leagues USA-MLS --seasons 2024 2025 2026
ALL_LEAGUES = [
    "Big 5 European Leagues Combined",
    "ENG-Championship",
    "ESP-Segunda División",
    "ITA-Serie B",
    "GER-2. Bundesliga",
    "FRA-Ligue 2",
    "POR-Primeira Liga",
    "NED-Eredivisie",
    "BEL-Pro League",
    "TUR-Süper Lig",
    "MEX-Liga MX",
    "KSA-Saudi Pro League",
]

# stat_type de FBref -> prefijo corto para las columnas.
# En 2026 FBref retiro los datos avanzados de Opta (las tablas de passing,
# possession, defense, gca y keeper_adv existen pero vacias), asi que por
# defecto solo se descargan los tipos basicos. --advanced los reactiva.
STAT_TYPES = {
    "standard": "std",
    "shooting": "shoot",
    "playing_time": "ptime",
    "misc": "misc",
    "keeper": "gk",
}

STAT_TYPES_ADVANCED = {
    "passing": "pass",
    "passing_types": "ptype",
    "goal_shot_creation": "gsc",
    "defense": "def",
    "possession": "poss",
    "keeper_adv": "gkadv",
}

IDENTITY_COLS = {"nation", "pos", "age", "born"}


def slugify(text: str) -> str:
    text = unicodedata.normalize("NFKD", str(text)).encode("ascii", "ignore").decode()
    text = re.sub(r"[^a-zA-Z0-9]+", "-", text.lower()).strip("-")
    return text


def clean_col(stat_prefix: str, group: str, col: str) -> str:
    parts = [p for p in (group, col) if p and not p.startswith("Unnamed")]
    name = "_".join(parts)
    name = (
        name.replace("%", "_pct")
        .replace("+/-", "_plusminus")
        .replace("+", "_plus_")
        .replace("/", "_per_")
        .replace("-", "_")
        .replace("#", "num_")
        .replace(":", "")
        .replace("(", "")
        .replace(")", "")
    )
    name = re.sub(r"[^0-9a-zA-Z_]+", "_", name.strip().lower())
    name = re.sub(r"_+", "_", name).strip("_")
    return f"{stat_prefix}_{name}"


def flatten(df: pd.DataFrame, stat_prefix: str, keep_identity: bool) -> pd.DataFrame:
    out = {}
    for col in df.columns:
        group, sub = (col if isinstance(col, tuple) else ("", col))
        flat_plain = sub if sub else group
        if flat_plain in IDENTITY_COLS or group in IDENTITY_COLS:
            if keep_identity:
                out[flat_plain if flat_plain in IDENTITY_COLS else group] = df[col]
            continue
        out[clean_col(stat_prefix, group, sub)] = df[col]
    return pd.DataFrame(out, index=df.index)


def parse_age(value) -> float | None:
    """FBref usa '24-123' (anos-dias), '24' o un numero. Devuelve anos con decimales."""
    if pd.isna(value):
        return None
    if isinstance(value, (int, float)):
        return round(float(value), 2)
    m = re.match(r"^(\d+)(?:-(\d+))?$", str(value).strip())
    if not m:
        return None
    years = int(m.group(1))
    days = int(m.group(2) or 0)
    return round(years + days / 365.0, 2)


def scrape(leagues: list[str] | str, seasons: list[str], advanced: bool = False) -> pd.DataFrame:
    fbref = FBrefExt(leagues=leagues, seasons=seasons)
    stat_types = {**STAT_TYPES, **STAT_TYPES_ADVANCED} if advanced else STAT_TYPES
    merged: pd.DataFrame | None = None
    for stat_type, prefix in stat_types.items():
        print(f"  -> {stat_type} ...", flush=True)
        try:
            raw = fbref.read_player_season_stats_ext(stat_type)
        except Exception as exc:  # algunas ligas no tienen stats avanzadas
            print(f"     AVISO: {stat_type} no disponible ({exc})", flush=True)
            continue
        flat = flatten(raw, prefix, keep_identity=merged is None)
        # jugadores repetidos en el mismo equipo (raro, pero pasa): quedarse con el primero
        flat = flat[~flat.index.duplicated(keep="first")]
        merged = flat if merged is None else merged.join(flat, how="outer")
    if merged is None:
        raise RuntimeError("No se pudo descargar ningun stat_type")
    return merged


UNDERSTAT_LEAGUES = [
    "ENG-Premier League",
    "ESP-La Liga",
    "GER-Bundesliga",
    "ITA-Serie A",
    "FRA-Ligue 1",
]

USTAT_COLS = {
    "xg": "ustat_xg",
    "np_xg": "ustat_npxg",
    "xa": "ustat_xa",
    "np_goals": "ustat_npg",
    "shots": "ustat_shots",
    "key_passes": "ustat_key_passes",
    "xg_chain": "ustat_xg_chain",
    "xg_buildup": "ustat_xg_buildup",
}


def norm_name(name: str) -> str:
    s = unicodedata.normalize("NFKD", str(name)).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z]", "", s.lower())


def add_understat(df: pd.DataFrame, seasons: list[str]) -> pd.DataFrame:
    """Anade xG/xA de Understat (FBref ya no publica xG en 2025-26)."""
    import soccerdata as sd

    leagues = sorted(set(df["league"]) & set(UNDERSTAT_LEAGUES))
    if not leagues:
        print("  (ninguna liga con cobertura Understat, se omite xG)")
        return df
    print(f"  -> Understat xG para {leagues} ...", flush=True)
    us = sd.Understat(leagues=leagues, seasons=seasons)
    u = us.read_player_season_stats().reset_index()
    u["nname"] = u["player"].map(norm_name)

    # clave exacta: liga+temporada+equipo+nombre; alternativa sin equipo si es unica
    exact = {}
    by_team: dict = {}
    for _, r in u.iterrows():
        exact[(r["league"], r["season"], r["team"], r["nname"])] = r
        by_team.setdefault((r["league"], r["season"], r["team"]), []).append(r)
    by_name: dict = {}
    for _, r in u.iterrows():
        k = (r["league"], r["season"], r["nname"])
        by_name[k] = None if k in by_name else r  # None = ambiguo

    def last_name_match(row, nname):
        """Ultimo recurso: apellido contenido en el nombre, dentro del mismo equipo."""
        last = norm_name(str(row["player"]).split()[-1])
        if len(last) < 4:
            return None
        cands = [
            r
            for r in by_team.get((row["league"], row["season"], row["team"]), [])
            if last in r["nname"] or r["nname"] in nname
        ]
        return cands[0] if len(cands) == 1 else None

    matched = 0
    new_cols: dict[str, list] = {c: [] for c in USTAT_COLS.values()}
    for _, row in df.iterrows():
        nname = norm_name(row["player"])
        r = exact.get((row["league"], row["season"], row["team"], nname))
        if r is None:
            r = by_name.get((row["league"], row["season"], nname))
        if r is None:
            r = last_name_match(row, nname)
        for src, dst in USTAT_COLS.items():
            new_cols[dst].append(float(r[src]) if r is not None and pd.notna(r[src]) else None)
        if r is not None:
            matched += 1
    for dst, values in new_cols.items():
        df[dst] = values
    print(f"     cruzados {matched}/{len(df)} jugadores con Understat")
    return df


def add_sofascore(df: pd.DataFrame, seasons: list[str]) -> pd.DataFrame:
    """Anade ~58 metricas de Sofascore (duelos, regates, big chances, rating...)."""
    import sofascore as sofa

    leagues = sorted(set(df["league"]) & set(sofa.LEAGUE_IDS))
    if not leagues:
        print("  (ninguna liga con cobertura Sofascore)")
        return df

    season_keys = sorted(set(df["season"]))
    records: list[dict] = []
    for season_key in season_keys:
        for league in leagues:
            print(f"  -> Sofascore {league} {season_key} ...", flush=True)
            try:
                recs = sofa.fetch_league_season(league, season_key)
            except Exception as exc:
                print(f"     AVISO: fallo ({exc})", flush=True)
                continue
            for r in recs:
                r["season"] = season_key
            records.extend(recs)
    if not records:
        return df

    by_name: dict = {}
    by_league: dict = {}
    for r in records:
        by_name_key = (r["league"], r["season"], r["nname"])
        by_name[by_name_key] = None if by_name_key in by_name else r
        by_league.setdefault((r["league"], r["season"]), []).append(r)

    def lookup(row):
        nname = norm_name(row["player"])
        r = by_name.get((row["league"], row["season"], nname))
        if r is not None:
            return r
        last = norm_name(str(row["player"]).split()[-1])
        if len(last) < 4:
            return None
        cands = [
            c
            for c in by_league.get((row["league"], row["season"]), [])
            if last in c["nname"] or c["nname"] in nname
        ]
        return cands[0] if len(cands) == 1 else None

    matched = 0
    sofa_cols = list(sofa.SOFA_COLS.values())
    new_cols: dict[str, list] = {c: [] for c in sofa_cols}
    for _, row in df.iterrows():
        r = lookup(row)
        for c in sofa_cols:
            v = r.get(c) if r is not None else None
            new_cols[c].append(float(v) if v is not None else None)
        if r is not None:
            matched += 1
    for c, values in new_cols.items():
        df[c] = values
    print(f"     cruzados {matched}/{len(df)} jugadores con Sofascore")
    return df


TM_COLS = ["tm_position", "tm_value_eur", "tm_contract_until", "tm_height_cm", "tm_foot"]


def add_transfermarkt(df: pd.DataFrame) -> pd.DataFrame:
    """Anade valor de mercado, contrato y posicion detallada de Transfermarkt.

    Solo para la temporada mas reciente de cada liga (el valor es el actual).
    """
    import transfermarkt as tm

    for c in TM_COLS:
        df[c] = None

    leagues = sorted(set(df["league"]) & set(tm.LEAGUE_CODES))
    if not leagues:
        print("  (ninguna liga con cobertura Transfermarkt)")
        return df

    # plantillas ACTUALES de todas las ligas -> directorio global de jugadores
    # (asi se captan tambien los traspasos entre ligas)
    records: list[dict] = []
    for league in leagues:
        print(f"  -> Transfermarkt {league} ...", flush=True)
        try:
            records.extend(tm.fetch_league(league))
        except Exception as exc:
            print(f"     AVISO: fallo ({exc})", flush=True)
    if not records:
        return df

    by_name: dict = {}
    by_league: dict = {}
    for r in records:
        k = r["nname"]
        by_name[k] = None if k in by_name else r
        by_league.setdefault(r["league"], []).append(r)

    def lookup(player: str, league: str):
        nname = tm.norm_name(player)
        r = by_name.get(nname)
        if r is not None:
            return r
        last = tm.norm_name(str(player).split()[-1])
        if len(last) < 4:
            return None
        cands = [c for c in by_league.get(league, []) if last in c["nname"] or c["nname"] in nname]
        return cands[0] if len(cands) == 1 else None

    matched = total = 0
    for league in leagues:
        target_season = max(df.loc[df["league"] == league, "season"])
        mask = (df["league"] == league) & (df["season"] == target_season)
        for idx in df.index[mask]:
            total += 1
            r = lookup(df.at[idx, "player"], league)
            if r is None:
                continue
            for c in TM_COLS:
                df.at[idx, c] = r[c]
            matched += 1
    print(f"     cruzados {matched}/{total} jugadores con TM", flush=True)
    return df


def finalize(df: pd.DataFrame) -> pd.DataFrame:
    df["age_years"] = df["age"].map(parse_age)
    df["pos_group"] = df["pos"].fillna("").astype(str).str.split(",").str[0].str.strip()
    df["player_key"] = [
        f"{slugify(p)}-{int(b) if pd.notna(b) and str(b).strip() not in ('', 'nan') else 'x'}"
        for p, b in zip(df["player"], df["born"])
    ]
    df["minutes"] = pd.to_numeric(df.get("std_playing_time_min"), errors="coerce")
    df["nineties"] = pd.to_numeric(df.get("std_playing_time_90s"), errors="coerce")
    return df


def save(df: pd.DataFrame, db_path: Path, rebuild: bool = False) -> None:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(db_path)
    try:
        if rebuild:
            con.execute("DROP TABLE IF EXISTS player_season")
            con.commit()
        pairs = df[["league", "season"]].drop_duplicates().itertuples(index=False)
        existing = con.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='player_season'"
        ).fetchone()
        if existing:
            con.execute("DELETE FROM player_season WHERE league IS NULL")
            for league, season in pairs:
                con.execute(
                    "DELETE FROM player_season WHERE league=? AND season=?",
                    (league, season),
                )
            con.commit()
            old = pd.read_sql("SELECT * FROM player_season", con)
            df = pd.concat([old, df], ignore_index=True)
        df.to_sql("player_season", con, if_exists="replace", index=False)
        con.execute("CREATE INDEX IF NOT EXISTS ix_ps_league_season ON player_season(league, season)")
        con.execute("CREATE INDEX IF NOT EXISTS ix_ps_player_key ON player_season(player_key)")
        con.execute("CREATE INDEX IF NOT EXISTS ix_ps_pos ON player_season(pos_group)")
        con.execute(
            "CREATE TABLE IF NOT EXISTS shortlist ("
            " id INTEGER PRIMARY KEY AUTOINCREMENT,"
            " name TEXT NOT NULL DEFAULT 'General',"
            " player_key TEXT NOT NULL,"
            " note TEXT,"
            " created_at TEXT DEFAULT CURRENT_TIMESTAMP,"
            " UNIQUE(name, player_key))"
        )
        con.commit()
    finally:
        con.close()


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--leagues", nargs="+", default=["Big 5 European Leagues Combined"])
    ap.add_argument("--seasons", nargs="+", default=["2025-2026"])
    ap.add_argument("--db", default=str(DB_PATH))
    ap.add_argument("--rebuild", action="store_true", help="regenera la tabla desde cero")
    ap.add_argument("--advanced", action="store_true", help="incluye stat types avanzados de FBref (vacios desde 2026)")
    ap.add_argument("--no-tm", action="store_true", help="omite Transfermarkt")
    args = ap.parse_args()

    if args.leagues == ["ALL"]:
        args.leagues = ALL_LEAGUES
    if args.seasons == ["AUTO"]:
        # temporada en curso: jul-dic -> ano actual/ano+1; ene-jun -> ano-1/actual
        import datetime

        today = datetime.date.today()
        start = today.year if today.month >= 7 else today.year - 1
        if args.leagues == ["USA-MLS"]:
            args.seasons = [str(today.year)]
        else:
            args.seasons = [f"{start}-{start + 1}"]
    leagues = args.leagues[0] if len(args.leagues) == 1 else args.leagues
    print(f"Descargando {args.leagues} | temporadas {args.seasons}", flush=True)
    df = scrape(leagues, args.seasons, advanced=args.advanced)
    df = df.reset_index()
    try:
        df = add_understat(df, args.seasons)
    except Exception as exc:
        print(f"  AVISO: Understat fallo, se continua sin xG ({exc})")
    try:
        df = add_sofascore(df, args.seasons)
    except Exception as exc:
        print(f"  AVISO: Sofascore fallo, se continua sin sus metricas ({exc})")
    if not args.no_tm:
        try:
            df = add_transfermarkt(df)
        except Exception as exc:
            print(f"  AVISO: Transfermarkt fallo, se continua sin valores ({exc})")
    df = finalize(df)
    save(df, Path(args.db), rebuild=args.rebuild)
    print(f"\nOK: {len(df)} filas de jugador-equipo-temporada, {len(df.columns)} columnas")
    print(f"DB: {args.db}")


if __name__ == "__main__":
    main()

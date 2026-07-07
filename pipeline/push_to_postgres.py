"""Sincroniza la base de datos local SQLite -> Postgres.

Sirve para dos cosas:
  1. Migración inicial de los datos ya scrapeados.
  2. Push recurrente tras cada actualización (lo llama update.cmd).

El scraper escribe siempre a SQLite local (probado y estable); este script
sube player_season y team_season a Postgres con los tipos correctos (columnas
numéricas como double precision, para que la web pueda hacer CAST y ordenar).

La tabla `shortlist` NO se toca: es data de usuario que vive solo en Postgres,
gestionada por la web. Aquí solo se garantiza que exista.

Uso:
    set DATABASE_URL=postgresql://user:pass@host:5432/db
    python push_to_postgres.py
"""

import os
import sqlite3
import sys
from pathlib import Path

import pandas as pd
from sqlalchemy import Double, Text, create_engine, text

SQLITE_PATH = Path(__file__).resolve().parent.parent / "data" / "scouter.db"

# Columnas que deben quedarse como texto; el resto -> numérico (double).
TEXT_COLS = {
    "league", "season", "team", "player", "player_key",
    "nation", "pos", "age", "pos_group",
    "tm_position", "tm_foot", "tm_contract_until",
}


def normalize_url(url: str) -> str:
    # SQLAlchemy exige el prefijo postgresql:// (Railway a veces da postgres://)
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql://", 1)
    # Railway (postgres-ssl) exige SSL en conexiones externas; si conectamos a
    # un host remoto y no se especifica sslmode, forzamos require.
    host_is_remote = "localhost" not in url and "127.0.0.1" not in url
    if host_is_remote and "sslmode=" not in url:
        url += ("&" if "?" in url else "?") + "sslmode=require"
    return url


def load_table(con: sqlite3.Connection, table: str) -> pd.DataFrame | None:
    exists = con.execute(
        "SELECT name FROM sqlite_master WHERE type='table' AND name=?", (table,)
    ).fetchone()
    if not exists:
        return None
    return pd.read_sql(f"SELECT * FROM {table}", con)


def typed_df(df: pd.DataFrame) -> tuple[pd.DataFrame, dict]:
    """Coacciona columnas no-texto a numérico y devuelve el mapa de dtypes SQL."""
    dtype: dict = {}
    for col in df.columns:
        if col in TEXT_COLS:
            df[col] = df[col].astype("object").where(df[col].notna(), None)
            dtype[col] = Text()
        else:
            df[col] = pd.to_numeric(df[col], errors="coerce")
            dtype[col] = Double()
    return df, dtype


def push_table(engine, df: pd.DataFrame, table: str) -> None:
    df, dtype = typed_df(df)
    df.to_sql(
        table, engine, if_exists="replace", index=False, dtype=dtype, chunksize=5000,
        method="multi",
    )
    print(f"  {table}: {len(df)} filas escritas")


def ensure_indexes_and_shortlist(engine) -> None:
    stmts = [
        "CREATE INDEX IF NOT EXISTS ix_ps_league_season ON player_season(league, season)",
        "CREATE INDEX IF NOT EXISTS ix_ps_player_key ON player_season(player_key)",
        "CREATE INDEX IF NOT EXISTS ix_ps_pos ON player_season(pos_group)",
        "CREATE INDEX IF NOT EXISTS ix_ps_season ON player_season(season)",
        "CREATE INDEX IF NOT EXISTS ix_ts_ls ON team_season(league, season)",
        # shortlist: data de usuario, gestionada por la web. Solo garantizar que exista.
        """CREATE TABLE IF NOT EXISTS shortlist (
             id SERIAL PRIMARY KEY,
             name TEXT NOT NULL DEFAULT 'General',
             player_key TEXT NOT NULL,
             note TEXT,
             created_at TIMESTAMPTZ DEFAULT NOW(),
             UNIQUE (name, player_key)
           )""",
    ]
    with engine.begin() as conn:
        for s in stmts:
            conn.execute(text(s))


def main() -> None:
    url = os.environ.get("DATABASE_URL")
    if not url:
        print("DATABASE_URL no definida: se omite el push a Postgres.")
        return
    engine = create_engine(normalize_url(url), pool_pre_ping=True)

    con = sqlite3.connect(SQLITE_PATH)
    try:
        print(f"Sincronizando {SQLITE_PATH} -> Postgres")
        for table in ("player_season", "team_season"):
            df = load_table(con, table)
            if df is None:
                print(f"  {table}: no existe en SQLite, se omite")
                continue
            push_table(engine, df, table)
    finally:
        con.close()

    ensure_indexes_and_shortlist(engine)
    print("OK: Postgres actualizado.")


if __name__ == "__main__":
    main()

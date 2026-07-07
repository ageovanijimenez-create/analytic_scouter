"""Descarga estadisticas de jugador por temporada desde el API no oficial de
Sofascore (~58 metricas: duelos, regates, big chances, rating...).

Uso interno/prototipo. Cachea las respuestas JSON en data/cache_sofascore/.
"""

import json
import re
import time
import unicodedata
from pathlib import Path

from curl_cffi import requests

CACHE_DIR = Path(__file__).resolve().parent.parent / "data" / "cache_sofascore"

# league key (como en FBref) -> unique-tournament id de Sofascore
# Liga MX no esta: Sofascore la parte en Apertura/Clausura (ids 11620/11621)
LEAGUE_IDS = {
    "ENG-Premier League": 17,
    "ESP-La Liga": 8,
    "ITA-Serie A": 23,
    "GER-Bundesliga": 35,
    "FRA-Ligue 1": 34,
    "ENG-Championship": 18,
    "ESP-Segunda División": 54,
    "ITA-Serie B": 53,
    "GER-2. Bundesliga": 44,
    "FRA-Ligue 2": 182,
    "POR-Primeira Liga": 238,
    "NED-Eredivisie": 37,
    "BEL-Pro League": 38,
    "TUR-Süper Lig": 52,
    "USA-MLS": 242,
    "KSA-Saudi Pro League": 955,
}

FIELDS = [
    "rating", "goals", "assists", "expectedGoals", "expectedAssists",
    "goalsAssistsSum", "penaltyGoals", "bigChancesCreated", "bigChancesMissed",
    "keyPasses", "accuratePasses", "accuratePassesPercentage", "totalPasses",
    "accurateLongBalls", "accurateLongBallsPercentage", "accurateCrosses",
    "accurateCrossesPercentage", "passToAssist",
    "successfulDribbles", "successfulDribblesPercentage",
    "tackles", "interceptions", "clearances", "blockedShots",
    "aerialDuelsWon", "aerialDuelsWonPercentage",
    "groundDuelsWon", "groundDuelsWonPercentage",
    "totalDuelsWon", "totalDuelsWonPercentage",
    "fouls", "wasFouled", "dispossessed", "possessionLost", "offsides",
    "yellowCards", "redCards", "minutesPlayed", "appearances", "matchesStarted",
    "totalShots", "shotsOnTarget", "hitWoodwork",
    "errorLeadToGoal", "errorLeadToShot", "penaltyWon", "penaltyConceded", "ownGoals",
    "saves", "cleanSheet", "penaltyFaced", "penaltySave", "goalsConceded",
    "savedShotsFromInsideTheBox", "highClaims", "punches", "runsOut", "successfulRunsOut",
]


def snake(name: str) -> str:
    s = re.sub(r"(?<!^)(?=[A-Z])", "_", name).lower()
    return f"sofa_{s}"


SOFA_COLS = {f: snake(f) for f in FIELDS}


def season_year(season_key: str) -> str:
    """'2526' -> '25/26'; '2026' (ano natural, p. ej. MLS) -> '2026'."""
    a, b = int(season_key[:2]), int(season_key[2:])
    if b == a + 1:
        return f"{season_key[:2]}/{season_key[2:]}"
    return season_key  # temporada de ano natural


def _get(session, url: str, cache_file: Path):
    if cache_file.exists():
        return json.loads(cache_file.read_text(encoding="utf-8"))
    r = session.get(url, timeout=30)
    r.raise_for_status()
    data = r.json()
    cache_file.parent.mkdir(parents=True, exist_ok=True)
    cache_file.write_text(json.dumps(data), encoding="utf-8")
    time.sleep(1.5)  # ser amable con el API
    return data


def fetch_league_season(league: str, season_key: str) -> list[dict]:
    """Devuelve [{player, team, nname, sofa_*...}] para una liga-temporada."""
    ut_id = LEAGUE_IDS[league]
    session = requests.Session(impersonate="chrome")
    lslug = re.sub(r"[^A-Za-z0-9]+", "_", league)

    seasons = _get(
        session,
        f"https://api.sofascore.com/api/v1/unique-tournament/{ut_id}/seasons",
        CACHE_DIR / f"seasons_{ut_id}.json",
    )["seasons"]
    target = season_year(season_key)
    match = [s for s in seasons if s["year"] == target]
    if not match:
        raise ValueError(f"Sofascore no tiene temporada {target} para {league}")
    sid = match[0]["id"]

    out: list[dict] = []
    offset, page, pages = 0, 0, 1
    while page < pages:
        url = (
            f"https://api.sofascore.com/api/v1/unique-tournament/{ut_id}/season/{sid}"
            f"/statistics?limit=100&offset={offset}&accumulation=total"
            f"&order=-minutesPlayed&fields={','.join(FIELDS)}"
        )
        data = _get(session, url, CACHE_DIR / f"stats_{lslug}_{season_key}_{offset}.json")
        pages = data.get("pages", 1)
        for item in data.get("results", []):
            rec = {
                "league": league,
                "player": item["player"]["name"],
                "team": item["team"]["name"],
                "nname": norm_name(item["player"]["name"]),
            }
            for f, col in SOFA_COLS.items():
                rec[col] = item.get(f)
            out.append(rec)
        page += 1
        offset += 100
    return out


def norm_name(name: str) -> str:
    s = unicodedata.normalize("NFKD", str(name)).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z]", "", s.lower())

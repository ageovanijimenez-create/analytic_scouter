"""Scraper de Transfermarkt: valor de mercado, contrato, posicion detallada,
pie y altura por jugador (plantillas detalladas /kader/plus/1).

Uso interno/prototipo. Cachea el HTML en data/cache_transfermarkt/.
"""

import re
import time
import unicodedata
from pathlib import Path

from curl_cffi import requests
from lxml import html as lxml_html

CACHE_DIR = Path(__file__).resolve().parent.parent / "data" / "cache_transfermarkt"
BASE = "https://www.transfermarkt.com"

# league key -> codigo de competicion en Transfermarkt
LEAGUE_CODES = {
    "ENG-Premier League": "GB1",
    "ESP-La Liga": "ES1",
    "ITA-Serie A": "IT1",
    "GER-Bundesliga": "L1",
    "FRA-Ligue 1": "FR1",
    "ENG-Championship": "GB2",
    "ESP-Segunda División": "ES2",
    "ITA-Serie B": "IT2",
    "GER-2. Bundesliga": "L2",
    "FRA-Ligue 2": "FR2",
    "POR-Primeira Liga": "PO1",
    "NED-Eredivisie": "NL1",
    "BEL-Pro League": "BE1",
    "TUR-Süper Lig": "TR1",
    "USA-MLS": "MLS1",
    "MEX-Liga MX": "MEXA",
    "KSA-Saudi Pro League": "SA1",
}

# posicion de TM (ingles) -> etiqueta en espanol
POSITION_ES = {
    "Goalkeeper": "Portero",
    "Sweeper": "Líbero",
    "Centre-Back": "Central",
    "Left-Back": "Lateral izquierdo",
    "Right-Back": "Lateral derecho",
    "Defensive Midfield": "Pivote",
    "Central Midfield": "Mediocentro",
    "Attacking Midfield": "Mediapunta",
    "Left Midfield": "Interior izquierdo",
    "Right Midfield": "Interior derecho",
    "Left Winger": "Extremo izquierdo",
    "Right Winger": "Extremo derecho",
    "Second Striker": "Segundo delantero",
    "Centre-Forward": "Delantero centro",
    "Striker": "Delantero centro",
    "Defender": "Defensa",
    "Midfield": "Centrocampista",
    "Attack": "Delantero",
}


def norm_name(name: str) -> str:
    s = unicodedata.normalize("NFKD", str(name)).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z]", "", s.lower())


def week_stamp() -> str:
    """Sello semanal para la cache (los valores de mercado cambian)."""
    import datetime

    now = datetime.date.today()
    iso = now.isocalendar()
    return f"{iso[0]}w{iso[1]:02d}"


def _get_html(session, url: str, cache_file: Path) -> str:
    if cache_file.exists():
        return cache_file.read_text(encoding="utf-8")
    r = session.get(url, timeout=30)
    r.raise_for_status()
    cache_file.parent.mkdir(parents=True, exist_ok=True)
    cache_file.write_text(r.text, encoding="utf-8")
    time.sleep(1.5)
    return r.text


def parse_value(text: str) -> float | None:
    """'€30.00m' -> 30000000; '€500k' -> 500000."""
    m = re.search(r"€([\d.]+)(m|k)?", text.replace(",", "."))
    if not m:
        return None
    v = float(m.group(1))
    unit = m.group(2)
    return v * (1_000_000 if unit == "m" else 1_000 if unit == "k" else 1)


def parse_club_squad(html_text: str, league: str, team: str) -> list[dict]:
    tree = lxml_html.fromstring(html_text)
    out = []
    for row in tree.xpath("//table[@class='items']/tbody/tr[td]"):
        name_links = row.xpath(".//table[@class='inline-table']//td[@class='hauptlink']/a")
        if not name_links:
            continue
        player = name_links[0].text_content().strip()
        if not player:
            continue

        # posicion: segunda fila de la tabla anidada de la celda del jugador
        pos_cells = row.xpath(".//table[@class='inline-table']//tr[2]/td")
        tm_pos = pos_cells[0].text_content().strip() if pos_cells else None

        zentriert = [td.text_content().strip() for td in row.xpath("./td[@class='zentriert']")]

        height_cm = None
        foot = None
        dates = []
        for t in zentriert:
            if re.match(r"^\d,\d\d\s*m$", t):
                height_cm = int(round(float(t.replace(",", ".").replace("m", "").strip()) * 100))
            elif t.lower() in ("right", "left", "both"):
                foot = {"right": "diestro", "left": "zurdo", "both": "ambidiestro"}[t.lower()]
            elif re.match(r"^\d{2}/\d{2}/\d{4}$", t):
                dates.append(t)
        # fechas sin "(edad)": [fichado, fin de contrato] -> la ultima es el contrato
        contract = None
        if dates:
            d, m_, y = dates[-1].split("/")
            contract = f"{y}-{m_}-{d}"  # ISO, ordenable

        value_cells = row.xpath(".//td[contains(@class,'rechts')]//a")
        value = parse_value(value_cells[0].text_content()) if value_cells else None

        out.append(
            {
                "league": league,
                "team": team,
                "player": player,
                "nname": norm_name(player),
                "tm_position": POSITION_ES.get(tm_pos, tm_pos),
                "tm_value_eur": value,
                "tm_contract_until": contract,
                "tm_height_cm": height_cm,
                "tm_foot": foot,
            }
        )
    return out


def fetch_league(league: str) -> list[dict]:
    """Plantillas ACTUALES de la liga (contrato y valor vigentes)."""
    code = LEAGUE_CODES[league]
    stamp = week_stamp()
    session = requests.Session(impersonate="chrome")

    league_url = f"{BASE}/-/startseite/wettbewerb/{code}"
    html_text = _get_html(session, league_url, CACHE_DIR / f"league_{code}_{stamp}.html")
    tree = lxml_html.fromstring(html_text)

    clubs: dict[str, tuple[str, str]] = {}
    for a in tree.xpath("//table[@class='items']//td[contains(@class,'hauptlink')]//a[contains(@href,'/startseite/verein/')]"):
        m = re.search(r"/([^/]+)/startseite/verein/(\d+)", a.get("href", ""))
        if m:
            name = a.get("title") or a.text_content().strip()
            if name:
                clubs[m.group(2)] = (m.group(1), name)

    out: list[dict] = []
    for club_id, (slug, name) in clubs.items():
        squad_url = f"{BASE}/{slug}/kader/verein/{club_id}/plus/1"
        try:
            squad_html = _get_html(
                session, squad_url, CACHE_DIR / f"squad_{code}_{club_id}_{stamp}.html"
            )
            out.extend(parse_club_squad(squad_html, league, name))
        except Exception as exc:
            print(f"     AVISO TM: {name} fallo ({exc})", flush=True)
    return out

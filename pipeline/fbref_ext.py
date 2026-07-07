"""Extension de soccerdata.FBref con los stat_type avanzados que la version
1.9.0 elimino de la lista (passing, defense, possession, gca, keeper_adv...).

La logica de descarga/parseo es identica a FBref.read_player_season_stats;
solo cambia el mapeo stat_type -> (pagina, id de tabla).
"""

from lxml import etree, html
import pandas as pd

from soccerdata.fbref import (
    BIG_FIVE_DICT,
    FBREF_API,
    FBref,
    _concat,
    _fix_nation_col,
    _parse_table,
)
from soccerdata._common import standardize_colnames
from soccerdata._config import TEAMNAME_REPLACEMENTS

# FBref ha renombrado alguna liga (p. ej. "Fußball-Bundesliga" -> "Bundesliga");
# ampliamos el diccionario y dejamos pasar los valores no reconocidos tal cual.
BIG5_MAP = {
    **BIG_FIVE_DICT,
    "Bundesliga": "GER-Bundesliga",
}


def map_big5(comp: str) -> str:
    return BIG5_MAP.get(comp, comp)


# stat_type -> (segmento de URL, sufijo del id de la tabla)
PLAYER_STAT_PAGES = {
    "standard": ("stats", "standard"),
    "keeper": ("keepers", "keeper"),
    "keeper_adv": ("keepersadv", "keeper_adv"),
    "shooting": ("shooting", "shooting"),
    "passing": ("passing", "passing"),
    "passing_types": ("passing_types", "passing_types"),
    "goal_shot_creation": ("gca", "gca"),
    "defense": ("defense", "defense"),
    "possession": ("possession", "possession"),
    "playing_time": ("playingtime", "playing_time"),
    "misc": ("misc", "misc"),
}


class FBrefExt(FBref):
    @classmethod
    def _all_leagues(cls) -> dict:
        # soccerdata resuelve las ligas validas por cls.__name__; delegamos en
        # FBref para que la subclase vea las mismas ligas (incluido league_dict.json)
        return FBref._all_leagues()

    def read_player_season_stats_ext(self, stat_type: str) -> pd.DataFrame:
        if stat_type not in PLAYER_STAT_PAGES:
            raise ValueError(f"stat_type debe ser uno de {list(PLAYER_STAT_PAGES)}")
        page, table_id = PLAYER_STAT_PAGES[stat_type]
        filemask = "players_{}_{}_{}.html"

        seasons = self.read_seasons()
        players = []
        for (lkey, skey), season in seasons.iterrows():
            big_five = lkey == "Big 5 European Leagues Combined"
            filepath = self.data_dir / filemask.format(lkey, skey, stat_type)
            url = (
                FBREF_API
                + "/".join(season.url.split("/")[:-1])
                + f"/{page}"
                + ("/players/" if big_five else "/")
                + season.url.split("/")[-1]
            )
            reader = self.get(url, filepath)
            tree = html.parse(reader)
            for elem in tree.xpath("//td[@data-stat='comp_level']//span"):
                elem.getparent().remove(elem)
            if big_five:
                (html_table,) = tree.xpath(f"//table[@id='stats_{table_id}']")
                df_table = _parse_table(html_table)
                df_table[("Unnamed: league", "league")] = (
                    df_table.xs("Comp", axis=1, level=1).squeeze().map(map_big5)
                )
                df_table[("Unnamed: season", "season")] = skey
                df_table.drop("Comp", axis=1, level=1, inplace=True)
            else:
                (el,) = tree.xpath(f"//comment()[contains(.,'div_stats_{table_id}')]")
                parser = etree.HTMLParser(recover=True)
                (html_table,) = etree.fromstring(el.text, parser).xpath(
                    f"//table[contains(@id, 'stats_{table_id}')]"
                )
                df_table = _parse_table(html_table)
                df_table[("Unnamed: league", "league")] = lkey
                df_table[("Unnamed: season", "season")] = skey
            df_table = _fix_nation_col(df_table)
            players.append(df_table)

        df = _concat(players, key=["league", "season"])
        df = df[df.Player != "Player"]
        for drop_col in ("Matches", "Rk"):
            if drop_col in df.columns.get_level_values(0):
                df = df.drop(drop_col, axis=1, level=0)
        return (
            df.rename(columns={"Squad": "team"})
            .replace({"team": TEAMNAME_REPLACEMENTS})
            .pipe(standardize_colnames, cols=["Player", "Nation", "Pos", "Age", "Born"])
            .set_index(["league", "season", "team", "player"])
            .sort_index()
        )

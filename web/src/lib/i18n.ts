import { cookies } from "next/headers";

export type Locale = "es" | "en";
export const LOCALES: Locale[] = ["es", "en"];
export const LOCALE_COOKIE = "lang";

/** Lee el idioma de la cookie (por defecto español). */
export async function getLocale(): Promise<Locale> {
  const c = await cookies();
  const v = c.get(LOCALE_COOKIE)?.value;
  return v === "en" ? "en" : "es";
}

type Dict = Record<string, string>;

const ES: Dict = {
  // marca / nav
  nav_home: "Inicio",
  nav_players: "Jugadores",
  nav_teams: "Equipos",
  nav_compare: "Comparador",
  nav_shortlist: "Shortlist",
  footer: "Datos: FBref · Understat · Sofascore · Transfermarkt",

  // dashboard
  dash_title: "Panel de scouting",
  dash_subtitle: "datos FBref + Understat + Sofascore",
  dash_season: "Temporada",
  card_players: "Jugadores",
  card_teams: "Equipos",
  card_leagues: "Ligas",
  card_metrics: "Métricas por jugador",
  lb_top_scorers: "Máximos goleadores",
  lb_xg90: "xG por 90' (mín. 900')",
  lb_top_assists: "Máximos asistentes",
  lb_xa90: "xA por 90' (mín. 900')",
  btn_search_players: "Buscar jugadores →",
  btn_compare_players: "Comparar jugadores",

  // buscador
  search_title: "Buscador de jugadores",
  f_name_team: "Nombre o equipo…",
  f_all_leagues: "Todas las ligas",
  f_season: "Temporada",
  f_position: "Posición",
  f_position_exact: "Posición exacta",
  f_max_age: "Edad máx.",
  f_min_minutes: "Min. minutos",
  f_max_value: "Valor máx. (M€)",
  f_pct_metric1: "Percentil: métrica 1",
  f_pct_metric2: "Percentil: métrica 2",
  f_pct_min: "p. mín.",
  f_per90: "Por 90'",
  f_filter: "Filtrar",
  f_clear: "Limpiar",
  f_results: "resultados",
  f_pct_note: "Percentiles vs. misma posición y temporada, mín. 450'",
  col_summary: "Resumen (goles, xG, creación, rating)",
  col_attack: "Ataque",
  col_pass_creation: "Pase y creación",
  col_possession: "Posesión y duelos",
  col_defense: "Defensa",
  col_gk: "Portero",
  th_player: "Jugador",
  th_team: "Equipo",
  th_league: "Liga",
  th_pos: "Pos",
  th_age: "Edad",
  th_min: "Min",
  th_value: "Valor",
  no_results: "Sin resultados con estos filtros.",
  prev: "← Anterior",
  next: "Siguiente →",
  page_of: "Página {a} de {b}",

  // equipos
  teams_title: "Equipos",
  teams_empty: "Sin datos de equipos todavía.",
  th_pts: "Pts",
  th_xpts: "xPts",
  th_gf: "GF",
  th_ga: "GC",
  th_ppda: "PPDA",
  th_poss: "Pos%",

  // perfil
  p_position: "Posición",
  p_age: "Edad",
  p_nationality: "Nacionalidad",
  p_minutes: "Minutos",
  p_value: "Valor",
  p_contract_until: "Contrato hasta",
  p_foot: "Pie",
  p_height: "Altura",
  p_team_context: "Contexto del equipo",
  p_possession: "posesión",
  p_list_placeholder: "Lista (General)",
  p_note_placeholder: "Nota (opcional)",
  p_add_shortlist: "+ Shortlist",
  p_printable: "Informe imprimible →",
  p_radar: "Radar de percentiles",
  p_radar_note: "vs. {pos} de las 5 grandes ligas, misma temporada, mín. 450' ({n} jugadores). Métricas de volumen por 90'.",
  p_compare_link: "Comparar con otro jugador →",
  p_percentiles_by_cat: "Percentiles por categoría",
  p_similar: "Jugadores similares",
  p_similar_note: "Distancia entre perfiles de percentiles ({pos}, temporada {season}, todas las ligas).",
  p_years: "años",
  p_history: "Historial (equipos y temporadas)",
  p_th_season: "Temporada",
  p_th_goals: "Goles",
  p_th_assists: "Asist.",
  p_all_metrics: "Todas las métricas",

  // informe
  r_report_of: "Informe de scouting · Analytic Scouter",
  r_season: "Temporada",
  r_print: "Imprimir / Guardar PDF",
  r_sources: "Fuentes: FBref · Understat · Sofascore · Transfermarkt",
  r_generated: "Generado el {date}",

  // shortlist
  s_title: "Shortlists",
  s_intro: "Jugadores marcados para seguimiento, organizados por lista. Añade jugadores (y crea listas nuevas) desde el perfil de cada jugador.",
  s_empty: "Aún no hay jugadores.",
  s_search_players: "Buscar jugadores →",
  s_th_position: "Posición",
  s_th_contract: "Contrato",
  s_th_note: "Nota",
  s_remove: "Quitar ✕",

  // login
  login_prompt: "Introduce la contraseña para acceder.",
  login_password: "Contraseña",
  login_enter: "Entrar",
  login_wrong: "Contraseña incorrecta.",

  // comparador
  cmp_title: "Comparador de jugadores",
  cmp_player: "Jugador",
  cmp_search_name: "Buscar por nombre…",
  cmp_search: "Buscar",
  cmp_change: "cambiar ✕",
  cmp_note: "Percentiles vs. {pos} (plantilla de {player}). Ambos comparados contra su propia temporada.",
  cmp_metric: "Métrica",
};

const EN: Dict = {
  nav_home: "Home",
  nav_players: "Players",
  nav_teams: "Teams",
  nav_compare: "Compare",
  nav_shortlist: "Shortlist",
  footer: "Data: FBref · Understat · Sofascore · Transfermarkt",

  dash_title: "Scouting dashboard",
  dash_subtitle: "FBref + Understat + Sofascore data",
  dash_season: "Season",
  card_players: "Players",
  card_teams: "Teams",
  card_leagues: "Leagues",
  card_metrics: "Metrics per player",
  lb_top_scorers: "Top scorers",
  lb_xg90: "xG per 90 (min. 900')",
  lb_top_assists: "Top assisters",
  lb_xa90: "xA per 90 (min. 900')",
  btn_search_players: "Search players →",
  btn_compare_players: "Compare players",

  search_title: "Player search",
  f_name_team: "Name or team…",
  f_all_leagues: "All leagues",
  f_season: "Season",
  f_position: "Position",
  f_position_exact: "Exact position",
  f_max_age: "Max age",
  f_min_minutes: "Min. minutes",
  f_max_value: "Max value (€M)",
  f_pct_metric1: "Percentile: metric 1",
  f_pct_metric2: "Percentile: metric 2",
  f_pct_min: "min pct.",
  f_per90: "Per 90",
  f_filter: "Filter",
  f_clear: "Clear",
  f_results: "results",
  f_pct_note: "Percentiles vs. same position and season, min. 450'",
  col_summary: "Summary (goals, xG, creation, rating)",
  col_attack: "Attacking",
  col_pass_creation: "Passing & creation",
  col_possession: "Possession & duels",
  col_defense: "Defending",
  col_gk: "Goalkeeping",
  th_player: "Player",
  th_team: "Team",
  th_league: "League",
  th_pos: "Pos",
  th_age: "Age",
  th_min: "Min",
  th_value: "Value",
  no_results: "No results with these filters.",
  prev: "← Previous",
  next: "Next →",
  page_of: "Page {a} of {b}",

  teams_title: "Teams",
  teams_empty: "No team data yet.",
  th_pts: "Pts",
  th_xpts: "xPts",
  th_gf: "GF",
  th_ga: "GA",
  th_ppda: "PPDA",
  th_poss: "Poss%",

  p_position: "Position",
  p_age: "Age",
  p_nationality: "Nationality",
  p_minutes: "Minutes",
  p_value: "Value",
  p_contract_until: "Contract until",
  p_foot: "Foot",
  p_height: "Height",
  p_team_context: "Team context",
  p_possession: "possession",
  p_list_placeholder: "List (General)",
  p_note_placeholder: "Note (optional)",
  p_add_shortlist: "+ Shortlist",
  p_printable: "Printable report →",
  p_radar: "Percentile radar",
  p_radar_note: "vs. {pos} of the big 5 leagues, same season, min. 450' ({n} players). Volume metrics per 90'.",
  p_compare_link: "Compare with another player →",
  p_percentiles_by_cat: "Percentiles by category",
  p_similar: "Similar players",
  p_similar_note: "Distance between percentile profiles ({pos}, {season} season, all leagues).",
  p_years: "yrs",
  p_history: "History (teams and seasons)",
  p_th_season: "Season",
  p_th_goals: "Goals",
  p_th_assists: "Ast.",
  p_all_metrics: "All metrics",

  r_report_of: "Scouting report · Analytic Scouter",
  r_season: "Season",
  r_print: "Print / Save PDF",
  r_sources: "Sources: FBref · Understat · Sofascore · Transfermarkt",
  r_generated: "Generated on {date}",

  s_title: "Shortlists",
  s_intro: "Players flagged for tracking, grouped by list. Add players (and create new lists) from each player's profile.",
  s_empty: "No players yet.",
  s_search_players: "Search players →",
  s_th_position: "Position",
  s_th_contract: "Contract",
  s_th_note: "Note",
  s_remove: "Remove ✕",

  login_prompt: "Enter the password to access.",
  login_password: "Password",
  login_enter: "Sign in",
  login_wrong: "Wrong password.",

  cmp_title: "Player comparison",
  cmp_player: "Player",
  cmp_search_name: "Search by name…",
  cmp_search: "Search",
  cmp_change: "change ✕",
  cmp_note: "Percentiles vs. {pos} ({player}'s cohort). Both compared against their own season.",
  cmp_metric: "Metric",
};

const DICT: Record<Locale, Dict> = { es: ES, en: EN };

export type Translator = (key: keyof typeof ES, vars?: Record<string, string | number>) => string;

/** Devuelve una función de traducción para el idioma dado. */
export function translator(locale: Locale): Translator {
  const table = DICT[locale];
  return (key, vars) => {
    let s = table[key] ?? ES[key] ?? String(key);
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        s = s.replaceAll(`{${k}}`, String(v));
      }
    }
    return s;
  };
}

/** Atajo para componentes de servidor: lee la cookie y devuelve {locale, t}. */
export async function getI18n(): Promise<{ locale: Locale; t: Translator }> {
  const locale = await getLocale();
  return { locale, t: translator(locale) };
}

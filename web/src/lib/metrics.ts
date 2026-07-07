// Catalogo de metricas curadas. `key` es la columna en la tabla player_season.
// per90: metrica de volumen que se normaliza por 90 minutos para percentiles.
// pct: ya es un porcentaje. invert: menor = mejor (errores, faltas, GA...).
// label = español, en = inglés. short/shortEn = abreviatura para cabeceras.
//
// Fuentes: std_/shoot_/ptime_/misc_/gk_ = FBref (basicas; FBref retiro las
// avanzadas de Opta en 2026), ustat_ = Understat (solo Big 5), sofa_ = Sofascore.

import type { Locale } from "./i18n";

export type Metric = {
  key: string;
  label: string; // español
  en: string; // inglés
  short?: string;
  shortEn?: string;
  category: Category;
  per90?: boolean;
  pct?: boolean;
  invert?: boolean;
  decimals?: number;
  gk?: boolean; // solo porteros
};

export type Category =
  | "Uso"
  | "Ataque"
  | "Creación"
  | "Pase"
  | "Posesión"
  | "Defensa"
  | "Disciplina"
  | "Portero";

export const CATEGORIES: Category[] = [
  "Uso",
  "Ataque",
  "Creación",
  "Pase",
  "Posesión",
  "Defensa",
  "Disciplina",
  "Portero",
];

export const CATEGORY_EN: Record<Category, string> = {
  Uso: "Usage",
  Ataque: "Attacking",
  Creación: "Creation",
  Pase: "Passing",
  Posesión: "Possession",
  Defensa: "Defending",
  Disciplina: "Discipline",
  Portero: "Goalkeeping",
};

export function categoryLabel(c: Category, locale: Locale): string {
  return locale === "en" ? CATEGORY_EN[c] : c;
}

export const METRICS: Metric[] = [
  // ── Uso ────────────────────────────────────────────────
  { key: "minutes", label: "Minutos", en: "Minutes", category: "Uso", decimals: 0 },
  { key: "std_playing_time_mp", label: "Partidos", en: "Matches", category: "Uso", decimals: 0 },
  { key: "std_playing_time_starts", label: "Titularidades", en: "Starts", category: "Uso", decimals: 0 },
  { key: "ptime_playing_time_min_pct", label: "% minutos del equipo", en: "% of team minutes", category: "Uso", pct: true },
  { key: "ptime_team_success_plusminus90", label: "+/- goles por 90", en: "Goal +/- per 90", category: "Uso", decimals: 2 },
  { key: "sofa_rating", label: "Rating medio (Sofascore)", en: "Average rating (Sofascore)", short: "Rating", category: "Uso", decimals: 2 },

  // ── Ataque ─────────────────────────────────────────────
  { key: "std_performance_gls", label: "Goles", en: "Goals", short: "Gls", category: "Ataque", per90: true, decimals: 0 },
  { key: "std_performance_g_pk", label: "Goles sin penalti", en: "Non-penalty goals", short: "G-PK", category: "Ataque", per90: true, decimals: 0 },
  { key: "ustat_xg", label: "xG", en: "xG", category: "Ataque", per90: true, decimals: 2 },
  { key: "ustat_npxg", label: "npxG (xG sin penalti)", en: "npxG (non-penalty xG)", short: "npxG", category: "Ataque", per90: true, decimals: 2 },
  { key: "sofa_expected_goals", label: "xG (Sofascore)", en: "xG (Sofascore)", category: "Ataque", per90: true, decimals: 2 },
  { key: "shoot_standard_sh", label: "Tiros", en: "Shots", short: "Sh", category: "Ataque", per90: true, decimals: 0 },
  { key: "shoot_standard_sot", label: "Tiros a puerta", en: "Shots on target", short: "SoT", category: "Ataque", per90: true, decimals: 0 },
  { key: "shoot_standard_sot_pct", label: "% tiros a puerta", en: "% shots on target", category: "Ataque", pct: true },
  { key: "shoot_standard_g_per_sh", label: "Goles por tiro", en: "Goals per shot", category: "Ataque", decimals: 2 },
  { key: "sofa_big_chances_missed", label: "Grandes ocasiones falladas", en: "Big chances missed", category: "Ataque", per90: true, invert: true, decimals: 0 },
  { key: "sofa_hit_woodwork", label: "Tiros al palo", en: "Woodwork hits", category: "Ataque", per90: true, decimals: 0 },

  // ── Creación ───────────────────────────────────────────
  { key: "std_performance_ast", label: "Asistencias", en: "Assists", short: "Ast", category: "Creación", per90: true, decimals: 0 },
  { key: "ustat_xa", label: "xA", en: "xA", category: "Creación", per90: true, decimals: 2 },
  { key: "sofa_expected_assists", label: "xA (Sofascore)", en: "xA (Sofascore)", category: "Creación", per90: true, decimals: 2 },
  { key: "ustat_key_passes", label: "Pases clave", en: "Key passes", short: "KP", category: "Creación", per90: true, decimals: 0 },
  { key: "sofa_big_chances_created", label: "Grandes ocasiones creadas", en: "Big chances created", short: "BCC", category: "Creación", per90: true, decimals: 0 },
  { key: "sofa_accurate_crosses", label: "Centros precisos", en: "Accurate crosses", category: "Creación", per90: true, decimals: 0 },
  { key: "sofa_accurate_crosses_percentage", label: "% centros precisos", en: "% accurate crosses", category: "Creación", pct: true },
  { key: "ustat_xg_chain", label: "xG en jugadas participadas (xGChain)", en: "xGChain", short: "xGChain", category: "Creación", per90: true, decimals: 2 },
  { key: "ustat_xg_buildup", label: "xG en construcción (xGBuildup)", en: "xGBuildup", short: "xGBuild", category: "Creación", per90: true, decimals: 2 },

  // ── Pase ───────────────────────────────────────────────
  { key: "sofa_total_passes", label: "Pases totales", en: "Total passes", category: "Pase", per90: true, decimals: 0 },
  { key: "sofa_accurate_passes", label: "Pases precisos", en: "Accurate passes", category: "Pase", per90: true, decimals: 0 },
  { key: "sofa_accurate_passes_percentage", label: "% precisión de pase", en: "Pass accuracy %", short: "Pase %", shortEn: "Pass %", category: "Pase", pct: true },
  { key: "sofa_accurate_long_balls", label: "Pases largos precisos", en: "Accurate long balls", short: "Largos", shortEn: "Long", category: "Pase", per90: true, decimals: 0 },
  { key: "sofa_accurate_long_balls_percentage", label: "% pases largos precisos", en: "% accurate long balls", category: "Pase", pct: true },

  // ── Posesión ───────────────────────────────────────────
  { key: "sofa_successful_dribbles", label: "Regates exitosos", en: "Successful dribbles", short: "Regates", shortEn: "Dribbles", category: "Posesión", per90: true, decimals: 0 },
  { key: "sofa_successful_dribbles_percentage", label: "% regates exitosos", en: "% successful dribbles", category: "Posesión", pct: true },
  { key: "sofa_dispossessed", label: "Pérdidas por presión", en: "Times dispossessed", category: "Posesión", per90: true, invert: true, decimals: 0 },
  { key: "sofa_possession_lost", label: "Posesiones perdidas", en: "Possession lost", short: "Pérdidas", shortEn: "Poss. lost", category: "Posesión", per90: true, invert: true, decimals: 0 },
  { key: "misc_performance_off", label: "Fueras de juego", en: "Offsides", category: "Posesión", per90: true, invert: true, decimals: 0 },

  // ── Defensa ────────────────────────────────────────────
  { key: "sofa_tackles", label: "Entradas", en: "Tackles", short: "Entradas", shortEn: "Tkl", category: "Defensa", per90: true, decimals: 0 },
  { key: "misc_performance_tklw", label: "Entradas ganadas (FBref)", en: "Tackles won (FBref)", category: "Defensa", per90: true, decimals: 0 },
  { key: "sofa_interceptions", label: "Intercepciones", en: "Interceptions", short: "Intercep.", shortEn: "Int", category: "Defensa", per90: true, decimals: 0 },
  { key: "sofa_clearances", label: "Despejes", en: "Clearances", short: "Despejes", shortEn: "Clr", category: "Defensa", per90: true, decimals: 0 },
  { key: "sofa_blocked_shots", label: "Tiros bloqueados", en: "Blocked shots", short: "Bloqueos", shortEn: "Blocks", category: "Defensa", per90: true, decimals: 0 },
  { key: "sofa_aerial_duels_won", label: "Duelos aéreos ganados", en: "Aerial duels won", short: "Aéreos", shortEn: "Aerial", category: "Defensa", per90: true, decimals: 0 },
  { key: "sofa_aerial_duels_won_percentage", label: "% duelos aéreos ganados", en: "% aerial duels won", short: "Aéreos %", shortEn: "Aerial %", category: "Defensa", pct: true },
  { key: "sofa_ground_duels_won", label: "Duelos terrestres ganados", en: "Ground duels won", category: "Defensa", per90: true, decimals: 0 },
  { key: "sofa_ground_duels_won_percentage", label: "% duelos terrestres ganados", en: "% ground duels won", category: "Defensa", pct: true },
  { key: "sofa_total_duels_won", label: "Duelos totales ganados", en: "Total duels won", short: "Duelos", shortEn: "Duels", category: "Defensa", per90: true, decimals: 0 },
  { key: "sofa_total_duels_won_percentage", label: "% duelos totales ganados", en: "% total duels won", short: "Duelos %", shortEn: "Duels %", category: "Defensa", pct: true },
  { key: "sofa_error_lead_to_shot", label: "Errores que generan tiro", en: "Errors leading to shot", category: "Defensa", per90: true, invert: true, decimals: 0 },
  { key: "sofa_error_lead_to_goal", label: "Errores que generan gol", en: "Errors leading to goal", category: "Defensa", per90: true, invert: true, decimals: 0 },

  // ── Disciplina ─────────────────────────────────────────
  { key: "misc_performance_fls", label: "Faltas cometidas", en: "Fouls committed", category: "Disciplina", per90: true, invert: true, decimals: 0 },
  { key: "misc_performance_fld", label: "Faltas recibidas", en: "Fouls won", category: "Disciplina", per90: true, decimals: 0 },
  { key: "std_performance_crdy", label: "Tarjetas amarillas", en: "Yellow cards", category: "Disciplina", per90: true, invert: true, decimals: 0 },
  { key: "std_performance_crdr", label: "Tarjetas rojas", en: "Red cards", category: "Disciplina", per90: true, invert: true, decimals: 0 },
  { key: "sofa_penalty_won", label: "Penaltis provocados", en: "Penalties won", category: "Disciplina", per90: true, decimals: 0 },
  { key: "sofa_penalty_conceded", label: "Penaltis cometidos", en: "Penalties conceded", category: "Disciplina", per90: true, invert: true, decimals: 0 },

  // ── Portero ────────────────────────────────────────────
  { key: "gk_performance_ga90", label: "Goles encajados por 90", en: "Goals conceded per 90", short: "GA90", category: "Portero", invert: true, decimals: 2, gk: true },
  { key: "gk_performance_save_pct", label: "% paradas", en: "Save %", category: "Portero", pct: true, gk: true },
  { key: "gk_performance_saves", label: "Paradas", en: "Saves", category: "Portero", per90: true, decimals: 0, gk: true },
  { key: "gk_performance_cs_pct", label: "% porterías a cero", en: "Clean sheet %", category: "Portero", pct: true, gk: true },
  { key: "gk_penalty_kicks_pksv", label: "Penaltis parados", en: "Penalties saved", category: "Portero", decimals: 0, gk: true },
  { key: "sofa_saved_shots_from_inside_the_box", label: "Paradas desde dentro del área", en: "Saves from inside box", category: "Portero", per90: true, decimals: 0, gk: true },
  { key: "sofa_high_claims", label: "Salidas por alto", en: "High claims", category: "Portero", per90: true, decimals: 0, gk: true },
  { key: "sofa_punches", label: "Despejes de puños", en: "Punches", category: "Portero", per90: true, decimals: 0, gk: true },
  { key: "sofa_runs_out", label: "Salidas del área", en: "Runs out", category: "Portero", per90: true, decimals: 0, gk: true },
];

export const METRIC_BY_KEY = new Map(METRICS.map((m) => [m.key, m]));

/** Etiqueta de una métrica según el idioma. */
export function metricLabel(m: Metric, locale: Locale): string {
  return locale === "en" ? m.en : m.label;
}

/** Abreviatura de una métrica según el idioma (cabeceras de tabla / radar). */
export function metricShort(m: Metric, locale: Locale): string {
  if (locale === "en") return m.shortEn ?? m.short ?? m.en;
  return m.short ?? m.label;
}

// Plantillas de radar por grupo de posición (claves de METRICS)
export const RADAR_TEMPLATES: Record<string, string[]> = {
  FW: [
    "ustat_npxg",
    "std_performance_g_pk",
    "shoot_standard_sh",
    "shoot_standard_sot_pct",
    "sofa_big_chances_created",
    "ustat_xa",
    "std_performance_ast",
    "ustat_key_passes",
    "sofa_successful_dribbles",
    "sofa_aerial_duels_won",
    "sofa_total_duels_won_percentage",
    "sofa_dispossessed",
  ],
  MF: [
    "sofa_accurate_passes_percentage",
    "sofa_accurate_long_balls",
    "ustat_key_passes",
    "ustat_xa",
    "sofa_big_chances_created",
    "sofa_successful_dribbles",
    "ustat_npxg",
    "sofa_tackles",
    "sofa_interceptions",
    "sofa_total_duels_won_percentage",
    "sofa_possession_lost",
    "ustat_xg_buildup",
  ],
  DF: [
    "sofa_tackles",
    "sofa_interceptions",
    "sofa_clearances",
    "sofa_blocked_shots",
    "sofa_aerial_duels_won",
    "sofa_aerial_duels_won_percentage",
    "sofa_ground_duels_won_percentage",
    "sofa_accurate_passes_percentage",
    "sofa_accurate_long_balls",
    "sofa_error_lead_to_shot",
    "misc_performance_fls",
    "ustat_xg_buildup",
  ],
  GK: [
    "gk_performance_save_pct",
    "gk_performance_ga90",
    "gk_performance_cs_pct",
    "gk_penalty_kicks_pksv",
    "sofa_saved_shots_from_inside_the_box",
    "sofa_high_claims",
    "sofa_runs_out",
    "sofa_accurate_long_balls",
  ],
};

export function radarTemplateFor(posGroup: string): string[] {
  return RADAR_TEMPLATES[posGroup] ?? RADAR_TEMPLATES.MF;
}

export const POS_LABELS: Record<string, string> = {
  GK: "Portero",
  DF: "Defensa",
  MF: "Centrocampista",
  FW: "Delantero",
};

export const POS_LABELS_EN: Record<string, string> = {
  GK: "Goalkeeper",
  DF: "Defender",
  MF: "Midfielder",
  FW: "Forward",
};

export function posLabel(group: string, locale: Locale): string {
  const map = locale === "en" ? POS_LABELS_EN : POS_LABELS;
  return map[group] ?? group;
}

// Posición detallada (Transfermarkt) almacenada en español -> inglés
export const POS_DETAIL_EN: Record<string, string> = {
  Portero: "Goalkeeper",
  Líbero: "Sweeper",
  Central: "Centre-back",
  "Lateral izquierdo": "Left-back",
  "Lateral derecho": "Right-back",
  Pivote: "Defensive midfield",
  Mediocentro: "Central midfield",
  Mediapunta: "Attacking midfield",
  "Interior izquierdo": "Left midfield",
  "Interior derecho": "Right midfield",
  "Extremo izquierdo": "Left winger",
  "Extremo derecho": "Right winger",
  "Segundo delantero": "Second striker",
  "Delantero centro": "Centre-forward",
};

export function posDetailLabel(pos: string | null | undefined, locale: Locale): string | null {
  if (!pos) return null;
  return locale === "en" ? POS_DETAIL_EN[pos] ?? pos : pos;
}

// Columnas por defecto en la tabla del buscador. Se prioriza Sofascore (cobertura
// en casi todas las ligas) sobre Understat (solo Big 5) para evitar columnas vacías.
export const DEFAULT_TABLE_COLS = [
  "std_performance_gls",
  "std_performance_ast",
  "sofa_expected_goals",
  "sofa_expected_assists",
  "sofa_big_chances_created",
  "sofa_total_duels_won_percentage",
  "sofa_rating",
];

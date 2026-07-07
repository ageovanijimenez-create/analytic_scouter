// Catalogo de metricas curadas. `key` es la columna en la tabla player_season.
// per90: metrica de volumen que se normaliza por 90 minutos para percentiles.
// pct: ya es un porcentaje. invert: menor = mejor (errores, faltas, GA...).
//
// Fuentes: std_/shoot_/ptime_/misc_/gk_ = FBref (basicas; FBref retiro las
// avanzadas de Opta en 2026), ustat_ = Understat (solo Big 5), sofa_ = Sofascore.

export type Metric = {
  key: string;
  label: string;
  short?: string;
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

export const METRICS: Metric[] = [
  // ── Uso ────────────────────────────────────────────────
  { key: "minutes", label: "Minutos", category: "Uso", decimals: 0 },
  { key: "std_playing_time_mp", label: "Partidos", category: "Uso", decimals: 0 },
  { key: "std_playing_time_starts", label: "Titularidades", category: "Uso", decimals: 0 },
  { key: "ptime_playing_time_min_pct", label: "% minutos del equipo", category: "Uso", pct: true },
  { key: "ptime_team_success_plusminus90", label: "+/- goles por 90", category: "Uso", decimals: 2 },
  { key: "sofa_rating", label: "Rating medio (Sofascore)", short: "Rating", category: "Uso", decimals: 2 },

  // ── Ataque ─────────────────────────────────────────────
  { key: "std_performance_gls", label: "Goles", short: "Gls", category: "Ataque", per90: true, decimals: 0 },
  { key: "std_performance_g_pk", label: "Goles sin penalti", short: "G-PK", category: "Ataque", per90: true, decimals: 0 },
  { key: "ustat_xg", label: "xG", category: "Ataque", per90: true, decimals: 2 },
  { key: "ustat_npxg", label: "npxG (xG sin penalti)", short: "npxG", category: "Ataque", per90: true, decimals: 2 },
  { key: "sofa_expected_goals", label: "xG (Sofascore)", category: "Ataque", per90: true, decimals: 2 },
  { key: "shoot_standard_sh", label: "Tiros", short: "Sh", category: "Ataque", per90: true, decimals: 0 },
  { key: "shoot_standard_sot", label: "Tiros a puerta", short: "SoT", category: "Ataque", per90: true, decimals: 0 },
  { key: "shoot_standard_sot_pct", label: "% tiros a puerta", category: "Ataque", pct: true },
  { key: "shoot_standard_g_per_sh", label: "Goles por tiro", category: "Ataque", decimals: 2 },
  { key: "sofa_big_chances_missed", label: "Grandes ocasiones falladas", category: "Ataque", per90: true, invert: true, decimals: 0 },
  { key: "sofa_hit_woodwork", label: "Tiros al palo", category: "Ataque", per90: true, decimals: 0 },

  // ── Creación ───────────────────────────────────────────
  { key: "std_performance_ast", label: "Asistencias", short: "Ast", category: "Creación", per90: true, decimals: 0 },
  { key: "ustat_xa", label: "xA", category: "Creación", per90: true, decimals: 2 },
  { key: "sofa_expected_assists", label: "xA (Sofascore)", category: "Creación", per90: true, decimals: 2 },
  { key: "ustat_key_passes", label: "Pases clave", short: "KP", category: "Creación", per90: true, decimals: 0 },
  { key: "sofa_big_chances_created", label: "Grandes ocasiones creadas", short: "BCC", category: "Creación", per90: true, decimals: 0 },
  { key: "sofa_accurate_crosses", label: "Centros precisos", category: "Creación", per90: true, decimals: 0 },
  { key: "sofa_accurate_crosses_percentage", label: "% centros precisos", category: "Creación", pct: true },
  { key: "ustat_xg_chain", label: "xG en jugadas participadas (xGChain)", short: "xGChain", category: "Creación", per90: true, decimals: 2 },
  { key: "ustat_xg_buildup", label: "xG en construcción (xGBuildup)", short: "xGBuild", category: "Creación", per90: true, decimals: 2 },

  // ── Pase ───────────────────────────────────────────────
  { key: "sofa_total_passes", label: "Pases totales", category: "Pase", per90: true, decimals: 0 },
  { key: "sofa_accurate_passes", label: "Pases precisos", category: "Pase", per90: true, decimals: 0 },
  { key: "sofa_accurate_passes_percentage", label: "% precisión de pase", short: "Pase %", category: "Pase", pct: true },
  { key: "sofa_accurate_long_balls", label: "Pases largos precisos", short: "Largos", category: "Pase", per90: true, decimals: 0 },
  { key: "sofa_accurate_long_balls_percentage", label: "% pases largos precisos", category: "Pase", pct: true },

  // ── Posesión ───────────────────────────────────────────
  { key: "sofa_successful_dribbles", label: "Regates exitosos", short: "Regates", category: "Posesión", per90: true, decimals: 0 },
  { key: "sofa_successful_dribbles_percentage", label: "% regates exitosos", category: "Posesión", pct: true },
  { key: "sofa_dispossessed", label: "Pérdidas por presión", category: "Posesión", per90: true, invert: true, decimals: 0 },
  { key: "sofa_possession_lost", label: "Posesiones perdidas", short: "Pérdidas", category: "Posesión", per90: true, invert: true, decimals: 0 },
  { key: "misc_performance_off", label: "Fueras de juego", category: "Posesión", per90: true, invert: true, decimals: 0 },

  // ── Defensa ────────────────────────────────────────────
  { key: "sofa_tackles", label: "Entradas", short: "Entradas", category: "Defensa", per90: true, decimals: 0 },
  { key: "misc_performance_tklw", label: "Entradas ganadas (FBref)", category: "Defensa", per90: true, decimals: 0 },
  { key: "sofa_interceptions", label: "Intercepciones", short: "Intercep.", category: "Defensa", per90: true, decimals: 0 },
  { key: "sofa_clearances", label: "Despejes", short: "Despejes", category: "Defensa", per90: true, decimals: 0 },
  { key: "sofa_blocked_shots", label: "Tiros bloqueados", short: "Bloqueos", category: "Defensa", per90: true, decimals: 0 },
  { key: "sofa_aerial_duels_won", label: "Duelos aéreos ganados", short: "Aéreos", category: "Defensa", per90: true, decimals: 0 },
  { key: "sofa_aerial_duels_won_percentage", label: "% duelos aéreos ganados", short: "Aéreos %", category: "Defensa", pct: true },
  { key: "sofa_ground_duels_won", label: "Duelos terrestres ganados", category: "Defensa", per90: true, decimals: 0 },
  { key: "sofa_ground_duels_won_percentage", label: "% duelos terrestres ganados", category: "Defensa", pct: true },
  { key: "sofa_total_duels_won", label: "Duelos totales ganados", short: "Duelos", category: "Defensa", per90: true, decimals: 0 },
  { key: "sofa_total_duels_won_percentage", label: "% duelos totales ganados", short: "Duelos %", category: "Defensa", pct: true },
  { key: "sofa_error_lead_to_shot", label: "Errores que generan tiro", category: "Defensa", per90: true, invert: true, decimals: 0 },
  { key: "sofa_error_lead_to_goal", label: "Errores que generan gol", category: "Defensa", per90: true, invert: true, decimals: 0 },

  // ── Disciplina ─────────────────────────────────────────
  { key: "misc_performance_fls", label: "Faltas cometidas", category: "Disciplina", per90: true, invert: true, decimals: 0 },
  { key: "misc_performance_fld", label: "Faltas recibidas", category: "Disciplina", per90: true, decimals: 0 },
  { key: "std_performance_crdy", label: "Tarjetas amarillas", category: "Disciplina", per90: true, invert: true, decimals: 0 },
  { key: "std_performance_crdr", label: "Tarjetas rojas", category: "Disciplina", per90: true, invert: true, decimals: 0 },
  { key: "sofa_penalty_won", label: "Penaltis provocados", category: "Disciplina", per90: true, decimals: 0 },
  { key: "sofa_penalty_conceded", label: "Penaltis cometidos", category: "Disciplina", per90: true, invert: true, decimals: 0 },

  // ── Portero ────────────────────────────────────────────
  { key: "gk_performance_ga90", label: "Goles encajados por 90", short: "GA90", category: "Portero", invert: true, decimals: 2, gk: true },
  { key: "gk_performance_save_pct", label: "% paradas", category: "Portero", pct: true, gk: true },
  { key: "gk_performance_saves", label: "Paradas", category: "Portero", per90: true, decimals: 0, gk: true },
  { key: "gk_performance_cs_pct", label: "% porterías a cero", category: "Portero", pct: true, gk: true },
  { key: "gk_penalty_kicks_pksv", label: "Penaltis parados", category: "Portero", decimals: 0, gk: true },
  { key: "sofa_saved_shots_from_inside_the_box", label: "Paradas desde dentro del área", category: "Portero", per90: true, decimals: 0, gk: true },
  { key: "sofa_high_claims", label: "Salidas por alto", category: "Portero", per90: true, decimals: 0, gk: true },
  { key: "sofa_punches", label: "Despejes de puños", category: "Portero", per90: true, decimals: 0, gk: true },
  { key: "sofa_runs_out", label: "Salidas del área", category: "Portero", per90: true, decimals: 0, gk: true },
];

export const METRIC_BY_KEY = new Map(METRICS.map((m) => [m.key, m]));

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

// Nota: para las ligas fuera de las Big 5 no hay Understat; el radar se adapta
// automaticamente omitiendo metricas sin datos (ustat_*).

export function radarTemplateFor(posGroup: string): string[] {
  return RADAR_TEMPLATES[posGroup] ?? RADAR_TEMPLATES.MF;
}

export const POS_LABELS: Record<string, string> = {
  GK: "Portero",
  DF: "Defensa",
  MF: "Centrocampista",
  FW: "Delantero",
};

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

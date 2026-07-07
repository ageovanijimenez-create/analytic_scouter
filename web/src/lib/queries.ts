import { query, queryOne } from "./db";
import { METRIC_BY_KEY, type Metric } from "./metrics";

export type PlayerRow = {
  league: string;
  season: string;
  team: string;
  player: string;
  player_key: string;
  nation: string | null;
  pos: string | null;
  pos_group: string | null;
  age_years: number | null;
  born: number | null;
  minutes: number | null;
  nineties: number | null;
} & Record<string, unknown>;

const MIN_COHORT_MINUTES = 450;

/** Expresion SQL para el valor de una metrica (por 90' si procede). */
function metricExpr(m: Metric, per90 = true): string {
  const col = `CAST("${m.key}" AS double precision)`;
  return m.per90 && per90 ? `(${col} / NULLIF(nineties, 0))` : col;
}

function assertMetric(key: string): Metric {
  const m = METRIC_BY_KEY.get(key);
  if (!m) throw new Error(`Métrica desconocida: ${key}`);
  return m;
}

export async function getFilterOptions() {
  const leagues = await query<{ league: string }>(
    "SELECT DISTINCT league FROM player_season ORDER BY league"
  );
  const seasons = await query<{ season: string }>(
    "SELECT DISTINCT season FROM player_season ORDER BY season DESC"
  );
  const posDetails = await query<{ p: string }>(
    "SELECT DISTINCT tm_position p FROM player_season WHERE tm_position IS NOT NULL ORDER BY p"
  );
  return {
    leagues: leagues.map((r) => r.league),
    seasons: seasons.map((r) => r.season),
    posDetails: posDetails.map((r) => r.p),
  };
}

export type PercentileFilter = {
  metric: string;
  min: number; // percentil minimo 0-100
};

export type SearchParamsInput = {
  q?: string;
  league?: string;
  season?: string;
  pos?: string;
  posDetail?: string;
  maxAge?: number;
  minMinutes?: number;
  maxValue?: number; // valor de mercado maximo en M€
  contractBefore?: string; // fin de contrato antes de (ISO)
  pctFilters?: PercentileFilter[];
  sort?: string;
  dir?: "asc" | "desc";
  per90?: boolean;
  page?: number;
};

const BASE_SORTS: Record<string, string> = {
  player: "LOWER(player)",
  age: "age_years",
  minutes: "minutes",
  value: "CAST(tm_value_eur AS double precision)",
  contract: "tm_contract_until",
};

export async function searchPlayers(p: SearchParamsInput) {
  const where: string[] = ["ps.minutes > 0"];
  const args: Record<string, unknown> = {};

  if (p.q) {
    where.push("(ps.player ILIKE @q OR ps.team ILIKE @q)");
    args.q = `%${p.q}%`;
  }
  if (p.league) {
    where.push("ps.league = @league");
    args.league = p.league;
  }
  if (p.season) {
    where.push("ps.season = @season");
    args.season = p.season;
  }
  if (p.pos) {
    where.push("ps.pos_group = @pos");
    args.pos = p.pos;
  }
  if (p.posDetail) {
    where.push("ps.tm_position = @posDetail");
    args.posDetail = p.posDetail;
  }
  if (p.maxAge) {
    where.push("ps.age_years <= @maxAge");
    args.maxAge = p.maxAge;
  }
  if (p.minMinutes) {
    where.push("ps.minutes >= @minMinutes");
    args.minMinutes = p.minMinutes;
  }
  if (p.maxValue) {
    where.push("CAST(ps.tm_value_eur AS double precision) <= @maxValue");
    args.maxValue = p.maxValue * 1_000_000;
  }
  if (p.contractBefore) {
    where.push("ps.tm_contract_until IS NOT NULL AND ps.tm_contract_until <= @contractBefore");
    args.contractBefore = p.contractBefore;
  }

  // filtros por percentil: percent_rank sobre la cohorte temporada+posicion
  // (min. 450 minutos); invert -> orden descendente para que "mejor" = alto
  const ctes: string[] = [];
  const joins: string[] = [];
  (p.pctFilters ?? []).forEach((f, i) => {
    const m = assertMetric(f.metric);
    const expr = metricExpr(m)
      .replaceAll("nineties", "ps2.nineties")
      .replaceAll('CAST("', 'CAST(ps2."');
    const dirSql = m.invert ? "DESC" : "ASC";
    ctes.push(
      `pctl${i} AS (
         SELECT ps2.ctid AS rid,
                PERCENT_RANK() OVER (
                  PARTITION BY ps2.season, ps2.pos_group ORDER BY ${expr} ${dirSql}
                ) AS p
         FROM player_season ps2
         WHERE ps2.minutes >= ${MIN_COHORT_MINUTES}
           AND ps2.nineties > 0 AND ps2."${m.key}" IS NOT NULL
       )`
    );
    joins.push(`JOIN pctl${i} ON pctl${i}.rid = ps.ctid AND pctl${i}.p >= @pct${i}`);
    args[`pct${i}`] = f.min / 100;
  });

  let orderBy = "minutes DESC";
  const dir = p.dir === "asc" ? "ASC" : "DESC";
  if (p.sort) {
    if (BASE_SORTS[p.sort]) {
      orderBy = `${BASE_SORTS[p.sort]} ${dir} NULLS LAST`;
    } else {
      const m = assertMetric(p.sort);
      orderBy = `${metricExpr(m, p.per90 ?? true)} ${dir} NULLS LAST`;
    }
  }

  const pageSize = 50;
  const page = Math.max(1, p.page ?? 1);

  // Año de inicio de la temporada, en SQL: '2526' -> 2025, '2026' (natural) -> 2026.
  const seasonStart = `(CASE
      WHEN CAST(substr(ps.season,3,2) AS int) = CAST(substr(ps.season,1,2) AS int) + 1
      THEN 2000 + CAST(substr(ps.season,1,2) AS int)
      ELSE CAST(ps.season AS int) END)`;

  // Una fila por jugador: la temporada más reciente que pase los filtros
  // (si se filtró por una temporada concreta, será esa). El perfil ya permite
  // ver el resto de temporadas.
  const dedup = [
    ...ctes,
    `filtered AS (
       SELECT ps.*, ${seasonStart} AS _sy
       FROM player_season ps ${joins.join(" ")} WHERE ${where.join(" AND ")}
     )`,
    `ranked AS (
       SELECT *, ROW_NUMBER() OVER (
         PARTITION BY player_key ORDER BY _sy DESC, minutes DESC NULLS LAST
       ) rn FROM filtered
     )`,
  ];
  const withSql = `WITH ${dedup.join(", ")}`;

  const totalRow = await queryOne<{ n: number }>(
    `${withSql} SELECT COUNT(*)::int n FROM ranked WHERE rn = 1`,
    args
  );
  const total = totalRow?.n ?? 0;

  const rows = await query<PlayerRow>(
    `${withSql} SELECT * FROM ranked WHERE rn = 1
     ORDER BY ${orderBy}
     LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`,
    args
  );

  return { rows, total, page, pageSize };
}

/** Año de inicio de una clave de temporada: '2526' -> 2025; '2026' -> 2026. */
export function seasonStartYear(s: string): number {
  if (s.length !== 4) return 0;
  const a = Number(s.slice(0, 2));
  const b = Number(s.slice(2));
  return b === a + 1 ? 2000 + a : Number(s);
}

export async function getPlayerRows(playerKey: string): Promise<PlayerRow[]> {
  const rows = await query<PlayerRow>(
    `SELECT * FROM player_season WHERE player_key = @pk`,
    { pk: playerKey }
  );
  // '2223' y '2026' (año natural) no son comparables como texto: ordenar por
  // año de inicio real, y a igualdad, por minutos
  return rows.sort(
    (a, b) =>
      seasonStartYear(b.season) - seasonStartYear(a.season) ||
      Number(b.minutes ?? 0) - Number(a.minutes ?? 0)
  );
}

export async function searchPlayerNames(q: string, limit = 10) {
  return query<{
    player_key: string;
    player: string;
    team: string;
    league: string;
    season: string;
    pos_group: string;
    minutes: number;
  }>(
    `SELECT player_key,
            MAX(player) player, MAX(team) team, MAX(league) league,
            MAX(season) season, MAX(pos_group) pos_group,
            MAX(minutes) minutes
     FROM player_season
     WHERE player ILIKE @q AND minutes > 0
     GROUP BY player_key
     ORDER BY minutes DESC LIMIT @lim`,
    { q: `%${q}%`, lim: limit }
  );
}

export type PercentileResult = {
  key: string;
  label: string;
  raw: number | null; // valor bruto (total)
  value: number | null; // valor normalizado (por 90' si procede)
  percentile: number | null; // 0-100, ya invertido si menor=mejor
  cohortN: number;
};

/**
 * Percentiles de un jugador frente a su grupo de posicion en la misma
 * temporada (todas las ligas de la DB, min. 450 minutos). Si el jugador
 * jugo en dos equipos se usa la fila con mas minutos.
 */
export async function getPercentiles(
  playerKey: string,
  season: string,
  posGroup: string,
  metricKeys: string[]
): Promise<PercentileResult[]> {
  const results: PercentileResult[] = [];

  for (const key of metricKeys) {
    const m = assertMetric(key);
    const expr = metricExpr(m);
    const row = await queryOne<{
      raw: number | null;
      value: number | null;
      n: number;
      le: number;
      eq: number;
    }>(
      `WITH ranked AS (
         SELECT player_key, minutes, ${expr} AS v, CAST("${m.key}" AS double precision) AS raw,
                ROW_NUMBER() OVER (PARTITION BY player_key ORDER BY minutes DESC) rn
         FROM player_season
         WHERE season = @season AND pos_group = @pos
       ),
       me AS (SELECT v, raw FROM ranked WHERE player_key = @pk AND rn = 1),
       cohort AS (
         SELECT v FROM ranked
         WHERE rn = 1 AND v IS NOT NULL AND minutes >= ${MIN_COHORT_MINUTES}
       )
       SELECT
         (SELECT raw FROM me) AS raw,
         (SELECT v FROM me) AS value,
         (SELECT COUNT(*)::int FROM cohort) AS n,
         (SELECT COUNT(*)::int FROM cohort WHERE v <= (SELECT v FROM me)) AS le,
         (SELECT COUNT(*)::int FROM cohort WHERE v = (SELECT v FROM me)) AS eq`,
      { season, pos: posGroup, pk: playerKey }
    );

    const value = row?.value ?? null;
    const n = row?.n ?? 0;
    let percentile: number | null = null;
    if (value !== null && n > 0) {
      // rango percentil con corrección por empates
      percentile = (((row!.le ?? 0) - (row!.eq ?? 0) / 2) / n) * 100;
      if (m.invert) percentile = 100 - percentile;
      percentile = Math.max(0, Math.min(100, percentile));
    }
    results.push({
      key,
      label: m.label,
      raw: row?.raw ?? null,
      value,
      percentile,
      cohortN: n,
    });
  }
  return results;
}

export type SimilarPlayer = {
  player_key: string;
  player: string;
  team: string;
  league: string;
  season: string;
  age_years: number | null;
  minutes: number;
  tm_value_eur: number | null;
  similarity: number; // 0-100
};

/**
 * Jugadores mas parecidos: distancia euclidea entre vectores de percentiles
 * (metricas curadas de su posicion) dentro de la cohorte temporada+posicion.
 */
export async function getSimilarPlayers(
  playerKey: string,
  season: string,
  posGroup: string,
  metricKeys: string[],
  limit = 10
): Promise<SimilarPlayer[]> {
  const metrics = metricKeys
    .map((k) => METRIC_BY_KEY.get(k))
    .filter((m): m is Metric => !!m);

  const exprs = metrics.map((m, i) => `${metricExpr(m)} AS v${i}`).join(", ");

  type CohortRow = Record<string, unknown> & { player_key: string };
  const rows = await query<CohortRow>(
    `WITH ranked AS (
       SELECT player_key, player, team, league, season, age_years, minutes,
              tm_value_eur, ${exprs},
              ROW_NUMBER() OVER (PARTITION BY player_key ORDER BY minutes DESC) rn
       FROM player_season
       WHERE season = @season AND pos_group = @pos
         AND (minutes >= ${MIN_COHORT_MINUTES} OR player_key = @pk)
     )
     SELECT * FROM ranked WHERE rn = 1`,
    { season, pos: posGroup, pk: playerKey }
  );

  if (rows.length < 3) return [];

  // percentil por metrica dentro de la cohorte (rango / n)
  const pct: Map<string, number[]> = new Map(rows.map((r) => [r.player_key, []]));
  for (let i = 0; i < metrics.length; i++) {
    const vals = rows
      .map((r) => ({ k: r.player_key, v: r[`v${i}`] as number | null }))
      .filter((x) => x.v !== null && Number.isFinite(Number(x.v)));
    vals.sort((a, b) => Number(a.v) - Number(b.v));
    const rank = new Map<string, number>();
    vals.forEach((x, idx) => rank.set(x.k, (idx + 0.5) / vals.length));
    for (const r of rows) {
      let pr = rank.get(r.player_key);
      if (pr !== undefined && metrics[i].invert) pr = 1 - pr;
      pct.get(r.player_key)!.push(pr ?? NaN);
    }
  }

  const me = pct.get(playerKey);
  if (!me) return [];

  const scored: SimilarPlayer[] = [];
  for (const r of rows) {
    if (r.player_key === playerKey) continue;
    const other = pct.get(r.player_key)!;
    let sum = 0;
    let count = 0;
    for (let i = 0; i < me.length; i++) {
      if (Number.isNaN(me[i]) || Number.isNaN(other[i])) continue;
      sum += (me[i] - other[i]) ** 2;
      count++;
    }
    if (count < Math.max(4, metrics.length / 2)) continue;
    const dist = Math.sqrt(sum / count); // 0..1
    scored.push({
      player_key: r.player_key,
      player: r.player as string,
      team: r.team as string,
      league: r.league as string,
      season: r.season as string,
      age_years: r.age_years as number | null,
      minutes: r.minutes as number,
      tm_value_eur: r.tm_value_eur as number | null,
      similarity: Math.round((1 - dist) * 100),
    });
  }
  scored.sort((a, b) => b.similarity - a.similarity);
  return scored.slice(0, limit);
}

export type TeamRow = {
  league: string;
  season: string;
  team: string;
} & Record<string, unknown>;

export async function getTeams(league?: string, season?: string): Promise<TeamRow[]> {
  const where: string[] = ["TRUE"];
  const args: Record<string, unknown> = {};
  if (league) {
    where.push("league = @league");
    args.league = league;
  }
  if (season) {
    where.push("season = @season");
    args.season = season;
  }
  return query<TeamRow>(
    `SELECT * FROM team_season WHERE ${where.join(" AND ")}
     ORDER BY league, CAST(points AS double precision) DESC NULLS LAST, team`,
    args
  );
}

export async function getTeamContext(
  team: string,
  season: string
): Promise<TeamRow | null> {
  return queryOne<TeamRow>(
    "SELECT * FROM team_season WHERE team = @team AND season = @season LIMIT 1",
    { team, season }
  );
}

export async function getShortlistNames(): Promise<string[]> {
  const rows = await query<{ name: string }>(
    "SELECT DISTINCT name FROM shortlist ORDER BY name"
  );
  return rows.map((r) => r.name);
}

export async function getDashboardStats() {
  const totals = (await queryOne<{
    players: number;
    teams: number;
    leagues: number;
    season: string;
  }>(
    `SELECT COUNT(DISTINCT player_key)::int players,
            COUNT(DISTINCT team)::int teams,
            COUNT(DISTINCT league)::int leagues,
            MAX(season) season
     FROM player_season WHERE minutes > 0`
  ))!;

  const top = (expr: string, extraWhere = "", limit = 5) =>
    query<{
      player: string;
      team: string;
      league: string;
      player_key: string;
      v: number;
    }>(
      `SELECT player, team, league, player_key, ${expr} AS v
       FROM player_season
       WHERE season = @season AND minutes >= 900 ${extraWhere}
       ORDER BY v DESC NULLS LAST LIMIT ${limit}`,
      { season: totals.season }
    );

  const [topGoals, topXg90, topAssists, topXa90] = await Promise.all([
    top(`CAST(std_performance_gls AS double precision)`),
    top(
      `CAST(ustat_xg AS double precision) / NULLIF(nineties, 0)`,
      "AND ustat_xg IS NOT NULL"
    ),
    top(`CAST(std_performance_ast AS double precision)`),
    top(
      `CAST(ustat_xa AS double precision) / NULLIF(nineties, 0)`,
      "AND ustat_xa IS NOT NULL"
    ),
  ]);

  return { totals, topGoals, topXg90, topAssists, topXa90 };
}

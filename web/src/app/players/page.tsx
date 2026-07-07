import Link from "next/link";
import { getFilterOptions, searchPlayers, type PercentileFilter } from "@/lib/queries";
import {
  CATEGORIES,
  DEFAULT_TABLE_COLS,
  METRICS,
  METRIC_BY_KEY,
  POS_LABELS,
  categoryLabel,
  metricLabel,
  metricShort,
  posLabel,
  posDetailLabel,
} from "@/lib/metrics";
import { fmtMetric, fmt, seasonLabel, fmtValue } from "@/lib/format";
import { getI18n, type Locale, type Translator } from "@/lib/i18n";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;

const PARAM_KEYS = [
  "q", "league", "season", "pos", "posDetail", "maxAge", "minMinutes",
  "maxValue", "contractBefore", "pm1", "pv1", "pm2", "pv2",
  "sort", "dir", "per90", "cols",
];

function str(sp: SP, key: string): string {
  const v = sp[key];
  return typeof v === "string" ? v : "";
}

function buildQuery(sp: SP, patch: Record<string, string>): string {
  const params = new URLSearchParams();
  for (const k of PARAM_KEYS) {
    const v = str(sp, k);
    if (v) params.set(k, v);
  }
  for (const [k, v] of Object.entries(patch)) {
    if (v) params.set(k, v);
    else params.delete(k);
  }
  const s = params.toString();
  return s ? `?${s}` : "";
}

function MetricSelect({
  name,
  defaultValue,
  placeholder,
  locale,
}: {
  name: string;
  defaultValue: string;
  placeholder: string;
  locale: Locale;
}) {
  return (
    <select
      name={name}
      defaultValue={defaultValue}
      className="rounded-lg bg-zinc-800 border border-zinc-700 px-2 py-2 max-w-56"
    >
      <option value="">{placeholder}</option>
      {CATEGORIES.map((cat) => (
        <optgroup key={cat} label={categoryLabel(cat, locale)}>
          {METRICS.filter((m) => m.category === cat).map((m) => (
            <option key={m.key} value={m.key}>
              {metricLabel(m, locale)}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

export default async function PlayersPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const { locale, t }: { locale: Locale; t: Translator } = await getI18n();
  const { leagues, seasons, posDetails } = await getFilterOptions();

  const per90 = str(sp, "per90") === "1";
  const sort = str(sp, "sort");
  const dir = str(sp, "dir") === "asc" ? "asc" : "desc";
  const colsParam = str(sp, "cols");
  const tableCols = (colsParam ? colsParam.split(",") : DEFAULT_TABLE_COLS).filter((k) =>
    METRIC_BY_KEY.has(k)
  );

  const pctFilters: PercentileFilter[] = [];
  for (const i of [1, 2]) {
    const metric = str(sp, `pm${i}`);
    const min = Number(str(sp, `pv${i}`));
    if (metric && METRIC_BY_KEY.has(metric) && min > 0) {
      pctFilters.push({ metric, min: Math.min(99, min) });
    }
  }

  const { rows, total, page, pageSize } = await searchPlayers({
    q: str(sp, "q") || undefined,
    league: str(sp, "league") || undefined,
    season: str(sp, "season") || undefined,
    pos: str(sp, "pos") || undefined,
    posDetail: str(sp, "posDetail") || undefined,
    maxAge: Number(str(sp, "maxAge")) || undefined,
    minMinutes: Number(str(sp, "minMinutes")) || undefined,
    maxValue: Number(str(sp, "maxValue")) || undefined,
    contractBefore: str(sp, "contractBefore") || undefined,
    pctFilters,
    sort: sort || undefined,
    dir,
    per90,
    page: Number(str(sp, "page")) || 1,
  });

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const sortLink = (key: string) => {
    const newDir = sort === key && dir === "desc" ? "asc" : "desc";
    return buildQuery(sp, { sort: key, dir: newDir, page: "" });
  };
  const arrow = (key: string) => (sort === key ? (dir === "desc" ? " ↓" : " ↑") : "");

  const inputCls =
    "rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2 placeholder:text-zinc-500";

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t("search_title")}</h1>

      <form
        method="GET"
        className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 text-sm space-y-3"
      >
        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3">
          <input name="q" defaultValue={str(sp, "q")} placeholder={t("f_name_team")} className={`col-span-2 ${inputCls}`} />
          <select name="league" defaultValue={str(sp, "league")} className="rounded-lg bg-zinc-800 border border-zinc-700 px-2 py-2">
            <option value="">{t("f_all_leagues")}</option>
            {leagues.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
          <select name="season" defaultValue={str(sp, "season")} className="rounded-lg bg-zinc-800 border border-zinc-700 px-2 py-2">
            <option value="">{t("f_season")}</option>
            {seasons.map((s) => (
              <option key={s} value={s}>{seasonLabel(s)}</option>
            ))}
          </select>
          <select name="pos" defaultValue={str(sp, "pos")} className="rounded-lg bg-zinc-800 border border-zinc-700 px-2 py-2">
            <option value="">{t("f_position")}</option>
            {Object.keys(POS_LABELS).map((k) => (
              <option key={k} value={k}>{posLabel(k, locale)}</option>
            ))}
          </select>
          <select name="posDetail" defaultValue={str(sp, "posDetail")} className="rounded-lg bg-zinc-800 border border-zinc-700 px-2 py-2">
            <option value="">{t("f_position_exact")}</option>
            {posDetails.map((p) => (
              <option key={p} value={p}>{posDetailLabel(p, locale)}</option>
            ))}
          </select>
          <input name="maxAge" type="number" min={15} max={45} defaultValue={str(sp, "maxAge")} placeholder={t("f_max_age")} className={inputCls} />
          <input name="minMinutes" type="number" min={0} step={90} defaultValue={str(sp, "minMinutes")} placeholder={t("f_min_minutes")} className={inputCls} />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3">
          <input name="maxValue" type="number" min={0} step={1} defaultValue={str(sp, "maxValue")} placeholder={t("f_max_value")} className={inputCls} />
          <input name="contractBefore" type="date" defaultValue={str(sp, "contractBefore")} className={inputCls} title={t("s_th_contract")} />
          <div className="col-span-2 flex items-center gap-2">
            <MetricSelect name="pm1" defaultValue={str(sp, "pm1")} placeholder={t("f_pct_metric1")} locale={locale} />
            <input name="pv1" type="number" min={1} max={99} defaultValue={str(sp, "pv1")} placeholder={t("f_pct_min")} className={`w-20 ${inputCls}`} />
          </div>
          <div className="col-span-2 flex items-center gap-2">
            <MetricSelect name="pm2" defaultValue={str(sp, "pm2")} placeholder={t("f_pct_metric2")} locale={locale} />
            <input name="pv2" type="number" min={1} max={99} defaultValue={str(sp, "pv2")} placeholder={t("f_pct_min")} className={`w-20 ${inputCls}`} />
          </div>
          <label className="flex items-center gap-2 text-zinc-300">
            <input type="checkbox" name="per90" value="1" defaultChecked={per90} className="accent-emerald-500" />
            {t("f_per90")}
          </label>
          <select name="cols" defaultValue={colsParam} className="rounded-lg bg-zinc-800 border border-zinc-700 px-2 py-1.5">
            <option value="">{t("col_summary")}</option>
            <option value="ustat_npxg,shoot_standard_sh,shoot_standard_sot_pct,sofa_big_chances_missed,sofa_hit_woodwork,std_performance_g_pk">{t("col_attack")}</option>
            <option value="sofa_accurate_passes_percentage,sofa_accurate_long_balls,ustat_key_passes,ustat_xa,sofa_big_chances_created,sofa_accurate_crosses">{t("col_pass_creation")}</option>
            <option value="sofa_successful_dribbles,sofa_successful_dribbles_percentage,sofa_dispossessed,sofa_possession_lost,sofa_total_duels_won_percentage,misc_performance_fld">{t("col_possession")}</option>
            <option value="sofa_tackles,sofa_interceptions,sofa_clearances,sofa_blocked_shots,sofa_aerial_duels_won_percentage,misc_performance_fls">{t("col_defense")}</option>
            <option value="gk_performance_save_pct,gk_performance_ga90,gk_performance_cs_pct,gk_penalty_kicks_pksv,sofa_high_claims,sofa_runs_out">{t("col_gk")}</option>
          </select>
        </div>

        <div className="flex items-center gap-4">
          <button className="rounded-lg bg-emerald-500 text-zinc-950 font-semibold px-4 py-2 hover:bg-emerald-400">
            {t("f_filter")}
          </button>
          <Link href="/players" className="text-zinc-400 hover:text-zinc-200">
            {t("f_clear")}
          </Link>
          <span className="text-zinc-400">{`${total.toLocaleString("es-ES")} ${t("f_results")}`}</span>
          {pctFilters.length > 0 ? (
            <span className="text-xs text-emerald-400">{t("f_pct_note")}</span>
          ) : null}
        </div>
      </form>

      <div className="overflow-x-auto rounded-xl border border-zinc-800">
        <table className="w-full text-sm">
          <thead className="bg-zinc-900 text-zinc-400 text-xs uppercase tracking-wide">
            <tr>
              <th className="px-3 py-2 text-left">
                <Link href={`/players${sortLink("player")}`}>{t("th_player")}{arrow("player")}</Link>
              </th>
              <th className="px-3 py-2 text-left">{t("th_team")}</th>
              <th className="px-3 py-2 text-left">{t("th_league")}</th>
              <th className="px-3 py-2">{t("th_pos")}</th>
              <th className="px-3 py-2">
                <Link href={`/players${sortLink("age")}`}>{t("th_age")}{arrow("age")}</Link>
              </th>
              <th className="px-3 py-2">
                <Link href={`/players${sortLink("minutes")}`}>{t("th_min")}{arrow("minutes")}</Link>
              </th>
              <th className="px-3 py-2">
                <Link href={`/players${sortLink("value")}`}>{t("th_value")}{arrow("value")}</Link>
              </th>
              {tableCols.map((k) => {
                const m = METRIC_BY_KEY.get(k)!;
                return (
                  <th key={k} className="px-3 py-2 whitespace-nowrap" title={metricLabel(m, locale)}>
                    <Link href={`/players${sortLink(k)}`}>
                      {metricShort(m, locale)}
                      {arrow(k)}
                    </Link>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {rows.map((r) => (
              <tr key={`${r.player_key}-${r.team}-${r.season}`} className="hover:bg-zinc-900/60">
                <td className="px-3 py-2">
                  <Link href={`/player/${r.player_key}`} className="font-medium hover:text-emerald-400">
                    {r.player}
                  </Link>
                </td>
                <td className="px-3 py-2 text-zinc-400">{r.team}</td>
                <td className="px-3 py-2 text-zinc-500 text-xs">{r.league}</td>
                <td className="px-3 py-2 text-center text-zinc-400">
                  {posDetailLabel(r.tm_position as string | null, locale) ?? posLabel((r.pos_group as string) ?? "", locale)}
                </td>
                <td className="px-3 py-2 text-center font-mono">{r.age_years ? Math.floor(r.age_years) : "–"}</td>
                <td className="px-3 py-2 text-right font-mono text-zinc-400">{fmt(r.minutes, 0)}</td>
                <td className="px-3 py-2 text-right font-mono text-emerald-300/90">
                  {fmtValue(r.tm_value_eur as number | null)}
                </td>
                {tableCols.map((k) => {
                  const m = METRIC_BY_KEY.get(k)!;
                  const rawVal = r[k] as number | null;
                  // NULL debe seguir siendo NULL: sin este guard, Number(null)/90 = 0
                  const val =
                    rawVal == null
                      ? null
                      : per90 && m.per90 && r.nineties
                        ? Number(rawVal) / Number(r.nineties)
                        : rawVal;
                  const decimals = per90 && m.per90 ? 2 : m.decimals;
                  return (
                    <td key={k} className="px-3 py-2 text-right font-mono">
                      {fmtMetric(val, { ...m, decimals })}
                    </td>
                  );
                })}
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7 + tableCols.length} className="px-3 py-8 text-center text-zinc-500">
                  {t("no_results")}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-3 text-sm">
        {page > 1 ? (
          <Link href={`/players${buildQuery(sp, { page: String(page - 1) })}`} className="rounded-lg border border-zinc-700 px-3 py-1.5 hover:border-emerald-400">
            {t("prev")}
          </Link>
        ) : null}
        <span className="text-zinc-400">{t("page_of", { a: page, b: totalPages })}</span>
        {page < totalPages ? (
          <Link href={`/players${buildQuery(sp, { page: String(page + 1) })}`} className="rounded-lg border border-zinc-700 px-3 py-1.5 hover:border-emerald-400">
            {t("next")}
          </Link>
        ) : null}
      </div>
    </div>
  );
}

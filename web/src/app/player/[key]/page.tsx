import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getPlayerRows,
  getPercentiles,
  getSimilarPlayers,
  getShortlistNames,
  getTeamContext,
} from "@/lib/queries";
import {
  CATEGORIES,
  METRICS,
  METRIC_BY_KEY,
  categoryLabel,
  metricLabel,
  metricShort,
  posLabel,
  posDetailLabel,
  radarTemplateFor,
} from "@/lib/metrics";
import { fmt, fmtMetric, seasonLabel, fmtValue } from "@/lib/format";
import { getI18n } from "@/lib/i18n";
import { PercentileBar } from "@/components/PercentileBar";
import { PlayerRadar } from "@/components/Radar";
import { addToShortlist } from "@/app/actions";

export const dynamic = "force-dynamic";

// Secciones del volcado "todas las métricas" (prefijo de columna -> etiqueta ES/EN)
const PREFIX_LABELS: [string, string, string][] = [
  ["std_", "Estándar", "Standard"],
  ["shoot_", "Tiro", "Shooting"],
  ["ptime_", "Minutos y uso", "Minutes & usage"],
  ["misc_", "Miscelánea", "Miscellaneous"],
  ["gk_", "Portero", "Goalkeeping"],
  ["ustat_", "Understat (xG)", "Understat (xG)"],
  ["sofa_", "Sofascore (duelos, big chances, rating)", "Sofascore (duels, big chances, rating)"],
];

export default async function PlayerPage({
  params,
  searchParams,
}: {
  params: Promise<{ key: string }>;
  searchParams: Promise<{ season?: string }>;
}) {
  const { key } = await params;
  const { season: seasonParam } = await searchParams;
  const { locale, t } = await getI18n();
  const rows = await getPlayerRows(key);
  if (rows.length === 0) notFound();

  const main = rows.find((r) => r.season === seasonParam) ?? rows[0];
  const seasons = [...new Set(rows.map((r) => r.season))];
  const posGroup = main.pos_group || "MF";
  const isGK = posGroup === "GK";

  const profileMetrics = METRICS.filter((m) =>
    isGK ? m.gk || m.category === "Uso" : !m.gk
  );
  const percentiles = await getPercentiles(
    key,
    main.season,
    posGroup,
    profileMetrics.map((m) => m.key)
  );
  const pctByKey = new Map(percentiles.map((p) => [p.key, p]));

  const radarKeys = radarTemplateFor(posGroup).filter(
    (k) => pctByKey.get(k)?.percentile != null
  );
  const radarData = radarKeys.map((k) => {
    const m = METRIC_BY_KEY.get(k)!;
    return {
      metric: metricShort(m, locale),
      a: pctByKey.get(k)?.percentile ?? 0,
    };
  });

  const cohortN = percentiles.find((p) => p.cohortN > 0)?.cohortN ?? 0;

  const [similar, shortlistNames, teamCtx] = await Promise.all([
    getSimilarPlayers(key, main.season, posGroup, radarTemplateFor(posGroup)),
    getShortlistNames(),
    getTeamContext(main.team, main.season),
  ]);

  const tmPos = main.tm_position as string | null | undefined;
  const tmValue = main.tm_value_eur as number | null | undefined;
  const tmContract = main.tm_contract_until as string | null | undefined;
  const tmFoot = main.tm_foot as string | null | undefined;
  const tmHeight = main.tm_height_cm as number | null | undefined;
  const posText = `${posDetailLabel(tmPos, locale) ?? posLabel(posGroup, locale)} (${main.pos})`;

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{main.player}</h1>
          <p className="text-zinc-400 mt-1 text-sm flex items-center gap-3">
            <span>
              {main.team} · {main.league}
            </span>
            <span className="flex gap-1">
              {seasons.map((s) => (
                <Link
                  key={s}
                  href={`/player/${key}?season=${s}`}
                  className={`rounded px-2 py-0.5 text-xs border ${
                    s === main.season
                      ? "border-emerald-500 text-emerald-400"
                      : "border-zinc-700 text-zinc-400 hover:border-zinc-500"
                  }`}
                >
                  {seasonLabel(s)}
                </Link>
              ))}
            </span>
          </p>
          <p className="text-zinc-300 mt-2 text-sm flex flex-wrap gap-x-5 gap-y-1">
            <span>
              <span className="text-zinc-500">{t("p_position")}:</span> {posText}
            </span>
            <span>
              <span className="text-zinc-500">{t("p_age")}:</span>{" "}
              {main.age_years ? Math.floor(main.age_years) : "–"}
            </span>
            <span>
              <span className="text-zinc-500">{t("p_nationality")}:</span> {main.nation ?? "–"}
            </span>
            <span>
              <span className="text-zinc-500">{t("p_minutes")}:</span> {fmt(main.minutes, 0)}
            </span>
          </p>
          {teamCtx ? (
            <p className="text-zinc-400 mt-1 text-xs">
              {`${t("p_team_context")}: ${[
                teamCtx.t_poss != null ? `${t("p_possession")} ${fmt(teamCtx.t_poss, 1)}%` : null,
                teamCtx.xg_for != null ? `xG ${fmt(teamCtx.xg_for, 1)}` : null,
                teamCtx.xg_against != null ? `xGA ${fmt(teamCtx.xg_against, 1)}` : null,
                teamCtx.ppda != null ? `PPDA ${fmt(teamCtx.ppda, 1)}` : null,
              ]
                .filter(Boolean)
                .join(" · ")}`}
            </p>
          ) : null}
          {tmValue || tmContract || tmFoot || tmHeight ? (
            <p className="text-zinc-300 mt-1 text-sm flex flex-wrap gap-x-5 gap-y-1">
              <span>
                <span className="text-zinc-500">{t("p_value")}:</span>{" "}
                <span className="text-emerald-400 font-semibold">{fmtValue(tmValue)}</span>
              </span>
              <span>
                <span className="text-zinc-500">{t("p_contract_until")}:</span> {tmContract ?? "–"}
              </span>
              <span>
                <span className="text-zinc-500">{t("p_foot")}:</span> {tmFoot ?? "–"}
              </span>
              <span>
                <span className="text-zinc-500">{t("p_height")}:</span>{" "}
                {tmHeight ? `${tmHeight} cm` : "–"}
              </span>
            </p>
          ) : null}
        </div>
        <div className="flex flex-col gap-2 items-end">
          <form action={addToShortlist} className="flex gap-2 items-center flex-wrap justify-end">
            <input type="hidden" name="player_key" value={key} />
            <input
              name="list"
              list="shortlist-names"
              placeholder={t("p_list_placeholder")}
              className="rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2 text-sm placeholder:text-zinc-500 w-36"
            />
            <datalist id="shortlist-names">
              {shortlistNames.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
            <input
              name="note"
              placeholder={t("p_note_placeholder")}
              className="rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2 text-sm placeholder:text-zinc-500"
            />
            <button className="rounded-lg bg-emerald-500 text-zinc-950 font-semibold px-4 py-2 text-sm hover:bg-emerald-400 whitespace-nowrap">
              {t("p_add_shortlist")}
            </button>
          </form>
          <Link
            href={`/player/${key}/report${main.season ? `?season=${main.season}` : ""}`}
            className="text-sm text-zinc-400 hover:text-emerald-400"
          >
            {t("p_printable")}
          </Link>
        </div>
      </section>

      <section className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
          <h2 className="font-semibold mb-2">{t("p_radar")}</h2>
          <p className="text-xs text-zinc-500 mb-2">
            {t("p_radar_note", { pos: posLabel(posGroup, locale).toLowerCase(), n: cohortN })}
          </p>
          <PlayerRadar data={radarData} nameA={main.player} />
          <div className="text-right">
            <Link
              href={`/compare?a=${key}`}
              className="text-sm text-emerald-400 hover:underline"
            >
              {t("p_compare_link")}
            </Link>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 max-h-[520px] overflow-y-auto">
          <h2 className="font-semibold mb-3">{t("p_percentiles_by_cat")}</h2>
          {CATEGORIES.map((cat) => {
            const items = profileMetrics.filter((m) => m.category === cat);
            if (items.length === 0) return null;
            const visible = items.filter((m) => pctByKey.get(m.key)?.value != null);
            if (visible.length === 0) return null;
            return (
              <div key={cat} className="mb-4">
                <h3 className="text-xs uppercase tracking-wide text-zinc-500 mb-1">
                  {categoryLabel(cat, locale)}
                </h3>
                {visible.map((m) => {
                  const p = pctByKey.get(m.key)!;
                  const shown = m.per90 ? p.value : p.raw;
                  const decimals = m.per90 ? 2 : m.decimals;
                  return (
                    <PercentileBar
                      key={m.key}
                      label={metricLabel(m, locale) + (m.per90 ? " /90" : "")}
                      valueText={fmtMetric(shown, { ...m, decimals })}
                      percentile={p.percentile}
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      </section>

      {similar.length > 0 ? (
        <section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
          <h2 className="font-semibold mb-1">{t("p_similar")}</h2>
          <p className="text-xs text-zinc-500 mb-3">
            {t("p_similar_note", {
              pos: posLabel(posGroup, locale).toLowerCase(),
              season: seasonLabel(main.season),
            })}
          </p>
          <div className="grid md:grid-cols-2 gap-x-8">
            {similar.map((s, i) => (
              <Link
                key={s.player_key}
                href={`/player/${s.player_key}?season=${s.season}`}
                className="flex items-center gap-3 py-1.5 border-b border-zinc-800/50 hover:bg-zinc-800/40 rounded px-1 text-sm"
              >
                <span className="w-5 text-zinc-500 font-mono">{i + 1}</span>
                <span className="flex-1 truncate">
                  {s.player}
                  <span className="text-zinc-500">{` · ${s.team}`}</span>
                </span>
                <span className="text-zinc-400 text-xs">
                  {s.age_years ? `${Math.floor(s.age_years)} ${t("p_years")}` : ""}
                </span>
                <span className="text-emerald-300/90 font-mono text-xs w-16 text-right">
                  {fmtValue(s.tm_value_eur)}
                </span>
                <span className="font-mono text-emerald-400 w-12 text-right">{`${s.similarity}%`}</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {rows.length > 1 ? (
        <section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
          <h2 className="font-semibold mb-3">{t("p_history")}</h2>
          <table className="w-full text-sm">
            <thead className="text-zinc-500 text-xs uppercase">
              <tr>
                <th className="text-left py-1">{t("p_th_season")}</th>
                <th className="text-left py-1">{t("th_team")}</th>
                <th className="text-left py-1">{t("th_league")}</th>
                <th className="text-right py-1">{t("th_min")}</th>
                <th className="text-right py-1">{t("p_th_goals")}</th>
                <th className="text-right py-1">{t("p_th_assists")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {rows.map((r) => (
                <tr key={`${r.season}-${r.team}`}>
                  <td className="py-1.5">{seasonLabel(r.season)}</td>
                  <td className="py-1.5">{r.team}</td>
                  <td className="py-1.5 text-zinc-400">{r.league}</td>
                  <td className="py-1.5 text-right font-mono">{fmt(r.minutes, 0)}</td>
                  <td className="py-1.5 text-right font-mono">{fmt(r.std_performance_gls, 0)}</td>
                  <td className="py-1.5 text-right font-mono">{fmt(r.std_performance_ast, 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      <details className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
        <summary className="font-semibold cursor-pointer select-none">
          {`${t("p_all_metrics")} (${seasonLabel(main.season)}, ${main.team})`}
        </summary>
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-x-8 mt-4">
          {PREFIX_LABELS.map(([prefix, labelEs, labelEn]) => {
            const entries = Object.entries(main).filter(
              ([k, v]) =>
                k.startsWith(prefix) &&
                v != null &&
                v !== "" &&
                !Number.isNaN(Number(v))
            );
            if (entries.length === 0) return null;
            return (
              <div key={prefix} className="mb-4 break-inside-avoid">
                <h3 className="text-xs uppercase tracking-wide text-emerald-400/80 mb-1">
                  {locale === "en" ? labelEn : labelEs}
                </h3>
                <table className="w-full text-xs">
                  <tbody>
                    {entries.map(([k, v]) => {
                      const m = METRIC_BY_KEY.get(k);
                      return (
                        <tr key={k} className="border-b border-zinc-800/50">
                          <td className="py-0.5 text-zinc-400" title={k}>
                            {m ? metricLabel(m, locale) : k.slice(prefix.length).replaceAll("_", " ")}
                          </td>
                          <td className="py-0.5 text-right font-mono">{fmt(v, 2)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
      </details>
    </div>
  );
}

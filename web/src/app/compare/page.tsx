import Link from "next/link";
import { getPlayerRows, getPercentiles, searchPlayerNames } from "@/lib/queries";
import { METRIC_BY_KEY, metricLabel, metricShort, posLabel, radarTemplateFor } from "@/lib/metrics";
import { fmtMetric, pctTextColor } from "@/lib/format";
import { PlayerRadar } from "@/components/Radar";
import { getI18n } from "@/lib/i18n";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const str = (sp: SP, k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");

async function PlayerPicker({
  slot,
  query,
  other,
}: {
  slot: "a" | "b";
  query: string;
  other: string;
}) {
  const { locale, t } = await getI18n();
  const results = query ? await searchPlayerNames(query, 8) : [];
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
      <h2 className="font-semibold mb-3">{`${t("cmp_player")} ${slot.toUpperCase()}`}</h2>
      <form method="GET" className="flex gap-2">
        {other ? <input type="hidden" name={slot === "a" ? "b" : "a"} value={other} /> : null}
        <input
          name={`q${slot}`}
          defaultValue={query}
          placeholder={t("cmp_search_name")}
          className="flex-1 rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2 text-sm placeholder:text-zinc-500"
        />
        <button className="rounded-lg border border-zinc-700 px-3 py-2 text-sm hover:border-emerald-400">
          {t("cmp_search")}
        </button>
      </form>
      {results.length > 0 ? (
        <ul className="mt-3 space-y-1 text-sm">
          {results.map((r) => {
            const params = new URLSearchParams();
            params.set(slot, r.player_key);
            if (other) params.set(slot === "a" ? "b" : "a", other);
            return (
              <li key={r.player_key}>
                <Link
                  href={`/compare?${params.toString()}`}
                  className="block rounded-lg px-2 py-1.5 hover:bg-zinc-800"
                >
                  {r.player}{" "}
                  <span className="text-zinc-500">
                    · {r.team} · {posLabel(r.pos_group, locale)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const { locale, t } = await getI18n();
  const aKey = str(sp, "a");
  const bKey = str(sp, "b");

  const aRows = aKey ? await getPlayerRows(aKey) : [];
  const bRows = bKey ? await getPlayerRows(bKey) : [];
  const a = aRows[0];
  const b = bRows[0];

  let content = null;
  if (a && b) {
    const posGroup = a.pos_group || "MF";
    const templateKeys = radarTemplateFor(posGroup);
    const [pA, pB] = await Promise.all([
      getPercentiles(aKey, a.season, posGroup, templateKeys),
      getPercentiles(bKey, b.season, posGroup, templateKeys),
    ]);
    const byKeyA = new Map(pA.map((p) => [p.key, p]));
    const byKeyB = new Map(pB.map((p) => [p.key, p]));

    // solo metricas con datos para al menos uno de los dos
    const radarKeys = templateKeys.filter(
      (k) =>
        byKeyA.get(k)?.percentile != null || byKeyB.get(k)?.percentile != null
    );

    const radarData = radarKeys.map((k) => {
      const m = METRIC_BY_KEY.get(k)!;
      return {
        metric: metricShort(m, locale),
        a: byKeyA.get(k)?.percentile ?? 0,
        b: byKeyB.get(k)?.percentile ?? 0,
      };
    });

    content = (
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
          <p className="text-xs text-zinc-500 mb-2">
            {t("cmp_note", { pos: posLabel(posGroup, locale).toLowerCase(), player: a.player })}
          </p>
          <PlayerRadar data={radarData} nameA={a.player} nameB={b.player} />
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase text-zinc-500">
              <tr>
                <th className="text-left py-2">{t("cmp_metric")}</th>
                <th className="text-right py-2 text-emerald-400">{a.player}</th>
                <th className="text-right py-2 text-indigo-400">{b.player}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {radarKeys.map((k) => {
                const m = METRIC_BY_KEY.get(k)!;
                const ra = byKeyA.get(k);
                const rb = byKeyB.get(k);
                const decimals = m.per90 ? 2 : m.decimals;
                return (
                  <tr key={k}>
                    <td className="py-1.5 text-zinc-300">
                      {metricLabel(m, locale)}
                      {m.per90 ? " /90" : ""}
                    </td>
                    <td className="py-1.5 text-right font-mono">
                      {fmtMetric(m.per90 ? ra?.value : ra?.raw, { ...m, decimals })}{" "}
                      <span className={`text-xs ${pctTextColor(ra?.percentile ?? null)}`}>
                        ({ra?.percentile == null ? "–" : Math.round(ra.percentile)})
                      </span>
                    </td>
                    <td className="py-1.5 text-right font-mono">
                      {fmtMetric(m.per90 ? rb?.value : rb?.raw, { ...m, decimals })}{" "}
                      <span className={`text-xs ${pctTextColor(rb?.percentile ?? null)}`}>
                        ({rb?.percentile == null ? "–" : Math.round(rb.percentile)})
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t("cmp_title")}</h1>
      <div className="grid md:grid-cols-2 gap-4">
        <div>
          {a ? (
            <div className="rounded-xl border border-emerald-500/40 bg-zinc-900/50 p-4 mb-3">
              <span className="font-semibold">{a.player}</span>
              <span className="text-zinc-500 text-sm"> · {a.team} · {a.league}</span>
              <Link href={`/compare${bKey ? `?b=${bKey}` : ""}`} className="float-right text-xs text-zinc-400 hover:text-red-400">
                {t("cmp_change")}
              </Link>
            </div>
          ) : (
            <PlayerPicker slot="a" query={str(sp, "qa")} other={bKey} />
          )}
        </div>
        <div>
          {b ? (
            <div className="rounded-xl border border-indigo-500/40 bg-zinc-900/50 p-4 mb-3">
              <span className="font-semibold">{b.player}</span>
              <span className="text-zinc-500 text-sm"> · {b.team} · {b.league}</span>
              <Link href={`/compare${aKey ? `?a=${aKey}` : ""}`} className="float-right text-xs text-zinc-400 hover:text-red-400">
                {t("cmp_change")}
              </Link>
            </div>
          ) : (
            <PlayerPicker slot="b" query={str(sp, "qb")} other={aKey} />
          )}
        </div>
      </div>
      {content}
    </div>
  );
}

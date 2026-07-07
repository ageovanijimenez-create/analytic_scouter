import { notFound } from "next/navigation";
import { getPlayerRows, getPercentiles } from "@/lib/queries";
import { CATEGORIES, METRICS, METRIC_BY_KEY, POS_LABELS, radarTemplateFor } from "@/lib/metrics";
import { fmt, fmtMetric, seasonLabel, fmtValue } from "@/lib/format";
import { PlayerRadar } from "@/components/Radar";
import { PrintButton } from "@/components/PrintButton";

export const dynamic = "force-dynamic";

function barColor(p: number | null): string {
  if (p === null) return "#d4d4d8";
  if (p < 20) return "#ef4444";
  if (p < 40) return "#f97316";
  if (p < 60) return "#eab308";
  if (p < 80) return "#84cc16";
  return "#10b981";
}

export default async function ReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ key: string }>;
  searchParams: Promise<{ season?: string }>;
}) {
  const { key } = await params;
  const { season: seasonParam } = await searchParams;
  const rows = await getPlayerRows(key);
  if (rows.length === 0) notFound();
  const main = rows.find((r) => r.season === seasonParam) ?? rows[0];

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
    return { metric: m.short ?? m.label, a: pctByKey.get(k)?.percentile ?? 0 };
  });
  const cohortN = percentiles.find((p) => p.cohortN > 0)?.cohortN ?? 0;

  const tmValue = main.tm_value_eur as number | null;
  const tmContract = main.tm_contract_until as string | null;
  const tmPos = main.tm_position as string | null;

  return (
    <div className="bg-white text-zinc-900 rounded-xl p-8 max-w-4xl mx-auto print:rounded-none print:p-0 print:max-w-none">
      <div className="flex items-start justify-between border-b-2 border-emerald-600 pb-4 mb-6">
        <div>
          <div className="text-xs uppercase tracking-widest text-emerald-700 font-semibold">
            Informe de scouting · Analytic Scouter
          </div>
          <h1 className="text-3xl font-bold mt-1">{main.player}</h1>
          <p className="text-zinc-600 text-sm mt-1">
            {`${main.team} · ${main.league} · Temporada ${seasonLabel(main.season)}`}
          </p>
        </div>
        <PrintButton />
      </div>

      <div className="grid grid-cols-3 md:grid-cols-6 gap-3 text-sm mb-6">
        {[
          ["Posición", tmPos ?? POS_LABELS[posGroup] ?? posGroup],
          ["Edad", main.age_years ? `${Math.floor(main.age_years)} años` : "–"],
          ["Nacionalidad", main.nation ?? "–"],
          ["Minutos", fmt(main.minutes, 0)],
          ["Valor de mercado", fmtValue(tmValue)],
          ["Contrato hasta", tmContract ?? "–"],
        ].map(([label, value]) => (
          <div key={label as string} className="border border-zinc-200 rounded-lg p-2">
            <div className="text-[10px] uppercase tracking-wide text-zinc-500">{label}</div>
            <div className="font-semibold mt-0.5">{value}</div>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6 print:grid-cols-2">
        <div>
          <h2 className="font-semibold mb-1">Radar de percentiles</h2>
          <p className="text-xs text-zinc-500 mb-2">
            {`vs. ${POS_LABELS[posGroup]?.toLowerCase() ?? posGroup} (${cohortN} jugadores, mín. 450'), métricas de volumen por 90'.`}
          </p>
          <PlayerRadar data={radarData} nameA={main.player} light />
        </div>
        <div>
          <h2 className="font-semibold mb-2">Percentiles por categoría</h2>
          {CATEGORIES.map((cat) => {
            const items = profileMetrics.filter(
              (m) => m.category === cat && pctByKey.get(m.key)?.value != null
            );
            if (items.length === 0) return null;
            return (
              <div key={cat} className="mb-3 break-inside-avoid">
                <h3 className="text-[10px] uppercase tracking-wide text-zinc-500 mb-1">{cat}</h3>
                {items.map((m) => {
                  const p = pctByKey.get(m.key)!;
                  const shown = m.per90 ? p.value : p.raw;
                  const decimals = m.per90 ? 2 : m.decimals;
                  return (
                    <div
                      key={m.key}
                      className="grid grid-cols-[minmax(0,1fr)_3rem_minmax(0,110px)_2rem] items-center gap-2 text-xs py-0.5"
                    >
                      <span className="truncate text-zinc-700">
                        {m.label + (m.per90 ? " /90" : "")}
                      </span>
                      <span className="text-right font-mono">
                        {fmtMetric(shown, { ...m, decimals })}
                      </span>
                      <div className="h-2 rounded-full bg-zinc-200 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${p.percentile ?? 0}%`,
                            backgroundColor: barColor(p.percentile),
                          }}
                        />
                      </div>
                      <span className="text-right font-mono text-zinc-600">
                        {p.percentile === null ? "–" : Math.round(p.percentile)}
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-6 pt-3 border-t border-zinc-200 text-[10px] text-zinc-400 flex justify-between">
        <span>Fuentes: FBref · Understat · Sofascore · Transfermarkt</span>
        <span>{`Generado el ${new Date().toLocaleDateString("es-ES")}`}</span>
      </div>
    </div>
  );
}

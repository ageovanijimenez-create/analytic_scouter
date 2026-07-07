import { pctColor, pctTextColor } from "@/lib/format";

export function PercentileBar({
  label,
  valueText,
  percentile,
}: {
  label: string;
  valueText: string;
  percentile: number | null;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_3.5rem_minmax(0,140px)_2.5rem] items-center gap-3 py-1 text-sm">
      <span className="truncate text-zinc-300" title={label}>
        {label}
      </span>
      <span className="text-right font-mono text-zinc-100">{valueText}</span>
      <div className="h-2.5 rounded-full bg-zinc-800 overflow-hidden">
        <div
          className={`h-full rounded-full ${pctColor(percentile)}`}
          style={{ width: `${percentile ?? 0}%` }}
        />
      </div>
      <span className={`text-right font-mono text-xs ${pctTextColor(percentile)}`}>
        {percentile === null ? "–" : Math.round(percentile)}
      </span>
    </div>
  );
}

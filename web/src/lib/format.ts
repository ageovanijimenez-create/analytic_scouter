import type { Metric } from "./metrics";

export function fmt(v: unknown, decimals = 1): string {
  if (v === null || v === undefined || v === "" || Number.isNaN(Number(v))) return "–";
  return Number(v).toLocaleString("es-ES", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/** "2526" -> "2025-26"; "2026" (año natural, p. ej. MLS) -> "2026" */
export function seasonLabel(s: string | null | undefined): string {
  if (!s || s.length !== 4) return s ?? "–";
  const a = Number(s.slice(0, 2));
  const b = Number(s.slice(2));
  if (b === a + 1) return `20${s.slice(0, 2)}-${s.slice(2)}`;
  return s; // temporada de año natural
}

export function fmtMetric(v: unknown, m?: Metric): string {
  const s = fmt(v, m?.decimals ?? 1);
  return s === "–" ? s : m?.pct ? `${s}%` : s;
}

/** Valor de mercado: 12500000 -> "12,5 M€"; 800000 -> "0,8 M€". */
export function fmtValue(v: number | null | undefined): string {
  if (v === null || v === undefined || Number.isNaN(Number(v))) return "–";
  const m = Number(v) / 1_000_000;
  return `${m.toLocaleString("es-ES", { maximumFractionDigits: m < 1 ? 2 : 1 })} M€`;
}

/** Color de percentil: rojo (malo) -> ámbar -> verde (élite). */
export function pctColor(p: number | null): string {
  if (p === null) return "bg-zinc-700";
  if (p < 20) return "bg-red-500";
  if (p < 40) return "bg-orange-500";
  if (p < 60) return "bg-yellow-500";
  if (p < 80) return "bg-lime-500";
  return "bg-emerald-500";
}

export function pctTextColor(p: number | null): string {
  if (p === null) return "text-zinc-500";
  if (p < 20) return "text-red-400";
  if (p < 40) return "text-orange-400";
  if (p < 60) return "text-yellow-400";
  if (p < 80) return "text-lime-400";
  return "text-emerald-400";
}

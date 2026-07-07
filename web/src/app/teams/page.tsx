import Link from "next/link";
import { getFilterOptions, getTeams } from "@/lib/queries";
import { fmt, seasonLabel } from "@/lib/format";
import { getI18n } from "@/lib/i18n";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const str = (sp: SP, k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");

export default async function TeamsPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const { t } = await getI18n();
  const { leagues, seasons } = await getFilterOptions();
  const league = str(sp, "league");
  const season = str(sp, "season") || seasons[0] || "";
  const rows = await getTeams(league || undefined, season || undefined);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t("teams_title")}</h1>

      <form method="GET" className="flex flex-wrap gap-3 text-sm">
        <select name="league" defaultValue={league} className="rounded-lg bg-zinc-800 border border-zinc-700 px-2 py-2">
          <option value="">{t("f_all_leagues")}</option>
          {leagues.map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>
        <select name="season" defaultValue={season} className="rounded-lg bg-zinc-800 border border-zinc-700 px-2 py-2">
          {seasons.map((s) => (
            <option key={s} value={s}>{seasonLabel(s)}</option>
          ))}
        </select>
        <button className="rounded-lg bg-emerald-500 text-zinc-950 font-semibold px-4 py-2 hover:bg-emerald-400">
          {t("f_filter")}
        </button>
      </form>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center text-zinc-500">
          {t("teams_empty")}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-800">
          <table className="w-full text-sm">
            <thead className="bg-zinc-900 text-zinc-400 text-xs uppercase tracking-wide">
              <tr>
                <th className="px-3 py-2 text-left">{t("th_team")}</th>
                <th className="px-3 py-2 text-left">{t("th_league")}</th>
                <th className="px-3 py-2">{t("th_pts")}</th>
                <th className="px-3 py-2">{t("th_xpts")}</th>
                <th className="px-3 py-2">{t("th_gf")}</th>
                <th className="px-3 py-2">{t("th_ga")}</th>
                <th className="px-3 py-2">xG</th>
                <th className="px-3 py-2">xGA</th>
                <th className="px-3 py-2" title="Pases del rival por acción defensiva">{t("th_ppda")}</th>
                <th className="px-3 py-2">{t("th_poss")}</th>
                <th className="px-3 py-2">{t("th_age")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {rows.map((r) => (
                <tr key={`${r.league}-${r.team}`} className="hover:bg-zinc-900/60">
                  <td className="px-3 py-2 font-medium">
                    <Link
                      href={`/players?q=${encodeURIComponent(r.team)}&season=${r.season}`}
                      className="hover:text-emerald-400"
                    >
                      {r.team}
                    </Link>
                  </td>
                  <td className="px-3 py-2 text-zinc-500 text-xs">{r.league}</td>
                  <td className="px-3 py-2 text-right font-mono">{fmt(r.points, 0)}</td>
                  <td className="px-3 py-2 text-right font-mono text-zinc-400">{fmt(r.xpts, 1)}</td>
                  <td className="px-3 py-2 text-right font-mono">{fmt(r.gf, 0)}</td>
                  <td className="px-3 py-2 text-right font-mono">{fmt(r.ga, 0)}</td>
                  <td className="px-3 py-2 text-right font-mono text-emerald-300/90">{fmt(r.xg_for, 1)}</td>
                  <td className="px-3 py-2 text-right font-mono text-red-300/90">{fmt(r.xg_against, 1)}</td>
                  <td className="px-3 py-2 text-right font-mono">{fmt(r.ppda, 1)}</td>
                  <td className="px-3 py-2 text-right font-mono">{fmt(r.t_poss, 1)}</td>
                  <td className="px-3 py-2 text-right font-mono text-zinc-400">{fmt(r.t_age, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

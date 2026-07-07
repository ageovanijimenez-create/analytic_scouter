import Link from "next/link";
import { getDashboardStats } from "@/lib/queries";
import { fmt, seasonLabel } from "@/lib/format";
import { getI18n } from "@/lib/i18n";

function Leaderboard({
  title,
  rows,
  decimals = 0,
}: {
  title: string;
  rows: { player: string; team: string; player_key: string; v: number }[];
  decimals?: number;
}) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
      <h3 className="text-sm font-semibold text-zinc-400 mb-3">{title}</h3>
      <ol className="space-y-2">
        {rows.map((r, i) => (
          <li key={r.player_key} className="flex items-center gap-3 text-sm">
            <span className="w-5 text-zinc-500 font-mono">{i + 1}</span>
            <Link
              href={`/player/${r.player_key}`}
              className="flex-1 truncate hover:text-emerald-400"
            >
              {r.player}
              <span className="text-zinc-500"> · {r.team}</span>
            </Link>
            <span className="font-mono text-emerald-400">{fmt(r.v, decimals)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export const dynamic = "force-dynamic";

export default async function Home() {
  const { t } = await getI18n();
  const { totals, topGoals, topXg90, topAssists, topXa90 } = await getDashboardStats();

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-2xl font-bold mb-1">{t("dash_title")}</h1>
        <p className="text-zinc-400 text-sm">
          {`${t("dash_season")} ${seasonLabel(totals.season)} · ${t("dash_subtitle")}`}
        </p>
      </section>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: t("card_players"), value: `${totals.players.toLocaleString("es-ES")}` },
          { label: t("card_teams"), value: `${totals.teams}` },
          { label: t("card_leagues"), value: `${totals.leagues}` },
          { label: t("card_metrics"), value: "150+" },
        ].map((c) => (
          <div
            key={c.label}
            className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4"
          >
            <div className="text-2xl font-bold text-emerald-400">{c.value}</div>
            <div className="text-xs text-zinc-400 mt-1">{c.label}</div>
          </div>
        ))}
      </section>

      <section className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
        <Leaderboard title={t("lb_top_scorers")} rows={topGoals} />
        <Leaderboard title={t("lb_xg90")} rows={topXg90} decimals={2} />
        <Leaderboard title={t("lb_top_assists")} rows={topAssists} />
        <Leaderboard title={t("lb_xa90")} rows={topXa90} decimals={2} />
      </section>

      <section className="flex gap-3">
        <Link
          href="/players"
          className="rounded-lg bg-emerald-500 text-zinc-950 font-semibold px-4 py-2 text-sm hover:bg-emerald-400"
        >
          {t("btn_search_players")}
        </Link>
        <Link
          href="/compare"
          className="rounded-lg border border-zinc-700 px-4 py-2 text-sm hover:border-emerald-400"
        >
          {t("btn_compare_players")}
        </Link>
      </section>
    </div>
  );
}

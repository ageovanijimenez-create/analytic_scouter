import Link from "next/link";
import { query } from "@/lib/db";
import { fmt, fmtValue } from "@/lib/format";
import { removeFromShortlist } from "@/app/actions";

export const dynamic = "force-dynamic";

type ShortlistRow = {
  id: number;
  name: string;
  player_key: string;
  note: string | null;
  created_at: string;
  player: string | null;
  team: string | null;
  league: string | null;
  pos_group: string | null;
  tm_position: string | null;
  tm_value_eur: number | null;
  tm_contract_until: string | null;
  age_years: number | null;
  minutes: number | null;
  gls: number | null;
  ast: number | null;
  xg: number | null;
};

export default async function ShortlistPage() {
  const rows = await query<ShortlistRow>(
    `SELECT s.id, s.name, s.player_key, s.note, s.created_at,
            p.player, p.team, p.league, p.pos_group, p.age_years, p.minutes,
            p.tm_position, p.tm_value_eur, p.tm_contract_until,
            p.std_performance_gls gls, p.std_performance_ast ast, p.ustat_xg xg
     FROM shortlist s
     LEFT JOIN LATERAL (
       SELECT * FROM player_season
       WHERE player_key = s.player_key
       ORDER BY season DESC, minutes DESC LIMIT 1
     ) p ON TRUE
     ORDER BY s.name, s.created_at DESC`
  );

  const lists = [...new Set(rows.map((r) => r.name))];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Shortlists</h1>
      <p className="text-zinc-400 text-sm">
        Jugadores marcados para seguimiento, organizados por lista. Añade
        jugadores (y crea listas nuevas) desde el perfil de cada jugador.
      </p>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center text-zinc-500">
          Aún no hay jugadores.{" "}
          <Link href="/players" className="text-emerald-400 hover:underline">
            Buscar jugadores →
          </Link>
        </div>
      ) : (
        lists.map((list) => (
          <section key={list}>
            <h2 className="font-semibold text-emerald-400 mb-2">{list}</h2>
            <div className="overflow-x-auto rounded-xl border border-zinc-800">
              <table className="w-full text-sm">
                <thead className="bg-zinc-900 text-zinc-400 text-xs uppercase tracking-wide">
                  <tr>
                    <th className="px-3 py-2 text-left">Jugador</th>
                    <th className="px-3 py-2 text-left">Equipo</th>
                    <th className="px-3 py-2 text-left">Posición</th>
                    <th className="px-3 py-2">Edad</th>
                    <th className="px-3 py-2">Valor</th>
                    <th className="px-3 py-2">Contrato</th>
                    <th className="px-3 py-2">Min</th>
                    <th className="px-3 py-2">Goles</th>
                    <th className="px-3 py-2">xG</th>
                    <th className="px-3 py-2 text-left">Nota</th>
                    <th className="px-3 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {rows
                    .filter((r) => r.name === list)
                    .map((r) => (
                      <tr key={r.id} className="hover:bg-zinc-900/60">
                        <td className="px-3 py-2">
                          <Link href={`/player/${r.player_key}`} className="font-medium hover:text-emerald-400">
                            {r.player ?? r.player_key}
                          </Link>
                        </td>
                        <td className="px-3 py-2 text-zinc-400">{r.team ?? "–"}</td>
                        <td className="px-3 py-2 text-zinc-400">{r.tm_position ?? r.pos_group ?? "–"}</td>
                        <td className="px-3 py-2 text-center font-mono">
                          {r.age_years ? Math.floor(r.age_years) : "–"}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-emerald-300/90">{fmtValue(r.tm_value_eur)}</td>
                        <td className="px-3 py-2 text-center font-mono text-zinc-400">{r.tm_contract_until ?? "–"}</td>
                        <td className="px-3 py-2 text-right font-mono">{fmt(r.minutes, 0)}</td>
                        <td className="px-3 py-2 text-right font-mono">{fmt(r.gls, 0)}</td>
                        <td className="px-3 py-2 text-right font-mono">{fmt(r.xg, 1)}</td>
                        <td className="px-3 py-2 text-zinc-300 max-w-56 truncate" title={r.note ?? ""}>
                          {r.note ?? ""}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <form action={removeFromShortlist}>
                            <input type="hidden" name="id" value={r.id} />
                            <button className="text-zinc-500 hover:text-red-400 text-xs">
                              Quitar ✕
                            </button>
                          </form>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>
        ))
      )}
    </div>
  );
}

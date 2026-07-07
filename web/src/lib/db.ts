import { Pool, type QueryResultRow } from "pg";

// Pool único reutilizado entre invocaciones (Next reusa el módulo en el server).
declare global {
  // eslint-disable-next-line no-var
  var _scouterPool: Pool | undefined;
}

function makePool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "Falta DATABASE_URL. Define la cadena de conexión de Postgres (ver .env.local)."
    );
  }
  // Railway (y la mayoría de Postgres gestionados) exigen SSL en conexiones
  // externas; en local normalmente no. Se controla con PGSSL=require.
  const ssl =
    process.env.PGSSL === "require" ? { rejectUnauthorized: false } : undefined;
  return new Pool({ connectionString, ssl, max: 8 });
}

export function getPool(): Pool {
  if (!global._scouterPool) {
    global._scouterPool = makePool();
  }
  return global._scouterPool;
}

/**
 * Ejecuta SQL con parámetros con nombre (@nombre) y los traduce a los
 * posicionales ($1, $2...) de Postgres. Devuelve las filas.
 */
export async function query<T extends QueryResultRow = QueryResultRow>(
  sql: string,
  params: Record<string, unknown> = {}
): Promise<T[]> {
  const values: unknown[] = [];
  const text = sql.replace(/@(\w+)/g, (_, name: string) => {
    if (!(name in params)) throw new Error(`Falta el parámetro @${name}`);
    values.push(params[name]);
    return `$${values.length}`;
  });
  const res = await getPool().query<T>(text, values);
  return res.rows;
}

/** Igual que query() pero devuelve la primera fila o null. */
export async function queryOne<T extends QueryResultRow = QueryResultRow>(
  sql: string,
  params: Record<string, unknown> = {}
): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}

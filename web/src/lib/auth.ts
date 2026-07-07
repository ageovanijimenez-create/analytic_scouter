import { createHash } from "node:crypto";

export const AUTH_COOKIE = "scouter_auth";

/** La web exige contraseña solo si APP_PASSWORD está definida. */
export function authEnabled(): boolean {
  return !!process.env.APP_PASSWORD;
}

/** Token que se guarda en la cookie: hash del password + secreto. */
export function expectedToken(): string {
  const pw = process.env.APP_PASSWORD ?? "";
  const pepper = process.env.APP_SECRET ?? "analytic-scouter";
  return createHash("sha256").update(`${pw}:${pepper}`).digest("hex");
}

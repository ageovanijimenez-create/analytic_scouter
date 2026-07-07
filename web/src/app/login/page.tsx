import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AUTH_COOKIE, authEnabled, expectedToken } from "@/lib/auth";
import { getI18n } from "@/lib/i18n";

export const dynamic = "force-dynamic";

async function login(formData: FormData) {
  "use server";
  const pw = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/");
  const dest = next.startsWith("/") ? next : "/";

  if (pw && pw === process.env.APP_PASSWORD) {
    const c = await cookies();
    c.set(AUTH_COOKIE, expectedToken(), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 días
    });
    redirect(dest);
  }
  redirect(`/login?e=1&next=${encodeURIComponent(dest)}`);
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ e?: string; next?: string }>;
}) {
  const { e, next } = await searchParams;
  const { t } = await getI18n();

  // si no hay contraseña configurada, no tiene sentido esta página
  if (!authEnabled()) redirect("/");

  return (
    <div className="min-h-[70vh] flex items-center justify-center">
      <form
        action={login}
        className="w-full max-w-sm rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-4"
      >
        <div>
          <h1 className="text-xl font-bold">
            <span className="text-emerald-400">Analytic</span> Scouter
          </h1>
          <p className="text-sm text-zinc-400 mt-1">{t("login_prompt")}</p>
        </div>
        <input type="hidden" name="next" value={next ?? "/"} />
        <input
          name="password"
          type="password"
          autoFocus
          placeholder={t("login_password")}
          className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2 text-sm placeholder:text-zinc-500"
        />
        {e ? <p className="text-sm text-red-400">{t("login_wrong")}</p> : null}
        <button className="w-full rounded-lg bg-emerald-500 text-zinc-950 font-semibold px-4 py-2 text-sm hover:bg-emerald-400">
          {t("login_enter")}
        </button>
      </form>
    </div>
  );
}

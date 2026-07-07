import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { getI18n } from "@/lib/i18n";
import { LanguageToggle } from "@/components/LanguageToggle";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Analytic Scouter",
  description: "Plataforma de scouting con estadísticas avanzadas",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { locale, t } = await getI18n();
  const nav = [
    { href: "/", label: t("nav_home") },
    { href: "/players", label: t("nav_players") },
    { href: "/teams", label: t("nav_teams") },
    { href: "/compare", label: t("nav_compare") },
    { href: "/shortlist", label: t("nav_shortlist") },
  ];

  return (
    <html
      lang={locale}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100">
        <header className="border-b border-zinc-800 bg-zinc-900/70 backdrop-blur sticky top-0 z-40">
          <div className="mx-auto max-w-screen-2xl w-full px-4 h-14 flex items-center gap-6">
            <Link href="/" className="font-bold text-lg tracking-tight whitespace-nowrap">
              <span className="text-emerald-400">Analytic</span>&nbsp;Scouter
            </Link>
            <nav className="flex gap-6 text-sm text-zinc-300 flex-1">
              {nav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="hover:text-emerald-400 transition-colors"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <LanguageToggle locale={locale} />
          </div>
        </header>
        <main className="mx-auto max-w-screen-2xl w-full px-4 py-8 flex-1">
          {children}
        </main>
        <footer className="mx-auto max-w-screen-2xl w-full px-4 py-6 text-xs text-zinc-500 border-t border-zinc-800">
          {t("footer")}
        </footer>
      </body>
    </html>
  );
}

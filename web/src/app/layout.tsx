import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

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

const NAV = [
  { href: "/", label: "Inicio" },
  { href: "/players", label: "Jugadores" },
  { href: "/teams", label: "Equipos" },
  { href: "/compare", label: "Comparador" },
  { href: "/shortlist", label: "Shortlist" },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100">
        <header className="border-b border-zinc-800 bg-zinc-900/70 backdrop-blur sticky top-0 z-40">
          <div className="mx-auto max-w-screen-2xl w-full px-4 h-14 flex items-center gap-8">
            <Link href="/" className="font-bold text-lg tracking-tight">
              <span className="text-emerald-400">Analytic</span>&nbsp;Scouter
            </Link>
            <nav className="flex gap-6 text-sm text-zinc-300">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="hover:text-emerald-400 transition-colors"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-screen-2xl w-full px-4 py-8 flex-1">
          {children}
        </main>
        <footer className="mx-auto max-w-screen-2xl w-full px-4 py-6 text-xs text-zinc-500 border-t border-zinc-800">
          Datos: FBref (Opta) · Prototipo de uso interno
        </footer>
      </body>
    </html>
  );
}

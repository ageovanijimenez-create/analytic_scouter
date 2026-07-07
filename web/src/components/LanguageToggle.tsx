"use client";

import { useRouter } from "next/navigation";

export function LanguageToggle({ locale }: { locale: "es" | "en" }) {
  const router = useRouter();

  function set(l: "es" | "en") {
    document.cookie = `lang=${l}; path=/; max-age=${60 * 60 * 24 * 365}`;
    router.refresh();
  }

  return (
    <div className="flex items-center gap-1 text-xs border border-zinc-700 rounded-lg overflow-hidden">
      {(["es", "en"] as const).map((l) => (
        <button
          key={l}
          onClick={() => set(l)}
          className={`px-2 py-1 transition-colors ${
            locale === l
              ? "bg-emerald-500 text-zinc-950 font-semibold"
              : "text-zinc-400 hover:text-zinc-100"
          }`}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

"use client";

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="rounded-lg bg-emerald-600 text-white font-semibold px-4 py-2 text-sm hover:bg-emerald-500 print:hidden"
    >
      Imprimir / Guardar PDF
    </button>
  );
}

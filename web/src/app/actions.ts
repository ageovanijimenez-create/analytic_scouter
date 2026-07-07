"use server";

import { revalidatePath } from "next/cache";
import { query } from "@/lib/db";

export async function addToShortlist(formData: FormData) {
  const playerKey = String(formData.get("player_key") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  const list = String(formData.get("list") ?? "").trim() || "General";
  if (!playerKey) return;
  await query(
    `INSERT INTO shortlist (name, player_key, note) VALUES (@list, @pk, @note)
     ON CONFLICT (name, player_key) DO UPDATE SET note = EXCLUDED.note`,
    { list, pk: playerKey, note: note || null }
  );
  revalidatePath("/shortlist");
}

export async function removeFromShortlist(formData: FormData) {
  const id = Number(formData.get("id"));
  if (!id) return;
  await query("DELETE FROM shortlist WHERE id = @id", { id });
  revalidatePath("/shortlist");
}

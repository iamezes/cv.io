"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/services/auth";
import { createCheckout } from "@/services/payments";
import type { FormState } from "@/lib/form";

// Ces actions s'appuient sur le RLS : elles n'écrivent que les lignes de l'utilisateur connecté.

export async function toggleFavorite(resourceId: string, favorite: boolean) {
  const user = await requireUser();
  const id = z.uuid().parse(resourceId);
  const supabase = await createClient();
  const { error } = favorite
    ? await supabase.from("user_favorites").upsert({ user_id: user.id, resource_id: id }, { ignoreDuplicates: true })
    : await supabase.from("user_favorites").delete().match({ user_id: user.id, resource_id: id });
  if (error) return { ok: false };
  revalidatePath("/espace", "layout");
  return { ok: true };
}

export async function trackResourceView(resourceId: string) {
  const supabase = await createClient();
  await supabase.rpc("track_resource_view", { p_resource: z.uuid().parse(resourceId) });
}

export async function saveProgress(lessonId: string, input: { completed?: boolean; seconds?: number }) {
  const user = await requireUser();
  const id = z.uuid().parse(lessonId);
  const { completed, seconds } = z
    .object({ completed: z.boolean().optional(), seconds: z.number().min(0).max(360000).optional() })
    .parse(input);
  const supabase = await createClient();
  const { error } = await supabase.from("lesson_progress").upsert({
    user_id: user.id,
    lesson_id: id,
    status: completed ? "completed" : "in_progress",
    ...(seconds === undefined ? {} : { position_seconds: Math.floor(seconds) }),
  });
  if (error) return { ok: false };
  if (completed) revalidatePath("/espace", "layout");
  return { ok: true };
}

export async function buyOffer(_: FormState, form: FormData): Promise<FormState> {
  const slug = String(form.get("offer") ?? "");
  const user = await requireUser(`/commande?offre=${encodeURIComponent(slug)}`);
  if (form.get("terms") !== "on") return { error: "Coche la case pour accepter l'accès immédiat et les conditions de vente." };
  const result = await createCheckout(user, slug);
  if (result.url) redirect(result.url);
  return { error: result.error };
}

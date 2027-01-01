"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/services/auth";
import type { FormState } from "@/lib/form";
import { getEntity } from "./entities";
import { parseEntity } from "./parse";
import { settingKeys } from "./settings";

// Chaque action revérifie le rôle, puis écrit avec la session de l'administrateur : le RLS s'applique aussi.

/** Client non typé par table : les noms de tables viennent exclusivement de features/admin/entities.ts. */
async function adminClient() {
  await requireAdmin();
  return (await createClient()) as unknown as SupabaseClient;
}

function explain(error: { code?: string; message: string }) {
  if (error.code === "23505") return "Cet identifiant d'URL est déjà utilisé.";
  if (error.code === "23503") return "Cet élément est encore utilisé ailleurs : détachez-le d'abord, ou dépubliez-le.";
  console.error("Administration", error);
  return "L'enregistrement a échoué. Réessayez.";
}

export async function saveEntity(key: string, id: string | null, parentId: string | null, _: FormState, form: FormData): Promise<FormState> {
  const db = await adminClient();
  const entity = getEntity(key);
  if (!entity) return { error: "Type de contenu inconnu." };
  let parsed;
  try {
    parsed = parseEntity(entity, form);
  } catch (e) {
    return { error: (e as Error).message };
  }
  const { main, content } = parsed;
  let savedId = id;

  if (id) {
    // Le contenu d'abord : en cas d'échec, rien n'est publié avec un contenu périmé.
    if (entity.contentTable) {
      const { error } = await db.from(entity.contentTable.table).upsert({ [entity.contentTable.key]: id, ...content });
      if (error) return { error: explain(error) };
    }
    const { data, error } = await db.from(entity.table).update(main).eq("id", id).select("id");
    if (error) return { error: explain(error) };
    if (!data.length) return { error: "Cet élément n'existe plus." };
  } else {
    if (entity.parent) {
      if (!z.uuid().safeParse(parentId).success) return { error: "Élément parent manquant." };
      main[entity.parent.column] = parentId;
    }
    if (entity.sortable) {
      let last = db.from(entity.table).select("position").order("position", { ascending: false }).limit(1);
      if (entity.parent) last = last.eq(entity.parent.column, parentId);
      main.position = ((await last).data?.[0]?.position ?? 0) + 1;
    }
    const { data, error } = await db.from(entity.table).insert(main).select("id").single();
    if (error) return { error: explain(error) };
    savedId = data.id as string;
    if (entity.contentTable) {
      const { error: contentError } = await db.from(entity.contentTable.table).insert({ [entity.contentTable.key]: savedId, ...content });
      if (contentError) {
        await db.from(entity.table).delete().eq("id", savedId);
        return { error: explain(contentError) };
      }
    }
  }

  if (key === "offers") {
    const products = z.array(z.uuid()).safeParse(form.getAll("products"));
    if (!products.success) return { error: "Droits d'accès invalides." };
    const { error } = await db.rpc("admin_set_offer_products", { p_offer: savedId, p_products: products.data });
    if (error) return { error: explain(error) };
  }

  revalidatePath("/", "layout");
  if (!id) redirect(`${entity.path}/${savedId}?cree=1`);
  return { success: "Modifications enregistrées." };
}

export async function deleteEntity(key: string, id: string, back: string): Promise<FormState> {
  const db = await adminClient();
  const entity = getEntity(key);
  if (!entity) return { error: "Type de contenu inconnu." };
  const { error } = await db.from(entity.table).delete().eq("id", z.uuid().parse(id));
  if (error) return { error: explain(error) };
  revalidatePath("/", "layout");
  redirect(back.startsWith("/admin") ? back : "/admin");
}

export async function togglePublished(key: string, id: string, value: boolean): Promise<FormState> {
  const db = await adminClient();
  const entity = getEntity(key);
  if (!entity?.fields.some((f) => f.name === "is_published")) return { error: "Action impossible." };
  const { error } = await db.from(entity.table).update({ is_published: value }).eq("id", z.uuid().parse(id));
  if (error) return { error: error.code === "23514" ? "Conditions de publication non remplies." : explain(error) };
  revalidatePath("/", "layout");
}

export async function moveEntity(key: string, id: string, direction: -1 | 1): Promise<FormState> {
  const db = await adminClient();
  const entity = getEntity(key);
  if (!entity?.sortable) return { error: "Action impossible." };
  const columns = entity.parent ? `id, position, ${entity.parent.column}` : "id, position";
  const { data: current } = await db.from(entity.table).select(columns).eq("id", z.uuid().parse(id)).single();
  if (!current) return { error: "Cet élément n'existe plus." };
  let query = db.from(entity.table).select("id, position").order("position").order("created_at");
  if (entity.parent) query = query.eq(entity.parent.column, (current as unknown as Record<string, string>)[entity.parent.column]);
  const { data, error } = await query;
  if (error) return { error: explain(error) };
  const from = data.findIndex((r) => r.id === id);
  const to = from + direction;
  if (to < 0 || to >= data.length) return;
  [data[from], data[to]] = [data[to], data[from]];
  for (const [i, row] of data.entries())
    if (row.position !== i + 1) {
      const { error: moveError } = await db.from(entity.table).update({ position: i + 1 }).eq("id", row.id);
      if (moveError) return { error: explain(moveError) };
    }
  revalidatePath("/", "layout");
}

export async function setRole(userId: string, _: FormState, form: FormData): Promise<FormState> {
  const db = await adminClient();
  const role = z.enum(["member", "admin"]).safeParse(form.get("role"));
  if (!role.success) return { error: "Rôle invalide." };
  const { error } = await db.rpc("admin_set_role", { p_user: userId, p_role: role.data });
  if (error) return { error: error.message === "last_admin" ? "Impossible de retirer le dernier administrateur." : explain(error) };
  revalidatePath("/admin/utilisateurs", "layout");
  return { success: "Rôle modifié." };
}

export async function setAccess(userId: string, productId: string, granted: boolean): Promise<FormState> {
  const db = await adminClient();
  const { error } = await db.rpc("admin_set_access", { p_user: userId, p_product: productId, p_granted: granted });
  if (error) return { error: explain(error) };
  revalidatePath("/admin/utilisateurs", "layout");
}

export async function saveSettings(_: FormState, form: FormData): Promise<FormState> {
  const db = await adminClient();
  const rows = settingKeys
    .filter((key) => form.has(key))
    .map((key) => ({ key, value: String(form.get(key)).replace(/\r\n/g, "\n").trim().slice(0, 50000) }));
  const { error } = await db.from("site_settings").upsert(rows);
  if (error) return { error: explain(error) };
  revalidatePath("/", "layout");
  return { success: "Contenus enregistrés." };
}

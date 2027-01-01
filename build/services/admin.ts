import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { entities, type Entity } from "@/features/admin/entities";
import { must } from "./db";
import { requireAdmin } from "./auth";

export type Row = Record<string, unknown> & { id: string };

/** Client non typé, pour les entités déclaratives. Session de l'administrateur : le RLS s'applique. */
export async function adminDb() {
  await requireAdmin();
  return (await createClient()) as unknown as SupabaseClient;
}

export type Stats = {
  users: number; active_members: number; courses: number; courses_draft: number; resources: number; resources_draft: number;
  orders_paid: number; orders_pending: number; disputes_open: number; revenue: Record<string, number>; lessons_completed: number; downloads: number;
  months: { month: string; signups: number; revenue: number }[];
};
export async function getStats() {
  return must(await (await adminDb()).rpc("admin_stats")) as Stats;
}

/** Retrouve une entité par son segment d'URL (/admin/formations → courses). */
export function entityBySection(section: string): [string, Entity] | undefined {
  return Object.entries(entities as Record<string, Entity>).find(([, e]) => e.path === `/admin/${section}`);
}

const escapeLike = (q: string) => q.replace(/[\\%_]/g, "\\$&");

export async function listRows(entity: Entity, { parentId, q, page = 1, size = 200 }: { parentId?: string; q?: string; page?: number; size?: number } = {}) {
  const db = await adminDb();
  let query = db.from(entity.table).select("*");
  if (entity.parent && parentId) query = query.eq(entity.parent.column, parentId);
  if (q) query = query.ilike(entity.titleField, `%${escapeLike(q)}%`);
  query = entity.sortable ? query.order("position").order("created_at") : query.order("created_at", { ascending: false });
  return must(await query.range((page - 1) * size, page * size)) as Row[];
}

export async function getRow(entity: Entity, id: string) {
  const db = await adminDb();
  const { data, error } = await db.from(entity.table).select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  if (!entity.contentTable) return data as Row;
  const content = await db.from(entity.contentTable.table).select("*").eq(entity.contentTable.key, id).maybeSingle();
  if (content.error) throw new Error(content.error.message);
  return { ...content.data, ...data } as Row;
}

export async function getRelations(entity: Entity) {
  const db = await adminDb();
  const names = [...new Set([...entity.fields.flatMap((f) => (f.relation ? [f.relation] : [])), ...(entity.table === "offers" ? ["products" as const] : [])])];
  const lists = await Promise.all(names.map(async (n) => [n, must(await db.from(n).select("id, name").order("name")) as { id: string; name: string }[]] as const));
  return Object.fromEntries(lists) as Record<string, { id: string; name: string }[]>;
}

export async function getOfferProducts(offerId: string) {
  return (must(await (await adminDb()).from("offer_products").select("product_id").eq("offer_id", offerId)) as { product_id: string }[]).map((r) => r.product_id);
}

export async function listOrphanFiles() {
  await requireAdmin();
  return must(await (await createClient()).rpc("admin_orphan_files"));
}

const SIZE = 30;
export const PAGE_SIZE = SIZE;

export async function listUsers({ q, role, page }: { q: string; role: string; page: number }) {
  await requireAdmin();
  const db = await createClient();
  let query = db.from("profiles").select("*, user_entitlements!user_entitlements_user_id_fkey(revoked_at, products(name))").order("created_at", { ascending: false });
  // Virgules et parenthèses ont un sens dans la syntaxe de filtre PostgREST.
  const safe = escapeLike(q.replace(/[,()"]/g, " ").trim());
  if (safe) query = query.or(`email.ilike.%${safe}%,full_name.ilike.%${safe}%`);
  if (role === "admin" || role === "member") query = query.eq("role_id", role);
  return must(await query.range((page - 1) * SIZE, page * SIZE));
}

export async function getUserDetail(id: string) {
  await requireAdmin();
  const db = await createClient();
  const { data: profile } = await db.from("profiles").select("*").eq("id", id).maybeSingle();
  if (!profile) return null;
  const [products, entitlements, orders, progress, courses, activity] = await Promise.all([
    db.from("products").select("id, name, description").order("name"),
    db.from("user_entitlements").select("*").eq("user_id", id),
    db.from("orders").select("*").eq("user_id", id).order("created_at", { ascending: false }),
    db.rpc("course_progress", { p_user: id }),
    db.from("courses").select("id, title"),
    db.from("activity_logs").select("*").eq("actor_id", id).eq("is_admin", false).order("id", { ascending: false }).limit(15),
  ]);
  const titles = new Map(must(courses).map((c) => [c.id, c.title]));
  return {
    profile, products: must(products), entitlements: must(entitlements), orders: must(orders), activity: must(activity),
    progress: must(progress).filter((p) => p.last_activity).map((p) => ({ ...p, title: titles.get(p.course_id) ?? "" })),
  };
}

export async function listOrders({ q, status, page }: { q: string; status: string; page: number }) {
  await requireAdmin();
  const db = await createClient();
  let query = db.from("orders").select("*, payments(*)").order("created_at", { ascending: false });
  if (q) query = query.ilike("email", `%${escapeLike(q)}%`);
  if (["pending", "paid", "failed", "expired", "refunded", "disputed"].includes(status)) query = query.eq("status", status as "paid");
  return must(await query.range((page - 1) * SIZE, page * SIZE));
}

export async function listLogs({ page, all, size = SIZE }: { page: number; all?: boolean; size?: number }) {
  await requireAdmin();
  const db = await createClient();
  let query = db.from("activity_logs").select("*, profiles(email)").order("id", { ascending: false });
  if (!all) query = query.eq("is_admin", true);
  return must(await query.range((page - 1) * size, page * size));
}

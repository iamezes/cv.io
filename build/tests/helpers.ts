import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

for (const line of readFileSync(".env.local", "utf8").split("\n")) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m) process.env[m[1]] ??= m[2];
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
if (!/127\.0\.0\.1|localhost/.test(url)) throw new Error("Les tests ne s'exécutent que sur une base locale.");

const options = { auth: { persistSession: false, autoRefreshToken: false } };
export const service = createClient<Database>(url, process.env.SUPABASE_SECRET_KEY!, options);
export const anon = () => createClient<Database>(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, options);
export const PASSWORD = "Motdepasse-Test-42";

export async function makeUser(role: "member" | "admin" = "member") {
  const email = `t-${crypto.randomUUID()}@example.test`;
  const { data, error } = await service.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: "Compte Test" },
  });
  if (error) throw error;
  if (role === "admin") await service.from("profiles").update({ role_id: "admin" }).eq("id", data.user.id);
  const client = anon();
  const signed = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (signed.error) throw signed.error;
  return { id: data.user.id, email, client };
}

export async function ok<T>(q: PromiseLike<{ data: T; error: { message: string } | null }>) {
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data as NonNullable<T>;
}

/** Formation payante publiée + leçon + aperçu, et ressource payante, liées à un product dédié. */
export async function makeContent() {
  const s = crypto.randomUUID().slice(0, 8);
  const product = await ok(service.from("products").insert({ slug: `p-${s}`, name: `Droit ${s}` }).select().single());
  const offer = await ok(
    service.from("offers").insert({ slug: `o-${s}`, name: `Offre ${s}`, price_cents: 9700, is_published: true }).select().single(),
  );
  await ok(service.from("offer_products").insert({ offer_id: offer.id, product_id: product.id }).select());
  const course = await ok(
    service.from("courses").insert({ slug: `c-${s}`, title: `Formation ${s}`, product_id: product.id, is_published: true }).select().single(),
  );
  const module = await ok(service.from("course_modules").insert({ course_id: course.id, title: `Module ${s}` }).select().single());
  const mk = async (title: string, position: number, extra = {}) => {
    const l = await ok(
      service.from("lessons").insert({ module_id: module.id, title, position, is_published: true, ...extra }).select().single(),
    );
    await ok(service.from("lesson_contents").insert({ lesson_id: l.id, body: `SECRET ${title}` }).select());
    return l;
  };
  const preview = await mk(`Aperçu ${s}`, 1, { is_preview: true });
  const lesson = await mk(`Leçon ${s}`, 2);
  const draft = await mk(`Brouillon ${s}`, 3, { is_published: false });
  const category = await ok(service.from("resource_categories").select("id").eq("slug", "prompts").single());
  const resource = await ok(
    service
      .from("resources")
      .insert({ slug: `r-${s}`, name: `Ressource ${s}`, category_id: category.id, product_id: product.id, is_published: true, tags: ["test"] })
      .select()
      .single(),
  );
  await ok(service.from("resource_contents").insert({ resource_id: resource.id, content: `Contenu payant ${s}` }).select());
  return { s, product, offer, course, module, preview, lesson, draft, resource };
}

"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { plural } from "@/lib/utils";
import { must } from "@/services/db";
import { requireAdmin } from "@/services/auth";
import type { Json } from "@/types/database";
import { parseImport, type Parsed } from "./import";

export type ImportReport = { file: string; title?: string; lines: string[]; warnings: string[]; error?: string; href?: string };

const input = z.array(z.object({ name: z.string().max(300), text: z.string().max(4_000_000) })).min(1).max(200);
type Db = Awaited<ReturnType<typeof createClient>>;

/** Sans `commit`, analyse seulement. Chaque fichier est indépendant : une erreur n'arrête pas les autres. */
export async function importFiles(files: { name: string; text: string }[], commit: boolean, publish: boolean): Promise<ImportReport[]> {
  await requireAdmin();
  const db = await createClient();
  const [products, categories] = await Promise.all([db.from("products").select("slug"), db.from("resource_categories").select("slug")]);
  const known = { products: must(products).map((p) => p.slug), categories: must(categories).map((c) => c.slug) };
  const reports: ImportReport[] = [];
  const seen = new Set<string>();
  for (const { name, text } of input.parse(files)) {
    try {
      const parsed = parseImport(text);
      const { item } = parsed;
      if (item.product && !known.products.includes(item.product)) throw new Error(`droit d'accès inconnu : « ${item.product} ». Existants : ${known.products.join(", ")}.`);
      if (item.kind === "resource") {
        if (!known.categories.includes(item.category)) throw new Error(`catégorie inconnue : « ${item.category} ». Existantes : ${known.categories.join(", ")}.`);
        if (seen.has(item.slug)) throw new Error(`l'identifiant « ${item.slug} » est déjà utilisé par un autre fichier de cet envoi.`);
        seen.add(item.slug);
      }
      reports.push({ file: name, ...(commit ? await save(db, parsed, publish) : await preview(db, parsed)), warnings: parsed.warnings });
    } catch (e) {
      const message = (e as Error).message;
      reports.push({ file: name, lines: [], warnings: [], error: message.charAt(0).toUpperCase() + message.slice(1) });
    }
  }
  if (commit) revalidatePath("/", "layout");
  return reports;
}

async function preview(db: Db, { item }: Parsed) {
  if (item.kind === "resource") {
    const exists = must(await db.from("resources").select("id").eq("slug", item.slug)).length;
    return { title: item.name, lines: [exists ? "Ressource déjà présente : elle ne sera pas modifiée." : "Nouvelle ressource, créée en brouillon."] };
  }
  const [course] = must(await db.from("courses").select("id, is_published, course_modules(title)").eq("slug", item.slug));
  const present = new Set(course?.course_modules.map((m) => m.title.toLowerCase()));
  const added = item.modules.filter((m) => !present.has(m.title.toLowerCase()));
  const skipped = item.modules.length - added.length;
  return {
    title: item.title,
    lines: [
      course ? `Formation déjà présente${course.is_published ? " et publiée" : ""} : sa fiche ne sera pas modifiée.` : "Nouvelle formation, créée en brouillon.",
      `À ajouter : ${plural(added.length, "module")}, ${plural(added.reduce((n, m) => n + m.lessons.length, 0), "chapitre")}.`,
      ...(skipped ? [`${plural(skipped, "module déjà présent", "modules déjà présents")} : ignoré${skipped > 1 ? "s" : ""}.`] : []),
    ],
  };
}

async function save(db: Db, { item }: Parsed, publish: boolean) {
  const { data, error } = item.kind === "course"
    ? await db.rpc("admin_import_course", { p_course: item as unknown as Json, p_publish: publish })
    : await db.rpc("admin_import_resource", { p_resource: item as unknown as Json });
  if (error) {
    console.error("Import", item.slug, error);
    throw new Error("l'enregistrement a échoué, rien n'a été importé depuis ce fichier. Réessayez.");
  }
  const r = data as { id: string; created: boolean; modules?: number; lessons?: number };
  return item.kind === "course"
    ? { title: item.title, href: `/admin/formations/${r.id}`, lines: [`${r.created ? "Formation créée en brouillon" : "Formation complétée"} : ${plural(r.modules!, "module ajouté", "modules ajoutés")}, ${plural(r.lessons!, "chapitre ajouté", "chapitres ajoutés")}.`] }
    : { title: item.name, href: `/admin/ressources/${r.id}`, lines: [r.created ? "Ressource créée en brouillon." : "Ressource déjà présente, non modifiée."] };
}

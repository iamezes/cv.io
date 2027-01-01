import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { settings, type SettingKey } from "@/features/site/settings";
import { must } from "./db";

export const getSettings = cache(async () => {
  const db = await createClient();
  const rows = must(await db.from("site_settings").select("key, value"));
  const saved = new Map(rows.map((r) => [r.key, r.value]));
  return Object.fromEntries(settings.map((s) => [s.key, saved.get(s.key) ?? s.value])) as Record<SettingKey, string>;
});

export const getOffers = cache(async () => {
  const db = await createClient();
  return must(await db.from("offers").select("*, offer_products(product_id)").eq("is_published", true).order("position"));
});
export type Offer = Awaited<ReturnType<typeof getOffers>>[number];

export const getFaqs = cache(async () => {
  const db = await createClient();
  return must(await db.from("faqs").select("*").eq("is_published", true).order("position"));
});

export async function getTestimonials() {
  const db = await createClient();
  return must(await db.from("testimonials").select("*").eq("is_published", true).order("position"));
}

export async function getShowcases() {
  const db = await createClient();
  return must(await db.from("showcases").select("*").eq("is_published", true).order("position"));
}

/** Catalogue publié, avec le nombre réel de modules et de chapitres publiés. */
export const getCourses = cache(async () => {
  const db = await createClient();
  const rows = must(
    await db.from("courses").select("*, course_modules(id, lessons(id))").eq("is_published", true)
      .eq("course_modules.lessons.is_published", true).order("position"),
  );
  return rows.map(({ course_modules, ...course }) => ({
    ...course,
    modules: course_modules.length,
    lessons: course_modules.reduce((n, m) => n + m.lessons.length, 0),
  }));
});
export type CourseSummary = Awaited<ReturnType<typeof getCourses>>[number];

export const getCourse = cache(async (slug: string) => {
  const db = await createClient();
  const { data, error } = await db.from("courses").select("*, course_modules(*, lessons(*))").eq("slug", slug).eq("is_published", true)
    .eq("course_modules.lessons.is_published", true)
    .order("position", { referencedTable: "course_modules" }).order("position", { referencedTable: "course_modules.lessons" }).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
});
export type Course = NonNullable<Awaited<ReturnType<typeof getCourse>>>;

export const getResources = cache(async () => {
  const db = await createClient();
  return must(
    await db.from("resources").select("*, resource_categories(slug, name)").eq("is_published", true).order("published_at", { ascending: false }),
  );
});
export type Resource = Awaited<ReturnType<typeof getResources>>[number];

export const getCategories = cache(async () => {
  const db = await createClient();
  return must(await db.from("resource_categories").select("*").order("position"));
});

export const getResource = cache(async (slug: string) => {
  const db = await createClient();
  const { data, error } = await db.from("resources").select("*, resource_categories(slug, name), resource_contents(content, instructions, file_path)")
    .eq("slug", slug).eq("is_published", true).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
});

/** Contenu d'une leçon ; null si le RLS refuse l'accès. */
export async function getLessonContent(lessonId: string) {
  const db = await createClient();
  const [content, documents] = await Promise.all([
    db.from("lesson_contents").select("body, video_url, video_path").eq("lesson_id", lessonId).maybeSingle(),
    db.from("lesson_documents").select("id, title").eq("lesson_id", lessonId).order("position"),
  ]);
  if (content.error) throw new Error(content.error.message);
  return content.data && { ...content.data, documents: must(documents) };
}

import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { must } from "./db";
import { requireUser } from "./auth";
import { getCourse, getCourses } from "./content";

type Gated = { access: "public" | "member" | "product"; product_id: string | null };

/** Reflète app.can_access() pour l'affichage. Le contrôle réel reste le RLS. */
export const getAccess = cache(async () => {
  const user = await requireUser();
  const db = await createClient();
  const products = new Set(must(await db.rpc("my_products")));
  return (item: Gated) => user.role_id === "admin" || item.access !== "product" || products.has(item.product_id ?? "");
});

export const getProgress = cache(async () => {
  const user = await requireUser();
  const db = await createClient();
  const rows = must(await db.rpc("course_progress", { p_user: user.id }));
  return new Map(rows.map((r) => [r.course_id, r]));
});

export const getMemberCourses = cache(async () => {
  const [courses, can, progress] = await Promise.all([getCourses(), getAccess(), getProgress()]);
  return courses.map((c) => {
    const p = progress.get(c.id);
    return { ...c, accessible: can(c), total: p?.total ?? 0, completed: p?.completed ?? 0, lastLesson: p?.last_lesson_id ?? null, lastActivity: p?.last_activity ?? null };
  });
});
export type MemberCourse = Awaited<ReturnType<typeof getMemberCourses>>[number];

export const getFavoriteIds = cache(async () => {
  await requireUser();
  const db = await createClient();
  return must(await db.from("user_favorites").select("resource_id").order("created_at", { ascending: false })).map((f) => f.resource_id);
});

export async function getLessonProgress(lessonIds: string[]) {
  const user = await requireUser();
  const db = await createClient();
  if (!lessonIds.length) return new Map();
  const rows = must(await db.from("lesson_progress").select("*").eq("user_id", user.id).in("lesson_id", lessonIds));
  return new Map(rows.map((r) => [r.lesson_id, r]));
}

export async function getActivity(limit = 50, offset = 0) {
  const user = await requireUser();
  const db = await createClient();
  return must(await db.from("activity_logs").select("*").eq("actor_id", user.id).eq("is_admin", false).order("id", { ascending: false }).range(offset, offset + limit - 1));
}

export async function getOrders() {
  const user = await requireUser();
  const db = await createClient();
  return must(await db.from("orders").select("*, payments(*)").eq("user_id", user.id).order("created_at", { ascending: false }));
}

/** Chapitre à proposer sur le tableau de bord : le dernier ouvert, ou le suivant à faire s'il est terminé. */
export async function getResumeLesson(slug: string, lastLesson: string) {
  const lessons = (await getCourse(slug))?.course_modules.flatMap((m) => m.lessons) ?? [];
  const progress = await getLessonProgress(lessons.map((l) => l.id));
  const todo = (l: (typeof lessons)[number]) => progress.get(l.id)?.status !== "completed";
  const index = lessons.findIndex((l) => l.id === lastLesson);
  return lessons.slice(Math.max(index, 0)).find(todo) ?? lessons.find(todo) ?? lessons[index];
}

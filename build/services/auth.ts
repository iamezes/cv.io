import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Utilisateur vérifié auprès de Supabase Auth, avec son profil ; null pour un visiteur. */
export const getUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", data.user.id).single();
  return profile;
});

export async function requireUser(next = "/espace") {
  const user = await getUser();
  if (!user) redirect(`/connexion?next=${encodeURIComponent(next)}`);
  return user;
}

/** Les non-administrateurs reçoivent une 404 : l'existence du back-office n'est pas révélée. */
export async function requireAdmin() {
  const user = await requireUser("/admin");
  if (user.role_id !== "admin") notFound();
  return user;
}

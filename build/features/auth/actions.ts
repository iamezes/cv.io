"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/env";
import { safeNext } from "@/lib/utils";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/services/auth";
import { closeOpenSessions } from "@/services/payments";
import type { FormState } from "@/lib/form";

const email = z.string().trim().toLowerCase().pipe(z.email("Adresse email invalide."));
const password = z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères.").max(72, "72 caractères maximum.");
const fullName = z.string().trim().min(1, "Indique ton nom.").max(120, "120 caractères maximum.");

const messages: Record<string, string> = {
  invalid_credentials: "Email ou mot de passe incorrect.",
  email_not_confirmed: "Confirme d'abord ton adresse grâce au lien reçu par email.",
  over_email_send_rate_limit: "Trop d'emails envoyés. Patiente quelques minutes.",
  over_request_rate_limit: "Trop de tentatives. Patiente quelques minutes.",
  same_password: "Choisis un mot de passe différent de l'actuel.",
  weak_password: "Ce mot de passe est trop faible.",
};
const fail = (code: string | undefined, fields?: Record<string, string>): FormState => ({
  error: messages[code ?? ""] ?? "Une erreur est survenue. Réessaie dans quelques instants.",
  fields,
});
const text = (form: FormData, name: string) => String(form.get(name) ?? "");

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const fields = { email: text(form, "email") };
  const input = z.object({ email, password: z.string().min(1, "Indique ton mot de passe.") }).safeParse(Object.fromEntries(form));
  if (!input.success) return { error: input.error.issues[0].message, fields };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(input.data);
  if (error) return fail(error.code, fields);
  revalidatePath("/", "layout");
  redirect(safeNext(form.get("next")));
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const fields = { email: text(form, "email"), full_name: text(form, "full_name") };
  const input = z.object({ email, password, full_name: fullName }).safeParse(Object.fromEntries(form));
  if (!input.success) return { error: input.error.issues[0].message, fields };
  const supabase = await createClient();
  const next = safeNext(form.get("next"));
  const { data, error } = await supabase.auth.signUp({
    email: input.data.email,
    password: input.data.password,
    options: {
      data: { full_name: input.data.full_name },
      emailRedirectTo: `${siteUrl()}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });
  if (error && error.code !== "user_already_exists") return fail(error.code, fields);
  if (data.session) {
    revalidatePath("/", "layout");
    redirect(next);
  }
  // Même réponse si le compte existe déjà, pour ne pas révéler les adresses inscrites.
  return { success: `Un email de confirmation a été envoyé à ${input.data.email}. Ouvre le lien pour activer ton compte.` };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/");
}

export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  const fields = { email: text(form, "email") };
  const input = email.safeParse(form.get("email"));
  if (!input.success) return { error: input.error.issues[0].message, fields };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(input.data, {
    redirectTo: `${siteUrl()}/auth/confirm?next=/reinitialisation`,
  });
  if (error) return fail(error.code, fields);
  return { success: "Si un compte correspond à cette adresse, un lien de réinitialisation vient d'être envoyé." };
}

export async function updatePassword(_: FormState, form: FormData): Promise<FormState> {
  await requireUser("/reinitialisation");
  const input = password.safeParse(form.get("password"));
  if (!input.success) return { error: input.error.issues[0].message };
  if (input.data !== form.get("confirm")) return { error: "Les deux mots de passe ne correspondent pas." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: input.data });
  if (error) return fail(error.code);
  return { success: "Ton mot de passe a été modifié." };
}

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/espace/profil");
  const fields = { full_name: text(form, "full_name") };
  const input = fullName.safeParse(form.get("full_name"));
  if (!input.success) return { error: input.error.issues[0].message, fields };
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ full_name: input.data }).eq("id", user.id);
  if (error) return fail(undefined, fields);
  revalidatePath("/espace", "layout");
  return { success: "Profil enregistré.", fields: { full_name: input.data } };
}

/** Suppression définitive. Le mot de passe est redemandé : une session laissée ouverte ne suffit pas. */
export async function deleteAccount(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/espace/profil");
  if (form.get("confirm") !== "on") return { error: "Coche la case pour confirmer la suppression." };
  // Client séparé : vérifier le mot de passe ne doit pas remplacer la session en cours.
  const check = createPlainClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: passwordError } = await check.auth.signInWithPassword({ email: user.email, password: text(form, "password") });
  if (passwordError) return passwordError.code === "invalid_credentials" || !text(form, "password") ? { error: "Mot de passe incorrect." } : fail(passwordError.code);

  const admin = createAdminClient();
  if (user.role_id === "admin") {
    const { count, error } = await admin.from("profiles").select("id", { count: "exact", head: true }).eq("role_id", "admin");
    if (error) return fail(undefined);
    if ((count ?? 0) <= 1) return { error: "Tu es le seul administrateur. Nomme quelqu'un d'autre avant de supprimer ton compte." };
  }
  // Sans cela, une page de paiement encore ouverte pourrait débiter un compte supprimé.
  if (!(await closeOpenSessions(user.id))) return { error: "Un paiement est en cours de confirmation. Réessaie dans quelques minutes." };

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    console.error("Suppression de compte", user.id, error.message);
    return fail(undefined);
  }
  await (await createClient()).auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/connexion?compte=supprime");
}

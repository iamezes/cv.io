import "server-only";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import type { HouseholdCtx, Role } from "./access";
import { hasRole } from "./access";
import { AppError } from "./errors";
import { getHouseholdCtx, getSessionUser } from "./session";
import type { PublicUser } from "./services/auth";

export type ActionState = {
  ok: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
  data?: Record<string, unknown>;
  /** Change à chaque réponse : permet de réinitialiser un formulaire après succès. */
  at?: number;
} | null;

export function toActionError(err: unknown): ActionState {
  unstable_rethrow(err);
  if (err instanceof AppError) return { ok: false, error: err.message, at: Date.now() };
  if (err instanceof ZodError) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of err.issues) {
      const key = issue.path.join(".") || "form";
      fieldErrors[key] ??= issue.message;
    }
    return { ok: false, error: err.issues[0]?.message ?? "Données invalides.", fieldErrors, at: Date.now() };
  }
  console.error(err);
  return { ok: false, error: "Une erreur inattendue est survenue. Réessayez dans un instant.", at: Date.now() };
}

/** Exécute une action serveur dans le contexte du foyer actif, avec gestion uniforme des erreurs. */
export async function withHousehold(
  min: Role,
  fn: (ctx: HouseholdCtx, user: PublicUser) => Promise<ActionState | string | void>,
): Promise<ActionState> {
  try {
    const user = await getSessionUser();
    if (!user) return { ok: false, error: "Votre session a expiré. Reconnectez-vous.", at: Date.now() };
    const ctx = await getHouseholdCtx();
    if (!ctx) return { ok: false, error: "Créez d'abord votre foyer.", at: Date.now() };
    if (!hasRole(ctx.role, min)) {
      return { ok: false, error: "Votre rôle dans le foyer ne permet pas cette action.", at: Date.now() };
    }
    const res = await fn(ctx, user);
    if (typeof res === "string") return { ok: true, message: res, at: Date.now() };
    return res ?? { ok: true, at: Date.now() };
  } catch (err) {
    return toActionError(err);
  }
}

export function str(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
}

export function strs(fd: FormData, key: string): string[] {
  return fd.getAll(key).filter((v): v is string => typeof v === "string" && v !== "");
}

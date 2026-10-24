import { and, asc, eq } from "drizzle-orm";
import type { Database } from "@/db";
import { householdMembers, users } from "@/db/schema";
import { forbidden } from "./errors";

export type Role = "owner" | "editor" | "shopper";

const RANK: Record<Role, number> = { shopper: 1, editor: 2, owner: 3 };

export const ROLE_LABELS: Record<Role, string> = {
  owner: "Responsable du foyer",
  editor: "Membre (planning, placard, courses)",
  shopper: "Courses uniquement",
};

/**
 * Contexte d'accès d'un utilisateur à SON foyer actif. Toutes les fonctions de service
 * reçoivent ce contexte et filtrent systématiquement par householdId : un identifiant
 * appartenant à un autre foyer est traité comme introuvable.
 */
export interface HouseholdCtx {
  db: Database;
  userId: string;
  householdId: string;
  role: Role;
}

export function hasRole(role: Role, min: Role): boolean {
  return RANK[role] >= RANK[min];
}

export function assertRole(ctx: HouseholdCtx, min: Role, message?: string): void {
  if (!hasRole(ctx.role, min)) {
    throw forbidden(
      message ??
        (min === "owner"
          ? "Seul le responsable du foyer peut effectuer cette action."
          : "Votre rôle dans le foyer permet seulement de consulter et de cocher la liste de courses."),
    );
  }
}

/** Résout le foyer actif de l'utilisateur (ou le premier foyer dont il est membre). */
export async function resolveHouseholdCtx(
  db: Database,
  user: { id: string; activeHouseholdId: string | null },
): Promise<HouseholdCtx | null> {
  if (user.activeHouseholdId) {
    const m = await db.query.householdMembers.findFirst({
      where: and(eq(householdMembers.userId, user.id), eq(householdMembers.householdId, user.activeHouseholdId)),
    });
    if (m) return { db, userId: user.id, householdId: m.householdId, role: m.role };
  }
  const first = await db.query.householdMembers.findFirst({
    where: eq(householdMembers.userId, user.id),
    orderBy: asc(householdMembers.createdAt),
  });
  if (!first) return null;
  await db.update(users).set({ activeHouseholdId: first.householdId }).where(eq(users.id, user.id));
  return { db, userId: user.id, householdId: first.householdId, role: first.role };
}

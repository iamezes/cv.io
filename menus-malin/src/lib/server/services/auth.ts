import { and, count, eq, gt, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "@/db";
import { householdMembers, households, passwordResetTokens, sessions, users } from "@/db/schema";
import { appUrl, sendEmail } from "../email";
import { AppError } from "../errors";
import { DUMMY_HASH, PASSWORD_MIN_LENGTH, hashPassword, verifyPassword } from "../password";
import { rateLimit } from "../rate-limit";
import { randomToken, sha256 } from "../tokens";

export const SESSION_DURATION_DAYS = 30;
const RESET_TOKEN_MINUTES = 60;

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ message: "Adresse e-mail invalide." }));

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Le mot de passe doit contenir au moins ${PASSWORD_MIN_LENGTH} caractères.`)
  .max(200, "Mot de passe trop long.");

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Indiquez votre prénom.").max(80),
  email: emailSchema,
  password: passwordSchema,
});

export type PublicUser = { id: string; email: string; name: string; isAdmin: boolean; activeHouseholdId: string | null };

function isAdminEmail(email: string): boolean {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .includes(email);
}

export async function registerUser(db: Database, input: z.input<typeof registerSchema>): Promise<PublicUser> {
  const data = registerSchema.parse(input);
  const existing = await db.query.users.findFirst({ where: eq(users.email, data.email), columns: { id: true } });
  if (existing) throw new AppError("Un compte existe déjà avec cette adresse. Connectez-vous ou réinitialisez votre mot de passe.", "conflict");
  const [user] = await db
    .insert(users)
    .values({ email: data.email, name: data.name, passwordHash: await hashPassword(data.password), isAdmin: isAdminEmail(data.email) })
    .returning();
  return toPublic(user);
}

export async function authenticate(db: Database, emailInput: string, password: string, clientKey: string): Promise<PublicUser> {
  const email = emailSchema.safeParse(emailInput);
  await rateLimit(db, `login:${clientKey}`, 20, 15 * 60);
  if (!email.success) throw new AppError("E-mail ou mot de passe incorrect.");
  await rateLimit(db, `login-email:${email.data}`, 8, 15 * 60);
  const user = await db.query.users.findFirst({ where: eq(users.email, email.data) });
  // Vérification systématique pour ne pas révéler l'existence du compte par le temps de réponse.
  const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw new AppError("E-mail ou mot de passe incorrect.");
  return toPublic(user);
}

export async function createSession(db: Database, userId: string, userAgent?: string | null): Promise<{ token: string; expiresAt: Date }> {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_DURATION_DAYS * 86_400_000);
  await db.insert(sessions).values({ id: sha256(token), userId, expiresAt, userAgent: userAgent?.slice(0, 300) ?? null });
  return { token, expiresAt };
}

/** Valide un jeton de session et prolonge la session si elle expire bientôt. */
export async function validateSession(db: Database, token: string): Promise<PublicUser | null> {
  if (!token || token.length > 100) return null;
  const id = sha256(token);
  const row = await db
    .select({ user: users, expiresAt: sessions.expiresAt })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, id), gt(sessions.expiresAt, new Date())))
    .limit(1);
  if (row.length === 0) return null;
  const { user, expiresAt } = row[0];
  if (expiresAt.getTime() - Date.now() < (SESSION_DURATION_DAYS / 2) * 86_400_000) {
    await db
      .update(sessions)
      .set({ expiresAt: new Date(Date.now() + SESSION_DURATION_DAYS * 86_400_000) })
      .where(eq(sessions.id, id));
  }
  return toPublic(user);
}

export async function deleteSession(db: Database, token: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.id, sha256(token)));
}

/** Demande de réinitialisation : réponse identique que le compte existe ou non. */
export async function requestPasswordReset(db: Database, emailInput: string, clientKey: string): Promise<{ resetUrl?: string }> {
  await rateLimit(db, `reset:${clientKey}`, 5, 15 * 60);
  const email = emailSchema.safeParse(emailInput);
  if (!email.success) return {};
  const user = await db.query.users.findFirst({ where: eq(users.email, email.data) });
  if (!user) return {};
  const token = randomToken();
  await db.insert(passwordResetTokens).values({
    userId: user.id,
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + RESET_TOKEN_MINUTES * 60_000),
  });
  const resetUrl = appUrl(`/reinitialiser?token=${encodeURIComponent(token)}`);
  await sendEmail({
    to: user.email,
    subject: "Réinitialisation de votre mot de passe Menus Malin",
    text: `Bonjour ${user.name},\n\nPour choisir un nouveau mot de passe, ouvrez ce lien (valable ${RESET_TOKEN_MINUTES} minutes) :\n${resetUrl}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez ce message.\n\nL'équipe Menus Malin`,
  });
  return { resetUrl };
}

export async function resetPassword(db: Database, token: string, newPassword: string): Promise<PublicUser> {
  const password = passwordSchema.parse(newPassword);
  return db.transaction(async (tx) => {
    const row = await tx.query.passwordResetTokens.findFirst({
      where: and(eq(passwordResetTokens.tokenHash, sha256(token)), isNull(passwordResetTokens.usedAt), gt(passwordResetTokens.expiresAt, new Date())),
    });
    if (!row) throw new AppError("Ce lien n'est plus valable. Faites une nouvelle demande de réinitialisation.");
    await tx.update(passwordResetTokens).set({ usedAt: new Date() }).where(eq(passwordResetTokens.id, row.id));
    const [user] = await tx.update(users).set({ passwordHash: await hashPassword(password) }).where(eq(users.id, row.userId)).returning();
    // Déconnecte toutes les sessions existantes.
    await tx.delete(sessions).where(eq(sessions.userId, row.userId));
    return toPublic(user);
  });
}

export async function changePassword(db: Database, userId: string, current: string, next: string): Promise<void> {
  const password = passwordSchema.parse(next);
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  if (!user || !(await verifyPassword(current, user.passwordHash))) throw new AppError("Mot de passe actuel incorrect.");
  await db.update(users).set({ passwordHash: await hashPassword(password) }).where(eq(users.id, userId));
}

function toPublic(u: typeof users.$inferSelect): PublicUser {
  return { id: u.id, email: u.email, name: u.name, isAdmin: u.isAdmin, activeHouseholdId: u.activeHouseholdId };
}

/**
 * Supprime le compte. Les foyers dont l'utilisateur est seul membre sont supprimés ;
 * s'il est responsable d'un foyer partagé, il doit d'abord retirer les autres membres.
 */
export async function deleteAccount(db: Database, userId: string, password: string): Promise<void> {
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  if (!user || !(await verifyPassword(password, user.passwordHash))) throw new AppError("Mot de passe incorrect.");
  const owned = await db.select({ householdId: householdMembers.householdId }).from(householdMembers).where(and(eq(householdMembers.userId, userId), eq(householdMembers.role, "owner")));
  const toDelete: string[] = [];
  for (const { householdId } of owned) {
    const [{ value }] = await db.select({ value: count() }).from(householdMembers).where(eq(householdMembers.householdId, householdId));
    if (value > 1) throw new AppError("Vous êtes responsable d'un foyer partagé : retirez d'abord les autres membres.", "conflict");
    toDelete.push(householdId);
  }
  await db.transaction(async (tx) => {
    if (toDelete.length) await tx.delete(households).where(inArray(households.id, toDelete));
    await tx.delete(users).where(eq(users.id, userId));
  });
}

import { sql } from "drizzle-orm";
import type { Database } from "@/db";
import { rateLimits } from "@/db/schema";
import { AppError } from "./errors";

/**
 * Limiteur de débit stocké en base (fonctionne avec plusieurs instances).
 * Lève une erreur quand plus de `limit` tentatives ont lieu dans la fenêtre.
 */
export async function rateLimit(db: Database, key: string, limit: number, windowSeconds: number): Promise<void> {
  const resetAt = new Date(Date.now() + windowSeconds * 1000);
  const [row] = await db
    .insert(rateLimits)
    .values({ key, count: 1, resetAt })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.resetAt} < now() then 1 else ${rateLimits.count} + 1 end`,
        resetAt: sql`case when ${rateLimits.resetAt} < now() then ${resetAt.toISOString()}::timestamptz else ${rateLimits.resetAt} end`,
      },
    })
    .returning({ count: rateLimits.count });
  if (row.count > limit) {
    throw new AppError("Trop de tentatives. Patientez quelques minutes avant de réessayer.", "rate_limited");
  }
}

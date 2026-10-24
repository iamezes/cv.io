import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { seedCatalog } from "@/db/seed";
import { type HouseholdCtx, resolveHouseholdCtx } from "@/lib/server/access";
import { registerUser } from "@/lib/server/services/auth";
import { createHousehold } from "@/lib/server/services/households";

export const db = () => getDb();

let seeded = false;

/** Vide les données utilisateurs (le catalogue est conservé) et recharge le catalogue au besoin. */
export async function resetDatabase() {
  const d = db();
  if (!seeded) {
    await seedCatalog(d);
    seeded = true;
  }
  // DELETE plutôt que TRUNCATE … CASCADE, qui viderait aussi le catalogue (recettes, prix).
  await d.execute(sql`DELETE FROM recipes WHERE household_id IS NOT NULL`);
  await d.execute(sql`DELETE FROM ingredient_prices WHERE household_id IS NOT NULL`);
  await d.execute(sql`DELETE FROM households`);
  await d.execute(sql`DELETE FROM users`);
  await d.execute(sql`DELETE FROM rate_limits`);
  await d.execute(sql`DELETE FROM stripe_events`);
}

let n = 0;
export async function makeHousehold(name = "Foyer", opts: { budget?: number } = {}): Promise<HouseholdCtx & { email: string }> {
  n++;
  const email = `user${n}-${Date.now()}@exemple.fr`;
  const user = await registerUser(db(), { name, email, password: "motdepasse-solide" });
  await createHousehold(db(), user.id, { name, adults: 2, children: 1, weeklyBudgetEuros: opts.budget ?? 70, mealSlots: ["diner"], planDays: 7 });
  const ctx = await resolveHouseholdCtx(db(), { id: user.id, activeHouseholdId: null });
  return { ...ctx!, email };
}

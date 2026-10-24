import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import type { MealSubstitution } from "@/lib/domain/types";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());
const textArray = (name: string) =>
  text(name)
    .array()
    .notNull()
    .default(sql`'{}'::text[]`);

/* ------------------------------------------------------------------ */
/* Comptes et sessions                                                 */
/* ------------------------------------------------------------------ */

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  isAdmin: boolean("is_admin").notNull().default(false),
  activeHouseholdId: uuid("active_household_id").references((): AnyPgColumn => households.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const sessions = pgTable(
  "sessions",
  {
    /** Empreinte SHA-256 du jeton : le jeton brut n'est jamais stocké. */
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    userAgent: text("user_agent"),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});

/* ------------------------------------------------------------------ */
/* Foyers                                                              */
/* ------------------------------------------------------------------ */

export const households = pgTable("households", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  adults: integer("adults").notNull().default(2),
  children: integer("children").notNull().default(0),
  servings: integer("servings").notNull().default(2),
  weeklyBudgetCents: integer("weekly_budget_cents").notNull().default(6000),
  mealSlots: text("meal_slots")
    .array()
    .notNull()
    .default(sql`'{diner}'::text[]`),
  planDays: integer("plan_days").notNull().default(7),
  onboardedAt: timestamp("onboarded_at", { withTimezone: true }),
  stripeCustomerId: text("stripe_customer_id").unique(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const householdMembers = pgTable(
  "household_members",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** owner : tout, y compris abonnement et membres · editor : placard, planning, courses · shopper : consulter et cocher */
    role: text("role", { enum: ["owner", "editor", "shopper"] }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [unique("household_members_unique").on(t.householdId, t.userId), index("household_members_user_idx").on(t.userId)],
);

export const householdInvitations = pgTable(
  "household_invitations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    role: text("role", { enum: ["editor", "shopper"] }).notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    invitedByUserId: uuid("invited_by_user_id").references(() => users.id, { onDelete: "set null" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("household_invitations_household_idx").on(t.householdId)],
);

export const householdPreferences = pgTable("household_preferences", {
  householdId: uuid("household_id")
    .primaryKey()
    .references(() => households.id, { onDelete: "cascade" }),
  diets: textArray("diets"),
  allergens: textArray("allergens"),
  maxPrepMinutes: integer("max_prep_minutes"),
  /** Équipement disponible ; tableau vide = non renseigné (aucun filtre). */
  equipment: textArray("equipment"),
  updatedAt: updatedAt(),
});

export const householdExcludedIngredients = pgTable(
  "household_excluded_ingredients",
  {
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    ingredientId: text("ingredient_id")
      .notNull()
      .references(() => ingredients.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.householdId, t.ingredientId] })],
);

/* ------------------------------------------------------------------ */
/* Référentiel : ingrédients, prix, recettes                           */
/* ------------------------------------------------------------------ */

export const ingredients = pgTable("ingredients", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  aisle: text("aisle").notNull(),
  baseUnit: text("base_unit", { enum: ["g", "ml", "pc"] }).notNull(),
  gramsPerPiece: real("grams_per_piece"),
  densityGPerMl: real("density_g_per_ml"),
  packSize: real("pack_size"),
  pieceName: text("piece_name"),
  tags: textArray("tags"),
  allergens: textArray("allergens"),
  synonyms: textArray("synonyms"),
  isStaple: boolean("is_staple").notNull().default(false),
  shelfLifeDays: integer("shelf_life_days"),
  createdAt: createdAt(),
});

export const ingredientPrices = pgTable(
  "ingredient_prices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ingredientId: text("ingredient_id")
      .notNull()
      .references(() => ingredients.id, { onDelete: "cascade" }),
    /** null = estimation par défaut de Menus Malin ; sinon prix saisi par le foyer. */
    householdId: uuid("household_id").references(() => households.id, { onDelete: "cascade" }),
    priceCents: integer("price_cents").notNull(),
    /** Quantité, en unité de base de l'ingrédient, correspondant au prix. */
    perQuantity: real("per_quantity").notNull(),
    source: text("source", { enum: ["estimation", "foyer"] }).notNull(),
    updatedByUserId: uuid("updated_by_user_id").references(() => users.id, { onDelete: "set null" }),
    updatedAt: updatedAt(),
  },
  (t) => [unique("ingredient_prices_unique").on(t.ingredientId, t.householdId).nullsNotDistinct()],
);

export const ingredientSubstitutions = pgTable(
  "ingredient_substitutions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fromIngredientId: text("from_ingredient_id")
      .notNull()
      .references(() => ingredients.id, { onDelete: "cascade" }),
    toIngredientId: text("to_ingredient_id")
      .notNull()
      .references(() => ingredients.id, { onDelete: "cascade" }),
    ratio: real("ratio").notNull(),
    note: text("note"),
  },
  (t) => [unique("ingredient_substitutions_unique").on(t.fromIngredientId, t.toIngredientId)],
);

export const recipes = pgTable(
  "recipes",
  {
    id: text("id").primaryKey(),
    /** null = recette du catalogue ; sinon recette privée d'un foyer. */
    householdId: uuid("household_id").references(() => households.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    servings: integer("servings").notNull(),
    prepMinutes: integer("prep_minutes").notNull(),
    cookMinutes: integer("cook_minutes").notNull().default(0),
    difficulty: text("difficulty", { enum: ["facile", "moyen", "elabore"] }).notNull().default("facile"),
    mealSlots: textArray("meal_slots"),
    equipment: textArray("equipment"),
    mainCategory: text("main_category").notNull(),
    tags: textArray("tags"),
    emoji: text("emoji").notNull().default("🍽️"),
    isPublished: boolean("is_published").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index("recipes_household_idx").on(t.householdId)],
);

export const recipeIngredients = pgTable(
  "recipe_ingredients",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    recipeId: text("recipe_id")
      .notNull()
      .references(() => recipes.id, { onDelete: "cascade" }),
    ingredientId: text("ingredient_id")
      .notNull()
      .references(() => ingredients.id),
    /** null = « selon votre goût ». */
    quantity: real("quantity"),
    unit: text("unit").notNull(),
    optional: boolean("optional").notNull().default(false),
    note: text("note"),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("recipe_ingredients_recipe_idx").on(t.recipeId)],
);

export const recipeSteps = pgTable(
  "recipe_steps",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    recipeId: text("recipe_id")
      .notNull()
      .references(() => recipes.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    text: text("text").notNull(),
  },
  (t) => [index("recipe_steps_recipe_idx").on(t.recipeId)],
);

export const favoriteRecipes = pgTable(
  "favorite_recipes",
  {
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    recipeId: text("recipe_id")
      .notNull()
      .references(() => recipes.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.householdId, t.recipeId] })],
);

/* ------------------------------------------------------------------ */
/* Placard                                                             */
/* ------------------------------------------------------------------ */

export const pantryItems = pgTable(
  "pantry_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    ingredientId: text("ingredient_id")
      .notNull()
      .references(() => ingredients.id),
    quantity: real("quantity").notNull(),
    unit: text("unit").notNull(),
    expiresOn: date("expires_on", { mode: "string" }),
    location: text("location", { enum: ["placard", "frigo", "congelateur"] }).notNull().default("placard"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("pantry_items_household_idx").on(t.householdId)],
);

/* ------------------------------------------------------------------ */
/* Plannings                                                           */
/* ------------------------------------------------------------------ */

export const mealPlans = pgTable(
  "meal_plans",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    startDate: date("start_date", { mode: "string" }).notNull(),
    days: integer("days").notNull(),
    slots: textArray("slots"),
    servings: integer("servings").notNull(),
    budgetCents: integer("budget_cents").notNull(),
    estimatedCostCents: integer("estimated_cost_cents").notNull().default(0),
    status: text("status", { enum: ["active", "archived"] }).notNull().default("active"),
    seed: integer("seed").notNull().default(1),
    warnings: jsonb("warnings").$type<string[]>().notNull().default([]),
    createdByUserId: uuid("created_by_user_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("meal_plans_household_idx").on(t.householdId, t.createdAt)],
);

export const plannedMeals = pgTable(
  "planned_meals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    planId: uuid("plan_id")
      .notNull()
      .references(() => mealPlans.id, { onDelete: "cascade" }),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    date: date("date", { mode: "string" }).notNull(),
    slot: text("slot", { enum: ["dejeuner", "diner"] }).notNull(),
    recipeId: text("recipe_id")
      .notNull()
      .references(() => recipes.id),
    servings: integer("servings").notNull(),
    locked: boolean("locked").notNull().default(false),
    cookedAt: timestamp("cooked_at", { withTimezone: true }),
    substitutions: jsonb("substitutions").$type<MealSubstitution[]>().notNull().default([]),
    removedOptional: textArray("removed_optional"),
    createdAt: createdAt(),
  },
  (t) => [unique("planned_meals_slot_unique").on(t.planId, t.date, t.slot), index("planned_meals_household_idx").on(t.householdId)],
);

/* ------------------------------------------------------------------ */
/* Courses                                                             */
/* ------------------------------------------------------------------ */

export const shoppingLists = pgTable(
  "shopping_lists",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    planId: uuid("plan_id").references(() => mealPlans.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    status: text("status", { enum: ["open", "done"] }).notNull().default("open"),
    estimatedCostCents: integer("estimated_cost_cents").notNull().default(0),
    actualSpentCents: integer("actual_spent_cents"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("shopping_lists_household_idx").on(t.householdId, t.createdAt)],
);

export const shoppingListItems = pgTable(
  "shopping_list_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listId: uuid("list_id")
      .notNull()
      .references(() => shoppingLists.id, { onDelete: "cascade" }),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    ingredientId: text("ingredient_id").references(() => ingredients.id),
    label: text("label").notNull(),
    aisle: text("aisle").notNull(),
    quantity: real("quantity").notNull().default(0),
    unit: text("unit").notNull(),
    neededQuantity: real("needed_quantity").notNull().default(0),
    fromPantryQuantity: real("from_pantry_quantity").notNull().default(0),
    packs: integer("packs"),
    estimatedCostCents: integer("estimated_cost_cents"),
    kind: text("kind", { enum: ["achat", "a_verifier"] }).notNull().default("achat"),
    note: text("note"),
    isManual: boolean("is_manual").notNull().default(false),
    userModified: boolean("user_modified").notNull().default(false),
    /** Ligne calculée retirée par l'utilisateur (« j'en ai déjà ») : masquée et conservée lors des recalculs. */
    dismissed: boolean("dismissed").notNull().default(false),
    checked: boolean("checked").notNull().default(false),
    checkedByUserId: uuid("checked_by_user_id").references(() => users.id, { onDelete: "set null" }),
    checkedAt: timestamp("checked_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("shopping_list_items_list_idx").on(t.listId)],
);

/* ------------------------------------------------------------------ */
/* Abonnements                                                         */
/* ------------------------------------------------------------------ */

export const billingPlans = pgTable("billing_plans", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  priceCents: integer("price_cents").notNull(),
  currency: text("currency").notNull().default("eur"),
  interval: text("interval", { enum: ["month", "year"] }).notNull().default("month"),
  stripeProductId: text("stripe_product_id"),
  /** Prix Stripe correspondant au tarif courant (les prix Stripe sont immuables). */
  stripePriceId: text("stripe_price_id"),
  active: boolean("active").notNull().default(true),
  updatedAt: updatedAt(),
});

export const subscriptions = pgTable("subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  householdId: uuid("household_id")
    .notNull()
    .unique()
    .references(() => households.id, { onDelete: "cascade" }),
  stripeSubscriptionId: text("stripe_subscription_id").unique(),
  stripeCustomerId: text("stripe_customer_id"),
  status: text("status").notNull(),
  stripePriceId: text("stripe_price_id"),
  currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  /** stripe = abonnement payé ; manual = accès offert par un administrateur. */
  source: text("source", { enum: ["stripe", "manual"] }).notNull().default("stripe"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const invoices = pgTable(
  "invoices",
  {
    id: text("id").primaryKey(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    number: text("number"),
    amountPaidCents: integer("amount_paid_cents").notNull(),
    currency: text("currency").notNull(),
    status: text("status").notNull(),
    hostedInvoiceUrl: text("hosted_invoice_url"),
    invoicePdf: text("invoice_pdf"),
    periodStart: timestamp("period_start", { withTimezone: true }),
    periodEnd: timestamp("period_end", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("invoices_household_idx").on(t.householdId)],
);

export const stripeEvents = pgTable("stripe_events", {
  id: text("id").primaryKey(),
  type: text("type").notNull(),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Paramètres modifiables depuis l'administration (limites de l'offre gratuite…). */
export const appSettings = pgTable("app_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: updatedAt(),
});

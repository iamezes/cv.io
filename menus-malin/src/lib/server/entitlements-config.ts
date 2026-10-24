/** Identifiant de l'offre payante dans la table billing_plans. */
export const PREMIUM_PLAN_ID = "premium";

/** Paramètres modifiables depuis l'administration (table app_settings). */
export const DEFAULT_SETTINGS = {
  free_plans_per_month: 4,
  free_max_members: 2,
  free_history_plans: 3,
  premium_max_members: 8,
} as const;

export type SettingKey = keyof typeof DEFAULT_SETTINGS;

export const PREMIUM_FEATURES = [
  "Plannings illimités (offre gratuite : 4 par mois)",
  "Jusqu'à 8 membres dans le foyer, avec rôles (offre gratuite : 2)",
  "Historique complet des plannings et des courses",
  "Recettes personnelles du foyer",
  "Analyse détaillée du budget et des dépenses réelles",
] as const;

export const FREE_FEATURES = [
  "Planning de 3 à 7 jours selon votre budget et vos placards",
  "Placard et réfrigérateur illimités, alertes de dates limites",
  "Liste de courses partagée, classée par rayon",
  "Exclusions alimentaires et allergies",
  "Prix modifiables et suivi des dépenses",
] as const;

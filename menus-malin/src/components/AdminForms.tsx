"use client";

import { useState } from "react";
import { defaultPriceAction, grantPremiumAction, revokePremiumAction, updatePriceAction, updateSettingsAction } from "@/app/(app)/admin/actions";
import { unitOptions } from "@/lib/domain/units";
import { ActionForm } from "./ActionForm";
import { IngredientPicker, type PickerIngredient } from "./IngredientPicker";
import { SubmitButton } from "./SubmitButton";

const UNIT_LABELS = Object.fromEntries(unitOptions().map((u) => [u.value, u.label]));

export function PremiumPriceForm({ priceCents }: { priceCents: number }) {
  return (
    <ActionForm action={updatePriceAction} className="flex flex-wrap items-end gap-2">
      <div>
        <label htmlFor="priceEuros" className="label">
          Tarif mensuel TTC (€)
        </label>
        <input id="priceEuros" name="priceEuros" type="text" defaultValue={(priceCents / 100).toFixed(2).replace(".", ",")} className="field w-36" inputMode="decimal" pattern="[0-9]+([.,][0-9]+)?" />
      </div>
      <SubmitButton>Mettre à jour</SubmitButton>
    </ActionForm>
  );
}

export function SettingsForm({ settings }: { settings: Record<string, number> }) {
  const fields: [string, string][] = [
    ["free_plans_per_month", "Plannings / mois (gratuit)"],
    ["free_max_members", "Membres max (gratuit)"],
    ["free_history_plans", "Plannings visibles dans l'historique (gratuit)"],
    ["premium_max_members", "Membres max (Premium)"],
  ];
  return (
    <ActionForm action={updateSettingsAction} className="grid gap-3 sm:grid-cols-2">
      {fields.map(([k, l]) => (
        <div key={k}>
          <label htmlFor={k} className="label">
            {l}
          </label>
          <input id={k} name={k} type="number" min={1} defaultValue={settings[k]} className="field" inputMode="numeric" />
        </div>
      ))}
      <div className="sm:col-span-2">
        <SubmitButton>Enregistrer les limites</SubmitButton>
      </div>
    </ActionForm>
  );
}

export function ManualPremium({ householdId, manual }: { householdId: string; manual: boolean }) {
  return manual ? (
    <ActionForm action={revokePremiumAction}>
      <input type="hidden" name="householdId" value={householdId} />
      <SubmitButton className="btn-ghost btn-sm text-danger">Retirer l'accès offert</SubmitButton>
    </ActionForm>
  ) : (
    <ActionForm action={grantPremiumAction} className="flex items-center gap-1">
      <input type="hidden" name="householdId" value={householdId} />
      <label htmlFor={`days-${householdId}`} className="sr-only">
        Durée en jours
      </label>
      <select id={`days-${householdId}`} name="days" className="rounded-full border border-line bg-white px-2 py-1 text-sm" defaultValue="30">
        <option value="30">30 j</option>
        <option value="90">90 j</option>
        <option value="365">1 an</option>
      </select>
      <SubmitButton className="btn-ghost btn-sm">Offrir Premium</SubmitButton>
    </ActionForm>
  );
}

export function DefaultPriceForm({ ingredients }: { ingredients: PickerIngredient[] }) {
  const [sel, setSel] = useState<PickerIngredient | null>(null);
  return (
    <ActionForm action={defaultPriceAction} className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr_1fr_auto] sm:items-end">
      <IngredientPicker ingredients={ingredients} onSelect={setSel} />
      <div>
        <label htmlFor="dp-price" className="label">
          Prix (€)
        </label>
        <input id="dp-price" name="priceEuros" type="text" required className="field" inputMode="decimal" pattern="[0-9]+([.,][0-9]+)?" />
      </div>
      <div>
        <label htmlFor="dp-qty" className="label">
          Pour
        </label>
        <input id="dp-qty" name="quantity" type="text" defaultValue={1} className="field" inputMode="decimal" pattern="[0-9]+([.,][0-9]+)?" />
      </div>
      <div>
        <label htmlFor="dp-unit" className="label">
          Unité
        </label>
        <select id="dp-unit" name="unit" className="field" key={sel?.id}>
          {(sel?.units ?? ["kg"]).map((u) => (
            <option key={u} value={u}>
              {UNIT_LABELS[u]}
            </option>
          ))}
        </select>
      </div>
      <SubmitButton>Enregistrer</SubmitButton>
    </ActionForm>
  );
}

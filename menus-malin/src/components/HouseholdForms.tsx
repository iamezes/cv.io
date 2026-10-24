"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { savePreferencesAction, saveHouseholdAction } from "@/app/(app)/foyer/actions";
import { ALLERGEN_LABELS, ALLERGY_DISCLAIMER, DIET_LABELS } from "@/lib/domain/exclusions";
import { suggestedServings } from "@/lib/domain/portions";
import { ALLERGENS, DIETS, EQUIPMENT, type Equipment } from "@/lib/domain/types";
import { ActionForm } from "./ActionForm";
import { IngredientPicker, type PickerIngredient } from "./IngredientPicker";
import { SubmitButton } from "./SubmitButton";

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  four: "Four",
  plaques: "Plaques de cuisson",
  micro_ondes: "Micro-ondes",
  mixeur: "Mixeur",
  robot: "Robot de cuisine",
  cuiseur_vapeur: "Cuiseur vapeur",
  autocuiseur: "Autocuiseur",
  friteuse_air: "Friteuse à air",
  barbecue: "Barbecue",
};

export interface HouseholdValues {
  name: string;
  adults: number;
  children: number;
  servings: number;
  weeklyBudgetCents: number;
  mealSlots: string[];
  planDays: number;
}

export function HouseholdForm({ values, next, submitLabel = "Enregistrer", disabled = false }: { values?: HouseholdValues; next?: string; submitLabel?: string; disabled?: boolean }) {
  const [adults, setAdults] = useState(values?.adults ?? 2);
  const [children, setChildren] = useState(values?.children ?? 0);
  const [servings, setServings] = useState<number | "">(values?.servings ?? "");
  const suggestion = suggestedServings(adults, children);
  return (
    <ActionForm action={saveHouseholdAction} className="space-y-5">
      <input type="hidden" name="next" value={next ?? ""} />
      <fieldset disabled={disabled} className="space-y-5">
        <div>
          <label htmlFor="name" className="label">
            Nom du foyer
          </label>
          <input id="name" name="name" required defaultValue={values?.name ?? "Notre foyer"} className="field" maxLength={60} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="adults" className="label">
              Adultes
            </label>
            <input id="adults" name="adults" type="number" min={1} max={12} required value={adults} onChange={(e) => setAdults(Number(e.target.value) || 1)} className="field" inputMode="numeric" />
          </div>
          <div>
            <label htmlFor="children" className="label">
              Enfants
            </label>
            <input id="children" name="children" type="number" min={0} max={12} required value={children} onChange={(e) => setChildren(Number(e.target.value) || 0)} className="field" inputMode="numeric" />
          </div>
        </div>
        <div>
          <label htmlFor="servings" className="label">
            Portions par repas
          </label>
          <input
            id="servings"
            name="servings"
            type="number"
            min={1}
            max={20}
            value={servings}
            placeholder={String(suggestion)}
            onChange={(e) => setServings(e.target.value === "" ? "" : Number(e.target.value))}
            className="field"
            inputMode="numeric"
            aria-describedby="servings-hint"
          />
          <p id="servings-hint" className="hint">
            Suggestion : {suggestion} portion{suggestion > 1 ? "s" : ""} (un enfant compte environ ¾ de portion). Laissez vide pour utiliser la suggestion.
          </p>
        </div>
        <div>
          <label htmlFor="weeklyBudgetEuros" className="label">
            Budget courses par semaine (€)
          </label>
          <input
            id="weeklyBudgetEuros"
            name="weeklyBudgetEuros"
            type="number"
            min={5}
            max={2000}
            step="0.5"
            required
            defaultValue={values ? values.weeklyBudgetCents / 100 : 60}
            className="field"
            inputMode="decimal"
            aria-describedby="budget-hint"
          />
          <p id="budget-hint" className="hint">
            Le budget s'applique à ce qu'il reste à acheter : ce que vous avez déjà dans vos placards ne compte pas.
          </p>
        </div>
        <fieldset>
          <legend className="label">Repas à planifier</legend>
          <div className="flex flex-wrap gap-2">
            {[
              ["dejeuner", "Déjeuners"],
              ["diner", "Dîners"],
            ].map(([v, l]) => (
              <label key={v} className="chip cursor-pointer has-[:checked]:border-brand has-[:checked]:bg-brand-soft has-[:checked]:text-brand-strong">
                <input type="checkbox" name="mealSlots" value={v} defaultChecked={(values?.mealSlots ?? ["diner"]).includes(v)} className="h-4 w-4 accent-brand" />
                {l}
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor="planDays" className="label">
            Durée habituelle du planning
          </label>
          <select id="planDays" name="planDays" defaultValue={values?.planDays ?? 7} className="field">
            {[3, 4, 5, 6, 7].map((d) => (
              <option key={d} value={d}>
                {d} jours
              </option>
            ))}
          </select>
        </div>
        <SubmitButton className="btn-primary w-full sm:w-auto" pendingLabel="Enregistrement…">
          {submitLabel}
        </SubmitButton>
      </fieldset>
    </ActionForm>
  );
}

export interface PreferenceValues {
  diets: string[];
  allergens: string[];
  maxPrepMinutes: number | null;
  equipment: string[];
  excludedIngredientIds: string[];
}

export function PreferencesForm({ values, ingredients, next, submitLabel = "Enregistrer", disabled = false }: { values: PreferenceValues; ingredients: PickerIngredient[]; next?: string; submitLabel?: string; disabled?: boolean }) {
  const [excluded, setExcluded] = useState<string[]>(values.excludedIngredientIds);
  const [pickerKey, setPickerKey] = useState(0);
  const byId = new Map(ingredients.map((i) => [i.id, i]));
  return (
    <ActionForm action={savePreferencesAction} className="space-y-6">
      <input type="hidden" name="next" value={next ?? ""} />
      <fieldset disabled={disabled} className="space-y-6">
        <fieldset>
          <legend className="label">Régimes alimentaires</legend>
          <div className="flex flex-wrap gap-2">
            {DIETS.map((d) => (
              <label key={d} className="chip cursor-pointer has-[:checked]:border-brand has-[:checked]:bg-brand-soft has-[:checked]:text-brand-strong">
                <input type="checkbox" name="diets" value={d} defaultChecked={values.diets.includes(d)} className="h-4 w-4 accent-brand" />
                {DIET_LABELS[d]}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="label">Allergies et intolérances</legend>
          <div className="flex flex-wrap gap-2">
            {ALLERGENS.map((a) => (
              <label key={a} className="chip cursor-pointer has-[:checked]:border-danger has-[:checked]:bg-danger-soft has-[:checked]:text-danger">
                <input type="checkbox" name="allergens" value={a} defaultChecked={values.allergens.includes(a)} className="h-4 w-4 accent-danger" />
                {ALLERGEN_LABELS[a]}
              </label>
            ))}
          </div>
          <p className="mt-3 rounded-xl border border-honey/30 bg-honey-soft px-3 py-2 text-sm text-ink" role="note">
            <strong>Important :</strong> {ALLERGY_DISCLAIMER}
          </p>
        </fieldset>

        <div>
          <p className="label" id="excluded-label">
            Aliments refusés
          </p>
          {excluded.length > 0 ? (
            <ul className="mb-3 flex flex-wrap gap-2" aria-labelledby="excluded-label">
              {excluded.map((id) => (
                <li key={id} className="chip">
                  <input type="hidden" name="excluded" value={id} />
                  {byId.get(id)?.name ?? id}
                  <button type="button" className="rounded-full p-0.5 hover:bg-sand" onClick={() => setExcluded((e) => e.filter((x) => x !== id))} aria-label={`Retirer ${byId.get(id)?.name ?? id}`}>
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mb-2 text-sm text-muted">Aucun pour l'instant.</p>
          )}
          <IngredientPicker
            key={pickerKey}
            ingredients={ingredients.filter((i) => !excluded.includes(i.id))}
            name="_picker"
            label="Ajouter un aliment refusé"
            required={false}
            placeholder="Ex. champignons, poivron…"
            onSelect={(ing) => {
              if (ing) {
                setExcluded((e) => [...new Set([...e, ing.id])]);
                setPickerKey((k) => k + 1);
              }
            }}
          />
        </div>

        <div>
          <label htmlFor="maxPrepMinutes" className="label">
            Temps maximum en cuisine (préparation + cuisson)
          </label>
          <select id="maxPrepMinutes" name="maxPrepMinutes" defaultValue={values.maxPrepMinutes ?? ""} className="field">
            <option value="">Pas de limite</option>
            {[20, 30, 45, 60, 90].map((m) => (
              <option key={m} value={m}>
                {m} minutes
              </option>
            ))}
          </select>
        </div>

        <fieldset>
          <legend className="label">Équipement disponible</legend>
          <p className="hint mb-2 mt-0">Ne cochez rien pour ne pas filtrer. Si vous cochez, seules les recettes réalisables avec cet équipement seront proposées.</p>
          <div className="flex flex-wrap gap-2">
            {EQUIPMENT.map((e) => (
              <label key={e} className="chip cursor-pointer has-[:checked]:border-herb has-[:checked]:bg-herb-soft has-[:checked]:text-herb">
                <input type="checkbox" name="equipment" value={e} defaultChecked={values.equipment.includes(e)} className="h-4 w-4 accent-herb" />
                {EQUIPMENT_LABELS[e]}
              </label>
            ))}
          </div>
        </fieldset>

        <SubmitButton className="btn-primary w-full sm:w-auto" pendingLabel="Enregistrement…">
          {submitLabel}
        </SubmitButton>
      </fieldset>
    </ActionForm>
  );
}

"use client";

import { Heart, Plus, Trash2 } from "lucide-react";
import { useActionState, useState } from "react";
import { createRecipeAction, deleteRecipeAction, toggleFavoriteAction } from "@/app/(app)/recettes/actions";
import { unitOptions } from "@/lib/domain/units";
import { ActionForm, FormMessage } from "./ActionForm";
import { EQUIPMENT_LABELS } from "./HouseholdForms";
import { IngredientPicker, type PickerIngredient } from "./IngredientPicker";
import { SubmitButton } from "./SubmitButton";

const UNIT_LABELS = Object.fromEntries(unitOptions().map((u) => [u.value, u.label]));

export function FavoriteButton({ recipeId, favorite }: { recipeId: string; favorite: boolean }) {
  return (
    <ActionForm action={toggleFavoriteAction} showSuccess={false}>
      <input type="hidden" name="recipeId" value={recipeId} />
      <SubmitButton className={favorite ? "btn-secondary text-honey" : "btn-secondary"} pendingLabel="…">
        <Heart className={`h-4 w-4 ${favorite ? "fill-current" : ""}`} aria-hidden="true" />
        {favorite ? "Favori" : "Ajouter aux favoris"}
      </SubmitButton>
    </ActionForm>
  );
}

export function DeleteRecipeButton({ recipeId }: { recipeId: string }) {
  return (
    <ActionForm action={deleteRecipeAction}>
      <input type="hidden" name="recipeId" value={recipeId} />
      <SubmitButton className="btn-danger" pendingLabel="Suppression…">
        <Trash2 className="h-4 w-4" aria-hidden="true" /> Supprimer
      </SubmitButton>
    </ActionForm>
  );
}

interface Row {
  key: number;
  ingredient: PickerIngredient | null;
  quantity: string;
  unit: string;
  optional: boolean;
}

export function CustomRecipeForm({ ingredients }: { ingredients: PickerIngredient[] }) {
  const [state, action] = useActionState(createRecipeAction, null);
  const [rows, setRows] = useState<Row[]>([{ key: 0, ingredient: null, quantity: "", unit: "g", optional: false }]);
  const [steps, setSteps] = useState<string[]>([""]);
  const [meta, setMeta] = useState({ title: "", description: "", servings: "4", prepMinutes: "15", cookMinutes: "20" });
  const [slots, setSlots] = useState<string[]>(["dejeuner", "diner"]);
  const [equipment, setEquipment] = useState<string[]>(["plaques"]);

  const payload = JSON.stringify({
    ...meta,
    mealSlots: slots,
    equipment,
    ingredients: rows
      .filter((r) => r.ingredient)
      .map((r) => ({ ingredientId: r.ingredient!.id, quantity: r.quantity === "" ? null : Number(r.quantity.replace(",", ".")), unit: r.unit, optional: r.optional })),
    steps: steps.filter((s) => s.trim()),
  });

  const update = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="payload" value={payload} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="title" className="label">
            Titre
          </label>
          <input id="title" required className="field" value={meta.title} onChange={(e) => setMeta({ ...meta, title: e.target.value })} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="description" className="label">
            Description <span className="font-normal text-muted">(facultatif)</span>
          </label>
          <input id="description" className="field" value={meta.description} onChange={(e) => setMeta({ ...meta, description: e.target.value })} />
        </div>
        {(
          [
            ["servings", "Portions"],
            ["prepMinutes", "Préparation (min)"],
            ["cookMinutes", "Cuisson (min)"],
          ] as const
        ).map(([k, l]) => (
          <div key={k}>
            <label htmlFor={k} className="label">
              {l}
            </label>
            <input id={k} type="number" min={0} className="field" value={meta[k]} onChange={(e) => setMeta({ ...meta, [k]: e.target.value })} inputMode="numeric" />
          </div>
        ))}
      </div>

      <fieldset>
        <legend className="label">Moments de repas</legend>
        <div className="flex gap-2">
          {[
            ["dejeuner", "Déjeuner"],
            ["diner", "Dîner"],
          ].map(([v, l]) => (
            <label key={v} className="chip cursor-pointer">
              <input type="checkbox" checked={slots.includes(v)} onChange={(e) => setSlots((s) => (e.target.checked ? [...s, v] : s.filter((x) => x !== v)))} className="h-4 w-4 accent-brand" />
              {l}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">Équipement nécessaire</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(EQUIPMENT_LABELS).map(([v, l]) => (
            <label key={v} className="chip cursor-pointer">
              <input type="checkbox" checked={equipment.includes(v)} onChange={(e) => setEquipment((s) => (e.target.checked ? [...s, v] : s.filter((x) => x !== v)))} className="h-4 w-4 accent-brand" />
              {l}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="label">Ingrédients</legend>
        {rows.map((r, idx) => (
          <div key={r.key} className="grid gap-2 rounded-2xl bg-sand p-3 sm:grid-cols-[2fr_1fr_1fr_auto_auto] sm:items-end">
            <IngredientPicker ingredients={ingredients} name={`_ing-${r.key}`} label={`Ingrédient ${idx + 1}`} required={false} onSelect={(i) => update(r.key, { ingredient: i, unit: i ? (i.units.includes(i.baseUnit) ? i.baseUnit : i.units[0]) : r.unit })} />
            <div>
              <label className="label" htmlFor={`q-${r.key}`}>
                Quantité
              </label>
              <input id={`q-${r.key}`} className="field" inputMode="decimal" placeholder="selon goût" value={r.quantity} onChange={(e) => update(r.key, { quantity: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor={`u-${r.key}`}>
                Unité
              </label>
              <select id={`u-${r.key}`} className="field" value={r.unit} onChange={(e) => update(r.key, { unit: e.target.value })}>
                {(r.ingredient?.units ?? ["g"]).map((u) => (
                  <option key={u} value={u}>
                    {UNIT_LABELS[u]}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 pb-3 text-sm">
              <input type="checkbox" checked={r.optional} onChange={(e) => update(r.key, { optional: e.target.checked })} className="h-4 w-4 accent-brand" /> Facultatif
            </label>
            <button type="button" className="btn-ghost btn-sm mb-1 text-danger" onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))} aria-label={`Retirer l'ingrédient ${idx + 1}`} disabled={rows.length === 1}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ))}
        <button type="button" className="btn-secondary btn-sm" onClick={() => setRows((rs) => [...rs, { key: Date.now(), ingredient: null, quantity: "", unit: "g", optional: false }])}>
          <Plus className="h-4 w-4" aria-hidden="true" /> Ajouter un ingrédient
        </button>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="label">Étapes</legend>
        {steps.map((s, i) => (
          <div key={i}>
            <label htmlFor={`step-${i}`} className="sr-only">
              Étape {i + 1}
            </label>
            <textarea id={`step-${i}`} className="field" rows={2} placeholder={`Étape ${i + 1}`} value={s} onChange={(e) => setSteps((st) => st.map((x, j) => (j === i ? e.target.value : x)))} />
          </div>
        ))}
        <button type="button" className="btn-secondary btn-sm" onClick={() => setSteps((st) => [...st, ""])}>
          <Plus className="h-4 w-4" aria-hidden="true" /> Ajouter une étape
        </button>
      </fieldset>

      <SubmitButton pendingLabel="Enregistrement…">Enregistrer la recette</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

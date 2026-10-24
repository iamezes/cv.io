"use client";

import { Pencil, Trash2, Minus } from "lucide-react";
import { useState } from "react";
import { addPantryAction, deletePantryAction, updatePantryAction, usePantryAction } from "@/app/(app)/placard/actions";
import { unitOptions } from "@/lib/domain/units";
import { ActionForm } from "./ActionForm";
import { IngredientPicker, type PickerIngredient } from "./IngredientPicker";
import { SubmitButton } from "./SubmitButton";

const UNIT_LABELS = Object.fromEntries(unitOptions().map((u) => [u.value, u.label]));
const LOCATIONS = [
  ["placard", "Placard"],
  ["frigo", "Réfrigérateur"],
  ["congelateur", "Congélateur"],
] as const;

function defaultUnit(i: PickerIngredient): string {
  if (i.aisle === "fruits_legumes" && i.units.includes("pc")) return "pc";
  if (i.baseUnit === "g" && i.units.includes("g")) return "g";
  return i.baseUnit;
}

function defaultLocation(i: PickerIngredient): string {
  if (i.aisle === "surgeles") return "congelateur";
  if (["cremerie", "boucherie", "poissonnerie"].includes(i.aisle)) return "frigo";
  return "placard";
}

function addDaysIso(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function unitLabel(u: string, ing: PickerIngredient | null) {
  if (u === "pc" && ing?.pieceName) return `${ing.pieceName}(s)`;
  return UNIT_LABELS[u] ?? u;
}

export function PantryAddForm({ ingredients }: { ingredients: PickerIngredient[] }) {
  const [selected, setSelected] = useState<PickerIngredient | null>(null);
  const [unit, setUnit] = useState("g");
  const [location, setLocation] = useState("placard");
  const [expiresOn, setExpiresOn] = useState("");
  const [key, setKey] = useState(0);
  const suggested = selected?.shelfLifeDays && selected.shelfLifeDays <= 60 ? addDaysIso(selected.shelfLifeDays) : null;

  return (
    <ActionForm
      action={addPantryAction}
      resetOnSuccess
      onSuccess={() => {
        setSelected(null);
        setExpiresOn("");
        setKey((k) => k + 1);
      }}
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1.3fr_auto] lg:items-end"
    >
      <div className="sm:col-span-2 lg:col-span-1">
        <IngredientPicker
          key={key}
          ingredients={ingredients}
          onSelect={(i) => {
            setSelected(i);
            if (i) {
              setUnit(defaultUnit(i));
              setLocation(defaultLocation(i));
            }
          }}
        />
      </div>
      <div>
        <label htmlFor="pantry-qty" className="label">
          Quantité
        </label>
        <input id="pantry-qty" name="quantity" type="number" min="0.01" step="any" required className="field" inputMode="decimal" defaultValue={1} />
      </div>
      <div>
        <label htmlFor="pantry-unit" className="label">
          Unité
        </label>
        <select id="pantry-unit" name="unit" className="field" value={unit} onChange={(e) => setUnit(e.target.value)}>
          {(selected?.units ?? ["g", "kg", "ml", "l", "pc"]).map((u) => (
            <option key={u} value={u}>
              {unitLabel(u, selected)}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="pantry-loc" className="label">
          Où ?
        </label>
        <select id="pantry-loc" name="location" className="field" value={location} onChange={(e) => setLocation(e.target.value)}>
          {LOCATIONS.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="pantry-exp" className="label">
          Date limite <span className="font-normal text-muted">(facultatif)</span>
        </label>
        <input id="pantry-exp" name="expiresOn" type="date" className="field" value={expiresOn} onChange={(e) => setExpiresOn(e.target.value)} />
        {suggested && !expiresOn ? (
          <button type="button" className="mt-1 text-sm font-semibold text-brand underline" onClick={() => setExpiresOn(suggested)}>
            Suggérer ({new Date(suggested).toLocaleDateString("fr-FR")})
          </button>
        ) : null}
      </div>
      <SubmitButton className="btn-primary" pendingLabel="Ajout…">
        Ajouter
      </SubmitButton>
    </ActionForm>
  );
}

export interface PantryRowView {
  id: string;
  ingredientId: string;
  name: string;
  quantityLabel: string;
  quantity: number;
  unit: string;
  expiresOn: string | null;
  location: string;
  daysLeft: number | null;
}

export function PantryRow({ row, ingredient, canEdit }: { row: PantryRowView; ingredient: PickerIngredient | undefined; canEdit: boolean }) {
  const [mode, setMode] = useState<"view" | "edit" | "use">("view");
  const expiry =
    row.daysLeft === null ? null : row.daysLeft < 0 ? (
      <span className="badge bg-danger-soft text-danger">Date dépassée</span>
    ) : row.daysLeft === 0 ? (
      <span className="badge bg-danger-soft text-danger">Aujourd'hui</span>
    ) : row.daysLeft <= 3 ? (
      <span className="badge bg-honey-soft text-honey">{row.daysLeft === 1 ? "Demain" : `Dans ${row.daysLeft} j`}</span>
    ) : (
      <span className="text-xs text-muted">jusqu'au {new Date(row.expiresOn!).toLocaleDateString("fr-FR")}</span>
    );

  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-semibold">{row.name}</span>
        <span className="tabular-nums text-ink-soft">{row.quantityLabel}</span>
        {expiry}
        {canEdit ? (
          <span className="ml-auto flex gap-1">
            <button type="button" className="btn-ghost btn-sm" onClick={() => setMode(mode === "use" ? "view" : "use")} aria-expanded={mode === "use"}>
              <Minus className="h-4 w-4" aria-hidden="true" /> <span className="hidden sm:inline">J'en ai utilisé</span>
              <span className="sr-only sm:hidden">J'en ai utilisé ({row.name})</span>
            </button>
            <button type="button" className="btn-ghost btn-sm" onClick={() => setMode(mode === "edit" ? "view" : "edit")} aria-expanded={mode === "edit"} aria-label={`Modifier ${row.name}`}>
              <Pencil className="h-4 w-4" aria-hidden="true" />
            </button>
            <ActionForm action={deletePantryAction} showSuccess={false}>
              <input type="hidden" name="id" value={row.id} />
              <SubmitButton className="btn-ghost btn-sm text-danger" ariaLabel={`Retirer ${row.name} du placard`} pendingLabel="…">
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </SubmitButton>
            </ActionForm>
          </span>
        ) : null}
      </div>
      {mode === "use" ? (
        <ActionForm action={usePantryAction} className="mt-2 flex flex-wrap items-end gap-2" onSuccess={() => setMode("view")}>
          <input type="hidden" name="id" value={row.id} />
          <div>
            <label className="label" htmlFor={`use-${row.id}`}>
              Quantité utilisée ({unitLabel(row.unit, ingredient ?? null)})
            </label>
            <input id={`use-${row.id}`} name="quantity" type="number" min="0.01" step="any" max={row.quantity} defaultValue={row.quantity} className="field w-32" inputMode="decimal" />
          </div>
          <SubmitButton className="btn-secondary btn-sm">Valider</SubmitButton>
        </ActionForm>
      ) : null}
      {mode === "edit" ? (
        <ActionForm action={updatePantryAction} className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_1fr_1fr_auto] sm:items-end" onSuccess={() => setMode("view")}>
          <input type="hidden" name="id" value={row.id} />
          <input type="hidden" name="ingredientId" value={row.ingredientId} />
          <div>
            <label className="label" htmlFor={`q-${row.id}`}>
              Quantité
            </label>
            <input id={`q-${row.id}`} name="quantity" type="number" min="0.01" step="any" defaultValue={row.quantity} className="field" inputMode="decimal" />
          </div>
          <div>
            <label className="label" htmlFor={`u-${row.id}`}>
              Unité
            </label>
            <select id={`u-${row.id}`} name="unit" defaultValue={row.unit} className="field">
              {(ingredient?.units ?? [row.unit]).map((u) => (
                <option key={u} value={u}>
                  {unitLabel(u, ingredient ?? null)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor={`l-${row.id}`}>
              Où ?
            </label>
            <select id={`l-${row.id}`} name="location" defaultValue={row.location} className="field">
              {LOCATIONS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor={`e-${row.id}`}>
              Date limite
            </label>
            <input id={`e-${row.id}`} name="expiresOn" type="date" defaultValue={row.expiresOn ?? ""} className="field" />
          </div>
          <SubmitButton className="btn-secondary">Enregistrer</SubmitButton>
        </ActionForm>
      ) : null}
    </li>
  );
}

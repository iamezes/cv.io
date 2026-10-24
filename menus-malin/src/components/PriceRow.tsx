"use client";

import { useState } from "react";
import { resetPriceAction, setPriceAction } from "@/app/(app)/prix/actions";
import { unitOptions } from "@/lib/domain/units";
import { ActionForm } from "./ActionForm";
import { SubmitButton } from "./SubmitButton";

const UNIT_LABELS = Object.fromEntries(unitOptions().map((u) => [u.value, u.label]));

export function PriceRow({
  ingredientId,
  name,
  priceLabel,
  source,
  units,
  defaultQuantity,
  defaultUnit,
  inList,
}: {
  ingredientId: string;
  name: string;
  priceLabel: string;
  source: "estimation" | "foyer" | null;
  units: string[];
  defaultQuantity: number;
  defaultUnit: string;
  inList: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{name}</span>
        {inList ? <span className="badge bg-brand-soft text-brand-strong">Sur ma liste</span> : null}
        <span className="ml-auto text-sm tabular-nums text-ink-soft">{priceLabel}</span>
        <span className={`badge ${source === "foyer" ? "bg-herb-soft text-herb" : "bg-sand text-muted"}`}>{source === "foyer" ? "Votre prix" : source ? "Estimation" : "Sans prix"}</span>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          Modifier<span className="sr-only"> le prix de {name}</span>
        </button>
      </div>
      {open ? (
        <div className="mt-2 flex flex-wrap items-end gap-2 rounded-xl bg-sand p-3">
          <ActionForm action={setPriceAction} className="flex flex-wrap items-end gap-2" onSuccess={() => setOpen(false)}>
            <input type="hidden" name="ingredientId" value={ingredientId} />
            <div>
              <label className="label" htmlFor={`p-${ingredientId}`}>
                Prix payé (€)
              </label>
              <input id={`p-${ingredientId}`} name="priceEuros" type="text" required className="field w-28" inputMode="decimal" pattern="[0-9]+([.,][0-9]+)?" />
            </div>
            <div>
              <label className="label" htmlFor={`q-${ingredientId}`}>
                pour
              </label>
              <input id={`q-${ingredientId}`} name="quantity" type="text" defaultValue={defaultQuantity} className="field w-24" inputMode="decimal" pattern="[0-9]+([.,][0-9]+)?" />
            </div>
            <div>
              <label className="label" htmlFor={`u-${ingredientId}`}>
                Unité
              </label>
              <select id={`u-${ingredientId}`} name="unit" defaultValue={defaultUnit} className="field">
                {units.map((u) => (
                  <option key={u} value={u}>
                    {UNIT_LABELS[u]}
                  </option>
                ))}
              </select>
            </div>
            <SubmitButton className="btn-primary btn-sm">Enregistrer</SubmitButton>
          </ActionForm>
          {source === "foyer" ? (
            <ActionForm action={resetPriceAction} showSuccess={false}>
              <input type="hidden" name="ingredientId" value={ingredientId} />
              <SubmitButton className="btn-ghost btn-sm">Revenir à l'estimation</SubmitButton>
            </ActionForm>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

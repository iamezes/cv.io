"use client";

import { useActionState } from "react";
import { generatePlanAction, substitutionAction } from "@/app/(app)/planning/actions";
import { FormMessage } from "./ActionForm";
import { SubmitButton } from "./SubmitButton";

export function GeneratePlanForm({
  defaults,
  hasActivePlan,
  remaining,
}: {
  defaults: { startDate: string; days: number; slots: string[]; budgetEuros: number };
  hasActivePlan: boolean;
  remaining: number | null;
}) {
  const [state, action] = useActionState(generatePlanAction, null);
  const blocked = remaining !== null && remaining <= 0;
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="startDate" className="label">
            À partir du
          </label>
          <input id="startDate" name="startDate" type="date" required defaultValue={defaults.startDate} className="field" />
        </div>
        <div>
          <label htmlFor="days" className="label">
            Durée
          </label>
          <select id="days" name="days" defaultValue={defaults.days} className="field">
            {[3, 4, 5, 6, 7].map((d) => (
              <option key={d} value={d}>
                {d} jours
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="budgetEuros" className="label">
            Budget du panier (€)
          </label>
          <input id="budgetEuros" name="budgetEuros" type="text" defaultValue={defaults.budgetEuros} className="field" inputMode="decimal" pattern="[0-9]+([.,][0-9]+)?" />
        </div>
      </div>
      <fieldset>
        <legend className="label">Repas</legend>
        <div className="flex flex-wrap gap-2">
          {[
            ["dejeuner", "Déjeuners"],
            ["diner", "Dîners"],
          ].map(([v, l]) => (
            <label key={v} className="chip cursor-pointer has-[:checked]:border-brand has-[:checked]:bg-brand-soft has-[:checked]:text-brand-strong">
              <input type="checkbox" name="slots" value={v} defaultChecked={defaults.slots.includes(v)} className="h-4 w-4 accent-brand" />
              {l}
            </label>
          ))}
        </div>
      </fieldset>
      {hasActivePlan ? (
        <label className="flex items-center gap-2 text-sm text-ink-soft">
          <input type="checkbox" name="keepLocked" defaultChecked className="h-4 w-4 accent-brand" />
          Conserver les repas verrouillés du planning actuel
        </label>
      ) : (
        <input type="hidden" name="keepLocked" value="on" />
      )}
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton className="btn-primary" pendingLabel="Calcul du meilleur planning…">
          {hasActivePlan ? "Générer un nouveau planning" : "Générer mon planning"}
        </SubmitButton>
        {remaining !== null ? (
          <span className="text-sm text-muted">
            {blocked ? "Limite mensuelle atteinte (offre gratuite)." : `${remaining} planning${remaining > 1 ? "s" : ""} restant${remaining > 1 ? "s" : ""} ce mois-ci.`}
          </span>
        ) : null}
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function ApplySubstitution({ planId, from, to, label }: { planId: string; from: string; to: string; label: string }) {
  const [state, action] = useActionState(substitutionAction, null);
  return (
    <form action={action}>
      <input type="hidden" name="planId" value={planId} />
      <input type="hidden" name="from" value={from} />
      <input type="hidden" name="to" value={to} />
      <SubmitButton className="btn-secondary btn-sm" pendingLabel="Application…">
        {label}
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

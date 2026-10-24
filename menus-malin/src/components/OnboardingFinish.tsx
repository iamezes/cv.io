"use client";

import { useActionState } from "react";
import { finishOnboardingAction, quickAddBasicsAction } from "@/app/(app)/foyer/actions";
import { FormMessage } from "./ActionForm";
import { SubmitButton } from "./SubmitButton";

export function BasicsForm({ basics }: { basics: { id: string; name: string }[] }) {
  const [state, action] = useActionState(quickAddBasicsAction, null);
  return (
    <form action={action}>
      <fieldset>
        <legend className="label">Cochez ce que vous avez déjà</legend>
        <div className="flex flex-wrap gap-2">
          {basics.map((b) => (
            <label key={b.id} className="chip cursor-pointer has-[:checked]:border-herb has-[:checked]:bg-herb-soft has-[:checked]:text-herb">
              <input type="checkbox" name="basics" value={b.id} className="h-4 w-4 accent-herb" />
              {b.name}
            </label>
          ))}
        </div>
      </fieldset>
      <SubmitButton className="btn-secondary mt-4" pendingLabel="Ajout…">
        Ajouter au placard
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

export function FinishOnboarding() {
  const [state, action] = useActionState(finishOnboardingAction, null);
  return (
    <form action={action}>
      <SubmitButton className="btn-primary w-full text-base" pendingLabel="Préparation du planning…">
        Créer mon premier planning
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

"use client";

import { completeShoppingAction, newListAction, restoreDismissedAction, setSpentAction } from "@/app/(app)/courses/actions";
import { ActionForm } from "./ActionForm";
import { SubmitButton } from "./SubmitButton";

export function CompleteShoppingForm({ listId, estimatedCents }: { listId: string; estimatedCents: number }) {
  return (
    <ActionForm action={completeShoppingAction} className="space-y-3">
      <input type="hidden" name="listId" value={listId} />
      <div>
        <label htmlFor="spent" className="label">
          Montant réellement dépensé (€)
        </label>
        <input id="spent" name="actualSpentEuros" type="text" placeholder={(estimatedCents / 100).toFixed(2).replace(".", ",")} className="field" inputMode="decimal" pattern="[0-9]+([.,][0-9]+)?" aria-describedby="spent-hint" />
        <p id="spent-hint" className="hint">
          Facultatif, modifiable ensuite. Il sert à suivre votre budget réel.
        </p>
      </div>
      <label className="flex items-start gap-2 text-sm text-ink-soft">
        <input type="checkbox" name="addToPantry" defaultChecked className="mt-0.5 h-4 w-4 accent-herb" />
        Ajouter les articles cochés à mon placard (avec une date limite estimée pour les produits frais). Les articles non cochés passent dans une liste complémentaire.
      </label>
      <SubmitButton className="btn-primary w-full" pendingLabel="Enregistrement…">
        J'ai terminé mes courses
      </SubmitButton>
    </ActionForm>
  );
}

export function SpentForm({ listId, actualCents }: { listId: string; actualCents: number | null }) {
  return (
    <ActionForm action={setSpentAction} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="listId" value={listId} />
      <div>
        <label htmlFor="spent-edit" className="label">
          Montant dépensé (€)
        </label>
        <input id="spent-edit" name="actualSpentEuros" type="text" defaultValue={actualCents !== null ? (actualCents / 100).toFixed(2).replace(".", ",") : ""} className="field w-40" inputMode="decimal" pattern="[0-9]+([.,][0-9]+)?" />
      </div>
      <SubmitButton className="btn-secondary">Enregistrer</SubmitButton>
    </ActionForm>
  );
}

export function NewListButton() {
  return (
    <ActionForm action={newListAction} showSuccess={false}>
      <SubmitButton className="btn-secondary" pendingLabel="Création…">
        Nouvelle liste libre
      </SubmitButton>
    </ActionForm>
  );
}

export function RestoreDismissed({ listId }: { listId: string }) {
  return (
    <ActionForm action={restoreDismissedAction} showSuccess={false}>
      <input type="hidden" name="listId" value={listId} />
      <SubmitButton className="text-sm font-semibold text-brand underline" pendingLabel="…">
        Réafficher les articles retirés
      </SubmitButton>
    </ActionForm>
  );
}

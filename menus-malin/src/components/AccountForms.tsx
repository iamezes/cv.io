"use client";

import { changePasswordAction, deleteAccountAction, updateNameAction } from "@/app/(app)/compte/actions";
import { ActionForm } from "./ActionForm";
import { SubmitButton } from "./SubmitButton";

export function NameForm({ name }: { name: string }) {
  return (
    <ActionForm action={updateNameAction} className="flex flex-wrap items-end gap-2">
      <div className="flex-1">
        <label htmlFor="name" className="label">
          Prénom
        </label>
        <input id="name" name="name" defaultValue={name} className="field" autoComplete="given-name" />
      </div>
      <SubmitButton className="btn-secondary">Enregistrer</SubmitButton>
    </ActionForm>
  );
}

export function PasswordForm() {
  return (
    <ActionForm action={changePasswordAction} resetOnSuccess className="space-y-3">
      <div>
        <label htmlFor="current" className="label">
          Mot de passe actuel
        </label>
        <input id="current" name="current" type="password" required autoComplete="current-password" className="field" />
      </div>
      <div>
        <label htmlFor="password" className="label">
          Nouveau mot de passe
        </label>
        <input id="password" name="password" type="password" required minLength={10} autoComplete="new-password" className="field" aria-describedby="pwd-hint" />
        <p id="pwd-hint" className="hint">
          Au moins 10 caractères.
        </p>
      </div>
      <SubmitButton className="btn-secondary">Changer le mot de passe</SubmitButton>
    </ActionForm>
  );
}

export function DeleteAccountForm() {
  return (
    <ActionForm action={deleteAccountAction} className="space-y-3">
      <p className="text-sm text-ink-soft">
        Suppression définitive de votre compte et des foyers dont vous êtes seul membre (placard, plannings, listes). Résiliez d'abord un éventuel abonnement Premium.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="del-password" className="label">
            Mot de passe
          </label>
          <input id="del-password" name="password" type="password" required autoComplete="current-password" className="field" />
        </div>
        <div>
          <label htmlFor="del-confirm" className="label">
            Tapez SUPPRIMER
          </label>
          <input id="del-confirm" name="confirm" required className="field" autoComplete="off" />
        </div>
      </div>
      <SubmitButton className="btn-danger" pendingLabel="Suppression…">
        Supprimer mon compte
      </SubmitButton>
    </ActionForm>
  );
}

"use client";

import { useActionState, useState, useTransition } from "react";
import { FormMessage, SubmitButton } from "@/components/form";
import { ConfirmModal } from "@/components/modal";
import type { FormState } from "@/lib/form";
import { deleteUser, setAccess, setRole } from "./actions";

export function RoleForm({ userId, role }: { userId: string; role: string }) {
  const [state, action] = useActionState(setRole.bind(null, userId), undefined);
  return (
    <form action={action} className="space-y-4">
      <select key={role} name="role" defaultValue={role} aria-label="Rôle" className="field"><option value="member">Membre</option><option value="admin">Administrateur, accès complet au back-office</option></select>
      <FormMessage state={state} /><SubmitButton className="btn-ghost">Modifier le rôle</SubmitButton>
    </form>
  );
}

export function AccessToggle({ userId, product, granted }: { userId: string; product: { id: string; name: string }; granted: boolean }) {
  const [pending, start] = useTransition();
  const [state, setState] = useState<FormState>();
  const run = (value: boolean) => start(async () => setState(await setAccess(userId, product.id, value)));
  return (
    <div>
      {granted ? (
        <ConfirmModal trigger="Révoquer" triggerLabel={`Révoquer ${product.name}`} title={`Révoquer « ${product.name} » ?`} confirmLabel="Révoquer l'accès" onConfirm={() => run(false)}>
          L&apos;utilisateur perd cet accès immédiatement, même s&apos;il vient d&apos;un achat. Aucun remboursement n&apos;est déclenché.
        </ConfirmModal>
      ) : <button type="button" disabled={pending} onClick={() => run(true)} aria-label={`Accorder ${product.name}`} className="btn btn-ghost btn-sm">{pending ? "Un instant…" : "Accorder"}</button>}
      {state?.error && <p role="alert" className="mt-1 text-sm text-danger">{state.error}</p>}
    </div>
  );
}

export function DeleteUserButton({ userId, email }: { userId: string; email: string }) {
  const [pending, start] = useTransition();
  const [state, setState] = useState<FormState>();
  return (
    <div className="space-y-4">
      <ConfirmModal trigger={pending ? "Suppression…" : "Supprimer ce compte"} title={`Supprimer ${email} ?`} confirmLabel="Supprimer définitivement" onConfirm={() => start(async () => setState(await deleteUser(userId)))}>
        Le membre perd ses accès, achats compris. Aucun remboursement n&apos;est déclenché.
      </ConfirmModal>
      <FormMessage state={state} />
    </div>
  );
}

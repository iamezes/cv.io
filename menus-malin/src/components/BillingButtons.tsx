"use client";

import { useActionState } from "react";
import { checkoutAction, portalAction } from "@/app/(app)/abonnement/actions";
import { FormMessage } from "./ActionForm";
import { SubmitButton } from "./SubmitButton";

export function CheckoutButton({ label }: { label: string }) {
  const [state, action] = useActionState(checkoutAction, null);
  return (
    <form action={action}>
      <SubmitButton className="btn-primary w-full" pendingLabel="Redirection vers le paiement sécurisé…">
        {label}
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

export function PortalButton() {
  const [state, action] = useActionState(portalAction, null);
  return (
    <form action={action}>
      <SubmitButton className="btn-secondary w-full" pendingLabel="Ouverture du portail…">
        Gérer mon abonnement et mes moyens de paiement
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

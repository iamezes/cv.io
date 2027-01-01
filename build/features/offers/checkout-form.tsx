"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/form";
import { buyOffer } from "@/features/member/actions";

export function CheckoutForm({ offer, price }: { offer: string; price: string }) {
  const [state, action] = useActionState(buyOffer, undefined);
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="offer" value={offer} />
      <label className="flex gap-3 text-[15px] leading-relaxed text-ink-2">
        <input type="checkbox" name="terms" required className="check mt-0.5" />
        <span>Je demande l&apos;accès immédiat à mon contenu numérique BUILD. Je reconnais que, dès que l&apos;accès est ouvert, je perds mon droit de rétractation de 14 jours. J&apos;ai lu et j&apos;accepte les <a href="/cgv" target="_blank" className="text-accent-soft underline underline-offset-4">conditions générales de vente</a>.</span>
      </label>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary min-h-12 w-full" pending="Ouverture du paiement…">Payer {price}</SubmitButton>
      <p className="text-center text-sm text-ink-3">Tu es redirigé vers Stripe. BUILD ne voit jamais ton numéro de carte.</p>
    </form>
  );
}

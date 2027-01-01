"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Notice } from "@/components/ui";

/** Retour de Stripe : l'accès s'ouvre quand le webhook est reçu, on relit donc la commande quelques fois. */
export function OrderWatcher({ status, contact }: { status?: string; contact: string }) {
  const router = useRouter();
  const [tries, setTries] = useState(0);
  const waiting = status === "pending" && tries < 20;
  useEffect(() => {
    if (!waiting) return;
    const t = setTimeout(() => { router.refresh(); setTries((n) => n + 1); }, 2000);
    return () => clearTimeout(t);
  }, [waiting, tries, router]);
  if (status === "paid") return <Notice tone="success">Paiement confirmé. Ton accès est ouvert.</Notice>;
  if (status === "pending") return <Notice>{waiting ? "Paiement en cours de confirmation…" : `La confirmation prend plus de temps que prévu. Ton accès s'ouvrira dès sa réception. En cas de doute, écris à ${contact}.`}</Notice>;
  return null;
}

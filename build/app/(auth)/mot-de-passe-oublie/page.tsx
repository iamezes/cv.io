import type { Metadata } from "next";
import { ResetRequestForm } from "@/features/auth/forms";

export const metadata: Metadata = { title: "Mot de passe oublié" };

export default function Forgot() {
  return <><h1 className="title-md mb-3">Mot de passe oublié ?</h1><p className="mb-7 text-ink-2">Indique ton email, tu recevras un lien pour en choisir un nouveau.</p><ResetRequestForm /></>;
}

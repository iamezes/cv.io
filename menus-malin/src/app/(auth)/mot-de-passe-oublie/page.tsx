import Link from "next/link";
import { ForgotForm } from "@/components/AuthForms";

export const metadata = { title: "Mot de passe oublié" };

export default function ForgotPage() {
  return (
    <div className="card">
      <h1 className="mb-1 text-2xl font-bold">Mot de passe oublié</h1>
      <p className="mb-6 text-ink-soft">Indiquez votre adresse : nous vous enverrons un lien pour choisir un nouveau mot de passe.</p>
      <ForgotForm />
      <p className="mt-6 text-center text-sm">
        <Link href="/connexion" className="font-semibold text-brand underline">
          Retour à la connexion
        </Link>
      </p>
    </div>
  );
}

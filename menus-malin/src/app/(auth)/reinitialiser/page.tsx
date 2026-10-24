import Link from "next/link";
import { ResetForm } from "@/components/AuthForms";

export const metadata = { title: "Nouveau mot de passe" };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <div className="card">
      <h1 className="mb-1 text-2xl font-bold">Choisissez un nouveau mot de passe</h1>
      {token ? (
        <>
          <p className="mb-6 text-ink-soft">Par sécurité, vos autres appareils seront déconnectés.</p>
          <ResetForm token={token} />
        </>
      ) : (
        <p className="text-ink-soft">
          Lien incomplet.{" "}
          <Link href="/mot-de-passe-oublie" className="font-semibold text-brand underline">
            Faire une nouvelle demande
          </Link>
        </p>
      )}
    </div>
  );
}

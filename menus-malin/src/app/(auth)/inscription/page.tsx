import Link from "next/link";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/AuthForms";
import { getSessionUser } from "@/lib/server/session";

export const metadata = { title: "Créer un compte" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ suite?: string; email?: string }> }) {
  const { suite, email } = await searchParams;
  if (await getSessionUser()) redirect("/tableau-de-bord");
  return (
    <div className="card">
      <h1 className="mb-1 text-2xl font-bold">Créez votre compte</h1>
      <p className="mb-6 text-ink-soft">Gratuit, sans carte bancaire. Votre premier planning est prêt en 3 minutes.</p>
      <RegisterForm suite={suite} email={email} />
      <p className="mt-6 text-center text-sm text-ink-soft">
        Déjà inscrit ?{" "}
        <Link href={suite ? `/connexion?suite=${encodeURIComponent(suite)}` : "/connexion"} className="font-semibold text-brand underline">
          Se connecter
        </Link>
      </p>
    </div>
  );
}

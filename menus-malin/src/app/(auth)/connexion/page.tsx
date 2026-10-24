import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/AuthForms";
import { getSessionUser } from "@/lib/server/session";

export const metadata = { title: "Connexion" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ suite?: string }> }) {
  const { suite } = await searchParams;
  if (await getSessionUser()) redirect(suite?.startsWith("/") && !suite.startsWith("//") ? suite : "/tableau-de-bord");
  return (
    <div className="card">
      <h1 className="mb-1 text-2xl font-bold">Bon retour !</h1>
      <p className="mb-6 text-ink-soft">Connectez-vous pour retrouver vos menus et votre liste de courses.</p>
      <LoginForm suite={suite} />
      <p className="mt-6 text-center text-sm text-ink-soft">
        Pas encore de compte ?{" "}
        <Link href={suite ? `/inscription?suite=${encodeURIComponent(suite)}` : "/inscription"} className="font-semibold text-brand underline">
          Créer un compte
        </Link>
      </p>
    </div>
  );
}

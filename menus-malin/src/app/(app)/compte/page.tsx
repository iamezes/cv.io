import { DeleteAccountForm, NameForm, PasswordForm } from "@/components/AccountForms";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/server/session";

export const metadata = { title: "Mon compte" };

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title="Mon compte" subtitle={user.email} />
      <section className="card">
        <h2 className="mb-3 text-lg font-bold">Profil</h2>
        <NameForm name={user.name} />
      </section>
      <section className="card">
        <h2 className="mb-3 text-lg font-bold">Sécurité</h2>
        <PasswordForm />
      </section>
      <section className="card border-danger/30">
        <h2 className="mb-3 text-lg font-bold text-danger">Supprimer le compte</h2>
        <DeleteAccountForm />
      </section>
    </div>
  );
}

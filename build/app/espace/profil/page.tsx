import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { DeleteAccountForm, PasswordForm, ProfileForm } from "@/features/auth/forms";
import { formatDate } from "@/lib/utils";
import { requireUser } from "@/services/auth";

export const metadata: Metadata = { title: "Profil" };

export default async function Profile() {
  const user = await requireUser("/espace/profil");
  return (
    <div className="max-w-xl">
      <PageHeader title="Profil">{user.email}, membre depuis le {formatDate(user.created_at)}.</PageHeader>
      <div className="space-y-6">
        <section className="card p-7"><h2 className="title-sm mb-5">Informations</h2><ProfileForm name={user.full_name} /></section>
        <section className="card p-7"><h2 className="title-sm mb-5">Mot de passe</h2><PasswordForm /></section>
        <details className="card p-7">
          <summary className="title-sm">Supprimer mon compte</summary>
          <p className="mt-4 mb-6 text-ink-2">Ton profil, ta progression, tes favoris et ton historique sont effacés. Les commandes payées et l&apos;email utilisé pour l&apos;achat sont conservés pour la comptabilité.</p>
          <DeleteAccountForm />
        </details>
      </div>
    </div>
  );
}

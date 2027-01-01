import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { PasswordForm, ProfileForm } from "@/features/auth/forms";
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
      </div>
    </div>
  );
}

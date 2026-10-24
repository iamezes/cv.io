import Link from "next/link";
import { AcceptInvitation } from "@/components/AcceptInvitation";
import { getDb } from "@/db";
import { getInvitation } from "@/lib/server/services/households";
import { getSessionUser } from "@/lib/server/session";

export const metadata = { title: "Invitation" };

export default async function InvitationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [invitation, user] = await Promise.all([getInvitation(getDb(), token), getSessionUser()]);
  if (!invitation) {
    return (
      <div className="card text-center">
        <h1 className="text-xl font-bold">Invitation expirée ou déjà utilisée</h1>
        <p className="mt-2 text-ink-soft">Demandez une nouvelle invitation à la personne qui vous a invité.</p>
        <Link href="/" className="btn-secondary mt-4">
          Découvrir Menus Malin
        </Link>
      </div>
    );
  }
  const suite = `/invitation/${token}`;
  return (
    <div className="card">
      <p className="text-4xl" aria-hidden="true">
        🏡
      </p>
      <h1 className="mt-2 text-2xl font-bold">Rejoindre « {invitation.householdName} »</h1>
      <p className="mt-1 text-ink-soft">
        Vous êtes invité à partager les menus et la liste de courses de ce foyer ({invitation.role === "editor" ? "planning, placard et courses" : "consultation et courses"}).
      </p>
      <div className="mt-6">
        {user ? (
          user.email === invitation.email ? (
            <AcceptInvitation token={token} />
          ) : (
            <p className="rounded-xl bg-honey-soft p-3 text-sm">
              Cette invitation est destinée à <strong>{invitation.email}</strong>, mais vous êtes connecté avec {user.email}. Déconnectez-vous puis reconnectez-vous avec la bonne adresse.
            </p>
          )
        ) : (
          <div className="grid gap-2">
            <Link href={`/inscription?suite=${encodeURIComponent(suite)}&email=${encodeURIComponent(invitation.email)}`} className="btn-primary">
              Créer mon compte
            </Link>
            <Link href={`/connexion?suite=${encodeURIComponent(suite)}`} className="btn-secondary">
              J'ai déjà un compte
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

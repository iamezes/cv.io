import Link from "next/link";
import { WifiOff } from "lucide-react";

export const metadata = { title: "Hors ligne" };
export const dynamic = "force-static";

export default function Offline() {
  return (
    <main id="contenu" className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <WifiOff className="h-12 w-12 text-brand" aria-hidden="true" />
      <h1 className="text-2xl font-bold">Vous êtes hors ligne</h1>
      <p className="text-ink-soft">
        Les pages déjà consultées (dont votre dernière liste de courses) restent disponibles. Reconnectez-vous pour cocher les articles
        et synchroniser votre foyer.
      </p>
      <Link href="/courses" className="btn-primary">
        Ma dernière liste
      </Link>
    </main>
  );
}

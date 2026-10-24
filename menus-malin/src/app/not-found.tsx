import Link from "next/link";

export default function NotFound() {
  return (
    <main id="contenu" className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-5xl" aria-hidden="true">🥄</p>
      <h1 className="text-2xl font-bold">Page introuvable</h1>
      <p className="text-ink-soft">Cette page n'existe pas ou n'est plus disponible.</p>
      <Link href="/tableau-de-bord" className="btn-primary">
        Retour à l'accueil
      </Link>
    </main>
  );
}

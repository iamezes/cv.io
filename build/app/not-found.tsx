import Link from "next/link";
import { Logo } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="wrap grid min-h-dvh place-content-center justify-items-center gap-6 text-center">
      <Logo />
      <h1 className="title-lg">Page introuvable.</h1>
      <p className="text-ink-2">Le lien est peut-être ancien, ou la page a été retirée.</p>
      <Link href="/" className="btn btn-primary">Retour à l&apos;accueil</Link>
    </main>
  );
}

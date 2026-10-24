import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/Logo";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto w-full max-w-5xl px-4 py-5">
        <Link href="/" aria-label="Menus Malin, accueil">
          <Wordmark />
        </Link>
      </header>
      <main id="contenu" className="mx-auto w-full max-w-md flex-1 px-4 pb-16 pt-4">
        {children}
      </main>
    </div>
  );
}

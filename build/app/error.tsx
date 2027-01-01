"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="wrap grid min-h-[70dvh] place-content-center justify-items-center gap-6 text-center">
      <h1 className="title-lg">Cette page n&apos;a pas pu se charger.</h1>
      <p className="text-ink-2">Le problème vient de notre côté. Réessaie dans un instant.</p>
      <button type="button" onClick={reset} className="btn btn-primary">Réessayer</button>
    </main>
  );
}

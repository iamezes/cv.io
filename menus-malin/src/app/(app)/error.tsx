"use client";

import { useEffect } from "react";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="card mx-auto max-w-lg text-center" role="alert">
      <p className="text-4xl" aria-hidden="true">🍳</p>
      <h1 className="mt-2 text-xl font-bold">Cette page n'a pas pu se charger</h1>
      <p className="mt-1 text-ink-soft">Vérifiez votre connexion puis réessayez. Vos données ne sont pas perdues.</p>
      <button type="button" className="btn-primary mt-4" onClick={reset}>
        Réessayer
      </button>
    </div>
  );
}

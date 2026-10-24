"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="fr">
      <body style={{ fontFamily: "system-ui", padding: 32, background: "#fff8f0", color: "#2b2118" }}>
        <h1>Oups, quelque chose s'est mal passé.</h1>
        <p>Rechargez la page ou réessayez dans un instant.</p>
        <button onClick={reset} style={{ padding: "10px 18px", borderRadius: 999, background: "#b94e27", color: "#fff", border: 0 }}>
          Réessayer
        </button>
      </body>
    </html>
  );
}

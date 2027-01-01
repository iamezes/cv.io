export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

export const formatPrice = (cents: number, currency = "eur") =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency,
    minimumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);

export const formatDate = (iso: string, withTime = false) =>
  new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    ...(withTime ? { timeStyle: "short" } : {}),
    timeZone: "Europe/Paris",
  }).format(new Date(iso));

export const formatSize = (bytes: number) =>
  bytes < 1_000_000
    ? `${Math.max(1, Math.round(bytes / 1000))} ko`
    : `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(bytes / 1_000_000)} Mo`;

export const percent = (done: number, total: number) => (total ? Math.floor((done / total) * 100) : 0);

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;

/** N'accepte qu'un chemin interne, pour éviter les redirections ouvertes après connexion. */
export function safeNext(next: unknown, fallback = "/espace") {
  if (typeof next !== "string" || !/^\/(?![/\\])/.test(next)) return fallback;
  try {
    const url = new URL(next, "http://internal");
    return url.origin === "http://internal" ? url.pathname + url.search + url.hash : fallback;
  } catch {
    return fallback;
  }
}

export const slugify = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Transforme une URL YouTube ou Vimeo en URL d'intégration, sinon null. */
export function embedUrl(raw: string) {
  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^(www|m)\./, "");
    let id: string | undefined;
    if (host === "youtu.be") id = url.pathname.slice(1);
    if (host === "youtube.com" || host === "youtube-nocookie.com")
      id = url.searchParams.get("v") ?? url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1];
    if (id && /^[\w-]{6,20}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}`;
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const [, vimeo, hash] = url.pathname.match(/(\d+)(?:\/([0-9a-f]+))?/) ?? [];
      const h = hash ?? url.searchParams.get("h");
      if (vimeo) return `https://player.vimeo.com/video/${vimeo}${h ? `?h=${encodeURIComponent(h)}` : ""}`;
    }
  } catch {}
  return null;
}

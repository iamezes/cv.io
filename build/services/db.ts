import "server-only";

/** Renvoie les données d'une requête Supabase, ou lève : une panne ne doit pas passer pour une liste vide. */
export function must<T>(result: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (result.error) throw new Error(result.error.message);
  return result.data as NonNullable<T>;
}

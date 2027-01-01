import { execFileSync } from "node:child_process";

/** SQL direct sur la base locale, pour ce que l'API ne permet pas (dater un fichier). */
export const runSql = (query: string) =>
  execFileSync("docker", ["exec", "-i", "supabase_db_build", "psql", "-U", "supabase_admin", "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-c", query], { encoding: "utf8" });

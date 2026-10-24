import pg from "pg";

/** Remet à zéro les compteurs de limitation de débit : tous les tests viennent de la même IP. */
export default async function globalSetup() {
  if (!process.env.DATABASE_URL) return;
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  await client.query("DELETE FROM rate_limits");
  await client.end();
}

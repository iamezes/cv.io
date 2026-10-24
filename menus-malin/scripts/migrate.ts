import "dotenv/config";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { closeDb, getDb } from "../src/db";

async function main() {
  await migrate(getDb(), { migrationsFolder: "./drizzle" });
  console.log("Migrations appliquées.");
  await closeDb();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

import "dotenv/config";
import { closeDb, getDb } from "../src/db";
import { seedCatalog } from "../src/db/seed";

seedCatalog(getDb())
  .then(async () => {
    console.log("Catalogue (ingrédients, prix estimés, recettes, offre Premium) chargé.");
    await closeDb();
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });

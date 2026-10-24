import { config } from "dotenv";

config({ path: ".env.test", quiet: true });
process.env.DATABASE_URL ??= "postgres://menus:menus@localhost:5432/menus_malin_test";
process.env.SESSION_SECRET ??= "test-secret-test-secret-test-secret-0123";
process.env.APP_URL ??= "http://localhost:3000";

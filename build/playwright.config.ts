import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  workers: Number(process.env.WORKERS ?? 3),
  reporter: "list",
  use: {
    baseURL: "http://localhost:3000",
    trace: "off",
    locale: "fr-FR",
    // BROWSER=firefox ou webkit (moteur de Safari) pour les autres moteurs.
    browserName: (process.env.BROWSER ?? "chromium") as "chromium" | "firefox" | "webkit",
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  },
  webServer: { command: "npm run start", url: "http://localhost:3000/robots.txt", reuseExistingServer: true },
});

import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  workers: 3,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3000",
    trace: "off",
    locale: "fr-FR",
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  },
  webServer: { command: "npm run start", url: "http://localhost:3000/robots.txt", reuseExistingServer: true },
});

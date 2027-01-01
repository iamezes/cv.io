import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname), "server-only": path.resolve(__dirname, "tests/empty.ts") } },
  test: { include: ["tests/{unit,integration}/**/*.test.ts"], testTimeout: 20000, hookTimeout: 30000 },
});

import { defineConfig } from "@playwright/test";

/** Run through scripts/test-e2e.sh, which provides the database and the server. */
export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 8_000 },
  reporter: "list",
  outputDir: ".test-results",
  use: {
    baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3105",
    viewport: { width: 1440, height: 900 },
    screenshot: "only-on-failure",
  },
});

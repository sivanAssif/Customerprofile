import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
// אם PROD_BASE_URL מוגדר — מריצים מול הסביבה החיה (בלי webServer מקומי).
const PROD = process.env.PROD_BASE_URL;
const baseURL = PROD ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  testIgnore: process.env.CAPTURE ? undefined : "**/screens.spec.ts",
  timeout: 30_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL,
    locale: "he-IL",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: PROD
    ? undefined
    : {
        // דורש ש-Postgres המקומי ירוץ (npm run db:dev) — ה-E2E מניח DB מאוכלס (npm run db:seed)
        command: `npm run dev -- -p ${PORT}`,
        url: `${baseURL}/login`,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});

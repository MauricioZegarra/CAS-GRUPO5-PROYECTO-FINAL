// End-to-end tests on the production build (npm run build:web).
// One worker and no retries: a test passes only if it passes the first time.
// The server is always started here: reusing one could test an old build (DEF-21).
import { defineConfig, devices } from "@playwright/test";

const PORT = 4183;
/**
 * Address of a published version, to check it after a deployment: E2E_URL=https://... npm run e2e
 * Only four tests run there: the hosting takes the whole suite for an attack and starts to ask for a human.
 */
const published = process.env.E2E_URL;
const AFTER_DEPLOYMENT = /E2E-(01|23|46|49) /;

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  retries: 0,
  forbidOnly: true,
  grep: published ? AFTER_DEPLOYMENT : undefined,
  outputDir: "reports/e2e/results",
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "reports/e2e/html" }],
    ["junit", { outputFile: "reports/e2e/junit.xml" }],
    ["json", { outputFile: "reports/e2e/results.json" }],
  ],
  use: {
    ...devices["Pixel 7"],
    baseURL: published ?? `http://localhost:${PORT}`,
    locale: "en-US",
    timezoneId: "America/Lima",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: published ? undefined : { command: "node scripts/serve-dist.mjs", env: { PORT: String(PORT) }, url: `http://localhost:${PORT}`, reuseExistingServer: false },
});

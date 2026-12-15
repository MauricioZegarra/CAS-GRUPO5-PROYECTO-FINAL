// End-to-end tests on the production build (npm run build:web).
// One worker and no retries: a test passes only if it passes the first time.
// The server is always started here: reusing one could test an old build (DEF-21).
import { defineConfig, devices } from "@playwright/test";

const PORT = 4183;

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  retries: 0,
  forbidOnly: true,
  outputDir: "reports/e2e/results",
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "reports/e2e/html" }],
    ["junit", { outputFile: "reports/e2e/junit.xml" }],
    ["json", { outputFile: "reports/e2e/results.json" }],
  ],
  use: {
    ...devices["Pixel 7"],
    baseURL: `http://localhost:${PORT}`,
    locale: "en-US",
    timezoneId: "America/Lima",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: { command: "node scripts/serve-dist.mjs", env: { PORT: String(PORT) }, url: `http://localhost:${PORT}`, reuseExistingServer: false },
});

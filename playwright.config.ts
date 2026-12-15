// E2E test configuration (ISO/IEC/IEEE 29119-2: repeatable execution and archived evidence).
// One worker and no retries: a test passes only if it passes the first time.
import { defineConfig, devices } from "@playwright/test";

const run = process.env.E2E_RUN ?? "latest";
const out = `quality/e2e/${run}`;

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  retries: 0,
  fullyParallel: false,
  outputDir: `${out}/test-results`,
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: `${out}/report` }],
    ["junit", { outputFile: `${out}/results.xml` }],
    ["json", { outputFile: `${out}/results.json` }],
  ],
  use: {
    ...devices["Pixel 7"],
    baseURL: "http://localhost:4173",
    locale: "en-US",
    timezoneId: "America/Lima",
    trace: "on",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "node scripts/serve-dist.mjs",
    url: "http://localhost:4173",
    reuseExistingServer: true,
  },
});

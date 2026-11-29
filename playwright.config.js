import { defineConfig } from "@playwright/test";

const publicURL = process.env.PLAYWRIGHT_BASE_URL;
const ci = !!process.env.CI;

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  timeout: 20000,
  forbidOnly: ci,
  // In CI a failure is retried once only to record a trace; a flaky pass still fails the run.
  retries: ci ? 1 : 0,
  failOnFlakyTests: ci,
  use: {
    baseURL: publicURL || "http://127.0.0.1:4177",
    headless: true,
    locale: "pl-PL",
    trace: ci ? "on-first-retry" : "retain-on-failure",
  },
  webServer: publicURL ? undefined : {
    command: "pnpm preview --host 127.0.0.1 --port 4177 --strictPort",
    url: "http://127.0.0.1:4177",
    reuseExistingServer: false,
  },
});

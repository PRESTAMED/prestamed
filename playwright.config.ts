import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    launchOptions: { executablePath: "/opt/pw-browsers/chromium" },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], launchOptions: { executablePath: "/opt/pw-browsers/chromium" } } },
    { name: "mobile", use: { ...devices["Pixel 7"], launchOptions: { executablePath: "/opt/pw-browsers/chromium" } } },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      APP_ENV: "development",
      APP_BASE_URL: `http://localhost:${PORT}`,
      APP_SIGNING_SECRET: "e2e-only-signing-secret-not-for-production-000000",
      STORAGE_DRIVER: "file",
      DATA_DIR: ".data/e2e",
      BREVO_MODE: "mock",
      EMAIL_SENDING_ENABLED: "false",
      CRON_SECRET: "e2e-cron-secret",
      ANALYTICS_MODE: "aggregate",
      FORM_MIN_FILL_MS: "800",
      RATE_LIMIT_MAX: "50",
      TEAMS_URL_SUIVI_VISITES_MULTISITE: "https://teams.microsoft.com/l/meetup-join/E2E-PRIVATE-LINK",
    },
  },
});

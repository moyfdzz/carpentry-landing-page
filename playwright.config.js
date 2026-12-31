import { defineConfig, devices } from "@playwright/test";

const PORT = 4321;

// Optional: use an already installed Chromium or Chrome instead of the one Playwright
// downloads (for example in restricted environments or on a developer machine).
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
    launchOptions: {
      executablePath,
      // No test may reach the real hCaptcha (the captcha of the contact form, CLB-49): its
      // names resolve to nothing here. A spec that needs the captcha answers for it itself
      // (tests/e2e/captcha-mock.js), before the browser ever looks the name up.
      args: [
        "--host-resolver-rules=MAP hcaptcha.com ~NOTFOUND, MAP *.hcaptcha.com ~NOTFOUND",
      ],
    },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    // Chromium-based phone profile, so only Chromium has to be installed.
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  // Builds the site and serves the production output.
  webServer: {
    command: `npm run build && npx astro preview --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    // Always build and serve fresh output, so a leftover dev or preview server on the port is
    // never tested by mistake (stop it first if the port is busy).
    reuseExistingServer: false,
    timeout: 120_000,
    // A fake Web3Forms key, so the form tries to send; contact-form.spec.js answers every
    // request to Web3Forms itself and no test ever sends a real message. It wins over a key in
    // a local .env.
    env: { PUBLIC_WEB3FORMS_ACCESS_KEY: "e2e-test-key" },
  },
});

import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://127.0.0.1:4175",
    trace: "on-first-retry",
    // What is saved in the browser would answer instead of what a test wants to see.
    serviceWorkers: "block",
  },
  // Astro moves `preview` to the background when it detects an agent; --ignore-lock keeps it in
  // the foreground, where Playwright can manage it, wherever the tests run.
  webServer: {
    command: "pnpm preview --host 127.0.0.1 --port 4175 --ignore-lock",
    url: "http://127.0.0.1:4175",
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
});

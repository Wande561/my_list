import { defineConfig } from '@playwright/test'

const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:5174'
const isCI = Boolean(process.env.CI)

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    viewport: { width: 1280, height: 900 },
    // Use the installed Chrome locally (no browser download); CI installs Chromium.
    ...(isCI ? {} : { channel: 'chrome' as const }),
  },
  webServer: [
    // Locally Playwright can boot the API if it isn't already running. CI starts
    // the jar itself against a Postgres service, so it only needs the web server.
    ...(isCI
      ? []
      : [
          {
            command: 'cd ../backend && ./mvnw -q spring-boot:run',
            url: 'http://localhost:8080/api/health',
            reuseExistingServer: true,
            timeout: 180_000,
          },
        ]),
    {
      command: 'npm run dev -- --port 5174 --strictPort',
      url: baseURL,
      reuseExistingServer: true,
      timeout: 60_000,
    },
  ],
})

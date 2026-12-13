import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 55_000,
  expect: { timeout: 12000 },
  reporter: 'list',
  use: {
    channel: process.env.PLAYWRIGHT_CHROMIUM ? 'chromium' : 'chrome',
    baseURL: 'http://127.0.0.1:5173',
    viewport: { width: 1440, height: 850 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: [
    { command: 'npm run dev -- --strictPort', url: 'http://127.0.0.1:5173', reuseExistingServer: true },
    { command: 'npm run preview -- --strictPort', url: 'http://127.0.0.1:4173', reuseExistingServer: true },
  ],
})

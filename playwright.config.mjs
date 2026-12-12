import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  // The real E2E identities share the persisted active-organization record
  // in Supabase. Serial execution prevents one flow from changing the
  // tenant context while another flow is exercising its own context.
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: process.env.E2E_BASE_URL || process.env.AUTH_REDIRECT_URL || 'http://localhost:3000',
    channel: 'chrome',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off'
  },
  // The E2E command must be self-contained. Reuse an already running local
  // server when available, otherwise start the application before the suite.
  webServer: {
    command: 'npm run start',
    url: process.env.E2E_BASE_URL || process.env.AUTH_REDIRECT_URL || 'http://localhost:3000',
    reuseExistingServer: true,
    timeout: 60_000
  }
});

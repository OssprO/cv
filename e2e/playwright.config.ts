import { defineConfig, devices } from '@playwright/test';

import { BASE_URL } from './support/ports.ts';

// Browser and API tests against the built site. Run `pnpm build` first: the global setup starts
// a seeded database, Strapi and the page, and stops them at the end.
export default defineConfig({
  testDir: './tests',
  globalSetup: './global-setup.ts',
  // The tests only read, so they can share the stack and run in parallel.
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['github'], ['list']] : 'list',
  timeout: 30_000,
  use: {
    baseURL: BASE_URL,
    locale: 'es-MX',
    timezoneId: 'America/Mexico_City',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1400, height: 1000 } },
    },
  ],
});

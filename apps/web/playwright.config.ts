import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  ...(process.env.CI ? { workers: 2 } : {}),
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://127.0.0.1:3001', trace: 'on-first-retry' },
  webServer: {
    command:
      'pnpm exec next build && pnpm exec next start --hostname 127.0.0.1 --port 3001',
    url: 'http://127.0.0.1:3001',
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
    env: {
      API_INTERNAL_URL: 'http://localhost:3000/api',
      WEB_ORIGIN: 'http://127.0.0.1:3001',
      NEXT_PUBLIC_USE_MOCK_API: 'true',
      MSW_ENABLED: 'true',
    },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});

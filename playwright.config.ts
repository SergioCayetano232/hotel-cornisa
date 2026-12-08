import { defineConfig, devices } from '@playwright/test';

const PUERTO = 4173;
const URL = `http://localhost:${PUERTO}`;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: URL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  // Prueba la versión de producción: build y vite preview
  webServer: {
    command: `npm run build && npx vite preview --port ${PUERTO} --strictPort`,
    url: URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});

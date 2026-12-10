import { defineConfig, devices } from '@playwright/test';

const PUERTO = 4173;
const URL = `http://localhost:${PUERTO}`;
const CI = !!process.env.CI;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: CI,
  // Un reintento en CI: si una prueba pasa al reintentar, el informe la marca como flaky
  retries: CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: URL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Los runners de GitHub no tienen GPU: WebGL del visor 3D por software, con SwiftShader
        launchOptions: CI ? { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } : {},
      },
    },
  ],
  // Prueba la versión de producción: build y vite preview
  webServer: {
    command: `npm run build && npx vite preview --port ${PUERTO} --strictPort`,
    url: URL,
    reuseExistingServer: !CI,
    timeout: 120_000,
  },
});

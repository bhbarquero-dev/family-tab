import { defineConfig, devices } from '@playwright/test'

// Pruebas de punta a punta contra los emuladores de Firebase.
// Ejecutar con: npm run test:e2e (compila la app en modo emulador y la sirve)
// En CI también se prueba con WebKit (el motor de Safari).
const isCI = !!process.env.CI
const iPhone = devices['iPhone 13']

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false, // comparten los mismos emuladores
  workers: 1,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:5173/family-tab/',
    trace: 'off',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'iphone-chromium', use: { ...iPhone, browserName: 'chromium' } },
    ...(isCI ? [{ name: 'iphone-webkit', use: { ...iPhone } }] : []),
    { name: 'escritorio', use: { ...devices['Desktop Chrome'] } },
  ],
  // Se prueba el build real (con service worker), compilado en modo emulador.
  webServer: {
    command: 'vite build --outDir dist-e2e && vite preview --outDir dist-e2e --port 5173 --strictPort',
    url: 'http://localhost:5173/family-tab/',
    reuseExistingServer: false,
    timeout: 120_000,
    env: { VITE_USE_EMULATORS: 'true' },
  },
})

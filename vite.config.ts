/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// La app se publica en https://bhbarquero-dev.github.io/family-tab/
const base = '/family-tab/'

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      // La app pregunta antes de cambiar de versión (ver src/pwa/AppUpdate.tsx).
      registerType: 'prompt',
      includeAssets: ['icons/apple-touch-icon.png', 'icons/favicon.svg'],
      manifest: {
        name: 'Family Tab',
        short_name: 'Family Tab',
        description: 'Gastos de la familia: quién pagó y quién debe a quién.',
        lang: 'es-CR',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#ffffff',
        theme_color: '#1b5e9e',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: `${base}index.html`,
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Con Ionic el archivo principal ronda los 2 MB; el límite por defecto (2 MB)
        // lo dejaría fuera de la caché y la app no abriría sin conexión.
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
  define: {
    // Versión (la pone el deploy, ej. 2026.12.07) y fecha del build; se muestran en "Mi perfil".
    __APP_VERSION__: JSON.stringify(process.env.VITE_APP_VERSION ?? ''),
    __APP_BUILT_AT__: JSON.stringify(new Date().toISOString()),
  },
  build: {
    chunkSizeWarningLimit: 2500,
  },
  test: {
    include: ['src/**/*.test.ts'],
    passWithNoTests: true,
  },
})

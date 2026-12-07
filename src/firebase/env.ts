// Modo emulador: la app usa emuladores locales de Firebase en vez del proyecto real.
// Se activa con VITE_USE_EMULATORS=true (npm run dev:emu y las pruebas e2e).
// En el build de producción esta constante es `false` y todo el código de prueba se elimina.
export const USE_EMULATORS = import.meta.env.VITE_USE_EMULATORS === 'true'

// Proyecto "demo-": Firebase garantiza que nunca toca datos reales.
export const EMULATOR_PROJECT_ID = 'demo-family-tab'

import { defineConfig } from 'vitest/config'

// Pruebas de firestore.rules contra el emulador.
// Ejecutar con: npm run test:rules
export default defineConfig({
  test: {
    include: ['tests/rules/**/*.test.ts'],
    testTimeout: 20000,
    fileParallelism: false,
    // Evita que el paquete de pruebas cargue otra copia del SDK de Firebase.
    server: { deps: { inline: ['@firebase/rules-unit-testing'] } },
  },
})

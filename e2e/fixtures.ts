// `test` de Playwright con el tipo de cambio simulado: las pruebas no dependen de
// internet ni del BCCR. Todas las pruebas importan `test` y `expect` de aquí.
import { test as base, type BrowserContext } from '@playwright/test'

/** Tipos de cambio redondos para que las cuentas se lean fácil. */
export const RATES = { usdSell: 450, usdBuy: 440, eurCrc: 500, eurUsd: 1.1 }

/** "2026-12-07" en Costa Rica, como lo calcula la app. */
export const todayCR = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Costa_Rica' }).format(new Date())

export async function mockRates(context: BrowserContext, available = true) {
  await context.route('https://api.hacienda.go.cr/**', (route) =>
    available
      ? route.fulfill({
          contentType: 'application/json',
          headers: { 'access-control-allow-origin': '*' },
          body: JSON.stringify({
            dolar: { venta: { fecha: todayCR(), valor: RATES.usdSell }, compra: { fecha: todayCR(), valor: RATES.usdBuy } },
            euro: { fecha: todayCR(), dolares: RATES.eurUsd, colones: RATES.eurCrc },
          }),
        })
      : route.abort(),
  )
  // El respaldo nunca se usa en las pruebas (si Hacienda "falla", también falla).
  await context.route('https://api.frankfurter.dev/**', (route) => route.abort())
}

export const test = base.extend({
  context: async ({ context }, provide) => {
    await mockRates(context)
    await provide(context)
  },
})

export { expect } from '@playwright/test'

import { expect, type Browser, type BrowserContextOptions, type Page } from '@playwright/test'
import { mockRates } from './fixtures'

/** Toca un enlace o botón por su texto (en iOS los enlaces con forma de botón se anuncian como botón). */
export const tap = (page: Page, name: string | RegExp) =>
  page.getByRole('link', { name }).or(page.getByRole('button', { name })).filter({ visible: true }).first().click()

/** En Safari de iPhone primero aparece la guía de instalación; se salta. */
export async function openLogin(page: Page) {
  await page.goto('./')
  const skip = page.getByRole('button', { name: 'Ahora no, seguir en Safari' })
  const google = page.getByRole('button', { name: 'Entrar con Google' })
  await expect(skip.or(google)).toBeVisible()
  if (await skip.isVisible()) await skip.click()
  await expect(google).toBeVisible()
}

/** Login simulado (solo existe con emuladores). */
export async function signIn(page: Page, email: string) {
  await openLogin(page)
  await page.getByLabel('Correo').fill(email)
  await page.getByRole('button', { name: 'Entrar como usuario de prueba' }).click()
}

/** Abre otra "persona" en su propio navegador, con la sesión iniciada. */
export async function personPage(browser: Browser, options: BrowserContextOptions, email: string) {
  const context = await browser.newContext(options)
  await mockRates(context)
  const page = await context.newPage()
  await signIn(page, email)
  await expect(page.getByRole('heading', { name: 'Mis grupos' })).toBeVisible()
  return page
}

export async function createGroup(page: Page, name: string) {
  await tap(page, 'Crear grupo')
  await page.getByLabel('Nombre del grupo').fill(name)
  await page.getByRole('button', { name: 'Crear grupo' }).click()
  await expect(page.getByRole('heading', { name })).toBeVisible()
}

type ExpenseOpts = {
  title: string
  amount: string
  currency?: string
  paidBy?: string
  /** Partes por persona; quien no aparece queda desmarcado. Por defecto, todos 1. */
  parts?: Record<string, number>
}

export async function addExpense(page: Page, o: ExpenseOpts) {
  await tap(page, 'Agregar gasto')
  await fillExpense(page, o)
  await page.getByRole('button', { name: 'Guardar gasto' }).click()
  await expect(page.getByText(o.title, { exact: true })).toBeVisible()
}

/** Campo de la pantalla visible (Ionic deja montadas, ocultas, otras pantallas con los mismos campos). */
export const field = (page: Page, label: string) => page.getByLabel(label).filter({ visible: true })

export async function fillExpense(page: Page, o: Partial<ExpenseOpts>) {
  if (o.title !== undefined) await field(page, '¿Qué fue?').fill(o.title)
  if (o.currency) await pickCurrency(page, o.currency)
  if (o.amount !== undefined) await field(page, '¿Cuánto?').fill(o.amount)
  if (o.paidBy)
    await page.getByRole('radiogroup', { name: 'Quién pagó' }).filter({ visible: true }).getByRole('radio', { name: o.paidBy }).click()
  if (o.parts) {
    for (const row of await page.locator('.share-list ion-item').filter({ visible: true }).all()) {
      const name = (await row.locator('.share-name').innerText()).trim()
      const want = o.parts[name] ?? 0
      const box = row.getByRole('checkbox')
      if ((await box.isChecked()) !== want > 0) await box.click()
      for (let i = 1; i < want; i++) await row.getByRole('button', { name: `Agregar una parte a ${name}` }).click()
    }
  }
}

export const tab = (page: Page, name: 'Gastos' | 'Saldos' | 'Estadísticas') =>
  page.getByRole('tablist', { name: 'Secciones del grupo' }).getByRole('tab', { name })

/** Botón de moneda del control segmentado ("Colones", "Dólares", "Euros"). */
export const currencyTab = (page: Page, name: string) =>
  page.getByRole('tablist', { name: 'Moneda' }).filter({ visible: true }).getByRole('tab', { name })

/** Toca una moneda (se toca el botón de Ionic, no su parte interna). */
export const pickCurrency = (page: Page, name: string) =>
  page.getByRole('tablist', { name: 'Moneda' }).filter({ visible: true }).locator('ion-segment-button', { hasText: name }).click()

/**
 * Ninguna pantalla quedó transparente a mitad de una transición de Ionic.
 * (Playwright considera "visible" algo con opacidad 0, así que hay que revisarlo aparte.)
 */
export const expectNoInvisiblePages = (page: Page) => expect(page.locator('.ion-page-invisible')).toHaveCount(0)

/** Toca un botón de la alerta de iOS que está abierta. */
export const alertButton = (page: Page, name: string) =>
  page.locator('ion-alert').getByRole('button', { name, exact: true })

/**
 * Empieza a contar las animaciones que se inician en la página (las transiciones de
 * Ionic usan `element.animate`). Devuelve una función que lee y reinicia la cuenta.
 */
export async function countAnimations(page: Page) {
  await page.evaluate(() => {
    const w = window as typeof window & { __animations?: number }
    if (w.__animations !== undefined) return
    w.__animations = 0
    const animate = Element.prototype.animate
    Element.prototype.animate = function (...args) {
      w.__animations!++
      return animate.apply(this, args)
    }
  })
  return () =>
    page.evaluate(() => {
      const w = window as typeof window & { __animations?: number }
      const n = w.__animations!
      w.__animations = 0
      return n
    })
}

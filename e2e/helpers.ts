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
  if (o.title !== undefined) await field(page, 'Título').fill(o.title)
  if (o.currency) await pickCurrency(page, o.currency)
  if (o.amount !== undefined) await field(page, 'Monto').fill(o.amount)
  if (o.paidBy) await field(page, 'Pagado por').selectOption({ label: o.paidBy })
  if (o.parts) {
    if (Object.values(o.parts).some((n) => n > 1)) await field(page, 'Cómo se divide').selectOption({ label: 'Por partes' })
    const split = page.getByRole('group', { name: 'Entre quiénes se divide' }).filter({ visible: true })
    for (const box of await split.getByRole('checkbox').all()) {
      // La casilla empieza con el nombre de la persona ("ana (tú)", "luis2 partes").
      const text = (await box.innerText()).trim()
      const name = Object.keys(o.parts).find((n) => new RegExp(`^${n}(?!\\p{L})`, 'u').test(text))
      const want = name ? o.parts[name] : 0
      if ((await box.isChecked()) !== want > 0) await box.click()
      for (let i = 1; i < want; i++) await split.getByRole('button', { name: `Agregar una parte a ${name}` }).click()
    }
  }
}

/**
 * Elige una opción de un control segmentado de Ionic ("Mes"/"Año", monedas) por su
 * nombre accesible. La pestaña accesible es un botón dentro del componente, pero Ionic
 * escucha el toque en el componente de afuera (en WebKit, tocar el de adentro no hace
 * nada), así que se toca ese. Es la única parte que conoce la estructura de Ionic.
 */
export const pickSegment = (page: Page, tablist: string, option: string | RegExp) =>
  page
    .getByRole('tablist', { name: tablist, exact: true })
    .filter({ visible: true })
    .locator('ion-segment-button', { has: page.getByRole('tab', { name: option }) })
    .click()

export const tab = (page: Page, name: 'Gastos' | 'Saldos' | 'Estadísticas') =>
  page.getByRole('tablist', { name: 'Secciones del grupo' }).getByRole('tab', { name })

/** Elige la moneda en el formulario por el nombre que ve la persona ("Colones", "Dólares", "Euros"). */
export async function pickCurrency(page: Page, name: string) {
  const select = field(page, 'Moneda')
  const label = await select.getByRole('option', { name: new RegExp(name) }).textContent()
  await select.selectOption({ label: label! })
}

/**
 * Ninguna pantalla quedó transparente a mitad de una transición de Ionic.
 * (Playwright considera "visible" algo con opacidad 0, así que hay que revisarlo aparte.)
 */
export const expectNoInvisiblePages = (page: Page) => expect(page.locator('.ion-page-invisible')).toHaveCount(0)

/** Toca un botón de la alerta de iOS que está abierta. */
export const alertButton = (page: Page, name: string) =>
  page.getByRole('alertdialog').getByRole('button', { name, exact: true })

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

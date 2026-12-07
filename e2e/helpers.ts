import { expect, type Browser, type BrowserContextOptions, type Page } from '@playwright/test'

/** Toca un enlace o botón por su texto (en iOS los enlaces con forma de botón se anuncian como botón). */
export const tap = (page: Page, name: string | RegExp) =>
  page.getByRole('link', { name }).or(page.getByRole('button', { name })).first().click()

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
  const page = await context.newPage()
  await signIn(page, email)
  await expect(page.getByRole('heading', { name: 'Mis grupos' })).toBeVisible()
  return page
}

export async function createGroup(page: Page, name: string, currencies: string[] = ['Colones']) {
  await tap(page, 'Crear grupo')
  await page.getByLabel('Nombre del grupo').fill(name)
  // Colones viene marcado por defecto.
  for (const c of ['Colones', 'Dólares', 'Euros']) {
    const box = page.getByRole('checkbox', { name: c })
    if ((await box.isChecked()) !== currencies.includes(c)) await box.click()
  }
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

export async function fillExpense(page: Page, o: Partial<ExpenseOpts>) {
  if (o.title !== undefined) await page.getByLabel('¿Qué fue?').fill(o.title)
  if (o.currency) await page.getByRole('group', { name: 'Moneda' }).getByRole('button', { name: o.currency }).click()
  if (o.amount !== undefined) await page.getByLabel('¿Cuánto?').fill(o.amount)
  if (o.paidBy) await page.getByRole('radiogroup', { name: 'Quién pagó' }).getByRole('radio', { name: o.paidBy }).click()
  if (o.parts) {
    for (const row of await page.locator('.share-list li').all()) {
      const name = (await row.locator('.share-name').innerText()).trim()
      const want = o.parts[name] ?? 0
      const box = row.getByRole('checkbox')
      if ((await box.isChecked()) !== want > 0) await box.click()
      for (let i = 1; i < want; i++) await row.getByRole('button', { name: `Agregar una parte a ${name}` }).click()
    }
  }
}

export const tab = (page: Page, name: 'Gastos' | 'Saldos' | 'Grupo') =>
  page.getByRole('navigation', { name: 'Secciones del grupo' }).getByRole('link', { name })

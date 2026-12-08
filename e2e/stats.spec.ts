import { type Locator, type Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { USERS, allow, resetEmulators } from './emulator'
import { addExpense, createGroup, expectNoInvisiblePages, field, personPage, signIn, tab, tap } from './helpers'

test.beforeEach(async () => {
  await resetEmulators()
  await allow(USERS.ana, USERS.luis)
})

test.afterEach(async ({ page }) => {
  await expectNoInvisiblePages(page)
})

/** Lista visible por su nombre ("Por categoría", "Quién pagó"). */
const list = (page: Page, name: string) => page.locator(`ion-list[aria-label="${name}"]`).filter({ visible: true })
const row = (page: Page, listName: string, text: string) => list(page, listName).locator('ion-item').filter({ hasText: text })

/**
 * Pantalla "Editar gasto" que se ve. Ionic deja montadas otras con los mismos campos
 * (en otras pestañas o saliendo), así que se espera a que termine la animación.
 */
async function editPage(page: Page) {
  await expect(page.getByRole('heading', { name: 'Editar gasto' })).toBeVisible()
  await expectNoInvisiblePages(page)
  return page.locator('.ion-page:not(.ion-page-hidden):has(> ion-content h1.large-title:text-is("Editar gasto"))')
}
/** Opción elegida en el combo de categoría. */
const categorySelect = (form: Locator) => form.locator('select[aria-label="Categoría"]').filter({ visible: true })
const shownCategory = (form: Locator) => categorySelect(form).locator('option:checked')
const save = (form: Locator) => form.getByRole('button', { name: 'Guardar cambios' }).filter({ visible: true }).click()
const pickCategory = (form: Locator, name: string) =>
  categorySelect(form).selectOption(name === '(automática)' ? 'auto' : { label: name })

const pad = (n: number) => String(n).padStart(2, '0')
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const monthName = (d: Date) => new Intl.DateTimeFormat('es-CR', { month: 'long' }).format(d)

test.describe('con un grupo de dos', () => {
  test.beforeEach(async ({ page, browser }) => {
    const luis = await personPage(browser, {}, USERS.luis)
    await luis.context().close()
    await signIn(page, USERS.ana)
    await createGroup(page, 'Familia')
  })

  test('categoriza solo por el nombre y se puede corregir con un toque', async ({ page }) => {
    await addExpense(page, { title: 'Walmart', amount: '10.000' })
    await addExpense(page, { title: 'Uber al centro', amount: '2.000' })
    await addExpense(page, { title: 'Cosas varias', amount: '1.000' })

    await tab(page, 'Estadísticas').click()
    await expect(page.locator('.stat-big').filter({ visible: true })).toHaveText('₡13 000')
    await expect(row(page, 'Por categoría', 'Supermercado')).toContainText('₡10 000')
    await expect(row(page, 'Por categoría', 'Transporte')).toContainText('₡2 000')
    await expect(row(page, 'Por categoría', 'Otros')).toContainText('₡1 000')
    await expect(row(page, 'Quién pagó', 'ana (tú)')).toContainText('₡13 000')
    await expect(row(page, 'Quién pagó', 'ana (tú)')).toContainText('Le tocó ₡6 500')
    await expect(row(page, 'Quién pagó', 'luis')).toContainText('Le tocó ₡6 500')

    // Corregir: tocar la categoría, luego el gasto, y elegir otra.
    await row(page, 'Por categoría', 'Otros').click()
    await page.getByText('Cosas varias', { exact: true }).filter({ visible: true }).click()
    let form = await editPage(page)
    await expect(shownCategory(form)).toContainText('Otros (automática)')
    await pickCategory(form, '🎁 Regalos')
    await save(form)

    // Vuelve a Estadísticas, ya con la categoría corregida.
    await expect(row(page, 'Por categoría', 'Regalos')).toContainText('₡1 000')
    await expect(row(page, 'Por categoría', 'Otros')).toHaveCount(0)

    // Cambiar el nombre no pisa la corrección manual.
    await tab(page, 'Gastos').click()
    await page.getByText('Cosas varias', { exact: true }).click()
    form = await editPage(page)
    await expect(shownCategory(form)).toContainText('Regalos')
    await form.getByLabel('Título').filter({ visible: true }).fill('Walmart regalo')
    await save(form)
    await tab(page, 'Estadísticas').click()
    await expect(row(page, 'Por categoría', 'Regalos')).toContainText('₡1 000')

    // Volver a "automática" la recalcula por el nombre.
    await tab(page, 'Gastos').click()
    await page.getByText('Walmart regalo', { exact: true }).click()
    form = await editPage(page)
    await pickCategory(form, '(automática)')
    await save(form)
    await tab(page, 'Estadísticas').click()
    await expect(row(page, 'Por categoría', 'Supermercado')).toContainText('₡11 000')
    await expect(row(page, 'Por categoría', 'Regalos')).toHaveCount(0)
  })

  test('compara con el mes anterior y muestra el año', async ({ page }) => {
    const now = new Date()
    const before = new Date(now.getFullYear(), now.getMonth() - 1, 15)
    const sameYear = before.getFullYear() === now.getFullYear()

    await addExpense(page, { title: 'Supermercado', amount: '8.000' })
    await tap(page, 'Agregar gasto')
    await field(page, 'Título').fill('Farmacia')
    await field(page, 'Monto').fill('5.000')
    await field(page, 'Fecha').fill(iso(before))
    await page.getByRole('button', { name: 'Guardar gasto' }).click()
    await expect(page.getByText('Farmacia', { exact: true })).toBeVisible()

    await tab(page, 'Estadísticas').click()
    const total = page.locator('.stat-total').filter({ visible: true })
    await expect(total).toContainText('₡8 000')
    await expect(total).toContainText(`₡3 000 más que en ${monthName(before)} (+60 %)`)
    // No se puede ir a un mes futuro.
    await expect(page.getByRole('button', { name: 'Mes siguiente' }).filter({ visible: true })).toBeDisabled()

    await page.getByRole('button', { name: 'Mes anterior' }).filter({ visible: true }).click()
    await expect(total).toContainText('₡5 000')
    await expect(row(page, 'Por categoría', 'Salud')).toContainText('₡5 000')

    // Vista anual: suma todo el año.
    await page.getByRole('tablist', { name: 'Periodo' }).filter({ visible: true }).locator('ion-segment-button', { hasText: 'Año' }).click()
    await expect(total).toContainText(sameYear ? '₡13 000' : '₡5 000')

    // Tocar un mes de la tendencia vuelve a la vista mensual de ese mes.
    await page.getByRole('button', { name: new RegExp(`^${monthName(now)} de ${now.getFullYear()}:`, 'i') }).filter({ visible: true }).click()
    await expect(total).toContainText('₡8 000')
  })

  test('la lista muestra los dos meses más recientes, y los saldos cuentan todo', async ({ page }) => {
    const now = new Date()
    const monthsAgo = (n: number) => new Date(now.getFullYear(), now.getMonth() - n, 15)
    const addDated = async (title: string, d: Date) => {
      await tap(page, 'Agregar gasto')
      await field(page, 'Título').fill(title)
      await field(page, 'Monto').fill('2.000')
      await field(page, 'Fecha').fill(iso(d))
      await page.getByRole('button', { name: 'Guardar gasto' }).click()
      await expect(page.getByText(title, { exact: true })).toBeVisible()
    }
    // Del más viejo al más nuevo: cada uno se ve al guardarlo.
    await addDated('Gasto viejo', monthsAgo(2))
    await addDated('Gasto anterior', monthsAgo(1))
    await addDated('Gasto actual', now)

    await expect(page.getByText('Gasto viejo', { exact: true })).toBeHidden()
    await expect(page.getByText('Gasto anterior', { exact: true })).toBeVisible()

    // Los saldos sí incluyen el gasto que no se ve: 3 × ₡2 000, la mitad de luis.
    await tab(page, 'Saldos').click()
    await expect(page.getByText('luis te debe ₡3 000')).toBeVisible()

    await tab(page, 'Gastos').click()
    await tap(page, 'Ver meses anteriores')
    await expect(page.getByText('Gasto viejo', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Ver meses anteriores' }).filter({ visible: true })).toHaveCount(0)
  })

  test('no deja anotar gastos con fecha futura', async ({ page }) => {
    const now = new Date()
    const tomorrow = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1))

    await tap(page, 'Agregar gasto')
    await field(page, 'Título').fill('Mañana')
    await field(page, 'Monto').fill('1.000')
    await expect(field(page, 'Fecha')).toHaveAttribute('max', iso(now))
    await field(page, 'Fecha').fill(tomorrow)
    await page.getByRole('button', { name: 'Guardar gasto' }).click()
    await expect(page.getByText('La fecha no puede ser futura.').filter({ visible: true })).toBeVisible()
    await field(page, 'Fecha').fill(iso(now))
    await page.getByRole('button', { name: 'Guardar gasto' }).click()
    await expect(page.getByText('Mañana', { exact: true })).toBeVisible()

  })

  test('no deja anotar pagos con fecha futura', async ({ page }) => {
    const now = new Date()
    const tomorrow = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1))
    await addExpense(page, { title: 'Cena', amount: '1.000' })
    await tab(page, 'Saldos').click()
    await tap(page, 'Registrar otro pago')
    await expect(page.getByRole('heading', { name: /pago/i })).toBeVisible()
    await expectNoInvisiblePages(page)
    await field(page, '¿Cuánto?').fill('500')
    await expect(field(page, 'Fecha')).toHaveAttribute('max', iso(now))
    await field(page, 'Fecha').fill(tomorrow)
    await page.getByRole('button', { name: 'Guardar pago' }).filter({ visible: true }).click()
    await expect(page.getByText('La fecha no puede ser futura.').filter({ visible: true })).toBeVisible()
  })

  test('sin gastos muestra un mensaje, y el engranaje funciona en la pestaña', async ({ page }) => {
    await tab(page, 'Estadísticas').click()
    await expect(page.getByText('Cuando anoten gastos, aquí verán en qué se va la plata cada mes.')).toBeVisible()
    await tap(page, 'Ajustes del grupo')
    await expect(page.getByRole('heading', { name: 'Ajustes del grupo' })).toBeVisible()
    await tap(page, 'Volver')
    await expect(page.getByText('Cuando anoten gastos, aquí verán en qué se va la plata cada mes.')).toBeVisible()
  })
})

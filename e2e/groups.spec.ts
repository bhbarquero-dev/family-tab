import { expect, test } from '@playwright/test'
import { USERS, allow, resetEmulators } from './emulator'
import { addExpense, createGroup, fillExpense, personPage, tab, tap } from './helpers'

test.beforeEach(async () => {
  await resetEmulators()
  await allow(USERS.ana, USERS.luis)
})

test('flujo completo entre dos personas: gasto, deuda y pago', async ({ browser, contextOptions, viewport, isMobile, userAgent, hasTouch, deviceScaleFactor }) => {
  const opts = { ...contextOptions, viewport, isMobile, userAgent, hasTouch, deviceScaleFactor }
  // Luis entra una vez para que la app lo conozca.
  const luis = await personPage(browser, opts, USERS.luis)
  const ana = await personPage(browser, opts, USERS.ana)

  await createGroup(ana, 'Casa')
  await expect(ana.getByText('Todavía no hay gastos.')).toBeVisible()

  await addExpense(ana, { title: 'Supermercado', amount: '12.000' })
  await expect(ana.getByText('Pagaste tú')).toBeVisible()
  await expect(ana.getByText('Tu parte: ₡6 000')).toBeVisible()

  await tab(ana, 'Saldos').click()
  await expect(ana.getByText('luis te debe ₡6 000')).toBeVisible()

  // Luis ve el grupo y la deuda en tiempo real, sin recargar.
  await luis.getByRole('link', { name: /Casa/ }).click()
  await expect(luis.getByText('Pagó ana')).toBeVisible()
  await tab(luis, 'Saldos').click()
  await expect(luis.getByText('Le debes ₡6 000 a ana')).toBeVisible()

  await tap(luis, 'Marcar como pagado')
  await expect(luis.getByLabel('¿Cuánto?')).toHaveValue('6000')
  await luis.getByRole('button', { name: 'Guardar pago' }).click()
  await expect(luis.getByText('Todo está saldado.')).toBeVisible()

  await expect(ana.getByText('Todo está saldado.')).toBeVisible()
  await tab(ana, 'Gastos').click()
  await expect(ana.getByText('luis te pagó')).toBeVisible()
})

test.describe('con un grupo de dos', () => {
  test.beforeEach(async ({ page, browser }) => {
    const luis = await personPage(browser, {}, USERS.luis)
    await luis.context().close()
    const { signIn } = await import('./helpers')
    await signIn(page, USERS.ana)
    await createGroup(page, 'Familia')
  })

  test('dividir por partes', async ({ page }) => {
    await tap(page, 'Agregar gasto')
    await fillExpense(page, { title: 'Cena', amount: '9000', parts: { ana: 2, luis: 1 } })
    await expect(page.locator('.share-list')).toContainText('2 partes')
    await expect(page.locator('.share-list')).toContainText('₡6 000')
    await expect(page.locator('.share-list')).toContainText('₡3 000')
    await page.getByRole('button', { name: 'Guardar gasto' }).click()

    await tab(page, 'Saldos').click()
    await expect(page.getByText('luis te debe ₡3 000')).toBeVisible()
  })

  test('cada moneda lleva sus propios saldos', async ({ page }) => {
    const pressed = (name: string) =>
      expect(page.getByRole('group', { name: 'Moneda' }).getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true')

    // El primer gasto del grupo empieza en colones; se pueden usar las 3 monedas.
    await tap(page, 'Agregar gasto')
    await pressed('Colones')
    await fillExpense(page, { title: 'Pan', amount: '2000' })
    await page.getByRole('button', { name: 'Guardar gasto' }).click()
    await addExpense(page, { title: 'Libro', amount: '10,50', currency: 'Dólares', paidBy: 'luis' })

    // El siguiente gasto empieza en la moneda del último (dólares).
    await tap(page, 'Agregar gasto')
    await pressed('Dólares')
    await fillExpense(page, { title: 'Museo', amount: '8', currency: 'Euros' })
    await page.getByRole('button', { name: 'Guardar gasto' }).click()
    await expect(page.getByText('Museo', { exact: true })).toBeVisible()

    // Encabezado del mes, con solo la primera letra en mayúscula ("Diciembre de 2026").
    const raw = new Intl.DateTimeFormat('es-CR', { month: 'long', year: 'numeric' }).format(new Date())
    await expect(page.getByRole('heading', { name: raw[0].toUpperCase() + raw.slice(1), exact: true })).toBeVisible()

    await tab(page, 'Saldos').click()
    await expect(page.getByRole('heading', { name: '₡ Colones' })).toBeVisible()
    await expect(page.getByRole('heading', { name: '$ Dólares' })).toBeVisible()
    await expect(page.getByText('luis te debe ₡1 000')).toBeVisible()
    await expect(page.getByText('Le debes $5,25 a luis')).toBeVisible()
    await expect(page.getByRole('heading', { name: '€ Euros' })).toBeVisible()
    await expect(page.getByText('luis te debe €4,00')).toBeVisible()
  })

  test('editar un gasto', async ({ page }) => {
    await addExpense(page, { title: 'Gas', amount: '5000' })
    await page.getByText('Gas', { exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Editar gasto' })).toBeVisible()
    await fillExpense(page, { amount: '8000' })
    await page.getByRole('button', { name: 'Guardar cambios' }).click()
    await expect(page.getByText('₡8 000').first()).toBeVisible()

    await tab(page, 'Saldos').click()
    await expect(page.getByText('luis te debe ₡4 000')).toBeVisible()
  })

  test('borrar un gasto pide confirmación y no muestra avisos', async ({ page }) => {
    await addExpense(page, { title: 'Farmacia', amount: '3000' })
    await page.getByText('Farmacia', { exact: true }).click()

    // Si cancela, no se borra.
    page.once('dialog', (d) => d.dismiss())
    await page.getByRole('button', { name: 'Borrar gasto' }).click()
    await expect(page.getByRole('heading', { name: 'Editar gasto' })).toBeVisible()

    page.once('dialog', (d) => d.accept())
    await page.getByRole('button', { name: 'Borrar gasto' }).click()
    await expect(page.getByText('Farmacia', { exact: true })).toHaveCount(0)
    await expect(page.getByText('Todavía no hay gastos.')).toBeVisible()
    await expect(page.getByRole('status').filter({ hasText: /borrado/i })).toHaveCount(0)
  })

  test('crear un grupo lleva directo al grupo, sin avisos', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Familia' })).toBeVisible()
    await expect(page.getByText(/Grupo creado/)).toHaveCount(0)
  })

  test('avisa con claridad si falta algo', async ({ page }) => {
    await tap(page, 'Agregar gasto')
    await page.getByRole('button', { name: 'Guardar gasto' }).click()
    await expect(page.getByText('Escribe qué se compró o pagó.')).toBeVisible()
    await expect(page.getByText(/Escribe un monto válido/)).toBeVisible()

    await fillExpense(page, { title: 'Algo', amount: '12,50' }) // colones no llevan decimales
    await page.getByRole('button', { name: 'Guardar gasto' }).click()
    await expect(page.getByText(/sin decimales/)).toBeVisible()
  })

  test('no se puede salir del grupo con deudas pendientes', async ({ page }) => {
    await addExpense(page, { title: 'Luz', amount: '10000' })
    await tab(page, 'Grupo').click()
    await page.getByRole('button', { name: 'Salir del grupo' }).click()
    await expect(page.getByText(/primero tienes que quedar al día/)).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Familia' })).toBeVisible()
  })

  test('cambiar el apodo se ve en los gastos', async ({ page }) => {
    await addExpense(page, { title: 'Agua', amount: '4000', paidBy: 'luis' })
    await page.getByRole('link', { name: 'Mis grupos' }).click()
    await tap(page, 'Mi perfil')
    await page.getByLabel('¿Cómo te llaman en la familia?').fill('Mamá')
    await page.getByRole('button', { name: 'Guardar nombre' }).click()
    await page.getByRole('link', { name: 'Mis grupos' }).click()
    await page.getByRole('link', { name: /Familia/ }).click()
    await tab(page, 'Grupo').click()
    await expect(page.getByText('Mamá (tú)')).toBeVisible()
  })

  test('sin conexión: el gasto se guarda y se envía al volver', async ({ page, context }) => {
    await context.setOffline(true)
    await expect(page.getByText('Sin conexión. Tus cambios se guardarán al reconectar.')).toBeVisible()
    await addExpense(page, { title: 'Taxi', amount: '2500' })
    await expect(page.getByText('Sin enviar')).toBeVisible()

    await context.setOffline(false)
    await expect(page.getByText('Sin enviar')).toHaveCount(0, { timeout: 15_000 })
  })
})

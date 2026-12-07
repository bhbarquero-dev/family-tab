import { expect, test, type Page } from '@playwright/test'
import { USERS, allow, resetEmulators } from './emulator'
import { addExpense, alertButton, countAnimations, expectNoInvisiblePages, createGroup, currencyTab, field, fillExpense, personPage, tab, tap } from './helpers'

test.beforeEach(async () => {
  await resetEmulators()
  await allow(USERS.ana, USERS.luis)
})

// Al terminar cada prueba, ninguna pantalla debe haber quedado transparente.
test.afterEach(async ({ page }) => {
  await expectNoInvisiblePages(page)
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
  await expect(field(luis, '¿Cuánto?')).toHaveValue('6000')
  await luis.getByRole('button', { name: 'Guardar pago' }).click()
  await expect(luis.getByText('Todo está saldado.')).toBeVisible()

  await expect(ana.getByText('Todo está saldado.')).toBeVisible()
  await tab(ana, 'Gastos').click()
  await expect(ana.getByText('luis te pagó')).toBeVisible()

  // Solo quien creó el grupo lo puede borrar.
  await tap(luis, 'Ajustes del grupo')
  await expect(luis.getByRole('button', { name: 'Salir del grupo' })).toBeVisible()
  await expect(luis.getByRole('button', { name: 'Borrar el grupo' })).toHaveCount(0)
  await expect(luis.getByText('Solo quien creó el grupo lo puede borrar.')).toBeVisible()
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
      expect(currencyTab(page, name)).toHaveAttribute('aria-selected', 'true')

    // El primer gasto del grupo empieza en colones; se pueden usar las 3 monedas.
    await tap(page, 'Agregar gasto')
    await pressed('Colones')
    await fillExpense(page, { title: 'Pan', amount: '2000' })
    await page.getByRole('button', { name: 'Guardar gasto' }).click()
    await addExpense(page, { title: 'Libro', amount: '10,50', currency: 'Dólares', paidBy: 'luis' })

    // El siguiente gasto empieza en la moneda del último (dólares), con el formulario limpio.
    await tap(page, 'Agregar gasto')
    await pressed('Dólares')
    await expect(field(page, '¿Qué fue?')).toHaveValue('')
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

    // Pregunta con una alerta de iOS; si cancela, no se borra.
    await page.getByRole('button', { name: 'Borrar gasto' }).click()
    await expect(page.locator('ion-alert')).toContainText('¿Borrar el gasto "Farmacia"?')
    await alertButton(page, 'Cancelar').click()
    await expect(page.locator('ion-alert')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Borrar gasto' })).toBeVisible()

    await page.getByRole('button', { name: 'Borrar gasto' }).click()
    await alertButton(page, 'Borrar').click()
    await expect(page.getByText('Farmacia', { exact: true })).toHaveCount(0)
    await expect(page.getByText('Todavía no hay gastos.')).toBeVisible()
    await expect(page.getByRole('status').filter({ hasText: /borrado/i })).toHaveCount(0)
  })

  test('el botón ‹ vuelve a la pantalla anterior', async ({ page }) => {
    await tap(page, 'Agregar gasto')
    await expect(page.getByRole('heading', { name: 'Nuevo gasto' })).toBeVisible()
    await expectNoInvisiblePages(page)
    const animations = await countAnimations(page)
    await tap(page, 'Volver')
    await expect(page.getByRole('heading', { name: 'Familia' })).toBeVisible()
    await expect(page.getByText('Todavía no hay gastos.')).toBeVisible()
    // Los "atrás" de la app sí se animan (también en iPhone). La pantalla anterior se ve
    // un instante antes de que Ionic empiece a animar, así que se espera a que empiece.
    let started = 0
    await expect.poll(async () => (started += await animations())).toBeGreaterThan(0)
    await expectNoInvisiblePages(page)
    // Cambiar de pestaña después de volver muestra la pestaña (no una pantalla vacía).
    await tab(page, 'Saldos').click()
    await expect(page.getByText('Todo está saldado.')).toBeVisible()
    await expectNoInvisiblePages(page)
    // En las pestañas, ‹ lleva a Mis grupos (no a la pestaña vista antes).
    await tap(page, 'Mis grupos')
    await expect(page.getByRole('heading', { name: 'Mis grupos' })).toBeVisible()
  })

  /** Arrastra el dedo desde el borde izquierdo hasta `to`; si `back`, regresa un poco antes de soltar (cancela). */
  async function edgeSwipe(page: Page) {
    const cdp = await page.context().newCDPSession(page)
    const touch = (type: string, x: number) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: 400 }] })
    return async (to: number, back = false) => {
      await touch('touchStart', 3)
      for (let x = 10; x <= to; x += 10) {
        await touch('touchMove', x)
        await page.waitForTimeout(16)
      }
      if (back) for (let x = to - 5; x >= to - 30; x -= 5) {
        await touch('touchMove', x)
        await page.waitForTimeout(16)
      }
      await touch('touchEnd', to)
      await page.waitForTimeout(800)
    }
  }

  test('iPhone: deslizar retrocede una sola pantalla y luego se puede volver a entrar al grupo', async ({ page, browserName, isMobile }) => {
    test.skip(browserName !== 'chromium' || !isMobile, 'el gesto táctil se simula con Chromium')
    // App instalada en el iPhone: iOS hace su propio "atrás" (en Safari y también instalada),
    // así que Ionic no debe sumar el suyo (antes, un gesto retrocedía dos pantallas).
    await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true }))
    await page.reload()
    await addExpense(page, { title: 'Pan', amount: '1000' })
    await tap(page, /Pan/)
    await expect(page.getByRole('heading', { name: 'Editar gasto' })).toBeVisible()
    await page.waitForTimeout(500)

    // El dedo en el borde no mueve nada dentro de la app: eso lo hace iOS.
    await (await edgeSwipe(page))(370)
    await expect(page.getByRole('heading', { name: 'Editar gasto' })).toBeVisible()

    // El gesto de iOS es un "atrás" del historial: una pantalla por gesto, y sin la
    // animación de Ionic (iOS ya animó al deslizar; si no, se vería dos veces).
    const animations = await countAnimations(page)
    await page.evaluate(() => history.back())
    await expect(page).toHaveURL(/#\/g\/[^/]+\/gastos$/)
    await expect(page.getByText('Pan', { exact: true }).filter({ visible: true })).toBeVisible()
    await page.evaluate(() => history.back())
    await expect(page.getByRole('heading', { name: 'Mis grupos' })).toBeVisible()
    await expectNoInvisiblePages(page)
    // Ionic empieza a animar un instante después de mostrar la pantalla: se le da tiempo
    // de sobra para que, si fuera a animar, ya lo haya hecho.
    await page.waitForTimeout(1000)
    expect(await animations()).toBe(0)

    // Y se puede volver a entrar al grupo (una sola pantalla del grupo, no duplicada) y al gasto.
    await page.getByRole('link', { name: /Familia/ }).filter({ visible: true }).click()
    await expect(page).toHaveURL(/#\/g\/[^/]+\/gastos$/)
    await expect(page.getByText('Pan', { exact: true }).filter({ visible: true })).toHaveCount(1)
    await tap(page, /Pan/)
    await expect(page.getByRole('heading', { name: 'Editar gasto' })).toBeVisible()
  })

  test('fuera del iPhone, deslizar desde el borde vuelve a la lista, no a Mis grupos', async ({ page, browserName, isMobile }) => {
    test.skip(browserName !== 'chromium' || !isMobile, 'el gesto táctil se simula con Chromium')
    // Teléfono Android: ahí el gesto de volver lo hace Ionic.
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36' }),
    )
    await page.reload()
    await addExpense(page, { title: 'Pan', amount: '1000' })
    await tap(page, /Pan/)
    await expect(page.getByRole('heading', { name: 'Editar gasto' })).toBeVisible()
    await page.waitForTimeout(500)
    const swipe = await edgeSwipe(page)

    // Si se arrepiente a medio gesto, se queda en el formulario con lo escrito.
    await field(page, '¿Qué fue?').fill('Pan integral')
    await swipe(120, true)
    await expect(page.getByRole('heading', { name: 'Editar gasto' })).toBeVisible()
    await expect(field(page, '¿Qué fue?')).toHaveValue('Pan integral')

    // Un gesto completo vuelve a la lista del grupo (sin guardar el cambio).
    await swipe(370)
    await expect(page).toHaveURL(/#\/g\/[^/]+\/gastos$/)
    await expect(page.getByText('Pan', { exact: true }).filter({ visible: true })).toBeVisible()
  })

  test('cambiar de pestaña a medio formulario no borra lo escrito', async ({ page }) => {
    await tap(page, 'Agregar gasto')
    await field(page, '¿Qué fue?').fill('Farmacia')
    await tab(page, 'Saldos').click()
    await expect(page.getByText('Todo está saldado.')).toBeVisible()
    await tab(page, 'Gastos').click()
    await expect(page.getByRole('heading', { name: 'Nuevo gasto' })).toBeVisible()
    await expect(field(page, '¿Qué fue?')).toHaveValue('Farmacia')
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
    await tap(page, 'Ajustes del grupo')
    await page.getByRole('button', { name: 'Salir del grupo' }).click()
    await expect(page.getByText(/primero tienes que quedar al día/)).toBeVisible()
    // Sigue en el grupo. (No se busca el título: en iOS el título grande se esconde al bajar.)
    await expect(page).toHaveURL(/\/gastos\/ajustes$/)
    await expect(page.getByRole('button', { name: 'Salir del grupo' })).toBeVisible()
  })

  test('el engranaje abre los ajustes del grupo y ‹ vuelve a la pestaña', async ({ page }) => {
    // Grupo ya no es una pestaña: solo Gastos, Saldos y Estadísticas.
    await expect(page.getByRole('tablist', { name: 'Secciones del grupo' }).getByRole('tab')).toHaveCount(3)
    await tab(page, 'Saldos').click()
    await expect(page.getByText('Todo está saldado.')).toBeVisible()
    await tap(page, 'Ajustes del grupo')
    await expect(page).toHaveURL(/\/saldos\/ajustes$/)
    await expect(page.getByRole('button', { name: 'Borrar el grupo' })).toBeVisible()
    await tap(page, 'Volver')
    await expect(page).toHaveURL(/\/saldos$/)
    await expect(page.getByText('Todo está saldado.')).toBeVisible()
  })

  test('salir del grupo pide confirmación', async ({ page }) => {
    await tap(page, 'Ajustes del grupo')
    await page.getByRole('button', { name: 'Salir del grupo' }).click()
    await expect(page.locator('ion-alert')).toContainText('¿Salir del grupo "Familia"?')
    await alertButton(page, 'Cancelar').click()
    await expect(page.locator('ion-alert')).toHaveCount(0)
    await expect(page).toHaveURL(/\/gastos\/ajustes$/)

    await page.getByRole('button', { name: 'Salir del grupo' }).click()
    await alertButton(page, 'Salir').click()
    await expect(page.getByRole('heading', { name: 'Mis grupos' })).toBeVisible()
    await expect(page.getByRole('link', { name: /Familia/ })).toHaveCount(0)
  })

  test('borrar el grupo pide escribir su nombre', async ({ page }) => {
    await tap(page, 'Ajustes del grupo')
    const alertInput = page.locator('ion-alert input')

    // Con un nombre equivocado no se borra.
    await page.getByRole('button', { name: 'Borrar el grupo' }).click()
    await expect(page.locator('ion-alert')).toContainText('Escribe el nombre del grupo para confirmar')
    await alertInput.fill('Otro')
    await alertButton(page, 'Borrar').click()
    await expect(page.getByText('El nombre no coincide. El grupo no se borró.')).toBeVisible()
    await expect(page).toHaveURL(/\/gastos\/ajustes$/)

    // Con el nombre (sin importar mayúsculas) sí.
    await page.getByRole('button', { name: 'Borrar el grupo' }).click()
    await alertInput.fill(' familia ')
    await alertButton(page, 'Borrar').click()
    await expect(page.getByRole('heading', { name: 'Mis grupos' })).toBeVisible()
    await expect(page.getByRole('link', { name: /Familia/ })).toHaveCount(0)
  })

  test('cambiar el apodo se ve en los gastos', async ({ page }) => {
    await addExpense(page, { title: 'Agua', amount: '4000', paidBy: 'luis' })
    await tap(page, 'Mis grupos')
    await tap(page, 'Mi perfil')
    // La versión de la app se ve en el perfil (en pruebas no hay versión publicada).
    await expect(page.getByText(/^Versión de prueba del /)).toBeVisible()
    await page.getByLabel('¿Cómo te llaman en la familia?').fill('Mamá')
    await page.getByRole('button', { name: 'Guardar nombre' }).click()
    await tap(page, 'Mis grupos')
    await tap(page, /Familia/)
    await tap(page, 'Ajustes del grupo')
    await expect(page.getByText('Mamá (tú)')).toBeVisible()
  })

  test('sin conexión: el gasto se guarda y se envía al volver', async ({ page, context }) => {
    await context.setOffline(true)
    await expect(page.getByText('Sin conexión. Tus cambios se guardarán al reconectar.').filter({ visible: true })).toBeVisible()
    await addExpense(page, { title: 'Taxi', amount: '2500' })
    await expect(page.getByText('Sin enviar')).toBeVisible()

    await context.setOffline(false)
    await expect(page.getByText('Sin enviar')).toHaveCount(0, { timeout: 15_000 })
  })
})

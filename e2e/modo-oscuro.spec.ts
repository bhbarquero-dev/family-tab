import { type Page } from '@playwright/test'
import sharp from 'sharp'
import { expect, test } from './fixtures'
import { USERS, allow, resetEmulators } from './emulator'
import { addExpense, createGroup, expectNoInvisiblePages, field, personPage, signIn, tab, tap } from './helpers'

type RGB = [number, number, number]
type Texto = { texto: string; color: [number, number, number, number]; x: number; y: number; w: number; h: number }

/** Luminancia relativa (WCAG). */
const luminancia = ([r, g, b]: RGB) => {
  const c = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b)
}
const contraste = (a: RGB, b: RGB) => {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x)
  return (l1 + 0.05) / (l2 + 0.05)
}

/** Textos que se ven en pantalla, con su color (sin contar controles deshabilitados). */
const textosVisibles = (page: Page) =>
  page.evaluate(() => {
    const vistos: Texto[] = []
    for (const el of document.body.querySelectorAll<HTMLElement>('*')) {
      const propio = [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim())
      const valor = el instanceof HTMLInputElement || el instanceof HTMLSelectElement ? el.value : ''
      if (!propio && !valor) continue
      if (el.closest('[disabled], [aria-disabled="true"], [aria-hidden="true"]')) continue
      if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
      const r = el.getBoundingClientRect()
      if (r.width < 4 || r.height < 4 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) continue
      // Lo que está tapado (otra pantalla encima) no cuenta.
      const encima = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      if (!encima || !(el.contains(encima) || encima.contains(el))) continue
      const m = getComputedStyle(el).color.match(/[\d.]+/g)!.map(Number)
      vistos.push({
        texto: (el.textContent || valor).trim().slice(0, 40),
        color: [m[0], m[1], m[2], m[3] ?? 1],
        x: r.left,
        y: r.top,
        w: r.width,
        h: r.height,
      })
    }
    return vistos
  })

/**
 * Todo texto visible se distingue de su fondo. El fondo se mide en una captura con el
 * texto vuelto transparente: así no importa de qué elemento sale el color de fondo.
 */
async function expectTextoLegible(page: Page) {
  await expectNoInvisiblePages(page)
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)))
  const textos = await textosVisibles(page)
  expect(textos.length).toBeGreaterThan(0)

  const ocultar = await page.addStyleTag({ content: '* { color: transparent !important; -webkit-text-fill-color: transparent !important; caret-color: transparent !important; }' })
  const captura = await page.screenshot({ scale: 'css', animations: 'disabled', caret: 'hide' })
  await ocultar.evaluate((el) => el.remove())
  const { data, info } = await sharp(captura).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const pixel = (x: number, y: number): RGB => {
    const i = (Math.min(Math.max(Math.round(y), 0), info.height - 1) * info.width + Math.min(Math.max(Math.round(x), 0), info.width - 1)) * 3
    return [data[i], data[i + 1], data[i + 2]]
  }

  const ilegibles = textos.flatMap((t) => {
    const fondo = pixel(t.x + t.w / 2, t.y + t.h / 2)
    const [r, g, b, a] = t.color
    const color: RGB = [r * a + fondo[0] * (1 - a), g * a + fondo[1] * (1 - a), b * a + fondo[2] * (1 - a)]
    const c = contraste(color, fondo)
    // 3:1 es el mínimo de WCAG para texto grande; aquí se buscan textos que no se ven.
    return c < 3 ? [`"${t.texto}" (contraste ${c.toFixed(1)})`] : []
  })
  expect(ilegibles).toEqual([])
}

const fondoDeLaApp = (page: Page) =>
  page.evaluate(() => {
    const m = getComputedStyle(document.body).backgroundColor.match(/\d+/g)!.map(Number)
    return m.slice(0, 3) as RGB
  })

test.beforeEach(async () => {
  await resetEmulators()
  await allow(USERS.ana, USERS.luis)
})

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`con el sistema en modo ${colorScheme === 'dark' ? 'oscuro' : 'claro'}`, () => {
    test.use({ colorScheme })

    test('la app sigue el modo del sistema', async ({ page }) => {
      await signIn(page, USERS.ana)
      await expect(page.getByRole('heading', { name: 'Mis grupos' })).toBeVisible()
      const oscuro = luminancia(await fondoDeLaApp(page)) < 0.2
      expect(oscuro).toBe(colorScheme === 'dark')
    })

    test('todo el texto se lee contra su fondo', async ({ page, browser }) => {
      const luis = await personPage(browser, { colorScheme }, USERS.luis)
      await luis.context().close()
      await signIn(page, USERS.ana)
      await expect(page.getByRole('heading', { name: 'Mis grupos' })).toBeVisible()
      await createGroup(page, 'Casa')
      await expectTextoLegible(page)

      await addExpense(page, { title: 'Compras', amount: '10.000' })
      await tab(page, 'Saldos').click()
      await expect(page.getByText('luis te debe', { exact: false })).toBeVisible()
      await expectTextoLegible(page)

      await tap(page, 'Marcar como pagado')
      await expect(field(page, 'Monto')).toBeVisible()
      await expectTextoLegible(page)
      await page.getByRole('button', { name: 'Guardar pago' }).click()
      await expect(page.getByText('Todo está saldado.')).toBeVisible()

      // Lista con un gasto y un pago (los pagos tienen otro fondo).
      await tab(page, 'Gastos').click()
      await expect(page.getByText('Compras', { exact: true })).toBeVisible()
      await expectTextoLegible(page)

      await tap(page, 'Agregar gasto')
      await field(page, 'Título').fill('Luz')
      await expectTextoLegible(page)
      await tap(page, 'Volver')

      await tab(page, 'Estadísticas').click()
      await expect(page.getByRole('region', { name: 'Total gastado' }).filter({ visible: true })).toBeVisible()
      await expectTextoLegible(page)

      await tap(page, 'Ajustes del grupo')
      await expect(page.getByRole('heading', { name: 'Ajustes del grupo' })).toBeVisible()
      await expectTextoLegible(page)
    })
  })
}

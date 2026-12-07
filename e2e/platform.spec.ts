import { expect, test } from '@playwright/test'

test('en Safari de iPhone se muestra la guía de instalación', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'solo en iPhone')
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Instala la app en tu iPhone' })).toBeVisible()
  await expect(page.getByText('Agregar a pantalla de inicio')).toBeVisible()
  await page.getByRole('button', { name: 'Ahora no, seguir en Safari' }).click()
  await expect(page.getByRole('button', { name: 'Entrar con Google' })).toBeVisible()
})

test('en escritorio no aparece la guía de instalación', async ({ page, isMobile }) => {
  test.skip(isMobile, 'solo en escritorio')
  await page.goto('./')
  await expect(page.getByRole('button', { name: 'Entrar con Google' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Instala la app en tu iPhone' })).toHaveCount(0)
})

test.describe('navegador interno de Instagram', () => {
  test.use({
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0',
  })
  test('pide abrir la página en Safari', async ({ page }) => {
    await page.goto('./')
    await expect(page.getByRole('heading', { name: 'Abre esta página en Safari' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Entrar con Google' })).toHaveCount(0)
  })
})

test('la app es instalable: manifest, íconos y service worker', async ({ page, request }) => {
  const manifest = await (await request.get('manifest.webmanifest')).json()
  expect(manifest).toMatchObject({ name: 'Family Tab', display: 'standalone', start_url: '/family-tab/', scope: '/family-tab/' })
  for (const icon of manifest.icons) {
    expect((await request.get(icon.src)).ok(), icon.src).toBe(true)
  }
  expect((await request.get('icons/apple-touch-icon.png')).ok()).toBe(true)

  await page.goto('./')
  const swReady = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready
    return reg.active?.scriptURL ?? null
  })
  expect(swReady).toContain('/family-tab/sw.js')
})

test('la página tiene las etiquetas para iPhone', async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute('content', 'yes')
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /viewport-fit=cover/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
})

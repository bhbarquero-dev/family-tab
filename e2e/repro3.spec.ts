import { expect, test, type Page } from '@playwright/test'
import { USERS, allow, resetEmulators } from './emulator'
import { addExpense, createGroup, signIn, tab, tap } from './helpers'

const log = async (page: Page, label: string) => {
  const info = await page.evaluate(() => ({
    hash: location.hash,
    vis: [...document.querySelectorAll('ion-header:not([collapse]) ion-title')].filter((e) => !e.closest('.ion-page-hidden')).map((e) => e.textContent),
    pages: [...document.querySelectorAll('.ion-page')].map((p) => p.className.replace(/\s+/g, ' ')),
  }))
  console.log(label, JSON.stringify(info))
}

for (const variant of ['back-during', 'back-after', 'two-quick-backs']) {
  test(`double ${variant}`, async ({ page, browserName, isMobile }) => {
    test.skip(browserName !== 'chromium' || !isMobile)
    await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true }))
    await resetEmulators(); await allow(USERS.ana); await signIn(page, USERS.ana)
    await createGroup(page, 'Familia')
    await addExpense(page, { title: 'Pan', amount: '1000' })
    await tap(page, /Pan/); await page.waitForTimeout(600)
    await log(page, 'antes')
    if (variant === 'two-quick-backs') {
      await page.evaluate(() => { history.back(); setTimeout(() => history.back(), 50) })
    } else {
      const cdp = await page.context().newCDPSession(page)
      const touch = (type: string, x: number) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: 400 }] })
      await touch('touchStart', 3)
      for (let x = 10; x <= 370; x += 10) { await touch('touchMove', x); await page.waitForTimeout(16) }
      if (variant === 'back-during') await page.evaluate(() => history.back())
      await touch('touchEnd', 370)
      if (variant === 'back-after') await page.evaluate(() => history.back())
    }
    await page.waitForTimeout(1200)
    await log(page, 'tras doble atrás')
    const g = page.getByRole('link', { name: /Familia/ }).filter({ visible: true }).first()
    if (await g.isVisible()) { await g.click(); await page.waitForTimeout(1200); await log(page, 'tras tocar grupo') }
    await expect(page.getByText('Pan', { exact: true }).filter({ visible: true })).toBeVisible()
  })
}

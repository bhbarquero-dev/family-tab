import { expect, test, type Page } from '@playwright/test'
import { USERS, allow, resetEmulators } from './emulator'
import { addExpense, createGroup, signIn, tab, tap } from './helpers'

async function swiper(page: Page) {
  const cdp = await page.context().newCDPSession(page)
  const touch = (type: string, x: number) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: 400 }] })
  return async (to = 370) => {
    await touch('touchStart', 3)
    for (let x = 10; x <= to; x += 10) { await touch('touchMove', x); await page.waitForTimeout(16) }
    await touch('touchEnd', to)
    await page.waitForTimeout(800)
  }
}

const log = async (page: Page, label: string) => {
  const info = await page.evaluate(() => ({
    hash: location.hash,
    pages: [...document.querySelectorAll('.ion-page')].map((p) => `${p.tagName}${p.classList.contains('ion-page-hidden') ? '[hidden]' : ''}${p.classList.contains('ion-page-invisible') ? '[invis]' : ''} ${(p.querySelector('h1')?.textContent ?? '').trim()}`),
  }))
  console.log(label, JSON.stringify(info, null, 1))
}

for (const scenario of ['lista', 'formulario', 'saldos']) {
  test(`repro ${scenario}`, async ({ page, isMobile, browserName }) => {
    test.skip(browserName !== 'chromium' || !isMobile)
    await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true }))
    await resetEmulators(); await allow(USERS.ana); await signIn(page, USERS.ana)
    await createGroup(page, 'Familia')
    await addExpense(page, { title: 'Pan', amount: '1000' })
    const swipe = await swiper(page)
    if (scenario === 'formulario') { await tap(page, /Pan/); await page.waitForTimeout(500) }
    if (scenario === 'saldos') { await tab(page, 'Saldos').click(); await page.waitForTimeout(500) }
    await log(page, 'antes')
    await swipe()
    await log(page, 'tras gesto 1')
    if (scenario === 'formulario') { await swipe(); await log(page, 'tras gesto 2') }
    if (!(await page.getByRole('heading', { name: 'Mis grupos' }).isVisible())) return
    await page.getByText('Familia').filter({ visible: true }).first().click()
    await page.waitForTimeout(1000)
    await log(page, 'tras tocar grupo')
    await expect(page).toHaveURL(/#\/g\/[^/]+\/gastos$/)
    await expect(page.getByText('Pan', { exact: true }).filter({ visible: true })).toBeVisible()
  })
}

import { expect, test, type Page } from '@playwright/test'
import { USERS, allow, resetEmulators } from './emulator'
import { addExpense, createGroup, signIn, tab, tap } from './helpers'

const log = async (page: Page, label: string) => {
  const info = await page.evaluate(() => ({
    hash: location.hash, len: history.length,
    vis: [...document.querySelectorAll('ion-header:not([collapse]) ion-title')].filter((e) => (e as HTMLElement).offsetParent && !e.closest('.ion-page-hidden')).map((e) => e.textContent),
    hidden: [...document.querySelectorAll('.ion-page')].map((p) => `${p.className.replace(/\s+/g, ' ')}`),
  }))
  console.log(label, JSON.stringify(info))
}

const flows: Record<string, (p: Page) => Promise<void>> = {
  form: async (p) => { await tap(p, /Pan/); await p.waitForTimeout(600) },
  saldos: async (p) => { await tab(p, 'Saldos').click(); await p.waitForTimeout(600) },
  saldosGastosForm: async (p) => { await tab(p, 'Saldos').click(); await p.waitForTimeout(600); await tab(p, 'Gastos').click(); await p.waitForTimeout(600); await tap(p, /Pan/); await p.waitForTimeout(600) },
}

for (const [name, flow] of Object.entries(flows)) {
  test(`back ${name}`, async ({ page }) => {
    await resetEmulators(); await allow(USERS.ana); await signIn(page, USERS.ana)
    await createGroup(page, 'Familia')
    await addExpense(page, { title: 'Pan', amount: '1000' })
    await flow(page)
    await log(page, 'antes')
    for (let i = 1; i <= 4; i++) {
      await page.evaluate(() => history.back()); await page.waitForTimeout(900)
      await log(page, `back ${i}`)
      if (await page.getByRole('heading', { name: 'Mis grupos' }).isVisible()) break
    }
    await page.getByRole('link', { name: /Familia/ }).filter({ visible: true }).first().click()
    await page.waitForTimeout(1200)
    await log(page, 'tras tocar grupo')
    await expect(page).toHaveURL(/#\/g\/[^/]+\/gastos$/)
    await expect(page.getByText('Pan', { exact: true }).filter({ visible: true })).toBeVisible()
  })
}

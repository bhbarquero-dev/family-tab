import { expect, test, type Page } from '@playwright/test'
import { USERS, allow, disallow, listDocuments, resetEmulators } from './emulator'

test.beforeEach(async () => {
  await resetEmulators()
  await allow(USERS.ana, USERS.luis)
})

/** En Safari de iPhone primero aparece la guía de instalación; se salta. */
async function openLogin(page: Page) {
  await page.goto('./')
  const skip = page.getByRole('button', { name: 'Ahora no, seguir en Safari' })
  const google = page.getByRole('button', { name: 'Entrar con Google' })
  await expect(skip.or(google)).toBeVisible()
  if (await skip.isVisible()) await skip.click()
  await expect(google).toBeVisible()
}

async function signIn(page: Page, email: string) {
  await openLogin(page)
  await page.getByLabel('Correo').fill(email)
  await page.getByRole('button', { name: 'Entrar como usuario de prueba' }).click()
}

test('un usuario permitido entra y se crea su perfil', async ({ page }) => {
  await signIn(page, USERS.ana)
  await expect(page.getByRole('heading', { name: 'Hola, ana' })).toBeVisible()
  await expect(page.getByText('Inicio de sesión correcto.')).toBeVisible()

  const users = await listDocuments('users')
  expect(users.map((u) => u.fields.name.stringValue)).toEqual(['ana'])
})

test('la sesión se mantiene al recargar y se puede cerrar', async ({ page }) => {
  await signIn(page, USERS.luis)
  await expect(page.getByRole('heading', { name: 'Hola, luis' })).toBeVisible()

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Hola, luis' })).toBeVisible()

  await page.getByRole('button', { name: 'Cerrar sesión' }).click()
  await expect(page.getByRole('button', { name: 'Entrar con Google' })).toBeVisible()
})

test('un correo fuera de la lista no tiene acceso', async ({ page }) => {
  await signIn(page, USERS.intruso)
  await expect(page.getByRole('heading', { name: 'Esta cuenta no tiene acceso' })).toBeVisible()
  await expect(page.getByText(USERS.intruso)).toBeVisible()
  expect(await listDocuments('users')).toEqual([]) // no se crea su perfil

  await page.getByRole('button', { name: 'Usar otra cuenta' }).click()
  await expect(page.getByRole('button', { name: 'Entrar con Google' })).toBeVisible()
})

test('quitar a alguien de la lista le corta el acceso al volver a abrir', async ({ page }) => {
  await signIn(page, USERS.ana)
  await expect(page.getByRole('heading', { name: 'Hola, ana' })).toBeVisible()

  await disallow(USERS.ana)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Esta cuenta no tiene acceso' })).toBeVisible()
})

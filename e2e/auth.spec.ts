import { expect, test } from '@playwright/test'
import { USERS, allow, disallow, listDocuments, resetEmulators } from './emulator'
import { signIn } from './helpers'

test.beforeEach(async () => {
  await resetEmulators()
  await allow(USERS.ana, USERS.luis)
})

test('un usuario permitido entra y se crea su perfil', async ({ page }) => {
  await signIn(page, USERS.ana)
  await expect(page.getByRole('heading', { name: 'Mis grupos' })).toBeVisible()

  const users = await listDocuments('users')
  expect(users.map((u) => u.fields.name.stringValue)).toEqual(['ana'])
})

test('la sesión se mantiene al recargar y se puede cerrar', async ({ page }) => {
  await signIn(page, USERS.luis)
  await expect(page.getByRole('heading', { name: 'Mis grupos' })).toBeVisible()

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Mis grupos' })).toBeVisible()

  await page.getByRole('link', { name: 'Mi perfil' }).or(page.getByRole('button', { name: 'Mi perfil' })).first().click()
  await expect(page.getByText(USERS.luis)).toBeVisible()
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
  await expect(page.getByRole('heading', { name: 'Mis grupos' })).toBeVisible()

  await disallow(USERS.ana)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Esta cuenta no tiene acceso' })).toBeVisible()
})

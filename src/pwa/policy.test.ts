import { describe, expect, it } from 'vitest'
import { AUTO_WINDOW_MS, isSafeToReload, shouldAutoUpdate } from './policy'

describe('isSafeToReload', () => {
  it('acepta las listas', () => {
    for (const h of ['', '#', '#/', '#/g/abc', '#/g/abc/', '#/g/abc/gastos', '#/g/abc/saldos'])
      expect(isSafeToReload(h), h).toBe(true)
  })
  it('rechaza formularios y pantallas con texto editable', () => {
    for (const h of [
      '#/perfil',
      '#/nuevo-grupo',
      '#/g/abc/gastos/ajustes',
      '#/g/abc/saldos/ajustes',
      '#/g/abc/gastos/nuevo',
      '#/g/abc/gastos/xyz',
      '#/g/abc/gastos/pago/xyz',
      '#/g/abc/saldos/pago/nuevo?from=a&to=b',
    ])
      expect(isSafeToReload(h), h).toBe(false)
  })
})

describe('shouldAutoUpdate', () => {
  const openedAt = 1_000_000
  it('se aplica sola justo después de abrir, en una lista', () => {
    expect(shouldAutoUpdate({ now: openedAt + 3000, openedAt, hash: '#/' })).toBe(true)
    expect(shouldAutoUpdate({ now: openedAt + AUTO_WINDOW_MS, openedAt, hash: '#/g/x/saldos' })).toBe(true)
  })
  it('no interrumpe a quien ya lleva un rato usando la app', () => {
    expect(shouldAutoUpdate({ now: openedAt + AUTO_WINDOW_MS + 1, openedAt, hash: '#/' })).toBe(false)
  })
  it('no recarga en medio de un formulario', () => {
    expect(shouldAutoUpdate({ now: openedAt + 1000, openedAt, hash: '#/g/x/gastos/nuevo' })).toBe(false)
  })
})

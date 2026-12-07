import { describe, expect, it } from 'vitest'
import { closedWithinTab } from './tabs'

describe('closedWithinTab', () => {
  it('volver a la lista de la misma pestaña cierra el formulario', () => {
    expect(closedWithinTab('#/g/abc/gastos/nuevo', '#/g/abc/gastos')).toBe(true)
    expect(closedWithinTab('#/g/abc/gastos/xyz', '#/g/abc/gastos')).toBe(true)
    expect(closedWithinTab('#/g/abc/saldos/pago/nuevo?from=a&to=b', '#/g/abc/saldos')).toBe(true)
    expect(closedWithinTab('#/g/abc/saldos/ajustes', '#/g/abc/saldos')).toBe(true)
  })
  it('cambiar de pestaña no lo cierra (se conserva lo escrito)', () => {
    expect(closedWithinTab('#/g/abc/gastos/nuevo', '#/g/abc/saldos')).toBe(false)
    expect(closedWithinTab('#/g/abc/saldos/pago/nuevo', '#/g/abc/gastos/ajustes')).toBe(false)
  })
})

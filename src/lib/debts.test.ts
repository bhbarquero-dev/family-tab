import { describe, expect, it } from 'vitest'
import { computeBalances, isSettledUp, simplifyDebts, splitByShares, type ExpenseLike } from './debts'

const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0)

describe('splitByShares', () => {
  it('reparte en partes iguales', () => {
    expect(splitByShares(9000, { ana: 1, luis: 1, pepe: 1 })).toEqual({ ana: 3000, luis: 3000, pepe: 3000 })
  })

  it('respeta las partes', () => {
    expect(splitByShares(9000, { ana: 2, luis: 1 })).toEqual({ ana: 6000, luis: 3000 })
  })

  it('el sobrante se reparte de forma determinista y la suma cuadra', () => {
    expect(splitByShares(100, { luis: 1, ana: 1, pepe: 1 })).toEqual({ ana: 34, luis: 33, pepe: 33 })
    expect(splitByShares(101, { luis: 1, ana: 1, pepe: 1 })).toEqual({ ana: 34, luis: 34, pepe: 33 })
  })

  it('siempre suma el total', () => {
    for (let amount = 1; amount < 500; amount += 7) {
      const parts = splitByShares(amount, { a: 3, b: 1, c: 2, d: 5 })
      expect(sum(parts)).toBe(amount)
    }
  })

  it('ignora partes en cero y no falla sin participantes', () => {
    expect(splitByShares(100, { ana: 0, luis: 1 })).toEqual({ luis: 100 })
    expect(splitByShares(100, {})).toEqual({})
  })
})

describe('computeBalances', () => {
  const e = (o: Partial<ExpenseLike>): ExpenseLike => ({
    amount: 9000,
    currency: 'CRC',
    paidBy: 'ana',
    shares: { ana: 1, luis: 1, pepe: 1 },
    ...o,
  })

  it('quien paga queda a favor; los demás deben su parte', () => {
    expect(computeBalances([e({})], [])).toEqual({ CRC: { ana: 6000, luis: -3000, pepe: -3000 } })
  })

  it('separa por moneda, sin convertir', () => {
    const b = computeBalances([e({}), e({ currency: 'USD', amount: 1000, paidBy: 'luis', shares: { ana: 1, luis: 1 } })], [])
    expect(b.CRC).toEqual({ ana: 6000, luis: -3000, pepe: -3000 })
    expect(b.USD).toEqual({ luis: 500, ana: -500 })
  })

  it('los pagos reducen las deudas', () => {
    const b = computeBalances([e({})], [{ from: 'luis', to: 'ana', amount: 3000, currency: 'CRC' }])
    expect(b.CRC).toEqual({ ana: 3000, luis: 0, pepe: -3000 })
  })

  it('ignora gastos y pagos borrados', () => {
    const b = computeBalances(
      [e({}), e({ deletedAt: new Date() })],
      [{ from: 'luis', to: 'ana', amount: 3000, currency: 'CRC', deletedAt: new Date() }],
    )
    expect(b.CRC).toEqual({ ana: 6000, luis: -3000, pepe: -3000 })
  })

  it('los saldos de cada moneda suman cero', () => {
    const b = computeBalances(
      [e({ amount: 100 }), e({ amount: 7777, paidBy: 'luis', shares: { ana: 2, pepe: 3 } })],
      [{ from: 'pepe', to: 'luis', amount: 50, currency: 'CRC' }],
    )
    expect(sum(b.CRC!)).toBe(0)
  })
})

describe('simplifyDebts', () => {
  it('sugiere los pagos mínimos', () => {
    expect(simplifyDebts({ ana: 6000, luis: -3000, pepe: -3000 })).toEqual([
      { from: 'luis', to: 'ana', amount: 3000 },
      { from: 'pepe', to: 'ana', amount: 3000 },
    ])
  })

  it('evita pagos en cadena', () => {
    // luis le debe a ana y pepe a luis → pepe le paga directo a ana
    expect(simplifyDebts({ ana: 100, luis: 0, pepe: -100 })).toEqual([{ from: 'pepe', to: 'ana', amount: 100 }])
  })

  it('después de pagar lo sugerido, todos quedan en cero', () => {
    const balances = { a: 500, b: -120, c: -380, d: 250, e: -250 }
    const left = { ...balances } as Record<string, number>
    for (const t of simplifyDebts(balances)) {
      left[t.from] += t.amount
      left[t.to] -= t.amount
    }
    expect(Object.values(left).every((v) => v === 0)).toBe(true)
  })

  it('sin deudas no sugiere nada', () => {
    expect(simplifyDebts({ ana: 0, luis: 0 })).toEqual([])
  })
})

describe('isSettledUp', () => {
  it('solo es cierto si el saldo es cero en todas las monedas', () => {
    expect(isSettledUp('ana', { CRC: { ana: 0 }, USD: { ana: 0 } })).toBe(true)
    expect(isSettledUp('ana', { CRC: { ana: 0 }, USD: { ana: -5 } })).toBe(false)
    expect(isSettledUp('pepe', { CRC: { ana: 5, luis: -5 } })).toBe(true)
  })
})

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

  it('cada parte se aleja menos de 1 de la parte exacta, y la suma cuadra', () => {
    const shares = { a: 3, b: 1, c: 2, d: 5 }
    const totalParts = 11
    for (let amount = 1; amount < 500; amount += 7) {
      const parts = splitByShares(amount, shares)
      expect(sum(parts)).toBe(amount)
      for (const [uid, part] of Object.entries(parts)) {
        expect(Math.abs(part - (amount * shares[uid as keyof typeof shares]) / totalParts)).toBeLessThan(1)
      }
    }
  })

  it('el resultado no depende del orden en que vienen las personas', () => {
    expect(splitByShares(100, { luis: 1, ana: 1, pepe: 1 })).toEqual(splitByShares(100, { pepe: 1, ana: 1, luis: 1 }))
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
    expect(b.CRC).toMatchObject({ ana: 3000, pepe: -3000 })
    expect(b.CRC!.luis ?? 0).toBe(0)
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
    const pagos = simplifyDebts({ ana: 6000, luis: -3000, pepe: -3000 })
    expect(pagos).toHaveLength(2)
    expect(pagos).toEqual(
      expect.arrayContaining([
        { from: 'luis', to: 'ana', amount: 3000 },
        { from: 'pepe', to: 'ana', amount: 3000 },
      ]),
    )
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

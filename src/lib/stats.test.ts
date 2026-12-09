import { describe, expect, it } from 'vitest'
import { percentChange, periodLabel, periodStats, shiftPeriod, trend, type StatExpense } from './stats'

let n = 0
// Cada gasto lleva su categoría puesta a mano: las estadísticas no dependen de las palabras clave.
const e = (category: string, amount: number, date: string, o: Partial<StatExpense> = {}): StatExpense => ({
  id: `e${n++}`,
  title: `Gasto ${n}`,
  category,
  amount,
  currency: 'CRC',
  paidBy: 'ana',
  shares: { ana: 1, luis: 1 },
  date: { toDate: () => new Date(`${date}T12:00:00`) },
  ...o,
})

const data = [
  e('super', 10000, '2026-12-02'),
  e('super', 4000, '2026-12-10', { paidBy: 'luis' }),
  e('transporte', 2000, '2026-12-05', { shares: { luis: 1 } }),
  e('otros', 1000, '2026-12-06'),
  e('comida', 6000, '2026-11-20'),
  e('viajes', 50, '2026-12-03', { currency: 'USD' }),
  e('super', 99999, '2026-12-03', { deletedAt: new Date() }),
]

describe('periodStats', () => {
  it('suma el mes por categoría y por persona, en una sola moneda y sin borrados', () => {
    const s = periodStats(data, 'CRC', { year: 2026, month: 11 })
    expect(s.total).toBe(17000)
    expect(s.count).toBe(4)
    expect(s.byCategory.map((c) => [c.id, c.total])).toEqual([
      ['super', 14000],
      ['transporte', 2000],
      ['otros', 1000],
    ])
    expect(s.byPerson).toEqual([
      { id: 'ana', paid: 13000, share: 7500 },
      { id: 'luis', paid: 4000, share: 9500 },
    ])
  })

  it('el año junta todos sus meses', () => {
    expect(periodStats(data, 'CRC', { year: 2026, month: null }).total).toBe(23000)
  })

  it('"Otros" va al final aunque sume más', () => {
    const s = periodStats([e('otros', 9000, '2026-12-01'), e('ocio', 100, '2026-12-01')], 'CRC', { year: 2026, month: 11 })
    expect(s.byCategory.map((c) => c.id)).toEqual(['ocio', 'otros'])
  })
})

describe('periodos', () => {
  it('cambia de año al moverse de mes', () => {
    expect(shiftPeriod({ year: 2026, month: 0 }, -1)).toEqual({ year: 2025, month: 11 })
    expect(shiftPeriod({ year: 2026, month: 11 }, 1)).toEqual({ year: 2027, month: 0 })
    expect(shiftPeriod({ year: 2026, month: null }, -1)).toEqual({ year: 2025, month: null })
  })
  it('nombres en español', () => {
    expect(periodLabel({ year: 2026, month: 11 })).toBe('diciembre de 2026')
    expect(periodLabel({ year: 2026, month: null })).toBe('2026')
  })
})

describe('trend', () => {
  it('mensual: los 6 meses que terminan en el elegido', () => {
    const t = trend(data, 'CRC', { year: 2026, month: 11 })
    expect(t).toHaveLength(6)
    expect(t[0].period).toEqual({ year: 2026, month: 6 })
    expect(t.slice(-2).map((x) => x.total)).toEqual([6000, 17000])
  })
  it('anual: los 12 meses del año', () => {
    expect(trend(data, 'CRC', { year: 2026, month: null })).toHaveLength(12)
  })
})

it('percentChange', () => {
  expect(percentChange(17000, 6000)).toBe(183)
  expect(percentChange(500, 1000)).toBe(-50)
  expect(percentChange(500, 0)).toBeNull()
})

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

describe('periodStats', () => {
  const dic = { year: 2026, month: 11 }

  it('suma solo los gastos del periodo', () => {
    const s = periodStats([e('super', 100, '2026-12-01'), e('super', 50, '2026-11-30')], 'CRC', dic)
    expect(s.total).toBe(100)
    expect(s.count).toBe(1)
  })

  it('solo cuenta la moneda pedida', () => {
    const s = periodStats([e('super', 100, '2026-12-01'), e('super', 7, '2026-12-01', { currency: 'USD' })], 'CRC', dic)
    expect(s.total).toBe(100)
  })

  it('no cuenta los gastos borrados', () => {
    const s = periodStats([e('super', 100, '2026-12-01'), e('super', 7, '2026-12-01', { deletedAt: new Date() })], 'CRC', dic)
    expect(s.total).toBe(100)
  })

  it('agrupa por categoría, de mayor a menor', () => {
    const s = periodStats(
      [e('ocio', 100, '2026-12-01'), e('super', 300, '2026-12-01'), e('ocio', 150, '2026-12-02')],
      'CRC',
      dic,
    )
    expect(s.byCategory.map((c) => [c.id, c.total])).toEqual([
      ['super', 300],
      ['ocio', 250],
    ])
  })

  it('"Otros" va al final aunque sume más', () => {
    const s = periodStats([e('otros', 9000, '2026-12-01'), e('ocio', 100, '2026-12-01')], 'CRC', dic)
    expect(s.byCategory.map((c) => c.id)).toEqual(['ocio', 'otros'])
  })

  it('por persona: lo que pagó y la parte que le tocó', () => {
    const s = periodStats([e('super', 1000, '2026-12-01', { paidBy: 'ana', shares: { ana: 1, luis: 3 } })], 'CRC', dic)
    expect(s.byPerson).toEqual(
      expect.arrayContaining([
        { id: 'ana', paid: 1000, share: 250 },
        { id: 'luis', paid: 0, share: 750 },
      ]),
    )
  })

  it('el año junta todos sus meses', () => {
    const s = periodStats([e('super', 100, '2026-01-15'), e('super', 50, '2026-12-01'), e('super', 9, '2025-12-31')], 'CRC', {
      year: 2026,
      month: null,
    })
    expect(s.total).toBe(150)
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
  it('mensual: los 6 meses que terminan en el elegido, con su total', () => {
    const t = trend([e('super', 600, '2026-11-20'), e('super', 1700, '2026-12-02')], 'CRC', { year: 2026, month: 11 })
    expect(t.map((x) => x.period)).toEqual([6, 7, 8, 9, 10, 11].map((month) => ({ year: 2026, month })))
    expect(t.slice(-2).map((x) => x.total)).toEqual([600, 1700])
  })
  it('anual: los 12 meses del año', () => {
    expect(trend([], 'CRC', { year: 2026, month: null })).toHaveLength(12)
  })
})

describe('percentChange', () => {
  it('da la diferencia en porcentaje entero', () => {
    expect(percentChange(150, 100)).toBe(50)
    expect(percentChange(50, 100)).toBe(-50)
    expect(percentChange(2, 3)).toBe(-33)
  })
  it('sin gastos antes no hay comparación', () => {
    expect(percentChange(500, 0)).toBeNull()
  })
})

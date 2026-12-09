import { describe, expect, it } from 'vitest'
import { computeBalances, simplifyDebts } from './debts'
import {
  amountInGroup,
  convertAmount,
  displayRate,
  formatRate,
  mostUsedCurrency,
  parseFrankfurter,
  parseHacienda,
  parseRate,
  rateBetween,
  rateFromDisplay,
  toGroupCurrency,
  todayInCostaRica,
  type Rates,
} from './fx'
import { periodStats } from './stats'

const RATES: Rates = { date: '2026-12-07', usdSell: 445.26, usdBuy: 438.12, eurCrc: 484.09, eurUsd: 1.0872 }

describe('rateBetween', () => {
  it('usa la venta del dólar y el euro del BCCR, en las dos direcciones', () => {
    expect(rateBetween(RATES, 'USD', 'CRC')).toBe(445.26)
    expect(rateBetween(RATES, 'CRC', 'USD')).toBeCloseTo(1 / 445.26)
    expect(rateBetween(RATES, 'EUR', 'CRC')).toBe(484.09)
    expect(rateBetween(RATES, 'EUR', 'USD')).toBe(1.0872)
    expect(rateBetween(RATES, 'USD', 'EUR')).toBeCloseTo(1 / 1.0872)
    expect(rateBetween(RATES, 'CRC', 'CRC')).toBe(1)
  })
})

describe('convertAmount', () => {
  it('ajusta los decimales de cada moneda y redondea', () => {
    expect(convertAmount(1000, 'USD', 'CRC', 445.26)).toBe(4453) // $10,00 → ₡4 453
    expect(convertAmount(10000, 'CRC', 'USD', 1 / 445.26)).toBe(2246) // ₡10 000 → $22,46
    expect(convertAmount(800, 'EUR', 'USD', 1.0872)).toBe(870) // €8,00 → $8,70
    expect(convertAmount(500, 'CRC', 'CRC', 1)).toBe(500)
  })

  it('nunca da cero', () => {
    expect(convertAmount(1, 'CRC', 'USD', 1 / 445.26)).toBe(1)
  })
})

describe('displayRate / rateFromDisplay', () => {
  it('siempre se muestra como 1 de la moneda fuerte', () => {
    expect(displayRate(445.26, 'USD', 'CRC')).toEqual({ strong: 'USD', weak: 'CRC', value: 445.26 })
    const back = displayRate(1 / 445.26, 'CRC', 'USD')
    expect(back.strong).toBe('USD')
    expect(back.value).toBeCloseTo(445.26)
    expect(rateFromDisplay(445.26, 'CRC', 'USD')).toBeCloseTo(1 / 445.26)
    expect(rateFromDisplay(445.26, 'USD', 'CRC')).toBe(445.26)
  })

  it('formato y lectura', () => {
    expect(formatRate(445.26)).toBe('445,26')
    expect(formatRate(1.0872)).toBe('1,0872')
    expect(parseRate('445,26')).toBe(445.26)
    expect(parseRate(' 445.26 ')).toBe(445.26)
    expect(parseRate('0')).toBeNull()
    expect(parseRate('abc')).toBeNull()
    expect(parseRate('1.234,5')).toBeNull()
  })
})

describe('toGroupCurrency', () => {
  const usd = { amount: 1000, currency: 'USD' as const, groupAmount: 4453 }
  it('usa el monto convertido; lo que no se puede convertir queda aparte', () => {
    expect(amountInGroup(usd, 'CRC')).toBe(4453)
    expect(amountInGroup({ amount: 500, currency: 'CRC' }, 'CRC')).toBe(500)
    expect(amountInGroup({ amount: 500, currency: 'USD' }, 'CRC')).toBeNull()
    expect(amountInGroup(usd, undefined)).toBeNull()
    expect(toGroupCurrency([usd, { amount: 500, currency: 'EUR' as const }], 'CRC')).toEqual([
      { amount: 4453, currency: 'CRC', groupAmount: 4453 },
      { amount: 500, currency: 'EUR' },
    ])
  })

  it('un grupo viejo sin moneda queda igual', () => {
    expect(toGroupCurrency([usd], undefined)).toEqual([usd])
  })

  it('saldos: una deuda en dólares pagada en colones queda en cero', () => {
    const expenses = toGroupCurrency(
      [{ amount: 2000, currency: 'USD' as const, groupAmount: 8905, paidBy: 'ana', shares: { ana: 1, luis: 1 } }],
      'CRC',
    )
    const settlements = toGroupCurrency([{ from: 'luis', to: 'ana', amount: 4452, currency: 'CRC' as const }], 'CRC')
    const b = computeBalances(expenses, settlements)
    expect(Object.keys(b)).toEqual(['CRC'])
    expect(simplifyDebts(b.CRC!)).toEqual([])
  })

  it('estadísticas: suma todo en la moneda del grupo', () => {
    const date = { toDate: () => new Date(2026, 11, 5) }
    const base = { title: 'X', paidBy: 'ana', shares: { ana: 1 }, date }
    const list = toGroupCurrency(
      [
        { ...base, id: 'a', amount: 1000, currency: 'USD' as const, groupAmount: 4453 },
        { ...base, id: 'b', amount: 5000, currency: 'CRC' as const },
      ],
      'CRC',
    )
    expect(periodStats(list, 'CRC', { year: 2026, month: 11 }).total).toBe(9453)
  })
})

describe('fuentes', () => {
  it('lee la respuesta de Hacienda', () => {
    const json = {
      dolar: { venta: { fecha: '2026-12-07', valor: 445.26 }, compra: { fecha: '2026-12-07', valor: 438.12 } },
      euro: { fecha: '2026-12-07', dolares: 1.0872, colones: 484.09 },
    }
    expect(parseHacienda(json)).toEqual(RATES)
    expect(parseHacienda({ dolar: { venta: { fecha: '2026-12-07', valor: 4 } } })).toBeNull()
    expect(parseHacienda('<html>')).toBeNull()
  })

  it('lee la respuesta de Frankfurter (respaldo)', () => {
    // Frankfurter da dólares por colón; la app usa colones por dólar.
    const r = parseFrankfurter(
      [{ date: '2026-12-07', base: 'CRC', quote: 'USD', rate: 1 / 500 }],
      [{ date: '2026-12-08', base: 'EUR', quote: 'USD', rate: 1.1 }],
    )!
    expect(r.date).toBe('2026-12-07') // la fecha es la del dólar
    expect(r.usdSell).toBeCloseTo(500)
    expect(r.usdBuy).toBe(r.usdSell) // no trae compra: se usa la venta
    expect(r.eurUsd).toBe(1.1)
    expect(r.eurCrc).toBeCloseTo(r.usdSell * r.eurUsd, 1) // el euro en colones pasa por el dólar
    expect(parseFrankfurter([], [])).toBeNull()
  })

  it('la fecha de hoy es la de Costa Rica', () => {
    // 8 dic 00:30 UTC = 7 dic 18:30 en Costa Rica
    expect(todayInCostaRica(new Date('2026-12-08T00:30:00Z'))).toBe('2026-12-07')
  })

  it('sugiere la moneda más usada', () => {
    expect(mostUsedCurrency([{ currency: 'USD' }, { currency: 'USD' }, { currency: 'CRC' }])).toBe('USD')
    expect(mostUsedCurrency([{ currency: 'USD', deletedAt: 1 }, { currency: 'CRC' }])).toBe('CRC')
    expect(mostUsedCurrency([])).toBe('CRC')
  })
})

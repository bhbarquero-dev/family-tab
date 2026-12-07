import { describe, expect, it } from 'vitest'
import { amountToInput, formatAmount, parseAmount } from './money'

describe('parseAmount', () => {
  it.each([
    ['12', 'USD', 1200],
    ['12,5', 'USD', 1250],
    ['12,50', 'USD', 1250],
    ['12.50', 'USD', 1250],
    ['1.234,56', 'USD', 123456],
    ['1,234.56', 'USD', 123456],
    ['1 234,56', 'USD', 123456],
    ['1.234', 'USD', 123400],
    ['$ 20', 'USD', 2000],
    ['0,01', 'EUR', 1],
    ['12000', 'CRC', 12000],
    ['12 000', 'CRC', 12000],
    ['12.000', 'CRC', 12000],
    ['12,000', 'CRC', 12000],
    ['1.250.000', 'CRC', 1250000],
    ['₡5000', 'CRC', 5000],
    ['12,505', 'CRC', 12505], // 3 dígitos tras la coma = miles
    ['12,505', 'USD', 1250500],
  ] as const)('%s %s → %d', (text, cur, expected) => {
    expect(parseAmount(text, cur)).toBe(expected)
  })

  it.each([
    ['', 'USD'],
    ['abc', 'USD'],
    ['0', 'USD'],
    ['0,00', 'USD'],
    ['-5', 'USD'],
    ['12,', 'USD'],
    ['1,2,3', 'USD'],
    ['12.34.5', 'USD'],
    ['1,234,56', 'USD'],
    ['12,5', 'CRC'], // colones sin decimales
    ['12,50', 'CRC'],
    ['99999999999999', 'CRC'],
  ] as const)('rechaza %j en %s', (text, cur) => {
    expect(parseAmount(text, cur)).toBeNull()
  })
})

describe('formatAmount', () => {
  it('formatea según la moneda', () => {
    expect(formatAmount(12000, 'CRC')).toBe('₡12 000')
    expect(formatAmount(1250, 'USD')).toBe('$12,50')
    expect(formatAmount(5, 'EUR')).toBe('€0,05')
  })
})

describe('amountToInput', () => {
  it('es reversible con parseAmount', () => {
    for (const [amount, cur] of [
      [1250, 'USD'],
      [1200, 'USD'],
      [7, 'EUR'],
      [12000, 'CRC'],
    ] as const) {
      expect(parseAmount(amountToInput(amount, cur), cur)).toBe(amount)
    }
    expect(amountToInput(1200, 'USD')).toBe('12')
    expect(amountToInput(1205, 'USD')).toBe('12,05')
  })
})

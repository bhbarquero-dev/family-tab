import { describe, expect, it } from 'vitest'
import { MAX_AMOUNT, amountToInput, formatAmount, lastUsedCurrency, parseAmount } from './money'

describe('parseAmount', () => {
  // Los montos se guardan como enteros en la unidad más chica (céntimos; colones enteros).
  it('pasa el monto a la unidad más chica de la moneda', () => {
    expect(parseAmount('12', 'USD')).toBe(1200)
    expect(parseAmount('12', 'CRC')).toBe(12)
  })

  it('acepta coma o punto como separador decimal, con 1 o 2 decimales', () => {
    for (const text of ['12,5', '12,50', '12.50', '12.5']) expect(parseAmount(text, 'USD'), text).toBe(1250)
    expect(parseAmount('0,01', 'EUR')).toBe(1)
  })

  it('acepta separadores de miles con punto, coma o espacio', () => {
    for (const text of ['1.234,56', '1,234.56', '1 234,56']) expect(parseAmount(text, 'USD'), text).toBe(123456)
    for (const text of ['12000', '12 000', '12.000', '12,000']) expect(parseAmount(text, 'CRC'), text).toBe(12000)
    expect(parseAmount('1.250.000', 'CRC')).toBe(1250000)
  })

  it('un separador seguido de 3 dígitos es de miles, no decimal', () => {
    expect(parseAmount('12,505', 'USD')).toBe(1250500)
    expect(parseAmount('1.234', 'USD')).toBe(123400)
  })

  it('ignora el símbolo de la moneda', () => {
    expect(parseAmount('$ 20', 'USD')).toBe(2000)
    expect(parseAmount('₡5000', 'CRC')).toBe(5000)
  })

  it('los colones van sin decimales', () => {
    expect(parseAmount('12,5', 'CRC')).toBeNull()
    expect(parseAmount('12,50', 'CRC')).toBeNull()
  })

  it('rechaza lo que no es un monto positivo', () => {
    for (const text of ['', 'abc', '0', '0,00', '-5']) expect(parseAmount(text, 'USD'), text).toBeNull()
  })

  it('rechaza separadores mal puestos o mezclados', () => {
    for (const text of ['12,', '1,2,3', '12.34.5', '1,234,56']) expect(parseAmount(text, 'USD'), text).toBeNull()
  })

  it('rechaza montos por encima del máximo', () => {
    expect(parseAmount(String(MAX_AMOUNT), 'CRC')).toBe(MAX_AMOUNT)
    expect(parseAmount(String(MAX_AMOUNT + 1), 'CRC')).toBeNull()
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

describe('lastUsedCurrency', () => {
  const at = (ms: number) => ({ toMillis: () => ms })
  it('sin gastos, colones', () => {
    expect(lastUsedCurrency([])).toBe('CRC')
  })
  it('toma la moneda del gasto más reciente', () => {
    expect(
      lastUsedCurrency([
        { currency: 'CRC', updatedAt: at(1) },
        { currency: 'USD', updatedAt: at(3) },
        { currency: 'EUR', updatedAt: at(2) },
      ]),
    ).toBe('USD')
  })
  it('ignora los borrados', () => {
    expect(
      lastUsedCurrency([
        { currency: 'CRC', updatedAt: at(1) },
        { currency: 'USD', updatedAt: at(3), deletedAt: at(4) },
      ]),
    ).toBe('CRC')
  })
  it('un gasto sin enviar cuenta como el más nuevo, aunque su hora estimada sea menor', () => {
    expect(
      lastUsedCurrency([
        { currency: 'CRC', updatedAt: at(1003) },
        { currency: 'USD', updatedAt: at(1000), pending: true },
      ]),
    ).toBe('USD')
    expect(
      lastUsedCurrency([
        { currency: 'EUR', updatedAt: null },
        { currency: 'USD', updatedAt: at(9) },
      ]),
    ).toBe('EUR')
  })
})

// Monedas y montos. Los montos se guardan siempre como enteros en la unidad
// mínima de cada moneda (colones enteros, centavos de dólar o de euro).

export const CURRENCIES = ['CRC', 'USD', 'EUR'] as const
export type Currency = (typeof CURRENCIES)[number]

export const CURRENCY_INFO: Record<Currency, { decimals: number; symbol: string; name: string }> = {
  CRC: { decimals: 0, symbol: '₡', name: 'Colones' },
  USD: { decimals: 2, symbol: '$', name: 'Dólares' },
  EUR: { decimals: 2, symbol: '€', name: 'Euros' },
}

export function isCurrency(value: unknown): value is Currency {
  return typeof value === 'string' && (CURRENCIES as readonly string[]).includes(value)
}

const formatters = new Map<Currency, Intl.NumberFormat>()

/** 1250 USD → "$12,50"; 12000 CRC → "₡12 000". */
export function formatAmount(amount: number, currency: Currency): string {
  let f = formatters.get(currency)
  if (!f) {
    const d = CURRENCY_INFO[currency].decimals
    f = new Intl.NumberFormat('es-CR', {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    })
    formatters.set(currency, f)
  }
  return f.format(amount / 10 ** CURRENCY_INFO[currency].decimals)
}

/** Monto guardado → texto para editar en el formulario (1250 USD → "12,50"). */
export function amountToInput(amount: number, currency: Currency): string {
  const d = CURRENCY_INFO[currency].decimals
  if (d === 0) return String(amount)
  const whole = Math.floor(amount / 10 ** d)
  const frac = String(amount % 10 ** d).padStart(d, '0')
  return frac === '0'.repeat(d) ? String(whole) : `${whole},${frac}`
}

export const MAX_AMOUNT = 1_000_000_000_000

/**
 * Texto escrito por la persona → monto entero, o null si no es válido.
 * Acepta coma o punto como separador decimal (el teclado de iOS en español usa coma)
 * y separadores de miles con punto, coma o espacio:
 *   "12,50" "12.50" "1.234,56" "1,234.56" "12 000" "12.000" (CRC) → válidos.
 * Un separador seguido de 1 o 2 dígitos al final es decimal; seguido de 3 es de miles.
 */
export function parseAmount(text: string, currency: Currency): number | null {
  const decimals = CURRENCY_INFO[currency].decimals
  const s = text.replace(/[\s ₡$€]/g, '')
  if (!/^\d[\d.,]*$/.test(s) || /[.,]$/.test(s)) return null

  let intPart = s
  let fracPart = ''
  const lastSep = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','))
  if (lastSep !== -1 && s.length - lastSep - 1 <= 2) {
    if (decimals === 0) return null // los colones van sin decimales
    intPart = s.slice(0, lastSep)
    fracPart = s.slice(lastSep + 1)
  }
  // Lo que queda a la izquierda solo puede tener separadores de miles bien puestos.
  if (/[.,]/.test(intPart) && !/^\d{1,3}([.,]\d{3})+$/.test(intPart)) return null
  // No mezclar: si el decimal es coma, los miles no pueden ser coma (y viceversa).
  if (fracPart && intPart.includes(s[lastSep])) return null

  const whole = Number(intPart.replace(/[.,]/g, ''))
  const frac = Number(fracPart.padEnd(decimals, '0') || '0')
  const amount = whole * 10 ** decimals + frac
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > MAX_AMOUNT) return null
  return amount
}

/**
 * Moneda con la que empieza un gasto nuevo: la del gasto guardado más
 * recientemente en el grupo. Sin gastos, colones.
 *
 * Los que aún no llegan al servidor cuentan como los más nuevos: su hora es una
 * estimación local redondeada al segundo y podría quedar "antes" del anterior.
 */
export function lastUsedCurrency(
  items: { currency: Currency; updatedAt: { toMillis(): number } | null; pending?: boolean; deletedAt?: unknown }[],
): Currency {
  let best: { currency: Currency; rank: [number, number] } | null = null
  for (const e of items) {
    if (e.deletedAt) continue
    const rank: [number, number] = [e.pending ? 1 : 0, e.updatedAt?.toMillis() ?? Infinity]
    if (!best || rank[0] > best.rank[0] || (rank[0] === best.rank[0] && rank[1] >= best.rank[1])) {
      best = { currency: e.currency, rank }
    }
  }
  return best?.currency ?? 'CRC'
}

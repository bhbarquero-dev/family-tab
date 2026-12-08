// Tipos de cambio y conversión a la moneda del grupo. Funciones puras, sin Firebase.
//
// Cada gasto o pago en otra moneda guarda:
//   rate        = unidades de la moneda del grupo por 1 unidad de la moneda original
//                 (grupo en colones, gasto en dólares → 445,26)
//   groupAmount = monto en la unidad mínima de la moneda del grupo (entero)
// Así lo anotado no cambia aunque el tipo de cambio cambie después.
import { CURRENCY_INFO, type Currency } from './money'

/** Tipos del día según el BCCR (venta del dólar). */
export type Rates = {
  /** Día del tipo de cambio ("2026-12-07"), según la fuente. */
  date: string
  /** Colones por dólar, venta (lo que se usa para convertir). */
  usdSell: number
  /** Colones por dólar, compra (solo informativo). */
  usdBuy: number
  /** Colones por euro. */
  eurCrc: number
  /** Dólares por euro. */
  eurUsd: number
}

export type RateSource = 'bccr' | 'manual'

/** Tipo de cambio aplicado a un gasto o pago. */
export type AppliedRate = { rate: number; source: RateSource; date: string }

/** Rangos razonables (los mismos que exigen las reglas de Firestore). */
export const RATE_LIMITS = {
  usdSell: [300, 1000],
  usdBuy: [300, 1000],
  eurCrc: [300, 1200],
  eurUsd: [0.5, 2],
} as const

export function validRates(r: Rates): boolean {
  return (Object.keys(RATE_LIMITS) as (keyof typeof RATE_LIMITS)[]).every((k) => {
    const v = r[k]
    return typeof v === 'number' && Number.isFinite(v) && v >= RATE_LIMITS[k][0] && v <= RATE_LIMITS[k][1]
  })
}

// Orden de "fuerza": el tipo de cambio se muestra siempre como 1 de la más fuerte = X de la otra.
const STRENGTH: Record<Currency, number> = { EUR: 3, USD: 2, CRC: 1 }

/** Cuántas unidades de `quote` vale 1 unidad de `base` (base más fuerte que quote). */
function strongToWeak(rates: Rates, base: Currency, quote: Currency): number {
  if (base === 'USD' && quote === 'CRC') return rates.usdSell
  if (base === 'EUR' && quote === 'CRC') return rates.eurCrc
  if (base === 'EUR' && quote === 'USD') return rates.eurUsd
  throw new Error(`Par no soportado: ${base}/${quote}`)
}

/** Unidades de `to` por 1 unidad de `from`, con los tipos del día. */
export function rateBetween(rates: Rates, from: Currency, to: Currency): number {
  if (from === to) return 1
  return STRENGTH[from] > STRENGTH[to] ? strongToWeak(rates, from, to) : 1 / strongToWeak(rates, to, from)
}

/**
 * Para mostrar y editar: el número "1 [fuerte] = X [débil]" que entiende la gente
 * (445,26 colones por dólar), sea cual sea la dirección de la conversión.
 */
export function displayRate(rate: number, from: Currency, to: Currency): { strong: Currency; weak: Currency; value: number } {
  return STRENGTH[from] > STRENGTH[to] ? { strong: from, weak: to, value: rate } : { strong: to, weak: from, value: 1 / rate }
}

/** Lo contrario de displayRate: lo que escribió la persona → rate guardado. */
export function rateFromDisplay(value: number, from: Currency, to: Currency): number {
  return STRENGTH[from] > STRENGTH[to] ? value : 1 / value
}

/**
 * Monto en la moneda original (unidad mínima) → monto en la moneda del grupo (unidad mínima).
 * Nunca da 0: un monto mínimo sigue siendo un gasto.
 */
export function convertAmount(amount: number, from: Currency, to: Currency, rate: number): number {
  if (from === to) return amount
  const factor = 10 ** (CURRENCY_INFO[to].decimals - CURRENCY_INFO[from].decimals)
  return Math.max(1, Math.round(amount * rate * factor))
}

/** "445,26" para mostrar un tipo de cambio (hasta 4 decimales si es menor que 10). */
export function formatRate(value: number): string {
  return new Intl.NumberFormat('es-CR', { maximumFractionDigits: value < 10 ? 4 : 2 }).format(value)
}

/** Texto escrito ("445,26" o "445.26") → número válido, o null. */
export function parseRate(text: string): number | null {
  const s = text.trim().replace(/\s/g, '').replace(',', '.')
  if (!/^\d+(\.\d+)?$/.test(s)) return null
  const v = Number(s)
  return v > 0 && v < 1_000_000 ? v : null
}

type Convertible = {
  amount: number
  currency: Currency
  groupAmount?: number
}

/**
 * Monto en la moneda del grupo, o null si no se puede (grupo sin moneda, o un
 * gasto en otra moneda sin convertir, por ejemplo de una versión vieja de la app).
 */
export function amountInGroup(e: Convertible, groupCurrency: Currency | undefined): number | null {
  if (!groupCurrency) return null
  if (e.currency === groupCurrency) return e.amount
  return typeof e.groupAmount === 'number' ? e.groupAmount : null
}

/**
 * Pasa gastos o pagos a la moneda del grupo para sumarlos (saldos, estadísticas).
 * Lo que no se puede convertir queda en su moneda original: se ve aparte en vez de perderse.
 */
export function toGroupCurrency<T extends Convertible>(items: T[], groupCurrency: Currency | undefined): T[] {
  if (!groupCurrency) return items
  return items.map((e) => {
    const a = amountInGroup(e, groupCurrency)
    return a === null || e.currency === groupCurrency ? e : { ...e, amount: a, currency: groupCurrency }
  })
}

/** Moneda más usada (para sugerirla al elegir la moneda de un grupo viejo). */
export function mostUsedCurrency(items: { currency: Currency; deletedAt?: unknown }[]): Currency {
  const count = new Map<Currency, number>()
  for (const e of items) if (!e.deletedAt) count.set(e.currency, (count.get(e.currency) ?? 0) + 1)
  let best: Currency = 'CRC'
  let n = 0
  for (const [c, k] of count) if (k > n) [best, n] = [c, k]
  return best
}

/** Respuesta de https://api.hacienda.go.cr/indicadores/tc → Rates, o null si no tiene la forma esperada. */
export function parseHacienda(json: unknown): Rates | null {
  const j = json as {
    dolar?: { venta?: { fecha?: unknown; valor?: unknown }; compra?: { valor?: unknown } }
    euro?: { colones?: unknown; dolares?: unknown }
  }
  const date = j?.dolar?.venta?.fecha
  const r = {
    date: typeof date === 'string' ? date.slice(0, 10) : '',
    usdSell: Number(j?.dolar?.venta?.valor),
    usdBuy: Number(j?.dolar?.compra?.valor),
    eurCrc: Number(j?.euro?.colones),
    eurUsd: Number(j?.euro?.dolares),
  }
  return /^\d{4}-\d{2}-\d{2}$/.test(r.date) && validRates(r) ? r : null
}

/**
 * Respaldo: Frankfurter. Colones por dólar del proveedor BCCR y dólares por euro.
 * No da compra/venta por separado: se usa el mismo valor para las dos.
 */
export function parseFrankfurter(bccr: unknown, eur: unknown): Rates | null {
  const list = (x: unknown) => (Array.isArray(x) ? (x as { date?: string; quote?: string; rate?: number }[]) : [])
  const usd = list(bccr).find((x) => x.quote === 'USD') // base CRC: dólares por colón
  const eurUsdRow = list(eur).find((x) => x.quote === 'USD') // base EUR: dólares por euro
  if (!usd?.rate || !eurUsdRow?.rate || typeof usd.date !== 'string') return null
  const usdSell = Math.round((1 / usd.rate) * 100) / 100
  const r = {
    date: usd.date.slice(0, 10),
    usdSell,
    usdBuy: usdSell,
    eurUsd: eurUsdRow.rate,
    eurCrc: Math.round(usdSell * eurUsdRow.rate * 100) / 100,
  }
  return /^\d{4}-\d{2}-\d{2}$/.test(r.date) && validRates(r) ? r : null
}

/** "2026-12-07" en Costa Rica (la fecha del tipo de cambio del día). */
export function todayInCostaRica(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Costa_Rica' }).format(now)
}

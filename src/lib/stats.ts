// Estadísticas de un grupo por mes o por año, en una moneda.
// Solo cuentan los gastos: los pagos entre personas no son gasto nuevo.
import { categoryOf, type CategoryId } from './categories'
import { splitByShares, type Shares } from './debts'
import type { Currency } from './money'

export type StatExpense = {
  id: string
  title: string
  amount: number
  currency: Currency
  paidBy: string
  shares: Shares
  category?: unknown
  date: { toDate(): Date }
  deletedAt?: unknown
}

/** Un mes (month 0–11) o un año entero (month null). */
export type Period = { year: number; month: number | null }

export const sameKind = (p: Period, month: boolean): Period =>
  month ? { year: p.year, month: p.month ?? new Date().getMonth() } : { year: p.year, month: null }

export function shiftPeriod(p: Period, delta: number): Period {
  if (p.month === null) return { year: p.year + delta, month: null }
  const m = p.year * 12 + p.month + delta
  return { year: Math.floor(m / 12), month: ((m % 12) + 12) % 12 }
}

export function inPeriod(d: Date, p: Period): boolean {
  return d.getFullYear() === p.year && (p.month === null || d.getMonth() === p.month)
}

export function periodOf(d: Date, month: boolean): Period {
  return { year: d.getFullYear(), month: month ? d.getMonth() : null }
}

export const samePeriod = (a: Period, b: Period) => a.year === b.year && a.month === b.month

const monthLong = new Intl.DateTimeFormat('es-CR', { month: 'long' })
const monthShort = new Intl.DateTimeFormat('es-CR', { month: 'short' })

/** "diciembre de 2026" / "2026". */
export function periodLabel(p: Period): string {
  if (p.month === null) return String(p.year)
  return `${monthLong.format(new Date(p.year, p.month, 1))} de ${p.year}`
}

/** "noviembre" / "2025" (para "más que noviembre"). */
export function periodShortLabel(p: Period): string {
  return p.month === null ? String(p.year) : monthLong.format(new Date(p.year, p.month, 1))
}

/** "dic" (sin punto). */
export function monthAbbrev(month: number): string {
  return monthShort.format(new Date(2026, month, 1)).replace('.', '')
}

export type CategoryTotal = { id: CategoryId; total: number; items: StatExpense[] }
export type PersonTotal = { id: string; paid: number; share: number }

export type PeriodStats = {
  total: number
  count: number
  byCategory: CategoryTotal[]
  byPerson: PersonTotal[]
}

export function live(expenses: StatExpense[], currency: Currency): StatExpense[] {
  return expenses.filter((e) => !e.deletedAt && e.currency === currency)
}

export function periodTotal(expenses: StatExpense[], currency: Currency, p: Period): number {
  return live(expenses, currency)
    .filter((e) => inPeriod(e.date.toDate(), p))
    .reduce((s, e) => s + e.amount, 0)
}

export function periodStats(expenses: StatExpense[], currency: Currency, p: Period): PeriodStats {
  const items = live(expenses, currency)
    .filter((e) => inPeriod(e.date.toDate(), p))
    .sort((a, b) => b.date.toDate().getTime() - a.date.toDate().getTime())
  const cats = new Map<CategoryId, CategoryTotal>()
  const people = new Map<string, PersonTotal>()
  const person = (id: string) => {
    let x = people.get(id)
    if (!x) people.set(id, (x = { id, paid: 0, share: 0 }))
    return x
  }
  let total = 0
  for (const e of items) {
    total += e.amount
    const id = categoryOf(e)
    let c = cats.get(id)
    if (!c) cats.set(id, (c = { id, total: 0, items: [] }))
    c.total += e.amount
    c.items.push(e)
    person(e.paidBy).paid += e.amount
    for (const [uid, part] of Object.entries(splitByShares(e.amount, e.shares))) person(uid).share += part
  }
  return {
    total,
    count: items.length,
    // De mayor a menor; "Otros" siempre al final.
    byCategory: [...cats.values()].sort(
      (a, b) => Number(a.id === 'otros') - Number(b.id === 'otros') || b.total - a.total,
    ),
    byPerson: [...people.values()].sort((a, b) => b.paid - a.paid || b.share - a.share),
  }
}

/**
 * Tendencia: en vista mensual, los 6 meses que terminan en el elegido; en vista
 * anual, los 12 meses de ese año.
 */
export function trend(expenses: StatExpense[], currency: Currency, p: Period): { period: Period; total: number }[] {
  const months: Period[] =
    p.month === null
      ? Array.from({ length: 12 }, (_, m) => ({ year: p.year, month: m }))
      : Array.from({ length: 6 }, (_, i) => shiftPeriod(p, i - 5))
  return months.map((m) => ({ period: m, total: periodTotal(expenses, currency, m) }))
}

/** Diferencia con el periodo anterior: "+20 %", null si antes no hubo gastos. */
export function percentChange(now: number, before: number): number | null {
  if (before === 0) return null
  return Math.round(((now - before) / before) * 100)
}

// Cálculo de saldos y deudas. Funciones puras, sin Firebase.
import type { Currency } from './money'

export type Shares = Record<string, number> // uid → partes (enteros ≥ 1)

export type ExpenseLike = {
  amount: number
  currency: Currency
  paidBy: string
  shares: Shares
  deletedAt?: unknown
}

export type SettlementLike = {
  from: string
  to: string
  amount: number
  currency: Currency
  deletedAt?: unknown
}

/** Saldo por persona: positivo = le deben, negativo = debe. */
export type Balances = Record<string, number>

export type Transfer = { from: string; to: string; amount: number }

/**
 * Reparte un monto entero según las partes de cada persona.
 * La suma siempre es exactamente `amount`: las unidades sobrantes del redondeo
 * se reparten de a una, en orden de uid, para que el resultado sea siempre el mismo.
 */
export function splitByShares(amount: number, shares: Shares): Record<string, number> {
  const people = Object.keys(shares)
    .filter((uid) => shares[uid] > 0)
    .sort()
  const totalParts = people.reduce((sum, uid) => sum + shares[uid], 0)
  const result: Record<string, number> = {}
  if (totalParts === 0) return result

  let assigned = 0
  for (const uid of people) {
    result[uid] = Math.floor((amount * shares[uid]) / totalParts)
    assigned += result[uid]
  }
  let remainder = amount - assigned
  for (let i = 0; remainder > 0; i = (i + 1) % people.length, remainder--) {
    result[people[i]] += 1
  }
  return result
}

/** Saldos separados por moneda. Ignora lo borrado. */
export function computeBalances(
  expenses: ExpenseLike[],
  settlements: SettlementLike[],
): Partial<Record<Currency, Balances>> {
  const byCurrency: Partial<Record<Currency, Balances>> = {}
  const add = (currency: Currency, uid: string, delta: number) => {
    const b = (byCurrency[currency] ??= {})
    b[uid] = (b[uid] ?? 0) + delta
  }

  for (const e of expenses) {
    if (e.deletedAt) continue
    add(e.currency, e.paidBy, e.amount)
    for (const [uid, owed] of Object.entries(splitByShares(e.amount, e.shares))) {
      add(e.currency, uid, -owed)
    }
  }
  for (const s of settlements) {
    if (s.deletedAt) continue
    add(s.currency, s.from, s.amount) // quien paga deja de deber
    add(s.currency, s.to, -s.amount) // quien recibe deja de esperar ese dinero
  }
  return byCurrency
}

/**
 * Lista mínima de pagos para dejar todos los saldos en cero.
 * Algoritmo: el que más debe le paga al que más le deben, hasta terminar.
 */
export function simplifyDebts(balances: Balances): Transfer[] {
  const debtors = Object.entries(balances)
    .filter(([, b]) => b < 0)
    .map(([uid, b]) => ({ uid, amount: -b }))
  const creditors = Object.entries(balances)
    .filter(([, b]) => b > 0)
    .map(([uid, b]) => ({ uid, amount: b }))
  const byAmount = (a: { uid: string; amount: number }, b: { uid: string; amount: number }) =>
    b.amount - a.amount || a.uid.localeCompare(b.uid)

  const transfers: Transfer[] = []
  while (debtors.length && creditors.length) {
    debtors.sort(byAmount)
    creditors.sort(byAmount)
    const d = debtors[0]
    const c = creditors[0]
    const amount = Math.min(d.amount, c.amount)
    transfers.push({ from: d.uid, to: c.uid, amount })
    d.amount -= amount
    c.amount -= amount
    if (d.amount === 0) debtors.shift()
    if (c.amount === 0) creditors.shift()
  }
  return transfers
}

/** ¿Esta persona tiene saldo cero en todas las monedas? */
export function isSettledUp(uid: string, balances: Partial<Record<Currency, Balances>>): boolean {
  return Object.values(balances).every((b) => !b?.[uid])
}

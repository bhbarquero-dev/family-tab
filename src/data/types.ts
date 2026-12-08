import type { Timestamp } from 'firebase/firestore'
import type { Shares } from '../lib/debts'
import type { CategoryId } from '../lib/categories'
import type { RateSource } from '../lib/fx'
import type { Currency } from '../lib/money'

export type UserProfile = { id: string; name: string; photoURL?: string | null }

export type Group = {
  id: string
  name: string
  /** Obsoleto: los grupos ya no limitan las monedas. Solo existe en grupos viejos. */
  currencies?: Currency[]
  /** Moneda del grupo: todo se suma en ella. Los grupos viejos no la tienen hasta que alguien la elige. */
  currency?: Currency
  memberIds: string[]
  createdBy: string
}

type Audit = {
  date: Timestamp
  createdBy: string
  updatedBy: string
  updatedAt: Timestamp | null // null mientras está pendiente de guardarse
  deletedAt?: Timestamp | null
  pending: boolean // true si aún no llegó al servidor (sin conexión)
}

/** Solo si la moneda es distinta a la del grupo (ver src/lib/fx.ts). */
export type Conversion = {
  /** Unidades de la moneda del grupo por 1 de la moneda original. */
  rate?: number
  /** Monto en la moneda del grupo (unidad mínima). */
  groupAmount?: number
  rateSource?: RateSource
  /** Día del tipo de cambio ("2026-12-07"). */
  rateDate?: string
}

export type Expense = Audit & Conversion & {
  id: string
  kind: 'expense'
  title: string
  amount: number
  currency: Currency
  paidBy: string
  shares: Shares
  /** Solo si una persona corrigió la categoría adivinada por el nombre. */
  category?: CategoryId
}

export type Settlement = Audit & Conversion & {
  id: string
  kind: 'settlement'
  from: string
  to: string
  amount: number
  currency: Currency
}

export type Entry = Expense | Settlement

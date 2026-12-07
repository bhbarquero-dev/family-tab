import type { Timestamp } from 'firebase/firestore'
import type { Shares } from '../lib/debts'
import type { CategoryId } from '../lib/categories'
import type { Currency } from '../lib/money'

export type UserProfile = { id: string; name: string; photoURL?: string | null }

export type Group = {
  id: string
  name: string
  /** Obsoleto: los grupos ya no limitan las monedas. Solo existe en grupos viejos. */
  currencies?: Currency[]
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

export type Expense = Audit & {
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

export type Settlement = Audit & {
  id: string
  kind: 'settlement'
  from: string
  to: string
  amount: number
  currency: Currency
}

export type Entry = Expense | Settlement

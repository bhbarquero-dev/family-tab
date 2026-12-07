// Escrituras en Firestore.
//
// Importante: con caché local, Firestore aplica el cambio en pantalla al instante,
// pero la promesa no se resuelve hasta que el servidor lo confirma (y sin conexión
// puede tardar horas). Por eso las pantallas NO esperan estas promesas para avanzar:
// llaman a `save(...)`, que solo muestra un error si el servidor rechaza el cambio.
import {
  Timestamp,
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore'
import { auth, db } from '../firebase/app'
import type { CategoryId } from '../lib/categories'
import type { Shares } from '../lib/debts'
import type { Currency } from '../lib/money'

let onError: (message: string) => void = (m) => console.error(m)
export function setSaveErrorHandler(fn: (message: string) => void) {
  onError = fn
}

/** Lanza la escritura sin esperar; avisa si falla. */
function save(p: Promise<unknown>) {
  p.catch((err) => {
    console.error(err)
    onError('No se pudo guardar el cambio. Revisa la conexión e inténtalo de nuevo.')
  })
}

function me(): string {
  const uid = auth.currentUser?.uid
  if (!uid) throw new Error('Sin sesión')
  return uid
}

/** "2026-12-07" → Timestamp al mediodía local (evita saltos de día por zona horaria). */
export function dateFromInput(value: string): Timestamp {
  const [y, m, d] = value.split('-').map(Number)
  return Timestamp.fromDate(new Date(y, m - 1, d, 12))
}
export function dateToInput(ts: Timestamp | Date): string {
  const d = ts instanceof Date ? ts : ts.toDate()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// ---------- Perfil ----------

export function updateMyName(name: string) {
  save(updateDoc(doc(db, 'users', me()), { name: name.trim(), updatedAt: serverTimestamp() }))
}

// ---------- Grupos ----------

export function createGroup(name: string, memberIds: string[]): string {
  const uid = me()
  const ref = doc(collection(db, 'groups'))
  save(
    setDoc(ref, {
      name: name.trim(),
      memberIds: Array.from(new Set([uid, ...memberIds])),
      createdBy: uid,
      createdAt: serverTimestamp(),
    }),
  )
  return ref.id
}

export function renameGroup(gid: string, name: string) {
  save(updateDoc(doc(db, 'groups', gid), { name: name.trim() }))
}

export function addMember(gid: string, uid: string) {
  save(updateDoc(doc(db, 'groups', gid), { memberIds: arrayUnion(uid) }))
}

export function leaveGroup(gid: string, memberIds: string[]) {
  const uid = me()
  save(updateDoc(doc(db, 'groups', gid), { memberIds: memberIds.filter((m) => m !== uid) }))
}

export function deleteGroup(gid: string) {
  save(deleteDoc(doc(db, 'groups', gid)))
}

// ---------- Gastos y pagos ----------

export type ExpenseInput = {
  title: string
  amount: number
  currency: Currency
  paidBy: string
  shares: Shares
  date: Timestamp
  /** Categoría elegida a mano; null = automática (por el nombre). */
  category: CategoryId | null
}

export type SettlementInput = { from: string; to: string; amount: number; currency: Currency; date: Timestamp }

function stamp(isNew: boolean) {
  const uid = me()
  return { ...(isNew ? { createdBy: uid } : {}), updatedBy: uid, updatedAt: serverTimestamp() }
}

/**
 * El campo `category` solo existe si alguien corrigió la categoría: los gastos con
 * categoría automática no lo llevan, así que al mejorar las palabras clave se
 * recategorizan solos (también los viejos).
 */
export function saveExpense(gid: string, { category, ...input }: ExpenseInput, id?: string) {
  const col = collection(db, 'groups', gid, 'expenses')
  const data = { ...input, title: input.title.trim() }
  if (id) {
    save(updateDoc(doc(col, id), { ...data, category: category ?? deleteField(), ...stamp(false) }))
  } else {
    save(setDoc(doc(col), { ...data, ...(category ? { category } : {}), ...stamp(true) }))
  }
}

export function saveSettlement(gid: string, input: SettlementInput, id?: string) {
  const col = collection(db, 'groups', gid, 'settlements')
  if (id) save(updateDoc(doc(col, id), { ...input, ...stamp(false) }))
  else save(setDoc(doc(col), { ...input, ...stamp(true) }))
}

/** Borrado lógico (se puede deshacer). */
export function setDeleted(gid: string, kind: 'expense' | 'settlement', id: string, deleted: boolean) {
  const path = kind === 'expense' ? 'expenses' : 'settlements'
  save(
    updateDoc(doc(db, 'groups', gid, path, id), {
      deletedAt: deleted ? serverTimestamp() : null,
      ...stamp(false),
    }),
  )
}

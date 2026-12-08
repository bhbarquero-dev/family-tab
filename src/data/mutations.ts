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
  writeBatch,
} from 'firebase/firestore'
import { auth, db } from '../firebase/app'
import type { CategoryId } from '../lib/categories'
import type { Shares } from '../lib/debts'
import { convertAmount, rateBetween, type AppliedRate, type Rates } from '../lib/fx'
import type { Currency } from '../lib/money'
import type { Entry } from './types'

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
/** Hoy en la hora local, en el formato del campo de fecha (AAAA-MM-DD). */
export const todayInput = () => dateToInput(new Date())

/**
 * Error de la fecha elegida, o null si sirve. No se aceptan fechas futuras, salvo
 * que sea la misma que ya tenía un registro viejo (así se puede editar igual).
 */
export function dateError(value: string, existing?: Timestamp): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Elige una fecha.'
  if (value > todayInput() && !(existing && value === dateToInput(existing))) return 'La fecha no puede ser futura.'
  return null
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

export function createGroup(name: string, memberIds: string[], currency: Currency): string {
  const uid = me()
  const ref = doc(collection(db, 'groups'))
  save(
    setDoc(ref, {
      name: name.trim(),
      currency,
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

/**
 * Elige la moneda de un grupo. Los gastos y pagos en otras monedas se convierten
 * todos con el mismo tipo de cambio (el de hoy): así lo que ya estaba saldado en
 * dólares sigue saldado en colones. La moneda del grupo se escribe al final, en el
 * último lote: si algo se corta a medias, el grupo sigue sin moneda y se puede repetir.
 */
export async function setGroupCurrency(gid: string, currency: Currency, entries: Entry[], rates: Rates | null) {
  const uid = me()
  const foreign = entries.filter((e) => e.currency !== currency)
  if (foreign.length && !rates) throw new Error('Sin tipo de cambio')
  const writes = foreign.map((e) => {
    const rate = rateBetween(rates!, e.currency, currency)
    return {
      ref: doc(db, 'groups', gid, e.kind === 'expense' ? 'expenses' : 'settlements', e.id),
      data: {
        rate,
        groupAmount: convertAmount(e.amount, e.currency, currency, rate),
        rateSource: 'bccr',
        rateDate: rates!.date,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      },
    }
  })
  const LOT = 400 // máximo de Firestore: 500 escrituras por lote
  for (let i = 0; i === 0 || i < writes.length; i += LOT) {
    const batch = writeBatch(db)
    const lot = writes.slice(i, i + LOT)
    for (const w of lot) batch.update(w.ref, w.data)
    if (i + LOT >= writes.length) batch.update(doc(db, 'groups', gid), { currency })
    await batch.commit()
  }
}

export function deleteGroup(gid: string) {
  save(deleteDoc(doc(db, 'groups', gid)))
}

// ---------- Gastos y pagos ----------

/** Conversión a la moneda del grupo; null si el gasto ya está en esa moneda. */
export type ConversionInput = (AppliedRate & { groupAmount: number }) | null

export type ExpenseInput = {
  title: string
  amount: number
  currency: Currency
  conversion: ConversionInput
  paidBy: string
  shares: Shares
  date: Timestamp
  /** Categoría elegida a mano; null = automática (por el nombre). */
  category: CategoryId | null
}

export type SettlementInput = {
  from: string
  to: string
  amount: number
  currency: Currency
  conversion: ConversionInput
  date: Timestamp
}

/** Campos de conversión: se agregan, o se quitan si el gasto quedó en la moneda del grupo. */
function conversionFields(c: ConversionInput, isNew: boolean) {
  if (c) return { rate: c.rate, groupAmount: c.groupAmount, rateSource: c.source, rateDate: c.date }
  if (isNew) return {}
  return { rate: deleteField(), groupAmount: deleteField(), rateSource: deleteField(), rateDate: deleteField() }
}

function stamp(isNew: boolean) {
  const uid = me()
  return { ...(isNew ? { createdBy: uid } : {}), updatedBy: uid, updatedAt: serverTimestamp() }
}

/**
 * El campo `category` solo existe si alguien corrigió la categoría: los gastos con
 * categoría automática no lo llevan, así que al mejorar las palabras clave se
 * recategorizan solos (también los viejos).
 */
export function saveExpense(gid: string, { category, conversion, ...input }: ExpenseInput, id?: string) {
  const col = collection(db, 'groups', gid, 'expenses')
  const data = { ...input, title: input.title.trim(), ...conversionFields(conversion, !id) }
  if (id) {
    save(updateDoc(doc(col, id), { ...data, category: category ?? deleteField(), ...stamp(false) }))
  } else {
    save(setDoc(doc(col), { ...data, ...(category ? { category } : {}), ...stamp(true) }))
  }
}

export function saveSettlement(gid: string, { conversion, ...input }: SettlementInput, id?: string) {
  const col = collection(db, 'groups', gid, 'settlements')
  const data = { ...input, ...conversionFields(conversion, !id) }
  if (id) save(updateDoc(doc(col, id), { ...data, ...stamp(false) }))
  else save(setDoc(doc(col), { ...data, ...stamp(true) }))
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

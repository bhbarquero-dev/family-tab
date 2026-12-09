// Lectura en tiempo real de Firestore. Cada hook se suscribe y se limpia solo.
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  type DocumentData,
  type DocumentSnapshot,
  type FirestoreError,
  type Query,
  type QueryDocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore'
import { useEffect, useMemo, useState } from 'react'
import { db } from '../firebase/app'
import type { Expense, Group, Settlement, UserProfile } from './types'

/**
 * Se suscribe y, si el servidor responde "sin permiso", reintenta unos segundos.
 * Pasa justo después de crear un grupo: la pantalla del grupo se abre antes de
 * que el servidor confirme que el grupo existe, y las reglas aún no lo encuentran.
 */
function subscribeWithRetry(
  subscribe: (onError: (err: FirestoreError) => void) => Unsubscribe,
  giveUp: (err: FirestoreError) => void,
): Unsubscribe {
  let attempt = 0
  let unsub: Unsubscribe = () => {}
  let timer: number | undefined
  let stopped = false
  const start = () => {
    unsub = subscribe((err) => {
      if (stopped) return
      if (err.code === 'permission-denied' && attempt < 6) {
        attempt++
        timer = window.setTimeout(start, 400 * attempt)
      } else {
        giveUp(err)
      }
    })
  }
  start()
  return () => {
    stopped = true
    window.clearTimeout(timer)
    unsub()
  }
}

/** `fromCache`: los datos vienen solo de la copia local (el servidor aún no respondió). */
export type Loadable<T> = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: T; fromCache?: boolean }

function useQuery<T>(q: Query | null, map: (d: QueryDocumentSnapshot) => T, key: string): Loadable<T[]> {
  const [state, setState] = useState<{ key: string; value: Loadable<T[]> }>({ key, value: { status: 'loading' } })
  useEffect(() => {
    if (!q) return
    return subscribeWithRetry(
      (onError) =>
        onSnapshot(
          q,
          { includeMetadataChanges: true },
          (snap) => setState({ key, value: { status: 'ready', data: snap.docs.map(map), fromCache: snap.metadata.fromCache } }),
          onError,
        ),
      (err) => {
        console.error('Error al leer %s:', key, err)
        setState({ key, value: { status: 'error' } })
      },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return state.key === key ? state.value : { status: 'loading' }
}

function useDoc<T>(
  path: string | null,
  map: (d: DocumentSnapshot<DocumentData>) => T | null,
): Loadable<T | null> {
  const key = path ?? ''
  const [state, setState] = useState<{ key: string; value: Loadable<T | null> }>({ key, value: { status: 'loading' } })
  useEffect(() => {
    if (!path) return
    return subscribeWithRetry(
      (onError) =>
        onSnapshot(
          doc(db, path),
          (snap) => setState({ key: path, value: { status: 'ready', data: snap.exists() ? map(snap) : null } }),
          onError,
        ),
      // Sin permiso (tras reintentar) = no es miembro o el grupo no existe.
      (err) => {
        console.error('Error al leer %s:', path, err)
        setState({ key: path, value: err.code === 'permission-denied' ? { status: 'ready', data: null } : { status: 'error' } })
      },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path])
  return state.key === key ? state.value : { status: 'loading' }
}

const toGroup = (d: DocumentSnapshot<DocumentData>): Group => ({ id: d.id, ...(d.data() as Omit<Group, 'id'>) })

export function useMyGroups(uid: string) {
  const q = useMemo(() => query(collection(db, 'groups'), where('memberIds', 'array-contains', uid)), [uid])
  return useQuery(q, toGroup, `groups:${uid}`)
}

export function useGroup(gid: string) {
  return useDoc(`groups/${gid}`, toGroup)
}

export function useUsers() {
  const q = useMemo(() => collection(db, 'users'), [])
  return useQuery(q, (d): UserProfile => ({ id: d.id, ...(d.data() as Omit<UserProfile, 'id'>) }), 'users')
}

function audit(d: QueryDocumentSnapshot) {
  const data = d.data({ serverTimestamps: 'estimate' })
  return { ...data, id: d.id, pending: d.metadata.hasPendingWrites }
}

export function useExpenses(gid: string) {
  const q = useMemo(() => collection(db, 'groups', gid, 'expenses'), [gid])
  return useQuery(q, (d) => ({ ...audit(d), kind: 'expense' }) as Expense, `expenses:${gid}`)
}

export function useSettlements(gid: string) {
  const q = useMemo(() => collection(db, 'groups', gid, 'settlements'), [gid])
  return useQuery(q, (d) => ({ ...audit(d), kind: 'settlement' }) as Settlement, `settlements:${gid}`)
}

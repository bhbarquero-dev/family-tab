import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { useAuth } from '../../auth/context'
import { Screen } from '../../components/Screen'
import { LoadError, Loading, NotFound } from '../../components/States'
import { useExpenses, useGroup, useSettlements, useUsers } from '../../data/hooks'
import type { Entry, Expense, Group, Settlement } from '../../data/types'
import { computeBalances } from '../../lib/debts'
import { toGroupCurrency } from '../../lib/fx'

export type GroupData = {
  me: string
  group: Group
  expenses: Expense[]
  settlements: Settlement[]
  /** Gastos y pagos vigentes, del más reciente al más antiguo. */
  entries: Entry[]
  balances: ReturnType<typeof computeBalances>
  name: (uid: string) => string
  members: { id: string; name: string }[]
}

const Ctx = createContext<GroupData | null>(null)

/** Datos del grupo de la pantalla actual. Solo dentro de <GroupScreen>. */
// eslint-disable-next-line react-refresh/only-export-components
export function useGroupData(): GroupData {
  const data = useContext(Ctx)
  if (!data) throw new Error('useGroupData fuera de GroupScreen')
  return data
}

type Props = {
  /** Título fijo; si no se da, es el nombre del grupo. */
  title?: string
  back: { to: string; label: string; parent?: boolean }
  /** Botones arriba a la derecha. */
  right?: ReactNode
  children: ReactNode
}

/**
 * Pantalla de un grupo: carga el grupo de la ruta (/…/:gid/…) y entrega los datos
 * al contenido. La <Screen> (IonPage) es siempre la misma mientras carga: Ionic
 * anima esa página y, si se reemplazara por otra, la nueva quedaría invisible.
 * Cada pantalla se suscribe por su cuenta (Ionic mantiene montadas las anteriores);
 * el SDK de Firestore comparte las consultas iguales.
 */
export function GroupScreen({ title, back, right, children }: Props) {
  const { gid = '' } = useParams()
  const { state } = useAuth()
  const me = state.status === 'allowed' ? state.user.uid : ''

  const group = useGroup(gid)
  const users = useUsers()
  const expenses = useExpenses(gid)
  const settlements = useSettlements(gid)

  const data = useMemo<GroupData | null>(() => {
    if (group.status !== 'ready' || !group.data) return null
    if (users.status !== 'ready' || expenses.status !== 'ready' || settlements.status !== 'ready') return null
    const names = new Map(users.data.map((u) => [u.id, u.name]))
    const name = (uid: string) => names.get(uid) ?? 'Persona sin nombre'
    const entries: Entry[] = [...expenses.data, ...settlements.data]
      .filter((e) => !e.deletedAt)
      .sort(
        (a, b) =>
          b.date.toMillis() - a.date.toMillis() || (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0),
      )
    return {
      me,
      group: group.data,
      expenses: expenses.data,
      settlements: settlements.data,
      entries,
      // En la moneda del grupo (los grupos viejos sin moneda siguen separados por moneda).
      balances: computeBalances(
        toGroupCurrency(expenses.data, group.data.currency),
        toGroupCurrency(settlements.data, group.data.currency),
      ),
      name,
      members: group.data.memberIds
        .map((id) => ({ id, name: name(id) }))
        .sort((a, b) => (a.id === me ? -1 : b.id === me ? 1 : a.name.localeCompare(b.name))),
    }
  }, [group, users, expenses, settlements, me])

  const missing = group.status === 'ready' && !group.data
  const failed = [group, users, expenses, settlements].some((x) => x.status === 'error')

  return (
    <Screen title={title ?? data?.group.name ?? ''} back={back} right={right}>
      {missing ? (
        <NotFound what="Este grupo no existe o ya no eres parte de él." />
      ) : failed ? (
        <LoadError />
      ) : !data ? (
        <Loading />
      ) : (
        <Ctx.Provider value={data}>{children}</Ctx.Provider>
      )}
    </Screen>
  )
}

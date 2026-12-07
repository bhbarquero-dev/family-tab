import { useMemo } from 'react'
import { NavLink, Outlet, useMatch, useOutletContext, useParams } from 'react-router-dom'
import { useAuth } from '../../auth/context'
import { Header } from '../../components/Header'
import { LoadError, Loading, NotFound } from '../../components/States'
import { useExpenses, useGroup, useSettlements, useUsers } from '../../data/hooks'
import type { Entry, Expense, Group, Settlement } from '../../data/types'
import { computeBalances } from '../../lib/debts'

export type GroupData = {
  me: string
  group: Group
  expenses: Expense[]
  settlements: Settlement[]
  /** Gastos y pagos vivos, del más reciente al más antiguo. */
  entries: Entry[]
  balances: ReturnType<typeof computeBalances>
  /** Nombre a mostrar; "Tú" para uno mismo si `you` es true. */
  name: (uid: string, you?: boolean) => string
  members: { id: string; name: string }[]
}

// eslint-disable-next-line react-refresh/only-export-components
export const useGroupData = () => useOutletContext<GroupData>()

const tabs = [
  { to: 'gastos', label: 'Gastos', icon: '🧾' },
  { to: 'saldos', label: 'Saldos', icon: '⚖️' },
  { to: 'grupo', label: 'Grupo', icon: '👥' },
]

export function GroupLayout() {
  const { gid = '' } = useParams()
  const { state } = useAuth()
  const me = state.status === 'allowed' ? state.user.uid : ''

  const group = useGroup(gid)
  const users = useUsers()
  const expenses = useExpenses(gid)
  const settlements = useSettlements(gid)
  const onTab = useMatch('/g/:gid/:tab')

  const data = useMemo<GroupData | null>(() => {
    if (group.status !== 'ready' || !group.data) return null
    if (users.status !== 'ready' || expenses.status !== 'ready' || settlements.status !== 'ready') return null
    const names = new Map(users.data.map((u) => [u.id, u.name]))
    const name = (uid: string, you = false) => (you && uid === me ? 'Tú' : (names.get(uid) ?? 'Persona sin nombre'))
    const entries: Entry[] = [...expenses.data, ...settlements.data]
      .filter((e) => !e.deletedAt)
      .sort((a, b) => b.date.toMillis() - a.date.toMillis() || (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0))
    return {
      me,
      group: group.data,
      expenses: expenses.data,
      settlements: settlements.data,
      entries,
      balances: computeBalances(expenses.data, settlements.data),
      name,
      members: group.data.memberIds
        .map((id) => ({ id, name: name(id) }))
        .sort((a, b) => (a.id === me ? -1 : b.id === me ? 1 : a.name.localeCompare(b.name))),
    }
  }, [group, users, expenses, settlements, me])

  if (group.status === 'ready' && !group.data) return <NotFound what="Este grupo no existe o ya no eres parte de él." />
  if ([group, users, expenses, settlements].some((x) => x.status === 'error')) {
    return (
      <main className="screen">
        <LoadError />
      </main>
    )
  }
  if (!data) {
    return (
      <main className="screen">
        <Loading />
      </main>
    )
  }

  // Los formularios ocupan toda la pantalla, sin pestañas.
  if (!onTab) return <Outlet context={data} />

  return (
    <div className="with-tabs">
      <main className="screen">
        <Header title={data.group.name} back={{ to: '/', label: 'Mis grupos' }} />
        <Outlet context={data} />
      </main>
      <nav className="tabbar" aria-label="Secciones del grupo">
        {tabs.map((t) => (
          <NavLink key={t.to} to={`/g/${gid}/${t.to}`} className="tab">
            <span className="tab-icon" aria-hidden="true">
              {t.icon}
            </span>
            {t.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

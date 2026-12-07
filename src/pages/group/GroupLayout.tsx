import { useMemo } from 'react'
import { Outlet, useMatch, useOutletContext, useParams } from 'react-router-dom'
import { Tabbar, TabbarLink } from 'konsta/react'
import { useAuth } from '../../auth/context'
import { PeopleIcon, ReceiptIcon, ScaleIcon } from '../../components/icons'
import { Screen } from '../../components/Screen'
import { LoadError, Loading, NotFound } from '../../components/States'
import { useExpenses, useGroup, useSettlements, useUsers } from '../../data/hooks'
import type { Entry, Expense, Group, Settlement } from '../../data/types'
import { computeBalances } from '../../lib/debts'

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

// eslint-disable-next-line react-refresh/only-export-components
export const useGroupData = () => useOutletContext<GroupData>()

const tabs = [
  { to: 'gastos', label: 'Gastos', Icon: ReceiptIcon },
  { to: 'saldos', label: 'Saldos', Icon: ScaleIcon },
  { to: 'grupo', label: 'Grupo', Icon: PeopleIcon },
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
  const activeTab = onTab?.params.tab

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
      balances: computeBalances(expenses.data, settlements.data),
      name,
      members: group.data.memberIds
        .map((id) => ({ id, name: name(id) }))
        .sort((a, b) => (a.id === me ? -1 : b.id === me ? 1 : a.name.localeCompare(b.name))),
    }
  }, [group, users, expenses, settlements, me])

  if (group.status === 'ready' && !group.data) return <NotFound what="Este grupo no existe o ya no eres parte de él." />

  const failed = [group, users, expenses, settlements].some((x) => x.status === 'error')
  if (failed || !data) {
    return (
      <Screen title="" back={{ to: '/', label: 'Mis grupos' }}>
        {failed ? <LoadError /> : <Loading />}
      </Screen>
    )
  }

  // Los formularios ocupan toda la pantalla, sin pestañas.
  if (!onTab) return <Outlet context={data} />

  return (
    <Screen
      title={data.group.name}
      back={{ to: '/', label: 'Mis grupos' }}
      bottom={
        <nav aria-label="Secciones del grupo">
          <Tabbar labels icons className="fixed bottom-0 left-0">
            {tabs.map(({ to, label, Icon }) => (
              <TabbarLink
                key={to}
                active={activeTab === to}
                linkProps={{ href: `#/g/${gid}/${to}` }}
                aria-current={activeTab === to ? 'page' : undefined}
                icon={<Icon />}
                label={label}
              />
            ))}
          </Tabbar>
        </nav>
      }
    >
      <Outlet context={data} />
    </Screen>
  )
}

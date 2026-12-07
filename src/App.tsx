import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { App as KonstaApp, Block, Button, Page, Preloader } from 'konsta/react'
import { useAuth } from './auth/context'
import { SaveErrorProvider } from './components/SaveError'
import { Groups } from './pages/Groups'
import { BalancesTab } from './pages/group/BalancesTab'
import { ExpenseForm } from './pages/group/ExpenseForm'
import { ExpensesTab } from './pages/group/ExpensesTab'
import { GroupLayout } from './pages/group/GroupLayout'
import { GroupTab } from './pages/group/GroupTab'
import { SettlementForm } from './pages/group/SettlementForm'
import { Login } from './pages/Login'
import { NewGroup } from './pages/NewGroup'
import { NoAccess } from './pages/NoAccess'
import { Profile } from './pages/Profile'
import { t } from './strings'

function Gate() {
  const { state, recheck, signOut } = useAuth()
  switch (state.status) {
    case 'loading':
      return (
        <Page>
          <div className="flex min-h-full items-center justify-center" aria-busy="true" aria-label={t.loading}>
            <Preloader />
          </div>
        </Page>
      )
    case 'signedOut':
      return <Login />
    case 'denied':
      return <NoAccess email={state.user.email ?? ''} />
    case 'error':
      return (
        <Page>
          <main className="content flex min-h-full flex-col justify-center gap-3 py-10">
            <Block strong inset className="!text-red-700" role="alert">
              {state.message}
            </Block>
            <div className="mx-4 space-y-3">
              <Button large rounded onClick={recheck}>
                {t.retry}
              </Button>
              <Button large rounded clear onClick={signOut}>
                {t.signOut}
              </Button>
            </div>
          </main>
        </Page>
      )
    case 'allowed':
      return (
        <Routes>
          <Route path="/" element={<Groups />} />
          <Route path="/perfil" element={<Profile />} />
          <Route path="/nuevo-grupo" element={<NewGroup />} />
          <Route path="/g/:gid" element={<GroupLayout />}>
            <Route index element={<Navigate to="gastos" replace />} />
            <Route path="gastos" element={<ExpensesTab />} />
            <Route path="saldos" element={<BalancesTab />} />
            <Route path="grupo" element={<GroupTab />} />
            <Route path="gasto/nuevo" element={<ExpenseForm />} />
            <Route path="gasto/:eid" element={<ExpenseForm key="edit" />} />
            <Route path="pago/nuevo" element={<SettlementForm />} />
            <Route path="pago/:sid" element={<SettlementForm key="edit" />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )
  }
}

export function App() {
  return (
    <KonstaApp theme="ios" safeAreas>
      <HashRouter>
        <SaveErrorProvider>
          <Gate />
        </SaveErrorProvider>
      </HashRouter>
    </KonstaApp>
  )
}

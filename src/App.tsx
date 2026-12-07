import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/context'
import { OfflineBanner } from './components/OfflineBanner'
import { ToastProvider } from './components/Toast'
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
        <main className="screen center" aria-busy="true">
          <p className="lead">{t.loading}</p>
        </main>
      )
    case 'signedOut':
      return <Login />
    case 'denied':
      return <NoAccess email={state.user.email ?? ''} />
    case 'error':
      return (
        <main className="screen center">
          <p className="error" role="alert">
            {state.message}
          </p>
          <button type="button" className="btn btn-primary" onClick={recheck}>
            {t.retry}
          </button>
          <button type="button" className="btn btn-secondary" onClick={signOut}>
            {t.signOut}
          </button>
        </main>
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
    <HashRouter>
      <ToastProvider>
        <OfflineBanner />
        <Gate />
      </ToastProvider>
    </HashRouter>
  )
}

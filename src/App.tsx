import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/context'
import { OfflineBanner } from './components/OfflineBanner'
import { Home } from './pages/Home'
import { Login } from './pages/Login'
import { NoAccess } from './pages/NoAccess'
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
          <Route path="/" element={<Home user={state.user} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )
  }
}

export function App() {
  return (
    <HashRouter>
      <OfflineBanner />
      <Gate />
    </HashRouter>
  )
}

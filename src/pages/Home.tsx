import type { User } from 'firebase/auth'
import { useAuth } from '../auth/context'
import { isStandalone } from '../platform'
import { t } from '../strings'

// Pantalla provisional para validar el inicio de sesión en el iPhone.
// En la siguiente entrega aquí irá "Mis grupos".
export function Home({ user }: { user: User }) {
  const { signOut } = useAuth()
  const name = user.displayName?.split(' ')[0] ?? user.email ?? ''
  return (
    <main className="screen">
      <header className="topbar">
        <h1>{t.home.hello(name)}</h1>
      </header>
      <section className="card success" role="status">
        <p>
          <strong>{t.home.loginOk}</strong>
        </p>
        <p>{user.email}</p>
        <p className="muted">{t.home.mode(isStandalone())}</p>
      </section>
      <p>{t.home.comingSoon}</p>
      <button type="button" className="btn btn-secondary" onClick={signOut}>
        {t.signOut}
      </button>
    </main>
  )
}

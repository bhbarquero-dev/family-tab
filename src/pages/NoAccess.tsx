import { useAuth } from '../auth/context'
import { t } from '../strings'

export function NoAccess({ email }: { email: string }) {
  const { signOut } = useAuth()
  return (
    <main className="screen center">
      <section className="card warning" role="alert">
        <h1>{t.noAccessTitle}</h1>
        <p>{t.noAccessBody(email)}</p>
      </section>
      <button type="button" className="btn btn-primary" onClick={signOut}>
        {t.useOtherAccount}
      </button>
    </main>
  )
}

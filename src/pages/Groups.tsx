import { Link } from 'react-router-dom'
import { useAuth } from '../auth/context'
import { Header } from '../components/Header'
import { LoadError, Loading } from '../components/States'
import { useMyGroups } from '../data/hooks'
import { CURRENCY_INFO } from '../lib/money'

export function Groups() {
  const { state } = useAuth()
  const uid = state.status === 'allowed' ? state.user.uid : ''
  const groups = useMyGroups(uid)

  return (
    <main className="screen">
      <Header
        title="Mis grupos"
        action={
          <Link className="btn btn-link" to="/perfil">
            Mi perfil
          </Link>
        }
      />
      {groups.status === 'loading' && <Loading />}
      {groups.status === 'error' && <LoadError />}
      {groups.status === 'ready' && (
        <>
          {groups.data.length === 0 ? (
            <section className="card empty">
              <p>
                <strong>Aún no tienes grupos.</strong>
              </p>
              <p>Crea uno para empezar a anotar gastos, por ejemplo "Casa" o "Paseo a la playa".</p>
            </section>
          ) : (
            <ul className="group-list">
              {[...groups.data]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((g) => (
                  <li key={g.id}>
                    <Link className="group-card" to={`/g/${g.id}/gastos`}>
                      <span className="group-name">{g.name}</span>
                      <span className="muted">
                        {g.memberIds.length} {g.memberIds.length === 1 ? 'persona' : 'personas'} ·{' '}
                        {g.currencies.map((c) => CURRENCY_INFO[c].symbol).join(' ')}
                      </span>
                      <span className="chevron" aria-hidden="true">
                        ›
                      </span>
                    </Link>
                  </li>
                ))}
            </ul>
          )}
          <Link className="btn btn-primary" to="/nuevo-grupo">
            <span aria-hidden="true">＋</span> Crear grupo
          </Link>
        </>
      )}
    </main>
  )
}

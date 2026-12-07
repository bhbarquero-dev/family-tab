import { Link } from 'react-router-dom'

export function Loading() {
  return (
    <p className="lead center-text" aria-busy="true">
      Cargando…
    </p>
  )
}

export function LoadError() {
  return (
    <p className="error" role="alert">
      No se pudieron cargar los datos. Revisa la conexión y vuelve a abrir la app.
    </p>
  )
}

export function NotFound({ what }: { what: string }) {
  return (
    <main className="screen center">
      <p className="lead">{what}</p>
      <Link className="btn btn-primary" to="/">
        Ir a mis grupos
      </Link>
    </main>
  )
}

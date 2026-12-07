import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

/** Barra superior con botón "atrás" claro (con texto, no solo flecha). */
export function Header({ title, back, action }: { title: string; back?: { to: string; label: string }; action?: ReactNode }) {
  return (
    <header className="header">
      {back && (
        <Link className="back-link" to={back.to}>
          <span aria-hidden="true">‹</span> {back.label}
        </Link>
      )}
      <div className="header-row">
        <h1>{title}</h1>
        {action}
      </div>
    </header>
  )
}

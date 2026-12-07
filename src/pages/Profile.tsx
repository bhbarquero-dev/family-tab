import { useState, type FormEvent } from 'react'
import { useAuth } from '../auth/context'
import { Header } from '../components/Header'
import { useToast } from '../components/Toast'
import { useUsers } from '../data/hooks'
import { updateMyName } from '../data/mutations'
import { isStandalone } from '../platform'

export function Profile() {
  const { state, signOut } = useAuth()
  const user = state.status === 'allowed' ? state.user : null
  const users = useUsers()
  const toast = useToast()
  const current = users.status === 'ready' ? users.data.find((u) => u.id === user?.uid)?.name : undefined
  // null = la persona aún no ha escrito nada; se muestra el nombre guardado.
  const [typed, setTyped] = useState<string | null>(null)
  const name = typed ?? current ?? ''

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return toast('Escribe un nombre.', { kind: 'error' })
    updateMyName(name)
    toast('Nombre guardado.')
  }

  return (
    <main className="screen">
      <Header title="Mi perfil" back={{ to: '/', label: 'Mis grupos' }} />
      <form className="card form" onSubmit={submit}>
        <label htmlFor="nickname">¿Cómo te llaman en la familia?</label>
        <input
          id="nickname"
          value={name}
          maxLength={40}
          placeholder="Ejemplo: Mamá"
          onChange={(e) => setTyped(e.target.value)}
        />
        <p className="muted small">Este nombre es el que ven los demás en los gastos.</p>
        <button type="submit" className="btn btn-primary" disabled={!name.trim() || name.trim() === current}>
          Guardar nombre
        </button>
      </form>

      <section className="card">
        <p>
          Entraste como <strong>{user?.email}</strong>
        </p>
        <p className="muted small">{isStandalone() ? 'Usando la app instalada.' : 'Usando el navegador.'}</p>
        <button type="button" className="btn btn-secondary" onClick={signOut}>
          Cerrar sesión
        </button>
      </section>
    </main>
  )
}

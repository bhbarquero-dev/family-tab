import { useState, type FormEvent } from 'react'
import { signInAsTestUser } from '../firebase/app'

/** Panel de login simulado. Solo se muestra con emuladores (desarrollo y CI). */
export function DevSignIn() {
  const [email, setEmail] = useState('ana@example.com')
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      await signInAsTestUser(email.trim().toLowerCase(), email.split('@')[0])
    } catch (err) {
      setError(String(err))
    }
  }

  return (
    <form className="card dev-signin" onSubmit={submit} aria-label="Login de prueba">
      <h2>Modo de prueba</h2>
      <p className="muted">Emuladores activos. Entra con cualquier correo sin usar Google.</p>
      <label htmlFor="dev-email">Correo</label>
      <input id="dev-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <button type="submit" className="btn btn-secondary">
        Entrar como usuario de prueba
      </button>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}

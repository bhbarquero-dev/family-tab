import { useState, type FormEvent } from 'react'
import { BlockFooter, BlockTitle, Button, List, ListInput } from 'konsta/react'
import { signInAsTestUser } from '../firebase/app'

/** Login simulado. Solo se muestra con emuladores (desarrollo y CI). */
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
    <form onSubmit={submit} aria-label="Login de prueba" className="text-left">
      <BlockTitle>Modo de prueba</BlockTitle>
      <List strong inset>
        <ListInput
          label={<label htmlFor="dev-email">Correo</label>}
          inputId="dev-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={error ?? undefined}
        />
      </List>
      <BlockFooter>Emuladores activos. Entra con cualquier correo sin usar Google.</BlockFooter>
      <div className="mx-4 mt-3">
        <Button large rounded tonal type="submit">
          Entrar como usuario de prueba
        </Button>
      </div>
    </form>
  )
}

import { useState, type FormEvent } from 'react'
import { Block, BlockFooter, BlockTitle, Button, List, ListInput } from 'konsta/react'
import { useAuth } from '../auth/context'
import { Screen } from '../components/Screen'
import { useUsers } from '../data/hooks'
import { updateMyName } from '../data/mutations'
import { isStandalone } from '../platform'

export function Profile() {
  const { state, signOut } = useAuth()
  const user = state.status === 'allowed' ? state.user : null
  const users = useUsers()
  const current = users.status === 'ready' ? users.data.find((u) => u.id === user?.uid)?.name : undefined
  // null = aún no ha escrito nada; se muestra el nombre guardado.
  const [typed, setTyped] = useState<string | null>(null)
  const name = typed ?? current ?? ''
  const unchanged = !name.trim() || name.trim() === current

  function submit(e: FormEvent) {
    e.preventDefault()
    if (unchanged) return
    updateMyName(name)
    setTyped(null)
  }

  return (
    <Screen title="Mi perfil" back={{ to: '/', label: 'Mis grupos' }}>
      <form onSubmit={submit}>
        <BlockTitle>Tu nombre</BlockTitle>
        <List strong inset>
          <ListInput
            label={<label htmlFor="nickname">¿Cómo te llaman en la familia?</label>}
            inputId="nickname"
            type="text"
            placeholder="Ejemplo: Mamá"
            value={name}
            maxLength={40}
            onChange={(e) => setTyped(e.target.value)}
          />
        </List>
        <BlockFooter>Este nombre es el que ven los demás en los gastos.</BlockFooter>
        <div className="mx-4 mt-4">
          <Button large rounded type="submit" disabled={unchanged}>
            Guardar nombre
          </Button>
        </div>
      </form>

      <BlockTitle>Cuenta</BlockTitle>
      <Block strong inset>
        <p>
          Entraste como <strong>{user?.email}</strong>
        </p>
        <p className="mt-1 text-[15px] text-black/60">
          {isStandalone() ? 'Usando la app instalada.' : 'Usando el navegador.'}
        </p>
      </Block>
      <div className="mx-4">
        <Button large rounded outline className="!text-red-600" onClick={signOut}>
          Cerrar sesión
        </Button>
      </div>
    </Screen>
  )
}

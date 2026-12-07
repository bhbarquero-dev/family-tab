import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Block, BlockTitle, Button, Checkbox, List, ListInput, ListItem } from 'konsta/react'
import { useAuth } from '../auth/context'
import { Screen } from '../components/Screen'
import { FormError } from '../components/States'
import { useUsers } from '../data/hooks'
import { createGroup } from '../data/mutations'

export function NewGroup() {
  const { state } = useAuth()
  const me = state.status === 'allowed' ? state.user.uid : ''
  const users = useUsers()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [picked, setPicked] = useState<string[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Hasta que el servidor confirma la lista de personas no se puede crear el grupo: con
  // solo la copia local podría faltar gente. Sin conexión, si falla o tras unos segundos,
  // se usa lo que haya (a los demás se les puede agregar después).
  const [waitedEnough, setWaitedEnough] = useState(false)
  useEffect(() => {
    const t = window.setTimeout(() => setWaitedEnough(true), 4000)
    return () => window.clearTimeout(t)
  }, [])
  const ready =
    users.status === 'error' ||
    (users.status === 'ready' && (!users.fromCache || !navigator.onLine || waitedEnough))
  const others = users.status === 'ready' ? users.data.filter((u) => u.id !== me) : []
  const selected = picked ?? others.map((u) => u.id) // por defecto, todos marcados

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!ready) return
    if (!name.trim()) return setError('Escribe un nombre para el grupo.')
    const gid = createGroup(name, selected)
    navigate(`/g/${gid}/gastos`, { replace: true })
  }

  return (
    <Screen title="Nuevo grupo" back={{ to: '/', label: 'Mis grupos' }}>
      <form onSubmit={submit} noValidate>
        <List strong inset>
          <ListInput
            label={<label htmlFor="group-name">Nombre del grupo</label>}
            inputId="group-name"
            type="text"
            placeholder="Ejemplo: Casa"
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
          />
        </List>

        <BlockTitle>¿Quiénes participan?</BlockTitle>
        {!ready ? (
          <Block strong inset className="text-black/60">
            Cargando personas…
          </Block>
        ) : others.length === 0 ? (
          <Block strong inset className="text-black/60">
            Por ahora solo tú. Cuando los demás entren a la app, los puedes agregar desde la pestaña "Grupo".
          </Block>
        ) : (
          <List strong inset>
            {others.map((u) => (
              <ListItem
                key={u.id}
                label
                title={u.name}
                media={
                  <Checkbox
                    component="div"
                    checked={selected.includes(u.id)}
                    onChange={() =>
                      setPicked(selected.includes(u.id) ? selected.filter((id) => id !== u.id) : [...selected, u.id])
                    }
                  />
                }
              />
            ))}
          </List>
        )}

        {error && <FormError>{error}</FormError>}
        <div className="mx-4 mt-6">
          <Button large rounded type="submit" disabled={!ready}>
            Crear grupo
          </Button>
        </div>
      </form>
    </Screen>
  )
}

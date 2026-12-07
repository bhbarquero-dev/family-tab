import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Block, BlockTitle, Button, Checkbox, List, ListInput, ListItem } from 'konsta/react'
import { useAuth } from '../auth/context'
import { CurrencyChecklist } from '../components/pickers'
import { Screen } from '../components/Screen'
import { FormError } from '../components/States'
import { useUsers } from '../data/hooks'
import { createGroup } from '../data/mutations'
import { CURRENCIES, type Currency } from '../lib/money'

export function NewGroup() {
  const { state } = useAuth()
  const me = state.status === 'allowed' ? state.user.uid : ''
  const users = useUsers()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [currencies, setCurrencies] = useState<Currency[]>(['CRC'])
  const [picked, setPicked] = useState<string[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const others = users.status === 'ready' ? users.data.filter((u) => u.id !== me) : []
  const selected = picked ?? others.map((u) => u.id) // por defecto, todos marcados

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return setError('Escribe un nombre para el grupo.')
    if (currencies.length === 0) return setError('Elige al menos una moneda.')
    const gid = createGroup(
      name,
      CURRENCIES.filter((c) => currencies.includes(c)),
      selected,
    )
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

        <BlockTitle>Monedas que van a usar</BlockTitle>
        <CurrencyChecklist options={CURRENCIES} value={currencies} onChange={setCurrencies} />

        <BlockTitle>¿Quiénes participan?</BlockTitle>
        {others.length === 0 ? (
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
          <Button large rounded type="submit">
            Crear grupo
          </Button>
        </div>
      </form>
    </Screen>
  )
}

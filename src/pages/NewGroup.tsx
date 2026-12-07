import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/context'
import { CurrencyPicker } from '../components/CurrencyPicker'
import { Header } from '../components/Header'
import { useToast } from '../components/Toast'
import { useUsers } from '../data/hooks'
import { createGroup } from '../data/mutations'
import { CURRENCIES, type Currency } from '../lib/money'

export function NewGroup() {
  const { state } = useAuth()
  const me = state.status === 'allowed' ? state.user.uid : ''
  const users = useUsers()
  const navigate = useNavigate()
  const toast = useToast()
  const [name, setName] = useState('')
  const [currencies, setCurrencies] = useState<Currency[]>(['CRC'])
  const [picked, setPicked] = useState<string[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const others = users.status === 'ready' ? users.data.filter((u) => u.id !== me) : []
  // Por defecto, todos los demás quedan marcados.
  const selected = picked ?? others.map((u) => u.id)

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return setError('Escribe un nombre para el grupo.')
    if (currencies.length === 0) return setError('Elige al menos una moneda.')
    const gid = createGroup(
      name,
      CURRENCIES.filter((c) => currencies.includes(c)),
      selected,
    )
    toast('Grupo creado.')
    navigate(`/g/${gid}/gastos`, { replace: true })
  }

  return (
    <main className="screen">
      <Header title="Nuevo grupo" back={{ to: '/', label: 'Mis grupos' }} />
      <form className="form" onSubmit={submit} noValidate>
        <label htmlFor="name">Nombre del grupo</label>
        <input id="name" value={name} maxLength={60} placeholder="Ejemplo: Casa" onChange={(e) => setName(e.target.value)} />

        <span className="label">Monedas que van a usar</span>
        <CurrencyPicker multiple label="Monedas" options={CURRENCIES} value={currencies} onChange={setCurrencies} />

        <span className="label">¿Quiénes participan?</span>
        {others.length === 0 ? (
          <p className="muted">
            Por ahora solo tú. Cuando los demás entren a la app, los puedes agregar desde la pestaña "Grupo".
          </p>
        ) : (
          <ul className="share-list">
            {others.map((u) => (
              <li key={u.id} className={selected.includes(u.id) ? 'share on' : 'share'}>
                <label className="share-check">
                  <input
                    type="checkbox"
                    checked={selected.includes(u.id)}
                    onChange={(e) =>
                      setPicked(e.target.checked ? [...selected, u.id] : selected.filter((id) => id !== u.id))
                    }
                  />
                  <span className="share-name">{u.name}</span>
                </label>
              </li>
            ))}
          </ul>
        )}

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary">
          Crear grupo
        </button>
      </form>
    </main>
  )
}

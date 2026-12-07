import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { CurrencyPicker } from '../../components/CurrencyPicker'
import { useToast } from '../../components/Toast'
import { addMember, deleteGroup, leaveGroup, updateGroup } from '../../data/mutations'
import { useUsers } from '../../data/hooks'
import { isSettledUp } from '../../lib/debts'
import { CURRENCIES, CURRENCY_INFO, type Currency } from '../../lib/money'
import { useGroupData } from './GroupLayout'

export function GroupTab() {
  const { group, members, me, balances, expenses, settlements } = useGroupData()
  const users = useUsers()
  const toast = useToast()
  const navigate = useNavigate()
  const [name, setName] = useState(group.name)
  const [currencies, setCurrencies] = useState<Currency[]>(group.currencies)
  const [error, setError] = useState<string | null>(null)

  const others = users.status === 'ready' ? users.data.filter((u) => !group.memberIds.includes(u.id)) : []
  const usedCurrencies = new Set([...expenses, ...settlements].map((e) => e.currency))
  const changed = name.trim() !== group.name || currencies.join() !== group.currencies.join()

  function saveSettings(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return setError('Escribe un nombre para el grupo.')
    if (currencies.length === 0) return setError('Elige al menos una moneda.')
    const removedInUse = group.currencies.filter((c) => !currencies.includes(c) && usedCurrencies.has(c))
    if (removedInUse.length) {
      return setError(
        `No se puede quitar ${removedInUse.map((c) => CURRENCY_INFO[c].name.toLowerCase()).join(' ni ')}: ya hay gastos o pagos en esa moneda.`,
      )
    }
    setError(null)
    const ordered = CURRENCIES.filter((c) => currencies.includes(c))
    updateGroup(group.id, { name, currencies: ordered })
    toast('Cambios guardados.')
  }

  function leave() {
    if (!isSettledUp(me, balances)) {
      toast('Para salir del grupo primero tienes que quedar al día en todas las monedas.', { kind: 'error' })
      return
    }
    if (!window.confirm(`¿Salir del grupo "${group.name}"? Ya no lo vas a ver.`)) return
    leaveGroup(group.id, group.memberIds)
    navigate('/', { replace: true })
  }

  function remove() {
    if (!window.confirm(`¿Borrar el grupo "${group.name}" para todos? Se pierden todos sus gastos.`)) return
    if (!window.confirm('Esto no se puede deshacer. ¿Borrar de todos modos?')) return
    deleteGroup(group.id)
    navigate('/', { replace: true })
  }

  return (
    <>
      <section className="card" aria-labelledby="members-title">
        <h2 id="members-title">Personas</h2>
        <ul className="plain-list">
          {members.map((m) => (
            <li key={m.id}>
              {m.name}
              {m.id === me && ' (tú)'}
              {m.id === group.createdBy && <span className="muted"> · creó el grupo</span>}
            </li>
          ))}
        </ul>
        {others.length > 0 && (
          <>
            <h3 className="subhead">Agregar al grupo</h3>
            <div className="stack">
              {others.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    addMember(group.id, u.id)
                    toast(`${u.name} ahora es parte del grupo.`)
                  }}
                >
                  ＋ Agregar a {u.name}
                </button>
              ))}
            </div>
          </>
        )}
        <p className="muted small">
          Solo aparecen quienes ya entraron a la app al menos una vez.
        </p>
      </section>

      <form className="card form" onSubmit={saveSettings} aria-labelledby="settings-title">
        <h2 id="settings-title">Ajustes</h2>
        <label htmlFor="group-name">Nombre del grupo</label>
        <input id="group-name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
        <span className="label">Monedas</span>
        <CurrencyPicker multiple label="Monedas del grupo" options={CURRENCIES} value={currencies} onChange={setCurrencies} />
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary" disabled={!changed}>
          Guardar cambios
        </button>
      </form>

      <section className="card danger-zone">
        <button type="button" className="btn btn-secondary" onClick={leave}>
          Salir del grupo
        </button>
        {group.createdBy === me && (
          <button type="button" className="btn btn-danger" onClick={remove}>
            Borrar el grupo
          </button>
        )}
      </section>
    </>
  )
}

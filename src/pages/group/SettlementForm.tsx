import { useState, type FormEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AmountInput } from '../../components/AmountInput'
import { CurrencyPicker } from '../../components/CurrencyPicker'
import { Header } from '../../components/Header'
import { PersonPicker } from '../../components/PersonPicker'
import { NotFound } from '../../components/States'
import { useToast } from '../../components/Toast'
import { dateFromInput, dateToInput, saveSettlement, setDeleted } from '../../data/mutations'
import { amountToInput, isCurrency, parseAmount, type Currency } from '../../lib/money'
import { useGroupData } from './GroupLayout'

export function SettlementForm() {
  const { sid } = useParams()
  const [params] = useSearchParams()
  const { group, settlements, members, me } = useGroupData()
  const navigate = useNavigate()
  const toast = useToast()
  const existing = sid ? settlements.find((s) => s.id === sid && !s.deletedAt) : undefined

  const qCurrency = params.get('currency')
  const initialCurrency: Currency =
    existing?.currency ?? (isCurrency(qCurrency) && group.currencies.includes(qCurrency) ? qCurrency : group.currencies[0])
  const qAmount = Number(params.get('amount'))
  const [currency, setCurrency] = useState<Currency>(initialCurrency)
  const [from, setFrom] = useState(existing?.from ?? params.get('from') ?? me)
  const [to, setTo] = useState(existing?.to ?? params.get('to') ?? members.find((m) => m.id !== me)?.id ?? '')
  const [amountText, setAmountText] = useState(
    existing
      ? amountToInput(existing.amount, existing.currency)
      : Number.isSafeInteger(qAmount) && qAmount > 0
        ? amountToInput(qAmount, initialCurrency)
        : '',
  )
  const [date, setDate] = useState(() => dateToInput(existing?.date ?? new Date()))
  const [error, setError] = useState<string | null>(null)

  if (sid && !existing) return <NotFound what="Este pago ya no existe." />

  const back = sid ? `/g/${group.id}/gastos` : `/g/${group.id}/saldos`
  const suggested = !existing && params.has('amount')

  function submit(e: FormEvent) {
    e.preventDefault()
    const amount = parseAmount(amountText, currency)
    if (from === to || !to) return setError('Quien paga y quien recibe deben ser personas distintas.')
    if (!amount) return setError('Escribe un monto válido.')
    setError(null)
    saveSettlement(group.id, { from, to, amount, currency, date: dateFromInput(date) }, existing?.id)
    toast(existing ? 'Pago actualizado.' : 'Pago registrado.')
    navigate(`/g/${group.id}/saldos`)
  }

  function remove() {
    if (!existing || !window.confirm('¿Borrar este pago?')) return
    setDeleted(group.id, 'settlement', existing.id, true)
    toast('Pago borrado.', { action: { label: 'Deshacer', run: () => setDeleted(group.id, 'settlement', existing.id, false) } })
    navigate(back)
  }

  return (
    <main className="screen">
      <Header title={existing ? 'Editar pago' : 'Registrar pago'} back={{ to: back, label: 'Volver' }} />
      <form className="form" onSubmit={submit} noValidate>
        <span className="label">¿Quién pagó?</span>
        <PersonPicker
          label="Quién pagó"
          people={members}
          value={from}
          onChange={(id) => {
            setFrom(id)
            if (id === to) setTo(members.find((m) => m.id !== id)?.id ?? '')
          }}
        />

        <span className="label">¿A quién?</span>
        <PersonPicker label="A quién" people={members.filter((m) => m.id !== from)} value={to} onChange={setTo} />

        {group.currencies.length > 1 && (
          <>
            <span className="label">Moneda</span>
            <CurrencyPicker label="Moneda" options={group.currencies} value={currency} onChange={setCurrency} />
          </>
        )}

        <label htmlFor="amount">¿Cuánto?</label>
        <AmountInput id="amount" value={amountText} currency={currency} onChange={setAmountText} invalid={!!error} />
        {suggested && <p className="muted small">Este es el monto pendiente. Puedes cambiarlo si fue un pago parcial.</p>}

        <label htmlFor="date">Fecha</label>
        <input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary">
          {existing ? 'Guardar cambios' : 'Guardar pago'}
        </button>
        {existing && (
          <button type="button" className="btn btn-danger" onClick={remove}>
            Borrar pago
          </button>
        )}
      </form>
    </main>
  )
}

import { useState, type FormEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { BlockTitle, Button, List, ListInput } from 'konsta/react'
import { AmountField } from '../../components/AmountField'
import { CurrencySegmented, PersonList } from '../../components/pickers'
import { Screen } from '../../components/Screen'
import { FormError, NotFound } from '../../components/States'
import { dateFromInput, dateToInput, saveSettlement, setDeleted } from '../../data/mutations'
import { amountToInput, isCurrency, parseAmount, type Currency } from '../../lib/money'
import { useGroupData } from './GroupLayout'

export function SettlementForm() {
  const { sid } = useParams()
  const [params] = useSearchParams()
  const { group, settlements, members, me } = useGroupData()
  const navigate = useNavigate()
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
    navigate(`/g/${group.id}/saldos`)
  }

  function remove() {
    if (!existing || !window.confirm('¿Borrar este pago? No se puede deshacer.')) return
    setDeleted(group.id, 'settlement', existing.id, true)
    navigate(back)
  }

  return (
    <Screen title={existing ? 'Editar pago' : 'Registrar pago'} back={{ to: back, label: 'Volver' }}>
      <form onSubmit={submit} noValidate>
        <BlockTitle>¿Quién pagó?</BlockTitle>
        <PersonList
          label="Quién pagó"
          people={members}
          value={from}
          onChange={(id) => {
            setFrom(id)
            if (id === to) setTo(members.find((m) => m.id !== id)?.id ?? '')
          }}
        />

        <BlockTitle>¿A quién?</BlockTitle>
        <PersonList label="A quién" people={members.filter((m) => m.id !== from)} value={to} onChange={setTo} />

        {group.currencies.length > 1 && (
          <>
            <BlockTitle>Moneda</BlockTitle>
            <div className="mx-4">
              <CurrencySegmented label="Moneda" options={group.currencies} value={currency} onChange={setCurrency} />
            </div>
          </>
        )}

        <BlockTitle>Detalle</BlockTitle>
        <List strong inset>
          <AmountField
            value={amountText}
            currency={currency}
            onChange={setAmountText}
            info={suggested ? 'Este es el monto pendiente. Puedes cambiarlo si fue un pago parcial.' : undefined}
          />
          <ListInput label={<label htmlFor="date">Fecha</label>} inputId="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </List>

        {error && <FormError>{error}</FormError>}
        <div className="mx-4 mt-6 space-y-3">
          <Button large rounded type="submit">
            {existing ? 'Guardar cambios' : 'Guardar pago'}
          </Button>
          {existing && (
            <Button large rounded clear className="!text-red-600" onClick={remove} type="button">
              Borrar pago
            </Button>
          )}
        </div>
      </form>
    </Screen>
  )
}

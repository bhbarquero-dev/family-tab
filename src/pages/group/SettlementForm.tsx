import { useState, type FormEvent } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { IonButton, IonInput, IonItem, IonList } from '@ionic/react'
import { AmountField } from '../../components/AmountField'
import { useConversion } from '../../components/useConversion'
import { CurrencySegmented, PersonList } from '../../components/pickers'
import { FormError, NotFound } from '../../components/States'
import { useConfirm } from '../../components/useConfirm'
import { dateError, dateFromInput, dateToInput, saveSettlement, setDeleted, todayInput } from '../../data/mutations'
import { CURRENCIES, amountToInput, isCurrency, parseAmount, type Currency } from '../../lib/money'
import { useGoBack } from '../../nav/useGoBack'
import { useVisitKey } from '../../nav/useVisitKey'
import { GroupScreen, useGroupData } from './groupData'

/** Formulario dentro de la pestaña del grupo. La pantalla es fija mientras carga el grupo. */
export function SettlementForm() {
  const { gid = '', sid } = useParams()
  const visit = useVisitKey()
  return (
    <GroupScreen title={sid ? 'Editar pago' : 'Registrar pago'} back={{ to: sid ? `/g/${gid}/gastos` : `/g/${gid}/saldos`, label: 'Volver' }}>
      <SettlementFormBody key={visit} />
    </GroupScreen>
  )
}

function SettlementFormBody() {
  const { sid } = useParams()
  const [params] = useSearchParams()
  const { group, settlements, members, me } = useGroupData()
  const goBack = useGoBack()
  const confirm = useConfirm()
  // Al guardar o borrar, se congela lo mostrado mientras la pantalla se cierra
  // (si no, por un instante se vería "ya no existe").
  const [closing, setClosing] = useState<(typeof settlements)[number] | null>(null)
  const found = sid ? settlements.find((s) => s.id === sid && !s.deletedAt) : undefined
  const existing = closing ?? found

  const qCurrency = params.get('currency')
  const initialCurrency: Currency =
    existing?.currency ?? (isCurrency(qCurrency) ? qCurrency : (group.currency ?? 'CRC'))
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
  const amount = parseAmount(amountText, currency)
  const conv = useConversion({ groupCurrency: group.currency, currency, amount, existing })

  if (sid && !existing) return <NotFound what="Este pago ya no existe." />

  const back = sid ? `/g/${group.id}/gastos` : `/g/${group.id}/saldos`
  const suggested = !existing && params.has('amount')

  function submit(e: FormEvent) {
    e.preventDefault()
    if (from === to || !to) return setError('Quien paga y quien recibe deben ser personas distintas.')
    if (!amount) return setError('Escribe un monto válido.')
    const badDate = dateError(date, existing?.date)
    if (badDate) return setError(badDate)
    if (conv.rateError) return setError(conv.rateError)
    setError(null)
    saveSettlement(group.id, { from, to, amount, currency, conversion: conv.conversion, date: dateFromInput(date) }, existing?.id)
    if (existing) setClosing(existing)
    goBack(`/g/${group.id}/saldos`)
  }

  async function remove() {
    if (!existing) return
    if (!(await confirm({ header: '¿Borrar este pago?', message: 'No se puede deshacer.', confirm: 'Borrar' }))) return
    setClosing(existing)
    setDeleted(group.id, 'settlement', existing.id, true)
    goBack(back)
  }

  return (
    <>
      <form onSubmit={submit} noValidate>
        <h2 className="section-title">¿Quién pagó?</h2>
        <PersonList
          label="Quién pagó"
          people={members}
          value={from}
          onChange={(id) => {
            setFrom(id)
            if (id === to) setTo(members.find((m) => m.id !== id)?.id ?? '')
          }}
        />

        <h2 className="section-title">¿A quién?</h2>
        <PersonList label="A quién" people={members.filter((m) => m.id !== from)} value={to} onChange={setTo} />

        <h2 className="section-title">Moneda</h2>
        <CurrencySegmented label="Moneda" options={CURRENCIES} value={currency} onChange={setCurrency} />

        <h2 className="section-title">Detalle</h2>
        <IonList inset>
          <IonItem>
            <AmountField
              value={amountText}
              currency={currency}
              onChange={setAmountText}
              info={suggested ? 'Este es el monto pendiente. Puedes cambiarlo si fue un pago parcial.' : undefined}
            />
          </IonItem>
          <IonItem>
            <IonInput
              label="Fecha"
              labelPlacement="stacked"
              type="date"
              max={todayInput()}
              value={date}
              onIonInput={(e) => setDate(String(e.detail.value ?? ''))}
            />
          </IonItem>
        </IonList>
        {conv.field}

        {error && <FormError>{error}</FormError>}
        <div className="actions">
          <IonButton type="submit" expand="block" shape="round">
            {existing ? 'Guardar cambios' : 'Guardar pago'}
          </IonButton>
          {existing && (
            <IonButton expand="block" shape="round" fill="clear" color="danger" onClick={remove}>
              Borrar pago
            </IonButton>
          )}
        </div>
      </form>
    </>
  )
}

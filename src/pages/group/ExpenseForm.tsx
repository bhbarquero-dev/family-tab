import { useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { IonButton, IonInput, IonItem, IonList } from '@ionic/react'
import { AmountField } from '../../components/AmountField'
import { CurrencySegmented, PersonList, ShareList } from '../../components/pickers'
import { FormError, NotFound } from '../../components/States'
import { useConfirm } from '../../components/useConfirm'
import { dateFromInput, dateToInput, saveExpense, setDeleted } from '../../data/mutations'
import type { Shares } from '../../lib/debts'
import { CURRENCIES, amountToInput, lastUsedCurrency, parseAmount, type Currency } from '../../lib/money'
import { useGoBack } from '../../nav/useGoBack'
import { useVisitKey } from '../../nav/useVisitKey'
import { GroupScreen, useGroupData } from './groupData'

/** Formulario dentro de la pestaña del grupo. La pantalla es fija mientras carga el grupo. */
export function ExpenseForm() {
  const { gid = '', eid } = useParams()
  const visit = useVisitKey()
  return (
    <GroupScreen title={eid ? 'Editar gasto' : 'Nuevo gasto'} back={{ to: `/g/${gid}/gastos`, label: 'Volver' }}>
      <ExpenseFormBody key={visit} />
    </GroupScreen>
  )
}

function ExpenseFormBody() {
  const { eid } = useParams()
  const { group, expenses, members, me, name } = useGroupData()
  const goBack = useGoBack()
  const confirm = useConfirm()
  // Al guardar o borrar, se congela lo mostrado mientras la pantalla se cierra
  // (si no, por un instante se vería "ya no existe").
  const [closing, setClosing] = useState<(typeof expenses)[number] | null>(null)
  const found = eid ? expenses.find((e) => e.id === eid && !e.deletedAt) : undefined
  const existing = closing ?? found

  const [title, setTitle] = useState(existing?.title ?? '')
  // Un gasto nuevo empieza en la moneda del último gasto del grupo (colones si no hay).
  const [currency, setCurrency] = useState<Currency>(() => existing?.currency ?? lastUsedCurrency(expenses))
  const [amountText, setAmountText] = useState(existing ? amountToInput(existing.amount, existing.currency) : '')
  const [paidBy, setPaidBy] = useState(existing?.paidBy ?? me)
  const [shares, setShares] = useState<Shares>(
    existing?.shares ?? Object.fromEntries(group.memberIds.map((id) => [id, 1])),
  )
  const [date, setDate] = useState(() => dateToInput(existing?.date ?? new Date()))
  const [errors, setErrors] = useState<Record<string, string>>({})

  if (eid && !existing) return <NotFound what="Este gasto ya no existe." />

  const amount = parseAmount(amountText, currency)
  // Si un gasto viejo incluye a alguien que ya salió del grupo, se muestra igual.
  const extraIds = [...Object.keys(shares), paidBy].filter((id) => !group.memberIds.includes(id))
  const people = [...members, ...Array.from(new Set(extraIds)).map((id) => ({ id, name: name(id) }))]
  const back = `/g/${group.id}/gastos`

  function submit(e: FormEvent) {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!title.trim()) errs.title = 'Escribe qué se compró o pagó.'
    if (!amount)
      errs.amount =
        currency === 'CRC' ? 'Escribe un monto válido, sin decimales. Ejemplo: 12500' : 'Escribe un monto válido. Ejemplo: 25,50'
    if (Object.keys(shares).length === 0) errs.shares = 'Marca al menos a una persona.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    saveExpense(group.id, { title, amount: amount!, currency, paidBy, shares, date: dateFromInput(date) }, existing?.id)
    if (existing) setClosing(existing)
    goBack(back)
  }

  async function remove() {
    if (!existing) return
    const ok = await confirm({ header: `¿Borrar el gasto "${existing.title}"?`, message: 'No se puede deshacer.', confirm: 'Borrar' })
    if (!ok) return
    setClosing(existing)
    setDeleted(group.id, 'expense', existing.id, true)
    goBack(back)
  }

  return (
    <>
      <form onSubmit={submit} noValidate>
        <h2 className="section-title">Moneda</h2>
        <CurrencySegmented label="Moneda" options={CURRENCIES} value={currency} onChange={setCurrency} />

        <IonList inset>
          <IonItem>
            <IonInput
              className={errors.title ? 'ion-invalid ion-touched' : undefined}
              label="¿Qué fue?"
              labelPlacement="stacked"
              type="text"
              placeholder="Ejemplo: Supermercado"
              value={title}
              maxlength={80}
              autocapitalize="sentences"
              onIonInput={(e) => setTitle(String(e.detail.value ?? ''))}
              errorText={errors.title}
            />
          </IonItem>
          <IonItem>
            <AmountField value={amountText} currency={currency} onChange={setAmountText} error={errors.amount} />
          </IonItem>
          <IonItem>
            <IonInput
              label="Fecha"
              labelPlacement="stacked"
              type="date"
              value={date}
              onIonInput={(e) => setDate(String(e.detail.value ?? ''))}
            />
          </IonItem>
        </IonList>

        <h2 className="section-title">¿Quién pagó?</h2>
        <PersonList label="Quién pagó" people={people} value={paidBy} onChange={setPaidBy} />

        <h2 className="section-title">¿Entre quiénes se divide?</h2>
        <ShareList people={people} shares={shares} onChange={setShares} amount={amount} currency={currency} />
        <p className="footnote">Por defecto, partes iguales. Usa − y + si a alguien le toca más.</p>
        {errors.shares && <FormError>{errors.shares}</FormError>}

        <div className="actions">
          <IonButton type="submit" expand="block" shape="round">
            {existing ? 'Guardar cambios' : 'Guardar gasto'}
          </IonButton>
          {existing && (
            <IonButton expand="block" shape="round" fill="clear" color="danger" onClick={remove}>
              Borrar gasto
            </IonButton>
          )}
        </div>
      </form>
    </>
  )
}

import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { BlockFooter, BlockTitle, Button, List, ListInput } from 'konsta/react'
import { AmountField } from '../../components/AmountField'
import { CurrencySegmented, PersonList, ShareList } from '../../components/pickers'
import { Screen } from '../../components/Screen'
import { FormError, NotFound } from '../../components/States'
import { dateFromInput, dateToInput, saveExpense, setDeleted } from '../../data/mutations'
import type { Shares } from '../../lib/debts'
import { amountToInput, parseAmount, type Currency } from '../../lib/money'
import { useGroupData } from './GroupLayout'

export function ExpenseForm() {
  const { eid } = useParams()
  const { group, expenses, members, me, name } = useGroupData()
  const navigate = useNavigate()
  const existing = eid ? expenses.find((e) => e.id === eid && !e.deletedAt) : undefined

  const [title, setTitle] = useState(existing?.title ?? '')
  // Siempre empieza en la moneda principal del grupo: predecible para todos.
  const [currency, setCurrency] = useState<Currency>(existing?.currency ?? group.currencies[0])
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
    navigate(back)
  }

  function remove() {
    if (!existing || !window.confirm(`¿Borrar el gasto "${existing.title}"? No se puede deshacer.`)) return
    setDeleted(group.id, 'expense', existing.id, true)
    navigate(back)
  }

  return (
    <Screen title={existing ? 'Editar gasto' : 'Nuevo gasto'} back={{ to: back, label: 'Volver' }}>
      <form onSubmit={submit} noValidate>
        <List strong inset>
          <ListInput
            label={<label htmlFor="title">¿Qué fue?</label>}
            inputId="title"
            type="text"
            placeholder="Ejemplo: Supermercado"
            value={title}
            maxLength={80}
            autoCapitalize="sentences"
            onChange={(e) => setTitle(e.target.value)}
            error={errors.title}
          />
          <AmountField value={amountText} currency={currency} onChange={setAmountText} error={errors.amount} />
          <ListInput label={<label htmlFor="date">Fecha</label>} inputId="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </List>

        {group.currencies.length > 1 && (
          <>
            <BlockTitle>Moneda</BlockTitle>
            <div className="mx-4">
              <CurrencySegmented label="Moneda" options={group.currencies} value={currency} onChange={setCurrency} />
            </div>
          </>
        )}

        <BlockTitle>¿Quién pagó?</BlockTitle>
        <PersonList label="Quién pagó" people={people} value={paidBy} onChange={setPaidBy} />

        <BlockTitle>¿Entre quiénes se divide?</BlockTitle>
        <ShareList people={people} shares={shares} onChange={setShares} amount={amount} currency={currency} />
        <BlockFooter>Por defecto, partes iguales. Usa − y + si a alguien le toca más.</BlockFooter>
        {errors.shares && <FormError>{errors.shares}</FormError>}

        <div className="mx-4 mt-6 space-y-3">
          <Button large rounded type="submit">
            {existing ? 'Guardar cambios' : 'Guardar gasto'}
          </Button>
          {existing && (
            <Button large rounded clear className="!text-red-600" onClick={remove} type="button">
              Borrar gasto
            </Button>
          )}
        </div>
      </form>
    </Screen>
  )
}

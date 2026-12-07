import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AmountInput } from '../../components/AmountInput'
import { CurrencyPicker } from '../../components/CurrencyPicker'
import { Header } from '../../components/Header'
import { PersonPicker } from '../../components/PersonPicker'
import { ShareEditor } from '../../components/ShareEditor'
import { NotFound } from '../../components/States'
import { useToast } from '../../components/Toast'
import { dateFromInput, dateToInput, saveExpense, setDeleted } from '../../data/mutations'
import type { Shares } from '../../lib/debts'
import { amountToInput, parseAmount, type Currency } from '../../lib/money'
import { useGroupData } from './GroupLayout'

export function ExpenseForm() {
  const { eid } = useParams()
  const { group, expenses, members, me } = useGroupData()
  const navigate = useNavigate()
  const toast = useToast()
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
  // Si el gasto incluye a alguien que ya salió del grupo, se muestra igual.
  const people = [
    ...members,
    ...Object.keys(shares)
      .concat(paidBy)
      .filter((id) => !group.memberIds.includes(id))
      .map((id) => ({ id, name: 'Ex miembro' })),
  ]
  const back = `/g/${group.id}/gastos`

  function submit(e: FormEvent) {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!title.trim()) errs.title = 'Escribe qué se compró o pagó.'
    if (!amount) errs.amount = currency === 'CRC' ? 'Escribe un monto válido, sin decimales. Ejemplo: 12500' : 'Escribe un monto válido. Ejemplo: 25,50'
    if (Object.keys(shares).length === 0) errs.shares = 'Marca al menos a una persona.'
    if (!date) errs.date = 'Elige una fecha.'
    setErrors(errs)
    if (Object.keys(errs).length) return

    saveExpense(group.id, { title, amount: amount!, currency, paidBy, shares, date: dateFromInput(date) }, existing?.id)
    toast(existing ? 'Gasto actualizado.' : 'Gasto agregado.')
    navigate(back)
  }

  function remove() {
    if (!existing || !window.confirm(`¿Borrar el gasto "${existing.title}"?`)) return
    setDeleted(group.id, 'expense', existing.id, true)
    toast('Gasto borrado.', { action: { label: 'Deshacer', run: () => setDeleted(group.id, 'expense', existing.id, false) } })
    navigate(back)
  }

  return (
    <main className="screen">
      <Header title={existing ? 'Editar gasto' : 'Nuevo gasto'} back={{ to: back, label: 'Volver' }} />
      <form className="form" onSubmit={submit} noValidate>
        <label htmlFor="title">¿Qué fue?</label>
        <input
          id="title"
          value={title}
          maxLength={80}
          placeholder="Ejemplo: Supermercado"
          onChange={(e) => setTitle(e.target.value)}
          aria-invalid={!!errors.title || undefined}
          aria-describedby="title-err"
          autoCapitalize="sentences"
        />
        {errors.title && (
          <p id="title-err" className="field-error">
            {errors.title}
          </p>
        )}

        {group.currencies.length > 1 && (
          <>
            <span className="label">Moneda</span>
            <CurrencyPicker label="Moneda" options={group.currencies} value={currency} onChange={setCurrency} />
          </>
        )}

        <label htmlFor="amount">¿Cuánto?</label>
        <AmountInput
          id="amount"
          value={amountText}
          currency={currency}
          onChange={setAmountText}
          invalid={!!errors.amount}
          describedBy="amount-err"
        />
        {errors.amount && (
          <p id="amount-err" className="field-error">
            {errors.amount}
          </p>
        )}

        <span className="label">¿Quién pagó?</span>
        <PersonPicker label="Quién pagó" people={people.filter((p) => group.memberIds.includes(p.id) || p.id === paidBy)} value={paidBy} onChange={setPaidBy} />

        <span className="label">¿Entre quiénes se divide?</span>
        <ShareEditorWithNote people={people} shares={shares} onChange={setShares} amount={amount} currency={currency} />
        {errors.shares && <p className="field-error">{errors.shares}</p>}

        <label htmlFor="date">Fecha</label>
        <input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />

        <button type="submit" className="btn btn-primary">
          {existing ? 'Guardar cambios' : 'Guardar gasto'}
        </button>
        {existing && (
          <button type="button" className="btn btn-danger" onClick={remove}>
            Borrar gasto
          </button>
        )}
      </form>
    </main>
  )
}

function ShareEditorWithNote(props: Parameters<typeof ShareEditor>[0]) {
  return (
    <>
      <p className="muted small">Por defecto, partes iguales. Usa − y + si a alguien le toca más.</p>
      <ShareEditor {...props} />
    </>
  )
}

import { useId, useState, type FormEvent } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { IonButton } from '@ionic/react'
import { PillSelect, SplitList, type SplitMode } from '../../components/formFields'
import { useConversion } from '../../components/useConversion'
import { FormError, NotFound } from '../../components/States'
import { useConfirm } from '../../components/useConfirm'
import { dateError, dateFromInput, dateToInput, saveExpense, setDeleted, todayInput } from '../../data/mutations'
import { CATEGORIES, categoryInfo, guessCategory, isCategoryId, type CategoryId } from '../../lib/categories'
import type { Shares } from '../../lib/debts'
import { CURRENCIES, CURRENCY_INFO, amountToInput, lastUsedCurrency, parseAmount, type Currency } from '../../lib/money'
import { useGoBack } from '../../nav/useGoBack'
import { useVisitKey } from '../../nav/useVisitKey'
import { GroupScreen, useGroupData } from './groupData'

/** Pestaña donde se abrió el formulario (/g/:gid/<pestaña>/…): ahí se vuelve. */
function useTabRoot() {
  const { gid = '' } = useParams()
  const tab = useLocation().pathname.split('/')[3] === 'estadisticas' ? 'estadisticas' : 'gastos'
  return `/g/${gid}/${tab}`
}

/** Formulario dentro de la pestaña del grupo. La pantalla es fija mientras carga el grupo. */
export function ExpenseForm() {
  const { eid } = useParams()
  const visit = useVisitKey()
  const back = useTabRoot()
  return (
    <GroupScreen title={eid ? 'Editar gasto' : 'Nuevo gasto'} back={{ to: back, label: 'Volver' }}>
      <ExpenseFormBody key={visit} back={back} />
    </GroupScreen>
  )
}

function ExpenseFormBody({ back }: { back: string }) {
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
  // Un gasto nuevo empieza en la moneda del grupo (en grupos viejos sin moneda, la del último gasto).
  const [currency, setCurrency] = useState<Currency>(() => existing?.currency ?? group.currency ?? lastUsedCurrency(expenses))
  const [amountText, setAmountText] = useState(existing ? amountToInput(existing.amount, existing.currency) : '')
  const [paidBy, setPaidBy] = useState(existing?.paidBy ?? me)
  const [shares, setShares] = useState<Shares>(
    existing?.shares ?? Object.fromEntries(group.memberIds.map((id) => [id, 1])),
  )
  // Si algún gasto viejo ya tenía partes distintas, se abre en "Por partes".
  const [mode, setMode] = useState<SplitMode>(() => (Object.values(shares).some((n) => n > 1) ? 'parts' : 'equal'))
  const [date, setDate] = useState(() => dateToInput(existing?.date ?? new Date()))
  // null = automática según el nombre (lo normal); solo se guarda si alguien la cambia.
  const [category, setCategory] = useState<CategoryId | null>(existing?.category ?? null)
  const guessed = categoryInfo(guessCategory(title))
  const ids = useId()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const amount = parseAmount(amountText, currency)
  const conv = useConversion({ groupCurrency: group.currency, currency, amount, existing })

  if (eid && !existing) return <NotFound what="Este gasto ya no existe." />

  // Si un gasto viejo incluye a alguien que ya salió del grupo, se muestra igual.
  const extraIds = [...Object.keys(shares), paidBy].filter((id) => !group.memberIds.includes(id))
  const people = [...members, ...Array.from(new Set(extraIds)).map((id) => ({ id, name: name(id) }))]

  function submit(e: FormEvent) {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!title.trim()) errs.title = 'Escribe qué se compró o pagó.'
    if (!amount)
      errs.amount =
        currency === 'CRC' ? 'Escribe un monto válido, sin decimales. Ejemplo: 12500' : 'Escribe un monto válido. Ejemplo: 25,50'
    if (Object.keys(shares).length === 0) errs.shares = 'Marca al menos a una persona.'
    const badDate = dateError(date, existing?.date)
    if (badDate) errs.date = badDate
    if (conv.rateError) errs.rate = conv.rateError
    setErrors(errs)
    if (Object.keys(errs).length) return
    saveExpense(
      group.id,
      { title, amount: amount!, currency, conversion: conv.conversion, paidBy, shares, date: dateFromInput(date), category },
      existing?.id,
    )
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

  const currencyOptions = CURRENCIES.map((c) => ({ value: c, label: `${CURRENCY_INFO[c].symbol} ${CURRENCY_INFO[c].name}` }))
  const personLabel = (p: { id: string; name: string }) => (p.id === me ? `${p.name} (tú)` : p.name)
  const categoryOptions = [
    { value: 'auto', label: `${guessed.emoji} ${guessed.label} (automática)` },
    ...CATEGORIES.map((c) => ({ value: c.id as string, label: `${c.emoji} ${c.label}` })),
  ]
  const shownCategory = category ? categoryInfo(category) : guessed
  const { decimals } = CURRENCY_INFO[currency]

  function changeMode(m: SplitMode) {
    setMode(m)
    // Volver a partes iguales: cada persona marcada queda con 1 parte.
    if (m === 'equal') setShares(Object.fromEntries(Object.keys(shares).map((id) => [id, 1])))
  }

  return (
    <form className="expense-form" onSubmit={submit} noValidate>
      <h2 className="field-label" id={`${ids}-title`}>Título</h2>
      <div className="field-row">
        <input
          className={`pill pill-input grow${errors.title ? ' invalid' : ''}`}
          aria-labelledby={`${ids}-title`}
          type="text"
          placeholder="Ejemplo: Supermercado"
          value={title}
          maxLength={80}
          autoCapitalize="sentences"
          onChange={(e) => setTitle(e.target.value)}
        />
        {/* Categoría opcional: por defecto se adivina por el título. */}
        <PillSelect
          className="category-pill"
          label="Categoría"
          value={category ?? 'auto'}
          display={<span title={shownCategory.label}>{shownCategory.emoji}</span>}
          options={categoryOptions}
          onChange={(v) => setCategory(isCategoryId(v) ? v : null)}
        />
      </div>
      {errors.title && <FormError>{errors.title}</FormError>}

      <h2 className="field-label" id={`${ids}-amount`}>Monto</h2>
      <div className="field-row">
        <PillSelect
          className="currency-pill"
          label="Moneda"
          value={currency}
          display={CURRENCY_INFO[currency].symbol}
          options={currencyOptions}
          onChange={setCurrency}
        />
        <input
          className={`pill pill-input grow amount${errors.amount ? ' invalid' : ''}`}
          aria-labelledby={`${ids}-amount`}
          type="text"
          inputMode={decimals ? 'decimal' : 'numeric'}
          autoComplete="off"
          placeholder={decimals ? '0,00' : '0'}
          value={amountText}
          onChange={(e) => setAmountText(e.target.value)}
        />
      </div>
      {errors.amount && <FormError>{errors.amount}</FormError>}
      {conv.field}
      {errors.rate && <FormError>{errors.rate}</FormError>}

      <div className="field-row two">
        <div className="field-col grow">
          <h2 className="field-label">Pagado por</h2>
          <PillSelect
            label="Pagado por"
            value={paidBy}
            display={personLabel(people.find((p) => p.id === paidBy) ?? { id: paidBy, name: name(paidBy) })}
            options={people.map((p) => ({ value: p.id, label: personLabel(p) }))}
            onChange={setPaidBy}
          />
        </div>
        <div className="field-col">
          <h2 className="field-label" id={`${ids}-date`}>Fecha</h2>
          <input
            className={`pill pill-input date${errors.date ? ' invalid' : ''}`}
            aria-labelledby={`${ids}-date`}
            type="date"
            max={todayInput()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </div>
      {errors.date && <FormError>{errors.date}</FormError>}

      <div className="field-label split-header">
        <h2>Dividir</h2>
        <PillSelect
          plain
          label="Cómo se divide"
          value={mode}
          display={mode === 'equal' ? 'A partes iguales' : 'Por partes'}
          options={[
            { value: 'equal', label: 'A partes iguales' },
            { value: 'parts', label: 'Por partes' },
          ]}
          onChange={changeMode}
        />
      </div>
      <SplitList people={people} me={me} shares={shares} onChange={setShares} mode={mode} amount={amount} currency={currency} />
      {mode === 'parts' && <p className="footnote">Usa − y + si a alguien le toca más.</p>}
      {errors.shares && <FormError>{errors.shares}</FormError>}

      <div className="actions">
        <IonButton type="submit" expand="block" shape="round" className="primary-big">
          {existing ? 'Guardar cambios' : 'Guardar gasto'}
        </IonButton>
        {existing && (
          <IonButton expand="block" shape="round" fill="clear" color="danger" onClick={remove}>
            Borrar gasto
          </IonButton>
        )}
      </div>
    </form>
  )
}

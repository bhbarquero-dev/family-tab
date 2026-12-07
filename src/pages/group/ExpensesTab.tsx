import { Link } from 'react-router-dom'
import type { Entry } from '../../data/types'
import { splitByShares } from '../../lib/debts'
import { formatAmount } from '../../lib/money'
import { paymentPhrase } from '../../lib/phrases'
import { useGroupData, type GroupData } from './GroupLayout'

const monthFmt = new Intl.DateTimeFormat('es-CR', { month: 'long', year: 'numeric' })
const dayFmt = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short' })

function EntryRow({ entry, data }: { entry: Entry; data: GroupData }) {
  const { group, name, me } = data
  const date = dayFmt.format(entry.date.toDate())
  const pending = entry.pending ? <span className="pending">Sin enviar</span> : null

  if (entry.kind === 'settlement') {
    return (
      <li>
        <Link className="entry settlement" to={`/g/${group.id}/pago/${entry.id}`}>
          <span className="entry-icon" aria-hidden="true">
            💸
          </span>
          <span className="entry-main">
            <span className="entry-title">{paymentPhrase(entry.from, entry.to, me, name)}</span>
            <span className="entry-sub">
              <span className="nowrap">{date}</span> {pending}
            </span>
          </span>
          <span className="entry-amount">{formatAmount(entry.amount, entry.currency)}</span>
        </Link>
      </li>
    )
  }

  const myShare = splitByShares(entry.amount, entry.shares)[me]
  return (
    <li>
      <Link className="entry" to={`/g/${group.id}/gasto/${entry.id}`}>
        <span className="entry-icon" aria-hidden="true">
          🧾
        </span>
        <span className="entry-main">
          <span className="entry-title">{entry.title}</span>
          <span className="entry-sub">
            {entry.paidBy === me ? 'Pagaste tú' : `Pagó ${name(entry.paidBy)}`} · <span className="nowrap">{date}</span>{' '}
            {pending}
          </span>
        </span>
        <span className="entry-amount">
          {formatAmount(entry.amount, entry.currency)}
          {myShare ? <span className="entry-share">Tu parte: {formatAmount(myShare, entry.currency)}</span> : null}
        </span>
      </Link>
    </li>
  )
}

export function ExpensesTab() {
  const data = useGroupData()
  const { entries, group } = data

  const months: { label: string; items: Entry[] }[] = []
  for (const e of entries) {
    const raw = monthFmt.format(e.date.toDate()) // "diciembre de 2026"
    const label = raw.charAt(0).toUpperCase() + raw.slice(1)
    const last = months[months.length - 1]
    if (last?.label === label) last.items.push(e)
    else months.push({ label, items: [e] })
  }

  return (
    <>
      <Link className="btn btn-primary btn-add" to={`/g/${group.id}/gasto/nuevo`}>
        <span aria-hidden="true">＋</span> Agregar gasto
      </Link>

      {entries.length === 0 ? (
        <section className="card empty">
          <p>
            <strong>Todavía no hay gastos.</strong>
          </p>
          <p>Toca "Agregar gasto" para anotar el primero.</p>
        </section>
      ) : (
        months.map((m) => (
          <section key={m.label} aria-label={m.label}>
            <h2 className="month">{m.label}</h2>
            <ul className="entry-list">
              {m.items.map((e) => (
                <EntryRow key={`${e.kind}-${e.id}`} entry={e} data={data} />
              ))}
            </ul>
          </section>
        ))
      )}
    </>
  )
}

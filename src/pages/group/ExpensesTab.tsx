import { BlockTitle, Button, Block, List, ListItem } from 'konsta/react'
import { PlusIcon } from '../../components/icons'
import type { Entry } from '../../data/types'
import { splitByShares } from '../../lib/debts'
import { formatAmount } from '../../lib/money'
import { paymentPhrase } from '../../lib/phrases'
import { useGroupData, type GroupData } from './GroupLayout'

const monthFmt = new Intl.DateTimeFormat('es-CR', { month: 'long', year: 'numeric' })
const dayFmt = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short' })

const Pending = () => <span className="ml-1 rounded bg-amber-100 px-1.5 text-[13px] text-amber-800">Sin enviar</span>

function EntryItem({ entry, data }: { entry: Entry; data: GroupData }) {
  const { group, name, me } = data
  const date = dayFmt.format(entry.date.toDate())

  if (entry.kind === 'settlement') {
    return (
      <ListItem
        link
        href={`#/g/${group.id}/pago/${entry.id}`}
        media={<span className="text-[22px]" aria-hidden="true">💸</span>}
        title={<span className="font-semibold">{paymentPhrase(entry.from, entry.to, me, name)}</span>}
        after={<span className="money font-semibold text-green-700">{formatAmount(entry.amount, entry.currency)}</span>}
        subtitle={
          <>
            {date}
            {entry.pending && <Pending />}
          </>
        }
      />
    )
  }

  const myShare = splitByShares(entry.amount, entry.shares)[me]
  return (
    <ListItem
      link
      href={`#/g/${group.id}/gasto/${entry.id}`}
      media={<span className="text-[22px]" aria-hidden="true">🧾</span>}
      title={<span className="font-semibold">{entry.title}</span>}
      after={<span className="money font-semibold text-black">{formatAmount(entry.amount, entry.currency)}</span>}
      subtitle={
        <>
          {entry.paidBy === me ? 'Pagaste tú' : `Pagó ${name(entry.paidBy)}`} · <span className="whitespace-nowrap">{date}</span>
          {entry.pending && <Pending />}
        </>
      }
      text={myShare ? `Tu parte: ${formatAmount(myShare, entry.currency)}` : undefined}
    />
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
      <div className="mx-4 mt-2">
        <Button large rounded href={`#/g/${group.id}/gasto/nuevo`} className="!gap-2">
          <PlusIcon /> Agregar gasto
        </Button>
      </div>

      {entries.length === 0 ? (
        <Block strong inset className="text-center">
          <p className="font-semibold">Todavía no hay gastos.</p>
          <p className="mt-1 text-black/60">Toca "Agregar gasto" para anotar el primero.</p>
        </Block>
      ) : (
        months.map((m) => (
          <section key={m.label} aria-label={m.label}>
            <BlockTitle component="h2">{m.label}</BlockTitle>
            <List strong inset>
              {m.items.map((e) => (
                <EntryItem key={`${e.kind}-${e.id}`} entry={e} data={data} />
              ))}
            </List>
          </section>
        ))
      )}
    </>
  )
}

import { IonButton, IonIcon, IonItem, IonLabel, IonList, IonNote } from '@ionic/react'
import { add, chevronDown, swapHorizontal } from 'ionicons/icons'
import { useState } from 'react'
import type { Entry } from '../../data/types'
import { categoryInfo, categoryOf } from '../../lib/categories'
import { splitByShares } from '../../lib/debts'
import { amountInGroup } from '../../lib/fx'
import { formatAmount } from '../../lib/money'
import { paymentPhrase } from '../../lib/phrases'
import { CurrencyNotice } from './CurrencyNotice'
import { useGroupData, type GroupData } from './groupData'

const monthFmt = new Intl.DateTimeFormat('es-CR', { month: 'long', year: 'numeric' })
const dayFmt = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short' })

/** Meses con gastos que se ven al abrir la lista, y cuántos más agrega cada toque. */
const MONTHS_STEP = 2

const Pending = () => <span className="pending-badge">Sin enviar</span>

function EntryItem({ entry, data }: { entry: Entry; data: GroupData }) {
  const { group, name, me } = data
  const date = dayFmt.format(entry.date.toDate())
  // Monto principal en la moneda del grupo; si se pagó en otra, el original va debajo.
  const inGroup = amountInGroup(entry, group.currency)
  const converted = inGroup !== null && entry.currency !== group.currency
  const shown = converted ? { amount: inGroup, currency: group.currency! } : { amount: entry.amount, currency: entry.currency }
  const original = converted ? <p className="money">{`Pagado en ${formatAmount(entry.amount, entry.currency)}`}</p> : null

  if (entry.kind === 'settlement') {
    return (
      <IonItem className="entry-settlement" routerLink={`/g/${group.id}/gastos/pago/${entry.id}`} detail>
        {/* Ícono y la palabra "Pago" lo distinguen de un gasto sin depender del color. */}
        <span slot="start" className="entry-icon payment-icon" aria-hidden="true">
          <IonIcon icon={swapHorizontal} />
        </span>
        <IonLabel>
          <h2>{paymentPhrase(entry.from, entry.to, me, name)}</h2>
          <p>
            Pago · <span className="money">{date}</span>
            {entry.pending && <Pending />}
          </p>
          {original}
        </IonLabel>
        <IonNote slot="end" color="success" className="money entry-amount">
          {formatAmount(shown.amount, shown.currency)}
        </IonNote>
      </IonItem>
    )
  }

  const myShare = splitByShares(shown.amount, entry.shares)[me]
  return (
    <IonItem routerLink={`/g/${group.id}/gastos/${entry.id}`} detail>
      <span slot="start" className="entry-icon" aria-hidden="true">
        {categoryInfo(categoryOf(entry)).emoji}
      </span>
      <IonLabel>
        <h2>{entry.title}</h2>
        <p>
          {entry.paidBy === me ? 'Pagaste tú' : `Pagó ${name(entry.paidBy)}`} · <span className="money">{date}</span>
          {entry.pending && <Pending />}
        </p>
        {myShare ? <p>{`Tu parte: ${formatAmount(myShare, shown.currency)}`}</p> : null}
        {original}
      </IonLabel>
      <IonNote slot="end" className="money entry-amount">
        {formatAmount(shown.amount, shown.currency)}
      </IonNote>
    </IonItem>
  )
}

export function ExpensesTab() {
  const data = useGroupData()
  const { entries, group } = data
  // Solo cambia lo que se dibuja: saldos y estadísticas siguen usando todos los gastos.
  const [visibleMonths, setVisibleMonths] = useState(MONTHS_STEP)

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
      <CurrencyNotice tab="gastos" />
      <div className="actions" style={{ marginTop: 8 }}>
        <IonButton expand="block" shape="round" routerLink={`/g/${group.id}/gastos/nuevo`}>
          <IonIcon slot="start" icon={add} aria-hidden="true" />
          Agregar gasto
        </IonButton>
      </div>

      {entries.length === 0 ? (
        <div className="card center">
          <p style={{ margin: 0, fontWeight: 600 }}>Todavía no hay gastos.</p>
          <p className="muted" style={{ margin: '4px 0 0' }}>
            Toca "Agregar gasto" para anotar el primero.
          </p>
        </div>
      ) : (
        months.slice(0, visibleMonths).map((m) => (
          <section key={m.label} aria-label={m.label}>
            <h2 className="section-title">{m.label}</h2>
            <IonList inset>
              {m.items.map((e) => (
                <EntryItem key={`${e.kind}-${e.id}`} entry={e} data={data} />
              ))}
            </IonList>
          </section>
        ))
      )}
      {months.length > visibleMonths && (
        <div className="actions">
          <IonButton expand="block" fill="clear" onClick={() => setVisibleMonths((n) => n + MONTHS_STEP)}>
            <IonIcon slot="start" icon={chevronDown} aria-hidden="true" />
            Ver meses anteriores
          </IonButton>
        </div>
      )}
    </>
  )
}

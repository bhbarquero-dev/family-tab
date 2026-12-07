import { IonButton, IonCheckbox, IonItem, IonLabel, IonList, IonNote, IonRadio, IonRadioGroup, IonSegment, IonSegmentButton } from '@ionic/react'
import { splitByShares, type Shares } from '../lib/debts'
import { CURRENCY_INFO, formatAmount, type Currency } from '../lib/money'

/** Control segmentado de iOS para elegir una moneda. */
export function CurrencySegmented({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly Currency[]
  value: Currency
  onChange: (c: Currency) => void
  label: string
}) {
  return (
    <IonSegment
      className="currency-segment"
      aria-label={label}
      value={value}
      onIonChange={(e) => {
        const v = e.detail.value
        if (typeof v === 'string' && (options as readonly string[]).includes(v)) onChange(v as Currency)
      }}
    >
      {options.map((c) => (
        <IonSegmentButton key={c} value={c}>
          <IonLabel>
            {CURRENCY_INFO[c].symbol} {CURRENCY_INFO[c].name}
          </IonLabel>
        </IonSegmentButton>
      ))}
    </IonSegment>
  )
}

/** Elegir una persona (quién pagó, a quién). Lista con marca ✓, como en Ajustes de iOS. */
export function PersonList({
  people,
  value,
  onChange,
  label,
}: {
  people: { id: string; name: string }[]
  value: string
  onChange: (id: string) => void
  label: string
}) {
  return (
    <IonList inset>
      <IonRadioGroup value={value} onIonChange={(e) => onChange(String(e.detail.value))} aria-label={label}>
        {people.map((p) => (
          <IonItem key={p.id}>
            <IonRadio value={p.id} justify="space-between">
              {p.name}
            </IonRadio>
          </IonItem>
        ))}
      </IonRadioGroup>
    </IonList>
  )
}

/** Entre quiénes se divide: casilla por persona y − / + para dar más partes. */
export function ShareList({
  people,
  shares,
  onChange,
  amount,
  currency,
}: {
  people: { id: string; name: string }[]
  shares: Shares
  onChange: (s: Shares) => void
  amount: number | null
  currency: Currency
}) {
  const split = amount ? splitByShares(amount, shares) : {}
  const set = (id: string, parts: number) => {
    const next = { ...shares }
    if (parts <= 0) delete next[id]
    else next[id] = Math.min(parts, 20)
    onChange(next)
  }
  return (
    <IonList inset className="share-list">
      {people.map((p) => {
        const parts = shares[p.id] ?? 0
        const on = parts > 0
        const detail = on
          ? `${parts} ${parts === 1 ? 'parte' : 'partes'}${amount ? ` · ${formatAmount(split[p.id] ?? 0, currency)}` : ''}`
          : 'No participa'
        return (
          <IonItem key={p.id} className="share-row">
            {/* Toda la fila (nombre incluido) marca o desmarca, como en iOS. */}
            <IonCheckbox checked={on} labelPlacement="end" justify="start" onIonChange={() => set(p.id, on ? 0 : 1)}>
              <span className="share-name">{p.name}</span>
              <br />
              <IonNote className="share-detail">{detail}</IonNote>
            </IonCheckbox>
            {on && (
              <div slot="end" className="parts-buttons" role="group" aria-label={`Partes de ${p.name}`}>
                <IonButton fill="outline" shape="round" aria-label={`Quitar una parte a ${p.name}`} onClick={() => set(p.id, parts - 1)}>
                  −
                </IonButton>
                <IonButton fill="outline" shape="round" aria-label={`Agregar una parte a ${p.name}`} onClick={() => set(p.id, parts + 1)}>
                  +
                </IonButton>
              </div>
            )}
          </IonItem>
        )
      })}
    </IonList>
  )
}

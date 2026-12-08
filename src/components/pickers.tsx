import { IonItem, IonLabel, IonList, IonRadio, IonRadioGroup, IonSegment, IonSegmentButton } from '@ionic/react'
import { CURRENCY_INFO, type Currency } from '../lib/money'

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

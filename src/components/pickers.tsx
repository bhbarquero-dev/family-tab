import { IonLabel, IonSegment, IonSegmentButton } from '@ionic/react'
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

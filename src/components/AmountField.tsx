import { IonInput } from '@ionic/react'
import { CURRENCY_INFO, type Currency } from '../lib/money'

/** Campo de monto: símbolo de la moneda, teclado numérico y número grande. Va dentro de un IonItem. */
export function AmountField({
  value,
  currency,
  onChange,
  error,
  info,
}: {
  value: string
  currency: Currency
  onChange: (v: string) => void
  error?: string
  info?: string
}) {
  const { symbol, decimals } = CURRENCY_INFO[currency]
  return (
    <IonInput
      className={`amount-input${error ? ' ion-invalid ion-touched' : ''}`}
      label="¿Cuánto?"
      labelPlacement="stacked"
      type="text"
      inputmode={decimals ? 'decimal' : 'numeric'}
      autocomplete="off"
      placeholder={decimals ? '0,00' : '0'}
      value={value}
      onIonInput={(e) => onChange(String(e.detail.value ?? ''))}
      errorText={error}
      helperText={info}
    >
      <span slot="start" className="amount-symbol" aria-hidden="true">
        {symbol}
      </span>
    </IonInput>
  )
}

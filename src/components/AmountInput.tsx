import { CURRENCY_INFO, type Currency } from '../lib/money'

type Props = {
  id: string
  value: string
  currency: Currency
  onChange: (value: string) => void
  invalid?: boolean
  describedBy?: string
}

/** Campo de monto con el símbolo de la moneda y teclado numérico. */
export function AmountInput({ id, value, currency, onChange, invalid, describedBy }: Props) {
  const { symbol, decimals } = CURRENCY_INFO[currency]
  return (
    <div className="amount-input">
      <span className="amount-symbol" aria-hidden="true">
        {symbol}
      </span>
      <input
        id={id}
        type="text"
        inputMode={decimals ? 'decimal' : 'numeric'}
        autoComplete="off"
        placeholder={decimals ? '0,00' : '0'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
      />
    </div>
  )
}

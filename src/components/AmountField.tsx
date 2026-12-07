import { ListInput } from 'konsta/react'
import { CURRENCY_INFO, type Currency } from '../lib/money'

/** Campo de monto: símbolo de la moneda, teclado numérico y número grande. */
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
    <ListInput
      label={<label htmlFor="amount">¿Cuánto?</label>}
      inputId="amount"
      type="text"
      inputMode={decimals ? 'decimal' : 'numeric'}
      autoComplete="off"
      placeholder={decimals ? '0,00' : '0'}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      media={<span className="text-[24px] font-semibold text-black/50">{symbol}</span>}
      inputClassName="!text-[26px] !font-semibold"
      error={error}
      info={info}
    />
  )
}

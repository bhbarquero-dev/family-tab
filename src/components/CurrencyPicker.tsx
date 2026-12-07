import { CURRENCY_INFO, type Currency } from '../lib/money'

type Single = { multiple?: false; value: Currency; onChange: (c: Currency) => void }
type Multi = { multiple: true; value: Currency[]; onChange: (c: Currency[]) => void }

/** Botones grandes para elegir moneda(s). */
export function CurrencyPicker(props: { options: readonly Currency[]; label: string } & (Single | Multi)) {
  const selected = (c: Currency) => (props.multiple ? props.value.includes(c) : props.value === c)
  const toggle = (c: Currency) => {
    if (!props.multiple) return props.onChange(c)
    props.onChange(props.value.includes(c) ? props.value.filter((x) => x !== c) : [...props.value, c])
  }
  return (
    <div className="choice-row" role="group" aria-label={props.label}>
      {props.options.map((c) => (
        <button
          key={c}
          type="button"
          className="choice"
          aria-pressed={selected(c)}
          onClick={() => toggle(c)}
        >
          <span className="choice-symbol">{CURRENCY_INFO[c].symbol}</span> {CURRENCY_INFO[c].name}
        </button>
      ))}
    </div>
  )
}

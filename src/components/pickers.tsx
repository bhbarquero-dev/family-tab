import { Button, Checkbox, List, ListItem, Segmented, SegmentedButton } from 'konsta/react'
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
    <Segmented strong role="group" aria-label={label}>
      {options.map((c) => (
        <SegmentedButton
          key={c}
          active={value === c}
          aria-pressed={value === c}
          onClick={() => onChange(c)}
          type="button"
          className="!h-11 !text-[16px]"
        >
          {CURRENCY_INFO[c].symbol} {CURRENCY_INFO[c].name}
        </SegmentedButton>
      ))}
    </Segmented>
  )
}

/** Lista de monedas con casillas (crear grupo / ajustes). */
export function CurrencyChecklist({
  options,
  value,
  onChange,
}: {
  options: readonly Currency[]
  value: Currency[]
  onChange: (c: Currency[]) => void
}) {
  return (
    <List strong inset>
      {options.map((c) => (
        <ListItem
          key={c}
          label
          title={CURRENCY_INFO[c].name}
          after={<span className="text-[20px] text-black/50">{CURRENCY_INFO[c].symbol}</span>}
          media={
            <Checkbox
              component="div"
              checked={value.includes(c)}
              onChange={() => onChange(value.includes(c) ? value.filter((x) => x !== c) : [...value, c])}
            />
          }
        />
      ))}
    </List>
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
    <List strong inset role="radiogroup" aria-label={label}>
      {people.map((p) => (
        <ListItem
          key={p.id}
          link
          chevron={false}
          title={p.name}
          role="radio"
          aria-checked={value === p.id}
          onClick={() => onChange(p.id)}
          after={value === p.id ? <span className="text-[20px] font-semibold text-primary">✓</span> : null}
        />
      ))}
    </List>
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
    <List strong inset className="share-list">
      {people.map((p) => {
        const parts = shares[p.id] ?? 0
        const on = parts > 0
        return (
          <ListItem
            key={p.id}
            label
            title={<span className="share-name">{p.name}</span>}
            subtitle={on ? `${parts} ${parts === 1 ? 'parte' : 'partes'}${amount ? ` · ${formatAmount(split[p.id] ?? 0, currency)}` : ''}` : 'No participa'}
            media={
              <Checkbox
                component="div"
                checked={on}
                onChange={() => set(p.id, on ? 0 : 1)}
              />
            }
            after={
              on ? (
                <span className="flex items-center gap-2" role="group" aria-label={`Partes de ${p.name}`}>
                  <Button
                    rounded
                    outline
                    inline
                    className="!h-11 !w-11 !px-0 !text-[22px]"
                    aria-label={`Quitar una parte a ${p.name}`}
                    onClick={(e) => {
                      e.preventDefault()
                      set(p.id, parts - 1)
                    }}
                  >
                    −
                  </Button>
                  <Button
                    rounded
                    outline
                    inline
                    className="!h-11 !w-11 !px-0 !text-[22px]"
                    aria-label={`Agregar una parte a ${p.name}`}
                    onClick={(e) => {
                      e.preventDefault()
                      set(p.id, parts + 1)
                    }}
                  >
                    +
                  </Button>
                </span>
              ) : null
            }
          />
        )
      })}
    </List>
  )
}

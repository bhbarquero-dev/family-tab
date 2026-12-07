import { splitByShares, type Shares } from '../lib/debts'
import { formatAmount, type Currency } from '../lib/money'

type Props = {
  people: { id: string; name: string }[]
  shares: Shares
  onChange: (shares: Shares) => void
  amount: number | null
  currency: Currency
}

/**
 * Entre quiénes se divide el gasto. Cada persona marcada tiene 1 parte;
 * con − y + se le dan más partes (por ejemplo, una pareja cuenta 2).
 */
export function ShareEditor({ people, shares, onChange, amount, currency }: Props) {
  const split = amount ? splitByShares(amount, shares) : {}
  const set = (id: string, parts: number) => {
    const next = { ...shares }
    if (parts <= 0) delete next[id]
    else next[id] = Math.min(parts, 20)
    onChange(next)
  }

  return (
    <ul className="share-list">
      {people.map((p) => {
        const parts = shares[p.id] ?? 0
        const checked = parts > 0
        return (
          <li key={p.id} className={checked ? 'share on' : 'share'}>
            <label className="share-check">
              <input type="checkbox" checked={checked} onChange={(e) => set(p.id, e.target.checked ? 1 : 0)} />
              <span className="share-name">{p.name}</span>
            </label>
            <span className="share-amount">{checked && amount ? formatAmount(split[p.id] ?? 0, currency) : ''}</span>
            {checked && (
              <span className="stepper" role="group" aria-label={`Partes de ${p.name}`}>
                <button type="button" aria-label={`Quitar una parte a ${p.name}`} onClick={() => set(p.id, parts - 1)}>
                  −
                </button>
                <span className="stepper-value" aria-live="polite">
                  {parts} {parts === 1 ? 'parte' : 'partes'}
                </span>
                <button type="button" aria-label={`Agregar una parte a ${p.name}`} onClick={() => set(p.id, parts + 1)}>
                  +
                </button>
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )
}

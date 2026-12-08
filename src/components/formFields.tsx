import type { ReactNode } from 'react'
import { IonButton, IonCheckbox, IonIcon } from '@ionic/react'
import { chevronExpand } from 'ionicons/icons'
import { splitByShares, type Shares } from '../lib/debts'
import { formatAmount, type Currency } from '../lib/money'

/**
 * Combo compacto con forma de píldora: se ve el texto elegido con ⌃⌄ y, encima,
 * un <select> nativo transparente (en el iPhone abre el menú del sistema).
 */
export function PillSelect<T extends string>({
  label,
  value,
  display,
  options,
  onChange,
  className = '',
  plain = false,
}: {
  label: string
  value: T
  display: ReactNode
  options: { value: T; label: string }[]
  onChange: (v: T) => void
  className?: string
  /** Sin fondo de píldora (como "A partes iguales" junto a "Dividir"). */
  plain?: boolean
}) {
  return (
    <div className={`pill pill-select${plain ? ' plain' : ''} ${className}`}>
      <span className="pill-text">{display}</span>
      <IonIcon icon={chevronExpand} className="pill-chevron" aria-hidden="true" />
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  )
}

export type SplitMode = 'equal' | 'parts'

/**
 * Entre quiénes se divide: casilla por persona y lo que le toca a la derecha.
 * "Por partes" agrega − / + para que a alguien le toquen más partes.
 */
export function SplitList({
  people,
  me,
  shares,
  onChange,
  mode,
  amount,
  currency,
}: {
  people: { id: string; name: string }[]
  me: string
  shares: Shares
  onChange: (s: Shares) => void
  mode: SplitMode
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
    <div className="split-list" role="group" aria-label="Entre quiénes se divide">
      {people.map((p) => {
        const parts = shares[p.id] ?? 0
        const on = parts > 0
        return (
          <div key={p.id} className={`split-row${on ? '' : ' off'}`}>
            {/* Toda la parte izquierda (nombre incluido) marca o desmarca. */}
            <IonCheckbox checked={on} labelPlacement="end" justify="start" onIonChange={() => set(p.id, on ? 0 : 1)}>
              <span className="share-name">{p.name}</span>
              {p.id === me && <span className="muted"> (tú)</span>}
              {mode === 'parts' && on && (
                <span className="share-detail">{`${parts} ${parts === 1 ? 'parte' : 'partes'}`}</span>
              )}
            </IonCheckbox>
            <span className="split-amount money">{on ? formatAmount(split[p.id] ?? 0, currency) : '—'}</span>
            {mode === 'parts' && on && (
              <div className="parts-buttons" role="group" aria-label={`Partes de ${p.name}`}>
                <IonButton fill="outline" shape="round" aria-label={`Quitar una parte a ${p.name}`} onClick={() => set(p.id, parts - 1)}>
                  −
                </IonButton>
                <IonButton fill="outline" shape="round" aria-label={`Agregar una parte a ${p.name}`} onClick={() => set(p.id, parts + 1)}>
                  +
                </IonButton>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

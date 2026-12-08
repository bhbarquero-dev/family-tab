import { IonButton, IonInput, IonItem, IonList } from '@ionic/react'
import {
  convertAmount,
  displayRate,
  formatRate,
  type AppliedRate,
} from '../lib/fx'
import { CURRENCY_INFO, formatAmount, type Currency } from '../lib/money'

const dayFmt = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short' })
function dayLabel(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  return dayFmt.format(new Date(y, m - 1, d, 12))
}

/** Monto convertido, tipo de cambio usado y campo para corregirlo (ver useConversion). */
export function ConversionBox({
  from,
  to,
  amount,
  applied,
  waiting,
  manualText,
  manualError,
  canReset,
  onEdit,
  onChange,
  onReset,
}: {
  from: Currency
  to: Currency
  amount: number | null
  applied: AppliedRate | null
  waiting: boolean
  manualText: string | null
  manualError: boolean
  canReset: boolean
  onEdit: () => void
  onChange: (v: string) => void
  onReset: () => void
}) {
  const shown = displayRate(applied?.rate ?? 1, from, to)
  const pair = `${CURRENCY_INFO[shown.weak].symbol} por ${CURRENCY_INFO[shown.strong].symbol}1`
  const converted = applied && amount ? convertAmount(amount, from, to, applied.rate) : null
  const editing = manualText !== null || (!applied && !waiting)

  return (
    <div className="conversion" aria-live="polite">
      {editing ? (
        <IonList inset>
          <IonItem>
            <IonInput
              className={manualError && manualText ? 'ion-invalid ion-touched' : undefined}
              label={`Tipo de cambio (${pair})`}
              labelPlacement="stacked"
              type="text"
              inputmode="decimal"
              autocomplete="off"
              placeholder={shown.strong === 'USD' && shown.weak === 'CRC' ? 'Ejemplo: 445,26' : 'Ejemplo: 1,09'}
              value={manualText ?? ''}
              onIonInput={(e) => onChange(String(e.detail.value ?? ''))}
              errorText="Escribe un tipo de cambio válido."
              helperText={!applied && manualText === null ? 'No se pudo traer el tipo de cambio del BCCR. Escríbelo.' : undefined}
            />
          </IonItem>
        </IonList>
      ) : null}
      <p className="footnote conversion-line">
        {waiting ? (
          'Buscando el tipo de cambio del BCCR…'
        ) : applied ? (
          <>
            {converted !== null && amount ? (
              <strong className="money">{`${formatAmount(amount, from)} = ${formatAmount(converted, to)}`}</strong>
            ) : null}
            {converted !== null && amount ? ' · ' : ''}
            {`Tipo de cambio ${formatRate(displayRate(applied.rate, from, to).value)} (${
              applied.source === 'manual' ? 'escrito a mano' : `BCCR, ${dayLabel(applied.date)}`
            })`}
          </>
        ) : null}
      </p>
      <div className="conversion-actions">
        {!editing && applied && (
          <IonButton size="small" fill="clear" onClick={onEdit}>
            Cambiar tipo de cambio
          </IonButton>
        )}
        {canReset && (
          <IonButton size="small" fill="clear" onClick={onReset}>
            Usar el del BCCR
          </IonButton>
        )}
      </div>
    </div>
  )
}

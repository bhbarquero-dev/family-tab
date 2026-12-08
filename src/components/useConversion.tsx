import { useState } from 'react'
import { useRates } from '../data/rates'
import type { Conversion } from '../data/types'
import type { ConversionInput } from '../data/mutations'
import { convertAmount, displayRate, formatRate, parseRate, rateBetween, rateFromDisplay, type AppliedRate } from '../lib/fx'
import type { Currency } from '../lib/money'
import { ConversionBox } from './ConversionField'

type Existing = { currency: Currency } & Conversion

/**
 * Tipo de cambio de un gasto o pago en otra moneda.
 * Orden: el que escribió la persona → el que ya tenía guardado (no se actualiza solo)
 * → el del BCCR de hoy. Sin ninguno, hay que escribirlo.
 */
export function useConversion({
  groupCurrency,
  currency,
  amount,
  existing,
}: {
  groupCurrency: Currency | undefined
  currency: Currency
  amount: number | null
  existing?: Existing
}) {
  const foreign = !!groupCurrency && currency !== groupCurrency
  const rates = useRates(foreign)
  // Lo que escribió la persona, como "1 fuerte = X débil" (texto del campo).
  const [manualText, setManualText] = useState<string | null>(null)
  // "Usar el del BCCR" en un gasto guardado: deja de usar la tasa que tenía.
  const [fresh, setFresh] = useState(false)

  let applied: AppliedRate | null = null
  let manualError = false
  if (foreign) {
    if (manualText !== null) {
      const v = parseRate(manualText)
      if (v) applied = { rate: rateFromDisplay(v, currency, groupCurrency), source: 'manual', date: today() }
      else manualError = true
    } else if (!fresh && existing && existing.currency === currency && existing.rate) {
      applied = { rate: existing.rate, source: existing.rateSource ?? 'bccr', date: existing.rateDate ?? today() }
    } else if (rates.status === 'ready' && rates.rates) {
      applied = { rate: rateBetween(rates.rates, currency, groupCurrency), source: 'bccr', date: rates.rates.date }
    }
  }

  const conversion: ConversionInput =
    foreign && applied && amount
      ? { ...applied, groupAmount: convertAmount(amount, currency, groupCurrency, applied.rate) }
      : null
  const missing = foreign && !applied
  const waiting = missing && manualText === null && rates.status === 'loading'

  return {
    foreign,
    conversion,
    /** Para validar al guardar: falta el tipo de cambio (o todavía se está buscando). */
    rateError: missing ? (waiting ? 'Espera un momento: se está buscando el tipo de cambio.' : 'Escribe el tipo de cambio.') : null,
    field: foreign ? (
      <ConversionBox
        from={currency}
        to={groupCurrency}
        amount={amount}
        applied={applied}
        waiting={waiting}
        manualText={manualText}
        manualError={manualError}
        canReset={manualText !== null || (!fresh && !!existing?.rate && existing.currency === currency && existing.rateSource === 'manual')}
        onEdit={() => setManualText(applied ? formatRate(displayRate(applied.rate, currency, groupCurrency).value) : '')}
        onChange={setManualText}
        onReset={() => {
          setManualText(null)
          setFresh(true)
        }}
      />
    ) : null,
  }
}

function today() {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}


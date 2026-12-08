import { useMemo, useState } from 'react'
import { IonButton, IonIcon, IonItem, IonLabel, IonList, IonNote, IonSegment, IonSegmentButton } from '@ionic/react'
import { chevronBack, chevronForward } from 'ionicons/icons'
import { CurrencySegmented } from '../../components/pickers'
import { categoryInfo, type CategoryId } from '../../lib/categories'
import { toGroupCurrency } from '../../lib/fx'
import { CURRENCIES, CURRENCY_INFO, formatAmount, lastUsedCurrency, type Currency } from '../../lib/money'
import {
  monthAbbrev,
  percentChange,
  periodLabel,
  periodOf,
  periodShortLabel,
  periodStats,
  periodTotal,
  samePeriod,
  shiftPeriod,
  trend,
  type Period,
} from '../../lib/stats'
import { useGroupData } from './groupData'

const dayFmt = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short' })
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Barra horizontal proporcional (0–1). */
const Bar = ({ value }: { value: number }) => (
  <div className="stat-bar" aria-hidden="true">
    <div style={{ width: `${Math.max(value * 100, value > 0 ? 2 : 0)}%` }} />
  </div>
)

export function StatsTab() {
  const { expenses, group, members, name, me } = useGroupData()
  // Se fija al abrir la pestaña (no en cada dibujo).
  const [now] = useState(() => new Date())
  const [monthly, setMonthly] = useState(true)
  const [period, setPeriod] = useState<Period>(() => periodOf(now, true))
  const [open, setOpen] = useState<CategoryId | null>(null)

  // Todo en la moneda del grupo; solo los grupos viejos sin moneda eligen moneda aquí.
  const live = useMemo(
    () => toGroupCurrency(expenses.filter((e) => !e.deletedAt), group.currency),
    [expenses, group.currency],
  )
  const used = CURRENCIES.filter((c) => live.some((e) => e.currency === c))
  const [picked, setPicked] = useState<Currency | null>(null)
  const currency: Currency =
    picked && used.includes(picked) ? picked : group.currency && used.includes(group.currency) ? group.currency : lastUsedCurrency(live)

  const current = periodOf(now, monthly)
  const index = (p: Period) => p.year * 12 + (p.month ?? 0)
  const isLatest = index(period) >= index(current)

  const stats = periodStats(live, currency, period)
  const prev = shiftPeriod(period, -1)
  const prevTotal = periodTotal(live, currency, prev)
  const change = percentChange(stats.total, prevTotal)
  const series = trend(live, currency, period)
  const maxTrend = Math.max(...series.map((s) => s.total), 1)
  const fmt = (n: number) => formatAmount(n, currency)
  const who = (uid: string) => (uid === me ? `${name(uid)} (tú)` : name(uid))

  if (live.length === 0) {
    return (
      <div className="card center">
        <p style={{ margin: 0, fontWeight: 600 }}>Todavía no hay gastos.</p>
        <p className="muted" style={{ margin: '4px 0 0' }}>
          Cuando anoten gastos, aquí verán en qué se va la plata cada mes.
        </p>
      </div>
    )
  }

  const switchKind = (m: boolean) => {
    setMonthly(m)
    setOpen(null)
    // Al pasar a "Año" se queda en el año que se estaba viendo; al volver a "Mes", en el mes actual de ese año.
    setPeriod(m ? (period.year === current.year ? periodOf(now, true) : { year: period.year, month: 11 }) : { year: period.year, month: null })
  }
  const move = (delta: number) => {
    setOpen(null)
    setPeriod(shiftPeriod(period, delta))
  }

  let comparison: string
  if (prevTotal === 0) comparison = `Sin gastos en ${periodShortLabel(prev)} para comparar.`
  else if (stats.total === prevTotal) comparison = `Igual que en ${periodShortLabel(prev)}.`
  else
    comparison = `${fmt(Math.abs(stats.total - prevTotal))} ${stats.total > prevTotal ? 'más' : 'menos'} que en ${periodShortLabel(prev)} (${change! > 0 ? '+' : ''}${change} %).`

  const maxCat = stats.byCategory[0]?.total ?? 1
  const maxPaid = Math.max(...stats.byPerson.map((p) => p.paid), 1)
  // Incluye a quien ya salió del grupo si tiene gastos en el periodo.
  const people = [
    ...members.map((m) => stats.byPerson.find((p) => p.id === m.id) ?? { id: m.id, paid: 0, share: 0 }),
    ...stats.byPerson.filter((p) => !members.some((m) => m.id === p.id)),
  ].sort((a, b) => b.paid - a.paid || b.share - a.share)

  return (
    <>
      <IonSegment
        className="currency-segment"
        aria-label="Periodo"
        value={monthly ? 'mes' : 'año'}
        onIonChange={(e) => switchKind(e.detail.value === 'mes')}
      >
        <IonSegmentButton value="mes">
          <IonLabel>Mes</IonLabel>
        </IonSegmentButton>
        <IonSegmentButton value="año">
          <IonLabel>Año</IonLabel>
        </IonSegmentButton>
      </IonSegment>

      {used.length > 1 && (
        <CurrencySegmented label="Moneda" options={used} value={currency} onChange={setPicked} />
      )}

      <div className="period-nav">
        <IonButton fill="clear" onClick={() => move(-1)} aria-label={monthly ? 'Mes anterior' : 'Año anterior'}>
          <IonIcon slot="icon-only" icon={chevronBack} aria-hidden="true" />
        </IonButton>
        <h2 aria-live="polite">{capital(periodLabel(period))}</h2>
        <IonButton fill="clear" onClick={() => move(1)} disabled={isLatest} aria-label={monthly ? 'Mes siguiente' : 'Año siguiente'}>
          <IonIcon slot="icon-only" icon={chevronForward} aria-hidden="true" />
        </IonButton>
      </div>

      <section className="card stat-total" aria-label="Total gastado">
        <p className="muted">Total gastado{used.length > 1 ? ` en ${CURRENCY_INFO[currency].name.toLowerCase()}` : ''}</p>
        <p className="stat-big money">{fmt(stats.total)}</p>
        <p className="muted">
          {stats.count} {stats.count === 1 ? 'gasto' : 'gastos'} · {comparison}
        </p>
      </section>

      <h3 className="section-title">{monthly ? 'Últimos 6 meses' : `Mes a mes en ${period.year}`}</h3>
      <div className="card trend" role="group" aria-label="Tendencia">
        {series.map((s) => {
          const selected = samePeriod(s.period, period)
          const label = `${capital(periodLabel(s.period))}: ${fmt(s.total)}`
          return (
            <button
              key={`${s.period.year}-${s.period.month}`}
              type="button"
              className={`trend-col${selected ? ' selected' : ''}`}
              aria-label={label}
              aria-current={selected ? 'true' : undefined}
              title={label}
              onClick={() => {
                setOpen(null)
                setMonthly(true)
                setPeriod(s.period)
              }}
            >
              <span className="trend-bar">
                <span style={{ height: `${(s.total / maxTrend) * 100}%` }} />
              </span>
              <span className="trend-label">{monthAbbrev(s.period.month!)}</span>
            </button>
          )
        })}
      </div>

      {stats.count === 0 ? (
        <div className="card center">
          <p style={{ margin: 0 }}>
            No hay gastos en {monthly ? periodShortLabel(period) : period.year}
            {used.length > 1 ? ` en ${CURRENCY_INFO[currency].name.toLowerCase()}` : ''}.
          </p>
        </div>
      ) : (
        <>
          <h3 className="section-title">Por categoría</h3>
          <IonList inset aria-label="Por categoría">
            {stats.byCategory.map((c) => {
              const info = categoryInfo(c.id)
              const pct = Math.round((c.total / stats.total) * 100)
              const isOpen = open === c.id
              return (
                <div key={c.id}>
                  <IonItem
                    button
                    detail={false}
                    onClick={() => setOpen(isOpen ? null : c.id)}
                    aria-expanded={isOpen}
                    className="stat-row"
                  >
                    <span slot="start" className="entry-icon" aria-hidden="true">
                      {info.emoji}
                    </span>
                    <IonLabel>
                      <h2>{info.label}</h2>
                      <Bar value={c.total / maxCat} />
                      <p>
                        {c.items.length} {c.items.length === 1 ? 'gasto' : 'gastos'} · {pct} %
                      </p>
                    </IonLabel>
                    <IonNote slot="end" className="money entry-amount">
                      {fmt(c.total)}
                    </IonNote>
                  </IonItem>
                  {isOpen &&
                    c.items.map((e) => (
                      <IonItem key={e.id} routerLink={`/g/${group.id}/estadisticas/${e.id}`} detail className="stat-sub">
                        <IonLabel>
                          <h3>{e.title}</h3>
                          <p>{dayFmt.format(e.date.toDate())}</p>
                        </IonLabel>
                        <IonNote slot="end" className="money">
                          {fmt(e.amount)}
                        </IonNote>
                      </IonItem>
                    ))}
                </div>
              )
            })}
          </IonList>
          <p className="footnote">
            La categoría se pone sola según el nombre del gasto. Si alguna está mal, toca la categoría, luego el gasto, y
            cámbiala.
          </p>

          <h3 className="section-title">Quién pagó</h3>
          <IonList inset aria-label="Quién pagó">
            {people.map((p) => (
              <IonItem key={p.id}>
                <IonLabel>
                  <h2>{who(p.id)}</h2>
                  <Bar value={p.paid / maxPaid} />
                  <p>Le tocó {fmt(p.share)}</p>
                </IonLabel>
                <IonNote slot="end" className="money entry-amount">
                  {fmt(p.paid)}
                </IonNote>
              </IonItem>
            ))}
          </IonList>
          <p className="footnote">"Le tocó" es su parte de los gastos. Los pagos entre ustedes no cuentan como gasto.</p>
        </>
      )}
    </>
  )
}

import { Link } from 'react-router-dom'
import { simplifyDebts } from '../../lib/debts'
import { CURRENCIES, CURRENCY_INFO, formatAmount } from '../../lib/money'
import { debtPhrase } from '../../lib/phrases'
import { useGroupData } from './GroupLayout'

export function BalancesTab() {
  const { balances, group, members, name, me } = useGroupData()
  const used = CURRENCIES.filter((c) => balances[c] && Object.values(balances[c]!).some((v) => v !== 0))

  if (used.length === 0) {
    return (
      <section className="card success" role="status">
        <p>
          <strong>Todo está saldado.</strong>
        </p>
        <p>Nadie le debe nada a nadie.</p>
      </section>
    )
  }

  return (
    <>
      {used.map((currency) => {
        const b = balances[currency]!
        const transfers = simplifyDebts(b)
        return (
          <section key={currency} className="card" aria-labelledby={`bal-${currency}`}>
            <h2 id={`bal-${currency}`}>
              {CURRENCY_INFO[currency].symbol} {CURRENCY_INFO[currency].name}
            </h2>

            <h3 className="subhead">Quién le debe a quién</h3>
            {transfers.length === 0 ? (
              <p>En {CURRENCY_INFO[currency].name.toLowerCase()} todo está saldado.</p>
            ) : (
              <ul className="debt-list">
                {transfers.map((t) => (
                  <li key={`${t.from}-${t.to}`} className="debt">
                    <p className="debt-text">{debtPhrase(t.from, t.to, me, name, formatAmount(t.amount, currency))}</p>
                    <Link
                      className="btn btn-secondary btn-small"
                      to={`/g/${group.id}/pago/nuevo?from=${t.from}&to=${t.to}&currency=${currency}&amount=${t.amount}`}
                    >
                      Marcar como pagado
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            <h3 className="subhead">Saldo de cada persona</h3>
            <ul className="balance-list">
              {members.map((m) => {
                const v = b[m.id] ?? 0
                return (
                  <li key={m.id} className="balance">
                    <span>{m.id === me ? `${m.name} (tú)` : m.name}</span>
                    <span className={v > 0 ? 'pos' : v < 0 ? 'neg' : 'zero'}>
                      {v > 0 ? 'Le deben ' : v < 0 ? 'Debe ' : ''}
                      {v === 0 ? 'Al día' : formatAmount(Math.abs(v), currency)}
                    </span>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
      <Link className="btn btn-secondary" to={`/g/${group.id}/pago/nuevo`}>
        Registrar otro pago
      </Link>
    </>
  )
}

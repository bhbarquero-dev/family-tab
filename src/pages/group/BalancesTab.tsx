import { IonButton, IonItem, IonLabel, IonList, IonNote } from '@ionic/react'
import { simplifyDebts } from '../../lib/debts'
import { CURRENCIES, CURRENCY_INFO, formatAmount } from '../../lib/money'
import { debtPhrase } from '../../lib/phrases'
import { CurrencyNotice } from './CurrencyNotice'
import { useGroupData } from './groupData'

export function BalancesTab() {
  const { balances, group, members, name, me } = useGroupData()
  const used = CURRENCIES.filter((c) => balances[c] && Object.values(balances[c]!).some((v) => v !== 0))

  if (used.length === 0) {
    return (
      <>
      <CurrencyNotice tab="saldos" />
      <div className="card center" role="status">
        <p style={{ margin: 0, fontSize: '2.4rem' }} aria-hidden="true">
          ✅
        </p>
        <p style={{ margin: 0, fontWeight: 600 }}>Todo está saldado.</p>
        <p className="muted" style={{ margin: '4px 0 0' }}>
          Nadie le debe nada a nadie.
        </p>
      </div>
      </>
    )
  }

  return (
    <>
      <CurrencyNotice tab="saldos" />
      {used.map((currency) => {
        const b = balances[currency]!
        const transfers = simplifyDebts(b)
        return (
          <section key={currency} aria-labelledby={`bal-${currency}`}>
            <h2 className="section-title big" id={`bal-${currency}`}>
              {CURRENCY_INFO[currency].symbol} {CURRENCY_INFO[currency].name}
            </h2>

            <h3 className="section-title">Quién le debe a quién</h3>
            <IonList inset>
              {transfers.map((t) => (
                <IonItem key={`${t.from}-${t.to}`} lines="full">
                  <IonLabel className="ion-text-wrap">
                    <h2 className="debt-phrase">{debtPhrase(t.from, t.to, me, name, formatAmount(t.amount, currency))}</h2>
                    <IonButton
                      shape="round"
                      fill="solid"
                      className="mark-paid"
                      routerLink={`/g/${group.id}/saldos/pago/nuevo?from=${t.from}&to=${t.to}&currency=${currency}&amount=${t.amount}`}
                    >
                      Marcar como pagado
                    </IonButton>
                  </IonLabel>
                </IonItem>
              ))}
            </IonList>

            <h3 className="section-title">Saldo de cada persona</h3>
            <IonList inset>
              {members.map((m) => {
                const v = b[m.id] ?? 0
                return (
                  <IonItem key={m.id}>
                    <IonLabel>{m.id === me ? `${m.name} (tú)` : m.name}</IonLabel>
                    <IonNote slot="end" color={v > 0 ? 'success' : v < 0 ? 'danger' : 'medium'} className="money balance">
                      {v > 0 ? 'Le deben ' : v < 0 ? 'Debe ' : ''}
                      {v === 0 ? 'Al día' : formatAmount(Math.abs(v), currency)}
                    </IonNote>
                  </IonItem>
                )
              })}
            </IonList>
          </section>
        )
      })}
      <div className="actions">
        <IonButton expand="block" shape="round" fill="outline" routerLink={`/g/${group.id}/saldos/pago/nuevo`}>
          Registrar otro pago
        </IonButton>
      </div>
    </>
  )
}

import { Block, BlockTitle, Button, List, ListItem } from 'konsta/react'
import { simplifyDebts } from '../../lib/debts'
import { CURRENCIES, CURRENCY_INFO, formatAmount } from '../../lib/money'
import { debtPhrase } from '../../lib/phrases'
import { useGroupData } from './GroupLayout'

export function BalancesTab() {
  const { balances, group, members, name, me } = useGroupData()
  const used = CURRENCIES.filter((c) => balances[c] && Object.values(balances[c]!).some((v) => v !== 0))

  if (used.length === 0) {
    return (
      <Block strong inset className="text-center" role="status">
        <p className="text-[40px]" aria-hidden="true">
          ✅
        </p>
        <p className="font-semibold">Todo está saldado.</p>
        <p className="mt-1 text-black/60">Nadie le debe nada a nadie.</p>
      </Block>
    )
  }

  return (
    <>
      {used.map((currency) => {
        const b = balances[currency]!
        const transfers = simplifyDebts(b)
        return (
          <section key={currency} aria-labelledby={`bal-${currency}`}>
            <BlockTitle large component="h2" id={`bal-${currency}`}>
              {CURRENCY_INFO[currency].symbol} {CURRENCY_INFO[currency].name}
            </BlockTitle>

            <BlockTitle>Quién le debe a quién</BlockTitle>
            <List strong inset>
              {transfers.map((t) => (
                <ListItem
                  key={`${t.from}-${t.to}`}
                  title={
                    <span className="text-[18px] font-semibold">
                      {debtPhrase(t.from, t.to, me, name, formatAmount(t.amount, currency))}
                    </span>
                  }
                  text={
                    <Button
                      tonal
                      rounded
                      className="mt-2 !w-auto"
                      href={`#/g/${group.id}/pago/nuevo?from=${t.from}&to=${t.to}&currency=${currency}&amount=${t.amount}`}
                    >
                      Marcar como pagado
                    </Button>
                  }
                />
              ))}
            </List>

            <BlockTitle>Saldo de cada persona</BlockTitle>
            <List strong inset>
              {members.map((m) => {
                const v = b[m.id] ?? 0
                return (
                  <ListItem
                    key={m.id}
                    title={m.id === me ? `${m.name} (tú)` : m.name}
                    after={
                      <span className={`money font-semibold ${v > 0 ? 'text-green-700' : v < 0 ? 'text-red-600' : 'text-black/50'}`}>
                        {v > 0 ? 'Le deben ' : v < 0 ? 'Debe ' : ''}
                        {v === 0 ? 'Al día' : formatAmount(Math.abs(v), currency)}
                      </span>
                    }
                  />
                )
              })}
            </List>
          </section>
        )
      })}
      <div className="mx-4 mt-4">
        <Button large rounded outline href={`#/g/${group.id}/pago/nuevo`}>
          Registrar otro pago
        </Button>
      </div>
    </>
  )
}

// Frases sobre deudas y pagos, en segunda persona cuando te involucran.

type Name = (uid: string) => string

/** "Luis te debe" · "Le debes … a Ana" · "Luis le debe … a Ana" */
export function debtPhrase(from: string, to: string, me: string, name: Name, amount: string): string {
  if (to === me) return `${name(from)} te debe ${amount}`
  if (from === me) return `Le debes ${amount} a ${name(to)}`
  return `${name(from)} le debe ${amount} a ${name(to)}`
}

/** "Luis te pagó" · "Le pagaste a Ana" · "Luis le pagó a Ana" */
export function paymentPhrase(from: string, to: string, me: string, name: Name): string {
  if (to === me) return `${name(from)} te pagó`
  if (from === me) return `Le pagaste a ${name(to)}`
  return `${name(from)} le pagó a ${name(to)}`
}

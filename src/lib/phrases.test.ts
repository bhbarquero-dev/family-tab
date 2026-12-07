import { expect, it } from 'vitest'
import { debtPhrase, paymentPhrase } from './phrases'

const name = (uid: string) => ({ a: 'Ana', l: 'Luis', p: 'Pepe' })[uid]!

it('habla en segunda persona cuando te involucra', () => {
  expect(debtPhrase('l', 'a', 'a', name, '₡6 000')).toBe('Luis te debe ₡6 000')
  expect(debtPhrase('a', 'l', 'a', name, '₡6 000')).toBe('Le debes ₡6 000 a Luis')
  expect(debtPhrase('l', 'p', 'a', name, '₡6 000')).toBe('Luis le debe ₡6 000 a Pepe')
  expect(paymentPhrase('l', 'a', 'a', name)).toBe('Luis te pagó')
  expect(paymentPhrase('a', 'l', 'a', name)).toBe('Le pagaste a Luis')
  expect(paymentPhrase('l', 'p', 'a', name)).toBe('Luis le pagó a Pepe')
})

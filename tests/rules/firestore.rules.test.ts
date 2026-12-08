import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { readFileSync } from 'node:fs'
import { doc, getDoc, getDocs, collection, query, where, setDoc, updateDoc, deleteDoc, serverTimestamp, Timestamp, writeBatch } from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { CATEGORY_IDS } from '../../src/lib/categories'

let env: RulesTestEnvironment

const ANA = { uid: 'ana', email: 'ana@example.com' }
const LUIS = { uid: 'luis', email: 'luis@example.com' }
const PEPE = { uid: 'pepe', email: 'pepe@example.com' } // permitido, pero no está en el grupo
const INTRUSO = { uid: 'intruso', email: 'intruso@example.com' } // no está en la lista

function as(user: { uid: string; email: string }, verified = true) {
  return env.authenticatedContext(user.uid, { email: user.email, email_verified: verified }).firestore()
}

const GID = 'g1'

function expense(by: string, overrides: Record<string, unknown> = {}) {
  return {
    title: 'Supermercado',
    amount: 12000,
    currency: 'CRC',
    paidBy: by,
    shares: { ana: 1, luis: 1 },
    date: Timestamp.fromDate(new Date('2026-12-01')),
    createdBy: by,
    updatedBy: by,
    updatedAt: serverTimestamp(),
    ...overrides,
  }
}

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-family-tab',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  })
})

afterAll(async () => {
  await env?.cleanup()
})

beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    for (const u of [ANA, LUIS, PEPE]) await setDoc(doc(db, 'allowed', u.email), {})
    await setDoc(doc(db, 'groups', GID), {
      name: 'Familia',
      currencies: ['CRC'], // grupo viejo: antes cada grupo tenía sus monedas
      memberIds: ['ana', 'luis'],
      createdBy: 'ana',
      createdAt: Timestamp.now(),
    })
    await setDoc(doc(db, 'groups', GID, 'expenses', 'e1'), {
      ...expense('ana'),
      updatedAt: Timestamp.now(),
    })
  })
})

describe('lista de acceso', () => {
  it('cada usuario puede comprobar solo su propio correo', async () => {
    await assertSucceeds(getDoc(doc(as(ANA), 'allowed', ANA.email)))
    await assertSucceeds(getDoc(doc(as(INTRUSO), 'allowed', INTRUSO.email)))
    await assertFails(getDoc(doc(as(ANA), 'allowed', LUIS.email)))
  })

  it('nadie puede listar ni escribir la lista desde la app', async () => {
    await assertFails(getDocs(collection(as(ANA), 'allowed')))
    await assertFails(setDoc(doc(as(INTRUSO), 'allowed', INTRUSO.email), {}))
    await assertFails(deleteDoc(doc(as(ANA), 'allowed', ANA.email)))
  })

  it('un usuario sin sesión no lee nada', async () => {
    const db = env.unauthenticatedContext().firestore()
    await assertFails(getDoc(doc(db, 'groups', GID)))
    await assertFails(getDoc(doc(db, 'users', 'ana')))
  })

  it('un correo fuera de la lista no lee ni escribe', async () => {
    const db = as(INTRUSO)
    await assertFails(getDoc(doc(db, 'users', 'ana')))
    await assertFails(setDoc(doc(db, 'users', INTRUSO.uid), { name: 'Intruso', updatedAt: serverTimestamp() }))
    await assertFails(
      setDoc(doc(db, 'groups', 'g2'), {
        name: 'X',
        currencies: ['CRC'],
        memberIds: [INTRUSO.uid],
        createdBy: INTRUSO.uid,
        createdAt: serverTimestamp(),
      }),
    )
  })

  it('un correo sin verificar no tiene acceso', async () => {
    await assertFails(getDoc(doc(as(ANA, false), 'groups', GID)))
  })
})

describe('perfiles', () => {
  it('cada uno edita solo su perfil', async () => {
    await assertSucceeds(setDoc(doc(as(ANA), 'users', 'ana'), { name: 'Mamá', photoURL: null, updatedAt: serverTimestamp() }))
    await assertFails(setDoc(doc(as(ANA), 'users', 'luis'), { name: 'Hackeado', updatedAt: serverTimestamp() }))
  })

  it('rechaza nombres vacíos o campos extra', async () => {
    await assertFails(setDoc(doc(as(ANA), 'users', 'ana'), { name: '', updatedAt: serverTimestamp() }))
    await assertFails(setDoc(doc(as(ANA), 'users', 'ana'), { name: 'Ana', admin: true, updatedAt: serverTimestamp() }))
  })
})

describe('grupos', () => {
  it('los miembros leen el grupo; los demás no', async () => {
    await assertSucceeds(getDoc(doc(as(LUIS), 'groups', GID)))
    await assertFails(getDoc(doc(as(PEPE), 'groups', GID)))
  })

  it('la consulta "mis grupos" funciona para miembros', async () => {
    const db = as(ANA)
    await assertSucceeds(getDocs(query(collection(db, 'groups'), where('memberIds', 'array-contains', 'ana'))))
  })

  it('crear grupo: sin monedas, y el creador debe ser miembro', async () => {
    const base = { name: 'Viaje', memberIds: ['pepe'], createdBy: 'pepe', createdAt: serverTimestamp() }
    await assertSucceeds(setDoc(doc(as(PEPE), 'groups', 'g2'), base))
    await assertFails(setDoc(doc(as(PEPE), 'groups', 'g3'), { ...base, memberIds: ['ana'] }))
    await assertFails(setDoc(doc(as(PEPE), 'groups', 'g4'), { ...base, currencies: ['MXN'] }))
    await assertFails(setDoc(doc(as(PEPE), 'groups', 'g5'), { ...base, createdBy: 'ana' }))
    await assertFails(setDoc(doc(as(PEPE), 'groups', 'g6'), { ...base, extra: true }))
  })

  it('un grupo viejo (con monedas guardadas) se puede renombrar', async () => {
    await assertSucceeds(updateDoc(doc(as(LUIS), 'groups', GID), { name: 'Casa' }))
  })

  it('un no miembro no puede meterse al grupo', async () => {
    await assertFails(updateDoc(doc(as(PEPE), 'groups', GID), { memberIds: ['ana', 'luis', 'pepe'] }))
  })

  it('un miembro puede agregar a otro', async () => {
    await assertSucceeds(updateDoc(doc(as(LUIS), 'groups', GID), { memberIds: ['ana', 'luis', 'pepe'] }))
  })

  it('solo el creador borra el grupo', async () => {
    await assertFails(deleteDoc(doc(as(LUIS), 'groups', GID)))
    await assertSucceeds(deleteDoc(doc(as(ANA), 'groups', GID)))
  })
})

describe('gastos', () => {
  const ref = (db: ReturnType<typeof as>, id = 'e2') => doc(db, 'groups', GID, 'expenses', id)

  it('un miembro crea un gasto válido', async () => {
    await assertSucceeds(setDoc(ref(as(LUIS)), expense('luis')))
  })

  it('un no miembro no lee ni crea gastos', async () => {
    await assertFails(getDoc(ref(as(PEPE), 'e1')))
    await assertFails(setDoc(ref(as(PEPE)), expense('pepe', { paidBy: 'ana' })))
  })

  it('rechaza montos inválidos', async () => {
    const db = as(ANA)
    await assertFails(setDoc(ref(db), expense('ana', { amount: 0 })))
    await assertFails(setDoc(ref(db), expense('ana', { amount: -5 })))
    await assertFails(setDoc(ref(db), expense('ana', { amount: 10.5 })))
    await assertFails(setDoc(ref(db), expense('ana', { amount: '100' })))
  })

  it('acepta cualquiera de las 3 monedas, aunque un grupo viejo diga otra cosa', async () => {
    await assertSucceeds(setDoc(ref(as(ANA)), expense('ana', { currency: 'EUR' })))
    await assertSucceeds(setDoc(ref(as(ANA)), expense('ana', { currency: 'USD', amount: 2550 })))
  })

  it('la categoría es opcional y solo de la lista', async () => {
    const db = as(ANA)
    await assertSucceeds(setDoc(ref(db, 'e3'), expense('ana', { category: 'salud' })))
    await assertSucceeds(updateDoc(ref(db, 'e3'), { category: 'otros', updatedBy: 'ana', updatedAt: serverTimestamp() }))
    await assertFails(setDoc(ref(db, 'e4'), expense('ana', { category: 'casino' })))
    await assertFails(setDoc(ref(db, 'e4'), expense('ana', { category: 3 })))
  })

  it('la lista de categorías es la misma que la de la app', () => {
    const list = readFileSync('firestore.rules', 'utf8').match(/d\.category in \[([^\]]+)\]/)![1]
    expect([...list.matchAll(/'([a-z]+)'/g)].map((m) => m[1])).toEqual([...CATEGORY_IDS])
  })

  it('rechaza monedas desconocidas', async () => {
    await assertFails(setDoc(ref(as(ANA)), expense('ana', { currency: 'MXN' })))
  })

  it('pagador y participantes deben ser miembros', async () => {
    const db = as(ANA)
    await assertFails(setDoc(ref(db), expense('ana', { paidBy: 'pepe' })))
    await assertFails(setDoc(ref(db), expense('ana', { shares: { ana: 1, pepe: 1 } })))
  })

  it('no se puede firmar como otra persona', async () => {
    await assertFails(setDoc(ref(as(ANA)), expense('ana', { createdBy: 'luis' })))
    await assertFails(setDoc(ref(as(ANA)), expense('ana', { updatedBy: 'luis' })))
  })

  it('cualquier miembro edita y marca como borrado, sin cambiar el autor', async () => {
    const db = as(LUIS)
    await assertSucceeds(
      updateDoc(ref(db, 'e1'), { amount: 15000, updatedBy: 'luis', updatedAt: serverTimestamp() }),
    )
    await assertSucceeds(
      updateDoc(ref(db, 'e1'), { deletedAt: serverTimestamp(), updatedBy: 'luis', updatedAt: serverTimestamp() }),
    )
    await assertFails(
      updateDoc(ref(db, 'e1'), { createdBy: 'luis', updatedBy: 'luis', updatedAt: serverTimestamp() }),
    )
  })

  it('no acepta fechas futuras, salvo un día de margen por la zona horaria', async () => {
    const db = as(ANA)
    const inHours = (h: number) => Timestamp.fromMillis(Date.now() + h * 3600_000)
    await assertSucceeds(setDoc(ref(db, 'hoy'), expense('ana', { date: inHours(12) })))
    await assertFails(setDoc(ref(db, 'futuro'), expense('ana', { date: inHours(72) })))
    await assertFails(
      updateDoc(ref(db, 'e1'), { date: inHours(72), updatedBy: 'ana', updatedAt: serverTimestamp() }),
    )
  })

  it('un gasto viejo con fecha futura se edita y borra si no cambia la fecha', async () => {
    const future = Timestamp.fromMillis(Date.now() + 30 * 86400_000)
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'groups', GID, 'expenses', 'f1'), { ...expense('ana', { date: future }), updatedAt: Timestamp.now() })
    })
    const db = as(LUIS)
    await assertSucceeds(updateDoc(ref(db, 'f1'), { amount: 500, updatedBy: 'luis', updatedAt: serverTimestamp() }))
    await assertSucceeds(
      updateDoc(ref(db, 'f1'), { deletedAt: serverTimestamp(), updatedBy: 'luis', updatedAt: serverTimestamp() }),
    )
  })

  it('no se puede borrar físicamente', async () => {
    await assertFails(deleteDoc(ref(as(ANA), 'e1')))
  })
})

describe('pagos', () => {
  const settlement = (by: string, o: Record<string, unknown> = {}) => ({
    from: 'luis',
    to: 'ana',
    amount: 6000,
    currency: 'CRC',
    date: Timestamp.now(),
    createdBy: by,
    updatedBy: by,
    updatedAt: serverTimestamp(),
    ...o,
  })
  const ref = (db: ReturnType<typeof as>) => doc(db, 'groups', GID, 'settlements', 's1')

  it('un miembro registra un pago válido', async () => {
    await assertSucceeds(setDoc(ref(as(LUIS)), settlement('luis')))
  })

  it('un pago puede ser en cualquier moneda', async () => {
    await assertSucceeds(setDoc(ref(as(LUIS)), settlement('luis', { currency: 'EUR', amount: 500 })))
    await assertFails(setDoc(ref(as(LUIS)), settlement('luis', { currency: 'MXN' })))
  })

  it('rechaza pagos a uno mismo o a no miembros', async () => {
    await assertFails(setDoc(ref(as(LUIS)), settlement('luis', { to: 'luis' })))
    await assertFails(setDoc(ref(as(LUIS)), settlement('luis', { to: 'pepe' })))
  })
})

describe('moneda del grupo', () => {
  const conv = (o: Record<string, unknown> = {}) => ({
    rate: 445.26,
    groupAmount: 4453, // $10,00 → ₡4 452,6
    rateSource: 'bccr',
    rateDate: '2026-12-07',
    ...o,
  })
  const ref = (db: ReturnType<typeof as>, id = 'e2') => doc(db, 'groups', GID, 'expenses', id)
  const setCurrency = (c: string) =>
    env.withSecurityRulesDisabled(async (ctx) => {
      await updateDoc(doc(ctx.firestore(), 'groups', GID), { currency: c })
    })

  it('crear un grupo con moneda; solo CRC, USD o EUR', async () => {
    const base = { name: 'Viaje', memberIds: ['pepe'], createdBy: 'pepe', createdAt: serverTimestamp() }
    await assertSucceeds(setDoc(doc(as(PEPE), 'groups', 'g2'), { ...base, currency: 'USD' }))
    await assertFails(setDoc(doc(as(PEPE), 'groups', 'g3'), { ...base, currency: 'MXN' }))
  })

  it('en un grupo viejo sin moneda, la conversión es opcional', async () => {
    await assertSucceeds(setDoc(ref(as(LUIS)), expense('luis', { currency: 'USD', amount: 1000 })))
    await assertSucceeds(setDoc(ref(as(LUIS), 'e3'), expense('luis', { currency: 'USD', amount: 1000, ...conv() })))
  })

  it('en la moneda del grupo no lleva conversión', async () => {
    await setCurrency('CRC')
    await assertSucceeds(setDoc(ref(as(LUIS)), expense('luis')))
    await assertFails(setDoc(ref(as(LUIS), 'e3'), expense('luis', conv({ rate: 1, groupAmount: 12000 }))))
  })

  it('en otra moneda la conversión es obligatoria y debe cuadrar', async () => {
    await setCurrency('CRC')
    const usd = { currency: 'USD', amount: 1000 }
    await assertFails(setDoc(ref(as(LUIS)), expense('luis', usd)))
    await assertSucceeds(setDoc(ref(as(LUIS)), expense('luis', { ...usd, ...conv() })))
    await assertSucceeds(setDoc(ref(as(LUIS), 'e3'), expense('luis', { ...usd, ...conv({ rate: 500, groupAmount: 5000, rateSource: 'manual' }) })))
    // groupAmount que no corresponde al tipo de cambio
    await assertFails(setDoc(ref(as(LUIS), 'e4'), expense('luis', { ...usd, ...conv({ groupAmount: 9999 }) })))
    // tipo de cambio inválido, fuente desconocida, fecha mal escrita, campos sueltos
    await assertFails(setDoc(ref(as(LUIS), 'e5'), expense('luis', { ...usd, ...conv({ rate: 0 }) })))
    await assertFails(setDoc(ref(as(LUIS), 'e6'), expense('luis', { ...usd, ...conv({ rateSource: 'yo' }) })))
    await assertFails(setDoc(ref(as(LUIS), 'e7'), expense('luis', { ...usd, ...conv({ rateDate: 'hoy' }) })))
    await assertFails(setDoc(ref(as(LUIS), 'e8'), expense('luis', { ...usd, groupAmount: 4453 })))
  })

  it('convierte a un grupo en dólares (de colones, con decimales)', async () => {
    await setCurrency('USD')
    // ₡10 000 → $22,46
    await assertSucceeds(setDoc(ref(as(LUIS)), expense('luis', { amount: 10000, ...conv({ rate: 1 / 445.26, groupAmount: 2246 }) })))
    // un monto mínimo nunca queda en 0
    await assertSucceeds(setDoc(ref(as(LUIS), 'e3'), expense('luis', { amount: 1, ...conv({ rate: 1 / 445.26, groupAmount: 1 }) })))
  })

  it('los pagos siguen las mismas reglas', async () => {
    await setCurrency('CRC')
    const s = {
      from: 'luis', to: 'ana', amount: 1000, currency: 'USD', date: Timestamp.now(),
      createdBy: 'luis', updatedBy: 'luis', updatedAt: serverTimestamp(),
    }
    const sref = doc(as(LUIS), 'groups', GID, 'settlements', 's1')
    await assertFails(setDoc(sref, s))
    await assertSucceeds(setDoc(sref, { ...s, ...conv() }))
  })

  it('elegir la moneda de un grupo viejo convierte todo en un mismo lote', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore()
      for (let i = 0; i < 30; i++)
        await setDoc(doc(db, 'groups', GID, 'expenses', `u${i}`), { ...expense('ana', { currency: 'USD', amount: 1000 }), updatedAt: Timestamp.now() })
    })
    const db = as(LUIS)
    const batch = writeBatch(db)
    for (let i = 0; i < 30; i++)
      batch.update(doc(db, 'groups', GID, 'expenses', `u${i}`), { ...conv(), updatedBy: 'luis', updatedAt: serverTimestamp() })
    batch.update(doc(db, 'groups', GID), { currency: 'CRC' })
    await assertSucceeds(batch.commit())
  })

  it('el mismo lote sin convertir un gasto en otra moneda se rechaza', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'groups', GID, 'expenses', 'u1'), { ...expense('ana', { currency: 'USD', amount: 1000 }), updatedAt: Timestamp.now() })
    })
    const db = as(LUIS)
    const batch = writeBatch(db)
    batch.update(doc(db, 'groups', GID, 'expenses', 'u1'), { title: 'Otro', updatedBy: 'luis', updatedAt: serverTimestamp() })
    batch.update(doc(db, 'groups', GID), { currency: 'CRC' })
    await assertFails(batch.commit())
  })
})

describe('tipo de cambio del día', () => {
  const rates = (by: string, o: Record<string, unknown> = {}) => ({
    usdSell: 445.26,
    usdBuy: 438.12,
    eurCrc: 484.09,
    eurUsd: 1.0872,
    source: 'hacienda',
    createdBy: by,
    createdAt: serverTimestamp(),
    ...o,
  })
  const ref = (db: ReturnType<typeof as>, id = '2026-12-07') => doc(db, 'rates', id)

  it('cualquier persona permitida lo crea y lo lee', async () => {
    await assertSucceeds(setDoc(ref(as(PEPE)), rates('pepe')))
    await assertSucceeds(getDoc(ref(as(ANA))))
    await assertFails(getDoc(ref(as(INTRUSO))))
    await assertFails(setDoc(ref(as(INTRUSO), '2026-12-08'), rates('intruso')))
  })

  it('una vez creado no se cambia ni se borra', async () => {
    await assertSucceeds(setDoc(ref(as(ANA)), rates('ana')))
    await assertFails(setDoc(ref(as(LUIS)), rates('luis', { usdSell: 500 })))
    await assertFails(updateDoc(ref(as(ANA)), { usdSell: 500 }))
    await assertFails(deleteDoc(ref(as(ANA))))
  })

  it('rechaza valores fuera de rango, fechas raras y campos extra', async () => {
    await assertFails(setDoc(ref(as(ANA), 'hoy'), rates('ana')))
    await assertFails(setDoc(ref(as(ANA), '2026-12-01'), rates('ana', { usdSell: 4452 })))
    await assertFails(setDoc(ref(as(ANA), '2026-12-02'), rates('ana', { eurUsd: 5 })))
    await assertFails(setDoc(ref(as(ANA), '2026-12-03'), rates('ana', { source: 'yo' })))
    await assertFails(setDoc(ref(as(ANA), '2026-12-04'), rates('ana', { createdBy: 'luis' })))
    await assertFails(setDoc(ref(as(ANA), '2026-12-05'), rates('ana', { extra: 1 })))
  })
})

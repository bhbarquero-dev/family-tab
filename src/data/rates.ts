// Tipo de cambio del día.
//
// 1. Se busca en Firestore `rates/{hoy}`: el primero que lo pidió en el día ya lo guardó,
//    y así todos usan el mismo número ese día.
// 2. Si no está, se trae de la API de Hacienda (datos del BCCR) y, si falla, de Frankfurter.
//    Se guarda en `rates/{fecha que dice la API}`. Las reglas solo dejan crearlo, no cambiarlo:
//    si otro teléfono lo creó un instante antes, se usa el suyo.
// 3. Sin conexión: el último guardado en este teléfono (con su fecha a la vista).
import { doc, getDoc, getDocFromServer, serverTimestamp, setDoc } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { auth, db } from '../firebase/app'
import { parseFrankfurter, parseHacienda, todayInCostaRica, validRates, type Rates } from '../lib/fx'

const HACIENDA = 'https://api.hacienda.go.cr/indicadores/tc'
const FRANKFURTER_BCCR = 'https://api.frankfurter.dev/v2/providers/bccr/rates?base=CRC'
const FRANKFURTER_EUR = 'https://api.frankfurter.dev/v2/rates?base=EUR&quotes=USD'
const STORAGE_KEY = 'familytab.rates'

async function getJson(url: string): Promise<unknown> {
  const ctrl = new AbortController()
  const t = window.setTimeout(() => ctrl.abort(), 8000)
  try {
    const r = await fetch(url, { signal: ctrl.signal })
    if (!r.ok) throw new Error(`${url}: ${r.status}`)
    return await r.json()
  } finally {
    window.clearTimeout(t)
  }
}

async function fromApis(): Promise<{ rates: Rates; source: 'hacienda' | 'frankfurter' } | null> {
  try {
    const r = parseHacienda(await getJson(HACIENDA))
    if (r) return { rates: r, source: 'hacienda' }
  } catch (err) {
    console.warn('Tipo de cambio (Hacienda):', err)
  }
  try {
    const [bccr, eur] = await Promise.all([getJson(FRANKFURTER_BCCR), getJson(FRANKFURTER_EUR)])
    const r = parseFrankfurter(bccr, eur)
    if (r) return { rates: r, source: 'frankfurter' }
  } catch (err) {
    console.warn('Tipo de cambio (Frankfurter):', err)
  }
  return null
}

function fromDoc(id: string, data: Record<string, unknown> | undefined): Rates | null {
  if (!data) return null
  const r = {
    date: id,
    usdSell: Number(data.usdSell),
    usdBuy: Number(data.usdBuy),
    eurCrc: Number(data.eurCrc),
    eurUsd: Number(data.eurUsd),
  }
  return validRates(r) ? r : null
}

function remember(r: Rates) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(r))
  } catch {
    // Sin almacenamiento (modo privado): no pasa nada.
  }
}

function remembered(): Rates | null {
  try {
    const r = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Rates | null
    return r && typeof r.date === 'string' && validRates(r) ? r : null
  } catch {
    return null
  }
}

/** Una consulta a Firestore que no puede dejar esperando al formulario (conexión lenta). */
function withTimeout<T>(p: Promise<T>, ms = 4000): Promise<T> {
  return Promise.race([p, new Promise<T>((_, reject) => window.setTimeout(() => reject(new Error('timeout')), ms))])
}

async function readShared(date: string): Promise<Rates | null> {
  const ref = doc(db, 'rates', date)
  try {
    return fromDoc(date, (await withTimeout(getDocFromServer(ref))).data())
  } catch {
    // Sin conexión: lo que haya en la copia local de Firestore.
    try {
      return fromDoc(date, (await withTimeout(getDoc(ref), 1000)).data())
    } catch {
      return null
    }
  }
}

async function load(): Promise<Rates | null> {
  const today = todayInCostaRica()
  const shared = await readShared(today)
  if (shared) return shared

  const api = navigator.onLine ? await fromApis() : null
  if (!api) return remembered()

  const { rates, source } = api
  // Si la API ya publicó otro día (o aún no el de hoy), puede que ese ya esté guardado.
  const existing = rates.date === today ? null : await readShared(rates.date)
  if (existing) return existing
  const create = setDoc(doc(db, 'rates', rates.date), {
    usdSell: rates.usdSell,
    usdBuy: rates.usdBuy,
    eurCrc: rates.eurCrc,
    eurUsd: rates.eurUsd,
    source,
    createdBy: auth.currentUser?.uid ?? '',
    createdAt: serverTimestamp(),
  })
  try {
    await withTimeout(create)
    return rates
  } catch (err) {
    // Otro teléfono lo guardó primero (las reglas no dejan cambiarlo): se usa ese.
    // Si el servidor tarda en confirmar, se usa lo que trajo la API (queda guardándose).
    if (err instanceof Error && err.message === 'timeout') {
      create.catch(() => {})
      return rates
    }
    return (await readShared(rates.date)) ?? rates
  }
}

// Una sola consulta por sesión y por día, compartida por todas las pantallas.
let pending: { day: string; promise: Promise<Rates | null> } | null = null

export function getRates(): Promise<Rates | null> {
  const day = todayInCostaRica()
  if (!pending || pending.day !== day) {
    const promise = load().then((r) => {
      if (r) remember(r)
      else if (pending?.promise === promise) pending = null // volver a intentar la próxima vez
      return r
    })
    pending = { day, promise }
  }
  return pending.promise
}

export type RatesState = { status: 'loading' } | { status: 'ready'; rates: Rates | null }

/** Tipo de cambio del día para un formulario. Solo consulta si `needed`. */
export function useRates(needed: boolean): RatesState {
  const [state, setState] = useState<RatesState>(() => {
    const r = remembered()
    return r && r.date === todayInCostaRica() ? { status: 'ready', rates: r } : { status: 'loading' }
  })
  useEffect(() => {
    if (!needed) return
    let alive = true
    void getRates().then((rates) => {
      if (alive) setState({ status: 'ready', rates })
    })
    return () => {
      alive = false
    }
  }, [needed])
  return state
}

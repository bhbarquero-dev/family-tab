import { describe, expect, it } from 'vitest'
import { CATEGORIES, categoryOf, guessCategory } from './categories'

// Lista inventada: las reglas se prueban sin depender de las palabras reales de la app.
const LIST = [
  { id: 'a', keywords: ['flor', 'luna', 'mar azul'] },
  { id: 'b', keywords: ['sol', 'mar'] },
  { id: 'c', keywords: ['nino'] },
]
const guess = (title: string) => guessCategory(title, LIST)

describe('guessCategory', () => {
  it('no distingue mayúsculas, tildes, ñ ni signos', () => {
    expect(guess('¡SÓL!')).toBe('b')
    expect(guess('Niño')).toBe('c')
  })

  it('acepta el plural con "s" y con "es"', () => {
    expect(guess('Lunas')).toBe('a')
    expect(guess('Flores')).toBe('a')
  })

  it('solo reconoce palabras completas', () => {
    expect(guess('Girasol')).toBe('otros')
    expect(guess('Soleado')).toBe('otros')
  })

  it('reconoce palabras clave de varias palabras', () => {
    expect(guess('Viaje al Mar Azul')).toBe('a')
  })

  it('gana la palabra clave que aparece primero', () => {
    expect(guess('Luna y sol')).toBe('a')
    expect(guess('Sol y luna')).toBe('b')
  })

  it('si dos empiezan igual, gana la más larga', () => {
    expect(guess('Mar')).toBe('b')
    expect(guess('Mar azul')).toBe('a')
  })

  it('lo que no coincide con nada queda en "otros"', () => {
    expect(guess('Cosas varias')).toBe('otros')
    expect(guess('')).toBe('otros')
  })
})

describe('CATEGORIES', () => {
  it('ninguna palabra clave está en dos categorías', () => {
    const owner = new Map<string, string>()
    const repeated: string[] = []
    for (const c of CATEGORIES) {
      for (const kw of c.keywords) {
        const prev = owner.get(kw)
        if (prev && prev !== c.id) repeated.push(`${kw}: ${prev} y ${c.id}`)
        owner.set(kw, c.id)
      }
    }
    expect(repeated).toEqual([])
  })
})

describe('categoryOf', () => {
  it('la corrección manual manda sobre la adivinada', () => {
    expect(categoryOf({ title: 'Zorblat', category: 'regalos' })).toBe('regalos')
  })
  it('sin corrección, o con una categoría desconocida, se adivina por el nombre', () => {
    expect(categoryOf({ title: 'Zorblat' })).toBe(guessCategory('Zorblat'))
    expect(categoryOf({ title: 'Zorblat', category: 'casino' })).toBe(guessCategory('Zorblat'))
  })
})

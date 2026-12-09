import { describe, expect, it } from 'vitest'
import { CATEGORIES, categoryOf, guessCategory } from './categories'

describe('guessCategory', () => {
  it('no distingue mayúsculas, tildes, ñ ni signos', () => {
    expect(guessCategory('¡MÉDICO!')).toBe(guessCategory('medico'))
    expect(guessCategory('Cumpleaños')).toBe(guessCategory('cumpleanos'))
  })

  it('acepta el plural con "s" y con "es"', () => {
    expect(guessCategory('Pizzas')).toBe(guessCategory('Pizza'))
    expect(guessCategory('Frijoles')).toBe(guessCategory('Frijol'))
  })

  it('solo reconoce palabras completas', () => {
    expect(guessCategory('Superman')).toBe('otros')
    expect(guessCategory('Pantalón')).not.toBe(guessCategory('Pan'))
  })

  it('reconoce palabras clave de varias palabras', () => {
    expect(guessCategory('Compras en Mas x Menos')).toBe('super')
  })

  it('gana la palabra clave que aparece primero', () => {
    expect(guessCategory('Cena de cumpleaños')).toBe('comida')
    expect(guessCategory('Cumpleaños con cena')).toBe('regalos')
  })

  it('si dos empiezan igual, gana la más larga', () => {
    expect(guessCategory('Uber')).toBe('transporte')
    expect(guessCategory('Uber Eats')).toBe('comida')
  })

  it('lo que no coincide con nada queda en "Otros"', () => {
    expect(guessCategory('Cosas varias')).toBe('otros')
    expect(guessCategory('')).toBe('otros')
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
    expect(categoryOf({ title: 'Walmart', category: 'regalos' })).toBe('regalos')
  })
  it('una categoría desconocida se ignora', () => {
    expect(categoryOf({ title: 'Walmart', category: 'casino' })).toBe('super')
  })
})

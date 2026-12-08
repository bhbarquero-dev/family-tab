import { describe, expect, it } from 'vitest'
import { categoryOf, guessCategory } from './categories'

describe('guessCategory', () => {
  it.each([
    ['Supermercado', 'super'],
    ['Súper del mes', 'super'],
    ['Walmart', 'super'],
    ['Compras en Mas x Menos', 'super'],
    ['AutoMercado', 'super'],
    ['Queso', 'super'],
    ['Leche y huevos', 'super'],
    ['Pan', 'super'],
    ['Frijoles', 'super'],
    ['Jamón', 'super'],
    ['Papel higiénico', 'super'],
    ['Pañales', 'super'],
    ['Panadería', 'comida'],
    ['Pantalón', 'ropa'],
    ['Uber al aeropuerto', 'transporte'],
    ['Uber Eats', 'comida'],
    ['Pizzas', 'comida'],
    ['Cena de cumpleaños', 'comida'],
    ['Gasolina', 'transporte'],
    ['Gas', 'casa'],
    ['Recibo de luz', 'casa'],
    ['Internet Kolbi', 'casa'],
    ['FARMACIA FISCHEL', 'salud'],
    ['Médico', 'salud'],
    ['Netflix', 'ocio'],
    ['Hotel en Jacó', 'viajes'],
    ['Matrícula', 'educacion'],
    ['Zapatos', 'ropa'],
    ['Veterinario', 'mascotas'],
    ['Regalo de Navidad', 'regalos'],
    ['Superman', 'otros'],
    ['Cosas varias', 'otros'],
    ['', 'otros'],
  ])('%s → %s', (title, want) => {
    expect(guessCategory(title)).toBe(want)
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

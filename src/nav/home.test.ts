import { describe, expect, it } from 'vitest'
import { HOME, stepsBackToHome, updateHome, type HomeEntry } from './home'

/** Recorre el historial: cada paso es [ruta, posición en el historial]. */
const walk = (steps: [string, number | null][]): HomeEntry => steps.reduce<HomeEntry>((h, [p, i]) => updateHome(h, p, i), null)

describe('volver a Mis grupos', () => {
  it('retrocede justo hasta Mis grupos, por más pantallas que se hayan abierto después', () => {
    const home = walk([[HOME, 0], ['/a', 1], ['/b', 2], ['/c', 3]])
    expect(stepsBackToHome(home, 3)).toBe(-3)
  })

  it('cuenta desde la última vez que se estuvo en Mis grupos', () => {
    const home = walk([[HOME, 0], ['/a', 1], [HOME, 2], ['/b', 3]])
    expect(stepsBackToHome(home, 3)).toBe(-1)
  })

  it('si se entró directo a otra pantalla, no hay Mis grupos detrás', () => {
    const home = walk([['/a', 0], ['/b', 1]])
    expect(stepsBackToHome(home, 1)).toBe(0)
  })

  it('si la entrada de Mis grupos se reemplazó por otra pantalla, ya no cuenta', () => {
    const home = walk([[HOME, 0], ['/a', 0], ['/b', 1]])
    expect(stepsBackToHome(home, 1)).toBe(0)
  })

  it('estando en Mis grupos no se retrocede', () => {
    const home = walk([[HOME, 0], ['/a', 1], [HOME, 0]])
    expect(stepsBackToHome(home, 0)).toBe(0)
  })

  it('sin posición conocida en el historial, no se retrocede', () => {
    expect(stepsBackToHome(walk([[HOME, 0], ['/a', 1]]), null)).toBe(0)
    expect(stepsBackToHome(walk([[HOME, null]]), 1)).toBe(0)
  })
})

import { describe, expect, it } from 'vitest'
import { IN_APP_WINDOW_MS, isNativeBack } from './nativeBack'

describe('isNativeBack', () => {
  it('un "atrás" justo después de tocar algo es de la app (se anima)', () => {
    expect(isNativeBack(1000, 1000)).toBe(false)
    expect(isNativeBack(1000, 1000 + IN_APP_WINDOW_MS)).toBe(false)
  })
  it('un "atrás" sin toques recientes es el gesto de iOS (sin animación de Ionic)', () => {
    expect(isNativeBack(1000, 1001 + IN_APP_WINDOW_MS)).toBe(true)
    expect(isNativeBack(-Infinity, 0)).toBe(true)
  })
})

// "Atrás" hecho por el propio iPhone (deslizar desde el borde, en Safari o con la app
// instalada). iOS ya muestra su animación al deslizar; si Ionic animara también, el
// cambio de pantalla se vería dos veces.

/** Tiempo en el que un "atrás" se considera provocado por un toque o tecla dentro de la app. */
export const IN_APP_WINDOW_MS = 1000

/**
 * ¿El "atrás" lo hizo iOS y no la app? Todo "atrás" de la app (‹, guardar, borrar)
 * sale de un toque o una tecla; el gesto de iOS no produce ninguno de los dos.
 */
export function isNativeBack(lastInteractionAt: number, now: number): boolean {
  return now - lastInteractionAt > IN_APP_WINDOW_MS
}

/** Respaldo por si Ionic no avisa que terminó el cambio de pantalla. */
const RESTORE_AFTER_MS = 700

/**
 * Cuando el "atrás" viene del gesto de iOS, Ionic cambia de pantalla sin animar.
 * Llamar antes de montar la app: así este aviso llega antes que el del router.
 */
export function skipAnimationOnNativeBack() {
  let lastInteractionAt = -Infinity
  const mark = () => {
    lastInteractionAt = performance.now()
  }
  document.addEventListener('click', mark, true)
  document.addEventListener('keydown', mark, true)

  window.addEventListener('popstate', () => {
    if (!isNativeBack(lastInteractionAt, performance.now())) return
    // Ionic revisa `animated` de cada outlet justo al cambiar de pantalla.
    const outlets = [...document.querySelectorAll('ion-router-outlet')]
    for (const outlet of outlets) outlet.animated = false
    const restore = () => {
      clearTimeout(timer)
      document.removeEventListener('ionNavDidChange', restore, true)
      for (const outlet of outlets) outlet.animated = true
    }
    const timer = setTimeout(restore, RESTORE_AFTER_MS)
    document.addEventListener('ionNavDidChange', restore, true)
  })
}

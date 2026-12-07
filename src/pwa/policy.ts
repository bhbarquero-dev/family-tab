// Cuándo se aplica sola una versión nueva de la app (sin lógica de navegador: se prueba aparte).

/** Cada cuánto se revisa si hay versión nueva mientras la app está abierta. */
export const CHECK_EVERY_MS = 30 * 60_000
/** Si la app estuvo en segundo plano al menos esto, volver a ella cuenta como "abrirla". */
export const RESUME_AFTER_MS = 60_000
/** Una versión que llega hasta este tiempo después de abrir la app se aplica sola. */
export const AUTO_WINDOW_MS = 20_000

/**
 * Pantallas donde recargar no pierde nada: listas, sin formularios ni textos a medio
 * escribir. `hash` es `location.hash` (la app usa rutas con #).
 */
export function isSafeToReload(hash: string): boolean {
  const path = hash.replace(/^#/, '').split('?')[0] || '/'
  return path === '/' || /^\/g\/[^/]+(\/(gastos|saldos))?\/?$/.test(path)
}

/** Se aplica sola si la app recién se abrió (o se retomó) y la pantalla es segura. */
export function shouldAutoUpdate(o: { now: number; openedAt: number; hash: string }): boolean {
  return o.now - o.openedAt <= AUTO_WINDOW_MS && isSafeToReload(o.hash)
}

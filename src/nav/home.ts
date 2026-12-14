// "Mis grupos" es la pantalla de inicio: detrás de ella no debe quedar nada de la app.
//
// El historial del navegador es una fila de pantallas y el gesto "atrás" del sistema (en el
// iPhone, deslizar desde el borde) recorre esa fila. Si para ir a Mis grupos se agrega o se
// reemplaza una entrada, las pantallas del grupo quedan detrás, y deslizar estando en Mis
// grupos las vuelve a mostrar. Por eso, si Mis grupos ya está más atrás en la fila, se
// retrocede hasta ella: lo que quedaba adelante se descarta en la próxima navegación.

export const HOME = '/'

/** Posición de Mis grupos en el historial (o `null` si no está detrás de la pantalla actual). */
export type HomeEntry = number | null

/**
 * Actualiza dónde quedó Mis grupos al llegar a la entrada `index` con la ruta `path`.
 * Si se llega a su posición (o antes) con otra ruta, esa entrada ya no es Mis grupos.
 */
export function updateHome(home: HomeEntry, path: string, index: number | null): HomeEntry {
  if (index === null) return null
  if (path === HOME) return index
  return home !== null && index <= home ? null : home
}

/** Cuántos pasos retroceder para llegar a Mis grupos (negativo), o 0 si no está detrás. */
export function stepsBackToHome(home: HomeEntry, index: number | null): number {
  return home !== null && index !== null && home < index ? home - index : 0
}

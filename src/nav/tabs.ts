// Rutas de las pestañas del grupo (/g/:gid/gastos/…, /g/:gid/saldos/…).

/** Ruta con # → ruta de la pestaña ("/g/abc/gastos/xyz" → "/g/abc/gastos"). */
const tabRoot = (path: string) => path.replace(/^#/, '').split('?')[0].split('/').slice(0, 4).join('/')

/**
 * ¿La pantalla se cerró volviendo atrás dentro de su pestaña? (Y no solo quedó oculta
 * al cambiar a otra pestaña, donde lo escrito debe conservarse, como en iOS.)
 */
export function closedWithinTab(pagePath: string, nowPath: string): boolean {
  return tabRoot(pagePath) === tabRoot(nowPath)
}

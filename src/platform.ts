// Detección del entorno donde corre la app.

export function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean }
  return nav.standalone === true || window.matchMedia('(display-mode: standalone)').matches
}

export function isIOS(): boolean {
  const ua = navigator.userAgent
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1)
}

/**
 * Navegadores internos de otras apps (Instagram, Facebook, Gmail, LINE...).
 * Google bloquea el inicio de sesión dentro de ellos.
 */
export function isInAppBrowser(): boolean {
  return /FBAN|FBAV|Instagram|Line\/|GSA\/|Messenger|LinkedInApp|Snapchat|TikTok/i.test(navigator.userAgent)
}

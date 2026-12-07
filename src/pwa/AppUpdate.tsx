import { useEffect, useRef, type ReactNode } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { AppUpdateContext } from './context'
import { CHECK_EVERY_MS, RESUME_AFTER_MS, shouldAutoUpdate } from './policy'

/**
 * Busca versiones nuevas al abrir la app, al volver a ella y cada 30 minutos.
 * Si llega justo al abrir y se está en una lista, se aplica sola; si no, la
 * pantalla muestra una franja con el botón "Actualizar" (nunca se recarga a medio uso).
 */
export function AppUpdateProvider({ children }: { children: ReactNode }) {
  const reg = useRef<ServiceWorkerRegistration | undefined>(undefined)
  const openedAt = useRef(0)
  const {
    needRefresh: [ready],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, r) {
      reg.current = r
    },
  })
  const apply = () => void updateServiceWorker()

  // Lo que se lee desde los eventos, siempre al día.
  const latest = useRef({ ready, apply })
  useEffect(() => {
    latest.current = { ready, apply }
  })

  const tryAuto = () => {
    if (latest.current.ready && shouldAutoUpdate({ now: Date.now(), openedAt: openedAt.current, hash: location.hash }))
      latest.current.apply()
  }

  useEffect(() => {
    openedAt.current = Date.now()
    const check = () => {
      const r = reg.current
      if (r && navigator.onLine && !r.installing) r.update().catch(() => {})
    }
    let hiddenAt = 0
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt = Date.now()
        return
      }
      // En el iPhone la app suele quedar dormida en vez de cerrarse: volver tras un
      // rato es como abrirla de nuevo.
      if (hiddenAt && Date.now() - hiddenAt >= RESUME_AFTER_MS) {
        openedAt.current = Date.now()
        tryAuto()
      }
      check()
    }
    const timer = window.setInterval(check, CHECK_EVERY_MS)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('online', check)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('online', check)
    }
  }, [])

  // La versión nueva terminó de descargarse.
  useEffect(() => {
    if (ready) tryAuto()
  }, [ready])

  return <AppUpdateContext.Provider value={{ ready, apply }}>{children}</AppUpdateContext.Provider>
}

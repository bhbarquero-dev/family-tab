import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { setSaveErrorHandler } from '../data/mutations'

type ToastMsg = { id: number; text: string; kind: 'info' | 'error'; action?: { label: string; run: () => void } }
type ToastApi = (text: string, opts?: { kind?: 'info' | 'error'; action?: ToastMsg['action'] }) => void

const ToastContext = createContext<ToastApi>(() => {})

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext)

/** Avisos abajo de la pantalla: 4 s los simples, 10 s los que tienen "Deshacer" o son errores. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<ToastMsg | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const show = useCallback<ToastApi>((text, opts) => {
    window.clearTimeout(timer.current)
    const next = { id: Date.now(), text, kind: opts?.kind ?? 'info', action: opts?.action }
    setMsg(next)
    const ms = next.action || next.kind === 'error' ? 10_000 : 4_000
    timer.current = window.setTimeout(() => setMsg((m) => (m?.id === next.id ? null : m)), ms)
  }, [])

  useEffect(() => setSaveErrorHandler((m) => show(m, { kind: 'error' })), [show])

  const passive = !!msg && !msg.action && msg.kind !== 'error'

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toast-area" aria-live="polite">
        {msg && (
          // Los avisos simples no bloquean toques: si tapan un botón, el toque llega al botón.
          <div
            className={`toast ${msg.kind}${passive ? ' passive' : ''}`}
            role={msg.kind === 'error' ? 'alert' : 'status'}
          >
            <span>{msg.text}</span>
            {msg.action && (
              <button
                type="button"
                className="toast-action"
                onClick={() => {
                  msg.action!.run()
                  setMsg(null)
                }}
              >
                {msg.action.label}
              </button>
            )}
            {!passive && (
              <button type="button" className="toast-close" aria-label="Cerrar aviso" onClick={() => setMsg(null)}>
                ✕
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}

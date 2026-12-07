import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { IonButton } from '@ionic/react'
import { setSaveErrorHandler } from '../data/mutations'

// Si el servidor rechaza un cambio, se muestra un mensaje rojo arriba de la
// pantalla actual (no es un aviso flotante) hasta que la persona lo cierra.

const Ctx = createContext<{ message: string | null; clear: () => void }>({ message: null, clear: () => {} })

export function SaveErrorProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null)
  useEffect(() => setSaveErrorHandler(setMessage), [])
  return <Ctx.Provider value={{ message, clear: () => setMessage(null) }}>{children}</Ctx.Provider>
}

export function SaveErrorBanner() {
  const { message, clear } = useContext(Ctx)
  if (!message) return null
  return (
    <div className="form-error" role="alert">
      <p style={{ margin: 0 }}>{message}</p>
      <IonButton size="small" color="danger" fill="outline" shape="round" style={{ marginTop: 10 }} onClick={clear}>
        Entendido
      </IonButton>
    </div>
  )
}

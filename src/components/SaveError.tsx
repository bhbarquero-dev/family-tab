import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Block, Button } from 'konsta/react'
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
    <Block strong inset className="!bg-red-50 !text-red-700" role="alert">
      <p className="font-semibold">{message}</p>
      <Button small tonal className="mt-3 !w-auto" onClick={clear}>
        Entendido
      </Button>
    </Block>
  )
}

import { useRef, useState } from 'react'
import { useIonViewDidLeave, useIonViewWillEnter } from '@ionic/react'

/**
 * Dentro de una pestaña, Ionic puede reutilizar una pantalla que ya se cerró (con lo
 * que tenía escrito). Esta clave cambia cada vez que se vuelve a entrar después de
 * haber salido, para que el formulario empiece limpio. Si un gesto de volver se
 * cancela, no se sale de la pantalla y lo escrito se mantiene.
 */
export function useVisitKey(): number {
  const [visit, setVisit] = useState(0)
  const left = useRef(false)
  useIonViewDidLeave(() => {
    left.current = true
  })
  useIonViewWillEnter(() => {
    if (!left.current) return
    left.current = false
    setVisit((v) => v + 1)
  })
  return visit
}

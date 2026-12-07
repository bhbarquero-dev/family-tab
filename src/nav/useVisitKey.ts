import { useRef, useState } from 'react'
import { useIonViewDidLeave } from '@ionic/react'
import { closedWithinTab } from './tabs'

/**
 * Dentro de una pestaña, Ionic reutiliza una pantalla ya cerrada (con lo que tenía
 * escrito). Esta clave cambia al cerrarla, mientras está oculta, para que la próxima
 * vez el formulario empiece limpio. Si el gesto de volver se cancela o solo se cambia
 * de pestaña, lo escrito se mantiene.
 */
export function useVisitKey(): number {
  const [visit, setVisit] = useState(0)
  const pagePath = useRef(location.hash)
  useIonViewDidLeave(() => {
    if (closedWithinTab(pagePath.current, location.hash)) setVisit((v) => v + 1)
  })
  return visit
}

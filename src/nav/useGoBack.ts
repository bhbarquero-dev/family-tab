import { useIonRouter } from '@ionic/react'

/**
 * Vuelve a la pantalla anterior con la animación de iOS. Si se llegó directo
 * (por un enlace o al recargar), va a `fallback` como si fuera "atrás".
 */
export function useGoBack() {
  const router = useIonRouter()
  return (fallback: string) => {
    if (router.canGoBack()) router.goBack()
    else router.push(fallback, 'back', 'replace')
  }
}

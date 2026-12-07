import { useIonAlert } from '@ionic/react'

/**
 * Pregunta con una alerta de iOS ("Cancelar" / acción en rojo).
 * Responde true solo si la persona toca la acción.
 */
export function useConfirm() {
  const [present] = useIonAlert()
  return (o: { header: string; message?: string; confirm: string }) =>
    new Promise<boolean>((resolve) => {
      void present({
        header: o.header,
        message: o.message,
        buttons: [
          { text: 'Cancelar', role: 'cancel' },
          { text: o.confirm, role: 'destructive' },
        ],
        onDidDismiss: (e) => resolve(e.detail.role === 'destructive'),
      })
    })
}

import { IonButton } from '@ionic/react'
import { useAppUpdate } from '../pwa/context'
import { t } from '../strings'

/** Franja discreta cuando hay una versión nueva; se actualiza solo si la persona toca. */
export function UpdateBanner() {
  const { ready, apply } = useAppUpdate()
  if (!ready) return null
  return (
    <div className="update-bar" role="status">
      <span>{t.updateReady}</span>
      <IonButton size="small" shape="round" onClick={apply}>
        {t.update}
      </IonButton>
    </div>
  )
}

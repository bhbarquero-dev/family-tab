import type { ReactNode } from 'react'
import { IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonPage, IonTitle, IonToolbar, useIonRouter } from '@ionic/react'
import { chevronBack } from 'ionicons/icons'
import { HOME } from '../nav/home'
import { useGoHome } from '../nav/useGoHome'
import { OfflineBanner } from './OfflineBanner'
import { SaveErrorBanner } from './SaveError'
import { UpdateBanner } from './UpdateBanner'

type Props = {
  title: string
  /**
   * Botón "‹" para volver. `label` no se ve: lo lee VoiceOver. `to` se usa si no hay
   * pantalla anterior; con `parent`, siempre va a `to` (pestañas: "‹" lleva a Mis grupos,
   * no a la pestaña vista antes).
   */
  back?: { to: string; label: string; parent?: boolean }
  right?: ReactNode
  children: ReactNode
}

/**
 * Pantalla estándar de iOS: barra superior con título que se agranda arriba del
 * contenido y se encoge al hacer scroll. En PC el contenido queda centrado.
 */
export function Screen({ title, back, right, children }: Props) {
  const router = useIonRouter()
  const goHome = useGoHome()
  // Volver a Mis grupos retrocede en el historial (ver nav/home.ts).
  const goToParent = (to: string) => (to === HOME ? goHome() : router.push(to, 'back', 'pop'))
  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          {back && (
            <IonButtons slot="start">
              {back.parent ? (
                <IonButton aria-label={back.label} onClick={() => goToParent(back.to)}>
                  <IonIcon slot="icon-only" icon={chevronBack} className="back-chevron" />
                </IonButton>
              ) : (
                <IonBackButton text="" defaultHref={back.to} aria-label={back.label} />
              )}
            </IonButtons>
          )}
          <IonTitle aria-hidden="true">{title}</IonTitle>
          {right && <IonButtons slot="end">{right}</IonButtons>}
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen>
        <IonHeader collapse="condense">
          <IonToolbar>
            <IonTitle size="large">
              <h1 className="large-title">{title}</h1>
            </IonTitle>
          </IonToolbar>
        </IonHeader>
        <OfflineBanner />
        <div className="content">
          <UpdateBanner />
          <SaveErrorBanner />
          {children}
        </div>
      </IonContent>
    </IonPage>
  )
}

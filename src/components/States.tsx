import type { ReactNode } from 'react'
import { IonButton, IonSpinner } from '@ionic/react'

export function Loading() {
  return (
    <div className="ion-text-center ion-padding" aria-busy="true" aria-label="Cargando">
      <IonSpinner />
    </div>
  )
}

export function LoadError() {
  return (
    <p className="form-error" role="alert">
      No se pudieron cargar los datos. Revisa la conexión y vuelve a abrir la app.
    </p>
  )
}

/** Contenido para algo que ya no existe (va dentro de una <Screen>). */
export function NotFound({ what }: { what: string }) {
  return (
    <div className="ion-text-center" style={{ paddingTop: '2rem' }}>
      <p style={{ margin: '0 24px', fontSize: '1.15rem' }}>{what}</p>
      <div className="actions">
        <IonButton expand="block" shape="round" routerLink="/" routerDirection="root">
          Ir a mis grupos
        </IonButton>
      </div>
    </div>
  )
}

/** Mensaje de error dentro del formulario (no flotante). */
export function FormError({ children }: { children: ReactNode }) {
  return (
    <p className="form-error" role="alert">
      {children}
    </p>
  )
}

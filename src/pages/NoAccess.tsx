import { IonButton, IonContent, IonPage } from '@ionic/react'
import { useAuth } from '../auth/context'
import { t } from '../strings'

export function NoAccess({ email }: { email: string }) {
  const { signOut } = useAuth()
  return (
    <IonPage>
      <IonContent>
        <main className="content center-screen">
          <h1 style={{ margin: '0 16px', fontSize: '1.6rem' }}>{t.noAccessTitle}</h1>
          <div className="card" role="alert">
            <p style={{ margin: 0 }}>{t.noAccessBody(email)}</p>
          </div>
          <div className="actions">
            <IonButton expand="block" shape="round" onClick={signOut}>
              {t.useOtherAccount}
            </IonButton>
          </div>
        </main>
      </IonContent>
    </IonPage>
  )
}

import { useState } from 'react'
import { IonButton, IonContent, IonPage } from '@ionic/react'
import { useAuth } from '../auth/context'
import { DevSignIn } from '../components/DevSignIn'
import { GoogleLogo } from '../components/GoogleLogo'
import { InstallGuide } from '../components/InstallGuide'
import { USE_EMULATORS } from '../firebase/env'
import { isInAppBrowser, isIOS, isStandalone } from '../platform'
import { t } from '../strings'

const skipKey = 'family-tab:skip-install-guide'

export function Login() {
  const { signIn } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [skipInstall, setSkipInstall] = useState(() => sessionStorage.getItem(skipKey) === '1')

  const inApp = isInAppBrowser()
  const showInstall = isIOS() && !isStandalone() && !inApp && !skipInstall

  async function handleSignIn() {
    setBusy(true)
    setError(null)
    const message = await signIn()
    setBusy(false)
    if (message) setError(message)
  }

  return (
    <IonPage>
      <IonContent>
        <main className="content center-screen ion-text-center">
          <img
            className="app-icon"
            src={`${import.meta.env.BASE_URL}icons/icon-192.png`}
            alt=""
            width="96"
            height="96"
          />
          <h1 className="app-name">{t.appName}</h1>
          <p className="muted" style={{ margin: '4px 24px 0' }}>
            {t.tagline}
          </p>

          {inApp ? (
            <div className="card" style={{ marginTop: 32, textAlign: 'left' }} role="alert">
              <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>{t.inApp.title}</h2>
              <p style={{ marginBottom: 0 }}>{t.inApp.body}</p>
            </div>
          ) : showInstall ? (
            <div style={{ marginTop: 24 }}>
              <InstallGuide
                onSkip={() => {
                  sessionStorage.setItem(skipKey, '1')
                  setSkipInstall(true)
                }}
              />
            </div>
          ) : (
            <div className="actions" style={{ marginTop: 40 }}>
              <IonButton expand="block" shape="round" fill="outline" className="google-button" onClick={handleSignIn} disabled={busy}>
                <GoogleLogo />
                <span style={{ marginLeft: 12 }}>{busy ? t.signingIn : t.signIn}</span>
              </IonButton>
              {error && (
                <p className="form-error" style={{ margin: '8px 0 0', textAlign: 'left' }} role="alert">
                  {error}
                </p>
              )}
            </div>
          )}

          {USE_EMULATORS && (
            <div style={{ marginTop: 32 }}>
              <DevSignIn />
            </div>
          )}
        </main>
      </IonContent>
    </IonPage>
  )
}

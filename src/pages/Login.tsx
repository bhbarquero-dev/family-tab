import { useState } from 'react'
import { useAuth } from '../auth/context'
import { GoogleLogo } from '../components/GoogleLogo'
import { DevSignIn } from '../components/DevSignIn'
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
    <main className="screen center">
      <img className="logo" src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" width="96" height="96" />
      <h1>{t.appName}</h1>
      <p className="lead">{t.tagline}</p>

      {inApp ? (
        <section className="card warning" role="alert">
          <h2>{t.inApp.title}</h2>
          <p>{t.inApp.body}</p>
        </section>
      ) : showInstall ? (
        <InstallGuide
          onSkip={() => {
            sessionStorage.setItem(skipKey, '1')
            setSkipInstall(true)
          }}
        />
      ) : (
        <>
          <button type="button" className="btn btn-primary btn-google" onClick={handleSignIn} disabled={busy}>
            <GoogleLogo />
            {busy ? t.signingIn : t.signIn}
          </button>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </>
      )}

      {USE_EMULATORS && <DevSignIn />}
    </main>
  )
}

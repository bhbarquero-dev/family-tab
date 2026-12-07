import { useState } from 'react'
import { Block, Button, Page } from 'konsta/react'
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
    <Page>
      <main className="content flex min-h-full flex-col justify-center py-10 text-center">
        <img
          className="mx-auto rounded-[22%] shadow-md"
          src={`${import.meta.env.BASE_URL}icons/icon-192.png`}
          alt=""
          width="96"
          height="96"
        />
        <h1 className="mt-5 text-[34px] font-bold tracking-tight">{t.appName}</h1>
        <p className="mx-6 mt-1 text-[17px] text-black/60">{t.tagline}</p>

        {inApp ? (
          <Block strong inset className="mt-8 text-left" role="alert">
            <h2 className="mb-2 text-[20px] font-semibold">{t.inApp.title}</h2>
            <p>{t.inApp.body}</p>
          </Block>
        ) : showInstall ? (
          <div className="mt-6">
            <InstallGuide
              onSkip={() => {
                sessionStorage.setItem(skipKey, '1')
                setSkipInstall(true)
              }}
            />
          </div>
        ) : (
          <div className="mx-4 mt-10">
            <Button large rounded outline className="!gap-3 !text-black" onClick={handleSignIn} disabled={busy}>
              <GoogleLogo />
              {busy ? t.signingIn : t.signIn}
            </Button>
            {error && (
              <p className="mt-4 rounded-xl bg-red-50 p-3 text-left text-red-700" role="alert">
                {error}
              </p>
            )}
          </div>
        )}

        {USE_EMULATORS && (
          <div className="mt-8">
            <DevSignIn />
          </div>
        )}
      </main>
    </Page>
  )
}

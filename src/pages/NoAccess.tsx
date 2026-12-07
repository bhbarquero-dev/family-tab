import { Block, Button, Page } from 'konsta/react'
import { useAuth } from '../auth/context'
import { t } from '../strings'

export function NoAccess({ email }: { email: string }) {
  const { signOut } = useAuth()
  return (
    <Page>
      <main className="content flex min-h-full flex-col justify-center py-10">
        <h1 className="mx-4 text-[28px] font-bold">{t.noAccessTitle}</h1>
        <Block strong inset role="alert">
          <p>{t.noAccessBody(email)}</p>
        </Block>
        <div className="mx-4">
          <Button large onClick={signOut}>
            {t.useOtherAccount}
          </Button>
        </div>
      </main>
    </Page>
  )
}

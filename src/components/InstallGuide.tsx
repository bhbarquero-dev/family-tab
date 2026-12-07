import { Block, BlockTitle, Button } from 'konsta/react'
import { t } from '../strings'

const ShareGlyph = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" className="inline align-text-bottom text-primary" aria-hidden="true">
    <path d="M12 3v12M7 8l5-5 5 5M5 12v8h14v-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export function InstallGuide({ onSkip }: { onSkip: () => void }) {
  return (
    <section aria-labelledby="install-title" className="text-left">
      <BlockTitle id="install-title" component="h2" large>
        {t.install.title}
      </BlockTitle>
      <Block strong inset className="space-y-4">
        <p>{t.install.intro}</p>
        <ol className="list-decimal space-y-3 pl-6">
          <li>
            <ShareGlyph /> {t.install.step1}
          </li>
          <li>{t.install.step2}</li>
          <li>{t.install.step3}</li>
        </ol>
      </Block>
      <Block inset>
        <Button large clear onClick={onSkip}>
          {t.install.skip}
        </Button>
      </Block>
    </section>
  )
}

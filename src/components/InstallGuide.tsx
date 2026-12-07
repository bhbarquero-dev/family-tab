import { t } from '../strings'

export function InstallGuide({ onSkip }: { onSkip: () => void }) {
  return (
    <section className="card install-guide" aria-labelledby="install-title">
      <h2 id="install-title">{t.install.title}</h2>
      <p>{t.install.intro}</p>
      <ol className="steps">
        <li>
          <span className="share-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="28" height="28">
              <path
                d="M12 3v12M7 8l5-5 5 5M5 12v8h14v-8"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          {t.install.step1}
        </li>
        <li>{t.install.step2}</li>
        <li>{t.install.step3}</li>
      </ol>
      <button type="button" className="btn btn-secondary" onClick={onSkip}>
        {t.install.skip}
      </button>
    </section>
  )
}

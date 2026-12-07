import { IonButton, IonIcon } from '@ionic/react'
import { shareOutline } from 'ionicons/icons'
import { t } from '../strings'

export function InstallGuide({ onSkip }: { onSkip: () => void }) {
  return (
    <section aria-labelledby="install-title" style={{ textAlign: 'left' }}>
      <h2 id="install-title" className="section-title big">
        {t.install.title}
      </h2>
      <div className="card">
        <p style={{ marginTop: 0 }}>{t.install.intro}</p>
        <ol className="install-steps">
          <li>
            <IonIcon icon={shareOutline} color="primary" aria-hidden="true" /> {t.install.step1}
          </li>
          <li>{t.install.step2}</li>
          <li>{t.install.step3}</li>
        </ol>
      </div>
      <div className="actions">
        <IonButton expand="block" fill="clear" onClick={onSkip}>
          {t.install.skip}
        </IonButton>
      </div>
    </section>
  )
}

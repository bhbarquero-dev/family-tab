import { IonButton } from '@ionic/react'
import { useGroupData } from './groupData'
import type { Tab } from './GroupTabs'

/** Grupos viejos (sin moneda): invita a elegirla para ver todo sumado en una sola moneda. */
export function CurrencyNotice({ tab }: { tab: Tab }) {
  const { group } = useGroupData()
  if (group.currency) return null
  return (
    <div className="card" role="note">
      <p style={{ margin: 0, fontWeight: 600 }}>Elige la moneda del grupo</p>
      <p className="muted" style={{ margin: '4px 0 8px' }}>
        Así los saldos y las estadísticas se ven en una sola moneda. Lo anotado en otras monedas se convierte con el tipo
        de cambio del BCCR.
      </p>
      <IonButton size="small" shape="round" routerLink={`/g/${group.id}/${tab}/ajustes`}>
        Elegir moneda
      </IonButton>
    </div>
  )
}

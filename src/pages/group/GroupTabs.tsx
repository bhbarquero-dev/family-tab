import type { ReactNode } from 'react'
import { Navigate, Route, useParams } from 'react-router-dom'
import { IonIcon, IonLabel, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs } from '@ionic/react'
import { cashOutline, peopleOutline, receiptOutline } from 'ionicons/icons'
import { BalancesTab } from './BalancesTab'
import { ExpensesTab } from './ExpensesTab'
import { GroupTab } from './GroupTab'
import { GroupScreen } from './groupData'

/** Pantalla de una pestaña: título = nombre del grupo; "‹" lleva a Mis grupos. */
const tab = (content: ReactNode) => (
  <GroupScreen back={{ to: '/', label: 'Mis grupos', parent: true }}>{content}</GroupScreen>
)

/** Grupo con sus tres pestañas abajo (Gastos, Saldos, Grupo), como en iOS. */
export function GroupTabs() {
  const { gid = '' } = useParams()
  return (
    <IonTabs>
      <IonRouterOutlet>
        <Route path="gastos" element={tab(<ExpensesTab />)} />
        <Route path="saldos" element={tab(<BalancesTab />)} />
        <Route path="grupo" element={tab(<GroupTab />)} />
        <Route index element={<Navigate to={`/g/${gid}/gastos`} replace />} />
      </IonRouterOutlet>
      <IonTabBar slot="bottom" aria-label="Secciones del grupo">
        <IonTabButton tab="gastos" href={`/g/${gid}/gastos`}>
          <IonIcon icon={receiptOutline} aria-hidden="true" />
          <IonLabel>Gastos</IonLabel>
        </IonTabButton>
        <IonTabButton tab="saldos" href={`/g/${gid}/saldos`}>
          <IonIcon icon={cashOutline} aria-hidden="true" />
          <IonLabel>Saldos</IonLabel>
        </IonTabButton>
        <IonTabButton tab="grupo" href={`/g/${gid}/grupo`}>
          <IonIcon icon={peopleOutline} aria-hidden="true" />
          <IonLabel>Grupo</IonLabel>
        </IonTabButton>
      </IonTabBar>
    </IonTabs>
  )
}

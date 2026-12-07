import type { ReactNode } from 'react'
import { Navigate, Route, useParams } from 'react-router-dom'
import { IonButton, IonIcon, IonLabel, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs } from '@ionic/react'
import { cashOutline, receiptOutline, settingsOutline, statsChartOutline } from 'ionicons/icons'
import { BalancesTab } from './BalancesTab'
import { ExpenseForm } from './ExpenseForm'
import { ExpensesTab } from './ExpensesTab'
import { GroupSettings } from './GroupSettings'
import { GroupScreen } from './groupData'
import { SettlementForm } from './SettlementForm'
import { StatsTab } from './StatsTab'

export type Tab = 'gastos' | 'saldos' | 'estadisticas'

/**
 * Pantalla de una pestaña: título = nombre del grupo; "‹" lleva a Mis grupos y el
 * engranaje (arriba a la derecha) abre los ajustes del grupo dentro de la pestaña.
 */
const tab = (gid: string, name: Tab, content: ReactNode) => (
  <GroupScreen
    back={{ to: '/', label: 'Mis grupos', parent: true }}
    right={
      <IonButton routerLink={`/g/${gid}/${name}/ajustes`} aria-label="Ajustes del grupo">
        <IonIcon slot="icon-only" icon={settingsOutline} aria-hidden="true" />
      </IonButton>
    }
  >
    {content}
  </GroupScreen>
)

/** Grupo con sus pestañas abajo (Gastos, Saldos, Estadísticas), como en iOS. */
export function GroupTabs() {
  const { gid = '' } = useParams()
  return (
    <IonTabs>
      <IonRouterOutlet>
        <Route path="gastos" element={tab(gid, 'gastos', <ExpensesTab />)} />
        {/* Los formularios se abren dentro de su pestaña (como en iOS): así "‹" y el gesto
            de deslizar vuelven a la lista de esa pestaña, que sigue montada debajo. */}
        <Route path="gastos/nuevo" element={<ExpenseForm />} />
        <Route path="gastos/ajustes" element={<GroupSettings tab="gastos" />} />
        <Route path="gastos/:eid" element={<ExpenseForm />} />
        <Route path="gastos/pago/:sid" element={<SettlementForm />} />
        <Route path="saldos" element={tab(gid, 'saldos', <BalancesTab />)} />
        <Route path="saldos/pago/nuevo" element={<SettlementForm />} />
        <Route path="saldos/ajustes" element={<GroupSettings tab="saldos" />} />
        <Route path="estadisticas" element={tab(gid, 'estadisticas', <StatsTab />)} />
        <Route path="estadisticas/ajustes" element={<GroupSettings tab="estadisticas" />} />
        {/* Desde una categoría se abre el gasto para corregirle la categoría. */}
        <Route path="estadisticas/:eid" element={<ExpenseForm />} />
        {/* Antes "Grupo" era una pestaña: los enlaces viejos llevan a los ajustes. */}
        <Route path="grupo" element={<Navigate to={`/g/${gid}/gastos/ajustes`} replace />} />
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
        <IonTabButton tab="estadisticas" href={`/g/${gid}/estadisticas`}>
          <IonIcon icon={statsChartOutline} aria-hidden="true" />
          <IonLabel>Estadísticas</IonLabel>
        </IonTabButton>
      </IonTabBar>
    </IonTabs>
  )
}

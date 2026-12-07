import { Navigate, Route } from 'react-router-dom'
import { IonApp, IonButton, IonContent, IonPage, IonRouterOutlet, IonSpinner } from '@ionic/react'
import { IonReactHashRouter } from '@ionic/react-router'
import { useAuth } from './auth/context'
import { SaveErrorProvider } from './components/SaveError'
import { AppUpdateProvider } from './pwa/AppUpdate'
import { Groups } from './pages/Groups'
import { ExpenseForm } from './pages/group/ExpenseForm'
import { GroupTabs } from './pages/group/GroupTabs'
import { SettlementForm } from './pages/group/SettlementForm'
import { Login } from './pages/Login'
import { NewGroup } from './pages/NewGroup'
import { NoAccess } from './pages/NoAccess'
import { Profile } from './pages/Profile'
import { t } from './strings'

function Gate() {
  const { state, recheck, signOut } = useAuth()
  switch (state.status) {
    case 'loading':
      return (
        <IonPage>
          <IonContent>
            <div className="center-screen ion-text-center" aria-busy="true" aria-label={t.loading}>
              <IonSpinner />
            </div>
          </IonContent>
        </IonPage>
      )
    case 'signedOut':
      return <Login />
    case 'denied':
      return <NoAccess email={state.user.email ?? ''} />
    case 'error':
      return (
        <IonPage>
          <IonContent>
            <main className="content center-screen">
              <p className="form-error" role="alert">
                {state.message}
              </p>
              <div className="actions">
                <IonButton expand="block" shape="round" onClick={recheck}>
                  {t.retry}
                </IonButton>
                <IonButton expand="block" shape="round" fill="clear" onClick={signOut}>
                  {t.signOut}
                </IonButton>
              </div>
            </main>
          </IonContent>
        </IonPage>
      )
    case 'allowed':
      return (
        <IonRouterOutlet>
          <Route path="/" element={<Groups />} />
          <Route path="/perfil" element={<Profile />} />
          <Route path="/nuevo-grupo" element={<NewGroup />} />
          {/* Formularios: pantalla completa, sin pestañas (como en iOS). */}
          {/* Fuera de /g/:gid/... porque esa ruta (con *) es de las pestañas. */}
          <Route path="/gasto/:gid/nuevo" element={<ExpenseForm />} />
          <Route path="/gasto/:gid/:eid" element={<ExpenseForm />} />
          <Route path="/pago/:gid/nuevo" element={<SettlementForm />} />
          <Route path="/pago/:gid/:sid" element={<SettlementForm />} />
          <Route path="/g/:gid/*" element={<GroupTabs />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </IonRouterOutlet>
      )
  }
}

export function App() {
  return (
    <IonApp>
      <AppUpdateProvider>
        <IonReactHashRouter>
          <SaveErrorProvider>
            <Gate />
          </SaveErrorProvider>
        </IonReactHashRouter>
      </AppUpdateProvider>
    </IonApp>
  )
}

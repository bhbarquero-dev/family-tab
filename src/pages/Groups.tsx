import { IonButton, IonIcon, IonItem, IonLabel, IonList } from '@ionic/react'
import { add } from 'ionicons/icons'
import { useAuth } from '../auth/context'
import { Screen } from '../components/Screen'
import { LoadError, Loading } from '../components/States'
import { useMyGroups } from '../data/hooks'
import { useRewindToHome } from '../nav/useGoHome'

export function Groups() {
  const { state } = useAuth()
  const uid = state.status === 'allowed' ? state.user.uid : ''
  const groups = useMyGroups(uid)
  useRewindToHome()

  return (
    <Screen
      title="Mis grupos"
      right={
        <IonButton routerLink="/perfil">Mi perfil</IonButton>
      }
    >
      {groups.status === 'loading' && <Loading />}
      {groups.status === 'error' && <LoadError />}
      {groups.status === 'ready' && (
        <>
          {groups.data.length === 0 ? (
            <div className="card center">
              <p style={{ margin: 0, fontWeight: 600 }}>Aún no tienes grupos.</p>
              <p className="muted" style={{ margin: '4px 0 0' }}>
                Crea uno para empezar, por ejemplo "Casa" o "Paseo a la playa".
              </p>
            </div>
          ) : (
            <IonList inset>
              {[...groups.data]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((g) => (
                  <IonItem key={g.id} routerLink={`/g/${g.id}/gastos`} detail>
                    <IonLabel>
                      <h2 className="group-name">{g.name}</h2>
                      <p>{`${g.memberIds.length} ${g.memberIds.length === 1 ? 'persona' : 'personas'}`}</p>
                    </IonLabel>
                  </IonItem>
                ))}
            </IonList>
          )}
          <div className="actions">
            <IonButton expand="block" shape="round" routerLink="/nuevo-grupo">
              <IonIcon slot="start" icon={add} aria-hidden="true" />
              Crear grupo
            </IonButton>
          </div>
        </>
      )}
    </Screen>
  )
}

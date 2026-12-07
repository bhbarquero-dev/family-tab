import { useState, type FormEvent } from 'react'
import { IonButton, IonInput, IonItem, IonList } from '@ionic/react'
import { useAuth } from '../auth/context'
import { Screen } from '../components/Screen'
import { useUsers } from '../data/hooks'
import { updateMyName } from '../data/mutations'
import { isStandalone } from '../platform'

const builtAt = new Date(__APP_BUILT_AT__).toLocaleString('es-CR', { dateStyle: 'long', timeStyle: 'short' })
const versionText = __APP_VERSION__ ? `Versión ${__APP_VERSION__}` : `Versión de prueba del ${builtAt}`

export function Profile() {
  const { state, signOut } = useAuth()
  const user = state.status === 'allowed' ? state.user : null
  const users = useUsers()
  const current = users.status === 'ready' ? users.data.find((u) => u.id === user?.uid)?.name : undefined
  // null = aún no ha escrito nada; se muestra el nombre guardado.
  const [typed, setTyped] = useState<string | null>(null)
  const name = typed ?? current ?? ''
  const unchanged = !name.trim() || name.trim() === current

  function submit(e: FormEvent) {
    e.preventDefault()
    if (unchanged) return
    updateMyName(name)
    setTyped(null)
  }

  return (
    <Screen title="Mi perfil" back={{ to: '/', label: 'Mis grupos' }}>
      <form onSubmit={submit}>
        <h2 className="section-title">Tu nombre</h2>
        <IonList inset>
          <IonItem>
            <IonInput
              label="¿Cómo te llaman en la familia?"
              labelPlacement="stacked"
              type="text"
              placeholder="Ejemplo: Mamá"
              value={name}
              maxlength={40}
              onIonInput={(e) => setTyped(String(e.detail.value ?? ''))}
            />
          </IonItem>
        </IonList>
        <p className="footnote">Este nombre es el que ven los demás en los gastos.</p>
        <div className="actions">
          <IonButton type="submit" expand="block" shape="round" disabled={unchanged}>
            Guardar nombre
          </IonButton>
        </div>
      </form>

      <h2 className="section-title">Cuenta</h2>
      <div className="card">
        <p style={{ margin: 0 }}>
          Entraste como <strong>{user?.email}</strong>
        </p>
        <p className="muted" style={{ margin: '4px 0 0', fontSize: '0.85rem' }}>
          {isStandalone() ? 'Usando la app instalada.' : 'Usando el navegador.'}
        </p>
      </div>
      <p className="footnote">{versionText}</p>
      <div className="actions">
        <IonButton expand="block" shape="round" fill="outline" color="danger" onClick={signOut}>
          Cerrar sesión
        </IonButton>
      </div>
    </Screen>
  )
}

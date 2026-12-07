import { useState, type FormEvent } from 'react'
import { IonButton, IonInput, IonItem, IonList } from '@ionic/react'
import { signInAsTestUser } from '../firebase/app'

/** Login simulado. Solo se muestra con emuladores (desarrollo y CI). */
export function DevSignIn() {
  const [email, setEmail] = useState('ana@example.com')
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      await signInAsTestUser(email.trim().toLowerCase(), email.split('@')[0])
    } catch (err) {
      setError(String(err))
    }
  }

  return (
    <form onSubmit={submit} aria-label="Login de prueba" style={{ textAlign: 'left' }}>
      <h2 className="section-title">Modo de prueba</h2>
      <IonList inset>
        <IonItem>
          <IonInput
            label="Correo"
            labelPlacement="stacked"
            type="email"
            value={email}
            onIonInput={(e) => setEmail(String(e.detail.value ?? ''))}
            className={error ? 'ion-invalid ion-touched' : undefined}
            errorText={error ?? undefined}
          />
        </IonItem>
      </IonList>
      <p className="footnote">Emuladores activos. Entra con cualquier correo sin usar Google.</p>
      <div className="actions">
        <IonButton type="submit" expand="block" shape="round" fill="outline">
          Entrar como usuario de prueba
        </IonButton>
      </div>
    </form>
  )
}

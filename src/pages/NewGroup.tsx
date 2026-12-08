import { useEffect, useState, type FormEvent } from 'react'
import { IonButton, IonCheckbox, IonInput, IonItem, IonList, useIonRouter } from '@ionic/react'
import { useAuth } from '../auth/context'
import { Screen } from '../components/Screen'
import { CurrencySegmented } from '../components/pickers'
import { FormError } from '../components/States'
import { useUsers } from '../data/hooks'
import { createGroup } from '../data/mutations'
import { CURRENCIES, type Currency } from '../lib/money'

export function NewGroup() {
  const { state } = useAuth()
  const me = state.status === 'allowed' ? state.user.uid : ''
  const users = useUsers()
  const router = useIonRouter()
  const [name, setName] = useState('')
  const [currency, setCurrency] = useState<Currency>('CRC')
  const [picked, setPicked] = useState<string[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Hasta que el servidor confirma la lista de personas no se puede crear el grupo: con
  // solo la copia local podría faltar gente. Sin conexión, si falla o tras unos segundos,
  // se usa lo que haya (a los demás se les puede agregar después).
  const [waitedEnough, setWaitedEnough] = useState(false)
  useEffect(() => {
    const t = window.setTimeout(() => setWaitedEnough(true), 4000)
    return () => window.clearTimeout(t)
  }, [])
  const ready =
    users.status === 'error' ||
    (users.status === 'ready' && (!users.fromCache || !navigator.onLine || waitedEnough))
  const others = users.status === 'ready' ? users.data.filter((u) => u.id !== me) : []
  const selected = picked ?? others.map((u) => u.id) // por defecto, todos marcados

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!ready) return
    if (!name.trim()) return setError('Escribe un nombre para el grupo.')
    const gid = createGroup(name, selected, currency)
    router.push(`/g/${gid}/gastos`, 'root', 'replace')
  }

  return (
    <Screen title="Nuevo grupo" back={{ to: '/', label: 'Mis grupos' }}>
      <form onSubmit={submit} noValidate>
        <IonList inset>
          <IonItem>
            <IonInput
              label="Nombre del grupo"
              labelPlacement="stacked"
              type="text"
              placeholder="Ejemplo: Casa"
              value={name}
              maxlength={60}
              onIonInput={(e) => setName(String(e.detail.value ?? ''))}
            />
          </IonItem>
        </IonList>

        <h2 className="section-title">Moneda del grupo</h2>
        <CurrencySegmented label="Moneda" options={CURRENCIES} value={currency} onChange={setCurrency} />
        <p className="footnote">
          Saldos y estadísticas se ven en esta moneda. Los gastos en otra moneda se convierten con el tipo de cambio del
          BCCR. No se puede cambiar después de anotar gastos.
        </p>

        <h2 className="section-title">¿Quiénes participan?</h2>
        {!ready ? (
          <div className="card muted">Cargando personas…</div>
        ) : others.length === 0 ? (
          <div className="card muted">
            Por ahora solo tú. Cuando los demás entren a la app, los puedes agregar desde la pestaña "Grupo".
          </div>
        ) : (
          <IonList inset>
            {others.map((u) => (
              <IonItem key={u.id}>
                <IonCheckbox
                  labelPlacement="end"
                  justify="start"
                  checked={selected.includes(u.id)}
                  onIonChange={() =>
                    setPicked(selected.includes(u.id) ? selected.filter((id) => id !== u.id) : [...selected, u.id])
                  }
                >
                  {u.name}
                </IonCheckbox>
              </IonItem>
            ))}
          </IonList>
        )}

        {error && <FormError>{error}</FormError>}
        <div className="actions">
          <IonButton type="submit" expand="block" shape="round" disabled={!ready}>
            Crear grupo
          </IonButton>
        </div>
      </form>
    </Screen>
  )
}

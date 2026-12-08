import { useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { IonButton, IonInput, IonItem, IonLabel, IonList, IonNote, useIonAlert, useIonRouter } from '@ionic/react'
import { CurrencySegmented } from '../../components/pickers'
import { FormError } from '../../components/States'
import { useConfirm } from '../../components/useConfirm'
import { addMember, deleteGroup, leaveGroup, renameGroup, setGroupCurrency } from '../../data/mutations'
import { useUsers } from '../../data/hooks'
import { useRates } from '../../data/rates'
import type { Entry } from '../../data/types'
import { formatRate, mostUsedCurrency, rateBetween } from '../../lib/fx'
import { CURRENCIES, CURRENCY_INFO, type Currency } from '../../lib/money'
import { isSettledUp } from '../../lib/debts'
import { useVisitKey } from '../../nav/useVisitKey'
import { GroupScreen, useGroupData } from './groupData'
import type { Tab } from './GroupTabs'

/** Para borrar hay que escribir el nombre del grupo (sin importar mayúsculas ni espacios). */
const sameName = (typed: string, name: string) =>
  typed.trim().toLocaleLowerCase('es') === name.trim().toLocaleLowerCase('es')

/**
 * Ajustes del grupo (personas, nombre, salir, borrar). Se abre con el engranaje de
 * arriba a la derecha, dentro de la pestaña donde se tocó: "‹" y el gesto vuelven a ella.
 */
export function GroupSettings({ tab }: { tab: Tab }) {
  const { gid = '' } = useParams()
  const visit = useVisitKey()
  return (
    <GroupScreen title="Ajustes del grupo" back={{ to: `/g/${gid}/${tab}`, label: 'Volver' }}>
      <GroupSettingsBody key={visit} />
    </GroupScreen>
  )
}

/**
 * Moneda del grupo. Se elige al crearlo; se puede cambiar solo mientras no tenga gastos.
 * En un grupo viejo (sin moneda), elegirla convierte lo anotado en otras monedas con el
 * tipo de cambio de hoy, igual para todo.
 */
function CurrencySection() {
  const { group, expenses, settlements } = useGroupData()
  const all: Entry[] = [...expenses, ...settlements]
  const legacy = !group.currency
  const [picked, setPicked] = useState<Currency>(() => group.currency ?? mostUsedCurrency(all))
  const foreign = legacy ? all.filter((e) => e.currency !== picked) : []
  const rates = useRates(foreign.length > 0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!legacy && all.length > 0) {
    const c = CURRENCY_INFO[group.currency!]
    return (
      <>
        <h2 className="section-title">Moneda del grupo</h2>
        <IonList inset>
          <IonItem>
            <IonLabel>{`${c.symbol} ${c.name}`}</IonLabel>
          </IonItem>
        </IonList>
        <p className="footnote">
          Los gastos en otra moneda se convierten a esta. No se puede cambiar porque el grupo ya tiene gastos.
        </p>
      </>
    )
  }

  const foreignLive = foreign.filter((e) => !e.deletedAt).length
  const usedCurrencies = CURRENCIES.filter((c) => c !== picked && foreign.some((e) => e.currency === c))
  const ratesReady = rates.status === 'ready' && rates.rates
  const needRates = foreign.length > 0

  async function apply() {
    setError(null)
    if (!navigator.onLine) return setError('Se necesita conexión para elegir la moneda.')
    if (needRates && !ratesReady) return setError('No se pudo traer el tipo de cambio. Revisa la conexión e inténtalo de nuevo.')
    setBusy(true)
    try {
      await setGroupCurrency(group.id, picked, all, ratesReady ? rates.rates : null)
    } catch (err) {
      console.error(err)
      setError('No se pudo cambiar la moneda. Revisa la conexión e inténtalo de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  if (!legacy) {
    // Grupo nuevo sin gastos: se cambia al tocar.
    return (
      <>
        <h2 className="section-title">Moneda del grupo</h2>
        <CurrencySegmented
          label="Moneda del grupo"
          options={CURRENCIES}
          value={group.currency!}
          onChange={(c) => void setGroupCurrency(group.id, c, [], null).catch(() => setError('No se pudo cambiar la moneda.'))}
        />
        <p className="footnote">Se puede cambiar mientras el grupo no tenga gastos.</p>
        {error && <FormError>{error}</FormError>}
      </>
    )
  }

  return (
    <>
      <h2 className="section-title">Moneda del grupo</h2>
      <CurrencySegmented label="Moneda del grupo" options={CURRENCIES} value={picked} onChange={setPicked} />
      <p className="footnote">
        {foreignLive === 0
          ? 'Saldos y estadísticas se verán en esta moneda.'
          : `Hay ${foreignLive} ${foreignLive === 1 ? 'gasto o pago' : 'gastos o pagos'} en otra moneda. Se convierten todos con el tipo de cambio del BCCR de hoy${
              ratesReady
                ? ` (${usedCurrencies
                    .map((c) => {
                      const r = rateBetween(rates.rates!, c, picked)
                      const strong = r >= 1 ? c : picked
                      const weak = r >= 1 ? picked : c
                      return `${CURRENCY_INFO[strong].symbol}1 = ${CURRENCY_INFO[weak].symbol}${formatRate(r >= 1 ? r : 1 / r)}`
                    })
                    .join(', ')})`
                : ''
            }. Después no se puede cambiar.`}
      </p>
      {error && <FormError>{error}</FormError>}
      <div className="actions">
        <IonButton expand="block" shape="round" onClick={apply} disabled={busy || (needRates && rates.status === 'loading')}>
          {busy ? 'Convirtiendo…' : `Usar ${CURRENCY_INFO[picked].name.toLowerCase()}`}
        </IonButton>
      </div>
    </>
  )
}

function GroupSettingsBody() {
  const { group, members, me, balances } = useGroupData()
  const users = useUsers()
  const router = useIonRouter()
  const confirm = useConfirm()
  const [presentAlert] = useIonAlert()
  const [name, setName] = useState(group.name)
  const [settingsError, setSettingsError] = useState<string | null>(null)
  const [leaveError, setLeaveError] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const others = users.status === 'ready' ? users.data.filter((u) => !group.memberIds.includes(u.id)) : []
  const changed = name.trim() !== group.name

  function saveSettings(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return setSettingsError('Escribe un nombre para el grupo.')
    setSettingsError(null)
    renameGroup(group.id, name)
  }

  async function leave() {
    if (!isSettledUp(me, balances)) {
      setLeaveError('Para salir del grupo primero tienes que quedar al día en todas las monedas.')
      return
    }
    setLeaveError(null)
    if (!(await confirm({ header: `¿Salir del grupo "${group.name}"?`, message: 'Ya no lo vas a ver.', confirm: 'Salir' }))) return
    leaveGroup(group.id, group.memberIds)
    router.push('/', 'root', 'replace')
  }

  /** Confirmación explícita: hay que escribir el nombre del grupo. */
  function remove() {
    setDeleteError(null)
    void presentAlert({
      header: `¿Borrar el grupo "${group.name}"?`,
      message: 'Se borra para todos, con todos sus gastos y pagos. No se puede deshacer. Escribe el nombre del grupo para confirmar.',
      inputs: [{ name: 'name', type: 'text', placeholder: group.name, attributes: { 'aria-label': 'Nombre del grupo a borrar', autocapitalize: 'off' } }],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Borrar', role: 'destructive' },
      ],
      onDidDismiss: (e) => {
        if (e.detail.role !== 'destructive') return
        const typed = String(e.detail.data?.values?.name ?? '')
        if (!sameName(typed, group.name)) {
          setDeleteError('El nombre no coincide. El grupo no se borró.')
          return
        }
        deleteGroup(group.id)
        router.push('/', 'root', 'replace')
      },
    })
  }

  return (
    <>
      <h2 className="section-title">Personas</h2>
      <IonList inset>
        {members.map((m) => (
          <IonItem key={m.id}>
            <IonLabel>{m.id === me ? `${m.name} (tú)` : m.name}</IonLabel>
            {m.id === group.createdBy && (
              <IonNote slot="end" color="medium">
                Creó el grupo
              </IonNote>
            )}
          </IonItem>
        ))}
        {others.map((u) => (
          <IonItem key={u.id} button detail={false} onClick={() => addMember(group.id, u.id)}>
            <IonLabel color="primary">＋ Agregar a {u.name}</IonLabel>
          </IonItem>
        ))}
      </IonList>
      <p className="footnote">Solo aparecen quienes ya entraron a la app al menos una vez.</p>

      <CurrencySection />

      <form onSubmit={saveSettings}>
        <h2 className="section-title">Nombre</h2>
        <IonList inset>
          <IonItem>
            <IonInput
              label="Nombre del grupo"
              labelPlacement="stacked"
              type="text"
              value={name}
              maxlength={60}
              onIonInput={(e) => setName(String(e.detail.value ?? ''))}
            />
          </IonItem>
        </IonList>
        {settingsError && <FormError>{settingsError}</FormError>}
        <div className="actions">
          <IonButton type="submit" expand="block" shape="round" disabled={!changed}>
            Guardar cambios
          </IonButton>
        </div>
      </form>

      <h2 className="section-title">Salir o borrar</h2>
      <IonList inset>
        <IonItem button detail={false} onClick={leave}>
          <IonLabel color="primary" className="ion-text-center">
            Salir del grupo
          </IonLabel>
        </IonItem>
        {group.createdBy === me && (
          <IonItem button detail={false} onClick={remove}>
            <IonLabel color="danger" className="ion-text-center">
              Borrar el grupo
            </IonLabel>
          </IonItem>
        )}
      </IonList>
      {leaveError && <FormError>{leaveError}</FormError>}
      {deleteError && <FormError>{deleteError}</FormError>}
      {group.createdBy !== me && <p className="footnote">Solo quien creó el grupo lo puede borrar.</p>}
    </>
  )
}

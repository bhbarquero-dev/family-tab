import { useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { IonButton, IonInput, IonItem, IonLabel, IonList, IonNote, useIonAlert, useIonRouter } from '@ionic/react'
import { FormError } from '../../components/States'
import { useConfirm } from '../../components/useConfirm'
import { addMember, deleteGroup, leaveGroup, renameGroup } from '../../data/mutations'
import { useUsers } from '../../data/hooks'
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

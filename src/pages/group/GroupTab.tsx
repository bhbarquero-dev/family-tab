import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { BlockFooter, BlockTitle, Button, List, ListButton, ListInput, ListItem } from 'konsta/react'
import { FormError } from '../../components/States'
import { addMember, deleteGroup, leaveGroup, renameGroup } from '../../data/mutations'
import { useUsers } from '../../data/hooks'
import { isSettledUp } from '../../lib/debts'
import { useGroupData } from './GroupLayout'

export function GroupTab() {
  const { group, members, me, balances } = useGroupData()
  const users = useUsers()
  const navigate = useNavigate()
  const [name, setName] = useState(group.name)
  const [settingsError, setSettingsError] = useState<string | null>(null)
  const [leaveError, setLeaveError] = useState<string | null>(null)

  const others = users.status === 'ready' ? users.data.filter((u) => !group.memberIds.includes(u.id)) : []
  const changed = name.trim() !== group.name

  function saveSettings(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return setSettingsError('Escribe un nombre para el grupo.')
    setSettingsError(null)
    renameGroup(group.id, name)
  }

  function leave() {
    if (!isSettledUp(me, balances)) {
      setLeaveError('Para salir del grupo primero tienes que quedar al día en todas las monedas.')
      return
    }
    if (!window.confirm(`¿Salir del grupo "${group.name}"? Ya no lo vas a ver.`)) return
    leaveGroup(group.id, group.memberIds)
    navigate('/', { replace: true })
  }

  function remove() {
    if (!window.confirm(`¿Borrar el grupo "${group.name}" para todos? Se pierden todos sus gastos.`)) return
    if (!window.confirm('Esto no se puede deshacer. ¿Borrar de todos modos?')) return
    deleteGroup(group.id)
    navigate('/', { replace: true })
  }

  return (
    <>
      <BlockTitle>Personas</BlockTitle>
      <List strong inset>
        {members.map((m) => (
          <ListItem
            key={m.id}
            title={m.id === me ? `${m.name} (tú)` : m.name}
            after={m.id === group.createdBy ? 'Creó el grupo' : undefined}
          />
        ))}
        {others.map((u) => (
          <ListButton key={u.id} onClick={() => addMember(group.id, u.id)}>
            ＋ Agregar a {u.name}
          </ListButton>
        ))}
      </List>
      <BlockFooter>Solo aparecen quienes ya entraron a la app al menos una vez.</BlockFooter>

      <form onSubmit={saveSettings}>
        <BlockTitle>Ajustes</BlockTitle>
        <List strong inset>
          <ListInput
            label={<label htmlFor="group-name">Nombre del grupo</label>}
            inputId="group-name"
            type="text"
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
          />
        </List>
        {settingsError && <FormError>{settingsError}</FormError>}
        <div className="mx-4 mt-4">
          <Button large rounded type="submit" disabled={!changed}>
            Guardar cambios
          </Button>
        </div>
      </form>

      <BlockTitle>Salir</BlockTitle>
      <List strong inset>
        <ListButton onClick={leave}>Salir del grupo</ListButton>
        {group.createdBy === me && (
          <ListButton onClick={remove} colors={{ textIos: 'text-red-600' }}>
            Borrar el grupo
          </ListButton>
        )}
      </List>
      {leaveError && <FormError>{leaveError}</FormError>}
    </>
  )
}

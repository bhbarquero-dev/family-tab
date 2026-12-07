import { Block, Button, Link, List, ListItem } from 'konsta/react'
import { useAuth } from '../auth/context'
import { PlusIcon } from '../components/icons'
import { Screen } from '../components/Screen'
import { LoadError, Loading } from '../components/States'
import { useMyGroups } from '../data/hooks'
import { CURRENCY_INFO } from '../lib/money'

export function Groups() {
  const { state } = useAuth()
  const uid = state.status === 'allowed' ? state.user.uid : ''
  const groups = useMyGroups(uid)

  return (
    <Screen
      title="Mis grupos"
      right={
        <Link href="#/perfil">
          Mi perfil
        </Link>
      }
    >
      {groups.status === 'loading' && <Loading />}
      {groups.status === 'error' && <LoadError />}
      {groups.status === 'ready' && (
        <>
          {groups.data.length === 0 ? (
            <Block strong inset className="text-center">
              <p className="font-semibold">Aún no tienes grupos.</p>
              <p className="mt-1 text-black/60">Crea uno para empezar, por ejemplo "Casa" o "Paseo a la playa".</p>
            </Block>
          ) : (
            <List strong inset>
              {[...groups.data]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((g) => (
                  <ListItem
                    key={g.id}
                    link
                    href={`#/g/${g.id}/gastos`}
                    title={<span className="text-[19px] font-semibold">{g.name}</span>}
                    subtitle={`${g.memberIds.length} ${g.memberIds.length === 1 ? 'persona' : 'personas'} · ${g.currencies
                      .map((c) => CURRENCY_INFO[c].symbol)
                      .join(' ')}`}
                  />
                ))}
            </List>
          )}
          <div className="mx-4 mt-6">
            <Button large rounded href="#/nuevo-grupo" className="!gap-2">
              <PlusIcon /> Crear grupo
            </Button>
          </div>
        </>
      )}
    </Screen>
  )
}

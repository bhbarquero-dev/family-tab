import { createContext, useContext } from 'react'

export type AppUpdate = { ready: boolean; apply: () => void }
export const AppUpdateContext = createContext<AppUpdate>({ ready: false, apply: () => {} })

/** ¿Hay una versión nueva esperando? `apply` recarga la app con ella. */
export const useAppUpdate = () => useContext(AppUpdateContext)

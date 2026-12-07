import type { User } from 'firebase/auth'
import { createContext, useContext } from 'react'

export type AuthState =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'denied'; user: User }
  | { status: 'error'; user: User; message: string }
  | { status: 'allowed'; user: User }

export type AuthApi = {
  state: AuthState
  signIn: () => Promise<string | null>
  signOut: () => Promise<void>
  recheck: () => void
}

export const AuthContext = createContext<AuthApi | null>(null)

export function useAuth(): AuthApi {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}

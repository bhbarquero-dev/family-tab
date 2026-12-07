import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { FirebaseError } from 'firebase/app'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { auth, db, googleProvider } from '../firebase/app'
import { t } from '../strings'
import { AuthContext, type AuthState } from './context'


// Recuerda en este dispositivo que la cuenta ya fue aprobada,
// para poder abrir la app sin conexión.
const allowedKey = (uid: string) => `family-tab:allowed:${uid}`

async function checkAllowed(user: User): Promise<AuthState> {
  const email = user.email?.toLowerCase()
  if (!email) return { status: 'denied', user }
  try {
    const snap = await getDoc(doc(db, 'allowed', email))
    if (!snap.exists()) {
      localStorage.removeItem(allowedKey(user.uid))
      return { status: 'denied', user }
    }
    localStorage.setItem(allowedKey(user.uid), '1')
    // Crea o actualiza el perfil. Si el usuario ya puso un apodo, no se toca.
    const profileRef = doc(db, 'users', user.uid)
    const profile = await getDoc(profileRef).catch(() => null)
    if (!profile?.exists()) {
      await setDoc(profileRef, {
        name: (user.displayName ?? email.split('@')[0]).slice(0, 40),
        photoURL: user.photoURL ?? null,
        updatedAt: serverTimestamp(),
      })
    }
    return { status: 'allowed', user }
  } catch (err) {
    if (err instanceof FirebaseError && err.code === 'permission-denied') {
      localStorage.removeItem(allowedKey(user.uid))
      return { status: 'denied', user }
    }
    // Sin conexión: si este dispositivo ya lo aprobó antes, se deja pasar.
    if (localStorage.getItem(allowedKey(user.uid)) === '1') return { status: 'allowed', user }
    return { status: 'error', user, message: t.errors.checkAccess }
  }
}

function signInErrorMessage(err: unknown): string | null {
  const code = err instanceof FirebaseError ? err.code : ''
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
    case 'auth/user-cancelled':
      return t.errors.cancelled
    case 'auth/popup-blocked':
      return t.errors.popupBlocked
    case 'auth/network-request-failed':
      return t.errors.network
    default:
      console.error('Error al iniciar sesión', err)
      return `${t.errors.unknown}${code ? ` (${code})` : ''}`
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading' })
  const [checkCount, setCheckCount] = useState(0)

  useEffect(() => {
    let active = true
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        if (active) setState({ status: 'signedOut' })
        return
      }
      if (active) setState({ status: 'loading' })
      const next = await checkAllowed(user)
      if (active) setState(next)
    })
    return () => {
      active = false
      unsubscribe()
    }
  }, [checkCount])

  const signIn = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider)
      return null
    } catch (err) {
      return signInErrorMessage(err)
    }
  }, [])

  const doSignOut = useCallback(async () => {
    await signOut(auth)
  }, [])

  const recheck = useCallback(() => setCheckCount((n) => n + 1), [])

  return (
    <AuthContext.Provider value={{ state, signIn, signOut: doSignOut, recheck }}>{children}</AuthContext.Provider>
  )
}

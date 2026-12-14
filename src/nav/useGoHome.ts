import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useIonRouter, useIonViewWillEnter, type RouterDirection } from '@ionic/react'
import { HOME, stepsBackToHome, updateHome, type HomeEntry } from './home'

/** Dónde está Mis grupos en el historial. */
let home: HomeEntry = null
/** Entrada de Mis grupos a la que hay que retroceder al terminar de llegar a ella. */
let rewindTo: HomeEntry = null

/** Posición de la entrada actual en el historial (React Router la guarda en `history.state.idx`). */
function currentIndex(): number | null {
  const idx = (window.history.state as { idx?: unknown } | null)?.idx
  return typeof idx === 'number' ? idx : null
}

/** Anota dónde queda Mis grupos en el historial. Montar una vez, dentro del router. */
export function useTrackHome() {
  const location = useLocation()
  useEffect(() => {
    home = updateHome(home, location.pathname, currentIndex())
  }, [location.key, location.pathname])
}

/**
 * Lleva a Mis grupos sin dejar pantallas detrás (ver nav/home.ts). Primero va como
 * siempre (Ionic anima el cambio) y, ya en Mis grupos, `useRewindToHome` retrocede
 * hasta la entrada anterior de Mis grupos. Ese último paso no cambia de pantalla: es la
 * misma ruta, así que Ionic no hace nada.
 */
export function useGoHome() {
  const router = useIonRouter()
  return (direction: RouterDirection = 'back') => {
    rewindTo = home
    router.push(HOME, direction, 'replace')
  }
}

/** Va en Mis grupos: termina lo que empezó `useGoHome`. */
export function useRewindToHome() {
  useIonViewWillEnter(() => {
    const steps = stepsBackToHome(rewindTo, currentIndex())
    rewindTo = null
    if (steps < 0) window.history.go(steps)
  })
}

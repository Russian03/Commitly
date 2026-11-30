import { createContext, useContext } from 'react'

/** Lo que se ha pedido desde los ajustes de la app. */
export const ReducedMotionContext = createContext(false)

/** Si el móvil pide reducir las animaciones. */
export function systemPrefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/** Si hay que ahorrarse las animaciones, lo pida la app o el móvil. */
export function useReducedMotion(): boolean {
  const asked = useContext(ReducedMotionContext)
  return asked || systemPrefersReducedMotion()
}

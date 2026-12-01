import type { ReactNode } from 'react'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { prefersReducedMotion } from '../motion'
import styles from './SlidePage.module.css'

/** Milisegundos que tarda en entrar o en salir. */
const DURATION = 320
const AWAY = { transform: 'translateX(100%)' }
const HOME = { transform: 'translateX(0)' }

interface Props {
  /** Se está yendo: sale por donde entró y ya no atiende a nada. */
  readonly leaving: boolean
  readonly onEntered: () => void
  readonly onGone: () => void
  readonly children: ReactNode
}

export function SlidePage({ leaving, onEntered, onGone, children }: Props) {
  const reduced = prefersReducedMotion()
  const sheet = useRef<HTMLDivElement>(null)
  const callbacks = useRef({ onEntered, onGone })

  useLayoutEffect(() => {
    callbacks.current = { onEntered, onGone }
  })

  useLayoutEffect(() => {
    // Solo se mueve lo que se desplaza: la cabecera de la pantalla no.
    const element = sheet.current?.querySelector('[data-scroller]') ?? sheet.current
    const done = () => {
      if (leaving) callbacks.current.onGone()
      else callbacks.current.onEntered()
    }
    // El entorno de pruebas no anima.
    if (!element || reduced || !('animate' in element)) {
      done()
      return
    }
    const animation = element.animate(leaving ? [HOME, AWAY] : [AWAY, HOME], {
      duration: DURATION,
      easing: 'cubic-bezier(0.32, 0.72, 0, 1)',
      // Al salir se queda fuera hasta que se retira.
      fill: leaving ? 'forwards' : 'backwards',
    })
    let current = true
    animation.finished.then(
      () => {
        if (current) done()
      },
      // Cancelada porque ha empezado otra.
      () => undefined,
    )
    return () => {
      current = false
      animation.cancel()
    }
  }, [leaving, reduced])

  // El foco no puede quedarse en algo que desaparece.
  useEffect(() => {
    const focused = document.activeElement
    if (leaving && focused instanceof HTMLElement && sheet.current?.contains(focused)) {
      focused.blur()
    }
  }, [leaving])

  return (
    <div
      ref={sheet}
      className={styles.sheet}
      data-sheet
      inert={leaving}
      aria-hidden={leaving || undefined}
      style={leaving ? { pointerEvents: 'none' } : undefined}
    >
      {children}
    </div>
  )
}

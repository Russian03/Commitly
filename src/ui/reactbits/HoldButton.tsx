/*
 * Adaptado de HoldButton, de React Bits (https://github.com/DavidHDev/react-bits, commit 8252a56).
 * © 2026 David Haz. MIT + Commons Clause: ver docs/licencias/ReactBits-LICENSE.md.
 * Cambios: sin tamaños ni brillo; colores de la app; estilos en módulo; ola mínima; respeta el
 * ajuste de animaciones y atiende a los lectores de pantalla.
 */
import type { KeyboardEvent, MouseEvent, PointerEvent, ReactNode } from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '../motion'
import styles from './HoldButton.module.css'

/** Milisegundos que hay que mantenerlo pulsado. */
export const HOLD_MS = 1500
/** Lo que se queda a la vista el aviso de hecho antes de seguir. */
export const DONE_MS = 800
/** Lo que tarda en vaciarse al soltar antes de tiempo. */
const RELEASE_MS = 200
/** Cuánto se puede salir el dedo del botón sin cancelar, en px. */
const SLACK = 10

interface Props {
  readonly label: string
  readonly icon: ReactNode
  /** Lo que muestra, con su icono, al completarse. */
  readonly doneLabel: string
  readonly doneIcon: ReactNode
  readonly describedBy: string
  /** Se ha mantenido pulsado hasta el final: el momento de actuar. */
  readonly onHold: () => void
  /** El aviso de hecho ya se ha visto. */
  readonly onDone: () => void
  /**
   * Activado sin dedo, ratón ni teclado, como hace un lector de pantalla: no se puede mantener, así
   * que hay que pedir confirmación de otra forma.
   */
  readonly onAssistedPress: () => void
}

type Input = 'pointer' | 'key'

export function HoldButton(props: Props) {
  const { label, icon, doneLabel, doneIcon, describedBy, onHold, onAssistedPress } = props
  const [done, setDone] = useState(false)
  const reduced = prefersReducedMotion()
  const button = useRef<HTMLButtonElement>(null)
  const gesture = useRef<{ input: Input; pointer: number | null } | null>(null)
  const progress = useRef(0)
  const frame = useRef(0)

  /** Lleva el relleno hasta `target` a velocidad constante. */
  const drive = useCallback((target: number, duration: number, done?: () => void) => {
    cancelAnimationFrame(frame.current)
    const from = progress.current
    let began: number | null = null
    const step = (now: number) => {
      began ??= now
      const time = Math.min(1, (now - began) / duration)
      progress.current = from + (target - from) * time
      button.current?.style.setProperty('--hold', progress.current.toFixed(4))
      if (time < 1) frame.current = requestAnimationFrame(step)
      else done?.()
    }
    frame.current = requestAnimationFrame(step)
  }, [])

  const release = useCallback(() => {
    if (!gesture.current) return
    gesture.current = null
    button.current?.removeAttribute('data-holding')
    drive(0, RELEASE_MS)
  }, [drive])

  const begin = (input: Input, pointer: number | null = null) => {
    const element = button.current
    if (!element || gesture.current || done) return
    gesture.current = { input, pointer }
    element.setAttribute('data-holding', '')
    element.style.setProperty('--hold-width', `${element.offsetWidth}px`)
    drive(1, HOLD_MS, () => {
      gesture.current = null
      element.removeAttribute('data-holding')
      setDone(true)
      onHold()
    })
  }

  const finish = useRef(props.onDone)
  useEffect(() => {
    finish.current = props.onDone
  })
  useEffect(() => {
    if (!done) return
    const timer = setTimeout(() => {
      finish.current()
    }, DONE_MS)
    return () => {
      clearTimeout(timer)
    }
  }, [done])

  // Si la app pasa a segundo plano con el dedo puesto, no se completa sola.
  useEffect(() => {
    window.addEventListener('blur', release)
    document.addEventListener('visibilitychange', release)
    return () => {
      window.removeEventListener('blur', release)
      document.removeEventListener('visibilitychange', release)
      cancelAnimationFrame(frame.current)
    }
  }, [release])

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || !event.isPrimary) return
    begin('pointer', event.pointerId)
  }

  const onPointerEnd = (event: PointerEvent<HTMLButtonElement>) => {
    if (gesture.current?.pointer === event.pointerId) release()
  }

  // El dedo sigue «dentro» para el navegador aunque se haya ido: se comprueba la posición.
  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (gesture.current?.pointer !== event.pointerId) return
    const box = event.currentTarget.getBoundingClientRect()
    const outside =
      event.clientX < box.left - SLACK ||
      event.clientX > box.right + SLACK ||
      event.clientY < box.top - SLACK ||
      event.clientY > box.bottom + SLACK
    if (outside) release()
  }

  const isHoldKey = (key: string) => key === ' ' || key === 'Enter'

  const onKeyDown = (event: KeyboardEvent) => {
    if (!isHoldKey(event.key)) return
    // Sin esto, Intro y espacio harían además un clic.
    event.preventDefault()
    if (!event.repeat) begin('key')
  }

  const onKeyUp = (event: KeyboardEvent) => {
    if (!isHoldKey(event.key)) return
    event.preventDefault()
    if (gesture.current?.input === 'key') release()
  }

  // Un clic de dedo o ratón cuenta sus pulsaciones; el de una ayuda técnica llega a cero.
  const onClick = (event: MouseEvent) => {
    if (event.detail === 0 && !done) onAssistedPress()
  }

  const content = (
    <span className={styles.content} aria-hidden>
      <span className={styles.idle}>
        {icon}
        {label}
      </span>
      <span className={styles.finished}>
        {doneIcon}
        {doneLabel}
      </span>
    </span>
  )

  const control = (
    <button
      ref={button}
      type="button"
      className={styles.button}
      data-reduced={reduced ? '' : undefined}
      data-done={done ? '' : undefined}
      aria-disabled={done || undefined}
      aria-label={label}
      aria-describedby={describedBy}
      onClick={onClick}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onPointerLeave={onPointerEnd}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onBlur={release}
      onContextMenu={(event) => {
        event.preventDefault()
      }}
    >
      {content}
      <span className={styles.clip} aria-hidden>
        <span className={styles.fill}>{content}</span>
        <span className={styles.crest}>{content}</span>
      </span>
    </button>
  )

  return (
    <>
      {control}
      <span className={styles.announce} role="status">
        {done ? doneLabel : ''}
      </span>
    </>
  )
}

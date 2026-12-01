import type { ReactNode } from 'react'
import { useLayoutEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '../motion'

/** Milisegundos que tarda en caer o en recogerse. */
export const COLLAPSE_MS = 550

/** El entorno de pruebas no anima, y el móvil puede pedir que no se haga. */
const animates = () => !prefersReducedMotion() && 'animate' in Element.prototype

interface Props {
  readonly id: string
  readonly open: boolean
  readonly className?: string | undefined
  readonly children: ReactNode
}

/** Lo que se despliega: cae poco a poco al abrirse y se recoge igual al cerrarse. */
export function Collapse({ id, open, className, children }: Props) {
  // Cerrándose, el contenido sigue ahí hasta que termina de recogerse.
  const [present, setPresent] = useState(open)
  if (open && !present) setPresent(true)
  if (!open && present && !animates()) setPresent(false)

  const box = useRef<HTMLDivElement>(null)
  /** Si se cambia a medias, el alto al que iba. */
  const interrupted = useRef<number | null>(null)
  /** Lo que ya está abierto al aparecer no se anima. */
  const settled = useRef(open)

  useLayoutEffect(() => {
    const element = box.current
    if (!element || !present) return
    if (settled.current === open && interrupted.current === null) return
    settled.current = open

    if (!animates()) return
    const { top, height } = element.getBoundingClientRect()
    // Solo se anima lo que cabe en pantalla: así un texto largo cae igual de despacio que uno
    // corto. Al pie de la pantalla, donde casi no cabe nada, al menos un tercio.
    const room = Math.max(window.innerHeight - top, window.innerHeight / 3)
    const visible = Math.min(height, room)
    const from = interrupted.current ?? (open ? 0 : visible)
    interrupted.current = null
    const frames = [
      { height: `${String(from)}px`, opacity: from === 0 ? 0 : 1 },
      { height: `${String(open ? visible : 0)}px`, opacity: open ? 1 : 0 },
    ]
    const animation = element.animate(frames, {
      duration: COLLAPSE_MS,
      easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
      // Recogida, se queda así hasta que se retira.
      fill: open ? 'none' : 'forwards',
    })
    let current = true
    let finished = false
    animation.finished.then(
      () => {
        finished = true
        if (current && !open) setPresent(false)
      },
      () => undefined,
    )
    return () => {
      current = false
      if (!finished) interrupted.current = element.getBoundingClientRect().height
      animation.cancel()
    }
  }, [open, present])

  return (
    <div ref={box} id={id} hidden={!present} style={{ overflow: 'hidden' }}>
      {present ? <div className={className}>{children}</div> : null}
    </div>
  )
}

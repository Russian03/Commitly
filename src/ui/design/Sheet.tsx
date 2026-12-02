import type { ReactNode } from 'react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { prefersReducedMotion } from '../motion'
import styles from './Sheet.module.css'
import { CloseContext } from './sheetClose'

/** Lo que tarda en bajar la hoja al cerrarse; debe coincidir con la animación del CSS. */
const SHEET_EXIT_MS = 240

interface Props {
  /** Se lee al abrirse y da nombre a la ventana. */
  readonly heading: ReactNode
  readonly headingClassName?: string | undefined
  /** Se llama cuando la hoja ya ha bajado. */
  readonly onClose: () => void
  readonly children: ReactNode
}

/**
 * Una hoja que sube desde abajo sobre la pantalla y baja al cerrarse. Se cierra con Escape o
 * tocando fuera; dentro, `useSheetClose` hace lo mismo desde un botón.
 */
export function Sheet({ heading, headingClassName, onClose, children }: Props) {
  const id = useId()
  const title = useRef<HTMLHeadingElement>(null)
  const [closing, setClosing] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const close = useCallback(() => {
    if (timer.current !== undefined) return
    if (prefersReducedMotion()) {
      onClose()
      return
    }
    setClosing(true)
    timer.current = setTimeout(onClose, SHEET_EXIT_MS)
  }, [onClose])

  useEffect(() => {
    title.current?.focus()
    return () => {
      clearTimeout(timer.current)
    }
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
    }
  }, [close])

  return (
    <CloseContext.Provider value={close}>
      <div
        className={styles.backdrop}
        data-closing={closing ? '' : undefined}
        onClick={(event) => {
          if (event.target === event.currentTarget) close()
        }}
      >
        <div className={styles.sheet} role="dialog" aria-modal="true" aria-labelledby={id}>
          <h2 id={id} ref={title} tabIndex={-1} className={headingClassName}>
            {heading}
          </h2>
          {children}
        </div>
      </div>
    </CloseContext.Provider>
  )
}

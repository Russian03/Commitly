import { useEffect, useId, useRef } from 'react'
import { Button } from './Button'
import styles from './Confirm.module.css'

interface Props {
  readonly question: string
  readonly confirmLabel: string
  readonly cancelLabel: string
  readonly onConfirm: () => void
  readonly onCancel: () => void
  /** Cambia los botones de sitio, para que dos toques seguidos no confirmen dos pasos. */
  readonly swapped?: boolean
}

/** Segundo paso antes de una acción que no se puede deshacer. */
export function Confirm({
  question,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  swapped = false,
}: Props) {
  const id = useId()
  const ref = useRef<HTMLParagraphElement>(null)

  // El botón que la ha abierto ya no está: el foco pasa a la pregunta.
  useEffect(() => {
    ref.current?.focus()
  }, [])

  const cancel = (
    <Button key="cancel" variant="soft" onClick={onCancel}>
      {cancelLabel}
    </Button>
  )
  const confirm = (
    <Button key="confirm" onClick={onConfirm}>
      {confirmLabel}
    </Button>
  )

  return (
    <div className={styles.confirm} role="group" aria-labelledby={id}>
      <p id={id} ref={ref} tabIndex={-1}>
        {question}
      </p>
      <div className={styles.actions}>{swapped ? [confirm, cancel] : [cancel, confirm]}</div>
    </div>
  )
}

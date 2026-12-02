import { ClickSpark } from '../reactbits/ClickSpark'
import styles from './Card.module.css'

interface Props {
  readonly image: string
  readonly meta: string
  readonly title: string
  /** Presente solo en las tarjetas que se marcan. */
  readonly checked?: boolean
  /** La tarjeta abre una ventana en vez de marcarse: se anuncia como botón, no como interruptor. */
  readonly opens?: boolean
  readonly disabled?: boolean
  readonly onClick: () => void
}

/** Ilustración sobre menta, dato pequeño y título, como una ficha. */
export function Card({ image, meta, title, checked, opens, disabled, onClick }: Props) {
  return (
    <div>
      <ClickSpark active={!opens && checked === false}>
        <button
          type="button"
          className={styles.main}
          onClick={onClick}
          disabled={disabled}
          aria-pressed={opens ? undefined : checked}
          data-done={opens && checked ? '' : undefined}
          aria-haspopup={opens ? 'dialog' : undefined}
        >
          <span className={styles.art}>
            <img src={image} alt="" draggable={false} />
          </span>
          {/* El título va primero al leer; el CSS pone el dato encima, como en una ficha. */}
          <span className={styles.title} data-title>
            {title}
          </span>{' '}
          <span className={styles.meta}>{meta}</span>
        </button>
      </ClickSpark>
    </div>
  )
}

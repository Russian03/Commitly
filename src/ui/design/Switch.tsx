import { useId } from 'react'
import styles from './Switch.module.css'

interface Props {
  readonly label: string
  readonly description: string
  readonly checked: boolean
  readonly onChange: (checked: boolean) => void
}

/** Una tira con un interruptor: se toca entera. */
export function Switch({ label, description, checked, onChange }: Props) {
  const id = useId()
  const labelId = `${id}-label`
  const descriptionId = `${id}-description`

  return (
    <button
      type="button"
      role="switch"
      className={styles.switch}
      aria-checked={checked}
      aria-labelledby={labelId}
      aria-describedby={descriptionId}
      onClick={() => {
        onChange(!checked)
      }}
    >
      <span className={styles.body}>
        <span id={labelId} className={styles.label}>
          {label}
        </span>
        <span id={descriptionId} className={styles.description}>
          {description}
        </span>
      </span>
      <span className={styles.track} aria-hidden="true" />
    </button>
  )
}

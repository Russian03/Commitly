import type { ComponentPropsWithoutRef } from 'react'
import styles from './Button.module.css'

type Props = Omit<ComponentPropsWithoutRef<'button'>, 'className'> & {
  readonly variant?: 'primary' | 'soft' | 'quiet'
  /** Más bajo y sin ocupar todo el ancho. */
  readonly compact?: boolean
}

export function Button({ variant = 'primary', compact, type = 'button', ...button }: Props) {
  const classes = [styles.button, styles[variant], compact ? styles.compact : '']
  return <button type={type} className={classes.join(' ')} {...button} />
}

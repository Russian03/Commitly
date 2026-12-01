import type { ReactNode } from 'react'
import { Logo } from './Logo'
import styles from './Screen.module.css'

interface Props {
  /** Botón de la esquina superior derecha. */
  readonly action?: ReactNode
  /** El contenido se reparte el alto que haya, en columna. */
  readonly fill?: boolean
  readonly children: ReactNode
}

export function Screen({ action, fill = false, children }: Props) {
  return (
    <>
      <header className={styles.header}>
        <Logo />
        {action ? <div className={styles.action}>{action}</div> : null}
      </header>
      {/* Lo único que se desplaza. Enfocable para hacerlo con teclado aunque no tenga botones. */}
      <div className={fill ? styles.fill : styles.body} data-scroller tabIndex={0}>
        {children}
      </div>
    </>
  )
}

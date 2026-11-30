import type { Icon } from '@phosphor-icons/react'
import { ArrowSquareOutIcon } from '@phosphor-icons/react/ArrowSquareOut'
import { CaretRightIcon } from '@phosphor-icons/react/CaretRight'
import styles from './RowLink.module.css'

type Props = {
  readonly icon: Icon
  readonly title: string
  readonly detail: string
} & (
  | { readonly onClick: () => void }
  /** Una dirección de fuera: se abre en el navegador. */
  | { readonly href: string }
)

/** Una tira que lleva a otro sitio. */
export function RowLink({ icon: Glyph, title, detail, ...target }: Props) {
  const external = 'href' in target
  const Trailing = external ? ArrowSquareOutIcon : CaretRightIcon
  const content = (
    <>
      <span className={styles.lead}>
        <Glyph weight="light" size={28} aria-hidden />
      </span>
      <span className={styles.body}>
        <span className={styles.title}>{title}</span>{' '}
        <span className={styles.detail}>{detail}</span>
      </span>
      <Trailing className={styles.trailing} size={20} aria-hidden />
    </>
  )

  return external ? (
    <a className={styles.link} href={target.href} target="_blank" rel="noopener noreferrer">
      {content}
    </a>
  ) : (
    <button type="button" className={styles.link} onClick={target.onClick}>
      {content}
    </button>
  )
}

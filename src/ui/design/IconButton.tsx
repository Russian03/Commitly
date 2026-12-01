import type { IconWeight } from '@phosphor-icons/react'
import type { ComponentPropsWithoutRef, ComponentType } from 'react'
import type { GlyphProps } from './icons'
import styles from './IconButton.module.css'

type Props = Omit<ComponentPropsWithoutRef<'button'>, 'children' | 'className' | 'type'> & {
  readonly label: string
  /** Uno de los propios o de Phosphor, que además admite grosor. */
  readonly icon: ComponentType<GlyphProps & { readonly weight?: IconWeight }>
  /** Solo el icono, sin el círculo de fondo. */
  readonly bare?: boolean
}

export function IconButton({ label, icon: Glyph, bare = false, ...button }: Props) {
  return (
    <button
      type="button"
      className={bare ? styles.bare : styles.button}
      aria-label={label}
      {...button}
    >
      <Glyph weight={bare ? 'regular' : 'light'} size={bare ? 26 : 22} aria-hidden />
    </button>
  )
}

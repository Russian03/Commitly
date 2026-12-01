import type { ComponentType } from 'react'
import styles from './BottomNav.module.css'
import { IconButton } from './IconButton'
import type { GlyphProps } from './icons'
import { useLiquidSlide } from './useLiquidSlide'

export interface NavItem<Id extends string> {
  readonly id: Id
  readonly label: string
  readonly icon: ComponentType<GlyphProps>
}

interface Props<Id extends string> {
  readonly label: string
  readonly items: readonly NavItem<Id>[]
  readonly active: Id
  readonly onSelect: (id: Id) => void
}

export function BottomNav<Id extends string>({ label, items, active, onSelect }: Props<Id>) {
  const { track, goo } = useLiquidSlide(active)

  return (
    <nav className={styles.nav} aria-label={label}>
      <div ref={track} className={styles.track}>
        {/* Detrás de los botones: mientras se mueven, dibuja sus círculos como gotas. */}
        <svg className={styles.goo} aria-hidden>
          <path ref={goo} />
        </svg>
        <ul className={styles.list}>
          {items.map((item) => (
            <li
              key={item.id}
              data-id={item.id}
              className={item.id === active ? styles.active : styles.item}
            >
              <IconButton
                label={item.label}
                icon={item.icon}
                aria-current={item.id === active ? 'page' : undefined}
                onClick={() => {
                  onSelect(item.id)
                }}
              />
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}

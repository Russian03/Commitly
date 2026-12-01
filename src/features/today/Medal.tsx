import * as m from 'motion/react-m'
import type { ColorLevel } from '../../domain/level'
import { AWARD } from '../../ui/design/awardShape'
import { prefersReducedMotion } from '../../ui/motion'
import styles from './Medal.module.css'
import { ringSeconds, STEP_SECONDS } from './ringTiming'

const CENTER = 110
const RING_RADIUS = 96
const RING_WIDTH = 10
/** Separación entre tramos: lo que sobresalen las puntas redondas y un hueco a la vista. */
const GAP = (RING_WIDTH + 6) / RING_RADIUS
/** El anillo arranca abajo, así que los primeros tramos son los de la izquierda. */
const START = Math.PI

/** El galardón, dibujado en 24 × 24, centrado dentro del anillo. */
const SCALE = 6.4
const PLACE = `translate(${CENTER - 12 * SCALE} ${CENTER - 11.5 * SCALE}) scale(${SCALE})`

/** El punto del anillo a `angle` radianes desde arriba, en el sentido del reloj. */
function point(angle: number): string {
  const x = CENTER + RING_RADIUS * Math.sin(angle)
  const y = CENTER - RING_RADIUS * Math.cos(angle)
  return `${x.toFixed(2)} ${y.toFixed(2)}`
}

const arc = (from: number, to: number) =>
  `A${RING_RADIUS} ${RING_RADIUS} 0 ${to - from > Math.PI ? 1 : 0} 1 ${point(to)}`

/** El tramo número `index` de un anillo partido en `total`. */
function segment(index: number, total: number): string {
  // Con un solo tramo no hay nada que separar: dos medias vueltas.
  if (total <= 1) {
    const half = START + Math.PI
    return `M${point(START)} ${arc(START, half)} ${arc(half, half + Math.PI)}`
  }
  const step = (Math.PI * 2) / total
  const from = START + index * step + GAP / 2
  const to = START + (index + 1) * step - GAP / 2
  return `M${point(from)} ${arc(from, to)}`
}

interface RingProps {
  readonly done: number
  readonly total: number
}

/**
 * Un tramo por meta del día. Se llenan siempre en el mismo orden, según cuántas van cumplidas y
 * no cuáles.
 */
function Ring({ done, total }: RingProps) {
  const animate = !prefersReducedMotion()

  return (
    <>
      {Array.from({ length: Math.max(total, 1) }, (_, index) => (
        <path key={index} className={styles.track} d={segment(index, total)} />
      ))}
      {Array.from({ length: done }, (_, index) => {
        const delay = ringSeconds(index)
        return (
          <m.path
            key={index}
            className={styles.fill}
            d={segment(index, total)}
            initial={animate ? { pathLength: 0, opacity: 0 } : false}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{
              pathLength: { delay, duration: STEP_SECONDS, ease: 'linear' },
              // Sin esto, la punta redonda asoma antes de que le toque.
              opacity: { delay, duration: 0.01 },
            }}
          />
        )
      })}
    </>
  )
}

interface Props extends RingProps {
  readonly level: ColorLevel
  readonly perfect: boolean
}

/** La medalla del día: se vuelve más verde cuanto más alto es el nivel. */
export function Medal({ level, perfect, done, total }: Props) {
  return (
    <div className={styles.medal}>
      {/* Adorno: el texto de la ficha ya dice cómo va el día. */}
      <svg viewBox="0 0 220 220" data-level={level} aria-hidden="true" focusable="false">
        <Ring done={done} total={total} />
        <m.g
          // Con el día completo, la medalla salta cuando el anillo se cierra.
          animate={perfect ? { scale: [1, 1.18, 1], rotate: [0, -10, 0] } : {}}
          transition={{ delay: ringSeconds(done), duration: 0.5 }}
        >
          {/* El mismo galardón de la barra, en grande. */}
          <g className={styles.drawing} transform={PLACE}>
            {AWARD.ribbons.map((d) => (
              <path key={d} className={styles.face} d={`${d} Z`} />
            ))}
            <circle className={styles.face} {...AWARD.disc} />
            <path className={styles.star} d={AWARD.star} />
          </g>
        </m.g>
        {perfect ? (
          <g className={styles.sparkle}>
            <path d="M164 56 Q166.3 65.7 176 68 Q166.3 70.3 164 80 Q161.7 70.3 152 68 Q161.7 65.7 164 56 Z" />
            <path d="M52 78 Q53.5 84.5 60 86 Q53.5 87.5 52 94 Q50.5 87.5 44 86 Q50.5 84.5 52 78 Z" />
          </g>
        ) : null}
      </svg>
    </div>
  )
}

/**
 * La pantalla de carga: una cinta que entra dando vueltas, como una serpentina, y acaba formando
 * la «C» del logo en el sitio donde la tiene la cabecera de la app.
 *
 * Se escribe dentro de index.html al compilar para que se vea desde el primer instante, antes de
 * que cargue ningún código.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'

type Point = readonly [number, number]
type Curve = readonly [Point, Point, Point, Point]

/*
 * Todo en unidades del logo (38,5 × 40). La «C» es un trazo de 17 de grosor por esta línea: el
 * brazo de arriba hacia la izquierda, media vuelta y el brazo de abajo.
 */
export const THICKNESS = 17
export const C_START: Point = [30, 8.5]
export const C_END: Point = [30, 31.5]
const RADIUS = 11.5
const KAPPA = 0.5523 * RADIUS

const line = (from: Point, to: Point): Curve => [
  from,
  [from[0] + (to[0] - from[0]) / 3, from[1] + (to[1] - from[1]) / 3],
  [from[0] + ((to[0] - from[0]) * 2) / 3, from[1] + ((to[1] - from[1]) * 2) / 3],
  to,
]

const letter: readonly Curve[] = [
  line(C_START, [20, 8.5]),
  [
    [20, 8.5],
    [20 - KAPPA, 8.5],
    [8.5, 20 - KAPPA],
    [8.5, 20],
  ],
  [
    [8.5, 20],
    [8.5, 20 + KAPPA],
    [20 - KAPPA, 31.5],
    [20, 31.5],
  ],
  line([20, 31.5], C_END),
]

/*
 * El vuelo: tres vueltas de una espiral que sube en diagonal desde fuera de la pantalla,
 * cada vez más pequeñas, y una curva amplia que desemboca en la «C» yendo hacia la izquierda.
 */
const COIL = {
  from: [520, 740],
  to: [190, 330],
  radius: [90, 55],
  turns: 3,
  /** Ángulo en el que la espiral suelta la cinta: así sale hacia arriba. */
  exit: (155 * Math.PI) / 180,
} as const
/** Lo que se estira la curva de llegada desde cada extremo. */
const REACH = 140
const SAMPLES = 140

const bezier = ([a, b, c, d]: Curve, t: number): Point => {
  const u = 1 - t
  const at = (axis: 0 | 1) =>
    u * u * u * a[axis] + 3 * u * u * t * b[axis] + 3 * u * t * t * c[axis] + t * t * t * d[axis]
  return [at(0), at(1)]
}

/** Un punto de la espiral (`t` de 0 a 1) y hacia dónde avanza en él. */
function coil(t: number): { point: Point; direction: Point } {
  const [start, end] = COIL.radius
  const radius = start + (end - start) * t
  const angle = COIL.exit - 2 * Math.PI * COIL.turns * (1 - t)
  const spin = 2 * Math.PI * COIL.turns
  const [dx, dy] = [COIL.to[0] - COIL.from[0], COIL.to[1] - COIL.from[1]]
  return {
    point: [
      COIL.from[0] + dx * t + radius * Math.cos(angle),
      COIL.from[1] + dy * t + radius * Math.sin(angle),
    ],
    direction: [
      dx + (end - start) * Math.cos(angle) - radius * spin * Math.sin(angle),
      dy + (end - start) * Math.sin(angle) + radius * spin * Math.cos(angle),
    ],
  }
}

/** La espiral como curvas de Bézier y la llegada a la «C», sin quiebros entre unas y otras. */
function flightCurves(): Curve[] {
  const step = 1 / SAMPLES
  const curves: Curve[] = Array.from({ length: SAMPLES }, (_, index) => {
    const from = coil(index * step)
    const to = coil((index + 1) * step)
    const control = (point: Point, direction: Point, sign: number): Point => [
      point[0] + (sign * direction[0] * step) / 3,
      point[1] + (sign * direction[1] * step) / 3,
    ]
    return [
      from.point,
      control(from.point, from.direction, 1),
      control(to.point, to.direction, -1),
      to.point,
    ]
  })
  const { point, direction } = coil(1)
  const size = Math.hypot(...direction)
  const landing: Curve = [
    point,
    [point[0] + (direction[0] / size) * REACH, point[1] + (direction[1] / size) * REACH],
    [C_START[0] + REACH, C_START[1]],
    C_START,
  ]
  return [...curves, landing]
}

const lengthOf = (curves: readonly Curve[]) =>
  curves.reduce((total, curve) => {
    let previous = curve[0]
    let length = 0
    for (let step = 1; step <= 40; step += 1) {
      const point = bezier(curve, step / 40)
      length += Math.hypot(point[0] - previous[0], point[1] - previous[1])
      previous = point
    }
    return total + length
  }, 0)

const round = (value: number) => Math.round(value * 10) / 10
const text = ([x, y]: Point) => `${String(round(x))} ${String(round(y))}`

/** Milisegundos de vuelo y los que tarda después la cinta en convertirse en el logo. */
export const FLIGHT_MS = 1800
export const SETTLE_MS = 150
/** Lo más larga que llega a verse la cinta, en milésimas del recorrido. */
const TAIL = 300
/** La longitud que se le declara al trazado, para animarlo en milésimas. */
export const PATH_LENGTH = 1000

export interface Frame {
  /** Momento del vuelo, de 0 a 100. */
  readonly at: number
  /** Trozo visible de la cinta y dónde empieza, en milésimas del recorrido. */
  readonly visible: number
  readonly start: number
}

export function ribbon() {
  const curves = [...flightCurves(), ...letter]
  const first = curves[0]?.[0] ?? C_START
  const path = curves.reduce(
    (d, [, b, c, end]) => `${d}C${text(b)} ${text(c)} ${text(end)}`,
    `M${text(first)}`,
  )
  /** Lo que ocupa la «C» al final del recorrido. */
  const letterLength = round((lengthOf(letter) / lengthOf(curves)) * PATH_LENGTH)

  const frames: Frame[] = Array.from({ length: 21 }, (_, index) => {
    const time = index / 20
    // La cabeza sale deprisa y llega frenando.
    const head = PATH_LENGTH * (1 - (1 - time) ** 2.2)
    // La cola la alcanza al final, hasta que solo queda la «C».
    const shrink = Math.min(1, Math.max(0, (time - 0.45) / 0.55))
    const length = TAIL + (letterLength - TAIL) * shrink * shrink * (3 - 2 * shrink)
    const visible = Math.min(head, length)
    return { at: index * 5, visible: round(visible), start: round(head - visible) }
  })

  return { path, letterLength, frames }
}

function markup(root: string) {
  const logo = /\sd="([^"]+)"/.exec(readFileSync(join(root, 'design/logo.svg'), 'utf8'))?.[1]
  if (!logo) throw new Error('No se encuentra el trazo en design/logo.svg')
  const { path, frames } = ribbon()

  const keyframes = frames
    .map(
      ({ at, visible, start }) =>
        `${String(at)}%{stroke-dasharray:${String(visible)} 2000;stroke-dashoffset:${String(-start)}}`,
    )
    .join('')
  const style = [
    `@keyframes splash-fly{${keyframes}}`,
    // La cinta no se va hasta que el logo está entero debajo: si no, la «C» se aclararía.
    `.splash-ribbon{stroke-width:${String(THICKNESS)};animation:splash-fly ${String(FLIGHT_MS)}ms linear both,splash-out ${String(SETTLE_MS)}ms ${String(FLIGHT_MS + SETTLE_MS)}ms ease-out forwards}`,
    // Si la carga se alarga, el logo respira: así se ve que la app sigue trabajando.
    `.splash-logo{animation:splash-in ${String(SETTLE_MS)}ms ${String(FLIGHT_MS)}ms ease-out forwards,splash-breathe 1400ms ${String(FLIGHT_MS + 800)}ms ease-in-out infinite}`,
  ].join('')
  const svg =
    '<svg viewBox="0 0 38.5 40" width="37" height="38">' +
    `<path class="splash-ribbon" pathLength="${String(PATH_LENGTH)}" d="${path}"/>` +
    `<path class="splash-logo" d="${logo}"/></svg>`

  return { style, svg }
}

const PLACEHOLDER = '<!-- splash -->'

export function splashPlugin(root: string = process.cwd()): Plugin {
  return {
    name: 'commitly:splash',
    transformIndexHtml(html) {
      if (!html.includes(PLACEHOLDER)) {
        throw new Error(`index.html tiene que incluir ${PLACEHOLDER}`)
      }
      const { style, svg } = markup(root)
      return {
        html: html.replace(PLACEHOLDER, svg),
        tags: [{ tag: 'style', children: style, injectTo: 'head' }],
      }
    },
  }
}

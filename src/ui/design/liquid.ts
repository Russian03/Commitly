/**
 * El efecto líquido de la barra: «metaballs» sobre una misma línea que, al cruzarse, se atraen,
 * se funden y se separan como gotas de agua. Los que solo se acercan no se tocan.
 *
 * Sigue las fórmulas del componente MetaBalls de React Bits (cada gota aporta R²/d² a un campo y
 * se pinta donde el campo llega a 1), pero dibuja un contorno SVG en lugar de usar WebGL.
 */

/** Lado de la zona táctil de cada botón, en px. Su centro queda en la mitad. */
export const SLOT = 48
export const RADIUS = 21
const CENTER = SLOT / 2

/** Cuánto se alarga como mucho una gota al moverse, y a qué velocidad (px/ms) casi lo alcanza. */
const ELONGATION = 0.2
const FAST = 0.6
/** Hasta dónde pueden llegar: fundidas crecen más que sueltas, a lo ancho y a lo alto. */
const SPREAD = 3 * RADIUS
const TALLEST = 2.5 * RADIUS

export interface Drop {
  /** Borde izquierdo de su botón ahora, al empezar el cambio y al acabarlo. */
  readonly x: number
  readonly from: number
  readonly to: number
  /** Velocidad actual, en px/ms. */
  readonly speed: number
  /** La de más prioridad pasa por encima. */
  readonly priority: number
}

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const smooth = (value: number) => {
  const t = clamp(value)
  return t * t * (3 - 2 * t)
}

/** Milisegundos que tardan las gotas en llegar a su sitio. */
export const TRAVEL = 650
/** Lo que tardan después en soltarse de sus vecinas. */
export const RELEASE = 160
/** Lo que tardan en estirarse al salir. */
const RISE = 80

/**
 * Cómo está un cambio pasados `elapsed` ms. El camino son dos arcos de parábola: la velocidad sube
 * de forma uniforme hasta la mitad y baja igual hasta parar.
 *
 * - `progress`: camino recorrido (0–1).
 * - `pace`: velocidad, en camino recorrido por milisegundo.
 * - `stretch`: cuánto se atraen las gotas (0–1). `start` es lo que ya lo hacían si se interrumpió
 *   el cambio anterior.
 */
export function timeline(elapsed: number, start: number) {
  const time = clamp(elapsed / TRAVEL)
  const rise = Math.max(start, smooth(elapsed / RISE))
  const fall = smooth(1 - (elapsed - TRAVEL) / RELEASE)
  return {
    progress: time < 0.5 ? 2 * time * time : 1 - 2 * (1 - time) * (1 - time),
    pace: (4 * Math.min(time, 1 - time)) / TRAVEL,
    stretch: Math.min(rise, fall),
    done: elapsed >= TRAVEL + RELEASE,
  }
}

/** Lo visible que queda el icono de una gota tapada, según la distancia a la que la tapa. */
export function iconOpacity(distance: number): number {
  return smooth((distance - 10) / (SLOT - 18))
}

/** Si dos gotas se cruzan en este cambio, o ya se estaban tocando al empezarlo. */
function meet(a: Drop, b: Drop): boolean {
  const before = a.from - b.from
  return before * (a.to - b.to) < 0 || Math.abs(before) < 2 * RADIUS
}

/**
 * El campo de las gotas: la forma ocupa donde vale 1 o más. Las dos de cada cruce suman sus
 * aportaciones, como en un «metaball»; las demás cuentan solo cada una por sí misma. Al bajar
 * `stretch`, la suma tiende a la mayor de las dos, es decir, a gotas sueltas, sin saltos.
 *
 * Se consulta miles de veces por fotograma: por eso reutiliza la memoria.
 */
function field(drops: readonly Drop[], stretch: number) {
  const centers = drops.map(({ x }) => x + CENTER)
  // Al moverse se alargan en el sentido de la marcha y se estrechan, sin cambiar de área.
  const lengths = drops.map(({ speed }) => 1 + ELONGATION * Math.tanh(Math.abs(speed) / FAST))
  const pairs = drops.flatMap((drop, index) =>
    drops.flatMap((other, otherIndex): [number, number][] =>
      stretch > 0 && otherIndex > index && meet(drop, other) ? [[index, otherIndex]] : [],
    ),
  )
  const power = 1 / Math.max(stretch, 0.025)
  const values = new Float64Array(drops.length)

  const join = (a: number, b: number) => {
    if (power === 1) return a + b
    const largest = Math.max(a, b)
    return largest * ((a / largest) ** power + (b / largest) ** power) ** (1 / power)
  }

  return (x: number, y: number): number => {
    let alone = 0
    for (let index = 0; index < values.length; index += 1) {
      const length = lengths[index] ?? 1
      const dx = (x - (centers[index] ?? 0)) / length
      const dy = y * length
      const own = (RADIUS * RADIUS) / Math.max(dx * dx + dy * dy, 1e-6)
      values[index] = own
      if (own > alone) alone = own
    }
    let joined = 0
    for (const [a, b] of pairs) {
      const extra = join(values[a] ?? 0, values[b] ?? 0) - alone
      // Donde coinciden varias uniones se combinan sin sumarse enteras ni hacer esquinas.
      if (extra > 0) joined += extra * extra * extra
    }
    return joined === 0 ? alone : alone + Math.cbrt(joined)
  }
}

/** El punto entre `inside` y `outside` en el que se cruza el contorno. */
function edge(isInside: (value: number) => boolean, inside: number, outside: number): number {
  let [low, high] = [inside, outside]
  for (let step = 0; step < 10; step += 1) {
    const middle = (low + high) / 2
    if (isInside(middle)) low = middle
    else high = middle
  }
  return low
}

/** El trazado SVG de las gotas. Es simétrico respecto a la línea de los centros. */
function outline(drops: readonly Drop[], stretch: number): string {
  if (drops.length === 0) return ''
  const value = field(drops, stretch)
  const onAxis = (x: number) => value(x, 0) >= 1
  const positions = drops.map(({ x }) => x + CENTER)
  const first = Math.min(...positions) - SPREAD
  const last = Math.max(...positions) + SPREAD

  // Los tramos del eje que quedan dentro: cada uno es una gota suelta o varias fundidas.
  const spans: [number, number][] = []
  let start: number | null = null
  for (let x = first; x <= last + 1; x += 1) {
    const inside = onAxis(x)
    if (inside && start === null) start = edge(onAxis, x, x - 1)
    if (!inside && start !== null) {
      spans.push([start, edge(onAxis, x - 1, x)])
      start = null
    }
  }

  return spans
    .map(([from, to]) => {
      // Más puntos junto a los extremos, donde el contorno es casi vertical.
      const count = Math.max(32, Math.ceil(to - from))
      const points = Array.from({ length: count + 1 }, (_, index) => {
        const x = from + ((to - from) * (1 - Math.cos((Math.PI * index) / count))) / 2
        const end = index === 0 || index === count
        const half = end ? 0 : edge((y) => value(x, y) >= 1, 0, TALLEST)
        return [x.toFixed(2), half] as const
      })
      const top = points.map(([x, half]) => `${x} ${(CENTER - half).toFixed(2)}`)
      const bottom = points
        .slice(1, -1)
        .reverse()
        .map(([x, half]) => `${x} ${(CENTER + half).toFixed(2)}`)
      return `M${[...top, ...bottom].join('L')}Z`
    })
    .join('')
}

/** El contorno y la visibilidad de cada icono en un instante, con las gotas atraídas `stretch`. */
export function liquidFrame(drops: readonly Drop[], stretch: number) {
  const icons = drops.map((drop) =>
    drops.reduce(
      (visible, other) =>
        other.priority > drop.priority
          ? Math.min(visible, iconOpacity(Math.abs(drop.x - other.x)))
          : visible,
      1,
    ),
  )
  return { path: outline(drops, stretch), icons }
}

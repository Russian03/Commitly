import { describe, expect, it } from 'vitest'
import type { Drop } from './liquid'
import { iconOpacity, liquidFrame, RADIUS, RELEASE, timeline, TRAVEL } from './liquid'

const drop = (x: number, from = x, to = x, priority = 0): Drop => ({
  x,
  from,
  to,
  speed: 0,
  priority,
})

/** Las piezas sueltas de un trazado, cada una como lista de puntos. */
const blobs = (path: string) =>
  path
    .split('M')
    .filter(Boolean)
    .map((blob) =>
      blob
        .replace('Z', '')
        .split('L')
        .map((point) => point.split(' ').map(Number) as [number, number]),
    )

/** Área encerrada por el trazado, en px². */
const area = (path: string) =>
  blobs(path).reduce((total, points) => {
    const twice = points.reduce((sum, [x, y], index) => {
      const [nextX, nextY] = points[(index + 1) % points.length] ?? [x, y]
      return sum + x * nextY - nextX * y
    }, 0)
    return total + Math.abs(twice) / 2
  }, 0)

/** Dos gotas separadas `distance` px que se cruzan en este cambio. */
const crossing = (distance: number, stretch = 1) =>
  liquidFrame([drop(0, 0, 200, 2), drop(distance, 100, 50)], stretch).path

/** Medio grosor en el punto medio entre las dos. */
const waist = (distance: number) => {
  const middle = 24 + distance / 2
  const near = blobs(crossing(distance))
    .flat()
    .filter(([x, y]) => Math.abs(x - middle) < 1.5 && y <= 24)
  return near.length === 0 ? 0 : 24 - Math.max(...near.map(([, y]) => y))
}

const distances = Array.from({ length: 200 }, (_, index) => index / 2)

/** El mayor cambio de área entre dos fotogramas seguidos. */
const biggestJump = (paths: readonly string[]) => {
  const areas = paths.map(area)
  return Math.max(...areas.slice(1).map((value, index) => Math.abs(value - (areas[index] ?? 0))))
}

describe('el contorno', () => {
  it('de una gota quieta es un círculo exacto', () => {
    const [circle = [], ...others] = blobs(liquidFrame([drop(10)], 1).path)

    expect(others).toEqual([])
    for (const [x, y] of circle) expect(Math.hypot(x - 34, y - 24)).toBeCloseTo(RADIUS, 1)
  })

  it('de una gota en marcha se alarga y se estrecha', () => {
    const [moving = []] = blobs(liquidFrame([{ ...drop(10), speed: -0.9 }], 1).path)
    const xs = moving.map(([x]) => x)
    const ys = moving.map(([, y]) => y)

    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(2 * RADIUS + 4)
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(2 * RADIUS - 4)
  })

  it('funde en una sola pieza dos gotas antes de que se toquen', () => {
    expect(blobs(crossing(56))).toHaveLength(1)
  })

  it('las deja sueltas cuando están lejos', () => {
    expect(blobs(crossing(64))).toHaveLength(2)
  })

  it('adelgaza el cuello poco a poco al alejarse', () => {
    expect(waist(44)).toBeGreaterThan(waist(50))
    expect(waist(50)).toBeGreaterThan(waist(56))
    expect(waist(56)).toBeGreaterThan(0)
  })

  it('hincha las gotas al juntarse, como el agua', () => {
    const heights = blobs(crossing(10))
      .flat()
      .map(([, y]) => 24 - y)

    expect(Math.max(...heights)).toBeGreaterThan(RADIUS * 1.2)
    expect(Math.max(...heights)).toBeLessThanOrEqual(RADIUS * Math.SQRT2)
  })

  it('cambia sin saltos al acercarse o alejarse', () => {
    // Medio píxel más lejos nunca cambia el área en más de lo que mide una franja fina.
    expect(biggestJump(distances.map((distance) => crossing(distance)))).toBeLessThan(70)
  })

  it('cambia sin saltos al soltarse una vez en su sitio', () => {
    const releasing = Array.from({ length: 101 }, (_, index) => crossing(48, index / 100))

    expect(biggestJump(releasing)).toBeLessThan(40)
  })
})

describe('timeline', () => {
  it('empieza y acaba quieta y sin atraer', () => {
    expect(timeline(0, 0)).toEqual({ progress: 0, pace: 0, stretch: 0, done: false })
    expect(timeline(TRAVEL + RELEASE, 0)).toEqual({ progress: 1, pace: 0, stretch: 0, done: true })
  })

  it('acelera hasta la mitad y frena igual, como una parábola', () => {
    const at = (part: number) => timeline(TRAVEL * part, 0)

    expect([0, 0.25, 0.5, 0.75, 1].map((part) => at(part).progress)).toEqual([
      0, 0.125, 0.5, 0.875, 1,
    ])
    expect(at(0.5).pace).toBeCloseTo(2 / TRAVEL)
    expect(at(0.25).pace).toBeCloseTo(at(0.75).pace)
  })

  it('va atrayendo durante todo el camino', () => {
    expect(timeline(TRAVEL * 0.2, 0).stretch).toBe(1)
    expect(timeline(TRAVEL, 0).stretch).toBe(1)
  })

  it('al llegar se queda en su sitio mientras se suelta', () => {
    const arriving = timeline(TRAVEL + RELEASE / 2, 0)

    expect(arriving.progress).toBe(1)
    expect(arriving.done).toBe(false)
    expect(arriving.stretch).toBeGreaterThan(0)
    expect(arriving.stretch).toBeLessThan(1)
  })

  it('al interrumpirse sigue desde donde estaba', () => {
    expect(timeline(0, 0.7).stretch).toBe(0.7)
  })
})

describe('iconOpacity', () => {
  it('esconde el icono tapado y lo recupera al apartarse', () => {
    expect(iconOpacity(0)).toBe(0)
    expect(iconOpacity(24)).toBeGreaterThan(0)
    expect(iconOpacity(24)).toBeLessThan(1)
    expect(iconOpacity(48)).toBe(1)
  })
})

describe('liquidFrame', () => {
  const resting = [drop(0, 0, 0, 2), drop(48), drop(96)]
  const pieces = (drops: Drop[]) => blobs(liquidFrame(drops, 1).path).length

  it('en reposo son círculos sueltos con sus iconos a la vista', () => {
    const frame = liquidFrame(resting, 0)

    expect(blobs(frame.path)).toHaveLength(3)
    expect(frame.icons).toEqual([1, 1, 1])
  })

  it('la que se va no toca a la vecina que deja atrás', () => {
    // Sale hacia la izquierda; la de su derecha estaba al lado y no se mueve.
    expect(pieces([drop(196, 200, 0, 3), drop(248)])).toBe(2)
  })

  it('no une las que solo llegan a quedar juntas', () => {
    expect(pieces([drop(152, 0, 200, 2), drop(200, 248, 248)])).toBe(2)
  })

  it('no pega entre sí a las vecinas que cruza una tercera', () => {
    // Dos quietas, una junto a otra, y una tercera que pasará por las dos desde lejos.
    const frame = [drop(0, 0, 200, 3), drop(120, 120, 120), drop(168, 168, 168)]

    expect(pieces(frame)).toBe(3)
  })

  it('sigue uniéndolas mientras se separan, ya cruzadas', () => {
    expect(pieces([drop(104, 0, 144, 2), drop(50, 96, 48)])).toBe(1)
  })

  it('no suelta de golpe las que se estaban tocando al cambiar de rumbo', () => {
    expect(pieces([drop(100, 100, 0, 3), drop(130, 130, 200, 2)])).toBe(1)
  })

  it('esconde solo el icono de la gota que queda debajo', () => {
    expect(liquidFrame([drop(50, 50, 50, 2), drop(48)], 1).icons).toEqual([1, 0])
  })

  it('sin gotas no dibuja nada', () => {
    expect(liquidFrame([], 1).path).toBe('')
  })
})

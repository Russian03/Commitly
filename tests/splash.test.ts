// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { C_END, C_START, PATH_LENGTH, ribbon, splashPlugin } from '../scripts/splash.ts'

const { path, letterLength, frames } = ribbon()

type Point = [number, number]

/** El punto inicial y las curvas del trazado, cada una con sus tres puntos. */
function parse(d: string) {
  const pairs = (text: string) => {
    const values = text.trim().split(/\s+/).map(Number)
    return Array.from({ length: values.length / 2 }, (_, i): Point => [
      values[2 * i] ?? NaN,
      values[2 * i + 1] ?? NaN,
    ])
  }
  const [start = '', ...curves] = d.slice(1).split('C')
  return { start: pairs(start)[0] ?? [NaN, NaN], curves: curves.map(pairs) }
}

describe('la cinta de la pantalla de carga', () => {
  const { start, curves } = parse(path)

  it('entra desde fuera de la pantalla', () => {
    // El logo está arriba a la izquierda: a más de 420 unidades ya no se ve en un móvil.
    expect(start[0]).toBeGreaterThan(420)
  })

  it('termina recorriendo la «C»', () => {
    const ends = curves.map((curve) => curve[2])

    expect(ends.at(-5)).toEqual([...C_START])
    expect(ends.at(-1)).toEqual([...C_END])
  })

  it('no tiene quiebros', () => {
    let previous: Point = start
    let direction: number | null = null
    for (const [first = previous, second = previous, end = previous] of curves) {
      const leaving = Math.atan2(first[1] - previous[1], first[0] - previous[0])
      if (direction !== null) {
        const turn = Math.abs(
          Math.atan2(Math.sin(leaving - direction), Math.cos(leaving - direction)),
        )
        expect(turn).toBeLessThan(0.25)
      }
      direction = Math.atan2(end[1] - second[1], end[0] - second[0])
      previous = end
    }
  })

  it('da varias vueltas antes de llegar', () => {
    const headings = curves.map(([, second = [0, 0], end = [0, 0]]) =>
      Math.atan2(end[1] - second[1], end[0] - second[0]),
    )
    const turned = headings.slice(1).reduce((total, angle, i) => {
      const previous = headings[i] ?? angle
      return total + Math.atan2(Math.sin(angle - previous), Math.cos(angle - previous))
    }, 0)

    expect(Math.abs(turned)).toBeGreaterThan(2 * 2 * Math.PI)
  })

  it('empieza sin verse y acaba ocupando exactamente la «C»', () => {
    expect(frames[0]).toEqual({ at: 0, visible: 0, start: 0 })
    const last = frames.at(-1)
    expect(last?.at).toBe(100)
    expect(last?.visible).toBe(letterLength)
    expect((last?.start ?? 0) + (last?.visible ?? 0)).toBeCloseTo(PATH_LENGTH, 0)
  })

  it('avanza siempre: ni la cabeza ni la cola retroceden', () => {
    const heads = frames.map(({ start: tail, visible }) => tail + visible)
    const tails = frames.map(({ start: tail }) => tail)

    expect(heads).toEqual([...heads].sort((a, b) => a - b))
    expect(tails).toEqual([...tails].sort((a, b) => a - b))
  })
})

describe('splashPlugin', () => {
  const transform = (html: string) => {
    const hook = splashPlugin().transformIndexHtml as unknown as (input: string) => {
      html: string
      tags: { children: string }[]
    }
    return hook(html)
  }

  it('mete la cinta y el logo en index.html', () => {
    const result = transform(readFileSync('index.html', 'utf8'))
    const logo = /\sd="([^"]+)"/.exec(readFileSync('design/logo.svg', 'utf8'))?.[1] ?? ''

    expect(result.html).toContain(`d="${path}"`)
    expect(result.html).toContain(`d="${logo}"`)
    expect(result.tags[0]?.children).toContain('@keyframes splash-fly')
  })

  it('falla si index.html no tiene dónde ponerla', () => {
    expect(() => transform('<html></html>')).toThrow()
  })
})

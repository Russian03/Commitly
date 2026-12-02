import { describe, expect, it } from 'vitest'
import type { DayRecords } from './appData'
import { barAt, catchUp, catchUpTotal, duration, pointsAt, timeline } from './catchUp'
import type { DayKey } from './date'
import { addDays } from './date'
import { experience } from './experience'
import type { Goal } from './goal'
import { dataWith, EVERY_DAY, record } from './testing'

const goal = (id: 'g1' | 'g2', title: string): Goal => ({
  id,
  content: { kind: 'custom', title },
  weekdays: EVERY_DAY,
  tracking: { mode: 'check' as const },
  removedOn: null,
})
const FIRST: DayKey = '2026-11-01'
const run = (count: number, done: boolean, from = FIRST): DayRecords =>
  Object.fromEntries(
    Array.from({ length: count }, (_, i) => [addDays(from, i), record(['g1'], done ? ['g1'] : [])]),
  )

describe('catchUp', () => {
  const data = dataWith({ goals: [goal('g1', 'Nadar')], days: run(10, true) })
  const last = addDays(FIRST, 9)

  it('primero los puntos de las metas y luego cada logro', () => {
    const found = catchUp(data, null, last)

    expect(found?.before).toBe(0)
    expect(found?.segments).toEqual([
      { kind: 'days', days: 10, points: 150 },
      { kind: 'goal', goal: 'g1', days: 10, points: 100 },
      { kind: 'perfect', days: 10, points: 200 },
    ])
  })

  it('lo que suma coincide con la experiencia', () => {
    const found = catchUp(data, addDays(FIRST, 4), last)

    expect((found?.before ?? 0) + (found ? catchUpTotal(found) : 0)).toBe(experience(data, last))
  })

  it('parte de lo ya visto y no repite sus logros', () => {
    const found = catchUp(data, addDays(FIRST, 9), last)

    expect(found).toBeNull()
  })

  it('no da nada si no se cumplió nada', () => {
    expect(
      catchUp(dataWith({ goals: [goal('g1', 'A')], days: run(3, false) }), null, last),
    ).toBeNull()
  })

  it('una racha rota y rehecha vuelve a dar el logro', () => {
    const days = {
      ...run(10, true),
      [addDays(FIRST, 10)]: record(['g1']),
      ...run(10, true, addDays(FIRST, 11)),
    }
    const both = dataWith({ goals: [goal('g1', 'Nadar')], days })

    const found = catchUp(both, addDays(FIRST, 10), addDays(FIRST, 20))

    expect(found?.segments.filter(({ kind }) => kind === 'goal')).toHaveLength(1)
    expect((found?.before ?? 0) + (found ? catchUpTotal(found) : 0)).toBe(
      experience(both, addDays(FIRST, 20)),
    )
  })
})

describe('recorrido de la barra', () => {
  const found = catchUp(
    dataWith({ goals: [goal('g1', 'Nadar')], days: run(10, true) }),
    null,
    '2026-11-10',
  )
  const legs = found ? timeline(found) : []

  it('va de un trozo al siguiente sin saltos y empieza tras una pausa', () => {
    expect(legs).toHaveLength(3)
    expect(legs[0]?.from).toBe(0)
    expect(legs[0]?.start).toBeGreaterThan(0)
    expect(legs[1]?.from).toBe(legs[0]?.to)
    expect(legs[2]?.to).toBe(450)
    expect(duration(legs)).toBeGreaterThan(2000)
  })

  it('avanza a velocidad constante dentro de cada trozo', () => {
    const [first] = legs
    if (!first) throw new Error('Falta el primer trozo')

    expect(pointsAt(legs, 0, 0)).toBe(0)
    expect(pointsAt(legs, 0, first.start + first.millis / 2)).toBeCloseTo(75)
    expect(pointsAt(legs, 0, first.start + first.millis)).toBe(150)
    expect(pointsAt(legs, 0, duration(legs) + 5000)).toBe(450)
  })

  it('los trozos de logros no pasan de un tiempo total y los de días tardan más con más niveles', () => {
    const many = Array.from({ length: 30 }, () => ({
      kind: 'perfect' as const,
      days: 10,
      points: 1,
    }))
    const fast = timeline({ before: 0, segments: many })
    expect(fast[0]?.millis).toBe(350)

    const small = timeline({ before: 0, segments: [{ kind: 'days', days: 1, points: 50 }] })
    const big = timeline({ before: 0, segments: [{ kind: 'days', days: 40, points: 3000 }] })
    expect(big[0]?.millis).toBeGreaterThan(small[0]?.millis ?? 0)
    expect(big[0]?.millis).toBeLessThanOrEqual(2600)
  })

  it('dice en qué nivel y en qué fracción está', () => {
    expect(barAt(0)).toEqual({ level: 1, fraction: 0 })
    expect(barAt(150)).toEqual({ level: 2, fraction: 0.25 })
    expect(barAt(300)).toEqual({ level: 3, fraction: 0 })
  })
})

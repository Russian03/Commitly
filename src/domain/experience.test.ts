import { describe, expect, it } from 'vitest'
import type { DayRecords } from './appData'
import { addDays } from './date'
import type { DayKey } from './date'
import { experience, experienceParts } from './experience'
import type { Goal } from './goal'
import { dataWith, EVERY_DAY, record } from './testing'

const goal: Goal = {
  id: 'g1',
  content: { kind: 'custom', title: 'Nadar' },
  weekdays: EVERY_DAY,
  tracking: { mode: 'check' as const },
  removedOn: null,
}

const FIRST: DayKey = '2026-11-01'

/** `count` días seguidos con la única meta cumplida. */
function perfectDays(count: number): DayRecords {
  return Object.fromEntries(
    Array.from({ length: count }, (_, i) => [addDays(FIRST, i), record(['g1'], ['g1'])]),
  )
}

describe('experience', () => {
  it('sin historial es cero', () => {
    expect(experience(dataWith({}), FIRST)).toBe(0)
  })

  it('suma los puntos de cada día', () => {
    const data = dataWith({ goals: [goal], days: perfectDays(9) })

    expect(experience(data, addDays(FIRST, 8))).toBe(9 * 15)
  })

  it('al llegar a diez suma el logro de la meta y el de días perfectos', () => {
    const data = dataWith({ goals: [goal], days: perfectDays(10) })

    // 10 días × 15, logro de la meta (100) y logro de días perfectos (200).
    expect(experience(data, addDays(FIRST, 9))).toBe(150 + 100 + 200)
  })

  it('solo cuenta hasta el día indicado', () => {
    const data = dataWith({ goals: [goal], days: perfectDays(10) })

    expect(experience(data, addDays(FIRST, 8))).toBe(135)
  })

  it('conserva lo ganado por una meta que después se quitó', () => {
    const removed = { ...goal, removedOn: addDays(FIRST, 11) }
    const data = dataWith({
      goals: [removed],
      days: { ...perfectDays(10), [addDays(FIRST, 10)]: record([]) },
    })

    expect(experience(data, addDays(FIRST, 10))).toBe(450)
  })

  it('al romper una racha y rehacerla se vuelven a ganar sus logros', () => {
    const days = {
      ...perfectDays(10),
      [addDays(FIRST, 10)]: record(['g1']),
      ...Object.fromEntries(
        Array.from({ length: 10 }, (_, i) => [addDays(FIRST, 11 + i), record(['g1'], ['g1'])]),
      ),
    }
    const data = dataWith({ goals: [goal], days })

    // 20 días de 15 puntos, el logro de 10 días de la meta dos veces (una por racha) y el de
    // 10 días perfectos una sola vez: los días perfectos se cuentan en total.
    expect(experience(data, addDays(FIRST, 20))).toBe(300 + 200 + 200)
  })

  it('una racha larga que se rompe conserva lo ganado y no cobra otra vez sin rehacerla', () => {
    const days = {
      ...Object.fromEntries(
        Array.from({ length: 20 }, (_, i) => [addDays(FIRST, i), record(['g1'], ['g1'])]),
      ),
      [addDays(FIRST, 20)]: record(['g1']),
      [addDays(FIRST, 21)]: record(['g1'], ['g1']),
    }
    const data = dataWith({ goals: [goal], days })

    // Hasta el 20: logro de 10 días (100). Al romper nada se quita y la racha nueva de 1 día no da más.
    expect(experienceParts(data, addDays(FIRST, 21)).streaks).toBe(100)
  })
})

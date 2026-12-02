import { describe, expect, it } from 'vitest'
import { addGoal, logAmount, toggleGoal, updateGoal } from './actions'
import { createEmptyData } from './appData'
import type { PresetId, Tracking } from './goal'
import { PRESET_TRACKING } from './goal'
import { totalPoints } from './points'
import { summarizeDay } from './summary'
import { custom, unwrap } from './testing'
import { toBase } from './units'
import { weightOf } from './weight'

const FRIDAY = '2026-11-27'
const SATURDAY = '2026-11-28'

const goal = (preset: PresetId, target: number) => {
  const tracking = PRESET_TRACKING[preset]
  if (tracking.mode === 'check') throw new Error('Sin cantidad')
  return { content: { kind: 'preset', preset } as const, tracking: { ...tracking, target } }
}

const read = (target: number) => ({
  ...goal('read', target),
  weekdays: [1, 2, 3, 4, 5, 6, 7] as const,
})

describe('weightOf', () => {
  it.each([
    ['read', 1, 0.5],
    ['read', 10, 1],
    ['read', 19, 1],
    ['read', 20, 2],
    ['study', 90, 2],
    ['run', 8, 2],
    ['water', 1000, 0.5],
    ['water', 4000, 1],
    ['fruit', 8, 1],
    ['social', 15, 1],
  ] as const)('%s con objetivo %i vale %d', (preset, target, weight) => {
    expect(weightOf(goal(preset, target))).toBe(weight)
  })

  it('compara las millas como kilómetros', () => {
    expect(weightOf(goal('run', toBase(5, 'mi')))).toBe(2)
  })

  it('las propias y las de marcar valen 1', () => {
    const tracking: Tracking = { mode: 'count', unit: 'pages', target: 1, step: 1 }
    expect(weightOf({ content: custom('Leer').content, tracking })).toBe(1)
    expect(
      weightOf({ content: { kind: 'preset', preset: 'diet' }, tracking: PRESET_TRACKING.diet }),
    ).toBe(1)
  })

  it('las de ejemplo empiezan valiendo 1', () => {
    for (const [preset, tracking] of Object.entries(PRESET_TRACKING)) {
      const content = { kind: 'preset', preset: preset as PresetId } as const
      expect(weightOf({ content, tracking })).toBe(1)
    }
  })
})

describe('el peso en el día', () => {
  const ambitious = unwrap(addGoal(createEmptyData(), FRIDAY, read(20)))
  const full = unwrap(logAmount(ambitious, FRIDAY, 'g1', { kind: 'set', value: 20 }))

  it('se copia al día y sube color y puntos', () => {
    const record = full.days[FRIDAY]
    expect(record?.weights).toEqual({ g1: 2 })
    // Peso 2 completo: 20 puntos y 10 más por día perfecto.
    expect(totalPoints(full, FRIDAY)).toBe(30)
    expect(record && summarizeDay(record)).toMatchObject({ total: 1, done: 1, weight: 2 })
  })

  it('al cambiar el objetivo solo cambia el día de hoy', () => {
    const next = unwrap(updateGoal(full, SATURDAY, 'g1', read(5)))

    expect(next.days[FRIDAY]?.weights).toEqual({ g1: 2 })
    expect(next.days[SATURDAY]?.weights).toEqual({ g1: 0.5 })
  })

  it('un objetivo corriente no guarda nada y los días nuevos heredan el peso', () => {
    const plain = unwrap(addGoal(createEmptyData(), FRIDAY, read(10)))
    expect(plain.days[FRIDAY]).toEqual({ scheduled: ['g1'], done: [] })

    const mixed = unwrap(addGoal(ambitious, SATURDAY, custom('Pintar')))
    expect(mixed.days[SATURDAY]?.weights).toEqual({ g1: 2 })
    expect(unwrap(toggleGoal(mixed, SATURDAY, 'g2')).days[SATURDAY]?.weights).toEqual({ g1: 2 })
  })

  it('con menos del mínimo cuenta la mitad', () => {
    const small = unwrap(addGoal(createEmptyData(), FRIDAY, read(1)))
    const done = unwrap(logAmount(small, FRIDAY, 'g1', { kind: 'set', value: 1 }))

    // 5 puntos y 2,5 por día perfecto, redondeado.
    expect(totalPoints(done, FRIDAY)).toBe(8)
  })
})

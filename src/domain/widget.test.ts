import { describe, expect, it } from 'vitest'
import type { AppData } from './appData'
import { createEmptyData } from './appData'
import { addGoal, toggleGoal } from './actions'
import { reconcile } from './history'
import { preset } from './testing'
import { widgetSnapshot } from './widget'

// Viernes.
const TODAY = '2026-11-27'

function withGoals(): AppData {
  let data = reconcile(createEmptyData(), TODAY)
  for (const draft of [preset('diet'), preset('read', [1])]) {
    const result = addGoal(data, TODAY, draft)
    if (!result.ok) throw new Error(result.error)
    data = result.data
  }
  return data
}

describe('widgetSnapshot', () => {
  it('sin metas no hay nada que enseñar', () => {
    expect(widgetSnapshot(createEmptyData(), TODAY)).toEqual({
      day: TODAY,
      levels: {},
      total: 0,
      pending: [],
      week: [[], [], [], [], [], [], []],
    })
  })

  it('da las metas pendientes de hoy y lo que toca cada día de la semana', () => {
    const snapshot = widgetSnapshot(withGoals(), TODAY)

    expect(snapshot.total).toBe(1)
    expect(snapshot.pending).toEqual(['diet'])
    expect(snapshot.week[0]).toEqual(['read', 'diet'])
    expect(snapshot.week[4]).toEqual(['diet'])
  })

  it('al cumplirlo todo no queda nada pendiente y el día se pinta', () => {
    const data = withGoals()
    const goal = data.goals.find((item) => item.weekdays.length === 7)
    const result = toggleGoal(data, TODAY, goal?.id ?? 'g0')
    if (!result.ok) throw new Error(result.error)

    const snapshot = widgetSnapshot(result.data, TODAY)

    expect(snapshot.pending).toEqual([])
    expect(snapshot.levels).toEqual({ [TODAY]: 1 })
  })

  it('solo lleva las siete semanas que se ven, desde un lunes', () => {
    const record = { scheduled: ['g1'], done: ['g1'] } as const
    const data: AppData = {
      ...createEmptyData(),
      days: { '2026-10-11': record, '2026-10-12': record },
    }

    expect(widgetSnapshot(data, TODAY).levels).toEqual({ '2026-10-12': 1 })
  })
})

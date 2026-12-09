import { describe, expect, it } from 'vitest'
import { addGoal, toggleGoal } from './actions'
import type { AppData } from './appData'
import { createEmptyData } from './appData'
import type { DayKey } from './date'
import { addDays } from './date'
import type { GoalDraft } from './goal'
import { reconcile } from './history'
import { reminders } from './reminders'
import { preset } from './testing'

// Viernes.
const TODAY: DayKey = '2026-11-27'
const EARLY = new Date(2026, 10, 27, 7)

function withGoals(drafts: readonly GoalDraft[], start: DayKey = TODAY): AppData {
  return drafts.reduce(
    (data, draft) => {
      const result = addGoal(data, start, draft)
      if (!result.ok) throw new Error(result.error)
      return result.data
    },
    reconcile(createEmptyData(), start),
  )
}

function finish(data: AppData, day: DayKey): AppData {
  return (data.days[day]?.scheduled ?? []).reduce((current, id) => {
    const result = toggleGoal(current, day, id)
    if (!result.ok) throw new Error(result.error)
    return result.data
  }, data)
}

const ofDay = (data: AppData, now = EARLY, date = 27) =>
  reminders(data, TODAY, now).filter((item) => item.at.getDate() === date)

const time = (date: Date) => date.getHours() * 60 + date.getMinutes()

describe('reminders', () => {
  it('sin metas no hay avisos', () => {
    expect(reminders(createEmptyData(), TODAY, EARLY)).toEqual([])
  })

  it('con algo pendiente avisa al empezar, dos veces sueltas y por la noche', () => {
    const [start, first, second, last, ...rest] = ofDay(withGoals([preset('diet')]))

    expect(rest).toEqual([])
    expect(start).toMatchObject({ kind: 'start', count: 1 })
    expect(time(start?.at ?? new Date(0))).toBe(8 * 60)
    expect(first?.kind).toBe('nudge')
    expect(time(first?.at ?? new Date(0))).toBeGreaterThanOrEqual(11 * 60)
    expect(time(first?.at ?? new Date(0))).toBeLessThanOrEqual(13 * 60)
    expect(time(second?.at ?? new Date(0))).toBeGreaterThanOrEqual(16 * 60)
    expect(time(second?.at ?? new Date(0))).toBeLessThanOrEqual(18 * 60)
    expect(last).toMatchObject({ kind: 'pending', count: 1 })
    expect(time(last?.at ?? new Date(0))).toBe(20 * 60 + 30)
  })

  it('no programa lo que ya ha pasado', () => {
    const kinds = ofDay(withGoals([preset('diet')]), new Date(2026, 10, 27, 19)).map(
      (item) => item.kind,
    )

    expect(kinds).toEqual(['pending'])
  })

  it('con todo cumplido hoy no queda ningún aviso de hoy', () => {
    const data = finish(withGoals([preset('diet')]), TODAY)

    expect(ofDay(data, new Date(2026, 10, 27, 9))).toEqual([])
  })

  it('deja programados siete días, solo los que tocan, con números distintos', () => {
    // Solo los lunes.
    const all = reminders(withGoals([preset('diet'), preset('read', [1])]), TODAY, EARLY)

    expect(new Set(all.map((item) => item.at.getDate())).size).toBe(7)
    expect(new Set(all.map((item) => item.id)).size).toBe(all.length)
    expect(all.find((item) => item.at.getDate() === 30 && item.kind === 'start')?.count).toBe(2)
  })

  it('un tope empieza cumplido, así que no cuenta como pendiente ni se nombra', () => {
    const social = { content: preset('social').content, weekdays: [5] as const }
    const alone = ofDay(withGoals([social])).map((item) => item.kind)
    expect(alone).toEqual(['start'])

    const diet = { content: preset('diet').content, weekdays: [5] as const }
    const named = ofDay(withGoals([social, diet])).flatMap((item) =>
      item.kind === 'nudge' && item.goal ? [item.goal.content] : [],
    )
    expect(named).toEqual(named.map(() => preset('diet').content))
  })

  const streak = (days: number) => {
    let data = withGoals([preset('diet')], addDays(TODAY, -days))
    for (let back = days; back > 0; back -= 1) {
      const day = addDays(TODAY, -back)
      data = finish(reconcile(data, day), day)
    }
    return reconcile(data, TODAY)
  }

  it('avisa de la racha en peligro desde dos días perfectos', () => {
    expect(ofDay(streak(1)).map((item) => item.kind)).not.toContain('streak')

    const risk = ofDay(streak(2)).find((item) => item.kind === 'streak')
    expect(time(risk?.at ?? new Date(0))).toBe(22 * 60)
  })

  it('la de mañana solo se avisa con hoy ya completo, y nunca más allá', () => {
    const days = (data: AppData) =>
      reminders(data, TODAY, EARLY)
        .filter((item) => item.kind === 'streak')
        .map((item) => item.at.getDate())

    expect(days(streak(2))).toEqual([27])
    expect(days(finish(streak(2), TODAY))).toEqual([28])
  })
})

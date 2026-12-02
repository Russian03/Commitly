import { ACHIEVEMENT_DAYS, GOAL_REWARD_PER_DAY, PERFECT_REWARD_PER_DAY } from './achievements'
import type { AppData } from './appData'
import { recordedDays } from './appData'
import type { DayKey } from './date'
import { addDays } from './date'
import { experience } from './experience'
import type { GoalId } from './goal'
import { dayPoints, levelCost, levelProgress, levelStart } from './points'
import { goalRun, perfectRun } from './runs'

/** Un trozo de lo que se suma al nivel, en el orden en que se enseña. */
export type Segment =
  /** Los puntos de las metas de todos los días que no se habían visto. */
  | { readonly kind: 'days'; readonly days: number; readonly points: number }
  /** El logro de una meta por llegar a esos días seguidos. */
  | {
      readonly kind: 'goal'
      readonly goal: GoalId
      readonly days: number
      readonly points: number
    }
  /** El logro de días perfectos. */
  | { readonly kind: 'perfect'; readonly days: number; readonly points: number }

/** Todo lo que se ha ganado desde la última vez que se enseñó el nivel. */
export interface CatchUp {
  /** Puntos que había antes. */
  readonly before: number
  readonly segments: readonly Segment[]
}

const MILESTONES: readonly number[] = ACHIEVEMENT_DAYS

const reached = (previous: number, current: number): number | undefined =>
  MILESTONES.find((days) => previous < days && current >= days)

/**
 * Lo que se ha ganado después de `seen` y hasta `through`: primero los puntos de las metas y luego
 * cada logro. Devuelve `null` si no hay nada que enseñar.
 */
export function catchUp(data: AppData, seen: DayKey | null, through: DayKey): CatchUp | null {
  const days = recordedDays(data).filter((day) => (seen === null || day > seen) && day <= through)
  const fromDays = days.map((day) => {
    const { done, scheduled } = data.days[day] ?? { done: [], scheduled: [] }
    return dayPoints(done.length, scheduled.length)
  })
  const segments: Segment[] = []
  const withPoints = fromDays.filter((points) => points > 0)
  if (withPoints.length > 0) {
    segments.push({
      kind: 'days',
      days: withPoints.length,
      points: withPoints.reduce((sum, points) => sum + points, 0),
    })
  }

  for (const day of days) {
    const before = addDays(day, -1)
    for (const { id } of data.goals) {
      // Un logro se alcanza el día en que la racha pasa por el escalón.
      const milestone = reached(goalRun(data, before, id).current, goalRun(data, day, id).current)
      if (milestone !== undefined) {
        segments.push({
          kind: 'goal',
          goal: id,
          days: milestone,
          points: milestone * GOAL_REWARD_PER_DAY,
        })
      }
    }
    const perfect = reached(perfectRun(data, before).total, perfectRun(data, day).total)
    if (perfect !== undefined) {
      segments.push({ kind: 'perfect', days: perfect, points: perfect * PERFECT_REWARD_PER_DAY })
    }
  }

  if (segments.length === 0) return null
  return { before: seen === null ? 0 : experience(data, seen), segments }
}

export function catchUpTotal({ segments }: CatchUp): number {
  return segments.reduce((sum, { points }) => sum + points, 0)
}

/** Un tramo del recorrido de la barra: de `from` a `to` puntos durante `millis`. */
export interface Leg {
  readonly from: number
  readonly to: number
  readonly start: number
  readonly millis: number
}

const START_HOLD = 600
const DAYS_BASE = 1000
const DAYS_PER_LEVEL = 250
const DAYS_MAX = 2600
const ACHIEVEMENTS_TOTAL = 4500
const ACHIEVEMENT_MIN = 350
const ACHIEVEMENT_MAX = 1000

const levelsBetween = (from: number, to: number) =>
  levelProgress(to).level - levelProgress(from).level

/**
 * El recorrido de la barra: cada trozo a velocidad constante. Los puntos de los días llevan más
 * tiempo cuantos más niveles cruzan, y los logros se reparten un tiempo total para no aburrir.
 */
export function timeline({ before, segments }: CatchUp): Leg[] {
  const achievements = segments.filter(({ kind }) => kind !== 'days').length
  const each = Math.min(
    ACHIEVEMENT_MAX,
    Math.max(ACHIEVEMENT_MIN, ACHIEVEMENTS_TOTAL / Math.max(1, achievements)),
  )
  let points = before
  let start = START_HOLD
  return segments.map((segment) => {
    const to = points + segment.points
    const millis =
      segment.kind === 'days'
        ? Math.min(DAYS_MAX, DAYS_BASE + DAYS_PER_LEVEL * levelsBetween(points, to))
        : each
    const leg = { from: points, to, start, millis }
    points = to
    start += millis
    return leg
  })
}

/** Los puntos que enseña la barra a los `elapsed` milisegundos. */
export function pointsAt(legs: readonly Leg[], before: number, elapsed: number): number {
  let points = before
  for (const leg of legs) {
    if (elapsed >= leg.start + leg.millis) points = leg.to
    else if (elapsed > leg.start)
      return leg.from + ((leg.to - leg.from) * (elapsed - leg.start)) / leg.millis
    else break
  }
  return points
}

/** Cuánto dura todo. */
export function duration(legs: readonly Leg[]): number {
  const last = legs[legs.length - 1]
  return last ? last.start + last.millis : 0
}

/** Dónde está la barra con ese número de puntos, con la parte ya hecha del nivel. */
export function barAt(points: number): { level: number; fraction: number } {
  const { level } = levelProgress(points)
  return { level, fraction: (points - levelStart(level)) / levelCost(level) }
}

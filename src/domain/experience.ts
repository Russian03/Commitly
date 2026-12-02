import { achievementPoints, GOAL_REWARD_PER_DAY, PERFECT_REWARD_PER_DAY } from './achievements'
import type { AppData } from './appData'
import type { DayKey } from './date'
import { totalPoints } from './points'
import { goalRun, perfectRun } from './runs'

/** De dónde viene lo que cuenta para el nivel. */
export interface ExperienceParts {
  /** Los puntos de cada día cumplido. */
  readonly days: number
  /** Los logros de las rachas de cada meta. */
  readonly streaks: number
  /** Los logros por días perfectos. */
  readonly perfect: number
}

/**
 * Lo que cuenta para el nivel hasta `through`: los puntos de cada día y los de los logros, también
 * los de metas ya quitadas. Cada racha da sus logros: si se rompe, al volver a llegar se vuelven
 * a ganar, y lo ya ganado no se quita.
 */
export function experienceParts(data: AppData, through: DayKey): ExperienceParts {
  const streaks = data.goals.reduce(
    (sum, { id }) =>
      sum +
      goalRun(data, through, id).lengths.reduce(
        (inner, length) => inner + achievementPoints(length, GOAL_REWARD_PER_DAY),
        0,
      ),
    0,
  )
  return {
    days: totalPoints(data, through),
    streaks,
    perfect: achievementPoints(perfectRun(data, through).total, PERFECT_REWARD_PER_DAY),
  }
}

export function experience(data: AppData, through: DayKey): number {
  const { days, streaks, perfect } = experienceParts(data, through)
  return days + streaks + perfect
}

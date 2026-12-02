import type { Amount, AppData } from './appData'
import type { DayKey } from './date'
import type { Goal } from './goal'

export interface DayGoal {
  readonly goal: Goal
  readonly done: boolean
  /** Lo anotado ese día, si la meta lleva cantidad y se anotó algo. */
  readonly amount: Amount | null
}

/** Las metas que tocaban un día, las más nuevas primero. */
export function goalsForDay(data: AppData, day: DayKey): DayGoal[] {
  const record = data.days[day]
  if (!record) return []
  return data.goals
    .filter((goal) => record.scheduled.includes(goal.id))
    .map((goal) => ({
      goal,
      done: record.done.includes(goal.id),
      amount: record.amounts?.[goal.id] ?? null,
    }))
}

/** Lo que el widget necesita saber. Las reglas se aplican aquí; el widget solo dibuja. */
import type { AppData } from './appData'
import type { DayKey, Weekday } from './date'
import { addDays, WEEKDAYS, weekdayOf } from './date'
import type { Goal, GoalId, IllustrationId } from './goal'
import { MAX_GOALS_PER_DAY } from './goal'
import { activeGoals } from './history'
import type { ColorLevel } from './level'
import { summarizeDay } from './summary'

/** Semanas que enseña el widget, contando la actual. */
export const WIDGET_WEEKS = 7

export interface WidgetSnapshot {
  /** El día de la app cuando se calculó. */
  readonly day: DayKey
  /** El verde de cada día cumplido de las semanas que se ven. */
  readonly levels: Readonly<Partial<Record<DayKey, ColorLevel>>>
  /** Cuántas metas tocan ese día y los dibujos de las que faltan. */
  readonly total: number
  readonly pending: readonly IllustrationId[]
  /** Lo que toca cada día de la semana, de lunes a domingo: por si la app no se abre. */
  readonly week: readonly (readonly IllustrationId[])[]
}

const imageOf = ({ content }: Goal): IllustrationId =>
  content.kind === 'preset' ? content.preset : (content.image ?? 'custom')

function levelsUpTo(data: AppData, today: DayKey): WidgetSnapshot['levels'] {
  const first = addDays(today, 1 - weekdayOf(today) - 7 * (WIDGET_WEEKS - 1))
  const levels: Partial<Record<DayKey, ColorLevel>> = {}
  for (let day = first; day <= today; day = addDays(day, 1)) {
    const record = data.days[day]
    const level = record ? summarizeDay(record).level : 0
    if (level > 0) levels[day] = level
  }
  return levels
}

export function widgetSnapshot(data: AppData, today: DayKey): WidgetSnapshot {
  const record = data.days[today]
  const scheduled = record?.scheduled ?? []
  const done = new Set<GoalId>(record?.done)
  const byId = new Map(data.goals.map((goal) => [goal.id, goal]))
  const onWeekday = (weekday: Weekday) =>
    activeGoals(data)
      .filter((goal) => goal.weekdays.includes(weekday))
      .slice(0, MAX_GOALS_PER_DAY)
      .map(imageOf)

  return {
    day: today,
    levels: levelsUpTo(data, today),
    total: scheduled.length,
    pending: scheduled
      .filter((id) => !done.has(id))
      .flatMap((id) => {
        const goal = byId.get(id)
        return goal ? [imageOf(goal)] : []
      }),
    week: WEEKDAYS.map(onWeekday),
  }
}

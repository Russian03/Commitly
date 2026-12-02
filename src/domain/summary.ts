import type { DayRecord } from './appData'
import type { ColorLevel } from './level'
import { colorLevel } from './level'
import { recordPoints } from './points'
import { weightSum } from './weight'

export interface DaySummary {
  readonly total: number
  readonly done: number
  /** La suma de pesos del día: de ella sale el color máximo. */
  readonly weight: number
  readonly level: ColorLevel
  readonly points: number
  /** Todas las metas del día cumplidas. */
  readonly perfect: boolean
  /** Día libre: no tocaba ninguna meta. */
  readonly rest: boolean
}

export function summarizeDay(record: DayRecord): DaySummary {
  const total = record.scheduled.length
  const done = record.done.length
  const weight = weightSum(record.scheduled, record)
  return {
    total,
    done,
    weight,
    level: colorLevel(weightSum(record.done, record), weight),
    points: recordPoints(record),
    perfect: total > 0 && done === total,
    rest: total === 0,
  }
}

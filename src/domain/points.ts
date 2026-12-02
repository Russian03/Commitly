import type { AppData, DayRecord } from './appData'
import { dayEntries } from './appData'
import type { DayKey } from './date'
import { addDays, toDayKey } from './date'
import { weightSum } from './weight'

/** Hora a la que empieza cada día: hasta entonces siguen las metas del día anterior. */
export const DAY_START_HOUR = 8

const POINTS_PER_GOAL = 10
const PERFECT_BONUS_PER_GOAL = 5
/** Subir del nivel L al L+1 cuesta `LEVEL_STEP × L` puntos. */
const LEVEL_STEP = 100

/** `done` y `total` son sumas de pesos: una meta normal vale 1. */
export function dayPoints(done: number, total: number): number {
  const bonus = total > 0 && done === total ? total * PERFECT_BONUS_PER_GOAL : 0
  return Math.round(done * POINTS_PER_GOAL + bonus)
}

export function recordPoints(record: DayRecord): number {
  return dayPoints(weightSum(record.done, record), weightSum(record.scheduled, record))
}

/** El día de la app en este momento: de madrugada todavía es el de ayer. */
export function appDay(now: Date): DayKey {
  const day = toDayKey(now)
  return now.getHours() >= DAY_START_HOUR ? day : addDays(day, -1)
}

/** Los puntos de todos los días hasta `through`, incluido. */
export function totalPoints(data: AppData, through: DayKey): number {
  return dayEntries(data.days)
    .filter(([day]) => day <= through)
    .reduce((sum, [, record]) => sum + recordPoints(record), 0)
}

export interface LevelProgress {
  readonly level: number
  /** Puntos conseguidos dentro del nivel actual. */
  readonly current: number
  /** Puntos que pide el nivel actual para pasar al siguiente. */
  readonly required: number
}

/** Lo que cuesta pasar del nivel `level` al siguiente. */
export const levelCost = (level: number): number => level * LEVEL_STEP

/** Los puntos que hacen falta en total para llegar al nivel `level`. */
export const levelStart = (level: number): number => (LEVEL_STEP * level * (level - 1)) / 2

export function levelProgress(points: number): LevelProgress {
  let level = 1
  let current = points
  while (current >= levelCost(level)) {
    current -= levelCost(level)
    level += 1
  }
  return { level, current, required: levelCost(level) }
}

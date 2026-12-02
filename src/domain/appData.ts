import type { DayKey } from './date'
import type { Goal, GoalId } from './goal'

/** Foto de un día: qué metas tocaban y cuáles se cumplieron. */
export interface DayRecord {
  readonly scheduled: readonly GoalId[]
  readonly done: readonly GoalId[]
  /**
   * Lo anotado hoy en las metas con cantidad, en la unidad base. El objetivo se copia del que
   * tenía la meta ese día, para que el historial no cambie si luego se edita.
   */
  readonly amounts?: Readonly<Partial<Record<GoalId, Amount>>> | undefined
  /** Cuánto cuenta cada meta ese día, solo las que no valen 1 (ver `weight.ts`). */
  readonly weights?: Readonly<Partial<Record<GoalId, 0.5 | 1 | 2>>> | undefined
}

export interface Amount {
  readonly value: number
  readonly target: number
}

export type DayRecords = Readonly<Partial<Record<DayKey, DayRecord>>>

/** Todo lo que la app guarda. Los puntos, la racha y los colores se calculan a partir de esto. */
export interface AppData {
  /** Las más nuevas primero, incluidas las archivadas. */
  readonly goals: readonly Goal[]
  readonly days: DayRecords
  readonly nextGoalNumber: number
  /** Último día cuyos puntos ya se han enseñado subiendo al nivel; `null` si ninguno. */
  readonly levelSeen: DayKey | null
}

export function createEmptyData(): AppData {
  return { goals: [], days: {}, nextGoalNumber: 1, levelSeen: null }
}

export function recordedDays(data: AppData): DayKey[] {
  return (Object.keys(data.days) as DayKey[]).sort()
}

/** Cada día registrado con su foto, sin orden garantizado. */
export function dayEntries(days: DayRecords): [DayKey, DayRecord][] {
  return Object.entries(days) as [DayKey, DayRecord][]
}

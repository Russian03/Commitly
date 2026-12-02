/**
 * Cuánto cuenta cada meta para el color del día y los puntos. Solo las de ejemplo con cantidad
 * tienen con qué compararse; las de marcar, las propias y los topes valen siempre 1.
 * La interfaz no lo explica a propósito.
 */
import type { DayRecord } from './appData'
import type { Goal, GoalId, PresetId } from './goal'
import { isAmount } from './goal'

export type Weight = 0.5 | 1 | 2

/** En la unidad base (km, ml, minutos…). Desde `min` vale 1; desde `great`, 2. */
const REFERENCES: Readonly<
  Partial<Record<PresetId, { readonly min: number; readonly great?: number }>>
> = {
  read: { min: 10, great: 20 },
  study: { min: 30, great: 90 },
  exercise: { min: 20, great: 60 },
  meditate: { min: 5, great: 20 },
  run: { min: 2, great: 8 },
  bike: { min: 5, great: 20 },
  // Beber o comer de más no se premia.
  water: { min: 1500 },
  fruit: { min: 2 },
}

export function weightOf({ content, tracking }: Pick<Goal, 'content' | 'tracking'>): Weight {
  if (content.kind !== 'preset' || !isAmount(tracking) || tracking.limit) return 1
  const reference = REFERENCES[content.preset]
  if (!reference) return 1
  if (tracking.target < reference.min) return 0.5
  return reference.great !== undefined && tracking.target >= reference.great ? 2 : 1
}

/** La suma de los pesos de esas metas en un día. */
export function weightSum(ids: readonly GoalId[], { weights }: Pick<DayRecord, 'weights'>): number {
  return ids.reduce((sum, id) => sum + (weights?.[id] ?? 1), 0)
}

/** El registro con el peso de una meta puesto al día; solo se guardan los que no son 1. */
export function withWeight(record: DayRecord, id: GoalId, weight: Weight): DayRecord {
  const { weights: previous, ...rest } = record
  const others = Object.entries(previous ?? {}).filter(([other]) => other !== id)
  const weights = Object.fromEntries(weight === 1 ? others : [...others, [id, weight]])
  return Object.keys(weights).length > 0 ? { ...rest, weights } : rest
}

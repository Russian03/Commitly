/** Forma exacta de lo que se guarda. Nada entra en la app sin pasar por aquí. */
import type { DayKey } from '../domain/date'
import { parseDayKey, WEEKDAYS } from '../domain/date'
import type { GoalId } from '../domain/goal'
import {
  ILLUSTRATION_IDS,
  MAX_AMOUNT,
  MAX_GOALS_PER_DAY,
  normalizeTitle,
  PRESET_IDS,
  titleError,
} from '../domain/goal'
import { UNIT_IDS } from '../domain/units'
import { z } from './zod'

export const SCHEMA_VERSION = 4

const dayKey = z.custom<DayKey>((value) => typeof value === 'string' && parseDayKey(value) !== null)

const goalId = z.custom<GoalId>(
  (value) => typeof value === 'string' && /^g[1-9]\d{0,8}$/.test(value),
)

const hasNoRepeats = (values: readonly unknown[]) => new Set(values).size === values.length

const goalIds = z.array(goalId).max(MAX_GOALS_PER_DAY).refine(hasNoRepeats)

const content = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('preset'), preset: z.enum(PRESET_IDS) }),
  z.strictObject({
    kind: z.literal('custom'),
    title: z
      .string()
      .refine((title) => normalizeTitle(title) === title && titleError(title) === null),
    image: z.enum(ILLUSTRATION_IDS).optional(),
  }),
])

const weekdays = z
  .array(z.literal(WEEKDAYS))
  .min(1)
  .refine((days) => days.every((day, index) => (days[index - 1] ?? 0) < day))

const amountValue = z.number().min(0).max(MAX_AMOUNT)

const tracking = z.discriminatedUnion('mode', [
  z.strictObject({ mode: z.literal('check') }),
  z.strictObject({
    mode: z.enum(['count', 'dial']),
    unit: z.enum(UNIT_IDS),
    target: amountValue.refine((value) => value > 0),
    step: amountValue.refine((value) => value > 0),
    limit: z.literal(true).optional(),
  }),
])

const goal = z.strictObject({
  id: goalId,
  content,
  tracking,
  weekdays,
  removedOn: dayKey.nullable(),
})

const amounts = z.record(
  goalId,
  z.strictObject({ value: amountValue, target: amountValue.refine((value) => value > 0) }),
)

const weights = z.record(goalId, z.literal([0.5, 1, 2]))

const dayRecord = z
  .strictObject({
    scheduled: goalIds,
    done: goalIds,
    amounts: amounts.optional(),
    weights: weights.optional(),
  })
  .refine(
    ({ scheduled, done, amounts: logged, weights: weighed }) =>
      done.every((id) => scheduled.includes(id)) &&
      Object.keys({ ...logged, ...weighed }).every((id) => scheduled.includes(id as GoalId)),
  )

/** Lo mínimo para saber con qué versión se guardó un documento. */
export const headerSchema = z.looseObject({ schemaVersion: z.int().min(1) })

export const documentSchema = z
  .strictObject({
    schemaVersion: z.literal(SCHEMA_VERSION),
    goals: z.array(goal),
    days: z.record(dayKey, dayRecord),
    nextGoalNumber: z.int().min(1),
    levelSeen: dayKey.nullable(),
  })
  .refine(({ goals, days, nextGoalNumber }) => {
    const known = new Set(goals.map(({ id }) => id))
    return (
      known.size === goals.length &&
      goals.every(({ id }) => Number(id.slice(1)) < nextGoalNumber) &&
      Object.values(days).every(({ scheduled }) => scheduled.every((id) => known.has(id)))
    )
  })

/** Cambios que hace la persona. Cada uno devuelve datos nuevos o el motivo del rechazo. */
import type { AppData, DayRecord, DayRecords } from './appData'
import { dayEntries } from './appData'
import type { DayKey, Weekday } from './date'
import { weekdayOf } from './date'
import type { Goal, GoalContent, GoalDraft, GoalError, GoalId, Tracking } from './goal'
import {
  defaultTracking,
  isAmount,
  isLimit,
  MAX_AMOUNT,
  MAX_LIMIT_AMOUNT,
  MAX_GOALS_PER_DAY,
  normalizeTitle,
  PRESET_MAX_TARGET,
  normalizeWeekdays,
  titleError,
} from './goal'
import { activeGoals, reconcile } from './history'
import { modeFor, roundAmount, stepFor, UNIT_IDS } from './units'
import type { Weight } from './weight'
import { weightOf, withWeight } from './weight'

export type ActionResult =
  { readonly ok: true; readonly data: AppData } | { readonly ok: false; readonly error: GoalError }

const accept = (data: AppData): ActionResult => ({ ok: true, data })
const reject = (error: GoalError): ActionResult => ({ ok: false, error })

function cleanContent(content: GoalContent): GoalContent {
  if (content.kind === 'preset') return content
  const { image } = content
  const clean = { kind: 'custom', title: normalizeTitle(content.title) } as const
  return image && image !== 'custom' ? { ...clean, image } : clean
}

function cleanTracking(tracking: Tracking): Tracking {
  if (!isAmount(tracking)) return tracking
  const target = roundAmount(tracking.target)
  const { unit } = tracking
  // Ni el modo ni el salto los elige nadie: salen de la unidad y del objetivo.
  return { ...tracking, mode: modeFor(unit), target, step: stepFor(unit, target) }
}

type CleanDraft = GoalDraft & { readonly tracking: Tracking }

function cleanDraft(draft: GoalDraft): CleanDraft {
  const content = cleanContent(draft.content)
  return {
    content,
    tracking: cleanTracking(draft.tracking ?? defaultTracking(content)),
    weekdays: normalizeWeekdays(draft.weekdays),
  }
}

function trackingError(tracking: Tracking, content: GoalContent): GoalError | null {
  if (!isAmount(tracking)) return null
  const { unit, target, step } = tracking
  const max = content.kind === 'preset' ? PRESET_MAX_TARGET[content.preset] : undefined
  if (max !== undefined && target > max) return 'bad-tracking'
  const valid =
    UNIT_IDS.includes(unit) &&
    Number.isFinite(target) &&
    Number.isFinite(step) &&
    target > 0 &&
    target <= MAX_AMOUNT &&
    step > 0
  return valid ? null : 'bad-tracking'
}

function isSameContent(a: GoalContent, b: GoalContent): boolean {
  if (a.kind === 'preset') return b.kind === 'preset' && a.preset === b.preset
  return b.kind === 'custom' && a.title.toLocaleLowerCase() === b.title.toLocaleLowerCase()
}

/** `others` son las demás metas activas: al editar, la propia meta no cuenta. */
function draftError(draft: CleanDraft, others: readonly Goal[]): GoalError | null {
  if (draft.content.kind === 'custom') {
    const error = titleError(draft.content.title)
    if (error) return error
  }
  if (draft.weekdays.length === 0) return 'no-weekdays'
  const tracking = trackingError(draft.tracking, draft.content)
  if (tracking) return tracking
  if (others.some((goal) => isSameContent(goal.content, draft.content))) return 'duplicate'

  const isFull = (weekday: Weekday) =>
    others.filter((goal) => goal.weekdays.includes(weekday)).length >= MAX_GOALS_PER_DAY
  return draft.weekdays.some(isFull) ? 'day-full' : null
}

function withoutAmount(
  amounts: DayRecord['amounts'],
  id: GoalId,
): NonNullable<DayRecord['amounts']> {
  return Object.fromEntries(Object.entries(amounts ?? {}).filter(([other]) => other !== id))
}

function placeInRecord(
  record: DayRecord,
  id: GoalId,
  wanted: boolean,
  weight: Weight,
  startsDone = false,
): DayRecord {
  const present = record.scheduled.includes(id)
  if (wanted && !present && record.scheduled.length < MAX_GOALS_PER_DAY) {
    const placed = { ...record, scheduled: [...record.scheduled, id] }
    // Un tope empieza cumplido: solo deja de estarlo al pasarse.
    return withWeight(startsDone ? { ...placed, done: [...placed.done, id] } : placed, id, weight)
  }
  if (wanted && present) return withWeight(record, id, weight)
  if (!wanted && present) {
    const amounts = withoutAmount(record.amounts, id)
    const { weights } = withWeight(record, id, 1)
    return {
      ...(weights ? { weights } : {}),
      scheduled: record.scheduled.filter((other) => other !== id),
      done: record.done.filter((other) => other !== id),
      ...(Object.keys(amounts).length > 0 ? { amounts } : {}),
    }
  }
  return record
}

/**
 * Pone o quita una meta de hoy en adelante, sin tocar las demás ni los días pasados. Solo hay
 * días posteriores a hoy si el reloj del móvil ha retrocedido.
 */
function placeFromToday(
  days: DayRecords,
  today: DayKey,
  id: GoalId,
  weekdays: readonly Weekday[],
  weight: Weight = 1,
  startsDone = false,
): DayRecords {
  const changes = dayEntries(days)
    .filter(([day]) => day >= today)
    .map(([day, record]) => [
      day,
      placeInRecord(record, id, weekdays.includes(weekdayOf(day)), weight, startsDone),
    ])
  return { ...days, ...(Object.fromEntries(changes) as DayRecords) }
}

export function addGoal(data: AppData, today: DayKey, draft: GoalDraft): ActionResult {
  const clean = cleanDraft(draft)
  const error = draftError(clean, activeGoals(data))
  if (error) return reject(error)

  const current = reconcile(data, today)
  const goal: Goal = { id: `g${current.nextGoalNumber}`, ...clean, removedOn: null }
  return accept({
    ...current,
    goals: [goal, ...current.goals],
    days: placeFromToday(
      current.days,
      today,
      goal.id,
      goal.weekdays,
      weightOf(goal),
      isLimit(goal.tracking),
    ),
    nextGoalNumber: current.nextGoalNumber + 1,
  })
}

export function updateGoal(
  data: AppData,
  today: DayKey,
  id: GoalId,
  draft: GoalDraft,
): ActionResult {
  const active = activeGoals(data)
  const existing = active.find((goal) => goal.id === id)
  if (!existing) return reject('not-found')

  const clean = cleanDraft(draft)
  const error = draftError(
    clean,
    active.filter((goal) => goal.id !== id),
  )
  if (error) return reject(error)
  // Pasar de marcar a contar (o al revés) dejaría sin sentido lo ya anotado.
  if (isAmount(clean.tracking) !== isAmount(existing.tracking)) return reject('bad-tracking')

  const current = reconcile(data, today)
  const days = placeFromToday(
    current.days,
    today,
    id,
    clean.weekdays,
    weightOf(clean),
    isLimit(clean.tracking),
  )
  return accept({
    ...current,
    goals: current.goals.map((goal) => (goal.id === id ? { ...goal, ...clean } : goal)),
    days: retargetToday(days, today, id, clean.tracking),
  })
}

/** Si cambia el objetivo, hoy se mide con el nuevo; los días pasados se quedan como estaban. */
function retargetToday(
  days: DayRecords,
  today: DayKey,
  id: GoalId,
  tracking: Tracking,
): DayRecords {
  const record = days[today]
  const amount = record?.amounts?.[id]
  if (!record || !amount || !isAmount(tracking)) return days
  return {
    ...days,
    [today]: withAmount(
      record,
      id,
      // Un tope no recorta lo ya gastado: pasarse sigue contando.
      tracking.limit === true ? amount.value : Math.min(amount.value, tracking.target),
      tracking.target,
      tracking.limit === true,
    ),
  }
}

/** Anota la cantidad de una meta en un día y deja `done` según llegue o no al objetivo. */
function withAmount(
  record: DayRecord,
  id: GoalId,
  value: number,
  target: number,
  limit = false,
): DayRecord {
  const others = withoutAmount(record.amounts, id)
  // En un tope, anotar cero también cuenta: es haberse mantenido por debajo.
  const amounts = value > 0 || limit ? { ...others, [id]: { value, target } } : others
  const reached = limit ? value <= target : value >= target
  const done = record.done.filter((other) => other !== id)
  return {
    ...(record.weights ? { weights: record.weights } : {}),
    scheduled: record.scheduled,
    done: reached ? [...done, id] : done,
    ...(Object.keys(amounts).length > 0 ? { amounts } : {}),
  }
}

/** Quita la meta desde hoy, aunque hoy ya estuviera marcada. El pasado no cambia. */
export function removeGoal(data: AppData, today: DayKey, id: GoalId): ActionResult {
  if (!activeGoals(data).some((goal) => goal.id === id)) return reject('not-found')

  const current = reconcile(data, today)
  return accept({
    ...current,
    goals: current.goals.map((goal) => (goal.id === id ? { ...goal, removedOn: today } : goal)),
    days: placeFromToday(current.days, today, id, []),
  })
}

/** Marca o desmarca una meta de hoy. Los días pasados no se pueden editar. */
export function toggleGoal(data: AppData, today: DayKey, id: GoalId): ActionResult {
  if (!data.goals.some((goal) => goal.id === id)) return reject('not-found')

  const current = reconcile(data, today)
  const record = current.days[today]
  if (!record?.scheduled.includes(id)) return reject('not-scheduled')
  if (isAmount(current.goals.find((goal) => goal.id === id)?.tracking ?? { mode: 'check' })) {
    return reject('wrong-mode')
  }

  const done = record.done.includes(id)
    ? record.done.filter((other) => other !== id)
    : [...record.done, id]
  return accept({ ...current, days: { ...current.days, [today]: { ...record, done } } })
}

export type AmountChange =
  /** Suma (o resta, si es negativo) a lo de hoy. */
  | { readonly kind: 'add'; readonly value: number }
  /** Pone el total de hoy. */
  | { readonly kind: 'set'; readonly value: number }

/**
 * Anota cantidad en una meta de hoy, en la unidad base. La meta se cumple al llegar al objetivo y
 * deja de estarlo si luego se baja. En un tope es al revés: está cumplida hasta pasarse. Los días pasados no se pueden editar.
 */
export function logAmount(
  data: AppData,
  today: DayKey,
  id: GoalId,
  change: AmountChange,
): ActionResult {
  const goal = data.goals.find((other) => other.id === id)
  if (!goal) return reject('not-found')
  if (!isAmount(goal.tracking) || !Number.isFinite(change.value)) return reject('wrong-mode')

  const current = reconcile(data, today)
  const record = current.days[today]
  if (!record?.scheduled.includes(id)) return reject('not-scheduled')

  const previous = record.amounts?.[id]
  const base = change.kind === 'add' ? (previous?.value ?? 0) + change.value : change.value
  const target = previous?.target ?? goal.tracking.target
  // No se anota más de lo que se había propuesto; en un tope sí se puede pasar, hasta un día entero.
  const ceiling = goal.tracking.limit === true ? MAX_LIMIT_AMOUNT : target
  const value = Math.min(ceiling, Math.max(0, roundAmount(base)))
  return accept({
    ...current,
    days: {
      ...current.days,
      [today]: withAmount(record, id, value, target, goal.tracking.limit === true),
    },
  })
}

/** Anota que los puntos hasta `through` ya se han enseñado. Nunca retrocede. */
export function markLevelSeen(data: AppData, through: DayKey): AppData {
  if (data.levelSeen !== null && data.levelSeen >= through) return data
  return { ...data, levelSeen: through }
}

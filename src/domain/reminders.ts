/** Qué avisos tocan y cuándo, a partir de las metas y del historial. */
import type { AppData } from './appData'
import type { DayKey } from './date'
import { addDays, daysBetween, toLocalDate, weekdayOf } from './date'
import type { Goal, GoalId } from './goal'
import { isAmount, MAX_GOALS_PER_DAY } from './goal'
import { activeGoals } from './history'
import { goalRun, perfectRun } from './runs'

/** Los días que se dejan programados, por si la app no se abre. */
export const REMINDER_DAYS = 7

/** Desde cuántos días seguidos merece la pena avisar de que una racha se puede perder. */
const PERFECT_STREAK = 2
const GOAL_STREAK = 3

export type ReminderKind = 'start' | 'nudge' | 'pending' | 'streak'

export interface Reminder {
  /** Estable: el mismo hueco del mismo día conserva el número. */
  readonly id: number
  readonly kind: ReminderKind
  readonly at: Date
  /** Las metas que tocan al empezar el día y, el resto del día, las que faltan. */
  readonly count: number
  /** La meta que nombra un recordatorio suelto. */
  readonly goal?: Goal | undefined
  /** Para alternar las frases de los recordatorios sueltos. */
  readonly variant: 0 | 1
}

interface Day {
  readonly day: DayKey
  readonly offset: number
  readonly total: number
  readonly pending: readonly Goal[]
}

function dayAt(data: AppData, today: DayKey, offset: number): Day {
  const day = addDays(today, offset)
  const record = offset === 0 ? data.days[day] : undefined
  const done = new Set<GoalId>(record?.done)
  const scheduled = record
    ? data.goals.filter((goal) => record.scheduled.includes(goal.id))
    : activeGoals(data)
        .filter((goal) => goal.weekdays.includes(weekdayOf(day)))
        .slice(0, MAX_GOALS_PER_DAY)
  return {
    day,
    offset,
    total: scheduled.length,
    pending: scheduled.filter((goal) => !done.has(goal.id)),
  }
}

/**
 * Si dejar el día a medias cortaría una racha. De mañana solo se sabe cuando hoy ya está
 * completo; más allá, sin abrir la app, la racha ya se habría perdido.
 */
function streakAtRisk(data: AppData, today: DayKey, days: Day, todayComplete: boolean): boolean {
  if (days.offset > 1 || (days.offset === 1 && !todayComplete)) return false
  return (
    perfectRun(data, today).current >= PERFECT_STREAK ||
    days.pending.some((goal) => goalRun(data, today, goal.id).current >= GOAL_STREAK)
  )
}

/** Un minuto dentro de dos horas que cambia de un día a otro, pero no al volver a programar. */
const scatter = (day: DayKey, step: number) => Math.abs(daysBetween('2026-01-01', day) * step) % 121

function at(day: DayKey, hour: number, minute = 0): Date {
  const date = toLocalDate(day)
  date.setHours(hour, minute, 0, 0)
  return date
}

/** Los avisos que aún no han pasado, desde `today` y en orden. */
export function reminders(data: AppData, today: DayKey, now: Date): Reminder[] {
  const todayComplete = dayAt(data, today, 0).pending.length === 0

  return Array.from({ length: REMINDER_DAYS }, (_, offset) => dayAt(data, today, offset)).flatMap(
    (days) => {
      const { day, offset, total, pending } = days
      const base = offset * 10
      const found: Reminder[] = []
      const add = (
        slot: number,
        reminder: Omit<Reminder, 'id' | 'variant'>,
        variant: 0 | 1 = 0,
      ) => {
        if (reminder.at > now) found.push({ ...reminder, variant, id: base + slot })
      }

      if (total > 0) add(1, { kind: 'start', at: at(day, 8), count: total })
      if (pending.length === 0) return found

      // Un tope, como el tiempo en redes, no es algo que haya que ponerse a hacer.
      const nameable = pending.filter((goal) => !(isAmount(goal.tracking) && goal.tracking.limit))
      const nudges = [
        { slot: 2, hour: 11, step: 37, variant: 0 },
        { slot: 3, hour: 16, step: 53, variant: 1 },
      ] as const
      for (const { slot, hour, step, variant } of nudges) {
        const goal = nameable[(daysBetween('2026-01-01', day) + variant) % nameable.length]
        if (!goal) continue
        const time = at(day, hour, scatter(day, step))
        add(slot, { kind: 'nudge', at: time, count: pending.length, goal }, variant)
      }
      add(4, { kind: 'pending', at: at(day, 20, 30), count: pending.length })
      if (streakAtRisk(data, today, days, todayComplete)) {
        add(5, { kind: 'streak', at: at(day, 22), count: pending.length })
      }
      return found
    },
  )
}

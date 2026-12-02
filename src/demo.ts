/**
 * Datos de prueba para ver la ventana de puntos de la primera vez del día.
 * Solo entran al compilar con `VITE_DEMO=1`; nada se guarda, así que cada arranque lo repite.
 */
import type { AppData } from './domain/appData'
import type { Repository } from './data/repository'
import type { DayKey } from './domain/date'
import { addDays, WEEKDAYS } from './domain/date'
import type { Goal, GoalId, PresetId } from './domain/goal'

const PRESETS: readonly PresetId[] = [
  'read',
  'run',
  'water',
  'meditate',
  'journal',
  'skincare',
  'fruit',
  'sleep',
]

/** Días seguidos con todas las metas cumplidas, que acaban anteayer. */
export const DEMO_DAYS = 10

/**
 * Un caso real: hace dos días se cumplieron diez días seguidos con todas las metas, ayer no se
 * entró ni se hizo nada, y hoy es la primera vez que se abre la app desde entonces.
 */
export function demoData(today: DayKey): AppData {
  const goals: Goal[] = PRESETS.map((preset, index) => ({
    id: `g${String(index + 1)}` as GoalId,
    content: { kind: 'preset' as const, preset },
    weekdays: WEEKDAYS,
    removedOn: null,
  })).reverse()
  const ids = goals.map(({ id }) => id).reverse()
  const perfect = Object.fromEntries(
    Array.from({ length: DEMO_DAYS }, (_, index) => [
      addDays(today, index - DEMO_DAYS - 1),
      { scheduled: ids, done: ids },
    ]),
  )
  return {
    goals,
    days: {
      ...perfect,
      [addDays(today, -1)]: { scheduled: ids, done: [] },
      [today]: { scheduled: ids, done: [] },
    },
    nextGoalNumber: PRESETS.length + 1,
    // La última vez que se vio el nivel fue antes del décimo día.
    levelSeen: addDays(today, -3),
  }
}

/** Un repositorio que parte siempre de los datos de prueba y no guarda nada. */
export function demoRepository(today: () => DayKey): Repository {
  const fresh = () => demoData(today())
  return {
    load: () => Promise.resolve({ status: 'ready', data: fresh() }),
    save: () => Promise.resolve(),
    startOver: () => Promise.resolve(fresh()),
    erase: () => Promise.resolve(fresh()),
  }
}

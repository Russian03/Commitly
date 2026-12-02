/** El estado de la app: los datos, el día de hoy y cómo va el guardado. */
import { createStore } from 'zustand/vanilla'
import type { LoadResult, Repository } from '../data/repository'
import type { ActionResult, AmountChange } from '../domain/actions'
import {
  addGoal,
  logAmount,
  markLevelSeen,
  removeGoal,
  toggleGoal,
  updateGoal,
} from '../domain/actions'
import type { AppData } from '../domain/appData'
import { createEmptyData } from '../domain/appData'
import type { CatchUp } from '../domain/catchUp'
import { catchUp } from '../domain/catchUp'
import type { DayKey } from '../domain/date'
import { addDays } from '../domain/date'
import type { GoalDraft, GoalError, GoalId } from '../domain/goal'
import { reconcile } from '../domain/history'
import { appDay } from '../domain/points'

export type Status = 'loading' | 'ready' | 'corrupt' | 'unsupported' | 'load-error'

export interface AppState {
  readonly status: Status
  readonly data: AppData
  readonly today: DayKey
  /** El último guardado falló: lo que se ve en pantalla aún no está en el dispositivo. */
  readonly saveFailed: boolean
  readonly load: () => Promise<void>
  /** Pasa de día si hace falta. Se llama al volver a la app y a las 8:00. */
  readonly refreshDay: () => void
  readonly toggle: (id: GoalId) => void
  /** Anota cantidad (en la unidad base) en una meta de hoy. */
  readonly logAmount: (id: GoalId, change: AmountChange) => GoalError | null
  /** Devuelven el motivo del rechazo, o `null` si el cambio se ha hecho. */
  readonly addGoal: (draft: GoalDraft) => GoalError | null
  readonly updateGoal: (id: GoalId, draft: GoalDraft) => GoalError | null
  readonly removeGoal: (id: GoalId) => GoalError | null
  readonly startOver: () => Promise<void>
  /** Borra metas e historial. Devuelve si se ha podido. */
  readonly eraseData: () => Promise<boolean>
  /** Lo que se ha ganado desde la última vez que se enseñó el nivel, si hay algo. */
  readonly summary: CatchUp | null
  /** Cierra la ventana de puntos y anota que ya se han enseñado. */
  readonly dismissSummary: () => void
  readonly retrySave: () => void
}

export type AppStore = ReturnType<typeof createAppStore>

export function createAppStore(repository: Repository, now: () => Date = () => new Date()) {
  return createStore<AppState>()((set, get) => {
    /** Lo que depende de la hora, leído en un mismo instante. */
    const clock = () => {
      const instant = now()
      return { today: appDay(instant) }
    }

    const persist = (data: AppData) => {
      repository.save(data).then(
        () => {
          set({ saveFailed: false })
        },
        () => {
          set({ saveFailed: true })
        },
      )
    }

    const commit = (data: AppData) => {
      set({ data })
      persist(data)
    }

    /** Lo que hay que enseñar de los días sin ver. Sin nada que enseñar, se da por visto. */
    const withSummary = (data: AppData, today: DayKey) => {
      const through = addDays(today, -1)
      if (data.levelSeen !== null && data.levelSeen >= through) return { data, summary: null }
      const found = catchUp(data, data.levelSeen, through)
      return found
        ? { data, summary: found }
        : { data: markLevelSeen(data, through), summary: null }
    }

    const open = (loaded: AppData) => {
      const time = clock()
      const { data, summary } = withSummary(reconcile(loaded, time.today), time.today)
      set({ ...time, status: 'ready', data, summary, saveFailed: false })
      if (data !== loaded) persist(data)
    }

    const refreshDay = () => {
      if (get().status !== 'ready') return
      const time = clock()
      const previous = get().data
      const reconciled = reconcile(previous, time.today)
      // Si ya hay una ventana de puntos abierta, se deja como está.
      const { data, summary } = get().summary
        ? { data: reconciled, summary: get().summary }
        : withSummary(reconciled, time.today)
      // Día y datos cambian a la vez: nunca se ve un día sin su registro.
      set({ ...time, data, summary })
      if (data !== previous) persist(data)
    }

    const apply = (action: (data: AppData, today: DayKey) => ActionResult): GoalError | null => {
      if (get().status !== 'ready') return null
      refreshDay()
      const result = action(get().data, get().today)
      if (!result.ok) return result.error
      commit(result.data)
      return null
    }

    return {
      status: 'loading',
      data: createEmptyData(),
      ...clock(),
      summary: null,
      saveFailed: false,

      async load() {
        set({ status: 'loading' })
        let result: LoadResult
        try {
          result = await repository.load()
        } catch {
          set({ status: 'load-error' })
          return
        }
        if (result.status === 'ready') open(result.data)
        else set({ status: result.status })
      },

      refreshDay,

      toggle(id) {
        if (get().status !== 'ready') return
        const shown = get().today
        refreshDay()
        // Pasada la medianoche, la pantalla cambia antes de dar nada por hecho.
        if (get().today !== shown) return
        apply((data, today) => toggleGoal(data, today, id))
      },

      logAmount: (id, change) => apply((data, today) => logAmount(data, today, id, change)),
      addGoal: (draft) => apply((data, today) => addGoal(data, today, draft)),
      updateGoal: (id, draft) => apply((data, today) => updateGoal(data, today, id, draft)),
      removeGoal: (id) => apply((data, today) => removeGoal(data, today, id)),

      async startOver() {
        let data: AppData
        try {
          data = await repository.startOver()
        } catch {
          set({ saveFailed: true })
          return
        }
        open(data)
      },

      async eraseData() {
        if (get().status !== 'ready') return false
        let data: AppData
        try {
          data = await repository.erase()
        } catch {
          return false
        }
        open(data)
        return true
      },

      dismissSummary() {
        if (get().status !== 'ready') return
        const data = markLevelSeen(get().data, addDays(get().today, -1))
        set({ summary: null })
        if (data !== get().data) commit(data)
      },

      retrySave() {
        persist(get().data)
      },
    }
  })
}

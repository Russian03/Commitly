/** Las preferencias en pantalla y cómo va su guardado. */
import { createStore } from 'zustand/vanilla'
import type { Settings, SettingsRepository } from '../data/settings'
import { DEFAULT_SETTINGS } from '../data/settings'

export interface SettingsState {
  readonly settings: Settings
  /** El último cambio no se ha guardado: se perderá al cerrar la app. */
  readonly saveFailed: boolean
  readonly load: () => Promise<void>
  readonly update: (change: Partial<Settings>) => void
}

export type SettingsStore = ReturnType<typeof createSettingsStore>

export function createSettingsStore(repository: SettingsRepository) {
  return createStore<SettingsState>()((set, get) => ({
    settings: DEFAULT_SETTINGS,
    saveFailed: false,

    async load() {
      try {
        set({ settings: await repository.load() })
      } catch {
        // Sin poder leerlos, la app abre con los de siempre: no impiden usarla.
      }
    },

    update(change) {
      const settings = { ...get().settings, ...change }
      set({ settings })
      repository.save(settings).then(
        () => {
          set({ saveFailed: false })
        },
        () => {
          set({ saveFailed: true })
        },
      )
    },
  }))
}

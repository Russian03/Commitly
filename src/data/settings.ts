/** Las preferencias de la app. Van aparte de los datos y sobreviven a borrarlos. */
import type { LanguageChoice } from '../i18n/language'
import { LANGUAGE_CHOICES } from '../i18n/language'
import { serialQueue } from './serialQueue'
import type { KeyValueStorage } from './storage'
import { z } from './zod'

export const SETTINGS_KEY = 'commitly.settings'

export interface Settings {
  readonly language: LanguageChoice
  /** Además de lo que pida el móvil. */
  readonly reduceMotion: boolean
}

export const DEFAULT_SETTINGS: Settings = { language: 'system', reduceMotion: false }

// Cada ajuste que no se entienda vuelve a su valor de siempre sin arrastrar a los demás.
const schema = z.object({
  language: z.enum(LANGUAGE_CHOICES).catch(DEFAULT_SETTINGS.language),
  reduceMotion: z.boolean().catch(DEFAULT_SETTINGS.reduceMotion),
})

function decode(raw: string): Settings {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return DEFAULT_SETTINGS
  }
  const result = schema.safeParse(parsed)
  return result.success ? result.data : DEFAULT_SETTINGS
}

export interface SettingsRepository {
  load(): Promise<Settings>
  save(settings: Settings): Promise<void>
}

export function createSettingsRepository(storage: KeyValueStorage): SettingsRepository {
  const queue = serialQueue()

  return {
    async load() {
      const raw = await storage.get(SETTINGS_KEY)
      return raw === null ? DEFAULT_SETTINGS : decode(raw)
    },
    save: (settings) => queue.run(() => storage.set(SETTINGS_KEY, JSON.stringify(settings))),
  }
}

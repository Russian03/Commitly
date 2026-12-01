export const LANGUAGES = ['es', 'en'] as const

export type Language = (typeof LANGUAGES)[number]

/** El de la app mientras no se elija otro. */
export const DEFAULT_LANGUAGE: Language = 'es'

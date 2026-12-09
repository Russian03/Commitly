import type { DayKey, Weekday } from './date'
import type { UnitId } from './units'
import { modeFor, stepFor } from './units'

/** Metas de ejemplo, en el orden del catálogo. Sus nombres se traducen en la interfaz. */
export const PRESET_IDS = [
  'read',
  'study',
  'exercise',
  'run',
  'bike',
  'water',
  'fruit',
  'diet',
  'meditate',
  'journal',
  'sleep',
  'wakeUp',
  'noSmoking',
  'skincare',
  'chores',
  'inbox',
  'social',
] as const

export type PresetId = (typeof PRESET_IDS)[number]

/**
 * Los dibujos que se pueden poner a una meta propia, en el orden en que se ofrecen: el de siempre,
 * los que solo son para ellas y los de las metas de ejemplo.
 */
export const ILLUSTRATION_IDS = [
  'custom',
  'music',
  'pet',
  'plants',
  'art',
  'cooking',
  'savings',
  ...PRESET_IDS,
] as const

export type IllustrationId = (typeof ILLUSTRATION_IDS)[number]

/** Tope de metas en un mismo día, para que los puntos no se puedan inflar. */
export const MAX_GOALS_PER_DAY = 12

export const MAX_TITLE_LENGTH = 40

export type GoalId = `g${number}`

export type GoalContent =
  | { readonly kind: 'preset'; readonly preset: PresetId }
  | {
      readonly kind: 'custom'
      readonly title: string
      /** Sin anotar, la meta lleva el dibujo `custom`. */
      readonly image?: IllustrationId | undefined
    }

/** Cómo se registra una meta: se marca o se va contando una cantidad hasta el objetivo. */
export type Tracking =
  | { readonly mode: 'check' }
  | {
      /** `count`: se anota el total con − / +; `dial`: se gira un dial y se suma al total. */
      readonly mode: 'count' | 'dial'
      readonly unit: UnitId
      /** Cantidad que cumple la meta, en la unidad base (km para las distancias). */
      readonly target: number
      /** Salto de cada toque o del dial, en la unidad que se enseña. Se calcula con el objetivo. */
      readonly step: number
      /**
       * Un tope en vez de un objetivo: el día empieza cumplido y deja de estarlo al anotar más de
       * `target` (tiempo en redes).
       */
      readonly limit?: true | undefined
    }

export type AmountTracking = Exclude<Tracking, { readonly mode: 'check' }>

export const CHECK: Tracking = { mode: 'check' }

export const MAX_AMOUNT = 100_000

/** Lo máximo que se puede anotar en un tope: un día entero en minutos. Pasar del tope no se recorta. */
export const MAX_LIMIT_AMOUNT = 1440

export function isLimit(tracking: Tracking): boolean {
  return isAmount(tracking) && tracking.limit === true
}

export function isAmount(tracking: Tracking): tracking is AmountTracking {
  return tracking.mode !== 'check'
}

function amount(unit: UnitId, target: number, limit?: true): AmountTracking {
  const base = { mode: modeFor(unit), unit, target, step: stepFor(unit, target) } as const
  return limit ? { ...base, limit } : base
}

/** Cómo se registra cada meta de ejemplo al crearla. */
export const PRESET_TRACKING: Readonly<Record<PresetId, Tracking>> = {
  read: amount('pages', 10),
  study: amount('min', 60),
  exercise: amount('min', 30),
  run: amount('km', 5),
  bike: amount('km', 10),
  water: amount('ml', 2000),
  fruit: amount('pieces', 3),
  diet: CHECK,
  meditate: amount('min', 10),
  journal: CHECK,
  sleep: CHECK,
  wakeUp: CHECK,
  noSmoking: CHECK,
  skincare: CHECK,
  chores: CHECK,
  inbox: CHECK,
  social: amount('min', 90, true),
}

/** El tope que no se puede pasar al ajustar el objetivo de una meta de ejemplo. */
export const PRESET_MAX_TARGET: Readonly<Partial<Record<PresetId, number>>> = { social: 90 }

export function defaultTracking(content: GoalContent): Tracking {
  return content.kind === 'preset' ? PRESET_TRACKING[content.preset] : CHECK
}

export interface Goal {
  readonly id: GoalId
  readonly content: GoalContent
  readonly tracking: Tracking
  readonly weekdays: readonly Weekday[]
  /** Las metas quitadas se archivan: el historial sigue pudiendo nombrarlas. */
  readonly removedOn: DayKey | null
}

/** Lo que la persona elige al crear o editar una meta. */
export interface GoalDraft {
  readonly content: GoalContent
  /** Sin indicar, el de siempre: el de ejemplo si es de ejemplo y marcar si es propia. */
  readonly tracking?: Tracking | undefined
  readonly weekdays: readonly Weekday[]
}

export type GoalError =
  | 'title-empty'
  | 'title-too-long'
  | 'no-weekdays'
  | 'duplicate'
  | 'day-full'
  | 'not-found'
  | 'not-scheduled'
  | 'bad-tracking'
  | 'wrong-mode'

export function normalizeTitle(title: string): string {
  return title
    .replace(/\p{Cc}/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function titleError(title: string): 'title-empty' | 'title-too-long' | null {
  // Un título hecho solo de caracteres invisibles cuenta como vacío.
  if (!/[^\p{Cf}\p{Z}\s]/u.test(title)) return 'title-empty'
  // `Array.from` cuenta caracteres completos: un emoji simple es uno, no dos.
  return Array.from(title).length > MAX_TITLE_LENGTH ? 'title-too-long' : null
}

export function normalizeWeekdays(weekdays: readonly Weekday[]): Weekday[] {
  return [...new Set(weekdays)].sort((a, b) => a - b)
}

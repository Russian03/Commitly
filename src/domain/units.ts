/**
 * Unidades de las metas con cantidad. Todo se guarda en la unidad base (km para las distancias) y
 * solo se convierte al enseñarlo, así cambiar entre km y millas no deforma el historial.
 */
export const UNIT_IDS = ['km', 'mi', 'ml', 'min', 'pages', 'pieces', 'times'] as const

export type UnitId = (typeof UNIT_IDS)[number]

export const DISTANCE_UNITS = ['km', 'mi'] as const satisfies readonly UnitId[]

const KM_PER_MILE = 1.609344

export function isDistance(unit: UnitId): boolean {
  return unit === 'km' || unit === 'mi'
}

/** De lo que se enseña a lo que se guarda. */
export function toBase(value: number, unit: UnitId): number {
  return roundAmount(unit === 'mi' ? value * KM_PER_MILE : value)
}

/** De lo que se guarda a lo que se enseña. */
export function fromBase(value: number, unit: UnitId): number {
  return roundAmount(unit === 'mi' ? value / KM_PER_MILE : value)
}

/** Tres decimales bastan y evitan arrastres como 0,1 + 0,2. */
export function roundAmount(value: number): number {
  return Math.round(value * 1000) / 1000
}

/** Lo que se puede partir (ml, minutos, distancias) va con dial; lo que se cuenta entero, con − / +. */
export function modeFor(unit: UnitId): 'count' | 'dial' {
  return isDistance(unit) || unit === 'ml' || unit === 'min' ? 'dial' : 'count'
}

/** Lo más fino que se puede ir en cada unidad. */
const FINEST_STEP: Readonly<Record<UnitId, number>> = {
  km: 0.01,
  mi: 0.01,
  ml: 5,
  min: 1,
  pages: 1,
  pieces: 1,
  times: 1,
}

/** Cuántos saltos caben, como mínimo, en el objetivo: así el dial no es ni brusco ni lento. */
const MIN_STEPS = 40

/**
 * El salto de un contador o dial: el mayor «redondo» (1, 2, 5, 10, 20…) que deja al menos 40
 * saltos hasta el objetivo, sin bajar de lo más fino de la unidad. `target` va en la unidad base.
 */
export function stepFor(unit: UnitId, target: number): number {
  const shown = fromBase(target, unit)
  const finest = FINEST_STEP[unit]
  let best = finest
  for (let power = -2; power <= 5; power += 1) {
    for (const mantissa of [1, 2, 5]) {
      const candidate = mantissa * 10 ** power
      if (candidate >= finest && shown / candidate >= MIN_STEPS) best = Math.max(best, candidate)
    }
  }
  return roundAmount(best)
}

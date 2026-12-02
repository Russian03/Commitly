import type { TFunction } from 'i18next'
import type { AmountTracking } from '../../domain/goal'
import type { UnitId } from '../../domain/units'
import { fromBase } from '../../domain/units'

const number = (value: number, language: string) =>
  new Intl.NumberFormat(language, { maximumFractionDigits: 2 }).format(value)

/**
 * Una cantidad guardada como se lee mejor: 1050 ml es «1 L 50 ml», 90 min es «1 h 30 min» y
 * 0,5 km es «500 m». Con `withUnit` falso, las unidades sueltas (páginas, piezas…) van sin su nombre,
 * para frases como «3 de 20 páginas».
 */
export function formatAmount(
  base: number,
  unit: UnitId,
  t: TFunction,
  language: string,
  withUnit = true,
): string {
  if (unit === 'ml') {
    const liters = Math.floor(base / 1000)
    const rest = Math.round(base % 1000)
    if (liters === 0) return `${number(rest, language)} ${t('units.ml')}`
    const whole = `${number(liters, language)} ${t('units.l')}`
    return rest > 0 ? `${whole} ${number(rest, language)} ${t('units.ml')}` : whole
  }
  if (unit === 'min') {
    const hours = Math.floor(base / 60)
    const minutes = Math.round(base % 60)
    if (hours === 0) return `${number(minutes, language)} ${t('units.min')}`
    const whole = `${number(hours, language)} ${t('units.h')}`
    return minutes > 0 ? `${whole} ${number(minutes, language)} ${t('units.min')}` : whole
  }
  if (unit === 'km' && base < 1)
    return `${number(Math.round(base * 1000), language)} ${t('units.m')}`
  const shown = number(fromBase(base, unit), language)
  return withUnit ? `${shown} ${t(`units.${unit}`)}` : shown
}

/** Las unidades que se leen enteras en cada cantidad, y no solo al final. */
const SPELLED_OUT: readonly UnitId[] = ['ml', 'min', 'km']

/** «1 L 50 ml de 2 L», «3 de 20 páginas» o, en un tope, «45 min · máx. 1 h 30 min». */
export function amountProgress(
  base: number,
  tracking: AmountTracking,
  t: TFunction,
  language: string,
): string {
  const { unit, target } = tracking
  if (tracking.limit) {
    return t('amount.limit', {
      value: formatAmount(base, unit, t, language),
      target: formatAmount(target, unit, t, language),
    })
  }
  const alone = !SPELLED_OUT.includes(unit)
  return t('amount.progress', {
    value: formatAmount(base, unit, t, language, !alone),
    target: formatAmount(target, unit, t, language),
  })
}

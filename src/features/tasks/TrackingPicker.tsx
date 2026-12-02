import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Tracking } from '../../domain/goal'
import { isAmount, MAX_AMOUNT } from '../../domain/goal'
import type { UnitId } from '../../domain/units'
import { DISTANCE_UNITS, fromBase, isDistance, modeFor, toBase, UNIT_IDS } from '../../domain/units'
import { formatAmount } from './amountText'
import styles from './TrackingPicker.module.css'

interface Props {
  readonly tracking: Tracking
  readonly onChange: (tracking: Tracking) => void
  /** En una meta ya creada no se cambia cómo se anota: lo ya registrado perdería sentido. */
  readonly modeLocked: boolean
  /** Las metas de ejemplo solo cambian entre km y millas; las propias eligen cualquier unidad. */
  readonly freeUnit: boolean
  /** El tope del objetivo, en la unidad base, si lo tiene (tiempo en redes). */
  readonly maxTarget?: number | undefined
}

const MODES = ['check', 'amount'] as const

type Mode = (typeof MODES)[number]

/** Las opciones rápidas y el salto de un tope en minutos (tiempo en redes). */
const LIMIT_OPTIONS = [15, 20, 30, 60, 90]
const LIMIT_STEP = 5

const FIRST_AMOUNT = { mode: 'count', unit: 'times', target: 1, step: 1 } as const

/** Unidades entre las que se puede elegir para una meta que ya tiene `current`. */
function unitChoices(current: UnitId, freeUnit: boolean): readonly UnitId[] {
  if (freeUnit) return UNIT_IDS
  return isDistance(current) ? DISTANCE_UNITS : [current]
}

/** Parsea lo escrito; `null` si no es un número positivo válido. */
function parse(text: string): number | null {
  const value = Number(text.replace(',', '.'))
  return Number.isFinite(value) && value > 0 && value <= MAX_AMOUNT ? value : null
}

/** Cómo se anota la meta: marcar, contar con − / + o con dial; y su unidad, objetivo y paso. */
export function TrackingPicker({ tracking, onChange, modeLocked, freeUnit, maxTarget }: Props) {
  const { t } = useTranslation()
  const shownTarget = isAmount(tracking) ? String(fromBase(tracking.target, tracking.unit)) : ''
  const [target, setTarget] = useState(shownTarget)

  const pickMode = (mode: Mode) => {
    if (mode === 'check') onChange({ mode })
    else if (!isAmount(tracking)) {
      onChange(FIRST_AMOUNT)
      setTarget(String(FIRST_AMOUNT.target))
    }
  }

  if (!isAmount(tracking)) {
    if (modeLocked) return null
    return (
      <fieldset className={styles.field}>
        <legend className={styles.legend}>{t('tracking.mode')}</legend>
        <ModeButtons mode="check" onPick={pickMode} />
      </fieldset>
    )
  }

  const pickUnit = (unit: UnitId) => {
    if (unit === tracking.unit) return
    // Entre km y millas el objetivo es el mismo; con otras unidades se conserva el número.
    const same = isDistance(unit) && isDistance(tracking.unit)
    const shown = fromBase(tracking.target, tracking.unit)
    const next = same ? tracking.target : toBase(shown, unit)
    onChange({ ...tracking, mode: modeFor(unit), unit, target: next })
    if (!same) setTarget(String(shown))
    else setTarget(String(fromBase(next, unit)))
  }

  if (maxTarget !== undefined) {
    return (
      <LimitPicker
        value={tracking.target}
        max={maxTarget}
        onChange={(next) => {
          onChange({ ...tracking, target: next })
        }}
      />
    )
  }

  const targetValue = parse(target)
  const choices = unitChoices(tracking.unit, freeUnit)

  return (
    <>
      {modeLocked ? null : (
        <fieldset className={styles.field}>
          <legend className={styles.legend}>{t('tracking.mode')}</legend>
          <ModeButtons mode="amount" onPick={pickMode} />
        </fieldset>
      )}
      {choices.length > 1 ? (
        <fieldset className={styles.field}>
          <legend className={styles.legend}>{t('amount.unit')}</legend>
          <div className={styles.options}>
            {choices.map((unit) => (
              <button
                key={unit}
                type="button"
                className={styles.option}
                aria-pressed={unit === tracking.unit}
                onClick={() => {
                  pickUnit(unit)
                }}
              >
                {t(`units.${unit}`)}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}
      <div className={styles.numbers}>
        <label className={styles.number}>
          <span>{`${t('tracking.target')} (${t(`units.${tracking.unit}`)})`}</span>
          <input
            type="text"
            inputMode="decimal"
            value={target}
            aria-invalid={targetValue === null}
            onChange={(event) => {
              setTarget(event.target.value)
              const value = parse(event.target.value)
              if (value !== null) onChange({ ...tracking, target: toBase(value, tracking.unit) })
            }}
          />
        </label>
      </div>
      {targetValue === null ? (
        <p className={styles.invalid} role="alert">
          {t('tracking.invalid', { max: MAX_AMOUNT })}
        </p>
      ) : null}
    </>
  )
}

/** Un tope en minutos: opciones rápidas y de 5 en 5, sin poder pasar del máximo. */
function LimitPicker({
  value,
  max,
  onChange,
}: {
  readonly value: number
  readonly max: number
  readonly onChange: (value: number) => void
}) {
  const { t, i18n } = useTranslation()
  const text = (minutes: number) => formatAmount(minutes, 'min', t, i18n.language)
  const nudge = (by: number) => {
    onChange(Math.min(max, Math.max(LIMIT_STEP, value + by)))
  }

  return (
    <fieldset className={styles.field}>
      <legend className={styles.legend}>{t('tracking.limit')}</legend>
      <div className={styles.options}>
        {LIMIT_OPTIONS.filter((option) => option <= max).map((option) => (
          <button
            key={option}
            type="button"
            className={styles.option}
            aria-pressed={option === value}
            onClick={() => {
              onChange(option)
            }}
          >
            {text(option)}
          </button>
        ))}
      </div>
      <div className={styles.stepper}>
        <button
          type="button"
          className={styles.round}
          aria-label={t('tracking.less')}
          disabled={value <= LIMIT_STEP}
          onClick={() => {
            nudge(-LIMIT_STEP)
          }}
        >
          −
        </button>
        <output className={styles.amount}>{text(value)}</output>
        <button
          type="button"
          className={styles.round}
          aria-label={t('tracking.more')}
          disabled={value >= max}
          onClick={() => {
            nudge(LIMIT_STEP)
          }}
        >
          +
        </button>
      </div>
    </fieldset>
  )
}

function ModeButtons({
  mode,
  onPick,
}: {
  readonly mode: Mode
  readonly onPick: (mode: Mode) => void
}) {
  const { t } = useTranslation()
  return (
    <div className={styles.options}>
      {MODES.map((option) => (
        <button
          key={option}
          type="button"
          className={styles.option}
          aria-pressed={option === mode}
          onClick={() => {
            onPick(option)
          }}
        >
          {t(`tracking.modes.${option}`)}
        </button>
      ))}
    </div>
  )
}

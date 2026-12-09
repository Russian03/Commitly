import { XIcon } from '@phosphor-icons/react/X'
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { AmountTracking, Goal } from '../../domain/goal'
import { MAX_LIMIT_AMOUNT } from '../../domain/goal'
import { DISTANCE_UNITS, fromBase, isDistance, roundAmount, toBase } from '../../domain/units'
import { useApp } from '../../state/context'
import { Button } from '../../ui/design/Button'
import { IconButton } from '../../ui/design/IconButton'
import { ProgressBar } from '../../ui/design/ProgressBar'
import { Sheet } from '../../ui/design/Sheet'
import { useSheetClose } from '../../ui/design/sheetClose'
import { CometDial } from '../../ui/reactbits/CometDial'
import { amountProgress, formatAmount } from './amountText'
import styles from './AmountSheet.module.css'
import { goalName } from './goalText'
import { illustrationFor } from './illustrations'

type AmountGoal = Goal & { readonly tracking: AmountTracking }

interface Props {
  readonly goal: AmountGoal
  /** Lo anotado hoy, en la unidad base. */
  readonly value: number
  readonly onClose: () => void
}

/** Ventana para anotar lo hecho en una meta con cantidad: con dial o con − / +. */
export function AmountSheet({ goal, value, onClose }: Props) {
  const { t } = useTranslation()

  return (
    <Sheet heading={goalName(goal.content, t)} headingClassName={styles.heading} onClose={onClose}>
      <Body goal={goal} value={value} />
    </Sheet>
  )
}

function Body({ goal, value }: Omit<Props, 'onClose'>) {
  const { t, i18n } = useTranslation()
  const close = useSheetClose()
  const logAmount = useApp((state) => state.logAmount)
  const updateGoal = useApp((state) => state.updateGoal)
  const { tracking } = goal
  const { unit, step } = tracking
  // Lo que se va a añadir o quitar, en la unidad base: cambiar km por millas no lo mueve.
  const [draft, setDraft] = useState(0)
  const shown = fromBase(draft, unit)
  // Lo máximo que se puede anotar: el objetivo, o en un tope, hasta un día entero para poder pasarse.
  const ceiling = tracking.limit ? MAX_LIMIT_AMOUNT : tracking.target
  const shownCeiling = fromBase(ceiling, unit)
  const format = useCallback(
    (displayed: number) => formatAmount(toBase(displayed, unit), unit, t, i18n.language),
    [unit, t, i18n.language],
  )

  const clamp = (base: number) => Math.max(0, Math.min(ceiling, base))

  // Lo que se pase por arriba o por abajo se queda en el objetivo o en cero.
  const apply = (sign: 1 | -1) => {
    logAmount(goal.id, { kind: 'add', value: sign * draft })
    close()
  }
  const chooseUnit = (next: AmountTracking['unit']) => {
    if (next === unit) return
    updateGoal(goal.id, {
      content: goal.content,
      weekdays: goal.weekdays,
      tracking: { ...tracking, unit: next },
    })
  }
  const nudge = (displayed: number) => {
    setDraft(clamp(toBase(roundAmount(shown + displayed), unit)))
  }

  return (
    <div className={styles.sheet}>
      <div className={styles.cancel}>
        <IconButton label={t('amount.cancel')} icon={XIcon} bare onClick={close} />
      </div>
      <div className={styles.head}>
        <img src={illustrationFor(goal.content)} alt="" draggable={false} />
        <p className={styles.progress} role="status">
          {amountProgress(value, tracking, t, i18n.language)}
        </p>
      </div>
      <div className={styles.bar}>
        <ProgressBar value={value} max={tracking.target} label={t('amount.total')} />
      </div>

      {isDistance(unit) ? (
        <div className={styles.units} role="group" aria-label={t('amount.unit')}>
          {DISTANCE_UNITS.map((option) => (
            <button
              key={option}
              type="button"
              className={styles.unit}
              aria-pressed={option === unit}
              onClick={() => {
                chooseUnit(option)
              }}
            >
              {t(`units.${option}`)}
            </button>
          ))}
        </div>
      ) : null}

      {tracking.mode === 'dial' ? (
        <CometDial
          value={shown}
          min={0}
          max={shownCeiling}
          step={step}
          format={format}
          label={t('amount.dial')}
          onChange={(displayed) => {
            setDraft(toBase(displayed, unit))
          }}
        />
      ) : (
        <div className={styles.counter}>
          <button
            type="button"
            className={styles.round}
            aria-label={t('amount.less')}
            disabled={draft <= 0}
            onClick={() => {
              nudge(-step)
            }}
          >
            −
          </button>
          <label className={styles.field}>
            <input
              key={shown}
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              defaultValue={shown}
              aria-label={t('amount.dial')}
              onBlur={(event) => {
                const typed = event.target.valueAsNumber
                if (Number.isFinite(typed)) setDraft(clamp(toBase(typed, unit)))
                // Si lo escrito se ha recortado, el campo debe enseñar lo que de verdad cuenta.
                event.target.value = String(
                  fromBase(Number.isFinite(typed) ? clamp(toBase(typed, unit)) : draft, unit),
                )
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') event.currentTarget.blur()
              }}
            />
            {t(`units.${unit}`)}
          </label>
          <button
            type="button"
            className={styles.round}
            aria-label={t('amount.more')}
            disabled={draft >= ceiling}
            onClick={() => {
              nudge(step)
            }}
          >
            +
          </button>
        </div>
      )}

      {tracking.mode === 'count' ? (
        <p className={styles.progress}>
          {t('amount.max', { value: formatAmount(tracking.target, unit, t, i18n.language) })}
        </p>
      ) : null}

      <div className={styles.actions}>
        <Button
          variant="soft"
          disabled={draft <= 0 || value <= 0}
          onClick={() => {
            apply(-1)
          }}
        >
          {t('amount.remove')}
        </Button>
        <Button
          // En un tope, añadir cero es decir que hoy no se ha gastado nada.
          disabled={draft <= 0 && !tracking.limit}
          onClick={() => {
            apply(1)
          }}
        >
          {t('amount.add')}
        </Button>
      </div>
    </div>
  )
}

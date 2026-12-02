import type { ReactNode, SyntheticEvent } from 'react'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigator } from '../../app/navigator'
import { PageScreen } from '../../app/PageScreen'
import type { Weekday } from '../../domain/date'
import { PRESET_MAX_TARGET } from '../../domain/goal'
import type { GoalContent, GoalDraft, GoalError, IllustrationId, Tracking } from '../../domain/goal'
import { Button } from '../../ui/design/Button'
import styles from './GoalForm.module.css'
import { goalName } from './goalText'
import { IllustrationPicker } from './IllustrationPicker'
import { illustrationFor } from './illustrations'
import { TrackingPicker } from './TrackingPicker'
import { WeekdayPicker } from './WeekdayPicker'

interface Props {
  readonly heading: string
  readonly submitLabel: string
  readonly content: GoalContent
  readonly weekdays: readonly Weekday[]
  readonly tracking: Tracking
  /** Al editar, cómo se anota no se cambia. */
  readonly modeLocked?: boolean
  /** Devuelve el motivo del rechazo, o `null` si se ha guardado. */
  readonly onSubmit: (draft: GoalDraft) => GoalError | null
  /** Acciones bajo el botón principal. */
  readonly children?: ReactNode
}

export function GoalForm({
  heading,
  submitLabel,
  content,
  onSubmit,
  children,
  modeLocked = false,
  ...props
}: Props) {
  const { t } = useTranslation()
  const navigator = useNavigator()
  const [title, setTitle] = useState(content.kind === 'custom' ? content.title : '')
  const [image, setImage] = useState<IllustrationId>(
    (content.kind === 'custom' ? content.image : undefined) ?? 'custom',
  )
  const [weekdays, setWeekdays] = useState(props.weekdays)
  const [tracking, setTracking] = useState(props.tracking)
  const [error, setError] = useState<GoalError | null>(null)
  const id = useId()
  const errorId = `${id}-error`
  const titleInvalid =
    error === 'title-empty' || error === 'title-too-long' || error === 'duplicate'

  const chosen: GoalContent = content.kind === 'custom' ? { kind: 'custom', title, image } : content

  const submit = (event: SyntheticEvent) => {
    event.preventDefault()
    const draft: GoalDraft = { content: chosen, tracking, weekdays }
    const rejected = onSubmit(draft)
    if (rejected) setError(rejected)
    else navigator.close()
  }

  return (
    <PageScreen title={heading}>
      <form className={styles.form} onSubmit={submit} noValidate>
        <div className={styles.art}>
          <img src={illustrationFor(chosen)} alt="" />
        </div>
        {content.kind === 'custom' ? (
          <label className={styles.name}>
            <span>{t('form.name')}</span>
            <input
              type="text"
              value={title}
              placeholder={t('form.namePlaceholder')}
              autoComplete="off"
              enterKeyHint="done"
              aria-invalid={titleInvalid}
              aria-describedby={error ? errorId : undefined}
              onChange={(event) => {
                setTitle(event.target.value)
                setError(null)
              }}
            />
          </label>
        ) : (
          <p className={styles.preset}>{goalName(content, t)}</p>
        )}
        {content.kind === 'custom' ? (
          <IllustrationPicker selected={image} onChange={setImage} />
        ) : null}
        <TrackingPicker
          tracking={tracking}
          onChange={(next) => {
            setTracking(next)
            setError(null)
          }}
          modeLocked={modeLocked || content.kind === 'preset'}
          freeUnit={content.kind === 'custom'}
          maxTarget={content.kind === 'preset' ? PRESET_MAX_TARGET[content.preset] : undefined}
        />
        <WeekdayPicker
          selected={weekdays}
          onChange={(selected) => {
            setWeekdays(selected)
            setError(null)
          }}
        />
        {error ? (
          <p id={errorId} className={styles.error} role="alert">
            {t(`form.errors.${error}`)}
          </p>
        ) : null}
        <Button type="submit" compact>
          {submitLabel}
        </Button>
      </form>
      {children}
    </PageScreen>
  )
}

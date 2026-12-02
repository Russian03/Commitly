import { StarIcon } from '@phosphor-icons/react/Star'
import { TrophyIcon } from '@phosphor-icons/react/Trophy'
import { CalendarCheckIcon } from '@phosphor-icons/react/CalendarCheck'
import { useTranslation } from 'react-i18next'
import type { CatchUp, Segment } from '../../domain/catchUp'
import { levelProgress } from '../../domain/points'
import type { Goal } from '../../domain/goal'
import { useApp } from '../../state/context'
import { Button } from '../../ui/design/Button'
import { goalName } from '../tasks/goalText'
import { illustrationFor } from '../tasks/illustrations'
import styles from './CatchUpScreen.module.css'
import { useCatchUpPlayback } from './useCatchUpPlayback'

const levelOf = (points: number) => levelProgress(points).level

function Card({ segment, goals }: { readonly segment: Segment; readonly goals: readonly Goal[] }) {
  const { t } = useTranslation()
  const goal = segment.kind === 'goal' ? goals.find(({ id }) => id === segment.goal) : undefined
  const [title, detail] =
    segment.kind === 'days'
      ? [t('summary.days', { count: segment.days }), t('summary.daysDetail')]
      : segment.kind === 'perfect'
        ? [t('today.milestone', { count: segment.days }), t('summary.perfectDetail')]
        : [goal ? goalName(goal.content, t) : '', t('today.streakDays', { count: segment.days })]
  return (
    <div className={styles.card}>
      <span className={styles.lead}>
        {goal ? (
          <img src={illustrationFor(goal.content)} alt="" draggable={false} />
        ) : segment.kind === 'perfect' ? (
          <TrophyIcon weight="fill" size={36} aria-hidden />
        ) : (
          <CalendarCheckIcon weight="fill" size={36} aria-hidden />
        )}
      </span>
      <span className={styles.text}>
        <span className={styles.cardTitle}>{title}</span>
        <span className={styles.detail}>{detail}</span>
      </span>
      <span className={styles.reward}>{t('today.reward', { reward: segment.points })}</span>
    </div>
  )
}

/** La ventana de la primera vez del día: los puntos nuevos suben al nivel antes de seguir. */
export function CatchUpScreen() {
  const summary = useApp((state) => state.summary)
  return summary ? <Window catchUp={summary} /> : null
}

function Window({ catchUp }: { readonly catchUp: CatchUp }) {
  const { t } = useTranslation()
  const goals = useApp((state) => state.data.goals)
  const dismiss = useApp((state) => state.dismissSummary)
  const { points, level, fraction, segment, done, skip } = useCatchUpPlayback(catchUp)
  const next = level + 1

  return (
    <div className={styles.window} role="dialog" aria-modal="true" aria-labelledby="catch-up-title">
      <h2 id="catch-up-title" className={styles.heading}>
        {t('summary.title')}
      </h2>
      <div className={styles.top} role="status">
        {segment ? (
          <Card
            key={`${segment.kind}-${String(segment.days)}-${segment.points}-${'goal' in segment ? segment.goal : ''}`}
            segment={segment}
            goals={goals}
          />
        ) : null}
      </div>

      <div className={styles.center}>
        <span key={level} className={styles.level} data-pop={level > levelOf(catchUp.before)}>
          <StarIcon weight="fill" size={36} aria-hidden />
          {t('today.level', { level })}
        </span>
        <span
          className={styles.bar}
          role="progressbar"
          aria-label={t('today.progressLabel', { next })}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(fraction * 100)}
        >
          <span className={styles.fill} style={{ width: `${String(fraction * 100)}%` }} />
        </span>
        <span className={styles.points}>
          {t('today.totalPoints', { count: Math.floor(points) })}
        </span>
      </div>

      <div className={styles.actions}>
        {done ? (
          <Button onClick={dismiss}>{t('summary.back')}</Button>
        ) : (
          <Button variant="quiet" onClick={skip}>
            {t('summary.skip')}
          </Button>
        )}
      </div>
    </div>
  )
}

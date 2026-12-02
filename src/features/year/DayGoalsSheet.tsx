import { useTranslation } from 'react-i18next'
import { isAmount } from '../../domain/goal'
import type { DayGoal } from '../../domain/selectors'
import { Button } from '../../ui/design/Button'
import { ProgressBar } from '../../ui/design/ProgressBar'
import { Sheet } from '../../ui/design/Sheet'
import { useSheetClose } from '../../ui/design/sheetClose'
import { amountProgress } from '../tasks/amountText'
import { goalName } from '../tasks/goalText'
import { illustrationFor } from '../tasks/illustrations'
import styles from './DayGoalsSheet.module.css'

interface Props {
  readonly title: string
  readonly goals: readonly DayGoal[]
  readonly onClose: () => void
}

/** Qué se hizo un día: cada meta, hecha o no, y lo anotado en las que llevan cantidad. */
export function DayGoalsSheet({ title, goals, onClose }: Props) {
  return (
    <Sheet heading={title} headingClassName={styles.heading} onClose={onClose}>
      <List goals={goals} />
    </Sheet>
  )
}

function List({ goals }: { readonly goals: readonly DayGoal[] }) {
  const { t, i18n } = useTranslation()
  const close = useSheetClose()

  return (
    <>
      <ul className={styles.list}>
        {goals.map(({ goal, done, amount }) => {
          const { tracking } = goal
          // Los días anteriores a las cantidades no guardan cuánto: solo si se cumplió.
          const counted = isAmount(tracking) && (amount !== null || (!done && !tracking.limit))
          return (
            <li key={goal.id} className={styles.row} data-done={done ? '' : undefined}>
              <img src={illustrationFor(goal.content)} alt="" draggable={false} />
              <span className={styles.name}>{goalName(goal.content, t)}</span>
              <span className={styles.status}>
                {counted
                  ? amountProgress(
                      amount?.value ?? 0,
                      { ...tracking, target: amount?.target ?? tracking.target },
                      t,
                      i18n.language,
                    )
                  : done
                    ? t('year.goal.done')
                    : t('year.goal.notDone')}
              </span>
              {counted && amount ? <ProgressBar value={amount.value} max={amount.target} /> : null}
            </li>
          )
        })}
      </ul>
      <Button variant="quiet" onClick={close}>
        {t('amount.close')}
      </Button>
    </>
  )
}

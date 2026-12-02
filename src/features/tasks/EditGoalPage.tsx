import { useId, useState } from 'react'
import { CheckIcon } from '@phosphor-icons/react/Check'
import { TrashIcon } from '@phosphor-icons/react/Trash'
import { useTranslation } from 'react-i18next'
import { useNavigator } from '../../app/navigator'
import type { GoalId } from '../../domain/goal'
import { activeGoals } from '../../domain/history'
import { useApp } from '../../state/context'
import { Confirm } from '../../ui/design/Confirm'
import { HoldButton } from '../../ui/reactbits/HoldButton'
import { GoalForm } from './GoalForm'
import styles from './EditGoalPage.module.css'

export function EditGoalPage({ id }: { readonly id: GoalId }) {
  const { t } = useTranslation()
  const navigator = useNavigator()
  const current = useApp(
    (state) => activeGoals(state.data).find((other) => other.id === id) ?? null,
  )
  // Ya quitada, se sigue viendo mientras se anuncia y la página se va.
  const [seen, setSeen] = useState(current)
  if (current && current !== seen) setSeen(current)
  const goal = current ?? seen
  const updateGoal = useApp((state) => state.updateGoal)
  const removeGoal = useApp((state) => state.removeGoal)
  // Solo para quien no puede mantener pulsado: los demás quitan la meta con el botón.
  const [confirming, setConfirming] = useState(false)
  const hintId = useId()

  if (!goal) return null

  const remove = () => {
    removeGoal(id)
  }

  return (
    <GoalForm
      heading={t('form.editTitle')}
      submitLabel={t('form.save')}
      content={goal.content}
      weekdays={goal.weekdays}
      tracking={goal.tracking}
      modeLocked
      // Si ya se ha quitado, «Guardar» solo cierra.
      onSubmit={(draft) => (current ? updateGoal(id, draft) : null)}
    >
      <div className={styles.remove}>
        {confirming ? (
          <Confirm
            question={t('form.removeQuestion')}
            confirmLabel={t('form.removeConfirm')}
            cancelLabel={t('form.cancel')}
            onConfirm={() => {
              remove()
              navigator.close()
            }}
            onCancel={() => {
              setConfirming(false)
            }}
          />
        ) : (
          <>
            <HoldButton
              label={t('form.remove')}
              icon={<TrashIcon size={20} aria-hidden />}
              doneLabel={t('form.removed')}
              doneIcon={<CheckIcon size={20} weight="bold" aria-hidden />}
              describedBy={hintId}
              onHold={remove}
              onDone={navigator.close}
              onAssistedPress={() => {
                setConfirming(true)
              }}
            />
            <p id={hintId} className={styles.hint}>
              {t('form.removeHint')}
            </p>
          </>
        )}
      </div>
    </GoalForm>
  )
}

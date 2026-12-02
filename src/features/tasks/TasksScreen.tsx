import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigator } from '../../app/navigator'
import { goalsForDay } from '../../domain/selectors'
import { activeGoals } from '../../domain/history'
import { useApp } from '../../state/context'
import { AddCard } from '../../ui/design/AddCard'
import { Card } from '../../ui/design/Card'
import { CardGrid } from '../../ui/design/CardGrid'
import { Headline } from '../../ui/design/Headline'
import { Panel } from '../../ui/design/Panel'
import { Screen } from '../../ui/design/Screen'
import { Section } from '../../ui/design/Titles'
import { isAmount } from '../../domain/goal'
import type { AmountTracking, Goal, GoalId } from '../../domain/goal'
import { amountProgress } from './amountText'
import { AmountSheet } from './AmountSheet'
import { goalName, scheduleSummary } from './goalText'
import { illustrationFor } from './illustrations'
import styles from './TasksScreen.module.css'

export function TasksScreen() {
  const { t, i18n } = useTranslation()
  const navigator = useNavigator()
  const data = useApp((state) => state.data)
  const today = useApp((state) => state.today)
  const toggle = useApp((state) => state.toggle)
  const [logging, setLogging] = useState<GoalId | null>(null)

  const todays = goalsForDay(data, today)
  // Hay metas, pero ninguna para hoy: sin explicarlo parecería que se han perdido.
  const restDay = todays.length === 0 && activeGoals(data).length > 0

  const cards = todays.map(({ goal, done }) => {
    const { tracking } = goal
    const logged = data.days[today]?.amounts?.[goal.id]?.value ?? 0
    return {
      key: goal.id,
      card: (
        <Card
          image={illustrationFor(goal.content)}
          meta={
            isAmount(tracking)
              ? amountProgress(logged, tracking, t, i18n.language)
              : done
                ? t('tasks.done')
                : scheduleSummary(goal.weekdays, t, i18n.language)
          }
          title={goalName(goal.content, t)}
          checked={done}
          // Las de cantidad se ven como marcadas al llegar al objetivo, pero se abren en vez de marcarse.
          opens={isAmount(tracking)}
          onClick={() => {
            if (isAmount(tracking)) setLogging(goal.id)
            else toggle(goal.id)
          }}
        />
      ),
    }
  })
  const open = todays.find(({ goal }) => goal.id === logging)?.goal
  const sheetGoal =
    open && isAmount(open.tracking) ? (open as Goal & { tracking: AmountTracking }) : null
  const add = {
    key: 'add',
    card: (
      <AddCard
        title={t('tasks.add')}
        onClick={() => {
          navigator.open({ kind: 'catalog' })
        }}
      />
    ),
  }

  return (
    <Screen>
      <Headline
        play={navigator.intro}
        lead={t('tasks.headline.lead')}
        first={t('tasks.headline.first')}
        second={t('tasks.headline.second')}
      />
      <Section title={t('tasks.todayTitle')}>
        <div className={styles.today}>
          {restDay ? <Panel>{t('tasks.restDay')}</Panel> : null}
          <CardGrid items={[...cards, add]} />
        </div>
      </Section>
      {sheetGoal ? (
        <AmountSheet
          goal={sheetGoal}
          value={data.days[today]?.amounts?.[sheetGoal.id]?.value ?? 0}
          onClose={() => {
            setLogging(null)
          }}
        />
      ) : null}
    </Screen>
  )
}

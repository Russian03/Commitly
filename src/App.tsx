import { domMax, LazyMotion, MotionConfig } from 'motion/react'
import styles from './App.module.css'
import { Shell } from './app/Shell'
import { StatusScreen } from './app/StatusScreen'
import { useAppearance } from './app/useAppearance'
import { useApp, useSettings } from './state/context'
import { useDayWatcher } from './state/useDayWatcher'
import { ReducedMotionContext } from './ui/motion'

export function App() {
  const ready = useApp((state) => state.status === 'ready')
  const refreshDay = useApp((state) => state.refreshDay)
  useDayWatcher(refreshDay)
  const settings = useSettings((state) => state.settings)
  useAppearance(settings)
  const { reduceMotion } = settings

  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion={reduceMotion ? 'always' : 'user'}>
        <ReducedMotionContext value={reduceMotion}>
          <div className={styles.app}>{ready ? <Shell /> : <StatusScreen />}</div>
        </ReducedMotionContext>
      </MotionConfig>
    </LazyMotion>
  )
}

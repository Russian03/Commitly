import { domMax, LazyMotion, MotionConfig } from 'motion/react'
import styles from './App.module.css'
import { Shell } from './app/Shell'
import { CatchUpScreen } from './features/summary/CatchUpScreen'
import { StatusScreen } from './app/StatusScreen'
import { useLanguage } from './app/useLanguage'
import { useSplash } from './app/useSplash'
import { useApp, useSettings } from './state/context'
import { useDayWatcher } from './state/useDayWatcher'
import { prefersReducedMotion } from './ui/motion'

export function App() {
  const status = useApp((state) => state.status)
  const refreshDay = useApp((state) => state.refreshDay)
  useDayWatcher(refreshDay)
  useLanguage(useSettings((state) => state.settings.language))
  // Hasta que la animación de carga no termina, la app no entra: así sus entradas se ven enteras.
  const covered = useSplash(status === 'loading', prefersReducedMotion())

  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <div className={styles.app}>
          {status !== 'ready' ? <StatusScreen /> : covered ? null : <Shell />}
          {status === 'ready' && !covered ? <CatchUpScreen /> : null}
        </div>
      </MotionConfig>
    </LazyMotion>
  )
}

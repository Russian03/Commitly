import { useEffect } from 'react'
import { DAY_START_HOUR } from '../domain/points'
import { onResume } from '../platform/lifecycle'

/** Hasta el próximo cambio de día, que llega a las 8:00. */
function millisToNextChange(now: Date): number {
  // Un segundo de margen para que el reloj ya marque la hora nueva.
  const at = (days: number) =>
    new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + days,
      DAY_START_HOUR,
      0,
      1,
    ).getTime()
  return (at(0) > now.getTime() ? at(0) : at(1)) - now.getTime()
}

/** Avisa cuando empieza el día y cada vez que se vuelve a la app. `refresh` debe ser estable. */
export function useDayWatcher(refresh: () => void): void {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const schedule = () => {
      clearTimeout(timer)
      timer = setTimeout(update, millisToNextChange(new Date()))
    }
    const update = () => {
      refresh()
      schedule()
    }
    const onVisibility = () => {
      if (document.visibilityState === 'visible') update()
    }

    schedule()
    document.addEventListener('visibilitychange', onVisibility)
    const stopResume = onResume(update)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      stopResume()
    }
  }, [refresh])
}

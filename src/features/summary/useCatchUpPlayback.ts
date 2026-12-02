import { useEffect, useMemo, useState } from 'react'
import type { CatchUp } from '../../domain/catchUp'
import { barAt, duration, pointsAt, timeline } from '../../domain/catchUp'

/** Hace correr la barra de los puntos de principio a fin y deja saltar al final. */
export function useCatchUpPlayback({ before, segments }: CatchUp) {
  const legs = useMemo(() => timeline({ before, segments }), [before, segments])
  const total = duration(legs)
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    const begin = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const spent = Math.min(total, now - begin)
      setElapsed((current) => Math.max(current, spent))
      if (spent < total) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
    }
  }, [total])

  const points = pointsAt(legs, before, elapsed)
  // El trozo que se está enseñando: el último que ya ha empezado.
  const started = legs.filter((leg) => leg.start <= elapsed).length
  return {
    points,
    ...barAt(points),
    segment: segments[Math.max(0, started - 1)] ?? null,
    done: elapsed >= total,
    skip: () => {
      setElapsed(total)
    },
  }
}

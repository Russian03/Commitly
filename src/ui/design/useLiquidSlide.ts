import { useEffect, useLayoutEffect, useRef } from 'react'
import { prefersReducedMotion } from '../motion'
import { liquidFrame, timeline } from './liquid'

interface Memory {
  /** Dónde se ve cada botón ahora mismo, esté quieto o a medio camino. */
  positions: Map<string, number>
  active: string
  /** Los que están cruzando la barra. */
  travelling: Set<string>
  stretch: number
}

/**
 * Anima los cambios de sitio de los elementos `li[data-id]` de `track` cuando cambia el activo, y
 * dibuja en `goo` sus círculos fundiéndose. En reposo, la colocación y los círculos son del CSS.
 */
export function useLiquidSlide(active: string) {
  const track = useRef<HTMLDivElement>(null)
  const goo = useRef<SVGPathElement>(null)
  const memory = useRef<Memory | null>(null)
  const settle = useRef<(() => void) | null>(null)
  const reduced = prefersReducedMotion()

  useLayoutEffect(() => {
    const items = [...(track.current?.querySelectorAll<HTMLElement>('li[data-id]') ?? [])]
    const before = memory.current
    const moves = items.map((element) => {
      const id = element.dataset.id ?? ''
      const to = element.offsetLeft
      const from = before?.positions.get(id) ?? to
      const crossing = Math.abs(from - to) > 0.5
      let priority = 0
      if (id === active) priority = 3
      else if (id === before?.active) priority = 2
      else if (crossing && before?.travelling.has(id)) priority = 1
      return { id, element, from, to, priority }
    })

    const draw = ({ progress, pace, stretch }: ReturnType<typeof timeline>) => {
      const drops = moves.map(({ from, to, priority }) => ({
        x: from + (to - from) * progress,
        from,
        to,
        speed: (to - from) * pace,
        priority,
      }))
      const liquid = liquidFrame(drops, stretch)
      goo.current?.setAttribute('d', liquid.path)
      // Mientras dure, los círculos los pinta el contorno y no cada botón.
      track.current?.setAttribute('data-flowing', '')
      moves.forEach(({ id, element, to, priority }, index) => {
        const x = drops[index]?.x ?? to
        element.style.transform = `translateX(${(x - to).toFixed(2)}px)`
        element.style.zIndex = String(priority)
        element.querySelector('svg')?.style.setProperty('opacity', String(liquid.icons[index] ?? 1))
        memory.current?.positions.set(id, x)
      })
      if (memory.current) memory.current.stretch = stretch
    }

    const rest = () => {
      goo.current?.setAttribute('d', '')
      track.current?.removeAttribute('data-flowing')
      for (const { element } of moves) {
        element.style.transform = ''
        element.style.zIndex = ''
        element.querySelector('svg')?.style.removeProperty('opacity')
      }
      memory.current = {
        // Tras un cambio de tamaño de la pantalla hay que volver a medir.
        positions: new Map(moves.map(({ id, element }) => [id, element.offsetLeft])),
        active,
        travelling: new Set(),
        stretch: 0,
      }
    }

    if (reduced || moves.every(({ from, to }) => Math.abs(from - to) <= 0.5)) {
      settle.current = rest
      rest()
      return
    }

    const start = before?.stretch ?? 0
    memory.current = {
      positions: new Map(moves.map(({ id, from }) => [id, from])),
      active,
      travelling: new Set(moves.filter(({ priority }) => priority > 0).map(({ id }) => id)),
      stretch: start,
    }
    // El primer fotograma, antes de pintar: si no, se vería un instante en su destino.
    draw(timeline(0, start))
    let began: number | null = null
    const step = (now: number) => {
      began ??= now
      const moment = timeline(now - began, start)
      if (moment.done) {
        rest()
        return
      }
      draw(moment)
      frame = requestAnimationFrame(step)
    }
    let frame = requestAnimationFrame(step)
    const stop = () => {
      cancelAnimationFrame(frame)
    }
    settle.current = () => {
      stop()
      rest()
    }
    return stop
  }, [active, reduced])

  useEffect(() => {
    const onResize = () => {
      settle.current?.()
    }
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return { track, goo }
}

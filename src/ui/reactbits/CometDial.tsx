/*
 * Adaptado de CometDial, de React Bits (https://github.com/DavidHDev/react-bits).
 * © 2026 David Haz. MIT + Commons Clause: ver docs/licencias/ReactBits-LICENSE.md.
 * Cambios: estilos en módulo con los colores de la app; sin estado de «value» inicial por
 * defecto; tipos estrictos; sin ajustes que la app no usa.
 */
import type {
  CSSProperties,
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from 'react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { animate, useMotionValue } from 'motion/react'
import { roundAmount } from '../../domain/units'
import { prefersReducedMotion } from '../motion'
import styles from './CometDial.module.css'

const R = 80
const DEAD = 44
const K = 12
const V_FULL = 4
const V_FLICK = 2
const TAU_FOLLOW = 0.1
const TAU_V = 0.05
const DECEL = 0.9
const DRAG_PX = 10
const STALE_MS = 80
const SWEEP = 320
const THICKNESS = 5
const SPEED = 12
const TAP_BOUNCE = 0
const FLICK_BOUNCE = 0
const COMET_REACH = 90
const COMET_WIDTH = 12

interface Props {
  /** Valor mostrado; el dial lo sigue cuando cambia desde fuera. */
  readonly value: number
  readonly min: number
  readonly max: number
  readonly step: number
  /** Cómo se escribe un valor en el centro y para los lectores de pantalla. */
  readonly format: (value: number) => string
  /** Nombre accesible del control. */
  readonly label: string
  readonly size?: number
  readonly onChange: (value: number) => void
}

type Sample = readonly [number, number]

interface Grip {
  id: number
  at: number | null
  hist: Sample[]
  side: 'hi' | 'lo' | null
  moved: boolean
  x0: number
  y0: number
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

function velocityOf(hist: readonly Sample[]): number {
  const a = hist[0]
  const b = hist[hist.length - 1]
  if (!a || !b || hist.length < 2) return 0
  return ((b[1] - a[1]) / Math.max(1, b[0] - a[0])) * 1000
}

function pointAt(deg: number): [number, number] {
  const a = (deg * Math.PI) / 180
  return [100 + Math.cos(a) * R, 100 + Math.sin(a) * R]
}

function arcPath(a0: number, a1: number): string {
  const [x0, y0] = pointAt(a0)
  const [x1, y1] = pointAt(a1)
  return `M ${x0.toFixed(3)} ${y0.toFixed(3)} A ${R} ${R} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(3)} ${y1.toFixed(3)}`
}

/** Dial de marcas que se gira con el dedo; deja una estela de cometa tras la cabeza iluminada. */
export function CometDial({ value, min, max, step, format, label, size = 250, onChange }: Props) {
  const reduce = prefersReducedMotion()
  const [dragging, setDragging] = useState(false)
  const svgRef = useRef<SVGSVGElement>(null)
  const litRef = useRef<SVGPathElement>(null)
  const headRef = useRef<SVGCircleElement>(null)
  const comet = useRef<(SVGPathElement | null)[]>([])
  const figure = useRef<HTMLSpanElement>(null)
  const target = useRef(clamp(value, min, max))
  const grip = useRef<Grip | null>(null)
  const unbind = useRef<(() => void) | null>(null)
  const loop = useRef({ raf: 0, last: 0, v: 0, rPrev: null as number | null, text: '', aria: '' })
  const handlers = useRef<{
    move: (e: PointerEvent) => void
    up: (e: PointerEvent) => void
  } | null>(null)
  const shownValue = clamp(value, min, max)
  const reading = useMotionValue(shownValue)

  const range = Math.max(1e-9, max - min)
  const gap = 360 - SWEEP
  const start = 90 + gap / 2
  const end = start + SWEEP
  const k = 200 + (clamp(SPEED, 0, 100) / 100) * 700
  const crit = 2 * Math.sqrt(k)
  // El tope se alcanza siempre, aunque no sea múltiplo del salto.
  const snap = (v: number) =>
    v >= max - step / 2
      ? max
      : clamp(roundAmount(Math.round((v - min) / step) * step + min), min, max)

  const commit = (v: number) => {
    const snapped = snap(v)
    if (snapped !== target.current) {
      target.current = snapped
      onChange(snapped)
    }
  }

  const paintRef = useRef<((now: number) => void) | null>(null)
  const tick = useCallback((now: number) => paintRef.current?.(now), [])
  const wake = () => {
    const state = loop.current
    if (state.raf) return
    state.last = performance.now()
    state.rPrev = null
    state.raf = requestAnimationFrame(tick)
  }
  const launch = (to: number, bounce: number, velocity = reading.getVelocity()) => {
    reading.stop()
    if (reduce) {
      reading.jump(to)
      wake()
      return
    }
    animate(reading, to, {
      type: 'spring',
      stiffness: k,
      damping: crit * (1 - clamp(bounce, 0, 0.9)),
      mass: 1,
      velocity,
    })
    wake()
  }

  const paint = (now: number) => {
    const state = loop.current
    const svg = svgRef.current
    if (!svg) {
      state.raf = 0
      return
    }
    const dt = clamp((now - state.last) / 1000, 0, 0.05)
    state.last = now
    const g = grip.current
    if (g?.at != null) {
      if (reduce) reading.jump(g.at)
      else reading.set(reading.get() + (g.at - reading.get()) * (1 - Math.exp(-dt / TAU_FOLLOW)))
    }
    const r = reading.get()
    const vRaw = state.rPrev == null || dt === 0 || reduce ? 0 : (r - state.rPrev) / dt / range
    state.rPrev = r
    state.v += (vRaw - state.v) * (1 - Math.exp(-dt / TAU_V))
    const v = state.v
    const s = clamp(Math.abs(v) / V_FULL, 0, 1)
    const dir = Math.sign(v) || 1
    const f = clamp((r - min) / range, 0, 1)
    const ang = start + f * SWEEP
    litRef.current?.setAttribute('d', f > 0.0005 ? arcPath(start, ang) : '')
    if (headRef.current) {
      const [cx, cy] = pointAt(ang)
      headRef.current.setAttribute('cx', cx.toFixed(3))
      headRef.current.setAttribute('cy', cy.toFixed(3))
    }
    const seg = (COMET_REACH * s) / K
    for (let j = 0; j < K; j += 1) {
      const el = comet.current[j]
      if (!el) continue
      const a0 = clamp(dir > 0 ? ang - (j + 1) * seg : ang + j * seg, start, end)
      const a1 = clamp(dir > 0 ? ang - j * seg : ang + (j + 1) * seg, start, end)
      if (seg < 0.01 || a1 - a0 < 0.01) {
        if (el.style.opacity !== '0') el.style.opacity = '0'
        continue
      }
      const w = 1 - j / K
      el.setAttribute('d', arcPath(a0, a1))
      el.setAttribute('stroke-width', (THICKNESS + COMET_WIDTH * w * s).toFixed(2))
      el.style.opacity = (w * s).toFixed(3)
    }
    const shown = format(snap(clamp(r, min, max)))
    if (shown !== state.text) {
      state.text = shown
      if (figure.current) figure.current.textContent = shown
    }
    const aria = format(target.current)
    if (aria !== state.aria) {
      state.aria = aria
      svg.setAttribute('aria-valuenow', String(target.current))
      svg.setAttribute('aria-valuetext', aria)
    }
    const moving = !!g || reading.isAnimating() || Math.abs(v) > 0.002
    if (!moving) {
      for (const el of comet.current) if (el && el.style.opacity !== '0') el.style.opacity = '0'
    }
    state.raf = moving ? requestAnimationFrame(tick) : 0
  }

  const angleAt = (clientX: number, clientY: number) => {
    const box = svgRef.current?.getBoundingClientRect()
    if (!box) return min
    const x = ((clientX - box.left) / box.width) * 200 - 100
    const y = ((clientY - box.top) / box.height) * 200 - 100
    let rel = ((Math.atan2(y, x) * 180) / Math.PI - start + 720) % 360
    const g = grip.current
    if (rel > SWEEP)
      rel = g?.side ? (g.side === 'hi' ? SWEEP : 0) : rel < SWEEP + gap / 2 ? SWEEP : 0
    else if (g) g.side = rel > SWEEP / 2 ? 'hi' : 'lo'
    return min + (rel / SWEEP) * range
  }

  const move = (e: PointerEvent) => {
    const g = grip.current
    if (g?.id !== e.pointerId) return
    if (!g.moved) {
      if (Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < DRAG_PX) return
      g.moved = true
      reading.stop()
    }
    g.at = angleAt(e.clientX, e.clientY)
    g.hist.push([performance.now(), g.at])
    if (g.hist.length > 4) g.hist.shift()
    commit(g.at)
    wake()
  }

  const up = (e: PointerEvent) => {
    const g = grip.current
    if (g?.id !== e.pointerId) return
    grip.current = null
    unbind.current?.()
    unbind.current = null
    setDragging(false)
    try {
      svgRef.current?.releasePointerCapture(e.pointerId)
    } catch {
      // Ya soltado: nada que hacer.
    }
    if (!g.moved) return
    const last = g.hist[g.hist.length - 1]
    const stale = !last || performance.now() - last[0] > STALE_MS
    const v = e.type === 'pointercancel' || stale ? 0 : velocityOf(g.hist)
    const bounce =
      TAP_BOUNCE + (FLICK_BOUNCE - TAP_BOUNCE) * clamp(Math.abs(v) / range / V_FLICK, 0, 1)
    const to = snap((g.at ?? target.current) + (v / 1000) * (DECEL / (1 - DECEL)))
    commit(to)
    launch(to, bounce, v)
  }

  const down = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (grip.current || e.button > 0) return
    const box = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - box.left) / box.width) * 200 - 100
    const y = ((e.clientY - box.top) / box.height) * 200 - 100
    if (Math.hypot(x, y) < DEAD) return
    e.preventDefault()
    const svg = e.currentTarget
    try {
      svg.setPointerCapture(e.pointerId)
    } catch {
      // Sin captura el gesto sigue por la ventana.
    }
    svg.focus({ preventScroll: true })
    const at = angleAt(e.clientX, e.clientY)
    grip.current = {
      id: e.pointerId,
      at: null,
      hist: [[performance.now(), at]],
      side: null,
      moved: false,
      x0: e.clientX,
      y0: e.clientY,
    }
    setDragging(true)
    commit(at)
    launch(snap(at), TAP_BOUNCE)
    const onMove = (event: PointerEvent) => handlers.current?.move(event)
    const onUp = (event: PointerEvent) => handlers.current?.up(event)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    unbind.current = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }

  const key = (e: ReactKeyboardEvent<SVGSVGElement>) => {
    const current = target.current
    const times = e.shiftKey ? 10 : 1
    let to: number
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        to = current + step * times
        break
      case 'ArrowLeft':
      case 'ArrowDown':
        to = current - step * times
        break
      case 'PageUp':
        to = current + step * 10
        break
      case 'PageDown':
        to = current - step * 10
        break
      case 'Home':
        to = min
        break
      case 'End':
        to = max
        break
      default:
        return
    }
    e.preventDefault()
    to = snap(to)
    reading.stop()
    reading.jump(to)
    commit(to)
    wake()
  }

  // Los gestos y el pintado siempre usan lo último que se ha renderizado.
  useLayoutEffect(() => {
    paintRef.current = paint
    handlers.current = { move, up }
  })

  useLayoutEffect(() => {
    loop.current.text = ''
    loop.current.aria = ''
    paintRef.current?.(performance.now())
  }, [min, max, step, format])

  useEffect(() => {
    if (grip.current) return
    const snapped = snap(value)
    if (snapped === target.current) return
    target.current = snapped
    launch(snapped, TAP_BOUNCE)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  useEffect(
    () => () => {
      cancelAnimationFrame(loop.current.raf)
      unbind.current?.()
      reading.stop()
    },
    [reading],
  )

  return (
    <div
      className={styles.dial}
      data-dragging={dragging ? '' : undefined}
      style={
        { '--cd-size': `${size}px`, '--cd-figure': `${Math.round(size * 0.16)}px` } as CSSProperties
      }
    >
      <svg
        ref={svgRef}
        className={styles.ring}
        viewBox="0 0 200 200"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={shownValue}
        aria-valuetext={format(shownValue)}
        onPointerDown={down}
        onKeyDown={key}
      >
        <path className={styles.track} d={arcPath(start, end)} strokeWidth={THICKNESS} />
        <path ref={litRef} className={styles.lit} strokeWidth={THICKNESS} />
        <g className={styles.comet}>
          {Array.from({ length: K }, (_, j) => (
            <path
              key={j}
              ref={(el) => {
                comet.current[j] = el
              }}
              style={{ opacity: 0 }}
            />
          ))}
        </g>
        <circle ref={headRef} className={styles.head} r={THICKNESS * 1.8} />
      </svg>
      <div className={styles.readout} aria-hidden="true">
        <span className={styles.value}>
          <span ref={figure} />
        </span>
      </div>
    </div>
  )
}

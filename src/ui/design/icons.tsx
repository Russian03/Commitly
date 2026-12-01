/*
 * Los iconos de la barra, dibujados para la app: trazo fino, puntas redondas y formas suaves.
 * Todos en un lienzo de 24 × 24.
 */
import type { ReactNode } from 'react'
import { AWARD } from './awardShape'

export interface GlyphProps {
  readonly size?: number
  readonly 'aria-hidden'?: boolean
}

function Glyph({ size = 24, children, ...rest }: GlyphProps & { readonly children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  )
}

/** Una lista de tres cosas marcadas. */
export function TasksGlyph(props: GlyphProps) {
  return (
    <Glyph {...props}>
      <path d="M3.4 6.2 L4.9 7.7 L7.9 4.7 M3.4 12.4 L4.9 13.9 L7.9 10.9 M3.4 18.6 L4.9 20.1 L7.9 17.1" />
      <path d="M11.6 6.4 H20.6 M11.6 12.6 H20.6 M11.6 18.8 H20.6" />
    </Glyph>
  )
}

export function EditGlyph(props: GlyphProps) {
  return (
    <Glyph {...props}>
      <path d="M15.2 4.6 a2.1 2.1 0 0 1 3 0 l1.2 1.2 a2.1 2.1 0 0 1 0 3 L9.6 18.6 a2 2 0 0 1 -0.9 0.5 L4.4 20.2 l1.1 -4.3 a2 2 0 0 1 0.5 -0.9 Z" />
      <path d="M13.4 6.4 L17.6 10.6" />
    </Glyph>
  )
}

/** El galardón. */
export function AwardGlyph(props: GlyphProps) {
  return (
    <Glyph {...props}>
      {AWARD.ribbons.map((d) => (
        <path key={d} d={d} />
      ))}
      <circle {...AWARD.disc} />
      <path d={AWARD.star} strokeWidth="1.3" />
    </Glyph>
  )
}

/** Cuatro días. */
export function YearGlyph(props: GlyphProps) {
  return (
    <Glyph {...props}>
      <rect x="3.8" y="3.8" width="6.9" height="6.9" rx="2.3" />
      <rect x="13.3" y="3.8" width="6.9" height="6.9" rx="2.3" />
      <rect x="3.8" y="13.3" width="6.9" height="6.9" rx="2.3" />
      <rect x="13.3" y="13.3" width="6.9" height="6.9" rx="2.3" />
    </Glyph>
  )
}

export function SettingsGlyph(props: GlyphProps) {
  return (
    <Glyph {...props}>
      <path d="M10.21 5.34 L10.61 3.21 L13.39 3.21 L13.79 5.34 L15.45 6.02 L17.23 4.80 L19.20 6.77 L17.98 8.55 L18.66 10.21 L20.79 10.61 L20.79 13.39 L18.66 13.79 L17.98 15.45 L19.20 17.23 L17.23 19.20 L15.45 17.98 L13.79 18.66 L13.39 20.79 L10.61 20.79 L10.21 18.66 L8.55 17.98 L6.77 19.20 L4.80 17.23 L6.02 15.45 L5.34 13.79 L3.21 13.39 L3.21 10.61 L5.34 10.21 L6.02 8.55 L4.80 6.77 L6.77 4.80 L8.55 6.02 Z" />
      <circle cx="12" cy="12" r="3" />
    </Glyph>
  )
}

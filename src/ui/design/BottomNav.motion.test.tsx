import { ListChecksIcon } from '@phosphor-icons/react/ListChecks'
import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ReducedMotionContext } from '../motion'
import { BottomNav } from './BottomNav'

const items = ['uno', 'dos', 'tres'].map((id) => ({ id, label: id, icon: ListChecksIcon }))

const bar = (active: string, reduced = false) => (
  <ReducedMotionContext value={reduced}>
    <BottomNav label="Secciones" items={items} active={active} onSelect={vi.fn()} />
  </ReducedMotionContext>
)

const slots = () => [...document.querySelectorAll('li')]
const goo = () => document.querySelector('svg path')?.getAttribute('d') ?? ''
const transforms = () => slots().map((slot) => slot.style.transform)

/** jsdom no maqueta: se imita la barra, con la activa a la izquierda y el resto juntas. */
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    if (this.querySelector('[aria-current]')) return 0
    const others = [...(this.parentElement?.children ?? [])].filter(
      (slot) => !slot.querySelector('[aria-current]'),
    )
    return 200 + 48 * others.indexOf(this)
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('animación de la barra', () => {
  it('al entrar no mueve nada', () => {
    render(bar('uno'))

    expect(transforms()).toEqual(['', '', ''])
    expect(goo()).toBe('')
  })

  it('al cambiar parte de donde estaba cada botón y acaba en reposo', async () => {
    const { rerender } = render(bar('uno'))

    rerender(bar('tres'))

    // «tres» sale de su hueco de la derecha y «uno» desde la izquierda.
    expect(transforms()).toEqual(['translateX(-200px)', 'translateX(-48px)', 'translateX(248px)'])
    expect(slots().map((slot) => slot.style.zIndex)).toEqual(['2', '0', '3'])

    await waitFor(
      () => {
        expect(transforms()).toEqual(['', '', ''])
      },
      { timeout: 4000 },
    )
    expect(goo()).toBe('')
    expect(screen.getByRole('button', { name: 'uno' }).querySelector('svg')?.style.opacity).toBe('')
  })

  it('une los botones mientras se cruzan', async () => {
    const { rerender } = render(bar('uno'))
    const seen: string[] = []
    const observer = new MutationObserver(() => {
      seen.push(goo())
    })
    const path = document.querySelector('svg path')
    if (path) observer.observe(path, { attributes: true })

    rerender(bar('tres'))

    await waitFor(
      () => {
        expect(seen.some((d) => d !== '')).toBe(true)
      },
      { timeout: 4000 },
    )
    observer.disconnect()
  })

  it('solo mientras se mueven dibuja los círculos en lugar de los botones', () => {
    const { rerender } = render(bar('uno'))
    const track = () => document.querySelector('svg path')?.closest('div')

    rerender(bar('tres'))
    expect(track()).toHaveAttribute('data-flowing')
    expect(goo()).not.toBe('')

    window.dispatchEvent(new Event('resize'))
    expect(track()).not.toHaveAttribute('data-flowing')
  })

  it('un cambio a medias sigue desde donde va', () => {
    const { rerender } = render(bar('uno'))
    rerender(bar('tres'))

    rerender(bar('dos'))

    // «uno» seguía a la izquierda (0) y su nuevo hueco empieza en 200.
    expect(transforms()[0]).toBe('translateX(-200px)')
  })

  it('con las animaciones reducidas cambia de golpe', () => {
    const { rerender } = render(bar('uno', true))

    rerender(bar('tres', true))

    expect(transforms()).toEqual(['', '', ''])
    expect(goo()).toBe('')
  })

  it('un cambio de tamaño la deja en reposo', () => {
    const { rerender } = render(bar('uno'))
    rerender(bar('tres'))

    window.dispatchEvent(new Event('resize'))

    expect(transforms()).toEqual(['', '', ''])
  })
})

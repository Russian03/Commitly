import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { askForReducedMotion } from '../../test/motion'
import { Collapse } from './Collapse'

/** jsdom no anima ni maqueta: se imitan las dos cosas. */
function fakeAnimations(height = 300) {
  const started: { frames: Keyframe[]; end: () => Promise<void>; cancel: () => void }[] = []
  const measure = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
    top: 100,
    height,
  } as DOMRect)
  Object.defineProperty(Element.prototype, 'animate', {
    configurable: true,
    value: (frames: Keyframe[]) => {
      let finish: () => void = () => undefined
      const finished = new Promise<void>((resolve) => {
        finish = resolve
      })
      const cancel = vi.fn()
      const end = () =>
        act(async () => {
          finish()
          await finished
        })
      started.push({ frames, end, cancel })
      return { finished, cancel }
    },
  })
  return Object.assign(started, { measure })
}

afterEach(() => {
  delete (Element.prototype as Partial<Element>).animate
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function setup(open = false) {
  const view = render(
    <Collapse id="panel" open={open}>
      dentro
    </Collapse>,
  )
  const set = (next: boolean) => {
    view.rerender(
      <Collapse id="panel" open={next}>
        dentro
      </Collapse>,
    )
  }
  return { set }
}

const heights = (frames: Keyframe[] = []) => frames.map((frame) => frame.height)
const content = () => screen.queryByText('dentro')

describe('Collapse', () => {
  it('cerrado no tiene nada y abierto desde el principio no se anima', () => {
    const animations = fakeAnimations()
    setup(false)
    expect(content()).not.toBeInTheDocument()

    setup(true)

    expect(content()).toBeInTheDocument()
    expect(animations).toHaveLength(0)
  })

  it('cae desde nada hasta su alto', () => {
    const animations = fakeAnimations()
    const { set } = setup()

    set(true)

    expect(content()).toBeVisible()
    expect(heights(animations[0]?.frames)).toEqual(['0px', '300px'])
  })

  it('con un texto muy largo solo anima lo que cabe en pantalla', () => {
    const animations = fakeAnimations(5000)
    const { set } = setup()

    set(true)

    expect(heights(animations[0]?.frames)).toEqual(['0px', `${String(window.innerHeight - 100)}px`])
  })

  it('al pie de la pantalla cae igualmente un trozo', () => {
    const animations = fakeAnimations(5000)
    animations.measure.mockReturnValue({ top: window.innerHeight + 40, height: 5000 } as DOMRect)
    const { set } = setup()

    set(true)

    expect(heights(animations[0]?.frames)).toEqual(['0px', `${String(window.innerHeight / 3)}px`])
  })

  it('al cerrar se recoge antes de quitar el contenido', async () => {
    const animations = fakeAnimations()
    const { set } = setup()
    set(true)
    await animations[0]?.end()

    set(false)

    expect(heights(animations[1]?.frames)).toEqual(['300px', '0px'])
    expect(content()).toBeInTheDocument()
    await animations[1]?.end()
    expect(content()).not.toBeInTheDocument()
  })

  it('si se cambia a medias sigue desde donde iba', async () => {
    const animations = fakeAnimations()
    const { set } = setup()
    set(true)
    // A medio caer mide 120 px.
    animations.measure.mockReturnValueOnce({
      top: 100,
      height: 120,
    } as DOMRect)

    set(false)
    await animations[0]?.end()

    expect(animations[0]?.cancel).toHaveBeenCalled()
    expect(heights(animations[1]?.frames)).toEqual(['120px', '0px'])
    expect(content()).toBeInTheDocument()
  })

  it('con las animaciones reducidas aparece y desaparece de golpe', () => {
    askForReducedMotion()
    const animations = fakeAnimations()
    const { set } = setup()

    set(true)
    expect(content()).toBeInTheDocument()
    set(false)

    expect(content()).not.toBeInTheDocument()
    expect(animations).toHaveLength(0)
  })
})

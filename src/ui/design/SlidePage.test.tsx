import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { askForReducedMotion } from '../../test/motion'
import { SlidePage } from './SlidePage'

/** jsdom no anima: se imita, y la prueba decide cuándo termina cada animación. */
function fakeAnimations() {
  const started: {
    target: Element
    frames: Keyframe[]
    end: () => Promise<void>
    cancel: () => void
  }[] = []
  Object.defineProperty(Element.prototype, 'animate', {
    configurable: true,
    value(this: Element, frames: Keyframe[]) {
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
      started.push({ target: this, frames, end, cancel })
      return { finished, cancel }
    },
  })
  return started
}

afterEach(() => {
  delete (Element.prototype as Partial<Element>).animate
  vi.unstubAllGlobals()
})

function setup() {
  const onEntered = vi.fn()
  const onGone = vi.fn()
  const page = (leaving: boolean) => (
    <SlidePage leaving={leaving} onEntered={onEntered} onGone={onGone}>
      <button type="button">dentro</button>
    </SlidePage>
  )
  const view = render(page(false))
  return {
    onEntered,
    onGone,
    leave: () => {
      view.rerender(page(true))
    },
  }
}

const offsets = (frames: Keyframe[]) => frames.map((frame) => frame.transform)

describe('SlidePage', () => {
  it('entra desde la derecha y avisa al llegar', async () => {
    const animations = fakeAnimations()
    const { onEntered } = setup()

    expect(offsets(animations[0]?.frames ?? [])).toEqual(['translateX(100%)', 'translateX(0)'])
    expect(onEntered).not.toHaveBeenCalled()
    await animations[0]?.end()

    expect(onEntered).toHaveBeenCalledOnce()
  })

  it('sale por donde entró y solo entonces avisa de que se ha ido', async () => {
    const animations = fakeAnimations()
    const { leave, onGone } = setup()
    await animations[0]?.end()

    leave()

    expect(offsets(animations[1]?.frames ?? [])).toEqual(['translateX(0)', 'translateX(100%)'])
    expect(onGone).not.toHaveBeenCalled()
    await animations[1]?.end()
    expect(onGone).toHaveBeenCalledOnce()
  })

  it('mueve solo el contenido que se desplaza, no la cabecera', () => {
    const animations = fakeAnimations()

    render(
      <SlidePage leaving={false} onEntered={vi.fn()} onGone={vi.fn()}>
        <header>logo</header>
        <div data-scroller>contenido</div>
      </SlidePage>,
    )

    expect(animations.map(({ target }) => target)).toEqual([screen.getByText('contenido')])
  })

  it('mientras sale no se puede usar ni conserva el foco', () => {
    fakeAnimations()
    const { leave } = setup()
    const inside = screen.getByRole('button', { name: 'dentro' })
    inside.focus()

    leave()

    expect(inside).not.toHaveFocus()
    expect(screen.queryByRole('button', { name: 'dentro' })).not.toBeInTheDocument()
  })

  it('si se va antes de llegar, la entrada ya no cuenta', async () => {
    const animations = fakeAnimations()
    const { leave, onEntered } = setup()

    leave()
    await animations[0]?.end()

    expect(animations[0]?.cancel).toHaveBeenCalled()
    expect(onEntered).not.toHaveBeenCalled()
  })

  it('con las animaciones reducidas aparece y desaparece de golpe', () => {
    const animations = fakeAnimations()
    askForReducedMotion()
    const { leave, onEntered, onGone } = setup()

    expect(onEntered).toHaveBeenCalledOnce()
    leave()

    expect(onGone).toHaveBeenCalledOnce()
    expect(animations).toEqual([])
  })
})

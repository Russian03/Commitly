import { act, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { hideSplash, playSplash, splashExists, splashFinished } from '../platform/splash'
import { renderApp } from '../test/render'

vi.mock('../platform/lifecycle', async () => (await import('../test/platform')).lifecycleMock)

const splash = () => document.getElementById('splash')

/** Una animación que termina cuando la prueba lo dice; las infinitas no deben esperarse. */
function animation(iterations = 1) {
  let end: () => void = () => undefined
  const finished = new Promise<void>((resolve) => {
    end = resolve
  })
  return { finished, effect: { getTiming: () => ({ iterations }) }, end }
}

/** La pantalla de carga de index.html, que jsdom no anima por sí mismo. */
function mount(animations: ReturnType<typeof animation>[] = []) {
  const element = document.createElement('div')
  element.id = 'splash'
  Object.assign(element, { getAnimations: () => animations })
  document.body.prepend(element)
  return element
}

beforeEach(() => {
  splash()?.remove()
})

afterEach(() => {
  splash()?.remove()
})

describe('pantalla de carga', () => {
  it('sin ella no hace nada', async () => {
    expect(splashExists()).toBe(false)

    playSplash()
    hideSplash(false)

    await expect(splashFinished()).resolves.toBeUndefined()
  })

  it('se pone en marcha y, si se había retirado, empieza de nuevo', () => {
    const first = mount()
    playSplash()
    expect(first).toHaveAttribute('data-run')

    hideSplash(true)
    expect(splash()).not.toBeVisible()
    playSplash()

    expect(splash()).toBeVisible()
    expect(splash()).not.toBe(first)
    expect(splash()).toHaveAttribute('data-run')
  })

  it('espera a las animaciones que acaban, no a las que se repiten', async () => {
    const flight = animation()
    mount([flight, animation(Infinity)])
    const done = vi.fn()
    void splashFinished().then(done)

    await Promise.resolve()
    expect(done).not.toHaveBeenCalled()
    flight.end()

    await waitFor(() => {
      expect(done).toHaveBeenCalled()
    })
  })

  it('se desvanece antes de retirarse y mientras tanto deja tocar la app', async () => {
    const element = mount()
    const fade = animation()
    Object.assign(element, { animate: () => fade })

    hideSplash(false)
    expect(element).toBeVisible()
    expect(element.style.pointerEvents).toBe('none')
    fade.end()

    await waitFor(() => {
      expect(element).not.toBeVisible()
    })
    expect(element.style.pointerEvents).toBe('')
  })
})

describe('la app tras la pantalla de carga', () => {
  const navigation = () => screen.queryByRole('navigation')

  it('no entra hasta que la animación termina', async () => {
    const flight = animation()
    const element = mount([flight])

    await renderApp()

    expect(element).toHaveAttribute('data-run')
    expect(element).toBeVisible()
    expect(navigation()).not.toBeInTheDocument()
    await act(async () => {
      flight.end()
      await flight.finished
    })

    await waitFor(() => {
      expect(navigation()).toBeInTheDocument()
    })
    expect(element).not.toBeVisible()
  })

  it('vuelve a salir si hay que cargar otra vez', async () => {
    const element = mount()
    const { store } = await renderApp()
    await waitFor(() => {
      expect(element).not.toBeVisible()
    })
    const second = animation()
    Object.defineProperty(Node.prototype, 'getAnimations', {
      configurable: true,
      value: () => [second],
    })

    act(() => {
      store.setState({ status: 'loading' })
    })
    expect(splash()).toBeVisible()
    await act(async () => {
      await store.getState().load()
    })
    expect(navigation()).not.toBeInTheDocument()
    await act(async () => {
      second.end()
      await second.finished
    })

    await waitFor(() => {
      expect(navigation()).toBeInTheDocument()
    })
    delete (Node.prototype as Partial<Element>).getAnimations
  })
})

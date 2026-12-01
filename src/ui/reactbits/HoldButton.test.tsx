import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { askForReducedMotion } from '../../test/motion'
import { DONE_MS, HOLD_MS, HoldButton } from './HoldButton'

beforeEach(() => {
  vi.useFakeTimers({
    toFake: [
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'performance',
      'setTimeout',
      'clearTimeout',
    ],
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function setup() {
  const onHold = vi.fn()
  const onAssistedPress = vi.fn()
  const onDone = vi.fn()
  const view = render(
    <HoldButton
      label="Quitar"
      icon={null}
      doneLabel="Quitado"
      doneIcon={null}
      describedBy="pista"
      onHold={onHold}
      onDone={onDone}
      onAssistedPress={onAssistedPress}
    />,
  )
  const button = screen.getByRole('button', { name: 'Quitar' })
  const filled = () => Number(button.style.getPropertyValue('--hold') || 0)
  return { ...view, button, filled, onHold, onDone, onAssistedPress }
}

const wait = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

const finger = { button: 0, isPrimary: true, pointerId: 1 }

describe('HoldButton', () => {
  it('se llena mientras se mantiene y actúa una sola vez al completarse', () => {
    const { button, filled, onHold } = setup()

    fireEvent.pointerDown(button, finger)
    wait(HOLD_MS / 2)
    expect(filled()).toBeGreaterThan(0.4)
    expect(filled()).toBeLessThan(0.6)
    expect(onHold).not.toHaveBeenCalled()

    wait(HOLD_MS)
    fireEvent.pointerUp(button, finger)

    expect(onHold).toHaveBeenCalledOnce()
    expect(filled()).toBe(1)
  })

  it.each([
    ['soltar', (button: Element) => fireEvent.pointerUp(button, finger)],
    [
      'que el sistema cancele el toque',
      (button: Element) => fireEvent.pointerCancel(button, finger),
    ],
    [
      'sacar el dedo',
      (button: Element) => fireEvent.pointerMove(button, { ...finger, clientX: 500, clientY: 500 }),
    ],
    ['pasar a segundo plano', () => fireEvent.blur(window)],
    ['perder el foco', (button: Element) => fireEvent.blur(button)],
  ])('%s antes de tiempo lo vacía sin actuar', (_, interrupt) => {
    const { button, filled, onHold } = setup()
    fireEvent.pointerDown(button, finger)
    wait(HOLD_MS / 2)

    interrupt(button)
    wait(HOLD_MS * 2)

    expect(onHold).not.toHaveBeenCalled()
    expect(filled()).toBe(0)
    expect(button).not.toHaveAttribute('data-holding')
  })

  it('no empieza con el botón derecho ni con un segundo dedo', () => {
    const { button, onHold } = setup()

    fireEvent.pointerDown(button, { ...finger, button: 2 })
    fireEvent.pointerDown(button, { ...finger, isPrimary: false })
    wait(HOLD_MS * 2)

    expect(onHold).not.toHaveBeenCalled()
  })

  it.each([' ', 'Enter'])('también se mantiene con la tecla «%s»', (key) => {
    const { button, onHold } = setup()

    fireEvent.keyDown(button, { key })
    fireEvent.keyDown(button, { key, repeat: true })
    wait(HOLD_MS + 100)

    expect(onHold).toHaveBeenCalledOnce()
  })

  it('soltar la tecla antes de tiempo no actúa', () => {
    const { button, onHold } = setup()

    fireEvent.keyDown(button, { key: 'Enter' })
    wait(HOLD_MS / 2)
    fireEvent.keyUp(button, { key: 'Enter' })
    wait(HOLD_MS * 2)

    expect(onHold).not.toHaveBeenCalled()
  })

  it('al completarse lo anuncia y sigue después de dejarlo ver', () => {
    const { button, onHold, onDone, onAssistedPress } = setup()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()

    fireEvent.pointerDown(button, finger)
    wait(HOLD_MS + 100)

    expect(screen.getByRole('status')).toHaveTextContent('Quitado')
    expect(button).toHaveAttribute('data-done')
    expect(onDone).not.toHaveBeenCalled()
    // Ya hecho, no atiende a nada más.
    fireEvent.pointerUp(button, finger)
    fireEvent.pointerDown(button, finger)
    fireEvent.click(button, { detail: 0 })
    wait(DONE_MS)

    expect(onHold).toHaveBeenCalledOnce()
    expect(onDone).toHaveBeenCalledOnce()
    expect(onAssistedPress).not.toHaveBeenCalled()
  })

  it('si desaparece antes, no sigue', () => {
    const { button, onDone, unmount } = setup()
    fireEvent.pointerDown(button, finger)
    wait(HOLD_MS + 100)

    unmount()
    wait(DONE_MS * 2)

    expect(onDone).not.toHaveBeenCalled()
  })

  it('un clic normal no hace nada', () => {
    const { button, onHold, onAssistedPress } = setup()

    fireEvent.click(button, { detail: 1 })

    expect(onHold).not.toHaveBeenCalled()
    expect(onAssistedPress).not.toHaveBeenCalled()
  })

  it('activado por un lector de pantalla pide otra confirmación', () => {
    const { button, onAssistedPress } = setup()

    fireEvent.click(button, { detail: 0 })

    expect(onAssistedPress).toHaveBeenCalledOnce()
  })

  it('con las animaciones reducidas lo indica para pintar el avance sin movimiento', () => {
    askForReducedMotion()
    const { button } = setup()

    expect(button).toHaveAttribute('data-reduced')
  })
})

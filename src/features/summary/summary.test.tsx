import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { encodeDocument } from '../../data/document'
import { DATA_KEY } from '../../data/repository'
import { memoryStorage } from '../../data/testing'
import { demoData } from '../../demo'
import { renderApp } from '../../test/render'

vi.mock('../../platform/lifecycle', async () => (await import('../../test/platform')).lifecycleMock)

const NOW = new Date(2026, 11, 1, 12)

async function openAfterAbsence() {
  const storage = memoryStorage({ [DATA_KEY]: encodeDocument(demoData('2026-12-01')) })
  return renderApp({ storage, now: () => NOW })
}

describe('ventana de puntos de la primera vez del día', () => {
  it('sale sobre la app con el nivel de antes y lo primero que se ganó', async () => {
    await openAfterAbsence()

    const dialog = screen.getByRole('dialog', { name: 'Tus puntos' })
    expect(within(dialog).getByText('Nivel 5')).toBeInTheDocument()
    expect(within(dialog).getByRole('status')).toHaveTextContent('Tus metas del día')
    expect(within(dialog).queryByRole('button', { name: 'Volver' })).not.toBeInTheDocument()
  })

  it('al saltar llega al nivel nuevo con el último logro y deja volver', async () => {
    const { store } = await openAfterAbsence()
    const dialog = screen.getByRole('dialog', { name: 'Tus puntos' })

    await userEvent.click(within(dialog).getByRole('button', { name: 'Saltar' }))

    expect(within(dialog).getByText('Nivel 7')).toBeInTheDocument()
    expect(within(dialog).getByText('2200 puntos')).toBeInTheDocument()
    expect(within(dialog).getByRole('status')).toHaveTextContent('10 días perfectos')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Volver' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(store.getState().data.levelSeen).toBe('2026-11-30')
  })

  it('no sale si no hay nada nuevo', async () => {
    await renderApp({ now: () => NOW })

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

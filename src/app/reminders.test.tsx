import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRepository } from '../data/repository'
import { createSettingsRepository } from '../data/settings'
import { memoryStorage } from '../data/testing'
import { preset } from '../domain/testing'
import { createAppStore } from '../state/appStore'
import { AppStoreContext, SettingsStoreContext } from '../state/context'
import { PermissionContext } from '../state/permission'
import { createSettingsStore } from '../state/settingsStore'
import { askForReducedMotion } from '../test/motion'
import { renderIn } from '../test/render'
import { App } from '../App'

vi.mock('../platform/lifecycle', async () => (await import('../test/platform')).lifecycleMock)

beforeEach(askForReducedMotion)
afterEach(() => {
  vi.unstubAllGlobals()
})

async function open(granted = true) {
  const storage = memoryStorage()
  const settings = createSettingsStore(createSettingsRepository(storage))
  const store = createAppStore(createRepository(storage), () => new Date(2026, 10, 27, 12))
  await store.getState().load()
  const permission = {
    allowed: vi.fn(() => Promise.resolve(granted)),
    request: vi.fn(() => Promise.resolve(granted)),
  }
  renderIn(
    'es',
    <SettingsStoreContext value={settings}>
      <AppStoreContext value={store}>
        <PermissionContext value={permission}>
          <App />
        </PermissionContext>
      </AppStoreContext>
    </SettingsStoreContext>,
  )
  const add = (id: 'diet' | 'journal') => {
    act(() => {
      store.getState().addGoal(preset(id))
    })
  }
  return { settings, permission, add }
}

const question = () => screen.queryByRole('dialog', { name: '¿Quieres recordatorios?' })
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }))
const toggle = () => screen.getByRole('switch', { name: 'Recordatorios' })

describe('recordatorios', () => {
  it('pregunta al añadir la primera meta y pide el permiso solo si se acepta', async () => {
    const { settings, permission, add } = await open()
    expect(question()).not.toBeInTheDocument()

    add('diet')
    expect(question()).toBeInTheDocument()
    expect(permission.request).not.toHaveBeenCalled()
    await press('Activar')

    expect(permission.request).toHaveBeenCalledOnce()
    expect(settings.getState().settings.notifications).toBe(true)
    expect(question()).not.toBeInTheDocument()
  })

  it('si se dice que no, no vuelve a preguntar', async () => {
    const { settings, permission, add } = await open()

    add('diet')
    await press('Ahora no')
    add('journal')

    expect(question()).not.toBeInTheDocument()
    expect(permission.request).not.toHaveBeenCalled()
    expect(settings.getState().settings.notifications).toBe(false)
  })

  it('en Ajustes se encienden y se apagan', async () => {
    const { settings } = await open()
    await press('Ajustes')

    await userEvent.click(toggle())
    expect(toggle()).toBeChecked()
    await userEvent.click(toggle())

    expect(settings.getState().settings.notifications).toBe(false)
  })

  it('si Android no las permite, lo explica y se quedan apagadas', async () => {
    await open(false)
    await press('Ajustes')

    await userEvent.click(toggle())

    expect(toggle()).not.toBeChecked()
    expect(screen.getByRole('alert')).toHaveTextContent('Android no las permite')
  })
})

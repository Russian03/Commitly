import { describe, expect, it, vi } from 'vitest'
import { createRepository } from '../data/repository'
import { createSettingsRepository } from '../data/settings'
import { memoryStorage } from '../data/testing'
import { preset } from '../domain/testing'
import { createAppStore } from '../state/appStore'
import { createSettingsStore } from '../state/settingsStore'
import { syncWidget } from './widget'

function setUp(send = vi.fn(() => Promise.resolve())) {
  const storage = memoryStorage()
  const app = createAppStore(createRepository(storage), () => new Date(2026, 10, 27, 12))
  const settings = createSettingsStore(createSettingsRepository(storage))
  syncWidget(app, settings, send)
  const last = () => {
    const [options] = (send.mock.lastCall ?? []) as unknown as [{ snapshot: string }]
    return JSON.parse(options.snapshot) as Record<string, unknown>
  }
  return { app, settings, send, last }
}

describe('syncWidget', () => {
  it('no envía nada hasta que los datos están leídos', async () => {
    const { app, send, last } = setUp()
    expect(send).not.toHaveBeenCalled()

    await app.getState().load()

    expect(last()).toMatchObject({ day: '2026-11-27', total: 0 })
  })

  it('vuelve a enviar al cambiar las metas o el idioma, y solo entonces', async () => {
    const { app, settings, send, last } = setUp()
    await app.getState().load()

    app.getState().addGoal(preset('diet'))
    expect(last()).toMatchObject({ pending: ['diet'], labels: { rest: 'Día libre' } })

    settings.getState().update({ language: 'en' })
    expect(last()).not.toMatchObject({ labels: { rest: 'Día libre' } })

    const calls = send.mock.calls.length
    app.getState().refreshDay()
    expect(send).toHaveBeenCalledTimes(calls)
  })

  it('si falla un envío lo reintenta con el siguiente cambio', async () => {
    const send = vi.fn(() => Promise.reject(new Error('sin widget')))
    const { app } = setUp(send)
    await app.getState().load()
    await Promise.resolve()

    app.getState().refreshDay()

    expect(send).toHaveBeenCalledTimes(2)
  })
})

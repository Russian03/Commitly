import { describe, expect, it, vi } from 'vitest'
import { createRepository } from '../data/repository'
import { createSettingsRepository } from '../data/settings'
import { memoryStorage } from '../data/testing'
import { preset } from '../domain/testing'
import { createAppStore } from '../state/appStore'
import { createSettingsStore } from '../state/settingsStore'
import type { Notice } from './notifications'
import { syncNotifications } from './notifications'

const NOW = () => new Date(2026, 10, 27, 9)

async function setUp() {
  const storage = memoryStorage()
  const app = createAppStore(createRepository(storage), NOW)
  const settings = createSettingsStore(createSettingsRepository(storage))
  const replace = vi.fn<(notices: readonly Notice[]) => Promise<void>>(() => Promise.resolve())
  await app.getState().load()
  syncNotifications(app, settings, { replace }, NOW)
  const last = async () => {
    // La cola entrega en el siguiente turno.
    await new Promise((resolve) => setTimeout(resolve))
    return replace.mock.lastCall?.[0] ?? []
  }
  return { app, settings, replace, last }
}

describe('syncNotifications', () => {
  it('sin activarlas no programa nada', async () => {
    const { app, last } = await setUp()

    app.getState().addGoal(preset('diet'))

    expect(await last()).toEqual([])
  })

  it('activadas, programa con los textos del idioma y se quitan al apagarlas', async () => {
    const { app, settings, last } = await setUp()
    app.getState().addGoal(preset('diet'))

    settings.getState().update({ notifications: true })
    const notices = await last()
    expect(notices[0]).toMatchObject({ title: '¿Cómo vas?' })
    expect(notices[0]?.body).toContain('Seguir la dieta')
    expect(notices.map((item) => item.body)).toContain('Te queda 1 meta por cumplir hoy.')

    settings.getState().update({ language: 'en' })
    expect((await last())[0]?.title).not.toBe('¿Cómo vas?')

    settings.getState().update({ notifications: false })
    expect(await last()).toEqual([])
  })

  it('no vuelve a programar lo mismo', async () => {
    const { app, replace, last } = await setUp()
    await last()
    const calls = replace.mock.calls.length

    app.getState().refreshDay()
    await last()

    expect(replace).toHaveBeenCalledTimes(calls)
  })
})

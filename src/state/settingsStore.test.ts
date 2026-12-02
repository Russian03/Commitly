import { describe, expect, it } from 'vitest'
import { createSettingsRepository, SETTINGS_KEY } from '../data/settings'
import type { KeyValueStorage } from '../data/storage'
import { memoryStorage } from '../data/testing'
import { createSettingsStore } from './settingsStore'

const setup = (storage: KeyValueStorage) => {
  const store = createSettingsStore(createSettingsRepository(storage))
  return () => store.getState()
}

/** Espera a que se resuelvan las escrituras pendientes. */
const settle = () => new Promise((resolve) => setTimeout(resolve))

describe('ajustes', () => {
  it('carga lo guardado', async () => {
    const state = setup(memoryStorage({ [SETTINGS_KEY]: '{"language":"en"}' }))

    await state().load()

    expect(state().settings).toEqual({ language: 'en', notifications: null })
  })

  it('si no se pueden leer, la app abre con los de siempre', async () => {
    const state = setup({
      ...memoryStorage(),
      get: () => Promise.reject(new Error('sin acceso')),
    })

    await expect(state().load()).resolves.toBeUndefined()

    expect(state().settings).toEqual({ language: 'es', notifications: null })
  })

  it('aplica el cambio al momento y lo guarda', async () => {
    const storage = memoryStorage()
    const state = setup(storage)

    state().update({ language: 'en' })

    expect(state().settings).toEqual({ language: 'en', notifications: null })
    await settle()
    expect(storage.entries.get(SETTINGS_KEY)).toContain('"en"')
    expect(state().saveFailed).toBe(false)
  })

  it('avisa si no se guarda y deja de avisar cuando sí', async () => {
    const memory = memoryStorage()
    let fail = true
    const state = setup({
      ...memory,
      set: (key, value) =>
        fail ? Promise.reject(new Error('disco lleno')) : memory.set(key, value),
    })

    state().update({ language: 'es' })
    await settle()
    expect(state().saveFailed).toBe(true)
    expect(state().settings.language).toBe('es')

    fail = false
    state().update({ language: 'en' })
    await settle()
    expect(state().saveFailed).toBe(false)
  })
})
